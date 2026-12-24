"""Check every chemistry tool in the built page against the site's Python module: drive each tool's form in a real
browser, read the numbers it shows, and compare them with the same calculation done in CPython with src/chem.py.
Also opens every tool at phone and desktop width and looks for script errors, error messages and sideways overflow.
usage: python3 tests/tools_test.py [SITE_HTML]"""
import os
import sys, json, math, re, asyncio
sys.path.insert(0, '/home/claude/chemistry/src')
import chem
from playwright.async_api import async_playwright

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/chemistry/site/chemistry-learning-foundation.html')   # it is opened as a file:// address

# Each case: tool, inputs, tile wants [(label start, value)], table wants [(table number, row label start, column, value)],
# text wants [substring of the output]. The wanted values come from the Python module, computed here.
CASES = []


def case(tool, name, inputs, tiles=(), cells=(), texts=()):
    CASES.append({'tool': tool, 'name': name, 'inputs': inputs, 'tiles': list(tiles), 'cells': list(cells), 'texts': list(texts)})


N_A = chem.AVOGADRO
# ---------- formulas ----------
for f, amt, unit in [('Ca3(PO4)2', 25, 'g'), ('CuSO4.5H2O', 2.5, 'mol'), ('C6H12O6', 180, 'mg'), ('K4[Fe(CN)6]', 3.0e21, 'n'), ('SO4^2-', 0.25, 'mmol'), ('NaCl', 1.5, 'kg')]:
    M = chem.molar_mass(f)
    n = {'g': amt / M, 'mg': amt / 1000 / M, 'kg': amt * 1000 / M, 'mol': amt, 'mmol': amt / 1000, 'n': amt / N_A}[unit]
    pc = chem.percent_composition(f)
    top = max(pc, key=pc.get)
    case('formula', f, {'f': f, 'amt': amt, 'unit': unit}, [('g/mol, molar mass', M), ('mol', n), ('g', n * M), ('molecules or formula units', n * N_A)],
         [(0, top, 4, pc[top]), (0, top, 5, n * chem.parse_formula(f)[top])])

# ---------- balancing and yields ----------
for eq, masses, prod in [('Fe2O3 + CO -> Fe + CO2', {'Fe2O3': 150, 'CO': 100}, 'Fe'), ('C3H8 + O2 -> CO2 + H2O', {'C3H8': 44.1, 'O2': 100}, 'CO2'),
                         ('KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', {'KMnO4': 10}, 'KCl'), ('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O', {}, None)]:
    cells = []
    if prod:
        g, lim = chem.theoretical_yield(eq, masses, prod)
        cells.append((2, prod, 2, g))
    shown = chem.balance(eq).replace('->', '\u2192').replace('^-', '\u2212').replace('^2+', '2+').replace('^3+', '3+')
    case('balance', eq, {'eq': eq, 'masses': '\n'.join(f'{k} = {v}' for k, v in masses.items()), 'actual': ''}, [], cells, [shown])

# ---------- equilibrium ----------
for rx, K, start, nu in [('N2(g) + 3 H2(g) = 2 NH3(g)', 0.5, {'N2': 1.0, 'H2': 3.0, 'NH3': 0}, {'N2': -1, 'H2': -3, 'NH3': 2}),
                         ('H2 + I2 = 2 HI', 50, {'H2': 1.0, 'I2': 1.0, 'HI': 0}, {'H2': -1, 'I2': -1, 'HI': 2}),
                         ('N2O4 = 2 NO2', 4.6e-3, {'N2O4': 0.10, 'NO2': 0.05}, {'N2O4': -1, 'NO2': 2}),
                         ('2 SO2 + O2 = 2 SO3', 280, {'SO2': 0.4, 'O2': 0.2, 'SO3': 0.6}, {'SO2': -2, 'O2': -1, 'SO3': 2})]:
    res = chem.equilibrium(K, start, nu)
    first = list(nu)[0]
    case('equil', rx, {'rx': rx, 'K': K, 'start': '\n'.join(f'{k} = {v}' for k, v in start.items())},
         [('K', K), ('extent of change x', abs((res[first] - start[first]) / nu[first])), ('Q at the answer', K)], [(0, s, 4, res[s]) for s in nu])
