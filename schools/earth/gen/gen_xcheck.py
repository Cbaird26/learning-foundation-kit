#!/usr/bin/env python3
"""Cross-check the fresh-problem generators against the Python chem module. Usage: python3 gen/gen_xcheck.py [N=400]

Every generated number carries a Python expression (meta.py) that works the same problem with the chem module, the
structure helper struct() or plain arithmetic, written separately from the JavaScript that produced the key. This script
dumps N problems from each generator, evaluates each expression and compares it with the key. The two may differ by a
quarter of the tolerance the learner is graded with, no more: the chem module uses exact constants where a prompt
prints rounded ones (R = 8.314, F = 96 485), and an exact solution where a prompt allows a shortcut.

It also checks the data behind the problems, which no draw can reveal as wrong: every reaction must be balanced as
written, every salt must match its ions, every electrode couple its electrons, and every drawn compound must be one the
structure engine can read."""
import json, math, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, 'src'))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import chem
from structinfo import struct

N = int(sys.argv[1]) if len(sys.argv) > 1 else 400
out = os.path.join(HERE, 'tmp', 'xcheck_%d.json' % os.getpid())
os.makedirs(os.path.dirname(out), exist_ok=True)
subprocess.run(['node', os.path.join(HERE, 'gen_dump.js'), str(N), out], check=True, stdout=subprocess.DEVNULL)
dump = json.load(open(out))
os.unlink(out)
items, data = dump['items'], dump['data']
bad = 0


def fail(*a):
    global bad
    bad += 1
    if bad <= 40:
        print('FAIL', *a)


ENV = {'chem': chem, 'math': math, 'struct': struct, 'round': round, 'min': min, 'max': max, 'abs': abs}
seen = {}
for it in items:
    m = it.get('meta') or {}
    py = m.get('py')
    key = (it['id'], str(m.get('kind')))
    s = seen.setdefault(key, {'n': 0, 'checked': 0, 'worst': 0.0})
    s['n'] += 1
    if it['type'] != 'num':
        continue
    if not py:
        fail(it['id'], it['seed'], 'a number without meta.py')
        continue
    try:
        v = float(eval(str(py), dict(ENV)))
    except Exception as e:
        fail(it['id'], it['seed'], 'meta.py raised', repr(e), '|', py)
        continue
    k = float(it['answer'])
    t = str(it.get('tol') or '0').strip()
    allowed = (float(t[:-1]) / 100 * abs(k) if t.endswith('%') else float(t)) * 0.25
    d = abs(v - k)
    if allowed == 0:
        if d > 1e-9:
            fail(it['id'], it['seed'], m.get('kind'), 'count', k, 'but the check gives', v, '|', py)
    else:
        s['worst'] = max(s['worst'], d / allowed)
        if d > allowed + 1e-12 * abs(k):
            fail(it['id'], it['seed'], m.get('kind'), 'key', k, 'but the check gives', v, '(allowed %.3g)' % allowed, '|', py)
    s['checked'] += 1

by_gen = {}
for (gid, kind), s in sorted(seen.items()):
    g = by_gen.setdefault(gid, {'n': 0, 'checked': 0, 'worst': 0.0, 'kinds': 0})
    g['n'] += s['n']; g['checked'] += s['checked']; g['worst'] = max(g['worst'], s['worst']); g['kinds'] += 1
for gid, g in by_gen.items():
    print('%-7s %5d problems, %2d kinds, %5d numbers checked, largest difference %3.0f%% of what is allowed' % (gid, g['n'], g['kinds'], g['checked'], 100 * g['worst']))

# ---------------- the data ----------------
checks = 0


def balanced(group):
    global checks
    for rx in data.get(group, []):
        checks += 1
        try:
            r, p = chem.balance_coefficients(rx['eq'])
        except Exception as e:
            fail(group, rx['eq'], 'could not be balanced:', repr(e))
            continue
        if list(r) != list(rx['r']) or list(p) != list(rx['p']):
            fail(group, rx['eq'], 'is written with', rx['r'], rx['p'], 'but balances as', r, p)


