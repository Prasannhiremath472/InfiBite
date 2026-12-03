"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { pathSegment, useRealPathname } from "@/lib/useRealPathname";
import confetti from "canvas-confetti";
import {
  UtensilsCrossed,
  Award,
  Star,
  Wifi,
  MessageSquare,
  Search,
  Check,
  Copy,
  ChevronRight,
  ArrowLeft,
  AlertCircle,
  ExternalLink,
  Send,
  Sparkles,
  MapPin,
  Clock,
  Bike,
  Globe,
  BellRing,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  X,
  Droplets,
  Receipt,
  Utensils,
  Brush,
  Gamepad2,
  ZoomIn,
  Eye,
  Flame,
  Trophy,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import * as guestApi from "@/services/guestService";
import { ApiRequestError } from "@/services/apiClient";
import type { OrderStatus, TableSession } from "@/types/api";
import { ALLERGENS, ALLERGEN_MAP } from "@/data/allergens";
import { MenuItem, Allergen } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Drawer } from "@/components/ui/Drawer";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";
import { SudokuGame } from "@/components/games/SudokuGame";

type GuestView = "home" | "menu" | "rewards" | "wifi" | "feedback" | "reviews" | "sudoku";

interface CartItem {
  item: MenuItem;
  quantity: number;
}

