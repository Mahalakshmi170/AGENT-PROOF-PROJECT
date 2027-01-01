# AgentProof

> **Every AI decision needs proof.**

AgentProof is an AI-powered multi-agent decision and verification platform. Planner, Researcher, and Developer agents propose technology choices, humans review and approve the final decisions, and the Verification Center checks uploaded JSON configuration evidence against those approved decisions with match/mismatch/missing findings, resolution notes, and audit history.

The core idea is simple: AI can recommend, but humans decide, and evidence proves what was actually implemented.

[![Python](https://img.shields.io/badge/Python-backend-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-009688?logo=fastapi&logoColor=white)](backend/app/main.py)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](frontend_jayadurga/package.json)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](frontend_jayadurga/package.json)
[![SQLite](https://img.shields.io/badge/SQLite-default%20DB-003B57?logo=sqlite&logoColor=white)](backend/app/database.py)
[![pytest](https://img.shields.io/badge/pytest-20%20passed-0A9EDC?logo=pytest&logoColor=white)](backend/tests)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## Why AgentProof

AI agents are useful for drafting recommendations, but production systems still need accountability. AgentProof keeps the human in the loop:

- **Agents propose** database, backend, and frontend choices with reasons and sources.
- **Humans approve** the final value for each category in the Decision Ledger.
- **Evidence verifies** uploaded JSON configs against approved decisions.
- **Audit history records** who did what and when.

This makes agent output reviewable, reversible, and traceable instead of treating AI output as final truth.

## Features

- **Multi-agent recommendation engine** — Planner, Researcher, and Developer each recommend database, backend, and frontend values.
- **Demo and LLM modes** — runs use configured OpenAI-compatible LLM settings when available, otherwise deterministic demo recommendations.
- **Conflict detection** — pending recommendations are compared per category so disagreements can be reviewed.
- **Human decision ledger** — approve, change, or reject recommendations; decisions sync back to matching recommendations.
- **Verification Center** — upload one or more JSON config files and compare them with approved decisions.
- **Evidence findings** — each finding stores expected value, actual value, filename, line number, snippet, result, and status.
- **Match / mismatch / missing results** — verification reports whether each approved category is present and correct.
- **Finding resolution** — open findings can be resolved with a required note while preserving the original result.
- **Outdated verification detection** — verifications are marked outdated when decisions change after the run.
- **Project management** — create, edit, open, and delete projects with per-project stats.
- **Persistent storage** — SQLAlchemy models persist projects, runs, recommendations, decisions, verifications, findings, files, and audit events.
- **Audit History** — chronological project timeline with search and filters.
- **Motion and accessibility primitives** — reusable animation components with reduced-motion support.
- **Demo fallback** — the React app can fall back to local mock data if the API is unreachable.

## Technology stack

| Layer | Technology | Used for |
| --- | --- | --- |
| Frontend | React 18, React Router 6, Vite 5 | Workstation UI and routing |
| Styling | Tailwind CSS 3, PostCSS, Autoprefixer, custom CSS | Claymorphic workstation theme and motion |
| Backend | Python, FastAPI, Uvicorn | REST API and request validation |
| Data | SQLAlchemy, Pydantic | ORM models and schemas |
| Database | SQLite by default, configurable `DATABASE_URL` | Persistent project data |
| Uploads | `python-multipart` | JSON evidence file uploads |
| Testing | pytest, FastAPI TestClient, httpx | Backend API and service tests |
| Optional AI | OpenAI-compatible chat completions API | LLM-backed agent recommendations |

## Architecture

```mermaid
flowchart LR
  Reviewer["Human reviewer"] --> UI["React + Vite workstation<br/>frontend_jayadurga"]
  UI --> API["FastAPI REST API<br/>backend/app"]
  API --> DB[("SQLite / SQLAlchemy")]
  API --> Runner["Agent runner"]
  Runner --> LLM{"LLM_API_KEY set?"}
  LLM -->|yes| Provider["OpenAI-compatible chat API"]
  LLM -->|no| Demo["Demo recommendations"]
  API --> Verify["Verification service"]
  Verify --> Findings["Findings<br/>match / mismatch / missing"]
  API --> Audit["Audit events"]
```

The frontend talks to `/api` through Vite's dev proxy. The backend exposes JSON endpoints under `/api`, stores state in SQLAlchemy tables, and writes audit events for project, agent, decision, verification, and finding actions.

## Project structure

```text
AgentProof/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, CORS, router registration
│   │   ├── database.py             # SQLAlchemy engine/session and .env loading
│   │   ├── models.py               # Projects, runs, recommendations, decisions, verification, findings, audit
│   │   ├── schemas.py              # Pydantic request/response models
│   │   ├── routers/                # projects, agents, recommendations, decisions, verification, history, stats
│   │   └── services/               # agent_runner, verification_service, conflicts, audit
│   ├── tests/                      # pytest API/service tests
│   ├── samples/                    # matching.json, mismatch.json, missing.json
│   ├── API.md                      # Core API notes
│   └── requirements.txt
├── frontend_jayadurga/             # Runnable React workstation
│   └── src/
│       ├── api/                    # API client, endpoints, mock fallback
│       ├── components/             # layout, project context, modals, motion/
│       ├── pages/                  # Dashboard, Agent Workspace, Decision Ledger, Verification, Audit
│       └── styles/motion.css       # Motion component styles
├── frontend/                       # Earlier Vite/React scaffold with placeholder pages
├── agentproof_*/                   # Exported design references and screen.png files
├── agentproof_design_system.md     # Claymorphic design system reference
├── .env.example                    # Backend environment template
└── README.md
```

## Getting started

### Prerequisites

- Windows PowerShell
- Python 3 with `venv`
- Node.js 18+ and npm

### Backend setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item ..\.env.example .env -Force
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

Interactive API docs:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Core endpoint notes: `backend/API.md`

### Frontend setup

```powershell
cd frontend_jayadurga
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:8000` by default.

### Optional environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./agentproof.db` | SQLAlchemy database URL |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed frontend origins |
| `LLM_API_KEY` or `OPENAI_API_KEY` | empty | Enables LLM-backed agent recommendations |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible API base URL |
| `LLM_MODEL` | `gpt-4o-mini` | Chat model name |
| `LLM_PROVIDER` | inferred from base URL | Source label stored on recommendations |

If no LLM key is configured, agent runs use deterministic demo recommendations and the UI shows demo-mode metadata.

## How the workflow fits together

1. **Create a project** on the Dashboard with a name, description, and requirements.
2. **Run agents** in the Agent Workspace. Each run creates recommendations for database, backend, and frontend from Planner, Researcher, and Developer.
3. **Review conflicts** when agents disagree on pending recommendations.
4. **Approve decisions** in the Decision Ledger by approving a recommendation value or saving a changed value. Rejections require a reason.
5. **Upload JSON evidence** in the Verification Center. Each file must contain a JSON object and be no larger than 1 MB.
6. **Inspect findings** for `match`, `mismatch`, or `missing` results with filename, line number, snippet, expected value, and actual value.
7. **Resolve findings** with a required note when a mismatch or missing value needs human explanation.
8. **Audit everything** in Audit History, including project changes, agent runs, recommendation rejections, decision approvals, verification creation, and finding resolution.

Sample evidence files are available in `backend/samples/`:

- `matching.json` — all three approved categories match.
- `mismatch.json` — database differs from the approved value.
- `missing.json` — only database is present, so backend and frontend are missing.

## API overview

| Area | Endpoints |
| --- | --- |
| Projects | `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/{id}` |
| Agent runs | `POST /api/projects/{id}/agents/run` |
| Recommendations | `GET /api/projects/{id}/recommendations`, `PATCH /api/recommendations/{id}` |
| Decisions | `GET /api/projects/{id}/decisions`, `POST /api/projects/{id}/decisions` |
| Verification | `POST /api/projects/{id}/verify`, `GET /api/verifications/{id}`, `GET /api/projects/{id}/findings`, `PATCH /api/findings/{id}` |
| History | `GET /api/projects/{id}/history` |
| Stats | `GET /api/projects/{id}/stats` |

Verification rules:

- Approved decisions are required for `database`, `backend`, and `frontend` before verification can run.
- Each uploaded file must be valid UTF-8 JSON containing a JSON object.
- Findings are generated per uploaded file per required category.
- `match` findings are marked `passed`; `mismatch` and `missing` findings remain `open` until resolved.
- Resolving a finding sets `status=resolved`, stores `resolution_note`, `resolved_by`, and `resolved_at`, and preserves the original `result`.

## Screenshots and design references

The `agentproof_*` folders contain exported design screens and mobile variants. They are useful as visual references for the workstation pages.

| Dashboard | Agent Workspace | Decision Ledger |
| --- | --- | --- |
| ![Dashboard design](agentproof_dashboard/screen.png) | ![Agent Workspace design](agentproof_agent_workspace/screen.png) | ![Decision Ledger design](agentproof_decision_ledger/screen.png) |

| Verification Center | Audit History |
| --- | --- |
| ![Verification Center design](agentproof_verification_center/screen.png) | ![Audit History design](agentproof_audit_history/screen.png) |

Replace these with live application captures if you want screenshots from the running React app.

## Motion, UI polish, and accessibility

Member 4 added a dependency-free motion layer for the claymorphic workstation. It does not change backend code, database models, API files, or the earlier `frontend/` scaffold.

- Motion primitives live in `frontend_jayadurga/src/components/motion/`.
- Motion styles live in `frontend_jayadurga/src/styles/motion.css`.
- Page-level workstation styles live in `frontend_jayadurga/src/components/workstation.css`.
- All motion respects `prefers-reduced-motion`.
- Motion primitives include focus-managed panels, progressbar ARIA values, polite terminal logs, and non-blocking decorative connection lines.

<details>
<summary><strong>Motion component API reference</strong></summary>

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

- [x] `npm.cmd run build` passes in `frontend_jayadurga`.
- [x] Motion module exports all components through `src/components/motion/index.jsx`.
- [x] `prefers-reduced-motion: reduce` disables entrances, pulses, drift, shimmer, scanner sweep, seal draw, and panel transitions.
- [x] `SlidePanel` opens, traps `Tab`, closes on `Escape`, and returns focus to the trigger.
- [x] `TerminalLog` announces additions politely and scrolls to the newest line when `autoScroll` is true.
- [x] `ConnectionLines` highlights only `activeAgents`, keeps lines non-blocking, and collapses cleanly on mobile widths.
- [x] No backend, `frontend/`, page, API, or database files are modified by Member 4.

</details>

## Testing and QA

Verified locally on Windows PowerShell:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q
# 20 passed, 1 warning

cd ..\frontend_jayadurga
npm.cmd run build
# vite build passed

cd ..\frontend
npm.cmd run build
# vite build passed for the earlier scaffold
```

Notes:

- Backend tests cover project CRUD/cascade delete, recommendation rejection, decision sync, stats, agent demo runs/conflicts, verification match/mismatch/missing, invalid JSON, multi-file uploads, size limits, missing decisions, finding resolution, and outdated verification detection.
- The frontend has no lint/test scripts configured; production builds are the current frontend QA gate.
- No CI workflow is configured in the repository yet.

## Project status

**Hackathon MVP / functional prototype.**

Working now:

- Backend API with persistent SQLite storage.
- Agent run endpoint with demo and optional LLM modes.
- Recommendation review, conflict surfacing, decision approval/change/rejection.
- JSON evidence upload, verification findings, resolution notes, and audit history.
- React workstation with project management, stats, filters, modals, and motion primitives.

Known boundaries:

- SQLite is the default database; use `DATABASE_URL` for another SQLAlchemy-supported database.
- Actor identity is a name entered in the UI, not authenticated user accounts.
- LLM recommendations require an OpenAI-compatible API key; without it, demo mode is used.
- `frontend/` is an earlier scaffold with placeholder pages; `frontend_jayadurga/` is the runnable workstation.
- Verification expects each uploaded file to be a JSON object; it does not parse JSONL streams.

## Future enhancements

- Add real authentication and role-based approvals.
- Add Postgres support and migration tooling.
- Add CI for backend pytest and frontend builds.
- Add Playwright or component tests for critical flows.
- Expand verification beyond `database`, `backend`, and `frontend` categories.
- Add richer LLM provider configuration and per-agent prompts.
- Add live application screenshots and a hosted demo deployment.

## Team members

Git history currently has two commit authors. The table below maps verified repository evidence; member attributions that cannot be verified from Git are marked explicitly rather than guessed.

| Member | Verified contribution | Evidence |
| --- | --- | --- |
| LAKSHYA PRIYA S | No commit-level contribution found in Git history. | — |
| MAHALAKSHMI M | Backend API, SQLAlchemy models, audit/conflict services, agent runner, verification service, API tests, motion/QA README updates. | `f71b22b`, `d4ad139`, `a7ec80a`, `457fa62` |
| JAYADURGA S | React/Vite frontend application, API client, mock fallback, workstation pages/components, exported design screens. | `956b0c5`, `abce0e6`, `b9228c7` |
| KOWSALYA S | No commit-level contribution found in Git history. | — |

If Lakshya Priya S or Kowsalya S owned tasks tracked outside Git, please update this section with their verified responsibilities.

## Acknowledgements

- Built for a hackathon verification workflow around human-reviewed AI recommendations.
- UI design references are stored in the `agentproof_*` folders and `agentproof_design_system.md`.
- Backend API notes are maintained in `backend/API.md`.
- Licensed under the MIT License; see `LICENSE`.

## License

MIT License. See `LICENSE` for details.
