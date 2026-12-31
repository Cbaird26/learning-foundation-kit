from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def dep(c): return tuple(num(x) for x in re.match(r'^([\d,]+) million tonnes at ([\d.]+)% \w+, with (\d+)% recovered$', c).groups())
yl = lambda q: q[0] * 1000 * q[1] / 100 * q[2] / 100          # thousand tonnes
@solver('S11-01', 'most metal')
def f(p, ch): return best([yl(dep(c)) for c in ch], True, 0, .1)
@checks('S11-01', 'most metal')
def f(p, ch, k, s):
    A = [dep(c) for c in ch]; a, b, c, v = [num(x.replace('{,}', '')) for x in re.search(r'^\$([\d{},]+) \\times ([\d.]+) \\times ([\d.]+) = ([\d{},]+)\$ thousand tonnes', s).groups()]; near = lambda x, y: abs(x / y - 1) < .051
    if a != 1000 * A[k][0] or abs(100 * b - A[k][1]) > 1e-6 or abs(100 * c - A[k][2]) > 1e-6 or not near(v, yl(A[k])): return 'right one'
    big, rich, rec, low = max(A), max(A, key=lambda q: q[1]), max(A, key=lambda q: q[2]), min(A, key=lambda q: q[2]); used = [A[k]]
    for t, q in ((r'largest deposit yields about ([\d,]+) thousand because its grade is low', big), (r'richest (?:deposit yields )?about ([\d,]+) thousand because it is small', rich), (r'the one with the best recovery, \d+%, about ([\d,]+) thousand', rec)):
        m = re.search(t, s)
        if m:
            used.append(q)
            if q == A[k] or not near(num(m.group(1)), yl(q)): return 'sentence ' + t[:20]
    m = re.search(r'the best recovery, (\d+)%', s)
    if m and (float(m.group(1)) != rec[2] or [q[2] for q in A].count(rec[2]) != 1): return 'best recovery'
    r, h, o = re.search(r'The one with (\d+)% recovery has the most \w+ in the ground, ([\d,]+) thousand tonnes, but gives up only about ([\d,]+) thousand', s).groups(); used.append(low); hd = lambda q: q[0] * 1000 * q[1] / 100
    if low[2] != float(r) or max(A, key=hd) != low or not near(num(h), hd(low)) or not near(num(o), yl(low)): return 'most in the ground'
    if len(set(used)) != 4: return 'four deposits named: %s' % len(set(used))
    if 'because it is small' in s and rich[0] != min(q[0] for q in A): return 'richest is not the smallest'
    if 'because its grade is low' in s and big[1] != min(q[1] for q in A): return 'largest has not the lowest grade'

def bed(c): return tuple(num(x) for x in re.match(r'^The bed with a porosity of ([\d.]+) and a resistivity of ([\d.,]+) ohm-meters$', c).groups())
@solver('S11-10', 'pay')
def f(p, ch):
    least = float(re.search(r'porosity is at least ([\d.]+) and', p).group(1)); lim, Rw = map(float, re.search(r'no more than (\d+)% of its pores\. The water in all of them has a resistivity of ([\d.]+) ohm', p).groups()); Sw = lambda q: 100 * math.sqrt(Rw / q[1] / q[0] ** 2)
    A = [bed(c) for c in ch]; ok = [i for i, q in enumerate(A) if q[0] >= least - 1e-9 and Sw(q) <= lim]; assert len(ok) == 1, [(q, Sw(q)) for q in A]
    return ok[0], ('near a limit' if any(abs(Sw(q) - lim) < 2.5 for q in A if q[0] >= least - 1e-9) else None)
@checks('S11-10', 'pay')
def f(p, ch, k, s):
    Rw = float(re.search(r'has a resistivity of ([\d.]+) ohm', p).group(1)); A = [bed(c) for c in ch]; Sw = lambda q: math.sqrt(Rw / q[1] / q[0] ** 2); R, ph, v = re.search(r'^At ([\d.,]+) ohm-meters and a porosity of ([\d.]+), .*? = ([\d.]+)\$, and both', s).groups()
    if (float(ph), num(R)) != A[k] or abs(float(v) - Sw(A[k])) > .0051: return 'right one'
    t = max(A, key=lambda q: q[1])
    if float(re.search(r'highest resistivity has a porosity of only ([\d.]+):', s).group(1)) != t[0] or t == A[k]: return 'tight'
    m = re.search(r'Water fills (\d+)% of the pores in the bed with ([\d.,]+) ohm-meters and (\d+)% in the one with ([\d.,]+?)\.(?: |$)', s).groups()
    for w, r in ((m[0], m[1]), (m[2], m[3])):
        q = [x for x in A if x[1] == num(r)]
        if len(q) != 1 or abs(float(w) - 100 * Sw(q[0])) > .51: return 'wet beds'
    if ('lowest resistivity of all' in s) != (A[k][1] == min(q[1] for q in A)): return 'lowest resistivity: said %s' % ('lowest resistivity of all' in s)

def pl(p):
    a = re.search(r'brings in ([\d.]+), ([\d.]+) and ([\d.]+) million dollars at the end of', p).groups(); b = re.search(r'speeds up and brings in ([\d.]+), ([\d.]+) and ([\d.]+) million dollars\.', p).groups(); r = float(re.search(r'discounts at (\d+)% a year', p).group(1)) / 100; return [float(x) for x in a], [float(x) for x in b], r
@solver('S11-12', 'two plans')
def f(p, ch):
    q, s, r = pl(p); v = lambda x: sum(c / (1 + r) ** (t + 1) for t, c in enumerate(x)); d = v(s) - v(q); w = 'The %s plan, by about %.1f million dollars' % ('slow' if d > 0 else 'quick', round(abs(d) + 1e-9, 1))
    return ch.index(w), ('near' if abs(d) < .2 else None)
@checks('S11-12', 'two plans')
def f(p, ch, k, s):
    q, l, r = pl(p); m = re.findall(r'\$([\d.]+) \+ ([\d.]+) \+ ([\d.]+) = ([\d.]+)\$', s)
    for row, x in zip(m, (q, l)):
        if any(abs(float(a) - c / (1 + r) ** (t + 1)) > .0051 for t, (a, c) in enumerate(zip(row, x))) or abs(sum(map(float, row[:3])) - float(row[3])) > 1e-6: return 'present values'
    D = float(re.search(r'brings in ([\d.]+) million more in all', s).group(1)); d = float(m[1][3]) - float(m[0][3])
    if abs(D - sum(l) + sum(q)) > 1e-6 or ('slow plan' in ch[k]) != (d > 0) or ('its lead is smaller' in s) != (d > 0) or (d > 0 and d >= D) or 'about %.1f' % abs(d) not in ch[k]: return 'words'
if __name__ == '__main__': cli()
