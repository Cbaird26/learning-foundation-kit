#!/usr/bin/env python3
"""Cross-check the fresh-problem generators against the Python earth module. Usage: python3 gen/gen_xcheck.py [N=400] [part files...]

Every generated number carries a Python expression (meta.py) that works the same problem with the earth module or plain
arithmetic, written separately from the JavaScript that produced the key. This script dumps N problems from each generator,
evaluates each expression and compares it with the key. The two may differ by a quarter of the tolerance the learner is
graded with, no more. The general chemistry generators (H8, C8, C9) were cross-checked against the chem module in the
Chemistry school; here only their plain arithmetic is evaluated again."""
import json, math, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, 'src'))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import earth

N = next((int(a) for a in sys.argv[1:] if a.isdigit()), 400)
PARTS = [a for a in sys.argv[1:] if a.endswith('.js')]
out = os.path.join(HERE, 'tmp', 'xcheck_%d.json' % os.getpid())
os.makedirs(os.path.dirname(out), exist_ok=True)
subprocess.run(['node', os.path.join(HERE, 'gen_dump.js'), str(N), out] + PARTS, check=True, stdout=subprocess.DEVNULL)
items = json.load(open(out))['items']
os.unlink(out)
bad = 0


def fail(*a):
    global bad
    bad += 1
    if bad <= 40:
        print('FAIL', *a)


ENV = {'earth': earth, 'math': math, 'round': round, 'min': min, 'max': max, 'abs': abs, 'sum': sum}
seen = {}
for it in items:
    m = it.get('meta') or {}
    py = m.get('py')
    key = (it['id'], str(m.get('kind')))
    s = seen.setdefault(key, {'n': 0, 'checked': 0, 'worst': 0.0})
    s['n'] += 1
    if it['type'] == 'mc':
        continue
    if py and ('chem.' in str(py) or 'struct(' in str(py)):
        continue                                  # checked in the Chemistry school
    if not py:
        fail(it['id'], it['seed'], 'a number without meta.py')
        continue
    try:
        v = eval(str(py), dict(ENV))
        v = [float(x) for x in v] if it['type'] == 'table' else [float(v)]
    except Exception as e:
        fail(it['id'], it['seed'], 'meta.py raised', repr(e), '|', py)
        continue
    # a number: its key and tolerance; a worksheet: every blank with its own tolerance
    if it['type'] == 'table':
        keys, allow = [float(x) for x in it['answer']], [float(x) * 0.25 for x in it['tols']]
        # a cell's key is stored already rounded to the decimals asked for, so the exact value may differ by half a unit more
        allow = [a + 10 ** -(len(str(k).split('.')[1]) if '.' in str(k) and not str(k).endswith('.0') else 0) * 0.5 for a, k in zip(allow, it['answer'])]
    else:
        k0 = float(it['answer'])
        t0 = str(it.get('tol') or '0').strip()
        keys, allow = [k0], [(float(t0[:-1]) / 100 * abs(k0) if t0.endswith('%') else float(t0)) * 0.25]
    if len(v) != len(keys):
        fail(it['id'], it['seed'], m.get('kind'), 'has', len(keys), 'blanks but the check gives', len(v), 'values')
        continue
    for k, a, x in zip(keys, allow, v):
        d = abs(x - k)
        if a == 0:
            if d > 1e-9:
                fail(it['id'], it['seed'], m.get('kind'), 'count', k, 'but the check gives', x, '|', py)
        else:
            s['worst'] = max(s['worst'], d / a)
            if d > a + 1e-12 * abs(k):
                fail(it['id'], it['seed'], m.get('kind'), 'key', k, 'but the check gives', x, '(allowed %.3g)' % a, '|', py)
    s['checked'] += 1

by_gen = {}
for (gid, kind), s in sorted(seen.items()):
    g = by_gen.setdefault(gid, {'n': 0, 'checked': 0, 'worst': 0.0, 'kinds': 0})
    g['n'] += s['n']; g['checked'] += s['checked']; g['worst'] = max(g['worst'], s['worst']); g['kinds'] += 1
for gid, g in by_gen.items():
    print('%-7s %5d problems, %2d kinds, %5d numbers checked, largest difference %3.0f%% of what is allowed' % (gid, g['n'], g['kinds'], g['checked'], 100 * g['worst']))

print('%d failures' % bad if bad else 'the generators agree with the earth module')
sys.exit(1 if bad else 0)
