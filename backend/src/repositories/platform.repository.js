import { pool, exec } from '../config/database.js';
import { bool, iso, json, toJson } from '../utils/mappers.js';

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const num = (v) => (v === null || v === undefined ? v : Number(v));

// ------------------------------------------------------------------ platform staff

export const mapUser = (r) =>
  r && {
    id: r.id, name: r.name, email: r.email, passwordHash: r.password_hash, role: r.role, status: r.status,
    twoFactorEnabled: bool(r.two_factor_enabled), inviteExpiresAt: r.invite_expires_at, lastActiveAt: iso(r.last_active_at),
    avatarInitials: r.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
  };

export const publicUser = ({ passwordHash, inviteExpiresAt, ...u }) => u; // eslint-disable-line no-unused-vars

export async function findUserById(id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM platform_users WHERE id = ? LIMIT 1', [id]);
  return mapUser(rows[0]) ?? null;
}
export async function findUserByEmail(email, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM platform_users WHERE email = ? LIMIT 1', [email.toLowerCase()]);
  return mapUser(rows[0]) ?? null;
}
export async function findUserByInviteHash(hash) {
  const [rows] = await pool.query('SELECT * FROM platform_users WHERE invite_token_hash = ? LIMIT 1', [hash]);
  return mapUser(rows[0]) ?? null;
}
export async function listUsers() {
  const [rows] = await pool.query('SELECT * FROM platform_users ORDER BY created_at ASC');
  return rows.map(mapUser).map(publicUser);
}
export async function insertUser(conn, u) {
  await exec(conn).query(
    `INSERT INTO platform_users (id, name, email, password_hash, role, status, invite_token_hash, invite_expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [u.id, u.name, u.email.toLowerCase(), u.passwordHash ?? null, u.role, u.status, u.inviteTokenHash ?? null, u.inviteExpiresAt ?? null]
  );
}
export async function updateUser(conn, id, patch) {
  const cols = { name: 'name', role: 'role', status: 'status', twoFactorEnabled: 'two_factor_enabled' };
  const sets = [];
  const vals = [];
  for (const [k, c] of Object.entries(cols)) {
    if (patch[k] !== undefined) { sets.push(`${c} = ?`); vals.push(typeof patch[k] === 'boolean' ? (patch[k] ? 1 : 0) : patch[k]); }
  }
  if (sets.length) await exec(conn).query(`UPDATE platform_users SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
}
export async function activateUser(conn, id, passwordHash) {
  await conn.query(
    "UPDATE platform_users SET password_hash = ?, status = 'Active', invite_token_hash = NULL, invite_expires_at = NULL WHERE id = ?",
    [passwordHash, id]
  );
}
export async function setUserInvite(conn, id, hash, expires) {
  await exec(conn).query('UPDATE platform_users SET invite_token_hash = ?, invite_expires_at = ? WHERE id = ?', [hash, expires, id]);
}
export const touchUser = (id) => pool.query('UPDATE platform_users SET last_active_at = UTC_TIMESTAMP(3) WHERE id = ?', [id]);
export async function countActiveOwners(exceptId, conn) {
  const [rows] = await exec(conn).query(
    "SELECT COUNT(*) AS c FROM platform_users WHERE role = 'Super Owner' AND status <> 'Deactivated' AND id <> ?", [exceptId ?? '']);
  return rows[0].c;
}

export async function insertRefresh(conn, t) {
  await exec(conn).query(
    'INSERT INTO platform_refresh_tokens (id, user_id, family_id, token_hash, expires_at) VALUES (?, ?, ?, ?, ?)',
    [t.id, t.userId, t.familyId, t.tokenHash, t.expiresAt]);
}
export async function findRefresh(hash, conn) {
  const [rows] = await exec(conn).query(
    'SELECT id, user_id, family_id, expires_at, revoked_at FROM platform_refresh_tokens WHERE token_hash = ? LIMIT 1 FOR UPDATE', [hash]);
  const r = rows[0];
  return r ? { id: r.id, userId: r.user_id, familyId: r.family_id, expiresAt: r.expires_at, revokedAt: r.revoked_at } : null;
}
export const revokeRefresh = (conn, id) =>
  exec(conn).query('UPDATE platform_refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL', [id]);
export const revokeRefreshFamily = (conn, family) =>
  exec(conn).query('UPDATE platform_refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE family_id = ? AND revoked_at IS NULL', [family]);
export const revokeRefreshForUser = (userId, conn) =>
  exec(conn).query('UPDATE platform_refresh_tokens SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL', [userId]);

// ------------------------------------------------------------------ roles & settings

export async function permissionsOf(role) {
  const [rows] = await pool.query('SELECT permission FROM platform_role_permissions WHERE role = ?', [role]);
  return rows.map((r) => r.permission);
}
export async function listRolePermissions() {
  const [rows] = await pool.query('SELECT role, permission FROM platform_role_permissions ORDER BY permission');
  const by = {};
  for (const r of rows) (by[r.role] ??= []).push(r.permission);
  return by;
}
export async function setRolePermission(role, permission, granted) {
  if (granted) await pool.query('INSERT IGNORE INTO platform_role_permissions (role, permission) VALUES (?, ?)', [role, permission]);
  else await pool.query('DELETE FROM platform_role_permissions WHERE role = ? AND permission = ?', [role, permission]);
}
export async function getSettings() {
  const [rows] = await pool.query('SELECT settings FROM platform_settings WHERE id = 1');
  return json(rows[0]?.settings, {});
}
export async function saveSettings(settings) {
  await pool.query('INSERT INTO platform_settings (id, settings) VALUES (1, ?) ON DUPLICATE KEY UPDATE settings = VALUES(settings)', [toJson(settings)]);
}

export async function nextCounter(conn, name) {
  await conn.query('INSERT INTO platform_counters (name, value) VALUES (?, 0) ON DUPLICATE KEY UPDATE value = value', [name]);
  await conn.query('UPDATE platform_counters SET value = LAST_INSERT_ID(value + 1) WHERE name = ?', [name]);
  const [rows] = await conn.query('SELECT LAST_INSERT_ID() AS v');
  return Number(rows[0].v);
}

// ------------------------------------------------------------------ clients, admins, venues

const clientStatus = (r) => (r.status === 'suspended' ? 'Suspended' : r.onboarding_status === 'In Setup' ? 'Onboarding' : 'Active');

export const mapClient = (r) => ({
  id: r.id, slug: r.slug, businessName: r.name, businessType: r.business_type, businessEmail: r.business_email,
  businessPhone: r.business_phone, billingContact: r.billing_contact, companyRegNumber: r.company_reg_number,
  website: r.website, city: r.city, region: r.region, country: r.country, status: clientStatus(r),
  onboardingStatus: r.onboarding_status, notes: r.notes, featureOverrides: json(r.feature_overrides, {}) ?? {},
  createdAt: iso(r.created_at), lastActivityAt: iso(r.last_active),
});

const CLIENT_SELECT = `SELECT o.*, (SELECT MAX(u.last_active_at) FROM users u WHERE u.organization_id = o.id) AS last_active FROM organizations o`;

export async function listClients() {
  const [rows] = await pool.query(`${CLIENT_SELECT} ORDER BY o.created_at DESC`);
  return rows.map(mapClient);
}
export async function findClient(id, conn) {
  const [rows] = await exec(conn).query(`${CLIENT_SELECT} WHERE o.id = ? LIMIT 1`, [id]);
  return rows[0] ? mapClient(rows[0]) : null;
}
export async function insertClient(conn, c) {
  await conn.query(
    `INSERT INTO organizations (id, name, slug, status, business_type, business_email, business_phone, billing_contact,
       company_reg_number, website, city, region, country, onboarding_status, feature_overrides)
     VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [c.id, c.businessName, c.slug, c.businessType, c.businessEmail, c.businessPhone, c.billingContact, c.companyRegNumber ?? '',
      c.website ?? '', c.city, c.region, c.country ?? 'India', c.onboardingStatus ?? 'Completed', toJson(c.featureOverrides ?? {})]
  );
}
const CLIENT_COLS = {
  businessName: 'name', businessType: 'business_type', businessEmail: 'business_email', businessPhone: 'business_phone',
  billingContact: 'billing_contact', companyRegNumber: 'company_reg_number', website: 'website', city: 'city', region: 'region',
  notes: 'notes',
};
export async function updateClient(conn, id, patch) {
  const sets = [];
  const vals = [];
  for (const [k, c] of Object.entries(CLIENT_COLS)) if (patch[k] !== undefined) { sets.push(`${c} = ?`); vals.push(patch[k]); }
  if (sets.length) await exec(conn).query(`UPDATE organizations SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
}
export const setClientSuspended = (conn, id, suspended, reason) =>
  exec(conn).query('UPDATE organizations SET status = ?, suspended_reason = ? WHERE id = ?', [suspended ? 'suspended' : 'active', suspended ? reason ?? null : null, id]);
export const setClientOverrides = (conn, id, overrides) =>
  exec(conn).query('UPDATE organizations SET feature_overrides = ? WHERE id = ?', [toJson(overrides), id]);
export const deleteClient = (id) => pool.query('DELETE FROM organizations WHERE id = ?', [id]);
export const slugExists = async (slug, conn) => (await exec(conn).query('SELECT 1 FROM organizations WHERE slug = ? LIMIT 1', [slug]))[0].length > 0;

export const mapAdmin = (r) => ({
  id: r.id, clientId: r.organization_id, fullName: r.name, email: r.email, phone: r.phone ?? '', designation: r.designation ?? '',
  role: r.role, status: r.status === 'Active' ? 'Active' : r.status === 'Invited' ? 'Pending Invite' : 'Deactivated',
  lastLoginAt: iso(r.last_active_at),
});
export async function listClientAdmins() {
  const [rows] = await pool.query('SELECT * FROM users ORDER BY created_at ASC');
  return rows.map(mapAdmin);
}
export async function findClientAdmin(id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] ? mapAdmin(rows[0]) : null;
}

const VENUE_STATUS = { Maintenance: 'Suspended', Suspended: 'Suspended', Draft: 'Draft', Active: 'Active' };
export const mapVenueRecord = (r) => ({
  id: r.id, clientId: r.organization_id, name: r.name, slug: r.slug, venueType: r.venue_type, address: r.location,
  city: r.city, postcode: r.postcode, phone: r.phone, email: r.email, status: VENUE_STATUS[r.status] ?? 'Draft',
  createdAt: iso(r.created_at), plaqueCount: Number(r.plaque_count), qrScans: Number(r.qr_scans), nfcTaps: Number(r.nfc_taps),
  guestSessions: Number(r.guest_sessions), menuViews: Number(r.menu_views), loyaltySignups: Number(r.loyalty), feedbackCount: Number(r.feedback_count),
});
const VENUE_SELECT = `SELECT v.*,
  (SELECT COUNT(*) FROM plaques p WHERE p.venue_id = v.id) AS plaque_count,
  (SELECT COALESCE(SUM(p.qr_scans), 0) FROM plaques p WHERE p.venue_id = v.id) AS qr_scans,
  (SELECT COALESCE(SUM(p.nfc_taps), 0) FROM plaques p WHERE p.venue_id = v.id) AS nfc_taps,
  (SELECT COUNT(DISTINCT e.visitor_id) FROM venue_events e WHERE e.venue_id = v.id AND e.event_type IN ('scan_qr','scan_nfc')) AS guest_sessions,
  (SELECT COUNT(*) FROM venue_events e WHERE e.venue_id = v.id AND e.event_type = 'menu_view') AS menu_views,
  (SELECT COUNT(*) FROM guest_members m WHERE m.venue_id = v.id) AS loyalty,
  (SELECT COUNT(*) FROM feedback f WHERE f.venue_id = v.id) AS feedback_count
  FROM venues v`;
export async function listVenueRecords() {
  const [rows] = await pool.query(`${VENUE_SELECT} ORDER BY v.created_at DESC`);
  return rows.map(mapVenueRecord);
}
export async function findVenueRecord(id, conn) {
  const [rows] = await exec(conn).query(`${VENUE_SELECT} WHERE v.id = ? LIMIT 1`, [id]);
  return rows[0] ? mapVenueRecord(rows[0]) : null;
}
export const countVenues = async (orgId, conn) => (await exec(conn).query('SELECT COUNT(*) AS c FROM venues WHERE organization_id = ?', [orgId]))[0][0].c;
export const countActiveAdmins = async (orgId, conn) =>
  (await exec(conn).query("SELECT COUNT(*) AS c FROM users WHERE organization_id = ? AND status <> 'Disabled' AND role IN ('Owner','Admin')", [orgId]))[0][0].c;

// ------------------------------------------------------------------ plans & features

export const mapFeature = (r) => ({
  key: r.feature_key, name: r.name, description: r.description, category: r.category,
  globalEnabled: bool(r.global_enabled), allowClientOverride: bool(r.allow_client_override),
});
export async function listFeatures() {
  const [rows] = await pool.query('SELECT * FROM feature_flags ORDER BY category, name');
  return rows.map(mapFeature);
}
export async function updateFeature(key, patch) {
  const sets = [];
  const vals = [];
  if (patch.globalEnabled !== undefined) { sets.push('global_enabled = ?'); vals.push(patch.globalEnabled ? 1 : 0); }
  if (patch.allowClientOverride !== undefined) { sets.push('allow_client_override = ?'); vals.push(patch.allowClientOverride ? 1 : 0); }
  if (sets.length) await pool.query(`UPDATE feature_flags SET ${sets.join(', ')} WHERE feature_key = ?`, [...vals, key]);
}
export const featureKeys = async () => (await pool.query('SELECT feature_key FROM feature_flags'))[0].map((r) => r.feature_key);

export const mapPlan = (r) => ({
  id: r.id, internalId: r.internal_id, name: r.name, description: r.description, highlightBadge: r.highlight_badge,
  monthlyPriceINR: num(r.monthly_price_inr), annualPriceINR: num(r.annual_price_inr), trialDays: r.trial_days,
  maxVenues: r.max_venues, maxAdmins: r.max_admins, status: r.status, includedFeatures: json(r.features, []) ?? [],
});
const PLAN_SELECT = `SELECT p.*, (SELECT JSON_ARRAYAGG(pf.feature_key) FROM plan_features pf WHERE pf.plan_id = p.id) AS features FROM plans p`;
export async function listPlans() {
  const [rows] = await pool.query(`${PLAN_SELECT} ORDER BY p.monthly_price_inr ASC, p.created_at ASC`);
  return rows.map(mapPlan);
}
export async function findPlan(id, conn) {
  const [rows] = await exec(conn).query(`${PLAN_SELECT} WHERE p.id = ? LIMIT 1`, [id]);
  return rows[0] ? mapPlan(rows[0]) : null;
}
export async function insertPlan(conn, p) {
  await conn.query(
    `INSERT INTO plans (id, internal_id, name, description, highlight_badge, monthly_price_inr, annual_price_inr, trial_days, max_venues, max_admins, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.id, p.internalId, p.name, p.description ?? '', p.highlightBadge ?? '', p.monthlyPriceINR, p.annualPriceINR, p.trialDays, p.maxVenues, p.maxAdmins, p.status]);
  await setPlanFeatures(conn, p.id, p.includedFeatures ?? []);
}
export async function updatePlan(conn, id, p) {
  await conn.query(
    `UPDATE plans SET name=?, description=?, highlight_badge=?, monthly_price_inr=?, annual_price_inr=?, trial_days=?, max_venues=?, max_admins=?, status=? WHERE id = ?`,
    [p.name, p.description, p.highlightBadge, p.monthlyPriceINR, p.annualPriceINR, p.trialDays, p.maxVenues, p.maxAdmins, p.status, id]);
}
export async function setPlanFeatures(conn, planId, keys) {
  await conn.query('DELETE FROM plan_features WHERE plan_id = ?', [planId]);
  if (keys.length) await conn.query('INSERT INTO plan_features (plan_id, feature_key) VALUES ?', [keys.map((k) => [planId, k])]);
}
export const internalIdExists = async (internalId, conn) => (await exec(conn).query('SELECT 1 FROM plans WHERE internal_id = ? LIMIT 1', [internalId]))[0].length > 0;

// ------------------------------------------------------------------ subscriptions

export const mapSubscription = (r, events = []) => ({
  id: r.id, clientId: r.organization_id, planId: r.plan_id, planNameSnapshot: r.plan_name_snapshot,
  termsSnapshot: json(r.terms_snapshot, { maxVenues: 0, maxAdmins: 0, includedFeatures: [] }),
  billingCycle: r.billing_cycle, status: r.status, startDate: day(r.start_date), trialEndsAt: day(r.trial_ends_at),
  nextBillingDate: day(r.next_billing_date), discountPercent: num(r.discount_percent), customPriceINR: num(r.custom_price_inr),
  effectiveMonthlyINR: num(r.effective_monthly_inr), effectiveAnnualINR: num(r.effective_annual_inr),
  timeline: events.map((e) => ({ id: String(e.id), date: iso(e.created_at), event: e.event, detail: e.detail })),
});
async function withEvents(rows, conn) {
  if (!rows.length) return [];
  const [events] = await exec(conn).query('SELECT * FROM subscription_events WHERE subscription_id IN (?) ORDER BY id ASC', [rows.map((r) => r.id)]);
  const by = new Map();
  for (const e of events) (by.get(e.subscription_id) ?? by.set(e.subscription_id, []).get(e.subscription_id)).push(e);
  return rows.map((r) => mapSubscription(r, by.get(r.id) ?? []));
}
export async function listSubscriptions() {
  const [rows] = await pool.query('SELECT * FROM subscriptions ORDER BY created_at DESC');
  return withEvents(rows);
}
export async function findSubscription(id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM subscriptions WHERE id = ? LIMIT 1', [id]);
  return rows[0] ? (await withEvents(rows, conn))[0] : null;
}
export async function insertSubscription(conn, s) {
  await conn.query(
    `INSERT INTO subscriptions (id, organization_id, plan_id, plan_name_snapshot, terms_snapshot, billing_cycle, status, start_date, trial_ends_at,
       next_billing_date, discount_percent, custom_price_inr, effective_monthly_inr, effective_annual_inr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [s.id, s.organizationId, s.planId, s.planNameSnapshot, toJson(s.termsSnapshot), s.billingCycle, s.status, s.startDate, s.trialEndsAt ?? null,
      s.nextBillingDate, s.discountPercent, s.customPriceINR ?? null, s.effectiveMonthlyINR, s.effectiveAnnualINR]);
}
export async function updateSubscription(conn, id, s) {
  await conn.query(
    `UPDATE subscriptions SET plan_id=?, plan_name_snapshot=?, terms_snapshot=?, billing_cycle=?, status=?, trial_ends_at=?, next_billing_date=?,
       discount_percent=?, custom_price_inr=?, effective_monthly_inr=?, effective_annual_inr=? WHERE id = ?`,
    [s.planId, s.planNameSnapshot, toJson(s.termsSnapshot), s.billingCycle, s.status, s.trialEndsAt ?? null, s.nextBillingDate,
      s.discountPercent, s.customPriceINR ?? null, s.effectiveMonthlyINR, s.effectiveAnnualINR, id]);
}
export const addSubscriptionEvent = (conn, id, event, detail = '') =>
  exec(conn).query('INSERT INTO subscription_events (subscription_id, event, detail) VALUES (?, ?, ?)', [id, event, detail]);
export const subscriptionForClient = async (orgId, conn) => {
  const [rows] = await exec(conn).query('SELECT * FROM subscriptions WHERE organization_id = ? LIMIT 1', [orgId]);
  return rows[0] ? (await withEvents(rows, conn))[0] : null;
};

// ------------------------------------------------------------------ invoices & transactions

export const mapInvoice = (r, items = []) => ({
  id: r.id, invoiceNumber: r.invoice_number, clientId: r.organization_id, subscriptionId: r.subscription_id,
  issueDate: day(r.issue_date), dueDate: day(r.due_date), billingPeriod: r.billing_period,
  lineItems: items.map((i) => ({ description: i.description, quantity: i.quantity, unitPriceINR: num(i.unit_price_inr), totalINR: num(i.total_inr) })),
  subtotalINR: num(r.subtotal_inr), gstRate: num(r.gst_rate), gstINR: num(r.gst_inr), totalINR: num(r.total_inr), status: r.status,
});
async function invoicesWithItems(rows, conn) {
  if (!rows.length) return [];
  const [items] = await exec(conn).query('SELECT * FROM saas_invoice_items WHERE invoice_id IN (?) ORDER BY id ASC', [rows.map((r) => r.id)]);
  const by = new Map();
  for (const i of items) (by.get(i.invoice_id) ?? by.set(i.invoice_id, []).get(i.invoice_id)).push(i);
  return rows.map((r) => mapInvoice(r, by.get(r.id) ?? []));
}
export async function listInvoices() {
  const [rows] = await pool.query('SELECT * FROM saas_invoices ORDER BY issue_date DESC, created_at DESC');
  return invoicesWithItems(rows);
}
export async function findInvoice(id, conn, { forUpdate = false } = {}) {
  const [rows] = await exec(conn).query(`SELECT * FROM saas_invoices WHERE id = ? LIMIT 1 ${forUpdate ? 'FOR UPDATE' : ''}`, [id]);
  return rows[0] ? (await invoicesWithItems(rows, conn))[0] : null;
}
export async function insertInvoice(conn, inv) {
  await conn.query(
    `INSERT INTO saas_invoices (id, organization_id, subscription_id, invoice_number, issue_date, due_date, billing_period, subtotal_inr,
       gst_rate, gst_inr, total_inr, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [inv.id, inv.organizationId, inv.subscriptionId ?? null, inv.invoiceNumber, inv.issueDate, inv.dueDate, inv.billingPeriod ?? '', inv.subtotalINR,
      inv.gstRate, inv.gstINR, inv.totalINR, inv.status]);
  await conn.query('INSERT INTO saas_invoice_items (invoice_id, description, quantity, unit_price_inr, total_inr) VALUES ?',
    [inv.lineItems.map((i) => [inv.id, i.description, i.quantity, i.unitPriceINR, i.totalINR])]);
}
export const setInvoiceStatus = (conn, id, status) => exec(conn).query('UPDATE saas_invoices SET status = ? WHERE id = ?', [status, id]);
export async function insertTransaction(conn, t) {
  await exec(conn).query(
    'INSERT INTO saas_transactions (id, invoice_id, organization_id, amount_inr, payment_method, status) VALUES (?, ?, ?, ?, ?, ?)',
    [t.id, t.invoiceId, t.organizationId, t.amountINR, t.paymentMethod, t.status]);
}
export async function listTransactions() {
  const [rows] = await pool.query(
    `SELECT t.*, i.invoice_number FROM saas_transactions t JOIN saas_invoices i ON i.id = t.invoice_id ORDER BY t.created_at DESC LIMIT 1000`);
  return rows.map((r) => ({
    id: r.id, invoiceId: r.invoice_id, invoiceNumber: r.invoice_number, clientId: r.organization_id, amountINR: num(r.amount_inr),
    paymentMethod: r.payment_method, status: r.status, createdAt: iso(r.created_at),
  }));
}

// ------------------------------------------------------------------ audit, notifications, tickets, integrations, drafts

export async function insertAudit(e, conn) {
  await exec(conn).query(
    `INSERT INTO platform_audit_logs (actor_id, actor_name, actor_role, category, event, details, organization_id, client_name, entity_type, entity_id, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [e.actorId ?? null, e.actorName, e.actorRole, e.category, e.event, (e.details ?? '').slice(0, 500), e.organizationId ?? null,
      e.clientName ?? null, e.entityType ?? '', e.entityId ?? '', e.ip ?? '']);
}
export async function listAudit(limit = 500) {
  const [rows] = await pool.query('SELECT * FROM platform_audit_logs ORDER BY id DESC LIMIT ?', [limit]);
  return rows.map((r) => ({
    id: String(r.id), timestamp: iso(r.created_at), actorName: r.actor_name, actorRole: r.actor_role, category: r.category, event: r.event,
    details: r.details, clientId: r.organization_id, clientName: r.client_name, entityType: r.entity_type, entityId: r.entity_id, ipAddress: r.ip_address,
  }));
}

export const insertNotification = (n, conn) =>
  exec(conn).query('INSERT INTO platform_notifications (id, type, title, message) VALUES (?, ?, ?, ?)', [n.id, n.type, n.title, n.message ?? '']);
export async function listNotifications(limit = 100) {
  const [rows] = await pool.query('SELECT * FROM platform_notifications ORDER BY created_at DESC LIMIT ?', [limit]);
  return rows.map((r) => ({ id: r.id, type: r.type, title: r.title, message: r.message, read: bool(r.is_read), createdAt: iso(r.created_at) }));
}
export const markNotification = (id) => pool.query('UPDATE platform_notifications SET is_read = 1 WHERE id = ?', [id]);
export const markAllNotifications = () => pool.query('UPDATE platform_notifications SET is_read = 1 WHERE is_read = 0');

export async function listTickets() {
  const [tickets] = await pool.query('SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT 500');
  if (!tickets.length) return [];
  const [msgs] = await pool.query('SELECT * FROM ticket_messages WHERE ticket_id IN (?) ORDER BY created_at ASC', [tickets.map((t) => t.id)]);
  const by = new Map();
  for (const m of msgs) (by.get(m.ticket_id) ?? by.set(m.ticket_id, []).get(m.ticket_id)).push(m);
  return tickets.map((t) => mapTicket(t, by.get(t.id) ?? []));
}
const mapTicket = (t, msgs) => ({
  id: t.id, clientId: t.organization_id, subject: t.subject, category: t.category, priority: t.priority, status: t.status,
  assignedAgentId: t.assigned_agent_id, createdAt: iso(t.created_at),
  messages: msgs.map((m) => ({ id: m.id, senderName: m.sender_name, senderType: m.sender_type, body: m.body, timestamp: iso(m.created_at) })),
});
export async function findTicket(id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [id]);
  if (!rows[0]) return null;
  const [msgs] = await exec(conn).query('SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC', [id]);
  return mapTicket(rows[0], msgs);
}
export async function insertTicket(conn, t) {
  await conn.query('INSERT INTO support_tickets (id, organization_id, subject, category, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
    [t.id, t.organizationId, t.subject, t.category, t.priority, t.status ?? 'Open']);
}
export const insertTicketMessage = (conn, m) =>
  exec(conn).query('INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, body) VALUES (?, ?, ?, ?, ?)', [m.id, m.ticketId, m.senderName, m.senderType, m.body]);
export async function updateTicket(conn, id, patch) {
  const cols = { status: 'status', priority: 'priority', assignedAgentId: 'assigned_agent_id' };
  const sets = [];
  const vals = [];
  for (const [k, c] of Object.entries(cols)) if (patch[k] !== undefined) { sets.push(`${c} = ?`); vals.push(patch[k]); }
  if (sets.length) await exec(conn).query(`UPDATE support_tickets SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
}

export async function listIntegrations() {
  const [rows] = await pool.query('SELECT * FROM platform_integrations ORDER BY category, name');
  return rows.map((r) => ({
    id: r.id, name: r.name, category: r.category, description: r.description, environment: r.environment, status: r.status,
    lastSyncedAt: iso(r.last_synced_at), webhookEndpoint: r.webhook_endpoint,
  }));
}
export const setIntegrationStatus = (id, status) =>
  pool.query('UPDATE platform_integrations SET status = ?, last_synced_at = IF(? = \'Connected\', UTC_TIMESTAMP(3), last_synced_at) WHERE id = ?', [status, status, id]);
export const findIntegration = async (id) => (await pool.query('SELECT * FROM platform_integrations WHERE id = ?', [id]))[0][0] ?? null;

export async function listDrafts() {
  const [rows] = await pool.query('SELECT * FROM onboarding_drafts ORDER BY saved_at DESC LIMIT 50');
  return rows.map((r) => ({ ...json(r.data, {}), id: r.id, step: r.step, savedAt: iso(r.saved_at) }));
}
export async function saveDraft(id, step, data, userId) {
  await pool.query(
    `INSERT INTO onboarding_drafts (id, created_by, step, data) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE step = VALUES(step), data = VALUES(data), saved_at = UTC_TIMESTAMP(3)`,
    [id, userId, step, toJson(data)]);
}
export const deleteDraft = (id, conn) => exec(conn).query('DELETE FROM onboarding_drafts WHERE id = ?', [id]);
