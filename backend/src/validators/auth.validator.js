import { z } from 'zod';
import { emailSchema, password, text } from './common.js';

export const loginBody = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
}).strict();

export const acceptInviteBody = z.object({
  token: z.string().min(20).max(200),
  password,
  name: text(120).optional(),
}).strict();

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
}).strict();

export const updateProfileBody = z.object({
  name: text(120).optional(),
  avatar: z.string().trim().max(500).optional(),
  preferences: z.object({
    emailNotifications: z.boolean().optional(),
    delayedFeedbackPush: z.boolean().optional(),
    weeklyDigest: z.boolean().optional(),
    language: z.enum(['en', 'mr']).optional(),
  }).strict().optional(),
}).strict().refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });
