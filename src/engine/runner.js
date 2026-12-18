// The only module that talks to the outside world.
//
// It compiles and executes a program on Compiler Explorer and returns a
// normalised result. Every failure mode is turned into a result object rather
// than a thrown error, because a judge's network being slow is not the same as
// the user's code being wrong: the UI must be able to tell those apart.
//
// Security notes that live here:
//  - user code is never executed in this page (no eval, no WASM interpreter);
//  - the request body is the only thing that leaves the browser;
//  - size guards run before the request, so an oversized paste never ships;
//  - every request has an AbortController timeout.

import { COMPILERS, ENDPOINT, GUARDS } from '../config.js';
import { diagnose, textOf, stripAnsi } from './diagnose.js';

export class GuardError extends Error {
    constructor(message) { super(message); this.name = 'GuardError'; }
}

function guard(lang, source, stdin) {
    const bytes = new TextEncoder().encode(source).length;
    if (bytes > GUARDS.maxCodeBytes) throw new GuardError('الكود أكبر من ' + Math.round(GUARDS.maxCodeBytes / 1024) + 'KB. قلّل الكود أو استخدم ملف أصغر.');
    if (new TextEncoder().encode(stdin).length > GUARDS.maxStdinBytes) throw new GuardError('الـ input المولّد أكبر من الحد المسموح.');
    if (!COMPILERS[lang]) throw new GuardError('لغة مش مدعومة: ' + lang);
}

/**
 * @param {{lang:'cpp'|'py', source:string, stdin:string, mode:'sanitize'|'fast',
 *          fetchImpl?:Function, timeoutMs?:number}} opts
 * @returns {Promise<{status:'ok'|'ce'|'rte'|'tle'|'error', stdout:string, stderr:string,
 *                    exitCode:number, ms:number, line?:number, message?:string}>}
 */
export async function runCode(opts) {
    const { lang, source, stdin, mode } = opts;
    const fetchImpl = opts.fetchImpl || globalThis.fetch;
    const timeoutMs = opts.timeoutMs || GUARDS.requestTimeoutMs;

    try {
        guard(lang, source, stdin);
    } catch (e) {
        return { status: 'error', stdout: '', stderr: '', exitCode: -1, ms: 0, message: e.message };
    }

    const cfg = COMPILERS[lang];
    const body = {
        source,
        options: {
            userArguments: cfg.flags[mode] || '',
            executeParameters: { args: [], stdin },
            compilerOptions: { executorRequest: true, skipAsm: true },
            filters: { execute: true }
        },
        lang: cfg.langId
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
        res = await fetchImpl(ENDPOINT + '/' + cfg.id + '/compile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal
        });
    } catch (e) {
        clearTimeout(timer);
        const aborted = e && e.name === 'AbortError';
        return {
            status: 'error', stdout: '', stderr: '', exitCode: -1, ms: 0,
            message: aborted
                ? 'محرك التشغيل ماردش في ' + Math.round(timeoutMs / 1000) + ' ثانية. جرّب تاني.'
                : 'مش قادر أوصل لمحرك التشغيل (الشبكة أو الموقع رافض الطلب).'
        };
    }
    clearTimeout(timer);

    if (!res.ok) {
        return {
            status: 'error', stdout: '', stderr: '', exitCode: -1, ms: 0,
            message: 'محرك التشغيل رجّع ' + res.status + '. جرّب تاني بعد شوية.'
        };
    }

    let json;
    try { json = await res.json(); } catch {
        return { status: 'error', stdout: '', stderr: '', exitCode: -1, ms: 0, message: 'رد المحرك مش JSON صالح.' };
    }
    return normalise(json);
}

/** Map one Compiler Explorer response onto our result shape. Exported for tests. */
export function normalise(json) {
    const build = json.buildResult;
    const buildFailed = build && typeof build.code === 'number' && build.code !== 0;
    const stdout = textOf(json.stdout);
    const stderr = stripAnsi(textOf(json.stderr));
    const ms = typeof json.execTime === 'number' ? json.execTime : 0;

    if (buildFailed) {
        let tag = null;
        for (const part of build.stderr || []) {
            if (part && part.tag && typeof part.tag.line === 'number') { tag = part.tag; break; }
        }
        const raw = stripAnsi(textOf(build.stderr));
        const pySyntax = raw.match(/(SyntaxError|IndentationError)[^\n]*/);
        const d = diagnose(raw);
        return {
            status: 'ce', stdout: '', stderr: raw, exitCode: build.code, ms,
            line: (tag && tag.line) || d.line,
            message: (tag && stripAnsi(tag.text).trim()) || (pySyntax ? pySyntax[0] : 'compilation failed')
        };
    }

    if (json.timedOut) {
        return { status: 'tle', stdout, stderr, exitCode: -1, ms, message: 'البرنامج عدّى وقت التنفيذ المسموح.' };
    }

    if (typeof json.code === 'number' && json.code !== 0) {
        const d = diagnose(stderr);
        const pySyntax = stderr.match(/(SyntaxError|IndentationError)[^\n]*/);
        if (pySyntax) return { status: 'ce', stdout, stderr, exitCode: json.code, ms, line: d.line, message: pySyntax[0] };
        return { status: 'rte', stdout, stderr, exitCode: json.code, ms, line: d.line, message: d.message || ('انتهى بكود خطأ ' + json.code) };
    }

    // Exit code 0 does not mean "clean": UBSan reports and keeps going.
    const d = diagnose(stderr);
    return { status: 'ok', stdout, stderr, exitCode: 0, ms, line: d.line, message: d.message };
}
