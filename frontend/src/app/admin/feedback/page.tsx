"use client";

import React, { useState } from "react";
import {
  MessageSquare,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Shield,
  Eye,
  Info,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { FeedbackItem } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Drawer } from "@/components/ui/Drawer";
import { formatDateUK, formatTimeUK } from "@/lib/utils";

export default function FeedbackPage() {
  const { activeVenue, activeVenueFeedback } = useHospitalia();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);

  const total = activeVenueFeedback.length;
  const scheduled = activeVenueFeedback.filter((f) => f.status === "Scheduled").length;
  const delivered = activeVenueFeedback.filter((f) => f.status === "Delivered").length;
  const pending = activeVenueFeedback.filter((f) => f.status === "Pending").length;

  const filteredFeedback = activeVenueFeedback.filter((f) => {
    const matchesSearch = f.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || f.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Honest Feedback Inbox
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            100% anonymous guest feedback delivered on a randomized 2–6 hour delay to protect on-shift staff.
          </p>
        </div>
      </div>

      {/* Delayed Delivery Protocol Explanation Banner */}
      <div className="bg-emerald-950 text-white p-5 rounded-2xl shadow-card flex items-start gap-3.5">
        <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <span className="font-bold text-emerald-200">
            Psychologically Safe Anonymous Delivery Protocol
          </span>
          <p className="text-emerald-100/80 leading-relaxed max-w-3xl">
            To eliminate social anxiety and prevent guests fearing retaliatory service while still dining, feedback submissions are strictly anonymized (table identifiers and guest identity stripped) and queued for a randomised 2 to 6-hour delay before arriving in this inbox.
          </p>
        </div>
      </div>

      {/* Status Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Total Submissions</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">{total}</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">Lifetime feedback</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">In Delayed Queue</span>
          <div className="text-2xl font-bold text-amber-700 mt-1 flex items-center gap-1.5">
            <span>{scheduled}</span>
            <Clock className="w-4 h-4 animate-spin text-amber-600" />
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">Delivering after delay</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Delivered to Management</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
            <span>{delivered}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">Reviewed & actioned</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Average Delay Window</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">3.5 hrs</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">Standard randomization</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-zinc-200/80 shadow-card">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search feedback notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            {["all", "Scheduled", "Delivered"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  statusFilter === s
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback List */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="divide-y divide-zinc-100">
          {filteredFeedback.map((fb) => (
            <div
              key={fb.id}
              onClick={() => setSelectedFeedback(fb)}
              className="p-5 hover:bg-zinc-50/60 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                    {fb.id.toUpperCase()}
                  </span>
                  <Badge
                    variant={
                      fb.status === "Delivered"
                        ? "emerald"
                        : fb.status === "Scheduled"
                        ? "amber"
                        : "default"
                    }
                  >
                    {fb.status}
                  </Badge>
                  {fb.hasPhoto && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded">
                      <ImageIcon className="w-3 h-3" />
                      <span>Photo</span>
                    </span>
                  )}
                  <span className="text-[11px] text-zinc-400">
                    Submitted: {formatDateUK(fb.submittedAt)} at {formatTimeUK(fb.submittedAt)}
                  </span>
                </div>

                <p className="text-xs text-zinc-800 leading-relaxed font-medium">
                  &ldquo;{fb.message}&rdquo;
                </p>
              </div>

              {/* Delivery Timer & CTA */}
              <div className="text-left sm:text-right shrink-0">
                <div className="flex items-center sm:justify-end gap-1.5 text-xs text-zinc-600 font-medium">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>
                    {fb.status === "Delivered"
                      ? "Delivered to inbox"
                      : `Delivery at ${formatTimeUK(fb.scheduledDeliveryTime)} (${fb.delayHours}h delay)`}
                  </span>
                </div>
                <span className="text-[10px] text-zinc-400">
                  Guest Identity: Redacted
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback Detail Drawer */}
      {selectedFeedback && (
        <Drawer
          isOpen={!!selectedFeedback}
          onClose={() => setSelectedFeedback(null)}
          title={`Feedback Submission • ${selectedFeedback.id.toUpperCase()}`}
          description={`Anonymously received for ${activeVenue.name}`}
          width="md"
        >
          <div className="space-y-6 text-xs">
            {/* Status Card */}
            <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-700">Delivery Status</span>
                <Badge
                  variant={
                    selectedFeedback.status === "Delivered"
                      ? "emerald"
                      : "amber"
                  }
                >
                  {selectedFeedback.status}
                </Badge>
              </div>

              <p className="text-[11px] text-zinc-500">
                Scheduled delivery time:{" "}
                <strong>
                  {formatDateUK(selectedFeedback.scheduledDeliveryTime)} at{" "}
                  {formatTimeUK(selectedFeedback.scheduledDeliveryTime)}
                </strong>{" "}
                ({selectedFeedback.delayHours}-hour buffer applied).
              </p>
            </div>

            {/* Guest Message */}
            <div className="space-y-2">
              <h4 className="font-bold text-zinc-900">Guest Message:</h4>
              <div className="p-4 bg-white rounded-2xl border border-zinc-200 text-zinc-800 leading-relaxed italic text-sm">
                &ldquo;{selectedFeedback.message}&rdquo;
              </div>
            </div>

            {/* Optional Photo Attachment */}
            {selectedFeedback.hasPhoto && selectedFeedback.photoUrl && (
              <div className="space-y-2">
                <h4 className="font-bold text-zinc-900">Guest Photo Attachment:</h4>
                <div className="rounded-2xl overflow-hidden border border-zinc-200 max-h-64">
                  <img
                    src={selectedFeedback.photoUrl}
                    alt="Guest attachment"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {/* Privacy Safeguard Note */}
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 space-y-1">
              <span className="font-bold block">UK Privacy Safeguard</span>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                Table coordinates and guest account profiles are completely disconnected from this record. This ensures uninhibited, candid feedback without compromising staff or customer relations.
              </p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
