"""Earth and Climate Science Learning Foundation: runs a learner's Python code and checks it against tests (with the earth helper module).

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


# ---------- earth: rocks, water, air, sea, climate, statistics and real records (generated from src/earth.py by scripts/embed_earth.py; edit earth.py, not this) ----------
EARTH_SRC = r'''"""earth: formulas and real records for the Earth and Climate Science Learning Foundation, in the page.

Pure Python (only the math and json modules), so it runs in the browser as well as on a desktop. Each function says its
units. Angles are in degrees, latitude is positive north and longitude positive east, azimuths and trends run clockwise
from north, and a strike follows the right-hand rule (the plane dips to the right of the strike direction). Constants
are named below; a problem that prints a constant means that value, so pass it when the function allows it. Measured
properties of a site, a rock or a water are never built in: pass the values your table gives.

Real records come with their sources:  earth.records()  lists them,  earth.about('co2')  describes one, and

    import earth
    year, ppm = earth.data('co2')                              # Mauna Loa, annual means
    print(year[-1], ppm[-1])                                    # 2025 427.35
    print(round(earth.trend(year, ppm)['slope'], 2))            # ppm per year over the whole record
    earth.plot(year, ppm, title='Carbon dioxide at Mauna Loa', ylabel='ppm')
    print(round(earth.geostrophic(0.002, 45), 1))               # 16.2 m/s for 2 Pa per km at 45 N
    print(earth.when(66.5))                                     # the period and epoch of an age
Every function has a docstring: help(earth.theis) shows it.
"""
import json
import math

# ---------------- constants ----------------
g = GRAVITY = 9.80665                       # m/s2, standard gravity
EARTH_RADIUS = 6371.0                       # km, mean radius
EARTH_MASS = 5.9722e24                      # kg
OMEGA = 7.2921e-5                           # rad/s, rotation of Earth relative to the stars
G_NEWTON = 6.67430e-11                      # m3/(kg s2)
SOLAR_CONSTANT = 1361.0                     # W/m2, sunlight at the mean distance of Earth
STEFAN_BOLTZMANN = 5.670374419e-8           # W/(m2 K4)
PLANCK, LIGHT_SPEED, BOLTZMANN = 6.62607015e-34, 299792458.0, 1.380649e-23
GAS_CONSTANT = 8.314462618                  # J/(mol K)
AVOGADRO = 6.02214076e23                    # 1/mol
R_DRY = 287.0                               # J/(kg K), dry air
R_VAPOR = 461.5                             # J/(kg K), water vapor
CP_AIR = 1004.0                             # J/(kg K), dry air at constant pressure
LATENT_VAPORIZATION = 2.5e6                 # J/kg at 0 deg C
LATENT_FUSION = 3.34e5                      # J/kg
EPSILON = 0.622                             # ratio of the molar masses of water and dry air
ZERO_CELSIUS = 273.15                       # K
GTC_PER_PPM = 2.124                         # billion tonnes of carbon in the air for each ppm of carbon dioxide
YEAR = 365.25 * 86400.0                     # s


def _d(x):
    return math.radians(x)


def _bisect(f, lo, hi, tol=1e-13, steps=200):
    flo, fhi = f(lo), f(hi)
    if flo == 0:
        return lo
    if fhi == 0:
        return hi
    if (flo > 0) == (fhi > 0):
        raise ValueError('no solution between %g and %g' % (lo, hi))
    for _ in range(steps):
        mid = (lo + hi) / 2
        fm = f(mid)
        if fm == 0 or abs(hi - lo) < tol * max(1.0, abs(mid)):
            return mid
        if (fm > 0) == (flo > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return (lo + hi) / 2


def solve(f, lo, hi):
    """A root of f between lo and hi, where f changes sign, by bisection: solve(lambda x: x*x - 2, 1, 2) is 1.41421..."""
    return _bisect(f, lo, hi)


def round_sig(x, figures):
    """Round to a number of significant figures: round_sig(0.012345, 3) is 0.0123."""
    if x == 0:
        return 0.0
    return round(x, figures - 1 - int(math.floor(math.log10(abs(x)))))


# ---------------- time: decay, isochrons, uranium-lead, the time scale ----------------
# Decay constants in 1/year. U, Th and K: Steiger and Jaeger (1977). Rb: Villa and others (2015). Sm: Villa and others
# (2020). Lu: Soederlund and others (2004). Re: Smoliar and others (1996).
DECAY = {'U238': 1.55125e-10, 'U235': 9.8485e-10, 'Th232': 4.9475e-11, 'K40': 5.543e-10, 'Rb87': 1.3972e-11,
         'Sm147': 6.524e-12, 'Lu176': 1.867e-11, 'Re187': 1.666e-11}
U238_U235 = 137.818                         # present ratio by atoms (Hiess and others 2012); older work used 137.88


def decay_constant(half_life):
    """ln 2 / half-life. decay_constant(5730) is 1.2097e-4 per year."""
    return math.log(2) / half_life


def half_life(decay_constant):
    """ln 2 / decay constant."""
    return math.log(2) / decay_constant


def fraction_left(time, half_life):
    """Fraction of a radioactive parent that remains after a time (same unit as the half-life)."""
    return 0.5 ** (time / half_life)


def decay_age(daughter_parent, decay_constant, branch=1.0):
    """Age from the present ratio of radiogenic daughter to parent atoms: t = ln(1 + (D/P)/branch) / lambda.
    branch is the share of decays that make this daughter (0.1048 for argon-40 from potassium-40)."""
    return math.log(1 + daughter_parent / branch) / decay_constant


def potassium_argon_age(ar40_k40):
    """Age in years from the ratio of radiogenic argon-40 to potassium-40 atoms, with the Steiger and Jaeger (1977)
    constants (total 5.543e-10 per year, of which 0.581e-10 makes argon)."""
    return math.log(1 + ar40_k40 * 5.543e-10 / 0.581e-10) / 5.543e-10


def radiocarbon_age(fraction_modern):
    """Conventional radiocarbon age in years before 1950: -8033 ln F, with the Libby mean life (Stuiver and Polach
    1977). It must still be calibrated to calendar years."""
    return -8033.0 * math.log(fraction_modern)


def isochron(parent, daughter, decay_constant):
    """Fit a straight isochron daughter = initial + slope * parent, both divided by the same stable isotope.
    Returns a dict with slope, initial, age (years), s_slope, s_initial, s_age and r2."""
    f = linear_fit(parent, daughter)
    age = math.log(1 + f['slope']) / decay_constant
    return {'slope': f['slope'], 'initial': f['intercept'], 'age': age, 's_slope': f['s_slope'],
            's_initial': f['s_intercept'], 's_age': f['s_slope'] / (1 + f['slope']) / decay_constant, 'r2': f['r2']}


def concordia(age):
    """The point (207Pb/235U, 206Pb/238U) of a closed system of this age in years."""
    return math.exp(DECAY['U235'] * age) - 1, math.exp(DECAY['U238'] * age) - 1


def age_206_238(ratio):
    """Age in years from radiogenic 206Pb/238U."""
    return math.log(1 + ratio) / DECAY['U238']


def age_207_235(ratio):
    """Age in years from radiogenic 207Pb/235U."""
    return math.log(1 + ratio) / DECAY['U235']


def age_207_206(ratio, u_ratio=U238_U235):
    """Age in years from radiogenic 207Pb/206Pb, found by bisection."""
    def r(t):
        a, b = concordia(t)
        return a / b / u_ratio
    return _bisect(lambda t: r(t) - ratio, 1e5, 4.6e9)


# Bases in millions of years: International Chronostratigraphic Chart v2026/06.
_SCALE = [
    ('Holocene', 'Quaternary', 'Cenozoic', 0.0117), ('Pleistocene', 'Quaternary', 'Cenozoic', 2.58),
    ('Pliocene', 'Neogene', 'Cenozoic', 5.333), ('Miocene', 'Neogene', 'Cenozoic', 23.04),
    ('Oligocene', 'Paleogene', 'Cenozoic', 33.9), ('Eocene', 'Paleogene', 'Cenozoic', 56.00),
    ('Paleocene', 'Paleogene', 'Cenozoic', 66.00), ('Late Cretaceous', 'Cretaceous', 'Mesozoic', 100.5),
    ('Early Cretaceous', 'Cretaceous', 'Mesozoic', 143.1), ('Late Jurassic', 'Jurassic', 'Mesozoic', 161.5),
    ('Middle Jurassic', 'Jurassic', 'Mesozoic', 174.7), ('Early Jurassic', 'Jurassic', 'Mesozoic', 201.4),
    ('Late Triassic', 'Triassic', 'Mesozoic', 237.0), ('Middle Triassic', 'Triassic', 'Mesozoic', 247.0),
    ('Early Triassic', 'Triassic', 'Mesozoic', 251.902), ('Lopingian', 'Permian', 'Paleozoic', 259.857),
    ('Guadalupian', 'Permian', 'Paleozoic', 274.4), ('Cisuralian', 'Permian', 'Paleozoic', 298.9),
    ('Pennsylvanian', 'Carboniferous', 'Paleozoic', 323.4), ('Mississippian', 'Carboniferous', 'Paleozoic', 358.86),
    ('Late Devonian', 'Devonian', 'Paleozoic', 382.31), ('Middle Devonian', 'Devonian', 'Paleozoic', 393.47),
    ('Early Devonian', 'Devonian', 'Paleozoic', 419.62), ('Pridoli', 'Silurian', 'Paleozoic', 422.7),
    ('Ludlow', 'Silurian', 'Paleozoic', 426.7), ('Wenlock', 'Silurian', 'Paleozoic', 432.9),
    ('Llandovery', 'Silurian', 'Paleozoic', 443.1), ('Late Ordovician', 'Ordovician', 'Paleozoic', 458.2),
    ('Middle Ordovician', 'Ordovician', 'Paleozoic', 471.3), ('Early Ordovician', 'Ordovician', 'Paleozoic', 486.85),
    ('Furongian', 'Cambrian', 'Paleozoic', 497.0), ('Miaolingian', 'Cambrian', 'Paleozoic', 506.5),
    ('Series 2', 'Cambrian', 'Paleozoic', 521.0), ('Terreneuvian', 'Cambrian', 'Paleozoic', 538.8),
    ('', 'Ediacaran', 'Neoproterozoic', 635.0), ('', 'Cryogenian', 'Neoproterozoic', 720.0),
    ('', 'Tonian', 'Neoproterozoic', 1000.0), ('', 'Stenian', 'Mesoproterozoic', 1200.0),
    ('', 'Ectasian', 'Mesoproterozoic', 1400.0), ('', 'Calymmian', 'Mesoproterozoic', 1600.0),
    ('', 'Statherian', 'Paleoproterozoic', 1800.0), ('', 'Orosirian', 'Paleoproterozoic', 2050.0),
    ('', 'Rhyacian', 'Paleoproterozoic', 2300.0), ('', 'Siderian', 'Paleoproterozoic', 2500.0),
    ('', '', 'Neoarchean', 2800.0), ('', '', 'Mesoarchean', 3200.0), ('', '', 'Paleoarchean', 3600.0),
    ('', '', 'Eoarchean', 4031.0), ('', '', 'Hadean', 4567.0),
]


def when(age_ma):
    """Name the time of an age in millions of years on the International Chronostratigraphic Chart, version 2026/06:
    when(66.5) is 'Late Cretaceous epoch, Mesozoic era, Phanerozoic eon'."""
    if not 0 <= age_ma <= 4567:
        raise ValueError('give an age between 0 and 4,567 million years')
    for epoch, period, era, base in _SCALE:
        if age_ma <= base:
            eon = 'Phanerozoic' if base <= 538.8 else 'Proterozoic' if base <= 2500 else 'Archean' if base <= 4031 else 'Hadean'
            if eon == 'Hadean':
                return 'Hadean eon'
            out = []
            if epoch:
                out.append(epoch + ' epoch')
            if period and period not in epoch:
                out.append(period + ' period')
            out.append(era + ' era')
            out.append(eon + ' eon')
            return ', '.join(out)


# ---------------- grains, flow and sediment ----------------
def phi(diameter_mm):
    """Grain size on the phi scale: -log2 of the diameter in millimeters. phi(0.25) is 2.0."""
    return -math.log(diameter_mm, 2)


def grain_mm(phi):
    """Diameter in millimeters from phi."""
    return 2.0 ** (-phi)


_WENTWORTH = [(256, 'boulder'), (64, 'cobble'), (4, 'pebble'), (2, 'granule'), (1, 'very coarse sand'), (0.5, 'coarse sand'),
              (0.25, 'medium sand'), (0.125, 'fine sand'), (0.0625, 'very fine sand'), (0.00390625, 'silt'), (0, 'clay')]


def wentworth(diameter_mm):
    """Wentworth size class of a grain: wentworth(0.3) is 'medium sand'."""
    if diameter_mm <= 0:
        raise ValueError('a diameter is positive')
    for lo, name in _WENTWORTH:
        if diameter_mm >= lo:
            return name


def folk_ward(p5, p16, p25, p50, p75, p84, p95):
    """Folk and Ward (1957) statistics from percentiles in phi units (coarse to fine). Returns a dict with mean,
    sorting, skewness and kurtosis."""
    return {'mean': (p16 + p50 + p84) / 3, 'sorting': (p84 - p16) / 4 + (p95 - p5) / 6.6,
            'skewness': (p16 + p84 - 2 * p50) / (2 * (p84 - p16)) + (p5 + p95 - 2 * p50) / (2 * (p95 - p5)),
            'kurtosis': (p95 - p5) / (2.44 * (p75 - p25))}


def stokes(diameter_mm, rho_s=2650.0, rho=1000.0, viscosity=1.0e-3):
    """Stokes settling velocity in m/s: (rho_s - rho) g d^2 / (18 mu). Good only for grains finer than about 0.1 mm."""
    d = diameter_mm / 1000
    return (rho_s - rho) * GRAVITY * d * d / (18 * viscosity)


def settling_velocity(diameter_mm, rho_s=2650.0, rho=1000.0, nu=1.0e-6, c1=18.0, c2=1.0):
    """Settling velocity in m/s of a natural grain of any size, Ferguson and Church (2004):
    w = R g D^2 / (C1 nu + sqrt(0.75 C2 R g D^3)), with R = (rho_s - rho)/rho."""
    d, r = diameter_mm / 1000, (rho_s - rho) / rho
    return r * GRAVITY * d * d / (c1 * nu + math.sqrt(0.75 * c2 * r * GRAVITY * d ** 3))


def bed_shear(depth, slope, rho=1000.0):
    """Mean shear stress on a wide channel bed in Pa: rho g h S (depth in m, slope as a fraction)."""
    return rho * GRAVITY * depth * slope


def shields(shear_stress, diameter_mm, rho_s=2650.0, rho=1000.0):
    """Shields number: shear stress / ((rho_s - rho) g D). Grains begin to move near 0.03 to 0.06."""
    return shear_stress / ((rho_s - rho) * GRAVITY * diameter_mm / 1000)


def manning(n, hydraulic_radius, slope, us=False):
    """Manning's mean velocity. Meters and m/s, or with us=True feet and ft/s (the factor 1.49)."""
    return (1.49 if us else 1.0) / n * hydraulic_radius ** (2.0 / 3) * math.sqrt(slope)


