import type { Progress } from './progress';
import type { Lesson, TierId } from './content';

/**
 * Pure gating logic. Every function here is referentially transparent so
 * the UI can call them eagerly without worrying about cache coherency.
 *
 * Rules (canonical, per task spec):
 *   1. A lesson is unlocked when all its prerequisites are completed.
 *   2. A tier's boss unlocks when every regular (non-boss) lesson in that
 *      tier is completed.
 *   3. The next tier's first lessons unlock when the previous tier's
 *      boss is completed. We express this as an implicit prerequisite:
 *      tier N (N > 1)'s lessons whose prerequisites array is empty are
 *      gated on the tier N-1 boss being completed.
 *   4. Tier N's cheat sheet unlocks when tier N's boss is completed.
 *   5. The capstone unlocks when all four tier bosses are completed.
 */

export const TIER_IDS: readonly TierId[] = [1, 2, 3, 4] as const;

export function bossIdForTier(tier: TierId): string {
  return `t${tier}-boss`;
}

export function isLessonComplete(lessonId: string, progress: Progress): boolean {
  return progress.completedLessons.includes(lessonId);
}

export function isBossComplete(tier: TierId, progress: Progress): boolean {
  return progress.completedLessons.includes(bossIdForTier(tier));
}

/**
 * A lesson is unlocked iff:
 *   - all its `prerequisites` lesson ids are completed, AND
 *   - if the lesson is in tier > 1 AND it has no prerequisites listed,
 *     the previous tier's boss is completed (implicit cross-tier gate).
 */
export function isLessonUnlocked(
  lessonId: string,
  allLessons: Lesson[],
  progress: Progress,
): boolean {
  const lesson = allLessons.find((l) => l.id === lessonId);
  if (!lesson) return false;

  // Boss lessons follow a different rule.
  if (lesson.kind === 'boss') {
    return isBossUnlocked(lesson.tier, allLessons, progress);
  }

  // Capstone is its own thing.
  if (lesson.kind === 'capstone') {
    return isCapstoneUnlocked(progress);
  }

  // Cross-tier gate for tier-N (N>1) entry lessons.
  if (lesson.tier > 1 && lesson.prerequisites.length === 0) {
    if (!isBossComplete((lesson.tier - 1) as TierId, progress)) return false;
  }

  // All declared prerequisites must be completed.
  return lesson.prerequisites.every((p) => isLessonComplete(p, progress));
}

/**
 * The boss for tier N unlocks once every regular lesson in tier N is
 * completed. Bosses themselves and capstones are excluded from the set.
 */
export function isBossUnlocked(
  tier: TierId,
  allLessons: Lesson[],
  progress: Progress,
): boolean {
  const regulars = allLessons.filter(
    (l) => l.tier === tier && l.kind === 'lesson',
  );
  if (regulars.length === 0) return false;
  return regulars.every((l) => isLessonComplete(l.id, progress));
}

/** A tier is enterable when at least one of its lessons (or its boss) is unlocked. */
export function isTierUnlocked(
  tier: TierId,
  _allLessons: Lesson[],
  progress: Progress,
): boolean {
  if (tier === 1) return true;
  return isBossComplete((tier - 1) as TierId, progress);
}

export function isCheatSheetUnlocked(tier: TierId, progress: Progress): boolean {
  return isBossComplete(tier, progress);
}

export function isCapstoneUnlocked(progress: Progress): boolean {
  return TIER_IDS.every((t) => isBossComplete(t, progress));
}

/**
 * Helper for the UI: given a lesson, return a human-readable reason why
 * it is locked, or null if unlocked.
 */
export function lockReason(
  lesson: Lesson,
  allLessons: Lesson[],
  progress: Progress,
): string | null {
  if (isLessonUnlocked(lesson.id, allLessons, progress)) return null;
  if (lesson.kind === 'boss') {
    return `Complete every lesson in Tier ${lesson.tier} to unlock the boss.`;
  }
  if (lesson.kind === 'capstone') {
    return 'Defeat all four tier bosses to unlock the capstone.';
  }
  if (lesson.tier > 1 && lesson.prerequisites.length === 0) {
    return `Defeat the Tier ${lesson.tier - 1} boss to unlock Tier ${lesson.tier}.`;
  }
  const missing = lesson.prerequisites.filter(
    (p) => !isLessonComplete(p, progress),
  );
  if (missing.length === 0) return null;
  const titles = missing
    .map((id) => allLessons.find((l) => l.id === id)?.title ?? id)
    .join(', ');
  return `Requires: ${titles}`;
}
