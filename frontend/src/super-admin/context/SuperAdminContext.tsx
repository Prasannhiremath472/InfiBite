"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ApiRequestError } from "@/services/apiClient";
import {
  loadPlatformDb, platformLogin, platformLogout, platformRequest, platformRestore,
} from "../services/platformClient";
import type { CompleteOnboardingInput, CompleteOnboardingResult } from "../services/superAdminService";
import type {
  BillingCycle, Client, ClientAdminRole, FeatureKey, OnboardingDraft, PaymentMethod, PlatformDb, PlatformSettings, SubscriptionPlan,
  SubscriptionStatus, SuperAdminRole, SuperAdminUser, TicketPriority, TicketStatus, VenueRecord,
} from "../types";

const EMPTY_DB: PlatformDb = {
  clients: [], clientAdmins: [], venues: [], plans: [], features: [], subscriptions: [], invoices: [], transactions: [], auditLogs: [],
  tickets: [], notifications: [], superAdminUsers: [], rolePermissions: [], integrations: [], onboardingDrafts: [],
  settings: {
    legalEntity: "Hospitalia", defaultGstRate: 18, gstin: "", applyGstAutomatically: true, invoicePrefix: "HSP", defaultTrialDays: 14, paymentTermsDays: 14,
    supportEmail: "", deletedClientRetentionDays: 30, auditRetentionDays: 365, sessionTimeoutMinutes: 60, enforceTwoFactor: false,
    ipAllowlistEnabled: false, maintenanceMode: false, maintenanceBannerMessage: "",
  },
};

const withDefaults = (d: PlatformDb): PlatformDb => ({ ...d, settings: { ...EMPTY_DB.settings, ...d.settings } });

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info" | "warning";
}

type Ok = { ok: boolean; error?: string };

export interface FeatureResolution {
  enabled: boolean;
  source: "global_disabled" | "override_on" | "override_off" | "plan" | "not_in_plan";
  label: string;
  globalEnabled: boolean;
  canOverride: boolean;
}

interface InviteResult {
  inviteUrl: string;
}

export interface InviteLink {
  title: string;
  description: string;
  url: string;
}

export interface SuperAdminContextValue {
  db: PlatformDb;
  hydrated: boolean;
  isAuthenticated: boolean;
  currentUser: SuperAdminUser | null;
  can: (permission: string) => boolean;
  signIn: (email: string, password: string) => Promise<Ok>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;

  toasts: Toast[];
  inviteLink: InviteLink | null;
  clearInviteLink: () => void;
  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;

  // clients
  updateClient: (id: string, patch: Partial<Client>) => Promise<void>;
  suspendClient: (id: string, reason?: string) => Promise<void>;
  reactivateClient: (id: string) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  setClientFeatureOverride: (clientId: string, key: FeatureKey, enabled: boolean | null | undefined) => Promise<void>;
  resolveFeatureForClient: (clientId: string, key: FeatureKey) => FeatureResolution;
  inviteClientAdmin: (input: { clientId: string; fullName: string; email: string; phone?: string; designation?: string; role: ClientAdminRole }) => Promise<InviteResult | undefined>;
  updateClientAdminRole: (id: string, role: ClientAdminRole) => Promise<void>;
  toggleClientAdminStatus: (id: string) => Promise<void>;
  resetClientAdminAccess: (id: string) => Promise<InviteResult | undefined>;

  // venues
  createVenue: (input: { clientId: string; name: string; slug?: string; venueType?: string; address?: string; city: string; postcode?: string; phone?: string; email?: string; status?: "Active" | "Draft" }) => Promise<VenueRecord | undefined>;
  updateVenue: (id: string, patch: Partial<VenueRecord>) => Promise<void>;
  toggleVenueStatus: (id: string) => Promise<void>;

