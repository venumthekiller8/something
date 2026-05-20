---
id: t3-l14
tier: 3
order: 3
title: "DevTools: the Network Panel"
difficulty: 3
xp: 100
prerequisites:
  - t3-l13
challenges:
  - id: t3-l14-c1
    type: multiple_choice
    prompt: |
      In Chrome / Firefox DevTools' Network panel, what does the
      **Initiator** column tell you about a request?
    options:
      - "The IP address that resolved the request."
      - "The HTTP method used for the request."
      - "The script or page that triggered the request."
      - "The CDN edge that served the request."
    answer_hash: "ce8a52e15bf73b7662910cfeea18bf6efc3214c4ec4326180fdb00ab2f0ab98b"
    hints:
      - "Think about what *initiated* the request - i.e., who caused it to fire."
  - id: t3-l14-c2
    type: short_answer
    prompt: |
      DevTools has a feature that converts a captured request into a
      runnable shell command you can paste into your terminal.
      What is that feature called? Three words, lowercase.
    answer_hash: "fbd337c0f782e3ca66b36162917912b28e8b3694550ac3ef308c8174663352c6"
    hints:
      - "Right-click a request, look at the `Copy` submenu."
      - "It produces a `curl ...` command line."
---

# DevTools: the Network Panel

Browser DevTools is the most powerful recon tool you already own. Tier 3 is the tier where we stop pretending you can fingerprint modern web apps purely from the command line - they are too JavaScript-heavy, too lazy-loading, too API-driven for that. The Network panel is your structured X-ray of every request the page makes, and the next two lessons cover the Sources and Application panels.

This lesson is platform-agnostic in the sense that the *concepts* are identical across Chromium, Firefox, and Safari. Specifics (key bindings, panel labels) follow Chromium since it has the most market share.

## Opening DevTools

| Platform           | Chromium / Edge / Brave         | Firefox                         | Safari                                                |
|--------------------|---------------------------------|---------------------------------|-------------------------------------------------------|
| Open               | `F12` or `Cmd+Opt+I`/`Ctrl+Shift+I` | Same                          | Enable in Preferences -> Advanced first; then `Cmd+Opt+I` |
| Network panel      | Click the `Network` tab         | Same                            | `Network` tab                                         |
| Preserve log       | Checkbox at top                 | Checkbox at top                 | Setting in the panel                                  |
| Disable cache      | Checkbox at top (only when DevTools is open) | Same             | Same                                                  |

**Tick `Preserve log` and `Disable cache` while DevTools is open** before you reload. Otherwise the panel forgets every request from before the reload, and the cache will mask requests you actually want to see.

## What the columns mean

You'll see something like this for every loaded request:

| Column      | What you read                                                                            |
|-------------|------------------------------------------------------------------------------------------|
| **Name**    | The URL (or the last path segment).                                                      |
| **Status**  | HTTP status code. `200`, `204`, `304`, `403`, `404`, `500`.                              |
| **Type**    | Resource type the browser inferred: `document`, `script`, `xhr`, `fetch`, `image`, `font`, `manifest`, `other`. |
| **Initiator** | Who *caused* this request. A script URL with line:col, or `Other` if user-initiated.   |
| **Size**    | Compressed bytes on the wire (and uncompressed in parens).                               |
| **Time**    | How long until the response was complete.                                                |
| **Waterfall** | Per-request timing breakdown: queue, blocked, DNS, TCP, TLS, request sent, waiting (TTFB), content download. |

The single most useful column for recon is **Initiator**, because it tells you "this request was triggered by `app.js:441:18`" - which means the URL of the request is hard-coded *somewhere* in `app.js`. Knowing which file references the URL is a direct path into the Sources panel (next lesson).

## Filters that pay rent

The Network panel's filter bar accepts substring filters and a few power filters:

| Filter                     | Effect                                                       |
|----------------------------|--------------------------------------------------------------|
| `api`                      | Only requests whose URL contains `api`                       |
| `-api`                     | Only requests whose URL does *not* contain `api`             |
| `domain:cdn.example.com`   | Only requests to that hostname                               |
| `method:POST`              | Only POST requests                                           |
| `status-code:401`          | Only 401 responses (great for auth flows)                    |
| `mime-type:application/json` | Only JSON responses                                        |
| `larger-than:50KB`         | Only responses bigger than 50 KB                             |
| `is:from-cache`            | Only cache hits                                              |

Combine filters by separating them with spaces. A typical recon workflow: load the page, switch to `Fetch/XHR` resource type, type `domain:api.example.com`, scroll the result list to see every API call.

## Reading a single request

Click any request to open the side detail pane. Tabs you'll use:

- **Headers** - request and response headers, plus `General` (URL, status, remote address).
- **Payload** - the request body, decoded for forms / JSON.
- **Preview** - the response body, rendered (JSON tree, image, text, etc.).
- **Response** - the raw response body.
- **Initiator** - the call stack that triggered the request.
- **Timing** - the waterfall breakdown for this single request.

For a recon read, **Headers** + **Initiator** + **Response** is usually enough. Headers tells you who served it and how. Initiator tells you which JavaScript code referenced it. Response tells you what the API actually returns.

## Copy as curl

The single highest-value DevTools feature for recon is hidden under right-click on any request: **`Copy` -> `Copy as cURL`** (or `Copy as fetch`, depending on your taste). It produces a complete shell command you can paste into a terminal:

```bash
curl 'https://api.example.com/v2/users?limit=20' \
  -H 'authorization: Bearer eyJhbGc...' \
  -H 'accept: application/json' \
  -H 'origin: https://app.example.com' \
  -H 'referer: https://app.example.com/' \
  --compressed
```

Now you can replay the request from your terminal, modify any header, save the response to a file, pipe it through `jq`. The browser handed you a bridge to every command-line trick you already know.

## Practice

Open a public-facing site you operate (or `https://example.com`) with DevTools open before you load it.

1. Reload with `Disable cache` ticked. How many requests fire? Which one is the document?
2. Sort by **Size**. What is the heaviest asset? Is it really needed on first load?
3. Filter to `Fetch/XHR`. Which APIs get hit?
4. Pick one request and `Copy as cURL` it. Run the command in your terminal. Does it succeed?
5. Look at the **Initiator** for one of the API calls. Which JavaScript file fires it, and from which line?

Tomorrow we walk into that JavaScript file in the Sources panel.
