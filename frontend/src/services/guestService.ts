import { get, post } from "./apiClient";
import type { GuestEnrollment, GuestOrder, PublicMenu, TableSession } from "@/types/api";

/** Unauthenticated endpoints for the customer table app. The venue is addressed by its public slug. */
const base = (slug: string) => `/public/venues/${encodeURIComponent(slug)}`;

/** A random id kept in sessionStorage so the dashboard can count unique visitors without personal data. */
function visitorId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    let id = window.sessionStorage.getItem("hospitalia_visitor");
    if (!id) {
      id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^A-Za-z0-9_-]/g, "");
      window.sessionStorage.setItem("hospitalia_visitor", id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export const getMenu = (slug: string) => get<PublicMenu>(`${base(slug)}/menu`, { auth: false }).then((r) => r.data);

/** Analytics beacons are best-effort: failures must never disturb the guest. */
const beacon = (slug: string, body: Record<string, unknown>) =>
  post(`${base(slug)}/events`, { ...body, visitorId: visitorId() }, { auth: false }).catch(() => undefined);

export const trackScan = (slug: string, plaqueCode?: string, source: "qr" | "nfc" = "qr") =>
  beacon(slug, { type: "scan", source, plaqueCode });
export const trackMenuView = (slug: string, itemId: string) => beacon(slug, { type: "menu_view", itemId });
export const trackReviewClick = (slug: string) => beacon(slug, { type: "review_click" });

export const enrollMember = (slug: string, input: { name: string; phone: string; email?: string }) =>
  post<GuestEnrollment>(`${base(slug)}/members`, input, { auth: false }).then((r) => r.data);

export const submitFeedback = (slug: string, message: string) =>
  post<{ id: string; delayHours: number }>(`${base(slug)}/feedback`, { message }, { auth: false }).then((r) => r.data);

export const placeOrder = (
  slug: string,
  input: { tableNumber: string; cookingNote: string; items: { itemId: string; quantity: number }[] }
) => post<GuestOrder>(`${base(slug)}/orders`, input, { auth: false }).then((r) => r.data);

export const getOrder = (slug: string, orderNumber: string, token: string) =>
  get<GuestOrder>(`${base(slug)}/orders/${encodeURIComponent(orderNumber)}`, { auth: false, query: { token } }).then((r) => r.data);

export const callStaff = (slug: string, input: { tableNumber: string; reason: string; note?: string }) =>
  post<{ id: string; status: string }>(`${base(slug)}/staff-calls`, input, { auth: false }).then((r) => r.data);

/** The table's running orders and bill status; empty once the bill has been paid. */
export const getTableSession = (slug: string, tableNumber: string) =>
  get<TableSession>(`${base(slug)}/tables/${encodeURIComponent(tableNumber)}/session`, { auth: false }).then((r) => r.data);
