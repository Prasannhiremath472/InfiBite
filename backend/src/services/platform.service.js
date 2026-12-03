import { env } from '../config/env.js';
import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId, randomToken, sha256 } from '../utils/security.js';
import { slugify } from '../utils/mappers.js';
import * as repo from '../repositories/platform.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as venueRepo from '../repositories/venue.repository.js';
import * as authRepo from '../repositories/auth.repository.js';
import { recordPlatformAudit as audit, notify } from './platformAudit.service.js';
import { hashPassword } from './auth.service.js';

const round2 = (n) => Math.round(n * 100) / 100;
const todayISO = () => new Date().toISOString().slice(0, 10);
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const inviteUrl = (path, token) => `${env.adminAppUrl}/${path}?token=${encodeURIComponent(token)}`;

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function addMonths(iso, months) {
  const d = new Date(`${iso}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
}

/** Server-side pricing (authoritative): a custom price wins, otherwise list price less the discount. */
export function priceSubscription(plan, billingCycle, discountPercent = 0, customPriceINR = null) {
  const base = billingCycle === 'Annual' ? plan.annualPriceINR : plan.monthlyPriceINR;
  const perCycle = customPriceINR && customPriceINR > 0 ? customPriceINR : round2(base * (1 - discountPercent / 100));
  return {
    effectiveAnnualINR: billingCycle === 'Annual' ? perCycle : round2(perCycle * 12),
    effectiveMonthlyINR: billingCycle === 'Annual' ? round2(perCycle / 12) : perCycle,
    perCycle,
  };
}

const terms = (plan) => ({ maxVenues: plan.maxVenues, maxAdmins: plan.maxAdmins, includedFeatures: plan.includedFeatures });

// ---------------------------------------------------------------- bootstrap

/** Everything the console needs in one call; sections the role may not see come back empty. */
export async function bootstrap(user, perms) {
  const has = (p) => perms.has(p);
  const [clients, clientAdmins, venues, plans, features, subscriptions, notifications, superAdminUsers, rolePerms, settings, integrations, drafts] =
    await Promise.all([
      repo.listClients(), repo.listClientAdmins(), repo.listVenueRecords(), repo.listPlans(), repo.listFeatures(), repo.listSubscriptions(),
      repo.listNotifications(), repo.listUsers(), repo.listRolePermissions(), repo.getSettings(), repo.listIntegrations(), repo.listDrafts(),
    ]);
  const [invoices, transactions, auditLogs, tickets] = await Promise.all([
    has('billing:view') ? repo.listInvoices() : [],
    has('billing:view') ? repo.listTransactions() : [],
    has('audit:view') ? repo.listAudit(500) : [],
    has('support:manage') || has('clients:view') ? repo.listTickets() : [],
  ]);
  const roleDescriptions = {
    'Super Owner': 'Full control including deleting clients and managing the platform team.',
    'Super Admin': 'Operations: onboarding, clients, plans and subscriptions.',
    'Finance Admin': 'Billing: invoices, payments, refunds and subscriptions.',
    'Support Admin': 'Clients, venues and support tickets only.',
  };
  return {
    clients, clientAdmins, venues, plans, features, subscriptions, invoices, transactions, auditLogs, tickets, notifications,
    superAdminUsers,
    rolePermissions: Object.keys(roleDescriptions).map((role) => ({
      role, description: roleDescriptions[role], isImmutableOwner: role === 'Super Owner', permissions: rolePerms[role] ?? [],
    })),
    settings, integrations, onboardingDrafts: drafts,
  };
}

// ---------------------------------------------------------------- clients

async function loadClient(id, conn) {
  const client = await repo.findClient(id, conn);
  if (!client) throw ApiError.notFound('Client not found', 'CLIENT_NOT_FOUND');
  return client;
}
const clientCtx = (c) => ({ organizationId: c.id, clientName: c.businessName, entityType: 'client', entityId: c.id });

export async function updateClient(actor, id, patch) {
  const client = await loadClient(id);
  await withTransaction((conn) => repo.updateClient(conn, id, patch));
  await audit(actor, 'Clients', 'Client updated', `Updated ${Object.keys(patch).join(', ')} for ${client.businessName}`, clientCtx(client));
  return repo.findClient(id);
}

export async function suspendClient(actor, id, reason) {
  const client = await loadClient(id);
  await withTransaction(async (conn) => {
    await repo.setClientSuspended(conn, id, true, reason);
    const users = await userRepo.listByOrganization(id);
    for (const u of users) await authRepo.revokeAllForUser(u.id, conn); // sign everyone out of the client's dashboards
  });
  await audit(actor, 'Clients', 'Client suspended', `${client.businessName} suspended${reason ? `: ${reason}` : ''}`, clientCtx(client));
  return repo.findClient(id);
}

export async function reactivateClient(actor, id) {
  const client = await loadClient(id);
  await withTransaction((conn) => repo.setClientSuspended(conn, id, false));
  await audit(actor, 'Clients', 'Client reactivated', `${client.businessName} reactivated`, clientCtx(client));
  return repo.findClient(id);
}

export async function deleteClient(actor, id, confirm) {
  const client = await loadClient(id);
  if (confirm !== client.businessName) {
    throw ApiError.unprocessable('Type the exact business name to confirm deletion', 'CONFIRMATION_REQUIRED');
  }
  await repo.deleteClient(id); // cascades to venues, menus, orders, bills, users and the subscription
  await audit(actor, 'Clients', 'Client deleted', `${client.businessName} and all of its data were permanently deleted`, {
    clientName: client.businessName, entityType: 'client', entityId: id,
  });
}

export async function setFeatureOverride(actor, id, key, enabled) {
  const client = await loadClient(id);
  const flag = (await repo.listFeatures()).find((f) => f.key === key);
  if (!flag) throw ApiError.notFound('Feature not found', 'FEATURE_NOT_FOUND');
  if (!flag.allowClientOverride && enabled !== null) throw ApiError.conflict('Overrides are disabled for this feature', 'OVERRIDE_NOT_ALLOWED');
  const next = { ...client.featureOverrides };
  if (enabled === null) delete next[key];
  else next[key] = enabled;
  await withTransaction((conn) => repo.setClientOverrides(conn, id, next));
  await audit(actor, 'Features', 'Client feature override', `${flag.name}: ${enabled === null ? 'reset to plan default' : enabled ? 'forced on' : 'forced off'} for ${client.businessName}`, clientCtx(client));
  return repo.findClient(id);
}

// ---------------------------------------------------------------- client administrators

export async function inviteClientAdmin(actor, clientId, body) {
  const client = await loadClient(clientId);
  if (await userRepo.findByEmail(body.email)) throw ApiError.conflict('A user with this email already exists', 'EMAIL_ALREADY_EXISTS');
  const sub = await repo.subscriptionForClient(clientId);
  if (sub && (await repo.countActiveAdmins(clientId)) >= sub.termsSnapshot.maxAdmins) {
    throw ApiError.conflict(`This plan allows ${sub.termsSnapshot.maxAdmins} administrators`, 'ADMIN_LIMIT_REACHED');
  }
  const token = randomToken(32);
  const id = newId();
  await withTransaction((conn) =>
    userRepo.create(conn, {
      id, organizationId: clientId, name: body.fullName, email: body.email, role: body.role, status: 'Invited', phone: body.phone ?? '',
      designation: body.designation ?? '', inviteTokenHash: sha256(token), inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
    }));
  await audit(actor, 'Clients', 'Administrator invited', `${body.fullName} (${body.role}) invited to ${client.businessName}`, clientCtx(client));
  return { admin: await repo.findClientAdmin(id), inviteUrl: inviteUrl('accept-invite', token) };
}

async function loadAdmin(id) {
  const admin = await repo.findClientAdmin(id);
  if (!admin) throw ApiError.notFound('Administrator not found', 'ADMIN_NOT_FOUND');
  return admin;
}

export async function updateClientAdmin(actor, id, patch) {
  const admin = await loadAdmin(id);
  const client = await loadClient(admin.clientId);
  const fields = {};
  if (patch.role) fields.role = patch.role;
  if (patch.status) fields.status = patch.status === 'Active' ? 'Active' : 'Disabled';
  await withTransaction(async (conn) => {
    await userRepo.update(conn, id, fields);
    if (patch.status === 'Deactivated' || patch.role) await authRepo.revokeAllForUser(id, conn);
  });
  await audit(actor, 'Clients', 'Administrator updated', `${admin.fullName}: ${Object.entries(patch).map(([k, v]) => `${k} → ${v}`).join(', ')}`, clientCtx(client));
  return repo.findClientAdmin(id);
}

export async function resetClientAdminAccess(actor, id) {
  const admin = await loadAdmin(id);
  const client = await loadClient(admin.clientId);
  const token = randomToken(32);
  await withTransaction(async (conn) => {
    await conn.query("UPDATE users SET password_hash = NULL, status = 'Invited' WHERE id = ?", [id]);
    await userRepo.setInvite(conn, id, sha256(token), new Date(Date.now() + INVITE_TTL_MS));
    await authRepo.revokeAllForUser(id, conn);
  });
  await audit(actor, 'Security', 'Access reset', `Access reset for ${admin.fullName} (${client.businessName})`, clientCtx(client));
  return { admin: await repo.findClientAdmin(id), inviteUrl: inviteUrl('accept-invite', token) };
}

// ---------------------------------------------------------------- venues

const DEFAULT_LOYALTY = {
  name: 'Loyalty Club', targetStamps: 9, rewardText: 'Free reward', rewardDescription: 'Collect stamps on every visit to earn a reward.',
  expiryDays: 180, welcomeMessage: 'Welcome! Your first stamp is added.', appleWalletEnabled: false, googleWalletEnabled: false,
};

export async function createVenue(actor, clientId, body) {
  const client = await loadClient(clientId);
  const sub = await repo.subscriptionForClient(clientId);
  if (sub && (await repo.countVenues(clientId)) >= sub.termsSnapshot.maxVenues) {
    throw ApiError.conflict(`The ${sub.planNameSnapshot} plan allows ${sub.termsSnapshot.maxVenues} venue(s). Upgrade the plan first.`, 'VENUE_LIMIT_REACHED');
  }
  const base = body.slug || slugify(body.name) || 'venue';
  let slug = base;
  if (body.slug) {
    if (await venueRepo.slugExists(slug)) throw ApiError.conflict('This venue URL slug is already taken', 'VENUE_SLUG_TAKEN');
  } else {
    for (let n = 2; await venueRepo.slugExists(slug); n += 1) slug = `${base}-${n}`;
  }
  const id = newId();
  const initials = body.name.split(/\s+/).map((w) => w[0]).join('').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'ORD';
  await withTransaction((conn) =>
    venueRepo.insert(conn, {
      id, organizationId: clientId, slug, name: body.name, tagline: '', venueType: body.venueType || 'Restaurant', city: body.city,
      location: body.address ?? '', postcode: body.postcode ?? '', phone: body.phone ?? '', email: body.email ?? '', currency: '₹',
      timezone: 'Asia/Kolkata', heroImage: '', logo: '', status: body.status ?? 'Active', rating: 0, reviewCount: 0, googleReviewUrl: '',
      wifi: { ssid: '', password: '', security: 'WPA2/WPA3', isEnabled: false }, socialLinks: {}, loyaltyProgram: DEFAULT_LOYALTY,
      gamesConfig: { sudokuEnabled: false, defaultDifficulty: 'easy' }, orderPrefix: initials.padEnd(2, 'X'),
    }));
  await audit(actor, 'Venues', 'Venue created', `${body.name} created for ${client.businessName}`, { ...clientCtx(client), entityType: 'venue', entityId: id });
  return repo.findVenueRecord(id);
}

export async function updateVenue(actor, id, patch) {
  const venue = await repo.findVenueRecord(id);
  if (!venue) throw ApiError.notFound('Venue not found', 'VENUE_NOT_FOUND');
  const cols = { name: 'name', venueType: 'venue_type', address: 'location', city: 'city', postcode: 'postcode', phone: 'phone', email: 'email' };
  const sets = [];
  const vals = [];
  for (const [k, c] of Object.entries(cols)) if (patch[k] !== undefined) { sets.push(`${c} = ?`); vals.push(patch[k]); }
  if (patch.status) { sets.push('status = ?'); vals.push(patch.status); }
  if (sets.length) await withTransaction((conn) => conn.query(`UPDATE venues SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]));
  const client = await loadClient(venue.clientId);
  await audit(actor, 'Venues', patch.status ? `Venue ${patch.status.toLowerCase()}` : 'Venue updated', `${venue.name}: ${Object.keys(patch).join(', ')}`, { ...clientCtx(client), entityType: 'venue', entityId: id });
  return repo.findVenueRecord(id);
}

