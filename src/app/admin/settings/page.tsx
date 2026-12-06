import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminSettingsClient } from "@/components/admin-settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [settings, logs] = await Promise.all([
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

  const rawFields = (settings.visibleFieldsJson ?? {}) as Record<
    string,
    boolean
  >;

  return (
    <AdminSettingsClient
      initialSettings={{
        mahallName: settings.mahallName,
        showMobileToAdminOnly: settings.showMobileToAdminOnly,
        allowWhatsappContact: settings.allowWhatsappContact,
        allowPhoneContact: settings.allowPhoneContact,
        includePendingInDirectory: settings.includePendingInDirectory,
        requireMemberConsent: settings.requireMemberConsent,
        visibleFieldsJson: {
          showDob: rawFields.showDob ?? true,
          showBloodGroup: rawFields.showBloodGroup ?? true,
          showOrganization: rawFields.showOrganization ?? true,
          showWhatsapp: rawFields.showWhatsapp ?? true,
          showMobile: rawFields.showMobile ?? true,
        },
      }}
      activityLogs={logs.map((l) => ({
        id: l.id,
        actorRole: l.actorRole,
        actorLabel: l.actorLabel,
        action: l.action,
        entityType: l.entityType,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
