"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Edit3,
  Copy,
  Power,
  Check,
  Minus,
  ShieldCheck,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import {
  FeatureKey,
  PlanStatus,
  SubscriptionPlan,
} from "@/super-admin/types";
import { formatINRExact, slugify } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAModal,
  SAPageHeader,
  SASelect,
  SATextarea,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

export default function SubscriptionPlansPage() {
  const searchParams = useSearchParams();
  const { db, createPlan, updatePlan, duplicatePlan, togglePlanStatus } =
    useSuperAdmin();

  const [modalOpen, setModalOpen] = useState(
    searchParams.get("action") === "new"
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    internalId: "",
    description: "",
    monthlyPriceINR: 1499,
    annualPriceINR: 14990,
    trialDays: 14,
    maxVenues: 2,
    maxAdmins: 5,
    includedFeatures: ["digital_menu", "qr_nfc_plaques", "table_billing", "google_reviews"] as FeatureKey[],
    status: "Active" as PlanStatus,
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      internalId: "",
      description: "",
      monthlyPriceINR: 1499,
      annualPriceINR: 14990,
      trialDays: 14,
      maxVenues: 2,
      maxAdmins: 5,
      includedFeatures: ["digital_menu", "qr_nfc_plaques", "table_billing", "google_reviews"],
      status: "Active",
    });
    setModalOpen(true);
  };

  const openEditModal = (plan: SubscriptionPlan) => {
    setEditingId(plan.id);
    setForm({
      name: plan.name,
      internalId: plan.internalId,
      description: plan.description,
      monthlyPriceINR: plan.monthlyPriceINR,
      annualPriceINR: plan.annualPriceINR,
      trialDays: plan.trialDays,
      maxVenues: plan.maxVenues,
      maxAdmins: plan.maxAdmins,
      includedFeatures: [...plan.includedFeatures],
      status: plan.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updatePlan(editingId, form);
    } else {
      createPlan({
        ...form,
        internalId: form.internalId || slugify(form.name),
      });
    }
    setModalOpen(false);
  };

  const toggleFormFeature = (key: FeatureKey) => {
    setForm((prev) => ({
      ...prev,
      includedFeatures: prev.includedFeatures.includes(key)
        ? prev.includedFeatures.filter((k) => k !== key)
        : [...prev.includedFeatures, key],
    }));
  };

  return (
    <div className="space-y-6">
      <SAPageHeader
        title="Subscription Plans"
        description="Configure SaaS pricing tiers, seat/venue limits, trial periods, and plan entitlements."
        badge={<SABadge variant="neutral">{db.plans.length} Plans</SABadge>}
        actions={
          <SAButton variant="primary" size="md" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>Create Plan</span>
          </SAButton>
        }
      />

      <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-950">
        <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" />
        <span>
          <strong>Historical Contract Protection:</strong> Updating monthly or annual prices on any plan applies only to new subscriptions. Active client contracts retain their snapshotted historical rates and terms.
        </span>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {db.plans.map((plan) => {
          const activeCount = db.subscriptions.filter(
            (s) => s.planId === plan.id
          ).length;
          return (
            <SACard
              key={plan.id}
              className="flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-950">
                        {plan.name}
                      </h2>
                      <SABadge variant={statusBadgeVariant(plan.status)} dot>
                        {plan.status}
                      </SABadge>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      id: {plan.internalId} · {activeCount} active sub(s)
                    </p>
                  </div>
                  {plan.highlightBadge && (
                    <SABadge variant="emerald">{plan.highlightBadge}</SABadge>
                  )}
                </div>

                <p className="text-xs text-zinc-500 leading-relaxed">
                  {plan.description}
                </p>

                <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200/80 grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[11px] text-zinc-500">Monthly</p>
                    <p className="text-lg font-semibold text-zinc-950 tabular-nums">
                      {formatINRExact(plan.monthlyPriceINR)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Annual</p>
                    <p className="text-lg font-semibold text-zinc-950 tabular-nums">
                      {formatINRExact(plan.annualPriceINR)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div className="p-2 rounded bg-zinc-50 text-center">
                    <p className="text-[10px] text-zinc-400 uppercase">Venues</p>
                    <p className="font-semibold text-zinc-900">
                      {plan.maxVenues < 0 ? "Unlimited" : plan.maxVenues}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-zinc-50 text-center">
                    <p className="text-[10px] text-zinc-400 uppercase">Admins</p>
                    <p className="font-semibold text-zinc-900">
                      {plan.maxAdmins < 0 ? "Unlimited" : plan.maxAdmins}
                    </p>
                  </div>
                  <div className="p-2 rounded bg-zinc-50 text-center">
                    <p className="text-[10px] text-zinc-400 uppercase">Trial</p>
                    <p className="font-semibold text-zinc-900">
                      {plan.trialDays}d
                    </p>
                  </div>
                </div>

                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Included Features ({plan.includedFeatures.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {plan.includedFeatures.slice(0, 7).map((fk) => {
                      const f = db.features.find((item) => item.key === fk);
                      return (
                        <SABadge key={fk} variant="outline">
                          {f?.name ?? fk}
                        </SABadge>
                      );
                    })}
                    {plan.includedFeatures.length > 7 && (
                      <SABadge variant="neutral">
                        +{plan.includedFeatures.length - 7} more
                      </SABadge>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <SAButton
                    variant="outline"
                    size="xs"
                    onClick={() => openEditModal(plan)}
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </SAButton>
                  <SAButton
                    variant="outline"
                    size="xs"
                    onClick={() => duplicatePlan(plan.id)}
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </SAButton>
                </div>
                <SAButton
                  variant="ghost"
                  size="xs"
                  onClick={() => togglePlanStatus(plan.id)}
                >
                  <Power className="w-3 h-3" />
                  <span>
                    {plan.status === "Active" ? "Deactivate" : "Activate"}
                  </span>
                </SAButton>
              </div>
            </SACard>
          );
        })}
      </div>

      {/* Plan Comparison Matrix */}
      <SACard noPadding className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-950">
            Plan Feature Comparison Matrix
          </h3>
          <p className="text-xs text-zinc-500">
            Side-by-side capability matrix across active and draft plans
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Feature / Limit</th>
                {db.plans.map((p) => (
                  <th
                    key={p.id}
                    className="px-4 py-2.5 font-semibold text-center"
                  >
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              <tr>
                <td className="px-5 py-2.5 font-medium text-zinc-800">
                  Monthly Price (INR)
                </td>
                {db.plans.map((p) => (
                  <td
                    key={p.id}
                    className="px-4 py-2.5 text-center font-semibold tabular-nums"
                  >
                    {formatINRExact(p.monthlyPriceINR)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-medium text-zinc-800">
                  Max Venues
                </td>
                {db.plans.map((p) => (
                  <td key={p.id} className="px-4 py-2.5 text-center tabular-nums">
                    {p.maxVenues < 0 ? "Unlimited" : p.maxVenues}
                  </td>
                ))}
              </tr>
              {db.features.map((f) => (
                <tr key={f.key}>
                  <td className="px-5 py-2 text-zinc-700">{f.name}</td>
                  {db.plans.map((p) => {
                    const included = p.includedFeatures.includes(f.key);
                    return (
                      <td key={p.id} className="px-4 py-2 text-center">
                        {included ? (
                          <Check className="w-4 h-4 text-[#064E3B] mx-auto" />
                        ) : (
                          <Minus className="w-3.5 h-3.5 text-zinc-300 mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SACard>

      {/* Create / Edit Plan Modal */}
      <SAModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Subscription Plan" : "Create Subscription Plan"}
        description="Configure INR pricing, trial period, resource limits, and feature entitlements."
        maxWidth="2xl"
      >
        <form className="space-y-4 text-xs" onSubmit={handleSave}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Plan Name *</label>
              <SAInput
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    internalId: editingId
                      ? form.internalId
                      : slugify(e.target.value),
                  })
                }
                placeholder="e.g. Multi-Site Growth"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Internal Plan ID *
              </label>
              <SAInput
                required
                value={form.internalId}
                onChange={(e) =>
                  setForm({ ...form, internalId: slugify(e.target.value) })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Description</label>
              <SATextarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Monthly Price (₹) *
              </label>
              <SAInput
                type="number"
                min={0}
                step="0.01"
                value={form.monthlyPriceINR}
                onChange={(e) =>
                  setForm({
                    ...form,
                    monthlyPriceINR: Number(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Annual Price (₹) *
              </label>
              <SAInput
                type="number"
                min={0}
                step="0.01"
                value={form.annualPriceINR}
                onChange={(e) =>
                  setForm({
                    ...form,
                    annualPriceINR: Number(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Trial Period (Days)
              </label>
              <SAInput
                type="number"
                min={0}
                value={form.trialDays}
                onChange={(e) =>
                  setForm({ ...form, trialDays: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Max Venues</label>
                <SAInput
                  type="number"
                  min={1}
                  value={form.maxVenues}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maxVenues: Number(e.target.value) || 1,
                    })
                  }
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Max Admins</label>
                <SAInput
                  type="number"
                  min={1}
                  value={form.maxAdmins}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      maxAdmins: Number(e.target.value) || 1,
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Plan Status</label>
              <SASelect
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as PlanStatus })
                }
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </SASelect>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block font-medium">
              Included Features ({form.includedFeatures.length} selected)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2.5 border border-zinc-200 rounded-md bg-zinc-50/50">
              {db.features.map((f) => {
                const checked = form.includedFeatures.includes(f.key);
                return (
                  <label
                    key={f.key}
                    className="flex items-center gap-2 text-[11px] text-zinc-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFormFeature(f.key)}
                    />
                    <span className="truncate">{f.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              {editingId ? "Save Plan Changes" : "Create Plan"}
            </SAButton>
          </div>
        </form>
      </SAModal>
    </div>
  );
}
