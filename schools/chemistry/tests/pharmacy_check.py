"""Check src/pharmacy.py against independent calculations: closed forms worked a second way, textbook worked examples
recomputed by hand here, numerical integration, and simulation. Any FAIL line is a real disagreement.
usage: python3 tests/pharmacy_check.py"""
import sys, math
sys.path.insert(0, '/home/claude/chemistry/src')
import pharmacy as rx

fails, checks = [], 0


def eq(name, got, want, tol=1e-9):
    global checks
    checks += 1
    ok = abs(got - want) <= tol * max(1.0, abs(want))
    if not ok:
        fails.append(f'FAIL {name}: got {got!r}, want {want!r}')


def eqv(name, got, want, tol=1e-9):
    for i, (g, w) in enumerate(zip(got, want)):
        eq(f'{name}[{i}]', g, w, tol)


def same(name, got, want):
    global checks
    checks += 1
    if got != want:
        fails.append(f'FAIL {name}: got {got!r}, want {want!r}')


# ---------- units: round trips and known conversions ----------
eq('lb_to_kg(220)', rx.lb_to_kg(220), 100.0)
eq('kg_to_lb round trip', rx.kg_to_lb(rx.lb_to_kg(154)), 154.0)
eq('in_to_cm(70)', rx.in_to_cm(70), 177.8)
eq('f_to_c(98.6)', rx.f_to_c(98.6), 37.0, 1e-12)
eq('c_to_f(37)', rx.c_to_f(37), 98.6, 1e-12)
eq("convert 2 tsp to mL", rx.convert(2, 'tsp', 'mL'), 10.0)
eq("convert 1 gal to mL", rx.convert(1, 'gal', 'mL'), 3785.0)
eq("convert 0.25 g to mg", rx.convert(0.25, 'g', 'mg'), 250.0)
eq("convert 1 gr to mg", rx.convert(1, 'gr', 'mg'), 64.8)
eq("convert 1 fl oz to tbsp", rx.convert(1, 'fl oz', 'tbsp'), 29.57 / 15)
eq("convert 6 ft to in", rx.convert(6, 'ft', 'in'), 72.0, 1e-12)

# ---------- body size and kidney function ----------
# BMI: 70 kg, 170 cm -> 70 / 1.7**2
eq('bmi', rx.bmi(70, 170), 70 / 1.7 ** 2)
# Mosteller: sqrt(170*70/3600); DuBois cross-check against its own formula
eq('bsa mosteller', rx.bsa(170, 70), math.sqrt(170 * 70 / 3600))
eq('bsa dubois', rx.bsa(170, 70, 'dubois'), 0.007184 * 70 ** 0.425 * 170 ** 0.725)
# Devine: a 5'10" (177.8 cm) male -> 50 + 2.3*10 = 73
eq('ibw male 70 in', rx.ibw(177.8, False), 73.0, 1e-9)
eq('ibw female 64 in', rx.ibw(rx.in_to_cm(64), True), 45.5 + 2.3 * 4)
eq('adjbw', rx.adjbw(60, 100), 60 + 0.4 * 40)
# Cockcroft-Gault worked by hand: (140-60)*70/(72*1.0) = 5600/72
eq('crcl male', rx.crcl(60, 70, 1.0, False), 5600 / 72)
eq('crcl female', rx.crcl(60, 70, 1.0, True), 5600 / 72 * 0.85)
# CKD-EPI 2021: a 60-year-old female with SCr 1.0 -> 142 * (1/0.7)**-1.2 * 0.9938**60 * 1.012
eq('egfr female scr1', rx.egfr_ckd_epi_2021(1.0, 60, True),
   142 * (1 / 0.7) ** -1.200 * 0.9938 ** 60 * 1.012)
# below kappa the alpha branch applies
eq('egfr male scr 0.8', rx.egfr_ckd_epi_2021(0.8, 40, False),
   142 * (0.8 / 0.9) ** -0.302 * 0.9938 ** 40)
