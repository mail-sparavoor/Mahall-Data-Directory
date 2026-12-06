import { MemberStatus, Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { detectOutsideKerala } from "./utils";
import { z } from "zod";
import { memberUpsertSchema } from "./validators";

export type MemberUpsertInput = z.infer<typeof memberUpsertSchema>;

export function computePrimaryOccupationSummary(
  occupations: MemberUpsertInput["occupations"]
) {
  if (!occupations.length) {
    return {
      primaryProfession: null,
      primaryJobCategory: null,
      primaryOrganization: null,
      primaryJobLocation: null,
      isOutsideKerala: false,
      totalExperienceYears: null,
    };
  }

  const current =
    occupations.find((o) => o.isCurrent) ?? occupations[0];

  const maxOrSumExp = occupations.reduce<number | null>((acc, o) => {
    if (typeof o.experienceYears === "number" && !Number.isNaN(o.experienceYears)) {
      return (acc ?? 0) + o.experienceYears;
    }
    return acc;
  }, null);

  return {
    primaryProfession: current.professionName.trim() || null,
    primaryJobCategory: current.jobCategoryName?.trim() || null,
    primaryOrganization: current.organization?.trim() || null,
    primaryJobLocation: current.jobLocation?.trim() || null,
    isOutsideKerala: detectOutsideKerala(current.jobLocation),
    totalExperienceYears: maxOrSumExp,
  };
}

export function resolveMemberStatus(
  role: "ADMIN" | "FAMILY_HEAD",
  action: MemberUpsertInput["submissionAction"]
): MemberStatus {
  if (action === "DRAFT") return "DRAFT";
  if (role === "ADMIN") {
    if (action === "REJECT") return "REJECTED";
    return "APPROVED";
  }
  return "PENDING";
}

export const memberFullInclude = {
  family: {
    select: {
      id: true,
      familyCode: true,
      familyName: true,
      headName: true,
      wardOrArea: true,
      primaryPhone: true,
    },
  },
  educations: {
    orderBy: { createdAt: "asc" as const },
  },
  occupations: {
    orderBy: [{ isCurrent: "desc" as const }, { createdAt: "asc" as const }],
  },
  skills: {
    include: {
      skill: {
        include: {
          skillCategory: true,
        },
      },
    },
  },
  languages: {
    include: {
      language: true,
    },
  },
  spouseOf: {
    select: { id: true, fullName: true },
  },
  spouses: {
    select: { id: true, fullName: true },
  },
} satisfies Prisma.MemberInclude;

export async function createMemberWithRelations(params: {
  familyId: string;
  input: MemberUpsertInput;
  actorRole: "ADMIN" | "FAMILY_HEAD";
}) {
  const { familyId, input, actorRole } = params;
  const summary = computePrimaryOccupationSummary(input.occupations);
  const status = resolveMemberStatus(actorRole, input.submissionAction);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const member = await tx.member.create({
      data: {
        familyId,
        fullName: input.fullName.trim(),
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
        gender: input.gender,
        maritalStatus: input.maritalStatus ?? "SINGLE",
        ...(input.spouseOfId !== undefined
          ? { spouseOfId: input.spouseOfId || null }
          : {}),
        whatsappNumber: input.whatsappNumber?.trim() || null,
        mobileNumber: input.mobileNumber?.trim() || null,
        bloodGroup: input.bloodGroup?.trim() || null,
        occupationType: input.occupationType,
        ...summary,
        status,
        rejectionReason:
          status === "REJECTED" ? input.rejectionReason?.trim() || null : null,
        consentGiven: input.consentGiven,
        consentAt: input.consentGiven ? now : null,
        submittedAt: status !== "DRAFT" ? now : null,
        reviewedAt: status === "APPROVED" || status === "REJECTED" ? now : null,
        educations: {
          create: input.educations.map((ed) => ({
            educationTypeId: ed.educationTypeId || null,
            educationTypeName: ed.educationTypeName.trim(),
            courseId: ed.courseId || null,
            courseName: ed.courseName.trim(),
            specialisation: ed.specialisation?.trim() || null,
            institutionName: ed.institutionName?.trim() || null,
            qualificationStatus: ed.qualificationStatus,
            completionYear:
              typeof ed.completionYear === "number" ? ed.completionYear : null,
          })),
        },
        occupations: {
          create: input.occupations.map((occ, idx) => ({
            professionId: occ.professionId || null,
            professionName: occ.professionName.trim(),
            jobCategoryId: occ.jobCategoryId || null,
            jobCategoryName: occ.jobCategoryName?.trim() || null,
            organization: occ.organization?.trim() || null,
            jobLocation: occ.jobLocation?.trim() || null,
            experienceYears:
              typeof occ.experienceYears === "number"
                ? occ.experienceYears
                : null,
            isCurrent: idx === 0 ? occ.isCurrent ?? true : Boolean(occ.isCurrent),
          })),
        },
        skills: {
          create: input.skills.map((sk) => ({
            skillId: sk.skillId,
            expertiseLevel: sk.expertiseLevel?.trim() || null,
            yearsOfExperience:
              typeof sk.yearsOfExperience === "number"
                ? sk.yearsOfExperience
                : null,
          })),
        },
        languages: {
          create: input.languages.map((lang) => ({
            languageId: lang.languageId,
            proficiency: lang.proficiency?.trim() || null,
          })),
        },
      },
      include: memberFullInclude,
    });

    if (input.skillSuggestions.length > 0) {
      await tx.skillSuggestion.createMany({
        data: input.skillSuggestions.map((s) => ({
          name: s.name.trim(),
          suggestedCategory: s.suggestedCategory?.trim() || null,
          suggestedByFamilyId: familyId,
          memberId: member.id,
        })),
      });
    }

    return member;
  });
}

