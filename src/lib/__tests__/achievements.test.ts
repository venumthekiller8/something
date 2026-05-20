import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ACHIEVEMENTS,
  evaluateAchievements,
  getAchievement,
} from '@/data/achievements';
import {
  progressStore,
  defaultProgress,
  setIntegrations,
  clearIntegrations,
  setNow,
  resetNow,
  type Progress,
} from '@/lib/progress';
import { getAllLessons, type Lesson } from '@/lib/content';

const ALL: Lesson[] = getAllLessons();

function freshProgress(): Progress {
  return defaultProgress();
}

describe('achievements catalog', () => {
  it('has at least 15 entries', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(15);
  });

  it('every entry has id, title, description, icon, predicate', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.id).toMatch(/^[a-z][a-z0-9-]+$/);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.description.length).toBeGreaterThan(0);
      expect(a.icon.length).toBeGreaterThan(0);
      expect(typeof a.predicate).toBe('function');
    }
  });

  it('every id is unique', () => {
    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    expect(ids.size).toBe(ACHIEVEMENTS.length);
  });

  it('returns no achievements for an empty progress state', () => {
    expect(evaluateAchievements(freshProgress(), ALL)).toEqual([]);
  });

  it('predicates are pure: identical input yields identical output', () => {
    const p = freshProgress();
    p.completedLessons = ['t1-l01'];
    const a = evaluateAchievements(p, ALL);
    const b = evaluateAchievements(p, ALL);
    expect(a).toEqual(b);
  });
});

describe('evaluateAchievements transitions', () => {
  it('first-footprint fires when L01 is completed', () => {
    const p = freshProgress();
    expect(evaluateAchievements(p, ALL)).not.toContain('first-footprint');
    p.completedLessons = ['t1-l01'];
    expect(evaluateAchievements(p, ALL)).toContain('first-footprint');
  });

  it('dns-whisperer requires every DNS-themed lesson', () => {
    const p = freshProgress();
    p.completedLessons = ['t1-l02', 't2-l06'];
    expect(evaluateAchievements(p, ALL)).not.toContain('dns-whisperer');
    p.completedLessons = ['t1-l02', 't2-l06', 't2-l07'];
    expect(evaluateAchievements(p, ALL)).toContain('dns-whisperer');
  });

  it('cert-sleuth needs both L08 and L09', () => {
    const p = freshProgress();
    p.completedLessons = ['t2-l08'];
    expect(evaluateAchievements(p, ALL)).not.toContain('cert-sleuth');
    p.completedLessons = ['t2-l08', 't2-l09'];
    expect(evaluateAchievements(p, ALL)).toContain('cert-sleuth');
  });

  it('tier-1-cleared fires when t1-boss is completed', () => {
    const p = freshProgress();
    p.completedLessons = ['t1-boss'];
    expect(evaluateAchievements(p, ALL)).toContain('tier-1-cleared');
  });

  it('subdomain-hunter / operator-online / architect each fire on their boss', () => {
    const p = freshProgress();
    p.completedLessons = ['t2-boss'];
    expect(evaluateAchievements(p, ALL)).toContain('subdomain-hunter');
    p.completedLessons = ['t3-boss'];
    expect(evaluateAchievements(p, ALL)).toContain('operator-online');
    p.completedLessons = ['t4-boss'];
    expect(evaluateAchievements(p, ALL)).toContain('architect');
  });

  it('capstone-cleared fires when capstone is in completedLessons', () => {
    const p = freshProgress();
    p.completedLessons = ['capstone'];
    expect(evaluateAchievements(p, ALL)).toContain('capstone-cleared');
  });

  it('seven-day-streak fires at count >= 7 OR longest >= 7', () => {
    const p1 = freshProgress();
    p1.streak = { lastDay: '2025-01-07', count: 7, longest: 7 };
    expect(evaluateAchievements(p1, ALL)).toContain('seven-day-streak');

    const p2 = freshProgress();
    p2.streak = { lastDay: '2025-02-01', count: 1, longest: 8 };
    expect(evaluateAchievements(p2, ALL)).toContain('seven-day-streak');

    const p3 = freshProgress();
    p3.streak = { lastDay: '2025-01-04', count: 4, longest: 4 };
    expect(evaluateAchievements(p3, ALL)).not.toContain('seven-day-streak');
  });

  it('zero-hint-run requires a fully solved lesson with hintsUsed=0 across every challenge', () => {
    const lesson = ALL.find(
      (l) => l.kind === 'lesson' && l.challenges.length >= 1,
    )!;
    const p = freshProgress();
    p.completedLessons = [lesson.id];
    for (const c of lesson.challenges) {
      p.completedChallenges[c.id] = {
        attempts: 1,
        hintsUsed: 0,
        completedAt: 1,
      };
    }
    expect(evaluateAchievements(p, ALL)).toContain('zero-hint-run');

    // Now mark one challenge as having used a hint - should no longer fire
    // (assuming this lesson is the only completed lesson).
    if (lesson.challenges.length > 0) {
      p.completedChallenges[lesson.challenges[0].id].hintsUsed = 1;
      // It might still fire if another lesson is completed, but in a fresh
      // state with only this one lesson, it should not.
      expect(evaluateAchievements(p, ALL)).not.toContain('zero-hint-run');
    }
  });

  it('speedrunner fires when 5 challenges complete within a 10-minute window', () => {
    const p = freshProgress();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      p.completedChallenges[`c${i}`] = {
        attempts: 1,
        hintsUsed: 0,
        completedAt: t0 + i * 60_000, // 1-minute apart
      };
    }
    expect(evaluateAchievements(p, ALL)).toContain('speedrunner');
  });

  it('speedrunner does NOT fire if the 5 stamps span more than 10 minutes', () => {
    const p = freshProgress();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      p.completedChallenges[`c${i}`] = {
        attempts: 1,
        hintsUsed: 0,
        // 3-minute gap each => spans 12 minutes total
        completedAt: t0 + i * 3 * 60_000,
      };
    }
    expect(evaluateAchievements(p, ALL)).not.toContain('speedrunner');
  });

  it('no-wrong-answers fires when 10 challenges have attempts === 1', () => {
    const p = freshProgress();
    for (let i = 0; i < 10; i++) {
      p.completedChallenges[`c${i}`] = {
        attempts: 1,
        hintsUsed: 0,
        completedAt: i,
      };
    }
    expect(evaluateAchievements(p, ALL)).toContain('no-wrong-answers');
  });

  it('no-wrong-answers does NOT fire if any of those attempts > 1', () => {
    const p = freshProgress();
    for (let i = 0; i < 10; i++) {
      p.completedChallenges[`c${i}`] = {
        attempts: i === 0 ? 3 : 1,
        hintsUsed: 0,
        completedAt: i,
      };
    }
    // Only 9 single-shot completions => below threshold
    expect(evaluateAchievements(p, ALL)).not.toContain('no-wrong-answers');
  });

  it('source-mapper / jq-ninja / methodologist / ethics-first each fire on their lesson', () => {
    expect(getAchievement('source-mapper')?.predicate(
      { ...freshProgress(), completedLessons: ['t3-l15'] },
      ALL,
    )).toBe(true);
    expect(getAchievement('jq-ninja')?.predicate(
      { ...freshProgress(), completedLessons: ['t4-l20'] },
      ALL,
    )).toBe(true);
    expect(getAchievement('methodologist')?.predicate(
      { ...freshProgress(), completedLessons: ['t4-l21'] },
      ALL,
    )).toBe(true);
    expect(getAchievement('ethics-first')?.predicate(
      { ...freshProgress(), completedLessons: ['t4-l22'] },
      ALL,
    )).toBe(true);
  });
});

