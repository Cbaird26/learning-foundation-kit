"""Recompute every D13 (Clinical pharmacokinetics, therapeutic drug monitoring and pharmacogenomics) item's answer in
Python, from the generator's metadata alone, and compare it with the answer the JavaScript produced. Nothing here
copies the JavaScript's arithmetic: each formula is written again, through src/pharmacy.py where the module has it.

usage: node gen/gen_dump.js 600 /tmp/d13.json src/gen/part_d13.js && python3 gen/gen_xcheck_d13.py /tmp/d13.json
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
    m = re.search(r'-?[\d,]+(?:\.\d+)?', str(text))
    return float(m.group(0).replace(',', ''))


FAILS = []

# the allele table D13-11 states in its own prompt
ALLELE_SCORE = {'*1': 1, '*2': 1, '*9': 0.5, '*10': 0.25, '*17': 1.5, '*41': 0.5,
                '*3': 0, '*4': 0, '*5': 0, '*6': 0}


def phenotype(score):
    if score == 0:
        return 'poor metaboliser'
    if score <= 1:
        return 'intermediate metaboliser'
    if score <= 2.25:
        return 'normal metaboliser'
    return 'ultrarapid metaboliser'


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

    # ---- week 1: estimating kidney function ----
    if kind == 'cg':
        want_wt = min(rx.ibw(m['cm'], m['female']), m['kg'])
        if abs(want_wt - m['useKg']) > 1e-9:
            note('dosing weight chosen by the stated rule', m['useKg'], want_wt)
        one(rx.crcl(m['age'], want_wt, m['scr'], m['female']), 1)
    elif kind == 'egfr':
        pick(rx.egfr_ckd_epi_2021(m['scr'], m['age'], m['female']), 1)
    elif kind == 'weight':
        i = rx.ibw(m['cm'], m['female'])
        cells([i, rx.adjbw(i, m['kg'], 0.4), rx.bmi(m['kg'], m['cm'])], 1)

    # ---- week 2: kidney disease and dialysis ----
    elif kind == 'adjust':
        one(100 * (1 - m['fe'] * (1 - m['crclNow'] / m['crclNorm'])), 1)
    elif kind == 'interval':
        one(m['tauNorm'] / (1 - m['fe'] * (1 - m['crclNow'] / m['crclNorm'])), 1)
    elif kind == 'supplement':
        vd = m['vdPerKg'] * m['kg']
        pick(vd * (m['target'] - m['pre'] * (1 - m['removed'])), 1)

    # ---- week 3: liver disease, obesity, children and older adults ----
    elif kind == 'adjbw':
        i = rx.ibw(m['cm'], m['female'])
        one(m['mgPerKg'] * rx.adjbw(i, m['kg'], 0.4), 1)
    elif kind == 'child':
        per_day = m['perKgDay'] * m['kg']
        each = per_day / m['times']
        cells([per_day, each, each / (m['conc'] / 5)], 1)
    elif kind == 'hepatic':
        pts = sum(x[1] for x in m['rows'])
        cls = 'A' if pts <= 6 else 'B' if pts <= 9 else 'C'
        cut = {'A': 0, 'B': 0.5, 'C': 0.75}[cls]
        if pts != m['points'] or cls != m['cls']:
            note('points and class', (m['points'], m['cls']), (pts, cls))
        pick(m['normal'] * (1 - cut), 1)

    # ---- week 4: sampling and interpreting levels ----
    elif kind == 'steady':
        one(m['first'] * rx.accumulation(rx.k_from_half_life(m['t12']), m['tau']), 2)
    elif kind == 'early':
        one(rx.first_order(m['measured'], rx.k_from_half_life(m['t12']), m['early']), 2)
    elif gid == 'D13-04' and kind == 'predict':
        k = rx.k_from_half_life(m['t12'])
        pick(m['peak'] * math.exp(-k * (m['tau'] - m['tinf'])), 2)

    # ---- week 5: aminoglycoside dosing ----
    elif kind == 'dosewt':
        i = rx.ibw(m['cm'], m['female'])
        want_wt = rx.adjbw(i, m['kg'], 0.4) if m['kg'] > i * 1.25 else min(m['kg'], i)
        if abs(want_wt - m['useKg']) > 1e-9:
            note('dosing weight chosen by the stated protocol', m['useKg'], want_wt)
        one(m['mgPerKg'] * want_wt, 1)
    elif gid == 'D13-05' and kind == 'predict':
        k = rx.k_from_half_life(m['t12'])
        vd = m['vdPerKg'] * m['kg']
        cmax, cmin = rx.ss_infusion(m['d'], vd, k, m['tau'], m['tinf'])
        cells([cmax, cmin, rx.auc24_from_levels(cmax, cmin, k, m['tinf'], m['tau'])], 2)
    elif kind == 'convert':
        pick(m['perKgDay'] * m['kg'] / 3 / m['vd'], 2)

    # ---- week 6: individualizing from levels ----
    elif kind == 'sz':
        p = rx.levels_to_parameters(m['c1'], m['t1'], m['c2'], m['t2'], m['d'], m['tinf'], m['tau'])
        cells([p['t_half'], p['vd'], p['cl']], 2)
    elif kind == 'newdose':
        one(rx.dose_for_peak(m['target'], m['k'], m['vd'], m['tinf'], m['tau']), 1)
    elif kind == 'newtau':
        pick(rx.interval_for_targets(m['k'], m['cmaxT'], m['cminT'], m['tinf']), 2)

    # ---- week 7: vancomycin, AUC-guided dosing ----
    elif kind == 'cl':
        one(m['factor'] * m['crcl'] * 60 / 1000, 2)
    elif gid == 'D13-07' and kind == 'auc':
        one(m['perDose'] * 24 / m['tau'] / m['cl'], 1)
    elif gid == 'D13-07' and kind == 'dose':
        pick(m['targetAuc'] * m['cl'] * m['tau'] / 24, 1)

    # ---- week 8: vancomycin levels and toxicity ----
    elif kind == 'area':
        k = math.log(m['peak'] / m['trough']) / (m['tau'] - m['tinf'])
        during = m['tinf'] * (m['peak'] + m['trough']) / 2
        after = (m['peak'] - m['trough']) / k
        cells([during, after, (during + after) * 24 / m['tau']], 2)
    elif kind == 'newtrough':
        one(m['trough'] * m['newDose'] / m['oldDose'], 2)
    elif kind == 'ratio':
        pick(m['auc24'] / m['mic'], 1)

    # ---- week 9: phenytoin ----
    elif kind == 'albumin':
        one(rx.albumin_corrected(m['measured'], m['alb']), 2)
    elif kind == 'mmdose':
        one(rx.mm_rate(m['target'], m['vmax'], m['km']), 1)
    elif kind == 'uremic':
        pick(rx.albumin_corrected(m['measured'], m['alb'], 0.1, 0.1), 2)

    # ---- week 10: digoxin, lithium and the immunosuppressants ----
    elif kind == 'digvd':
        one(3.8 * m['kg'] + 3.1 * m['crcl'], 1)
    elif kind == 'digdose':
        pick(rx.loading_dose(m['target'], m['vd'], 1, m['f']), 1)
    elif kind == 'lithium':
        mmol_per_dose = m['perDose'] / 36.9
        one(mmol_per_dose * 24 / m['tau'] / (m['cl'] * 24), 2)

    # ---- week 11: genotypes and phenotypes ----
    elif kind == 'score':
        want = ALLELE_SCORE[m['a']] + ALLELE_SCORE[m['b']]
        if abs(want - m['score']) > 1e-9 or phenotype(want) != m['phenotype']:
            note('score and phenotype for %s/%s' % (m['a'], m['b']),
                 (m['score'], m['phenotype']), (want, phenotype(want)))
        if ('activity score ' + ('%.2f' % want)) not in it['right']:
            note('right choice carries the score', it['right'], '%.2f' % want)
    elif kind == 'hardy':
        p = 1 - m['q']
        cells([p * p, 2 * p * m['q'], m['q'] * m['q']], 4)
    elif kind == 'carriers':
        one(m['freq'] * m['n'], 1)

    # ---- week 12: pharmacogenomics in practice ----
    elif kind == 'nnt':
        one(1 / (m['riskUsual'] - m['riskGenotyped']), 1)
    elif kind == 'test':
        dg = rx.Diagnostic(m['tp'], m['fp'], m['fn'], m['tn'])
        cells([dg.sensitivity, dg.specificity, dg.ppv, dg.npv], 3)
    elif kind == 'dosepheno':
        pick(m['usual'] * (1 - m['cut']), 2)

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
