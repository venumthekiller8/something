import { describe, it, expect } from 'vitest';
import {
  getAllLessons,
  getLesson,
  getLessonsByTier,
  getBoss,
  getCapstone,
  TIERS,
} from '../content';
import { hasAllCheatSheets, getCheatSheet } from '@/data/cheatsheets';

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

describe('curriculum coverage (FEAT-002)', () => {
  it('every tier has at least 5 regular lessons', () => {
    for (const tier of TIERS) {
      const lessons = getLessonsByTier(tier.id);
      expect(
        lessons.length,
        `tier ${tier.id} (${tier.name}) needs at least 5 lessons`,
      ).toBeGreaterThanOrEqual(5);
    }
  });

  it('every tier has a boss puzzle', () => {
    for (const tier of TIERS) {
      const boss = getBoss(tier.id);
      expect(boss, `tier ${tier.id} needs a boss`).toBeDefined();
      expect(boss?.kind).toBe('boss');
    }
  });

  it('the capstone exists', () => {
    const cap = getCapstone();
    expect(cap, 'capstone is required').toBeDefined();
    expect(cap?.kind).toBe('capstone');
  });

  it('every lesson has at least 1 challenge with a non-empty answer_hash', () => {
    const all = getAllLessons();
    for (const lesson of all) {
      expect(
        lesson.challenges.length,
        `${lesson.id} (${lesson.title}) must have at least 1 challenge`,
      ).toBeGreaterThanOrEqual(1);
      for (const c of lesson.challenges) {
        expect(
          c.answer_hash.length,
          `${lesson.id}.${c.id} answer_hash must be non-empty`,
        ).toBeGreaterThan(0);
        expect(c.answer_hash).toMatch(/^[0-9a-f]{64}$/);
      }
    }
  });

  it('all four cheat sheets are bundled', () => {
    expect(hasAllCheatSheets()).toBe(true);
    for (const tier of TIERS) {
      const md = getCheatSheet(tier.id);
      expect(md, `tier ${tier.id} cheat sheet missing`).toBeDefined();
      expect(md && md.length).toBeGreaterThan(0);
    }
  });

  it('lesson order numbers are unique within each tier', () => {
    for (const tier of TIERS) {
      const lessons = getLessonsByTier(tier.id);
      const orders = lessons.map((l) => l.order);
      const unique = new Set(orders);
      expect(
        unique.size,
        `tier ${tier.id} has duplicate order numbers: ${orders.join(', ')}`,
      ).toBe(orders.length);
    }
  });

  it('multiple_choice challenges have at least 2 options', () => {
    for (const lesson of getAllLessons()) {
      for (const c of lesson.challenges) {
        if (c.type === 'multiple_choice') {
          expect(
            (c.options ?? []).length,
            `${lesson.id}.${c.id} multiple_choice needs >=2 options`,
          ).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });
});
