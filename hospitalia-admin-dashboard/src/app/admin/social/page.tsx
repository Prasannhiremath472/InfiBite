"use client";

import React, { useState } from "react";
import {
  Share2,
  Globe,
  Save,
  Check,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

// Clean inline SVGs for social platforms
const InstagramIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const FacebookIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <polygon points="10 15 15 12 10 9 10 15" />
  </svg>
);

export default function SocialLinksPage() {
  const { activeVenue, updateVenue } = useHospitalia();

  const [instagram, setInstagram] = useState(
    activeVenue.socialLinks.instagram || ""
  );
  const [facebook, setFacebook] = useState(
    activeVenue.socialLinks.facebook || ""
  );
  const [tiktok, setTiktok] = useState(activeVenue.socialLinks.tiktok || "");
  const [youtube, setYoutube] = useState(activeVenue.socialLinks.youtube || "");
  const [website, setWebsite] = useState(activeVenue.socialLinks.website || "");

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      socialLinks: {
        instagram,
        facebook,
        tiktok,
        youtube,
        website,
      },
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
              Social Channels & Digital Touchpoints
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Connect your brand channels and direct customer followers from tabletops into your digital community.
          </p>
        </div>

        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
              <span>Saved Links</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5" />
              <span>Save Social Links</span>
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Official Venue Channels
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 flex items-center gap-2 mb-1">
                  <InstagramIcon className="w-4 h-4 text-pink-600" />
                  <span>Instagram Handle</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-mono">
                    @
                  </span>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="thewillowcafe_uk"
                    className="w-full pl-8 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 flex items-center gap-2 mb-1">
                  <FacebookIcon className="w-4 h-4 text-blue-600" />
                  <span>Facebook Page / Group</span>
                </label>
                <input
                  type="text"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="https://facebook.com/venue"
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 flex items-center gap-2 mb-1">
                  <Share2 className="w-4 h-4 text-zinc-800" />
                  <span>TikTok Profile</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-mono">
                    @
                  </span>
                  <input
                    type="text"
                    value={tiktok}
                    onChange={(e) => setTiktok(e.target.value)}
                    placeholder="willowcoffeeroasters"
                    className="w-full pl-8 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 flex items-center gap-2 mb-1">
                  <YoutubeIcon className="w-4 h-4 text-red-600" />
                  <span>YouTube Channel (Optional)</span>
                </label>
                <input
                  type="text"
                  value={youtube}
                  onChange={(e) => setYoutube(e.target.value)}
                  placeholder="https://youtube.com/@venue"
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-emerald-700" />
                  <span>Official Website URL</span>
                </label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://thewillowcafe.co.uk"
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Live Guest Footer Preview */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-900">
                Live Guest Bar Preview
              </h3>
              <Badge variant="emerald">Live Preview</Badge>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-zinc-200 text-center space-y-3">
              <div className="w-10 h-10 rounded-full overflow-hidden mx-auto border border-zinc-200">
                <img
                  src={activeVenue.logo}
                  alt={activeVenue.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <h4 className="text-xs font-bold text-zinc-900">
                Connect with {activeVenue.name}
              </h4>
              <p className="text-[11px] text-zinc-500">
                Follow our seasonal roasts & special events on social media:
              </p>

              {/* Social Icon Pills */}
              <div className="flex items-center justify-center gap-2 pt-2">
                {instagram && (
                  <div className="p-2 rounded-xl bg-white shadow-sm border border-zinc-200 text-pink-600">
                    <InstagramIcon className="w-4 h-4" />
                  </div>
                )}
                {facebook && (
                  <div className="p-2 rounded-xl bg-white shadow-sm border border-zinc-200 text-blue-600">
                    <FacebookIcon className="w-4 h-4" />
                  </div>
                )}
                {tiktok && (
                  <div className="p-2 rounded-xl bg-white shadow-sm border border-zinc-200 text-zinc-900">
                    <Share2 className="w-4 h-4" />
                  </div>
                )}
                {website && (
                  <div className="p-2 rounded-xl bg-white shadow-sm border border-zinc-200 text-emerald-800">
                    <Globe className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
