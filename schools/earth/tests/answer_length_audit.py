"""Written questions (`self`) whose model answer is much longer than the prompt allows the learner.

A prompt that asks for "about 80 words" and shows a model answer of 150 tells a learner who kept to it that the work falls short.
Lists every self item whose prompt names a number of words or sentences, when the solution is over 1.25 times that length (the part
after a line that begins "What to look for", "Check" or "Rubric" is not counted). Shorten the answer or raise the number.
usage: python3 tests/answer_length_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUM = {'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15}


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            for m in re.finditer(r'(?ms)^@\w+ self\s*$(.*?)(?=^@|\Z)', text):
                body = m.group(1)
                line = text[:m.start()].count('\n') + 1
                p = re.search(r'(?ms)^prompt: ?(.*?)(?=^[a-z]+\*?: )', body)
                s = re.search(r'(?ms)^solution: ?(.*?)(?=^[a-z]+\*?: |\Z)', body)
                if not p or not s:
                    continue
                ask = p.group(1)
                a = re.split(r'(?m)^\**(?:What to look for|Check|Rubric|A good answer)', s.group(1))[0]
                words = len(re.findall(r'\S+', re.sub(r'\$[^$]*\$', ' x ', a)))
                sentences = len(re.findall(r'[.?!](?=\s|$)', a))
                w = re.search(r'(?:(\d+)\s*(?:to|–|-)\s*)?(\d+)\s+words', ask)
                t = re.search(r'\b(?:(?:%s|\d+)\s+(?:to|or)\s+)?(%s|\d+)\s+(?:short\s+|plain\s+)?sentences' % ('|'.join(NUM), '|'.join(NUM)), ask, re.I)
                if w:
                    n += 1
                    if words > 1.25 * int(w.group(2)):
                        hits += 1
                        print('%s %s line %d: asks for %s words, the model answer has %d' % (code, os.path.basename(path)[:-4], line, w.group(2), words))
                elif t:
                    n += 1
                    k = NUM.get(t.group(1).lower()) or int(t.group(1))
                    if sentences > 1.25 * k + 0.5:
                        hits += 1
                        print('%s %s line %d: asks for %s sentences, the model answer has %d' % (code, os.path.basename(path)[:-4], line, t.group(1), sentences))
    print('%d written questions name a length; %d model answers are longer' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
