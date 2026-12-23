"""Chemistry and Biochemistry Learning Foundation: runs a learner's Python code and checks it against tests (with the chem helper module).

The same file runs in two places:
  * in the browser, inside a Web Worker running Brython (handle(request_json) -> result_json);
  * on the build machine under CPython, to verify every exercise (python3 -I pyharness.py < request.json).

Request:  {"mode": "run" | "check", "src": str, "tests": str, "expect": str | null, "stdin": str | null,
           "cases": [{"stdin": str, "stdout": str}, ...] | null   (the first case is the stdin/expect pair)}
Result:   {"result": "ok" | "pass" | "fail" | "error", "out": str, "tb": str,
           "tests": [{"line": int, "src": str, "ok": bool, "msg": str}], "passed": int, "total": int,
           "stdout_ok": bool | null, "stdout_msg": str, "restart": bool}
"""
import sys
import json
import io
import types

IN_BROWSER = sys.implementation.name.lower() == 'brython'
YOUR_CODE = '<your code>'
TESTS = '<tests>'
OUT_LIMIT = 200000
RECURSION_LIMIT = 1000


# ---------- chem: formulas, stoichiometry, equilibrium, acids and bases, kinetics, spectroscopy, statistics (generated from src/chem.py by scripts/embed_chem.py; edit chem.py, not this) ----------
CHEM_SRC = r'''"""chem: chemistry and biochemistry calculations for the Chemistry and Biochemistry Learning Foundation, in the page.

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
_EL_DATA = 'H,1,1.0080,hydrogen;He,2,4.0026,helium;Li,3,6.94,lithium;Be,4,9.0122,beryllium;B,5,10.81,boron;C,6,12.011,carbon;N,7,14.007,nitrogen;O,8,15.999,oxygen;F,9,18.998,fluorine;Ne,10,20.180,neon;Na,11,22.990,sodium;Mg,12,24.305,magnesium;Al,13,26.982,aluminum;Si,14,28.085,silicon;P,15,30.974,phosphorus;S,16,32.06,sulfur;Cl,17,35.45,chlorine;Ar,18,39.95,argon;K,19,39.098,potassium;Ca,20,40.078,calcium;Sc,21,44.956,scandium;Ti,22,47.867,titanium;V,23,50.942,vanadium;Cr,24,51.996,chromium;Mn,25,54.938,manganese;Fe,26,55.845,iron;Co,27,58.933,cobalt;Ni,28,58.693,nickel;Cu,29,63.546,copper;Zn,30,65.38,zinc;Ga,31,69.723,gallium;Ge,32,72.630,germanium;As,33,74.922,arsenic;Se,34,78.971,selenium;Br,35,79.904,bromine;Kr,36,83.798,krypton;Rb,37,85.468,rubidium;Sr,38,87.62,strontium;Y,39,88.906,yttrium;Zr,40,91.222,zirconium;Nb,41,92.906,niobium;Mo,42,95.95,molybdenum;Tc,43,-,technetium;Ru,44,101.07,ruthenium;Rh,45,102.91,rhodium;Pd,46,106.42,palladium;Ag,47,107.87,silver;Cd,48,112.41,cadmium;In,49,114.82,indium;Sn,50,118.71,tin;Sb,51,121.76,antimony;Te,52,127.60,tellurium;I,53,126.90,iodine;Xe,54,131.29,xenon;Cs,55,132.91,cesium;Ba,56,137.33,barium;La,57,138.91,lanthanum;Ce,58,140.12,cerium;Pr,59,140.91,praseodymium;Nd,60,144.24,neodymium;Pm,61,-,promethium;Sm,62,150.36,samarium;Eu,63,151.96,europium;Gd,64,157.25,gadolinium;Tb,65,158.93,terbium;Dy,66,162.50,dysprosium;Ho,67,164.93,holmium;Er,68,167.26,erbium;Tm,69,168.93,thulium;Yb,70,173.05,ytterbium;Lu,71,174.97,lutetium;Hf,72,178.49,hafnium;Ta,73,180.95,tantalum;W,74,183.84,tungsten;Re,75,186.21,rhenium;Os,76,190.23,osmium;Ir,77,192.22,iridium;Pt,78,195.08,platinum;Au,79,196.97,gold;Hg,80,200.59,mercury;Tl,81,204.38,thallium;Pb,82,207.2,lead;Bi,83,208.98,bismuth;Po,84,-,polonium;At,85,-,astatine;Rn,86,-,radon;Fr,87,-,francium;Ra,88,-,radium;Ac,89,-,actinium;Th,90,232.04,thorium;Pa,91,231.04,protactinium;U,92,238.03,uranium;Np,93,-,neptunium;Pu,94,-,plutonium;Am,95,-,americium;Cm,96,-,curium;Bk,97,-,berkelium;Cf,98,-,californium;Es,99,-,einsteinium;Fm,100,-,fermium;Md,101,-,mendelevium;No,102,-,nobelium;Lr,103,-,lawrencium;Rf,104,-,rutherfordium;Db,105,-,dubnium;Sg,106,-,seaborgium;Bh,107,-,bohrium;Hs,108,-,hassium;Mt,109,-,meitnerium;Ds,110,-,darmstadtium;Rg,111,-,roentgenium;Cn,112,-,copernicium;Nh,113,-,nihonium;Fl,114,-,flerovium;Mc,115,-,moscovium;Lv,116,-,livermorium;Ts,117,-,tennessine;Og,118,-,oganesson'
_ISO_DATA = 'H,1,1.00782503223,0.999885;H,2,2.01410177812,0.000115;Li,6,6.0151228874,0.0759;Li,7,7.0160034366,0.9241;B,10,10.01293695,0.199;B,11,11.00930536,0.801;C,12,12,0.9893;C,13,13.00335483507,0.0107;N,14,14.00307400443,0.99636;N,15,15.00010889888,0.00364;O,16,15.99491461957,0.99757;O,17,16.99913175650,0.00038;O,18,17.99915961286,0.00205;F,19,18.99840316273,1;Na,23,22.9897692820,1;Mg,24,23.985041697,0.7899;Mg,25,24.985836976,0.1000;Mg,26,25.982592968,0.1101;Al,27,26.98153853,1;Si,28,27.97692653465,0.92223;Si,29,28.97649466490,0.04685;Si,30,29.973770136,0.03092;P,31,30.97376199842,1;S,32,31.9720711744,0.9499;S,33,32.9714589098,0.0075;S,34,33.967867004,0.0425;S,36,35.96708071,0.0001;Cl,35,34.968852682,0.7576;Cl,37,36.965902602,0.2424;K,39,38.9637064864,0.932581;K,40,39.963998166,0.000117;K,41,40.9618252579,0.067302;Ca,40,39.962590863,0.96941;Ca,42,41.95861783,0.00647;Ca,43,42.95876644,0.00135;Ca,44,43.95548156,0.02086;Ca,46,45.9536890,0.00004;Ca,48,47.95252276,0.00187;Mn,55,54.938044,1;Fe,54,53.93960899,0.05845;Fe,56,55.93493633,0.91754;Fe,57,56.93539284,0.02119;Fe,58,57.93327443,0.00282;Co,59,58.933194,1;Cu,63,62.92959772,0.6915;Cu,65,64.92778970,0.3085;Zn,64,63.92914201,0.4917;Zn,66,65.92603381,0.2773;Zn,67,66.92712775,0.0404;Zn,68,67.92484455,0.1845;Zn,70,69.9253192,0.0061;As,75,74.921595,1;Se,74,73.922475934,0.0089;Se,76,75.919213704,0.0937;Se,77,76.919914154,0.0763;Se,78,77.91730928,0.2377;Se,80,79.9165218,0.4961;Se,82,81.9166995,0.0873;Br,79,78.9183376,0.5069;Br,81,80.9162897,0.4931;I,127,126.9044719,1'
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
    Understands nested brackets, hydrates written with a dot ('CuSO4.5H2O'), D for deuterium, and a charge at the
    end ('SO4^2-', 'NH4+'), which it ignores (see formula_charge). Subscripts are whole numbers; for a compound such as
    Fe0.95O pass the counts as a dict, {'Fe': 0.95, 'O': 1}, to molar_mass and the other functions."""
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
    while j < len(t) and t[j].isdigit():
        j += 1
    if j == i:
        return 1, i
    return int(t[i:j]), j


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
    (2C + 2 + N + P - H - X) / 2, for a neutral molecule. unsaturation('C6H6') is 4."""
    cnt = _counts(formula)
    C = cnt.get('C', 0) + cnt.get('Si', 0)
    H = cnt.get('H', 0) + cnt.get('D', 0)
    N = cnt.get('N', 0) + cnt.get('P', 0)
    X = sum(cnt.get(s, 0) for s in ('F', 'Cl', 'Br', 'I'))
    other = [s for s in cnt if s not in ('C', 'Si', 'H', 'D', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I')]
    if other:
        raise ValueError('degrees of unsaturation are defined here for C, H, N, O, S, P and halogens (found %s)' % ', '.join(other))
    return (2 * C + 2 + N - H - X) / 2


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
    peaks = {0: (1.0, 0.0)}           # nominal mass -> (probability, sum of probability times exact mass)
    for s, n in _counts(formula).items():
        if abs(n - round(n)) > 1e-9:
            raise ValueError('an isotope pattern needs whole-number subscripts')
        iso = [(2, _D_MASS, 1.0)] if s == 'D' else isotopes(s)
        for _ in range(int(round(n))):
            nxt = {}
            for mass_number, (p0, pm0) in peaks.items():
                for a1, m1, f1 in iso:
                    p = p0 * f1
                    if p < 1e-13:
                        continue
                    pa, pma = nxt.get(mass_number + a1, (0.0, 0.0))
                    nxt[mass_number + a1] = (pa + p, pma + f1 * pm0 + p * m1)
            peaks = nxt
    top = max(p for p, _ in peaks.values())
    return [(a, pm / p, 100 * p / top) for a, (p, pm) in sorted(peaks.items()) if 100 * p / top >= threshold]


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


# ---------------- gases and solutions ----------------
def ideal_gas(P=None, V=None, n=None, T=None, R=R_L_ATM):
    """Solve PV = nRT for the one quantity left as None. With the default R the units are atm, L, mol and K:
    ideal_gas(P=1.0, n=1.0, T=273.15) is 22.41 L. Pass R=chem.GAS_CONSTANT to work in Pa and cubic meters."""
    missing = [name for name, v in (('P', P), ('V', V), ('n', n), ('T', T)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of P, V, n and T as None')
    if P is None:
        return n * R * T / V
    if V is None:
        return n * R * T / P
    if n is None:
        return P * V / (R * T)
    return P * V / (n * R)


def vdw_pressure(n, V, T, a, b, R=R_L_ATM):
    """Pressure of a van der Waals gas: nRT/(V - nb) - a n^2/V^2, with a in L^2 atm/mol^2 and b in L/mol by default."""
    return n * R * T / (V - n * b) - a * n * n / (V * V)


def dilute(c1=None, v1=None, c2=None, v2=None):
    """Solve c1 v1 = c2 v2 for the one quantity left as None: dilute(c1=12.0, c2=0.50, v2=250.0) is 10.4 (mL of stock)."""
    missing = [name for name, v in (('c1', c1), ('v1', v1), ('c2', c2), ('v2', v2)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of c1, v1, c2 and v2 as None')
    if c1 is None:
        return c2 * v2 / v1
    if v1 is None:
        return c2 * v2 / c1
    if c2 is None:
        return c1 * v1 / v2
    return c1 * v1 / c2


def freezing_point_depression(Kf, molality, i=1):
    """How far the freezing point falls, in K: i Kf m. For water Kf is 1.86 K kg/mol."""
    return i * Kf * molality


def boiling_point_elevation(Kb, molality, i=1):
    """How far the boiling point rises, in K: i Kb m. For water Kb is 0.512 K kg/mol."""
    return i * Kb * molality


def osmotic_pressure(molarity, T=298.15, i=1):
    """Osmotic pressure in atm: i M R T."""
    return i * molarity * R_L_ATM * T


def clausius_clapeyron(P1, T1, T2, dH_vap):
    """Vapor pressure at T2 from the pressure P1 at T1 and the enthalpy of vaporization in kJ/mol (taken as constant):
    P2 = P1 exp(-(dH/R)(1/T2 - 1/T1)). The answer has the units of P1."""
    return P1 * math.exp(-(dH_vap * 1000 / R) * (1 / T2 - 1 / T1))


def heat(mass_g, specific_heat, dT):
    """Heat in J to change the temperature of a mass: q = m c dT, with c in J/(g K). Water: 4.184 J/(g K)."""
    return mass_g * specific_heat * dT


# ---------------- thermodynamics and equilibrium ----------------
def gibbs(dH, dS, T=298.15):
    """Gibbs energy change in kJ/mol from dH in kJ/mol and dS in J/(mol K): dG = dH - T dS."""
    return dH - T * dS / 1000


def K_from_dG(dG, T=298.15):
    """Equilibrium constant from a standard Gibbs energy change in kJ/mol: K = exp(-dG/RT)."""
    return math.exp(-dG * 1000 / (R * T))


def dG_from_K(K, T=298.15):
    """Standard Gibbs energy change in kJ/mol from an equilibrium constant: dG = -RT ln K."""
    return -R * T * math.log(K) / 1000


def dG_nonstandard(dG0, Q, T=298.15):
    """Gibbs energy change in kJ/mol away from standard conditions: dG = dG0 + RT ln Q."""
    return dG0 + R * T * math.log(Q) / 1000


def vant_hoff(K1, T1, T2, dH):
    """Equilibrium constant at T2 from K1 at T1 and a reaction enthalpy in kJ/mol taken as constant (van 't Hoff)."""
    return K1 * math.exp(-(dH * 1000 / R) * (1 / T2 - 1 / T1))


def quadratic(a, b, c):
    """Real roots of a x^2 + b x + c = 0, smaller first, computed without loss of precision. Returns a tuple of
    zero, one or two roots."""
    if a == 0:
        return () if b == 0 else (-c / b,)
    disc = b * b - 4 * a * c
    if disc < 0:
        return ()
    if disc == 0:
        return (-b / (2 * a),)
    q = -0.5 * (b + math.copysign(math.sqrt(disc), b))
    r1 = q / a
    r2 = c / q if q != 0 else -b / a - r1
    return (min(r1, r2), max(r1, r2))


def _bisect(f, lo, hi, tol=1e-13, steps=200):
    flo, fhi = f(lo), f(hi)
    if flo == 0:
        return lo
    if fhi == 0:
        return hi
    if (flo > 0) == (fhi > 0):
        raise ValueError('no root between the limits')
    for _ in range(steps):
        mid = 0.5 * (lo + hi)
        fm = f(mid)
        # stop at a root, at the tolerance (relative to the root: a solubility of 1e-12 needs its own scale), or when
        # the two limits have become neighboring floating-point numbers
        if fm == 0 or hi - lo <= tol * abs(mid) or mid == lo or mid == hi:
            return mid
        if (fm > 0) == (flo > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return 0.5 * (lo + hi)


def equilibrium(K, start, nu):
    """Equilibrium amounts for one reaction. `start` gives the starting concentration (or pressure) of each species
    and `nu` its coefficient, negative for reactants and positive for products; pure solids and liquids are left out.
    For N2 + 3 H2 = 2 NH3 with K = 0.50: equilibrium(0.50, {'N2': 1.0, 'H2': 3.0, 'NH3': 0.0}, {'N2': -1, 'H2': -3, 'NH3': 2}).
    Returns a dict of equilibrium values. Activities are taken as the numbers themselves (ideal behavior)."""
    sp = list(nu)
    c0 = {s: float(start.get(s, 0.0)) for s in sp}
    if any(v < 0 for v in c0.values()):
        raise ValueError('a starting amount is negative')
    lo = max([-c0[s] / nu[s] for s in sp if nu[s] > 0] or [-1e300])     # products cannot go below zero
    hi = min([c0[s] / -nu[s] for s in sp if nu[s] < 0] or [1e300])     # reactants cannot go below zero
    if not lo < hi:
        raise ValueError('the reaction cannot move from this starting point')
    if lo < -1e299 or hi > 1e299:
        raise ValueError('give the reaction at least one reactant and one product')
    lnK = math.log(K)

    def f(x):
        return sum(nu[s] * math.log(c0[s] + nu[s] * x) for s in sp) - lnK
    span = hi - lo
    x = _bisect(f, lo + span * 1e-15, hi - span * 1e-15)
    return {s: c0[s] + nu[s] * x for s in sp}


def ksp_solubility(Ksp, m=1, n=1, common_cation=0.0, common_anion=0.0):
    """Molar solubility s of a salt M_m X_n from its solubility product, with an optional common ion already in
    solution: (m s + common_cation)^m (n s + common_anion)^n = Ksp. ksp_solubility(1.8e-10) is 1.3e-5 for AgCl.
    Ideal behavior; no other equilibria."""
    def f(u):                                    # u = ln s: solubilities run over many powers of ten
        s = math.exp(u)
        return m * math.log(m * s + common_cation) + n * math.log(n * s + common_anion) - math.log(Ksp)
    hi = 0.0
    while f(hi) < 0:
        hi += math.log(10)
        if hi > math.log(1e6) + 1e-9:
            raise ValueError('the salt is too soluble for a solubility product to describe it')
    return math.exp(_bisect(f, math.log(1e-300), hi, tol=1e-15))


# ---------------- acids and bases ----------------
def pH_strong(c_acid=0.0, c_base=0.0, kw=KW):
    """pH of a solution of a strong monoprotic acid and/or a strong base, with the self-ionization of water included
    (so 1e-8 M HCl comes out just under 7, not 8)."""
    d = c_acid - c_base
    root = math.sqrt(d * d + 4 * kw)
    hplus = 0.5 * (d + root) if d >= 0 else kw / (0.5 * (-d + root))    # the second form avoids subtracting near-equal numbers
    return -math.log10(hplus)


def alpha(pH, pKas):
    """Fractions of an acid in each protonation state at a pH, from the fully protonated form down to the fully
    deprotonated one. alpha(7.4, [2.15, 7.20, 12.35]) gives the four fractions of the phosphoric acid system."""
    x = 10.0 ** (-pH)
    terms = [1.0]
    for k, pk in enumerate(pKas):
        terms.append(terms[-1] * 10.0 ** (-pk) / x)
    tot = sum(terms)
    return [t / tot for t in terms]


def _mean_charge(pH, pKas, z0):
    a = alpha(pH, pKas)
    return sum(f * (z0 - j) for j, f in enumerate(a))


def pH_solution(components, strong=0.0, kw=KW):
    """pH of a mixture, from the charge balance, with no approximations except ideal behavior.
    `components` is a list of (total concentration, [pKa1, pKa2, ...], charge of the fully protonated form):
    acetic acid is (C, [4.76], 0); ammonia or ammonium is (C, [9.25], 1); phosphate is (C, [2.15, 7.20, 12.35], 0).
    `strong` is the net concentration of charge from ions that do not react with water: +[Na+] - [Cl-].
    0.10 M sodium acetate is pH_solution([(0.10, [4.76], 0)], strong=0.10)."""
    def f(pH):
        x = 10.0 ** (-pH)
        return x - kw / x + strong + sum(C * _mean_charge(pH, pk, z0) for C, pk, z0 in components)
    return _bisect(f, -3.0, 17.0, tol=1e-12)


def pH_weak_acid(C, pKa, kw=KW):
    """pH of a solution of a weak monoprotic acid HA of concentration C: pH_weak_acid(0.10, 4.76) is 2.88."""
    return pH_solution([(C, [pKa], 0)], kw=kw)


def pH_weak_base(C, pKb, kw=KW):
    """pH of a solution of a weak base B of concentration C: pH_weak_base(0.10, 4.75) is 11.12 for ammonia."""
    return pH_solution([(C, [-math.log10(kw) - pKb], 1)], kw=kw)


def henderson_hasselbalch(pKa, base, acid):
    """pH of a buffer by the Henderson-Hasselbalch equation: pKa + log10(base/acid). An approximation that takes the
    amounts mixed as the amounts at equilibrium; pH_solution makes no such assumption."""
    return pKa + math.log10(base / acid)


def buffer_capacity(pH, C, pKa, kw=KW):
    """Buffer capacity in mol/L per pH unit of a monoprotic buffer of total concentration C:
    2.303 (C Ka [H+]/(Ka + [H+])^2 + [H+] + Kw/[H+])."""
    x, ka = 10.0 ** (-pH), 10.0 ** (-pKa)
    return math.log(10) * (C * ka * x / (ka + x) ** 2 + x + kw / x)


def equivalence_volume(c_analyte, v_analyte, c_titrant, protons=1):
    """Volume of titrant at the equivalence point (the units of v_analyte): protons * c_analyte * v_analyte / c_titrant."""
    return protons * c_analyte * v_analyte / c_titrant


def titration_pH(c_analyte, v_analyte, c_titrant, v_titrant, pKas=(), titrant='base', z0=None, kw=KW):
    """pH after adding v_titrant of a strong titrant to v_analyte of analyte (same volume units).
    titrant='base': the analyte is an acid, strong when pKas is empty, otherwise weak with those pKa values.
    titrant='acid': the analyte is a base, strong when pKas is empty, otherwise the weak base whose conjugate acid has
    those pKa values. z0 is the charge of the analyte's fully protonated form (default 0 for an acid such as acetic
    acid, and the number of pKas for a base such as ammonia). The exact charge balance is solved at every point.
    titration_pH(0.100, 25.0, 0.100, 12.5, pKas=[4.76]) is 4.76, the half-equivalence point."""
    if titrant not in ('base', 'acid'):
        raise ValueError("titrant is 'base' or 'acid'")
    V = v_analyte + v_titrant
    ca, ct = c_analyte * v_analyte / V, c_titrant * v_titrant / V
    pk = list(pKas)
    if titrant == 'base':
        if not pk:
            return pH_strong(c_acid=ca, c_base=ct, kw=kw)
        zz = 0 if z0 is None else z0
        # the acid was added in its fully protonated form with counter-ions of charge -zz; the titrant brings Na+
        return pH_solution([(ca, pk, zz)], strong=ct - zz * ca, kw=kw)
    if not pk:
        return pH_strong(c_acid=ct, c_base=ca, kw=kw)
    zz = len(pk) if z0 is None else z0
    # the base was added in its fully deprotonated form (charge zz - number of pKas) with its counter-ions; the titrant brings Cl-
    return pH_solution([(ca, pk, zz)], strong=-ct - (zz - len(pk)) * ca, kw=kw)


def net_charge(pH, groups):
    """Average net charge of a molecule with independent ionizable groups. `groups` is a list of (pKa, charge of the
    protonated form): a carboxyl group is (pKa, 0), an amino group is (pKa, 1). For glycine:
    net_charge(7.0, [(2.34, 0), (9.60, 1)]) is close to 0."""
    total = 0.0
    for pKa, z in groups:
        frac_prot = 1.0 / (1.0 + 10.0 ** (pH - pKa))
        total += z * frac_prot + (z - 1) * (1 - frac_prot)
    return total


def isoelectric_point(groups):
    """The pH at which the average net charge is zero, for independent ionizable groups given as (pKa, charge of the
    protonated form). isoelectric_point([(2.34, 0), (9.60, 1)]) is 5.97 for glycine."""
    return _bisect(lambda pH: net_charge(pH, groups), -2.0, 16.0, tol=1e-12)


# ---------------- kinetics ----------------
def zero_order(c0, k, t):
    """Concentration after time t for a zero-order reaction: c0 - k t (never below zero)."""
    return max(0.0, c0 - k * t)


def first_order(c0, k, t):
    """Concentration after time t for a first-order reaction: c0 exp(-k t)."""
    return c0 * math.exp(-k * t)


def second_order(c0, k, t):
    """Concentration after time t for a reaction second order in one reactant: 1/c = 1/c0 + k t."""
    return 1.0 / (1.0 / c0 + k * t)


def half_life(order, k, c0=None):
    """Half-life for a reaction of order 0, 1 or 2 in one reactant: c0/(2k), ln 2/k or 1/(k c0)."""
    if order == 1:
        return math.log(2) / k
    if c0 is None:
        raise ValueError('a zero-order or second-order half-life depends on the starting concentration c0')
    if order == 0:
        return c0 / (2 * k)
    if order == 2:
        return 1.0 / (k * c0)
    raise ValueError('order is 0, 1 or 2')


def arrhenius_k(A, Ea, T):
    """Rate constant from the Arrhenius equation, with the activation energy in kJ/mol: A exp(-Ea/RT)."""
    return A * math.exp(-Ea * 1000 / (R * T))


def activation_energy(k1, T1, k2, T2):
    """Activation energy in kJ/mol from rate constants at two temperatures: R ln(k2/k1) / (1/T1 - 1/T2)."""
    return R * math.log(k2 / k1) / (1 / T1 - 1 / T2) / 1000


def eyring_k(dH, dS, T, kappa=1.0):
    """Rate constant from transition state theory, with the activation enthalpy in kJ/mol and the activation entropy
    in J/(mol K): kappa (kB T/h) exp(dS/R) exp(-dH/RT). First-order units (1/s) for a unimolecular step."""
    return kappa * (k_B * T / h) * math.exp(dS / R) * math.exp(-dH * 1000 / (R * T))


def rk4(f, y0, t0, t1, steps=1000):
    """Integrate dy/dt = f(t, y) from t0 to t1 with the classical fourth-order Runge-Kutta method.
    y0 is a number or a list of numbers and f returns the same shape. Returns a list of (t, y) with steps + 1 points.
    For A -> B -> C with k1 = 1.0 and k2 = 0.5:
        rk4(lambda t, y: [-1.0*y[0], 1.0*y[0] - 0.5*y[1], 0.5*y[1]], [1.0, 0.0, 0.0], 0.0, 10.0, 200)"""
    scalar = not isinstance(y0, (list, tuple))
    y = [float(y0)] if scalar else [float(v) for v in y0]
    g = (lambda t, v: [f(t, v[0])]) if scalar else (lambda t, v: list(f(t, v)))
    dt = (t1 - t0) / steps
    out = [(t0, y[0] if scalar else list(y))]
    t = t0
    n = len(y)
    for _ in range(steps):
        k1 = g(t, y)
        k2 = g(t + dt / 2, [y[i] + dt / 2 * k1[i] for i in range(n)])
        k3 = g(t + dt / 2, [y[i] + dt / 2 * k2[i] for i in range(n)])
        k4 = g(t + dt, [y[i] + dt * k3[i] for i in range(n)])
        y = [y[i] + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(n)]
        t += dt
        out.append((t, y[0] if scalar else list(y)))
    return out


def michaelis_menten(S, Vmax, Km):
    """Rate of an enzyme-catalyzed reaction: Vmax S / (Km + S)."""
    return Vmax * S / (Km + S)


def inhibited_rate(S, Vmax, Km, I, Ki, kind='competitive', Ki_prime=None):
    """Michaelis-Menten rate with a reversible inhibitor at concentration I.
    kind: 'competitive' (Km rises by 1 + I/Ki), 'uncompetitive' (Vmax and Km both fall by 1 + I/Ki),
    'noncompetitive' (Vmax falls by 1 + I/Ki; pure noncompetitive) or 'mixed' (Ki for the free enzyme and Ki_prime
    for the enzyme-substrate complex)."""
    a = 1 + I / Ki
    if kind == 'competitive':
        return Vmax * S / (a * Km + S)
    if kind == 'uncompetitive':
        return Vmax * S / (Km + a * S)
    if kind == 'noncompetitive':
        return Vmax * S / (a * (Km + S))
    if kind == 'mixed':
        if Ki_prime is None:
            raise ValueError('mixed inhibition needs Ki_prime, the constant for binding to the enzyme-substrate complex')
        return Vmax * S / (a * Km + (1 + I / Ki_prime) * S)
    raise ValueError("kind is 'competitive', 'uncompetitive', 'noncompetitive' or 'mixed'")


def lineweaver_burk(S, v):
    """Vmax and Km from the straight line through 1/v against 1/S (the Lineweaver-Burk plot). Returns (Vmax, Km).
    The double-reciprocal plot gives too much weight to the points at low S; mm_fit fits the curve itself."""
    fit = linear_fit([1.0 / s for s in S], [1.0 / r for r in v])
    Vmax = 1.0 / fit['intercept']
    return Vmax, fit['slope'] * Vmax


def mm_fit(S, v, iterations=60):
    """Vmax and Km by least squares on the Michaelis-Menten curve itself (Gauss-Newton steps from the
    Lineweaver-Burk estimate). Returns (Vmax, Km)."""
    try:
        Vmax, Km = lineweaver_burk(S, v)
        if not (Vmax > 0 and Km > 0):
            raise ValueError
    except (ValueError, ZeroDivisionError):
        Vmax, Km = 1.2 * max(v), sorted(S)[len(S) // 2]
    for _ in range(iterations):
        a11 = a12 = a22 = b1 = b2 = 0.0
        for s, r in zip(S, v):
            d = Km + s
            j1, j2 = s / d, -Vmax * s / (d * d)
            res = r - Vmax * s / d
            a11 += j1 * j1; a12 += j1 * j2; a22 += j2 * j2; b1 += j1 * res; b2 += j2 * res
        det = a11 * a22 - a12 * a12
        if det == 0:
            break
        dV, dK = (b1 * a22 - b2 * a12) / det, (a11 * b2 - a12 * b1) / det
        step = 1.0
        while Km + step * dK <= 0 or Vmax + step * dV <= 0:
            step /= 2
        Vmax += step * dV; Km += step * dK
        if abs(dV) < 1e-12 * abs(Vmax) and abs(dK) < 1e-12 * abs(Km):
            break
    return Vmax, Km


def hill_saturation(L, K, n=1.0):
    """Fractional saturation by the Hill equation: L^n / (K^n + L^n), where K is the ligand concentration at half
    saturation. With n = 1 this is simple binding."""
    return L ** n / (K ** n + L ** n)


def binding_fraction(L, Kd):
    """Fraction of sites occupied at free ligand concentration L for one kind of independent site: L / (Kd + L)."""
    return L / (Kd + L)


# ---------------- electrochemistry and ions ----------------
def nernst(E0, n, Q, T=298.15):
    """Cell or half-cell potential in volts away from standard conditions: E0 - (RT/nF) ln Q."""
    return E0 - R * T / (n * F) * math.log(Q)


def dG_from_E(n, E):
    """Gibbs energy change in kJ/mol from a cell potential in volts: -n F E."""
    return -n * F * E / 1000


def K_from_E0(n, E0, T=298.15):
    """Equilibrium constant from a standard cell potential in volts: exp(n F E0 / RT)."""
    return math.exp(n * F * E0 / (R * T))


def electrolysis_mass(current_A, time_s, molar_mass_g, n):
    """Mass in grams deposited or released by a current: (I t / nF) M."""
    return current_A * time_s / (n * F) * molar_mass_g


def ionic_strength(ions):
    """Ionic strength: one half of the sum of c z^2 over the ions, given as (concentration, charge) pairs.
    0.10 M Na2SO4 is ionic_strength([(0.20, 1), (0.10, -2)]), which is 0.30."""
    return 0.5 * sum(conc * z * z for conc, z in ions)


def activity_coefficient(z, I, size_nm=None, A=0.51, B=3.3):
    """Activity coefficient of an ion of charge z at ionic strength I in water at 25 degrees Celsius.
    Without a size: the Debye-Hueckel limiting law, log10(gamma) = -A z^2 sqrt(I). With the ion's effective
    diameter in nm: the extended law, -A z^2 sqrt(I) / (1 + B size sqrt(I)). A = 0.51 and B = 3.3 are the values
    analytical chemistry texts use for water at 25 degrees Celsius; the laws fail above about 0.1 M."""
    s = math.sqrt(I)
    lg = -A * z * z * s / (1 + B * size_nm * s) if size_nm is not None else -A * z * z * s
    return 10.0 ** lg


def transport_dG(c_from, c_to, z=0, potential=0.0, T=310.15):
    """Gibbs energy change in kJ/mol to move one mole of a solute from concentration c_from to c_to, for an ion of
    charge z moving through a membrane potential in volts (the potential of the side it moves to minus the side it
    leaves): RT ln(c_to/c_from) + z F potential. The default temperature is 37 degrees Celsius."""
    return (R * T * math.log(c_to / c_from) + z * F * potential) / 1000


# ---------------- quantum chemistry and spectroscopy ----------------
def photon_energy(wavelength_nm):
    """Energy in J of one photon of the given wavelength in nm: h c / lambda."""
    return h * c / (wavelength_nm * 1e-9)


def photon_kj_per_mol(wavelength_nm):
    """Energy in kJ of one mole of photons of the given wavelength in nm."""
    return photon_energy(wavelength_nm) * N_A / 1000


def wavelength_from_energy(energy_J):
    """Wavelength in nm of a photon of the given energy in J."""
    return h * c / energy_J * 1e9


def wavenumber(wavelength_nm):
    """Wavenumber in 1/cm of light of the given wavelength in nm: 1e7 / lambda."""
    return 1e7 / wavelength_nm


def wavenumber_to_kj(wavenumber_cm):
    """Energy in kJ/mol that corresponds to a wavenumber in 1/cm: 1000 1/cm is 11.96 kJ/mol."""
    return h * c * wavenumber_cm * 100 * N_A / 1000


def frequency(wavelength_nm):
    """Frequency in Hz of light of the given wavelength in nm."""
    return c / (wavelength_nm * 1e-9)


def beer_lambert(A=None, epsilon=None, b=1.0, c=None):
    """Solve the Beer-Lambert law A = epsilon b c for the one of A, epsilon and c left as None (b is the path length
    in cm, 1.0 unless given; epsilon in L/(mol cm)). beer_lambert(A=0.42, epsilon=6220) is 6.75e-5 mol/L."""
    missing = [name for name, v in (('A', A), ('epsilon', epsilon), ('c', c)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of A, epsilon and c as None')
    if A is None:
        return epsilon * b * c
    if epsilon is None:
        return A / (b * c)
    return A / (epsilon * b)


def absorbance(T):
    """Absorbance from transmittance as a fraction (0 to 1): -log10 T."""
    return -math.log10(T)


def transmittance(A):
    """Transmittance as a fraction from absorbance: 10^-A."""
    return 10.0 ** (-A)


def hydrogen_energy(n, Z=1):
    """Energy in J of level n of a one-electron atom or ion of nuclear charge Z (Bohr model and Schroedinger
    equation, nucleus of infinite mass): -Z^2 h c R / n^2. hydrogen_energy(1) is -2.18e-18 J."""
    return -Z * Z * h * c * RYDBERG / (n * n)


def rydberg_wavelength(n_low, n_high, Z=1):
    """Wavelength in nm (in vacuum) of the line between two levels of a one-electron atom: 1/lambda =
    R Z^2 (1/n_low^2 - 1/n_high^2), with the Rydberg constant for a nucleus of infinite mass.
    rydberg_wavelength(2, 3) is 656.1 nm; the measured hydrogen line is 656.3 nm because the proton's mass is finite."""
    return 1e9 / (RYDBERG * Z * Z * (1.0 / n_low ** 2 - 1.0 / n_high ** 2))


def particle_in_box(n, length_m, mass_kg=m_e):
    """Energy in J of level n of a particle in a one-dimensional box: n^2 h^2 / (8 m L^2). The default mass is the electron's."""
    return n * n * h * h / (8 * mass_kg * length_m ** 2)


def reduced_mass(m1, m2):
    """Reduced mass of two masses in the same units: m1 m2 / (m1 + m2)."""
    return m1 * m2 / (m1 + m2)


def harmonic_wavenumber(k, m1_u, m2_u):
    """Vibrational wavenumber in 1/cm of a diatomic harmonic oscillator from its force constant in N/m and the two
    atomic masses in u: (1 / 2 pi c) sqrt(k / mu)."""
    mu = reduced_mass(m1_u, m2_u) * u
    return math.sqrt(k / mu) / (2 * math.pi * c * 100)


def force_constant(wavenumber_cm, m1_u, m2_u):
    """Force constant in N/m of a diatomic harmonic oscillator from its wavenumber in 1/cm and the atomic masses in u."""
    mu = reduced_mass(m1_u, m2_u) * u
    return mu * (2 * math.pi * c * 100 * wavenumber_cm) ** 2


def rotational_constant(bond_pm, m1_u, m2_u):
    """Rotational constant B in 1/cm of a rigid diatomic rotor from its bond length in pm and the atomic masses in u:
    h / (8 pi^2 c I), with I = mu r^2."""
    I = reduced_mass(m1_u, m2_u) * u * (bond_pm * 1e-12) ** 2
    return h / (8 * math.pi ** 2 * c * 100 * I)


def boltzmann_ratio(dE_J, T, g_upper=1, g_lower=1):
    """Population of an upper level over a lower one at temperature T: (g_upper/g_lower) exp(-dE / kB T), with the
    energy gap for one particle in J."""
    return g_upper / g_lower * math.exp(-dE_J / (k_B * T))


def de_broglie(mass_kg, speed):
    """de Broglie wavelength in m of a particle of the given mass in kg and speed in m/s: h / (m v)."""
    return h / (mass_kg * speed)


def jacobi_eigen(matrix, sweeps=100):
    """Eigenvalues and eigenvectors of a real symmetric matrix (a list of rows) by Jacobi rotations.
    Returns (values, vectors) with the eigenvalues in ascending order and vectors[k] the unit eigenvector of
    values[k]. Meant for small matrices, such as Hueckel matrices."""
    n = len(matrix)
    A = [[float(matrix[i][j]) for j in range(n)] for i in range(n)]
    for i in range(n):
        for j in range(n):
            if abs(A[i][j] - A[j][i]) > 1e-9 * (1 + abs(A[i][j])):
                raise ValueError('the matrix is not symmetric')
    V = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    for _ in range(sweeps):
        off = sum(A[i][j] ** 2 for i in range(n) for j in range(i + 1, n))
        if off < 1e-22:
            break
        for p in range(n - 1):
            for q in range(p + 1, n):
                if abs(A[p][q]) < 1e-300:
                    continue
                theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
                t = math.copysign(1.0, theta) / (abs(theta) + math.sqrt(theta * theta + 1)) if theta != 0 else 1.0
                cs = 1 / math.sqrt(t * t + 1)
                sn = t * cs
                for k in range(n):
                    akp, akq = A[k][p], A[k][q]
                    A[k][p], A[k][q] = cs * akp - sn * akq, sn * akp + cs * akq
                for k in range(n):
                    apk, aqk = A[p][k], A[q][k]
                    A[p][k], A[q][k] = cs * apk - sn * aqk, sn * apk + cs * aqk
                for k in range(n):
                    vkp, vkq = V[k][p], V[k][q]
                    V[k][p], V[k][q] = cs * vkp - sn * vkq, sn * vkp + cs * vkq
    order = sorted(range(n), key=lambda i: A[i][i])
    values = [A[i][i] for i in order]
    vectors = []
    for i in order:
        vec = [V[k][i] for k in range(n)]
        big = max(vec, key=abs)
        if big < 0:
            vec = [-x for x in vec]
        vectors.append(vec)
    return values, vectors


def huckel(n_atoms, bonds, h_atoms=None, k_bonds=None):
    """Hueckel pi orbital energies of a conjugated system. `bonds` is a list of pairs of atom numbers (from 0) joined
    by a pi-conjugated bond. Returns the values x in E = alpha + x beta, from the most bonding (largest x) down;
    beta is negative, so larger x means lower energy. Butadiene: huckel(4, [(0, 1), (1, 2), (2, 3)]) gives
    1.618, 0.618, -0.618, -1.618. For a heteroatom pass h_atoms={atom: h} (its alpha is alpha + h beta) and
    k_bonds={(i, j): k} (that bond's beta is k beta), with parameters from your table."""
    H = [[0.0] * n_atoms for _ in range(n_atoms)]
    for i, j in bonds:
        if i == j or not (0 <= i < n_atoms and 0 <= j < n_atoms):
            raise ValueError('bond %r does not join two different atoms numbered 0 to %d' % ((i, j), n_atoms - 1))
        k = 1.0
        if k_bonds:
            k = k_bonds.get((i, j), k_bonds.get((j, i), 1.0))
        H[i][j] = H[j][i] = k
    for i, hv in (h_atoms or {}).items():
        H[i][i] = hv
    values, _ = jacobi_eigen(H)
    return [round(v, 10) + 0.0 for v in reversed(values)]


def huckel_pi_energy(levels, electrons):
    """Total pi energy in units of beta (the alpha part is electrons * alpha) when `electrons` fill the Hueckel levels
    from the most bonding up, two per level. Benzene: huckel_pi_energy(huckel(6, ring), 6) is 8.0, against 6.0 for
    three separate double bonds, a delocalization energy of 2 beta."""
    total, left = 0.0, electrons
    for x in levels:
        take = min(2, left)
        total += take * x
        left -= take
        if left <= 0:
            break
    if left > 0:
        raise ValueError('more electrons than the levels can hold')
    return total


def nmr_hz(ppm, spectrometer_mhz):
    """A chemical shift difference or position in Hz from its value in ppm on a spectrometer of the given frequency in MHz."""
    return ppm * spectrometer_mhz


def nmr_ppm(hz, spectrometer_mhz):
    """A frequency difference in Hz as ppm on a spectrometer of the given frequency in MHz."""
    return hz / spectrometer_mhz


def pascal_row(n):
    """Relative intensities of the n + 1 lines of a first-order multiplet from n equivalent spin-1/2 neighbors:
    pascal_row(3) is [1, 3, 3, 1]."""
    row = [1]
    for _ in range(n):
        row = [1] + [row[i] + row[i + 1] for i in range(len(row) - 1)] + [1]
    return row


_MULT = ['singlet', 'doublet', 'triplet', 'quartet', 'quintet', 'sextet', 'septet', 'octet', 'nonet']


def multiplicity(n):
    """Name of the first-order multiplet a signal shows with n equivalent spin-1/2 neighbors (the n + 1 rule):
    multiplicity(2) is 'triplet'."""
    if n < 0 or n != int(n):
        raise ValueError('the number of neighbors is a whole number, 0 or more')
    return _MULT[int(n)] if n < len(_MULT) else '%d-line multiplet' % (n + 1)


# ---------------- statistics for measurements ----------------
def mean(xs):
    """Arithmetic mean."""
    xs = list(xs)
    return sum(xs) / len(xs)


def stdev(xs):
    """Sample standard deviation (n - 1 in the denominator)."""
    xs = list(xs)
    if len(xs) < 2:
        raise ValueError('a standard deviation needs at least two values')
    m = mean(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / (len(xs) - 1))


def rsd(xs):
    """Relative standard deviation in percent: 100 s / mean."""
    return 100 * stdev(xs) / abs(mean(xs))


def pooled_stdev(groups):
    """Pooled standard deviation of several sets of replicate measurements (a list of lists)."""
    num = sum((len(g) - 1) * stdev(g) ** 2 for g in groups)
    den = sum(len(g) - 1 for g in groups)
    return math.sqrt(num / den)


def round_sig(x, figures):
    """Round to a number of significant figures: round_sig(0.012345, 3) is 0.0123."""
    if x == 0:
        return 0.0
    return round(x, figures - 1 - int(math.floor(math.log10(abs(x)))))


def _betacf(a, b, x):
    tiny = 1e-300
    qab, qap, qam = a + b, a + 1, a - 1
    cc, d = 1.0, 1 - qab * x / qap
    if abs(d) < tiny:
        d = tiny
    d = 1 / d
    hh = d
    for m in range(1, 400):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1 + aa * d
        if abs(d) < tiny:
            d = tiny
        cc = 1 + aa / cc
        if abs(cc) < tiny:
            cc = tiny
        d = 1 / d
        hh *= d * cc
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1 + aa * d
        if abs(d) < tiny:
            d = tiny
        cc = 1 + aa / cc
        if abs(cc) < tiny:
            cc = tiny
        d = 1 / d
        delta = d * cc
        hh *= delta
        if abs(delta - 1) < 3e-16:
            break
    return hh


def _betai(a, b, x):
    """Regularized incomplete beta function I_x(a, b)."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    bt = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x))
    if x < (a + 1) / (a + b + 2):
        return bt * _betacf(a, b, x) / a
    return 1 - bt * _betacf(b, a, 1 - x) / b


def _t_two_tail(t, df):
    return _betai(df / 2.0, 0.5, df / (df + t * t))


def _f_upper(Fv, d1, d2):
    return _betai(d2 / 2.0, d1 / 2.0, d2 / (d2 + d1 * Fv))


def t_critical(df, confidence=0.95):
    """Two-tailed critical value of Student's t for the given degrees of freedom and confidence level:
    t_critical(4, 0.95) is 2.776."""
    alpha_ = 1 - confidence
    if not (0 < alpha_ < 1) or df <= 0:
        raise ValueError('confidence is between 0 and 1, and the degrees of freedom are positive')
    hi = 2.0
    while _t_two_tail(hi, df) > alpha_:
        hi *= 2
    return _bisect(lambda t: _t_two_tail(t, df) - alpha_, 0.0, hi)


def f_critical(df_num, df_den, alpha=0.05, two_tailed=True):
    """Critical value of F for comparing two variances, with the larger variance in the numerator. With
    two_tailed=True (the test of whether two variances differ) the upper-tail area is alpha/2:
    f_critical(4, 4) is 9.605."""
    a = alpha / 2 if two_tailed else alpha
    hi = 2.0
    while _f_upper(hi, df_num, df_den) > a:
        hi *= 2
    return _bisect(lambda x: _f_upper(x, df_num, df_den) - a, 1e-12, hi)


def confidence_interval(xs, confidence=0.95):
    """Mean and half-width of the confidence interval for a set of replicate measurements: mean +/- t s / sqrt(n).
    Returns (mean, half_width)."""
    xs = list(xs)
    n = len(xs)
    return mean(xs), t_critical(n - 1, confidence) * stdev(xs) / math.sqrt(n)


def t_test_mean(xs, mu):
    """t statistic for comparing the mean of replicate measurements with an accepted value mu:
    |mean - mu| sqrt(n) / s. Compare it with t_critical(n - 1, confidence)."""
    xs = list(xs)
    return abs(mean(xs) - mu) * math.sqrt(len(xs)) / stdev(xs)


def t_test_two(x1, x2, pooled=True):
    """t statistic and degrees of freedom for comparing the means of two sets of measurements. pooled=True assumes
    the two standard deviations are estimates of the same value; pooled=False uses the unequal-variance form with the
    Welch-Satterthwaite degrees of freedom (not rounded). Returns (t, df)."""
    x1, x2 = list(x1), list(x2)
    n1, n2, s1, s2 = len(x1), len(x2), stdev(x1), stdev(x2)
    d = abs(mean(x1) - mean(x2))
    if pooled:
        sp = math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2))
        return d / (sp * math.sqrt(1.0 / n1 + 1.0 / n2)), n1 + n2 - 2
    v1, v2 = s1 * s1 / n1, s2 * s2 / n2
    return d / math.sqrt(v1 + v2), (v1 + v2) ** 2 / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1))


# Critical values of Dixon's Q for a single outlier (Q10), n = 3 to 10, from D. B. Rorabacher, Anal. Chem. 1991, 63,
# 139, as tabulated in D. Harvey, Analytical Chemistry 2.1, appendix 6. Columns: alpha = 0.10, 0.05, 0.04, 0.02, 0.01.
_Q_ALPHA = (0.10, 0.05, 0.04, 0.02, 0.01)
_Q_TABLE = {3: (0.941, 0.970, 0.976, 0.988, 0.994), 4: (0.765, 0.829, 0.846, 0.889, 0.926),
            5: (0.642, 0.710, 0.729, 0.780, 0.821), 6: (0.560, 0.625, 0.644, 0.698, 0.740),
            7: (0.507, 0.568, 0.586, 0.637, 0.680), 8: (0.468, 0.526, 0.543, 0.590, 0.634),
            9: (0.437, 0.493, 0.510, 0.555, 0.598), 10: (0.412, 0.466, 0.483, 0.527, 0.568)}


def q_test(xs):
    """Dixon's Q for the value farthest from its neighbor at either end of the data: gap / range.
    Returns (Q, suspect value). Compare Q with q_critical(n, confidence)."""
    s = sorted(xs)
    if len(s) < 3:
        raise ValueError('the Q test needs at least three values')
    rng = s[-1] - s[0]
    if rng == 0:
        return 0.0, s[0]
    low, high = (s[1] - s[0]) / rng, (s[-1] - s[-2]) / rng
    return (high, s[-1]) if high >= low else (low, s[0])


def q_critical(n, confidence=0.95):
    """Critical value of Dixon's Q for n = 3 to 10 values at a confidence level of 0.90, 0.95, 0.96, 0.98 or 0.99
    (Rorabacher's table). Reject the suspect value when Q is larger."""
    if n not in _Q_TABLE:
        raise ValueError('the table covers n from 3 to 10')
    a = round(1 - confidence, 4)
    for k, v in enumerate(_Q_ALPHA):
        if abs(a - v) < 1e-6:
            return _Q_TABLE[n][k]
    raise ValueError('the table covers confidence levels 0.90, 0.95, 0.96, 0.98 and 0.99')


def grubbs(xs):
    """Grubbs' G for the value farthest from the mean: |suspect - mean| / s. Returns (G, suspect value).
    Compare G with grubbs_critical(n, alpha)."""
    xs = list(xs)
    m, s = mean(xs), stdev(xs)
    suspect = max(xs, key=lambda x: abs(x - m))
    return abs(suspect - m) / s, suspect


def grubbs_critical(n, alpha=0.05, two_sided=True):
    """Critical value of Grubbs' G for a single outlier among n values, worked out from Student's t.
    With two_sided=True (the outlier may be high or low; the values in most analytical chemistry tables):
    grubbs_critical(6) is 1.887."""
    if n < 3:
        raise ValueError("Grubbs' test needs at least three values")
    a = alpha / (2 * n) if two_sided else alpha / n
    df = n - 2
    hi = 2.0
    while _t_two_tail(hi, df) / 2 > a:
        hi *= 2
    t = _bisect(lambda x: _t_two_tail(x, df) / 2 - a, 0.0, hi)
    return (n - 1) / math.sqrt(n) * math.sqrt(t * t / (n - 2 + t * t))


def linear_fit(xs, ys):
    """Least-squares straight line y = slope x + intercept through the points. Returns a dict with slope, intercept,
    r2 (coefficient of determination), s_y (standard deviation about the regression), s_slope, s_intercept, n,
    x_mean, y_mean and sxx (the sum of squared deviations of x)."""
    xs, ys = [float(v) for v in xs], [float(v) for v in ys]
    n = len(xs)
    if n != len(ys) or n < 2:
        raise ValueError('a line needs at least two points, with as many x values as y values')
    xm, ym = sum(xs) / n, sum(ys) / n
    sxx = sum((x - xm) ** 2 for x in xs)
    sxy = sum((x - xm) * (y - ym) for x, y in zip(xs, ys))
    syy = sum((y - ym) ** 2 for y in ys)
    if sxx == 0:
        raise ValueError('all the x values are the same')
    slope = sxy / sxx
    intercept = ym - slope * xm
    sse = sum((y - (slope * x + intercept)) ** 2 for x, y in zip(xs, ys))
    s_y = math.sqrt(sse / (n - 2)) if n > 2 else float('nan')
    return {'slope': slope, 'intercept': intercept, 'r2': 1 - sse / syy if syy else 1.0, 's_y': s_y,
            's_slope': s_y / math.sqrt(sxx) if n > 2 else float('nan'),
            's_intercept': s_y * math.sqrt(sum(x * x for x in xs) / (n * sxx)) if n > 2 else float('nan'),
            'n': n, 'x_mean': xm, 'y_mean': ym, 'sxx': sxx}


def calibration_unknown(fit, signals):
    """Concentration of an unknown from a calibration line and its replicate signals, with its standard deviation.
    `fit` is the dict linear_fit returns for the standards; `signals` is a number or a list of replicate signals.
    Returns (x, s_x), with s_x = (s_y / slope) sqrt(1/m + 1/n + (y_unknown - y_mean)^2 / (slope^2 sxx)), where m is
    the number of replicate signals and n the number of standards. The confidence interval is x +/- t s_x with
    n - 2 degrees of freedom."""
    sig = [float(signals)] if isinstance(signals, (int, float)) else [float(v) for v in signals]
    m = len(sig)
    y = sum(sig) / m
    b = fit['slope']
    x = (y - fit['intercept']) / b
    sx = fit['s_y'] / abs(b) * math.sqrt(1.0 / m + 1.0 / fit['n'] + (y - fit['y_mean']) ** 2 / (b * b * fit['sxx']))
    return x, sx


def detection_limit(s_blank, slope, k=3.0):
    """Detection limit as a concentration: k times the standard deviation of the blank, divided by the slope of the
    calibration line (k = 3 is the usual choice; 10 gives the limit of quantitation)."""
    return k * s_blank / abs(slope)


def propagate_sum(uncertainties):
    """Uncertainty of a sum or difference of independent quantities: the square root of the sum of the squares of
    their absolute uncertainties."""
    return math.sqrt(sum(v * v for v in uncertainties))


def propagate_product(value, relative_uncertainties):
    """Absolute uncertainty of a product or quotient of independent quantities whose result is `value`, from their
    relative uncertainties (as fractions): |value| times the square root of the sum of their squares."""
    return abs(value) * math.sqrt(sum(v * v for v in relative_uncertainties))


# ---------------- biochemistry ----------------
# The twenty standard amino acids: one-letter code -> (three-letter code, name, formula of the free amino acid).
AMINO_ACIDS = {
    'G': ('Gly', 'glycine', 'C2H5NO2'), 'A': ('Ala', 'alanine', 'C3H7NO2'), 'V': ('Val', 'valine', 'C5H11NO2'),
    'L': ('Leu', 'leucine', 'C6H13NO2'), 'I': ('Ile', 'isoleucine', 'C6H13NO2'), 'P': ('Pro', 'proline', 'C5H9NO2'),
    'F': ('Phe', 'phenylalanine', 'C9H11NO2'), 'W': ('Trp', 'tryptophan', 'C11H12N2O2'),
    'M': ('Met', 'methionine', 'C5H11NO2S'), 'S': ('Ser', 'serine', 'C3H7NO3'), 'T': ('Thr', 'threonine', 'C4H9NO3'),
    'C': ('Cys', 'cysteine', 'C3H7NO2S'), 'Y': ('Tyr', 'tyrosine', 'C9H11NO3'), 'N': ('Asn', 'asparagine', 'C4H8N2O3'),
    'Q': ('Gln', 'glutamine', 'C5H10N2O3'), 'D': ('Asp', 'aspartic acid', 'C4H7NO4'),
    'E': ('Glu', 'glutamic acid', 'C5H9NO4'), 'K': ('Lys', 'lysine', 'C6H14N2O2'),
    'R': ('Arg', 'arginine', 'C6H14N4O2'), 'H': ('His', 'histidine', 'C6H9N3O2'),
}


def peptide_formula(sequence):
    """Molecular formula of a linear peptide from its one-letter sequence, written from the amino end, with free
    amino and carboxyl ends and neutral side chains: the amino acids minus one water for each peptide bond.
    peptide_formula('GA') is 'C5H10N2O3'."""
    seq = [ch for ch in str(sequence).upper() if not ch.isspace()]
    if not seq:
        raise ValueError('the sequence is empty')
    total = {}
    for ch in seq:
        if ch not in AMINO_ACIDS:
            raise ValueError('%r is not the one-letter code of a standard amino acid' % ch)
        for s, n in parse_formula(AMINO_ACIDS[ch][2]).items():
            total[s] = total.get(s, 0) + n
    total['H'] -= 2 * (len(seq) - 1)
    total['O'] -= len(seq) - 1
    return hill(total)


def peptide_mass(sequence, monoisotopic=False):
    """Mass of a linear peptide from its one-letter sequence: the average molar mass in g/mol, or with
    monoisotopic=True the monoisotopic mass in u that a mass spectrometer measures for the neutral peptide."""
    f = peptide_formula(sequence)
    return monoisotopic_mass(f) if monoisotopic else molar_mass(f)
'''


