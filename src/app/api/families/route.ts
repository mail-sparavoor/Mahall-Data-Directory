import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession, hashSecret } from "@/lib/auth";
import { createFamilySchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { normalizePhoneKey } from "@/lib/utils";
import { queryPaginatedFamilies } from "@/lib/family-query";

export async function GET(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strict family isolation: Family Head only sees their own family
  if (session.role === "FAMILY_HEAD") {
    const family = await prisma.family.findUnique({
      where: { id: session.familyId },
      select: {
        id: true,
        familyCode: true,
        familyName: true,
        headName: true,
        wardOrArea: true,
        address: true,
        primaryPhone: true,
        isActive: true,
        consentGiven: true,
        consentAt: true,
        createdAt: true,
        updatedAt: true,
        members: {
          select: {
            id: true,
            status: true,
            occupationType: true,
          },
        },
      },
    });
    return NextResponse.json({ families: family ? [family] : [] });
  }

  // Admin: paginated families list with SQL-aggregated member stats
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const pageSize = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("pageSize") || 25))
  );

  const result = await queryPaginatedFamilies({ q, page, pageSize });
  return NextResponse.json({
    families: result.items,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
  });
}

export async function POST(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createFamilySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid family data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const familyCode = data.familyCode.toUpperCase();

    const existing = await prisma.family.findUnique({
      where: { familyCode },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Family code ${familyCode} is already in use.` },
        { status: 409 }
      );
    }

    const primaryPhoneNormalized = normalizePhoneKey(data.primaryPhone);
    if (!/^\d{10}$/.test(primaryPhoneNormalized) || data.primaryPhone !== primaryPhoneNormalized) {
      return NextResponse.json(
        { error: "Enter a 10-digit mobile number using English digits." },
        { status: 400 }
      );
    }

    const existingPhone = await prisma.family.findUnique({
      where: { primaryPhoneNormalized },
      select: { id: true },
    });
    if (existingPhone) {
      return NextResponse.json(
        { error: "Another family is already registered with this primary mobile number." },
        { status: 409 }
      );
    }

    const passcodeHash = await hashSecret(randomBytes(32).toString("hex"));
    const family = await prisma.family.create({
      data: {
        familyCode,
        familyName: data.familyName,
        headName: data.headName,
        wardOrArea: data.wardOrArea,
        address: null,
        primaryPhone: data.primaryPhone.trim(),
        primaryPhoneNormalized,
        passcodeHash,
        consentGiven: false,
        consentAt: null,
      },
      select: {
        id: true,
        familyCode: true,
        familyName: true,
        headName: true,
        wardOrArea: true,
        primaryPhone: true,
        isActive: true,
        createdAt: true,
      },
    });

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      familyId: family.id,
      action: "CREATE_FAMILY",
      entityType: "FAMILY",
      entityId: family.id,
      details: { familyCode: family.familyCode, familyName: family.familyName },
    });

    revalidateTag("analytics", { expire: 0 });
    return NextResponse.json({ family }, { status: 201 });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This family code or primary mobile number is already in use." },
        { status: 409 }
      );
    }
    console.error("Create family error:", err);
    return NextResponse.json(
      { error: "Failed to create family." },
      { status: 500 }
    );
  }
}
