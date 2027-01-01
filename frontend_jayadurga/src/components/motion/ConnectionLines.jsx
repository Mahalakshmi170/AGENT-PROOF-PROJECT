import '../../styles/motion.css';

const DEFAULT_AGENTS = [
  { id: 'planner', label: 'Planner' },
  { id: 'researcher', label: 'Researcher' },
  { id: 'developer', label: 'Developer' },
];

function normalizeAgents(agents) {
  if (!Array.isArray(agents) || !agents.length) return DEFAULT_AGENTS;
  return agents.map((agent, index) => {
    if (typeof agent === 'string') return { id: agent, label: agent };
    return {
      id: agent?.id ?? agent?.key ?? `agent-${index}`,
      label: agent?.label ?? agent?.name ?? agent?.id ?? `Agent ${index + 1}`,
    };
  });
}

function isActiveAgent(agent, activeAgents) {
  if (!Array.isArray(activeAgents) || !activeAgents.length) return false;
  return activeAgents.some((active) => {
    if (typeof active === 'string') return active === agent.id || active === agent.label;
    return active?.id === agent.id || active?.label === agent.label || active?.name === agent.label;
  });
}

export function ConnectionLines({
  agents,
  activeAgents = [],
  targetLabel = 'Decision Ledger',
  className = '',
  nodesClassName = '',
  svgClassName = '',
  nodeClassName = '',
  lineClassName = '',
  showLabels = true,
  decorative = true,
  pulse = true,
  drift = true,
  interactive = false,
  ariaLabel = 'Agent connections to Decision Ledger',
  ...props
}) {
  const items = normalizeAgents(agents);
  const activeSet = new Set(
    (Array.isArray(activeAgents) ? activeAgents : []).map((active) => (
      typeof active === 'string' ? active : active?.id ?? active?.label ?? active?.name
    )).filter(Boolean),
  );

  return (
    <div
      className={['motion-connection-lines', className].filter(Boolean).join(' ')}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : ariaLabel}
      aria-hidden={decorative ? true : undefined}
      {...props}
    >
      <svg className={['motion-connection-lines__svg', svgClassName].filter(Boolean).join(' ')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {items.map((agent, index) => {
          const y = items.length === 1 ? 50 : 18 + (index * (64 / Math.max(1, items.length - 1)));
          const active = activeSet.has(agent.id) || activeSet.has(agent.label) || isActiveAgent(agent, activeAgents);
          return (
            <path
              key={agent.id}
              className={[
                'motion-connection-lines__line',
                active ? 'is-active' : '',
                pulse ? 'motion-connection-lines__line--pulse' : '',
                drift ? 'motion-connection-lines__line--drift' : '',
                lineClassName,
              ].filter(Boolean).join(' ')}
              d={`M 22 ${y} C 48 ${y}, 58 50, 78 50`}
            />
          );
        })}
      </svg>
      <div className={['motion-connection-lines__nodes', nodesClassName].filter(Boolean).join(' ')}>
        <div className="motion-connection-lines__agents">
          {items.map((agent) => {
            const active = activeSet.has(agent.id) || activeSet.has(agent.label) || isActiveAgent(agent, activeAgents);
            return (
              <div
                key={agent.id}
                className={[
                  'motion-connection-lines__node',
                  'motion-connection-lines__node--agent',
                  active ? 'is-active' : '',
                  nodeClassName,
                ].filter(Boolean).join(' ')}
              >
                {showLabels ? <span className="motion-connection-lines__label">{agent.label}</span> : null}
                <span className="motion-connection-lines__dot" aria-hidden="true" />
              </div>
            );
          })}
        </div>
        <div className={['motion-connection-lines__node', 'motion-connection-lines__node--target', nodeClassName].filter(Boolean).join(' ')}>
          {showLabels ? <span className="motion-connection-lines__label">{targetLabel}</span> : null}
          <span className="motion-connection-lines__dot motion-connection-lines__dot--target" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
