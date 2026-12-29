"""Which standard words of a subject does a course never use?

tests/standard_terms.txt holds, for each course, the words that the index of a standard textbook would have. This script looks for
them in the course's lessons (letter case, accents and the kind of dash do not matter) and prints the missing ones. A missing word
is a question, not a fault: the idea may be taught without its name (then add the name where it is taught), it may be taught in
another course of the path, or it may lie outside the course. A learner who sits an exam needs the names.

usage: python3 tests/terms_audit.py [CODE ...]      (no arguments: every course with a list)"""
import glob
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def plain(s):
    s = re.sub(r'\\(?:mathrm|text|mathbf)\{([^{}]*)\}', r'\1', s)
    s = re.sub(r'[$_{}^\\]', '', s)
    s = s.replace('−', '-').replace('–', '-').replace('—', '-').replace('’', "'").replace('″', '"')
    return re.sub(r'\s+', ' ', ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c)).lower())


def main(codes):
    lists = {}
    for line in open(os.path.join(ROOT, 'tests', 'standard_terms.txt'), encoding='utf-8'):
        if line.strip() and not line.startswith('#'):
            code, terms = line.split(':', 1)
            lists[code] = [t.strip() for t in terms.split(';') if t.strip()]
    for code in codes or lists:
        if code not in lists:
            print(code, 'has no list')
            continue
        files = sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt')))
        if len(files) < 13:
            if codes:
                print(code, 'is not complete yet (%d of 13 files)' % len(files))
            continue
        text = plain(' '.join(open(p, encoding='utf-8').read() for p in files))
        missing = [t for t in lists[code] if not any(re.search(r'(?<![a-z])' + re.escape(plain(a.strip())), text) for a in t.split('|'))]
        print('%s: %d of %d standard words found; missing: %s' % (code, len(lists[code]) - len(missing), len(lists[code]), '; '.join(m.split('|')[0] for m in missing) or 'none'))


if __name__ == '__main__':
    main(sys.argv[1:])
