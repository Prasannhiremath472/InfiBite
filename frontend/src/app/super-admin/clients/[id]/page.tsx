"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { pathSegment, useRealPathname } from "@/lib/useRealPathname";
import {
  ArrowLeft,
  Building2,
  Store,
  UserCog,
  Repeat,
  CreditCard,
  Sliders,
  ScrollText,
  PauseCircle,
  PlayCircle,
  Plus,
  KeyRound,
  Eye,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import {
  BillingCycle,
  ClientAdminRole,
  ClientBusinessType,
  InvoiceRecord,
} from "@/super-admin/types";
import { previewPlanChange } from "@/super-admin/services/superAdminService";
import {
  formatINRExact,
  formatDate,
  formatDateTime,
  slugify,
} from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAConfirmDialog,
  SAInput,
  SAModal,
  SASelect,
  SASwitch,
  SATextarea,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";
import { InvoicePreviewModal } from "@/components/super-admin/ui/InvoicePreviewModal";
import { cn } from "@/lib/utils";

type TabId =
  | "overview"
  | "business"
  | "venues"
  | "administrators"
  | "subscription"
  | "payments"
  | "features"
  | "logs";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "overview", label: "Overview", icon: Building2 },
  { id: "business", label: "Business Info", icon: Building2 },
  { id: "venues", label: "Venues", icon: Store },
  { id: "administrators", label: "Administrators", icon: UserCog },
  { id: "subscription", label: "Subscription", icon: Repeat },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "features", label: "Features", icon: Sliders },
  { id: "logs", label: "Activity Logs", icon: ScrollText },
];

