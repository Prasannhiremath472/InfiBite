"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  Venue,
  MenuCategory,
  MenuItem,
  Plaque,
  GuestMember,
  FeedbackItem,
  TeamMember,
} from "@/types";
import {
  INITIAL_VENUES,
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_PLAQUES,
  INITIAL_MEMBERS,
  INITIAL_FEEDBACK,
  INITIAL_TEAM,
  INITIAL_ANALYTICS,
} from "@/data/mockData";

interface HospitaliaContextType {
  venues: Venue[];
  activeVenueId: string;
  activeVenue: Venue;
  setActiveVenueId: (id: string) => void;
  updateVenue: (id: string, updates: Partial<Venue>) => void;
  addVenue: (venue: Venue) => void;

  categories: MenuCategory[];
  activeVenueCategories: MenuCategory[];
  addCategory: (cat: Omit<MenuCategory, "id">) => void;
  updateCategory: (id: string, updates: Partial<MenuCategory>) => void;
  deleteCategory: (id: string) => void;
  reorderCategories: (newOrder: MenuCategory[]) => void;

  menuItems: MenuItem[];
  activeVenueMenuItems: MenuItem[];
  addMenuItem: (item: Omit<MenuItem, "id" | "viewsCount">) => void;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  duplicateMenuItem: (id: string) => void;

  plaques: Plaque[];
  activeVenuePlaques: Plaque[];
  addPlaque: (plaque: Omit<Plaque, "id" | "totalScans" | "nfcTaps" | "qrScans" | "lastScannedAt">) => void;
  updatePlaque: (id: string, updates: Partial<Plaque>) => void;
  deletePlaque: (id: string) => void;

  members: GuestMember[];
  activeVenueMembers: GuestMember[];
  addMember: (member: { name: string; email: string; phone?: string; venueId?: string }) => GuestMember;
  updateMember: (id: string, updates: Partial<GuestMember>) => void;
  addStampToMember: (memberId: string) => void;

  feedbackList: FeedbackItem[];
  activeVenueFeedback: FeedbackItem[];
  addFeedback: (fb: { message: string; hasPhoto?: boolean; photoUrl?: string; venueId?: string }) => void;

  teamMembers: TeamMember[];
  addTeamMember: (member: Omit<TeamMember, "id" | "lastActive">) => void;
  updateTeamMember: (id: string, updates: Partial<TeamMember>) => void;
  deleteTeamMember: (id: string) => void;

  analyticsPeriod: "today" | "last7Days" | "last30Days";
  setAnalyticsPeriod: (p: "today" | "last7Days" | "last30Days") => void;
  analyticsData: typeof INITIAL_ANALYTICS.today;

  language: "en" | "mr";
  setLanguage: (lang: "en" | "mr") => void;
  t: (key: keyof typeof TRANSLATIONS.en) => string;

  resetToDefaults: () => void;
}

