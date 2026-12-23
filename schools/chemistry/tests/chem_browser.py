"""Check that the in-page `chem` module computes exactly what CPython does: run a long list of calls through
Brython in the browser and compare every value with the same call under CPython.
usage: python3 tests/chem_browser.py"""
import sys, json
sys.path.insert(0, '/home/claude/chemistry/src')
sys.path.insert(0, '/home/claude/chemistry/toolkit')
import chem
from pycheck import run_requests

CALLS = [
    # constants
    "GAS_CONSTANT", "FARADAY", "R_L_ATM", "VACUUM_PERMITTIVITY", "HARTREE", "BOHR_RADIUS", "PLANCK * LIGHT_SPEED",
    # elements and formulas
    "element('Fe')", "element(79)", "element('sodium')", "atomic_weight('Cl')", "atomic_weight('D')",
    "parse_formula('Ca3[Al(OH)6]2')", "parse_formula('CuSO4.5H2O')", "parse_formula('K4[Fe(CN)6]')",
    "formula_charge('SO4^2-')", "formula_charge('[Fe(CN)6]4-')", "formula_charge('NH4+')",
    "hill({'O': 1, 'H': 6, 'C': 2})", "hill('NaC2H3O2')", "molar_mass('C6H12O6')", "molar_mass('Al2(SO4)3')",
    "molar_mass({'Fe': 0.95, 'O': 1})", "percent_composition('C8H10N4O2')", "moles(36.03, 'H2O')", "grams(0.25, 'CaCO3')",
    "empirical_formula({'C': 40.00, 'H': 6.71, 'O': 53.29})", "empirical_formula({'Fe': 72.36, 'O': 27.64})",
    "molecular_formula('CH2O', 180.2)", "unsaturation('C8H10N4O2')", "isotopes('Cl')",
    "monoisotopic_mass('C8H10N4O2')", "monoisotopic_mass('C8H11N4O2+')",
    "isotope_pattern('CH2Cl2')", "isotope_pattern('C6H4Br2', 0.5)", "isotope_pattern('C20H25N3O')",
    # stoichiometry
    "balance('Fe + O2 -> Fe2O3')", "balance('KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2')",
    "balance('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O')", "balance('Cr2O7^2- + I- + H+ -> Cr^3+ + I2 + H2O')",
    "balance_coefficients('Ca3(PO4)2 + SiO2 + C -> CaSiO3 + P4 + CO')",
    "balance_coefficients('K4[Fe(CN)6] + H2SO4 + H2O -> K2SO4 + FeSO4 + (NH4)2SO4 + CO')",
    "theoretical_yield('Fe2O3 + CO -> Fe + CO2', {'Fe2O3': 159.69, 'CO': 28.01}, 'Fe')", "percent_yield(7.5, 9.2)",
    # gases and solutions
    "ideal_gas(P=1.0, n=1.0, T=273.15)", "ideal_gas(P=0.95, V=1.5, T=310.0)", "ideal_gas(V=2.5, n=0.11, T=298.15)",
    "vdw_pressure(1.0, 1.0, 300.0, 3.592, 0.04267)", "dilute(c1=12.0, c2=0.50, v2=250.0)", "dilute(c1=1.0, v1=10.0, v2=250.0)",
    "freezing_point_depression(1.86, 0.25, 2)", "boiling_point_elevation(0.512, 1.5)", "osmotic_pressure(0.30, 310.15)",
    "clausius_clapeyron(1.0, 373.15, 363.15, 40.7)", "heat(250.0, 4.184, 15.0)",
    # thermodynamics and equilibrium
    "gibbs(-92.2, -198.7)", "K_from_dG(-33.0)", "dG_from_K(1.8e-5)", "dG_nonstandard(-33.0, 12.5, 310.15)",
    "vant_hoff(6.0e5, 298.15, 500.0, -92.2)", "quadratic(1, -3, 2)", "quadratic(1, 1e8, 1)", "quadratic(1, 0, 1)",
    "equilibrium(50.0, {'H2': 1.0, 'I2': 1.0, 'HI': 0.0}, {'H2': -1, 'I2': -1, 'HI': 2})",
    "equilibrium(0.50, {'N2': 1.0, 'H2': 3.0, 'NH3': 0.0}, {'N2': -1, 'H2': -3, 'NH3': 2})",
    "equilibrium(4.6e-3, {'N2O4': 0.10, 'NO2': 0.0}, {'N2O4': -1, 'NO2': 2})",
    "ksp_solubility(1.8e-10)", "ksp_solubility(3.9e-11, 1, 2)", "ksp_solubility(1.8e-10, 1, 1, common_anion=0.10)",
    # acids and bases
    "pH_strong(c_acid=0.01)", "pH_strong(c_acid=1e-8)", "pH_strong(c_base=1.0)", "alpha(7.40, [2.15, 7.20, 12.35])",
    "pH_solution([(0.10, [6.35, 10.33], 0)], strong=0.10)", "pH_solution([(0.02, [2.15, 7.20, 12.35], 0), (0.015, [9.25], 1)], strong=0.031)",
    "pH_weak_acid(0.10, 4.76)", "pH_weak_acid(1e-6, 4.76)", "pH_weak_base(0.10, 4.75)", "henderson_hasselbalch(7.20, 0.061, 0.039)",
    "buffer_capacity(4.5, 0.10, 4.76)", "equivalence_volume(0.050, 20.0, 0.100, 2)",
    "titration_pH(0.100, 25.0, 0.100, 10.0)", "titration_pH(0.100, 25.0, 0.100, 25.0)", "titration_pH(0.100, 25.0, 0.100, 12.5, pKas=[4.76])",
    "titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[4.76])", "titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[9.25], titrant='acid')",
    "titration_pH(0.100, 25.0, 0.100, 37.5, pKas=[1.92, 6.27])", "titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[6.35, 10.33], titrant='acid', z0=0)",
    "net_charge(7.0, [(2.34, 0), (9.60, 1)])", "isoelectric_point([(2.18, 0), (8.95, 1), (10.53, 1)])",
    # kinetics
    "zero_order(1.0, 0.03, 12.0)", "first_order(1.0, 0.0693, 10.0)", "second_order(0.5, 0.2, 10.0)", "half_life(1, 0.0693)",
    "half_life(2, 0.2, 0.5)", "arrhenius_k(1e13, 100.0, 300.0)", "activation_energy(1.2e-4, 298.15, 4.9e-4, 308.15)",
    "eyring_k(85.0, -20.0, 298.15)", "rk4(lambda t, y: -0.7 * y, 2.0, 0.0, 5.0, 50)[-1]",
    "rk4(lambda t, y: [-1.0 * y[0], 1.0 * y[0] - 0.5 * y[1], 0.5 * y[1]], [1.0, 0.0, 0.0], 0.0, 10.0, 100)[-1]",
    "michaelis_menten(2.0, 10.0, 3.0)", "inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5)", "inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5, 'mixed', 6.0)",
    "lineweaver_burk([0.5, 1.0, 2.0, 4.0, 8.0], [1.71, 3.0, 4.8, 6.86, 8.73])", "mm_fit([0.5, 1.0, 2.0, 4.0, 8.0], [1.8, 2.9, 4.9, 6.7, 8.9])",
    "hill_saturation(26.0, 20.0, 2.8)", "binding_fraction(3.0, 1.5)",
    # electrochemistry and ions
    "nernst(1.10, 2, 10.0)", "dG_from_E(2, 1.10)", "K_from_E0(1, 0.25)", "electrolysis_mass(2.00, 3600, 63.546, 2)",
    "ionic_strength([(0.20, 1), (0.10, -2)])", "activity_coefficient(2, 0.01)", "activity_coefficient(1, 0.05, 0.9)",
    "transport_dG(0.012, 0.145, 1, 0.070)",
    # quantum chemistry and spectroscopy
    "photon_energy(500.0)", "photon_kj_per_mol(450.0)", "wavelength_from_energy(3.2e-19)", "wavenumber(2500.0)",
    "wavenumber_to_kj(1715.0)", "frequency(600.0)", "beer_lambert(A=0.42, epsilon=6220)", "beer_lambert(epsilon=1.2e4, b=0.5, c=2.0e-5)",
    "absorbance(0.25)", "transmittance(0.6)", "hydrogen_energy(2)", "rydberg_wavelength(2, 3)", "rydberg_wavelength(1, 2, Z=2)",
    "particle_in_box(2, 1e-9)", "reduced_mass(1.00782503223, 34.968852682)", "harmonic_wavenumber(516.0, 1.00782503223, 34.968852682)",
    "force_constant(2143.0, 12.0, 15.99491461957)", "rotational_constant(112.8, 12.0, 15.99491461957)",
    "boltzmann_ratio(4.0e-21, 300.0, 3, 1)", "de_broglie(9.1093837139e-31, 1.0e6)",
    "jacobi_eigen([[2.0, -1.0, 0.0], [-1.0, 2.0, -1.0], [0.0, -1.0, 2.0]])[0]",
    "[[round(x, 9) + 0.0 for x in v] for v in jacobi_eigen([[2.0, -1.0, 0.0], [-1.0, 2.0, -1.0], [0.0, -1.0, 2.0]])[1]]",
    "huckel(4, [(0, 1), (1, 2), (2, 3)])", "huckel(6, [(i, (i + 1) % 6) for i in range(6)])", "huckel(10, [(0,1),(1,2),(2,3),(3,4),(4,5),(5,6),(6,7),(7,8),(8,9),(9,0),(4,9)])",
    "huckel(2, [(0, 1)], h_atoms={1: 1.0})", "huckel_pi_energy(huckel(6, [(i, (i + 1) % 6) for i in range(6)]), 6)",
    "nmr_hz(7.26, 400.0)", "nmr_ppm(7.0, 400.0)", "pascal_row(6)", "multiplicity(3)",
    # statistics for measurements
    "mean([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198])", "stdev([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198])",
    "rsd([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198])", "pooled_stdev([[10.1, 10.3, 9.9, 10.2], [12.0, 11.7, 12.2]])",
    "round_sig(0.012345, 3)", "t_critical(4)", "t_critical(9, 0.99)", "t_critical(60, 0.90)", "f_critical(4, 4)", "f_critical(6, 9, 0.05, False)",
    "confidence_interval([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198])", "t_test_mean([98.6, 98.9, 99.4, 98.8], 100.0)",
    "t_test_two([10.1, 10.3, 9.9, 10.2], [12.0, 11.7, 12.2])", "t_test_two([10.1, 10.3, 9.9, 10.2], [12.0, 11.7, 12.2], pooled=False)",
    "q_test([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198, 2.514])", "q_critical(8)", "q_critical(5, 0.99)",
    "grubbs([3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198, 2.514])", "grubbs_critical(8)", "grubbs_critical(6, 0.01)", "grubbs_critical(10, 0.05, False)",
    "linear_fit([0.000, 0.100, 0.200, 0.300, 0.400, 0.500], [0.00, 12.36, 24.83, 35.91, 48.79, 60.42])",
    "calibration_unknown(linear_fit([0.000, 0.100, 0.200, 0.300, 0.400, 0.500], [0.00, 12.36, 24.83, 35.91, 48.79, 60.42]), [29.32, 29.16, 29.51])",
    "detection_limit(0.012, 120.7)", "propagate_sum([0.03, 0.04])", "propagate_product(200.0, [0.003, 0.004])",
    # biochemistry
    "peptide_formula('GA')", "peptide_mass('ACDEFGHIKLMNPQRSTVWY')", "peptide_mass('YGGFM', monoisotopic=True)", "AMINO_ACIDS['W']",
]


