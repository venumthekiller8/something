import { levelForXp } from './xp';

export const STORAGE_KEY = 'recon-academy:progress:v1';
export const SCHEMA_VERSION = 1;

export interface ChallengeRecord {
  attempts: number;
  hintsUsed: number;
  completedAt: number;
}

export interface Settings {
  reduceMotion: boolean;
  scanlines: boolean;
  audio: boolean;
}

export interface Streak {
  /** ISO date string YYYY-MM-DD (UTC) of the most recent active day. */
  lastDay: string | null;
  count: number;
  longest: number;
}

export interface Progress {
  schemaVersion: number;
  completedLessons: string[];
  completedChallenges: Record<string, ChallengeRecord>;
  xp: number;
  level: number;
  achievements: string[];
  streak: Streak;
  settings: Settings;
}

export function defaultProgress(): Progress {
  return {
    schemaVersion: SCHEMA_VERSION,
    completedLessons: [],
    completedChallenges: {},
    xp: 0,
    level: 1,
    achievements: [],
    streak: { lastDay: null, count: 0, longest: 0 },
    settings: { reduceMotion: false, scanlines: false, audio: false },
  };
}

/** Controllable clock. Tests stub via setNow(); production uses Date.now. */
let nowFn: () => number = () => Date.now();
export function setNow(fn: () => number): void {
  nowFn = fn;
}
export function resetNow(): void {
  nowFn = () => Date.now();
}

function todayIso(): string {
  return new Date(nowFn()).toISOString().slice(0, 10);
}

