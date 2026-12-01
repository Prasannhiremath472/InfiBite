"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import {
  UserPlus,
  Search,
  Eye,
  Edit3,
  PauseCircle,
  PlayCircle,
  Trash2,
  Sliders,
  Repeat,
  Store,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { Client, ClientBusinessType } from "@/super-admin/types";
import { formatGBPExact, formatUKDate } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SAButton,
  SACard,
  SAConfirmDialog,
  SAInput,
  SAModal,
  SAPageHeader,
  SASelect,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

interface ClientRow extends Client {
  primaryAdminName: string;
  venueCount: number;
  planName: string;
  planId: string;
  monthlyFee: number;
  subscriptionId?: string;
}

export default function ClientsPage() {
  const router = useRouter();
  const {
    db,
    can,
    updateClient,
    suspendClient,
    reactivateClient,
    deleteClient,
    pushToast,
  } = useSuperAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [planFilter, setPlanFilter] = useState<string>("All");

  // Modals
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<Client | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [permanentDelete, setPermanentDelete] = useState(false);

  const rows = useMemo<ClientRow[]>(() => {
    return db.clients
      .map((client) => {
        const owner =
          db.clientAdmins.find(
            (a) => a.clientId === client.id && a.role === "Owner"
          ) ?? db.clientAdmins.find((a) => a.clientId === client.id);
        const venueCount = db.venues.filter(
          (v) => v.clientId === client.id
        ).length;
        const sub = db.subscriptions.find((s) => s.clientId === client.id);
        return {
          ...client,
          primaryAdminName: owner?.fullName ?? "Unassigned",
          venueCount,
          planName: sub?.planNameSnapshot ?? "No Plan",
          planId: sub?.planId ?? "",
          monthlyFee: sub?.effectiveMonthlyGBP ?? 0,
          subscriptionId: sub?.id,
        };
      })
      .filter((row) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            row.businessName.toLowerCase().includes(q) ||
            row.businessEmail.toLowerCase().includes(q) ||
            row.id.toLowerCase().includes(q) ||
            row.city.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter !== "All" && row.status !== statusFilter) return false;
        if (planFilter !== "All" && row.planName !== planFilter) return false;
        return true;
      });
  }, [db.clientAdmins, db.clients, db.subscriptions, db.venues, planFilter, search, statusFilter]);

  const columns: ColumnDef<ClientRow, unknown>[] = [
    {
      accessorKey: "id",
      header: "Client ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-zinc-600">
          {row.original.id}
        </span>
      ),
    },
    {
      accessorKey: "businessName",
      header: "Business Name",
      cell: ({ row }) => (
        <div>
          <Link
            href={`/super-admin/clients/${row.original.id}`}
            className="font-semibold text-zinc-950 hover:text-[#064E3B] transition-colors"
          >
            {row.original.businessName}
          </Link>
          <p className="text-[11px] text-zinc-500">
            {row.original.city} · {row.original.businessEmail}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "businessType",
      header: "Type",
      cell: ({ row }) => (
        <SABadge variant="outline">{row.original.businessType}</SABadge>
      ),
    },
    {
      accessorKey: "primaryAdminName",
      header: "Primary Admin",
    },
    {
      accessorKey: "venueCount",
      header: "Venues",
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">
          {row.original.venueCount}
        </span>
      ),
    },
    {
      accessorKey: "planName",
      header: "Plan",
      cell: ({ row }) => (
        <SABadge variant="neutral">{row.original.planName}</SABadge>
      ),
    },
    {
      accessorKey: "monthlyFee",
      header: "Monthly (£)",
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-zinc-900">
          {formatGBPExact(row.original.monthlyFee)}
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
      accessorKey: "createdAt",
      header: "Registered",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500 tabular-nums">
          {formatUKDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              href={`/super-admin/clients/${c.id}`}
              title="View Details"
              className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950"
            >
              <Eye className="w-3.5 h-3.5" />
            </Link>
            <button
              title="Edit Client"
              onClick={() => setEditingClient(c)}
              className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <Link
              href={`/super-admin/clients/${c.id}?tab=subscription`}
              title="Manage Subscription"
              className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950"
            >
              <Repeat className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={`/super-admin/clients/${c.id}?tab=features`}
              title="Manage Features"
              className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950"
            >
              <Sliders className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={`/super-admin/clients/${c.id}?tab=venues`}
              title="View Venues"
              className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950"
            >
              <Store className="w-3.5 h-3.5" />
            </Link>
            {c.status === "Suspended" ? (
              <button
                title="Reactivate Account"
                onClick={() => reactivateClient(c.id)}
                className="p-1.5 rounded hover:bg-emerald-50 text-emerald-700"
              >
                <PlayCircle className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                title="Suspend Account"
                onClick={() => {
                  if (!can("clients:suspend")) {
                    pushToast({
                      title: "Permission required",
                      description: "Your role cannot suspend client accounts.",
                      variant: "warning",
                    });
                    return;
                  }
                  setSuspendReason("");
                  setSuspendTarget(c);
                }}
                className="p-1.5 rounded hover:bg-amber-50 text-amber-700"
              >
                <PauseCircle className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              title="Delete / Archive Account"
              onClick={() => {
                if (!can("clients:delete")) {
                  pushToast({
                    title: "Super Owner required",
                    description:
                      "Only Super Owner can delete or archive client tenants.",
                    variant: "error",
                  });
                  return;
                }
                setPermanentDelete(false);
                setDeleteTarget(c);
              }}
              className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="All Clients"
        description="Manage UK hospitality tenants, subscriptions, venues, and account lifecycles."
        badge={<SABadge variant="neutral">{db.clients.length} Tenants</SABadge>}
        actions={
          <Link href="/super-admin/onboarding">
            <SAButton variant="primary" size="md">
              <UserPlus className="w-4 h-4" />
              <span>Add New Client</span>
            </SAButton>
          </Link>
        }
      />

      {/* Search & Filter Toolbar */}
      <SACard className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by business name, email, city or Client ID..."
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Pills */}
            <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
              {["All", "Active", "Trial", "Suspended", "Cancelled"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Plan Select */}
            <SASelect
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="w-40 h-8 text-xs"
            >
              <option value="All">All Plans</option>
              {db.plans.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </SASelect>
          </div>
        </div>
      </SACard>

      {/* Clients Table */}
      <SADataTable
        columns={columns}
        data={rows}
        pageSize={10}
        onRowClick={(r) => router.push(`/super-admin/clients/${r.id}`)}
      />

      {/* Edit Client Modal */}
      <SAModal
        isOpen={Boolean(editingClient)}
        onClose={() => setEditingClient(null)}
        title={`Edit Client — ${editingClient?.businessName ?? ""}`}
        maxWidth="lg"
      >
        {editingClient && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              updateClient(editingClient.id, editingClient);
              setEditingClient(null);
            }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Name
                </label>
                <SAInput
                  value={editingClient.businessName}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      businessName: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Type
                </label>
                <SASelect
                  value={editingClient.businessType}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      businessType: e.target.value as ClientBusinessType,
                    })
                  }
                >
                  {["Restaurant", "Cafe", "Pub", "Hotel", "Bar", "Other"].map(
                    (t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    )
                  )}
                </SASelect>
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Business Email
                </label>
                <SAInput
                  value={editingClient.businessEmail}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      businessEmail: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Billing Contact
                </label>
                <SAInput
                  value={editingClient.billingContact}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      billingContact: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  Phone
                </label>
                <SAInput
                  value={editingClient.businessPhone}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      businessPhone: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">
                  City
                </label>
                <SAInput
                  value={editingClient.city}
                  onChange={(e) =>
                    setEditingClient({
                      ...editingClient,
                      city: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100">
              <SAButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingClient(null)}
              >
                Cancel
              </SAButton>
              <SAButton type="submit" variant="primary" size="sm">
                Save Changes
              </SAButton>
            </div>
          </form>
        )}
      </SAModal>

      {/* Suspend Confirmation */}
      <SAConfirmDialog
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        onConfirm={() => {
          if (suspendTarget) suspendClient(suspendTarget.id, suspendReason);
        }}
        title={`Suspend ${suspendTarget?.businessName ?? ""}?`}
        message="Suspending this tenant pauses Guest Hub QR/NFC menus and locks Venue Admin access while preserving all data."
        confirmLabel="Suspend Account"
        danger
      >
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">
            Suspension Reason (recorded in Audit Log)
          </label>
          <SAInput
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="e.g. Overdue UK VAT invoice or requested pause"
          />
        </div>
      </SAConfirmDialog>

      {/* Delete / Archive Confirmation */}
      <SAConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteClient(deleteTarget.id, permanentDelete);
          if (!res.ok && res.error) {
            pushToast({
              title: "Retention Safeguard Blocked Purge",
              description: res.error,
              variant: "error",
            });
          }
        }}
        title={`Archive or Delete ${deleteTarget?.businessName ?? ""}?`}
        message={`HOSPITALIA enforces a ${db.settings.deletedClientRetentionDays}-day retention safeguard. Archiving cancels the subscription and locks data for recovery; permanent purge requires zero unpaid invoices.`}
        confirmLabel={permanentDelete ? "Permanently Purge" : "Archive with Retention"}
        danger
      >
        <label className="flex items-center gap-2 text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-md p-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={permanentDelete}
            onChange={(e) => setPermanentDelete(e.target.checked)}
          />
          <span>
            Bypass {db.settings.deletedClientRetentionDays}-day archive and permanently purge tenant records
          </span>
        </label>
      </SAConfirmDialog>
    </div>
  );
}
