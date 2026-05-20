import { useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import {
  TIERS,
  getLessonsByTier,
  getBoss,
  getAllLessons,
  type TierId,
} from '@/lib/content';
import {
  isLessonUnlocked,
  isBossUnlocked,
  isTierUnlocked,
  isCheatSheetUnlocked,
  lockReason,
} from '@/lib/unlocks';
import { useProgress } from '@/hooks/useProgress';
import { useTier } from '@/hooks/useTier';
import { LessonCard } from '@/components/LessonCard';
import { LockBadge } from '@/components/LockBadge';
import { getCheatSheet } from '@/data/cheatsheets';
import { prefetchLessonPage } from '@/lib/route-prefetch';

export function TierPage() {
  const { tierId } = useParams();
  const idNum = Number(tierId);
  const tier = TIERS.find((t) => t.id === idNum);
  useTier((tier?.id as TierId) ?? null);

  // Every lesson card on this page links into LessonPage. Warm the
  // lazy chunk on mount so the first click doesn't render the
  // Suspense "loading…" fallback.
  useEffect(() => {
    prefetchLessonPage();
  }, []);

  const progress = useProgress();
  const all = getAllLessons();

  if (!tier) return <Navigate to="/" replace />;

  const tierUnlocked = isTierUnlocked(tier.id, all, progress);
  const lessons = getLessonsByTier(tier.id);
  const boss = getBoss(tier.id);
  const bossUnlocked = boss ? isBossUnlocked(tier.id, all, progress) : false;
  const cheatUnlocked = isCheatSheetUnlocked(tier.id, progress);

  if (!tierUnlocked) {
    return (
      <div className="panel p-6 max-w-xl mx-auto text-center space-y-3">
        <h1 className="text-2xl font-bold">Tier {tier.id} - {tier.name}</h1>
        <p className="text-terminal-dim">
          This tier is locked. Defeat the Tier {tier.id - 1} boss to enter.
        </p>
        <Link to={`/tier/${tier.id - 1}`} className="btn-primary inline-flex">
          back to tier {tier.id - 1}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[var(--accent)]">
          Tier {tier.id} · {tier.slug}
        </p>
        <h1 className="text-3xl font-bold">{tier.name}</h1>
        <p className="text-terminal-dim max-w-prose">{tier.tagline}</p>
      </header>

      <section>
        <h2 className="text-lg font-semibold mb-3">Lessons</h2>
        {lessons.length === 0 ? (
          <p className="text-terminal-dim text-sm">
            More lessons land in the next content release. The seed lesson
            below is fully playable now.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {lessons.map((l) => (
              <LessonCard
                key={l.id}
                lesson={l}
                unlocked={isLessonUnlocked(l.id, all, progress)}
                completed={progress.completedLessons.includes(l.id)}
                lockReason={lockReason(l, all, progress)}
              />
            ))}
          </div>
        )}
      </section>

      {boss && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Boss</h2>
          <LessonCard
            lesson={boss}
            unlocked={bossUnlocked}
            completed={progress.completedLessons.includes(boss.id)}
            lockReason={
              bossUnlocked
                ? null
                : `Complete every lesson in Tier ${tier.id} to unlock the boss.`
            }
          />
        </section>
      )}

      <section>
        <h2 className="text-lg font-semibold mb-3">Cheat sheet</h2>
        {cheatUnlocked ? (
          <div className="panel p-4 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-semibold">Tier {tier.id} cheat sheet</h3>
              <p className="text-sm text-terminal-dim">
                One-page summary of every command and concept covered. Save it
                somewhere durable.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => downloadCheatSheet(tier.id)}
            >
              download tier{tier.id}.md
            </button>
          </div>
        ) : (
          <div className="panel p-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold">Tier {tier.id} cheat sheet</h3>
              <p className="text-sm text-terminal-dim">
                Unlocks when you defeat the Tier {tier.id} boss.
              </p>
            </div>
            <LockBadge />
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * Build a Blob from the imported cheat-sheet markdown and trigger a
 * download. Pure browser API - works offline once the bundle is loaded.
 */
function downloadCheatSheet(tier: TierId): void {
  const md = getCheatSheet(tier);
  if (!md) return;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `recon-academy-tier${tier}-cheatsheet.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Give the browser a tick to start the download before we revoke.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