// ---------------------------------------------------------------- plans & features

export async function createPlan(actor, body) {
  const features = new Set(await repo.featureKeys());
  if (body.includedFeatures.some((k) => !features.has(k))) throw ApiError.unprocessable('Unknown feature in plan', 'UNKNOWN_FEATURE');
  const internalId = body.internalId || slugify(body.name).replace(/-/g, '_');
  if (await repo.internalIdExists(internalId)) throw ApiError.conflict('A plan with this internal id already exists', 'PLAN_EXISTS');
  const id = newId();
  await withTransaction((conn) => repo.insertPlan(conn, { ...body, id, internalId }));
  await audit(actor, 'Plans', 'Plan created', `${body.name} plan created`, { entityType: 'plan', entityId: id });
  return repo.findPlan(id);
}

export async function updatePlan(actor, id, patch) {
  const plan = await repo.findPlan(id);
  if (!plan) throw ApiError.notFound('Plan not found', 'PLAN_NOT_FOUND');
  const { includedFeatures, ...rest } = patch;
  await withTransaction(async (conn) => {
    await repo.updatePlan(conn, id, { ...plan, ...rest });
    if (includedFeatures) await repo.setPlanFeatures(conn, id, includedFeatures);
  });
  await audit(actor, 'Plans', 'Plan updated', `${plan.name}: ${Object.keys(patch).join(', ')}`, { entityType: 'plan', entityId: id });
  return repo.findPlan(id);
}

