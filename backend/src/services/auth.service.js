import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId, randomToken, sha256 } from '../utils/security.js';
import { signAccessToken } from '../middleware/auth.js';
import * as userRepo from '../repositories/user.repository.js';
import * as authRepo from '../repositories/auth.repository.js';
import { toSelf } from '../models/user.model.js';
import * as audit from './audit.service.js';

const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

export const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

const refreshExpiry = () => new Date(Date.now() + env.auth.refreshTtlDays * 24 * 60 * 60 * 1000);

async function issueTokens(user, { familyId = newId(), conn } = {}) {
  const refreshToken = randomToken(48);
  await authRepo.insertRefreshToken(conn, {
    id: newId(),
    userId: user.id,
    familyId,
    tokenHash: sha256(refreshToken),
    expiresAt: refreshExpiry(),
  });
  return { accessToken: signAccessToken(user), refreshToken, expiresIn: env.auth.accessTtlMinutes * 60 };
}

export async function login({ email, password }, ip) {
  const user = await userRepo.findByEmail(email);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.status !== 'Active') {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }
  const org = await authRepo.findOrganization(user.organizationId);
  if (!org || org.status !== 'active') {
    throw ApiError.forbidden('This organization is suspended', 'ORGANIZATION_SUSPENDED');
  }

  const tokens = await issueTokens(user);
  await userRepo.touchLastActive(user.id);
  await audit.record({ user, ip }, 'auth.login', 'user', user.id);
  return { ...tokens, user: toSelf(user) };
}

/** Rotate a refresh token. Re-use of an already-rotated token revokes the whole family. */
export async function refresh(rawToken) {
  if (!rawToken) throw ApiError.unauthorized('Missing refresh token', 'REFRESH_TOKEN_MISSING');

  const outcome = await withTransaction(async (conn) => {
    const stored = await authRepo.findRefreshToken(sha256(rawToken), conn);
    if (!stored) return { error: 'invalid' };
    if (stored.revokedAt) {
      await authRepo.revokeFamily(conn, stored.familyId);
      return { error: 'reuse' };
    }
    if (new Date(stored.expiresAt) < new Date()) return { error: 'expired' };

    const user = await userRepo.findById(stored.userId, conn);
    if (!user || user.status !== 'Active') return { error: 'inactive' };

    await authRepo.revokeRefreshToken(conn, stored.id);
    const tokens = await issueTokens(user, { familyId: stored.familyId, conn });
    return { tokens, user };
  });

  if (outcome.error) {
    throw ApiError.unauthorized(
      outcome.error === 'expired' ? 'Session expired, please sign in again' : 'Invalid refresh token',
      'REFRESH_TOKEN_INVALID'
    );
  }
  return { ...outcome.tokens, user: toSelf(outcome.user) };
}

export async function logout(rawToken) {
  if (!rawToken) return;
  await withTransaction(async (conn) => {
    const stored = await authRepo.findRefreshToken(sha256(rawToken), conn);
    if (stored) await authRepo.revokeFamily(conn, stored.familyId);
  });
}

export async function getProfile(user) {
  return toSelf(user);
}

export async function updateProfile(user, patch) {
  const next = {};
  if (patch.name !== undefined) next.name = patch.name;
  if (patch.avatar !== undefined) next.avatarUrl = patch.avatar;
  if (patch.preferences !== undefined) next.preferences = { ...user.preferences, ...patch.preferences };
  await userRepo.update(undefined, user.id, next);
  return toSelf(await userRepo.findById(user.id));
}

export async function changePassword(user, { currentPassword, newPassword }, ip) {
  const ok = await bcrypt.compare(currentPassword, user.passwordHash ?? DUMMY_HASH);
  if (!ok) throw ApiError.unprocessable('Current password is incorrect', 'CURRENT_PASSWORD_INCORRECT');
  await userRepo.setPassword(undefined, user.id, await hashPassword(newPassword));
  await authRepo.revokeAllForUser(user.id); // sign out every other session
  await audit.record({ user, ip }, 'auth.password_changed', 'user', user.id);
}

export async function acceptInvite({ token, password, name }, ip) {
  const user = await userRepo.findByInviteHash(sha256(token));
  if (!user || user.status !== 'Invited' || !user.inviteExpiresAt || new Date(user.inviteExpiresAt) < new Date()) {
    throw ApiError.badRequest('This invitation is invalid or has expired', 'INVITE_INVALID');
  }
  const hash = await hashPassword(password);
  await withTransaction(async (conn) => {
    await userRepo.activateWithPassword(conn, user.id, hash);
    if (name) await userRepo.update(conn, user.id, { name });
    if (user.role === 'Owner') {
      await conn.query("UPDATE organizations SET onboarding_status = 'Completed' WHERE id = ? AND onboarding_status = 'In Setup'", [user.organizationId]);
    }
  });
  const active = await userRepo.findById(user.id);
  const tokens = await issueTokens(active);
  await audit.record({ user: active, ip }, 'auth.invite_accepted', 'user', user.id);
  return { ...tokens, user: toSelf(active) };
}
