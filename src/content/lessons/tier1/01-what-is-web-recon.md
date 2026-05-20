---
id: t1-l01
tier: 1
order: 1
title: What is Web Recon?
difficulty: 1
xp: 50
prerequisites: []
challenges:
  - id: t1-l01-c1
    type: multiple_choice
    prompt: "Which best describes *passive* reconnaissance?"
    options:
      - "Sending crafted traffic to a target until it reveals something"
      - "Observing publicly available data without contacting the target"
      - "Brute-forcing a login page"
      - "Running a port scan against an IP range"
    answer_hash: "8b833eb3fe2e2c09dbc541c292e94fe35b453e651727e970f7e49fa8e8d566c4"
    hints:
      - "Think about what the word *passive* implies. What is the target *not* observing?"
      - "Passive recon never touches the target's infrastructure."
  - id: t1-l01-c2
    type: short_answer
    prompt: "One word: the kind of recon that does NOT contact the target is called ____ recon."
    answer_hash: "a7f1d7bc2124decc0ebf54768f7eba0d097f04e0961ded92c4b13caf6211228d"
    accept_alts:
      - "c04622ec25f0ecf1c184cffd06850f434bc5012ab38a41e74b3e437f5d5221bc"
    hints:
      - "Antonym of *active*."
---

# What is Web Recon?

**Reconnaissance** (or *recon*) is the process of gathering information about a system, organization, or network *before* doing anything else with it. On the public web, recon is mostly about reading: looking at what a target has voluntarily put out into the world, then assembling those scraps into a mental map.

Recon is not exotic. Every developer who has ever pasted a URL into [crt.sh](https://crt.sh) to figure out which subdomains a teammate spun up, or run `dig +short example.com` to debug a DNS issue, has done recon. The same techniques used by an attacker on day one of an engagement are also used by site reliability engineers, blue teams, journalists verifying sources, and curious learners.

> Information about public infrastructure is, by design, public. Knowing how to *find* it is a skill - not a transgression.

## Passive vs. active

The single most important distinction in recon is **passive vs. active**.

| Mode      | Sends traffic to the target? | Examples                                                                 |
|-----------|------------------------------|--------------------------------------------------------------------------|
| Passive   | No                           | WHOIS lookups, DNS queries against authoritative servers, certificate transparency logs, search engines, Wayback Machine |
| Active    | Yes                          | `curl https://example.com`, `nmap`, banner grabbing, fuzzing             |

Even some "passive" sources (e.g., DNS) involve queries to *infrastructure*, but they don't touch the target's own servers. Active recon is anything where the target's own logs would record your visit.

## Why this matters - scope and ethics

Recon at scale is a superpower. Like any superpower it comes with rules.

- Practice on **infrastructure that has invited you in**: your own boxes, [example.com](https://example.com), [scanme.nmap.org](https://scanme.nmap.org), public bug bounty scopes you've read carefully, or training platforms like Hack The Box, TryHackMe, and PortSwigger Web Security Academy.
- Stay **inside scope**. A bug bounty program lists exact domains and behaviors. A box outside that list is not a target, no matter how interesting it looks.
- **Document as you go**. Recon without notes is just browsing.
- The information itself isn't the issue. *Acting on someone else's systems without authorization is.*

## What you'll do in Tier 1

In this tier you'll learn:

1. The two questions every recon session starts with: *what name is this?* and *who controls it?*
2. How DNS turns names into numbers (and back).
3. How WHOIS surfaces ownership metadata.
4. How to make a raw HTTP request with `curl` and read the response yourself.
5. How HTTP headers leak surprisingly useful intelligence.

By the end of Tier 1 you'll be able to fingerprint a public website using nothing but tools that already ship on your laptop.

## Quick demo

Open a terminal anywhere and try this on a host that explicitly welcomes recon traffic:

```bash
# Ask DNS who example.com is
dig +short example.com

# Ask WHOIS who registered iana.org
whois iana.org | head -20

# Make a raw HTTP request and just look at the headers
curl -sI https://example.com
```

You did recon. That's it. The rest of this academy is depth, vocabulary, and methodology.
