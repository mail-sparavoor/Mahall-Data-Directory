import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { queryDirectoryMembers } from "@/lib/directory-query";
import { getActiveMasterData } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import {
  AdminDirectoryClient,
  DirectoryInitialFilters,
} from "@/components/admin-directory-client";
import type { MemberStatus, OccupationType } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const sp = await searchParams;
  const str = (key: string) => {
    const val = sp[key];
    return typeof val === "string" ? val : "";
  };

  const settings = await prisma.directorySettings.findUnique({
    where: { id: "default" },
  });

  const statusParam = str("status");
  const effectiveStatus =
    (statusParam as MemberStatus | "ALL") ||
    (settings?.includePendingInDirectory ? "ALL" : "ALL");

  const initialFilters: DirectoryInitialFilters = {
    q: str("q"),
    profession: str("profession"),
    jobCategory: str("jobCategory"),
    educationType: str("educationType"),
    course: str("course"),
    specialisation: str("specialisation"),
    institution: str("institution"),
    skill: str("skill"),
    skillCategory: str("skillCategory"),
    language: str("language"),
    location: str("location"),
    outsideKerala: str("outsideKerala") === "true",
    bloodGroup: str("bloodGroup"),
    occupationType: str("occupationType"),
    experienceBucket: str("experienceBucket"),
    status: effectiveStatus,
    page: Math.max(1, Number(str("page") || 1)),
  };

  const [result, masterData] = await Promise.all([
    queryDirectoryMembers({
      q: initialFilters.q || undefined,
      profession: initialFilters.profession || undefined,
      jobCategory: initialFilters.jobCategory || undefined,
      educationType: initialFilters.educationType || undefined,
      course: initialFilters.course || undefined,
      specialisation: initialFilters.specialisation || undefined,
      institution: initialFilters.institution || undefined,
      skill: initialFilters.skill || undefined,
      skillCategory: initialFilters.skillCategory || undefined,
      language: initialFilters.language || undefined,
      location: initialFilters.location || undefined,
      outsideKerala: initialFilters.outsideKerala,
      bloodGroup: initialFilters.bloodGroup || undefined,
      occupationType:
        (initialFilters.occupationType as OccupationType) || undefined,
      experienceBucket:
        (initialFilters.experienceBucket as "0-2" | "2-5" | "5-10" | "10+") ||
        undefined,
      status: (initialFilters.status as MemberStatus | "ALL") || "ALL",
      page: initialFilters.page,
      pageSize: 18,
    }),
    getActiveMasterData(),
  ]);

  return (
    <AdminDirectoryClient
      initialData={result}
      initialFilters={initialFilters}
      masterData={masterData}
      contactSettings={{
        allowWhatsappContact: settings?.allowWhatsappContact ?? true,
        allowPhoneContact: settings?.allowPhoneContact ?? true,
      }}
    />
  );
}
