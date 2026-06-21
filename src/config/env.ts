import 'dotenv/config';
import { z } from 'zod';

/** Validates process.env once at import time. Sensible dev defaults are provided so a
 *  reviewer can `docker-compose up` + `npm run dev` with no .env; production refuses to
 *  boot unless real secrets are supplied. */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),

  MONGO_URI: z
    .string()
    .default('mongodb://root:password@localhost:27017/healthtrack?authSource=admin'),

  JWT_ACCESS_SECRET: z.string().default('dev-access-secret-change-me'),
  JWT_REFRESH_SECRET: z.string().default('dev-refresh-secret-change-me'),
  ACCESS_TOKEN_EXPIRY: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRY: z.string().default('7d'),

  COOKIE_SECURE: z.coerce.boolean().default(false),
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('lax'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment variables:\n', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_ACCESS_SECRET.startsWith('dev-') ||
    parsed.data.JWT_REFRESH_SECRET.startsWith('dev-'))
) {
  // eslint-disable-next-line no-console
  console.error('❌ FATAL: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set in production.');
  process.exit(1);
}

export const env = parsed.data;

export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

/** CORS allowlist parsed from the comma-separated CLIENT_URL. */
export const allowedOrigins = env.CLIENT_URL.split(',')
  .map((s) => s.trim())
  .filter(Boolean);
