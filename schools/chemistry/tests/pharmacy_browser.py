"""Check that the in-page `pharmacy` module computes exactly what CPython does: run a long list of calls through
Brython in the browser and compare every value with the same call under CPython.
usage: python3 tests/pharmacy_browser.py"""
import sys, json
sys.path.insert(0, '/home/claude/chemistry/src')
sys.path.insert(0, '/home/claude/chemistry/toolkit')
import pharmacy as rx
from pycheck import run_requests

CALLS = [
    # units
    "lb_to_kg(154)", "kg_to_lb(68)", "in_to_cm(66)", "cm_to_in(170)", "f_to_c(101.4)", "c_to_f(38.5)",
    "convert(2, 'tsp', 'mL')", "convert(1, 'gal', 'mL')", "convert(0.125, 'g', 'mg')", "convert(1, 'gr', 'mg')",
    "convert(8, 'fl oz', 'mL')", "convert(5, 'ft', 'cm')",
    # body size and kidney function
    "bmi(82, 168)", "bsa(170, 70)", "bsa(152, 48, 'dubois')", "ibw(177.8, False)", "ibw(162.6, True)",
    "adjbw(63.6, 110)", "crcl(74, 62, 1.4, True)", "crcl(28, 88, 0.9, False)",
    "egfr_ckd_epi_2021(1.3, 67, True)", "egfr_ckd_epi_2021(0.75, 35, False)",
    "maintenance_fluid(26)", "maintenance_fluid(9.5)", "maintenance_fluid(70, 'day')",
    # doses and quantities
    "dose_by_weight(12.5, 23.4)", "dose_by_weight(15, 95, 1000)", "dose_by_bsa(260, 1.73)",
    "days_supply(60, 1.5)", "quantity_needed(1.5, 2, 30)",
    # concentration and dilution
    "grams_from_percent(2.5, 473)", "percent_wv(7.5, 240)", "ratio_to_percent(2500)", "percent_to_ratio(0.025)",
    "ppm_to_percent(650)", "percent_to_ppm(0.0375)", "mg_per_ml(0.45)",
    "dilute(c1=23.4, c2=3, v2=250)", "dilute(c1=70, v1=120, v2=900)",
    "alligation(23.4, 0.9, 3)", "alligation_amounts(70, 5, 17.5, 480)",
    "specific_gravity(121.7, 100)", "mass_from_volume(75, 1.18)", "volume_from_mass(44.4, 1.37)",
    "reconstituted_concentration(1500, 7.2, 0.8)",
    # electrolytes and tonicity
    "meq(2000, 58.5, 1)", "mg_from_meq(44, 110, 2)", "mmol(850, 136.1)", "mosmol(1750, 58.5, 2)",
    "e_value(312.4, 1.8)", "nacl_to_add(60, [(0.6, 0.18), (0.15, 0.32)])", "isotonic_volume(0.45, 0.23)",
    # infusions
    "flow_rate(1000, 6.5)", "drip_rate(750, 300, 20)", "rate_for_dose(7.5, 3200, 76, 'min')",
    "dose_for_rate(14.25, 1600, 68, 'min')", "rate_for_dose(1.5, 0.5, None, 'h')", "infusion_time(250, 62.5)",
    # nutrition
    "grams_in(690, 70)", "dextrose_kcal(483)", "protein_kcal(92.5)", "lipid_kcal(240, 2.0)",
    "nitrogen(92.5)", "npc_n_ratio(2122, 92.5)", "pn_osmolarity(483, 92.5, 135, 2400)",
    # pharmacokinetics
    "k_from_levels(28.4, 1.5, 6.2, 9.0)", "half_life(0.173)", "k_from_half_life(5.5)",
    "vd_from_c0(750, 17.3)", "clearance(0.126, 43.5)",
    "bolus_conc(600, 38, 0.14, 7.5)", "infusion_conc(32, 47, 0.11, 9)", "css_infusion(32, 5.17)",
    "loading_dose(18, 42, 0.92, 1.0)", "maintenance_rate(12, 4.8, 1.0, 0.75)",
    "maintenance_dose(14.5, 5.2, 8)", "css_avg(750, 5.2, 8, 1.0, 0.8)",
    "accumulation(0.0866, 12)", "ss_bolus(500, 36, 0.13, 8)", "ss_infusion(1250, 52, 0.105, 12, 1.5)",
    "oral_conc(500, 35, 1.2, 0.15, 3.4, 0.8)", "oral_tmax(1.35, 0.128)", "oral_cmax(400, 28, 1.35, 0.128, 0.72)",
    "auc_trapezoid([0, 1, 2, 4, 8, 12], [0, 14.2, 18.6, 15.1, 9.3, 5.8])",
    "auc_log_trapezoid([0, 1, 2, 4, 8, 12], [0, 14.2, 18.6, 15.1, 9.3, 5.8])",
    "auc_extrapolated(5.8, 0.121)", "bioavailability(88.4, 500, 112.7, 250)",
    "mm_css(350, 580, 4.6)", "mm_rate(14.2, 580, 4.6)", "mm_parameters(300, 8.6, 400, 17.4)",
    "albumin_corrected(8.4, 2.3)", "albumin_corrected(6.1, 1.9, 0.1, 0.1)",
    "levels_to_parameters(24.6, 2.0, 7.1, 9.0, 1000, 1.0, 12.0)",
    "interval_for_targets(0.1155, 30, 7.5, 1.0)", "dose_for_peak(32, 0.1155, 44, 1.0, 13.0)",
    "auc24_from_levels(31.4, 8.2, 0.1155, 1.0, 12.0)", "auc24_from_dose(2000, 4.8)",
    # clinical formulas
    "corrected_calcium(7.2, 2.1)", "anion_gap(138, 101, 18)", "anion_gap(142, 104, 24, 4.2)",
    "serum_osmolality(148, 320, 44)", "expected_pco2(14)", "free_water_deficit(68, 158)",
    "qtc_bazett(432, 88)", "insulin_tdd(94, 0.45)", "correction_factor(42)", "carb_ratio(55)",
    "mme(45, 1.5)", "equianalgesic(120, 30, 20, 0.25)",
    "cyp2d6_phenotype(0)", "cyp2d6_phenotype(0.5)", "cyp2d6_phenotype(1.25)", "cyp2d6_phenotype(2.25)",
    "cyp2d6_phenotype(3.0)",
    # biostatistics
    "(lambda t: (t.risk_treated, t.risk_control, t.rr, t.arr, t.rrr, t.nnt, t.odds_ratio))(TwoByTwo(18, 94, 31, 79))",
    "TwoByTwo(18, 94, 31, 79).rr_ci()", "TwoByTwo(18, 94, 31, 79).or_ci()",
    "(lambda d: (d.sensitivity, d.specificity, d.ppv, d.npv, d.lr_pos, d.lr_neg, d.accuracy, d.prevalence))(Diagnostic(84, 26, 16, 174))",
    "nnt(0.0375)", "nnt(0.0375, False)", "post_test_probability(0.12, 6.4)",
    "p_from_z(1.96)", "p_from_z(2.58, False)", "ci_mean(118.4, 16.2, 48)", "ci_proportion(0.37, 240)",
    "chi_square_2x2(18, 94, 31, 79)",
    # pharmacoeconomics and business
    "icer(14800, 9.2, 11200, 8.65)", "present_value(2500, 0.035, 7)", "qalys([(2.5, 0.78), (3.0, 0.62)])",
    "gross_margin(486000, 391000)", "markup(132.5, 104)", "inventory_turnover(1450000, 168000)",
    "days_of_inventory(8.63)", "break_even_units(74500, 28.4, 11.75)", "reimbursement(214.6, 0.165, 1.45)",
    "pdc([(1, 30), (31, 30), (61, 30)], 1, 90)", "pdc([(1, 30), (15, 30)], 1, 90)",
    "pdc([(1, 30), (45, 30), (80, 30)], 1, 120)", "mpr([(1, 30), (15, 30), (40, 30)], 90)",
    # physical pharmacy and compounding
    "fraction_ionized(3.5, 7.4)", "fraction_ionized(9.4, 7.4, acid=False)", "fraction_ionized(4.76, 4.76)",
    "henderson_hasselbalch(4.76, 0.12, 0.08)", "buffer_ratio(7.21, 7.4)", "buffer_capacity(0.15, 7.21, 7.4)",
    "zero_order(250, 3.2, 40)", "first_order(250, 0.0138, 40)", "t90_first_order(0.0138)",
    "t90_zero_order(250, 3.2)", "arrhenius_k(0.0086, 25, 83000, 40)", "q10_shelf_life(18, 25, 4)",
    "noyes_whitney(8.4e-6, 142, 2.6, 0.48, 0.012)", "stokes_velocity(0.0024, 1.18, 1.01, 0.045)",
    "hlb_blend([(4.3, 0.35), (16.7, 0.65)])", "hlb_split(11.5, 16.7, 4.3)",
    "minimum_weighable_quantity(6)", "minimum_weighable_quantity(6.5, 0.02)",
    "displacement_base(24, 2.0, 0.2, 0.75)", "percent_error(118.5, 120)",
]


