import { pool, exec } from '../config/database.js';

export async function insertRefreshToken(conn, t) {
  await exec(conn).query(
    'INSERT INTO refresh_tokens (id, user_id, family_id, token_hash, expires_at) VALUES (?, ?, ?, ?, ?)',
    [t.id, t.userId, t.familyId, t.tokenHash, t.expiresAt]
  );
}

export async function findRefreshToken(hash, conn) {
  const [rows] = await exec(conn).query(
    'SELECT id, user_id, family_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = ? LIMIT 1 FOR UPDATE',
    [hash]
  );
  const r = rows[0];
  return r ? { id: r.id, userId: r.user_id, familyId: r.family_id, expiresAt: r.expires_at, revokedAt: r.revoked_at } : null;
}

export async function revokeRefreshToken(conn, id) {
  await exec(conn).query('UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL', [id]);
}

/** Reuse of a rotated token means it may have been stolen: kill the whole token family. */
export async function revokeFamily(conn, familyId) {
  await exec(conn).query('UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE family_id = ? AND revoked_at IS NULL', [familyId]);
}

export async function revokeAllForUser(userId, conn) {
  await exec(conn).query('UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL', [userId]);
}

export async function purgeExpired() {
  const [res] = await pool.query(
    'DELETE FROM refresh_tokens WHERE expires_at < (UTC_TIMESTAMP(3) - INTERVAL 7 DAY) OR revoked_at < (UTC_TIMESTAMP(3) - INTERVAL 7 DAY)'
  );
  return res.affectedRows;
}

export async function insertOrganization(conn, org) {
  await exec(conn).query('INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)', [org.id, org.name, org.slug]);
}

export async function findOrganization(id) {
  const [rows] = await pool.query('SELECT id, name, slug, status FROM organizations WHERE id = ? LIMIT 1', [id]);
  return rows[0] ?? null;
}
