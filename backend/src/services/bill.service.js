import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import { pageMeta, paginate } from '../utils/pagination.js';
import { localDateRange } from '../utils/timezone.js';
import * as billRepo from '../repositories/bill.repository.js';
import * as venueRepo from '../repositories/venue.repository.js';
import * as audit from './audit.service.js';

const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const paise = (rupees) => Math.round(rupees * 100);

/**
 * Bill maths in whole paise (no floating point drift).
 * Menu prices are GST-inclusive (the norm for Indian restaurants), so GST is the part *inside* the price:
 *   tax = net * rate / (1 + rate); the discount is spread over the lines in proportion to their value.
 * CGST and SGST are each half of the tax. The payable total is rounded to the nearest rupee.
 */
export function computeTotals(lines, discountRupees = 0) {
  const linePaise = lines.map((l) => paise(l.unitPrice) * l.quantity);
  const subtotal = sum(linePaise);
  const discount = Math.min(paise(discountRupees), subtotal);
  const net = subtotal - discount;

  const lineNet = linePaise.map((lp) => (subtotal ? Math.round((lp * net) / subtotal) : 0));
  if (lineNet.length) lineNet[lineNet.length - 1] += net - sum(lineNet); // absorb rounding drift

  const tax = sum(lineNet.map((n, i) => Math.round((n * lines[i].gstRate) / (1 + lines[i].gstRate))));
  const cgst = Math.floor(tax / 2);
  const sgst = tax - cgst;
  const total = Math.round(net / 100) * 100;

  return {
    subtotal: subtotal / 100,
    discount: discount / 100,
    taxableValue: (net - tax) / 100,
    cgst: cgst / 100,
    sgst: sgst / 100,
    roundOff: (total - net) / 100,
    total: total / 100,
  };
}

/** Group order lines into bill lines (same dish, price and tax rate become one row). */
function billLines(orders) {
  const map = new Map();
  for (const order of orders) {
    for (const i of order.items) {
      const key = `${i.itemId ?? i.name}|${i.unitPrice}|${i.gstRate}`;
      const line = map.get(key) ?? { name: i.name, nameMr: i.nameMr, unitPrice: i.unitPrice, gstRate: i.gstRate, quantity: 0 };
      line.quantity += i.quantity;
      map.set(key, line);
    }
  }
  return [...map.values()].map((l) => ({ ...l, lineTotal: paise(l.unitPrice) * l.quantity / 100 }));
}

// ---------------------------------------------------------------- tables overview

const tableKey = (t) => String(t).trim().toLowerCase();
const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Every table that has unbilled orders or a bill waiting for payment. */
export async function listTables(venue) {
  const [orders, pending] = await Promise.all([billRepo.listOpenOrders(venue.id), billRepo.listPending(venue.id)]);
  const tables = new Map();
  const slot = (tableNumber) => {
    const key = tableKey(tableNumber);
    if (!tables.has(key)) tables.set(key, { tableNumber, orders: [], pendingBill: null });
    return tables.get(key);
  };
  for (const o of orders) slot(o.tableNumber).orders.push(o);
  for (const b of pending) slot(b.tableNumber).pendingBill = b;

  return [...tables.values()]
    .map((t) => ({
      tableNumber: t.tableNumber,
      orders: t.orders,
      itemCount: sum(t.orders.map((o) => sum(o.items.map((i) => i.quantity)))),
      subtotal: sum(t.orders.map((o) => paise(o.totalAmount))) / 100,
      notServed: t.orders.filter((o) => o.status !== 'served').length,
      oldestAt: t.orders[0]?.placedAt ?? t.pendingBill?.createdAt ?? null,
      pendingBill: t.pendingBill,
    }))
    .sort((a, b) => natural.compare(a.tableNumber, b.tableNumber));
}

// ---------------------------------------------------------------- bill lifecycle

