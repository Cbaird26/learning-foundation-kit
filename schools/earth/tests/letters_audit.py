"""Places in a drawing named by a letter that the same lesson uses as a symbol.

"Click the well where K is largest" is hard to read when one of the wells is called K. For every lesson this lists the drawings whose
places carry a letter (region well-K with the label K, or a dot labeled K) that also stands as a symbol in the lesson's formulas or as
a name in its words (P waves). Number such places, or take letters that the lesson does not need.
usage: python3 tests/letters_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import drawfmt
import drawview


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            words = re.sub(r'(?s)```.*?```', ' ', text)
            used = {}
            for m in [m for row in words.split('\n') for m in re.findall(r'\$\$?([^$]+)\$', row.replace('\\$', ' '))]:
                m = re.sub(r'\\(?:mathrm|text|operatorname)\{([A-Z])\}', r' \1 ', m)      # one capital stays: radicals A and B beside stretches A and B
                m = re.sub(r'\\(?:mathrm|text|operatorname)\{[^{}]*\}', ' ', m)
                m = re.sub(r'\\[A-Za-z]+', ' ', m)
                m = re.sub(r'_(?:\{[^{}]*\}|.)', ' ', m)
                for c in set(re.findall(r'(?<![A-Za-z])([A-Z])(?![A-Za-z])', m)):
                    used[c] = used.get(c, 0) + 1
            for c in re.findall(r'\b([PS])(?:[- ]waves?)\b', words):
                used[c] = used.get(c, 0) + 3
            symbols = {c for c, k in used.items() if k >= 3}
            for line, sec, ans, src in drawview.blocks(path):
                try:
                    d = drawfmt.parse(src)
                except drawfmt.DrawError:
                    continue
                n += 1
                here = {w.strip() for s in d['shapes'] for w in (s.get('text') or '', s.get('label') or '') if re.fullmatch(r'[A-Z]', w.strip())}
                named = {str(s['id']).split('-')[-1] for s in drawfmt.regions(d)} | {c for c in here if re.search(r'\b(?:at|point|place|site|well|station|town|and|from|to) ' + c + r'\b', words)}
                clash = sorted(here & symbols & named)
                if clash:
                    hits += 1
                    print('%s %s line %d (%s): %s' % (code, os.path.basename(path)[:-4], line, sec, ', '.join('%s (%d formulas)' % (c, used[c]) for c in clash)))
    print('%d drawings read; %d with a letter that is also a symbol' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
