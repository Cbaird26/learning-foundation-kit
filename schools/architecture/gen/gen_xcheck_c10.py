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

# ---------- C10-03 ----------
@h('C10-03', 'conduction')
def _(it):
    m = it['meta']; net = m['w'] * m['h'] - sum(a * b for a, b in m['openings'])
    return {'num': m['k'] * net * (m['ti'] - m['to']) / m['L']}

@h('C10-03', 'interface')
def _(it):
    m = it['meta']; R1, R2 = m['L1'] / m['k1'], m['L2'] / m['k2']
    t = bld.temperature_profile([R1, R2], m['ti'], m['to'])
    return {'num': t[1]}

@h('C10-03', 'combined')
def _(it):
    m = it['meta']
    return {'num': m['A'] * (m['hc'] * (m['ta'] - m['ts']) + m['hr'] * (m['tr'] - m['ts']))}

@h('C10-03', 'layers-table')
def _(it):
    m = it['meta']; Rs = [round(t / k + 1e-9, 2) for t, k in zip(m['th'], m['k'])]; tot = sum(Rs) + sum(m['films'])
    return {'table': Rs + [tot, (m['ti'] - m['to']) / round(tot + 1e-9, 2)]}

@h('C10-03', 'mode-mc')
def _(it):
    kw = {'radiation': 'radiat|emissiv', 'conduction': 'conduct', 'convection': 'convect|air film|rises'}[it['meta']['mode']]
    return {'mc': None, 'ok': re.search(kw, it['right'].lower()) is not None}

@h('C10-03', 'share-mc')
def _(it):
    m = it['meta']; qc = m['hc'] * (m['ta'] - m['ts']); qr = m['hr'] * (m['tr'] - m['ts'])
    return {'mc': 100 * qr / (qc + qr)}

# ---------- C10-04 ----------
@h('C10-04', 'wall-table')
def _(it):
    m = it['meta']; Rs = [0.68]; blanks = []
    for l in m['layers']:
        if 't' in l:
            R = round(l['t'] * l['rin'] + 1e-9, 3); blanks.append(R); Rs.append(R)
        else:
            Rs.append(l['R'])
    Rs.append(0.17); tot = round(sum(Rs) + 1e-9, 3)
    return {'table': blanks + [tot, 1 / tot]}

def reff04(d, Rn, f, Rc):
    base = 0.68 + 0.45 + 0.62 + 0.14 + 0.17 + Rc
    U = bld.parallel_path_u([(1 - f, [base, Rn]), (f, [base, 1.25 * d])])
    return 1 / U

@h('C10-04', 'parallel')
def _(it):
    m = it['meta']; return {'num': reff04(m['d'], m['Rn'], m['f'], m['Rc'])}

@h('C10-04', 'percent-nominal')
def _(it):
    m = it['meta']; return {'num': 100 * reff04(m['d'], m['Rn'], m['f'], 0) / m['Rn']}

@h('C10-04', 'cont-gain')
def _(it):
    m = it['meta']; return {'num': reff04(m['d'], m['Rn'], m['f'], m['Rc']) - reff04(m['d'], m['Rn'], m['f'], 0)}

@h('C10-04', 'series-mc')
def _(it):
    m = it['meta']; return {'mc': bld.u_factor(m['R'] + m['films'])}

@h('C10-04', 'hot-bridge')
def _(it):
    m = it['meta']; ids, ks = m['ids'], m['ks']
    # the bridge is the lettered element that crosses the insulation: the one with the largest conductivity (the layers are in series)
    return {'hot': [ids[ks.index(max(k for k in ks if k is not None))]]}

@h('C10-04', 'hot-mostR')
def _(it):
    m = it['meta']; return {'hot': [m['ids'][m['R'].index(max(m['R']))]]}