def _install_chem():
    if 'chem' in sys.modules:
        return
    m = types.ModuleType('chem')
    m.__file__ = 'chem.py'
    exec(compile(CHEM_SRC, 'chem.py', 'exec'), m.__dict__)
    sys.modules['chem'] = m


_install_chem()
# ---------- end chem ----------


class OutputLimit(Exception):
    pass


class _AsMain:
    """While the learner's code runs, its namespace is the module __main__ (so unittest.main(), pickle and
    typing.get_type_hints find it) and sys.argv is a plain script's."""

    def __init__(self, mod):
        self.mod = mod
        self.saved = None

    def __enter__(self):
        self.saved = (sys.modules.get('__main__'), getattr(sys, 'argv', None))
        sys.modules['__main__'] = self.mod
        sys.argv = ['main.py']
        return self

    def __exit__(self, *exc):
        main, argv = self.saved
        if main is not None:
            sys.modules['__main__'] = main
        else:
            sys.modules.pop('__main__', None)
        if argv is not None:
            sys.argv = argv
        return False


class _Out:
    def __init__(self):
        self.parts = []
        self.size = 0

    def write(self, s):
        s = str(s)
        self.size += len(s)
        if self.size > OUT_LIMIT:
            raise OutputLimit('Your program printed more than %d characters, so it was stopped.' % OUT_LIMIT)
        self.parts.append(s)
        return len(s)

    def flush(self):
        pass

    def text(self):
        return ''.join(self.parts)


