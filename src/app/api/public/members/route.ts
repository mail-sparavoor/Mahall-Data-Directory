import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyPublicSubmissionToken } from "@/lib/auth";
import { memberUpsertSchema } from "@/lib/validators";
import { createMemberWithRelations } from "@/lib/member-service";
import { logActivity } from "@/lib/activity";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const tokenPayload = await verifyPublicSubmissionToken(
      typeof body?.submissionToken === "string"
        ? body.submissionToken
        : undefined
    );

    if (!tokenPayload) {
      return NextResponse.json(
        {
          error:
            "Family verification expired or invalid. Please re-enter your family primary number.",
        },
        { status: 401 }
      );
    }

    const family = await prisma.family.findUnique({
      where: { id: tokenPayload.familyId },
      select: { id: true, isActive: true, familyName: true, headName: true, familyCode: true },
    });

    if (!family || !family.isActive) {
      return NextResponse.json(
        { error: "Family account is inactive or not found." },
        { status: 403 }
      );
    }

    const parsed = memberUpsertSchema.safeParse({
      ...body,
      submissionAction: "SUBMIT", // Public link always submits for review (never draft or auto-approved)
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Please check the member form.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const member = await createMemberWithRelations({
      familyId: family.id,
      input: { ...parsed.data, submissionAction: "SUBMIT" },
      actorRole: "FAMILY_HEAD",
    });

    await logActivity({
      actorRole: "FAMILY_HEAD",
      actorId: family.id,
      actorLabel: `${family.headName} (Public Link)`,
      familyId: family.id,
      action: "PUBLIC_SUBMIT_MEMBER",
      entityType: "MEMBER",
      entityId: member.id,
      details: {
        fullName: member.fullName,
        status: member.status,
      },
    });

    revalidateTag("analytics", { expire: 0 });

    return NextResponse.json(
      {
        ok: true,
        member: {
          id: member.id,
          fullName: member.fullName,
          gender: member.gender,
          maritalStatus: member.maritalStatus,
          familyId: member.familyId,
          status: member.status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Public submit member error:", err);
    return NextResponse.json(
      { error: "Failed to submit member details." },
      { status: 500 }
    );
  }
}
