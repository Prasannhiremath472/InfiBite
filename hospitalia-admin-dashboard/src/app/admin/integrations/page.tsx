"use client";

import React, { useState } from "react";
import {
  Plug,
  Check,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function IntegrationsPage() {
  const { activeVenue } = useHospitalia();

  const [connected, setConnected] = useState<Record<string, boolean>>({
    lightspeed: true,
    applewallet: true,
    googlewallet: true,
    square: false,
    toast: false,
    mailchimp: true,
  });

  const toggleConnect = (key: string) => {
    setConnected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const integrations = [
    {
      id: "applewallet",
      name: "Apple Wallet (.pkpass)",
      category: "Digital Wallets",
      desc: "Direct push provisioning of loyalty cards and automatic lock-screen notification when nearby.",
      status: connected.applewallet ? "Connected" : "Disconnected",
    },
    {
      id: "googlewallet",
      name: "Google Wallet API",
      category: "Digital Wallets",
      desc: "Instant Android Wallet passes with real-time balance and stamp award webhook sync.",
      status: connected.googlewallet ? "Connected" : "Disconnected",
    },
    {
      id: "lightspeed",
      name: "Lightspeed Restaurant K-Series",
      category: "EPOS & Till",
      desc: "Sync live table checks, 86'd items, and bill amounts directly to customer smart plaques.",
      status: connected.lightspeed ? "Connected" : "Disconnected",
    },
    {
      id: "square",
      name: "Square for Restaurants UK",
      category: "EPOS & Till",
      desc: "Two-way catalog sync of GBP menu items, modifiers, and instant card payments.",
      status: connected.square ? "Connected" : "Disconnected",
    },
    {
      id: "mailchimp",
      name: "Mailchimp & Klaviyo",
      category: "Guest Marketing",
      desc: "Sync opt-in guest emails and loyalty members into UK GDPR-compliant marketing lists.",
      status: connected.mailchimp ? "Connected" : "Disconnected",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Integrations & Hardware APIs
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Connect your EPOS, digital wallets, receipt printers and customer relationship tools.
          </p>
        </div>
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations.map((item) => {
          const isConn = connected[item.id];

          return (
            <div
              key={item.id}
              className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card flex flex-col justify-between hover:shadow-elevated transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-bold text-xs text-zinc-800">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                  <Badge variant={isConn ? "emerald" : "outline"}>
                    {isConn ? "Active" : "Available"}
                  </Badge>
                </div>

                <h3 className="text-sm font-bold text-zinc-900 mt-4">
                  {item.name}
                </h3>
                <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider block mt-0.5">
                  {item.category}
                </span>

                <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between">
                <Button
                  variant={isConn ? "outline" : "primary"}
                  size="sm"
                  onClick={() => toggleConnect(item.id)}
                  className="text-xs w-full"
                >
                  {isConn ? "Disconnect" : "Connect Integration"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
