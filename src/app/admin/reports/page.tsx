import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { getActiveMasterData } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import { AdminReportsClient } from "@/components/admin-reports-client";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [masterData, totalFamilies, totalMembers] = await Promise.all([
    getActiveMasterData(),
    prisma.family.count(),
    prisma.member.count(),
  ]);

  return (
    <AdminReportsClient
      jobCategories={masterData.jobCategories}
      skills={masterData.skills.map((s) => ({ id: s.id, name: s.name }))}
      languages={masterData.languages}
      totalFamilies={totalFamilies}
      totalMembers={totalMembers}
    />
  );
}
