// Platform (super-admin) API tests against the dedicated `hospitalia_test` database.
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'hospitalia_test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.LOG_LEVEL = 'silent';

import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

const { createApp } = await import('../src/app.js');
const { pool, closePool } = await import('../src/config/database.js');
const { runMigrations } = await import('../src/database/migrator.js');
const { hashPassword } = await import('../src/services/auth.service.js');
const { newId } = await import('../src/utils/security.js');
const { DEFAULT_ROLE_PERMISSIONS } = await import('../src/constants/platformPermissions.js');

const TABLES = [
  'ticket_messages', 'support_tickets', 'platform_notifications', 'saas_transactions', 'saas_invoice_items', 'saas_invoices',
  'subscription_events', 'subscriptions', 'plan_features', 'plans', 'feature_flags', 'platform_refresh_tokens',
  'platform_role_permissions', 'platform_users', 'platform_audit_logs', 'platform_settings', 'platform_integrations',
  'onboarding_drafts', 'platform_counters', 'audit_logs', 'staff_calls', 'bill_items', 'order_items', 'orders', 'bills', 'feedback',
  'loyalty_transactions', 'guest_members', 'venue_events', 'plaques', 'menu_items', 'menu_categories', 'venue_integrations',
  'venue_loyalty_programs', 'user_venues', 'refresh_tokens', 'users', 'venues', 'organizations',
];
const PASSWORD = 'Testpass123';
let server;
let base;
const ctx = {};

