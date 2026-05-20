# Recon Academy

A gamified, beginner-first crash course in **web reconnaissance**, delivered as a static client-side single-page app.

Information about public infrastructure is, by design, public. Knowing how to find that information is a baseline skill for site reliability engineers, defenders, journalists, security researchers, bug bounty hunters, and curious learners. Recon Academy treats that skill as worth teaching openly, without gatekeeping, with all examples grounded in safe, intended targets.

## Intent

- **Open and freely available.** No accounts, no telemetry, no backend.
- **Beginner first.** Start from "what is a DNS record?" and ramp.
- **Tools you already have.** Every example uses tools that ship on a normal desktop OS. No third-party install is ever required to complete a lesson.
- **Scope-aware.** Active recon without authorization is out of scope. The lessons say so plainly and repeatedly.

## Tools in scope

| Category    | Commands                                                          |
|-------------|-------------------------------------------------------------------|
| DNS         | `dig`, `nslookup`, `host`                                         |
| Registration| `whois`                                                           |
| HTTP        | `curl`, `wget`                                                    |
| TLS         | `openssl s_client`                                                |
| Reachability| `ping`, `traceroute` / `tracert`                                  |
| Raw TCP     | `nc` (netcat)                                                     |
| Browser     | DevTools (Network, Sources, Application, Console)                 |
| Parsing     | `grep`, `awk`, `sed`, `jq`                                        |
| Scripting   | `bash`, `python3`                                                 |

## Safe practice targets