class _MemFile:
    """A text file kept in memory. Files opened for writing save their text when closed."""

    def __init__(self, files, name, mode, initial=''):
        self._files, self.name, self.mode = files, name, mode
        self._buf = initial
        self._pos = len(initial) if 'a' in mode else 0
        self.closed = False
        self._writable = any(c in mode for c in 'wax+')
        self._readable = 'r' in mode or '+' in mode

    def _check(self, reading):
        if self.closed:
            raise ValueError('I/O operation on closed file.')
        if reading and not self._readable:
            raise io.UnsupportedOperation('not readable')
        if not reading and not self._writable:
            raise io.UnsupportedOperation('not writable')

    def read(self, size=-1):
        self._check(True)
        end = len(self._buf) if size is None or size < 0 else min(len(self._buf), self._pos + size)
        out = self._buf[self._pos:end]
        self._pos = end
        return out

    def readline(self, size=-1):
        self._check(True)
        nl = self._buf.find('\n', self._pos)
        end = len(self._buf) if nl < 0 else nl + 1
        if size is not None and size >= 0:
            end = min(end, self._pos + size)
        out = self._buf[self._pos:end]
        self._pos = end
        return out

    def readlines(self, hint=-1):
        lines = []
        while True:
            line = self.readline()
            if not line:
                return lines
            lines.append(line)

    def __iter__(self):
        return self

    def __next__(self):
        line = self.readline()
        if not line:
            raise StopIteration
        return line

    def write(self, s):
        self._check(False)
        if not isinstance(s, str):
            raise TypeError('write() argument must be str, not %s' % type(s).__name__)
        if 'a' in self.mode:
            self._pos = len(self._buf)
        self._buf = self._buf[:self._pos] + s + self._buf[self._pos + len(s):]
        self._pos += len(s)
        return len(s)

    def writelines(self, lines):
        for line in lines:
            self.write(line)

    def seek(self, pos, whence=0):
        self._pos = max(0, pos if whence == 0 else (self._pos + pos if whence == 1 else len(self._buf) + pos))
        return self._pos

    def tell(self):
        return self._pos

    def flush(self):
        pass

    def close(self):
        if not self.closed and self._writable:
            self._files[self.name] = self._buf
        self.closed = True

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
        return False