  // plans & features
  createPlan: (input: Omit<SubscriptionPlan, "id" | "internalId" | "highlightBadge"> & { internalId?: string; highlightBadge?: string }) => Promise<SubscriptionPlan | undefined>;
  updatePlan: (id: string, patch: Partial<SubscriptionPlan>) => Promise<void>;
  duplicatePlan: (id: string) => Promise<void>;
  togglePlanStatus: (id: string) => Promise<void>;
  togglePlanEntitlement: (key: FeatureKey, planId: string) => Promise<void>;
  toggleGlobalFeature: (key: FeatureKey) => Promise<void>;
  toggleFeatureOverrideAllowed: (key: FeatureKey) => Promise<void>;

  // subscriptions
  updateSubscriptionStatus: (id: string, status: SubscriptionStatus) => Promise<void>;
  changeSubscriptionPlan: (input: { subscriptionId: string; targetPlanId: string; targetCycle: BillingCycle; discountPercent?: number; customPriceINR?: number | null }) => Promise<void>;
  applySubscriptionDiscount: (id: string, discountPercent: number, note?: string) => Promise<void>;
  extendSubscriptionTrial: (id: string, days: number) => Promise<void>;

  // invoices
  createManualInvoice: (input: { clientId: string; description: string; subtotalINR: number; dueDays?: number }) => Promise<void>;
  markInvoicePaid: (id: string, paymentMethod?: PaymentMethod) => Promise<void>;
  sendInvoiceReminder: (id: string) => Promise<void>;
  recordRefund: (invoiceId: string, amountINR: number, reason?: string) => Promise<void>;

  // support & notifications
  replyToTicket: (id: string, body: string) => Promise<void>;
  updateTicketMeta: (id: string, patch: { status?: TicketStatus; priority?: TicketPriority; assignedAgentId?: string | null }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // team, roles, settings, integrations
  addSuperAdminUser: (input: { name: string; email: string; role: SuperAdminRole; twoFactorEnabled?: boolean }) => Promise<InviteResult | undefined>;
  updateSuperAdminUser: (id: string, patch: Partial<Pick<SuperAdminUser, "name" | "role" | "status" | "twoFactorEnabled">>) => Promise<void>;
  toggleRolePermission: (role: SuperAdminRole, permission: string) => Promise<void>;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  toggleIntegrationStatus: (id: string) => Promise<void>;

  // onboarding
  saveOnboardingDraft: (draft: OnboardingDraft) => Promise<void>;
  deleteOnboardingDraft: (id: string) => Promise<void>;
  submitOnboarding: (input: CompleteOnboardingInput) => Promise<CompleteOnboardingResult | undefined>;
}

const Ctx = createContext<SuperAdminContextValue | null>(null);

export function messageOf(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const d = err.details?.[0];
    return d ? `${err.message}: ${d.field} — ${d.message}` : err.message;
  }
  return "Something went wrong. Please try again.";
}

