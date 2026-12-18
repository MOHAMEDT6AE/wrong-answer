// The result side of the app. Every element here is derived from evidence the
// run actually produced: score, findings, the failing line with its context,
// the input that broke it, and the list of tests that ran.

import { el, copyButton } from './dom.js';

function scoreColor(v) {
    return v >= 90 ? 'var(--wa-ok)' : v >= 60 ? 'var(--wa-warn)' : 'var(--wa-err)';
}

function verdictFor(v) {
    if (v >= 90) return { label: 'متين على التيستات دي', color: 'var(--wa-ok)' };
    if (v >= 60) return { label: 'فيه حاجة هتكسرك', color: 'var(--wa-warn)' };
    return { label: 'الكود بيقع', color: 'var(--wa-err)' };
}

/** Score strip: the number, what it is made of, and the honesty note. */
export function summaryView(scored, state) {
    const v = verdictFor(scored.score);
    return el('section', { class: 'wa-summary' }, [
        el('div', { class: 'wa-score' }, [
            el('div', { class: 'wa-score-num', style: 'color:' + scoreColor(scored.score), text: scored.score + '%' }),
            el('div', { class: 'wa-score-label', text: 'درجة السلامة' })
        ]),
        el('div', { class: 'wa-score-side' }, [
            el('div', { class: 'wa-counts' }, [
                el('span', { class: 'wa-count is-critical', text: scored.criticals + ' critical' }),
                el('span', { class: 'wa-count is-warning', text: scored.warnings + ' warning' }),
                el('span', { class: 'wa-count is-plain', text: state.ran + ' تيست اتشغّل' })
            ]),
            el('p', { class: 'wa-verdict', style: 'border-color:' + v.color + ';color:' + v.color, text: v.label }),
            el('p', { class: 'wa-basis', text: scored.basis }),
            state.shape ? el('p', { class: 'wa-meta-line', text: 'شكل الـ input: ' + state.shape.label + ' — ' + state.shape.how +
                (state.limits && state.limits.note ? ' · ' + state.limits.note : '') }) : null
        ])
    ]);
}

/** Nothing failed: say what that does and does not mean. */
export function cleanView(state) {
    return el('section', { class: 'wa-clean' }, [
        el('div', { class: 'wa-verdict', style: 'border-color:var(--wa-ok);color:var(--wa-ok)', text: 'عدّى التيستات' }),
        el('p', { text: 'جرّبت ' + state.ran + ' تيستات على شكل «' + (state.shape ? state.shape.label : '') +
            '» ومحصلش crash ولا undefined behavior ولا بطء. ده مش دليل إن الحل صح: من غير حل مرجعي الأداة مش بتعرف الإجابة الصح، ' +
            'فبتقيس المتانة مش الصحة. لو عندك حل مضمون، الزقه في خانة «الحل المرجعي» وأنا هقارن.' })
    ]);
}

/** The findings list: what happened, why, and what to change. */
export function findingsView(list) {
    const sec = el('section', { class: 'wa-list' }, [el('h2', { text: 'الملاحظات (' + list.length + ')' })]);
    for (const f of list) {
        const head = el('div', { class: 'wa-item-head' }, [
            el('span', { class: 'wa-chip is-' + f.severity, text: f.severity === 'critical' ? 'critical' : 'warning' }),
            el('strong', { text: f.title })
        ]);
        if (f.line) head.appendChild(el('span', { class: 'wa-linebadge', text: 'سطر ' + f.line }));

        const art = el('article', { class: 'wa-item is-' + f.severity }, [head]);
        art.appendChild(el('p', { class: 'wa-item-reason', text: f.reason }));
        if (f.why) art.appendChild(el('p', { class: 'wa-item-why' }, [el('span', { class: 'wa-ai', text: 'ليه' }), document.createTextNode(f.why)]));
        if (f.fix) art.appendChild(el('p', { class: 'wa-item-fix' }, [el('span', { class: 'wa-ai', text: 'تصلّح' }), document.createTextNode(f.fix)]));
        art.appendChild(el('p', { class: 'wa-item-meta', text: 'ظهر في: ' + f.test.label + (f.test.why ? ' — ' + f.test.why : '') }));
        sec.appendChild(art);
    }
    return sec;
}

/** Code context around the failing line. The user should not have to count lines. */
function codeContext(code, line) {
    const lines = String(code).split('\n');
    const from = Math.max(1, line - 2);
    const to = Math.min(lines.length, line + 2);
    const pre = el('pre', { class: 'wa-code', dir: 'ltr', 'aria-label': 'code around the failing line' });
    for (let n = from; n <= to; n++) {
        const hit = n === line;
        pre.appendChild(el('div', { class: 'wa-line' + (hit ? ' is-critical' : '') }, [
            el('span', { class: 'wa-ln', text: String(n) }),
            el('span', { class: 'wa-mark', 'aria-hidden': 'true', text: hit ? '●' : '' }),
            el('span', { class: 'wa-src', text: lines[n - 1] || ' ' })
        ]));
    }
    return pre;
}

