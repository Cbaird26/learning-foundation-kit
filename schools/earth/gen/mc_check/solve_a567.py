from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def grid(p):
    return [[c.strip() for c in ln.strip().strip('|').split('|')] for ln in p.split('\n') if ln.startswith('|')]

@solver('A5-07', 'busiest layer')
def f(p, ch):
    g = grid(p); L = g[0][1:]; q = [float(x) for x in g[1][1:]]; v = [float(x) for x in g[2][1:]]; assert 'humidity' in g[1][0] and 'Wind' in g[2][0]
    t = {}
    for l, a, b in zip(L, q, v):
        x, y = map(float, l.split(' to ')); t[l] = a * b * (x - y)
    return best([t[re.match(r'^The layer from (\d+ to \d+) hPa$', c).group(1)] for c in ch], True, 0, 0.1)
@checks('A5-07', 'busiest layer')
def f(p, ch, k, s):
    g = grid(p); L = g[0][1:]; q = [float(x) for x in g[1][1:]]; v = [float(x) for x in g[2][1:]]; d = [float(l.split(' to ')[0]) - float(l.split(' to ')[1]) for l in L]
    m = re.findall(r'\$([\d.]+) \\times (\d+) \\times (\d+) = ([\d{},]+)\$', s)
    if len(m) != 4: return 'four'
    pr = [num(x[3].replace('{,}', '')) for x in m]
    for i in range(4):
        if (float(m[i][0]), float(m[i][1]), float(m[i][2])) != (q[i], v[i], d[i]) or abs(pr[i] - q[i] * v[i] * d[i]) > 0.51: return 'product'
    j = L.index(re.match(r'^The layer from (\d+ to \d+) hPa$', ch[k]).group(1))
    if pr[j] != max(pr): return 'elsewhere'
    if 'The lowest layer is the slowest, but' in s:
        if j != 0 or v[0] != min(v) or v.count(v[0]) > 1 or q[0] * d[0] != max(a * b for a, b in zip(q, d)): return 'lowest sentence'
    elif 'enough of both' in s:
        if j != 1 or q[0] != max(q) or v[3] != max(v) or v.count(v[3]) > 1: return 'middle sentence'
    else:
        if j != 2 or not (q[2] < q[1] < q[0]): return 'drier than the two below'
        th = 'its thickness' in s
        if th and not d[2] > max(d[0], d[1]): return 'thickness does not help against one of them'
        if not th and not (q[2] * v[2] > q[1] * v[1] and q[2] * v[2] > q[0] * v[0]): return 'speed alone does not make up for the dryness: q V = %.0f here, %.0f in the lowest layer, %.0f in the second' % (q[2] * v[2], q[0] * v[0], q[1] * v[1])

@solver('A5-11', 'what the table shows')
def f(p, ch):
    g = grid(p); days = float(re.search(r'each of (\d+) days', p).group(1)); H = g[0][1:]; t = {}
    for row in g[1:]:
        for h, x in zip(H, row[1:]):
            a, b = (row[0], h) if row[0] in ('Event', 'No event') else (h, row[0]); t[(a, b)] = float(x)
    a, b, c, d = t[('Event', 'Forecast')], t[('No event', 'Forecast')], t[('Event', 'Not forecast')], t[('No event', 'Not forecast')]
    assert a + b + c + d == days
    w = 'The event was forecast %s often than it happened, and %s than half of the alarms were false.' % ('more' if a + b > a + c else 'less', 'more' if b > a else 'fewer')
    return ch.index(w), ('near' if abs((a + b) / (a + c) - 1) < 0.1 or abs(b / (a + b) - .5) < 0.05 else None)
@checks('A5-11', 'what the table shows')
def f(p, ch, k, s):
    a, b, ab, a2, c, ac, bias = re.search(r'\$(\d+) \+ (\d+) = (\d+)\$ days and happened on \$(\d+) \+ (\d+) = (\d+)\$, a bias of ([\d.]+)\.', s).groups()
    al, b2, far = re.search(r'Of the (\d+) alarms (\d+) were false, a ratio of ([\d.]+)\.', s).groups(); b3, bd, fr = re.search(r'Dividing those (\d+) by the (\d+) days without an event gives ([\d.]+),', s).groups()
    I = int
    if I(a) + I(b) != I(ab) or I(a2) + I(c) != I(ac) or a != a2 or al != ab or b2 != b or b3 != b: return 'sums'
    g = grid(p); cells = [x for r in g[1:] for x in r[1:]]; days = I(re.search(r'each of (\d+) days', p).group(1))
    if I(bd) != days - I(ac): return 'days without'
    if abs(float(bias) - I(ab) / I(ac)) > 0.0051 or abs(float(far) - I(b) / I(ab)) > 0.0051 or abs(float(fr) - I(b) / I(bd)) > 0.0051: return 'ratios'
    if ('more often' in ch[k]) != (float(bias) > 1) or ('more than half' in ch[k]) != (float(far) > .5): return 'marked'

