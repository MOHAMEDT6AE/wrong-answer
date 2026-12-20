# Demo script — Wrong Answer (3–5 minutes)

Record the live site: https://wrong-answer.pages.dev/ (preview mirror: https://wrong-answer-preview.pages.dev/) — Arabic UI, short sentences, show don't tell. Final script, synced to the v85 build (unpublished at packaging, awaiting Mohamed's approval; main link still v54, preview v55, repo v12, backup demo 3:46 slides+voice, checkpoint unconfirmed, final submission tonight 2026-12-20 23:59 EET — record only after v85 is published and re-verified, or record the preview link and say it is v55); verified numbers: game code 4/4, multi-error samples 14/14 in one scan, planted fix-all recheck 7/7, 10 languages, unseen-sample detection 18/24, catalog patterns 16/16, and a 111-case stress round behind the build. Show the VS Code-like editor (highlighting + line numbers) when pasting code.

## 0:00–0:30 — The problem / المشكلة
- EN cue: "Your code breaks. The judge just says Wrong Answer. This tool runs your code for real and shows you the exact line."
- AR: «الكود بيقع، والجادج بيقولك إجابة غلط وخلاص. الأداة دي بتشغّل كودك بجد وتوريك السطر الغلط بالظبط.»

## 0:30–1:30 — Planted C++ / كود فيه غلطات كتير
Paste the planted C++ (missing `;` twice, missing `<vector>`, `i <= n`, `mx = 0`). Press «دوّر على الغلطة».
- Point at: 4 causes with lines; the out-of-bounds marked «ورا خطأ الترجمة» — it saw behind the build errors.
- AR: «أربع غلطات بسطورها، والخروج بره المصفوفة ظهر رغم أخطاء الترجمة، لأنه صلّح نسخة مؤقتة وكمل وراها.»

## 1:30–2:30 — Fix all in rounds / صلّح الكل على جولات
Press «صلّح الكل», show the before/after preview, press «طبّقهم في الكود».
- Point at: round 2 appears by itself (sum widened to `long long`), report says 7/7, nothing written until accept. Accept, show clean verdict, then undo.
- AR: «الجولة التانية طلعت لوحدها: الأوفر فلو كان مستخبي ورا الغلطات الأولى. ومفيش حاجة اتكتبت غير بموافقتي، والرجوع بيرجع الأصل بالظبط.»

## 2:30–3:30 — Game code / كود لعبة
Paste the OpenGL game. Run the check.
- Point at: 4 clear cards («الغلطة / التصليح / غيّر سطر X»); both missing semicolons, W/S direction, depth-clear. Press «صلّح الكل (4)» then «طبّقهم في الكود» — the editor itself changes on the 4 lines, «اتصلح في الكود ✓ (4 سطر)», recheck 0 compile errors.
- AR: «حتى كود اللعبة اكتشف الغلطات الأربع، ودوسة تطبيق واحدة صلّحتهم في الكود نفسه قدامك، وإعادة الفحص صفر أخطاء.»

## 3:30–4:15 — Assistant / المساعد
Ask: «الأسهم W و S بيحركوا اللاعب في نفس الاتجاه، ليه؟»
- Point at: simple Egyptian Arabic, المشكلة/السبب/التصليح, «سطر N», unverified label. (Behind the scenes two AI providers check in parallel and only the best trial-verified fix is shown — do not name providers on screen.)
- AR: «المساعد بيشرح بمصري بسيط وبيذكر السطر، واقتراحه معلّم إنه مش مؤكد لحد تنفيذ حقيقي.»

## 4:15–5:00 — Honesty close / الختام
Run a correct solution: 6/6 including the 100,000-element large case, «ده مش معناه إنه صح».
- EN cue: "Evidence, hints, and AI suggestions are always separate. Clean means no fault found on these trials — never a fake 'correct'."
- AR: «الدليل والتلميح واقتراح الـ AI منفصلين دايمًا. نضيف معناها ما لقيناش غلطة في التجارب دي، مش معناها الكود صح.»
