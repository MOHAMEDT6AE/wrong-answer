# Demo script — Wrong Answer (3–5 minutes)

Record the live site: https://wrong-answer.pages.dev/ (preview mirror: https://wrong-answer-preview.pages.dev/) — Arabic UI, short sentences, show don't tell. Final script, synced to the v12 build; tonight's verified numbers: game code 4/4, planted fix-all recheck 7/7, 8 languages in the selector.

## 0:00–0:30 — The problem / المشكلة
- EN cue: "Your code breaks. The judge just says Wrong Answer. This tool runs your code for real and shows you the exact line."
- AR: «الكود بيقع، والجادج بيقولك إجابة غلط وخلاص. الأداة دي بتشغّل كودك بجد وتوريك السطر الغلط بالظبط.»

## 0:30–1:30 — Planted C++ / كود فيه غلطات كتير
Paste the planted C++ (missing `;` twice, missing `<vector>`, `i <= n`, `mx = 0`). Press «دوّر على الغلطة».
- Point at: 4 causes with lines; the out-of-bounds marked «ورا خطأ الترجمة» — it saw behind the build errors.
- AR: «أربع غلطات بسطورها، والخروج بره المصفوفة ظهر رغم أخطاء الترجمة، لأنه صلّح نسخة مؤقتة وكمل وراها.»

## 1:30–2:30 — Fix all in rounds / صلّح الكل على جولات
Press «صلّح الغلطات اللي فوق», show the before/after preview, press «صلّح الكل وافحص».
- Point at: round 2 appears by itself (sum widened to `long long`), report says 7/7, nothing written until accept. Accept, show clean verdict, then undo.
- AR: «الجولة التانية طلعت لوحدها: الأوفر فلو كان مستخبي ورا الغلطات الأولى. ومفيش حاجة اتكتبت غير بموافقتي، والرجوع بيرجع الأصل بالظبط.»

## 2:30–3:30 — Game code / كود لعبة
Paste the OpenGL game. Run the check.
- Point at: missing libraries disclosed, stubs used, code not executed; both missing semicolons found; W/S and depth-clear as labeled hints «تلميح — مش دليل».
- AR: «حتى كود اللعبة: المكتبات مش موجودة فكمّل ببدائل وقال كده بصراحة، واكتشف الغلطات الأربع، والتلميح معلّم إنه تلميح مش دليل.»

## 3:30–4:15 — Assistant / المساعد
Ask: «الأسهم W و S بيحركوا اللاعب في نفس الاتجاه، ليه؟»
- Point at: simple Egyptian Arabic, المشكلة/السبب/التصليح, «سطر N», unverified label.
- AR: «المساعد بيشرح بمصري بسيط وبيذكر السطر، واقتراحه معلّم إنه مش مؤكد لحد تنفيذ حقيقي.»

## 4:15–5:00 — Honesty close / الختام
Run a correct solution: 7/7, «ده مش معناه إنه صح».
- EN cue: "Evidence, hints, and AI suggestions are always separate. Clean means no fault found on these trials — never a fake 'correct'."
- AR: «الدليل والتلميح واقتراح الـ AI منفصلين دايمًا. نضيف معناها ما لقيناش غلطة في التجارب دي، مش معناها الكود صح.»
