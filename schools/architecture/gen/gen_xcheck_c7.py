#!/usr/bin/env python3
"""Independent cross-check of the C7 generators: recompute every num answer, table blank, numeric mc key and
hotspot answer from each item's meta alone (never from the JS) and compare with the dumped item.
Usage: python3 gen_xcheck_c7.py [dump.json]   (make the dump with: node gen_dump.js 300 dump.json ../src/gen/part_c7.js)"""
import sys, json, math, re
sys.path.insert(0, '/home/claude/architecture/src')
import building as bld

PI = math.pi
checked = 0
bad = []


def fail(it, why):
    bad.append('%s seed %s %s: %s' % (it['id'], it.get('seed'), it['meta'].get('kind') if it.get('meta') else '?', why))


# ---------- plain statics (feet, kips) ----------
def reactions(L, loads, a, b):
    """simple supports at a and b; returns RA, RB"""
    tot = sum(l[3] * (l[2] - l[1]) if l[0] == 'w' else l[2] for l in loads)
    mom = sum((l[3] * (l[2] - l[1]) * ((l[1] + l[2]) / 2 - a)) if l[0] == 'w' else l[2] * (l[1] - a) for l in loads)
    RB = mom / (b - a)
    return tot - RB, RB


def moment(x, loads, a, b):
    RA, RB = reactions(None, loads, a, b)
    m = RA * (x - a) if x > a else 0.0
    if x > b:
        m += RB * (x - b)
    for l in loads:
        if l[0] == 'P':
            if l[1] < x:
                m -= l[2] * (x - l[1])
        else:
            hi = min(x, l[2])
            if hi > l[1]:
                m -= l[3] * (hi - l[1]) * (x - (l[1] + hi) / 2)
    return m


def shear(x, loads, a, b):
    RA, RB = reactions(None, loads, a, b)
    v = RA if x > a else 0.0
    if x > b:
        v += RB
    for l in loads:
        if l[0] == 'P':
            if l[1] < x:
                v -= l[2]
        else:
            hi = min(x, l[2])
            if hi > l[1]:
                v -= l[3] * (hi - l[1])
    return v


def mmax(L, loads, a, b, n=40000):
    best, bx = -1e18, 0
    for i in range(n + 1):
        x = L * i / n
        m = moment(x, loads, a, b)
        if m > best:
            best, bx = m, x
    return best, bx


def zero_shear(L, loads, a, b):
    n = 4000
    prev = shear(1e-9, loads, a, b)
    for i in range(1, n + 1):
        x = L * i / n
        v = shear(x - 1e-12 if i == n else x, loads, a, b)
        if prev > 0 >= v:
            lo, hi = L * (i - 1) / n, x
            for _ in range(60):
                mid = (lo + hi) / 2
                if shear(mid, loads, a, b) > 0:
                    lo = mid
                else:
                    hi = mid
            return (lo + hi) / 2
        prev = v
    return None


def num_of(txt):
    return float(re.search(r'-?\d[\d,]*\.?\d*', txt.replace('\u2212', '-')).group(0).replace(',', ''))


def dec_of(txt):
    m = re.search(r'\d+\.(\d+)', txt)
    return len(m.group(1)) if m else 0


# ---------- trusses ----------
LET = 'ABCDEFGHIJKLMNOPQ'


def build_truss(t, n, p, h):
    nodes = {}
    names = []
    for i in range(n + 1):
        nodes[LET[i]] = (i * p, 0.0); names.append(LET[i])
    if t == 'warren':
        for i in range(n):
            nodes[LET[n + 1 + i]] = ((i + 0.5) * p, float(h)); names.append(LET[n + 1 + i])
    else:
        for i in range(n + 1):
            nodes[LET[n + 1 + i]] = (i * p, float(h)); names.append(LET[n + 1 + i])
    T = lambda i: LET[n + 1 + i]
    B = lambda i: LET[i]
    mem = []
    for i in range(n):
        mem.append((B(i), B(i + 1)))
    if t == 'warren':
        for i in range(n - 1):
            mem.append((T(i), T(i + 1)))
        for i in range(n):
            mem.append((B(i), T(i))); mem.append((T(i), B(i + 1)))
    else:
        for i in range(n):
            mem.append((T(i), T(i + 1)))
        for i in range(n + 1):
            mem.append((B(i), T(i)))
        for i in range(n):
            left = i < n / 2
            if t == 'pratt':
                mem.append((T(i), B(i + 1)) if left else (T(i + 1), B(i)))
            else:
                mem.append((B(i), T(i + 1)) if left else (B(i + 1), T(i)))
    return nodes, names, mem


