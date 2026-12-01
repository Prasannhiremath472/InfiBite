import { z } from 'zod';
import { emailSchema, idSchema, text, urlOrPath } from './common.js';

export const slugParams = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80),
});

const visitorId = z.string().trim().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/);

/** Anonymous analytics beacons from the guest app. */
export const eventBody = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('scan'),
    source: z.enum(['qr', 'nfc']).default('qr'),
    plaqueCode: z.string().trim().toUpperCase().max(40).optional(),
    visitorId: visitorId.optional(),
  }).strict(),
  z.object({ type: z.literal('menu_view'), itemId: idSchema, visitorId: visitorId.optional() }).strict(),
  z.object({ type: z.literal('review_click'), visitorId: visitorId.optional() }).strict(),
]);

export const enrollBody = z.object({
  name: text(120),
  email: emailSchema,
  phone: z.string().trim().max(40).regex(/^[0-9+()\-\s]*$/).optional(),
}).strict();

export const feedbackBody = z.object({
  message: text(2000),
  // Photo upload is not supported yet; only a pre-hosted https URL may be attached.
  photoUrl: urlOrPath().optional(),
}).strict();

export const placeOrderBody = z.object({
  tableNumber: z.string().trim().min(1).max(20),
  cookingNote: z.string().trim().max(500).default(''),
  items: z.array(z.object({
    itemId: idSchema,
    quantity: z.number().int().min(1).max(50),
  }).strict()).min(1).max(60),
}).strict();

export const orderLookupParams = z.object({
  slug: slugParams.shape.slug,
  orderNumber: z.string().trim().max(24),
});

export const orderLookupQuery = z.object({ token: z.string().trim().min(20).max(100) });

export const tableSessionParams = z.object({
  slug: slugParams.shape.slug,
  table: z.string().trim().min(1).max(20),
});

export const staffCallBody = z.object({
  tableNumber: z.string().trim().min(1).max(20),
  reason: z.enum(['general', 'water', 'bill', 'cutlery', 'clean']).default('general'),
  note: z.string().trim().max(300).default(''),
}).strict();
