import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession } from "@/lib/auth";
import { directorySettingsSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [settings, activityLogs] = await Promise.all([
    prisma.directorySettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  return NextResponse.json({ settings, activityLogs });
}

export async function PATCH(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = directorySettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings." },
        { status: 400 }
      );
    }

    const updated = await prisma.directorySettings.upsert({
      where: { id: "default" },
      update: {
        mahallName: parsed.data.mahallName,
        showMobileToAdminOnly: parsed.data.showMobileToAdminOnly,
        allowWhatsappContact: parsed.data.allowWhatsappContact,
        allowPhoneContact: parsed.data.allowPhoneContact,
        includePendingInDirectory: parsed.data.includePendingInDirectory,
        requireMemberConsent: parsed.data.requireMemberConsent,
        visibleFieldsJson: parsed.data.visibleFieldsJson ?? undefined,
      },
      create: {
        id: "default",
        mahallName: parsed.data.mahallName,
        showMobileToAdminOnly: parsed.data.showMobileToAdminOnly,
        allowWhatsappContact: parsed.data.allowWhatsappContact,
        allowPhoneContact: parsed.data.allowPhoneContact,
        includePendingInDirectory: parsed.data.includePendingInDirectory,
        requireMemberConsent: parsed.data.requireMemberConsent,
        visibleFieldsJson: parsed.data.visibleFieldsJson ?? undefined,
      },
    });

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "UPDATE_SETTINGS",
      entityType: "SETTINGS",
      entityId: "default",
      details: parsed.data,
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}
