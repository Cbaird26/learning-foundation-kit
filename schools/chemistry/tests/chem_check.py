"""Check src/chem.py against independent calculations: SciPy and NumPy routines, closed forms worked a second way,
conservation laws, and textbook values. Any FAIL line is a real disagreement.
usage: python3 tests/chem_check.py"""
import sys, math, random
sys.path.insert(0, '/home/claude/chemistry/src')
import numpy as np
from scipy import stats, optimize
import chem

fails, checks = [], 0


def eq(name, got, want, tol=1e-9):
    global checks
    checks += 1
    ok = abs(got - want) <= tol * max(1.0, abs(want))
    if not ok:
        fails.append(f'FAIL {name}: got {got!r}, want {want!r}')


def same(name, got, want):
    global checks
    checks += 1
    if got != want:
        fails.append(f'FAIL {name}: got {got!r}, want {want!r}')


def raises(name, fn):
    global checks
    checks += 1
    try:
        fn()
    except ValueError:
        return
    except Exception as e:
        fails.append(f'FAIL {name}: raised {type(e).__name__}, want ValueError')
        return
    fails.append(f'FAIL {name}: no error raised')


# ---------- constants ----------
eq('R', chem.GAS_CONSTANT, 8.314462618, 1e-9)
eq('F', chem.FARADAY, 96485.33212, 1e-9)
eq('R in L atm', chem.R_L_ATM, 0.082057366, 1e-8)
eq('eps0 (CODATA 2022: 8.8541878188e-12)', chem.VACUUM_PERMITTIVITY, 8.8541878188e-12, 2e-10)
eq('Hartree (CODATA 2022: 4.3597447222060e-18)', chem.HARTREE, 4.3597447222060e-18, 1e-11)
eq('Bohr radius from its definition', 4 * math.pi * chem.VACUUM_PERMITTIVITY * chem.HBAR ** 2 / (chem.ELECTRON_MASS * chem.ELEMENTARY_CHARGE ** 2), chem.BOHR_RADIUS, 2e-9)
eq('Rydberg from its definition', chem.FINE_STRUCTURE ** 2 * chem.ELECTRON_MASS * chem.LIGHT_SPEED / (2 * chem.PLANCK), chem.RYDBERG, 2e-9)

# ---------- elements and formulas ----------
same('element by symbol', chem.element('Fe')['Z'], 26)
same('element by number', chem.element(79)['symbol'], 'Au')
same('element by name', chem.element('sodium')['symbol'], 'Na')
raises('unknown element', lambda: chem.element('Xx'))
raises('no standard weight', lambda: chem.atomic_weight('Tc'))
W = chem.atomic_weight
for f, want in [
    ('H2O', 2 * W('H') + W('O')), ('Ca(OH)2', W('Ca') + 2 * W('O') + 2 * W('H')),
    ('CuSO4.5H2O', W('Cu') + W('S') + 9 * W('O') + 10 * W('H')), ('CuSO4\u00b75H2O', W('Cu') + W('S') + 9 * W('O') + 10 * W('H')),
    ('Al2(SO4)3', 2 * W('Al') + 3 * W('S') + 12 * W('O')), ('K4[Fe(CN)6]', 4 * W('K') + W('Fe') + 6 * W('C') + 6 * W('N')),
    ('[Fe(CN)6]4-', W('Fe') + 6 * W('C') + 6 * W('N')), ('SO4^2-', W('S') + 4 * W('O')), ('NH4+', W('N') + 4 * W('H')),
    ('(NH4)2SO4', 2 * W('N') + 8 * W('H') + W('S') + 4 * W('O')), ('Na2CO3.10H2O', 2 * W('Na') + W('C') + 13 * W('O') + 20 * W('H')),
    ('C6H5CH3', 7 * W('C') + 8 * W('H')), ('Mg3(PO4)2', 3 * W('Mg') + 2 * W('P') + 8 * W('O')),
    ('Co(NH3)6Cl3', W('Co') + 6 * W('N') + 18 * W('H') + 3 * W('Cl')), ('D2O', 2 * 2.01410177812 + W('O')),
]:
    eq('molar_mass ' + f, chem.molar_mass(f), want, 1e-12)
for f, q in [('SO4^2-', -2), ('NH4+', 1), ('[Fe(CN)6]4-', -4), ('Fe^3+', 3), ('H2O', 0), ('Cl-', -1), ('MnO4^-', -1), ('Ca^2+', 2), ('[Cu(NH3)4]2+', 2)]:
    same('formula_charge ' + f, chem.formula_charge(f), q)
same('parse Ca(OH)2', chem.parse_formula('Ca(OH)2'), {'Ca': 1, 'O': 2, 'H': 2})
same('parse nested', chem.parse_formula('Ca3[Al(OH)6]2'), {'Ca': 3, 'Al': 2, 'O': 12, 'H': 12})
same('parse two-letter symbols', chem.parse_formula('NaClO4'), {'Na': 1, 'Cl': 1, 'O': 4})
same('parse CO vs Co', (chem.parse_formula('CO'), chem.parse_formula('Co')), ({'C': 1, 'O': 1}, {'Co': 1}))
raises('bad formula', lambda: chem.parse_formula('H2O)'))
raises('unknown symbol', lambda: chem.parse_formula('Xy2'))
raises('empty formula', lambda: chem.parse_formula(''))
eq('molar mass of glucose', chem.molar_mass('C6H12O6'), 180.156, 1e-5)
eq('molar mass of sulfuric acid', chem.molar_mass('H2SO4'), 98.072, 1e-5)
eq('percent composition sums to 100', sum(chem.percent_composition('C8H10N4O2').values()), 100.0, 1e-12)
eq('percent H in water', chem.percent_composition('H2O')['H'], 100 * 2 * 1.0080 / 18.015, 1e-9)
same('hill with carbon', chem.hill({'O': 1, 'H': 6, 'C': 2}), 'C2H6O')
same('hill without carbon', chem.hill('SO4H2'), 'H2O4S')
same('hill with carbon and others', chem.hill('NaC2H3O2'), 'C2H3NaO2')
same('empirical CH2O', chem.empirical_formula({'C': 40.00, 'H': 6.71, 'O': 53.29}), 'CH2O')
same('empirical C2H6O', chem.empirical_formula({'C': 52.14, 'H': 13.13, 'O': 34.73}), 'C2H6O')
same('empirical Fe2O3', chem.empirical_formula({'Fe': 69.94, 'O': 30.06}), 'Fe2O3')
same('empirical P2O5', chem.empirical_formula({'P': 43.64, 'O': 56.36}), 'O5P2')
same('empirical from masses', chem.empirical_formula({'C': 2.4022, 'H': 0.4032, 'O': 3.1998}), 'CH2O')
same('empirical C2HCl (ratio needs a multiplier)', chem.empirical_formula({'C': 24.02, 'H': 1.008, 'Cl': 35.45}), 'C2HCl')
same('empirical with a 1.5 ratio', chem.empirical_formula({'Fe': 72.36, 'O': 27.64}), 'Fe3O4')
eq('molar mass from a dict of counts', chem.molar_mass({'Fe': 0.95, 'O': 1}), 0.95 * W('Fe') + W('O'), 1e-12)
same('molecular formula', chem.molecular_formula('CH2O', 180.2), 'C6H12O6')
eq('moles', chem.moles(36.03, 'H2O'), 2.0, 1e-9)
eq('grams', chem.grams(0.5, 'NaCl'), 0.5 * (22.990 + 35.45), 1e-12)
for f, want in [('C6H6', 4), ('C6H12O6', 1), ('C8H10N4O2', 6), ('C2H5Cl', 0), ('C5H5N', 4), ('C3H6O', 1), ('C10H8', 7), ('C2H3N', 2)]:
    eq('unsaturation ' + f, chem.unsaturation(f), want)
