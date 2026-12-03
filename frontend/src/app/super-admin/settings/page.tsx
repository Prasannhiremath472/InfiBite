"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save, Plug, ShieldAlert } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAPageHeader,
  SASwitch,
} from "@/components/super-admin/ui/Primitives";

export default function PlatformSettingsPage() {
  const { db, can, updatePlatformSettings } = useSuperAdmin();
  const [form, setForm] = useState(db.settings);
  const [saving, setSaving] = useState(false);
  const canEdit = can("system:settings");

  // Pick up the saved values after a save or a refresh of the console data
  useEffect(() => setForm(db.settings), [db.settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    await updatePlatformSettings({
      legalEntity: form.legalEntity,
      supportEmail: form.supportEmail,
      defaultGstRate: form.defaultGstRate,
      gstin: form.gstin,
      invoicePrefix: form.invoicePrefix,
      applyGstAutomatically: form.applyGstAutomatically,
      defaultTrialDays: form.defaultTrialDays,
      paymentTermsDays: form.paymentTermsDays,
      maintenanceMode: form.maintenanceMode,
      maintenanceBannerMessage: form.maintenanceBannerMessage,
    });
    setSaving(false);
  };

  const field = "block font-medium text-zinc-700 mb-1";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <SAPageHeader
        title="Platform Settings"
        description="Business details, GST and invoicing defaults, and the console maintenance banner."
        badge={<SABadge variant="emerald">India · INR (₹) · Asia/Kolkata</SABadge>}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/super-admin/integrations">
              <SAButton type="button" variant="outline" size="sm">
                <Plug className="w-3.5 h-3.5" />
                <span>Integrations</span>
              </SAButton>
            </Link>
            <SAButton type="submit" variant="primary" size="md" disabled={!canEdit || saving}>
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving…" : "Save Settings"}</span>
            </SAButton>
          </div>
        }
      />

      {!canEdit && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          Your role can view these settings but not change them.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            Business details
          </h2>
          <p className="text-xs text-zinc-500">Printed on the GST invoices you issue to clients.</p>
          <div className="grid grid-cols-1 gap-3 text-xs">
            <div>
              <label className={field}>Legal entity name</label>
              <SAInput
                value={form.legalEntity}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, legalEntity: e.target.value })}
              />
            </div>
            <div>
              <label className={field}>Support email</label>
              <SAInput
                type="email"
                value={form.supportEmail}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              />
            </div>
          </div>
        </SACard>

        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            GST &amp; invoicing
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className={field}>GST rate (%)</label>
              <SAInput
                type="number"
                min={0}
                max={40}
                step="0.01"
                value={form.defaultGstRate}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, defaultGstRate: Number(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className={field}>GSTIN</label>
              <SAInput
                value={form.gstin}
                maxLength={15}
                placeholder="15-character GSTIN"
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <label className={field}>Invoice prefix</label>
              <SAInput
                value={form.invoicePrefix}
                maxLength={8}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <label className={field}>Payment terms (days)</label>
              <SAInput
                type="number"
                min={0}
                max={120}
                value={form.paymentTermsDays}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, paymentTermsDays: Number(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className={field}>Default trial (days)</label>
              <SAInput
                type="number"
                min={0}
                max={365}
                value={form.defaultTrialDays}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, defaultTrialDays: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="text-zinc-700 font-medium">Add GST automatically to SaaS invoices</span>
            <SASwitch
              checked={form.applyGstAutomatically}
              onChange={(v) => canEdit && setForm({ ...form, applyGstAutomatically: v })}
            />
          </div>
        </SACard>

        <SACard className="lg:col-span-2 space-y-3 border-amber-200/80">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">Maintenance banner</h2>
                <p className="text-xs text-zinc-500">
                  Shows a banner at the top of this console for every operator. It does not take the venue or guest apps offline.
                </p>
              </div>
            </div>
            <SASwitch
              checked={form.maintenanceMode}
              onChange={(v) => canEdit && setForm({ ...form, maintenanceMode: v })}
            />
          </div>
          <div className="text-xs">
            <label className={field}>Banner message</label>
            <SAInput
              value={form.maintenanceBannerMessage}
              maxLength={300}
              disabled={!canEdit}
              onChange={(e) => setForm({ ...form, maintenanceBannerMessage: e.target.value })}
            />
          </div>
        </SACard>
      </div>
    </form>
  );
}
