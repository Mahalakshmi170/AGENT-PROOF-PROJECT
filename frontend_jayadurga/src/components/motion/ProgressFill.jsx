import '../../styles/motion.css';

export function ProgressFill({
  value = 0,
  max = 100,
  className = '',
  trackClassName = '',
  fillClassName = '',
  stripe = true,
  label,
  style,
  ...props
}) {
  const numericValue = Number.isFinite(value) ? value : 0;
  const numericMax = Number.isFinite(max) && max > 0 ? max : 100;
  const percent = Math.min(100, Math.max(0, (numericValue / numericMax) * 100));
  const fillClasses = [
    'motion-progress__fill',
    stripe ? '' : 'motion-progress__fill--no-stripe',
    fillClassName,
  ].filter(Boolean).join(' ');

  return (
    <div
      className={['motion-progress', trackClassName, className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={numericMax}
      aria-valuenow={numericValue}
      style={style}
      {...props}
    >
      <div className={fillClasses} style={{ width: `${percent}%` }} />
    </div>
  );
}
