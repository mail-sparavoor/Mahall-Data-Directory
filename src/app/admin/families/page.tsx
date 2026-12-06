import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  AdminFamiliesClient,
  AdminFamilyRow,
} from "@/components/admin-families-client";

export const dynamic = "force-dynamic";

export default async function AdminFamiliesPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const families = await prisma.family.findMany({
    orderBy: { familyCode: "asc" },
    select: {
      id: true,
      familyCode: true,
      familyName: true,
      headName: true,
      wardOrArea: true,
      primaryPhone: true,
      isActive: true,
      members: {
        select: { id: true, status: true },
      },
    },
  });

  const rows: AdminFamilyRow[] = families.map((f) => {
    const totalMembers = f.members.length;
    const approvedCount = f.members.filter((m) => m.status === "APPROVED").length;
    const pendingCount = f.members.filter((m) => m.status === "PENDING").length;
    const draftCount = f.members.filter((m) => m.status === "DRAFT").length;
    const rejectedCount = f.members.filter((m) => m.status === "REJECTED").length;

    let completionStatus: AdminFamilyRow["stats"]["completionStatus"] =
      "NOT_STARTED";
    if (totalMembers > 0 && approvedCount === totalMembers) {
      completionStatus = "COMPLETE";
    } else if (totalMembers > 0) {
      completionStatus = "IN_PROGRESS";
    }

    return {
      id: f.id,
      familyCode: f.familyCode,
      familyName: f.familyName,
      headName: f.headName,
      wardOrArea: f.wardOrArea,
      primaryPhone: f.primaryPhone,
      isActive: f.isActive,
      stats: {
        totalMembers,
        approvedCount,
        pendingCount,
        draftCount,
        rejectedCount,
        completionStatus,
      },
    };
  });

  return <AdminFamiliesClient initialFamilies={rows} />;
}
