from mclib import *
from solve_a1 import best, T
S.clear(); C.clear()
OM = 7.292e-5

@solver('A3-06', 'which ridges')
def f(p, ch):
    N = float(re.search(r'\$N = ([\d.]+)\$', p).group(1)); ok, m = [], []
    for i, c in enumerate(ch):
        L, U = map(float, re.match(r'^Ridges (\d+) km apart in a wind of (\d+) m/s$', c).groups())
        q = (N / U) / (2 * math.pi / (1000 * L)); m.append(q)
        if q > 1: ok.append(i)
    assert len(ok) == 1, m
    return ok[0], ('near the limit' if any(abs(x - 1) < 0.1 for x in m) else None)
@checks('A3-06', 'which ridges')
def f(p, ch, k, s):
    N = float(re.search(r'\$N = ([\d.]+)\$', p).group(1)); A = [tuple(map(float, re.match(r'^Ridges (\d+) km apart in a wind of (\d+) m/s$', c).groups())) for c in ch]
    lim = {float(b): float(a) for a, b in re.findall(r'([\d.]+) km for (\d+) m/s', s)}
    if len(lim) != 4: return 'four'
    for L, U in A:
        if abs(lim[U] - 2 * math.pi * U / N / 1000) > 0.051: return 'limit'
    L, U = map(float, re.search(r'Only the ridges (\d+) km apart in the wind of (\d+) m/s lie beyond it', s).groups())
    if A[k] != (L, U) or not L > lim[U] or any(a[0] > lim[a[1]] for i, a in enumerate(A) if i != k): return 'only'
    w = max(A)
    if w == A[k]: return 'the widest ridges are the right ones: last sentence'

@solver('A3-07', 'which wave moves west')
def f(p, ch):
    b = float(re.search(r'\\beta = ([\d.]+)\\times10\^\{-11\}', p).group(1)) * 1e-11; la = float(re.search(r'near (\d+)°', p).group(1))
    assert abs(b - 2 * OM * math.cos(math.radians(la)) / 6.371e6) < 0.006e-11
    c_ = []
    for c in ch:
        L, U = re.match(r'^([\d,]+) km long in a west wind of (\d+) m/s$', c).groups(); c_.append(float(U) - b * (num(L) * 1000 / 2 / math.pi) ** 2)
    ok = [i for i in range(4) if c_[i] < 0]; assert len(ok) == 1, c_
    return ok[0], ('near still' if any(abs(x) < 0.9 for x in c_) else None)
@checks('A3-07', 'which wave moves west')
def f(p, ch, k, s):
    b = float(re.search(r'\\beta = ([\d.]+)\\times10\^\{-11\}', p).group(1)) * 1e-11; s = s.replace('−', '-')
    A = [(num(x), float(y)) for x, y in (re.match(r'^([\d,]+) km long in a west wind of (\d+) m/s$', c).groups() for c in ch)]
    v = {num(b_): float(a) for a, b_ in re.findall(r'(-?[\d.]+) m/s for the wave of ([\d,]+) km', s)}
    if len(v) != 4: return 'four'
    for L, U in A:
        if abs(v[L] - U + b * (L * 1000 / 2 / math.pi) ** 2) > 0.06: return 'speed'
    if min(v, key=v.get) != A[k][0] or v[A[k][0]] >= 0: return 'elsewhere'
    w = max(A)
    if w == A[k] or w[1] < 1.5 * A[k][1]: return 'longest wave sentence'

@solver('A3-09', 'which grows fastest')
def f(p, ch):
    q = []
    for c in ch:
        sh, N, la = re.match(r'^([\d.]+) m/s per km, \$N = ([\d.]+)\$ s⁻¹, at (\d+)° [NS]$', c).groups(); q.append(0.31 * 2 * OM * math.sin(math.radians(float(la))) / float(N) * float(sh) / 1000 * 86400)
    return best(q, True, 0, 0.1)
