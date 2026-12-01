import { z } from 'zod';
import { emailSchema, idParams, idSchema, nonEmptyPatch, optionalText, text } from './common.js';

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

// ---- plaques ----
const plaqueFields = {
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,38}$/, 'Letters, numbers, - and _ only (2-39 chars)'),
  label: text(160),
  type: z.enum(['Table', 'Counter', 'Room', 'Entrance', 'Bar']),
  style: z.enum(['coffee', 'brass', 'obsidian', 'ceramic']),
  tableNumber: z.string().trim().max(20),
  isActive: z.boolean(),
};

export const plaqueParams = idParams('venueId', 'plaqueId');

export const createPlaqueBody = z.object({
  code: plaqueFields.code,
  label: plaqueFields.label,
  type: plaqueFields.type,
  style: plaqueFields.style.default('coffee'),
  tableNumber: plaqueFields.tableNumber.optional(),
  isActive: plaqueFields.isActive.default(true),
}).strict();

export const updatePlaqueBody = nonEmptyPatch(z.object({
  code: plaqueFields.code.optional(),
  label: plaqueFields.label.optional(),
  type: plaqueFields.type.optional(),
  style: plaqueFields.style.optional(),
  tableNumber: plaqueFields.tableNumber.optional(),
  isActive: plaqueFields.isActive.optional(),
}).strict());

// ---- members ----
export const memberParams = idParams('venueId', 'memberId');

const phone = z.string().trim().max(40).regex(/^[0-9+()\-\s]*$/, 'Invalid phone number');

export const listMembersQuery = z.object({
  ...pagination,
  search: z.string().trim().max(100).optional(),
  status: z.enum(['Active', 'Inactive', 'VIP']).optional(),
  sortBy: z.enum(['registered', 'lastVisit', 'name', 'stamps']).default('registered'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const createMemberBody = z.object({
  name: text(120),
  email: emailSchema,
  phone: phone.optional(),
}).strict();

export const updateMemberBody = nonEmptyPatch(z.object({
  name: text(120).optional(),
  email: emailSchema.optional(),
  phone: phone.optional(),
  status: z.enum(['Active', 'Inactive', 'VIP']).optional(),
  appleWalletAdded: z.boolean().optional(),
}).strict());

// ---- feedback ----
export const feedbackParams = idParams('venueId', 'feedbackId');

export const listFeedbackQuery = z.object({
  ...pagination,
  status: z.enum(['Scheduled', 'Delivered']).optional(),
  sentiment: z.enum(['positive', 'neutral', 'constructive']).optional(),
});

export const updateFeedbackBody = z.object({
  sentiment: z.enum(['positive', 'neutral', 'constructive']),
}).strict();

// ---- orders ----
export const orderParams = idParams('venueId', 'orderId');

export const listOrdersQuery = z.object({
  ...pagination,
  status: z.enum(['received', 'preparing', 'ready', 'served', 'cancelled']).optional(),
  active: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  done: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  tableNumber: z.string().trim().max(20).optional(),
  // History filters: free text (order no., table, dish name) and venue-local dates
  search: z.string().trim().max(60).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional(),
}).refine((q) => !q.from || !q.to || q.from <= q.to, { message: '"from" must not be after "to"', path: ['from'] });

export const updateOrderStatusBody = z.object({
  status: z.enum(['received', 'preparing', 'ready', 'served', 'cancelled']),
}).strict();

// ---- staff calls ----
export const staffCallParams = idParams('venueId', 'callId');

export const listStaffCallsQuery = z.object({
  ...pagination,
  status: z.enum(['open', 'acknowledged', 'resolved']).optional(),
  open: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const updateStaffCallBody = z.object({
  status: z.enum(['acknowledged', 'resolved']),
}).strict();

// ---- analytics / reports / integrations ----
export const analyticsQuery = z.object({
  period: z.enum(['today', 'last7Days', 'last30Days']).default('today'),
});

export const reportParams = z.object({
  venueId: idSchema,
  report: z.enum(['members', 'feedback', 'analytics', 'bills']),
});

export const integrationParams = z.object({
  venueId: idSchema,
  integration: z.enum(['applewallet', 'googlewallet', 'lightspeed', 'square', 'toast', 'mailchimp']),
});

export const integrationBody = z.object({ connected: z.boolean() }).strict();

export const auditQuery = z.object(pagination);

// ---- team ----
export const teamParams = idParams('userId');

const role = z.enum(['Owner', 'Admin', 'Manager', 'Staff']);

export const createTeamMemberBody = z.object({
  name: text(120),
  email: emailSchema,
  role,
  assignedVenues: z.array(idSchema).max(100).default([]),
  avatar: z.string().trim().max(500).optional(),
}).strict();

export const updateTeamMemberBody = nonEmptyPatch(z.object({
  name: text(120).optional(),
  role: role.optional(),
  assignedVenues: z.array(idSchema).max(100).optional(),
  avatar: z.string().trim().max(500).optional(),
  status: z.enum(['Active', 'Disabled']).optional(),
}).strict());

export { optionalText };