def froude(velocity, depth):
    """Froude number V / sqrt(g h), in SI units: above 1 the flow is supercritical."""
    return velocity / math.sqrt(GRAVITY * depth)


def stream_power(discharge, slope, rho=1000.0):
    """Stream power per meter of channel length in W/m: rho g Q S (discharge in m3/s)."""
    return rho * GRAVITY * discharge * slope


# ---------------- structure: planes, lines, stress ----------------
def _line_vec(trend, plunge):
    t, p = _d(trend), _d(plunge)
    return [math.cos(p) * math.cos(t), math.cos(p) * math.sin(t), math.sin(p)]        # north, east, down


def _vec_line(v):
    n = math.sqrt(sum(x * x for x in v))
    v = [x / n for x in v]
    if v[2] < 0 or (v[2] == 0 and v[0] < 0):
        v = [-x for x in v]
    plunge = math.degrees(math.asin(max(-1.0, min(1.0, v[2]))))
    trend = math.degrees(math.atan2(v[1], v[0])) % 360
    return (0.0 if abs(trend - 360) < 1e-9 else trend), plunge


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def apparent_dip(dip, angle_from_strike):
    """Apparent dip on a vertical section that makes this angle with the strike: tan(a) = tan(dip) sin(angle)."""
    return math.degrees(math.atan(math.tan(_d(dip)) * math.sin(_d(angle_from_strike))))


def true_dip(apparent, angle_from_strike):
    """True dip from an apparent dip measured on a section at this angle to the strike."""
    return math.degrees(math.atan(math.tan(_d(apparent)) / math.sin(_d(angle_from_strike))))


def true_thickness(outcrop_width, dip, slope=0.0, same_direction=False):
    """True thickness of a layer from the width of its outcrop measured across strike on ground that slopes at the given
    angle. On flat ground it is w sin(dip). When the ground slopes the opposite way from the dip use the default,
    w sin(dip + slope); when it slopes the same way as the dip pass same_direction=True, w sin(|dip - slope|)."""
    return outcrop_width * math.sin(_d(abs(dip - slope) if same_direction else dip + slope))


def three_point(p1, p2, p3):
    """Strike (right-hand rule) and dip of the plane through three points (east, north, elevation), all in one unit.
    three_point((0, 0, 100), (100, 0, 100), (0, 100, 0)) is (270.0, 45.0): the plane falls toward the north."""
    a = [p2[i] - p1[i] for i in range(3)]
    b = [p3[i] - p1[i] for i in range(3)]
    n = _cross(a, b)                                    # east, north, up
    if all(abs(x) < 1e-12 for x in n):
        raise ValueError('the three points lie on one line')
    if n[2] < 0:
        n = [-x for x in n]
    dip = math.degrees(math.atan2(math.hypot(n[0], n[1]), n[2]))
    if math.hypot(n[0], n[1]) < 1e-12:
        return 0.0, 0.0
    dip_direction = math.degrees(math.atan2(n[0], n[1])) % 360
    return (dip_direction - 90) % 360, dip


def pole(strike, dip):
    """Trend and plunge of the pole (normal) to a plane."""
    return (strike - 90) % 360, 90.0 - dip


def plane_of_pole(trend, plunge):
    """Strike and dip of the plane whose pole has this trend and plunge."""
    return (trend + 90) % 360, 90.0 - plunge


def intersection(strike1, dip1, strike2, dip2):
    """Trend and plunge of the line where two planes meet."""
    return _vec_line(_cross(_line_vec(*pole(strike1, dip1)), _line_vec(*pole(strike2, dip2))))


def angle_between(trend1, plunge1, trend2, plunge2):
    """Acute angle between two lines. Between two planes, use their poles."""
    a, b = _line_vec(trend1, plunge1), _line_vec(trend2, plunge2)
    return math.degrees(math.acos(min(1.0, abs(sum(x * y for x, y in zip(a, b))))))


def rotate_line(trend, plunge, axis_trend, axis_plunge, angle):
    """Turn a line about an axis by an angle, clockwise when you look along the axis in its direction of plunge."""
    v, k, t = _line_vec(trend, plunge), _line_vec(axis_trend, axis_plunge), _d(angle)
    kv, dot = _cross(k, v), sum(a * b for a, b in zip(k, v))
    return _vec_line([v[i] * math.cos(t) + kv[i] * math.sin(t) + k[i] * dot * (1 - math.cos(t)) for i in range(3)])


def fold_axis(planes):
    """Fold axis (trend, plunge) from a list of (strike, dip) readings of folded bedding: the direction least shared by
    their poles (the pole to the best great circle, a pi diagram)."""
    m = [[0.0] * 3 for _ in range(3)]
    for s, dp in planes:
        v = _line_vec(*pole(s, dp))
        for i in range(3):
            for j in range(3):
                m[i][j] += v[i] * v[j]
    _, vectors = eigen(m)
    return _vec_line(vectors[0])


def mean_line(lines):
    """Mean direction of a cluster of (trend, plunge) lines. Returns (trend, plunge, r) with r the mean resultant length."""
    s = [0.0, 0.0, 0.0]
    ref = _line_vec(*lines[0])
    for t, p in lines:
        v = _line_vec(t, p)
        if sum(a * b for a, b in zip(v, ref)) < 0:
            v = [-x for x in v]
        s = [a + b for a, b in zip(s, v)]
    r = math.sqrt(sum(x * x for x in s)) / len(lines)
    t, p = _vec_line(s)
    return t, p, r


def stereonet(trend, plunge, net='area'):
    """Position (x east, y north) of a line on a lower-hemisphere net of radius 1. net is 'area' (Schmidt) or 'angle'
    (Wulff)."""
    c = 90.0 - plunge
    r = math.sqrt(2) * math.sin(_d(c / 2)) if net == 'area' else math.tan(_d(c / 2))
    return r * math.sin(_d(trend)), r * math.cos(_d(trend))


def mohr(s1, s3, theta):
    """Normal and shear stress on a plane whose normal makes the angle theta with the direction of s1 (compression is
    positive): ((s1+s3)/2 + (s1-s3)/2 cos 2theta, (s1-s3)/2 sin 2theta)."""
    c, r = (s1 + s3) / 2.0, (s1 - s3) / 2.0
    return c + r * math.cos(2 * _d(theta)), r * math.sin(2 * _d(theta))


def principal(sx, sy, txy):
    """Principal stresses and their direction in two dimensions. Returns (s1, s3, angle from the x axis to s1)."""
    c, r = (sx + sy) / 2.0, math.hypot((sx - sy) / 2.0, txy)
    return c + r, c - r, math.degrees(0.5 * math.atan2(2 * txy, sx - sy))


def coulomb_strength(normal_stress, cohesion, friction_angle, pore_pressure=0.0):
    """Shear strength c + (sigma_n - p) tan(phi)."""
    return cohesion + (normal_stress - pore_pressure) * math.tan(_d(friction_angle))