- [`example.com`](https://example.com) - reserved for documentation by IANA
- [`iana.org`](https://www.iana.org) - the registry itself
- [`scanme.nmap.org`](https://scanme.nmap.org) - Nmap's purpose-built scan target
- Your own domains, VPS, and home lab
- Published bug bounty programs, after reading scope carefully
- Hands-on platforms: Hack The Box, TryHackMe, PortSwigger Web Security Academy

If a target isn't on a list like that, treat it as out of scope. *"It looked open"* is not consent.

## Quick start

```bash
git clone <this-repo>
cd recon-academy
npm install
npm run dev          # http://localhost:5173
```

### Other scripts

| Script           | Does                                              |
|------------------|---------------------------------------------------|
| `npm run dev`    | Vite dev server with hot reload                   |
| `npm test`       | Run the full Vitest suite once                    |
| `npm run test:watch` | Vitest in watch mode                          |
| `npm run lint`   | TypeScript typecheck (`tsc --noEmit`)             |
| `npm run build`  | Type-check then produce a static bundle in `dist/`|
| `npm run preview`| Serve the production bundle locally               |
| `npm run hash`   | Mint a SHA-256 hash for a challenge answer        |

## Project structure

```
something/
├── index.html                     # HTML shell, sets <body data-tier=1>
├── package.json                   # scripts + deps
├── tailwind.config.js             # tier accent colors and theme tokens
├── vite.config.ts                 # Vite + Vitest config (happy-dom env)
├── public/
│   └── favicon.svg
├── scripts/
│   └── hash-answer.mjs            # CLI: mint SHA-256 of a normalized answer
├── src/
│   ├── main.tsx, App.tsx, router.tsx
│   ├── styles/index.css           # Tailwind base + tier accent CSS vars
│   ├── components/                # presentational UI
│   │   ├── Layout.tsx, Terminal.tsx, MarkdownView.tsx
│   │   ├── ChallengeCard.tsx, LessonCard.tsx, TierMap.tsx
│   │   ├── ProgressBar.tsx, LockBadge.tsx, AchievementToast.tsx
│   ├── pages/                     # one component per route
│   │   ├── Home.tsx, TierPage.tsx, LessonPage.tsx
│   │   ├── ProfilePage.tsx, AboutPage.tsx, NotFoundPage.tsx
│   ├── hooks/                     # useProgress, useToasts, useTier
│   ├── lib/                       # framework-agnostic engine
│   │   ├── hash.ts                # SHA-256 via crypto.subtle
│   │   ├── validate.ts            # answer normalization + checking
│   │   ├── progress.ts            # localStorage-backed store
│   │   ├── unlocks.ts             # gating rules (pure functions)
│   │   ├── content.ts             # markdown registry + frontmatter parser
│   │   ├── xp.ts                  # XP/level curve
│   │   └── __tests__/*.test.ts    # full unit coverage
│   ├── content/
│   │   ├── lessons/tier{1..4}/*.md  # one file per lesson
│   │   └── bosses/*.md              # one file per tier boss
│   └── setupTests.ts
├── frames.txt, waew.txt           # unrelated user content; not modified
└── .gitignore
```

## Curriculum

The full curriculum is four tiers plus a capstone, totaling 22 lessons, 4 boss puzzles, and 1 final CTF.

### Tier 1 - Initiate (cyan)

`First contact: DNS, WHOIS, HTTP.`

- L01: What is Web Recon?
- L02: DNS 101: Names to Numbers (`dig`, `nslookup`, `host`)
- L03: WHOIS: Who Owns This?
- L04: Your First HTTP Request (`curl`, `wget`)
- L05: HTTP Headers Tell Stories
- BOSS: First Footprint (combine DNS + WHOIS + HTTP on a sample target)

### Tier 2 - Apprentice (green)

`Records, certificates, and surface mapping.`

- L06: DNS Records Beyond A (MX, TXT, NS, SOA, CNAME, AAAA)
- L07: Reverse DNS and PTR Records
- L08: TLS Certificates as Recon (`openssl s_client`)
- L09: Certificate Transparency Logs (`crt.sh` + `jq`)
- L10: HTTP Methods, OPTIONS, and Redirects
- L11: `robots.txt`, `sitemap.xml`, `security.txt`
- BOSS: Subdomain Hunt

### Tier 3 - Operator (amber)

`Banners, browsers, and history.`

- L12: Network Reachability: `ping` and `traceroute`
- L13: Banner Grabbing with `nc`
- L14: DevTools - Network panel
- L15: DevTools - Sources panel (sourcemaps, JS recon)
- L16: DevTools - Application panel (cookies, storage, service workers)
- L17: Wayback Machine and Historical Recon
- BOSS: Inside the Wire

### Tier 4 - Architect (violet)

`Pipelines, methodology, and ethics.`

- L18: Bash One-Liners for Recon
- L19: Python Recon Scripts (Standard Library)
- L20: `jq` for JSON Wrangling at Scale
- L21: Building a Reusable Recon Playbook
- L22: Ethics, Scope, and Legal Frameworks
- BOSS: Pipeline Master
- CAPSTONE: Footprint Acme - 5-stage CTF combining DNS, certs, HTTP, JS recon, and Wayback

### Cheat Sheets

Each tier ships a one-page markdown cheat sheet under `src/data/cheatsheets/`. The download button on the tier page activates the moment that tier's boss is defeated, and the cheat sheet is saved as `recon-academy-tier{N}-cheatsheet.md` via a `Blob` + `URL.createObjectURL` (no server, no extra fetch).

| Tier | File                           | Covers                                                  |
|------|--------------------------------|---------------------------------------------------------|
| 1    | `src/data/cheatsheets/tier1.md`| `dig`, `whois`, `curl` + the headers worth reading      |
| 2    | `src/data/cheatsheets/tier2.md`| DNS record types, `openssl s_client`, CT, HTTP methods  |
| 3    | `src/data/cheatsheets/tier3.md`| `ping`/`traceroute`, `nc`, DevTools, Wayback CDX        |
| 4    | `src/data/cheatsheets/tier4.md`| Bash + Python + `jq` recipes, playbook, ethics summary  |

## How progress and gating work

Progress is stored in `localStorage` under the key
`recon-academy:progress:v1`. The schema is defined in
`src/lib/progress.ts` and is **versioned** - older payloads are reset
rather than silently mis-interpreted.

### Gating rules

These are encoded as pure functions in `src/lib/unlocks.ts` and unit-tested:

1. A lesson is unlocked when **all its `prerequisites`** are completed.
2. A tier's boss is unlocked when **every regular lesson in that tier** is completed.
3. Tier N+1's first lessons unlock when **tier N's boss** is completed
   (encoded as: tier-N+1 lessons with no explicit prerequisites are
   implicitly gated on the previous tier's boss).
4. A tier's cheat sheet unlocks when **that tier's boss** is completed.
5. The capstone unlocks when **all four tier bosses** are completed.

### XP curve

`level = floor(sqrt(xp / 50)) + 1`. Defined in `src/lib/xp.ts`.

| Level | XP needed |
|-------|-----------|
| 1     | 0         |
| 2     | 50        |
| 3     | 200       |
| 4     | 450       |
| 5     | 800       |

A learner reaches level 2 after their first lesson, then ramps.

## How challenge answers are validated without exposing them

Plaintext challenge answers **never live in the repo.** Each lesson
declares `answer_hash`, the hex SHA-256 of the canonical accepted
answer under a deterministic normalization. At runtime,
`src/lib/validate.ts` hashes the learner's input under the same
normalization and compares.

### Default normalization

`trim` then `lowercase` then `collapse internal whitespace`.

Optional flags (per challenge or per call):

| Flag                         | Effect                             |
|------------------------------|------------------------------------|
| `caseSensitive`              | Preserve casing                    |
| `collapseWhitespace: false`  | Keep internal whitespace as-is     |
| `stripPunctuation`           | Remove ASCII punctuation           |

### Multiple acceptable answers

A challenge can list `accept_alts: [hash, hash, ...]` for synonymous
or alternate phrasings. Each entry is also a SHA-256 hex.

### The `hash-answer` CLI

```bash
# Direct
node scripts/hash-answer.mjs --answer "Passive recon"

# Or via stdin (no plaintext on the command line)
printf '%s' 'Passive recon' | node scripts/hash-answer.mjs

# Or via the npm alias
npm run hash -- --answer "Passive recon"

# With options
node scripts/hash-answer.mjs --answer "FooBar" --case-sensitive
node scripts/hash-answer.mjs --answer "foo, bar." --strip-punctuation
node scripts/hash-answer.mjs --answer "  spaced   " --show-normalized
```

The CLI applies the **same default normalization** as `validate.ts`. If
you change one, change both - tests will catch the drift.

## How to author a new lesson

1. Create a new Markdown file under `src/content/lessons/tierN/<NN>-<slug>.md`.
2. Author the body in Markdown. GFM tables, fenced code, blockquotes (rendered as "pro tip" callouts), and lists all work.
3. Add a YAML frontmatter block at the top:

```yaml
---
id: t1-l03
tier: 1
order: 3
title: WHOIS - Who Owns This?
difficulty: 1
xp: 50
prerequisites:
  - t1-l02
challenges:
  - id: t1-l03-c1
    type: short_answer        # or: multiple_choice | token_extraction | command_completion
    prompt: "Which command queries the WHOIS database from your terminal?"
    answer_hash: "<sha256-hex from scripts/hash-answer.mjs>"
    accept_alts: []           # optional - other accepted hashes
    hints:
      - "It is also called the same thing as the database it queries."
  - id: t1-l03-c2
    type: multiple_choice
    prompt: "Which field in a WHOIS record is most likely to identify the owning organization?"
    options:
      - "Registrant Organization"
      - "Registry Domain ID"
      - "Name Server"
      - "DNSSEC"
    answer_hash: "<sha256-hex>"
---
```

4. For each challenge, mint the answer hash with the CLI:

```bash
node scripts/hash-answer.mjs --answer "whois"
# 9b95d...
```

5. Drop the resulting hash into `answer_hash`. Do **not** commit the plaintext anywhere.

### Authoring a boss

Bosses live under `src/content/bosses/`. They use the same schema with
`kind: boss` at the top level. Each stage of the puzzle is one entry in
`challenges:` - they will be presented sequentially. The "final flag"
is conventionally the concatenation of stage answers, hashed itself
and published as the last stage's `answer_hash`.

### Frontmatter validation

`src/lib/content.ts` parses every lesson at module load time and rejects
any that:

- omit a required field
- list a prerequisite id that doesn't exist
- declare a multiple-choice challenge with fewer than two options
- have a non-hex or wrong-length `answer_hash`
- use a duplicate `id`

Test suite (`src/lib/__tests__/content.test.ts`) re-runs those checks
on every CI run, so a malformed lesson breaks the build immediately.

## Routing

`HashRouter` (from `react-router-dom`) is used deliberately. A static
export with no server-side rewrite needs hash-fragment routing for
deep links to survive across hosts (GitHub Pages subpaths, S3 static,
Netlify, plain `file://`). The trade-off is uglier URLs (`/#/tier/1`)
in exchange for portability with zero server config.

## Privacy and storage

Everything Recon Academy knows about you lives in your browser:

- a single `localStorage` key (`recon-academy:progress:v1`) with your XP, completed lessons, settings, and streak
- nothing is sent anywhere, ever
- the "danger zone" on the Profile page wipes that key

If you want a fresh start, clear the key in DevTools or use the in-app reset.

## Verification

```bash
npm install
npm test           # 56 tests across engine and pages
npm run lint       # tsc --noEmit
npm run build      # produces dist/
npm run preview    # serves dist/
```

A green run on all four is the contract for a release.

## Repository note

Two files at the repo root - `frames.txt` and `waew.txt` - belong to the
maintainer's unrelated project and are intentionally left untouched.
They are tracked in git but are not part of Recon Academy.

## License

To be added. Until a license file lands, treat the contents as
"all rights reserved by the author, available for personal study."
