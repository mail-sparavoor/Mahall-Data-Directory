import { getActiveMasterData } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import { PublicSubmitClient } from "@/components/public-submit-client";
import type { MasterDataBundle } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function PublicSubmitPage() {
  let masterData: MasterDataBundle | null = null;
  let mahallName = "Mahall Human Resource Directory";
  let dbError = false;

  try {
    const [md, settings] = await Promise.all([
      getActiveMasterData(),
      prisma.directorySettings.findUnique({ where: { id: "default" } }),
    ]);
    masterData = md;
    if (settings?.mahallName) {
      mahallName = settings.mahallName;
    }
  } catch (err) {
    console.error("PublicSubmitPage DB error:", err);
    dbError = true;
  }

  if (dbError || !masterData) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 text-center space-y-2">
          <h1 className="text-lg font-semibold text-slate-900">
            Database Connection Required
          </h1>
          <p className="text-sm text-slate-600">
            The server could not connect to PostgreSQL. Please verify{" "}
            <code>DATABASE_URL</code> is configured in your deployment
            environment variables (using the Supabase Pooler URL on Vercel).
          </p>
        </div>
      </main>
    );
  }

  return (
    <PublicSubmitClient masterData={masterData} mahallName={mahallName} />
  );
}
