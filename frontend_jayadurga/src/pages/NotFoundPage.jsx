import { Link } from 'react-router-dom';
import { SectionPage } from '../components/SectionPage';

export function NotFoundPage() {
  return (
    <SectionPage title="Page not found" copy="The route does not match an AgentProof workspace page.">
      <Link className="btn-press btn-primary" to="/">Return to Dashboard</Link>
    </SectionPage>
  );
}
