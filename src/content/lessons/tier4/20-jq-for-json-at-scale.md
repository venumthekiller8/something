---
id: t4-l20
tier: 4
order: 3
title: jq for JSON Wrangling at Scale
difficulty: 4
xp: 125
prerequisites:
  - t4-l19
challenges:
  - id: t4-l20-c1
    type: command_completion
    prompt: |
      You have a JSON document like this:

      ```json
      { "name": "example.com", "type": "A", "ttl": 3600 }
      ```

      Fill in the jq filter to extract just the value of the `name` field.
    scaffold: "jq -r '___'"
    answer_hash: "468f0dd394cbd3e8506524aa28faec25309cd9704c695aea1f9218e4f395b283"
    hints:
      - "jq filters use a leading dot for the root object, then `.fieldname`."
  - id: t4-l20-c2
    type: short_answer
    prompt: "What is the name of the command-line tool we are learning in this lesson? (one word)"
    answer_hash: "c84d384f2a25cca2a8fde5eb61b0f81f728e5f778a232211b176ea80143877bc"
    hints:
      - "Three letters. The lesson title gives it away."
---

# jq for JSON Wrangling at Scale

By Tier 4 most of the data you collect during recon arrives as JSON. Certificate transparency feeds, the Wayback Machine CDX API, GitHub's API, your own scratch outputs - all JSON. `jq` is the canonical CLI for slicing, reshaping, and joining JSON streams without writing a one-off Python script.

If you can read a `jq` filter, you can replace twenty lines of Python with one line of pipe.

## The mental model

A `jq` program is a **filter**. It takes a JSON value on stdin and emits zero or more JSON values on stdout. Filters compose with `|`, exactly like shell pipelines, but they operate on *structured* data instead of bytes.

The simplest filter is `.` - the identity. It returns its input unchanged:

```bash
echo '{"a":1}' | jq '.'
# {
#   "a": 1
# }
```

From there you build up:

| Filter            | Does what                                         |
|-------------------|---------------------------------------------------|
| `.field`          | Extract one field                                 |
| `.[]`             | Iterate over an array (or object's values)        |
| `.field[]`        | Iterate over an array nested under a field        |
| `select(cond)`    | Keep only items where the condition is true       |
| `map(filter)`     | Apply filter to every element of an array         |
| `length`          | Count elements                                    |
| `unique`          | Deduplicate                                       |
| `group_by(.f)`    | Group an array by a field                         |
| `--arg n value`   | Inject a shell variable into the filter           |

The single most useful flag is `-r` (raw output): print strings without surrounding quotes so you can pipe them into other tools.

## Worked example: parsing dig +json

Modern `dig` can emit JSON, but classic dig gives you record lines. We'll work with the JSON form to focus on `jq`. Pretend you've collected this from somewhere:

```bash
cat <<'EOF' > records.json
[
  {"name": "example.com", "type": "A",     "ttl": 3600,  "value": "93.184.215.14"},
  {"name": "example.com", "type": "AAAA",  "ttl": 3600,  "value": "2606:2800:21f:cb07:6820:80da:af6b:8b2c"},
  {"name": "example.com", "type": "MX",    "ttl": 7200,  "value": "0 ."},
  {"name": "example.com", "type": "NS",    "ttl": 86400, "value": "a.iana-servers.net"},
  {"name": "example.com", "type": "NS",    "ttl": 86400, "value": "b.iana-servers.net"}
]
EOF
```

Some `jq` queries you'll actually run during recon:

```bash
# All A and AAAA records
jq '.[] | select(.type == "A" or .type == "AAAA")' records.json

# Just the unique values (IPs), as raw lines, ready for piping
jq -r '.[] | select(.type == "A" or .type == "AAAA") | .value' records.json | sort -u

# Group by record type, count each
jq 'group_by(.type) | map({type: .[0].type, count: length})' records.json

# Lowest TTL across the zone (useful for change-detection cadence)
jq '[.[].ttl] | min' records.json
```

Every one of those is one line. The shell-only equivalents would all be ugly.

## A real recon pipeline: certificate transparency

Certificate transparency logs publish every certificate ever issued for a domain. `crt.sh` exposes a JSON API. With `curl` and `jq` you can build a passive subdomain enumerator in a single line:

```bash
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[].name_value' \
  | tr '[:upper:]' '[:lower:]' \
  | sed 's/^\*\.//' \
  | sort -u
```

Read it left to right:

1. Hit the CT API for any certificate covering `*.example.com`.
2. Extract every `name_value` field as raw text (`-r`).
3. Lowercase everything (DNS is case-insensitive but JSON isn't).
4. Strip leading `*.` from wildcard certs.
5. Deduplicate.

That is *production-grade passive subdomain enumeration*. No paid tool, no third-party install. Just `curl`, `jq`, and POSIX text utilities.

## When jq is not the right tool

`jq` is purely functional and stream-oriented. The moment you need to *join* two JSON sources by a key, or carry a counter across documents, you've outgrown `jq` and should reach for Python. Don't fight the tool.

## Practice

```bash
# 1. Print every name in records.json on its own line:
jq -r '.[].name' records.json

# 2. Print only the IPv4 addresses:
jq -r '.[] | select(.type == "A") | .value' records.json

# 3. Pretty-print a CT log query response (don't extract anything yet):
curl -s 'https://crt.sh/?q=iana.org&output=json' | jq '.[0]'
```

Read the output of each. The shape of the document is half the lesson.
