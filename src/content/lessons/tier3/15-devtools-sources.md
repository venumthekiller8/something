---
id: t3-l15
tier: 3
order: 4
title: "DevTools: the Sources Panel"
difficulty: 3
xp: 100
prerequisites:
  - t3-l14
challenges:
  - id: t3-l15-c1
    type: short_answer
    prompt: |
      A `*.js.map` file linked from a production bundle exposes
      something that the operator probably did *not* mean to ship.
      What does a source map make available to anyone with DevTools?
      A short answer like "original source code" works.
    answer_hash: "8cf0bf9553c65c49f6926f03ac35c796e2e832e3df0cc1b3ca1d2889aa905896"
    accept_alts:
      - "b0d53120c55b93bffc848af37834822952eb44d4628fb813ec3b9abdfc8f0842"
    hints:
      - "Source maps reverse the *minification* of a bundle - they reveal what?"
      - "Hint: the words 'original' and 'source' both appear in the answer."
  - id: t3-l15-c2
    type: short_answer
    prompt: |
      A bundle named `app.min.js` typically references its source map
      via a comment or HTTP header pointing at a sibling file. What is
      the typical file extension for that source map? Include the
      leading dot.
    answer_hash: "55a0cb5d23da338b6dd9ea0085a4fce09a460fab9b00eaa23fb25c81f522b1a0"
    accept_alts:
      - "0ba7ae6757c7fa781356af60c1f098a70f8217b8b363db1b4c45a2a632bd6dd8"
    hints:
      - "It's the `.js` source's filename, with `.map` appended."
---

# DevTools: the Sources Panel

The Sources panel is where every script the page loaded actually lives. For modern apps that's a few small entry points (`index-abc123.js`) plus a few hundred KB of bundled JavaScript - usually minified into a single line per chunk, with variable names like `e`, `t`, and `n`. Reading minified bundles is its own skill, and `Sources` is where you do it.

## What you see

When you open Sources you'll see a tree of "files" on the left. The top-level groups are usually:

| Group                | Contents                                                                  |
|----------------------|---------------------------------------------------------------------------|
| **Page**             | Files referenced by the loaded HTML, organized by origin                  |
| **Filesystem**       | Local files mapped via Workspaces (advanced; rarely needed for recon)     |
| **Overrides**        | Files you've replaced with a local edit                                   |
| **Content Scripts**  | Code injected by browser extensions                                       |
| **Snippets**         | DevTools snippets you've saved                                            |

Under `Page` you'll see one entry per origin (`example.com`, `cdn.example.com`, `analytics.example.net`, ...) and underneath each, the actual files: HTML, `.js`, `.css`, `.json`, fonts, etc.

## The pretty printer ({}) button

Bottom-left of the editor, there's a `{}` button. Click it on any minified file and DevTools reformats it: line breaks, indentation, readable structure. Variable names stay mangled - the bundler ate them - but at least you can scroll the file like real code.

```text
// Before pretty-print
function _0xabcd(t,e){return t.split("").reverse().join("")+e.toUpperCase()}

// After pretty-print
function _0xabcd(t, e) {
  return t.split("").reverse().join("") + e.toUpperCase();
}
```

It looks small. It's the difference between "this is impossible to read" and "I can scan this for an API URL."

## Source maps

Many production builds ship a sibling file called something like `app.min.js.map`. That's a **source map** - a JSON file that tells the browser how every byte of the minified bundle maps back to the **original source code** before bundling and minification. The original sources include:

- TypeScript (or JSX, or Vue SFC, or Svelte) files in their pre-compiled form
- Original variable names
- Original comments (sometimes)
- Sometimes even the project's directory layout

If you load a page and DevTools picks up the source map, the Sources tree gains a new section (sometimes labeled `webpack://` or `vite://`) with the *original* source tree under it. You can read the un-minified TypeScript directly. Comments. Variable names. Imports. All of it.

A typical reference at the bottom of a bundle:

```javascript
// older convention - inline comment
//# sourceMappingURL=app.min.js.map
```

Or via HTTP header:

```text
SourceMap: app.min.js.map
```

When a team ships source maps to production by accident (very common), the Sources panel becomes the operator's full pre-bundled codebase, in the browser, for any visitor.

> **Pro tip.** Even when a bundle says `sourceMappingURL=app.min.js.map`, the team may have removed the `.map` file from the deploy. Ask explicitly: `curl -sI https://cdn.example.com/static/js/app.min.js.map`. A `200` means the map is live; a `403` or `404` means it isn't.

## Search across all loaded sources

`Cmd+Opt+F` (`Ctrl+Shift+F` on Linux/Windows) opens a global search box that grep-walks every script the page has loaded. This is the single highest-leverage feature in the panel.

Searches that pay rent:

- `api/` - find API base paths
- `apiKey`, `apiToken`, `Authorization` - hard-coded credentials
- `secret`, `private`, `internal`
- `DEBUG`, `__DEV__`, `localhost`
- `console.log` (left-over diagnostics)
- Leftover task markers in comments (`// to-do`, `// fix-me`)
- regex like `[A-Za-z0-9_]{32,}` to surface long opaque strings

Plenty of teams ship absolutely-meant-to-be-server-side credentials in their browser bundle, by mistake. The Sources global search will surface them in seconds. **Reporting them privately and waiting for a fix** is what an ethical recon learner does.

## Breakpoints and runtime inspection

Sources also lets you set **breakpoints** - line, conditional, XHR/fetch breakpoints, DOM mutation breakpoints, exception breakpoints. For recon this is overkill 90% of the time, but a single line breakpoint inside a function that fires `fetch('/api/...')` lets you intercept the request, dump its arguments, and step through the call stack.

For static recon you mostly want to *read*. The `console` is enough to poke values:

```javascript
// In the Console tab, after the page has loaded:
window.__INITIAL_STATE__   // many SPAs hang state on window
document.cookie            // visible non-HttpOnly cookies
performance.getEntriesByType('resource').map(r => r.name)  // every URL fetched
```

## Practice

Load a public site you operate (or any site that explicitly welcomes recon, e.g., a public bug bounty target whose scope you've read).

1. Open Sources. Identify the entry-point JS file. Pretty-print it.
2. Search across all sources for `api/`. List every distinct path you find.
3. Search for `Authorization`. Anything hard-coded?
4. Look for a sibling `.js.map` file. Try to fetch it: `curl -sI https://example.com/static/js/app.min.js.map`. Does it 200?
5. If yes - and it's your own infra - in the Sources tree, find the un-minified version of one component. Skim a function.

You're doing JS recon. The skill scales: most modern web apps live and die in the bundle, and reading bundles well is unreasonably effective.
