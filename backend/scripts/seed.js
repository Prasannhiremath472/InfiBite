/**
 * Seeds a demo organization from src/database/seed-data.json (extracted from the frontend's mock data).
 *
 *   npm run seed                      create demo data (skips if the demo org already exists)
 *   npm run seed -- --demo-events     also generate 30 days of synthetic scan/menu-view analytics
 *   npm run seed -- --reset           wipe all tables first (refused when NODE_ENV=production)
 *
 * Owner login: SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD from the environment. If no password is set a
 * random one is generated and printed once.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../src/config/env.js';
import { pool, withTransaction, closePool } from '../src/config/database.js';
import { hashPassword } from '../src/services/auth.service.js';
import { newId } from '../src/utils/security.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(here, '../src/database/seed-data.json'), 'utf8'));
const args = new Set(process.argv.slice(2));

// venue-2 in the mock data is a leftover duplicate of Sunanda Canteen ("the-willow-cafe"); not seeded.
const SKIP_VENUES = new Set(['venue-2']);
const TIMEZONES = { '₹': 'Asia/Kolkata', '£': 'Europe/London' };
const ORDER_PREFIX = { 'venue-1': 'SC', 'venue-3': 'OE' };
const TABLES = [
  'audit_logs', 'staff_calls', 'order_items', 'orders', 'feedback', 'loyalty_transactions', 'guest_members',
  'venue_events', 'plaques', 'menu_items', 'menu_categories', 'venue_integrations', 'venue_loyalty_programs',
  'user_venues', 'refresh_tokens', 'users', 'venues', 'organizations',
];

const toDate = (iso) => (iso ? new Date(iso) : null);
const json = (v) => (v === undefined || v === null ? null : JSON.stringify(v));

async function reset() {
  if (env.isProduction) throw new Error('Refusing to --reset a production database');
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABLES) await pool.query(`TRUNCATE TABLE ${t}`);
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('All tables truncated.');
}

async function seedCore() {
  const [existing] = await pool.query("SELECT id FROM organizations WHERE slug = 'sunanda-canteen' LIMIT 1");
  if (existing.length) {
    console.log('Demo organization already exists - nothing to do (use --reset to start over).');
    return null;
  }

  const ownerEmail = (process.env.SEED_OWNER_EMAIL || data.team[0].email).toLowerCase();
  let ownerPassword = process.env.SEED_OWNER_PASSWORD;
  const generated = !ownerPassword;
  if (generated) ownerPassword = `${crypto.randomBytes(9).toString('base64url')}aA1`;

  const ids = { org: newId(), user: newId(), venue: {}, category: {}, item: {}, plaque: {}, member: {} };
  const passwordHash = await hashPassword(ownerPassword);
  const owner = data.team[0];
  const venues = data.venues.filter((v) => !SKIP_VENUES.has(v.id));

  await withTransaction(async (conn) => {
    await conn.query('INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)', [ids.org, 'Sunanda Canteen Group', 'sunanda-canteen']);
    await conn.query(
      `INSERT INTO users (id, organization_id, name, email, password_hash, role, status, avatar_url, preferences)
       VALUES (?, ?, ?, ?, ?, 'Owner', 'Active', ?, ?)`,
      [ids.user, ids.org, owner.name, ownerEmail, passwordHash, owner.avatar,
        json({ emailNotifications: true, delayedFeedbackPush: true, weeklyDigest: true })]
    );

    for (const v of venues) {
      const id = (ids.venue[v.id] = newId());
      await conn.query(
        `INSERT INTO venues (id, organization_id, slug, name, name_mr, tagline, tagline_mr, venue_type, city, location,
           location_mr, postcode, phone, phone_numbers, email, currency, timezone, hero_image, logo, status, rating,
           review_count, google_review_url, timings, wifi_ssid, wifi_password, wifi_security, wifi_enabled,
           social_links, games_config, order_prefix)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ids.org, v.slug, v.name, v.nameMr ?? null, v.tagline, v.taglineMr ?? null, v.venueType, v.city, v.location,
          v.locationMr ?? null, v.postcode, v.phone, json(v.phoneNumbers), v.email, v.currency ?? '₹',
          TIMEZONES[v.currency ?? '₹'], v.heroImage, v.logo, v.status, v.rating, v.reviewCount, v.googleReviewUrl,
          json(v.timings), v.wifi.ssid, v.wifi.password, v.wifi.security, v.wifi.isEnabled ? 1 : 0,
          json(v.socialLinks), json(v.gamesConfig), ORDER_PREFIX[v.id] ?? 'ORD']
      );
      const l = v.loyaltyProgram;
      await conn.query(
        `INSERT INTO venue_loyalty_programs (venue_id, name, name_mr, target_stamps, reward_text, reward_text_mr,
           reward_description, reward_description_mr, expiry_days, welcome_message, welcome_message_mr,
           apple_wallet_enabled, google_wallet_enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, l.name, l.nameMr ?? null, l.targetStamps, l.rewardText, l.rewardTextMr ?? null, l.rewardDescription,
          l.rewardDescriptionMr ?? null, l.expiryDays, l.welcomeMessage, l.welcomeMessageMr ?? null,
          l.appleWalletEnabled ? 1 : 0, l.googleWalletEnabled ? 1 : 0]
      );
    }

    for (const c of data.categories.filter((x) => ids.venue[x.venueId])) {
      const id = (ids.category[c.id] = newId());
      await conn.query(
        `INSERT INTO menu_categories (id, venue_id, name, name_mr, slug, group_code, sub_categories, sub_categories_mr,
           description, description_mr, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ids.venue[c.venueId], c.name, c.nameMr ?? null, c.slug, c.group, json(c.subCategories),
          json(c.subCategoriesMr), c.description, c.descriptionMr ?? null, c.order, c.isActive ? 1 : 0]
      );
    }

    for (const i of data.menuItems.filter((x) => ids.venue[x.venueId])) {
      const id = (ids.item[i.id] = newId());
      await conn.query(
        `INSERT INTO menu_items (id, venue_id, category_id, name, name_mr, description, description_mr, sub_category,
           sub_category_mr, price, vat_rate, image_url, dietary_tags, allergens, may_contain_allergens, spice_level,
           portion_size, is_available, views_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ids.venue[i.venueId], ids.category[i.categoryId], i.name, i.nameMr ?? null, i.description,
          i.descriptionMr ?? null, i.subCategory ?? null, i.subCategoryMr ?? null, i.price, i.vatRate, i.image,
          json(i.dietaryTags), json(i.allergens), json(i.mayContainAllergens), i.spiceLevel ?? null,
          i.portionSize ?? null, i.isAvailable ? 1 : 0, i.viewsCount]
      );
    }

    for (const p of data.plaques.filter((x) => ids.venue[x.venueId])) {
      const id = (ids.plaque[p.id] = newId());
      await conn.query(
        `INSERT INTO plaques (id, venue_id, code, label, type, style, table_number, is_active, total_scans, nfc_taps,
           qr_scans, last_scanned_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ids.venue[p.venueId], p.code, p.label, p.type, p.style, p.tableNumber ?? null, p.isActive ? 1 : 0,
          p.totalScans, p.nfcTaps, p.qrScans, toDate(p.lastScannedAt)]
      );
    }

    for (const m of data.members.filter((x) => ids.venue[x.venueId])) {
      const id = (ids.member[m.id] = newId());
      await conn.query(
        `INSERT INTO guest_members (id, venue_id, name, email, phone, current_stamps, target_stamps, rewards_redeemed,
           status, apple_wallet_added, registered_at, last_visit_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, ids.venue[m.venueId], m.name, m.email.toLowerCase(), m.phone ?? null, m.currentStamps, m.targetStamps,
          m.rewardsRedeemed, m.status, m.appleWalletAdded ? 1 : 0, toDate(m.registeredAt), toDate(m.lastVisitAt)]
      );
    }

    for (const f of data.feedback.filter((x) => ids.venue[x.venueId])) {
      await conn.query(
        `INSERT INTO feedback (id, venue_id, message, has_photo, photo_url, sentiment, delay_hours, submitted_at,
           scheduled_delivery_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [newId(), ids.venue[f.venueId], f.message, f.hasPhoto ? 1 : 0, f.photoUrl ?? null, f.sentiment ?? 'neutral',
          f.delayHours, toDate(f.submittedAt), toDate(f.scheduledDeliveryTime)]
      );
    }

    // Integration states shown as "connected" in the mock dashboard
    for (const venueId of Object.values(ids.venue)) {
      for (const key of ['lightspeed', 'applewallet', 'googlewallet', 'mailchimp']) {
        await conn.query('INSERT INTO venue_integrations (venue_id, integration, connected) VALUES (?, ?, 1)', [venueId, key]);
      }
    }
  });

  console.log(`\nSeeded ${venues.length} venues for organization "Sunanda Canteen Group".`);
  console.log(`Owner login:  ${ownerEmail}`);
  console.log(generated ? `Password:     ${ownerPassword}   (generated - shown once, store it safely)` : 'Password:     (from SEED_OWNER_PASSWORD)');
  return ids;
}

/** ~30 days of plausible scan / menu-view / review-click events so the analytics screens are populated. */
async function seedDemoEvents(ids) {
  const venueId = ids.venue['venue-1'];
  const plaqueIds = Object.values(ids.plaque);
  const itemIds = Object.values(ids.item).slice(0, 16);
  const hourWeights = [[7, 3], [8, 6], [9, 8], [10, 5], [11, 6], [12, 10], [13, 9], [14, 4], [17, 5], [18, 7], [19, 5]];
  const hours = hourWeights.flatMap(([h, w]) => Array(w).fill(h));
  const visitors = Array.from({ length: 4000 }, () => crypto.randomBytes(9).toString('base64url'));
  const rows = [];
  const now = Date.now();

  for (let day = 29; day >= 0; day -= 1) {
    const scans = 220 + Math.floor(Math.random() * 180);
    for (let n = 0; n < scans; n += 1) {
      // Hours are Asia/Kolkata local (UTC+5:30)
      const local = new Date(now - day * 86_400_000);
      local.setUTCHours(hours[Math.floor(Math.random() * hours.length)] - 5, Math.floor(Math.random() * 60) - 30, Math.floor(Math.random() * 60), 0);
      if (local.getTime() > now) continue;
      const visitor = visitors[Math.floor(Math.random() * visitors.length)];
      const nfc = Math.random() < 0.4;
      rows.push([venueId, nfc ? 'scan_nfc' : 'scan_qr', plaqueIds[Math.floor(Math.random() * plaqueIds.length)], null, visitor, local]);
      if (Math.random() < 0.9) rows.push([venueId, 'menu_view', null, itemIds[Math.floor(Math.random() * itemIds.length)], visitor, new Date(local.getTime() + 20_000)]);
      if (Math.random() < 0.08) rows.push([venueId, 'review_click', null, null, visitor, new Date(local.getTime() + 600_000)]);
    }
  }
  for (let i = 0; i < rows.length; i += 1000) {
    await pool.query('INSERT INTO venue_events (venue_id, event_type, plaque_id, menu_item_id, visitor_id, created_at) VALUES ?', [rows.slice(i, i + 1000)]);
  }
  console.log(`Generated ${rows.length} demo analytics events.`);
}

try {
  if (args.has('--reset')) await reset();
  const ids = await seedCore();
  if (ids && args.has('--demo-events')) await seedDemoEvents(ids);
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