def failure_s1(s3, cohesion, friction_angle):
    """Largest principal stress at Mohr-Coulomb failure: s3 N + 2 c sqrt(N) with N = tan^2(45 + phi/2)."""
    n = math.tan(_d(45 + friction_angle / 2.0)) ** 2
    return s3 * n + 2 * cohesion * math.sqrt(n)


def byerlee(normal_stress_mpa):
    """Byerlee's (1978) law for friction on rock surfaces, in MPa: 0.85 s below 200 MPa, 50 + 0.6 s above."""
    return 0.85 * normal_stress_mpa if normal_stress_mpa < 200 else 50 + 0.6 * normal_stress_mpa


def creep_rate(stress_mpa, A, n, Q_kj, T_kelvin):
    """Power-law creep strain rate in 1/s: A s^n exp(-Q / RT), with stress in MPa, A in MPa^-n/s and Q in kJ/mol."""
    return A * stress_mpa ** n * math.exp(-Q_kj * 1000 / (GAS_CONSTANT * T_kelvin))


def infinite_slope(cohesion_kpa, friction_angle, unit_weight, depth, slope, water_fraction=0.0, water_weight=9.81):
    """Factor of safety of a long uniform slope: [c + (gamma - m gamma_w) z cos^2(b) tan(phi)] / [gamma z sin(b) cos(b)],
    with cohesion in kPa, unit weights in kN/m3, depth in m and m the saturated fraction of the slide's thickness."""
    b = _d(slope)
    return (cohesion_kpa + (unit_weight - water_fraction * water_weight) * depth * math.cos(b) ** 2 * math.tan(_d(friction_angle))) / \
           (unit_weight * depth * math.sin(b) * math.cos(b))


# ---------------- plates and distances on a sphere ----------------
def distance(lat1, lon1, lat2, lon2):
    """Great-circle distance in km on a sphere of radius 6,371 km."""
    a = math.sin(_d(lat2 - lat1) / 2) ** 2 + math.cos(_d(lat1)) * math.cos(_d(lat2)) * math.sin(_d(lon2 - lon1) / 2) ** 2
    return 2 * EARTH_RADIUS * math.asin(min(1.0, math.sqrt(a)))


def bearing(lat1, lon1, lat2, lon2):
    """Starting azimuth of the great circle from the first point to the second."""
    dl = _d(lon2 - lon1)
    y = math.sin(dl) * math.cos(_d(lat2))
    x = math.cos(_d(lat1)) * math.sin(_d(lat2)) - math.sin(_d(lat1)) * math.cos(_d(lat2)) * math.cos(dl)
    return math.degrees(math.atan2(y, x)) % 360


def plate_velocity(lat, lon, pole_lat, pole_lon, degrees_per_myr):
    """Speed in mm/yr and azimuth of plate motion at a place, from an Euler pole and a rate (counterclockwise positive,
    seen from above the pole). Returns (speed, azimuth)."""
    w = [math.cos(_d(pole_lat)) * math.cos(_d(pole_lon)), math.cos(_d(pole_lat)) * math.sin(_d(pole_lon)), math.sin(_d(pole_lat))]
    r = [math.cos(_d(lat)) * math.cos(_d(lon)), math.cos(_d(lat)) * math.sin(_d(lon)), math.sin(_d(lat))]
    v = _cross(w, r)
    k = _d(degrees_per_myr) * EARTH_RADIUS              # km per million years = mm per year
    east = -math.sin(_d(lon)) * v[0] + math.cos(_d(lon)) * v[1]
    north = -math.sin(_d(lat)) * math.cos(_d(lon)) * v[0] - math.sin(_d(lat)) * math.sin(_d(lon)) * v[1] + math.cos(_d(lat)) * v[2]
    return abs(k) * math.hypot(east, north), math.degrees(math.atan2(k * east, k * north)) % 360


# ---------------- earthquakes and waves ----------------
def seismic_moment(area_km2, slip_m, rigidity=3.0e10):
    """Seismic moment in N m: rigidity * area * slip."""
    return rigidity * area_km2 * 1e6 * slip_m


def moment_magnitude(moment):
    """Moment magnitude from the moment in N m: (2/3)(log10 M0 - 9.1), the IASPEI standard form."""
    return 2.0 / 3 * (math.log10(moment) - 9.1)


def moment_of(magnitude):
    """Seismic moment in N m of a moment magnitude."""
    return 10 ** (1.5 * magnitude + 9.1)


def quake_energy(magnitude):
    """Energy radiated as seismic waves in J: log10 E = 1.5 M + 4.8 (Gutenberg and Richter)."""
    return 10 ** (1.5 * magnitude + 4.8)


def sp_distance(sp_seconds, vp=6.0, vs=3.5):
    """Distance in km from the time between the P and S arrivals: t vp vs / (vp - vs), for constant speeds."""
    return sp_seconds * vp * vs / (vp - vs)


def locate(stations, vp=6.0, depth=0.0):
    """Epicenter and origin time from P arrival times at stations [(x_km, y_km, time_s), ...], constant speed, by
    repeated least squares. Returns a dict with x, y, t0 and rms (s)."""
    if len(stations) < 3:
        raise ValueError('three stations or more are needed')
    x = sum(s[0] for s in stations) / len(stations) + 0.1
    y = sum(s[1] for s in stations) / len(stations) + 0.1
    t0 = min(s[2] for s in stations) - 1.0
    for _ in range(60):
        A, b = [], []
        for sx, sy, t in stations:
            r = math.sqrt((x - sx) ** 2 + (y - sy) ** 2 + depth ** 2) or 1e-9
            A.append([(x - sx) / r / vp, (y - sy) / r / vp, 1.0])
            b.append(t - t0 - r / vp)
        dx = least_squares(A, b)
        x, y, t0 = x + dx[0], y + dx[1], t0 + dx[2]
        if abs(dx[0]) + abs(dx[1]) + abs(dx[2]) < 1e-10:
            break
    res = [t - t0 - math.sqrt((x - sx) ** 2 + (y - sy) ** 2 + depth ** 2) / vp for sx, sy, t in stations]
    return {'x': x, 'y': y, 't0': t0, 'rms': math.sqrt(sum(r * r for r in res) / len(res))}


def b_value(magnitudes, completeness, bin_width=0.1):
    """Gutenberg-Richter b-value by maximum likelihood (Aki 1965, with Utsu's correction for rounded magnitudes):
    log10(e) / (mean M - (Mc - dM/2)). Returns (b, standard error, number used)."""
    m = [x for x in magnitudes if x >= completeness - 1e-9]
    if len(m) < 2:
        raise ValueError('too few events above the completeness magnitude')
    b = math.log10(math.e) / (sum(m) / len(m) - (completeness - bin_width / 2.0))
    return b, b / math.sqrt(len(m)), len(m)


def snell(angle1, v1, v2):
    """Angle of refraction from the normal: sin(a2) = sin(a1) v2 / v1. Raises an error beyond the critical angle."""
    s = math.sin(_d(angle1)) * v2 / v1
    if s > 1:
        raise ValueError('beyond the critical angle: all the energy is reflected')
    return math.degrees(math.asin(s))


def refraction_depth(v1, v2, crossover=None, intercept=None):
    """Depth of a flat refractor from the crossover distance or from the intercept time: (xc/2) sqrt((v2-v1)/(v2+v1)) or
    ti v1 v2 / (2 sqrt(v2^2 - v1^2))."""
    if crossover is not None:
        return crossover / 2.0 * math.sqrt((v2 - v1) / float(v2 + v1))
    return intercept * v1 * v2 / (2.0 * math.sqrt(v2 * v2 - v1 * v1))


def reflection_coefficient(rho1, v1, rho2, v2):
    """Reflection coefficient at normal incidence: (Z2 - Z1)/(Z2 + Z1), with Z = density times speed."""
    z1, z2 = rho1 * v1, rho2 * v2
    return (z2 - z1) / float(z2 + z1)


_PREM = [  # outer radius km; density (g/cm3), Vp, Vs (km/s) as polynomials in r/6371: Dziewonski and Anderson (1981)
    (1221.5, (13.0885, 0, -8.8381), (11.2622, 0, -6.3640), (3.6678, 0, -4.4475)),
    (3480.0, (12.5815, -1.2638, -3.6426, -5.5281), (11.0487, -4.0362, 4.8023, -13.5732), (0,)),
    (3630.0, (7.9565, -6.4761, 5.5283, -3.0807), (15.3891, -5.3181, 5.5242, -2.5514), (6.9254, 1.4672, -2.0834, 0.9783)),
    (5600.0, (7.9565, -6.4761, 5.5283, -3.0807), (24.9520, -40.4673, 51.4832, -26.6419), (11.1671, -13.7818, 17.4575, -9.2777)),
    (5701.0, (7.9565, -6.4761, 5.5283, -3.0807), (29.2766, -23.6027, 5.5242, -2.5514), (22.3459, -17.2473, -2.0834, 0.9783)),
    (5771.0, (5.3197, -1.4836), (19.0957, -9.8672), (9.9839, -4.9324)),
    (5971.0, (11.2494, -8.0298), (39.7027, -32.6166), (22.3512, -18.5856)),
    (6151.0, (7.1089, -3.8045), (20.3926, -12.2569), (8.9496, -4.4597)),
    (6346.6, (2.6910, 0.6924), (4.1875, 3.9382), (2.1519, 2.3481)),
    (6356.0, (2.900,), (6.800,), (3.900,)), (6368.0, (2.600,), (5.800,), (3.200,)), (6371.0, (1.020,), (1.450,), (0,)),
]


def prem(depth_km):
    """Density (g/cm3), P speed and S speed (km/s) at a depth in the Preliminary Reference Earth Model of Dziewonski and
    Anderson (1981), isotropic form. prem(2900) is just inside the liquid core, where the S speed is 0."""
    r = EARTH_RADIUS - depth_km
    if not 0 <= r <= EARTH_RADIUS:
        raise ValueError('give a depth between 0 and 6,371 km')
    x = r / EARTH_RADIUS
    for top, *polys in _PREM:
        if r <= top:
            return tuple(sum(c * x ** i for i, c in enumerate(p)) for p in polys)


# ---------------- gravity, isostasy, heat ----------------
def normal_gravity(lat):
    """Gravity on the WGS 84 ellipsoid in m/s2 (Somigliana's formula)."""
    s2 = math.sin(_d(lat)) ** 2
    return 9.7803253359 * (1 + 0.00193185265241 * s2) / math.sqrt(1 - 0.00669437999014 * s2)


def free_air_correction(height_m):
    """Free-air correction in mGal: 0.3086 per meter above sea level."""
    return 0.3086 * height_m


def bouguer_slab(thickness_m, density=2670.0):
    """Attraction of a wide flat slab in mGal: 2 pi G rho h, or 0.0419 per meter for each g/cm3."""
    return 2 * math.pi * G_NEWTON * density * thickness_m * 1e5


def bouguer_anomaly(observed_mgal, lat, height_m, density=2670.0):
    """Simple Bouguer anomaly in mGal: observed - normal + free air - slab, with observed gravity in mGal."""
    return observed_mgal - normal_gravity(lat) * 1e5 + free_air_correction(height_m) - bouguer_slab(height_m, density)


