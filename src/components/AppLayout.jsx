import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { getStoredActor } from '../api';
import { Sidebar } from './Sidebar';

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.75 19.25 5.5v5.1c0 4.62-3.03 8.48-7.25 10.15-4.22-1.67-7.25-5.53-7.25-10.15V5.5L12 2.75Z" />
      <path d="m8.75 12 2.1 2.1 4.4-4.6" />
    </svg>
  );
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const actor = getStoredActor();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="mobile-topbar">
        <div className="mobile-topbar__brand">
          <div className="mobile-topbar__mark" aria-hidden="true"><BrandMark /></div>
          <div>
            <div className="mobile-topbar__title">AgentProof</div>
            <div className="mobile-topbar__subtitle">Every AI decision needs proof.</div>
          </div>
        </div>
        <button className="icon-button" type="button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
          <MenuIcon />
        </button>
      </header>
      <div className="app-body">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} actor={actor} />
        <main className="app-main">
          <div className="page-shell" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
