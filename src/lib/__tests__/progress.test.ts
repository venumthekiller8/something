import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  progressStore,
  defaultProgress,
  parseProgressJson,
  STORAGE_KEY,
  SCHEMA_VERSION,
} from '../progress';
import { levelForXp } from '../xp';

beforeEach(() => {
  globalThis.localStorage?.clear();
  // Reset internal state by saving a default snapshot.
  progressStore.resetAll();
});

describe('progressStore', () => {
  it('returns sensible defaults when localStorage is empty', () => {
    globalThis.localStorage?.clear();
    progressStore.load();
    const p = progressStore.get();
    expect(p.schemaVersion).toBe(SCHEMA_VERSION);
    expect(p.completedLessons).toEqual([]);
    expect(p.xp).toBe(0);
    expect(p.level).toBe(1);
  });

  it('persists across load() calls via localStorage', () => {
    progressStore.markLessonComplete('t1-l01');
    // Rip out the in-memory state and verify load() rebuilds it from storage.
    progressStore.load();
    expect(progressStore.get().completedLessons).toContain('t1-l01');
  });

  it('markChallengeComplete is idempotent and only awards XP once', () => {
    const first = progressStore.markChallengeComplete('c1', 50, {
      attempts: 1,
      hintsUsed: 0,
    });
    expect(first).toBe(50);
    expect(progressStore.get().xp).toBe(50);

    const second = progressStore.markChallengeComplete('c1', 50, {
      attempts: 5,
      hintsUsed: 3,
    });
    expect(second).toBe(0);
    expect(progressStore.get().xp).toBe(50);

    // Attempts should still update for analytics.
    expect(progressStore.get().completedChallenges['c1'].attempts).toBe(5);
    expect(progressStore.get().completedChallenges['c1'].hintsUsed).toBe(3);
  });

  it('markLessonComplete is idempotent and awards XP atomically on first call only', () => {
    // First call awards the lesson XP and returns the delta.
    expect(progressStore.markLessonComplete('t1-l01', 50)).toBe(50);
    expect(progressStore.get().completedLessons).toEqual(['t1-l01']);
    expect(progressStore.get().xp).toBe(50);
    // Second call is a no-op: returns 0, does not double-award XP, does
    // not duplicate the lesson id in completedLessons.
    expect(progressStore.markLessonComplete('t1-l01', 50)).toBe(0);
    expect(progressStore.get().completedLessons.length).toBe(1);
    expect(progressStore.get().xp).toBe(50);
  });

  it('markLessonComplete with no xp argument is a pure completion mark', () => {
    expect(progressStore.markLessonComplete('t1-l02')).toBe(0);
    expect(progressStore.get().completedLessons).toEqual(['t1-l02']);
    expect(progressStore.get().xp).toBe(0);
  });

  it('addXp drives level and never goes below 0', () => {
    progressStore.addXp(50);
    expect(progressStore.get().xp).toBe(50);
    expect(progressStore.get().level).toBe(2);
    progressStore.addXp(-1000);
    expect(progressStore.get().xp).toBe(0);
    expect(progressStore.get().level).toBe(1);
  });

  it('spendXp returns the actually spent amount and clamps to 0', () => {
    progressStore.addXp(40);
    expect(progressStore.spendXp(50)).toBe(40);
    expect(progressStore.get().xp).toBe(0);
    expect(progressStore.spendXp(10)).toBe(0);
  });

  it('resets to defaults on schema version mismatch', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    globalThis.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 999, xp: 99999 }),
    );
    progressStore.load();
    expect(progressStore.get()).toEqual(defaultProgress());
    // Migration MUST log the schemaVersion drop so a v2 release
    // regression is visible in dev tools and bug reports.
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('schemaVersion=999'),
    );
    warnSpy.mockRestore();
  });

  it('survives a malformed payload without crashing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    globalThis.localStorage?.setItem(STORAGE_KEY, '{not json');
    progressStore.load();
    expect(progressStore.get().xp).toBe(0);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('failed to parse stored JSON'),
      expect.anything(),
    );
    warnSpy.mockRestore();
  });

  it('notifies subscribers on save', () => {
    let fires = 0;
    const unsub = progressStore.subscribe(() => {
      fires++;
    });
    progressStore.addXp(10);
    progressStore.addXp(10);
    expect(fires).toBeGreaterThanOrEqual(2);
    unsub();
  });

  it('updateSettings patches without dropping other fields', () => {
    progressStore.updateSettings({ scanlines: true });
    expect(progressStore.get().settings.scanlines).toBe(true);
    expect(progressStore.get().settings.reduceMotion).toBe(false);
  });

  it('records a daily streak', () => {
    progressStore.markLessonComplete('t1-l01');
    const s = progressStore.get().streak;
    expect(s.lastDay).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(s.count).toBe(1);
  });
});

describe('parseProgressJson + migrate level recompute', () => {
  it('always recomputes level from xp on load, ignoring any stored level', () => {
    // A forged or corrupt payload claiming a high level for zero XP
    // must not flow through. `level` is derived state - only the XP
    // curve is the source of truth.
    globalThis.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        completedLessons: [],
        completedChallenges: {},
        xp: 0,
        level: 99,
        achievements: [],
      }),
    );
    progressStore.load();
    expect(progressStore.get().level).toBe(levelForXp(0));
    expect(progressStore.get().level).toBe(1);
  });

  it('recomputes level for a non-zero xp regardless of the stored level', () => {
    globalThis.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        completedLessons: [],
        completedChallenges: {},
        xp: 200,
        level: 1,
        achievements: [],
      }),
    );
    progressStore.load();
    expect(progressStore.get().xp).toBe(200);
    expect(progressStore.get().level).toBe(levelForXp(200));
    expect(progressStore.get().level).toBe(3);
  });

  it('parseProgressJson normalizes level via the XP curve', () => {
    const result = parseProgressJson({
      schemaVersion: SCHEMA_VERSION,
      completedLessons: [],
      completedChallenges: {},
      xp: 50,
      level: 99,
      achievements: [],
    });
    expect('error' in result).toBe(false);
    if ('error' in result) return;
    expect(result.xp).toBe(50);
    expect(result.level).toBe(levelForXp(50));
  });

  it('parseProgressJson rejects malformed completedChallenges records', () => {
    const result = parseProgressJson({
      schemaVersion: SCHEMA_VERSION,
      completedLessons: [],
      completedChallenges: { c1: { attempts: 0, hintsUsed: 0, completedAt: 1 } },
      xp: 0,
      achievements: [],
    });
    expect('error' in result).toBe(true);
  });
});
