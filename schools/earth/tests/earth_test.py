"""Tests of the earth module against published check values, identities and independent calculations (numpy, scipy).
Run: python3 tests/earth_test.py"""
import json, math, os, random, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src'))
import earth as E
import numpy as np
from scipy import integrate, special, stats

bad = []
n = 0
def near(name, got, want, tol):
    global n
    n += 1
    if not abs(got - want) <= tol:
        bad.append(f'{name}: got {got!r}, want {want!r} (tolerance {tol})')
def rel(name, got, want, r=1e-6):
    near(name, got, want, abs(want) * r + 1e-300)
random.seed(4)

# time
near('radiocarbon F=0.5', E.radiocarbon_age(0.5), 5568, 0.5)
for t in (1e7, 5e8, 1.2e9, 4.4e9):
    a, b = E.concordia(t)
    rel('206/238', E.age_206_238(b), t); rel('207/235', E.age_207_235(a), t); rel('207/206', E.age_207_206(a / b / E.U238_U235), t, 1e-6)
near('half-life of U-238 (Gyr)', E.half_life(E.DECAY['U238']) / 1e9, 4.468, 0.001)
near('half-life of U-235 (Myr)', E.half_life(E.DECAY['U235']) / 1e6, 703.8, 0.1)
near('half-life of K-40 (Gyr)', E.half_life(E.DECAY['K40']) / 1e9, 1.2505, 0.0005)
near('half-life of Sm-147 (Gyr)', E.half_life(E.DECAY['Sm147']) / 1e9, 106.25, 0.05)
lam, t = E.DECAY['Rb87'], 1.5e9
xs = [0.1, 0.5, 1.2, 2.0, 3.3]; ys = [0.703 + x * (math.exp(lam * t) - 1) for x in xs]
rel('isochron age', E.isochron(xs, ys, lam)['age'], t); near('initial', E.isochron(xs, ys, lam)['initial'], 0.703, 1e-9)
Ar = 0.0581 / 0.5543 * (math.exp(5.543e-10 * 1e9) - 1)
rel('K-Ar', E.potassium_argon_age(Ar), 1e9, 1e-6)
for a, w in ((0.005, 'Holocene'), (1.0, 'Pleistocene'), (66.0, 'Paleocene'), (66.01, 'Late Cretaceous'), (252, 'Lopingian'), (300, 'Pennsylvanian'),
             (445, 'Late Ordovician'), (540, 'Ediacaran'), (3000, 'Mesoarchean'), (4200, 'Hadean')):
    n += 1
    if w not in E.when(a): bad.append(f'when({a}) = {E.when(a)}')
# grains and flow
near('phi', E.phi(0.25), 2, 1e-12); rel('stokes', E.stokes(0.05), 1650 * 9.80665 * 2.5e-9 / 0.018)
n += 1
if E.wentworth(0.3) != 'medium sand' or E.wentworth(0.0625) != 'very fine sand' or E.wentworth(300) != 'boulder': bad.append('wentworth')
z = stats.norm.ppf([.05, .16, .25, .5, .75, .84, .95]) * 0.8 + 2.1
f = E.folk_ward(*z); near('folk mean', f['mean'], 2.1, 1e-9); near('folk sorting', f['sorting'], 0.8, 0.01); near('folk skew', f['skewness'], 0, 1e-9); near('folk kurtosis', f['kurtosis'], 1.0, 0.01)
near('settling of 1 mm quartz (Ferguson and Church, about 0.12)', E.settling_velocity(1.0), 0.121, 0.006)
near('settling, fine limit is Stokes', E.settling_velocity(0.01) / E.stokes(0.01), 1, 0.05)
rel('manning', E.manning(0.03, 2.0, 0.001), 2 ** (2 / 3) * math.sqrt(0.001) / 0.03)
# structure, against rotation matrices
near('apparent dip', E.apparent_dip(40, 30), math.degrees(math.atan(math.tan(math.radians(40)) * 0.5)), 1e-9)
near('true dip back', E.true_dip(E.apparent_dip(40, 30), 30), 40, 1e-9)
tr, pl = E.intersection(0, 45, 90, 45); near('intersection trend', tr, 135, 1e-6); near('intersection plunge', pl, 35.2644, 1e-3)
tr, pl = E.rotate_line(0, 0, 0, 90, 90); near('rotation about the vertical', tr, 90, 1e-6)
tr, pl = E.rotate_line(90, 0, 0, 0, 30); near('rotation about north: east line goes down', pl, 30, 1e-6); near('its trend', tr, 90, 1e-6)
tr, pl = E.fold_axis([(20, 30), (200, 50), (20, 60), (200, 10)]); near('fold axis plunge', pl, 0, 1e-6); near('fold axis trend', tr % 180, 20, 1e-6)
s, d = E.three_point((0, 0, 100), (100, 0, 100), (0, 100, 0)); near('three point strike', s, 270, 1e-9); near('three point dip', d, 45, 1e-9)
for _ in range(200):
    st, dp = random.uniform(0, 360), random.uniform(1, 89)
    dd = math.radians(st + 90); m = math.tan(math.radians(dp))
    P = [(x, y, 500 - m * (x * math.sin(dd) + y * math.cos(dd))) for x, y in ((0, 0), (400, 30), (50, 380))]
    a, b = E.three_point(*P)
    near('three point strike', (a - st + 180) % 360 - 180, 0, 1e-6); near('three point dip', b, dp, 1e-6)
