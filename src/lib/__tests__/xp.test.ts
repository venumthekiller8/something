import { describe, it, expect } from 'vitest';
import { levelForXp, xpForLevel, xpForNextLevel, progressInLevel } from '../xp';

describe('xp curve', () => {
  it('starts at level 1 with 0 xp', () => {
    expect(levelForXp(0)).toBe(1);
  });

  it('hits level 2 at exactly 50 xp', () => {
    expect(levelForXp(49)).toBe(1);
    expect(levelForXp(50)).toBe(2);
  });

  it('hits level 3 at exactly 200 xp', () => {
    expect(levelForXp(199)).toBe(2);
    expect(levelForXp(200)).toBe(3);
  });

  it('xpForLevel inverts levelForXp at boundaries', () => {
    for (let lvl = 1; lvl <= 10; lvl++) {
      const floor = xpForLevel(lvl);
      expect(levelForXp(floor)).toBe(lvl);
      if (lvl > 1) expect(levelForXp(floor - 1)).toBe(lvl - 1);
    }
  });

  it('xpForNextLevel always exceeds current xp', () => {
    for (const xp of [0, 1, 49, 50, 199, 200, 1000]) {
      expect(xpForNextLevel(xp)).toBeGreaterThan(xp);
    }
  });

  it('progressInLevel is 0 at the boundary and grows toward 1', () => {
    expect(progressInLevel(0)).toBe(0);
    expect(progressInLevel(50)).toBe(0);
    expect(progressInLevel(125)).toBeGreaterThan(0);
    expect(progressInLevel(125)).toBeLessThan(1);
  });

  it('clamps non-finite or negative inputs', () => {
    expect(levelForXp(-1)).toBe(1);
    expect(levelForXp(NaN)).toBe(1);
  });
});
