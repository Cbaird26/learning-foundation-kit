"""Hotspot drawings that are the article's own figure again, perhaps shifted or mirrored.

A learner who answers by looking up at the figure has not read the new one. Every polygon, line and curve of three or more points gets
a signature that does not change when it is moved, mirrored or turned end for end; two drawings of one lesson that share two or more
of them, and at least half of the smaller one, are printed. A shared frame or a shared landform may be fair: look at both.
usage: python3 tests/figure_reuse_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawview


def shapes(src):
    out = set()
    for ln in src.split('\n'):
        m = re.match(r'(?:poly|pline|curve) (?:[a-zA-Z][\w-]* )?((?:@?-?[\d.]+,-?[\d.]+ ?)+)', ln)
        if m:
            p = [tuple(float(v.strip('@')) for v in q.split(',')) for q in m.group(1).split()]
            if len(p) >= 3:
                out.add(tuple(sorted((round(abs(b[0] - a[0]), 1), round(abs(b[1] - a[1]), 1)) for a, b in zip(p, p[1:]))))
    return out


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            D = [(line, sec, ans, shapes(src)) for line, sec, ans, src in drawview.blocks(path)]
            for i, a in enumerate(D):
                n += bool(a[2])
                for b in D[i + 1:]:
                    if not (a[2] or b[2]) or a[1] == 'case':          # a question on a case's own exhibit is meant to show it again
                        continue
                    both = a[3] & b[3]
                    if len(both) >= 2 and 2 * len(both) >= min(len(a[3]), len(b[3])):
                        hits += 1
                        print('%s %s: the drawings at lines %d (%s) and %d (%s) share %d shapes of %d and %d' % (
                            code, os.path.basename(path)[:-4], a[0], a[1], b[0], b[1], len(both), len(a[3]), len(b[3])))
    print('%d hotspot drawings read; %d pairs to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
