import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession, hashSecret } from "@/lib/auth";
import { createFamilySchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { normalizePhoneKey } from "@/lib/utils";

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

  // Admin: list all families with search & completion metrics
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const where = q
    ? {
        OR: [
          { familyCode: { contains: q, mode: "insensitive" as const } },
          { familyName: { contains: q, mode: "insensitive" as const } },
          { headName: { contains: q, mode: "insensitive" as const } },
          { wardOrArea: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const families = await prisma.family.findMany({
    where,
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
          consentGiven: true,
          educations: { select: { id: true } },
          skills: { select: { id: true } },
        },
      },
    },
    orderBy: [{ familyCode: "asc" }],
  });

  const formatted = families.map((f) => {
    const totalMembers = f.members.length;
    const approvedCount = f.members.filter((m) => m.status === "APPROVED").length;
    const pendingCount = f.members.filter((m) => m.status === "PENDING").length;
    const draftCount = f.members.filter((m) => m.status === "DRAFT").length;
    const rejectedCount = f.members.filter((m) => m.status === "REJECTED").length;

    let completionStatus: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETE" =
      "NOT_STARTED";
    if (totalMembers > 0 && approvedCount === totalMembers) {
      completionStatus = "COMPLETE";
    } else if (totalMembers > 0) {
      completionStatus = "IN_PROGRESS";
    }

    return {
      id: f.id,
      familyCode: f.familyCode,
      familyName: f.familyName,
      headName: f.headName,
      wardOrArea: f.wardOrArea,
      address: f.address,
      primaryPhone: f.primaryPhone,
      isActive: f.isActive,
      consentGiven: f.consentGiven,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      stats: {
        totalMembers,
        approvedCount,
        pendingCount,
        draftCount,
        rejectedCount,
        completionStatus,
      },
    };
  });

  return NextResponse.json({ families: formatted });
}

async function generateNextFamilyCode(): Promise<string> {
  const count = await prisma.family.count();
  let num = 1001 + count;
  for (let i = 0; i < 50; i++) {
    const candidate = `MHL-${num}`;
    const exists = await prisma.family.findUnique({
      where: { familyCode: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    num++;
  }
  return `MHL-${Date.now().toString().slice(-5)}`;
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
    const familyCode = data.familyCode
      ? data.familyCode.toUpperCase()
      : await generateNextFamilyCode();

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
    if (!primaryPhoneNormalized || primaryPhoneNormalized.length < 7) {
      return NextResponse.json(
        { error: "Please enter a valid primary mobile number." },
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

    const passcodeHash = await hashSecret(data.passcode);
    const family = await prisma.family.create({
      data: {
        familyCode,
        familyName: data.familyName,
        headName: data.headName,
        wardOrArea: data.wardOrArea || null,
        address: data.address || null,
        primaryPhone: data.primaryPhone.trim(),
        primaryPhoneNormalized,
        passcodeHash,
        consentGiven: Boolean(data.consentGiven),
        consentAt: data.consentGiven ? new Date() : null,
      },
      select: {
        id: true,
        familyCode: true,
        familyName: true,
        headName: true,
        wardOrArea: true,
        address: true,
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

    return NextResponse.json({ family }, { status: 201 });
  } catch (err) {
    console.error("Create family error:", err);
    return NextResponse.json(
      { error: "Failed to create family." },
      { status: 500 }
    );
  }
}