case('equil', 'solid decomposing', {'rx': 'CaCO3(s) = CaO(s) + CO2(g)', 'K': 0.22, 'start': ''}, [('K', 0.22)], [(0, 'CO2', 4, 0.22)])

# ---------- acids, bases and buffers ----------
for kind, pk, c1, c2, comps, strong in [
        ('ha', [4.76], 0.10, 0, [(0.10, [4.76], 0)], 0), ('ha', [2.15, 7.20, 12.35], 0.05, 0, [(0.05, [2.15, 7.20, 12.35], 0)], 0),
        ('b', [9.25], 0.10, 0, [(0.10, [9.25], 1)], 0), ('naa', [4.76], 0.10, 0, [(0.10, [4.76], 0)], 0.10), ('bhcl', [9.25], 0.20, 0, [(0.20, [9.25], 1)], -0.20),
        ('buf', [4.76], 0.10, 0.20, [(0.30, [4.76], 0)], 0.20), ('bbuf', [9.25], 0.15, 0.05, [(0.20, [9.25], 1)], -0.05), ('amph', [6.35, 10.33], 0.10, 0, [(0.10, [6.35, 10.33], 0)], 0.10)]:
    pH = chem.pH_solution(comps, strong)
    al = chem.alpha(pH, pk)
    case('acid', f'{kind} {pk} {c1}', {'kind': kind, 'pk': ', '.join(str(v) for v in pk), 'c1': c1, 'c2': c2 or 0.1}, [('pH', pH), ('[H+], mol/L', 10 ** -pH)],
         [(0, None, 1, al[0], 0), (0, None, 2, al[-1] * comps[0][0], len(pk))])
case('acid', 'strong acid', {'kind': 'sa', 'pk': '', 'c1': 0.025, 'c2': 0.1}, [('pH', chem.pH_strong(c_acid=0.025))])
case('acid', 'strong base', {'kind': 'sb', 'pk': '', 'c1': 0.004, 'c2': 0.1}, [('pH', chem.pH_strong(c_base=0.004))])

# ---------- titration ----------
for kind, pk, ca, va, ct, at in [('wa', [4.76], 0.1, 25, 0.1, 12.5), ('sa', [], 0.1, 25, 0.125, 10), ('wb', [9.25], 0.08, 20, 0.1, 5), ('sb', [], 0.05, 40, 0.1, 30),
                                 ('wa', [1.92, 6.27], 0.1, 25, 0.1, 37.5), ('wa', [2.15, 7.20, 12.35], 0.05, 20, 0.1, 15)]:
    titrant = 'base' if kind in ('sa', 'wa') else 'acid'
    veq = chem.equivalence_volume(ca, va, ct)
    pHat = lambda v: chem.titration_pH(ca, va, ct, v, pk, titrant)
    n = max(1, len(pk))
    first = 'first equivalence point' if n > 1 else 'equivalence point'
    case('titration', f'{kind} {pk}', {'kind': kind, 'pk': ', '.join(str(v) for v in pk), 'ca': ca, 'va': va, 'ct': ct, 'at': at, 'lo': '', 'hi': ''},
         [(first, veq), (f'pH at {at:.2f} mL', pHat(at))], [(0, 'Start', 2, pHat(0)), (0, 'First e' if n > 1 else 'Equivalence', 2, pHat(veq)), (0, 'Well past', 2, pHat(n * veq * 1.6))])

# ---------- kinetics ----------
t = [0, 10, 20, 30, 40, 60]
for order, k, c0 in [(1, 0.025, 0.5), (2, 0.11, 0.8), (0, 0.004, 0.5)]:
    c = [chem.zero_order(c0, k, x) if order == 0 else chem.first_order(c0, k, x) if order == 1 else chem.second_order(c0, k, x) for x in t]
    case('kinetics', f'order {order}', {'mode': 'order', 'data': '\n'.join(f'{x}, {v:.6g}' for x, v in zip(t, c)), 'unit': 's', 'arr': '', 'tq': ''},
         [('k,', k), ('half-life' if order == 1 else 'first half-life', chem.half_life(order, k, c0))], [], [['zero', 'first', 'second'][order] + ' order'])