def truss_forces(m):
    nodes, names, mem = build_truss(m['type'], m['n'], m['p'], m['h'])
    loads = {names[k]: (0.0, -float(v)) for k, v in enumerate(m['loads']) if v}
    res = bld.truss(nodes, mem, {names[0]: 'pin', LET[m['n']]: 'roller'}, loads)
    out = {}
    for (a, b) in mem:
        key = a + '-' + b
        f = res['forces'].get(key)
        if f is None:
            f = res['forces'].get(b + '-' + a)
        out[''.join(sorted(a + b))] = f
    return out


# ---------- the per-kind recomputation: returns list of expected values (num/table/mc) or ids (hotspot) ----------
def expected(it):
    m = it['meta']
    k = m['kind']
    cid = it['id']
    D2R = PI / 180
    # ---- C7-01
    if k == 'edge-beam':
        return [(m['D'] + m['L']) * (m['b'] / 2 + m['c']) + m['q'] * m['h']]
    if k == 'column-load':
        f = {'interior': 1, 'edge': 0.5, 'corner': 0.25}[m['pos']]
        return [m['a'] * m['b'] * f * (m['nf'] * (m['Df'] + m['Lf']) + m['Dr'] + m['S']) / 1000]
    if k == 'dead-table':
        ws = [l['w'] for l in m['layers']]
        pcf = [l['pcf'] * l['t'] / 12 for l in m['layers'] if l['t'] is not None]
        giv = [l['w'] for l in m['layers'] if l['t'] is None]
        tot = sum(pcf) + sum(giv)
        return pcf + [tot, tot * m['sp'] / 12]
    if k in ('hot-column', 'hot-girder') and cid == 'C7-01':
        xs, ys, p, nf = m['xs'], m['ys'], m['p'], m['nf']
        half = lambda a, i: ((a[i - 1] if i > 0 else 0) + (a[i] if i < len(a) else 0)) / 2
        best = None
        if k == 'hot-column':
            for j in range(len(ys) + 1):
                for i in range(len(xs) + 1):
                    v = half(xs, i) * half(ys, j) * p * nf / 1000
                    if best is None or v > best[0]:
                        best = (v, 'col-' + 'ABCD'[i] + str(j + 1))
        else:
            for j in range(len(ys) + 1):
                for i in range(len(xs)):
                    v = xs[i] * half(ys, j) * p * nf / 1000
                    if best is None or v > best[0]:
                        best = (v, 'gir-' + str(j + 1) + 'ABCD'[i] + 'ABCD'[i + 1])
        return [best[1]]
    if k == 'mc-reaction' and cid == 'C7-01':
        return [((m['D'] + m['Lv']) * m['s'] + m['wp']) * m['L'] / 2 / 1000]
    # ---- C7-02
    if k in ('resultant', 'components-table'):
        fs = m['forces']
        Rx = sum(f['F'] * math.cos(f['a'] * D2R) for f in fs)
        Ry = sum(f['F'] * math.sin(f['a'] * D2R) for f in fs)
        if k == 'resultant':
            if m['ask'] == 'R':
                return [math.hypot(Rx, Ry)]
            th = math.degrees(math.atan2(Ry, Rx))
            return [th + 360 if th < 0 else th]
        cx = [round(f['F'] * math.cos(f['a'] * D2R) + 0.0, 2) for f in fs]
        cy = [round(f['F'] * math.sin(f['a'] * D2R) + 0.0, 2) for f in fs]
        out = []
        for a, b in zip(cx, cy):
            out += [a, b]
        sx, sy = round(sum(cx), 2), round(sum(cy), 2)
        return out + [sx, sy, math.hypot(sx, sy)]
    if k in ('moment', 'mc-moment'):
        F, a = m['F'], m['a'] * D2R
        return [m['x'] * F * math.sin(a) - m['y'] * F * math.cos(a)]
    if k == 'cables':
        al, be, W = m['al'] * D2R, m['be'] * D2R, m['W']
        # T_A cos al - T_B cos be = 0 ; T_A sin al + T_B sin be = W  (2 x 2 solve, Cramer)
        a11, a12, a21, a22 = math.cos(al), -math.cos(be), math.sin(al), math.sin(be)
        det = a11 * a22 - a12 * a21
        TA = (0 * a22 - a12 * W) / det
        TB = (a11 * W - a21 * 0) / det
        return [TA if m['ask'] == 'A' else TB]
    if k == 'boom':
        th = m['th'] * D2R
        T = m['W'] / math.sin(th)
        C = T * math.cos(th)
        return [T if m['ask'] == 'T' else -C]
    # ---- C7-03
    if k == 'simple-pt':
        RA, RB = reactions(None, m['loads'], 0, m['L'])
        return [RA if m['ask'] == 'A' else RB]
    if k == 'overhang':
        RA, RB = reactions(None, m['loads'], 0, m['bsp'])
        return [RA if m['ask'] == 'A' else RB]
    if k == 'mc-reaction':   # C7-03
        return [reactions(None, m['loads'], 0, m['L'])[1]]
    if k == 'cant-table':
        L, loads = m['L'], m['loads']
        Rv = sum(l[3] * (l[2] - l[1]) if l[0] == 'w' else l[2] for l in loads)
        M0 = sum(l[3] * (l[2] - l[1]) * (l[1] + l[2]) / 2 if l[0] == 'w' else l[2] * l[1] for l in loads)
        xs = L - 4   # section 4 ft from the free end: loads beyond it
        Ms = 0.0
        for l in loads:
            if l[0] == 'P':
                if l[1] > xs:
                    Ms += l[2] * (l[1] - xs)
            else:
                lo = max(l[1], xs)
                if l[2] > lo:
                    Ms += l[3] * (l[2] - lo) * ((lo + l[2]) / 2 - xs)
        return [Rv, M0, Ms]
    if k == 'hot-support':
        best = None
        for i, s in enumerate(m['spans']):
            L, w, a, P = s['L'], s['w'], s['a'], s['P']
            RB = (w * L * L / 2 + P * a) / L
            RA = w * L + P - RB
            for j, v in ((2 * i + 1, RA), (2 * i + 2, RB)):
                if best is None or v > best[0]:
                    best = (v, 's%d' % j)
        return [best[1]]
    # ---- C7-04
    if k in ('sec-member', 'joint', 'mc-chord'):
        return [truss_forces(m)[m['member']]]
    if k == 'truss-table':
        F = truss_forces(m)
        return [F[x] for x in m['members']]
    if k == 'hot-zero':
        F = truss_forces(m)
        return sorted('mem-' + x for x, v in F.items() if abs(v) < 1e-9)
    # ---- C7-05
    if k in ('mmax', 'zero-shear', 'mc-mmax'):
        L = m['L']
        loads = [['w', 0, L, m['w']], ['P', m['a'], m['P']]]
        if k == 'zero-shear':
            return [zero_shear(L, loads, 0, L)]
        return [mmax(L, loads, 0, L)[0]]
    if k == 'vm-table':
        L = m['L']
        loads = [['w', 0, L, m['w']], ['P', m['a'], m['P']]]
        out = []
        for x in m['xs']:
            out += [shear(x, loads, 0, L), moment(x, loads, 0, L)]
        return out
    if k == 'hot-segment':
        mm, x0 = mmax(m['L'], m['loads'], 0, m['L'])
        return ['seg-' + 'ABCDEFGH'[int(x0 / (m['L'] / m['m']) + 1e-9)]]
    if k == 'neg-moment':
        LL = m['bsp'] + m['c']
        loads = [['w', 0, LL, m['w']], ['P', LL, m['P']]]
        x = m['bsp'] if m['ask'] == 'B' else m['bsp'] / 2
        return [moment(x, loads, 0, m['bsp'])]
    # ---- C7-06
    if k in ('centroid', 'S'):
        bu = bld.built_up([tuple(r) for r in m['rects']])
        if k == 'centroid':
            return [bu['y']]
        return [bu['S_top'] if m['side'] == 'top' else bu['S_bottom']]
    if k == 'inertia-table':
        rects = [tuple(r) for r in m['rects']]
        yb = m['yb']
        out, sA, sAy, sAd, sI0 = [], 0, 0, 0, 0
        for b, h, y0 in rects:
            A = b * h; yc = y0 + h / 2; I0 = b * h ** 3 / 12; Ad = A * (yc - yb) ** 2
            out += [A, A * yc, I0, Ad]
            sA += A; sAy += A * yc; sAd += Ad; sI0 += I0
        return out + [sA, sAy, sAd, sI0 + sAd]
    if k == 'mc-flat':
        rt = m['h'] / m['b']
        return [rt ** 2 if m['ask'] == 'I' else rt]
    # ---- C7-07
    if k == 'rod':
        P = m['p'] * m['B'] * m['Lb'] / m['nr'] / 1000
        return [P / (PI * m['dia'] ** 2 / 4)]
    if k == 'bend-wood':
        M = m['w'] * m['L'] ** 2 / 8 * 12
        return [M / (m['b'] * m['h'] ** 2 / 6)]
    if k == 'shear':
        L = m['L']
        loads = [['w', 0, L, m['w']], ['P', m['a'], m['P']]]
        RA, RB = reactions(None, loads, 0, L)
        return [1.5 * max(RA, RB) / (m['b'] * m['h'])]
    if k == 'bend-y':
        return [m['w'] * m['L'] ** 2 / 8 * 12 * m['y'] / m['I']]
    if k == 'mc-bend':
        return [m['w'] * m['L'] ** 2 / 8 * 12 / m['Sx']]
    if k == 'hot-fiber':
        bu = bld.built_up([tuple(r) for r in m['rects']])
        yb, D = bu['y'], bu['depth']
        top_far = (D - yb) > yb
        tens = 'bottom' if m['M'] > 0 else 'top'
        comp = 'top' if m['M'] > 0 else 'bottom'
        tgt = {'tension': tens, 'compression': comp, 'magnitude': 'top' if top_far else 'bottom'}[m['ask']]
        return ['fiber-' + tgt]
    # ---- C7-08
    if k == 'elong':
        return [m['P'] * m['L'] * 12 / (PI * m['dia'] ** 2 / 4 * m['E'])]
    if k == 'strain':
        return [m['P'] / (m['b'] * m['t']) / m['E'] * 1e6]
    if k == 'thermal-free':
        return [m['alpha'] * 1e-6 * m['L'] * 12 * m['dT'] * m['sec']]
    if k == 'thermal-stress':
        s = m['E'] * m['alpha'] * 1e-6 * m['dT']
        return [s * m['A'] if m['ask'] == 'P' else s]
    if k == 'fs-rod':
        return [m['Fy'] / m['FS'] * PI * m['dia'] ** 2 / 4]
    if k == 'fs-beam':
        M = m['Fy'] / m['FS'] * m['S'] / 12
        return [8 * M / m['L'] ** 2]
    if k == 'test-table':
        out, sec = [], []
        for P, e in zip(m['loads'], m['eps']):
            sg = P / m['A']
            es = sg / e * 1000
            out += [sg, es]; sec.append(es)
        return out + [sum(sec) / 4]
    if k == 'mc-compare':
        return [m['EA'] / m['EB']]
    # ---- C7-09
    du = lambda w, L, E, I: 5 * (w / 12) * (L * 12) ** 4 / (384 * E * I)
    dp = lambda P, L, E, I: P * (L * 12) ** 3 / (48 * E * I)
    if k in ('defl-uniform', 'defl-wood', 'mc-limit'):
        I = m['b'] * m['h'] ** 3 / 12 if k == 'defl-wood' else m['I']
        return [du(m['w'], m['L'], m['E'], I)]
    if k == 'defl-point':
        return [dp(m['P'], m['L'], m['E'], m['I'])]
    if k == 'defl-cant':
        Lc = m['Lc'] * 12
        if m['uni']:
            return [(m['w'] / 12) * Lc ** 4 / (8 * m['E'] * m['I'])]
        return [m['P'] * Lc ** 3 / (3 * m['E'] * m['I'])]
    if k == 'req-I':
        return [5 * (m['w'] / 12) * (m['L'] * 12) ** 4 / (384 * m['E'] * (m['L'] * 12 / m['n']))]
    if k == 'super-table':
        a, b = du(m['w'], m['L'], m['E'], m['I']), dp(m['P'], m['L'], m['E'], m['I'])
        lim = m['L'] * 12 / m['n']
        return [a, b, a + b, lim, lim - a - b]
    # ---- C7-10
    pe = lambda E, I, KL: bld.euler_load(E, I, KL, 1.0)
    if k == 'euler':
        return [bld.euler_load(m['E'], m['Iy'], m['L'] * 12, m['K'])]
    if k == 'slender':
        sx = bld.slenderness(m['L'] * 12, m['rx'], m['K'])
        sy = bld.slenderness(m['L'] * 12 * (0.5 if m['braced'] else 1), m['ry'], m['K'])
        return [max(sx, sy)]
    if k == 'slender-table':
        Lx, Ly = m['L'] * 12, m['L'] * 12 * (0.5 if m['braced'] else 1)
        KLx, KLy = m['K'] * Lx, m['K'] * Ly
        Px, Py = pe(m['E'], m['Ix'], KLx), pe(m['E'], m['Iy'], KLy)
        return [KLx, KLx / m['rx'], Px, KLy, KLy / m['ry'], Py, min(Px, Py)]
    if k == 'mc-column':
        Px = bld.euler_load(m['E'], m['Ix'], m['L'] * 12, m['K'])
        Py = bld.euler_load(m['E'], m['Iy'], m['L'] * 6, m['K'])
        return [min(Px, Py)]
    if k == 'hot-column' and cid == 'C7-10':
        best = max(m['cols'], key=lambda c: c['K'] * (c['L'] / 2 if c['brace'] else c['L']))
        i = m['cols'].index(best)
        return ['col-' + 'ABCD'[i]]
    # ---- C7-11
    D, L, S = m.get('D'), m.get('L'), m.get('S')
    if k in ('governing', 'combo-table', 'mc-combo'):
        c = [1.4 * D, 1.2 * D + 1.6 * L + 0.5 * S, 1.2 * D + 1.6 * S + L]
        return c + [max(c)] if k == 'combo-table' else [max(c)]
    if k == 'asd':
        return [max(D + L, D + S, D + 0.75 * L + 0.75 * S) / m['A']]
    if k == 'uplift':
        return [m['W'] - 0.9 * D]
    if k == 'llr':
        return [bld.live_load_reduction(m['L0'], m['KLL'], m['AT'], m['fl'])]
    # ---- C7-12
    if k == 'clear-height':
        return [m['H'] * 12 - m['t'] - m['L'] * 12 / m['ratio'] - m['z']]
    if k == 'joists':
        return [math.ceil(m['W'] * 12 / m['s'] - 1e-9) + 1]
    if k == 'column-area':
        return [m['w'] * m['a'] * m['b'] * m['fl'] / 1000 / m['f']]
    if k == 'depth-table':
        return [r['span'] * 12 / r['ratio'] for r in m['rows']]
    if k == 'beam-depth':
        return [m['L'] * 12 / m['ratio']]
    if k == 'span-mc':
        fit = [s['name'] for s in m['systems'] if s['lo'] <= m['span'] <= s['hi']]
        return fit
    if k == 'hot-bay':
        ds = [b['span'] * 12 / b['ratio'] for b in m['bays']]
        return ['bay-%d' % (ds.index(max(ds)) + 1)]
    raise KeyError('no recomputation for kind ' + str(k) + ' in ' + cid)


