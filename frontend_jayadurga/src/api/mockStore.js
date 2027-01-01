import {
  sampleDecisions,
  sampleFindings,
  sampleHistory,
  sampleProjects,
  sampleRecommendations,
  sampleVerifications,
} from './sampleData';
import { getStoredActor } from './client';

const STORAGE_KEY = 'agentproof.mock.v1';

const clone = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value)));
const now = () => new Date().toISOString();
const actor = () => getStoredActor() || 'Member';

function loadState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.recommendations)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState(state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/private-mode failures; mock state still works in memory for the session.
  }
}

function addHistory(state, projectId, action, details) {
  state.history.unshift({
    id: `hist-${state.counters.history++}`,
    project_id: projectId,
    actor: actor(),
    action,
    details,
    created_at: now(),
  });
}

function computeConflicts(state, projectId) {
  const groups = {};
  state.recommendations
    .filter((item) => item.project_id === projectId)
    .forEach((item) => {
      const category = item.category || 'general';
      const value = String(item.value ?? item.recommended_value ?? '');
      if (!value) return;
      if (!groups[category]) groups[category] = { category, values: [] };
      const exists = groups[category].values.some((entry) => String(entry.value) === value && String(entry.agent) === String(item.agent || 'Unknown'));
      if (!exists) groups[category].values.push({ agent: item.agent || 'Unknown', value });
    });
  return Object.values(groups).filter((group) => new Set(group.values.map((value) => String(value.value))).size > 1);
}

function computeStats(state, projectId) {
  const decisions = state.decisions.filter((item) => item.project_id === projectId);
  const findings = state.findings.filter((item) => item.project_id === projectId);
  const recommendations = state.recommendations.filter((item) => item.project_id === projectId);
  const verifications = state.verifications.filter((item) => item.project_id === projectId);
  const resolvedFindings = findings.filter((item) => ['resolved', 'closed', 'verified', 'passed'].includes(String(item.status).toLowerCase())).length;
  const done = decisions.length + resolvedFindings + recommendations.filter((item) => ['approved', 'rejected'].includes(String(item.status).toLowerCase())).length;
  const total = decisions.length + findings.length + recommendations.length;
  const latest = verifications[verifications.length - 1];
  return {
    decisions: decisions.length,
    conflicts: computeConflicts(state, projectId).length,
    open_findings: findings.length - resolvedFindings,
    progress: total ? Math.max(5, Math.min(100, Math.round((done / total) * 100))) : 5,
    latest_verification_id: latest?.id ?? null,
  };
}

function seedState() {
  const counters = { project: 100, recommendation: 100, decision: 100, verification: 100, finding: 100, file: 100, run: 100, history: 100 };
  return {
    counters,
    projects: sampleProjects.map((project) => ({
      ...project,
      requirements: Array.isArray(project.requirements) ? project.requirements : [],
      updated_at: project.updated_at || project.created_at || now(),
    })),
    recommendations: sampleRecommendations.map((item) => ({
      ...item,
      project_id: item.project_id || 'proj-aurora',
      status: item.status || 'pending',
    })),
    decisions: sampleDecisions.map((item) => ({ ...item, created_at: item.created_at || now() })),
    verifications: sampleVerifications.map((item, index) => ({
      ...item,
      id: item.id || `ver-${index + 1}`,
      project_id: item.project_id || 'proj-aurora',
      outdated: Boolean(item.outdated),
      passed: Boolean(item.passed),
      log: item.log || '',
      created_at: item.created_at || now(),
      files: Array.isArray(item.files) && item.files.length ? item.files : [{ id: 'file-001', file_name: 'app.config.json', line_count: 128 }],
      findings: Array.isArray(item.findings) ? item.findings : [],
    })),
    findings: sampleFindings.map((item) => ({
      ...item,
      project_id: item.project_id || 'proj-aurora',
      status: item.status || 'open',
      resolution_note: item.resolution_note || '',
    })),
    history: sampleHistory.map((item, index) => ({
      ...item,
      id: item.id || `hist-${index + 1}`,
      project_id: item.project_id || 'proj-aurora',
      created_at: item.created_at || now(),
    })),
  };
}

export function getMockState() {
  const state = loadState() || seedState();
  if (!loadState()) saveState(state);
  return state;
}

function mutate(fn) {
  const state = getMockState();
  const result = fn(state);
  saveState(state);
  return result;
}

export function mockListProjects() {
  return getMockState().projects.map(clone);
}

export function mockCreateProject({ name, description = '', requirements = [] }) {
  return mutate((state) => {
    const timestamp = now();
    const project = {
      id: `proj-${state.counters.project++}`,
      name,
      description,
      requirements: Array.isArray(requirements) ? requirements : [],
      created_at: timestamp,
      updated_at: timestamp,
      actor: actor(),
    };
    state.projects.unshift(project);
    addHistory(state, project.id, 'project.created', `Created ${name}`);
    return clone(project);
  });
}

export function mockGetProject(projectId) {
  const project = getMockState().projects.find((item) => item.id === projectId);
  return project ? clone(project) : null;
}

export function mockUpdateProject(projectId, { name, description = '', requirements = [] }) {
  return mutate((state) => {
    const project = state.projects.find((item) => item.id === projectId);
    if (!project) throw new Error('Project not found');
    project.name = name;
    project.description = description;
    project.requirements = Array.isArray(requirements) ? requirements : [];
    project.updated_at = now();
    project.actor = actor();
    addHistory(state, projectId, 'project.updated', `Updated ${name}`);
    return clone(project);
  });
}

