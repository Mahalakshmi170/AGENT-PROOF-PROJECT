import { Link } from 'react-router-dom';

export function SectionPage({ title, copy, children }) {
  return (
    <section className="section-page page-enter">
      <div className="section-page__header">
        <div>
          <h1 className="section-page__title">{title}</h1>
          <p className="section-page__copy">{copy}</p>
        </div>
        <Link className="btn-press btn-secondary" to="/">
          Back to Dashboard
        </Link>
      </div>
      <div className="clay-card empty-state">{children}</div>
    </section>
  );
}
