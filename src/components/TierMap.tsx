import { Link } from 'react-router-dom';
import { TIERS, getLessonsByTier, getBoss } from '@/lib/content';
import { isTierUnlocked, isBossComplete } from '@/lib/unlocks';
import { useProgress } from '@/hooks/useProgress';

const TIER_BG = {
  1: 'rgba(34, 211, 238, 0.12)',
  2: 'rgba(52, 211, 153, 0.12)',
  3: 'rgba(251, 191, 36, 0.12)',
  4: 'rgba(167, 139, 250, 0.12)',
} as const;

export function TierMap() {
  const progress = useProgress();
  const allLessons = TIERS.flatMap((t) => {
    const ls = getLessonsByTier(t.id);
    const boss = getBoss(t.id);
    return boss ? [...ls, boss] : ls;
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {TIERS.map((t) => {
        const unlocked = isTierUnlocked(t.id, allLessons, progress);
        const lessons = getLessonsByTier(t.id);
        const completedLessons = lessons.filter((l) =>
          progress.completedLessons.includes(l.id),
        ).length;
        const bossDone = isBossComplete(t.id, progress);

        const className = `panel p-5 flex flex-col gap-2 transition-colors ${
          unlocked
            ? 'hover:border-[var(--accent)] hover:shadow-glow cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]'
            : 'opacity-50 cursor-not-allowed'
        }`;
        const style: React.CSSProperties | undefined = unlocked
          ? { borderColor: t.accent, background: TIER_BG[t.id] }
          : undefined;

        const inner = (
          <>
            <div className="flex items-baseline justify-between">
              <span
                className="text-xs uppercase tracking-widest"
                style={{ color: t.accent }}
              >
                Tier {t.id}
              </span>
              {bossDone && (
                <span className="pill" style={{ color: t.accent, borderColor: t.accent }}>
                  ✓ boss
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-terminal-fg">{t.name}</h3>
            <p className="text-sm text-terminal-dim leading-snug">{t.tagline}</p>
            <div className="text-xs text-terminal-dim mt-auto">
              {unlocked
                ? `${completedLessons} / ${lessons.length} lessons complete`
                : 'Locked. Defeat the previous tier boss.'}
            </div>
          </>
        );

        if (unlocked) {
          return (
            <Link
              key={t.id}
              to={`/tier/${t.id}`}
              className={className}
              style={style}
              aria-label={`Tier ${t.id}: ${t.name}. ${t.tagline}`}
            >
              {inner}
            </Link>
          );
        }
        return (
          <div
            key={t.id}
            aria-disabled
            className={className}
            style={style}
            role="group"
            aria-label={`Tier ${t.id}: ${t.name} (locked)`}
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
}
