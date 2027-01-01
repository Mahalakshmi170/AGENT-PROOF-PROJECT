import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProject, deleteProject, getProjectStats, listProjects, updateProject } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { useProject } from '../components/ProjectContext';
import { CountUp, ProgressFill } from '../components/motion';

function toRequirementsArray(requirements) {
  if (Array.isArray(requirements)) {
    return requirements.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof requirements === 'string') {
    return requirements.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizeProject(project) {
  if (!project || typeof project !== 'object') return null;
  const id = project.id ?? project.project_id;
  if (id === undefined || id === null || id === '') return null;
  return {
    ...project,
    id: String(id),
    name: project.name || 'Untitled project',
    description: project.description || '',
    requirements: toRequirementsArray(project.requirements),
    created_at: project.created_at ?? project.createdAt ?? null,
    updated_at: project.updated_at ?? project.updatedAt ?? project.created_at ?? project.createdAt ?? null,
  };
}

function normalizeStats(stats) {
  const source = stats && typeof stats === 'object' ? stats : {};
  const progress = Number(source.progress ?? source.completion ?? 0);
  return {
    decisions: Number(source.decisions ?? 0) || 0,
    conflicts: Number(source.conflicts ?? 0) || 0,
    openFindings: Number(source.open_findings ?? source.openFindings ?? 0) || 0,
    progress: Math.max(0, Math.min(100, Number.isFinite(progress) ? Math.round(progress) : 0)),
    latestVerificationId: source.latest_verification_id ?? source.latestVerificationId ?? null,
  };
}

function formatDate(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function errorMessage(error, fallback) {
  return error?.message || fallback;
}

function StatCard({ label, value, hint, loading }) {
  if (loading) return <div className="clay-card stat-card skeleton skeleton-stat" />;
  return (
    <div className="clay-card stat-card">
      <span className="stat-card__label">{label}</span>
      <span className="stat-card__value">{value}</span>
      {hint ? <div className="stat-card__hint">{hint}</div> : null}
    </div>
  );
}

function EmptyProjectsIcon() {
  return (
    <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2h6A2.5 2.5 0 0 1 20.5 9.5v8A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10Z" />
      <path d="M12 10v6M9 13h6" />
    </svg>
  );
}

function ProjectCard({ project, stats, isActive, onOpen, onEdit, onDelete }) {
  const requirements = project.requirements.slice(0, 3);
  const extraRequirements = Math.max(0, project.requirements.length - requirements.length);
  const hasStats = Boolean(stats);
  const progress = hasStats ? stats.progress : 0;

  return (
    <article className="clay-card project-card row-highlight">
      <div className="project-card__top">
        <h3 className="project-card__name">{project.name}</h3>
        {isActive ? <span className="chip">Active</span> : null}
      </div>
      <p className="project-card__desc">{project.description || 'No description provided.'}</p>
      <div className="project-card__meta">
        {requirements.length ? requirements.map((requirement, index) => (
          <span className="chip" key={`${requirement}-${index}`}>{requirement}</span>
        )) : <span className="chip">No requirements</span>}
        {extraRequirements ? <span className="chip">+{extraRequirements} more</span> : null}
      </div>
      <div className="project-card__stats">
        <div className="project-stat"><span className="project-stat__label">Decisions</span><span className="project-stat__value">{hasStats ? stats.decisions : '—'}</span></div>
        <div className="project-stat"><span className="project-stat__label">Conflicts</span><span className="project-stat__value">{hasStats ? stats.conflicts : '—'}</span></div>
        <div className="project-stat"><span className="project-stat__label">Open</span><span className="project-stat__value">{hasStats ? stats.openFindings : '—'}</span></div>
        <div className="project-stat"><span className="project-stat__label">Progress</span><span className="project-stat__value">{hasStats ? `${stats.progress}%` : '—'}</span></div>
      </div>
      <ProgressFill percent={progress} label={`${project.name} progress`} />
      <div className="project-card__meta">
        <span className="chip">Updated {formatDate(project.updated_at)}</span>
      </div>
      <div className="project-actions">
        <button className="btn-press btn-primary btn-small" type="button" onClick={() => onOpen(project)}>Open</button>
        <button className="btn-press btn-secondary btn-small" type="button" onClick={() => onEdit(project)}>Edit</button>
        <button className="btn-press btn-danger btn-small" type="button" onClick={() => onDelete(project)}>Delete</button>
      </div>
    </article>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { projectId, setProjectId, clearProject } = useProject();
  const [projects, setProjects] = useState([]);
  const [statsById, setStatsById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formProject, setFormProject] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadProjects = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const payload = await listProjects();
      const normalized = payload.map(normalizeProject).filter(Boolean);
      setProjects(normalized);
      const results = await Promise.allSettled(normalized.map((project) => getProjectStats(project.id)));
      const nextStats = {};
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') nextStats[normalized[index].id] = normalizeStats(result.value);
      });
      setStatsById(nextStats);
    } catch (loadError) {
      setProjects([]);
      setStatsById({});
      setError(errorMessage(loadError, 'Failed to load projects.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const aggregateStats = useMemo(() => {
    const totals = { projects: projects.length, decisions: 0, conflicts: 0, openFindings: 0, progress: 0, progressCount: 0 };
    projects.forEach((project) => {
      const stats = statsById[project.id];
      if (!stats) return;
      totals.decisions += stats.decisions;
      totals.conflicts += stats.conflicts;
      totals.openFindings += stats.openFindings;
      totals.progress += stats.progress;
      totals.progressCount += 1;
    });
    totals.progress = totals.progressCount ? Math.round(totals.progress / totals.progressCount) : 0;
    return totals;
  }, [projects, statsById]);

  function openCreate() {
    setFormProject(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(project) {
    setFormProject(project);
    setFormError('');
    setFormOpen(true);
  }

  function closeForm() {
    if (formSubmitting) return;
    setFormOpen(false);
    setFormProject(null);
    setFormError('');
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (formProject?.id) await updateProject(formProject.id, payload);
      else await createProject(payload);
      setNotice(formProject ? 'Project updated.' : 'Project created.');
      setFormOpen(false);
      setFormProject(null);
      await loadProjects(true);
    } catch (submitError) {
      setFormError(errorMessage(submitError, 'Could not save project.'));
    } finally {
      setFormSubmitting(false);
    }
  }

  function openDelete(project) {
    setDeleteTarget(project);
    setDeleteError('');
    setDeleteOpen(true);
  }

  function closeDelete() {
    if (deleteLoading) return;
    setDeleteOpen(false);
    setDeleteTarget(null);
    setDeleteError('');
  }

  async function handleDelete() {
    if (!deleteTarget?.id) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteProject(deleteTarget.id);
      if (projectId === deleteTarget.id) clearProject();
      setNotice('Project deleted.');
      setDeleteOpen(false);
      setDeleteTarget(null);
      await loadProjects(true);
    } catch (deleteProjectError) {
      setDeleteError(errorMessage(deleteProjectError, 'Could not delete project.'));
    } finally {
      setDeleteLoading(false);
    }
  }

  function openProject(project) {
    setProjectId(project.id);
    navigate('/agents');
  }

  return (
    <section className="section-page page-enter">
      <div className="dashboard-header">
        <div>
          <h1 className="section-page__title">Dashboard</h1>
          <p className="section-page__copy">Create projects, review verification stats, and open a workspace for agent recommendations.</p>
        </div>
        <div className="dashboard-header__actions">
          <button className="btn-press btn-secondary" type="button" onClick={() => loadProjects()} disabled={loading}>
            Refresh
          </button>
          <button className="btn-press btn-primary" type="button" onClick={openCreate}>
            New project
          </button>
        </div>
      </div>

      {notice ? <div className="notice">{notice}</div> : null}

      <div className="stat-grid stagger">
        <StatCard label="Projects" value={<CountUp value={aggregateStats.projects} />} hint="Registered workspaces" loading={loading} />
        <StatCard label="Decisions" value={<CountUp value={aggregateStats.decisions} />} hint="Approved categories" loading={loading} />
        <StatCard label="Conflicts" value={<CountUp value={aggregateStats.conflicts} />} hint="Agent disagreements" loading={loading} />
        <StatCard label="Open findings" value={<CountUp value={aggregateStats.openFindings} />} hint="Verification issues" loading={loading} />
        <StatCard label="Avg progress" value={<CountUp value={aggregateStats.progress} suffix="%" />} hint="Across loaded projects" loading={loading} />
      </div>

      {error ? (
        <div className="clay-card error-card">
          <h2 className="error-card__title">Could not load projects</h2>
          <p className="error-card__copy">{error}</p>
          <button className="btn-press btn-primary" type="button" onClick={() => loadProjects()}>
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="project-grid stagger">
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
        </div>
      ) : error ? null : projects.length === 0 ? (
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyProjectsIcon />
          <h2 className="empty-state__title">No projects yet</h2>
          <p className="empty-state__copy">Create a project to run Planner, Researcher, and Developer agents, then verify their recommendations against your configs.</p>
          <button className="btn-press btn-primary" type="button" onClick={openCreate}>Create project</button>
        </div>
      ) : (
        <div className="project-grid stagger">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              stats={statsById[project.id]}
              isActive={projectId === project.id}
              onOpen={openProject}
              onEdit={openEdit}
              onDelete={openDelete}
            />
          ))}
        </div>
      )}

      {formOpen ? (
        <ProjectFormModal
          open={formOpen}
          project={formProject}
          submitting={formSubmitting}
          error={formError}
          onClose={closeForm}
          onSubmit={handleFormSubmit}
        />
      ) : null}
      {deleteOpen ? (
        <ConfirmDialog
          open={deleteOpen}
          title="Delete project"
          copy={deleteTarget ? `Delete "${deleteTarget.name}"? This removes the project and its workspace data.` : 'Delete this project?'}
          confirmLabel="Delete project"
          danger
          loading={deleteLoading}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={closeDelete}
        />
      ) : null}
    </section>
  );
}
