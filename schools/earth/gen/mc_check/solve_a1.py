from mclib import *
T = r'(-?\d+(?:\.\d+)?) °C'
es = lambda t: 6.112 * math.exp(17.67 * t / (t + 243.5))
def best(vals, hi, margin_abs=0, margin_rel=0):
    """index of the largest (hi) or smallest value, and a note when the runner-up is too near"""
    o = sorted(range(len(vals)), key=lambda i: vals[i], reverse=hi)
    a, b = vals[o[0]], vals[o[1]]
    note = None
    if abs(a - b) < margin_abs or abs(a - b) < margin_rel * max(abs(a), abs(b)): note = 'near tie %g %g' % (a, b)
    return o[0], note

@solver('A1-01', 'lightest or heaviest')
def f(p, ch):
    p = plain(p); light = 'lightest, with the lowest' in p; assert light != ('heaviest, with the highest' in p)
    S = [tuple(map(float, re.match(r'^' + T + r' with (\d+) g/kg of vapor$', plain(c)).groups())) for c in ch]
    assert all(w / 1000 < 0.622 * es(t) / (1000 - es(t)) for t, w in S), 'supersaturated'
    tv = [(t + 273.15) * (1 + 0.61 * w / 1000) for t, w in S]
    return best(tv, light, 0.4)
@checks('A1-01', 'lightest or heaviest')
def f(p, ch, k, s):
    s = plain(s); S = [tuple(map(float, re.match(r'^' + T + r' with (\d+) g/kg of vapor$', plain(c)).groups())) for c in ch]
    vs = {float(b): float(a) for a, b in re.findall(T + ' for the air at ' + T, s)}
    if len(vs) != 4: return 'four values expected'
    for t, w in S:
        if abs(vs[t] + 273.15 - (t + 273.15) * (1 + 0.61 * w / 1000)) > 0.051: return 'Tv %g' % t
    hi = 'The highest value goes with the lowest density' in s
    if (max if hi else min)(vs, key=vs.get) != S[k][0]: return 'solution points elsewhere'
    if hi != ('lightest' in p): return 'direction'
    if hi:
        if S[k][0] == max(x[0] for x in S) or S[k][1] == max(x[1] for x in S): return 'neither hottest nor most humid: false'
    elif S[k][0] == min(x[0] for x in S): return 'lowest reading: false'

@solver('A1-02', 'thickest or thinnest')
def f(p, ch):
    p = plain(p); thick = 'thickest' in p; assert thick != ('thinnest' in p)
    D = []
    for c in ch:
        a, b, t = map(float, re.match(r'^(\d+) to (\d+) hPa, averaging ' + T + '$', plain(c)).groups())
        D.append((t + 273.15) * math.log(a / b))
    return best(D, thick, 0, 0.05)
@checks('A1-02', 'thickest or thinnest')
def f(p, ch, k, s):
    s = plain(s); L = [tuple(map(float, re.match(r'^(\d+) to (\d+) hPa, averaging ' + T + '$', plain(c)).groups())) for c in ch]
    vs = {(float(b), float(c)): float(a) for a, b, c in re.findall(r'(\d+) m from (\d+) to (\d+) hPa', s)}
    if len(vs) != 4: return 'four values'
    for a, b, t in L:
        if abs(vs[(a, b)] - 29.26 * (t + 273.15) * math.log(a / b)) > 5.6: return 'thickness'
    if (max if 'thickest' in p else min)(vs, key=vs.get) != L[k][:2]: return 'points elsewhere'
    if ('outweighs the cold' in s) != ('thickest' in p): return 'sentence'
    if 'thickest' in p and L[k][2] > 0: return 'cold?'

@solver('A1-04', 'highest or lowest')
def f(p, ch):
    p = plain(p); hi = 'warmest' in p; assert hi != ('coldest' in p)
    th = []
    for c in ch:
        t, q = map(float, re.match(r'^' + T + r' at (\d+) hPa$', plain(c)).groups()); th.append((t + 273.15) * (1000 / q) ** 0.286)
    return best(th, hi, 3)
@checks('A1-04', 'highest or lowest')
def f(p, ch, k, s):
    s = plain(s); hi = 'warmest' in p
    S = [tuple(map(float, re.match(r'^' + T + r' at (\d+) hPa$', plain(c)).groups())) for c in ch]
    vs = {float(b): float(a) for a, b in re.findall(r'(\d+) K for the air at (\d+) hPa', s)}
    for t, q in S:
        if abs(vs[q] - (t + 273.15) * (1000 / q) ** 0.286) > 0.51: return 'theta'
    if (max if hi else min)(vs, key=vs.get) != S[k][1]: return 'points elsewhere'
    m = re.search(r'The thermometer reads (highest|lowest) at (\d+) hPa', s)
    if (max if m.group(1) == 'highest' else min)(S)[1] != float(m.group(2)) or (m.group(1) == 'highest') != hi: return 'thermometer sentence'
    if S[k][1] == float(m.group(2)): return 'thermometer names the right one'