# Holliday-Segar: 25 kg -> 4*10 + 2*10 + 1*5 = 65 mL/h; per day 100*10+50*10+20*5 = 1600
eq('maintenance_fluid hour', rx.maintenance_fluid(25), 65.0)
eq('maintenance_fluid day', rx.maintenance_fluid(25, 'day'), 1600.0)
eq('maintenance_fluid 8 kg', rx.maintenance_fluid(8), 32.0)

# ---------- doses and quantities ----------
eq('dose_by_weight', rx.dose_by_weight(15, 22), 330.0)
eq('dose_by_weight capped', rx.dose_by_weight(15, 90, 1000), 1000.0)
eq('dose_by_bsa', rx.dose_by_bsa(375, 1.8), 675.0)
eq('days_supply', rx.days_supply(90, 3), 30.0)
eq('quantity_needed', rx.quantity_needed(2, 3, 10), 60.0)

# ---------- concentration and dilution ----------
eq('grams_from_percent', rx.grams_from_percent(5, 500), 25.0)
eq('percent_wv', rx.percent_wv(25, 500), 5.0)
eq('ratio_to_percent 1:1000', rx.ratio_to_percent(1000), 0.1)
eq('percent_to_ratio 0.1%', rx.percent_to_ratio(0.1), 1000.0)
eq('ppm_to_percent', rx.ppm_to_percent(10000), 1.0)
eq('percent_to_ppm', rx.percent_to_ppm(0.05), 500.0)
eq('mg_per_ml 1%', rx.mg_per_ml(1), 10.0)
# C1V1 = C2V2, each unknown in turn, consistent with the others
eq('dilute v1', rx.dilute(c1=20, c2=5, v2=200), 50.0)
eq('dilute c2', rx.dilute(c1=20, v1=50, v2=200), 5.0)
eq('dilute v2', rx.dilute(c1=20, v1=50, c2=5), 200.0)
eq('dilute c1', rx.dilute(v1=50, c2=5, v2=200), 20.0)
# alligation: 20% and 5% to 10% -> 5 parts high, 10 parts low; the mixture must come out at the target
ph, pl = rx.alligation(20, 5, 10)
eq('alligation parts high', ph, 5.0)
eq('alligation parts low', pl, 10.0)
eq('alligation mixes to target', (20 * ph + 5 * pl) / (ph + pl), 10.0)
ah, al = rx.alligation_amounts(70, 5, 20, 600)
eq('alligation_amounts total', ah + al, 600.0)
eq('alligation_amounts strength', (70 * ah + 5 * al) / 600, 20.0)
eq('specific_gravity', rx.specific_gravity(118.6, 100), 1.186)
eq('mass_from_volume', rx.mass_from_volume(100, 1.25), 125.0)
eq('volume_from_mass', rx.volume_from_mass(125, 1.25), 100.0)
# reconstitution: 1 g in 9.6 mL diluent with 0.4 mL powder volume -> 100 mg/mL
eq('reconstituted_concentration', rx.reconstituted_concentration(1000, 9.6, 0.4), 100.0)

# ---------- electrolytes and tonicity ----------
# NaCl MW 58.5, valence 1: 1 g -> 1000/58.5 mEq = 17.09
eq('meq NaCl 1 g', rx.meq(1000, 58.5, 1), 1000 / 58.5)
eq('mg_from_meq round trip', rx.mg_from_meq(rx.meq(1000, 58.5, 1), 58.5, 1), 1000.0)
# CaCl2 MW 111, valence 2: 1 g -> 2000/111 mEq
eq('meq CaCl2', rx.meq(1000, 111, 2), 2000 / 111)
eq('mmol', rx.mmol(585, 58.5), 10.0)
eq('mosmol NaCl', rx.mosmol(585, 58.5, 2), 20.0)
# E value of a drug with MW 300 and i = 1.8: 58.5*1.8/(1.8*300) = 0.195
eq('e_value', rx.e_value(300, 1.8), 58.5 * 1.8 / (1.8 * 300))
# 30 mL with 0.3 g of a drug of E 0.2: 0.009*30 - 0.3*0.2 = 0.27 - 0.06 = 0.21 g
eq('nacl_to_add', rx.nacl_to_add(30, [(0.3, 0.2)]), 0.21, 1e-12)
# isotonic volume: 0.3 g of E 0.2 -> 0.06 g NaCl equivalent -> 0.06/0.009 = 6.67 mL
eq('isotonic_volume', rx.isotonic_volume(0.3, 0.2), 0.3 * 0.2 / 0.009)

