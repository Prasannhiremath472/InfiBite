import { z } from 'zod';
import { emailSchema, idSchema, nonEmptyPatch, optionalText, text } from './common.js';
import { PLATFORM_PERMISSIONS, PLATFORM_ROLES } from '../constants/platformPermissions.js';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const money = z.number().min(0).max(100_000_000).multipleOf(0.01);
const featureKey = z.string().regex(/^[a-z_]{2,40}$/);
const adminRole = z.enum(['Owner', 'Admin', 'Manager', 'Staff']);
const cycle = z.enum(['Monthly', 'Annual']);

export const idParam = z.object({ id: idSchema });
export const clientAdminParams = z.object({ id: idSchema });
export const featureParams = z.object({ key: featureKey });
export const planFeatureParams = z.object({ id: idSchema, key: featureKey });
export const clientFeatureParams = z.object({ id: idSchema, key: featureKey });
export const rolePermissionParams = z.object({
  role: z.enum(PLATFORM_ROLES),
  permission: z.enum(PLATFORM_PERMISSIONS),
});

export const clientPatchBody = nonEmptyPatch(z.object({
  businessName: text(160), businessType: z.enum(['Restaurant', 'Canteen', 'Cafe', 'Hotel', 'Cloud Kitchen', 'Other']),
  businessEmail: emailSchema.or(z.literal('')), businessPhone: optionalText(40), billingContact: optionalText(160),
  companyRegNumber: optionalText(40), website: optionalText(255), city: text(80), region: optionalText(60), notes: optionalText(1000),
}).partial().strict());
export const suspendBody = z.object({ reason: optionalText(300).optional() }).strict();
export const deleteClientQuery = z.object({ confirm: z.string().trim().min(1).max(160) });
export const overrideBody = z.object({ enabled: z.boolean().nullable() }).strict();

export const inviteAdminBody = z.object({
  fullName: text(120), email: emailSchema, phone: optionalText(40).optional(), designation: optionalText(80).optional(), role: adminRole,
}).strict();
export const adminPatchBody = nonEmptyPatch(z.object({ role: adminRole, status: z.enum(['Active', 'Deactivated']) }).partial().strict());

export const venueCreateBody = z.object({
  name: text(160), venueType: optionalText(60).optional(), address: optionalText(255).optional(), city: text(80),
  postcode: optionalText(20).optional(), phone: optionalText(40).optional(), email: emailSchema.or(z.literal('')).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).min(2).max(80).optional(),
  status: z.enum(['Active', 'Draft']).optional(),
}).strict();
export const venuePatchBody = nonEmptyPatch(z.object({
  name: text(160), venueType: optionalText(60), address: optionalText(255), city: text(80), postcode: optionalText(20),
  phone: optionalText(40), email: emailSchema.or(z.literal('')), status: z.enum(['Active', 'Suspended', 'Draft']),
}).partial().strict());

const planFields = {
  name: text(80), internalId: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{2,40}$/), description: optionalText(400),
  highlightBadge: optionalText(40), monthlyPriceINR: money, annualPriceINR: money, trialDays: z.number().int().min(0).max(365),
  maxVenues: z.number().int().min(1).max(1000), maxAdmins: z.number().int().min(1).max(1000),
  includedFeatures: z.array(featureKey).max(50), status: z.enum(['Active', 'Draft', 'Archived']),
};
export const planCreateBody = z.object({
  name: planFields.name, internalId: planFields.internalId.optional(), description: planFields.description.default(''),
  highlightBadge: planFields.highlightBadge.default(''), monthlyPriceINR: planFields.monthlyPriceINR, annualPriceINR: planFields.annualPriceINR,
  trialDays: planFields.trialDays.default(0), maxVenues: planFields.maxVenues, maxAdmins: planFields.maxAdmins,
  includedFeatures: planFields.includedFeatures.default([]), status: planFields.status.default('Draft'),
}).strict();
const { internalId: _internalId, ...planPatchFields } = planFields; // eslint-disable-line no-unused-vars
export const planPatchBody = nonEmptyPatch(z.object(planPatchFields).partial().strict());
export const planFeatureBody = z.object({ included: z.boolean() }).strict();
export const featurePatchBody = nonEmptyPatch(z.object({ globalEnabled: z.boolean(), allowClientOverride: z.boolean() }).partial().strict());

export const subscriptionStatusBody = z.object({ status: z.enum(['Trialing', 'Active', 'Past Due', 'Cancelled', 'Suspended']) }).strict();
export const changePlanBody = z.object({
  planId: idSchema, billingCycle: cycle, discountPercent: z.number().min(0).max(100).optional(), customPriceINR: money.nullable().optional(),
}).strict();
export const discountBody = z.object({ discountPercent: z.number().min(0).max(100) }).strict();
export const extendTrialBody = z.object({ days: z.number().int().min(1).max(365) }).strict();

