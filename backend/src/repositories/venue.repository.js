import { pool, exec } from '../config/database.js';
import { toJson } from '../utils/mappers.js';
import { mapVenue } from '../models/venue.model.js';

const SELECT = `SELECT v.*,
  l.name AS l_name, l.name_mr AS l_name_mr, l.target_stamps AS l_target_stamps,
  l.reward_text AS l_reward_text, l.reward_text_mr AS l_reward_text_mr,
  l.reward_description AS l_reward_description, l.reward_description_mr AS l_reward_description_mr,
  l.expiry_days AS l_expiry_days, l.welcome_message AS l_welcome_message,
  l.welcome_message_mr AS l_welcome_message_mr,
  l.apple_wallet_enabled AS l_apple, l.google_wallet_enabled AS l_google
  FROM venues v LEFT JOIN venue_loyalty_programs l ON l.venue_id = v.id`;

export async function findByIdInOrganization(id, organizationId, conn) {
  const [rows] = await exec(conn).query(`${SELECT} WHERE v.id = ? AND v.organization_id = ? LIMIT 1`, [id, organizationId]);
  return mapVenue(rows[0]);
}

export async function findBySlug(slug) {
  const [rows] = await pool.query(`${SELECT} WHERE v.slug = ? LIMIT 1`, [slug]);
  return mapVenue(rows[0]);
}

export async function listForUser(user, { allVenues }) {
  if (allVenues) {
    const [rows] = await pool.query(`${SELECT} WHERE v.organization_id = ? ORDER BY v.created_at ASC`, [user.organizationId]);
    return rows.map(mapVenue);
  }
  const [rows] = await pool.query(
    `${SELECT} JOIN user_venues uv ON uv.venue_id = v.id AND uv.user_id = ?
     WHERE v.organization_id = ? ORDER BY v.created_at ASC`,
    [user.id, user.organizationId]
  );
  return rows.map(mapVenue);
}

export async function listIdsInOrganization(organizationId, conn) {
  const [rows] = await exec(conn).query('SELECT id FROM venues WHERE organization_id = ? ORDER BY created_at ASC', [organizationId]);
  return rows.map((r) => r.id);
}

/** Of the given ids, those that belong to the organization (used to validate venue assignments). */
export async function filterIdsInOrganization(ids, organizationId, conn) {
  if (!ids.length) return [];
  const [rows] = await exec(conn).query('SELECT id FROM venues WHERE organization_id = ? AND id IN (?)', [organizationId, ids]);
  return rows.map((r) => r.id);
}

export async function isUserAssigned(userId, venueId) {
  const [rows] = await pool.query('SELECT 1 FROM user_venues WHERE user_id = ? AND venue_id = ? LIMIT 1', [userId, venueId]);
  return rows.length > 0;
}

export async function slugExists(slug, conn) {
  const [rows] = await exec(conn).query('SELECT 1 FROM venues WHERE slug = ? LIMIT 1', [slug]);
  return rows.length > 0;
}

function venueValues(v) {
  return [
    v.name, v.nameMr ?? null, v.tagline ?? '', v.taglineMr ?? null, v.venueType, v.city, v.location ?? '',
    v.locationMr ?? null, v.postcode ?? '', v.gstin ?? '', v.fssaiNumber ?? '', v.phone ?? '', toJson(v.phoneNumbers), v.email ?? '', v.currency,
    v.timezone, v.heroImage ?? '', v.logo ?? '', v.status, v.rating ?? 0, v.reviewCount ?? 0,
    v.googleReviewUrl ?? '', toJson(v.timings), v.wifi.ssid, v.wifi.password, v.wifi.security,
    v.wifi.isEnabled ? 1 : 0, toJson(v.socialLinks ?? {}), toJson(v.gamesConfig),
  ];
}

export async function insert(conn, v) {
  await conn.query(
    `INSERT INTO venues (id, organization_id, slug, name, name_mr, tagline, tagline_mr, venue_type, city, location,
       location_mr, postcode, gstin, fssai_number, phone, phone_numbers, email, currency, timezone, hero_image, logo, status, rating,
       review_count, google_review_url, timings, wifi_ssid, wifi_password, wifi_security, wifi_enabled,
       social_links, games_config, order_prefix)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [v.id, v.organizationId, v.slug, ...venueValues(v), v.orderPrefix]
  );
  await upsertLoyalty(conn, v.id, v.loyaltyProgram);
}

export async function update(conn, v) {
  await conn.query(
    `UPDATE venues SET name=?, name_mr=?, tagline=?, tagline_mr=?, venue_type=?, city=?, location=?, location_mr=?,
       postcode=?, gstin=?, fssai_number=?, phone=?, phone_numbers=?, email=?, currency=?, timezone=?, hero_image=?, logo=?, status=?,
       rating=?, review_count=?, google_review_url=?, timings=?, wifi_ssid=?, wifi_password=?, wifi_security=?,
       wifi_enabled=?, social_links=?, games_config=?
     WHERE id = ?`,
    [...venueValues(v), v.id]
  );
  await upsertLoyalty(conn, v.id, v.loyaltyProgram);
}

async function upsertLoyalty(conn, venueId, p) {
  await conn.query(
    `INSERT INTO venue_loyalty_programs (venue_id, name, name_mr, target_stamps, reward_text, reward_text_mr,
       reward_description, reward_description_mr, expiry_days, welcome_message, welcome_message_mr,
       apple_wallet_enabled, google_wallet_enabled)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), name_mr=VALUES(name_mr), target_stamps=VALUES(target_stamps),
       reward_text=VALUES(reward_text), reward_text_mr=VALUES(reward_text_mr),
       reward_description=VALUES(reward_description), reward_description_mr=VALUES(reward_description_mr),
       expiry_days=VALUES(expiry_days), welcome_message=VALUES(welcome_message),
       welcome_message_mr=VALUES(welcome_message_mr), apple_wallet_enabled=VALUES(apple_wallet_enabled),
       google_wallet_enabled=VALUES(google_wallet_enabled)`,
    [
      venueId, p.name, p.nameMr ?? null, p.targetStamps, p.rewardText, p.rewardTextMr ?? null, p.rewardDescription,
      p.rewardDescriptionMr ?? null, p.expiryDays, p.welcomeMessage, p.welcomeMessageMr ?? null,
      p.appleWalletEnabled ? 1 : 0, p.googleWalletEnabled ? 1 : 0,
    ]
  );
}

export async function remove(id) {
  await pool.query('DELETE FROM venues WHERE id = ?', [id]);
}

/** Atomically allocate the next order sequence number for a venue (call inside a transaction). */
export async function nextOrderSeq(conn, venueId) {
  await conn.query('UPDATE venues SET order_seq = LAST_INSERT_ID(order_seq + 1) WHERE id = ?', [venueId]);
  const [rows] = await conn.query('SELECT LAST_INSERT_ID() AS seq');
  return Number(rows[0].seq);
}

/** Atomically allocate the next bill number sequence for a venue (call inside a transaction). */
export async function nextBillSeq(conn, venueId) {
  await conn.query('UPDATE venues SET bill_seq = LAST_INSERT_ID(bill_seq + 1) WHERE id = ?', [venueId]);
  const [rows] = await conn.query('SELECT LAST_INSERT_ID() AS seq');
  return Number(rows[0].seq);
}
