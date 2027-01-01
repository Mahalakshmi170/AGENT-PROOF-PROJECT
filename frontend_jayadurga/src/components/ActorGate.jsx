import { useState } from 'react';
import { getStoredActor, setStoredActor } from '../api';

function ActorMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.75 19.25 5.5v5.1c0 4.62-3.03 8.48-7.25 10.15-4.22-1.67-7.25-5.53-7.25-10.15V5.5L12 2.75Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m8.75 12 2.1 2.1 4.4-4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ActorGate({ children }) {
  const [actor, setActor] = useState(() => getStoredActor());
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  if (actor) return children;

  function handleSubmit(event) {
    event.preventDefault();
    const name = draft.trim();
    if (!name) {
      setError('Enter your name to continue.');
      return;
    }
    setStoredActor(name);
    setActor(name);
  }

  return (
    <main className="actor-gate">
      <form className="actor-gate__card clay-card page-enter" onSubmit={handleSubmit}>
        <div className="actor-gate__mark" aria-hidden="true">
          <ActorMark />
        </div>
        <h1 className="actor-gate__title">AgentProof</h1>
        <p className="actor-gate__copy">
          Every AI decision needs proof. Enter your name once so approvals, verification runs, and audit events are attributed correctly.
        </p>
        <div className="field">
          <label htmlFor="actor-name">Your name</label>
          <input
            id="actor-name"
            name="actor"
            autoComplete="name"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Member 1"
          />
          {error ? <span className="field__error">{error}</span> : null}
        </div>
        <button className="btn-press btn-primary" type="submit" style={{ width: '100%' }}>
          Enter Workstation
        </button>
      </form>
    </main>
  );
}
