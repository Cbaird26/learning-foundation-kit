"""Right answers that stand in the article almost word for word.

For every multiple-choice, multiple-select and matrix question this compares the words of the right choice (or of a row) with every
sentence of the article. A right answer that shares most of its
words with a sentence can be found by searching for it, so the question tests recognition. Many hits are fair: a matrix row has to use
the words of the subject. Read each one and ask whether a learner who has not understood could answer it from the sentence alone; if so,
change the situation in the question, or take the sentence out of the article.

usage: python3 tests/overlap_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STOP = set('''the a an of in on at to and or is are was it its that this with for by from as be has have not no so than then into over
under which what when where how much more most one two each every there their they them will would can could may your you if but he she
his her who did do does about up out off only also very same other all any some such still just before after between through near far
own because since'''.split())


def words(s):
    return {w for w in re.findall(r"[a-z][a-z\-']+", s.lower()) if w not in STOP and len(w) > 3}


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for p in sorted(glob.glob(os.path.join(ROOT, 'content', code, 'L*.txt'))):
            s = re.sub(r'(?s)```.*?```', lambda m: '\n' * m.group(0).count('\n'), open(p, encoding='utf-8').read())
            if '@article' not in s or '@practice' not in s:
                continue
            art = s.split('@article', 1)[1].split('@practice', 1)[0]
            sents = [x.strip() for x in re.split(r'(?<=[.?!:])\s+|\n+', art) if len(words(x)) >= 4]
            for m in re.finditer(r'(?ms)^@(practice|quiz) (mc|ms|matrix)\s*$(.*?)(?=^@|\Z)', s):
                body, line = m.group(3), s[:m.start()].count('\n') + 1
                look = [('right choice', t) for t in re.findall(r'(?m)^choice\*: (.*)$', body)] + [('row', t) for t in re.findall(r'(?m)^row: (.*?) =>', body)]
                n += 1
                for name, t in look:
                    w = words(t)
                    best = None
                    for x in sents:
                        xw = words(x)
                        both = xw & w
                        share = len(both) / max(1, min(len(xw), len(w)))
                        if len(both) >= 4 and share >= 0.62 and (best is None or share > best[0]):
                            best = (share, x)
                    if best:
                        hits += 1
                        print('%s %s line %d (%s %s), %s: %s\n      article: %s' % (code, os.path.basename(p)[:-4], line, m.group(1), m.group(2), name, re.sub(r'\s+', ' ', t)[:170], re.sub(r'\s+', ' ', best[1])[:240]))
    print('%d questions read; %d to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
