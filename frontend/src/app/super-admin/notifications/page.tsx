"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, AlertCircle, Clock, UserPlus, Repeat, Info } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { NotificationType } from "@/super-admin/types";
import { formatDateTime, notificationHref } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAPageHeader,
} from "@/components/super-admin/ui/Primitives";
import { cn } from "@/lib/utils";

const TYPE_META: Record<
  NotificationType,
  { label: string; icon: React.ElementType; badge: "rose" | "amber" | "emerald" | "sky" | "neutral" }
> = {
  failed_payment: { label: "Failed Payment", icon: AlertCircle, badge: "rose" },
  trial_expiry: { label: "Trial Expiry", icon: Clock, badge: "amber" },
  new_registration: { label: "New Registration", icon: UserPlus, badge: "emerald" },
  subscription_change: { label: "Subscription Change", icon: Repeat, badge: "sky" },
  system_alert: { label: "System Alert", icon: Info, badge: "neutral" },
};

export default function NotificationsPage() {
  const { db, markNotificationRead, markAllNotificationsRead } = useSuperAdmin();
  const [filter, setFilter] = useState<"all" | NotificationType>("all");

  const filtered = db.notifications.filter(
    (n) => filter === "all" || n.type === filter
  );
  const unreadCount = db.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Notifications"
        description="Failed payment alerts, trial expiry warnings, client registrations, and platform system notices."
        badge={<SABadge variant="neutral">{unreadCount} Unread</SABadge>}
        actions={
          <SAButton
            variant="outline"
            size="sm"
            onClick={markAllNotificationsRead}
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </SAButton>
        }
      />

      <div className="inline-flex flex-wrap bg-zinc-100 p-0.5 rounded-md text-xs">
        {[
          { id: "all", label: "All Alerts" },
          { id: "failed_payment", label: "Failed Payments" },
          { id: "trial_expiry", label: "Trial Expiries" },
          { id: "new_registration", label: "Registrations" },
          { id: "subscription_change", label: "Subscriptions" },
          { id: "system_alert", label: "System" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as "all" | NotificationType)}
            className={`px-3 py-1.5 rounded font-medium ${
              filter === f.id
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-600"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <SACard noPadding className="divide-y divide-zinc-100 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            <Bell className="w-5 h-5 mx-auto mb-2 text-zinc-300" />
            No notifications in this category.
          </div>
        ) : (
          filtered.map((n) => {
            const meta = TYPE_META[n.type];
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                className={cn(
                  "px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                  !n.read && "bg-emerald-50/25"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-700 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[13px] font-semibold text-zinc-950">
                        {n.title}
                      </p>
                      <SABadge variant={meta.badge}>{meta.label}</SABadge>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#064E3B]" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5">{n.message}</p>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(
                    <Link href={notificationHref(n.type)}>
                      <SAButton variant="outline" size="xs">
                        Inspect
                      </SAButton>
                    </Link>
                  )}
                  {!n.read && (
                    <SAButton
                      variant="ghost"
                      size="xs"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark read
                    </SAButton>
                  )}
                </div>
              </div>
            );
          })
        )}
      </SACard>
    </div>
  );
}
