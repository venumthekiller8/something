import { useEffect, useMemo } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { getLesson, getAllLessons, TIERS } from '@/lib/content';
import { isLessonUnlocked, lockReason } from '@/lib/unlocks';
import { useProgress, progressActions } from '@/hooks/useProgress';
import { useTier } from '@/hooks/useTier';
import { MarkdownView } from '@/components/MarkdownView';
import { ChallengeCard } from '@/components/ChallengeCard';
import { pushToast } from '@/hooks/useToasts';

export function LessonPage() {
  const { lessonId } = useParams();
  const lesson = lessonId ? getLesson(lessonId) : undefined;
  useTier(lesson?.tier ?? null);

  const progress = useProgress();
  const all = getAllLessons();

  // Auto-mark the lesson complete the moment all of its challenges are
  // solved. This is the canonical "lesson done" signal - it also awards
  // the lesson's bulk XP exactly once via the progress store.
  const allChallengesDone = useMemo(() => {
    if (!lesson) return false;
    if (lesson.challenges.length === 0) return false;
    return lesson.challenges.every(
      (c) => !!progress.completedChallenges[c.id],
    );
  }, [lesson, progress.completedChallenges]);

  useEffect(() => {
    if (!lesson) return;
    if (!allChallengesDone) return;
    if (progress.completedLessons.includes(lesson.id)) return;
    // Engine awards lesson XP atomically with the completion mark, so
    // a re-fire of this effect can never double-award XP - the engine
    // returns 0 on the second call.
    const awarded = progressActions.markLessonComplete(lesson.id, lesson.xp);
    if (awarded > 0) {
      pushToast({
        title: 'Lesson complete',
        body: `${lesson.title} · +${awarded} XP`,
      });
    }
  }, [lesson, allChallengesDone, progress.completedLessons]);

  if (!lessonId) return <Navigate to="/" replace />;
  if (!lesson) {
    return (
      <div className="panel p-6 max-w-xl mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold">Lesson not found</h1>
        <Link to="/" className="btn-primary inline-flex">go home</Link>
      </div>
    );
  }

  const unlocked = isLessonUnlocked(lesson.id, all, progress);
  if (!unlocked) {
    return (
      <div className="panel p-6 max-w-xl mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold">{lesson.title}</h1>
        <p className="text-terminal-dim">
          {lockReason(lesson, all, progress) ?? 'This lesson is locked.'}
        </p>
        <Link to={`/tier/${lesson.tier}`} className="btn-primary inline-flex">
          back to tier {lesson.tier}
        </Link>
      </div>
    );
  }

  // Find the next available lesson in the same tier (or the boss) for the
  // "Next" call to action when this one is complete.
  const tierLessons = all.filter((l) => l.tier === lesson.tier);
  const idx = tierLessons.findIndex((l) => l.id === lesson.id);
  const next = tierLessons.slice(idx + 1).find(
    (l) => isLessonUnlocked(l.id, all, progress) || l.kind === 'boss',
  );

  const lessonComplete = progress.completedLessons.includes(lesson.id);
  const tierMeta = TIERS.find((t) => t.id === lesson.tier);

  return (
    <article className="space-y-6 max-w-3xl mx-auto">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[var(--accent)]">
          <Link to={`/tier/${lesson.tier}`} className="hover:underline">
            {tierMeta?.name ?? `Tier ${lesson.tier}`}
          </Link>{' '}
          {lesson.kind === 'boss' ? '· BOSS' : `· L${String(lesson.order).padStart(2, '0')}`}
        </p>
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
        <div className="flex gap-2 text-xs text-terminal-dim">
          <span className="pill">difficulty {lesson.difficulty}/5</span>
          <span className="pill">+{lesson.xp} xp on completion</span>
          {lessonComplete && (
            <span className="pill border-[var(--accent)] text-[var(--accent)]">
              ✓ complete
            </span>
          )}
        </div>
      </header>

      <MarkdownView source={lesson.body} />

      {lesson.challenges.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">
            {lesson.kind === 'boss' ? 'Stages' : 'Checks for understanding'}
          </h2>
          {lesson.challenges.map((c, i) => (
            <ChallengeCard
              key={c.id}
              challenge={c}
              index={i + 1}
              xp={lesson.kind === 'boss' ? 50 : 25}
            />
          ))}
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-terminal-line">
        <Link to={`/tier/${lesson.tier}`} className="btn">
          ← back to tier
        </Link>
        {lessonComplete && next && (
          <Link to={`/lesson/${next.id}`} className="btn-primary">
            next: {next.title} →
          </Link>
        )}
      </footer>
    </article>
  );
}
