#!/usr/bin/env python3
"""Independent cross-check of the C10 generators (Environmental systems I). Loads a dump made by gen_dump.js and recomputes, from each
item's meta alone, every num answer, every table blank, the value of every numeric mc key and the right region of every hotspot,
with the site's building module (bld) where it has the method and plain Python otherwise.
usage: python3 gen_xcheck_c10.py DUMP.json"""
import json, math, re, sys
sys.path.insert(0, '/home/claude/architecture/src')
import building as bld

DUMP = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/architecture/gen/tmp/c10/dump.json'
items = json.load(open(DUMP))
H = {}          # (generator id, kind) -> function(item) returning {'num': x} | {'table': [..]} | {'mc': x} | {'hot': [ids]} | {'ok': True}
checked = 0
bad = []
skipped = {}

def h(gid, kind):
    def deco(f):
        H[(gid, kind)] = f
        return f
    return deco

def tol_of(it):
    t = str(it.get('tol') if it.get('tol') is not None else '').strip()
    if not t:
        return 0.0
    if t.endswith('%'):
        return float(t[:-1]) / 100 * abs(float(it['answer']))
    return float(t)

def first_number(s):
    m = re.search(r'-?\d[\d,]*\.?\d*', s.replace('\u2212', '-'))
    return float(m.group(0).replace(',', '')) if m else None

def f_to_c(f): return (f - 32) * 5 / 9
def c_to_f(c): return c * 9 / 5 + 32
def rnd(x, d=0):
    k = 10 ** d
    return math.floor(abs(x) * k + 0.5 + 1e-9) / k * (1 if x >= 0 else -1)

# ---------- C10-01 ----------
@h('C10-01', 'hdd-table')
def _(it):
    m = it['meta']; mean = [(a + b) / 2 for a, b in zip(m['hi'], m['lo'])]; hd = [max(0, m['base'] - x) for x in mean]
    out = []
    for a, b in zip(mean, hd):
        out += [a, b]
    return {'table': out + [sum(hd)]}

@h('C10-01', 'annual-gas')
def _(it):
    m = it['meta']; cfm = bld.infiltration_cfm(m['ach'], m['V']); ua = m['UA'] + bld.sensible_air(cfm, 1)
    return {'num': bld.annual_heating_btu(ua, m['hdd'], m['eta']) / 1e5}

@h('C10-01', 'annual-kwh')
def _(it):
    m = it['meta']; cfm = bld.infiltration_cfm(m['ach'], m['V']); ua = m['UA'] + bld.sensible_air(cfm, 1)
    return {'num': bld.annual_heating_btu(ua, m['hdd'], 1.0) / 3412 / m['cop']}

@h('C10-01', 'cdd')
def _(it):
    m = it['meta']
    return {'num': sum(max(0, (a + b) / 2 - m['base']) for a, b in zip(m['hi'], m['lo']))}

@h('C10-01', 'design-mc')
def _(it):
    m = it['meta']; v = m['variant']
    if v == 'heat-severe': exp = min(m['t996'], m['t99'])
    elif v == 'heat-99': exp = m['t99']
    else: exp = m['c04']
    got = first_number(it['right'])
    return {'mc': exp, 'got': got, 'exact': True}

@h('C10-01', 'dd-mc')
def _(it):
    m = it['meta']
    return {'mc': sum(max(0, 65 - t) * d for t, d in zip(m['means'], m['days'])), 'exact': True}

# ---------- C10-02 ----------
def room02(m):
    ta, tout, Ri = m['ta'], m['tout'], m['Ri']
    tg = ta - m['Ug'] * (ta - tout) * Ri; tw = ta - m['Uw'] * (ta - tout) * Ri
    Ahw = m['Wr'] * m['Hr']
    S = [(m['Aw'], tg), (Ahw - m['Aw'], tw), (Ahw + 2 * m['Lr'] * m['Hr'], m['tint']), (m['Lr'] * m['Wr'], m['tfl']), (m['Lr'] * m['Wr'], m['tcl'])]
    mrt = sum(a * t for a, t in S) / sum(a for a, t in S)
    return mrt, (ta + mrt) / 2

@h('C10-02', 'operative')
def _(it):
    return {'num': room02(it['meta'])[1]}

@h('C10-02', 'operative-mc')
def _(it):
    m = it['meta']; mrt, top = room02(m)
    return {'mc': m['ta'] - top}

@h('C10-02', 'mrt-air')
def _(it):
    m = it['meta']; mrt = sum(a * t for a, t in zip(m['areas'], m['temps'])) / sum(m['areas'])
    return {'num': 2 * m['to'] - mrt}

@h('C10-02', 'rh')
def _(it):
    m = it['meta']
    return {'num': 100 * m['p2'] / m['p1'] if m['variant'] == 'dew' else m['rho'] * m['p1'] / m['p2']}

def zone_pts(m):
    z = m['zone']; return z, m['pts'], m['ids']

@h('C10-02', 'hot-in')
def _(it):
    z, pts, ids = zone_pts(it['meta'])
    ins = [i for i, (t, rh) in zip(ids, pts) if z['tlo'] <= t <= z['thi'] and z['rlo'] <= rh <= z['rhi']]
    return {'hot': ins}

