// One run, end to end: shape -> tests -> executions -> findings.
//
// This module owns the product's core claim ("the verdict comes from running
// the code, not from a model"), so it is UI-free and takes its runner as an
// argument. That is what makes the engine testable in Node with a fake runner,
// and what keeps the browser code limited to rendering.

import { GUARDS } from '../config.js';
import { buildTests } from './tests.js';
import { wrapPython } from './harness.js';
import { explain, titleFor, parseHarnessPayload } from './diagnose.js';
import { runCode } from './runner.js';

const SEVERITY = { ce: 'critical', rte: 'critical', ub: 'critical', wa: 'critical', reset: 'critical', tle: 'warning' };

function finding(kind, test, extra) {
    return {
        kind,
        severity: SEVERITY[kind] || 'warning',
        title: titleFor(kind),
        test,
        ...extra
    };
}

/** Turn one execution result into zero or more findings. */
export function evaluateResult({ lang, test, res, refOutput }) {
    const hits = [];

    if (lang === 'py') {
        const info = parseHarnessPayload(res.stderr);
        if (info && info.kind === 'ce') {
            const ex = explain(info.error || '', lang);
            hits.push(finding('ce', test, { line: info.line || undefined, reason: info.error || 'SyntaxError', why: ex.why, fix: ex.fix }));
            return hits;
        }
        if (info && info.kind === 'error') {
            const ex = explain(info.error || '', lang);
            hits.push(finding('rte', test, {
                line: info.line || undefined, reason: info.error || 'خطأ وقت التنفيذ',
                vars: info.vars || {}, history: info.history || [], why: ex.why, fix: ex.fix
            }));
            return hits;
        }
        if (res.status === 'tle') {
            const ex = explain('timeout', lang);
            hits.push(finding('tle', test, { reason: 'عدّى وقت التنفيذ المسموح على الحجم الكبير.', why: ex.why, fix: ex.fix }));
            return hits;
        }
        if (res.status === 'error') return hits;   // transport problem, handled by the caller
    } else {
        if (res.status === 'ce') {
            hits.push(finding('ce', test, { line: res.line, reason: res.message || 'compilation error', why: 'المترجم مش قادر يبني الكود.', fix: 'السطر المضوّي هو أول خطأ: صلّحه وشغّل تاني.' }));
            return hits;
        }
        if (res.status === 'rte') {
            const ex = explain(res.message || '', lang);
            hits.push(finding('rte', test, { line: res.line, reason: res.message || 'run failed', why: ex.why, fix: ex.fix, exitCode: res.exitCode }));
            return hits;
        }
        if (res.status === 'tle') {
            const ex = explain('timeout', lang);
            hits.push(finding('tle', test, { reason: 'عدّى وقت التنفيذ المسموح على الحجم الكبير.', why: ex.why, fix: ex.fix }));
            return hits;
        }
        // UBSan recovers and exits 0, so a clean exit code is not a clean run.
        if (/runtime error:|AddressSanitizer/.test(res.stderr)) {
            const m = res.stderr.match(/runtime error: ([^\n]+)/);
            const a = res.stderr.match(/ERROR: AddressSanitizer: ([^\n]+)/);
            const reason = m ? 'runtime error: ' + m[1].trim() : (a ? 'AddressSanitizer: ' + a[1].trim() : 'undefined behavior');
            const ex = explain(reason, lang);
            hits.push(finding('ub', test, { line: res.line, reason, why: ex.why, fix: ex.fix }));
            return hits;
        }
    }

    // Nothing failed. If the user gave a reference solution, compare output.
    if (refOutput !== undefined && res.status === 'ok') {
        const actual = res.stdout.trim();
        const expected = String(refOutput).trim();
        if (actual !== expected) {
            hits.push(finding('wa', test, {
                actual, expected,
                reason: 'ناتجك مختلف عن الحل المرجعي على نفس الـ input.',
                why: 'نفس الـ input، ناتجين مختلفين: فيه حالة في المنطق مش متغطية.',
                fix: 'شوف الفرق تحت، وابدأ من الـ input الصغير ده بدل ما تخمّن.'
            }));
        }
    }
    return hits;
}

