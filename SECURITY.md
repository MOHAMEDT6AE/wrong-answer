# Security model

This document is the threat model for **الإجابة الخاطئة / Wrong Answer**, a static page that
runs untrusted code on a public compilation service. It states what the app controls, what it
delegates, and what it deliberately does not do.

## 1. Trust boundaries

| Boundary | Inside | Outside |
| --- | --- | --- |
| Browser page | our HTML, CSS, ES modules, the user's code in memory | Compiler Explorer (`godbolt.org`) |
| Hosting | GitHub Pages static files | GitHub's infrastructure |
| Execution | none of the user's code runs here | Compiler Explorer's sandboxed runners |

The page has no server component of its own, so there is no server-side attack surface:
no API keys, no database, no session, no uploads, no admin surface.

## 2. Untrusted code execution

The product's job is to run code the app did not write. That execution is **delegated
entirely to Compiler Explorer**, a service that already isolates untrusted submissions.
Our responsibilities are the ones we can actually enforce:

- user code is never evaluated in the page (`eval`, `new Function`, WASM interpreters: none);
- the code is only ever placed in a JSON request body, never in a URL, never in the DOM as HTML;
- every response is treated as data: stderr/stdout are inserted with `textContent`;
- the DOM helper has no `innerHTML` path at all (checked by construction: `src/ui/dom.js`).

We do not claim Compiler Explorer's isolation is perfect. We do claim we add no execution
surface of our own, and that the UI tells the user their code leaves the browser before they
press run.

## 3. Data handling and retention

- Nothing is persisted: no cookies, no `localStorage`/`sessionStorage`, no IndexedDB,
  no analytics, no error reporting, no logs.
- Reloading or closing the tab loses the code, the results and the score.
- The **only** outbound data is the compilation request: source code, compiler id, flags,
  and the generated stdin.
- Retention at the third party is out of our control. The UI says this plainly
  ("متلزقش أسرار ولا كود شغل خاص") rather than implying privacy the app cannot guarantee.

## 4. Content Security Policy

`index.html` ships a meta CSP:

```
default-src 'self'; connect-src https://godbolt.org; img-src 'self' data:;
style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none';
base-uri 'none'; form-action 'none'
```

Consequences worth naming: no third-party scripts can load even if injected, no data can be
sent anywhere except Compiler Explorer, no form can post anywhere, and no plugin content can
load. `'unsafe-inline'` is limited to **styles** because the UI sets a few inline colours
from computed severity; no inline script is allowed.

## 5. Rate limiting and resource guards

Enforced in `src/config.js` and applied before any request (`src/engine/runner.js`):

| guard | value | why |
| --- | --- | --- |
| max code size | 64 KB | stops a paste from becoming a payload |
| max reference size | 64 KB | same, for the optional reference solution |
| max tests per run | 8 | bounds the work one click can cause |
| parallel executions | 3 | keeps a run short without flooding the service |
| cooldown between runs | 4 s | one tab cannot hammer the runner |
| request timeout | 45 s | a hung request fails loudly instead of forever |

These are client-side and therefore advisory against a modified client; the real rate limit
is Compiler Explorer's own. The point of the client-side guards is that the shipped page
never behaves like an accidental load generator, and that the numbers shown in the UI are
the numbers the code uses (the security panel is generated from `config.js`).

## 6. Injection and prompt-injection surface

There is **no language model in the runtime path**. Findings are derived from compiler and
interpreter output by parsers with unit tests, so there is nothing to prompt-inject and no
generated claim that could be wrong about the code.

The remaining injection risks and their handling:

- **HTML/script injection through submitted code**: the code is rendered line by line with
  `textContent`; there is no HTML parsing of user input.
- **Terminal escape injection**: Compiler Explorer colours stderr with ANSI escapes; they are
  stripped (`stripAnsi`) before display so a crafted program cannot rewrite the terminal view.
- **Log/JSON injection**: the Python harness emits a single `@@WA@@`-prefixed JSON line, and
  the parser takes the first line after that marker only, so user `print`s cannot forge a payload.

## 7. Supply chain

- Runtime dependencies: **none**. No npm package, no CDN, no analytics, no widget.
- Fonts are self-hosted (`fonts/*.woff2`), so the page makes no request to a font CDN and
  cannot be fingerprinted by one.
- The only executable code is in this repository, and the only network destination is
  Compiler Explorer.
- Dev dependencies: none required. The optional browser test uses `puppeteer-core` and is
  not part of the deployed site.

## 8. Reporting

This is a hackathon project with no production users and no stored data. If you find a
problem, open an issue on this repository with the steps to reproduce it.
