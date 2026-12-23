"""chem: chemistry and biochemistry calculations for the Chemistry and Biochemistry Learning Foundation, in the page.

Pure Python (only the math module), so it runs in the browser as well as on a desktop. Units, unless a function says
otherwise: amounts in mol, masses in g, volumes in L, concentrations in mol/L, pressures in atm, temperatures in K,
energies per mole in kJ/mol and entropies in J/(mol K); single-particle energies in J, wavelengths in nm and
wavenumbers in 1/cm. Atomic weights are the abridged standard atomic weights of the IUPAC commission (CIAAW); isotope
masses and abundances are the values NIST lists; constants are the 2019 SI values and CODATA 2022. Equilibrium
constants, pKa values and other measured data are never built in as facts: pass the values your table gives. Every
function has a docstring: help(chem.molar_mass) shows it.

    import chem
    print(round(chem.molar_mass('C6H12O6'), 2))                # 180.16 g/mol
    print(chem.balance('Fe + O2 -> Fe2O3'))                     # 4 Fe + 3 O2 -> 2 Fe2O3
    print(round(chem.pH_weak_acid(0.10, 4.76), 2))              # 2.88 for 0.10 M acetic acid
    print(round(chem.K_from_dG(-5.7), 1))                       # 10.0 at 298.15 K
    print(round(chem.photon_kj_per_mol(450), 1))                # 265.8 kJ/mol for blue light
"""
import math

__all__ = [
    # constants
    'AVOGADRO', 'BOLTZMANN', 'PLANCK', 'HBAR', 'LIGHT_SPEED', 'ELEMENTARY_CHARGE', 'GAS_CONSTANT', 'R_L_ATM', 'FARADAY',
    'ATM', 'BAR', 'TORR', 'CALORIE', 'EV', 'ZERO_CELSIUS', 'ELECTRON_MASS', 'ATOMIC_MASS_UNIT', 'BOHR_RADIUS',
    'RYDBERG', 'FINE_STRUCTURE', 'VACUUM_PERMITTIVITY', 'HARTREE', 'KW',
    # elements and formulas
    'element', 'atomic_weight', 'parse_formula', 'formula_charge', 'hill', 'molar_mass', 'percent_composition',
    'moles', 'grams', 'empirical_formula', 'molecular_formula', 'unsaturation', 'isotopes', 'monoisotopic_mass',
    'isotope_pattern',
    # stoichiometry
    'balance', 'balance_coefficients', 'theoretical_yield', 'percent_yield',
    # gases and solutions
    'ideal_gas', 'vdw_pressure', 'dilute', 'freezing_point_depression', 'boiling_point_elevation',
    'osmotic_pressure', 'clausius_clapeyron', 'heat',
    # thermodynamics and equilibrium
    'gibbs', 'K_from_dG', 'dG_from_K', 'dG_nonstandard', 'vant_hoff', 'quadratic', 'equilibrium', 'ksp_solubility',
    # acids and bases
    'pH_strong', 'alpha', 'pH_solution', 'pH_weak_acid', 'pH_weak_base', 'henderson_hasselbalch', 'buffer_capacity',
    'equivalence_volume', 'titration_pH', 'net_charge', 'isoelectric_point',
    # kinetics
    'zero_order', 'first_order', 'second_order', 'half_life', 'arrhenius_k', 'activation_energy', 'eyring_k', 'rk4',
    'michaelis_menten', 'inhibited_rate', 'lineweaver_burk', 'mm_fit', 'hill_saturation', 'binding_fraction',
    # electrochemistry and ions
    'nernst', 'dG_from_E', 'K_from_E0', 'electrolysis_mass', 'ionic_strength', 'activity_coefficient', 'transport_dG',
    # quantum chemistry and spectroscopy
    'photon_energy', 'photon_kj_per_mol', 'wavelength_from_energy', 'wavenumber', 'wavenumber_to_kj', 'frequency',
    'beer_lambert', 'absorbance', 'transmittance', 'hydrogen_energy', 'rydberg_wavelength', 'particle_in_box',
    'reduced_mass', 'harmonic_wavenumber', 'force_constant', 'rotational_constant', 'boltzmann_ratio', 'de_broglie',
    'jacobi_eigen', 'huckel', 'huckel_pi_energy', 'nmr_hz', 'nmr_ppm', 'multiplicity', 'pascal_row',
    # statistics for measurements
    'mean', 'stdev', 'rsd', 'pooled_stdev', 'round_sig', 't_critical', 'f_critical', 'confidence_interval',
    't_test_mean', 't_test_two', 'q_test', 'q_critical', 'grubbs', 'grubbs_critical', 'linear_fit',
    'calibration_unknown', 'detection_limit', 'propagate_sum', 'propagate_product',
    # biochemistry
    'AMINO_ACIDS', 'peptide_formula', 'peptide_mass',
]

