// Domain types for the platform (super-admin) console. They mirror the /platform API responses.

export type SuperAdminRole = "Super Owner" | "Super Admin" | "Finance Admin" | "Support Admin";
export type SuperAdminStatus = "Active" | "Invited" | "Deactivated";

export type ClientBusinessType = "Restaurant" | "Canteen" | "Cafe" | "Hotel" | "Cloud Kitchen" | "Other";
export type IndianState = string;
export type ClientStatus = "Active" | "Suspended" | "Onboarding";
export type OnboardingStatus = "Completed" | "In Setup";
export type ClientAdminRole = "Owner" | "Admin" | "Manager" | "Staff";
export type ClientAdminStatus = "Active" | "Pending Invite" | "Deactivated";
export type VenueStatus = "Active" | "Suspended" | "Draft";

export type FeatureKey =
  | "digital_menu"
  | "qr_nfc_plaques"
  | "loyalty"
  | "feedback"
  | "google_reviews"
  | "allergen_matrix"
  | "mini_games"
  | "wallet_passes"
  | "analytics"
  | "reports"
  | "table_billing"
  | "team_roles"
  | "integrations"
  | "multi_venue";

export type BillingCycle = "Monthly" | "Annual";
export type PlanStatus = "Active" | "Draft" | "Archived";
export type SubscriptionStatus = "Trialing" | "Active" | "Past Due" | "Cancelled" | "Suspended";
export type InvoiceStatus = "Draft" | "Pending" | "Paid" | "Overdue" | "Failed" | "Refunded" | "Partially Refunded";
export type TransactionStatus = "Success" | "Failed" | "Refunded";
export type PaymentMethod = "Card" | "UPI" | "Net Banking" | "Bank Transfer" | "Cash" | "Other";

export type TicketStatus = "Open" | "In Progress" | "Resolved";
export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";
export type NotificationType = "failed_payment" | "trial_expiry" | "new_registration" | "subscription_change" | "system_alert";
export type TimeRangeFilter = "today" | "7d" | "30d" | "90d" | "custom";

export interface Client {
  id: string;
  slug: string;
  businessName: string;
  businessType: ClientBusinessType;
  businessEmail: string;
  businessPhone: string;
  billingContact: string;
  companyRegNumber: string; // GSTIN / CIN
  website: string;
  city: string;
  region: IndianState;
  country: string;
  status: ClientStatus;
  onboardingStatus: OnboardingStatus;
  notes: string;
  featureOverrides: Partial<Record<FeatureKey, boolean>>;
  createdAt: string;
  lastActivityAt: string | null;
}

export interface ClientAdmin {
  id: string;
  clientId: string;
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  role: ClientAdminRole;
  status: ClientAdminStatus;
  lastLoginAt: string | null;
}

export interface VenueRecord {
  id: string;
  clientId: string;
  name: string;
  slug: string;
  venueType: string;
  address: string;
  city: string;
  postcode: string; // PIN code
  phone: string;
  email: string;
  status: VenueStatus;
  createdAt: string;
  plaqueCount: number;
  qrScans: number;
  nfcTaps: number;
  guestSessions: number;
  menuViews: number;
  loyaltySignups: number;
  feedbackCount: number;
}

export interface FeatureFlag {
  key: FeatureKey;
  name: string;
  description: string;
  category: string;
  globalEnabled: boolean;
  allowClientOverride: boolean;
}

export interface SubscriptionPlan {
  id: string;
  internalId: string;
  name: string;
  description: string;
  highlightBadge: string;
  monthlyPriceINR: number;
  annualPriceINR: number;
  trialDays: number;
  maxVenues: number;
  maxAdmins: number;
  includedFeatures: FeatureKey[];
  status: PlanStatus;
}

export interface SubscriptionTimelineEvent {
  id: string;
  date: string;
  event: string;
  detail: string;
}

