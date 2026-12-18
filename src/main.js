// Wiring: state in, DOM out. Everything interesting lives in engine/ or ui/;
// this file only decides when to run things and where to put the result.

import { GUARDS, DEFAULT_CODE } from './config.js';
import { createState } from './state.js';
import { el, clear } from './ui/dom.js';
import { buildEditor } from './ui/editor.js';
import { summaryView, cleanView, findingsView, traceView, evidenceView, stepsView, annotatedCode } from './ui/results.js';
import { securityPanel, limitsPanel, footer } from './ui/panels.js';
import { inferShape } from './engine/shape.js';
import { readLimits } from './engine/limits.js';
import { buildTests } from './engine/tests.js';
import { executePlan } from './engine/plan.js';
import { score } from './engine/scoring.js';

const state = createState();
const root = document.getElementById('app');

const header = el('header', { class: 'wa-top' }, [
    el('h1', { text: 'الإجابة الخاطئة' }),
    el('p', { class: 'wa-fact', text: 'بندوّر على الـ input اللي بيكسر كودك' }),
    el('p', { text: 'الزق الحل، اختار اللغة، وشغّل. الأداة بتولّد تيستات حواف من طريقة قراءتك للبيانات، بتشغّل كودك على كل واحد، وبتوقف عند السطر اللي بيكسر البرنامج وبتوريك القيم اللي وقتها.' })
]);

const editor = buildEditor(state, {
    onLang: switchLang,
    onInput: () => render(),
    onRun: run
});

const runBtn = el('button', { type: 'button', class: 'wa-run', text: 'شغّل الفحص' });
runBtn.addEventListener('click', run);

const annotated = el('div', { class: 'wa-view' });
const annotatedHead = el('div', { class: 'wa-panel-head' }, [el('span', { class: 'wa-label', text: 'الكود بعلامات على السطور' })]);
const editBtn = el('button', { type: 'button', class: 'wa-ghost', text: 'تعديل' });
editBtn.addEventListener('click', () => { state.editing = true; render(); });
annotatedHead.appendChild(editBtn);
const annotatedBody = el('div');
annotated.appendChild(annotatedHead);
annotated.appendChild(annotatedBody);

const notice = el('div');
const steps = el('div');
const results = el('div');

root.appendChild(header);
root.appendChild(editor.root);
root.appendChild(annotated);
root.appendChild(runBtn);
root.appendChild(notice);
root.appendChild(steps);
root.appendChild(results);
root.appendChild(securityPanel());
root.appendChild(limitsPanel());
root.appendChild(footer());

function switchLang(next) {
    if (state.busy || next === state.lang) return;
    state.lang = next;
    state.code = DEFAULT_CODE[next];
    state.findings = [];
    state.steps = [];
    state.ran = 0;
    state.passed = 0;
    state.shape = null;
    state.limits = null;
    state.notice = null;
    state.editing = true;
    state.result = null;
    render();
}

function cooldownLeft() {
    return Math.max(0, state.cooldownUntil - Date.now());
}

function render() {
    editor.update();

    annotated.style.display = state.editing ? 'none' : '';
    if (!state.editing) {
        clear(annotatedBody);
        annotatedBody.appendChild(annotatedCode(state.code, state.findings));
    }

    const wait = cooldownLeft();
    runBtn.disabled = state.busy || wait > 0;
    runBtn.textContent = state.busy
        ? 'بيشتغل…'
        : wait > 0
            ? 'استنى ' + Math.ceil(wait / 1000) + ' ثانية'
            : (state.ran > 0 ? 'شغّل تاني' : 'شغّل الفحص');

    clear(notice);
    if (state.notice) notice.appendChild(el('div', { class: 'wa-notice', text: state.notice }));

    clear(steps);
    if (state.steps.length && (state.busy || !state.result)) steps.appendChild(stepsView(state.steps));

    clear(results);
    if (state.result) {
        const scored = score(state.result.findings, state);
        results.appendChild(summaryView(scored, state));
        if (!scored.list.length) {
            results.appendChild(cleanView(state));
        } else {
            results.appendChild(findingsView(scored.list));
            const hero = scored.list.find(f => f.line || (f.vars && Object.keys(f.vars).length)) || scored.list[0];
            results.appendChild(traceView(hero, state.code));
        }
        const ev = evidenceView(state.steps);
        if (ev) results.appendChild(ev);
    }
}

async function run() {
    if (state.busy) return;
    if (cooldownLeft() > 0) return;

    const bytes = new TextEncoder().encode(state.code).length;
    if (bytes > GUARDS.maxCodeBytes) {
        state.notice = 'الكود أكبر من ' + Math.round(GUARDS.maxCodeBytes / 1024) + ' KB. قلّل الكود وشغّل تاني.';
        render();
        return;
    }

    const shape = inferShape(state.code, state.lang, state.sample);
    if (shape.kind === 'unknown' && !state.sample.trim()) {
        state.notice = 'مش قادر أستنتج شكل الـ input من الكود. الزق sample input واحد من المسألة وأنا هبني عليه باقي التيستات.';
        state.editing = true;
        render();
        return;
    }

    const limits = readLimits(state.statement);
    const tests = buildTests(shape, limits);
    if (!tests.length) {
        state.notice = 'مقدرتش أبني تيستات للشكل ده. الزق sample input وأنا هشتغل عليه.';
        state.editing = true;
        render();
        return;
    }

    state.busy = true;
    state.editing = false;
    state.notice = null;
    state.findings = [];
    state.result = null;
    state.shape = shape;
    state.limits = limits;
    state.ran = 0;
    state.passed = 0;
    state.steps = tests.map(t => ({ id: t.id, label: t.label, why: t.why, state: 'wait' }));
    render();

    const out = await executePlan({
        lang: state.lang,
        code: state.code,
        ref: state.ref,
        shape,
        limits,
        tests,
        onStep: (i, test, status, note) => {
            state.steps[i] = { id: test.id, label: test.label, why: test.why, state: status, note: note || '' };
            render();
        },
        onFindings: list => {
            state.findings = list;
        }
    });

    state.result = out;
    state.findings = out.findings;
    state.ran = out.ran;
    state.passed = out.passed;
    if (out.notice) state.notice = out.notice;
    state.busy = false;
    state.cooldownUntil = Date.now() + GUARDS.cooldownMs;
    render();
    setTimeout(render, GUARDS.cooldownMs + 60);
}

render();
