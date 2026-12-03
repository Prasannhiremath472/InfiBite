// Integration tests: boot the real Express app against the dedicated `hospitalia_test` MySQL database.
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

const TABLES = [
  'audit_logs', 'staff_calls', 'bill_items', 'order_items', 'orders', 'bills', 'feedback', 'loyalty_transactions', 'guest_members',
  'venue_events', 'plaques', 'menu_items', 'menu_categories', 'venue_integrations', 'venue_loyalty_programs',
  'user_venues', 'refresh_tokens', 'users', 'venues', 'organizations',
];

const PASSWORD = 'Testpass123';
let server;
let base;

async function api(method, path, { token, body, cookie, raw } = {}) {
  const res = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return res;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
}

const cookieOf = (res) => res.headers.getSetCookie().find((c) => c.startsWith('hospitalia_rt='))?.split(';')[0];

async function createUser(orgId, email, role, venueIds = []) {
  const id = newId();
  await pool.query(
    "INSERT INTO users (id, organization_id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?, 'Active')",
    [id, orgId, `${role} user`, email, await hashPassword(PASSWORD), role]
  );
  for (const v of venueIds) await pool.query('INSERT INTO user_venues (user_id, venue_id) VALUES (?, ?)', [id, v]);
  return id;
}

async function login(email) {
  const res = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return { token: res.body.data.accessToken, cookie: cookieOf(res), res };
}

const ctx = {};

before(async () => {
  await runMigrations({ log: () => {} });
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABLES) await pool.query(`TRUNCATE TABLE ${t}`);
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');

  ctx.orgA = newId();
  ctx.orgB = newId();
  await pool.query('INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?), (?, ?, ?)', [ctx.orgA, 'Org A', 'org-a', ctx.orgB, 'Org B', 'org-b']);
  ctx.ownerA = await createUser(ctx.orgA, 'owner-a@test.dev', 'Owner');
  await createUser(ctx.orgB, 'owner-b@test.dev', 'Owner');

  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;

  // Owner A creates two venues: one live, one draft
  const { token } = await login('owner-a@test.dev');
  ctx.ownerToken = token;
  const live = await api('POST', '/venues', {
    token,
    body: { name: 'Test Cafe', venueType: 'Café', city: 'Pune', status: 'Active', timezone: 'Asia/Kolkata',
      wifi: { ssid: 'TestWifi', password: 'secretpass', security: 'WPA2/WPA3', isEnabled: true },
      loyaltyProgram: { targetStamps: 3 } },
  });
  assert.equal(live.status, 201, JSON.stringify(live.body));
  ctx.venue = live.body.data;
  const draft = await api('POST', '/venues', { token, body: { name: 'Hidden Draft', venueType: 'Café', city: 'Pune' } });
  ctx.draft = draft.body.data;

  // Manager assigned only to the live venue; staff assigned to the live venue; a second venue for scoping checks
  const other = await api('POST', '/venues', { token, body: { name: 'Other Place', venueType: 'Café', city: 'Pune', status: 'Active' } });
  ctx.other = other.body.data;
  await createUser(ctx.orgA, 'manager@test.dev', 'Manager', [ctx.venue.id]);
  await createUser(ctx.orgA, 'staff@test.dev', 'Staff', [ctx.venue.id]);
  ctx.managerToken = (await login('manager@test.dev')).token;
  ctx.staffToken = (await login('staff@test.dev')).token;
  ctx.ownerBToken = (await login('owner-b@test.dev')).token;
});

after(async () => {
  await new Promise((r) => server.close(r));
  await closePool();
});

