import { pool } from '../config/database.js';
import { mapFeedback } from '../models/feedback.model.js';

/** `status` is derived: Delivered once scheduled_delivery_at has passed. */
export async function list(venueId, f) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (f.status === 'Delivered') where.push('scheduled_delivery_at <= UTC_TIMESTAMP(3)');
  if (f.status === 'Scheduled') where.push('scheduled_delivery_at > UTC_TIMESTAMP(3)');
  if (f.sentiment) { where.push('sentiment = ?'); params.push(f.sentiment); }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM feedback WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM feedback WHERE ${whereSql} ORDER BY submitted_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: rows.map((r) => mapFeedback(r)), total };
}

export async function findById(venueId, id) {
  const [rows] = await pool.query('SELECT * FROM feedback WHERE venue_id = ? AND id = ? LIMIT 1', [venueId, id]);
  return rows[0] ? mapFeedback(rows[0]) : null;
}

export async function insert(f) {
  await pool.query(
    `INSERT INTO feedback (id, venue_id, message, has_photo, photo_url, sentiment, delay_hours, submitted_at, scheduled_delivery_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [f.id, f.venueId, f.message, f.hasPhoto ? 1 : 0, f.photoUrl ?? null, f.sentiment, f.delayHours, f.submittedAt, f.scheduledDeliveryAt]
  );
}

export async function updateSentiment(venueId, id, sentiment) {
  await pool.query('UPDATE feedback SET sentiment = ? WHERE venue_id = ? AND id = ?', [sentiment, venueId, id]);
}

export async function remove(venueId, id) {
  await pool.query('DELETE FROM feedback WHERE venue_id = ? AND id = ?', [venueId, id]);
}

export async function listAll(venueId) {
  const [rows] = await pool.query('SELECT * FROM feedback WHERE venue_id = ? ORDER BY submitted_at DESC', [venueId]);
  return rows.map((r) => mapFeedback(r));
}
