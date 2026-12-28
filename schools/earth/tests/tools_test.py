"""Check every Earth and climate tool in the built page against the site's Python module: drive each tool's form in a real
browser, read the numbers it shows, and compare them with the same calculation done in CPython with src/earth.py. Every
"Copy as Python" program is run too: it must finish, and print or plot something.
Also opens every tool at phone and desktop width and looks for script errors, error messages and sideways overflow.
usage: python3 tests/tools_test.py [SITE_HTML]"""
import os
import sys, json, math, re, asyncio, subprocess
sys.path.insert(0, '/home/claude/earth/src')
import earth
from playwright.async_api import async_playwright

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/earth/site/earth-and-climate-learning-foundation.html')   # it is opened as a file:// address

# Each case: tool, inputs, tile wants [(label start, value)], table wants [(table number, row label start, column, value)],
# text wants [substring of the output]. The wanted values come from the Python module, computed here.
CASES = []


def case(tool, name, inputs, tiles=(), cells=(), texts=()):
    CASES.append({'tool': tool, 'name': name, 'inputs': inputs, 'tiles': list(tiles), 'cells': list(cells), 'texts': list(texts)})


pi, log, sqrt, exp, sin, cos, tan, rad, deg = math.pi, math.log, math.sqrt, math.exp, math.sin, math.cos, math.tan, math.radians, math.degrees

# ---------- time ----------
for age, unit, ma in [(68, 'Ma', 68), (2.5, 'Ga', 2500), (11, 'ka', 0.011), (201.4, 'Ma', 201.4), (4.03, 'Ga', 4030)]:
    case('time', f'{age} {unit}', {'age': age, 'unit': unit}, [("of Earth's history had passed", 100 * (1 - ma / 4567))], [], [earth.when(ma).split(',')[0]])

# ---------- dating ----------
par, dau = [0.52, 1.10, 1.86, 2.75, 3.60, 4.42], [0.70915, 0.71492, 0.72251, 0.73136, 0.73985, 0.74800]
fit = earth.isochron(par, dau, earth.DECAY['Rb87'])
case('dating', 'Rb-Sr isochron', {'mode': 'iso', 'sys': 'Rb87', 'pairs': '\n'.join(f'{a} {b}' for a, b in zip(par, dau))},
     [('million years, age', fit['age'] / 1e6), ('million years, one standard error', fit['s_age'] / 1e6), ('initial', fit['initial'])])
par, dau = [0.105, 0.128, 0.163, 0.197, 0.221], [0.51118, 0.51155, 0.51211, 0.51266, 0.51304]
fit = earth.isochron(par, dau, earth.DECAY['Sm147'])
case('dating', 'Sm-Nd isochron', {'mode': 'iso', 'sys': 'Sm147', 'pairs': '\n'.join(f'{a}, {b}' for a, b in zip(par, dau))}, [('million years, age', fit['age'] / 1e6), ('initial', fit['initial'])])
for r68, r75 in [(0.4570, 11.24), (0.0523, 0.3841)]:
    a, b, c = earth.age_206_238(r68) / 1e6, earth.age_207_235(r75) / 1e6, earth.age_207_206(r75 / (r68 * earth.U238_U235)) / 1e6
    case('dating', f'U-Pb {r68}', {'mode': 'upb', 'r68': r68, 'r75': r75}, [('million years by \u00b2\u2070\u2076Pb/\u00b2\u00b3\u2078U', a), ('million years by \u00b2\u2070\u2077Pb/\u00b2\u00b3\u2075U', b), ('million years by \u00b2\u2070\u2077Pb/\u00b2\u2070\u2076Pb', c)])
case('dating', 'radiocarbon', {'mode': 'c14', 'f14': 0.312}, [('radiocarbon years before 1950', earth.radiocarbon_age(0.312)), ('years with the measured half-life', -log(0.312) * 5700 / log(2))])
case('dating', 'one decay', {'mode': 'one', 'half': 1250, 'left': 40}, [('age, in the unit', 1250 * log(100 / 40) / log(2)), ('half-lives passed', log(100 / 40) / log(2)), ('daughter atoms for each parent', 60 / 40)])

