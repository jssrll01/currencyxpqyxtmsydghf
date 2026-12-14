import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import TextReveal from './TextReveal.jsx';

export default function PageHeader({ title, subtitle, right, back = false }) {
  const nav = useNavigate();
  return (
    <header className="page-header">
      {back && (
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Back" onClick={() => nav(-1)}>
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
      )}
      <div className="grow">
        <TextReveal as="h1" className="page-title" text={title} />
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {right ? <div className="header-right">{right}</div> : null}
    </header>
  );
}
