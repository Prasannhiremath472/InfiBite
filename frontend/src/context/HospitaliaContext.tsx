"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRealPathname } from "@/lib/useRealPathname";
import {
  Venue,
  MenuCategory,
  MenuItem,
  Plaque,
  GuestMember,
  FeedbackItem,
  TeamMember,
} from "@/types";
import { AnalyticsData, AuthUser, DailyPoint, EMPTY_ANALYTICS, HourlyPoint, IntegrationMap } from "@/types/api";
import { ApiRequestError } from "@/services/apiClient";
import * as auth from "@/services/authService";
import * as admin from "@/services/adminService";
import * as guest from "@/services/guestService";
import { TRANSLATIONS } from "./translations";

export { TRANSLATIONS };

type Period = "today" | "last7Days" | "last30Days";
type Mode = "admin" | "guest" | "none";
export type DataStatus = "idle" | "loading" | "ready" | "unauthenticated" | "notFound" | "error";

interface HospitaliaContextType {
  mode: Mode;
  status: DataStatus;
  currentUser: AuthUser | null;
  signOut: () => Promise<void>;
  /** Call right after a successful login so the admin area (re)loads instead of acting on a stale signed-out state. */
  beginSession: () => void;
  refresh: () => Promise<void>;
  error: string | null;
  clearError: () => void;

  venues: Venue[];
  activeVenueId: string;
  activeVenue: Venue;
  setActiveVenueId: (id: string) => void;
  updateVenue: (id: string, updates: Partial<Venue>) => Promise<void>;
  addVenue: (venue: Venue) => Promise<void>;

  categories: MenuCategory[];
  activeVenueCategories: MenuCategory[];
  addCategory: (cat: Omit<MenuCategory, "id">) => Promise<void>;
  updateCategory: (id: string, updates: Partial<MenuCategory>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategories: (newOrder: MenuCategory[]) => Promise<void>;

  menuItems: MenuItem[];
  activeVenueMenuItems: MenuItem[];
  addMenuItem: (item: Omit<MenuItem, "id" | "viewsCount">) => Promise<void>;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  duplicateMenuItem: (id: string) => Promise<void>;

  plaques: Plaque[];
  activeVenuePlaques: Plaque[];
  addPlaque: (plaque: Omit<Plaque, "id" | "totalScans" | "nfcTaps" | "qrScans" | "lastScannedAt" | "qrPayloadUrl">) => Promise<void>;
  updatePlaque: (id: string, updates: Partial<Plaque>) => Promise<void>;
  deletePlaque: (id: string) => Promise<void>;

  members: GuestMember[];
  activeVenueMembers: GuestMember[];
  updateMember: (id: string, updates: Partial<GuestMember>) => Promise<void>;
  addStampToMember: (memberId: string) => Promise<void>;

  feedbackList: FeedbackItem[];
  activeVenueFeedback: FeedbackItem[];

  teamMembers: TeamMember[];
  addTeamMember: (member: Omit<TeamMember, "id" | "lastActive">) => Promise<void>;
  updateTeamMember: (id: string, updates: Partial<TeamMember>) => Promise<void>;
  deleteTeamMember: (id: string) => Promise<void>;
  /** One-time link returned after inviting a team member (no email provider is configured yet). */
  inviteLink: string | null;
  clearInviteLink: () => void;

  integrations: IntegrationMap;
  setIntegration: (key: string, connected: boolean) => Promise<void>;

  analyticsPeriod: Period;
  setAnalyticsPeriod: (p: Period) => void;
  analyticsData: AnalyticsData;
  hourlyData: HourlyPoint[];
  dailyData: DailyPoint[];

  language: "en" | "mr";
  setLanguage: (lang: "en" | "mr") => void;
  t: (key: keyof typeof TRANSLATIONS.en) => string;
}

const HospitaliaContext = createContext<HospitaliaContextType | undefined>(undefined);

// Only UI preferences live in the browser; all business data comes from the API.
const PREF_PREFIX = "hospitalia_pref_";

const PLACEHOLDER_VENUE = { id: "", slug: "", name: "" } as unknown as Venue;

function messageOf(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const detail = err.details?.[0];
    return detail ? `${err.message}: ${detail.field} — ${detail.message}` : err.message;
  }
  return "Something went wrong. Please try again.";
}

