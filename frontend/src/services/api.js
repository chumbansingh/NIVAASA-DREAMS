const baseURL = (import.meta.env?.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

// API responses always use { success, message, data, errors? }.
// Return data directly so callers do not need to unwrap the envelope twice.
export async function request(path, { method = 'GET', body, signal } = {}) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    throw new ApiError('Invalid API path');
  }
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort(signal.reason);
  if (signal?.aborted) cancel();
  else signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
  try {
    const response = await fetch(`${baseURL}${path}`, {
      method,
      credentials: 'include',
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
    let payload;
    try { payload = await response.json(); }
    catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ApiError('The server returned an invalid response.', response.status);
    }
    if (!response.ok || payload?.success !== true || !Object.hasOwn(payload, 'data')) {
      throw new ApiError(typeof payload?.message === 'string' ? payload.message : 'The request failed.', response.status, Array.isArray(payload?.errors) ? payload.errors : []);
    }
    return payload.data;
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;
    if (method !== 'GET' && method !== 'HEAD') throw new ApiError(timedOut ? 'The request timed out. Its outcome is uncertain; check your records before submitting again.' : 'Connection interrupted. Check whether the action succeeded before submitting again.');
    throw new ApiError(timedOut ? 'The request timed out. Please try again.' : 'Cannot reach the server. Please try again.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
export default api;
