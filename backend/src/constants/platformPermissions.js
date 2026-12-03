/** Platform console permissions and the default grant per staff role (editable at runtime in the database). */
export const PLATFORM_ROLES = ['Super Owner', 'Super Admin', 'Finance Admin', 'Support Admin'];

export const PLATFORM_PERMISSIONS = [
  'clients:view', 'clients:create', 'clients:edit', 'clients:suspend', 'clients:delete',
  'plans:manage', 'subscriptions:manage', 'billing:view', 'billing:manage',
  'support:manage', 'analytics:view', 'audit:view', 'system:users', 'system:settings',
];

export const DEFAULT_ROLE_PERMISSIONS = {
  'Super Owner': PLATFORM_PERMISSIONS,
  'Super Admin': [
    'clients:view', 'clients:create', 'clients:edit', 'clients:suspend', 'plans:manage', 'subscriptions:manage',
    'billing:view', 'support:manage', 'analytics:view', 'audit:view',
  ],
  'Finance Admin': ['clients:view', 'subscriptions:manage', 'billing:view', 'billing:manage', 'analytics:view', 'audit:view'],
  'Support Admin': ['clients:view', 'clients:edit', 'support:manage'],
};
