import { AppError } from '../utils/http.js';

export function notFound(req, res, next) {
  next(new AppError(404, 'Route not found'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = 500;
  let message = 'Internal server error';
  let errors;

  if (error instanceof AppError) {
    ({ status, message, errors } = error);
  } else if (error.type === 'entity.parse.failed') {
    status = 400; message = 'Invalid JSON body';
  } else if (error.type === 'entity.too.large') {
    status = 413; message = 'Request body too large';
  } else if (error.type === 'encoding.unsupported' || error.type === 'charset.unsupported') {
    status = 415; message = 'Unsupported request encoding';
  } else if (error.code === '23505' || error.code === '23P01' || error.code === '23503') {
    status = 409; message = 'The requested change conflicts with an existing record';
  } else if (['23514', '23502', '22001', '22007', '22008', '22P02', '22003'].includes(error.code)) {
    status = 400; message = 'Invalid data';
  } else if (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', '57P01', '53300', '57014'].includes(error.code) || String(error.code || '').startsWith('08')) {
    status = 503; message = 'Service temporarily unavailable';
  } else if (error instanceof URIError) {
    status = 400; message = 'Invalid request URL';
  }

  if (status >= 500) {
    console.error(JSON.stringify({ event: 'request_failed', method: req.method, status, type: error.name, code: error.code || null }));
  }
  return res.status(status).json({ success: false, message, data: null, ...(errors ? { errors } : {}) });
}
