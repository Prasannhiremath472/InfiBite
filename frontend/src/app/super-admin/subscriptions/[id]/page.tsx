"use client";

import React, { useState } from "react";
import Link from "next/link";
import { pathSegment, useRealPathname } from "@/lib/useRealPathname";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Percent,
  Ban,
  PlayCircle,
  PauseCircle,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { BillingCycle, SubscriptionStatus } from "@/super-admin/types";
import { previewPlanChange } from "@/super-admin/services/superAdminService";
import {
  formatINRExact,
  formatDate,
  formatDateTime,
} from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAConfirmDialog,
  SAInput,
  SAModal,
  SASelect,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

export default function SubscriptionDetailPage() {
  const params = { id: pathSegment(useRealPathname(), 2) };
  const {
    db,
    changeSubscriptionPlan,
    applySubscriptionDiscount,
    extendSubscriptionTrial,
    updateSubscriptionStatus,
    resolveFeatureForClient,
  } = useSuperAdmin();

  const sub = db.subscriptions.find((s) => s.id === params.id);
  const client = sub
    ? db.clients.find((c) => c.id === sub.clientId)
    : undefined;
  const invoices = sub
    ? db.invoices.filter((i) => i.subscriptionId === sub.id)
    : [];

  const [changeOpen, setChangeOpen] = useState(false);
  const [targetPlanId, setTargetPlanId] = useState(
    sub?.planId ?? db.plans[0].id
  );
  const [targetCycle, setTargetCycle] = useState<BillingCycle>(
    sub?.billingCycle ?? "Monthly"
  );
  const [customPrice, setCustomPrice] = useState<string>("");

  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountPct, setDiscountPct] = useState(sub?.discountPercent ?? 10);
  const [discountNote, setDiscountNote] = useState("");

  const [trialOpen, setTrialOpen] = useState(false);
  const [extraDays, setExtraDays] = useState(7);

  const [statusConfirm, setStatusConfirm] = useState<{
    status: SubscriptionStatus;
    title: string;
    message: string;
    danger: boolean;
  } | null>(null);

  if (!sub || !client) {
    return (
      <SACard className="p-8 text-center space-y-3">
        <p className="text-sm font-semibold">Subscription not found</p>
        <Link href="/super-admin/subscriptions">
          <SAButton variant="outline" size="sm">
            Back to Subscriptions
          </SAButton>
        </Link>
      </SACard>
    );
  }

  const targetPlan =
    db.plans.find((p) => p.id === targetPlanId) ?? db.plans[0];
  const impact = previewPlanChange({
    subscription: sub,
    targetPlan,
    targetCycle,
    customPriceINR: customPrice ? Number(customPrice) : undefined,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80">
        <div>
          <Link
            href="/super-admin/subscriptions"
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Subscriptions</span>
          </Link>
          <div className="flex items-center gap-2.5 mt-1 flex-wrap">
            <h1 className="text-xl font-semibold text-zinc-950">
              {client.businessName} — {sub.planNameSnapshot}
            </h1>
            <SABadge variant={statusBadgeVariant(sub.status)} dot>
              {sub.status}
            </SABadge>
            <SABadge variant="outline" className="font-mono">
              {sub.id}
            </SABadge>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">{`Up to ${sub.termsSnapshot.maxVenues} venue${sub.termsSnapshot.maxVenues === 1 ? "" : "s"} · ${sub.termsSnapshot.maxAdmins} admins · ${sub.termsSnapshot.includedFeatures.length} features`}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <SAButton
            variant="primary"
            size="sm"
            onClick={() => setChangeOpen(true)}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Upgrade / Downgrade</span>
          </SAButton>
          <SAButton
            variant="outline"
            size="sm"
            onClick={() => setDiscountOpen(true)}
          >
            <Percent className="w-3.5 h-3.5" />
            <span>Apply Discount</span>
          </SAButton>
          <SAButton
            variant="outline"
            size="sm"
            onClick={() => setTrialOpen(true)}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Extend Trial</span>
          </SAButton>
          {sub.status === "Cancelled" || sub.status === "Suspended" ? (
            <SAButton
              variant="outline"
              size="sm"
              onClick={() =>
                setStatusConfirm({
                  status: "Active",
                  title: "Reactivate Subscription?",
                  message:
                    "Restores active billing and tenant access immediately.",
                  danger: false,
                })
              }
            >
              <PlayCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>Reactivate</span>
            </SAButton>
          ) : (
            <>
              <SAButton
                variant="outline"
                size="sm"
                onClick={() =>
                  setStatusConfirm({
                    status: "Suspended",
                    title: "Suspend Subscription?",
                    message:
                      "Suspends recurring access without cancelling the contract.",
                    danger: true,
                  })
                }
              >
                <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Suspend</span>
              </SAButton>
              <SAButton
                variant="danger"
                size="sm"
                onClick={() =>
                  setStatusConfirm({
                    status: "Cancelled",
                    title: "Cancel Subscription?",
                    message:
                      "Marks subscription as Cancelled and halts future renewals.",
                    danger: true,
                  })
                }
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </SAButton>
            </>
          )}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SACard className="p-4">
          <p className="text-xs text-zinc-500">Billing Amount</p>
          <p className="text-xl font-semibold text-zinc-950 mt-1 tabular-nums">
            {formatINRExact(
              sub.billingCycle === "Annual"
                ? sub.effectiveAnnualINR
                : sub.effectiveMonthlyINR
            )}
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {sub.billingCycle} · {sub.discountPercent}% discount
          </p>
        </SACard>
        <SACard className="p-4">
          <p className="text-xs text-zinc-500">Start Date</p>
          <p className="text-xl font-semibold text-zinc-950 mt-1">
            {formatDate(sub.startDate)}
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">Contract inception</p>
        </SACard>
        <SACard className="p-4">
          <p className="text-xs text-zinc-500">Next Billing Date</p>
          <p className="text-xl font-semibold text-zinc-950 mt-1">
            {formatDate(sub.nextBillingDate)}
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {sub.trialEndsAt
              ? `Trial expires ${formatDate(sub.trialEndsAt)}`
              : "Auto-renew schedule"}
          </p>
        </SACard>
        <SACard className="p-4">
          <p className="text-xs text-zinc-500">Client Account</p>
          <Link
            href={`/super-admin/clients/${client.id}`}
            className="text-base font-semibold text-[#064E3B] hover:underline mt-1 block"
          >
            {client.businessName}
          </Link>
          <p className="text-xs text-zinc-500 mt-0.5">{client.city}</p>
        </SACard>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <SACard className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-950">
            Subscription Timeline
          </h3>
          <div className="space-y-3">
            {sub.timeline.map((ev) => (
              <div
                key={ev.id}
                className="text-xs pb-2.5 border-b border-zinc-100 last:border-0"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-zinc-900">{ev.event}</span>
                  <span className="text-[11px] text-zinc-400">
                    {formatDateTime(ev.date)}
                  </span>
                </div>
                <p className="text-zinc-500 mt-0.5">{ev.detail}</p>
              </div>
            ))}
          </div>
        </SACard>

        <SACard className="lg:col-span-4 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-950">
            Enabled Features ({client.businessName})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {db.features
              .filter((f) => resolveFeatureForClient(client.id, f.key).enabled)
              .map((f) => (
                <SABadge key={f.key} variant="emerald">
                  {f.name}
                </SABadge>
              ))}
          </div>
        </SACard>

        <SACard className="lg:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-950">
            Payment History ({invoices.length})
          </h3>
          <div className="space-y-2 text-xs">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="p-2.5 rounded border border-zinc-200 flex items-center justify-between"
              >
                <div>
                  <p className="font-mono font-medium">{inv.invoiceNumber}</p>
                  <p className="text-[11px] text-zinc-500">
                    {formatDate(inv.issueDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">
                    {formatINRExact(inv.totalINR)}
                  </p>
                  <SABadge variant={statusBadgeVariant(inv.status)}>
                    {inv.status}
                  </SABadge>
                </div>
              </div>
            ))}
          </div>
        </SACard>
      </div>

      {/* Upgrade/Downgrade Modal with Billing Impact Preview */}
      <SAModal
        isOpen={changeOpen}
        onClose={() => setChangeOpen(false)}
        title="Upgrade / Downgrade / Change Billing Cycle"
        description="Preview financial impact before confirming subscription changes."
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Plan</label>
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
            <label className="block font-medium mb-1">
              Custom Negotiated Price (₹, optional)
            </label>
            <SAInput
              type="number"
              min={0}
              step="0.01"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              placeholder="Leave blank to use plan price"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5">
            <p className="font-semibold text-zinc-900">
              Billing Impact Preview
            </p>
            <div className="flex justify-between">
              <span className="text-zinc-500">Current Cycle Charge:</span>
              <span className="tabular-nums">
                {formatINRExact(impact.currentCharge)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">New Cycle Charge (net):</span>
              <span className="font-semibold tabular-nums">
                {formatINRExact(impact.nextCharge)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Cycle Delta:</span>
              <span
                className={`font-semibold tabular-nums ${
                  impact.deltaPerCycle >= 0
                    ? "text-emerald-700"
                    : "text-amber-700"
                }`}
              >
                {impact.deltaPerCycle >= 0 ? "+" : ""}
                {formatINRExact(impact.deltaPerCycle)}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-zinc-200">
              <span className="text-zinc-700 font-medium">
                New Total incl. GST:
              </span>
              <span className="font-semibold text-[#064E3B] tabular-nums">
                {formatINRExact(impact.totalWithGst)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => setChangeOpen(false)}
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
                  customPriceINR: customPrice ? Number(customPrice) : undefined,
                });
                setChangeOpen(false);
              }}
            >
              Confirm Subscription Update
            </SAButton>
          </div>
        </div>
      </SAModal>

      {/* Discount Modal */}
      <SAModal
        isOpen={discountOpen}
        onClose={() => setDiscountOpen(false)}
        title="Apply Subscription Discount"
        maxWidth="sm"
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Discount (%)</label>
            <SAInput
              type="number"
              min={0}
              max={100}
              value={discountPct}
              onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Reason / Note</label>
            <SAInput
              value={discountNote}
              onChange={(e) => setDiscountNote(e.target.value)}
              placeholder="e.g. Multi-site partner agreement"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => setDiscountOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton
              variant="primary"
              size="sm"
              onClick={() => {
                applySubscriptionDiscount(sub.id, discountPct, discountNote);
                setDiscountOpen(false);
              }}
            >
              Apply Discount
            </SAButton>
          </div>
        </div>
      </SAModal>

      {/* Extend Trial Modal */}
      <SAModal
        isOpen={trialOpen}
        onClose={() => setTrialOpen(false)}
        title="Extend Trial Period"
        maxWidth="sm"
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Additional Trial Days</label>
            <SAInput
              type="number"
              min={1}
              max={60}
              value={extraDays}
              onChange={(e) => setExtraDays(Number(e.target.value) || 7)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => setTrialOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton
              variant="primary"
              size="sm"
              onClick={() => {
                extendSubscriptionTrial(sub.id, extraDays);
                setTrialOpen(false);
              }}
            >
              Extend Trial
            </SAButton>
          </div>
        </div>
      </SAModal>

      {/* Status Confirmation Dialog */}
      <SAConfirmDialog
        isOpen={Boolean(statusConfirm)}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() => {
          if (statusConfirm) {
            updateSubscriptionStatus(sub.id, statusConfirm.status);
          }
        }}
        title={statusConfirm?.title ?? ""}
        message={statusConfirm?.message ?? ""}
        danger={statusConfirm?.danger}
      />
    </div>
  );
}
