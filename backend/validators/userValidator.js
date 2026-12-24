import { z } from 'zod';
import { gmailEmail, tenDigitPhone } from './contactPolicy.js';

import { validProfilePhoto } from './profilePhoto.js';

const name = z.string().trim().min(1).max(100)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid name');
const phone = tenDigitPhone;

export const updateProfileSchema = z.object({
  full_name: name.optional(),
  phone: phone.nullable().optional(),
  gender: z.enum(['male', 'female']).nullable().optional(),
  bio: z.string().trim().max(500).refine(v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v), 'Invalid bio').nullable().optional(),
  location: z.string().trim().max(150).refine(v => !/[\u0000-\u001f\u007f]/.test(v), 'Invalid location').nullable().optional(),
  profile_photo: z.string().max(60023).refine(validProfilePhoto, 'Use a JPEG profile picture no larger than 256 × 256 pixels and 45 KB.').nullable().optional(),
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

export const changeEmailSchema = z.object({
  email: gmailEmail,
  current_password: z.string().min(1).refine(v => Buffer.byteLength(v, 'utf8') <= 72, 'Invalid password'),
}).strict();