@h('C10-02', 'hot-out')
def _(it):
    z, pts, ids = zone_pts(it['meta'])
    ex = [max(0, z['tlo'] - t, t - z['thi']) + max(0, z['rlo'] - rh, rh - z['rhi']) / 2 for t, rh in pts]
    return {'hot': [ids[ex.index(max(ex))]]}

# ---------- driver ----------
def report(it, msg):
    bad.append((it['id'], it['seed'], (it.get('meta') or {}).get('kind'), msg))

for it in items:
    kind = (it.get('meta') or {}).get('kind')
    f = H.get((it['id'], kind))
    if f is None:
        skipped[(it['id'], kind)] = skipped.get((it['id'], kind), 0) + 1
        continue
    try:
        res = f(it)
    except Exception as e:                                  # a crash is a mismatch
        report(it, 'handler crashed: %r' % (e,))
        continue
    t = it['type']
    if t == 'num':
        want, got, tol = res['num'], float(it['answer']), tol_of(it)
        checked += 1
        if abs(want - got) > tol + 1e-9:
            report(it, 'num: key %s, recomputed %.6f (tolerance %s)' % (it['answer'], want, tol))
    elif t == 'table':
        want, got, tols = res['table'], it['answer'], it['tols']
        if len(want) != len(got):
            report(it, 'table: %d blanks, recomputed %d' % (len(got), len(want)))
            continue
        for k, (a, b, tl) in enumerate(zip(want, got, tols)):
            checked += 1
            if abs(a - float(b)) > tl + 1e-9:
                report(it, 'table blank %d: key %s, recomputed %.6f (tolerance %s)' % (k, b, a, tl))
    elif t == 'mc':
        checked += 1
        want = res['mc']
        got = res.get('got') if res.get('got') is not None else first_number(it['right'])
        if want is None:                                    # conceptual item: the handler checks the choice itself
            if not res.get('ok', False):
                report(it, 'mc: the right choice is not the recomputed one: %r' % it['right'])
        else:
            slack = 0.5 if res.get('exact') else max(0.006 * abs(want), 0.051)
            if got is None or abs(want - got) > slack:
                report(it, 'mc: key %r, recomputed %.4f' % (it['right'], want))
    elif t == 'hotspot':
        checked += 1
        if sorted(res['hot']) != sorted(it['answer']):
            report(it, 'hotspot: key %s, recomputed %s' % (it['answer'], res['hot']))
    else:
        report(it, 'unknown type ' + t)

print('items:', len(items), '| values checked:', checked)
for k, n in sorted(skipped.items(), key=str):
    print('  no recomputation written for', k, n, 'items')
for b in bad[:60]:
    print('MISMATCH', *b)
print('%d mismatches' % len(bad))
sys.exit(1 if bad else 0)

# ---------- driver ----------
def report(it, msg):
    bad.append((it['id'], it['seed'], (it.get('meta') or {}).get('kind'), msg))

for it in items:
    kind = (it.get('meta') or {}).get('kind')
    f = H.get((it['id'], kind))
    if f is None:
        skipped[(it['id'], kind)] = skipped.get((it['id'], kind), 0) + 1
        continue
    try:
        res = f(it)
    except Exception as e:                                  # a crash is a mismatch
        report(it, 'handler crashed: %r' % (e,))
        continue
    t = it['type']
    if t == 'num':
        want, got, tol = res['num'], float(it['answer']), tol_of(it)
        checked += 1
        if abs(want - got) > tol + 1e-9:
            report(it, 'num: key %s, recomputed %.6f (tolerance %s)' % (it['answer'], want, tol))
    elif t == 'table':
        want, got, tols = res['table'], it['answer'], it['tols']
        if len(want) != len(got):
            report(it, 'table: %d blanks, recomputed %d' % (len(got), len(want)))
            continue
        for k, (a, b, tl) in enumerate(zip(want, got, tols)):
            checked += 1
            if abs(a - float(b)) > tl + 1e-9:
                report(it, 'table blank %d: key %s, recomputed %.6f (tolerance %s)' % (k, b, a, tl))
    elif t == 'mc':
        checked += 1
        want = res['mc']
        got = res.get('got') if res.get('got') is not None else first_number(it['right'])
        if want is None:                                    # conceptual item: the handler checks the choice itself
            if not res.get('ok', False):
                report(it, 'mc: the right choice is not the recomputed one: %r' % it['right'])
        else:
            slack = 0.5 if res.get('exact') else max(0.006 * abs(want), 0.051)
            if got is None or abs(want - got) > slack:
                report(it, 'mc: key %r, recomputed %.4f' % (it['right'], want))
    elif t == 'hotspot':
        checked += 1
        if sorted(res['hot']) != sorted(it['answer']):
            report(it, 'hotspot: key %s, recomputed %s' % (it['answer'], res['hot']))
    else:
        report(it, 'unknown type ' + t)

print('items:', len(items), '| values checked:', checked)
for k, n in sorted(skipped.items(), key=str):
    print('  no recomputation written for', k, n, 'items')
for b in bad[:60]:
    print('MISMATCH', *b)
print('%d mismatches' % len(bad))
sys.exit(1 if bad else 0)
