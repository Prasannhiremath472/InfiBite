import { pool, exec } from '../config/database.js';
import { mapPlaque } from '../models/plaque.model.js';

export async function list(venue) {
  const [rows] = await pool.query('SELECT * FROM plaques WHERE venue_id = ? ORDER BY created_at DESC, id ASC', [venue.id]);
  return rows.map((r) => mapPlaque(r, venue.slug));
}

export async function findById(venue, id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM plaques WHERE venue_id = ? AND id = ? LIMIT 1', [venue.id, id]);
  return rows[0] ? mapPlaque(rows[0], venue.slug) : null;
}

export async function findActiveByCode(venue, code, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM plaques WHERE venue_id = ? AND code = ? AND is_active = 1 LIMIT 1', [venue.id, code]);
  return rows[0] ? mapPlaque(rows[0], venue.slug) : null;
}

export async function codeExists(venueId, code, exceptId = '') {
  const [rows] = await pool.query('SELECT 1 FROM plaques WHERE venue_id = ? AND code = ? AND id <> ? LIMIT 1', [venueId, code, exceptId]);
  return rows.length > 0;
}

export async function insert(conn, p) {
  await conn.query(
    `INSERT INTO plaques (id, venue_id, code, label, type, style, table_number, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.id, p.venueId, p.code, p.label, p.type, p.style, p.tableNumber ?? null, p.isActive ? 1 : 0]
  );
}

export async function update(conn, p) {
  await conn.query(
    `UPDATE plaques SET code=?, label=?, type=?, style=?, table_number=?, is_active=? WHERE id = ? AND venue_id = ?`,
    [p.code, p.label, p.type, p.style, p.tableNumber ?? null, p.isActive ? 1 : 0, p.id, p.venueId]
  );
}

export async function remove(venueId, id) {
  await pool.query('DELETE FROM plaques WHERE id = ? AND venue_id = ?', [id, venueId]);
}

/** Atomic counter bump — no read-modify-write race under concurrent scans. */
export async function recordScan(conn, plaqueId, source) {
  const column = source === 'nfc' ? 'nfc_taps' : 'qr_scans';
  await conn.query(
    `UPDATE plaques SET total_scans = total_scans + 1, ${column} = ${column} + 1, last_scanned_at = UTC_TIMESTAMP(3)
     WHERE id = ?`,
    [plaqueId]
  );
}
