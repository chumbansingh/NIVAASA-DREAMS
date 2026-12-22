import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/http.js';

function createLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => next(new AppError(429, 'Too many attempts. Please try again later.')),
  });
}

export const loginLimiter = createLimiter(10);
export const registerLimiter = createLimiter(5);
export const consultationLimiter = createLimiter(20);

export const messageLimiter = createLimiter(20);

export const passwordChangeLimiter = createLimiter(5);
export const passwordResetLimiter = createLimiter(5);
