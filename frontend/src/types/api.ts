import type { Venue, MenuCategory, MenuItem } from "@/types";

export type Role = "Owner" | "Admin" | "Manager" | "Staff";

export interface AuthUser {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  avatar: string;
  assignedVenues: string[];
  preferences: {
    emailNotifications?: boolean;
    delayedFeedbackPush?: boolean;
    weeklyDigest?: boolean;
    language?: "en" | "mr";
  };
  lastActiveAt: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HourlyPoint {
  time: string;
  scans: number;
  visitors: number;
}

export interface DailyPoint {
  date: string;
  day: string;
  qr: number;
  nfc: number;
  total: number;
}

export interface AnalyticsData {
  totalScans: number;
  scansDelta: number;
  uniqueVisitors: number;
  visitorsDelta: number;
  menuViews: number;
  menuViewsDelta: number;
  loyaltySignups: number;
  loyaltyDelta: number;
  feedbackReceived: number;
  feedbackDelta: number;
  reviewClicks: number;
  reviewClicksDelta: number;
  qrVsNfc: { qr: number; nfc: number };
}

export type IntegrationMap = Record<string, boolean>;

export type OrderStatus = "received" | "preparing" | "ready" | "served" | "cancelled";

export interface GuestOrder {
  orderId: string;
  tableNumber: string;
  status: OrderStatus;
  cookingNote: string;
  totalAmount: number;
  estimatedMinutes: number;
  placedAt: string;
  items: { itemId?: string; name: string; nameMr?: string; unitPrice: number; quantity: number }[];
  /** Secret returned once when the order is placed; needed to look the order up again. */
  accessToken?: string;
}

export interface PublicMenu {
  venue: Venue;
  categories: MenuCategory[];
  items: MenuItem[];
}

export interface GuestEnrollment {
  id: string;
  name: string;
  email: string;
  currentStamps: number;
  targetStamps: number;
  welcomeMessage?: string;
  welcomeMessageMr?: string;
}

export const EMPTY_ANALYTICS: AnalyticsData = {
  totalScans: 0,
  scansDelta: 0,
  uniqueVisitors: 0,
  visitorsDelta: 0,
  menuViews: 0,
  menuViewsDelta: 0,
  loyaltySignups: 0,
  loyaltyDelta: 0,
  feedbackReceived: 0,
  feedbackDelta: 0,
  reviewClicks: 0,
  reviewClicksDelta: 0,
  qrVsNfc: { qr: 0, nfc: 0 },
};
