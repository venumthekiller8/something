# Tier 2 Cheat Sheet - Apprentice

Records, certificates, surface mapping. All examples safe against `example.com`, `iana.org`, your own domains, and `scanme.nmap.org`.

## DNS record types - dig

| Type    | What it carries                          | Quick query                                |
|---------|------------------------------------------|--------------------------------------------|
| `A`     | IPv4 address                             | `dig +short example.com A`                 |
| `AAAA`  | IPv6 address                             | `dig +short example.com AAAA`              |
| `CNAME` | Alias to another name                    | `dig www.example.com CNAME`                |
| `MX`    | Mail exchanger (priority + host)         | `dig +short example.com MX`                |
| `NS`    | Authoritative nameservers                | `dig +short example.com NS`                |
| `SOA`   | Start of authority (admin email, serial) | `dig example.com SOA +noall +answer`       |
| `TXT`   | Free-form text (SPF, DKIM, DMARC, etc.)  | `dig +short example.com TXT`               |
| `CAA`   | Allowed certificate authorities          | `dig +short example.com CAA`               |
| `PTR`   | Reverse pointer (IP -> name)             | `dig +short -x 8.8.8.8`                    |

TXT is the messiest and richest record. SPF lives there, DMARC lives there, every SaaS verification token lives there.

## Reverse DNS

```bash
# Single reverse lookup
dig +short -x 8.8.8.8

# Reverse sweep of an IP range you operate
for o in $(seq 1 254); do
  printf '%-15s %s\n' "203.0.113.$o" "$(dig +short -x 203.0.113.$o)"
done
```

The `-x` flag handles `in-addr.arpa` / `ip6.arpa` synthesis for you.

## TLS certificates - openssl s_client

| Command                                                                     | Effect                            |
|-----------------------------------------------------------------------------|-----------------------------------|
| `openssl s_client -connect example.com:443 -servername example.com </dev/null` | Connect, dump handshake          |
| `... \| openssl x509 -text -noout`                                          | Pretty-print the leaf cert        |
| `openssl s_client ... -showcerts \| grep -E '^ s:\|^ i:'`                   | Walk the chain (subject + issuer) |
| `openssl x509 -noout -ext subjectAltName`                                   | Just the SAN list                 |
| `openssl x509 -noout -issuer -dates`                                        | Issuer + validity window          |

Fields worth reading: `Issuer`, `Validity` (`Not Before` / `Not After`), `Subject`, `X509v3 Subject Alternative Name`, `Authority Information Access`.

## Certificate Transparency

```bash
# Every cert ever issued for any subdomain of example.com
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[].name_value' \
  | tr '[:upper:]' '[:lower:]' \
  | sed 's/^\*\.//' \
  | sort -u
```

`crt.sh` is the most beginner-friendly CT front-end. Use `q=`, the `%` wildcard, and `output=json`.

## HTTP methods, OPTIONS, redirects

| Method    | When you use it                                              |
|-----------|--------------------------------------------------------------|
| `GET`     | Fetch a resource                                             |
| `HEAD`    | Same as GET, body suppressed (`curl -I`)                     |
| `OPTIONS` | "What can I do here?" - shows `Allow:` and CORS headers      |
| `POST`    | Create / trigger an action                                   |
| `PUT`     | Replace a resource                                           |
| `PATCH`   | Partial update                                               |
| `DELETE`  | Remove a resource                                            |
| `TRACE`   | Echo the request - almost always disabled                    |

```bash
# OPTIONS recon
curl -v -X OPTIONS https://example.com 2>&1 | head -25

# Follow redirects, print every status code
curl -o /dev/null -s -w '%{http_code}\n' -L http://example.com

# Print the final effective URL
curl -o /dev/null -s -w '%{url_effective}\n' -L http://example.com
```

3xx redirects you'll see: `301` permanent, `302` temporary, `307`/`308` preserve method.

## /robots.txt, /sitemap.xml, /.well-known/security.txt

```bash
# Pull all three from a target
for f in robots.txt sitemap.xml .well-known/security.txt; do
  echo "=== /$f ==="
  curl -s "https://example.com/$f" | head -20
  echo
done

# Just the Disallow lines from robots.txt, sorted
curl -s https://example.com/robots.txt | awk '/^[Dd]isallow:/' | sort -u
```

`security.txt` (RFC 9116) standardizes the `Contact:`, `Expires:`, `Acknowledgments:`, `Preferred-Languages:`, `Canonical:`, `Policy:` fields.