sn, ta = E.mohr(100, 20, 30); near('mohr normal', sn, 80, 1e-9); near('mohr shear', ta, 34.641, 1e-3)
S = np.array([[60, 25], [25, 10]]); w = np.linalg.eigvalsh(S); a = E.principal(60, 10, 25); near('principal', a[0], w[1], 1e-9); near('principal 3', a[1], w[0], 1e-9)
s1 = E.failure_s1(20, 10, 30); sn, ta = E.mohr(s1, 20, 60); near('failure circle touches the envelope', ta, E.coulomb_strength(sn, 10, 30), 1e-9)
near('dry infinite slope at the friction angle', E.infinite_slope(0, 30, 20, 3, 30), 1, 1e-9)
# sphere
near('quarter of the equator', E.distance(0, 0, 0, 90), 10007.54, 0.02); near('bearing north', E.bearing(0, 0, 10, 0), 0, 1e-9)
near('New York to London (km)', E.distance(40.7128, -74.0060, 51.5074, -0.1278), 5570, 5)
v, az = E.plate_velocity(36.0, -120.6, 48.709, -78.167, -0.7486); ang = math.radians(E.distance(36.0, -120.6, 48.709, -78.167) / 6371 * 180 / math.pi)     # speed = rate * radius * sin(angle to the pole)
near('Pacific past North America at Parkfield, NUVEL-1A (mm/yr)', v, math.radians(0.7486) * 6371 * math.sin(ang), 1e-6); near('its azimuth (N 36 W)', az, 324, 0.5)
# earthquakes
near('Mw of Tohoku from 5.3e22 N m', E.moment_magnitude(5.3e22), 9.08, 0.01); rel('moment and back', E.moment_magnitude(E.moment_of(7.3)), 7.3)
near('energy ratio of one magnitude', E.quake_energy(7) / E.quake_energy(6), 31.6, 0.1); near('S minus P of 1 s', E.sp_distance(1), 8.4, 1e-9)
src = (12.0, -7.0, 3.0); sta = [(x, y, 3.0 + math.hypot(x - 12, y + 7) / 6.0) for x, y in ((0, 0), (40, 5), (10, 35), (-20, -30), (30, -40))]
q = E.locate(sta); near('locate x', q['x'], 12, 1e-6); near('locate y', q['y'], -7, 1e-6); near('locate t0', q['t0'], 3, 1e-6)
rng = np.random.default_rng(1); mags = np.round(4.95 + rng.exponential(1 / (1.0 * math.log(10)), 20000), 1); b = E.b_value(list(mags), 5.0); near('b-value of a made catalog', b[0], 1.0, 0.03)
near('critical angle side of Snell', E.snell(30, 2, 3), math.degrees(math.asin(0.75)), 1e-9)
h = 12.0; v1, v2 = 1.5, 4.0; xc = 2 * h * math.sqrt((v2 + v1) / (v2 - v1)); ti = 2 * h * math.sqrt(v2 ** 2 - v1 ** 2) / (v1 * v2)
near('refraction by crossover', E.refraction_depth(v1, v2, crossover=xc), h, 1e-9); near('refraction by intercept', E.refraction_depth(v1, v2, intercept=ti), h, 1e-9)
# PREM: the mass and the moment of inertia of Earth come out of the density
r = np.linspace(0, 6371, 200001); rho = np.array([E.prem(6371 - x)[0] for x in r]) * 1000; rm = r * 1000
M = integrate.trapezoid(4 * np.pi * rm ** 2 * rho, rm); I = integrate.trapezoid(8 / 3 * np.pi * rm ** 4 * rho, rm)
near('PREM mass (1e24 kg)', M / 1e24, 5.974, 0.003); near('PREM moment factor', I / (M * 6.371e6 ** 2), 0.3308, 0.0003)
near('PREM P speed at the top of the core', E.prem(2891.5)[1], 8.06, 0.01); near('PREM S in the core', E.prem(3500)[2], 0, 0); near('PREM P at the base of the mantle', E.prem(2890.5)[1], 13.717, 0.01)
near('PREM S at the base of the mantle', E.prem(2890.5)[2], 7.265, 0.01); near('PREM center density', E.prem(6371)[0], 13.0885, 1e-6)
# gravity and heat
near('gravity at the equator', E.normal_gravity(0), 9.780325, 1e-6); near('gravity at the pole', E.normal_gravity(90), 9.832185, 1e-6)
near('Bouguer slab of 100 m', E.bouguer_slab(100), 11.196, 0.01); near('Airy root', E.isostatic_root(5), 28, 1e-9)
near('rigidity 25 km', E.flexural_rigidity(25), 7e10 * 25000 ** 3 / (12 * 0.9375), 1e12); near('half-space', E.cooling_plate(30, 25), 1300 * special.erf(30000 / (2 * math.sqrt(1e-6 * 25e6 * E.YEAR))), 1e-6)
# groundwater
for u, w in ((1e-6, 13.2383), (0.01, 4.0379), (0.1, 1.8229), (1.0, 0.21938), (5.0, 0.0011483)):
    near(f'W({u})', E.well_function(u), w, 1e-4 * max(1, w))
