"use client";

import React, { useState } from "react";
import {
  Wifi,
  Eye,
  EyeOff,
  Copy,
  Check,
  Save,
  Download,
  Lock,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";

export default function WifiPage() {
  const { activeVenue, updateVenue } = useHospitalia();

  const [ssid, setSsid] = useState(activeVenue.wifi.ssid);
  const [password, setPassword] = useState(activeVenue.wifi.password);
  const [security, setSecurity] = useState(activeVenue.wifi.security);
  const [isEnabled, setIsEnabled] = useState(activeVenue.wifi.isEnabled);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  // Standard Wi-Fi connection QR payload format: WIFI:S:<SSID>;T:<WPA|WEP|nopass>;P:<password>;;
  const wifiPayload = `WIFI:S:${ssid};T:WPA;P:${password};;`;

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      wifi: {
        ssid,
        password,
        security,
        isEnabled,
      },
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCopyCredentials = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(`Wi-Fi: ${ssid}\nPassword: ${password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Guest Wi-Fi Management
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Configure one-tap guest connection credentials, SSID broadcasting, and instant Wi-Fi QR codes.
          </p>
        </div>

        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
              <span>Saved Settings</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5" />
              <span>Save Wi-Fi Setup</span>
            </>
          )}
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Form Config */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-bold text-zinc-900">
                Network Credentials & Encryption
              </h3>

              {/* Status Toggle */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">
                  {isEnabled ? "Wi-Fi Enabled" : "Wi-Fi Disabled"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsEnabled(!isEnabled)}
                  className={`w-9 h-5 rounded-full transition-colors relative p-0.5 ${
                    isEnabled ? "bg-[#064E3B]" : "bg-zinc-300"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      isEnabled ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Network Name (SSID) *
                </label>
                <input
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Network Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Security Encryption Standard
                  </label>
                  <select
                    value={security}
                    onChange={(e) => setSecurity(e.target.value as any)}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  >
                    <option value="WPA2/WPA3">WPA2 / WPA3 Personal (Recommended)</option>
                    <option value="WPA2-Personal">WPA2 Personal</option>
                    <option value="Open">Open Network (No Password)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Assigned Venue
                  </label>
                  <input
                    type="text"
                    disabled
                    value={activeVenue.name}
                    className="w-full px-3 py-2 bg-zinc-100 border border-zinc-200 rounded-xl text-zinc-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyCredentials}
                  className="text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                      <span>Copied Credentials to Clipboard</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span>Copy SSID & Password</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Guest Experience Preview */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Guest Connection Experience
            </h3>

            <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-600 space-y-1">
                <span className="font-bold text-zinc-800">
                  Instant One-Tap iOS & Android Auto-Connect
                </span>
                <p className="leading-relaxed">
                  When guests visit the mobile web hub and tap &quot;Connect to Wi-Fi&quot;, iPhones and modern Android phones automatically prompt &quot;Join &lsquo;{ssid}&rsquo;?&quot; without typing tedious passwords manually.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Wi-Fi Connecting QR Card */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card sticky top-24">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-zinc-900">
                Direct Wi-Fi QR Code
              </h3>
              <Badge variant="emerald">Auto-Join</Badge>
            </div>
            <p className="text-xs text-zinc-500 mb-4">
              Scanning this code with any native smartphone camera prompts immediate connection to your Wi-Fi network.
            </p>

            <QRCodeDisplay
              value={wifiPayload}
              label={`${ssid} Wi-Fi QR`}
              size={180}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
