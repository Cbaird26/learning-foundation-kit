from mclib import *
from solve_a1 import best, T, es
S.clear(); C.clear()
OM = 7.292e-5
DEG = {'north': 0, 'east': 90, 'south': 180, 'west': 270}; NM = {v: k for k, v in DEG.items()}
turn = lambda d, a: NM[(DEG[d] + a) % 360]
def air(c): return tuple(map(float, re.match(r'^Air at ' + T + r' with a relative humidity of (\d+)%$', c.replace('−', '-')).groups()))
@solver('C3-03', 'highest dew point')
def f(p, ch):
    dp = []
    for t, h in map(air, ch): x = math.log(es(t) * h / 100 / 6.112); dp.append(243.5 * x / (17.67 - x))
    return best(dp, True, 1.0)
@checks('C3-03', 'highest dew point')
def f(p, ch, k, s):
    A = [air(c) for c in ch]; s = s.replace('−', '-')
    if len({t for t, h in A}) != 4: return 'two stations with one temperature'
    v = {float(t): (float(h), float(a), float(e)) for h, a, e, t in re.findall(r'\$([\d.]+) \\times ([\d.]+) = ([\d.]+)\$ hPa at ' + T, s)}
    if len(v) != 4: return 'four'
    for t, h in A:
        if abs(v[t][0] - h / 100) > 1e-9 or abs(v[t][1] - es(t)) > .0051 or abs(v[t][2] - es(t) * h / 100) > .0051: return 'e'
    if max(v, key=lambda t: v[t][2]) != A[k][0]: return 'elsewhere'
    x = math.log(v[A[k][0]][2] / 6.112); d = float(re.search(r'here ' + T, s).group(1))
    if abs(d - 243.5 * x / (17.67 - x)) > .06: return 'dew point'

@solver('C3-04', 'stable or not')
def f(p, ch):
    q = plain(p); t1, z1, t2, z2 = re.search(r'measures ' + T + r' at ([\d,]+) m and ' + T + r' at ([\d,]+) m above', q).groups(); d, w = map(float, re.search(r'cools by ([\d.]+) °C per kilometer until its cloud forms and by ([\d.]+) °C per kilometer inside', q).groups()); g = (float(t1) - float(t2)) / (num(z2) - num(z1)) * 1000; assert num(z2) > num(z1)
    dry, wet = d < g, w < g           # the parcel cools more slowly than the layer: it stays warmer and goes on
    c = 'Dry air and cloudy air would both ' + ('go on rising' if dry else 'sink back') if dry == wet else ('Dry air would go on rising, but cloudy air would sink back' if dry else 'Dry air would sink back, but cloudy air would go on rising')
    return ch.index(c), ('near' if min(abs(g - d), abs(g - w)) < .4 else None)
@checks('C3-04', 'stable or not')
def f(p, ch, k, s):
    a = float(re.search(r'\} = (-?[\d.]+)\$ °C per kilometer', s).group(1)); q = plain(p); d, w = map(float, re.search(r'cools by ([\d.]+) °C per kilometer until its cloud forms and by ([\d.]+) °C per kilometer inside', q).groups()); t1, z1, t2, z2 = re.search(r'measures ' + T + r' at ([\d,]+) m and ' + T + r' at ([\d,]+) m above', q).groups()
    if abs(a - (float(t1) - float(t2)) / (num(z2) - num(z1)) * 1000) > .051: return 'rate'
    cls = 0 if a < w else 1 if a < d else 2; txt = ['stable for dry and for cloudy air', 'conditionally unstable', 'unstable for dry and for cloudy air'][cls]
    if not s.endswith('The layer is ' + txt + '.') or ('gets warmer upward' in s) != (a < 0) or not ch[k].startswith(['Dry air and cloudy air would both sink', 'Dry air would sink back, but', 'Dry air and cloudy air would both go'][cls]): return 'class'
    if ('just above hot ground' in s) != (cls == 2) or (cls == 2 and num(z2) > 300): return 'hot ground'