eq('monoisotopic glucose', chem.monoisotopic_mass('C6H12O6'), 6 * 12 + 12 * 1.00782503223 + 6 * 15.99491461957, 1e-13)
eq('monoisotopic glucose (literature 180.0634)', chem.monoisotopic_mass('C6H12O6'), 180.0634, 3e-7)
eq('monoisotopic caffeine (literature 194.0804)', chem.monoisotopic_mass('C8H10N4O2'), 194.0804, 3e-7)
eq('protonated caffeine loses an electron mass', chem.monoisotopic_mass('C8H11N4O2+'), chem.monoisotopic_mass('C8H11N4O2') - 0.000548579909, 1e-12)
eq('monoisotopic CHBr3 uses 79Br', chem.monoisotopic_mass('CHBr3'), 12 + 1.00782503223 + 3 * 78.9183376, 1e-13)


# isotope patterns against a direct polynomial convolution of the abundances with NumPy
def np_pattern(counts, table):
    poly = np.array([1.0])
    base = 0
    for s, n in counts.items():
        iso = table[s]
        lo = min(a for a, _, _ in iso)
        p = np.zeros(max(a for a, _, _ in iso) - lo + 1)
        for a, _, f in iso:
            p[a - lo] = f
        for _ in range(n):
            poly = np.convolve(poly, p)
        base += lo * n
    return base, 100 * poly / poly.max()


TABLE = {s: chem.isotopes(s) for s in ('H', 'C', 'N', 'O', 'S', 'Cl', 'Br', 'Si')}
for f in ('CH3Cl', 'CH2Cl2', 'C2H5Br', 'C6H4Br2', 'C6H12O6', 'C2H6S', 'C10H14N2', 'C6H3Cl3', 'C3H9SiCl'):
    cnt = chem.parse_formula(f)
    base, want = np_pattern(cnt, TABLE)
    got = {a: i for a, _, i in chem.isotope_pattern(f, threshold=0)}
    for k, w in enumerate(want):
        if w > 1e-6:
            eq(f'isotope_pattern {f} at {base + k}', got.get(base + k, 0.0), w, 1e-9)
pat = chem.isotope_pattern('CH3Cl')
eq('CH3Cl M+2 is about 32% of M', [i for a, _, i in pat if a == 52][0], 100 * 0.2424 / 0.7576, 2e-3)
eq('CH3Cl M is the tallest peak', [i for a, _, i in pat if a == 50][0], 100.0)
eq('mean exact mass of the M peak is the monoisotopic mass', [m for a, m, _ in pat if a == 50][0], chem.monoisotopic_mass('CH3Cl'), 1e-12)
br2 = {a: i for a, _, i in chem.isotope_pattern('C6H4Br2')}
eq('two bromines: M+2 is the tallest', max(br2, key=br2.get), 236)
raises('isotope data missing', lambda: chem.isotope_pattern('UO2'))

# ---------- stoichiometry: every balanced equation conserves atoms and charge ----------
EQS = [
    ('Fe + O2 -> Fe2O3', ([4, 3], [2])), ('C3H8 + O2 -> CO2 + H2O', ([1, 5], [3, 4])),
    ('KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', ([2, 16], [2, 2, 8, 5])), ('Cu + HNO3 -> Cu(NO3)2 + NO + H2O', ([3, 8], [3, 2, 4])),
    ('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O', ([1, 5, 8], [1, 5, 4])), ('Cr2O7^2- + I- + H+ -> Cr^3+ + I2 + H2O', ([1, 6, 14], [2, 3, 7])),
    ('H2 + O2 -> H2O', ([2, 1], [2])), ('Al + HCl -> AlCl3 + H2', ([2, 6], [2, 3])), ('C6H12O6 + O2 -> CO2 + H2O', ([1, 6], [6, 6])),
    ('Ca3(PO4)2 + SiO2 + C -> CaSiO3 + P4 + CO', ([2, 6, 10], [6, 1, 10])), ('NH3 + O2 -> NO + H2O', ([4, 5], [4, 6])),
    ('Fe2O3 + CO -> Fe + CO2', ([1, 3], [2, 3])), ('P4O10 + H2O -> H3PO4', ([1, 6], [4])), ('N2 + H2 <=> NH3', ([1, 3], [2])),
    ('Zn + Ag+ -> Zn^2+ + Ag', ([1, 2], [1, 2])), ('2 H2 + O2 -> 2 H2O', ([2, 1], [2])), ('C2H5OH + O2 -> CO2 + H2O', ([1, 3], [2, 3])),
    ('K4[Fe(CN)6] + H2SO4 + H2O -> K2SO4 + FeSO4 + (NH4)2SO4 + CO', ([1, 6, 6], [2, 1, 3, 6])),
    ('S2O3^2- + I2 -> S4O6^2- + I-', ([2, 1], [1, 2])), ('Na2CO3 + HCl -> NaCl + H2O + CO2', ([1, 2], [2, 1, 1])),
]
for text, want in EQS:
    got = chem.balance_coefficients(text)
    same('balance ' + text, got, want)
    left, right = chem._split_equation(text)
    tot, q = {}, 0
    for sgn, names, coefs in ((1, left, got[0]), (-1, right, got[1])):
        for s, k in zip(names, coefs):
            q += sgn * k * chem.formula_charge(s)
            for el, n in chem.parse_formula(s).items():
                tot[el] = tot.get(el, 0) + sgn * k * n
    same('conservation in ' + text, (all(v == 0 for v in tot.values()), q), (True, 0))