for grp in ('reactions', 'thermo', 'equil', 'entropy'):
    balanced(grp)


def atoms(f, k=1):
    return {e: n * k for e, n in chem.parse_formula(f).items()}


def add(a, b):
    o = dict(a)
    for e, n in b.items():
        o[e] = o.get(e, 0) + n
    return o


for s in data.get('ksp', []):
    checks += 1
    f, name, ksp, m, n, cat, an = s[:7]
    if add(atoms(cat, m), atoms(an, n)) != atoms(f):
        fail('ksp', f, 'is not', m, cat, 'and', n, an)
    if m * chem.formula_charge(cat) + n * chem.formula_charge(an) != 0:
        fail('ksp', f, 'the charges of its ions do not cancel')
    if chem.formula_charge(an) != -1 * (1 if atoms(s[7]).get('Na', 0) + atoms(s[7]).get('K', 0) == 1 else 2):
        fail('ksp', f, 'the soluble salt', s[7], 'does not supply one', an, 'per formula unit')
for c in data.get('couples', []) + data.get('plate', []):
    checks += 1
    if chem.formula_charge(c[0]) != c[2]:
        fail('couple', c[0], 'does not take', c[2], 'electrons to give the metal')
for s in data.get('ions', []):
    checks += 1
    f, name, ion, k = s
    ia, fa = atoms(ion), atoms(f)
    if any(fa.get(e, 0) != n * k for e, n in ia.items()):
        fail('ions', f, 'does not hold', k, ion)
for s in data.get('precip', []):
    checks += 1
    lim, _, per, prod = s[:4]
    cation = [e for e in atoms(lim) if e not in ('N', 'O', 'Cl')][0]
    if abs(atoms(lim)[cation] * per - atoms(prod)[cation] * 1) > 1e-9 and abs(atoms(lim)[cation] - atoms(prod)[cation] * per) > 1e-9:
        fail('precip', lim, 'does not give', per, 'of', prod, 'per formula unit')
for s in data.get('acids', []):
    checks += 1
    if atoms(s[0]).get('H', 0) != s[2]:
        fail('acids', s[0], 'does not have', s[2], 'acidic hydrogens')
for s in data.get('coll', []):
    checks += 1
    ions = {'NaCl': 2, 'KCl': 2, 'CaCl2': 3, 'MgCl2': 3, 'K2SO4': 3}.get(s[0], 1)
    if ions != s[2]:
        fail('coll', s[0], 'has i =', ions, 'not', s[2])
for group in data.get('isobars', []):
    checks += 1
    nominal = {round(chem.monoisotopic_mass(f)) for f in group}
    exact = sorted(chem.monoisotopic_mass(f) for f in group)
    if len(nominal) != 1 or min(b - a for a, b in zip(exact, exact[1:])) < 0.002:
        fail('isobars', group, 'do not share one nominal mass, or two of them are too close to tell apart')
for d in data.get('decays', []):
    checks += 1
    el = d[0].split('-')[0]
    try:
        z = chem.element(el)['Z'] if isinstance(chem.element(el), dict) else chem.element(el).Z
    except Exception:
        z = None
    if z is not None and z != d[1]:
        fail('decays', d[0], 'has Z =', z, 'not', d[1])
    if not d[0].startswith(el + '-' + str(d[2])):
        fail('decays', d[0], 'does not have mass number', d[2])
names = {}
for name, smi in data.get('mols', []):
    checks += 1
    try:
        st = struct(smi)
    except Exception as e:
        fail('mols', name, smi, repr(e))
        continue
    key = (name, st.formula)
    names.setdefault(name, set()).add(st.formula)
for name, fs in names.items():
    if len(fs) > 1:
        fail('mols', name, 'is drawn with more than one formula:', sorted(fs))
print('data: %d reactions, salts, couples and compounds checked' % checks)
print('%d failures' % bad if bad else 'the generators agree with the chem module')
sys.exit(1 if bad else 0)
