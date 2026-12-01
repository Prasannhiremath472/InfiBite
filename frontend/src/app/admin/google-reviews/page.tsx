"use client";

import React, { useState } from "react";
import {
  Star,
  ExternalLink,
  Save,
  Check,
  TrendingUp,
  QrCode,
  Sparkles,
  Link as LinkIcon,
  MousePointerClick,
  Share2,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";

export default function GoogleReviewsPage() {
  const { activeVenue, updateVenue, analyticsData } = useHospitalia();

  const [reviewUrl, setReviewUrl] = useState(activeVenue.googleReviewUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      googleReviewUrl: reviewUrl,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Google Reviews & Social Proof
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Drive verified 5-star customer ratings by routing happy diners directly to your Google Business Profile.
          </p>
        </div>

        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
              <span>Saved URL</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5" />
              <span>Save Review Link</span>
            </>
          )}
        </Button>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Google Review Clicks</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1 flex items-center gap-2">
            <span>{analyticsData.reviewClicks}</span>
            <MousePointerClick className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
            +{analyticsData.reviewClicksDelta}% vs prev.
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Official Rating</span>
          <div className="text-2xl font-bold text-amber-600 mt-1 flex items-center gap-1.5">
            <span>★ {activeVenue.rating}</span>
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            {activeVenue.reviewCount} verified reviews
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Conversion Rate</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">11.4%</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Scans converting to clicks
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Google Business Profile</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1">Connected</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Direct deep-link active
          </span>
        </div>
      </div>

      {/* Main Grid: Review Link & QR Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Review Link Configuration Card */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Google Business Profile Deep Link
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Direct Google Maps Review URL *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={reviewUrl}
                    onChange={(e) => setReviewUrl(e.target.value)}
                    className="flex-1 px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                  <a
                    href={reviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors flex items-center justify-center shrink-0"
                    title="Test link destination"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
                <span className="text-[10px] text-zinc-400 mt-1 block">
                  Find your link in Google Business Profile → &quot;Ask for reviews&quot; → Copy short URL.
                </span>
              </div>

              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="font-bold text-zinc-800">
                    Smart Reputation Shield Logic
                  </span>
                </div>
                <p className="text-zinc-600 leading-relaxed text-[11px]">
                  Hospitalia presents a warm prompt on the guest hub. Guests who feel delighted are seamlessly directed to your official Google Review page to boost local SEO. Guests with constructive suggestions are guided to the anonymous delayed feedback inbox.
                </p>
              </div>
            </div>
          </div>

          {/* Guest CTA Preview Card */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Guest Landing Tile Appearance
            </h3>

            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-zinc-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/80 shrink-0 shadow-sm">
                  <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-zinc-900">
                    Leave a Google Review
                  </h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Rate your visit to {activeVenue.name} & help support local businesses
                  </p>
                </div>
              </div>

              <a
                href={reviewUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-semibold text-zinc-800 shadow-sm hover:bg-zinc-50 transition-colors"
              >
                Open Preview
              </a>
            </div>
          </div>
        </div>

        {/* Right Col: Direct QR Code Generator */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card sticky top-24">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-zinc-900">
                Direct Review QR Code
              </h3>
              <Badge variant="emerald">Print Asset</Badge>
            </div>
            <p className="text-xs text-zinc-500 mb-4">
              Download this high-resolution QR code for receipt footers, bill folders, or window decals.
            </p>

            <QRCodeDisplay
              value={reviewUrl}
              label={`${activeVenue.name} Google Review QR`}
              size={180}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
