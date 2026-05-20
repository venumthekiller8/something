# Tier 4 Cheat Sheet - Architect

Pipelines, methodology, ethics. Compose the previous three tiers into something reusable.

## Bash one-liners

| Tool       | Use it for                                            |
|------------|-------------------------------------------------------|
| `grep -E`  | Extended regex line filter                            |
| `grep -oE` | Print only the matching parts, one per line          |
| `awk`      | Field-aware text manipulation                         |
| `sed`      | Stream substitutions and small transforms             |
| `sort`     | Sort lines (use before `uniq`)                        |
| `uniq -c`  | Count adjacent duplicates                             |
| `sort -u`  | Sort + dedupe in one pass                             |
| `cut`      | Extract by delimited field or character range         |
| `tr`       | Translate or delete characters                        |
| `xargs`    | Lines on stdin -> command-line arguments              |
| `comm`     | Compare two sorted files                              |

Recipes:

```bash
# Distinct subdomains from a CT JSON dump
jq -r '.[].name_value' ct.json \
  | tr '[:upper:]' '[:lower:]' \
  | sed 's/^\*\.//' \
  | sort -u

# Top user agents from an Apache/Nginx access log
awk -F'"' '{print $6}' access.log | sort | uniq -c | sort -rn | head -10

# Extract every email from a pile of text
grep -oEi '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' notes.txt | tr A-Z a-z | sort -u

# Hostnames from a list of URLs
awk -F/ '{print $3}' urls.txt | sort -u

# Diff today's vs yesterday's subdomain list (only-new lines)
comm -13 <(sort yesterday.txt) <(sort today.txt)

# Strip ANSI color codes from a captured terminal session
sed 's/\x1B\[[0-9;]*m//g' session.txt
```

## Python (stdlib only)

| Module             | Purpose                                                |
|--------------------|--------------------------------------------------------|
| `urllib.request`   | HTTP client                                            |
| `urllib.parse`     | URL parsing                                            |
| `socket`           | Raw TCP/UDP, DNS A/AAAA/PTR                            |
| `ssl`              | TLS context, peer certificate                          |
| `json`             | Parse and emit JSON                                    |
| `argparse`         | CLI argument parsing                                   |
| `re`               | Regex                                                  |
| `concurrent.futures` | Bounded thread/process pools                         |

```python
# Minimal HTTP fetch with a real User-Agent and timeout
from urllib.request import urlopen, Request
req = Request("https://example.com/", headers={"User-Agent": "recon-academy/0.1"})
with urlopen(req, timeout=10) as r:
    body = r.read()

# TLS cert SAN grab
import socket, ssl
ctx = ssl.create_default_context()
with socket.create_connection(("example.com", 443), timeout=5) as raw:
    with ctx.wrap_socket(raw, server_hostname="example.com") as tls:
        cert = tls.getpeercert()
sans = [v for t, v in cert.get("subjectAltName", ()) if t == "DNS"]
```

## jq filters

| Filter              | Effect                                              |
|---------------------|-----------------------------------------------------|
| `.`                 | Identity                                            |
| `.field`            | Extract one field                                   |
| `.[]`               | Iterate an array                                    |
| `.field[]`          | Iterate an array under a field                      |
| `select(cond)`      | Keep matching elements                              |
| `map(filter)`       | Apply filter to every element                       |
| `length`            | Count elements                                      |
| `unique`            | Deduplicate                                         |
| `group_by(.field)`  | Group an array by a field                           |
| `[.[].x] \| min`    | Aggregate min                                       |
| `--arg k v`         | Inject a shell variable into the filter             |
| `-r`                | Raw output (unquoted strings)                       |

```bash
# All distinct A and AAAA values from a recon JSON dump
jq -r '.[] | select(.type == "A" or .type == "AAAA") | .value' records.json | sort -u

# Most recent CT entry (assumes entry_timestamp present)
jq -r 'sort_by(.entry_timestamp) | last | "\(.entry_timestamp)  \(.name_value)"'

# Group by record type with counts
jq 'group_by(.type) | map({type: .[0].type, count: length})'
```

## Reusable recon playbook

```
0. SCOPE - in/out assets, in/out behaviors, time window, contact
1. PASSIVE ENUMERATION - whois, dns, CT, reverse-dns, wayback, public mentions
2. SURFACE MAP - hosts -> ips -> ASNs, TLS posture, HTTP front-door
3. ACTIVE FOOTPRINTING (in scope) - HTTP method probes, well-known files, redirects, banners
4. APP-LEVEL RECON - bundle reads, API enumeration, auth flows, storage
5. HISTORICAL - wayback, old robots, old blog posts
6. NOTE & DELIVER - per-host markdown, append-only, git
```

## Ethics & legal at-a-glance

| Concept                  | One-line summary                                                 |
|--------------------------|------------------------------------------------------------------|
| Scope                    | The explicit list of authorized targets and behaviors. Read it.  |
| CFAA (US)                | Federal statute against unauthorized computer access.            |
| GDPR (EU)                | Personal-data protection. Don't collect what you don't need.     |
| Responsible disclosure   | Report privately, agree on a fix window, disclose after.         |
| security.txt (RFC 9116)  | The operator's published vulnerability-report contact.           |
| Default posture          | Passive only against unowned targets. No active probing without consent. |

## Default safe practice targets

- Your own infrastructure (anything goes)
- `example.com`, `iana.org` (documentation domains, query freely)
- `scanme.nmap.org` (Nmap's purpose-built test target)
- Public bug bounty programs whose scope you've read
- Hack The Box, TryHackMe, PortSwigger Web Security Academy