same('balance text', chem.balance('Fe + O2 -> Fe2O3'), '4 Fe + 3 O2 -> 2 Fe2O3')
same('balance text with ions', chem.balance('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O'), 'MnO4^- + 5 Fe^2+ + 8 H+ -> Mn^2+ + 5 Fe^3+ + 4 H2O')
raises('two independent reactions', lambda: chem.balance('H2 + O2 -> H2O + H2O2'))
raises('cannot balance', lambda: chem.balance('H2 -> O2'))
raises('no arrow', lambda: chem.balance('H2 + O2'))
g, lim = chem.theoretical_yield('H2 + O2 -> H2O', {'H2': 4.0, 'O2': 40.0}, 'H2O')
eq('theoretical yield', g, 4.0 / chem.molar_mass('H2') * chem.molar_mass('H2O'), 1e-12)
same('limiting reactant', lim, 'H2')
g, lim = chem.theoretical_yield('Fe2O3 + CO -> Fe + CO2', {'Fe2O3': 159.69, 'CO': 28.01}, 'Fe')
same('limiting CO', lim, 'CO')
eq('yield from limiting CO', g, 28.01 / chem.molar_mass('CO') / 3 * 2 * chem.molar_mass('Fe'), 1e-12)
eq('percent yield', chem.percent_yield(7.5, 10.0), 75.0)

# ---------- gases and solutions ----------
eq('molar volume at 0 C and 1 atm (22.414 L)', chem.ideal_gas(P=1.0, n=1.0, T=273.15), 22.414, 1e-5)
eq('molar volume at 0 C and 1 bar (22.711 L)', 1000 * chem.ideal_gas(P=1e5, n=1.0, T=273.15, R=chem.GAS_CONSTANT), 22.711, 1e-5)
eq('ideal gas round trip T', chem.ideal_gas(P=2.5, V=3.2, n=0.4), 2.5 * 3.2 / (0.4 * chem.R_L_ATM), 1e-12)
eq('ideal gas n', chem.ideal_gas(P=0.95, V=1.5, T=310.0), 0.95 * 1.5 / (chem.R_L_ATM * 310.0), 1e-12)
raises('ideal gas needs one unknown', lambda: chem.ideal_gas(P=1.0, V=1.0))
eq('van der Waals reduces to ideal', chem.vdw_pressure(1.0, 22.4, 273.15, 0.0, 0.0), chem.ideal_gas(V=22.4, n=1.0, T=273.15), 1e-12)
eq('van der Waals CO2 (a 3.640 bar-ish in atm 3.592, b 0.04267): 1 mol in 1 L at 300 K', chem.vdw_pressure(1.0, 1.0, 300.0, 3.592, 0.04267),
   0.082057366 * 300 / (1 - 0.04267) - 3.592, 1e-8)
eq('dilute v1', chem.dilute(c1=12.0, c2=0.50, v2=250.0), 0.50 * 250.0 / 12.0, 1e-12)
eq('dilute c2', chem.dilute(c1=1.0, v1=10.0, v2=250.0), 0.04, 1e-12)
eq('osmotic pressure', chem.osmotic_pressure(0.30, 310.15), 0.30 * 0.082057366 * 310.15, 1e-8)
eq('freezing point depression', chem.freezing_point_depression(1.86, 0.5, 2), 1.86)
# water: 1 atm at 373.15 K, dHvap 40.7 kJ/mol -> at 363.15 K
eq('Clausius-Clapeyron', chem.clausius_clapeyron(1.0, 373.15, 363.15, 40.7), math.exp(-(40700 / 8.314462618) * (1 / 363.15 - 1 / 373.15)), 1e-9)
eq('heat', chem.heat(250.0, 4.184, 15.0), 250 * 4.184 * 15)

# ---------- thermodynamics and equilibrium ----------
eq('gibbs', chem.gibbs(-92.2, -198.7, 298.15), -92.2 + 298.15 * 0.1987, 1e-12)
eq('K_from_dG round trip', chem.dG_from_K(chem.K_from_dG(-33.0)), -33.0, 1e-12)
eq('K_from_dG(-5.708) is 10 at 298.15 K', chem.K_from_dG(-8.314462618 * 298.15 * math.log(10) / 1000), 10.0, 1e-9)
eq('dG_nonstandard at Q = K is zero', chem.dG_nonstandard(chem.dG_from_K(42.0), 42.0), 0.0, 1e-12)
eq("van 't Hoff", chem.vant_hoff(6.0e5, 298.15, 500.0, -92.2), 6.0e5 * math.exp(-(-92200 / 8.314462618) * (1 / 500.0 - 1 / 298.15)), 1e-9)
same('quadratic', chem.quadratic(1, -3, 2), (1.0, 2.0))
same('quadratic no real roots', chem.quadratic(1, 0, 1), ())
r = chem.quadratic(1, 1e8, 1)
eq('quadratic keeps the small root', r[1], -1e-8, 1e-9)
# H2 + I2 = 2 HI, K = 50, from 1 M each: 2x/(1-x) = sqrt(50)
x = math.sqrt(50) / (2 + math.sqrt(50))
res = chem.equilibrium(50.0, {'H2': 1.0, 'I2': 1.0, 'HI': 0.0}, {'H2': -1, 'I2': -1, 'HI': 2})
eq('equilibrium HI', res['HI'], 2 * x, 1e-10)
eq('equilibrium H2', res['H2'], 1 - x, 1e-10)
# random reactions against SciPy's root finder on the same condition written as Q - K
random.seed(7)
for trial in range(40):
    nu = {'A': -random.choice([1, 2]), 'B': -random.choice([0, 1, 3]), 'C': random.choice([1, 2]), 'D': random.choice([0, 1, 2])}
    nu = {s: v for s, v in nu.items() if v}
    start = {s: random.choice([0.0, 0.0, 0.2, 1.0, 2.5]) if nu[s] > 0 else random.choice([0.3, 1.0, 2.0]) for s in nu}
    K = 10 ** random.uniform(-6, 6)
    res = chem.equilibrium(K, start, nu)
    Q = math.exp(sum(nu[s] * math.log(res[s]) for s in nu))
    eq(f'equilibrium trial {trial}: Q = K', Q / K, 1.0, 1e-7)
    xs = {(res[s] - start[s]) / nu[s] for s in nu}
    eq(f'equilibrium trial {trial}: one extent', max(xs) - min(xs), 0.0, 1e-9)
    lo = max([-start[s] / nu[s] for s in nu if nu[s] > 0]); hi = min([start[s] / -nu[s] for s in nu if nu[s] < 0])
    span = hi - lo
    root = optimize.brentq(lambda t: sum(nu[s] * math.log(start[s] + nu[s] * t) for s in nu) - math.log(K), lo + 1e-14 * span, hi - 1e-14 * span, xtol=1e-15, rtol=1e-14)
    eq(f'equilibrium trial {trial}: SciPy extent', (res['A'] - start['A']) / nu['A'], root, 1e-8)