# ---------- structure ----------
for a, b in [((30, 50), (120, 70)), ((345, 22), (212, 64)), ((90, 45), (180, 30))]:
    t, pl = earth.intersection(*a, *b)
    case('stereonet', f'planes {a} {b}', {'planes': f'{a[0]:03d} {a[1]}\n{b[0]:03d} {b[1]}', 'lines': '', 'show': 'planes'}, [('trend of the line where they meet', t), ('its plunge', pl)])
beds = [(10, 40), (15, 35), (200, 50), (205, 60), (30, 20)]
t, pl = earth.fold_axis(beds)[:2]
case('stereonet', 'fold axis', {'planes': '\n'.join(f'{s} {d}' for s, d in beds), 'lines': '100 20', 'show': 'both'}, [('trend of the best fold axis', t), ('its plunge', pl)])
for s1, s3, th, pw, c, phi in [(120, 40, 60, 0, 15, 32), (95, 30, 52, 12, 8, 35), (300, 110, 65, 45, 20, 30)]:
    sn, tau = earth.mohr(s1, s3, th)
    st = earth.coulomb_strength(sn, c, phi, pw)
    N = tan(rad(45 + phi / 2)) ** 2
    pb = (s3 * N + 2 * c * sqrt(N) - s1) / (N - 1)
    case('stress', f'{s1}/{s3} p {pw}', {'s1': s1, 's3': s3, 'th': th, 'pw': pw, 'c': c, 'phi': phi}, [('MPa, effective normal stress', sn - pw), ('MPa, shear stress on the plane', tau), ('strength over shear', st / tau), ('MPa of pore pressure would break it', pb)])
for sl, z, gam, c, phi, m in [(28, 3, 19, 5, 32, 0.5), (35, 2.2, 18, 8, 30, 1), (22, 6, 20.5, 0, 27, 0.3)]:
    FS = lambda mm: earth.infinite_slope(c, phi, gam, z, sl, mm)
    case('slope', f'{sl} deg', {'sl': sl, 'z': z, 'gam': gam, 'c': c, 'phi': phi, 'm': m}, [('factor of safety', FS(m)), ('if it were dry', FS(0)), ('with water to the surface', FS(1))])

# ---------- earthquakes, plates, surveys ----------
st = [(0, 0, 21.3, 27.9), (90, 20, 19.4, 24.7), (30, 95, 22.6, 30.3)]
q = earth.locate([s[:3] for s in st], vp=6.0)
case('quakes', 'three stations', {'mode': 'loc', 'st': '\n'.join(' '.join(map(str, s)) for s in st), 'vp': 6.0, 'vs': 3.5}, [('km east', q['x']), ('seconds, origin time', q['t0']), ('km for each second', 6.0 * 3.5 / 2.5)],
     [(0, str(i + 1), 2, earth.sp_distance(s[3] - s[2], 6.0, 3.5)) for i, s in enumerate(st)])
for L, w, D, mu in [(35, 14, 1.1, 30), (110, 16, 3.4, 33), (4, 3, 0.2, 30)]:
    m0 = earth.seismic_moment(L * w, D, rigidity=mu * 1e9)
    case('quakes', f'magnitude {L} km', {'mode': 'mag', 'len': L, 'wid': w, 'slip': D, 'mu': mu}, [('moment magnitude', earth.moment_magnitude(m0)), ('N\u00b7m, seismic moment', m0), ('joules', earth.quake_energy(earth.moment_magnitude(m0)))])
