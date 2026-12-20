import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { queryPaginatedFamilies } from "@/lib/family-query";
import { AdminFamiliesClient } from "@/components/admin-families-client";

export const dynamic = "force-dynamic";

export default async function AdminFamiliesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1));

  const data = await queryPaginatedFamilies({ q, page, pageSize: 25 });

  return (
    <AdminFamiliesClient
      initialFamilies={data.items.map((family) => ({
        id: family.id,
        familyCode: family.familyCode,
        familyName: family.familyName,
        headName: family.headName,
        wardOrArea: family.wardOrArea,
        primaryPhone: family.primaryPhone,
        isActive: family.isActive,
      }))}
      pagination={{
        total: data.total,
        page: data.page,
        pageSize: data.pageSize,
        totalPages: data.totalPages,
        initialQuery: q,
      }}
    />
  );
}
