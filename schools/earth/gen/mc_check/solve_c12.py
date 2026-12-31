from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def one(vals, r, tol, near):
    o = sorted(range(len(vals)), key=lambda i: abs(vals[i] - r)); assert abs(vals[o[0]] - r) <= tol, (vals, r)
    return o[0], ('near %g %g' % (vals[o[1]], r) if close(vals[o[1]], r, near) else None)

@solver('C1-02', 'balance')
def f(p, ch):
    th, h, has = re.search(r'^A (?:narrow )?(block|mountain range)(?: of crust)? stands ([\d.]+) km .*? root reaches ([\d.]+) km', p).groups(); rc, rm = map(num, re.search(r'Use ([\d,]+) kg/m³ for the crust and ([\d,]+) kg/m³ for the mantle', p).groups())
    # weights down to the level of the root's base: crust h + root against mantle of the root
    net = (float(h) + float(has)) * rc - float(has) * rm              # positive: too heavy, sinks
    need = float(h) * rc / (rm - rc); d = abs(float(has) - need)
    hit = [i for i, c in enumerate(ch) if ('would ' + ('sink' if net > 0 else 'rise')) in c and c.endswith('too ' + ('thin' if net > 0 else 'thick')) and abs(float(re.search(r'is ([\d.]+) km', c).group(1)) - d) < .11]; assert len(hit) == 1
    return hit[0], ('near balance' if d < 1.5 else None)
@checks('C1-02', 'balance')
def f(p, ch, k, s):
    need, has = map(float, re.search(r'= ([\d.]+)\$ km, and this one has ([\d.]+) km', s).groups()); g = re.search(r'It (is|has) ([\d.]+) km', s); d = float(g.group(2))
    if abs(abs(need - has) - d) > .051 or (has < need) != ('short of' in s) or (has < need) != ('would sink.' in s) or (has > need) != ('would rise,' in s) or ('would sink' in ch[k]) != (has < need) or ' %s km too' % g.group(2) not in ch[k] or not ch[k].endswith('thin' if has < need else 'thick'): return 'numbers'

@solver('C1-08', 'order of events')
def f(p, ch):
    low = re.search(r'shows beds of (\w+) that are', p).group(1); up = re.search(r'A flat bed of (\w+) lies across their worn edges', p).group(1); bend = {'steeply tilted': 'tilting', 'tightly folded': 'folding'}[re.search(r'that are (\w+ \w+)\.', p).group(1)]
    body = 'dike' if 'dike' in p else 'granite'; R = {(low, bend), (bend, up), (low, up)}           # (older, younger)
    for q in p.split('. ')[2:]:
        q = q.strip()
        if q.startswith('In what order'): continue
        if q.startswith('A fault'):
            R.add((low, 'fault')); known = False
            sh = re.search(r'shifts (.*)', q).group(1); sh = sh.split(' but ends')[0]
            for x in (up, body):
                if re.search(r'\b' + x + r'\b', sh): R.add((x, 'fault')); known = True
            if 'but ends at the worn surface under the ' + up in q: R.add(('fault', up)); known = True
        elif 'crosses the fault without a break' in q: R.add(('fault', body))
        elif q.startswith('A dike') or q.startswith('A body of granite'):
            R.add((low, body))
            if 'ends at the worn surface under the ' + up in q or 'pebbles of the granite lie in the ' + up in q: R.add((body, up))
            elif 'and the ' + up + ' alike' in q or 'has baked the base of the ' + up in q: R.add((up, body))
            else: raise ValueError('intrusion ' + q)
        else: raise ValueError('sentence ' + q)
    ok = []
    for i, c in enumerate(ch):
        o = c.lower().split(', '); assert sorted(o) == sorted([low, bend, body, up, 'fault']), o
        if all(o.index(a) < o.index(b) for a, b in R): ok.append(i)
    assert len(ok) == 1, (R, ok)
    return ok[0]
@checks('C1-08', 'order of events')
def f(p, ch, k, s):
    o = ch[k].lower().split(', '); low, up = re.search(r'shows beds of (\w+) that', p).group(1), re.search(r'A flat bed of (\w+)', p).group(1); body = 'dike' if 'dike' in p else 'granite'; b = lambda a, c: o.index(a) < o.index(c)
    T = [('The dike ends at the worn surface', body, up), ('Pebbles of the granite in the', body, up), ('The dike cuts the ' + up + ', so it is younger', up, body), ('The granite baked the', up, body), ('so it came last', None, 'fault'), ('so the ' + body + ' came last', None, body),
         ('so the fault is older than both', 'fault', body), ('so the fault is older than both', 'fault', up), ('so it came between the ' + body + ' and the', body, 'fault'), ('so it came between the ' + body + ' and the', 'fault', up), ('The fault stops at the worn surface, so it is older', 'fault', up), ('so it is younger than that bed', up, 'fault')]
    n = 0
    for t, a, c in T:
        if t in s:
            n += 1
            if (a is None and o[-1] != c) or (a and not b(a, c)): return t
    if n < 2: return 'too few statements'
    bend = 'tilting' if 'tilted' in p else 'folding'
    if ('The ' + low + ' had to be there before anything could tilt or cut it') not in s or o[0] != re.search(r'shows beds of (\w+) that', p).group(1) or not b(bend, up) or not b(o[0], body): return 'opening sentences'