export async function duplicatePlan(actor, id) {
  const plan = await repo.findPlan(id);
  if (!plan) throw ApiError.notFound('Plan not found', 'PLAN_NOT_FOUND');
  let internalId = `${plan.internalId}_copy`;
  for (let n = 2; await repo.internalIdExists(internalId); n += 1) internalId = `${plan.internalId}_copy${n}`;
  const copyId = newId();
  await withTransaction((conn) => repo.insertPlan(conn, { ...plan, id: copyId, internalId, name: `${plan.name} (Copy)`.slice(0, 80), status: 'Draft' }));
  await audit(actor, 'Plans', 'Plan duplicated', `${plan.name} duplicated`, { entityType: 'plan', entityId: copyId });
  return repo.findPlan(copyId);
}

export async function setPlanFeature(actor, id, key, included) {
  const plan = await repo.findPlan(id);
  if (!plan) throw ApiError.notFound('Plan not found', 'PLAN_NOT_FOUND');
  if (!(await repo.featureKeys()).includes(key)) throw ApiError.notFound('Feature not found', 'FEATURE_NOT_FOUND');
  const next = new Set(plan.includedFeatures);
  if (included) next.add(key); else next.delete(key);
  await withTransaction((conn) => repo.setPlanFeatures(conn, id, [...next]));
  await audit(actor, 'Plans', 'Plan entitlement', `${key} ${included ? 'added to' : 'removed from'} ${plan.name}`, { entityType: 'plan', entityId: id });
  return repo.findPlan(id);
}

