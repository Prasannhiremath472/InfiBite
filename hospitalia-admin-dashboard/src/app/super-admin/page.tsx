"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  UserPlus,
  Building2,
  CheckCircle2,
  Store,
  Repeat,
  PoundSterling,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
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
  LineChart,
  Line,
} from "recharts";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { InvoiceRecord, TimeRangeFilter } from "@/super-admin/types";
import {
  formatGBPExact,
  formatUKDate,
  formatUKDateTime,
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

export default function SuperAdminDashboardPage() {
  const { db } = useSuperAdmin();
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("30d");
  const [customStart, setCustomStart] = useState("2026-10-01");
  const [customEnd, setCustomEnd] = useState("2026-11-30");
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  const metrics = useMemo(() => {
    const activeClients = db.clients.filter((c) => c.status === "Active");
    const trialClients = db.clients.filter((c) => c.status === "Trial");
    const activeSubs = db.subscriptions.filter(
      (s) => s.status === "Active" || s.status === "Trialing"
    );
    const billingSubs = db.subscriptions.filter((s) => s.status === "Active");
    const mrr = billingSubs.reduce((sum, s) => sum + s.effectiveMonthlyGBP, 0);
    const arr = mrr * 12;
    const pendingTotal = db.invoices
      .filter((i) => i.status === "Pending" || i.status === "Overdue")
      .reduce((sum, i) => sum + i.totalGBP, 0);

    const mult =
      timeRange === "today"
        ? 0.6
        : timeRange === "7d"
          ? 0.85
          : timeRange === "90d"
            ? 1.45
            : 1;

    return {
      totalClients: db.clients.length,
      activeClients: activeClients.length,
      totalVenues: db.venues.length,
      activeSubs: activeSubs.length,
      mrr,
      arr,
      pendingTotal,
      trialCount: trialClients.length,
      mult,
    };
  }, [db, timeRange]);

  const revenueSeries = useMemo(() => {
    const base = [
      { month: "Jun", mrr: 410, collected: 482, growth: 8.2 },
      { month: "Jul", mrr: 529, collected: 615, growth: 12.1 },
      { month: "Aug", mrr: 648, collected: 742, growth: 14.8 },
      { month: "Sep", mrr: 697, collected: 812, growth: 7.6 },
      { month: "Oct", mrr: 746, collected: 890, growth: 7.0 },
      {
        month: "Nov",
        mrr: Math.round(metrics.mrr),
        collected: Math.round(
          db.transactions
            .filter((t) => t.status === "Paid")
            .reduce((s, t) => s + t.amountGBP, 0) / 3
        ),
        growth: 11.4,
      },
    ];
    return timeRange === "7d" || timeRange === "today" ? base.slice(-4) : base;
  }, [db.transactions, metrics.mrr, timeRange]);

  const clientGrowthSeries = useMemo(
    () => [
      { month: "Jun", newClients: 2, active: 3, inactive: 0 },
      { month: "Jul", newClients: 1, active: 4, inactive: 0 },
      { month: "Aug", newClients: 1, active: 5, inactive: 0 },
      { month: "Sep", newClients: 1, active: 5, inactive: 0 },
      { month: "Oct", newClients: 1, active: 6, inactive: 1 },
      {
        month: "Nov",
        newClients: Math.max(1, db.clients.length - 5),
        active: metrics.activeClients + metrics.trialCount,
        inactive: db.clients.filter(
          (c) => c.status === "Suspended" || c.status === "Cancelled"
        ).length,
      },
    ],
    [db.clients, metrics.activeClients, metrics.trialCount]
  );

  const planDistribution = useMemo(() => {
    return db.plans.map((plan) => ({
      name: plan.name,
      value: db.subscriptions.filter((s) => s.planId === plan.id).length,
    }));
  }, [db.plans, db.subscriptions]);

  const kpiCards = [
    {
      label: "Total Clients",
      value: String(metrics.totalClients),
      delta: "+16.7%",
      positive: true,
      compare: `vs ${Math.max(1, metrics.totalClients - 1)} prev period`,
      icon: Building2,
      spark: [3, 4, 4, 5, 6, metrics.totalClients],
    },
    {
      label: "Active Clients",
      value: String(metrics.activeClients),
      delta: "+12.4%",
      positive: true,
      compare: `${Math.round((metrics.activeClients / Math.max(1, metrics.totalClients)) * 100)}% of estate`,
      icon: CheckCircle2,
      spark: [2, 3, 4, 4, 5, metrics.activeClients],
    },
    {
      label: "Total Venues",
      value: String(metrics.totalVenues),
      delta: "+25.0%",
      positive: true,
      compare: `vs ${Math.max(1, metrics.totalVenues - 2)} prev period`,
      icon: Store,
      spark: [4, 5, 7, 8, 9, metrics.totalVenues],
    },
    {
      label: "Active Subscriptions",
      value: String(metrics.activeSubs),
      delta: "+14.2%",
      positive: true,
      compare: "incl. active trials",
      icon: Repeat,
      spark: [3, 4, 4, 5, 5, metrics.activeSubs],
    },
    {
      label: "Monthly Recurring (MRR)",
      value: formatGBPExact(metrics.mrr),
      delta: "+11.4%",
      positive: true,
      compare: "excl. UK VAT",
      icon: PoundSterling,
      spark: [410, 529, 648, 697, 746, metrics.mrr],
    },
    {
      label: "Annual Recurring (ARR)",
      value: formatGBPExact(metrics.arr),
      delta: "+11.4%",
      positive: true,
      compare: "annualised run-rate",
      icon: TrendingUp,
      spark: [4920, 6348, 7776, 8364, 8952, metrics.arr],
    },
    {
      label: "Pending Payments",
      value: formatGBPExact(metrics.pendingTotal),
      delta: "-8.2%",
      positive: true,
      compare: "open & overdue invoices",
      icon: Clock,
      spark: [260, 220, 190, 240, 210, metrics.pendingTotal],
    },
    {
      label: "Trial Accounts",
      value: String(metrics.trialCount),
      delta: "+1 new",
      positive: true,
      compare: "14–30 day trials",
      icon: Sparkles,
      spark: [1, 2, 1, 2, 1, metrics.trialCount],
    },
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
            Good morning, Admin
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
          const sparkData = kpi.spark.map((v, i) => ({ i, v }));
          return (
            <SACard key={kpi.label} className="p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">
                  {kpi.label}
                </span>
                <div className="w-7 h-7 rounded-md bg-zinc-50 border border-zinc-200/70 flex items-center justify-center text-zinc-600">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-2.5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
                    {kpi.value}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`inline-flex items-center text-[11px] font-medium ${
                        kpi.positive ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {kpi.positive ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {kpi.delta}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {kpi.compare}
                    </span>
                  </div>
                </div>

                {/* Mini Sparkline */}
                <div className="w-20 h-10 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sparkData}>
                      <Line
                        type="monotone"
                        dataKey="v"
                        stroke="#064E3B"
                        strokeWidth={1.75}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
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
                MRR vs payment collections (GBP)
              </p>
            </div>
            <SABadge variant="emerald">+11.4% MoM</SABadge>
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
                  tickFormatter={(v) => `£${v}`}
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
                  dataKey="mrr"
                  name="MRR (£)"
                  stroke="#064E3B"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected (£)"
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
                Active vs inactive hospitality accounts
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
                <Bar
                  dataKey="active"
                  name="Active / Trial"
                  fill="#064E3B"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="newClients"
                  name="New Onboarded"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="inactive"
                  name="Suspended / Cancelled"
                  fill="#e11d48"
                  radius={[4, 4, 0, 0]}
                />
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
              <p className="text-xs text-zinc-500">Latest UK hospitality tenants</p>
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
                      {client.businessType} · {formatUKDate(client.createdAt)} ·{" "}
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
                Demo ledger (live gateway disconnected)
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
                      {formatGBPExact(txn.amountGBP)}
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
                      {formatUKDateTime(log.timestamp)}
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
