"""Recompute every P1 (NAPLEX review I) item's answer in Python, from the generator's metadata alone, and compare it
with the answer the JavaScript produced. Nothing here copies the JavaScript's arithmetic: each formula is written
again, through src/pharmacy.py where the module has it.

usage: node gen/gen_dump.js 600 /tmp/p1.json src/gen/part_p1.js && python3 gen/gen_xcheck_p1.py /tmp/p1.json
"""
import json
import math
import re
import sys

sys.path.insert(0, '/home/claude/chemistry/src')
import pharmacy as rx


def rt(x, d):
    k = 10 ** d
    s = -1 if x < 0 else 1
    return s * math.floor(abs(x) * k + 0.5 + 1e-9) / k


def num_in(text):
    m = re.search(r'-?[\d,]+(?:\.\d+)?', str(text))
    return float(m.group(0).replace(',', ''))


FAILS = []


def check(it):
    m, gid, kind = it['meta'], it['id'], it['meta']['kind']
    tol = float(it['tol']) if str(it.get('tol') or '').strip() else None

    def note(what, got, want):
        FAILS.append('%s seed %s [%s] %s: generator %r, Python %r' % (gid, it['seed'], kind, what, got, want))

    def one(want, dp):
        got = float(it['answer'])
        if abs(got - rt(want, dp)) > 1e-9:
            note('answer', got, rt(want, dp))
        elif tol is not None and abs(got - want) > tol + 1e-12:
            note('answer: the unrounded value is outside the stated tolerance', got, want)

    def pick(want, dp):
        got = num_in(it['right'])
        if abs(got - rt(want, dp)) > 0.51 * 10 ** -dp:
            note('right choice', got, rt(want, dp))

    def cells(wants, dp):
        got = list(it['answer'])
        if len(got) != len(wants):
            return note('cell count', len(got), len(wants))
        for i, (g, w) in enumerate(zip(got, wants)):
            if abs(g - rt(w, dp)) > 0.51 * 10 ** -dp:
                note('cell %d' % (i + 1), g, rt(w, dp))

    # ---- week 1: how the examination works, and a study plan ----
    if kind == 'pace':
        one(m['minutes'] / m['questions'], 2)
    elif kind == 'scored':
        pick(m['scored'] * m['share'], 1)
    elif kind == 'plan':
        one(m['bank'] * (1 - m['doneFrac']) / m['days'], 1)

    # ---- week 2: pharmaceutical science ----
    elif kind == 'halflife':
        one(math.log(1 / m['target']) / rx.k_from_half_life(m['t12']), 2)
    elif kind == 'clear':
        vd = rx.vd_from_c0(m['d'], m['c0'])
        k = rx.k_from_half_life(m['t12'])
        cells([vd, k, rx.clearance(k, vd)], 4)
    elif kind == 'occupancy':
        pick(100 * m['conc'] / (m['kd'] + m['conc']), 1)

    # ---- week 3: pharmaceutical calculations I ----
    elif kind == 'percent':
        one(rx.percent_wv(m['grams'], m['ml']), 3)
    elif kind == 'dilute':
        v1 = m['c2'] * m['v2'] / m['c1']
        cells([v1, m['v2'] - v1, rx.grams_from_percent(m['c2'], m['v2'])], 2)
    elif kind == 'alligate':
        strong, weak = rx.alligation_amounts(m['high'], m['low'], m['target'], m['total'])
        pick(strong, 2)
        if abs(strong + weak - m['total']) > 1e-9:
            note('the two parts add to the batch', strong + weak, m['total'])

    # ---- week 4: pharmaceutical calculations II ----
    elif kind == 'drip':
        mlh = rx.flow_rate(m['volume'], m['hours'])
        cells([mlh, rx.drip_rate(m['volume'], m['hours'] * 60, m['df']), mlh / 2], 2)
    elif kind == 'electrolyte':
        one(rx.meq(m['mg'], m['mw'], m['valence']), 2)
    elif kind == 'nutrition':
        dex = rx.grams_from_percent(m['dexPct'], m['volume'])
        aa = rx.grams_from_percent(m['aaPct'], m['volume'])
        lipid = rx.grams_from_percent(m['lipidPct'], m['lipidMl'])
        pick(dex * 3.4 + aa * 4 + lipid * 9, 1)

    # ---- week 5: compounding ----
    elif kind == 'weighable':
        one(rx.minimum_weighable_quantity(m['sens'], m['err']), 1)
    elif kind == 'aliquot':
        one(m['want'] * m['dilTotal'] / m['weigh'], 2)
    elif kind == 'stability':
        pick(rx.q10_shelf_life(m['shelf'], m['t1'], m['t2'], m['q10']), 2)

    # ---- week 6: development, design and biostatistics ----
    elif kind == 'nnt':
        tt = rx.TwoByTwo(m['a'], m['nT'] - m['a'], m['c'], m['nC'] - m['c'])
        cells([100 * tt.risk_treated, 100 * tt.risk_control, 100 * tt.arr, tt.nnt], 2)
    elif kind == 'chi':
        a, b, c, d = m['a'], m['b'], m['c'], m['d']
        n = a + b + c + d
        want = n * (a * d - b * c) ** 2 / ((a + b) * (c + d) * (a + c) * (b + d))
        if n != m['n']:
            note('table total', m['n'], n)
        one(want, 3)
    elif kind == 'predictive':
        dg = rx.Diagnostic(m['tp'], m['fp'], m['fn'], m['tn'])
        pick(100 * dg.ppv, 1)

    # ---- week 7: prescriptions and orders ----
    elif kind == 'days':
        one(m['dispensed'] / (m['perDose'] * m['times']), 1)
    elif kind == 'quantity':
        per_day = m['mlPerDose'] * m['times']
        total = per_day * m['days']
        cells([per_day, total, m['bottle'] - total], 1)
    elif kind == 'equivalent':
        pick(m['mgFrom'] / m['ratio'], 2)

    # ---- week 8: immunization, storage and stability ----
    elif kind == 'doses':
        whole = math.floor((m['vialMl'] + m['overfill']) / m['perDoseMl'] + 1e-9)
        cells([whole, m['clinic'] / whole, m['clinic'] * m['perDoseMl']], 2)
    elif kind == 'temperature':
        one(m['reading'] * 9 / 5 + 32, 2)
    elif kind == 'beyonduse':
        pick(m['hours'] - m['used'], 1)

    # ---- week 9: timed practice, foundational knowledge ----
    elif kind == 'auc':
        one(m['d'] / m['cl'], 2)
    elif kind == 'bioavailability':
        pick(100 * (m['aucOral'] / m['dOral']) / (m['aucIv'] / m['dIv']), 1)
    elif kind == 'ionized':
        one(100 * rx.fraction_ionized(m['pka'], m['ph'], m['acid']), 2)

    # ---- week 10: timed practice, the medication-use process ----
    elif kind == 'weightrate':
        one(m['mcgKgMin'] * m['kg'] * 60 / 1000 / m['concMgMl'], 2)
    elif kind == 'pumprate':
        one(m['mlh'] * m['concMgMl'] * 1000 / 60 / m['kg'], 3)
    elif kind == 'renal':
        cc = rx.crcl(m['age'], m['kg'], m['scr'], m['female'])
        band = 1 if cc >= 50 else 0.5 if cc >= 30 else 0.25
        if abs(cc - m['crcl']) > 1e-9 or abs(band - m['band']) > 1e-9:
            note('clearance and the band it falls in', (m['crcl'], m['band']), (cc, band))
        pick(m['normal'] * band, 1)

    # ---- week 11: practice examination ----
    elif kind == 'profile':
        each = m['mgKgDose'] * m['kg']
        cells([each, each / (m['conc'] / 5), each * m['times']], 2)
    elif kind == 'strength':
        one(m['mlWanted'] * 1000 / m['ratio'], 3)
    elif kind == 'exposure':
        auc1 = m['d1'] * 24 / m['tau1'] / m['cl']
        auc2 = m['d2'] * 24 / m['tau2'] / m['cl']
        pick(100 * (auc2 - auc1) / auc1, 1)

    # ---- week 12: error analysis and targeted review ----
    elif kind == 'score':
        p = 100 * m['right'] / m['total']
        cells([p, 100 - p, m['total'] - m['right']], 2)
    elif kind == 'weighted':
        one(100 * sum(w * s for w, s in zip(m['weights'], m['scores'])), 2)
    elif kind == 'gap':
        pick(m['target'] * m['total'] - m['rightSoFar'], 1)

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