export async function updateFeature(actor, key, patch) {
  if (!(await repo.featureKeys()).includes(key)) throw ApiError.notFound('Feature not found', 'FEATURE_NOT_FOUND');
  await repo.updateFeature(key, patch);
  await audit(actor, 'Features', 'Feature flag changed', `${key}: ${JSON.stringify(patch)}`, { entityType: 'feature', entityId: key });
  return (await repo.listFeatures()).find((f) => f.key === key);
}

// ---------------------------------------------------------------- subscriptions

async function loadSub(id, conn) {
  const sub = await repo.findSubscription(id, conn);
  if (!sub) throw ApiError.notFound('Subscription not found', 'SUBSCRIPTION_NOT_FOUND');
  return sub;
}

export async function setSubscriptionStatus(actor, id, status) {
  const sub = await loadSub(id);
  await withTransaction(async (conn) => {
    await repo.updateSubscription(conn, id, { ...sub, status });
    await repo.addSubscriptionEvent(conn, id, 'Status changed', `${sub.status} → ${status}`);
  });
  const client = await loadClient(sub.clientId);
  await audit(actor, 'Subscriptions', 'Subscription status', `${client.businessName}: ${sub.status} → ${status}`, clientCtx(client));
  if (status === 'Cancelled') await notify('subscription_change', 'Subscription cancelled', `${client.businessName} was cancelled`);
  return repo.findSubscription(id);
}

export async function changePlan(actor, id, { planId, billingCycle, discountPercent, customPriceINR }) {
  const sub = await loadSub(id);
  const plan = await repo.findPlan(planId);
  if (!plan) throw ApiError.notFound('Plan not found', 'PLAN_NOT_FOUND');
  if (plan.status === 'Archived') throw ApiError.conflict('This plan is archived', 'PLAN_ARCHIVED');
  const client = await loadClient(sub.clientId);
  if ((await repo.countVenues(sub.clientId)) > plan.maxVenues) {
    throw ApiError.conflict(`${client.businessName} has more venues than the ${plan.name} plan allows (${plan.maxVenues})`, 'PLAN_TOO_SMALL');
  }
  const discount = discountPercent ?? sub.discountPercent;
  const custom = customPriceINR === undefined ? sub.customPriceINR : customPriceINR;
  const price = priceSubscription(plan, billingCycle, discount, custom);
  await withTransaction(async (conn) => {
    await repo.updateSubscription(conn, id, {
      ...sub, planId: plan.id, planNameSnapshot: plan.name, termsSnapshot: terms(plan), billingCycle, discountPercent: discount,
      customPriceINR: custom, ...price,
    });
    await repo.addSubscriptionEvent(conn, id, 'Plan changed', `${sub.planNameSnapshot} (${sub.billingCycle}) → ${plan.name} (${billingCycle})`);
  });
  await audit(actor, 'Subscriptions', 'Plan changed', `${client.businessName}: ${sub.planNameSnapshot} → ${plan.name}`, clientCtx(client));
  await notify('subscription_change', 'Plan changed', `${client.businessName} moved to ${plan.name} (${billingCycle})`);
  return repo.findSubscription(id);
}

