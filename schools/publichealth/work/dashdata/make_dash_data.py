"""Invented data for the three dashboards of the Public Health Learning Foundation (#data-county, #data-surveillance,
#data-outbreak). Deterministic: the same seeds always give the same data. Output: dash_data.json (embedded in app_dash.js)."""
import json, math, random

def poisson(rng, lam):
    if lam <= 0: return 0
    if lam > 60:                                   # normal approximation for large means, rounded, never negative
        return max(0, int(round(rng.gauss(lam, math.sqrt(lam)))))
    L, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= rng.random()
        if p <= L: return k
        k += 1

# ---------------- Riverbend County ----------------
AGES = ['0-14', '15-44', '45-64', '65+']
STD = [0.214700, 0.436832, 0.222081, 0.126387]    # the 2000 US standard population in these four age groups
YEARS = [2021, 2022, 2023, 2024, 2025]
HOODS = [  # name, 2023 population, age shares, yearly growth
    ('Northgate', 18200, [0.20, 0.42, 0.25, 0.13], 0.004),
    ('Riverside', 14100, [0.24, 0.50, 0.18, 0.08], 0.012),
    ('Old Mill', 9300, [0.16, 0.34, 0.28, 0.22], -0.006),
    ('Eastview', 16400, [0.22, 0.40, 0.24, 0.14], 0.008),
    ('Hillcrest', 12100, [0.12, 0.26, 0.28, 0.34], 0.002),
    ('Southport', 15200, [0.26, 0.44, 0.20, 0.10], 0.006),
]
MALE_SHARE = [0.512, 0.500, 0.488, 0.440]
MEASURES = {
    # base rate per person-year by age (both sexes), sex multipliers by age (female, male), neighborhood risk, year factors
    'deaths': dict(rate=[25e-5, 130e-5, 650e-5, 4000e-5], sex=[(0.8, 1.2), (0.6, 1.4), (0.75, 1.25), (0.85, 1.18)],
                   hood={'Northgate': 1.0, 'Riverside': 0.95, 'Old Mill': 1.35, 'Eastview': 0.9, 'Hillcrest': 0.85, 'Southport': 1.3},
                   year={2021: 1.12, 2022: 1.03, 2023: 1.0, 2024: 0.98, 2025: 0.97}),
    'asthma': dict(rate=[110e-4, 70e-4, 50e-4, 40e-4], sex=[(0.75, 1.25), (1.3, 0.7), (1.3, 0.7), (1.15, 0.85)],
                   hood={'Northgate': 0.9, 'Riverside': 1.0, 'Old Mill': 1.4, 'Eastview': 0.8, 'Hillcrest': 0.7, 'Southport': 2.0},
                   year={2021: 0.92, 2022: 1.0, 2023: 1.0, 2024: 0.98, 2025: 0.97},
                   special={('Southport', 2023): 0.9, ('Southport', 2024): 0.76, ('Southport', 2025): 0.72}),
    'diabetes': dict(rate=[3e-4, 30e-4, 120e-4, 160e-4], sex=[(0.95, 1.05), (0.87, 1.13), (0.87, 1.13), (0.9, 1.1)],
                     hood={'Northgate': 1.0, 'Riverside': 0.9, 'Old Mill': 1.3, 'Eastview': 1.1, 'Hillcrest': 0.85, 'Southport': 1.25},
                     year={2021: 0.96, 2022: 0.98, 2023: 1.0, 2024: 1.02, 2025: 1.04}),
}

def county():
    rng = random.Random(20251)
    pop = {}   # (hood, year) -> [[female by age], [male by age]]
    for name, p23, shares, g in HOODS:
        for y in YEARS:
            total = p23 * (1 + g) ** (y - 2023)
            f, m = [], []
            for a in range(4):
                n = total * shares[a] * (1 + rng.uniform(-0.01, 0.01))
                mm = round(n * MALE_SHARE[a]); ff = round(n) - mm
                f.append(ff); m.append(mm)
            pop[(name, y)] = [f, m]
    out = {'ages': AGES, 'std': STD, 'years': YEARS, 'hoods': [h[0] for h in HOODS], 'pop': {}, 'events': {}}
    for name, *_ in HOODS:
        out['pop'][name] = [pop[(name, y)] for y in YEARS]
    for key, M in MEASURES.items():
        ev = {}
        for name, *_ in HOODS:
            rows = []
            for y in YEARS:
                fm = []
                for s in range(2):
                    fm.append([poisson(rng, pop[(name, y)][s][a] * M['rate'][a] * M['sex'][a][s] * M['hood'][name] * M['year'][y]
                                       * M.get('special', {}).get((name, y), 1.0)) for a in range(4)])
                rows.append(fm)
            ev[name] = rows
        out['events'][key] = ev
    return out

