"use client";

import React from "react";
import { Coffee, Award, Sparkles, Check, QrCode } from "lucide-react";
import { Venue, GuestMember } from "@/types";

interface WalletPassPreviewProps {
  venue: Venue;
  member?: GuestMember;
  stampsCount?: number;
}

export const WalletPassPreview: React.FC<WalletPassPreviewProps> = ({
  venue,
  member,
  stampsCount,
}) => {
  const currentStamps = stampsCount !== undefined ? stampsCount : (member?.currentStamps ?? 6);
  const targetStamps = venue.loyaltyProgram.targetStamps || 9;
  const remaining = Math.max(0, targetStamps - currentStamps);
  const guestName = member?.name || "Alex Richardson";

  return (
    <div className="w-full max-w-[340px] mx-auto select-none">
      {/* Apple Wallet Pass Container */}
      <div className="relative rounded-3xl bg-[#142B22] text-white p-5 shadow-2xl border border-emerald-700/40 overflow-hidden font-sans">
        {/* Pass Top Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-emerald-800/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-white/10 p-0.5 border border-white/20">
              <img
                src={venue.logo}
                alt={venue.name}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <p className="text-[10px] tracking-wider uppercase text-emerald-300 font-medium">
                {venue.name}
              </p>
              <h4 className="text-xs font-bold text-white tracking-tight">
                {venue.loyaltyProgram.name}
              </h4>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full border border-white/15">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span className="text-[10px] font-semibold text-amber-200">
              Pass
            </span>
          </div>
        </div>

        {/* Member Name & Tier */}
        <div className="mt-3.5 flex items-baseline justify-between">
          <div>
            <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-medium">
              Guest Member
            </span>
            <p className="text-sm font-semibold text-white tracking-tight">
              {guestName}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-medium">
              Membership
            </span>
            <p className="text-xs font-semibold text-amber-300">
              {member?.status || "VIP Member"}
            </p>
          </div>
        </div>

        {/* Stamps Card Grid */}
        <div className="mt-4 bg-[#0A1A14] p-3.5 rounded-2xl border border-emerald-900/80">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-white">
              {currentStamps} of {targetStamps} stamps collected
            </span>
            <span className="text-[11px] font-medium text-amber-300">
              {remaining === 0
                ? "Reward Unlocked! 🎉"
                : `${remaining} more visits for reward`}
            </span>
          </div>

          {/* Stamp slots grid */}
          <div className="grid grid-cols-5 gap-2 my-1">
            {Array.from({ length: targetStamps }).map((_, idx) => {
              const isStamped = idx < currentStamps;
              const isLast = idx === targetStamps - 1;

              return (
                <div
                  key={idx}
                  className={`relative aspect-square rounded-xl flex items-center justify-center transition-all ${
                    isStamped
                      ? "bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-900 shadow-md scale-95"
                      : isLast
                      ? "border-2 border-dashed border-amber-400/80 bg-amber-400/10 text-amber-300"
                      : "border border-emerald-800 bg-white/5 text-emerald-600"
                  }`}
                >
                  {isStamped ? (
                    <div className="flex flex-col items-center">
                      <Coffee className="w-4 h-4 text-emerald-950" />
                      <Check className="w-2.5 h-2.5 text-emerald-950 font-bold -mt-0.5" />
                    </div>
                  ) : isLast ? (
                    <Award className="w-4 h-4 text-amber-300 animate-pulse" />
                  ) : (
                    <span className="text-[10px] font-bold text-emerald-700">
                      {idx + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-2 text-[10px] text-emerald-300/80 text-center line-clamp-1">
            {venue.loyaltyProgram.rewardText}
          </p>
        </div>

        {/* Pass Footer Barcode & Wallet details */}
        <div className="mt-4 pt-3 border-t border-emerald-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white rounded-lg p-1 flex items-center justify-center">
              <QrCode className="w-6 h-6 text-zinc-900" />
            </div>
            <div>
              <p className="text-[9px] text-emerald-400">Card ID</p>
              <p className="text-[11px] font-mono text-zinc-200">
                {member?.id ? `HSP-${member.id.toUpperCase()}` : "HSP-M8849-UK"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-emerald-400">Expires</span>
            <p className="text-[11px] text-zinc-200">180 Days from issue</p>
          </div>
        </div>
      </div>
    </div>
  );
};
