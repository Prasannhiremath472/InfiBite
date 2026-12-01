"use client";

import React, { useMemo, useState } from "react";
import { Search, Activity } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SACard,
  SAInput,
  SAPageHeader,
  SASelect,
} from "@/components/super-admin/ui/Primitives";

export default function ActivityMonitoringPage() {
  const { db } = useSuperAdmin();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [dateFrom, setDateFrom] = useState("");

  const filtered = useMemo(() => {
    return db.auditLogs.filter((l) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          l.event.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          (l.clientName ?? "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (category !== "All" && l.category !== category) return false;
      if (dateFrom && l.timestamp.slice(0, 10) < dateFrom) return false;
      return true;
    });
  }, [category, dateFrom, db.auditLogs, search]);

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Activity Monitoring"
        description="Real-time operational stream of onboardings, plan upgrades, venue additions, and account actions."
        badge={
          <SABadge variant="emerald" dot>
            {filtered.length} Events
          </SABadge>
        }
      />

      <SACard className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, actors, or clients..."
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SASelect
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-44 h-8 text-xs"
            >
              {[
                "All",
                "Onboarding",
                "Subscription",
                "Client",
                "Venue",
                "Feature",
                "Billing",
                "Admin",
                "System",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SASelect>

            <SAInput
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-40 h-8 text-xs"
            />
          </div>
        </div>
      </SACard>

      <SACard noPadding className="divide-y divide-zinc-100">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-zinc-50/70"
          >
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-600 shrink-0 mt-0.5">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold text-zinc-950">
                    {item.event}
                  </span>
                  <SABadge variant="outline">{item.category}</SABadge>
                  {item.clientName && (
                    <SABadge variant="emerald">{item.clientName}</SABadge>
                  )}
                </div>
                <p className="text-xs text-zinc-600 mt-0.5">{item.details}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Actor: {item.actorName} ({item.actorRole}) · Entity:{" "}
                  <span className="font-mono">
                    {item.entityType}/{item.entityId}
                  </span>{" "}
                  · IP: {item.ipPlaceholder}
                </p>
              </div>
            </div>
            <span className="text-xs text-zinc-500 tabular-nums shrink-0">
              {formatUKDateTime(item.timestamp)}
            </span>
          </div>
        ))}
      </SACard>
    </div>
  );
}
