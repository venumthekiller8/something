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
 *
 * Logs a `console.warn` on schemaVersion mismatch so a future v2 release
 * regression doesn't silently wipe a learner's data without an audible
 * signal in dev tools and bug reports.
 */
function migrate(raw: unknown): Progress {
  const fallback = defaultProgress();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<Progress> & { schemaVersion?: number };
  if (obj.schemaVersion !== SCHEMA_VERSION) {
    console.warn(
      `[recon-academy] progress migrate: dropping payload with schemaVersion=${String(
        obj.schemaVersion,
      )} (expected ${SCHEMA_VERSION}). Resetting to defaults.`,
    );
    return fallback;
  }
  const xp = typeof obj.xp === 'number' && obj.xp >= 0 ? obj.xp : 0;
  return {
    schemaVersion: SCHEMA_VERSION,
    completedLessons: Array.isArray(obj.completedLessons) ? [...obj.completedLessons] : [],
    completedChallenges: { ...(obj.completedChallenges ?? {}) },
    xp,
    // `level` is derived state - always recompute from `xp` rather than
    // trust the stored value. A forged or corrupt import that pairs
    // `xp: 0` with `level: 99` would otherwise sail through the schema
    // gates (every other field that drives a predicate is now
    // validated) and feed unreal numbers into level-gated code paths.
    level: levelForXp(xp),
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
 *
 * In addition to the schemaVersion + top-level shape gates, this also
 * spot-checks the per-record fields that drive the timestamp-sensitive
 * achievement predicates (`speedrunner`, `no-wrong-answers`). Rejecting
 * malformed records here keeps a forged or corrupt import from feeding
 * unreal numbers into achievement evaluation.
 *
 * `level` is intentionally NOT validated against the import: it's
 * derived state and `migrate()` recomputes it from `xp` via
 * `levelForXp(xp)`. Any value the import claims for `level` is
 * silently overwritten - the only source of truth for the level is
 * the XP curve.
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
  if (obj.completedLessons.some((id) => typeof id !== 'string')) {
    return { error: 'completedLessons must be an array of strings' };
  }
  if (!obj.completedChallenges || typeof obj.completedChallenges !== 'object') {
    return { error: 'completedChallenges must be an object' };
  }
  for (const [cid, rec] of Object.entries(obj.completedChallenges)) {
    if (!rec || typeof rec !== 'object') {
      return { error: `completedChallenges["${cid}"] must be an object` };
    }
    const r = rec as Partial<ChallengeRecord>;
    if (
      typeof r.attempts !== 'number' ||
      !Number.isInteger(r.attempts) ||
      r.attempts < 1
    ) {
      return {
        error: `completedChallenges["${cid}"].attempts must be an integer >= 1`,
      };
    }
    if (
      typeof r.hintsUsed !== 'number' ||
      !Number.isInteger(r.hintsUsed) ||
      r.hintsUsed < 0
    ) {
      return {
        error: `completedChallenges["${cid}"].hintsUsed must be an integer >= 0`,
      };
    }
    if (typeof r.completedAt !== 'number' || !Number.isFinite(r.completedAt)) {
      return {
        error: `completedChallenges["${cid}"].completedAt must be a finite number (ms epoch)`,
      };
    }
  }
  if (typeof obj.xp !== 'number' || obj.xp < 0) {
    return { error: 'xp must be a non-negative number' };
  }
  if (obj.achievements !== undefined && !Array.isArray(obj.achievements)) {
    return { error: 'achievements must be an array' };
  }
  if (
    obj.achievements &&
    obj.achievements.some((id) => typeof id !== 'string')
  ) {
    return { error: 'achievements must be an array of strings' };
  }
  if (obj.streak !== undefined) {
    if (!obj.streak || typeof obj.streak !== 'object') {
      return { error: 'streak must be an object' };
    }
    const s = obj.streak as Partial<Streak>;
    if (
      s.lastDay !== null &&
      s.lastDay !== undefined &&
      typeof s.lastDay !== 'string'
    ) {
      return { error: 'streak.lastDay must be a string or null' };
    }
    if (
      s.count !== undefined &&
      (typeof s.count !== 'number' || !Number.isInteger(s.count) || s.count < 0)
    ) {
      return { error: 'streak.count must be a non-negative integer' };
    }
    if (
      s.longest !== undefined &&
      (typeof s.longest !== 'number' ||
        !Number.isInteger(s.longest) ||
        s.longest < 0)
    ) {
      return { error: 'streak.longest must be a non-negative integer' };
    }
  }
  if (obj.settings !== undefined) {
    if (!obj.settings || typeof obj.settings !== 'object') {
      return { error: 'settings must be an object' };
    }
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
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch (err) {
          console.warn(
            `[recon-academy] progress load: failed to parse stored JSON, resetting to defaults.`,
            err,
          );
          this.state = defaultProgress();
          this.loaded = true;
          return this.state;
        }
        this.state = migrate(parsed);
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
   *
   * Achievement evaluation is folded into the same save so a single
   * mutation produces exactly one localStorage write and one subscriber
   * emit, even when it unlocks new achievements.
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
    const nextDraft: Progress = {
      ...this.state,
      completedChallenges,
      xp,
      level: afterLevel,
      streak: this.touchStreak(),
    };
    const newAchievements = this.computeNewAchievementsAgainst(nextDraft);
    const next: Progress = newAchievements.length
      ? { ...nextDraft, achievements: [...nextDraft.achievements, ...newAchievements] }
      : nextDraft;
    this.save(next);
    if (afterLevel > beforeLevel) this.fireLevelUps(beforeLevel, afterLevel);
    this.fireAchievementUnlocks(newAchievements);
    return delta;
  }

  /**
   * Mark a lesson as completed and award its bulk XP atomically.
   * Idempotent: re-marking a completed lesson is a no-op (does NOT
   * re-award XP). Returns the actual XP delta awarded (0 on idempotent
   * re-mark, `xp` on first completion).
   */
  markLessonComplete(lessonId: string, xp = 0): number {
    if (!this.loaded) this.load();
    if (this.state.completedLessons.includes(lessonId)) return 0;
    const delta = Math.max(0, xp | 0);
    const beforeLevel = this.state.level;
    const nextXp = this.state.xp + delta;
    const afterLevel = levelForXp(nextXp);
    const nextDraft: Progress = {
      ...this.state,
      completedLessons: [...this.state.completedLessons, lessonId],
      xp: nextXp,
      level: afterLevel,
      streak: this.touchStreak(),
    };
    const newAchievements = this.computeNewAchievementsAgainst(nextDraft);
    const next: Progress = newAchievements.length
      ? { ...nextDraft, achievements: [...nextDraft.achievements, ...newAchievements] }
      : nextDraft;
    this.save(next);
    if (afterLevel > beforeLevel) this.fireLevelUps(beforeLevel, afterLevel);
    this.fireAchievementUnlocks(newAchievements);
    return delta;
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

  /**
   * Manually unlock an achievement by id. Routes through the same
   * single-save pipeline as `markChallengeComplete` /
   * `markLessonComplete` / `importProgress`: the post-mutation state
   * is fed to `computeNewAchievementsAgainst` so a manual unlock
   * that incidentally satisfies a downstream predicate (e.g., a
   * meta-achievement "unlocked all single-lesson badges") fires
   * that predicate in the same save, instead of waiting for the
   * next mutation to pick it up. Returns true on a fresh unlock,
   * false if the id was already in `progress.achievements`.
   */
  unlockAchievement(id: string): boolean {
    if (!this.loaded) this.load();
    if (this.state.achievements.includes(id)) return false;
    const nextDraft: Progress = {
      ...this.state,
      achievements: [...this.state.achievements, id],
    };
    const cascadeIds = this.computeNewAchievementsAgainst(nextDraft);
    const next: Progress = cascadeIds.length
      ? { ...nextDraft, achievements: [...nextDraft.achievements, ...cascadeIds] }
      : nextDraft;
    this.save(next);
    this.fireAchievementUnlocks([id, ...cascadeIds]);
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
   * ProfilePage). Re-runs achievement evaluation against the imported
   * state so a user importing older state into a build with a newer
   * achievement catalog sees any newly-eligible badges immediately,
   * rather than waiting for their next mutation. Predicates are pure,
   * so re-evaluation is safe and idempotent.
   */
  importProgress(next: Progress): void {
    const newAchievements = this.computeNewAchievementsAgainst(next);
    const merged: Progress = newAchievements.length
      ? { ...next, achievements: [...next.achievements, ...newAchievements] }
      : next;
    this.save(merged);
    this.fireAchievementUnlocks(newAchievements);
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
   * Compute the achievement ids that should be appended to the given
   * progress state, given the integration's evaluate hook. Pure:
   * returns the delta only, does not save or emit. Used by the
   * mutation methods to fold achievement evaluation into a single save
   * and by `importProgress` to refresh a freshly-imported snapshot
   * against the current achievement catalog.
   */
  private computeNewAchievementsAgainst(candidate: Progress): string[] {
    const evalFn = integrations.evaluateAchievements;
    if (!evalFn) return [];
    const desired = evalFn(candidate);
    const current = new Set(candidate.achievements);
    return desired.filter((id) => !current.has(id));
  }

  /**
   * Fire the `onAchievementUnlocked` integration hook once per newly-
   * unlocked id. Caller is responsible for having already persisted the
   * new ids into `progress.achievements`.
   */
  private fireAchievementUnlocks(ids: string[]): void {
    if (ids.length === 0) return;
    const cb = integrations.onAchievementUnlocked;
    if (!cb) return;
    for (const id of ids) cb(id, this.state);
  }
}

export const progressStore = new ProgressStore();
