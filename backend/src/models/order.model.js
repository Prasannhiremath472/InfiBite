import { iso } from '../utils/mappers.js';

export function mapOrder(row, items = []) {
  return {
    id: row.id,
    venueId: row.venue_id,
    orderId: row.order_number,
    tableNumber: row.table_number,
    status: row.status,
    billId: row.bill_id ?? undefined,
    cookingNote: row.cooking_note,
    totalAmount: Number(row.total_amount),
    estimatedMinutes: row.estimated_minutes,
    placedAt: iso(row.placed_at),
    updatedAt: iso(row.updated_at),
    items: items.map((i) => ({
      itemId: i.menu_item_id ?? undefined,
      name: i.name,
      nameMr: i.name_mr ?? undefined,
      unitPrice: Number(i.unit_price),
      gstRate: Number(i.gst_rate ?? 0),
      quantity: i.quantity,
    })),
  };
}

export function mapStaffCall(row) {
  return {
    id: row.id,
    venueId: row.venue_id,
    tableNumber: row.table_number,
    reason: row.reason,
    note: row.note,
    status: row.status,
    createdAt: iso(row.created_at),
    resolvedAt: iso(row.resolved_at) ?? undefined,
  };
}
