"""Hotspot questions that ask for a curve: does a click anywhere on the right curve count?

A curve is clickable through a rectangle or a zone laid over it, and where that is too short a learner who clicks the right curve at
another place is told that the mark is wrong. For every hotspot question whose prompt asks for a curve, line, path or graph, this
walks along each drawn curve that runs through an answer region and prints the share of it that counts, when that is less than nine
tenths. A curve may cross the region by chance, or only one part of it may be the answer: read the prompt.
usage: python3 tests/curve_hit_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt
import drawview

ASKS = re.compile(r'\b(?:click|mark)\b[^.?]*\b(curve|line|path|graph|trace|profile|hydrograph|ray|track)s?\b', re.I)


def walk(s):
    pts = s.get('pts') or [(s['x1'], s['y1']), (s['x2'], s['y2'])]
    if s['k'] == 'curve':
        pts = drawfmt.smooth(pts, s.get('closed', False))
    out, length = [], 0
    for (a, b), (c, e) in zip(pts, pts[1:]):
        seg = ((c - a) ** 2 + (e - b) ** 2) ** 0.5
        length += seg
        n = max(1, int(seg / 2))
        out += [(a + (c - a) * i / n, b + (e - b) * i / n) for i in range(n)]
    return out + [pts[-1]], length


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read().split('\n')
            for line, sec, ans, src in drawview.blocks(path):
                if not ans:
                    continue
                i = line - 1
                while i > 0 and not text[i].startswith('prompt:'):
                    i -= 1
                asked = ASKS.search(text[i])
                if not asked:
                    continue
                n += 1
                d = drawfmt.parse(src)
                for s in d['shapes']:
                    if s['k'] not in ('curve', 'pline', 'line') or s.get('id'):
                        continue
                    pts, length = walk(s)
                    if length < 60:
                        continue
                    share = sum(drawfmt.hit(d, x, y) in ans for x, y in pts) / len(pts)
                    if 0.25 <= share < 0.9:
                        hits += 1
                        lost = [p for p in pts if drawfmt.hit(d, *p) not in ans]
                        print('%s %s line %d (answer %s): %d%% of a %s counts; not at (%.0f, %.0f) | %s' % (
                            code, os.path.basename(path)[:-4], line, ', '.join(ans), round(100 * share), s['k'], lost[len(lost) // 2][0], lost[len(lost) // 2][1], asked.group(0)[:90]))
    print('%d hotspot questions ask for a curve; %d to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
