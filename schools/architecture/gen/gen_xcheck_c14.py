#!/usr/bin/env python3
"""Independent cross-check for the C14 generators.

Loads a gen_dump.js dump, recomputes every answer from item['meta'] alone (plain Python plus the
building module where it has the method) and compares: num answers, every table blank, every
numeric / categorical mc key and every hotspot answer region.
usage: python3 gen_xcheck_c14.py [dump.json]
"""
import sys, json, math, collections
sys.path.insert(0, '/home/claude/architecture/src')
import building as bld

DUMP = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/architecture/gen/tmp/c14/dump.json'
items = json.load(open(DUMP))
items = [it for it in items if it['id'].startswith('C14-')]

EPS = 1e-9
def rnd(x, d=0):
    f = 10 ** d
    return math.floor(x * f + 0.5 + 1e-9) / f
def up(x): return math.ceil(x - 1e-9)
def dn(x): return math.floor(x + 1e-9)
def fmtc(x): return '{:,}'.format(int(rnd(x)))
def g(v): return '{:g}'.format(v)

checked = collections.Counter()      # values compared, by generator
skipped = collections.Counter()      # items whose key is conceptual (only checked as a listed choice)
bad = []

def fail(it, what, exp, got):
    bad.append('%s seed %s kind %s: %s expected %r got %r' % (it['id'], it['seed'], it['meta']['kind'], what, exp, got))

def same(a, b, tol=1e-6):
    try:
        return abs(float(a) - float(b)) <= tol
    except Exception:
        return a == b

def want_num(it, exp):
    got = it['answer']
    checked[it['id']] += 1
    if not same(got, exp):
        fail(it, 'num', exp, got)

def want_table(it, exp):
    got = it['answer']
    # blanks must be numbered in reading order in the grid
    idx = [c['blank'] for row in it['grid'] for c in row if isinstance(c, dict) and 'blank' in c]
    if idx != list(range(len(idx))):
        fail(it, 'blank order', list(range(len(idx))), idx)
    if len(exp) != len(got):
        fail(it, 'blank count', len(exp), len(got)); return
    for k, (e, a) in enumerate(zip(exp, got)):
        checked[it['id']] += 1
        if not same(a, e):
            fail(it, 'blank %d' % k, e, a)

def want_mc(it, exp):
    checked[it['id']] += 1
    if it['right'] != exp:
        fail(it, 'mc key', exp, it['right'])
    if it['choices'].count(it['right']) != 1 or len(it['choices']) != 4:
        fail(it, 'mc choices', 4, it['choices'])

def want_hot(it, exp):
    checked[it['id']] += 1
    if it['answer'] != [exp]:
        fail(it, 'hot region', [exp], it['answer'])
    ids = [s.get('id') for s in it['drawing']['shapes']] if isinstance(it.get('drawing'), dict) else None
    if ids is not None and exp not in ids:
        fail(it, 'region not drawn', exp, ids)

def only_listed(it):
    skipped[it['id']] += 1
    if it['right'] not in it['choices'] or len(it['choices']) != 4:
        fail(it, 'mc key not among 4 choices', it['right'], it['choices'])

# ---------------- shared tables (copied from the lessons, not from the JS) ----------------
SEP = {'AB': 2, 'AF': 3, 'AM': 2, 'AR': 2, 'AS': 3, 'BF': 2, 'BM': 1, 'BR': 2, 'BS': 1, 'FM': 2, 'FR': 3, 'FS': 1, 'MR': 2, 'MS': 1, 'RS': 3}
def sep(a, b, spr):
    if a == b: return 0
    v = SEP[''.join(sorted([a, b]))]
    return max(1, v - 1) if spr else v
def door_rating(wall, cat):
    if wall >= 3: return 3
    if wall >= 2: return 1.5
    if wall >= 1: return 1 if cat == 'exit' else 0.75
    return 0
