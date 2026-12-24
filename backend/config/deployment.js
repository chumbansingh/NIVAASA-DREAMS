// This release supports one local TLS-terminating reverse proxy, not a public Node listener.
export function configureDeployment(app, production) {
  app.set('trust proxy', production ? 'loopback' : false);
}

export function apiTransportGuard(production, makeError) {
  return (req, res, next) => {
    if (production && !req.secure) return next(makeError(400, 'HTTPS is required'));
    next();
  };
}

export function listenHost(production) {
  return production ? '127.0.0.1' : undefined;
}

export function validateProductionDatabase({ production, DB_HOST, DB_SSL }) {
  if (production && !['127.0.0.1', 'localhost', '::1'].includes(DB_HOST) && DB_SSL !== 'true') {
    throw new Error('Remote production PostgreSQL requires DB_SSL=true and a trusted certificate');
  }
}

export function readinessHandler(db, success, makeError) {
  return async (req, res, next) => {
    try { await db.query('SELECT 1'); }
    catch { return next(makeError(503, 'Service temporarily unavailable')); }
    return success(res, { status: 'ready' }, 'Nivaasa Dreams API is ready');
  };
}
