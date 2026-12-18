// The input side of the app: language switch, the code box, and the optional
// fields that make the generated tests sharper.

import { el } from './dom.js';
import { GUARDS } from '../config.js';

export function buildEditor(state, handlers) {
    const root = el('div');

    const seg = el('div', { class: 'wa-seg', dir: 'ltr', role: 'group', 'aria-label': 'language' });
    const btnCpp = el('button', { type: 'button', text: 'C++' });
    const btnPy = el('button', { type: 'button', text: 'Python' });
    btnCpp.addEventListener('click', () => handlers.onLang('cpp'));
    btnPy.addEventListener('click', () => handlers.onLang('py'));
    seg.appendChild(btnCpp);
    seg.appendChild(btnPy);

    const editor = el('div', { class: 'wa-edit' });
    const code = el('textarea', {
        id: 'code', class: 'wa-input wa-mono', dir: 'ltr', rows: '12',
        spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off'
    });
    code.addEventListener('input', () => { state.code = code.value; handlers.onInput(); });
    code.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); handlers.onRun(); }
    });

    const counter = el('p', { class: 'wa-meta-line' });

    const details = el('details', { class: 'wa-more' });
    details.appendChild(el('summary', { text: 'اختياري: تفاصيل تخلّي التيستات أدق' }));

    details.appendChild(el('label', { class: 'wa-label', for: 'statement', text: 'نص المسألة أو الحدود' }));
    const statement = el('textarea', {
        id: 'statement', class: 'wa-input', rows: '3',
        placeholder: 'مثال: 1 ≤ n ≤ 2*10^5 و a_i ≤ 10^9'
    });
    statement.addEventListener('input', () => { state.statement = statement.value; handlers.onInput(); });
    details.appendChild(statement);

    details.appendChild(el('label', { class: 'wa-label', for: 'sample', text: 'sample input' }));
    const sample = el('textarea', {
        id: 'sample', class: 'wa-input wa-mono', dir: 'ltr', rows: '3',
        spellcheck: 'false', placeholder: '5\n1 2 3 4 5'
    });
    sample.addEventListener('input', () => { state.sample = sample.value; handlers.onInput(); });
    details.appendChild(sample);

    details.appendChild(el('label', { class: 'wa-label', for: 'ref', text: 'الحل المرجعي (لو لزقته هقارن ناتجك بناتجه)' }));
    const ref = el('textarea', {
        id: 'ref', class: 'wa-input wa-mono', dir: 'ltr', rows: '4',
        spellcheck: 'false', placeholder: 'حل تاني مضمون إنه صح، بنفس اللغة'
    });
    ref.addEventListener('input', () => { state.ref = ref.value; handlers.onInput(); });
    details.appendChild(ref);

    editor.appendChild(el('label', { class: 'wa-label', for: 'code', text: 'الكود' }));
    editor.appendChild(code);
    editor.appendChild(counter);
    editor.appendChild(details);

    root.appendChild(seg);
    root.appendChild(editor);

    function update() {
        btnCpp.className = state.lang === 'cpp' ? 'is-on' : '';
        btnPy.className = state.lang === 'py' ? 'is-on' : '';
        btnCpp.disabled = state.busy;
        btnPy.disabled = state.busy;
        if (document.activeElement !== code) code.value = state.code;
        code.placeholder = state.lang === 'cpp' ? 'الصق حل C++ كامل' : 'الصق حل Python كامل';
        const bytes = new TextEncoder().encode(state.code).length;
        const pct = Math.min(100, Math.round((bytes / GUARDS.maxCodeBytes) * 100));
        counter.textContent = 'حجم الكود: ' + (bytes / 1024).toFixed(1) + ' KB من ' + Math.round(GUARDS.maxCodeBytes / 1024) +
            ' KB · Ctrl+Enter بيشغّل';
        counter.className = 'wa-meta-line' + (pct >= 100 ? ' is-over' : pct > 85 ? ' is-warn' : '');
        editor.style.display = state.editing ? '' : 'none';
    }

    return { root, seg, editor, code, update };
}
