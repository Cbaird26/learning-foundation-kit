from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def smp(c): return tuple(float(x) for x in re.match(r'^([\d.]+) kN/m³ at a water content of (\d+)%$', c).groups())
@solver('S10-02', 'tightest packing')
def f(p, ch): return best([g / (1 + w / 100) for g, w in map(smp, ch)], True, .3)
@checks('S10-02', 'tightest packing')
def f(p, ch, k, s):
    A = [smp(c) for c in ch]; d = lambda q: q[0] / (1 + q[1] / 100); v = re.findall(r'\$([\d.]+)/([\d.]+) = ([\d.]+)\$', s)
    if len(v) != 4: return 'four'
    for a, b, c in v:
        q = [x for x in A if x[0] == float(a) and abs(1 + x[1] / 100 - float(b)) < 1e-9]
        if len(q) < 1 or abs(d(q[0]) - float(c)) > .051: return 'values'
    x = [float(c) for a, b, c in v]
    if x != sorted(x, reverse=True) or abs(x[0] - d(A[k])) > .051 or x[0] == x[1]: return 'order'
    hv, dr = max(A), min(A, key=lambda q: q[1])
    if hv == A[k] or dr == A[k] or [q[1] for q in A].count(dr[1]) > 1: return 'heaviest / driest'
    if 'the driest one is loose.' in s and sorted(A, key=d, reverse=True).index(dr) < 3: return 'says "the driest one is loose", but it is number %d of the four in tightness' % (sorted(A, key=d, reverse=True).index(dr) + 1)

@solver('S10-03', 'change')
def f(p, ch):
    D = float(re.search(r'by ([\d.]+) m|fill ([\d.]+) m high', p).group(1) or re.search(r'fill ([\d.]+) m high', p).group(1)); G = float(re.search(r'weighs ([\d.]+) kN/m³', p).group(1)); W = 9.81
    if 'The lake rises' in p: ds, du = W * D, W * D
    elif 'New drains lower' in p: ds, du = 0, -W * D
    elif 'Irrigation raises' in p: ds, du = 0, W * D
    elif 'is placed in a few days' in p: ds, du = G * D, G * D                 # undrained: the water carries it all
    else: assert 'was placed on soft clay years ago' in p; ds, du = G * D, 0
    m = re.search(r'stress (\d+) m below the ground', p)
    if m: assert float(m.group(1)) > D, 'the point is not below both water tables'
    e = ds - du; x = [0 if c == 'It does not change' else (1 if 'rises' in c else -1) * float(re.search(r'by ([\d.]+) kPa$', c).group(1)) for c in ch]; ok = [i for i in range(4) if abs(x[i] - e) < .0501]; assert len(ok) == 1, (x, e)
    return ok[0], ('near' if any(i != ok[0] and close(x[i], e, .05) for i in range(4)) else None)
@checks('S10-03', 'change')
def f(p, ch, k, s):
    a, b, c = map(float, re.search(r'\$([\d.]+) \\times ([\d.]+) = ([\d.]+)\$ kPa', s).groups())
    if abs(a * b - c) > .0501: return 'product'
    if ch[k] == 'It does not change': return None if ('stays as it was' in s or 'takes the whole load at first' in s) else 'none'
    if '%.1f kPa' % c not in ch[k] or ('rises' in ch[k]) != ('take up that much' in s or 'carry all of the load' in s) or ('falls' in ch[k]) != ('carry that much less' in s): return 'direction'

@solver('S10-04', 'second stage')
def f(p, ch):
    ds, s0, S1 = map(float, re.search(r'added (\d+) kPa to a layer .*? the (\d+) kPa it had at its middle\. .*? has settled (\d+) mm', p).groups()); r = S1 * math.log((s0 + 2 * ds) / (s0 + ds)) / math.log((s0 + ds) / s0); v = [float(re.match(r'^About (\d+) mm$', c).group(1)) for c in ch]
    o = sorted(range(4), key=lambda i: abs(math.log(v[i] / r))); assert abs(v[o[0]] / r - 1) < .051; return o[0], ('near %g %g' % (v[o[1]], r) if close(v[o[1]], r, .08) else None)
@checks('S10-04', 'second stage')
def f(p, ch, k, s):
    m = re.search(r'\$(\d+) \\times \\dfrac\{\\log_\{10\}\((\d+)/(\d+)\)\}\{\\log_\{10\}\((\d+)/(\d+)\)\} = \d+ \\times \\dfrac\{([\d.]+)\}\{([\d.]+)\} = (\d+)\$', s).groups(); S1, a, b, c, d, f2, f1, r = map(float, m); ds, s0, S = map(float, re.search(r'added (\d+) kPa to a layer .*? the (\d+) kPa it had at its middle\. .*? has settled (\d+) mm', p).groups())
    if (a, b, c, d, S1) != (s0 + 2 * ds, s0 + ds, s0 + ds, s0, S) or abs(math.log10(a / b) - f2) > 6e-4 or abs(math.log10(c / d) - f1) > 6e-4 or abs(S1 * f2 / f1 / r - 1) > .056 or ch[k] != 'About %d mm' % r: return 'numbers'

def slope(p):
    b, z, g, c, ph = map(float, re.search(r'slopes at (\d+)°\. A weak surface runs parallel to the ground, ([\d.]+) m below it, measured straight down\. The soil weighs ([\d.]+) kN/m³ throughout\. On the weak surface it has a cohesion of ([\d.]+) kPa and a friction angle of (\d+)°', p).groups()); h, R = map(float, re.search(r'stands ([\d.]+) m above the weak surface\. A local rule asks for a factor of safety of at least ([\d.]+) in', p).groups()); assert 0 < h <= z
    b, ph = math.radians(b), math.radians(ph); W = g * z * math.cos(b); N, T = W * math.cos(b), W * math.sin(b); u = 9.81 * h * math.cos(b) ** 2; return (c + (N - u) * math.tan(ph)) / T, R
@solver('S10-07', 'rule')
def f(p, ch):
    F, R = slope(p); o = [re.match(r'^It (meets|falls short of) the rule, with a factor of safety of ([\d.]+)$', c).groups() for c in ch]; assert all((a == 'meets') == (float(v) >= R) for a, v in o), 'a choice contradicts itself'
    ok = [i for i, (a, v) in enumerate(o) if abs(float(v) - F) < .0051 and (a == 'meets') == (F >= R)]; assert len(ok) == 1, (F, R, o)
    return ok[0], ('near' if any(i != ok[0] and close(float(v), F, .06) for i, (a, v) in enumerate(o)) or abs(F - R) < .04 else None)
@checks('S10-07', 'rule')
def f(p, ch, k, s):
    F, R = slope(p); r = float(re.search(r'\} = ([\d.]+)\$\. Leaving out the water', s).group(1)); a, b = re.search(r'would give ([\d.]+), and taking its weight from the driving stress as well would give ([\d.]+)\.', s).groups()
    if abs(r - F) > .0051 or not ch[k].endswith(' %.2f' % r) or not all(any(c.endswith(' ' + x) for c in ch) for x in (a, b)) or float(a) <= r: return 'numbers'
if __name__ == '__main__': cli()