export default function GuestVenuePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const {
    venues,
    categories,
    menuItems,
    status: dataStatus,
    language,
    setLanguage,
  } = useHospitalia();

  const venueSlug = pathSegment(useRealPathname(), 1) || (params.venueSlug as string);
  const tableParam = searchParams.get("table");
  const spotParam = searchParams.get("spot");
  const plaqueCode = searchParams.get("plaque");

  // The venue named in the URL (the guest app serves any venue, not just one)
  const currentVenue =
    venues.find((v) => v.slug === venueSlug) || venues[0];

  // Current view state
  const [currentView, setCurrentView] = useState<GuestView>("home");

  // Table state (defaults to table from QR or Table 14)
  const [tableNumber, setTableNumber] = useState(tableParam || "14");
  const [isEditingTable, setIsEditingTable] = useState(false);

  // Cart & Ordering States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cookingNote, setCookingNote] = useState("");
  // Everything ordered at this table until the bill is paid (shared by all guests at the table)
  const [session, setSession] = useState<TableSession | null>(null);
  const [isTableOrdersOpen, setIsTableOrdersOpen] = useState(false);
  const [dismissedPaid, setDismissedPaid] = useState<string | null>(null);
  const reloadSession = useRef<() => void>(() => undefined);
  const hadOrders = useRef(false);

  // Staff Calling States
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffRequestReason, setStaffRequestReason] = useState<string>("general");
  const [staffCustomNote, setStaffCustomNote] = useState("");
  const [staffAlertActive, setStaffAlertActive] = useState<string | null>(null);

  // Menu sub-states
  const [selectedCatId, setSelectedCatId] = useState<string>("all");
  const [menuSearch, setMenuSearch] = useState<string>("");
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedItemDetail, setSelectedItemDetail] = useState<MenuItem | null>(null);

  // Rewards registration form state
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [registeredMember, setRegisteredMember] = useState<{
    id: string;
    name: string;
    email?: string;
    currentStamps: number;
    targetStamps: number;
  } | null>(null);

  // Wi-Fi state
  const [wifiCopied, setWifiCopied] = useState(false);

  // Feedback form state
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Submission state shared by order / sign-up / feedback / staff-call actions
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Count this visit once the venue is loaded (QR scan by default; NFC tags add ?src=nfc)
  const venueIdForTracking = currentVenue?.id;
  useEffect(() => {
    if (dataStatus !== "ready" || !venueIdForTracking) return;
    void guestApi.trackScan(currentVenue.slug, plaqueCode ?? undefined, searchParams.get("src") === "nfc" ? "nfc" : "qr");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataStatus, venueIdForTracking]);

  // Keep the table's orders and bill status live (also picks up changes made by other guests / staff)
  const venueSlugForSession = currentVenue?.slug;
  useEffect(() => {
    const table = tableNumber.trim();
    if (dataStatus !== "ready" || !venueSlugForSession || !table) return;
    let cancelled = false;
    const load = async () => {
      try {
        const next = await guestApi.getTableSession(venueSlugForSession, table);
        if (!cancelled) setSession(next);
      } catch {
        /* keep showing the last known state on a transient error */
      }
    };
    reloadSession.current = () => void load();
    void load();
    const timer = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [dataStatus, venueSlugForSession, tableNumber]);

  // When staff confirm the payment the table clears: celebrate once and close the orders sheet.
  useEffect(() => {
    if (!session) return;
    if (session.orders.length > 0) {
      hadOrders.current = true;
    } else if (hadOrders.current && session.justPaid) {
      hadOrders.current = false;
      setIsTableOrdersOpen(false);
      try {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.4 } });
      } catch {}
    }
  }, [session]);

  if (dataStatus === "idle" || dataStatus === "loading") {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <div role="status" aria-label="Loading menu" className="h-8 w-8 rounded-full border-2 border-[#EAD8CA] border-t-[#C85A2A] animate-spin" />
      </div>
    );
  }
  if (dataStatus === "notFound" || dataStatus === "error" || !currentVenue) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-6 text-center">
        <div className="max-w-xs">
          <h1 className="text-lg font-bold text-zinc-900">
            {dataStatus === "error" ? "Unable to load the menu" : "Venue not found"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {dataStatus === "error"
              ? "Please check your connection and scan the code again."
              : "This link may be out of date. Please scan the QR code on your table again."}
          </p>
        </div>
      </div>
    );
  }

  // Get categories and items for this venue
  const venueCategories = categories.filter((c) => c.venueId === currentVenue.id);
  const venueItems = menuItems.filter((i) => i.venueId === currentVenue.id);

  // Filter items
  const filteredItems = venueItems.filter((item) => {
    const matchesCategory =
      selectedCatId === "all" || item.categoryId === selectedCatId;

    const itemName = language === "mr" && item.nameMr ? item.nameMr : item.name;
    const itemDesc = language === "mr" && item.descriptionMr ? item.descriptionMr : item.description;

    const matchesSearch =
      itemName.toLowerCase().includes(menuSearch.toLowerCase()) ||
      item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
      itemDesc.toLowerCase().includes(menuSearch.toLowerCase());

    const matchesVeg = !vegOnly || item.dietaryTags.includes("vegetarian");

    return matchesCategory && matchesSearch && matchesVeg;
  });

  // Cart operations
  const getItemQuantityInCart = (itemId: string) => {
    const found = cart.find((ci) => ci.item.id === itemId);
    return found ? found.quantity : 0;
  };

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((ci) => ci.item.id === item.id);
      if (existing) {
        return prev.map((ci) =>
          ci.item.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const decrementCart = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.find((ci) => ci.item.id === itemId);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter((ci) => ci.item.id !== itemId);
      }
      return prev.map((ci) =>
        ci.item.id === itemId ? { ...ci, quantity: ci.quantity - 1 } : ci
      );
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((ci) => ci.item.id !== itemId));
  };

  const totalCartCount = cart.reduce((acc, ci) => acc + ci.quantity, 0);
  const totalCartPrice = cart.reduce((acc, ci) => acc + ci.item.price * ci.quantity, 0);

  const openItemDetail = (item: MenuItem) => {
    setSelectedItemDetail(item);
    void guestApi.trackMenuView(currentVenue.slug, item.id);
  };

  // Handle Placing Order
  const failureMessage = (err: unknown) =>
    err instanceof ApiRequestError && err.status !== 0 && err.status < 500
      ? err.message
      : language === "mr"
      ? "काहीतरी चुकले. कृपया पुन्हा प्रयत्न करा."
      : "Something went wrong. Please try again.";

  const handlePlaceOrder = async () => {
    if (cart.length === 0 || isSubmitting) return;
    setActionError(null);
    setIsSubmitting(true);

    try {
      // The server prices the order from its own menu; only item ids and quantities are sent.
      await guestApi.placeOrder(currentVenue.slug, {
        tableNumber,
        cookingNote,
        items: cart.map((ci) => ({ itemId: ci.item.id, quantity: ci.quantity })),
      });
    } catch (err) {
      setActionError(failureMessage(err));
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);

    setCart([]);
    setCookingNote("");
    setIsCartOpen(false);
    setIsTableOrdersOpen(true);
    reloadSession.current();

    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {}
  };

  // Handle Staff Calling
  const handleCallStaff = async () => {
    const reasonLabels: Record<string, { mr: string; en: string }> = {
      general: { mr: "वेटर सर्व्हिस", en: "Table Waiter" },
      water: { mr: "पिण्याचे पाणी", en: "Drinking Water" },
      bill: { mr: "बिल / पावती", en: "Bill / Invoice" },
      cutlery: { mr: "चमचे / नॅपकिन्स", en: "Cutlery & Napkins" },
      clean: { mr: "टेबल स्वच्छता", en: "Clean Table" },
    };

    const selectedLabel = reasonLabels[staffRequestReason] || reasonLabels.general;
    const alertMessage =
      language === "mr"
        ? `स्टाफला सूचना पाठवली आहे! (${selectedLabel.mr} - टेबल ${tableNumber}) कर्मचारी लगेच येत आहेत.`
        : `Staff alerted! (${selectedLabel.en} for Table ${tableNumber}) Server is on the way.`;

    try {
      await guestApi.callStaff(currentVenue.slug, {
        tableNumber,
        reason: staffRequestReason,
        note: staffCustomNote.trim(),
      });
    } catch (err) {
      setActionError(failureMessage(err));
      setIsStaffModalOpen(false);
      return;
    }

    setStaffAlertActive(alertMessage);
    setIsStaffModalOpen(false);
    setStaffCustomNote("");

    try {
      confetti({
        particleCount: 40,
        spread: 45,
        origin: { y: 0.3 },
      });
    } catch {}
  };

  // Handle loyalty enrollment
  const handleEnrollLoyalty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setActionError(null);
    const digits = guestPhone.replace(/[\s()-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
    if (!guestName.trim()) {
      setActionError(language === "mr" ? "कृपया तुमचे नाव लिहा." : "Please enter your name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setActionError(
        language === "mr"
          ? "कृपया १० अंकी वैध मोबाईल नंबर लिहा (उदा. 9876543210)."
          : "Please enter a valid 10-digit mobile number (for example 9876543210)."
      );
      return;
    }
    setIsSubmitting(true);

    let newMember: Awaited<ReturnType<typeof guestApi.enrollMember>>;
    try {
      newMember = await guestApi.enrollMember(currentVenue.slug, {
        name: guestName.trim(),
        phone: digits,
      });
    } catch (err) {
      setActionError(
        err instanceof ApiRequestError && err.errorCode === "PHONE_ALREADY_ENROLLED"
          ? language === "mr"
            ? "हा मोबाईल नंबर आधीच नोंदणीकृत आहे. स्टॅम्प मिळवण्यासाठी काउंटरवर तुमचा नंबर सांगा."
            : "This mobile number is already enrolled. Tell the counter your number to collect stamps."
          : failureMessage(err)
      );
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);

    setRegisteredMember({
      id: newMember.id,
      name: newMember.name,
      email: newMember.email,
      currentStamps: newMember.currentStamps,
      targetStamps: newMember.targetStamps,
    });

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {}
  };

  // Handle feedback submission
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim() || isSubmitting) return;
    setActionError(null);
    setIsSubmitting(true);
    try {
      await guestApi.submitFeedback(currentVenue.slug, feedbackMessage.trim());
    } catch (err) {
      setActionError(failureMessage(err));
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);

    setFeedbackSubmitted(true);
    setFeedbackMessage("");
  };

  // Copy Wi-Fi password
  const handleCopyWifi = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(currentVenue.wifi.password);
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2000);
    }
  };

  const tableLabel = tableNumber
    ? `${language === "mr" ? "टेबल" : "Table"} ${tableNumber}`
    : spotParam
    ? spotParam.charAt(0).toUpperCase() + spotParam.slice(1)
    : plaqueCode
    ? `${language === "mr" ? "कोड" : "Plaque"} ${plaqueCode}`
    : null;

  const venueDisplayName =
    (language === "mr" ? currentVenue?.nameMr : "") || currentVenue?.name || "";
  const venueDisplayTagline =
    (language === "mr" ? currentVenue?.taglineMr : "") || currentVenue?.tagline || "";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-zinc-900 flex flex-col items-center justify-start antialiased selection:bg-[#C85A2A] selection:text-white font-sans">
      {/* Centered Mobile Wrapper */}
      <div className="w-full max-w-md min-h-screen bg-white shadow-2xl flex flex-col justify-between border-x border-[#EAD8CA]/70 relative">
        {/* Payment received: the table has been cleared (visible on every screen) */}
        {session && session.orders.length === 0 && session.justPaid && dismissedPaid !== session.justPaid.billNumber && (
          <div role="status" className="bg-emerald-600 text-white px-4 py-2.5 text-xs flex items-start justify-between gap-3 shadow-md sticky top-0 z-50">
            <div>
              <p className="font-bold text-[12px] leading-tight">
                {language === "mr" ? "पेमेंट मिळाले, धन्यवाद! 🙏" : "Payment received, thank you! 🙏"}
              </p>
              <p className="text-[11px] text-emerald-50 mt-0.5">
                {language === "mr" ? "बिल" : "Bill"} {session.justPaid.billNumber} • ₹{session.justPaid.total}/- •{" "}
                {language === "mr" ? "पुन्हा भेट द्या." : "Please visit again."}
              </p>
            </div>
            <button
              onClick={() => setDismissedPaid(session.justPaid!.billNumber)}
              aria-label={language === "mr" ? "बंद करा" : "Dismiss"}
              className="shrink-0 p-1 rounded-lg hover:bg-emerald-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Staff Alert Banner */}
        {staffAlertActive && (
          <div className="bg-[#C85A2A] text-white px-4 py-2.5 text-xs flex items-center justify-between shadow-md sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
              <p className="font-bold text-[11px] leading-tight">{staffAlertActive}</p>
            </div>
            <button
              onClick={() => setStaffAlertActive(null)}
              className="text-white/80 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Sticky Header for Non-Home Views */}
        {currentView !== "home" && (
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 py-3 border-b border-[#EAD8CA] flex items-center justify-between shadow-2xs">
            <button
              onClick={() => setCurrentView("home")}
              className="flex items-center gap-1.5 text-xs font-bold text-[#C85A2A] hover:text-[#B84718] p-1 rounded-lg"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>{language === "mr" ? "मागे" : "Back"}</span>
            </button>

            <span className="text-xs font-black text-zinc-900 truncate max-w-[140px]">
              {venueDisplayName}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FAF0E8] text-[#C85A2A] border border-[#C85A2A]/30 hover:bg-[#F3E3D6] transition-all"
              >
                <BellRing className="w-3 h-3 text-[#C85A2A] animate-bounce" />
                <span>{language === "mr" ? "वेटर" : "Staff"}</span>
              </button>

              <button
                onClick={() => setLanguage(language === "en" ? "mr" : "en")}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 hover:bg-zinc-200 transition-all"
              >
                <Globe className="w-3 h-3 text-[#C85A2A]" />
                <span>{language === "en" ? "मराठी" : "EN"}</span>
              </button>
            </div>
          </header>
        )}

        {/* -------------------- 1. HOME VIEW -------------------- */}
        {currentView === "home" && (
          <div className="flex-1 pb-24">
            {/* Poha Image Hero Banner with Perfectly Proportioned Inside Logo */}
            <div className="relative h-72 w-full overflow-hidden bg-zinc-950">
              <img
                src={currentVenue?.heroImage || "/images/pohe.jpg"}
                alt={venueDisplayName}
                className="w-full h-full object-cover object-center transform scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/30" />

              {/* Top Controls: Table Pill, Call Staff & Language */}
              <div className="absolute top-4 inset-x-3 flex items-center justify-between z-20">
                <button
                  onClick={() => setIsEditingTable(true)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold shadow-md hover:bg-black/80"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{tableLabel || "Table 14"}</span>
                  <span className="text-[9px] text-amber-200 ml-0.5">✎</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsStaffModalOpen(true)}
                    className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#C85A2A] text-white text-[11px] font-bold shadow-md hover:bg-[#B84718] active:scale-95 transition-all"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>{language === "mr" ? "स्टाफ बोलवा" : "Call Staff"}</span>
                  </button>

                  <div className="flex items-center bg-black/60 backdrop-blur-md border border-white/20 rounded-full p-0.5 shadow-md">
                    <button
                      onClick={() => setLanguage("en")}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                        language === "en"
                          ? "bg-[#C85A2A] text-white shadow"
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      onClick={() => setLanguage("mr")}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                        language === "mr"
                          ? "bg-[#C85A2A] text-white shadow"
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      मराठी
                    </button>
                  </div>
                </div>
              </div>

              {/* Elegant In-Hero Branding Badge & Restaurant Titles (100% visible, perfectly centered) */}
              <div className="absolute inset-x-0 bottom-4 flex flex-col items-center justify-center text-center px-4 z-10">
                <div className="w-15 h-15 rounded-2xl bg-white/95 backdrop-blur-md shadow-2xl border-2 border-white/80 p-1 flex items-center justify-center mb-2">
                  <div className="w-full h-full rounded-xl bg-[#C85A2A] flex flex-col items-center justify-center text-white shadow-inner">
                    <UtensilsCrossed className="w-6 h-6 stroke-[2.2]" />
                  </div>
                </div>
                <h1 className="text-2xl font-black tracking-tight text-white drop-shadow-md">
                  {venueDisplayName}
                </h1>
                <p className="text-xs text-orange-200 font-bold tracking-wide drop-shadow">
                  {venueDisplayTagline}
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-300 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-400" />
                  <span>
                    {currentVenue.location}, {currentVenue.city}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Pills */}
            <div className="px-5 mt-4 mb-4 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentView("menu")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF0E8] text-[#B84718] border border-[#EAD8CA] text-xs font-bold hover:bg-[#F3E3D6] transition-all"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>{language === "mr" ? "मेनू पहा" : "View Menu"}</span>
              </button>
              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-zinc-800 border border-zinc-200 text-xs font-bold hover:bg-zinc-50 transition-all shadow-2xs"
              >
                <BellRing className="w-3.5 h-3.5 text-[#C85A2A]" />
                <span>{language === "mr" ? "वेटर बोलवा" : "Call Waiter"}</span>
              </button>
              <button
                onClick={() => setCurrentView("sudoku")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF0E8] text-[#B84718] border border-[#EAD8CA] text-xs font-bold hover:bg-[#F3E3D6] transition-all"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{language === "mr" ? "सुडोकू खेळा" : "Sudoku"}</span>
              </button>
            </div>

            {/* Everything ordered at this table until the bill is paid */}
            {session && session.orders.length > 0 && (
              <button
                onClick={() => setIsTableOrdersOpen(true)}
                className="mx-5 mb-4 w-[calc(100%-2.5rem)] text-left p-4 rounded-2xl bg-zinc-950 text-white shadow-xl border border-[#C85A2A]/40 space-y-2 active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="font-bold text-xs text-white">
                      {session.bill
                        ? language === "mr" ? "तुमचे बिल तयार आहे" : "Your bill is ready"
                        : language === "mr" ? "तुमच्या टेबलच्या ऑर्डर्स" : "Your table's orders"}
                    </span>
                  </div>
                  <span className="bg-[#C85A2A] text-white font-bold text-[10px] px-2 py-0.5 rounded-full">
                    {language === "mr" ? `टेबल ${session.tableNumber}` : `Table ${session.tableNumber}`}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300">
                  {session.bill
                    ? language === "mr"
                      ? "कृपया काउंटरवर पेमेंट करा. स्टाफने पेमेंट कन्फर्म केल्यावर ऑर्डर्स क्लिअर होतील."
                      : "Please pay at the counter. Your orders clear once the staff confirm payment."
                    : language === "mr"
                    ? "आतापर्यंत मागवलेले सर्व पदार्थ पाहण्यासाठी टॅप करा."
                    : "Tap to see everything ordered so far and track your food."}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-orange-300 font-mono font-bold">
                  <span>
                    {session.orders.length} {language === "mr" ? "ऑर्डर" : session.orders.length === 1 ? "order" : "orders"}
                  </span>
                  <span className="text-sm">₹{session.bill ? session.bill.total : session.runningTotal}/-</span>
                </div>
              </button>
            )}

            {/* Timings & Delivery Info Grid (Direct Contact Phone strip removed) */}
            <div className="px-5 mb-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {/* Timings */}
                <div className="p-3 rounded-2xl bg-[#FAF0E8]/70 border border-[#EAD8CA] text-zinc-800 shadow-2xs">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#C85A2A] mb-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{language === "mr" ? "कॅन्टीन वेळ" : "Canteen Timings"}</span>
                  </div>
                  <div className="space-y-0.5 text-[10px] text-zinc-700">
                    <div>
                      <span className="font-bold">{language === "mr" ? "सकाळी:" : "Morning:"}</span> 7:30 ते 10:30
                    </div>
                    <div>
                      <span className="font-bold">{language === "mr" ? "दुपारी:" : "Afternoon:"}</span> 11:30 ते 2:30
                    </div>
                    <div>
                      <span className="font-bold">{language === "mr" ? "संध्याकाळी:" : "Evening:"}</span> 5:00 ते 7:30
                    </div>
                  </div>
                </div>

                {/* Delivery Time */}
                <div className="p-3 rounded-2xl bg-[#FAF0E8]/70 border border-[#EAD8CA] text-zinc-800 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#C85A2A] mb-1">
                    <Bike className="w-3.5 h-3.5" />
                    <span>{language === "mr" ? "डिलिव्हरी वेळ" : "Delivery Time"}</span>
                  </div>
                  <p className="text-[10px] text-zinc-600 leading-tight">
                    {language === "mr"
                      ? "ऑर्डर दिल्यानंतर सुमारे ३० मिनिटांत टेबलवर डिलिव्हरी होईल."
                      : "Freshly cooked meals delivered to your table in ~30 mins."}
                  </p>
                  <span className="text-[10px] font-black text-[#B84718] mt-1 bg-white px-2 py-0.5 rounded-md inline-block self-start border border-[#EAD8CA]">
                    ~30 {language === "mr" ? "मिनिटे" : "mins"}
                  </span>
                </div>
              </div>
            </div>

            {/* PLAY TABLETOP SUDOKU MINI-GAME */}
            <div className="px-5 mb-4">
              <div
                onClick={() => setCurrentView("sudoku")}
                className="p-4 rounded-3xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 text-white shadow-lg border border-[#C85A2A]/40 cursor-pointer group hover:border-[#C85A2A] transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FAF0E8] text-[#C85A2A] flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                      <Gamepad2 className="w-6 h-6 stroke-[2.2]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-bold text-white">
                          {language === "mr" ? "टेबल सुडोकू खेळा" : "Play Tabletop Sudoku"}
                        </h4>
                        <span className="bg-[#C85A2A] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                          {language === "mr" ? "मिनी गेम" : "Mini Game"}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-300 mt-0.5">
                        {language === "mr"
                          ? "जेवणाची वाट पाहताना खेळा • सोपे / मध्यम / कठीण"
                          : "Play while your food is prepared • Easy, Medium, Hard"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-orange-400 group-hover:translate-x-1 transition-transform shrink-0" />
                </div>
              </div>
            </div>

            {/* Primary Action Tiles */}
            <div className="px-5 space-y-3">
              {/* Tile 1: Order Food (Terracotta Hospitality) */}
              <button
                onClick={() => setCurrentView("menu")}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#D96B36] to-[#C85A2A] text-white shadow-md hover:shadow-lg transition-all flex items-center justify-between text-left group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-white">
                    <UtensilsCrossed className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-black tracking-tight text-white">
                        {language === "mr" ? "जेवण ऑर्डर करा (Digital Menu)" : "Order Food & View Menu"}
                      </h3>
                      <span className="bg-white text-[#C85A2A] text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs">
                        {menuItems.length} {language === "mr" ? "पदार्थ" : "Items"}
                      </span>
                    </div>
                    <p className="text-[11px] text-orange-100 mt-0.5">
                      {categories.map((c) => (language === "mr" ? c.nameMr || c.name : c.name)).slice(0, 4).join(", ")}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white group-hover:translate-x-1 transition-transform shrink-0" />
              </button>

              {/* Tile 2: Call Waiter */}
              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="w-full p-4 rounded-2xl bg-white border border-[#EAD8CA] text-zinc-900 shadow-2xs hover:shadow-sm transition-all flex items-center justify-between text-left group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF0E8] text-[#C85A2A] flex items-center justify-center shrink-0">
                    <BellRing className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-zinc-900">
                        {language === "mr" ? "वेटर / स्टाफ बोलवा (Call Staff)" : "Call Waiter / Staff"}
                      </h3>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FAF0E8] text-[#B84718]">
                        {language === "mr" ? "टेबल सेवा" : "Table Service"}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {language === "mr"
                        ? "पाणी, बिल, नॅपकिन्स किंवा ऑर्डरसाठी थेट टेबलवर बोलवा"
                        : "Request water, bill, extra plates or assistance"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform shrink-0" />
              </button>

              {/* Tile 3: Loyalty Stamp Card */}
              <button
                onClick={() => setCurrentView("rewards")}
                className="w-full p-4 rounded-2xl bg-white text-zinc-900 shadow-2xs hover:shadow-sm transition-all flex items-center justify-between text-left group border border-zinc-200"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-zinc-900">
                        {language === "mr" ? "लॉयल्टी रिवॉर्ड्स (Rewards)" : "Loyalty Rewards"}
                      </h3>
                      <Badge variant="orange" size="sm">
                        {language === "mr" ? "मोफत स्टॅम्प" : "Free Stamp"}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {language === "mr"
                        ? `${currentVenue?.loyaltyProgram?.targetStamps ?? 9} स्टॅम्प गोळा करा आणि मोफत बक्षीस मिळवा`
                        : `Collect ${currentVenue?.loyaltyProgram?.targetStamps ?? 9} stamps across visits for a free treat`}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform shrink-0" />
              </button>

              {/* Tile 4: Wi-Fi */}
              <button
                onClick={() => setCurrentView("wifi")}
                className="w-full p-4 rounded-2xl bg-white text-zinc-900 shadow-2xs hover:shadow-sm transition-all flex items-center justify-between text-left group border border-zinc-200"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                    <Wifi className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">
                      {language === "mr" ? "वाय-फाय जोडा (Connect Wi-Fi)" : "Connect to Wi-Fi"}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {language === "mr"
                        ? "हाय-स्पीड नेटवर्क • १-टॅप पासवर्ड कॉपी किंवा QR स्कॅन"
                        : "High-speed guest network • 1-tap copy or scan"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform shrink-0" />
              </button>
            </div>

            {/* Footer */}
            <div className="mt-8 pt-5 pb-5 border-t border-[#EAD8CA]/60 px-6 text-center">
              <div className="flex items-center justify-center gap-2 text-[#C85A2A] font-bold text-xs mb-1">
                <span>✦</span>
                <span className="tracking-wide">
                  {language === "mr"
                    ? "धन्यवाद ! पुन्हा भेट द्या."
                    : "Thank You! Please Visit Again."}
                </span>
                <span>✦</span>
              </div>
              <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-semibold block">
                {venueDisplayName} &bull; Smart Hospitality
              </span>
            </div>
          </div>
        )}

        {/* -------------------- 2. SWIGGY-INSPIRED MENU VIEW -------------------- */}
        {currentView === "menu" && (
          <div className="flex-1 pb-28">
            {/* Table Strip & Quick Staff Call */}
            <div className="bg-[#FAF0E8] px-4 py-2 border-b border-[#EAD8CA] flex items-center justify-between text-xs sticky top-12 z-20">
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-900">
                  {language === "mr" ? `📍 टेबल ${tableNumber}` : `📍 Table ${tableNumber}`}
                </span>
                <button
                  onClick={() => setIsEditingTable(true)}
                  className="text-[10px] text-[#C85A2A] font-bold underline"
                >
                  {language === "mr" ? "बदला" : "Change"}
                </button>
              </div>

              <div className="flex items-center gap-3">
                {session && session.orders.length > 0 && (
                  <button
                    onClick={() => setIsTableOrdersOpen(true)}
                    className="flex items-center gap-1 font-bold text-zinc-900 hover:underline"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#C85A2A]" />
                    <span>
                      {language === "mr" ? "माझ्या ऑर्डर्स" : "My orders"} · ₹{session.bill ? session.bill.total : session.runningTotal}
                    </span>
                  </button>
                )}
                <button
                  onClick={() => setIsStaffModalOpen(true)}
                  className="flex items-center gap-1 font-bold text-[#C85A2A] hover:underline"
                >
                  <BellRing className="w-3.5 h-3.5 text-[#C85A2A]" />
                  <span>{language === "mr" ? "वेटर बोलवा" : "Call Staff"}</span>
                </button>
              </div>
            </div>

            {/* Swiggy Sticky Category Pills */}
            <div className="sticky top-20 z-20 bg-white px-4 py-2 border-b border-zinc-100 shadow-2xs">
              <div className="flex items-center gap-1.5 overflow-x-auto py-1 no-scrollbar">
                <button
                  onClick={() => setSelectedCatId("all")}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCatId === "all"
                      ? "bg-[#C85A2A] text-white shadow-sm"
                      : "bg-[#FAF7F2] text-zinc-700 hover:bg-[#F3E3D6]"
                  }`}
                >
                  {language === "mr" ? "सर्व पदार्थ" : "All"} ({venueItems.length})
                </button>

                {venueCategories.map((cat) => {
                  const catTitle =
                    language === "mr" && cat.nameMr ? cat.nameMr : cat.name;
                  const count = venueItems.filter((i) => i.categoryId === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCatId(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                        selectedCatId === cat.id
                          ? "bg-[#C85A2A] text-white shadow-sm"
                          : "bg-[#FAF7F2] text-zinc-700 hover:bg-[#F3E3D6]"
                      }`}
                    >
                      {catTitle} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Veg-Only Toggle Pill */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setVegOnly(!vegOnly)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    vegOnly
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                      : "bg-white border-zinc-200 text-zinc-600"
                  }`}
                >
                  <span className="w-3 h-3 rounded-xs border-2 border-emerald-600 flex items-center justify-center p-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  </span>
                  <span>{language === "mr" ? "केवळ शाकाहारी" : "Veg Only"}</span>
                </button>

                <div className="relative w-44">
                  <Search className="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={language === "mr" ? "शोधा..." : "Search..."}
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="w-full pl-7 pr-2 py-1 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C85A2A]"
                  />
                </div>
              </div>
            </div>

            {/* Swiggy Dishes List */}
            <div className="px-4 pt-4 divide-y divide-[#EAD8CA]/60">
              {filteredItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-400">
                  {language === "mr"
                    ? "कोणतेही पदार्थ सापडले नाहीत."
                    : "No dishes matched your search."}
                </div>
              ) : (
                filteredItems.map((item) => {
                  const dishName =
                    language === "mr" && item.nameMr ? item.nameMr : item.name;
                  const dishDesc =
                    language === "mr" && item.descriptionMr
                      ? item.descriptionMr
                      : item.description;
                  const qty = getItemQuantityInCart(item.id);
                  const isEgg = item.allergens.includes("eggs") || item.dietaryTags.includes("egg");

                  return (
                    <div key={item.id} className="py-4 flex items-start justify-between gap-4">
                      {/* Left Details Column */}
                      <div className="flex-1 min-w-0 pr-1">
                        {/* Veg / Egg Badge & Bestseller Tag */}
                        <div className="flex items-center gap-1.5 mb-1">
                          {isEgg ? (
                            <span className="w-3.5 h-3.5 rounded-xs border-2 border-[#8B4513] flex items-center justify-center p-0.5 shrink-0" title="Contains Egg">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#8B4513]" />
                            </span>
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-xs border-2 border-emerald-600 flex items-center justify-center p-0.5 shrink-0" title="Pure Veg">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            </span>
                          )}

                          {item.dietaryTags.includes("bestseller") && (
                            <span className="text-[9px] font-bold text-[#B84718] bg-[#FAF0E8] px-1.5 py-0.2 rounded border border-[#EAD8CA]">
                              ★ {language === "mr" ? "बेस्टसेलर" : "Bestseller"}
                            </span>
                          )}
                        </div>

                        {/* Dish Name */}
                        <h3
                          onClick={() => openItemDetail(item)}
                          className="text-sm font-bold text-zinc-950 leading-snug cursor-pointer hover:text-[#C85A2A]"
                        >
                          {dishName}
                        </h3>

                        {/* Bold Price */}
                        <div className="font-extrabold text-sm text-zinc-900 font-mono mt-0.5">
                          ₹{item.price}
                        </div>

                        {/* Description */}
                        <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
                          {dishDesc}
                        </p>
                      </div>

                      {/* Right Swiggy Image with Overlapping ADD Button */}
                      <div className="relative shrink-0 flex flex-col items-center">
                        <div
                          onClick={() => openItemDetail(item)}
                          className="w-28 h-24 rounded-2xl overflow-hidden border border-[#EAD8CA] bg-zinc-50 shadow-2xs cursor-pointer"
                        >
                          <img
                            src={item.image}
                            alt={dishName}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* The Iconic Swiggy ADD Stepper Button */}
                        <div className="absolute -bottom-2">
                          {qty === 0 ? (
                            <button
                              onClick={() => addToCart(item)}
                              className="px-6 py-1.5 bg-white text-[#C85A2A] border border-[#EAD8CA] shadow-sm rounded-xl font-black text-xs tracking-wider uppercase hover:bg-[#FAF0E8] active:scale-95 transition-all flex items-center justify-center min-w-[84px]"
                            >
                              <span>{language === "mr" ? "+ जोडा" : "ADD"}</span>
                            </button>
                          ) : (
                            <div className="flex items-center bg-white text-[#C85A2A] border border-[#C85A2A]/40 shadow-sm rounded-xl px-2 py-1 font-black text-xs min-w-[84px] justify-between">
                              <button
                                onClick={() => decrementCart(item.id)}
                                className="w-5 h-5 flex items-center justify-center text-zinc-700 hover:text-black font-extrabold text-sm active:scale-90"
                              >
                                &minus;
                              </button>
                              <span className="font-mono font-bold text-xs text-[#C85A2A] px-1">
                                {qty}
                              </span>
                              <button
                                onClick={() => addToCart(item)}
                                className="w-5 h-5 flex items-center justify-center text-[#C85A2A] hover:text-[#B84718] font-extrabold text-sm active:scale-90"
                              >
                                &#43;
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Signature Swiggy Floating Cart Pill */}
            {totalCartCount > 0 && (
              <div className="fixed bottom-16 inset-x-0 z-40 max-w-md mx-auto px-4 pointer-events-none">
                <div
                  onClick={() => setIsCartOpen(true)}
                  className="bg-gradient-to-r from-[#D96B36] to-[#C85A2A] text-white p-3 rounded-2xl shadow-xl flex items-center justify-between pointer-events-auto cursor-pointer animate-in slide-in-from-bottom-4 active:scale-98 transition-transform"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white text-[#C85A2A] flex items-center justify-center font-bold shrink-0 shadow-xs">
                      <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div>
                      <div className="font-black text-sm text-white font-mono tracking-wide">
                        {totalCartCount} {language === "mr" ? "पदार्थ" : "ITEMS"} &bull; ₹{totalCartPrice}
                      </div>
                      <div className="text-[10px] text-white/90">
                        {language === "mr" ? `टेबल ${tableNumber} वर डिलिव्हरी` : `Deliver to Table ${tableNumber}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-white font-black text-xs tracking-wider uppercase bg-white/20 px-3 py-1.5 rounded-xl">
                    <span>{language === "mr" ? "ऑर्डर पहा" : "VIEW CART"}</span>
                    <ChevronRight className="w-4 h-4 stroke-[3]" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 3. REWARDS VIEW -------------------- */}
        {currentView === "rewards" && (
          <div className="flex-1 px-5 py-4 space-y-5 pb-20">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FC8019] flex items-center justify-center mx-auto border border-orange-100 shadow-sm mb-2">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-zinc-950">
                {currentVenue.loyaltyProgram.name}
              </h2>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                {language === "mr"
                  ? `${currentVenue.loyaltyProgram.targetStamps} स्टॅम्प पूर्ण करा आणि मोफत जेवण मिळवा.`
                  : `Collect ${currentVenue.loyaltyProgram.targetStamps} stamps and enjoy a complimentary reward meal.`}
              </p>
            </div>

            {/* Stamp Card */}
            <div className="rounded-3xl bg-zinc-950 text-white p-5 shadow-2xl border border-orange-500/30">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <span className="text-[10px] text-orange-400 uppercase tracking-widest font-bold">
                    {language === "mr" ? "डिजिटल स्टॅम्प कार्ड" : "Digital Stamp Card"}
                  </span>
                  <h4 className="text-xs font-bold text-white">
                    {registeredMember?.name || (language === "mr" ? "ग्राहक स्टॅम्प कार्ड" : "Guest Card")}
                  </h4>
                </div>
                <span className="bg-[#FC8019] text-white font-bold text-[10px] px-2 py-0.5 rounded-full">
                  {registeredMember
                    ? `${registeredMember.currentStamps} / ${registeredMember.targetStamps}`
                    : (language === "mr" ? "१ला स्टॅम्प मोफत" : "1st Stamp Free")}
                </span>
              </div>

              {/* Stamps Grid */}
              <div className="grid grid-cols-5 gap-2 my-4">
                {Array.from({ length: currentVenue.loyaltyProgram.targetStamps }).map((_, idx) => {
                  const currentStamps = registeredMember?.currentStamps || 1;
                  const isStamped = idx < currentStamps;
                  const isLast = idx === currentVenue.loyaltyProgram.targetStamps - 1;

                  return (
                    <div
                      key={idx}
                      className={`aspect-square rounded-xl flex items-center justify-center transition-all ${
                        isStamped
                          ? "bg-gradient-to-br from-[#FC8019] to-[#FF5200] text-white font-bold shadow-md scale-95"
                          : isLast
                          ? "border-2 border-dashed border-orange-400 bg-orange-400/10 text-orange-300"
                          : "border border-white/10 bg-white/5 text-zinc-500"
                      }`}
                    >
                      {isStamped ? (
                        <UtensilsCrossed className="w-4 h-4 text-white" />
                      ) : isLast ? (
                        <Sparkles className="w-4 h-4 text-orange-400" />
                      ) : (
                        <span className="text-[10px] font-bold text-white/50">{idx + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="text-[11px] text-orange-200 text-center">
                {registeredMember
                  ? language === "mr"
                    ? `बक्षीस मिळवण्यासाठी फक्त ${registeredMember.targetStamps - registeredMember.currentStamps} भेटी बाकी!`
                    : `Only ${registeredMember.targetStamps - registeredMember.currentStamps} more visits until your reward!`
                  : language === "mr"
                  ? "आजच सामील व्हा आणि पहिला स्टॅम्प मोफत मिळवा."
                  : "Join today and receive your first stamp complimentary."}
              </div>
            </div>

            {/* Quick Registration Form */}
            {!registeredMember && (
              <form
                onSubmit={handleEnrollLoyalty}
                className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm space-y-3 text-xs"
              >
                <h4 className="font-bold text-zinc-950 text-sm">
                  {language === "mr" ? "फक्त १० सेकंदांत सामील व्हा" : "Join Club"}
                </h4>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    {language === "mr" ? "नाव *" : "Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="उदा. राहुल देशमुख"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    {language === "mr" ? "मोबाईल *" : "Mobile *"}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    required
                    maxLength={14}
                    placeholder="9876543210"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>
                {actionError && (
                  <p role="alert" className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {actionError}
                  </p>
                )}
                <Button type="submit" variant="orange" isLoading={isSubmitting} className="w-full text-xs h-10 mt-1">
                  {language === "mr" ? "कार्ड मिळवा व पहिला स्टॅम्प घ्या" : "Claim Card & 1st Free Stamp"}
                </Button>
              </form>
            )}
          </div>
        )}

        {/* -------------------- 4. WI-FI VIEW -------------------- */}
        {currentView === "wifi" && (
          <div className="flex-1 px-5 py-6 space-y-6 pb-20">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FC8019] flex items-center justify-center mx-auto border border-orange-100 shadow-sm mb-2">
                <Wifi className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-zinc-950">
                {language === "mr" ? "मोफत वाय-फाय जोडा" : "Connect to Wi-Fi"}
              </h2>
              <p className="text-xs text-zinc-500">
                {language === "mr"
                  ? "कॅन्टीनमध्ये बसून हाय-स्पीड इंटरनेटचा मोफत आनंद घ्या."
                  : "Enjoy complimentary high-speed connectivity while dining with us."}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm space-y-4 text-xs">
              <div>
                <span className="text-zinc-500 font-medium block mb-1">
                  {language === "mr" ? "वाय-फाय नाव (SSID)" : "Network Name (SSID)"}
                </span>
                <div className="font-mono font-bold text-zinc-900 text-sm bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                  {currentVenue.wifi.ssid}
                </div>
              </div>

              <div>
                <span className="text-zinc-500 font-medium block mb-1">
                  {language === "mr" ? "वाय-फाय पासवर्ड" : "Wi-Fi Password"}
                </span>
                <div className="font-mono font-bold text-zinc-900 text-sm bg-zinc-50 p-2.5 rounded-xl border border-zinc-200 flex items-center justify-between">
                  <span>{currentVenue.wifi.password}</span>
                  <button
                    onClick={handleCopyWifi}
                    className="text-[#FC8019] hover:underline font-sans text-xs font-bold flex items-center gap-1"
                  >
                    {wifiCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{language === "mr" ? "कॉपी झाले" : "Copied"}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{language === "mr" ? "कॉपी करा" : "Copy"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <QRCodeDisplay
                  value={`WIFI:S:${currentVenue.wifi.ssid};T:WPA;P:${currentVenue.wifi.password};;`}
                  label={
                    language === "mr"
                      ? "कॅमेऱ्याने स्कॅन करून आपोआप जोडा"
                      : "Scan with Camera to Auto-Join"
                  }
                  size={160}
                  showDownload={false}
                  showCopy={false}
                />
              </div>
            </div>
          </div>
        )}

        {/* -------------------- 5. FEEDBACK VIEW -------------------- */}
        {currentView === "feedback" && (
          <div className="flex-1 px-5 py-6 space-y-6 pb-20">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FC8019] flex items-center justify-center mx-auto border border-orange-100 shadow-sm mb-2">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-zinc-950">
                {language === "mr" ? "प्रामाणिक व निनावी अभिप्राय" : "Honest Private Feedback"}
              </h2>
              <p className="text-xs text-zinc-500">
                {language === "mr"
                  ? "आमची सेवा अधिक चांगली करण्यासाठी आपले मत नोंदवा. १००% गोपनीय."
                  : "Help management improve. 100% anonymous & delay protected."}
              </p>
            </div>

            {feedbackSubmitted ? (
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>
                <h3 className="text-base font-bold text-zinc-950">
                  {language === "mr" ? "आपल्या अभिप्रायाबद्दल धन्यवाद!" : "Thank you for your honesty"}
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed max-w-xs mx-auto">
                  {language === "mr"
                    ? "आपला संदेश सुरक्षितपणे व्यवस्थापकांकडे पाठवला गेला आहे."
                    : "Your feedback has been privately queued for management."}
                </p>
                <div className="pt-3">
                  <Button variant="outline" size="sm" onClick={() => setFeedbackSubmitted(false)}>
                    {language === "mr" ? "आणखी अभिप्राय द्या" : "Write another"}
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitFeedback}
                className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm space-y-4 text-xs"
              >
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    {language === "mr" ? "आपला अनुभव किंवा सूचना *" : "Your Experience & Notes *"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder={
                      language === "mr"
                        ? "अन्नाची चव, स्वच्छता, सेवा इत्यादीबद्दल आपले मत लिहा..."
                        : "Tell us what you loved or how we can improve..."
                    }
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FC8019]/20"
                  />
                </div>
                <Button type="submit" variant="orange" className="w-full text-xs h-10">
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  <span>{language === "mr" ? "अभिप्राय पाठवा" : "Send Feedback"}</span>
                </Button>
              </form>
            )}
          </div>
        )}

        {/* -------------------- 6. SUDOKU MINI-GAME VIEW -------------------- */}
        {currentView === "sudoku" && (
          <div className="flex-1 px-4 py-4 space-y-4 pb-28">
            <div className="text-center space-y-1">
              <div className="w-11 h-11 rounded-2xl bg-[#FAF0E8] text-[#C85A2A] flex items-center justify-center mx-auto border border-[#EAD8CA] shadow-2xs mb-1.5">
                <Gamepad2 className="w-6 h-6 stroke-[2.2]" />
              </div>
              <h2 className="text-base font-bold text-zinc-950">
                {language === "mr" ? "टेबल सुडोकू (Tabletop Sudoku)" : "Tabletop Sudoku Challenge"}
              </h2>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                {language === "mr"
                  ? "आपले ताजे रुचकर जेवण तयार होईपर्यंत मेंदूला चालना देणारे सुडोकू सोडवा!"
                  : "Solve this engaging tabletop Sudoku while your hot meal is being prepared!"}
              </p>
            </div>

            {/* Sudoku Game Component */}
            <div className="bg-white p-3.5 rounded-3xl border border-[#EAD8CA] shadow-sm">
              <SudokuGame language={language} initialDifficulty="easy" />
            </div>

            {/* Quick back to menu button */}
            <div className="pt-2 text-center">
              <button
                onClick={() => setCurrentView("menu")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A2A] hover:underline"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>{language === "mr" ? "मेनूकडे जाऊन आणखी मागवा" : "Back to Menu & Order"}</span>
              </button>
            </div>
          </div>
        )}

        {/* -------------------- BOTTOM APP BAR -------------------- */}
        <nav className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAD8CA]/80 px-3 py-2 flex items-center justify-around shadow-lg">
          <button
            onClick={() => setCurrentView("home")}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors ${
              currentView === "home"
                ? "text-[#C85A2A] font-bold"
                : "text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px]">{language === "mr" ? "मुख्य" : "Home"}</span>
          </button>

          <button
            onClick={() => setCurrentView("menu")}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors relative ${
              currentView === "menu"
                ? "text-[#C85A2A] font-bold"
                : "text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span className="text-[10px]">{language === "mr" ? "मेनू" : "Menu"}</span>
            {totalCartCount > 0 && (
              <span className="absolute -top-1 right-1.5 bg-[#C85A2A] text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold font-mono">
                {totalCartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setIsStaffModalOpen(true)}
            className="flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors text-[#B84718] font-bold hover:text-[#8D2F0E]"
          >
            <BellRing className="w-4 h-4 text-[#C85A2A]" />
            <span className="text-[10px]">{language === "mr" ? "वेटर" : "Staff"}</span>
          </button>

          <button
            onClick={() => setCurrentView("sudoku")}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors ${
              currentView === "sudoku"
                ? "text-[#C85A2A] font-bold"
                : "text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span className="text-[10px]">{language === "mr" ? "सुडोकू" : "Games"}</span>
          </button>

          <button
            onClick={() => setCurrentView("rewards")}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors ${
              currentView === "rewards"
                ? "text-[#C85A2A] font-bold"
                : "text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <Award className="w-4 h-4" />
            <span className="text-[10px]">{language === "mr" ? "रिवॉर्ड्स" : "Rewards"}</span>
          </button>

          <button
            onClick={() => setCurrentView("wifi")}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-colors ${
              currentView === "wifi"
                ? "text-[#C85A2A] font-bold"
                : "text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span className="text-[10px]">{language === "mr" ? "वाय-फाय" : "Wi-Fi"}</span>
          </button>
        </nav>

        {/* -------------------- TABLE ORDERS SHEET (ORDERED SO FAR + BILL) -------------------- */}
        <Drawer
          isOpen={isTableOrdersOpen}
          onClose={() => setIsTableOrdersOpen(false)}
          title={language === "mr" ? `टेबल ${tableNumber} — ऑर्डर्स` : `Table ${tableNumber} — your orders`}
          description={
            language === "mr"
              ? "बिल भरेपर्यंत या टेबलच्या सर्व ऑर्डर्स येथे दिसतील."
              : "Everything ordered at this table until the bill is paid."
          }
          position="bottom"
        >
          <div className="space-y-4 text-xs pb-4">
            {!session || session.orders.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <p className="font-bold text-sm text-zinc-900">
                  {language === "mr" ? "अजून कोणतीही ऑर्डर नाही" : "No orders yet"}
                </p>
                <p className="text-zinc-500">
                  {language === "mr" ? "मेनूमधून पदार्थ निवडा आणि ऑर्डर द्या." : "Pick something from the menu and place your order."}
                </p>
              </div>
            ) : (
              <>
                {session.orders.map((order) => {
                  const label: Record<OrderStatus, { en: string; mr: string; tone: string }> = {
                    received: { en: "Order received", mr: "ऑर्डर मिळाली", tone: "bg-amber-50 text-amber-900 border-amber-200" },
                    preparing: { en: "Preparing", mr: "तयार होत आहे", tone: "bg-sky-50 text-sky-900 border-sky-200" },
                    ready: { en: "Ready", mr: "तयार आहे", tone: "bg-emerald-50 text-emerald-900 border-emerald-200" },
                    served: { en: "Served", mr: "वाढले", tone: "bg-zinc-100 text-zinc-700 border-zinc-200" },
                    cancelled: { en: "Cancelled", mr: "रद्द", tone: "bg-rose-50 text-rose-800 border-rose-200" },
                  };
                  const st = label[order.status];
                  return (
                    <div key={order.orderId} className="rounded-xl border border-[#EAD8CA] bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-zinc-700">#{order.orderId}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.tone}`}>
                          {language === "mr" ? st.mr : st.en}
                        </span>
                      </div>
                      <ul className="space-y-1 text-zinc-800">
                        {order.items.map((i, idx) => (
                          <li key={`${i.name}-${idx}`} className="flex justify-between gap-3">
                            <span>
                              <span className="font-bold">{i.quantity} ×</span> {language === "mr" && i.nameMr ? i.nameMr : i.name}
                            </span>
                            <span className="font-mono text-zinc-600">₹{i.unitPrice * i.quantity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}

                <div className="rounded-xl bg-[#FAF0E8] border border-[#EAD8CA] p-3 space-y-1.5">
                  {session.bill ? (
                    <>
                      <p className="font-bold text-zinc-900">
                        {language === "mr" ? "बिल" : "Bill"} {session.bill.billNumber}
                      </p>
                      <div className="flex justify-between text-zinc-600">
                        <span>{language === "mr" ? "एकूण (GST सह)" : "Sub total (incl. GST)"}</span>
                        <span className="font-mono">₹{session.bill.subtotal.toFixed(2)}</span>
                      </div>
                      {session.bill.discount > 0 && (
                        <div className="flex justify-between text-zinc-600">
                          <span>{language === "mr" ? "सूट" : "Discount"}</span>
                          <span className="font-mono">- ₹{session.bill.discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-zinc-500">
                        <span>CGST + SGST ({language === "mr" ? "समाविष्ट" : "included"})</span>
                        <span className="font-mono">₹{(session.bill.cgst + session.bill.sgst).toFixed(2)}</span>
                      </div>
                      {session.bill.roundOff !== 0 && (
                        <div className="flex justify-between text-zinc-500">
                          <span>{language === "mr" ? "राउंड ऑफ" : "Round off"}</span>
                          <span className="font-mono">
                            {session.bill.roundOff > 0 ? "+" : "-"} ₹{Math.abs(session.bill.roundOff).toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-sm text-zinc-950 pt-1.5 border-t border-[#EAD8CA]">
                        <span>{language === "mr" ? "भरायची रक्कम" : "Amount to pay"}</span>
                        <span className="font-mono text-base text-[#C85A2A]">₹{session.bill.total}</span>
                      </div>
                      <p className="text-[11px] text-zinc-600 pt-1">
                        {language === "mr"
                          ? "कृपया काउंटरवर पेमेंट करा. स्टाफने पेमेंट कन्फर्म केल्यावर तुमच्या ऑर्डर्स क्लिअर होतील."
                          : "Please pay at the counter. Your orders will clear once the staff confirm your payment."}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between font-bold text-sm text-zinc-950">
                        <span>{language === "mr" ? "आतापर्यंतची रक्कम" : "Total so far"}</span>
                        <span className="font-mono text-base text-[#C85A2A]">₹{session.runningTotal}</span>
                      </div>
                      <p className="text-[11px] text-zinc-600">
                        {language === "mr"
                          ? "किमतीत GST समाविष्ट आहे. जेवण झाल्यावर बिल मागवा."
                          : "Prices include GST. Ask for the bill whenever you are ready."}
                      </p>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    className="h-11 text-xs font-bold"
                    onClick={() => {
                      setIsTableOrdersOpen(false);
                      setCurrentView("menu");
                    }}
                  >
                    {language === "mr" ? "आणखी मागवा" : "Order more"}
                  </Button>
                  <Button
                    variant="orange"
                    className="h-11 text-xs font-bold"
                    disabled={Boolean(session.bill)}
                    onClick={() => {
                      setIsTableOrdersOpen(false);
                      setStaffRequestReason("bill");
                      setIsStaffModalOpen(true);
                    }}
                  >
                    {session.bill
                      ? language === "mr" ? "बिल तयार आहे" : "Bill is ready"
                      : language === "mr" ? "बिल मागवा" : "Ask for the bill"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </Drawer>

        {/* -------------------- CART DRAWER (CHECKOUT) -------------------- */}
        <Drawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          title={language === "mr" ? `आपली ऑर्डर (टेबल ${tableNumber})` : `Your Order (Table ${tableNumber})`}
          description={
            language === "mr"
              ? "ऑर्डर तपासा आणि थेट किचनमध्ये पाठवा."
              : "Review items and place order directly to the kitchen."
          }
          position="bottom"
        >
          <div className="space-y-4 text-xs pb-4">
            {/* Table Number Strip */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF0E8] border border-[#EAD8CA]">
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-900">
                  {language === "mr" ? "टेबल क्रमांक:" : "Table Number:"}
                </span>
                <span className="font-mono font-bold text-sm bg-white px-2.5 py-0.5 rounded-lg border border-[#EAD8CA] text-[#C85A2A]">
                  {tableNumber}
                </span>
              </div>
              <button
                onClick={() => {
                  const newT = prompt(language === "mr" ? "टेबल क्रमांक टाका:" : "Enter Table Number:", tableNumber);
                  if (newT) setTableNumber(newT);
                }}
                className="text-[11px] font-bold text-[#C85A2A] underline"
              >
                {language === "mr" ? "बदला" : "Edit Table"}
              </button>
            </div>

            {/* Cart Items List */}
            <div className="divide-y divide-zinc-100 max-h-60 overflow-y-auto pr-1">
              {cart.map((ci) => {
                const name = language === "mr" && ci.item.nameMr ? ci.item.nameMr : ci.item.name;
                return (
                  <div key={ci.item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <img
                        src={ci.item.image}
                        alt={name}
                        className="w-10 h-10 rounded-lg object-cover border border-[#EAD8CA] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-zinc-900 truncate text-xs">{name}</p>
                        <p className="text-[11px] text-[#C85A2A] font-mono font-bold">
                          ₹{ci.item.price} &times; {ci.quantity} = ₹{ci.item.price * ci.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center bg-zinc-100 border border-zinc-200 rounded-lg">
                        <button
                          onClick={() => decrementCart(ci.item.id)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-700 font-bold"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-bold text-xs font-mono">{ci.quantity}</span>
                        <button
                          onClick={() => addToCart(ci.item)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-700 font-bold"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(ci.item.id)}
                        className="text-zinc-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cooking Notes */}
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                {language === "mr" ? "खास सूचना / चव (पर्यायी):" : "Special Cooking Instructions (Optional):"}
              </label>
              <input
                type="text"
                placeholder={
                  language === "mr"
                    ? "उदा. कमी तिखट, गरम वरण भात, जास्तीचे लिंबू..."
                    : "e.g. Less spicy, serve extra hot, extra lemon..."
                }
                value={cookingNote}
                onChange={(e) => setCookingNote(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
              />
            </div>

            {/* Bill Breakdown */}
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 space-y-1 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>{language === "mr" ? "पदार्थ एकूण:" : "Items Subtotal:"}</span>
                <span className="font-mono">₹{totalCartPrice}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>{language === "mr" ? "डिलिव्हरी व टेबल सर्व्हिस:" : "Table Service:"}</span>
                <span className="font-bold text-emerald-700 font-mono">₹0 (मोफत / Free)</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-zinc-950 pt-1 border-t border-zinc-200">
                <span>{language === "mr" ? "एकूण बिल रक्कम:" : "Grand Total:"}</span>
                <span className="font-mono text-base text-[#C85A2A]">₹{totalCartPrice}</span>
              </div>
            </div>

            {/* Submit Order Button */}
            {actionError && (
              <p role="alert" className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {actionError}
              </p>
            )}
            <Button
              onClick={handlePlaceOrder}
              isLoading={isSubmitting}
              variant="orange"
              className="w-full h-11 text-xs font-bold gap-2 shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {language === "mr"
                  ? `ऑर्डर निश्चित करा (₹${totalCartPrice}/-)`
                  : `Confirm & Place Order (₹${totalCartPrice}/-)`}
              </span>
            </Button>
          </div>
        </Drawer>

        {/* -------------------- STAFF CALLING MODAL -------------------- */}
        <Modal
          isOpen={isStaffModalOpen}
          onClose={() => setIsStaffModalOpen(false)}
          title={language === "mr" ? `🛎️ टेबलवर वेटर / स्टाफ बोलवा` : `🛎️ Call Waiter to Table`}
          description={
            language === "mr"
              ? `आपल्या टेबल ${tableNumber} वर त्वरित मदत मिळवण्यासाठी खालीलपैकी पर्याय निवडा.`
              : `Select your service request for Table ${tableNumber}. Staff will be notified instantly.`
          }
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "general", mr: "वेटर सर्व्हिस", en: "Call Waiter", icon: BellRing },
                { id: "water", mr: "पिण्याचे पाणी", en: "Drinking Water", icon: Droplets },
                { id: "bill", mr: "बिल / पावती", en: "Get Bill / Check", icon: Receipt },
                { id: "cutlery", mr: "चमचे / नॅपकिन्स", en: "Cutlery & Napkins", icon: Utensils },
                { id: "clean", mr: "टेबल स्वच्छता", en: "Clean Table", icon: Brush },
              ].map((reason) => {
                const Icon = reason.icon;
                const isSelected = staffRequestReason === reason.id;
                return (
                  <button
                    key={reason.id}
                    onClick={() => setStaffRequestReason(reason.id)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                      isSelected
                        ? "bg-[#C85A2A] text-white border-[#C85A2A] shadow-md font-bold"
                        : "bg-zinc-50 border-zinc-200 text-zinc-800 hover:bg-[#FAF0E8]/50"
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-white" : "text-[#C85A2A]"}`} />
                    <span className="line-clamp-1">{language === "mr" ? reason.mr : reason.en}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                {language === "mr" ? "काही खास हवे असल्यास लिहा (पर्यायी):" : "Additional note (Optional):"}
              </label>
              <input
                type="text"
                placeholder={
                  language === "mr"
                    ? "उदा. २ ग्लास पाणी आणि लिंबू हवे..."
                    : "e.g. Please bring extra glasses and lemon..."
                }
                value={staffCustomNote}
                onChange={(e) => setStaffCustomNote(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
              />
            </div>

            <Button
              onClick={handleCallStaff}
              variant="orange"
              className="w-full h-11 text-xs font-bold gap-2 shadow-md"
            >
              <BellRing className="w-4 h-4" />
              <span>
                {language === "mr"
                  ? `टेबल ${tableNumber} साठी स्टाफला बोलवा`
                  : `Alert Staff for Table ${tableNumber}`}
              </span>
            </Button>
          </div>
        </Modal>

        {/* -------------------- TABLE EDIT MODAL -------------------- */}
        <Modal
          isOpen={isEditingTable}
          onClose={() => setIsEditingTable(false)}
          title={language === "mr" ? "टेबल क्रमांक बदला" : "Change Table Number"}
          description={
            language === "mr"
              ? "आपण ज्या टेबलवर बसला आहात तो अचूक क्रमांक टाका."
              : "Enter your current table number so staff delivers food to the right table."
          }
          maxWidth="sm"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                {language === "mr" ? "टेबल क्रमांक:" : "Table Number:"}
              </label>
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-bold font-mono"
              />
            </div>
            <Button
              onClick={() => setIsEditingTable(false)}
              variant="orange"
              className="w-full text-xs font-bold"
            >
              {language === "mr" ? "निश्चित करा" : "Save Table"}
            </Button>
          </div>
        </Modal>

        {/* -------------------- RECIPE MODAL -------------------- */}
        {selectedItemDetail && (
          <Modal
            isOpen={!!selectedItemDetail}
            onClose={() => setSelectedItemDetail(null)}
            maxWidth="md"
          >
            <div className="space-y-4 text-xs -mt-2">
              <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-zinc-100 border border-[#EAD8CA]">
                <img
                  src={selectedItemDetail.image}
                  alt={selectedItemDetail.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <span className="text-sm font-black px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-white font-mono shadow">
                    ₹{selectedItemDetail.price}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-zinc-950">
                  {language === "mr" && selectedItemDetail.nameMr
                    ? selectedItemDetail.nameMr
                    : selectedItemDetail.name}
                </h3>
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                  {language === "mr" && selectedItemDetail.descriptionMr
                    ? selectedItemDetail.descriptionMr
                    : selectedItemDetail.description}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-zinc-100">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedItemDetail(null)}
                >
                  {language === "mr" ? "बंद करा" : "Close"}
                </Button>

                <Button
                  variant="orange"
                  size="sm"
                  onClick={() => {
                    addToCart(selectedItemDetail);
                    setSelectedItemDetail(null);
                  }}
                  className="gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {language === "mr"
                      ? `ऑर्डरमध्ये जोडा (₹${selectedItemDetail.price})`
                      : `Add to Order (₹${selectedItemDetail.price})`}
                  </span>
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}
