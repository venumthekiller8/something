---
id: t4-boss
tier: 4
order: 99
title: "Boss: Pipeline Master"
kind: boss
difficulty: 5
xp: 350
prerequisites: []
challenges:
  - id: t4-boss-s1
    type: token_extraction
    prompt: |
      **Stage 1 - jq + bash.** A teammate dumped a `dig +short
      example.com TXT` to a file and ran:

      ```bash
      jq -r '.[]' txt.json | grep '^v=spf1'
      ```

      Output:

      ```text
      v=spf1 include:_spf.example.net ~all
      ```

      The full SPF record (the **whole** matched line) is your stage-1
      token. Type it lowercase, exactly as printed.
    answer_hash: "d590b4eb6ee2dd42ee5e3219f130a23e15a28ae36f5ea9a68fe0cfbc6ccdd26e"
    hints:
      - "Copy the full line from the `Output:` block. It begins with `v=spf1` and ends with `~all`."
  - id: t4-boss-s2
    type: token_extraction
    prompt: |
      **Stage 2 - Python TLS grab.** You ran the Python script from
      Lesson 19 against `example.com:443` and printed the cert
      issuer's organization. Output:

      ```text
      issuer: C=US, O=Let's Encrypt, CN=R3
      not_before: 2024-09-01
      not_after:  2024-12-01
      ```

      Type the **issuer organization name** lowercase, with the
      apostrophe in `Let's` left in place. Two words.
    answer_hash: "4e3e473fc940caccf3197e9a0f1d1c39dfd38a3c60b40503105f881ed87d8e91"
    hints:
      - "Look at the value after `O=` on the issuer line."
      - "Lowercase, with the apostrophe."
  - id: t4-boss-s3
    type: short_answer
    prompt: |
      **Stage 3 - Bash pipeline + final flag.** Given a list of
      hostname-to-IP pairs in `host_ips.txt` (whitespace-delimited),
      you ran:

      ```bash
      awk '$1 ~ /\.example\.net$/ {print $2}' host_ips.txt | sort -u
      ```

      The pipeline produced exactly one IP:

      ```text
      203.0.113.42
      ```

      That IP is your stage-3 token.

      Now construct the final flag by joining your three stage tokens
      together with single spaces in the order
      `<stage1> <stage2> <stage3>`. Type the flag exactly.
    answer_hash: "2526aa969a4ab48b744d85ec1454f365729fbf8bbfdb512bba8749118b7c9f3d"
    hints:
      - "Stage 1 was the full `v=spf1 ...` line. Stage 2 was a two-word issuer org with an apostrophe. Stage 3 is a single dotted-decimal IP."
      - "Three tokens, single spaces between them."
---

# Boss: Pipeline Master

Tier 4 was about scale. You learned bash one-liners, stdlib Python, `jq`, and how to pull all of them into a reusable methodology. This boss asks you to compose those skills: read a `jq` slice, read a Python TLS grab, read a bash pipeline, and assemble the answer.

> **Scope reminder.** All embedded outputs are fictional, generated against documentation domains and reserved IP space. Do not transplant the commands against operators that haven't authorized you.

## How a boss works

- Three stages, each with its own answer.
- Solving a stage costs no XP. Hints cost 5 XP each (or are free if you have less than 5 XP).
- The **final flag** is the concatenation of your three stage tokens with single spaces, in the documented order.
- Defeating this boss combined with the previous three unlocks the Tier 4 cheat sheet **and** the capstone.

## Briefing

You have three artifacts:

1. A `jq` + `grep` slice of a DNS TXT dump.
2. A Python TLS issuer dump (from a stdlib script you wrote in Lesson 19).
3. A bash one-liner that filtered a host-IP table.

Three artifacts, three tokens, one flag. Read each artifact carefully; the answer is *exactly* what the matched output prints, verbatim, lowercased.
