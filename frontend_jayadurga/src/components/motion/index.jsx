import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/motion.css';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export { usePrefersReducedMotion };

const ENTRANCE_VARIANTS = new Set(['fade-up', 'fade-in', 'scale-in', 'slide-in-right']);

function motionDelayStyle(delay, style) {
  return {
    '--motion-delay': `${delay}ms`,
    ...(style || {}),
  };
}

export function FadeIn({ children, as: Component = 'div', className = '', delay = 0, variant = 'fade-up', style, ...props }) {
  const motionClass = ENTRANCE_VARIANTS.has(variant) ? `motion-${variant}` : 'motion-fade-up';
  return (
    <Component className={[motionClass, className].filter(Boolean).join(' ')} style={motionDelayStyle(delay, style)} {...props}>
      {children}
    </Component>
  );
}

export function Stagger({ children, as: Component = 'div', className = '', delay = 0, step = 48, style, ...props }) {
  return (
    <Component
      className={['motion-stagger', className].filter(Boolean).join(' ')}
      style={{
        '--motion-delay': `${delay}ms`,
        '--motion-stagger-step': `${step}ms`,
        ...(style || {}),
      }}
      {...props}
    >
      {children}
    </Component>
  );
}

export function Reveal({ children, as: Component = 'div', className = '', delay = 0, threshold = 0.2, rootMargin = '0px 0px -8% 0px', style, ...props }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return undefined;
    }
    const node = ref.current;
    if (!node) return undefined;
    if (typeof window.IntersectionObserver !== 'function') {
      setVisible(true);
      return undefined;
    }
    const observer = new window.IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      });
    }, { threshold, rootMargin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced, threshold, rootMargin]);

  return (
    <Component
      ref={ref}
      className={['motion-reveal', visible ? 'is-visible' : '', className].filter(Boolean).join(' ')}
      style={motionDelayStyle(delay, style)}
      {...props}
    >
      {children}
    </Component>
  );
}

function createNumberFormatter(format) {
  if (typeof format === 'function') return format;
  const formatter = format && typeof format === 'object' ? new Intl.NumberFormat(undefined, format) : new Intl.NumberFormat();
  return (next) => formatter.format(next);
}

export function AnimatedNumber({ value = 0, duration = 600, format, className = '', style, ...props }) {
  const reduced = usePrefersReducedMotion();
  const formatter = useMemo(() => createNumberFormatter(format), [format]);
  const formatValue = useCallback((next) => formatter(next), [formatter]);
  const [display, setDisplay] = useState(() => formatValue(reduced ? value : 0));
  const previous = useRef(0);
  const frame = useRef(null);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    if (reduced || duration <= 0) {
      setDisplay(formatValue(target));
      previous.current = target;
      return undefined;
    }
    const start = previous.current;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (target - start) * eased;
      setDisplay(formatValue(current));
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        previous.current = target;
      }
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, duration, reduced, formatValue]);

  return <span className={className} style={style} {...props}>{display}</span>;
}

export function MotionProgress({ value = 0, max = 100, className = '', fillClassName = '', style, ...props }) {
  const numericValue = Number.isFinite(value) ? value : 0;
  const numericMax = Number.isFinite(max) && max > 0 ? max : 100;
  const percent = Math.min(100, Math.max(0, (numericValue / numericMax) * 100));
  return (
    <div
      className={['motion-progress', className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={numericMax}
      aria-valuenow={numericValue}
      style={style}
      {...props}
    >
      <div className={['motion-progress__fill', fillClassName].filter(Boolean).join(' ')} style={{ width: `${percent}%` }} />
    </div>
  );
}

export { CountUp } from './CountUp';
export { ProgressFill } from './ProgressFill';
export { StatusBadge } from './StatusBadge';
export { SlidePanel } from './SlidePanel';
export { EvidenceScanner } from './EvidenceScanner';
export { TerminalLog } from './TerminalLog';
export { SuccessSeal } from './SuccessSeal';
export { ConnectionLines } from './ConnectionLines';
