"""Two faults in drawings that no other check sees: words lying on a data mark, and contour lines that cross.

Words: a text whose box covers the center of a mark (dot, star, well ...) hides it. Contours: in a drawing without axes, three or more
open or closed curves of one tone and weight look like the contours of a map; two of them that cross are printed, because contours of
one quantity never do (an overhang aside). usage: python3 tests/drawing_audit.py [CODE ...]"""
import glob
import itertools
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt
import drawview


def meet(p, q, r, s):
    d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])
    if abs(d) < 1e-9:
        return None
    t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d
    u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d
    return (p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])) if 0 < t < 1 and 0 < u < 1 else None


def box(p):
    return min(a[0] for a in p), max(a[0] for a in p), min(a[1] for a in p), max(a[1] for a in p)


def cross(a, b):
    A, B = box(a), box(b)
    if A[1] < B[0] or B[1] < A[0] or A[3] < B[2] or B[3] < A[2]:
        return []
    out = []
    for p, q in zip(a, a[1:]):
        if max(p[0], q[0]) < B[0] or min(p[0], q[0]) > B[1] or max(p[1], q[1]) < B[2] or min(p[1], q[1]) > B[3]:
            continue
        for r, s in zip(b, b[1:]):
            if max(p[0], q[0]) < min(r[0], s[0]) or max(r[0], s[0]) < min(p[0], q[0]) or max(p[1], q[1]) < min(r[1], s[1]) or max(r[1], s[1]) < min(p[1], q[1]):
                continue
            z = meet(p, q, r, s)
            if z:
                out.append((round(z[0]), round(z[1])))
    return out


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            name = os.path.basename(path)[:-4]
            for line, sec, ans, src in drawview.blocks(path):
                n += 1
                try:
                    d = drawfmt.parse(src)
                except drawfmt.DrawError:
                    continue
                for t in d['shapes']:
                    if t['k'] != 'text' or t.get('rot'):
                        continue
                    fs, a = t.get('size', 13), t.get('anchor', 'start')
                    w = drawfmt.text_width(t['text'], fs)
                    x0 = t['x'] - (w / 2 if a == 'middle' else w if a == 'end' else 0)
                    for m in d['shapes']:
                        if m['k'] == 'mark' and x0 + 1 <= m['x'] <= x0 + w - 1 and t['y'] - 0.7 * fs <= m['y'] <= t['y'] + 0.05 * fs:
                            hits += 1
                            print('%s %s line %d: the words %r cover the %s at (%.0f, %.0f)' % (code, name, line, t['text'][:40], m.get('kind', 'mark'), m['x'], m['y']))
                if any(s['k'] == 'axes' for s in d['shapes']):
                    continue
                groups = {}
                for s in d['shapes']:
                    if s['k'] == 'curve' and not s.get('dash') and s.get('fill') in (None, 'none'):
                        p = drawfmt.smooth(s['pts'], s.get('closed', False))
                        groups.setdefault((s.get('tone'), s.get('weight')), []).append(p + [p[0]] if s.get('closed') else p)
                for key, group in groups.items():
                    if len(group) < 3:
                        continue
                    pairs = [(i, j, z) for (i, a), (j, b) in itertools.combinations(enumerate(group), 2) for z in [cross(a, b)] if z]
                    hits += bool(pairs)
                    if len(pairs) > 6:                      # an ensemble's bundle of tracks, not contours
                        print('%s %s line %d: %d pairs of curves cross (a bundle of forecasts or paths is fine)' % (code, name, line, len(pairs)))
                        continue
                    for i, j, z in pairs:
                        print('%s %s line %d: curves %d and %d of tone %s, weight %s cross at %s' % (code, name, line, i + 1, j + 1, key[0] or 'ink', key[1] or 'usual', z[:3]))
    print('%d drawings read; %d things to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
