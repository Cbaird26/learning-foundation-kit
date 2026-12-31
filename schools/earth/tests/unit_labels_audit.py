"""Numbers and letters of beds that stand on two different fills in one drawing, or two of them on one fill.

A section, a map or a log gives each unit its own fill and its own number. When the number 3 stands on the pattern of unit 2, every other
check passes: the number lies inside a shape, and the shape has a number. This audit reads every drawing in which at least three short
labels (a number or a capital letter) stand on filled shapes and lists a label that is found on two different fills, and, in drawings
where labels repeat, a fill that carries two different labels. Some hits are meant (points on a graph, a letter for a place and not for a
bed): look at the picture. python3 toolkit/labels.py CODE WEEK shows what lies under every word.

usage: python3 tests/unit_labels_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt      # noqa: E402
import drawview     # noqa: E402
import labels       # noqa: E402


def look(d):
    on = {}
    for s in d['shapes']:
        t = s.get('text', '').strip() if s['k'] == 'text' else ''
        if not re.fullmatch(r'[1-9]|1[0-2]|[A-Z]', t):      # larger numbers are values, not names
            continue
        w, a = drawfmt.text_width(s['text'], s.get('size', 13)), s.get('anchor', 'start')
        u = labels.under(d['shapes'], s['x'] + (0 if a == 'middle' else w / 2 if a == 'start' else -w / 2), s['y'], s.get('size', 13))
        if u is not None and u.get('fill') not in ('white', 'none', 'paper'):
            on.setdefault(t, []).append(str(u.get('fill')))
    if sum(len(v) for v in on.values()) < 3 or not any(len(v) > 1 for v in on.values()):
        return []
    out = ['%s stands on %s' % (t, ' and '.join(sorted(set(v)))) for t, v in sorted(on.items()) if len(set(v)) > 1]
    by = {}
    for t, v in on.items():
        for f in set(v):
            by.setdefault(f, set()).add(t)
    return out + ['%s carries %s' % (f, ', '.join(sorted(v))) for f, v in sorted(by.items()) if sum(t.isdigit() for t in v) > 1]


def main(codes):
    codes = codes or [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for p in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            for line, sec, ans, src in drawview.blocks(p):
                try:
                    d = drawfmt.parse(src)
                except Exception:      # the validator reports it
                    continue
                n += 1
                w = look(d)
                if w:
                    hits += 1
                    print('%s %s line %d (%s): %s' % (code, os.path.basename(p)[:-4], line, sec, '; '.join(w)))
    print('%d drawings read; %d to look at' % (n, hits))


main(sys.argv[1:])
