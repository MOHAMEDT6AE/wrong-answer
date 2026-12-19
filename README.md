# Wrong Answer

**Paste broken code. It runs it for real, finds the faults line by line, explains them in simple Egyptian Arabic (or English), and proposes fixes you approve before anything changes.**

Built for the BATU ICPC Judge Hackathon 2026.

- **Live:** https://wrong-answer.pages.dev/
- **Preview:** https://wrong-answer-preview.pages.dev/

This pack is synced to the v12 build in `site/`.

## What it does

- **Real execution, not guessing.** Code is compiled and run on Compiler Explorer with generated trials (sample, extremes, all-negative, single element, zero elements, large input). C/C++ run under ASan + UBSan, so overflow, division by zero, and out-of-bounds are caught with the exact line and the input that triggered them.
- **8 languages:** C++, Python, C, Java, Go, Rust, Kotlin, Swift.
- **Sees behind compile errors.** When the build fails, it applies the compiler's own fix-its (missing `;`, missing `#include`/`import`) to a temporary copy, rebuilds, and runs trials on it — faults hidden behind the first error are reported with original line numbers and marked «ورا خطأ الترجمة» (behind the build error). Your code is never changed by this.
- **Game and library code.** If headers like `glad/glad.h`, GLFW, glm, raylib, or SDL are missing on the runner, the check continues with stub headers and a syntax-only compile, and says so plainly: the code was not executed, build errors are compiler evidence, and logic observations are labeled hints.
- **Logic hints, labeled as hints.** Opposite keys moving the same way (W/S), `glClear` without depth, loops one step past the array, a max accumulator starting at 0, shifts into the sign bit. Hints are never counted as proven faults.
- **Fix all, in rounds, with proof.** Deterministic local fixes (semicolons, includes, loop bounds, `int` → `long long`, max-init, div-by-zero guard) are previewed as before/after diffs. After applying to a copy and rechecking on the same trials, a second round automatically looks for faults that were hidden behind the first ones and adds those fixes to the same preview. Nothing is written to the editor until you accept the whole set; a round that adds a new failure is discarded; undo restores the original exactly.
- **AI assistant (optional).** Cloudflare Workers AI explains behavior problems in simple Egyptian Arabic with a Problem/Cause/Fix structure. Cited line numbers are validated on the server against your code; invented lines are dropped. AI output is labeled unverified until a real run confirms it. Code is sent only when you press an assistant button.
- **Honest verdicts.** Passing trials is reported as «ده مش معناه إنه صح» — not proof of correctness. No Wrong Answer claim without a reference solution or expected output. Evidence, hints, and AI suggestions are visibly separate.

## How to run / deploy

Static site + one Cloudflare Pages worker (`_worker.js`, advanced mode). No build step.

1. Create a Cloudflare Pages project and direct-upload the contents of `site/` (or this repo root if you move the files up).
2. Optional, for the assistant: project Settings → Bindings → add a **Workers AI** binding named exactly `AI` (Production and Preview), then redeploy. Without it the assistant honestly reports «مش متوصل» and everything else works. Free tier: 10,000 Neurons/day; when exhausted the assistant pauses, the checker does not.
3. `_headers` ships CSP (inline-script hashes), HSTS, frame denial, COOP/CORP, and a restrictive Permissions-Policy. **After any edit to inline scripts in `index.html`, recompute the CSP `sha256-…` hashes in both the meta tag and `_headers`** — a stale hash blocks the whole engine while the page still opens.

Local preview: serve `site/` with any static server; `/ce`, `/ai`, and `/cf` need the worker, so use `wrangler pages dev site` for full behavior.

## Architecture

- `index.html` — the whole UI and check engine (trial generation, Compiler Explorer client, sanitizer-output analysis, deterministic fixes, fix-round flow, notebook).
- `app.css`, `layer.js`, `fonts/` — styling and the original look layer.
- `_worker.js` — same-origin guard, rate/body limits, `/ce` proxy (Compiler Explorer `/api/*` only), `/cf` Codeforces handle lookup, `/ai` Workers AI with server-side line validation.
- `_headers` — security headers for static responses.

Privacy, stated in the UI: code goes to Compiler Explorer through `/ce` to run; code + evidence go to Cloudflare Workers AI only on an assistant press; a Codeforces handle is sent only on «هاته».

## Honesty and limits

- Game code with missing libraries is syntax-checked with stubs, **not executed**; runtime behavior there is unverified.
- A max-init fault behind a crashing out-of-bounds is a labeled hint until the crash is fixed; then the all-negative trial proves it.
- The assistant can cite a real line for a wrong reason; only recheck execution settles it.
- Generated trials are finite. Clean means "no fault found on these trials", never "correct".
- No expected-output field by design; logical Wrong Answer needs a reference solution.

## Test numbers (2026-12-19/20, jsdom + real Compiler Explorer, and live)

- Planted C++ (2 missing `;`, missing `<vector>`, `i <= n` out-of-bounds, `mx = 0`, sum overflow): scan found 4 causes; fix-all round 1 applied 5 edits, round 2 widened `sum` to `long long`; recheck **7/7 trials pass, 0 findings**; editor unchanged until accept; undo restored the original exactly.
- OpenGL game code (glad/GLFW/glm): **4/4** — both missing semicolons as compiler evidence, W/S same-direction and missing depth-clear as labeled hints, stub use disclosed.
- Correct C++: 7/7, zero false findings. No-input overflow and division by zero caught on the right line with the right classification. Three runtime bugs counted as 3, no duplicates.
- Assistant line validation: a reply citing an invented line 999 had that sentence dropped server-side (`droppedInvalidLines: 1`). Live assistant review of the game code cited the real lines (37/39 movement, 121 depth-clear, 32/135 semicolons) with the unverified label shown.
- Languages: the selector ships 8 languages (C++, Python, C, Java, Go, Rust, Kotlin, Swift), verified populated live; correct-code and crash cases were exercised across the supported set during the sprint (JavaScript was removed after testing showed stdin does not reach `readline()` on Compiler Explorer, rather than claiming support that does not work).
