import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import '../../styles/motion.css';

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SlidePanel({
  open = false,
  onClose,
  title = 'Panel',
  children,
  side = 'right',
  className = '',
  panelClassName = '',
  backdropClassName = '',
  closeLabel = 'Close panel',
  restoreFocus = true,
  labelledBy,
  ...props
}) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const previousFocusRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    const panel = panelRef.current;
    const initialFocus = closeRef.current || panel;
    initialFocus?.focus?.();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose?.();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusable = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR))
        .filter((element) => !element.hasAttribute('disabled') && element.offsetParent !== null);
      if (!focusable.length) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (restoreFocus && previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose, restoreFocus]);

  if (!open) return null;

  const sideClass = side === 'left' ? 'motion-slide-panel--left' : 'motion-slide-panel--right';
  const panelClasses = [
    'motion-slide-panel',
    sideClass,
    reduced ? 'motion-slide-panel--static' : '',
    panelClassName,
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      className={['motion-slide-panel-backdrop', backdropClassName].filter(Boolean).join(' ')}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <aside
        ref={panelRef}
        className={panelClasses}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : title}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        {...props}
      >
        <header className="motion-slide-panel__header">
          <div className="motion-slide-panel__title" id={labelledBy}>{title}</div>
          <button ref={closeRef} type="button" className="motion-slide-panel__close" onClick={onClose} aria-label={closeLabel}>
            ×
          </button>
        </header>
        <div className="motion-slide-panel__body">{children}</div>
      </aside>
    </div>
  );
}
