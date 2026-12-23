"""Check that the calculations behind the tools (src/chemlib.js) give the same values as the site's Python module
(src/chem.py), call for call, over fixed cases and random inputs.
usage: python3 tests/chemlib_test.py"""
import sys, json, math, random, subprocess, tempfile, os
sys.path.insert(0, '/home/claude/chemistry/src')
import chem

random.seed(11)
CALLS = []          # (javascript expression, python value)


def add(js, py):
    CALLS.append((js, py))


J = lambda v: json.dumps(v)
FORMULAS = ['H2O', 'C6H12O6', 'Ca(OH)2', 'CuSO4.5H2O', 'Al2(SO4)3', 'K4[Fe(CN)6]', '(NH4)2SO4', 'C8H10N4O2', 'NaCl', 'Mg3(PO4)2', 'C2H5OH', 'Co(NH3)6Cl3', 'D2O', 'SO4^2-', 'NH4+', '[Fe(CN)6]4-', 'Fe^3+']
for f in FORMULAS:
    add(f'C.parseFormula({J(f)})', chem.parse_formula(f))
    add(f'C.formulaCharge({J(f)})', chem.formula_charge(f))
    add(f'C.molarMass({J(f)})', chem.molar_mass(f))
    add(f'C.percentComposition({J(f)})', chem.percent_composition(f))
    add(f'C.hill({J(f)})', chem.hill(f))
for comp in [{'C': 40.00, 'H': 6.71, 'O': 53.29}, {'Fe': 72.36, 'O': 27.64}, {'C': 52.14, 'H': 13.13, 'O': 34.73}, {'P': 43.64, 'O': 56.36}, {'C': 24.02, 'H': 1.008, 'Cl': 35.45}, {'N': 30.45, 'O': 69.55}]:
    add(f'C.empiricalFormula({J(comp)})', chem.empirical_formula(comp))
for f in ['C6H6', 'C8H10N4O2', 'C2H5Cl', 'C5H5N', 'C10H8', 'C3H6O', 'C6H12O6']:
    add(f'C.unsaturation({J(f)})', chem.unsaturation(f))
for f in ['C6H12O6', 'C8H10N4O2', 'C8H11N4O2+', 'CHBr3', 'C2H6S', 'C27H46O', 'C6H5Cl', 'CH3COO-']:
    add(f'C.monoisotopicMass({J(f)})', chem.monoisotopic_mass(f))
for f in ['CH3Cl', 'CH2Cl2', 'C2H5Br', 'C6H4Br2', 'C6H12O6', 'C2H6S', 'C10H14N2', 'C6H3Cl3', 'C3H9SiCl', 'C20H25N3O', 'C6H4BrCl']:
    for th in (0.05, 1.0):
        add(f'C.isotopePattern({J(f)}, {th})', [list(t) for t in chem.isotope_pattern(f, th)])
EQS = ['Fe + O2 -> Fe2O3', 'C3H8 + O2 -> CO2 + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O',
       'MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O', 'Cr2O7^2- + I- + H+ -> Cr^3+ + I2 + H2O', 'Ca3(PO4)2 + SiO2 + C -> CaSiO3 + P4 + CO',
       'K4[Fe(CN)6] + H2SO4 + H2O -> K2SO4 + FeSO4 + (NH4)2SO4 + CO', 'N2 + H2 <=> NH3', '2 H2 + O2 -> 2 H2O', 'S2O3^2- + I2 -> S4O6^2- + I-',
       'C6H12O6 + O2 -> CO2 + H2O', 'Zn + Ag+ -> Zn^2+ + Ag', 'P4O10 + H2O -> H3PO4', 'NH3 + O2 = NO + H2O']
for q in EQS:
    add(f'C.balanceCoefficients({J(q)})', [list(x) for x in chem.balance_coefficients(q)])
    add(f'C.balance({J(q)})', chem.balance(q))
for _ in range(40):
    nu = {'A': -random.choice([1, 2]), 'B': -random.choice([0, 1, 3]), 'C': random.choice([1, 2]), 'D': random.choice([0, 1, 2])}
    nu = {s: v for s, v in nu.items() if v}
    start = {s: random.choice([0.0, 0.0, 0.2, 1.0, 2.5]) if nu[s] > 0 else random.choice([0.3, 1.0, 2.0]) for s in nu}
    K = 10 ** random.uniform(-6, 6)
    add(f'C.equilibrium({J(K)}, {J(start)}, {J(nu)})', chem.equilibrium(K, start, nu))
for ca, cb in [(0.01, 0), (1e-8, 0), (0, 0.01), (0, 1.0), (0, 0), (0.05, 0.02), (1e-7, 3e-7)]:
    add(f'C.pHStrong({ca}, {cb})', chem.pH_strong(ca, cb))
