import { purgeExpired } from '../repositories/auth.repository.js';
import { env } from '../config/env.js';

const timers = [];

/** Housekeeping that runs inside the API process (no external scheduler needed on a single Node app). */
export function startJobs() {
  if (env.isTest) return;
  // Remove long-expired / revoked refresh tokens once a day.
  const t = setInterval(() => {
    purgeExpired().catch((err) => console.error('purgeExpired failed', err.message));
  }, 24 * 60 * 60 * 1000);
  t.unref();
  timers.push(t);
}

export function stopJobs() {
  timers.forEach(clearInterval);
  timers.length = 0;
}