/** The hero card: the line, the values, the input, the raw evidence. */
export function traceView(f, code) {
    const sec = el('section', { class: 'wa-trace' }, [el('h2', { text: 'لحظة الوقوع' })]);

    if (f.line) {
        const p = el('p', { class: 'wa-trace-line' }, [document.createTextNode('السطر ')]);
        p.appendChild(el('strong', { text: String(f.line) }));
        p.appendChild(document.createTextNode(' هو اللي وقع فيه البرنامج' +
            (f.history && f.history.length ? ' · آخر السطور اللي اتنفذت: ' + f.history.slice(-6).join(' ← ') : '')));
        sec.appendChild(p);
        sec.appendChild(codeContext(code, f.line));
    }

    if (f.vars && Object.keys(f.vars).length) {
        const box = el('div', { class: 'wa-vars' }, [el('div', { class: 'wa-codehead', text: 'القيم وقت الوقوع' })]);
        const table = el('table');
        const tbody = el('tbody');
        for (const k of Object.keys(f.vars)) {
            tbody.appendChild(el('tr', {}, [el('th', { text: k }), el('td', { text: f.vars[k] })]));
        }
        table.appendChild(tbody);
        box.appendChild(table);
        sec.appendChild(box);
    } else if (f.kind !== 'wa' && f.kind !== 'reset') {
        const note = el('div', { class: 'wa-trace-note' }, [
            el('p', { text: 'C++ مش بيترايس سطر بسطر هنا. السطر جاي من الـ sanitizer وقت التشغيل، وده نص رسالته:' })
        ]);
        note.appendChild(el('pre', { class: 'wa-mono wa-stdin', dir: 'ltr', text: f.reason }));
        sec.appendChild(note);
    }

    if (f.actual !== undefined || f.expected !== undefined) {
        const diff = el('div', { class: 'wa-diff' });
        if (f.actual !== undefined) diff.appendChild(el('div', {}, [el('span', { class: 'wa-tag is-bad', text: 'ناتجك' }), el('pre', { dir: 'ltr', text: f.actual || '(مفيش ناتج)' })]));
        if (f.expected !== undefined) diff.appendChild(el('div', {}, [el('span', { class: 'wa-tag is-ok', text: 'المتوقع' }), el('pre', { dir: 'ltr', text: f.expected })]));
        sec.appendChild(diff);
    }

    if (f.test && f.test.stdin.length < 4000) {
        const head = el('div', { class: 'wa-panel-head' }, [
            el('div', { class: 'wa-codehead', text: 'الـ input اللي كسره' }),
            copyButton('نسخ', () => f.test.stdin)
        ]);
        const ib = el('div', { class: 'wa-input-box' }, [head]);
        ib.appendChild(el('pre', { class: 'wa-mono wa-stdin', dir: 'ltr', text: f.test.stdin }));
        sec.appendChild(ib);
    } else if (f.test) {
        sec.appendChild(el('div', { class: 'wa-trace-note' }, [
            el('p', { text: 'الـ input اللي كسره كبير (' + Math.round(f.test.stdin.length / 1024) + ' KB)، ومش معروض هنا. وصفه: ' + f.test.label + ' — ' + f.test.why })
        ]));
    }
    return sec;
}

/** Evidence table: every test that ran, why it exists, and what it returned. */
export function evidenceView(steps) {
    const rows = steps.filter(Boolean);
    if (!rows.length) return null;
    const table = el('table', { class: 'wa-evidence' }, [
        el('colgroup', {}, [el('col'), el('col'), el('col')])
    ]);
    const tbody = el('tbody');
    tbody.appendChild(el('tr', {}, [
        el('th', { text: 'التيست' }), el('th', { text: 'ليه' }), el('th', { text: 'النتيجة' })
    ]));
    for (const s of rows) {
        const state = s.state === 'ok' ? 'is-ok' : s.state === 'bad' ? 'is-bad' : 'is-run';
        const label = s.state === 'ok' ? 'عدّى' : s.state === 'bad' ? (s.note || 'وقع') : (s.state === 'run' ? 'بيشتغل' : 'مستني');
        tbody.appendChild(el('tr', {}, [
            el('td', { text: s.label }),
            el('td', { class: 'wa-ev-why', text: s.why || '' }),
            el('td', { class: 'wa-ev-state ' + state, text: label + (s.ms ? ' · ' + s.ms + ' ms' : '') })
        ]));
    }
    table.appendChild(tbody);
    return el('section', { class: 'wa-evidence-wrap' }, [
        el('h2', { text: 'إيه اللي اتشغّل بالظبط (' + rows.length + ')' }),
        table
    ]);
}

/** Progress list while a run is in flight. */
export function stepsView(steps) {
    const ol = el('ol', { class: 'wa-steps' });
    for (const s of steps) {
        ol.appendChild(el('li', { class: 'wa-step is-' + s.state }, [
            el('span', { class: 'wa-dot', 'aria-hidden': 'true' }),
            el('span', { class: 'wa-step-label', text: s.label }),
            el('span', { class: 'wa-step-note', text: s.state === 'run' ? 'بيجرّب…' : (s.note || '') })
        ]));
    }
    return ol;
}

/** The code as a reading surface: lines with findings get a mark. */
export function annotatedCode(code, findings) {
    const byLine = new Map();
    for (const f of findings) {
        if (!f.line || f.line < 1) continue;
        const prev = byLine.get(f.line);
        if (!prev || (f.severity === 'critical' && prev.severity !== 'critical')) byLine.set(f.line, f);
    }
    const pre = el('pre', { class: 'wa-code', dir: 'ltr', 'aria-label': 'code with marked lines' });
    String(code).split('\n').forEach((lineText, i) => {
        const no = i + 1;
        const hit = byLine.get(no);
        pre.appendChild(el('div', { class: 'wa-line' + (hit ? ' is-' + hit.severity : '') }, [
            el('span', { class: 'wa-ln', text: String(no) }),
            el('span', { class: 'wa-mark', 'aria-hidden': 'true', text: hit ? (hit.severity === 'critical' ? '●' : '▲') : '' }),
            el('span', { class: 'wa-src', text: lineText || ' ' })
        ]));
    });
    return pre;
}
