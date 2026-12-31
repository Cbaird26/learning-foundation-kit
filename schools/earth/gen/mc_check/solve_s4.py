from mclib import *
from solve_a1 import best
S.clear(); C.clear()
def frac(p):
    d = [float(x) for x in re.search(r'all dip toward the \w+, at (\d+)°, (\d+)°, (\d+)° and (\d+)°', p).groups()]; m = re.search(r'The largest principal stress there is vertical, (\d+) MPa, and the smallest is horizontal, (\d+) MPa from', p)
    if m: return d, True, float(m.group(1)), float(m.group(2))
    m = re.search(r'The largest principal stress there is horizontal, (\d+) MPa from .*?, and the smallest is vertical, (\d+) MPa', p); return d, False, float(m.group(1)), float(m.group(2))
def trac(d, up, s1, s3):
    # traction on a plane of dip d: normal n = (sin d, cos d) in (horizontal, vertical)
    n = (math.sin(math.radians(d)), math.cos(math.radians(d))); sh, sv = (s3, s1) if up else (s1, s3); t = (sh * n[0], sv * n[1]); sn = t[0] * n[0] + t[1] * n[1]; return sn, math.sqrt(max(0, t[0] ** 2 + t[1] ** 2 - sn ** 2))
@solver('S4-01', 'which plane')
def f(p, ch):
    d, up, s1, s3 = frac(p); assert s1 > s3; sh = 'greatest shear stress' in p; assert sh != ('greatest normal stress' in p); w = re.search(r'dip toward the (\w+),', p).group(1); fr = re.search(r'MPa from (\w+ and \w+)', p).group(1); assert w in fr
    x = [float(re.match(r'^The one that dips (\d+)°$', c).group(1)) for c in ch]; assert sorted(x) == sorted(d)
    return best([trac(a, up, s1, s3)[1 if sh else 0] for a in x], True, 0, .04)
@checks('S4-01', 'which plane')
def f(p, ch, k, s):
    d, up, s1, s3 = frac(p); sh = 'greatest shear stress' in p; v = [float(x) for x in re.search(r'gives ([\d.]+), ([\d.]+), ([\d.]+) and ([\d.]+) MPa, from the gentlest', s).groups()]; assert d == sorted(d)
    if any(abs(a - trac(b, up, s1, s3)[1 if sh else 0]) > .051 for a, b in zip(v, d)): return 'values'
    b = d[v.index(max(v))]
    if ch[k] != 'The one that dips %d°' % b: return 'elsewhere'
    if ('is the dip, and' in s) != up: return 'theta'
    if sh and ('closest to 45°, not on the steepest' not in s or min(d, key=lambda x: abs(x - 45)) != b or b == max(d)): return 'shear sentence'
    if not sh and (('The gentlest plane' in s) != up or b != (d[0] if up else d[3])): return 'normal sentence'

def flt(c): return tuple(float(x) for x in re.match(r'^The one with ([\d.]+) MPa across it and ([\d.]+) MPa along it$', c).groups())
@solver('S4-03', 'which slips first')
def f(p, ch):
    mu = float(re.search(r'friction coefficient of ([\d.]+) and no cohesion', p).group(1)); p0 = float(re.search(r'The pore pressure is (\d+) MPa', p).group(1)); q = [a - b / mu for a, b in map(flt, ch)]; assert min(q) > p0, 'one slips already'
    return best(q, False, 1.2)
@checks('S4-03', 'which slips first')
def f(p, ch, k, s):
    mu = float(re.search(r'friction coefficient of ([\d.]+) and no cohesion', p).group(1)); A = [flt(c) for c in ch]; v = {float(b): float(a) for a, b in re.findall(r'([\d.]+) MPa for the fault with ([\d.]+) MPa across it', s)}
    if len(v) != 4 or any(abs(v[a] - (a - b / mu)) > .0501 for a, b in A): return 'values'
    lo = float(re.search(r'The lowest is ([\d.]+) MPa', s).group(1))
    if v[A[k][0]] != lo or lo != min(v.values()): return 'lowest'
    if max(A, key=lambda x: x[1]) == A[k] or min(A) == A[k] or min(A)[1] > .75 * A[k][1]: return 'sentence %s' % A

