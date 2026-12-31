from mclib import *
from solve_a1 import best
S.clear(); C.clear()
@solver('H15-03', 'percent decayed')
def f(p, ch):
    g = float(re.search(r'has lost ([\d.]+)% of the', p).group(1)); T, u = re.search(r'The half-life of [\w-]+ is ([\d,.]+ ?(?:million|billion)?) ?(\w+)', p).groups(); mul = {'million': 1e6, 'billion': 1e9}
    def yr(t): m = re.match(r'^([\d,.]+) (million |billion )?(years|days|hours|minutes)$', t); return num(m.group(1)) * mul.get((m.group(2) or '').strip(), 1), m.group(3)
    T0, un = yr(re.search(r'The half-life of [\w-]+ is (.+?)\. ', p + ' ').group(1)); t = T0 * math.log(1 / (1 - g / 100)) / math.log(2); V = [yr(c) for c in ch]; assert all(x[1] == un for x in V)
    o = sorted(range(4), key=lambda i: abs(V[i][0] - t)); assert abs(V[o[0]][0] - t) < 1e-6 * t, (V, t)
    return o[0], ('near' if close(V[o[1]][0], t, .08) else None)
@checks('H15-03', 'percent decayed')
def f(p, ch, k, s):
    g, l = map(float, re.search(r'100\\% - ([\d.]+)\\% = ([\d.]+)\\%', s).groups()); w = {'two': 2, 'three': 3, 'four': 4}[re.search(r'That takes (\w+) halvings', s).group(1)]; n, T, t = re.search(r'\$(\d) \\times ([\d{},.]+) = ([\d{},.]+)\$', s).groups(); u = re.search(r'\$ ([a-z ]+)\. The loss', s).group(1)
    if g + l != 100 or 100 / 2 ** w != l or int(n) != w or abs(num(T.replace('{,}', '')) * w - num(t.replace('{,}', ''))) > 1e-6 or ch[k] != t.replace('{,}', ',') + ' ' + u: return 'numbers'
    h, r = re.search(r'takes (\w+) half-lives and not ([\d.]+)\.$', s).groups()
    if h != re.search(r'That takes (\w+) halvings', s).group(1) or abs(float(r) - g / 50) > 1e-9: return 'last sentence'

def rate(c):
    L = re.search(r'([\d,.]+) (cm|m|mm) ', c); d = num(L.group(1)) * {'m': 1000, 'cm': 10, 'mm': 1}[L.group(2)]; t = re.search(r'in ([\d,.]+) (million )?years$', c); return d / (num(t.group(1)) * (1e6 if t.group(2) else 1))
@solver('H15-07', 'fastest')
def f(p, ch): return best([rate(c) for c in ch], True, 0, .2)
@checks('H15-07', 'fastest')
def f(p, ch, k, s):
    v = {n: float(x) for n, x in re.findall(r'the ([\w ]+?) \$([\d.]+)\$', s)}
    key = {'gorge': 'gorge', 'field': 'field', 'cliff': 'cliff', 'valley floor': 'valley floor', 'stream bed': 'stream bed'}
    if len(v) != 4: return 'four %s' % v
    for n, x in v.items():
        c = [c for c in ch if n in c.lower()]
        if len(c) != 1: return 'name %s fits %d choices' % (n, len(c))
        if abs(x / rate(c[0]) - 1) > .051: return 'rate ' + n
    top = max(v, key=v.get)
    if top not in ch[k].lower() or top == 'gorge': return 'elsewhere / gorge is the fastest'

@solver('H15-10', 'who emits more')
def f(p, ch):
    m = re.search(r'^(.+?) reports that it gives off ([\d.]+) million tonnes of carbon a year\. (.+?) reports ([\d.]+) million tonnes of carbon dioxide a year', p); A, c, B, g = m.group(1), float(m.group(2)), m.group(3), float(m.group(4)); a = c * 44 / 12; th = lambda n: re.sub(r'^(An?|The) ', 'The ', n)
    who = th(A) if a > g else th(B); hit = [i for i, x in enumerate(ch) if x.startswith(who + ', by about ') and abs(float(re.search(r'about ([\d.]+) million', x).group(1)) - abs(a - g)) < .0501]; assert len(hit) == 1
    x = [float(re.search(r'about ([\d.]+) million', y).group(1)) for y in ch]
    return hit[0], ('near' if any(i != hit[0] and close(x[i], x[hit[0]], .1) for i in range(4)) else None)
@checks('H15-10', 'who emits more')
def f(p, ch, k, s):
    c, a = map(float, re.search(r'\$([\d.]+) \\times 44/12 = ([\d.]+)\$', s).groups()); x, y, d = map(float, re.search(r'the difference is \$([\d.]+) - ([\d.]+) = ([\d.]+)\$', s).groups())
    if abs(c * 44 / 12 - a) > .051 or abs(x - y - d) > 1e-6 or 'by about %.1f million' % d not in ch[k] or a not in (x, y): return 'numbers'

def hkl(t):
    t = t.replace('$', '')[1:-1]; o = []
    while t:
        m = re.match(r'\\bar\{(\d)\}|(\d)', t); o.append(-int(m.group(1)) if m.group(1) else int(m.group(2))); t = t[len(m.group(0)):]
    return o