export function HospitaliaProvider({ children }: { children: React.ReactNode }) {
  const pathname = useRealPathname();
  const router = useRouter();

  const mode: Mode = pathname.startsWith("/admin") ? "admin" : pathname.startsWith("/v/") ? "guest" : "none";
  const guestSlug = mode === "guest" ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";

  const [status, setStatus] = useState<DataStatus>("idle");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [activeVenueId, setActiveVenueIdState] = useState<string>("");
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [plaques, setPlaques] = useState<Plaque[]>([]);
  const [members, setMembers] = useState<GuestMember[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationMap>({});
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState<Period>("today");
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>(EMPTY_ANALYTICS);
  const [hourlyData, setHourlyData] = useState<HourlyPoint[]>([]);
  const [dailyData, setDailyData] = useState<DailyPoint[]>([]);
  const [language, setLanguageState] = useState<"en" | "mr">("mr");

  const loadSeq = useRef(0);

  const reportError = useCallback((err: unknown) => setError(messageOf(err)), []);

  /** Run a mutation; surface failures as a toast instead of throwing into event handlers. */
  const run = useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch (err) {
        reportError(err);
      }
    },
    [reportError]
  );

  // ---- UI preferences ----
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREF_PREFIX + "language");
      if (saved === "en" || saved === "mr") setLanguageState(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setLanguage = (lang: "en" | "mr") => {
    setLanguageState(lang);
    try {
      localStorage.setItem(PREF_PREFIX + "language", lang);
    } catch {
      /* ignore */
    }
  };

  const setActiveVenueId = (id: string) => {
    setActiveVenueIdState(id);
    try {
      localStorage.setItem(PREF_PREFIX + "activeVenueId", id);
    } catch {
      /* ignore */
    }
  };

  // ---- data loading ----
  const loadVenueData = useCallback(async (venueId: string) => {
    const seq = ++loadSeq.current;
    // Each section is independent: a role without access to one (403) must not blank the others.
    const [cats, items, plqs, mems, fb, ints, summary, hourly, daily] = await Promise.allSettled([
      admin.listCategories(venueId),
      admin.listMenuItems(venueId),
      admin.listPlaques(venueId),
      admin.listMembers(venueId),
      admin.listFeedback(venueId),
      admin.getIntegrations(venueId),
      admin.getAnalyticsSummary(venueId, "today"),
      admin.getHourly(venueId),
      admin.getDaily(venueId),
    ]);
    if (seq !== loadSeq.current) return; // a newer venue was selected meanwhile
    const val = <T,>(r: PromiseSettledResult<T>, fallback: T) => (r.status === "fulfilled" ? r.value : fallback);
    setCategories(val(cats, []));
    setMenuItems(val(items, []));
    setPlaques(val(plqs, []));
    setMembers(val(mems, []));
    setFeedbackList(val(fb, []));
    setIntegrations(val(ints, {}));
    setHourlyData(val(hourly, []));
    setDailyData(val(daily, []));
    if (summary.status === "fulfilled") setAnalyticsData(summary.value);
    const unexpected = [cats, items, plqs].find(
      (r) => r.status === "rejected" && !(r.reason instanceof ApiRequestError && r.reason.status === 403)
    );
    if (unexpected && unexpected.status === "rejected") reportError(unexpected.reason);
  }, [reportError]);

  const bootstrapAdmin = useCallback(async () => {
    setStatus("loading");
    try {
      const user = await auth.restoreSession();
      if (!user) {
        setCurrentUser(null);
        setStatus("unauthenticated");
        return;
      }
      setCurrentUser(user);
      const list = await admin.listVenues();
      setVenues(list);
      let saved = "";
      try {
        saved = localStorage.getItem(PREF_PREFIX + "activeVenueId") ?? "";
      } catch {
        /* ignore */
      }
      const first = list.find((v) => v.id === saved)?.id ?? list[0]?.id ?? "";
      setActiveVenueIdState(first);
      if (user.role === "Owner" || user.role === "Admin") {
        admin.listTeam().then(setTeamMembers).catch(() => undefined);
      }
      if (first) await loadVenueData(first);
      setStatus("ready");
    } catch (err) {
      reportError(err);
      setStatus("error");
    }
  }, [loadVenueData, reportError]);

  const bootstrapGuest = useCallback(
    async (slug: string) => {
      setStatus("loading");
      try {
        const menu = await guest.getMenu(slug);
        setVenues([menu.venue]);
        setActiveVenueIdState(menu.venue.id);
        setCategories(menu.categories);
        setMenuItems(menu.items);
        setStatus("ready");
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 404) setStatus("notFound");
        else {
          reportError(err);
          setStatus("error");
        }
      }
    },
    [reportError]
  );

  // Start loading when the user enters an area; reset when leaving it.
  const loadedMode = useRef<Mode>("none");
  useEffect(() => {
    if (mode === "admin") {
      // Re-bootstrap when coming from another area or after a failed/unauthenticated attempt (e.g. just logged in).
      if (loadedMode.current !== "admin" || status !== "ready") {
        loadedMode.current = "admin";
        void bootstrapAdmin();
      }
    } else if (mode === "guest" && guestSlug) {
      loadedMode.current = "guest";
      void bootstrapGuest(guestSlug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, guestSlug]);

  // Switching venue in the admin reloads that venue's data.
  const lastLoadedVenue = useRef("");
  useEffect(() => {
    if (mode !== "admin" || status !== "ready" || !activeVenueId) return;
    if (lastLoadedVenue.current === "") {
      lastLoadedVenue.current = activeVenueId; // first load already done during bootstrap
      return;
    }
    if (lastLoadedVenue.current !== activeVenueId) {
      lastLoadedVenue.current = activeVenueId;
      void loadVenueData(activeVenueId);
    }
  }, [mode, status, activeVenueId, loadVenueData]);

  // Analytics period change
  useEffect(() => {
    if (mode !== "admin" || status !== "ready" || !activeVenueId) return;
    admin.getAnalyticsSummary(activeVenueId, analyticsPeriod).then(setAnalyticsData).catch(() => undefined);
  }, [mode, status, activeVenueId, analyticsPeriod]);

  const refresh = useCallback(async () => {
    if (mode === "admin" && activeVenueId) {
      const list = await admin.listVenues().catch(() => venues);
      setVenues(list);
      await loadVenueData(activeVenueId);
    } else if (mode === "guest" && guestSlug) {
      await bootstrapGuest(guestSlug);
    }
  }, [mode, activeVenueId, venues, loadVenueData, guestSlug, bootstrapGuest]);

  const beginSession = useCallback(() => {
    loadedMode.current = "none";
    lastLoadedVenue.current = "";
    setStatus("idle");
  }, []);

  const signOut = useCallback(async () => {
    await auth.logout().catch(() => undefined);
    setCurrentUser(null);
    setVenues([]);
    setTeamMembers([]);
    setActiveVenueIdState("");
    lastLoadedVenue.current = "";
    loadedMode.current = "none";
    setStatus("idle");
    router.replace("/login");
  }, [router]);

  // ---- derived ----
  const activeVenue = venues.find((v) => v.id === activeVenueId) || venues[0] || PLACEHOLDER_VENUE;
  const activeVenueCategories = categories.filter((c) => c.venueId === activeVenueId);
  const activeVenueMenuItems = menuItems.filter((i) => i.venueId === activeVenueId);
  const activeVenuePlaques = plaques.filter((p) => p.venueId === activeVenueId);
  const activeVenueMembers = members.filter((m) => m.venueId === activeVenueId);
  const activeVenueFeedback = feedbackList.filter((f) => f.venueId === activeVenueId);

  // ---- venue actions ----
  const updateVenue = (id: string, updates: Partial<Venue>) =>
    run(async () => {
      const saved = await admin.updateVenue(id, updates);
      setVenues((prev) => prev.map((v) => (v.id === id ? saved : v)));
    });

  const addVenue = (venue: Venue) =>
    run(async () => {
      const saved = await admin.createVenue(venue);
      setVenues((prev) => [...prev, saved]);
      setActiveVenueId(saved.id);
    });

  // ---- categories ----
  const addCategory = (cat: Omit<MenuCategory, "id">) =>
    run(async () => {
      const saved = await admin.createCategory(activeVenueId, cat);
      setCategories((prev) => [...prev, saved]);
    });

  const updateCategory = (id: string, updates: Partial<MenuCategory>) =>
    run(async () => {
      const saved = await admin.updateCategory(activeVenueId, id, updates);
      setCategories((prev) => prev.map((c) => (c.id === id ? saved : c)));
    });

  const deleteCategory = (id: string) =>
    run(async () => {
      await admin.deleteCategory(activeVenueId, id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
    });

  const reorderCategories = (newOrder: MenuCategory[]) =>
    run(async () => {
      const previous = categories;
      setCategories(newOrder.map((c, i) => ({ ...c, order: i + 1 }))); // instant feedback while dragging
      try {
        setCategories(await admin.reorderCategories(activeVenueId, newOrder.map((c) => c.id)));
      } catch (err) {
        setCategories(previous);
        throw err;
      }
    });

  // ---- menu items ----
  const addMenuItem = (item: Omit<MenuItem, "id" | "viewsCount">) =>
    run(async () => {
      const saved = await admin.createMenuItem(activeVenueId, item);
      setMenuItems((prev) => [saved, ...prev]);
      setCategories((prev) => prev.map((c) => (c.id === saved.categoryId ? { ...c, itemCount: (c.itemCount ?? 0) + 1 } : c)));
    });

  const updateMenuItem = (id: string, updates: Partial<MenuItem>) =>
    run(async () => {
      const saved = await admin.updateMenuItem(activeVenueId, id, updates);
      setMenuItems((prev) => prev.map((i) => (i.id === id ? saved : i)));
    });

  const deleteMenuItem = (id: string) =>
    run(async () => {
      await admin.deleteMenuItem(activeVenueId, id);
      setMenuItems((prev) => prev.filter((i) => i.id !== id));
    });

  const duplicateMenuItem = (id: string) =>
    run(async () => {
      const saved = await admin.duplicateMenuItem(activeVenueId, id);
      setMenuItems((prev) => [saved, ...prev]);
    });

  // ---- plaques ----
  const addPlaque: HospitaliaContextType["addPlaque"] = (plaque) =>
    run(async () => {
      const saved = await admin.createPlaque(activeVenueId, plaque);
      setPlaques((prev) => [saved, ...prev]);
    });

  const updatePlaque = (id: string, updates: Partial<Plaque>) =>
    run(async () => {
      const saved = await admin.updatePlaque(activeVenueId, id, updates);
      setPlaques((prev) => prev.map((p) => (p.id === id ? saved : p)));
    });

  const deletePlaque = (id: string) =>
    run(async () => {
      await admin.deletePlaque(activeVenueId, id);
      setPlaques((prev) => prev.filter((p) => p.id !== id));
    });

  // ---- members ----
  const updateMember = (id: string, updates: Partial<GuestMember>) =>
    run(async () => {
      const saved = await admin.updateMember(activeVenueId, id, updates);
      setMembers((prev) => prev.map((m) => (m.id === id ? saved : m)));
    });

  const addStampToMember = (memberId: string) =>
    run(async () => {
      const { member } = await admin.addStamp(activeVenueId, memberId);
      setMembers((prev) => prev.map((m) => (m.id === memberId ? member : m)));
    });

  // ---- team ----
  const addTeamMember = (member: Omit<TeamMember, "id" | "lastActive">) =>
    run(async () => {
      const { member: saved, inviteUrl } = await admin.inviteTeamMember({
        name: member.name,
        email: member.email,
        role: member.role,
        assignedVenues: member.assignedVenues,
        avatar: member.avatar,
      });
      setTeamMembers((prev) => [...prev, saved]);
      setInviteLink(inviteUrl);
    });

  const updateTeamMember = (id: string, updates: Partial<TeamMember>) =>
    run(async () => {
      const saved = await admin.updateTeamMember(id, {
        name: updates.name,
        role: updates.role,
        assignedVenues: updates.assignedVenues,
        avatar: updates.avatar,
      });
      setTeamMembers((prev) => prev.map((t) => (t.id === id ? saved : t)));
    });

  const deleteTeamMember = (id: string) =>
    run(async () => {
      await admin.deleteTeamMember(id);
      setTeamMembers((prev) => prev.filter((t) => t.id !== id));
    });

  // ---- integrations ----
  const setIntegration = (key: string, connected: boolean) =>
    run(async () => {
      setIntegrations(await admin.setIntegration(activeVenueId, key, connected));
    });

  const t = (key: keyof typeof TRANSLATIONS.en) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || (key as string);

  const value: HospitaliaContextType = useMemo(
    () => ({
      mode, status, currentUser, signOut, beginSession, refresh, error, clearError: () => setError(null),
      venues, activeVenueId, activeVenue, setActiveVenueId, updateVenue, addVenue,
      categories, activeVenueCategories, addCategory, updateCategory, deleteCategory, reorderCategories,
      menuItems, activeVenueMenuItems, addMenuItem, updateMenuItem, deleteMenuItem, duplicateMenuItem,
      plaques, activeVenuePlaques, addPlaque, updatePlaque, deletePlaque,
      members, activeVenueMembers, updateMember, addStampToMember,
      feedbackList, activeVenueFeedback,
      teamMembers, addTeamMember, updateTeamMember, deleteTeamMember,
      inviteLink, clearInviteLink: () => setInviteLink(null),
      integrations, setIntegration,
      analyticsPeriod, setAnalyticsPeriod, analyticsData, hourlyData, dailyData,
      language, setLanguage, t,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      mode, status, currentUser, error, venues, activeVenueId, categories, menuItems, plaques, members, feedbackList,
      teamMembers, inviteLink, integrations, analyticsPeriod, analyticsData, hourlyData, dailyData, language,
    ]
  );

  return (
    <HospitaliaContext.Provider value={value}>
      {children}
      {error && (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-md bg-red-600 text-white text-sm rounded-xl shadow-lg px-4 py-3 flex items-start gap-3"
        >
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 font-semibold underline underline-offset-2 min-h-[24px]"
          >
            Dismiss
          </button>
        </div>
      )}
    </HospitaliaContext.Provider>
  );
}

export function useHospitalia() {
  const context = useContext(HospitaliaContext);
  if (!context) {
    throw new Error("useHospitalia must be used within a HospitaliaProvider");
  }
  return context;
}
