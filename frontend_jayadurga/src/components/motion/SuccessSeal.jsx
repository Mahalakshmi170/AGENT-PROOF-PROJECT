import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import '../../styles/motion.css';

export function SuccessSeal({
  show = true,
  label = 'Verified',
  size = 'md',
  className = '',
  style,
  ...props
}) {
  const reduced = usePrefersReducedMotion();
  const sizeClass = size === 'sm' ? 'motion-success-seal--sm' : size === 'lg' ? 'motion-success-seal--lg' : '';
  return (
    <span
      className={['motion-success-seal', show ? 'is-visible' : '', sizeClass, className].filter(Boolean).join(' ')}
      role="img"
      aria-label={label}
      style={style}
      {...props}
    >
      <svg className="motion-success-seal__svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <circle className="motion-success-seal__ring" cx="32" cy="32" r="28" />
        <path className="motion-success-seal__check" d="M20 33.5 28.5 42 44 24.5" />
      </svg>
      {reduced ? null : <span className="motion-success-seal__shine" aria-hidden="true" />}
    </span>
  );
}
