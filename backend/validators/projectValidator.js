import { z } from 'zod';
import { imageUrl } from './commonValidator.js';

const status = z.enum(['upcoming', 'ongoing', 'completed']);
const shortText = max => z.string().trim().min(1).max(max)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid text');
const description = z.string().trim().max(20000)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid description');
const projectImage = imageUrl.refine(value => {
  if (value.startsWith('/images/')) {
    return /^\/images\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(value);
  }
  if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}, 'Use a safe /images/ path or an HTTPS URL without credentials');
const date = z.iso.date().refine(value => !value.startsWith('0000-'), 'Invalid year');
const fields = z.object({
  title: shortText(150),
  description: description.nullable().optional(),
  location: shortText(150).nullable().optional(),
  category: shortText(100).nullable().optional(),
  status: status.optional(),
  client_name: shortText(100).nullable().optional(),
  start_date: date.nullable().optional(),
  completion_date: date.nullable().optional(),
  cover_image: projectImage.nullable().optional(),
  images: z.array(projectImage).max(20).optional(),
  is_published: z.boolean().optional(),
}).strict();
const validDates = value => !value.start_date || !value.completion_date || value.start_date <= value.completion_date;
const dateError = { path: ['completion_date'], message: 'Completion date cannot precede start date' };
export const createProjectSchema = fields.refine(validDates, dateError);
export const updateProjectSchema = fields.partial()
  .refine(value => Object.keys(value).length > 0, 'Provide at least one project field')
  .refine(validDates, dateError);

const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));
export const projectFilterSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  search: z.string().trim().max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid search text').optional(),
  status: status.optional(),
  category: shortText(100).optional(),
}).strict();
export const adminProjectFilterSchema = projectFilterSchema.extend({
  publication: z.enum(['published', 'draft']).optional(),
});