export async function applyDiscount(actor, id, discountPercent) {
  const sub = await loadSub(id);
  const plan = (await repo.findPlan(sub.planId)) ?? { monthlyPriceINR: sub.effectiveMonthlyINR, annualPriceINR: sub.effectiveAnnualINR };
  const price = priceSubscription(plan, sub.billingCycle, discountPercent, sub.customPriceINR);
  await withTransaction(async (conn) => {
    await repo.updateSubscription(conn, id, { ...sub, discountPercent, ...price });
    await repo.addSubscriptionEvent(conn, id, 'Discount applied', `${discountPercent}% discount`);
  });
  const client = await loadClient(sub.clientId);
  await audit(actor, 'Subscriptions', 'Discount applied', `${client.businessName}: ${discountPercent}% discount`, clientCtx(client));
  return repo.findSubscription(id);
}

export async function extendTrial(actor, id, days) {
  const sub = await loadSub(id);
  const from = sub.trialEndsAt && sub.trialEndsAt >= todayISO() ? sub.trialEndsAt : todayISO();
  const trialEndsAt = addDays(from, days);
  await withTransaction(async (conn) => {
    await repo.updateSubscription(conn, id, { ...sub, status: 'Trialing', trialEndsAt, nextBillingDate: trialEndsAt });
    await repo.addSubscriptionEvent(conn, id, 'Trial extended', `+${days} days, now ends ${trialEndsAt}`);
  });
  const client = await loadClient(sub.clientId);
  await audit(actor, 'Subscriptions', 'Trial extended', `${client.businessName}: +${days} days`, clientCtx(client));
  return repo.findSubscription(id);
}

// ---------------------------------------------------------------- invoices

async function createInvoice(conn, { organizationId, subscriptionId, description, subtotalINR, billingPeriod, dueDays, status = 'Pending' }) {
  const settings = await repo.getSettings();
  const gstRate = settings.applyGstAutomatically === false ? 0 : (settings.defaultGstRate ?? 18) / 100;
  const subtotal = round2(subtotalINR);
  const gstINR = round2(subtotal * gstRate);
  const seq = await repo.nextCounter(conn, 'saas_invoice');
  const issueDate = todayISO();
  const invoice = {
    id: newId(), organizationId, subscriptionId, status, issueDate, dueDate: addDays(issueDate, dueDays ?? settings.paymentTermsDays ?? 14),
    invoiceNumber: `${settings.invoicePrefix ?? 'HSP'}-${new Date().getUTCFullYear()}-${String(seq).padStart(5, '0')}`,
    billingPeriod: billingPeriod ?? '', subtotalINR: subtotal, gstRate, gstINR, totalINR: round2(subtotal + gstINR),
    lineItems: [{ description, quantity: 1, unitPriceINR: subtotal, totalINR: subtotal }],
  };
  await repo.insertInvoice(conn, invoice);
  return invoice;
}

export async function createManualInvoice(actor, { clientId, description, subtotalINR, dueDays }) {
  const client = await loadClient(clientId);
  const sub = await repo.subscriptionForClient(clientId);
  const invoice = await withTransaction((conn) =>
    createInvoice(conn, { organizationId: clientId, subscriptionId: sub?.id ?? null, description, subtotalINR, dueDays, billingPeriod: 'Manual invoice' }));
  await audit(actor, 'Billing', 'Invoice created', `${invoice.invoiceNumber} for ${client.businessName}`, { ...clientCtx(client), entityType: 'invoice', entityId: invoice.id });
  return repo.findInvoice(invoice.id);
}

async function loadInvoice(id, conn, opts) {
  const inv = await repo.findInvoice(id, conn, opts);
  if (!inv) throw ApiError.notFound('Invoice not found', 'INVOICE_NOT_FOUND');
  return inv;
}

export async function markInvoicePaid(actor, id, paymentMethod = 'Bank Transfer') {
  const inv = await withTransaction(async (conn) => {
    const current = await loadInvoice(id, conn, { forUpdate: true });
    if (!['Pending', 'Overdue', 'Failed', 'Draft'].includes(current.status)) throw ApiError.conflict(`This invoice is already ${current.status}`, 'INVOICE_NOT_PAYABLE');
    await repo.setInvoiceStatus(conn, id, 'Paid');
    await repo.insertTransaction(conn, { id: newId(), invoiceId: id, organizationId: current.clientId, amountINR: current.totalINR, paymentMethod, status: 'Success' });
    if (current.subscriptionId) {
      const sub = await repo.findSubscription(current.subscriptionId, conn);
      if (sub && sub.status === 'Past Due') {
        await repo.updateSubscription(conn, sub.id, { ...sub, status: 'Active' });
        await repo.addSubscriptionEvent(conn, sub.id, 'Payment received', `${current.invoiceNumber} paid, subscription active again`);
      }
    }
    return current;
  });
  const client = await loadClient(inv.clientId);
  await audit(actor, 'Billing', 'Invoice paid', `${inv.invoiceNumber} marked paid (${paymentMethod})`, { ...clientCtx(client), entityType: 'invoice', entityId: id });
  return repo.findInvoice(id);
}

