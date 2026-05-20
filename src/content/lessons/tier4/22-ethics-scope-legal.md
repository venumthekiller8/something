---
id: t4-l22
tier: 4
order: 5
title: Ethics, Scope, and Legal Frameworks
difficulty: 3
xp: 100
prerequisites:
  - t4-l21
challenges:
  - id: t4-l22-c1
    type: multiple_choice
    prompt: |
      In a security engagement, what does **scope** define?
    options:
      - "The hours of day during which testing is permitted only."
      - "The list of approved tooling and software versions."
      - "The explicit list of authorized targets and behaviors."
      - "The communication cadence for status updates."
    answer_hash: "c17fc3201076e0d3b0926116a0a52f8199a77fd8fe18432b88a1918eabac90c6"
    hints:
      - "Scope is *what is permitted*. Not when, not which tools, not how often you check in."
  - id: t4-l22-c2
    type: short_answer
    prompt: |
      What is the common name for the practice of reporting a
      vulnerability privately to the operator first, then optionally
      disclosing publicly after a fix is released? Two words.
    answer_hash: "ded97bbe2ad0be664880f75a8d6f5fd593312d4ead43d715f44e6d07e3380d4e"
    accept_alts:
      - "b1563a7c95134d20200f5d6ea40b83afeabc39174d50b5cb3b25403cee2c9f25"
    hints:
      - "Two common phrasings: 'responsible' or 'coordinated' before the noun."
---

# Ethics, Scope, and Legal Frameworks

This is the last lesson before the capstone. Read it twice. The technical skills you've learned in Tiers 1-4 are powerful and broadly transferable; the discipline that surrounds them is what makes the difference between a useful security professional and a liability.

This lesson is layperson-level. None of it is legal advice. When in doubt, ask a lawyer who knows the jurisdiction in question.

## The core principle

> **Acting on someone else's systems without authorization is the line.**

Every framework below - laws, programs, policies - is a different way of formalizing that line. The *information* that recon surfaces is, by design, public. *Acting* on what you find against an unauthorized target is the part that gets people in trouble.

## Scope

Scope is the explicit list of authorized targets and behaviors. It is the most important paragraph of any engagement document. Bug bounty programs publish theirs in detail; pentest engagements include them in the statement of work; even your own home-lab work has an implicit scope ("things I own").

A typical scope spells out:

- **In-scope assets**: exact domains, subdomains, IP ranges, applications.
- **Out-of-scope assets**: explicit exclusions (third-party services, marketing sites, employee email).
- **In-scope behaviors**: passive recon? active probing? authenticated testing? credential stuffing? social engineering?
- **Out-of-scope behaviors**: DoS, automated scanners, social engineering of staff, physical access, data destruction.
- **Time window**: when testing is allowed.
- **Contact channel**: where to send findings, where to escalate emergencies.

If something isn't in scope, treat it as *out of scope*. "It looked open" is not consent. The default is no.

## Why staying in scope is non-negotiable

Beyond the legal exposure (covered below), scope-creep is the fastest way to:

- **Burn the engagement.** A team that finds you outside scope cancels the test mid-flight.
- **Burn the relationship.** The operator no longer trusts your team for the next engagement.
- **Burn the platform.** Bug bounty platforms ban researchers who repeatedly violate scope.

Discipline scales. Talent without discipline gets one engagement.

## CFAA (US, layperson summary)

