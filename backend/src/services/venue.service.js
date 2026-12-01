import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import { slugify } from '../utils/mappers.js';
import { ALL_VENUES_ROLES } from '../constants/permissions.js';
import * as venueRepo from '../repositories/venue.repository.js';
import { toAdminVenue } from '../models/venue.model.js';
import * as audit from './audit.service.js';

const DEFAULT_LOYALTY = {
  name: 'Loyalty Club',
  targetStamps: 9,
  rewardText: 'Free reward',
  rewardDescription: 'Collect stamps on every visit to earn a reward.',
  expiryDays: 180,
  welcomeMessage: 'Welcome! Your first stamp is added.',
  appleWalletEnabled: false,
  googleWalletEnabled: false,
};

function orderPrefixFrom(name) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (initials.slice(0, 3) || 'ORD').padEnd(2, 'X');
}

export async function list(user) {
  const venues = await venueRepo.listForUser(user, { allVenues: ALL_VENUES_ROLES.has(user.role) });
  return venues.map(toAdminVenue);
}

export const get = (venue) => toAdminVenue(venue);

export async function create(actor, body) {
  const base = body.slug ?? (slugify(body.name) || 'venue');
  let slug = base;
  if (body.slug) {
    if (await venueRepo.slugExists(slug)) throw ApiError.conflict('This venue URL slug is already taken', 'VENUE_SLUG_TAKEN');
  } else {
    for (let n = 2; await venueRepo.slugExists(slug); n += 1) slug = `${base}-${n}`;
  }

  const venue = {
    id: newId(),
    organizationId: actor.user.organizationId, // never taken from the request
    slug,
    name: body.name,
    nameMr: body.nameMr,
    tagline: body.tagline ?? '',
    taglineMr: body.taglineMr,
    venueType: body.venueType,
    city: body.city,
    location: body.location ?? '',
    locationMr: body.locationMr,
    postcode: body.postcode ?? '',
    gstin: body.gstin ?? '',
    fssaiNumber: body.fssaiNumber ?? '',
    phone: body.phone ?? '',
    phoneNumbers: body.phoneNumbers,
    email: body.email ?? '',
    currency: body.currency ?? '₹',
    timezone: body.timezone ?? 'Asia/Kolkata',
    heroImage: body.heroImage ?? '',
    logo: body.logo ?? '',
    status: body.status ?? 'Draft',
    rating: 0,
    reviewCount: 0,
    googleReviewUrl: body.googleReviewUrl ?? '',
    timings: body.timings,
    wifi: body.wifi ?? { ssid: '', password: '', security: 'WPA2/WPA3', isEnabled: false },
    socialLinks: body.socialLinks ?? {},
    loyaltyProgram: { ...DEFAULT_LOYALTY, ...(body.loyaltyProgram ?? {}) },
    gamesConfig: body.gamesConfig ?? { sudokuEnabled: false, defaultDifficulty: 'easy' },
    orderPrefix: orderPrefixFrom(body.name),
  };

  await withTransaction((conn) => venueRepo.insert(conn, venue));
  await audit.record(actor, 'venue.create', 'venue', venue.id, { slug });
  return toAdminVenue(await venueRepo.findByIdInOrganization(venue.id, actor.user.organizationId));
}

/** Shallow-merge nested config objects so clients can PATCH one Wi-Fi field without resending the rest. */
export async function update(actor, venue, patch) {
  const { wifi, socialLinks, loyaltyProgram, gamesConfig, timings, ...scalars } = patch;
  const next = {
    ...venue,
    ...scalars,
    wifi: { ...venue.wifi, ...(wifi ?? {}) },
    socialLinks: socialLinks !== undefined ? socialLinks : venue.socialLinks,
    loyaltyProgram: { ...venue.loyaltyProgram, ...(loyaltyProgram ?? {}) },
    gamesConfig: { ...venue.gamesConfig, ...(gamesConfig ?? {}) },
    timings: timings ? { ...(venue.timings ?? {}), ...timings } : venue.timings,
  };
  await withTransaction((conn) => venueRepo.update(conn, next));
  await audit.record(actor, 'venue.update', 'venue', venue.id, { fields: Object.keys(patch) });
  return toAdminVenue(await venueRepo.findByIdInOrganization(venue.id, venue.organizationId));
}

export async function remove(actor, venue, confirmSlug) {
  if (confirmSlug !== venue.slug) {
    throw ApiError.unprocessable('Type the venue slug in `confirm` to delete this venue permanently', 'CONFIRMATION_REQUIRED');
  }
  await venueRepo.remove(venue.id);
  await audit.record(actor, 'venue.delete', 'venue', venue.id, { slug: venue.slug });
}