RT = {'I-A': [3, 3, 2, 1.5], 'I-B': [2, 2, 2, 1], 'II-A': [1, 1, 1, 1], 'II-B': [0, 0, 0, 0], 'III-A': [1, 2, 1, 1], 'III-B': [0, 2, 0, 0], 'V-A': [1, 1, 1, 1], 'V-B': [0, 0, 0, 0]}
def exits_req(n): return 1 if n <= 49 else 2 if n <= 500 else 3 if n <= 1000 else 4
def occ(area, f): return bld.occupant_load(area, f)
def park(n):
    for lim, v in [(25, 1), (50, 2), (75, 3), (100, 4), (150, 5), (200, 6), (300, 7), (400, 8), (500, 9)]:
        if n <= lim: return v
    return 9 + up((n - 500) / 100)
def ramp_text(n, rise):
    return '%d runs, each rising %.1f in. at a slope of 1:12 and %.1f ft long, with %d %s between them' % (n, rise, rise, n - 1, 'landing' if n == 2 else 'landings')

PARTS = {'an enclosed exit stair with rated walls': 'Exit', 'a corridor that leads from a classroom door to an exit stair': 'Exit access',
         'an aisle between desks in an open office': 'Exit access', 'an exterior exit door at the level of discharge': 'Exit',
         'a fenced yard that leads from an exit door to the street': 'Exit discharge',
         'a rated exit passageway that leads from an exit stair to the building\u2019s exterior door': 'Exit',
         'the walk that leads from the building\u2019s exterior exit door to the public street': 'Exit discharge',
         'the open floor and the room doors that lead occupants to a corridor': 'Exit access'}

# ---------------- per generator ----------------
def c01(it):
    m = it['meta']; k = m['kind']
    if k == 'edition':
        ed1, d1, d2, d3, c = m['ed1'], m['d1'], m['d2'], m['d3'], m['c']
        if c < d2: ed, n = ed1, 1
        elif c < d3: ed, n = ed1, 2
        else: ed, n = ed1 + 3, 3
        want_mc(it, 'the %d edition with local Amendment Set %d' % (ed, n))
    elif k == 'timeline':
        wk = m['C0'] + m['R1'] + (m['n'] - 1) * (m['A'] + m['R2']) + m['I']
        want_num(it, rnd(wk * 7 / 5) if m['cal'] else wk)
    elif k == 'fee':
        V = m['V']
        u1 = up((min(V, 2000000) - 500000) / 1000)
        u2 = up((V - 2000000) / 1000) if V > 2000000 else 0
        permit = m['F1'] + u1 * m['r1'] + u2 * m['r2']
        want_num(it, rnd(permit + 0.6 * permit + max(0, m['n'] - 2) * m['fr']))
    else:
        only_listed(it)

def c02(it):
    m = it['meta']; k = m['kind']
    if k == 'accessory':
        A = m['a1'] * m['b1'] + m['a2'] * m['b2']; lim = 0.1 * A
        want_num(it, rnd(lim) if m['askMax'] else rnd(abs(m['rm'] - lim)))
    elif k == 'mixed':
        ar, al = m['areas'], m['allow']; tot = sum(ar)
        sh = [rnd(100 * a / tot, 2) for a in ar]; ra = [rnd(a / b, 2) for a, b in zip(ar, al)]
        s = rnd(sum(ra), 2)
        exp = []
        for i in range(3): exp += [sh[i], ra[i]]
        exp += [tot, s, 1 if s <= 1 else 0]
        want_table(it, exp)
    elif k == 'hot-uses':
        ask = m['ask']; hit = [u['room'] for u in m['uses'] if u['g'] == ask]
        if len(hit) != 1: fail(it, 'group unique', 1, hit)
        want_hot(it, hit[0])
    else:
        only_listed(it)

