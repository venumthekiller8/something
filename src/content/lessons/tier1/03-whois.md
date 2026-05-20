---
id: t1-l03
tier: 1
order: 3
title: "WHOIS: Who Owns This?"
difficulty: 1
xp: 50
prerequisites:
  - t1-l02
challenges:
  - id: t1-l03-c1
    type: token_extraction
    prompt: |
      Below is a sanitized excerpt from a `whois example.com` query.
      What is the **registrar** name? Answer with one lowercase word
      (drop ", Inc." or similar suffixes).

      ```text
      Domain Name: EXAMPLE.COM
      Registry Domain ID: 2336799_DOMAIN_COM-VRSN
      Registrar WHOIS Server: whois.markmonitor.com
      Registrar URL: http://www.markmonitor.com
      Updated Date: 2024-08-14T07:01:31Z
      Creation Date: 1995-08-14T04:00:00Z
      Registry Expiry Date: 2025-08-13T04:00:00Z
      Registrar: MarkMonitor Inc.
      Registrar IANA ID: 292
      Registrar Abuse Contact Email: abusecomplaints@markmonitor.com
      ```
    answer_hash: "0eaea9a1cb6d19c7e77275e36985680733bbe9d0e806999338186f5d6b53481f"
    accept_alts:
      - "06a2e77f79914b0faaeec366ca421873e9e974515c7ccf3ee7b97f1d7853e098"
    hints:
      - "Look at the line that starts with `Registrar:` (not `Registrar URL` or `Registrar IANA ID`)."
      - "The brand name is one word, eight letters, capital M then capital M in the middle."
  - id: t1-l03-c2
    type: multiple_choice
    prompt: |
      A learner runs a WHOIS query, sees an old admin email, contacts
      that person, and they reply that they left the company two years
      ago. How fresh is WHOIS data, in general?
    options:
      - "Real-time - it reflects the live registrar database to the second."
      - "Updated nightly across all registrars on a fixed schedule."
      - "It depends on registrar caching - data is rarely real-time."
      - "It is always at least 30 days behind, by RFC."
    answer_hash: "a59b01dc2808a8792542cb72c67e75cda088cd9478ad52aa349ec73278faec37"
    hints:
      - "WHOIS is a federated system; each registrar updates on its own cadence."
---

# WHOIS: Who Owns This?

WHOIS is a query/response protocol for looking up the registration metadata of an internet resource - most commonly a domain, sometimes an IP block or an Autonomous System Number (ASN). When the modern internet was being stitched together in the 1980s, you needed a phone book to figure out who to email when something broke. WHOIS was that phone book.

It still is, sort of. The data is messier today, but the question it answers is the same: **who is responsible for this name?**

## Registries vs registrars

Two roles, often confused:

| Role          | What they do                                                                                  | Examples                              |
|---------------|-----------------------------------------------------------------------------------------------|---------------------------------------|
| **Registry**  | Operates a top-level domain (TLD). Holds the master database for everything under that TLD.   | Verisign (.com, .net), PIR (.org)     |
| **Registrar** | Sells domains to end users. Pushes records up to the registry and answers WHOIS for them.     | MarkMonitor, GoDaddy, Cloudflare, Namecheap |

When you `whois example.com`, your client first asks the *registry* WHOIS server (`whois.verisign-grs.com` for `.com`), which replies with a thin record - including a pointer at the *registrar's* WHOIS server. Your client then queries the registrar for the full details. That two-step flow is what's known as **thin WHOIS**.

Some TLDs (like `.org`, `.info`, most ccTLDs) skip the redirection and serve the full record directly from the registry. That's **thick WHOIS**.

You don't have to know the difference to read the output. You do have to know it to explain why the same query against `example.com` and `example.org` returns subtly different shapes.

## A real-ish WHOIS read

A trimmed `whois example.com` looks like this:

```text
Domain Name: EXAMPLE.COM
Registry Domain ID: 2336799_DOMAIN_COM-VRSN
Registrar WHOIS Server: whois.markmonitor.com
Registrar URL: http://www.markmonitor.com
Updated Date: 2024-08-14T07:01:31Z
Creation Date: 1995-08-14T04:00:00Z
Registry Expiry Date: 2025-08-13T04:00:00Z
Registrar: MarkMonitor Inc.
Registrar IANA ID: 292
Registrar Abuse Contact Email: abusecomplaints@markmonitor.com
Domain Status: clientTransferProhibited
Name Server: A.IANA-SERVERS.NET
Name Server: B.IANA-SERVERS.NET
DNSSEC: signedDelegation
```

Key fields:

- **Domain Name** - the queried name, normalized to upper case.
- **Creation Date / Updated Date / Expiry Date** - the lifecycle markers. A registration created in 1995 is mature; one created two weeks ago is suspicious.
- **Registrar** - which registrar holds the contract. Different registrars have different abuse-handling cultures.
- **Registrar Abuse Contact Email** - where to send takedown / abuse reports.
- **Domain Status** - flags like `clientTransferProhibited` (the owner has locked the domain against transfer).
- **Name Server** - the same NS records you saw in DNS, now visible from the registration side too.
- **DNSSEC** - whether the zone is signed.

## What WHOIS used to show, and what it hides today

Pre-2018 WHOIS records typically included the full **Registrant** contact: name, organization, email, phone number, postal address. Three things changed that:

1. **GDPR** (2018) - personal data of EU registrants was redacted by default; many registrars went further and redacted everyone.
2. **ICANN's Temp Spec, then RDAP** - replaced parts of WHOIS with a structured JSON protocol that has its own access tiers.
3. **Privacy proxy services** - registrars increasingly default to publishing their own contact info instead of yours.

So a modern record shows you organizational hints (the registrar, the abuse address, the nameservers) but rarely a real human name. That's a feature, not a bug.

## How fresh is WHOIS data?

It depends. The registrar receives changes from the customer, then propagates to the registry, which updates the WHOIS responder it operates (or that the registrar operates). Update cadences vary. A practical rule:

> **Treat WHOIS data as a reasonably accurate snapshot, not as a live feed.**

A name registered yesterday may show up in WHOIS within minutes. A change to the abuse contact email may take hours. An admin who left the company a year ago may still be listed - the field was never cleaned up, because nobody re-ran the registration form.

## RDAP - the JSON-shaped successor

RDAP is the modern, JSON-based replacement for WHOIS. Same data model, but structured and queryable over HTTP:

```bash
# Find the right RDAP server for a TLD via IANA's bootstrap registry
curl -s 'https://rdap.iana.org/domain/example.com' | head -40
```

RDAP isn't displacing WHOIS as fast as anyone hoped, but it's the future. Learn to read both.

## Practice

```bash
# A canonical query against the documentation domain
whois example.com | head -30

# Same against IANA itself - run by ICANN, instructive output
whois iana.org | head -40

# IP-block WHOIS uses different servers (ARIN, RIPE, APNIC, ...)
whois 8.8.8.8 | head -20
```

If your `whois` client doesn't follow the registrar redirect on its own, try `whois -h whois.markmonitor.com example.com` to query the registrar's responder directly.
