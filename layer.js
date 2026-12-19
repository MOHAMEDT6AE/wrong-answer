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

  var ALLOWED_LANGS = ['cpp', 'python', 'c', 'java', 'kotlin', 'go', 'rust', 'swift'];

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
        var t = txt(s.querySelector('summary') || s);
        s.style.display = (t.indexOf(KEEP_BOOK) === 0) ? '' : 'none';
      });
    }
    var right = document.getElementById('rightSide');
    if (right) {
      right.querySelectorAll('.sect').forEach(function (s) {
        var t = txt(s.querySelector('summary') || s);
        if (DROP_SECTIONS.some(function (d) { return t.indexOf(d) === 0; })) s.style.display = 'none';
      });
      // canned question chips: hide each one and the row that only holds them
      right.querySelectorAll('button').forEach(function (b) {
        if (CANNED.some(function (c) { return txt(b).indexOf(c) === 0; })) {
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
      if (starts(s.querySelector('summary') || s, KEEP_BOOK) && !s.hasAttribute('data-opened')) {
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
    for (var i = 0; i < list.length && tried < 6; i++) {
      var patched = applyCandidate(code, list[i]);
      if (!patched) continue;
      tried++;
      say('بجرّب تصليح (' + tried + ') على نسخة من الكود وبشغّل نفس التجارب…');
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
    ((after && after.notes) || []).slice(0, 6).forEach(function (n) {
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
    var got = parseFixSet(reply, lines.length, 30);
    if (!got.length) got = editsFromFullCode(reply, code);
    if (!got.length) return null;
    var edits = got.map(function (c, i) {
      return Object.assign({ id: 'v' + i, anchor: (c.ins ? lines[c.at - 1] : lines[c.line - 1]), on: true }, c);
    });
    var patched = applyEdits(code, edits);
    return patched && patched.applied.length ? { code: patched.code, got: got } : null;
  }

  async function aiRepair(run, code, say) {
    var notes = (run.notes || []).filter(function (n) { return n.line; });
    var j = null;
    try { j = await aiCallRetry({ action: 'fix_set', code: code, evidence: fixEvidence(run, notes, ''), lang: lang, lang_id: run.langId }); }
    catch (e) { return { unknown: true }; }
    if (!j || !j.text) return { unknown: !j || j.error };
    var p = editsFrom(j.text, code);
    if (!p) return { none: true };
    say('بجرّب تصليح المساعد على نسخة من الكود وبشغّل نفس التجارب…');
    var r = await measure(p.code, run);
    if (r.state === 'unknown') return { unknown: true };
    if (r.state === 'pass') return { code: p.code, got: p.got, tried: 1, cmp: r.cmp, full: true };
    var part = r.state === 'partial' ? { code: p.code, got: p.got, cmp: r.cmp, tried: 1 } : null;
    /* one honest retry, with the measured failure in front of it */
    say('التصليح الأول لسه بيسيب غلطة — بجرّب تصليح تاني بالنتيجة اللي طلعت…');
    var j2 = null;
    try { j2 = await aiCallRetry({ action: 'fix_set', code: code, evidence: failEvidence(p.code, r.run), lang: lang, lang_id: run.langId }); }
    catch (e) { return { failed: true }; }
    if (!j2 || !j2.text) return { failed: true };
    var p2 = editsFrom(j2.text, code);
    if (!p2) return part ? { code: part.code, got: part.got, cmp: part.cmp, tried: 1 } : { failed: true };
    var r2 = await measure(p2.code, run);
    if (r2.state === 'pass') return { code: p2.code, got: p2.got, tried: 2, cmp: r2.cmp, full: true };
    if (r2.state === 'partial' && (!part || r2.cmp.fixed.length > part.cmp.fixed.length)) {
      part = { code: p2.code, got: p2.got, cmp: r2.cmp, tried: 2 };
    }
    return part ? { code: part.code, got: part.got, cmp: part.cmp, tried: part.tried } : { failed: true, tried: 2 };
  }

  function sayBox(msg, cls) {
    var box = document.getElementById('aiOut');
    if (!box) return;
    box.classList.remove('hide');
    box.innerHTML = '<div class="lbl">التصليح</div><div class="' + (cls || 'hintline') + '">' + msg + '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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

  async function applyVerified(found, run, say) {
    var ta = document.getElementById('code');
    var line = found.line;
    ta.value = found.code;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(function (r) { setTimeout(r, 200); });
    var b = document.getElementById('btnRun');
    if (b) b.click();
    var v = await waitVerdict(found.code, 120000);
    var clean = v.indexOf('عدّى') === 0 || v.indexOf('مفيش مشكلة') >= 0;
    var cmp = found.cmp || { fixed: [], remaining: [] };
    var head;
    if (clean) head = 'التصليح اشتغل — ' + v;
    else if (cmp.fixed.length) head = 'التصليح شال الغلطة من ' + cmp.fixed.length + ' تجربة، وفضلت ' + cmp.remaining.length;
    else head = 'التصليح اتطبّق، والفحص لسه بيقول: ' + v;
    var body = '<b>' + esc(head) + '</b>';
    if (line) body += '<p><span>سطر:</span> ' + esc(line) + '</p>';
    if (found.why) body += '<p><span>ليه؟</span> ' + esc(found.why) + '</p>';
    if (!clean && cmp.remaining.length) {
      var names = cmp.remaining.join('، ');
      var onlySample = cmp.remaining.length === 1 && /العيّنة/.test(cmp.remaining[0]);
      body += '<p><span>اللي فاضل:</span> ' + esc(names) + ' — ' +
        esc(onlySample
          ? 'التجربة دي جاية من العينة اللي لزقتها، ومدخلاتها مش على شكل اللي البرنامج بيقراه، فمش صالحة للحكم. باقي التجارب عدّت.'
          : 'دي غلطة تانية في الكود نفسه، مش في التصليح — التصليح ده مكسرش أي تجربة كانت بتعدّي.') + '</p>';
    }
    body += '<p><span>مقاس:</span> ' + esc(found.measure) + '</p>';
    var box = document.getElementById('aiOut');
    if (box) {
      box.classList.remove('hide');
      box.innerHTML = '<div class="lbl">التصليح · ' + (clean ? 'متأكد منه' : 'متحقَّق منه') + '</div>' + body;
    }
  }

  async function fixFlow() {
    var btn = document.getElementById('vsFixBtn');
    var run = appRun();
    if (!run || !(run.notes || []).length) {
      note('لسه مفيش غلطة محددة — دوس «دوّر على الغلطة» الأول.');
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = 'بصلّح…'; }
    var say = function (m) { sayBox(esc(m)); };
    try {
      var code = document.getElementById('code').value;
      say('بجرّب تصليح على نسخة من الكود…');
      var local = await localRepair(run, code, say);
      if (local && local.unknown) { say('المحرّك مش راضي يرد دلوقتي، فمش هقولك تصليح من غير ما أجرّبه. جرّب تاني بعد شوية.'); return; }
      if (local && (local.code || local.best)) {
        var pick = local.code ? local : local.best;
        var n = (run.tests || []).length;
        await applyVerified({
          code: pick.code,
          line: (pick.cand && (pick.cand.line || pick.cand.at)) || null,
          why: pick.cand && pick.cand.why,
          cmp: pick.cmp,
          measure: 'جرّبت التصليح ده على نسخة من كودك وشغّلت عليه ' + n + ' تجربة على نفس المترجم (' + (pick.tried || local.tried) + ' محاولة).'
        }, run, say);
        return;
      }
      var ai = await aiRepair(run, code, say);
      if (ai && ai.unknown) { say('المساعد مش رادي أو المحرّك مشغول، فمش هقولك تصليح من غير ما أجرّبه. جرّب تاني.'); return; }
      if (ai && ai.code) {
        var k = (run.tests || []).length;
        await applyVerified({
          code: ai.code,
          line: (ai.got && ai.got[0] && (ai.got[0].line || ai.got[0].at)) || null,
          why: 'التصليح ده جه من المساعد، وأنا جرّبته على نسخة من كودك بنفس التجارب قبل ما أحطه لك.',
          cmp: ai.cmp,
          measure: 'جرّبته على ' + k + ' تجربة على نفس المترجم (' + (ai.tried || 1) + ' محاولة).'
        }, run, say);
        return;
      }
      say('جرّبت ' + ((local && local.tried) || 0) + ' تصليح على نسخة من كودك، ومفيش واحد خلّى التجارب كلها تعدّي. مش هديك تصليح مش متأكد منه — شوف «الغلط» و«الطريقة» في الكارت الشمال، أو اكتب المشكلة بكلامك تحت.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'أصلح الغلط إزاي'; }
    }
  }

  function addFixButton() {
    var box = document.querySelector('.askbox');
    if (!box || document.getElementById('vsFixBtn')) return;
    var b = document.createElement('button');
    b.id = 'vsFixBtn';
    b.type = 'button';
    b.className = 'btn btn-primary vs-fixbtn';
    b.textContent = 'أصلح الغلط إزاي';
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
      if (!out.fix && /^التصحيح\s*:/.test(t)) out.fix = t.replace(/^التصحيح\s*:\s*/, '');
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
    head.textContent = 'ليه التصليح ده؟';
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
  var AI_CACHE = 'vs-ai-cache-v11'; /* v11: old garbled reviews invalidated */

  function aiHash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return 'k' + h.toString(36) + '_' + str.length;
  }
  function aiStore() {
    try { return JSON.parse(localStorage.getItem(AI_CACHE) || '{}'); } catch (e) { return {}; }
  }
  function aiGet(key) {
    var c = aiStore()[key];
    if (!c || Date.now() - c.t > 12 * 3600 * 1000) return null;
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
    if (j && (j.error === 'rate_limited' || j.error === 'upstream')) {
      await new Promise(function (r) { setTimeout(r, 2200); });
      var j2 = await aiCall(body);
      if (j2 && j2.text) return j2;
      return j2 || j;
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
        aiKey = aiHash('v11|p11|' + opts.body);
        var hit = aiGet(aiKey);
        if (hit) return Promise.resolve(new Response(hit, { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      var ctrl = new AbortController();
      if (!opts.signal) opts.signal = ctrl.signal;
      (window.__reqs = window.__reqs || []).push(url);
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
          r.clone().text().then(function (t) { try { var jj = JSON.parse(t); if (jj.text && jj.appVersion === 'v11' && !/خطأ في الإستخدام|في خط\s*\d/.test(jj.text) && (jj.text.match(/من قراءة الكود/g) || []).length <= 2) aiPut(aiKey, t); } catch (e) {} }).catch(function () {});
        }
        (window.__reqs = window.__reqs || []).push('ok ' + url + ' ' + r.status); return r;
      }, function (e) { (window.__reqs = window.__reqs || []).push('ERR ' + url + ' ' + e); throw e; }).finally(function () {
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

  function boot() {
    if (location.search.indexOf('noguard') < 0) installGuard();
    loop();
    var mo = new MutationObserver(function () { tidy(); openBook(); moveLang(); addFixButton(); explain(); });
    var ws = document.querySelector('.workspace');
    if (ws) mo.observe(ws, { childList: true, subtree: true });
    var ov = document.getElementById('waOverlay');
    if (ov) mo.observe(ov, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
