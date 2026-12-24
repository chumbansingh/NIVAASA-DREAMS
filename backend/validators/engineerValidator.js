import { z } from 'zod';
import { registerSchema } from './authValidator.js';
import { listUsersSchema } from './userValidator.js';

const text = max => z.string().trim().min(1).max(max)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid text');
const professionalFields = {
  discipline: text(100),
  designation: text(100).nullable().optional(),
  specialization: text(150).nullable().optional(),
};

export const createEngineerSchema = registerSchema.extend({
  ...professionalFields,
}).strict();

export const updateEngineerSchema = z.object(professionalFields).partial().strict()
  .refine(value => Object.keys(value).length > 0, 'Provide at least one professional profile field');

export const listEngineersSchema = listUsersSchema.omit({ role: true }).strict();
