"""Check every pharmacy tool in the built page against the site's Python module: drive each tool's form in a real
browser, read the numbers it shows, and compare them with the same calculation done in CPython with src/pharmacy.py.
usage: python3 tests/tools_test.py [SITE_HTML]"""
import os
import sys, json, math, re, asyncio
sys.path.insert(0, '/home/claude/chemistry/src')
import pharmacy as rx
from playwright.async_api import async_playwright

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/chemistry/site/pharmacy-learning-foundation.html')   # it is opened as a file:// address

# Each case: (tool, inputs, a function of the page's stat tiles -> list of (name, got, want)).
# The tiles are read as {label: numeric value}; `want` comes from the Python module, computed here.
CASES = []


def case(tool, name, inputs, wants):
    CASES.append({'tool': tool, 'name': name, 'inputs': inputs, 'wants': wants})


# ---------- 1. doses and quantities ----------
for per, wt, wtu, ht, freq, days, strength, form, basis, cap in [
    (25, 18.2, 'kg', 108, 3, 10, 250, 'per 5 mL', 'kg', ''),
    (15, 44, 'lb', 120, 4, 7, 125, 'per 5 mL', 'kg', ''),
    (375, 70, 'kg', 170, 1, 21, 500, 'tablet', 'm2', ''),
    (12.5, 92, 'kg', 178, 2, 30, 100, 'per mL', 'kg', 1000),
]:
    kg = rx.lb_to_kg(wt) if wtu == 'lb' else wt
    if basis == 'kg':
        raw = per * kg
    else:
        raw = per * rx.bsa(ht, kg)
    dose = min(raw, cap) if cap != '' else raw
    per_ml = strength / 5 if form == 'per 5 mL' else (strength if form == 'per mL' else None)
    each = dose / per_ml if per_ml is not None else dose / strength
    case('dose', f'dose {per} {basis} {wt}{wtu}',
         {'basis': basis, 'per': per, 'wt': wt, 'wtu': wtu, 'ht': ht, 'freq': freq, 'days': days,
          'strength': strength, 'form': form, 'cap': cap},
         [('dose', dose), ('each dose as', each), ('a day', dose * freq),
          ('to dispense', each * freq * days), ('weight used', kg)])

# ---------- 2. concentration ----------
for pctu, vals in [('percent', 2), ('ratio', 1000), ('mgml', 20), ('ppm', 500)]:
    pct = {'percent': lambda v: v, 'ratio': lambda v: 100 / v, 'mgml': lambda v: v / 10, 'ppm': lambda v: v / 10000}[pctu](vals)
    case('conc', f'convert {pctu} {vals}',
         {'mode': 'convert', 'pctu': pctu, 'pct': vals if pctu == 'percent' else '', 'ratio': vals if pctu == 'ratio' else '',
          'mgml': vals if pctu == 'mgml' else '', 'ppm': vals if pctu == 'ppm' else ''},
         [('percent w/v', pct), ('mg per mL', rx.mg_per_ml(pct)), ('parts per million', rx.percent_to_ppm(pct)),
          ('grams per litre', pct * 10), ('in 100 mL', pct)])

for c1, v1, c2, v2 in [(70, '', 20, 500), (23.4, '', 3, 250), (50, 120, '', 600)]:
    kw = {k: v for k, v in (('c1', c1), ('v1', v1), ('c2', c2), ('v2', v2)) if v != ''}
    out = rx.dilute(**kw)
    C1, V1, C2, V2 = (out if c1 == '' else c1), (out if v1 == '' else v1), (out if c2 == '' else c2), (out if v2 == '' else v2)
    case('conc', f'dilute {c1}/{v1}/{c2}/{v2}',
         {'mode': 'dilute', 'c1': c1, 'v1': v1, 'c2': c2, 'v2': v2},
         [('stock to measure', V1), ('vehicle to add', V2 - V1), ('final volume', V2),
          ('drug in it', C1 * V1 / 100), ('dilution', C1 / C2)])

for high, low, target, total in [(70, 5, 20, 500), (23.4, 0.9, 3, 1000), (95, 70, 80, 240)]:
    ph, pl = rx.alligation(high, low, target)
    ah, al = rx.alligation_amounts(high, low, target, total)
    case('conc', f'alligation {high}/{low}/{target}',
         {'mode': 'alligation', 'high': high, 'low': low, 'target': target, 'total': total},
         [('of the mixture is the stronger', 100 * ph / (ph + pl)), ('is the weaker', 100 * pl / (ph + pl)),
          (f'of the {high:g}', ah), ('total prepared', total)])

