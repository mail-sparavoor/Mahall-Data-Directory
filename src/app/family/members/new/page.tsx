import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { getActiveMasterData } from "@/lib/master-data";
import { MemberForm } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function NewFamilyMemberPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") redirect("/login");

  const [masterData, sp] = await Promise.all([
    getActiveMasterData(),
    searchParams,
  ]);

  const spouseOfId =
    typeof sp.spouseOfId === "string" ? sp.spouseOfId : undefined;
  const spouseOfName =
    typeof sp.spouseOfName === "string" ? sp.spouseOfName : undefined;
  const genderParam = sp.gender === "MALE" ? "MALE" : "FEMALE";

  const spouseContext =
    spouseOfId && spouseOfName
      ? {
          spouseOfId,
          spouseOfName,
          defaultGender: genderParam as "MALE" | "FEMALE",
          defaultFamilyId: session.familyId,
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
            : "Add Family Member"}
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Fill in personal, professional, education, skills, and language
          details. You can save as a draft or submit for directory approval.
        </p>
      </div>

      <MemberForm
        key={spouseContext?.spouseOfId || "new-family-member"}
        role="FAMILY_HEAD"
        masterData={masterData}
        defaultFamilyId={session.familyId}
        familyLabel={`${session.familyCode} — ${session.familyName}`}
        newMemberBasePath="/family/members/new"
        spouseContext={spouseContext}
        redirectAfterSave="/family/members"
      />
    </div>
  );
}
