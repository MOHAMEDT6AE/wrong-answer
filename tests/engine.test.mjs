// Engine tests. Pure functions only: no browser, no network, no mocks beyond
// an injected runner. Run with `npm test` (node --test).

import test from 'node:test';
import assert from 'node:assert/strict';

import { inferShape, SUPPORTED_SHAPES } from '../src/engine/shape.js';
import { readLimits, parseMagnitude, DEFAULT_LIMITS } from '../src/engine/limits.js';
import { buildTests, ints } from '../src/engine/tests.js';
import { score, distinctFindings } from '../src/engine/scoring.js';
import { diagnose, explain, stripAnsi, textOf, parseHarnessPayload } from '../src/engine/diagnose.js';
import { wrapPython, PY_HARNESS, toBase64 } from '../src/engine/harness.js';
import { executePlan, evaluateResult } from '../src/engine/plan.js';
import { normalise } from '../src/engine/runner.js';

// ---------------------------------------------------------------- shape

const CPP_CASES = [
    ['int t;cin>>t;while(t--){int n;cin>>n;}', 't_cases'],
    ['int n,q;cin>>n>>q;vector<int>a(n);while(q--){int l,r;cin>>l>>r;}', 'array_queries'],
    ['int q;cin>>q;while(q--){int x;cin>>x;}', 'n_queries'],
    ['int n,m;cin>>n>>m;vector<string> g(n);for(int i=0;i<n;i++)cin>>g[i];', 'grid'],
    ['int n;cin>>n;for(int i=0;i<n;i++){int u,v;cin>>u>>v;}', 'n_pairs'],
    ['int n;cin>>n;vector<int>a(n);for(int i=0;i<n;i++)cin>>a[i];', 'n_ints'],
    ['int a,b;cin>>a>>b;', 'two_ints'],
    ['int n;cin>>n;cout<<n;', 'single_int']
];

test('C++ shape inference covers the common read patterns', () => {
    for (const [code, expected] of CPP_CASES) {
        assert.equal(inferShape(code, 'cpp', '').kind, expected, code);
    }
});

test('Python shape inference covers the common read patterns', () => {
    assert.equal(inferShape('t=int(input())\nfor _ in range(t):\n  pass', 'py', '').kind, 't_cases');
    assert.equal(inferShape('n=int(input())\na=list(map(int,input().split()))', 'py', '').kind, 'n_ints');
    assert.equal(inferShape('s=input()\nprint(s)', 'py', '').kind, 'single_string');
    assert.equal(inferShape('n=int(input())', 'py', '').kind, 'single_int');
});

test('a pasted sample overrides the code guess and reports where it came from', () => {
    const s = inferShape('cin>>n;', 'cpp', '3\n1 2 3');
    assert.equal(s.kind, 'n_ints');
    assert.match(s.how, /sample/);
    assert.equal(inferShape('cin>>n;', 'cpp', '3\n1 2\n2 3\n3 4').kind, 'n_pairs');
    assert.equal(inferShape('cin>>n;', 'cpp', '2 2\n..\n..').kind, 'grid');
});

test('unknown is a real answer, not a guess', () => {
    assert.equal(inferShape('int main(){}', 'cpp', '').kind, 'unknown');
    assert.ok(SUPPORTED_SHAPES.includes('n_pairs'));
});

// ---------------------------------------------------------------- limits

test('parseMagnitude reads the way statements write limits', () => {
    assert.equal(parseMagnitude('2*10^5'), 200000);
    assert.equal(parseMagnitude('10^9'), 1000000000);
    assert.equal(parseMagnitude('100000'), 100000);
    assert.equal(parseMagnitude('abc'), null);
});

test('readLimits picks up the upper and lower bound of n', () => {
    const l = readLimits('1 ≤ n ≤ 2*10^5, 1 ≤ a_i ≤ 10^9');
    assert.equal(l.maxN, 100000);      // hard cap
    assert.equal(l.maxVal, 1000000000);
    assert.equal(l.minN, 1);
    assert.equal(l.fromStatement, true);
});

test('readLimits falls back to defaults instead of inventing numbers', () => {
    const l = readLimits('');
    assert.deepEqual({ maxN: l.maxN, maxVal: l.maxVal, minN: l.minN }, {
        maxN: DEFAULT_LIMITS.maxN, maxVal: DEFAULT_LIMITS.maxVal, minN: DEFAULT_LIMITS.minN
    });
    assert.equal(l.fromStatement, false);
});

// ---------------------------------------------------------------- tests builder

