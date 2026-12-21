import { z } from 'zod';

const shortText = max => z.string().trim().min(1).max(max)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid text');
const phone = z.string().trim().min(7).max(20)
  .regex(/^\+?[0-9][0-9 ()-]*$/, 'Invalid phone number')
  .refine(value => value.replace(/\D/g, '').length >= 7, 'Phone must contain at least 7 digits');
const status = z.enum(['pending', 'reviewed', 'completed', 'cancelled']);
const date = z.iso.date().refine(value => !value.startsWith('0000-'), 'Invalid year');

export const createConsultationSchema = z.object({
  full_name: shortText(100),
  email: z.string().trim().toLowerCase().max(150).email(),
  phone: phone.nullable().optional(),
  service_id: z.number().int().min(1).max(2147483647).nullable().optional(),
  project_type: shortText(100).nullable().optional(),
  location: shortText(150).nullable().optional(),
  budget_range: shortText(100).nullable().optional(),
  preferred_date: date.nullable().optional(),
  message: z.string().trim().min(1).max(5000)
    .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid message')
    .nullable().optional(),
}).strict();

const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));
export const consultationFilterSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  status: status.optional(),
  service_id: positiveInteger(2147483647).optional(),
  search: z.string().trim().max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid search text').optional(),
}).strict();

export const updateConsultationStatusSchema = z.object({ status }).strict();