export async function generate(actor, venue, tableNumber, { discount, notes, force }) {
  const bill = await withTransaction(async (conn) => {
    const pending = await billRepo.lockPendingForTable(conn, venue.id, tableNumber);
    if (pending) {
      throw ApiError.conflict(`Table ${tableNumber} already has bill ${pending.billNumber} waiting for payment`, 'BILL_ALREADY_PENDING');
    }
    const orders = await billRepo.lockOpenOrdersForTable(conn, venue.id, tableNumber);
    if (!orders.length) throw ApiError.conflict(`Table ${tableNumber} has no unbilled orders`, 'NO_OPEN_ORDERS');

    const notServed = orders.filter((o) => o.status !== 'served');
    if (notServed.length && !force) {
      throw ApiError.conflict(
        `${notServed.length} order${notServed.length === 1 ? '' : 's'} on table ${tableNumber} ${notServed.length === 1 ? 'is' : 'are'} not served yet`,
        'ORDERS_NOT_SERVED'
      );
    }

    const lines = billLines(orders);
    const subtotal = sum(lines.map((l) => paise(l.lineTotal))) / 100;
    if (discount > subtotal) throw ApiError.unprocessable('Discount cannot be more than the bill amount', 'DISCOUNT_TOO_HIGH');

    const totals = computeTotals(lines, discount);
    const seq = await venueRepo.nextBillSeq(conn, venue.id);
    const id = newId();
    await billRepo.insert(
      conn,
      {
        id, venueId: venue.id, tableNumber, notes, createdBy: actor.user.id, ...totals,
        billNumber: `${venue.orderPrefix}-INV-${String(seq).padStart(4, '0')}`,
      },
      lines
    );
    await billRepo.attachOrders(conn, id, orders.map((o) => o.id));
    return billRepo.findById(venue.id, id, conn);
  });
  await audit.record(actor, 'bill.generate', 'bill', bill.id, { table: tableNumber, total: bill.total });
  return bill;
}

async function load(venue, id, conn, opts) {
  const bill = await billRepo.findById(venue.id, id, conn, opts);
  if (!bill) throw ApiError.notFound('Bill not found', 'BILL_NOT_FOUND');
  return bill;
}

export const get = (venue, id) => load(venue, id);

export async function list(venue, query) {
  const { start, end } = localDateRange(query.from, query.to, venue.timezone);
  const { items, total } = await billRepo.list(venue.id, { ...query, start, end, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

/** Admin confirms the guest has paid: the bill is closed and the table is cleared. */
export async function pay(actor, venue, id, { paymentMethod, reference }) {
  const bill = await withTransaction(async (conn) => {
    const current = await load(venue, id, conn, { forUpdate: true });
    if (current.status !== 'pending') throw ApiError.conflict(`This bill is already ${current.status}`, 'BILL_NOT_PENDING');
    await billRepo.markPaid(conn, id, { method: paymentMethod, reference, userId: actor.user.id });
    return load(venue, id, conn);
  });
  await audit.record(actor, 'bill.pay', 'bill', id, { method: paymentMethod, total: bill.total });
  return bill;
}

/** Cancel a pending bill (wrong table, guest added items...). Its orders return to the open table. */
export async function voidBill(actor, venue, id, reason) {
  const bill = await withTransaction(async (conn) => {
    const current = await load(venue, id, conn, { forUpdate: true });
    if (current.status !== 'pending') throw ApiError.conflict(`Only a pending bill can be voided (this one is ${current.status})`, 'BILL_NOT_PENDING');
    await billRepo.markVoid(conn, id);
    return load(venue, id, conn);
  });
  await audit.record(actor, 'bill.void', 'bill', id, { reason });
  return bill;
}

// ---------------------------------------------------------------- guest view

/**
 * What a guest sees for their table: orders not yet billed or on a pending bill, a running total,
 * and — once the table is paid — nothing (a short "just paid" note lets the app say thank you).
 */
export async function tableSession(venue, tableNumber) {
  const [orders, pendingBill, paid] = await Promise.all([
    billRepo.listOpenOrders(venue.id, tableNumber),
    billRepo.pendingForTable(venue.id, tableNumber),
    billRepo.recentPaidForTable(venue.id, tableNumber, 15),
  ]);
  return {
    tableNumber,
    orders: orders.map((o) => ({
      orderId: o.orderId,
      status: o.status,
      placedAt: o.placedAt,
      totalAmount: o.totalAmount,
      items: o.items.map((i) => ({ name: i.name, nameMr: i.nameMr, quantity: i.quantity, unitPrice: i.unitPrice })),
    })),
    runningTotal: sum(orders.map((o) => paise(o.totalAmount))) / 100,
    bill: pendingBill
      ? {
          billNumber: pendingBill.billNumber, status: pendingBill.status, subtotal: pendingBill.subtotal,
          discount: pendingBill.discount, taxableValue: pendingBill.taxableValue, cgst: pendingBill.cgst,
          sgst: pendingBill.sgst, roundOff: pendingBill.roundOff, total: pendingBill.total,
        }
      : null,
    justPaid: paid ? { billNumber: paid.billNumber, total: paid.total, paidAt: paid.paidAt } : null,
  };
}
