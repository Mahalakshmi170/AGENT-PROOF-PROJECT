import { createContext, useContext, useMemo, useState } from 'react';
import { ACTIVE_PROJECT_STORAGE_KEY } from '../api';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  const [projectId, setProjectIdState] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY) || '';
  });

  const value = useMemo(() => ({
    projectId,
    setProjectId(nextId) {
      const id = String(nextId || '').trim();
      if (typeof window !== 'undefined') {
        if (id) window.localStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, id);
        else window.localStorage.removeItem(ACTIVE_PROJECT_STORAGE_KEY);
      }
      setProjectIdState(id);
    },
    clearProject() {
      if (typeof window !== 'undefined') window.localStorage.removeItem(ACTIVE_PROJECT_STORAGE_KEY);
      setProjectIdState('');
    },
  }), [projectId]);

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (!context) throw new Error('useProject must be used inside ProjectProvider');
  return context;
}