T = [283, 293, 303, 313]
kk = [3.52e-7, 1.76e-6, 8.04e-6, 3.37e-5]
fit = chem.linear_fit([1 / x for x in T], [math.log(v) for v in kk])
Ea = -fit['slope'] * chem.GAS_CONSTANT / 1000
case('kinetics', 'Arrhenius', {'mode': 'arr', 'data': '', 'unit': 's', 'arr': '\n'.join(f'{a}, {b}' for a, b in zip(T, kk)), 'tq': 298.15},
     [('activation energy', Ea), ('pre-exponential factor', math.exp(fit['intercept'])), ('k predicted', math.exp(fit['intercept']) * math.exp(-Ea * 1000 / (chem.GAS_CONSTANT * 298.15)))])

# ---------- enzyme kinetics ----------
S = [0.5, 1, 2, 4, 8, 16]
v1 = [14.7, 25.2, 39.6, 55.1, 68.9, 78.4]
v2 = [8.1, 14.8, 25.4, 39.3, 54.8, 68.2]
V, K = chem.mm_fit(S, v1)
V2, K2 = chem.mm_fit(S, v2)
lb = chem.lineweaver_burk(S, v1)
pairs = lambda a, b: '\n'.join(f'{x}, {y}' for x, y in zip(a, b))
case('enzyme', 'with inhibitor', {'d1': pairs(S, v1), 'd2': pairs(S, v2), 'I': 2.0, 'Et': 0.05, 'su': 'mM', 'vu': 'uM/min'},
     [('Vmax', V), ('Km', K), ('kcat = Vmax', V / 0.05), ('kcat / Km', V / 0.05 / K)],
     [(0, 'No inhibitor, curve', 1, V), (0, 'No inhibitor, double', 2, lb[1]), (0, 'With inhibitor, curve', 1, V2), (0, 'With inhibitor, curve', 2, K2)], ['competitive'])
case('enzyme', 'one set', {'d1': pairs(S, v1), 'd2': '', 'I': '', 'Et': '', 'su': '', 'vu': ''}, [('Vmax', V), ('Km', K)])

# ---------- Gibbs energy, cells ----------
for dH, dS, T1, T2 in [(-92.2, -198.7, 298.15, 500), (178.3, 160.6, 298.15, 1200), (-285.8, 70.0, 350, 350)]:
    dG = chem.gibbs(dH, dS, T1)
    tiles = [(f'\u0394G\u00b0 at', dG)]
    lnK = -dG * 1000 / (chem.GAS_CONSTANT * T1)
    if abs(lnK) < 690:
        tiles.append((f'K at {T1:.2f} K', math.exp(lnK)))
    if dH * dS > 0:
        tiles.append(('\u0394G\u00b0 = 0', dH * 1000 / dS))
    case('gibbs', f'{dH} {dS}', {'dH': dH, 'dS': dS, 'T': T1, 'T2': T2}, tiles)
for E0, n, Q, T1 in [(1.10, 2, 0.010, 298.15), (0.46, 2, 250, 310.15), (-0.13, 1, 1e-4, 298.15)]:
    case('cell', f'{E0} {n} {Q}', {'E0': E0, 'n': n, 'Q': Q, 'T': T1}, [('cell potential E', chem.nernst(E0, n, Q, T1)), ('\u0394G\u00b0', chem.dG_from_E(n, E0)), ('change in E for each tenfold', 1000 * chem.GAS_CONSTANT * T1 * math.log(10) / (n * chem.FARADAY))])

# ---------- light ----------
for v, unit, nm in [(1715, 'cm', 1e7 / 1715), (450, 'nm', 450), (400, 'mhz', chem.LIGHT_SPEED / 400e6 * 1e9), (2.5, 'ev', chem.wavelength_from_energy(2.5 * chem.EV)), (250, 'kj', chem.wavelength_from_energy(250e3 / N_A))]:
    case('light', f'{v} {unit}', {'v': v, 'unit': unit}, [('wavelength', nm), ('wavenumber', chem.wavenumber(nm)), ('frequency', chem.frequency(nm)), ('energy of a mole of photons', chem.photon_kj_per_mol(nm))])

