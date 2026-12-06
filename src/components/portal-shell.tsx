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
import { cn } from "@/lib/utils";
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
  const cls = "h-4 w-4 shrink-0";
  switch (icon) {
    case "dashboard":
      return <BarChart3 className={cls} />;
    case "families":
      return <Home className={cls} />;
    case "directory":
      return <Search className={cls} />;
    case "master":
      return <Database className={cls} />;
    case "reports":
      return <FileSpreadsheet className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    case "members":
      return <Users className={cls} />;
    case "add":
      return <UserPlus className={cls} />;
  }
}

export function PortalShell({
  role,
  title,
  subtitle,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/admin" || href === "/family") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {title}
            </p>
            <p className="text-xs text-slate-500 truncate">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                isActive(item.href)
                  ? "bg-[#064E3B] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              )}
            >
              {renderNavIcon(item.icon)}
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              Mahall HR Directory
            </p>
            <p className="text-xs text-slate-500 truncate">
              {role === "ADMIN" ? "Administration Portal" : "Family Portal"}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-[#064E3B] text-white"
                  : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {renderNavIcon(item.icon)}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
            <p className="text-xs font-medium text-slate-900 truncate">
              {title}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start text-slate-700"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? "Signing out..." : "Sign Out"}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
