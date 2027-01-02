import { useCallback, useEffect, useMemo, useState } from 'react';
import { listHistory } from '../api';
import { useProject } from '../components/ProjectContext';

function errorMessage(error, fallback) {
  return error?.message || fallback;
}

function formatDetails(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function normalizeEvent(item, index) {
  if (!item || typeof item !== 'object') return null;
  const id = item.id ?? item.event_id ?? `evt-${index}`;
  if (id === undefined || id === null || id === '') return null;
  return {
    ...item,
    id: String(id),
    actor: item.actor || item.user || 'Unknown',
    action: item.action || item.type || 'event',
    details: formatDetails(item.details ?? item.message ?? item.description ?? ''),
    created_at: item.created_at ?? item.createdAt ?? item.timestamp ?? null,
  };
}

function formatDateTime(value) {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function TimelineIcon({ action }) {
  const common = {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  const normalized = String(action || '').toLowerCase();
  if (normalized.includes('decision')) return <svg {...common}><path d="M5 4h14v16H5z" /><path d="m8 12 3 3 5-6" /></svg>;
  if (normalized.includes('verification') || normalized.includes('finding')) return <svg {...common}><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></svg>;
  if (normalized.includes('agent')) return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></svg>;
  if (normalized.includes('project')) return <svg {...common}><path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2h6A2.5 2.5 0 0 1 20.5 9.5v8A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10Z" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
}

function EmptyHistoryIcon() {
  return (
    <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function AuditHistoryPage() {
  const { projectId } = useProject();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('all');

  const loadHistory = useCallback(async (silent = false) => {
    if (!projectId) {
      setEvents([]);
      setError('');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const payload = await listHistory(projectId);
      setEvents(payload.map((item, index) => normalizeEvent(item, index)).filter(Boolean));
    } catch (loadError) {
      setEvents([]);
      setError(errorMessage(loadError, 'Failed to load audit history.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setSearch('');
    setActionFilter('all');
    setActorFilter('all');
    loadHistory();
  }, [loadHistory]);

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      const validA = Number.isNaN(timeA) ? 0 : timeA;
      const validB = Number.isNaN(timeB) ? 0 : timeB;
      return validB - validA;
    });
  }, [events]);

  const actions = useMemo(() => Array.from(new Set(sortedEvents.map((event) => event.action))).sort((a, b) => String(a).localeCompare(String(b))), [sortedEvents]);
  const actors = useMemo(() => Array.from(new Set(sortedEvents.map((event) => event.actor))).sort((a, b) => String(a).localeCompare(String(b))), [sortedEvents]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sortedEvents.filter((event) => {
      if (actionFilter !== 'all' && event.action !== actionFilter) return false;
      if (actorFilter !== 'all' && event.actor !== actorFilter) return false;
      if (!query) return true;
      return [event.action, event.actor, event.details].map((value) => String(value || '').toLowerCase()).some((value) => value.includes(query));
    });
  }, [sortedEvents, search, actionFilter, actorFilter]);

  if (!projectId) {
    return (
      <section className="section-page page-enter">
        <div className="dashboard-header">
          <div>
            <h1 className="section-page__title">Audit History</h1>
            <p className="section-page__copy">Trace project, agent, decision, verification, and finding events in chronological order.</p>
          </div>
        </div>
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyHistoryIcon />
          <h2 className="empty-state__title">No active project</h2>
          <p className="empty-state__copy">Open a project from the dashboard to inspect its audit timeline.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section-page page-enter">
      <div className="dashboard-header">
        <div>
          <h1 className="section-page__title">Audit History</h1>
          <p className="section-page__copy">Trace project, agent, decision, verification, and finding events in chronological order.</p>
        </div>
        <button className="btn-press btn-secondary" type="button" onClick={() => loadHistory()} disabled={loading}>
          Refresh
        </button>
      </div>

      <div className="filter-bar">
        <label className="filter-field">
          <span className="filter-field__label">Search</span>
          <input className="filter-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Action, actor, details" />
        </label>
        <label className="filter-field">
          <span className="filter-field__label">Action</span>
          <select className="filter-select" value={actionFilter} onChange={(event) => setActionFilter(event.target.value)}>
            <option value="all">All actions</option>
            {actions.map((action) => <option key={action} value={action}>{action}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span className="filter-field__label">Actor</span>
          <select className="filter-select" value={actorFilter} onChange={(event) => setActorFilter(event.target.value)}>
            <option value="all">All actors</option>
            {actors.map((actor) => <option key={actor} value={actor}>{actor}</option>)}
          </select>
        </label>
      </div>

      {error ? (
        <div className="clay-card error-card">
          <h2 className="error-card__title">Could not load audit history</h2>
          <p className="error-card__copy">{error}</p>
          <button className="btn-press btn-primary" type="button" onClick={() => loadHistory()}>Retry</button>
        </div>
      ) : loading ? (
        <div className="timeline stagger">
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
        </div>
      ) : filteredEvents.length ? (
        <div className="timeline stagger">
          {filteredEvents.map((event) => (
            <div className="timeline-item" key={event.id}>
              <div className="timeline-dot"><TimelineIcon action={event.action} /></div>
              <article className="clay-card timeline-card">
                <div className="timeline-card__top">
                  <div>
                    <span className="chip">{event.action}</span>
                    <span className="timeline-actor" style={{ marginLeft: 8 }}>{event.actor}</span>
                  </div>
                  <span className="timeline-time">{formatDateTime(event.created_at)}</span>
                </div>
                {event.details ? <p className="timeline-details">{event.details}</p> : null}
              </article>
            </div>
          ))}
        </div>
      ) : (
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyHistoryIcon />
          <h2 className="empty-state__title">No audit events</h2>
          <p className="empty-state__copy">Project, agent, decision, verification, and finding activity will appear here.</p>
        </div>
      )}
    </section>
  );
}
