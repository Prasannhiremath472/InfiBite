"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Store,
  QrCode,
  UtensilsCrossed,
  Tags,
  Coffee,
  AlertCircle,
  Award,
  Users2,
  MessageSquare,
  Star,
  Wifi,
  Share2,
  Gamepad2,
  BarChart3,
  FileSpreadsheet,
  Plug,
  UserCheck,
  CreditCard,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  ExternalLink,
  Receipt,
  IndianRupee,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { cn } from "@/lib/utils";

interface NavSection {
  title: string;
  items: {
    label: string;
    href: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
      {
        label: "Orders & Calls",
        href: "/admin/orders",
        icon: Receipt,
        badge: "Live",
      },
      {
        label: "Tables & Billing",
        href: "/admin/tables",
        icon: IndianRupee,
      },
    ],
  },
  {
    title: "VENUE MANAGEMENT",
    items: [
      {
        label: "My Venues",
        href: "/admin/venues",
        icon: Building2,
      },
      {
        label: "Venue Profile",
        href: "/admin/venue-profile",
        icon: Store,
      },
      {
        label: "QR & NFC Plaques",
        href: "/admin/plaques",
        icon: QrCode,
      },
    ],
  },
  {
    title: "MENU MANAGEMENT",
    items: [
      {
        label: "Menu Overview",
        href: "/admin/menu",
        icon: UtensilsCrossed,
      },
      {
        label: "Categories",
        href: "/admin/menu/categories",
        icon: Tags,
      },
      {
        label: "Menu Items",
        href: "/admin/menu/items",
        icon: Coffee,
      },
      {
        label: "Allergens (14)",
        href: "/admin/allergens",
        icon: AlertCircle,
        badge: "Safety",
      },
    ],
  },
  {
    title: "GUEST ENGAGEMENT",
    items: [
      {
        label: "Loyalty & Rewards",
        href: "/admin/loyalty",
        icon: Award,
      },
      {
        label: "Guest Members",
        href: "/admin/members",
        icon: Users2,
      },
      {
        label: "Honest Feedback",
        href: "/admin/feedback",
        icon: MessageSquare,
        badge: "Delay",
      },
      {
        label: "Google Reviews",
        href: "/admin/google-reviews",
        icon: Star,
      },
      {
        label: "Wi-Fi Settings",
        href: "/admin/wifi",
        icon: Wifi,
      },
      {
        label: "Social Links",
        href: "/admin/social",
        icon: Share2,
      },
      {
        label: "Mini Games",
        href: "/admin/mini-games",
        icon: Gamepad2,
      },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      {
        label: "Analytics",
        href: "/admin/analytics",
        icon: BarChart3,
      },
      {
        label: "Reports",
        href: "/admin/reports",
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        label: "Integrations",
        href: "/admin/integrations",
        icon: Plug,
      },
      {
        label: "Team Members",
        href: "/admin/team",
        icon: UserCheck,
      },
      {
        label: "Subscription & Billing",
        href: "/admin/billing",
        icon: CreditCard,
        badge: "Pro",
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const { activeVenue, currentUser, signOut } = useHospitalia();
  // The page layout reserves only a 64px rail below 768px, so start collapsed on phones and
  // fold the sidebar away again after navigating (it opens as an overlay when tapped).
  const isPhone = () => typeof window !== "undefined" && window.innerWidth < 768;
  const [isCollapsed, setIsCollapsed] = useState(isPhone);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  useEffect(() => {
    if (isPhone()) {
      setIsCollapsed(true);
      setProfileDropdownOpen(false);
    }
  }, [pathname]);

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 h-screen bg-white border-r border-zinc-200/80 z-30 transition-all duration-300 flex flex-col select-none",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-100">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 overflow-hidden focus:outline-none"
        >
          <div className="w-8 h-8 rounded-xl bg-[#3E2723] text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
            H
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-zinc-900 leading-none">
                HOSPITALIA
              </span>
              <span className="text-[10px] text-[#5D4037] font-semibold tracking-wider uppercase mt-0.5">
                SMART SAAS
              </span>
            </div>
          )}
        </Link>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_SECTIONS.map((sec) => (
          <div key={sec.title}>
            {!isCollapsed && (
              <h5 className="px-2.5 mb-1.5 text-[10px] font-bold text-zinc-400 tracking-wider uppercase">
                {sec.title}
              </h5>
            )}
            <ul className="space-y-0.5">
              {sec.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all group relative",
                        isActive
                          ? "bg-[#3E2723] text-white shadow-sm font-semibold"
                          : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100"
                      )}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-colors",
                          isActive
                            ? "text-white"
                            : "text-zinc-400 group-hover:text-zinc-800"
                        )}
                      />

                      {!isCollapsed && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}

                      {!isCollapsed && item.badge && (
                        <span
                          className={cn(
                            "text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-none",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-[#F5EEE6] text-[#3E2723] border border-[#D7CCC8]"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Quick Guest Portal Link */}
      {!isCollapsed && (
        <div className="p-3 mx-2.5 mb-2 bg-[#F5EEE6] border border-[#D7CCC8] rounded-xl">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#3E2723]">
            <span>Live Guest Hub</span>
            <Sparkles className="w-3.5 h-3.5 text-[#5D4037]" />
          </div>
          <p className="text-[10px] text-[#5D4037] mt-0.5 line-clamp-1 font-medium">
            {activeVenue.name}
          </p>
          <a
            href={`/v/${activeVenue.slug}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#3E2723] bg-white py-1 rounded-lg border border-[#D7CCC8] hover:bg-[#FAF5EE] transition-colors"
          >
            <span>Preview Mobile Web</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* User Profile Bar (Footer) */}
      <div className="p-2 border-t border-zinc-100 relative">
        <button
          onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
          className={cn(
            "w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-zinc-100 transition-colors text-left",
            isCollapsed && "justify-center"
          )}
        >
          <img
            src={currentUser?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"}
            alt={currentUser?.name ?? "Account"}
            className="w-8 h-8 rounded-full object-cover border border-zinc-200 shrink-0"
          />
          {!isCollapsed && (
            <div className="flex-1 truncate">
              <p className="text-xs font-semibold text-zinc-900 truncate">
                {currentUser?.name ?? "Account"}
              </p>
              <p className="text-[10px] text-zinc-500 font-medium truncate">
                {currentUser?.role ?? ""}
              </p>
            </div>
          )}
        </button>

        {/* Profile Dropdown Menu */}
        {profileDropdownOpen && (
          <div className="absolute bottom-16 left-2 right-2 bg-white rounded-xl shadow-xl border border-zinc-200/90 py-1.5 z-40 text-xs">
            <div className="px-3 py-1.5 border-b border-zinc-100">
              <p className="font-semibold text-zinc-800 truncate">{currentUser?.email}</p>
              <p className="text-[10px] text-zinc-400">{currentUser?.role}</p>
            </div>
            <Link
              href="/admin/settings"
              onClick={() => setProfileDropdownOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-zinc-700 hover:bg-zinc-50"
            >
              <Settings className="w-3.5 h-3.5 text-zinc-400" />
              <span>Account Settings</span>
            </Link>
            <Link
              href="/admin/billing"
              onClick={() => setProfileDropdownOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-zinc-700 hover:bg-zinc-50"
            >
              <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              <span>Subscription & Plan</span>
            </Link>
            <button
              onClick={() => {
                setProfileDropdownOpen(false);
                void signOut();
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 border-t border-zinc-100 text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