def gravity_sphere(x_m, depth_m, radius_m, density_contrast):
    """Vertical attraction in mGal at a distance x from the point above the center of a buried sphere."""
    m = 4.0 / 3 * math.pi * radius_m ** 3 * density_contrast
    return G_NEWTON * m * depth_m / (x_m ** 2 + depth_m ** 2) ** 1.5 * 1e5


def isostatic_root(height, rho_crust=2800.0, rho_mantle=3300.0):
    """Thickness of the root below a mountain of this height, by Airy isostasy: h rho_c / (rho_m - rho_c)."""
    return height * rho_crust / float(rho_mantle - rho_crust)


def flexural_rigidity(elastic_thickness_km, young=7.0e10, poisson=0.25):
    """Flexural rigidity in N m: E Te^3 / (12 (1 - nu^2))."""
    return young * (elastic_thickness_km * 1000.0) ** 3 / (12 * (1 - poisson ** 2))


def flexural_parameter(rigidity, density_contrast=2300.0):
    """Flexural parameter alpha in km: (4 D / (drho g))^(1/4)."""
    return (4 * rigidity / (density_contrast * GRAVITY)) ** 0.25 / 1000


def geotherm(depth_km, surface_heat_flow, conductivity=2.5, heat_production=0.0, surface_temperature=0.0):
    """Steady temperature in deg C at a depth: T0 + q0 z / k - A z^2 / (2k), with heat flow in mW/m2, conductivity in
    W/(m K) and heat production in microwatts per cubic meter."""
    z = depth_km * 1000.0
    return surface_temperature + surface_heat_flow * 1e-3 * z / conductivity - heat_production * 1e-6 * z * z / (2 * conductivity)


def cooling_plate(depth_km, age_myr, mantle_temperature=1300.0, surface_temperature=0.0, diffusivity=1.0e-6):
    """Temperature of a cooling half-space of seafloor: Ts + (Tm - Ts) erf(z / (2 sqrt(kappa t)))."""
    t = age_myr * 1e6 * YEAR
    return surface_temperature + (mantle_temperature - surface_temperature) * math.erf(depth_km * 1000 / (2 * math.sqrt(diffusivity * t)))


def seafloor_depth(age_myr, ridge_depth=2500.0):
    """Depth of the seafloor in m from its age: ridge depth + 350 sqrt(age), good to about 70 million years (Parsons and
    Sclater 1977)."""
    return ridge_depth + 350.0 * math.sqrt(age_myr)


# ---------------- water on the land and under it ----------------
def darcy(conductivity, gradient, area=1.0):
    """Discharge K i A (any consistent units)."""
    return conductivity * gradient * area


def seepage_velocity(conductivity, gradient, porosity):
    """Average speed of the water itself: K i / n."""
    return conductivity * gradient / porosity


def effective_conductivity(conductivities, thicknesses, direction='parallel'):
    """Equivalent conductivity of layers: 'parallel' to them (thickness-weighted mean) or 'across' them (harmonic)."""
    b = float(sum(thicknesses))
    if direction == 'parallel':
        return sum(k * t for k, t in zip(conductivities, thicknesses)) / b
    return b / sum(t / k for k, t in zip(conductivities, thicknesses))


def well_function(u):
    """Theis well function W(u), the exponential integral E1(u)."""
    if u <= 0:
        raise ValueError('u must be positive')
    if u < 1:
        s, term = -0.5772156649015329 - math.log(u), 1.0
        for k in range(1, 60):
            term *= -u / k
            s -= term / k
        return s
    f = 0.0                                             # continued fraction
    for k in range(60, 0, -1):
        f = k / (1 + k / (u + f))
    return math.exp(-u) / (u + f)


def theis(Q, T, S, r, t):
    """Drawdown around a pumped well in a confined aquifer: Q W(u) / (4 pi T), u = r^2 S / (4 T t). Use one set of units,
    such as m3/day, m2/day, m and days."""
    return Q * well_function(r * r * S / (4.0 * T * t)) / (4 * math.pi * T)


def cooper_jacob_T(Q, drawdown_per_cycle):
    """Transmissivity from the drawdown per log cycle of time: 2.303 Q / (4 pi ds)."""
    return 2.302585093 * Q / (4 * math.pi * drawdown_per_cycle)


def thiem_T(Q, r1, h1, r2, h2):
    """Transmissivity from the steady heads in two observation wells: Q ln(r2/r1) / (2 pi (h2 - h1))."""
    return Q * math.log(r2 / float(r1)) / (2 * math.pi * (h2 - h1))


def hvorslev(casing_radius, screen_length, screen_radius, T0):
    """Hydraulic conductivity from a slug test when the screen is more than eight times longer than its radius:
    r^2 ln(L/R) / (2 L T0), with T0 the time for the head to fall to 37% of its first change."""
    return casing_radius ** 2 * math.log(screen_length / float(screen_radius)) / (2 * screen_length * T0)


def retardation(Kd, bulk_density, porosity):
    """Retardation factor 1 + rho_b Kd / n (Kd in mL/g with density in g/cm3)."""
    return 1 + bulk_density * Kd / float(porosity)


def ogata_banks(x, t, velocity, dispersion, c0=1.0):
    """Concentration at a distance x and time t downstream of a constant source in one-dimensional flow:
    (c0/2)[erfc((x - vt)/(2 sqrt(Dt))) + exp(vx/D) erfc((x + vt)/(2 sqrt(Dt)))]."""
    q = 2 * math.sqrt(dispersion * t)
    a, b, e = (x - velocity * t) / q, (x + velocity * t) / q, velocity * x / dispersion
    second = 0.0
    if e < 700:
        second = math.exp(e) * math.erfc(b)
    else:                                               # large b: exp(e) erfc(b) ~ exp(e - b^2) / (b sqrt(pi))
        second = math.exp(e - b * b) / (b * math.sqrt(math.pi))
    return c0 / 2.0 * (math.erfc(a) + second)


def curve_number_runoff(rain, CN, us=False, initial=0.2):
    """Storm runoff by the curve number method of the Natural Resources Conservation Service: (P - Ia)^2 / (P - Ia + S),
    S = 25400/CN - 254 mm, or with us=True 1000/CN - 10 inches, and Ia = 0.2 S."""
    s = 1000.0 / CN - 10 if us else 25400.0 / CN - 254
    ia = initial * s
    return 0.0 if rain <= ia else (rain - ia) ** 2 / (rain - ia + s)


def reference_evapotranspiration(T_max, T_min, net_radiation, wind, vapor_pressure, elevation=0.0, ground_heat=0.0):
    """Daily reference evapotranspiration in mm by the FAO-56 Penman-Monteith equation: highest and lowest temperature in
    deg C, net radiation and ground heat in MJ/(m2 day), wind at 2 m in m/s, actual vapor pressure in kPa, elevation in m."""
    def e(T):
        return 0.6108 * math.exp(17.27 * T / (T + 237.3))
    T = (T_max + T_min) / 2.0
    es = (e(T_max) + e(T_min)) / 2
    slope = 4098 * e(T) / (T + 237.3) ** 2
    p = 101.3 * ((293 - 0.0065 * elevation) / 293) ** 5.26
    gamma = 0.665e-3 * p
    return (0.408 * slope * (net_radiation - ground_heat) + gamma * 900 / (T + 273) * wind * (es - vapor_pressure)) / \
           (slope + gamma * (1 + 0.34 * wind))


def return_period(values):
    """Weibull return periods of annual maxima. Returns [(value, rank, return period in years), ...], largest first:
    T = (n + 1) / rank."""
    v = sorted(values, reverse=True)
    return [(x, i + 1, (len(v) + 1.0) / (i + 1)) for i, x in enumerate(v)]


def risk(return_period, years):
    """Chance of at least one event of this return period in a number of years: 1 - (1 - 1/T)^n."""
    return 1 - (1 - 1.0 / return_period) ** years


def normal_quantile(p):
    """The value below which a fraction p of a standard normal distribution lies: normal_quantile(0.975) is 1.95996."""
    if not 0 < p < 1:
        raise ValueError('p is between 0 and 1')
    return _bisect(lambda z: 0.5 * math.erfc(-z / math.sqrt(2)) - p, -9.0, 9.0)


def log_pearson(peaks, T, skew=None):
    """Flood of return period T from annual peaks by the log-Pearson type III distribution, moments of the base-10
    logarithms, with the station skew unless you pass one. Frequency factor by the Wilson-Hilferty approximation.
    Returns a dict with q, mean, sd, skew and K. (Bulletin 17C, the U.S. guideline, adds regional skew, low-outlier and
    confidence procedures that this does not.)"""
    x = [math.log10(p) for p in peaks]
    n = len(x)
    m = sum(x) / n
    s = math.sqrt(sum((v - m) ** 2 for v in x) / (n - 1))
    if skew is None:
        skew = n * sum((v - m) ** 3 for v in x) / ((n - 1) * (n - 2) * s ** 3)
    z = normal_quantile(1 - 1.0 / T)
    if abs(skew) < 1e-6:
        K = z
    else:
        k = skew / 6.0
        K = 2 / skew * ((1 + k * z - k * k) ** 3 - 1)
    return {'q': 10 ** (m + K * s), 'mean': m, 'sd': s, 'skew': skew, 'K': K}


def gumbel(values, T):
    """Level of return period T from annual maxima by the Gumbel distribution fitted with moments."""
    n = len(values)
    m = sum(values) / float(n)
    s = math.sqrt(sum((v - m) ** 2 for v in values) / (n - 1))
    beta = s * math.sqrt(6) / math.pi
    return m - 0.5772156649 * beta - beta * math.log(-math.log(1 - 1.0 / T))


# ---------------- resources ----------------
def npv(rate, cash_flows):
    """Net present value of cash flows at years 0, 1, 2, ...: npv(0.08, [-100, 60, 60]) is 7.0."""
    return sum(c / (1 + rate) ** i for i, c in enumerate(cash_flows))


def oil_in_place(area_acres, thickness_ft, porosity, water_saturation, volume_factor):
    """Oil originally in place in stock-tank barrels: 7758 A h phi (1 - Sw) / Bo."""
    return 7758.0 * area_acres * thickness_ft * porosity * (1 - water_saturation) / volume_factor


def archie(Rw, Rt, porosity, a=1.0, m=2.0, n=2.0):
    """Water saturation from Archie's equation: (a Rw / (phi^m Rt))^(1/n)."""
    return (a * Rw / (porosity ** m * Rt)) ** (1.0 / n)


# ---------------- air: heat, moisture and stability ----------------
KAPPA = R_DRY / CP_AIR                      # 0.2859


def saturation_vapor_pressure(T):
    """Saturation vapor pressure over liquid water in hPa at T in deg C: 6.112 exp(17.67 T / (T + 243.5)) (Bolton 1980).
    saturation_vapor_pressure(20) is 23.37."""
    return 6.112 * math.exp(17.67 * T / (T + 243.5))


def saturation_vapor_pressure_ice(T):
    """Saturation vapor pressure over ice in hPa at T in deg C: 6.112 exp(22.46 T / (T + 272.62)) (World Meteorological
    Organization form)."""
    return 6.112 * math.exp(22.46 * T / (T + 272.62))


def dew_point(vapor_pressure):
    """Dew point in deg C from the vapor pressure in hPa (Bolton's formula turned round)."""
    x = math.log(vapor_pressure / 6.112)
    return 243.5 * x / (17.67 - x)


