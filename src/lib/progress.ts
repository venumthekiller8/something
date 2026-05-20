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
  /** ISO date string YYYY-MM-DD of the most recent active day. */
  lastDay: string | null;
  count: number;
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
    streak: { lastDay: null, count: 0 },
    settings: { reduceMotion: false, scanlines: false, audio: false },
  };
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayIsoFor(day: string): string {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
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
  // Defensive: backfill any missing fields from a fresh default so we never
  // crash on a partial payload (e.g., an older build that lacked `audio`).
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
    },
    settings: {
      reduceMotion: !!obj.settings?.reduceMotion,
      scanlines: !!obj.settings?.scanlines,
      audio: !!obj.settings?.audio,
    },
  };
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

  /** Replace the entire progress object. Used by tests and reset(). */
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
        completedAt: existing?.completedAt ?? Date.now(),
      },
    };
    const delta = existing ? 0 : Math.max(0, awardedXp | 0);
    const xp = this.state.xp + delta;
    this.save({
      ...this.state,
      completedChallenges,
      xp,
      level: levelForXp(xp),
      streak: this.touchStreak(),
    });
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
    return true;
  }

  /** Add raw XP. Cannot drive XP below zero. */
  addXp(amount: number): void {
    if (!this.loaded) this.load();
    const xp = Math.max(0, this.state.xp + (amount | 0));
    this.save({ ...this.state, xp, level: levelForXp(xp) });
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
    return true;
  }

  updateSettings(patch: Partial<Settings>): void {
    if (!this.loaded) this.load();
    this.save({
      ...this.state,
      settings: { ...this.state.settings, ...patch },
    });
  }

  resetAll(): void {
    this.save(defaultProgress());
  }

  private touchStreak(): Streak {
    const today = todayIso();
    const cur = this.state.streak;
    if (cur.lastDay === today) return cur;
    if (cur.lastDay && yesterdayIsoFor(today) === cur.lastDay) {
      return { lastDay: today, count: cur.count + 1 };
    }
    return { lastDay: today, count: 1 };
  }
}

export const progressStore = new ProgressStore();
