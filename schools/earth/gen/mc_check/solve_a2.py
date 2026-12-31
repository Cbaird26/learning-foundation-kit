from mclib import *
from solve_a1 import best
S.clear(); C.clear()
OM = 7.292e-5
DEG = {'north': 0, 'northeast': 45, 'east': 90, 'southeast': 135, 'south': 180, 'southwest': 225, 'west': 270, 'northwest': 315}
NAME = {v: k for k, v in DEG.items()}
cor = lambda la: 2 * OM * math.sin(math.radians(la))
def turn(d, deg): return NAME[(DEG[d] + deg) % 360]      # positive: clockwise, to the right

@solver('A2-03', 'which side')
def f(p, ch):
    m = re.search(r'flies due (\w+) at (\d+) m/s for (\d+) minutes near (\d+)° ([NS])\.', p)
    d, u, mi, la, hs = m.group(1), float(m.group(2)), float(m.group(3)), float(m.group(4)), m.group(5)
    y = 0.5 * cor(la) * u * (60 * mi) ** 2
    side = turn(d, 90 if hs == 'N' else -90)
    opt = [re.match(r'^About ([\d,]+) m to the (\w+)$', c).groups() for c in ch]
    hit = [i for i, (v, s) in enumerate(opt) if s == side and abs(num(v) - y) < 0.06 * y]
    assert len(hit) == 1, (y, side)
    note = 'near' if any(i != hit[0] and s == side and close(num(v), y, 0.2) for i, (v, s) in enumerate(opt)) else None
    return hit[0], note
@checks('A2-03', 'which side')
def f(p, ch, k, s):
    m = re.search(r'In the (\w+) Hemisphere a moving object is turned to its (\w+), which is the (\w+) side for one that heads (\w+)\.', s)
    if (m.group(1) == 'Northern') != (m.group(2) == 'right') or (m.group(1) == 'Northern') != ('° N' in p): return 'hand'
    if turn(m.group(4), 90 if m.group(2) == 'right' else -90) != m.group(3) or not ch[k].endswith(m.group(3)): return 'side'
    if 'flies due ' + m.group(4) not in p: return 'heading'
    v = num(re.search(r'\^2 = ([\d{},.]+)\$ m\.', s).group(1).replace('{,}', ''))
    if abs(num(re.search(r'About ([\d,]+)', ch[k]).group(1)) / v - 1) > 0.05: return 'value'

@solver('A2-04', 'best balance')
def f(p, ch):
    lo = 'geostrophic wind the best estimate' in p; assert lo != ('the rotation of Earth the least' in p)
    Ro = []
    for c in ch:
        u, L, la, h = re.match(r'^([\d.]+) m/s over ([\d,]+) km at (\d+)° ([NS])$', c).groups(); Ro.append(float(u) / (cor(float(la)) * num(L) * 1000))
    return best(Ro, not lo, 0, 0.15)
@checks('A2-04', 'best balance')
def f(p, ch, k, s):
    A = [re.match(r'^([\d.]+) m/s over ([\d,]+) km at (\d+)° ([NS])$', c).groups() for c in ch]
    vs = {b: float(a) for a, b in re.findall(r'([\d.]+) at (\d+)°', s)}
    if len(vs) != 4: return 'four'
    for u, L, la, h in A:
        if abs(vs[la] - float(u) / (cor(float(la)) * num(L) * 1000)) > 0.0051: return 'Ro'
    lo = 'The smallest marks' in s
    if (min if lo else max)(vs, key=vs.get) != A[k][2]: return 'elsewhere'
    slow = min(A, key=lambda a: float(a[0])); lon = max(A, key=lambda a: num(a[1])); hi = max(A, key=lambda a: float(a[2]))
    if len([a for a in A if float(a[0]) == float(slow[0])]) > 1: return 'two slowest'
    if lo and (slow is A[k] or lon is A[k] or hi is A[k]): return 'sentence about the others'
    if lo and float(lon[2]) > 10: return 'longest near the equator'
    if not lo and slow is not A[k]: return 'slowest is not the right one'

@solver('A2-06', 'around a high')
def f(p, ch):
    m = re.search(r'near (\d+)° ([NS]) are spaced for a geostrophic wind of (\d+) m/s, and they curve with a radius of ([\d,]+) km', p)
    f_, Vg, R = cor(float(m.group(1))), float(m.group(3)), num(m.group(4)) * 1000
    # f V - V^2/R = f Vg : bisect for the smaller root between Vg and fR/2
    a, b = Vg, f_ * R / 2; g = lambda V: f_ * V - V * V / R - f_ * Vg
    assert g(a) < 0 < g(b)
    for _ in range(80):
        c = (a + b) / 2
        if g(c) < 0: a = c
        else: b = c
    v = [float(re.match(r'^About ([\d.]+) m/s$', c).group(1)) for c in ch]
    o = sorted(range(4), key=lambda i: abs(v[i] - a)); assert abs(v[o[0]] - a) < 0.06
    return o[0], ('near' if close(v[o[1]], a, 0.08) else None)
