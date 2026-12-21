import { z } from 'zod';

const name = z.string().trim().min(1).max(100)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid name');
const phone = z.string().trim().min(7).max(20)
  .regex(/^\+?[0-9][0-9 ()-]*$/, 'Invalid phone number')
  .refine(value => value.replace(/\D/g, '').length >= 7, 'Phone must contain at least 7 digits');

export const updateProfileSchema = z.object({
  full_name: name.optional(),
  phone: phone.nullable().optional(),
}).strict().refine(value => Object.keys(value).length > 0, 'Provide at least one profile field');

const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));

export const listUsersSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  search: z.string().trim().max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid search text')
    .optional(),
  role: z.enum(['admin', 'client', 'engineer']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
}).strict();

export const updateUserStatusSchema = z.object({
  is_active: z.boolean(),
}).strict();