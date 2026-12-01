"use client";

import React, { useState } from "react";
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
  const { db, updatePlatformSettings } = useSuperAdmin();
  const [form, setForm] = useState(db.settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings(form);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <SAPageHeader
        title="Platform Settings"
        description="Global configuration for Hospitalia UK SaaS operations, VAT, security, retention, and maintenance mode."
        badge={<SABadge variant="emerald">UK · GBP (£) · Europe/London</SABadge>}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/super-admin/integrations">
              <SAButton type="button" variant="outline" size="sm">
                <Plug className="w-3.5 h-3.5" />
                <span>Manage Integrations</span>
              </SAButton>
            </Link>
            <SAButton type="submit" variant="primary" size="md">
              <Save className="w-4 h-4" />
              <span>Save Settings</span>
            </SAButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Platform Profile & Brand Configuration */}
        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            Platform Profile & Brand Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Platform Name
              </label>
              <SAInput
                value={form.platformName}
                onChange={(e) =>
                  setForm({ ...form, platformName: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Brand Accent Hex
              </label>
              <SAInput
                value={form.primaryAccentHex}
                onChange={(e) =>
                  setForm({ ...form, primaryAccentHex: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-zinc-700 mb-1">
                Legal Entity Name
              </label>
              <SAInput
                value={form.legalEntity}
                onChange={(e) =>
                  setForm({ ...form, legalEntity: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-zinc-700 mb-1">
                Platform Support Email
              </label>
              <SAInput
                type="email"
                value={form.supportEmail}
                onChange={(e) =>
                  setForm({ ...form, supportEmail: e.target.value })
                }
              />
            </div>
          </div>
        </SACard>

        {/* Market, Currency & UK Tax Configuration */}
        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            Market, Currency & UK VAT Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Default Country
              </label>
              <SAInput value={form.defaultCountry} disabled />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Default Currency
              </label>
              <SAInput value="GBP (£)" disabled />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Timezone
              </label>
              <SAInput value={form.defaultTimezone} disabled />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                UK VAT Rate (%)
              </label>
              <SAInput
                type="number"
                value={form.defaultVatRate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultVatRate: Number(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                VAT Registration No.
              </label>
              <SAInput
                value={form.vatRegistrationNumber}
                onChange={(e) =>
                  setForm({ ...form, vatRegistrationNumber: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Invoice Prefix
              </label>
              <SAInput
                value={form.invoicePrefix}
                onChange={(e) =>
                  setForm({ ...form, invoicePrefix: e.target.value })
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="text-zinc-700 font-medium">
              Apply UK VAT automatically on SaaS invoices
            </span>
            <SASwitch
              checked={form.vatEnabled}
              onChange={(v) => setForm({ ...form, vatEnabled: v })}
            />
          </div>
        </SACard>

        {/* Email & Notification Preferences */}
        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            Email & Notification Preferences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Sender Name
              </label>
              <SAInput
                value={form.emailSenderName}
                onChange={(e) =>
                  setForm({ ...form, emailSenderName: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Sender Address
              </label>
              <SAInput
                value={form.emailSenderAddress}
                onChange={(e) =>
                  setForm({ ...form, emailSenderAddress: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 text-xs">
            {[
              {
                key: "notifyFailedPayments" as const,
                label: "Alert on failed Direct Debit / card collections",
              },
              {
                key: "notifyTrialExpiry" as const,
                label: "Send 4-day trial expiry warnings",
              },
              {
                key: "notifyNewSignups" as const,
                label: "Notify operators on new client onboardings",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between"
              >
                <span className="text-zinc-700">{item.label}</span>
                <SASwitch
                  checked={form[item.key]}
                  onChange={(v) => setForm({ ...form, [item.key]: v })}
                />
              </div>
            ))}
          </div>
        </SACard>

        {/* Authentication, Security & Data Retention */}
        <SACard className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 border-b border-zinc-100 pb-2">
            Authentication, Security & Data Retention
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-700">
                Enforce 2FA for all Super Admin accounts
              </span>
              <SASwitch
                checked={form.enforce2FA}
                onChange={(v) => setForm({ ...form, enforce2FA: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-700">
                Restrict console by UK office IP allowlist
              </span>
              <SASwitch
                checked={form.ipAllowlistEnabled}
                onChange={(v) => setForm({ ...form, ipAllowlistEnabled: v })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Session Timeout (min)
              </label>
              <SAInput
                type="number"
                value={form.sessionTimeoutMinutes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    sessionTimeoutMinutes: Number(e.target.value) || 60,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Audit Log Retention (days)
              </label>
              <SAInput
                type="number"
                value={form.auditRetentionDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    auditRetentionDays: Number(e.target.value) || 365,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 mb-1">
                Deleted Client Grace (days)
              </label>
              <SAInput
                type="number"
                value={form.deletedClientRetentionDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    deletedClientRetentionDays: Number(e.target.value) || 30,
                  })
                }
              />
            </div>
          </div>
        </SACard>

        {/* Maintenance Mode */}
        <SACard className="lg:col-span-2 space-y-3 border-amber-200/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Maintenance Mode
                </h2>
                <p className="text-xs text-zinc-500">
                  Displays a platform-wide maintenance banner across the Super Admin control plane.
                </p>
              </div>
            </div>
            <SASwitch
              checked={form.maintenanceMode}
              onChange={(v) => setForm({ ...form, maintenanceMode: v })}
            />
          </div>
          <div className="text-xs">
            <label className="block font-medium text-zinc-700 mb-1">
              Maintenance Banner Message
            </label>
            <SAInput
              value={form.maintenanceBannerMessage}
              onChange={(e) =>
                setForm({ ...form, maintenanceBannerMessage: e.target.value })
              }
            />
          </div>
        </SACard>
      </div>
    </form>
  );
}
