"""Hotspot questions in which the letter or number that names the right place lies outside the region that is the answer.

A learner who clicks the letter itself is then told that the mark is wrong. The name is taken from the last part of the answer's id
(well-l, piece-e, interval-5). usage: python3 tests/hotspot_labels_audit.py [CODE ...]"""
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt
import drawview

# the page's own grader decides what a click hits, with its small allowance around a region
JS = "const K = require(process.argv[1]); const q = JSON.parse(require('fs').readFileSync(0, 'utf8')); console.log(JSON.stringify(q.map((x) => K.hotHit(x.d, x.x, x.y))));"


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n, ask, say = 0, [], []
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            for line, sec, ans, src in drawview.blocks(path):
                if not ans:
                    continue
                n += 1
                d = drawfmt.parse(src)
                names = {a.split('-')[-1].lower() for a in ans}
                for s in d['shapes']:
                    if s['k'] != 'text' or s['text'].strip().lower() not in names or len(s['text'].strip()) > 3:
                        continue
                    w, a = drawfmt.text_width(s['text'], s.get('size', 13)), s.get('anchor', 'start')
                    x = s['x'] + (0 if a == 'middle' else w / 2 if a == 'start' else -w / 2)
                    ask.append({'d': {'w': d['w'], 'h': d['h'], 'shapes': d['shapes']}, 'x': x, 'y': s['y']})
                    say.append((code, os.path.basename(path)[:-4], line, s['text'], x, s['y'], ans))
    got = json.loads(subprocess.run(['node', '-e', JS, os.path.join(ROOT, 'src', 'checker.js')], input=json.dumps(ask), capture_output=True, text=True, check=True).stdout) if ask else []
    hits = 0
    for (code, name, line, text, x, y, ans), hit in zip(say, got):
        if hit not in ans:
            hits += 1
            print('%s %s line %d: a click on the label %s (%.0f, %.0f) hits %s, not the answer %s' % (code, name, line, text, x, y, hit or 'nothing', ', '.join(ans)))
    print('%d hotspot drawings read, %d labels that name an answer; %d to look at' % (n, len(ask), hits))


if __name__ == '__main__':
    main(sys.argv[1:])
