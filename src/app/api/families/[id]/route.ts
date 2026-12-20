import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession, hashSecret } from "@/lib/auth";
import { updateFamilySchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { normalizePhoneKey } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (session.role === "FAMILY_HEAD" && session.familyId !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const family = await prisma.family.findUnique({
    where: { id },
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
        orderBy: { createdAt: "asc" },
        include: {
          educations: true,
          occupations: true,
          skills: { include: { skill: { include: { skillCategory: true } } } },
          languages: { include: { language: true } },
        },
      },
    },
  });

  if (!family) {
    return NextResponse.json({ error: "Family not found" }, { status: 404 });
  }

  return NextResponse.json({ family });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (session.role === "FAMILY_HEAD" && session.familyId !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = updateFamilySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (data.familyCode !== undefined) {
      if (session.role !== "ADMIN") {
        return NextResponse.json({ error: "Only an admin can change the house number." }, { status: 403 });
      }
      const familyCode = data.familyCode.toUpperCase();
      const conflict = await prisma.family.findFirst({
        where: { familyCode, id: { not: id } },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          { error: "Another family already uses this Mahall House Number." },
          { status: 409 }
        );
      }
      updateData.familyCode = familyCode;
    }

    if (data.familyName !== undefined) updateData.familyName = data.familyName;
    if (data.headName !== undefined) updateData.headName = data.headName;
    if (data.wardOrArea !== undefined) updateData.wardOrArea = data.wardOrArea;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.primaryPhone !== undefined) {
      updateData.primaryPhone = data.primaryPhone;
      const norm = normalizePhoneKey(data.primaryPhone);
      if (norm) {
        const conflict = await prisma.family.findFirst({
          where: { primaryPhoneNormalized: norm, id: { not: id } },
          select: { id: true },
        });
        if (conflict) {
          return NextResponse.json(
            { error: "Another family already uses this primary mobile number." },
            { status: 409 }
          );
        }
        updateData.primaryPhoneNormalized = norm;
      } else {
        updateData.primaryPhoneNormalized = null;
      }
    }
    if (data.consentGiven !== undefined) {
      updateData.consentGiven = data.consentGiven;
      updateData.consentAt = data.consentGiven ? new Date() : null;
    }

    // Only Admin can toggle active status or reset passcode
    if (session.role === "ADMIN") {
      if (data.isActive !== undefined) updateData.isActive = data.isActive;
      if (data.newPasscode) {
        updateData.passcodeHash = await hashSecret(data.newPasscode);
      }
    }

    const updated = await prisma.family.update({
      where: { id },
      data: updateData,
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
        updatedAt: true,
      },
    });

    await logActivity({
      actorRole: session.role,
      actorId: session.role === "ADMIN" ? session.userId : session.familyId,
      actorLabel:
        session.role === "ADMIN"
          ? session.name
          : `${session.headName} (${session.familyCode})`,
      adminUserId: session.role === "ADMIN" ? session.userId : null,
      familyId: updated.id,
      action: "UPDATE_FAMILY",
      entityType: "FAMILY",
      entityId: updated.id,
      details: {
        familyCode: updated.familyCode,
        passcodeReset: Boolean(data.newPasscode && session.role === "ADMIN"),
      },
    });

    revalidateTag("session-actors", { expire: 0 });
    revalidateTag("analytics", { expire: 0 });
    return NextResponse.json({ family: updated });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Another family already uses this Mahall House Number or primary mobile number." },
        { status: 409 }
      );
    }
    console.error("Update family error:", err);
    return NextResponse.json(
      { error: "Failed to update family." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const family = await prisma.family.findUnique({
    where: { id },
    select: { id: true, familyCode: true, familyName: true },
  });
  if (!family) {
    return NextResponse.json({ error: "Family not found." }, { status: 404 });
  }

  try {
    await prisma.family.delete({ where: { id } });
    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "DELETE_FAMILY",
      entityType: "FAMILY",
      entityId: family.id,
      details: { familyCode: family.familyCode, familyName: family.familyName },
    });

    revalidateTag("session-actors", { expire: 0 });
    revalidateTag("analytics", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete family error:", error);
    return NextResponse.json(
      { error: "Failed to delete family." },
      { status: 500 }
    );
  }
}
