import { describe, it, expect } from 'vitest';
import {
  isLessonUnlocked,
  isBossUnlocked,
  isTierUnlocked,
  isCheatSheetUnlocked,
  isCapstoneUnlocked,
  bossIdForTier,
  lockReason,
} from '../unlocks';
import { defaultProgress, type Progress } from '../progress';
import type { Lesson } from '../content';

function lesson(partial: Partial<Lesson> & Pick<Lesson, 'id' | 'tier'>): Lesson {
  return {
    order: 1,
    title: partial.id,
    difficulty: 1,
    xp: 10,
    prerequisites: [],
    body: '',
    challenges: [],
    kind: 'lesson',
    ...partial,
  } as Lesson;
}

function withCompleted(...ids: string[]): Progress {
  return { ...defaultProgress(), completedLessons: [...ids] };
}

const curriculum: Lesson[] = [
  // Tier 1
  lesson({ id: 't1-l01', tier: 1, order: 1 }),
  lesson({ id: 't1-l02', tier: 1, order: 2, prerequisites: ['t1-l01'] }),
  lesson({ id: 't1-boss', tier: 1, order: 99, kind: 'boss' }),
  // Tier 2
  lesson({ id: 't2-l01', tier: 2, order: 1 }),
  lesson({ id: 't2-l02', tier: 2, order: 2, prerequisites: ['t2-l01'] }),
  lesson({ id: 't2-boss', tier: 2, order: 99, kind: 'boss' }),
  // Tier 3
  lesson({ id: 't3-l01', tier: 3, order: 1 }),
  lesson({ id: 't3-boss', tier: 3, order: 99, kind: 'boss' }),
  // Tier 4
  lesson({ id: 't4-l01', tier: 4, order: 1 }),
  lesson({ id: 't4-boss', tier: 4, order: 99, kind: 'boss' }),
  // Capstone
  lesson({ id: 'capstone', tier: 4, order: 100, kind: 'capstone' }),
];

describe('isLessonUnlocked', () => {
  it('first lesson of tier 1 is always unlocked', () => {
    expect(isLessonUnlocked('t1-l01', curriculum, defaultProgress())).toBe(true);
  });

  it('subsequent lessons require their prerequisite to be completed', () => {
    expect(isLessonUnlocked('t1-l02', curriculum, defaultProgress())).toBe(false);
    expect(isLessonUnlocked('t1-l02', curriculum, withCompleted('t1-l01'))).toBe(true);
  });

  it('tier 2 entry lesson is locked until tier 1 boss is solved', () => {
    expect(isLessonUnlocked('t2-l01', curriculum, withCompleted('t1-l01', 't1-l02'))).toBe(false);
    expect(isLessonUnlocked('t2-l01', curriculum, withCompleted('t1-boss'))).toBe(true);
  });

  it('cross-tier gate does not affect lessons that already have explicit prereqs', () => {
    // t2-l02 has prereq t2-l01. Once that is satisfied (and tier 1 boss is
    // solved so t2-l01 was even reachable), t2-l02 should unlock.
    const p = withCompleted('t1-boss', 't2-l01');
    expect(isLessonUnlocked('t2-l02', curriculum, p)).toBe(true);
  });

  it('returns false for unknown lesson ids', () => {
    expect(isLessonUnlocked('does-not-exist', curriculum, defaultProgress())).toBe(false);
  });
});

describe('isBossUnlocked', () => {
  it('locked while any regular lesson in the tier is incomplete', () => {
    expect(isBossUnlocked(1, curriculum, defaultProgress())).toBe(false);
    expect(isBossUnlocked(1, curriculum, withCompleted('t1-l01'))).toBe(false);
  });

  it('unlocks once every regular lesson in the tier is complete', () => {
    expect(isBossUnlocked(1, curriculum, withCompleted('t1-l01', 't1-l02'))).toBe(true);
  });
});

describe('isTierUnlocked', () => {
  it('tier 1 is always unlocked', () => {
    expect(isTierUnlocked(1, curriculum, defaultProgress())).toBe(true);
  });

  it('tier N>1 requires the previous tier boss', () => {
    expect(isTierUnlocked(2, curriculum, defaultProgress())).toBe(false);
    expect(isTierUnlocked(2, curriculum, withCompleted('t1-boss'))).toBe(true);
    expect(isTierUnlocked(3, curriculum, withCompleted('t1-boss'))).toBe(false);
    expect(isTierUnlocked(3, curriculum, withCompleted('t1-boss', 't2-boss'))).toBe(true);
  });
});

describe('isCheatSheetUnlocked', () => {
  it('unlocks per tier when that tier boss is done', () => {
    expect(isCheatSheetUnlocked(2, defaultProgress())).toBe(false);
    expect(isCheatSheetUnlocked(2, withCompleted('t2-boss'))).toBe(true);
  });
});

describe('isCapstoneUnlocked', () => {
  it('requires all four bosses', () => {
    expect(isCapstoneUnlocked(defaultProgress())).toBe(false);
    expect(
      isCapstoneUnlocked(withCompleted('t1-boss', 't2-boss', 't3-boss')),
    ).toBe(false);
    expect(
      isCapstoneUnlocked(
        withCompleted('t1-boss', 't2-boss', 't3-boss', 't4-boss'),
      ),
    ).toBe(true);
  });
});

describe('lockReason', () => {
  it('returns null when unlocked', () => {
    const lessonObj = curriculum.find((l) => l.id === 't1-l01')!;
    expect(lockReason(lessonObj, curriculum, defaultProgress())).toBeNull();
  });

  it('explains missing prerequisite by title', () => {
    const lessonObj = curriculum.find((l) => l.id === 't1-l02')!;
    const reason = lockReason(lessonObj, curriculum, defaultProgress());
    expect(reason).toContain('Requires');
  });

  it('explains cross-tier gate', () => {
    const lessonObj = curriculum.find((l) => l.id === 't2-l01')!;
    const reason = lockReason(lessonObj, curriculum, defaultProgress());
    expect(reason).toContain('Tier 1 boss');
  });
});

describe('bossIdForTier', () => {
  it('builds the canonical boss id', () => {
    expect(bossIdForTier(1)).toBe('t1-boss');
    expect(bossIdForTier(4)).toBe('t4-boss');
  });
});
