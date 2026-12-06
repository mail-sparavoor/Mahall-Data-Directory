import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function normalizePoolerUrl(rawUrl: string): string {
  let url = rawUrl.trim();
  if (url.includes("pooler.supabase.com") && url.includes(":6543")) {
    const additions: string[] = [];
    if (!url.includes("pgbouncer=")) additions.push("pgbouncer=true");
    if (!url.includes("sslmode=")) additions.push("sslmode=require");
    if (additions.length > 0) {
      const sep = url.includes("?") ? "&" : "?";
      url = `${url}${sep}${additions.join("&")}`;
    }
  }
  return url;
}

export function resolveDatabaseUrl(): {
  url: string | undefined;
  source: string;
} {
  if (process.env.DATABASE_URL) {
    return {
      url: normalizePoolerUrl(process.env.DATABASE_URL),
      source: "DATABASE_URL",
    };
  }
  if (process.env.POSTGRES_PRISMA_URL) {
    return {
      url: normalizePoolerUrl(process.env.POSTGRES_PRISMA_URL),
      source: "POSTGRES_PRISMA_URL",
    };
  }
  if (process.env.POSTGRES_URL) {
    return {
      url: normalizePoolerUrl(process.env.POSTGRES_URL),
      source: "POSTGRES_URL",
    };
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
