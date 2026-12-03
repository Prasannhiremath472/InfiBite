import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId, randomToken, sha256 } from '../utils/security.js';
import { signPlatformToken } from '../middleware/platformAuth.js';
import * as repo from '../repositories/platform.repository.js';
import { hashPassword } from './auth.service.js';
import { recordPlatformAudit } from './platformAudit.service.js';

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);
const refreshExpiry = () => new Date(Date.now() + env.auth.refreshTtlDays * 24 * 60 * 60 * 1000);

async function issue(user, { familyId = newId(), conn } = {}) {
  const refreshToken = randomToken(48);
  await repo.insertRefresh(conn, { id: newId(), userId: user.id, familyId, tokenHash: sha256(refreshToken), expiresAt: refreshExpiry() });
  return { accessToken: signPlatformToken(user), refreshToken, expiresIn: env.auth.accessTtlMinutes * 60 };
}

export async function login({ email, password }, ip) {
  const user = await repo.findUserByEmail(email);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || user.status !== 'Active') throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  const tokens = await issue(user);
  await repo.touchUser(user.id);
  await recordPlatformAudit({ user, ip }, 'Security', 'Signed in', `${user.name} signed in to the platform console`, { entityType: 'platform_user', entityId: user.id });
  return { ...tokens, user: repo.publicUser(user) };
}

/** Rotate the refresh token; presenting an already-used one revokes the whole family. */
export async function refresh(raw) {
  if (!raw) throw ApiError.unauthorized('Missing refresh token', 'REFRESH_TOKEN_MISSING');
  const out = await withTransaction(async (conn) => {
    const stored = await repo.findRefresh(sha256(raw), conn);
    if (!stored) return { error: true };
    if (stored.revokedAt) {
      await repo.revokeRefreshFamily(conn, stored.familyId);
      return { error: true };
    }
    if (new Date(stored.expiresAt) < new Date()) return { error: true };
    const user = await repo.findUserById(stored.userId, conn);
    if (!user || user.status !== 'Active') return { error: true };
    await repo.revokeRefresh(conn, stored.id);
    return { tokens: await issue(user, { familyId: stored.familyId, conn }), user };
  });
  if (out.error) throw ApiError.unauthorized('Invalid refresh token', 'REFRESH_TOKEN_INVALID');
  return { ...out.tokens, user: repo.publicUser(out.user) };
}

export async function logout(raw) {
  if (!raw) return;
  await withTransaction(async (conn) => {
    const stored = await repo.findRefresh(sha256(raw), conn);
    if (stored) await repo.revokeRefreshFamily(conn, stored.familyId);
  });
}

export async function acceptInvite({ token, password }, ip) {
  const user = await repo.findUserByInviteHash(sha256(token));
  if (!user || user.status !== 'Invited' || !user.inviteExpiresAt || new Date(user.inviteExpiresAt) < new Date()) {
    throw ApiError.badRequest('This invitation is invalid or has expired', 'INVITE_INVALID');
  }
  const hash = await hashPassword(password);
  await withTransaction((conn) => repo.activateUser(conn, user.id, hash));
  const active = await repo.findUserById(user.id);
  const tokens = await issue(active);
  await recordPlatformAudit({ user: active, ip }, 'Security', 'Invitation accepted', `${active.name} activated their account`, { entityType: 'platform_user', entityId: active.id });
  return { ...tokens, user: repo.publicUser(active) };
}
