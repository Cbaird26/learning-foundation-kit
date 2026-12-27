"""UI flow test for the Chemistry and Biochemistry site: branding; a quiz finished with one item answered deliberately
wrong and the rest with their keys, so that the miss reaches the error log; progress and the error log persisting across
reloads; the course, path and tool pages; and, for every lesson that has a generator, the fresh problems in its practice
sessions (numbers, choices and structures to click) graded right when answered with their key and wrong when answered
with something else.
usage: python3 ui_test.py SITE.html [quiz course codes, default k1,c14] [rounds of practice per generator lesson, default 2]"""
import sys, os, threading, http.server, functools, socketserver, tempfile, shutil, json
from playwright.sync_api import sync_playwright
html = sys.argv[1]
qcodes = (sys.argv[2] if len(sys.argv) > 2 else 'k1,c14').split(',')
ROUNDS = int(sys.argv[3]) if len(sys.argv) > 3 else 2
tmp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp')
os.makedirs(tmp, exist_ok=True)
d = tempfile.mkdtemp(dir=tmp)
raw = open(html, encoding='utf-8').read()
SK = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>'
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(raw if raw.lower().startswith('<!doctype') else SK + raw + '</body></html>')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)); port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
ok = []; bad = []
def check(name, cond, info=''):
    (ok if cond else bad).append(name + ('' if cond else f' ({info})'))
# the state of a session's current item; for a structure item, the parts that are the key and one part that is not
STATE = """(key) => { const s = window.ToEApp.sessions[key]; if (!s) return null; if (s.finished) return {finished: true};
  const q = s.qs[s.i], it = q.item; const o = {finished: false, i: s.i, n: s.qs.length, type: it.type, answer: it.answer, model: it.model || null,
    given: q.given === undefined ? null : q.given, generated: !!q.generated, done: !!q.done, select: it.select || 'one', kind: it.gen || null, prompt: it.prompt};
  if (it.type === 'mol') { const E = window.ToEMol, m = E.parse(it.smiles); E.layout(m, {maxW: 9}); const pick = it.pick || 'atom', r = E.resolve(m, pick, it.answer);
    o.ids = r.ids; o.other = E.targets(m, pick).map((t) => t.id).filter((id) => r.ids.indexOf(id) < 0)[0] || null; }
  return o; }"""

def cell(v):
    """A worksheet value as a learner could type it: plain, or with a power of ten when it is very small or very large."""
    if v != 0 and (abs(v) < 1e-4 or abs(v) >= 1e9):
        return ('%.9e' % v).replace('e-0', 'e-').replace('e+0', 'e').replace('e+', 'e')
    return ('%.10f' % v).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)
def click_part(pg, tid):
    """Click one part of a structure where a learner would: on one of its atoms. The middle of a group's bounding box can lie in the
    open angle between its bonds (an ester drawn as a V), where there is nothing to click, so the middle of the whole part will not do."""
    dot = pg.locator(f'svg.mol-hot .mol-hit[data-t="{tid}"] circle')
    if dot.count():
        dot.first.click(force=True)
    else:
        pg.click(f'svg.mol-hot .mol-hit[data-t="{tid}"]', force=True)
def answer_wrongly(pg, st):
    """Answer this item with something the grader must mark wrong. Returns True when it managed to; a self item grades
    itself and cannot be missed."""
    t, a = st['type'], st['answer']
    if t == 'num':
        try:
            v = float(a)
        except (TypeError, ValueError):
            return False
        pg.fill('#ans', repr(v * 3 + (1 if v >= 0 else -1) * max(1.0, abs(v))) if abs(v) >= 1e-3 else repr(v * 7 if v else 5.0))
        return True
    if t == 'mc':
        n = pg.locator('input[name="ch"]').count()
        for v in range(n):
            if v != a:
                pg.check(f'input[name="ch"][value="{v}"]')
                return True
    if t == 'ms':
        n = pg.locator('input[name="ch"]').count()
        right = set(a if isinstance(a, list) else [a])
        picked = [v for v in range(n) if v not in right]
        if picked:
            for v in picked:
                pg.check(f'input[name="ch"][value="{v}"]')
            return True
    if t == 'table':
        for k, v in enumerate(a):
            pg.fill(f'input.tb-in[data-k="{k}"]', '%g' % (float(v) + max(1000.0, abs(float(v)) * 10 + 7)))
        return True
    if t == 'mol' and st.get('other'):
        click_part(pg, st['other'])
        return True
    return False
