import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listLatestVerification, updateFinding, uploadVerificationFiles } from '../api';
import { useProject } from '../components/ProjectContext';
import { EvidenceScanner, SlidePanel, SuccessSeal, TerminalLog } from '../components/motion';

function errorMessage(error, fallback) {
  return error?.message || fallback;
}

function formatValue(value) {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function formatDate(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function normalizeVerification(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.verification === null) return null;
  const source = payload.verification && typeof payload.verification === 'object' ? payload.verification : payload;
  const hasContent = source.id || source.verification_id || source.log || Array.isArray(source.files) || Array.isArray(source.findings);
  if (!hasContent) return null;
  return {
    ...source,
    id: String(source.id ?? source.verification_id ?? ''),
    outdated: Boolean(source.outdated),
    passed: Boolean(source.passed),
    log: source.log || '',
    created_at: source.created_at ?? source.createdAt ?? null,
    files: Array.isArray(source.files) ? source.files : [],
    findings: Array.isArray(source.findings) ? source.findings : [],
  };
}

function normalizeFinding(item, index) {
  if (!item || typeof item !== 'object') return null;
  const id = item.id ?? item.finding_id ?? `find-${index}`;
  if (id === undefined || id === null || id === '') return null;
  return {
    ...item,
    id: String(id),
    file_id: item.file_id ?? item.fileId ?? null,
    category: item.category || 'general',
    expected: item.expected ?? '',
    actual: item.actual ?? '',
    line_number: item.line_number ?? item.lineNumber ?? null,
    snippet: item.snippet || '',
    result: item.result || 'unknown',
    status: item.status || 'open',
    resolution_note: item.resolution_note || item.resolutionNote || '',
    filename: item.filename || item.file_name || item.name || '',
  };
}

function findingStatusMeta(status) {
  const normalized = String(status || 'open').toLowerCase();
  if (['passed', 'verified'].includes(normalized)) return { className: 'verified', label: 'Passed' };
  if (['resolved', 'closed'].includes(normalized)) return { className: 'verified', label: 'Resolved' };
  if (['mismatch', 'failed', 'error', 'conflict'].includes(normalized)) return { className: 'conflict', label: 'Mismatch' };
  return { className: 'pending', label: 'Open' };
}

function resultMeta(result) {
  const normalized = String(result || 'unknown').toLowerCase();
  if (['mismatch', 'failed', 'error', 'conflict'].includes(normalized)) return { className: 'conflict', label: normalized };
  if (['pass', 'passed', 'verified', 'ok', 'match'].includes(normalized)) return { className: 'verified', label: normalized };
  return { className: 'default', label: normalized || 'unknown' };
}

function EmptyVerificationIcon() {
  return (
    <svg className="empty-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
    </svg>
  );
}

export function VerificationCenterPage() {
  const { projectId } = useProject();
  const fileInputRef = useRef(null);
  const [verification, setVerification] = useState(null);
  const [files, setFiles] = useState([]);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [logOpen, setLogOpen] = useState(false);

  const loadVerification = useCallback(async (silent = false) => {
    if (!projectId) {
      setVerification(null);
      setError('');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const payload = await listLatestVerification(projectId);
      setVerification(normalizeVerification(payload));
    } catch (loadError) {
      setVerification(null);
      if (loadError?.status === 404) setError('');
      else setError(errorMessage(loadError, 'Failed to load verification.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setFiles([]);
    setResolutionNotes({});
    loadVerification();
  }, [loadVerification]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const fileNames = useMemo(() => {
    const map = {};
    (verification?.files || []).forEach((file) => {
      const id = file?.id ?? file?.file_id;
      if (id !== undefined && id !== null) map[String(id)] = file.filename || file.file_name || file.name || 'Uploaded file';
    });
    return map;
  }, [verification]);

  const findings = useMemo(() => {
    return (verification?.findings || [])
      .map((item, index) => normalizeFinding(item, index))
      .filter(Boolean)
      .sort((a, b) => {
        const fileA = fileNames[String(a.file_id)] || '';
        const fileB = fileNames[String(b.file_id)] || '';
        if (fileA !== fileB) return fileA.localeCompare(fileB);
        return (Number(a.line_number) || 0) - (Number(b.line_number) || 0);
      });
  }, [verification, fileNames]);

  const openFindings = findings.filter((finding) => !['resolved', 'closed', 'verified', 'passed'].includes(String(finding.status).toLowerCase())).length;

  const logLines = useMemo(() => {
    const log = verification?.log;
    if (!log) return [];
    const entries = Array.isArray(log) ? log : [log];
    return entries.map((entry) => {
      if (typeof entry === 'string') return entry;
      const actor = entry?.actor ? `${entry.actor}: ` : '';
      const action = entry?.action || 'event';
      const files = Array.isArray(entry?.files) && entry.files.length ? ` files=${entry.files.join(', ')}` : '';
      const summary = entry?.summary ? ` ${JSON.stringify(entry.summary)}` : '';
      return `${actor}${action}${summary}${files}`;
    });
  }, [verification]);

  function handleFileChange(event) {
    setFiles(Array.from(event.target.files || []));
    setError('');
  }

  async function handleUpload() {
    if (!projectId || uploading) return;
    if (!files.length) {
      setError('Choose at least one JSON config file.');
      return;
    }
    const valid = files.every((file) => /\.json$/i.test(file.name));
    if (!valid) {
      setError('Upload JSON config files only.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const result = await uploadVerificationFiles(projectId, files);
      const next = normalizeVerification(result);
      if (next) setVerification(next);
      else await loadVerification(true);
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setNotice('Verification uploaded.');
    } catch (uploadError) {
      setError(errorMessage(uploadError, 'Verification upload failed.'));
    } finally {
      setUploading(false);
    }
  }

  function setResolutionNote(findingId, value) {
    setResolutionNotes((current) => ({ ...current, [findingId]: value }));
  }

  async function resolveFinding(finding) {
    if (resolvingId) return;
    const note = String(resolutionNotes[finding.id] || '').trim();
    if (!note) {
      setError('Add a resolution note before marking this finding resolved.');
      return;
    }
    setResolvingId(finding.id);
    setError('');
    try {
      const updated = await updateFinding(finding.id, { status: 'resolved', resolution_note: note });
      const merged = updated && typeof updated === 'object'
        ? { ...finding, ...updated, status: 'resolved', resolution_note: note }
        : { ...finding, status: 'resolved', resolution_note: note };
      setVerification((current) => current ? {
        ...current,
        findings: (current.findings || []).map((item) => String(item.id) === String(finding.id) ? merged : item),
      } : current);
      setResolutionNotes((current) => ({ ...current, [finding.id]: '' }));
      setNotice('Finding resolved.');
    } catch (resolveError) {
      setError(errorMessage(resolveError, 'Could not resolve finding.'));
    } finally {
      setResolvingId(null);
    }
  }

  if (!projectId) {
    return (
      <section className="section-page page-enter">
        <div className="dashboard-header">
          <div>
            <h1 className="section-page__title">Verification Center</h1>
            <p className="section-page__copy">Upload JSON config files and inspect evidence with file names, line numbers, snippets, and resolution state.</p>
          </div>
        </div>
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyVerificationIcon />
          <h2 className="empty-state__title">No active project</h2>
          <p className="empty-state__copy">Open a project from the dashboard to upload configs and review verification evidence.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section-page page-enter">
      <div className="dashboard-header">
        <div>
          <h1 className="section-page__title">Verification Center</h1>
          <p className="section-page__copy">Upload JSON config files and inspect evidence with file names, line numbers, snippets, and resolution state.</p>
        </div>
        <button className="btn-press btn-secondary" type="button" onClick={() => loadVerification()} disabled={loading || uploading}>
          Refresh
        </button>
      </div>

      {notice ? <div className="notice">{notice}</div> : null}

      <div className="clay-card upload-panel">
        <div>
          <h2 className="run-panel__title">Upload config files</h2>
          <p className="run-panel__copy">Select one or more JSON files to run verification against the active project's approved decisions.</p>
        </div>
        <div className="upload-row">
          <input
            ref={fileInputRef}
            className="filter-input upload-input"
            type="file"
            accept=".json,application/json"
            multiple
            onChange={handleFileChange}
          />
          <button className="btn-press btn-primary" type="button" onClick={handleUpload} disabled={uploading || !files.length}>
            {uploading ? 'Uploading…' : 'Run verification'}
          </button>
        </div>
        {files.length ? (
          <div className="approved-strip">
            {files.map((file) => <span className="chip" key={`${file.name}-${file.size}`}>{file.name}</span>)}
          </div>
        ) : null}
        <EvidenceScanner active={uploading || loading} label={uploading ? 'Verifying uploads' : 'Loading verification'} />
      </div>

      {error ? (
        <div className="clay-card error-card">
          <h2 className="error-card__title">Verification error</h2>
          <p className="error-card__copy">{error}</p>
          <button className="btn-press btn-primary" type="button" onClick={() => loadVerification()}>Retry</button>
        </div>
      ) : null}

      {loading ? (
        <div className="finding-list stagger">
          <div className="clay-card skeleton skeleton-card" />
          <div className="clay-card skeleton skeleton-card" />
        </div>
      ) : verification ? (
        <>
          <div className="verification-summary stagger">
            <div className={`summary-chip ${verification.passed ? 'summary-chip--pass' : 'summary-chip--fail'}`}>{verification.passed ? 'Passed' : 'Findings detected'}</div>
            <div className={`summary-chip ${verification.outdated ? 'summary-chip--warn' : 'summary-chip--pass'}`}>{verification.outdated ? 'Outdated decisions' : 'Current decisions'}</div>
            <div className="summary-chip">Files {verification.files.length}</div>
            <div className="summary-chip">Open findings {openFindings}</div>
            <SuccessSeal show={verification.passed} label="Verified" />
          </div>

          {logLines.length ? (
            <div className="verification-log">
              <TerminalLog lines={logLines} title="Verification log" />
              <button className="btn-press btn-secondary btn-small" type="button" onClick={() => setLogOpen(true)}>Open log panel</button>
            </div>
          ) : null}
          {verification.created_at ? <div className="timeline-time">Latest run {formatDate(verification.created_at)}</div> : null}

          {findings.length ? (
            <div className="finding-list stagger">
              {findings.map((finding) => {
                const status = findingStatusMeta(finding.status);
                const result = resultMeta(finding.result);
                const fileName = finding.filename || fileNames[String(finding.file_id)] || finding.file_name || 'Unknown file';
                const isResolved = ['resolved', 'closed', 'verified', 'passed'].includes(String(finding.status).toLowerCase());
                return (
                  <article className="clay-card finding-card" key={finding.id}>
                    <div className="finding-card__top">
                      <div>
                        <span className="finding-card__file">{fileName}</span>
                        <div className="finding-card__category" style={{ marginTop: 4 }}>{finding.category}</div>
                      </div>
                      <div className="ledger-card__meta">
                        <span className={`status-chip status-chip--${result.className}`}>{result.label}</span>
                        <span className={`status-chip status-chip--${status.className}`}>{status.label}</span>
                      </div>
                    </div>
                    <div className="finding-compare">
                      <div className="finding-box finding-box--expected">
                        <span className="finding-box__label">Expected</span>
                        {formatValue(finding.expected)}
                      </div>
                      <div className="finding-box finding-box--actual">
                        <span className="finding-box__label">Actual</span>
                        {formatValue(finding.actual)}
                      </div>
                    </div>
                    {finding.line_number !== null && finding.line_number !== undefined ? <div className="timeline-time">Line {finding.line_number}</div> : null}
                    {finding.snippet ? <pre className="finding-snippet">{finding.snippet}</pre> : null}
                    {isResolved && finding.resolution_note ? <div className="detail-reason">Resolution: {finding.resolution_note}</div> : null}
                    {!isResolved ? (
                      <div className="finding-resolve">
                        <input
                          className="finding-input"
                          value={resolutionNotes[finding.id] || ''}
                          onChange={(event) => setResolutionNote(finding.id, event.target.value)}
                          placeholder="Resolution note"
                        />
                        <button className="btn-press btn-secondary btn-small" type="button" onClick={() => resolveFinding(finding)} disabled={resolvingId === finding.id}>
                          {resolvingId === finding.id ? 'Resolving…' : 'Mark resolved'}
                        </button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="clay-card empty-state empty-state--dashboard">
              <EmptyVerificationIcon />
              <h2 className="empty-state__title">No findings</h2>
              <p className="empty-state__copy">This verification completed without line-level findings, or findings have not been returned yet.</p>
            </div>
          )}
        </>
      ) : !error ? (
        <div className="clay-card empty-state empty-state--dashboard">
          <EmptyVerificationIcon />
          <h2 className="empty-state__title">No verification yet</h2>
          <p className="empty-state__copy">Upload JSON config files above to generate evidence-backed findings.</p>
        </div>
      ) : null}

      <SlidePanel open={logOpen} onClose={() => setLogOpen(false)} title="Verification log">
        <TerminalLog lines={logLines} title="Verification log" />
      </SlidePanel>
    </section>
  );
}
