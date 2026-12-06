import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function resolveDatabaseUrl(): {
  url: string | undefined;
  source: string;
} {
  if (process.env.DATABASE_URL) {
    return { url: process.env.DATABASE_URL, source: "DATABASE_URL" };
  }
  if (process.env.POSTGRES_PRISMA_URL) {
    return {
      url: process.env.POSTGRES_PRISMA_URL,
      source: "POSTGRES_PRISMA_URL",
    };
  }
  if (process.env.POSTGRES_URL) {
    return { url: process.env.POSTGRES_URL, source: "POSTGRES_URL" };
  }
  return { url: undefined, source: "NONE" };
}

const resolved = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolved.url ? { datasources: { db: { url: resolved.url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
