// The scoring rule, in one place and nothing hidden.
//
//   score = max(0, 100 - Σ weight(kind) for every distinct finding)
//
// A finding is distinct by (kind, line, reason): a crash that fires on four
// tests is still one crash, and is deducted once. There is no bonus, no model
// judgement, and no score at all for a run that produced no evidence: the
// number is always reproducible from the findings list the user can see.

import { WEIGHTS, KIND_LABEL } from '../config.js';

/** Drop duplicates: same kind on the same line with the same reason is one finding. */
export function distinctFindings(findings) {
    const seen = new Set();
    const out = [];
    for (const f of findings) {
        const key = f.kind + '|' + (f.line == null ? '' : f.line) + '|' + String(f.reason || '').slice(0, 40);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(f);
    }
    return out;
}

/**
 * @param {Array} findings
 * @param {{ran:number, passed:number}} run
 * @returns {{score:number, deduction:number, criticals:number, warnings:number,
 *            breakdown:Array<{kind:string,label:string,weight:number,count:number,deduction:number}>,
 *            basis:string}}
 */
export function score(findings, run) {
    const list = distinctFindings(findings);
    const byKind = new Map();
    for (const f of list) {
        const w = WEIGHTS[f.kind] || 0;
        const cur = byKind.get(f.kind) || { kind: f.kind, label: KIND_LABEL[f.kind] || f.kind, weight: w, count: 0, deduction: 0 };
        cur.count += 1;
        cur.deduction += w;
        byKind.set(f.kind, cur);
    }
    const breakdown = [...byKind.values()];
    const deduction = breakdown.reduce((s, b) => s + b.deduction, 0);
    const value = Math.max(0, Math.min(100, 100 - deduction));
    const criticals = list.filter(f => f.severity === 'critical').length;
    const warnings = list.length - criticals;

    const parts = breakdown.length
        ? breakdown.map(b => b.label + ' −' + b.deduction + (b.count > 1 ? ' (' + b.count + ')' : '')).join('، ')
        : 'مفيش ملاحظات';
    const basis = 'الدرجة = 100 ناقص مجموع خصومات الملاحظات اللي ظهرت فعلًا في التشغيل: ' + parts +
        '. التيستات اللي عدّت من غير ملاحظة: ' + (run ? run.passed : 0) + ' من ' + (run ? run.ran : 0) + '.';

    return { score: value, deduction, criticals, warnings, breakdown, basis, list };
}