# ---------------- constants ----------------
# The SI of 2019 fixes these seven-digit-and-more values exactly.
N_A = AVOGADRO = 6.02214076e23              # 1/mol
k_B = BOLTZMANN = 1.380649e-23              # J/K
h = PLANCK = 6.62607015e-34                 # J s
c = LIGHT_SPEED = 299792458.0               # m/s
e = ELEMENTARY_CHARGE = 1.602176634e-19     # C
hbar = HBAR = h / (2 * math.pi)             # J s
R = GAS_CONSTANT = N_A * k_B                # 8.314462618... J/(mol K), exact
F = FARADAY = N_A * e                       # 96485.33212... C/mol, exact
ATM = 101325.0                              # Pa in 1 atm, exact
BAR = 100000.0                              # Pa in 1 bar
TORR = ATM / 760                            # Pa in 1 torr
R_L_ATM = R / (ATM / 1000)                  # 0.082057366... L atm/(mol K)
CALORIE = 4.184                             # J in 1 thermochemical calorie, exact
EV = e                                      # J in 1 electronvolt
ZERO_CELSIUS = 273.15                       # K at 0 degrees Celsius
# Measured constants: CODATA 2022 recommended values (NIST, 2024).
m_e = ELECTRON_MASS = 9.1093837139e-31      # kg
u = ATOMIC_MASS_UNIT = 1.66053906892e-27    # kg
a0 = BOHR_RADIUS = 5.29177210544e-11        # m
RYDBERG = 10973731.568157                   # 1/m (for a nucleus of infinite mass)
FINE_STRUCTURE = 7.2973525643e-3
eps0 = VACUUM_PERMITTIVITY = e * e / (2 * FINE_STRUCTURE * h * c)   # 8.8541878188e-12 F/m
HARTREE = 2 * h * c * RYDBERG               # 4.3597447222e-18 J
KW = 1.0e-14                                # ion product of water at 25 degrees Celsius, the value textbooks use

# ---------------- elements ----------------
# ELEMENTS-BEGIN
_EL_DATA = ''
_ISO_DATA = ''
# ELEMENTS-END
_EL = {}
_BY_Z = {}
for _row in _EL_DATA.split(';'):
    if _row:
        _s, _z, _w, _n = _row.split(',')
        _EL[_s] = (int(_z), _n, float(_w) if _w != '-' else None)
        _BY_Z[int(_z)] = _s
_ISO = {}
for _row in _ISO_DATA.split(';'):
    if _row:
        _s, _a, _m, _f = _row.split(',')
        _ISO.setdefault(_s, []).append((int(_a), float(_m), float(_f)))
_D_MASS = 2.01410177812     # deuterium, written D in a formula


def element(x):
    """Facts about an element, by symbol ('Fe'), name ('iron') or atomic number (26).
    Returns a dict: symbol, name, Z and weight (the abridged standard atomic weight, or None when the element has
    no stable isotope of characteristic abundance)."""
    if isinstance(x, int):
        if x not in _BY_Z:
            raise ValueError('no element has atomic number %r' % x)
        s = _BY_Z[x]
    else:
        t = str(x).strip()
        s = t if t in _EL else None
        if s is None:
            for k, v in _EL.items():
                if v[1] == t.lower():
                    s = k
        if s is None:
            raise ValueError('unknown element %r' % x)
    z, name, w = _EL[s]
    return {'symbol': s, 'name': name, 'Z': z, 'weight': w}