# ---------- calibration, replicate measurements ----------
Cs = [0.000, 0.100, 0.200, 0.300, 0.400, 0.500]
Ss = [0.00, 12.36, 24.83, 35.91, 48.79, 60.42]
fit = chem.linear_fit(Cs, Ss)
x, sx = chem.calibration_unknown(fit, [29.32, 29.16, 29.51])
case('calib', 'Harvey', {'std': pairs(Cs, Ss), 'unk': '29.32, 29.16, 29.51', 'conf': '0.95', 'sb': 0.02, 'xu': 'M'},
     [('slope', fit['slope']), ('intercept', fit['intercept']), ('r\u00b2', fit['r2']), ('scatter about the line', fit['s_y']), ('unknown', x), ('detection limit', 3 * 0.02 / fit['slope'])],
     [], [f"{chem.t_critical(4) * sx:.4f}"[:6]])
data = [3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198]
m, hw = chem.confidence_interval(data)
case('stats', 'pennies', {'a': ', '.join(str(v) for v in data), 'mu': 3.0, 'b': '3.25, 3.31, 3.28, 3.22', 'conf': '0.95'},
     [('mean of 7', m), ('standard deviation', chem.stdev(data)), ('relative standard deviation', chem.rsd(data))], [], [f"{chem.grubbs(data)[0]:.3f}", f"{chem.grubbs_critical(7):.3f}", f"{chem.t_test_mean(data, 3.0):.3f}", f"{chem.q_critical(7):.3f}"])

# ---------- mass spectra, NMR ----------
me = chem.ELECTRON_MASS / chem.ATOMIC_MASS_UNIT
for f, ion, ionf, z in [('C6H4BrCl', 'rad', 'C6H4BrCl', 1), ('C8H10N4O2', 'h', 'C8H11N4O2', 1), ('C6H12O6', 'na', 'C6H12O6Na', 1), ('C9H8O4', 'mh', 'C9H7O4', -1), ('C2H6S', 'm', 'C2H6S', 0)]:
    pat = chem.isotope_pattern(ionf)
    case('ms', f'{f} {ion}', {'f': f, 'ion': ion}, [('m/z of the monoisotopic' if z else 'monoisotopic mass', chem.monoisotopic_mass(ionf) - z * me), ('g/mol, average molar mass', chem.molar_mass(f)), ('peaks above', len(pat))],
         [(0, str(a), 2, h) for a, _, h in pat[:4]] + [(0, str(pat[0][0]), 1, pat[0][1] - z * me)])
case('nmr', 'quartet of doublets', {'d': 2.5, 'mhz': 400, 'n1': 3, 'j1': 7.0, 'n2': 1, 'j2': 2.0, 'n3': 0, 'j3': 0}, [('lines', 8), ('from the first line', 23.0), ('the same width', 23.0 / 400)], [(0, '1', 2, 2.5 - 11.5 / 400), (0, '8', 2, 2.5 + 11.5 / 400)], ['quartet of doublets'])
case('nmr', 'septet', {'d': 2.9, 'mhz': 300, 'n1': 6, 'j1': 6.9, 'n2': 0, 'j2': 0, 'n3': 0, 'j3': 0}, [('lines', 7), ('from the first line', 41.4)], [(0, '4', 3, 20)], ['septet'])
case('nmr', 'overlapping lines', {'d': 1.2, 'mhz': 400, 'n1': 1, 'j1': 7.0, 'n2': 1, 'j2': 7.0, 'n3': 0, 'j3': 0}, [('lines', 3), ('from the first line', 14.0)], [(0, '2', 3, 2)])