# ---------- infusions ----------
eq('flow_rate', rx.flow_rate(1000, 8), 125.0)
eq('drip_rate', rx.drip_rate(1000, 480, 15), 1000 * 15 / 480)
# dopamine 5 mcg/kg/min, 80 kg, 3200 mcg/mL -> 5*80*60/3200 = 7.5 mL/h
eq('rate_for_dose', rx.rate_for_dose(5, 3200, 80, 'min'), 7.5)
eq('dose_for_rate inverse', rx.dose_for_rate(7.5, 3200, 80, 'min'), 5.0)
# an hourly dose: 2 mg/h from 1 mg/mL -> 2 mL/h
eq('rate_for_dose hourly', rx.rate_for_dose(2, 1, None, 'h'), 2.0)
eq('infusion_time', rx.infusion_time(500, 125), 4.0)

# ---------- nutrition ----------
eq('grams_in', rx.grams_in(500, 70), 350.0)
eq('dextrose_kcal', rx.dextrose_kcal(350), 1190.0)
eq('protein_kcal', rx.protein_kcal(85), 340.0)
eq('lipid_kcal', rx.lipid_kcal(250, 2.0), 500.0)
eq('nitrogen', rx.nitrogen(100), 16.0)
eq('npc_n_ratio', rx.npc_n_ratio(1690, 100), 1690 / 16)
# osmolarity: 350 g dextrose, 85 g amino acids, 100 mEq in 2 L
eq('pn_osmolarity', rx.pn_osmolarity(350, 85, 100, 2000), (350 * 5 + 85 * 10 + 100) / 2)

# ---------- pharmacokinetics: closed forms a second way ----------
eq('k_from_levels', rx.k_from_levels(20, 1, 5, 7), math.log(4) / 6)
eq('half_life', rx.half_life(math.log(2) / 8), 8.0)
eq('k_from_half_life', rx.k_from_half_life(8), math.log(2) / 8)
eq('vd_from_c0', rx.vd_from_c0(500, 10), 50.0)
eq('clearance', rx.clearance(0.1, 50), 5.0)
# one compartment: concentration after 2 half-lives is a quarter of C0
p = rx.OneCompartment(500, 50, math.log(2) / 4)
eq('OneCompartment c0', p.c0, 10.0)
eq('OneCompartment 2 half-lives', p.conc(8), 2.5)
eq('OneCompartment t_half', p.t_half, 4.0)
# AUC = dose/CL must equal the integral of the curve (numerically)
def integ(f, a, b, n=200000):
    h = (b - a) / n
    return h * (f(a) / 2 + f(b) / 2 + sum(f(a + i * h) for i in range(1, n)))
