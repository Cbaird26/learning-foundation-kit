"""Visit every route of the built Earth and Climate Science site (every tool, practice exam and drill included) and report page errors, KaTeX errors, view errors and phone overflow.
usage: python3 route_test.py SITE_HTML [CODES,...|all] [desk|phone]      (the last argument runs one width only)"""
import sys, os, json, threading, http.server, functools, socketserver, tempfile, shutil
from playwright.sync_api import sync_playwright
html = sys.argv[1]
cat = json.load(open('/home/claude/earth/work/courses_raw.json'))
codes = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'all' else [c['code'] for c in cat]
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
ready = {f[:-5] for f in os.listdir('/home/claude/earth/build') if f.endswith('.json')}
d = tempfile.mkdtemp(dir=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp'))
SK = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
      '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style></head><body>')
raw = open(html, encoding='utf-8').read()
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(raw if raw.startswith('<!doctype') else SK + raw + '</body></html>')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = ['home', 'courses', 'start', 'errors', 'method', 'path', 'python', 'tools', 'practice-exams']
routes = list(BASE)   # the tools and the practice exams are read from the page itself, below, so this list cannot go stale
phone = list(routes)
for c in codes:
    lc = c.lower()
    routes.append(f'course-{lc}')
    if c not in ready:
        continue
    for w in range(1, 13):
        routes += [f'lesson-{lc}-{w:02d}', f'practice-{lc}-{w:02d}']
        phone += [f'lesson-{lc}-{w:02d}', f'practice-{lc}-{w:02d}']
    routes += [f'quiz-{lc}-{u}' for u in range(1, 7)] + [f'project-{lc}', f'midterm-{lc}', f'final-{lc}', f'challenge-{lc}']
    phone.append(f'project-{lc}')
problems, n = [], 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for width, tag, rs in ((1280, 'desk', routes), (390, 'phone', phone)):
        if ONLY and tag != ONLY:
            continue
        ctx = b.new_context(viewport={'width': width, 'height': 900})
        page = ctx.new_page()
        page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        page.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        cur = {'h': ''}
        page.on('console', lambda m: problems.append(f"[{tag}] #{cur['h']}: console.{m.type}: {m.text[:200]}") if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        page.on('pageerror', lambda e: problems.append(f"[{tag}] #{cur['h']}: pageerror: {e}"))
        page.goto(f'http://127.0.0.1:{port}/index.html#home')
        page.wait_for_timeout(800)
        extra = page.evaluate("""() => {
            const A = window.ToEApp, out = [];
            const T = A.Tools.TOOLS;
            (Array.isArray(T) ? T.map((t) => t.id || t.key || t.name) : Object.keys(T)).forEach((k) => out.push('tools-' + k));
            Object.keys(A.MOCKS).forEach((id) => {
                const m = A.MOCKS[id];
                m.sizes.forEach((n) => out.push('practice-exam-' + id + '-' + n));
                if (!m.noDrill) m.domains.forEach((_, i) => out.push('practice-drill-' + id + '-' + (i + 1)));
            });
            return out; }""")
        assert len([r for r in extra if r.startswith('tools-')]) >= 21 and len([r for r in extra if r.startswith('practice-exam-')]) >= 4, extra
        rs = BASE + extra + [r for r in rs if r not in BASE]
        for h in rs:
            cur['h'] = h
            page.evaluate(f"location.hash = '{h}'")
            page.wait_for_timeout(260 if tag == 'desk' else 200)
            n += 1
            info = page.evaluate("""() => ({
                kerr: Array.from(document.querySelectorAll('main .katex-error')).map(e => e.getAttribute('title') || e.textContent).slice(0, 3),
                over: document.documentElement.scrollWidth - window.innerWidth,
                txt: (document.querySelector('main') || document.body).innerText.slice(0, 200)})""")
            if info['kerr']:
                problems.append(f'[{tag}] #{h}: KaTeX error: {info["kerr"]}')
            if 'Something went wrong' in info['txt'] or 'not found' in info['txt'].lower()[:60]:
                problems.append(f'[{tag}] #{h}: view error: {info["txt"][:120]!r}')
            if info['over'] > 2:
                problems.append(f'[{tag}] #{h}: horizontal overflow {info["over"]}px')
        ctx.close()
    b.close()
httpd.shutdown()
shutil.rmtree(d, ignore_errors=True)
print(f'{n} route visits; {len(problems)} problems')
print('\n'.join(problems[:200]))
