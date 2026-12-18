# الإجابة الخاطئة — Wrong Answer

**Paste a competitive-programming solution. Get the input that breaks it, the line it dies on, and the variable values at that moment.**

Live: **https://mohamedt6ae.github.io/wrong-answer/**

Built for the ICPC community at [BATU ICPC JudgeCraft 2026](https://judgecraft.batechu.com/).

---

## The problem this solves

Every ICPC team knows the loop: submit, get `Wrong answer on test 7`, then spend forty
minutes guessing. The judge tells you *that* you failed and never *where*. Tools that
"review your code" answer with opinions, and an opinion cannot be re-run.

This tool answers with evidence. It generates edge-case inputs from the shape of the
problem, runs your program on them for real, and reports the first input that breaks it
together with the line, the reason, and (in Python) the variable values at that moment.

The one sentence the whole project stands on:

> **We don't tell you your code is wrong. We hand you the input that breaks it.**

That is an engineering decision, not a slogan: **the verdict comes from execution, never
from a model.** Every finding in the UI carries the test that produced it. If the tool
cannot break your code, it says so instead of inventing a bug.

## What a run does

1. **Read the input shape from the code.** Eight shapes are recognised from how the
   solution reads stdin (`cin >> n` + a loop, `while (t--)`, `cin >> n >> q`,
   `list(map(int, input().split()))`, …). A pasted sample input overrides the guess. If
   neither is conclusive the tool says `unknown` and asks for a sample instead of guessing.
2. **Build a deterministic battery of edge inputs.** Maximum values with a small `n`,
   the smallest possible case, negatives, duplicates, `n = 0` (only when the statement
   allows it), an oversized case for complexity, and for multi-test input the same case
   twice to catch state that is not reset between test cases.
3. **Compile and execute for real** on [Compiler Explorer](https://godbolt.org): gcc 13.2
   with `-fsanitize=address,undefined`, or CPython 3.15 under a tracing harness.
4. **Report only what the run produced**: score, findings, the failing line with code
   context, the input that broke it (copyable), and the full table of tests that ran.

## Architecture

No framework, no build step, no dependencies. ES modules served straight from GitHub Pages.

```
index.html                  shell: CSP, fonts, one module script
src/
  config.js                 compilers, scoring weights, enforced guards  ← everything tunable
  state.js                  the single in-memory state object
  main.js                   wiring only: state in, DOM out
  engine/                   pure logic, no DOM, unit-tested in Node
    shape.js                input-shape inference from the code
    limits.js               constraint parsing from a pasted statement
    tests.js                deterministic edge-case generator
    runner.js               the only network call (Compiler Explorer client)
    diagnose.js             sanitizer / traceback → line + reason + fix
    harness.js              the Python tracing harness
    plan.js                 one run: tests → executions → findings
    scoring.js              the score, and nothing but the score
  ui/                       rendering
    dom.js  editor.js  results.js  panels.js
  styles/app.css
tests/
  engine.test.mjs           23 unit tests (node --test)
  e2e.mjs                   optional browser smoke test (puppeteer-core)
docs/
  demo-script.md            the timed demo video shot list
```

**Data flow:** `editor → shape + limits → tests → runner (×N, 3 lanes) → evaluate → findings → score → UI`.
The engine never imports the UI, so `npm test` runs the whole pipeline against a fake
runner with no browser and no network.

## How execution and tracing actually work

**C++** is compiled with `-O1 -g -fsanitize=address,undefined -std=c++17` and executed.
Line numbers come from the sanitizer's own prefix (`/app/example.cpp:11:9: runtime error: …`).
UBSan *recovers* and the process can still exit 0, so a zero exit code is not treated as a
clean run: stderr is scanned for `runtime error:` and `AddressSanitizer` on every result.
Compile errors take the line from the compiler's structured `tag.line`, not from a regex
over the message.

**Python** cannot be instrumented by flags, so the source is base64-encoded into a harness
that installs `sys.settrace`. The harness records the last executed line numbers, catches
the exception, walks the traceback to the deepest frame belonging to the user's file, and
reports that line plus up to ten locals of the frame that was alive when it raised. The
program's own behaviour is untouched: same stdin, same stdout, no re-execution.

**Honest limit:** C++ has no line-by-line trace here (that would need gdb-level control of
the runner). The line comes from the sanitizer. The UI says so in the panel where a user
would expect a trace, instead of pretending otherwise.

**Wrong answers without a crash** need a reference solution: paste one and the tool runs it
on the same inputs and shows the first diff. Without a reference it measures robustness,
not correctness, and says that too.

## The scoring formula

```
score = max(0, 100 − Σ weight(finding))
```

| finding | weight | what it means |
| --- | --- | --- |
| `ce` | 60 | does not compile |
| `rte` | 40 | crashes (signal, uncaught exception) |
| `wa` | 30 | output differs from the reference solution |
| `ub` | 25 | sanitizer reports undefined behaviour |
| `reset` | 25 | same test case twice → different output (state not reset) |
| `tle` | 20 | exceeded the time limit on the large case |

A finding is distinct by `(kind, line, reason)`: one crash that fires on four tests is
deducted once. There is no bonus and no hidden term, so the same code and the same limits
always produce the same score. `tests/engine.test.mjs` pins the arithmetic.

## Security model (summary)

The full threat model is in [SECURITY.md](SECURITY.md). The short version:

- **No backend, no database, no accounts, no cookies, no `localStorage`, no telemetry.**
  The site is static files; code lives in the page and nowhere else.
- **One network destination:** `godbolt.org`. Enforced by a `Content-Security-Policy`
  meta tag (`connect-src https://godbolt.org`), not just documented.
- **User code is never executed inside the page** — no `eval`, no interpreter. Execution
  happens on Compiler Explorer's sandboxed runners; results come back as text and are
  rendered as text (no `innerHTML` anywhere in the DOM helpers).
- **No model at runtime**, so the usual prompt-injection surface does not exist: findings
  are derived from compiler/interpreter output, not from generated prose.
- **Guards enforced before any request:** 64 KB of code, at most 8 tests per run, 3
  parallel executions, a 4-second cooldown between runs, and a 45-second timeout per request.
- **Supply chain:** zero third-party JavaScript, zero npm dependencies at runtime, fonts
  self-hosted (no font CDN request).

## Running it

```bash
npm test          # 23 unit tests, no network, no browser
python3 -m http.server 8080   # then open http://localhost:8080
```

Opening `index.html` from `file://` will not work: ES modules need an HTTP origin. That is
why the deployed copy exists.

## What it does not do

- It does not prove a solution correct. It proves specific inputs do not break it.
- It does not know the problem statement unless you paste it; the limits come from the
  statement when given and from defaults otherwise (both are shown in the result).
- It cannot see the official tests, and it does not talk to the judge.
- It needs the network: execution is remote, and a slow Compiler Explorer makes the run slow.

## Team

Mohamed Ahmed Mohamed Ghareb — BATU ICPC JudgeCraft 2026.