def relative_humidity(T, Td):
    """Relative humidity in percent from temperature and dew point in deg C."""
    return 100 * saturation_vapor_pressure(Td) / saturation_vapor_pressure(T)


def mixing_ratio(vapor_pressure, pressure):
    """Mixing ratio in g/kg from vapor pressure and pressure in hPa: 622 e / (p - e)."""
    return 1000 * EPSILON * vapor_pressure / (pressure - vapor_pressure)


def virtual_temperature(T, mixing_ratio):
    """Virtual temperature in deg C from T in deg C and the mixing ratio in g/kg: T (1 + r/0.622)/(1 + r)."""
    r = mixing_ratio / 1000.0
    return (T + ZERO_CELSIUS) * (1 + r / EPSILON) / (1 + r) - ZERO_CELSIUS


def air_density(pressure, T, mixing_ratio=0.0):
    """Density of air in kg/m3 from pressure in hPa and temperature in deg C."""
    return pressure * 100 / (R_DRY * (virtual_temperature(T, mixing_ratio) + ZERO_CELSIUS))


def potential_temperature(T, pressure):
    """Potential temperature in K of air at T (deg C) and pressure (hPa): T (1000/p)^0.2859."""
    return (T + ZERO_CELSIUS) * (1000.0 / pressure) ** KAPPA


def lcl(T, Td, pressure):
    """Lifted condensation level of air at T and Td (deg C) and pressure (hPa). Returns (pressure hPa, temperature deg C),
    with Bolton's (1980) temperature formula."""
    tk, dk = T + ZERO_CELSIUS, Td + ZERO_CELSIUS
    tl = 1 / (1 / (dk - 56) + math.log(tk / dk) / 800) + 56
    return pressure * (tl / tk) ** (1 / KAPPA), tl - ZERO_CELSIUS


def cloud_base(T, Td):
    """Height in m of the cloud base above the ground by the 125-meter rule: 125 (T - Td)."""
    return 125.0 * (T - Td)


def equivalent_potential_temperature(T, Td, pressure):
    """Equivalent potential temperature in K (Bolton 1980, his equation 43)."""
    r = mixing_ratio(saturation_vapor_pressure(Td), pressure)
    tl = lcl(T, Td, pressure)[1] + ZERO_CELSIUS
    th = (T + ZERO_CELSIUS) * (1000.0 / pressure) ** (0.2854 * (1 - 0.28e-3 * r))
    return th * math.exp((3.376 / tl - 0.00254) * r * (1 + 0.81e-3 * r))


def moist_lapse_rate(T, pressure):
    """Saturated adiabatic lapse rate in deg C per km at T (deg C) and pressure (hPa)."""
    tk = T + ZERO_CELSIUS
    rs = mixing_ratio(saturation_vapor_pressure(T), pressure) / 1000
    return 1000 * GRAVITY * (1 + LATENT_VAPORIZATION * rs / (R_DRY * tk)) / \
        (CP_AIR + LATENT_VAPORIZATION ** 2 * rs * EPSILON / (R_DRY * tk * tk))


def _moist_step(tk, p):
    """dT/dp (K per hPa) along a saturated adiabat."""
    rs = mixing_ratio(saturation_vapor_pressure(tk - ZERO_CELSIUS), p) / 1000
    return (R_DRY * tk + LATENT_VAPORIZATION * rs) / (CP_AIR + LATENT_VAPORIZATION ** 2 * rs * EPSILON / (R_DRY * tk * tk)) / p


def moist_adiabat(T, p0, p1, step=2.0):
    """Temperature in deg C of saturated air carried from pressure p0 to p1 (hPa) along a pseudoadiabat."""
    n = max(1, int(math.ceil(abs(p1 - p0) / step)))
    dp, tk, p = (p1 - p0) / float(n), T + ZERO_CELSIUS, float(p0)
    for _ in range(n):
        k1 = _moist_step(tk, p)
        k2 = _moist_step(tk + dp / 2 * k1, p + dp / 2)
        k3 = _moist_step(tk + dp / 2 * k2, p + dp / 2)
        k4 = _moist_step(tk + dp * k3, p + dp)
        tk += dp / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        p += dp
    return tk - ZERO_CELSIUS


def parcel(T, Td, p0, p):
    """Temperature in deg C at pressure p of a parcel lifted from p0 (hPa): dry to its condensation level, saturated above."""
    pl, tl = lcl(T, Td, p0)
    if p >= pl:
        return (T + ZERO_CELSIUS) * (p / float(p0)) ** KAPPA - ZERO_CELSIUS
    return moist_adiabat(tl, pl, p)


def wet_bulb(T, Td, pressure):
    """Wet-bulb temperature in deg C by Normand's rule: up the dry adiabat to the condensation level, back down the
    saturated one."""
    pl, tl = lcl(T, Td, pressure)
    return moist_adiabat(tl, pl, pressure)


def cape(pressures, temperatures, dew_points, virtual=True, step=5.0):
    """Convective available potential energy and inhibition of the lowest parcel of a sounding (pressures in hPa from the
    ground up, temperatures and dew points in deg C). Returns a dict: cape and cin in J/kg, and the pressures lcl, lfc and
    el in hPa (None when there is no such level). With no lfc the parcel never rises by itself: cape and cin are both 0.
    When the parcel is still lighter than the air at the top of the sounding, el is None and cape counts only what the
    sounding covers. virtual=True counts the lightness of water vapor."""
    lp = [math.log(p) for p in pressures]

    def env(p, col):
        x = math.log(p)
        for i in range(len(lp) - 1):
            if lp[i] >= x >= lp[i + 1]:
                f = (lp[i] - x) / (lp[i] - lp[i + 1])
                return col[i] + f * (col[i + 1] - col[i])
        return col[-1]

    p0, t0, d0 = pressures[0], temperatures[0], dew_points[0]
    r0 = mixing_ratio(saturation_vapor_pressure(d0), p0)
    pl, tl = lcl(t0, d0, p0)
    rows, p, tm, pm = [], float(p0), tl, pl
    while p >= pressures[-1] - 1e-9:
        if p >= pl:
            tp, rp = (t0 + ZERO_CELSIUS) * (p / p0) ** KAPPA - ZERO_CELSIUS, r0
        else:
            tm = moist_adiabat(tm, pm, p)
            pm = p
            tp, rp = tm, mixing_ratio(saturation_vapor_pressure(tm), p)
        te, de = env(p, temperatures), env(p, dew_points)
        if virtual:
            tp = virtual_temperature(tp, rp)
            te = virtual_temperature(te, mixing_ratio(saturation_vapor_pressure(de), p))
        rows.append((p, tp - te))
        p -= step
    pos, neg, lfc, el = 0.0, 0.0, None, None
    pieces = []                                         # (top pressure, energy) of each buoyant or cold stretch
    for (pa, ba), (pb, bb) in zip(rows, rows[1:]):
        dl = math.log(pa / pb)
        if ba * bb < 0:                                 # split the layer where the buoyancy changes sign
            f = ba / (ba - bb)
            pc = pa * math.exp(-f * dl)
            pieces.append((pa, pc, R_DRY * ba / 2 * f * dl))
            pieces.append((pc, pb, R_DRY * bb / 2 * (1 - f) * dl))
        else:
            pieces.append((pa, pb, R_DRY * (ba + bb) / 2 * dl))
    runs = []
    for pa, pb, e in pieces:
        if runs and (runs[-1][2] > 0) == (e > 0):
            runs[-1][1] = pb
            runs[-1][2] += e
        else:
            runs.append([pa, pb, e])
    warm = [r for r in runs if r[2] > 0 and r[1] < pl]
    if warm:
        best = max(warm, key=lambda r: r[2])
        lfc, el = min(best[0], pl), best[1]
        if best is runs[-1] and rows[-1][1] > 0:
            el = None                                   # still rising where the sounding ends
        pos = best[2]
        neg = sum(r[2] for r in runs if r[2] < 0 and r[0] > lfc)
    return {'cape': pos, 'cin': neg, 'lcl': pl, 'lfc': lfc, 'el': el}


def thickness(p_low, p_high, mean_virtual_temperature):
    """Thickness in m of the layer between two pressures (hPa) at a mean virtual temperature in deg C: (R T / g) ln(p1/p2)."""
    return R_DRY * (mean_virtual_temperature + ZERO_CELSIUS) / GRAVITY * math.log(p_low / float(p_high))


def standard_atmosphere(height_m):
    """Temperature (deg C) and pressure (hPa) of the U.S. Standard Atmosphere (1976) at a height up to 20,000 m."""
    if height_m <= 11000:
        t = 288.15 - 0.0065 * height_m
        return t - ZERO_CELSIUS, 1013.25 * (t / 288.15) ** 5.25588
    p11 = 1013.25 * (216.65 / 288.15) ** 5.25588
    return 216.65 - ZERO_CELSIUS, p11 * math.exp(-GRAVITY * (height_m - 11000) / (287.053 * 216.65))


def brunt_vaisala(theta, dtheta_dz):
    """Buoyancy frequency in 1/s: sqrt((g / theta) dtheta/dz), with theta in K and the gradient in K/m."""
    n2 = GRAVITY / theta * dtheta_dz
    if n2 < 0:
        raise ValueError('the layer is statically unstable: there is no oscillation')
    return math.sqrt(n2)


def heat_index(T_f, humidity):
    """U.S. National Weather Service heat index in deg F from the temperature in deg F and relative humidity in percent."""
    T, R = float(T_f), float(humidity)
    simple = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + R * 0.094)
    if (simple + T) / 2 < 80:
        return (simple + T) / 2
    h = (-42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 6.83783e-3 * T * T - 5.481717e-2 * R * R +
         1.22874e-3 * T * T * R + 8.5282e-4 * T * R * R - 1.99e-6 * T * T * R * R)
    if R < 13 and 80 <= T <= 112:
        h -= (13 - R) / 4 * math.sqrt((17 - abs(T - 95)) / 17)
    elif R > 85 and 80 <= T <= 87:
        h += (R - 85) / 10 * (87 - T) / 5
    return h


def wind_chill(T_f, wind_mph):
    """U.S. National Weather Service wind chill in deg F: 35.74 + 0.6215 T - 35.75 V^0.16 + 0.4275 T V^0.16, for 50 deg F or
    colder and wind above 3 mph."""
    v = wind_mph ** 0.16
    return 35.74 + 0.6215 * T_f - 35.75 * v + 0.4275 * T_f * v


# ---------------- wind, rotation and waves ----------------
def coriolis(lat):
    """Coriolis parameter f = 2 Omega sin(latitude) in 1/s. coriolis(45) is 1.0313e-4."""
    return 2 * OMEGA * math.sin(_d(lat))


def beta(lat):
    """Change of the Coriolis parameter with distance north, 2 Omega cos(latitude) / radius, in 1/(m s)."""
    return 2 * OMEGA * math.cos(_d(lat)) / (EARTH_RADIUS * 1000)


def geostrophic(pressure_gradient, lat, density=1.2):
    """Geostrophic wind speed in m/s from a pressure gradient in Pa/m (1 hPa per 100 km is 0.001 Pa/m)."""
    return pressure_gradient / (density * abs(coriolis(lat)))


