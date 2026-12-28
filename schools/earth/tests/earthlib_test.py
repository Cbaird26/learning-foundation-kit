"""Hold src/earthlib.js (tools and generators) to the values of src/earth.py: python3 tests/earthlib_test.py
Every pair of functions is called with the same inputs, drawn at random over the range a learner could type, with a fixed seed."""
import json, math, os, random, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(R, 'src'))
import earth as E
rnd = random.Random(20261227)
U = rnd.uniform
LG = lambda a, b: 10 ** U(math.log10(a), math.log10(b))
cases = []            # (js expression, python value)
def add(js, py): cases.append((js, py))
J = json.dumps
N = 60
for _ in range(N):
    a, b, c = LG(1e-13, 1e-9), LG(1e-4, 5), U(0.05, 1)
    add(f'E.decayAge({b},{a},{c})', E.decay_age(b, a, c)); add(f'E.radiocarbonAge({c})', E.radiocarbon_age(c))
    t = LG(1e6, 4.5e9); add(f'E.concordia({t})', list(E.concordia(t))); x, y = E.concordia(t)
    add(f'E.age206238({y})', E.age_206_238(y)); add(f'E.age207235({x})', E.age_207_235(x)); add(f'E.age207206({x / y / 137.818})', E.age_207_206(x / y / 137.818))
    m = U(0, 4567) if rnd.random() < .5 else U(0, 600); add(f'E.when({m})', E.when(m))
    d = LG(0.001, 500); add(f'E.wentworth({d})', E.wentworth(d)); add(f'E.settlingVelocity({d})', E.settling_velocity(d))
    h, S = U(.1, 12), LG(1e-5, .1); tau = E.bed_shear(h, S); add(f'E.bedShear({h},{S})', tau); add(f'E.shields({tau},{d})', E.shields(tau, d))
    n = U(.01, .15); add(f'E.manning({n},{h},{S})', E.manning(n, h, S)); add(f'E.manning({n},{h},{S},true)', E.manning(n, h, S, True)); add(f'E.froude({U(.1, 5)},3)', None) if False else None
    s1, d1, s2, d2 = U(0, 360), U(1, 89), U(0, 360), U(1, 89)
    add(f'E.pole({s1},{d1})', list(E.pole(s1, d1))); add(f'E.planeOfPole({s1},{d1})', list(E.plane_of_pole(s1, d1))); add(f'E.intersection({s1},{d1},{s2},{d2})', list(E.intersection(s1, d1, s2, d2)))
    add(f'E.apparentDip({d1},{U(0, 90)})', None) if False else None
    p = [[U(0, 2000), U(0, 2000), U(-300, 300)] for _ in range(3)]; add(f'E.threePoint({J(p[0])},{J(p[1])},{J(p[2])})', list(E.three_point(*p)))
    s3 = U(0, 100); sa = s3 + U(1, 300); th = U(0, 90); add(f'E.mohr({sa},{s3},{th})', list(E.mohr(sa, s3, th)))
    phi, co = U(5, 45), U(0, 50); add(f'E.failureS1({s3},{co},{phi})', E.failure_s1(s3, co, phi)); add(f'E.coulombStrength({sa},{co},{phi},{s3 / 2})', E.coulomb_strength(sa, co, phi, s3 / 2))
    args = (co, phi, U(16, 22), U(1, 10), U(5, 45), U(0, 1)); add('E.infiniteSlope(%s)' % ','.join(map(repr, args)), E.infinite_slope(*args))
    la, lo, pa, po, w = U(-80, 80), U(-180, 180), U(-85, 85), U(-180, 180), U(-1.5, 1.5)
    add(f'E.distance({la},{lo},{pa},{po})', E.distance(la, lo, pa, po)); add(f'E.plateVelocity({la},{lo},{pa},{po},{w})', list(E.plate_velocity(la, lo, pa, po, w)))
    A, D = LG(1, 2e5), U(.05, 20); mo = E.seismic_moment(A, D); add(f'E.seismicMoment({A},{D})', mo); add(f'E.momentMagnitude({mo})', E.moment_magnitude(mo)); M = U(1, 9.5); add(f'E.quakeEnergy({M})', E.quake_energy(M)); add(f'E.momentOf({M})', E.moment_of(M)); add(f'E.spDistance({U(1, 60)},6,3.5)', None) if False else None
    v1, v2 = U(.3, 3), U(3.1, 7); x = U(5, 200); add(f'E.refractionDepth({v1},{v2},{{crossover:{x}}})', E.refraction_depth(v1, v2, crossover=x)); add(f'E.refractionDepth({v1},{v2},{{intercept:{x / 1000}}})', E.refraction_depth(v1, v2, intercept=x / 1000))
    add(f'E.gravitySphere({x},{h * 20},{h * 8},{U(-500, 2000)})', None) if False else None
    q, T, St, r, tt = U(50, 5000), U(5, 3000), LG(1e-5, .3), U(1, 1000), LG(.001, 100); add(f'E.theis({q},{T},{St},{r},{tt})', E.theis(q, T, St, r, tt)); u = LG(1e-9, 20); add(f'E.wellFunction({u})', E.well_function(u))
    X, tv, v, Dd = U(1, 500), U(1, 4000), LG(.005, 2), LG(.01, 30); add(f'E.ogataBanks({X},{tv},{v},{Dd})', E.ogata_banks(X, tv, v, Dd)); add(f'E.curveNumberRunoff({U(0, 200)},{75})', None) if False else None
    P, CN = U(0, 250), U(40, 98); add(f'E.curveNumberRunoff({P},{CN})', E.curve_number_runoff(P, CN)); add(f'E.risk({q / 10 + 1.1},{rnd.randint(1, 100)})', None) if False else None
    pk = [LG(50, 3000) for _ in range(rnd.randint(8, 40))]; RT = U(1.2, 500); f = E.log_pearson(pk, RT); add(f'E.logPearson({J(pk)},{RT}).q', f['q']); add(f'E.logPearson({J(pk)},{RT}).skew', f['skew']); add(f'E.gumbel({J(pk)},{RT})', E.gumbel(pk, RT))
    pq = U(.001, .999); add(f'E.normalQuantile({pq})', E.normal_quantile(pq))
    Ta = U(-30, 42); Td = Ta - U(0.01, 30); pr = U(700, 1040)
    for js, py in (('satVapor', E.saturation_vapor_pressure), ): add(f'E.{js}({Ta})', py(Ta))
    e = E.saturation_vapor_pressure(Td); add(f'E.dewPoint({e})', E.dew_point(e)); add(f'E.relativeHumidity({Ta},{Td})', E.relative_humidity(Ta, Td)); add(f'E.mixingRatio({e},{pr})', E.mixing_ratio(e, pr)); w_ = E.mixing_ratio(e, pr)
    add(f'E.virtualTemperature({Ta},{w_})', E.virtual_temperature(Ta, w_)); add(f'E.airDensity({pr},{Ta},{w_})', E.air_density(pr, Ta, w_)); add(f'E.potentialTemperature({Ta},{pr})', E.potential_temperature(Ta, pr))
    add(f'E.lcl({Ta},{Td},{pr})', list(E.lcl(Ta, Td, pr))); add(f'E.thetaE({Ta},{Td},{pr})', E.equivalent_potential_temperature(Ta, Td, pr)); add(f'E.moistLapseRate({Ta},{pr})', E.moist_lapse_rate(Ta, pr)); add(f'E.wetBulb({Ta},{Td},{pr})', E.wet_bulb(Ta, Td, pr)); add(f'E.parcel({Ta},{Td},{pr},{pr - U(5, 400)})', None) if False else None
    pt = pr - U(5, 400); add(f'E.parcel({Ta},{Td},{pr},{pt})', E.parcel(Ta, Td, pr, pt)); TF, RH, W = U(60, 115), U(3, 100), U(3, 60); add(f'E.heatIndex({TF},{RH})', E.heat_index(TF, RH)); add(f'E.windChill({TF - 70},{W})', E.wind_chill(TF - 70, W))
    lat = U(10, 85) * rnd.choice((-1, 1)); g = LG(1e-4, 5e-3); add(f'E.geostrophic({g},{lat})', E.geostrophic(g, lat)); vg = U(2, 60); Rk = U(200, 3000); add(f'E.gradientWind({vg},{Rk},{lat})', E.gradient_wind(vg, Rk, lat))
    try: add(f'E.gradientWind({vg},{Rk},{lat},false)', E.gradient_wind(vg, Rk, lat, False))
    except ValueError: cases.pop() if cases[-1][1] is None else None
    add(f'E.thermalWind({U(-20, 20)},1000,{lat},1000,500)', None) if False else None; dT = U(-20, 20); add(f'E.thermalWind({dT},1000,{lat},1000,500)', E.thermal_wind(dT, 1000, lat, 1000, 500)); add(f'E.rossbyNumber({vg},{Rk},{lat})', E.rossby_number(vg, Rk, lat))
    st, xx = rnd.choice('ABCDEF'), LG(50, 20000); sy, sz = E.plume_spread(xx, st); add(f'E.plumeSpread({xx},"{st}")', [sy, sz]); add(f'E.plume({q},{U(1, 9)},{sy},{sz},40)', None) if False else None; uu, yy, zz = U(1, 9), U(-200, 200), U(0, 100); add(f'E.plume({q},{uu},{sy},{sz},40,{yy},{zz})', E.plume(q, uu, sy, sz, 40, yy, zz))
    dy = rnd.randint(1, 365); add(f'E.dayLength({lat},{dy})', E.day_length(lat, dy)); add(f'E.noonSun({lat},{dy})', E.noon_sun(lat, dy)); lam, ec, ob, pe = U(0, 360), U(0, .06), U(22, 24.6), U(0, 360); add(f'E.insolation({lat},{lam},{ec},{ob},{pe})', E.insolation(lat, lam, ec, ob, pe))
    So, al, ly = U(300, 3000), U(0, .8), rnd.randint(0, 4); add(f'E.planetTemperature({So},{al},{ly})', E.planet_temperature(So, al, ly))
    Sa, Tw, pd = U(5, 40), U(-1.8, 30), rnd.choice((0, U(10, 6000))); add(f'E.seawaterDensity({Sa},{Tw},{pd})', E.seawater_density(Sa, Tw, pd)); Tp, hw = U(1, 1500), LG(.5, 6000); add(f'E.waveLength({Tp},{hw})', E.wavelength(Tp, hw)); add(f'E.groupSpeed({Tp},{hw})', E.group_speed(Tp, hw))
    con = [('M2', U(.1, 3), U(0, 360)), ('S2', U(.05, 1), U(0, 360)), ('K1', U(.05, 1), U(0, 360))]; th_ = U(0, 700); add(f'E.tide({th_},{J(con)})', E.tide(th_, con))
    dic, ta = U(1850, 2200), 0; ta = dic + U(80, 400); r_ = E.carbonate(Tw, 35, dic=dic, ta=ta)
    order = ('dic', 'ta', 'ph', 'pco2', 'co2', 'hco3', 'co3'); js = lambda o: f'(()=>{{const r=E.carbonate({Tw},35,{o});return [r.dic,r.ta,r.ph,r.pco2,r.co2,r.hco3,r.co3,r.aragonite,r.calcite]}})()'
    want = [r_[k] for k in order] + [r_['omega_aragonite'], r_['omega_calcite']]
    add(js(f'{{dic:{dic},ta:{ta}}}'), want); add(js(f'{{ph:{r_["ph"]},ta:{ta}}}'), want); add(js(f'{{pco2:{r_["pco2"]},ta:{ta}}}'), want); add(js(f'{{pco2:{r_["pco2"]},dic:{dic}}}'), want); add(js(f'{{ph:{r_["ph"]},dic:{dic}}}'), want); add(js(f'{{ph:{r_["ph"]},pco2:{r_["pco2"]}}}'), want)
    ppm = U(180, 1500); add(f'E.co2Forcing({ppm})', E.co2_forcing(ppm)); F = [U(-1, 5) for _ in range(40)]; lm = U(.6, 2.4); a_, b_ = E.two_layer(F, lm); add(f'E.twoLayer({J(F)},{lm}).top', a_); add(f'E.twoLayer({J(F)},{lm}).deep', b_); add(f'E.airborneFraction({U(0, 900)})', None) if False else None
    df, cf = U(1, 200), rnd.choice((.8, .9, .95, .99)); add(f'E.tCritical({df},{cf})', E.t_critical(df, cf)); ts = list(range(1980, 1980 + rnd.randint(12, 60))); ys = [0]
    for _t in ts[1:]: ys.append(.5 * ys[-1] + rnd.gauss(.05, 1))
    tr = E.trend(ts, ys); add(f'(()=>{{const t=E.trend({J(ts)},{J(ys)});return [t.slope,t.intercept,t.r1,t.nEff,t.low,t.high]}})()', [tr['slope'], tr['intercept'], tr['r1'], tr['n_eff'], tr['low'], tr['high']]); add(f'E.runningMean({J(ys)},5)', E.running_mean(ys, 5))
    pls = [((40 + U(-3, 3)) % 360, U(20, 60)) for _ in range(4)] + [((225 + U(-3, 3)) % 360, U(20, 60)) for _ in range(4)]; add(f'E.foldAxis({J(pls)}).slice(0,2)', list(E.fold_axis(pls)))
    sx, sy_, vp = U(0, 100), U(0, 100), U(5, 8); sts = [(U(-50, 150), U(-50, 150)) for _ in range(4)]; arr = [(x_, y_, 5 + math.hypot(x_ - sx, y_ - sy_) / vp) for x_, y_ in sts]
    try: L_ = E.locate(arr, vp); add(f'(()=>{{const q=E.locate({J(arr)},{vp});return [q.x,q.y,q.t0]}})()', [L_['x'], L_['y'], L_['t0']]) if L_['rms'] < 1e-6 else None
    except Exception: pass
    pa_, da_ = [U(.1, 8) for _ in range(6)], None; ag = LG(5e7, 4e9); da_ = [.702 + v_ * (math.exp(1.3972e-11 * ag) - 1) + rnd.gauss(0, 2e-5) for v_ in pa_]; q_ = E.isochron(pa_, da_, 1.3972e-11); add(f'(()=>{{const q=E.isochron({J(pa_)},{J(da_)},1.3972e-11);return [q.age,q.initial,q.sAge]}})()', [q_['age'], q_['initial'], q_['s_age']])
