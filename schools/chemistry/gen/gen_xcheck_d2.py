"""Recompute every D2 (Pharmaceutical calculations) generated item's key in Python, from the metadata alone, and
compare it with the key the JavaScript generator produced. Nothing here reads the prompt: each kind is recomputed from
the inputs the generator recorded, with the site's own pharmacy module where it applies.

usage: node gen_dump.js 400 /tmp/d2.json src/gen/part_d2.js && python3 gen/gen_xcheck_d2.py /tmp/d2.json
"""
import json
import math
import sys

sys.path.insert(0, '/home/claude/chemistry/src')
import pharmacy as rx

LB_PER_KG = 2.2


def r1(x, d):
    """Round half away from zero to d decimals, as the generators' roundTo does (Python's round goes to even)."""
    k = 10 ** d
    s = -1 if x < 0 else 1
    return s * math.floor(abs(x) * k + 0.5 + 1e-9) / k


def close(a, b, tol):
    return abs(a - b) <= tol


def num_key(it):
    return float(it['answer'])


def check(it, fails):
    """Recompute this item's key from its metadata; append a message to fails on a disagreement."""
    m = it['meta']
    kind = m['kind']
    gid = it['id']

    def cmp(name, got, want, tol=5e-4):
        if not close(got, want, tol):
            fails.append(f"{gid} seed {it['seed']} [{kind}] {name}: generator {got!r}, Python {want!r}")

    def cells():
        return list(it['answer'])

    # ---- week 1: units ----
    if kind == 'household':
        cmp('total mL', num_key(it), r1(m['n'] * m['per'] * m['perDay'] * m['days'], 1))
    elif kind == 'mass':
        c = cells()
        cmp('mcg', c[0], r1(m['mg'] * 1000, 3))
        cmp('total mg', c[1], r1(m['mg'] * m['tabs'], 3))
        cmp('total g', c[2], r1(m['mg'] * m['tabs'] / 1000, 3))
    elif kind == 'weight':
        cmp('kg', float(it['right'].split()[0]), r1(rx.lb_to_kg(m['lb']), 1))

    # ---- week 2: ratio and proportion ----
    elif kind == 'proportion':
        cmp('tablets', num_key(it), r1(m['want'] / m['perTab'], 1))
    elif kind == 'volume':
        cmp('mL', num_key(it), r1(m['want'] / m['perMl'], 2))
    elif kind == 'strength':
        cmp('mL', float(it['right'].split()[0]), r1(m['wantMg'] / (m['mgA'] / m['mlA']), 1))

    # ---- week 3: prescriptions and days of supply ----
    elif kind == 'days':
        cmp('days', num_key(it), math.floor(m['qty'] / (m['perDose'] * m['perDay'])), 0)
    elif kind == 'quantity':
        c = cells()
        cmp('mL a day', c[0], r1(m['mlDose'] * m['perDay'], 1))
        cmp('mL for the course', c[1], r1(m['mlDose'] * m['perDay'] * m['days'], 1))
        cmp('bottles', c[2], math.ceil(m['total'] / m['size'] - 1e-9), 0)
    elif kind == 'insulin':
        cmp('days', num_key(it), math.floor(m['totalUnits'] / m['unitsPerDay']), 0)

    # ---- week 4: doses by weight and body surface area ----
    elif kind == 'perkg':
        c = cells()
        cmp('daily mg', c[0], r1(m['perKgDay'] * m['kg'], 1))
        cmp('mg a dose', c[1], r1(m['perKgDay'] * m['kg'] / m['divided'], 1))
        cmp('mL a dose', c[2], r1(m['perKgDay'] * m['kg'] / m['divided'] / m['perMl'], 2))
    elif kind == 'bsa':
        bsa = rx.bsa(m['cm'], m['kg'])
        cmp('bsa', m['bsa'], bsa, 1e-9)
        cmp('dose', num_key(it), r1(m['perM2'] * bsa, 1))
    elif kind == 'maxdose':
        raw = m['perKg'] * m['kg']
        cmp('dose', float(it['right'].split()[0]), r1(min(raw, m['cap']), 1))

    # ---- week 5: strengths ----
    elif kind == 'percent':
        c = cells()
        cmp('mg/mL', c[0], r1(rx.mg_per_ml(m['pct']), 3))
        cmp('g in 100 mL', c[1], r1(m['pct'], 3))
        cmp('ratio', c[2], round(rx.percent_to_ratio(m['pct'])), 0.5)
    elif kind == 'ratio':
        cmp('mg', num_key(it), r1(rx.mg_per_ml(rx.ratio_to_percent(m['x'])) * m['ml'], 2))
    elif kind == 'grams':
        cmp('g', float(it['right'].split()[0]), r1(rx.grams_from_percent(m['pct'], m['ml']), 2))

    # ---- week 6: density and specific gravity ----
    elif kind == 'sg':
        cmp('specific gravity', float(it['right']), r1(rx.specific_gravity(m['g'], m['ml']), 3))
    elif kind in ('mass2',):
        pass
    elif kind == 'volume2':
        pass

    # ---- week 7: dilution ----
    elif kind == 'stockvol':
        cmp('V1', num_key(it), r1(rx.dilute(c1=m['c1'], c2=m['c2'], v2=m['v2']), 1))
    elif kind == 'finalstrength':
        cmp('C2', num_key(it), r1(rx.dilute(c1=m['c1'], v1=m['v1'], v2=m['v2']), 3))
    elif kind == 'vehicle':
        v2 = rx.dilute(c1=m['c1'], v1=m['v1'], c2=m['c2'])
        cmp('vehicle', float(it['right'].split()[0]), r1(v2 - m['v1'], 1))

    # ---- week 8: alligation ----
    elif kind == 'parts':
        c = cells()
        ph, pl = rx.alligation(m['high'], m['low'], m['target'])
        cmp('parts high', c[0], r1(ph, 1))
        cmp('parts low', c[1], r1(pl, 1))
        cmp('share', c[2], r1(100 * ph / (ph + pl), 1))
    elif kind == 'amounts':
        c = cells()
        ah, al = rx.alligation_amounts(m['high'], m['low'], m['target'], m['total'])
        cmp('amount high', c[0], r1(ah, 1))
        cmp('amount low', c[1], r1(al, 1))
        if not close(ah + al, m['total'], 1e-6):
            fails.append(f"{gid} seed {it['seed']} [parts] amounts do not add to the total")
    elif kind == 'water':
        stock = rx.dilute(c1=m['high'], c2=m['target'], v2=m['total'])
        cmp('stock', float(it['right'].split()[0]), r1(stock, 1))

    # ---- week 9: reconstitution and rates ----
    elif kind == 'reconstitute':
        c = cells()
        conc = rx.reconstituted_concentration(m['amount'], m['diluent'], m['powder'])
        cmp('final volume', c[0], r1(m['diluent'] + m['powder'], 1))
        cmp('concentration', c[1], r1(conc, 1))
        cmp('dose volume', c[2], r1(m['want'] / conc, 1))
    elif kind == 'flow':
        cmp('mL/h', num_key(it), r1(rx.flow_rate(m['vol'], m['mins'] / 60), 1))
    elif kind == 'drip':
        cmp('drops/min', float(it['right'].split()[0]), round(rx.drip_rate(m['vol'], m['hours'] * 60, m['df'])), 0.5)

    # ---- week 10: electrolytes ----
    elif kind == 'meq':
        cmp('mEq', num_key(it), r1(rx.meq(m['mg'], m['mw'], m['val']), 2))
    elif kind == 'mg':
        cmp('mg', num_key(it), r1(rx.mg_from_meq(m['want'], m['mw'], m['val']), 1))
    elif kind == 'mosmol':
        c = cells()
        cmp('mmol', c[0], r1(rx.mmol(m['mg'], m['mw']), 2))
        cmp('mEq', c[1], r1(rx.meq(m['mg'], m['mw'], m['val']), 2))
        cmp('mOsm', c[2], r1(rx.mosmol(m['mg'], m['mw'], m['parts']), 1))
        cmp('osmolarity', c[3], r1(rx.mosmol(m['mg'], m['mw'], m['parts']) / (m['volMl'] / 1000), 1))

    # ---- week 11: isotonicity ----
    elif kind == 'nacl':
        g = rx.grams_from_percent(m['pctDrug'], m['vol'])
        cmp('drug grams', m['g'], g, 1e-9)
        cmp('NaCl to add', num_key(it), r1(rx.nacl_to_add(m['vol'], [(g, m['e'])]), 3))
    elif kind == 'evalue':
        cmp('E', num_key(it), r1(rx.e_value(m['mw'], m['i']), 3))
    elif kind == 'isovol':
        cmp('isotonic volume', float(it['right'].split()[0]), r1(rx.isotonic_volume(m['g'], m['e']), 1))

    # ---- week 12: compounding and nutrition ----
    elif kind == 'pn':
        c = cells()
        dex = rx.grams_in(m['dexMl'], m['dexPct'])
        aa = rx.grams_in(m['aaMl'], m['aaPct'])
        cmp('dextrose g', c[0], r1(dex, 1))
        cmp('amino acid g', c[1], r1(aa, 1))
        cmp('dextrose kcal', c[2], round(rx.dextrose_kcal(dex)), 0.5)
        cmp('amino acid kcal', c[3], round(rx.protein_kcal(aa)), 0.5)
    elif kind == 'mwq':
        cmp('minimum weighable', num_key(it), r1(rx.minimum_weighable_quantity(m['sens'], m['err']), 1))
    elif kind == 'kcal':
        cmp('kcal', float(it['right'].split()[0].replace(',', '')), round(m['lipidMl'] * m['kcalPerMl']), 0.5)
    else:
        fails.append(f"{gid} seed {it['seed']}: no cross-check for kind {kind!r}")


def main():
    items = json.load(open(sys.argv[1]))
    fails, counts = [], {}
    # the density kinds share their names with others, so disambiguate by generator
    for it in items:
        k = it['meta']['kind']
        if it['id'] == 'D2-06' and k in ('mass', 'volume'):
            m = it['meta']
            if k == 'mass':
                want = r1(m['ml'] * m['sg'], 1)
                got = float(it['answer'])
            else:
                want = r1(m['g'] / m['sg'], 1)
                got = float(it['answer'])
            if not close(got, want, 5e-4):
                fails.append(f"{it['id']} seed {it['seed']} [{k}] value: generator {got!r}, Python {want!r}")
            counts[k + ' (D2-06)'] = counts.get(k + ' (D2-06)', 0) + 1
            continue
        check(it, fails)
        counts[k] = counts.get(k, 0) + 1
    print(f'{len(items)} items cross-checked in Python; {len(fails)} mismatches')
    for f in fails[:30]:
        print('  ', f)
    print('kinds:', ', '.join(f'{k} {v}' for k, v in sorted(counts.items())))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
