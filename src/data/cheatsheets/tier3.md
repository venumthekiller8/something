# Tier 3 Cheat Sheet - Operator

Reachability, banners, browsers, history. Practice on `scanme.nmap.org`, your own infrastructure, and consenting bug bounty targets.

## Reachability - ping, traceroute, mtr

| Command                                                  | Effect                                          |
|----------------------------------------------------------|-------------------------------------------------|
| `ping -c 4 scanme.nmap.org`                              | 4 ICMP echo requests, then summary              |
| `traceroute scanme.nmap.org`                             | UDP path trace (default)                        |
| `sudo traceroute -I scanme.nmap.org`                     | ICMP path trace (often more reliable)           |
| `sudo traceroute -T -p 443 scanme.nmap.org`              | TCP trace via port 443 - passes most firewalls  |
| `mtr --report --report-cycles 5 scanme.nmap.org`         | Rolling traceroute, 5 cycles, report at end     |

Reading TTL on the *response*: `ttl=53` likely means the host started at 64 and traversed 11 hops back. Common starting TTLs: 64 (Linux/macOS), 128 (Windows), 255 (network gear).

## Banner grabbing - nc

```bash
# HTTP banner via a hand-rolled HEAD request
printf 'HEAD / HTTP/1.1\r\nHost: scanme.nmap.org\r\nConnection: close\r\n\r\n' \
  | nc scanme.nmap.org 80

# SSH banner - server speaks first
nc scanme.nmap.org 22 < /dev/null

# SMTP banner (against your own mail server)
nc localhost 25 < /dev/null
```

`nc` flags worth knowing:

| Flag    | Effect                                                       |
|---------|--------------------------------------------------------------|
| `-v`    | Verbose                                                      |
| `-z`    | Zero-I/O - just probe whether the port is open               |
| `-w N`  | Timeout after N seconds                                      |
| `-u`    | UDP                                                          |
| `-l`    | Listen mode (server side)                                    |

## Browser DevTools - Network panel

Open with `F12` (Chromium / Firefox) or `Cmd+Opt+I`. Tick **Preserve log** and **Disable cache** before reloading.

| Filter                        | Effect                                                |
|-------------------------------|-------------------------------------------------------|
| `api`                         | Substring match                                       |
| `-api`                        | Negative substring match                              |
| `domain:cdn.example.com`      | Only this hostname                                    |
| `method:POST`                 | Only POST requests                                    |
| `status-code:401`             | Only 401 responses                                    |
| `mime-type:application/json`  | Only JSON responses                                   |
| `larger-than:50KB`            | Only responses bigger than 50 KB                      |
| `is:from-cache`               | Only cache hits                                       |

The single highest-value action: right-click a request -> **Copy** -> **Copy as cURL**.

## Browser DevTools - Sources panel

- `{}` button = pretty-print a minified bundle.
- `Cmd/Ctrl + Opt/Shift + F` = global search across every loaded source.
- Source maps (`*.js.map`) recover original source code, original variable names, sometimes comments.
- Search terms that pay rent: `api/`, `apiKey`, `Authorization`, `secret`, `internal`, `__DEV__`, `console.log`.

## Browser DevTools - Application panel

| Storage              | Read it for                                                  |
|----------------------|--------------------------------------------------------------|
| Cookies              | Session cookie name (framework hint), `HttpOnly` / `Secure` / `SameSite` flags |
| localStorage         | Auth tokens (if any), feature flags, cached UI state          |
| sessionStorage       | Tab-scoped state                                              |
| IndexedDB            | Structured cached data - shape-of-data fingerprint            |
| Cache Storage        | Service worker caches                                         |
| Manifest             | App name, scope, start_url, related apps                      |
| Service Workers      | Source URL of any registered worker                           |

`HttpOnly` cookies are not visible to JavaScript (`document.cookie`) - to confirm one is set, look at the `Cookie:` header on a request in the Network panel.

## Wayback Machine - CDX API

```bash
# Every URL ever captured under example.com
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&matchType=prefix&output=json' \
  | jq -r '.[1:] | .[] | .[2]' \
  | sort -u

# Only paths under /api/
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com/api/&matchType=prefix&output=json' \
  | jq -r '.[1:] | .[] | "\(.[1])  \(.[4])  \(.[2])"'

# View a specific capture in your browser
echo 'https://web.archive.org/web/20140101000000/http://example.com/'

# Raw archived response (no chrome, no rewrites): append `id_` to the timestamp
echo 'https://web.archive.org/web/20140101000000id_/http://example.com/'
```

CDX columns: `urlkey, timestamp, original, mimetype, statuscode, digest, length`.
