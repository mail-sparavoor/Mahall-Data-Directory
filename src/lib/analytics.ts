import { prisma } from "@/lib/prisma";

export async function getAdminAnalytics() {
  const [
    totalFamilies,
    members,
    memberSkills,
    educations,
    occupations,
    pendingSuggestionsCount,
  ] = await Promise.all([
    prisma.family.count({ where: { isActive: true } }),
    prisma.member.findMany({
      where: { status: { in: ["APPROVED", "PENDING"] } },
      select: {
        id: true,
        status: true,
        occupationType: true,
        primaryProfession: true,
        primaryJobCategory: true,
        primaryJobLocation: true,
        isOutsideKerala: true,
        totalExperienceYears: true,
        familyId: true,
      },
    }),
    prisma.memberSkill.findMany({
      where: { member: { status: { in: ["APPROVED", "PENDING"] } } },
      include: {
        skill: {
          include: { skillCategory: true },
        },
      },
    }),
    prisma.memberEducation.findMany({
      where: { member: { status: { in: ["APPROVED", "PENDING"] } } },
      select: {
        memberId: true,
        educationTypeName: true,
        courseName: true,
        specialisation: true,
        institutionName: true,
      },
    }),
    prisma.memberOccupation.findMany({
      where: { member: { status: { in: ["APPROVED", "PENDING"] } } },
      select: {
        memberId: true,
        professionName: true,
        jobCategoryName: true,
        jobLocation: true,
        experienceYears: true,
      },
    }),
    prisma.skillSuggestion.count({ where: { status: "PENDING" } }),
  ]);

  const totalMembers = members.length;
  const workingCount = members.filter(
    (m) => m.occupationType === "WORKING"
  ).length;
  const studyingCount = members.filter(
    (m) => m.occupationType === "STUDYING"
  ).length;
  const bothCount = members.filter((m) => m.occupationType === "BOTH").length;
  const neitherCount = members.filter(
    (m) => m.occupationType === "NEITHER"
  ).length;
  const pendingApprovalCount = members.filter(
    (m) => m.status === "PENDING"
  ).length;
  const outsideKeralaCount = members.filter((m) => m.isOutsideKerala).length;

  function tallyUniqueMembers(
    rows: Array<{ memberId: string; key: string | null | undefined }>
  ) {
    const map = new Map<string, Set<string>>();
    for (const r of rows) {
      const k = r.key?.trim();
      if (!k) continue;
      if (!map.has(k)) map.set(k, new Set());
      map.get(k)!.add(r.memberId);
    }
    return Array.from(map.entries())
      .map(([name, set]) => ({ name, count: set.size }))
      .sort((a, b) => b.count - a.count);
  }

  const byProfession = tallyUniqueMembers(
    occupations.map((o) => ({ memberId: o.memberId, key: o.professionName }))
  );
  const byJobCategory = tallyUniqueMembers(
    occupations.map((o) => ({ memberId: o.memberId, key: o.jobCategoryName }))
  );
  const byLocation = tallyUniqueMembers(
    occupations.map((o) => ({ memberId: o.memberId, key: o.jobLocation }))
  );

  // Experience buckets
  const expBuckets = [
    { name: "0-2 yrs", bucket: "0-2", count: 0 },
    { name: "2-5 yrs", bucket: "2-5", count: 0 },
    { name: "5-10 yrs", bucket: "5-10", count: 0 },
    { name: "10+ yrs", bucket: "10+", count: 0 },
  ];
  for (const m of members) {
    const exp = m.totalExperienceYears;
    if (exp === null || exp === undefined) continue;
    if (exp < 2) expBuckets[0].count++;
    else if (exp < 5) expBuckets[1].count++;
    else if (exp < 10) expBuckets[2].count++;
    else expBuckets[3].count++;
  }

  const byEducationType = tallyUniqueMembers(
    educations.map((e) => ({ memberId: e.memberId, key: e.educationTypeName }))
  );
  const byCourse = tallyUniqueMembers(
    educations.map((e) => ({ memberId: e.memberId, key: e.courseName }))
  );
  const bySpecialisation = tallyUniqueMembers(
    educations.map((e) => ({ memberId: e.memberId, key: e.specialisation }))
  );
  const byInstitution = tallyUniqueMembers(
    educations.map((e) => ({ memberId: e.memberId, key: e.institutionName }))
  );

  const bySkill = tallyUniqueMembers(
    memberSkills.map((ms) => ({ memberId: ms.memberId, key: ms.skill.name }))
  );
  const bySkillCategory = tallyUniqueMembers(
    memberSkills.map((ms) => ({
      memberId: ms.memberId,
      key: ms.skill.skillCategory.name,
    }))
  );

  const expertSkillsMap = new Map<string, Set<string>>();
  for (const ms of memberSkills) {
    if (
      ms.expertiseLevel === "Expert" ||
      ms.expertiseLevel === "Intermediate"
    ) {
      if (!expertSkillsMap.has(ms.skill.name)) {
        expertSkillsMap.set(ms.skill.name, new Set());
      }
      expertSkillsMap.get(ms.skill.name)!.add(ms.memberId);
    }
  }
  const byExpertise = Array.from(expertSkillsMap.entries())
    .map(([name, set]) => ({ name, count: set.size }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    keyStats: {
      totalFamilies,
      totalMembers,
      workingCount,
      studyingCount,
      bothCount,
      neitherCount,
      pendingApprovalCount,
      outsideKeralaCount,
      pendingSuggestionsCount,
    },
    professional: {
      byProfession: byProfession.slice(0, 8),
      byJobCategory: byJobCategory.slice(0, 8),
      byLocation: byLocation.slice(0, 8),
      byExperience: expBuckets,
    },
    educational: {
      byEducationType: byEducationType.slice(0, 8),
      byCourse: byCourse.slice(0, 8),
      bySpecialisation: bySpecialisation.slice(0, 8),
      byInstitution: byInstitution.slice(0, 8),
    },
    skills: {
      bySkill: bySkill.slice(0, 10),
      bySkillCategory: bySkillCategory.slice(0, 8),
      byExpertise,
    },
  };
}
