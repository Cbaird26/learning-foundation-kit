from mclib import *
from solve_a1 import best
S.clear(); C.clear()
WN = {'no': 0, 'one': 1, 'two': 2, 'three': 3}
def pl(c):
    a, b, n = re.match(r'^([\d,]+) W/m² of starlight, an albedo of ([\d.]+) and (\w+) layers? of air$', c).groups(); return num(a), float(b), WN[n]
@solver('C5-01', 'warmest or coldest')
def f(p, ch):
    hot = 'the warmest ground' in p; assert hot != ('the coldest ground' in p)
    # balance from the top down: layer 1 sends up A, each lower level A more; the ground sends (n+1)A
    return best([(n + 1) * s * (1 - a) / 4 for s, a, n in map(pl, ch)], hot, 0, .15)
@checks('C5-01', 'warmest or coldest')
def f(p, ch, k, s):
    P = [pl(c) for c in ch]; g = lambda q: (q[2] + 1) * q[0] * (1 - q[1]) / 4; hot = 'warmest' in p
    a, n, b, m, v = re.search(r'planet with ([\d,]+) W/m² of starlight the ground sends out \$(\d) \\times ([\d{},]+) \\times ([\d.]+)/4 = (\d+)\$', s).groups()
    if num(a) != P[k][0] or num(b.replace('{,}', '')) != P[k][0] or int(n) != P[k][2] + 1 or abs(float(m) - 1 + P[k][1]) > 1e-9 or abs(float(v) - g(P[k])) > .51: return 'right one'
    x = [float(t) for t in re.search(r'gives (\d+) for .*?, (\d+) for .*? and (\d+) for', s).groups()]
    w = [max(P), min(P, key=lambda q: q[1]), max(P, key=lambda q: q[2])] if hot else [min(P), max(P, key=lambda q: q[1]), min(P, key=lambda q: q[2])]
    if ('most starlight' in s) != hot or ('darkest' in s) != hot or ('without layers' in s) == hot: return 'names'
    if not hot and w[2][2] != 0: return 'no planet without layers'
    if any(q is P[k] for q in w) or len({id(q) for q in w}) != 3 or any(abs(a_ - g(q)) > .51 for a_, q in zip(x, w)): return 'others'

def st(c):
    n, a, b = re.match(r'^The (.+?): holds ([\d,]+) tonnes, passes on ([\d,]+) tonnes a year$', c).groups(); return n, num(a), num(b)
@solver('C5-03', 'longest stay')
def f(p, ch): return best([a / b for n, a, b in map(st, ch)], True, 0, .15)
@checks('C5-03', 'longest stay')
def f(p, ch, k, s):
    D = {n: (a, b) for n, a, b in map(st, ch)}; a, b, t, n = re.search(r'\$([\d{},]+)/([\d{},]+) = (\d+)\$ years for the (.+?), against', s).groups(); a, b = num(a.replace('{,}', '')), num(b.replace('{,}', ''))
    if n != st(ch[k])[0] or D[n] != (a, b) or abs(float(t) - a / b) > .51: return 'right one'
    t1, n1, t2, n2, t3, n3 = re.search(r'against (\d+) for the (.+?), which holds the most, (\d+) for the (.+?), which passes on the least, and (\d+) for the (.+?), which passes on the most', s).groups()
    if n1 != max(D, key=lambda x: D[x][0]) or n2 != min(D, key=lambda x: D[x][1]) or n3 != max(D, key=lambda x: D[x][1]) or len({n, n1, n2, n3}) != 4: return 'names'
    if any(abs(float(t_) - D[x][0] / D[x][1]) > .51 for t_, x in ((t1, n1), (t2, n2), (t3, n3))): return 'years'

def rs(c): return tuple(num(x) for x in re.match(r'^From ([\d,]+) to ([\d,]+) ppm$', c).groups())
@solver('C5-07', 'strongest rise')
def f(p, ch): return best([5.35 * math.log(b / a) for a, b in map(rs, ch)], True, 0, .1)
@checks('C5-07', 'strongest rise')
def f(p, ch, k, s):
    R = [rs(c) for c in ch]; F = lambda q: 5.35 * math.log(q[1] / q[0]); a, b, q, v = re.search(r'From (\d+) to (\d+) ppm the ratio is \$[^$]* = ([\d.]+)\$, and the forcing \$[^$]* = ([\d.]+)\$', s).groups()
    if (float(a), float(b)) != R[k] or abs(float(q) - float(b) / float(a)) > .0051 or abs(float(v) - F(R[k])) > .03: return 'right one'
    d, f1, f2, f3 = map(float, re.search(r'largest difference, (\d+) ppm, gives ([\d.]+) W/m², the one that ends highest ([\d.]+), and the one that starts lowest ([\d.]+)\.', s).groups())
    w = [max(R, key=lambda q: q[1] - q[0]), max(R, key=lambda q: q[1]), min(R)]
    if w[0][1] - w[0][0] != d or any(q == R[k] for q in w) or len(set(w)) != 3 or any(abs(x - F(q)) > .0051 for x, q in zip((f1, f2, f3), w)): return 'others'

