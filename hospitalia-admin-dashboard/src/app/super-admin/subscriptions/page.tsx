"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Search, Eye } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { SubscriptionRecord } from "@/super-admin/types";
import { formatGBPExact, formatUKDate } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SACard,
  SAInput,
  SAPageHeader,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

interface SubRow extends SubscriptionRecord {
  clientName: string;
}

export default function SubscriptionsPage() {
  const router = useRouter();
  const { db } = useSuperAdmin();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const rows = useMemo<SubRow[]>(() => {
    return db.subscriptions
      .map((s) => ({
        ...s,
        clientName:
          db.clients.find((c) => c.id === s.clientId)?.businessName ??
          s.clientId,
      }))
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            r.id.toLowerCase().includes(q) ||
            r.clientName.toLowerCase().includes(q) ||
            r.planNameSnapshot.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        return true;
      });
  }, [db.clients, db.subscriptions, search, statusFilter]);

  const columns: ColumnDef<SubRow, unknown>[] = [
    {
      accessorKey: "id",
      header: "Subscription ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-zinc-600">
          {row.original.id}
        </span>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client Name",
      cell: ({ row }) => (
        <Link
          href={`/super-admin/subscriptions/${row.original.id}`}
          className="font-semibold text-zinc-950 hover:text-[#064E3B]"
        >
          {row.original.clientName}
        </Link>
      ),
    },
    {
      accessorKey: "planNameSnapshot",
      header: "Plan",
      cell: ({ row }) => (
        <SABadge variant="neutral">{row.original.planNameSnapshot}</SABadge>
      ),
    },
    {
      accessorKey: "billingCycle",
      header: "Cycle",
    },
    {
      accessorKey: "effectiveMonthlyGBP",
      header: "Amount",
      cell: ({ row }) => {
        const isAnnual = row.original.billingCycle === "Annual";
        return (
          <span className="font-semibold tabular-nums text-zinc-900">
            {formatGBPExact(
              isAnnual
                ? row.original.effectiveAnnualGBP
                : row.original.effectiveMonthlyGBP
            )}
            <span className="text-[11px] font-normal text-zinc-500">
              /{isAnnual ? "yr" : "mo"}
            </span>
          </span>
        );
      },
    },
    {
      accessorKey: "startDate",
      header: "Start Date",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500 tabular-nums">
          {formatUKDate(row.original.startDate)}
        </span>
      ),
    },
    {
      accessorKey: "nextBillingDate",
      header: "Next Billing",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-700 tabular-nums">
          {formatUKDate(row.original.nextBillingDate)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <SABadge variant={statusBadgeVariant(row.original.status)} dot>
          {row.original.status}
        </SABadge>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          href={`/super-admin/subscriptions/${row.original.id}`}
          className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 inline-flex"
          onClick={(e) => e.stopPropagation()}
        >
          <Eye className="w-3.5 h-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Subscriptions"
        description="Manage recurring client contracts, trials, plan upgrades, discounts, and billing cycles."
        badge={
          <SABadge variant="neutral">
            {db.subscriptions.length} Contracts
          </SABadge>
        }
      />

      <SACard className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscription ID, client, or plan..."
              className="pl-8"
            />
          </div>

          <div className="inline-flex flex-wrap bg-zinc-100 p-0.5 rounded-md text-xs">
            {["All", "Trialing", "Active", "Past Due", "Suspended", "Cancelled", "Expired"].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    statusFilter === s
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-600"
                  }`}
                >
                  {s}
                </button>
              )
            )}
          </div>
        </div>
      </SACard>

      <SADataTable
        columns={columns}
        data={rows}
        pageSize={10}
        onRowClick={(r) => router.push(`/super-admin/subscriptions/${r.id}`)}
      />
    </div>
  );
}
