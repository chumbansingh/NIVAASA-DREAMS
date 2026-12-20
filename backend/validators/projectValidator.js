import { z } from 'zod';
import { imageUrl } from './commonValidator.js';

const status = z.enum(['upcoming', 'ongoing', 'completed']);
export const projectFilterSchema = z.object({ status: status.optional(), category: z.string().trim().min(1).max(100).optional() }).strict();
export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(20000).optional(),
  location: z.string().trim().max(150).optional(),
  category: z.string().trim().max(100).optional(),
  status: status.optional(),
  client_name: z.string().trim().max(100).optional(),
  start_date: z.iso.date().optional(),
  completion_date: z.iso.date().optional(),
  cover_image: imageUrl.optional(),
  images: z.array(imageUrl).max(20).optional(),
  is_published: z.boolean().optional(),
}).strict();
export const updateProjectSchema = createProjectSchema.partial().refine(value => Object.keys(value).length > 0, 'Provide at least one field');