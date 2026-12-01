import { ApiError } from '../utils/ApiError.js';
import { pageMeta, paginate } from '../utils/pagination.js';
import * as orderRepo from '../repositories/order.repository.js';
import { localDateRange } from '../utils/timezone.js';
import * as audit from './audit.service.js';

const TRANSITIONS = {
  received: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: [],
};

export async function list(venue, query) {
  // Dates are venue-local calendar days; convert to a UTC range for the database
  const { start, end } = localDateRange(query.from, query.to, venue.timezone);
  const { items, total } = await orderRepo.list(venue.id, { ...query, start, end, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

async function load(venue, id) {
  const order = await orderRepo.findById(venue.id, id);
  if (!order) throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
  return order;
}

export const get = (venue, id) => load(venue, id);

export async function updateStatus(actor, venue, id, status) {
  const order = await load(venue, id);
  if (order.status === status) return order;
  if (order.billId) {
    throw ApiError.conflict('This order is on a bill. Void the bill first to change it.', 'ORDER_ON_BILL');
  }
  if (!TRANSITIONS[order.status].includes(status)) {
    throw ApiError.unprocessable(`Cannot move an order from "${order.status}" to "${status}"`, 'INVALID_STATUS_TRANSITION');
  }
  await orderRepo.updateStatus(venue.id, id, status);
  await audit.record(actor, 'order.status', 'order', id, { from: order.status, to: status });
  return load(venue, id);
}

// ---- staff calls ----

export async function listStaffCalls(venue, query) {
  const { items, total } = await orderRepo.listStaffCalls(venue.id, { ...query, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

export async function updateStaffCall(actor, venue, id, status) {
  const call = await orderRepo.findStaffCall(venue.id, id);
  if (!call) throw ApiError.notFound('Staff call not found', 'STAFF_CALL_NOT_FOUND');
  await orderRepo.updateStaffCall(venue.id, id, status, actor.user.id);
  return orderRepo.findStaffCall(venue.id, id);
}
