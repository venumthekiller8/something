import matter from 'gray-matter';
import type { Challenge, ChallengeType, NormalizeOptions } from './validate';

export type TierId = 1 | 2 | 3 | 4;
export type LessonKind = 'lesson' | 'boss' | 'capstone';

export interface TierMeta {
  id: TierId;
  slug: string;
  name: string;
  tagline: string;
  /** CSS color used by the tier-themed accent. Mirrors styles/index.css. */
  accent: string;
}

export const TIERS: readonly TierMeta[] = [
  {
    id: 1,
    slug: 'initiate',
    name: 'Initiate',
    tagline: 'First contact: DNS, WHOIS, HTTP.',
    accent: '#22d3ee',
  },
  {
    id: 2,
    slug: 'apprentice',
    name: 'Apprentice',
    tagline: 'Records, certificates, and surface mapping.',
    accent: '#34d399',
  },
  {
    id: 3,
    slug: 'operator',
    name: 'Operator',
    tagline: 'Banners, browsers, and history.',
    accent: '#fbbf24',
  },
  {
    id: 4,
    slug: 'architect',
    name: 'Architect',
    tagline: 'Pipelines, methodology, and ethics.',
    accent: '#a78bfa',
  },
] as const;

export interface Lesson {
  id: string;
  tier: TierId;
  order: number;
  title: string;
  /** 1..5. 5 is reserved for boss/capstone. */
  difficulty: number;
  /** XP awarded on lesson completion (challenges award their own XP separately). */
  xp: number;
  prerequisites: string[];
  body: string;
  challenges: Challenge[];
  kind: LessonKind;
}

const VALID_TIERS = new Set<TierId>([1, 2, 3, 4]);
const VALID_CHALLENGE_TYPES = new Set<ChallengeType>([
  'multiple_choice',
  'short_answer',
  'token_extraction',
  'command_completion',
]);

function asTier(value: unknown, ctx: string): TierId {
  if (typeof value !== 'number' || !VALID_TIERS.has(value as TierId)) {
    throw new Error(`${ctx}: tier must be 1, 2, 3, or 4 (got ${String(value)})`);
  }
  return value as TierId;
}

function asString(value: unknown, ctx: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${ctx}: expected non-empty string`);
  }
  return value;
}

function asNumber(value: unknown, ctx: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${ctx}: expected number`);
  }
  return value;
}

function parseChallenges(raw: unknown, lessonId: string): Challenge[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((c, idx) => parseChallenge(c, `${lessonId}.challenges[${idx}]`));
}

/**
 * @internal Exported for tests so the CLI/runtime normalization plumbing
 * can be round-tripped end-to-end. Production code should not call this -
 * it goes through `parseLesson` via the eager `?raw` glob below.
 */
export function _parseChallengeForTest(raw: unknown, ctx = 'test'): Challenge {
  return parseChallenge(raw, ctx);
}

function parseChallenge(raw: unknown, ctx: string): Challenge {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`${ctx}: challenge must be an object`);
  }
  const c = raw as Record<string, unknown>;
  const id = asString(c.id, `${ctx}.id`);
  const type = asString(c.type, `${ctx}.type`) as ChallengeType;
  if (!VALID_CHALLENGE_TYPES.has(type)) {
    throw new Error(`${ctx}.type: unknown challenge type "${String(type)}"`);
  }
  const prompt = asString(c.prompt, `${ctx}.prompt`);
  const answer_hash = asString(c.answer_hash, `${ctx}.answer_hash`);
  if (!/^[0-9a-f]{64}$/i.test(answer_hash)) {
    throw new Error(`${ctx}.answer_hash: must be a 64-char hex SHA-256`);
  }
  const out: Challenge = { id, type, prompt, answer_hash };
  if (Array.isArray(c.options)) out.options = c.options.map((o) => String(o));
  if (Array.isArray(c.accept_alts)) {
    out.accept_alts = c.accept_alts.map((h) => String(h).toLowerCase());
    for (const h of out.accept_alts) {
      if (!/^[0-9a-f]{64}$/.test(h)) {
        throw new Error(`${ctx}.accept_alts: each entry must be hex SHA-256`);
      }
    }
  }
  if (Array.isArray(c.hints)) out.hints = c.hints.map((h) => String(h));
  if (typeof c.scaffold === 'string') out.scaffold = c.scaffold;
  if (c.normalize !== undefined) {
    out.normalize = parseNormalizeOptions(c.normalize, `${ctx}.normalize`);
  }
  if (type === 'multiple_choice' && (!out.options || out.options.length < 2)) {
    throw new Error(`${ctx}: multiple_choice challenges need >= 2 options`);
  }
  return out;
}