def _make_env(files, stdin_lines, out, mark):
    """Names provided to the learner's code and to the tests."""
    feed = list(stdin_lines)

    def input(prompt=''):
        if prompt:
            sys.stdout.write(str(prompt))
        if not feed:
            raise EOFError('EOF when reading a line (this exercise gives no more input)')
        return feed.pop(0)

    def open(file, mode='r', *args, **kwargs):
        name = str(file)
        if 'b' in mode:
            raise ValueError('binary files are not available here; use text mode')
        if 'r' in mode and '+' not in mode:
            if name not in files:
                raise FileNotFoundError("[Errno 2] No such file or directory: %r" % name)
            return _MemFile(files, name, mode, files[name])
        if 'x' in mode and name in files:
            raise FileExistsError("[Errno 17] File exists: %r" % name)
        start = files.get(name, '') if ('a' in mode or 'r' in mode) else ''
        if 'w' in mode or 'x' in mode:
            files[name] = ''
        elif name not in files and 'r' in mode:
            raise FileNotFoundError("[Errno 2] No such file or directory: %r" % name)
        return _MemFile(files, name, mode, start)

    def write_file(name, text):
        files[str(name)] = str(text)

    def read_file(name):
        return files[str(name)]

    def output():
        """Text printed since the tests began, or since the last call to output()."""
        t = out.text()
        got = t[mark[0]:]
        mark[0] = len(t)
        return got

    def raises(exc_type, func, *args, **kwargs):
        """True when func(*args, **kwargs) raises exc_type (or a subclass of it)."""
        try:
            func(*args, **kwargs)
        except exc_type:
            return True
        except BaseException:
            return False
        return False

    def help(obj=None):
        if obj is None:
            print('Type help(name) to see the documentation of a function, class or module.')
            return
        name = getattr(obj, '__name__', type(obj).__name__)
        doc = getattr(obj, '__doc__', None)
        print('Help on %s:\n' % name)
        print('    ' + (doc.strip().replace('\n', '\n    ') if doc else '(no documentation)'))

    return {'input': input, 'open': open, 'help': help, 'write_file': write_file, 'read_file': read_file, 'output': output,
            'raises': raises}


