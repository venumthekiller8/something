---
id: capstone
tier: 4
order: 999
title: "Capstone: Footprint Acme"
kind: capstone
difficulty: 5
xp: 500
prerequisites: []
challenges:
  - id: capstone-s1
    type: token_extraction
    prompt: |
      **Stage 1 - DNS.** You queried `acme-example.com` (a fictional
      target reserved for this capstone) and got the following A
      records:

      ```text
      acme-example.com.       300 IN A     203.0.113.10
      www.acme-example.com.   300 IN A     203.0.113.10
      shop.acme-example.com.  300 IN A     203.0.113.20
      mail.acme-example.com.  300 IN A     203.0.113.30
      ```

      Of these, the one called out for `shop` is the one whose IP
      stands alone (no other name shares it). Type that hostname
      lowercase, exactly as it appears.
    answer_hash: "a930720cef35fa7ba97e8e505d5b82eb2c926e89f885c39d4b00f7229b8dc87f"
    hints:
      - "Three of the four hostnames share an IP with at least one other. One does not."
      - "Lowercase, ends in `.acme-example.com`."
  - id: capstone-s2
    type: token_extraction
    prompt: |
      **Stage 2 - TLS / Cert Transparency.** A `crt.sh` query for
      `%.acme-example.com` returned the slice below. One SAN doesn't
      appear in the DNS answer from Stage 1 - it's a **subdomain that
      only exists in CT**. Type that hostname lowercase, exactly.

      ```json
      [
        {"name_value": "acme-example.com\nwww.acme-example.com"},
        {"name_value": "shop.acme-example.com"},
        {"name_value": "checkout.acme-example.com"},
        {"name_value": "mail.acme-example.com"}
      ]
      ```
    answer_hash: "f402dda8b4a66193493e92ed77806e658d8eb4d86c21d8652b73ebf5d037a32b"
    hints:
      - "Compare the SAN list to Stage 1's DNS list. Which name is *only* in the SAN list?"
      - "It starts with `checkout.`."
  - id: capstone-s3
    type: token_extraction
    prompt: |
      **Stage 3 - HTTP redirect chain.** You ran:

      ```bash
      curl -sIL http://shop.acme-example.com/ | grep -i '^location:'
      ```

      and got:

      ```text
      location: https://shop.acme-example.com/
      location: https://shop.acme-example.com/login
      ```

      What is the **final** URL the chain settled on? Copy it
      lowercase, exactly.
    answer_hash: "970c7b5a36ee5e2d124ce5f1503b797a94608e2e9e95b79bd876df3505915ee2"
    hints:
      - "The last `Location:` value in the chain is the final hop."
  - id: capstone-s4
    type: token_extraction
    prompt: |
      **Stage 4 - JS bundle recon.** You opened DevTools' Sources
      panel on `shop.acme-example.com/login`, pretty-printed
      `app.min.js`, and searched for `api/`. One match looked
      out-of-place:

      ```javascript
      // app.min.js, pretty-printed
      const PUBLIC_API = "/api/v1/products";
      const SEARCH_API = "/api/v1/products/search";
      const ORDERS_INTERNAL = "/api/v1/internal/orders"; // internal: remove before public release
      const HEALTH = "/api/v1/health";
      ```

      Which path is the **internal-flagged** API endpoint? Copy it
      lowercase, with leading slash, exactly.
    answer_hash: "a1fdd4eacf0aa56eeffbac6b9c7b8a41673c555d52936a0dbe24829918afecef"
    hints:
      - "Look for the constant whose name contains `INTERNAL` or whose value contains `internal`."
  - id: capstone-s5
    type: short_answer
    prompt: |
      **Stage 5 - Wayback + final flag.** A CDX query for
      `acme-example.com/admin/` returned:

      ```json
      [
        ["urlkey","timestamp","original","statuscode"],
        ["com,acme-example)/admin/legacy", "20180101000000", "https://acme-example.com/admin/legacy", "200"],
        ["com,acme-example)/admin/legacy", "20240101000000", "https://acme-example.com/admin/legacy", "404"]
      ]
      ```

      The path of the **deleted** endpoint (last seen 200, then 404)
      is your stage-5 token. Type it lowercase, with leading slash,
      exactly as it appears.

      Now build the **final flag** by joining your five stage tokens
      with single spaces, in the documented order
      `<stage1> <stage2> <stage3> <stage4> <stage5>`.

      Type the flag exactly.
    answer_hash: "0a27a27bd39f22c8b353a50231b2e439ff1ab0bbf935e44dda103f843525c967"
    hints:
      - "Stage 5 token starts with `/admin/`. Compare it to the table; both rows reference the same path."
      - "Five lowercase tokens, single spaces between them."
      - "Stage 1 was a `shop.*` hostname. Stage 2 was a `checkout.*` hostname. Stage 3 was a full `https://...` URL ending in `/login`. Stage 4 was an `/api/v1/internal/...` path. Stage 5 is an `/admin/...` path."
---

# Capstone: Footprint Acme

This is the final challenge. It puts every Tier 1-4 skill on a single fictional target named `acme-example.com` and walks you through the same arc you'd run on a real engagement: DNS, certificates, HTTP, JS bundle reading, and historical research. Every stage gives you static excerpts you can solve offline.

> **Scope reminder.** `acme-example.com` is reserved for this exercise and not a real, registered, operating company. All embedded data is fabricated. The skills you practice here apply *only* to targets that have authorized you in writing.

## How the capstone works

- **Five stages**, each with its own answer.
- Solving a stage costs no XP. Hints cost 5 XP each (or are free if you have less than 5 XP).
- The **final flag** is the concatenation of all five stage tokens, joined with single spaces, in the documented order.
- Completing the capstone is the academy's "you've done it" moment. There's no Tier 5.

## Briefing

You have been asked to produce a one-page external recon report on a fictional B2C company, *Acme*, who ship products from `acme-example.com`. They have given you read-only authorization for a one-day engagement: passive enumeration, light active probing within their domains, and JS-level reading of their public web app.

You'll work the engagement in five phases:

1. **DNS** - resolve apex and obvious subdomains, look for the one that doesn't fit.
2. **Certificate Transparency** - reconcile DNS-known subdomains against the SAN history, find what's *only* in CT.
3. **HTTP redirect chain** - hit the most interesting subdomain and follow the redirects.
4. **JS bundle** - read the JavaScript that the redirected page loaded; find the endpoint a developer commented as internal.
5. **Wayback** - query CDX for archived `/admin/` paths, find an endpoint that was once live but is now gone.

Five phases. Five tokens. One flag. There's no time pressure - read each excerpt carefully, identify the operationally interesting field, and write it down precisely. You've done this all four tiers; this is just the same skill at scale.

## Notes on style

- The plaintext token, lowercased and trimmed, is what we hash. Whitespace, capitalization, and stray punctuation will all cost you. Match the embedded excerpt exactly.
- If a token has a leading slash, *include* the slash. If it has a trailing dot, the embedded excerpt tells you whether to include it.
- The final flag is **exactly** the five tokens joined by single spaces, in the order labeled in stage 5.

Take your time. There's no shortcut left to find.
