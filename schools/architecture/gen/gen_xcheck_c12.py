"""Cross-check of the C12 generators: recompute every num answer, table blank, numeric mc key and hotspot answer from meta alone.
usage: python3 gen_xcheck_c12.py DUMP.json"""
import sys, json, math, re
sys.path.insert(0, '/home/claude/architecture/src')
import building as bld

items = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/architecture/gen/tmp/c12/dump.json'))
import subprocess, os   # the table keys are not in the dump: ask the generators for them (same seeds)
_n = max(int(i['seed'] // 7919) for i in items)
os.makedirs('/home/claude/architecture/gen/tmp/c12', exist_ok=True); subprocess.run(['node', '/home/claude/architecture/gen/c12_tabkeys.js', str(_n), '/home/claude/architecture/gen/tmp/c12/tabkeys.json'], check=True)
TK = {(k['id'], k['seed']): k for k in json.load(open('/home/claude/architecture/gen/tmp/c12/tabkeys.json'))}
S3 = math.sqrt(3)
bad = 0; checked = 0; shown = 0

def rnd(v, d):
    if d >= 0:
        k = 10 ** d
        return math.floor(abs(v) * k + 0.5 + 1e-9) / k * (1 if v >= 0 else -1)
    k = 10 ** (-d)
    return math.floor(v / k + 0.5 + 1e-9) * k

def interp(tab, x):
    for i in range(len(tab) - 1):
        if tab[i][0] <= x <= tab[i + 1][0]:
            return tab[i][1] + (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]) * (tab[i + 1][1] - tab[i][1])

def tolof(it):
    t = str(it.get('tol') or '0')
    return float(t[:-1]) / 100 * abs(float(it['answer'])) if t.endswith('%') else float(t)

def dbadd(ls): return bld.db_add(*ls)

# ---- num items: kind -> expected value ----
def num_expected(it):
    k, m, i = it['meta']['kind'], it['meta'], it['id']
    if i == 'C12-01':
        if k == 'air-cfm':
            q = m['n'] * 250 + (m['lpd'] + m['epd']) * m['A'] * 3.412 + m['env']
            return q / (1.08 * (m['tr'] - m['ts']))
        if k == 'water-gpm': return m['T'] * m['f'] * 12000 / (500 * (m['dT']))
        if k == 'ratio':
            cfm = m['q'] / (1.08 * m['dTa']); gpm = m['q'] / (500 * m['dTw']); return cfm / (gpm * 0.1337)
    if i == 'C12-02':
        if k == 'duct-dia':
            cfm = m['nz'] * m['q'] / (1.08 * (75 - m['ts'])); return bld.round_duct_diameter(bld.duct_area(cfm, m['V']))
        if k == 'load-equip':
            cfm = m['qs'] / (1.08 * m['dT']); tons = (m['qs'] + bld.latent_air(cfm, m['dg'])) / 12000
            return min(s for s in m['sizes'] if s >= tons)
    if i == 'C12-03':
        if k == 'voz': return bld.ventilation_oa(m['P'], m['A'], m['rp'], m['ra']) / m['Ez']
        if k == 'ach': return sum(m['cfms']) * 60 / (m['L'] * m['W'] * m['H'])
        if k == 'oa-fraction': return sum(m['zs']) / m['S'] * 100
    if i == 'C12-04':
        if k == 'erv-temp': return m['To'] + m['eps'] * (m['Tr'] - m['To'])
        if k == 'erv-heat': return bld.sensible_air(m['cfm'], m['eps'] * abs(m['Tr'] - m['To']))
        if k == 'erv-coil':
            ts = m['To'] + m['eps'] * (m['Tr'] - m['To']); return bld.sensible_air(m['cfm'], abs(m['Td'] - ts))
        if k == 'hp-input':
            if m['mode'] == 'cop':
                q = (m['UA'] + 1.08 * m['vc']) * (m['Ti'] - m['Tc']); return q / (3412 * m['cop'])
            return m['tons'] * 12000 / m['eer'] / 1000
    if i == 'C12-05':
        if k == 'pressure':
            a = m['Ps'] - 0.433 * m['h'] - m['lm'] - m['lb'] - m['lf']
            return a - m['Pr'] if m['Pr'] else a
        if k == 'drain-fall': return m['e0'] - (m['L1'] * m['s1'] + m['L2'] * m['s2']) / 12
        if k == 'heater':
            if m['mode'] == 'recovery': return m['inp'] * m['eff'] / (8.33 * m['dT'])
            return m['gph'] * 8.33 * m['dT'] / m['eff']
    if i == 'C12-06':
        if k == 'count':
            best = None
            for nx in range(1, 40):
                for ny in range(1, 40):
                    if m['L'] / nx <= m['S'] + 1e-9 and m['W'] / ny <= m['S'] + 1e-9 and m['L'] / nx * m['W'] / ny <= m['C'] + 1e-9:
                        if best is None or nx * ny < best: best = nx * ny
            return best
        if k == 'design-flow': return m['dens'] * m['A'] * (1.3 if m['dry'] else 1) + m['H']
        if k == 'riser-pressure': return (m['dens'] * m['cov'] / m['K']) ** 2 + m['fr'] + 0.433 * m['h']
    if i == 'C12-07':
        if k == 'current':
            kw = m['kw'] if 'kw' in m else m['hp'] * 0.746 / m['eta']
            return bld.current(kw * 1000, m['V'], m['pf'], 3 if m['three'] else 1)
        if k == 'vdrop':
            ph = 3 if m['three'] else 1
            I = bld.current(m['kw'] * 1000, m['V'], m['pf'], ph)
            return bld.voltage_drop(I, m['L'], m['R'], ph) / m['V'] * 100
        if k == 'circuits': return math.ceil((m['A'] * m['w'] + m['nr'] * 180) / (m['V'] * m['Ib'] * m['lim']) - 1e-9)
    if i == 'C12-08':
        if k == 'array-size': return bld.pv_size_kw(m['E'], m['PSH'], m['d'])
        if k == 'modules': return math.ceil(bld.pv_size_kw(m['E'], m['PSH'], m['d']) * 1000 / m['Wm'] - 1e-9)
        if k == 'roof':
            n = math.ceil(bld.pv_size_kw(m['E'], m['PSH'], m['d']) * 1000 / m['Wm'] - 1e-9); return n * m['am'] * m['mult']
        if k == 'output': return bld.pv_annual_kwh(m['n'] * m['Wm'] / 1000, m['PSH'], m['d']) * (1 - m['deg']) ** (m['yr'] - 1)
        if k == 'battery': return m['P'] * m['t'] / (m['dod'] * m['eta'])
    if i == 'C12-09':
        if k == 'rcr': return bld.room_cavity_ratio(m['L'], m['W'], m['H'] - m['dp'] - m['wp'])
        if k == 'lumen-N':
            rcr = bld.room_cavity_ratio(m['L'], m['W'], m['H'] - m['dp'] - m['wp']); cu = interp(m['tab'], rcr)
            return math.ceil(bld.lumen_fixtures(m['E'], m['L'] * m['W'], m['Phi'], cu, m['llf']) - 1e-9)
        if k == 'lumen-E': return bld.lumen_illuminance(m['rows'] * m['cols'], m['Phi'], m['cu'], m['llf'], m['L'] * m['W'])
        if k == 'point-E':
            e = bld.point_illuminance(m['I'], math.hypot(m['h'], m['x1']), math.degrees(math.atan2(m['x1'], m['h'])))
            if m['two']: e += bld.point_illuminance(m['I2'], math.hypot(m['h'], m['x2']), math.degrees(math.atan2(m['x2'], m['h'])))
            return e
        if k == 'lpd':
            if m['mode'] == 'lpd': return m['n'] * m['W'] / m['A']
            return math.floor(m['al'] * m['A'] / m['W'] + 1e-9)
    if i == 'C12-10':
        if k in ('combined', 'payback'):
            e0 = m['n'] * m['W'] * m['hrs'] / 1000
            e2 = (e0 - m['m'] * m['W'] * m['hrs'] * m['sd'] / 1000) * (1 - m['f']); sv = e0 - e2
            if k == 'combined': return sv
            return (m['ns'] * m['cs'] + m['m'] * m['cd'] + m['cc']) / (sv * m['pr'])
    if i == 'C12-11':
        def room(mm):
            V = mm['L'] * mm['W'] * mm['H']; A = bld.absorption([(s['a'], s['al']) for s in mm['surf']]); return V, A
        if k == 'rt':
            V, A = room(m['room']); return bld.sabine_rt(V, A + m['extra'])
        if k == 'add-tile':
            V, A = room(m['room']); return (0.049 * V / m['target'] - A) / (0.7 - m['paint'])
        if k == 'db-add': return dbadd(m['ls'])
        if k == 'db-dist': return dbadd([bld.db_distance(m['L1'], m['d1'], m['d2']), m['B']])
        if k == 'nr':
            Sw = m['S'] - m['Sd']
            tl = 10 * math.log10(m['S'] / (Sw * 10 ** (-m['TLw'] / 10) + m['Sd'] * 10 ** (-m['TLd'] / 10)))
            return bld.noise_reduction(tl, m['S'], m['A'])
    if i == 'C12-12':
        if k == 'shaft': return m['fac'] * sum(bld.duct_area(d['q'], d['v']) for d in m['ducts'])
        if k == 'plenum':
            if m['mode'] == 'under': return m['bm'] + m['c'] + m['dd'] + m['c2'] + m['hl']
            assert m['dd'] + 2 * m['co'] <= m['bm'] / 2
            return m['bm'] + m['c'] + m['hl']
    return None

# ---- table blanks in reading order ----
def table_expected(it):
    k, m, i = it['meta']['kind'], it['meta'], it['id']
    out = []
    if i == 'C12-01' and k == 'coil-table':
        g = [rnd((r['q'] * 12000 if r['u'] == 'tons' else r['q']) / (500 * r['dT']), 1) for r in m['rows']]
        return g + [rnd(sum(g), 1)]
    if i == 'C12-03':
        v = [rnd(r['rp'] * r['P'] + r['ra'] * r['A'], 0) for r in m['rows']]; return v + [sum(v)]
    if i == 'C12-04':
        Q = m['Qm'] * 1e6; th = rnd(Q / (m['eff'] * 1e5), 0); kw = rnd(Q / (3412 * m['cop']), 0)
        cg = rnd(th * m['pg'], 0); ce = rnd(kw * m['pe'], 0); return [th, cg, kw, ce, cg - ce]
    if i == 'C12-05':
        sub = [r['c'] * r['u'] for r in m['fxs']]; tot = sum(sub); return sub + [tot, rnd(interp(m['dem'], tot), 1)]
    if i == 'C12-07':
        d = [rnd(r['c'] * r['f'], 1) for r in m['rows']]; t = rnd(sum(d), 1)
        return d + [t, rnd(t * 1000 / (S3 * m['V']), 1)]
    if i == 'C12-08':
        es, ss = [], []
        for a in m['arrays']:
            e = rnd(bld.pv_annual_kwh(a['kw'], a['psh'], a['d']), 0); es.append(e); ss.append(rnd(e / m['use'] * 100, 1))
        te = sum(es); return [es[0], ss[0], es[1], ss[1], te, rnd(te / m['use'] * 100, 1)]
    if i == 'C12-10':
        r_ = []; te = ts = 0
        for z in m['rows']:
            e = rnd(z['n'] * z['W'] * z['hrs'] / 1000, 0); s = rnd(e * z['share'], 0); r_ += [e, s]; te += e; ts += s
        return r_ + [te, ts]
    if i == 'C12-11':
        ab = [rnd(s['a'] * s['al'], 2) for s in m['room']['surf']]; tot = rnd(sum(ab), 2)
        V = m['room']['L'] * m['room']['W'] * m['room']['H']; return ab + [tot, rnd(bld.sabine_rt(V, tot), 2)]
    if i == 'C12-12':
        cav = m['hl'] + m['c1'] + m['dd'] + m['c2']; st = m['sl'] + m['bm']; ff = m['hc'] + cav + st
        return [cav, st, ff, rnd(ff / 12, 2)]
    return None

# ---- numeric mc keys ----
def mc_expected(it):
    k, m, i = it['meta']['kind'], it['meta'], it['id']
    if i == 'C12-02' and k == 'airflow-mc': return rnd(m['q'] / (1.08 * (75 - m['ts'])), -1)
    if i == 'C12-03' and k == 'vent-mc': return rnd(bld.ventilation_oa(m['P'], m['A'], m['rp'], m['ra']) / m['Ez'], 0)
    if i == 'C12-04':
        if k == 'erv-mc': return rnd(m['To'] + m['eps'] * (m['Tr'] - m['To']), 1)
        if k == 'hp-mc': return rnd(m['Qm'] * 1e6 / (3412 * m['cop']) * m['pe'], 0)
    if i == 'C12-05' and k == 'pressure-mc': return rnd(m['Ps'] - 0.433 * m['h'] - m['lm'] - m['lb'] - m['lf'], 1)
    if i == 'C12-07' and k == 'elec-mc': return rnd(bld.current(m['kw'] * 1000, m['V'], m['pf'], 3), 1)
    if i == 'C12-08' and k == 'pv-mc': return rnd(bld.pv_size_kw(m['E'], m['PSH'], m['d']), 1)
    if i == 'C12-09':
        if k == 'lumen-mc':
            rcr = bld.room_cavity_ratio(m['L'], m['W'], m['H'] - m['dp'] - m['wp']); cu = interp(m['tab'], rcr)
            return math.ceil(bld.lumen_fixtures(m['E'], m['L'] * m['W'], m['Phi'], cu, m['llf']) - 1e-9)
        if k == 'point-mc':
            return rnd(bld.point_illuminance(m['I'], math.hypot(m['h'], m['x1']), math.degrees(math.atan2(m['x1'], m['h']))), 1)
    if i == 'C12-10' and k == 'payback-mc':
        e0 = m['n'] * m['W'] * m['hrs'] / 1000; e2 = (e0 - m['m'] * m['W'] * m['hrs'] * m['sd'] / 1000) * (1 - m['f'])
        return rnd((m['ns'] * m['cs'] + m['m'] * m['cd'] + m['cc']) / ((e0 - e2) * m['pr']), 1)
    if i == 'C12-11':
        if k == 'db-mc': return rnd(dbadd(m['ls']), 1)
        if k == 'rt-mc':
            V = m['room']['L'] * m['room']['W'] * m['room']['H']; return rnd(bld.sabine_rt(V, bld.absorption([(s['a'], s['al']) for s in m['room']['surf']])), 2)
    if i == 'C12-12' and k == 'ff-mc': return m['hc'] + m['hl'] + m['c1'] + m['dd'] + m['c2'] + m['sl'] + m['bm']
    return None

# ---- hotspot answers ----
def hot_expected(it):
    k, m, i = it['meta']['kind'], it['meta'], it['id']
    if i == 'C12-02':
        d = m['d6']; S = {4: d[0] + d[1], 5: d[2] + d[3], 3: d[4] + d[5]}; S[2] = S[3] + S[5]; S[1] = sum(d)
        pr = it['prompt']
        if m['variant'] == 'value':
            n = int(re.search(r'carries ([\d,{}]+) cfm', pr).group(1).replace(',', '').replace('{', '').replace('}', ''))
            t = [x for x in S if S[x] == n]; assert len(t) == 1; return [m['ids'][t[0] - 1]]
        t = max([3, 4, 5], key=lambda x: S[x]); return [m['ids'][t - 1]]
    if i == 'C12-05':
        hs = m['hs']; f = min(m['fixtures'], key=lambda f: m['Ps'] - 0.433 * hs[f['floor']] - f['loss']); return ['fx-' + f['id']]
    if i == 'C12-06':
        S, C = m['S'], m['C']; bad = [r['id'] for r in m['rooms'] if not (r['w'] / r['nx'] <= S and r['h'] / r['ny'] <= S and r['w'] / r['nx'] * r['h'] / r['ny'] <= C)]
        assert len(bad) == 1; return ['room-' + bad[0]]
    if i == 'C12-09':
        best = None
        for p in m['pts']:
            e = 0
            for l in m['lums']:
                I = m['IX'] if l['t'] == 'X' else m['IY']; hd = math.hypot(l['x'] - p['x'], l['y'] - p['y'])
                e += bld.point_illuminance(I, math.hypot(m['h'], hd), math.degrees(math.atan2(hd, m['h'])))
            if best is None or e > best[0]: best = (e, p['id'])
        return ['pt-' + best[1]]
    if i == 'C12-10':
        if k == 'hot-daylight':
            hw = m['hw']; ds = m['dists']
            idx = [j + 1 for j, d in enumerate(ds) if (d <= hw if m['primary'] else hw < d <= 2 * hw)]
            assert len(idx) == 1; return ['row-%d' % idx[0]]
        w, h, R = m['w'], m['h'], m['R']; out = []
        for j, s in enumerate(m['sens']):
            cx, cy = (j % 3) * w, (j // 3) * h
            if not all(math.hypot(cx + dx * w - s['x'], cy + dy * h - s['y']) <= R for dx in (0, 1) for dy in (0, 1)): out.append('area-' + 'ABCDEF'[j])
        assert len(out) == 1; return out
    if i == 'C12-11':
        keys = ['ceiling', 'floor', 'rear', 'left', 'right', 'front']; W, D, H = m['W'], m['D'], m['H']
        area = {'ceiling': W * D, 'floor': W * D, 'rear': W * H, 'left': D * H, 'right': D * H, 'front': W * H}
        b = max(keys, key=lambda x: area[x] * m['alpha'][x]); return ['srf-' + m['ids'][b]]
    if i == 'C12-12':
        if k == 'shaft-hot':
            b = min(m['shafts'], key=lambda q: max(abs(z['x'] - q['x']) + abs(z['y'] - q['y']) for z in m['zones'])); return ['sh-' + b['id']]
        sp = m['spaces']; Hb = max(s['y1'] for s in sp)
        def adj(a, b):
            ox = min(a['x1'], b['x1']) - max(a['x0'], b['x0']); oy = min(a['y1'], b['y1']) - max(a['y0'], b['y0'])
            return ((a['x1'] == b['x0'] or b['x1'] == a['x0']) and oy >= 10) or ((a['y1'] == b['y0'] or b['y1'] == a['y0']) and ox >= 10)
        ok = []
        for a in sp:
            area = (a['x1'] - a['x0']) * (a['y1'] - a['y0']); ext = a['x0'] == 0 or a['x1'] == m['W'] or a['y0'] == 0 or a['y1'] == Hb
            nq = any(b is not a and b['q'] and adj(a, b) for b in sp)
            if area >= m['areq'] and ext and not nq and not a['q']: ok.append('sp-' + a['id'])
        assert len(ok) == 1; return ok
    return None

def report(it, msg):
    global bad, shown
    bad += 1
    if shown < 30:
        shown += 1; print('MISMATCH', it['id'], it['seed'], it['meta']['kind'], msg)

for it in items:
    t = it['type']
    try:
        if t == 'num':
            e = num_expected(it)
            if e is None: continue
            checked += 1
            if abs(float(it['answer']) - e) > tolof(it) + 1e-9: report(it, 'key %s vs %s (tol %s)' % (it['answer'], e, it['tol']))
        elif t == 'table':
            e = table_expected(it)
            if e is None: continue
            key = TK[(it['id'], it['seed'])]
            checked += len(e)
            if len(e) != len(key['answer']): report(it, 'blank count %d vs %d' % (len(e), len(key['answer']))); continue
            for a, b, tl in zip(key['answer'], e, key['tols']):
                if abs(a - b) > tl + 1e-9: report(it, 'blank %s vs %s (tol %s)' % (a, b, tl))
        elif t == 'mc':
            e = mc_expected(it)
            if e is None: continue
            checked += 1
            v = float(re.sub(r'[^0-9.\-]', '', it['right'].replace('\\$', '').replace(',', '')).rstrip('.') or 'nan')
            if it['id'] == 'C12-12' and it['meta']['kind'] == 'ff-mc': pass
            if abs(v - e) > 1e-6 + (0.0 if True else 0): report(it, 'mc key %s vs %s' % (it['right'], e))
        elif t == 'hotspot':
            e = hot_expected(it)
            if e is None: continue
            checked += 1
            if e != it['answer']: report(it, 'hotspot %s vs %s' % (it['answer'], e))
    except Exception as ex:
        report(it, 'exception %r' % ex)
print('values checked: %d; mismatches: %d' % (checked, bad))