test('every supported shape builds at least three tests with a stated reason', () => {
    const limits = { maxN: 100000, maxVal: 1000000000, minN: 0, fromStatement: false };
    for (const kind of SUPPORTED_SHAPES) {
        const tests = buildTests({ kind }, limits);
        assert.ok(tests.length >= 3, kind + ' has only ' + tests.length + ' tests');
        for (const t of tests) {
            assert.ok(t.stdin.length > 0, kind + '/' + t.id + ' empty stdin');
            assert.ok(t.why && t.why.length > 3, kind + '/' + t.id + ' has no reason');
            assert.ok(t.label && t.label.length > 0);
        }
    }
});

test('test generation is deterministic: same input, same battery', () => {
    const limits = { maxN: 1000, maxVal: 1000, minN: 0, fromStatement: false };
    const a = buildTests({ kind: 'n_ints' }, limits);
    const b = buildTests({ kind: 'n_ints' }, limits);
    assert.deepEqual(a.map(t => t.stdin), b.map(t => t.stdin));
    assert.deepEqual(ints(5, 1, 9, 42), ints(5, 1, 9, 42));
    assert.notDeepEqual(ints(5, 1, 9, 42), ints(5, 1, 9, 43));
});

test('n = 0 is not tested when the statement says n >= 1', () => {
    const withZero = buildTests({ kind: 'n_ints' }, { maxN: 1000, maxVal: 10, minN: 0, fromStatement: true });
    const noZero = buildTests({ kind: 'n_ints' }, { maxN: 1000, maxVal: 10, minN: 1, fromStatement: true });
    assert.ok(withZero.some(t => t.id === 'zero'));
    assert.ok(!noZero.some(t => t.id === 'zero'));
});

// ---------------------------------------------------------------- scoring

test('score subtracts one weight per distinct finding and never goes below zero', () => {
    const one = score([{ kind: 'rte', line: 4, reason: 'x', severity: 'critical' }], { ran: 5, passed: 4 });
    assert.equal(one.score, 60);
    const dupes = score([
        { kind: 'rte', line: 4, reason: 'x', severity: 'critical' },
        { kind: 'rte', line: 4, reason: 'x', severity: 'critical' }
    ], { ran: 5, passed: 3 });
    assert.equal(dupes.score, 60, 'the same crash twice is one deduction');
    const heavy = score([
        { kind: 'ce', line: 1, reason: 'a', severity: 'critical' },
        { kind: 'rte', line: 2, reason: 'b', severity: 'critical' },
        { kind: 'ub', line: 3, reason: 'c', severity: 'critical' }
    ], { ran: 6, passed: 3 });
    assert.equal(heavy.score, 0);
    assert.equal(heavy.deduction, 125);
    assert.match(heavy.basis, /100 ناقص/);
});

test('distinctFindings keeps different lines apart', () => {
    const list = distinctFindings([
        { kind: 'ub', line: 3, reason: 'a' },
        { kind: 'ub', line: 9, reason: 'a' }
    ]);
    assert.equal(list.length, 2);
});

// ---------------------------------------------------------------- diagnose

test('sanitizer output yields a line and a reason', () => {
    const raw = '\u001b[1m/app/example.cpp:11:9:\u001b[1m\u001b[31m runtime error: \u001b[1m signed integer overflow: 1000000000 + 2000000000 cannot be represented in type int';
    const d = diagnose(raw);
    assert.equal(d.line, 11);
    assert.match(d.message, /signed integer overflow/);
    assert.ok(!stripAnsi(raw).includes('\u001b'));
});

test('explain maps the failures we actually see to a fix', () => {
    assert.match(explain('runtime error: signed integer overflow: 1 + 2', 'cpp').fix, /long long/);
    assert.match(explain('IndexError: list index out of range', 'py').fix, /range\(n\)/);
    assert.match(explain('AddressSanitizer: heap-buffer-overflow', 'cpp').why, /array/);
});

test('textOf flattens Compiler Explorer stderr parts', () => {
    assert.equal(textOf([{ text: 'a' }, { tag: { line: 2 }, text: 'b' }, null]), 'a\nb\n');
});

// ---------------------------------------------------------------- harness

test('Python source survives the base64 round trip, including Arabic', () => {
    const src = 'print("مرحبا")\nn = 3\n';
    const wrapped = wrapPython(src);
    assert.ok(wrapped.includes(toBase64(src)));
    assert.ok(!wrapped.includes('__B64__'));
    assert.match(PY_HARNESS, /sys\.settrace/);
});