# ---------- C10-05 ----------
def house05(m):
    gross = 2 * (m['L'] + m['W']) * m['H']; Awin = m['nw'] * m['aw']; Adoor = m['nd'] * m['ad']; Anet = gross - Awin - Adoor
    P = 2 * (m['L'] + m['W']); Af = m['L'] * m['W']; V = Af * m['H']; dT = m['ti'] - m['to']
    comps = [(m['Uw'], Anet), (m['Ug'], Awin), (m['Ud'], Adoor), (m['Ur'], Af), (m['F'], P)]
    return dict(gross=gross, Awin=Awin, Adoor=Adoor, Anet=Anet, P=P, Af=Af, V=V, dT=dT, comps=comps)

@h('C10-05', 'env-table')
def _(it):
    m = it['meta']; x = house05(m)
    uas = [round(u * a + 1e-9, 1) for u, a in x['comps']]; tot = round(sum(uas) + 1e-9, 1)
    return {'table': [x['Anet'], uas[0], uas[1], uas[2], uas[3], uas[4], tot, tot * x['dT']]}

@h('C10-05', 'infiltration')
def _(it):
    m = it['meta']; x = house05(m)
    return {'num': bld.sensible_air(bld.infiltration_cfm(m['ach'], x['V']), x['dT'])}

@h('C10-05', 'ventilation')
def _(it):
    m = it['meta']; cfm = m['Rp'] * m['occ'] + m['Ra'] * m['Af']
    return {'num': bld.sensible_air(cfm, m['ti'] - m['to']) * (1 - m['eps'])}

@h('C10-05', 'total-design')
def _(it):
    m = it['meta']; x = house05(m); cfmv = m['Rp'] * m['occ'] + m['Ra'] * m['AfV']
    return {'num': (bld.ua_total(x['comps']) + bld.sensible_air(bld.infiltration_cfm(m['ach'], x['V']), 1)) * x['dT'] + bld.sensible_air(cfmv, x['dT']) * (1 - m['eps'])}

@h('C10-05', 'total-mc')
def _(it):
    m = it['meta']; x = house05(m)
    return {'mc': (bld.ua_total(x['comps']) + bld.sensible_air(bld.infiltration_cfm(m['ach'], x['V']), 1)) * x['dT'], 'slack': 50.1}

# ---------- C10-06 ----------
def sun06(m, hour):
    dec = bld.declination(bld.day_of_year(m['m'], m['d']))
    return dec, bld.solar_altitude(m['lat'], dec, hour), bld.solar_azimuth(m['lat'], dec, hour)

@h('C10-06', 'noon-altitude')
def _(it):
    m = it['meta']; dec = bld.declination(bld.day_of_year(m['m'], m['d']))
    return {'num': bld.noon_altitude(m['lat'], dec)}

@h('C10-06', 'altitude')
def _(it):
    m = it['meta']; return {'num': sun06(m, m['hour'])[1]}

@h('C10-06', 'azimuth')
def _(it):
    m = it['meta']; dec, alt, az = sun06(m, m['hour'])
    # the prompt's own formula: A from the cosine, then the side of noon
    f, d, a = map(math.radians, (m['lat'], dec, alt))
    A = math.degrees(math.acos((math.sin(d) - math.sin(a) * math.sin(f)) / (math.cos(a) * math.cos(f))))
    return {'num': A if m['hour'] < 12 else 360 - A}

@h('C10-06', 'profile-mc')
def _(it):
    m = it['meta']; return {'mc': bld.profile_angle(m['alt'], m['as'], m['aw'])}

@h('C10-06', 'overhang')
def _(it):
    m = it['meta']; dec, alt, az = sun06(m, m['hour'])
    return {'num': bld.overhang_depth(m['g'] + m['hw'], bld.profile_angle(alt, az, m['aw']))}

@h('C10-06', 'shadow')
def _(it):
    m = it['meta']; dec, alt, az = sun06(m, m['hour'])
    return {'num': m['Ho'] / math.tan(math.radians(alt)) * abs(math.cos(math.radians(az)))}