def plane(p):
    zA, zB, dE, ew, zC, dN, ns = re.search(r'It stands (\d+) m above sea level in the first well, (\d+) m in the second, (\d+) m due (\w+) of the first, and (\d+) m in the third, (\d+) m due (\w+) of the first\.', p).groups()
    gx = (float(zB) - float(zA)) / (float(dE) * (1 if ew == 'east' else -1)); gy = (float(zC) - float(zA)) / (float(dN) * (1 if ns == 'north' else -1))
    dd = math.degrees(math.atan2(-gx, -gy)) % 360; return gx, gy, dd, math.degrees(math.atan(math.hypot(gx, gy)))
SEC = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
def say(c): m = re.match(r'^Strike (\d{3}), dip (\d+)° \(toward the (\w+)\)$', c); return float(m.group(1)), float(m.group(2)), m.group(3)
@solver('S4-10', 'which plane')
def f(p, ch):
    gx, gy, dd, dip = plane(p); ok, near = [], False
    for i, c in enumerate(ch):
        s, d, w = say(c); a = abs((s + 90 - dd + 180) % 360 - 180); b = abs((SEC.index(w) * 45 - s - 90 + 180) % 360 - 180); assert b <= 23, ('the words do not fit the strike', c)
        if a <= .51 and abs(d - dip) <= .51: ok.append(i)
        elif a < 15: near = True
    assert len(ok) == 1, (dd, dip)
    return ok[0], ('near' if near else None)
@checks('S4-10', 'which plane')
def f(p, ch, k, s):
    gx, gy, dd, dip = plane(p); a, ew, b, ns = re.search(r'the bed falls \$[^$]* = ([\d.]+)\$ to the (\w+) and \$[^$]* = ([\d.]+)\$ to the (\w+), so', s).groups(); q, ns2, ew2, az, st = re.search(r'\) = (\d+)\^\\circ\$ from (\w+) toward (\w+), at (\d{3})\. The strike is 90° less, (\d{3})\.', s).groups()
    if (ew == 'east') != (gx < 0) or (ns == 'north') != (gy < 0) or ew != ew2 or ns != ns2 or abs(float(a) - abs(gx)) > .006 * abs(gx) or abs(float(b) - abs(gy)) > .006 * abs(gy): return 'falls'
    base = 0 if ns == 'north' else 180; sg = 1 if (ns == 'north') == (ew == 'east') else -1; t = (base + sg * float(q)) % 360
    if abs((t - float(az) + 180) % 360 - 180) > 1.01 or abs((float(az) - dd + 180) % 360 - 180) > .51: return 'azimuth'
    if say(ch[k])[0] != float(st) or abs((float(az) - 90 - float(st) + 180) % 360 - 180) > .01: return 'strike %s %s' % (az, st)
    m = re.search(r'A strike of (\d{3}) would be the direction of dip written', s).group(1)
    if m != az or not any(say(c)[0] == float(m) for c in ch): return 'mistake'

@solver('S4-11', 'which place')
def f(p, ch):
    fa = 'past each other fastest' in p; assert fa != ('most slowly' in p); d = [float(re.match(r'^The place (\d+)° from the pole$', c).group(1)) for c in ch]; w = float(re.search(r'at ([\d.]+)° per million years', p).group(1))
    return best([math.radians(w) * 6371 * math.sin(math.radians(x)) for x in d], fa, 0, .07)
@checks('S4-11', 'which place')
def f(p, ch, k, s):
    fa = 'past each other fastest' in p; d = [float(x) for x in re.search(r'lie (\d+)°, (\d+)°, (\d+)° and (\d+)° from the pole', p).groups()]; v = [float(x) for x in re.search(r'distances are ([\d.]+), ([\d.]+), ([\d.]+) and ([\d.]+), and', s).groups()]
    if any(abs(a - math.sin(math.radians(b))) > .0051 for a, b in zip(v, d)): return 'sines'
    b = d[v.index(max(v) if fa else min(v))]
    if ch[k] != 'The place %d° from the pole' % b or ('greatest near 90°' in s) != fa: return 'elsewhere'
    if not fa:
        m = re.search(r'and (\d+)° from one is (only )?(\d+)° from the other(?:, farther than (\d+)°)?\.', s)
        if float(m.group(1)) != max(d) or float(m.group(3)) != 180 - max(d): return 'opposite pole'
        if m.group(2) and b != max(d) or (m.group(4) and not (b == min(d) == float(m.group(4)) and 180 - max(d) > min(d))) or bool(m.group(2)) == bool(m.group(4)): return 'sentence'
if __name__ == '__main__': cli()