def tr(c): return tuple(num(x) for x in re.match(r'^It climbs (\d+) m along ([\d.]+) cm of a map at 1:([\d,]+)$', c).groups())
@solver('C6-02', 'steepest')
def f(p, ch): return best([a / (b * s / 100) for a, b, s in map(tr, ch)], True, 0, .12)
@checks('C6-02', 'steepest')
def f(p, ch, k, s):
    A = [tr(c) for c in ch]; g = lambda q: 100 * q[0] / (q[1] * q[2] / 100); h, cm, m, pc = re.search(r'climbs (\d+) m along ([\d.]+) cm covers ([\d,]+) m of ground: \$.*? = ([\d.]+)\$ percent', s).groups()
    if (float(h), float(cm)) != A[k][:2] or abs(num(m) - A[k][1] * A[k][2] / 100) > .51 or abs(float(pc) - g(A[k])) > .051: return 'right one'
    a, b, sc, c = re.search(r'greatest climb has ([\d.]+) percent, the one with the shortest line on paper ([\d.]+) percent, and the other one at 1:([\d,]+) has ([\d.]+) percent', s).groups()
    w1, w2 = max(A), min(A, key=lambda q: q[1]); w3 = [q for i, q in enumerate(A) if i != k and q[2] == num(sc)]
    if A[k][2] != num(sc) or len(w3) != 1 or w1 is A[k] or w2 is A[k] or any(abs(float(x) - g(q)) > .051 for x, q in ((a, w1), (b, w2), (c, w3[0]))): return 'others'
    if 'each with its own scale' in p and len({q[2] for q in A}) < 4: return 'the prompt says "each with its own scale", but two maps share 1:%d' % num(sc)

@solver('C6-03', 'level or steep')
def f(p, ch):
    q = re.search(r'have strike (\d+) and dip (\d+) \(dips ([\w-]+)\)', p); s, d = int(q.group(1)), int(q.group(2)); dirs = ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest']
    az = dirs.index(q.group(3)) * 22.5; assert abs((az - (s + 90) + 180) % 360 - 180) <= 11.26, 'dip direction is not to the right of the strike'
    lev = 'most nearly level' in p; assert lev != ('look steepest' in p); B = [int(re.match(r'^The cut along (\d{3})$', c).group(1)) for c in ch]; assert sorted(B) == sorted(int(x) for x in re.findall(r'\b\d{3}\b', re.search(r'along the bearings (.*?)\. All', p).group(1)))
    # apparent dip from the plane: unit vector along the wall, slope = tan(dip) * cos(angle to the dip direction)
    ap = [math.degrees(math.atan(abs(math.tan(math.radians(d)) * math.cos(math.radians(b - s - 90))))) for b in B]
    return best(ap, not lev, 3)
@checks('C6-03', 'level or steep')
def f(p, ch, k, s):
    q = re.search(r'have strike (\d+) and dip (\d+)', p); st_, d = int(q.group(1)), int(q.group(2)); bt = lambda b: (lambda x: min(x, 180 - x))(abs(b - st_) % 180); ap = lambda b: math.degrees(math.atan(math.tan(math.radians(d)) * math.sin(math.radians(bt(b)))))
    c, a, v = re.search(r'The cut along (\d+) makes an angle of (\d+)° .*? apparent dip of (\d+)°', s).groups()
    if ch[k] != 'The cut along ' + c or int(a) != bt(int(c)) or abs(float(v) - ap(int(c))) > .51: return 'right one'
    l = re.search(r'The cuts along (\d+), (\d+) and (\d+) make angles of (\d+)°, (\d+)° and (\d+)° and show (\d+)°, (\d+)° and (\d+)°', s).groups()
    for i in range(3):
        if int(l[3 + i]) != bt(int(l[i])) or abs(float(l[6 + i]) - ap(int(l[i]))) > .51: return 'others'

def bd(c): return tuple(float(x) for x in re.match(r'^The one with a band (\d+) m wide and a dip of (\d+)°$', c).groups())
@solver('C6-05', 'thickest bed')
def f(p, ch): return best([w * math.sin(math.radians(d)) for w, d in map(bd, ch)], True, 0, .12)
@checks('C6-05', 'thickest bed')
def f(p, ch, k, s):
    B = [bd(c) for c in ch]; g = lambda q: q[0] * math.sin(math.radians(q[1])); w, d, t = map(float, re.search(r'gives \$(\d+)\\sin (\d+)\^\\circ = (\d+)\$ m', s).groups())
    if (w, d) != B[k] or abs(t - g(B[k])) > .51: return 'right one'
    a, b, dd, c = map(float, re.search(r'widest band stands for (\d+) m, the steepest bed is (\d+) m thick, and the bed that dips (\d+)° is only (\d+) m thick', s).groups())
    co = max(B, key=lambda q: q[0] * math.cos(math.radians(q[1])))
    if co[1] != dd or [q[1] for q in B].count(dd) != 1 or any(abs(x - g(q)) > .51 for x, q in ((a, max(B)), (b, max(B, key=lambda q: q[1])), (c, co))) or max(B) is B[k] or [q[0] for q in B].count(max(B)[0]) > 1: return 'others'
if __name__ == '__main__': cli()
