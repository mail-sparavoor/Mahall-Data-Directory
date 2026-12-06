import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export const dynamic = "force-dynamic";

export default async function FamilyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();
  if (!session || session.role !== "FAMILY_HEAD") {
    redirect("/login");
  }

  return (
    <PortalShell
      role="FAMILY_HEAD"
      title={session.familyName}
      subtitle={session.headName}
      navItems={[
        { label: "Family Dashboard", href: "/family", icon: "dashboard" },
        { label: "Family Members", href: "/family/members", icon: "members" },
        { label: "Add Member", href: "/family/members/new", icon: "add" },
      ]}
    >
      {children}
    </PortalShell>
  );
}
