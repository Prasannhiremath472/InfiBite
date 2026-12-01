/**
 * Role -> permission matrix. Enforced server-side by requirePermission().
 * Owner/Admin may act on every venue of their organization; Manager/Staff only on assigned venues.
 */
export const ROLES = ['Owner', 'Admin', 'Manager', 'Staff'];

export const ALL_VENUES_ROLES = new Set(['Owner', 'Admin']);

const STAFF = [
  'venue:read',
  'menu:read',
  'menu:availability',
  'plaque:read',
  'member:read',
  'stamp:add',
  'feedback:read',
  'order:read',
  'order:write',
  'staffcall:read',
  'staffcall:write',
  'bill:read',
  'bill:write', // generate a bill and confirm payment (cashier / counter staff)
];

const MANAGER = [
  ...STAFF,
  'menu:write',
  'plaque:write',
  'member:write',
  'feedback:write',
  'analytics:read',
  'report:export',
  'venue:update',
  'integration:read',
  'bill:void',
];

const ADMIN = [...MANAGER, 'integration:write', 'team:read', 'team:write', 'audit:read'];

const OWNER = [...ADMIN, 'venue:create', 'venue:delete'];

export const PERMISSIONS = {
  Owner: new Set(OWNER),
  Admin: new Set(ADMIN),
  Manager: new Set(MANAGER),
  Staff: new Set(STAFF),
};

export const can = (role, permission) => PERMISSIONS[role]?.has(permission) ?? false;
