import { api } from './client';
import { withMockFallback } from './mockFallback';
import * as mock from './mockStore';

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.history)) return payload.history;
  if (Array.isArray(payload?.events)) return payload.events;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export async function listHistory(projectId) {
  return withMockFallback(api.get(`/projects/${projectId}/history`).then(unwrapList), () => mock.mockListHistory(projectId));
}
