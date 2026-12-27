"""Draw every symbol of the drawing language and look: python3 tests/draw_gallery.py [out dir] [light|dark] [width]
Also fails on parser errors, warnings the samples should not raise, and page errors."""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(R, 'toolkit'))
import drawfmt
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gallery'; theme = sys.argv[2] if len(sys.argv) > 2 else 'light'; W = int(sys.argv[3]) if len(sys.argv) > 3 else 375
os.makedirs(out, exist_ok=True)
D, bad = [], 0
for part in open(os.path.join(R, 'tests/drawings/gallery.txt'), encoding='utf-8').read().split('## ')[1:]:
    name, src = part.split('\n', 1)
    try:
        d = drawfmt.parse(src)
    except drawfmt.DrawError as e:
        print('ERROR', name, e); bad += 1; continue
    for lv, m in drawfmt.check(d):
        print(lv, '|', name, '|', m); bad += lv == 'error'
    D.append((name, d))
css = open(os.path.join(R, 'src/app.css'), encoding='utf-8').read()
js = ''.join('<script>' + open(os.path.join(R, 'src', f), encoding='utf-8').read() + '</script>' for f in ('geo.js', 'app_draw.js'))
html = f'<!doctype html><html data-theme="{theme}"><meta charset="utf-8"><style>{css}</style><body><div style="padding:8px"><div id="x"></div></div>{js}<script>const D={json.dumps(D)};document.getElementById("x").innerHTML=D.map((q)=>"<h4 style=\'margin:10px 0 0\'>"+q[0]+"</h4>"+ToEDraw.figure(q[1])).join("")</script></body></html>'
open(out + '/gallery.html', 'w', encoding='utf-8').write(html)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': W, 'height': 900}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('file://' + out + '/gallery.html')
    figs = pg.query_selector_all('.dw-fig'); n = len(figs)
    print(n, 'drawings; page errors:', errs)
    h = pg.evaluate('document.documentElement.scrollHeight'); k = 0
    pg.set_viewport_size({'width': W, 'height': h})
    for y in range(0, h, 1500):
        pg.screenshot(path=f'{out}/{theme}{W}_{k}.png', clip={'x': 0, 'y': y, 'width': W, 'height': min(1500, h - y)}); k += 1
    print(k, 'pictures in', out)
sys.exit(1 if bad or errs else 0)
