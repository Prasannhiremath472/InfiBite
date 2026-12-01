import { pool, exec } from '../config/database.js';
import { likeEscape } from '../utils/pagination.js';
import { mapOrder, mapStaffCall } from '../models/order.model.js';

/** Attach line items to raw order rows and map them to API objects. */
export async function hydrateOrders(rows) {
  if (!rows.length) return [];
  const [items] = await pool.query('SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id ASC', [rows.map((r) => r.id)]);
  const byOrder = new Map();
  for (const item of items) {
    if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
    byOrder.get(item.order_id).push(item);
  }
  return rows.map((r) => mapOrder(r, byOrder.get(r.id) ?? []));
}

export async function insert(conn, o) {
  await conn.query(
    `INSERT INTO orders (id, venue_id, order_number, access_token_hash, table_number, status, cooking_note,
       total_amount, estimated_minutes)
     VALUES (?, ?, ?, ?, ?, 'received', ?, ?, ?)`,
    [o.id, o.venueId, o.orderNumber, o.accessTokenHash, o.tableNumber, o.cookingNote, o.totalAmount, o.estimatedMinutes]
  );
  if (o.items.length) {
    await conn.query(
      'INSERT INTO order_items (order_id, menu_item_id, name, name_mr, unit_price, gst_rate, quantity) VALUES ?',
      [o.items.map((i) => [o.id, i.menuItemId, i.name, i.nameMr ?? null, i.unitPrice, i.gstRate ?? 0, i.quantity])]
    );
  }
}

export async function findById(venueId, id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM orders WHERE venue_id = ? AND id = ? LIMIT 1', [venueId, id]);
  if (!rows[0]) return null;
  return (await hydrateOrders(rows))[0];
}

/** Guest lookup: order number + secret token hash must both match. */
export async function findForGuest(venueId, orderNumber, tokenHash) {
  const [rows] = await pool.query(
    'SELECT * FROM orders WHERE venue_id = ? AND order_number = ? AND access_token_hash = ? LIMIT 1',
    [venueId, orderNumber, tokenHash]
  );
  if (!rows[0]) return null;
  return (await hydrateOrders(rows))[0];
}

export async function list(venueId, f) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (f.status) { where.push('status = ?'); params.push(f.status); }
  if (f.active) where.push("status IN ('received','preparing','ready')");
  if (f.done) where.push("status IN ('served','cancelled')");
  if (f.tableNumber) { where.push('table_number = ?'); params.push(f.tableNumber); }
  if (f.start) { where.push('placed_at >= ?'); params.push(f.start); }
  if (f.end) { where.push('placed_at < ?'); params.push(f.end); }
  if (f.search) {
    const like = `%${likeEscape(f.search)}%`;
    where.push(`(order_number LIKE ? OR table_number LIKE ? OR EXISTS (
      SELECT 1 FROM order_items oi WHERE oi.order_id = orders.id AND (oi.name LIKE ? OR oi.name_mr LIKE ?)))`);
    params.push(like, like, like, like);
  }
  const whereSql = where.join(' AND ');
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM orders WHERE ${whereSql} ORDER BY placed_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: await hydrateOrders(rows), total };
}

export async function updateStatus(venueId, id, status) {
  await pool.query('UPDATE orders SET status = ? WHERE venue_id = ? AND id = ?', [status, venueId, id]);
}

// ---- staff calls ----

export async function insertStaffCall(c) {
  await pool.query(
    'INSERT INTO staff_calls (id, venue_id, table_number, reason, note) VALUES (?, ?, ?, ?, ?)',
    [c.id, c.venueId, c.tableNumber, c.reason, c.note]
  );
}

export async function listStaffCalls(venueId, f) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (f.status) { where.push('status = ?'); params.push(f.status); }
  else if (f.open) where.push("status IN ('open','acknowledged')");
  const whereSql = where.join(' AND ');
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM staff_calls WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM staff_calls WHERE ${whereSql} ORDER BY created_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: rows.map(mapStaffCall), total };
}

export async function findStaffCall(venueId, id) {
  const [rows] = await pool.query('SELECT * FROM staff_calls WHERE venue_id = ? AND id = ? LIMIT 1', [venueId, id]);
  return rows[0] ? mapStaffCall(rows[0]) : null;
}

export async function updateStaffCall(venueId, id, status, userId) {
  await pool.query(
    `UPDATE staff_calls SET status = ?, resolved_at = IF(? = 'resolved', UTC_TIMESTAMP(3), NULL),
       resolved_by = IF(? = 'resolved', ?, NULL) WHERE venue_id = ? AND id = ?`,
    [status, status, status, userId, venueId, id]
  );
}

/** Recent calls for the same table in the last minute (spam guard for anonymous guests). */
export async function recentOpenCallCount(venueId, tableNumber) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS c FROM staff_calls WHERE venue_id = ? AND table_number = ? AND status = 'open'
       AND created_at > (UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE)`,
    [venueId, tableNumber]
  );
  return rows[0].c;
}