# ---------- 3. infusions ----------
for dose, doseu, wt, amt, vol in [(5, 'mcg/kg/min', 76, 400, 250), (2, 'mg/kg/h', 68, 1000, 100), (12, 'units/h', 80, 100, 100)]:
    conc = amt / vol
    per_min = '/min' in doseu
    per_kg = '/kg' in doseu
    mcg = doseu.startswith('mcg')
    d = dose / 1000 if mcg else dose
    rate = rx.rate_for_dose(d, conc, wt if per_kg else None, 'min' if per_min else 'h')
    case('infuse', f'rate {dose} {doseu}',
         {'mode': 'rate', 'dose': dose, 'doseu': doseu, 'wt': wt, 'amt': amt, 'vol': vol},
         [('pump rate', rate), ('bag concentration', conc), ('delivered an hour', d * (wt if per_kg else 1) * (60 if per_min else 1)),
          ('the bag lasts', vol / rate), ('per minute', rate / 60)])

for rate, amt, vol, wt, doseu in [(7.5, 400, 250, 76, 'mcg/kg/min'), (20, 250, 500, 70, 'mg/h')]:
    conc = amt / vol
    per_kg = '/kg' in doseu
    mcg = doseu.startswith('mcg')
    dose_min = rx.dose_for_rate(rate, conc, wt if per_kg else None, 'min')
    case('infuse', f'dose from {rate} mL/h',
         {'mode': 'dose', 'rate': rate, 'amt': amt, 'vol': vol, 'wt': wt, 'doseu': doseu},
         [('dose delivered a minute', dose_min * (1000 if mcg else 1)),
          ('dose delivered an hour', dose_min * 60 * (1000 if mcg else 1)),
          ('bag concentration', conc), ('amount an hour', rate * conc), ('the bag lasts', vol / rate)])

for v, h, df in [(1000, 8, 15), (750, 5, 20), (100, 0.5, 60)]:
    case('infuse', f'drip {v}/{h}/{df}',
         {'mode': 'drip', 'vtotal': v, 'hours': h, 'dropf': df},
         [('pump rate', rx.flow_rate(v, h)), ('drops/min, exact', rx.drip_rate(v, h * 60, df)),
          ('infusion time', h), ('volume', v)])

# ---------- 4. electrolytes ----------
for salt, mw, val, parts, mg, vol in [('nacl', 58.5, 1, 2, 1000, 1000), ('kcl', 74.5, 1, 2, 1500, 500),
                                      ('cacl2', 111, 2, 3, 1000, 100), ('custom', 300.5, 2, 3, 850, 250)]:
    case('elec', f'mEq {salt} {mg} mg',
         {'mode': 'meq', 'salt': salt, 'mw': mw, 'val': val, 'parts': parts, 'mg': mg, 'meq': '', 'vol': vol},
         [('milliequivalents', rx.meq(mg, mw, val)), ('millimoles', rx.mmol(mg, mw)),
          ('milliosmoles', rx.mosmol(mg, mw, parts)), ('concentration', rx.meq(mg, mw, val) / (vol / 1000)),
          ('osmolarity', rx.mosmol(mg, mw, parts) / (vol / 1000))])

for v, g, e in [(30, 0.3, 0.2), (60, 0.6, 0.18), (15, 0.45, 0.23)]:
    case('elec', f'isotonic {v} mL',
         {'mode': 'iso', 'iso': v, 'drugg': g, 'ev': e},
         [('sodium chloride to add', rx.nacl_to_add(v, [(g, e)])), ('NaCl an isotonic', 0.009 * v),
          ('the drug is worth in NaCl', g * e), ('isotonic volume the drug alone makes', rx.isotonic_volume(g, e))])