def answer(pg, st, key):
    t, a = st['type'], st['answer']
    if t in ('mc', 'ms'):
        for v in (a if isinstance(a, list) else [a]): pg.check(f'input[name="ch"][value="{v}"]')
    elif t == 'matrix':
        for ri, cols in enumerate(a):
            for ci in cols: pg.click(f'.mx input[data-r="{ri}"][data-c="{ci}"]')
    elif t == 'cloze':
        for bi, x in enumerate(a): pg.select_option(f'select.cz[data-b="{bi}"]', value=str(x))
    elif t == 'table':
        for k, v in enumerate(a):
            pg.fill(f'input.tb-in[data-k="{k}"]', cell(v))
    elif t == 'code':
        pg.fill('textarea.code-ed', st['model'])
    elif t == 'highlight':
        for i in a: pg.click(f'button.hl[data-h="{i}"]')
    elif t == 'order':
        for _ in range(60):
            g = pg.evaluate(STATE, key)['given']
            pos = next((k for k in range(len(g) - 1) if g[k] > g[k + 1]), None)
            if pos is None: break
            pg.click(f'[data-down="{pos}"]')
    elif t == 'mol':
        for tid in (st['ids'] if st['select'] == 'all' else st['ids'][:1]): click_part(pg, tid)
    else:
        if isinstance(a, list): a = ', '.join(str(x) for x in a)
        pg.fill('#ans', str(a))
def press_check(pg):
    btn = pg.query_selector('#submit') or pg.query_selector('#check')
    if btn: btn.click()
def run_session(pg, key, miss_one=True):
    """Answer every item with its key, self items 'yes', but the first item that can be missed deliberately wrong when
    miss_one. Returns (finished, number answered wrong)."""
    if pg.query_selector('#begin'): pg.click('#begin'); pg.wait_for_timeout(400)
    nwrong = 0
    for step in range(60):
        st = pg.evaluate(STATE, key)
        if st is None or st['finished']: break
        if st['type'] == 'self':
            pg.click('#reveal'); pg.wait_for_timeout(200); pg.click('[data-self="yes"]'); pg.wait_for_timeout(300)
        else:
            if miss_one and nwrong == 0 and answer_wrongly(pg, st):
                nwrong += 1
            else:
                answer(pg, st, key)
            press_check(pg)
        for _ in range(40):
            pg.wait_for_timeout(150)
            nb = pg.query_selector('#next') or pg.query_selector('#finish')
            if nb:
                nb.click(); pg.wait_for_timeout(250); break
            s2 = pg.evaluate(STATE, key)
            if s2 is None or s2['finished'] or s2['i'] != st['i']: break
    st = pg.evaluate(STATE, key)
    return bool(st and st.get('finished')), nwrong
def feedback(pg):
    return pg.inner_text('.ex-card .feedback') if pg.locator('.ex-card .feedback').count() else ''
