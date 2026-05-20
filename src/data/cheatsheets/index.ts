import type { TierId } from '@/lib/content';

/**
 * Per-tier cheat sheet markdown bundled at build time. Each entry is the
 * raw .md content keyed by tier id. Imported via Vite's `?raw` query so
 * the cheat sheets are static strings in the JS bundle - no extra fetch
 * at runtime, fully offline-capable.
 */
const cheatSheetModules = import.meta.glob('./*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const sheetByTier: Record<TierId, string | undefined> = {
  1: undefined,
  2: undefined,
  3: undefined,
  4: undefined,
};

for (const [path, raw] of Object.entries(cheatSheetModules)) {
  const m = path.match(/tier(\d)\.md$/);
  if (!m) continue;
  const tier = Number(m[1]) as TierId;
  if (tier >= 1 && tier <= 4) sheetByTier[tier] = raw;
}

/** Returns the tier's cheat sheet markdown, or undefined if missing. */
export function getCheatSheet(tier: TierId): string | undefined {
  return sheetByTier[tier];
}

/** Returns true iff every tier has a cheat sheet bundled. */
export function hasAllCheatSheets(): boolean {
  return ([1, 2, 3, 4] as TierId[]).every((t) => !!sheetByTier[t]);
}
