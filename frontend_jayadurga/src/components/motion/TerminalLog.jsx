import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import '../../styles/motion.css';

function lineText(line) {
  if (typeof line === 'string') return line;
  if (line && typeof line === 'object') return String(line.text ?? line.message ?? '');
  return '';
}

function lineTone(line) {
  if (line && typeof line === 'object' && line.tone) return line.tone;
  return 'default';
}

function lineTime(line) {
  if (line && typeof line === 'object' && line.time) return line.time;
  return '';
}

export function TerminalLog({
  lines = [],
  title = 'Terminal log',
  emptyText = 'No log entries yet.',
  autoScroll = true,
  maxHeight = '280px',
  className = '',
  listClassName = '',
  lineClassName = '',
  ...props
}) {
  const reduced = usePrefersReducedMotion();
  const listRef = useRef(null);
  const safeLines = Array.isArray(lines) ? lines : [];

  useEffect(() => {
    if (!autoScroll || reduced) return;
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [safeLines.length, safeLines[safeLines.length - 1], autoScroll, reduced]);

  return (
    <div className={['motion-terminal-log', className].filter(Boolean).join(' ')} {...props}>
      {title ? <div className="motion-terminal-log__header">{title}</div> : null}
      <div
        ref={listRef}
        className={['motion-terminal-log__list', listClassName].filter(Boolean).join(' ')}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        tabIndex={0}
        style={{ maxHeight }}
      >
        {safeLines.length ? safeLines.map((line, index) => {
          const tone = lineTone(line);
          return (
            <div
              key={line?.id ?? index}
              className={['motion-terminal-log__line', `motion-terminal-log__line--${tone}`, lineClassName].filter(Boolean).join(' ')}
            >
              {lineTime(line) ? <span className="motion-terminal-log__time">{lineTime(line)}</span> : null}
              <span className="motion-terminal-log__text">{lineText(line)}</span>
            </div>
          );
        }) : <div className="motion-terminal-log__empty">{emptyText}</div>}
      </div>
    </div>
  );
}
