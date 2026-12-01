import type { FeedbackItem, GuestMember, MenuCategory, MenuItem, Plaque, TeamMember, Venue } from "@/types";
import type { AdminOrder, AnalyticsData, Bill, BillStatus, PaymentMethod, TableSummary, DailyPoint, HourlyPoint, IntegrationMap, OrderStatus, Pagination, StaffCall, StaffCallStatus } from "@/types/api";
import { del, download, get, getAllPages, patch, post, put } from "./apiClient";

const v = (venueId: string) => `/venues/${venueId}`;
const data = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data);

/** Remove keys the API does not accept (ids, counters, derived fields) so PATCH bodies pass strict validation. */
function pick<T extends object>(source: T, allowed: string[]): Partial<T> {
  return Object.fromEntries(
    Object.entries(source).filter(([key, value]) => allowed.includes(key) && value !== undefined)
  ) as Partial<T>;
}

// ---- venues ----
const VENUE_FIELDS = [
  "name", "nameMr", "tagline", "taglineMr", "venueType", "city", "location", "locationMr", "postcode", "phone",
  "phoneNumbers", "email", "currency", "timezone", "heroImage", "logo", "status", "rating", "reviewCount",
  "googleReviewUrl", "timings", "wifi", "socialLinks", "loyaltyProgram", "gamesConfig",
];
export const listVenues = () => data(get<Venue[]>("/venues"));
export const createVenue = (venue: Partial<Venue>) =>
  data(post<Venue>("/venues", pick(venue, VENUE_FIELDS.filter((f) => f !== "rating" && f !== "reviewCount"))));
export const updateVenue = (id: string, changes: Partial<Venue>) => data(patch<Venue>(v(id), pick(changes, VENUE_FIELDS)));

// ---- menu ----
const CATEGORY_FIELDS = ["name", "nameMr", "slug", "group", "subCategories", "subCategoriesMr", "description", "descriptionMr", "isActive"];
const ITEM_FIELDS = [
  "categoryId", "name", "nameMr", "description", "descriptionMr", "subCategory", "subCategoryMr", "price", "vatRate",
  "image", "dietaryTags", "allergens", "mayContainAllergens", "spiceLevel", "portionSize", "isAvailable",
];
export const listCategories = (venueId: string) => data(get<MenuCategory[]>(`${v(venueId)}/categories`));
export const createCategory = (venueId: string, c: Partial<MenuCategory>) =>
  data(post<MenuCategory>(`${v(venueId)}/categories`, pick(c, CATEGORY_FIELDS)));
export const updateCategory = (venueId: string, id: string, c: Partial<MenuCategory>) =>
  data(patch<MenuCategory>(`${v(venueId)}/categories/${id}`, pick(c, CATEGORY_FIELDS)));
export const deleteCategory = (venueId: string, id: string) => del(`${v(venueId)}/categories/${id}`);
export const reorderCategories = (venueId: string, categoryIds: string[]) =>
  data(put<MenuCategory[]>(`${v(venueId)}/categories/order`, { categoryIds }));

export const listMenuItems = (venueId: string) => getAllPages<MenuItem>(`${v(venueId)}/menu-items`, 200, { sortBy: "created", sortOrder: "desc" });
export const createMenuItem = (venueId: string, i: Partial<MenuItem>) =>
  data(post<MenuItem>(`${v(venueId)}/menu-items`, pick(i, ITEM_FIELDS)));
export const updateMenuItem = (venueId: string, id: string, i: Partial<MenuItem>) =>
  data(patch<MenuItem>(`${v(venueId)}/menu-items/${id}`, pick(i, ITEM_FIELDS)));
export const deleteMenuItem = (venueId: string, id: string) => del(`${v(venueId)}/menu-items/${id}`);
export const duplicateMenuItem = (venueId: string, id: string) => data(post<MenuItem>(`${v(venueId)}/menu-items/${id}/duplicate`));

// ---- plaques ----
const PLAQUE_FIELDS = ["code", "label", "type", "style", "tableNumber", "isActive"];
export const listPlaques = (venueId: string) => data(get<Plaque[]>(`${v(venueId)}/plaques`));
export const createPlaque = (venueId: string, p: Partial<Plaque>) => data(post<Plaque>(`${v(venueId)}/plaques`, pick(p, PLAQUE_FIELDS)));
export const updatePlaque = (venueId: string, id: string, p: Partial<Plaque>) =>
  data(patch<Plaque>(`${v(venueId)}/plaques/${id}`, pick(p, PLAQUE_FIELDS)));
export const deletePlaque = (venueId: string, id: string) => del(`${v(venueId)}/plaques/${id}`);