def geostrophic_height(height_difference_m, distance_km, lat):
    """Geostrophic wind speed in m/s from the slope of a pressure surface: (g / f) dZ/dn."""
    return GRAVITY / abs(coriolis(lat)) * height_difference_m / (distance_km * 1000.0)


def gradient_wind(geostrophic_speed, radius_km, lat, low=True):
    """Gradient wind speed in m/s around a low or a high with this radius of curvature. Slower than geostrophic around a low
    and faster around a high; an error means the high cannot be balanced."""
    fr = abs(coriolis(lat)) * radius_km * 1000
    if low:
        return -fr / 2 + math.sqrt(fr * fr / 4 + fr * geostrophic_speed)
    disc = fr * fr / 4 - fr * geostrophic_speed
    if disc < 0:
        raise ValueError('no balanced flow: the pressure gradient is too strong for so tight a high')
    return fr / 2 - math.sqrt(disc)


def thermal_wind(temperature_difference, distance_km, lat, p_low, p_high):
    """Change of the geostrophic wind in m/s between two pressures (hPa) from the horizontal temperature difference (K)
    over a distance: (R / f)(dT/dn) ln(p_low / p_high)."""
    return R_DRY / abs(coriolis(lat)) * temperature_difference / (distance_km * 1000.0) * math.log(p_low / float(p_high))


def rossby_number(speed, length_km, lat):
    """Rossby number U / (f L)."""
    return speed / (abs(coriolis(lat)) * length_km * 1000)


def rossby_wave_speed(mean_wind, wavelength_km, lat, y_wavelength_km=None):
    """Eastward phase speed in m/s of a barotropic Rossby wave: U - beta / (k^2 + l^2)."""
    k = 2 * math.pi / (wavelength_km * 1000.0)
    l = 0.0 if y_wavelength_km is None else 2 * math.pi / (y_wavelength_km * 1000.0)
    return mean_wind - beta(lat) / (k * k + l * l)


def deformation_radius(N, height_m, lat):
    """Rossby radius of deformation in km: N H / f."""
    return N * height_m / abs(coriolis(lat)) / 1000


def ekman_transport(wind_stress, lat, density=1025.0):
    """Ekman volume transport in m2/s for each meter along the wind: tau / (rho f), to the right of the wind in the
    Northern Hemisphere and to the left in the Southern."""
    return wind_stress / (density * abs(coriolis(lat)))


def wind_stress(speed, drag=1.3e-3, density=1.2):
    """Wind stress on the sea in Pa: rho Cd U^2."""
    return density * drag * speed * speed


def potential_vorticity(relative_vorticity, lat, depth_m):
    """Shallow-water potential vorticity (zeta + f) / h in 1/(m s)."""
    return (relative_vorticity + coriolis(lat)) / depth_m


# ---------------- sunlight and heat radiation ----------------
def blackbody_flux(T_kelvin):
    """Flux of a blackbody in W/m2: sigma T^4."""
    return STEFAN_BOLTZMANN * T_kelvin ** 4


def blackbody_temperature(flux):
    """Temperature in K of a blackbody that emits this flux (W/m2)."""
    return (flux / STEFAN_BOLTZMANN) ** 0.25


def planck_radiance(wavelength_um, T_kelvin):
    """Planck radiance in W/(m2 sr micrometer) at a wavelength in micrometers."""
    lam = wavelength_um * 1e-6
    x = PLANCK * LIGHT_SPEED / (lam * BOLTZMANN * T_kelvin)
    return 0.0 if x > 700 else 2 * PLANCK * LIGHT_SPEED ** 2 / lam ** 5 / math.expm1(x) * 1e-6


def wien_peak(T_kelvin):
    """Wavelength of the Planck peak in micrometers: 2898 / T."""
    return 2897.771955 / T_kelvin


def planet_temperature(solar_flux=SOLAR_CONSTANT, albedo=0.30, layers=0):
    """Surface temperature in K of a planet in balance, with this many atmospheric layers that pass sunlight and absorb all
    infrared: [S (1 - a)(layers + 1) / (4 sigma)]^(1/4). With no layers and Earth's albedo it is 255 K."""
    return ((1 + layers) * solar_flux * (1 - albedo) / (4 * STEFAN_BOLTZMANN)) ** 0.25


def solar_declination(day_of_year):
    """Declination of the Sun in degrees: -23.44 cos(360 (n + 10) / 365), good to about half a degree."""
    return -23.44 * math.cos(_d(360.0 / 365 * (day_of_year + 10)))


def noon_sun(lat, day_of_year):
    """Elevation of the noon Sun above the horizon: 90 - |latitude - declination|."""
    return 90 - abs(lat - solar_declination(day_of_year))


def day_length(lat, day_of_year):
    """Hours between sunrise and sunset, without refraction: (24 / 180) arccos(-tan(lat) tan(declination))."""
    x = -math.tan(_d(lat)) * math.tan(_d(solar_declination(day_of_year)))
    return 24.0 if x <= -1 else 0.0 if x >= 1 else 24 / 180.0 * math.degrees(math.acos(x))


def insolation(lat, solar_longitude, eccentricity=0.0167, obliquity=23.44, perihelion=283.0, solar_constant=SOLAR_CONSTANT):
    """Mean daily sunlight at the top of the atmosphere in W/m2. solar_longitude is 0 at the March equinox, 90 at the June
    solstice, 180 and 270 after; perihelion is the solar longitude at which Earth is nearest the Sun (283 today)."""
    decl = math.asin(math.sin(_d(obliquity)) * math.sin(_d(solar_longitude)))
    e = eccentricity
    dist = (1 - e * e) / (1 + e * math.cos(_d(solar_longitude - perihelion)))
    x = -math.tan(_d(lat)) * math.tan(decl) if abs(lat) < 90 else (-9.0 if lat * decl > 0 else 9.0)
    h = math.pi if x <= -1 else 0.0 if x >= 1 else math.acos(x)
    return solar_constant / dist ** 2 / math.pi * (h * math.sin(_d(lat)) * math.sin(decl) + math.cos(_d(lat)) * math.cos(decl) * math.sin(h))


def transmission(optical_depth, zenith=0.0):
    """Share of a direct beam that passes through a layer (Beer's law): exp(-tau / cos(zenith angle))."""
    return math.exp(-optical_depth / math.cos(_d(zenith)))


# ---------------- radar, rain and air quality ----------------
def reflectivity_dbz(rain_rate, a=200.0, b=1.6):
    """Radar reflectivity in dBZ for a rain rate in mm/h from Z = a R^b (Marshall and Palmer: 200 and 1.6)."""
    return 10 * math.log10(a * rain_rate ** b)


def rain_rate(dbz, a=200.0, b=1.6):
    """Rain rate in mm/h from reflectivity in dBZ. The U.S. weather radars' standard relation uses a = 300, b = 1.4."""
    return (10 ** (dbz / 10.0) / a) ** (1.0 / b)


def nyquist(pulse_frequency, wavelength_cm):
    """Largest speed in m/s that a Doppler radar measures without folding: PRF * wavelength / 4."""
    return pulse_frequency * wavelength_cm / 100.0 / 4


def max_range(pulse_frequency):
    """Largest unambiguous range of a radar in km: c / (2 PRF)."""
    return LIGHT_SPEED / (2 * pulse_frequency) / 1000


_BRIGGS = {'A': (0.22, lambda x: 0.20 * x), 'B': (0.16, lambda x: 0.12 * x), 'C': (0.11, lambda x: 0.08 * x / math.sqrt(1 + 0.0002 * x)),
           'D': (0.08, lambda x: 0.06 * x / math.sqrt(1 + 0.0015 * x)), 'E': (0.06, lambda x: 0.03 * x / (1 + 0.0003 * x)),
           'F': (0.04, lambda x: 0.016 * x / (1 + 0.0003 * x))}


def plume_spread(x_m, stability):
    """Plume spreads (sigma_y, sigma_z) in m at a distance downwind for stability class A to F in open country
    (Briggs 1973)."""
    a, fz = _BRIGGS[stability.upper()]
    return a * x_m / math.sqrt(1 + 0.0001 * x_m), fz(x_m)


def plume(Q, wind, sigma_y, sigma_z, height, y=0.0, z=0.0):
    """Gaussian plume concentration with reflection at the ground, in the units of Q per cubic meter:
    Q / (2 pi u sy sz) exp(-y^2/2sy^2) [exp(-(z-H)^2/2sz^2) + exp(-(z+H)^2/2sz^2)]."""
    return Q / (2 * math.pi * wind * sigma_y * sigma_z) * math.exp(-y * y / (2 * sigma_y ** 2)) * \
        (math.exp(-(z - height) ** 2 / (2 * sigma_z ** 2)) + math.exp(-(z + height) ** 2 / (2 * sigma_z ** 2)))


# ---------------- the sea ----------------
def seawater_density(S, T, p=0.0):
    """Density of seawater in kg/m3 from salinity, temperature in deg C and pressure in dbar (0 at the surface), by the 1980
    equation of state (UNESCO). The current standard, TEOS-10, differs by a few hundredths. seawater_density(35, 25) is
    1023.343."""
    pure = 999.842594 + T * (6.793952e-2 + T * (-9.095290e-3 + T * (1.001685e-4 + T * (-1.120083e-6 + T * 6.536332e-9))))
    r = pure + S * (0.824493 + T * (-4.0899e-3 + T * (7.6438e-5 + T * (-8.2467e-7 + T * 5.3875e-9)))) + \
        S ** 1.5 * (-5.72466e-3 + T * (1.0227e-4 - T * 1.6546e-6)) + 4.8314e-4 * S * S
    if p == 0:
        return r
    P = p / 10.0                                        # bar
    K = 19652.21 + T * (148.4206 + T * (-2.327105 + T * (1.360477e-2 - T * 5.155288e-5))) + \
        S * (54.6746 + T * (-0.603459 + T * (1.09987e-2 - T * 6.1670e-5))) + S ** 1.5 * (7.944e-2 + T * (1.6483e-2 - T * 5.3009e-4))
    A = 3.239908 + T * (1.43713e-3 + T * (1.16092e-4 - T * 5.77905e-7)) + S * (2.2838e-3 - T * (1.0981e-5 + T * 1.6078e-6)) + 1.91075e-4 * S ** 1.5
    B = 8.50935e-5 + T * (-6.12293e-6 + T * 5.2787e-8) + S * (-9.9348e-7 + T * (2.0816e-8 + T * 9.1697e-10))
    return r / (1 - P / (K + P * (A + P * B)))


def sound_speed(T, S, depth):
    """Speed of sound in seawater in m/s from temperature (deg C), salinity and depth (m), Mackenzie (1981).
    sound_speed(25, 35, 1000) is 1550.744."""
    D = depth
    return (1448.96 + 4.591 * T - 5.304e-2 * T ** 2 + 2.374e-4 * T ** 3 + 1.340 * (S - 35) + 1.630e-2 * D + 1.675e-7 * D ** 2 -
            1.025e-2 * T * (S - 35) - 7.139e-13 * T * D ** 3)


