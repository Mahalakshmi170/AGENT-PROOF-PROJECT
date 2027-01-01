import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ActorGate } from './components/ActorGate';
import { AppLayout } from './components/AppLayout';
import { ProjectProvider } from './components/ProjectContext';
import './components/workstation.css';
import { AgentWorkspacePage } from './pages/AgentWorkspacePage';
import { AuditHistoryPage } from './pages/AuditHistoryPage';
import { DashboardPage } from './pages/DashboardPage';
import { DecisionLedgerPage } from './pages/DecisionLedgerPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { VerificationCenterPage } from './pages/VerificationCenterPage';

export default function App() {
  return (
    <ActorGate>
      <BrowserRouter>
        <ProjectProvider>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="dashboard" element={<Navigate to="/" replace />} />
              <Route path="agents" element={<AgentWorkspacePage />} />
              <Route path="decisions" element={<DecisionLedgerPage />} />
              <Route path="verification" element={<VerificationCenterPage />} />
              <Route path="audit" element={<AuditHistoryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ProjectProvider>
      </BrowserRouter>
    </ActorGate>
  );
}
