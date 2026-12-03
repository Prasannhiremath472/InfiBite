import { iso, json } from '../utils/mappers.js';

/** Internal user object (includes password hash — never send this to clients). */
export function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    orgStatus: row.org_status,
    phone: row.phone ?? '',
    designation: row.designation ?? '',
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    status: row.status,
    avatarUrl: row.avatar_url,
    preferences: json(row.preferences, {}),
    inviteExpiresAt: row.invite_expires_at,
    lastActiveAt: row.last_active_at,
    createdAt: row.created_at,
    venueIds: json(row.venue_ids, []) ?? [],
  };
}

export function relativeTime(date, now = new Date()) {
  if (!date) return 'Never';
  const seconds = Math.max(0, Math.floor((now - new Date(date)) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** The signed-in user ("me"). */
export function toSelf(user) {
  return {
    id: user.id,
    organizationId: user.organizationId,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    avatar: user.avatarUrl ?? '',
    assignedVenues: user.venueIds,
    preferences: user.preferences,
    lastActiveAt: iso(user.lastActiveAt),
  };
}

/** `TeamMember` shape used by the admin dashboard. allVenueIds fills in for Owner/Admin. */
export function toTeamMember(user, allVenueIds = [], allVenuesRoles = new Set(['Owner', 'Admin'])) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    assignedVenues: allVenuesRoles.has(user.role) ? allVenueIds : user.venueIds,
    status: user.status === 'Disabled' ? 'Invited' : user.status,
    accountStatus: user.status,
    avatar: user.avatarUrl ?? '',
    lastActive: relativeTime(user.lastActiveAt),
    lastActiveAt: iso(user.lastActiveAt),
  };
}
