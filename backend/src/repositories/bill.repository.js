import { pool, exec } from '../config/database.js';
import { likeEscape } from '../utils/pagination.js';
import { mapBill } from '../models/bill.model.js';
import { hydrateOrders } from './order.repository.js';

async function attach(rows, conn) {
  if (!rows.length) return [];
  const db = exec(conn);
  const ids = rows.map((r) => r.id);
  const [items] = await db.query('SELECT * FROM bill_items WHERE bill_id IN (?) ORDER BY id ASC', [ids]);
  const [orders] = await db.query('SELECT id, bill_id, order_number FROM orders WHERE bill_id IN (?) ORDER BY placed_at ASC', [ids]);
  const itemsBy = new Map();
  const ordersBy = new Map();
  for (const i of items) (itemsBy.get(i.bill_id) ?? itemsBy.set(i.bill_id, []).get(i.bill_id)).push(i);
  for (const o of orders) (ordersBy.get(o.bill_id) ?? ordersBy.set(o.bill_id, []).get(o.bill_id)).push(o);
  return rows.map((r) => mapBill(r, itemsBy.get(r.id) ?? [], ordersBy.get(r.id) ?? []));
}

export async function findById(venueId, id, conn, { forUpdate = false } = {}) {
  const [rows] = await exec(conn).query(
    `SELECT * FROM bills WHERE venue_id = ? AND id = ? LIMIT 1 ${forUpdate ? 'FOR UPDATE' : ''}`,
    [venueId, id]
  );
  return rows[0] ? (await attach(rows, conn))[0] : null;
}

/** Row-lock the table's pending bill (if any) so two staff members can't both bill the same table. */
export async function lockPendingForTable(conn, venueId, tableNumber) {
  const [rows] = await conn.query(
    "SELECT * FROM bills WHERE venue_id = ? AND table_number = ? AND status = 'pending' LIMIT 1 FOR UPDATE",
    [venueId, tableNumber]
  );
  return rows[0] ? (await attach(rows, conn))[0] : null;
}

/** Orders on the table that are not on any bill yet (cancelled ones are never billed). */
export async function lockOpenOrdersForTable(conn, venueId, tableNumber) {
  const [rows] = await conn.query(
    `SELECT * FROM orders WHERE venue_id = ? AND table_number = ? AND bill_id IS NULL AND status <> 'cancelled'
     ORDER BY placed_at ASC FOR UPDATE`,
    [venueId, tableNumber]
  );
  return hydrateOrders(rows);
}

export async function insert(conn, bill, items) {
  await conn.query(
    `INSERT INTO bills (id, venue_id, bill_number, table_number, status, subtotal, discount, taxable_value, cgst, sgst,
       round_off, total, notes, created_by)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [bill.id, bill.venueId, bill.billNumber, bill.tableNumber, bill.subtotal, bill.discount, bill.taxableValue, bill.cgst,
      bill.sgst, bill.roundOff, bill.total, bill.notes, bill.createdBy ?? null]
  );
  await conn.query('INSERT INTO bill_items (bill_id, name, name_mr, unit_price, gst_rate, quantity, line_total) VALUES ?', [
    items.map((i) => [bill.id, i.name, i.nameMr ?? null, i.unitPrice, i.gstRate, i.quantity, i.lineTotal]),
  ]);
}

export async function attachOrders(conn, billId, orderIds) {
  await conn.query('UPDATE orders SET bill_id = ? WHERE id IN (?)', [billId, orderIds]);
}

export async function markPaid(conn, id, { method, reference, userId }) {
  await conn.query(
    `UPDATE bills SET status = 'paid', payment_method = ?, payment_reference = ?, paid_by = ?, paid_at = UTC_TIMESTAMP(3)
     WHERE id = ?`,
    [method, reference ?? null, userId, id]
  );
  // Paying settles the table: everything on this bill counts as served
  await conn.query("UPDATE orders SET status = 'served' WHERE bill_id = ? AND status IN ('received','preparing','ready')", [id]);
}

export async function markVoid(conn, id) {
  await conn.query("UPDATE bills SET status = 'void', voided_at = UTC_TIMESTAMP(3) WHERE id = ?", [id]);
  await conn.query('UPDATE orders SET bill_id = NULL WHERE bill_id = ?', [id]); // orders go back to the open table
}

export async function list(venueId, f) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (f.status) { where.push('status = ?'); params.push(f.status); }
  if (f.start) { where.push('created_at >= ?'); params.push(f.start); }
  if (f.end) { where.push('created_at < ?'); params.push(f.end); }
  if (f.search) {
    const like = `%${likeEscape(f.search)}%`;
    where.push('(bill_number LIKE ? OR table_number LIKE ?)');
    params.push(like, like);
  }
  const whereSql = where.join(' AND ');
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM bills WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM bills WHERE ${whereSql} ORDER BY created_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: await attach(rows), total };
}

/** Everything still open on tables: unbilled orders and orders on a pending bill. */
export async function listOpenOrders(venueId, tableNumber) {
  const [rows] = await pool.query(
    `SELECT o.* FROM orders o LEFT JOIN bills b ON b.id = o.bill_id
     WHERE o.venue_id = ? AND o.status <> 'cancelled' AND (o.bill_id IS NULL OR b.status = 'pending')
       ${tableNumber ? 'AND o.table_number = ?' : ''}
     ORDER BY o.placed_at ASC`,
    tableNumber ? [venueId, tableNumber] : [venueId]
  );
  return hydrateOrders(rows);
}

export async function listPending(venueId) {
  const [rows] = await pool.query("SELECT * FROM bills WHERE venue_id = ? AND status = 'pending' ORDER BY created_at ASC", [venueId]);
  return attach(rows);
}

export async function pendingForTable(venueId, tableNumber) {
  const [rows] = await pool.query("SELECT * FROM bills WHERE venue_id = ? AND table_number = ? AND status = 'pending' LIMIT 1", [venueId, tableNumber]);
  return rows[0] ? (await attach(rows))[0] : null;
}

export async function recentPaidForTable(venueId, tableNumber, minutes = 15) {
  const [rows] = await pool.query(
    `SELECT * FROM bills WHERE venue_id = ? AND table_number = ? AND status = 'paid'
       AND paid_at > (UTC_TIMESTAMP(3) - INTERVAL ? MINUTE) ORDER BY paid_at DESC LIMIT 1`,
    [venueId, tableNumber, minutes]
  );
  return rows[0] ? (await attach(rows))[0] : null;
}

export async function listAllForExport(venueId, { start, end }) {
  const where = ['venue_id = ?'];
  const params = [venueId];
  if (start) { where.push('created_at >= ?'); params.push(start); }
  if (end) { where.push('created_at < ?'); params.push(end); }
  const [rows] = await pool.query(`SELECT * FROM bills WHERE ${where.join(' AND ')} ORDER BY created_at DESC`, params);
  return attach(rows);
}
