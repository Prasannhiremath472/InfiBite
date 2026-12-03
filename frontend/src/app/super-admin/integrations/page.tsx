"use client";

import React from "react";
import { Plug, ShieldAlert } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { formatDateTime } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SACard,
  SAPageHeader,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

export default function IntegrationsPage() {
  const { db } = useSuperAdmin();

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Platform Integrations"
        description="Manage payment gateways (Razorpay / UPI), transactional email, digital wallet pass signing, and accounting connectors."
        badge={
          <SABadge variant="neutral">
            {db.integrations.length} Connectors
          </SABadge>
        }
      />

      <div className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Nothing is connected yet.</strong> These are the connectors planned for the platform. Subscription payments are recorded manually from Invoices
          (&ldquo;Mark paid&rdquo;), and invitation links are shared by hand. Each connector needs its provider credentials and a build step before it can be switched on.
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
                  ? `Synced ${formatDateTime(int.lastSyncedAt)}`
                  : `Env: ${int.environment}`}
              </span>
              <span className="text-[11px] font-medium text-zinc-500">Not available yet</span>
            </div>
          </SACard>
        ))}
      </div>
    </div>
  );
}
