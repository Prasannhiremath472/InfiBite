import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId, randomToken, sha256 } from '../utils/security.js';
import { ALL_VENUES_ROLES } from '../constants/permissions.js';
import * as userRepo from '../repositories/user.repository.js';
import * as venueRepo from '../repositories/venue.repository.js';
import * as authRepo from '../repositories/auth.repository.js';
import { toTeamMember } from '../models/user.model.js';
import * as audit from './audit.service.js';

const RANK = { Owner: 3, Admin: 2, Manager: 1, Staff: 0 };
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Owners can manage anyone; others only roles strictly below their own. */
const canAssignRole = (actor, role) => actor.role === 'Owner' || RANK[role] < RANK[actor.role];
const canManage = (actor, target) => actor.role === 'Owner' || RANK[target.role] < RANK[actor.role];

const inviteUrl = (token) => `${env.adminAppUrl}/accept-invite?token=${encodeURIComponent(token)}`;

async function resolveVenueIds(organizationId, venueIds, conn) {
  const valid = await venueRepo.filterIdsInOrganization([...new Set(venueIds)], organizationId, conn);
  if (valid.length !== new Set(venueIds).size) {
    throw ApiError.unprocessable('One or more venues do not belong to your organization', 'INVALID_VENUE');
  }
  return valid;
}

export async function list(user) {
  const [users, allVenueIds] = await Promise.all([
    userRepo.listByOrganization(user.organizationId),
    venueRepo.listIdsInOrganization(user.organizationId),
  ]);
  return users.map((u) => toTeamMember(u, allVenueIds));
}

export async function create(actor, body) {
  const { user } = actor;
  if (!canAssignRole(user, body.role)) throw ApiError.forbidden('You cannot assign this role', 'ROLE_NOT_ALLOWED');
  if (await userRepo.findByEmail(body.email)) throw ApiError.conflict('A user with this email already exists', 'EMAIL_ALREADY_EXISTS');

  const token = randomToken(32);
  const id = newId();
  await withTransaction(async (conn) => {
    const venueIds = ALL_VENUES_ROLES.has(body.role) ? [] : await resolveVenueIds(user.organizationId, body.assignedVenues, conn);
    await userRepo.create(conn, {
      id,
      organizationId: user.organizationId,
      name: body.name,
      email: body.email,
      role: body.role,
      status: 'Invited',
      avatarUrl: body.avatar,
      inviteTokenHash: sha256(token),
      inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });
    await userRepo.setVenues(conn, id, venueIds);
  });

  await audit.record(actor, 'team.invite', 'user', id, { role: body.role });
  const allVenueIds = await venueRepo.listIdsInOrganization(user.organizationId);
  // No email provider is wired up yet, so the one-time link is returned to the inviter to share.
  return { member: toTeamMember(await userRepo.findById(id), allVenueIds), inviteUrl: inviteUrl(token) };
}

async function loadTarget(actor, userId, conn) {
  const target = await userRepo.findInOrganization(userId, actor.user.organizationId, conn);
  if (!target) throw ApiError.notFound('Team member not found', 'TEAM_MEMBER_NOT_FOUND');
  return target;
}

async function assertNotLastOwner(target, conn) {
  if (target.role === 'Owner' && (await userRepo.countActiveOwners(target.organizationId, target.id, conn)) === 0) {
    throw ApiError.conflict('An organization must keep at least one active owner', 'LAST_OWNER');
  }
}

export async function update(actor, userId, patch) {
  const { user } = actor;
  await withTransaction(async (conn) => {
    const target = await loadTarget(actor, userId, conn);
    const isSelf = target.id === user.id;

    if (!isSelf && !canManage(user, target)) throw ApiError.forbidden('You cannot modify this team member', 'ROLE_NOT_ALLOWED');
    if (isSelf && (patch.role !== undefined || patch.status !== undefined || patch.assignedVenues !== undefined)) {
      throw ApiError.forbidden('You cannot change your own role, status or venues', 'SELF_MODIFICATION');
    }
    if (patch.role !== undefined && !canAssignRole(user, patch.role)) {
      throw ApiError.forbidden('You cannot assign this role', 'ROLE_NOT_ALLOWED');
    }
    if ((patch.role !== undefined && patch.role !== 'Owner') || patch.status === 'Disabled') {
      await assertNotLastOwner(target, conn);
    }
    // Invitations are only completed by the invitee choosing a password; status can't shortcut that.
    if (patch.status !== undefined && target.status === 'Invited') {
      throw ApiError.unprocessable('Remove the member to cancel a pending invitation', 'INVALID_STATUS');
    }

    const { assignedVenues, ...rest } = patch;
    const fields = { ...rest };
    if (rest.avatar !== undefined) { fields.avatarUrl = rest.avatar; delete fields.avatar; }
    await userRepo.update(conn, target.id, fields);

    const role = patch.role ?? target.role;
    if (assignedVenues !== undefined || (patch.role !== undefined && ALL_VENUES_ROLES.has(role))) {
      const ids = ALL_VENUES_ROLES.has(role) ? [] : await resolveVenueIds(user.organizationId, assignedVenues ?? target.venueIds, conn);
      await userRepo.setVenues(conn, target.id, ids);
    }
    if (patch.status === 'Disabled' || patch.role !== undefined) {
      await authRepo.revokeAllForUser(target.id, conn); // force re-login with the new permissions
    }
  });

  await audit.record(actor, 'team.update', 'user', userId, { fields: Object.keys(patch) });
  const allVenueIds = await venueRepo.listIdsInOrganization(user.organizationId);
  return toTeamMember(await userRepo.findById(userId), allVenueIds);
}

export async function remove(actor, userId) {
  await withTransaction(async (conn) => {
    const target = await loadTarget(actor, userId, conn);
    if (target.id === actor.user.id) throw ApiError.forbidden('You cannot remove yourself', 'SELF_MODIFICATION');
    if (!canManage(actor.user, target)) throw ApiError.forbidden('You cannot remove this team member', 'ROLE_NOT_ALLOWED');
    await assertNotLastOwner(target, conn);
    await userRepo.remove(conn, target.id);
  });
  await audit.record(actor, 'team.remove', 'user', userId);
}

export async function resendInvite(actor, userId) {
  const target = await loadTarget(actor, userId);
  if (!canManage(actor.user, target)) throw ApiError.forbidden('You cannot manage this team member', 'ROLE_NOT_ALLOWED');
  if (target.status !== 'Invited') throw ApiError.conflict('This member has already accepted the invitation', 'ALREADY_ACTIVE');
  const token = randomToken(32);
  await userRepo.setInvite(undefined, target.id, sha256(token), new Date(Date.now() + INVITE_TTL_MS));
  await audit.record(actor, 'team.invite_resent', 'user', target.id);
  return { inviteUrl: inviteUrl(token) };
}
