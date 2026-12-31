from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def near1(v, r, rel, near):
    o = sorted(range(len(v)), key=lambda i: abs(math.log(v[i] / r))); assert abs(v[o[0]] / r - 1) <= rel, (v, r)
    return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, near) else None)
T_ = lambda c, tail: num(re.match(r'^About ([\d.,]+) times' + tail + '$', c).group(1))
@solver('S7-04', 'ratio')
def f(p, ch):
    a, b = map(float, re.search(r'moment magnitudes of ([\d.]+) and ([\d.]+)\.', p).groups()); E = lambda m: 10 ** (1.5 * m + 4.8); return near1([T_(c, '') for c in ch], E(b) / E(a), .051, .12)
@checks('S7-04', 'ratio')
def f(p, ch, k, s):
    a, b = map(float, re.search(r'moment magnitudes of ([\d.]+) and ([\d.]+)\.', p).groups()); d, r = re.search(r'10\^\{1\.5 \\times ([\d.]+)\} = ([\d{},.]+)\$', s).groups(); d2, t = re.search(r'\$10\^\{([\d.]+)\} = ([\d{},.]+)\$ in all', s).groups(); r, t = num(r.replace('{,}', '')), num(t.replace('{,}', ''))
    if abs(b - a - float(d)) > 1e-6 or d != d2 or r != T_(ch[k], '') or abs(10 ** float(d) / t - 1) > .051: return 'numbers'

def stor(p):
    A = float(re.search(r'a basin of (\d+) km² got', p).group(1)); P, Q, E = map(float, re.search(r'got (\d+) mm of rain\. Streams carried (\d+) mm of water out of it, and (\d+) mm went back', p).groups()); return A, P, Q, E
@solver('S8-01', 'storage')
def f(p, ch):
    A, P, Q, E = stor(p); v = (P - Q - E) / 1000 * A * 1e6 / 1e6; x = [(-1 if c.startswith('It shrank') else 1) * num(re.search(r'by ([\d.,]+) million m³$', c).group(1)) for c in ch]; ok = [i for i in range(4) if x[i] * v > 0 and abs(x[i] / v - 1) < .006]; assert len(ok) == 1, (x, v)
    return ok[0], ('near' if any(i != ok[0] and x[i] * v > 0 and close(x[i], v, .08) for i in range(4)) else None)
@checks('S8-01', 'storage')
def f(p, ch, k, s):
    A, P, Q, E = stor(p); d = float(re.search(r'= (-?\d+)\$ mm over the basin', s).group(1)); v = num(re.search(r'1\{,\}000 = ([\d{},]+)\$ m³', s).group(1).replace('{,}', ''))
    if d != P - Q - E or v != abs(d) * A * 1000 or ('shrank' in ch[k]) != (d < 0) or ('Plants and streams drew' in s) != (d < 0) or ('dry summer' in p) != (d < 0) or abs(num(re.search(r'by ([\d.,]+) million', ch[k]).group(1)) * 1e6 / v - 1) > .006: return 'numbers'

def storms(p):
    cn = float(re.search(r'curve number is (\d+)\.', p).group(1)); a, b = map(float, re.search(r'The first drops ([\d.]+) mm of rain and the second ([\d.]+) mm', p).groups()); s = 25400 / cn - 254; q = lambda P: max(0, P - .2 * s) ** 2 / (P + .8 * s); return s, a, b, q
@solver('S8-05', 'larger storm')
def f(p, ch): s, a, b, q = storms(p); return near1([T_(c, ' as much') for c in ch], q(b) / q(a), .051, .08)
@checks('S8-05', 'larger storm')
def f(p, ch, k, s_):
    s, a, b, q = storms(p); S0, I0, q1, q2, r = map(num, re.search(r'S = ([\d.]+)\$ mm and \$0\.2S = ([\d.]+)\$ mm\. The first storm gives ([\d.]+) mm of runoff and the second ([\d.]+) mm, and \$.*? = ([\d.]+)\$', s_).groups()); f_, x, y = map(float, re.search(r'only ([\d.]+) times as much, but (\d+)% of the first storm runs off and (\d+)% of the second', s_).groups())
    if abs(S0 - s) > .051 or abs(I0 - .2 * s) > .051 or abs(q1 / q(a) - 1) > .006 or abs(q2 / q(b) - 1) > .006 or abs(q2 / q1 / r - 1) > .056 or r != T_(ch[k], ' as much') or abs(f_ - b / a) > .051 or abs(x - 100 * q(a) / a) > .51 or abs(y - 100 * q(b) / b) > .51 or y <= x or f_ >= r: return 'numbers'

@solver('S8-07', 'rising water')
def f(p, ch):
    a, b = map(float, re.search(r'mean depth of ([\d.]+) m to ([\d.]+) m\.', p).groups()); assert b > a; return near1([T_(c, ' as much') for c in ch], (b / a) * (b / a) ** (2 / 3), .051, .08)
@checks('S8-07', 'rising water')
def f(p, ch, k, s):
    a, b, r = map(float, re.search(r'\(([\d.]+)/([\d.]+)\)\^\{5/3\} = ([\d.]+)\$', s).groups()); v, h = map(float, re.search(r'velocity alone is ([\d.]+) times as great, and the depth ([\d.]+) times', s).groups()); q = a / b
    if r != T_(ch[k], ' as much') or abs(q ** (5 / 3) / r - 1) > .051 or abs(v / q ** (2 / 3) - 1) > .051 or abs(h / q - 1) > .051: return 'numbers'

def st(c): n, a, b = re.match(r'^(.+?), built for the (\d+)-year flood and in use for (\d+) years?$', c).groups(); return n, int(a), int(b)
risk = lambda T, n: 100 * (1 - (1 - 1 / T) ** n)
@solver('S8-08', 'most exposed')
def f(p, ch): return best([risk(*st(c)[1:]) for c in ch], True, 5)
@checks('S8-08', 'most exposed')
def f(p, ch, k, s):
    A = {st(c)[0].lower(): st(c)[1:] for c in ch}; v = {b.lower(): float(a) for a, b in re.findall(r'(\d+)% for ([\w ]+?)(?:, \$|;|\. )', s)}
    if set(v) != set(A) or any(abs(v[n] - risk(*A[n])) > .51 for n in A): return 'values %s %s' % (v, A)
    b = max(v, key=v.get); n = A[b]; o = [A[x] for x in A if x != b]; e = re.search(r'\(1 - 1/(\d+)\)\^\{(\d+)\}', s).groups()
    if b != st(ch[k])[0].lower() or tuple(map(int, e)) != n: return 'elsewhere'
    lowT = n[0] == min(x[0] for x in A.values()); lon = n[1] == max(x[1] for x in A.values())
    if 'Here the weakest protection does decide' in s: return None if lowT else 'weakest'
    if 'Weaker protection elsewhere matters less' in s: return None if (lon and any(x[0] < n[0] for x in o) and all(x[1] < n[1] for x in o if x[0] < n[0])) else 'elsewhere: %s %s' % (n, o)
    w = min(x[0] for x in A.values()); L = max(x[1] for x in A.values())
    if lowT or lon or any(x[1] >= n[1] for x in o if x[0] == w) or any(x[0] <= n[0] for x in o if x[1] == L): return 'neither: %s %s' % (n, o)
if __name__ == '__main__': cli()
