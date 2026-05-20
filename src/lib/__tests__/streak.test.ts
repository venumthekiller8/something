import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  progressStore,
  setNow,
  resetNow,
  clearIntegrations,
} from '@/lib/progress';

/** Build a Date that resolves to YYYY-MM-DD at UTC midnight when sliced. */
function utcDay(year: number, month1: number, day: number): number {
  return Date.UTC(year, month1 - 1, day, 12, 0, 0); // noon UTC, safely inside the day
}

describe('daily streak', () => {
  beforeEach(() => {
    globalThis.localStorage?.clear();
    clearIntegrations();
    progressStore.resetAll();
  });
  afterEach(() => {
    resetNow();
    clearIntegrations();
  });

  it('initializes the streak on the first completion', () => {
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markLessonComplete('t1-l01');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-01-10');
    expect(s.count).toBe(1);
    expect(s.longest).toBe(1);
  });

  it('does not change when a second completion lands on the same day', () => {
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markLessonComplete('t1-l01');
    progressStore.markLessonComplete('t1-l02');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-01-10');
    expect(s.count).toBe(1);
    expect(s.longest).toBe(1);
  });

  it('increments when the next completion is exactly the next UTC day', () => {
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markLessonComplete('t1-l01');

    setNow(() => utcDay(2025, 1, 11));
    progressStore.markLessonComplete('t1-l02');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-01-11');
    expect(s.count).toBe(2);
    expect(s.longest).toBe(2);
  });

  it('resets to 1 when the next completion is more than one day later', () => {
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markLessonComplete('t1-l01');

    setNow(() => utcDay(2025, 1, 13));
    progressStore.markLessonComplete('t1-l02');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-01-13');
    expect(s.count).toBe(1);
    // longest must remain at the highest reached
    expect(s.longest).toBe(1);
  });

  it('preserves longest after a reset to 1', () => {
    // Build a 3-day streak.
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markLessonComplete('a');
    setNow(() => utcDay(2025, 1, 11));
    progressStore.markLessonComplete('b');
    setNow(() => utcDay(2025, 1, 12));
    progressStore.markLessonComplete('c');
    expect(progressStore.get().streak.count).toBe(3);
    expect(progressStore.get().streak.longest).toBe(3);

    // Skip a couple of days, then complete - resets count, preserves longest
    setNow(() => utcDay(2025, 1, 20));
    progressStore.markLessonComplete('d');
    const s = progressStore.get().streak;
    expect(s.count).toBe(1);
    expect(s.longest).toBe(3);
  });

  it('crosses month boundaries correctly (Jan 31 -> Feb 1)', () => {
    setNow(() => utcDay(2025, 1, 31));
    progressStore.markLessonComplete('a');
    setNow(() => utcDay(2025, 2, 1));
    progressStore.markLessonComplete('b');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-02-01');
    expect(s.count).toBe(2);
    expect(s.longest).toBe(2);
  });

  it('crosses year boundaries correctly (Dec 31 -> Jan 1)', () => {
    setNow(() => utcDay(2024, 12, 31));
    progressStore.markLessonComplete('a');
    setNow(() => utcDay(2025, 1, 1));
    progressStore.markLessonComplete('b');
    const s = progressStore.get().streak;
    expect(s.lastDay).toBe('2025-01-01');
    expect(s.count).toBe(2);
  });

  it('also bumps the streak via markChallengeComplete', () => {
    setNow(() => utcDay(2025, 1, 10));
    progressStore.markChallengeComplete('c1', 25, { attempts: 1, hintsUsed: 0 });
    expect(progressStore.get().streak.count).toBe(1);

    setNow(() => utcDay(2025, 1, 11));
    progressStore.markChallengeComplete('c2', 25, { attempts: 1, hintsUsed: 0 });
    expect(progressStore.get().streak.count).toBe(2);
  });

  it('survives a full 7-day run, hitting longest=7', () => {
    for (let day = 1; day <= 7; day++) {
      setNow(() => utcDay(2025, 1, day));
      progressStore.markLessonComplete(`day-${day}`);
    }
    const s = progressStore.get().streak;
    expect(s.count).toBe(7);
    expect(s.longest).toBe(7);
  });
});
