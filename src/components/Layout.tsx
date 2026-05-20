import { Link, NavLink, Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { useProgress } from '@/hooks/useProgress';
import { levelForXp, progressInLevel } from '@/lib/xp';
import { ProgressBar } from './ProgressBar';
import { AchievementToast } from './AchievementToast';

export function Layout() {
  const progress = useProgress();
  const level = levelForXp(progress.xp);

  // Apply settings (scanlines, reduceMotion) at the document level so they
  // affect every page. Settings are persisted in localStorage so this also
  // re-applies after a reload.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('scanlines', progress.settings.scanlines);
    html.classList.toggle('reduce-motion-aware', progress.settings.reduceMotion);
  }, [progress.settings.scanlines, progress.settings.reduceMotion]);

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded text-sm transition-colors ${
      isActive
        ? 'text-[var(--accent)] border border-[var(--accent)]'
        : 'text-terminal-dim hover:text-terminal-fg border border-transparent'
    }`;

  return (
    <div className="min-h-full flex flex-col">
      <header className="border-b border-terminal-line bg-terminal-bg/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <Link to="/" className="font-bold text-lg flex items-center gap-2">
            <span className="text-[var(--accent)]">&gt;_</span>
            <span>recon.academy</span>
          </Link>
          <nav className="flex items-center gap-1 ml-2">
            <NavLink to="/" end className={navLinkClasses}>
              home
            </NavLink>
            <NavLink to="/tier/1" className={navLinkClasses}>
              tier 1
            </NavLink>
            <NavLink to="/tier/2" className={navLinkClasses}>
              tier 2
            </NavLink>
            <NavLink to="/tier/3" className={navLinkClasses}>
              tier 3
            </NavLink>
            <NavLink to="/tier/4" className={navLinkClasses}>
              tier 4
            </NavLink>
            <NavLink to="/about" className={navLinkClasses}>
              about
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:block w-40">
              <ProgressBar
                value={progressInLevel(progress.xp)}
                label={`lvl ${level} · ${progress.xp} xp`}
              />
            </div>
            <NavLink
              to="/profile"
              className="pill hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              profile
            </NavLink>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-terminal-line text-xs text-terminal-dim">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap gap-3 justify-between">
          <span>
            Recon Academy. Information is public; <em>actions on systems</em> require
            authorization. Practice on your own infrastructure or
            consenting targets only.
          </span>
          <span>v0.1 · static · no backend · no telemetry</span>
        </div>
      </footer>

      <AchievementToast />
    </div>
  );
}