eq('OneCompartment auc vs integral', p.auc(), integ(p.conc, 0, 400), 1e-5)
eq('bolus_conc matches class', rx.bolus_conc(500, 50, 0.1, 6), 500 / 50 * math.exp(-0.6))
# an infusion approaches rate/CL; one half-life reaches half of it
k, vd, rate = 0.1, 50, 25
eq('infusion_conc at 1 half-life', rx.infusion_conc(rate, vd, k, math.log(2) / k), rate / (k * vd) / 2)
eq('css_infusion', rx.css_infusion(25, 5), 5.0)
eq('infusion_conc approaches css', rx.infusion_conc(rate, vd, k, 1000), rx.css_infusion(rate, k * vd), 1e-9)
eq('loading_dose', rx.loading_dose(20, 50), 1000.0)
eq('loading_dose with S and F', rx.loading_dose(20, 50, 0.92, 0.8), 1000 / (0.92 * 0.8))
eq('maintenance_rate', rx.maintenance_rate(10, 5), 50.0)
eq('maintenance_dose', rx.maintenance_dose(10, 5, 12), 600.0)
eq('css_avg inverse of maintenance_dose', rx.css_avg(600, 5, 12), 10.0)
# accumulation: dosing every half-life doubles the trough-to-trough accumulation factor
eq('accumulation at tau = t_half', rx.accumulation(math.log(2) / 6, 6), 2.0)
# steady-state bolus peak and trough, checked by summing 400 doses directly
k2, vd2, dose2, tau2 = 0.15, 40, 600, 8
cmax, cmin = rx.ss_bolus(dose2, vd2, k2, tau2)
direct = sum(dose2 / vd2 * math.exp(-k2 * tau2 * n) for n in range(400))
eq('ss_bolus peak vs summed doses', cmax, direct, 1e-9)
eq('ss_bolus trough', cmin, cmax * math.exp(-k2 * tau2))
# steady-state intermittent infusion, checked by superposing 400 past infusions
def inf_superpose(dose, vd, k, tau, tinf, t):
    """Concentration t hours after the start of the newest infusion, summing all earlier ones."""
    r = dose / tinf
    c = 0.0
    # the newest infusion, still running or finished
    if t <= tinf:
        c += r / (k * vd) * (1 - math.exp(-k * t))
    else:
        c += r / (k * vd) * (1 - math.exp(-k * tinf)) * math.exp(-k * (t - tinf))
    for n in range(1, 400):
        te = t + n * tau            # time since that infusion started
        c += r / (k * vd) * (1 - math.exp(-k * tinf)) * math.exp(-k * (te - tinf))
    return c
imax, imin = rx.ss_infusion(1000, 45, 0.12, 12, 1)
eq('ss_infusion peak vs superposition', imax, inf_superpose(1000, 45, 0.12, 12, 1, 1), 1e-9)
eq('ss_infusion trough vs superposition', imin, inf_superpose(1000, 45, 0.12, 12, 1, 12), 1e-9)
# oral: tmax is where the derivative vanishes, and cmax is the curve's maximum
dose3, vd3, ka3, k3, f3 = 500, 35, 1.2, 0.15, 0.8
tm = rx.oral_tmax(ka3, k3)
cm = rx.oral_cmax(dose3, vd3, ka3, k3, f3)
grid = [rx.oral_conc(dose3, vd3, ka3, k3, t / 1000, f3) for t in range(1, 40000)]
eq('oral_cmax is the maximum', cm, max(grid), 1e-6)
eq('oral_tmax is where the max is', tm, (1 + max(range(len(grid)), key=lambda i: grid[i])) / 1000, 2e-3)
eq('oral_conc at time 0 is zero', rx.oral_conc(dose3, vd3, ka3, k3, 0, f3), 0.0, 1e-12)
# oral AUC to infinity is F*dose/CL
eq('oral auc vs F dose / CL',
   integ(lambda t: rx.oral_conc(dose3, vd3, ka3, k3, t, f3), 0, 600, 300000),
   f3 * dose3 / (k3 * vd3), 1e-5)
# trapezoid rules on an exponential: both under- or over-estimate predictably, log-down is exact
ts = [0, 1, 2, 4, 8]
cs = [10 * math.exp(-0.2 * t) for t in ts]
eq('auc_log_trapezoid exact on an exponential', rx.auc_log_trapezoid(ts, cs),
   (10 - cs[-1]) / 0.2, 1e-9)
eq('auc_trapezoid is the plain trapezoid rule', rx.auc_trapezoid(ts, cs),
   sum((ts[i + 1] - ts[i]) * (cs[i] + cs[i + 1]) / 2 for i in range(4)))
