"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Plus,
  Menu,
  ChevronRight,
  ChevronDown,
  LogOut,
  RotateCcw,
  UserPlus,
  Store,
  Layers,
  FilePlus,
  Building2,
  FileText,
  LifeBuoy,
  Shield,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { SuperAdminRole } from "@/super-admin/types";
import { cn } from "@/lib/utils";
import { SABadge, statusBadgeVariant } from "../ui/Primitives";
import { formatUKDateTime } from "@/super-admin/utils/formatters";

const SEGMENT_LABELS: Record<string, string> = {
  "super-admin": "Super Admin",
  clients: "All Clients",
  onboarding: "Onboarding",
  venues: "Venues",
  administrators: "Client Administrators",
  activity: "Activity Monitoring",
  plans: "Subscription Plans",
  subscriptions: "Subscriptions",
  features: "Feature Management",
  billing: "Billing & Payments",
  invoices: "Invoices",
  analytics: "Platform Analytics",
  integrations: "Integrations",
  notifications: "Notifications",
  support: "Support & Tickets",
  users: "Super Admin Users",
  roles: "Roles & Permissions",
  "audit-logs": "Audit Logs",
  settings: "Platform Settings",
};

export const SuperAdminTopbar: React.FC<{
  onOpenMobileMenu: () => void;
}> = ({ onOpenMobileMenu }) => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    db,
    currentUser,
    signInAsRole,
    signOut,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoDatabase,
  } = useSuperAdmin();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target))
        setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target))
        setNotifOpen(false);
      if (quickRef.current && !quickRef.current.contains(target))
        setQuickOpen(false);
      if (profileRef.current && !profileRef.current.contains(target))
        setProfileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const breadcrumbs = useMemo(() => {
    const parts = pathname.split("/").filter(Boolean);
    return parts.map((seg, idx) => {
      const href = "/" + parts.slice(0, idx + 1).join("/");
      const label = SEGMENT_LABELS[seg] ?? seg;
      return { href, label, isLast: idx === parts.length - 1 };
    });
  }, [pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { clients: [], venues: [], invoices: [], tickets: [] };
    return {
      clients: db.clients
        .filter(
          (c) =>
            c.businessName.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.businessEmail.toLowerCase().includes(q)
        )
        .slice(0, 4),
      venues: db.venues
        .filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.city.toLowerCase().includes(q) ||
            v.postcode.toLowerCase().includes(q)
        )
        .slice(0, 3),
      invoices: db.invoices
        .filter((i) => i.invoiceNumber.toLowerCase().includes(q))
        .slice(0, 3),
      tickets: db.tickets
        .filter(
          (t) =>
            t.subject.toLowerCase().includes(q) ||
            t.id.toLowerCase().includes(q)
        )
        .slice(0, 2),
    };
  }, [db.clients, db.invoices, db.tickets, db.venues, searchQuery]);

  const unreadCount = db.notifications.filter((n) => !n.read).length;

  const roles: SuperAdminRole[] = [
    "Super Owner",
    "Super Admin",
    "Finance Admin",
    "Support Admin",
  ];

  return (
    <header className="h-14 bg-white border-b border-zinc-200 px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 rounded-md text-zinc-600 hover:bg-zinc-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-500 min-w-0">
          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={b.href}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-zinc-300 shrink-0" />}
              {b.isLast ? (
                <span className="font-medium text-zinc-900 truncate">
                  {b.label}
                </span>
              ) : (
                <Link
                  href={b.href}
                  className="hover:text-zinc-900 transition-colors truncate"
                >
                  {b.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Global Search, Quick Action, Notifications, Profile */}
      <div className="flex items-center gap-2">
        {/* Global Search */}
        <div ref={searchRef} className="relative">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search clients, venues, invoices..."
              className="h-8 w-44 sm:w-64 pl-8 pr-12 text-xs bg-zinc-50 border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 transition-all"
            />
            <kbd className="hidden sm:inline-block absolute right-2 text-[10px] font-mono text-zinc-400 bg-white border border-zinc-200 rounded px-1">
              ⌘K
            </kbd>
          </div>

          {searchOpen && (
            <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white border border-zinc-200 rounded-lg shadow-xl overflow-hidden z-40">
              {!searchQuery.trim() ? (
                <div className="p-3 text-xs text-zinc-500 space-y-2">
                  <p className="font-medium text-zinc-700">Quick Jumps</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: "Add New Client", href: "/super-admin/onboarding" },
                      { label: "All Clients", href: "/super-admin/clients" },
                      { label: "Subscription Plans", href: "/super-admin/plans" },
                      { label: "Billing & Invoices", href: "/super-admin/billing" },
                    ].map((q) => (
                      <button
                        key={q.href}
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(q.href);
                        }}
                        className="text-left px-2.5 py-1.5 rounded bg-zinc-50 hover:bg-emerald-50 hover:text-[#064E3B] text-zinc-700 font-medium"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                  {searchResults.clients.length === 0 &&
                    searchResults.venues.length === 0 &&
                    searchResults.invoices.length === 0 &&
                    searchResults.tickets.length === 0 && (
                      <p className="p-4 text-xs text-zinc-500 text-center">
                        No records match &ldquo;{searchQuery}&rdquo;.
                      </p>
                    )}

                  {searchResults.clients.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(`/super-admin/clients/${c.id}`);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-900 truncate">
                            {c.businessName}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {c.id} · {c.city}
                          </p>
                        </div>
                      </div>
                      <SABadge variant={statusBadgeVariant(c.status)}>
                        {c.status}
                      </SABadge>
                    </button>
                  ))}

                  {searchResults.venues.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(`/super-admin/venues`);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Store className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-zinc-900 truncate">
                            {v.name}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Venue · {v.city} ({v.postcode})
                          </p>
                        </div>
                      </div>
                      <SABadge variant={statusBadgeVariant(v.status)}>
                        {v.status}
                      </SABadge>
                    </button>
                  ))}

                  {searchResults.invoices.map((i) => (
                    <button
                      key={i.id}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(`/super-admin/invoices`);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-zinc-900 font-mono">
                            {i.invoiceNumber}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            £{i.totalGBP.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <SABadge variant={statusBadgeVariant(i.status)}>
                        {i.status}
                      </SABadge>
                    </button>
                  ))}

                  {searchResults.tickets.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        router.push(`/super-admin/support`);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <LifeBuoy className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <p className="text-xs font-medium text-zinc-900 truncate">
                          {t.subject}
                        </p>
                      </div>
                      <SABadge variant={statusBadgeVariant(t.status)}>
                        {t.status}
                      </SABadge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Action Button */}
        <div ref={quickRef} className="relative">
          <button
            onClick={() => setQuickOpen((o) => !o)}
            className="h-8 px-2.5 sm:px-3 bg-[#064E3B] hover:bg-[#053e2f] text-white rounded-md text-xs font-medium inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Quick Action</span>
            <ChevronDown className="w-3 h-3 opacity-80" />
          </button>

          {quickOpen && (
            <div className="absolute right-0 mt-1.5 w-56 bg-white border border-zinc-200 rounded-lg shadow-lg py-1.5 z-40 text-xs">
              <button
                onClick={() => {
                  setQuickOpen(false);
                  router.push("/super-admin/onboarding");
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-zinc-50 flex items-center gap-2.5 text-zinc-800 font-medium"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#064E3B]" />
                <span>Add New Client (Wizard)</span>
              </button>
              <button
                onClick={() => {
                  setQuickOpen(false);
                  router.push("/super-admin/venues?action=new");
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-zinc-50 flex items-center gap-2.5 text-zinc-700"
              >
                <Store className="w-3.5 h-3.5 text-zinc-500" />
                <span>Add Venue to Client</span>
              </button>
              <button
                onClick={() => {
                  setQuickOpen(false);
                  router.push("/super-admin/plans?action=new");
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-zinc-50 flex items-center gap-2.5 text-zinc-700"
              >
                <Layers className="w-3.5 h-3.5 text-zinc-500" />
                <span>Create Subscription Plan</span>
              </button>
              <button
                onClick={() => {
                  setQuickOpen(false);
                  router.push("/super-admin/invoices?action=new");
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-zinc-50 flex items-center gap-2.5 text-zinc-700"
              >
                <FilePlus className="w-3.5 h-3.5 text-zinc-500" />
                <span>Generate Manual Invoice</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="relative h-8 w-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-600"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white border border-zinc-200 rounded-lg shadow-xl z-40 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-zinc-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-900">
                  Platform Alerts ({unreadCount} unread)
                </span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[#064E3B] hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100">
                {db.notifications.slice(0, 5).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                      if (n.actionHref) router.push(n.actionHref);
                    }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 transition-colors",
                      !n.read && "bg-emerald-50/30"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-900">
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#064E3B] shrink-0 mt-1.5" />
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">
                      {n.message}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-1">
                      {formatUKDateTime(n.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
              <Link
                href="/super-admin/notifications"
                onClick={() => setNotifOpen(false)}
                className="block text-center py-2 text-xs font-medium text-[#064E3B] bg-zinc-50 hover:bg-zinc-100 border-t border-zinc-100"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        {/* Super Admin Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="h-8 pl-1.5 pr-2 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center gap-2 text-xs"
          >
            <div className="w-5 h-5 rounded bg-[#064E3B] text-white text-[10px] font-semibold flex items-center justify-center">
              {currentUser?.avatarInitials ?? "SA"}
            </div>
            <span className="hidden sm:inline font-medium text-zinc-800 max-w-[110px] truncate">
              {currentUser?.name ?? "Admin"}
            </span>
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white border border-zinc-200 rounded-lg shadow-xl py-1.5 z-40 text-xs">
              <div className="px-3.5 py-2 border-b border-zinc-100">
                <p className="font-semibold text-zinc-950">
                  {currentUser?.name}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {currentUser?.email}
                </p>
                <div className="mt-1.5">
                  <SABadge variant="emerald">{currentUser?.role}</SABadge>
                </div>
              </div>

              <div className="px-3.5 py-2 border-b border-zinc-100 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Switch Role (Test RBAC)
                </p>
                <div className="grid grid-cols-2 gap-1 pt-1">
                  {roles.map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        signInAsRole(r);
                        setProfileOpen(false);
                      }}
                      className={cn(
                        "px-2 py-1 rounded text-[11px] text-left border transition-colors",
                        currentUser?.role === r
                          ? "border-[#064E3B] bg-emerald-50 text-[#064E3B] font-medium"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  resetDemoDatabase();
                  setProfileOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-zinc-50 flex items-center gap-2 text-zinc-700"
              >
                <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
                <span>Reset Demo Data</span>
              </button>

              <button
                onClick={() => {
                  setProfileOpen(false);
                  signOut();
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-rose-50 flex items-center gap-2 text-rose-700 font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