for u in np.logspace(-9, 1.3, 40):
    rel('W against scipy', E.well_function(float(u)), float(special.exp1(u)), 1e-9)
x, t, v, D = 80.0, 100.0, 0.7, 2.0
near('Ogata-Banks', E.ogata_banks(x, t, v, D), 0.5 * (special.erfc((x - v * t) / (2 * math.sqrt(D * t))) + math.exp(v * x / D) * special.erfc((x + v * t) / (2 * math.sqrt(D * t)))), 1e-12)
near('Ogata-Banks at a large Peclet number', E.ogata_banks(500, 1000, 0.5, 0.05), 0.5, 0.03)
near('curve number, 100 mm on CN 80', E.curve_number_runoff(100, 80), 50.54, 0.01); near('curve number in inches', E.curve_number_runoff(100 / 25.4, 80, us=True) * 25.4, 50.54, 0.01)
near('FAO-56 example 17, Bangkok', E.reference_evapotranspiration(34.8, 25.6, 14.33, 2.0, 2.85, 2, 0.14), 5.72, 0.02)
near('FAO-56 example 18, Uccle', E.reference_evapotranspiration(21.5, 12.3, 13.28, 2.078, 1.409, 100), 3.88, 0.02)
near('risk of a 100-year flood in 30 years', E.risk(100, 30), 0.2603, 1e-4); near('normal quantile', E.normal_quantile(0.99), 2.32635, 1e-5)
pk = [float(10 ** v) for v in rng.normal(2.5, 0.25, 60)]; near('log-Pearson with zero skew', math.log10(E.log_pearson(pk, 100, skew=0)['q']), np.mean(np.log10(pk)) + 2.32635 * np.std(np.log10(pk), ddof=1), 1e-4)
for g_ in (-0.8, -0.3, 0.4, 1.0):                       # the frequency factor against the exact Pearson type III
    K = E.log_pearson(pk, 100, skew=g_)['K']; near(f'K for skew {g_}', K, stats.pearson3.ppf(0.99, g_), 0.02)
