import '../../styles/motion.css';

const TONES = new Set(['approved', 'pending', 'rejected', 'conflict', 'verified', 'missing', 'match', 'mismatch', 'resolved', 'open', 'default']);

export function StatusBadge({
  status,
  tone,
  label,
  icon,
  showDot = true,
  pulse = false,
  className = '',
  as: Component = 'span',
  ...props
}) {
  const resolvedTone = TONES.has(tone) ? tone : TONES.has(status) ? status : 'default';
  const text = label ?? status ?? resolvedTone;
  return (
    <Component
      className={[
        'motion-status-badge',
        `motion-status-badge--${resolvedTone}`,
        pulse ? 'motion-pulse-soft' : '',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={text}
      title={text}
      {...props}
    >
      {icon ? <span className="motion-status-badge__icon" aria-hidden="true">{icon}</span> : null}
      {showDot ? <span className="motion-status-badge__dot" aria-hidden="true" /> : null}
      <span className="motion-status-badge__label">{text}</span>
    </Component>
  );
}