/** Records the reminder; sending needs an email provider, which is not connected yet. */
export async function sendInvoiceReminder(actor, id) {
  const inv = await loadInvoice(id);
  if (inv.status === 'Paid' || inv.status === 'Refunded') throw ApiError.conflict('This invoice does not need a reminder', 'INVOICE_NOT_PAYABLE');
  const client = await loadClient(inv.clientId);
  await audit(actor, 'Billing', 'Reminder logged', `Payment reminder logged for ${inv.invoiceNumber} (${client.businessEmail})`, { ...clientCtx(client), entityType: 'invoice', entityId: id });
  return { logged: true, to: client.billingContact || client.businessEmail, delivered: false };
}

export async function refundInvoice(actor, id, { amountINR, reason }) {
  const inv = await withTransaction(async (conn) => {
    const current = await loadInvoice(id, conn, { forUpdate: true });
    const [rows] = await conn.query("SELECT COALESCE(SUM(amount_inr), 0) AS refunded FROM saas_transactions WHERE invoice_id = ? AND status = 'Refunded'", [id]);
    const refunded = Number(rows[0].refunded);
    if (!['Paid', 'Partially Refunded'].includes(current.status)) throw ApiError.conflict('Only paid invoices can be refunded', 'INVOICE_NOT_REFUNDABLE');
    if (round2(refunded + amountINR) > current.totalINR) throw ApiError.unprocessable(`At most ${round2(current.totalINR - refunded)} can still be refunded`, 'REFUND_TOO_HIGH');
    await repo.insertTransaction(conn, { id: newId(), invoiceId: id, organizationId: current.clientId, amountINR, paymentMethod: 'Other', status: 'Refunded' });
    await repo.setInvoiceStatus(conn, id, round2(refunded + amountINR) >= current.totalINR ? 'Refunded' : 'Partially Refunded');
    return current;
  });
  const client = await loadClient(inv.clientId);
  await audit(actor, 'Billing', 'Refund recorded', `₹${amountINR} refunded on ${inv.invoiceNumber}${reason ? ` — ${reason}` : ''}`, { ...clientCtx(client), entityType: 'invoice', entityId: id });
  return repo.findInvoice(id);
}

// ---------------------------------------------------------------- tickets & notifications

export async function replyToTicket(actor, id, body) {
  const ticket = await repo.findTicket(id);
  if (!ticket) throw ApiError.notFound('Ticket not found', 'TICKET_NOT_FOUND');
  await withTransaction(async (conn) => {
    await repo.insertTicketMessage(conn, { id: newId(), ticketId: id, senderName: actor.user.name, senderType: 'Agent', body });
    if (ticket.status === 'Open') await repo.updateTicket(conn, id, { status: 'In Progress', assignedAgentId: ticket.assignedAgentId ?? actor.user.id });
  });
  await audit(actor, 'Support', 'Ticket reply', `Replied to "${ticket.subject}"`, { entityType: 'ticket', entityId: id, organizationId: ticket.clientId });
  return repo.findTicket(id);
}

export async function updateTicketMeta(actor, id, patch) {
  const ticket = await repo.findTicket(id);
  if (!ticket) throw ApiError.notFound('Ticket not found', 'TICKET_NOT_FOUND');
  if (patch.assignedAgentId) {
    const agent = await repo.findUserById(patch.assignedAgentId);
    if (!agent) throw ApiError.unprocessable('Unknown agent', 'AGENT_NOT_FOUND');
  }
  await withTransaction((conn) => repo.updateTicket(conn, id, patch));
  await audit(actor, 'Support', 'Ticket updated', `"${ticket.subject}": ${Object.entries(patch).map(([k, v]) => `${k} → ${v}`).join(', ')}`, { entityType: 'ticket', entityId: id, organizationId: ticket.clientId });
  return repo.findTicket(id);
}

export const markNotificationRead = (id) => repo.markNotification(id);
export const markAllNotificationsRead = () => repo.markAllNotifications();

// ---------------------------------------------------------------- platform team, roles, settings, integrations

export async function addUser(actor, body) {
  if (await repo.findUserByEmail(body.email)) throw ApiError.conflict('A user with this email already exists', 'EMAIL_ALREADY_EXISTS');
  if (body.role === 'Super Owner' && actor.user.role !== 'Super Owner') throw ApiError.forbidden('Only a Super Owner can create another Super Owner', 'ROLE_NOT_ALLOWED');
  const token = randomToken(32);
  const id = newId();
  await withTransaction((conn) =>
    repo.insertUser(conn, { id, name: body.name, email: body.email, role: body.role, status: 'Invited', inviteTokenHash: sha256(token), inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS) }));
  await audit(actor, 'System', 'Platform user invited', `${body.name} invited as ${body.role}`, { entityType: 'platform_user', entityId: id });
  return { user: repo.publicUser(await repo.findUserById(id)), inviteUrl: inviteUrl('platform-invite', token) };
}

