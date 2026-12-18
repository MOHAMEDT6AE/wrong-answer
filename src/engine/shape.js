// Works out the *shape* of a problem's input from the code that reads it.
//
// There is no problem statement in the general case, so the only honest signal
// is how the solution reads stdin. Rules are ordered: the first one that
// matches wins, and every answer carries `how` so the UI can show the user
// exactly which line of their code produced the guess.
//
// This is a heuristic. It never claims certainty: `unknown` is a real answer,
// and the UI then asks for one sample input instead of guessing.

/** @typedef {{kind: string, label: string, how: string}} Shape */

const SHAPES = {
    n_ints: { label: 'n ثم n رقم', why: 'قراءة عدد ثم مصفوفة بنفس العدد' },
    n_pairs: { label: 'n ثم n سطر، كل سطر رقمين', why: 'قراءة حواف/أزواج' },
    t_cases: { label: 't حالات اختبار', why: 'حالات متعددة في نفس الـ input' },
    grid: { label: 'n و m ثم شبكة', why: 'قراءة شبكة أحرف' },
    n_str: { label: 'n ثم نص', why: 'قراءة طول ثم نص' },
    n_strings: { label: 'n ثم n نص', why: 'قراءة عدد ثم كلمات' },
    n_queries: { label: 'q استعلامات', why: 'قراءة عدد استعلامات ثم استعلامات' },
    array_queries: { label: 'n و q ثم مصفوفة ثم استعلامات', why: 'مصفوفة ثابتة واستعلامات عليها' },
    single_int: { label: 'رقم واحد', why: 'قراءة رقم واحد' },
    two_ints: { label: 'رقمين', why: 'قراءة رقمين' },
    single_string: { label: 'نص واحد', why: 'قراءة نص واحد' },
    unknown: { label: 'مش واضح', why: 'مقدرتش أستنتج شكل الـ input من الكود' }
};

function shape(kind, how) {
    return { kind, label: SHAPES[kind].label, how };
}

// ---------------------------------------------------------------- sample first

/**
 * If the user pasted a sample input, its shape is stronger evidence than any
 * regex: it is the actual format. Line-based, so "n then n pairs" is visible.
 */