export default function ClientDetailPage() {
  const params = { id: pathSegment(useRealPathname(), 2) };
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabId) || "overview";

  const {
    db,
    updateClient,
    suspendClient,
    reactivateClient,
    createVenue,
    toggleVenueStatus,
    inviteClientAdmin,
    updateClientAdminRole,
    resetClientAdminAccess,
    toggleClientAdminStatus,
    changeSubscriptionPlan,
    extendSubscriptionTrial,
    applySubscriptionDiscount,
    setClientFeatureOverride,
    resolveFeatureForClient,
  } = useSuperAdmin();

  const [tab, setTab] = useState<TabId>(initialTab);
  const client = db.clients.find((c) => c.id === params.id);

  // Local edit states
  const [bizForm, setBizForm] = useState(() => client);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  // Add Venue Modal
  const [addVenueOpen, setAddVenueOpen] = useState(false);
  const [newVenue, setNewVenue] = useState({
    name: "",
    venueType: "Restaurant" as ClientBusinessType,
    address: "",
    city: client?.city ?? "Pune",
    postcode: "",
    phone: client?.businessPhone ?? "",
    email: client?.businessEmail ?? "",
  });

  // Invite Admin Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    designation: "Venue Manager",
    role: "Manager" as ClientAdminRole,
  });

  // Change Plan Modal
  const [changePlanOpen, setChangePlanOpen] = useState(false);
  const sub = db.subscriptions.find((s) => s.clientId === params.id);
  const [targetPlanId, setTargetPlanId] = useState(
    sub?.planId ?? db.plans[0].id
  );
  const [targetCycle, setTargetCycle] = useState<BillingCycle>(
    sub?.billingCycle ?? "Monthly"
  );
  const [targetDiscount, setTargetDiscount] = useState<number>(
    sub?.discountPercent ?? 0
  );

  const clientVenues = useMemo(
    () => db.venues.filter((v) => v.clientId === params.id),
    [db.venues, params.id]
  );
  const clientAdmins = useMemo(
    () => db.clientAdmins.filter((a) => a.clientId === params.id),
    [db.clientAdmins, params.id]
  );
  const clientInvoices = useMemo(
    () => db.invoices.filter((i) => i.clientId === params.id),
    [db.invoices, params.id]
  );
  const clientTransactions = useMemo(
    () => db.transactions.filter((t) => t.clientId === params.id),
    [db.transactions, params.id]
  );
  const clientLogs = useMemo(
    () => db.auditLogs.filter((l) => l.clientId === params.id),
    [db.auditLogs, params.id]
  );

  if (!client) {
    return (
      <SACard className="p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-zinc-900">Client not found</p>
        <Link href="/super-admin/clients">
          <SAButton variant="outline" size="sm">
            Back to All Clients
          </SAButton>
        </Link>
      </SACard>
    );
  }

  const totalScans = clientVenues.reduce(
    (s, v) => s + v.qrScans + v.nfcTaps,
    0
  );
  const totalSessions = clientVenues.reduce(
    (s, v) => s + v.guestSessions,
    0
  );
  const totalLoyalty = clientVenues.reduce(
    (s, v) => s + v.loyaltySignups,
    0
  );

  const targetPlanObj =
    db.plans.find((p) => p.id === targetPlanId) ?? db.plans[0];
  const changePreview = sub
    ? previewPlanChange({
        subscription: sub,
        targetPlan: targetPlanObj,
        targetCycle,
        discountPercent: targetDiscount,
      })
    : null;

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80">
        <div className="space-y-1">
          <Link
            href="/super-admin/clients"
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Clients</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-semibold text-zinc-950">
              {client.businessName}
            </h1>
            <SABadge variant={statusBadgeVariant(client.status)} dot>
              {client.status}
            </SABadge>
            <SABadge variant="outline" className="font-mono">
              {client.id}
            </SABadge>
          </div>
          <p className="text-xs text-zinc-500">
            {client.businessType} · {client.city}, {client.country} · Registered{" "}
            {formatDate(client.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {client.status === "Suspended" ? (
            <SAButton
              variant="primary"
              size="sm"
              onClick={() => reactivateClient(client.id)}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Reactivate Account</span>
            </SAButton>
          ) : (
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => setSuspendOpen(true)}
            >
              <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Suspend Account</span>
            </SAButton>
          )}
        </div>
      </div>

      {/* 8-Tab Navigation */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-200 pb-px">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap",
                active
                  ? "border-[#064E3B] text-[#064E3B]"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SACard className="p-4">
              <p className="text-xs text-zinc-500">Current Subscription</p>
              <p className="text-lg font-semibold text-zinc-950 mt-1">
                {sub?.planNameSnapshot ?? "Unassigned"} ({sub?.billingCycle})
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Status: {sub?.status ?? "—"}
              </p>
            </SACard>
            <SACard className="p-4">
              <p className="text-xs text-zinc-500">Monthly Billing Rate</p>
              <p className="text-lg font-semibold text-zinc-950 mt-1 tabular-nums">
                {formatINRExact(sub?.effectiveMonthlyINR ?? 0)}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Next bill: {formatDate(sub?.nextBillingDate)}
              </p>
            </SACard>
            <SACard className="p-4">
              <p className="text-xs text-zinc-500">Total Venues & QR/NFC Scans</p>
              <p className="text-lg font-semibold text-zinc-950 mt-1 tabular-nums">
                {clientVenues.length} venues · {totalScans.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Combined QR & NFC engagements
              </p>
            </SACard>
            <SACard className="p-4">
              <p className="text-xs text-zinc-500">Guest Engagement</p>
              <p className="text-lg font-semibold text-zinc-950 mt-1 tabular-nums">
                {totalSessions.toLocaleString("en-IN")} sessions
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                {totalLoyalty.toLocaleString("en-IN")} loyalty signups
              </p>
            </SACard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SACard>
              <h3 className="text-sm font-semibold text-zinc-950 mb-3">
                Account Summary
              </h3>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-zinc-500">Account Creation</dt>
                  <dd className="font-medium text-zinc-900 mt-0.5">
                    {formatDateTime(client.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Last Platform Activity</dt>
                  <dd className="font-medium text-zinc-900 mt-0.5">
                    {formatDateTime(client.lastActivityAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Onboarding Status</dt>
                  <dd className="mt-0.5">
                    <SABadge variant={statusBadgeVariant(client.onboardingStatus)}>
                      {client.onboardingStatus}
                    </SABadge>
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Billing Contact</dt>
                  <dd className="font-medium text-zinc-900 mt-0.5">
                    {client.billingContact}
                  </dd>
                </div>
              </dl>
              {client.notes && (
                <div className="mt-4 pt-3 border-t border-zinc-100 text-xs text-zinc-600">
                  <span className="font-medium text-zinc-800">Internal Notes: </span>
                  {client.notes}
                </div>
              )}
            </SACard>

            <SACard>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-zinc-950">
                  Active Venues
                </h3>
                <button
                  onClick={() => setTab("venues")}
                  className="text-xs font-medium text-[#064E3B] hover:underline"
                >
                  Manage Venues
                </button>
              </div>
              <div className="space-y-2">
                {clientVenues.map((v) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-md border border-zinc-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">{v.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        {v.address}, {v.city} · {v.plaqueCount} plaques
                      </p>
                    </div>
                    <SABadge variant={statusBadgeVariant(v.status)}>
                      {v.status}
                    </SABadge>
                  </div>
                ))}
              </div>
            </SACard>
          </div>
        </div>
      )}

      {/* TAB 2: BUSINESS INFORMATION */}
      {tab === "business" && bizForm && (
        <SACard>
          <form
            className="space-y-4 max-w-3xl"
            onSubmit={(e) => {
              e.preventDefault();
              updateClient(client.id, bizForm);
            }}
          >
            <h3 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2.5">
              Business & Legal Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Name
                </label>
                <SAInput
                  value={bizForm.businessName}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, businessName: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  GSTIN / CIN
                </label>
                <SAInput
                  value={bizForm.companyRegNumber ?? ""}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, companyRegNumber: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Email
                </label>
                <SAInput
                  value={bizForm.businessEmail}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, businessEmail: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Phone
                </label>
                <SAInput
                  value={bizForm.businessPhone}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, businessPhone: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Billing Contact
                </label>
                <SAInput
                  value={bizForm.billingContact}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, billingContact: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Website
                </label>
                <SAInput
                  value={bizForm.website ?? ""}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, website: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-zinc-700 mb-1">
                  Developer / Account Notes
                </label>
                <SATextarea
                  rows={3}
                  value={bizForm.notes ?? ""}
                  onChange={(e) =>
                    setBizForm({ ...bizForm, notes: e.target.value })
                  }
                />
              </div>
            </div>
            <SAButton type="submit" variant="primary" size="sm">
              Save Business Information
            </SAButton>
          </form>
        </SACard>
      )}

      {/* TAB 3: VENUES */}
      {tab === "venues" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-950">
              Tenant Venues ({clientVenues.length})
            </h3>
            <SAButton
              variant="primary"
              size="sm"
              onClick={() => setAddVenueOpen(true)}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Venue</span>
            </SAButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clientVenues.map((v) => (
              <SACard key={v.id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-zinc-950">
                        {v.name}
                      </span>
                      <SABadge variant={statusBadgeVariant(v.status)} dot>
                        {v.status}
                      </SABadge>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {v.address}, {v.city} {v.postcode}
                    </p>
                  </div>
                  <SAButton
                    variant="outline"
                    size="xs"
                    onClick={() => toggleVenueStatus(v.id)}
                  >
                    {v.status === "Active" ? "Deactivate" : "Activate"}
                  </SAButton>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-100 text-xs">
                  <div>
                    <p className="text-zinc-400">QR + NFC</p>
                    <p className="font-semibold text-zinc-900 tabular-nums">
                      {(v.qrScans + v.nfcTaps).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Plaques</p>
                    <p className="font-semibold text-zinc-900 tabular-nums">
                      {v.plaqueCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Loyalty</p>
                    <p className="font-semibold text-zinc-900 tabular-nums">
                      {v.loyaltySignups}
                    </p>
                  </div>
                </div>
              </SACard>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ADMINISTRATORS */}
      {tab === "administrators" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-950">
              Client Administrators ({clientAdmins.length})
            </h3>
            <SAButton
              variant="primary"
              size="sm"
              onClick={() => setInviteOpen(true)}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Invite Administrator</span>
            </SAButton>
          </div>
          <SACard noPadding className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Name</th>
                  <th className="px-4 py-2.5 font-semibold">Email</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Last Login</th>
                  <th className="px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {clientAdmins.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {a.fullName}
                      <p className="text-[11px] text-zinc-500 font-normal">
                        {a.designation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{a.email}</td>
                    <td className="px-4 py-3">
                      <SASelect
                        value={a.role}
                        onChange={(e) =>
                          updateClientAdminRole(
                            a.id,
                            e.target.value as ClientAdminRole
                          )
                        }
                        className="h-7 w-28 text-xs"
                      >
                        {["Owner", "Admin", "Manager", "Staff"].map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </SASelect>
                    </td>
                    <td className="px-4 py-3">
                      <SABadge variant={statusBadgeVariant(a.status)} dot>
                        {a.status}
                      </SABadge>
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {formatDateTime(a.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3 flex items-center gap-1.5">
                      <SAButton
                        variant="outline"
                        size="xs"
                        onClick={() => resetClientAdminAccess(a.id)}
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset Access</span>
                      </SAButton>
                      <SAButton
                        variant="ghost"
                        size="xs"
                        onClick={() => toggleClientAdminStatus(a.id)}
                      >
                        {a.status === "Deactivated" ? "Activate" : "Deactivate"}
                      </SAButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SACard>
        </div>
      )}

      {/* TAB 5: SUBSCRIPTION */}
      {tab === "subscription" && sub && (
        <div className="space-y-4">
          <SACard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-zinc-950">
                  {sub.planNameSnapshot} Plan ({sub.billingCycle})
                </h3>
                <SABadge variant={statusBadgeVariant(sub.status)} dot>
                  {sub.status}
                </SABadge>
              </div>
              <p className="text-xs text-zinc-500 mt-1">{`Up to ${sub.termsSnapshot.maxVenues} venue${sub.termsSnapshot.maxVenues === 1 ? "" : "s"} · ${sub.termsSnapshot.maxAdmins} admins · ${sub.termsSnapshot.includedFeatures.length} features`}</p>
              <p className="text-xs text-zinc-600 mt-1 tabular-nums">
                Effective rate:{" "}
                <strong>{formatINRExact(sub.effectiveMonthlyINR)}/mo</strong> ·
                Next billing: {formatDate(sub.nextBillingDate)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <SAButton
                variant="primary"
                size="sm"
                onClick={() => setChangePlanOpen(true)}
              >
                Change Plan / Cycle
              </SAButton>
              <SAButton
                variant="outline"
                size="sm"
                onClick={() => extendSubscriptionTrial(sub.id, 7)}
              >
                Extend Trial +7d
              </SAButton>
              <SAButton
                variant="outline"
                size="sm"
                onClick={() =>
                  applySubscriptionDiscount(sub.id, 15, "Partner retention 15%")
                }
              >
                Apply 15% Discount
              </SAButton>
            </div>
          </SACard>

          <SACard>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
              Subscription Timeline
            </h4>
            <div className="space-y-3">
              {sub.timeline.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between text-xs pb-2.5 border-b border-zinc-100 last:border-0"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{ev.event}</p>
                    <p className="text-zinc-500">{ev.detail}</p>
                  </div>
                  <div className="text-right text-[11px] text-zinc-400">
                    <p>{formatDateTime(ev.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          </SACard>
        </div>
      )}

      {/* TAB 6: PAYMENTS */}
      {tab === "payments" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SACard noPadding className="overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-100 font-semibold text-xs text-zinc-900">
              Invoices ({clientInvoices.length})
            </div>
            <div className="divide-y divide-zinc-100 text-xs">
              {clientInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="font-mono font-medium text-zinc-900">
                      {inv.invoiceNumber}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {inv.billingPeriod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        {formatINRExact(inv.totalINR)}
                      </p>
                      <SABadge variant={statusBadgeVariant(inv.status)}>
                        {inv.status}
                      </SABadge>
                    </div>
                    <SAButton
                      variant="outline"
                      size="xs"
                      onClick={() => setPreviewInvoice(inv)}
                    >
                      <Eye className="w-3 h-3" />
                    </SAButton>
                  </div>
                </div>
              ))}
            </div>
          </SACard>

          <SACard noPadding className="overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-100 font-semibold text-xs text-zinc-900">
              Payment Transactions ({clientTransactions.length})
            </div>
            <div className="divide-y divide-zinc-100 text-xs">
              {clientTransactions.map((t) => (
                <div
                  key={t.id}
                  className="px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="font-mono font-medium text-zinc-900">
                      {t.id} · {t.invoiceNumber}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {t.paymentMethod} · {formatDate(t.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">
                      {formatINRExact(t.amountINR)}
                    </p>
                    <SABadge variant={statusBadgeVariant(t.status)}>
                      {t.status}
                    </SABadge>
                  </div>
                </div>
              ))}
            </div>
          </SACard>
        </div>
      )}

      {/* TAB 7: FEATURES */}
      {tab === "features" && (
        <SACard className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">
              Client Feature Entitlements & Overrides
            </h3>
            <p className="text-xs text-zinc-500">
              Toggle individual overrides for {client.businessName}. Global switches override everything; plan defaults apply unless overridden.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {db.features.map((flag) => {
              const res = resolveFeatureForClient(client.id, flag.key);
              const hasOverride =
                client.featureOverrides?.[flag.key] !== undefined;
              return (
                <div
                  key={flag.key}
                  className="p-3.5 rounded-lg border border-zinc-200 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13px] font-medium text-zinc-900">
                        {flag.name}
                      </span>
                      <SABadge
                        variant={
                          res.source === "global_disabled"
                            ? "rose"
                            : res.source.startsWith("override")
                              ? "amber"
                              : res.enabled
                                ? "emerald"
                                : "neutral"
                        }
                      >
                        {res.label}
                      </SABadge>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      {flag.description}
                    </p>
                    {hasOverride && (
                      <button
                        onClick={() =>
                          setClientFeatureOverride(client.id, flag.key, undefined)
                        }
                        className="text-[11px] text-[#064E3B] hover:underline mt-1"
                      >
                        Reset to plan default
                      </button>
                    )}
                  </div>
                  <SASwitch
                    checked={res.enabled}
                    disabled={!res.globalEnabled || !res.canOverride}
                    onChange={(val) =>
                      setClientFeatureOverride(client.id, flag.key, val)
                    }
                  />
                </div>
              );
            })}
          </div>
        </SACard>
      )}

      {/* TAB 8: ACTIVITY LOGS */}
      {tab === "logs" && (
        <SACard noPadding className="overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 text-xs font-semibold text-zinc-900">
            Client Audit Trail ({clientLogs.length})
          </div>
          <div className="divide-y divide-zinc-100 text-xs">
            {clientLogs.map((l) => (
              <div
                key={l.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-zinc-900">{l.event}</p>
                  <p className="text-zinc-500">{l.details}</p>
                </div>
                <div className="text-right text-[11px] text-zinc-400 shrink-0">
                  <p>{formatDateTime(l.timestamp)}</p>
                  <p>{l.actorName}</p>
                </div>
              </div>
            ))}
          </div>
        </SACard>
      )}

      {/* Modals */}
      <SAConfirmDialog
        isOpen={suspendOpen}
        onClose={() => setSuspendOpen(false)}
        onConfirm={() => suspendClient(client.id, suspendReason)}
        title={`Suspend ${client.businessName}?`}
        message="This pauses all venues under this client account immediately."
        confirmLabel="Suspend Client"
        danger
      >
        <SAInput
          value={suspendReason}
          onChange={(e) => setSuspendReason(e.target.value)}
          placeholder="Reason for suspension..."
        />
      </SAConfirmDialog>

      <SAModal
        isOpen={addVenueOpen}
        onClose={() => setAddVenueOpen(false)}
        title={`Add Venue to ${client.businessName}`}
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            createVenue({
              clientId: client.id,
              name: newVenue.name,
              venueType: newVenue.venueType,
              slug: slugify(newVenue.name),
              address: newVenue.address,
              city: newVenue.city,
              postcode: newVenue.postcode.toUpperCase(),
              phone: newVenue.phone,
              email: newVenue.email,
              status: "Active",
            });
            setAddVenueOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Venue Name *</label>
            <SAInput
              required
              value={newVenue.name}
              onChange={(e) =>
                setNewVenue({ ...newVenue, name: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Venue Type</label>
              <SASelect
                value={newVenue.venueType}
                onChange={(e) =>
                  setNewVenue({
                    ...newVenue,
                    venueType: e.target.value as ClientBusinessType,
                  })
                }
              >
                {["Restaurant", "Cafe", "Pub", "Hotel", "Bar", "Other"].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </SASelect>
            </div>
            <div>
              <label className="block font-medium mb-1">PIN code *</label>
              <SAInput
                required
                value={newVenue.postcode}
                onChange={(e) =>
                  setNewVenue({ ...newVenue, postcode: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Address *</label>
            <SAInput
              required
              value={newVenue.address}
              onChange={(e) =>
                setNewVenue({ ...newVenue, address: e.target.value })
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddVenueOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Create Venue
            </SAButton>
          </div>
        </form>
      </SAModal>

      <SAModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite Administrator — ${client.businessName}`}
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            inviteClientAdmin({ clientId: client.id, ...inviteForm });
            setInviteOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Full Name *</label>
            <SAInput
              required
              value={inviteForm.fullName}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, fullName: e.target.value })
              }
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Work Email *</label>
            <SAInput
              required
              type="email"
              value={inviteForm.email}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, email: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Designation</label>
              <SAInput
                value={inviteForm.designation}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, designation: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Role</label>
              <SASelect
                value={inviteForm.role}
                onChange={(e) =>
                  setInviteForm({
                    ...inviteForm,
                    role: e.target.value as ClientAdminRole,
                  })
                }
              >
                {["Owner", "Admin", "Manager", "Staff"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SASelect>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Send Secure Invite
            </SAButton>
          </div>
        </form>
      </SAModal>

      <SAModal
        isOpen={changePlanOpen && Boolean(sub)}
        onClose={() => setChangePlanOpen(false)}
        title="Change Subscription Plan & Billing Preview"
      >
        {sub && changePreview && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Target Plan</label>
                <SASelect
                  value={targetPlanId}
                  onChange={(e) => setTargetPlanId(e.target.value)}
                >
                  {db.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.monthlyPriceINR}/mo)
                    </option>
                  ))}
                </SASelect>
              </div>
              <div>
                <label className="block font-medium mb-1">Billing Cycle</label>
                <SASelect
                  value={targetCycle}
                  onChange={(e) =>
                    setTargetCycle(e.target.value as BillingCycle)
                  }
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Annual">Annual</option>
                </SASelect>
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Discount (%)</label>
              <SAInput
                type="number"
                min={0}
                max={100}
                value={targetDiscount}
                onChange={(e) => setTargetDiscount(Number(e.target.value) || 0)}
              />
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5">
              <p className="font-semibold text-zinc-900">
                Billing Impact Preview
              </p>
              <div className="flex justify-between">
                <span className="text-zinc-500">Current Cycle Charge:</span>
                <span className="tabular-nums">
                  {formatINRExact(changePreview.currentCharge)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">New Cycle Charge (net):</span>
                <span className="font-semibold tabular-nums">
                  {formatINRExact(changePreview.nextCharge)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Total incl. GST:</span>
                <span className="font-semibold text-[#064E3B] tabular-nums">
                  {formatINRExact(changePreview.totalWithGst)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <SAButton
                variant="outline"
                size="sm"
                onClick={() => setChangePlanOpen(false)}
              >
                Cancel
              </SAButton>
              <SAButton
                variant="primary"
                size="sm"
                onClick={() => {
                  changeSubscriptionPlan({
                    subscriptionId: sub.id,
                    targetPlanId,
                    targetCycle,
                    discountPercent: targetDiscount,
                  });
                  setChangePlanOpen(false);
                }}
              >
                Confirm Plan Change
              </SAButton>
            </div>
          </div>
        )}
      </SAModal>

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
}