const NORMALIZE_KEYS = new Set([
  'caseSensitive',
  'collapseWhitespace',
  'stripPunctuation',
]);

function parseNormalizeOptions(raw: unknown, ctx: string): NormalizeOptions {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`${ctx}: must be an object of normalize flags`);
  }
  const obj = raw as Record<string, unknown>;
  const out: NormalizeOptions = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!NORMALIZE_KEYS.has(k)) {
      throw new Error(
        `${ctx}.${k}: unknown flag (allowed: caseSensitive, collapseWhitespace, stripPunctuation)`,
      );
    }
    if (typeof v !== 'boolean') {
      throw new Error(`${ctx}.${k}: must be a boolean`);
    }
    (out as Record<string, boolean>)[k] = v;
  }
  return out;
}

function parseLesson(raw: string, sourcePath: string): Lesson {
  const parsed = matter(raw);
  const fm = parsed.data as Record<string, unknown>;
  const ctx = sourcePath;
  const id = asString(fm.id, `${ctx}.id`);
  const tier = asTier(fm.tier, `${ctx}.tier`);
  const order = asNumber(fm.order, `${ctx}.order`);
  const title = asString(fm.title, `${ctx}.title`);
  const difficulty = asNumber(fm.difficulty ?? 1, `${ctx}.difficulty`);
  const xp = asNumber(fm.xp ?? 0, `${ctx}.xp`);
  const prerequisites = Array.isArray(fm.prerequisites)
    ? fm.prerequisites.map((p) => String(p))
    : [];
  const challenges = parseChallenges(fm.challenges, id);

  let kind: LessonKind = 'lesson';
  const declared = typeof fm.kind === 'string' ? fm.kind : (typeof fm.type === 'string' ? fm.type : null);
  if (declared === 'boss') kind = 'boss';
  else if (declared === 'capstone') kind = 'capstone';

  return {
    id,
    tier,
    order,
    title,
    difficulty,
    xp,
    prerequisites,
    body: parsed.content.trim(),
    challenges,
    kind,
  };
}

// Eager glob: every .md under src/content/lessons/ and src/content/bosses/ and
// src/content/capstone/ is bundled at build time as a raw string. This means
// "content" is just code from Vite's perspective.
const lessonModules = import.meta.glob('../content/lessons/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const bossModules = import.meta.glob('../content/bosses/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const capstoneModules = import.meta.glob('../content/capstone/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

function loadAll(): Lesson[] {
  const lessons: Lesson[] = [];
  for (const [path, raw] of Object.entries(lessonModules)) {
    lessons.push(parseLesson(raw, path));
  }
  for (const [path, raw] of Object.entries(bossModules)) {
    const l = parseLesson(raw, path);
    lessons.push({ ...l, kind: 'boss' });
  }
  for (const [path, raw] of Object.entries(capstoneModules)) {
    const l = parseLesson(raw, path);
    lessons.push({ ...l, kind: 'capstone' });
  }

  // Dup id check.
  const seen = new Map<string, string>();
  for (const l of lessons) {
    if (seen.has(l.id)) {
      throw new Error(
        `Duplicate lesson id "${l.id}" found in content registry.`,
      );
    }
    seen.set(l.id, l.id);
  }
  // Prereq existence check.
  const ids = new Set(lessons.map((l) => l.id));
  for (const l of lessons) {
    for (const p of l.prerequisites) {
      if (!ids.has(p)) {
        throw new Error(
          `Lesson "${l.id}" lists unknown prerequisite "${p}".`,
        );
      }
    }
  }
  // Sort by tier, then order, then bosses last within a tier.
  lessons.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    const kindRank = (k: LessonKind) =>
      k === 'lesson' ? 0 : k === 'boss' ? 1 : 2;
    if (a.kind !== b.kind) return kindRank(a.kind) - kindRank(b.kind);
    return a.order - b.order;
  });
  return lessons;
}

let _registry: Lesson[] | null = null;

function registry(): Lesson[] {
  if (_registry === null) _registry = loadAll();
  return _registry;
}

export function getAllLessons(): Lesson[] {
  return registry().slice();
}

export function getLesson(id: string): Lesson | undefined {
  return registry().find((l) => l.id === id);
}

export function getLessonsByTier(tier: TierId): Lesson[] {
  return registry().filter((l) => l.tier === tier && l.kind === 'lesson');
}

export function getBoss(tier: TierId): Lesson | undefined {
  return registry().find((l) => l.tier === tier && l.kind === 'boss');
}

export function getCapstone(): Lesson | undefined {
  return registry().find((l) => l.kind === 'capstone');
}

export function getTier(id: TierId): TierMeta | undefined {
  return TIERS.find((t) => t.id === id);
}
