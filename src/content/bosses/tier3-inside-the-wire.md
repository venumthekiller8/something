---
id: t3-boss
tier: 3
order: 99
title: "Boss: Inside the Wire"
kind: boss
difficulty: 5
xp: 300
prerequisites: []
challenges:
  - id: t3-boss-s1
    type: token_extraction
    prompt: |
      **Stage 1 - Read the bundle.** A pretty-printed slice of
      `app.min.js` from a fictional target is below. Identify the
      **API path** the function calls. Type it lowercase, including
      the leading slash, exactly as it appears in the code.

      ```javascript
      // app.min.js, pretty-printed, fictional target
      async function refreshAuthToken(t) {
        const r = await fetch("/api/v2/tokens/refresh", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-internal-tenant": t.tenantId,
          },
          body: JSON.stringify({ refresh_token: t.refresh })
        });
        if (!r.ok) throw new Error("refresh failed: " + r.status);
        return r.json();
      }
      ```
    answer_hash: "e3c269f0fd21237cdb336d4fa8f2f18648bd55fa8dcb9573a31366e3416921cd"
    hints:
      - "Look at the URL passed as the first argument to `fetch(...)`."
      - "It's a versioned API path that starts with `/api/`."
  - id: t3-boss-s2
    type: token_extraction
    prompt: |
      **Stage 2 - Read the trace.** You replayed the request with
      `Copy as cURL`, here is the exchange. What **custom request
      header** (the one that doesn't appear on a normal fetch) is
      being sent? Lowercase, header name only.

      ```text
      > POST /api/v2/tokens/refresh HTTP/2
      > Host: api.example.com
      > User-Agent: Mozilla/5.0
      > Accept: */*
      > content-type: application/json
      > x-internal-tenant: tenant-7
      > authorization: Bearer eyJhbGc...redacted
      >
      < HTTP/2 200
      < content-type: application/json
      < date: Tue, 01 Oct 2024 12:00:00 GMT
      ```
    answer_hash: "e78cc5370de41f316a0b11b84022071b758490390bf5431a103e24e105ad6b94"
    hints:
      - "Five custom-looking lowercase header names exist in the request. One starts with `x-`."
      - "It's named after a multi-tenant SaaS pattern."
  - id: t3-boss-s3
    type: short_answer
    prompt: |
      **Stage 3 - Wayback + final flag.** A CDX query for
      `example.com/api/` returned the slice below. Pick the **path**
      of the now-deleted endpoint (the one with status `410 Gone` in
      its most recent capture). Type the path exactly, lowercase,
      starting with the leading slash.

      ```json
      [
        ["urlkey","timestamp","original","mimetype","statuscode","digest","length"],
        ["com,example)/api/v2/tokens/refresh", "20240801000000", "https://api.example.com/api/v2/tokens/refresh", "application/json", "200", "AAAA1111", "256"],
        ["com,example)/api/v1/users/export",   "20240715000000", "https://api.example.com/api/v1/users/export",   "application/json", "410", "BBBB2222", "32"],
        ["com,example)/api/v2/health",         "20240901000000", "https://api.example.com/api/v2/health",         "text/plain",       "200", "CCCC3333", "8"]
      ]
      ```

      Now construct the final flag by joining your three stage tokens
      with single spaces in the order
      `<stage1> <stage2> <stage3>`. Type the flag exactly.
    answer_hash: "5569b123f3fdfa07843056bf0b87b2dc8a7a369731c7151f2e475d28ad6ed563"
    hints:
      - "Look at the row whose `statuscode` is `410`. Take the `original` URL's path component."
      - "The flag is three tokens, all lowercase, separated by single spaces."
      - "Stage 1 was a `/api/v2/...` path. Stage 2 was an `x-...` header. Stage 3 is a `/api/v1/...` path."
---

# Boss: Inside the Wire

Tier 3 was the *DevTools tier*. You learned to read live web apps the way a seasoned recon learner does: open the bundle, replay the request, walk the archive. This boss puts those reads back-to-back on a fictional target.

> **Scope reminder.** Every embedded sample uses the documentation domain `example.com` and never references a real operator. The skills you practice here you exercise against your own infra, `scanme.nmap.org`, or a target whose scope you've read.

## How a boss works

- Three stages, each with its own answer.
- Solving a stage costs no XP. Hints cost 5 XP each (or are free if you have less than 5 XP).
- The **final flag** is the concatenation of your three stage tokens with single spaces, in the documented order.
- Defeating the boss unlocks the Tier 3 cheat sheet and the gate into Tier 4.

## Briefing

You have three artifacts on a fictional API:

1. A pretty-printed slice of the production JavaScript bundle.
2. A replayed `Copy as cURL` exchange, raw.
3. A Wayback CDX slice covering `example.com/api/`.

Three artifacts, three tokens, one flag. Read each excerpt deliberately. The interesting field is rarely the flashiest one; usually it's the one that doesn't fit the rest of the row.