@solver('C1-10', 'epicenter')
def f(p, ch):
    l = [float(x) for x in re.search(r'follows the P wave by ([\d.]+) s at station 1, by ([\d.]+) s at station 2 and by ([\d.]+) s at station 3', p).groups()]; vp, vs = map(float, re.search(r'Take ([\d.]+) km/s for P waves and ([\d.]+) km/s for S waves', p).groups())
    d = [x / (1 / vs - 1 / vp) for x in l]; D = [list(map(float, re.search(r', (\d+) km from station 1, (\d+) km from station 2 and (\d+) km from station 3$', c).groups())) for c in ch]
    ok = [i for i, r in enumerate(D) if all(abs(a - b) < .6 for a, b in zip(r, d))]; assert len(ok) == 1
    m = [sum(abs(a - b) > .1 * max(a, b) for a, b in zip(r, d)) for r in D]
    return ok[0], (None if all(x >= 2 for i, x in enumerate(m) if i != ok[0]) else 'another place nearly fits %s' % m)
@checks('C1-10', 'epicenter')
def f(p, ch, k, s):
    v = [float(x) for x in re.findall(r'\\times 8\.4 = (\d+)\$', s)]; n = re.search(r'Only (.+?) fits all three', s).group(1); a = ch[k]
    if a.split(',')[0].lower() != n or [float(x) for x in re.findall(r'(\d+) km from', a)] != v: return 'right one'
    for i, c in enumerate(ch):
        if i != k and sum(x == y for x, y in zip([float(x) for x in re.findall(r'(\d+) km from', c)], v)) != 1: return 'each other place fits one station: false'

def lay(c): return (lambda m: (m[0], float(m[1]), float(m[2])))(re.match(r'^(.+?) with a conductivity of ([\d.]+) m/day, where the water table falls ([\d.]+) m in a kilometer$', c).groups())
@solver('C1-11', 'which layer')
def f(p, ch): return best([lay(c)[1] * lay(c)[2] / 1000 for c in ch], True, 0, .15)
@checks('C1-11', 'which layer')
def f(p, ch, k, s):
    L = {lay(c)[0].lower(): lay(c)[1:] for c in ch}; v = {n: float(x) for n, x in re.findall(r'(gravel|coarse sand|fine sand|sandy clay) \$[^$]*= ([\d.]+)\$', s)}
    if len(v) != 4 or any(abs(v[n] / (L[n][0] * L[n][1] / 1000) - 1) > .051 for n in v) or max(v, key=v.get) != lay(ch[k])[0].lower() or max(L, key=lambda n: L[n][1]) != 'sandy clay': return 'numbers'

@solver('C2-02', 'fossil bed')
def f(p, ch):
    h = float(re.search(r'lie (\d+) m apart', p).group(1)); lo, up = map(float, re.search(r'The lower one is ([\d.]+) million years old and the upper one is ([\d.]+) million years old', p).groups()); x = float(re.search(r'lies (\d+) m above the lower ash', p).group(1)); assert lo > up
    return one([float(re.match(r'^About ([\d.]+) million years$', c).group(1)) for c in ch], lo + (up - lo) * x / h, .0501, .04)
@checks('C2-02', 'fossil bed')
def f(p, ch, k, s):
    a, b, dt = map(float, re.search(r'\$([\d.]+) - ([\d.]+) = ([\d.]+)\$ million years, so', s).groups()); x, h, d2, t = map(float, re.search(r'\\dfrac\{(\d+)\}\{(\d+)\} \\times ([\d.]+) = ([\d.]+)\$', s).groups()); l, t2, r = re.search(r'the age is \$([\d.]+) - ([\d.]+) = ([\d.]+)\$', s).groups()
    if 'About %s million years' % r != ch[k] or abs(a - b - dt) > 1e-6 or d2 != dt or abs(x / h * dt - t) > .0051 or float(t2) != t or float(l) != a or abs(a - t - float(r)) > .0501: return 'numbers'
if __name__ == '__main__': cli()