# ---------------- surveillance: three regions, weekly reports ----------------
def surveillance():
    rng = random.Random(77031)
    regions = ['North', 'Central', 'South']
    years = [2023, 2024, 2025]
    last_week = 48            # the most recent complete-or-not week of 2025
    out = {'regions': regions, 'years': years, 'lastWeek': last_week, 'provisional': 2, 'series': {}}
    # enteric illness: summer peak; an outbreak in Central in 2025 and a past cluster in South in 2024
    base = {'North': 3.0, 'Central': 5.0, 'South': 2.2}
    extra = {('Central', 2025, 31): 5, ('Central', 2025, 32): 13, ('Central', 2025, 33): 9, ('Central', 2025, 34): 3,
             ('South', 2024, 12): 6, ('South', 2024, 13): 3}
    ent = {}
    for r in regions:
        ent[r] = {}
        for y in years:
            wk = []
            for w in range(1, 53):
                if y == 2025 and w > last_week: break
                lam = base[r] * (1 + 0.65 * math.sin(2 * math.pi * (w - 14) / 52)) * (1.04 if y == 2025 else 1.0)
                c = poisson(rng, lam) + extra.get((r, y, w), 0)
                wk.append(c)
            ent[r][str(y)] = wk
    # influenza-like illness emergency visits: winter seasons of different size; the 2025-26 season starts early
    ili_base = {'North': 38, 'Central': 62, 'South': 27}
    def season(w, y):
        # weeks 1-52 of year y: the tail of the season that began the year before, and the start of the next
        tail = {2023: (1.5, 4), 2024: (2.2, 6), 2025: (1.8, 5)}[y]        # height (x baseline), peak week
        head = {2023: (3.0, 52 + 4), 2024: (2.5, 52 + 5), 2025: (3.0, 52 + 0)}[y]
        g = lambda h, pk, sd: h * math.exp(-0.5 * ((w - pk) / sd) ** 2)
        return 1 + g(tail[0], tail[1], 5.0) + g(head[0], head[1], 5.5 if y < 2025 else 5.0)
    ili = {}
    for r in regions:
        ili[r] = {}
        for y in years:
            wk = []
            for w in range(1, 53):
                if y == 2025 and w > last_week: break
                lam = ili_base[r] * season(w, y)
                lam *= math.exp(rng.gauss(0, 0.08))        # extra variation from week to week
                wk.append(poisson(rng, lam))
            ili[r][str(y)] = wk
    # reporting delay: the last two weeks are incomplete
    for series in (ent, ili):
        for r in regions:
            wk = series[r]['2025']
            wk[-2] = int(round(wk[-2] * 0.7)); wk[-1] = int(round(wk[-1] * 0.4))
    out['series'] = {'enteric': ent, 'ili': ili}
    out['population'] = {'North': 214000, 'Central': 338000, 'South': 151000}
    return out

# ---------------- outbreak: a harvest supper ----------------
FOODS = ['Roast turkey', 'Gravy', 'Mashed potatoes', 'Stuffing', 'Green beans', 'Coleslaw', 'Dinner rolls', 'Pumpkin pie']

