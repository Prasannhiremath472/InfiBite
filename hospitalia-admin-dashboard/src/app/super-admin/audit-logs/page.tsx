"use client";

import React, { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Download, Search } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { AuditLogEntry } from "@/super-admin/types";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAPageHeader,
  SASelect,
} from "@/components/super-admin/ui/Primitives";

export default function AuditLogsPage() {
  const { db, pushToast } = useSuperAdmin();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const rows = useMemo(() => {
    return db.auditLogs.filter((l) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          l.event.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          (l.clientName ?? "").toLowerCase().includes(q) ||
          l.entityId.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (category !== "All" && l.category !== category) return false;
      return true;
    });
  }, [category, db.auditLogs, search]);

  const handleExportCsv = () => {
    const header = "ID,Timestamp,Category,Event,Actor,Client,Entity,IP\n";
    const body = rows
      .map(
        (r) =>
          `"${r.id}","${r.timestamp}","${r.category}","${r.event}","${r.actorName}","${r.clientName ?? ""}","${r.entityType}:${r.entityId}","${r.ipPlaceholder}"`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hospitalia-audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Exported audit logs CSV", variant: "success" });
  };

  const columns: ColumnDef<AuditLogEntry, unknown>[] = [
    {
      accessorKey: "event",
      header: "Event",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-zinc-950">{row.original.event}</p>
          <p className="text-[11px] text-zinc-500">{row.original.details}</p>
        </div>
      ),
    },
    {
      accessorKey: "actorName",
      header: "Actor",
      cell: ({ row }) => (
        <div>
          <p className="text-xs font-medium text-zinc-900">
            {row.original.actorName}
          </p>
          <p className="text-[11px] text-zinc-500">{row.original.actorRole}</p>
        </div>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-700">
          {row.original.clientName ?? "Platform-wide"}
        </span>
      ),
    },
    {
      accessorKey: "timestamp",
      header: "Timestamp",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500 tabular-nums">
          {formatUKDateTime(row.original.timestamp)}
        </span>
      ),
    },
    {
      accessorKey: "entityId",
      header: "Entity",
      cell: ({ row }) => (
        <SABadge variant="outline" className="font-mono">
          {row.original.entityType}:{row.original.entityId}
        </SABadge>
      ),
    },
    {
      accessorKey: "ipPlaceholder",
      header: "IP / Source",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-zinc-500">
          {row.original.ipPlaceholder}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Audit Logs"
        description={`Immutable security & compliance log retained for ${db.settings.auditRetentionDays} days.`}
        badge={<SABadge variant="neutral">{rows.length} Entries</SABadge>}
        actions={
          <SAButton variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </SAButton>
        }
      />

      <SACard className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event, actor, entity, or client..."
              className="pl-8"
            />
          </div>
          <SASelect
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-44 h-8 text-xs"
          >
            {[
              "All",
              "Onboarding",
              "Subscription",
              "Client",
              "Venue",
              "Feature",
              "Billing",
              "Admin",
              "System",
            ].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </SASelect>
        </div>
      </SACard>

      <SADataTable columns={columns} data={rows} pageSize={12} />
    </div>
  );
}
