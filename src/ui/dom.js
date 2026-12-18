// Tiny DOM helpers. No framework, no virtual DOM: this app builds a handful of
// panels per run and re-renders them, which is cheaper than shipping a runtime.

/** el('div', {class:'x', text:'hi'}, [child]) */
export function el(tag, props, kids) {
    const node = document.createElement(tag);
    if (props) {
        for (const [k, v] of Object.entries(props)) {
            if (v == null || v === false) continue;
            if (k === 'class') node.className = v;
            else if (k === 'text') node.textContent = v;
            else if (k === 'style') node.setAttribute('style', v);
            else node.setAttribute(k, v);
        }
    }
    for (const kid of kids || []) if (kid) node.appendChild(kid);
    return node;
}

export function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
}

export function text(s) {
    return document.createTextNode(String(s));
}

/** Copy button that confirms on click; clipboard API with a legacy fallback. */
export function copyButton(label, getValue) {
    const btn = el('button', { type: 'button', class: 'wa-ghost', text: label });
    btn.addEventListener('click', async () => {
        const value = getValue();
        try {
            await navigator.clipboard.writeText(value);
        } catch {
            const ta = el('textarea', { style: 'position:fixed;top:-1000px' });
            ta.value = value;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch { /* nothing else to try */ }
            document.body.removeChild(ta);
        }
        const old = btn.textContent;
        btn.textContent = 'اتنسخ';
        setTimeout(() => { btn.textContent = old; }, 1200);
    });
    return btn;
}