def c03(it):
    m = it['meta']; k = m['kind']
    if k in ('rating', 'schedule'):
        row = RT[m['type']]
        if row != m['row']: fail(it, 'row', RT[m['type']], m['row'])
        def req(i):
            if not m['spr']: return row[i]
            if i == 2: return max(m['minF'], row[i] - m['redF'])
            if i == 3: return max(0, row[i] - m['redR'])
            return row[i]
        if k == 'rating': want_num(it, req(m['k']))
        else:
            r4 = [req(i) for i in range(4)]
            want_table(it, r4 + [max(r4), sum(1 for x in r4 if x >= 1)])
    elif k == 'least':
        d = m['design']
        for j, t in enumerate(m['types']):
            if d[0] <= m['H'][j] and d[1] <= m['S'][j] and d[2] <= m['A'][j]:
                want_mc(it, 'Type ' + t); break
        else: fail(it, 'no type fits', None, d)
    else:
        rt = m['ratings']; mx = max(rt.values()); top = [e for e in rt if rt[e] == mx]
        if len(top) != 1: fail(it, 'tie', 1, top)
        want_hot(it, top[0])

def c04(it):
    m = it['meta']; k = m['kind']
    if k == 'stories':
        S, H, h1, hf = m['S'], m['H'], m['h1'], m['hf']
        want_num(it, min(S + 1, 1 + dn((H + 20 - h1) / hf)))
    elif k == 'area':
        sd = m['sides']; P = 2 * (m['L'] + m['W'])
        qual = [n for n in sd if sd[n]['w'] >= 20]
        F = sum(sd[n]['len'] for n in qual)
        Wav = sum(sd[n]['len'] * min(sd[n]['w'], 30) for n in qual) / F
        fp = rnd(F / P, 3); Wr = rnd(Wav, 3); If = rnd((fp - 0.25) * Wr / 30, 3)
        Aa = rnd(m['At'] * (1 + If + m['Is']))
        want_table(it, [P, F, fp, Wr, If, Aa, 1 if m['a'] <= Aa else 0])
    elif k == 'type':
        spr = m['spr']; Is = 2 if spr else 0
        for j, t in enumerate(m['types']):
            AH = m['H'][j] + (20 if spr else 0); AS = m['S'][j] + (1 if spr else 0); AA = m['A'][j] * (1 + m['If'] + Is)
            d = m['design']
            if d[0] <= AH and d[1] <= AS and d[2] <= AA:
                want_mc(it, 'Type ' + t); break
        else: fail(it, 'no type fits', None, m['design'])
    else:
        w = [n for n in m['widths'] if m['widths'][n] >= 20]
        if len(w) != 1: fail(it, 'frontage unique', 1, w)
        want_hot(it, w[0] + '-side')

def c05(it):
    m = it['meta']; k = m['kind']
    def load(gross, ded, f, basis):
        return occ(gross - ded if basis == 'net' else gross, f)
    if k == 'floor':
        exp = []; tot = 0
        for q in m['rooms']:
            used = q['gross'] - q['ded'] if q['basis'] == 'net' else q['gross']
            l = occ(used, q['f']); exp += [used, l]; tot += l
        want_table(it, exp + [tot])
    elif k == 'net':
        net = m['a'] * m['b'] - (m['sa'] * m['sb'] + m['cn'] * m['ca'] * m['cb'])
        want_num(it, occ(net, m['f']))
    elif k == 'twouse':
        want_num(it, max(load(m['gross'], m['ded'], u['f'], u['basis']) for u in m['uses']))
    elif k == 'seats':
        want_num(it, m['N'] + m['w'] + occ(m['As'], m['fs']))
    elif k == 'errors':
        used = m['gross'] - m['ded'] if m['basis'] == 'net' else m['gross']
        want_mc(it, '%d occupants' % occ(used, m['f']))
    else:
        loads = [load(q['gross'], q['ded'], q['f'], q['basis']) for q in m['rooms']]
        want_hot(it, m['rooms'][loads.index(max(loads))]['id'])