# ---------- quantum models, Hueckel, structures ----------
L = 0.73e-9
gap = chem.particle_in_box(4, L) - chem.particle_in_box(3, L)
case('quantum', 'box', {'model': 'box', 'L': 0.73, 'ne': 6, 'Z': 1, 'n1': 2, 'n2': 3, 'm1': 1.00783, 'm2': 34.96885, 'k': 516, 'r': 127.5, 'T': 298.15},
     [('E\u2081, the lowest level', chem.particle_in_box(1, L)), ('absorbed going from n = 3 to n = 4', chem.wavelength_from_energy(gap)), ('energy of that step', gap * N_A / 1000)])
case('quantum', 'atom', {'model': 'atom', 'L': 0.73, 'ne': 6, 'Z': 2, 'n1': 3, 'n2': 4, 'm1': 1, 'm2': 1, 'k': 1, 'r': 1, 'T': 298.15},
     [('wavelength of the n = 4', chem.rydberg_wavelength(3, 4, Z=2)), ('photon energy', (chem.hydrogen_energy(4, 2) - chem.hydrogen_energy(3, 2)) / chem.EV), ('energy to ionize', -chem.hydrogen_energy(3, 2) / chem.EV)])
wn = chem.harmonic_wavenumber(516, 1.00783, 34.96885)
case('quantum', 'oscillator', {'model': 'osc', 'L': 1, 'ne': 2, 'Z': 1, 'n1': 1, 'n2': 2, 'm1': 1.00783, 'm2': 34.96885, 'k': 516, 'r': 127.5, 'T': 298.15},
     [('fundamental wavenumber', wn), ('wavelength absorbed', 1e4 / wn), ('zero-point energy', chem.wavenumber_to_kj(wn) / 2), ('molecules in v = 1', chem.boltzmann_ratio(chem.PLANCK * chem.LIGHT_SPEED * wn * 100, 298.15))])
