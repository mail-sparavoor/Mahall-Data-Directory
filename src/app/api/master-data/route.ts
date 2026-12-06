import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getVerifiedSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const includeInactive =
    session.role === "ADMIN" &&
    request.nextUrl.searchParams.get("includeInactive") === "true";

  const activeFilter = includeInactive ? {} : { isActive: true };

  const [
    educationTypes,
    courses,
    jobCategories,
    professions,
    skillCategories,
    skills,
    languages,
    skillSuggestions,
  ] = await Promise.all([
    prisma.educationType.findMany({
      where: activeFilter,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.course.findMany({
      where: activeFilter,
      include: { educationType: true },
      orderBy: { name: "asc" },
    }),
    prisma.jobCategory.findMany({
      where: activeFilter,
      orderBy: { name: "asc" },
    }),
    prisma.profession.findMany({
      where: activeFilter,
      include: { jobCategory: true },
      orderBy: { name: "asc" },
    }),
    prisma.skillCategory.findMany({
      where: activeFilter,
      orderBy: { name: "asc" },
    }),
    prisma.skill.findMany({
      where: includeInactive
        ? {}
        : { isActive: true, isApproved: true },
      include: { skillCategory: true },
      orderBy: { name: "asc" },
    }),
    prisma.language.findMany({
      where: activeFilter,
      orderBy: { name: "asc" },
    }),
    session.role === "ADMIN"
      ? prisma.skillSuggestion.findMany({
          orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        })
      : Promise.resolve([]),
  ]);

  return NextResponse.json({
    educationTypes,
    courses,
    jobCategories,
    professions,
    skillCategories,
    skills,
    languages,
    skillSuggestions,
  });
}

const createMasterSchema = z.object({
  type: z.enum([
    "educationType",
    "course",
    "jobCategory",
    "profession",
    "skillCategory",
    "skill",
    "language",
  ]),
  name: z.string().trim().min(1, "Name is required").max(120),
  parentId: z.string().optional().nullable(),
  description: z.string().trim().max(250).optional().nullable(),
  sortOrder: z.number().int().optional(),
});

export async function POST(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();

    // Handle skill suggestion approval/rejection
    if (body.action === "REVIEW_SUGGESTION") {
      const reviewSchema = z.object({
        suggestionId: z.string().min(1),
        decision: z.enum(["APPROVE", "REJECT"]),
        skillCategoryId: z.string().optional(),
      });
      const parsedReview = reviewSchema.safeParse(body);
      if (!parsedReview.success) {
        return NextResponse.json(
          { error: "Invalid review payload" },
          { status: 400 }
        );
      }

      const suggestion = await prisma.skillSuggestion.findUnique({
        where: { id: parsedReview.data.suggestionId },
      });
      if (!suggestion) {
        return NextResponse.json(
          { error: "Suggestion not found" },
          { status: 404 }
        );
      }

      if (parsedReview.data.decision === "APPROVE") {
        let categoryId = parsedReview.data.skillCategoryId;
        if (!categoryId) {
          const fallbackCat = await prisma.skillCategory.findFirst({
            where: { isActive: true },
            orderBy: { name: "asc" },
          });
          if (!fallbackCat) {
            const createdCat = await prisma.skillCategory.create({
              data: { name: suggestion.suggestedCategory || "General" },
            });
            categoryId = createdCat.id;
          } else {
            categoryId = fallbackCat.id;
          }
        }

        const existingSkill = await prisma.skill.findFirst({
          where: {
            name: { equals: suggestion.name, mode: "insensitive" },
            skillCategoryId: categoryId,
          },
        });

        const skill =
          existingSkill ??
          (await prisma.skill.create({
            data: {
              name: suggestion.name,
              skillCategoryId: categoryId,
              isApproved: true,
              isActive: true,
            },
          }));

        if (suggestion.memberId) {
          await prisma.memberSkill.upsert({
            where: {
              memberId_skillId: {
                memberId: suggestion.memberId,
                skillId: skill.id,
              },
            },
            update: {},
            create: {
              memberId: suggestion.memberId,
              skillId: skill.id,
            },
          });
        }

        await prisma.skillSuggestion.update({
          where: { id: suggestion.id },
          data: { status: "APPROVED", reviewedAt: new Date() },
        });
      } else {
        await prisma.skillSuggestion.update({
          where: { id: suggestion.id },
          data: { status: "REJECTED", reviewedAt: new Date() },
        });
      }

      await logActivity({
        actorRole: "ADMIN",
        actorId: session.userId,
        actorLabel: session.name,
        adminUserId: session.userId,
        action: `SUGGESTION_${parsedReview.data.decision}`,
        entityType: "MASTER_DATA",
        entityId: suggestion.id,
        details: { skillName: suggestion.name },
      });

      revalidateTag("master-data", { expire: 0 });
      revalidateTag("analytics", { expire: 0 });

      return NextResponse.json({ ok: true });
    }

    const parsed = createMasterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { type, name, parentId, description, sortOrder } = parsed.data;
    let created: unknown;

    switch (type) {
      case "educationType":
        created = await prisma.educationType.create({
          data: { name, sortOrder: sortOrder ?? 0 },
        });
        break;
      case "course":
        created = await prisma.course.create({
          data: { name, educationTypeId: parentId || null },
        });
        break;
      case "jobCategory":
        created = await prisma.jobCategory.create({
          data: { name, description: description || null },
        });
        break;
      case "profession":
        created = await prisma.profession.create({
          data: { name, jobCategoryId: parentId || null },
        });
        break;
      case "skillCategory":
        created = await prisma.skillCategory.create({
          data: { name },
        });
        break;
      case "skill":
        if (!parentId) {
          return NextResponse.json(
            { error: "Skill category is required for a skill." },
            { status: 400 }
          );
        }
        created = await prisma.skill.create({
          data: { name, skillCategoryId: parentId, isApproved: true },
        });
        break;
      case "language":
        created = await prisma.language.create({
          data: { name },
        });
        break;
    }

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "CREATE_MASTER_DATA",
      entityType: "MASTER_DATA",
      details: { type, name },
    });

    revalidateTag("master-data", { expire: 0 });
    revalidateTag("analytics", { expire: 0 });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message.includes("Unique constraint")
        ? "An entry with this name already exists."
        : "Failed to save master data entry.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const schema = z.object({
      type: z.enum([
        "educationType",
        "course",
        "jobCategory",
        "profession",
        "skillCategory",
        "skill",
        "language",
      ]),
      id: z.string().min(1),
      name: z.string().trim().min(1).max(120).optional(),
      isActive: z.boolean().optional(),
      parentId: z.string().optional().nullable(),
    });

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { type, id, name, isActive, parentId } = parsed.data;
    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (isActive !== undefined) data.isActive = isActive;

    switch (type) {
      case "educationType":
        await prisma.educationType.update({ where: { id }, data });
        break;
      case "course":
        if (parentId !== undefined) data.educationTypeId = parentId;
        await prisma.course.update({ where: { id }, data });
        break;
      case "jobCategory":
        await prisma.jobCategory.update({ where: { id }, data });
        break;
      case "profession":
        if (parentId !== undefined) data.jobCategoryId = parentId;
        await prisma.profession.update({ where: { id }, data });
        break;
      case "skillCategory":
        await prisma.skillCategory.update({ where: { id }, data });
        break;
      case "skill":
        if (parentId !== undefined && parentId !== null)
          data.skillCategoryId = parentId;
        await prisma.skill.update({ where: { id }, data });
        break;
      case "language":
        await prisma.language.update({ where: { id }, data });
        break;
    }

    await logActivity({
      actorRole: "ADMIN",
      actorId: session.userId,
      actorLabel: session.name,
      adminUserId: session.userId,
      action: "UPDATE_MASTER_DATA",
      entityType: "MASTER_DATA",
      entityId: id,
      details: { type, name, isActive },
    });

    revalidateTag("master-data", { expire: 0 });
    revalidateTag("analytics", { expire: 0 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Master data update error:", err);
    return NextResponse.json(
      { error: "Failed to update master data." },
      { status: 400 }
    );
  }
}
