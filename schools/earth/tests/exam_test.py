"""Take each course's cumulative final in the built Chemistry and Biochemistry site, answering every question with its
key (self items marked as matching, worksheets, matrices, cloze blanks, highlights and orderings through their controls,
structures by clicking the parts that are the key, code with the model solution, and items on a record of data with the
record beside them), and check that the site grades everything right.
usage: python3 exam_test.py SITE_HTML CODE[,CODE...] [final|midterm|challenge]"""
import sys, os, json, threading, http.server, functools, socketserver, tempfile, shutil
from playwright.sync_api import sync_playwright
html, codes = sys.argv[1], sys.argv[2].split(',')
kind = sys.argv[3] if len(sys.argv) > 3 else 'final'
tmp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp'); os.makedirs(tmp, exist_ok=True)
d = tempfile.mkdtemp(dir=tmp)
SK = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1">'
      '<style>[hidden]{display:none!important}</style></head><body>')
raw = open(html, encoding='utf-8').read()
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(raw if raw.startswith('<!doctype') else SK + raw + '</body></html>')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
STATE = """(key) => { const s = window.ToEApp.sessions[key]; if (!s) return null;
  if (s.finished) return {finished: true, score: s.results && s.results.score, right: s.results && s.results.right, n: s.results && s.results.n};
  const q = s.qs[s.i], it = q.item;
  const o = {finished: false, i: s.i, n: s.qs.length, type: it.type, answer: it.answer, model: it.model || null, given: q.given === undefined ? null : q.given, done: !!q.done, select: it.select || 'one'};
  if (it.type === 'mol') { const E = window.ToEMol, m = E.parse(it.smiles); E.layout(m, {maxW: 9}); o.ids = E.resolve(m, it.pick || 'atom', it.answer).ids; }
  return o; }"""
def cell(v):
    """A worksheet value as a learner could type it: plain, or with a power of ten when it is very small or very large."""
    if v != 0 and (abs(v) < 1e-4 or abs(v) >= 1e9):
        return ('%.9e' % v).replace('e-0', 'e-').replace('e+0', 'e').replace('e+', 'e')
    return ('%.10f' % v).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)
def tap_part(pg, tid):
    """Tap a part of a drawn structure. The middle of a group's box can be empty (an ester is a T), so tap its first atom, as a learner would."""
    part = pg.locator(f'svg.mol-hot .mol-hit[data-t="{tid}"]')
    atom = part.locator('circle')
    (atom.first if atom.count() else part).click(force=True)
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
    elif t == 'mol':
        for tid in (st['ids'] if st['select'] == 'all' else st['ids'][:1]): tap_part(pg, tid)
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
report, problems = [], []
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    page.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    page.on('pageerror', lambda e: problems.append(f'pageerror: {e}'))
    page.goto(f'http://127.0.0.1:{port}/index.html#home')
    page.wait_for_timeout(800)
    for code in codes:
        lc = code.lower(); key = f'{kind}-{lc}'
        page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
        page.click('#begin'); page.wait_for_timeout(400)
        kinds = {}
        for step in range(80):
            st = page.evaluate(STATE, key)
            if st is None or st['finished']:
                break
            t = st['type']; kinds[t] = kinds.get(t, 0) + 1
            if t == 'self':
                page.click('#reveal'); page.wait_for_timeout(200)
                page.click('[data-self="yes"]'); page.wait_for_timeout(300)
                continue
            try:
                answer(page, st, key)
            except Exception as e:
                problems.append(f'{code}: question {st["i"] + 1} ({t}) could not be answered: {str(e)[:160]}'); break
            page.click('#submit')
            for _ in range(40 if t != 'code' else 200):
                page.wait_for_timeout(150)
                s2 = page.evaluate(STATE, key)
                if s2 is None or s2['finished'] or s2['i'] != st['i']:
                    break
            else:
                problems.append(f'{code}: question {st["i"] + 1} ({t}) did not advance')
                break
        st = page.evaluate(STATE, key)
        if not st or not st.get('finished'):
            problems.append(f'{code}: {kind} did not finish')
        else:
            report.append(f"{code}: {st['right']}/{st['n']} right, score {st['score']}, {kinds}")
            if st['score'] is not None and st['score'] < 0.999:
                problems.append(f"{code}: {kind} scored {st['score']} with the answer key")
    b.close()
httpd.shutdown()
shutil.rmtree(d, ignore_errors=True)
print('\n'.join(report)); print('PROBLEMS:' if problems else 'no problems'); print('\n'.join(problems))
sys.exit(1 if problems else 0)
