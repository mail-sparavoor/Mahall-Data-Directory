import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminMasterDataClient } from "@/components/admin-master-data-client";

export const dynamic = "force-dynamic";

export default async function AdminMasterDataPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [
    jobCategories,
    professions,
    educationTypes,
    courses,
    skillCategories,
    skills,
    languages,
    skillSuggestions,
  ] = await Promise.all([
    prisma.jobCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.profession.findMany({
      include: { jobCategory: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.educationType.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.course.findMany({
      include: { educationType: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.skillCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.skill.findMany({
      include: { skillCategory: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.language.findMany({ orderBy: { name: "asc" } }),
    prisma.skillSuggestion.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  return (
    <AdminMasterDataClient
      data={{
        jobCategories,
        professions,
        educationTypes,
        courses,
        skillCategories,
        skills,
        languages,
        skillSuggestions,
      }}
    />
  );
}
