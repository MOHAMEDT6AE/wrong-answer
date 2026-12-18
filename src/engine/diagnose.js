// Turns raw compiler/runner output into one finding-shaped object.
//
// Everything here is a pure function over strings, which is why the parser has
// unit tests: the wording of a finding is the product, so it should not depend
// on eyeballing a browser.

/** Compiler Explorer colours its stderr with ANSI escapes. Strip them for display. */
export function stripAnsi(s) {
    return String(s || '').replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
}

/** Compiler Explorer returns stderr as [{text}, {tag:{line,...}}]; flatten it. */
export function textOf(list) {
    if (!Array.isArray(list)) return '';
    return list.map(x => (x && typeof x.text === 'string' ? x.text : '')).join('\n');
}

/** The JSON line the Python harness prints on stderr. */
export function parseHarnessPayload(stderr) {
    const at = String(stderr || '').indexOf('@@WA@@');
    if (at < 0) return null;
    const raw = String(stderr).slice(at + 6).split('\n')[0];
    try { return JSON.parse(raw); } catch { return null; }
}

/**
 * Pull the line number and a human-readable reason out of sanitizer /
 * interpreter output. C++ line numbers come from the sanitizer's own
 * "example.cpp:11:9: runtime error" prefix.
 */
export function diagnose(stderr) {
    const text = stripAnsi(stderr);
    const out = {};

    const cppLine = text.match(/example\.cpp:(\d+)/);
    const pyLine = text.match(/line (\d+)/);
    if (cppLine) out.line = Number(cppLine[1]);
    else if (pyLine) out.line = Number(pyLine[1]);

    const ub = text.match(/runtime error: ([^\n]+)/);
    const asan = text.match(/ERROR: (AddressSanitizer|LeakSanitizer): ([^\n]+)/);
    const sig = text.match(/Program terminated with signal ([A-Z0-9]+)/);
    const pyErr = text.match(/([A-Za-z]*Error): ([^\n]+)/);

    if (ub) out.message = 'runtime error: ' + ub[1].trim();
    else if (asan) out.message = asan[1] + ': ' + asan[2].trim();
    else if (sig) out.message = 'crash: signal ' + sig[1];
    else if (pyErr) out.message = pyErr[1] + ': ' + pyErr[2].trim();
    else {
        const first = text.split('\n').map(l => l.trim()).filter(Boolean)[0];
        if (first) out.message = first.slice(0, 200);
    }
    return out;
}

/**
 * Plain-language explanation for the failure we saw.
 * Returns {why, fix}: why it happened, and what to change. Kept short on
 * purpose; the raw message stays visible next to it.
 */
export function explain(reason, lang) {
    const r = String(reason || '').toLowerCase();

    if (r.includes('signed integer overflow') || r.includes('unsigned integer overflow'))
        return { why: 'الرقم عدّى حدود النوع: int بيشيل لحد 2,147,483,647 تقريبًا.', fix: 'استخدم long long للمجاميع والضرب، ومتقارنش int بمجموع كبير.' };
    if (r.includes('heap-buffer-overflow') || r.includes('stack-buffer-overflow') || r.includes('buffer overflow'))
        return { why: 'البرنامج قرأ أو كتب بره حدود الـ array.', fix: 'راجع شرط اللوب: i <= n بدل i < n، أو index بيبدأ من 1 على array بيبدأ من 0.' };
    if (r.includes('indexerror'))
        return { why: 'بتوصل لعنصر مش موجود في الـ list.', fix: 'لو فيه n عنصر، آخر index هو n-1: استخدم range(n) بدل range(n + 1).' };
    if (r.includes('division by zero') || r.includes('zerodivisionerror'))
        return { why: 'قسمة أو باقي على صفر.', fix: 'اتأكد إن المقام مش صفر قبل القسمة، خصوصًا لما n = 0 أو كل القيم متساوية.' };
    if (r.includes('signal sigsegv') || r.includes('signal sigabrt'))
        return { why: 'البرنامج لمس ميموري مش بتاعته: index غلط، أو مؤشر مش متظبط، أو recursion جاب آخر الـ stack.', fix: 'ابدأ من أصغر input بيكسره وبص على الـ index اللي بيتحسب قبل السطر اللي وقع.' };
    if (r.includes('recursionerror') || r.includes('stack overflow'))
        return { why: 'عمق الـ recursion كبير على حجم الإدخال.', fix: 'حوّل الحل للـ iterative، أو زوّد حد الـ recursion لو المسموح.' };
    if (r.includes('keyerror'))
        return { why: 'بتقرأ مفتاح مش موجود في الـ dict.', fix: 'اتأكد إن المفتاح اتضاف قبل القراءة، أو استخدم .get بمفتاح افتراضي.' };
    if (r.includes('timeout') || r.includes('بطء'))
        return { why: 'الحل بطيء على أكبر حجم مسموح.', fix: 'بص على التعقيد: O(n²) مع n = 100,000 مش هتعدي. غالبًا محتاج map أو sort أو two pointers.' };
    if (r.includes('memoryerror'))
        return { why: 'الذاكرة خلصت على أكبر حجم.', fix: 'قلل الـ arrays الزيادة، أو استخدم structure أصغر.' };
    if (r.includes('syntaxerror') || r.includes('indentationerror'))
        return { why: 'الكود نفسه مش صالح يتنفّذ.', fix: 'بص على السطر المضوّي: غالبًا ناقص : أو قوس أو مسافة زيادة.' };
    return lang === 'py'
        ? { why: 'الكود وقف بخطأ.', fix: 'بص على السطر المضوّي والقيم اللي جنبه.' }
        : { why: 'البرنامج خرج بكود خطأ.', fix: 'بص على السطر المضوّي والرسالة اللي جنبه.' };
}

/** Short, specific title for a finding, so the list reads like a diagnosis.
 *  The line number is shown as its own badge in the UI, so it is not repeated here. */
export function titleFor(kind) {
    switch (kind) {
        case 'ce': return 'مش بيتكومبايل';
        case 'rte': return 'البرنامج وقع';
        case 'ub': return 'undefined behavior';
        case 'tle': return 'بطيء جدًا';
        case 'wa': return 'إجابة غلط';
        case 'reset': return 'state مش بتتصفّر بين الحالات';
        default: return 'ملاحظة';
    }
}
