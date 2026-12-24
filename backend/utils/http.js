export class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors;
  }
}

export function success(res, data, message = 'Success', status = 200) {
  return res.status(status).json({ success: true, message, data });
}