eq('auc_extrapolated', rx.auc_extrapolated(cs[-1], 0.2), cs[-1] / 0.2)
eq('bioavailability', rx.bioavailability(80, 500, 100, 250), (80 / 500) / (100 / 250))
# Michaelis-Menten: css and rate invert each other, and two steady states recover Vmax and Km
eq('mm_css inverts mm_rate', rx.mm_rate(rx.mm_css(300, 500, 4), 500, 4), 300.0, 1e-9)
vmax, km = 500.0, 4.0
r1, r2 = 300.0, 400.0
c1, c2 = rx.mm_css(r1, vmax, km), rx.mm_css(r2, vmax, km)
gv, gk = rx.mm_parameters(r1, c1, r2, c2)
eq('mm_parameters recovers Vmax', gv, vmax, 1e-9)
eq('mm_parameters recovers Km', gk, km, 1e-9)
# Sheiner-Tozer: a total phenytoin of 7.5 with albumin 2.0 -> 7.5 / (0.2*2 + 0.1) = 15
eq('albumin_corrected', rx.albumin_corrected(7.5, 2.0), 15.0)
# Sawchuk-Zaske: build levels from known parameters, then recover them
kk, vv, dd, ti, ta = 0.2, 30, 1000, 1.0, 12.0
pk_cmax, pk_cmin = rx.ss_infusion(dd, vv, kk, ta, ti)
t_a, t_b = 2.0, 9.0                      # hours after the start of the infusion
c_a = pk_cmax * math.exp(-kk * (t_a - ti))
c_b = pk_cmax * math.exp(-kk * (t_b - ti))
got = rx.levels_to_parameters(c_a, t_a, c_b, t_b, dd, ti, ta)
eq('levels_to_parameters k', got['k'], kk, 1e-9)
eq('levels_to_parameters cmax', got['cmax'], pk_cmax, 1e-9)
eq('levels_to_parameters cmin', got['cmin'], pk_cmin, 1e-9)
eq('levels_to_parameters vd', got['vd'], vv, 1e-9)
eq('levels_to_parameters cl', got['cl'], kk * vv, 1e-9)
# interval and dose for targets round-trip through ss_infusion
tau_t = rx.interval_for_targets(kk, 30, 7.5, ti)
eq('interval_for_targets', tau_t, math.log(4) / kk + ti)
dose_t = rx.dose_for_peak(30, kk, vv, ti, tau_t)
got_max, got_min = rx.ss_infusion(dose_t, vv, kk, tau_t, ti)
eq('dose_for_peak hits the target peak', got_max, 30.0, 1e-9)
eq('and the target trough follows', got_min, 7.5, 1e-9)
# AUC24 two ways. dose/CL is exact: it matches the integral of the real steady-state curve.
def ss_conc(t, dose, vd, k, tau, tinf, terms=500):
    """Steady-state concentration t hours after the start of an infusion, superposing all earlier infusions."""
    r = dose / tinf
    c = (r / (k * vd) * (1 - math.exp(-k * t)) if t <= tinf
         else r / (k * vd) * (1 - math.exp(-k * tinf)) * math.exp(-k * (t - tinf)))
    for n in range(1, terms):
        te = t + n * tau
        c += r / (k * vd) * (1 - math.exp(-k * tinf)) * math.exp(-k * (te - tinf))
    return c
exact_interval = integ(lambda t: ss_conc(t, dose_t, vv, kk, tau_t, ti), 0, tau_t, 100000)
eq('auc24_from_dose is exact', rx.auc24_from_dose(dose_t * 24 / tau_t, kk * vv),
   exact_interval * 24 / tau_t, 1e-6)
# the clinical trapezoid method approximates the curved infusion phase, so it sits a few tenths of a percent low
trap = rx.auc24_from_levels(got_max, got_min, kk, ti, tau_t)
eq('auc24_from_levels is close to exact', trap, exact_interval * 24 / tau_t, 5e-3)
checks += 1
if not 0 < (exact_interval * 24 / tau_t - trap) / (exact_interval * 24 / tau_t) < 0.01:
    fails.append('FAIL auc24_from_levels should sit slightly below the exact AUC, by under 1%')

