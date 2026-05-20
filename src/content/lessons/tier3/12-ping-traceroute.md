---
id: t3-l12
tier: 3
order: 1
title: "Network Reachability: ping and traceroute"
difficulty: 2
xp: 75
prerequisites: []
challenges:
  - id: t3-l12-c1
    type: token_extraction
    prompt: |
      Below is a sample `traceroute scanme.nmap.org` output. Hop 5
      shows a hostname (the part before the first space and IP).
      What is that hostname? Type it lowercase, exactly.

      ```text
      traceroute to scanme.nmap.org (45.33.32.156), 30 hops max, 60 byte packets
       1  192.168.1.1 (192.168.1.1)              0.51 ms   0.42 ms   0.39 ms
       2  10.0.0.1 (10.0.0.1)                    8.21 ms   8.10 ms   7.95 ms
       3  isp-edge-1.region.example.net (203.0.113.1)   12.4 ms 12.1 ms 11.9 ms
       4  isp-core-2.region.example.net (203.0.113.2)   13.1 ms 12.8 ms 12.7 ms
       5  core1.lax.example.net (203.0.113.10)   24.3 ms 24.1 ms 24.0 ms
       6  *  *  *
       7  45.33.32.156 (45.33.32.156)            29.4 ms 29.2 ms 29.0 ms
      ```
    answer_hash: "4b9c2b11bf963a12756bad2b6619147b488f6b580228f5598aa06b6a898e284c"
    hints:
      - "It's the first non-IP token on the line that starts with ` 5 `."
  - id: t3-l12-c2
    type: short_answer
    prompt: |
      What does `TTL` stand for in IP / ICMP / DNS contexts?
      Three words.
    answer_hash: "bb6579aa31e4049f0e63120542ea8506e2b500d6c19e6350a066e3c9596d996f"
    hints:
      - "It is a counter that decreases at each hop and bounds how 'long' a packet can live."
---

# Network Reachability: ping and traceroute

Before you fingerprint a service, you usually want to know whether you can *reach* the host at all and what the rough network path looks like. Two tools handle this on every Unix-like (and Windows) machine: `ping` and `traceroute`.

Both are operationally noisy. They send packets to the target. That makes them **active** recon - your IP shows up in the target's logs, possibly in their NetFlow, possibly in their IDS. Treat them like any other active probe: only against hosts that consent.

## ping

`ping` sends ICMP Echo Request packets and prints the round-trip time of each Echo Reply. It answers two simple questions:

- *Is this host reachable from where I am?*
- *What does the round-trip latency look like, roughly?*

```bash
# Default behavior (Linux/macOS): keeps pinging until you Ctrl+C
ping scanme.nmap.org

# Send 4 packets and exit
ping -c 4 scanme.nmap.org

# Output is per-packet, then a summary
```

A typical session:

```text
PING scanme.nmap.org (45.33.32.156): 56 data bytes
64 bytes from 45.33.32.156: icmp_seq=0 ttl=53 time=29.4 ms
64 bytes from 45.33.32.156: icmp_seq=1 ttl=53 time=28.9 ms
64 bytes from 45.33.32.156: icmp_seq=2 ttl=53 time=29.2 ms
64 bytes from 45.33.32.156: icmp_seq=3 ttl=53 time=29.1 ms

--- scanme.nmap.org ping statistics ---
4 packets transmitted, 4 packets received, 0.0% packet loss
round-trip min/avg/max/stddev = 28.9/29.15/29.4/0.18 ms
```

Read it like a recon person:

- The host responds. (Plenty of hosts drop ICMP. A no-response does *not* mean unreachable.)
- The TTL on the reply is 53. The default starting TTL on most Linux servers is 64. So the reply traversed about 11 hops back to you. That's a rough geographic hint.
- Round-trip is ~29 ms with very low jitter. That's a clean wired link to a well-provisioned target.

> **TTL hop math.** Common starting TTLs: 64 (Linux/macOS), 128 (Windows), 255 (most network gear). If you see `ttl=53`, the host probably started at 64 and traversed 11 hops. If you see `ttl=117`, the host probably started at 128 and traversed 11 hops. That's a rough OS guess for free.

## traceroute

`traceroute` (Linux/macOS) and `tracert` (Windows) walks the path your packets actually take, hop by hop. The mechanism is clever: it sends UDP/ICMP probes with deliberately **low TTLs**, starting at 1 and incrementing. Each router that decrements the TTL to zero responds with an ICMP Time Exceeded message - and the source IP of that message is the router itself.

```bash
# Default UDP probes
traceroute scanme.nmap.org

# Force ICMP probes (often more reliable)
sudo traceroute -I scanme.nmap.org

# Force TCP probes against port 443 (passes more firewalls)
sudo traceroute -T -p 443 scanme.nmap.org

# Quick alternative: mtr - traceroute that keeps refreshing in real time
mtr --report --report-cycles 5 scanme.nmap.org
```

A typical traceroute output looks like:

```text
traceroute to scanme.nmap.org (45.33.32.156), 30 hops max, 60 byte packets
 1  192.168.1.1 (192.168.1.1)              0.51 ms   0.42 ms   0.39 ms
 2  10.0.0.1 (10.0.0.1)                    8.21 ms   8.10 ms   7.95 ms
 3  isp-edge-1.region.example.net (203.0.113.1)   12.4 ms 12.1 ms 11.9 ms
 4  isp-core-2.region.example.net (203.0.113.2)   13.1 ms 12.8 ms 12.7 ms
 5  core1.lax.example.net (203.0.113.10)   24.3 ms 24.1 ms 24.0 ms
 6  *  *  *
 7  45.33.32.156 (45.33.32.156)            29.4 ms 29.2 ms 29.0 ms
```

What it tells you:

- Hops 1-2 are inside your own LAN/ISP.
- Hops 3-5 are inside an upstream provider's network. Each hop has a hostname that hints at the location (`lax` -> Los Angeles, often a colocation hint).
- Hop 6 is `*`. That router *exists* but doesn't reply to ICMP Time Exceeded. Many do this on purpose. It is *not* a "dead" hop - probes still pass through it.
- Hop 7 is the target.

Hostnames on intermediate hops often reveal the provider's naming convention (`core1`, `edge-2`, `border-a`, geographic codes, customer-facing labels). Whole books have been written about reading those names.

## Why hops sometimes go silent

`*  *  *` lines are the norm on long traces. Causes include:

- The router rate-limits ICMP responses (most do).
- The router has ICMP suppressed entirely.
- A firewall along the path drops Time Exceeded replies.
- The probe took a different path than the previous hop's reply.

Don't read silence as evidence of anything except that some piece of the path doesn't talk back. Use TCP-mode traceroute (`-T -p 443`) if UDP/ICMP is being filtered.

## Practice

```bash
# Pings against a host that consents to traffic
ping -c 4 scanme.nmap.org

# Traceroute the same host (UDP)
traceroute scanme.nmap.org

# Same host via TCP/443 (passes most firewalls)
sudo traceroute -T -p 443 scanme.nmap.org

# mtr - rolling traceroute, 10 cycles, then a report
mtr --report --report-cycles 10 scanme.nmap.org
```

Read every hostname on the way out. The middle of the path is often more informative than the destination.
