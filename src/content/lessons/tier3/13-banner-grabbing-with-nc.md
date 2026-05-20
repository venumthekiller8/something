---
id: t3-l13
tier: 3
order: 2
title: Banner Grabbing with nc
difficulty: 3
xp: 100
prerequisites:
  - t3-l12
challenges:
  - id: t3-l13-c1
    type: token_extraction
    prompt: |
      Below is a real-looking response from a `nc` banner grab.
      What HTTP status code did the server return? (digits only)

      ```
      HTTP/1.1 200 OK
      Server: nginx/1.24.0
      Date: Tue, 01 Oct 2024 12:34:56 GMT
      Content-Type: text/html; charset=UTF-8
      Connection: keep-alive
      ```
    answer_hash: "27badc983df1780b60c2b3fa9d3a19a00e46aac798451f0febdca52920faaddf"
    hints:
      - "Look at the very first line."
  - id: t3-l13-c2
    type: token_extraction
    prompt: |
      Same response. What HTTP server software is running? (just the
      product name, no version number, lowercase)

      ```
      HTTP/1.1 200 OK
      Server: nginx/1.24.0
      ```
    answer_hash: "5be1ecc7935f1dd85635d4feedaf660594030253cc97c9e9ca3819ffeac36b65"
    hints:
      - "It's the value of the `Server:` header, before the slash."
---

# Banner Grabbing with nc

`nc` (netcat) is the Swiss army knife of TCP. For recon purposes its most useful trick is **banner grabbing**: opening a raw socket to a service and reading whatever the service voluntarily prints when a client connects.

A banner is whatever the server says first. Many services - HTTP, SSH, SMTP, FTP, even some custom protocols - identify themselves to clients before the client says anything. That identification is recon material.

## A first banner: HTTP

HTTP servers don't volunteer a banner the way SSH and SMTP do, but if you send a single well-formed request line they'll respond with status + headers. That's our banner.

Try this against a host that welcomes recon traffic such as `scanme.nmap.org` (Nmap's purpose-built test server):

```bash
printf 'HEAD / HTTP/1.1\r\nHost: scanme.nmap.org\r\nConnection: close\r\n\r\n' | nc scanme.nmap.org 80
```

You'll see something like:

```text
HTTP/1.1 200 OK
Date: Tue, 01 Oct 2024 12:34:56 GMT
Server: Apache/2.4.7 (Ubuntu)
...
```

Two things you've just learned: the request was accepted (status `200`), and the server is Apache 2.4.7 on Ubuntu. Every byte of that response is information the operator chose to include.

> The `Server:` header is *advisory*. A hardened operator sets it to `nginx`, `none`, or some honeypot string. Always corroborate banners with at least one other signal (TLS cert subject, response timing, behavior under odd inputs).

## SSH and SMTP banners

These protocols actually require the server to speak first.

```bash
# SSH - the server prints its version on connect
nc scanme.nmap.org 22 < /dev/null

# SMTP (against your own mail server, please)
nc localhost 25 < /dev/null
```

Typical SSH output:

```text
SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.10
```

That single line tells you the protocol version, the implementation, and the OS package. Combined with the IP's ASN you can usually identify the hosting provider too.

## Reading the request you sent

You handcrafted that HTTP request line by line. Every byte mattered:

```text
HEAD / HTTP/1.1\r\n      <- method, path, version
Host: scanme.nmap.org\r\n <- mandatory in HTTP/1.1
Connection: close\r\n     <- ask the server to hang up
\r\n                      <- blank line ends the headers
```

Web frameworks and libraries hide all of that. `nc` does not. This is the level you need to be comfortable at when you start reading captured traffic, debugging a misbehaving CDN, or fingerprinting a non-standard service.

## Etiquette

- Banner grabbing is **active recon**. Your IP shows up in the target's logs.
- Open exactly one connection per service you actually want to fingerprint. Don't loop.
- Honor scope. `scanme.nmap.org` and your own infrastructure exist for this. Random hosts on the internet do not.

## Practice

```bash
# HTTP banner of a host that consents to scanning
printf 'HEAD / HTTP/1.1\r\nHost: scanme.nmap.org\r\nConnection: close\r\n\r\n' \
  | nc scanme.nmap.org 80

# SSH banner of the same host
nc scanme.nmap.org 22 < /dev/null

# Same request via curl, with full response (for cross-checking)
curl -sI http://scanme.nmap.org/
```

You should see the SSH version, the HTTP server, and the same response from `curl`. If the three signals disagree, that disagreement is itself information.
