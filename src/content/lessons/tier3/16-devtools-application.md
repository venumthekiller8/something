---
id: t3-l16
tier: 3
order: 5
title: "DevTools: the Application Panel"
difficulty: 3
xp: 100
prerequisites:
  - t3-l15
challenges:
  - id: t3-l16-c1
    type: short_answer
    prompt: |
      A cookie marked `HttpOnly` cannot be read by what?
      One word covers it.
    answer_hash: "eda71746c01c3f465ffd02b6da15a6518e6fbc8f06f1ac525be193be5507069d"
    accept_alts:
      - "16137b5c3a70e638493deb59803145cc6d12011095da23b10f666bb23350e493"
    hints:
      - "Specifically, which language can no longer reach the cookie?"
      - "It's the language `Application -> Cookies` is itself written in."
  - id: t3-l16-c2
    type: multiple_choice
    prompt: |
      What is the effect of `SameSite=Strict` on a cookie?
    options:
      - "The cookie is encrypted at rest in the browser."
      - "It blocks the cookie on cross-site requests entirely."
      - "It expires the cookie after a single session."
      - "It restricts the cookie to HTTPS only."
    answer_hash: "4cffbaebc965e89a887c3afa344b2ee4963e3526b6c44bbdb4f394266c17de5e"
    hints:
      - "Read the flag literally: 'same site' - what does it block?"
---

# DevTools: the Application Panel

The Application panel exposes everything the page is *storing* - cookies, localStorage, sessionStorage, IndexedDB, the Cache Storage used by service workers, and the manifest declarations that turn a page into a Progressive Web App. For recon, every one of those storage backends is worth a look. They tell you how state is held, how authentication is anchored, and what the app considers worth persisting locally.

## Cookies

`Application -> Storage -> Cookies` lists every cookie scoped to the current origin (and its parent domains, depending on `Domain=` flags).

Each row shows the cookie's:

| Field        | Read it as                                                          |
|--------------|---------------------------------------------------------------------|
| **Name**     | The cookie's identifier. Often gives the framework away (`PHPSESSID`, `JSESSIONID`, `connect.sid`, `_session_id`, `__cf_bm`, `csrf-token`). |
| **Value**    | The cookie's payload. Sometimes a session token, sometimes JWT-shaped, sometimes opaque random bytes. |
| **Domain**   | Which hostname(s) the cookie is sent to.                            |
| **Path**     | Which paths the cookie is sent on.                                  |
| **Expires / Max-Age** | When the cookie disappears.                                |
| **HttpOnly** | If `true`, **JavaScript** in the page (`document.cookie`) cannot read this cookie. Defends against many XSS attacks. |
| **Secure**   | If `true`, the cookie is sent only over HTTPS.                      |
| **SameSite** | Cross-site policy: `Strict` (never sent cross-site), `Lax` (sent on top-level navigation only), `None` (always sent, requires `Secure`). |

The presence of `HttpOnly`, `Secure`, and `SameSite=Strict` (or `Lax`) flags on the *session* cookie is the single fastest read of the operator's security posture. A session cookie missing any of those is a finding worth reporting through the operator's normal disclosure channel.

> A cookie marked `HttpOnly` is invisible to `document.cookie`. So if you don't see a cookie in `Application -> Cookies` but the request *does* send it, it's HttpOnly. Open the request in the Network panel - the request's `Cookie:` header lists the full set, HttpOnly or not.

## localStorage and sessionStorage

These are key/value stores scoped to an origin, accessible from JavaScript via `window.localStorage` and `window.sessionStorage`.

```javascript
// Dump every key/value pair in localStorage
Object.entries(localStorage).forEach(([k, v]) => console.log(k, v));
```

What you'll often find:

- Feature flags
- User preferences (theme, locale, layout)
- Cached UI state (collapsed nav sections, last-viewed items)
- **Authentication tokens.** Many SPAs put their bearer/JWT into localStorage. That makes the token readable by *any* script on the page, including XSS payloads.

The "where is the auth token stored" question is one of the highest-leverage recon reads of an SPA. Cookie? Cookie + HttpOnly? localStorage? An in-memory variable that doesn't survive reload? Each choice has different implications, and the Application panel tells you in seconds.

## IndexedDB

A more structured key/value store with versioned object stores. Used by larger apps that cache real data: offline document libraries, map tiles, message databases, search indexes. Read it if the app behaves offline or feels too fast on second load - that data has to be coming from somewhere.

In Application -> IndexedDB you can browse object stores and inspect keys/values. Most apps don't put secrets here, but the *shape* of the cached data is its own architectural fingerprint.

## Cache Storage and Service Workers

Service workers can intercept network requests, cache responses, and serve them offline. `Application -> Service Workers` shows registered workers; `Application -> Cache Storage` lists caches and their cached entries.

For recon:

- A registered service worker means the app is a PWA or wants to be. Look at the worker's source in Sources for routing logic.
- Cached entries reveal which URLs the operator considered worth caching - usually static assets and a critical few API responses.

## Manifest

`Application -> Manifest` parses `manifest.json` (or `manifest.webmanifest`). Read it for:

- App name and short name (sometimes more revealing than the public branding)
- Theme colors and icons (sometimes leak design system names)
- `start_url` (where the app actually starts; sometimes points into a subdomain)
- `scope` (which URLs the manifest claims)
- Related apps (Android/iOS package names, `play_store_id`)

## Practice

Open a site you operate, or any consenting target.

1. In Cookies, identify the session cookie. Note its `HttpOnly`, `Secure`, and `SameSite` flags. Anything missing?
2. In localStorage, dump every key. Anything that looks like a token?
3. In sessionStorage, same.
4. Is there a registered service worker? If yes, open its source from `Application -> Service Workers -> Source`. Read the fetch handler.
5. Read the manifest. Anything in `start_url` or `scope` that the public site doesn't link to?

Cookies and storage are the operator's choices, made visible. Read them deliberately.