for la, lo, pa, po, w in [(35.9, -120.4, 48.7, -78.2, -0.749), (-20, -71, 56, -94, 0.72), (0, -20, 62.5, -39.4, 0.31), (28, 84, 24.4, 17.7, 0.51)]:
    v, az = earth.plate_velocity(la, lo, pa, po, w)[:2]
    case('plates', f'{la},{lo}', {'pair': 'own', 'lat': la, 'lon': lo, 'pla': pa, 'plo': po, 'rate': w}, [('mm a year', v), ('toward the', az), ('from the pole of rotation', deg(earth.distance(la, lo, pa, po) / earth.EARTH_RADIUS))])
for v1, v2, h in [(800, 2600, 9), (1500, 4200, 22.5), (400, 1600, 4)]:
    xc, ti = 2 * h * sqrt((v2 + v1) / (v2 - v1)), 2000 * h * sqrt(v2 ** 2 - v1 ** 2) / (v1 * v2)
    ic = math.asin(v1 / v2)
    case('survey', f'{v1}/{v2}', {'mode': 'seis', 'v1': v1, 'v2': v2, 'h': h}, [('m, crossover distance', xc), ('ms, intercept time', ti), ('critical angle', deg(ic)), ('m, nearest refracted arrival', 2 * h * tan(ic))])
for z, r, dr in [(60, 25, -500), (120, 40, 1300)]:
    case('survey', f'sphere {z}', {'mode': 'grav', 'z': z, 'r': r, 'dr': dr}, [('mGal, straight above', earth.gravity_sphere(0, z, r, dr)), ('m to each side', z * sqrt(2 ** (2 / 3) - 1)), ('kg, extra or missing mass', 4 / 3 * pi * r ** 3 * dr)])

# ---------- water ----------
for w, h, S, n, d, tc in [(18, 1.4, 0.0022, 0.035, 16, 0.045), (60, 3.2, 0.0004, 0.028, 0.5, 0.045), (4, 0.3, 0.02, 0.05, 60, 0.04)]:
    R = w * h / (w + 2 * h)
    v = earth.manning(n, R, S)
    tau = earth.bed_shear(R, S)
    case('rivers', f'{w} m wide', {'w': w, 'h': h, 'S': S, 'n': n, 'd': d, 'tc': tc}, [('m/s, mean speed', v), ('m\u00b3/s, discharge', v * w * h), ('Froude number', earth.froude(v, h)), ('Pa, shear on the bed', tau), ('mm, largest grain', 1000 * tau / (tc * 1650 * 9.80665)), ('Shields number', earth.shields(tau, d))])
flows = [212, 148, 390, 175, 96, 268, 520, 133, 187, 241, 305, 118, 164, 432, 226, 199, 141, 287, 350, 158]
for T, n in [(100, 30), (25, 10)]:
    case('floods', f'{T} years', {'q': ' '.join(map(str, flows)), 'T': T, 'n': n}, [('flow, log-Pearson III', earth.log_pearson(flows, T)['q']), ('flow, Gumbel', earth.gumbel(flows, T)), ('chance in any one year', 100 / T), ('chance of at least one', 100 * earth.risk(T, n))])
for Q, T, S, r, t in [(1500, 420, 0.0003, 80, 1), (600, 90, 0.12, 25, 7)]:
    s0 = earth.theis(Q, T, S, r, t)
    case('wells', f'Theis {r} m', {'mode': 'theis', 'Q': Q, 'T': T, 'S': S, 'r': r, 't': t}, [('m of drawdown', s0), ('u', r * r * S / (4 * T * t)), ('W(u)', earth.well_function(r * r * S / (4 * T * t))), ('m more after ten times as long', earth.theis(Q, T, S, r, 10 * t) - s0)])
for K, i, n, x, a, Kd, rb in [(12, 0.004, 0.28, 150, 8, 0.25, 1.8), (35, 0.0015, 0.32, 400, 25, 0, 1.7)]:
    v, R = K * i / n, 1 + rb * Kd / n
    case('plume', f'{x} m', {'K': K, 'i': i, 'n': n, 'x': x, 'a': a, 'Kd': Kd, 'rb': rb, 'hl': ''}, [('m/day, speed of the water', v), ('retardation factor', R), ('years, average arrival', x * R / v / 365.25)])