near('npv', E.npv(0.08, [-100, 60, 60]), 6.996, 0.001)
# air
near('es(20)', E.saturation_vapor_pressure(20), 23.37, 0.01); near('es(0)', E.saturation_vapor_pressure(0), 6.112, 1e-9); near('es over ice(-20)', E.saturation_vapor_pressure_ice(-20), 1.032, 0.003)
near('dew point back', E.dew_point(E.saturation_vapor_pressure(13.3)), 13.3, 1e-9); near('mixing ratio', E.mixing_ratio(10, 1000), 6.283, 0.001)
p_, t_ = E.lcl(33, 28, 943); near('LCL pressure (MetPy: 877.0 hPa)', p_, 877.03, 0.6); near('LCL temperature (MetPy: 26.76)', t_, 26.76, 0.05)
near('theta-e (MetPy: 353.94 K)', E.equivalent_potential_temperature(20, 18, 850), 353.94, 0.15); near('wet bulb (MetPy: 20.38)', E.wet_bulb(32, 15, 993), 20.38, 0.1)
near('moist lapse rate at 20 C, 1000 hPa (tables: 4.3)', E.moist_lapse_rate(20, 1000), 4.3, 0.1); near('moist lapse rate when very cold', E.moist_lapse_rate(-60, 300), 9.7, 0.1)
for z_, p_ in ((0, 1013.25), (5500, 505.07), (11000, 226.32), (20000, 54.75)):
    near(f'standard atmosphere {z_}', E.standard_atmosphere(z_)[1], p_, 0.05)
near('thickness 1000-500 at 0 C', E.thickness(1000, 500, 0), 287.0 * 273.15 / 9.80665 * math.log(2), 1e-6)
P = [1000, 950, 900, 850, 800, 700, 600, 500, 400, 300, 250, 200, 150, 100]; T = [30, 26, 22.5, 20, 17, 9, 1, -9, -21, -37, -47, -56, -58, -56]; Td = [22, 20, 18, 14, 8, 0, -8, -20, -32, -48, -58, -66, -76, -80]
c = E.cape(P, T, Td, virtual=False, step=2.0)
lp = np.log(P)[::-1]; Tenv = lambda p: float(np.interp(math.log(p), lp, T[::-1]))
diff = lambda p: E.parcel(30, 22, 1000, p) - Tenv(p)
grid = np.linspace(1000, 100, 1801); vals = np.array([diff(p) for p in grid]); up = np.where((vals > 0) & (grid < c['lcl']))[0]
i0 = up[0]; i1 = i0 + np.argmax(vals[i0:] < 0) if (vals[i0:] < 0).any() else len(grid) - 1
ind = -287.0 * integrate.trapezoid(vals[i0:i1], np.log(grid[i0:i1])); near('CAPE against an independent integral', c['cape'], ind, 12)
near('LFC', c['lfc'], grid[i0], 3); near('EL', c['el'], grid[i1], 4)
short = E.cape(P[:-2], T[:-2], Td[:-2], virtual=False)      # the parcel is still lighter than the air where this sounding ends
assert short['el'] is None and 0 < short['cape'] < c['cape'], short
near('heat index at 96 F and 65% (NWS table: 121)', E.heat_index(96, 65), 121, 1); near('heat index at 90 F, 70% (NWS table: 105)', E.heat_index(90, 70), 105.9, 1); near('wind chill at 0 F, 15 mph (NWS table: -19)', E.wind_chill(0, 15), -19, 0.6)
# wind and waves
near('f at 45', E.coriolis(45), 1.0313e-4, 1e-8); near('beta at 45', E.beta(45), 1.619e-11, 0.002e-11); near('geostrophic 1 hPa per 100 km at 45', E.geostrophic(0.001, 45), 8.08, 0.01)
G, R_, f_ = 20.0, 500e3, E.coriolis(45); V = E.gradient_wind(20, 500, 45); near('gradient balance, low', V * V / R_ + f_ * V, f_ * G, 1e-9)
V = E.gradient_wind(10, 1000, 45, low=False); near('gradient balance, high', -V * V / 1e6 + f_ * V, f_ * 10, 1e-9)
near('stationary Rossby wave has zero speed', E.rossby_wave_speed(E.beta(45) * (6e6 / 2 / math.pi) ** 2, 6000, 45), 0, 1e-9)
# radiation
w = np.linspace(0.05, 400, 400001); near('Planck integral', math.pi * integrate.trapezoid([E.planck_radiance(float(x), 288) for x in w[::8]], w[::8]), E.blackbody_flux(288), 0.6)
near('no greenhouse', E.planet_temperature(), 254.6, 0.1); near('one layer', E.planet_temperature(layers=1), 302.8, 0.2); near('Sun peak', E.wien_peak(5772), 0.502, 0.001)
near('noon Sun, 40 N, June 21', E.noon_sun(40, 172), 73.44, 0.02); near('day length 40 N, June 21', E.day_length(40, 172), 14.84, 0.05); near('polar day', E.day_length(80, 172), 24, 0)
near('sunlight at 65 N at the June solstice', E.insolation(65, 90), 479, 3); near('sunlight at the equator at an equinox, circular orbit', E.insolation(0, 0, eccentricity=0), 1361 / math.pi, 1e-9)
la = np.linspace(-90, 90, 721); near('global mean sunlight is a quarter', integrate.trapezoid([E.insolation(float(x), 47, eccentricity=0) * math.cos(math.radians(x)) for x in la], np.radians(la)) / 2, 1361 / 4, 0.05)
# radar and plume
near('10 mm/h', E.reflectivity_dbz(10), 39.0, 0.05); near('and back', E.rain_rate(E.reflectivity_dbz(7.7)), 7.7, 1e-9); near('Nyquist, 1000 Hz at 10 cm', E.nyquist(1000, 10), 25, 1e-9); near('range at 1000 Hz', E.max_range(1000), 149.9, 0.01)
sy, sz = E.plume_spread(2000, 'D'); yy = np.linspace(-1500, 1500, 1201); zz = np.linspace(0, 1500, 1201)
C = np.array([[E.plume(100, 5, sy, sz, 60, y, zq) for y in yy[::12]] for zq in zz[::12]]); near('all the plume goes downwind', 5 * integrate.trapezoid(integrate.trapezoid(C, yy[::12], axis=1), zz[::12]), 100, 0.3)
# the sea: UNESCO (1983) check values
for S_, T_, p_, w in ((0, 5, 0, 999.96675), (0, 25, 0, 997.04796), (35, 5, 0, 1027.67547), (35, 25, 0, 1023.34306), (0, 5, 10000, 1044.12802), (35, 5, 10000, 1069.48914), (35, 25, 10000, 1062.53817)):
    near(f'density S={S_} T={T_} p={p_}', E.seawater_density(S_, T_, p_), w, 2e-4)
