"""The earth module gives the same numbers in the page's Python (Brython) as in CPython.
Runs a set of calls in both and compares; also checks records, pictures and the time the first import takes.
Run after scripts/embed_earth.py and scripts/pyworker.py: python3 tests/earth_browser.py"""
import json, math, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(ROOT, 'src')); sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import earth
from pycheck import run_requests

CALLS = """round_sig(0.012345, 3)|decay_age(0.05, 1.3972e-11)|potassium_argon_age(0.06)|radiocarbon_age(0.31)|age_207_206(0.11)|concordia(2.5e9)
when(0.005)|when(201.3)|when(2600)|isochron([0.1,1.0,2.0],[0.7049,0.7180,0.7332],1.3972e-11)|phi(0.3)|wentworth(0.02)|folk_ward(0.5,1.0,1.3,2.0,2.6,3.0,3.9)
settling_velocity(0.35)|stokes(0.03)|shields(4.0,0.5)|manning(0.035,1.2,0.002,True)|froude(2.1,0.6)|apparent_dip(35,50)|true_dip(20,40)|true_thickness(120,30,10)
three_point((0,0,310),(250,40,280),(90,300,255))|pole(40,60)|intersection(30,50,120,70)|angle_between(20,30,80,10)|rotate_line(35,20,120,10,45)
fold_axis([(20,40),(200,55),(25,60)])|mean_line([(10,20),(20,25),(15,18)])|stereonet(45,30)|stereonet(45,30,'angle')|mohr(90,30,25)|principal(50,20,10)
failure_s1(15,5,32)|byerlee(300)|creep_rate(100,1.1e5,3.5,530,1600)|infinite_slope(5,30,19,4,25,0.5)|distance(12,-70,40,20)|bearing(12,-70,40,20)
plate_velocity(35,140,-63.6,107.4,0.65)|seismic_moment(3000,2.5)|moment_magnitude(3.2e20)|quake_energy(6.5)|locate([(0,0,5.0),(50,0,7.1),(0,60,8.2),(40,45,6.6)])
b_value([5.0,5.1,5.4,5.0,6.2,5.3,5.8,5.1],5.0)|refraction_depth(1.5,4.2,crossover=80)|reflection_coefficient(2.2,2.5,2.6,4.0)|prem(1000)|prem(5200)
normal_gravity(37)|bouguer_anomaly(979800.0,37,250)|gravity_sphere(100,200,80,-500)|flexural_parameter(flexural_rigidity(30))|geotherm(20,65,2.8,1.1,12)|cooling_plate(20,40)
effective_conductivity([10,0.1,2],[3,1,6],'across')|theis(1200,350,0.0002,60,0.5)|well_function(2.5)|hvorslev(0.05,3,0.1,40)|ogata_banks(30,60,0.6,1.5,10)
curve_number_runoff(85,74)|reference_evapotranspiration(30,17,16,2.5,1.4,300)|log_pearson([310,450,220,800,640,390,510,275,980,430],50)|gumbel([31,45,22,80,64,39],20)
risk(50,30)|normal_quantile(0.9)|npv(0.1,[-500,200,250,300])|archie(0.04,12,0.2)|lcl(28,19,980)|equivalent_potential_temperature(28,19,980)|wet_bulb(28,19,980)
moist_lapse_rate(10,850)|parcel(28,19,980,500)|standard_atmosphere(15000)|heat_index(92,60)|wind_chill(5,20)|coriolis(-33)|gradient_wind(25,400,40)
thermal_wind(8,500,45,850,300)|rossby_wave_speed(12,5000,50)|ekman_transport(0.12,30)|planck_radiance(10,280)|day_length(52,300)|insolation(-40,200)
rain_rate(43,300,1.4)|plume_spread(1500,'c')|plume(80,4,110,32,50)|seawater_density(34.7,3.2,4000)|sound_speed(4,34.8,2500)|wavelength(12,30)|group_speed(12,30)
tide(7.3,[('M2',1.2,40),('K1',0.3,110)])|carbonate(18,34.5,dic=2050,ta=2320)|two_layer([1.0,1.5,2.0,2.5],1.1)|airborne_fraction(40)|t_critical(12.4,0.9)|f_critical(5,9)
mann_kendall([3,1,4,1,5,9,2,6,5,3,5])|sen_slope([1,2,3,4,5],[2,1,4,3,6])|percentile([4,1,7,9,3],35)|periodogram([0,1,2,3,4,5,6,7],[0,1,0,-1,0,1,0,-1],[4,3])
least_squares([[1,2],[3,4],[5,6]],[1,2,2.5],0.1)|eigen([[2,1],[1,3]])|brier([0.2,0.9,0.5],[0,1,1])|interpolate(2.5,[1,2,4],[10,20,50])|running_mean([1,2,6,3,4],3)|effective_n([1,2,3,2,1,2,3,2,1])
cape([1000,950,900,850,800,700,600,500,400,300,250,200],[30,26,22.5,20,17,9,1,-9,-21,-37,-47,-56],[22,20,18,14,8,0,-8,-20,-32,-48,-58,-66])
data('co2')[1][-3:]|data('quakes')[0][:2]|data('greenland')[1][:4]|len(data('benthic')[0])|trend(*data('co2'))"""
exprs = [e.strip() for e in CALLS.replace('\n', '|').split('|') if e.strip()]
ns = vars(earth)
want = [eval(e, dict(ns)) for e in exprs]