export const invoiceCreateBody = z.object({
  clientId: idSchema, description: text(300), subtotalINR: money.refine((n) => n > 0, 'Amount must be greater than zero'),
  dueDays: z.number().int().min(0).max(120).optional(),
}).strict();
export const invoicePayBody = z.object({ paymentMethod: z.enum(['Card', 'UPI', 'Net Banking', 'Bank Transfer', 'Cash', 'Other']).default('Bank Transfer') }).strict();
export const refundBody = z.object({ amountINR: money.refine((n) => n > 0, 'Amount must be greater than zero'), reason: optionalText(200).optional() }).strict();

export const ticketReplyBody = z.object({ body: text(4000) }).strict();
export const ticketPatchBody = nonEmptyPatch(z.object({
  status: z.enum(['Open', 'In Progress', 'Resolved']), priority: z.enum(['Low', 'Medium', 'High', 'Urgent']), assignedAgentId: idSchema.nullable(),
}).partial().strict());

export const userCreateBody = z.object({ name: text(120), email: emailSchema, role: z.enum(PLATFORM_ROLES) }).strict();
export const userPatchBody = nonEmptyPatch(z.object({
  name: text(120), role: z.enum(PLATFORM_ROLES), status: z.enum(['Active', 'Deactivated']), twoFactorEnabled: z.boolean(),
}).partial().strict());
export const rolePermissionBody = z.object({ granted: z.boolean() }).strict();

export const settingsPatchBody = nonEmptyPatch(z.object({
  legalEntity: text(160),
  defaultGstRate: z.number().min(0).max(40), gstin: z.string().trim().toUpperCase().regex(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$/, 'Enter a valid 15-character GSTIN'),
  applyGstAutomatically: z.boolean(), invoicePrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,8}$/), defaultTrialDays: z.number().int().min(0).max(365),
  paymentTermsDays: z.number().int().min(0).max(120), supportEmail: emailSchema.or(z.literal('')), deletedClientRetentionDays: z.number().int().min(0).max(3650),
  auditRetentionDays: z.number().int().min(30).max(3650), sessionTimeoutMinutes: z.number().int().min(5).max(1440), enforceTwoFactor: z.boolean(),
  ipAllowlistEnabled: z.boolean(), maintenanceMode: z.boolean(), maintenanceBannerMessage: optionalText(300),
}).partial().strict());
export const integrationPatchBody = z.object({ status: z.string().trim().min(1).max(40) }).strict();
export const integrationParams = z.object({ id: z.string().trim().min(1).max(40) });

const business = z.object({
  businessName: text(160), businessType: z.enum(['Restaurant', 'Canteen', 'Cafe', 'Hotel', 'Cloud Kitchen', 'Other']),
  businessEmail: emailSchema, businessPhone: optionalText(40), billingContact: optionalText(160), companyRegNumber: optionalText(40),
  website: optionalText(255), currency: z.string().optional(), country: z.string().optional(), city: text(80), region: optionalText(60),
});
const adminDraft = z.object({
  fullName: text(120), email: emailSchema, phone: optionalText(40).optional(), designation: optionalText(80).optional(),
  authMode: z.enum(['invite', 'hospitalia']).default('invite'), loginEmail: optionalText(190).optional(),
});
const venueDraft = z.object({
  name: text(160), slug: z.string().trim().toLowerCase().max(80).optional(), venueType: optionalText(60).optional(), address: optionalText(255).optional(),
  city: text(80), postcode: optionalText(20).optional(), phone: optionalText(40).optional(), email: optionalText(190).optional(),
  googleBusinessUrl: optionalText(500).optional(), logoUrl: optionalText(500).optional(), heroImageUrl: optionalText(500).optional(),
});
const subscriptionDraft = z.object({
  planId: idSchema, billingCycle: cycle, startDate: dateStr.optional(), trialDays: z.number().int().min(0).max(365).default(0),
  discountPercent: z.number().min(0).max(100).default(0), customPriceINR: money.nullable().optional(),
});
export const onboardingBody = z.object({
  draftId: idSchema.optional(), sendInvitation: z.boolean(), business, admin: adminDraft, venues: z.array(venueDraft).min(1).max(20),
  subscription: subscriptionDraft, features: z.record(z.string(), z.boolean()).default({}),
}).strict();
export const draftBody = z.object({ step: z.number().int().min(1).max(6) }).passthrough();
export const draftParams = z.object({ id: idSchema });
