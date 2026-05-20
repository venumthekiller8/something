---
id: t3-l17
tier: 3
order: 6
title: Wayback Machine and Historical Recon
difficulty: 3
xp: 100
prerequisites:
  - t3-l16
challenges:
  - id: t3-l17-c1
    type: token_extraction
    prompt: |
      Below is a slice of `https://web.archive.org/cdx/search/cdx?url=example.com&output=json`.
      The first row is the header; the rest are captures. What is
      the **timestamp** of the *first* capture (the second row)?
      Copy the digits exactly.

      ```json
      [
        ["urlkey","timestamp","original","mimetype","statuscode","digest","length"],
        ["com,example)/", "20140101000000", "http://example.com/",      "text/html", "200", "AAAA1111", "1024"],
        ["com,example)/", "20180601120000", "http://example.com/",      "text/html", "200", "BBBB2222", "1100"],
        ["com,example)/about", "20210315080000", "http://example.com/about", "text/html", "200", "CCCC3333", "1500"]
      ]
      ```
    answer_hash: "9da56a120a1120d52c8af3c94bb18fdbd1803a9b0f692e8e2012af40c49b348b"
    hints:
      - "It is the second column (index 1) of the second row."
      - "14 digits, year first."
  - id: t3-l17-c2
    type: short_answer
    prompt: |
      The Wayback Machine indexes individual archived versions of a URL.
      What is the everyday term for one of those archived versions?
      One word: either of the two common synonyms is accepted.
    answer_hash: "16a0eeb0791b6c92451fd284dd9f599e0a7dbe7f6ebea6e2d2d06c7f74aec112"
    accept_alts:
      - "460ee6aa3a80359181b794cc31a7185addba77626e9f719c10e3c8efb8668a1d"
    hints:
      - "Either the photography term or the verb a museum would use."
---

# Wayback Machine and Historical Recon

The Internet Archive's Wayback Machine has been crawling and storing the web since 1996. For a recon learner that's a 25-year time machine of every endpoint that was ever public, every old version of `robots.txt`, every now-deleted blog post that named a product internal to your target, every shape `/api/` ever took.

Anything that was ever indexed is, by default, still readable. That's the recon win.

## How the Wayback Machine sees the web

When their crawler visits `https://example.com/about`, it stores:

- The full response body
- The response headers
- A timestamp (`YYYYMMDDhhmmss`, UTC)
- A *digest* of the body (so identical re-captures are deduplicated)

That tuple - URL + timestamp + content - is one **capture** (a.k.a. *snapshot*). When you visit `https://web.archive.org/web/20210315080000/http://example.com/about`, you're being served capture-stamped-2021-03-15.

You can also query their **CDX index** (Capture inDeX) over HTTP to enumerate captures in bulk. That's the recon endpoint.

## The CDX API

```bash
# Every capture of example.com's apex page, in JSON
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&output=json'

# All captures whose URL starts with example.com/api/
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com/api/&matchType=prefix&output=json'

# Just the most recent capture per URL (the operator's current state per archive)
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&matchType=prefix&collapse=urlkey&output=json'
```

The JSON shape is a header row plus N data rows, all arrays:

```json
[
  ["urlkey","timestamp","original","mimetype","statuscode","digest","length"],
  ["com,example)/", "20140101000000", "http://example.com/",      "text/html", "200", "AAAA1111", "1024"],
  ["com,example)/", "20180601120000", "http://example.com/",      "text/html", "200", "BBBB2222", "1100"],
  ["com,example)/about", "20210315080000", "http://example.com/about", "text/html", "200", "CCCC3333", "1500"]
]
```

| Column      | Meaning                                                                |
|-------------|------------------------------------------------------------------------|
| `urlkey`    | A normalized SURT-form key the archive sorts by.                       |
| `timestamp` | UTC `YYYYMMDDhhmmss` of the capture.                                   |
| `original`  | The URL as it was at capture time.                                     |
| `mimetype`  | Reported MIME type.                                                    |
| `statuscode` | The HTTP status that was captured.                                    |
| `digest`    | A SHA-1-ish hash of the response body. Identical content has the same digest. |
| `length`    | Captured body length.                                                  |

## A real recon pipeline

```bash
# Every URL the archive ever saw under example.com, one per line
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&matchType=prefix&output=json' \
  | jq -r '.[1:] | .[] | .[2]' \
  | sort -u

# Every URL whose path starts with /api/
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com/api/&matchType=prefix&output=json' \
  | jq -r '.[1:] | .[] | .[2]' \
  | sort -u

# Earliest and latest capture for each URL
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&matchType=prefix&collapse=urlkey&output=json' \
  | jq -r '.[1:] | .[] | "\(.[1])  \(.[2])"' \
  | sort
```

Three reasons this is useful:

1. **Deleted endpoints persist.** A team retires `/api/v1/users/export` because it leaked too much data. The fact that it *existed* is still in CDX. You can find the old behavior, document it, and ask the team to verify the new endpoint doesn't have the same flaw.
2. **Old robots.txt entries persist.** A company's `robots.txt` from 2017 might list `/admin/legacy/` paths the team forgot about.
3. **Old subdomain references persist.** Internal subdomains often appear in archived blog posts, marketing pages, or status pages, even after the subdomain itself is taken offline.

## Reading a capture directly

Once you have a `(timestamp, original)` pair, the URL to view that exact capture is:

```text
https://web.archive.org/web/<timestamp>/<original>
```

For example: `https://web.archive.org/web/20140101000000/http://example.com/`.

Append `id_` to the timestamp (`20140101000000id_`) to get the **raw** archived response - the archive's chrome and rewrites are stripped. That's the form you want when scraping captures programmatically.

## Etiquette

- The CDX API is generous but rate-limited. Throttle your requests; cache locally.
- The Internet Archive is operated by a non-profit. Don't be the user that hammers it. `sleep 0.5` between requests is a kindness.
- Captures of authenticated content sometimes leak in. Don't act on data that was clearly never meant to be public; report what you find through the appropriate channel.

## Practice

```bash
# All captured URLs under iana.org, deduped
curl -s 'https://web.archive.org/cdx/search/cdx?url=iana.org&matchType=prefix&output=json&collapse=urlkey' \
  | jq -r '.[1:] | .[] | .[2]' \
  | sort -u \
  | head -50

# View a 2014-era capture of example.com in your browser
echo 'https://web.archive.org/web/20140101000000/http://example.com/'

# Earliest capture timestamp on record for example.com
curl -s 'https://web.archive.org/cdx/search/cdx?url=example.com&output=json&limit=1' \
  | jq -r '.[1] | .[1]'
```

The web has a long memory. Use it.
