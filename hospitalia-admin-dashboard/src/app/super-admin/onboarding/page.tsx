"use client";

import React, { useState } from "react";
import { FileClock, Plus, Trash2 } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { OnboardingDraft } from "@/super-admin/types";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import { OnboardingWizard } from "@/components/super-admin/onboarding/OnboardingWizard";
import {
  SABadge,
  SAButton,
  SACard,
  SAPageHeader,
} from "@/components/super-admin/ui/Primitives";

export default function OnboardingPage() {
  const { db, deleteOnboardingDraft } = useSuperAdmin();
  const [activeDraft, setActiveDraft] = useState<OnboardingDraft | null>(null);
  const [wizardKey, setWizardKey] = useState<string>("new");

  return (
    <div className="space-y-6">
      <SAPageHeader
        title="Client Onboarding"
        description="Provision new UK hospitality businesses, primary administrators, venues, plans, and feature flags."
        badge={<SABadge variant="emerald">6-Step Wizard</SABadge>}
        actions={
          <SAButton
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveDraft(null);
              setWizardKey(`fresh_${Date.now()}`);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Start Fresh Onboarding</span>
          </SAButton>
        }
      />

      {/* Saved Drafts Strip */}
      {db.onboardingDrafts.length > 0 && (
        <SACard className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
              <FileClock className="w-3.5 h-3.5 text-[#064E3B]" />
              Saved Onboarding Drafts ({db.onboardingDrafts.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.onboardingDrafts.map((d) => (
              <div
                key={d.id}
                className="p-3 rounded-lg border border-zinc-200 bg-zinc-50/70 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-900 truncate">
                    {d.business.businessName || "Untitled Hospitality Client"}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Step {d.step} of 6 · Saved {formatUKDateTime(d.savedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <SAButton
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setActiveDraft(d);
                      setWizardKey(`${d.id}_${Date.now()}`);
                    }}
                  >
                    Resume
                  </SAButton>
                  <button
                    onClick={() => deleteOnboardingDraft(d.id)}
                    className="p-1 text-zinc-400 hover:text-rose-600 rounded"
                    title="Delete draft"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SACard>
      )}

      <OnboardingWizard key={wizardKey} initialDraft={activeDraft} />
    </div>
  );
}
