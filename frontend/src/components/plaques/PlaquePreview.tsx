"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { Wifi, Utensils, Award, MessageSquare, Radio } from "lucide-react";
import { Plaque, Venue } from "@/types";
import { cn } from "@/lib/utils";

interface PlaquePreviewProps {
  plaque: Partial<Plaque>;
  venue: Venue;
  interactive?: boolean;
}

export const PlaquePreview: React.FC<PlaquePreviewProps> = ({
  plaque,
  venue,
}) => {
  const [qrUrl, setQrUrl] = useState<string>("");

  const payload =
    plaque.qrPayloadUrl ||
    `https://hospitalia.app/v/${venue.slug}${
      plaque.tableNumber ? `?table=${plaque.tableNumber}` : ""
    }`;

  const style = plaque.style || "brass";

  useEffect(() => {
    // Generate QR code for plaque
    const isDarkBg = style === "obsidian" || style === "coffee";
    QRCode.toDataURL(
      payload,
      {
        width: 320,
        margin: 1,
        color: {
          dark: isDarkBg ? "#FFFFFF" : "#18181B",
          light: isDarkBg ? "#00000000" : "#FFFFFF",
        },
      },
      (err, url) => {
        if (!err && url) setQrUrl(url);
      }
    );
  }, [payload, style]);

  // Aesthetic styling configurations for the 4 physical templates
  const templateConfig = {
    brass: {
      cardBg: "bg-gradient-to-br from-[#dfba56] via-[#c29837] to-[#8c6b1a]",
      textColor: "text-[#241704]",
      subTextColor: "text-[#4d3714]",
      borderColor: "border-[#f7e2a9]/50 shadow-[0_20px_50px_rgba(140,107,26,0.3)]",
      badgeBg: "bg-[#241704]/10 text-[#241704] border border-[#241704]/20",
      qrBoxBg: "bg-[#241704]/10 p-2.5 rounded-xl border border-[#241704]/20",
      screwColor: "bg-[#735510] border-[#ecd28f]/40 shadow-inner",
      nfcIconColor: "text-[#241704]",
    },
    obsidian: {
      cardBg: "bg-gradient-to-br from-[#27272a] via-[#18181b] to-[#09090b]",
      textColor: "text-zinc-100",
      subTextColor: "text-zinc-400",
      borderColor: "border-zinc-700/60 shadow-[0_20px_50px_rgba(0,0,0,0.6)]",
      badgeBg: "bg-white/10 text-zinc-200 border border-white/10",
      qrBoxBg: "bg-white/10 p-2.5 rounded-xl border border-white/15",
      screwColor: "bg-zinc-800 border-zinc-600 shadow-inner",
      nfcIconColor: "text-amber-400",
    },
    coffee: {
      cardBg: "bg-gradient-to-br from-[#4E342E] via-[#3E2723] to-[#1F130F]",
      textColor: "text-[#FAF5EE]",
      subTextColor: "text-[#D7CCC8]",
      borderColor: "border-[#C59B63]/40 shadow-[0_20px_50px_rgba(31,19,15,0.45)]",
      badgeBg: "bg-[#1F130F]/50 text-amber-200 border border-[#C59B63]/30",
      qrBoxBg: "bg-[#1F130F]/40 p-2.5 rounded-xl border border-[#C59B63]/30",
      screwColor: "bg-[#2D1B14] border-[#C59B63]/60 shadow-inner",
      nfcIconColor: "text-amber-300",
    },
    ceramic: {
      cardBg: "bg-gradient-to-br from-[#FFFFFF] via-[#FBFBFB] to-[#F1F3F5]",
      textColor: "text-zinc-900",
      subTextColor: "text-zinc-500",
      borderColor: "border-zinc-300/80 shadow-[0_20px_45px_rgba(0,0,0,0.12)]",
      badgeBg: "bg-zinc-100 text-zinc-800 border border-zinc-200",
      qrBoxBg: "bg-zinc-100/80 p-2.5 rounded-xl border border-zinc-200",
      screwColor: "bg-zinc-300 border-zinc-400 shadow-inner",
      nfcIconColor: "text-[#3E2723]",
    },
  };

  const t = templateConfig[style] || templateConfig.brass;

  return (
    <div className="relative w-full max-w-[340px] mx-auto select-none">
      {/* 3D Hardware Plaque Frame */}
      <div
        className={cn(
          "relative rounded-3xl p-6 border-2 transition-all duration-300 flex flex-col items-center",
          t.cardBg,
          t.borderColor
        )}
      >
        {/* Four Standoff Mount Screws */}
        <div
          className={cn(
            "absolute top-3.5 left-3.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center",
            t.screwColor
          )}
        >
          <div className="w-1.5 h-0.5 bg-black/40 rotate-45" />
        </div>
        <div
          className={cn(
            "absolute top-3.5 right-3.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center",
            t.screwColor
          )}
        >
          <div className="w-1.5 h-0.5 bg-black/40 rotate-12" />
        </div>
        <div
          className={cn(
            "absolute bottom-3.5 left-3.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center",
            t.screwColor
          )}
        >
          <div className="w-1.5 h-0.5 bg-black/40 -rotate-45" />
        </div>
        <div
          className={cn(
            "absolute bottom-3.5 right-3.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center",
            t.screwColor
          )}
        >
          <div className="w-1.5 h-0.5 bg-black/40 rotate-90" />
        </div>

        {/* Plaque Header: Venue Logo & Name */}
        <div className="flex flex-col items-center text-center mt-1">
          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/60 shadow-md bg-white mb-2">
            <img
              src={venue.logo}
              alt={venue.name}
              className="w-full h-full object-cover"
            />
          </div>
          <h4 className={cn("text-sm font-bold tracking-tight uppercase", t.textColor)}>
            {venue.name}
          </h4>
          <span className={cn("text-[10px] tracking-wider uppercase opacity-85 mt-0.5", t.subTextColor)}>
            {venue.city} • UK
          </span>
        </div>

        {/* Table / Location Badge */}
        {plaque.label && (
          <div className={cn("mt-3 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide", t.badgeBg)}>
            {plaque.label}
          </div>
        )}

        {/* Center Plaque: QR Code + NFC Tap Zone */}
        <div className="relative mt-4 mb-3 flex flex-col items-center">
          <div className={cn("flex items-center justify-center relative", t.qrBoxBg)}>
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Plaque QR Code"
                className="w-36 h-36 rounded-lg object-contain"
              />
            ) : (
              <div className="w-36 h-36 bg-black/10 rounded-lg animate-pulse" />
            )}

            {/* Subtle center hospitalia monogram watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-7 h-7 bg-white rounded-md shadow-md border border-zinc-200 flex items-center justify-center text-[10px] font-extrabold text-[#064E3B]">
                H
              </div>
            </div>
          </div>

          {/* NFC Tap Wave Indicator */}
          <div className="flex items-center gap-1.5 mt-2.5">
            <Radio className={cn("w-3.5 h-3.5 animate-pulse", t.nfcIconColor)} />
            <span className={cn("text-[10px] font-bold tracking-widest uppercase", t.textColor)}>
              Tap Phone or Scan QR
            </span>
          </div>
        </div>

        {/* 4 Feature Service Pillars */}
        <div className="w-full grid grid-cols-4 gap-1 pt-3 border-t border-black/10 text-center">
          <div className="flex flex-col items-center">
            <Utensils className={cn("w-3 h-3 mb-1", t.textColor)} />
            <span className={cn("text-[9px] font-medium leading-none", t.subTextColor)}>
              Menu
            </span>
          </div>
          <div className="flex flex-col items-center">
            <Award className={cn("w-3 h-3 mb-1", t.textColor)} />
            <span className={cn("text-[9px] font-medium leading-none", t.subTextColor)}>
              Rewards
            </span>
          </div>
          <div className="flex flex-col items-center">
            <Wifi className={cn("w-3 h-3 mb-1", t.textColor)} />
            <span className={cn("text-[9px] font-medium leading-none", t.subTextColor)}>
              Wi-Fi
            </span>
          </div>
          <div className="flex flex-col items-center">
            <MessageSquare className={cn("w-3 h-3 mb-1", t.textColor)} />
            <span className={cn("text-[9px] font-medium leading-none", t.subTextColor)}>
              Feedback
            </span>
          </div>
        </div>

        {/* Footer brand mark */}
        <div className="mt-3 text-[9px] tracking-wider uppercase opacity-60 font-medium">
          HOSPITALIA SMART PLAQUE • UK
        </div>
      </div>
    </div>
  );
};
