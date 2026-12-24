import { z } from 'zod';
const positive = max => z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(z.number().int().max(max));
const paging = {
  page: positive(2147483647).optional().transform(v=>v??1),
  limit: positive(100).optional().transform(v=>v??20),
};
export const activityFilterSchema = z.object({ ...paging,
  actor_id: positive(2147483647).optional(), entity_id: positive(2147483647).optional(),
  entity_type: z.enum(['users','engineer_profiles','services','projects','consultations','appointments','appointment_assignments','messages']).optional(),
  action: z.enum(['created','updated','deleted','login']).optional(),
}).strict();
export const notificationFilterSchema = z.object({ ...paging, status:z.enum(['read','unread']).optional() }).strict();
export const notificationReadSchema = z.object({is_read:z.boolean()}).strict();