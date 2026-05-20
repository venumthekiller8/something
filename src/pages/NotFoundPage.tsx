import { Link } from 'react-router-dom';
import { useTier } from '@/hooks/useTier';

export function NotFoundPage() {
  useTier(1);
  return (
    <div className="panel p-8 max-w-md mx-auto text-center space-y-3">
      <p className="text-xs uppercase tracking-widest text-[var(--accent)]">404</p>
      <h1 className="text-2xl font-bold">No record found.</h1>
      <p className="text-terminal-dim text-sm">
        That URL didn't resolve. Try the home page.
      </p>
      <Link to="/" className="btn-primary inline-flex">return home</Link>
    </div>
  );
}