for pH, pk in [(7.4, [2.15, 7.20, 12.35]), (4.76, [4.76]), (9.0, [6.35, 10.33]), (1.0, [1.92, 6.27]), (12.5, [2.15, 7.20, 12.35])]:
    add(f'C.alpha({pH}, {J(pk)})', chem.alpha(pH, pk))
for _ in range(30):
    comps = []
    for _k in range(random.choice([1, 1, 2, 3])):
        n = random.choice([1, 1, 2, 3])
        pk = sorted(round(random.uniform(1, 13), 2) for _j in range(n))
        comps.append([10 ** random.uniform(-4, 0), pk, random.choice([0, 1, n])])
    strong = random.choice([0, 0, 1, -1]) * 10 ** random.uniform(-4, -0.5)
    add(f'C.pHSolution({J(comps)}, {J(strong)})', chem.pH_solution([tuple(c) for c in comps], strong))
for v in [0, 5, 12.5, 20, 24.9, 25, 25.1, 30, 37.5, 50, 60]:
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [], "base")', chem.titration_pH(0.1, 25, 0.1, v))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [4.76], "base")', chem.titration_pH(0.1, 25, 0.1, v, [4.76]))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [1.92, 6.27], "base")', chem.titration_pH(0.1, 25, 0.1, v, [1.92, 6.27]))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [2.15, 7.20, 12.35], "base")', chem.titration_pH(0.1, 25, 0.1, v, [2.15, 7.20, 12.35]))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [], "acid")', chem.titration_pH(0.1, 25, 0.1, v, titrant='acid'))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [9.25], "acid")', chem.titration_pH(0.1, 25, 0.1, v, [9.25], 'acid'))
    add(f'C.titrationPH(0.1, 25, 0.1, {v}, [6.35, 10.33], "acid", 0)', chem.titration_pH(0.1, 25, 0.1, v, [6.35, 10.33], 'acid', 0))
    add(f'C.titrationPH(0.05, 20, 0.1, {v}, [2.34, 9.60], "base", 1)', chem.titration_pH(0.05, 20, 0.1, v, [2.34, 9.60], 'base', 1))
GROUPS = [[[2.34, 0], [9.60, 1]], [[2.18, 0], [8.95, 1], [10.53, 1]], [[1.88, 0], [3.65, 0], [9.60, 1]], [[2.2, 0], [9.1, 1], [10.1, 0], [4.3, 0], [6.0, 1], [12.5, 1]]]
for g in GROUPS:
    add(f'C.isoelectricPoint({J(g)})', chem.isoelectric_point([tuple(x) for x in g]))
    for pH in (1.0, 5.5, 7.4, 11.0):
        add(f'C.netCharge({pH}, {J(g)})', chem.net_charge(pH, [tuple(x) for x in g]))
add('C.bufferCapacity(4.5, 0.10, 4.76)', chem.buffer_capacity(4.5, 0.10, 4.76))
DATA = [3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198]
add(f'C.mean({J(DATA)})', chem.mean(DATA)); add(f'C.stdev({J(DATA)})', chem.stdev(DATA))
add(f'C.qTest({J(DATA + [2.514])})', list(chem.q_test(DATA + [2.514]))); add(f'C.grubbs({J(DATA + [2.514])})', list(chem.grubbs(DATA + [2.514])))
for _ in range(8):
    xs = [round(random.uniform(0, 10), 3) for _k in range(random.choice([3, 5, 8, 12]))]
    ys = [round(2.5 * x - 1.2 + random.gauss(0, 0.4), 3) for x in xs]
    fit = chem.linear_fit(xs, ys)
    if len(xs) == 3:
        fit = {k: v for k, v in fit.items()}
    add(f'C.linearFit({J(xs)}, {J(ys)})', fit)
    sig = [round(random.uniform(2, 20), 2) for _k in range(random.choice([1, 3]))]
    add(f'C.calibrationUnknown(C.linearFit({J(xs)}, {J(ys)}), {J(sig)})', list(chem.calibration_unknown(fit, sig)))
for _ in range(8):
    Vt, Kt = random.uniform(5, 50), random.uniform(0.5, 8)
    S = [0.25, 0.5, 1, 2, 4, 8, 16, 32]
    v = [round(Vt * s / (Kt + s) * (1 + random.gauss(0, 0.04)), 4) for s in S]
    add(f'C.mmFit({J(S)}, {J(v)})', list(chem.mm_fit(S, v)))
    add(f'C.lineweaverBurk({J(S)}, {J(v)})', list(chem.lineweaver_burk(S, v)))
for df in [1, 2, 3, 4, 5, 8, 12, 20, 30, 60, 120]:
    for conf in (0.90, 0.95, 0.99):
        add(f'C.tCritical({df}, {conf})', chem.t_critical(df, conf))
