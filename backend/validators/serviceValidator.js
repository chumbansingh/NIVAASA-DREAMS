import { z } from 'zod';
import { imageUrl } from './commonValidator.js';

const title = z.string().trim().min(1).max(150)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid title');
const description = z.string().trim().max(10000)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid description');
const icon = z.string().trim().min(1).max(100)
  .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, 'Use an icon name, not markup');
const serviceImage = imageUrl.refine(value => {
  if (value.startsWith('/images/')) {
    return /^\/images\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(value);
  }
  if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}, 'Use a safe /images/ path or an HTTPS URL without credentials');

export const createServiceSchema = z.object({
  title,
  description: description.nullable().optional(),
  icon: icon.nullable().optional(),
  image_url: serviceImage.nullable().optional(),
  is_active: z.boolean().optional(),
}).strict();

export const updateServiceSchema = createServiceSchema.partial()
  .refine(value => Object.keys(value).length > 0, 'Provide at least one service field');

const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));

export const listServicesSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  search: z.string().trim().max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid search text').optional(),
}).strict();

export const listAdminServicesSchema = listServicesSchema.extend({
  status: z.enum(['active', 'inactive']).optional(),
});