@checks('A2-06', 'around a high')
def f(p, ch, k, s):
    v = float(re.search(r'\} = ([\d.]+)\$ m/s, faster', s).group(1)); low, oth = map(float, re.search(r'for a low would give ([\d.]+) m/s, and the other root for a high is ([\d.]+) m/s', s).groups())
    if 'About %.1f m/s' % v != ch[k]: return 'value'
    if 'About %.1f m/s' % low not in ch or 'About %.1f m/s' % oth not in ch: return 'others'

@solver('A2-07', 'where the cold air is')
def f(p, ch):
    m = re.search(r'near (\d+)° ([NS]) the geostrophic wind blows from the (\w+) at all levels: at (\d+) m/s at (\d+) hPa and at (\d+) m/s at (\d+) hPa', p)
    hs, fr, v1, p1, v2, p2 = m.group(2), m.group(3), float(m.group(4)), float(m.group(5)), float(m.group(6)), float(m.group(7))
    assert p1 > p2
    # vector change upward; thermal wind has cold air on the left in the north
    ang = math.radians(DEG[turn(fr, 180)]); e, n = (v2 - v1) * math.sin(ang), (v2 - v1) * math.cos(ang)
    ce, cn = (-n, e) if hs == 'N' else (n, -e)          # a quarter turn to the left (N) or right (S)
    d = NAME[round(math.degrees(math.atan2(ce, cn)) / 45) * 45 % 360]
    return ch.index('To the ' + d), ('small shear' if abs(v2 - v1) < 4 else None)
@checks('A2-07', 'where the cold air is')
def f(p, ch, k, s):
    m = re.search(r'The wind blows toward the (\w+) and (grows|weakens) with height, so the change points toward the (\w+)\. In the (\w+) Hemisphere the cold air lies on the (\w+) of that arrow, which is the (\w+)\.', s)
    to, gw, sh, hs, hand, cold = m.groups()
    if 'from the ' + turn(to, 180) not in p: return 'to'
    v = re.findall(r'(\d+) m/s at', p); up = float(v[1]) > float(v[0])
    if up != (gw == 'grows') or sh != (to if up else turn(to, 180)): return 'change'
    if (hs == 'Northern') != ('° N' in p) or (hs == 'Northern') != (hand == 'left'): return 'hand'
    if turn(sh, -90 if hand == 'left' else 90) != cold or ch[k] != 'To the ' + cold: return 'cold side'
    if not up and 'opposite side' not in s: return 'last sentence'

@solver('A2-09', 'which way')
def f(p, ch):
    hs = re.search(r'\d+° ([NS])', p).group(1); q = 90 if hs == 'N' else -90
    m = re.search(r'has the land to the (\w+) and the open ocean to the (\w+)\.', p)
    if m:
        assert turn(m.group(1), 180) == m.group(2)
        ok = [i for i, c in enumerate(ch) if turn(turn(c.replace('From the ', ''), 180), q) == m.group(2)]
    else:
        fr = re.search(r'blows from the (\w+) over', p).group(1)
        ok = [i for i, c in enumerate(ch) if c == 'Toward the ' + turn(turn(fr, 180), q)]
    assert len(ok) == 1
    return ok[0]
@checks('A2-09', 'which way')
def f(p, ch, k, s):
    N = '° N' in p; q = 90 if N else -90
    if ('Northern' in s) != N: return 'hemisphere'
    if 'has the land' in p:
        sea, bl, fr = re.search(r'To move toward the (\w+) it needs a wind that blows toward the (\w+), which is a wind from the (\w+)\.', s).groups()
        if turn(bl, q) != sea or turn(bl, 180) != fr or 'ocean to the ' + sea not in p or ch[k] != 'From the ' + fr: return 'coast'
        if ('90° to the right' in s) != N: return 'hand'
    else:
        m = re.search(r'The wind blows toward the (\w+)\. In the \w+ Hemisphere the transport is 90° to its (\w+), which is toward the (\w+)\. .*toward the (\w+)\. If a coast lay to the (\w+),', s)
        to, hand, tr, sf, co = m.groups()
        if (hand == 'right') != N or turn(to, q) != tr or turn(to, q // 2) != sf or turn(tr, 180) != co or ch[k] != 'Toward the ' + tr: return 'open sea'
        if 'from the ' + turn(to, 180) not in p: return 'from'
if __name__ == '__main__': cli()