/**
 * Run the whole battery.
 * @param {object} p
 * @param {'cpp'|'py'} p.lang
 * @param {string} p.code
 * @param {string} [p.ref] optional reference solution in the same language
 * @param {{kind:string}} p.shape
 * @param {object} p.limits
 * @param {Function} [p.runner] defaults to runCode (injectable for tests)
 * @param {(i:number, test:object, state:string, note?:string)=>void} [p.onStep]
 * @param {(findings:Array)=>void} [p.onFindings]
 * @param {()=>boolean} [p.shouldAbort]
 */
export async function executePlan(p) {
    const runner = p.runner || runCode;
    const onStep = p.onStep || (() => {});
    const onFindings = p.onFindings || (() => {});
    const shouldAbort = p.shouldAbort || (() => false);

    const tests = p.tests || buildTests(p.shape, p.limits);
    const out = { tests, steps: [], findings: [], ran: 0, passed: 0, aborted: false, notice: null, startedAt: Date.now() };

    if (!tests.length) {
        out.notice = 'مقدرتش أبني تيستات للشكل ده. الزق sample input وأنا هشتغل عليه.';
        return out;
    }

    const source = p.lang === 'py' ? wrapPython(p.code) : p.code;
    const refSource = p.ref && p.ref.trim() ? (p.lang === 'py' ? wrapPython(p.ref) : p.ref) : null;

    let cursor = 0;
    let aborted = false;

    const worker = async () => {
        while (!aborted && !shouldAbort()) {
            const i = cursor++;
            if (i >= tests.length) return;
            const test = tests[i];
            out.steps[i] = { id: test.id, label: test.label, why: test.why, state: 'run' };
            onStep(i, test, 'run');

            const res = await runner({ lang: p.lang, source, stdin: test.stdin, mode: test.mode });
            out.ran++;

            if (res.status === 'error') {
                aborted = true;
                out.aborted = true;
                out.notice = res.message || 'محرك التشغيل مش راضي يرد.';
                out.steps[i] = { id: test.id, label: test.label, why: test.why, state: 'bad', note: res.message };
                onStep(i, test, 'bad', res.message);
                return;
            }

            let hits = evaluateResult({ lang: p.lang, test, res, refOutput: undefined });

            // Reference comparison runs only when nothing else failed: one
            // failure is enough evidence, and a second execution per test is
            // only worth paying for when it can add something.
            if (!hits.length && refSource && res.status === 'ok') {
                const refRes = await runner({ lang: p.lang, source: refSource, stdin: test.stdin, mode: 'fast' });
                if (refRes.status === 'ok') {
                    hits = evaluateResult({ lang: p.lang, test, res, refOutput: refRes.stdout });
                }
            }

            // Same input twice in one run: any difference means global state
            // is not reset between test cases.
            if (!hits.length && test.multiCheck && res.status === 'ok') {
                const lines = res.stdout.trim().split('\n').map(l => l.trim()).filter(Boolean);
                if (lines.length === 2 && lines[0] !== lines[1]) {
                    hits.push(finding('reset', test, {
                        actual: lines[1], expected: lines[0],
                        reason: 'نفس الحالة اتكررت مرتين وطلعت ناتجين مختلفين.',
                        why: 'فيه متغير أو array عام مش بيتصفّر مع كل test case.',
                        fix: 'صفّر المتغيرات العامة والـ arrays (memset أو fill) في أول كل test case.'
                    }));
                }
            }

            if (hits.length) {
                out.findings = out.findings.concat(hits);
                out.steps[i] = { id: test.id, label: test.label, why: test.why, state: 'bad', note: hits[0].title, ms: res.ms };
                onStep(i, test, 'bad', hits[0].title);
                onFindings(out.findings);
                if (hits[0].kind === 'ce') { aborted = true; return; }
            } else {
                out.passed++;
                out.steps[i] = { id: test.id, label: test.label, why: test.why, state: 'ok', note: res.ms ? res.ms + ' ms' : '', ms: res.ms };
                onStep(i, test, 'ok', res.ms ? res.ms + ' ms' : '');
            }
        }
    };

    const lanes = Math.max(1, Math.min(GUARDS.concurrency, tests.length));
    await Promise.all(Array.from({ length: lanes }, worker));
    out.finishedAt = Date.now();
    out.elapsedMs = out.finishedAt - out.startedAt;
    return out;
}
