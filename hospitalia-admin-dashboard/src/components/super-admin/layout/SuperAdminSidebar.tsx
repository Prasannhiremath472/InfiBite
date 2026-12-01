"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  UserPlus,
  Store,
  UserCog,
  Activity,
  Layers,
  Repeat,
  Sliders,
  CreditCard,
  FileText,
  BarChart3,
  Plug,
  Bell,
  LifeBuoy,
  Shield,
  Key,
  ScrollText,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";

export interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ElementType;
  badgeCount?: number;
}

export interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

export const SUPER_ADMIN_NAV: NavGroupConfig[] = [
  {
    title: "OVERVIEW",
    items: [{ label: "Dashboard", href: "/super-admin", icon: LayoutDashboard }],
  },
  {
    title: "CUSTOMER MANAGEMENT",
    items: [
      { label: "All Clients", href: "/super-admin/clients", icon: Building2 },
      { label: "Onboarding", href: "/super-admin/onboarding", icon: UserPlus },
      { label: "Venues", href: "/super-admin/venues", icon: Store },
      {
        label: "Client Administrators",
        href: "/super-admin/administrators",
        icon: UserCog,
      },
      {
        label: "Activity Monitoring",
        href: "/super-admin/activity",
        icon: Activity,
      },
    ],
  },
  {
    title: "SAAS MANAGEMENT",
    items: [
      {
        label: "Subscription Plans",
        href: "/super-admin/plans",
        icon: Layers,
      },
      {
        label: "Subscriptions",
        href: "/super-admin/subscriptions",
        icon: Repeat,
      },
      {
        label: "Feature Management",
        href: "/super-admin/features",
        icon: Sliders,
      },
      {
        label: "Billing & Payments",
        href: "/super-admin/billing",
        icon: CreditCard,
      },
      { label: "Invoices", href: "/super-admin/invoices", icon: FileText },
    ],
  },
  {
    title: "PLATFORM MANAGEMENT",
    items: [
      {
        label: "Platform Analytics",
        href: "/super-admin/analytics",
        icon: BarChart3,
      },
      { label: "Integrations", href: "/super-admin/integrations", icon: Plug },
      {
        label: "Notifications",
        href: "/super-admin/notifications",
        icon: Bell,
      },
      {
        label: "Support & Tickets",
        href: "/super-admin/support",
        icon: LifeBuoy,
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        label: "Super Admin Users",
        href: "/super-admin/users",
        icon: Shield,
      },
      {
        label: "Roles & Permissions",
        href: "/super-admin/roles",
        icon: Key,
      },
      {
        label: "Audit Logs",
        href: "/super-admin/audit-logs",
        icon: ScrollText,
      },
      {
        label: "Platform Settings",
        href: "/super-admin/settings",
        icon: Settings,
      },
    ],
  },
];

interface SuperAdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SuperAdminSidebar: React.FC<SuperAdminSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();
  const { db } = useSuperAdmin();

  const unreadNotifs = db.notifications.filter((n) => !n.read).length;
  const openTickets = db.tickets.filter((t) => t.status !== "Resolved").length;
  const draftsCount = db.onboardingDrafts.length;

  const getBadge = (href: string): number | undefined => {
    if (href === "/super-admin/notifications" && unreadNotifs > 0)
      return unreadNotifs;
    if (href === "/super-admin/support" && openTickets > 0) return openTickets;
    if (href === "/super-admin/onboarding" && draftsCount > 0) return draftsCount;
    return undefined;
  };

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-white border-r border-zinc-200 select-none">
        {/* Brand Header */}
        <div className="h-14 px-3.5 border-b border-zinc-200/80 flex items-center justify-between shrink-0">
          <Link
            href="/super-admin"
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-md bg-[#064E3B] text-white flex items-center justify-center font-bold text-sm shrink-0">
              H
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-semibold tracking-tight text-zinc-950 truncate">
                    HOSPITALIA
                  </span>
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-emerald-50 text-[#064E3B] border border-emerald-200">
                    Admin
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 truncate">
                  Super Control Plane
                </p>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              onClick={onCloseMobile}
              className="p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onToggleCollapse}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {SUPER_ADMIN_NAV.map((group) => (
            <div key={group.title}>
              {!isCompact && (
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/super-admin"
                      ? pathname === "/super-admin"
                      : pathname.startsWith(item.href);
                  const badge = getBadge(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={isMobile ? onCloseMobile : undefined}
                      title={isCompact ? item.label : undefined}
                      className={cn(
                        "flex items-center justify-between px-2.5 py-1.5 rounded-md text-[13px] transition-colors group",
                        active
                          ? "bg-emerald-50/90 text-[#064E3B] font-medium"
                          : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            "w-4 h-4 shrink-0",
                            active
                              ? "text-[#064E3B]"
                              : "text-zinc-400 group-hover:text-zinc-700"
                          )}
                        />
                        {!isCompact && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </div>
                      {!isCompact && badge !== undefined && (
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-1.5 py-0.5 rounded-full tabular-nums",
                            active
                              ? "bg-[#064E3B] text-white"
                              : "bg-zinc-100 text-zinc-600"
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Status */}
        {!isCompact && (
          <div className="p-3 border-t border-zinc-200/80 text-[11px] text-zinc-500">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium text-zinc-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                UK Control Plane
              </span>
              <span className="font-mono text-[10px] text-zinc-400">v2.4</span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Demo local persistence active
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 h-full">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
