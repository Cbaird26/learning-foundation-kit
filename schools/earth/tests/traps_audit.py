"""Find number questions whose tolerance accepts the very mistake their solution warns about.

A solution often says what a mistake would give ("the other formula would give 0.87"). If the grader accepts that number, the
warning is empty and a learner who made the mistake is told that the answer is right. This script reads every `num` item, looks
in the solution's sentences that speak of a mistake for numbers inside the tolerance of the key, and prints them. A hit is not
always a defect (the sentence may repeat the right answer): read it, then narrow the tolerance, ask for another figure, or change
the numbers of the problem so that the mistake lands outside.

It also reads the prompts of number and worksheet questions for an example of how to type an answer ("Type 1.5e-1 for 0.15") that
is one of the answers.

usage: python3 tests/traps_audit.py [CODE ...]      (no arguments: every course written for this school)"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WARNS = re.compile(r"\b(would|instead|forget|forgetting|leaving|without|mistake|wrong|if you|reversed|upside)\b", re.I)
NUM = re.compile(r'(?<![\d.])\d[\d,{}]*\.?\d*(?:\s*\\times\s*10\^\{-?\d+\})?')


def value(s):
    m = re.match(r'([\d.]+)(?:\s*\\times\s*10\^\{(-?\d+)\})?$', s.replace('{,}', '').replace(',', '').strip())
    try:
        return float(m.group(1).rstrip('.')) * 10 ** int(m.group(2) or 0) if m else None
    except ValueError:
        return None


TYPED = re.compile(r'\b(?:[Tt]ype|[Ww]rite|[Ee]nter|such as|like)\s+`?(-?\d[\d,]*(?:\.\d+)?(?:[eE]-?\d+)?)')


def items(text, kinds=(' num',)):
    parts = re.split(r'(?m)^(@\w+(?: \w+)?)\s*$', text)
    for sec, body in zip(parts[1::2], parts[2::2]):
        if not sec.endswith(kinds):
            continue
        fields, k = {}, None
        for line in body.split('\n'):
            m = re.match(r'^([a-z]+)\*?: ?(.*)$', line)
            if m:
                k = m.group(1)
                fields.setdefault(k, []).append(m.group(2))
            elif k:
                fields[k][-1] += '\n' + line
        yield fields


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            for f in items(text, (' num', ' table')):
                keys = []
                for t in f.get('answer', [])[:1] + re.findall(r'\{\{([^{}]+)\}\}', ' '.join(f.get('cells', []))):
                    try:
                        keys.append(float(t.replace(',', '').strip()))
                    except ValueError:
                        pass
                for t in TYPED.findall(' '.join(f.get('prompt', []))):
                    v = float(t.replace(',', ''))
                    if any(k and abs(v / k - 1) < 0.002 for k in keys):
                        hits += 1
                        print('%s %s: the prompt gives an answer away as an example of typing: %s' % (code, os.path.basename(path)[:-4], t))
            for f in items(text):
                try:
                    a = float(f['answer'][0].strip())
                except (KeyError, ValueError):
                    continue
                n += 1
                tol = f.get('tol', ['0'])[0].strip()
                room = abs(a) * float(tol[:-1]) / 100 if tol.endswith('%') else float(tol or 0)
                for sentence in re.split(r'(?<=[.;]) ', ' '.join(f.get('solution', []))):
                    if not WARNS.search(sentence):
                        continue
                    after = sentence[WARNS.search(sentence).start():]
                    bad = [x for x in NUM.findall(after) if value(x) is not None and value(x) != abs(a) and abs(value(x) - abs(a)) <= room * 1.0001]
                    if bad:
                        hits += 1
                        print('%s %s: key %g, tol %s, accepts %s: "%s" in: %s' % (code, os.path.basename(path)[:-4], a, tol, ', '.join(bad), sentence.strip()[:160].replace('\n', ' '), f['prompt'][0][:60].replace('\n', ' ')))
    print('%d number questions read; %d to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