def atomic_weight(symbol):
    """Standard atomic weight of an element (CIAAW abridged value, five significant figures): atomic_weight('Cl') is 35.45.
    'D' gives the mass of deuterium, 2.014."""
    if symbol == 'D':
        return _D_MASS
    if symbol not in _EL:
        raise ValueError('unknown element %r' % symbol)
    w = _EL[symbol][2]
    if w is None:
        raise ValueError('%s has no standard atomic weight (no stable isotope); use the mass of the isotope you mean' % symbol)
    return w


# ---------------- formulas ----------------
def _split_charge(f):
    """(formula without its charge, charge). A charge is written ^2-, ^+, a bare final + or -, or digits and a sign
    after a closing bracket: SO4^2-, NH4+, [Fe(CN)6]4-."""
    t = str(f).strip().replace(' ', '').replace('\u2212', '-').replace('\u00b7', '.').replace('*', '.')
    q = 0
    if '^' in t:
        t, tail = t.split('^', 1)
        tail = tail.strip('{}()')
        sign = -1 if tail.endswith('-') else 1 if tail.endswith('+') else 0
        if not sign:
            raise ValueError('a charge is written like ^2- or ^+ (found ^%s)' % tail)
        num = tail[:-1]
        q = sign * (int(num) if num else 1)
    elif t and t[-1] in '+-':
        k = len(t) - 1
        sign = -1 if t[-1] == '-' else 1
        j = k
        while j > 0 and t[j - 1].isdigit():
            j -= 1
        if j < k and j > 0 and t[j - 1] in ')]}':
            q = sign * int(t[j:k]); t = t[:j]
        else:
            n = 0
            while t and t[-1] in '+-':
                n += 1; t = t[:-1]
            q = sign * n
    return t, q


def formula_charge(formula):
    """The charge written on a formula: formula_charge('SO4^2-') is -2, formula_charge('NH4+') is 1, formula_charge('H2O') is 0."""
    return _split_charge(formula)[1]


def parse_formula(formula):
    """Count the atoms in a chemical formula. Returns a dict such as {'Ca': 1, 'O': 2, 'H': 2} for 'Ca(OH)2'.
    Understands nested brackets, hydrates written with a dot ('CuSO4.5H2O'), D for deuterium, decimal subscripts
    ('Fe0.95O') and a charge at the end ('SO4^2-', 'NH4+'), which it ignores (see formula_charge)."""
    t, _ = _split_charge(formula)
    if not t:
        raise ValueError('the formula is empty')
    total = {}
    for part in t.split('.'):
        if not part:
            raise ValueError('a dot in %r has nothing on one side' % formula)
        k = 0
        while k < len(part) and (part[k].isdigit()):
            k += 1
        mult = int(part[:k]) if k else 1
        counts = _parse_group(part[k:], formula)
        for s, n in counts.items():
            total[s] = total.get(s, 0) + n * mult
    return total


def _number(t, i):
    j = i
    while j < len(t) and (t[j].isdigit() or (t[j] == '.' and j + 1 < len(t) and t[j + 1].isdigit())):
        j += 1
    if j == i:
        return 1, i
    s = t[i:j]
    return (float(s) if '.' in s else int(s)), j


def _parse_group(t, whole):
    stack = [{}]
    i = 0
    OPEN, CLOSE = '([{', ')]}'
    while i < len(t):
        ch = t[i]
        if ch in OPEN:
            stack.append({}); i += 1
        elif ch in CLOSE:
            if len(stack) < 2:
                raise ValueError('a bracket closes that was never opened in %r' % whole)
            grp = stack.pop()
            n, i = _number(t, i + 1)
            for s, k in grp.items():
                stack[-1][s] = stack[-1].get(s, 0) + k * n
        elif ch.isupper():
            j = i + 1
            while j < len(t) and t[j].islower():
                j += 1
            sym = t[i:j]
            while sym not in _EL and sym != 'D' and len(sym) > 1:
                sym = sym[:-1]; j -= 1
            if sym not in _EL and sym != 'D':
                raise ValueError('unknown element %r in %r' % (t[i:j], whole))
            n, i = _number(t, j)
            stack[-1][sym] = stack[-1].get(sym, 0) + n
        else:
            raise ValueError('cannot read %r in the formula %r' % (ch, whole))
    if len(stack) != 1:
        raise ValueError('a bracket is not closed in %r' % whole)
    return stack[0]


