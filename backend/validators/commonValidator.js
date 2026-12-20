import { z } from 'zod';

export const idSchema = z.object({ id: z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(z.number().int().max(2147483647)) }).strict();
export const imageUrl = z.string().trim().max(2048).refine(value => {
  if (value.startsWith('/images/') && !value.includes('..') && !value.includes('\\') && !/\s/.test(value)) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}, 'Use an HTTPS URL or a local /images/ path');