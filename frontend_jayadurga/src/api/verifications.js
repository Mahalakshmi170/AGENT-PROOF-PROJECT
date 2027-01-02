import { api } from './client';
import { withMockFallback } from './mockFallback';
import * as mock from './mockStore';

function unwrapVerification(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.verification === null) return null;
  if (payload.verification && typeof payload.verification === 'object') return payload.verification;
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
    if (payload.data.verification === null) return null;
    if (payload.data.verification && typeof payload.data.verification === 'object') return payload.data.verification;
    return payload.data;
  }
  return payload;
}

function unwrapFinding(payload) {
  if (payload?.finding && typeof payload.finding === 'object') return payload.finding;
  if (payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) return payload.data;
  return payload;
}

export async function listLatestVerification(projectId) {
  return withMockFallback((async () => {
    const stats = await api.get(`/projects/${projectId}/stats`);
    const latestId = stats?.latest_verification_id ?? stats?.latestVerificationId ?? null;
    if (!latestId) return null;
    return unwrapVerification(await api.get(`/verifications/${latestId}`));
  })(), () => mock.mockListLatestVerification(projectId));
}

export async function uploadVerificationFiles(projectId, files) {
  return withMockFallback((async () => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const payload = await api.post(`/projects/${projectId}/verify`, formData);
    return unwrapVerification(payload);
  })(), () => mock.mockUploadVerificationFiles(projectId, files));
}

export async function updateFinding(findingId, { resolution_note = '', resolutionNote = '' }) {
  const note = resolution_note || resolutionNote || '';
  return withMockFallback(api.patch(`/findings/${findingId}`, { note }).then(unwrapFinding), () => mock.mockUpdateFinding(findingId, { status: 'resolved', resolution_note: note }));
}