def c06(it):
    m = it['meta']; k = m['kind']
    if k == 'exits':
        want_num(it, exits_req(sum(occ(q['a'], q['f']) for q in m['rooms'])))
    elif k == 'width':
        want_num(it, rnd(max(bld.egress_width(m['N'], 0.3) / m['ns'], 44), 1))
    elif k == 'doors':
        want_num(it, max(2, up(bld.egress_width(m['N'], 0.2) / m['cw'])))
    elif k == 'sep':
        D = math.hypot(m['L'], m['W']); req = D / (3 if m['spr'] else 2)
        if m['mode'] == 'min': want_num(it, rnd(req))
        else: want_num(it, rnd(math.hypot(m['x2'], m['W'] - m['y1']) - req))
    elif k == 'travel':
        lim = 300 if m['spr'] else 200
        want_num(it, rnd(lim - (math.hypot(m['ex'], m['ey']) + m['c1'] + m['c2'])))
    elif k == 'widthmc':
        want_mc(it, '%.1f in.' % rnd(max(bld.egress_width(m['N'], 0.3) / m['ns'], 44), 1))
    elif k == 'parts':
        want_mc(it, PARTS[m['element']])
    else:
        D = math.hypot(m['L'], m['W']); req = D / (3 if m['spr'] else 2)
        good = [i for i, c in enumerate(m['cands']) if math.hypot(c[0], c[1] - m['y1']) >= req]
        if len(good) != 1: fail(it, 'separation unique', 1, good)
        want_hot(it, 'exit-' + 'abcde'[good[0]])

def c07(it):
    m = it['meta']; k = m['kind']
    if k == 'sep':
        want_num(it, max(sep(m['g'][0], m['g'][1], m['spr']), m['tf']))
    elif k == 'openings':
        lim = 0.25 * m['L'] * m['H']; used = m['nd'] * 21 + m['nw'] * m['wa'][0] * m['wa'][1]
        want_num(it, dn((lim - used) / 21))
    elif k == 'door':
        if m['stair'] and m['wall'] not in (1, 2): fail(it, 'stair wall', '1 or 2', m['wall'])
        want_mc(it, g(door_rating(m['wall'], m['cat'])) + ' h')
    elif k == 'schedule':
        exp = []
        for q in m['rows']:
            t, n, gg = q['t'], q['n'], q['g']
            wall = {'stair': 2 if n >= 4 else 1, 'corr': 0 if m['spr'] else 1, 'occ': sep(gg[0], gg[1], m['spr']), 'tenant': 1, 'fire': 3}[t]
            exp += [wall, door_rating(wall, 'exit' if t == 'stair' else 'other')]
        want_table(it, exp)
    else:
        mx = [sep(m['groups'][w['a']], m['groups'][w['b']], m['spr']) for w in m['walls']]
        top = [i for i, v in enumerate(mx) if v == max(mx)]
        if len(top) != 1: fail(it, 'wall tie', 1, top)
        want_hot(it, m['walls'][top[0]]['id'])

def c08(it):
    m = it['meta']; k = m['kind']
    if k == 'margin':
        P = 2 * (m['L'] + m['W']); If = (m['F'] / P - 0.25) * m['Wq'] / 30
        want_num(it, rnd(m['At'] * (1 + If + 2) - m['a']))
    elif k == 'sepdiff':
        D = math.hypot(m['L'], m['W']); want_num(it, rnd(D / 2 - D / 3))
    elif k == 'heads':
        S, C, L, W = m['S'], m['C'], m['L'], m['W']; best = None
        for nx in range(1, 100):
            for ny in range(1, 100):
                if L / nx <= S and W / ny <= S and (L / nx) * (W / ny) <= C and (best is None or nx * ny < best): best = nx * ny
        want_num(it, best)
    elif k == 'compare':
        D = math.hypot(m['L'], m['W']); At, If = m['At'], m['If']
        want_table(it, [m['H'] + 20, m['S'] + 1, rnd(At * (1 + If)), rnd(At * (1 + If + 2)), 1 if m['X'] <= 200 else 0, 1 if m['X'] <= 300 else 0, rnd(D / 2, 1), rnd(D / 3, 1)])
    else:
        only_listed(it)

