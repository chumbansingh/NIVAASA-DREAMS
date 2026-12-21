import { z } from 'zod';

const shortText = max => z.string().trim().min(1).max(max)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid text');
const phone = z.string().trim().min(7).max(20)
  .regex(/^\+?[0-9][0-9 ()-]*$/, 'Invalid phone number')
  .refine(value => value.replace(/\D/g, '').length >= 7, 'Phone must contain at least 7 digits');

export const createMessageSchema = z.object({
  name: shortText(100),
  email: z.string().trim().toLowerCase().max(150).email(),
  phone: phone.nullable().optional(),
  subject: shortText(150).nullable().optional(),
  message: z.string().trim().min(1).max(5000)
    .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid message'),
}).strict();

const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));

export const listMessagesSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  status: z.enum(['read', 'unread']).optional(),
  search: z.string().trim().max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid search text').optional(),
}).strict();

export const updateMessageReadSchema = z.object({ is_read: z.boolean() }).strict();