def plain(v):
    """Tuples as lists and dict keys in order, so that a value compares with what JSON gives back."""
    if isinstance(v, (list, tuple)):
        return [plain(x) for x in v]
    if isinstance(v, dict):
        return {str(k): plain(v[k]) for k in sorted(v)}
    return v


def close(g, w):
    """The same value: exact for whole numbers and text, and to 11 significant figures for floats (the browser's
    arithmetic is the same IEEE arithmetic, but its math functions can differ in the last bit)."""
    if isinstance(w, bool) or isinstance(g, bool):
        return g is w
    if isinstance(w, float) or isinstance(g, float):
        if not isinstance(g, (int, float)) or not isinstance(w, (int, float)):
            return False
        if g != g or w != w:
            return g != g and w != w
        return abs(g - w) <= 1e-11 * max(abs(g), abs(w))
    if isinstance(w, list):
        return isinstance(g, list) and len(g) == len(w) and all(close(x, y) for x, y in zip(g, w))
    if isinstance(w, dict):
        return isinstance(g, dict) and sorted(g) == sorted(w) and all(close(g[k], w[k]) for k in w)
    return g == w


def main():
    # CPython side
    env = {'__builtins__': __builtins__}
    exec('from chem import *', env)
    want = [plain(eval(c, env)) for c in CALLS]

    # browser side: one program that prints every value as JSON. Floats go out as they are: formatting them with
    # "%.12g" in the browser's Python loses digits of very small numbers, so the comparing is done here.
    prog = ('import json\nfrom chem import *\n'
            'def _p(v):\n'
            '    if isinstance(v, (list, tuple)): return [_p(x) for x in v]\n'
            '    if isinstance(v, dict): return dict((str(k), _p(v[k])) for k in sorted(v))\n'
            '    return v\n'
            'out = []\n'
            + ''.join(f'out.append(_p({c}))\n' for c in CALLS)
            + 'print(json.dumps(out))\n')
    res = run_requests([{'mode': 'run', 'src': prog, 'stdin': None, 'limit': 200000}])[0]
    if res.get('result') != 'ok':
        print('browser run failed:', res.get('result'))
        print((res.get('tb') or res.get('out') or '')[:3000])
        return 1
    got = json.loads(res['out'].strip().splitlines()[-1])

    bad = 0
    for call, g, w in zip(CALLS, got, want):
        if not close(g, w):
            bad += 1
            print(f'DIFFERS {call}\n  browser: {g!r}\n  CPython: {w!r}')
    print(f'{len(CALLS)} calls checked in the browser and in CPython; {bad} differ')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