def c09(it):
    m = it['meta']; k = m['kind']
    if k == 'percent':
        want_num(it, rnd(bld.slope_percent(abs(m['e2'] - m['e1']), m['L']), 1))
    elif k == 'ratio':
        want_num(it, rnd(m['L'] / abs(m['e2'] - m['e1']), 1))
    elif k == 'cross':
        want_num(it, rnd(m['d'] - m['w'] * 12 / 48, 2))
    elif k == 'door':
        want_num(it, rnd(min(x - m['t'] for x in m['ds']) - 32, 2))
    elif k == 'classify':
        rise = abs(m['e2'] - m['e1']); pct = bld.slope_percent(rise, m['L'])
        phr = 'a walking surface with no ramp requirements' if pct <= 5 else 'a ramp, which must meet the ramp provisions' if pct <= 100 / 12 + 1e-12 else 'too steep: steeper than the 1:12 maximum for a ramp'
        want_mc(it, '%.1f%% (1:%.1f), %s' % (rnd(pct, 1), rnd(m['L'] / rise, 1), phr))
    else:
        sl = [100 * abs(s['e2'] - s['e1']) / s['L'] for s in m['segs']]
        if m['ask'] == 'ramp': hit = [i for i, p in enumerate(sl) if 5 < p <= 100 / 12]
        else: hit = [i for i, p in enumerate(sl) if p > 100 / 12]
        if len(hit) != 1: fail(it, 'segment unique', 1, hit)
        want_hot(it, 'seg-%d' % (hit[0] + 1))

def c10(it):
    m = it['meta']; k = m['kind']
    if k == 'ramp':
        n = bld.ramp_runs(m['H'])[0]
        want_num(it, rnd(m['H'] + 5 * (n - 1) + (10 if m['ends'] else 0), 1))
    elif k == 'parking':
        want_num(it, up(park(m['N1']) / m['k']) + up(park(m['N2']) / m['k']))
    elif k == 'stall':
        want_num(it, rnd((96 * m['n'] + 60 * up(m['n'] / 2)) / 12, 1))
    elif k == 'wc':
        c = m['a'] + m['B'] / 2
        want_num(it, rnd(16 - c if c < 16 else c - 18 if c > 18 else 0, 1))
    elif k == 'layout':
        n, rise, run, land = bld.ramp_runs(m['H'])
        if land != n - 1: fail(it, 'landings', n - 1, land)
        want_mc(it, ramp_text(n, rise))
    else:
        v = m['val']
        ok = {'wc': 16 <= v['wc'] <= 18, 'turn': v['turn'] >= 60, 'door': v['door'] >= 32, 'disp': 15 <= v['disp'] <= 48, 'lav': v['lav'][0] >= 30 and v['lav'][1] >= 48}
        badk = [e for e in ok if not ok[e]]
        if len(badk) != 1: fail(it, 'one element fails', 1, badk)
        want_hot(it, badk[0])

