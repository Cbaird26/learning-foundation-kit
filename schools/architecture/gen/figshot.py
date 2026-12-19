"""Render the drawings of a generator dump for a look: figshot.py DUMP.json OUT.png [ID] [N per kind] -> a light-mode page of
figures (each hotspot drawing with its answer outlined), labelled by generator, seed and kind."""
import json, re, sys, subprocess, os
A = '/home/claude/architecture/src/'
dump, out = sys.argv[1], os.path.abspath(sys.argv[2])
want = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else None
per = int(sys.argv[4]) if len(sys.argv) > 4 else 2
items = json.load(open(dump))
seen, figs = {}, []
for it in items:
    if want and it['id'] != want: continue
    kind = (it.get('meta') or {}).get('kind')
    key = (it['id'], json.dumps(kind))
    ds = []
    for fld in ('prompt', 'solution'):
        ds += [(json.loads(f), None) for f in re.findall(r'```drawingjson\n(.*?)\n```', it.get(fld) or '', re.S)]
    if it['type'] == 'hotspot': ds.append((it['drawing'], it['answer']))
    if not ds or seen.get(key, 0) >= per: continue
    seen[key] = seen.get(key, 0) + 1
    for d, ans in ds: figs.append({'cap': f"{it['id']} seed {it['seed']} {kind}", 'd': d, 'ans': ans})
css = open(A + 'app.css').read()
js = ''.join(open(A + f).read() + '\n' for f in ('mathtext.js', 'checker.js', 'app_draw.js'))
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>{css}
body{{background:var(--bg);color:var(--ink);padding:16px;max-width:760px;margin:0 auto;font:14px sans-serif}}</style></head><body><div id="out"></div>
<script>{js}</script><script>
const F = {json.dumps(figs)};
document.getElementById('out').innerHTML = F.map((f) => '<p>' + f.cap + '</p>' + ToEDraw.figure(f.d, f.ans ? {{ answer: f.ans }} : {{}})).join('');
</script></body></html>'''
page = os.path.splitext(out)[0] + '.html'
open(page, 'w').write(html)
js2 = f'''const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 760, height: 900 }}, deviceScaleFactor: 1 }});
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://{page}'); await p.screenshot({{ path: '{out}', fullPage: true }}); console.log('figures', {len(figs)}, 'errors', errs.length, errs.slice(0, 2)); await b.close(); }})();'''
open(page + '.js', 'w').write(js2)
subprocess.run(['node', page + '.js'], check=True)
