import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const port = z.coerce.number().int().min(1).max(65535);
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: port.default(5000),
  DB_HOST: z.string().trim().min(1),
  DB_PORT: port.default(5432),
  DB_USER: z.string().trim().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().trim().min(1),
  DB_SSL: z.enum(['true', 'false']).default('false'),
  JWT_SECRET: z.string().regex(/^(?:[a-fA-F0-9]{2}){32,}$/),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9][0-9]{0,3}[smh]$/).default('1h'),
  CLIENT_ORIGINS: z.string().trim().min(1),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  throw new Error(`Invalid environment configuration: ${result.error.issues.map(i => i.path.join('.')).join(', ')}`);
}
const config = result.data;
const production = config.NODE_ENV === 'production';
const unit = config.JWT_EXPIRES_IN.slice(-1);
const jwtSeconds = Number(config.JWT_EXPIRES_IN.slice(0, -1)) * { s: 1, m: 60, h: 3600 }[unit];
if (jwtSeconds < 60 || jwtSeconds > 3600) {
  throw new Error('JWT_EXPIRES_IN must be between 60 seconds and 1 hour');
}
const origins = [...new Set(config.CLIENT_ORIGINS.split(',').map(value => value.trim()))];
for (const origin of origins) {
  let url;
  try { url = new URL(origin); } catch { throw new Error('Invalid CLIENT_ORIGINS'); }
  if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol) || (production && url.protocol !== 'https:')) {
    throw new Error('CLIENT_ORIGINS must contain exact HTTP(S) origins without trailing slashes; HTTPS is required in production');
  }
}
export const env = Object.freeze({ ...config, production, jwtSeconds, origins: Object.freeze(origins) });