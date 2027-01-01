import { Route, Routes } from 'react-router-dom';

import AgentWorkspacePage from './pages/AgentWorkspacePage.jsx';
import AuditHistoryPage from './pages/AuditHistoryPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import DecisionLedgerPage from './pages/DecisionLedgerPage.jsx';
import VerificationCenterPage from './pages/VerificationCenterPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/agents" element={<AgentWorkspacePage />} />
      <Route path="/decisions" element={<DecisionLedgerPage />} />
      <Route path="/verification" element={<VerificationCenterPage />} />
      <Route path="/audit" element={<AuditHistoryPage />} />
    </Routes>
  );
}