def is_right(fb):
    # a code item that passes says one of several things, all of them with "all tests pass" in it ("All tests passed.")
    return any(w in fb for w in ('Correct', 'Right', 'Exactly')) or 'all tests pass' in fb.lower()
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    base = f'http://127.0.0.1:{port}/index.html'
    pg.goto(base + '#home'); pg.wait_for_timeout(900)
    check('home title', 'Chemistry and Biochemistry Learning Foundation' in pg.title(), pg.title())
    check('home heading', 'From counting to first-year graduate chemistry' in pg.inner_text('main'), pg.inner_text('main')[:120])
    total_wrong = 0
    for qc in qcodes:
        for u in range(1, 7):
            key = f'quiz-{qc}-{u}'
            pg.goto(base + '#' + key); pg.wait_for_timeout(700)
            fin, nw = run_session(pg, key)
            check(f'{key} finished', fin)
            total_wrong += nw
            if nw: break
    check('an item was answered wrong on purpose', total_wrong > 0, total_wrong)
    pg.goto(base + '#errors'); pg.wait_for_timeout(800)
    elog = pg.inner_text('main')
    entries = pg.evaluate("() => (JSON.parse(localStorage.getItem('chemlf-errorlog-v1') || '{}').entries || []).map(e => e.type)")
    check('the error log recorded the miss', len(entries) == total_wrong, f'{len(entries)} entries for {total_wrong} misses')
    check('the error log page shows it', len(elog) > 200 and 'nothing' not in elog[:200].lower(), elog[:200].replace('\n', ' '))
    keys = pg.evaluate("() => Object.keys(localStorage)")
    check('storage keys', 'chemlf-progress-v1' in keys and 'chemlf-errorlog-v1' in keys and all(k.startswith('chemlf-') for k in keys), str(keys))
    pg.goto(base + '#home'); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(1200)
    pg.evaluate("location.hash = 'errors'"); pg.wait_for_timeout(1000)
    after = pg.evaluate("() => (JSON.parse(localStorage.getItem('chemlf-errorlog-v1') || '{}').entries || []).length")
    check('error log persists across a reload', after == len(entries), f'{after} after, {len(entries)} before')
    pg.goto(base + '#courses'); pg.wait_for_timeout(500)
    ncourses = pg.evaluate("() => window.ToEApp.COURSES ? window.ToEApp.COURSES.size : -1")
    check('courses page', '85 courses, 9 stages' in pg.inner_text('main'), pg.inner_text('main')[:160].replace('\n', ' '))
    pg.goto(base + '#path'); pg.wait_for_timeout(500)
    check('path page', 'The path to graduate study' in pg.inner_text('main'), pg.inner_text('main')[:120])
    tools = pg.evaluate("() => Object.keys(window.ToEApp.Tools.TOOLS)")
    check('seventeen tools', len(tools) == 17, len(tools))
    for t in ['tools'] + ['tools-' + x for x in tools]:
        pg.goto(base + '#' + t); pg.wait_for_timeout(500)
        check(f'{t} page renders', len(pg.inner_text('main')) > 200)
    # ---- fresh problems: every generator whose lesson is in the page ----
    gens = pg.evaluate("() => Object.keys((window.ToEGen && window.ToEGen.generators) || {})")
    present = pg.evaluate("""async (ids) => { const A = window.ToEApp, out = [];
      for (const id of ids) { const code = id.split('-')[0], w = +id.split('-')[1]; if (!A.COURSES.has(code)) continue;
        try { const c = await A.loadCourse(code); if (A.lessonAt(c, w)) out.push(id); } catch (e) { /* this course is not written yet */ } }
      return out; }""", gens)
    waiting = sorted(set(gens) - set(present))
    check('generators found', len(gens) >= 28, len(gens))
    shown = {}; types = {}; keyed = keyed_right = 0; wrong_ok = 0; wrong_n = 0; n_gen = 0
    for gid in sorted(present):
        code, w = gid.split('-')[0].lower(), int(gid.split('-')[1])
        k = f'practice-{code}-{w:02d}'
        for rnd in range(ROUNDS):
            pg.goto(base + '#home'); pg.wait_for_timeout(150)
            pg.evaluate("(k) => { delete window.ToEApp.sessions[k]; }", k)
            pg.goto(base + '#' + k); pg.wait_for_timeout(600)
            for step in range(14):
                st = pg.evaluate(STATE, k)
                if st is None or st['finished']: break
                t2 = st['type']
                if t2 == 'self':
                    if pg.query_selector('#reveal'): pg.click('#reveal'); pg.wait_for_timeout(150)
                    if pg.query_selector('[data-self="yes"]'): pg.click('[data-self="yes"]'); pg.wait_for_timeout(200)
                elif not st['generated']:
                    # the lesson's own question: answered with its key, to reach the next one
                    try:
                        answer(pg, st, k); pg.click('#check'); pg.wait_for_timeout(250 if t2 != 'code' else 4000)
                    except Exception as e:
                        bad.append(f'{k} item {st["i"] + 1} ({t2}) could not be answered: {str(e)[:100]}')
                else:
                    n_gen += 1; shown[gid] = shown.get(gid, 0) + 1; types[t2] = types.get(t2, 0) + 1
                    # every third generated problem is answered wrong on purpose: the grader must say so
                    miss = n_gen % 3 == 0 and answer_wrongly(pg, st)
                    if not miss: answer(pg, st, k)
                    pg.click('#check'); pg.wait_for_timeout(220)
                    fb = feedback(pg)
                    if miss:
                        wrong_n += 1; wrong_ok += (not is_right(fb))
                        if is_right(fb): bad.append(f'{k} generated {t2} answered wrong but graded right: {st["prompt"][:90]}')
                        if pg.query_selector('#showsol'): pg.click('#showsol'); pg.wait_for_timeout(150)
                    else:
                        keyed += 1; keyed_right += is_right(fb)
                        if not is_right(fb): bad.append(f'{k} generated {t2} not graded right with its key {st["answer"]}: {fb[:100]} | {st["prompt"][:90]}')
                if st['i'] == st['n'] - 1 or not pg.query_selector('#next'): break
                pg.click('#next'); pg.wait_for_timeout(180)
    short = [g for g in present if shown.get(g, 0) < 2 * ROUNDS]
    check('fresh problems appear in every lesson that has a generator', not short, f'too few in {[(g, shown.get(g, 0)) for g in short]}')
    check('fresh problems graded right with the key', keyed > 0 and keyed_right == keyed, f'{keyed_right}/{keyed}')
    check('fresh problems answered wrong are graded wrong', wrong_n > 0 and wrong_ok == wrong_n, f'{wrong_ok}/{wrong_n}')
    check('fresh problems of every type were tried', all(types.get(t, 0) > 0 for t in ('num', 'mc', 'mol')), str(types))
    # ---- every question of every lesson of the courses new to this school, answered through the page with its key ----
    # (the courses shared with other schools were tested there; these are the ones with structures, worksheets and records)
    raw_catalog = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work', 'courses_raw.json')
    reused = {c['code'] for c in json.load(open(raw_catalog, encoding='utf-8')) if c.get('reusedFrom')} if os.path.exists(raw_catalog) else None
    lessons = pg.evaluate("""async () => { const A = window.ToEApp, out = [];
      for (const code of Array.from(A.COURSES.keys())) { let c; try { c = await A.loadCourse(code); } catch (e) { continue; }
        (c.lessons || []).forEach((L) => { const m = /-(\\d+)$/.exec(L.id); if (m) out.push([code, +m[1], (L.practice || []).length]); }); }
      return out; }""")
    if reused is None:
        reused = set(c for c, w, n in lessons if c[0] in 'KJHCE')      # the stages taken whole from other schools
    new_lessons = [(c, w, n) for c, w, n in lessons if c not in reused and n]
    walked = {}; walked_right = 0; walked_n = 0
    for code, w, n in new_lessons:
        k = f'practice-{code.lower()}-{w:02d}'
        pg.goto(base + '#home'); pg.wait_for_timeout(150)
        pg.evaluate("([k, id]) => { delete window.ToEApp.sessions[k]; if (window.ToEGen) delete window.ToEGen.generators[id]; }", [k, f'{code}-{w:02d}'])
        pg.goto(base + '#' + k); pg.wait_for_timeout(600)
        for step in range(20):
            st = pg.evaluate(STATE, k)
            if st is None or st['finished']: break
            t2 = st['type']; walked[t2] = walked.get(t2, 0) + 1
            if t2 == 'self':
                if pg.query_selector('#reveal'): pg.click('#reveal'); pg.wait_for_timeout(150)
                if pg.query_selector('[data-self="yes"]'): pg.click('[data-self="yes"]'); pg.wait_for_timeout(200)
            else:
                try:
                    answer(pg, st, k)
                    pg.click('#check'); pg.wait_for_timeout(300 if t2 != 'code' else 4000)
                    fb = feedback(pg); walked_n += 1; walked_right += is_right(fb)
                    if not is_right(fb): bad.append(f'{k} item {st["i"] + 1} ({t2}) not graded right with its key: {fb[:100]}')
                except Exception as e:
                    bad.append(f'{k} item {st["i"] + 1} ({t2}) could not be answered: {str(e)[:120]}')
            if st['i'] == st['n'] - 1 or not pg.query_selector('#next'): break
            pg.click('#next'); pg.wait_for_timeout(200)
    check('the lessons of the new courses were walked', bool(new_lessons) and walked_n > 0, f'{len(new_lessons)} lessons')
    check('every question of the new lessons is graded right with its key', walked_right == walked_n, f'{walked_right}/{walked_n}')
    # the practice button of a lesson with a generator says so
    pg.reload(); pg.wait_for_timeout(1200)          # the walk above took generators out of this page: load it afresh
    if present:
        g0 = sorted(present)[0]; code, w = g0.split('-')[0].lower(), int(g0.split('-')[1])
        pg.goto(base + f'#lesson-{code}-{w:02d}'); pg.wait_for_timeout(700)
        check('the lesson page offers fresh problems', 'fresh problems every time' in pg.inner_text('main'))
    check('no page errors', not errs, '; '.join(errs[:3]))
    b.close()
httpd.shutdown(); shutil.rmtree(d, ignore_errors=True)
print('generators in the page:', len(gens), '| with their lesson written:', len(present), '| waiting for their lesson:', waiting)
print('fresh problems met:', n_gen, 'by type', types, '| answered with the key:', keyed, 'right:', keyed_right, '| answered wrong on purpose:', wrong_n, 'graded wrong:', wrong_ok)
print('lessons of the new courses walked:', len(new_lessons), '| questions answered with the key:', walked_n, 'right:', walked_right, '| kinds met:', walked)
print('OK:', len(ok), ok); print('FAILED:', bad)
sys.exit(1 if bad else 0)
