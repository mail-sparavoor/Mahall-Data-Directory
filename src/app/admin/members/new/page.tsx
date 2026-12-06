import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveMasterData } from "@/lib/master-data";
import { MemberForm } from "@/components/member-form";

export const dynamic = "force-dynamic";

export default async function AdminNewMemberPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const [masterData, families] = await Promise.all([
    getActiveMasterData(),
    prisma.family.findMany({
      where: { isActive: true },
      orderBy: { familyCode: "asc" },
      select: { id: true, familyCode: true, familyName: true },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Add Member to Directory
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Select the member&apos;s family and enter their profile details.
        </p>
      </div>

      <MemberForm
        role="ADMIN"
        masterData={masterData}
        families={families}
        redirectAfterSave="/admin/directory"
      />
    </div>
  );
}