@solver('A6-03', 'helicity of one layer')
def f(p, ch):
    u1, v1, u2, v2, cx, cy = map(float, re.search(r'u = (-?\d+)\$ and \$v = (-?\d+)\$ m/s\. One kilometer up \$u = (-?\d+)\$ and \$v = (-?\d+)\$ m/s\..*?c_x = (-?\d+)\$ m/s toward the east and \$c_y = (-?\d+)\$ m/s toward the north', p).groups())
    # integral of (V - c) . (k x dV/dz) with the sign that is positive for clockwise turning: twice the area swept, clockwise positive
    ax, ay, bx, by = u1 - cx, v1 - cy, u2 - cx, v2 - cy
    ang = math.atan2(ay, ax) - math.atan2(by, bx); ang = (ang + math.pi) % (2 * math.pi) - math.pi        # clockwise turning positive
    h = math.hypot(ax, ay) * math.hypot(bx, by) * math.sin(ang)
    x = [float(re.match(r'^(-?\d+) m²/s²$', c.replace('−', '-')).group(1)) for c in ch]; o = sorted(range(4), key=lambda i: abs(x[i] - h)); assert abs(x[o[0]] - h) < 1e-6
    return o[0], ('near' if close(x[o[1]], h, 0.08) else None)
@checks('A6-03', 'helicity of one layer')
def f(p, ch, k, s):
    h = re.search(r' = (-?\d+)\$ m²/s²\. The winds over the ground would give (\S+) m²/s²', s)
    if h.group(1) + ' m²/s²' != ch[k] or h.group(2) + ' m²/s²' not in ch: return 'value'

@solver('A6-11', 'deeper storm')
def f(p, ch):
    a, b = map(float, re.search(r'used to change by (\d+) hPa, and now it changes by (\d+) hPa', p).groups()); V = float(re.search(r'at (\d+) m/s before', p).group(1)); r = V * (b / a) ** .5
    x = [float(re.match(r'^About (\d+) m/s$', c).group(1)) for c in ch]; o = sorted(range(4), key=lambda i: abs(x[i] - r)); assert abs(x[o[0]] - r) < .501
    return o[0], ('near' if close(x[o[1]], r, 0.08) else None)
@checks('A6-11', 'deeper storm')
def f(p, ch, k, s):
    V, b, a, V2, q, r = re.search(r'V_2 = (\d+) \\times \\sqrt\{(\d+)/(\d+)\} = (\d+) \\times ([\d.]+) = (\d+)\$', s).groups(); g, w = map(float, re.search(r'grew by (\d+)% and the wind by only (\d+)%', s).groups())
    if 'About %s m/s' % r != ch[k] or abs(float(q) - (float(b) / float(a)) ** .5) > 6e-4 or abs(g - 100 * (float(b) / float(a) - 1)) > .51 or abs(w - 100 * (float(q) - 1)) > .56: return 'numbers'

@solver('A6-12', 'two shelves')
def f(p, ch):
    L1, h1, L2, h2 = map(float, re.search(r'One is (\d+) km wide with water (\d+) m deep on average, and the other is (\d+) km wide with water (\d+) m deep', p).groups()); assert L2 > L1
    r = (L2 / h2) / (L1 / h1); x = [float(re.match(r'^About ([\d.]+) times as high$', c).group(1)) for c in ch]; o = sorted(range(4), key=lambda i: abs(x[i] - r)); assert abs(x[o[0]] - r) < .0501
    return o[0], ('near' if close(x[o[1]], r, 0.1) else None)
@checks('A6-12', 'two shelves')
def f(p, ch, k, s):
    r = re.search(r'\}\} = ([\d.]+)\$\.', s) or re.search(r'\} = ([\d.]+)\$\.', s); w, d = map(float, re.search(r'gives the wind ([\d.]+) times the distance to push over, and its shallow water makes the slope ([\d.]+) times as steep', s).groups())
    L1, h1, L2, h2 = map(float, re.search(r'One is (\d+) km wide with water (\d+) m deep on average, and the other is (\d+) km wide with water (\d+) m deep', p).groups())
    if 'About %s times as high' % r.group(1) != ch[k] or abs(w - L2 / L1) > .051 or abs(d - h1 / h2) > .051 or d < 1.05: return 'numbers'

