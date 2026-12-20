"""Pharmacy Learning Foundation: runs a learner's Python code and checks it against tests (with the pharmacy helper module).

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


# ---------- pharmacy: calculations, pharmacokinetics, clinical formulas, biostatistics, pharmacoeconomics (generated from src/pharmacy.py by scripts/embed_pharmacy.py; edit pharmacy.py, not this) ----------
PHARMACY_SRC = r'''"""pharmacy: pharmaceutical calculations, pharmacokinetics, clinical formulas, biostatistics, pharmacoeconomics and
pharmacy business helpers for the Pharmacy Learning Foundation, in the page.

Pure Python (only the math module), so it runs in the browser as well as on a desktop. Units: mass in mg, volume in
mL, time in hours and concentrations in mg/L (the same as mcg/mL) unless a function says otherwise; body weight in kg,
height in cm and serum creatinine in mg/dL. Conversions follow pharmaceutical calculations texts: 1 kg = 2.2 lb,
1 in = 2.54 cm, 1 teaspoon = 5 mL, 1 tablespoon = 15 mL, 1 fl oz = 29.57 mL, 1 pint = 473 mL, 1 gallon = 3785 mL,
1 lb = 454 g, 1 oz = 28.35 g and 1 grain = 64.8 mg. Protocol doses, clinical cutoffs and drug-specific constants are
never built in as facts: pass the values your reference or protocol gives. Every function has a docstring:
help(pharmacy.crcl) shows it.

    import pharmacy as rx
    print(round(rx.crcl(age=60, weight=70, scr=1.0, female=False), 1))   # 77.8 mL/min (Cockcroft-Gault)
    print(round(rx.bsa(height=170, weight=70), 2))                       # 1.82 m2 (Mosteller)
    print(rx.alligation(high=20, low=5, target=10))                      # (5, 10): 5 parts of 20%, 10 parts of 5%
    p = rx.OneCompartment(dose=500, vd=50, k=0.1)                        # an IV bolus
    print(round(p.conc(6), 2))                                           # 5.49 mg/L six hours later