test('the harness payload is read off stderr and nothing else', () => {
    const payload = JSON.stringify({ kind: 'error', error: 'IndexError: x', line: 7, vars: { i: '3' }, history: [7] });
    assert.equal(parseHarnessPayload('noise\n@@WA@@' + payload + '\n').line, 7);
    assert.equal(parseHarnessPayload('noise only'), null);
});

// ---------------------------------------------------------------- runner mapping

test('normalise distinguishes a build failure from a crash from a clean run', () => {
    const ce = normalise({
        buildResult: { code: 1, stderr: [{ tag: { line: 4, text: 'error: expected ;' }, text: 'x' }] },
        code: -1, didExecute: false
    });
    assert.equal(ce.status, 'ce');
    assert.equal(ce.line, 4);

    const rte = normalise({
        buildResult: { code: 0 }, code: 139,
        stderr: [{ text: 'Program terminated with signal SIGSEGV' }]
    });
    assert.equal(rte.status, 'rte');
    assert.match(rte.message, /SIGSEGV/);

    const ok = normalise({ buildResult: { code: 0 }, code: 0, stdout: [{ text: '42' }], stderr: [], execTime: 12 });
    assert.equal(ok.status, 'ok');
    assert.equal(ok.stdout, '42');
    assert.equal(ok.ms, 12);
});

// ---------------------------------------------------------------- plan

function fakeRunner(map) {
    const calls = [];
    const fn = async ({ stdin }) => {
        calls.push({ stdin });
        const key = Object.keys(map).find(k => stdin.startsWith(k));
        return key ? map[key] : { status: 'ok', stdout: '6', stderr: '', exitCode: 0, ms: 5 };
    };
    fn.calls = calls;
    return fn;
}

const LIMITS = { maxN: 1000, maxVal: 1000000000, minN: 0, fromStatement: false };

test('a sanitizer warning on a zero exit code is still reported as UB', async () => {
    const runner = fakeRunner({
        '3\n1000000000': {
            status: 'ok', stdout: '-1294967296', exitCode: 0, ms: 8, line: 11,
            stderr: 'example.cpp:11:9: runtime error: signed integer overflow: 1000000000 + 1000000000 cannot be represented in type int'
        }
    });
    const out = await executePlan({ lang: 'cpp', code: 'x', shape: { kind: 'n_ints' }, limits: LIMITS, runner });
    assert.equal(out.findings.length, 1);
    assert.equal(out.findings[0].kind, 'ub');
    assert.equal(out.findings[0].line, 11);
    assert.ok(out.passed >= 1);
});

test('a transport failure stops the run and says why', async () => {
    const runner = async () => ({ status: 'error', message: 'محرك التشغيل ماردش', stdout: '', stderr: '', exitCode: -1, ms: 0 });
    const out = await executePlan({ lang: 'cpp', code: 'x', shape: { kind: 'n_ints' }, limits: LIMITS, runner });
    assert.equal(out.aborted, true);
    assert.match(out.notice, /ماردش/);
    assert.equal(out.findings.length, 0);
});

test('a reference solution turns a silent wrong answer into a finding', async () => {
    const runner = async ({ source }) => ({
        status: 'ok',
        stdout: source === 'REF' ? '6' : '7',
        stderr: '', exitCode: 0, ms: 3
    });
    const out = await executePlan({ lang: 'cpp', code: 'MINE', ref: 'REF', shape: { kind: 'n_ints' }, limits: LIMITS, runner });
    assert.ok(out.findings.some(f => f.kind === 'wa' && f.actual === '7' && f.expected === '6'));
});

test('a repeated case with different output is caught as unreset state', async () => {
    const runner = async () => ({ status: 'ok', stdout: '6\n9', stderr: '', exitCode: 0, ms: 3 });
    const out = await executePlan({ lang: 'cpp', code: 'x', shape: { kind: 't_cases' }, limits: LIMITS, runner });
    const reset = out.findings.find(f => f.kind === 'reset');
    assert.ok(reset, 'reset finding expected');
    assert.equal(reset.actual, '9');
});

test('evaluateResult reads the Python harness instead of the raw traceback', () => {
    const hits = evaluateResult({
        lang: 'py',
        test: { label: 't', why: 'w', stdin: '1\n' },
        res: { status: 'rte', stdout: '', exitCode: 1, ms: 4, stderr: '@@WA@@' + JSON.stringify({ kind: 'error', error: 'IndexError: list index out of range', line: 9, vars: { i: '3' }, history: [8, 9] }) }
    });
    assert.equal(hits.length, 1);
    assert.equal(hits[0].line, 9);
    assert.equal(hits[0].vars.i, '3');
});