def check(it):
    global checked
    exp = expected(it)
    t = it['type']
    m = it['meta']
    k = m['kind']
    if t == 'num':
        tol = float(it['tol'])
        got = float(it['answer'])
        checked += 1
        if abs(exp[0] - got) > tol + 1e-9:
            fail(it, 'num expected %.6g got %s tol %s' % (exp[0], it['answer'], it['tol']))
    elif t == 'table':
        ans, tols = it['answer'], it['tols']
        if len(ans) != len(exp):
            fail(it, 'blank count %d vs %d' % (len(ans), len(exp)))
            return
        for i, (e, a, tl) in enumerate(zip(exp, ans, tols)):
            checked += 1
            if abs(e - float(a)) > float(tl) + 1e-9:
                fail(it, 'blank %d expected %.6g got %s tol %s' % (i, e, a, tl))
    elif t == 'mc':
        right = it['right']
        checked += 1
        if k == 'span-mc':
            if exp != [right] or len(exp) != 1:
                fail(it, 'span fits %s, key %s' % (exp, right))
            return
        v = num_of(right if k != 'mc-limit' else right.split('=')[1])
        dd = dec_of(right if k != 'mc-limit' else right.split('=')[1])
        tolr = 0.5 * 10 ** -dd + 0.0006   # the generator rounds once to 3-4 decimals before the text rounds again
        if abs(exp[0] - v) > tolr:
            fail(it, 'mc key expected %.6g text "%s"' % (exp[0], right))
        if k == 'mc-limit':
            lim = m['L'] * 12 / m['n']
            ok = exp[0] <= lim
            if right.startswith('Passes') != ok:
                fail(it, 'pass/fail text wrong')
    elif t == 'hotspot':
        checked += 1
        if sorted(it['answer']) != sorted(exp):
            fail(it, 'hot answer %s vs recomputed %s' % (it['answer'], exp))
    else:
        fail(it, 'unknown type ' + t)


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/architecture/gen/tmp/c7/dump.json'
    data = json.load(open(path))
    for it in data:
        if not it['id'].startswith('C7-'):
            continue
        it.setdefault('meta', it.get('$m'))
        try:
            check(it)
        except Exception as e:   # a crash in the recomputation counts as a mismatch
            fail(it, 'exception %r' % (e,))
    for b in bad[:30]:
        print('MISMATCH', b)
    print('values checked: %d; mismatches: %d' % (checked, len(bad)))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
