---
id: t1-l04
tier: 1
order: 4
title: Your First HTTP Request
difficulty: 1
xp: 50
prerequisites:
  - t1-l03
challenges:
  - id: t1-l04-c1
    type: token_extraction
    prompt: |
      Below is the output of `curl -I https://example.com`. What HTTP
      **status code** did the server return? Digits only.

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
      vary: Accept-Encoding
      x-cache: HIT
      content-length: 648
      ```
    answer_hash: "27badc983df1780b60c2b3fa9d3a19a00e46aac798451f0febdca52920faaddf"
    hints:
      - "It is a three-digit number on the very first line, after `HTTP/2`."
  - id: t1-l04-c2
    type: command_completion
    prompt: |
      Fill in the **single-letter** flag that makes `curl` print only
      the response **headers** (no body). The flag is shown without
      its leading dash; the answer `-X` and `X` are both accepted.
    scaffold: "curl -___ https://example.com"
    answer_hash: "de7d1b721a1e0632b7cf04edf5032c8ecffa9f9a08492152b926f1a5a7e765d7"
    accept_alts:
      - "444c8974fcf3d4d990db382d0a6ed1d69ffc4caa10da28afd7ab561fd7f27ced"
    hints:
      - "It is uppercase. Think 'just the headers, please'."
      - "The mnemonic: capital `I` for *Information about the response*."
---

# Your First HTTP Request

Once you have a name and an IP, the next question is: what does that name actually serve? HTTP is the most common answer, and the canonical way to ask is `curl`. By the end of this lesson you should be comfortable making, reading, and shaping HTTP requests from your terminal.

## What an HTTP request is

An HTTP request is plain text. A minimal request looks like this:

```text
GET / HTTP/1.1
Host: example.com
User-Agent: curl/8.5.0
Accept: */*

```

Four parts:

1. **Request line** - method, path, version (here: `GET / HTTP/1.1`).
2. **Headers** - one per line, `Name: value`, terminated by a single blank line.
3. **Blank line** - the separator between headers and body.
4. **Body** - optional, used by `POST`, `PUT`, etc.

A response has the same shape, with a status line in place of the request line:

```text
HTTP/2 200
content-type: text/html; charset=UTF-8
content-length: 648

<!doctype html>
<html>...
```

Three parts of the status line: protocol version, numeric status code, optional reason phrase. Status codes are grouped: `1xx` informational, `2xx` success, `3xx` redirect, `4xx` client error, `5xx` server error.

## Meet curl

`curl` is a command-line HTTP client. It's preinstalled almost everywhere and accepts every flag you'll ever need. The flags worth memorizing:

| Flag           | Effect                                                                  |
|----------------|-------------------------------------------------------------------------|
| `-I`           | Send a `HEAD` request - prints only response headers                    |
| `-i`           | Send a `GET` and print headers + body                                   |
| `-v`           | Verbose: print everything, including the request you sent and TLS setup |
| `-L`           | Follow `3xx` redirects to the final response                            |
| `-o file`      | Write the response body to `file` instead of stdout                     |
| `-O`           | Save with the URL's filename                                            |
| `-s`           | Silent: suppress the progress meter                                     |
| `-w 'fmt'`     | Print a custom summary after the transfer (codes, timings, sizes)       |
| `-X METHOD`    | Use a custom method (`POST`, `PUT`, `OPTIONS`, ...)                     |
| `-H 'K: V'`    | Send a custom header                                                    |
| `-d 'body'`    | Send a request body (implies `POST` unless `-X` overrides)              |
| `--resolve`    | Override DNS for one request - useful for hitting a specific origin     |

## Your first three requests

```bash
# Just the headers (no body)
curl -I https://example.com

# Headers + body, in one call
curl -i https://example.com | head -20

# The full transcript: request, response, TLS handshake
curl -v https://example.com 2>&1 | head -40
```

The first one is the workhorse. `curl -I` is the equivalent of "tell me about yourself, fast." It sends a `HEAD` request, which the server is allowed to answer with no body, and you get the status line and every response header in one shot:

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
vary: Accept-Encoding
x-cache: HIT
content-length: 648
```

We'll dissect every field in the next lesson. For now, register that the first line carries the **status code** (`200` here, meaning the server has the resource and is happy to serve it).

## The status-code-only one-liner

A common recon idiom: ask for nothing but the status code, in a script:

```bash
curl -o /dev/null -s -w '%{http_code}\n' https://example.com
# 200
```

That `200` is RFC-stable. Any HTTP/2 server that successfully serves `example.com`'s root will print exactly that, every time, forever. It's perfect for scripted health checks.

## curl vs wget

`wget` is the other ubiquitous CLI HTTP client. Two big differences:

| Feature                         | `curl`                  | `wget`                                |
|---------------------------------|-------------------------|---------------------------------------|
| Default action                  | Print to stdout         | Save to file (named after the URL)    |
| Recursive download              | No                      | Yes (`-r`, `-l`, `-np`)               |
| Method support                  | Every method            | `GET` and `POST` only by default      |
| HTTP/2, HTTP/3                  | Yes                     | HTTP/2 only via newer builds          |

For recon you want `curl`. For "mirror this whole directory tree" you want `wget`. Knowing both is one of those small skills that unlocks a lot.

## Practice

```bash
# Print just the status code of example.com
curl -o /dev/null -s -w '%{http_code}\n' https://example.com

# Print all response headers
curl -I https://example.com

# Follow any redirects and print the final URL
curl -o /dev/null -s -w '%{url_effective}\n' -L http://example.com

# Save the body to a file, suppress the progress bar
curl -s https://example.com -o /tmp/example.html

# Send a custom User-Agent
curl -I -H 'User-Agent: recon-academy/0.1' https://example.com
```

Each one of those is a tool you'll keep using for the rest of your career.