def flat(v):
    if isinstance(v, dict): return [x for k in sorted(v) for x in flat(v[k])]
    if isinstance(v, (list, tuple)): return [x for q in v for x in flat(q)]
    return [v]

src = 'import json, earth\nfrom earth import *\nfrom earth import _cross\nout = []\n' + ''.join(f'out.append({e})\n' for e in exprs) + 'print(json.dumps(out))\n'
src = src.replace('from earth import *', 'globals().update({k: v for k, v in vars(earth).items() if not k.startswith("__")})')
draw = ("import earth\ny, p = earth.data('co2')\nearth.plot(y, p, title='CO2', ylabel='ppm')\nearth.plot(y, p, kind='points', new=False)\n"
        "d, la, lo, z, m = earth.data('quakes')\nearth.world_map(la[:50], lo[:50], size=m[:50], color=z[:50], title='Quakes')\nearth.about('co2')\nprint(len(earth.records()))\n")
R = run_requests([{'mode': 'run', 'src': src, 'limit': 60000}, {'mode': 'run', 'src': draw, 'limit': 30000}, {'mode': 'run', 'src': 'print(1)', 'limit': 8000},
                  {'mode': 'run', 'src': 'import earth\nhelp(earth.theis)\n', 'limit': 20000}], use_cache=False)
bad = 0
if R[0]['result'] != 'ok':
    print(R[0]['tb'] or R[0]); sys.exit(1)
got = json.loads(R[0]['out'])
n = 0
for e, w, g in zip(exprs, want, got):
    a, b = flat(w), flat(g)
    if len(a) != len(b): bad += 1; print('shape', e, w, g); continue
    for x, y in zip(a, b):
        n += 1
        ok = x == y or (isinstance(x, (int, float)) and isinstance(y, (int, float)) and abs(x - y) <= 1e-9 * max(1e-12, abs(x)) + 1e-300)
        if not ok: bad += 1; print('differs', e, x, y); break
print(f'{len(exprs)} calls, {n} numbers compared, {bad} differences')
print('pictures:', [(f["type"], len(f.get("series", [])) or len(f.get("lat", []))) for f in R[1].get('figs', [])], '| the next run has', len(R[2].get('figs', [])), 'pictures')
print(R[1]['out'][:700]); print('help:', R[3]['out'][:120].replace('\n', ' / '))
print('milliseconds: all calls', R[0].get('ms'), '| draw', R[1].get('ms'))
sys.exit(1 if bad else 0)
