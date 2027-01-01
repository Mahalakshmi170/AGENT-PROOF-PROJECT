import { matchPath, NavLink, useLocation } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/agents', label: 'Agent Workspace', icon: 'agents' },
  { to: '/decisions', label: 'Decision Ledger', icon: 'decisions' },
  { to: '/verification', label: 'Verification Center', icon: 'verification' },
  { to: '/audit', label: 'Audit History', icon: 'audit' },
];

function Icon({ name }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (name) {
    case 'dashboard':
      return <svg {...common}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;
    case 'agents':
      return <svg {...common}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8.2 7.2 10.5 16M15.8 7.2 13.5 16M8.5 6h7" /></svg>;
    case 'decisions':
      return <svg {...common}><path d="M4 12.5 9.5 18 20 6.5" /></svg>;
    case 'verification':
      return <svg {...common}><path d="M12 2.75 19.25 5.5v5.1c0 4.62-3.03 8.48-7.25 10.15-4.22-1.67-7.25-5.53-7.25-10.15V5.5L12 2.75Z" /><path d="m8.75 12 2.1 2.1 4.4-4.6" /></svg>;
    case 'audit':
      return <svg {...common}><circle cx="12" cy="12" r="8.25" /><path d="M12 7.5V12l3 2" /></svg>;
    default:
      return null;
  }
}

function Chevron() {
  return (
    <svg className="nav-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function NavEntry({ item, onClose }) {
  const location = useLocation();
  const isActive = Boolean(matchPath({ path: item.to, end: Boolean(item.end) }, location.pathname));

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClose}
      className={isActive ? 'nav-item nav-item--active' : 'nav-item'}
      aria-current={isActive ? 'page' : undefined}
    >
      <span className="nav-item__left">
        <span className="nav-icon"><Icon name={item.icon} /></span>
        <span className="nav-label">{item.label}</span>
      </span>
      {isActive && item.to === '/decisions' ? <span className="nav-indicator" aria-hidden="true" /> : <Chevron />}
    </NavLink>
  );
}

export function Sidebar({ open = false, onClose, actor = '' }) {
  return (
    <>
      {open ? <button className="sidebar__scrim" type="button" aria-label="Close navigation" onClick={onClose} /> : null}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Primary navigation">
        <div>
          <div className="sidebar__brand">
            <div className="sidebar__mark" aria-hidden="true">
              <Icon name="verification" />
            </div>
            <div>
              <div className="sidebar__title">AgentProof</div>
              <div className="sidebar__subtitle">Decision verification</div>
            </div>
          </div>
          <p className="sidebar__tagline">Every AI decision needs proof.</p>
          <nav className="nav-list" aria-label="Primary">
            {navItems.map((item) => (
              <NavEntry key={item.to} item={item} onClose={onClose} />
            ))}
          </nav>
        </div>
        <div className="sidebar__footer">
          <div className="actor-card">
            <span className="actor-card__label">Actor</span>
            <span className="actor-card__name">
              <span className="actor-card__dot" aria-hidden="true" />
              {actor || 'Unknown actor'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
