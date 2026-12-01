"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Bell,
  HelpCircle,
  Building2,
  ChevronDown,
  Sparkles,
  Smartphone,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export const AdminTopNav: React.FC = () => {
  const pathname = usePathname();
  const { venues, activeVenueId, setActiveVenueId, activeVenue } = useHospitalia();

  const [venueSelectorOpen, setVenueSelectorOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [phonePreviewOpen, setPhonePreviewOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  // Compute breadcrumbs from pathname
  const pathSegments = pathname.split("/").filter(Boolean);
  const breadcrumbs = pathSegments.map((segment, index) => {
    const href = `/${pathSegments.slice(0, index + 1).join("/")}`;
    const label =
      segment.charAt(0).toUpperCase() +
      segment.slice(1).replace(/-/g, " ");
    return { href, label };
  });

  // Mock notifications
  const notifications = [
    {
      id: "n1",
      title: "New Anonymous Feedback Received",
      desc: "Delivered via Marylebone plaque. Scheduled delivery completed.",
      time: "10 mins ago",
      unread: true,
    },
    {
      id: "n2",
      title: "Google Review Target Milestone",
      desc: "Sunanda Canteen reached 340+ verified 5-star customer ratings.",
      time: "2 hours ago",
      unread: false,
    },
    {
      id: "n3",
      title: "Allergen Compliance Matrix Synced",
      desc: "All 14 major allergens verified across the menu.",
      time: "1 day ago",
      unread: false,
    },
  ];

  return (
    <>
      <header className="h-16 bg-white border-b border-zinc-200/80 sticky top-0 z-20 px-3 sm:px-6 gap-2 flex items-center justify-between">
        {/* Left: Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs min-w-0 overflow-hidden">
          <Link
            href="/admin"
            className="hidden md:inline text-zinc-400 hover:text-zinc-700 font-medium transition-colors"
          >
            Hospitalia
          </Link>
          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={b.href}>
              <span className={idx === breadcrumbs.length - 1 ? "hidden md:inline text-zinc-300" : "hidden md:inline text-zinc-300"}>/</span>
              {idx === breadcrumbs.length - 1 ? (
                <span className="font-semibold text-zinc-900 truncate">{b.label}</span>
              ) : (
                <Link
                  href={b.href}
                  className="hidden md:inline text-zinc-500 hover:text-zinc-800 transition-colors"
                >
                  {b.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Venue Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setVenueSelectorOpen(!venueSelectorOpen)}
              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-900 transition-colors shadow-sm"
            >
              <div className="w-5 h-5 rounded-full overflow-hidden border border-zinc-300">
                <img
                  src={activeVenue.logo}
                  alt={activeVenue.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="max-w-[72px] sm:max-w-[140px] truncate">{activeVenue.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {venueSelectorOpen && (
              <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-zinc-200 py-1.5 z-50 text-xs">
                <div className="px-3 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  Select Active Venue
                </div>
                {venues.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setActiveVenueId(v.id);
                      setVenueSelectorOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-zinc-50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={v.logo}
                        alt={v.name}
                        className="w-6 h-6 rounded-full object-cover border border-zinc-200"
                      />
                      <div>
                        <p className="font-semibold text-zinc-800">{v.name}</p>
                        <p className="text-[10px] text-zinc-400">
                          {v.city} • {v.venueType}
                        </p>
                      </div>
                    </div>
                    {v.id === activeVenueId && (
                      <Check className="w-4 h-4 text-[#3E2723]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="hidden lg:flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-400 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl transition-colors w-44 justify-between"
          >
            <div className="flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              <span>Quick search...</span>
            </div>
            <kbd className="text-[10px] font-mono bg-white px-1 py-0.2 border border-zinc-200 rounded">
              ⌘K
            </kbd>
          </button>

          {/* Live Mobile Simulator Modal Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPhonePreviewOpen(true)}
            className="text-xs h-8 px-2.5 text-[#3E2723] border-[#D7CCC8] hover:bg-[#F5EEE6]"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#5D4037]" />
            <span className="hidden xl:inline">Guest Preview</span>
          </Button>

          {/* Notifications Button */}
          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 relative transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#5D4037] rounded-full ring-2 ring-white" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-zinc-200 p-2 z-50 text-xs">
                <div className="px-3 py-2 border-b border-zinc-100 flex items-center justify-between">
                  <span className="font-semibold text-zinc-900">Notifications</span>
                  <span className="text-[10px] bg-[#F5EEE6] text-[#3E2723] px-1.5 py-0.5 rounded-full font-bold">
                    1 New
                  </span>
                </div>
                <div className="divide-y divide-zinc-50 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 hover:bg-zinc-50 transition-colors ${
                        n.unread ? "bg-[#FAF6F0]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-zinc-800 text-[11px]">
                          {n.title}
                        </p>
                        <span className="text-[9px] text-zinc-400">{n.time}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                        {n.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Help Button */}
          <button
            onClick={() => setHelpModalOpen(true)}
            className="hidden sm:block p-2 rounded-xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors"
            title="Hospitalia Help & Support"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Interactive Mobile Web Phone Simulator Modal */}
      <Modal
        isOpen={phonePreviewOpen}
        onClose={() => setPhonePreviewOpen(false)}
        title={`Live Guest Hub • ${activeVenue.name}`}
        description="Experience the responsive mobile web interface exactly as your guests see it upon scanning a physical QR code or tapping an NFC plaque."
        maxWidth="lg"
      >
        <div className="flex flex-col items-center">
          {/* Phone Frame Device */}
          <div className="w-[360px] h-[640px] rounded-[40px] border-8 border-zinc-900 bg-black shadow-2xl overflow-hidden relative flex flex-col">
            {/* Phone Speaker & Dynamic Island Notch */}
            <div className="h-6 bg-zinc-900 flex items-center justify-center relative shrink-0">
              <div className="w-20 h-4 bg-black rounded-full" />
            </div>

            {/* Embedded Live Guest Experience IFrame */}
            <iframe
              src={`/v/${activeVenue.slug}`}
              className="w-full flex-1 border-0 bg-[#FAF9F6]"
              title="Guest Mobile Web Preview"
            />
          </div>

          {/* Direct link button */}
          <div className="mt-4 flex items-center gap-3">
            <a
              href={`/v/${activeVenue.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline"
            >
              <span>Open in dedicated browser tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </Modal>

      {/* Global Search Dialog */}
      <Modal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search Hospitalia Platform"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              placeholder="Search menus, plaques, feedback, members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          <div className="space-y-1 text-xs">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
              Quick Navigations
            </p>
            {[
              { title: "Manage Menu Items & Prices", href: "/admin/menu/items" },
              { title: "14 Allergens Matrix", href: "/admin/allergens" },
              { title: "Physical Plaque Designer & QR", href: "/admin/plaques" },
              { title: "Loyalty Stamp Card Rules", href: "/admin/loyalty" },
              { title: "Delayed Feedback Inbox", href: "/admin/feedback" },
              { title: "Wi-Fi Password & QR", href: "/admin/wifi" },
            ].map((nav) => (
              <Link
                key={nav.href}
                href={nav.href}
                onClick={() => setSearchOpen(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-zinc-100 text-zinc-700"
              >
                <span>{nav.title}</span>
                <span className="text-[10px] text-zinc-400 font-mono">Jump →</span>
              </Link>
            ))}
          </div>
        </div>
      </Modal>

      {/* Help Modal */}
      <Modal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Hospitalia Product Support"
        maxWidth="md"
      >
        <div className="text-xs text-zinc-600 space-y-3 leading-relaxed">
          <p>
            Hospitalia is an enterprise smart QR + NFC hospitality engagement system built specifically for British cafés, gastro pubs, and boutique hotel restaurants.
          </p>
          <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-1.5">
            <p className="font-semibold text-zinc-800">Built for Indian hospitality:</p>
            <ul className="list-disc pl-4 space-y-1 text-zinc-600">
              <li>14 major allergens matrix for every dish</li>
              <li>GST-inclusive pricing with CGST/SGST bills for every table</li>
              <li>Anonymous delayed guest feedback (2–6 hour delay protects on-shift staff)</li>
              <li>WPA3 Wi-Fi credential quick-taps for guests</li>
            </ul>
          </div>
          <p className="text-zinc-500 text-[11px]">
            Need priority assistance? Contact your dedicated account manager at{" "}
            <span className="font-medium text-zinc-800">support@hospitalia.co.uk</span>
          </p>
        </div>
      </Modal>
    </>
  );
};