@h('C10-06', 'hot-facade')
def _(it):
    m = it['meta']; dec, alt, az = sun06(m, m['hour'])
    diff = [abs((az - b + 540) % 360 - 180) for b in m['bears']]
    return {'hot': [m['ids'][diff.index(min(diff))]]}

# ---------- C10-07 ----------
@h('C10-07', 'dewpoint')
def _(it):
    m = it['meta']; return {'num': bld.dew_point(m['T'], m['rh'])}

def faces07(m):
    t = bld.temperature_profile([m['films'][0]] + m['R'] + [m['films'][1]], m['tin'], m['tout'])
    return t[1:len(m['R']) + 2]

@h('C10-07', 'face-table')
def _(it):
    m = it['meta']; F = faces07(m); td = bld.dew_point(m['tin'], m['rh'])
    idx = 0
    for i, t in enumerate(F):
        if t < td:
            idx = i + 1; break
    return {'table': F + [td, idx]}

def hot07(it):
    m = it['meta']; F = faces07(m); td = bld.dew_point(m['tin'], m['rh'])
    for j in range(len(F) - 1):
        if F[j + 1] < td:
            return {'hot': [m['ids'][j]]}

H[('C10-07', 'hot-wall')] = hot07
H[('C10-07', 'hot-roof')] = hot07

@h('C10-07', 'surface-rh')
def _(it):
    m = it['meta']; ts = m['ta'] - m['U'] * (m['ta'] - m['tout']) * 0.68
    return {'num': m['rha'] * bld.sat_pressure(m['ta']) / bld.sat_pressure(ts)}

@h('C10-07', 'vapor-mc')
def _(it):
    key = ['interior (warm-in-winter) side', 'vapor-open', 'Class III interior retarder', 'Class II or Class III', 'remove the interior polyethylene']
    return {'mc': None, 'ok': key[it['meta']['scenario']].lower() in it['right'].lower()}

# ---------- C10-08 ----------
def hot08(it):
    m = it['meta']; role = m['role']; ids = m['ids']
    if role == 'air': k = m['air'].index(min(m['air']))
    elif role == 'vapor': k = m['perm'].index(min(m['perm']))
    elif role == 'thermal': k = m['R'].index(max(m['R']))
    else: k = max(i for i, s in enumerate(m['stops']) if s)
    return {'hot': [ids[k]]}
for _r in ('air', 'vapor', 'water', 'thermal'):
    H[('C10-08', 'hot-' + _r)] = hot08

@h('C10-08', 'ach50')
def _(it):
    m = it['meta']; V = m['L'] * m['W'] * (m['hag'] * m['st'] + (8 if m['basement'] else 0))
    return {'num': 60 * m['cfm50'] / V}

@h('C10-08', 'excess')
def _(it):
    m = it['meta']; return {'num': m['cfm50'] - m['tgt'] * m['V'] / 60}

@h('C10-08', 'ext-R')
def _(it):
    m = it['meta']; Ro = bld.r_total([0.68, 0.45, m['battR'], 0.62, 0.83, 0.17])
    return {'num': m['ratio'] * Ro / (1 - m['ratio'])}

@h('C10-08', 'ach-mc')
def _(it):
    m = it['meta']; return {'mc': 60 * m['cfm50'] / m['V']}

@h('C10-08', 'control-mc')
def _(it):
    key = ['continuous', 'Water control first', 'small holes', 'fluid-applied membrane']
    return {'mc': None, 'ok': key[it['meta']['scenario']].lower() in it['right'].lower()}

# ---------- C10-09 ----------
@h('C10-09', 'mass-Q')
def _(it):
    m = it['meta']; return {'num': m['rho'] * m['c'] * (m['A'] * m['t'] / 12) * m['dT']}

@h('C10-09', 'solar-gain')
def _(it):
    m = it['meta']; return {'num': m['shgc'] * (m['n'] * m['w'] * m['h']) * m['H']}

