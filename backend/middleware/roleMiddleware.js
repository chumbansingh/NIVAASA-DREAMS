import { AppError } from '../utils/http.js';

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Insufficient permissions'));
    next();
  };
}