def _lines(src):
    return src.split('\n')


def _clean_name(e):
    name = type(e).__name__
    msg = str(e) if not isinstance(e, type) else ''
    if name == 'JavascriptError' and ('call stack' in msg or 'too much recursion' in msg):
        return 'RecursionError', 'maximum recursion depth exceeded'
    if name == 'ModuleNotFoundError' and msg and not msg.startswith('No module'):
        msg = 'No module named %r' % msg
    return name, msg


def _is_stack_overflow(e):
    name, _ = _clean_name(e)
    return name == 'RecursionError'


def format_exc(e, sources):
    """A traceback like CPython's, showing only frames from the learner's code and the tests."""
    if isinstance(e, OutputLimit):
        return str(e) + '\n'
    if isinstance(e, SyntaxError):
        out = []
        fn = e.filename or YOUR_CODE
        if e.lineno:
            out.append('  File "%s", line %s\n' % (fn, e.lineno))
            text = e.text
            if text is None and fn in sources and 1 <= e.lineno <= len(sources[fn]):
                text = sources[fn][e.lineno - 1]
            if text:
                text = text.rstrip('\n')
                stripped = text.lstrip()
                out.append('    ' + stripped + '\n')
                if e.offset and e.offset > 0:
                    col = e.offset - 1 - (len(text) - len(stripped))
                    width = 1
                    if getattr(e, 'end_offset', None) and getattr(e, 'end_lineno', None) == e.lineno and e.end_offset > e.offset:
                        width = e.end_offset - e.offset
                    if 0 <= col <= len(stripped):
                        out.append('    ' + ' ' * col + '^' * max(1, min(width, len(stripped) - col + 1)) + '\n')
        out.append('%s: %s\n' % (type(e).__name__, e.msg))
        return ''.join(out)
    frames = []
    tb = getattr(e, '__traceback__', None)
    while tb is not None:
        co = tb.tb_frame.f_code
        if co.co_filename in sources:
            frames.append((co.co_filename, tb.tb_lineno, co.co_name))
        tb = tb.tb_next
    out = []
    if frames:
        out.append('Traceback (most recent call last):\n')
        last, count = None, 0

        def flush_repeats():
            if count > 3:
                out.append('  [Previous line repeated %d more time%s]\n' % (count - 3, '' if count - 3 == 1 else 's'))

        for f in frames:
            if f == last:
                count += 1
                if count > 3:
                    continue
            else:
                flush_repeats()
                last, count = f, 1
            fn, ln, name = f
            out.append('  File "%s", line %s, in %s\n' % (fn, ln, name))
            src = sources[fn]
            if 1 <= ln <= len(src) and src[ln - 1].strip():
                out.append('    ' + src[ln - 1].strip() + '\n')
        flush_repeats()
    name, msg = _clean_name(e)
    out.append(name + (': ' + msg if msg else '') + '\n')
    if IN_BROWSER and name == 'ModuleNotFoundError':
        out.append('(The Python on this site runs in your browser. It has most of the standard library, '
                   'but some modules, such as sqlite3, threading and third-party packages, are not available here.)\n')
    return ''.join(out)


