---
id: t1-l05
tier: 1
order: 5
title: HTTP Headers Tell Stories
difficulty: 2
xp: 75
prerequisites:
  - t1-l04
challenges:
  - id: t1-l05-c1
    type: short_answer
    prompt: |
      Name **one** HTTP response header that frequently leaks the
      target's tech stack (web server brand, app framework, or
      intermediate proxy). One word or one canonical header name.
    answer_hash: "b3eacd33433b31b5252351032c9b3e7a2e7aa7738d5decdf0dd6c62680853c06"
    accept_alts:
      - "20f89910b6830e9942d79972818934898b2ef188d25f401a67effd62d5f76035"
      - "4d327af41f96c23c6b13c8c80e1591babd241b29e61fb64f1c0ea480f3d666bc"
    hints:
      - "The header that names the HTTP server software is the obvious one."
      - "The framework hint header starts with `X-`."
  - id: t1-l05-c2
    type: multiple_choice
    prompt: |
      What does an `HSTS` (`Strict-Transport-Security`) response
      header do, in one sentence?
    options:
      - "It tells the browser to disable JavaScript on the page."
      - "It tells browsers to use HTTPS only for this host for a defined duration."
      - "It signs the response so the browser can verify integrity."
      - "It tells the browser to cache the response forever."
    answer_hash: "f2f34b4a7c68a9d9611a4a7575cf367ff8d9718770ea754126596d221ef4c8c3"
    hints:
      - "The acronym stands for HTTP Strict *Transport Security*. Transport == TLS."
---

# HTTP Headers Tell Stories

Every HTTP response carries headers - small `Name: value` lines whose entire purpose is to *describe* the response, the server, the connection, and the client's permissions. Treat each one as a small confession from the operator.

## A real header dump

Here's `curl -I https://example.com` again, captured for analysis:

```text
HTTP/2 200
content-encoding: gzip
accept-ranges: bytes
age: 0
cache-control: max-age=604800
content-type: text/html; charset=UTF-8
date: Tue, 01 Oct 2024 12:00:00 GMT
etag: "3147526947+gzip+ident"
expires: Tue, 08 Oct 2024 12:00:00 GMT
last-modified: Thu, 17 Oct 2019 07:18:26 GMT
server: ECS (dcb/7F3B)
strict-transport-security: max-age=31536000; includeSubDomains
vary: Accept-Encoding
x-cache: HIT
content-length: 648
```

Read it like a recon person. Every header is either telling you about the resource, the server, the cache layer, or the security posture.

## Headers that fingerprint the stack

| Header              | What it usually reveals                                       |
|---------------------|---------------------------------------------------------------|
| `Server`            | The HTTP server brand (often `nginx`, `Apache`, `Microsoft-IIS`, `cloudflare`) and sometimes its exact version |
| `X-Powered-By`      | The application framework (`PHP/8.1.2`, `Express`, `ASP.NET`) |
| `Via`               | Intermediate proxies and CDNs                                 |
| `X-AspNet-Version`  | Confirms ASP.NET, exact build                                 |
| `X-Drupal-Cache`    | Drupal CMS                                                    |
| `X-Generator`       | Often a CMS like Drupal or a static-site generator            |
| `X-Cache`, `X-Served-By`, `X-Amz-Cf-Id`, `CF-Ray`, `Fastly-Debug-*` | The CDN / edge stack |

A hardened operator strips or rewrites these. A typical operator leaves them set to defaults. The fact that they're set to defaults is itself the signal.

> **Pro tip.** When `Server` says `nginx` but `CF-Ray` is also present, you're behind Cloudflare in front of an nginx origin. The cleanest way to confirm is to hit the origin directly via `curl --resolve`, if the origin IP is known.

## Headers about the resource

| Header                | Means                                                                |
|-----------------------|----------------------------------------------------------------------|
| `Content-Type`        | MIME type of the body. `text/html`, `application/json`, etc.         |
| `Content-Length`      | Body size in bytes (compressed if compression is in play)            |
| `Content-Encoding`    | The compression algorithm: `gzip`, `br`, etc.                        |
| `ETag`                | Opaque resource version - changes when the resource changes          |
| `Last-Modified`       | Wall-clock timestamp of the last edit                                |
| `Accept-Ranges`       | Whether range requests are supported (`bytes` is normal)             |
| `Vary`                | Which request headers cause a different response (cache key inputs)  |

`ETag` and `Last-Modified` are useful for change detection. Polling them is cheap and lets you notice when a target redeploys.

## Cookies as recon

```text
set-cookie: PHPSESSID=abc...; path=/; HttpOnly
set-cookie: __cf_bm=...; path=/; expires=Tue, 01-Oct-24 12:30:00 GMT; HttpOnly; Secure; SameSite=None
```

Cookie names give the framework away (`PHPSESSID`, `JSESSIONID`, `connect.sid`, `__cf_bm`, `_session_id`). The flags `HttpOnly`, `Secure`, and `SameSite` are the tactical security posture - we'll dissect each in Tier 3.

## Security-posture headers

These are the ones a defender deliberately sets. Their *presence* tells you the operator cares; their *exact values* tell you exactly how much.

| Header                          | Purpose                                                                                  |
|---------------------------------|------------------------------------------------------------------------------------------|
| `Strict-Transport-Security`     | HSTS. Forces HTTPS for the host for `max-age` seconds.                                   |
| `Content-Security-Policy`       | CSP. Restricts where scripts, styles, frames, images, etc. can come from.                |
| `X-Frame-Options`               | Anti-clickjacking. `DENY` or `SAMEORIGIN`.                                               |
| `X-Content-Type-Options`        | `nosniff` - browser must trust the declared `Content-Type`.                              |
| `Referrer-Policy`               | How much of the URL to include in the `Referer` header on outbound nav.                  |
| `Permissions-Policy`            | Which browser features (camera, mic, geolocation, ...) the page may use.                 |
| `Cross-Origin-*-Policy`         | Origin isolation primitives for Spectre-class mitigations.                               |

A CSP is the most informative single header you'll ever read. It typically lists the entire allowlist of domains the operator depends on - their CDN, their analytics, their fonts, their image host, their feature flag service, sometimes even their internal API hostnames. Read every CSP you encounter.

## Reading time and freshness

```text
date: Tue, 01 Oct 2024 12:00:00 GMT
age: 0
cache-control: max-age=604800
expires: Tue, 08 Oct 2024 12:00:00 GMT
```

`Date` is when the response was assembled. `Age` is how long ago, in seconds, this response was first generated by the *origin* - so non-zero `Age` always implies a cache hit somewhere upstream. `Cache-Control` and `Expires` together describe how long the response is allowed to stay cached.

A target with `Age: 86399` and `max-age: 86400` is serving you a CDN response that's about to be purged - you'll see a fresh `Age: 0` next request.

## Practice

```bash
# Headers of example.com
curl -sI https://example.com

# Headers of iana.org (different stack, totally different cast of characters)
curl -sI https://www.iana.org

# Verbose - show the request *you* sent and the response, in full
curl -sv https://example.com 2>&1 | head -60

# Just the security posture, one per line (GNU grep)
curl -sI https://example.com | grep -iE 'strict-transport|content-security|x-frame|x-content-type|referrer-policy|permissions-policy'
```

Read every header. Even the boring ones. Especially the boring ones.
