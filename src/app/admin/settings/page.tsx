import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { getDirectorySettings } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { AdminSettingsClient } from "@/components/admin-settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [settings, logs] = await Promise.all([
    getDirectorySettings(),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        actorRole: true,
        actorLabel: true,
        action: true,
        entityType: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <AdminSettingsClient
      initialSettings={settings}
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
