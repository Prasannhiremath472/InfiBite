import { iso } from '../utils/mappers.js';

export function mapBill(row, items = [], orders = []) {
  return {
    id: row.id,
    venueId: row.venue_id,
    billNumber: row.bill_number,
    tableNumber: row.table_number,
    status: row.status,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    taxableValue: Number(row.taxable_value),
    cgst: Number(row.cgst),
    sgst: Number(row.sgst),
    roundOff: Number(row.round_off),
    total: Number(row.total),
    paymentMethod: row.payment_method ?? undefined,
    paymentReference: row.payment_reference ?? undefined,
    notes: row.notes,
    createdAt: iso(row.created_at),
    paidAt: iso(row.paid_at) ?? undefined,
    voidedAt: iso(row.voided_at) ?? undefined,
    items: items.map((i) => ({
      name: i.name,
      nameMr: i.name_mr ?? undefined,
      unitPrice: Number(i.unit_price),
      gstRate: Number(i.gst_rate),
      quantity: i.quantity,
      lineTotal: Number(i.line_total),
    })),
    orders: orders.map((o) => ({ id: o.id, orderId: o.order_number })),
  };
}

/** What a guest may see about the pending bill of their table (no staff / payment details). */
export function toGuestBill(bill) {
  return {
    billNumber: bill.billNumber,
    status: bill.status,
    subtotal: bill.subtotal,
    discount: bill.discount,
    taxableValue: bill.taxableValue,
    cgst: bill.cgst,
    sgst: bill.sgst,
    roundOff: bill.roundOff,
    total: bill.total,
  };
}
