"""Render every drawing of one lesson (article, examples, case, practice, quiz; hotspot answers outlined) to a PNG to look at.
usage: python3 course_figs.py CODE NN [OUT.png]   (NN is the week, 01-12, or P for the project; run the validator first,
because the drawings are read from build/CODE.json)  ->  prints the PNG's path; open it with an image viewer or the Read tool."""
import json, os, re, sys, subprocess
A = '/home/claude/architecture'
code, wk = sys.argv[1].upper(), sys.argv[2].upper()
out = os.path.abspath(sys.argv[3] if len(sys.argv) > 3 else os.path.join(A, 'gen', 'tmp', f'figs_{code}_{wk}.png'))
os.makedirs(os.path.dirname(out), exist_ok=True)
C = json.load(open(os.path.join(A, 'build', code + '.json')))
part = C.get('project') if wk == 'P' else next((l for l in C['lessons'] if l['id'].endswith('-' + wk.zfill(2))), None)
if not part:
    sys.exit(f'no {"project" if wk == "P" else "week " + wk} in build/{code}.json (run the validator first)')
figs = []
def walk(o, where):
    if isinstance(o, dict):
        if o.get('type') == 'hotspot' and isinstance(o.get('drawing'), dict):
            figs.append({'cap': where + ' (hotspot; answer outlined)', 'd': o['drawing'], 'ans': o.get('answer')})
        for k, v in o.items():
            if k != 'drawing': walk(v, where + '/' + str(k))
    elif isinstance(o, list):
        for k, v in enumerate(o): walk(v, where + '/' + str(k))
    elif isinstance(o, str) and 'drawingjson' in o:
        for m in re.finditer(r'```drawingjson\n(.*?)\n```', o, re.S):
            figs.append({'cap': where, 'd': json.loads(m.group(1)), 'ans': None})
walk(part, f'{code} {wk}')
css = open(A + '/src/app.css').read()
js = ''.join(open(A + '/src/' + f).read() + '\n' for f in ('mathtext.js', 'checker.js', 'app_draw.js'))
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>{css}
body{{background:var(--bg);color:var(--ink);padding:16px;max-width:760px;margin:0 auto;font:13px sans-serif}}</style></head><body><div id="out"></div>
<script>{js}</script><script>
const F = {json.dumps(figs)};
document.getElementById('out').innerHTML = F.map((f) => '<p>' + f.cap + '</p>' + ToEDraw.figure(f.d, f.ans ? {{ answer: f.ans }} : {{}})).join('');
</script></body></html>'''
page = os.path.splitext(out)[0] + '.html'
open(page, 'w').write(html)
js2 = f'''const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 760, height: 900 }}, deviceScaleFactor: 1 }});
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://{page}'); await p.screenshot({{ path: '{out}', fullPage: true }}); if (errs.length) console.log('page errors', errs.slice(0, 2)); await b.close(); }})();'''
open(page + '.js', 'w').write(js2)
subprocess.run(['node', page + '.js'], check=True)
print(out, f'({len(figs)} drawings)')
