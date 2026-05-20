---
id: t2-boss
tier: 2
order: 99
title: "Boss: Subdomain Hunt"
kind: boss
difficulty: 5
xp: 250
prerequisites: []
challenges:
  - id: t2-boss-s1
    type: token_extraction
    prompt: |
      **Stage 1 - Certificate Transparency.** A `crt.sh` query for
      `%.example.com` returned the following slice. Identify the
      **single SAN entry** that looks like a non-public, internal
      hostname. Type it lowercase, exactly as it appears.

      ```json
      [
        {
          "common_name": "www.example.com",
          "name_value": "www.example.com\nexample.com",
          "entry_timestamp": "2024-08-01T00:00:00Z"
        },
        {
          "common_name": "api.example.com",
          "name_value": "api.example.com",
          "entry_timestamp": "2024-08-15T00:00:00Z"
        },
        {
          "common_name": "internal.beta.example.com",
          "name_value": "internal.beta.example.com",
          "entry_timestamp": "2024-09-01T00:00:00Z"
        },
        {
          "common_name": "support.example.com",
          "name_value": "support.example.com",
          "entry_timestamp": "2024-09-10T00:00:00Z"
        }
      ]
      ```
    answer_hash: "f76d60d1f4b12bd80f73dadb69fde4777e86d348526ca9cef554b2943150f9a2"
    hints:
      - "`www`, `api`, `support` are public faces. One of these is not like the others."
      - "Look for the entry whose hostname starts with `internal.`."
  - id: t2-boss-s2
    type: token_extraction
    prompt: |
      **Stage 2 - DNS TXT.** Now you `dig +short example.com TXT`
      and get the following. The SPF policy `include:` references a
      third-party mail provider. What is the **include domain**?

      ```text
      "v=spf1 include:_spf.mailprovider.example.net ~all"
      "google-site-verification=abc123def456"
      "MS=ms98765432"
      ```
    answer_hash: "cbf75ba7450450aebbed4be113cc3b2de4a3032d70ea6e1c028c05fc35575d27"
    hints:
      - "It is the value after `include:` in the SPF record."
      - "Lowercase, ends in `.example.net`."
  - id: t2-boss-s3
    type: short_answer
    prompt: |
      **Stage 3 - CNAME chain + final flag.** You `dig www.example.com`
      and walk the CNAME chain. Output:

      ```text
      ;; ANSWER SECTION:
      www.example.com.        300   IN  CNAME   front-door.cloudvendor.example.net.
      front-door.cloudvendor.example.net. 60 IN CNAME edge-cdn-prod.cloudvendor.example.net.
      edge-cdn-prod.cloudvendor.example.net. 30 IN A  198.51.100.42
      ```

      The **final terminal CNAME target** (the name the chain
      collapses to *just before* the A record) is your stage-3 token.

      Now construct the final flag by joining your three stage
      answers with single spaces, in the order
      `<stage1> <stage2> <stage3>`. Type the flag.
    answer_hash: "e50cb9969e753770130a545055ffd021e14586aa4246736bbd38808ef22223a0"
    hints:
      - "Stage 3 token is the *last* CNAME target on the chain (its A record is the very next line)."
      - "Stage 1 was the `internal.*` SAN. Stage 2 was the `_spf.*` include domain."
      - "Three lowercase hostnames, separated by single spaces."
---

# Boss: Subdomain Hunt

Tier 2 was about reading certificates, DNS, and HTTP at depth. This boss makes you string those reads together to enumerate a target's surface from three independent angles. Each stage gives you a static excerpt to analyze - no live network access required.

> **Scope reminder.** Every embedded sample uses `example.com`, `example.net`, or other documentation-only TLDs reserved by IANA. None of this puzzle should be replayed against a live operator without consent.

## How a boss works

- Three stages, each with its own answer.
- Solving a stage costs no XP. Hints cost 5 XP each (or are free if you have less than 5 XP).
- The **final flag** is the concatenation of your three stage answers, joined with single spaces, in the documented order.
- Defeating the boss unlocks the Tier 2 cheat sheet and the gate into Tier 3.

## Briefing

You are mapping the public surface of a fictional target. You have three independent observations:

1. A slice of `crt.sh` output - issued certificates and their SANs.
2. A `dig` of the apex domain's TXT records - SPF and verification strings.
3. A walk of the `www` CNAME chain - showing the CDN/edge fronting the site.

Three observations, three tokens, one flag.

The intent is not to memorize trivia: it is to *read* each excerpt, locate the operationally interesting field, and report it precisely. That is the whole job.
