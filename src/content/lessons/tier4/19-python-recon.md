---
id: t4-l19
tier: 4
order: 2
title: Python Recon Scripts (Standard Library)
difficulty: 4
xp: 125
prerequisites:
  - t4-l18
challenges:
  - id: t4-l19-c1
    type: multiple_choice
    prompt: |
      Which Python **standard-library** module is the canonical
      stdlib way to make HTTP requests (no third-party install)?
    options:
      - "requests"
      - "httpx"
      - "urllib.request"
      - "urlfetch"
    answer_hash: "d7b298b569114a19e3d2c8fa68eeae0cf6e1a72906040b681bd68d25081d3aeb"
    hints:
      - "It is shipped with every Python install. The popular third-party `requests` library is *not* stdlib."
  - id: t4-l19-c2
    type: short_answer
    prompt: |
      Which Python stdlib module gives you a TLS context, peer
      certificate access, and the `getpeercert()` method? Lowercase,
      one word.
    answer_hash: "dc5a2e46e9ef93ecfa28d22ce4a3bca1765a20af1e7336b70bd5cab4e5590d87"
    hints:
      - "Three letters. Same name as the protocol (sort of)."
---

# Python Recon Scripts (Standard Library)

The Python standard library is large, batteries-included, and almost always pre-installed. For recon that means you can sketch out a one-off tool in 30 lines, with zero `pip install`, on any machine that has `python3`. This lesson stays purely inside stdlib so you never need to worry about an internet connection or a virtualenv.

The stdlib modules you'll use most often:

| Module             | Job                                                                  |
|--------------------|----------------------------------------------------------------------|
| `urllib.request`   | HTTP/HTTPS client (the stdlib's `requests` analogue)                 |
| `urllib.parse`     | URL parsing and joining                                              |
| `socket`           | Raw TCP/UDP, DNS resolution                                          |
| `ssl`              | TLS context, peer certificate access                                 |
| `json`             | Parse and emit JSON                                                  |
| `argparse`         | CLI argument parsing                                                 |
| `re`               | Regex                                                                |
| `pathlib`          | File and path manipulation                                           |
| `csv`              | Read/write CSV                                                       |
| `concurrent.futures` | Bounded thread/process pools (for parallel I/O)                    |

## Pattern 1 - fetch and parse JSON

The smallest possible HTTP-and-JSON script:

```python
#!/usr/bin/env python3
"""Tiny crt.sh helper, stdlib only."""
import json
from urllib.request import urlopen, Request
from urllib.parse import quote

def crt_sh(domain: str) -> list[dict]:
    url = f"https://crt.sh/?q={quote('%.' + domain)}&output=json"
    req = Request(url, headers={"User-Agent": "recon-academy/0.1"})
    with urlopen(req, timeout=15) as r:
        return json.load(r)

if __name__ == "__main__":
    import sys
    for entry in crt_sh(sys.argv[1]):
        print(entry["name_value"])
```

Run it: `python3 ctsh.py example.com`. It does exactly what the curl + jq pipeline did in the previous lesson, and now you can mutate the output structure however you want.

## Pattern 2 - TLS cert grab via `ssl`

A real recon-grade utility: connect to a host, complete the TLS handshake, and dump the SAN list from the server's leaf certificate. No `openssl` shellouts required.

```python
#!/usr/bin/env python3
"""Print the SANs on a host's leaf TLS cert. stdlib only."""
import socket
import ssl
import sys
from typing import Iterable

def get_sans(host: str, port: int = 443, timeout: float = 5.0) -> list[str]:
    ctx = ssl.create_default_context()
    with socket.create_connection((host, port), timeout=timeout) as raw:
        with ctx.wrap_socket(raw, server_hostname=host) as tls:
            cert = tls.getpeercert()
    sans: list[str] = []
    for type_, value in cert.get("subjectAltName", ()):
        if type_ == "DNS":
            sans.append(value)
    return sans

if __name__ == "__main__":
    host = sys.argv[1]
    for s in get_sans(host):
        print(s)
```

Three details worth knowing:

1. `ssl.create_default_context()` returns a context that does proper certificate verification. Don't override it with `CERT_NONE` unless you're knowingly inspecting a self-signed cert and you understand what you're giving up.
2. `server_hostname=host` is mandatory for SNI. Without it, multi-tenant hosts will return the wrong cert.
3. `getpeercert()` returns a parsed dict only when verification succeeds. Set `binary_form=True` to get the raw DER bytes if you want to do your own parsing.

## Pattern 3 - DNS lookup via `socket`

```python
import socket

# Forward A
print(socket.gethostbyname("example.com"))

# Forward A and AAAA
infos = socket.getaddrinfo("example.com", 443, type=socket.SOCK_STREAM)
for family, _, _, _, sockaddr in infos:
    print(family, sockaddr[0])

# Reverse PTR
print(socket.gethostbyaddr("8.8.8.8"))
```

The stdlib does *not* expose record types beyond A/AAAA/PTR. If you need MX, TXT, NS, SOA - the recon-interesting types - you either:

- Shell out to `dig` (`subprocess.run`), which is fine and arguably cleanest, or
- Install `dnspython` (out-of-scope here, but trivial in a venv).

For Tier 4 stay with stdlib. Shell out to `dig` if you need real DNS.

## Pattern 4 - parallel hostname probe

```python
import concurrent.futures
import socket
from urllib.request import urlopen, Request

def head(url: str, timeout: float = 5.0) -> tuple[str, int | None]:
    try:
        req = Request(url, method="HEAD",
                      headers={"User-Agent": "recon-academy/0.1"})
        with urlopen(req, timeout=timeout) as r:
            return url, r.status
    except Exception:
        return url, None

with open("subdomains.txt") as f:
    urls = [f"https://{name.strip()}/" for name in f if name.strip()]

with concurrent.futures.ThreadPoolExecutor(max_workers=20) as pool:
    for url, status in pool.map(head, urls):
        print(f"{status or '---':>4}  {url}")
```

`ThreadPoolExecutor` is *enough* parallelism for I/O-bound recon. Don't reach for `asyncio` unless your tool already lives in an async ecosystem.

## When stdlib is not enough

- TLS certs you want to *fully* parse: `cryptography` (third-party). The stdlib's `ssl.getpeercert()` exposes a useful subset but not the full X.509 graph.
- Anything beyond A/AAAA/PTR DNS: `dnspython`.
- Parallel async at scale: `httpx` + `asyncio`.
- HTML parsing beyond regex: `lxml` or `beautifulsoup4`.

Knowing where stdlib stops keeps you from reinventing more than you need.

## Etiquette

- Set a meaningful `User-Agent` on every outbound HTTP request: `recon-academy/0.1` or your name + project. Operators read user-agent strings.
- Always set timeouts. `urlopen(req, timeout=...)` and `socket.create_connection(..., timeout=...)`.
- Throttle. Even with 20 threads, 5 requests per second per target is more than polite; 50 starts to look like an attack.

## Practice

Write a stdlib-only Python script that takes a domain on the command line and prints, in order:

1. Its A and AAAA addresses (via `socket.getaddrinfo`).
2. The HTTP status of `https://<domain>/` via `urllib.request`.
3. The leaf cert's SAN list, via `ssl`.

Time-box yourself to 30 minutes. The full thing fits in 50 lines.
