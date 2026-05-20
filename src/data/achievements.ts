import type { Progress } from '@/lib/progress';
import type { Lesson } from '@/lib/content';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  /** Emoji or short text glyph for the achievement card. */
  icon: string;
  /**
   * Pure predicate. Given the current progress and the full lesson set,
   * returns true iff the achievement is currently earned. Predicates must
   * be deterministic and side-effect-free.
   */
  predicate: (progress: Progress, allLessons: Lesson[]) => boolean;
}

const DNS_LESSON_IDS = ['t1-l02', 't2-l06', 't2-l07'] as const;
const SPEEDRUN_WINDOW_MS = 10 * 60 * 1000;
const SPEEDRUN_THRESHOLD = 5;
const PRECISE_THRESHOLD = 10;

function lessonComplete(p: Progress, id: string): boolean {
  return p.completedLessons.includes(id);
}

function challengeMeta(p: Progress, id: string) {
  return p.completedChallenges[id];
}

function lessonChallengesAllSolvedNoHints(p: Progress, lesson: Lesson): boolean {
  if (!lessonComplete(p, lesson.id)) return false;
  if (lesson.challenges.length === 0) return false;
  return lesson.challenges.every((c) => {
    const m = challengeMeta(p, c.id);
    return m && m.hintsUsed === 0;
  });
}

/** Catalog of every achievement. The ORDER here is the display order. */
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-footprint',
    title: 'First Footprint',
    description: 'Complete your first lesson.',
    icon: '👣',
    predicate: (p) => lessonComplete(p, 't1-l01'),
  },
  {
    id: 'dns-whisperer',
    title: 'DNS Whisperer',
    description: 'Complete every DNS-themed lesson (L02, L06, L07).',
    icon: '📡',
    predicate: (p) => DNS_LESSON_IDS.every((id) => lessonComplete(p, id)),
  },
  {
    id: 'cert-sleuth',
    title: 'Cert Sleuth',
    description: 'Complete the TLS and Certificate Transparency lessons.',
    icon: '🔐',
    predicate: (p) => lessonComplete(p, 't2-l08') && lessonComplete(p, 't2-l09'),
  },
  {
    id: 'tier-1-cleared',
    title: 'Tier 1 Cleared',
    description: 'Defeat the Tier 1 boss puzzle.',
    icon: '🥇',
    predicate: (p) => lessonComplete(p, 't1-boss'),
  },
  {
    id: 'subdomain-hunter',
    title: 'Subdomain Hunter',
    description: 'Defeat the Tier 2 boss puzzle.',
    icon: '🛰️',
    predicate: (p) => lessonComplete(p, 't2-boss'),
  },
  {
    id: 'operator-online',
    title: 'Operator Online',
    description: 'Defeat the Tier 3 boss puzzle.',
    icon: '🖥️',
    predicate: (p) => lessonComplete(p, 't3-boss'),
  },
  {
    id: 'architect',
    title: 'Architect',
    description: 'Defeat the Tier 4 boss puzzle.',
    icon: '🏛️',
    predicate: (p) => lessonComplete(p, 't4-boss'),
  },
  {
    id: 'capstone-cleared',
    title: 'Capstone Cleared',
    description: 'Solve the multi-stage capstone CTF.',
    icon: '🏆',
    predicate: (p) => lessonComplete(p, 'capstone'),
  },
  {
    id: 'seven-day-streak',
    title: '7-Day Streak',
    description: 'Practice on seven different UTC days in a row.',
    icon: '🔥',
    predicate: (p) =>
      (p.streak?.longest ?? 0) >= 7 || (p.streak?.count ?? 0) >= 7,
  },
  {
    id: 'zero-hint-run',
    title: 'Zero Hint Run',
    description: 'Complete a full lesson without revealing a single hint.',
    icon: '🧠',
    predicate: (p, all) =>
      all.some((l) => l.kind === 'lesson' && lessonChallengesAllSolvedNoHints(p, l)),
  },
  {
    id: 'speedrunner',
    title: 'Speedrunner',
    description: 'Complete five challenges within ten minutes.',
    icon: '⚡',
    predicate: (p) => {
      const stamps = Object.values(p.completedChallenges)
        .map((r) => r.completedAt)
        .filter((t): t is number => typeof t === 'number')
        .sort((a, b) => a - b);
      if (stamps.length < SPEEDRUN_THRESHOLD) return false;
      for (let i = 0; i + SPEEDRUN_THRESHOLD - 1 < stamps.length; i++) {
        const span = stamps[i + SPEEDRUN_THRESHOLD - 1] - stamps[i];
        if (span <= SPEEDRUN_WINDOW_MS) return true;
      }
      return false;
    },
  },
  {
    id: 'no-wrong-answers',
    title: 'No Wrong Answers',
    description: 'Solve ten challenges on the first attempt.',
    icon: '🎯',
    predicate: (p) => {
      const oneShots = Object.values(p.completedChallenges).filter(
        (r) => r.attempts === 1,
      );
      return oneShots.length >= PRECISE_THRESHOLD;
    },
  },
  {
    id: 'source-mapper',
    title: 'Source Mapper',
    description: 'Complete L15 - DevTools: Sources.',
    icon: '🗺️',
    predicate: (p) => lessonComplete(p, 't3-l15'),
  },
  {
    id: 'jq-ninja',
    title: 'jq Ninja',
    description: 'Complete L20 - jq for JSON wrangling at scale.',
    icon: '🥷',
    predicate: (p) => lessonComplete(p, 't4-l20'),
  },
  {
    id: 'methodologist',
    title: 'Methodologist',
    description: 'Complete L21 - Building a reusable recon playbook.',
    icon: '📒',
    predicate: (p) => lessonComplete(p, 't4-l21'),
  },
  {
    id: 'ethics-first',
    title: 'Ethics First',
    description: 'Complete L22 - Ethics, scope, and legal frameworks.',
    icon: '⚖️',
    predicate: (p) => lessonComplete(p, 't4-l22'),
  },
];

export function getAchievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/**
 * Evaluate every achievement predicate against the current progress.
 * Returns the ordered list of achievement ids that should be unlocked.
 *
 * Predicates are exception-guarded so a misbehaving entry never crashes
 * the store, but the failure is surfaced via `console.error` so it is
 * debuggable in dev rather than silently swallowed.
 */
export function evaluateAchievements(
  progress: Progress,
  allLessons: Lesson[],
): string[] {
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) {
    try {
      if (a.predicate(progress, allLessons)) out.push(a.id);
    } catch (err) {
      console.error(
        `[recon-academy] achievement predicate "${a.id}" threw; skipping.`,
        err,
      );
    }
  }
  return out;
}
