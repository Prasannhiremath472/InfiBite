"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  UserPlus,
  Building2,
  CheckCircle2,
  Store,
  Repeat,
  IndianRupee,
  TrendingUp,
  Clock,
  Sparkles,
  AlertCircle,
  Calendar,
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
import { InvoiceRecord, TimeRangeFilter } from "@/super-admin/types";
import {
  formatINRExact,
  formatDate,
  formatDateTime,
} from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";
import { InvoicePreviewModal } from "@/components/super-admin/ui/InvoicePreviewModal";

const TIME_FILTERS: { id: TimeRangeFilter; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "custom", label: "Custom range" },
];

const PLAN_COLORS = ["#52525B", "#064E3B", "#D97706", "#0284C7"];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
const DAY = 86_400_000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const monthKey = (iso: string) => iso.slice(0, 7);
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function periodOf(range: TimeRangeFilter, customStart: string, customEnd: string): { from: string; to: string } {
  const now = new Date();
  const to = isoDay(now);
  if (range === "custom") return { from: customStart || to, to: customEnd || to };
  const days = range === "today" ? 0 : range === "7d" ? 6 : range === "30d" ? 29 : 89;
  return { from: isoDay(new Date(now.getTime() - days * DAY)), to };
}

export default function SuperAdminDashboardPage() {
  const { db, currentUser } = useSuperAdmin();
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("30d");
  const [customStart, setCustomStart] = useState(() => isoDay(new Date(Date.now() - 29 * DAY)));
  const [customEnd, setCustomEnd] = useState(() => isoDay(new Date()));
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  const period = useMemo(() => periodOf(timeRange, customStart, customEnd), [timeRange, customStart, customEnd]);
  const inPeriod = (iso: string | null | undefined) => Boolean(iso) && iso!.slice(0, 10) >= period.from && iso!.slice(0, 10) <= period.to;

  const metrics = useMemo(() => {
    const activeClients = db.clients.filter((c) => c.status === "Active");
    const trialSubs = db.subscriptions.filter((s) => s.status === "Trialing");
    const activeSubs = db.subscriptions.filter((s) => s.status === "Active" || s.status === "Trialing");
    const billingSubs = db.subscriptions.filter((s) => s.status === "Active");
    const mrr = billingSubs.reduce((sum, s) => sum + s.effectiveMonthlyINR, 0);
    const pendingTotal = db.invoices
      .filter((i) => i.status === "Pending" || i.status === "Overdue")
      .reduce((sum, i) => sum + i.totalINR, 0);
    const collectedInPeriod = db.transactions
      .filter((t) => t.status === "Success" && inPeriod(t.createdAt))
      .reduce((sum, t) => sum + t.amountINR, 0);

    return {
      totalClients: db.clients.length,
      newClients: db.clients.filter((c) => inPeriod(c.createdAt)).length,
      activeClients: activeClients.length,
      totalVenues: db.venues.length,
      newVenues: db.venues.filter((v) => inPeriod(v.createdAt)).length,
      activeSubs: activeSubs.length,
      mrr,
      arr: mrr * 12,
      pendingTotal,
      pendingCount: db.invoices.filter((i) => i.status === "Pending" || i.status === "Overdue").length,
      trialCount: trialSubs.length,
      collectedInPeriod,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, period]);

  // Last six calendar months, built from real invoices, payments and client records
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
      return { key: d.toISOString().slice(0, 7), label: MONTH_LABELS[d.getUTCMonth()] };
    });
  }, []);

  const revenueSeries = useMemo(
    () =>
      months.map((m) => ({
        month: m.label,
        billed: Math.round(db.invoices.filter((i) => i.status !== "Draft" && monthKey(i.issueDate) === m.key).reduce((sum, i) => sum + i.totalINR, 0)),
        collected: Math.round(db.transactions.filter((t) => t.status === "Success" && monthKey(t.createdAt) === m.key).reduce((sum, t) => sum + t.amountINR, 0)),
      })),
    [db.invoices, db.transactions, months]
  );

  const collectedMoM = useMemo(() => {
    const cur = revenueSeries[revenueSeries.length - 1]?.collected ?? 0;
    const prev = revenueSeries[revenueSeries.length - 2]?.collected ?? 0;
    if (prev <= 0) return null;
    return Math.round(((cur - prev) / prev) * 1000) / 10;
  }, [revenueSeries]);

  const clientGrowthSeries = useMemo(
    () =>
      months.map((m) => ({
        month: m.label,
        newClients: db.clients.filter((c) => monthKey(c.createdAt) === m.key).length,
        total: db.clients.filter((c) => monthKey(c.createdAt) <= m.key).length,
      })),
    [db.clients, months]
  );

  const planDistribution = useMemo(() => {
    return db.plans.map((plan) => ({
      name: plan.name,
      value: db.subscriptions.filter((s) => s.planId === plan.id).length,
    }));
  }, [db.plans, db.subscriptions]);

  const kpiCards = [
    { label: "Total Clients", value: String(metrics.totalClients), note: `${metrics.newClients} new in selected period`, icon: Building2 },
    {
      label: "Active Clients",
      value: String(metrics.activeClients),
      note: `${Math.round((metrics.activeClients / Math.max(1, metrics.totalClients)) * 100)}% of all clients`,
      icon: CheckCircle2,
    },
    { label: "Total Venues", value: String(metrics.totalVenues), note: `${metrics.newVenues} new in selected period`, icon: Store },
    { label: "Active Subscriptions", value: String(metrics.activeSubs), note: "including active trials", icon: Repeat },
    { label: "Monthly Recurring (MRR)", value: formatINRExact(metrics.mrr), note: "paying subscriptions, excl. GST", icon: IndianRupee },
    { label: "Annual Recurring (ARR)", value: formatINRExact(metrics.arr), note: "MRR × 12", icon: TrendingUp },
    { label: "Pending Payments", value: formatINRExact(metrics.pendingTotal), note: `${metrics.pendingCount} open or overdue invoice${metrics.pendingCount === 1 ? "" : "s"}`, icon: Clock },
    { label: "Trial Accounts", value: String(metrics.trialCount), note: `${formatINRExact(metrics.collectedInPeriod)} collected in period`, icon: Sparkles },
  ];

  const recentClients = db.clients.slice(0, 5);
  const recentTxns = db.transactions.slice(0, 5);
  const recentLogs = db.auditLogs.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-zinc-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            {greeting()}, {currentUser?.name.split(" ")[0] ?? "there"}
          </h1>
          <p className="text-[13px] text-zinc-500 mt-0.5">
            Here&apos;s your platform overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Time Filter Bar */}
          <div className="inline-flex items-center bg-white border border-zinc-200 rounded-md p-0.5 shadow-2xs">
            {TIME_FILTERS.map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeRange(tf.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  timeRange === tf.id
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {timeRange === "custom" && (
            <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-md px-2 py-1">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              <SAInput
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-6 border-0 p-0 text-xs w-28 focus:ring-0"
              />
              <span className="text-xs text-zinc-400">–</span>
              <SAInput
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-6 border-0 p-0 text-xs w-28 focus:ring-0"
              />
            </div>
          )}

          <Link href="/super-admin/onboarding">
            <SAButton variant="primary" size="md">
              <UserPlus className="w-4 h-4" />
              <span>Add New Client</span>
            </SAButton>
          </Link>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <SACard key={kpi.label} className="p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">{kpi.label}</span>
                <div className="w-7 h-7 rounded-md bg-zinc-50 border border-zinc-200/70 flex items-center justify-center text-zinc-600">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">{kpi.value}</div>
                <p className="text-[11px] text-zinc-400 mt-1">{kpi.note}</p>
              </div>
            </SACard>
          );
        })}
      </div>

      {/* Charts Row: Revenue Overview + Client Growth + Subscription Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* A. Revenue Overview */}
        <SACard className="lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Revenue Overview
              </h2>
              <p className="text-xs text-zinc-500">
                Invoiced vs collected per month (INR)
              </p>
            </div>
            {collectedMoM !== null && (
              <SABadge variant={collectedMoM >= 0 ? "emerald" : "rose"}>
                {collectedMoM >= 0 ? "+" : ""}
                {collectedMoM}% collected MoM
              </SABadge>
            )}
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: "12px",
                    borderRadius: "8px",
                    borderColor: "#e4e4e7",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="billed"
                  name="Invoiced (₹)"
                  stroke="#064E3B"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected (₹)"
                  stroke="#0284c7"
                  fill="#e0f2fe"
                  strokeWidth={1.75}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SACard>

        {/* B. Client Growth */}
        <SACard className="lg:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Client Growth
              </h2>
              <p className="text-xs text-zinc-500">
                Total and newly onboarded clients per month
              </p>
            </div>
            <Link
              href="/super-admin/analytics"
              className="text-xs font-medium text-[#064E3B] hover:underline"
            >
              Details
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clientGrowthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: "12px",
                    borderRadius: "8px",
                    borderColor: "#e4e4e7",
                  }}
                />
                <Bar dataKey="total" name="Total clients" fill="#064E3B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="newClients" name="New onboarded" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SACard>

        {/* C. Subscription Distribution */}
        <SACard className="lg:col-span-3 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Subscription Distribution
            </h2>
            <p className="text-xs text-zinc-500">
              By SaaS plan tier
            </p>
          </div>

          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={planDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={66}
                  paddingAngle={3}
                >
                  {planDistribution.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PLAN_COLORS[idx % PLAN_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-zinc-100 text-xs">
            {planDistribution.map((item, idx) => (
              <div
                key={item.name}
                className="flex items-center justify-between"
              >
                <span className="flex items-center gap-2 text-zinc-700">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{
                      backgroundColor: PLAN_COLORS[idx % PLAN_COLORS.length],
                    }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {item.value} client{item.value === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </SACard>
      </div>

      {/* Bottom Tables & Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* D. Recent Client Onboarding */}
        <SACard noPadding className="xl:col-span-4 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Recent Client Onboarding
              </h2>
              <p className="text-xs text-zinc-500">Latest hospitality clients</p>
            </div>
            <Link
              href="/super-admin/clients"
              className="text-xs font-medium text-[#064E3B] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="divide-y divide-zinc-100">
            {recentClients.map((client) => {
              const sub = db.subscriptions.find((s) => s.clientId === client.id);
              return (
                <Link
                  key={client.id}
                  href={`/super-admin/clients/${client.id}`}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/80 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-zinc-900 truncate">
                      {client.businessName}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {client.businessType} · {formatDate(client.createdAt)} ·{" "}
                      <span className="font-medium text-zinc-700">
                        {sub?.planNameSnapshot ?? "Unassigned"}
                      </span>
                    </p>
                  </div>
                  <SABadge variant={statusBadgeVariant(client.onboardingStatus)}>
                    {client.onboardingStatus}
                  </SABadge>
                </Link>
              );
            })}
          </div>
        </SACard>

        {/* E. Recent Transactions */}
        <SACard noPadding className="xl:col-span-4 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Recent Transactions
              </h2>
              <p className="text-xs text-zinc-500">
                Manual ledger (gateway not connected)
              </p>
            </div>
            <Link
              href="/super-admin/billing"
              className="text-xs font-medium text-[#064E3B] hover:underline"
            >
              Billing
            </Link>
          </div>

          <div className="divide-y divide-zinc-100">
            {recentTxns.map((txn) => {
              const client = db.clients.find((c) => c.id === txn.clientId);
              const inv = db.invoices.find((i) => i.id === txn.invoiceId);
              return (
                <button
                  key={txn.id}
                  onClick={() => inv && setPreviewInvoice(inv)}
                  className="w-full text-left px-5 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/80 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-zinc-900 truncate">
                      {client?.businessName ?? txn.clientId}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      {txn.invoiceNumber} ·{" "}
                      <span className="font-sans">{txn.paymentMethod}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[13px] font-semibold text-zinc-900 tabular-nums">
                      {formatINRExact(txn.amountINR)}
                    </p>
                    <SABadge variant={statusBadgeVariant(txn.status)}>
                      {txn.status}
                    </SABadge>
                  </div>
                </button>
              );
            })}
          </div>
        </SACard>

        {/* F. Platform Activity */}
        <SACard noPadding className="xl:col-span-4 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Platform Activity
              </h2>
              <p className="text-xs text-zinc-500">
                Registrations, upgrades, venues & alerts
              </p>
            </div>
            <Link
              href="/super-admin/activity"
              className="text-xs font-medium text-[#064E3B] hover:underline"
            >
              Monitor
            </Link>
          </div>

          <div className="divide-y divide-zinc-100">
            {recentLogs.map((log) => (
              <div key={log.id} className="px-5 py-2.5 flex items-start gap-2.5">
                <div className="mt-1">
                  {log.event.toLowerCase().includes("suspended") ||
                  log.event.toLowerCase().includes("failed") ? (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  ) : (
                    <span className="block w-2 h-2 rounded-full bg-emerald-600 mt-0.5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-zinc-900 truncate">
                      {log.event}
                    </p>
                    <span className="text-[10px] text-zinc-400 shrink-0">
                      {formatDateTime(log.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                    {log.details}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </SACard>
      </div>

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
}
