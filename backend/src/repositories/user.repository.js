import { pool, exec } from '../config/database.js';
import { toJson } from '../utils/mappers.js';
import { mapUser } from '../models/user.model.js';

const SELECT = `SELECT u.*, o.status AS org_status,
                (SELECT JSON_ARRAYAGG(uv.venue_id) FROM user_venues uv WHERE uv.user_id = u.id) AS venue_ids
                FROM users u JOIN organizations o ON o.id = u.organization_id`;

export async function findById(id, conn) {
  const [rows] = await exec(conn).query(`${SELECT} WHERE u.id = ? LIMIT 1`, [id]);
  return mapUser(rows[0]);
}

export async function findByEmail(email, conn) {
  const [rows] = await exec(conn).query(`${SELECT} WHERE u.email = ? LIMIT 1`, [email.toLowerCase()]);
  return mapUser(rows[0]);
}

export async function findByInviteHash(hash) {
  const [rows] = await pool.query(`${SELECT} WHERE u.invite_token_hash = ? LIMIT 1`, [hash]);
  return mapUser(rows[0]);
}

export async function findInOrganization(id, organizationId, conn) {
  const [rows] = await exec(conn).query(`${SELECT} WHERE u.id = ? AND u.organization_id = ? LIMIT 1`, [id, organizationId]);
  return mapUser(rows[0]);
}

export async function listByOrganization(organizationId) {
  const [rows] = await pool.query(`${SELECT} WHERE u.organization_id = ? ORDER BY u.created_at ASC`, [organizationId]);
  return rows.map(mapUser);
}

export async function create(conn, u) {
  await conn.query(
    `INSERT INTO users (id, organization_id, name, email, password_hash, role, status, avatar_url,
                        invite_token_hash, invite_expires_at, phone, designation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      u.id, u.organizationId, u.name, u.email.toLowerCase(), u.passwordHash ?? null, u.role, u.status,
      u.avatarUrl ?? null, u.inviteTokenHash ?? null, u.inviteExpiresAt ?? null, u.phone ?? '', u.designation ?? '',
    ]
  );
}

const UPDATABLE = { name: 'name', role: 'role', status: 'status', avatarUrl: 'avatar_url' };

export async function update(conn, id, patch) {
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(UPDATABLE)) {
    if (patch[key] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(patch[key]);
    }
  }
  if (patch.preferences !== undefined) {
    sets.push('preferences = ?');
    values.push(toJson(patch.preferences));
  }
  if (!sets.length) return;
  await exec(conn).query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
}

export async function setVenues(conn, userId, venueIds) {
  await conn.query('DELETE FROM user_venues WHERE user_id = ?', [userId]);
  if (venueIds.length) {
    await conn.query('INSERT INTO user_venues (user_id, venue_id) VALUES ?', [venueIds.map((v) => [userId, v])]);
  }
}

export async function activateWithPassword(conn, id, passwordHash) {
  await conn.query(
    `UPDATE users SET password_hash = ?, status = 'Active', invite_token_hash = NULL, invite_expires_at = NULL
     WHERE id = ?`,
    [passwordHash, id]
  );
}

export async function setPassword(conn, id, passwordHash) {
  await exec(conn).query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
}

export async function setInvite(conn, id, tokenHash, expiresAt) {
  await exec(conn).query('UPDATE users SET invite_token_hash = ?, invite_expires_at = ? WHERE id = ?', [
    tokenHash, expiresAt, id,
  ]);
}

export async function touchLastActive(id) {
  await pool.query('UPDATE users SET last_active_at = UTC_TIMESTAMP(3) WHERE id = ?', [id]);
}

export async function remove(conn, id) {
  await exec(conn).query('DELETE FROM users WHERE id = ?', [id]);
}

/** Active owners other than `exceptId` — used to stop an organization losing its last owner. */
export async function countActiveOwners(organizationId, exceptId, conn) {
  const [rows] = await exec(conn).query(
    "SELECT COUNT(*) AS c FROM users WHERE organization_id = ? AND role = 'Owner' AND status <> 'Disabled' AND id <> ?",
    [organizationId, exceptId ?? '']
  );
  return rows[0].c;
}