near('sound, Mackenzie check', E.sound_speed(25, 35, 1000), 1550.744, 0.001)
near('10-s wave in deep water', E.wavelength(10, 5000), 156.08, 0.01); near('shallow limit', E.wave_speed(3600, 4000), math.sqrt(9.80665 * 4000), 0.1); near('group speed deep', E.group_speed(10, 5000), E.wave_speed(10, 5000) / 2, 1e-9); near('group speed shallow', E.group_speed(900, 4000) / E.wave_speed(900, 4000), 1, 0.01)
c = E.carbonate(25, 35, dic=2000, ta=2300); h = 10 ** -c['ph']                  # constants against Dickson and others (2007), S = 35, 25 C
near('log K1', math.log10(c['hco3'] * h / c['co2']), -5.8472, 1e-3); near('log K2', math.log10(c['co3'] * h / c['hco3']), -8.9660, 1e-3); near('ln K0', math.log(c['co2'] / c['pco2']), -3.5617, 1e-3)
near('calcite solubility', math.log10(0.02128 / 40.087 * 35 / 1.80655 * c['co3'] * 1e-6 / c['omega_calcite']), -6.3693, 2e-3); near('aragonite solubility', math.log10(0.02128 / 40.087 * 35 / 1.80655 * c['co3'] * 1e-6 / c['omega_aragonite']), -6.1883, 2e-3)
bt = 0.000232 / 10.811 * 35 / 1.80655; bor = c['ta'] - c['hco3'] - 2 * c['co3'] - (math.exp(-30.434) / h - h) * 1e6; near('ln KB', math.log(bor * 1e-6 * h / (bt - bor * 1e-6)), -19.7964, 2e-3)
for kw in ({'dic': 2000, 'ph': c['ph']}, {'ta': 2300, 'ph': c['ph']}, {'pco2': c['pco2'], 'ta': 2300}, {'pco2': c['pco2'], 'dic': 2000}, {'pco2': c['pco2'], 'ph': c['ph']}):
    q = E.carbonate(25, 35, **kw)
    for k in ('dic', 'ta', 'ph', 'pco2', 'co3'): rel(f'carbonate {sorted(kw)} {k}', q[k], c[k], 1e-6)