# ---------- clinical formulas ----------
eq('corrected_calcium', rx.corrected_calcium(7.6, 2.5), 7.6 + 0.8 * 1.5)
eq('anion_gap', rx.anion_gap(140, 105, 22), 13.0)
eq('anion_gap with K', rx.anion_gap(140, 105, 22, 4), 17.0)
eq('serum_osmolality', rx.serum_osmolality(140, 180, 28), 280 + 10 + 10)
eq('expected_pco2', rx.expected_pco2(12), 26.0)
eq('free_water_deficit', rx.free_water_deficit(70, 154), 0.6 * 70 * (154 / 140 - 1))
eq('qtc_bazett at HR 60 is QT', rx.qtc_bazett(400, 60), 400.0)
eq('qtc_bazett at HR 100', rx.qtc_bazett(400, 100), 400 / math.sqrt(0.6))
eq('insulin_tdd', rx.insulin_tdd(80, 0.5), 40.0)
eq('correction_factor', rx.correction_factor(40), 45.0)
eq('carb_ratio', rx.carb_ratio(50), 10.0)
eq('mme', rx.mme(60, 1.5), 90.0)
eq('equianalgesic no reduction', rx.equianalgesic(90, 30, 20), 60.0)
eq('equianalgesic with 25% reduction', rx.equianalgesic(90, 30, 20, 0.25), 45.0)
same('cyp2d6 poor', rx.cyp2d6_phenotype(0), 'poor metabolizer')
same('cyp2d6 intermediate', rx.cyp2d6_phenotype(1.0), 'intermediate metabolizer')
same('cyp2d6 normal at 1.25', rx.cyp2d6_phenotype(1.25), 'normal metabolizer')
same('cyp2d6 normal at 2.25', rx.cyp2d6_phenotype(2.25), 'normal metabolizer')
same('cyp2d6 ultrarapid', rx.cyp2d6_phenotype(3.0), 'ultrarapid metabolizer')

# ---------- biostatistics ----------
# 15/100 events on treatment, 25/100 on control
t = rx.TwoByTwo(15, 85, 25, 75)
eq('risk_treated', t.risk_treated, 0.15)
eq('risk_control', t.risk_control, 0.25)
eq('rr', t.rr, 0.6)
eq('arr', t.arr, 0.10, 1e-12)
eq('rrr', t.rrr, 0.4, 1e-12)
eq('nnt', t.nnt, 10.0, 1e-9)
eq('odds_ratio', t.odds_ratio, (15 * 75) / (85 * 25))
lo, hi = t.rr_ci()
checks += 1
if not (lo < t.rr < hi):
    fails.append('FAIL rr_ci does not bracket the point estimate')
olo, ohi = t.or_ci()
checks += 1
if not (olo < t.odds_ratio < ohi):
    fails.append('FAIL or_ci does not bracket the point estimate')