function yesterdayIsoFor(day: string): string {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Hooks into the progress store so framework-level concerns (achievements,
 * toasts) can react to mutations without progress.ts importing them.
 *
 * - `evaluateAchievements`: given current progress, returns the full set of
 *   achievement ids that should currently be unlocked. The store appends
 *   any newly-unlocked ids to `progress.achievements` and fires
 *   `onAchievementUnlocked` for each.
 * - `onLevelUp`: invoked once per level crossed when XP advances.
 */
export interface ProgressIntegrations {
  evaluateAchievements?: (p: Progress) => string[];
  onAchievementUnlocked?: (id: string, p: Progress) => void;
  onLevelUp?: (newLevel: number, p: Progress) => void;
}

let integrations: ProgressIntegrations = {};
export function setIntegrations(int: ProgressIntegrations): void {
  integrations = { ...int };
}
export function clearIntegrations(): void {
  integrations = {};
}

/**
 * Best-effort schema migration. For v1 we accept v1 payloads as-is and
 * reset anything older or unrecognized. Future versions add cases here.
 */
function migrate(raw: unknown): Progress {
  const fallback = defaultProgress();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<Progress> & { schemaVersion?: number };
  if (obj.schemaVersion !== SCHEMA_VERSION) return fallback;
  return {
    schemaVersion: SCHEMA_VERSION,
    completedLessons: Array.isArray(obj.completedLessons) ? [...obj.completedLessons] : [],
    completedChallenges: { ...(obj.completedChallenges ?? {}) },
    xp: typeof obj.xp === 'number' && obj.xp >= 0 ? obj.xp : 0,
    level: typeof obj.level === 'number' && obj.level >= 1 ? obj.level : 1,
    achievements: Array.isArray(obj.achievements) ? [...obj.achievements] : [],
    streak: {
      lastDay: obj.streak?.lastDay ?? null,
      count: obj.streak?.count ?? 0,
      longest:
        typeof obj.streak?.longest === 'number'
          ? obj.streak.longest
          : (obj.streak?.count ?? 0),
    },
    settings: {
      reduceMotion: !!obj.settings?.reduceMotion,
      scanlines: !!obj.settings?.scanlines,
      audio: !!obj.settings?.audio,
    },
  };
}

/**
 * Validate an arbitrary value as a Progress record. Used by the import-
 * progress feature on ProfilePage. Returns the parsed Progress on success
 * or a string error message on failure.
 */
export function parseProgressJson(input: unknown): Progress | { error: string } {
  if (!input || typeof input !== 'object') {
    return { error: 'Not a progress object.' };
  }
  const obj = input as Partial<Progress> & { schemaVersion?: number };
  if (obj.schemaVersion !== SCHEMA_VERSION) {
    return { error: `Unsupported schemaVersion: ${String(obj.schemaVersion)}` };
  }
  if (!Array.isArray(obj.completedLessons)) {
    return { error: 'completedLessons must be an array' };
  }
  if (!obj.completedChallenges || typeof obj.completedChallenges !== 'object') {
    return { error: 'completedChallenges must be an object' };
  }
  if (typeof obj.xp !== 'number' || obj.xp < 0) {
    return { error: 'xp must be a non-negative number' };
  }
  return migrate(obj);
}

type Listener = (progress: Progress) => void;

class ProgressStore {
  private state: Progress = defaultProgress();
  private listeners = new Set<Listener>();
  private loaded = false;

  /** Read from localStorage. Idempotent - subsequent calls re-read. */
  load(): Progress {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
      if (raw) {
        this.state = migrate(JSON.parse(raw));
      } else {
        this.state = defaultProgress();
      }
    } catch {
      this.state = defaultProgress();
    }
    this.loaded = true;
    return this.state;
  }

  get(): Progress {
    if (!this.loaded) this.load();
    return this.state;
  }

  /** Replace the entire progress object. Used by tests, reset, and import. */
  save(next: Progress): void {
    this.state = { ...next, schemaVersion: SCHEMA_VERSION };
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // localStorage may be disabled (private mode, sandboxed iframe).
      // We silently continue with in-memory state.
    }
    this.emit();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const l of this.listeners) l(this.state);
  }

  /**
   * Mark a challenge as completed. Idempotent: completing again preserves
   * the original completedAt timestamp and only bumps attempts/hintsUsed.
   * Returns the awarded XP delta (0 if it was already complete).
   */
  markChallengeComplete(
    challengeId: string,
    awardedXp: number,
    meta: { attempts: number; hintsUsed: number },
  ): number {
    if (!this.loaded) this.load();
    const existing = this.state.completedChallenges[challengeId];
    const completedChallenges = {
      ...this.state.completedChallenges,
      [challengeId]: {
        attempts: meta.attempts,
        hintsUsed: meta.hintsUsed,
        completedAt: existing?.completedAt ?? nowFn(),
      },
    };
    const delta = existing ? 0 : Math.max(0, awardedXp | 0);
    const beforeLevel = this.state.level;
    const xp = this.state.xp + delta;
    const afterLevel = levelForXp(xp);
    this.save({
      ...this.state,
      completedChallenges,
      xp,
      level: afterLevel,
      streak: this.touchStreak(),
    });
    if (afterLevel > beforeLevel) this.fireLevelUps(beforeLevel, afterLevel);
    this.runAchievementHooks();
    return delta;
  }

  /** Mark a lesson as completed. Idempotent. */
  markLessonComplete(lessonId: string): boolean {
    if (!this.loaded) this.load();
    if (this.state.completedLessons.includes(lessonId)) return false;
    this.save({
      ...this.state,
      completedLessons: [...this.state.completedLessons, lessonId],
      streak: this.touchStreak(),
    });
    this.runAchievementHooks();
    return true;
  }

  /** Add raw XP. Cannot drive XP below zero. Fires level-up hooks. */
  addXp(amount: number): void {
    if (!this.loaded) this.load();
    const beforeLevel = this.state.level;
    const xp = Math.max(0, this.state.xp + (amount | 0));
    const afterLevel = levelForXp(xp);
    this.save({ ...this.state, xp, level: afterLevel });
    if (afterLevel > beforeLevel) this.fireLevelUps(beforeLevel, afterLevel);
  }

  /** Spend XP without going negative. Returns the actual spent amount. */
  spendXp(amount: number): number {
    if (!this.loaded) this.load();
    const want = Math.max(0, amount | 0);
    const have = this.state.xp;
    const spend = Math.min(want, have);
    if (spend === 0) return 0;
    const xp = have - spend;
    this.save({ ...this.state, xp, level: levelForXp(xp) });
    return spend;
  }

  unlockAchievement(id: string): boolean {
    if (!this.loaded) this.load();
    if (this.state.achievements.includes(id)) return false;
    this.save({
      ...this.state,
      achievements: [...this.state.achievements, id],
    });
    integrations.onAchievementUnlocked?.(id, this.state);
    return true;
  }

  updateSettings(patch: Partial<Settings>): void {
    if (!this.loaded) this.load();
    this.save({
      ...this.state,
      settings: { ...this.state.settings, ...patch },
    });
  }

  /**
   * Replace the entire progress object (used by the Import button on
   * ProfilePage). Skips integration hooks - the imported state is
   * authoritative as-is.
   */
  importProgress(next: Progress): void {
    this.save(next);
  }

  resetAll(): void {
    this.save(defaultProgress());
  }

  /**
   * Touch the streak counter for "today". Pure transformation: returns the
   * new streak record without persisting. The caller composes it into
   * the next save.
   */
  private touchStreak(): Streak {
    const today = todayIso();
    const cur = this.state.streak;
    if (cur.lastDay === today) return cur;
    let count: number;
    if (cur.lastDay && yesterdayIsoFor(today) === cur.lastDay) {
      count = cur.count + 1;
    } else {
      count = 1;
    }
    const longest = Math.max(cur.longest ?? cur.count ?? 0, count);
    return { lastDay: today, count, longest };
  }

  private fireLevelUps(before: number, after: number): void {
    if (!integrations.onLevelUp) return;
    for (let l = before + 1; l <= after; l++) {
      integrations.onLevelUp(l, this.state);
    }
  }

  /**
   * Re-evaluate every achievement predicate via the integration hook.
   * Newly-unlocked ids are appended to `progress.achievements` (in order)
   * and `onAchievementUnlocked` is fired once per id.
   */
  private runAchievementHooks(): void {
    const evalFn = integrations.evaluateAchievements;
    if (!evalFn) return;
    const desired = evalFn(this.state);
    const current = new Set(this.state.achievements);
    const newly = desired.filter((id) => !current.has(id));
    if (newly.length === 0) return;
    this.save({
      ...this.state,
      achievements: [...this.state.achievements, ...newly],
    });
    for (const id of newly) {
      integrations.onAchievementUnlocked?.(id, this.state);
    }
  }
}

export const progressStore = new ProgressStore();