def _norm_out(s):
    s = (s or '').replace('\r\n', '\n').replace('\r', '\n')
    return '\n'.join(line.rstrip() for line in s.split('\n')).rstrip('\n')


def _compare_stdout(got, want):
    g, w = _norm_out(got), _norm_out(want)
    if g == w:
        return True, ''
    gl, wl = g.split('\n') if g else [], w.split('\n') if w else []
    for i in range(min(len(gl), len(wl))):
        if gl[i] != wl[i]:
            return False, 'Line %d of the output should be %r, but your program printed %r.' % (i + 1, wl[i], gl[i])
    if len(gl) < len(wl):
        return False, 'Your program printed %d line%s; %d %s expected. The next expected line is %r.' % (
            len(gl), '' if len(gl) == 1 else 's', len(wl), 'was' if len(wl) == 1 else 'were', wl[len(gl)])
    return False, 'Your program printed %d line%s, but only %d %s expected. The first extra line is %r.' % (
        len(gl), '' if len(gl) == 1 else 's', len(wl), 'was' if len(wl) == 1 else 'were', gl[len(wl)])


def _short(v, n=200):
    try:
        r = repr(v)
    except Exception:
        r = '<unprintable value>'
    return r if len(r) <= n else r[:n] + '…'


def _test_chunks(tests):
    """Split the tests into top-level statements: (first_line, last_line, node or None)."""
    import ast
    tree = ast.parse(tests, TESTS)
    groups = []
    for node in tree.body:
        a, b = node.lineno, getattr(node, 'end_lineno', None) or node.lineno
        if getattr(node, 'decorator_list', None):
            a = min([a] + [d.lineno for d in node.decorator_list])
        if groups and a <= groups[-1][1]:
            groups[-1][1] = max(groups[-1][1], b)
            groups[-1][2] = None  # several statements share a line: run them together
        else:
            groups.append([a, b, node])
    return groups


