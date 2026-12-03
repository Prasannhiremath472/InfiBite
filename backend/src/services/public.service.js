import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId, randomToken, sha256 } from '../utils/security.js';
import * as venueRepo from '../repositories/venue.repository.js';
import * as categoryRepo from '../repositories/category.repository.js';
import * as itemRepo from '../repositories/menuItem.repository.js';
import * as plaqueRepo from '../repositories/plaque.repository.js';
import * as eventRepo from '../repositories/event.repository.js';
import * as orderRepo from '../repositories/order.repository.js';
import { toPublicVenue } from '../models/venue.model.js';
import { toGuestEnrollment } from '../models/member.model.js';
import * as memberService from './member.service.js';
import * as feedbackService from './feedback.service.js';
import * as billService from './bill.service.js';
import * as authRepo from '../repositories/auth.repository.js';

const ESTIMATED_MINUTES = 30;
const MAX_OPEN_CALLS_PER_TABLE = 3;

/** Guests may only see venues that are live; drafts stay hidden. */
async function loadPublicVenue(slug) {
  const venue = await venueRepo.findBySlug(slug);
  if (!venue || venue.status === 'Draft') throw ApiError.notFound('Venue not found', 'VENUE_NOT_FOUND');
  const org = await authRepo.findOrganization(venue.organizationId);
  if (!org || org.status !== 'active') venue.status = 'Suspended'; // visible but not accepting orders
  return venue;
}

function assertAcceptingGuests(venue) {
  if (venue.status !== 'Active') {
    throw new ApiError(503, 'VENUE_UNAVAILABLE', 'This venue is not accepting requests right now');
  }
}

export async function getVenue(slug) {
  return toPublicVenue(await loadPublicVenue(slug));
}

/** Everything the guest app needs to render a venue in one round trip. */
export async function getMenu(slug) {
  const venue = await loadPublicVenue(slug);
  const [categories, items] = await Promise.all([
    categoryRepo.list(venue.id, { activeOnly: true }),
    itemRepo.listAll(venue.id, { onlyAvailableCategories: true }),
  ]);
  return { venue: toPublicVenue(venue), categories, items };
}

export async function trackEvent(slug, body) {
  const venue = await loadPublicVenue(slug);

  if (body.type === 'scan') {
    await withTransaction(async (conn) => {
      const plaque = body.plaqueCode ? await plaqueRepo.findActiveByCode(venue, body.plaqueCode, conn) : null;
      await eventRepo.insert(conn, {
        venueId: venue.id,
        type: body.source === 'nfc' ? 'scan_nfc' : 'scan_qr',
        plaqueId: plaque?.id,
        visitorId: body.visitorId,
      });
      if (plaque) await plaqueRepo.recordScan(conn, plaque.id, body.source);
    });
    return;
  }

  if (body.type === 'menu_view') {
    const item = await itemRepo.findById(venue.id, body.itemId);
    if (!item) throw ApiError.notFound('Menu item not found', 'ITEM_NOT_FOUND');
    await eventRepo.insert(undefined, { venueId: venue.id, type: 'menu_view', menuItemId: item.id, visitorId: body.visitorId });
    await itemRepo.incrementViews(venue.id, item.id);
    return;
  }

  await eventRepo.insert(undefined, { venueId: venue.id, type: 'review_click', visitorId: body.visitorId });
}

export async function enroll(slug, body) {
  const venue = await loadPublicVenue(slug);
  assertAcceptingGuests(venue);
  const member = await memberService.enroll(venue, body);
  return {
    ...toGuestEnrollment(member),
    welcomeMessage: venue.loyaltyProgram.welcomeMessage,
    welcomeMessageMr: venue.loyaltyProgram.welcomeMessageMr,
  };
}

export async function submitFeedback(slug, body) {
  const venue = await loadPublicVenue(slug);
  assertAcceptingGuests(venue);
  return feedbackService.submit(venue, body);
}

/** Prices come from the database; the client only says which items and how many. */
export async function placeOrder(slug, body) {
  const venue = await loadPublicVenue(slug);
  assertAcceptingGuests(venue);

  const quantities = new Map();
  for (const line of body.items) quantities.set(line.itemId, (quantities.get(line.itemId) ?? 0) + line.quantity);

  const items = await itemRepo.findManyByIds(venue.id, [...quantities.keys()]);
  if (items.length !== quantities.size) {
    throw ApiError.unprocessable('One or more items are not on this venue\'s menu', 'ITEM_NOT_FOUND');
  }
  const unavailable = items.filter((i) => !i.isAvailable);
  if (unavailable.length) {
    throw ApiError.unprocessable(`Currently unavailable: ${unavailable.map((i) => i.name).join(', ')}`, 'ITEM_UNAVAILABLE');
  }
  for (const [itemId, qty] of quantities) {
    if (qty > 50) throw ApiError.unprocessable('Quantity per item is limited to 50', 'QUANTITY_TOO_LARGE', [{ field: itemId }]);
  }

  const lines = items.map((i) => ({
    menuItemId: i.id, name: i.name, nameMr: i.nameMr, unitPrice: i.price, gstRate: i.vatRate, quantity: quantities.get(i.id),
  }));
  const totalAmount = Math.round(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity * 100, 0)) / 100;

  const accessToken = randomToken(24);
  const id = newId();
  const orderNumber = await withTransaction(async (conn) => {
    const seq = await venueRepo.nextOrderSeq(conn, venue.id);
    const number = `${venue.orderPrefix}-${1000 + seq}`;
    await orderRepo.insert(conn, {
      id, venueId: venue.id, orderNumber: number, accessTokenHash: sha256(accessToken),
      tableNumber: body.tableNumber, cookingNote: body.cookingNote, totalAmount,
      estimatedMinutes: ESTIMATED_MINUTES, items: lines,
    });
    return number;
  });

  const order = await orderRepo.findById(venue.id, id);
  return { ...guestOrderView(order), orderId: orderNumber, accessToken };
}

function guestOrderView(order) {
  const { id, venueId, ...rest } = order; // eslint-disable-line no-unused-vars
  return rest;
}

/** Guests poll their own order with the secret token returned when it was placed. */
export async function getOrder(slug, orderNumber, token) {
  const venue = await loadPublicVenue(slug);
  const order = await orderRepo.findForGuest(venue.id, orderNumber, sha256(token));
  if (!order) throw ApiError.notFound('Order not found', 'ORDER_NOT_FOUND');
  return guestOrderView(order);
}

/** The guest's running orders and bill status for their table (cleared once the bill is paid). */
export async function getTableSession(slug, tableNumber) {
  const venue = await loadPublicVenue(slug);
  return billService.tableSession(venue, tableNumber);
}

export async function callStaff(slug, body) {
  const venue = await loadPublicVenue(slug);
  assertAcceptingGuests(venue);
  if ((await orderRepo.recentOpenCallCount(venue.id, body.tableNumber)) >= MAX_OPEN_CALLS_PER_TABLE) {
    throw new ApiError(429, 'TOO_MANY_CALLS', 'Staff have already been alerted for this table. Please wait a moment.');
  }
  const id = newId();
  await orderRepo.insertStaffCall({ id, venueId: venue.id, tableNumber: body.tableNumber, reason: body.reason, note: body.note });
  return { id, status: 'open' };
}
