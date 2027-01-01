import { api } from './client';
import { withMockFallback } from './mockFallback';
import * as mock from './mockStore';

function unwrapEnvelope(payload) {
  if (payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) return payload.data;
  return payload && typeof payload === 'object' ? payload : {};
}

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.decisions)) return payload.decisions;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function unwrapDecision(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.decision && typeof payload.decision === 'object') return payload.decision;
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) return payload.data;
  return payload;
}

export async function listDecisions(projectId) {
  return withMockFallback(
    api.get(`/projects/${projectId}/decisions`).then((payload) => {
      const source = unwrapEnvelope(payload);
      return {
        items: unwrapList(source.items ?? source),
        conflicts: Array.isArray(source.conflicts) ? source.conflicts : [],
      };
    }),
    () => mock.mockListDecisions(projectId),
  );
}

export async function createDecision(projectId, { category, approved_value }) {
  return withMockFallback(api.post(`/projects/${projectId}/decisions`, { category, approved_value }).then(unwrapDecision), () => mock.mockCreateDecision(projectId, { category, approved_value }));
}
