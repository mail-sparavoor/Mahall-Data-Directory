import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession } from "@/lib/auth";
import {
  memberFullInclude,
  updateMemberWithRelations,
} from "@/lib/member-service";
import { memberUpsertSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const member = await prisma.member.findUnique({
    where: { id },
    include: memberFullInclude,
  });

  if (!member) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  // Strict family isolation
  if (session.role === "FAMILY_HEAD" && member.familyId !== session.familyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ member });
}

const moderationSchema = z.object({
  moderationAction: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().trim().max(400).optional().nullable(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.member.findUnique({
    where: { id },
    select: { id: true, familyId: true, fullName: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  if (session.role === "FAMILY_HEAD" && existing.familyId !== session.familyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();

    // Quick Admin Approve / Reject endpoint
    if (body.moderationAction) {
      if (session.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const modParsed = moderationSchema.safeParse(body);
      if (!modParsed.success) {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
      }

      const newStatus =
        modParsed.data.moderationAction === "APPROVE" ? "APPROVED" : "REJECTED";
      const updated = await prisma.member.update({
        where: { id },
        data: {
          status: newStatus,
          rejectionReason:
            newStatus === "REJECTED"
              ? modParsed.data.rejectionReason || "Please review and resubmit."
              : null,
          reviewedAt: new Date(),
        },
        include: memberFullInclude,
      });

      await logActivity({
        actorRole: "ADMIN",
        actorId: session.userId,
        actorLabel: session.name,
        adminUserId: session.userId,
        familyId: existing.familyId,
        action:
          newStatus === "APPROVED" ? "APPROVE_MEMBER" : "REJECT_MEMBER",
        entityType: "MEMBER",
        entityId: id,
        details: {
          fullName: existing.fullName,
          rejectionReason: updated.rejectionReason,
        },
      });

      revalidateTag("analytics", { expire: 0 });

      return NextResponse.json({ member: updated });
    }

    // Full member profile update
    const parsed = memberUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid member profile data.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const updated = await updateMemberWithRelations({
      memberId: id,
      familyId: existing.familyId,
      input: parsed.data,
      actorRole: session.role,
    });

    await logActivity({
      actorRole: session.role,
      actorId: session.role === "ADMIN" ? session.userId : session.familyId,
      actorLabel:
        session.role === "ADMIN"
          ? session.name
          : `${session.headName} (${session.familyCode})`,
      adminUserId: session.role === "ADMIN" ? session.userId : null,
      familyId: existing.familyId,
      action:
        updated.status === "DRAFT" ? "SAVE_MEMBER_DRAFT" : "UPDATE_MEMBER",
      entityType: "MEMBER",
      entityId: id,
      details: { fullName: updated.fullName, status: updated.status },
    });

    revalidateTag("analytics", { expire: 0 });

    return NextResponse.json({ member: updated });
  } catch (err) {
    console.error("Update member error:", err);
    return NextResponse.json(
      { error: "Failed to update member profile." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.member.findUnique({
    where: { id },
    select: { id: true, familyId: true, fullName: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  if (session.role === "FAMILY_HEAD" && existing.familyId !== session.familyId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.member.delete({ where: { id } });

  await logActivity({
    actorRole: session.role,
    actorId: session.role === "ADMIN" ? session.userId : session.familyId,
    actorLabel:
      session.role === "ADMIN"
        ? session.name
        : `${session.headName} (${session.familyCode})`,
    adminUserId: session.role === "ADMIN" ? session.userId : null,
    familyId: existing.familyId,
    action: "DELETE_MEMBER",
    entityType: "MEMBER",
    entityId: id,
    details: { fullName: existing.fullName },
  });

  revalidateTag("analytics", { expire: 0 });

  return NextResponse.json({ ok: true });
}
