import { z } from 'zod';
import { imageUrl } from './commonValidator.js';

export const createServiceSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(10000).optional(),
  icon: z.string().trim().max(100).optional(),
  image_url: imageUrl.optional(),
  is_active: z.boolean().optional(),
}).strict();
export const updateServiceSchema = createServiceSchema.partial().refine(value => Object.keys(value).length > 0, 'Provide at least one field');