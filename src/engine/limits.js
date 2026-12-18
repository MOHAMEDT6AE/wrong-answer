// Reads the constraints out of a pasted problem statement.
//
// This is deliberately a small, boring parser: it looks for the shapes that
// actually appear in competitive-programming statements ("1 ≤ n ≤ 2·10^5",
// "a_i ≤ 10^9") and gives up quietly when it finds nothing. A wrong guess here
// would produce wrong test sizes, so anything it cannot read falls back to the
// defaults instead of inventing a number.

export const DEFAULT_LIMITS = { maxN: 100000, maxVal: 1000000000, minN: 0, fromStatement: false };

const HARD_CAP_N = 100000;
const HARD_CAP_VAL = 1000000000;

/** "2*10^5", "2·10^5", "100000", "10^9" -> number, or null. */
export function parseMagnitude(raw) {
    if (raw == null) return null;
    const s = String(raw).replace(/[\s*·،]/g, '').replace(/[xX]10\^/, '*10^');
    const pow = s.match(/^(\d+)?\*?10\^(\d+)$/);
    if (pow) {
        const base = pow[1] ? Number(pow[1]) : 1;
        return base * Math.pow(10, Number(pow[2]));
    }
    const plain = Number(String(raw).replace(/[^\d]/g, ''));
    return Number.isFinite(plain) && plain > 0 ? plain : null;
}

/**
 * @param {string} text problem statement (optional)
 * @returns {{maxN:number, maxVal:number, minN:number, fromStatement:boolean, note?:string}}
 */
export function readLimits(text) {
    if (!text || !text.trim()) return { ...DEFAULT_LIMITS };

    let maxN = null, maxVal = null, minN = null;
    let m;

    // upper bound on n: "n ≤ 2*10^5" or "2*10^5 ≥ n" or "1 ≤ n ≤ 2*10^5"
    const upperN = /(?:≤|<=|<=|⩽)\s*([\w^*.·]+)[^\n]{0,24}?\bn\b|n\s*(?:≤|<=|⩽)\s*([\w^*.·]+)/g;
    while ((m = upperN.exec(text))) {
        const v = parseMagnitude(m[1] || m[2]);
        if (v && (!maxN || v > maxN)) maxN = v;
    }

    // lower bound on n: "1 ≤ n", "n ≥ 1"
    const lowerN = /(\d+)\s*(?:≤|<=|⩽)\s*n\b|n\s*(?:≥|>=|⩾)\s*(\d+)/g;
    while ((m = lowerN.exec(text))) {
        const v = Number(m[1] || m[2]);
        if (Number.isFinite(v) && (minN === null || v > minN)) minN = v;
    }

    // element bound: "a_i ≤ 10^9" or a bare "≤ 10^9" left over
    const elem = /(?:a_?i?|a\[i\]|قيمة|القيمة|element|value)[^\n]{0,14}?(?:≤|<=|⩽)\s*([\w^*.·]+)/gi;
    while ((m = elem.exec(text))) {
        const v = parseMagnitude(m[1]);
        if (v && (!maxVal || v > maxVal)) maxVal = v;
    }
    const loose = /(?:≤|<=|⩽)\s*(\d+\s*\*?\s*10\^\d+|\d{4,})/g;
    while ((m = loose.exec(text))) {
        const v = parseMagnitude(m[1]);
        if (v && (!maxVal || v > maxVal)) maxVal = v;
    }

    const capN = Math.min(maxN || DEFAULT_LIMITS.maxN, HARD_CAP_N);
    const capVal = Math.min(maxVal || DEFAULT_LIMITS.maxVal, HARD_CAP_VAL);
    return {
        maxN: capN,
        maxVal: capVal,
        minN: minN === null ? 0 : minN,
        fromStatement: true,
        note: 'من الستيتمنت: n لحد ' + capN + (minN !== null ? ' (وأقل قيمة ' + minN + ')' : '') + '، والقيم لحد ' + capVal
    };
}
