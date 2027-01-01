export const sampleProjects = [
  {
    id: 'proj-aurora',
    name: 'Aurora API',
    description: 'Core service API used by the AgentProof verification workflow.',
    requirements: ['FastAPI backend', 'React dashboard', 'Evidence-backed approvals'],
    created_at: '2026-12-28T09:30:00.000Z',
    updated_at: '2026-12-31T16:45:00.000Z',
    actor: 'Member 1',
  },
  {
    id: 'proj-nimbus',
    name: 'Nimbus Config Service',
    description: 'Configuration validation service for generated project manifests.',
    requirements: ['JSON schema checks', 'Audit trail', 'Conflict detection'],
    created_at: '2026-12-30T11:10:00.000Z',
    updated_at: '2026-12-31T18:05:00.000Z',
    actor: 'Member 1',
  },
  {
    id: 'proj-quartz',
    name: 'Quartz Evidence Store',
    description: 'Stores uploaded JSON configs and line-level verification findings.',
    requirements: ['Multipart upload', 'Line-number evidence', 'Finding resolution'],
    created_at: '2026-12-31T08:00:00.000Z',
    updated_at: '2026-12-31T19:20:00.000Z',
    actor: 'Member 1',
  },
];

export const sampleRecommendations = [
  {
    id: 'rec-001',
    project_id: 'proj-aurora',
    agent: 'Planner',
    category: 'database',
    value: 'PostgreSQL',
    reason: 'Relational integrity and JSON support fit the approval ledger.',
    source: 'Architecture plan v3',
    status: 'pending',
  },
  {
    id: 'rec-002',
    project_id: 'proj-aurora',
    agent: 'Researcher',
    category: 'database',
    value: 'PostgreSQL',
    reason: 'Existing team expertise and managed backup options.',
    source: 'Vendor comparison',
    status: 'pending',
  },
  {
    id: 'rec-003',
    project_id: 'proj-aurora',
    agent: 'Developer',
    category: 'database',
    value: 'SQLite',
    reason: 'Simpler local proof-of-concept deployment.',
    source: 'Prototype notes',
    status: 'pending',
  },
];

export const sampleDecisions = [
  {
    id: 'dec-001',
    project_id: 'proj-aurora',
    category: 'backend',
    approved_value: 'FastAPI',
    actor: 'Member 1',
    created_at: '2026-12-31T12:00:00.000Z',
  },
];

export const sampleVerifications = [
  {
    id: 'ver-001',
    project_id: 'proj-aurora',
    outdated: false,
    passed: false,
    log: 'Verification run completed with findings.',
    files: [],
    findings: [],
  },
];

export const sampleFindings = [
  {
    id: 'find-001',
    project_id: 'proj-aurora',
    verification_id: 'ver-001',
    file_id: 'file-001',
    category: 'database',
    expected: 'PostgreSQL',
    actual: 'SQLite',
    line_number: 12,
    snippet: '"database": "sqlite"',
    result: 'mismatch',
    status: 'open',
    resolution_note: '',
  },
];

export const sampleHistory = [
  {
    actor: 'Member 1',
    action: 'project.created',
    details: 'Created Aurora API',
    created_at: '2026-12-28T09:30:00.000Z',
  },
  {
    actor: 'Member 1',
    action: 'decision.approved',
    details: 'Approved backend as FastAPI',
    created_at: '2026-12-31T12:00:00.000Z',
  },
];

export const sampleStats = {
  'proj-aurora': { decisions: 1, conflicts: 1, open_findings: 1, progress: 42, latest_verification_id: 'ver-001' },
  'proj-nimbus': { decisions: 0, conflicts: 0, open_findings: 0, progress: 8, latest_verification_id: null },
  'proj-quartz': { decisions: 0, conflicts: 0, open_findings: 0, progress: 15, latest_verification_id: null },
};
