import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "./prisma";

interface LogActivityInput {
  actorRole: UserRole;
  actorId: string;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  familyId?: string | null;
  adminUserId?: string | null;
  details?: Prisma.InputJsonValue;
}

export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        actorRole: input.actorRole,
        actorId: input.actorId,
        actorLabel: input.actorLabel,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        familyId: input.familyId ?? null,
        adminUserId: input.adminUserId ?? null,
        details: input.details ?? Prisma.JsonNull,
      },
    });
  } catch (err) {
    console.error("Failed to record activity log:", err);
  }
}