@h('C10-09', 'mass-swing')
def _(it):
    m = it['meta']; return {'num': m['shgc'] * (m['n'] * m['w'] * m['h']) * m['H'] / (m['rho'] * m['c'] * m['Vm'])}

def stack09(m):
    return 60 * 0.65 * m['A'] * math.sqrt(32.2 * m['H'] * (m['ti'] - m['to']) / (m['ti'] + 459.67))

@h('C10-09', 'stack')
def _(it):
    return {'num': stack09(it['meta'])}

@h('C10-09', 'stack-heat')
def _(it):
    m = it['meta']; return {'num': bld.sensible_air(stack09(m), m['ti'] - m['to'])}

@h('C10-09', 'cross')
def _(it):
    m = it['meta']; A = m['n'] * m['w'] * m['h'] * m['op']; Q = m['E'] * A * m['mph'] * 88
    return {'num': Q if m['variant'] == 'cfm' else Q * 60 / m['V']}

@h('C10-09', 'mass-table')
def _(it):
    m = it['meta']; hc = [round(a * b + 1e-9, 1) for a, b in zip(m['rho'], m['c'])]
    Q = [round(x * v * m['dT'] + 1e-9, 1) for x, v in zip(hc, m['V'])]
    return {'table': [y for pair in zip(hc, Q) for y in pair] + [sum(Q)]}

@h('C10-09', 'strategy-mc')
def _(it):
    key = ['night air', 'cross-ventilation', 'direct-gain', 'cross-ventilation', 'insulation and air tightness']
    return {'mc': None, 'ok': key[it['meta']['scenario']].lower() in it['right'].lower()}

# ---------- C10-10 ----------
@h('C10-10', 'df')
def _(it):
    m = it['meta']
    if m['variant'] == 'df': return {'num': bld.daylight_factor(m['Ein'] * 10.764, m['Eout'])}
    return {'num': m['DF'] / 100 * m['Eout']}

def room10(m):
    Af = m['L'] * m['W']; Wg = m['n'] * m['w'] * m['hh']; Aw = 2 * (m['L'] + m['W']) * m['H'] - Wg; A = 2 * Af + Aw + Wg
    R = (m['rf'] * Af + m['rc'] * Af + m['rw'] * Aw + 0.1 * Wg) / A
    return Wg, A, R

@h('C10-10', 'df-average')
def _(it):
    m = it['meta']; Wg, A, R = room10(m); return {'num': bld.average_daylight_factor(Wg, A, m['T'], m['th'], R, m['M'])}

@h('C10-10', 'df-mc')
def _(it):
    m = it['meta']; Wg, A, R = room10(m); return {'mc': bld.average_daylight_factor(Wg, A, m['T'], m['th'], R, m['M'])}

@h('C10-10', 'glass')
def _(it):
    m = it['meta']; return {'num': m['tgt'] * m['A'] * (1 - m['R'] ** 2) / (m['T'] * m['th'] * m['M'])}

@h('C10-10', 'depth-lumens')
def _(it):
    m = it['meta']; Z = m['k'] * m['hd']; A = m['Wr'] * (m['Dr'] - Z)
    return {'num': math.ceil(bld.lumen_fixtures(m['E'], A, m['lum'], m['cu'], m['llf']) - 1e-9)}

@h('C10-10', 'hot-beyond')
def _(it):
    m = it['meta']; Z = m['k'] * m['hd']; return {'hot': [i for i, d in zip(m['ids'], m['d']) if d > Z]}

@h('C10-10', 'hot-lowest')
def _(it):
    m = it['meta']; return {'hot': [m['ids'][m['df'].index(min(m['df']))]]}

# ---------- C10-11 ----------
def eui11(kwh, th, A): return bld.eui((kwh) * 3.412 + th * 100, A)

@h('C10-11', 'eui')
def _(it):
    m = it['meta']; return {'num': eui11(m['kwh'], m['th'], m['A'])}

