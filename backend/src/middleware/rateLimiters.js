import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const make = (windowMs, limit, message, errorCode = 'RATE_LIMITED') =>
  rateLimit({
    windowMs,
    limit: env.isTest ? 10_000 : limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({ success: false, message, errorCode }),
  });

export const globalLimiter = make(60_000, 300, 'Too many requests. Please slow down.');
export const loginLimiter = make(15 * 60_000, 10, 'Too many login attempts. Try again in 15 minutes.', 'LOGIN_RATE_LIMITED');
// Session restore runs on every page load and several staff can share one venue network, so it needs more headroom than login
export const refreshLimiter = make(15 * 60_000, 150, 'Too many session checks. Try again in a few minutes.');
export const inviteLimiter = make(15 * 60_000, 20, 'Too many attempts. Try again later.');
// Anonymous guests writing data (orders, feedback, sign-ups, staff calls)
export const publicWriteLimiter = make(60_000, 20, 'You are doing that too quickly. Please wait a moment.');
// Anonymous analytics beacons are cheap but easy to spam
export const publicEventLimiter = make(60_000, 120, 'Too many events.');
