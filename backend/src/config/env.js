import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1),
  DB_POOL_SIZE: z.coerce.number().int().positive().default(10),
  // Only for a local MySQL reached over loopback without TLS (caching_sha2_password). Leave false elsewhere.
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),

  // Comma separated list of browser origins allowed to call the API
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),
  // Base URL of the customer table app (used when generating plaque QR links)
  PUBLIC_APP_URL: z.string().url().default('http://localhost:3001'),
  // Base URL of the admin dashboard (used when generating invite links)
  ADMIN_APP_URL: z.string().url().default('http://localhost:3000'),

  // Refresh-token cookie. Use COOKIE_SAME_SITE=none (with HTTPS) only if the API and apps are on different sites.
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional(),

  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

const e = parsed.data;

export const env = {
  nodeEnv: e.NODE_ENV,
  isProduction: e.NODE_ENV === 'production',
  isTest: e.NODE_ENV === 'test',
  port: e.PORT,
  logLevel: e.LOG_LEVEL,
  trustProxy: e.TRUST_PROXY,
  cookie: { sameSite: e.COOKIE_SAME_SITE, domain: e.COOKIE_DOMAIN || undefined, secure: e.NODE_ENV === 'production' },
  db: {
    host: e.DB_HOST,
    port: e.DB_PORT,
    user: e.DB_USER,
    password: e.DB_PASSWORD,
    database: e.DB_NAME,
    poolSize: e.DB_POOL_SIZE,
    allowPublicKeyRetrieval: e.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
  },
  auth: {
    jwtSecret: e.JWT_SECRET,
    accessTtlMinutes: e.JWT_ACCESS_TTL_MINUTES,
    refreshTtlDays: e.REFRESH_TTL_DAYS,
  },
  corsOrigins: e.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  publicAppUrl: e.PUBLIC_APP_URL.replace(/\/$/, ''),
  adminAppUrl: e.ADMIN_APP_URL.replace(/\/$/, ''),
};
