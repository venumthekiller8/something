---
id: t4-l21
tier: 4
order: 4
title: Building a Reusable Recon Playbook
difficulty: 3
xp: 100
prerequisites:
  - t4-l20
challenges:
  - id: t4-l21-c1
    type: multiple_choice
    prompt: |
      In a well-ordered recon playbook, which phase comes **first**?
    options:
      - "Active port scanning of every host you can find."
      - "Passive enumeration before any active probing."
      - "Vulnerability fuzzing on the most public-looking endpoint."
      - "Brute-forcing the login form."
    answer_hash: "99fa5d3da920bbbd23bfbac104abe3900b1fa598a7a7376cb76da506ec37140f"
    hints:
      - "The cheapest, lowest-risk reads happen first. They cost nothing to redo."
  - id: t4-l21-c2
    type: short_answer
    prompt: |
      What is the name of the document (or section of a document)
      that lists *exactly* which targets and behaviors are
      authorized? One word.
    answer_hash: "5f161c9149882e0e10124bc5dd5c11f0fbe8ec452edd52bcec76b01e9252cb33"
    hints:
      - "Five letters. Bug bounty programs publish theirs prominently."
---

# Building a Reusable Recon Playbook

By the time you've finished Tier 4 you have **all the tools** - DNS, WHOIS, certs, HTTP, DevTools, `nc`, `bash`, `python`, `jq`, the Wayback Machine. The risk at this point isn't tools, it's discipline. Without a written playbook you'll drift, redo work you've already done, miss obvious reads, and forget what you found.

This lesson is about the *order* and the *artifacts* of a reusable recon playbook. There's no command-line content here. Read it once, write your own version, then come back to it every engagement.

## The shape of a playbook

A recon playbook is a **checklist** with three properties:

1. **Phased** - the cheapest, safest reads happen first. The progressively more invasive ones happen later, and only inside scope.
2. **Documented** - every step records what you ran, when, and what you found.
3. **Reusable** - the next engagement starts by re-running the playbook against a new target, with notes from the previous engagement informing the analysis.

The three things a playbook is **not**:

- A command dump. Commands change; the questions they answer don't.
- A novel. Bullet points and tables, not prose.
- A secret. The playbook itself is not sensitive. Share it with your team.

## A reference outline

```
0. SCOPE
   - Authorized assets (exact names, ip ranges, urls)
   - Out-of-scope (record explicitly)
   - Authorized actions (passive only? active probing? authenticated testing?)
   - Time window
   - Contact for the target

1. PASSIVE ENUMERATION
   - WHOIS / RDAP for the apex domain(s)
   - DNS: NS, A, AAAA, MX, TXT, SOA, CAA on the apex
   - Certificate Transparency: every SAN ever issued, deduped
   - Reverse DNS sweep on known IP ranges
   - Wayback Machine: every URL ever indexed, /robots.txt, /sitemap.xml history
   - Github / public dorking (only public sources)
   - Public bug bounty references, if applicable

2. SURFACE MAP
   - Hostnames -> IPs (with timestamps; record TTLs)
   - IPs -> ASNs / hosting providers
   - Sub-domain inventory (CT + crawled + wayback)
   - TLS posture: issuer, validity, SAN overlap
   - HTTP front door: status, server header, CDN signature

3. ACTIVE FOOTPRINTING (in scope only)
   - HTTP method probes (HEAD, OPTIONS) on each unique host
   - robots.txt / sitemap.xml / security.txt / .well-known/* on each host
   - Header read: server, x-powered-by, set-cookie shapes, security headers
   - Redirect chains
   - Default credentials / banner grab on non-HTTP services

4. APP-LEVEL RECON
   - SPA: bundle reads in DevTools, search across sources
   - APIs: enumerate from JS bundle, replay with curl, walk OPTIONS responses
   - Auth flows: login, password reset, MFA, SSO redirects
   - Storage: cookies, localStorage, sessionStorage, IndexedDB

5. HISTORICAL
   - Wayback CDX for /api/, /admin/, /auth/, /graphql, /v1/
   - Old robots.txt entries
   - Press releases / blog posts mentioning internal hostnames

6. NOTE & DELIVER
   - One file per host, append-only
   - Findings: severity, repro steps, suggested remediation
   - Open questions
   - Final report uses these notes verbatim
```

You can skip phases - many engagements legitimately stop at phase 2 - but you should never run them out of order without a *reason*.

## Notes are the deliverable

The single most-useful change a recon learner can make is to write things down as they happen. Every command. Every output snippet that matters. Every "huh, that's weird." Two formats that work:

**Per-host markdown.** One file per host, with sections for DNS, TLS, HTTP front door, app-level findings, historical. Append-only. Use git for history.

**Engagement journal.** A single timestamped log of "what I did and what I found, in order." Less structured but lets you grep "when did I first see that subdomain?".

You'll re-derive value from these notes for years.

## Phase ordering, justified

Why is **passive first**? Three reasons:

1. **It's free.** No traffic to the target, no rate-limit risk, no IDS triggers.
2. **It's restartable.** A passive enumeration interrupted halfway through can be resumed at any time without disturbing anyone.
3. **It scopes the active phase.** You shouldn't *start* port scanning until you know the IP ranges. You shouldn't *start* JS recon until you know the hostnames.

Why is **active before app-level**? Because you want a coarse map of which hosts are alive before you spend hours reading bundles. App-level recon is high-leverage but slow.

Why is **historical** sometimes near the end? Because old data is contextual; it's most useful once you have a current baseline to compare against.

## A working recon playbook converges

Write a draft today. Run it on `iana.org` or your own infra. Find something that surprised you. Update the playbook. Repeat. After three or four passes the playbook stabilizes - and that stable playbook becomes your professional fingerprint.

## Practice

There is no graded artifact here. The exercise is:

1. Open a blank markdown file.
2. Write your own playbook in your own words. Keep it short - one screen.
3. Pick one target you operate (your own VPS, a personal domain, a home lab service). Run the playbook end-to-end. Note what you found, what you missed, and where the playbook needed clarifying.
4. Iterate.

The act of writing it is half the lesson. The act of running it is the other half.
