/* Wrong Answer — app layer: the tool's surface, one fix button, and a guard around the engine. */
(function () {
  'use strict';

  var KEEP_BOOK = 'دفتر الأخطاء';
  var DROP_SECTIONS = ['خيارات إضافية', 'إزاي طلع الرقم ده', 'سؤال تاني'];
  var CANNED = ['إيه الغلطة', 'فين الغلطة', 'أصلّحها إزاي', 'أصلحها ازاي', 'إيه معنى الرسالة', 'ليه؟'];

  function txt(el) { return (el && (el.innerText || el.textContent) || '').trim(); }
  function starts(el, s) { return txt(el).indexOf(s) === 0; }

  /* ------------------------------------------------ language selector */
  function langHost() {
    var host = document.getElementById('vsLangHost');
    if (host) return host;
    var bar = document.querySelector('.topbar');
    if (!bar) return null;
    host = document.createElement('div');
    host.id = 'vsLangHost';
    host.className = 'vs-lang';
    var spacer = bar.querySelector('.spacer');
    if (spacer && spacer.nextSibling) bar.insertBefore(host, spacer.nextSibling);
    else bar.appendChild(host);
    return host;
  }

  var ALLOWED_LANGS = ['cpp', 'python', 'c', 'java', 'kotlin', 'go', 'rust', 'swift', 'js', 'html'];

  function trimLangs() {
    var sel = document.getElementById('langSelect');
    if (!sel) return;
    [].slice.call(sel.options).forEach(function (o) {
      if (ALLOWED_LANGS.indexOf(o.value) < 0) o.remove();
    });
  }

  function moveLang() {
    trimLangs();
    var sel = document.getElementById('langSelect');
    if (!sel) return;
    var host = langHost();
    if (host && sel.parentElement !== host) host.appendChild(sel);
  }

  /* ------------------------------------------------------ panel tidy-up */

  /* ------------------------------------------------------- the mark
     Three shapes for the same idea, all in the tool's own language: a dark tile,
     one blue accent. ?icon=1|2|3 previews them. */
  var ICON_TILE = '<rect x="1" y="1" width="30" height="30" rx="7.5" fill="#1e1e1e" stroke="#3b3b3b" stroke-width="1"/>';
  /* one palette only: #1e1e1e tile, #3b3b3b edge, #d4d4d4 text, #0078d4 accent */
  var ICONS = {
    /* A — the two letters drawn, not typed: W in grey line, A in blue */
    1: '<path d="M5 10.6 8.2 21.6 11.1 15.4 14 21.6 17.2 10.6" fill="none" stroke="#d4d4d4" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>' +
       '<path d="M17.6 21.6 22 10.4 26.4 21.6" fill="none" stroke="#0078d4" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>' +
       '<path d="M19.4 17.9H24.6" stroke="#0078d4" stroke-width="2.3" stroke-linecap="round"/>',
    /* B — the full name, two lines, for the avatar and the big header lockup */
    2: '<text x="16" y="14.8" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="7.6" font-weight="800" letter-spacing="-0.45" fill="#d4d4d4">Wrong</text>' +
       '<text x="16" y="23.6" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="7.6" font-weight="800" letter-spacing="-0.45" fill="#0078d4">Answer</text>',
    /* C — the name inside a code shape: a chevron, the letters, a cursor */
    3: '<path d="M5.4 11.6 9.4 16l-4 4.4" fill="none" stroke="#9d9d9d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
       '<text x="17.8" y="20.4" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="12" font-weight="800" letter-spacing="-0.8" fill="#d4d4d4">WA</text>' +
       '<rect x="23.2" y="12.2" width="2.8" height="8.8" rx="0.7" fill="#0078d4"/>'
  };
  /* the wide lockup, used as the name in the bar: «Wrong» in grey, «Answer» in blue */
  var WORDMARK = '<span class="wa-w1">Wrong</span> <span class="wa-w2">Answer</span>';

  function iconSvg(v, size) {
    var body = ICONS[v] || ICONS[1];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="' + (size || 20) + '" height="' + (size || 20) + '">' + ICON_TILE + body + '</svg>';
  }

  function applyIcon() {
    var m = /[?&]icon=([123])/.exec(location.search);
    var v = m ? parseInt(m[1], 10) : 1;
    var link = document.querySelector('link[rel~="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.type = 'image/svg+xml';
    link.href = 'data:image/svg+xml,' + encodeURIComponent(iconSvg(v, 32));
    var mark = document.querySelector('.brand .vsmark');
    if (mark && !mark.querySelector('svg')) {
      mark.innerHTML = iconSvg(v === 2 ? 1 : v, 20); /* B carries the name, so the bar keeps the monogram */
      mark.style.background = 'none';
      mark.style.width = '20px';
      mark.style.height = '20px';
      mark.style.borderRadius = '0';
      mark.style.padding = '0';
    }
    var name = document.getElementById('brandName');
    if (name && !name.querySelector('.wa-w1')) name.innerHTML = WORDMARK;
  }

  function tidy() {
    var plain = document.getElementById('btnPlainRun');
    if (plain && plain.style.display !== 'none') plain.style.display = 'none';
    /* the memory check is a C/C++ sanitizer run: it means nothing on other languages */
    var deep = document.getElementById('btnDeep');
    if (deep) {
      var cppLike = currentLang === 'cpp' || currentLang === 'c';
      deep.style.display = cppLike ? '' : 'none';
    }

    var left = document.getElementById('leftSide');
    if (left) {
      left.querySelectorAll('.sect').forEach(function (s) {
        s.style.display = (s.id === 'bookSect') ? '' : 'none';
      });
    }
    /* lang note (Java public / Go slow) must stay visible: move it by the selector */
    var note = document.getElementById('langNote'), host = document.getElementById('vsLangHost');
    if (note && host && note.parentElement !== host) { host.appendChild(note); }
    var right = document.getElementById('rightSide');
    if (right) {
      ['scoreDetail','aiMore'].forEach(function (id) {
        var s = document.getElementById(id); if (s) s.style.display = 'none';
      });
      right.querySelectorAll('button[data-ai]').forEach(function (b) {
        if (['explain_error','find_bug','suggest_fix','explain_message'].indexOf(b.getAttribute('data-ai')) >= 0) {
          b.style.display = 'none';
          var row = b.parentElement;
          if (row && row !== right) {
            var live = [].filter.call(row.children, function (k) {
              return k.tagName === 'BUTTON' && k.style.display !== 'none';
            });
            if (row.children.length && !live.length && row.querySelectorAll('textarea, input').length === 0) {
              row.style.display = 'none';
            }
          }
        }
      });
    }
  }

  function openBook() {
    var left = document.getElementById('leftSide');
    if (!left) return;
    left.querySelectorAll('.sect').forEach(function (s) {
      if (s.id === 'bookSect' && !s.hasAttribute('data-opened')) {
        s.setAttribute('data-opened', '1');
        s.open = true;
      }
    });
  }

  function brand() {
    var b = document.querySelector('.brand');
    if (b && !b.querySelector('.vsmark')) {
      var m = document.createElement('span');
      m.className = 'vsmark';
      m.textContent = '?';
      b.insertBefore(m, b.firstChild);
    }
  }

  /* --------------------------------------------- the one AI fix button */
  function note(msg) {
    var t = document.getElementById('verdictTitle');
    var s = document.getElementById('verdictSub');
    if (t) t.textContent = msg;
    if (s) s.textContent = '';
  }

  /* ==================================================== verified repair
     One click does not "ask for a fix" — it produces candidates, runs every
     candidate on a copy of the code with the real compiler and the same tests,
     and only keeps the one that actually passes. Nothing is claimed unless it
     was measured on this exact code. */
  function appRun() {
    try { return (typeof state !== 'undefined') ? state.last : null; } catch (e) { return null; }
  }
  function refCode() { var r = document.getElementById('refsol'); return r ? r.value : ''; }
  function suiteTests(run) {
    return (run.tests || []).map(function (x) { return { name: x.name, input: x.input, stateCheck: !!x.stateCheck }; });
  }

  /* Compare the patched run with the run the student started from: a test that
     passed before and fails now is a regression; a test that failed before and
     fails now is either the same fault or a test this program cannot answer.
     That is the difference between «the fault is still there» and «this test is
     not usable here». */
  function compareRows(base, now) {
    var b = {}, n = {};
    (base || []).forEach(function (r) { b[r.name] = r.status; });
    (now || []).forEach(function (r) { n[r.name] = r.status; });
    var fixed = [], remaining = [], regressed = [];
    Object.keys(n).forEach(function (k) {
      if (n[k] !== 'pass') {
        remaining.push(k);
        if (b[k] === 'pass') regressed.push(k);
      } else if (b[k] && b[k] !== 'pass') fixed.push(k);
    });
    return { fixed: fixed, remaining: remaining, regressed: regressed };
  }

  /* 'pass'    every test passes
     'partial' the patch removed faults and broke nothing, but a test that was
               already failing still fails (usually a test the program itself
               cannot answer, like a sample input of the wrong shape)
     'fail'    it broke something, or fixed nothing
     'unknown' the engine never answered — never treat that as a failure */
  async function measure(code, run) {
    try {
      var r = await runSuite(code, run.langId, suiteTests(run), { refCode: refCode() });
      if (!r || (r.runnerErrors && r.runnerErrors.length)) return { state: 'unknown' };
      var cmp = compareRows(run.rows || run.tests, r.rows);
      if (!cmp.remaining.length && !(r.notes || []).length) return { state: 'pass', run: r, cmp: cmp };
      if (!cmp.regressed.length && cmp.fixed.length) return { state: 'partial', run: r, cmp: cmp };
      return { state: 'fail', run: r, cmp: cmp };
    } catch (e) { return { state: 'unknown' }; }
  }

  /* swap one comparison operator, leaving <<, >> and -> alone */
  function flips(line) {
    var map = { '<=': '>=', '>=': '<=', '<': '>', '>': '<' };
    var marks = [], i = 0;
    while (i < line.length) {
      if (line.substr(i, 2) === '<<' || line.substr(i, 2) === '>>' || line.substr(i, 2) === '->') { i += 2; continue; }
      var op = null;
      if (line.substr(i, 2) === '<=') op = '<=';
      else if (line.substr(i, 2) === '>=') op = '>=';
      else if (line[i] === '<') op = '<';
      else if (line[i] === '>') op = '>';
      if (op) { marks.push([i, op]); i += op.length; continue; }
      i++;
    }
    return marks.map(function (m) {
      return line.slice(0, m[0]) + map[m[1]] + line.slice(m[0] + m[1].length);
    });
  }

  /* the four faults a student hits most, written as real edits, ranked by how
     close they sit to the line the scanner blamed */
  function candidates(code, langId, notes) {
    var lines = code.split('\n'), out = [];
    var py = langId === 'python';
    function near(ln) {
      var d = 99;
      notes.forEach(function (n) { if (n.line) d = Math.min(d, Math.abs(n.line - ln)); });
      return d;
    }
    function push(ln, repl, rule, why, rank) {
      if (!repl || repl === lines[ln - 1]) return;
      if (out.some(function (c) { return c.line === ln && c.repl === repl; })) return;
      out.push({ line: ln, repl: repl, rule: rule, why: why, rank: rank, near: near(ln) });
    }
    function insert(at, ins, rule, why, rank) {
      if (!ins || at < 1 || at > lines.length + 1) return;
      out.push({ at: at, ins: ins, rule: rule, why: why, rank: rank, near: near(at) });
    }
    var reasons = notes.map(function (n) { return (n.kind || '') + ' ' + String(n.reason || '').toLowerCase(); }).join(' | ');
    var overflow = /overflow/.test(reasons);
    var wrongish = /(^|\W)wa(\W|$)|expected|identical cases|state|reset/.test(reasons);

    lines.forEach(function (L, i) {
      var ln = i + 1;

      /* 1. a loop that walks one step past the array */
      var m = L.match(/^\s*for\s*\(\s*(?:[A-Za-z_][\w:<>, ]*?\s+)?([A-Za-z_]\w*)\s*=\s*[^;]*;\s*\1\s*<=\s*([^;]+);/);
      if (m) {
        var v = m[1], lim = m[2].trim();
        var body = lines.slice(i, Math.min(lines.length, i + 6)).join('\n');
        if (new RegExp('\\b' + v + '\\s*\\]').test(body)) {
          push(ln, L.replace(new RegExp('\\b' + v + '\\s*<=\\s*'), v + ' < '), 'bound',
            'اللوب كان بيلف مرة زيادة وبيوصل لمكان مش موجود في المصفوفة. شرط اللوب بقى ' + v + ' < ' + lim + ' بدل <=، فبيقف عند آخر عنصر موجود.', 6);
        }
      }

      /* 1b. the same slip written as range(n + 1) */
      if (py) {
        var r1 = L.match(/range\(\s*([A-Za-z_]\w*)\s*\+\s*1\s*\)/);
        if (r1) {
          var pv = L.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+range/);
          var bodyP = lines.slice(i, Math.min(lines.length, i + 6)).join('\n');
          if (pv && new RegExp('\\b' + pv[1] + '\\s*\\]').test(bodyP)) {
            push(ln, L.replace(r1[0], 'range(' + r1[1] + ')'), 'bound',
              'اللوب كان بيلف مرة زيادة (range(' + r1[1] + ' + 1)) وبيروح لمكان مش موجود في الليستة. بقى range(' + r1[1] + ') فبيقف عند آخر عنصر.', 6);
          }
        }
      }

      /* 2. a container handed to a function by value, so the change is thrown away */
      if (!py) {
        var sig = L.match(/^\s*(?:static\s+|inline\s+)?(?:void|int|long\s+long|long|double|float|bool|auto|string)\s+\w+\s*\(([^)]*)\)\s*\{?\s*$/);
        if (sig && /(?:vector|map|set|deque|array)\s*<|string/.test(sig[1]) && sig[1].indexOf('&') < 0) {
          var params = sig[1].replace(/((?:vector|map|set|deque|array)\s*<[^<>]*>|string)(\s+)([A-Za-z_]\w*)/g, '$1& $3');
          if (params !== sig[1]) {
            push(ln, L.replace(sig[1], params), 'byref',
              'الدالة كانت بتاخد نسخة من المصفوفة، فأي تعديل جواها كان بيضيع. زوّدت & فبقت تشتغل على الأصل نفسه.', 5);
          }
        }
      }

      /* 3. an accumulator that cannot hold the numbers it is asked to hold */
      if (overflow && !py) {
        var acc = L.match(/^(\s*)int\s+([A-Za-z_]\w*)\s*=\s*0\s*;/);
        if (acc) {
          push(ln, L.replace(/\bint\b/, 'long long'), 'wide',
            'المتغير ده كان int والأرقام اللي بيجمعها أكبر من اللي بيشيله. بقى long long فبقى يشيلها كلها.', 5);
        }
      }

      /* 4. a comparison that reads the wrong way round — only inside a real
         condition, never inside vector<int> or #include */
      var looksCond = /\b(?:if|while|for)\s*\(|\?/.test(L) && !/(?:vector|map|set|deque|array|pair|tuple|template)\s*<|#include/.test(L);
      if (wrongish && looksCond) {
        flips(L).forEach(function (f) {
          push(ln, f, 'flip',
            'المقارنة كانت معكوسة، فالكود كان بيختار الطرف الغلط ويدي نتيجة غلط من غير أي خطأ. قلبتها وجرّبتها على كل التجارب.', 3);
        });
      }
    });

    /* 5. something that is added to across cases but never reset */
    if (wrongish) {
      lines.forEach(function (L, i) {
        if (!/^\s*(?:for|while)\s*\(|^\s*while\s+/.test(L)) return;
        var body = lines.slice(i + 1, Math.min(lines.length, i + 14)).join('\n');
        var incs = body.match(/\b([A-Za-z_]\w*)\s*(?:\+\+|--|\+=|-=)/g) || [];
        var seen = {};
        incs.forEach(function (t) {
          var name = t.match(/\b([A-Za-z_]\w*)\b/)[1];
          if (seen[name] || !/^\s*(?:int|long\s+long|long|double|float)\s+/.test('') ) { }
          if (seen[name]) return;
          seen[name] = 1;
          var declared = new RegExp('\\b(?:int|long\\s+long|long|double|float)\\s+' + name + '\\b');
          if (!declared.test(lines.slice(0, i).join('\n'))) return;
          if (new RegExp('\\b' + name + '\\s*=\\s*0\\s*;').test(body)) return;
          var indent = (L.match(/^\s*/)[0] || '') + (py ? '    ' : '    ');
          insert(i + 2, name + ' = 0;', 'reset',
            'المتغير ' + name + ' كان بيتجمع على كل الحالات ومبيتصفّرش، فالنتيجة بتطلع غلط من الحالة التانية. صفّرته في أول اللوب.', 4);
          void indent;
        });
      });
    }

    out.sort(function (a, b) { return (b.rank - a.rank) || (a.near - b.near) || ((a.line || a.at) - (b.line || b.at)); });
    return out;
  }

  async function localRepair(run, code, say) {
    /* a fault the scanner could not pin to a line still has a shape: a container
       passed by value, a counter that is never reset, a type too small to hold
       the sum. Those rules do not need a line, so keep every note. */
    var notes = (run.notes || []).slice();
    if (!notes.length) return null;
    var list = candidates(code, run.langId, notes);
    var tried = 0, best = null;
    for (var i = 0; i < list.length; i++) {
      var patched = applyCandidate(code, list[i]);
      if (!patched) continue;
      tried++;
      say(L2('بجرّب تصليح على نسخة من الكود…', 'Trying a fix on a copy of the code…'));
      var r = await measure(patched, run);
      if (r.state === 'unknown') return { unknown: true };
      if (r.state === 'pass') return { code: patched, cand: list[i], tried: tried, cmp: r.cmp, full: true };
      if (r.state === 'partial' && (!best || r.cmp.fixed.length > best.cmp.fixed.length)) {
        best = { code: patched, cand: list[i], cmp: r.cmp, tried: tried };
      }
    }
    return { tried: tried, best: best };
  }

  function failEvidence(patchedCode, after) {
    var parts = ['RETRY: the patch below still fails the same tests. THIS IS THE PATCHED FILE:'];
    parts.push(patchedCode.split('\n').map(function (l, i) { return (i + 1) + ' | ' + l; }).join('\n'));
    parts.push('');
    parts.push('WHAT THE RECHECK ACTUALLY FOUND:');
    var any = false;
    ((after && after.notes) || []).forEach(function (n) {
      any = true;
      parts.push('  line ' + (n.line == null ? '?' : n.line) + ' [' + n.kind + ']: ' + String(n.reason || '').slice(0, 200));
    });
    if (!any) parts.push('  (a test that used to pass now fails)');
    parts.push('');
    parts.push('Fix it for real. Reply with one block per line and nothing else: the word LINE, the line number, then the full corrected line of code. Optional WHY line after it.');
    return parts.join('\n');
  }

  function editsFrom(reply, code) {
    var lines = code.split('\n');
    var got = parseFixSet(reply, lines.length);
    if (!got.length) got = editsFromFullCode(reply, code);
    if (!got.length) return null;
    var edits = got.map(function (c, i) {
      return Object.assign({ id: 'v' + i, anchor: (c.ins ? lines[c.at - 1] : lines[c.line - 1]), on: true }, c);
    });
    var patched = applyEdits(code, edits);
    return patched && patched.applied.length ? { code: patched.code, got: got } : null;
  }

  function candidateSets(j, code) {
    var sets = [], seen = {};
    function add(edits) {
      if (!edits || !edits.length) return;
      var lines = code.split('\n');
      var mapped = edits.map(function (c, i) {
        return Object.assign({ id: 'v' + i, anchor: (c.ins ? lines[c.at - 1] : lines[c.line - 1]), on: true }, c);
      });
      var patched = applyEdits(code, mapped);
      if (!patched || !patched.applied.length || seen[patched.code]) return;
      seen[patched.code] = 1;
      sets.push({ code: patched.code, got: edits });
    }
    if (j && j.candidates && j.candidates.length) j.candidates.forEach(function (c) { add(c.edits); });
    if (!sets.length && j && j.text) { var p = editsFrom(j.text, code); if (p) add(p.got); }
    return sets;
  }
  function rankMeasure(r, edits) {
    var cmp = r.cmp || { fixed: [], remaining: [], regressed: [] };
    return [r.state === 'pass' ? 1 : 0, cmp.fixed.length, -cmp.regressed.length, -cmp.remaining.length, -(edits || []).length];
  }
  function betterRank(a, b) { for (var i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i] > b[i]; } return false; }

  async function aiRepair(run, code, say) {
    var notes = (run.notes || []).filter(function (n) { return n.line; });
    var j = null;
    try { j = await aiCallRetry({ action: 'fix_set', code: code, evidence: fixEvidence(run, notes, ''), lang: lang, lang_id: run.langId }); }
    catch (e) { return { unknown: true }; }
    if (!j || !j.text) return { unknown: !j || j.error };
    var sets = candidateSets(j, code);
    if (!sets.length) return { none: true };
    /* every proposed set is trialled on a copy with the real tests; the
       winner is decided by execution, never by which model said it */
    var best = null, bestRank = null, firstRun = null, firstCode = null;
    for (var i = 0; i < sets.length; i++) {
      say(sets.length > 1 ? L2('بجرّب كل تصليح مقترح على نسخة من الكود وبشغّل نفس التجارب…', 'Trying every proposed fix on a copy with the same tests…')
                          : L2('بجرّب تصليح المساعد على نسخة من الكود وبشغّل نفس التجارب…', 'Trying the assistant fix on a copy with the same tests…'));
      var r = await measure(sets[i].code, run);
      if (r.state === 'unknown') return { unknown: true };
      if (!firstRun) { firstRun = r; firstCode = sets[i].code; }
      var rank = rankMeasure(r, sets[i].got);
      if (r.state === 'pass' || r.state === 'partial') {
        if (!best || betterRank(rank, bestRank)) { best = { code: sets[i].code, got: sets[i].got, cmp: r.cmp, tried: sets.length, full: r.state === 'pass' }; bestRank = rank; }
      }
      if (best && best.full) return best;
    }
    if (best) return best;
    /* one honest retry, only when no trialled set fixed anything */
    say(L2('التصليح الأول لسه بيسيب غلطة — بجرّب تصليح تاني بالنتيجة اللي طلعت…', 'The first fix still leaves a fault — trying another with that result…'));
    var j2 = null;
    try { j2 = await aiCallRetry({ action: 'fix_set', code: code, evidence: failEvidence(firstCode, firstRun.run), lang: lang, lang_id: run.langId }); }
    catch (e) { return { failed: true }; }
    if (!j2 || !j2.text) return { failed: true };
    var sets2 = candidateSets(j2, code);
    for (var k = 0; k < sets2.length; k++) {
      var r2 = await measure(sets2[k].code, run);
      if (r2.state === 'pass') return { code: sets2[k].code, got: sets2[k].got, tried: sets.length + sets2.length, cmp: r2.cmp, full: true };
      if (r2.state === 'partial') {
        var rank2 = rankMeasure(r2, sets2[k].got);
        if (!best || betterRank(rank2, bestRank)) { best = { code: sets2[k].code, got: sets2[k].got, cmp: r2.cmp, tried: sets.length + sets2.length }; bestRank = rank2; }
      }
    }
    return best || { failed: true, tried: sets.length + sets2.length };
  }

  function uiEn() { return document.documentElement.lang === 'en'; }
  function L2(ar, en) { return uiEn() ? en : ar; } /* v71c audit: fix-flow messages follow AR/EN */
  function fixBtnLabel() { return uiEn() ? 'How do I fix the bug?' : 'أصلح الغلط إزاي'; }
  function sayBox(msg, cls) {
    var box = document.getElementById('aiOut');
    if (!box) return;
    box.classList.remove('hide');
    box.innerHTML = '<div class="lbl">' + (uiEn() ? 'The fix' : 'التصليح') + '</div><div class="' + (cls === 'err' ? 'err' : 'hintline') + '">' + esc(msg) + '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function verdictText() { var t = document.getElementById('verdictTitle'); return t ? t.innerText : ''; }

  function waitVerdict(code, ms) {
    return new Promise(function (resolve) {
      var end = Date.now() + ms;
      var tick = setInterval(function () {
        var run = appRun();
        var v = verdictText();
        var idle = !document.documentElement.classList.contains('vs-busy');
        var mine = run && run.code === code;
        if (idle && mine && v && v.indexOf('بنجرّب') < 0 && v.indexOf('لسه') < 0) { clearInterval(tick); resolve(v); return; }
        if (Date.now() > end) { clearInterval(tick); resolve(verdictText()); }
      }, 400);
    });
  }

  /* v71: a verified candidate is still only a proposal — it goes through
     the same before/after review sheet as every other fix, and the editor
     is never written before the student approves it there. */
  function diffEdits(base, next, why) {
    var a = String(base || '').split('\n'), b = String(next || '').split('\n');
    var pre = 0;
    while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
    var suf = 0;
    while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
    var aMid = a.slice(pre, a.length - suf), bMid = b.slice(pre, b.length - suf);
    var edits = [], pair = Math.min(aMid.length, bMid.length);
    for (var i = 0; i < pair; i++)
      if (aMid[i] !== bMid[i]) edits.push({ line: pre + i + 1, repl: bMid[i].replace(/^\s+/, ''), why: why || '' });
    for (var j = pair; j < bMid.length; j++)
      edits.push({ at: pre + pair + (j - pair), ins: bMid[j].replace(/^\s+/, ''), why: why || '' });
    /* a pure deletion becomes a comment-free blank replacement only when the
       line held code; otherwise there is nothing safe to propose */
    if (!edits.length && aMid.length && !bMid.length)
      edits.push({ line: pre + 1, repl: '', why: why || '' });
    return edits.filter(function (e) { return (e.repl || e.ins || '').trim(); });
  }
  async function applyVerified(found, run, say) {
    var ta = document.getElementById('code');
    var code = ta ? ta.value : '';
    if (!run || run.code !== code) {
      say(uiEn() ? 'The code changed since the last check — run the check again first.'
                 : 'الكود اتغيّر من آخر فحص — شغّل الفحص تاني الأول.');
      return;
    }
    var edits = diffEdits(code, found.code, found.why || '');
    if (!edits.length || typeof openFixSet !== 'function') {
      say(uiEn() ? 'No concrete line edit to show — nothing was written to your code.'
                 : 'مفيش تعديل محدد أعرضه — مفيش حاجة اتكتبت في كودك.');
      return;
    }
    var cmp = found.cmp || { fixed: [], remaining: [] };
    var note = (found.measure || '') +
      (cmp.remaining && cmp.remaining.length
        ? (uiEn() ? ' Some tests still fail — see the review before applying.'
                  : ' لسه فيه تجارب بتقع — بص على المراجعة قبل ما تطبّق.')
        : '');
    openFixSet(edits, run, code, note);
    say(uiEn() ? 'I trialled this fix on a copy. Review it below — your code changes only if you apply it.'
               : 'جرّبت التصليح ده على نسخة. راجعه تحت — كودك مش هيتغيّر غير لو طبّقته بنفسك.');
  }

  async function fixFlow() {
    var fixAll = document.getElementById('btnFixAll');
    if (fixAll && !fixAll.disabled) { fixAll.click(); return; }
    var btn = document.getElementById('vsFixBtn');
    var run = appRun();
    if (!run || !(run.notes || []).length) {
      note(L2('لسه مفيش غلطة محددة — دوس «دوّر على الغلطة» الأول.', 'No specific fault yet — run «Find the bug» first.'));
      return;
    }
    /* v71: stale run (code edited after the scan) — the findings no longer
       describe this code, so no repair is computed or written from them */
    if (run.code !== document.getElementById('code').value) {
      note(uiEn() ? 'The code changed since the last check — run the check again first.'
                  : 'الكود اتغيّر من آخر فحص — شغّل الفحص تاني الأول.');
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = uiEn() ? 'Fixing…' : 'بصلّح…'; }
    var say = function (m) { sayBox(m); };
    try {
      var code = document.getElementById('code').value;
      say(L2('بجرّب تصليح على نسخة من الكود…', 'Trying a fix on a copy of the code…'));
      var local = await localRepair(run, code, say);
      if (local && local.unknown) { say(L2('المحرّك مش راضي يرد دلوقتي، فمش هقولك تصليح من غير ما أجرّبه. جرّب تاني بعد شوية.', 'The engine is not answering, so I will not offer an untrialled fix. Try again shortly.')); return; }
      if (local && (local.code || local.best)) {
        var pick = local.code ? local : local.best;
        var n = (run.tests || []).length;
        await applyVerified({
          code: pick.code,
          line: (pick.cand && (pick.cand.line || pick.cand.at)) || null,
          why: pick.cand && pick.cand.why,
          cmp: pick.cmp,
          measure: L2('جرّبت التصليح ده على نسخة من كودك وشغّلت عليه ' + n + ' تجربة  (' + (pick.tried || local.tried) + ' محاولة).', 'I trialled this fix on a copy with ' + n + ' test(s) (' + (pick.tried || local.tried) + ' attempt(s)). ')
        }, run, say);
        return;
      }
      var ai = await aiRepair(run, code, say);
      if (ai && ai.unknown) { say(L2('المساعد مش رادي أو المحرّك مشغول، فمش هقولك تصليح من غير ما أجرّبه. جرّب تاني.', 'The assistant or engine is busy, so I will not offer an untrialled fix. Try again.')); return; }
      if (ai && ai.code) {
        var k = (run.tests || []).length;
        await applyVerified({
          code: ai.code,
          line: (ai.got && ai.got[0] && (ai.got[0].line || ai.got[0].at)) || null,
          why: L2('التصليح ده جه من المساعد، وأنا جرّبته على نسخة من كودك بنفس التجارب قبل ما أحطه لك.', 'This fix came from the assistant and was trialled on a copy with the same tests first.'),
          cmp: ai.cmp,
          measure: L2('جرّبته على ' + k + ' تجربة  (' + (ai.tried || 1) + ' محاولة).', 'Trialled on ' + k + ' test(s) (' + (ai.tried || 1) + ' attempt(s)). ')
        }, run, say);
        return;
      }
      say(L2('ما لقيتش تصليح يعدّي التجارب كلها. شوف «الغلط» و«الطريقة» في الكارت اللي فوق، أو اكتب المشكلة بكلامك تحت.', 'No fix passed every test. See the card above, or describe the problem below.'));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = fixBtnLabel(); }
    }
  }

  function addFixButton() {
    var existing = document.getElementById('vsFixBtn');
    if (existing) { if (!existing.disabled && existing.textContent !== fixBtnLabel()) existing.textContent = fixBtnLabel(); return; }
    var box = document.querySelector('.askbox');
    if (!box) return;
    var b = document.createElement('button');
    b.id = 'vsFixBtn';
    b.type = 'button';
    b.className = 'btn btn-primary vs-fixbtn';
    b.textContent = fixBtnLabel();
    b.addEventListener('click', fixFlow);
    box.insertBefore(b, box.firstChild);
  }

  /* ------------------------------------- plain-Arabic "why" in the sheet */
  function whyLines() {
    var out = { err: '', fix: '' };
    var right = document.getElementById('rightSide');
    if (!right) return out;
    // read the two labelled lines of the finding card itself, so a button label
    // that happens to sit after them never leaks into the explanation
    [].forEach.call(right.querySelectorAll('.fline'), function (el) {
      var t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (!out.err && /^الغلط\s*:/.test(t)) out.err = t.replace(/^الغلط\s*:\s*/, '');
      if (!out.fix && /^التصليح\s*:/.test(t)) out.fix = t.replace(/^التصليح\s*:\s*/, '');
    });
    return out;
  }

  function explain() {
    var sheet = document.querySelector('.waRev');
    if (!sheet || sheet.querySelector('.vs-why')) return;
    var bar = sheet.querySelector('.wbar');
    if (!bar) return;
    var w = whyLines();
    if (!w.err && !w.fix) return;
    var box = document.createElement('div');
    box.className = 'vs-why';
    var head = document.createElement('b');
    head.textContent = uiEn() ? 'Why this fix?' : 'ليه التصليح ده؟';
    box.appendChild(head);
    function line(label, text) {
      var p = document.createElement('p');
      var sp = document.createElement('span');
      sp.textContent = label;
      p.appendChild(sp);
      p.appendChild(document.createTextNode(' ' + text));
      return p;
    }
    if (w.err) box.appendChild(line('الغلط:', w.err));
    if (w.fix) box.appendChild(line('الطريقة:', w.fix));
    bar.parentNode.insertBefore(box, bar.nextSibling);
  }

  /* --------------------------------------- the assistant: cache + one retry
     Every AI answer for the same request is kept for 12h, so pressing the same
     button twice costs nothing, and a short rate limit gets one quiet retry
     instead of a red error. */
  var AI_CACHE = 'vs-ai-cache-v55';

  function aiHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'k' + (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + '_' + str.length;
  }
  function aiStore() {
    try { return JSON.parse(localStorage.getItem(AI_CACHE) || '{}'); } catch (e) { return {}; }
  }
  function aiGet(key) {
    var c = aiStore()[key];
    if (!c || typeof c.body !== 'string' || typeof c.t !== 'number' || Date.now() - c.t > 12 * 3600 * 1000) return null;
    return c.body;
  }
  function aiPut(key, body) {
    var c = aiStore();
    c[key] = { body: body, t: Date.now() };
    var keys = Object.keys(c);
    if (keys.length > 40) keys.slice(0, keys.length - 40).forEach(function (k) { delete c[k]; });
    try { localStorage.setItem(AI_CACHE, JSON.stringify(c)); } catch (e) {}
  }

  async function aiCallRetry(body) {
    var j = await aiCall(body);
    var isFix = body && /^fix_/.test(String(body.action || ''));
    if (j && j.error === 'rate_limited') {
      var wait = Number(j.retryAfter) || 0;
      if (wait > 5) return j;
      await new Promise(function (r) { setTimeout(r, Math.max(300, wait * 1000)); });
      var j2 = await aiCall(body);
      return (j2 && j2.text) ? j2 : (j2 || j);
    }
    if (j && j.error === 'upstream' && !isFix) {
      await new Promise(function (r) { setTimeout(r, 1200); });
      var j3 = await aiCall(body);
      return (j3 && j3.text) ? j3 : (j3 || j);
    }
    return j;
  }

  /* ------------------------------------------- engine guard: one at a time */
  var inflight = 0;
  var watchdog = null;

  function setBusy(on) {
    document.documentElement.classList.toggle('vs-busy', !!on);
  }

  function guardClicks() {
    ['btnRun', 'btnFixAll'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b || b.__guarded) return;
      b.__guarded = 1;
      b.addEventListener('click', function (e) {
        if (inflight > 0) { e.stopImmediatePropagation(); e.preventDefault(); }
      }, true);
    });
  }

  function installGuard() {
    if (window.__vsGuard) return;
    window.__vsGuard = true;
    var of = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var tracked = /\/ce\/|\/ai\b|\/cf\b/.test(url);
      if (!tracked) return of.apply(window, arguments);
      var opts = Object.assign({}, init || {});
      var aiKey = null;
      if (/\/ai(\?|$)/.test(url) && String(opts.method || 'GET').toUpperCase() === 'POST' && typeof opts.body === 'string') {
        aiKey = aiHash('v55|p16|' + opts.body);
        var hit = aiGet(aiKey);
        if (hit) return Promise.resolve(new Response(hit, { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      var ctrl = new AbortController();
      opts.signal = opts.signal && typeof AbortSignal !== 'undefined' && AbortSignal.any
        ? AbortSignal.any([opts.signal, ctrl.signal]) : (opts.signal || ctrl.signal);
      inflight += 1;
      setBusy(true);
      clearTimeout(watchdog);
      watchdog = setTimeout(function () {
        try { ctrl.abort(); } catch (e) {}
        setBusy(false);
        note('السيرفر خد وقت أطول من المتوقع');
        var s = document.getElementById('verdictSub');
        if (s) s.textContent = 'مفيش رد من السيرفر — دوس «دوّر على الغلطة» تاني.';
      }, 150000);
      return of(input, opts).then(function (r) {
        if (aiKey && r.ok) {
          r.clone().text().then(function (t) { try { var jj = JSON.parse(t); if (jj.text && jj.appVersion === 'v55' && !/خطأ في الإستخدام|في خط\s*\d|gemini|groq|cloudflare|workers\s*ai|openai|anthropic|chatgpt|شغال|متصل|as an ai|language model|نموذج لغوي|ذكاء اصطناعي/i.test(jj.text) && (jj.text.match(/من قراءة الكود/g) || []).length <= 2) aiPut(aiKey, t); /* v71c: poisoned replies are never cached for replay */ } catch (e) {} }).catch(function () {});
        }
        return r;
      }, function (e) { throw e; }).finally(function () {
        inflight = Math.max(0, inflight - 1);
        if (inflight === 0) { clearTimeout(watchdog); setBusy(false); }
      });
    };
  }

  /* ------------------------------------------------------------- run loop */
  var n = 0;
  function loop() {
    tidy(); openBook(); moveLang(); addFixButton(); brand(); applyIcon(); guardClicks();
    if (++n < 60) setTimeout(loop, 250);
  }

  /* ------------------------------------------------ CodeMirror 6 editor (v30 sample)
     Lazy-loaded from our own origin (cm.js), no CDN. The textarea stays the
     source of truth: every engine path (save, language switch, fix-all,
     undo, clear) keeps reading/writing #code exactly as before, and this
     layer only mirrors it. Any load/init failure leaves the plain editor. */
  var cmApi = null, cmSyncing = false, cmMarksSig = '', cmTried = false;
  function cmLang() {
    var sel = document.getElementById('langSelect');
    return (sel && sel.value) || 'cpp';
  }
  function cmReadMarks() {
    var hl = document.getElementById('hl'), marks = {};
    if (!hl) return marks;
    [].slice.call(hl.children).forEach(function (el, i) {
      if (el.classList.contains('err')) marks[i + 1] = 'err';
      else if (el.classList.contains('warn')) marks[i + 1] = 'warn';
      else if (el.classList.contains('fixed')) marks[i + 1] = 'fixed';
    });
    return marks;
  }
  function cmSyncFromTextarea() {
    if (!cmApi || cmSyncing || document.hidden) return;
    var ta = document.getElementById('code');
    if (!ta) return;
    if (cmApi.getDoc() !== ta.value) {
      cmSyncing = true;
      try { cmApi.setDoc(ta.value); } finally { cmSyncing = false; }
    }
    var marks = cmReadMarks(), sig = JSON.stringify(marks);
    if (sig !== cmMarksSig) { cmMarksSig = sig; cmApi.setMarks(marks); }
  }
  function cmInit() {
    var ta = document.getElementById('code');
    var wrap = document.querySelector('.editorwrap');
    var codewrap = ta && ta.parentElement;
    if (!ta || !wrap || !codewrap || !window.WACodeMirror) return false;
    var host = document.createElement('div');
    host.id = 'cmHost';
    host.setAttribute('dir', 'ltr');
    codewrap.appendChild(host);
    try {
      var nonceMeta = document.querySelector('meta[name="wa-csp-nonce"]');
      cmApi = window.WACodeMirror.create({
        parent: host,
        nonce: nonceMeta ? nonceMeta.getAttribute('content') : '',
        doc: ta.value,
        lang: cmLang(),
        placeholderText: ta.getAttribute('placeholder') || '',
        onChange: function (text) {
          if (cmSyncing) return;
          cmSyncing = true;
          try {
            ta.value = text;
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          } finally { cmSyncing = false; }
          cmSyncFromTextarea();
        },
        onRun: function () {
          var b = document.getElementById('btnRun');
          if (b && !b.disabled) b.click();
        }
      });
    } catch (e) {
      host.remove(); cmApi = null; return false;
    }
    host.addEventListener('keydown', function (e) {
      /* CM handles Ctrl+F / Ctrl+Enter itself; keep the page-level
         handlers (old find bar / run) from also firing */
      if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F' || e.key === 'Enter')) e.stopPropagation();
    });
    wrap.classList.add('cm-on');

    var sel = document.getElementById('langSelect');
    if (sel) sel.addEventListener('change', function () {
      setTimeout(function () {
        if (!cmApi) return;
        cmApi.setLang(cmLang());
        cmSyncFromTextarea();
      }, 0);
    });
    /* external writes (fix-all, undo, clear, restore) set textarea.value
       directly with no input event: mirror them, plus error marks */
    setInterval(cmSyncFromTextarea, 300);
    cmSyncFromTextarea();
    return true;
  }
  function cmLoad() {
    if (cmTried) return;
    cmTried = true;
    if (/[?&]editor=plain\b/.test(location.search)) return;
    var s = document.createElement('script');
    s.src = 'cm.js?v=85';
    s.async = true;
    s.onload = function () { try { cmInit(); } catch (e) { /* plain editor stays */ } };
    s.onerror = function () { /* plain editor stays */ };
    document.head.appendChild(s);
  }
  function scheduleCm() {
    var ta = document.getElementById('code');
    if (ta) ['pointerdown', 'focus', 'keydown'].forEach(function (ev) {
      ta.addEventListener(ev, cmLoad, { once: true });
    });
    if (typeof requestIdleCallback === 'function') requestIdleCallback(cmLoad, { timeout: 8000 });
    else setTimeout(cmLoad, 8000);
  }


  function boot() {
    installGuard();
    loop();
    scheduleCm();
    var mo = new MutationObserver(function () { tidy(); openBook(); moveLang(); addFixButton(); explain(); });
    var ws = document.querySelector('.workspace');
    if (ws) mo.observe(ws, { childList: true, subtree: true });
    var ov = document.getElementById('waOverlay');
    if (ov) mo.observe(ov, { childList: true, subtree: true });
    new MutationObserver(function () { addFixButton(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