def nang(f_, g): return math.degrees(math.acos(sum(a * b for a, b in zip(f_, g)) / math.sqrt(sum(a * a for a in f_) * sum(a * a for a in g))))
@solver('S1-02', 'which face')
def f(p, ch):
    r = float(re.search(r'inside angle of ([\d.]+)°, good to 0\.3°', p).group(1)); assert '$(001)$' in p
    e = [abs(180 - nang(hkl(c), [0, 0, 1]) - r) for c in ch]; ok = [i for i in range(4) if e[i] <= .3]; assert len(ok) == 1, e
    return ok[0], ('near' if sorted(e)[1] < .8 else None)
@checks('S1-02', 'which face')
def f(p, ch, k, s):
    t = [0, 0, 1]; F = re.findall(r'\$(\((?:\\bar\{\d\}|\d){3}\))\$', s); a, b, c = map(float, re.search(r'180\^\\circ - ([\d.]+)\^\\circ = ([\d.]+)\^\\circ\$\. For .*?, which is ([\d.]+)°', s).groups())
    if F[0] != ch[k].replace('$', '') or abs(180 - a - b) > 1e-6 or abs(nang(hkl(F[0]), t) - c) > .051 or abs(b - c) > .101: return 'right one'
    l = float(re.search(r'does stand ([\d.]+)° from', s).group(1)); u, v = map(float, re.search(r'stand ([\d.]+)° and ([\d.]+)° from it', s).groups()); o = F[1:4]
    if sorted('$%s$' % x for x in o) != sorted(x for i, x in enumerate(ch) if i != k): return 'names'
    if any(abs(nang(hkl(x), t) - y) > .051 for x, y in zip(o, (l, u, v))) or hkl(o[0])[2] >= 0 or min(abs(u - c), abs(v - c)) < .6: return 'others'

@solver('S1-04', 'which planes')
def f(p, ch):
    a = float(re.search(r'edge of its cell is ([\d.]+) Å', p).group(1)); two = float(re.search(r'2\\theta = ([\d.]+)\^', p).group(1)); lam = float(re.search(r'the copper line, ([\d.]+) Å', p).group(1))
    # the chart angle that each choice would give
    e = []
    for c in ch:
        x = lam * math.sqrt(sum(i * i for i in hkl(c))) / 2 / a; e.append(abs(2 * math.degrees(math.asin(x)) - two) if x < 1 else 999)
    o = sorted(range(4), key=lambda i: e[i]); assert e[o[0]] < .06, e
    return o[0], ('near' if e[o[1]] < 1 else None)
@checks('S1-04', 'which planes')
def f(p, ch, k, s):
    N = float(re.search(r'\)\^2 = ([\d.]+)\$, which is', s).group(1)); q = [int(x) for x in re.findall(r'(\d)\^2', re.search(r'which is \$([^$]+)\$', s).group(1))]
    if q != hkl(ch[k]) or abs(sum(x * x for x in q) - N) > .16: return 'sum'
    sl = [float(x) for x in re.findall(r'near ([\d.]+) (?:with the whole|when|without)', s)]; oth = [sum(i * i for i in hkl(c)) for i_, c in enumerate(ch) if i_ != k]
    if len(sl) != 3: return 'three slips'
    for x in sl:
        if min(abs(x - n) for n in oth) > 1.6: return 'the slip near %g has no choice (%s)' % (x, oth)

@solver('S1-08', 'which formula')
def f(p, ch):
    q = p.replace('\\mathrm', '').replace('$', '').replace('{', '').replace('}', ''); pr = re.search(r'contains (.+?) by mass\. The molar masses are (.+?) g/mol', q); ox = re.findall(r'([\d.]+)% ([\w₂₃]+)', pr.group(1)); mm = re.findall(r'\d+\.\d+', pr.group(2)); assert len(ox) == len(mm)
    n = {o: float(w) / float(m) for (w, o), m in zip(ox, mm)}; x = n['MgO'] / (n['MgO'] + n['FeO']); v = []
    for c in ch:
        a, b = map(float, re.search(r'Mg\}_\{([\d.]+)\}\\mathrm\{Fe\}_\{([\d.]+)\}', c).groups()); v.append(a / (a + b))
    o = sorted(range(4), key=lambda i: abs(v[i] - x)); assert abs(v[o[0]] - x) < .006, (v, x)
    # charge balance of the right formula on its oxygens
    t = re.sub(r'[${}\\]|mathrm', '', ch[o[0]]); ch_ = {'Si': 4, 'Al': 3}; rest = t.split(')')[1]; a, b = map(float, re.search(r'Mg_([\d.]+)Fe_([\d.]+)', t).groups()); pos = 2 * (a + b); ON = 0
    for e, k in re.findall(r'([A-Z][a-z]?)_?(\d*)', rest):
        if e == 'O': ON = int(k)
        else: pos += ch_[e] * int(k or 1)
    assert abs(pos - 2 * ON) < 1e-6 and ON == int(re.search(r'on (\d+) oxygens', p).group(1)), t
    return o[0], ('near' if abs(v[o[1]] - x) < .05 * x else None)
@checks('S1-08', 'which formula')
def f(p, ch, k, s):
    r = float(re.search(r'so magnesium fills \$[^$]* = ([\d.]+)\$', s).group(1)); a, b = map(float, re.search(r'as atoms would give ([\d.]+), and multiplying .*? divide ([\d.]+)\.', s).groups()); c = float(re.search(r'The formula with ([\d.]+) has the two metals exchanged', s).group(1)); m = [float(re.search(r'Mg\}_\{([\d.]+)\}', x).group(1)) for x in ch]
    if m[k] != r or sorted(m) != sorted([r, a, b, c]): return 'numbers'
if __name__ == '__main__': cli()
