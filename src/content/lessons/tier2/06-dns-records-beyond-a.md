---
id: t2-l06
tier: 2
order: 1
title: DNS Records Beyond A
difficulty: 2
xp: 75
prerequisites: []
challenges:
  - id: t2-l06-c1
    type: multiple_choice
    prompt: "Which DNS record type is commonly used to publish SPF, DKIM, DMARC, and domain-verification strings?"
    options:
      - "A"
      - "MX"
      - "TXT"
      - "PTR"
    answer_hash: "486b9a6fc855abf48847e9639f3c090855c6aafdc22a13b10e3244c37f03d3e0"
    hints:
      - "It is literally a *text* record."
  - id: t2-l06-c2
    type: command_completion
    prompt: "Fill in the blank to ask dig for the mail-routing record of example.com."
    scaffold: "dig +short example.com ___"
    answer_hash: "d7f890c4f72a3d49b69870b2dc2850c698e7b841eb2dd7cd21e4de551a29f4c4"
    hints:
      - "Mail eXchanger."
---

# DNS Records Beyond A

Once you've done a basic `dig example.com` you've seen the **A** record - the IP address. DNS, though, is a key/value store with many *types* of values. Each type encodes a different aspect of an organization's public surface, and recon people read them like a developer reads `package.json`.

## The records you'll actually use

| Type    | What it says                                                | Why it matters for recon                                          |
|---------|-------------------------------------------------------------|-------------------------------------------------------------------|
| `A`     | IPv4 address                                                | Where the name resolves on the network                            |
| `AAAA`  | IPv6 address                                                | Same, but v6 - sometimes points to different infrastructure       |
| `CNAME` | Alias to another name                                       | Tells you the *real* host - often a CDN or SaaS vendor            |
| `MX`    | Mail exchanger                                              | Reveals the email provider (Google, M365, Proofpoint, self-hosted)|
| `NS`    | Authoritative nameservers                                   | Tells you who runs DNS for them (Cloudflare, Route53, in-house)   |
| `SOA`   | Start of authority                                          | Admin email + zone serial - useful for change-tracking            |
| `TXT`   | Free-form text                                              | SPF, DKIM, DMARC, domain ownership proofs, miscellaneous notes    |
| `PTR`   | Reverse pointer (IP -> name)                                | Covered in the next lesson                                        |
| `CAA`   | Which CAs are allowed to issue certs                        | Hints at certificate vendor relationships                         |

You can ask `dig` for any of these. The general form is:

```bash
dig +short <name> <TYPE>
```

A few worked examples (run on `iana.org` or your own domain - both are fair targets):

```bash
# Mail providers
dig +short iana.org MX

# Nameservers
dig +short iana.org NS

# All TXT records (SPF, DKIM tokens, verification strings...)
dig +short iana.org TXT

# Start of Authority - includes the admin contact
dig iana.org SOA +noall +answer
```

## Reading TXT records

TXT records are the messiest and richest of the lot. A typical large org's TXT bundle looks like:

```text
"v=spf1 include:_spf.google.com ~all"
"google-site-verification=abc123..."
"MS=ms12345678"
"facebook-domain-verification=..."
"_globalsign-domain-verification=..."
"v=DMARC1; p=reject; rua=mailto:dmarc@example.com"
```

Each line is a fingerprint. SPF tells you which infrastructure they trust to send mail. DMARC tells you their reporting address. The verification strings tell you which third-party SaaS products they have set up. None of this is private - the whole point of these records is that anyone can read them - but assembling them into a vendor map is recon gold.

> Pro tip: when something tells you "publish a TXT record at `_acme-challenge.your-domain`", you've just learned how Let's Encrypt's DNS-01 challenge works.

## When the answer is `CNAME`

If you `dig` a hostname and get back a CNAME, the chain is *incomplete*. You usually want the resolved final IP too:

```bash
dig www.example.com         # may show CNAME -> example.com -> A 93.184.215.14
dig +short www.example.com  # follows the chain quietly
```

Recognizing CNAME targets is how you spot SaaS in use:

| If the CNAME ends in...      | The vendor is probably...                    |
|------------------------------|----------------------------------------------|
| `cloudfront.net`             | AWS CloudFront                               |
| `azureedge.net`              | Azure Front Door / CDN                       |
| `r.shopifyapp.com`           | Shopify                                      |
| `ghs.googlehosted.com`       | Google Workspace mapped domain               |
| `pages.github.com`           | GitHub Pages                                 |
| `herokudns.com`              | Heroku                                       |

## Practice

Run these against `iana.org` (which explicitly exists for protocol-level documentation and is fine to query) and against your own domain if you have one:

```bash
dig +short iana.org A
dig +short iana.org AAAA
dig +short iana.org NS
dig +short iana.org MX
dig +short iana.org TXT
dig iana.org SOA +noall +answer
```

Notice how each record type tells a slightly different story. The art of recon is keeping all those stories open in your head at once.
