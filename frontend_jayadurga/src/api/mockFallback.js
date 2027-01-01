import { isApiUnavailable } from './client';

export function isUnavailableError(error) {
  return isApiUnavailable() || error?.status === 0 || (typeof error?.status === 'number' && error.status >= 500);
}

export async function withMockFallback(promise, fallback) {
  try {
    return await promise;
  } catch (error) {
    if (isUnavailableError(error)) return fallback();
    throw error;
  }
}
