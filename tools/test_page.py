#!/usr/bin/env python3
"""Drive a school's built page in headless Chromium, at the size of a small phone, and check what every school shares.

    python3 tools/test_page.py SCHOOL... [--items] [--quick] [--width 1280]      (build first: tools/build.sh SCHOOL...)

  choices     every multiple-choice question shuffles; the right choice comes first about as often as chance says; a question
              whose solution or hint names a choice by its place goes back to the written order, and says so, when that text
              is on the screen; the results page and the error log list its choices in written order
  typing      1,250  25%  +1250  1.25x10^3  C_1C_2 and the like are read, and wrong values are still wrong
  examples    a worked example opens with one step and shows the next on request; the "Math keys" button opens and closes the keys
  worksheets  every blank with a negative answer can be filled on a phone whose number pad has no minus key
  pages       every course, lesson and project page, calculator, simulator and practice exam: nothing sticks out sideways, no table
              prints as raw text, no formula fails, nothing marked hidden shows, no field is cut off, and none asks for a number pad that
              cannot type what it needs
  --items     the same page checks on every question with its solution open (slower)
  --quick     two lessons per course instead of twelve
  --width N   the width of the screen, 360 if not given
Any script error, or any request to another site (its typefaces from Google Fonts aside), fails the run. Needs Playwright with Chromium. Exit status 1 if anything failed.
"""
import functools, glob, http.server, json, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ITEMS, QUICK = '--items' in sys.argv, '--quick' in sys.argv
WIDTH = int(sys.argv[sys.argv.index('--width') + 1]) if '--width' in sys.argv else 360
schools = [a for i, a in enumerate(sys.argv) if i and not a.startswith('--') and sys.argv[i - 1] != '--width']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(folder):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=folder))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