describe('platform basics', () => {
  it('health and readiness', async () => {
    assert.equal((await fetch(`${base}/health`)).status, 200);
    assert.equal((await fetch(`${base}/ready`)).status, 200);
  });

  it('unknown routes return a JSON 404', async () => {
    const res = await api('GET', '/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.errorCode, 'ROUTE_NOT_FOUND');
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await fetch(`${base}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
    assert.equal(res.status, 400);
  });
});

describe('authentication', () => {
  it('rejects wrong password and unknown email identically', async () => {
    const a = await api('POST', '/auth/login', { body: { email: 'owner-a@test.dev', password: 'WrongPass123' } });
    const b = await api('POST', '/auth/login', { body: { email: 'ghost@test.dev', password: 'WrongPass123' } });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.body.errorCode, b.body.errorCode);
  });

  it('login returns access token, httpOnly refresh cookie, and never the password hash', async () => {
    const { res } = await login('owner-a@test.dev');
    assert.ok(res.body.data.accessToken);
    assert.equal(res.body.data.refreshToken, undefined);
    assert.ok(res.headers.getSetCookie().some((c) => /HttpOnly/i.test(c) && c.includes('Path=/api/v1/auth')));
    assert.ok(!JSON.stringify(res.body).includes('password'));
  });

  it('requires a token and rejects a garbage token', async () => {
    assert.equal((await api('GET', '/venues')).status, 401);
    assert.equal((await api('GET', '/venues', { token: 'abc.def.ghi' })).status, 401);
  });

  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const { cookie } = await login('owner-a@test.dev');
    const first = await api('POST', '/auth/refresh', { cookie });
    assert.equal(first.status, 200);
    const newCookie = cookieOf({ headers: first.headers });
    assert.ok(newCookie && newCookie !== cookie);

    const reuse = await api('POST', '/auth/refresh', { cookie }); // old token again => theft signal
    assert.equal(reuse.status, 401);
    const afterReuse = await api('POST', '/auth/refresh', { cookie: newCookie }); // family revoked
    assert.equal(afterReuse.status, 401);
  });

  it('validates password strength when accepting an invite', async () => {
    const res = await api('POST', '/auth/accept-invite', { body: { token: 'x'.repeat(30), password: 'weak' } });
    assert.equal(res.status, 422);
  });
});

describe('tenant isolation & RBAC', () => {
  it('org B cannot see or touch org A venues (404, not 403)', async () => {
    assert.equal((await api('GET', `/venues/${ctx.venue.id}`, { token: ctx.ownerBToken })).status, 404);
    assert.equal((await api('GET', `/venues/${ctx.venue.id}/menu-items`, { token: ctx.ownerBToken })).status, 404);
    assert.equal((await api('PATCH', `/venues/${ctx.venue.id}`, { token: ctx.ownerBToken, body: { name: 'Hacked' } })).status, 404);
    const list = await api('GET', '/venues', { token: ctx.ownerBToken });
    assert.deepEqual(list.body.data, []);
  });

  it('manager only sees assigned venues', async () => {
    const list = await api('GET', '/venues', { token: ctx.managerToken });
    assert.deepEqual(list.body.data.map((v) => v.id), [ctx.venue.id]);
    assert.equal((await api('GET', `/venues/${ctx.other.id}`, { token: ctx.managerToken })).status, 404);
  });

  it('role permissions are enforced server-side', async () => {
    const body = { name: 'Chai', venueType: 'x' };
    assert.equal((await api('POST', '/venues', { token: ctx.managerToken, body })).status, 403); // owner only
    assert.equal((await api('POST', `/venues/${ctx.venue.id}/categories`, { token: ctx.staffToken, body: { name: 'Tea', group: 'HOT' } })).status, 403);
    assert.equal((await api('GET', '/team', { token: ctx.managerToken })).status, 403);
    assert.equal((await api('GET', `/venues/${ctx.venue.id}/analytics/summary`, { token: ctx.staffToken })).status, 403);
  });

  it('rejects mass assignment of tenant/system fields', async () => {
    const res = await api('PATCH', `/venues/${ctx.venue.id}`, { token: ctx.ownerToken, body: { organizationId: ctx.orgB, slug: 'x' } });
    assert.equal(res.status, 422);
  });

  it('deleting a venue needs the slug as confirmation', async () => {
    assert.equal((await api('DELETE', `/venues/${ctx.draft.id}?confirm=wrong`, { token: ctx.ownerToken })).status, 422);
    assert.equal((await api('DELETE', `/venues/${ctx.draft.id}?confirm=${ctx.draft.slug}`, { token: ctx.ownerToken })).status, 204);
  });
});

describe('menu management', () => {
  it('creates categories/items, validates input, protects non-empty categories', async () => {
    const t = ctx.managerToken;
    const v = ctx.venue.id;
    const cat = await api('POST', `/venues/${v}/categories`, { token: t, body: { name: 'Breakfast', group: 'HOT' } });
    assert.equal(cat.status, 201);
    assert.equal(cat.body.data.slug, 'breakfast');
    ctx.cat = cat.body.data;

    const dupSlug = await api('POST', `/venues/${v}/categories`, { token: t, body: { name: 'Breakfast', group: 'HOT' } });
    assert.equal(dupSlug.body.data.slug, 'breakfast-2'); // auto-suffixed

    const bad = await api('POST', `/venues/${v}/menu-items`, { token: t, body: { categoryId: ctx.cat.id, name: 'Neg', price: -5 } });
    assert.equal(bad.status, 422);
    const extra = await api('POST', `/venues/${v}/menu-items`, { token: t, body: { categoryId: ctx.cat.id, name: 'X', price: 5, viewsCount: 999 } });
    assert.equal(extra.status, 422);
    const wrongCat = await api('POST', `/venues/${v}/menu-items`, { token: t, body: { categoryId: newId(), name: 'X', price: 5 } });
    assert.equal(wrongCat.status, 422);

    const pohe = await api('POST', `/venues/${v}/menu-items`, {
      token: t, body: { categoryId: ctx.cat.id, name: 'Pohe', nameMr: 'पोहे', price: 40, allergens: ['peanuts'], dietaryTags: ['vegetarian'] },
    });
    assert.equal(pohe.status, 201);
    assert.equal(pohe.body.data.price, 40);
    assert.equal(pohe.body.data.nameMr, 'पोहे');
    ctx.pohe = pohe.body.data;
    const tea = await api('POST', `/venues/${v}/menu-items`, { token: t, body: { categoryId: ctx.cat.id, name: 'Tea', price: 15.5 } });
    ctx.tea = tea.body.data;
    assert.equal(tea.body.data.price, 15.5);

    const del = await api('DELETE', `/venues/${v}/categories/${ctx.cat.id}`, { token: t });
    assert.equal(del.status, 409);
    assert.equal(del.body.errorCode, 'CATEGORY_HAS_ITEMS');
  });

  it('supports search, filter, pagination and duplicate', async () => {
    const t = ctx.managerToken;
    const v = ctx.venue.id;
    const search = await api('GET', `/venues/${v}/menu-items?search=poh`, { token: t });
    assert.equal(search.body.data.length, 1);
    const page = await api('GET', `/venues/${v}/menu-items?limit=1&page=2&sortBy=name&sortOrder=asc`, { token: t });
    assert.equal(page.body.pagination.total, 2);
    assert.equal(page.body.data.length, 1);
    const veg = await api('GET', `/venues/${v}/menu-items?dietary=vegetarian`, { token: t });
    assert.equal(veg.body.data.length, 1);
    const badSort = await api('GET', `/venues/${v}/menu-items?sortBy=price;DROP TABLE users`, { token: t });
    assert.equal(badSort.status, 422);

    const copy = await api('POST', `/venues/${v}/menu-items/${ctx.pohe.id}/duplicate`, { token: t });
    assert.equal(copy.status, 201);
    assert.equal(copy.body.data.name, 'Pohe (Copy)');
    assert.equal(copy.body.data.viewsCount, 0);
  });

  it('staff can toggle availability but not edit items', async () => {
    const v = ctx.venue.id;
    const res = await api('PUT', `/venues/${v}/menu-items/${ctx.tea.id}/availability`, { token: ctx.staffToken, body: { isAvailable: false } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.isAvailable, false);
    assert.equal((await api('PATCH', `/venues/${v}/menu-items/${ctx.tea.id}`, { token: ctx.staffToken, body: { price: 1 } })).status, 403);
  });
});

describe('guest (public) flow', () => {
  const guest = (path, opts) => api(opts?.method ?? 'GET', `/public/venues/${ctx.venue.slug}${path}`, opts);

  it('serves the menu and hides draft venues', async () => {
    const menu = await guest('/menu');
    assert.equal(menu.status, 200);
    assert.ok(menu.body.data.items.length >= 2);
    assert.equal(menu.body.data.venue.organizationId, undefined);
    assert.equal((await api('GET', `/public/venues/${ctx.draft.slug}/menu`)).status, 404);
  });

  it('only exposes the Wi-Fi password when Wi-Fi sharing is enabled', async () => {
    const on = await guest('');
    assert.equal(on.body.data.wifi.password, 'secretpass');
    await api('PATCH', `/venues/${ctx.venue.id}`, { token: ctx.ownerToken, body: { wifi: { isEnabled: false } } });
    const off = await guest('');
    assert.equal(off.body.data.wifi.password, '');
    await api('PATCH', `/venues/${ctx.venue.id}`, { token: ctx.ownerToken, body: { wifi: { isEnabled: true } } });
  });

  it('prices orders from the database and rejects client-supplied prices', async () => {
    const forged = await guest('/orders', { method: 'POST', body: { tableNumber: '4', items: [{ itemId: ctx.pohe.id, quantity: 1, price: 1 }] } });
    assert.equal(forged.status, 422);

    const unavailable = await guest('/orders', { method: 'POST', body: { tableNumber: '4', items: [{ itemId: ctx.tea.id, quantity: 1 }] } });
    assert.equal(unavailable.status, 422);
    assert.equal(unavailable.body.errorCode, 'ITEM_UNAVAILABLE');

    const placed = await guest('/orders', {
      method: 'POST',
      body: { tableNumber: '4', cookingNote: 'less spicy', items: [{ itemId: ctx.pohe.id, quantity: 2 }, { itemId: ctx.pohe.id, quantity: 1 }] },
    });
    assert.equal(placed.status, 201, JSON.stringify(placed.body));
    assert.equal(placed.body.data.totalAmount, 120); // 3 x 40, merged lines
    assert.match(placed.body.data.orderId, /^TC-\d+$/);
    assert.ok(placed.body.data.accessToken);
    ctx.order = placed.body.data;

    const second = await guest('/orders', { method: 'POST', body: { tableNumber: '5', items: [{ itemId: ctx.pohe.id, quantity: 1 }] } });
    assert.notEqual(second.body.data.orderId, ctx.order.orderId); // unique sequential numbers
  });

  it('guests can only read their own order with the secret token', async () => {
    const ok = await guest(`/orders/${ctx.order.orderId}?token=${ctx.order.accessToken}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.status, 'received');
    const wrong = await guest(`/orders/${ctx.order.orderId}?token=${'z'.repeat(32)}`);
    assert.equal(wrong.status, 404);
    assert.equal((await guest(`/orders/${ctx.order.orderId}`)).status, 422);
  });

  it('staff move orders through valid status transitions only', async () => {
    const list = await api('GET', `/venues/${ctx.venue.id}/orders?active=true`, { token: ctx.staffToken });
    assert.equal(list.body.pagination.total, 2);
    const id = list.body.data.find((o) => o.orderId === ctx.order.orderId).id;
    const skip = await api('PATCH', `/venues/${ctx.venue.id}/orders/${id}`, { token: ctx.staffToken, body: { status: 'ready' } });
    assert.equal(skip.status, 422);
    assert.equal(skip.body.errorCode, 'INVALID_STATUS_TRANSITION');
    const prep = await api('PATCH', `/venues/${ctx.venue.id}/orders/${id}`, { token: ctx.staffToken, body: { status: 'preparing' } });
    assert.equal(prep.body.data.status, 'preparing');
    const seen = await guest(`/orders/${ctx.order.orderId}?token=${ctx.order.accessToken}`);
    assert.equal(seen.body.data.status, 'preparing'); // guest sees live status
  });

  it('staff calls are recorded, throttled per table, and visible to staff', async () => {
    for (let i = 0; i < 3; i += 1) {
      assert.equal((await guest('/staff-calls', { method: 'POST', body: { tableNumber: '9', reason: 'water' } })).status, 201);
    }
    assert.equal((await guest('/staff-calls', { method: 'POST', body: { tableNumber: '9', reason: 'water' } })).status, 429);
    const calls = await api('GET', `/venues/${ctx.venue.id}/staff-calls?open=true`, { token: ctx.staffToken });
    assert.equal(calls.body.data.length, 3);
    const done = await api('PATCH', `/venues/${ctx.venue.id}/staff-calls/${calls.body.data[0].id}`, { token: ctx.staffToken, body: { status: 'resolved' } });
    assert.equal(done.body.data.status, 'resolved');
  });

  it('feedback is accepted anonymously and scheduled for delayed delivery', async () => {
    const res = await guest('/feedback', { method: 'POST', body: { message: 'Lovely food' } });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.delayHours >= 2 && res.body.data.delayHours <= 5);
    const inbox = await api('GET', `/venues/${ctx.venue.id}/feedback`, { token: ctx.staffToken });
    assert.equal(inbox.body.data[0].status, 'Scheduled');
    assert.equal((await guest('/feedback', { method: 'POST', body: { message: '' } })).status, 422);
  });
});