# ---------- 5. kidney function ----------
for age, sex, wt, wtu, ht, scr, basis in [(68, 'f', 82, 'kg', 163, 1.3, 'tbw'), (35, 'm', 190, 'lb', 180, 0.9, 'tbw'),
                                          (74, 'f', 110, 'kg', 158, 1.6, 'adj'), (52, 'm', 70, 'kg', 175, 1.1, 'ibw')]:
    kg = rx.lb_to_kg(wt) if wtu == 'lb' else wt
    female = sex == 'f'
    ibwv = rx.ibw(ht, female)
    adjv = rx.adjbw(ibwv, kg)
    usew = {'tbw': kg, 'ibw': ibwv, 'adj': adjv}[basis]
    case('kidney', f'crcl {age}{sex} {wt}{wtu}',
         {'age': age, 'sex': sex, 'wt': wt, 'wtu': wtu, 'ht': ht, 'scr': scr, 'basis': basis},
         [('creatinine clearance', rx.crcl(age, usew, scr, female)),
          ('eGFR mL/min/1.73', rx.egfr_ckd_epi_2021(scr, age, female)),
          ('ideal body weight', ibwv), ('adjusted body weight', adjv),
          ('body surface area', rx.bsa(ht, kg)), ('body mass index', rx.bmi(kg, ht))])

# ---------- 6. pharmacokinetics ----------
for route, dose, vd, thalf, tau, tinf, ka, f in [
    ('bolus', 500, 36, 5.33, 8, 1, 1.2, 0.9),
    ('inf', 1000, 45, 5.78, 12, 1, 1.2, 0.9),
    ('cont', 32, 47, 6.3, 12, 1, 1.2, 0.9),
    ('oral', 500, 35, 4.62, 12, 1, 1.35, 0.72),
]:
    k = math.log(2) / thalf
    cl = k * vd
    if route == 'bolus':
        cmax, cmin = rx.ss_bolus(dose, vd, k, tau)
        wants = [('steady-state peak', cmax), ('steady-state trough', cmin), ('after the first dose', dose / vd),
                 ('accumulation factor', rx.accumulation(k, tau)), ('half-life', thalf)]
    elif route == 'inf':
        cmax, cmin = rx.ss_infusion(dose, vd, k, tau, tinf)
        wants = [('steady-state peak', cmax), ('steady-state trough', cmin),
                 ('AUC', rx.auc24_from_levels(cmax, cmin, k, tinf, tau)), ('half-life', thalf), ('clearance', cl)]
    elif route == 'cont':
        wants = [('steady-state concentration', rx.css_infusion(dose, cl)), ('half-life', thalf), ('clearance', cl),
                 ('loading dose for that level', rx.loading_dose(rx.css_infusion(dose, cl), vd))]
    else:
        wants = [('peak concentration', rx.oral_cmax(dose, vd, ka, k, f)), ('time of the peak', rx.oral_tmax(ka, k)),
                 ('AUC', f * dose / cl), ('half-life', thalf)]
    case('pk', f'regimen {route}',
         {'mode': 'regimen', 'route': route, 'dose': dose, 'vd': vd, 'khalf': 'half', 'thalf': thalf,
          'tau': tau, 'tinf': tinf, 'ka': ka, 'f': f},
         wants)

for c1, t1, c2, t2, dose, tinf, tau in [(24.6, 2.0, 7.1, 9.0, 1000, 1.0, 12.0), (31.2, 1.5, 12.4, 8.0, 1250, 1.5, 12.0)]:
    g = rx.levels_to_parameters(c1, t1, c2, t2, dose, tinf, tau)
    case('pk', f'levels {c1}/{c2}',
         {'mode': 'levels', 'c1': c1, 't1': t1, 'c2': c2, 't2': t2, 'dose': dose, 'tinf': tinf, 'tau': tau,
          'khalf': 'half', 'thalf': 5.8},
         [('elimination rate constant', g['k']), ('half-life', math.log(2) / g['k']),
          ('peak at the end of the infusion', g['cmax']), ('trough at the end of the interval', g['cmin']),
          ('volume of distribution', g['vd']), ('clearance', g['cl']),
          ('AUC', rx.auc24_from_levels(g['cmax'], g['cmin'], g['k'], tinf, tau))])

# ---------- 7. statistics ----------
for a, b, c, d in [(18, 94, 31, 79), (15, 85, 25, 75), (40, 160, 30, 170)]:
    t = rx.TwoByTwo(a, b, c, d)
    case('stats', f'trial {a}/{b}/{c}/{d}',
         {'mode': 'trial', 'a': a, 'b': b, 'c': c, 'd': d},
         [('risk with treatment', 100 * t.risk_treated), ('risk in the control group', 100 * t.risk_control),
          ('relative risk', t.rr), ('absolute risk ' + ('reduction' if t.arr > 0 else 'increase'), 100 * abs(t.arr)),
          ('odds ratio', t.odds_ratio),
          ('relative risk ' + ('reduction' if t.arr > 0 else 'increase'), 100 * abs(t.rrr))])