# helpers that run inside the page
JS = r"""
window.T = (() => {
  const A = window.ToEApp, go = A.go, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const place = [/\b(first|second|third|fourth|fifth|last|1st|2nd|3rd|4th)\s+(choice|option|distractor)s?\b/i, /\b(choice|option)s?\s*\(?([A-E]|[1-5])\)?(?![\w'])/];
  const named = (t) => place.some((re) => re.test(t || ''));
  const shown = () => [...document.querySelectorAll('input[name="ch"]')].map((x) => +x.value);
  // a practice session of the given items, without going to its page
  function session(code, items, over) {
    A.go = () => {};
    try { A.startAiPractice(code, 1, items.map((x) => x.item)); } finally { A.go = go; }
    const key = Object.keys(A.sessions).filter((k) => /^ai-/.test(k)).pop(), s = A.sessions[key];
    delete A.sessions[key];
    if (A.newQ) s.qs = items.map((x, i) => A.newQ(x, i));      // chemistry shuffles by its own rule, which treats tutor-made questions apart
    s.qs.forEach((q, i) => { q.key = items[i].key; q.lessonId = items[i].lessonId; q.ai = false; });
    return Object.assign(s, over || {});
  }
  function all(C) {
    const out = [];
    C.lessons.forEach((L) => ['practice', 'quiz'].forEach((p) => (L[p] || []).forEach((it, i) => out.push({ item: it, key: L.id + ':' + p[0] + i, lessonId: L.id }))));
    ((C.project && C.project.exam) || []).forEach((it, i) => out.push({ item: it, key: C.code + '-P:e' + i, lessonId: C.code + '-P' }));
    return out;
  }
  // what is wrong with the page as it stands: sideways overflow, raw tables, failed formulas
  function faults(root) {
    const bad = [], W = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > W + 1) {
      const wide = [...document.querySelectorAll('main *')].filter((e) => {
        const r = e.getBoundingClientRect(); if (r.right <= W + 1 || !r.width) return false;
        for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return false; }
        return true;
      });
      const e = wide[wide.length - 1];
      bad.push('sticks out ' + (document.documentElement.scrollWidth - W) + ' px: ' + (e ? e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 60) + '"' : '?'));
    }
    const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.nodeValue;
      if (t.indexOf('|') < 0 || !/\|\s*:?-{3,}|^\s*\|.*\|.*\|\s*$/m.test(t)) continue;
      if (n.parentElement.closest('pre, code, script, style, textarea, .katex')) continue;
      bad.push('raw table: ' + t.trim().slice(0, 60)); break;
    }
    const k = document.querySelector('.katex-error, .tex-fallback');
    if (k) bad.push('formula: ' + k.textContent.slice(0, 60));
    // a field wider than the box it sits in: its right end is out of reach (a drop-down's own margin, 4 px, does not count)
    document.querySelectorAll('input, textarea, select').forEach((e) => {
      if (!e.offsetWidth || /^(radio|checkbox|file)$/.test(e.type)) return;
      let p = e.parentElement; while (p && getComputedStyle(p).display === 'inline') p = p.parentElement;
      const c = getComputedStyle(p), over = e.getBoundingClientRect().right - (p.getBoundingClientRect().right - parseFloat(c.paddingRight) - parseFloat(c.borderRightWidth));
      if (over > 8 && !/auto|scroll/.test(c.overflowX)) bad.push('a field sticks out of its box by ' + Math.round(over) + ' px: ' + e.tagName + '#' + e.id + '.' + e.className);
    });
    const showing = [...document.querySelectorAll('[hidden]')].find((e) => getComputedStyle(e).display !== 'none');
    if (showing) bad.push('marked hidden but showing: ' + showing.tagName + '#' + showing.id + '.' + showing.className);
    if (document.body.getBoundingClientRect().left) bad.push('a margin around the page');
    // the number pad of a phone has digits and a decimal point, but no minus key and no comma
    document.querySelectorAll('main input[inputmode="decimal"]').forEach((e) => {
      if (e.matches('.tb-in, .je-num')) return;
      const lab = (e.closest('label') || e).textContent.trim().slice(0, 50);
      if (e.type === 'text') bad.push('number pad on a text field: ' + lab);
      else if (e.min === '' || +e.min < 0) bad.push('number pad on a field that can be negative: ' + lab);
    });
    return bad;
  }
  // go to a page and wait until the app has drawn it
  async function open(hash) {
    const main = document.querySelector('main') || document.body, mark = document.createElement('i');
    mark.id = 'test-mark'; main.appendChild(mark);
    if (location.hash === '#' + hash) A.render(); else location.hash = hash;
    for (let i = 0; i < 2000 && (document.getElementById('test-mark') || document.querySelector('main .loading')); i++) await wait(i < 50 ? 0 : 5);
    if (document.getElementById('test-mark')) { document.getElementById('test-mark').remove(); return ['the page was never drawn']; }
    document.querySelectorAll('.steps [hidden], .prose [hidden]').forEach((e) => { e.hidden = false; });
    document.querySelectorAll('main details').forEach((d) => { d.open = true; });
    return settled();
  }
  // the page gives a formula wider than the screen its own scroll box in the next frame, so a first look that finds a fault looks again
  async function settled() {
    const main = document.querySelector('main');
    if (!faults(main).length) return [];
    window.dispatchEvent(new Event('resize'));
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    return faults(main);
  }
  return { A, wait, named, shown, session, all, faults, settled, open };
})();
"""

