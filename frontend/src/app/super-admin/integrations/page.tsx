"use client";

import React from "react";
import { Plug, ShieldAlert } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAPageHeader,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

export default function IntegrationsPage() {
  const { db, toggleIntegrationStatus } = useSuperAdmin();

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Platform Integrations"
        description="Manage UK payment rails, transactional email, digital wallet pass signing, and accounting connectors."
        badge={
          <SABadge variant="neutral">
            {db.integrations.length} Connectors
          </SABadge>
        }
      />

      <div className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Live Payment Gateways Disabled:</strong> Stripe Billing & Connect remains disconnected in this frontend prototype to prevent simulated real payment processing.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.integrations.map((int) => (
          <SACard
            key={int.id}
            className="flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
                    <Plug className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-950">
                      {int.name}
                    </h3>
                    <p className="text-[11px] text-zinc-500">{int.category}</p>
                  </div>
                </div>
                <SABadge variant={statusBadgeVariant(int.status)} dot>
                  {int.status}
                </SABadge>
              </div>

              <p className="text-xs text-zinc-600 leading-relaxed">
                {int.description}
              </p>

              {int.webhookEndpoint && (
                <p className="text-[11px] font-mono text-zinc-400 truncate">
                  {int.webhookEndpoint}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-zinc-400">
                {int.lastSyncedAt
                  ? `Synced ${formatUKDateTime(int.lastSyncedAt)}`
                  : `Env: ${int.environment}`}
              </span>
              <SAButton
                variant="outline"
                size="xs"
                disabled={int.id === "int_stripe"}
                onClick={() => toggleIntegrationStatus(int.id)}
              >
                {int.id === "int_stripe"
                  ? "Prototype Locked"
                  : int.status === "Not Connected"
                    ? "Connect (Demo)"
                    : "Disconnect"}
              </SAButton>
            </div>
          </SACard>
        ))}
      </div>
    </div>
  );
}
