// The whole application state, in one flat object.
//
// There is exactly one source of truth and it lives in memory: nothing is
// written to localStorage, cookies or a server, on purpose (see SECURITY.md).

import { DEFAULT_CODE } from './config.js';

export function createState() {
    return {
        lang: 'cpp',
        code: DEFAULT_CODE.cpp,
        statement: '',
        sample: '',
        ref: '',
        busy: false,
        editing: true,
        cooldownUntil: 0,
        notice: null,
        steps: [],          // live progress, one entry per test
        findings: [],
        ran: 0,
        passed: 0,
        shape: null,
        limits: null,
        elapsedMs: 0,
        result: null        // last completed run (see engine/plan.js)
    };
}