CHOICES = r"""async ([code, draws]) => {
  const { A, session, all, named, shown } = window.T, C = await A.loadCourse(code), bad = [], out = { mc: 0, first: 0, draws: 0, chance: 0, placed: 0, bad: bad };
  const Q = all(C).filter((x) => x.item.type === 'mc' || x.item.type === 'ms');
  if (!Q.length) return out;
  const seen = Q.map(() => new Set());
  for (let d = 0; d < draws; d++) session(code, Q).qs.forEach((q, i) => {
    seen[i].add(q.order.join());
    if (q.item.type === 'mc') { out.draws++; out.first += q.order[0] === q.item.answer ? 1 : 0; out.chance += 1 / q.order.length; }
  });
  Q.forEach((x, i) => { out.mc++; if (seen[i].size < 2) bad.push(x.key + ' never shuffles'); });
  // questions that name a choice outright: open the hints, then the solution, and look at the order on the screen
  for (const x of Q) {
    const it = x.item, inHint = (it.hints || []).findIndex(named), inSol = named(it.solution);
    if (inHint < 0 && !inSol) continue;
    out.placed++;
    const asWritten = it.choices.map((_, i) => i).join();
    let s, tries = 0;
    do { s = session(code, [x]); } while (s.qs[0].order.join() === asWritten && ++tries < 50);
    A.renderSession(s);
    if (shown().join() !== s.qs[0].order.join()) bad.push(x.key + ' is drawn in another order than its session holds');
    for (let h = 0; h < (it.hints || []).length; h++) {
      document.getElementById('hint').click();
      if (inHint >= 0 && h >= inHint && shown().join() !== asWritten) bad.push(x.key + ' hint ' + (h + 1) + ' names a place but the choices stay shuffled');
    }
    document.getElementById('showsol').click();
    if (inSol && shown().join() !== asWritten) bad.push(x.key + ' solution names a place but the choices stay shuffled');
    if (!/now in the order the explanation uses/.test(document.querySelector('.choices').textContent)) bad.push(x.key + ' does not say that the choices moved');
    const right = [...document.querySelectorAll('.choice.right input')].map((e) => +e.value).sort().join(), want = [].concat(it.answer).slice().sort().join();
    if (right !== want) bad.push(x.key + ' marks ' + right + ' as right, not ' + want);
    // the same question in a quiz, answered wrongly
    const z = session(code, [x], { mode: 'quiz' });
    A.renderSession(z);
    const wrong = it.choices.map((_, i) => i).filter((i) => [].concat(it.answer).indexOf(i) < 0)[0];
    const box = [...document.querySelectorAll('input[name="ch"]')].find((e) => +e.value === (wrong == null ? 0 : wrong));
    box.click(); document.getElementById('check').click();
    if (inSol) { document.getElementById('quizsol').click(); if (shown().join() !== asWritten) bad.push(x.key + ' in a quiz: the choices stay shuffled beside the solution'); }
    document.getElementById('next').click();
    const list = [...document.querySelectorAll('.review-item .written-choices li')].length;
    if (inSol && list !== it.choices.length) bad.push(x.key + ' results page lists ' + list + ' choices');
    out.example = out.example || (inSol && /^.+-\d\d$/.test(x.lessonId) && x);
  }
  if (out.example) out.example = { key: out.example.key, lessonId: out.example.lessonId };
  return out;
}"""

STEPS = r"""async ([code, week]) => {
  const { A, open } = window.T, bad = [];
  location.hash = 'home'; await window.T.wait(30);
  const h = 'lesson-' + code.toLowerCase() + '-' + String(week).padStart(2, '0'), mark = document.createElement('i');
  mark.id = 'test-mark'; document.querySelector('main').appendChild(mark); location.hash = h;
  for (let i = 0; i < 500 && (document.getElementById('test-mark') || !document.querySelector('.example')); i++) await window.T.wait(5);
  document.querySelectorAll('.example').forEach((box, k) => {
    const li = [...box.querySelectorAll('.steps > li')], seen = () => li.filter((e) => e.offsetHeight > 0).length, next = box.querySelector('[data-next]'), all = box.querySelector('[data-all]');
    if (seen() !== 1) bad.push('example ' + (k + 1) + ' opens with ' + seen() + ' steps showing');
    if (!next) return;
    if (k % 2) { all.click(); if (seen() !== li.length) bad.push('example ' + (k + 1) + ': "Show all steps" shows ' + seen()); return; }
    for (let i = 2; i <= li.length; i++) { next.click(); if (seen() !== i) bad.push('example ' + (k + 1) + ': step ' + i + ' does not appear'); }
    if (!next.disabled) bad.push('example ' + (k + 1) + ': "Show next step" stays on after the last step');
  });
  return bad.map((x) => h + ' ' + x);
}"""