# ---------- air ----------
for T, Td, p in [(29, 21, 1005), (12, 3, 850), (35, 24.5, 1010)]:
    pl, tl = earth.lcl(T, Td, p)
    case('air', f'{T}/{Td}', {'T': T, 'by': 'Td', 'Td': Td, 'p': p, 'wind': 3}, [('relative humidity', 100 * earth.saturation_vapor_pressure(Td) / earth.saturation_vapor_pressure(T)), ('g/kg, mixing ratio', earth.mixing_ratio(earth.saturation_vapor_pressure(Td), p)), ('wet-bulb temperature', earth.wet_bulb(T, Td, p)), ('m, by the 125 m rule', 125 * (T - Td))],
         [(0, 'Condensation level', 1, pl), (0, 'Potential temperature', 1, earth.potential_temperature(T, p)), (0, 'Saturation mixing ratio', 1, earth.mixing_ratio(earth.saturation_vapor_pressure(T), p))])
P = [1000, 925, 850, 700, 500, 400, 300, 250, 200, 150, 100]
TT = [30, 24, 19, 8, -11, -22, -37, -47, -56, -62, -66]
DD = [22, 20, 15, -2, -26, -38, -52, -60, -68, -76, -82]
c = earth.cape(P, TT, DD)
case('sounding', 'the one filled in', {'s': '\n'.join(f'{a} {b} {d}' for a, b, d in zip(P, TT, DD))}, [('J/kg, CAPE', c['cape']), ('J/kg, CIN', c['cin']), ('hPa, condensation level', c['lcl']), ('hPa, free convection', c['lfc']), ('hPa, equilibrium level', c['el'])])
for dp, L, lat, rho, R, cur, dT, dL in [(8, 500, 45, 1.2, 800, 'low', 12, 1000), (6, 600, -35, 1.15, 1500, 'high', 9, 800)]:
    vg = earth.geostrophic(dp * 100 / (L * 1000), lat, rho)
    case('wind', f'{cur} at {lat}', {'dp': dp, 'L': L, 'lat': lat, 'rho': rho, 'R': R, 'cur': cur, 'dT': dT, 'dL': dL}, [('m/s, geostrophic wind', vg), ('knots', vg / 0.514444), ('m/s, around the', earth.gradient_wind(vg, R, lat, low=cur == 'low')), ('Rossby number', earth.rossby_number(vg, L, lat)), ('m/s more at 500 hPa', earth.thermal_wind(dT, dL, lat, 1000, 500))])
for Q, u, H, s in [(60, 4, 60, 'D'), (25, 2.5, 90, 'F'), (100, 6, 120, 'B')]:
    C = lambda x: 1e6 * earth.plume(Q, u, *earth.plume_spread(x, s), H)
    top = max((C(50 * 1.01 ** k), 50 * 1.01 ** k) for k in range(700))
    case('smoke', f'class {s}', {'Q': Q, 'u': u, 'H': H, 's': s}, [('\u00b5g/m\u00b3, highest at the ground', top[0]), ('\u00b5g/m\u00b3 at 1 km', C(1000)), ('\u00b5g/m\u00b3 at 10 km', C(10000))])
for lat, day in [(40, 80), (65, 172), (-30, 355), (0, 172)]:
    case('sun', f'{lat} day {day}', {'lat': lat, 'day': day, 'e': 0.0167, 'ob': 23.44, 'pe': 283}, [('hours of daylight', earth.day_length(lat, day)), ('height of the Sun at noon', earth.noon_sun(lat, day))],
         [(0, '60\u00b0 N', 1, earth.insolation(60, 90)), (0, 'Equator', 2, earth.insolation(0, 270))])