export interface SubscriptionRecord {
  id: string;
  clientId: string;
  planId: string;
  planNameSnapshot: string;
  termsSnapshot: { maxVenues: number; maxAdmins: number; includedFeatures: FeatureKey[] };
  billingCycle: BillingCycle;
  status: SubscriptionStatus;
  startDate: string;
  trialEndsAt: string | null;
  nextBillingDate: string;
  discountPercent: number;
  customPriceINR: number | null;
  effectiveMonthlyINR: number;
  effectiveAnnualINR: number;
  timeline: SubscriptionTimelineEvent[];
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPriceINR: number;
  totalINR: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  clientId: string;
  subscriptionId: string | null;
  issueDate: string;
  dueDate: string;
  billingPeriod: string;
  lineItems: InvoiceLineItem[];
  subtotalINR: number;
  gstRate: number; // fraction, e.g. 0.18
  gstINR: number;
  totalINR: number;
  status: InvoiceStatus;
}

export interface TransactionRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  clientId: string;
  amountINR: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  category: string;
  event: string;
  details: string;
  clientId: string | null;
  clientName: string | null;
  entityType: string;
  entityId: string;
  ipAddress: string;
}

export interface TicketMessage {
  id: string;
  senderName: string;
  senderType: "Client" | "Agent" | "System";
  body: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  clientId: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedAgentId: string | null;
  createdAt: string;
  messages: TicketMessage[];
}

export interface PlatformNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: SuperAdminRole;
  status: SuperAdminStatus;
  avatarInitials: string;
  twoFactorEnabled: boolean;
  lastActiveAt: string | null;
}

export interface RolePermissionConfig {
  role: SuperAdminRole;
  description: string;
  isImmutableOwner: boolean;
  permissions: string[];
}

export interface PlatformSettings {
  legalEntity: string;
  defaultGstRate: number; // percent, e.g. 18
  gstin: string;
  applyGstAutomatically: boolean;
  invoicePrefix: string;
  defaultTrialDays: number;
  paymentTermsDays: number;
  supportEmail: string;
  deletedClientRetentionDays: number;
  auditRetentionDays: number;
  sessionTimeoutMinutes: number;
  enforceTwoFactor: boolean;
  ipAllowlistEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceBannerMessage: string;
}

export interface PlatformIntegration {
  id: string;
  name: string;
  category: string;
  description: string;
  environment: string;
  status: string;
  lastSyncedAt: string | null;
  webhookEndpoint: string;
}

export interface OnboardingBusinessDraft {
  businessName: string;
  businessType: ClientBusinessType;
  businessEmail: string;
  businessPhone: string;
  billingContact: string;
  companyRegNumber: string;
  website: string;
  currency: string;
  country: string;
  city: string;
  region: IndianState;
}

export interface OnboardingAdminDraft {
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  authMode: "invite" | "hospitalia";
  loginEmail: string;
}

export interface OnboardingVenueDraft {
  name: string;
  slug: string;
  venueType: string;
  address: string;
  city: string;
  postcode: string;
  phone: string;
  email: string;
  googleBusinessUrl: string;
  logoUrl: string;
  heroImageUrl: string;
}

export interface OnboardingSubscriptionDraft {
  planId: string;
  billingCycle: BillingCycle;
  startDate: string;
  trialDays: number;
  discountPercent: number;
  customPriceINR: number | null;
}

export interface OnboardingDraft {
  id: string;
  savedAt: string;
  step: number;
  business: OnboardingBusinessDraft;
  admin: OnboardingAdminDraft;
  venues: OnboardingVenueDraft[];
  subscription: OnboardingSubscriptionDraft;
  features: Partial<Record<FeatureKey, boolean>>;
}

export interface PlatformDb {
  clients: Client[];
  clientAdmins: ClientAdmin[];
  venues: VenueRecord[];
  plans: SubscriptionPlan[];
  features: FeatureFlag[];
  subscriptions: SubscriptionRecord[];
  invoices: InvoiceRecord[];
  transactions: TransactionRecord[];
  auditLogs: AuditLogEntry[];
  tickets: SupportTicket[];
  notifications: PlatformNotification[];
  superAdminUsers: SuperAdminUser[];
  rolePermissions: RolePermissionConfig[];
  settings: PlatformSettings;
  integrations: PlatformIntegration[];
  onboardingDrafts: OnboardingDraft[];
}
