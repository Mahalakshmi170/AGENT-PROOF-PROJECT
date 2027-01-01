import { useEffect, useMemo, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import '../../styles/motion.css';

function easeOutCubic(progress) {
  return 1 - Math.pow(1 - progress, 3);
}

export function CountUp({
  end = 0,
  start = 0,
  duration = 900,
  decimals = 0,
  prefix = '',
  suffix = '',
  format,
  className = '',
  style,
  onComplete,
  ...props
}) {
  const reduced = usePrefersReducedMotion();
  const formatter = useMemo(() => {
    if (typeof format === 'function') return format;
    const numberFormat = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return (value) => numberFormat.format(value);
  }, [format, decimals]);
  const [display, setDisplay] = useState(() => formatter(reduced ? end : start));
  const frame = useRef(null);

  useEffect(() => {
    const target = Number.isFinite(end) ? end : 0;
    const from = Number.isFinite(start) ? start : 0;
    if (reduced || duration <= 0) {
      setDisplay(formatter(target));
      onComplete?.(target);
      return undefined;
    }
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const current = from + (target - from) * easeOutCubic(progress);
      setDisplay(formatter(current));
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        setDisplay(formatter(target));
        onComplete?.(target);
      }
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [end, start, duration, reduced, formatter, onComplete]);

  return (
    <span className={className} style={style} aria-live="off" {...props}>
      {prefix}{display}{suffix}
    </span>
  );
}