describe('order history filters', () => {
  const list = (qs) => api('GET', `/venues/${ctx.venue.id}/orders?${qs}`, { token: ctx.staffToken });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()); // YYYY-MM-DD

  it('searches by order number, table and dish name', async () => {
    const byNumber = await list(`search=${ctx.order.orderId}`);
    assert.equal(byNumber.body.data.length, 1);
    assert.equal(byNumber.body.data[0].orderId, ctx.order.orderId);
    assert.ok((await list('search=Pohe')).body.data.length >= 1); // dish name inside order_items
    assert.equal((await list('search=table-that-does-not-exist')).body.data.length, 0);
    // LIKE wildcards in user input are treated literally
    assert.equal((await list('search=%25')).body.data.length, 0);
  });

  it('filters completed orders and by venue-local date range', async () => {
    assert.equal((await list('done=true')).body.pagination.total, 0);
    const all = (await list('limit=50')).body.data;
    const first = all.find((o) => o.orderId === ctx.order.orderId);
    await api('PATCH', `/venues/${ctx.venue.id}/orders/${first.id}`, { token: ctx.staffToken, body: { status: 'ready' } });
    await api('PATCH', `/venues/${ctx.venue.id}/orders/${first.id}`, { token: ctx.staffToken, body: { status: 'served' } });
    const done = await list('done=true');
    assert.equal(done.body.pagination.total, 1);
    assert.equal(done.body.data[0].status, 'served');

    assert.ok((await list(`from=${today}&to=${today}`)).body.pagination.total >= 2); // placed today
    assert.equal((await list('from=2020-01-01&to=2020-01-02')).body.pagination.total, 0);
    assert.equal((await list(`from=${today}`)).status, 200); // open-ended range
    assert.equal((await list('from=2026-12-31&to=2026-01-01')).status, 422); // from after to
    assert.equal((await list('from=yesterday')).status, 422);
  });
});

