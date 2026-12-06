import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import type { MasterDataBundle } from "@/components/member-form";

export const getActiveMasterData = unstable_cache(
  async (): Promise<MasterDataBundle> => {
    const [
      educationTypes,
      courses,
      jobCategories,
      professions,
      skillCategories,
      skills,
      languages,
    ] = await Promise.all([
      prisma.educationType.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true },
      }),
      prisma.course.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, educationTypeId: true },
      }),
      prisma.jobCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.profession.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          jobCategoryId: true,
          jobCategory: { select: { id: true, name: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.skillCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.skill.findMany({
        where: { isActive: true, isApproved: true },
        select: {
          id: true,
          name: true,
          skillCategoryId: true,
          skillCategory: { select: { id: true, name: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.language.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    return {
      educationTypes,
      courses,
      jobCategories,
      professions,
      skillCategories,
      skills,
      languages,
    };
  },
  ["active-master-data"],
  { revalidate: 300, tags: ["master-data"] }
);
