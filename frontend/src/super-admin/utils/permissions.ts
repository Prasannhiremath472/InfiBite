import type { SuperAdminRole } from "../types";

export interface PermissionDef {
  key: string;
  label: string;
  group: string;
  description: string;
}

/** Every permission the platform console understands. The API enforces the same keys. */
export const ALL_PERMISSIONS: PermissionDef[] = [
  { key: "clients:view", label: "View clients", group: "Clients", description: "See client accounts, admins and venues" },
  { key: "clients:create", label: "Onboard clients", group: "Clients", description: "Create clients through onboarding" },
  { key: "clients:edit", label: "Edit clients", group: "Clients", description: "Update client details, venues and admins" },
  { key: "clients:suspend", label: "Suspend / reactivate clients", group: "Clients", description: "Block or restore a client's access" },
  { key: "clients:delete", label: "Delete clients", group: "Clients", description: "Permanently remove a client and its data" },
  { key: "plans:manage", label: "Manage plans & features", group: "Plans", description: "Create plans, set entitlements and feature flags" },
  { key: "subscriptions:manage", label: "Manage subscriptions", group: "Billing", description: "Change plans, discounts and trials" },
  { key: "billing:view", label: "View billing", group: "Billing", description: "See invoices, transactions and revenue" },
  { key: "billing:manage", label: "Manage invoices & refunds", group: "Billing", description: "Create invoices, mark paid, send reminders, refund" },
  { key: "support:manage", label: "Handle support tickets", group: "Support", description: "Reply to and triage client tickets" },
  { key: "analytics:view", label: "View platform analytics", group: "Insights", description: "Platform-wide usage analytics" },
  { key: "audit:view", label: "View audit logs", group: "Insights", description: "Read the platform audit trail" },
  { key: "system:users", label: "Manage platform users", group: "System", description: "Invite staff and change their roles" },
  { key: "system:settings", label: "Platform settings", group: "System", description: "Tax, retention, security and integrations" },
];

export function getRoleBadgeTone(role: SuperAdminRole): "emerald" | "amber" | "sky" | "rose" | "neutral" {
  switch (role) {
    case "Super Owner":
      return "emerald";
    case "Super Admin":
      return "sky";
    case "Finance Admin":
      return "amber";
    case "Support Admin":
      return "neutral";
    default:
      return "neutral";
  }
}
