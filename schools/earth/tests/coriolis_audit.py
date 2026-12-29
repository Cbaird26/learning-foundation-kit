"""Does a printed Coriolis parameter belong to the latitude beside it?

In every paragraph or question that names a latitude (47° N) and gives f (or f₀) or β as a number, f is compared with 2Ω sin φ and β with
2Ω cos φ / a for every latitude named there; a value that fits none of them within 1.5% is printed. A question may give a rounded value
such as 1.0 × 10⁻⁴ "for middle latitudes": read what is listed. usage: python3 tests/coriolis_audit.py [CODE ...]"""
import glob
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUM = r'(-?\d+(?:\.\d+)?)\s*(?:\\times\s*|\\cdot\s*|\\?\s*×\s*)10\^\{?(-?\d+)\}?'
LAT = re.compile(r'(\d{1,2}(?:\.\d+)?)\s*(?:°|\^\\circ)\s*(?:\\?,?\s*\$?\s*)(N|S|north|south)\b|latitude(?:\s+of)?\s+(\d{1,2}(?:\.\d+)?)\s*°')


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = re.sub(r'(?s)```.*?```', lambda m: '\n' * m.group(0).count('\n'), open(path, encoding='utf-8').read())
            for sec in re.finditer(r'(?ms)^@(\w+(?: \w+)?)\s*$(.*?)(?=^@|\Z)', text):
                blocks = [(0, sec.group(2))] if not sec.group(1).startswith('article') else [(m.start(), m.group(0)) for m in re.finditer(r'(?s)(?:[^\n]|\n(?!\n))+', sec.group(2))]
                for off, b in blocks:
                    lats = [float(x or z) for x, _, z in LAT.findall(b)]
                    if not lats:
                        continue
                    for kind, rx in (('f', r'(?<![A-Za-z\\])f(?:_\{?0\}?)?\s*=\s*' + NUM), ('beta', r'\\beta\s*=\s*' + NUM)):
                        for m in re.finditer(rx, b):
                            v = float(m.group(1)) * 10 ** int(m.group(2))
                            want = [2 * 7.292e-5 * (math.sin(math.radians(a)) if kind == 'f' else math.cos(math.radians(a)) / 6.371e6) for a in lats]
                            n += 1
                            if not any(abs(abs(v) / w - 1) < 0.015 for w in want if w):
                                hits += 1
                                line = text[:sec.start(2) + off + m.start()].count('\n') + 1
                                print('%s %s line %d: %s = %.3g, but the latitudes named there (%s) give %s' % (code, os.path.basename(path)[:-4], line, kind, v, ', '.join('%g' % a for a in sorted(set(lats))), ', '.join('%.3g' % w for w in sorted(set(want)))))
    print('%d values read; %d to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
