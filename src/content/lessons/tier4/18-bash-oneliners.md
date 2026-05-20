---
id: t4-l18
tier: 4
order: 1
title: Bash One-Liners for Recon
difficulty: 4
xp: 125
prerequisites: []
challenges:
  - id: t4-l18-c1
    type: short_answer
    prompt: |
      Which classic Unix command, when fed sorted input, prints
      only **distinct** consecutive lines? One word; the common
      `sort -u` shortcut is also accepted.
    answer_hash: "d81b294034bae18f4659d7e764e5ebf91de5a3fa6a63121e5c8de536ab7a8409"
    accept_alts:
      - "9208e07d783bcd248bcee51dccc737a19de2033d0f51d410158bd0c2a3dbdba1"
    hints:
      - "Four letters. It needs sorted input to be useful."
  - id: t4-l18-c2
    type: command_completion
    prompt: |
      Fill in the blank to print the **second** whitespace-delimited
      column of every line of `data.txt` using `awk`.
    scaffold: "awk '{print ___}' data.txt"
    answer_hash: "fc4d602aa16170b89bda4c70d75d89e6183b14f994516aa7b3e032c3f18cbb4e"
    accept_alts:
      - "e816bd66dcf8dec0b7f72b4fad0b364070e059e3c649fc06d6399868bb40d92b"
    hints:
      - "awk numbers fields starting at 1. The whole record is `$0`."
      - "The dollar sign is part of the answer."
---

# Bash One-Liners for Recon

By Tier 4 you've already used `grep`, `awk`, `sed`, `cut`, `sort`, `uniq`, and `tr` in passing. This lesson lifts them to the foreground. Most everyday recon work is some combination of "fetch a chunk of text" and "extract the interesting parts." Bash one-liners, with a tight loop of those POSIX text utilities, do that better than any framework.

A useful bias: try the one-liner first. Reach for Python only when you need state, a real data structure, or persistent connections.

## The cast

| Tool         | Job                                                         |
|--------------|-------------------------------------------------------------|
| `grep -E`    | Extended regex line filter                                  |
| `grep -oE`   | Print *only* the matching parts, one per line               |
| `awk`        | Field-aware text manipulation, full programming language    |
| `sed`        | Stream editor for substitutions and small transforms        |
| `sort`       | Sort lines (often a prerequisite for `uniq`)                |
| `uniq`       | Collapse adjacent duplicates (use after `sort`)             |
| `sort -u`    | Sort + dedupe in one pass                                   |
| `cut`        | Extract by delimited field or fixed character ranges        |
| `tr`         | Translate or delete characters byte-by-byte                 |
| `xargs`      | Turn stdin lines into command-line arguments                |
| `tee`        | Write stdin to a file *and* pass it through                 |
| `comm`       | Compare two sorted files line-by-line                       |

Memorize the field-extraction trio. Once you can pull "field N from a stream" three different ways, you're effectively done learning the basics.

## Seven pipelines you'll keep using

### 1. Distinct subdomains from a CT log dump

```bash
# Pull every name from a crt.sh JSON, lowercase, drop wildcards, dedupe
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[].name_value' \
  | tr '[:upper:]' '[:lower:]' \
  | sed 's/^\*\.//' \
  | sort -u
```

`tr '[:upper:]' '[:lower:]'` is the canonical Unix way to lowercase. `sed 's/^\*\.//'` strips a leading `*.` if present. `sort -u` does the dedupe.

### 2. Top user agents from an access log

```bash
# Apache/Nginx-style combined log: UA is the last quoted field
awk -F'"' '{print $6}' access.log \
  | sort \
  | uniq -c \
  | sort -rn \
  | head -10
```

`-F'"'` tells awk to use `"` as the field separator. The combined format puts the user agent in the 6th double-quote-delimited slot. `uniq -c` prepends a count, then `sort -rn` sorts numerically descending.

### 3. Extract every email from any pile of text

```bash
grep -oEi '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' notes.txt \
  | tr '[:upper:]' '[:lower:]' \
  | sort -u
```

`grep -oE` extracts the matched substrings - one per line - rather than printing the whole line. `-i` is case-insensitive. The regex is the canonical "good enough" email matcher.

### 4. Pull all unique hostnames from a list of URLs

```bash
awk -F/ '{print $3}' urls.txt | sort -u
```

When you split a URL on `/`, field 3 is the host (because `https://` puts two empty fields in slots 1 and 2 and the host into slot 3). Cute, fast, no regex.

### 5. Compare yesterday's subdomain list against today's

```bash
# Show only the names that appeared today but not yesterday
comm -13 <(sort yesterday.txt) <(sort today.txt)
```

`comm` requires both inputs sorted. The `-13` flags suppress columns 1 (only-in-first) and 3 (in-both), leaving column 2 (only-in-second) - i.e. the new names.

### 6. Strip color codes from a captured terminal session

```bash
sed 's/\x1B\[[0-9;]*m//g' session.txt > clean.txt
```

ANSI color escapes have the shape `ESC [ ...digits... m`. `\x1B` is the escape byte. Useful when something piped output you want to grep through.

### 7. Build a wordlist from a downloaded site dump

```bash
cat *.html *.js \
  | tr '[:upper:]' '[:lower:]' \
  | grep -oE '[a-z][a-z0-9_-]{3,}' \
  | sort \
  | uniq -c \
  | sort -rn \
  | awk '$1 >= 3 {print $2}' \
  > wordlist.txt
```

Lowercase everything, extract any token that looks word-shaped, count occurrences, keep tokens that show up at least 3 times. That's a passive-recon-derived wordlist for further scanning of *your own* infra.

## Reading awk in 60 seconds

If you remember nothing else from this lesson, remember this:

```bash
# Print line if column 3 is the literal "200"
awk '$3 == "200" {print $0}' file

# Sum column 2 across the file
awk '{sum += $2} END {print sum}' file

# Use a custom delimiter
awk -F: '{print $1}' /etc/passwd

# Apply a regex test on the whole record
awk '/error/ {print $1, $4}' app.log
```

`$1`, `$2`, ... are columns. `$0` is the whole line. `NR` is the current line number. Conditions before `{...}` are filters; the block after runs on matches. `-F` sets the field separator.

## Etiquette

These tools are stateless and quiet. They generate no traffic to the target - they only chew on bytes you already collected. That makes them safe to pipeline aggressively, even on a slow link.

## Practice

```bash
# 1. Extract every URL from a file (any URL-shaped string)
grep -oE 'https?://[^ "<>]+' notes.md | sort -u

# 2. Top 5 IPs by request count in an access log
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5

# 3. Subdomains of example.com from a wordlist mashed against a name file
sort -u domains.txt | awk '/\.example\.com$/'

# 4. Diff today vs yesterday's subdomain list
comm -23 <(sort today.txt) <(sort yesterday.txt)
```

Read each pipeline left to right. The composition is the lesson.
