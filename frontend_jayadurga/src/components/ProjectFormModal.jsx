import { useEffect, useState } from 'react';

function requirementsToText(requirements) {
  if (Array.isArray(requirements)) return requirements.join('\n');
  if (typeof requirements === 'string') return requirements;
  return '';
}

function parseRequirements(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function ProjectFormModal({ open, project, submitting = false, error = '', onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(project?.name || '');
    setDescription(project?.description || '');
    setRequirements(requirementsToText(project?.requirements));
    setLocalError('');
  }, [open, project]);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  function requestClose() {
    if (!submitting) onClose?.();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError('Project name is required.');
      return;
    }
    setLocalError('');
    onSubmit?.({
      name: trimmedName,
      description: description.trim(),
      requirements: parseRequirements(requirements),
    });
  }

  const displayError = localError || error;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) requestClose();
    }}>
      <form className="modal clay-card" role="dialog" aria-modal="true" aria-labelledby="project-form-title" onSubmit={handleSubmit}>
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="project-form-title">{project ? 'Edit project' : 'Create project'}</h2>
            <p className="modal__copy">{project ? 'Update the project details used by agents and verification.' : 'Add a project so agents can produce reviewable recommendations.'}</p>
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="project-name">Name</label>
            <input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Aurora API"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="project-description">Description</label>
            <textarea
              id="project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this project proving?"
              rows={3}
            />
          </div>
          <div className="field">
            <label htmlFor="project-requirements">Requirements</label>
            <textarea
              id="project-requirements"
              className="requirements-input"
              value={requirements}
              onChange={(event) => setRequirements(event.target.value)}
              placeholder={'One requirement per line\nFastAPI backend\nEvidence-backed approvals'}
              rows={5}
            />
          </div>
          {displayError ? <div className="field__error">{displayError}</div> : null}
        </div>
        <div className="modal__actions">
          <button className="btn-press btn-secondary" type="button" onClick={requestClose} disabled={submitting}>
            Cancel
          </button>
          <button className="btn-press btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : project ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </div>
  );
}