raises('equilibrium needs a product', lambda: chem.equilibrium(1.0, {'A': 1.0}, {'A': -1}))
eq('Ksp AgCl', chem.ksp_solubility(1.8e-10), math.sqrt(1.8e-10), 1e-9)
eq('Ksp CaF2', chem.ksp_solubility(3.9e-11, 1, 2), (3.9e-11 / 4) ** (1 / 3), 1e-9)
s = chem.ksp_solubility(1.8e-10, 1, 1, common_anion=0.10)
eq('Ksp AgCl in 0.10 M chloride', s * (s + 0.10), 1.8e-10, 1e-9)
s = chem.ksp_solubility(1.1e-12, 2, 1)                     # Ag2CrO4
eq('Ksp Ag2CrO4', (2 * s) ** 2 * s, 1.1e-12, 1e-9)

# ---------- acids and bases ----------
eq('pH 0.01 M strong acid', chem.pH_strong(c_acid=0.01), 2.0, 1e-6)
eq('pH 1e-8 M strong acid', chem.pH_strong(c_acid=1e-8), -math.log10((1e-8 + math.sqrt(1e-16 + 4e-14)) / 2), 1e-12)
eq('pH 0.01 M strong base', chem.pH_strong(c_base=0.01), 12.0, 1e-6)
eq('pH pure water', chem.pH_strong(), 7.0, 1e-12)
eq('pH 1 M strong base (no loss of precision)', chem.pH_strong(c_base=1.0), 14.0, 1e-9)


# weak acid: the exact cubic [H]^3 + Ka[H]^2 - (Kw + Ka C)[H] - Ka Kw = 0, solved with NumPy
def cubic_pH(C, Ka, Kw=1e-14):
    roots = np.roots([1, Ka, -(Kw + Ka * C), -Ka * Kw])
    return -math.log10(max(r.real for r in roots if abs(r.imag) < 1e-12 and r.real > 0))


for C, pKa in [(0.10, 4.76), (1e-3, 4.76), (1e-6, 4.76), (0.05, 9.25), (0.5, 2.0), (1e-4, 7.0), (0.02, 3.17), (1e-7, 4.0)]:
    eq(f'pH_weak_acid({C}, {pKa})', chem.pH_weak_acid(C, pKa), cubic_pH(C, 10 ** -pKa), 1e-8)
eq('0.10 M acetic acid is 2.88', round(chem.pH_weak_acid(0.10, 4.76), 2), 2.88)
eq('0.10 M ammonia is 11.12', round(chem.pH_weak_base(0.10, 4.75), 2), 11.12)
# weak base B at C: [OH] obeys the same cubic with Kb
for C, pKb in [(0.10, 4.75), (1e-3, 3.3), (1e-5, 8.0)]:
    eq(f'pH_weak_base({C}, {pKb})', chem.pH_weak_base(C, pKb), 14 - cubic_pH(C, 10 ** -pKb), 1e-8)
a = chem.alpha(7.40, [2.15, 7.20, 12.35])
eq('alpha sums to 1', sum(a), 1.0, 1e-12)
eq('HPO4/H2PO4 ratio at 7.40', a[2] / a[1], 10 ** (7.40 - 7.20), 1e-10)
eq('alpha at pH = pKa', chem.alpha(4.76, [4.76])[0], 0.5, 1e-12)
# sodium bicarbonate is amphiprotic: close to the mean of the two pKa values
eq('0.10 M NaHCO3', chem.pH_solution([(0.10, [6.35, 10.33], 0)], strong=0.10), (6.35 + 10.33) / 2, 2e-3)
# sodium acetate 0.10 M: hydrolysis, x = sqrt(Kb C)
eq('0.10 M sodium acetate', chem.pH_solution([(0.10, [4.76], 0)], strong=0.10), 14 + math.log10(math.sqrt(1e-14 / 10 ** -4.76 * 0.10)), 1e-4)
eq('0.10 M ammonium chloride', chem.pH_solution([(0.10, [9.25], 1)], strong=-0.10), -math.log10(math.sqrt(10 ** -9.25 * 0.10)), 1e-4)
# an acetate buffer: the exact answer is very close to Henderson-Hasselbalch
eq('buffer 0.10/0.20', chem.pH_solution([(0.30, [4.76], 0)], strong=0.20), chem.henderson_hasselbalch(4.76, 0.20, 0.10), 1e-3)
eq('Henderson-Hasselbalch', chem.henderson_hasselbalch(7.20, 0.061, 0.039), 7.20 + math.log10(0.061 / 0.039), 1e-12)
# the charge balance holds at the answer, for a mixture of a triprotic acid, an amine and salt
comps = [(0.02, [2.15, 7.20, 12.35], 0), (0.015, [9.25], 1), (0.01, [4.76], 0)]
pH = chem.pH_solution(comps, strong=0.031)
xh = 10 ** -pH
bal = xh - 1e-14 / xh + 0.031 + sum(C * sum(f * (z0 - j) for j, f in enumerate(chem.alpha(pH, pk))) for C, pk, z0 in comps)
eq('charge balance of a mixture', bal, 0.0, 1e-12)
# buffer capacity against a numerical derivative of added strong base with respect to pH
def base_needed(pH, C=0.10, pKa=4.76):
    xh = 10 ** -pH
    return C * chem.alpha(pH, [pKa])[1] - xh + 1e-14 / xh