# climate
near('doubling', E.co2_forcing(556), 3.708, 0.001); near('pulse at time 0', E.airborne_fraction(0), 1, 1e-9); near('pulse at 100 years', E.airborne_fraction(100), 0.41, 0.01)
a, b = E.two_layer([3.7] * 4000, 1.2); near('two-layer balance', a[-1], 3.7 / 1.2, 1e-3); near('deep catches up', b[-1], a[-1], 2e-3)
o = E.one_layer([3.7] * 400, 1.2, 8.0); near('one-layer balance', o[-1], 3.7 / 1.2, 1e-9)
# statistics
near('t', E.t_critical(10), 2.228139, 1e-5); near('F', E.f_critical(4, 4), stats.f.ppf(0.975, 4, 4), 1e-6)
x = rng.normal(size=50); y = 2 * x + rng.normal(size=50); f = E.linear_fit(list(x), list(y)); l = stats.linregress(x, y); rel('slope', f['slope'], l.slope); rel('slope error', f['s_slope'], l.stderr)
y = [float(v) for v in np.cumsum(rng.normal(size=60))]; m = E.mann_kendall(y); near('tau', m['tau'], stats.kendalltau(range(60), y)[0], 1e-9); rel('Sen', E.sen_slope(list(range(60)), y), stats.theilslopes(y, range(60))[0], 1e-9)
tt = list(range(300)); yy = [math.sin(2 * math.pi * k / 23.0 + 0.4) for k in tt]; near('one sine explains itself', E.periodogram(tt, yy, [23.0])[0], 1, 1e-3)
A = rng.normal(size=(12, 4)); b = rng.normal(size=12); sol = np.linalg.lstsq(A, b, rcond=None)[0]; got = E.least_squares([list(map(float, r)) for r in A], list(map(float, b)))
for i in range(4): near('least squares', got[i], sol[i], 1e-9)
M = rng.normal(size=(5, 5)); M = M + M.T; w = np.linalg.eigvalsh(M); g_ = E.eigen([list(map(float, r)) for r in M])[0]
for i in range(5): near('eigenvalues', g_[i], w[i], 1e-9)
near('rk4', E.rk4(lambda t, y: -0.1 * y, 100.0, 0.0, 20.0, 200)[-1][1], 100 * math.exp(-2), 1e-6)
near('percentile', E.percentile([1, 2, 3, 4, 10], 90), np.percentile([1, 2, 3, 4, 10], 90), 1e-12)
# records
year, ppm = E.data('co2'); near('co2 2025', ppm[year.index(2025)], 427.35, 0); t = E.trend(year[-30:], ppm[-30:]); near('co2 trend of 30 years', t['slope'], 2.2, 0.2)
ye, an = E.data('temperature'); t = E.trend(ye[ye.index(1975):], an[ye.index(1975):]); near('warming since 1975, C per decade', 10 * t['slope'], 0.20, 0.03)
d = E.data('quakes'); n += 1
if max(d[4]) != 9.1 or len(d[0]) < 1200: bad.append('quakes')
k = E._records(); n += 1
if any(len(set(len(c) for c in v['data'])) != 1 for v in k.values()): bad.append('record columns of different length')
E.plot([1, 2], [3, None], title='a'); E.plot([1, 2], [3, 4], new=False); n += 1
if len(E._FIGURES) != 1 or len(E._FIGURES[0]['series']) != 2: bad.append('figures')
doc = [k for k, v in vars(E).items() if callable(v) and not k.startswith('_') and not (v.__doc__ or '').strip()]; n += 1
if doc: bad.append('no docstring: ' + ', '.join(doc))
print(f'{n} checks, {len(bad)} failures')
for b in bad: print('  ' + b)
sys.exit(1 if bad else 0)
