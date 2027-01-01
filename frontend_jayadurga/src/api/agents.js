import { api } from './client';
import { withMockFallback } from './mockFallback';
import * as mock from './mockStore';

function unwrapItems(payload) {
  const source = payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : payload;
  if (Array.isArray(source)) return source;
  if (Array.isArray(source?.items)) return source.items;
  if (Array.isArray(source?.recommendations)) return source.recommendations;
  if (Array.isArray(source?.data)) return source.data;
  return [];
}

function unwrapConflicts(payload) {
  const source = payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : payload;
  if (Array.isArray(source?.conflicts)) return source.conflicts;
  return [];
}

export async function runProjectAgents(projectId) {
  return withMockFallback(api.post(`/projects/${projectId}/agents/run`), () => mock.mockRunAgents(projectId));
}

export async function listRecommendations(projectId) {
  return withMockFallback(
    api.get(`/projects/${projectId}/recommendations`).then((payload) => ({
      items: unwrapItems(payload),
      conflicts: unwrapConflicts(payload),
    })),
    () => mock.mockListRecommendations(projectId),
  );
}

export async function updateRecommendation(recommendationId, { status, reason = '' }) {
  return withMockFallback(api.patch(`/recommendations/${recommendationId}`, { status, reason }), () => mock.mockUpdateRecommendation(recommendationId, { status, reason }));
}
