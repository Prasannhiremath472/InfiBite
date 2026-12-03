import { pool, exec } from '../config/database.js';
import { likeEscape, safeOrder } from '../utils/pagination.js';
import { mapMember } from '../models/member.model.js';

const SORT_COLUMNS = {
  registered: 'registered_at',
  lastVisit: 'last_visit_at',
  name: 'name',
  stamps: 'current_stamps',
};

export async function list(venueId, f) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (f.status) { where.push('status = ?'); params.push(f.status); }
  if (f.search) {
    where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ?)');
    const like = `%${likeEscape(f.search)}%`;
    params.push(like, like, like);
  }
  const whereSql = where.join(' AND ');
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM guest_members WHERE ${whereSql}`, params);
  const order = safeOrder(f.sortBy, f.sortOrder, SORT_COLUMNS, 'registered');
  const [rows] = await pool.query(
    `SELECT * FROM guest_members WHERE ${whereSql} ORDER BY ${order}, id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: rows.map(mapMember), total };
}

export async function findById(venueId, id, conn, { forUpdate = false } = {}) {
  const [rows] = await exec(conn).query(
    `SELECT * FROM guest_members WHERE venue_id = ? AND id = ? LIMIT 1 ${forUpdate ? 'FOR UPDATE' : ''}`,
    [venueId, id]
  );
  return rows[0] ? mapMember(rows[0]) : null;
}

export async function emailExists(venueId, email, exceptId = '') {
  const [rows] = await pool.query('SELECT 1 FROM guest_members WHERE venue_id = ? AND email = ? AND id <> ? LIMIT 1', [
    venueId, email, exceptId,
  ]);
  return rows.length > 0;
}

export async function phoneExists(venueId, phone, exceptId = '') {
  const [rows] = await pool.query('SELECT 1 FROM guest_members WHERE venue_id = ? AND phone = ? AND id <> ? LIMIT 1', [venueId, phone, exceptId]);
  return rows.length > 0;
}

export async function insert(conn, m) {
  await conn.query(
    `INSERT INTO guest_members (id, venue_id, name, email, phone, current_stamps, target_stamps, rewards_redeemed, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'Active')`,
    [m.id, m.venueId, m.name, m.email ?? null, m.phone ?? null, m.currentStamps, m.targetStamps]
  );
}

export async function update(conn, venueId, id, patch) {
  const columns = {
    name: 'name', email: 'email', phone: 'phone', status: 'status', appleWalletAdded: 'apple_wallet_added',
  };
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(columns)) {
    if (patch[key] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(typeof patch[key] === 'boolean' ? (patch[key] ? 1 : 0) : patch[key]);
    }
  }
  if (!sets.length) return;
  await exec(conn).query(`UPDATE guest_members SET ${sets.join(', ')} WHERE venue_id = ? AND id = ?`, [...values, venueId, id]);
}

export async function setStamps(conn, id, { currentStamps, rewardsRedeemed }) {
  await conn.query(
    'UPDATE guest_members SET current_stamps = ?, rewards_redeemed = ?, last_visit_at = UTC_TIMESTAMP(3) WHERE id = ?',
    [currentStamps, rewardsRedeemed, id]
  );
}

export async function logTransaction(conn, { memberId, venueId, type, userId = null }) {
  await conn.query('INSERT INTO loyalty_transactions (member_id, venue_id, type, user_id) VALUES (?, ?, ?, ?)', [
    memberId, venueId, type, userId,
  ]);
}

export async function remove(venueId, id) {
  await pool.query('DELETE FROM guest_members WHERE venue_id = ? AND id = ?', [venueId, id]);
}

/** Streams-friendly full export (reports). */
export async function listAll(venueId) {
  const [rows] = await pool.query('SELECT * FROM guest_members WHERE venue_id = ? ORDER BY registered_at DESC', [venueId]);
  return rows.map(mapMember);
}
