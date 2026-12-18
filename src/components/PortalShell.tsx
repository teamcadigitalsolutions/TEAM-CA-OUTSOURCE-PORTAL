"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  OrganizationList,
  OrganizationSwitcher,
  UserButton,
  useOrganization,
} from "@clerk/nextjs";
import {
  Activity,
  Building2,
  FileCheck2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Palette,
  Settings,
  Users,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/letterhead", label: "Letterhead PDF Tool", icon: FileCheck2 },
  { href: "/labs", label: "Labs & Letterheads", icon: Palette, roles: ["org:admin", "org:employee"] },
  { href: "/projects", label: "Projects & Tasks", icon: FolderKanban, roles: ["org:admin", "org:employee"] },
  { href: "/clients", label: "Clients", icon: Building2, roles: ["org:admin", "org:employee"] },
  { href: "/employees", label: "Employees", icon: Users, roles: ["org:admin", "org:employee"] },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/activity", label: "Activity Logs", icon: Activity, roles: ["org:admin", "org:employee"] },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { organization, membership, isLoaded } = useOrganization();

  const roleLabel =
    membership?.role === "org:admin"
      ? "Admin"
      : membership?.role === "org:employee"
        ? "Employee"
        : "Client";

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || (membership?.role && item.roles.includes(membership.role))
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b78d0] font-bold text-white">
            TC
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">TeamCA Portal</p>
            <p className="text-[11px] text-slate-500">Digital Solutions</p>
          </div>
        </div>

        <div className="border-b border-slate-100 p-4">
          <OrganizationSwitcher
            hidePersonal
            afterSelectOrganizationUrl="/dashboard"
            afterCreateOrganizationUrl="/dashboard"
            appearance={{
              elements: {
                rootBox: "w-full",
                organizationSwitcherTrigger:
                  "w-full justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm",
              },
            }}
          />
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-[#0b78d0]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <UserButton showName />
            {organization && (
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0b78d0]">
                {roleLabel}
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-bold text-slate-900">TeamCA Portal</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-slate-100 p-4">
              <OrganizationSwitcher
                hidePersonal
                afterSelectOrganizationUrl="/dashboard"
              />
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-blue-50 text-[#0b78d0]"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-slate-900">TeamCA Portal</span>
          <UserButton />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {isLoaded && !organization ? (
            <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Select Your Organization
              </h2>
              <p className="mt-1 mb-6 text-sm text-slate-600">
                Choose or create a client organization to continue into the
                portal.
              </p>
              <div className="flex justify-center">
                <OrganizationList
                  hidePersonal
                  afterSelectOrganizationUrl="/dashboard"
                  afterCreateOrganizationUrl="/dashboard"
                />
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