def wavelength(period, depth):
    """Wavelength in m of a surface wave of this period (s) in water of this depth (m): L = (g T^2 / 2 pi) tanh(2 pi h / L)."""
    L0 = GRAVITY * period ** 2 / (2 * math.pi)
    if depth > L0:
        return L0
    return _bisect(lambda L: L - L0 * math.tanh(2 * math.pi * depth / L), 1e-6 * L0, L0 * 1.0000001)


def wave_speed(period, depth):
    """Phase speed in m/s of a surface wave: wavelength / period."""
    return wavelength(period, depth) / period


def group_speed(period, depth):
    """Speed in m/s at which the energy of a surface wave travels: half the phase speed in deep water, all of it in shallow."""
    L = wavelength(period, depth)
    kh = 2 * math.pi * depth / L
    n = 0.5 if kh > 350 else 0.5 * (1 + 2 * kh / math.sinh(2 * kh))
    return n * L / period


TIDES = {'M2': 12.4206012, 'S2': 12.0, 'N2': 12.65834751, 'K2': 11.96723606, 'K1': 23.93447213, 'O1': 25.81933871, 'P1': 24.06588766, 'Q1': 26.868350}


def tide(t_hours, constituents):
    """Height of the tide at a time, the sum of A cos(360 t / period - phase) over [(name, amplitude, phase in degrees), ...].
    The names and periods in hours are in earth.TIDES."""
    return sum(A * math.cos(2 * math.pi * t_hours / TIDES[k] - _d(ph)) for k, A, ph in constituents)


def carbonate(T, S, dic=None, ta=None, ph=None, pco2=None):
    """The carbonate system of surface seawater from any two of: dissolved inorganic carbon and alkalinity (micromoles per
    kg), pH (total scale) and pCO2 (microatmospheres). Returns a dict with all four, co2, hco3 and co3 (micromoles per kg)
    and the saturation states omega_aragonite and omega_calcite. Constants: Weiss (1974), Lueker and others (2000), Dickson
    (1990), Millero (1995), Mucci (1983). Phosphate and silicate are ignored."""
    tk, rt = T + ZERO_CELSIUS, math.sqrt(S)
    lt = math.log(tk)
    K0 = math.exp(-60.2409 + 9345.17 / tk + 23.3585 * math.log(tk / 100) + S * (0.023517 - 0.00023656 * tk + 0.0047036e-4 * tk * tk))
    K1 = 10 ** -(3633.86 / tk - 61.2172 + 9.67770 * lt - 0.011555 * S + 0.0001152 * S * S)
    K2 = 10 ** -(471.78 / tk + 25.9290 - 3.16967 * lt - 0.01781 * S + 0.0001122 * S * S)
    KB = math.exp((-8966.90 - 2890.53 * rt - 77.942 * S + 1.728 * S * rt - 0.0996 * S * S) / tk + 148.0248 + 137.1942 * rt + 1.62142 * S -
                  (24.4344 + 25.085 * rt + 0.2474 * S) * lt + 0.053105 * rt * tk)
    KW = math.exp(148.9652 - 13847.26 / tk - 23.6521 * lt + (118.67 / tk - 5.977 + 1.0495 * lt) * rt - 0.01615 * S)
    BT = 0.000232 / 10.811 * S / 1.80655
    CA = 0.02128 / 40.087 * S / 1.80655
    lg = math.log10(tk)
    Kar = 10 ** (-171.945 - 0.077993 * tk + 2903.293 / tk + 71.595 * lg + (-0.068393 + 0.0017276 * tk + 88.135 / tk) * rt - 0.10018 * S + 0.0059415 * S * rt)
    Kca = 10 ** (-171.9065 - 0.077993 * tk + 2839.319 / tk + 71.595 * lg + (-0.77712 + 0.0028426 * tk + 178.34 / tk) * rt - 0.07711 * S + 0.0041249 * S * rt)

    def minor(h):
        return BT / (1 + h / KB) + KW / h - h

    def alk_from_dic(c, h):
        den = h * h + K1 * h + K1 * K2
        return c * (K1 * h + 2 * K1 * K2) / den + minor(h)

    def dic_from_co2(s, h):
        return s * (1 + K1 / h + K1 * K2 / (h * h))

    given = sum(v is not None for v in (dic, ta, ph, pco2))
    if given != 2:
        raise ValueError('give exactly two of dic, ta, ph and pco2')
    lo, hi = 2.0, 12.0                                  # pH range searched
    if ph is not None:
        h = 10.0 ** -ph
        if dic is not None:
            c = dic * 1e-6
        elif pco2 is not None:
            c = dic_from_co2(K0 * pco2 * 1e-6, h)
        else:
            c = (ta * 1e-6 - minor(h)) * (h * h + K1 * h + K1 * K2) / (K1 * h + 2 * K1 * K2)
    elif dic is not None and ta is not None:
        c = dic * 1e-6
        h = 10.0 ** -_bisect(lambda x: alk_from_dic(c, 10.0 ** -x) - ta * 1e-6, lo, hi)
    elif pco2 is not None and ta is not None:
        s = K0 * pco2 * 1e-6
        h = 10.0 ** -_bisect(lambda x: alk_from_dic(dic_from_co2(s, 10.0 ** -x), 10.0 ** -x) - ta * 1e-6, lo, hi)
        c = dic_from_co2(s, h)
    else:
        s, c = K0 * pco2 * 1e-6, dic * 1e-6
        h = 10.0 ** -_bisect(lambda x: dic_from_co2(s, 10.0 ** -x) - c, lo, hi)
    den = h * h + K1 * h + K1 * K2
    co2, hco3, co3 = c * h * h / den, c * K1 * h / den, c * K1 * K2 / den
    return {'dic': c * 1e6, 'ta': alk_from_dic(c, h) * 1e6, 'ph': -math.log10(h), 'pco2': co2 / K0 * 1e6, 'co2': co2 * 1e6,
            'hco3': hco3 * 1e6, 'co3': co3 * 1e6, 'omega_aragonite': CA * co3 / Kar, 'omega_calcite': CA * co3 / Kca}


# ---------------- climate ----------------
def co2_forcing(ppm, reference=278.0):
    """Radiative forcing of carbon dioxide in W/m2 by the simple law 5.35 ln(C / C0) (Myhre and others 1998), 3.7 for a
    doubling. The latest IPCC report assesses 3.9 for a doubling when quick adjustments are counted."""
    return 5.35 * math.log(ppm / float(reference))


def one_layer(forcing, feedback, heat_capacity, dt=1.0, T0=0.0):
    """Temperature response of a climate with one heat reservoir, C dT/dt = F - lambda T, to a list of yearly forcings
    (W/m2). feedback is lambda in W/(m2 K), heat_capacity in W yr/(m2 K). Returns the temperature at the end of each year."""
    out, T = [], T0
    k = math.exp(-feedback * dt / heat_capacity)
    for F in forcing:
        T = F / feedback + (T - F / feedback) * k
        out.append(T)
    return out


def two_layer(forcing, feedback, C=8.0, C_deep=100.0, exchange=0.7, efficacy=1.0, steps=20):
    """Two-layer climate model (Held and others 2010; Geoffroy and others 2013): a mixed layer that feels the forcing and a
    deep ocean that takes up heat. C and C_deep in W yr/(m2 K), exchange in W/(m2 K). Returns (surface, deep) lists, one
    value for each year."""
    T, D, top, deep = 0.0, 0.0, [], []
    dt = 1.0 / steps
    for F in forcing:
        for _ in range(steps):
            q = exchange * (T - D)
            T, D = T + dt / C * (F - feedback * T - efficacy * q), D + dt / C_deep * q
        top.append(T)
        deep.append(D)
    return top, deep


def airborne_fraction(years):
    """Share of a pulse of carbon dioxide still in the air after a number of years, the multi-model mean of Joos and others
    (2013), for a pulse of 100 GtC added to the air of 2010."""
    return 0.2173 + 0.2240 * math.exp(-years / 394.4) + 0.2824 * math.exp(-years / 36.54) + 0.2763 * math.exp(-years / 4.304)


# ---------------- numbers from data ----------------
def mean(xs):
    """Arithmetic mean. Missing values (None) are left out."""
    v = [x for x in xs if x is not None]
    return sum(v) / float(len(v))


def stdev(xs):
    """Sample standard deviation (n - 1 in the denominator). Missing values are left out."""
    v = [x for x in xs if x is not None]
    if len(v) < 2:
        raise ValueError('a standard deviation needs at least two values')
    m = mean(v)
    return math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1))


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


def linear_fit(xs, ys):
    """Least-squares straight line y = slope x + intercept through the points. Pairs with a missing value (None) are left
    out. Returns a dict with slope, intercept, r2, s_y (standard deviation about the line), s_slope, s_intercept and n. The
    errors assume independent residuals; for a record in time use trend()."""
    pairs = [(float(x), float(y)) for x, y in zip(xs, ys) if x is not None and y is not None]
    n = len(pairs)
    if len(xs) != len(ys) or n < 2:
        raise ValueError('a line needs at least two points, with as many x values as y values')
    xm, ym = sum(p[0] for p in pairs) / n, sum(p[1] for p in pairs) / n
    sxx = sum((x - xm) ** 2 for x, _ in pairs)
    sxy = sum((x - xm) * (y - ym) for x, y in pairs)
    syy = sum((y - ym) ** 2 for _, y in pairs)
    if sxx == 0:
        raise ValueError('all the x values are the same')
    slope = sxy / sxx
    intercept = ym - slope * xm
    sse = sum((y - (slope * x + intercept)) ** 2 for x, y in pairs)
    s_y = math.sqrt(sse / (n - 2)) if n > 2 else float('nan')
    return {'slope': slope, 'intercept': intercept, 'r2': 1 - sse / syy if syy else 1.0, 's_y': s_y,
            's_slope': s_y / math.sqrt(sxx) if n > 2 else float('nan'),
            's_intercept': s_y * math.sqrt(sum(x * x for x, _ in pairs) / (n * sxx)) if n > 2 else float('nan'), 'n': n}


def autocorrelation(xs, lag=1):
    """Autocorrelation of a series at a lag: the sum of products of departures from the mean, over the sum of their squares."""
    m = mean(xs)
    d = [x - m for x in xs]
    return sum(a * b for a, b in zip(d, d[lag:])) / sum(a * a for a in d)


def effective_n(xs, r1=None):
    """Effective number of independent values in a series with lag-one autocorrelation r1: n (1 - r1) / (1 + r1)."""
    r = max(0.0, autocorrelation(xs) if r1 is None else r1)
    return len(xs) * (1 - r) / (1 + r)


def trend(ts, ys, confidence=0.95):
    """Linear trend of a record in time, with an error that allows for persistence: the residuals' lag-one autocorrelation
    reduces the number of independent values to n (1 - r1)/(1 + r1). Returns a dict with slope, intercept, r1, n, n_eff,
    s_slope (corrected), low and high (the confidence interval of the slope)."""
    pairs = [(t, y) for t, y in zip(ts, ys) if y is not None]
    t, y = [p[0] for p in pairs], [p[1] for p in pairs]
    f = linear_fit(t, y)
    res = [b - f['slope'] * a - f['intercept'] for a, b in pairs]
    n = len(res)
    r1 = max(0.0, autocorrelation(res))
    ne = n * (1 - r1) / (1 + r1)
    if ne <= 2.5:
        raise ValueError('the record is too short or too persistent for a trend error')
    s = f['s_slope'] * math.sqrt((n - 2.0) / (ne - 2.0))
    half = t_critical(ne - 2, confidence) * s
    return {'slope': f['slope'], 'intercept': f['intercept'], 'r1': r1, 'n': n, 'n_eff': ne, 's_slope': s,
            'low': f['slope'] - half, 'high': f['slope'] + half}


