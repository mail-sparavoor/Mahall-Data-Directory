import { NextResponse } from "next/server";
import { clearSessionCookie, getVerifiedSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST() {
  const session = await getVerifiedSession();
  if (session) {
    await logActivity({
      actorRole: session.role,
      actorId: session.role === "ADMIN" ? session.userId : session.familyId,
      actorLabel:
        session.role === "ADMIN"
          ? session.name
          : `${session.headName} (${session.familyCode})`,
      adminUserId: session.role === "ADMIN" ? session.userId : null,
      familyId: session.role === "FAMILY_HEAD" ? session.familyId : null,
      action: "LOGOUT",
      entityType: "AUTH",
    });
  }

  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
