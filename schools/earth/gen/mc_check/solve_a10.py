from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def sci(t):
    m = re.match(r'^(-?[\d.]+)(?:\\times10\^\{(-?\d+)\})?$', t); return float(m.group(1)) * 10 ** int(m.group(2) or 0)
def el(c):
    n, a, b = re.match(r'^(\w+): \$([^$]+)\$ mol in the sea, \$([^$]+)\$ mol a year in and out$', c).groups(); return n, sci(a), sci(b)
@solver('A10-01', 'spread unevenly')
def f(p, ch):
    t = [el(c)[1] / el(c)[2] for c in ch]; i, n = best(t, False, 0, .5); assert t[i] < 1000 and all(x > 3000 for j, x in enumerate(t) if j != i), t
    return i, n
@checks('A10-01', 'spread unevenly')
def f(p, ch, k, s):
    E = {el(c)[0].lower(): el(c)[1:] for c in ch}; n0, yr = re.search(r'^(\w+) stays only .*? = ([\d{},]+)\$ years', s).groups()
    if el(ch[k])[0] != n0 or abs(num(yr.replace('{,}', '')) - E[n0.lower()][0] / E[n0.lower()][1]) > .51: return 'right one'
    a, ta, b, tb, c, tc = re.search(r'spread it\. (\w+), with the smallest stock, stays ([\d,]+) years, (\w+), with the largest flow, ([\d,]+) years, and (\w+) ([\d,]+) years', s).groups()
    if min(E, key=lambda x: E[x][0]) != a.lower() or max(E, key=lambda x: E[x][1]) != b.lower(): return 'smallest stock / largest flow'
    if len({n0.lower(), a.lower(), b, c}) != 4: return 'names'
    for x, t in ((a.lower(), ta), (b, tb), (c, tc)):
        if abs(num(t) / (E[x][0] / E[x][1]) - 1) > .051: return 'years ' + x

def pt(c): return tuple(map(float, re.match(r'^Wind of (\d+) m/s, (\d+) µatm in the water$', c).groups()))
@solver('A10-02', 'strongest uptake')
def f(p, ch):
    air = float(re.search(r'air above them is (\d+) µatm', p).group(1)); return best([u * u * (air - q) for u, q in map(pt, ch)], True, 0, .15)
@checks('A10-02', 'strongest uptake')
def f(p, ch, k, s):
    P = [pt(c) for c in ch]; g = {q: u * u * (420 - q) for u, q in P}; u, d, v, q = re.search(r'\$(\d+)\^2 \\times (\d+) = ([\d{},]+)\$ for the patch with (\d+) µatm', s).groups()
    if (float(u), float(q)) != P[k] or float(d) != 420 - float(q) or num(v.replace('{,}', '')) != g[float(q)]: return 'right one'
    a, b, qa, qb = re.search(r'and ([\d,]+) and ([\d,]+) for those with (\d+) and (\d+) µatm', s).groups()
    if num(a) != g[float(qa)] or num(b) != g[float(qb)]: return 'others'
    w = float(re.search(r'Where the water stands at (\d+) µatm', s).group(1))
    if w <= 420 or len({float(q), float(qa), float(qb), w}) != 4: return 'outgassing patch'
    st = max(P)[0] == P[k][0] and [x[0] for x in P].count(P[k][0]) == 1; lo = min(P, key=lambda x: x[1]) == P[k]
    if ('the strongest wind wins' in s) != (st and not lo) or ('farthest below balance wins' in s) != (lo and not st) or ('has neither' in s) != (not st and not lo): return 'sentence %s %s' % (st, lo)

@solver('A10-03', 'what a process does')
def f(p, ch):
    x = float(re.search(r'(\d+) µmol/kg', p).group(1))
    if 'calcium carbonate' in p: sg = 1 if 'dissolve in seawater' in p else -1; dC, dA = sg * x, 2 * sg * x
    elif 'takes up' in p or 'Bacteria turn' in p: dC, dA = x, 0
    else: assert 'Plankton take' in p; dC, dA = -x, 0
    # C = b + c, A = b + 2c
    c = dA - dC; b = dC - c; say = lambda n, d: n + (' rises by %d µmol/kg' % d if d > 0 else ' falls by %d µmol/kg' % -d if d < 0 else ' stays the same')
    return ch.index(say('Bicarbonate', b) + ', ' + say('carbonate', c))
@checks('A10-03', 'what a process does')
def f(p, ch, k, s):
    c = float(re.search(r'carbonate changes by \$[^$]* = (-?\d+)\$ and', s).group(1)); b = float(re.search(r'bicarbonate by \$[^$]* = (-?\d+)\$ µmol', s).group(1)); say = lambda n, d: n + (' rises by %d µmol/kg' % d if d > 0 else ' falls by %d µmol/kg' % -d if d < 0 else ' stays the same')
    if say('Bicarbonate', b) + ', ' + say('carbonate', c) != ch[k]: return 'marked'
    if ('uses up carbonate' in s) != (b > 0 and c < 0) or ('makes up for the gas' in s) != (b < 0 and c > 0) or ('The mineral is made' in s) != (b == 0): return 'sentence'

def gt(c):
    m = re.search(r'rises by ([\d.]+) ppm$', c)
    if m: return 'air', float(m.group(1)) * 2.12
    m = re.search(r'give off ([\d.]+) Gt of \$\\mathrm\{CO_2\}\$$', c)
    if m: return 'power', float(m.group(1)) / 3.664
    m = re.search(r'take up ([\d.]+) Gt of carbon$', c)
    if m: return 'forest', float(m.group(1))
    return 'sea', float(re.search(r'takes up \$([\d.]+)\\times10\^\{14\}\$ mol of', c).group(1)) * 1e14 * 12.01 / 1e15
@solver('A10-11', 'most carbon')
def f(p, ch): return best([gt(c)[1] for c in ch], True, 0, .08)
@checks('A10-11', 'most carbon')
def f(p, ch, k, s):
    v = dict(gt(c) for c in ch); a, b, c, d = map(float, re.search(r'gain of the air is \$.*? = ([\d.]+)\$, the power stations give off \$.*? = ([\d.]+)\$, the forests take up ([\d.]+) and the sea \$.*? = ([\d.]+)\$', s).groups())
    if any(abs(x - y) > .0051 for x, y in ((a, v['air']), (b, v['power']), (c, v['forest']), (d, v['sea']))): return 'values'
    if {'air': 'the gain of the air', 'power': 'what the power stations give off', 'forest': 'the uptake by the forests', 'sea': 'the uptake by the sea'}[gt(ch[k])[0]] != re.search(r'The largest is (.*?)\. Reports', s).group(1): return 'name'
if __name__ == '__main__': cli()