@solver('C3-06', 'direction and speed')
def f(p, ch):
    la, h = re.search(r'Near (\d+)° ([NS])', p).groups(); p1, p2, km, to = re.search(r'is (\d+) hPa at one town and (\d+) hPa at another, (\d+) km to the (\w+)\.', p).groups(); rho = float(re.search(r'air density of ([\d.]+) kg/m³', p).group(1)); assert float(p1) > float(p2)
    v = 100 * (float(p1) - float(p2)) / (float(km) * 1000) / rho / (2 * OM * math.sin(math.radians(float(la))))
    blow = turn(to, 90 if h == 'N' else -90)            # low on the left in the north: wind direction is a quarter turn to the right of the way to the low
    o = [re.match(r'^From the (\w+), at (\d+) m/s$', c).groups() for c in ch]; ok = [i for i, (a, b) in enumerate(o) if a == turn(blow, 180) and abs(float(b) - v) < .501]; assert len(ok) == 1, (blow, v)
    return ok[0]
@checks('C3-06', 'direction and speed')
def f(p, ch, k, s):
    lo, hand, hs, to, fr = re.search(r'Low pressure lies to the (\w+) and must be on the (\w+) of the wind in the (\w+) Hemisphere, so the wind blows toward the (\w+), from the (\w+)\.', s).groups(); v = re.search(r'\} = (\d+)\$ m/s\. Leaving', s).group(1)
    if ch[k] != 'From the %s, at %s m/s' % (fr, v) or turn(to, 180) != fr or turn(to, -90 if hand == 'left' else 90) != lo or (hs == 'Northern') != (hand == 'left') or (hs == 'Northern') != bool(re.search(r'\d° N', p)): return 'numbers'

def wave(c):
    TT, h = re.search(r'with a period of ([\d,]+) s where the sea is ([\d,.]+) m deep$', c).groups(); TT, h = num(TT), num(h); L0 = 9.81 * TT * TT / 2 / math.pi
    if h > L0 / 2: return 9.81 * TT / 2 / math.pi
    c_ = math.sqrt(9.81 * h); assert h < c_ * TT / 20, 'neither rule holds'; return c_
@solver('C4-07', 'fastest wave')
def f(p, ch): return best([wave(c) for c in ch], True, 0, .1)
@checks('C4-07', 'fastest wave')
def f(p, ch, k, s):
    v = [float(x) for x in re.findall(r'\} = ([\d.]+)\$ m/s', s)]; w = sorted(wave(c) for c in ch)
    if len(v) != 4 or any(abs(a - b) > .051 for a, b in zip(sorted(v), w)): return 'values'
    pv = {}
    for T_, x in re.findall(r'\\dfrac\{9\.81 \\times (\d+)\}\{2\\pi\} = ([\d.]+)\$', s): pv['T' + T_] = float(x)
    for h_, x in re.findall(r'\\sqrt\{9\.81 \\times ([\d.]+)\} = ([\d.]+)\$', s): pv['h%g' % float(h_)] = float(x)
    def key(c):
        T_, h_ = re.search(r'with a period of ([\d,]+) s where the sea is ([\d,.]+) m deep$', c).groups(); return 'T%d' % num(T_) if num(h_) > 1000 else 'h%g' % num(h_)
    if len(pv) != 4 or max(ch, key=lambda c: pv[key(c)]) != ch[k]: return 'the largest printed speed is not that of the marked wave'
    ts = [c for c in ch if c.startswith('A tsunami')][0]; h = num(re.search(r'sea is ([\d,.]+) m', ts).group(1)); L = 1200 * wave(ts)
    if not 200 < L / h < 1000: return 'hundreds of times: %g' % (L / h)
    dep = [num(re.search(r'sea is ([\d,.]+) m', c).group(1)) for c in ch]; per = [num(re.search(r'period of ([\d,]+) s', c).group(1)) for c in ch]
    if dep[k] == max(dep): return 'the deepest wins: last sentence'
if __name__ == '__main__': cli()
