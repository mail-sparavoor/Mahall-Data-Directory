import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminReportsClient } from "@/components/admin-reports-client";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [jobCategories, skills, languages, totalFamilies, totalMembers] =
    await Promise.all([
      prisma.jobCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.skill.findMany({
        where: { isActive: true, isApproved: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.language.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.family.count(),
      prisma.member.count(),
    ]);

  return (
    <AdminReportsClient
      jobCategories={jobCategories}
      skills={skills}
      languages={languages}
      totalFamilies={totalFamilies}
      totalMembers={totalMembers}
    />
  );
}
