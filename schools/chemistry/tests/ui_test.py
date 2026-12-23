"""UI flow test for the Pharmacy site: branding; a quiz finished with one item answered deliberately wrong and the rest
with their keys, so that the miss reaches the error log; progress and the error log persisting across reloads; the
course and path pages; the seven calculation tools; and, for the courses with generators (D2, D10, D13, P1), the fresh
exam-style problems in practice sessions graded right when answered with their key.
usage: python3 ui_test.py SITE.html [quiz course codes, default k1,d2]"""
import sys, os, threading, http.server, functools, socketserver, tempfile, shutil, json
from playwright.sync_api import sync_playwright
html = sys.argv[1]
qcodes = (sys.argv[2] if len(sys.argv) > 2 else 'k1,d2').split(',')
d = tempfile.mkdtemp(dir=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp'))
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
STATE = """(key) => { const s = window.ToEApp.sessions[key]; if (!s) return null; if (s.finished) return {finished: true};
  const q = s.qs[s.i], it = q.item; return {finished: false, i: s.i, n: s.qs.length, type: it.type, answer: it.answer, model: it.model || null,
  kp: it.kp || null, given: q.given === undefined ? null : q.given, generated: !!q.generated, done: !!q.done}; }"""

def answer_wrongly(pg, st):
    """Answer this item with something the grader must mark wrong, so that the miss reaches the error log.
    Returns True when it managed to; a self item grades itself and cannot be missed."""
    t, a = st['type'], st['answer']
    if t == 'num':
        try:
            pg.fill('#ans', '%g' % (float(a) + max(1000.0, abs(float(a)) * 10 + 7)))
            return True
        except (TypeError, ValueError):
            return False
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
            pg.fill(f'input.tb-in[data-k="{k}"]', f'{v:.10f}'.rstrip('0').rstrip('.') if isinstance(v, float) else str(v))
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
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
    pg.route('**/fonts.g*/**', lambda r: r.abort())
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    base = f'http://127.0.0.1:{port}/index.html'
    pg.goto(base + '#home'); pg.wait_for_timeout(900)
    check('home title', 'Pharmacy Learning Foundation' in pg.title(), pg.title())
    check('home heading', 'From counting pills to the NAPLEX' in pg.inner_text('main'))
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
    entries = pg.evaluate("() => (JSON.parse(localStorage.getItem('rxlf-errorlog-v1') || '{}').entries || []).map(e => e.type)")
    check('the error log recorded the miss', len(entries) == total_wrong, f'{len(entries)} entries for {total_wrong} misses')
    check('the error log page shows it', len(elog) > 200 and 'nothing' not in elog[:200].lower(),
          elog[:200].replace('\n', ' '))
    keys = pg.evaluate("() => Object.keys(localStorage)")
    check('storage keys', 'rxlf-progress-v1' in keys and 'rxlf-errorlog-v1' in keys, str(keys))
    pg.goto(base + '#home'); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(1200)
    pg.evaluate("location.hash = 'errors'"); pg.wait_for_timeout(1000)
    after = pg.evaluate("() => (JSON.parse(localStorage.getItem('rxlf-errorlog-v1') || '{}').entries || []).length")
    check('error log persists across a reload', after == len(entries), f'{after} after, {len(entries)} before')
    pg.goto(base + '#courses'); pg.wait_for_timeout(500)
    check('courses page', '82 courses, 8 stages' in pg.inner_text('main'), pg.inner_text('main')[:120])
    pg.goto(base + '#path'); pg.wait_for_timeout(500)
    check('path page', 'The path to licensure' in pg.inner_text('main'))
    for t in ('tools', 'tools-dose', 'tools-conc', 'tools-infuse', 'tools-elec', 'tools-kidney', 'tools-pk',
              'tools-stats'):
        pg.goto(base + '#' + t); pg.wait_for_timeout(600)
        check(f'{t} page renders', len(pg.inner_text('main')) > 200)
    gens = pg.evaluate("() => Object.keys((window.ToEGen && window.ToEGen.generators) || {})")
    for gc in ('d2', 'd10', 'd13', 'p1'):
        if not any(g.lower().startswith(gc + '-') for g in gens): continue
        gen_seen = gen_right = 0; gen_types = {}
        for w in range(1, 13):
            k = f'practice-{gc}-{w:02d}'
            pg.goto(base + '#' + k); pg.wait_for_timeout(700)
            for step in range(14):
                st = pg.evaluate(STATE, k)
                if st is None or st['finished']: break
                if not st['generated']:
                    if pg.query_selector('#showsol'): pg.click('#showsol'); pg.wait_for_timeout(150)
                else:
                    t2 = st['type']; gen_types[t2] = gen_types.get(t2, 0) + 1
                    answer(pg, st, k)
                    pg.click('#check'); pg.wait_for_timeout(200)
                    fb = pg.inner_text('.ex-card .feedback') if pg.locator('.ex-card .feedback').count() else ''
                    good = ('Correct' in fb or 'Right' in fb or 'Exactly' in fb)
                    gen_seen += 1; gen_right += good
                    if not good: bad.append(f'{k} generated {t2} not graded right: {fb[:120]}')
                if st['i'] == st['n'] - 1 or not pg.query_selector('#next'): break
                pg.click('#next'); pg.wait_for_timeout(200)
        check(f'{gc.upper()} generated problems appear in every lesson', gen_seen >= 24, gen_seen)
        check(f'{gc.upper()} generated problems graded right with the key', gen_seen and gen_right == gen_seen, f'{gen_right}/{gen_seen} {gen_types}')
    check('no page errors', not errs, '; '.join(errs[:3]))
    b.close()
httpd.shutdown(); shutil.rmtree(d, ignore_errors=True)
print('OK:', len(ok), ok); print('FAILED:', bad)
