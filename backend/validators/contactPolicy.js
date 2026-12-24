import { z } from 'zod';
import { registrationEmailIssue, phoneIssue } from './registrationEmailPolicy.js';
export const gmailEmail = z.string().trim().toLowerCase().max(150).email().superRefine((value, ctx) => {
  const message = registrationEmailIssue(value);
  if (message) ctx.addIssue({ code: 'custom', message });
});
export const tenDigitPhone = z.string().refine(value => phoneIssue(value) === null, 'Phone number must contain exactly 10 digits (0–9).');