describe('achievement integration with progress store', () => {
  beforeEach(() => {
    globalThis.localStorage?.clear();
    progressStore.resetAll();
    setNow(() => 1_700_000_000_000);
    setIntegrations({
      evaluateAchievements: (p) => evaluateAchievements(p, ALL),
    });
  });
  afterEach(() => {
    clearIntegrations();
    resetNow();
  });

  it('appends new achievement ids exactly once', () => {
    progressStore.markLessonComplete('t1-l01');
    expect(progressStore.get().achievements).toContain('first-footprint');

    // Marking again should not duplicate (markLessonComplete is
    // idempotent and returns 0 on the second call).
    progressStore.markLessonComplete('t1-l01');
    const ach = progressStore.get().achievements;
    const count = ach.filter((id) => id === 'first-footprint').length;
    expect(count).toBe(1);
  });

  it('fires onAchievementUnlocked exactly once per new id', () => {
    const fired: string[] = [];
    setIntegrations({
      evaluateAchievements: (p) => evaluateAchievements(p, ALL),
      onAchievementUnlocked: (id) => fired.push(id),
    });

    progressStore.markLessonComplete('t1-l01');
    progressStore.markLessonComplete('t1-l01'); // idempotent
    expect(fired.filter((x) => x === 'first-footprint').length).toBe(1);
  });

  it('does not re-fire achievements on subsequent unrelated mutations', () => {
    progressStore.markLessonComplete('t1-l01');
    const before = progressStore.get().achievements.length;
    // Add some XP - achievements should not be appended again.
    progressStore.addXp(10);
    expect(progressStore.get().achievements.length).toBe(before);
  });
});