ERRORLOG = r"""async ([code, key]) => {
  const { A, session, all, open } = window.T, C = await A.loadCourse(code), x = all(C).find((y) => y.key === key);
  const s = session(code, [x], { kind: 'quiz', mode: 'quiz', unit: 1, code: code });
  A.renderSession(s);
  const wrong = x.item.choices.map((_, i) => i).find((i) => [].concat(x.item.answer).indexOf(i) < 0);
  [...document.querySelectorAll('input[name="ch"]')].find((e) => +e.value === (wrong == null ? 0 : wrong)).click();
  document.getElementById('check').click(); document.getElementById('next').click();
  await open('errors');
  const tab = document.querySelector('[data-tab="open"]'); if (tab) tab.click();
  return document.querySelectorAll('.eitem .written-choices li').length === x.item.choices.length;
}"""

# two reused questions whose solutions call their choices "the first" and "the third": chemistry keeps them in the written order on purpose
KNOWN = {'chemistry': {'J4-06:p0 never shuffles', 'C12-02:p3 never shuffles'}}

TYPED = [  # item, what is typed, should it be right
    ({'type': 'num', 'answer': '1250'}, '1,250', True), ({'type': 'num', 'answer': '1250'}, '+1250', True), ({'type': 'num', 'answer': '1250'}, '1.25x10^3', True),
    ({'type': 'num', 'answer': '1250'}, '1.25 × 10³', True), ({'type': 'num', 'answer': '1250'}, '125', False), ({'type': 'num', 'answer': '0.25'}, '25%', True),
    ({'type': 'num', 'answer': '7.25', 'tol': '0.005', 'unit': '%'}, '7.25%', True), ({'type': 'num', 'answer': '3.2e-14', 'tol': '1%'}, '0', False),
    ({'type': 'num', 'answer': '3.2e-14', 'tol': '1%'}, '3.2x10^-14', True), ({'type': 'expr', 'answer': 'C_1*C_2/(C_1 + C_2)', 'vars': ['C_1', 'C_2']}, 'C_1C_2/(C_1+C_2)', True),
    ({'type': 'expr', 'answer': 'C_1*C_2/(C_1 + C_2)', 'vars': ['C_1', 'C_2']}, 'C_{1}C_{2}/(C_{1}+C_{2})', True), ({'type': 'expr', 'answer': 'C_1*C_2/(C_1 + C_2)', 'vars': ['C_1', 'C_2']}, 'C_1C_2', False),
]


