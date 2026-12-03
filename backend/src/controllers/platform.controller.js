import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as auth from '../services/platformAuth.service.js';
import * as platform from '../services/platform.service.js';
import * as repo from '../repositories/platform.repository.js';

const COOKIE = 'hospitalia_pt';
const COOKIE_PATH = '/api/v1/platform/auth'; // sent only to the platform auth endpoints

const setCookie = (res, token) =>
  res.cookie(COOKIE, token, {
    httpOnly: true, secure: env.cookie.secure || env.cookie.sameSite === 'none', sameSite: env.cookie.sameSite, domain: env.cookie.domain,
    path: COOKIE_PATH, maxAge: env.auth.refreshTtlDays * 24 * 60 * 60 * 1000,
  });
const clearCookie = (res) => res.clearCookie(COOKIE, { path: COOKIE_PATH, domain: env.cookie.domain });
const actorOf = (req) => ({ user: req.platformUser, ip: req.ip });

/** Wrap a handler that returns data: `ok(res, data, message)`. */
const handle = (fn, message = 'OK', status = 200) =>
  asyncHandler(async (req, res) => {
    const data = await fn(req);
    return status === 201 ? created(res, data, message) : ok(res, data, message);
  });

// ---- auth
function sendSession(res, { refreshToken, ...session }, message) {
  setCookie(res, refreshToken);
  return ok(res, session, message);
}
export const login = asyncHandler(async (req, res) => sendSession(res, await auth.login(req.body, req.ip), 'Signed in'));
export const refresh = asyncHandler(async (req, res) => {
  try {
    sendSession(res, await auth.refresh(req.cookies?.[COOKIE]), 'Session refreshed');
  } catch (err) {
    clearCookie(res);
    throw err;
  }
});
export const logout = asyncHandler(async (req, res) => {
  await auth.logout(req.cookies?.[COOKIE]);
  clearCookie(res);
  noContent(res);
});
export const acceptInvite = asyncHandler(async (req, res) => {
  const { refreshToken, ...session } = await auth.acceptInvite(req.body, req.ip);
  setCookie(res, refreshToken);
  created(res, session, 'Account activated');
});
export const me = handle((req) => repo.publicUser(req.platformUser));

// ---- data
export const bootstrap = handle((req) => platform.bootstrap(req.platformUser, req.permissions));

// ---- clients
export const updateClient = handle((req) => platform.updateClient(actorOf(req), req.params.id, req.body), 'Client updated');
export const suspendClient = handle((req) => platform.suspendClient(actorOf(req), req.params.id, req.body.reason), 'Client suspended');
export const reactivateClient = handle((req) => platform.reactivateClient(actorOf(req), req.params.id), 'Client reactivated');
export const deleteClient = asyncHandler(async (req, res) => {
  await platform.deleteClient(actorOf(req), req.params.id, req.query.confirm);
  noContent(res);
});
export const setFeatureOverride = handle((req) => platform.setFeatureOverride(actorOf(req), req.params.id, req.params.key, req.body.enabled), 'Override saved');
export const inviteClientAdmin = handle((req) => platform.inviteClientAdmin(actorOf(req), req.params.id, req.body), 'Invitation created', 201);
export const updateClientAdmin = handle((req) => platform.updateClientAdmin(actorOf(req), req.params.id, req.body), 'Administrator updated');
export const resetClientAdminAccess = handle((req) => platform.resetClientAdminAccess(actorOf(req), req.params.id), 'Access reset');

// ---- venues
export const createVenue = handle((req) => platform.createVenue(actorOf(req), req.params.id, req.body), 'Venue created', 201);
export const updateVenue = handle((req) => platform.updateVenue(actorOf(req), req.params.id, req.body), 'Venue updated');

// ---- plans & features
export const createPlan = handle((req) => platform.createPlan(actorOf(req), req.body), 'Plan created', 201);
export const updatePlan = handle((req) => platform.updatePlan(actorOf(req), req.params.id, req.body), 'Plan updated');
export const duplicatePlan = handle((req) => platform.duplicatePlan(actorOf(req), req.params.id), 'Plan duplicated', 201);
export const setPlanFeature = handle((req) => platform.setPlanFeature(actorOf(req), req.params.id, req.params.key, req.body.included), 'Entitlement saved');
export const updateFeature = handle((req) => platform.updateFeature(actorOf(req), req.params.key, req.body), 'Feature updated');

// ---- subscriptions
export const setSubscriptionStatus = handle((req) => platform.setSubscriptionStatus(actorOf(req), req.params.id, req.body.status), 'Status updated');
export const changePlan = handle((req) => platform.changePlan(actorOf(req), req.params.id, req.body), 'Plan changed');
export const applyDiscount = handle((req) => platform.applyDiscount(actorOf(req), req.params.id, req.body.discountPercent), 'Discount applied');
export const extendTrial = handle((req) => platform.extendTrial(actorOf(req), req.params.id, req.body.days), 'Trial extended');

// ---- invoices
export const createInvoice = handle((req) => platform.createManualInvoice(actorOf(req), req.body), 'Invoice created', 201);
export const payInvoice = handle((req) => platform.markInvoicePaid(actorOf(req), req.params.id, req.body.paymentMethod), 'Invoice marked paid');
export const remindInvoice = handle((req) => platform.sendInvoiceReminder(actorOf(req), req.params.id), 'Reminder logged');
export const refundInvoice = handle((req) => platform.refundInvoice(actorOf(req), req.params.id, req.body), 'Refund recorded');

// ---- support & notifications
export const replyTicket = handle((req) => platform.replyToTicket(actorOf(req), req.params.id, req.body.body), 'Reply sent');
export const updateTicket = handle((req) => platform.updateTicketMeta(actorOf(req), req.params.id, req.body), 'Ticket updated');
export const readNotification = handle(async (req) => { await platform.markNotificationRead(req.params.id); return null; });
export const readAllNotifications = handle(async () => { await platform.markAllNotificationsRead(); return null; });

// ---- team, roles, settings, integrations
export const addUser = handle((req) => platform.addUser(actorOf(req), req.body), 'Invitation created', 201);
export const updateUser = handle((req) => platform.updateUser(actorOf(req), req.params.id, req.body), 'User updated');
export const setRolePermission = handle((req) => platform.setRolePermission(actorOf(req), req.params.role, req.params.permission, req.body.granted), 'Permission updated');
export const updateSettings = handle((req) => platform.updateSettings(actorOf(req), req.body), 'Settings saved');
export const setIntegration = handle((req) => platform.setIntegrationStatus(actorOf(req), req.params.id, req.body.status), 'Integration updated');

// ---- onboarding
export const saveDraft = handle((req) => platform.saveDraft(actorOf(req), req.params.id, req.body), 'Draft saved');
export const deleteDraft = asyncHandler(async (req, res) => {
  await platform.deleteDraft(req.params.id);
  noContent(res);
});
export const submitOnboarding = handle((req) => platform.submitOnboarding(actorOf(req), req.body), 'Client onboarded', 201);