describe('loyalty', () => {
  it('enrols a guest by mobile number with a free first stamp and blocks duplicates', async () => {
    const path = `/public/venues/${ctx.venue.slug}/members`;
    const res = await api('POST', path, { body: { name: 'Asha', phone: '98765 43210' } });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.currentStamps, 1);
    assert.equal(res.body.data.targetStamps, 3);
    assert.equal(res.body.data.phone, '9876543210');
    const dup = await api('POST', path, { body: { name: 'Asha', phone: '+91 9876543210' } });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.errorCode, 'PHONE_ALREADY_ENROLLED');
    ctx.member = res.body.data;
  });

  it('rejects a mobile number that is not a valid Indian number', async () => {
    const path = `/public/venues/${ctx.venue.slug}/members`;
    for (const phone of ['12345', '5876543210', 'abcdefghij', '']) {
      const res = await api('POST', path, { body: { name: 'Bad', phone } });
      assert.equal(res.status, 422, phone);
    }
    assert.equal((await api('POST', path, { body: { name: 'NoPhone', email: 'nophone@example.com' } })).status, 422);
  });

  it('keeps email optional but unique when given', async () => {
    const path = `/public/venues/${ctx.venue.slug}/members`;
    const first = await api('POST', path, { body: { name: 'Ravi', phone: '9123456780', email: 'Ravi@Example.com' } });
    assert.equal(first.status, 201);
    assert.equal(first.body.data.email, 'ravi@example.com');
    const dup = await api('POST', path, { body: { name: 'Ravi 2', phone: '9123456781', email: 'ravi@example.com' } });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.errorCode, 'EMAIL_ALREADY_ENROLLED');
    const blank = await api('POST', path, { body: { name: 'Blank', phone: '9123456782', email: '' } });
    assert.equal(blank.status, 201);
  });

  it('awards a reward and resets the card at the target', async () => {
    const stamp = () => api('POST', `/venues/${ctx.venue.id}/members/${ctx.member.id}/stamps`, { token: ctx.staffToken });
    const s2 = await stamp();
    assert.equal(s2.body.data.member.currentStamps, 2);
    const s3 = await stamp(); // 3 == target
    assert.equal(s3.body.data.rewardEarned, true);
    assert.equal(s3.body.data.member.currentStamps, 0);
    assert.equal(s3.body.data.member.rewardsRedeemed, 1);
  });

  it('never loses a stamp under concurrent requests', async () => {
    await api('PATCH', `/venues/${ctx.venue.id}`, { token: ctx.ownerToken, body: { loyaltyProgram: { targetStamps: 50 } } });
    const reg = await api('POST', `/public/venues/${ctx.venue.slug}/members`, { body: { name: 'Race', phone: '9000000001' } });
    const id = reg.body.data.id;
    // Existing card keeps its original target (3), so use a fresh member after raising the target
    await Promise.all(Array.from({ length: 8 }, () => api('POST', `/venues/${ctx.venue.id}/members/${id}/stamps`, { token: ctx.staffToken })));
    const m = await api('GET', `/venues/${ctx.venue.id}/members/${id}`, { token: ctx.staffToken });
    assert.equal(m.body.data.currentStamps, 9); // 1 signup stamp + 8 concurrent
  });
});