export function mockDeleteProject(projectId) {
  return mutate((state) => {
    const index = state.projects.findIndex((item) => item.id === projectId);
    if (index === -1) throw new Error('Project not found');
    const [project] = state.projects.splice(index, 1);
    state.recommendations = state.recommendations.filter((item) => item.project_id !== projectId);
    state.decisions = state.decisions.filter((item) => item.project_id !== projectId);
    state.verifications = state.verifications.filter((item) => item.project_id !== projectId);
    state.findings = state.findings.filter((item) => item.project_id !== projectId);
    state.history = state.history.filter((item) => item.project_id !== projectId);
    return clone(project);
  });
}

export function mockGetProjectStats(projectId) {
  return computeStats(getMockState(), projectId);
}

export function mockRunAgents(projectId) {
  return mutate((state) => {
    if (!state.projects.some((item) => item.id === projectId)) throw new Error('Project not found');
    const hasRecommendations = state.recommendations.some((item) => item.project_id === projectId);
    if (!hasRecommendations) {
      const templates = [
        { agent: 'Planner', category: 'database', value: 'PostgreSQL', reason: 'Relational integrity fits the approval ledger.' },
        { agent: 'Researcher', category: 'database', value: 'PostgreSQL', reason: 'Existing team expertise and managed backups.' },
        { agent: 'Developer', category: 'database', value: 'SQLite', reason: 'Simpler local proof-of-concept deployment.' },
        { agent: 'Planner', category: 'backend', value: 'FastAPI', reason: 'Typed API boundaries match the verification workflow.' },
        { agent: 'Developer', category: 'testing', value: 'Vitest', reason: 'Fast frontend test runner for the dashboard.' },
      ];
      templates.forEach((template) => {
        state.recommendations.push({
          id: `rec-${state.counters.recommendation++}`,
          project_id: projectId,
          agent: template.agent,
          category: template.category,
          value: template.value,
          reason: template.reason,
          source: 'Mock agent run',
          status: 'pending',
        });
      });
    }
    addHistory(state, projectId, 'agent.run', 'Ran Planner, Researcher, and Developer agents');
    return { run_id: `run-${state.counters.run++}`, mode: 'demo', project_id: projectId };
  });
}

export function mockListRecommendations(projectId) {
  const state = getMockState();
  return {
    items: state.recommendations.filter((item) => item.project_id === projectId).map(clone),
    conflicts: computeConflicts(state, projectId),
  };
}

export function mockUpdateRecommendation(recommendationId, { status, reason = '' }) {
  return mutate((state) => {
    const recommendation = state.recommendations.find((item) => String(item.id) === String(recommendationId));
    if (!recommendation) throw new Error('Recommendation not found');
    recommendation.status = status;
    recommendation.reason = reason || recommendation.reason;
    addHistory(state, recommendation.project_id, `recommendation.${status}`, `Marked ${recommendation.category} as ${status}`);
    return clone(recommendation);
  });
}

export function mockListDecisions(projectId) {
  const state = getMockState();
  return {
    items: state.decisions.filter((item) => item.project_id === projectId).map(clone),
    conflicts: computeConflicts(state, projectId),
  };
}

export function mockCreateDecision(projectId, { category, approved_value }) {
  return mutate((state) => {
    const decision = {
      id: `dec-${state.counters.decision++}`,
      project_id: projectId,
      category,
      approved_value,
      actor: actor(),
      created_at: now(),
    };
    state.decisions.push(decision);
    addHistory(state, projectId, 'decision.approved', `Approved ${category} as ${approved_value}`);
    return clone(decision);
  });
}

export function mockListLatestVerification(projectId) {
  const state = getMockState();
  const verification = state.verifications.filter((item) => item.project_id === projectId).slice(-1)[0];
  if (!verification) return null;
  const findings = state.findings.filter((item) => String(item.verification_id) === String(verification.id)).map(clone);
  return { ...clone(verification), files: clone(verification.files || []), findings };
}

export function mockUploadVerificationFiles(projectId, files) {
  return mutate((state) => {
    const fileList = Array.from(files || []);
    const fileEntries = fileList.map((file, index) => ({
      id: `file-${state.counters.file++}`,
      file_name: file?.name || `config-${index + 1}.json`,
      line_count: Math.max(1, Math.floor((file?.size || 0) / 48)),
    }));
    const verification = {
      id: `ver-${state.counters.verification++}`,
      project_id: projectId,
      outdated: false,
      passed: false,
      log: 'Mock verification completed with findings.',
      created_at: now(),
      files: fileEntries,
      findings: [],
    };
    fileEntries.forEach((file) => {
      const finding = {
        id: `find-${state.counters.finding++}`,
        project_id: projectId,
        verification_id: verification.id,
        file_id: file.id,
        category: 'database',
        expected: 'PostgreSQL',
        actual: 'SQLite',
        line_number: 12,
        snippet: '"database": "sqlite"',
        result: 'mismatch',
        status: 'open',
        resolution_note: '',
      };
      verification.findings.push(finding);
      state.findings.push(finding);
    });
    state.verifications.push(verification);
    addHistory(state, projectId, 'verification.created', `Uploaded ${fileEntries.length} config file${fileEntries.length === 1 ? '' : 's'}`);
    return clone(verification);
  });
}

export function mockUpdateFinding(findingId, { status, resolution_note = '' }) {
  return mutate((state) => {
    const finding = state.findings.find((item) => String(item.id) === String(findingId));
    if (!finding) throw new Error('Finding not found');
    finding.status = status;
    finding.resolution_note = resolution_note;
    if (status === 'resolved') addHistory(state, finding.project_id, 'finding.resolved', `Resolved ${finding.category} finding`);
    return clone(finding);
  });
}

export function mockListHistory(projectId) {
  return getMockState().history.filter((item) => item.project_id === projectId).map(clone);
}