function fromSample(sample) {
    const lines = String(sample || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return null;

    const ints = s => s.split(/\s+/).filter(Boolean).every(t => /^-?\d+$/.test(t));
    const tokens = lines[0].split(/\s+/).filter(Boolean);
    const how = 'من الـ sample اللي لزقته';

    if (lines.length === 1) {
        if (tokens.length === 1 && /^-?\d+$/.test(tokens[0])) return shape('single_int', how);
        if (tokens.length === 2 && ints(lines[0])) return shape('two_ints', how);
        if (tokens.length === 1) return shape('single_string', how);
        return null;
    }

    if (tokens.length === 1 && /^\d+$/.test(tokens[0])) {
        const n = Number(tokens[0]);
        const body = lines.slice(1);
        if (body.length === 1 && ints(body[0]) && body[0].split(/\s+/).filter(Boolean).length === n) return shape('n_ints', how);
        if (body.length === 1 && !ints(body[0])) return shape('n_str', how);
        if (body.length === n && body.every(l => ints(l) && l.split(/\s+/).filter(Boolean).length === 2)) return shape('n_pairs', how);
        if (body.length === n && body.every(l => !ints(l))) return shape('n_strings', how);
        if (body.length === n && body.every(ints)) return shape('n_ints', how);
    }

    if (tokens.length === 2 && ints(lines[0])) {
        const [n, m] = tokens.map(Number);
        const body = lines.slice(1);
        if (body.length === n && body.every(l => l.replace(/\s+/g, '').length === m)) return shape('grid', how);
        if (body.length === m && body.every(ints)) return shape('array_queries', how);
    }
    return null;
}

// ---------------------------------------------------------------- code rules

/** C++ rules, most specific first. */
const CPP_RULES = [
    {
        kind: 't_cases',
        test: c => /while\s*\(\s*t\s*--\s*\)/.test(c) || /while\s*\(\s*t\s*\)/.test(c) ||
                  /for\s*\(\s*(?:int\s+)?\w+\s*=\s*0\s*;\s*\w+\s*<\s*t\s*;/.test(c),
        how: 'من while(t--) أو لوب على t في الكود'
    },
    {
        kind: 'array_queries',
        test: c => /cin\s*>>\s*n\s*>>\s*q\b/.test(c) && /(?:while|for)\s*\([^)]*\bq\b/.test(c),
        how: 'من cin >> n >> q مع لوب استعلامات'
    },
    {
        kind: 'n_queries',
        test: c => /cin\s*>>\s*q\b/.test(c) && /(?:while\s*\(\s*q\s*--\s*\)|for\s*\([^)]*<\s*q\b)/.test(c),
        how: 'من cin >> q ولوب على q'
    },
    {
        kind: 'grid',
        test: c => /cin\s*>>\s*n\s*>>\s*m\b/.test(c) &&
                   /(?:char|string\s+\w+\s*\[|vector\s*<\s*vector|vector\s*<\s*string)/.test(c),
        how: 'من cin >> n >> m مع شبكة'
    },
    {
        kind: 'n_pairs',
        test: c => /cin\s*>>\s*n\b/.test(c) &&
                   /for\s*\([^)]*<\s*n\s*;[^)]*\)\s*\{?[^}]{0,120}cin\s*>>\s*\w+\s*>>\s*\w+/.test(c),
        how: 'من cin >> n ولوب بيقرا رقمين في كل دورة'
    },
    {
        kind: 'n_ints',
        test: c => /cin\s*>>\s*n\b/.test(c) &&
                   /(?:cin\s*>>\s*\w+\s*\[|for\s*\([^)]*<\s*n\s*|for\s*\(\s*auto)/.test(c),
        how: 'من cin >> n ولوب على n'
    },
    {
        kind: 'n_str',
        test: c => /cin\s*>>\s*n\s*>>\s*(?:s|str|word)\b|cin\s*>>\s*(?:s|str|word)\s*;/.test(c),
        how: 'من قراءة نص بعد n'
    },
    {
        kind: 'two_ints',
        test: c => /cin\s*>>\s*\w+\s*>>\s*\w+\s*;/.test(c) && !/cin\s*>>\s*n\b/.test(c),
        how: 'من قراءة رقمين'
    },
    {
        kind: 'single_int',
        test: c => /cin\s*>>\s*n\b/.test(c),
        how: 'من cin >> n لوحده'
    }
];

/** Python rules, most specific first. */
const PY_RULES = [
    {
        kind: 't_cases',
        test: c => /t\s*=\s*int\(\s*input/.test(c) && /range\(\s*t\s*\)/.test(c),
        how: 'من for _ in range(t)'
    },
    {
        kind: 'array_queries',
        test: c => /n\s*,\s*q\s*=\s*map\(\s*int/.test(c) && /range\(\s*q\s*\)/.test(c),
        how: 'من n, q = map(int, ...) مع لوب على q'
    },
    {
        kind: 'grid',
        test: c => /n\s*,\s*m\s*=\s*map\(\s*int/.test(c) && /(?:for .*range\(\s*n\s*\)|input\(\))/.test(c),
        how: 'من n, m = map(int, ...)'
    },
    {
        kind: 'n_queries',
        test: c => /q\s*=\s*int\(\s*input/.test(c) && /range\(\s*q\s*\)/.test(c),
        how: 'من q = int(input()) ولوب على q'
    },
    {
        kind: 'n_pairs',
        test: c => /range\(\s*n\s*\)/.test(c) && /=\s*map\(\s*int\s*,\s*input\(\)\.split\(\)\s*\)/.test(c) &&
                   /n\s*=\s*int\(\s*input/.test(c),
        how: 'من لوب على n بيقرا رقمين في كل سطر'
    },
    {
        kind: 'n_ints',
        test: c => /list\s*\(\s*map\s*\(\s*int/.test(c) || /\[int\(x\) for x in input/.test(c) || /sys\.stdin\.read\(\)/.test(c),
        how: 'من list(map(int, ...)) أو sys.stdin.read()'
    },
    {
        kind: 'n_strings',
        test: c => /range\(\s*n\s*\)/.test(c) && /input\(\)\s*$/m.test(c) && !/map\(\s*int/.test(c),
        how: 'من لوب على n بيقرا كلمة كل مرة'
    },
    {
        kind: 'n_str',
        test: c => /n\s*=\s*int\(\s*input/.test(c) && /(?:s|word)\s*=\s*input\(\)/.test(c),
        how: 'من قراءة نص بعد n'
    },
    {
        kind: 'single_string',
        test: c => /(?:s|word)\s*=\s*input\(\)/.test(c) && !/int\(\s*input/.test(c),
        how: 'من قراءة نص واحد'
    },
    {
        kind: 'single_int',
        test: c => /=\s*int\(\s*input\(\)\s*\)/.test(c),
        how: 'من int(input())'
    }
];

/**
 * @param {string} code
 * @param {'cpp'|'py'} lang
 * @param {string} [sample]
 * @returns {Shape}
 */
export function inferShape(code, lang, sample) {
    const src = String(code || '');
    const fromS = fromSample(sample);
    if (fromS) return fromS;

    const rules = lang === 'py' ? PY_RULES : CPP_RULES;
    for (const rule of rules) {
        if (rule.test(src)) return shape(rule.kind, rule.how);
    }
    return shape('unknown', SHAPES.unknown.why);
}

/** Exposed for the tests and for the "shapes we support" list in the UI. */
export const SUPPORTED_SHAPES = Object.keys(SHAPES).filter(k => k !== 'unknown');
