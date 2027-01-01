import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import '../../styles/motion.css';

export function EvidenceScanner({
  active = false,
  label = 'Evidence scanner',
  status,
  children,
  className = '',
  scanClassName = '',
  ...props
}) {
  const reduced = usePrefersReducedMotion();
  return (
    <div
      className={['motion-evidence-scanner', active ? 'is-active' : '', className].filter(Boolean).join(' ')}
      role="group"
      aria-label={label}
      {...props}
    >
      <div className={['motion-evidence-scanner__scan', reduced ? 'motion-evidence-scanner__scan--static' : '', scanClassName].filter(Boolean).join(' ')} aria-hidden="true" />
      {children}
      {status ? <span className="motion-evidence-scanner__status">{status}</span> : null}
    </div>
  );
}
