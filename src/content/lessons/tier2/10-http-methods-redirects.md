---
id: t2-l10
tier: 2
order: 5
title: HTTP Methods, OPTIONS, and Redirects
difficulty: 2
xp: 75
prerequisites:
  - t2-l09
challenges:
  - id: t2-l10-c1
    type: token_extraction
    prompt: |
      Below is the verbose `curl -v http://example.com` exchange.
      What URL does the `Location` header point at? Copy it exactly,
      including the trailing slash if present.

      ```text
      > GET / HTTP/1.1
      > Host: example.com
      > User-Agent: curl/8.5.0
      > Accept: */*
      >
      < HTTP/1.1 301 Moved Permanently
      < Date: Tue, 01 Oct 2024 12:00:00 GMT
      < Server: ECAcc (dcb/7F3B)
      < Location: https://www.example.com/
      < Content-Length: 0
      < Connection: keep-alive
      ```
    answer_hash: "49365e2b6b265ccba4bed01f5fa3cbcf6a028e5354d2b647f5eb37be735991c5"
    accept_alts:
      - "cdb4d88dca0bef8defe13d71624a46e7e851750a750a5467d53cb1bf273ab973"
    hints:
      - "It is the value of the `Location:` line, after the colon."
  - id: t2-l10-c2
    type: multiple_choice
    prompt: |
      What does an HTTP `301` status mean, in one sentence?
    options:
      - "Temporary redirect that may change next time."
      - "Server received the request but has no body to return."
      - "Permanent redirect to a new URL."
      - "Authentication required to access the resource."
    answer_hash: "4a993b6068a028407ffa977326bd370aa5183d1e2167e586e7851ced875b9e5e"
    hints:
      - "`301 Moved Permanently` - the reason phrase is in the name."
---

# HTTP Methods, OPTIONS, and Redirects

You already know `GET` and `HEAD`. Real apps speak a slightly larger vocabulary, and reading the *full* method support of a target is one of the cheapest fingerprints there is. This lesson covers the methods you'll see in the wild, what `OPTIONS` is good for, and how to follow redirect chains without losing your way.

## The methods you'll meet

| Method    | Semantics                                              | Body? |
|-----------|--------------------------------------------------------|-------|
| `GET`     | Read a resource. Idempotent, safe.                     | No    |
| `HEAD`    | Like `GET` but no body. Useful for health checks.      | No    |
| `OPTIONS` | "What can I do here?" - returns allowed methods, CORS. | No    |
| `POST`    | Create a resource or trigger an action. Not safe.      | Yes   |
| `PUT`     | Replace a resource at the given URL. Idempotent.       | Yes   |
| `PATCH`   | Partial update. Common in REST APIs.                   | Yes   |
| `DELETE`  | Remove a resource. Idempotent.                         | Maybe |
| `CONNECT` | Used by HTTP proxies to tunnel TLS.                    | n/a   |
| `TRACE`   | Echoes the request back. Almost always disabled.       | No    |

`curl` defaults to `GET`. Use `-X METHOD` to override. Pair `-X` with `-v` so you can see what the server did with your method choice:

```bash
curl -v -X OPTIONS https://example.com 2>&1 | head -30
```

## OPTIONS as recon

A well-behaved API will respond to `OPTIONS` with an `Allow:` header listing the supported methods, and CORS-related headers describing what cross-origin requests it accepts:

```text
HTTP/2 204
allow: GET, HEAD, OPTIONS, POST
access-control-allow-methods: GET, POST, OPTIONS
access-control-allow-origin: https://app.example.com
access-control-allow-headers: Authorization, Content-Type
access-control-max-age: 600
```

Reading that one response, you've learned:

- The endpoint accepts `POST` (so it expects to be written to).
- The browser-side caller is `https://app.example.com` (the operator's frontend).
- Authenticated requests use a bearer-style `Authorization` header.
- The server is fine with this preflight being cached for 10 minutes.

Plenty of operators *don't* implement `OPTIONS` correctly. A `405 Method Not Allowed` or a generic `200` with no `Allow` header is also informative - it tells you the team didn't write a strict gateway.

## Redirects (3xx) and the `Location` header

When a server says "this resource lives somewhere else," it returns a `3xx` status with a `Location:` header pointing at the new URL.

| Status | Meaning                                                       |
|--------|---------------------------------------------------------------|
| `301`  | Permanent redirect. Caches it forever.                        |
| `302`  | Found. Treated as temporary. Most-used historically.          |
| `303`  | See Other. Clients should switch to `GET`.                    |
| `307`  | Temporary, but **preserve the request method**.               |
| `308`  | Permanent, **preserve the request method**.                   |

A typical apex-to-www redirect:

```text
> GET / HTTP/1.1
> Host: example.com
> User-Agent: curl/8.5.0
> Accept: */*
>
< HTTP/1.1 301 Moved Permanently
< Date: Tue, 01 Oct 2024 12:00:00 GMT
< Server: ECAcc (dcb/7F3B)
< Location: https://www.example.com/
< Content-Length: 0
< Connection: keep-alive
```

The server says: "the resource you asked for lives at `https://www.example.com/`. Permanently. Do not bother me about it again."

## Following redirect chains with curl

By default `curl` does **not** follow redirects. Add `-L` to follow them, then add `-v` to print the full chain.

```bash
# Just the final URL
curl -o /dev/null -s -w '%{url_effective}\n' -L http://example.com

# Just the chain of status codes (one per hop)
curl -o /dev/null -s -w '%{http_code}\n' -L http://example.com

# Full transcript of every hop
curl -sLv http://example.com 2>&1 | grep -E '^(> GET|< HTTP|< Location)'
```

The third one is the recon classic. You'll see something like:

```text
> GET / HTTP/1.1
< HTTP/1.1 301 Moved Permanently
< Location: https://www.example.com/
> GET / HTTP/2
< HTTP/2 200
```

Two hops: HTTP -> HTTPS at the apex, and apex -> `www`. Each hop is a piece of infrastructure and an opportunity to ask "who serves *this* hop?"

## Watch out for redirect loops

Sometimes a misconfigured site will loop a redirect to itself, or two hosts will play hot-potato. `curl -L` will follow up to **50** redirects by default before giving up. Tune with `--max-redirs N`.

## Practice

```bash
# What is the apex -> www chain?
curl -sIL http://example.com | grep -i '^location:'

# OPTIONS against a real website usually returns nothing useful;
# OPTIONS against an API usually returns a banquet
curl -v -X OPTIONS https://api.github.com/ 2>&1 | head -25

# Status codes only, one per hop
curl -o /dev/null -s -w '%{http_code}\n' -L http://example.com
```

Read each chain top to bottom. Note who answered which hop.
