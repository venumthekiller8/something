#!/usr/bin/env node
/**
 * hash-answer.mjs - the only sanctioned way to mint challenge answer hashes.
 *
 * Applies the SAME default normalization as src/lib/validate.ts
 * (trim, lowercase, collapse internal whitespace) and prints the
 * SHA-256 hex digest to stdout. Plaintext answers MUST NEVER end up
 * in the repo - run this locally and paste the resulting hash into
 * the lesson's frontmatter `answer_hash` field.
 *
 * Usage:
 *   node scripts/hash-answer.mjs --answer "Passive recon"
 *   echo -n "Passive recon" | node scripts/hash-answer.mjs
 *   node scripts/hash-answer.mjs --answer "FooBar" --case-sensitive
 *   node scripts/hash-answer.mjs --answer "foo, bar." --strip-punctuation
 */

import { createHash } from 'node:crypto';
import { argv, stdin, stdout, exit } from 'node:process';

const PUNCT_RE = /[.,;:!?'"`()\[\]{}<>]/g;

function normalize(input, { caseSensitive, collapseWhitespace, stripPunctuation }) {
  let s = String(input ?? '').trim();
  if (!caseSensitive) s = s.toLowerCase();
  if (stripPunctuation) s = s.replace(PUNCT_RE, '');
  if (collapseWhitespace) s = s.replace(/\s+/g, ' ');
  return s;
}

function parseArgs(args) {
  const opts = {
    answer: null,
    caseSensitive: false,
    collapseWhitespace: true,
    stripPunctuation: false,
    showNormalized: false,
    help: false,
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    switch (a) {
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '-a':
      case '--answer':
        opts.answer = args[++i];
        break;
      case '--case-sensitive':
        opts.caseSensitive = true;
        break;
      case '--no-collapse-whitespace':
        opts.collapseWhitespace = false;
        break;
      case '--strip-punctuation':
        opts.stripPunctuation = true;
        break;
      case '--show-normalized':
        opts.showNormalized = true;
        break;
      default:
        if (a.startsWith('--')) {
          process.stderr.write(`Unknown flag: ${a}\n`);
          exit(2);
        }
        // Treat as positional answer if --answer wasn't set.
        if (opts.answer === null) opts.answer = a;
    }
  }
  return opts;
}

function help() {
  return `hash-answer - mint a SHA-256 hash for a challenge answer.

  USAGE
    node scripts/hash-answer.mjs --answer "your answer"
    echo -n "your answer" | node scripts/hash-answer.mjs

  OPTIONS
    -a, --answer <text>          Answer text (otherwise read from stdin)
        --case-sensitive         Preserve casing
        --no-collapse-whitespace Keep internal whitespace as-is
        --strip-punctuation      Remove ASCII punctuation before hashing
        --show-normalized        Also print the normalized form to stderr
    -h, --help                   Show this message

  Default normalization: trim, lowercase, collapse internal whitespace.
  This MUST stay in lockstep with src/lib/validate.ts:normalizeAnswer.
`;
}

async function readStdin() {
  let data = '';
  for await (const chunk of stdin) data += chunk;
  return data;
}

async function main() {
  const opts = parseArgs(argv.slice(2));
  if (opts.help) {
    stdout.write(help());
    exit(0);
  }
  let raw = opts.answer;
  if (raw === null) {
    if (stdin.isTTY) {
      stdout.write(help());
      exit(1);
    }
    raw = await readStdin();
  }
  const normalized = normalize(raw, opts);
  if (!normalized) {
    process.stderr.write('error: empty answer after normalization\n');
    exit(1);
  }
  const hash = createHash('sha256').update(normalized, 'utf8').digest('hex');
  if (opts.showNormalized) {
    process.stderr.write(`normalized: ${JSON.stringify(normalized)}\n`);
  }
  stdout.write(hash + '\n');
}

main().catch((err) => {
  process.stderr.write(String(err?.stack || err) + '\n');
  exit(1);
});
