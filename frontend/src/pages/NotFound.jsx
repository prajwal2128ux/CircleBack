import { Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-transparent text-[var(--text-primary)] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <span className="badge mb-4">404</span>
        <h1 className="heading-4 text-[var(--text-primary)] mb-2">Page not found</h1>
        <p className="body-6 text-[var(--text-secondary)] mb-6">
          The page you requested does not exist or has moved. Use the link below to return to CircleBack.
        </p>
        <Link to="/" className="btn btn-primary button-sm">
          <ArrowLeft size={16} /> Return to CircleBack
        </Link>
      </div>
    </div>
  );
}
