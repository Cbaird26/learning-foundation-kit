#!/usr/bin/env python3
"""Which shape lies under each word of a drawing: a letter that stands on the wrong bed passes every other check.

    python3 toolkit/labels.py CODE [week ...]      drawings of a course (project for the project)
    python3 toolkit/labels.py --text FILE [line ...]

For every drawing it prints each word, the place of its middle, and the id and fill of the topmost filled shape there. The small white
disk or box that carries a number does not count: what lies under it does."""
import glob, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(R, 'toolkit'))
import drawfmt, drawview


def inside(pt, pts):
    x, y = pt
    c, n = False, len(pts)
    for i in range(n):
        (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def under(shapes, x, y, size=13):
    for s in reversed(shapes):
        if not s.get('fill'):
            continue
        k = s['k']
        if s['fill'] in ('white', 'none', 'paper') and ((k == 'circle' and s['r'] <= 1.2 * size) or (k == 'rect' and s['h'] <= 2 * size)):
            continue      # the disk or box behind a number
        if (k == 'poly' and inside((x, y), s['pts'])) or (k == 'rect' and s['x'] <= x <= s['x'] + s['w'] and s['y'] <= y <= s['y'] + s['h']) \
                or (k == 'circle' and (x - s['cx']) ** 2 + (y - s['cy']) ** 2 <= s['r'] ** 2) or (k == 'curve' and s.get('closed') and inside((x, y), drawfmt.smooth(s['pts'], True))):
            return s
    return None


def report(path, lines=()):
    for line, sec, ans, src in drawview.blocks(path):
        if lines and line not in lines:
            continue
        d = drawfmt.parse(src)
        print('---', os.path.basename(path), 'line', line, sec, 'answer: ' + ', '.join(ans) if ans else '')
        for s in d['shapes']:
            if s['k'] != 'text':
                continue
            w, a = drawfmt.text_width(s['text'], s.get('size', 13)), s.get('anchor', 'start')
            cx = s['x'] + (0 if a == 'middle' else w / 2 if a == 'start' else -w / 2)
            u = under(d['shapes'], cx, s['y'], s.get('size', 13))
            print('   %-36r at %6.1f,%6.1f on %s' % (s['text'], cx, s['y'], (u.get('id') or 'a shape without a name') + ', ' + str(u.get('fill')) if u else 'nothing'))


def main(argv):
    if not argv:
        sys.exit(__doc__)
    if argv[0] == '--text':
        return report(argv[1], [int(a) for a in argv[2:]])
    for w in argv[1:] or ['*']:
        pat = 'project.txt' if w == 'project' else '*.txt' if w == '*' else 'L%02d.txt' % int(w)
        for p in sorted(glob.glob(os.path.join(R, 'content', argv[0], pat))):
            report(p)


if __name__ == '__main__':
    main(sys.argv[1:])
