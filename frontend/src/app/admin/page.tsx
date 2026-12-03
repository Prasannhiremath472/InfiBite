"use client";

import React from "react";
import Link from "next/link";
import {
  QrCode,
  Users,
  Eye,
  Award,
  MessageSquare,
  Star,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Radio,
  Calendar,
  Sparkles,
  ChevronRight,
  Utensils,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatINR } from "@/lib/utils";

export default function AdminDashboardPage() {
  const {
    activeVenue,
    venues,
    analyticsPeriod,
    setAnalyticsPeriod,
    analyticsData,
    hourlyData: HOURLY_ACTIVITY_DATA,
    dailyData: DAILY_ENGAGEMENT_DATA,
    activeVenueMenuItems,
    activeVenueFeedback,
    activeVenueMembers,
    activeVenuePlaques,
    currentUser,
  } = useHospitalia();

  const busiestHour = HOURLY_ACTIVITY_DATA.reduce<(typeof HOURLY_ACTIVITY_DATA)[number] | null>(
    (best, h) => (!best || h.scans > best.scans ? h : best),
    null
  );

  const recentActivity = [
    ...activeVenueMembers.map((m) => ({
      id: `m-${m.id}`,
      at: m.registeredAt,
      event: "Loyalty sign-up",
      detail: `${m.name} joined the stamp club.`,
      badge: "Loyalty",
      badgeVariant: "amber" as const,
    })),
    ...activeVenueFeedback.map((f) => ({
      id: `f-${f.id}`,
      at: f.submittedAt,
      event: "Feedback received",
      detail: f.message,
      badge: "Feedback",
      badgeVariant: "purple" as const,
    })),
  ]
    .sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
    .slice(0, 6);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Metrics configurations
  const kpiCards = [
    {
      title: "Total QR Scans",
      value: analyticsData.totalScans.toLocaleString(),
      delta: analyticsData.scansDelta,
      icon: QrCode,
      sparkColor: "#3E2723",
      href: "/admin/plaques",
    },
    {
      title: "Unique Visitors",
      value: analyticsData.uniqueVisitors.toLocaleString(),
      delta: analyticsData.visitorsDelta,
      icon: Users,
      sparkColor: "#5D4037",
      href: "/admin/analytics",
    },
    {
      title: "Digital Menu Views",
      value: analyticsData.menuViews.toLocaleString(),
      delta: analyticsData.menuViewsDelta,
      icon: Eye,
      sparkColor: "#8D6E63",
      href: "/admin/menu",
    },
    {
      title: "Loyalty Signups",
      value: analyticsData.loyaltySignups.toLocaleString(),
      delta: analyticsData.loyaltyDelta,
      icon: Award,
      sparkColor: "#D97706",
      href: "/admin/members",
    },
    {
      title: "Feedback Received",
      value: analyticsData.feedbackReceived.toLocaleString(),
      delta: analyticsData.feedbackDelta,
      icon: MessageSquare,
      sparkColor: "#6366F1",
      href: "/admin/feedback",
    },
    {
      title: "Google Review Clicks",
      value: analyticsData.reviewClicks.toLocaleString(),
      delta: analyticsData.reviewClicksDelta,
      icon: Star,
      sparkColor: "#EAB308",
      href: "/admin/google-reviews",
    },
  ];

  // Pie chart data for QR vs NFC
  const engagementSources = [
    { name: "QR Camera Scans", value: analyticsData.qrVsNfc.qr, color: "#064E3B" },
    { name: "NFC Plaque Taps", value: analyticsData.qrVsNfc.nfc, color: "#C5A059" },
  ];

  const totalInteractions = analyticsData.qrVsNfc.qr + analyticsData.qrVsNfc.nfc;
  const nfcRatio = Math.round((analyticsData.qrVsNfc.nfc / totalInteractions) * 100);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              {greeting}, {currentUser?.name.split(" ")[0] ?? ""}
            </h1>
            <span className="text-xl">☕</span>
          </div>
          <p className="text-sm text-zinc-500 mt-1">
            Here&apos;s what&apos;s happening across your venues today in{" "}
            <span className="font-semibold text-zinc-800">{activeVenue.name}</span>.
          </p>
        </div>

        {/* Date Filter & Quick Actions */}
        <div className="flex items-center gap-3">
          <div className="flex bg-white p-1 rounded-xl border border-zinc-200/80 shadow-sm text-xs">
            {(
              [
                { label: "Today", value: "today" },
                { label: "7 Days", value: "last7Days" },
                { label: "30 Days", value: "last30Days" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setAnalyticsPeriod(opt.value)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  analyticsPeriod === opt.value
                    ? "bg-[#064E3B] text-white shadow-sm font-semibold"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <a
            href={`/v/${activeVenue.slug}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex"
          >
            <Button variant="outline" size="sm" className="text-xs">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Guest View</span>
            </Button>
          </a>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          const isPositive = kpi.delta >= 0;

          return (
            <Link
              key={kpi.title}
              href={kpi.href}
              className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-card hover:shadow-elevated transition-all group relative overflow-hidden"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium truncate">{kpi.title}</span>
                <div className="p-1.5 rounded-lg bg-zinc-50 text-zinc-600 group-hover:bg-emerald-50 group-hover:text-[#064E3B] transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="mt-3">
                <div className="text-xl font-bold tracking-tight text-zinc-900">
                  {kpi.value}
                </div>
                <div className="flex items-center gap-1 mt-1 text-[11px] font-medium">
                  {isPositive ? (
                    <span className="text-emerald-700 flex items-center">
                      <ArrowUpRight className="w-3 h-3" />
                      +{kpi.delta}%
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center">
                      <ArrowDownRight className="w-3 h-3" />
                      {kpi.delta}%
                    </span>
                  )}
                  <span className="text-zinc-400 font-normal">vs prev.</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Analytics Row 1: Guest Engagement & Hourly Traffic */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section 1: Guest Engagement Overview */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 tracking-tight">
                Guest Engagement Overview
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Daily scans and visitor interactions across the active period
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#3E2723]" />
                <span className="text-zinc-600 font-medium">QR Scans</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#C5A059]" />
                <span className="text-zinc-600 font-medium">NFC Taps</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={DAILY_ENGAGEMENT_DATA}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorQr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3E2723" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3E2723" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorNfc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A059" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#C5A059" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  stroke="#A1A1AA"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  padding={{ left: 12, right: 12 }}
                />
                <YAxis
                  stroke="#A1A1AA"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181B",
                    borderRadius: "12px",
                    border: "none",
                    color: "#FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="qr"
                  name="QR Scans"
                  stroke="#3E2723"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorQr)"
                />
                <Area
                  type="monotone"
                  dataKey="nfc"
                  name="NFC Taps"
                  stroke="#C5A059"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorNfc)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Section 2: Hourly Activity Chart */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-zinc-900 tracking-tight">
                Peak Guest Traffic
              </h3>
              <Badge variant="emerald">Live Today</Badge>
            </div>
            <p className="text-xs text-zinc-500 mb-4">
              Hourly scans indicate lunchtime peak between 12:00 and 14:00
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={HOURLY_ACTIVITY_DATA}
                margin={{ top: 10, right: 0, left: -25, bottom: 0 }}
              >
                <XAxis
                  dataKey="time"
                  stroke="#A1A1AA"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#A1A1AA"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F4F4F5" }}
                  contentStyle={{
                    backgroundColor: "#18181B",
                    borderRadius: "12px",
                    border: "none",
                    color: "#FFFFFF",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="scans"
                  name="Scans"
                  fill="#064E3B"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-600">
            <span>
              {busiestHour && busiestHour.scans > 0
                ? `Busiest hour: ${busiestHour.time} (${busiestHour.scans} scan${busiestHour.scans === 1 ? "" : "s"})`
                : "No scans recorded yet today"}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Top Venues, Engagement Sources, Popular Menu Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section 3: Top Performing Venues */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 tracking-tight">
                Top Performing Venues
              </h3>
              <p className="text-xs text-zinc-500">
                Cross-venue volume and satisfaction scores
              </p>
            </div>
            <Link
              href="/admin/venues"
              className="text-xs font-semibold text-[#064E3B] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-3.5">
            {venues.map((v, i) => (
              <div
                key={v.id}
                className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:border-zinc-200 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-zinc-400 w-4">
                    #{i + 1}
                  </span>
                  <img
                    src={v.logo}
                    alt={v.name}
                    className="w-9 h-9 rounded-xl object-cover border border-zinc-200"
                  />
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-900 leading-tight">
                      {v.name}
                    </h4>
                    <p className="text-[10px] text-zinc-400">
                      {v.city} • {v.venueType}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold text-zinc-800">
                    ★ {v.rating}
                  </div>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    {v.reviewCount} reviews
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Engagement Sources (QR vs NFC Plaque Taps) */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-zinc-900 tracking-tight">
                Engagement Technology
              </h3>
              <Badge variant="amber">NFC Tap Rate: {nfcRatio}%</Badge>
            </div>
            <p className="text-xs text-zinc-500 mb-2">
              Ratio of camera optical scans vs direct physical NFC taps
            </p>
          </div>

          <div className="h-44 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={engagementSources}
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {engagementSources.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181B",
                    borderRadius: "10px",
                    color: "#FFFFFF",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <Radio className="w-5 h-5 text-[#064E3B]" />
              <span className="text-xs font-bold text-zinc-800 mt-0.5">
                {totalInteractions.toLocaleString()}
              </span>
              <span className="text-[9px] text-zinc-400">Total Taps</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-100 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#064E3B]" />
                <span className="text-zinc-600">QR Code Camera Scans</span>
              </div>
              <span className="font-semibold text-zinc-900">
                {analyticsData.qrVsNfc.qr} ({100 - nfcRatio}%)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#C5A059]" />
                <span className="text-zinc-600">Physical NFC Plaque Taps</span>
              </div>
              <span className="font-semibold text-zinc-900">
                {analyticsData.qrVsNfc.nfc} ({nfcRatio}%)
              </span>
            </div>
          </div>
        </div>

        {/* Section 5: Popular Menu Items */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 tracking-tight">
                Popular Menu Items
              </h3>
              <p className="text-xs text-zinc-500">
                Most viewed dishes & hot drinks
              </p>
            </div>
            <Link
              href="/admin/menu/items"
              className="text-xs font-semibold text-[#064E3B] hover:underline"
            >
              Menu items
            </Link>
          </div>

          <div className="space-y-3">
            {activeVenueMenuItems.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-10 h-10 rounded-xl object-cover border border-zinc-100"
                  />
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-900 line-clamp-1">
                      {item.name}
                    </h4>
                    <span className="text-[10px] text-zinc-400">
                      {item.subCategory} • {formatINR(item.price)}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-zinc-800">
                    {item.viewsCount.toLocaleString()}
                  </span>
                  <p className="text-[10px] text-zinc-400">views</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Recent guest activity (real sign-ups and feedback) */}
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-zinc-900 tracking-tight">Recent Guest Activity</h3>
          <p className="text-xs text-zinc-500">Latest loyalty sign-ups and feedback for this venue</p>
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            Nothing yet. Sign-ups and feedback appear here as guests scan your QR codes.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentActivity.map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-900">{act.event}</span>
                      <Badge variant={act.badgeVariant} size="sm">
                        {act.badge}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{act.detail}</p>
                  </div>
                </div>
                <span className="text-xs text-zinc-400 shrink-0">{new Date(act.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
