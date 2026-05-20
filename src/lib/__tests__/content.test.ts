import { describe, it, expect } from 'vitest';
import {
  getAllLessons,
  getLesson,
  getLessonsByTier,
  getBoss,
  TIERS,
} from '../content';

describe('content registry', () => {
  it('loads at least one lesson per tier and one boss', () => {
    const all = getAllLessons();
    expect(all.length).toBeGreaterThanOrEqual(5);
    for (const tier of TIERS) {
      expect(getLessonsByTier(tier.id).length).toBeGreaterThanOrEqual(1);
    }
    expect(getBoss(1)).toBeDefined();
    expect(getBoss(1)?.kind).toBe('boss');
  });

  it('every lesson has a unique id', () => {
    const all = getAllLessons();
    const ids = new Set(all.map((l) => l.id));
    expect(ids.size).toBe(all.length);
  });

  it('every prerequisite resolves to a known lesson id', () => {
    const all = getAllLessons();
    const ids = new Set(all.map((l) => l.id));
    for (const lesson of all) {
      for (const prereq of lesson.prerequisites) {
        expect(ids.has(prereq)).toBe(true);
      }
    }
  });

  it('each challenge has a 64-char hex SHA-256 hash', () => {
    const all = getAllLessons();
    for (const lesson of all) {
      for (const c of lesson.challenges) {
        expect(c.answer_hash).toMatch(/^[0-9a-f]{64}$/);
      }
    }
  });

  it('getLesson returns by id', () => {
    expect(getLesson('t1-l01')?.title).toMatch(/recon/i);
    expect(getLesson('does-not-exist')).toBeUndefined();
  });

  it('lessons are sorted by tier then by kind (regular before boss) then by order', () => {
    const tier1 = getAllLessons().filter((l) => l.tier === 1);
    const kinds = tier1.map((l) => l.kind);
    expect(kinds.indexOf('lesson')).toBeLessThan(kinds.indexOf('boss'));
  });
});
