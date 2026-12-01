"use client";

import React from "react";
import { Lock } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import {
  ALL_PERMISSIONS,
  getRoleBadgeTone,
} from "@/super-admin/utils/permissions";
import {
  SABadge,
  SACard,
  SAPageHeader,
  SASwitch,
} from "@/components/super-admin/ui/Primitives";

export default function RolesPermissionsPage() {
  const { db, can, toggleRolePermission } = useSuperAdmin();
  const canEdit = can("system:settings") || can("system:users");

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Roles & Permissions"
        description="Configure Role-Based Access Control (RBAC) across Super Owner, Super Admin, Finance Admin, and Support Admin."
        badge={<SABadge variant="emerald">4 Internal Roles</SABadge>}
      />

      {/* Role Cards Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {db.rolePermissions.map((rc) => (
          <SACard key={rc.role} className="space-y-2">
            <div className="flex items-center justify-between">
              <SABadge variant={getRoleBadgeTone(rc.role)}>{rc.role}</SABadge>
              {rc.isImmutableOwner && (
                <span className="text-[11px] text-zinc-400 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {rc.description}
            </p>
            <p className="text-[11px] font-semibold text-zinc-900 pt-1">
              {rc.permissions.length} / {ALL_PERMISSIONS.length} permissions
            </p>
          </SACard>
        ))}
      </div>

      {/* RBAC Matrix */}
      <SACard noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Permission</th>
                {db.rolePermissions.map((rc) => (
                  <th
                    key={rc.role}
                    className="px-4 py-3 font-semibold text-center"
                  >
                    {rc.role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{perm.label}</p>
                    <p className="text-[11px] text-zinc-500">
                      {perm.group} · {perm.description}
                    </p>
                  </td>
                  {db.rolePermissions.map((rc) => {
                    const enabled = rc.permissions.includes(perm.key);
                    const disabled =
                      !canEdit ||
                      Boolean(rc.isImmutableOwner) ||
                      perm.key === "ownership:transfer";
                    return (
                      <td key={rc.role} className="px-4 py-3 text-center">
                        <div className="inline-flex justify-center">
                          <SASwitch
                            checked={enabled}
                            disabled={disabled}
                            onChange={() =>
                              toggleRolePermission(rc.role, perm.key)
                            }
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SACard>
    </div>
  );
}