export const SuperAdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<PlatformDb>(EMPTY_DB);
  const [currentUser, setCurrentUser] = useState<SuperAdminUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [inviteLink, setInviteLink] = useState<InviteLink | null>(null);
  const clearInviteLink = useCallback(() => setInviteLink(null), []);
  const dbRef = useRef(db);
  dbRef.current = db;

  const dismissToast = useCallback((id: string) => setToasts((p) => p.filter((t) => t.id !== id)), []);
  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((p) => [...p, { ...t, id }]);
    setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 5000);
  }, []);

  const refresh = useCallback(async () => {
    setDb(withDefaults(await loadPlatformDb()));
  }, []);

  // Restore a session from the refresh cookie on page load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const user = await platformRestore();
        if (user && !cancelled) {
          setCurrentUser(user);
          setDb(withDefaults(await loadPlatformDb()));
        }
      } catch {
        /* show the login screen */
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<Ok> => {
    try {
      const user = await platformLogin(email.trim(), password);
      setCurrentUser(user);
      setDb(withDefaults(await loadPlatformDb()));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof ApiRequestError && err.status === 401 ? "Incorrect email or password." : messageOf(err) };
    }
  }, []);

  const signOut = useCallback(async () => {
    await platformLogout().catch(() => undefined);
    setCurrentUser(null);
    setDb(EMPTY_DB);
  }, []);

  const can = useCallback(
    (permission: string) => {
      if (!currentUser) return false;
      return dbRef.current.rolePermissions.find((r) => r.role === currentUser.role)?.permissions.includes(permission) ?? false;
    },
    [currentUser]
  );

  /** Run a mutation, reload the console state, and report failures as a toast. */
  const act = useCallback(
    async <T,>(fn: () => Promise<T>, success?: { title: string; description?: string }): Promise<T | undefined> => {
      try {
        const result = await fn();
        await refresh();
        if (success) pushToast({ ...success, variant: "success" });
        return result;
      } catch (err) {
        pushToast({ title: "Action failed", description: messageOf(err), variant: "error" });
        return undefined;
      }
    },
    [pushToast, refresh]
  );

  const req = platformRequest;
  const find = <K extends keyof PlatformDb>(k: K) => dbRef.current[k] as PlatformDb[K];

  const value: SuperAdminContextValue = useMemo(
    () => ({
      db, hydrated, isAuthenticated: Boolean(currentUser), currentUser, can, signIn, signOut, refresh,
      toasts, inviteLink, clearInviteLink, pushToast, dismissToast,

      updateClient: (id, patch) => {
        const body: Record<string, unknown> = {};
        for (const k of ["businessName", "businessType", "businessEmail", "businessPhone", "billingContact", "companyRegNumber", "website", "city", "region", "notes"] as const) {
          if (patch[k] !== undefined) body[k] = patch[k];
        }
        return act(() => req("PATCH", `/clients/${id}`, { body }), { title: "Client updated" }).then(() => undefined);
      },
      suspendClient: (id, reason) => act(() => req("POST", `/clients/${id}/suspend`, { body: { reason } }), { title: "Client suspended", description: "Their staff are signed out and their venues are offline." }).then(() => undefined),
      reactivateClient: (id) => act(() => req("POST", `/clients/${id}/reactivate`), { title: "Client reactivated" }).then(() => undefined),
      deleteClient: async (id) => {
        const client = find("clients").find((c) => c.id === id);
        if (!client) return;
        await act(() => req("DELETE", `/clients/${id}`, { query: { confirm: client.businessName } }), { title: "Client deleted" });
      },
      setClientFeatureOverride: (clientId, key, enabled) => act(() => req("PUT", `/clients/${clientId}/feature-overrides/${key}`, { body: { enabled: enabled ?? null } })).then(() => undefined),
      resolveFeatureForClient: (clientId, key): FeatureResolution => {
        const d = dbRef.current;
        const flag = d.features.find((f) => f.key === key);
        if (!flag) return { enabled: false, source: "global_disabled", label: "Unknown feature", globalEnabled: false, canOverride: false };
        if (!flag.globalEnabled) return { enabled: false, source: "global_disabled", label: "Disabled platform-wide", globalEnabled: false, canOverride: false };
        const override = d.clients.find((c) => c.id === clientId)?.featureOverrides[key];
        if (override !== undefined && flag.allowClientOverride) {
          return { enabled: override, source: override ? "override_on" : "override_off", label: override ? "Enabled by override" : "Disabled by override", globalEnabled: true, canOverride: true };
        }
        const sub = d.subscriptions.find((x) => x.clientId === clientId);
        const plan = d.plans.find((p) => p.id === sub?.planId);
        const inPlan = (plan?.includedFeatures ?? sub?.termsSnapshot.includedFeatures ?? []).includes(key);
        return { enabled: inPlan, source: inPlan ? "plan" : "not_in_plan", label: inPlan ? "Included in plan" : "Not in plan", globalEnabled: true, canOverride: flag.allowClientOverride };
      },
      inviteClientAdmin: async ({ clientId, ...body }) => {
        const r = await act(() => req<InviteResult>("POST", `/clients/${clientId}/admins`, { body }), { title: "Invitation created" });
        if (r) setInviteLink({ title: "Invitation link", description: `Send this one-time link to ${body.fullName}. They use it to set a password and sign in to Hospitalia.`, url: r.inviteUrl });
        return r;
      },
      updateClientAdminRole: (id, role) => act(() => req("PATCH", `/admins/${id}`, { body: { role } }), { title: "Role updated" }).then(() => undefined),
      toggleClientAdminStatus: async (id) => {
        const admin = find("clientAdmins").find((a) => a.id === id);
        if (!admin) return;
        await act(() => req("PATCH", `/admins/${id}`, { body: { status: admin.status === "Active" ? "Deactivated" : "Active" } }), { title: "Administrator updated" });
      },
      resetClientAdminAccess: async (id) => {
        const r = await act(() => req<InviteResult>("POST", `/admins/${id}/reset-access`), { title: "Access reset", description: "Their current sessions were signed out." });
        if (r) setInviteLink({ title: "Password reset link", description: "Send this one-time link to the administrator so they can choose a new password.", url: r.inviteUrl });
        return r;
      },

      createVenue: ({ clientId, ...body }) => act(() => req<VenueRecord>("POST", `/clients/${clientId}/venues`, { body }), { title: "Venue created" }),
      updateVenue: (id, patch) => act(() => req("PATCH", `/venues/${id}`, { body: patch }), { title: "Venue updated" }).then(() => undefined),
      toggleVenueStatus: async (id) => {
        const v = find("venues").find((x) => x.id === id);
        if (!v) return;
        await act(() => req("PATCH", `/venues/${id}`, { body: { status: v.status === "Active" ? "Suspended" : "Active" } }), { title: v.status === "Active" ? "Venue suspended" : "Venue activated" });
      },

      createPlan: (input) => act(() => req<SubscriptionPlan>("POST", "/plans", { body: input }), { title: "Plan created" }),
      updatePlan: (id, patch) => {
        const { id: _id, internalId: _internalId, ...body } = patch;
        return act(() => req("PATCH", `/plans/${id}`, { body }), { title: "Plan updated" }).then(() => undefined);
      },
      duplicatePlan: (id) => act(() => req("POST", `/plans/${id}/duplicate`), { title: "Plan duplicated" }).then(() => undefined),
      togglePlanStatus: async (id) => {
        const p = find("plans").find((x) => x.id === id);
        if (!p) return;
        await act(() => req("PATCH", `/plans/${id}`, { body: { status: p.status === "Active" ? "Archived" : "Active" } }), { title: "Plan status changed" });
      },
      togglePlanEntitlement: async (key, planId) => {
        const p = find("plans").find((x) => x.id === planId);
        if (!p) return;
        await act(() => req("PUT", `/plans/${planId}/features/${key}`, { body: { included: !p.includedFeatures.includes(key) } }));
      },
      toggleGlobalFeature: async (key) => {
        const f = find("features").find((x) => x.key === key);
        if (!f) return;
        await act(() => req("PATCH", `/features/${key}`, { body: { globalEnabled: !f.globalEnabled } }), { title: `${f.name} ${f.globalEnabled ? "disabled" : "enabled"} globally` });
      },
      toggleFeatureOverrideAllowed: async (key) => {
        const f = find("features").find((x) => x.key === key);
        if (!f) return;
        await act(() => req("PATCH", `/features/${key}`, { body: { allowClientOverride: !f.allowClientOverride } }));
      },

      updateSubscriptionStatus: (id, status) => act(() => req("PATCH", `/subscriptions/${id}/status`, { body: { status } }), { title: "Subscription updated" }).then(() => undefined),
      changeSubscriptionPlan: ({ subscriptionId, targetPlanId, targetCycle, discountPercent, customPriceINR }) =>
        act(() => req("POST", `/subscriptions/${subscriptionId}/change-plan`, {
          body: { planId: targetPlanId, billingCycle: targetCycle, ...(discountPercent !== undefined ? { discountPercent } : {}), ...(customPriceINR !== undefined ? { customPriceINR } : {}) },
        }), { title: "Subscription updated" }).then(() => undefined),
      applySubscriptionDiscount: (id, discountPercent) => act(() => req("POST", `/subscriptions/${id}/discount`, { body: { discountPercent } }), { title: "Discount applied" }).then(() => undefined),
      extendSubscriptionTrial: (id, days) => act(() => req("POST", `/subscriptions/${id}/extend-trial`, { body: { days } }), { title: "Trial extended" }).then(() => undefined),

      createManualInvoice: (input) => act(() => req("POST", "/invoices", { body: input }), { title: "Invoice created" }).then(() => undefined),
      markInvoicePaid: (id, paymentMethod) => act(() => req("POST", `/invoices/${id}/pay`, { body: { paymentMethod } }), { title: "Invoice marked paid" }).then(() => undefined),
      sendInvoiceReminder: async (id) => {
        const r = await act(() => req<{ delivered: boolean; to: string }>("POST", `/invoices/${id}/reminder`));
        if (r) pushToast({ title: "Reminder logged", description: `No email service is connected yet, so nothing was sent to ${r.to}. Follow up manually.`, variant: "info" });
      },
      recordRefund: (invoiceId, amountINR, reason) => act(() => req("POST", `/invoices/${invoiceId}/refund`, { body: { amountINR, reason } }), { title: "Refund recorded" }).then(() => undefined),

      replyToTicket: (id, body) => act(() => req("POST", `/tickets/${id}/reply`, { body: { body } }), { title: "Reply sent" }).then(() => undefined),
      updateTicketMeta: (id, patch) => act(() => req("PATCH", `/tickets/${id}`, { body: patch })).then(() => undefined),
      markNotificationRead: (id) => act(() => req("POST", `/notifications/${id}/read`)).then(() => undefined),
      markAllNotificationsRead: () => act(() => req("POST", "/notifications/read-all")).then(() => undefined),

      addSuperAdminUser: async ({ name, email, role }) => {
        const r = await act(() => req<InviteResult>("POST", "/users", { body: { name, email, role } }), { title: "Invitation created" });
        if (r) setInviteLink({ title: "Team invitation link", description: `Send this one-time link to ${name}. They use it to set a password and open the console.`, url: r.inviteUrl });
        return r;
      },
      updateSuperAdminUser: (id, patch) => act(() => req("PATCH", `/users/${id}`, { body: patch }), { title: "User updated" }).then(() => undefined),
      toggleRolePermission: async (role, permission) => {
        const granted = !find("rolePermissions").find((r) => r.role === role)?.permissions.includes(permission);
        await act(() => req("PUT", `/roles/${encodeURIComponent(role)}/permissions/${encodeURIComponent(permission)}`, { body: { granted } }));
      },
      updatePlatformSettings: (patch) => act(() => req("PATCH", "/settings", { body: patch }), { title: "Settings saved" }).then(() => undefined),
      toggleIntegrationStatus: async (id) => {
        const i = find("integrations").find((x) => x.id === id);
        if (!i) return;
        await act(() => req("PATCH", `/integrations/${id}`, { body: { status: i.status === "Connected" ? "Not connected" : "Connected" } }), { title: "Integration updated" });
      },

      saveOnboardingDraft: (draft) => act(() => req("PUT", `/onboarding-drafts/${draft.id}`, { body: draft }), { title: "Draft saved" }).then(() => undefined),
      deleteOnboardingDraft: (id) => act(() => req("DELETE", `/onboarding-drafts/${id}`)).then(() => undefined),
      submitOnboarding: (input) => act(() => req<CompleteOnboardingResult>("POST", "/onboarding", { body: input })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, hydrated, currentUser, toasts, inviteLink, clearInviteLink, can, signIn, signOut, refresh, pushToast, dismissToast, act]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export function useSuperAdmin(): SuperAdminContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSuperAdmin must be used within SuperAdminProvider");
  return ctx;
}
