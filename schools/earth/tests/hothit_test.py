"""The page's click test (checker.js hotHit) and the validator's copy (drawfmt.hit) give the same answer on every hotspot drawing.

Each drawing is tried on a grid of points and in the middle of every label. usage: python3 tests/hothit_test.py [CODE ...]"""
import glob
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt
import drawview

JS = "const K = require(process.argv[1]); const q = JSON.parse(require('fs').readFileSync(0, 'utf8')); console.log(JSON.stringify(q.map((x) => x.p.map((p) => K.hotHit(x.d, p[0], p[1])))));"
codes = sys.argv[1:] or sorted(c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom'))
ask, want, where, named = [], [], [], 0
for code in codes:
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
        for line, sec, ans, src in drawview.blocks(path):
            if not ans:
                continue
            d = drawfmt.parse(src)
            pts = [[d['w'] * i / 23, d['h'] * j / 17] for i in range(24) for j in range(18)]
            for s in d['shapes']:
                if s.get('lab'):
                    named += 1
                    pts += [[(s['lab'][0] + s['lab'][2]) / 2, (s['lab'][1] + s['lab'][3]) / 2], [s['lab'][0], s['lab'][1]], [s['lab'][2] + 0.5, s['lab'][3]]]
            ask.append({'d': json.loads(json.dumps(d)), 'p': pts})
            want.append([drawfmt.hit(d, x, y) for x, y in pts])
            where.append('%s %s line %d' % (code, os.path.basename(path)[:-4], line))
got = json.loads(subprocess.run(['node', '-e', JS, os.path.join(ROOT, 'src', 'checker.js')], input=json.dumps(ask), capture_output=True, text=True, check=True).stdout)
bad = 0
for w, a, g, q in zip(where, want, got, ask):
    diff = [(p, x, y) for p, x, y in zip(q['p'], a, g) if x != y]
    if diff:
        bad += 1
        print('DIFFER', w, diff[:2])
print('%d hotspot drawings, %d points, %d regions named by a letter; %d drawings differ' % (len(ask), sum(len(q['p']) for q in ask), named, bad))
sys.exit(1 if bad else 0)