for d1 in (1, 2, 4, 6, 9, 15):
    for d2 in (1, 3, 4, 8, 20):
        add(f'C.fCritical({d1}, {d2})', chem.f_critical(d1, d2))
        add(f'C.fCritical({d1}, {d2}, 0.05, false)', chem.f_critical(d1, d2, 0.05, False))
for n in range(3, 11):
    for conf in (0.90, 0.95, 0.96, 0.98, 0.99):
        add(f'C.qCritical({n}, {conf})', chem.q_critical(n, conf))
for n in (3, 4, 6, 8, 10, 15, 25):
    add(f'C.grubbsCritical({n})', chem.grubbs_critical(n)); add(f'C.grubbsCritical({n}, 0.01)', chem.grubbs_critical(n, 0.01)); add(f'C.grubbsCritical({n}, 0.05, false)', chem.grubbs_critical(n, 0.05, False))
for x in (0.5, 1.0, 2.5, 7.0, 15.5, 60.0):
    add(f'C.lgamma({x})', math.lgamma(x))
SYSTEMS = [(4, [(0, 1), (1, 2), (2, 3)]), (6, [(i, (i + 1) % 6) for i in range(6)]), (3, [(0, 1), (1, 2)]), (10, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 7), (7, 8), (8, 9), (9, 0), (4, 9)]),
           (8, [(i, (i + 1) % 8) for i in range(8)]), (7, [(i, i + 1) for i in range(6)]), (5, [(i, (i + 1) % 5) for i in range(5)])]
for n, bonds in SYSTEMS:
    add(f'C.huckel({n}, {J([list(b) for b in bonds])}).x', chem.huckel(n, bonds))
for name in ('R', 'F', 'R_L_ATM', 'N_A', 'h', 'c', 'KW', 'm_e', 'u', 'RYDBERG'):
    add(f'C.{name}', {'R': chem.GAS_CONSTANT, 'F': chem.FARADAY, 'R_L_ATM': chem.R_L_ATM, 'N_A': chem.AVOGADRO, 'h': chem.PLANCK, 'c': chem.LIGHT_SPEED, 'KW': chem.KW,
                      'm_e': chem.ELECTRON_MASS, 'u': chem.ATOMIC_MASS_UNIT, 'RYDBERG': chem.RYDBERG}[name])
ERRS = ['C.parseFormula("H2O)")', 'C.parseFormula("Xy2")', 'C.balance("H2 + O2 -> H2O + H2O2")', 'C.balance("H2 -> O2")', 'C.molarMass("TcO4")', 'C.isotopePattern("UO2")', 'C.qCritical(11)',
        'C.equilibrium(1, {"A": 1}, {"A": -1})']

prog = ("const C = require('/home/claude/chemistry/src/chemlib.js');\nconst out = [], errs = [];\n"
        + ''.join(f'out.push({js});\n' for js, _ in CALLS)
        + ''.join(f'try {{ {js}; errs.push(false); }} catch (e) {{ errs.push(true); }}\n' for js in ERRS)
        + 'process.stdout.write(JSON.stringify({ out: out, errs: errs }, (k, v) => (typeof v === "number" && !isFinite(v) ? "NaN" : v)));\n')
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as tf:
    tf.write(prog); path = tf.name
res = subprocess.run(['node', path], capture_output=True, text=True)
os.unlink(path)
if res.returncode != 0:
    print('node failed:', res.stderr[-2000:]); sys.exit(1)
data = json.loads(res.stdout)


def plain(v):
    if isinstance(v, (list, tuple)):
        return [plain(x) for x in v]
    if isinstance(v, dict):
        return {str(k): plain(v[k]) for k in v}
    if isinstance(v, float) and v != v:
        return 'NaN'
    return v


def close(g, w):
    if isinstance(w, bool) or isinstance(g, bool):
        return g is w
    if isinstance(w, (int, float)) and isinstance(g, (int, float)):
        return abs(g - w) <= 2e-10 * max(abs(g), abs(w)) or abs(g - w) < 1e-13 and max(abs(g), abs(w)) < 1e-9 and min(abs(g), abs(w)) == 0
    if isinstance(w, list):
        return isinstance(g, list) and len(g) == len(w) and all(close(x, y) for x, y in zip(g, w))
    if isinstance(w, dict):
        return isinstance(g, dict) and sorted(g) == sorted(w) and all(close(g[k], w[k]) for k in w)
    return g == w


bad = 0
for (js, py), got in zip(CALLS, data['out']):
    if not close(got, plain(py)):
        bad += 1
        if bad <= 15:
            print(f'DIFFERS {js[:150]}\n  JavaScript: {str(got)[:300]}\n  Python:     {str(plain(py))[:300]}')
for js, raised in zip(ERRS, data['errs']):
    if not raised:
        bad += 1
        print('NO ERROR from', js)
print(f'{len(CALLS)} calls and {len(ERRS)} error cases compared between the tools\' calculations and the Python module; {bad} differ')
sys.exit(1 if bad else 0)