def norm(v):
    """A comparable, stable form: floats to 12 significant digits, containers element by element."""
    if isinstance(v, bool):
        return v
    if isinstance(v, float):
        return 0.0 if v == 0 else float(f'{v:.12g}')
    if isinstance(v, (list, tuple)):
        return [norm(x) for x in v]
    if isinstance(v, dict):
        return {k: norm(v[k]) for k in sorted(v)}
    return v


def main():
    # CPython side
    env = {'__builtins__': __builtins__}
    exec('from pharmacy import *', env)
    want = []
    for c in CALLS:
        want.append(norm(eval(c, env)))

    # browser side: one program that prints every value as JSON
    prog = ('import json\nfrom pharmacy import *\n'
            'def _n(v):\n'
            '    if isinstance(v, bool): return v\n'
            '    if isinstance(v, float): return 0.0 if v == 0 else float("%.12g" % v)\n'
            '    if isinstance(v, (list, tuple)): return [_n(x) for x in v]\n'
            '    if isinstance(v, dict): return dict((k, _n(v[k])) for k in sorted(v))\n'
            '    return v\n'
            'out = []\n'
            + ''.join(f'out.append(_n({c}))\n' for c in CALLS)
            + 'print(json.dumps(out))\n')
    res = run_requests([{'mode': 'run', 'src': prog, 'stdin': None, 'limit': 120000}])[0]
    if res.get('result') != 'ok':
        print('browser run failed:', res.get('result'))
        print((res.get('tb') or res.get('out') or '')[:3000])
        return 1
    got = json.loads(res['out'].strip().splitlines()[-1])

    bad = 0
    for call, g, w in zip(CALLS, got, want):
        if norm(g) != w:
            bad += 1
            print(f'DIFFERS {call}\n  browser: {g!r}\n  CPython: {w!r}')
    print(f'{len(CALLS)} calls checked in the browser and in CPython; {bad} differ')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
