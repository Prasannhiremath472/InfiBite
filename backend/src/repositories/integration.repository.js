import { pool } from '../config/database.js';
import { bool } from '../utils/mappers.js';

export async function list(venueId) {
  const [rows] = await pool.query('SELECT integration, connected FROM venue_integrations WHERE venue_id = ?', [venueId]);
  return Object.fromEntries(rows.map((r) => [r.integration, bool(r.connected)]));
}

export async function setConnected(venueId, integration, connected) {
  await pool.query(
    `INSERT INTO venue_integrations (venue_id, integration, connected) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE connected = VALUES(connected)`,
    [venueId, integration, connected ? 1 : 0]
  );
}
