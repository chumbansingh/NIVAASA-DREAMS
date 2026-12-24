import { AppError } from '../utils/http.js';

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    if (source === 'body' && !req.is('application/json')) {
      return next(new AppError(415, 'Content-Type must be application/json'));
    }
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new AppError(400, 'Validation failed', result.error.issues.map(issue => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }))));
    }
    req.validated ??= {};
    req.validated[source] = result.data;
    return next();
  };
}