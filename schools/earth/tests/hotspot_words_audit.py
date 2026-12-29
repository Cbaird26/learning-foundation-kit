"""Hotspot questions that never say in words where their marked places are.

A learner who cannot see the drawing well can still reason about "A in the valley west of the ridge, B on its crest, C ...". The
prompt has to say where the marked places lie, unless reading that off the drawing is the very thing asked. This prints the
questions that only count them ("Five places are marked. Click ..."). usage: python3 tests/hotspot_words_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KIND = r'(?:places|points|spots|sites|dots|letters|positions|locations|circles)'
MARKED = re.compile(r'\b' + KIND + r'\b[^.]*\b(?:are|is) (?:marked|lettered|numbered|shown)[^.]*\.', re.I)
WHERE = re.compile(r':|\b(?:[A-Z]|[1-9])\b[^.]*\b(?:at|in|on|near|over|above|below|under|beside|between|behind|ahead|north|south|east|west|left|right|top|bottom|middle)\b')


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            for m in re.finditer(r'(?ms)^@(\w+ hotspot)\s*$(.*?)(?=^@|\Z)', text):
                q = re.search(r'(?m)^prompt: ?(.*)$', m.group(2))
                if not q:
                    continue
                n += 1
                k = MARKED.search(q.group(1))
                if k and not WHERE.search(q.group(1)[k.start():]):
                    hits += 1
                    print('%s %s line %d: %s' % (code, os.path.basename(path)[:-4], text[:m.start()].count('\n') + 1, q.group(1)[max(0, k.start() - 30):k.end() + 110]))
    print('%d hotspot questions read; %d to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
