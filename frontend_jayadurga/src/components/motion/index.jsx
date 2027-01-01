import { useEffect, useMemo, useState } from 'react';
import './motion.css';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function CountUp({ value, suffix = '', duration = 700 }) {
  const target = Number(value);
  const numeric = Number.isFinite(target);
  const [display, setDisplay] = useState(numeric ? target : value);

  useEffect(() => {
    if (!numeric) {
      setDisplay(value);
      return undefined;
    }
    if (prefersReducedMotion()) {
      setDisplay(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, numeric, target, value]);

  if (!numeric) return <>{value}</>;
  return <>{display}{suffix}</>;
}

export function ProgressFill({ percent = 0, label }) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="progress-track motion-progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progress-fill" style={{ width: `${value}%` }} />
    </div>
  );
}

const STATUS_META = {
  approved: { className: 'approved', label: 'Approved' },
  accepted: { className: 'approved', label: 'Approved' },
  resolved: { className: 'approved', label: 'Resolved' },
  verified: { className: 'verified', label: 'Verified' },
  passed: { className: 'verified', label: 'Passed' },
  rejected: { className: 'rejected', label: 'Rejected' },
  declined: { className: 'rejected', label: 'Rejected' },
  conflict: { className: 'conflict', label: 'Conflict' },
  mismatch: { className: 'conflict', label: 'Mismatch' },
  failed: { className: 'conflict', label: 'Failed' },
  error: { className: 'conflict', label: 'Error' },
};

export function StatusBadge({ status, label }) {
  const key = String(status || 'pending').toLowerCase();
  const meta = STATUS_META[key] || { className: 'pending', label: 'Pending' };
  return <span className={`status-chip status-chip--${meta.className}`}>{label || meta.label}</span>;
}

export function EvidenceScanner({ active = false, label = 'Scanning evidence' }) {
  if (!active) return null;
  return (
    <div className="motion-scanner" role="status" aria-live="polite">
      <div className="motion-scanner__beam" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function TerminalLog({ lines = [], title = 'Terminal log' }) {
  const items = useMemo(() => (Array.isArray(lines) ? lines : []), [lines]);
  return (
    <div className="motion-terminal">
      <div className="motion-terminal__title">{title}</div>
      <div className="motion-terminal__body">
        {items.length ? items.map((line, index) => {
          const text = typeof line === 'string' ? line : [line?.time, line?.text || line?.message].filter(Boolean).join('  ');
          return <div className="motion-terminal__line" key={`${text}-${index}`}>{text || '—'}</div>;
        }) : <div className="motion-terminal__line motion-terminal__line--muted">No log entries.</div>}
      </div>
    </div>
  );
}

export function SuccessSeal({ show = false, label = 'Verified' }) {
  if (!show) return null;
  return (
    <div className="motion-seal" role="status" aria-label={label}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 12.5 4.2 4.2L19 7.5" />
      </svg>
      <span>{label}</span>
    </div>
  );
}

const LINK_AGENTS = [
  { key: 'planner', label: 'Planner' },
  { key: 'researcher', label: 'Researcher' },
  { key: 'developer', label: 'Developer' },
];

export function ConnectionLines({ activeAgents = [] }) {
  const active = useMemo(() => new Set((Array.isArray(activeAgents) ? activeAgents : []).map((item) => String(item).toLowerCase())), [activeAgents]);
  return (
    <div className="motion-links" aria-label="Agent connections">
      <svg className="motion-links__svg" viewBox="0 0 260 56" aria-hidden="true">
        <path d="M44 28 H84" className={active.has('planner') || active.has('researcher') ? 'motion-links__line motion-links__line--active' : 'motion-links__line'} />
        <path d="M130 28 H176" className={active.has('researcher') || active.has('developer') ? 'motion-links__line motion-links__line--active' : 'motion-links__line'} />
        <path d="M22 28 C 60 4, 200 4, 238 28" className="motion-links__line motion-links__line--arc" />
      </svg>
      <div className="motion-links__nodes">
        {LINK_AGENTS.map((agent) => (
          <span key={agent.key} className={active.has(agent.key) ? 'motion-links__node motion-links__node--active' : 'motion-links__node'}>
            {agent.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SlidePanel({ open = false, onClose, title = 'Details', children }) {
  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="slide-panel__backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose?.();
    }}>
      <aside className="slide-panel clay-card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="slide-panel__header">
          <div className="slide-panel__title">{title}</div>
          <button className="btn-press btn-secondary btn-small" type="button" onClick={onClose}>Close</button>
        </div>
        <div className="slide-panel__body">{children}</div>
      </aside>
    </div>
  );
}
