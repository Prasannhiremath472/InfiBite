"use client";

import React, { useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  QrCode,
  Radio,
  Eye,
  Award,
  MessageSquare,
  Wifi,
  Gamepad2,
  Users,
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
import { HOURLY_ACTIVITY_DATA, DAILY_ENGAGEMENT_DATA } from "@/data/mockData";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function AnalyticsPage() {
  const {
    activeVenue,
    analyticsPeriod,
    setAnalyticsPeriod,
    analyticsData,
  } = useHospitalia();

  const [exporting, setExporting] = useState(false);

  const handleExportCSV = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      const csvContent =
        "data:text/csv;charset=utf-8," +
        "Day,QR Scans,NFC Taps,Total Interactions\n" +
        DAILY_ENGAGEMENT_DATA.map(
          (d) => `${d.day},${d.qr},${d.nfc},${d.total}`
        ).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Hospitalia-Analytics-${activeVenue.slug}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Analytics & Performance Insights
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Deep hospitality metrics across physical plaque scans, NFC taps, menu views, and customer actions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period Selector */}
          <div className="flex bg-white p-1 rounded-xl border border-zinc-200/80 shadow-sm text-xs">
            {(
              [
                { label: "Today", value: "today" },
                { label: "Last 7 Days", value: "last7Days" },
                { label: "Last 30 Days", value: "last30Days" },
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

          <Button
            variant="outline"
            size="sm"
            isLoading={exporting}
            onClick={handleExportCSV}
            className="text-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Primary Conversion Funnel Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Physical Scans</span>
            <QrCode className="w-4 h-4 text-[#064E3B]" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">
            {analyticsData.totalScans.toLocaleString()}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">
            +{analyticsData.scansDelta}% growth
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Unique Diners</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">
            {analyticsData.uniqueVisitors.toLocaleString()}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">
            +{analyticsData.visitorsDelta}% vs last period
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Menu Views</span>
            <Eye className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">
            {analyticsData.menuViews.toLocaleString()}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            ~2.9 dishes viewed / diner
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-medium">Loyalty Signups</span>
            <Award className="w-4 h-4 text-[#C5A059]" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">
            {analyticsData.loyaltySignups.toLocaleString()}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">
            17.3% conversion rate
          </span>
        </div>
      </div>

      {/* Row: Main Traffic Trend & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
          <h3 className="text-sm font-bold text-zinc-900 mb-1">
            Weekly Scan Volume Trend
          </h3>
          <p className="text-xs text-zinc-500 mb-4">
            Aggregated optical QR scans compared to direct NFC plaque taps
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DAILY_ENGAGEMENT_DATA}>
                <defs>
                  <linearGradient id="qrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#064E3B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#064E3B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  stroke="#A1A1AA"
                  fontSize={11}
                  tickLine={false}
                  padding={{ left: 12, right: 12 }}
                />
                <YAxis stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181B",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#064E3B"
                  strokeWidth={2}
                  fill="url(#qrGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
          <h3 className="text-sm font-bold text-zinc-900 mb-1">
            Diner Hourly Arrival Heatmap
          </h3>
          <p className="text-xs text-zinc-500 mb-4">
            Scans mapped by operating hours to optimize kitchen and barista shifts
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={HOURLY_ACTIVITY_DATA}>
                <XAxis dataKey="time" stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <YAxis stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#18181B",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="scans" fill="#064E3B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
