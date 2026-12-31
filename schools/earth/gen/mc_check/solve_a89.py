from mclib import *
from solve_a1 import best, T
S.clear(); C.clear()
OM = 7.292e-5
cor = lambda la: 2 * OM * math.sin(math.radians(la))
DEG = {'north': 0, 'east': 90, 'south': 180, 'west': 270}; NM = {v: k for k, v in DEG.items()}
turn = lambda d, a: NM[(DEG[d] + a) % 360]
def pick(vals, r, tol_abs, near):
    o = sorted(range(len(vals)), key=lambda i: abs(vals[i] - r)); assert abs(vals[o[0]] - r) <= tol_abs, (vals, r)
    return o[0], ('near %g %g' % (vals[o[1]], r) if close(vals[o[1]], r, near) else None)

@solver('A8-01', 'rising air')
def f(p, ch):
    q = plain(p); t1, p1 = re.search(r'the air is at ' + T + r' and (\d+) hPa', q).groups(); x, gas = re.search(r'holds (\d+) ppb of (.+?) by volume', q).groups(); c1 = float(re.search(r'which is (\d+) μg/m³ there', q).group(1)); p2, t2 = re.search(r'lifts it to (\d+) hPa, where it is at ' + T, q).groups()
    k = float(p2) / float(p1) * (float(t1) + 273.15) / (float(t2) + 273.15); M = {'ozone': 48.0, 'carbon monoxide': 28.0}[gas]
    assert abs(c1 - 100 * float(p1) / 8.314 / (float(t1) + 273.15) * float(x) * M / 1000) < .56, 'the printed mass does not belong to the printed ppb'
    ok = [i for i, c in enumerate(ch) if (lambda a, b: a == float(x) and abs(b - c1 * k) < .9)(*map(float, re.match(r'^About (\d+) ppb and (\d+) μg/m³$', c).groups()))]; assert len(ok) == 1
    return ok[0], ('near' if close(k, 1, .12) else None)
@checks('A8-01', 'rising air')
def f(p, ch, k, s):
    a, b, c, d, e = re.search(r'\\dfrac\{(\d+)\}\{(\d+)\} \\times \\dfrac\{([\d.]+)\}\{([\d.]+)\} = ([\d.]+)\$', s).groups(); c1, e2, c2 = re.search(r'\$(\d+) \\times ([\d.]+) = (\d+)\$', s).groups(); x = re.search(r'stays at (\d+) ppb', s).group(1)
    if 'About %s ppb and %s μg/m³' % (x, c2) != ch[k] or e != e2 or abs(float(e) - float(a) / float(b) * float(c) / float(d)) > 5.1e-4 or abs(float(c1) * float(e) - float(c2)) > .501: return 'numbers'

@solver('A8-02', 'share that is left')
def f(p, ch):
    tau = float(re.search(r'has a lifetime of ([\d.]+) ', p).group(1)); r = float(re.search(r'\$1/([\d.]+)\$', p).group(1)); assert r == tau; t = float(re.search(r'still in the air after (\d+) ', p).group(1))
    return pick([float(re.match(r'^About (\d+)%$', c).group(1)) for c in ch], 100 * math.exp(-t / tau), .501, .1)
@checks('A8-02', 'share that is left')
def f(p, ch, k, s):
    v = float(re.search(r'\} = ([\d.]+)\$\.', s).group(1)); h, l = re.search(r'half-life would give (\d+)%, and a loss that never slows down would leave (\d+)%', s).groups(); ta, hl = map(float, re.search(r'\$([\d.]+)\\ln 2 = ([\d.]+)\$', s).groups())
    tau = float(re.search(r'has a lifetime of ([\d.]+) ', p).group(1)); t = float(re.search(r'still in the air after (\d+) ', p).group(1))
    if 'About %d%%' % round(100 * v) != ch[k] or 'About %s%%' % h not in ch or 'About %s%%' % l not in ch or ta != tau or abs(hl - tau * math.log(2)) > .051 or abs(float(h) - 100 * .5 ** (t / tau)) > .51 or abs(float(l) - 100 * (1 - t / tau)) > .51: return 'numbers'

