#!/usr/bin/env python3
"""Look at the drawings of a lesson the way a learner sees them on a phone.

    python3 toolkit/drawview.py C1 4            every drawing of content/C1/L04.txt
    python3 toolkit/drawview.py C1 project      the project file
    python3 toolkit/drawview.py C1              every drawing of the course (one picture for each file)
    python3 toolkit/drawview.py --text FILE     drawings from any text file with ```drawing blocks
    add  dark  to see the dark theme, or  wide  for a wide screen

It writes pictures to build/draw/ and prints their names: open them with the Read tool and look at every one. The right region
of a hotspot item is shaded green in the picture (the learner sees that only after answering). Each drawing is headed by its
file, its line and the section it stands in, followed by what the drawing checks say about it."""
import hashlib, json, os, re, sys, glob
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(R, 'toolkit'))
import drawfmt


def blocks(path):
    """(line, section, answer ids or None, source) for every ```drawing block of a file."""
    lines = open(path, encoding='utf-8').read().split('\n')
    out, sec, i, ans_at = [], '', 0, None
    while i < len(lines):
        ln = lines[i]
        if re.match(r'^@[a-z]+(\s+[a-z]+)?\s*$', ln.strip()) and ln.startswith('@'):
            sec = ln.strip()[1:]
        if re.match(r'^\s*(?:[a-z]+\*?:\s*)?```drawing\s*$', ln):
            body, start = [], i + 1
            i += 1
            while i < len(lines) and not re.match(r'^\s*```\s*$', lines[i]):
                body.append(lines[i]); i += 1
            hot = 'hotspot' in sec and (ln.strip().startswith('drawing:') or lines[start - 2].strip().startswith('drawing:'))
            ans = None
            if hot:
                for k in list(range(i, min(len(lines), i + 30))) + list(range(start, max(0, start - 30), -1)):
                    if lines[k].startswith('@') and k > i: break
                    m = re.match(r'^answer:\s*(.+)$', lines[k])
                    if m: ans = [a for a in re.split(r'[,\s]+', m.group(1).strip()) if a]; break
            out.append((start, sec, ans, '\n'.join(body)))
        i += 1
    return out


def main(argv):
    theme = 'dark' if 'dark' in argv else 'light'
    width = 720 if 'wide' in argv else 375
    argv = [a for a in argv if a not in ('dark', 'wide')]
    if not argv: sys.exit(__doc__)
    if argv[0] == '--text':       # a name of its own for each file, so that two writers with a file of the same name do not overwrite each other
        files = [(os.path.basename(argv[1]).rsplit('.', 1)[0] + '-' + hashlib.md5(os.path.abspath(argv[1]).encode()).hexdigest()[:6], argv[1])]
    else:
        code = argv[0]
        want = argv[1:] or ['*']
        files = []
        for w in want:
            pat = 'project.txt' if w == 'project' else '*.txt' if w == '*' else f'L{int(w):02d}.txt'
            files += [(f'{code}-{os.path.basename(p)[:-4]}', p) for p in sorted(glob.glob(os.path.join(R, 'content', code, pat)))]
    os.makedirs(os.path.join(R, 'build/draw'), exist_ok=True)
    css = open(os.path.join(R, 'src/app.css'), encoding='utf-8').read()
    js = ''.join('<script>' + open(os.path.join(R, 'src', f), encoding='utf-8').read() + '</script>' for f in ('geo.js', 'app_draw.js'))
    from playwright.sync_api import sync_playwright
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, path in files:
            D = []
            for line, sec, ans, src in blocks(path):
                head = f'{name} line {line} ({sec})'
                try:
                    d = drawfmt.parse(src)
                    notes = [f'{lv}: {m}' for lv, m in drawfmt.check(d)]
                except drawfmt.DrawError as e:
                    print('ERROR', head, e); bad += 1; continue
                for t in notes: print(head, '|', t)
                D.append([head + (' — answer: ' + ', '.join(ans) if ans else ''), d, ans])
            if not D:
                print(name, 'has no drawings'); continue
            html = (f'<!doctype html><html data-theme="{theme}"><meta charset="utf-8"><style>{css}</style><body><div style="padding:8px"><div id="x"></div></div>{js}'
                    f'<script>const D={json.dumps(D)};document.getElementById("x").innerHTML=D.map((q)=>"<h4 style=\'margin:12px 0 0;font:600 12px sans-serif\'>"+q[0].replace(/</g,"&lt;")+"</h4>"+'
                    '(q[2]?"<figure class=\\"dw-fig\\"><div class=\\"dw-wrap\\">"+ToEDraw.svg(q[1],{answer:q[2]})+"</div>"+ToEDraw.caption(q[1])+"</figure>":ToEDraw.figure(q[1]))).join("")</script></body></html>')
            tmp = os.path.join(R, 'build/draw', name + '.html')
            open(tmp, 'w', encoding='utf-8').write(html)
            pg = b.new_page(viewport={'width': width, 'height': 60}, device_scale_factor=1.6)
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('file://' + os.path.abspath(tmp))
            h = pg.evaluate('document.documentElement.scrollHeight')
            pg.set_viewport_size({'width': width, 'height': h})
            k = 0
            tops = pg.evaluate("Array.from(document.querySelectorAll('h4')).map((e) => Math.floor(e.getBoundingClientRect().top + scrollY) - 8)")
            cuts = [0]                                   # each picture ends between two drawings, never through one
            for a, b2 in zip(tops, tops[1:] + [h]):
                if b2 - cuts[-1] > 1250 and a > cuts[-1]:
                    cuts.append(a)
            for y, end in zip(cuts, cuts[1:] + [h]):
                out = os.path.join(R, 'build/draw', f'{name}_{k}.png')
                pg.screenshot(path=out, clip={'x': 0, 'y': y, 'width': width, 'height': end - y})
                print(os.path.abspath(out)); k += 1
            if errs: print('PAGE ERROR', name, errs); bad += 1
            pg.close()
            os.remove(tmp)
        b.close()
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main(sys.argv[1:])
