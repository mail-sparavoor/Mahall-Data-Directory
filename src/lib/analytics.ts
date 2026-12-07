import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

interface CountRow {
  name: string;
  count: bigint | number;
}

function toChartItems(rows: CountRow[]): Array<{ name: string; count: number }> {
  return rows.map((r) => ({
    name: r.name,
    count: Number(r.count),
  }));
}

export const getAdminAnalytics = unstable_cache(
  async () => {
    const [
      totalFamilies,
      statusOccStats,
      outsideKeralaCount,
      pendingSuggestionsCount,
      expRows,
      byProfessionRows,
      byJobCategoryRows,
      byLocationRows,
      byEducationTypeRows,
      byCourseRows,
      bySpecialisationRows,
      byInstitutionRows,
      bySkillRows,
      bySkillCategoryRows,
      byExpertiseRows,
    ] = await Promise.all([
      prisma.family.count({ where: { isActive: true } }),
      prisma.member.groupBy({
        by: ["status", "occupationType"],
        where: { status: { in: ["APPROVED", "PENDING"] } },
        _count: { _all: true },
      }),
      prisma.member.count({
        where: {
          status: { in: ["APPROVED", "PENDING"] },
          isOutsideKerala: true,
        },
      }),
      prisma.skillSuggestion.count({ where: { status: "PENDING" } }),
      prisma.$queryRaw<Array<{ bucket: string; count: bigint }>>`
        SELECT
          CASE
            WHEN \`totalExperienceYears\` < 2 THEN '0-2'
            WHEN \`totalExperienceYears\` < 5 THEN '2-5'
            WHEN \`totalExperienceYears\` < 10 THEN '5-10'
            ELSE '10+'
          END AS bucket,
          COUNT(*) AS count
        FROM \`Member\`
        WHERE \`status\` IN ('APPROVED', 'PENDING')
          AND \`totalExperienceYears\` IS NOT NULL
        GROUP BY 1
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(mo.\`professionName\`) AS name, COUNT(DISTINCT mo.\`memberId\`) AS count
        FROM \`MemberOccupation\` mo
        INNER JOIN \`Member\` m ON m.\`id\` = mo.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(mo.\`professionName\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(mo.\`jobCategoryName\`) AS name, COUNT(DISTINCT mo.\`memberId\`) AS count
        FROM \`MemberOccupation\` mo
        INNER JOIN \`Member\` m ON m.\`id\` = mo.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(mo.\`jobCategoryName\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(mo.\`jobLocation\`) AS name, COUNT(DISTINCT mo.\`memberId\`) AS count
        FROM \`MemberOccupation\` mo
        INNER JOIN \`Member\` m ON m.\`id\` = mo.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(mo.\`jobLocation\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(me.\`educationTypeName\`) AS name, COUNT(DISTINCT me.\`memberId\`) AS count
        FROM \`MemberEducation\` me
        INNER JOIN \`Member\` m ON m.\`id\` = me.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(me.\`educationTypeName\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(me.\`courseName\`) AS name, COUNT(DISTINCT me.\`memberId\`) AS count
        FROM \`MemberEducation\` me
        INNER JOIN \`Member\` m ON m.\`id\` = me.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(me.\`courseName\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(me.\`specialisation\`) AS name, COUNT(DISTINCT me.\`memberId\`) AS count
        FROM \`MemberEducation\` me
        INNER JOIN \`Member\` m ON m.\`id\` = me.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(me.\`specialisation\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT TRIM(me.\`institutionName\`) AS name, COUNT(DISTINCT me.\`memberId\`) AS count
        FROM \`MemberEducation\` me
        INNER JOIN \`Member\` m ON m.\`id\` = me.\`memberId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND TRIM(COALESCE(me.\`institutionName\`, '')) <> ''
        GROUP BY 1
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT s.\`name\` AS name, COUNT(DISTINCT ms.\`memberId\`) AS count
        FROM \`MemberSkill\` ms
        INNER JOIN \`Member\` m ON m.\`id\` = ms.\`memberId\`
        INNER JOIN \`Skill\` s ON s.\`id\` = ms.\`skillId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
        GROUP BY s.\`name\`
        ORDER BY count DESC, name ASC
        LIMIT 10
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT sc.\`name\` AS name, COUNT(DISTINCT ms.\`memberId\`) AS count
        FROM \`MemberSkill\` ms
        INNER JOIN \`Member\` m ON m.\`id\` = ms.\`memberId\`
        INNER JOIN \`Skill\` s ON s.\`id\` = ms.\`skillId\`
        INNER JOIN \`SkillCategory\` sc ON sc.\`id\` = s.\`skillCategoryId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
        GROUP BY sc.\`name\`
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT s.\`name\` AS name, COUNT(DISTINCT ms.\`memberId\`) AS count
        FROM \`MemberSkill\` ms
        INNER JOIN \`Member\` m ON m.\`id\` = ms.\`memberId\`
        INNER JOIN \`Skill\` s ON s.\`id\` = ms.\`skillId\`
        WHERE m.\`status\` IN ('APPROVED', 'PENDING')
          AND ms.\`expertiseLevel\` IN ('Expert', 'Intermediate')
        GROUP BY s.\`name\`
        ORDER BY count DESC, name ASC
        LIMIT 8
      `,
    ]);

    let totalMembers = 0;
    let workingCount = 0;
    let studyingCount = 0;
    let bothCount = 0;
    let neitherCount = 0;
    let pendingApprovalCount = 0;

    for (const row of statusOccStats) {
      const c = row._count._all;
      totalMembers += c;
      if (row.status === "PENDING") pendingApprovalCount += c;
      if (row.occupationType === "WORKING") workingCount += c;
      else if (row.occupationType === "STUDYING") studyingCount += c;
      else if (row.occupationType === "BOTH") bothCount += c;
      else if (row.occupationType === "NEITHER") neitherCount += c;
    }

    const expMap = new Map(expRows.map((r) => [r.bucket, Number(r.count)]));
    const byExperience = [
      { name: "0-2 yrs", bucket: "0-2", count: expMap.get("0-2") ?? 0 },
      { name: "2-5 yrs", bucket: "2-5", count: expMap.get("2-5") ?? 0 },
      { name: "5-10 yrs", bucket: "5-10", count: expMap.get("5-10") ?? 0 },
      { name: "10+ yrs", bucket: "10+", count: expMap.get("10+") ?? 0 },
    ];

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
        byProfession: toChartItems(byProfessionRows),
        byJobCategory: toChartItems(byJobCategoryRows),
        byLocation: toChartItems(byLocationRows),
        byExperience,
      },
      educational: {
        byEducationType: toChartItems(byEducationTypeRows),
        byCourse: toChartItems(byCourseRows),
        bySpecialisation: toChartItems(bySpecialisationRows),
        byInstitution: toChartItems(byInstitutionRows),
      },
      skills: {
        bySkill: toChartItems(bySkillRows),
        bySkillCategory: toChartItems(bySkillCategoryRows),
        byExpertise: toChartItems(byExpertiseRows),
      },
    };
  },
  ["admin-analytics"],
  { revalidate: 60, tags: ["analytics"] }
);
