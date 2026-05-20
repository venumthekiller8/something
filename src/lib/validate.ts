import { sha256Hex } from './hash';

export type ChallengeType =
  | 'multiple_choice'
  | 'short_answer'
  | 'token_extraction'
  | 'command_completion';

export interface NormalizeOptions {
  /** Default false. When true, casing is preserved. */
  caseSensitive?: boolean;
  /** Default true. Collapse runs of whitespace into a single space. */
  collapseWhitespace?: boolean;
  /** Default false. Remove ASCII punctuation before hashing. */
  stripPunctuation?: boolean;
}

export interface Challenge {
  id: string;
  type: ChallengeType;
  prompt: string;
  /** Only used by multiple_choice. */
  options?: string[];
  /** Hex SHA-256 of the canonical accepted answer. */
  answer_hash: string;
  /** Optional alternate accepted hashes (synonyms / variants). */
  accept_alts?: string[];
  /** Progressive hints, revealed on demand. */
  hints?: string[];
  /** For command_completion: the partial command shown to the learner. */
  scaffold?: string;
  /**
   * Optional per-challenge normalization overrides. Authors who minted
   * the answer hash with `scripts/hash-answer.mjs --case-sensitive` (or
   * any other non-default flag) MUST declare the matching options here
   * so the runtime hashes the learner's input under the same rules.
   */
  normalize?: NormalizeOptions;
}

const PUNCT_RE = /[.,;:!?'"`()\[\]{}<>]/g;

/**
 * Canonical answer normalization. Stable, deterministic, and identical to
 * what scripts/hash-answer.mjs applies. If you change this you MUST also
 * change the CLI helper in lockstep, or every previously authored hash
 * will silently stop matching.
 */
export function normalizeAnswer(
  input: string,
  opts: NormalizeOptions = {},
): string {
  const { caseSensitive = false, collapseWhitespace = true, stripPunctuation = false } = opts;
  let s = String(input ?? '').trim();
  if (!caseSensitive) s = s.toLowerCase();
  if (stripPunctuation) s = s.replace(PUNCT_RE, '');
  if (collapseWhitespace) s = s.replace(/\s+/g, ' ');
  return s;
}

/**
 * Hash the user's input under the given normalization, then check it against
 * the challenge's primary answer_hash plus any accept_alts. Returns true on
 * a match, false otherwise. Never throws on an empty or whitespace-only
 * input - just returns false.
 *
 * If `opts` is omitted, falls back to `challenge.normalize` (the per-
 * challenge frontmatter overrides), then to the canonical defaults. This
 * keeps the CLI (`scripts/hash-answer.mjs`) and the runtime in lockstep:
 * a hash minted with `--case-sensitive` is matched against input
 * normalized with `caseSensitive: true`.
 */
export async function checkAnswer(
  input: string,
  challenge: Challenge,
  opts?: NormalizeOptions,
): Promise<boolean> {
  const effective = opts ?? challenge.normalize;
  const normalized = normalizeAnswer(input, effective);
  if (!normalized) return false;
  const userHash = await sha256Hex(normalized);
  if (userHash === challenge.answer_hash.toLowerCase()) return true;
  if (challenge.accept_alts) {
    for (const alt of challenge.accept_alts) {
      if (userHash === alt.toLowerCase()) return true;
    }
  }
  return false;
}
