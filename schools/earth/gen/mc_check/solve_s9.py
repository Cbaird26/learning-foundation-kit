from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def near1(v, r, rel, near):
    o = sorted(range(len(v)), key=lambda i: abs(math.log(v[i] / r))); assert abs(v[o[0]] / r - 1) <= rel, (v, r)
    return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, near) else None)
def heads(p):
    L = float(re.search(r'stand (\d+) m apart', p).group(1)); w = re.findall(r'at the (\w+) well the top of the casing is ([\d.]+) m above sea level and the water lies ([\d.]+) m below it', p); assert len(w) == 2; return L, {n: float(a) - float(b) for n, a, b in w}, {n: (float(a), float(b)) for n, a, b in w}
@solver('S9-02', 'direction')
def f(p, ch):
    L, h, w = heads(p); a, b = sorted(h, key=h.get, reverse=True); i = (h[a] - h[b]) / L; ok, near = [], False
    for k, c in enumerate(ch):
        x, y, g = re.match(r'^From the (\w+) well toward the (\w+) well, with a gradient of ([\d.]+)$', c).groups()
        if x == a and y == b:
            if abs(float(g) / i - 1) < .051: ok.append(k)
            elif close(float(g), i, .1): near = True
    assert len(ok) == 1, (h, i); return ok[0], ('near' if near else None)
@checks('S9-02', 'direction')
def f(p, ch, k, s):
    L, h, w = heads(p); a, b = re.search(r'moves from the (\w+) well toward the (\w+) one', s).groups(); g = re.search(r'\}\{\d+\} = ([\d.]+)\$\.', s).group(1); d = re.search(r'The water lies deeper below the (\w+) well only because the land is higher there', s).group(1); o = [x for x in w if x != d][0]
    if ch[k] != 'From the %s well toward the %s well, with a gradient of %s' % (a, b, g) or h[a] <= h[b]: return 'marked'
    if w[d][1] <= w[o][1] or w[d][0] <= w[o][0]: return 'deeper / higher'
    for n, v in re.findall(r'= ([\d.]+)\$ m in the (\w+) well', s):
        if abs(float(n) - h[v]) > .0051: return 'heads'

def seam(p): t, c, K, Kc = re.search(r'finds (\d+) m of .*? seam of clay ([\d.]+) m thick in it\. The sand has a hydraulic conductivity of ([\d.]+) m/day and the clay ([\d.]+) m/day', p).groups(); return float(t), float(c), float(K), float(Kc)
@solver('S9-03', 'clay seam')
def f(p, ch):
    t, c, K, Kc = seam(p); B = t + c; kh = (K * t + Kc * c) / B; kv = B / (t / K + c / Kc); cut, fac = 100 * (1 - kh / K), K / kv; ok, near = [], False
    for i, x in enumerate(ch):
        a, b = re.match(r'^Along the layers (.+?), straight down through them (.+)$', x).groups()
        if re.match(r'^[\d.]+% lower$', a) and abs(float(a.split('%')[0]) - cut) < .051 and 'times lower' in b:
            v = num(re.search(r'about ([\d.,]+) times', b).group(1))
            if abs(v / fac - 1) < .051: ok.append(i)
            elif close(v, fac, .3): near = True
    assert len(ok) == 1, (cut, fac); return ok[0], ('near' if near else None)
@checks('S9-03', 'clay seam')
def f(p, ch, k, s):
    t, c, K, Kc = seam(p); B = t + c; kh = float(re.search(r'= ([\d.]+)\$ m/day, and across', s).group(1)); m = re.search(r'\} = ([\d.]+)(?:\\times10\^\{(-?\d+)\})?\$ m/day\. A seam', s); kv = float(m.group(1)) * 10 ** int(m.group(2) or 0)
    if abs(kh / ((K * t + Kc * c) / B) - 1) > .006 or abs(kv / (B / (t / K + c / Kc)) - 1) > .006: return 'numbers'
    if abs(num(re.search(r'about ([\d.,]+) times lower$', ch[k]).group(1)) / (K / kv) - 1) > .056: return 'factor'

