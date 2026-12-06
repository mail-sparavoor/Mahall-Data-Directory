import { notFound, redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { memberFullInclude } from "@/lib/member-service";
import { getActiveMasterData } from "@/lib/master-data";
import { MemberForm } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function EditFamilyMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") redirect("/login");

  const { id } = await params;
  const member = await prisma.member.findUnique({
    where: { id },
    include: memberFullInclude,
  });

  // Strict family isolation
  if (!member || member.familyId !== session.familyId) {
    notFound();
  }

  const masterData = await getActiveMasterData();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Edit Member: {member.fullName}
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Update details, save as draft, or submit updated profile.
        </p>
      </div>

      <MemberForm
        role="FAMILY_HEAD"
        masterData={masterData}
        defaultFamilyId={session.familyId}
        familyLabel={`${session.familyCode} — ${session.familyName}`}
        initialMember={{
          id: member.id,
          familyId: member.familyId,
          fullName: member.fullName,
          dateOfBirth: member.dateOfBirth
            ? member.dateOfBirth.toISOString()
            : null,
          gender: member.gender,
          maritalStatus: member.maritalStatus,
          whatsappNumber: member.whatsappNumber,
          mobileNumber: member.mobileNumber,
          bloodGroup: member.bloodGroup,
          occupationType: member.occupationType,
          status: member.status,
          rejectionReason: member.rejectionReason,
          consentGiven: member.consentGiven,
          occupations: member.occupations,
          educations: member.educations,
          skills: member.skills.map((s) => ({
            skillId: s.skillId,
            expertiseLevel: s.expertiseLevel,
            yearsOfExperience: s.yearsOfExperience,
          })),
          languages: member.languages.map((l) => ({
            languageId: l.languageId,
            proficiency: l.proficiency,
          })),
        }}
        redirectAfterSave="/family/members"
      />
    </div>
  );
}
