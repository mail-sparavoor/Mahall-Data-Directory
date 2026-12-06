import { NextResponse } from "next/server";
import { prisma, resolveDatabaseUrl } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function extractSafeHost(urlStr: string | undefined): string | null {
  if (!urlStr) return null;
  try {
    const u = new URL(urlStr);
    return `${u.hostname}:${u.port || "5432"}`;
  } catch {
    return "unparseable";
  }
}

export async function GET() {
  const { url, source } = resolveDatabaseUrl();
  const dbHost = extractSafeHost(url);

  if (!url) {
    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        envSource: "NONE",
        dbHost: null,
        error:
          "No database URL environment variable is configured (expected DATABASE_URL or POSTGRES_PRISMA_URL).",
      },
      { status: 500 }
    );
  }

  try {
    const adminCount = await prisma.adminUser.count();
    return NextResponse.json({
      ok: true,
      dbConnected: true,
      envSource: source,
      dbHost,
      seeded: adminCount > 0,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const shortMsg =
      rawMsg
        .split("\n")
        .find((l) => l.trim().length > 0 && !l.trim().startsWith("Invalid")) ||
      "Database connection error";

    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        envSource: source,
        dbHost,
        error: shortMsg.slice(0, 240),
      },
      { status: 500 }
    );
  }
}
