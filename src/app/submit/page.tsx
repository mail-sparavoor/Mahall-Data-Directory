import { getActiveMasterData } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import { PublicSubmitClient } from "@/components/public-submit-client";

export const dynamic = "force-dynamic";

export default async function PublicSubmitPage() {
  const [masterData, settings] = await Promise.all([
    getActiveMasterData(),
    prisma.directorySettings.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <PublicSubmitClient
      masterData={masterData}
      mahallName={settings?.mahallName || "Mahall Human Resource Directory"}
    />
  );
}
