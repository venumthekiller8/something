import { describe, it, expect } from 'vitest';
import { normalizeAnswer, checkAnswer, type Challenge } from '../validate';
import { sha256Hex } from '../hash';

describe('normalizeAnswer', () => {
  it('trims, lowercases, and collapses internal whitespace by default', () => {
    expect(normalizeAnswer('  Hello   World  ')).toBe('hello world');
  });

  it('preserves casing when caseSensitive is true', () => {
    expect(normalizeAnswer('Foo Bar', { caseSensitive: true })).toBe('Foo Bar');
  });

  it('strips ASCII punctuation when stripPunctuation is true', () => {
    expect(
      normalizeAnswer('Hello, "World"!', { stripPunctuation: true }),
    ).toBe('hello world');
  });

  it('does not collapse whitespace when collapseWhitespace is false', () => {
    expect(
      normalizeAnswer('a  b\tc\n d', { collapseWhitespace: false }),
    ).toBe('a  b\tc\n d');
  });

  it('handles null/undefined input gracefully', () => {
    expect(normalizeAnswer(undefined as unknown as string)).toBe('');
    expect(normalizeAnswer('')).toBe('');
  });
});

describe('checkAnswer', () => {
  async function makeChallenge(
    correctAnswer: string,
    extras: Partial<Challenge> = {},
  ): Promise<Challenge> {
    return {
      id: 'test',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: await sha256Hex(correctAnswer),
      ...extras,
    };
  }

  it('returns true for the canonical answer', async () => {
    const c = await makeChallenge('passive recon');
    expect(await checkAnswer('passive recon', c)).toBe(true);
  });

  it('is whitespace-tolerant', async () => {
    const c = await makeChallenge('passive recon');
    expect(await checkAnswer('  Passive   Recon  ', c)).toBe(true);
  });

  it('returns false for the wrong answer', async () => {
    const c = await makeChallenge('passive recon');
    expect(await checkAnswer('active recon', c)).toBe(false);
  });

  it('returns false for an empty / whitespace-only input', async () => {
    const c = await makeChallenge('foo');
    expect(await checkAnswer('', c)).toBe(false);
    expect(await checkAnswer('   \n\t  ', c)).toBe(false);
  });

  it('accepts any of the accept_alts hashes', async () => {
    const primary = await sha256Hex('a');
    const alt = await sha256Hex('a record');
    const c: Challenge = {
      id: 'x',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: primary,
      accept_alts: [alt],
    };
    expect(await checkAnswer('A', c)).toBe(true);
    expect(await checkAnswer('A Record', c)).toBe(true);
    expect(await checkAnswer('AAAA', c)).toBe(false);
  });

  it('case-sensitive challenges reject case-only mismatches', async () => {
    // Default normalization is case-insensitive: "FooBar" normalizes to
    // "foobar", which is the canonical form authors hash.
    const c = await makeChallenge('foobar');
    expect(await checkAnswer('FooBar', c)).toBe(true);

    // For case-sensitive challenges, the author hashes the raw casing
    // and validation must preserve casing.
    const c2: Challenge = {
      id: 'x',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: await sha256Hex('FooBar'),
    };
    expect(await checkAnswer('foobar', c2, { caseSensitive: true })).toBe(false);
    expect(await checkAnswer('FooBar', c2, { caseSensitive: true })).toBe(true);
  });

  it('falls back to challenge.normalize when no opts are passed', async () => {
    // Author minted the hash with `--case-sensitive` and declared the
    // matching frontmatter override. ChallengeCard calls checkAnswer
    // without opts, so the runtime must pick up challenge.normalize.
    const c: Challenge = {
      id: 'cs',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: await sha256Hex('FooBar'),
      normalize: { caseSensitive: true },
    };
    expect(await checkAnswer('FooBar', c)).toBe(true);
    expect(await checkAnswer('foobar', c)).toBe(false);
  });

  it('falls back to challenge.normalize for stripPunctuation', async () => {
    const c: Challenge = {
      id: 'sp',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: await sha256Hex('hello world'),
      normalize: { stripPunctuation: true },
    };
    expect(await checkAnswer('Hello, "World"!', c)).toBe(true);
  });

  it('explicit opts override challenge.normalize', async () => {
    const c: Challenge = {
      id: 'override',
      type: 'short_answer',
      prompt: 'p',
      answer_hash: await sha256Hex('FooBar'),
      normalize: { caseSensitive: true },
    };
    // Explicit opts win even though challenge wants case-sensitive.
    expect(await checkAnswer('foobar', c, { caseSensitive: false })).toBe(false);
    // ...because the canonical hash is of "FooBar", not "foobar".
    expect(await checkAnswer('FooBar', c, { caseSensitive: true })).toBe(true);
  });
});
