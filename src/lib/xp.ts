/**
 * XP / level curve. Pure math, no side effects.
 *
 * Curve: level = floor(sqrt(xp / 50)) + 1.
 *   level 1 starts at 0 xp
 *   level 2 starts at 50 xp
 *   level 3 starts at 200 xp
 *   level 4 starts at 450 xp
 *   level N starts at (N-1)^2 * 50 xp
 *
 * That gives a gentle early curve so a learner sees their first level-up
 * after the very first lesson, then a steady ramp afterward.
 */

export function levelForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp < 0) return 1;
  return Math.floor(Math.sqrt(xp / 50)) + 1;
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.pow(level - 1, 2) * 50;
}

export function xpForNextLevel(xp: number): number {
  return xpForLevel(levelForXp(xp) + 1);
}

/**
 * Returns a 0..1 fraction of progress through the current level.
 * At an exact level boundary returns 0 (start of the new level).
 */
export function progressInLevel(xp: number): number {
  const lvl = levelForXp(xp);
  const floor = xpForLevel(lvl);
  const ceil = xpForLevel(lvl + 1);
  if (ceil === floor) return 0;
  const ratio = (xp - floor) / (ceil - floor);
  if (ratio < 0) return 0;
  if (ratio > 1) return 1;
  return ratio;
}