for tp, fp, fn, tn in [(84, 26, 16, 174), (90, 20, 10, 180)]:
    dg = rx.Diagnostic(tp, fp, fn, tn)
    case('stats', f'test {tp}/{fp}/{fn}/{tn}',
         {'mode': 'test', 'a': tp, 'b': fp, 'c': fn, 'd': tn, 'prev': ''},
         [('sensitivity', 100 * dg.sensitivity), ('specificity', 100 * dg.specificity),
          ('positive predictive value', 100 * dg.ppv), ('negative predictive value', 100 * dg.npv),
          ('likelihood ratio, positive', dg.lr_pos), ('likelihood ratio, negative', dg.lr_neg),
          ('accuracy', 100 * dg.accuracy), ('prevalence in this sample', 100 * dg.prevalence)])


READ_TILES = """() => {
  const out = [];
  document.querySelectorAll('#t-out .stat').forEach((s) => {
    const n = s.querySelector('.n'), t = s.querySelector('.t');
    if (n && t) out.push([t.textContent.trim(), n.textContent.trim()]);
  });
  const note = document.querySelector('#t-out .sim-note');
  return {tiles: out, note: note ? note.textContent.trim() : null};
}"""


def parse_number(s):
    s = s.replace('\u2212', '-').replace(',', '')
    m = re.search(r'-?\d+(?:\.\d+)?', s)
    return float(m.group(0)) if m else None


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
        for cs in CASES:
            await page.evaluate("(t) => { location.hash = '#tools-' + t; }", cs['tool'])
            await page.wait_for_function("() => document.querySelector('#t-form')", timeout=30000)
            await page.wait_for_timeout(60)
            # set every field, then fire one change so the tool recomputes
            await page.evaluate("""(inputs) => {
              Object.keys(inputs).forEach((k) => {
                const el = document.querySelector('#t-' + k);
                if (!el) throw new Error('no field t-' + k);
                el.value = String(inputs[k]);
              });
              document.querySelector('#t-form').dispatchEvent(new Event('change', {bubbles: true}));
            }""", cs['inputs'])
            await page.wait_for_timeout(260)
            res = await page.evaluate(READ_TILES)
            tiles = res['tiles']
            if not tiles:
                fails.append(f"{cs['tool']} / {cs['name']}: no results shown" + (f" (note: {res['note']})" if res['note'] else ''))
                continue
            for label, want in cs['wants']:
                checked += 1
                lab = label.lower()
                exact = [v for (t, v) in tiles if t.lower().rstrip(' .') == lab]
                starts = [v for (t, v) in tiles if t.lower().startswith(lab)]
                hit = exact or starts or [v for (t, v) in tiles if lab in t.lower()]
                if len(starts) > 1 and not exact:
                    fails.append(f"{cs['tool']} / {cs['name']}: {label!r} matches several tiles: "
                                 f"{[t for t, _ in tiles if t.lower().startswith(lab)]}")
                    continue
                if not hit:
                    fails.append(f"{cs['tool']} / {cs['name']}: no tile matching {label!r}; tiles: {[t for t, _ in tiles]}")
                    continue
                got = parse_number(hit[0])
                if got is None:
                    fails.append(f"{cs['tool']} / {cs['name']}: tile {label!r} is not a number: {hit[0]!r}")
                    continue
                # the page rounds for display, so allow half a unit of the last digit shown, plus a relative margin
                frac = re.search(r'\.(\d+)', hit[0].replace(',', ''))
                dec = len(frac.group(1)) if frac else 0
                tol = max(0.5000001 * 10 ** -dec, abs(want) * 2e-3, 1e-9)   # half a displayed unit, rounding included
                if abs(got - want) > tol:
                    fails.append(f"{cs['tool']} / {cs['name']}: {label!r} shows {got!r}, Python gives {want!r} (tolerance {tol:.3g})")
        await browser.close()
    print(f'{len(CASES)} tool runs, {checked} values compared with the Python module, {len(fails)} problems')
    for f in fails:
        print(' ', f)
    if errors:
        print(f'{len(errors)} page errors:')
        for e in errors[:10]:
            print('  ', e[:200])
    return 1 if fails or errors else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