def _run_chunk(text, first, ns):
    code = compile('\n' * (first - 1) + text, TESTS, 'exec')
    exec(code, ns)


def _eval_part(tests, node, ns):
    import ast
    seg = ast.get_source_segment(tests, node)
    if seg is None:
        seg = ast.unparse(node)
    _run_chunk('__t_value__ = (' + seg + '\n)', node.lineno, ns)
    return ns.pop('__t_value__')


def _assert_test(tests, src_text, node, ns, sources):
    """Run one assert statement; on failure explain it. Returns (ok, msg)."""
    import ast
    t = node.test
    msg_node = node.msg
    if isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.ops[0], (ast.Eq, ast.Is)):
        got = _eval_part(tests, t.left, ns)
        want = _eval_part(tests, t.comparators[0], ns)
        ok = (got is want) if isinstance(t.ops[0], ast.Is) else (got == want)
        if ok:
            return True, ''
        left = ast.get_source_segment(tests, t.left) or ast.unparse(t.left)
        extra = ''
        if msg_node is not None:
            extra = ' ' + str(_eval_part(tests, msg_node, ns))
        return False, '%s gave %s, but %s was expected.%s' % (left.strip(), _short(got), _short(want), extra)
    try:
        _run_chunk(src_text, node.lineno, ns)
        return True, ''
    except AssertionError as e:
        m = str(e)
        return False, (m if m else 'This test failed: ' + src_text.strip().split('\n')[0])


