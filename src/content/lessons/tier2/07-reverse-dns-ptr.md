---
id: t2-l07
tier: 2
order: 2
title: Reverse DNS and PTR Records
difficulty: 2
xp: 75
prerequisites:
  - t2-l06
challenges:
  - id: t2-l07-c1
    type: token_extraction
    prompt: |
      Below is the answer of `dig +short -x 8.8.8.8`. What is the PTR
      target the record points to? Copy it exactly as printed.

      ```text
      $ dig +short -x 8.8.8.8
      dns.google.
      ```
    answer_hash: "962eb9d0abd49965b668a1f6dee05e453ce8f6acaa77ba590c3c82cda8adb7af"
    accept_alts:
      - "026042d01ac6e8faf294ec9b5816b47f34558c59cbe3d30937ddc18e43fe1f1e"
    hints:
      - "It's the value the resolver prints, including the trailing dot if you see one. Either form is accepted."
  - id: t2-l07-c2
    type: short_answer
    prompt: |
      What does the abbreviation `PTR` stand for in DNS? One word.
    answer_hash: "1cdf95bd12e993d5aaf216f5f4ac1148b4b003ed0a253b781b25866eeaa27af3"
    hints:
      - "It is what an A record's reverse cousin technically is."
      - "If you've ever heard 'this record points at...', you've heard the word."
---

# Reverse DNS and PTR Records

Forward DNS turns names into IP addresses. **Reverse DNS** turns IP addresses back into names, and the records that do the work are called **PTR** (pointer) records. They live in a totally different zone (`in-addr.arpa` for IPv4, `ip6.arpa` for IPv6) and they are owned by whoever is allocated the IP block, not whoever owns the *forward* name.

Reverse DNS is recon gold for two reasons:

1. It tells you which IPs are *operationally* named - i.e., the operator considers them important enough to label.
2. It tells you who *manages* an IP, which is often a hosting provider or cloud account name, even when the forward name has been carefully scrubbed.

## The mechanics

For an IPv4 address `8.8.8.8`, the reverse name is `8.8.8.8.in-addr.arpa.` - octets reversed, plus the `in-addr.arpa.` suffix. For IPv6 `2606:2800:21f::1`, the reverse name nibble-reverses each hex digit and uses `ip6.arpa.`. You don't have to spell that out by hand; `dig` and friends do it for you with the `-x` flag.

```bash
dig +short -x 8.8.8.8
# dns.google.

dig -x 8.8.8.8
# expanded form: shows the synthetic in-addr.arpa name
```

Try the same with a CDN edge IP from one of your earlier `dig` outputs, or with an IP from your own VPS.

## Reading a real reverse lookup

```text
$ dig +short -x 8.8.8.8
dns.google.

$ dig -x 8.8.8.8

;; QUESTION SECTION:
;8.8.8.8.in-addr.arpa.          IN      PTR

;; ANSWER SECTION:
8.8.8.8.in-addr.arpa.   86400   IN      PTR     dns.google.
```

Notice how the answer is in a totally different zone (`8.8.8.8.in-addr.arpa.`) but resolves to a perfectly readable forward name. That asymmetry is the whole point of PTR records.

## When the forward and reverse don't agree

A small but persistent recon trick: forward and reverse DNS are independent.

- The forward name (`example.com -> A -> 93.184.215.14`) is published by whoever owns `example.com`.
- The reverse (`93.184.215.14 -> PTR -> example.com.`) is published by whoever was allocated `93.184.215.0/24`.

These are usually the same organization, but not always. A site behind a cloud load balancer might forward-resolve to the LB's CNAME but reverse-resolve to a generic `*.compute.amazonaws.com` name. That mismatch is itself a footprinting clue: it tells you which provider hosts the LB, even when the forward record is anonymized.

> **Pro tip.** Email infrastructure tends to enforce **forward-confirmed reverse DNS** (FCrDNS) - the IP's PTR must round-trip back to a forward A record on that same name, or many mail servers will refuse the connection. So mail-sending IPs almost always have clean PTRs.

## Sweeping a /24

If you want to fingerprint an IP block, a tight loop of reverse lookups is the cheapest probe there is:

```bash
# Cheap reverse sweep of a /24 - dig prints empty for missing records
for o in $(seq 1 254); do
  printf '%-15s %s\n' "192.0.2.$o" "$(dig +short -x 192.0.2.$o 2>/dev/null)"
done
```

(Use `192.0.2.0/24` only as a documentation example in tutorials - it's `TEST-NET-1` and is reserved for documentation. For real reverse sweeps, use IPs you operate.)

The pattern in the output - which IPs have PTRs, what their naming convention is (`web-prod-01.east.example.com` vs `compute-i-0a1b2c3d.aws.example.com`) - is itself a fingerprint of the operator's tooling.

## Practice

```bash
# Google's public DNS
dig +short -x 8.8.8.8
dig +short -x 8.8.4.4

# Cloudflare's public DNS
dig +short -x 1.1.1.1

# Your own home or VPS IP - what does your ISP have you tagged as?
dig +short -x $(curl -s https://api.ipify.org)
```

Read each result. Decide what it tells you about the operator. The more you do it, the faster the patterns surface.