@solver('A8-11', 'higher stack')
def f(p, ch):
    a, b = map(float, re.search(r'grows from (\d+) to (\d+) m', p).groups())
    # numerically: C(x) = 1/(s*s) exp(-H^2/2 s^2), maximum over s
    mx = lambda H: max(math.exp(-H * H / (2 * s * s)) / (s * s) for s in [H * (0.4 + 0.001 * i) for i in range(1200)])
    return pick([float(re.match(r'^About (\d+)% of the old value$', c).group(1)) for c in ch], 100 * mx(b) / mx(a), .52, .1)
@checks('A8-11', 'higher stack')
def f(p, ch, k, s):
    a, b = map(float, re.search(r'grows from (\d+) to (\d+) m', p).groups()); r = float(re.search(r'\)\^2 = ([\d.]+)\$', s).group(1)); o = float(re.search(r'even further, to (\d+)%', s).group(1))
    if 'About %d%% of the old value' % round(100 * r) != ch[k] or abs(o - 100 * math.exp(1 - (b / a) ** 2)) > .51 or o >= 100 * r: return 'numbers'

@solver('A9-03', 'which way')
def f(p, ch):
    la, h = re.search(r'near (\d+)° ([NS])', p).groups()
    m = re.search(r'drift (\d+) km apart near .*?, one due (\w+) of the other\. .*? stands (\d+) cm taller at the (\w+)ern float', p)
    if m: W, d1, z, up = m.groups(); assert d1 == up
    else: z, up, W, dn = re.search(r'stands (\d+) cm higher at the (\w+)ern end of a line (\d+) km long than at its (\w+)ern end', p).groups(); assert turn(up, 180) == dn
    V = 9.81 * float(z) / 100 / (cor(float(la)) * float(W) * 1000); d = turn(up, -90 if h == 'N' else 90)          # high water on the right in the north: the flow is a quarter turn to the left of "up"
    o = [re.match(r'^Toward the (\w+) at about ([\d.]+) m/s$', c).groups() for c in ch]; ok = [i for i, (a, v) in enumerate(o) if a == d and close(float(v), V, .06)]; assert len(ok) == 1, (V, d)
    return ok[0]
@checks('A9-03', 'which way')
def f(p, ch, k, s):
    v = re.search(r'\} = ([\d.]+)\$ m/s\. The high water is in the (\w+)\. In the (\w+) Hemisphere it lies on the (\w+) of the current, which therefore flows toward the (\w+)\.', s); V, up, hs, hand, to = v.groups()
    if 'Toward the %s at about %s m/s' % (to, V) != ch[k] or (hs == 'Northern') != ('° N' in p) or (hs == 'Northern') != (hand == 'right') or turn(to, 90 if hand == 'right' else -90) != up: return 'numbers'

def coast(c):
    la, h, sea, fr, t = re.match(r'^(\d+)° ([NS]), sea on the (\w+) side, wind from the (\w+), stress ([\d.]+) Pa$', c).groups(); return float(la), h, sea, fr, float(t)
def offsh(c):
    la, h, sea, fr, t = coast(c); tr = turn(turn(fr, 180), 90 if h == 'N' else -90); M = t / (1025 * cor(la)); return M if tr == sea else -M if tr == turn(sea, 180) else 0.0
@solver('A9-04', 'most upwelling')
def f(p, ch): return best([offsh(c) for c in ch], True, 0, .15)
@checks('A9-04', 'most upwelling')
def f(p, ch, k, s):
    a, b = re.search(r'leaves the land only at (\S+ [NS]) and (\S+ [NS])\.', s).groups(); m = [float(x) for x in re.findall(r'\} = ([\d.]+)\$', s)]; land = re.search(r'At (\S+ [NS]) the layer moves toward the land', s).group(1); out = re.search(r'At (\S+ [NS]) the wind blows straight out to sea', s).group(1); D = {c.split(',')[0]: c for c in ch}
    if len(D) != 4 or ch[k] != D[a]: return 'right one'
    if abs(offsh(D[a]) - m[0]) > .0051 or abs(offsh(D[b]) - m[1]) > .0051 or offsh(D[land]) >= 0 or offsh(D[out]) != 0 or turn(coast(D[out])[3], 180) != coast(D[out])[2]: return 'numbers or places'
    if 'a low latitude does not' in s and not (coast(D[b])[0] < coast(D[a])[0] and coast(D[b])[4] < coast(D[a])[4]): return 'sentence low'
    if 'outweighs a strong wind' in s and not (coast(D[b])[0] > coast(D[a])[0] and coast(D[b])[4] > coast(D[a])[4]): return 'sentence small f'