@solver('A1-05', 'where water condenses')
def f(p, ch):
    p = plain(p)
    m = re.match(r'^The air in (.+?) is at ' + T + r' and has a vapor pressure of ([\d.]+) hPa\. There (.+?) is at ' + T + r', (.+?) at ' + T + r' and (.+?) at ' + T + r'\. Use', p)
    e = float(m.group(3)); sf = [(m.group(4), float(m.group(5))), (m.group(6), float(m.group(7))), (m.group(8), float(m.group(9)))]
    assert e < es(float(m.group(2))), 'air above saturation'
    wet = [n for n, t in sf if e > es(t)]
    note = 'near' if any(abs(e / es(t) - 1) < 0.03 for n, t in sf) else None
    if len(wet) == 3: w = 'On all three'
    elif not wet: w = 'On none of the three'
    elif len(wet) == 1: w = 'Only on ' + wet[0]
    else: w = 'On %s and on %s' % tuple(wet)
    return ch.index(w), note
@checks('A1-05', 'where water condenses')
def f(p, ch, k, s):
    p = plain(p); s = plain(s)
    ts = [float(x) for x in re.findall(r' at ' + T, p)][1:4]
    v = [float(x) for x in re.findall(r'([\d.]+) hPa on ', s)]
    if len(v) != 3 or any(abs(a - es(t)) > 0.051 for a, t in zip(v, ts)): return 'es'
    n = sum(1 for a in v if float(re.search(r'where the ([\d.]+) hPa', s).group(1)) > a)
    want = {0: 'On none', 1: 'Only on', 3: 'On all'}.get(n, 'On the')
    if not ch[k].startswith(want): return 'marked vs solution'
    if ('Being colder' in s) != (n == 0): return 'sentence'
    if n in (1, 2) and re.search(r'does not keep the colder surfaces dry', s): return 'says "does not keep the colder surfaces dry" when %d of the three colder surfaces stay dry' % (3 - n)

@solver('A1-06', 'most or least vapor')
def f(p, ch):
    p = plain(p); most = 'carry the most' in p; assert most != ('carry the least' in p)
    sat = {float(t): float(e) for e, t in re.findall(r'([\d.]+) hPa at ' + T, p)}
    assert len(sat) == 4 and all(abs(e - es(t)) < 0.051 for t, e in sat.items())
    e = []
    for c in ch:
        t, h = map(float, re.match(r'^' + T + r' with a relative humidity of (\d+)%$', plain(c)).groups()); e.append(sat[t] * h / 100)
    return best(e, most, 0, 0.05)
@checks('A1-06', 'most or least vapor')
def f(p, ch, k, s):
    s = plain(s); p = plain(p); most = 'carry the most' in p
    S = [tuple(map(float, re.match(r'^' + T + r' with a relative humidity of (\d+)%$', plain(c)).groups())) for c in ch]
    vs = {float(b): float(a) for a, b in re.findall(r'([\d.]+) hPa at ' + T, s)}
    for t, h in S:
        if abs(vs[t] - es(t) * h / 100) > 0.11: return 'e'
    if (max if most else min)(vs, key=vs.get) != S[k][0]: return 'elsewhere'
    if most:
        m = re.search(r'The air with the highest relative humidity, at ' + T, s)
        if max(S, key=lambda x: x[1])[0] != float(m.group(1)): return 'highest RH'
    else:
        if max(S, key=lambda x: x[1])[0] != S[k][0]: return 'nearest to saturation is not the least'
        r = float(re.search(r'has ([\d.]+) times as much', s).group(1)); lo = min(S, key=lambda x: x[1])
        if abs(r - vs[lo[0]] / vs[S[k][0]]) > 0.12: return 'ratio %g %g' % (r, vs[lo[0]] / vs[S[k][0]])

def lay(c):
    a, b, h = re.match(r'^' + T + ' at the bottom, ' + T + r' at the top, ([\d,]+) m thick$', c.replace('−', '-')).groups()
    return float(a), float(b), num(h)
@solver('A1-09', 'on or back')
def f(p, ch):
    p = plain(p); on = 'go on rising' in p; assert on != ('pushed back the hardest' in p)
    acc = []
    for c in ch:
        a, b, h = lay(c); acc.append(((a - b) / h * 1000 - 9.8) / ((a + b) / 2 + 273.15))
    if on:
        up = [i for i in range(4) if acc[i] > 0]; assert len(up) == 1, up
        note = 'near neutral' if any(abs(x * 290) < 0.6 for x in acc) else None
        return up[0], note
    return best(acc, False, 0.005)
@checks('A1-09', 'on or back')
def f(p, ch, k, s):
    s = s.replace('−', '-').replace(',000', '000'); on = 'go on rising' in p
    L = [lay(c) for c in ch]; g = {h: (a - b) / h * 1000 for a, b, h in L}
    m = re.search(r'falls by ([\d.]+) °C per km in the layer ([\d,]+) m thick, by ([\d.]+) in the one ([\d,]+) m thick and by ([\d.]+) in the one ([\d,]+) m thick; in the layer ([\d,]+) m thick it rises', s)
    v = m.groups()
    for i in (0, 2, 4):
        if abs(g[num(v[i + 1])] - float(v[i])) > 0.051: return 'lapse'
    if g[num(v[6])] >= 0: return 'rises'
    if on:
        if L[k][2] != num(v[1]): return 'elsewhere'
        if abs(max(a - b for a, b, h in L) - float(re.search(r'greatest fall in all, ([\d.]+)', s).group(1))) > 0.051: return 'greatest fall'
    elif L[k][2] != num(v[6]): return 'elsewhere'
if __name__ == '__main__': cli()
