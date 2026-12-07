import { MemberStatus, OccupationType, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export const directoryMemberSelect = {
  id: true,
  familyId: true,
  fullName: true,
  gender: true,
  bloodGroup: true,
  whatsappNumber: true,
  mobileNumber: true,
  occupationType: true,
  primaryProfession: true,
  primaryJobCategory: true,
  primaryOrganization: true,
  primaryJobLocation: true,
  isOutsideKerala: true,
  totalExperienceYears: true,
  status: true,
  rejectionReason: true,
  family: {
    select: {
      id: true,
      familyCode: true,
      familyName: true,
      wardOrArea: true,
    },
  },
  educations: {
    orderBy: { createdAt: "asc" as const },
    take: 2,
    select: {
      id: true,
      educationTypeName: true,
      courseName: true,
      specialisation: true,
      institutionName: true,
      qualificationStatus: true,
    },
  },
  skills: {
    take: 5,
    select: {
      id: true,
      expertiseLevel: true,
      skill: {
        select: {
          id: true,
          name: true,
          skillCategory: {
            select: { name: true },
          },
        },
      },
    },
  },
  languages: {
    take: 3,
    select: {
      id: true,
      language: {
        select: { id: true, name: true },
      },
    },
  },
} satisfies Prisma.MemberSelect;

export interface DirectoryFilters {
  q?: string;
  profession?: string;
  jobCategory?: string;
  educationType?: string;
  course?: string;
  specialisation?: string;
  institution?: string;
  skill?: string;
  skillCategory?: string;
  language?: string;
  location?: string;
  outsideKerala?: boolean;
  bloodGroup?: string;
  occupationType?: OccupationType | "";
  experienceBucket?: "0-2" | "2-5" | "5-10" | "10+" | "";
  status?: MemberStatus | "ALL" | "";
  familyId?: string;
  page?: number;
  pageSize?: number;
}

export function buildDirectoryWhereClause(
  filters: DirectoryFilters
): Prisma.MemberWhereInput {
  const andConditions: Prisma.MemberWhereInput[] = [];

  if (filters.status && filters.status !== "ALL") {
    andConditions.push({ status: filters.status });
  } else if (!filters.status) {
    // Default for directory if unspecified: show approved & pending unless overridden
    andConditions.push({ status: { in: ["APPROVED", "PENDING"] } });
  }

  if (filters.familyId) {
    andConditions.push({ familyId: filters.familyId });
  }

  if (filters.occupationType) {
    andConditions.push({ occupationType: filters.occupationType });
  }

  if (filters.bloodGroup) {
    andConditions.push({
      bloodGroup: { equals: filters.bloodGroup },
    });
  }

  if (filters.outsideKerala) {
    andConditions.push({ isOutsideKerala: true });
  }

  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim();
    andConditions.push({
      OR: [
        { fullName: { contains: q } },
        { primaryProfession: { contains: q } },
        { primaryJobCategory: { contains: q } },
        { primaryOrganization: { contains: q } },
        { primaryJobLocation: { contains: q } },
        { bloodGroup: { contains: q } },
        {
          family: {
            OR: [
              { familyName: { contains: q } },
              { familyCode: { contains: q } },
            ],
          },
        },
        {
          occupations: {
            some: {
              OR: [
                { professionName: { contains: q } },
                { jobCategoryName: { contains: q } },
                { jobLocation: { contains: q } },
                { organization: { contains: q } },
              ],
            },
          },
        },
        {
          educations: {
            some: {
              OR: [
                { educationTypeName: { contains: q } },
                { courseName: { contains: q } },
                { specialisation: { contains: q } },
                { institutionName: { contains: q } },
              ],
            },
          },
        },
        {
          skills: {
            some: {
              skill: {
                OR: [
                  { name: { contains: q } },
                  {
                    skillCategory: {
                      name: { contains: q },
                    },
                  },
                ],
              },
            },
          },
        },
        {
          languages: {
            some: {
              language: { name: { contains: q } },
            },
          },
        },
      ],
    });
  }

  if (filters.profession && filters.profession.trim()) {
    const p = filters.profession.trim();
    andConditions.push({
      OR: [
        { primaryProfession: { contains: p } },
        {
          occupations: {
            some: { professionName: { contains: p } },
          },
        },
      ],
    });
  }

  if (filters.jobCategory && filters.jobCategory.trim()) {
    const jc = filters.jobCategory.trim();
    andConditions.push({
      OR: [
        { primaryJobCategory: { contains: jc } },
        {
          occupations: {
            some: { jobCategoryName: { contains: jc } },
          },
        },
      ],
    });
  }

  if (filters.location && filters.location.trim()) {
    const loc = filters.location.trim();
    andConditions.push({
      OR: [
        { primaryJobLocation: { contains: loc } },
        {
          occupations: {
            some: { jobLocation: { contains: loc } },
          },
        },
      ],
    });
  }

  if (filters.educationType && filters.educationType.trim()) {
    const et = filters.educationType.trim();
    andConditions.push({
      educations: {
        some: { educationTypeName: { contains: et } },
      },
    });
  }

  if (filters.course && filters.course.trim()) {
    const c = filters.course.trim();
    andConditions.push({
      educations: {
        some: { courseName: { contains: c } },
      },
    });
  }

  if (filters.specialisation && filters.specialisation.trim()) {
    const sp = filters.specialisation.trim();
    andConditions.push({
      educations: {
        some: { specialisation: { contains: sp } },
      },
    });
  }

  if (filters.institution && filters.institution.trim()) {
    const inst = filters.institution.trim();
    andConditions.push({
      educations: {
        some: { institutionName: { contains: inst } },
      },
    });
  }

  if (filters.skill && filters.skill.trim()) {
    const sk = filters.skill.trim();
    andConditions.push({
      skills: {
        some: {
          skill: {
            name: { contains: sk },
          },
        },
      },
    });
  }

  if (filters.skillCategory && filters.skillCategory.trim()) {
    const sc = filters.skillCategory.trim();
    andConditions.push({
      skills: {
        some: {
          skill: {
            skillCategory: {
              name: { contains: sc },
            },
          },
        },
      },
    });
  }

  if (filters.language && filters.language.trim()) {
    const lang = filters.language.trim();
    andConditions.push({
      languages: {
        some: {
          language: {
            name: { contains: lang },
          },
        },
      },
    });
  }

  if (filters.experienceBucket) {
    if (filters.experienceBucket === "0-2") {
      andConditions.push({
        totalExperienceYears: { gte: 0, lt: 2 },
      });
    } else if (filters.experienceBucket === "2-5") {
      andConditions.push({
        totalExperienceYears: { gte: 2, lt: 5 },
      });
    } else if (filters.experienceBucket === "5-10") {
      andConditions.push({
        totalExperienceYears: { gte: 5, lt: 10 },
      });
    } else if (filters.experienceBucket === "10+") {
      andConditions.push({
        totalExperienceYears: { gte: 10 },
      });
    }
  }

  return andConditions.length > 0 ? { AND: andConditions } : {};
}

export async function queryDirectoryMembers(filters: DirectoryFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const where = buildDirectoryWhereClause(filters);

  const [total, items] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      select: directoryMemberSelect,
      orderBy: [{ updatedAt: "desc" }, { fullName: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
