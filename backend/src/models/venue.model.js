import { bool, iso, json } from '../utils/mappers.js';

const opt = (v) => (v === null || v === undefined ? undefined : v);

/** Joined venue row (venues + venue_loyalty_programs) -> the `Venue` type the frontend already uses. */
export function mapVenue(row) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organization_id,
    slug: row.slug,
    name: row.name,
    nameMr: opt(row.name_mr),
    tagline: row.tagline,
    taglineMr: opt(row.tagline_mr),
    venueType: row.venue_type,
    city: row.city,
    location: row.location,
    locationMr: opt(row.location_mr),
    postcode: row.postcode,
    gstin: row.gstin ?? '',
    fssaiNumber: row.fssai_number ?? '',
    phone: row.phone,
    phoneNumbers: json(row.phone_numbers, undefined),
    email: row.email,
    heroImage: row.hero_image,
    logo: row.logo,
    status: row.status,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    googleReviewUrl: row.google_review_url,
    currency: row.currency,
    timezone: row.timezone,
    timings: json(row.timings, undefined),
    wifi: {
      ssid: row.wifi_ssid,
      password: row.wifi_password,
      security: row.wifi_security,
      isEnabled: bool(row.wifi_enabled),
    },
    socialLinks: json(row.social_links, {}),
    loyaltyProgram: {
      name: row.l_name ?? '',
      nameMr: opt(row.l_name_mr),
      targetStamps: row.l_target_stamps ?? 9,
      rewardText: row.l_reward_text ?? '',
      rewardTextMr: opt(row.l_reward_text_mr),
      rewardDescription: row.l_reward_description ?? '',
      rewardDescriptionMr: opt(row.l_reward_description_mr),
      expiryDays: row.l_expiry_days ?? 180,
      welcomeMessage: row.l_welcome_message ?? '',
      welcomeMessageMr: opt(row.l_welcome_message_mr),
      appleWalletEnabled: bool(row.l_apple),
      googleWalletEnabled: bool(row.l_google),
    },
    gamesConfig: json(row.games_config, { sudokuEnabled: false, defaultDifficulty: 'easy' }),
    orderPrefix: row.order_prefix,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

/** Admin response: everything except tenant internals. */
export function toAdminVenue(venue) {
  const { organizationId, orderPrefix, ...rest } = venue; // eslint-disable-line no-unused-vars
  return rest;
}

/** Public (guest) response: no tenant info, Wi-Fi password only when Wi-Fi sharing is enabled. */
export function toPublicVenue(venue) {
  const { organizationId, orderPrefix, createdAt, updatedAt, ...rest } = venue; // eslint-disable-line no-unused-vars
  return {
    ...rest,
    wifi: venue.wifi.isEnabled ? venue.wifi : { ...venue.wifi, ssid: '', password: '' },
  };
}