@solver('A7-01', 'fit for service')
def f(p, ch):
    q = p.replace('−', '-'); true = float(re.search(r'(?:held at|steady at) ([\d.]+)', q).group(1)); r = re.search(r'Five readings give (.+?)\. A network', q).group(1); x = [float(v) for v in re.findall(r'-?\d+\.\d', r)]; assert len(x) == 5
    lb = float(re.search(r'bias is no larger than ([\d.]+)', q).group(1)); ls = float(re.search(r'is no larger than ([\d.]+)[^.]*\. What', q).group(1))
    m = sum(x) / 5; sd = (sum((v - m) ** 2 for v in x) / 4) ** .5; b = abs(m - true); B, D = b > lb, sd > ls
    w = {(1, 1): 'Its bias and its spread are both too large.', (1, 0): 'Its bias is too large, and its spread is within the limit.', (0, 1): 'Its bias is within the limit, and its spread is too large.', (0, 0): 'Its bias and its spread are both within the limits.'}[(int(B), int(D))]
    return ch.index(w), ('near limit' if abs(b / lb - 1) < .15 or abs(sd / ls - 1) < .15 else None)
@checks('A7-01', 'fit for service')
def f(p, ch, k, s):
    q = p.replace('−', '-'); s = s.replace('−', '-'); true = float(re.search(r'(?:held at|steady at) ([\d.]+)', q).group(1)); x = [float(v) for v in re.findall(r'-?\d+\.\d', re.search(r'Five readings give (.+?)\. A network', q).group(1))]
    m, b, sd = map(float, re.search(r'The mean is ([\d.-]+), a bias of ([+-]?[\d.]+)[^,]*, and the standard deviation is ([\d.]+)', s).groups()); M = sum(x) / 5
    if abs(m - M) > .0051 or abs(b - (M - true)) > .0051 or abs(sd - (sum((v - M) ** 2 for v in x) / 4) ** .5) > .0051: return 'numbers'
    t = {'A calibration would cure': 'both too large', 'So steady an error': 'bias is too large, and', 'No correction takes': 'bias is within the limit, and', 'The sensor can go': 'both within'}
    for a, b_ in t.items():
        if a in s and b_ not in ch[k]: return 'sentence'

@solver('A7-04', 'setting that serves both')
def f(p, ch):
    X, V = map(float, re.search(r'every echo out to (\d+) km .*? speeds of up to (\d+) m/s', p).groups()); ok = []; near = False
    for i, c in enumerate(ch):
        n, l = re.match(r'^([\d,]+) pulses a second at a wavelength of ([\d.]+) cm$', c).groups(); R = 3e8 / 2 / num(n) / 1000; v = num(n) * float(l) / 100 / 4
        if R >= X and v >= V: ok.append(i)
        near |= (R / X > .96 and v / V > .96) and not (R / X > 1.04 and v / V > 1.04)
    assert len(ok) == 1; return ok[0], ('near' if near else None)
@checks('A7-04', 'setting that serves both')
def f(p, ch, k, s):
    X, V = map(float, re.search(r'every echo out to (\d+) km .*? speeds of up to (\d+) m/s', p).groups())
    a, l, r, v = re.search(r'With ([\d,]+) pulses a second at ([\d.]+) cm the limits are .*? m, or (\d+) km, and .*?= ([\d.]+)\$ m/s\.', s).groups()
    if ch[k] != '%s pulses a second at a wavelength of %s cm' % (a, l) or float(r) < X or float(v) < V: return 'right one'
    for r, v, n, l in re.findall(r'(\d+) km and ([\d.]+) m/s \(([\d,]+) pulses, ([\d.]+) cm\)', s):
        if '%s pulses a second at a wavelength of %s cm' % (n, l) not in ch or abs(float(r) - 150000 / num(n)) > .51 or abs(float(v) - num(n) * float(l) / 400) > .051 or (float(r) >= X and float(v) >= V): return 'others'

@solver('A7-07', 'which relation fits')
def f(p, ch):
    z, t, g = map(float, re.search(r'steady at (\d+) dBZ for (\d+) minutes, and the gauge catches ([\d.]+) mm', p).groups()); Z = 10 ** (z / 10); d = {'300R^{1.4}': (Z / 300) ** (1 / 1.4) * t / 60, '200R^{1.6}': (Z / 200) ** (1 / 1.6) * t / 60}
    e = sorted(d, key=lambda q: abs(d[q] - g)); w = '$Z = %s$ comes closer, and it gives too %s rain.' % (e[0], 'much' if d[e[0]] > g else 'little')
    return ch.index(w), ('near' if abs(abs(d[e[0]] - g) - abs(d[e[1]] - g)) < .08 or abs(d[e[0]] - g) < .1 else None)
@checks('A7-07', 'which relation fits')
def f(p, ch, k, s):
    a, b, g = map(float, re.search(r'The first relation gives .*?= ([\d.]+)\$ mm and the second .*?= ([\d.]+)\$ mm, against ([\d.]+) mm', s).groups())
    if abs(abs(a - g) - abs(b - g)) < 0.05: return 'tie in printed values %s %s %s' % (a, b, g)
    first = abs(a - g) < abs(b - g); v = a if first else b
    if ('300R' in ch[k]) != first or v == g or ('too much' in ch[k]) != (v > g): return 'marked vs printed'
if __name__ == '__main__': cli()