# the CI formula itself, recomputed
se = math.sqrt(1 / 15 - 1 / 100 + 1 / 25 - 1 / 100)
eq('rr_ci low', lo, 0.6 * math.exp(-1.96 * se))
# a diagnostic test: sens 90/100, spec 180/200
d = rx.Diagnostic(90, 20, 10, 180)
eq('sensitivity', d.sensitivity, 0.9)
eq('specificity', d.specificity, 180 / 200)
eq('ppv', d.ppv, 90 / 110)
eq('npv', d.npv, 180 / 190)
eq('lr_pos', d.lr_pos, 0.9 / 0.1)
eq('lr_neg', d.lr_neg, 0.1 / 0.9)
eq('accuracy', d.accuracy, 270 / 300)
eq('prevalence', d.prevalence, 100 / 300)
# Bayes: post-test probability from the LR must match the table's own PPV at the table's prevalence
eq('post_test_probability matches PPV', rx.post_test_probability(d.prevalence, d.lr_pos), d.ppv, 1e-12)
eq('nnt rounds up', rx.nnt(0.034), 30)
eq('nnt exact', rx.nnt(0.034, False), 1 / 0.034)
eq('p_from_z(1.96)', rx.p_from_z(1.96), 0.04999579029644087, 1e-9)
eq('p_from_z one-sided is half', rx.p_from_z(1.96, False), rx.p_from_z(1.96) / 2)
eq('p_from_z(0)', rx.p_from_z(0), 1.0, 1e-12)
cl, ch = rx.ci_mean(100, 15, 36)
eq('ci_mean low', cl, 100 - 1.96 * 15 / 6)
eq('ci_mean high', ch, 100 + 1.96 * 15 / 6)
pl2, ph2 = rx.ci_proportion(0.4, 100)
eq('ci_proportion low', pl2, 0.4 - 1.96 * math.sqrt(0.4 * 0.6 / 100))
# chi-square on a table with no association is zero
chi0, p0 = rx.chi_square_2x2(25, 25, 25, 25)
eq('chi_square zero when no association', chi0, 0.0, 1e-12)
eq('p of chi-square zero is 1', p0, 1.0, 1e-12)
chi1, p1 = rx.chi_square_2x2(15, 85, 25, 75)
eq('chi_square 2x2', chi1, 200 * (15 * 75 - 85 * 25) ** 2 / (100 * 100 * 40 * 160))
# the p value of a chi-square with 1 df equals the two-sided p of z = sqrt(chi2)
eq('chi-square p matches z', p1, rx.p_from_z(math.sqrt(chi1)), 1e-12)

# ---------- pharmacoeconomics and business ----------
eq('icer', rx.icer(12000, 8.4, 9000, 8.0), 3000 / 0.4)
eq('present_value', rx.present_value(1000, 0.03, 5), 1000 / 1.03 ** 5)
eq('qalys', rx.qalys([(2, 0.8), (3, 0.6)]), 1.6 + 1.8)
eq('gross_margin', rx.gross_margin(250000, 200000), 0.2)
eq('markup', rx.markup(120, 100), 0.2)
eq('inventory_turnover', rx.inventory_turnover(1200000, 150000), 8.0)
eq('days_of_inventory', rx.days_of_inventory(8), 365 / 8)
eq('break_even_units', rx.break_even_units(60000, 25, 10), 4000.0)
eq('reimbursement', rx.reimbursement(100, 0.17, 1.25), 84.25)
# PDC: three 30-day fills on days 1, 31 and 61 in a 90-day period cover every day
eq('pdc full coverage', rx.pdc([(1, 30), (31, 30), (61, 30)], 1, 90), 1.0)
# an early refill is shifted forward, not double counted: 30 + 30 days from day 1 and day 15 still cover 60 days
eq('pdc shifts early refills', rx.pdc([(1, 30), (15, 30)], 1, 90), 60 / 90)
# a gap: one 30-day fill in a 90-day period
eq('pdc with a gap', rx.pdc([(1, 30)], 1, 90), 30 / 90)
# MPR can exceed 1 where PDC cannot
eq('mpr double counts', rx.mpr([(1, 30), (15, 30)], 90), 60 / 90)
eq('mpr over 1', rx.mpr([(1, 90), (30, 90)], 90), 2.0)

