import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Terminal } from '@/components/Terminal';
import { TierMap } from '@/components/TierMap';
import { useProgress } from '@/hooks/useProgress';
import { useTier } from '@/hooks/useTier';
import { getAllLessons } from '@/lib/content';
import { isLessonUnlocked } from '@/lib/unlocks';
import { pickTip } from '@/data/tips';
import { prefetchAboutPage, prefetchLessonPage } from '@/lib/route-prefetch';

export function Home() {
  // Home has no specific tier - default to tier 1's accent.
  useTier(1);

  // Warm the lazy chunks the user is most likely to hit next: every
  // lesson card on this page links into LessonPage, and the ethics-brief
  // CTA links into AboutPage. Calling these on mount loads the chunks
  // in the idle period before the first click, eliminating the
  // Suspense "loading…" flash on the first navigation.
  useEffect(() => {
    prefetchLessonPage();
    prefetchAboutPage();
  }, []);

  const progress = useProgress();
  const all = getAllLessons();
  // useMemo with an empty deps array picks one tip per mount (i.e., per
  // page visit). Reloading the page picks a new one.
  const tip = useMemo(() => pickTip(), []);

  // Pick "continue where you left off": the first regular lesson that is
  // unlocked but not yet completed.
  const continueLesson = all.find(
    (l) =>
      l.kind === 'lesson' &&
      isLessonUnlocked(l.id, all, progress) &&
      !progress.completedLessons.includes(l.id),
  );
  const hasProgress = progress.completedLessons.length > 0 || progress.xp > 0;

  return (
    <div className="space-y-10">
      <section className="grid lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight">
            <span className="text-[var(--accent)]">recon</span>.academy
          </h1>
          <p className="text-lg text-terminal-fg/90">
            A gamified, beginner-first crash course in <em>web reconnaissance</em>.
            Public information, public infrastructure, and the tools that already
            ship on your laptop.
          </p>
          <p className="text-terminal-dim">
            No third-party installs. No proprietary tooling. Just <code className="text-[var(--accent)]">dig</code>,
            <code className="text-[var(--accent)]"> whois</code>, <code className="text-[var(--accent)]">curl</code>,
            <code className="text-[var(--accent)]"> openssl</code>,
            <code className="text-[var(--accent)]"> jq</code>, your browser's DevTools, and a clear head.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/tier/1"
              className="btn-primary"
              data-testid="start-tier-1"
            >
              start tier 1
            </Link>
            {hasProgress && continueLesson && (
              <Link to={`/lesson/${continueLesson.id}`} className="btn">
                continue: {continueLesson.title}
              </Link>
            )}
            <Link to="/about" className="btn">
              read the ethics brief
            </Link>
          </div>
          <p className="text-xs text-terminal-dim pt-2 max-w-prose">
            <strong>Practice safely.</strong> Examples target documented sandboxes
            (example.com, scanme.nmap.org), your own infrastructure, and explicitly
            scoped programs. Information is public. Action on someone else's
            systems requires authorization.
          </p>
        </div>

        <Terminal
          title="recon@academy:~"
          script={[
            'dig +short example.com',
            '93.184.215.14',
            'whois iana.org | head -3',
            'Domain Name: IANA.ORG',
            'curl -sI https://example.com',
            'HTTP/2 200',
          ]}
          speed={22}
        />
      </section>

      {/* Tip of the day */}
      <section
        className="panel p-4 flex items-start gap-3"
        data-testid="tip-of-the-day"
        aria-label="Tip of the day"
      >
        <span
          className="text-2xl select-none leading-none mt-0.5"
          aria-hidden
        >
          💡
        </span>
        <div>
          <div className="text-xs uppercase tracking-widest text-[var(--accent)] mb-1">
            Tip of the day
          </div>
          <p className="text-sm text-terminal-fg/90">{tip}</p>
        </div>
      </section>

      <section>
        <header className="mb-4">
          <h2 className="text-2xl font-bold">The four tiers</h2>
          <p className="text-sm text-terminal-dim">
            Each tier is a curriculum theme. Finish every lesson in a tier
            to unlock its boss puzzle. Defeating the boss unlocks the next
            tier and a downloadable cheat sheet for the one you just cleared.
          </p>
        </header>
        <TierMap />
      </section>

      {hasProgress && (
        <section className="panel p-4 flex flex-wrap items-center gap-4 justify-between">
          <div>
            <h3 className="text-base font-semibold">Run in progress</h3>
            <p className="text-sm text-terminal-dim">
              {progress.completedLessons.length} lessons cleared ·{' '}
              {progress.xp} xp banked · {progress.streak.count} day streak
            </p>
          </div>
          {continueLesson && (
            <Link to={`/lesson/${continueLesson.id}`} className="btn-primary">
              continue: {continueLesson.title}
            </Link>
          )}
          {!continueLesson && (
            <Link to="/profile" className="btn">
              view profile
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
