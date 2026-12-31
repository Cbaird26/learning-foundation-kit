from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def pc(c): return [float(x) for x in re.findall(r'= (-?[\d.]+)', c.replace('−', '-'))]
@solver('S3-01', 'best sorted')
def f(p, ch):
    q = [pc(c) for c in ch]; assert all(len(a) == 4 and a[0] < a[1] < a[2] < a[3] for a in q), q
    return best([(a[2] - a[1]) / 4 + (a[3] - a[0]) / 6.6 for a in q], False, 0, .04)
@checks('S3-01', 'best sorted')
def f(p, ch, k, s):
    q = [pc(c) for c in ch]; g = lambda a: (a[2] - a[1]) / 4 + (a[3] - a[0]) / 6.6; m, t, v = map(float, re.search(r'\\dfrac\{([\d.]+)\}\{4\} \+ \\dfrac\{([\d.]+)\}\{6\.6\} = ([\d.]+)\$', s).groups())
    if abs(m - q[k][2] + q[k][1]) > .0051 or abs(t - q[k][3] + q[k][0]) > .0051 or abs(v - g(q[k])) > .0051: return 'right one'
    a, b, c = map(float, re.search(r'narrowest middle has long tails and comes to ([\d.]+), and the one with the shortest tails has a wide middle and comes to ([\d.]+)\. The finest sand comes to ([\d.]+)', s).groups())
    w = [min(q, key=lambda x: x[2] - x[1]), min(q, key=lambda x: x[3] - x[0]), max(q, key=lambda x: x[1] + x[2])]
    if any(x is q[k] for x in w) or len({id(x) for x in w}) != 3 or any(abs(x - g(y)) > .0051 for x, y in zip((a, b, c), w)): return 'others'
    if min(a, b, c) <= v: return 'printed values tie'

def sm(c): return tuple(float(x) for x in re.match(r'^([\d.]+) m deep with a slope of ([\d.]+)$', c).groups())
@solver('S3-02', 'which stream')
def f(p, ch):
    D = float(re.search(r'same gravel, (\d+) mm across', p).group(1)) / 1000; tc = float(re.search(r'critical Shields number of ([\d.]+)\.', p).group(1)); th = [1000 * 9.81 * h * s / ((2650 - 1000) * 9.81 * D) for h, s in map(sm, ch)]; ok = [i for i in range(4) if th[i] > tc]; assert len(ok) == 1, th
    return ok[0], ('near the threshold' if any(abs(t / tc - 1) < .07 for t in th) else None)
@checks('S3-02', 'which stream')
def f(p, ch, k, s):
    A = [sm(c) for c in ch]; n = [float(x) for x in re.findall(r'([\d.]+)\\times10\^\{-3\}', s)]; D = float(re.search(r'same gravel, (\d+) mm across', p).group(1)); tc = float(re.search(r'critical Shields number of ([\d.]+)\.', p).group(1)); h, sl = map(float, re.search(r'with a depth of ([\d.]+) m and a slope of ([\d.]+) has', s).groups())
    dp, st = max(A), max(A, key=lambda x: x[1]); re_ = [a for a in A if a not in (dp, st, A[k])]
    if (h, sl) != A[k] or [a[0] for a in A].count(h) != 1 or len(n) != 5 or len(re_) != 1: return 'names'
    if any(abs(a - b) > .0051 * max(1, b / 1) for a, b in zip(n, [tc * 1.65 * D] + [1000 * x[0] * x[1] for x in (A[k], dp, st, re_[0])])): return 'numbers %s' % n
    if not n[1] > n[0] > max(n[2:]): return 'comparison'

def sg_(c): return tuple(float(x) for x in re.match(r'^From ([\d.]+) to ([\d.]+) million years ago: ([\d.]+) m$', c).groups())
@solver('S3-12', 'hidden pause')
def f(p, ch):
    A = sorted(sg_(c) for c in ch); assert all(abs(A[i][1] - A[i + 1][0]) < 1e-9 for i in range(3)), 'the stretches do not join'
    return best([t / (b - a) for a, b, t in map(sg_, ch)], False, 0, .3)
@checks('S3-12', 'hidden pause')
def f(p, ch, k, s):
    A = [sg_(c) for c in ch]; a, b, t, d, v = map(float, re.search(r'from ([\d.]+) to ([\d.]+) million years piled up at \$([\d.]+)/([\d.]+) = ([\d.]+)\$', s).groups()); r = lambda x: x[2] / (x[1] - x[0])
    if (a, b, t) != A[k] or abs(b - a - d) > 1e-6 or abs(v - t / d) > .051: return 'right one'
    x, y, z = map(float, re.search(r'against ([\d.]+) for the thinnest stretch, ([\d.]+) for the longest and ([\d.]+) for the remaining one', s).groups()); th, lo = min(A, key=lambda q: q[2]), max(A, key=lambda q: q[1] - q[0]); re_ = [q for q in A if q not in (th, lo, A[k])]
    if th == A[k] or lo == A[k] or len(re_) != 1 or any(abs(u - r(q)) > .051 for u, q in ((x, th), (y, lo), (z, re_[0]))): return 'others'
if __name__ == '__main__': cli()