# ---------- physical pharmacy and compounding ----------
# at pH = pKa a weak acid is half ionized, either way round
eq('fraction_ionized at pH = pKa', rx.fraction_ionized(4.5, 4.5), 0.5)
eq('fraction_ionized base at pH = pKa', rx.fraction_ionized(9.0, 9.0, acid=False), 0.5)
# aspirin pKa 3.5 at pH 7.4: 1/(1+10**(3.5-7.4)) -> almost fully ionized
eq('fraction_ionized aspirin', rx.fraction_ionized(3.5, 7.4), 1 / (1 + 10 ** (3.5 - 7.4)))
# the acid and base fractions must sum to 1 for the same molecule treated both ways
eq('ionized + unionized = 1', rx.fraction_ionized(4.5, 6.0) + rx.fraction_ionized(4.5, 6.0, acid=False), 1.0, 1e-12)
eq('henderson_hasselbalch equal parts', rx.henderson_hasselbalch(4.76, 1, 1), 4.76)
eq('henderson_hasselbalch 10:1', rx.henderson_hasselbalch(4.76, 10, 1), 5.76)
eq('buffer_ratio inverts HH', rx.buffer_ratio(4.76, 5.76), 10.0, 1e-9)
# buffer capacity is greatest at pH = pKa, where it is 0.576 * C
eq('buffer_capacity at pKa', rx.buffer_capacity(0.1, 4.76, 4.76), 2.303 * 0.1 / 4, 1e-12)
checks += 1
if not all(rx.buffer_capacity(0.1, 4.76, 4.76) > rx.buffer_capacity(0.1, 4.76, ph)
           for ph in (3.0, 4.0, 5.5, 6.5)):
    fails.append('FAIL buffer_capacity is not greatest at pH = pKa')
eq('zero_order', rx.zero_order(100, 2, 10), 80.0)
eq('zero_order floors at zero', rx.zero_order(100, 2, 100), 0.0)
eq('first_order', rx.first_order(100, math.log(2) / 5, 5), 50.0)
eq('t90_first_order', rx.t90_first_order(0.01), math.log(10 / 9) / 0.01)
# at t90 exactly 90% remains
eq('first_order at t90 leaves 90%', rx.first_order(100, 0.01, rx.t90_first_order(0.01)), 90.0, 1e-9)
eq('t90_zero_order', rx.t90_zero_order(100, 2), 5.0)
eq('zero_order at t90 leaves 90%', rx.zero_order(100, 2, rx.t90_zero_order(100, 2)), 90.0, 1e-12)
# Arrhenius: same temperature gives the same rate; a 10-degree rise raises it
eq('arrhenius_k same temperature', rx.arrhenius_k(0.01, 25, 80000, 25), 0.01)
checks += 1
if not rx.arrhenius_k(0.01, 25, 80000, 35) > 0.01:
    fails.append('FAIL arrhenius_k does not increase with temperature')
# Q10 = 2: ten degrees warmer halves the shelf life
eq('q10_shelf_life', rx.q10_shelf_life(24, 25, 35), 12.0)
eq('q10_shelf_life colder', rx.q10_shelf_life(24, 25, 5), 96.0)
eq('noyes_whitney', rx.noyes_whitney(1e-5, 100, 2, 0.5, 0.01), 1e-5 * 100 * 1.5 / 0.01)
eq('noyes_whitney is zero at saturation', rx.noyes_whitney(1e-5, 100, 2, 2, 0.01), 0.0)
eq('stokes_velocity', rx.stokes_velocity(1e-3, 1.2, 1.0, 0.01), 1e-6 * 0.2 * 981 / 0.18)
eq('hlb_blend', rx.hlb_blend([(4.3, 0.4), (15.0, 0.6)]), 4.3 * 0.4 + 15.0 * 0.6)
# hlb_split and hlb_blend are inverses
fa = rx.hlb_split(10.5, 15.0, 4.3)
eq('hlb_split inverts hlb_blend', rx.hlb_blend([(15.0, fa), (4.3, 1 - fa)]), 10.5, 1e-12)
# a balance with a 6 mg sensitivity requirement and 5% error: 120 mg
eq('minimum_weighable_quantity', rx.minimum_weighable_quantity(6), 120.0)
eq('minimum_weighable_quantity 1%', rx.minimum_weighable_quantity(6, 0.01), 600.0)
# suppositories: 12 at 2 g blank weight with 0.1 g drug of factor 0.8 -> 12*(2 - 0.125) = 22.5 g base
eq('displacement_base', rx.displacement_base(12, 2.0, 0.1, 0.8), 12 * (2 - 0.125))
eq('percent_error', rx.percent_error(126, 120), 5.0)

print(f'{checks} checks, {len(fails)} failures')
for f in fails:
    print(f)
sys.exit(1 if fails else 0)
