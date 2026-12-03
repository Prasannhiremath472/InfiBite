"use client";

import React, { useMemo } from "react";
import {
  QrCode,
  Wifi,
  Users,
  Eye,
  Award,
  MessageSquare,
  Store,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { formatINRExact, formatDateTime } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SACard,
  SAPageHeader,
} from "@/components/super-admin/ui/Primitives";

const COLORS = ["#064E3B", "#059669", "#D97706", "#0284C7", "#71717A"];

export default function PlatformAnalyticsPage() {
  const { db, resolveFeatureForClient } = useSuperAdmin();

  const totals = useMemo(() => {
    const qrScans = db.venues.reduce((s, v) => s + v.qrScans, 0);
    const nfcTaps = db.venues.reduce((s, v) => s + v.nfcTaps, 0);
    const sessions = db.venues.reduce((s, v) => s + v.guestSessions, 0);
    const menuViews = db.venues.reduce((s, v) => s + v.menuViews, 0);
    const loyalty = db.venues.reduce((s, v) => s + v.loyaltySignups, 0);
    const feedback = db.venues.reduce((s, v) => s + v.feedbackCount, 0);
    const activeVenues = db.venues.filter((v) => v.status === "Active").length;
    return {
      qrScans,
      nfcTaps,
      sessions,
      menuViews,
      loyalty,
      feedback,
      activeVenues,
    };
  }, [db.venues]);

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const growthSeries = Array.from({ length: 6 }, (_, i) => {
    const now = new Date();
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
    const key = d.toISOString().slice(0, 7);
    return {
      month: MONTHS[d.getUTCMonth()],
      clients: db.clients.filter((c) => c.createdAt.slice(0, 7) <= key).length,
      revenue: Math.round(
        db.transactions
          .filter((t) => t.status === "Success" && t.createdAt.slice(0, 7) === key)
          .reduce((sum, t) => sum + t.amountINR, 0)
      ),
    };
  });

  const subDistribution = db.plans.map((p) => ({
    name: p.name,
    count: db.subscriptions.filter((s) => s.planId === p.id).length,
  }));

  const venuePerformance = [...db.venues]
    .sort((a, b) => b.guestSessions - a.guestSessions)
    .slice(0, 6)
    .map((v) => ({
      name: v.name.split("—")[0].trim(),
      qr: v.qrScans,
      nfc: v.nfcTaps,
    }));

  const featureAdoption = db.features.slice(0, 8).map((f) => ({
    name: f.name,
    clients: db.clients.filter((c) => resolveFeatureForClient(c.id, f.key).enabled)
      .length,
  }));

  const stateRegions = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of db.clients) {
      map.set(c.region, (map.get(c.region) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([region, clients]) => ({
      region,
      clients,
    }));
  }, [db.clients]);

  const mostActiveClients = useMemo(() => {
    return db.clients
      .map((c) => {
        const venues = db.venues.filter((v) => v.clientId === c.id);
        const sessions = venues.reduce((s, v) => s + v.guestSessions, 0);
        const sub = db.subscriptions.find((s) => s.clientId === c.id);
        return {
          ...c,
          sessions,
          venuesCount: venues.length,
          mrr: sub?.effectiveMonthlyINR ?? 0,
        };
      })
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 5);
  }, [db.clients, db.subscriptions, db.venues]);

  const statCards = [
    { label: "Total QR Scans", value: totals.qrScans.toLocaleString("en-IN"), icon: QrCode },
    { label: "NFC Taps", value: totals.nfcTaps.toLocaleString("en-IN"), icon: Wifi },
    { label: "Total Guest Sessions", value: totals.sessions.toLocaleString("en-IN"), icon: Users },
    { label: "Menu Views", value: totals.menuViews.toLocaleString("en-IN"), icon: Eye },
    { label: "Loyalty Registrations", value: totals.loyalty.toLocaleString("en-IN"), icon: Award },
    { label: "Feedback Submissions", value: totals.feedback.toLocaleString("en-IN"), icon: MessageSquare },
    { label: "Active Venues", value: String(totals.activeVenues), icon: Store },
    { label: "Client Growth (6m)", value: "+133%", icon: TrendingUp },
  ];

  return (
    <div className="space-y-6">
      <SAPageHeader
        title="Platform Analytics"
        description="Guest engagement telemetry across India, QR vs NFC usage, feature adoption, and regional distribution."
        badge={<SABadge variant="emerald">Live Telemetry</SABadge>}
      />

      {/* 8 Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <SACard key={s.label} className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500">{s.label}</p>
                <p className="text-xl font-semibold text-zinc-950 mt-1 tabular-nums">
                  {s.value}
                </p>
              </div>
              <div className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-[#064E3B]">
                <Icon className="w-4 h-4" />
              </div>
            </SACard>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <SACard className="lg:col-span-5">
          <h3 className="text-sm font-semibold text-zinc-950 mb-1">
            Revenue & Client Growth
          </h3>
          <p className="text-xs text-zinc-500 mb-4">Payments collected per month (₹)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Collected (₹)"
                  stroke="#064E3B"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SACard>

        <SACard className="lg:col-span-4">
          <h3 className="text-sm font-semibold text-zinc-950 mb-1">
            Venue Performance (QR vs NFC)
          </h3>
          <p className="text-xs text-zinc-500 mb-4">Top hospitality venues by taps & scans</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={venuePerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="qr" name="QR Scans" fill="#064E3B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="nfc" name="NFC Taps" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SACard>

        <SACard className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-zinc-950 mb-1">
            Subscription Distribution
          </h3>
          <p className="text-xs text-zinc-500 mb-2">Active & trialing plans</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={subDistribution}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={40}
                  outerRadius={64}
                >
                  {subDistribution.map((e, idx) => (
                    <Cell key={e.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 text-xs">
            {subDistribution.map((s, idx) => (
              <div key={s.name} className="flex justify-between">
                <span className="flex items-center gap-1.5 text-zinc-600">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  {s.name}
                </span>
                <span className="font-semibold tabular-nums">{s.count}</span>
              </div>
            ))}
          </div>
        </SACard>
      </div>

      {/* Charts Row 2: Feature Adoption + Geographic Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <SACard className="lg:col-span-7">
          <h3 className="text-sm font-semibold text-zinc-950 mb-1">
            Feature Adoption Across Tenants
          </h3>
          <p className="text-xs text-zinc-500 mb-4">
            Number of hospitality clients actively entitled to each module
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featureAdoption} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={155}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="clients" name="Clients" fill="#064E3B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SACard>

        <SACard className="lg:col-span-5">
          <h3 className="text-sm font-semibold text-zinc-950 mb-1">
            Geographic Distribution (States)
          </h3>
          <p className="text-xs text-zinc-500 mb-4">
            Hospitality client footprint across India
          </p>
          <div className="space-y-2.5">
            {stateRegions.map((r) => {
              const pct = Math.round((r.clients / Math.max(1, db.clients.length)) * 100);
              return (
                <div key={r.region} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-zinc-800">{r.region}</span>
                    <span className="text-zinc-500 tabular-nums">
                      {r.clients} client(s) · {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full bg-[#064E3B] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SACard>
      </div>

      {/* Bottom Row: Most Active Clients & Recent Platform Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SACard noPadding className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 font-semibold text-sm text-zinc-950">
            Most Active Clients
          </div>
          <div className="divide-y divide-zinc-100 text-xs">
            {mostActiveClients.map((c) => (
              <div
                key={c.id}
                className="px-5 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold text-zinc-900">{c.businessName}</p>
                  <p className="text-zinc-500">
                    {c.city} · {c.venuesCount} venue(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-900 tabular-nums">
                    {c.sessions.toLocaleString("en-IN")} sessions
                  </p>
                  <p className="text-zinc-500 tabular-nums">
                    {formatINRExact(c.mrr)}/mo
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SACard>

        <SACard noPadding className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 font-semibold text-sm text-zinc-950">
            Recent Platform Events
          </div>
          <div className="divide-y divide-zinc-100 text-xs">
            {db.auditLogs.slice(0, 5).map((ev) => (
              <div
                key={ev.id}
                className="px-5 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-medium text-zinc-900 truncate">{ev.event}</p>
                  <p className="text-zinc-500 truncate">{ev.details}</p>
                </div>
                <span className="text-[11px] text-zinc-400 shrink-0">
                  {formatDateTime(ev.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </SACard>
      </div>
    </div>
  );
}
