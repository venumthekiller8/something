---
id: t2-l11
tier: 2
order: 6
title: "robots.txt, sitemap.xml, security.txt"
difficulty: 2
xp: 75
prerequisites:
  - t2-l10
challenges:
  - id: t2-l11-c1
    type: token_extraction
    prompt: |
      Below is a sample `https://example.com/.well-known/security.txt`.
      What is the `Contact:` email address? Type it lowercase, exactly.

      ```text
      Contact: mailto:security@example.com
      Expires: 2025-12-31T23:59:59.000Z
      Acknowledgments: https://example.com/security/thanks
      Preferred-Languages: en
      Canonical: https://example.com/.well-known/security.txt
      Policy: https://example.com/security/policy
      ```
    answer_hash: "786906db96ef646937f205d3e7398630ce2e97df5364baf31b81ef84f1386c3f"
    hints:
      - "It's the value after `Contact: mailto:`."
  - id: t2-l11-c2
    type: short_answer
    prompt: |
      What is the high-level purpose of the security.txt RFC
      (RFC 9116)? Two words. The most common phrasing is also accepted.
    answer_hash: "4b36e3102b0d127ec468eae28cd9c9fdd25893c471537ada0e6bf201b6ba0520"
    accept_alts:
      - "ded97bbe2ad0be664880f75a8d6f5fd593312d4ead43d715f44e6d07e3380d4e"
      - "b1563a7c95134d20200f5d6ea40b83afeabc39174d50b5cb3b25403cee2c9f25"
    hints:
      - "Three accepted answers, all referencing the act of telling someone about a finding."
      - "The phrase a defender uses: '___ disclosure'."
---

# robots.txt, sitemap.xml, security.txt

There are three files you should fetch from the root (or the `/.well-known/`) of every web target you encounter. Each was designed to *help* a particular kind of automated client. Read together, they're a free narrated tour of the operator's mental model of their own surface.

## robots.txt

`robots.txt` lives at `/robots.txt`. It's a plain-text directive file aimed at well-behaved web crawlers (search engines, etc.). The format is dead simple:

```text
User-agent: *
Disallow: /admin/
Disallow: /tmp/
Disallow: /private/
Allow: /admin/public-help

User-agent: GPTBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
```

Read top to bottom:

- "Any user agent: don't crawl `/admin/`, `/tmp/`, `/private/`. Except `/admin/public-help` - that one is fine."
- "GPTBot specifically: don't crawl anything."
- "By the way, my sitemap is over here."

`robots.txt` is **advisory**. A crawler can and will ignore it - obeying robots.txt is a courtesy, not a control. For recon purposes, the *content* of robots.txt is what matters. Every `Disallow:` line is the operator telling you "I have a path here that I'd rather you didn't crawl." That's exactly the path worth thinking about.

> Reading robots.txt is not a violation of anything. It's a public file the operator put on their server expressly to be read by clients. The interesting question is what they're protecting and why - the file rarely lies about its own purpose.

## sitemap.xml

`sitemap.xml` is the operator's hand-curated list of URLs they want indexed. Per the [sitemap spec](https://www.sitemaps.org), a minimal sitemap looks like:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2024-09-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://example.com/blog/2024/01/welcome</loc>
    <lastmod>2024-01-15</lastmod>
  </url>
</urlset>
```

For very large sites, sitemaps are partitioned and listed in a `sitemap-index.xml`:

```xml
<sitemapindex>
  <sitemap><loc>https://example.com/sitemap-pages.xml</loc></sitemap>
  <sitemap><loc>https://example.com/sitemap-blog.xml</loc></sitemap>
</sitemapindex>
```

Two recon uses:

1. **Inventory.** Sitemaps are the operator's own public list of the URLs they consider canonical. That's a much cleaner inventory than crawling.
2. **Cadence.** `<lastmod>` tells you which sections are updated and when. A sitemap whose blog section ticks weekly tells you which team owns content.

## security.txt

`security.txt` lives at `/.well-known/security.txt`. It is standardized in [RFC 9116](https://www.rfc-editor.org/rfc/rfc9116) and is the operator's published, machine-readable answer to the question *"how do I report a security finding to you?"*.

A real-world example, sanitized:

```text
Contact: mailto:security@example.com
Expires: 2025-12-31T23:59:59.000Z
Acknowledgments: https://example.com/security/thanks
Preferred-Languages: en
Canonical: https://example.com/.well-known/security.txt
Policy: https://example.com/security/policy
```

Field by field:

- **Contact** - one or more URIs (email, web form, sometimes a phone number) for reaching the security team.
- **Expires** - a hard deadline after which the file is considered stale. Required by the RFC.
- **Acknowledgments** - a public hall-of-fame URL.
- **Preferred-Languages** - human languages the team prefers.
- **Canonical** - the canonical URL for this file. Helps clients prove they're reading the real one.
- **Policy** - the URL of the disclosure policy.

The whole point of security.txt is to make **vulnerability disclosure** a one-step operation. A researcher finds something, fetches `/.well-known/security.txt`, sees a current `Contact`, and emails it. That's the workflow the RFC was written to support.

If a target *doesn't* have a security.txt, there's no shortcut: you have to find a real human via the company's website, LinkedIn, or - as a last resort - a public bug bounty program if they run one.

## Practice

```bash
# Fetch all three from a target you operate or from example.com
for f in robots.txt sitemap.xml .well-known/security.txt; do
  echo "=== /$f ==="
  curl -s -o - "https://example.com/$f" | head -20
  echo
done

# Just the Disallow lines, sorted
curl -s https://example.com/robots.txt | awk '/^[Dd]isallow:/' | sort -u

# Pretty-print a sitemap (XML)
curl -s https://example.com/sitemap.xml | xmllint --format - 2>/dev/null | head -40
```

A target that is missing all three is either small and unbothered, or a target that hasn't invested in a security culture. Either way, that absence is itself information.
