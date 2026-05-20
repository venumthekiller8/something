---
id: t2-l09
tier: 2
order: 4
title: Certificate Transparency Logs
difficulty: 2
xp: 75
prerequisites:
  - t2-l08
challenges:
  - id: t2-l09-c1
    type: token_extraction
    prompt: |
      Below is one record from a `crt.sh ?output=json` response for
      `%.example.com`. What is the `name_value`? Copy it lowercase,
      exactly as it appears (single name, no leading wildcard).

      ```json
      {
        "issuer_ca_id": 1234,
        "issuer_name": "C=US, O=Let's Encrypt, CN=R3",
        "common_name": "internal-staging.example.com",
        "name_value": "internal-staging.example.com",
        "id": 9876543210,
        "entry_timestamp": "2024-09-12T03:14:15.926Z",
        "not_before": "2024-09-12T03:00:00Z",
        "not_after":  "2024-12-11T03:00:00Z"
      }
      ```
    answer_hash: "e7af9c761fb9df75b4153b7f232ae678beb39427d8c77d3f303b151c8af71a3c"
    hints:
      - "Just the value of the `name_value` field."
  - id: t2-l09-c2
    type: short_answer
    prompt: |
      What does the abbreviation `CT` stand for, in
      `Certificate Transparency`? Two words.
    answer_hash: "7e60f8d6c23d0c69f6cdbb42c33113e52a9bf5fd30431ac92090615f7f751a09"
    hints:
      - "Read the lesson title slowly."
---

# Certificate Transparency Logs

Browsers (notably Chrome) require that any publicly-trusted certificate be logged in a public, append-only **Certificate Transparency** log before it is accepted. The original goal was defensive: catch rogue or mis-issued certificates before they're used in the wild. The side effect is that **every certificate ever issued for a public domain is queryable, by anyone, for free.**

For a recon learner that means you can ask a single question - "what subdomains has this organization ever stood up TLS on?" - and get a usefully complete answer in one HTTP request.

## The cast of CT log services

A CT log is just a Merkle-tree-backed append-only database run by some operator (Google, Cloudflare, Sectigo, DigiCert, Let's Encrypt, ...). To search across logs in aggregation, you typically use a *front-end* like:

| Service          | Notes                                                                |
|------------------|----------------------------------------------------------------------|
| `crt.sh`         | The most beginner-friendly. Free HTML and JSON. Operated by Sectigo. |
| `censys.io`      | Indexed and richly searchable. Free tier with rate limits.           |
| `merklemap.com`  | CT-only search, very fast.                                           |
| `crt.sh` + `jq`  | You'll use this combo until your fingers bleed.                      |

We'll focus on `crt.sh` because it has a stable JSON output and works with nothing but `curl` and `jq`.

## Querying crt.sh

Two query knobs you'll use constantly:

- `q=` - the search term. Use `%` as the SQL-style wildcard.
- `output=json` - return JSON instead of HTML.

```bash
# Every cert ever issued for any subdomain of example.com
curl -s 'https://crt.sh/?q=%25.example.com&output=json'

# Just one slice, pretty-printed
curl -s 'https://crt.sh/?q=%25.example.com&output=json' | jq '.[0]'
```

A single cert log entry looks like:

```json
{
  "issuer_ca_id": 1234,
  "issuer_name": "C=US, O=Let's Encrypt, CN=R3",
  "common_name": "internal-staging.example.com",
  "name_value": "internal-staging.example.com",
  "id": 9876543210,
  "entry_timestamp": "2024-09-12T03:14:15.926Z",
  "not_before": "2024-09-12T03:00:00Z",
  "not_after":  "2024-12-11T03:00:00Z"
}
```

`name_value` is the field you care about most: it carries every name on the cert, separated by newlines if there are multiple SANs.

## A passive subdomain enumerator in one pipeline

```bash
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[].name_value' \
  | tr '[:upper:]' '[:lower:]' \
  | tr '\n' '\n' \
  | sed 's/^\*\.//' \
  | sort -u
```

Reading left to right:

1. Hit `crt.sh` for any cert covering any subdomain of `example.com`.
2. Pull the `name_value` field of each record.
3. Lowercase everything (DNS is case-insensitive).
4. Strip the wildcard prefix on entries like `*.api.example.com`.
5. Deduplicate.

The output is the union of every hostname any CA ever wrote a cert for. That's your starting subdomain inventory, with zero packets sent to the target.

## Why this is *passive* recon

You never sent a single packet to the target. You queried a public log operated by a third party. The target has no way of knowing you were curious. That's the definition of passive recon: observe data the target has already chosen (or been required) to make public.

Some caveats:

- Internal-only names that never got a publicly-trusted cert don't show up. (A name signed by an internal CA is not in CT.)
- A staging name that was issued a cert *once* and then taken down still shows up in CT forever. Old data is gold for historical mapping.
- Wildcard certs (`*.example.com`) hide their per-subdomain surface entirely - by design.

## Practice

```bash
# Try this against a domain you operate
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[].name_value' \
  | sort -u \
  | head -20

# Or against iana.org - small surface, easy to read
curl -s 'https://crt.sh/?q=%25.iana.org&output=json' \
  | jq -r '.[].name_value' \
  | sort -u

# Date the most recent issuance - useful as a "did they redeploy?" signal
curl -s 'https://crt.sh/?q=%25.iana.org&output=json' \
  | jq -r 'sort_by(.entry_timestamp) | last | "\(.entry_timestamp) \(.name_value)"'
```

Two tools (`curl`, `jq`), one public log, the most useful single trick in passive recon.