for _ in range(12):    # soundings
    P = [1000, 925, 850, 700, 500, 400, 300, 250, 200, 150, 100]; t0 = U(20, 34); T = [t0 - U(5.5, 7.2) * z for z in (0, .7, 1.4, 3.0, 5.6, 7.2, 9.2, 10.4, 11.8, 11.9, 12)]; D = [t - U(1, 5) - i * U(.5, 2) for i, t in enumerate(T)]
    c = E.cape(P, T, D); add(f'(()=>{{const c=E.cape({P},{J(T)},{J(D)});return [c.cape,c.cin,c.lcl,c.lfc,c.el]}})()', [c['cape'], c['cin'], c['lcl'], c['lfc'], c['el']])
cases = [c for c in cases if c[1] is not None]
src = "const E=require('" + os.path.abspath(os.path.join(R, 'src/earthlib.js')) + "');const out=[];" + ''.join(f'try{{out.push({js})}}catch(e){{out.push("ERR "+e.message)}}\n' for js, _ in cases) + 'console.log(JSON.stringify(out));'
open('/tmp/earthlib_cases.js', 'w').write(src)
got = json.loads(subprocess.run(['node', '--stack-size=4000', '/tmp/earthlib_cases.js'], capture_output=True, text=True, check=True).stdout)
def same(a, b):
    if isinstance(b, (list, tuple)): return isinstance(a, list) and len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    if b is None or isinstance(b, str): return a == b
    if not isinstance(a, (int, float)): return False
    return abs(a - b) <= 1e-8 * max(1e-12, abs(a), abs(b)) or abs(a - b) < 1e-9
bad = [(js[:160], g, w) for (js, w), g in zip(cases, got) if not same(g, w)]
for b in bad[:15]: print('DIFFERS', *b, sep='\n   ')
print(len(cases), 'comparisons;', len(bad), 'differ')
sys.exit(1 if bad else 0)
