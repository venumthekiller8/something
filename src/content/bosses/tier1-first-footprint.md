---
id: t1-boss
tier: 1
order: 99
title: "Boss: First Footprint"
kind: boss
difficulty: 5
xp: 200
prerequisites: []
challenges:
  - id: t1-boss-s1
    type: short_answer
    prompt: |
      **Stage 1 - DNS.** A learner asks DNS for the name `example.com`
      and wants only its IPv4 address. Which one-letter DNS record
      *type* will `dig` ask for in `dig +short example.com <TYPE>`?

      Answer with the record type code. The single uppercase letter
      is fine, but `A record` works too.
    answer_hash: "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb"
    accept_alts:
      - "9b700ce8298dbf0750b1d83f36b0733424d6fcce95f86bc5a456b5eb0296697e"
    hints:
      - "It is the very first thing you learn in DNS."
      - "One letter. The first letter of the alphabet."
  - id: t1-boss-s2
    type: token_extraction
    prompt: |
      **Stage 2 - WHOIS.** Below is a (lightly trimmed) excerpt from
      `whois iana.org`. Extract the *organization* name as a single
      lowercase word.

      ```text
      Domain Name: IANA.ORG
      Registry Domain ID: ...
      Registrar: ...
      Registrant Organization: IANA
      Registrant State/Province: CA
      Registrant Country: US
      Name Server: A.IANA-SERVERS.NET
      Name Server: B.IANA-SERVERS.NET
      ```
    answer_hash: "665f157b92fe14b8e90249c6ccf1dc9b605ed0670f5cf23d571cb6678ea5068c"
    hints:
      - "Look at the `Registrant Organization` line."
      - "Lowercase, four letters."
  - id: t1-boss-s3
    type: short_answer
    prompt: |
      **Stage 3 - HTTP + final flag.** You ran:

      ```bash
      curl -sI https://example.com
      ```

      and the first line of the response was:

      ```text
      HTTP/2 200
      ```

      Construct the final flag by joining your three stage answers
      together with single spaces in the order
      `<stage1> <stage2> <status-code>`. Example shape (not the real
      flag): `X yyyy 999`.

      Type the flag exactly.
    answer_hash: "e4b8969cde08cfa282902c8f35222570399c367bc046bfc19b5f23802c63ccd4"
    hints:
      - "Stage 1 was a single uppercase letter."
      - "Stage 2 was a four-letter lowercase organization name."
      - "Stage 3 status code is in the curl output above."
---

# Boss: First Footprint

This is your first boss. It combines everything Tier 1 covered: a DNS lookup, a WHOIS read, and a raw HTTP probe. You will solve three stages and assemble the final flag from their answers.

> **Scope reminder.** All three stages reference `example.com` and `iana.org`. Both domains are explicitly intended for documentation and protocol use. They are safe practice targets. Do not run any of this against a live operator's infrastructure without their consent.

## How a boss puzzle works

- Each stage has its own answer. Solving a stage advances you to the next.
- The **final flag** is built from your stage answers, joined with single spaces in the documented order.
- Hints cost 5 XP each (or are free if you have less than 5 XP), and are revealed one at a time.
- The boss is "defeated" the moment all stages are solved. That unlocks the Tier 1 cheat sheet and the gate into Tier 2.

## Briefing

You have been asked to produce a one-line *first-footprint* report on a target domain. Your colleague has been firefighting all morning and only has time to glance at the answer. They want exactly:

```
<DNS-record-type-for-IPv4> <whois-organization> <HTTP-status-code>
```

Three tokens, separated by single spaces. Your job is to mint each token from the right tool, then concatenate.

Solve each stage in order. The hints are there if you get stuck.