B = chem.rotational_constant(112.8, 12.0, 15.9949)
case('quantum', 'rotor', {'model': 'rot', 'L': 1, 'ne': 2, 'Z': 1, 'n1': 1, 'n2': 2, 'm1': 12.0, 'm2': 15.9949, 'k': 1, 'r': 112.8, 'T': 298.15}, [('rotational constant B', B), ('spacing of the lines', 2 * B)], [(0, 'J = 0', 1, 2 * B), (0, 'J = 2', 2, 6 * B * 100 * chem.LIGHT_SPEED / 1e9)])
for smi, n, bonds, el, doubles in [('C=CC=C', 4, [(0, 1), (1, 2), (2, 3)], 4, 2), ('c1ccccc1', 6, [(i, (i + 1) % 6) for i in range(6)], 6, 3), ('C=C[CH2+]', 3, [(0, 1), (1, 2)], 2, 1),
                                   ('[cH-]1cccc1', 5, [(i, (i + 1) % 5) for i in range(5)], 6, 2), ('c1ccc2ccccc2c1', 10, None, 10, 5), ('C=CC=CC=C', 6, [(i, i + 1) for i in range(5)], 6, 3)]:
    if bonds is None:
        bonds = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 7), (7, 8), (8, 9), (9, 0), (3, 8)]
    lv = chem.huckel(n, bonds)
    E = chem.huckel_pi_energy(lv, el)
    case('huckel', smi, {'smi': smi}, [(f'\u03c0 electrons on {n} carbons', el), ('total \u03c0 energy', E), ('delocalization energy', E - 2 * doubles), ('gap between', lv[el // 2 - 1] - lv[el // 2])], [(0, '1', 1, lv[0]), (0, str(n), 1, lv[-1])])
for smi, f, uns in [('CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O', 'C13H18O2', 5), ('Cn1cnc2c1c(=O)n(C)c(=O)n2C', 'C8H10N4O2', 6), ('OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', 'C6H12O6', 1),
                    ('C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C', 'C27H46O', 5), ('C1C2CC3CC1CC(C2)C3', 'C10H16', 3)]:
    case('structure', f, {'smi': smi, 'show': 'chirality-centers'}, [('g/mol, molar mass', chem.molar_mass(f)), ('monoisotopic mass', chem.monoisotopic_mass(f)), ('degrees of unsaturation', uns)])
# the count of different carbons, against counts worked out by hand: signals, then CH3, CH2, CH and carbons with no hydrogen
for smi, f, uns, kinds, texts in [('CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O', 'C13H18O2', 5, (3, 1, 4, 3), ['11 of 13 carbons', 'counting by the groups alone gives 10']),
                                  ('CCOC(C)=O', 'C4H8O2', 1, (2, 1, 0, 1), ['4 of 4 carbons']), ('C1C2CC3CC1CC(C2)C3', 'C10H16', 3, (0, 1, 1, 0), ['2 of 10 carbons']),
                                  ('CC(C)=CC', 'C5H10', 1, (3, 0, 1, 1), ['5 of 5 carbons', 'counting by the groups alone gives 4']), ('C[C@H](O)[C@@H](C)O', 'C4H10O2', 0, (1, 0, 1, 0), ['2 of 4 carbons']),
                                  ('COC(=O)N(C)C', 'C4H9NO2', 1, None, ['not counted for this structure'])]:
    case('structure', 'carbons of ' + smi, {'smi': smi, 'show': ''}, [('g/mol, molar mass', chem.molar_mass(f)), ('degrees of unsaturation', uns)],
         [], texts + ([] if kinds is None else ['%d\t%d\t%d\t%d' % kinds]))

READ = """() => {
  const num = (el) => el.innerHTML.replace(/<sup>([^<]*)<\\/sup>/g, '^{$1}').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  const out = document.querySelector('#t-out');
  return { tiles: Array.from(out.querySelectorAll('.stat')).map((s) => [s.querySelector('.t').textContent.trim(), num(s.querySelector('.n'))]),
    tables: Array.from(out.querySelectorAll('table')).map((t) => Array.from(t.querySelectorAll('tbody tr')).map((r) => Array.from(r.children).map(num))),
    text: out.innerText, err: (out.querySelector('.sim-err') || {}).textContent || '', python: !!out.querySelector('#t-copy') };
}"""


def parse_number(s):
    """A shown number as (value, relative half-width of its last digit): handles 1,234.5 and 1.31 x 10^{-3} and 10^{37.2}."""
    t = s.replace('\u2212', '-').replace(',', '').replace('\u00b1', ' ')
    m = re.search(r'(-?\d+(?:\.\d+)?)\s*\u00d7\s*10\^\{(-?\d+)\}', t)
    if m:
        dec = len(m.group(1).split('.')[1]) if '.' in m.group(1) else 0
        return float(m.group(1)) * 10 ** int(m.group(2)), 0.5 * 10 ** -dec * 10 ** int(m.group(2))
    m = re.search(r'10\^\{(-?\d+(?:\.\d+)?)\}', t)
    if m:
        v = 10 ** float(m.group(1))
        return v, v * 0.13
    m = re.search(r'-?\d+(?:\.\d+)?', t)
    if not m:
        return None, None
    dec = len(m.group(0).split('.')[1]) if '.' in m.group(0) else 0
    return float(m.group(0)), 0.5 * 10 ** -dec


async def main():
    fails, checked = [], 0
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        page = await browser.new_page(viewport={'width': 1280, 'height': 1000})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        IGNORE = ('fonts.googleapis.com', 'fonts.gstatic.com', 'ERR_TUNNEL_CONNECTION_FAILED', 'Failed to load resource')
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and not any(x in m.text for x in IGNORE) else None)
        await page.goto('file://' + SITE)
        await page.wait_for_function("() => window.ToEApp && window.ToEApp.Tools", timeout=120000)
        names = await page.evaluate('Object.keys(window.ToEApp.Tools.TOOLS)')
        untested = [n for n in names if not any(c['tool'] == n for c in CASES)]
        if untested:
            fails.append(f'tools with no test case: {untested}')
        for cs in CASES:
            where = f"{cs['tool']} / {cs['name']}"
            await page.evaluate("(t) => { location.hash = '#tools-' + t; }", cs['tool'])
            await page.wait_for_function("(t) => document.querySelector('#t-form') && location.hash === '#tools-' + t", arg=cs['tool'], timeout=30000)
            await page.wait_for_timeout(60)
            await page.evaluate("""(inputs) => {
              Object.keys(inputs).forEach((k) => { const el = document.querySelector('#t-' + k); if (!el) throw new Error('no field t-' + k); el.value = String(inputs[k]); });
              document.querySelector('#t-form').dispatchEvent(new Event('change', {bubbles: true}));
            }""", cs['inputs'])
            await page.wait_for_timeout(120)
            res = await page.evaluate(READ)
            if res['err']:
                fails.append(f"{where}: the tool shows an error: {res['err']}"); continue
            if not res['python']:
                fails.append(f'{where}: no Copy as Python button')
            for label, want in cs['tiles']:
                checked += 1
                lab = label.lower()
                hit = ([v for (t, v) in res['tiles'] if t.lower() == lab] or [v for (t, v) in res['tiles'] if t.lower().startswith(lab)]
                       or [v for (t, v) in res['tiles'] if lab in t.lower()])
                if not hit:
                    fails.append(f"{where}: no tile matching {label!r}; tiles: {[t for t, _ in res['tiles']]}"); continue
                got, half = parse_number(hit[0])
                if got is None:
                    fails.append(f'{where}: tile {label!r} is not a number: {hit[0]!r}'); continue
                if abs(got - want) > max(1.0001 * half, abs(want) * 1e-9, 1e-300):
                    fails.append(f'{where}: {label!r} shows {hit[0]!r}, Python gives {want!r}')
            for spec in cs['cells']:
                checked += 1
                ti, rowlab, col, want = spec[:4]
                if ti >= len(res['tables']):
                    fails.append(f'{where}: no table {ti}'); continue
                rows = res['tables'][ti]
                row = rows[spec[4]] if rowlab is None else next((r for r in rows if r[0].strip().startswith(rowlab)), None)
                if row is None:
                    fails.append(f"{where}: no row starting {rowlab!r} in table {ti}: {[r[0] for r in rows]}"); continue
                got, half = parse_number(row[col].lstrip('+'))
                if got is None or abs(abs(got) - abs(want)) > max(1.0001 * half, abs(want) * 1e-9):
                    fails.append(f'{where}: table {ti}, row {row[0]!r}, column {col} shows {row[col]!r}, Python gives {want!r}')
            for txt in cs['texts']:
                checked += 1
                if txt not in res['text'].replace('\u2009', ' '):
                    fails.append(f"{where}: the output does not contain {txt!r}")
        # every tool at two widths with its stored inputs: no error message, nothing wider than the screen
        for w in (390, 1280):
            await page.set_viewport_size({'width': w, 'height': 900})
            await page.evaluate("() => { try { localStorage.removeItem('chemlf-tools-v1'); } catch (e) {} }")
            for n in names + ['']:
                await page.evaluate("(t) => { location.hash = '#tools' + (t ? '-' + t : ''); }", n)
                await page.wait_for_timeout(350)
                info = await page.evaluate("""() => { const o = document.querySelector('#t-out'), e = o && o.querySelector('.sim-err');
                  return { err: e ? e.textContent : '', over: document.documentElement.scrollWidth - window.innerWidth,
                    wide: Array.from(document.querySelectorAll('main *')).filter((x) => {
                      if (x.getBoundingClientRect().right <= window.innerWidth + 1) return false;
                      // inside something that scrolls or clips sideways, a wide child is not an overflow of the page
                      for (let q = x.parentElement; q; q = q.parentElement) { const o = getComputedStyle(q).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return false; }
                      return true; }).map((x) => x.tagName + '.' + x.className).slice(0, 4) }; }""")
                checked += 1
                if info['err'] or info['over'] > 1 or info['wide']:
                    fails.append(f"{n or 'the tools index'} at {w} px: {json.dumps(info)}")
        await browser.close()
    print(f'{len(CASES)} tool runs, {checked} values and layouts checked against the Python module, {len(fails)} problems')
    for f in fails:
        print(' ', f)
    if errors:
        print(f'{len(errors)} page errors:')
        for e in errors[:10]:
            print('  ', e[:200])
    return 1 if fails or errors else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
