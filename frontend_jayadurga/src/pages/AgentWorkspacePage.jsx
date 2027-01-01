import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listRecommendations, runProjectAgents } from '../api';
import { useProject } from '../components/ProjectContext';
import { ConnectionLines, EvidenceScanner, StatusBadge } from '../components/motion';

const AGENTS = [
  { key: 'planner', label: 'Planner' },
  { key: 'researcher', label: 'Researcher' },
  { key: 'developer', label: 'Developer' },
];

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  conflict: 'Conflict',
  verified: 'Verified',
};

const STATUS_ORDER = ['pending', 'approved', 'rejected', 'conflict', 'verified'];

function AgentIcon({ name }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  if (name === 'planner') {
    return <svg {...common}><rect x="5" y="4.5" width="14" height="16" rx="2" /><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6" /></svg>;
  }
  if (name === 'researcher') {
    return <svg {...common}><circle cx="10.5" cy="10.5" r="6" /><path d="m15.5 15.5 4 4" /></svg>;
  }
  return <svg {...common}><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg>;
}

function errorMessage(error, fallback) {
  return error?.message || fallback;
}

function formatValue(value) {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function normalizeRecommendation(item, index) {
  if (!item || typeof item !== 'object') return null;
  const id = item.id ?? item.recommendation_id ?? item.uid ?? `rec-${index}`;
  if (id === undefined || id === null || id === '') return null;
  return {
    ...item,
    id: String(id),
    agent: String(item.agent || item.agent_name || 'Unknown').trim() || 'Unknown',
    category: item.category || 'general',
    value: item.value ?? item.recommended_value ?? '',
    reason: item.reason || item.rationale || '',
    source: item.source || '',
    status: item.status || 'pending',
  };
}

function normalizeConflict(conflict) {
  if (!conflict || typeof conflict !== 'object') return null;
  const rawValues = Array.isArray(conflict.values) ? conflict.values : [];
  const values = rawValues
    .map((value) => {
      if (typeof value === 'string') return { agent: 'Unknown', value };
      if (!value || typeof value !== 'object') return null;
      return {
        agent: value.agent || value.agent_name || 'Unknown',
        value: value.value ?? value.recommended_value ?? '',
      };
    })
    .filter((value) => value && value.value !== undefined && value.value !== null && value.value !== '');
  if (!values.length) return null;
  return {
    category: conflict.category || 'general',
    values,
  };
}

function normalizeRunInfo(result) {
  const source = result?.run && typeof result.run === 'object' ? result.run : result;
  return {
    run_id: source?.run_id ?? source?.id ?? source?.runId ?? null,
    mode: source?.mode ?? source?.run_mode ?? null,
  };
}

function statusMeta(status) {
  const normalized = String(status || 'pending').toLowerCase();
  if (['approved', 'accepted', 'resolved'].includes(normalized)) return { className: 'approved', label: 'Approved' };
  if (['rejected', 'declined'].includes(normalized)) return { className: 'rejected', label: 'Rejected' };
  if (['conflict', 'mismatch', 'failed', 'error'].includes(normalized)) return { className: 'conflict', label: 'Conflict' };
  if (['verified', 'passed'].includes(normalized)) return { className: 'verified', label: 'Verified' };
  return { className: 'pending', label: 'Pending' };
}

function RecommendationItem({ item }) {
  return (
    <div className="recommendation-item">
      <div className="recommendation-item__top">
        <span className="recommendation-item__category">{item.category}</span>
        <StatusBadge status={item.status} />
      </div>
      <div className="recommendation-item__value">{formatValue(item.value)}</div>
      {item.reason ? <p className="recommendation-item__reason">{item.reason}</p> : null}
      {item.source ? <p className="recommendation-item__source">Source: {item.source}</p> : null}
    </div>
  );
}

function AgentCard({ agent, items }) {
  const counts = items.reduce((acc, item) => {
    const key = statusMeta(item.status).className;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const visibleItems = items.slice(0, 4);
  const remaining = Math.max(0, items.length - visibleItems.length);

  return (
    <article className={`clay-card agent-card agent-card--${agent.key}`}>
      <div className="agent-card__header">
        <h3 className="agent-card__title">
          <span className="agent-card__icon"><AgentIcon name={agent.key} /></span>
          {agent.label}
        </h3>
        <span className="agent-card__count">{items.length}</span>
      </div>
      <div className="agent-card__summary">
        {STATUS_ORDER.map((key) => counts[key] ? (
          <span className="chip" key={key}>{STATUS_LABELS[key]} {counts[key]}</span>
        ) : null)}
        {!items.length ? <span className="chip">No recommendations</span> : null}
      </div>
      {visibleItems.length ? (
        <div className="recommendation-list">
          {visibleItems.map((item) => <RecommendationItem key={item.id} item={item} />)}
          {remaining ? <span className="chip">+{remaining} more</span> : null}
        </div>
      ) : (
        <p className="agent-card__empty">Run agents to generate {agent.label} recommendations for this project.</p>
      )}
    </article>
  );
}

function EmptyWorkspaceIcon() {
  return (
    <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15.5 15.5 4 4M8 10.5h5M10.5 8v5" />
    </svg>
  );
}

export function AgentWorkspacePage() {
  const { projectId } = useProject();
  const [recommendations, setRecommendations] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [runInfo, setRunInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRecommendations = useCallback(async (silent = false) => {
    if (!projectId) {
      setRecommendations([]);
      setConflicts([]);
      setRunInfo(null);
      setError('');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const payload = await listRecommendations(projectId);
      setRecommendations(payload.items.map((item, index) => normalizeRecommendation(item, index)).filter(Boolean));
      setConflicts(payload.conflicts.map(normalizeConflict).filter(Boolean));
    } catch (loadError) {
      setRecommendations([]);
      setConflicts([]);
      setError(errorMessage(loadError, 'Failed to load recommendations.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setRunInfo(null);
    setNotice('');
    loadRecommendations();
  }, [loadRecommendations]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const agentGroups = useMemo(() => {
    const groups = { planner: [], researcher: [], developer: [] };
    recommendations.forEach((item) => {
      const key = String(item.agent || '').trim().toLowerCase();
      if (groups[key]) groups[key].push(item);
    });
    return groups;
  }, [recommendations]);

  const activeAgents = useMemo(() => AGENTS.filter((agent) => running || agentGroups[agent.key].length > 0).map((agent) => agent.key), [agentGroups, running]);

  const modeText = String(runInfo?.mode || '').toLowerCase();
  const isDemoMode = modeText.includes('demo') || modeText.includes('mock') || modeText.includes('sample');

  async function runAgents() {
    if (!projectId || running) return;
    setRunning(true);
    setError('');
    setNotice('');
    try {
      const result = await runProjectAgents(projectId);
      const info = normalizeRunInfo(result);
      setRunInfo(info);
      setNotice(info.run_id ? `Agent run ${info.run_id} finished.` : 'Agent run finished.');
      await loadRecommendations(true);
    } catch (runError) {
      setError(errorMessage(runError, 'Agent run failed.'));
    } finally {
      setRunning(false);
    }
  }

  if (!projectId) {
    return (
      <section className="section-page page-enter">
        <div className="dashboard-header">
          <div>
            <h1 className="section-page__title">Agent Workspace</h1>
            <p className="section-page__copy">Run Planner, Researcher, and Developer agents for the active project and inspect their recommendations.</p>
          </div>
          <Link className="btn-press btn-primary" to="/">Open Dashboard</Link>
        </div>
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyWorkspaceIcon />
          <h2 className="empty-state__title">No active project</h2>
          <p className="empty-state__copy">Open a project from the dashboard to run agents and review recommendations.</p>
          <Link className="btn-press btn-primary" to="/">Go to Dashboard</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section-page page-enter">
      <div className="dashboard-header">
        <div>
          <h1 className="section-page__title">Agent Workspace</h1>
          <p className="section-page__copy">Run Planner, Researcher, and Developer agents for the active project and inspect their recommendations.</p>
        </div>
        <div className="dashboard-header__actions">
          <button className="btn-press btn-secondary" type="button" onClick={() => loadRecommendations()} disabled={loading || running}>
            Refresh
          </button>
          <button className="btn-press btn-primary" type="button" onClick={runAgents} disabled={loading || running}>
            {running ? 'Running…' : 'Run agents'}
          </button>
        </div>
      </div>

      {notice ? <div className="notice">{notice}</div> : null}

      <div className="clay-card run-panel">
        <div className="run-panel__top">
          <div>
            <h2 className="run-panel__title">Agent run</h2>
            <p className="run-panel__copy">Recommendations are grouped by agent so conflicts and approvals can be reviewed in the Decision Ledger.</p>
          </div>
        </div>
        <div className="run-meta">
          {runInfo?.run_id ? <span className="chip">Run {runInfo.run_id}</span> : null}
          {runInfo?.mode ? <span className="mode-badge">Mode {runInfo.mode}</span> : null}
          {isDemoMode ? <span className="demo-badge">Demo mode</span> : null}
          {conflicts.length ? <Link className="chip" to="/decisions">Review {conflicts.length} conflicts</Link> : null}
        </div>
        <ConnectionLines activeAgents={activeAgents} />
      </div>

      <EvidenceScanner active={running} label="Running agents" />

      {error ? (
        <div className="clay-card error-card">
          <h2 className="error-card__title">Agent workspace error</h2>
          <p className="error-card__copy">{error}</p>
          <button className="btn-press btn-primary" type="button" onClick={() => loadRecommendations()}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="agent-grid stagger">
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
        </div>
      ) : recommendations.length === 0 ? (
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyWorkspaceIcon />
          <h2 className="empty-state__title">No recommendations yet</h2>
          <p className="empty-state__copy">Run the agents to generate Planner, Researcher, and Developer recommendations for this project.</p>
          <button className="btn-press btn-primary" type="button" onClick={runAgents} disabled={running}>
            {running ? 'Running…' : 'Run agents'}
          </button>
        </div>
      ) : (
        <div className="agent-grid stagger">
          {AGENTS.map((agent) => (
            <AgentCard key={agent.key} agent={agent} items={agentGroups[agent.key]} />
          ))}
        </div>
      )}
    </section>
  );
}