def obs(p): return tuple(float(x) for x in re.search(r'stand (\d+) m, (\d+) m and (\d+) m from a well .*? is ([\d.]+) m above the head in the first', p).groups())
@solver('S9-07', 'three distances')
def f(p, ch):
    a, b, c, d = obs(p); r = d * math.log(c / b) / math.log(b / a); return near1([float(re.match(r'^([\d.]+) m$', x).group(1)) for x in ch], r, .006, .08)
@checks('S9-07', 'three distances')
def f(p, ch, k, s):
    a, b, c, d = obs(p); r = float(re.search(r'(?:so it is|, or) ([\d.]+) m', s).group(1))
    if '%.2f m' % r != ch[k]: return 'value'
    if 'Equal ratios' in s:
        g1, g2 = map(float, re.search(r'the wells are (\d+) m apart instead of (\d+) m', s).groups())
        if abs(c / b - b / a) > 1e-9 or r != d or g1 != c - b or g2 != b - a: return 'equal'
    else:
        g = float(re.search(r'gap between the wells is ([\d.]+) times as wide', s).group(1))
        if abs(c / b - (b / a) ** 2) > 1e-9 or abs(r - 2 * d) > 1e-9 or abs(g / ((c - b) / (b - a)) - 1) > .051: return 'twice'

def same(p): return tuple(float(x) for x in re.search(r'An observation well (\d+) m away shows a drawdown of [\d.]+ m after (\d+) minutes\. When will an observation well (\d+) m away', p).groups())
@solver('S9-08', 'same drawdown')
def f(p, ch): a, t, b = same(p); return near1([num(re.match(r'^After about ([\d.,]+) minutes?$', c).group(1)) for c in ch], t * (b / a) ** 2, .025, .08)
@checks('S9-08', 'same drawdown')
def f(p, ch, k, s):
    a, t, b = same(p); r = num(re.search(r'\)\^2 = ([\d{},.]+)\$ minutes', s).group(1).replace('{,}', '')); m = re.search(r'to go (twice|[\d.]+ times) as far takes ([\d.]+) times as long', s) or re.search(r'The farther well is (twice|[\d.]+ times) as far from the pumping and waits ([\d.]+) times as long', s); q = 2 if m.group(1) == 'twice' else float(m.group(1).split()[0]); R = max(a, b) / min(a, b)
    if num(re.match(r'^After about ([\d.,]+) minutes?$', ch[k]).group(1)) != r or abs(q - R) > 1e-9 or abs(float(m.group(2)) - R * R) > .0501 or ('to go' in s) != (b > a): return 'numbers'

def fr(p):
    A, B = re.search(r'^(\w+) and (\w+) leak from', p).groups(); n, rho = map(float, re.search(r'a porosity of ([\d.]+) and a bulk density of ([\d.]+) g/cm³', p).groups()); k = {x: float(v) for v, x in re.findall(r'([\d.]+) mL/g for (\w+)', p)}; L, x, L2 = re.search(r'When the center of the (\w+) plume reaches a well (\d+) m from the tank, how far has the center of the (\w+) plume come', p).groups(); assert {L, L2} == set(k) == {A.lower(), B}; return n, rho, k, L, float(x), L2
@solver('S9-11', 'two fronts')
def f(p, ch):
    n, rho, k, a, x, b = fr(p); R = lambda q: 1 + rho * k[q] / n; r = x * R(a) / R(b); assert r < x
    return near1([float(re.match(r'^About ([\d.]+) m$', c).group(1)) for c in ch], r, .051, .07)
@checks('S9-11', 'two fronts')
def f(p, ch, k_, s):
    n, rho, k, a, x, b = fr(p); v = re.search(r'= ([\d.]+)\$ for ' + a + r' and .*? = ([\d.]+)\$ for ' + b + r', so \$.*? = ([\d.]+)\$ m', s).groups()
    if abs(float(v[0]) / (1 + rho * k[a] / n) - 1) > .006 or abs(float(v[1]) / (1 + rho * k[b] / n) - 1) > .006 or 'About %g m' % float(v[2]) != ch[k_] or abs(x * float(v[0]) / float(v[1]) / float(v[2]) - 1) > .056: return 'numbers'
if __name__ == '__main__': cli()
