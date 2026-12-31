from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def rv(c): return tuple(float(x) for x in re.match(r'^(\d+) m wide and ([\d.]+) m deep, falling ([\d.]+) m in each kilometer$', c).groups())
tau = lambda q: 1000 * 9.81 * (q[0] * q[1]) / (q[0] + 2 * q[1]) * q[2] / 1000
@solver('S5-04', 'which river')
def f(p, ch): return best([tau(rv(c)) for c in ch], True, 0, .1)
@checks('S5-04', 'which river')
def f(p, ch, k, s):
    A = [rv(c) for c in ch]; w, R, t = re.search(r'In the river (\d+) m wide \$R = .*? = ([\d.]+)\$ m and \$\\tau = .*? = (\d+)\$ Pa', s).groups(); a, b, c = map(float, re.search(r'steepest river is so shallow that it reaches only (\d+) Pa, the deepest is so flat that it reaches (\d+) Pa, and the widest reaches (\d+) Pa', s).groups())
    if A[k][0] != float(w) or abs(float(R) - A[k][0] * A[k][1] / (A[k][0] + 2 * A[k][1])) > 6e-4 or abs(float(t) - tau(A[k])) > .51: return 'right one'
    q = [max(A, key=lambda x: x[2]), max(A, key=lambda x: x[1]), max(A)]
    if A[k] in q or len(set(q)) != 3 or any(abs(x - tau(y)) > .51 for x, y in zip((a, b, c), q)): return 'others'

@solver('S5-05', 'fastest interval')
def f(p, ch):
    n = r'([\d,]+), ([\d,]+), ([\d,]+) and ([\d,]+)'; h = [num(x) for x in re.search(r'surfaces stand ' + n + r' m above the river bed', p).groups()] + [0]; t = [num(x) for x in re.search(r'the river left them ' + n + r' years ago', p).groups()] + [0]; assert h == sorted(h, reverse=True) and t == sorted(t, reverse=True)
    r = {}
    for i in range(4): r[('Between {:,.0f} and {:,.0f} years ago'.format(t[i], t[i + 1]) if i < 3 else 'In the last {:,.0f} years'.format(t[3]))] = (h[i] - h[i + 1]) / (t[i] - t[i + 1])
    return best([r[c] for c in ch], True, 0, .15)
@checks('S5-05', 'fastest interval')
def f(p, ch, k, s):
    n = r'([\d,]+), ([\d,]+), ([\d,]+) and ([\d,]+)'; h = [num(x) for x in re.search(r'surfaces stand ' + n + r' m above the river bed', p).groups()] + [0]; t = [num(x) for x in re.search(r'the river left them ' + n + r' years ago', p).groups()] + [0]
    v = re.findall(r'\$(\d+)/(\d+) = ([\d.]+)\$', s)
    if len(v) != 4: return 'four'
    for i in range(4):
        if float(v[i][0]) != h[i] - h[i + 1] or float(v[i][1]) * 1000 != t[i] - t[i + 1] or abs(float(v[i][2]) - float(v[i][0]) / float(v[i][1])) > .0051: return 'rates'
    b = max(range(4), key=lambda i: float(v[i][2])); g = float(re.search(r'The greatest drop, (\d+) m, took so long', s).group(1)); d = [h[i] - h[i + 1] for i in range(4)]
    if g != max(d) or d[b] == g: return 'greatest drop'
    if ch[k] != ('Between {:,.0f} and {:,.0f} years ago'.format(t[b], t[b + 1]) if b < 3 else 'In the last {:,.0f} years'.format(t[3])): return 'elsewhere'

def mo(c): a, e, p = re.match(r'^\$([\d.]+)\\times10\^\{(\d+)\}\$ atoms per gram, where ([\d.]+) form each year$', c).groups(); return float(a) * 10 ** int(e), float(p)
@solver('S5-11', 'oldest moraine')
def f(p, ch): return best([a / b for a, b in map(mo, ch)], True, 0, .12)
@checks('S5-11', 'oldest moraine')
def f(p, ch, k, s):
    M = [mo(c) for c in ch]; a = num(re.search(r'\} = ([\d{},]+)\$ years', s).group(1).replace('{,}', '')); b, c, d = map(num, re.search(r'most atoms gives ([\d,]+) years, because they form fast there\. The one where they form most slowly gives ([\d,]+) years, and the other ([\d,]+) years', s).groups())
    x, y = max(M), min(M, key=lambda q: q[1]); z = [q for q in M if q not in (x, y, M[k])]
    if M[k] in (x, y) or len(z) != 1 or abs(a - M[k][0] / M[k][1]) > 51 or any(abs(u - q[0] / q[1]) > 51 for u, q in ((b, x), (c, y), (d, z[0]))): return 'numbers'
if __name__ == '__main__': cli()