export async function updateUser(actor, id, patch) {
  const target = await repo.findUserById(id);
  if (!target) throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  if (id === actor.user.id && (patch.status === 'Deactivated' || patch.role)) throw ApiError.forbidden('You cannot change your own role or status', 'SELF_MODIFICATION');
  const demoting = target.role === 'Super Owner' && ((patch.role && patch.role !== 'Super Owner') || patch.status === 'Deactivated');
  if (demoting && (await repo.countActiveOwners(id)) === 0) throw ApiError.conflict('The platform must keep at least one active Super Owner', 'LAST_OWNER');
  if ((patch.role === 'Super Owner' || target.role === 'Super Owner') && actor.user.role !== 'Super Owner') {
    throw ApiError.forbidden('Only a Super Owner can change a Super Owner', 'ROLE_NOT_ALLOWED');
  }
  await withTransaction(async (conn) => {
    await repo.updateUser(conn, id, patch);
    if (patch.status === 'Deactivated' || patch.role) await repo.revokeRefreshForUser(id, conn);
  });
  await audit(actor, 'System', 'Platform user updated', `${target.name}: ${Object.entries(patch).map(([k, v]) => `${k} → ${v}`).join(', ')}`, { entityType: 'platform_user', entityId: id });
  return repo.publicUser(await repo.findUserById(id));
}

export async function setRolePermission(actor, role, permission, granted) {
  if (role === 'Super Owner') throw ApiError.conflict('The Super Owner role always has every permission', 'IMMUTABLE_ROLE');
  await repo.setRolePermission(role, permission, granted);
  await audit(actor, 'System', 'Role permission changed', `${role}: ${permission} ${granted ? 'granted' : 'revoked'}`, { entityType: 'role', entityId: role });
  return (await repo.listRolePermissions())[role] ?? [];
}

export async function updateSettings(actor, patch) {
  const settings = { ...(await repo.getSettings()), ...patch };
  await repo.saveSettings(settings);
  await audit(actor, 'System', 'Settings updated', `Updated ${Object.keys(patch).join(', ')}`, { entityType: 'settings', entityId: 'platform' });
  return settings;
}

export async function setIntegrationStatus(actor, id, status) {
  const integration = await repo.findIntegration(id);
  if (!integration) throw ApiError.notFound('Integration not found', 'INTEGRATION_NOT_FOUND');
  await repo.setIntegrationStatus(id, status);
  await audit(actor, 'System', 'Integration changed', `${integration.name}: ${status}`, { entityType: 'integration', entityId: id });
  return (await repo.listIntegrations()).find((i) => i.id === id);
}

// ---------------------------------------------------------------- onboarding

export async function saveDraft(actor, id, body) {
  await repo.saveDraft(id, body.step, body, actor.user.id);
  return (await repo.listDrafts()).find((d) => d.id === id);
}
export const deleteDraft = (id) => repo.deleteDraft(id);

