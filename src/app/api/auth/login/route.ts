import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  setSessionCookie,
  verifySecret,
  SessionPayload,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { normalizePhoneKey } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid login credentials.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.mode === "ADMIN") {
      const admin = await prisma.adminUser.findUnique({
        where: { email: data.email.toLowerCase() },
      });

      if (!admin || !admin.isActive) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      const valid = await verifySecret(data.password, admin.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      const session: SessionPayload = {
        role: "ADMIN",
        userId: admin.id,
        name: admin.name,
        email: admin.email,
      };
      await setSessionCookie(session);

      await logActivity({
        actorRole: "ADMIN",
        actorId: admin.id,
        actorLabel: admin.name,
        adminUserId: admin.id,
        action: "LOGIN",
        entityType: "AUTH",
        entityId: admin.id,
      });

      return NextResponse.json({
        user: session,
        redirectTo: "/admin",
      });
    }

    // Family Head Login via Primary Phone Number
    const normalizedPhone = normalizePhoneKey(data.primaryPhone);
    if (normalizedPhone.length < 7) {
      return NextResponse.json(
        { error: "Please enter a valid primary mobile number." },
        { status: 400 }
      );
    }

    const family = await prisma.family.findFirst({
      where: {
        OR: [
          { primaryPhoneNormalized: normalizedPhone },
          { primaryPhone: data.primaryPhone.trim() },
        ],
      },
    });

    if (!family || !family.isActive) {
      return NextResponse.json(
        { error: "Invalid Primary Mobile Number or Passcode." },
        { status: 401 }
      );
    }

    const valid = await verifySecret(data.passcode, family.passcodeHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid Primary Mobile Number or Passcode." },
        { status: 401 }
      );
    }

    const session: SessionPayload = {
      role: "FAMILY_HEAD",
      familyId: family.id,
      familyCode: family.familyCode,
      familyName: family.familyName,
      headName: family.headName,
    };
    await setSessionCookie(session);

    await logActivity({
      actorRole: "FAMILY_HEAD",
      actorId: family.id,
      actorLabel: `${family.headName} (${family.familyCode})`,
      familyId: family.id,
      action: "LOGIN",
      entityType: "AUTH",
      entityId: family.id,
    });

    return NextResponse.json({
      user: session,
      redirectTo: "/family",
    });
  } catch (err) {
    console.error("Login error:", err);
    const msg = err instanceof Error ? err.message : "";
    const isDbError =
      msg.includes("Can't reach database") ||
      msg.includes("Environment variable not found: DATABASE_URL") ||
      msg.includes("P1001") ||
      msg.includes("P1000") ||
      msg.includes("P1012") ||
      msg.includes("PrismaClientInitializationError");

    return NextResponse.json(
      {
        error: isDbError
          ? "Database connection failed. On Vercel, configure DATABASE_URL using Supabase Pooler (IPv4) URL."
          : "Unable to sign in right now.",
      },
      { status: 500 }
    );
  }
}