export async function updateMemberWithRelations(params: {
  memberId: string;
  familyId: string;
  input: MemberUpsertInput;
  actorRole: "ADMIN" | "FAMILY_HEAD";
}) {
  const { memberId, familyId, input, actorRole } = params;
  const summary = computePrimaryOccupationSummary(input.occupations);
  const status = resolveMemberStatus(actorRole, input.submissionAction);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    await tx.memberEducation.deleteMany({ where: { memberId } });
    await tx.memberOccupation.deleteMany({ where: { memberId } });
    await tx.memberSkill.deleteMany({ where: { memberId } });
    await tx.memberLanguage.deleteMany({ where: { memberId } });

    const member = await tx.member.update({
      where: { id: memberId },
      data: {
        fullName: input.fullName.trim(),
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
        gender: input.gender,
        maritalStatus: input.maritalStatus ?? "SINGLE",
        ...(input.spouseOfId !== undefined
          ? { spouseOfId: input.spouseOfId || null }
          : {}),
        whatsappNumber: input.whatsappNumber?.trim() || null,
        mobileNumber: input.mobileNumber?.trim() || null,
        bloodGroup: input.bloodGroup?.trim() || null,
        occupationType: input.occupationType,
        ...summary,
        status,
        rejectionReason:
          status === "REJECTED" ? input.rejectionReason?.trim() || null : null,
        consentGiven: input.consentGiven,
        consentAt: input.consentGiven ? now : null,
        submittedAt: status !== "DRAFT" ? now : undefined,
        reviewedAt:
          status === "APPROVED" || status === "REJECTED" ? now : undefined,
        educations: {
          create: input.educations.map((ed) => ({
            educationTypeId: ed.educationTypeId || null,
            educationTypeName: ed.educationTypeName.trim(),
            courseId: ed.courseId || null,
            courseName: ed.courseName.trim(),
            specialisation: ed.specialisation?.trim() || null,
            institutionName: ed.institutionName?.trim() || null,
            qualificationStatus: ed.qualificationStatus,
            completionYear:
              typeof ed.completionYear === "number" ? ed.completionYear : null,
          })),
        },
        occupations: {
          create: input.occupations.map((occ, idx) => ({
            professionId: occ.professionId || null,
            professionName: occ.professionName.trim(),
            jobCategoryId: occ.jobCategoryId || null,
            jobCategoryName: occ.jobCategoryName?.trim() || null,
            organization: occ.organization?.trim() || null,
            jobLocation: occ.jobLocation?.trim() || null,
            experienceYears:
              typeof occ.experienceYears === "number"
                ? occ.experienceYears
                : null,
            isCurrent: idx === 0 ? occ.isCurrent ?? true : Boolean(occ.isCurrent),
          })),
        },
        skills: {
          create: input.skills.map((sk) => ({
            skillId: sk.skillId,
            expertiseLevel: sk.expertiseLevel?.trim() || null,
            yearsOfExperience:
              typeof sk.yearsOfExperience === "number"
                ? sk.yearsOfExperience
                : null,
          })),
        },
        languages: {
          create: input.languages.map((lang) => ({
            languageId: lang.languageId,
            proficiency: lang.proficiency?.trim() || null,
          })),
        },
      },
      include: memberFullInclude,
    });

    if (input.skillSuggestions.length > 0) {
      await tx.skillSuggestion.createMany({
        data: input.skillSuggestions.map((s) => ({
          name: s.name.trim(),
          suggestedCategory: s.suggestedCategory?.trim() || null,
          suggestedByFamilyId: familyId,
          memberId: member.id,
        })),
      });
    }

    return member;
  });
}
