import { z } from 'zod';
import { gmailEmail, tenDigitPhone } from './contactPolicy.js';

const email = z.string().trim().toLowerCase().max(150).email();
const password = z.string().min(1).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 UTF-8 bytes');
const phone = tenDigitPhone.optional();

export const registerSchema = z.object({
  full_name: z.string().trim().min(1).max(100)
    .refine(value => !/[\u0000-\u001f\u007f]/.test(value), 'Invalid name'),
  email: gmailEmail,
  password: password.refine(value => Array.from(value).length >= 12, 'Password must contain at least 12 characters'),
  phone,
}).strict();

export const loginSchema = z.object({ email, password }).strict();

export const passwordChangeSchema = z.object({
  current_password: password,
  new_password: password.refine(value => Array.from(value).length >= 12, 'Password must contain at least 12 characters'),
}).strict().refine(value => value.current_password !== value.new_password, { path: ['new_password'], message: 'Choose a different password' });

export const adminPasswordResetSchema = z.object({ admin_password: password }).strict();
