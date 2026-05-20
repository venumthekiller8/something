import { Link } from 'react-router-dom';
import type { Lesson } from '@/lib/content';
import { LockBadge } from './LockBadge';
import { prefetchLessonPage } from '@/lib/route-prefetch';

interface LessonCardProps {
  lesson: Lesson;
  unlocked: boolean;
  completed: boolean;
  lockReason?: string | null;
}

export function LessonCard({ lesson, unlocked, completed, lockReason }: LessonCardProps) {
  const inner = (
    <div
      className={`panel p-4 h-full flex flex-col gap-2 transition-colors ${
        unlocked ? 'hover:border-[var(--accent)] hover:shadow-glow' : 'opacity-60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs text-terminal-dim">
          {lesson.kind === 'boss'
            ? `Tier ${lesson.tier} · BOSS`
            : `Tier ${lesson.tier} · L${String(lesson.order).padStart(2, '0')}`}
        </div>
        <div className="flex gap-1">
          {completed && (
            <span className="pill border-[var(--accent)] text-[var(--accent)]">
              ✓ done
            </span>
          )}
          {!unlocked && <LockBadge reason={lockReason} />}
        </div>
      </div>
      <h3 className="text-base font-semibold text-terminal-fg">{lesson.title}</h3>
      <div className="flex items-center gap-2 mt-auto pt-2 text-xs text-terminal-dim">
        <span>diff {lesson.difficulty}/5</span>
        <span aria-hidden>·</span>
        <span className="text-[var(--accent)]">+{lesson.xp} xp</span>
      </div>
    </div>
  );

  if (!unlocked) {
    return (
      <div aria-disabled className="block" role="group" aria-label={`${lesson.title} (locked)`}>
        {inner}
      </div>
    );
  }
  return (
    <Link
      to={`/lesson/${lesson.id}`}
      className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg"
      aria-label={`Open lesson: ${lesson.title}`}
      onMouseEnter={prefetchLessonPage}
      onFocus={prefetchLessonPage}
    >
      {inner}
    </Link>
  );
}
