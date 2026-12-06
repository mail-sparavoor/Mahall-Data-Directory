import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/analytics";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  const analytics = await getAdminAnalytics();
  return <AdminDashboardClient data={analytics} />;
}
