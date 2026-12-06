import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface FamilyQueryOptions {
  q?: string;
  page?: number;
  pageSize?: number;
}

export async function queryPaginatedFamilies(options: FamilyQueryOptions = {}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 25));
  const q = options.q?.trim();

  const where: Prisma.FamilyWhereInput = q
    ? {
        OR: [
          { familyCode: { contains: q, mode: "insensitive" } },
          { familyName: { contains: q, mode: "insensitive" } },
          { headName: { contains: q, mode: "insensitive" } },
          { wardOrArea: { contains: q, mode: "insensitive" } },
          { primaryPhone: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, families] = await Promise.all([
    prisma.family.count({ where }),
    prisma.family.findMany({
      where,
      orderBy: { familyCode: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        familyCode: true,
        familyName: true,
        headName: true,
        wardOrArea: true,
        primaryPhone: true,
        isActive: true,
      },
    }),
  ]);

  const familyIds = families.map((f) => f.id);
  const statusCounts =
    familyIds.length > 0
      ? await prisma.member.groupBy({
          by: ["familyId", "status"],
          where: { familyId: { in: familyIds } },
          _count: { _all: true },
        })
      : [];

  const statsMap = new Map<
    string,
    {
      totalMembers: number;
      approvedCount: number;
      pendingCount: number;
      draftCount: number;
      rejectedCount: number;
    }
  >();

  for (const row of statusCounts) {
    const entry = statsMap.get(row.familyId) ?? {
      totalMembers: 0,
      approvedCount: 0,
      pendingCount: 0,
      draftCount: 0,
      rejectedCount: 0,
    };
    const c = row._count._all;
    entry.totalMembers += c;
    if (row.status === "APPROVED") entry.approvedCount += c;
    else if (row.status === "PENDING") entry.pendingCount += c;
    else if (row.status === "DRAFT") entry.draftCount += c;
    else if (row.status === "REJECTED") entry.rejectedCount += c;
    statsMap.set(row.familyId, entry);
  }

  const items = families.map((f) => {
    const s = statsMap.get(f.id) ?? {
      totalMembers: 0,
      approvedCount: 0,
      pendingCount: 0,
      draftCount: 0,
      rejectedCount: 0,
    };
    let completionStatus: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETE" =
      "NOT_STARTED";
    if (s.totalMembers > 0 && s.approvedCount === s.totalMembers) {
      completionStatus = "COMPLETE";
    } else if (s.totalMembers > 0) {
      completionStatus = "IN_PROGRESS";
    }

    return {
      ...f,
      stats: {
        ...s,
        completionStatus,
      },
    };
  });

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