export const TRANSLATIONS = {
  en: {
    menu: "Menu",
    rewards: "Rewards",
    wifi: "Wi-Fi",
    feedback: "Feedback",
    games: "Mini Games",
    canteenTimings: "Canteen Timings",
    deliveryTime: "Delivery Time",
    deliveryNotice: "Order will be delivered in approx 30 minutes.",
    contact: "Contact",
    thankYou: "Thank you! Please visit again.",
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    searchDishes: "Search dishes, items...",
    allCategories: "All Items",
    available: "Available",
    popular: "Bestseller",
    chefSpecial: "Special",
    table: "Table",
    scanNfc: "Tap or Scan to View",
    backToMenu: "Back to Menu",
    digitalMenu: "Digital Menu",
    collectStamps: "Collect Stamps",
    giveFeedback: "Leave Feedback",
    rateExperience: "Rate your visit",
    shareReview: "Google Reviews",
    freeWifi: "Connect to Wi-Fi",
    playSudoku: "Play Sudoku",
    switchLanguage: "मराठी",
  },
  mr: {
    menu: "मेनू",
    rewards: "रिवॉर्ड्स",
    wifi: "वाय-फाय",
    feedback: "अभिप्राय",
    games: "सुडोकू खेळ",
    canteenTimings: "कॅन्टीन वेळ",
    deliveryTime: "डिलिव्हरी वेळ",
    deliveryNotice: "ऑर्डर दिल्यानंतर सुमारे 30 मिनिटांत आपल्या ऑर्डरची डिलिव्हरी होईल.",
    contact: "संपर्क",
    thankYou: "धन्यवाद ! पुन्हा भेट द्या.",
    morning: "सकाळी",
    afternoon: "दुपारी",
    evening: "संध्याकाळी",
    searchDishes: "पदार्थ शोधा...",
    allCategories: "सर्व पदार्थ",
    available: "उपलब्ध",
    popular: "लोकप्रिय",
    chefSpecial: "खास पदार्थ",
    table: "टेबल",
    scanNfc: "टॅप किंवा स्कॅन करा",
    backToMenu: "मेनूकडे परत",
    digitalMenu: "डिजिटल मेनू",
    collectStamps: "स्टॅम्प जमा करा",
    giveFeedback: "अभिप्राय द्या",
    rateExperience: "अनुभव नोंदवा",
    shareReview: "गुगल रिव्ह्यू",
    freeWifi: "वाय-फाय जोडा",
    playSudoku: "सुडोकू खेळा",
    switchLanguage: "English",
  },
};

const HospitaliaContext = createContext<HospitaliaContextType | undefined>(undefined);

const STORAGE_KEY_PREFIX = "hospitalia_v10_";

