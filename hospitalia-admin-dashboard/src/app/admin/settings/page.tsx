"use client";

import React, { useState } from "react";
import {
  Settings,
  User,
  Bell,
  Shield,
  RotateCcw,
  Save,
  Check,
  AlertTriangle,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function SettingsPage() {
  const { resetToDefaults } = useHospitalia();
  const [saved, setSaved] = useState(false);
  const [accountName, setAccountName] = useState("Alex Richardson");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [delayedFeedbackPush, setDelayedFeedbackPush] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleResetData = () => {
    if (
      confirm(
        "Are you sure you want to reset all venues, menus, and demo records back to clean initial demo data?"
      )
    ) {
      resetToDefaults();
      alert("Demo data successfully restored to fresh defaults.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Account & System Settings
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Configure platform preferences, administrative notifications, UK GDPR controls and demo state.
          </p>
        </div>

        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
              <span>Saved Preferences</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5" />
              <span>Save Settings</span>
            </>
          )}
        </Button>
      </div>

      <div className="space-y-6">
        {/* Account Profile */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
            Account Profile
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Full Legal Name
              </label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Admin Email Address
              </label>
              <input
                type="email"
                disabled
                value="alex@hospitalia.co.uk"
                className="w-full px-3 py-2 bg-zinc-100 border border-zinc-200 rounded-xl text-zinc-500 cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
            Notification Preferences
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-100">
              <div>
                <span className="font-bold text-zinc-800 block">
                  Delayed Guest Feedback Delivery Alerts
                </span>
                <span className="text-[11px] text-zinc-500">
                  Notify managers when an anonymous feedback delay window expires.
                </span>
              </div>
              <input
                type="checkbox"
                checked={delayedFeedbackPush}
                onChange={(e) => setDelayedFeedbackPush(e.target.checked)}
                className="rounded text-[#064E3B] focus:ring-[#064E3B]"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-100">
              <div>
                <span className="font-bold text-zinc-800 block">
                  Weekly UK Hospitality KPI Digest
                </span>
                <span className="text-[11px] text-zinc-500">
                  Receive Mondays at 08:00 summary of scans, menu views and reviews.
                </span>
              </div>
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
                className="rounded text-[#064E3B] focus:ring-[#064E3B]"
              />
            </div>
          </div>
        </div>

        {/* Demo Data Management & Reset */}
        <div className="bg-white p-6 rounded-2xl border border-rose-200 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-sm font-bold">Demo State & Local Storage</h3>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            All your modifications (added dishes, changed prices, created plaques, feedback submissions) are preserved in your browser&apos;s localStorage. Click below if you wish to reset the platform back to initial pristine UK hospitality demo data.
          </p>

          <div className="pt-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleResetData}
              className="text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              <span>Reset Platform to Fresh Demo Defaults</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
