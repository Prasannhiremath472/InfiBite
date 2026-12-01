import { pool, exec } from '../config/database.js';

export async function insert(conn, e) {
  await exec(conn).query(
    'INSERT INTO venue_events (venue_id, event_type, plaque_id, menu_item_id, visitor_id) VALUES (?, ?, ?, ?, ?)',
    [e.venueId, e.type, e.plaqueId ?? null, e.menuItemId ?? null, e.visitorId ?? null]
  );
}

/** All headline counters for the half-open range [from, to). */
export async function summary(venueId, from, to) {
  const [[ev]] = await pool.query(
    `SELECT
       COALESCE(SUM(event_type = 'scan_qr'), 0)      AS qr,
       COALESCE(SUM(event_type = 'scan_nfc'), 0)     AS nfc,
       COALESCE(SUM(event_type = 'menu_view'), 0)    AS menu_views,
       COALESCE(SUM(event_type = 'review_click'), 0) AS review_clicks,
       COUNT(DISTINCT CASE WHEN event_type IN ('scan_qr','scan_nfc') THEN visitor_id END) AS unique_visitors
     FROM venue_events WHERE venue_id = ? AND created_at >= ? AND created_at < ?`,
    [venueId, from, to]
  );
  const [[members]] = await pool.query(
    'SELECT COUNT(*) AS c FROM guest_members WHERE venue_id = ? AND registered_at >= ? AND registered_at < ?',
    [venueId, from, to]
  );
  const [[feedback]] = await pool.query(
    'SELECT COUNT(*) AS c FROM feedback WHERE venue_id = ? AND submitted_at >= ? AND submitted_at < ?',
    [venueId, from, to]
  );
  return {
    qr: Number(ev.qr),
    nfc: Number(ev.nfc),
    menuViews: Number(ev.menu_views),
    reviewClicks: Number(ev.review_clicks),
    uniqueVisitors: Number(ev.unique_visitors),
    loyaltySignups: members.c,
    feedbackReceived: feedback.c,
  };
}

/** Scan events in range (small result sets: at most a week of scans) for time-bucketing in the venue's timezone. */
export async function scanRows(venueId, from, to) {
  const [rows] = await pool.query(
    `SELECT event_type, visitor_id, created_at FROM venue_events
     WHERE venue_id = ? AND event_type IN ('scan_qr','scan_nfc') AND created_at >= ? AND created_at < ?
     ORDER BY created_at ASC`,
    [venueId, from, to]
  );
  return rows;
}

/** Most viewed menu items (analytics + dashboards). */
export async function topItems(venueId, limit = 5) {
  const [rows] = await pool.query(
    'SELECT id, name, name_mr, views_count FROM menu_items WHERE venue_id = ? ORDER BY views_count DESC, id ASC LIMIT ?',
    [venueId, limit]
  );
  return rows.map((r) => ({ id: r.id, name: r.name, nameMr: r.name_mr ?? undefined, views: r.views_count }));
}