def c11(it):
    m = it['meta']; k = m['kind']
    if k == 'fixtures':
        N = m['N']; p = up(N / 2)
        wc = up(p / 25) if p <= 50 else 2 + up((p - 50) / 50)
        lv = up(p / 40) if p <= 80 else 2 + up((p - 80) / 80)
        want_table(it, [p, wc, 2 * wc, lv, 2 * lv, up(N / 100)])
    elif k == 'far':
        want_num(it, rnd(m['far'] * m['W'] * m['D'] - m['ex']))
    elif k == 'cover':
        A = m['W'] * m['D']; fp = m['cov'] * A
        want_num(it, dn(bld.far(m['far'] * A, A) * A / fp))
    elif k == 'buildable':
        B = bld.buildable_area(m['W'], m['D'], m['f'], m['r'], m['s']); C = m['cov'] * m['W'] * m['D']
        want_num(it, rnd(min(B, C)))
    elif k == 'govern':
        A = m['W'] * m['D']
        B = bld.buildable_area(m['W'], m['D'], m['f'], m['r'], m['s']); C = m['cov'] * A; F = m['far'] * A / m['stor']
        want_mc(it, fmtc(min(B, C, F)) + ' ft\u00b2')
    else:
        sb, W, D, geo = m['sb'], m['W'], m['D'], m['geo']
        dist = {'porch': geo['porch'][1], 'main': geo['main'][0], 'wing': W - geo['wing'][2], 'addition': D - geo['addition'][3]}
        need = {'porch': sb['front'], 'main': sb['side'], 'wing': sb['side'], 'addition': sb['rear']}
        for p in dist:
            if dist[p] != m['dist'][p]: fail(it, 'geometry vs written distance ' + p, m['dist'][p], dist[p])
        viol = [p for p in dist if dist[p] < need[p]]
        if len(viol) != 1: fail(it, 'violator unique', 1, viol)
        want_hot(it, m['ids'][viol[0]])

def c12(it):
    m = it['meta']; k = m['kind']
    def analysis(m):
        A, spr = m['A'], m['spr']
        N = occ(A, 150); exr = exits_req(N)
        wreq = max(0.3 * N / m['ep'], 44)
        D = math.hypot(m['L'], m['W']); sreq = D / (3 if spr else 2); lim = 300 if spr else 200
        return N, exr, wreq, sreq, lim, [1 if m['ep'] >= exr else 0, 1 if m['wp'] >= wreq else 0, 1 if m['t'] <= lim else 0, 1 if m['sp'] >= sreq else 0]
    if k == 'analysis':
        N, exr, wreq, sreq, lim, f = analysis(m)
        want_table(it, [N, exr, f[0], rnd(wreq, 1), f[1], f[2], rnd(sreq, 1), f[3]])
    elif k == 'fix':
        m = dict(m, spr=' not sprinklered throughout' not in it['prompt'])   # the sprinkler status is stated in the prompt
        N, exr, wreq, sreq, lim, f = analysis(m)
        if f.count(0) != 1: fail(it, 'exactly one check fails', 1, f)
        failed = ['exits', 'width', 'travel', 'sep'][f.index(0)] if 0 in f else None
        checked[it['id']] += 1
        if failed != m['fail']: fail(it, 'failed check', failed, m['fail'])
        only_listed(it)
    elif k == 'deadend':
        want_num(it, m['a'] - m['b'] - (50 if m['spr'] else 20))
    else:
        over = [i for i, l in enumerate(m['lens']) if l > m['lim']]
        if len(over) != 1: fail(it, 'dead end unique', 1, over)
        want_hot(it, 'branch-%d' % (over[0] + 1))

DISPATCH = {'C14-%02d' % i: f for i, f in enumerate([c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12], 1)}
kinds = collections.defaultdict(set)
for it in items:
    kinds[it['id']].add(it['meta']['kind'])
    try:
        DISPATCH[it['id']](it)
    except Exception as e:  # a crash is a mismatch too
        bad.append('%s seed %s kind %s: crashed %r' % (it['id'], it['seed'], it['meta']['kind'], e))

# every item must have been touched by something
n_items = len(items)
total = sum(checked.values())
print('items: %d, generators: %d, kinds: %d' % (n_items, len(kinds), sum(len(v) for v in kinds.values())))
print('values checked: %d (num/table/mc/hotspot); conceptual mc keys only checked as one of 4 choices: %d' % (total, sum(skipped.values())))
for i in sorted(checked): print('  %s: %d values' % (i, checked[i]))
for b in bad[:30]: print('MISMATCH', b)
print('mismatches: %d' % len(bad))
sys.exit(1 if bad else 0)