describe('plaques, analytics & reports', () => {
  it('creates a plaque with a server-generated QR URL and counts scans', async () => {
    const res = await api('POST', `/venues/${ctx.venue.id}/plaques`, {
      token: ctx.managerToken, body: { code: 'tc-t01', label: 'Table 1', type: 'Table', tableNumber: '1' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.code, 'TC-T01');
    assert.ok(res.body.data.qrPayloadUrl.includes(`/v/${ctx.venue.slug}?plaque=TC-T01&table=1`));
    const dup = await api('POST', `/venues/${ctx.venue.id}/plaques`, { token: ctx.managerToken, body: { code: 'TC-T01', label: 'x', type: 'Table' } });
    assert.equal(dup.status, 409);

    const ev = (body) => api('POST', `/public/venues/${ctx.venue.slug}/events`, { body });
    assert.equal((await ev({ type: 'scan', source: 'qr', plaqueCode: 'tc-t01', visitorId: 'visitor-aaaa1111' })).status, 204);
    assert.equal((await ev({ type: 'scan', source: 'nfc', plaqueCode: 'TC-T01', visitorId: 'visitor-bbbb2222' })).status, 204);
    assert.equal((await ev({ type: 'scan', source: 'qr', visitorId: 'visitor-aaaa1111' })).status, 204);
    assert.equal((await ev({ type: 'menu_view', itemId: ctx.pohe.id, visitorId: 'visitor-aaaa1111' })).status, 204);
    assert.equal((await ev({ type: 'review_click' })).status, 204);
    assert.equal((await ev({ type: 'menu_view', itemId: newId() })).status, 404);
    assert.equal((await ev({ type: 'bogus' })).status, 422);

    const plaques = await api('GET', `/venues/${ctx.venue.id}/plaques`, { token: ctx.staffToken });
    assert.equal(plaques.body.data[0].totalScans, 2);
    assert.equal(plaques.body.data[0].nfcTaps, 1);
    assert.equal(plaques.body.data[0].qrScans, 1);
  });

  it('computes analytics summary, hourly and daily series', async () => {
    const t = ctx.managerToken;
    const s = await api('GET', `/venues/${ctx.venue.id}/analytics/summary?period=today`, { token: t });
    assert.equal(s.status, 200);
    assert.equal(s.body.data.totalScans, 3);
    assert.equal(s.body.data.uniqueVisitors, 2);
    assert.equal(s.body.data.menuViews, 1);
    assert.equal(s.body.data.reviewClicks, 1);
    assert.deepEqual(s.body.data.qrVsNfc, { qr: 2, nfc: 1 });
    assert.equal(s.body.data.loyaltySignups, 4);
    assert.equal(s.body.data.feedbackReceived, 1);

    const week = await api('GET', `/venues/${ctx.venue.id}/analytics/summary?period=last7Days`, { token: t });
    assert.equal(week.body.data.totalScans, 3);

    const hourly = await api('GET', `/venues/${ctx.venue.id}/analytics/hourly`, { token: t });
    assert.ok(hourly.body.data.length >= 13);
    assert.equal(hourly.body.data.reduce((n, h) => n + h.scans, 0), 3);

    const daily = await api('GET', `/venues/${ctx.venue.id}/analytics/daily`, { token: t });
    assert.equal(daily.body.data.length, 7);
    assert.equal(daily.body.data.at(-1).total, 3);
    assert.equal(daily.body.data.at(-1).qr, 2);

    assert.equal((await api('GET', `/venues/${ctx.venue.id}/analytics/summary?period=forever`, { token: t })).status, 422);
  });

  it('neutralises spreadsheet formulas in CSV exports', async () => {
    await api('POST', `/public/venues/${ctx.venue.slug}/members`, { body: { name: '=HYPERLINK("http://evil")', phone: '9000000002' } });
    const res = await api('GET', `/venues/${ctx.venue.id}/reports/members`, { token: ctx.managerToken, raw: true });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/csv/);
    const csv = await res.text();
    assert.ok(csv.includes(`"'=HYPERLINK(""http://evil"")"`), csv);
    assert.equal((await api('GET', `/venues/${ctx.venue.id}/reports/members`, { token: ctx.staffToken })).status, 403);
  });
});

describe('team management', () => {
  it('invites a member, who activates by choosing a password', async () => {
    const res = await api('POST', '/team', {
      token: ctx.ownerToken, body: { name: 'New Manager', email: 'New@Test.dev', role: 'Manager', assignedVenues: [ctx.venue.id] },
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.member.status, 'Invited');
    assert.equal(res.body.data.member.email, 'new@test.dev');
    const token = new URL(res.body.data.inviteUrl).searchParams.get('token');

    const noLogin = await api('POST', '/auth/login', { body: { email: 'new@test.dev', password: PASSWORD } });
    assert.equal(noLogin.status, 401); // cannot log in before accepting

    const accepted = await api('POST', '/auth/accept-invite', { body: { token, password: 'Brandnew123' } });
    assert.equal(accepted.status, 201);
    assert.equal(accepted.body.data.user.role, 'Manager');
    const reuse = await api('POST', '/auth/accept-invite', { body: { token, password: 'Another12345' } });
    assert.equal(reuse.status, 400); // single-use
  });

  it('rejects venues from another organization and duplicate emails', async () => {
    const orgBVenue = (await api('POST', '/venues', { token: ctx.ownerBToken, body: { name: 'B Place', venueType: 'x', city: 'y' } })).body.data;
    const bad = await api('POST', '/team', { token: ctx.ownerToken, body: { name: 'X', email: 'x@test.dev', role: 'Staff', assignedVenues: [orgBVenue.id] } });
    assert.equal(bad.status, 422);
    const dup = await api('POST', '/team', { token: ctx.ownerToken, body: { name: 'X', email: 'manager@test.dev', role: 'Staff' } });
    assert.equal(dup.status, 409);
  });

  it('prevents privilege escalation and removing the last owner', async () => {
    const adminId = await createUser(ctx.orgA, 'admin@test.dev', 'Admin');
    const adminToken = (await login('admin@test.dev')).token;
    const escalate = await api('POST', '/team', { token: adminToken, body: { name: 'Evil', email: 'evil@test.dev', role: 'Owner' } });
    assert.equal(escalate.status, 403);
    const modifyOwner = await api('PATCH', `/team/${ctx.ownerA}`, { token: adminToken, body: { role: 'Staff' } });
    assert.equal(modifyOwner.status, 403);
    const selfPromote = await api('PATCH', `/team/${adminId}`, { token: adminToken, body: { role: 'Owner' } });
    assert.equal(selfPromote.status, 403);

    const removeSelf = await api('DELETE', `/team/${ctx.ownerA}`, { token: ctx.ownerToken });
    assert.equal(removeSelf.status, 403);
    const ownerList = await api('GET', '/team', { token: ctx.ownerToken });
    assert.ok(ownerList.body.data.every((m) => !('passwordHash' in m)));
  });

  it('disabling a user blocks their existing sessions immediately', async () => {
    const id = await createUser(ctx.orgA, 'temp@test.dev', 'Staff', [ctx.venue.id]);
    const { token } = await login('temp@test.dev');
    assert.equal((await api('GET', `/venues/${ctx.venue.id}/plaques`, { token })).status, 200);
    const dis = await api('PATCH', `/team/${id}`, { token: ctx.ownerToken, body: { status: 'Disabled' } });
    assert.equal(dis.status, 200);
    assert.equal((await api('GET', `/venues/${ctx.venue.id}/plaques`, { token })).status, 401);
  });

  it('records security-relevant actions in the audit log', async () => {
    const res = await api('GET', '/audit-logs?limit=100', { token: ctx.ownerToken });
    assert.equal(res.status, 200);
    const actions = res.body.data.map((a) => a.action);
    assert.ok(actions.includes('team.invite'));
    assert.ok(actions.includes('venue.create'));
    assert.equal((await api('GET', '/audit-logs', { token: ctx.managerToken })).status, 403);
  });
});

describe('table billing (GST)', () => {
  const V = () => ctx.venue.id;
  const guestOrder = (table, items) =>
    api('POST', `/public/venues/${ctx.venue.slug}/orders`, { body: { tableNumber: table, cookingNote: '', items } }).then((r) => r.body.data);
  const session = (table) => api('GET', `/public/venues/${ctx.venue.slug}/tables/${encodeURIComponent(table)}/session`).then((r) => r.body.data);
  const setStatus = (order, status, token = ctx.staffToken) =>
    api('PATCH', `/venues/${V()}/orders/${order.id}`, { token, body: { status } });
  const adminOrder = async (orderNumber) =>
    (await api('GET', `/venues/${V()}/orders?search=${orderNumber}`, { token: ctx.staffToken })).body.data[0];

  before(async () => {
    // Prices include GST: Pohe 40 @ 5%, Juice 59 @ 18%
    await api('PATCH', `/venues/${V()}/menu-items/${ctx.pohe.id}`, { token: ctx.managerToken, body: { vatRate: 0.05 } });
    const juice = await api('POST', `/venues/${V()}/menu-items`, {
      token: ctx.managerToken, body: { categoryId: ctx.cat.id, name: 'Fresh Juice', price: 59, vatRate: 0.18 },
    });
    ctx.juice = juice.body.data;
  });

  it('shows the unbilled orders of a table to staff and to the guest', async () => {
    ctx.b1a = await guestOrder('B1', [{ itemId: ctx.pohe.id, quantity: 2 }, { itemId: ctx.juice.id, quantity: 1 }]);
    ctx.b1b = await guestOrder('B1', [{ itemId: ctx.pohe.id, quantity: 1 }]);
    ctx.b2 = await guestOrder('B2', [{ itemId: ctx.pohe.id, quantity: 1 }]);

    const tables = (await api('GET', `/venues/${V()}/tables`, { token: ctx.staffToken })).body.data;
    const b1 = tables.find((t) => t.tableNumber === 'B1');
    assert.equal(b1.orders.length, 2);
    assert.equal(b1.itemCount, 4);
    assert.equal(b1.subtotal, 179);
    assert.equal(b1.notServed, 2);
    assert.ok(tables.find((t) => t.tableNumber === 'B2'));

    const s = await session('B1');
    assert.equal(s.orders.length, 2);
    assert.equal(s.runningTotal, 179);
    assert.equal(s.bill, null);
    assert.equal(s.orders[0].orderId, ctx.b1a.orderId);
    assert.equal((await session('B-empty')).orders.length, 0);
  });

  it('needs confirmation to bill orders that are not served yet', async () => {
    const res = await api('POST', `/venues/${V()}/tables/B1/bill`, { token: ctx.staffToken, body: {} });
    assert.equal(res.status, 409);
    assert.equal(res.body.errorCode, 'ORDERS_NOT_SERVED');
  });

  it('generates a GST bill with discount, CGST/SGST split and round-off', async () => {
    for (const o of [ctx.b1a, ctx.b1b]) {
      const a = await adminOrder(o.orderId);
      for (const st of ['preparing', 'ready', 'served']) assert.equal((await setStatus(a, st)).status, 200);
    }
    const res = await api('POST', `/venues/${V()}/tables/B1/bill`, { token: ctx.staffToken, body: { discount: 10.4, notes: 'regular guest' } });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const bill = res.body.data;
    assert.match(bill.billNumber, /^TC-INV-\d{4}$/);
    assert.equal(bill.status, 'pending');
    assert.equal(bill.tableNumber, 'B1');
    // subtotal 179.00, discount 10.40 -> net 168.60; GST inside: 13.86 (6.93 + 6.93); taxable 154.74; round-off +0.40 -> 169
    assert.deepEqual(
      { s: bill.subtotal, d: bill.discount, t: bill.taxableValue, c: bill.cgst, g: bill.sgst, r: bill.roundOff, total: bill.total },
      { s: 179, d: 10.4, t: 154.74, c: 6.93, g: 6.93, r: 0.4, total: 169 }
    );
    const pohe = bill.items.find((i) => i.name === 'Pohe');
    assert.equal(pohe.quantity, 3); // two orders merged into one line
    assert.equal(pohe.lineTotal, 120);
    assert.equal(bill.orders.length, 2);
    ctx.bill = bill;
  });

  it('allows only one pending bill per table and locks billed orders', async () => {
    const again = await api('POST', `/venues/${V()}/tables/B1/bill`, { token: ctx.staffToken, body: {} });
    assert.equal(again.status, 409);
    assert.equal(again.body.errorCode, 'BILL_ALREADY_PENDING');

    const billed = await adminOrder(ctx.b1a.orderId);
    assert.equal(billed.billId, ctx.bill.id);
    const cancel = await setStatus(billed, 'cancelled');
    assert.equal(cancel.status, 409);
    assert.equal(cancel.body.errorCode, 'ORDER_ON_BILL');

    const tooMuch = await api('POST', `/venues/${V()}/tables/B2/bill`, { token: ctx.staffToken, body: { discount: 9999, force: true } });
    assert.equal(tooMuch.status, 422);
    assert.equal(tooMuch.body.errorCode, 'DISCOUNT_TOO_HIGH');
    assert.equal((await api('POST', `/venues/${V()}/tables/NOPE/bill`, { token: ctx.staffToken, body: {} })).body.errorCode, 'NO_OPEN_ORDERS');
  });

  it('shows the guest the pending bill, and new orders stay open on the table', async () => {
    ctx.b1c = await guestOrder('B1', [{ itemId: ctx.pohe.id, quantity: 1 }]);
    const s = await session('B1');
    assert.equal(s.bill.status, 'pending');
    assert.equal(s.bill.total, 169);
    assert.equal(s.orders.length, 3); // the 2 on the bill + the new one
    assert.equal(s.runningTotal, 219);
  });

  it('only managers can void a bill; voiding returns the orders to the table', async () => {
    assert.equal((await api('POST', `/venues/${V()}/bills/${ctx.bill.id}/void`, { token: ctx.staffToken, body: {} })).status, 403);
    const voided = await api('POST', `/venues/${V()}/bills/${ctx.bill.id}/void`, { token: ctx.managerToken, body: { reason: 'add one more item' } });
    assert.equal(voided.status, 200);
    assert.equal(voided.body.data.status, 'void');
    assert.equal((await session('B1')).bill, null);
    assert.equal((await adminOrder(ctx.b1a.orderId)).billId, undefined);
    // a voided bill cannot be paid again
    assert.equal((await api('POST', `/venues/${V()}/bills/${ctx.bill.id}/pay`, { token: ctx.staffToken, body: { paymentMethod: 'cash' } })).status, 409);
  });

  it('confirming payment closes the bill and clears the table for the guest', async () => {
    const c = await adminOrder(ctx.b1c.orderId);
    for (const st of ['preparing', 'ready', 'served']) await setStatus(c, st);
    const bill = (await api('POST', `/venues/${V()}/tables/B1/bill`, { token: ctx.staffToken, body: {} })).body.data;
    assert.equal(bill.orders.length, 3);
    assert.equal(bill.items.find((i) => i.name === 'Pohe').quantity, 4);
    assert.notEqual(bill.billNumber, ctx.bill.billNumber); // numbers are never reused

    assert.equal((await api('POST', `/venues/${V()}/bills/${bill.id}/pay`, { token: ctx.staffToken, body: { paymentMethod: 'bitcoin' } })).status, 422);
    const paid = await api('POST', `/venues/${V()}/bills/${bill.id}/pay`, { token: ctx.staffToken, body: { paymentMethod: 'upi', reference: 'UPI-12345' } });
    assert.equal(paid.status, 200);
    assert.equal(paid.body.data.status, 'paid');
    assert.equal(paid.body.data.paymentMethod, 'upi');
    assert.ok(paid.body.data.paidAt);

    const s = await session('B1');
    assert.equal(s.orders.length, 0); // cleared
    assert.equal(s.runningTotal, 0);
    assert.equal(s.bill, null);
    assert.equal(s.justPaid.billNumber, bill.billNumber);
    assert.equal((await session('B2')).orders.length, 1); // other tables untouched

    const tables = (await api('GET', `/venues/${V()}/tables`, { token: ctx.staffToken })).body.data;
    assert.equal(tables.find((t) => t.tableNumber === 'B1'), undefined);
    assert.equal((await api('POST', `/venues/${V()}/bills/${bill.id}/pay`, { token: ctx.staffToken, body: { paymentMethod: 'cash' } })).status, 409);
    ctx.paidBill = paid.body.data;
  });

  it('lists and searches bills; exports CSV for managers only', async () => {
    const byNumber = await api('GET', `/venues/${V()}/bills?search=${ctx.paidBill.billNumber}`, { token: ctx.staffToken });
    assert.equal(byNumber.body.data.length, 1);
    assert.equal((await api('GET', `/venues/${V()}/bills?status=void`, { token: ctx.staffToken })).body.pagination.total, 1);
    assert.equal((await api('GET', `/venues/${V()}/bills?status=paid&from=2020-01-01&to=2020-01-31`, { token: ctx.staffToken })).body.pagination.total, 0);
    const detail = await api('GET', `/venues/${V()}/bills/${ctx.paidBill.id}`, { token: ctx.staffToken });
    assert.equal(detail.body.data.items.length, 2);

    assert.equal((await api('GET', `/venues/${V()}/reports/bills`, { token: ctx.staffToken })).status, 403);
    const csv = await api('GET', `/venues/${V()}/reports/bills`, { token: ctx.managerToken, raw: true });
    assert.equal(csv.status, 200);
    assert.ok((await csv.text()).includes(ctx.paidBill.billNumber));
  });

  it('keeps bills inside their organization', async () => {
    assert.equal((await api('GET', `/venues/${V()}/bills/${ctx.paidBill.id}`, { token: ctx.ownerBToken })).status, 404);
    assert.equal((await api('GET', `/venues/${V()}/tables`, { token: ctx.ownerBToken })).status, 404);
    assert.equal((await api('GET', `/venues/${V()}/tables`)).status, 401);
  });

  it('validates GSTIN and FSSAI on the venue profile and allows INR only', async () => {
    const bad = await api('PATCH', `/venues/${V()}`, { token: ctx.ownerToken, body: { gstin: 'NOT-A-GSTIN' } });
    assert.equal(bad.status, 422);
    const ok = await api('PATCH', `/venues/${V()}`, { token: ctx.ownerToken, body: { gstin: '27ABCDE1234F1Z5', fssaiNumber: '12345678901234' } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.gstin, '27ABCDE1234F1Z5');
    assert.equal((await api('PATCH', `/venues/${V()}`, { token: ctx.ownerToken, body: { currency: '£' } })).status, 422);
  });
});