The **Computer Fraud and Abuse Act** is the U.S. federal statute that criminalizes accessing a "protected computer" without authorization, or in excess of authorized access. The history is messy and the case law is still evolving (notably the Supreme Court's *Van Buren* decision narrowed "exceeds authorized access" in 2021), but for an everyday recon learner the working summary is:

- Touching infrastructure that has not authorized you is a federal-level concern in the U.S.
- "Authorization" can be implicit (a public website is implicitly authorized to be browsed) but **active probing**, **credential testing**, and **automated scanning** are not within that implicit license.
- Documenting "I did this for research / education" is not a defense.

The practical rule: only run active probes against targets that **explicitly** authorize them.

## GDPR (EU, layperson summary)

The **General Data Protection Regulation** governs personal data of EU residents. For a recon learner the relevant pieces are:

- **WHOIS / RDAP redaction.** Most personal contact data is now redacted in EU registrar records by default. Don't paste residual personal data into a public report.
- **Storing data you collect.** If your notes contain identifiable EU residents (names, emails, IPs that map to individuals), you have data-protection obligations. The simplest mitigation: don't collect what you don't need.
- **Lawful basis.** Even with consent, you must have a lawful basis for processing personal data. Authorized testing is usually framed as "legitimate interests" or covered by contract.

The practical rule: collect what's needed, store it briefly, and prefer redacting over keeping.

## Responsible (a.k.a. coordinated) disclosure

The convention - now codified in ISO/IEC 29147 and many bug bounty rulebooks - is:

1. The researcher reports a vulnerability **privately** to the operator.
2. The operator acknowledges the report, typically within 24-72 hours.
3. The operator and researcher negotiate a **remediation timeline** (often 90 days, sometimes shorter, sometimes longer).
4. The fix ships.
5. **After** the fix ships (or after the agreed window if the operator doesn't ship), the researcher may disclose publicly.

Acting outside this convention - publishing details before a fix, demanding payment, threatening disclosure - is what separates research from extortion. Don't.

For finding-with-no-known-contact: send to the address in `/.well-known/security.txt` if it exists. If it doesn't, look for a security email on the company's website, then their abuse contact, then a public bug bounty platform if they participate. As a last resort: report to a national CSIRT (e.g., CERT/CC).

## Other frameworks worth knowing exist

- **PCI DSS** - payment card data. If you're testing systems that touch payments, the operator may be subject to PCI requirements that constrain your testing.
- **HIPAA** (U.S.) - protected health information. If you encounter PHI, even by accident, stop and report to the operator.
- **SOC 2** - security/availability/confidentiality controls. Operators with SOC 2 reports may have specific testing windows or third-party requirements.
- **NIST SP 800-115** - the U.S. federal *technical guide* to information security testing. Useful as a reference for "what does a structured test look like."

You don't need to memorize any of these. You do need to know they exist, so when an operator references one you can ask the right follow-up.

## A summary table

| If your target is...                              | Your default posture is...                                            |
|---------------------------------------------------|-----------------------------------------------------------------------|
| Your own infrastructure                           | Anything goes; document for your own training notes.                  |
| `example.com`, `iana.org`, `scanme.nmap.org`      | Anything within the documented intent of the host.                    |
| A public bug bounty target with a published scope | Strict adherence to scope. Read it before every session.              |
| A pentest with a written SOW                      | Strict adherence to SOW. When in doubt, ask the customer's contact.   |
| A consenting friend's home lab                    | Anything they've explicitly OK'd, in writing or in chat. Capture it.  |
| Anything else                                     | Passive only. No active probing. Move on if you can't get consent.    |

## A note on the freedom-of-information framing

Recon Academy's tone is intentionally **non-gatekeeping**: knowing how to read public infrastructure is a baseline skill, and we want it freely available. That posture *coexists* with the discipline above. The two aren't in tension:

- *Information* about public infrastructure is, by design, public.
- *Acting on systems* you don't have permission to act on is not OK, regardless of how much information you have.

Hold both ideas at once. That's the recon learner's job.

## Practice

There's nothing to type into a terminal here. The exercise is:

1. Pick one bug bounty program you're curious about. Read its **scope** page from top to bottom. Identify three things explicitly out of scope.
2. Write, in your own words, a one-paragraph description of what you would and would not do on that target.
3. If you have a personal site or home lab, write its implicit scope: what you'd be OK with someone else doing, what you wouldn't.

Now, the capstone is unlocked the moment all four boss puzzles are defeated. Onward.
