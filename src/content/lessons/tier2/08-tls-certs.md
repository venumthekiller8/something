---
id: t2-l08
tier: 2
order: 3
title: TLS Certificates as Recon
difficulty: 2
xp: 75
prerequisites:
  - t2-l07
challenges:
  - id: t2-l08-c1
    type: token_extraction
    prompt: |
      Below is the X509v3 Subject Alternative Name extension printed
      by `openssl x509 -text -noout`. Pick the **second** DNS SAN
      entry and type it lowercase, exactly as printed.

      ```text
      X509v3 Subject Alternative Name:
          DNS:example.com, DNS:www.example.org, DNS:cdn.example.org, DNS:*.api.example.com
      ```
    answer_hash: "8a59b0a30caeff0f2ca1340ecc08d83864973137b4685b3507b087fb3758c7d3"
    hints:
      - "It is the second comma-separated value in the SAN list. Drop the `DNS:` prefix."
  - id: t2-l08-c2
    type: multiple_choice
    prompt: |
      What does the acronym `SAN` stand for in TLS certificates?
    options:
      - "Server Authentication Name"
      - "Subject Alternative Name"
      - "Secondary Authority Node"
      - "Single Address Network"
    answer_hash: "c840784d91f2508f30ee8dfea229234d51b1a1d061f4cd927cac008f8514e476"
    hints:
      - "Two of the four words you'll see in every cert."
---

# TLS Certificates as Recon

Every HTTPS connection starts with the server presenting a certificate. The certificate is *meant* to prove identity to the browser, but for a recon learner it's also a catalog of every name and infrastructure choice the operator has wired up. Reading certificates well is one of the highest-value skills you can develop.

## What a certificate actually is

An X.509 certificate is a signed document with two parties of interest:

- **Subject** - who the certificate is for. The legacy `Common Name` (CN) field, plus a list of `Subject Alternative Names` (SANs).
- **Issuer** - who vouched for the subject. A Certificate Authority (CA): Let's Encrypt, DigiCert, Sectigo, GTS, Amazon, etc.

It also carries a validity window (`Not Before` / `Not After`), a public key, key usage flags, and the issuer's signature.

Modern browsers ignore the CN entirely. **All names live in the SAN list.** A cert with `CN=example.com` but no matching SAN is rejected outright.

## Asking a server for its cert

`openssl s_client` opens a TLS connection and dumps everything it sees. The `-servername` flag is mandatory in the era of SNI - otherwise the server might not know which cert to send.

```bash
# Just the cert, please
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null 2>/dev/null \
  | openssl x509 -text -noout
```

Pipe the s_client output through `openssl x509 -text -noout` to render a human-readable cert. The interesting parts are:

- **Issuer** line
- **Validity** block (`Not Before`, `Not After`)
- **Subject** line (`CN=...`)
- **X509v3 Subject Alternative Name** extension

## Reading a real SAN list

A typical CDN-fronted certificate has dozens of SANs. Sanitized example:

```text
Issuer: C = US, O = DigiCert Inc, CN = DigiCert Global G2 TLS RSA SHA256 2020 CA1
Validity
    Not Before: Jan  1 00:00:00 2024 GMT
    Not After : Mar  1 23:59:59 2025 GMT
Subject: C = US, ST = California, L = Los Angeles, O = Internet Corporation for Assigned Names and Numbers, CN = www.example.org
X509v3 Subject Alternative Name:
    DNS:example.com, DNS:www.example.org, DNS:cdn.example.org, DNS:*.api.example.com
```

Five things you can immediately note:

1. The cert is from **DigiCert** with their `Global G2` intermediate. That's a paid commercial CA - pick a different mental model than "Let's Encrypt and chill."
2. It expires in early 2025. If today is mid-2025, the cert in the wild has been rotated.
3. **CN** says `www.example.org` but the SAN lists *four* names, including `example.com` and a wildcard `*.api.example.com`. The cert is being shared across multiple hostnames.
4. Wildcard `*.api.example.com` tells you they're spinning up arbitrary `*.api.example.com` subdomains under one cert. Each of those subdomains is fair game for a recon graph.
5. The Subject `O=...` field still names the org formally. Many corporate certs leak the real legal name even when WHOIS has been redacted.

## Why SANs are a goldmine

Once you've pulled the SAN list off a single server, you've often discovered hostnames that aren't in any DNS query you've tried, aren't on the public site, and aren't in any documentation. Engineers add SANs because they need TLS to terminate on the new hostname, and that need almost always precedes any public mention.

Combined with **Certificate Transparency** logs (next lesson), the SAN list across *every cert ever issued* for a domain becomes a near-complete subdomain enumerator.

## Other useful fields

| Field                              | What it tells you                                             |
|------------------------------------|---------------------------------------------------------------|
| `Issuer`                           | Which CA - sometimes specific to a hosting platform           |
| `Validity` window                  | Rotation cadence; new cert == new deploy                      |
| `Signature Algorithm`              | RSA vs ECDSA; key size                                        |
| `Public Key`                       | The actual subject public key                                 |
| `Key Usage`, `Extended Key Usage`  | Web server only? Code signing? Client auth?                   |
| `Subject Public Key Info`          | Often an ECDSA P-256 key these days                           |
| `Authority Information Access`     | The OCSP and CA-issuer URLs - they leak the CA's infra        |
| `CT Precertificate SCTs`           | Embedded Signed Certificate Timestamps - links to CT logs     |

## Practice

```bash
# Pull example.com's cert and pretty-print it
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null 2>/dev/null \
  | openssl x509 -text -noout

# Just the SAN list, one entry per line
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -ext subjectAltName

# Just the issuer and dates
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -issuer -dates

# Walk the full chain
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null 2>/dev/null \
  | grep -E '^(Certificate chain|s:|i:)'
```

If `openssl` chokes on a server, your client may not be negotiating the right TLS version. Try `-tls1_2` or `-tls1_3` explicitly.