// ---- members & feedback ----
export const listMembers = (venueId: string) => getAllPages<GuestMember>(`${v(venueId)}/members`);
export const updateMember = (venueId: string, id: string, m: Partial<GuestMember>) =>
  data(patch<GuestMember>(`${v(venueId)}/members/${id}`, pick(m, ["name", "email", "phone", "status", "appleWalletAdded"])));
export const addStamp = (venueId: string, id: string) =>
  data(post<{ member: GuestMember; rewardEarned: boolean }>(`${v(venueId)}/members/${id}/stamps`));
export const listFeedback = (venueId: string) => getAllPages<FeedbackItem>(`${v(venueId)}/feedback`);

// ---- analytics & reports ----
export const getAnalyticsSummary = (venueId: string, period: string) =>
  data(get<AnalyticsData>(`${v(venueId)}/analytics/summary`, { query: { period } }));
export const getHourly = (venueId: string) => data(get<HourlyPoint[]>(`${v(venueId)}/analytics/hourly`));
export const getDaily = (venueId: string) => data(get<DailyPoint[]>(`${v(venueId)}/analytics/daily`));
export const downloadReport = (venueId: string, report: "members" | "feedback" | "analytics" | "bills") =>
  download(`${v(venueId)}/reports/${report}`, `${report}.csv`);

// ---- integrations ----
export const getIntegrations = (venueId: string) => data(get<IntegrationMap>(`${v(venueId)}/integrations`));
export const setIntegration = (venueId: string, integration: string, connected: boolean) =>
  data(put<IntegrationMap>(`${v(venueId)}/integrations/${integration}`, { connected }));

// ---- team ----
export const listTeam = () => data(get<TeamMember[]>("/team"));
export const inviteTeamMember = (m: { name: string; email: string; role: TeamMember["role"]; assignedVenues: string[]; avatar?: string }) =>
  data(post<{ member: TeamMember; inviteUrl: string }>("/team", m));
export const updateTeamMember = (id: string, changes: Partial<Pick<TeamMember, "name" | "role" | "assignedVenues" | "avatar">> & { status?: "Active" | "Disabled" }) =>
  data(patch<TeamMember>(`/team/${id}`, changes));
export const deleteTeamMember = (id: string) => del(`/team/${id}`);

// ---- orders & staff calls ----
export const listOrders = (venueId: string, opts: { active?: boolean; limit?: number } = {}) =>
  get<AdminOrder[]>(`${v(venueId)}/orders`, { query: { active: opts.active, limit: opts.limit ?? 100 } }).then((r) => r.data);
/** Order history: server-side search, venue-local date range and paging. */
export interface OrderSearch {
  search?: string;
  from?: string; // YYYY-MM-DD
  to?: string;
  status?: OrderStatus;
  page?: number;
  limit?: number;
}
export const searchOrders = (venueId: string, q: OrderSearch) =>
  get<AdminOrder[]>(`${v(venueId)}/orders`, { query: { ...q, limit: q.limit ?? 20 } }).then((r) => ({
    items: r.data,
    pagination: r.pagination as Pagination,
  }));
export const updateOrderStatus = (venueId: string, orderId: string, status: OrderStatus) =>
  data(patch<AdminOrder>(`${v(venueId)}/orders/${orderId}`, { status }));
export const listStaffCalls = (venueId: string) =>
  get<StaffCall[]>(`${v(venueId)}/staff-calls`, { query: { open: true, limit: 100 } }).then((r) => r.data);
export const updateStaffCall = (venueId: string, callId: string, status: Exclude<StaffCallStatus, "open">) =>
  data(patch<StaffCall>(`${v(venueId)}/staff-calls/${callId}`, { status }));

// ---- table billing ----
export const listTables = (venueId: string) => data(get<TableSummary[]>(`${v(venueId)}/tables`));
export const generateBill = (venueId: string, tableNumber: string, input: { discount: number; notes: string; force: boolean }) =>
  data(post<Bill>(`${v(venueId)}/tables/${encodeURIComponent(tableNumber)}/bill`, input));
export const getBill = (venueId: string, billId: string) => data(get<Bill>(`${v(venueId)}/bills/${billId}`));
export const payBill = (venueId: string, billId: string, input: { paymentMethod: PaymentMethod; reference?: string }) =>
  data(post<Bill>(`${v(venueId)}/bills/${billId}/pay`, input));
export const voidBill = (venueId: string, billId: string, reason?: string) =>
  data(post<Bill>(`${v(venueId)}/bills/${billId}/void`, { reason }));

export interface BillSearch {
  search?: string;
  from?: string;
  to?: string;
  status?: BillStatus;
  page?: number;
  limit?: number;
}
export const searchBills = (venueId: string, q: BillSearch) =>
  get<Bill[]>(`${v(venueId)}/bills`, { query: { ...q, limit: q.limit ?? 20 } }).then((r) => ({
    items: r.data,
    pagination: r.pagination as Pagination,
  }));
