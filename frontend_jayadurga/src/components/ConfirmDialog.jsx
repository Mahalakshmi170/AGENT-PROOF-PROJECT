import { useEffect } from 'react';

export function ConfirmDialog({ open, title, copy, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, loading = false, error = '', onConfirm, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !loading) onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  function requestClose() {
    if (!loading) onClose?.();
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) requestClose();
    }}>
      <div className="modal modal--compact clay-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="confirm-dialog-title">{title}</h2>
            <p className="modal__copy">{copy}</p>
          </div>
        </div>
        {error ? <div className="field__error">{error}</div> : null}
        <div className="modal__actions">
          <button className="btn-press btn-secondary" type="button" onClick={requestClose} disabled={loading}>
            {cancelLabel}
          </button>
          <button className={`btn-press ${danger ? 'btn-danger' : 'btn-primary'}`} type="button" onClick={onConfirm} disabled={loading}>
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
