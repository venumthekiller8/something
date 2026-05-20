# Tier 1 Cheat Sheet - Initiate

First-contact recon: DNS, WHOIS, HTTP basics. Every example below is safe against `example.com`, `iana.org`, or your own infrastructure.

## DNS - dig, nslookup, host

| Command                                              | Does                                              |
|------------------------------------------------------|---------------------------------------------------|
| `dig example.com`                                    | Full A-record query, with full `dig` output       |
| `dig +short example.com`                             | Just the answer values                            |
| `dig +noall +answer example.com`                     | Just the ANSWER section, one record per line      |
| `dig example.com AAAA`                               | IPv6 lookup                                       |
| `dig example.com NS`                                 | Authoritative nameservers                         |
| `dig @1.1.1.1 example.com`                           | Force a specific resolver                         |
| `dig @a.iana-servers.net example.com`                | Ask the authoritative server directly             |
| `nslookup example.com`                               | Simple, ubiquitous alternative to `dig`           |
| `host example.com`                                   | Most concise: name + type + value, one per line   |

Reading the answer columns: `name  TTL  class  type  rdata`.

## WHOIS

| Command                                              | Does                                              |
|------------------------------------------------------|---------------------------------------------------|
| `whois example.com`                                  | Full WHOIS record (often re-routed via the registrar's server) |
| `whois example.com \| head -30`                      | Trim to the headline fields                       |
| `whois -h whois.markmonitor.com example.com`         | Query a specific WHOIS server directly            |
| `whois 8.8.8.8`                                      | IP-block WHOIS (handled by ARIN / RIPE / APNIC)   |
| `curl -s 'https://rdap.iana.org/domain/example.com'` | RDAP - the JSON-shaped successor                  |

Key fields: `Domain Name`, `Registrar`, `Creation/Updated/Expiry Date`, `Domain Status`, `Name Server`, `DNSSEC`.

## HTTP - curl

| Flag      | Effect                                                                    |
|-----------|---------------------------------------------------------------------------|
| `-I`      | Send HEAD - print only response headers                                   |
| `-i`      | GET - print headers + body                                                |
| `-v`      | Verbose: show request, response, TLS handshake                            |
| `-L`      | Follow redirects                                                          |
| `-o file` | Write body to file (use `-o /dev/null` to discard)                        |
| `-O`      | Save with the URL's filename                                              |
| `-s`      | Silent: hide progress bar                                                 |
| `-w fmt`  | Print custom summary after transfer (codes, timings, sizes)               |
| `-X M`    | Use a custom method (`POST`, `PUT`, `OPTIONS`, ...)                       |
| `-H 'K:V'`| Send a custom request header                                              |
| `--resolve` | Override DNS for a single request                                       |

Useful one-liners:

```bash
# Status code only
curl -o /dev/null -s -w '%{http_code}\n' https://example.com

# Final URL after redirects
curl -o /dev/null -s -w '%{url_effective}\n' -L http://example.com

# Just the response headers
curl -sI https://example.com
```

## HTTP headers worth reading

| Header                          | Tells you                                       |
|---------------------------------|-------------------------------------------------|
| `Server`                        | The HTTP server brand and sometimes version     |
| `X-Powered-By`                  | App framework (PHP, Express, ASP.NET, ...)      |
| `Via`, `CF-Ray`, `X-Cache`      | CDN / proxy stack                               |
| `Set-Cookie`                    | Session cookie names hint at the framework      |
| `Strict-Transport-Security`     | HSTS - HTTPS-only enforcement                   |
| `Content-Security-Policy`       | CSP - the operator's allowlist of dependencies  |
| `X-Frame-Options`               | Clickjacking posture                            |
| `Referrer-Policy`               | Outbound referrer leakage policy                |
| `ETag`, `Last-Modified`         | Resource version - poll for change detection    |

## Practice targets

- `example.com` (IANA documentation domain)
- `iana.org` (the registry)
- `scanme.nmap.org` (Nmap's purpose-built test server)
- Your own VPS, home lab, or registered domain