def _counts(x):
    return dict(x) if isinstance(x, dict) else parse_formula(x)


def _num(n):
    if abs(n - round(n)) < 1e-9:
        n = int(round(n))
        return '' if n == 1 else str(n)
    return ('%.4f' % n).rstrip('0').rstrip('.')


def hill(formula):
    """Write a formula in Hill order: carbon, then hydrogen, then the other elements in alphabetical order (all
    alphabetical when there is no carbon). hill({'O': 1, 'H': 6, 'C': 2}) is 'C2H6O'."""
    cnt = {s: n for s, n in _counts(formula).items() if n}
    order = sorted(cnt)
    if 'C' in cnt:
        order = ['C'] + (['H'] if 'H' in cnt else []) + [s for s in order if s not in ('C', 'H')]
    return ''.join(s + _num(cnt[s]) for s in order)


def molar_mass(formula):
    """Molar mass in g/mol from the standard atomic weights: molar_mass('H2SO4') is 98.07 to two decimal places.
    Takes a formula or a dict of atom counts."""
    return sum(atomic_weight(s) * n for s, n in _counts(formula).items())


def percent_composition(formula):
    """Mass percent of each element: percent_composition('H2O') is {'H': 11.19, 'O': 88.81} to two decimal places."""
    cnt = _counts(formula)
    M = molar_mass(cnt)
    return {s: 100 * atomic_weight(s) * n / M for s, n in cnt.items()}


def moles(mass_g, formula):
    """Amount in mol of a mass in grams: moles(36.03, 'H2O') is 2.000."""
    return mass_g / molar_mass(formula)


def grams(amount_mol, formula):
    """Mass in grams of an amount in mol: grams(0.5, 'NaCl') is 29.22."""
    return amount_mol * molar_mass(formula)


def empirical_formula(composition, tolerance=0.06, max_multiplier=12):
    """The simplest whole-number formula from masses or mass percents of the elements.
    empirical_formula({'C': 40.00, 'H': 6.71, 'O': 53.29}) is 'CH2O'. The mole ratios are multiplied by 1, 2, 3, ...
    until each is within `tolerance` of a whole number."""
    mol = {s: m / atomic_weight(s) for s, m in composition.items() if m > 0}
    if not mol:
        raise ValueError('no element has a positive amount')
    low = min(mol.values())
    ratio = {s: v / low for s, v in mol.items()}
    for k in range(1, max_multiplier + 1):
        if all(abs(v * k - round(v * k)) <= tolerance for v in ratio.values()):
            return hill({s: int(round(v * k)) for s, v in ratio.items()})
    raise ValueError('no whole-number ratio within the tolerance up to a multiplier of %d: %s' % (max_multiplier, ratio))


def molecular_formula(empirical, molar_mass_g):
    """Scale an empirical formula to a measured molar mass: molecular_formula('CH2O', 180.2) is 'C6H12O6'."""
    cnt = _counts(empirical)
    k = int(round(molar_mass_g / molar_mass(cnt)))
    if k < 1:
        raise ValueError('the molar mass is smaller than that of the empirical formula')
    return hill({s: n * k for s, n in cnt.items()})


