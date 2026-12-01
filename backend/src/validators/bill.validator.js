import { z } from 'zod';
import { idParams, idSchema } from './common.js';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

export const tableBillParams = z.object({ venueId: idSchema, table: z.string().trim().min(1).max(20) });
export const billParams = idParams('venueId', 'billId');

export const generateBillBody = z.object({
  discount: z.number().min(0).max(1_000_000).multipleOf(0.01).default(0),
  notes: z.string().trim().max(300).default(''),
  // Bill even though some orders are not marked served yet (the UI asks the cashier to confirm)
  force: z.boolean().default(false),
}).strict();

export const payBillBody = z.object({
  paymentMethod: z.enum(['cash', 'upi', 'card', 'other']),
  reference: z.string().trim().max(60).optional(),
}).strict();

export const voidBillBody = z.object({ reason: z.string().trim().max(200).optional() }).strict();

export const listBillsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'paid', 'void']).optional(),
  search: z.string().trim().max(40).optional(),
  from: dateStr.optional(),
  to: dateStr.optional(),
}).refine((q) => !q.from || !q.to || q.from <= q.to, { message: '"from" must not be after "to"', path: ['from'] });