eq('buffer capacity', chem.buffer_capacity(4.5, 0.10, 4.76), (base_needed(4.5 + 1e-5) - base_needed(4.5 - 1e-5)) / 2e-5, 1e-6)
eq('buffer capacity peaks near 0.576 C at pH = pKa', chem.buffer_capacity(4.76, 0.10, 4.76), math.log(10) * 0.10 / 4, 2e-3)
eq('equivalence volume', chem.equivalence_volume(0.100, 25.0, 0.125), 20.0, 1e-12)
eq('equivalence volume diprotic', chem.equivalence_volume(0.050, 20.0, 0.100, 2), 20.0, 1e-12)
# strong acid with strong base
eq('SA-SB before', chem.titration_pH(0.100, 25.0, 0.100, 10.0), -math.log10(0.100 * 15.0 / 35.0), 1e-6)
eq('SA-SB at equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0), 7.0, 1e-9)
eq('SA-SB after', chem.titration_pH(0.100, 25.0, 0.100, 30.0), 14 + math.log10(0.100 * 5.0 / 55.0), 1e-6)
# weak acid with strong base
eq('WA-SB start', chem.titration_pH(0.100, 25.0, 0.100, 0.0, pKas=[4.76]), chem.pH_weak_acid(0.100, 4.76), 1e-10)
eq('WA-SB half-equivalence is close to pKa', chem.titration_pH(0.100, 25.0, 0.100, 12.5, pKas=[4.76]), 4.76, 1e-3)
eq('WA-SB equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[4.76]), 14 + math.log10(math.sqrt(1e-14 / 10 ** -4.76 * 0.050)), 1e-4)
eq('WA-SB after', chem.titration_pH(0.100, 25.0, 0.100, 35.0, pKas=[4.76]), 14 + math.log10(0.100 * 10.0 / 60.0), 1e-4)
# weak base with strong acid
eq('WB-SA start', chem.titration_pH(0.100, 25.0, 0.100, 0.0, pKas=[9.25], titrant='acid'), chem.pH_weak_base(0.100, 4.75), 1e-10)
eq('WB-SA half-equivalence', chem.titration_pH(0.100, 25.0, 0.100, 12.5, pKas=[9.25], titrant='acid'), 9.25, 1e-3)
eq('WB-SA equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[9.25], titrant='acid'), -math.log10(math.sqrt(10 ** -9.25 * 0.050)), 1e-4)
eq('SB-SA at equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0, titrant='acid'), 7.0, 1e-9)
# diprotic acid: first equivalence point near the mean of the pKa values; carbonate titrated with acid
eq('diprotic first equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[1.92, 6.27]), (1.92 + 6.27) / 2, 0.03)
eq('carbonate, first equivalence', chem.titration_pH(0.100, 25.0, 0.100, 25.0, pKas=[6.35, 10.33], titrant='acid', z0=0), (6.35 + 10.33) / 2, 3e-3)
# amino acids
eq('glycine pI', chem.isoelectric_point([(2.34, 0), (9.60, 1)]), 5.97, 1e-3)
eq('lysine pI', chem.isoelectric_point([(2.18, 0), (8.95, 1), (10.53, 1)]), (8.95 + 10.53) / 2, 2e-3)
eq('aspartate pI', chem.isoelectric_point([(1.88, 0), (3.65, 0), (9.60, 1)]), (1.88 + 3.65) / 2, 2e-3)
eq('net charge at the pI', chem.net_charge(chem.isoelectric_point([(2.18, 0), (8.95, 1), (10.53, 1)]), [(2.18, 0), (8.95, 1), (10.53, 1)]), 0.0, 1e-9)
eq('glycine at pH 1', chem.net_charge(1.0, [(2.34, 0), (9.60, 1)]), 1 / (1 + 10 ** (1.0 - 9.60)) - 1 / (1 + 10 ** (2.34 - 1.0)), 1e-12)

# ---------- kinetics ----------
eq('first order', chem.first_order(1.0, 0.0693, 10.0), math.exp(-0.693), 1e-12)
eq('second order', chem.second_order(0.5, 0.2, 10.0), 1 / (2 + 2), 1e-12)
eq('zero order stops at zero', chem.zero_order(1.0, 0.3, 5.0), 0.0)
eq('half-life 1', chem.half_life(1, 0.0693), math.log(2) / 0.0693, 1e-12)
eq('half-life 0', chem.half_life(0, 0.01, 0.5), 25.0, 1e-12)
eq('half-life 2', chem.half_life(2, 0.2, 0.5), 10.0, 1e-12)
eq('first order after one half-life', chem.first_order(2.0, 0.3, chem.half_life(1, 0.3)), 1.0, 1e-12)
eq('second order after one half-life', chem.second_order(2.0, 0.3, chem.half_life(2, 0.3, 2.0)), 1.0, 1e-12)
k1, k2 = chem.arrhenius_k(1e13, 100.0, 300.0), chem.arrhenius_k(1e13, 100.0, 310.0)
eq('activation energy round trip', chem.activation_energy(k1, 300.0, k2, 310.0), 100.0, 1e-10)
eq('Eyring prefactor at 298.15 K (6.21e12 per s)', chem.eyring_k(0.0, 0.0, 298.15), 1.380649e-23 * 298.15 / 6.62607015e-34, 1e-12)
tr = chem.rk4(lambda t, y: -0.7 * y, 2.0, 0.0, 5.0, 500)
eq('rk4 first order', tr[-1][1], 2.0 * math.exp(-3.5), 1e-8)
ka, kb = 1.0, 0.5
tr = chem.rk4(lambda t, y: [-ka * y[0], ka * y[0] - kb * y[1], kb * y[1]], [1.0, 0.0, 0.0], 0.0, 10.0, 2000)
t, y = tr[-1]
eq('rk4 A->B->C intermediate', y[1], ka / (kb - ka) * (math.exp(-ka * t) - math.exp(-kb * t)), 1e-8)
eq('rk4 conserves mass', sum(y), 1.0, 1e-10)
same('rk4 returns steps + 1 points', len(tr), 2001)
eq('Michaelis-Menten at S = Km', chem.michaelis_menten(2.0, 10.0, 2.0), 5.0)
eq('competitive', chem.inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5), 10 * 5 / (2 * 3 + 5), 1e-12)
eq('uncompetitive', chem.inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5, 'uncompetitive'), 10 * 5 / (2 + 3 * 5), 1e-12)
eq('noncompetitive', chem.inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5, 'noncompetitive'), 10 * 5 / (3 * (2 + 5)), 1e-12)
eq('mixed', chem.inhibited_rate(5.0, 10.0, 2.0, 3.0, 1.5, 'mixed', 6.0), 10 * 5 / (3 * 2 + 1.5 * 5), 1e-12)
S = [0.5, 1.0, 2.0, 4.0, 8.0, 16.0]
v = [chem.michaelis_menten(s, 12.0, 3.0) for s in S]
V, K = chem.lineweaver_burk(S, v)
eq('Lineweaver-Burk on exact data: Vmax', V, 12.0, 1e-9)
eq('Lineweaver-Burk on exact data: Km', K, 3.0, 1e-9)
rng = np.random.default_rng(3)
for trial in range(6):
    Vt, Kt = rng.uniform(5, 50), rng.uniform(0.5, 8)
    Sx = np.array([0.25, 0.5, 1, 2, 4, 8, 16, 32.0])
    vx = Vt * Sx / (Kt + Sx) * (1 + rng.normal(0, 0.04, Sx.size))
    V, K = chem.mm_fit(list(Sx), list(vx))
    p, _ = optimize.curve_fit(lambda s, a, b: a * s / (b + s), Sx, vx, p0=[Vt, Kt])
    eq(f'mm_fit trial {trial}: Vmax against SciPy', V, p[0], 1e-6)
    eq(f'mm_fit trial {trial}: Km against SciPy', K, p[1], 1e-6)
eq('Hill at K', chem.hill_saturation(26.0, 26.0, 2.8), 0.5)
eq('Hill n = 1 is simple binding', chem.hill_saturation(3.0, 1.5), chem.binding_fraction(3.0, 1.5), 1e-12)

# ---------- electrochemistry and ions ----------
eq('Nernst slope at 25 C (59.16 mV per decade)', chem.nernst(0.0, 1, 0.1), 0.05916, 1e-4)
eq('Nernst', chem.nernst(1.10, 2, 10.0), 1.10 - 8.314462618 * 298.15 / (2 * 96485.33212) * math.log(10), 1e-10)
eq('dG from E', chem.dG_from_E(2, 1.10), -2 * 96485.33212 * 1.10 / 1000, 1e-9)
eq('K from E0', math.log(chem.K_from_E0(2, 1.10)), 2 * 96485.33212 * 1.10 / (8.314462618 * 298.15), 1e-9)
eq('K, dG and E agree', chem.dG_from_K(chem.K_from_E0(1, 0.25)), chem.dG_from_E(1, 0.25), 1e-10)
eq('electrolysis: copper from 2.00 A for 1 h', chem.electrolysis_mass(2.00, 3600, 63.546, 2), 2.00 * 3600 / (2 * 96485.33212) * 63.546, 1e-9)
eq('ionic strength Na2SO4', chem.ionic_strength([(0.20, 1), (0.10, -2)]), 0.30, 1e-12)
eq('limiting law', math.log10(chem.activity_coefficient(2, 0.01)), -0.51 * 4 * 0.1, 1e-12)
eq('extended law', math.log10(chem.activity_coefficient(1, 0.05, 0.9)), -0.51 * math.sqrt(0.05) / (1 + 3.3 * 0.9 * math.sqrt(0.05)), 1e-12)
eq('transport of a neutral solute', chem.transport_dG(1e-3, 1e-1, T=310.15), 8.314462618 * 310.15 * math.log(100) / 1000, 1e-10)
eq('transport of Na+ out of a cell', chem.transport_dG(0.012, 0.145, 1, 0.070, 310.15), (8.314462618 * 310.15 * math.log(0.145 / 0.012) + 96485.33212 * 0.070) / 1000, 1e-10)

# ---------- quantum chemistry and spectroscopy ----------
eq('photon energy 500 nm', chem.photon_energy(500.0), 6.62607015e-34 * 299792458 / 500e-9, 1e-12)
eq('blue light 450 nm is 265.8 kJ/mol', round(chem.photon_kj_per_mol(450.0), 1), 265.8)
eq('wavelength round trip', chem.wavelength_from_energy(chem.photon_energy(632.8)), 632.8, 1e-12)
eq('wavenumber', chem.wavenumber(500.0), 20000.0, 1e-12)
eq('1000 per cm is 11.96 kJ/mol', chem.wavenumber_to_kj(1000.0), 11.9627, 1e-5)
eq('frequency', chem.frequency(600.0), 299792458 / 600e-9, 1e-12)
eq('Beer-Lambert c', chem.beer_lambert(A=0.42, epsilon=6220), 0.42 / 6220, 1e-12)
eq('Beer-Lambert A', chem.beer_lambert(epsilon=1.2e4, b=0.5, c=2.0e-5), 0.12, 1e-12)
eq('absorbance and transmittance', chem.transmittance(chem.absorbance(0.25)), 0.25, 1e-12)
eq('hydrogen ground state (-13.606 eV)', chem.hydrogen_energy(1) / chem.EV, -13.605693123, 1e-9)
eq('H-alpha with an infinite-mass nucleus (656.11 nm)', chem.rydberg_wavelength(2, 3), 1e9 / (10973731.568157 * (1 / 4 - 1 / 9)), 1e-12)
eq('H-alpha is 656.1 nm', round(chem.rydberg_wavelength(2, 3), 1), 656.1)
eq('Lyman alpha of He+', chem.rydberg_wavelength(1, 2, Z=2), chem.rydberg_wavelength(1, 2) / 4, 1e-12)
eq('electron in a 1 nm box (6.02e-20 J)', chem.particle_in_box(1, 1e-9), 6.62607015e-34 ** 2 / (8 * 9.1093837139e-31 * 1e-18), 1e-12)
eq('reduced mass', chem.reduced_mass(1.0, 1.0), 0.5)
mH, mCl35 = 1.00782503223, 34.968852682
nu = chem.harmonic_wavenumber(516.0, mH, mCl35)
eq('HCl with k = 516 N/m is near 2990 per cm', nu, 2990.0, 3e-3)
eq('force constant round trip', chem.force_constant(nu, mH, mCl35), 516.0, 1e-10)
eq('rotational constant of HCl at 127.5 pm (about 10.59 per cm)', chem.rotational_constant(127.5, mH, mCl35), 10.59, 2e-3)
eq('rotational constant of CO at 112.8 pm (about 1.93 per cm)', chem.rotational_constant(112.8, 12.0, 15.99491461957), 1.93, 3e-3)
eq('Boltzmann ratio', chem.boltzmann_ratio(4.0e-21, 300.0, 3, 1), 3 * math.exp(-4.0e-21 / (1.380649e-23 * 300)), 1e-12)
eq('de Broglie', chem.de_broglie(9.1093837139e-31, 1.0e6), 6.62607015e-34 / 9.1093837139e-25, 1e-12)
for n in (2, 3, 5, 8, 12):
    M = rng.normal(size=(n, n)); M = (M + M.T) / 2
    vals, vecs = chem.jacobi_eigen(M.tolist())
    want = np.linalg.eigvalsh(M)
    for k in range(n):
        eq(f'jacobi {n}x{n} eigenvalue {k}', vals[k], want[k], 1e-9)
        res = np.linalg.norm(M @ np.array(vecs[k]) - vals[k] * np.array(vecs[k]))
        eq(f'jacobi {n}x{n} eigenvector {k}', res, 0.0, 1e-8)
        eq(f'jacobi {n}x{n} eigenvector {k} length', float(np.linalg.norm(vecs[k])), 1.0, 1e-9)
raises('jacobi needs a symmetric matrix', lambda: chem.jacobi_eigen([[1, 2], [3, 4]]))
gold = (1 + math.sqrt(5)) / 2
for got, want in zip(chem.huckel(4, [(0, 1), (1, 2), (2, 3)]), [gold, gold - 1, 1 - gold, -gold]):
    eq('Hueckel butadiene', got, want, 1e-9)
ring = [(i, (i + 1) % 6) for i in range(6)]
for got, want in zip(chem.huckel(6, ring), [2, 1, 1, -1, -1, -2]):
    eq('Hueckel benzene', got, want, 1e-9)
eq('benzene pi energy', chem.huckel_pi_energy(chem.huckel(6, ring), 6), 8.0, 1e-9)
eq('butadiene pi energy', chem.huckel_pi_energy(chem.huckel(4, [(0, 1), (1, 2), (2, 3)]), 4), 2 * math.sqrt(5), 1e-9)
for got, want in zip(chem.huckel(3, [(0, 1), (1, 2)]), [math.sqrt(2), 0, -math.sqrt(2)]):
    eq('Hueckel allyl', got, want, 1e-9)
for n in (3, 4, 5, 7, 8):                       # rings: x = 2 cos(2 pi k / n)
    got = chem.huckel(n, [(i, (i + 1) % n) for i in range(n)])
    want = sorted((2 * math.cos(2 * math.pi * k / n) for k in range(n)), reverse=True)
    for g, w in zip(got, want):
        eq(f'Hueckel {n}-ring', g, w, 1e-9)
hx = chem.huckel(2, [(0, 1)], h_atoms={1: 1.0}, k_bonds={(0, 1): 1.0})      # a C=O-like pair: x = (h +/- sqrt(h^2 + 4))/2
eq('Hueckel heteroatom', hx[0], (1 + math.sqrt(5)) / 2, 1e-9)
eq('NMR Hz', chem.nmr_hz(7.26, 400.0), 2904.0, 1e-12)
eq('NMR ppm', chem.nmr_ppm(7.0, 400.0), 0.0175, 1e-12)
same('Pascal row', chem.pascal_row(4), [1, 4, 6, 4, 1])
same('multiplicity', [chem.multiplicity(n) for n in (0, 1, 2, 3, 6)], ['singlet', 'doublet', 'triplet', 'quartet', 'septet'])

# ---------- statistics for measurements ----------
data = [3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198]             # masses of seven pennies (Harvey, chapter 4)
eq('mean', chem.mean(data), float(np.mean(data)), 1e-12)
eq('stdev', chem.stdev(data), float(np.std(data, ddof=1)), 1e-12)
eq('penny mean is 3.117 g', round(chem.mean(data), 3), 3.117)
eq('penny standard deviation is 0.051 g', round(chem.stdev(data), 3), 0.051)
eq('rsd', chem.rsd(data), 100 * float(np.std(data, ddof=1) / np.mean(data)), 1e-12)
g1, g2 = [10.1, 10.3, 9.9, 10.2], [12.0, 11.7, 12.2]
eq('pooled stdev', chem.pooled_stdev([g1, g2]), math.sqrt((3 * np.var(g1, ddof=1) + 2 * np.var(g2, ddof=1)) / 5), 1e-12)
eq('round_sig', chem.round_sig(0.012345, 3), 0.0123, 1e-12)
eq('round_sig large', chem.round_sig(96485.33, 3), 96500.0, 1e-12)
for df in list(range(1, 31)) + [40, 60, 120, 1000]:
    for conf in (0.80, 0.90, 0.95, 0.98, 0.99, 0.999):
        eq(f't_critical({df}, {conf})', chem.t_critical(df, conf), float(stats.t.ppf(1 - (1 - conf) / 2, df)), 1e-8)
eq('t(4, 95%) is 2.776', round(chem.t_critical(4), 3), 2.776)
for d1 in (1, 2, 3, 4, 6, 9, 15, 30):
    for d2 in (1, 2, 4, 5, 8, 12, 20, 60):
        eq(f'f_critical({d1}, {d2}) two-tailed', chem.f_critical(d1, d2), float(stats.f.ppf(1 - 0.025, d1, d2)), 1e-7)
        eq(f'f_critical({d1}, {d2}) one-tailed', chem.f_critical(d1, d2, 0.05, False), float(stats.f.ppf(0.95, d1, d2)), 1e-7)
eq('F(4, 4) two-tailed is 9.605', round(chem.f_critical(4, 4), 3), 9.605)
m, hw = chem.confidence_interval(data)
lo, hi = stats.t.interval(0.95, len(data) - 1, loc=np.mean(data), scale=stats.sem(data))
eq('confidence interval half-width', hw, float(hi - lo) / 2, 1e-9)
eq('t_test_mean', chem.t_test_mean(data, 3.0), abs(float(stats.ttest_1samp(data, 3.0).statistic)), 1e-10)
tt, df = chem.t_test_two(g1, g2)
eq('t_test_two pooled', tt, abs(float(stats.ttest_ind(g1, g2, equal_var=True).statistic)), 1e-10)
same('t_test_two pooled df', df, 5)
tt, df = chem.t_test_two(g1, g2, pooled=False)
w = stats.ttest_ind(g1, g2, equal_var=False)
eq('t_test_two Welch', tt, abs(float(w.statistic)), 1e-10)
eq('t_test_two Welch df', df, float(w.df), 1e-10)
# Dixon's Q: the table as Harvey prints it, and the statistic
same('Q table n = 5', [chem.q_critical(5, cl) for cl in (0.90, 0.95, 0.96, 0.98, 0.99)], [0.642, 0.710, 0.729, 0.780, 0.821])
same('Q table n = 10 at 95%', chem.q_critical(10), 0.466)
raises('Q table range', lambda: chem.q_critical(11))
q, sus = chem.q_test(data + [2.514])
eq('Q statistic', q, (3.056 - 2.514) / (3.198 - 2.514), 1e-12)
same('Q suspect', sus, 2.514)
# Grubbs: the two-sided critical values printed in Harvey's appendix 7 (n = 3 to 14)
HARVEY_G = {3: (1.155, 1.155), 4: (1.481, 1.496), 5: (1.715, 1.764), 6: (1.887, 1.973), 7: (2.020, 2.139), 8: (2.126, 2.274),
            9: (2.215, 2.387), 10: (2.290, 2.482), 11: (2.355, 2.564), 12: (2.412, 2.636), 13: (2.462, 2.699), 14: (2.507, 2.755)}
for n, (g05, g01) in HARVEY_G.items():
    # n = 3 at 0.05: the exact value is 1.1543; the table prints 1.155, the largest G three values can give
    eq(f'Grubbs critical n = {n}, 0.05', round(chem.grubbs_critical(n, 0.05), 3), g05, 1e-3 if n == 3 else 6e-4)
    eq(f'Grubbs critical n = {n}, 0.01', round(chem.grubbs_critical(n, 0.01), 3), g01, 6e-4)
for n in (3, 5, 8, 12, 20, 30):                # and against the formula with SciPy's t
    for a in (0.05, 0.01):
        tcrit = stats.t.ppf(1 - a / (2 * n), n - 2)
        eq(f'Grubbs formula n = {n}, {a}', chem.grubbs_critical(n, a), (n - 1) / math.sqrt(n) * math.sqrt(tcrit ** 2 / (n - 2 + tcrit ** 2)), 1e-8)
        tcrit = stats.t.ppf(1 - a / n, n - 2)
        eq(f'Grubbs one-sided n = {n}, {a}', chem.grubbs_critical(n, a, two_sided=False), (n - 1) / math.sqrt(n) * math.sqrt(tcrit ** 2 / (n - 2 + tcrit ** 2)), 1e-8)
g, sus = chem.grubbs(data + [2.514])
eq('Grubbs statistic', g, abs(2.514 - np.mean(data + [2.514])) / np.std(data + [2.514], ddof=1), 1e-12)
# least squares against SciPy, and Harvey's worked calibration example (chapter 5)
Cstd = [0.000, 0.100, 0.200, 0.300, 0.400, 0.500]
Sstd = [0.00, 12.36, 24.83, 35.91, 48.79, 60.42]
fit = chem.linear_fit(Cstd, Sstd)
lr = stats.linregress(Cstd, Sstd)
eq('slope', fit['slope'], float(lr.slope), 1e-10)
eq('intercept', fit['intercept'], float(lr.intercept), 1e-9)
eq('r2', fit['r2'], float(lr.rvalue) ** 2, 1e-10)
eq('s_slope', fit['s_slope'], float(lr.stderr), 1e-9)
eq('s_intercept', fit['s_intercept'], float(lr.intercept_stderr), 1e-9)
eq('Harvey: slope 120.706', round(fit['slope'], 3), 120.706)
eq('Harvey: intercept 0.209', round(fit['intercept'], 3), 0.209)
eq('s_r is 0.4033 (the text, working from rounded coefficients, prints 0.4035)', round(fit['s_y'], 4), 0.4033)
eq('s_b1 is 0.964 (the text prints 0.965)', round(fit['s_slope'], 3), 0.964)
eq('Harvey: s_b0 0.292', round(fit['s_intercept'], 3), 0.292)
x, sx = chem.calibration_unknown(fit, [29.32, 29.16, 29.51])
eq('Harvey: unknown 0.241', round(x, 3), 0.241)
eq('Harvey: s of the unknown 0.0024', round(sx, 4), 0.0024)
eq('Harvey: 95% interval 0.0067', round(chem.t_critical(4) * sx, 4), 0.0067, 2e-2)
for trial in range(5):
    xs = list(rng.uniform(0, 10, 9)); ys = [2.5 * xv - 1.2 + rng.normal(0, 0.3) for xv in xs]
    fit = chem.linear_fit(xs, ys); lr = stats.linregress(xs, ys)
    eq(f'fit trial {trial} slope', fit['slope'], float(lr.slope), 1e-9)
    eq(f'fit trial {trial} s_slope', fit['s_slope'], float(lr.stderr), 1e-8)
    eq(f'fit trial {trial} s_intercept', fit['s_intercept'], float(lr.intercept_stderr), 1e-8)
eq('detection limit', chem.detection_limit(0.012, 120.7), 3 * 0.012 / 120.7, 1e-12)
eq('propagate sum', chem.propagate_sum([0.03, 0.04]), 0.05, 1e-12)
eq('propagate product', chem.propagate_product(200.0, [0.003, 0.004]), 1.0, 1e-12)

# ---------- biochemistry ----------
same('Gly-Ala formula', chem.peptide_formula('GA'), 'C5H10N2O3')
eq('Gly-Ala molar mass (146.15)', chem.peptide_mass('GA'), 146.146, 1e-5)
# monoisotopic residue masses as mass-spectrometry references list them, plus one water
RES = {'G': 57.02146, 'A': 71.03711, 'S': 87.03203, 'P': 97.05276, 'V': 99.06841, 'T': 101.04768, 'C': 103.00919,
       'L': 113.08406, 'I': 113.08406, 'N': 114.04293, 'D': 115.02694, 'Q': 128.05858, 'K': 128.09496, 'E': 129.04259,
       'M': 131.04049, 'H': 137.05891, 'F': 147.06841, 'R': 156.10111, 'Y': 163.06333, 'W': 186.07931}
for aa, mres in RES.items():
    eq(f'residue mass {aa}', chem.peptide_mass(aa, monoisotopic=True) - chem.monoisotopic_mass('H2O'), mres, 1e-7)
seq = 'ACDEFGHIKLMNPQRSTVWY'
eq('monoisotopic mass of a 20-residue peptide', chem.peptide_mass(seq, monoisotopic=True), sum(RES[ch] for ch in seq) + 18.010565, 2e-8)
eq('average mass is the sum of the amino acids less the waters', chem.peptide_mass(seq),
   sum(chem.molar_mass(chem.AMINO_ACIDS[ch][2]) for ch in seq) - 19 * chem.molar_mass('H2O'), 1e-12)
raises('unknown residue', lambda: chem.peptide_formula('AXA'))
same('twenty amino acids', len(chem.AMINO_ACIDS), 20)

# every public name exists and has a docstring
for name in chem.__all__:
    obj = getattr(chem, name, None)
    same(f'{name} exists', obj is not None, True)
    if callable(obj):
        same(f'{name} has a docstring', bool(obj.__doc__ and obj.__doc__.strip()), True)

print(f'{checks} checks, {len(fails)} failures')
for f in fails:
    print(f)
sys.exit(1 if fails else 0)