def unsaturation(formula):
    """Degrees of unsaturation (rings plus pi bonds) of a formula made of C, H, N, O, S, P (valence 3) and halogens:
    (2C + 2 + N + P - H - X) / 2. unsaturation('C6H6') is 4."""
    cnt = _counts(formula)
    C = cnt.get('C', 0) + cnt.get('Si', 0)
    H = cnt.get('H', 0) + cnt.get('D', 0)
    N = cnt.get('N', 0) + cnt.get('P', 0)
    X = sum(cnt.get(s, 0) for s in ('F', 'Cl', 'Br', 'I'))
    other = [s for s in cnt if s not in ('C', 'Si', 'H', 'D', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I')]
    if other:
        raise ValueError('degrees of unsaturation are defined here for C, H, N, O, S, P and halogens (found %s)' % ', '.join(other))
    return (2 * C + 2 + N - H - X - formula_charge(formula) if not isinstance(formula, dict) else 2 * C + 2 + N - H - X) / 2


def isotopes(symbol):
    """The stable isotopes of an element as a list of (mass number, relative atomic mass, mole fraction), for the
    elements common in organic chemistry, biochemistry and mass spectrometry (NIST values)."""
    if symbol not in _ISO:
        raise ValueError('no isotope data here for %r (available: %s)' % (symbol, ', '.join(sorted(_ISO))))
    return list(_ISO[symbol])


def monoisotopic_mass(formula):
    """Mass in u of the molecule made of the most abundant isotope of each element, as a mass spectrometer of high
    resolution reports it: monoisotopic_mass('C6H12O6') is 180.0634. A charge on the formula removes or adds
    electrons (0.000549 u each)."""
    total = 0.0
    for s, n in _counts(formula).items():
        if s == 'D':
            total += _D_MASS * n
        else:
            best = max(isotopes(s), key=lambda t: t[2])
            total += best[1] * n
    q = 0 if isinstance(formula, dict) else formula_charge(formula)
    return total - q * (m_e / u)


def isotope_pattern(formula, threshold=0.05):
    """The isotope peaks of a molecular formula: a list of (nominal mass, mean exact mass, relative intensity), with
    the tallest peak at 100. Peaks under `threshold` percent are left out. One chlorine gives M and M+2 near 100:32;
    one bromine near 100:97. Whole-number subscripts only."""
    peaks = {0: (1.0, 0.0)}           # nominal mass -> (probability, probability-weighted exact mass)
    for s, n in _counts(formula).items():
        if abs(n - round(n)) > 1e-9:
            raise ValueError('an isotope pattern needs whole-number subscripts')
        iso = [(2, _D_MASS, 1.0)] if s == 'D' else isotopes(s)
        for _ in range(int(round(n))):
            nxt = {}
            for a0_, (p0, m0) in peaks.items():
                for a1, m1, f1 in iso:
                    p = p0 * f1
                    if p < 1e-12:
                        continue
                    pa, ma = nxt.get(a0_ + a1, (0.0, 0.0))
                    nxt[a0_ + a1] = (pa + p, ma + p * (m0 / p0 + m1) if p0 else ma)
            peaks = nxt
    top = max(p for p, _ in peaks.values())
    out = [(a, mw / p, 100 * p / top) for a, (p, mw) in sorted(peaks.items()) if 100 * p / top >= threshold]
    return out


# ---------------- stoichiometry ----------------
def _split_equation(equation):
    t = str(equation)
    for arrow in ('<=>', '<->', '->', '\u2192', '\u21cc', '\u2194', '='):
        if arrow in t:
            left, right = t.split(arrow, 1)
            break
    else:
        raise ValueError('an equation needs an arrow: reactants -> products')

    def side(s):
        out = []
        for term in s.split(' + ') if ' + ' in s else [s]:
            term = term.strip()
            if not term:
                continue
            k = 0
            while k < len(term) and (term[k].isdigit() or term[k] == ' '):
                k += 1
            if k and term[:k].strip() and not term[k:k + 1].isdigit():
                term = term[k:].strip()          # drop a coefficient the writer already put in
            out.append(term)
        if not out:
            raise ValueError('one side of the equation is empty')
        return out
    return side(left), side(right)


def _gcd_list(v):
    g = 0
    for x in v:
        g = math.gcd(g, abs(x))
    return g or 1


def balance_coefficients(equation):
    """Smallest whole-number coefficients that balance an equation, as (reactant coefficients, product coefficients).
    balance_coefficients('C3H8 + O2 -> CO2 + H2O') is ([1, 5], [3, 4]). Species are separated by ' + ' (with spaces,
    so that a charge such as Fe^3+ is not mistaken for a plus sign); charges are balanced too. Raises ValueError when
    the equation cannot be balanced or can be balanced in more than one independent way."""
    left, right = _split_equation(equation)
    species = left + right
    counts = [parse_formula(s) for s in species]
    charges = [formula_charge(s) for s in species]
    elements = sorted({el for cnt in counts for el in cnt})
    rows = []
    for el in elements:
        row = [cnt.get(el, 0) * (1 if k < len(left) else -1) for k, cnt in enumerate(counts)]
        if any(abs(x - round(x)) > 1e-9 for x in row):
            raise ValueError('balancing needs whole-number subscripts')
        rows.append([int(round(x)) for x in row])
    if any(charges):
        rows.append([q * (1 if k < len(left) else -1) for k, q in enumerate(charges)])
    n = len(species)
    # fraction-free elimination to reduced row echelon form
    pivots = []
    r = 0
    for col in range(n):
        p = next((i for i in range(r, len(rows)) if rows[i][col] != 0), None)
        if p is None:
            continue
        rows[r], rows[p] = rows[p], rows[r]
        for i in range(len(rows)):
            if i != r and rows[i][col] != 0:
                a, b = rows[r][col], rows[i][col]
                rows[i] = [a * x - b * y for x, y in zip(rows[i], rows[r])]
                g = _gcd_list(rows[i])
                rows[i] = [x // g for x in rows[i]]
        pivots.append(col)
        r += 1
        if r == len(rows):
            break
    free = [j for j in range(n) if j not in pivots]
    if len(free) != 1:
        raise ValueError('the equation cannot be balanced' if not free else
                         'the equation can be balanced in more than one independent way (it combines separate reactions)')
    f = free[0]
    # pivot variable x_p = -(row[f] / row[p]) * x_f ; choose x_f so that every coefficient is a whole number
    lcm = 1
    for i, p in enumerate(pivots):
        d = abs(rows[i][p]) // math.gcd(abs(rows[i][p]), abs(rows[i][f]) or abs(rows[i][p]))
        lcm = lcm * d // math.gcd(lcm, d)
    x = [0] * n
    x[f] = lcm
    for i, p in enumerate(pivots):
        x[p] = -rows[i][f] * lcm // rows[i][p]
    if any(v < 0 for v in x):
        x = [-v for v in x]
    if any(v <= 0 for v in x):
        raise ValueError('the equation cannot be balanced with positive coefficients (check the formulas)')
    g = _gcd_list(x)
    x = [v // g for v in x]
    return x[:len(left)], x[len(left):]


def balance(equation):
    """Balance a chemical equation and return it as text: balance('Fe + O2 -> Fe2O3') is '4 Fe + 3 O2 -> 2 Fe2O3'.
    Write species separated by ' + ' and an arrow (->); ions carry their charges, as in
    'MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O'."""
    left, right = _split_equation(equation)
    a, b = balance_coefficients(equation)
    fmt = lambda k, s: (str(k) + ' ' if k != 1 else '') + s
    return ' + '.join(fmt(k, s) for k, s in zip(a, left)) + ' -> ' + ' + '.join(fmt(k, s) for k, s in zip(b, right))


def theoretical_yield(equation, masses, product):
    """Grams of `product` that the given masses of reactants (a dict, in grams) can make, and the limiting reactant.
    theoretical_yield('H2 + O2 -> H2O', {'H2': 4.0, 'O2': 40.0}, 'H2O') is about (35.7, 'H2'). Reactants left out
    of `masses` are taken to be in excess."""
    left, right = _split_equation(equation)
    a, b = balance_coefficients(equation)
    if product not in right:
        raise ValueError('%r is not a product of the equation' % product)
    for s in masses:
        if s not in left:
            raise ValueError('%r is not a reactant of the equation' % s)
    extents = {s: masses[s] / molar_mass(s) / a[left.index(s)] for s in masses}
    if not extents:
        raise ValueError('give the mass of at least one reactant')
    lim = min(extents, key=extents.get)
    return extents[lim] * b[right.index(product)] * molar_mass(product), lim


def percent_yield(actual, theoretical):
    """Percent yield: 100 * actual / theoretical."""
    return 100.0 * actual / theoretical
