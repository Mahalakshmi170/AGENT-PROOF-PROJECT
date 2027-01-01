export const ACTOR_STORAGE_KEY = 'agentproof.actor';
export const ACTIVE_PROJECT_STORAGE_KEY = 'agentproof.activeProjectId';

const API_BASE = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

let apiUnavailable = false;

export function isApiUnavailable() {
  return apiUnavailable;
}

function markApiUnavailable() {
  apiUnavailable = true;
}

export class ApiError extends Error {
  constructor(message, { status = 0, detail = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export function getStoredActor() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(ACTOR_STORAGE_KEY) || '';
}

export function setStoredActor(actor) {
  const name = String(actor || '').trim();
  if (!name || typeof window === 'undefined') return '';
  window.localStorage.setItem(ACTOR_STORAGE_KEY, name);
  return name;
}

function normalizeDetail(detail) {
  if (!detail) return 'Request failed';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item?.msg) return item.msg;
        if (item?.message) return item.message;
        return JSON.stringify(item);
      })
      .filter(Boolean)
      .join('; ');
  }
  if (typeof detail === 'object') {
    return detail.message || detail.error || JSON.stringify(detail);
  }
  return String(detail);
}

function buildUrl(path, query = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return url;
}

function withActorBody(body, actor, method) {
  if (body instanceof FormData) {
    if (actor && !body.has('actor')) body.append('actor', actor);
    return body;
  }

  if (method === 'GET' || method === 'HEAD' || method === 'DELETE') return body;

  const payload = body && typeof body === 'object' && !Array.isArray(body) ? { ...body } : {};
  if (actor && payload.actor === undefined) payload.actor = actor;
  return payload;
}

export async function apiFetch(path, options = {}) {
  const {
    method = 'GET',
    body,
    actor = getStoredActor(),
    query = {},
    headers = {},
    signal,
  } = options;

  if (apiUnavailable) {
    throw new ApiError('API unavailable', { status: 0, detail: 'API marked unavailable' });
  }

  const upperMethod = method.toUpperCase();
  const requestQuery = { ...query };
  if (upperMethod === 'DELETE' && actor && requestQuery.actor === undefined) {
    requestQuery.actor = actor;
  }

  const requestBody = withActorBody(body, actor, upperMethod);
  const isFormData = requestBody instanceof FormData;
  const requestHeaders = { ...headers };
  if (!isFormData && requestBody !== undefined) {
    requestHeaders['Content-Type'] = requestHeaders['Content-Type'] || 'application/json';
  }

  let response;
  try {
    response = await fetch(buildUrl(path, requestQuery), {
      method: upperMethod,
      headers: requestHeaders,
      body: requestBody === undefined ? undefined : isFormData ? requestBody : JSON.stringify(requestBody),
      signal,
    });
  } catch (networkError) {
    markApiUnavailable();
    throw new ApiError('API unavailable', { status: 0, detail: networkError?.message || 'Network request failed' });
  }

  const text = await response.text();
  if (text.trim().startsWith('<')) {
    markApiUnavailable();
    throw new ApiError('API unavailable', { status: 0, detail: 'Non-JSON response' });
  }
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    const detail = data?.detail ?? data?.message ?? data;
    if (response.status >= 500) markApiUnavailable();
    throw new ApiError(normalizeDetail(detail), { status: response.status, detail });
  }

  return data;
}

export const api = {
  get: (path, options = {}) => apiFetch(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => apiFetch(path, { ...options, method: 'POST', body }),
  patch: (path, body, options = {}) => apiFetch(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => apiFetch(path, { ...options, method: 'DELETE' }),
};
