// Python side of the tracer.
//
// The user's program is base64-encoded into this harness and executed under
// sys.settrace. The harness reports one JSON line on stderr:
//   {kind: "ok"|"ce"|"error", error, line, vars, history}
// `history` is the last executed line numbers, `vars` the locals of the frame
// that was alive when the exception was raised. Nothing is evaluated twice and
// no exception is swallowed: the original behaviour of the program is kept.

export const PY_HARNESS = [
    'import sys, json, base64',
    'SRC = base64.b64decode("__B64__").decode("utf-8")',
    'PATH = "prog.py"',
    'info = {"kind": "ok", "error": None, "line": None, "vars": {}, "history": []}',
    'try:',
    '    code = compile(SRC, PATH, "exec")',
    'except SyntaxError as e:',
    '    info["kind"] = "ce"',
    '    info["error"] = "SyntaxError: " + str(e.msg)',
    '    info["line"] = e.lineno',
    '    sys.stderr.write("@@WA@@" + json.dumps(info) + "\\n")',
    '    sys.exit(0)',
    'hist = []',
    'fr = [None]',
    'def tr(frame, event, arg):',
    '    if event == "line":',
    '        if frame.f_code.co_filename == PATH:',
    '            hist.append(frame.f_lineno)',
    '            if len(hist) > 20000:',
    '                del hist[:10000]',
    '            fr[0] = frame',
    '    return tr',
    'sys.settrace(tr)',
    'try:',
    '    exec(code, {"__name__": "__main__", "__file__": PATH})',
    'except SystemExit:',
    '    pass',
    'except BaseException as e:',
    '    tb = e.__traceback__',
    '    line = None',
    '    while tb is not None:',
    '        if tb.tb_frame.f_code.co_filename == PATH:',
    '            line = tb.tb_lineno',
    '        tb = tb.tb_next',
    '    info["kind"] = "error"',
    '    info["error"] = type(e).__name__ + ": " + str(e)[:200]',
    '    info["line"] = line',
    '    f = fr[0]',
    '    if f is not None:',
    '        vals = {}',
    '        for k, v in list(f.f_locals.items()):',
    '            if k.startswith("__"):',
    '                continue',
    '            try:',
    '                vals[k] = repr(v)[:90]',
    '            except Exception:',
    '                vals[k] = "?"',
    '            if len(vals) >= 10:',
    '                break',
    '        info["vars"] = vals',
    'finally:',
    '    sys.settrace(None)',
    '    info["history"] = hist[-14:]',
    '    sys.stderr.write("@@WA@@" + json.dumps(info) + "\\n")',
    ''
].join('\n');

/** UTF-8 safe base64, so Arabic identifiers and comments survive the round trip. */
export function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
}

/** Wrap the user's Python source in the harness. */
export function wrapPython(source) {
    return PY_HARNESS.replace('__B64__', toBase64(source));
}
