import { z } from 'zod';

const status = z.enum(['scheduled', 'confirmed', 'completed', 'cancelled']);
const timestamp = z.iso.datetime({ offset: true })
  .refine(value => /^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && Number.isFinite(Date.parse(value)), 'Use an ISO timestamp with a timezone offset');
const notes = z.string().trim().min(1).max(5000)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid notes')
  .nullable();
const id = z.number().int().min(1).max(2147483647);
const positiveInteger = max => z.string().regex(/^[1-9]\d{0,9}$/)
  .transform(Number).pipe(z.number().int().max(max));
const date = z.iso.date().refine(value => !value.startsWith('0000-'), 'Invalid year');

export const createAppointmentSchema = z.object({
  consultation_id: id,
  engineer_id: id.optional(),
  starts_at: timestamp,
  ends_at: timestamp,
  notes: notes.optional(),
}).strict();

export const updateAppointmentSchema = z.object({
  starts_at: timestamp.optional(),
  ends_at: timestamp.optional(),
  status: status.optional(),
  notes: notes.optional(),
}).strict().refine(value => Object.keys(value).length > 0, 'Provide at least one field')
  .refine(value => value.status === undefined || (value.starts_at === undefined && value.ends_at === undefined),
    'Change appointment times and status in separate requests');

export const appointmentFilterSchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  status: status.optional(),
  consultation_id: positiveInteger(2147483647).optional(),
  engineer_id: positiveInteger(2147483647).optional(),
  assignment_status: z.enum(['unassigned', 'pending', 'accepted', 'rejected']).optional(),
  from: date.optional(),
  to: date.optional(),
}).strict().refine(value => !value.from || !value.to || value.from <= value.to,
  'From date cannot be later than to date');

export const assignEngineerSchema = z.object({ engineer_id: id }).strict();
const rejectionReason = z.string().trim().min(1).max(1000)
  .refine(value => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value), 'Invalid reason');
export const assignmentDecisionSchema = z.discriminatedUnion('decision', [
  z.object({ assignment_id: id, decision: z.literal('accept') }).strict(),
  z.object({ assignment_id: id, decision: z.literal('reject'), reason: rejectionReason }).strict(),
  z.object({ assignment_id: id, decision: z.literal('complete') }).strict(),
]);

export const assignmentHistorySchema = z.object({
  page: positiveInteger(2147483647).optional().transform(value => value ?? 1),
  limit: positiveInteger(100).optional().transform(value => value ?? 20),
  decision: z.enum(['pending','accepted','rejected']).optional(),
}).strict();