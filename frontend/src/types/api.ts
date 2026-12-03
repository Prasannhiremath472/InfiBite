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
  email?: string;
  phone?: string;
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

// ---- Orders & staff calls (admin) ----
export interface AdminOrder extends Omit<GuestOrder, "accessToken"> {
  id: string;
  venueId: string;
  updatedAt: string;
}

export type StaffCallReason = "general" | "water" | "bill" | "cutlery" | "clean";
export type StaffCallStatus = "open" | "acknowledged" | "resolved";

export interface StaffCall {
  id: string;
  venueId: string;
  tableNumber: string;
  reason: StaffCallReason;
  note: string;
  status: StaffCallStatus;
  createdAt: string;
  resolvedAt?: string;
}

// ---- Table billing ----
export type BillStatus = "pending" | "paid" | "void";
export type PaymentMethod = "cash" | "upi" | "card" | "other";

export interface BillItem {
  name: string;
  nameMr?: string;
  unitPrice: number;
  gstRate: number;
  quantity: number;
  lineTotal: number;
}

export interface Bill {
  id: string;
  venueId: string;
  billNumber: string;
  tableNumber: string;
  status: BillStatus;
  subtotal: number; // GST-inclusive
  discount: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  roundOff: number;
  total: number; // payable, rounded to the rupee
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  notes: string;
  createdAt: string;
  paidAt?: string;
  voidedAt?: string;
  items: BillItem[];
  orders: { id: string; orderId: string }[];
}

/** One table on the staff "open tables" board. */
export interface TableSummary {
  tableNumber: string;
  orders: AdminOrder[];
  itemCount: number;
  subtotal: number;
  notServed: number;
  oldestAt: string | null;
  pendingBill: Bill | null;
}

/** What a guest sees for their table in the customer app. */
export interface TableSession {
  tableNumber: string;
  orders: {
    orderId: string;
    status: OrderStatus;
    placedAt: string;
    totalAmount: number;
    items: { name: string; nameMr?: string; quantity: number; unitPrice: number }[];
  }[];
  runningTotal: number;
  bill: {
    billNumber: string;
    status: BillStatus;
    subtotal: number;
    discount: number;
    taxableValue: number;
    cgst: number;
    sgst: number;
    roundOff: number;
    total: number;
  } | null;
  justPaid: { billNumber: string; total: number; paidAt: string } | null;
}