@checks('A3-09', 'which grows fastest')
def f(p, ch, k, s):
    A = [tuple(map(float, re.match(r'^([\d.]+) m/s per km, \$N = ([\d.]+)\$ s⁻¹, at (\d+)° [NS]$', c).groups())) for c in ch]
    v = {float(b): float(a) for a, b in re.findall(r'([\d.]+) per day at (\d+)°', s)}
    if len(v) != 4: return 'four'
    for sh, N, la in A:
        if abs(v[la] - 0.31 * 2 * OM * math.sin(math.radians(la)) / N * sh / 1000 * 86400) > 0.0051: return 'rate'
    if max(v, key=v.get) != A[k][2]: return 'elsewhere'
    st = max(A); hi = max(A, key=lambda a: a[2]); sm = min(A, key=lambda a: a[1])
    if st == A[k] or hi == A[k] or sm == A[k]: return 'sentence'
    if st[2] != min(a[2] for a in A) or st[1] <= A[k][1]: return 'strongest shear: too close to the equator, more stable'

@solver('A4-01', 'how many times')
def f(p, ch):
    q = plain(p); m = re.search(r'at ' + T + r', and .*?, at ' + T + r', as blackbodies', q); w, c = float(m.group(1)) + 273.15, float(m.group(2)) + 273.15; assert w > c
    r = (w / c) ** 4; v = [float(re.match(r'^About ([\d.]+) times$', x).group(1)) for x in ch]
    o = sorted(range(4), key=lambda i: abs(v[i] - r)); assert abs(v[o[0]] - r) < 0.0501
    return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, 0.08) else None)
@checks('A4-01', 'how many times')
def f(p, ch, k, s):
    a, b, q, r = map(float, re.search(r'\\dfrac\{([\d.]+)\}\{([\d.]+)\}\\right\)\^4 = ([\d.]+)\^4 = ([\d.]+)\$', s).groups()); m = re.search(r'factor of only ([\d.]+);', s)
    if abs(a / b - q) > 0.00051 or abs((a / b) ** 4 - r) > 0.051 or 'About %.1f times' % r != ch[k] or abs(float(m.group(1)) - a / b) > 0.051: return 'numbers'

@solver('A4-02', 'longer path')
def f(p, ch):
    a = float(re.search(r'(\d+)% of', p).group(1)); th = float(re.search(r'(\d+)° from the vertical', p).group(1))
    r = 100 * math.exp(math.log(a / 100) / math.cos(math.radians(th))); v = [float(re.match(r'^About (\d+)%$', x).group(1)) for x in ch]
    o = sorted(range(4), key=lambda i: abs(v[i] - r)); assert abs(v[o[0]] - r) < 0.501
    return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, 0.07) else None)
@checks('A4-02', 'longer path')
def f(p, ch, k, s):
    pth, x, e, r, loss, w = re.search(r'= ([\d.]+)\$ times as long, and \$([\d.]+)\^\{([\d.]+)\} = ([\d.]+)\$\. Making the loss of (\d+)% that many times as great would give (\d+)%', s).groups()
    if pth != e: return 'exponent'
    if 'About %d%%' % round(100 * float(r)) != ch[k]: return 'value'
    if abs(float(x) * 100 + float(loss) - 100) > 1e-6 or 'About %s%%' % w not in ch: return 'loss'
    if abs(100 - float(loss) * float(pth) - float(w)) > 0.8: return 'linear loss %g' % (100 - float(loss) * float(pth))

@solver('A4-10', 'stronger echo')
def f(p, ch):
    a, b = map(float, re.search(r'from (\d+) to (\d+) dBZ', p).groups()); R = lambda z: (10 ** (z / 10) / 200) ** (1 / 1.6)
    dn = 'weakens' in p
    assert (a > b) == dn and ('did it rain at first as it does at the end' in p) == dn and ('does it rain at the end as at first' in p) != dn
    r = R(max(a, b)) / R(min(a, b)); v = [num(re.match(r'^About ([\d.,]+) times$', x).group(1)) for x in ch]
    o = sorted(range(4), key=lambda i: abs(v[i] - r)); assert abs(v[o[0]] - r) < 0.0501
    return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, 0.12) else None)
@checks('A4-10', 'stronger echo')
def f(p, ch, k, s):
    e, z, e2, r = re.search(r'\$10\^\{([\d.]+)\} = ([\d.]+)\$, and the rain rate by \$10\^\{([\d.]+)/1\.6\} = ([\d.]+)\$', s).groups()
    a, b = map(float, re.search(r'from (\d+) to (\d+) dBZ', p).groups())
    if e != e2 or abs(abs(a - b) / 10 - float(e)) > 1e-9 or abs(10 ** float(e) / float(z) - 1) > 0.05 or 'About %s times' % r != ch[k]: return 'numbers'
if __name__ == '__main__': cli()
