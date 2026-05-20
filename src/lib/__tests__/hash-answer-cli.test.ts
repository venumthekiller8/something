/**
 * @vitest-environment node
 *
 * End-to-end coverage of `scripts/hash-answer.mjs`.
 *
 * The CLI binary keeps its own `normalize()` and its own `PUNCT_RE` because
 * it has to run under raw Node before the Vite bundle exists. The runtime
 * (`src/lib/validate.ts`) has a parallel implementation. The two MUST stay
 * in lockstep: a hash minted by the CLI under any flag combination must
 * match a hash computed by the runtime under the same flags.
 *
 * The other tests under this directory call `sha256Hex(plaintext)` directly
 * to derive canonical hashes - they validate the runtime in isolation but
 * never exercise the CLI binary. This file closes that loop by spawning
 * `node scripts/hash-answer.mjs` for each flag combination and comparing
 * the CLI's stdout to `sha256Hex(normalizeAnswer(plaintext, opts))`.
 *
 * Runs in the `node` environment because happy-dom does not stub
 * `child_process` and we need a real `execFileSync`.
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { normalizeAnswer, type NormalizeOptions } from '../validate';
import { sha256Hex } from '../hash';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLI_PATH = path.resolve(__dirname, '../../../scripts/hash-answer.mjs');

function runCli(answer: string, args: string[]): string {
  const out = execFileSync(
    process.execPath,
    [CLI_PATH, '--answer', answer, ...args],
    { encoding: 'utf8' },
  );
  return out.trim();
}

async function expectCliMatchesRuntime(
  answer: string,
  cliFlags: string[],
  opts: NormalizeOptions,
): Promise<void> {
  const cliHash = runCli(answer, cliFlags);
  const runtimeHash = await sha256Hex(normalizeAnswer(answer, opts));
  expect(cliHash).toBe(runtimeHash);
}

describe('scripts/hash-answer.mjs <-> normalizeAnswer lockstep', () => {
  it('default normalization matches the runtime defaults', async () => {
    await expectCliMatchesRuntime('  Hello   World  ', [], {});
  });

  it('--case-sensitive matches caseSensitive: true', async () => {
    await expectCliMatchesRuntime('FooBar', ['--case-sensitive'], {
      caseSensitive: true,
    });
  });

  it('--strip-punctuation matches stripPunctuation: true', async () => {
    await expectCliMatchesRuntime('Hello, "World"!', ['--strip-punctuation'], {
      stripPunctuation: true,
    });
  });

  it('--no-collapse-whitespace matches collapseWhitespace: false', async () => {
    await expectCliMatchesRuntime('a  b\tc', ['--no-collapse-whitespace'], {
      collapseWhitespace: false,
    });
  });

  it('every flag combination still matches', async () => {
    await expectCliMatchesRuntime(
      'Foo, Bar  Baz',
      ['--case-sensitive', '--strip-punctuation'],
      { caseSensitive: true, stripPunctuation: true },
    );
    await expectCliMatchesRuntime(
      'Foo, Bar  Baz',
      ['--case-sensitive', '--no-collapse-whitespace'],
      { caseSensitive: true, collapseWhitespace: false },
    );
    await expectCliMatchesRuntime(
      'Foo, Bar  Baz',
      ['--strip-punctuation', '--no-collapse-whitespace'],
      { stripPunctuation: true, collapseWhitespace: false },
    );
    await expectCliMatchesRuntime(
      'Foo, Bar  Baz',
      [
        '--case-sensitive',
        '--strip-punctuation',
        '--no-collapse-whitespace',
      ],
      {
        caseSensitive: true,
        stripPunctuation: true,
        collapseWhitespace: false,
      },
    );
  });
});