export function HospitaliaProvider({ children }: { children: React.ReactNode }) {
  const [isClient, setIsClient] = useState(false);

  const [venues, setVenues] = useState<Venue[]>(INITIAL_VENUES);
  const [activeVenueId, setActiveVenueId] = useState<string>("venue-1");
  const [categories, setCategories] = useState<MenuCategory[]>(INITIAL_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [plaques, setPlaques] = useState<Plaque[]>(INITIAL_PLAQUES);
  const [members, setMembers] = useState<GuestMember[]>(INITIAL_MEMBERS);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>(INITIAL_FEEDBACK);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(INITIAL_TEAM);
  const [analyticsPeriod, setAnalyticsPeriod] = useState<"today" | "last7Days" | "last30Days">("today");
  const [language, setLanguage] = useState<"en" | "mr">("mr");

  // Load from LocalStorage on mount
  useEffect(() => {
    setIsClient(true);
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY_PREFIX + "language");
      if (savedLang === "en" || savedLang === "mr") setLanguage(savedLang);

      const savedVenues = localStorage.getItem(STORAGE_KEY_PREFIX + "venues");
      if (savedVenues) setVenues(JSON.parse(savedVenues));

      const savedActiveVenue = localStorage.getItem(STORAGE_KEY_PREFIX + "activeVenueId");
      if (savedActiveVenue) setActiveVenueId(savedActiveVenue);

      const savedCats = localStorage.getItem(STORAGE_KEY_PREFIX + "categories");
      if (savedCats) setCategories(JSON.parse(savedCats));

      const savedItems = localStorage.getItem(STORAGE_KEY_PREFIX + "menuItems");
      if (savedItems) setMenuItems(JSON.parse(savedItems));

      const savedPlaques = localStorage.getItem(STORAGE_KEY_PREFIX + "plaques");
      if (savedPlaques) setPlaques(JSON.parse(savedPlaques));

      const savedMembers = localStorage.getItem(STORAGE_KEY_PREFIX + "members");
      if (savedMembers) setMembers(JSON.parse(savedMembers));

      const savedFeedback = localStorage.getItem(STORAGE_KEY_PREFIX + "feedback");
      if (savedFeedback) setFeedbackList(JSON.parse(savedFeedback));

      const savedTeam = localStorage.getItem(STORAGE_KEY_PREFIX + "team");
      if (savedTeam) setTeamMembers(JSON.parse(savedTeam));
    } catch {
      // ignore JSON parse or quota errors
    }
  }, []);

  // Sync to LocalStorage
  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + "venues", JSON.stringify(venues));
      localStorage.setItem(STORAGE_KEY_PREFIX + "activeVenueId", activeVenueId);
      localStorage.setItem(STORAGE_KEY_PREFIX + "categories", JSON.stringify(categories));
      localStorage.setItem(STORAGE_KEY_PREFIX + "menuItems", JSON.stringify(menuItems));
      localStorage.setItem(STORAGE_KEY_PREFIX + "plaques", JSON.stringify(plaques));
      localStorage.setItem(STORAGE_KEY_PREFIX + "members", JSON.stringify(members));
      localStorage.setItem(STORAGE_KEY_PREFIX + "feedback", JSON.stringify(feedbackList));
      localStorage.setItem(STORAGE_KEY_PREFIX + "team", JSON.stringify(teamMembers));
      localStorage.setItem(STORAGE_KEY_PREFIX + "language", language);
    } catch {
      // ignore
    }
  }, [isClient, venues, activeVenueId, categories, menuItems, plaques, members, feedbackList, teamMembers, language]);

  const activeVenue = venues.find((v) => v.id === activeVenueId) || venues[0];
  const activeVenueCategories = categories.filter((c) => c.venueId === activeVenueId);
  const activeVenueMenuItems = menuItems.filter((i) => i.venueId === activeVenueId);
  const activeVenuePlaques = plaques.filter((p) => p.venueId === activeVenueId);
  const activeVenueMembers = members.filter((m) => m.venueId === activeVenueId);
  const activeVenueFeedback = feedbackList.filter((f) => f.venueId === activeVenueId);

  // Venue actions
  const updateVenue = (id: string, updates: Partial<Venue>) => {
    setVenues((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
  };

  const addVenue = (newVenue: Venue) => {
    setVenues((prev) => [...prev, newVenue]);
    setActiveVenueId(newVenue.id);
  };

  // Category actions
  const addCategory = (cat: Omit<MenuCategory, "id">) => {
    const newCat: MenuCategory = {
      ...cat,
      id: `cat-${Date.now()}`,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  const updateCategory = (id: string, updates: Partial<MenuCategory>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const reorderCategories = (newOrder: MenuCategory[]) => {
    setCategories((prev) => {
      const otherCats = prev.filter((c) => c.venueId !== activeVenueId);
      return [...otherCats, ...newOrder];
    });
  };

  // Menu item actions
  const addMenuItem = (item: Omit<MenuItem, "id" | "viewsCount">) => {
    const newItem: MenuItem = {
      ...item,
      id: `item-${Date.now()}`,
      viewsCount: 0,
    };
    setMenuItems((prev) => [newItem, ...prev]);
  };

  const updateMenuItem = (id: string, updates: Partial<MenuItem>) => {
    setMenuItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));
  };

  const deleteMenuItem = (id: string) => {
    setMenuItems((prev) => prev.filter((i) => i.id !== id));
  };

  const duplicateMenuItem = (id: string) => {
    const item = menuItems.find((i) => i.id === id);
    if (!item) return;
    const duplicated: MenuItem = {
      ...item,
      id: `item-${Date.now()}`,
      name: `${item.name} (Copy)`,
      viewsCount: 0,
    };
    setMenuItems((prev) => [duplicated, ...prev]);
  };

  // Plaque actions
  const addPlaque = (plaque: Omit<Plaque, "id" | "totalScans" | "nfcTaps" | "qrScans" | "lastScannedAt">) => {
    const newPlaque: Plaque = {
      ...plaque,
      id: `plq-${Date.now()}`,
      totalScans: 0,
      nfcTaps: 0,
      qrScans: 0,
      lastScannedAt: new Date().toISOString(),
    };
    setPlaques((prev) => [newPlaque, ...prev]);
  };

  const updatePlaque = (id: string, updates: Partial<Plaque>) => {
    setPlaques((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const deletePlaque = (id: string) => {
    setPlaques((prev) => prev.filter((p) => p.id !== id));
  };

  // Member actions
  const addMember = ({
    name,
    email,
    phone,
    venueId = activeVenueId,
  }: {
    name: string;
    email: string;
    phone?: string;
    venueId?: string;
  }): GuestMember => {
    const targetVenue = venues.find((v) => v.id === venueId) || activeVenue;
    const newMember: GuestMember = {
      id: `mem-${Date.now()}`,
      venueId,
      name,
      email,
      phone,
      registeredAt: new Date().toISOString(),
      currentStamps: 1, // First stamp free on signup
      targetStamps: targetVenue.loyaltyProgram.targetStamps || 9,
      rewardsRedeemed: 0,
      lastVisitAt: new Date().toISOString(),
      status: "Active",
      appleWalletAdded: false,
    };
    setMembers((prev) => [newMember, ...prev]);
    return newMember;
  };

  const updateMember = (id: string, updates: Partial<GuestMember>) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  };

  const addStampToMember = (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextStamps = m.currentStamps + 1;
        if (nextStamps >= m.targetStamps) {
          return {
            ...m,
            currentStamps: 0,
            rewardsRedeemed: m.rewardsRedeemed + 1,
            lastVisitAt: new Date().toISOString(),
          };
        }
        return {
          ...m,
          currentStamps: nextStamps,
          lastVisitAt: new Date().toISOString(),
        };
      })
    );
  };

  // Feedback actions
  const addFeedback = ({
    message,
    hasPhoto = false,
    photoUrl,
    venueId = activeVenueId,
  }: {
    message: string;
    hasPhoto?: boolean;
    photoUrl?: string;
    venueId?: string;
  }) => {
    const delayHours = Math.floor(Math.random() * 4) + 2; // Random 2 to 5 hours
    const now = new Date();
    const scheduledTime = new Date(now.getTime() + delayHours * 60 * 60 * 1000);

    const newFb: FeedbackItem = {
      id: `fb-${Math.floor(1000 + Math.random() * 9000)}`,
      venueId,
      message,
      hasPhoto,
      photoUrl,
      submittedAt: now.toISOString(),
      scheduledDeliveryTime: scheduledTime.toISOString(),
      status: "Scheduled",
      delayHours,
      sentiment: "positive",
    };
    setFeedbackList((prev) => [newFb, ...prev]);
  };

  // Team actions
  const addTeamMember = (member: Omit<TeamMember, "id" | "lastActive">) => {
    const newTeam: TeamMember = {
      ...member,
      id: `team-${Date.now()}`,
      lastActive: "Just added",
    };
    setTeamMembers((prev) => [...prev, newTeam]);
  };

  const updateTeamMember = (id: string, updates: Partial<TeamMember>) => {
    setTeamMembers((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const deleteTeamMember = (id: string) => {
    setTeamMembers((prev) => prev.filter((t) => t.id !== id));
  };

  const resetToDefaults = () => {
    setVenues(INITIAL_VENUES);
    setActiveVenueId("venue-1");
    setCategories(INITIAL_CATEGORIES);
    setMenuItems(INITIAL_MENU_ITEMS);
    setPlaques(INITIAL_PLAQUES);
    setMembers(INITIAL_MEMBERS);
    setFeedbackList(INITIAL_FEEDBACK);
    setTeamMembers(INITIAL_TEAM);
    setAnalyticsPeriod("today");
    if (typeof window !== "undefined") {
      localStorage.clear();
    }
  };

  const analyticsData = INITIAL_ANALYTICS[analyticsPeriod];

  const t = (key: keyof typeof TRANSLATIONS.en) => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || (key as string);
  };

  return (
    <HospitaliaContext.Provider
      value={{
        venues,
        activeVenueId,
        activeVenue,
        setActiveVenueId,
        updateVenue,
        addVenue,

        categories,
        activeVenueCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        reorderCategories,

        menuItems,
        activeVenueMenuItems,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        duplicateMenuItem,

        plaques,
        activeVenuePlaques,
        addPlaque,
        updatePlaque,
        deletePlaque,

        members,
        activeVenueMembers,
        addMember,
        updateMember,
        addStampToMember,

        feedbackList,
        activeVenueFeedback,
        addFeedback,

        teamMembers,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember,

        analyticsPeriod,
        setAnalyticsPeriod,
        analyticsData,

        language,
        setLanguage,
        t,

        resetToDefaults,
      }}
    >
      {children}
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
