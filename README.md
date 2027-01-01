# AgentProof

Every AI decision needs proof.

AgentProof is a full-stack verification workstation where Planner, Researcher, and Developer agents recommend a technology stack, humans approve decisions, users upload JSON configuration files, and the app verifies implementations against approved decisions with findings and audit history.

## Member 4 — Motion, UI Polish & QA

Owned scope:

- `frontend_jayadurga/src/styles/motion.css`
- `frontend_jayadurga/src/components/motion/`
- `README.md`

Member 4 adds a dependency-free motion layer for the existing claymorphic workstation. It does not change pages, API files, backend code, database models, or the original `frontend/` app.

### Setup

```bash
cd frontend_jayadurga
npm install
npm.cmd run dev
```

Production check:

```bash
npm.cmd run build
```

Import motion primitives from the motion index:

```jsx
import {
  FadeIn,
  Stagger,
  Reveal,
  AnimatedNumber,
  MotionProgress,
  CountUp,
  ProgressFill,
  StatusBadge,
  SlidePanel,
  EvidenceScanner,
  TerminalLog,
  SuccessSeal,
  ConnectionLines,
  usePrefersReducedMotion,
} from '../components/motion';
```

### Components

- `FadeIn` — entrance wrapper.
  - Props: `children`, `as` (`'div'` default), `className`, `delay` ms, `variant` (`fade-up` | `fade-in` | `scale-in` | `slide-in-right`), `style`, plus normal element props.
- `Stagger` — staggered entrance container.
  - Props: `children`, `as`, `className`, `delay` ms, `step` ms default `48`, `style`, plus normal element props.
- `Reveal` — IntersectionObserver scroll reveal.
  - Props: `children`, `as`, `className`, `delay` ms, `threshold` default `0.2`, `rootMargin` default `'0px 0px -8% 0px'`, `style`, plus normal element props.
- `AnimatedNumber` — eased numeric transition.
  - Props: `value`, `duration` ms default `600`, `format` (`Intl.NumberFormat` options object or formatter function), `className`, `style`, plus normal span props.
- `MotionProgress` — accessible progress bar.
  - Props: `value`, `max` default `100`, `className`, `fillClassName`, `style`, plus normal div props. Exposes `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`.
- `CountUp` — count-up number with prefix/suffix.
  - Props: `end`, `start`, `duration` ms default `900`, `decimals`, `prefix`, `suffix`, `format`, `className`, `style`, `onComplete`, plus normal span props.
- `ProgressFill` — progress bar with optional stripe.
  - Props: `value`, `max`, `className`, `trackClassName`, `fillClassName`, `stripe` default `true`, `label`, `style`, plus normal div props.
- `StatusBadge` — status pill.
  - Props: `status`/`tone` (`approved`, `pending`, `rejected`, `conflict`, `verified`, `missing`, `match`, `mismatch`, `resolved`, `open`, `default`), `label`, `icon`, `showDot` default `true`, `pulse` default `false`, `className`, `as`, plus normal element props.
- `SlidePanel` — accessible side panel.
  - Props: `open`, `onClose`, `title`, `children`, `side` (`right` | `left`), `className`, `panelClassName`, `backdropClassName`, `closeLabel`, `restoreFocus` default `true`, `labelledBy`, plus normal aside props.
  - Keyboard: `Escape` closes, `Tab`/`Shift+Tab` are trapped inside the panel, focus is restored to the previously focused element on close.
- `EvidenceScanner` — verification scan overlay.
  - Props: `active`, `label`, `status`, `children`, `className`, `scanClassName`, plus normal div props.
- `TerminalLog` — scrollable terminal-style log.
  - Props: `lines` (`string[]` or `{ id?, text|message, tone?, time? }[]`), `title`, `emptyText`, `autoScroll` default `true`, `maxHeight` default `'280px'`, `className`, `listClassName`, `lineClassName`, plus normal div props.
  - Accessibility: `role="log"`, `aria-live="polite"`, `aria-relevant="additions"`, scroll region is keyboard focusable.
- `SuccessSeal` — verified seal.
  - Props: `show` default `true`, `label` default `'Verified'`, `size` (`sm` | `md` | `lg`), `className`, `style`, plus normal span props.
- `ConnectionLines` — Planner/Researcher/Developer to Decision Ledger connector.
  - Props: `agents` (defaults to Planner, Researcher, Developer), `activeAgents`, `targetLabel` default `'Decision Ledger'`, `className`, `nodesClassName`, `svgClassName`, `nodeClassName`, `lineClassName`, `showLabels` default `true`, `decorative` default `true`, `pulse` default `true`, `drift` default `true`, `interactive` default `false`, `ariaLabel`, plus normal div props.
  - Uses `activeAgents` to highlight active agent nodes/lines, adds subtle pulse plus 4px decorative drift, hides SVG lines on small screens, and does not block clicks.
- `usePrefersReducedMotion` — shared hook returning `true` when the user prefers reduced motion.

### CSS classes

`motion.css` provides component classes (`motion-*`) plus compatibility motion hooks for existing workstation classes:

- Compatibility: `clay-card`, `btn-press`, `page-enter`, `stagger`, `skeleton`, `row-highlight`, `code-sweep`, `nav-item`, `nav-indicator`, `nav-arrow`, `nav-icon`.
- Motion primitives: `motion-fade-up`, `motion-fade-in`, `motion-scale-in`, `motion-slide-in-right`, `motion-stagger`, `motion-reveal`, `motion-progress`, `motion-shimmer`, `motion-pulse-soft`, `motion-shake`, `motion-pressable`, `motion-lift`.
- Member 4 components: `motion-status-badge*`, `motion-slide-panel*`, `motion-evidence-scanner*`, `motion-terminal-log*`, `motion-success-seal*`, `motion-connection-lines*`.

### Accessibility

- All animation respects `prefers-reduced-motion`; reduced-motion users get static or instantly visible states.
- `SlidePanel` traps focus, closes on `Escape`, and restores focus.
- `TerminalLog` uses `role="log"` with polite live updates and is keyboard scrollable.
- `MotionProgress` and `ProgressFill` expose progressbar ARIA values.
- `ConnectionLines` is decorative by default (`aria-hidden`) and uses `pointer-events: none` on SVG lines so it cannot block clicks.
- Status is always paired with text labels, not color alone.

### Demo QA checklist

- [ ] `npm.cmd run build` passes in `frontend_jayadurga`.
- [ ] Motion module exports all components through `src/components/motion/index.jsx`.
- [ ] `prefers-reduced-motion: reduce` disables entrances, pulses, drift, shimmer, scanner sweep, seal draw, and panel transitions.
- [ ] `SlidePanel` opens, traps `Tab`, closes on `Escape`, and returns focus to the trigger.
- [ ] `TerminalLog` announces additions politely and scrolls to the newest line when `autoScroll` is true.
- [ ] `ConnectionLines` highlights only `activeAgents`, keeps lines non-blocking, and collapses cleanly on mobile widths.
- [ ] No backend, `frontend/`, page, API, or database files are modified by Member 4.
