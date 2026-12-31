from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def w3(c): return tuple(float(x) for x in re.match(r'^pH ([\d.]+) with ([\d.]+) mmol/L of bicarbonate$', c).groups())
def pco2(p, q):
    kh, k1 = re.search(r'K_\\mathrm\{H\} = 10\^\{(-[\d.]+)\}\$ mol', p).group(1), re.search(r'= 10\^\{(-[\d.]+)\}\$, where', p).group(1); H2 = 10 ** -q[0] * q[1] / 1000 / 10 ** float(k1); return H2 / 10 ** float(kh)
@solver('S6-03', 'most carbon dioxide')
def f(p, ch): return best([pco2(p, w3(c)) for c in ch], True, 0, .15)
@checks('S6-03', 'most carbon dioxide')
def f(p, ch, k, s):
    A = [w3(c) for c in ch]; ph, hc, v = re.search(r'has \$p = 10\^\{-([\d.]+)\} \\times ([\d.]+)/10\^\{-7\.82\} = ([\d.]+)\$ atm', s).groups(); a, b, c = map(float, re.search(r'reaches only ([\d.]+) atm, the one with the most bicarbonate has so high a pH that it reaches only ([\d.]+) atm, and the last has ([\d.]+) atm', s).groups())
    if (float(ph), round(float(hc) * 1000, 6)) != A[k] or abs(float(v) / pco2(p, A[k]) - 1) > .051: return 'right one'
    x, y = min(A), max(A, key=lambda q: q[1]); z = [q for q in A if q not in (x, y, A[k])]
    if A[k] in (x, y) or len(z) != 1 or any(abs(u / pco2(p, q) - 1) > .051 for u, q in ((a, x), (b, y), (c, z[0]))): return 'others'

@solver('S6-04', 'dissolve or deposit')
def f(p, ch):
    ca, co, so = map(float, re.search(r'activities are \$(-[\d.]+)\$ for .*?, \$(-[\d.]+)\$ for .*? and \$(-[\d.]+)\$ for', p).groups()); kc = float(re.search(r'K_\\mathrm\{sp\} = (-[\d.]+)\$ for calcite', p).group(1)); kg = float(re.search(r'\$(-[\d.]+)\$ for gypsum', p).group(1)); c, g = ca + co - kc, ca + so - kg
    t = ('Deposit' if c > 0 else 'Dissolve') + ' both calcite and gypsum' if (c > 0) == (g > 0) else 'Dissolve gypsum and deposit calcite' if c > 0 else 'Dissolve calcite and deposit gypsum'
    return ch.index(t), ('near saturation' if min(abs(c), abs(g)) < .2 else None)
@checks('S6-04', 'dissolve or deposit')
def f(p, ch, k, s):
    c, g = map(float, re.search(r'Calcite: \$[^$]* = (-?[\d.]+)\$\. Gypsum: \$[^$]* = (-?[\d.]+)\$\.', s).groups()); m = {(1, 1): ('Both are positive, so both minerals can form', 'Deposit both'), (0, 0): ('Both are negative, so the water can dissolve both', 'Dissolve both'), (1, 0): ('can dissolve gypsum and deposit calcite', 'Dissolve gypsum and'), (0, 1): ('can dissolve calcite and deposit gypsum', 'Dissolve calcite and')}[(int(c > 0), int(g > 0))]
    if m[0] not in s or not ch[k].startswith(m[1]): return 'words'

def sr(c): n, a, b = re.match(r'^([\w ]+): \$.*? = ([\d.]+)\$ and \$.*? = ([\d.]+)\$$', c).groups(); return n, float(a), float(b)
@solver('S6-08', 'off the line')
def f(p, ch):
    T = num(re.search(r'together ([\d,]+) million years ago', p).group(1)) * 1e6; i0 = float(re.search(r'million years ago with \$.*? = ([\d.]+)\$', p).group(1)); m = math.exp(float(re.search(r'is \$([\d.]+)\\times10\^\{-11\}\$', p).group(1)) * 1e-11 * T) - 1
    d = [abs(b - i0 - a * m) for n, a, b in map(sr, ch)]; o = sorted(range(4), key=lambda i: d[i], reverse=True); assert d[o[0]] > .004 and d[o[1]] < 1e-4, d
    return o[0]