"""
import math

__all__ = [
    # units
    'lb_to_kg', 'kg_to_lb', 'in_to_cm', 'cm_to_in', 'f_to_c', 'c_to_f', 'convert',
    # body size, kidney function, fluids
    'bmi', 'bsa', 'ibw', 'adjbw', 'crcl', 'egfr_ckd_epi_2021', 'maintenance_fluid',
    # doses and quantities
    'dose_by_weight', 'dose_by_bsa', 'days_supply', 'quantity_needed',
    # concentration, dilution, specific gravity, reconstitution
    'grams_from_percent', 'percent_wv', 'ratio_to_percent', 'percent_to_ratio', 'ppm_to_percent', 'percent_to_ppm',
    'mg_per_ml', 'dilute', 'alligation', 'alligation_amounts', 'specific_gravity', 'mass_from_volume', 'volume_from_mass',
    'reconstituted_concentration',
    # electrolytes and tonicity
    'meq', 'mg_from_meq', 'mmol', 'mosmol', 'e_value', 'nacl_to_add', 'isotonic_volume',
    # infusions
    'flow_rate', 'drip_rate', 'rate_for_dose', 'dose_for_rate', 'infusion_time',
    # nutrition support
    'grams_in', 'dextrose_kcal', 'protein_kcal', 'lipid_kcal', 'nitrogen', 'npc_n_ratio', 'pn_osmolarity',
    # pharmacokinetics
    'k_from_levels', 'half_life', 'k_from_half_life', 'vd_from_c0', 'clearance', 'OneCompartment', 'bolus_conc',
    'infusion_conc', 'css_infusion', 'loading_dose', 'maintenance_rate', 'maintenance_dose', 'css_avg', 'accumulation',
    'ss_bolus', 'ss_infusion', 'oral_conc', 'oral_tmax', 'oral_cmax', 'auc_trapezoid', 'auc_log_trapezoid',
    'auc_extrapolated', 'bioavailability', 'mm_css', 'mm_rate', 'mm_parameters', 'albumin_corrected',
    'levels_to_parameters', 'interval_for_targets', 'dose_for_peak', 'auc24_from_levels', 'auc24_from_dose',
    # clinical formulas
    'corrected_calcium', 'anion_gap', 'serum_osmolality', 'expected_pco2', 'free_water_deficit', 'qtc_bazett',
    'insulin_tdd', 'correction_factor', 'carb_ratio', 'mme', 'equianalgesic', 'cyp2d6_phenotype',
    # biostatistics
    'TwoByTwo', 'Diagnostic', 'nnt', 'post_test_probability', 'p_from_z', 'ci_mean', 'ci_proportion', 'chi_square_2x2',
    # pharmacoeconomics and business
    'icer', 'present_value', 'qalys', 'gross_margin', 'markup', 'inventory_turnover', 'days_of_inventory',
    'break_even_units', 'reimbursement', 'pdc', 'mpr',
    # physical pharmacy and compounding
    'fraction_ionized', 'henderson_hasselbalch', 'buffer_ratio', 'buffer_capacity', 'zero_order', 'first_order',
    't90_first_order', 't90_zero_order', 'arrhenius_k', 'q10_shelf_life', 'noyes_whitney', 'stokes_velocity',
    'hlb_blend', 'hlb_split', 'minimum_weighable_quantity', 'displacement_base', 'percent_error',
]

LN2 = math.log(2)

# ---------------- units ----------------
_MASS = {'mcg': 1e-3, 'mg': 1.0, 'g': 1e3, 'kg': 1e6, 'lb': 454e3, 'oz': 28.35e3, 'gr': 64.8}
_VOL = {'mL': 1.0, 'L': 1e3, 'tsp': 5.0, 'tbsp': 15.0, 'fl oz': 29.57, 'pt': 473.0, 'qt': 946.0, 'gal': 3785.0}
_LEN = {'cm': 1.0, 'm': 100.0, 'mm': 0.1, 'in': 2.54, 'ft': 30.48}


def lb_to_kg(lb):
    """Pounds to kilograms with the pharmacy convention 1 kg = 2.2 lb."""
    return lb / 2.2


def kg_to_lb(kg):
    """Kilograms to pounds with the pharmacy convention 1 kg = 2.2 lb."""
    return kg * 2.2


def in_to_cm(inches):
    """Inches to centimeters (1 in = 2.54 cm)."""
    return inches * 2.54


def cm_to_in(cm):
    """Centimeters to inches (1 in = 2.54 cm)."""
    return cm / 2.54


def f_to_c(f):
    """Degrees Fahrenheit to degrees Celsius."""
    return (f - 32) * 5 / 9


def c_to_f(c):
    """Degrees Celsius to degrees Fahrenheit."""
    return c * 9 / 5 + 32


def convert(value, frm, to):
    """Convert between units of one kind. Mass: mcg, mg, g, kg, lb (454 g), oz (28.35 g), gr (64.8 mg).
    Volume: mL, L, tsp (5 mL), tbsp (15 mL), 'fl oz' (29.57 mL), pt (473 mL), qt (946 mL), gal (3785 mL).
    Length: mm, cm, m, in, ft. convert(2, 'tsp', 'mL') is 10.0; convert(0.25, 'g', 'mg') is 250.0.
    (For pounds to kilograms in dosing, lb_to_kg uses 1 kg = 2.2 lb.)"""
    for table in (_MASS, _VOL, _LEN):
        if frm in table and to in table:
            return value * table[frm] / table[to]
    raise ValueError(f'cannot convert {frm!r} to {to!r}: they are not both mass, volume or length units')


# ---------------- body size, kidney function and fluids ----------------
def bmi(weight, height):
    """Body mass index in kg/m2 from weight (kg) and height (cm)."""
    return weight / (height / 100) ** 2


def bsa(height, weight, method='mosteller'):
    """Body surface area in m2 from height (cm) and weight (kg).
    method='mosteller': sqrt(height * weight / 3600); method='dubois': 0.007184 * weight**0.425 * height**0.725."""
    if method == 'mosteller':
        return math.sqrt(height * weight / 3600)
    if method == 'dubois':
        return 0.007184 * weight ** 0.425 * height ** 0.725
    raise ValueError("method must be 'mosteller' or 'dubois'")


def ibw(height, female):
    """Ideal body weight (kg) by the Devine formula from height in cm: 50 kg (male) or 45.5 kg (female) plus 2.3 kg
    for each inch over 60 inches. (For heights under 60 inches the formula is extended linearly; references differ on
    what to do there, so follow your institution's rule.)"""
    inches = height / 2.54
    return (45.5 if female else 50.0) + 2.3 * (inches - 60)


def adjbw(ibw_kg, weight, factor=0.4):
    """Adjusted body weight (kg): IBW + factor * (total body weight - IBW); the usual factor is 0.4."""
    return ibw_kg + factor * (weight - ibw_kg)


def crcl(age, weight, scr, female):
    """Creatinine clearance (mL/min) by the Cockcroft-Gault equation: (140 - age) * weight / (72 * SCr), times 0.85
    for a female patient. weight in kg (pass the weight your protocol says to use: total, ideal or adjusted); scr in
    mg/dL (pass any rounding of SCr your protocol requires)."""
    v = (140 - age) * weight / (72 * scr)
    return v * 0.85 if female else v


def egfr_ckd_epi_2021(scr, age, female):
    """Estimated GFR (mL/min/1.73 m2) by the 2021 CKD-EPI creatinine equation (without a race term):
    142 * min(SCr/kappa, 1)**alpha * max(SCr/kappa, 1)**-1.200 * 0.9938**age (* 1.012 if female), with kappa 0.7 and
    alpha -0.241 for females and kappa 0.9 and alpha -0.302 for males."""
    kappa, alpha = (0.7, -0.241) if female else (0.9, -0.302)
    r = scr / kappa
    v = 142 * min(r, 1) ** alpha * max(r, 1) ** -1.200 * 0.9938 ** age
    return v * 1.012 if female else v


def maintenance_fluid(weight, per='hour'):
    """Maintenance fluid by the Holliday-Segar method. per='hour': 4 mL/kg/h for the first 10 kg, 2 mL/kg/h for the
    next 10 kg and 1 mL/kg/h above 20 kg; per='day': 100, 50 and 20 mL/kg/day for the same bands."""
    a, b, c = (4, 2, 1) if per == 'hour' else (100, 50, 20)
    return a * min(weight, 10) + b * max(0, min(weight, 20) - 10) + c * max(0, weight - 20)


# ---------------- doses and quantities ----------------
def dose_by_weight(per_kg, weight, max_dose=None):
    """A dose from a per-kilogram dose and weight (kg), capped at max_dose if one is given."""
    d = per_kg * weight
    return min(d, max_dose) if max_dose is not None else d


def dose_by_bsa(per_m2, bsa_m2, max_dose=None):
    """A dose from a per-square-meter dose and body surface area (m2), capped at max_dose if one is given."""
    d = per_m2 * bsa_m2
    return min(d, max_dose) if max_dose is not None else d


def days_supply(quantity, per_day):
    """Days a quantity lasts at per_day units a day (a float: round down for whole days, as most payers require)."""
    return quantity / per_day


def quantity_needed(per_dose, doses_per_day, days):
    """Quantity to dispense: per_dose units, doses_per_day times a day, for a number of days."""
    return per_dose * doses_per_day * days


# ---------------- concentration, dilution, specific gravity, reconstitution ----------------
def grams_from_percent(percent, ml):
    """Grams of solute in ml of a percent weight-in-volume solution (percent w/v means grams per 100 mL)."""
    return percent * ml / 100


def percent_wv(grams, ml):
    """Percent weight-in-volume strength: grams of solute per 100 mL."""
    return grams / ml * 100


def ratio_to_percent(x):
    """A ratio strength 1:x as a percent (1:1000 is 0.1%)."""
    return 100 / x


def percent_to_ratio(p):
    """A percent as a ratio strength 1:x; returns x (0.1% is 1:1000)."""
    return 100 / p


def ppm_to_percent(ppm):
    """Parts per million to percent (10,000 ppm is 1%)."""
    return ppm / 10000


def percent_to_ppm(p):
    """Percent to parts per million (1% is 10,000 ppm)."""
    return p * 10000


def mg_per_ml(percent):
    """mg/mL in a percent w/v solution (1% w/v is 10 mg/mL)."""
    return percent * 10


def dilute(c1=None, v1=None, c2=None, v2=None):
    """Solve C1 * V1 = C2 * V2 for the one argument left out (any consistent units).
    dilute(c1=20, c2=5, v2=200) is the volume of 20% stock (50.0) that makes 200 mL of 5%."""
    vals = {'c1': c1, 'v1': v1, 'c2': c2, 'v2': v2}
    missing = [k for k, v in vals.items() if v is None]
    if len(missing) != 1:
        raise ValueError('give exactly three of c1, v1, c2, v2')
    m = missing[0]
    if m == 'c1':
        return c2 * v2 / v1
    if m == 'v1':
        return c2 * v2 / c1
    if m == 'c2':
        return c1 * v1 / v2
    return c1 * v1 / c2


def alligation(high, low, target):
    """Alligation alternate: parts of the stronger and the weaker preparation that make the target strength.
    Returns (parts_high, parts_low) = (target - low, high - target). The target must lie between low and high."""
    if not (min(high, low) < target < max(high, low)):
        raise ValueError('the target strength must lie strictly between the two strengths')
    return target - low, high - target


def alligation_amounts(high, low, target, total):
    """Amounts of the stronger and the weaker preparation that make total of the target strength: (high_amt, low_amt)."""
    a, b = alligation(high, low, target)
    return total * a / (a + b), total * b / (a + b)


def specific_gravity(mass_g, volume_ml):
    """Specific gravity: grams per mL of the substance compared with water (1 g/mL)."""
    return mass_g / volume_ml


def mass_from_volume(volume_ml, sg):
    """Grams in a volume (mL) of a liquid of specific gravity sg."""
    return volume_ml * sg


def volume_from_mass(mass_g, sg):
    """mL occupied by mass_g grams of a liquid of specific gravity sg."""
    return mass_g / sg


def reconstituted_concentration(drug_amount, diluent_ml, powder_volume_ml=0):
    """Concentration after reconstitution: drug amount / (diluent volume + powder volume)."""
    return drug_amount / (diluent_ml + powder_volume_ml)


# ---------------- electrolytes and tonicity ----------------
def meq(mg, mw, valence):
    """Milliequivalents in mg of a salt or ion of molecular weight mw (g/mol) and total valence."""
    return mg * valence / mw


def mg_from_meq(meq_amount, mw, valence):
    """Milligrams that contain a number of milliequivalents."""
    return meq_amount * mw / valence


def mmol(mg, mw):
    """Millimoles in mg of a substance of molecular weight mw (g/mol)."""
    return mg / mw


def mosmol(mg, mw, particles):
    """Ideal milliosmoles: millimoles times the number of particles each unit forms in solution (NaCl gives 2)."""
    return mg / mw * particles


def e_value(mw, i):
    """Sodium chloride equivalent (E) from molecular weight and dissociation factor i: E = 58.5 * i / (1.8 * mw)."""
    return 58.5 * i / (1.8 * mw)


def nacl_to_add(volume_ml, ingredients):
    """Grams of sodium chloride to add to make volume_ml isotonic: 0.009 * volume - sum(grams * E) over
    ingredients, a list of (grams, E). A negative result means the ingredients alone are already hypertonic."""
    return 0.009 * volume_ml - sum(g * e for g, e in ingredients)


def isotonic_volume(grams, e):
    """mL of isotonic solution that grams of a drug with sodium chloride equivalent e makes with water: grams * e / 0.009."""
    return grams * e / 0.009


# ---------------- infusions ----------------
def flow_rate(volume_ml, hours):
    """Flow rate in mL/h."""
    return volume_ml / hours


def drip_rate(volume_ml, minutes, drop_factor):
    """Drip rate in drops per minute: volume (mL) * drop factor (drops/mL) / minutes."""
    return volume_ml * drop_factor / minutes


def rate_for_dose(dose, conc, weight=None, per='min'):
    """Pump rate (mL/h) that delivers a dose from a concentration (amount per mL, in the dose's amount unit).
    With weight (kg) the dose is per kg (for example mcg/kg/min); per='min' or 'h' is the dose's time unit."""
    amount_per_h = dose * (weight if weight is not None else 1) * (60 if per == 'min' else 1)
    return amount_per_h / conc


def dose_for_rate(rate_ml_h, conc, weight=None, per='min'):
    """The dose a pump rate (mL/h) delivers from a concentration (amount per mL): the inverse of rate_for_dose."""
    amount_per_h = rate_ml_h * conc
    return amount_per_h / (weight if weight is not None else 1) / (60 if per == 'min' else 1)


def infusion_time(volume_ml, rate_ml_h):
    """Hours an infusion lasts."""
    return volume_ml / rate_ml_h


# ---------------- nutrition support ----------------
def grams_in(volume_ml, percent):
    """Grams of solute in a volume of a percent w/v solution (500 mL of 70% dextrose holds 350 g)."""
    return volume_ml * percent / 100


def dextrose_kcal(grams, kcal_per_g=3.4):
    """Kilocalories from intravenous dextrose (monohydrate): 3.4 kcal/g."""
    return grams * kcal_per_g


def protein_kcal(grams, kcal_per_g=4.0):
    """Kilocalories from protein or amino acids: 4 kcal/g."""
    return grams * kcal_per_g


def lipid_kcal(ml, kcal_per_ml):
    """Kilocalories from an intravenous lipid emulsion: pass the product's kcal/mL (labels give it: about 1.1 for a
    10% emulsion and 2 for a 20% emulsion)."""
    return ml * kcal_per_ml


def nitrogen(protein_g):
    """Grams of nitrogen in protein: protein / 6.25."""
    return protein_g / 6.25


def npc_n_ratio(nonprotein_kcal, protein_g):
    """Nonprotein kilocalories per gram of nitrogen."""
    return nonprotein_kcal / nitrogen(protein_g)


def pn_osmolarity(dextrose_g, amino_g, electrolyte_meq, volume_ml, per_g_dextrose=5, per_g_amino=10, per_meq=1):
    """A common estimate of a parenteral nutrition solution's osmolarity (mOsm/L): dextrose about 5 mOsm/g, amino
    acids about 10 mOsm/g and electrolytes about 1 mOsm/mEq by default; pass the factors your reference uses."""
    return (dextrose_g * per_g_dextrose + amino_g * per_g_amino + electrolyte_meq * per_meq) / (volume_ml / 1000)


# ---------------- pharmacokinetics (one compartment, first-order elimination unless stated) ----------------
def k_from_levels(c1, t1, c2, t2):
    """Elimination rate constant (1/h) from two concentrations on the same elimination phase: ln(c1/c2) / (t2 - t1)."""
    return math.log(c1 / c2) / (t2 - t1)


def half_life(k):
    """Half-life (h) from the elimination rate constant: ln 2 / k."""
    return LN2 / k


def k_from_half_life(t_half):
    """Elimination rate constant (1/h) from the half-life: ln 2 / t_half."""
    return LN2 / t_half


def vd_from_c0(dose, c0):
    """Volume of distribution (L) from an IV bolus dose (mg) and the back-extrapolated initial concentration (mg/L)."""
    return dose / c0


def clearance(k, vd):
    """Clearance (L/h) = k * Vd."""
    return k * vd


class OneCompartment:
    """An IV bolus in a one-compartment model: OneCompartment(dose, vd, k) with dose in mg, vd in L and k in 1/h.
    .c0, .conc(t), .auc(), .cl and .t_half."""

    def __init__(self, dose, vd, k):
        self.dose, self.vd, self.k = dose, vd, k
        self.c0 = dose / vd
        self.cl = k * vd
        self.t_half = LN2 / k

    def conc(self, t):
        """Concentration (mg/L) t hours after the dose."""
        return self.c0 * math.exp(-self.k * t)

    def auc(self):
        """Area under the curve from zero to infinity (mg*h/L): dose / CL."""
        return self.dose / self.cl

    def __repr__(self):
        return f'OneCompartment(dose={self.dose}, vd={self.vd}, k={self.k})'


def bolus_conc(dose, vd, k, t):
    """Concentration t hours after an IV bolus: dose / vd * exp(-k t)."""
    return dose / vd * math.exp(-k * t)


def infusion_conc(rate, vd, k, t):
    """Concentration t hours into a constant-rate infusion started from zero: rate / (k vd) * (1 - exp(-k t)).
    rate in mg/h."""
    return rate / (k * vd) * (1 - math.exp(-k * t))


def css_infusion(rate, cl):
    """Steady-state concentration of a constant-rate infusion: rate / CL."""
    return rate / cl


def loading_dose(target, vd, s=1.0, f=1.0):
    """Loading dose that reaches a target concentration at once: target * vd / (S * F), with S the salt factor and F
    the bioavailability."""
    return target * vd / (s * f)


def maintenance_rate(target, cl, s=1.0, f=1.0):
    """Dosing rate (amount per unit time) that keeps an average steady state at target: target * CL / (S * F)."""
    return target * cl / (s * f)


def maintenance_dose(css_average, cl, tau, s=1.0, f=1.0):
    """Dose every tau hours for an average steady-state concentration: Css,avg * CL * tau / (S * F)."""
    return css_average * cl * tau / (s * f)


def css_avg(dose, cl, tau, s=1.0, f=1.0):
    """Average steady-state concentration: S * F * dose / (CL * tau)."""
    return s * f * dose / (cl * tau)


def accumulation(k, tau):
    """Accumulation factor for repeated doses every tau hours: 1 / (1 - exp(-k tau))."""
    return 1 / (1 - math.exp(-k * tau))


def ss_bolus(dose, vd, k, tau):
    """Steady-state peak and trough for an IV bolus every tau hours: (dose/vd / (1 - exp(-k tau)), peak * exp(-k tau))."""
    cmax = dose / vd / (1 - math.exp(-k * tau))
    return cmax, cmax * math.exp(-k * tau)


def ss_infusion(dose, vd, k, tau, tinf):
    """Steady-state peak (at the end of the infusion) and trough (at the end of the interval) for an intermittent
    infusion of dose over tinf hours every tau hours:
    peak = (dose/tinf) / (k vd) * (1 - exp(-k tinf)) / (1 - exp(-k tau)); trough = peak * exp(-k (tau - tinf))."""
    cmax = (dose / tinf) / (k * vd) * (1 - math.exp(-k * tinf)) / (1 - math.exp(-k * tau))
    return cmax, cmax * math.exp(-k * (tau - tinf))


def oral_conc(dose, vd, ka, k, t, f=1.0):
    """Concentration t hours after an oral dose (one compartment, first-order absorption, the Bateman equation):
    F * dose * ka / (vd * (ka - k)) * (exp(-k t) - exp(-ka t)). ka must differ from k."""
    return f * dose * ka / (vd * (ka - k)) * (math.exp(-k * t) - math.exp(-ka * t))


def oral_tmax(ka, k):
    """Time of the peak after an oral dose: ln(ka / k) / (ka - k)."""
    return math.log(ka / k) / (ka - k)


def oral_cmax(dose, vd, ka, k, f=1.0):
    """Peak concentration after a single oral dose (the Bateman equation at tmax)."""
    return oral_conc(dose, vd, ka, k, oral_tmax(ka, k), f)


def auc_trapezoid(times, concs):
    """Area under the curve by the linear trapezoidal rule over the sampled times."""
    return sum((times[i + 1] - times[i]) * (concs[i] + concs[i + 1]) / 2 for i in range(len(times) - 1))


def auc_log_trapezoid(times, concs):
    """Area under the curve by the linear-up, log-down trapezoidal rule (logarithmic where concentrations fall)."""
    total = 0.0
    for i in range(len(times) - 1):
        dt, a, b = times[i + 1] - times[i], concs[i], concs[i + 1]
        if b < a and b > 0:
            total += dt * (a - b) / math.log(a / b)
        else:
            total += dt * (a + b) / 2
    return total


def auc_extrapolated(c_last, k):
    """Area from the last measured concentration to infinity: c_last / k."""
    return c_last / k


def bioavailability(auc_oral, dose_oral, auc_iv, dose_iv):
    """Absolute bioavailability F = (AUC_oral / dose_oral) / (AUC_iv / dose_iv)."""
    return (auc_oral / dose_oral) / (auc_iv / dose_iv)


def mm_css(rate, vmax, km):
    """Steady-state concentration with Michaelis-Menten elimination: km * rate / (vmax - rate). rate and vmax in the
    same units (for example mg/day); the result is in km's units (mg/L). No steady state exists when rate >= vmax."""
    if rate >= vmax:
        raise ValueError('no steady state: the dosing rate is at or above Vmax')
    return km * rate / (vmax - rate)


def mm_rate(css, vmax, km):
    """Dosing rate that gives a steady-state concentration with Michaelis-Menten elimination: vmax * css / (km + css)."""
    return vmax * css / (km + css)


def mm_parameters(rate1, css1, rate2, css2):
    """Vmax and Km from two steady states (rate, concentration): returns (vmax, km), from
    rate = vmax - km * rate / css written for both regimens."""
    x1, x2 = rate1 / css1, rate2 / css2
    km = (rate2 - rate1) / (x1 - x2)
    return rate1 + km * x1, km


def albumin_corrected(c_obs, albumin, factor=0.2, add=0.1):
    """A total concentration adjusted for a low albumin by the Sheiner-Tozer form c_obs / (factor * albumin + add)
    (albumin in g/dL). The classic phenytoin coefficients are factor 0.2 and add 0.1 (0.1 and 0.1 in end-stage kidney
    disease); some references use other values, so pass the ones your reference gives."""
    return c_obs / (factor * albumin + add)


def levels_to_parameters(c1, t1, c2, t2, dose, tinf, tau):
    """Sawchuk-Zaske at steady state: two levels c1 and c2 drawn t1 and t2 hours after the START of an infusion of
    dose over tinf hours every tau hours, both after the infusion ends (t1, t2 >= tinf). Returns a dict with k,
    t_half, cmax (the peak at the end of the infusion), cmin (the trough at the end of the interval), vd and cl."""
    k = math.log(c1 / c2) / (t2 - t1)
    cmax = c1 * math.exp(k * (t1 - tinf))
    cmin = cmax * math.exp(-k * (tau - tinf))
    vd = (dose / tinf) * (1 - math.exp(-k * tinf)) / (k * (cmax - cmin * math.exp(-k * tinf)))
    return {'k': k, 't_half': LN2 / k, 'cmax': cmax, 'cmin': cmin, 'vd': vd, 'cl': k * vd}


def interval_for_targets(k, cmax_target, cmin_target, tinf):
    """Dosing interval (h) that lets a peak at the end of an infusion fall to the target trough: ln(peak/trough)/k + tinf."""
    return math.log(cmax_target / cmin_target) / k + tinf


def dose_for_peak(cmax_target, k, vd, tinf, tau):
    """Dose (infused over tinf hours every tau hours) that gives a steady-state peak at the end of the infusion:
    cmax * k * vd * tinf * (1 - exp(-k tau)) / (1 - exp(-k tinf))."""
    return cmax_target * k * vd * tinf * (1 - math.exp(-k * tau)) / (1 - math.exp(-k * tinf))


def auc24_from_levels(cmax, cmin, k, tinf, tau):
    """Steady-state AUC over 24 hours from a peak at the end of an infusion and a trough at the end of the interval,
    by the trapezoidal method used clinically for vancomycin: the infusion phase by the linear trapezoid
    tinf * (cmin + cmax) / 2, the elimination phase as (cmax - cmin) / k, their sum scaled by 24 / tau.
    The infusion phase is really a curve, so this runs a few tenths of a percent below the exact daily_dose / CL
    (auc24_from_dose); both are accepted, and the difference is far smaller than the error in the levels themselves."""
    return (tinf * (cmin + cmax) / 2 + (cmax - cmin) / k) * 24 / tau


def auc24_from_dose(daily_dose, cl):
    """Steady-state AUC over 24 hours from the total daily dose (mg) and clearance (L/h): daily_dose / CL."""
    return daily_dose / cl


# ---------------- clinical formulas ----------------
def corrected_calcium(ca, albumin, normal_albumin=4.0, factor=0.8):
    """Total calcium adjusted for a low albumin (mg/dL): ca + factor * (normal_albumin - albumin)."""
    return ca + factor * (normal_albumin - albumin)


def anion_gap(na, cl, hco3, k=None):
    """Serum anion gap (mEq/L): Na - (Cl + HCO3), plus K if it is given."""
    return na + (k or 0) - (cl + hco3)


def serum_osmolality(na, glucose, bun):
    """Calculated serum osmolality (mOsm/kg): 2 * Na + glucose/18 + BUN/2.8 (glucose and BUN in mg/dL)."""
    return 2 * na + glucose / 18 + bun / 2.8


def expected_pco2(hco3):
    """Expected PaCO2 (mm Hg) in a metabolic acidosis by Winter's formula: 1.5 * HCO3 + 8 (plus or minus 2)."""
    return 1.5 * hco3 + 8


def free_water_deficit(weight, na, target=140, tbw_fraction=0.6):
    """Free water deficit (L): total body water * (Na / target - 1), total body water = tbw_fraction * weight."""
    return tbw_fraction * weight * (na / target - 1)


def qtc_bazett(qt_ms, heart_rate):
    """QT corrected for heart rate by Bazett's formula (ms): QT / sqrt(RR), with RR = 60 / heart rate in seconds."""
    return qt_ms / math.sqrt(60 / heart_rate)


def insulin_tdd(weight, units_per_kg):
    """Estimated total daily insulin dose (units) from weight (kg) and a starting rate your protocol gives."""
    return weight * units_per_kg


def correction_factor(tdd, rule=1800):
    """Insulin sensitivity (mg/dL drop per unit of rapid-acting insulin) by the rule of 1800 (or the rule you pass)."""
    return rule / tdd


def carb_ratio(tdd, rule=500):
    """Grams of carbohydrate covered by one unit of rapid-acting insulin by the rule of 500 (or the rule you pass)."""
    return rule / tdd


def mme(daily_dose_mg, factor):
    """Morphine milligram equivalents per day: daily dose times the conversion factor your reference gives."""
    return daily_dose_mg * factor


def equianalgesic(daily_dose_a, equi_a, equi_b, reduction=0.0):
    """Convert a daily opioid dose with an equianalgesic table (equi_a of drug A is as strong as equi_b of drug B),
    then reduce by a fraction for incomplete cross-tolerance (0.25 to 0.5 is common; your reference decides)."""
    return daily_dose_a / equi_a * equi_b * (1 - reduction)


def cyp2d6_phenotype(activity_score):
    """CYP2D6 phenotype from an activity score, by the CPIC thresholds: 0 poor, above 0 and below 1.25 intermediate,
    1.25 to 2.25 normal, above 2.25 ultrarapid metabolizer."""
    if activity_score <= 0:
        return 'poor metabolizer'
    if activity_score < 1.25:
        return 'intermediate metabolizer'
    if activity_score <= 2.25:
        return 'normal metabolizer'
    return 'ultrarapid metabolizer'


# ---------------- biostatistics ----------------
class TwoByTwo:
    """A two-group trial or cohort: a events and b non-events among the treated (or exposed), c events and d
    non-events among the controls. Attributes: risk_treated, risk_control, rr, arr, rrr, nnt, odds_ratio;
    methods rr_ci() and or_ci() give 95% confidence intervals (z = 1.96) on the log scale."""

    def __init__(self, a, b, c, d):
        self.a, self.b, self.c, self.d = a, b, c, d
        self.risk_treated = a / (a + b)
        self.risk_control = c / (c + d)
        self.rr = self.risk_treated / self.risk_control
        self.arr = self.risk_control - self.risk_treated
        self.rrr = self.arr / self.risk_control
        self.nnt = (1 / abs(self.arr)) if self.arr != 0 else math.inf
        self.odds_ratio = (a * d) / (b * c) if b * c else math.inf

    def rr_ci(self, z=1.96):
        """95% confidence interval for the relative risk (log method)."""
        se = math.sqrt(1 / self.a - 1 / (self.a + self.b) + 1 / self.c - 1 / (self.c + self.d))
        return self.rr * math.exp(-z * se), self.rr * math.exp(z * se)

    def or_ci(self, z=1.96):
        """95% confidence interval for the odds ratio (log method)."""
        se = math.sqrt(1 / self.a + 1 / self.b + 1 / self.c + 1 / self.d)
        return self.odds_ratio * math.exp(-z * se), self.odds_ratio * math.exp(z * se)


class Diagnostic:
    """A diagnostic test against a reference standard: tp, fp, fn, tn. Attributes: sensitivity, specificity, ppv,
    npv, lr_pos, lr_neg, accuracy, prevalence."""

    def __init__(self, tp, fp, fn, tn):
        self.tp, self.fp, self.fn, self.tn = tp, fp, fn, tn
        self.sensitivity = tp / (tp + fn)
        self.specificity = tn / (tn + fp)
        self.ppv = tp / (tp + fp)
        self.npv = tn / (tn + fn)
        self.lr_pos = self.sensitivity / (1 - self.specificity) if self.specificity < 1 else math.inf
        self.lr_neg = (1 - self.sensitivity) / self.specificity
        self.accuracy = (tp + tn) / (tp + fp + fn + tn)
        self.prevalence = (tp + fn) / (tp + fp + fn + tn)


def nnt(arr, round_up=True):
    """Number needed to treat (or harm) from an absolute risk difference given as a fraction: 1 / |arr|, rounded up
    to a whole patient unless round_up is False."""
    v = 1 / abs(arr)
    return math.ceil(v - 1e-9) if round_up else v


def post_test_probability(pre, lr):
    """Probability of disease after a test result with likelihood ratio lr, from the pre-test probability."""
    odds = pre / (1 - pre) * lr
    return odds / (1 + odds)


def p_from_z(z, two_sided=True):
    """P value of a standard normal statistic z."""
    p = math.erfc(abs(z) / math.sqrt(2))
    return p if two_sided else p / 2


def ci_mean(mean, sd, n, z=1.96):
    """Confidence interval for a mean (normal approximation): mean plus or minus z * sd / sqrt(n)."""
    h = z * sd / math.sqrt(n)
    return mean - h, mean + h


def ci_proportion(p, n, z=1.96):
    """Wald confidence interval for a proportion: p plus or minus z * sqrt(p (1 - p) / n)."""
    h = z * math.sqrt(p * (1 - p) / n)
    return p - h, p + h


def chi_square_2x2(a, b, c, d):
    """Pearson chi-square statistic (1 degree of freedom, no continuity correction) and its p value for a 2x2 table."""
    n = a + b + c + d
    chi2 = n * (a * d - b * c) ** 2 / ((a + b) * (c + d) * (a + c) * (b + d))
    return chi2, math.erfc(math.sqrt(chi2 / 2))


# ---------------- pharmacoeconomics and business ----------------
def icer(cost_new, effect_new, cost_old, effect_old):
    """Incremental cost-effectiveness ratio: (cost_new - cost_old) / (effect_new - effect_old)."""
    return (cost_new - cost_old) / (effect_new - effect_old)


def present_value(amount, rate, years):
    """Present value of an amount paid or saved years from now at a discount rate (a fraction)."""
    return amount / (1 + rate) ** years


def qalys(segments):
    """Quality-adjusted life-years from (years, utility) segments."""
    return sum(y * u for y, u in segments)


def gross_margin(revenue, cogs):
    """Gross margin as a fraction of revenue: (revenue - cost of goods sold) / revenue."""
    return (revenue - cogs) / revenue


def markup(price, cost):
    """Markup as a fraction of cost: (price - cost) / cost."""
    return (price - cost) / cost


def inventory_turnover(cogs, average_inventory):
    """Inventory turnover rate: cost of goods sold / average inventory at cost."""
    return cogs / average_inventory


def days_of_inventory(turnover, days=365):
    """Average days an item sits in inventory: days / turnover."""
    return days / turnover


def break_even_units(fixed_costs, price, variable_cost):
    """Units needed to break even: fixed costs / (price - variable cost per unit)."""
    return fixed_costs / (price - variable_cost)


def reimbursement(benchmark, discount, dispensing_fee):
    """A claim's reimbursement under a benchmark-minus-discount formula: benchmark * (1 - discount) + dispensing fee."""
    return benchmark * (1 - discount) + dispensing_fee


def pdc(fills, start, end):
    """Proportion of days covered from start to end (day numbers, inclusive). fills is a list of (fill_day,
    days_supply). Supplies that overlap are shifted forward, as the PQA method does; days after end are not counted."""
    covered = set()
    next_free = start
    for day, supply in sorted(fills):
        first = max(day, next_free)
        for t in range(first, first + supply):
            if start <= t <= end:
                covered.add(t)
        next_free = max(next_free, first + supply)
    return len(covered) / (end - start + 1)


def mpr(fills, period_days):
    """Medication possession ratio: total days' supply dispensed / days in the period (it can exceed 1)."""
    return sum(s for _, s in fills) / period_days


# ---------------- physical pharmacy and compounding ----------------
def fraction_ionized(pka, ph, acid=True):
    """Fraction ionized by the Henderson-Hasselbalch equation: for a weak acid 1 / (1 + 10**(pKa - pH)); for a weak
    base (pKa of its conjugate acid) 1 / (1 + 10**(pH - pKa))."""
    return 1 / (1 + 10 ** ((pka - ph) if acid else (ph - pka)))


def henderson_hasselbalch(pka, base, acid):
    """Buffer pH: pKa + log10(base / acid), where base is the conjugate base (or free base) and acid the weak acid
    (or the protonated base, its salt); any consistent concentration units."""
    return pka + math.log10(base / acid)


def buffer_ratio(pka, ph):
    """Ratio base / acid that gives a pH: 10**(pH - pKa)."""
    return 10 ** (ph - pka)


def buffer_capacity(total_conc, pka, ph):
    """Buffer capacity (Van Slyke): 2.303 * C * Ka * [H+] / (Ka + [H+])**2, with C the total buffer concentration (M)."""
    ka, h = 10 ** -pka, 10 ** -ph
    return 2.303 * total_conc * ka * h / (ka + h) ** 2


def zero_order(c0, k, t):
    """Amount or concentration remaining under zero-order loss: c0 - k t (never below zero)."""
    return max(0.0, c0 - k * t)


def first_order(c0, k, t):
    """Amount or concentration remaining under first-order loss: c0 * exp(-k t)."""
    return c0 * math.exp(-k * t)


def t90_first_order(k):
    """Time for 10% loss under first-order kinetics: ln(10/9) / k (about 0.105 / k)."""
    return math.log(10 / 9) / k


def t90_zero_order(c0, k):
    """Time for 10% loss under zero-order kinetics: 0.1 * c0 / k."""
    return 0.1 * c0 / k


def arrhenius_k(k1, t1_c, ea, t2_c, r=8.314):
    """Rate constant at t2 (deg C) from one at t1 (deg C) and the activation energy ea (J/mol), by the Arrhenius
    equation: k2 = k1 * exp(-ea / r * (1/T2 - 1/T1)) with absolute temperatures."""
    T1, T2 = t1_c + 273.15, t2_c + 273.15
    return k1 * math.exp(-ea / r * (1 / T2 - 1 / T1))


def q10_shelf_life(shelf_life, t1_c, t2_c, q10=2.0):
    """Shelf life estimated at a new temperature by the Q10 method: shelf_life / q10**((t2 - t1) / 10)."""
    return shelf_life / q10 ** ((t2_c - t1_c) / 10)


def noyes_whitney(d, area, cs, c, h):
    """Dissolution rate by the Noyes-Whitney equation: D * A * (Cs - C) / h (any consistent units)."""
    return d * area * (cs - c) / h


def stokes_velocity(diameter_cm, rho_particle, rho_medium, viscosity_poise, g=981.0):
    """Sedimentation velocity (cm/s) by Stokes' law: d**2 * (rho_s - rho_0) * g / (18 * viscosity), in CGS units."""
    return diameter_cm ** 2 * (rho_particle - rho_medium) * g / (18 * viscosity_poise)


def hlb_blend(pairs):
    """HLB of a surfactant blend from (hlb, fraction) pairs whose fractions sum to 1."""
    return sum(h * f for h, f in pairs)


def hlb_split(required, hlb_a, hlb_b):
    """Fraction of surfactant A in a blend of A and B that gives the required HLB: (required - hlb_b) / (hlb_a - hlb_b)."""
    return (required - hlb_b) / (hlb_a - hlb_b)


def minimum_weighable_quantity(sensitivity_mg, max_error=0.05):
    """Smallest quantity (mg) a balance can weigh within the allowed error: sensitivity requirement / max error."""
    return sensitivity_mg / max_error


def displacement_base(n, blank_weight, drug_per_unit, displacement_factor):
    """Grams of base for n suppositories by the dosage replacement method: n * (blank weight - drug per unit /
    displacement factor), where the factor is the grams of drug that displace 1 g of base."""
    return n * (blank_weight - drug_per_unit / displacement_factor)


def percent_error(measured, intended):
    """Percent error of a measurement: |measured - intended| / intended * 100."""
    return abs(measured - intended) / intended * 100
'''


def _install_pharmacy():
    if 'pharmacy' in sys.modules:
        return
    m = types.ModuleType('pharmacy')
    m.__file__ = 'pharmacy.py'
    exec(compile(PHARMACY_SRC, 'pharmacy.py', 'exec'), m.__dict__)
    sys.modules['pharmacy'] = m


_install_pharmacy()
# ---------- end pharmacy ----------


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