@h('C10-11', 'eui-mc')
def _(it):
    m = it['meta']; return {'mc': eui11(m['kwh'], m['th'], m['A'])}

@h('C10-11', 'savings')
def _(it):
    m = it['meta']; b = eui11(m['bkwh'], m['bth'], m['A']); p = eui11(m['kwh'], m['th'], m['A'])
    return {'num': 100 * (b - p) / b}

@h('C10-11', 'savings-mc')
def _(it):
    m = it['meta']; b = eui11(m['bkwh'], m['bth'], m['A']); p = eui11(m['kwh'], m['th'], m['A'])
    return {'mc': 100 * (b - p) / b}

@h('C10-11', 'target-gas')
def _(it):
    m = it['meta']; return {'num': (m['T'] * m['A'] - (m['kwh']) * 3.412) / 100}

@h('C10-11', 'source')
def _(it):
    m = it['meta']; return {'num': bld.eui((m['kwh']) * 3.412 * m['fe'] + m['th'] * 100 * m['fg'], m['A'])}

@h('C10-11', 'fuel-table')
def _(it):
    m = it['meta']; site = [round(u * c + 1e-9) for u, c in zip(m['use'], m['conv'])]; src = [round(s * f + 1e-9) for s, f in zip(site, m['fac'])]
    out = []
    for a, b in zip(site, src): out += [a, b]
    return {'table': out + [sum(site), sum(src)]}

@h('C10-11', 'tradeoff')
def _(it):
    m = it['meta']
    allowed = bld.ua_total([(m['mw'], m['Aw']), (m['mr'], m['Ar']), (m['mg'], m['Ag'])])
    return {'num': (allowed - bld.ua_total([(m['pw'], m['Aw']), (m['pr'], m['Ar'])])) / m['Ag']}

# ---------- C10-12 ----------
@h('C10-12', 'balance-point')
def _(it):
    m = it['meta']; return {'num': m['tset'] - (m['q1'] + m['q2']) / m['UA']}

@h('C10-12', 'balance-mc')
def _(it):
    m = it['meta']; return {'mc': m['tset'] - (m['q1'] + m['q2']) / m['UA'], 'slack': 0.5}

@h('C10-12', 'bin-table')
def _(it):
    m = it['meta']; tb = m['tset'] - m['Q'] / m['UA']
    load = [m['UA'] * (tb - t) for t in m['bins']]; en = [round(l * h / 1000) for l, h in zip(load, m['hours'])]
    out = []
    for a, b in zip(load, en): out += [round(a), b]
    return {'table': out + [sum(en)]}

@h('C10-12', 'annual-compare')
def _(it):
    m = it['meta']
    def E(UA):
        tb = m['tset'] - m['Q'] / UA
        return sum(UA * (tb - t) * h / 1000 for t, h in zip(m['bins'], m['hours']) if t < tb)
    return {'num': E(m['UAa']) - E(m['UAb'])}

@h('C10-12', 'step')
def _(it):
    m = it['meta']; T = m['T0']
    for _i in range(2): T = T + (m['Q'] - m['UA'] * (T - m['Tout'])) * m['dt'] / m['C']
    return {'num': T}

@h('C10-12', 'sim-mc')
def _(it):
    key = ['calibrate', 'R-value', 'only the south glazing', 'hand estimate']
    return {'mc': None, 'ok': key[it['meta']['scenario']].lower() in it['right'].lower()}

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
            mm = re.search(r'-?\d[\d,]*(\.(\d+))?', it['right'].replace('\u2212', '-'))
            dec = len(mm.group(2)) if mm and mm.group(2) else 0
            slack = res['slack'] if 'slack' in res else 0.5 * 10 ** -dec + 1e-6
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
            mm = re.search(r'-?\d[\d,]*(\.(\d+))?', it['right'].replace('\u2212', '-'))
            dec = len(mm.group(2)) if mm and mm.group(2) else 0
            slack = res['slack'] if 'slack' in res else 0.5 * 10 ** -dec + 1e-6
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
