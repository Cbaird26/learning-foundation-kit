"""Compare every printed key with what its own check computes.

A wide tolerance hides a key that is off by a unit: a worksheet with `tol: 1%` graded 652 as right although its check
gives 651.499, and the solution printed 652 too. This audit reads each num answer and each worksheet blank as it is
written in the content file and reports it when it is not the rounded value of its check. A whole number that ends in
zeros may have been rounded to the ten or hundred the prompt asks for, so its last figure that is not zero is taken as
its last place. Items without a check: are counted and left out.

usage: python3 tests/key_audit.py [CODE ...]     (no codes: every course written for this school)
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import lessonfmt      # noqa: E402
import validate       # noqa: E402

NEW = ['H15'] + ['C%d' % i for i in range(1, 8)] + ['S%d' % i for i in range(1, 13)] + ['A%d' % i for i in range(1, 15)] + ['G%d' % i for i in range(1, 8)] + ['R1', 'R2']


def items(path):
    t = open(path, encoding='utf-8').read()
    if path.endswith('project.txt'):
        return [('exam', q) for q in lessonfmt.parse_project(t)['exam']]
    L = lessonfmt.parse_lesson(t)
    return [(s, q) for s in ('practice', 'quiz') for q in L[s]]


def written(lines, start):
    """The worksheet blanks of the item that begins at a line, as they are typed: {{0.143}}, {{1.90e6}}."""
    out = []
    for l in lines[start:]:
        if l.startswith('@'):
            break
        if l.startswith('cells:'):
            out += re.findall(r'\{\{\s*([^{}]*?)\s*\}\}', l)
    return out


def unit(text):
    """The size of one step of the last place a key is written to."""
    s = str(text).replace(',', '').replace('−', '-').strip().lower()
    m = re.match(r'-?\d*\.?\d*(?:e([+-]?\d+))?$', s)
    if not m or s in ('', '-', '.'):
        return None
    e = int(m.group(1) or 0)
    mant = s.split('e')[0]
    if '.' in mant:
        d = len(mant.split('.')[1])
        return 10.0 ** (e - d)
    z = len(mant) - len(mant.rstrip('0')) if mant.strip('-0') else 0
    return 10.0 ** (e + z)


def main():
    codes = [a for a in sys.argv[1:] if not a.startswith('-')] or NEW
    n = bad = without = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            try:
                its = items(path)
            except Exception as ex:      # a file being written: the validator reports what is wrong with it
                print('  SKIP ', code, os.path.basename(path), str(ex)[:100])
                continue
            lines = open(path, encoding='utf-8').read().split('\n')
            for s, q in its:
                if q['type'] == 'table':
                    keys = written(lines, q['line'])
                elif q['type'] == 'num':
                    keys = [str(q['answer'])]
                else:
                    continue
                if not q.get('check'):
                    without += len(keys)
                    continue
                try:
                    ex = validate.flatten_vals(validate.run_check(q['check']))
                except Exception as e:
                    print('  SKIP ', code, os.path.basename(path), 'line', q['line'], str(e)[:100])
                    continue
                if len(keys) != len(ex):
                    print('  SKIP ', code, os.path.basename(path), 'line', q['line'], '%d keys read, %d values computed' % (len(keys), len(ex)))
                    continue
                for i, (k, x) in enumerate(zip(keys, ex)):
                    u = unit(k)
                    if u is None:
                        continue
                    n += 1
                    v = float(k.replace(',', '').replace('−', '-'))
                    if abs(v - float(x)) > 0.5 * u * (1 + 1e-7) + 1e-12 * abs(v):
                        bad += 1
                        where = '%s %s line %s%s' % (code, os.path.basename(path)[:-4], q['line'], ', blank %d' % (i + 1) if q['type'] == 'table' else '')
                        print('  KEY   %-32s printed %s, its check gives %.8g' % (where, k, float(x)))
    print('%d keys read, %d are not the rounded value of their check; %d keys have no check' % (n, bad, without))


main()