def run(src, stdin=None, files=None):
    """Run a whole program. Returns output and any error."""
    out = _Out()
    files = dict(files or {})
    sources = {YOUR_CODE: _lines(src)}
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(files, _lines(stdin) if stdin else [], out, [0]))
    res = {'result': 'ok', 'out': '', 'tb': '', 'restart': False}
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    try:
        sys.setrecursionlimit(RECURSION_LIMIT)
        with _AsMain(main):
            exec(compile(src, YOUR_CODE, 'exec'), ns)
    except SystemExit:
        pass
    except BaseException as e:
        res['result'] = 'error'
        res['tb'] = format_exc(e, sources)
        res['restart'] = _is_stack_overflow(e)
    finally:
        sys.stdout, sys.stderr = saved
    res['out'] = out.text()
    return res


def _extra_case(src, stdin, expect, files):
    """Run the whole program again on another input; returns (ok, msg)."""
    out = _Out()
    sources = {YOUR_CODE: _lines(src)}
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(dict(files or {}), _lines(stdin) if stdin else [], out, [0]))
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    try:
        sys.setrecursionlimit(RECURSION_LIMIT)
        with _AsMain(main):
            exec(compile(src, YOUR_CODE, 'exec'), ns)
    except SystemExit:
        pass
    except BaseException as e:
        sys.stdout, sys.stderr = saved
        return False, 'Your program raised an error on this input:\n' + format_exc(e, sources).rstrip('\n'), _is_stack_overflow(e)
    finally:
        sys.stdout, sys.stderr = saved
    ok, msg = _compare_stdout(out.text(), expect)
    return ok, msg, False


def check(src, tests='', expect=None, stdin=None, files=None, cases=None):
    """Run the learner's code, then the tests in the same namespace; then any further input/output cases."""
    out = _Out()
    files = dict(files or {})
    sources = {YOUR_CODE: _lines(src), TESTS: _lines(tests or '')}
    mark = [0]
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(files, _lines(stdin) if stdin else [], out, mark))
    res = {'result': 'pass', 'out': '', 'tb': '', 'tests': [], 'passed': 0, 'total': 0,
           'stdout_ok': None, 'stdout_msg': '', 'restart': False}
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    as_main = _AsMain(main).__enter__()
    try:
        try:
            sys.setrecursionlimit(RECURSION_LIMIT)
            exec(compile(src, YOUR_CODE, 'exec'), ns)
        except SystemExit:
            pass
        except BaseException as e:
            res['result'] = 'error'
            res['tb'] = format_exc(e, sources)
            res['restart'] = _is_stack_overflow(e)
            return res
        res['out'] = out.text()
        mark[0] = len(res['out'])
        if expect is not None:
            ok, msg = _compare_stdout(res['out'], expect)
            res['stdout_ok'], res['stdout_msg'] = ok, msg
            if not ok:
                res['result'] = 'fail'
            if cases:
                res['cases'] = [{'stdin': stdin or '', 'ok': ok, 'msg': msg}]
        if tests and tests.strip():
            import ast
            tl = _lines(tests)
            for first, last, node in _test_chunks(tests):
                text = '\n'.join(tl[first - 1:last])
                is_test = isinstance(node, ast.Assert)
                entry = {'line': first, 'src': text.strip(), 'ok': True, 'msg': ''}
                try:
                    sys.setrecursionlimit(RECURSION_LIMIT)
                    if is_test:
                        ok, msg = _assert_test(tests, text, node, ns, sources)
                        entry['ok'], entry['msg'] = ok, msg
                    else:
                        _run_chunk(text, first, ns)
                except SystemExit:
                    entry['ok'] = False
                    entry['msg'] = 'Your code called exit() while being tested.'
                except BaseException as e:
                    entry['ok'] = False
                    entry['msg'] = format_exc(e, sources).rstrip('\n')
                    if _is_stack_overflow(e):
                        res['restart'] = True
                if is_test:
                    res['total'] += 1
                    if entry['ok']:
                        res['passed'] += 1
                    res['tests'].append(entry)
                elif not entry['ok']:
                    entry['setup'] = True
                    res['tests'].append(entry)
                    res['result'] = 'error'
                    res['tb'] = entry['msg'] + '\n'
                    break
                if res['restart']:
                    break
            if res['result'] == 'pass' and res['passed'] < res['total']:
                res['result'] = 'fail'
    finally:
        as_main.__exit__()
        sys.stdout, sys.stderr = saved
    for c in (cases or [])[1:]:
        if res['restart']:
            break
        ok, msg, restart = _extra_case(src, c.get('stdin'), c.get('stdout') or '', files)
        res.setdefault('cases', []).append({'stdin': c.get('stdin') or '', 'ok': ok, 'msg': msg})
        res['restart'] = res['restart'] or restart
        if not ok:
            res['stdout_ok'] = False
            if not res['stdout_msg']:
                res['stdout_msg'] = msg
            if res['result'] == 'pass':
                res['result'] = 'fail'
    return res


def handle(request_json):
    req = json.loads(request_json)
    try:
        if req.get('mode') == 'check':
            res = check(req.get('src', ''), req.get('tests', ''), req.get('expect'), req.get('stdin'), req.get('files'), req.get('cases'))
        else:
            res = run(req.get('src', ''), req.get('stdin'), req.get('files'))
    except BaseException as e:  # a failure inside the harness itself
        res = {'result': 'error', 'out': '', 'tb': 'Internal error in the code runner: %s: %s\n' % (type(e).__name__, e), 'restart': True, 'internal': True}
    # Brython's ensure_ascii escaping breaks characters outside the BMP (emoji), so the browser keeps them as they are
    return json.dumps(res, ensure_ascii=not IN_BROWSER)


if __name__ == '__main__':
    data = sys.stdin.read()
    real = sys.stdout
    result = handle(data)
    real.write(result)
    real.flush()
