import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession } from "@/lib/auth";
import { getDirectorySettings } from "@/lib/settings";
import { queryDirectoryMembers } from "@/lib/directory-query";
import { createMemberWithRelations } from "@/lib/member-service";
import { memberUpsertSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";
import { MemberStatus, OccupationType } from "@prisma/client";

export async function GET(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;

  // Strict family isolation: Family Head can only query their own familyId
  if (session.role === "FAMILY_HEAD") {
    const result = await queryDirectoryMembers({
      familyId: session.familyId,
      status: (sp.get("status") as MemberStatus | "ALL") || "ALL",
      q: sp.get("q") || undefined,
      page: Number(sp.get("page") || 1),
      pageSize: Number(sp.get("pageSize") || 50),
    });
    return NextResponse.json(result);
  }

  // Admin: respect directory settings for default status if not explicitly chosen
  const settings = await getDirectorySettings();

  const requestedStatus = sp.get("status") as MemberStatus | "ALL" | null;
  const effectiveStatus: MemberStatus | "ALL" =
    requestedStatus ||
    (settings?.includePendingInDirectory ? "ALL" : "APPROVED");

  const result = await queryDirectoryMembers({
    q: sp.get("q") || undefined,
    profession: sp.get("profession") || undefined,
    jobCategory: sp.get("jobCategory") || undefined,
    educationType: sp.get("educationType") || undefined,
    course: sp.get("course") || undefined,
    specialisation: sp.get("specialisation") || undefined,
    institution: sp.get("institution") || undefined,
    skill: sp.get("skill") || undefined,
    skillCategory: sp.get("skillCategory") || undefined,
    language: sp.get("language") || undefined,
    location: sp.get("location") || undefined,
    outsideKerala: sp.get("outsideKerala") === "true",
    bloodGroup: sp.get("bloodGroup") || undefined,
    occupationType: (sp.get("occupationType") as OccupationType) || undefined,
    experienceBucket:
      (sp.get("experienceBucket") as "0-2" | "2-5" | "5-10" | "10+") ||
      undefined,
    status: effectiveStatus,
    familyId: sp.get("familyId") || undefined,
    page: Number(sp.get("page") || 1),
    pageSize: Number(sp.get("pageSize") || 20),
  });

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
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

    const input = parsed.data;
    const targetFamilyId =
      session.role === "FAMILY_HEAD"
        ? session.familyId
        : input.familyId;

    if (!targetFamilyId) {
      return NextResponse.json(
        { error: "Family ID is required." },
        { status: 400 }
      );
    }

    const familyExists = await prisma.family.findUnique({
      where: { id: targetFamilyId },
      select: { id: true, familyCode: true },
    });
    if (!familyExists) {
      return NextResponse.json(
        { error: "Target family not found." },
        { status: 404 }
      );
    }

    const member = await createMemberWithRelations({
      familyId: targetFamilyId,
      input,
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
      familyId: targetFamilyId,
      action:
        member.status === "DRAFT"
          ? "SAVE_MEMBER_DRAFT"
          : session.role === "ADMIN"
            ? "CREATE_MEMBER_ADMIN"
            : "SUBMIT_MEMBER",
      entityType: "MEMBER",
      entityId: member.id,
      details: {
        fullName: member.fullName,
        status: member.status,
      },
    });

    revalidateTag("analytics", { expire: 0 });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    console.error("Create member error:", err);
    return NextResponse.json(
      { error: "Failed to save member profile." },
      { status: 500 }
    );
  }
}