def fmt_onset(h):
    """hours after the meal began (Saturday 6:00 p.m.) -> 'Sun 4:30 a.m.' (rounded to the half hour)"""
    t = 18 * 60 + int(round(h * 2)) * 30
    day = ['Sat', 'Sun', 'Mon', 'Tue'][t // (24 * 60)]
    mins = t % (24 * 60); hh, mm = divmod(mins, 60)
    ap = 'a.m.' if hh < 12 else 'p.m.'
    h12 = hh % 12 or 12
    return f'{day} {h12}:{mm:02d} {ap}'

def outbreak(seed):
    rng = random.Random(seed)
    people = []
    n = 62
    for i in range(n):
        age = rng.choice([rng.randint(4, 17), rng.randint(18, 44), rng.randint(18, 44), rng.randint(45, 64), rng.randint(45, 64), rng.randint(65, 88), rng.randint(65, 88)])
        sex = 'F' if rng.random() < 0.53 else 'M'
        turkey = rng.random() < 0.84
        gravy = (rng.random() < 0.76) if turkey else (rng.random() < 0.2)
        ate = {
            'Roast turkey': turkey, 'Gravy': gravy,
            'Mashed potatoes': rng.random() < (0.85 if gravy else 0.55),
            'Stuffing': rng.random() < 0.7, 'Green beans': rng.random() < 0.6, 'Coleslaw': rng.random() < 0.45,
            'Dinner rolls': rng.random() < 0.8, 'Pumpkin pie': rng.random() < 0.65,
        }
        # illness: Clostridium perfringens-like, through the gravy
        p_ill = 0.74 if gravy else 0.05
        ill = rng.random() < p_ill
        sym = dict(diarrhea=False, cramps=False, nausea=False, vomiting=False, fever=False)
        onset = None
        if ill:
            onset = round(2 * max(6.0, min(22.0, rng.lognormvariate(math.log(11.0), 0.28)))) / 2   # to the half hour
            sym = dict(diarrhea=rng.random() < 0.96, cramps=rng.random() < 0.85, nausea=rng.random() < 0.25,
                       vomiting=rng.random() < 0.08, fever=rng.random() < 0.05)
            if not sym['diarrhea']:
                sym['cramps'] = True
        people.append(dict(age=age, sex=sex, ate=[ate[f] for f in FOODS], onset=onset, **sym))
    # a few attendees with other illnesses that only the broader case definition picks up
    extras = [(2.0, dict(nausea=True)), (55.0, dict(vomiting=True, nausea=True, fever=True)), (31.0, dict(cramps=True))]
    idx = [k for k, q in enumerate(people) if q['onset'] is None]
    rng.shuffle(idx)
    for (h, s), k in zip(extras, idx[:3]):
        people[k]['onset'] = h
        for key, v in s.items(): people[k][key] = v
    return people

def case(q, broad=False):
    if q['onset'] is None: return False
    if broad: return q['onset'] <= 72 and (q['diarrhea'] or q['cramps'] or q['nausea'] or q['vomiting'])
    return q['diarrhea'] and q['onset'] <= 48

def rr(people, f, broad=False):
    a = sum(1 for q in people if q['ate'][f] and case(q, broad)); n1 = sum(1 for q in people if q['ate'][f])
    c = sum(1 for q in people if not q['ate'][f] and case(q, broad)); n0 = len(people) - n1
    if n1 == 0 or n0 == 0 or c == 0: return a, n1, c, n0, float('inf')
    return a, n1, c, n0, (a / n1) / (c / n0)

def pick_outbreak():
    best = None
    for seed in range(1, 4000):
        P = outbreak(seed)
        cases = sum(case(q) for q in P)
        g = rr(P, 1); t = rr(P, 0)
        others = [rr(P, f)[4] for f in range(2, 8)]
        # stratified turkey RR within gravy strata
        def strat(gv):
            S = [q for q in P if q['ate'][1] == gv]
            a = sum(1 for q in S if q['ate'][0] and case(q)); n1 = sum(1 for q in S if q['ate'][0])
            c = sum(1 for q in S if not q['ate'][0] and case(q)); n0 = len(S) - n1
            return a, n1, c, n0
        s1, s0 = strat(True), strat(False)
        ok = (26 <= cases <= 32 and 6 <= g[4] <= 12 and g[2] >= 2 and 1.8 <= t[4] <= 4 and all(0.6 <= x <= 1.6 for x in others[1:])
              and 1.4 <= others[0] <= 2.6 and s1[3] >= 2 and s0[1] >= 6)
        if ok:
            # within the gravy eaters, turkey should not matter much
            if s1[3] and s1[2] is not None:
                ar1 = s1[0] / s1[1] if s1[1] else 0; ar0 = s1[2] / s1[3] if s1[3] else 0
                if ar0 > 0 and 0.75 <= ar1 / ar0 <= 1.35:
                    return seed, P
    raise SystemExit('no seed found')

if __name__ == '__main__':
    seed, P = pick_outbreak()
    data = {'county': county(), 'surveillance': surveillance(),
            'outbreak': {'seed': seed, 'foods': FOODS, 'people': [dict(q, onsetText=(fmt_onset(q['onset']) if q['onset'] is not None else '')) for q in P]}}
    json.dump(data, open('/home/claude/publichealth/work/dashdata/dash_data.json', 'w'), separators=(',', ':'))
    print('outbreak seed', seed)
    for f in range(8):
        a, n1, c, n0, r = rr(P, f); print(f'{FOODS[f]:16s} ate {a}/{n1} = {a/n1:.2f}  not {c}/{n0} = {c/n0 if n0 else 0:.2f}  RR {r:.2f}')
    print('cases', sum(case(q) for q in P), 'broad', sum(case(q, True) for q in P))
    print('onsets', sorted(round(q['onset'], 1) for q in P if case(q)))