def wl(TT, h):
    L0 = 9.81 * TT * TT / 2 / math.pi; a, b = 1e-3, L0
    for _ in range(200):
        c = (a + b) / 2
        if L0 * math.tanh(2 * math.pi * h / c) > c: a = c
        else: b = c
    return a
@solver('A9-09', 'which wavelength')
def f(p, ch):
    TT = float(re.search(r'period of (\d+) s', p).group(1)); h = float(re.search(r'water is (\d+) m deep', p).group(1)); return pick([float(re.match(r'^About (\d+) m$', c).group(1)) for c in ch], wl(TT, h), .501, .07)
@checks('A9-09', 'which wavelength')
def f(p, ch, k, s):
    TT = float(re.search(r'period of (\d+) s', p).group(1)); h = float(re.search(r'water is (\d+) m deep', p).group(1)); L0 = 9.81 * TT * TT / 2 / math.pi; L = wl(TT, h); x = 4 * math.pi * h / L
    if 'About %s m' % re.search(r'\} = (\d+)\$ m, so this length', s).group(1) != ch[k]: return 'right'
    val = {'putting': L0 * math.tanh(2 * math.pi * h / L0), 'the group speed of deep water': L0 / 2, 'the group speed at this depth': L / 2 * (1 + x / math.sinh(x)), 'the rule for deep water': L0, 'the rule for shallow water': TT * math.sqrt(9.81 * h)}
    seen = 0
    for w, v in val.items():
        m = re.search(re.escape(w) + r'[^()]*(?:\\sqrt\{gh\}\$ )?\((\d+) m\)', s)
        if m:
            seen += 1
            if abs(float(m.group(1)) - v) > .51 or 'About %s m' % m.group(1) not in ch: return 'other: ' + w
    if seen != 3: return 'names %d' % seen

def way(c):
    a, b, d, e = map(num, re.match(r'^([\d,]+) km of ocean ([\d,]+) m deep, then (\d+) km of shelf (\d+) m deep$', c).groups()); return a, b, d, e, (1000 * a / math.sqrt(9.81 * b) + 1000 * d / math.sqrt(9.81 * e)) / 60
@solver('A9-10', 'reached first')
def f(p, ch): return best([way(c)[4] for c in ch], False, 0, .1)
@checks('A9-10', 'reached first')
def f(p, ch, k, s):
    W = [way(c) for c in ch]; w = W[k]; sec, mi = re.search(r'= ([\d{},]+)\$ s, or (\d+) minutes', s).groups(); o = sorted(map(float, re.search(r'The others take (\d+), (\d+) and (\d+) minutes', s).groups()))
    if abs(float(mi) - w[4]) > .51 or abs(num(sec.replace('{,}', '')) - 60 * w[4]) > .6 or any(abs(a - b) > .51 for a, b in zip(o, sorted(x[4] for x in W if x is not w))): return 'times'
    sh = min(W, key=lambda x: x[0] + x[2]) is w; de = max(W, key=lambda x: x[1]) is w; na = min(W, key=lambda x: x[2]) is w
    t = {'the shortest way is also the quickest': (1, 0, 0), 'across the deepest ocean is the quickest': (0, 1, 0), 'with the narrowest shelf is the quickest': (0, 0, 1), 'It is neither': (0, 0, 0)}
    got = [v for a, v in t.items() if a in s]
    if len(got) != 1 or got[0] != (int(sh), int(de), int(na)): return 'sentence %s %s' % (got, (sh, de, na))
if __name__ == '__main__': cli()