async function call(prefix, method, path, { token, body, cookie, raw } = {}) {
  const res = await fetch(`${base}/api/v1${prefix}${path}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return res;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
}
const P = (m, p, o) => call('/platform', m, p, o);
const T = (m, p, o) => call('', m, p, o);
const cookieOf = (res, name) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(';')[0];
const tokenFrom = (from) => new URL(from).searchParams.get('token');

async function platformUser(name, email, role) {
  await pool.query("INSERT INTO platform_users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, 'Active')", [newId(), name, email, await hashPassword(PASSWORD), role]);
  const res = await P('POST', '/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return { token: res.body.data.accessToken, cookie: cookieOf(res, 'hospitalia_pt'), user: res.body.data.user };
}

before(async () => {
  await runMigrations({ log: () => {} });
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABLES) await pool.query(`TRUNCATE TABLE ${t}`);
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');

  for (const [k, n] of [['digital_menu', 'Digital menu'], ['loyalty', 'Loyalty'], ['analytics', 'Analytics'], ['table_billing', 'Table billing']]) {
    await pool.query('INSERT INTO feature_flags (feature_key, name) VALUES (?, ?)', [k, n]);
  }
  for (const [role, perms] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    for (const p of perms) await pool.query('INSERT INTO platform_role_permissions (role, permission) VALUES (?, ?)', [role, p]);
  }
  await pool.query('INSERT INTO platform_settings (id, settings) VALUES (1, ?)', [JSON.stringify({ defaultGstRate: 18, applyGstAutomatically: true, invoicePrefix: 'HSP', paymentTermsDays: 14 })]);

  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;

  ctx.owner = await platformUser('Owner', 'owner@platform.test', 'Super Owner');
  ctx.finance = await platformUser('Finance', 'finance@platform.test', 'Finance Admin');
  ctx.support = await platformUser('Support', 'support@platform.test', 'Support Admin');
});

after(async () => {
  await new Promise((r) => server.close(r));
  await closePool();
});

describe('platform authentication', () => {
  it('rejects bad credentials and returns a scoped refresh cookie', async () => {
    assert.equal((await P('POST', '/auth/login', { body: { email: 'owner@platform.test', password: 'WrongPass123' } })).status, 401);
    assert.equal((await P('GET', '/bootstrap')).status, 401);
    const res = await P('POST', '/auth/login', { body: { email: 'owner@platform.test', password: PASSWORD } });
    const setCookie = res.headers.getSetCookie().find((c) => c.startsWith('hospitalia_pt='));
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /Path=\/api\/v1\/platform\/auth/);
    assert.equal(res.body.data.refreshToken, undefined);
    assert.equal(res.body.data.user.passwordHash, undefined);
  });

  it('rotates refresh tokens and kills the session family on reuse', async () => {
    const { cookie } = ctx.owner;
    const first = await P('POST', '/auth/refresh', { cookie });
    assert.equal(first.status, 200);
    const next = cookieOf(first, 'hospitalia_pt');
    assert.equal((await P('POST', '/auth/refresh', { cookie })).status, 401); // old token replayed
    assert.equal((await P('POST', '/auth/refresh', { cookie: next })).status, 401); // family revoked
    ctx.owner = await platformUser('Owner2', 'owner2@platform.test', 'Super Owner');
  });

  it('keeps venue-staff tokens and platform tokens apart', async () => {
    await pool.query("INSERT INTO organizations (id, name, slug) VALUES ('org-x', 'X', 'x')");
    const uid = newId();
    await pool.query("INSERT INTO users (id, organization_id, name, email, password_hash, role, status) VALUES (?, 'org-x', 'Venue Owner', 'vo@x.test', ?, 'Owner', 'Active')", [uid, await hashPassword(PASSWORD)]);
    const venueLogin = await T('POST', '/auth/login', { body: { email: 'vo@x.test', password: PASSWORD } });
    assert.equal(venueLogin.status, 200);
    assert.equal((await P('GET', '/bootstrap', { token: venueLogin.body.data.accessToken })).status, 401); // venue token on console
    assert.equal((await T('GET', '/venues', { token: ctx.owner.token })).status, 401); // platform token on venue API
    assert.equal((await P('POST', '/auth/login', { body: { email: 'vo@x.test', password: PASSWORD } })).status, 401); // different identity store
  });

  it('role permissions are enforced and can be changed live', async () => {
    assert.equal((await P('POST', '/invoices', { token: ctx.support.token, body: { clientId: 'x', description: 'x', subtotalINR: 10 } })).status, 403);
    assert.equal((await P('POST', '/users', { token: ctx.finance.token, body: { name: 'N', email: 'n@platform.test', role: 'Support Admin' } })).status, 403);
    const boot = await P('GET', '/bootstrap', { token: ctx.support.token });
    assert.deepEqual(boot.body.data.invoices, []); // no billing:view
    assert.deepEqual(boot.body.data.auditLogs, []);
    const owner = await P('GET', '/bootstrap', { token: ctx.owner.token });
    assert.ok(owner.body.data.rolePermissions.find((r) => r.role === 'Super Owner').isImmutableOwner);
  });
});

describe('plans, onboarding and the client lifecycle', () => {
  it('creates plans with entitlements and rejects bad input', async () => {
    const t = ctx.owner.token;
    const bad = await P('POST', '/plans', { token: t, body: { name: 'Bad', monthlyPriceINR: -1, annualPriceINR: 1, maxVenues: 1, maxAdmins: 1 } });
    assert.equal(bad.status, 422);
    const unknown = await P('POST', '/plans', { token: t, body: { name: 'X', monthlyPriceINR: 100, annualPriceINR: 1000, maxVenues: 1, maxAdmins: 1, includedFeatures: ['not_a_feature'] } });
    assert.equal(unknown.status, 422);
    const small = await P('POST', '/plans', { token: t, body: { name: 'Small', monthlyPriceINR: 1000, annualPriceINR: 10000, maxVenues: 1, maxAdmins: 2, includedFeatures: ['digital_menu'], status: 'Active' } });
    assert.equal(small.status, 201, JSON.stringify(small.body));
    ctx.small = small.body.data;
    const big = await P('POST', '/plans', { token: t, body: { name: 'Big', monthlyPriceINR: 5000, annualPriceINR: 50000, trialDays: 14, maxVenues: 5, maxAdmins: 10, includedFeatures: ['digital_menu', 'loyalty'], status: 'Active' } });
    ctx.big = big.body.data;
    const toggled = await P('PUT', `/plans/${ctx.small.id}/features/analytics`, { token: t, body: { included: true } });
    assert.ok(toggled.body.data.includedFeatures.includes('analytics'));
    const copy = await P('POST', `/plans/${ctx.small.id}/duplicate`, { token: t });
    assert.equal(copy.body.data.name, 'Small (Copy)');
    assert.equal(copy.body.data.status, 'Draft');
  });

  const onboardingBody = (over = {}) => ({
    sendInvitation: true,
    business: { businessName: 'Spice Route Foods', businessType: 'Restaurant', businessEmail: 'hello@spice.test', businessPhone: '+91 20 5550 0000', billingContact: 'Accounts', companyRegNumber: '', website: '', city: 'Pune', region: 'Maharashtra' },
    admin: { fullName: 'Asha Patil', email: 'asha@spice.test', phone: '+91 98765 43210', designation: 'Owner', authMode: 'invite' },
    venues: [{ name: 'Spice Route Baner', city: 'Pune', postcode: '411045', address: 'Baner Road' }],
    subscription: { planId: ctx.small?.id, billingCycle: 'Monthly', trialDays: 0, discountPercent: 0 },
    features: {},
    ...over,
  });

  it('onboards a client end to end: client, admin invite, venue, subscription and first invoice', async () => {
    const res = await P('POST', '/onboarding', { token: ctx.owner.token, body: onboardingBody() });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const r = res.body.data;
    ctx.client = r.client;
    assert.equal(r.client.businessName, 'Spice Route Foods');
    assert.equal(r.admin.status, 'Pending Invite');
    assert.equal(r.venues.length, 1);
    assert.equal(r.subscription.status, 'Active');
    assert.equal(r.subscription.effectiveMonthlyINR, 1000);
    assert.ok(r.inviteUrl.includes('accept-invite?token='));

    // the administrator can really log in to the venue dashboard after accepting the invite
    const accept = await T('POST', '/auth/accept-invite', { body: { token: tokenFrom(r.inviteUrl), password: 'Brandnew123' } });
    assert.equal(accept.status, 201, JSON.stringify(accept.body));
    ctx.clientToken = accept.body.data.accessToken;
    const venues = await T('GET', '/venues', { token: ctx.clientToken });
    assert.equal(venues.body.data.length, 1);
    assert.equal(venues.body.data[0].currency, '₹');

    // first invoice: 1000 + 18% GST
    const boot = (await P('GET', '/bootstrap', { token: ctx.owner.token })).body.data;
    const inv = boot.invoices.find((i) => i.clientId === r.client.id);
    assert.deepEqual({ sub: inv.subtotalINR, gst: inv.gstINR, total: inv.totalINR, status: inv.status }, { sub: 1000, gst: 180, total: 1180, status: 'Pending' });
    ctx.invoice = inv;
    assert.ok(boot.venues.find((v) => v.clientId === r.client.id));
  });

  it('rejects onboarding that breaks plan limits or reuses an email', async () => {
    const dup = await P('POST', '/onboarding', { token: ctx.owner.token, body: onboardingBody({ business: { ...onboardingBody().business, businessName: 'Other' } }) });
    assert.equal(dup.status, 409);
    const twoVenues = onboardingBody({
      admin: { ...onboardingBody().admin, email: 'someone@spice.test' },
      venues: [{ name: 'A', city: 'Pune' }, { name: 'B', city: 'Pune' }],
    });
    const tooMany = await P('POST', '/onboarding', { token: ctx.owner.token, body: twoVenues });
    assert.equal(tooMany.status, 422);
    assert.equal(tooMany.body.errorCode, 'VENUE_LIMIT_REACHED');
    assert.equal((await P('POST', '/onboarding', { token: ctx.support.token, body: onboardingBody() })).status, 403); // support cannot onboard
  });

  it('enforces the plan venue limit when adding venues', async () => {
    const res = await P('POST', `/clients/${ctx.client.id}/venues`, { token: ctx.owner.token, body: { name: 'Second', city: 'Pune' } });
    assert.equal(res.status, 409);
    assert.equal(res.body.errorCode, 'VENUE_LIMIT_REACHED');
  });

  it('suspending a client blocks its staff immediately and takes its venues offline for guests', async () => {
    const venue = (await T('GET', '/venues', { token: ctx.clientToken })).body.data[0];
    await T('PATCH', `/venues/${venue.id}`, { token: ctx.clientToken, body: { status: 'Active' } });
    const sus = await P('POST', `/clients/${ctx.client.id}/suspend`, { token: ctx.owner.token, body: { reason: 'Unpaid invoices' } });
    assert.equal(sus.body.data.status, 'Suspended');
    const existing = await T('GET', '/venues', { token: ctx.clientToken });
    assert.equal(existing.status, 403);
    assert.equal(existing.body.errorCode, 'ORGANIZATION_SUSPENDED');
    const login = await T('POST', '/auth/login', { body: { email: 'asha@spice.test', password: 'Brandnew123' } });
    assert.equal(login.status, 403);
    const guest = await T('POST', `/public/venues/${venue.slug}/staff-calls`, { body: { tableNumber: '1', reason: 'water' } });
    assert.equal(guest.status, 503);

    const back = await P('POST', `/clients/${ctx.client.id}/reactivate`, { token: ctx.owner.token });
    assert.equal(back.body.data.status, 'Active');
    assert.equal((await T('POST', '/auth/login', { body: { email: 'asha@spice.test', password: 'Brandnew123' } })).status, 200);
  });

  it('only a Super Owner may delete a client, and only with the exact name', async () => {
    assert.equal((await P('DELETE', `/clients/${ctx.client.id}?confirm=Spice%20Route%20Foods`, { token: ctx.finance.token })).status, 403);
    const wrong = await P('DELETE', `/clients/${ctx.client.id}?confirm=spice`, { token: ctx.owner.token });
    assert.equal(wrong.status, 422);
  });
});

describe('subscriptions and invoicing (INR + GST)', () => {
  it('changes plan, applies a discount and extends a trial with correct pricing', async () => {
    const sub = (await P('GET', '/bootstrap', { token: ctx.owner.token })).body.data.subscriptions.find((s) => s.clientId === ctx.client.id);
    const up = await P('POST', `/subscriptions/${sub.id}/change-plan`, { token: ctx.finance.token, body: { planId: ctx.big.id, billingCycle: 'Annual', discountPercent: 10 } });
    assert.equal(up.status, 200, JSON.stringify(up.body));
    assert.equal(up.body.data.planNameSnapshot, 'Big');
    assert.equal(up.body.data.effectiveAnnualINR, 45000); // 50,000 less 10%
    assert.equal(up.body.data.effectiveMonthlyINR, 3750);
    assert.ok(up.body.data.timeline.some((e) => e.event === 'Plan changed'));

    const disc = await P('POST', `/subscriptions/${sub.id}/discount`, { token: ctx.finance.token, body: { discountPercent: 20 } });
    assert.equal(disc.body.data.effectiveAnnualINR, 40000);
    assert.equal((await P('POST', `/subscriptions/${sub.id}/discount`, { token: ctx.finance.token, body: { discountPercent: 120 } })).status, 422);

    const trial = await P('POST', `/subscriptions/${sub.id}/extend-trial`, { token: ctx.finance.token, body: { days: 7 } });
    assert.equal(trial.body.data.status, 'Trialing');
    const cannotDowngrade = await P('POST', `/subscriptions/${sub.id}/change-plan`, { token: ctx.finance.token, body: { planId: ctx.small.id, billingCycle: 'Monthly' } });
    assert.equal(cannotDowngrade.status, 200); // 1 venue fits the Small plan
  });

  it('creates GST invoices, records payment, and bounds refunds', async () => {
    const t = ctx.finance.token;
    const inv = await P('POST', '/invoices', { token: t, body: { clientId: ctx.client.id, description: 'Custom onboarding work', subtotalINR: 2000 } });
    assert.equal(inv.status, 201, JSON.stringify(inv.body));
    assert.deepEqual({ gst: inv.body.data.gstINR, total: inv.body.data.totalINR, rate: inv.body.data.gstRate }, { gst: 360, total: 2360, rate: 0.18 });
    assert.match(inv.body.data.invoiceNumber, /^HSP-\d{4}-\d{5}$/);

    assert.equal((await P('POST', `/invoices/${inv.body.data.id}/refund`, { token: t, body: { amountINR: 100 } })).status, 409); // not paid yet
    const paid = await P('POST', `/invoices/${inv.body.data.id}/pay`, { token: t, body: { paymentMethod: 'UPI' } });
    assert.equal(paid.body.data.status, 'Paid');
    assert.equal((await P('POST', `/invoices/${inv.body.data.id}/pay`, { token: t, body: {} })).status, 409); // double payment

    const partial = await P('POST', `/invoices/${inv.body.data.id}/refund`, { token: t, body: { amountINR: 1000, reason: 'Goodwill' } });
    assert.equal(partial.body.data.status, 'Partially Refunded');
    assert.equal((await P('POST', `/invoices/${inv.body.data.id}/refund`, { token: t, body: { amountINR: 1400 } })).status, 422); // only 1360 left
    const rest = await P('POST', `/invoices/${inv.body.data.id}/refund`, { token: t, body: { amountINR: 1360 } });
    assert.equal(rest.body.data.status, 'Refunded');

    const boot = (await P('GET', '/bootstrap', { token: t })).body.data;
    assert.equal(boot.transactions.filter((x) => x.invoiceId === inv.body.data.id).length, 3);
    assert.ok(boot.auditLogs.some((a) => a.event === 'Refund recorded'));
  });
});

describe('support, team and role management', () => {
  it('handles tickets', async () => {
    const [org] = (await pool.query('SELECT id FROM organizations WHERE slug <> ? LIMIT 1', ['x']))[0];
    const tid = newId();
    await pool.query("INSERT INTO support_tickets (id, organization_id, subject) VALUES (?, ?, 'Help')", [tid, org.id]);
    await pool.query("INSERT INTO ticket_messages (id, ticket_id, sender_name, sender_type, body) VALUES (?, ?, 'Client', 'Client', 'hi')", [newId(), tid]);
    const reply = await P('POST', `/tickets/${tid}/reply`, { token: ctx.support.token, body: { body: 'On it' } });
    assert.equal(reply.body.data.messages.length, 2);
    assert.equal(reply.body.data.status, 'In Progress');
    const patched = await P('PATCH', `/tickets/${tid}`, { token: ctx.support.token, body: { status: 'Resolved', priority: 'High' } });
    assert.equal(patched.body.data.status, 'Resolved');
    assert.equal((await P('PATCH', `/tickets/${tid}`, { token: ctx.support.token, body: { assignedAgentId: 'nobody' } })).status, 422);
  });

  it('protects the last Super Owner and prevents self-demotion', async () => {
    const users = (await P('GET', '/bootstrap', { token: ctx.owner.token })).body.data.superAdminUsers;
    const me = users.find((u) => u.email === 'owner2@platform.test');
    const other = users.find((u) => u.email === 'owner@platform.test');
    assert.equal((await P('PATCH', `/users/${me.id}`, { token: ctx.owner.token, body: { role: 'Support Admin' } })).status, 403); // self
    const demote = await P('PATCH', `/users/${other.id}`, { token: ctx.owner.token, body: { status: 'Deactivated' } });
    assert.equal(demote.status, 200); // another owner remains
    const last = await P('PATCH', `/users/${me.id}`, { token: ctx.owner.token, body: { status: 'Deactivated' } });
    assert.equal(last.status, 403);
  });

  it('invites staff with a one-time link; role changes apply instantly', async () => {
    const inv = await P('POST', '/users', { token: ctx.owner.token, body: { name: 'New Agent', email: 'agent@platform.test', role: 'Support Admin' } });
    assert.equal(inv.status, 201);
    assert.equal((await P('POST', '/auth/login', { body: { email: 'agent@platform.test', password: PASSWORD } })).status, 401); // not active yet
    const accepted = await P('POST', '/auth/accept-invite', { body: { token: tokenFrom(inv.body.data.inviteUrl), password: 'Agentpass123' } });
    assert.equal(accepted.status, 201);

    // Finance can view billing; revoke it and the very next request is refused
    assert.equal((await P('POST', '/invoices', { token: ctx.finance.token, body: { clientId: ctx.client.id, description: 'x', subtotalINR: 1 } })).status, 201);
    const revoke = await P('PUT', '/roles/Finance%20Admin/permissions/billing:manage', { token: ctx.owner.token, body: { granted: false } });
    assert.equal(revoke.status, 200);
    assert.equal((await P('POST', '/invoices', { token: ctx.finance.token, body: { clientId: ctx.client.id, description: 'x', subtotalINR: 1 } })).status, 403);
    assert.equal((await P('PUT', '/roles/Super%20Owner/permissions/billing:manage', { token: ctx.owner.token, body: { granted: false } })).status, 409);
  });

  it('validates platform settings', async () => {
    assert.equal((await P('PATCH', '/settings', { token: ctx.owner.token, body: { gstin: 'bogus' } })).status, 422);
    const ok = await P('PATCH', '/settings', { token: ctx.owner.token, body: { defaultGstRate: 12, gstin: '27ABCDE1234F1Z5' } });
    assert.equal(ok.body.data.defaultGstRate, 12);
    assert.equal((await P('PATCH', '/settings', { token: ctx.finance.token, body: { defaultGstRate: 5 } })).status, 403);
  });
});
