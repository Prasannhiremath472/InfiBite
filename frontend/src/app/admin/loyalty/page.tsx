"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Users,
  Gift,
  Sparkles,
  Save,
  Check,
  CreditCard,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { WalletPassPreview } from "@/components/loyalty/WalletPassPreview";

export default function LoyaltyPage() {
  const {
    activeVenue,
    updateVenue,
    activeVenueMembers,
  } = useHospitalia();

  const [saved, setSaved] = useState(false);

  const [formData, setFormData] = useState({
    name: activeVenue.loyaltyProgram.name,
    targetStamps: activeVenue.loyaltyProgram.targetStamps,
    rewardText: activeVenue.loyaltyProgram.rewardText,
    rewardDescription: activeVenue.loyaltyProgram.rewardDescription,
    expiryDays: activeVenue.loyaltyProgram.expiryDays,
    welcomeMessage: activeVenue.loyaltyProgram.welcomeMessage,
    appleWalletEnabled: activeVenue.loyaltyProgram.appleWalletEnabled,
    googleWalletEnabled: activeVenue.loyaltyProgram.googleWalletEnabled,
  });

  const totalMembers = activeVenueMembers.length;
  const totalStampsIssued = activeVenueMembers.reduce(
    (acc, m) => acc + m.currentStamps + m.rewardsRedeemed * m.targetStamps,
    0
  );
  const rewardsRedeemed = activeVenueMembers.reduce(
    (acc, m) => acc + m.rewardsRedeemed,
    0
  );

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      loyaltyProgram: {
        ...activeVenue.loyaltyProgram,
        name: formData.name,
        targetStamps: formData.targetStamps,
        rewardText: formData.rewardText,
        rewardDescription: formData.rewardDescription,
        expiryDays: formData.expiryDays,
        welcomeMessage: formData.welcomeMessage,
        appleWalletEnabled: formData.appleWalletEnabled,
        googleWalletEnabled: formData.googleWalletEnabled,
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
              Loyalty & Digital Rewards
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Configure digital stamp cards, Apple & Google Wallet passes, and guest retention rewards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/members">
            <Button variant="outline" size="sm">
              <Users className="w-4 h-4 mr-1.5" />
              <span>View Enrolled Members ({totalMembers})</span>
            </Button>
          </Link>
          <Button onClick={handleSave}>
            {saved ? (
              <>
                <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1.5" />
                <span>Save Program Rules</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Enrolled Members</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">
            {totalMembers.toLocaleString()}
          </div>
          <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
            +38 this week
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Total Stamps Issued</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">
            {totalStampsIssued.toLocaleString()}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Across QR & NFC scans
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Rewards Redeemed</span>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {rewardsRedeemed.toLocaleString()}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Free coffee & pastry perks
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Wallet Sync Rate</span>
          <div className="text-2xl font-bold text-[#064E3B] mt-1">
            84.2%
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Apple & Google Wallet passes
          </span>
        </div>
      </div>

      {/* Main Grid: Form Settings & Apple Wallet Pass Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Program Settings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Loyalty Program Parameters
            </h3>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Program Display Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Target Stamps Required for Reward
                  </label>
                  <input
                    type="number"
                    min="3"
                    max="15"
                    value={formData.targetStamps}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        targetStamps: parseInt(e.target.value) || 9,
                      })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-bold"
                  />
                  <span className="text-[10px] text-zinc-400 mt-1 block">
                    A typical benchmark is 8 or 9 visits for canteens and restaurants.
                  </span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Complimentary Reward Title *
                </label>
                <input
                  type="text"
                  value={formData.rewardText}
                  onChange={(e) =>
                    setFormData({ ...formData, rewardText: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Reward Terms & Explanation
                </label>
                <textarea
                  rows={2}
                  value={formData.rewardDescription}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rewardDescription: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Stamp Expiry Duration
                  </label>
                  <select
                    value={formData.expiryDays}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        expiryDays: parseInt(e.target.value) || 180,
                      })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  >
                    <option value="90">90 Days (3 Months)</option>
                    <option value="180">180 Days (6 Months - Standard)</option>
                    <option value="365">365 Days (1 Full Year)</option>
                    <option value="0">Never Expires</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    First-Visit Welcome Gift
                  </label>
                  <input
                    type="text"
                    value={formData.welcomeMessage}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        welcomeMessage: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Native Mobile Wallet Integration Status */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Apple Wallet & Google Wallet Integration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-zinc-900">
                      Apple Wallet Passes
                    </span>
                    <Badge variant="emerald">Live (.pkpass)</Badge>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Allows guests with iOS to add this stamp card to Apple Wallet with automatic lock-screen geo-notifications when approaching your venue.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-zinc-900">
                      Google Wallet Passes
                    </span>
                    <Badge variant="emerald">Live (JWT API)</Badge>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Instant one-tap sync into Google Wallet for Android devices with push updates whenever a stamp is awarded.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Apple Wallet Card Live Preview */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-900">
                Apple Wallet Pass Preview
              </h3>
              <Badge variant="amber">Live Interactive</Badge>
            </div>

            <WalletPassPreview venue={activeVenue} />

            <div className="mt-4 pt-3 border-t border-zinc-100 text-center">
              <p className="text-[11px] text-zinc-400">
                Guests tap &ldquo;Add to Apple Wallet&rdquo; on their phone to store this pass permanently in iOS Wallet.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
