// Single source of truth for everything tunable: compiler targets, the scoring
// weights, and the hard guards the app enforces on every run. Judges and
// maintainers should be able to change behaviour without hunting through files.

/** Compiler Explorer targets. `sanitize` builds carry debug info + sanitizers. */
export const COMPILERS = {
    cpp: {
        label: 'C++',
        id: 'g132',                 // gcc 13.2 on Compiler Explorer
        langId: 'c++',
        flags: {
            sanitize: '-O1 -g -fsanitize=address,undefined -std=c++17',
            fast: '-O2 -std=c++17'
        }
    },
    py: {
        label: 'Python',
        id: 'python315',            // cpython 3.15 on Compiler Explorer
        langId: 'python',
        flags: { sanitize: '', fast: '' }
    }
};

/** The only network origin the app talks to. Also enforced by the CSP in index.html. */
export const ENDPOINT = 'https://godbolt.org/api/compiler';

/**
 * Score = 100 minus the deduction of every finding the run actually produced.
 * A kind is deducted once per distinct finding (same kind + same line + same
 * reason counts once), never per test that happened to trigger it.
 */
export const WEIGHTS = { ce: 60, rte: 40, wa: 30, reset: 25, ub: 25, tle: 20 };

export const KIND_LABEL = {
    ce: 'مش بيتكومبايل',
    rte: 'وقوع (crash)',
    ub: 'undefined behavior',
    tle: 'بطء',
    wa: 'إجابة غلط',
    reset: 'state مش بتتصفّر'
};

/** Guards applied in code, and printed in the security panel so they are checkable. */
export const GUARDS = {
    maxCodeBytes: 64 * 1024,
    maxRefBytes: 64 * 1024,
    maxStdinBytes: 512 * 1024,
    maxTestsPerRun: 8,
    concurrency: 3,
    cooldownMs: 4000,           // minimum gap between two runs from one tab
    requestTimeoutMs: 45000,
    maxRunMs: 180000
};

/** Shown in the UI so the CSP is not just a claim in a doc. */
export const CSP = "default-src 'self'; connect-src https://godbolt.org; img-src 'self' data:; " +
    "style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

export const DEFAULT_CODE = {
    cpp: [
        '#include <bits/stdc++.h>',
        'using namespace std;',
        '',
        'int main() {',
        '    int n;',
        '    cin >> n;',
        '    vector<int> a(n);',
        '    for (int i = 0; i < n; i++) cin >> a[i];',
        '',
        '    int total = 0;',
        '    for (int i = 0; i < n; i++) total += a[i];',
        '',
        '    cout << total << "\\n";',
        '    return 0;',
        '}',
        ''
    ].join('\n'),
    py: [
        'import sys',
        '',
        'data = sys.stdin.read().split()',
        'n = int(data[0])',
        'a = list(map(int, data[1:1 + n]))',
        '',
        'total = 0',
        'for i in range(n + 1):',
        '    total += a[i]',
        '',
        'print(total)',
        ''
    ].join('\n')
};