@checks('S6-08', 'off the line')
def f(p, ch, k, s):
    n, i0, a, m, l, v = re.search(r'For the (.+?) the line gives \$([\d.]+) \+ ([\d.]+) \\times ([\d.]+) = ([\d.]+)\$, but the mineral has ([\d.]+)\.', s).groups(); q = sr(ch[k])
    if n != q[0].lower() or float(a) != q[1] or float(v) != q[2] or abs(float(i0) + float(a) * float(m) - float(l)) > 5.1e-5: return 'numbers'
    if 'rainwater' in p and float(v) > float(l) and float(v) > .711: return 'rainwater (near 0.709) is said to have raised the ratio from %s to %s' % (l, v)

@solver('S6-09', 'what the ages say')
def f(p, ch):
    a, b = map(float, re.search(r'has \$.*?U\} = ([\d.]+)\$ and \$.*?U\} = ([\d.]+)\$, counting', p).groups()); l8, l5 = [float(x) * 1e-10 for x in re.search(r'are \$([\d.]+)\\times10\^\{-10\}\$ per year for uranium-238 and \$([\d.]+)\\times10\^\{-10\}\$ per year for uranium-235', p).groups()]
    t1, t2 = math.log(1 + a) / l8 / 1e6, math.log(1 + b) / l5 / 1e6; ok = []
    for i, c in enumerate(ch):
        n = [num(x) for x in re.findall(r'\d[\d,]*', c)]
        if abs(t1 / t2 - 1) < .012:            # concordant: closed at the common age; loss or old lead would pull the two apart
            if 'about' in c and 'stayed closed' in c and abs(n[0] - (t1 + t2) / 2) < 11: ok.append(i)
        else:
            assert t2 > t1, 'reverse discordance'
            if 'more than' in c and 'lost lead' in c and abs(n[0] - t2) < 6: ok.append(i)
    assert len(ok) == 1, (t1, t2)
    return ok[0], ('agree or not?' if .008 < abs(t1 / t2 - 1) < .04 else None)
@checks('S6-09', 'what the ages say')
def f(p, ch, k, s):
    a, b = map(num, re.search(r'or ([\d,]+) million years, and .*?, or ([\d,]+) million years\.', s).groups()); dis = 'They disagree' in s
    if dis == (a == b) or ('lost lead' in ch[k]) != dis or ch[k] != ('It is more than {:,.0f} million years old and has lost lead' if dis else 'It is about {:,.0f} million years old and has stayed closed').format(b): return 'words'

def iso(c): return tuple(float(x) for x in re.match(r'^\$.*?O\} = (-?[\d.]+)\$‰ and \$.*?D\} = (-?\d+)\$‰$', c).groups())
@solver('S6-11', 'evaporated water')
def f(p, ch):
    d = [b - (8 * a + 10) for a, b in map(iso, ch)]; i, n = best(d, False, 4); assert d[i] < -6 and all(abs(x) < 2 for j, x in enumerate(d) if j != i), d
    return i, n
@checks('S6-11', 'evaporated water')
def f(p, ch, k, s):
    A = [iso(c) for c in ch]; o, l, d, b = map(float, re.search(r'For \$.*? = (-[\d.]+)\$‰ the line gives \$.*? = (-?[\d.]+)\$‰, but this water has \$(-?\d+)\$‰, about (\d+)‰ below', s).groups())
    if (o, d) != A[k] or abs(8 * o + 10 - l) > .051 or abs(l - d - b) > .51: return 'numbers'
    if A[k] in (max(A), min(A)): return 'last sentence: the evaporated water is the heaviest or the lightest'
    if any(abs(y - 8 * x - 10) > 1.5 for i, (x, y) in enumerate(A) if i != k): return 'within about 1'
if __name__ == '__main__': cli()
