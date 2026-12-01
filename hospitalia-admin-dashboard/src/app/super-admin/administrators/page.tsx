"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  Search,
  KeyRound,
  Activity,
  Power,
  ShieldCheck,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { ClientAdmin, ClientAdminRole } from "@/super-admin/types";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAModal,
  SAPageHeader,
  SASelect,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";

interface AdminRow extends ClientAdmin {
  clientName: string;
}

export default function ClientAdministratorsPage() {
  const {
    db,
    inviteClientAdmin,
    updateClientAdminRole,
    resetClientAdminAccess,
    toggleClientAdminStatus,
  } = useSuperAdmin();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [activityTarget, setActivityTarget] = useState<AdminRow | null>(null);

  const [inviteForm, setInviteForm] = useState({
    clientId: db.clients[0]?.id ?? "",
    fullName: "",
    email: "",
    phone: "+44 7700 900000",
    designation: "Operations Manager",
    role: "Admin" as ClientAdminRole,
  });

  const rows = useMemo<AdminRow[]>(() => {
    return db.clientAdmins
      .map((a) => ({
        ...a,
        clientName:
          db.clients.find((c) => c.id === a.clientId)?.businessName ??
          a.clientId,
      }))
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            r.fullName.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.clientName.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (roleFilter !== "All" && r.role !== roleFilter) return false;
        return true;
      });
  }, [db.clientAdmins, db.clients, roleFilter, search]);

  const columns: ColumnDef<AdminRow, unknown>[] = [
    {
      accessorKey: "fullName",
      header: "Administrator",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-zinc-950">{row.original.fullName}</p>
          <p className="text-[11px] text-zinc-500">
            {row.original.designation}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-600">{row.original.email}</span>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client",
      cell: ({ row }) => (
        <Link
          href={`/super-admin/clients/${row.original.clientId}`}
          className="font-medium text-zinc-800 hover:text-[#064E3B]"
        >
          {row.original.clientName}
        </Link>
      ),
    },
    {
      accessorKey: "role",
      header: "Assigned Role",
      cell: ({ row }) => (
        <SASelect
          value={row.original.role}
          onChange={(e) =>
            updateClientAdminRole(
              row.original.id,
              e.target.value as ClientAdminRole
            )
          }
          className="h-7 w-28 text-xs"
        >
          {["Owner", "Admin", "Manager", "Staff"].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SASelect>
      ),
    },
    {
      accessorKey: "lastLoginAt",
      header: "Last Login",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500">
          {row.original.lastLoginAt
            ? formatUKDateTime(row.original.lastLoginAt)
            : "Invite Pending"}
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
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <SAButton
            variant="outline"
            size="xs"
            onClick={() => resetClientAdminAccess(row.original.id)}
            title="Issue Secure Access Reset Token"
          >
            <KeyRound className="w-3 h-3" />
            <span>Reset</span>
          </SAButton>
          <SAButton
            variant="ghost"
            size="xs"
            onClick={() => setActivityTarget(row.original)}
            title="View Login Activity"
          >
            <Activity className="w-3.5 h-3.5" />
          </SAButton>
          <SAButton
            variant="ghost"
            size="xs"
            onClick={() => toggleClientAdminStatus(row.original.id)}
            title="Activate / Deactivate"
          >
            <Power className="w-3.5 h-3.5" />
          </SAButton>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Client Administrators"
        description="Manage tenant owners, managers, and staff access using secure invitation tokens."
        badge={
          <SABadge variant="neutral">
            {db.clientAdmins.length} Administrators
          </SABadge>
        }
        actions={
          <SAButton
            variant="primary"
            size="md"
            onClick={() => setInviteOpen(true)}
          >
            <Plus className="w-4 h-4" />
            <span>Invite Administrator</span>
          </SAButton>
        }
      />

      <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center gap-2 text-xs text-zinc-600">
        <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" />
        <span>
          Security Policy: Plaintext passwords are never stored or displayed. Invitations and access resets issue single-use verification tokens.
        </span>
      </div>

      <SACard className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or client..."
              className="pl-8"
            />
          </div>
          <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
            {["All", "Owner", "Admin", "Manager", "Staff"].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded font-medium ${
                  roleFilter === r
                    ? "bg-white text-zinc-950 shadow-2xs"
                    : "text-zinc-600"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </SACard>

      <SADataTable columns={columns} data={rows} pageSize={10} />

      {/* Invite Admin Modal */}
      <SAModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Client Administrator"
        description="Send a secure onboarding invitation link."
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            inviteClientAdmin(inviteForm);
            setInviteOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Client Business *</label>
            <SASelect
              value={inviteForm.clientId}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, clientId: e.target.value })
              }
            >
              {db.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </SASelect>
          </div>
          <div>
            <label className="block font-medium mb-1">Full Name *</label>
            <SAInput
              required
              value={inviteForm.fullName}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, fullName: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Email Address *</label>
              <SAInput
                required
                type="email"
                value={inviteForm.email}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, email: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Phone</label>
              <SAInput
                value={inviteForm.phone}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, phone: e.target.value })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Designation</label>
              <SAInput
                value={inviteForm.designation}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, designation: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Role</label>
              <SASelect
                value={inviteForm.role}
                onChange={(e) =>
                  setInviteForm({
                    ...inviteForm,
                    role: e.target.value as ClientAdminRole,
                  })
                }
              >
                {["Owner", "Admin", "Manager", "Staff"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SASelect>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Generate & Send Invite
            </SAButton>
          </div>
        </form>
      </SAModal>

      {/* Login Activity Modal */}
      <SAModal
        isOpen={Boolean(activityTarget)}
        onClose={() => setActivityTarget(null)}
        title={`Login Activity — ${activityTarget?.fullName ?? ""}`}
        description={activityTarget?.email}
      >
        {activityTarget && (
          <div className="space-y-2 text-xs">
            {activityTarget.loginActivity.length === 0 ? (
              <p className="text-zinc-500 py-4 text-center">
                No recorded session activity yet.
              </p>
            ) : (
              activityTarget.loginActivity.map((la) => (
                <div
                  key={la.id}
                  className="p-3 rounded border border-zinc-200 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{la.device}</p>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      {la.ipPlaceholder}
                    </p>
                  </div>
                  <div className="text-right">
                    <SABadge variant="emerald">{la.outcome}</SABadge>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {formatUKDateTime(la.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </SAModal>
    </div>
  );
}
