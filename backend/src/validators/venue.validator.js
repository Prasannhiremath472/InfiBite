import { z } from 'zod';
import { emailSchema, idParams, nonEmptyPatch, optionalText, text, urlOrPath } from './common.js';

const wifi = z.object({
  ssid: optionalText(32),
  password: optionalText(63),
  security: z.enum(['WPA2/WPA3', 'WPA2-Personal', 'Open']),
  isEnabled: z.boolean(),
}).strict();

const timings = z.object({
  morning: optionalText(200),
  afternoon: optionalText(200),
  evening: optionalText(200),
  deliveryEstimate: optionalText(300),
}).strict();

const socialLinks = z.object({
  instagram: optionalText(200).optional(),
  facebook: optionalText(200).optional(),
  tiktok: optionalText(200).optional(),
  youtube: optionalText(200).optional(),
  website: urlOrPath(300).optional(),
}).strict();

const loyaltyProgram = z.object({
  name: text(160),
  nameMr: optionalText(160).optional(),
  targetStamps: z.number().int().min(1).max(50),
  rewardText: optionalText(255),
  rewardTextMr: optionalText(255).optional(),
  rewardDescription: optionalText(500),
  rewardDescriptionMr: optionalText(500).optional(),
  expiryDays: z.number().int().min(1).max(3650),
  welcomeMessage: optionalText(255),
  welcomeMessageMr: optionalText(255).optional(),
  appleWalletEnabled: z.boolean(),
  googleWalletEnabled: z.boolean(),
}).strict();

const gamesConfig = z.object({
  sudokuEnabled: z.boolean(),
  defaultDifficulty: z.enum(['easy', 'medium', 'hard']),
}).strict();

const timezone = z.string().trim().max(60).refine(
  (tz) => {
    try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
  },
  { message: 'Unknown IANA timezone' }
);

const fields = {
  name: text(160),
  nameMr: optionalText(160),
  tagline: optionalText(255),
  taglineMr: optionalText(255),
  venueType: text(60),
  city: text(80),
  location: optionalText(255),
  locationMr: optionalText(255),
  postcode: optionalText(20), // India: 6-digit PIN code
  gstin: z.string().trim().toUpperCase().regex(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$/, 'Enter a valid 15-character GSTIN, or leave blank'),
  fssaiNumber: z.string().trim().regex(/^(\d{14})?$/, 'FSSAI licence numbers have 14 digits'),
  phone: optionalText(40),
  phoneNumbers: z.array(text(40)).max(10),
  email: emailSchema.or(z.literal('')),
  currency: z.literal('₹'),
  timezone,
  heroImage: urlOrPath(),
  logo: urlOrPath(),
  status: z.enum(['Active', 'Maintenance', 'Draft']),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().min(0),
  googleReviewUrl: urlOrPath(),
  timings,
  wifi,
  socialLinks,
  loyaltyProgram,
  gamesConfig,
};

export const venueIdParams = idParams('venueId');

export const createVenueBody = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lower-case letters, numbers and hyphens only').min(2).max(80).optional(),
  name: fields.name,
  nameMr: fields.nameMr.optional(),
  tagline: fields.tagline.optional(),
  taglineMr: fields.taglineMr.optional(),
  venueType: fields.venueType,
  city: fields.city,
  location: fields.location.optional(),
  locationMr: fields.locationMr.optional(),
  postcode: fields.postcode.optional(),
  gstin: fields.gstin.optional(),
  fssaiNumber: fields.fssaiNumber.optional(),
  phone: fields.phone.optional(),
  phoneNumbers: fields.phoneNumbers.optional(),
  email: fields.email.optional(),
  currency: fields.currency.optional(),
  timezone: fields.timezone.optional(),
  heroImage: fields.heroImage.optional(),
  logo: fields.logo.optional(),
  status: fields.status.optional(),
  googleReviewUrl: fields.googleReviewUrl.optional(),
  timings: fields.timings.optional(),
  wifi: fields.wifi.optional(),
  socialLinks: fields.socialLinks.optional(),
  loyaltyProgram: loyaltyProgram.partial().optional(),
  gamesConfig: fields.gamesConfig.optional(),
}).strict();

/** Partial update; nested objects (wifi, socialLinks, loyaltyProgram, ...) are shallow-merged by the service. */
export const updateVenueBody = nonEmptyPatch(
  z.object({
    name: fields.name.optional(),
    nameMr: fields.nameMr.optional(),
    tagline: fields.tagline.optional(),
    taglineMr: fields.taglineMr.optional(),
    venueType: fields.venueType.optional(),
    city: fields.city.optional(),
    location: fields.location.optional(),
    locationMr: fields.locationMr.optional(),
    postcode: fields.postcode.optional(),
    gstin: fields.gstin.optional(),
    fssaiNumber: fields.fssaiNumber.optional(),
    phone: fields.phone.optional(),
    phoneNumbers: fields.phoneNumbers.optional(),
    email: fields.email.optional(),
    currency: fields.currency.optional(),
    timezone: fields.timezone.optional(),
    heroImage: fields.heroImage.optional(),
    logo: fields.logo.optional(),
    status: fields.status.optional(),
    rating: fields.rating.optional(),
    reviewCount: fields.reviewCount.optional(),
    googleReviewUrl: fields.googleReviewUrl.optional(),
    timings: fields.timings.partial().optional(),
    wifi: fields.wifi.partial().optional(),
    socialLinks: fields.socialLinks.optional(),
    loyaltyProgram: loyaltyProgram.partial().optional(),
    gamesConfig: fields.gamesConfig.partial().optional(),
  }).strict()
);

/** Deleting a venue is destructive: the caller must repeat its slug. */
export const deleteVenueQuery = z.object({ confirm: z.string().trim().max(80) });
