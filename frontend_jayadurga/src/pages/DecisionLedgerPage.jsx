import { useCallback, useEffect, useMemo, useState } from 'react';
import { createDecision, listDecisions, listRecommendations, updateRecommendation } from '../api';
import { useProject } from '../components/ProjectContext';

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
    created_at: item.created_at ?? item.createdAt ?? null,
  };
}

function normalizeDecision(item, index) {
  if (!item || typeof item !== 'object') return null;
  const id = item.id ?? item.decision_id ?? `dec-${index}`;
  if (id === undefined || id === null || id === '') return null;
  return {
    ...item,
    id: String(id),
    category: item.category || 'general',
    approved_value: item.approved_value ?? item.value ?? item.approvedValue ?? '',
    actor: item.actor || 'Unknown',
    created_at: item.created_at ?? item.createdAt ?? null,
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

function statusMeta(status) {
  const normalized = String(status || 'pending').toLowerCase();
  if (['approved', 'accepted', 'resolved'].includes(normalized)) return { className: 'approved', label: 'Approved' };
  if (['rejected', 'declined'].includes(normalized)) return { className: 'rejected', label: 'Rejected' };
  if (['conflict', 'mismatch', 'failed', 'error'].includes(normalized)) return { className: 'conflict', label: 'Conflict' };
  if (['verified', 'passed'].includes(normalized)) return { className: 'verified', label: 'Verified' };
  return { className: 'pending', label: 'Pending' };
}

function EmptyLedgerIcon() {
  return (
    <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4h14v16H5z" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </svg>
  );
}

export function DecisionLedgerPage() {
  const { projectId } = useProject();
  const [recommendations, setRecommendations] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [agentFilter, setAgentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [changeValue, setChangeValue] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadLedger = useCallback(async (silent = false) => {
    if (!projectId) {
      setRecommendations([]);
      setDecisions([]);
      setConflicts([]);
      setError('');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const [recommendationPayload, decisionPayload] = await Promise.all([
        listRecommendations(projectId),
        listDecisions(projectId),
      ]);
      setRecommendations(recommendationPayload.items.map((item, index) => normalizeRecommendation(item, index)).filter(Boolean));
      setDecisions(decisionPayload.items.map((item, index) => normalizeDecision(item, index)).filter(Boolean));
      const decisionConflicts = decisionPayload.conflicts.map(normalizeConflict).filter(Boolean);
      const recommendationConflicts = recommendationPayload.conflicts.map(normalizeConflict).filter(Boolean);
      setConflicts(decisionConflicts.length ? decisionConflicts : recommendationConflicts);
    } catch (loadError) {
      setRecommendations([]);
      setDecisions([]);
      setConflicts([]);
      setError(errorMessage(loadError, 'Failed to load decision ledger.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setSelectedId(null);
    setChangeValue('');
    setActionError('');
    loadLedger();
  }, [loadLedger]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const categories = useMemo(() => {
    const set = new Set();
    recommendations.forEach((item) => set.add(item.category));
    decisions.forEach((item) => set.add(item.category));
    conflicts.forEach((item) => set.add(item.category));
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b)));
  }, [recommendations, decisions, conflicts]);

  const agents = useMemo(() => {
    const set = new Set();
    recommendations.forEach((item) => set.add(item.agent));
    conflicts.forEach((conflict) => conflict.values.forEach((value) => set.add(value.agent)));
    return Array.from(set).sort((a, b) => String(a).localeCompare(String(b)));
  }, [recommendations, conflicts]);

  const filteredRecommendations = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recommendations.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (agentFilter !== 'all' && item.agent !== agentFilter) return false;
      if (statusFilter !== 'all' && statusMeta(item.status).className !== statusFilter) return false;
      if (!query) return true;
      return [item.category, item.value, item.reason, item.source, item.agent]
        .map((value) => formatValue(value).toLowerCase())
        .some((value) => value.includes(query));
    });
  }, [recommendations, categoryFilter, agentFilter, statusFilter, search]);

  const filteredConflicts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return conflicts.filter((conflict) => {
      if (categoryFilter !== 'all' && conflict.category !== categoryFilter) return false;
      if (!query) return true;
      return [conflict.category, ...conflict.values.map((value) => `${value.agent} ${value.value}`)]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [conflicts, categoryFilter, search]);

  const selected = recommendations.find((item) => item.id === selectedId) || null;
  const approvedDecisions = decisions.slice(0, 6);

  function selectRecommendation(item) {
    setSelectedId(item.id);
    setChangeValue(formatValue(item.value));
    setActionError('');
  }

  function reviewConflict(conflict) {
    setCategoryFilter(conflict.category);
    const match = recommendations.find((item) => item.category === conflict.category);
    if (match) selectRecommendation(match);
    else setSelectedId(null);
  }

  async function runRecommendationAction(action) {
    if (!selected || actionLoading) return;
    setActionLoading(true);
    setActionError('');
    try {
      await action(selected);
      setNotice('Decision updated.');
      setChangeValue(formatValue(selected.value));
      await loadLedger(true);
    } catch (actionError) {
      setActionError(errorMessage(actionError, 'Decision action failed.'));
    } finally {
      setActionLoading(false);
    }
  }

  function approveRecommendation() {
    return runRecommendationAction(async (recommendation) => {
      await createDecision(projectId, { category: recommendation.category, approved_value: formatValue(recommendation.value) });
      await updateRecommendation(recommendation.id, { status: 'approved', reason: 'Approved via Decision Ledger' });
    });
  }

  function rejectRecommendation() {
    return runRecommendationAction(async (recommendation) => {
      await updateRecommendation(recommendation.id, { status: 'rejected', reason: 'Rejected via Decision Ledger' });
    });
  }

  function changeRecommendation() {
    return runRecommendationAction(async (recommendation) => {
      const nextValue = changeValue.trim();
      if (!nextValue) throw new Error('Enter a new value before saving a change.');
      await createDecision(projectId, { category: recommendation.category, approved_value: nextValue });
      await updateRecommendation(recommendation.id, { status: 'approved', reason: `Changed to ${nextValue}` });
    });
  }

  if (!projectId) {
    return (
      <section className="section-page page-enter">
        <div className="dashboard-header">
          <div>
            <h1 className="section-page__title">Decision Ledger</h1>
            <p className="section-page__copy">Review agent recommendations, resolve conflicts, and record human approvals.</p>
          </div>
        </div>
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyLedgerIcon />
          <h2 className="empty-state__title">No active project</h2>
          <p className="empty-state__copy">Open a project from the dashboard to review its decision ledger.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section-page page-enter">
      <div className="dashboard-header">
        <div>
          <h1 className="section-page__title">Decision Ledger</h1>
          <p className="section-page__copy">Review agent recommendations, resolve conflicts, and record human approvals.</p>
        </div>
        <button className="btn-press btn-secondary" type="button" onClick={() => loadLedger()} disabled={loading}>
          Refresh
        </button>
      </div>

      {notice ? <div className="notice">{notice}</div> : null}

      {filteredConflicts.length ? (
        <div className="conflict-grid stagger">
          {filteredConflicts.map((conflict, index) => (
            <article className="clay-card conflict-card" key={`${conflict.category}-${index}`}>
              <h3 className="conflict-card__title">Conflict: {conflict.category}</h3>
              <div className="conflict-values">
                {conflict.values.map((value, valueIndex) => (
                  <div className="conflict-value" key={`${value.agent}-${valueIndex}`}>
                    <span className="conflict-value__agent">{value.agent}</span>
                    <span className="conflict-value__val">{formatValue(value.value)}</span>
                  </div>
                ))}
              </div>
              <button className="btn-press btn-secondary btn-small" type="button" onClick={() => reviewConflict(conflict)}>
                Review conflict
              </button>
            </article>
          ))}
        </div>
      ) : null}

      {approvedDecisions.length ? (
        <div className="clay-card run-panel">
          <span className="detail-label">Approved decisions</span>
          <div className="approved-strip">
            {approvedDecisions.map((decision) => (
              <span className="chip" key={decision.id}>{decision.category}: {formatValue(decision.approved_value)}</span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="filter-bar">
        <label className="filter-field">
          <span className="filter-field__label">Search</span>
          <input className="filter-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Value, reason, source" />
        </label>
        <label className="filter-field">
          <span className="filter-field__label">Category</span>
          <select className="filter-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-field__label">Agent</span>
          <select className="filter-select" value={agentFilter} onChange={(event) => setAgentFilter(event.target.value)}>
            <option value="all">All agents</option>
            {agents.map((agent) => <option key={agent} value={agent}>{agent}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-field__label">Status</span>
          <select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
      </div>

      {error ? (
        <div className="clay-card error-card">
          <h2 className="error-card__title">Could not load ledger</h2>
          <p className="error-card__copy">{error}</p>
          <button className="btn-press btn-primary" type="button" onClick={() => loadLedger()}>Retry</button>
        </div>
      ) : loading ? (
        <div className="ledger-list stagger">
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
        </div>
      ) : (
        <div className="ledger-layout">
          <div className="ledger-list stagger">
            {filteredRecommendations.length ? filteredRecommendations.map((item) => {
              const status = statusMeta(item.status);
              const isSelected = selected?.id === item.id;
              return (
                <article
                  className={`clay-card ledger-card row-highlight ${isSelected ? 'ledger-card--selected' : ''}`}
                  key={item.id}
                  onClick={() => selectRecommendation(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      selectRecommendation(item);
                    }
                  }}
                >
                  <div className="ledger-card__top">
                    <div>
                      <span className="ledger-card__category">{item.category}</span>
                      <div className="ledger-card__value">{formatValue(item.value)}</div>
                    </div>
                    <span className={`status-chip status-chip--${status.className}`}>{status.label}</span>
                  </div>
                  <div className="ledger-card__meta">
                    <span className="chip">{item.agent}</span>
                    {item.source ? <span className="chip">{item.source}</span> : null}
                  </div>
                </article>
              );
            }) : (
              <div className="clay-card empty-state empty-state--dashboard">
                <EmptyLedgerIcon />
                <h2 className="empty-state__title">No recommendations match</h2>
                <p className="empty-state__copy">Run agents from the Agent Workspace or adjust the filters.</p>
              </div>
            )}
          </div>

          <aside className="clay-card ledger-detail">
            {selected ? (
              <>
                <div>
                  <span className="detail-label">Selected recommendation</span>
                  <h2 className="ledger-card__value" style={{ marginTop: 4 }}>{formatValue(selected.value)}</h2>
                </div>
                <div className="detail-row"><span className="detail-label">Category</span><span className="detail-value">{selected.category}</span></div>
                <div className="detail-row"><span className="detail-label">Agent</span><span className="detail-value">{selected.agent}</span></div>
                <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{statusMeta(selected.status).label}</span></div>
                {selected.source ? <div className="detail-row"><span className="detail-label">Source</span><span className="detail-value">{selected.source}</span></div> : null}
                {selected.reason ? <div className="detail-reason">{selected.reason}</div> : null}
                <label className="detail-change">
                  <span className="filter-field__label">Change value</span>
                  <input className="detail-input" value={changeValue} onChange={(event) => setChangeValue(event.target.value)} placeholder="Enter approved value" />
                </label>
                {actionError ? <div className="error-card__copy">{actionError}</div> : null}
                <div className="detail-actions">
                  <button className="btn-press btn-primary btn-small" type="button" onClick={() => approveRecommendation()} disabled={actionLoading}>
                    Approve
                  </button>
                  <button className="btn-press btn-secondary btn-small" type="button" onClick={() => changeRecommendation()} disabled={actionLoading}>
                    Save change
                  </button>
                  <button className="btn-press btn-danger btn-small" type="button" onClick={() => rejectRecommendation()} disabled={actionLoading}>
                    Reject
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <EmptyLedgerIcon />
                <h2 className="empty-state__title">Select a recommendation</h2>
                <p className="empty-state__copy">Choose a ledger entry to approve, change, or reject it.</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