# ---------- sea and climate ----------
for T, h in [(10, 8), (14, 200), (900, 4000)]:
    L = earth.wavelength(T, h)
    k = 2 * pi / L
    case('waves', f'{T} s in {h} m', {'mode': 'wave', 'per': T, 'h': h}, [('m, wavelength', L), ('m/s, speed of the crests', L / T), ('m/s, speed of the energy', L / T * 0.5 * (1 + 2 * k * h / math.sinh(2 * k * h) if 2 * k * h < 600 else 1))])
case('waves', 'a tide', {'mode': 'tide', 'M2': 1.2, 'S2': 0.4, 'K1': 0.3, 'O1': 0.2, 'pS': 40, 'pK': 120, 'pO': 100}, [('m, largest twice-daily range', 2 * (1.2 + 0.4)), ('m, smallest', 2 * (1.2 - 0.4)), ('form number', 0.5 / 1.6)])
for S, T, dep, pair, kw in [(35, 18, 0, 'tapco2', {'ta': 2300, 'pco2': 425}), (34.7, 2.5, 3000, 'tadic', {'ta': 2360, 'dic': 2280}), (36, 25, 0, 'taph', {'ta': 2380, 'ph': 8.05}), (33, 8, 0, 'dicph', {'dic': 2040, 'ph': 7.9})]:
    c = earth.carbonate(T, S, **kw)
    case('sea', pair, dict({'S': S, 'T': T, 'dep': dep, 'pair': pair}, **{('co2' if k == 'pco2' else k): v for k, v in kw.items()}), [('kg/m\u00b3, density', earth.seawater_density(S, T, dep)), ('pH, total scale', c['ph']), ('\u00b5atm, carbon dioxide', c['pco2']), ('\u00b5mol/kg, total carbon', c['dic']), ('\u00b5mol/kg, alkalinity', c['ta']), ('\u03a9, aragonite', c['omega_aragonite'])],
         [(0, 'CO\u2082, dissolved', 1, c['co2']), (0, 'HCO', 1, c['hco3']), (0, 'CO\u2083', 1, c['co3'])])
for path in ('zero', 'hold', 'stop', 'rate'):
    case('climate', path, {'path': path, 'year': 2070, 'rate': -2, 'sens': 3, 'other': 1.2}, [], [], ['measured (HadCRUT5)'])
yr, an = earth.data('temperature')[:2]
tr = earth.trend(yr, an)
case('records', 'temperature', {'rec': 'temperature', 'col': '', 'from': '', 'to': '', 'win': '11', 'y': ''}, [('deg C above the 1951-1980 average in ten years', 10 * tr['slope']), ('95% range of the trend', 10 * (tr['high'] - tr['slope']))])
yr, ppm = earth.data('co2')[:2]
sel = [(a, b) for a, b in zip(yr, ppm) if 1990 <= a <= 2020]
tr = earth.trend([a for a, _ in sel], [b for _, b in sel])
case('records', 'carbon dioxide 1990-2020', {'rec': 'co2', 'col': '', 'from': 1990, 'to': 2020, 'win': '1', 'y': 2010}, [('ppm in ten years', 10 * tr['slope'])])
case('records', 'earthquakes', {'rec': 'quakes', 'col': '', 'from': '', 'to': '', 'win': '1', 'y': ''}, [], [], [])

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
        await page.evaluate("() => { window.ToEApp.Viz.copyText = (t) => { window.__cp = t; }; }")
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
            else:
                checked += 1
                code = await page.evaluate("() => { window.__cp = ''; document.querySelector('#t-out #t-copy').click(); return window.__cp; }")
                run = subprocess.run([sys.executable, '-c', 'import sys; sys.path.insert(0, "/home/claude/earth/src")\n' + code], capture_output=True, text=True, timeout=120)
                if run.returncode or not (run.stdout.strip() or 'earth.plot(' in code or 'earth.world_map(' in code):
                    fails.append(f"{where}: its Python fails or shows nothing: {(run.stderr.strip().splitlines() or ['no output'])[-1]}")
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
            await page.evaluate("() => { try { localStorage.removeItem('earthlf-tools-v1'); } catch (e) {} }")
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