def running_mean(xs, width):
    """Centered running mean over an odd number of values. The ends, where the window does not fit, are None."""
    if width % 2 == 0:
        raise ValueError('use an odd width, so that the window has a middle')
    k = width // 2
    out = []
    for i in range(len(xs)):
        w = xs[i - k:i + k + 1] if i >= k else []
        out.append(sum(w) / float(width) if len(w) == width and None not in w else None)
    return out


def mann_kendall(ys):
    """Mann-Kendall test for a steady rise or fall. Returns a dict with S, z, p (two-sided) and tau. It assumes independent
    values: persistence makes p too small."""
    n = len(ys)
    s = sum((b > a) - (b < a) for i, a in enumerate(ys) for b in ys[i + 1:])
    ties = {}
    for y in ys:
        ties[y] = ties.get(y, 0) + 1
    var = (n * (n - 1) * (2 * n + 5) - sum(k * (k - 1) * (2 * k + 5) for k in ties.values())) / 18.0
    z = 0.0 if s == 0 else (s - (1 if s > 0 else -1)) / math.sqrt(var)
    return {'S': s, 'z': z, 'p': math.erfc(abs(z) / math.sqrt(2)), 'tau': s / (n * (n - 1) / 2.0)}


def sen_slope(xs, ys):
    """Median of the slopes between all pairs of points (Theil and Sen): a trend that one odd value cannot pull far."""
    return median([(ys[j] - ys[i]) / float(xs[j] - xs[i]) for i in range(len(xs)) for j in range(i + 1, len(xs)) if xs[j] != xs[i]])


def median(xs):
    """Middle value of the data, or the mean of the middle two."""
    v = sorted(x for x in xs if x is not None)
    n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2.0


def percentile(xs, p):
    """Percentile by linear interpolation between the sorted values: percentile(xs, 90)."""
    v = sorted(x for x in xs if x is not None)
    k = (len(v) - 1) * p / 100.0
    i = int(k)
    return v[i] if i + 1 >= len(v) else v[i] + (k - i) * (v[i + 1] - v[i])


def periodogram(ts, ys, periods):
    """Share of the variance of a series explained by a sine wave of each period in the list, for even or uneven times
    (Lomb-Scargle). Returns a list as long as periods, each from 0 to 1."""
    pairs = [(t, y) for t, y in zip(ts, ys) if y is not None]
    m = sum(y for _, y in pairs) / len(pairs)
    d = [(t, y - m) for t, y in pairs]
    total = sum(y * y for _, y in d)
    out = []
    for P in periods:
        w = 2 * math.pi / P
        s2 = sum(math.sin(2 * w * t) for t, _ in d)
        c2 = sum(math.cos(2 * w * t) for t, _ in d)
        tau = math.atan2(s2, c2) / (2 * w)
        yc = ys_ = cc = ss = 0.0
        for t, y in d:
            c, s = math.cos(w * (t - tau)), math.sin(w * (t - tau))
            yc += y * c
            ys_ += y * s
            cc += c * c
            ss += s * s
        out.append(((yc * yc / cc if cc > 1e-9 else 0.0) + (ys_ * ys_ / ss if ss > 1e-9 else 0.0)) / total)
    return out


def interpolate(x, xs, ys):
    """Straight-line interpolation of y at x between points sorted by increasing xs. Outside them it raises an error."""
    if not xs[0] <= x <= xs[-1]:
        raise ValueError('x is outside the points')
    for i in range(len(xs) - 1):
        if xs[i] <= x <= xs[i + 1]:
            return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / float(xs[i + 1] - xs[i])


def eigen(matrix, sweeps=100):
    """Eigenvalues (ascending) and unit eigenvectors of a real symmetric matrix, a list of rows, by Jacobi rotations.
    Returns (values, vectors)."""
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


def least_squares(A, b, damping=0.0):
    """Solve A x = b for x in the least-squares sense from the normal equations, with optional damping (Tikhonov):
    (A^T A + damping^2 I) x = A^T b. A is a list of rows. For small, well-posed problems."""
    n = len(A[0])
    M = [[sum(r[i] * r[j] for r in A) + (damping ** 2 if i == j else 0.0) for j in range(n)] + [sum(r[i] * v for r, v in zip(A, b))] for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda k: abs(M[k][i]))
        if abs(M[p][i]) < 1e-300:
            raise ValueError('the problem has no single solution')
        M[i], M[p] = M[p], M[i]
        for k in range(n):
            if k != i:
                f = M[k][i] / M[i][i]
                if f:
                    M[k] = [a - f * c for a, c in zip(M[k], M[i])]
    return [M[i][n] / M[i][i] for i in range(n)]


def rk4(f, y0, t0, t1, steps=1000):
    """Integrate dy/dt = f(t, y) from t0 to t1 with the classical fourth-order Runge-Kutta method.
    y0 is a number or a list of numbers and f returns the same shape. Returns a list of (t, y) with steps + 1 points.
    A reservoir that drains at a rate proportional to what is in it:
        rk4(lambda t, y: -0.1 * y, 100.0, 0.0, 20.0, 200)"""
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


# ---------------- forecasts ----------------
def brier(probabilities, outcomes):
    """Brier score of probability forecasts (0 to 1) of an event that did (1) or did not (0) happen: 0 is perfect."""
    return sum((p - o) ** 2 for p, o in zip(probabilities, outcomes)) / float(len(probabilities))


def skill(score, reference):
    """Skill against a reference forecast: 1 - score / reference. 1 is perfect, 0 no better, below 0 worse."""
    return 1 - score / float(reference)


# ---------------- the real records ----------------
_TEXT = None                                # the page puts the text of the records file here, and its own fast reader of JSON
_LOADS = json.loads
_REC = None


def _records():
    global _REC
    if _REC is None:
        text = _TEXT
        if text is None:                    # outside the page: the file beside this module
            import os
            with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'records.json')) as f:
                text = f.read()
        _REC = _LOADS(text)
    return _REC


def records():
    """Print the name and title of every real record in the module, and return the list of names."""
    r = _records()
    for k in sorted(r):
        print('%-20s %s' % (k, r[k]['title']))
    return sorted(r)


def about(name):
    """Print what a record holds: its columns and units, the years or ages it covers, who published it and on what terms."""
    r = _get(name)
    d = r['data'][0]
    print(r['title'])
    for c, u in zip(r['columns'], r['units']):
        print('  %s%s' % (c, ': ' + u if u else ''))
    print('Rows: %d, from %s to %s' % (len(d), d[0], d[-1]))
    print('Source: ' + r['source'])
    print('Terms: ' + r['terms'] + '. Copied on ' + r['read'] + '.')
    if r['note']:
        print('Note: ' + r['note'])


def _get(name):
    r = _records()
    if name not in r:
        raise ValueError('no record is called %r; earth.records() lists the names' % (name,))
    return r[name]


def data(name):
    """The columns of a real record as separate lists, in the order that earth.about(name) prints. A missing value is None.
    year, ppm = earth.data('co2')"""
    return tuple(list(c) for c in _get(name)['data'])


# ---------------- pictures ----------------
_FIGURES = []                               # the page draws what is added here


def _clean(v):
    return None if v is None or v != v or v in (float('inf'), float('-inf')) else float(v)


def plot(x, y, title='', xlabel='', ylabel='', label='', kind='line', new=True):
    """Draw a graph below the program's output. x and y are lists of the same length; gaps (None) are skipped. kind is 'line',
    'points' or 'bars'. A second call with new=False adds its series to the graph before it:
        earth.plot(year, ppm, label='Mauna Loa', ylabel='ppm')
        earth.plot(year2, ppm2, label='World', new=False)"""
    x, y = list(x), list(y)
    if len(x) != len(y):
        raise ValueError('x has %d values and y has %d' % (len(x), len(y)))
    if kind not in ('line', 'points', 'bars'):
        raise ValueError("kind is 'line', 'points' or 'bars'")
    s = {'kind': kind, 'label': str(label), 'x': [_clean(v) for v in x], 'y': [_clean(v) for v in y]}
    if new or not _FIGURES or _FIGURES[-1]['type'] != 'graph':
        if len(_FIGURES) >= 6:
            raise ValueError('a program can draw six pictures')
        _FIGURES.append({'type': 'graph', 'title': str(title), 'xlabel': str(xlabel), 'ylabel': str(ylabel), 'series': [s]})
    else:
        f = _FIGURES[-1]
        if len(f['series']) >= 5:
            raise ValueError('a graph can hold five series')
        f['series'].append(s)
        for k, v in (('title', title), ('xlabel', xlabel), ('ylabel', ylabel)):
            if v:
                f[k] = str(v)


def world_map(lat, lon, size=None, title='', color=None):
    """Draw places on a map of the world: lists of latitudes and longitudes, with an optional list of sizes (such as
    magnitudes) and an optional list of values that set the shade (such as depths)."""
    if len(lat) != len(lon):
        raise ValueError('lat and lon must have the same length')
    if len(_FIGURES) >= 6:
        raise ValueError('a program can draw six pictures')
    _FIGURES.append({'type': 'map', 'title': str(title), 'lat': [_clean(v) for v in lat], 'lon': [_clean(v) for v in lon],
                     'size': None if size is None else [_clean(v) for v in size], 'shade': None if color is None else [_clean(v) for v in color]})
'''
_RECORDS = [None]                             # the text of records.json, handed over when the page starts Python


def _install_earth(*texts):
    """Put the module in place the first time a program mentions it, and clear the pictures of the last run."""
    if 'earth' not in sys.modules:
        if not any(t and 'earth' in t for t in texts):
            return
        if _RECORDS[0] is None and not IN_BROWSER:       # on the build machine: from the file beside this one
            import os
            with io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'records.json'), encoding='utf-8') as f:
                _RECORDS[0] = f.read()
        m = types.ModuleType('earth')
        m.__file__ = 'earth.py'
        exec(compile(EARTH_SRC, 'earth.py', 'exec'), m.__dict__)
        m.__dict__['_TEXT'] = _RECORDS[0]
        m.__dict__['_LOADS'] = json.loads        # in the browser, the runner's fast reader
        sys.modules['earth'] = m
    del sys.modules['earth']._FIGURES[:]


def _figures():
    m = sys.modules.get('earth')
    return list(m._FIGURES) if m is not None else []
# ---------- end earth ----------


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
        _install_earth(src)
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
    if _figures():
        res['figs'] = _figures()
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
            _install_earth(src, tests)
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
        if _figures():
            res['figs'] = _figures()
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
    if req.get('mode') == 'records':               # once, when the page starts Python: the real records of the earth module
        _RECORDS[0] = req.get('text')
        return '{"result": "ok"}'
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
