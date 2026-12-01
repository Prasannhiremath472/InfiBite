"use client";

import React, { useState } from "react";
import { Sliders, Globe, Layers, Users, Info } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { FeatureFlag } from "@/super-admin/types";
import {
  SABadge,
  SAButton,
  SACard,
  SAModal,
  SAPageHeader,
  SASwitch,
} from "@/components/super-admin/ui/Primitives";

export default function FeatureManagementPage() {
  const {
    db,
    toggleGlobalFeature,
    togglePlanEntitlement,
    toggleFeatureOverrideAllowed,
    setClientFeatureOverride,
    resolveFeatureForClient,
  } = useSuperAdmin();

  const [categoryFilter, setCategoryFilter] = useState<
    "ALL" | "GUEST_HUB" | "OPERATIONS_OS"
  >("ALL");
  const [overrideModalFlag, setOverrideModalFlag] =
    useState<FeatureFlag | null>(null);

  const filtered = db.features.filter(
    (f) => categoryFilter === "ALL" || f.category === categoryFilter
  );

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Feature Management"
        description="Central feature flag registry separating global availability, plan entitlements, and tenant overrides."
        badge={<SABadge variant="neutral">{db.features.length} Modules</SABadge>}
      />

      {/* 3-Layer Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <SACard className="p-3.5 flex items-start gap-2.5">
          <Globe className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-zinc-900">1. Global Availability</p>
            <p className="text-zinc-500 mt-0.5">
              Master platform kill-switch. When OFF, no plan or client override can activate the module.
            </p>
          </div>
        </SACard>
        <SACard className="p-3.5 flex items-start gap-2.5">
          <Layers className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-zinc-900">2. Plan Entitlements</p>
            <p className="text-zinc-500 mt-0.5">
              Baseline modules unlocked automatically by Starter, Professional, or Enterprise plans.
            </p>
          </div>
        </SACard>
        <SACard className="p-3.5 flex items-start gap-2.5">
          <Users className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-zinc-900">3. Client Overrides</p>
            <p className="text-zinc-500 mt-0.5">
              Per-tenant exceptions for pilots or bespoke deals when override policy is permitted.
            </p>
          </div>
        </SACard>
      </div>

      {/* Category Filter */}
      <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
        {[
          { id: "ALL", label: "All Features" },
          { id: "GUEST_HUB", label: "Guest Hub" },
          { id: "OPERATIONS_OS", label: "Operations OS" },
        ].map((c) => (
          <button
            key={c.id}
            onClick={() =>
              setCategoryFilter(c.id as "ALL" | "GUEST_HUB" | "OPERATIONS_OS")
            }
            className={`px-3 py-1.5 rounded font-medium ${
              categoryFilter === c.id
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-600"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Features Table */}
      <SACard noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Feature</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Global Switch</th>
                <th className="px-4 py-3 font-semibold">Plan Entitlements</th>
                <th className="px-4 py-3 font-semibold">Allow Overrides</th>
                <th className="px-4 py-3 font-semibold">Clients Using</th>
                <th className="px-4 py-3 font-semibold">Overrides</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((flag) => {
                const clientsUsing = db.clients.filter(
                  (c) => resolveFeatureForClient(c.id, flag.key).enabled
                ).length;
                const overrideCount = db.clients.filter(
                  (c) => c.featureOverrides?.[flag.key] !== undefined
                ).length;

                return (
                  <tr key={flag.key} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3 max-w-xs">
                      <p className="font-semibold text-zinc-950 text-[13px]">
                        {flag.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {flag.description}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <SABadge variant="outline">
                        {flag.category === "GUEST_HUB"
                          ? "Guest Hub"
                          : "Operations OS"}
                      </SABadge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <SASwitch
                          checked={flag.globalEnabled}
                          onChange={() => toggleGlobalFeature(flag.key)}
                        />
                        <span className="text-[11px] text-zinc-600">
                          {flag.globalEnabled ? "Enabled" : "Off"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {db.plans.map((p) => {
                          const included = p.includedFeatures.includes(flag.key);
                          return (
                            <button
                              key={p.id}
                              onClick={() =>
                                togglePlanEntitlement(flag.key, p.id)
                              }
                              className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors ${
                                included
                                  ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                                  : "bg-white border-zinc-200 text-zinc-400 hover:text-zinc-700"
                              }`}
                            >
                              {p.name}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <SASwitch
                        checked={flag.allowClientOverride}
                        onChange={() => toggleFeatureOverrideAllowed(flag.key)}
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-zinc-900">
                      {clientsUsing} / {db.clients.length}
                    </td>
                    <td className="px-4 py-3">
                      <SAButton
                        variant="outline"
                        size="xs"
                        disabled={!flag.allowClientOverride}
                        onClick={() => setOverrideModalFlag(flag)}
                      >
                        <Sliders className="w-3 h-3" />
                        <span>
                          Manage ({overrideCount})
                        </span>
                      </SAButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SACard>

      {/* Client Overrides Modal */}
      <SAModal
        isOpen={Boolean(overrideModalFlag)}
        onClose={() => setOverrideModalFlag(null)}
        title={`Client Overrides — ${overrideModalFlag?.name ?? ""}`}
        description="Configure tenant-specific exceptions independent of their subscription plan."
        maxWidth="lg"
      >
        {overrideModalFlag && (
          <div className="space-y-3 text-xs">
            {!overrideModalFlag.globalEnabled && (
              <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                  This feature is currently disabled globally. Overrides take effect once global availability is re-enabled.
                </span>
              </div>
            )}
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-md">
              {db.clients.map((c) => {
                const res = resolveFeatureForClient(
                  c.id,
                  overrideModalFlag.key
                );
                const overrideVal = c.featureOverrides?.[overrideModalFlag.key];
                return (
                  <div
                    key={c.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">
                        {c.businessName}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Effective: <strong>{res.label}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          setClientFeatureOverride(
                            c.id,
                            overrideModalFlag.key,
                            undefined
                          )
                        }
                        className={`px-2 py-1 rounded border text-[11px] ${
                          overrideVal === undefined
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white text-zinc-600 border-zinc-200"
                        }`}
                      >
                        Plan Default
                      </button>
                      <button
                        onClick={() =>
                          setClientFeatureOverride(
                            c.id,
                            overrideModalFlag.key,
                            true
                          )
                        }
                        className={`px-2 py-1 rounded border text-[11px] ${
                          overrideVal === true
                            ? "bg-[#064E3B] text-white border-[#064E3B]"
                            : "bg-white text-zinc-600 border-zinc-200"
                        }`}
                      >
                        Force On
                      </button>
                      <button
                        onClick={() =>
                          setClientFeatureOverride(
                            c.id,
                            overrideModalFlag.key,
                            false
                          )
                        }
                        className={`px-2 py-1 rounded border text-[11px] ${
                          overrideVal === false
                            ? "bg-rose-600 text-white border-rose-600"
                            : "bg-white text-zinc-600 border-zinc-200"
                        }`}
                      >
                        Force Off
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SAModal>
    </div>
  );
}
