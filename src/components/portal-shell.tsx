"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Database,
  FileSpreadsheet,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  href: string;
  icon: "dashboard" | "families" | "directory" | "master" | "reports" | "settings" | "members" | "add";
}

interface PortalShellProps {
  role: "ADMIN" | "FAMILY_HEAD";
  title: string;
  subtitle: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

function renderNavIcon(icon: NavItem["icon"]) {
  const cls = "h-[18px] w-[18px] shrink-0";
  switch (icon) {
    case "dashboard": return <BarChart3 className={cls} />;
    case "families": return <Home className={cls} />;
    case "directory": return <Search className={cls} />;
    case "master": return <Database className={cls} />;
    case "reports": return <FileSpreadsheet className={cls} />;
    case "settings": return <Settings className={cls} />;
    case "members": return <Users className={cls} />;
    case "add": return <UserPlus className={cls} />;
  }
}

export function PortalShell({ role, title, subtitle, navItems, children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const isAdmin = role === "ADMIN";

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/admin" || href === "/family") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const navigation = (
    <>
      <div className="px-4 pb-2 pt-1">
        <p className="portal-nav-label px-3 pb-3 text-[10px] font-semibold uppercase">Workspace</p>
        <nav className="portal-nav space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              data-active={isActive(item.href)}
              className="portal-nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors"
            >
              {renderNavIcon(item.icon)}
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="portal-sidebar-footer mt-auto space-y-3 border-t p-4">
        <div className="portal-user-card flex items-center gap-3 rounded-xl border px-3 py-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-[#e7d6a8]">
            {(title.trim()[0] || "M").toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{title}</p>
            <p className="mt-0.5 truncate text-[10px] text-[#b4c1b5]">{subtitle}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="w-full justify-start text-[#d5dfd6] hover:bg-white/10 hover:text-white" onClick={handleLogout} disabled={loggingOut}>
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </>
  );

  return (
    <div className={`portal-root portal-themed min-h-screen md:flex${isAdmin ? " portal-admin" : " portal-family"}`}>
      <header className="portal-mobile-header sticky top-0 z-40 flex items-center justify-between border-b px-4 py-3 md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="portal-brand-mark grid h-9 w-9 shrink-0 place-items-center rounded-xl"><Building2 className="h-[18px] w-[18px]" /></div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">Mahall community</p>
            <p className="truncate text-[10px] text-[#b4c1b5]">{isAdmin ? "Administration" : "Family portal"}</p>
          </div>
        </div>
        <button type="button" onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && <div className="portal-mobile-drawer fixed inset-x-0 bottom-0 top-[61px] z-30 flex flex-col overflow-y-auto py-5 md:hidden">{navigation}</div>}

      <aside className="portal-sidebar fixed inset-y-0 left-0 z-20 hidden w-[264px] flex-col border-r md:flex">
        <div className="portal-brand flex items-center gap-3 border-b px-5 py-6">
          <div className="portal-brand-mark grid h-11 w-11 shrink-0 place-items-center rounded-[14px]"><Building2 className="h-5 w-5" /></div>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold tracking-[-.02em] text-white">Mahall community</p>
            <p className="mt-0.5 text-[10px] tracking-wide text-[#b4c1b5]">HUMAN RESOURCE DIRECTORY</p>
          </div>
        </div>
        <div className="px-7 pb-5 pt-6">
          <p className="text-[10px] font-medium uppercase tracking-[.18em] text-[#a8b7ab]">{isAdmin ? "Administration" : "Family space"}</p>
        </div>
        {navigation}
        <div className="px-7 pb-5 pt-3 text-[10px] text-[#a8b7ab]">A stronger community, together.</div>
      </aside>

      <div className="portal-main min-w-0 flex-1 md:pl-[264px]">
        <div className="portal-topbar sticky top-0 z-10 hidden h-[68px] items-center justify-between border-b px-8 md:flex">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.14em] text-[#879087]">
            <span>Mahall</span><span className="text-[#b0a06e]">/</span><span className="text-[#3d5348]">{isAdmin ? "Administration" : "Family portal"}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right lg:block"><p className="text-xs font-semibold text-[#26372c]">{title}</p><p className="mt-0.5 text-[10px] text-[#8a938b]">{isAdmin ? "Directory administrator" : "Family account"}</p></div>
            <div className="grid h-9 w-9 place-items-center rounded-full border border-[#e4deca] bg-[#eee9d9] text-xs font-semibold text-[#486254]">{(title.trim()[0] || "M").toUpperCase()}</div>
          </div>
        </div>
        <main className="portal-content mx-auto min-w-0 px-4 py-7 sm:px-6 lg:px-9 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