def run(pw, school):
    site = glob.glob(os.path.join(ROOT, 'schools', school, 'export', 'index.html')) if school == 'toe' else glob.glob(os.path.join(ROOT, 'schools', school, 'site', '*.html'))
    if not site:
        return ['no built page']
    srv = serve(os.path.dirname(site[0]))
    base = 'http://127.0.0.1:%d/' % srv.server_address[1]
    fails, t0 = [], time.time()
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': WIDTH, 'height': 740}, is_mobile=WIDTH < 720, has_touch=True, device_scale_factor=1)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: fails.append('script error: ' + str(e)[:200]))
    pg.on('console', lambda m: fails.append('console: ' + m.text[:200]) if m.type == 'error' and not re.search('favicon|404|ERR_FAILED', m.text) else None)
    # the page asks Google Fonts for its two typefaces and does without them offline; theoretical physics, the oldest school, also loads
    # KaTeX from a public library host instead of carrying it. Nothing else may leave this machine: it is stopped here and reported.
    fonts, katex = re.compile(r'https://fonts\.(googleapis|gstatic)\.com/'), re.compile(r'https://cdnjs\.cloudflare\.com/ajax/libs/KaTeX/.*/katex\.min\.js')

    def network(route):
        url = route.request.url
        if url.startswith((base, 'data:', 'blob:', 'about:')): route.continue_()
        elif fonts.match(url): route.fulfill(status=200, content_type='text/css', body='')
        elif school == 'toe' and katex.match(url): route.fulfill(path=os.path.join(ROOT, 'node_modules', 'katex', 'dist', 'katex.min.js'), content_type='text/javascript')
        else: fails.append('outside request: ' + url[:120]); route.abort()
    pg.route('**/*', network)
    pg.goto(base + os.path.basename(site[0]))
    pg.wait_for_function('!!window.ToEApp && !!window.ToEApp.renderSession && !!document.querySelector("main h1")', timeout=60000)
    pg.evaluate(JS)
    codes = pg.evaluate('window.ToEApp.CAT.courses.map((c) => c.code)')
    ready = [c for c in codes if pg.evaluate('(c) => window.ToEApp.loadCourse(c).then((C) => !!(C && C.lessons && C.lessons.length), () => false)', c)]
    if len(ready) != len(codes):
        fails.append('courses without lessons: ' + ' '.join(sorted(set(codes) - set(ready))))

    # choices
    tot = {'mc': 0, 'first': 0, 'draws': 0, 'chance': 0, 'placed': 0}; example = None
    for c in ready:
        r = pg.evaluate(CHOICES, [c, 24])
        for k in tot: tot[k] += r[k]
        fails += [x for x in r['bad'] if x not in KNOWN.get(school, ())]; example = example or (r.get('example') and (c, r['example']['key']))
    share, chance = tot['first'] / max(1, tot['draws']), tot['chance'] / max(1, tot['draws'])
    if abs(share - chance) > 0.02:
        fails.append('the right choice comes first in %.1f%% of draws, not about %.1f%%' % (100 * share, 100 * chance))
    if example and not pg.evaluate(ERRORLOG, list(example)):
        fails.append('error log: the choices of %s are not listed' % example[1])

    # typing
    for item, typed, ok in TYPED:
        it = dict(item, prompt='Test', solution='Test', hints=[])
        pg.evaluate('([c, it]) => { const s = window.T.session(c, [{ item: it, key: "x:p0", lessonId: c + "-01" }]); window.ToEApp.renderSession(s); }', [ready[0], it])
        pg.fill('#ans', typed); pg.click('#check')
        cls = pg.get_attribute('.feedback', 'class') or ''
        if (' ok' in cls) != ok or (' info' in cls):
            fails.append('typed %r for %s: %s' % (typed, item['answer'], pg.inner_text('.feedback').replace('\n', ' ')[:140]))

    # the button for math keys, and worked examples that open one step at a time
    pg.evaluate('(c) => window.ToEApp.renderSession(window.T.session(c, [{ item: { type: "num", answer: "2", prompt: "Test", solution: "Test", hints: [] }, key: "x:p0", lessonId: c + "-01" }]))', ready[0])
    shown = [pg.is_visible('#keypad')]
    pg.click('#kp-toggle'); shown.append(pg.is_visible('#keypad')); pg.click('#kp-toggle'); shown.append(pg.is_visible('#keypad'))
    if shown != [False, True, False]:
        fails.append('the "Math keys" button: the keys are shown %s' % shown)
    for c in ready[::max(1, len(ready) // 12)]:
        fails += pg.evaluate(STEPS, [c, 1]) + pg.evaluate(STEPS, [c, 7])

    # worksheets
    sheets = pg.evaluate("""async (codes) => { const out = []; for (const c of codes) { const C = await window.ToEApp.loadCourse(c);
        window.T.all(C).forEach((x) => { if (x.item.type === 'table' && x.item.answer.some((a) => a < 0)) out.push([c, x.key]); }); } return out; }""", ready)
    for c, key in sheets:
        n, k = pg.evaluate("""async ([c, key]) => { const C = await window.ToEApp.loadCourse(c), x = window.T.all(C).find((y) => y.key === key); window.WS = window.T.session(c, [x]);
            window.ToEApp.renderSession(window.WS); const a = x.item.answer; return [a, a.findIndex((v) => v < 0)]; }""", [c, key])
        for i, v in enumerate(n):
            digits = repr(abs(v))[:-2] if repr(abs(v)).endswith('.0') else repr(abs(v))
            cell = 'input.tb-in[data-k="%d"]' % i
            if v < 0 and i == k:           # the first negative blank by tapping, the way a learner does it
                pg.tap(cell)
                if school == 'chemistry':       # its keys type a character at the caret
                    pg.tap('[data-tbk="-"]'); pg.keyboard.type(digits)
                else:
                    pg.keyboard.type(digits); pg.tap('#tb-sign')
                got = pg.evaluate('(q) => { const e = document.querySelector(q); return [e.value, document.activeElement === e]; }', cell)
                if [got[0].replace('\u2212', '-'), got[1]] != ['-' + digits, True]:
                    fails.append('%s: the sign key gives %s' % (key, got))
            else:                           # the others through the same button, by script
                pg.evaluate("""([q, d, neg]) => { const e = document.querySelector(q); e.focus(); e.value = d; e.dispatchEvent(new Event('input', { bubbles: true })); if (neg) document.getElementById('tb-sign').click(); }""",
                            [cell, '-' + digits if v < 0 and school == 'chemistry' else digits, v < 0 and school != 'chemistry'])
        pg.evaluate("document.getElementById('check').click()")
        if ' ok' not in (pg.get_attribute('.feedback', 'class') or ''):
            fails.append('%s: the right answers are refused: %s' % (key, pg.inner_text('.feedback').replace('\n', ' ')[:140]))

    # pages
    pages = 0
    # first the site's own pages, by following their links: tools, simulators, explorers, practice exams, the Python page
    todo, routes = ['home', 'courses', 'method', 'path', 'start', 'errors'], []
    while todo:
        r = todo.pop(0); routes.append(r)
        f, links = pg.evaluate("async (r) => [await window.T.open(r), [...document.querySelectorAll('a[href^=\"#\"]')].map((a) => a.getAttribute('href').slice(1))]", r)
        pages += 1; fails += ['#%s: %s' % (r, x) for x in f]
        todo += [x for x in dict.fromkeys(links) if x and x not in routes and x not in todo and not re.match(r'(course|lesson|project|quiz|midterm|final|challenge|ai|retry)-|practice-[a-z0-9]+-\d\d$', x)]
    own, routes = len(routes), []
    for c in ready:
        h = c.lower()
        routes += ['course-' + h] + ['lesson-%s-%02d' % (h, w) for w in range(1, 3 if QUICK else 13)] + ['project-' + h]
    for i in range(0, len(routes), 20):
        for r, f in pg.evaluate('async (rs) => { const o = []; for (const r of rs) o.push([r, await window.T.open(r)]); return o; }', routes[i:i + 20]):
            pages += 1; fails += ['#%s: %s' % (r, x) for x in f]
    items = 0
    if ITEMS:
        for c in ready:
            n, f = pg.evaluate("""async (c) => { const T = window.T, C = await T.A.loadCourse(c), Q = T.all(C), out = [], s = T.session(c, Q);
              for (let i = 0; i < Q.length; i++) { const q = s.qs[i]; s.i = i; q.hintsShown = (q.item.hints || []).length; if (q.item.type !== 'code') { q.solShown = true; q.done = true; }
                T.A.renderSession(s); (await T.settled()).forEach((x) => out.push(Q[i].key + ': ' + x)); }
              return [Q.length, out]; }""", c)
            items += n; fails += f

    b.close(); srv.shutdown()
    print('%s: %d courses, %d choice questions (right one first in %.1f%% of draws, chance %.1f%%), %d that name a choice by its place, %d typed answers, %d worksheets with negative blanks, %d pages (%d of them tools and other pages of the site)%s, %d s'
          % (school, len(ready), tot['mc'], 100 * share, 100 * chance, tot['placed'], len(TYPED), len(sheets), pages, own, ', %d questions drawn' % items if ITEMS else '', time.time() - t0))
    return fails


with sync_playwright() as pw:
    total = 0
    for s in schools:
        f = run(pw, s); total += len(f)
        uniq = list(dict.fromkeys(f))
        print('  ' + ('no faults' if not f else '%d faults\n    ' % len(uniq) + '\n    '.join(uniq[:200])), flush=True)
sys.exit(1 if total else 0)
