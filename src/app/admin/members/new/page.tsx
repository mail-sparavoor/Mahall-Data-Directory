import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMasterData } from "@/lib/master-data";
import { MemberForm } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function AdminNewMemberPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [masterData, families, sp] = await Promise.all([
    getActiveMasterData(),
    prisma.family.findMany({
      where: { isActive: true },
      orderBy: { familyCode: "asc" },
      select: { id: true, familyCode: true, familyName: true },
    }),
    searchParams,
  ]);

  const spouseOfId =
    typeof sp.spouseOfId === "string" ? sp.spouseOfId : undefined;
  const spouseOfName =
    typeof sp.spouseOfName === "string" ? sp.spouseOfName : undefined;
  const familyId = typeof sp.familyId === "string" ? sp.familyId : undefined;
  const genderParam = sp.gender === "MALE" ? "MALE" : "FEMALE";

  const spouseContext =
    spouseOfId && spouseOfName
      ? {
          spouseOfId,
          spouseOfName,
          defaultGender: genderParam as "MALE" | "FEMALE",
          defaultFamilyId: familyId,
        }
      : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          {spouseContext
            ? spouseContext.defaultGender === "FEMALE"
              ? `Add Wife\u2019s Details (${spouseContext.spouseOfName})`
              : `Add Husband\u2019s Details (${spouseContext.spouseOfName})`
            : "Add Member to Directory"}
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Select the member&apos;s family and enter their profile details.
        </p>
      </div>

      <MemberForm
        key={spouseContext?.spouseOfId || "new-admin-member"}
        role="ADMIN"
        masterData={masterData}
        families={families}
        defaultFamilyId={familyId}
        newMemberBasePath="/admin/members/new"
        spouseContext={spouseContext}
        redirectAfterSave="/admin/directory"
      />
    </div>
  );
}
