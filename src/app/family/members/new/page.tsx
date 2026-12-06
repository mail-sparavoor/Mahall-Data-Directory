import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { getActiveMasterData } from "@/lib/master-data";
import { MemberForm } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function NewFamilyMemberPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") redirect("/login");

  const masterData = await getActiveMasterData();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Add Family Member
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Fill in personal, professional, education, skills, and language
          details. You can save as a draft or submit for directory approval.
        </p>
      </div>

      <MemberForm
        role="FAMILY_HEAD"
        masterData={masterData}
        defaultFamilyId={session.familyId}
        familyLabel={`${session.familyCode} — ${session.familyName}`}
        redirectAfterSave="/family/members"
      />
    </div>
  );
}