/** Creates the client, its primary administrator, venues, subscription and (if not on trial) the first invoice atomically. */
export async function submitOnboarding(actor, input) {
  const { business, admin, venues, subscription, features } = input;
  const plan = await repo.findPlan(subscription.planId);
  if (!plan) throw ApiError.notFound('Plan not found', 'PLAN_NOT_FOUND');
  if (plan.status === 'Archived') throw ApiError.conflict('This plan is archived', 'PLAN_ARCHIVED');
  if (venues.length > plan.maxVenues) throw ApiError.unprocessable(`The ${plan.name} plan allows ${plan.maxVenues} venue(s)`, 'VENUE_LIMIT_REACHED');
  const adminEmail = (admin.authMode === 'hospitalia' && admin.loginEmail ? admin.loginEmail : admin.email).toLowerCase();
  if (await userRepo.findByEmail(adminEmail)) throw ApiError.conflict('An administrator with this email already exists', 'EMAIL_ALREADY_EXISTS');

  const flagKeys = new Set(await repo.featureKeys());
  const overrides = Object.fromEntries(Object.entries(features ?? {}).filter(([k, v]) => flagKeys.has(k) && typeof v === 'boolean' && plan.includedFeatures.includes(k) !== v));

  let orgSlug = slugify(business.businessName) || 'client';
  for (let n = 2; await repo.slugExists(orgSlug); n += 1) orgSlug = `${slugify(business.businessName)}-${n}`;
  const prefix = (name) => name.split(/\s+/).map((w) => w[0]).join('').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3).padEnd(2, 'X');
  for (const v of venues) {
    if (v.slug && (await venueRepo.slugExists(v.slug))) throw ApiError.conflict(`Venue URL "${v.slug}" is already taken`, 'VENUE_SLUG_TAKEN');
  }
  const seen = new Set();
  for (const v of venues) {
    if (v.slug && seen.has(v.slug)) throw ApiError.unprocessable('Venue URLs must be unique', 'VENUE_SLUG_DUPLICATE');
    if (v.slug) seen.add(v.slug);
  }

  const token = randomToken(32);
  const trialDays = subscription.trialDays ?? 0;
  const start = subscription.startDate || todayISO();
  const onTrial = trialDays > 0;
  const trialEndsAt = onTrial ? addDays(start, trialDays) : null;
  const nextBilling = onTrial ? trialEndsAt : addMonths(start, subscription.billingCycle === 'Annual' ? 12 : 1);
  const price = priceSubscription(plan, subscription.billingCycle, subscription.discountPercent ?? 0, subscription.customPriceINR);

  const created = await withTransaction(async (conn) => {
    const orgId = newId();
    await repo.insertClient(conn, {
      id: orgId, slug: orgSlug, ...business, country: 'India', onboardingStatus: input.sendInvitation ? 'In Setup' : 'Completed', featureOverrides: overrides,
    });
    const adminId = newId();
    await userRepo.create(conn, {
      id: adminId, organizationId: orgId, name: admin.fullName, email: adminEmail, role: 'Owner', status: 'Invited', phone: admin.phone ?? '',
      designation: admin.designation ?? '', inviteTokenHash: sha256(token), inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });
    const venueIds = [];
    for (const v of venues) {
      const venueId = newId();
      let slug = v.slug || slugify(v.name) || 'venue';
      const base = slug;
      for (let n = 2; await venueRepo.slugExists(slug, conn); n += 1) slug = `${base}-${n}`;
      await venueRepo.insert(conn, {
        id: venueId, organizationId: orgId, slug, name: v.name, tagline: '', venueType: v.venueType || 'Restaurant', city: v.city, location: v.address ?? '',
        postcode: v.postcode ?? '', phone: v.phone ?? '', email: v.email ?? '', currency: '₹', timezone: 'Asia/Kolkata', heroImage: v.heroImageUrl ?? '',
        logo: v.logoUrl ?? '', status: 'Active', rating: 0, reviewCount: 0, googleReviewUrl: v.googleBusinessUrl ?? '',
        wifi: { ssid: '', password: '', security: 'WPA2/WPA3', isEnabled: false }, socialLinks: {}, loyaltyProgram: DEFAULT_LOYALTY,
        gamesConfig: { sudokuEnabled: false, defaultDifficulty: 'easy' }, orderPrefix: prefix(v.name),
      });
      venueIds.push(venueId);
    }
    const subId = newId();
    await repo.insertSubscription(conn, {
      id: subId, organizationId: orgId, planId: plan.id, planNameSnapshot: plan.name, termsSnapshot: terms(plan), billingCycle: subscription.billingCycle,
      status: onTrial ? 'Trialing' : 'Active', startDate: start, trialEndsAt, nextBillingDate: nextBilling, discountPercent: subscription.discountPercent ?? 0,
      customPriceINR: subscription.customPriceINR ?? null, effectiveMonthlyINR: price.effectiveMonthlyINR, effectiveAnnualINR: price.effectiveAnnualINR,
    });
    await repo.addSubscriptionEvent(conn, subId, 'Subscription created', `${plan.name} (${subscription.billingCycle})${onTrial ? `, ${trialDays}-day trial` : ''}`);
    if (!onTrial && price.perCycle > 0) {
      await createInvoice(conn, {
        organizationId: orgId, subscriptionId: subId, description: `${plan.name} plan — ${subscription.billingCycle}`, subtotalINR: price.perCycle,
        billingPeriod: `${start} to ${nextBilling}`,
      });
    }
    if (input.draftId) await repo.deleteDraft(input.draftId, conn);
    return { orgId, adminId, subId, venueIds };
  });

  const client = await repo.findClient(created.orgId);
  await audit(actor, 'Clients', 'Client onboarded', `${client.businessName} onboarded on the ${plan.name} plan with ${venues.length} venue(s)`, clientCtx(client));
  await notify('new_registration', 'New client onboarded', `${client.businessName} joined on the ${plan.name} plan`);
  return {
    client,
    admin: await repo.findClientAdmin(created.adminId),
    venues: await Promise.all(created.venueIds.map((vid) => repo.findVenueRecord(vid))),
    subscription: await repo.findSubscription(created.subId),
    inviteUrl: inviteUrl('accept-invite', token),
  };
}

export { hashPassword };
