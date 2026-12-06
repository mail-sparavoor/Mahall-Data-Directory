import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  return (
    <PortalShell
      role="ADMIN"
      title={session.name}
      subtitle={session.email}
      navItems={[
        { label: "Admin Dashboard", href: "/admin", icon: "dashboard" },
        { label: "Family Management", href: "/admin/families", icon: "families" },
        { label: "Member Directory", href: "/admin/directory", icon: "directory" },
        { label: "Master Data", href: "/admin/master-data", icon: "master" },
        { label: "Reports & Export", href: "/admin/reports", icon: "reports" },
        { label: "Settings", href: "/admin/settings", icon: "settings" },
      ]}
    >
      {children}
    </PortalShell>
  );
}
