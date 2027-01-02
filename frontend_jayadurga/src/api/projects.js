import { api } from './client';
import { withMockFallback } from './mockFallback';
import * as mock from './mockStore';

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.projects)) return payload.projects;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function unwrapProject(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.project && typeof payload.project === 'object') return payload.project;
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) return payload.data;
  return payload;
}

function unwrapStats(payload) {
  if (payload?.stats && typeof payload.stats === 'object') return payload.stats;
  return payload;
}

export async function listProjects() {
  return withMockFallback(api.get('/projects').then(unwrapList), mock.mockListProjects);
}

function toRequirementsText(requirements) {
  if (Array.isArray(requirements)) {
    return requirements.map((item) => String(item || '').trim()).filter(Boolean).join('\n');
  }
  if (typeof requirements === 'string') return requirements;
  return '';
}

export async function createProject({ name, description = '', requirements = [] }) {
  return withMockFallback(api.post('/projects', { name, description, requirements: toRequirementsText(requirements) }).then(unwrapProject), () => mock.mockCreateProject({ name, description, requirements }));
}

export async function getProject(projectId) {
  return withMockFallback(api.get(`/projects/${projectId}`).then(unwrapProject), () => mock.mockGetProject(projectId));
}

export async function updateProject(projectId, { name, description = '', requirements = [] }) {
  return withMockFallback(api.patch(`/projects/${projectId}`, { name, description, requirements: toRequirementsText(requirements) }).then(unwrapProject), () => mock.mockUpdateProject(projectId, { name, description, requirements }));
}

export async function deleteProject(projectId) {
  return withMockFallback(api.delete(`/projects/${projectId}`), () => mock.mockDeleteProject(projectId));
}

export async function getProjectStats(projectId) {
  return withMockFallback(api.get(`/projects/${projectId}/stats`).then(unwrapStats), () => mock.mockGetProjectStats(projectId));
}
