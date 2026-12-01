import { z } from 'zod';

export const idSchema = z.string().trim().min(1).max(36);

export const idParams = (...names) =>
  z.object(Object.fromEntries(names.map((n) => [n, idSchema])));

export const text = (max, min = 1) => z.string().trim().min(min).max(max);
export const optionalText = (max) => z.string().trim().max(max);

export const emailSchema = z.email().max(190).transform((v) => v.trim().toLowerCase());

/** Absolute http(s) URL or a site-relative path ("/images/x.jpg"); empty string allowed. Blocks javascript:/data: schemes. */
export const urlOrPath = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => v === '' || v.startsWith('/') && !v.startsWith('//') || /^https?:\/\/[^\s]+$/i.test(v), {
      message: 'Must be an http(s) URL or a relative path',
    });

export const password = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v), {
    message: 'Password must contain upper-case, lower-case letters and a number',
  });

export const UK_ALLERGENS = [
  'celery', 'cereals_gluten', 'crustaceans', 'eggs', 'fish', 'lupin', 'milk', 'molluscs', 'mustard',
  'nuts', 'peanuts', 'sesame', 'soya', 'sulphites',
];

export const DIETARY_TAGS = [
  'vegetarian', 'vegan', 'gluten_free', 'bestseller', 'chef_recommendation', 'spicy', 'halal', 'dairy_free', 'egg',
];

export const boolQuery = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true');

/** Require at least one key in a PATCH body. */
export const nonEmptyPatch = (schema) =>
  schema.refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });
