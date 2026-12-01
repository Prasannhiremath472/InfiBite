"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Shield, CheckCircle2 } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { SuperAdminRole } from "@/super-admin/types";
import { formatUKDateTime } from "@/super-admin/utils/formatters";
import { getRoleBadgeTone } from "@/super-admin/utils/permissions";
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

export default function SuperAdminUsersPage() {
  const {
    db,
    currentUser,
    can,
    addSuperAdminUser,
    updateSuperAdminUser,
    signInAsRole,
    pushToast,
  } = useSuperAdmin();

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "Support Admin" as SuperAdminRole,
    twoFactorEnabled: true,
  });

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Super Admin Users"
        description="Manage internal Hospitalia platform engineering, finance, and support operators."
        badge={
          <SABadge variant="neutral">
            {db.superAdminUsers.length} Team Members
          </SABadge>
        }
        actions={
          <div className="flex items-center gap-2">
            <Link href="/super-admin/roles">
              <SAButton variant="outline" size="sm">
                <Shield className="w-3.5 h-3.5" />
                <span>Roles & Permissions</span>
              </SAButton>
            </Link>
            <SAButton
              variant="primary"
              size="md"
              onClick={() => {
                if (!can("system:users")) {
                  pushToast({
                    title: "Permission required",
                    description:
                      "Your current role cannot create internal Super Admin users.",
                    variant: "warning",
                  });
                  return;
                }
                setAddOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Team Member</span>
            </SAButton>
          </div>
        }
      />

      <SACard noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Team Member</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">2FA</th>
                <th className="px-4 py-3 font-semibold">Last Active</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {db.superAdminUsers.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr key={u.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded bg-[#064E3B] text-white text-[11px] font-semibold flex items-center justify-center">
                          {u.avatarInitials}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-950">
                            {u.name}{" "}
                            {isSelf && (
                              <span className="text-[10px] text-emerald-700 font-medium">
                                (You)
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-400">
                            {u.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <SABadge variant={getRoleBadgeTone(u.role)}>
                        {u.role}
                      </SABadge>
                    </td>
                    <td className="px-4 py-3">
                      {u.twoFactorEnabled ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                        </span>
                      ) : (
                        <span className="text-zinc-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {formatUKDateTime(u.lastActiveAt)}
                    </td>
                    <td className="px-4 py-3">
                      <SABadge variant={statusBadgeVariant(u.status)} dot>
                        {u.status}
                      </SABadge>
                    </td>
                    <td className="px-4 py-3 flex items-center gap-1.5">
                      {!isSelf && u.status === "Active" && (
                        <SAButton
                          variant="outline"
                          size="xs"
                          onClick={() => signInAsRole(u.role)}
                        >
                          Impersonate Role
                        </SAButton>
                      )}
                      {u.role !== "Super Owner" && can("system:users") && (
                        <SAButton
                          variant="ghost"
                          size="xs"
                          onClick={() =>
                            updateSuperAdminUser(u.id, {
                              status:
                                u.status === "Active" ? "Suspended" : "Active",
                            })
                          }
                        >
                          {u.status === "Active" ? "Suspend" : "Activate"}
                        </SAButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SACard>

      <SAModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Internal Super Admin User"
        maxWidth="md"
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            addSuperAdminUser({
              ...form,
              status: "Active",
            });
            setAddOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Full Name *</label>
            <SAInput
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. James Kensington"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Work Email *</label>
            <SAInput
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="james@hospitalia.co.uk"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Role</label>
            <SASelect
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as SuperAdminRole })
              }
            >
              {["Super Admin", "Finance Admin", "Support Admin"].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SASelect>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Add Team Member
            </SAButton>
          </div>
        </form>
      </SAModal>
    </div>
  );
}
