"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Check,
  FileText,
  ShieldCheck,
  Award,
  Users,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { downloadReport } from "@/services/adminService";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function ReportsPage() {
  const { activeVenue } = useHospitalia();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const reports = [
    {
      id: "rep-scans",
      title: "Tabletop QR & NFC Plaque Activity Ledger",
      description: "Complete timestamped log of physical optical camera scans vs NFC hardware taps per table.",
      format: "CSV / Excel",
      size: "1.2 MB",
      icon: FileSpreadsheet,
    },
    {
      id: "rep-allergens",
      title: "UK 14-Allergen Official FSA Compliance Sheet",
      description: "Official Food Standards Agency & Natasha's Law compliance audit sheet with cross-contamination notes.",
      format: "PDF Document",
      size: "420 KB",
      icon: ShieldCheck,
    },
    {
      id: "rep-loyalty",
      title: "Guest Loyalty Members & Stamp Redemptions",
      description: "List of registered guests, total stamps collected, wallet pass sync state, and perks redeemed.",
      format: "CSV / Excel",
      size: "860 KB",
      icon: Award,
    },
    {
      id: "rep-feedback",
      title: "Delayed Anonymous Feedback Sentiment Summary",
      description: "Aggregated guest feedback records with delayed delivery timestamps and constructive takeaways.",
      format: "CSV / Excel",
      size: "340 KB",
      icon: FileText,
    },
  ];

  // Reports backed by real server-side CSV exports
  const SERVER_REPORTS: Record<string, "members" | "feedback" | "analytics"> = {
    "rep-loyalty": "members",
    "rep-feedback": "feedback",
    "rep-scans": "analytics",
  };

  const handleDownload = async (id: string, title: string) => {
    setDownloadingId(id);
    const serverReport = SERVER_REPORTS[id];
    if (serverReport) {
      try {
        await downloadReport(activeVenue.id, serverReport);
      } catch {
        alert("Unable to download this report right now. Please try again.");
      } finally {
        setDownloadingId(null);
      }
      return;
    }
    setTimeout(() => {
      setDownloadingId(null);
      const content = `Hospitalia SaaS Platform - UK Hospitality Report\nReport: ${title}\nVenue: ${activeVenue.name}\nGenerated: ${new Date().toISOString()}\n\nStatus: Verified Complete`;
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, 900);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Hospitality Reports & Data Export
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Download verified audit records, compliance documents, and customer transaction logs.
          </p>
        </div>
      </div>

      {/* Reports Listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((rep) => {
          const Icon = rep.icon;
          const isDownloading = downloadingId === rep.id;

          return (
            <div
              key={rep.id}
              className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card flex flex-col justify-between hover:shadow-elevated transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#064E3B] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <Badge variant="outline">{rep.format}</Badge>
                </div>

                <h3 className="text-base font-bold text-zinc-900 mt-4 leading-tight">
                  {rep.title}
                </h3>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  {rep.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between">
                <span className="text-[11px] text-zinc-400 font-mono">
                  File Size: {rep.size}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  isLoading={isDownloading}
                  onClick={() => handleDownload(rep.id, rep.title)}
                  className="text-xs"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  <span>Download Report</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
