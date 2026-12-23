"""Recompute every D10 (Biopharmaceutics and pharmacokinetics) item's answer in Python, from the generator's
metadata alone, and compare it with the answer the JavaScript produced. Nothing here copies the JavaScript's
arithmetic: each formula is written again from the pharmacokinetics, through src/pharmacy.py.

usage: node gen/gen_dump.js 600 /tmp/d10.json src/gen/part_d10.js && python3 gen/gen_xcheck_d10.py /tmp/d10.json
"""
import json
import math
import re
import sys

sys.path.insert(0, '/home/claude/chemistry/src')
import pharmacy as rx


def rt(x, d):
    """Round half away from zero, as the generators' roundTo does."""
    k = 10 ** d
    s = -1 if x < 0 else 1
    return s * math.floor(abs(x) * k + 0.5 + 1e-9) / k


def num_in(text):
    """The first number in a choice string such as '12.34 mg/L' or '1,234.5 mg'."""
    m = re.search(r'-?[\d,]+(?:\.\d+)?', str(text))
    return float(m.group(0).replace(',', ''))


FAILS = []


def check(it):
    """Compare one item's answer with the value Python computes from the stated inputs."""
    m, gid, kind = it['meta'], it['id'], it['meta']['kind']
    tol = float(it['tol']) if str(it.get('tol') or '').strip() else None

    def note(what, got, want):
        FAILS.append('%s seed %s [%s] %s: generator %r, Python %r' % (gid, it['seed'], kind, what, got, want))

    def one(want, dp):
        """A num item: the key is `want` rounded to dp, and the exact value is inside the tolerance."""
        got = float(it['answer'])
        if abs(got - rt(want, dp)) > 1e-9:
            note('answer', got, rt(want, dp))
        elif tol is not None and abs(got - want) > tol + 1e-12:
            note('answer: the unrounded value is outside the stated tolerance', got, want)

    def pick(want, dp):
        """An mc item: the right choice carries `want` rounded to dp."""
        got = num_in(it['right'])
        if abs(got - rt(want, dp)) > 0.51 * 10 ** -dp:
            note('right choice', got, rt(want, dp))

    def cells(wants, dp):
        """A table item: every cell is its value rounded to dp."""
        got = list(it['answer'])
        if len(got) != len(wants):
            return note('cell count', len(got), len(wants))
        for i, (g, w) in enumerate(zip(got, wants)):
            if abs(g - rt(w, dp)) > 0.51 * 10 ** -dp:
                note('cell %d' % (i + 1), g, rt(w, dp))

    kfh = rx.k_from_half_life

    # ---- week 1: ADME as rates ----
    if kind == 'fraction':
        one(100 * 0.5 ** m['n'], 3)
    elif kind == 'firstorder':
        one(rx.first_order(m['c0'], m['k'], m['t']), 2)
    elif gid == 'D10-01' and kind == 'rate':
        pick(rx.k_from_levels(m['c1'], 0, m['c2'], m['hours']), 4)

    # ---- week 2: the one-compartment bolus ----
    elif kind == 'vd':
        one(rx.vd_from_c0(m['d'], m['c0']), 1)
    elif kind == 'profile':
        cells([rx.bolus_conc(m['d'], m['vd'], kfh(m['t12']), t) for t in m['times']], 2)
    elif kind == 'c0':
        pick(rx.loading_dose(m['target'], m['vd']), 1)

    # ---- week 3: clearance ----
    elif kind == 'cl':
        one(rx.clearance(kfh(m['t12']), m['vd']), 2)
    elif kind == 'extraction':
        cl = m['flow'] * m['er'] * 60                       # L/min × 60 min = L/h
        cells([cl, cl / m['vd'], 1 - m['er']], 2)
    elif kind == 'unbound':
        pick(m['clTotal'] * m['fuB'] / m['fuA'], 2)

    # ---- week 4: area under the curve ----
    elif kind == 'trapezoid':
        one(rx.auc_trapezoid(m['times'], m['concs']), 2)
    elif kind == 'aucdose':
        one(m['d'] / m['cl'], 2)
    elif kind == 'extrapolate':
        pick(m['measured'] + rx.auc_extrapolated(m['cLast'], kfh(m['t12'])), 1)

    # ---- week 5: continuous infusion ----
    elif gid == 'D10-05' and kind == 'css':
        one(rx.css_infusion(m['rate'], m['cl']), 2)
    elif kind == 'approach':
        one(100 * (1 - math.exp(-kfh(m['t12']) * m['hours'])), 1)
    elif gid == 'D10-05' and kind == 'rate':
        vd = m['cl'] / kfh(m['t12'])
        cells([vd, m['target'] * m['cl'], rx.loading_dose(m['target'], vd), 4 * m['t12']], 1)

    # ---- week 6: intermittent dosing and accumulation ----
    elif kind == 'accum':
        one(rx.accumulation(kfh(m['t12']), m['tau']), 3)
    elif kind == 'sspeak':
        k = kfh(m['t12'])
        cmax, cmin = rx.ss_infusion(m['d'], m['vd'], k, m['tau'], m['tinf'])
        cells([cmax, cmin, rx.css_avg(m['d'], k * m['vd'], m['tau'])], 2)
    elif kind == 'first':
        pick(rx.ss_bolus(m['d'], m['vd'], kfh(m['t12']), m['tau'])[0], 2)

    # ---- week 7: absorption and bioavailability ----
    elif kind == 'tmax':
        one(rx.oral_tmax(m['ka'], kfh(m['t12'])), 2)
    elif kind == 'f':
        one(rx.bioavailability(m['aucOral'], m['dOral'], m['aucIv'], m['dIv']), 3)
    elif kind == 'cmax':
        pick(rx.oral_cmax(m['d'], m['vd'], m['ka'], kfh(m['t12']), m['f']), 2)

    # ---- week 8: bioequivalence ----
    elif kind == 'ratio':
        one(100 * m['testAuc'] / m['refAuc'], 1)
    elif kind == 'ci':
        want = m['lo'] >= 80 and m['hi'] <= 125
        if want != bool(m['pass']):
            note('pass flag against the interval %g to %g' % (m['lo'], m['hi']), m['pass'], want)
        if ('Bioequivalent' in it['right']) != want:
            note('right choice against the interval', it['right'], want)
    elif kind == 'bcs':
        table = {'high solubility and high permeability': 'I', 'low solubility and high permeability': 'II',
                 'high solubility and low permeability': 'III', 'low solubility and low permeability': 'IV'}
        want = table[m['description']]
        if m['cls'] != want or it['right'] != 'Class ' + want:
            note('class for ' + m['description'], it['right'], 'Class ' + want)

    # ---- week 9: designing a regimen ----
    elif kind == 'dose':
        one(rx.maintenance_dose(m['target'], m['cl'], m['tau'], 1, m['f']), 1)
    elif kind == 'interval':
        one(rx.interval_for_targets(kfh(m['t12']), m['cmax'], m['cmin'], m['tinf']), 2)
    elif kind == 'both':
        pick(rx.maintenance_dose(m['target'], m['cl'], m['tau']), 1)

    # ---- week 10: saturable elimination ----
    elif gid == 'D10-10' and kind == 'css':
        one(rx.mm_css(m['rate'], m['vmax'], m['km']), 2)
    elif gid == 'D10-10' and kind == 'rate':
        first = rx.mm_rate(m['css'], m['vmax'], m['km'])
        second = rx.mm_rate(2 * m['css'], m['vmax'], m['km'])
        cells([first, second, second / first], 1)
    elif kind == 'params':
        vmax, km = rx.mm_parameters(m['r1'], m['c1'], m['r2'], m['c2'])
        pick(vmax, 0)
        if abs(km - m['km']) > 1e-6:
            note('Km recovered from the two steady states', m['km'], km)

    # ---- week 11: two compartments ----
    elif kind == 'phase':
        cells([kfh(m['alphaT12']), kfh(m['betaT12']), 4 * m['alphaT12']], 4)
    elif kind == 'sampling':
        one(m['tinf'] + 4 * m['alphaT12'], 1)
    elif kind == 'vol':
        pick(m['d'] / m['cExtrap'], 1)

    # ---- week 12: pharmacodynamics ----
    elif kind == 'emax':
        one(m['emax'] * m['c'] / (m['ec50'] + m['c']), 2)
    elif kind == 'ec50':
        one(m['c'] * (m['emax'] - m['e']) / m['e'], 2)
    elif kind == 'linked':
        ct = rx.first_order(m['c0'], kfh(m['t12']), m['hours'])
        effect = lambda c: m['emax'] * c / (m['ec50'] + c)
        pick(100 * (1 - effect(ct) / effect(m['c0'])), 1)

    else:
        FAILS.append('%s seed %s: no cross-check written for kind %r' % (gid, it['seed'], kind))


def main():
    items = json.load(open(sys.argv[1]))
    kinds = set()
    for it in items:
        kinds.add((it['id'], it['meta']['kind']))
        check(it)
    print('%d items cross-checked in Python over %d generator kinds; %d mismatches'
          % (len(items), len(kinds), len(FAILS)))
    for f in FAILS[:30]:
        print('   ' + f)
    return 1 if FAILS else 0


if __name__ == '__main__':
    sys.exit(main())
