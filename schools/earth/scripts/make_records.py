"""Build src/records.json: the real records the school's `earth` module carries, from public repositories cloned beside
the workspace. Every record keeps its publisher, its base period or reference, and the terms it is shared under.
Run only to refresh the data (python3 -I scripts/make_records.py), then scripts/pyworker.py.

Clones used (git clone --depth 1), each read as data only:
  datasets/co2-ppm, global-temp, sea-level-rise, sea-ice-extent, ocean-heat-content, glacier-mass-balance, snow-cover,
  earthquakes, atlantic-hurricanes                              under /home/claude/datasets/
  LinkedEarth/Pyleoclim_util (pyleoclim/data)                   under /home/claude/LinkedEarth/
"""
import csv, io, json, math, subprocess

DS = '/home/claude/datasets'
PY = '/home/claude/LinkedEarth/Pyleoclim_util/pyleoclim/data'
OUT = '/home/claude/earth/src/records.json'
READ = 'December 27, 2026'


def rows(path, skip=0):
    txt = open(path, encoding='utf-8-sig', newline='').read().replace('\r\n', '\n').replace('\r', '\n')
    return list(csv.DictReader(io.StringIO('\n'.join(txt.split('\n')[skip:]))))


def num(s, nd=None):
    s = (s or '').strip()
    if s in ('', 'NaN', 'nan', 'NA'):
        return None
    v = float(s)
    if nd is not None:
        v = round(v, nd)
    return int(v) if v == int(v) and (nd == 0 or nd is None and '.' not in s) else v


def binned(pairs, width, start, stop, nd):
    """Means of each column over bins [k*width - width/2, k*width + width/2), centered on multiples of width."""
    acc = {}
    for t, *vals in pairs:
        k = round((t - start) / width)
        if t < start - width / 2 or t > stop + width / 2:
            continue
        a = acc.setdefault(k, [[] for _ in vals])
        for q, v in zip(a, vals):
            if v is not None and not math.isnan(v):
                q.append(v)
    out = []
    for k in sorted(acc):
        t = round(start + k * width, 6)
        out.append([int(t) if t == int(t) else t] + [round(sum(q) / len(q), nd) if q else None for q in acc[k]])
    return out


REC = {}


def add(name, title, columns, units, data, source, terms, note=''):
    assert all(len(r) == len(columns) for r in data), name
    REC[name] = {'title': title, 'columns': columns, 'units': units, 'source': source, 'terms': terms, 'note': note,
                 'read': READ, 'data': [[r[i] for r in data] for i in range(len(columns))]}


# ---------- carbon dioxide ----------
NOAA = 'NOAA Global Monitoring Laboratory, Boulder, Colorado (gml.noaa.gov/ccgg/trends)'
r = rows(f'{DS}/co2-ppm/data/co2-annmean-mlo.csv')
add('co2', 'Carbon dioxide at Mauna Loa, Hawaii, annual means', ['year', 'ppm'], ['', 'ppm'],
    [[int(x['Year']), num(x['Mean'], 2)] for x in r], NOAA + '; Scripps Institution of Oceanography to April 1974', 'public domain')
r = rows(f'{DS}/co2-ppm/data/co2-mm-mlo.csv')
add('co2_monthly', 'Carbon dioxide at Mauna Loa, Hawaii, monthly means', ['year', 'month', 'ppm'], ['', '', 'ppm'],
    [[int(x['Date'][:4]), int(x['Date'][5:7]), num(x['Average'], 2)] for x in r],
    NOAA + '; Scripps Institution of Oceanography to April 1974', 'public domain',
    'NOAA filled a few missing months by interpolation. From December 2022 to July 4, 2023 the air was sampled at nearby Maunakea, after lava cut the road.')
r = rows(f'{DS}/co2-ppm/data/co2-annmean-gl.csv')
add('co2_global', 'Carbon dioxide, average of the marine surface of the whole world, annual means', ['year', 'ppm'], ['', 'ppm'],
    [[int(x['Year']), num(x['Mean'], 2)] for x in r], NOAA, 'public domain')

# ---------- temperature ----------
a = rows(f'{DS}/global-temp/data/annual.csv')
GISS = 'NASA Goddard Institute for Space Studies, GISTEMP v4 (data.giss.nasa.gov/gistemp)'
HAD = ('Met Office Hadley Centre and Climatic Research Unit, HadCRUT.5.2.0.0 (metoffice.gov.uk/hadobs/hadcrut5). '
       'HadCRUT.5.2.0.0 data were obtained from http://www.metoffice.gov.uk/hadobs/hadcrut5 and are (c) British Crown Copyright, Met Office')
add('temperature', 'Global surface temperature anomaly, NASA, annual means', ['year', 'anomaly'], ['', 'deg C above the 1951-1980 average'],
    [[int(x['Year']), num(x['Mean'], 3)] for x in a if x['Source'] == 'GISTEMP'], GISS, 'public domain',
    'Base period 1951-1980. The zero is not a pre-industrial level.')
add('temperature_hadcrut', 'Global surface temperature anomaly, HadCRUT5, annual means', ['year', 'anomaly'], ['', 'deg C above the 1961-1990 average'],
    [[int(x['Year']), num(x['Mean'], 3)] for x in a if x['Source'] == 'GCAG'], HAD, 'Open Government Licence v3.0',
    'Base period 1961-1990. Do not subtract it from the NASA series: the zeros differ.')
m = rows(f'{DS}/global-temp/data/monthly.csv')
add('temperature_monthly', 'Global surface temperature anomaly, NASA, monthly means', ['year', 'month', 'anomaly'], ['', '', 'deg C above the 1951-1980 average for the month'],
    sorted([int(x['Year'][:4]), int(x['Year'][5:7]), num(x['Mean'], 2)] for x in m if x['Source'] == 'GISTEMP'), GISS, 'public domain', 'Base period 1951-1980.')

# ---------- sea level ----------
r = rows(f'{DS}/sea-level-rise/data/CSIRO_Recons_gmsl_yr_2019.csv')
add('sea_level', 'Global mean sea level from tide gauges, annual means', ['year', 'mm', 'uncertainty'], ['', 'mm', 'mm (one standard error)'],
    [[int(float(x['Time'])), num(x['GMSL'], 1), num(x['GMSL uncertainty'], 1)] for x in r],
    'Church and White (2011), updated by CSIRO, Australia', 'free with credit', 'The zero is arbitrary: use differences.')
r = rows(f'{DS}/sea-level-rise/data/satellite-gmsl-annual.csv')
add('sea_level_satellite', 'Global mean sea level from satellite altimeters, annual means', ['year', 'mm'], ['', 'mm'],
    [[int(x['year']), num(x['gmsl_mm'], 1)] for x in r], 'NOAA Laboratory for Satellite Altimetry', 'public domain',
    'The zero is arbitrary and differs from the tide-gauge series: use differences.')

# ---------- sea ice, snow, glaciers ----------
r = rows(f'{DS}/sea-ice-extent/data/annual-extremes.csv')
NSIDC = 'National Snow and Ice Data Center, Sea Ice Index, version 4 (nsidc.org/data/g02135)'
for h, nm in (('north', 'Arctic'), ('south', 'Antarctic')):
    add(f'sea_ice_{h}', f'{nm} sea ice extent, smallest and largest five-day mean of each year', ['year', 'minimum', 'maximum'],
        ['', 'million km2', 'million km2'], [[int(x['year']), num(x['min_extent_mkm2'], 3), num(x['max_extent_mkm2'], 3)] for x in r if x['hemisphere'] == h],
        NSIDC, 'free with credit', 'Extent counts every cell with at least 15% ice.')
r = rows(f'{DS}/snow-cover/data/january-june.csv')
add('snow', 'Northern Hemisphere snow cover in January and June', ['year', 'january', 'june'], ['', 'million km2', 'million km2'],
    [[int(x['year'])] + [None if num(x[k]) is None else round(float(x[k]) / 1e6, 2) for k in ('january_km2', 'june_km2')] for x in r],
    'Rutgers University Global Snow Lab; Robinson, Estilow and NOAA CDR Program (2012), doi:10.7289/V5N014G9', 'free with credit',
    'June falls faster here than in some other snow records: the direction is well established, the exact size less so.')
r = rows(f'{DS}/glacier-mass-balance/data/reference-glaciers-annual.csv')
add('glaciers', 'Mass balance of the World Glacier Monitoring Service reference glaciers', ['year', 'balance', 'cumulative'],
    ['', 'm of water in the year', 'm of water since 1956'], [[int(x['year']), num(x['mean_annual_balance_m_we'], 3), num(x['cumulative_balance_m_we'], 2)] for x in r],
    'World Glacier Monitoring Service (2026), Fluctuations of Glaciers Database, doi:10.5904/wgms-fog-2026-02-10', 'free with credit',
    'About 60 glaciers with long records, averaged by region: a sample, not all the ice in the world.')

# ---------- ocean heat ----------
NCEI = 'NOAA National Centers for Environmental Information, Global Ocean Heat and Salt Content'
r = [x for x in rows(f'{DS}/ocean-heat-content/data/ocean-heat-content-annual.csv') if x['region'] == 'World Ocean' and x['depth'] == '0-700 m']
add('ocean_heat_700', 'Heat content anomaly of the upper 700 m of the world ocean, annual means', ['year', 'heat', 'error'], ['', '10^22 J', '10^22 J (one standard error)'],
    [[int(x['year']), num(x['heat_content_anomaly'], 2), num(x['standard_error'], 2)] for x in r], NCEI, 'public domain', 'Relative to 1955-2006.')
r = [x for x in rows(f'{DS}/ocean-heat-content/data/ocean-heat-content-pentadal.csv') if x['region'] == 'World Ocean' and x['depth'] == '0-2000 m']
add('ocean_heat_2000', 'Heat content anomaly of the upper 2,000 m of the world ocean, five-year means', ['year', 'heat', 'error'], ['middle year of the five', '10^22 J', '10^22 J (one standard error)'],
    [[(int(x['period_start']) + int(x['period_end'])) // 2, num(x['heat_content_anomaly'], 2), num(x['standard_error'], 2)] for x in r], NCEI, 'public domain', 'Relative to 1955-2006. Few deep measurements before the Argo floats of the 2000s.')

# ---------- El Nino, hurricanes ----------
o = rows(f'{PY}/oni.csv')
add('enso', 'Oceanic Nino Index: sea surface temperature anomaly of the Nino 3.4 region, three-month running means', ['year', 'month', 'oni'], ['', 'middle month', 'deg C'],
    [[int(x['YEAR']), int(x['MON/MMM']), num(x['ONI'], 2)] for x in o if int(x['YEAR']) >= 1950 and num(x['ONI']) is not None],
    'NOAA Climate Prediction Center index, from the HadISST and OI sea surface temperature series, by way of the Pyleoclim project', 'public domain',
    'El Nino: +0.5 or more for five months in a row; La Nina: -0.5 or less. This copy ends in early 2022 and leaves out the strong El Nino of 2023-24 and the record one of 2026.')

# ---------- earthquakes ----------
q = rows(f'{DS}/earthquakes/data/earthquakes.csv')
USGS = 'U.S. Geological Survey, ANSS Comprehensive Earthquake Catalog'
big = [x for x in q if int(x['year']) >= 2000 and float(x['magnitude_rounded']) >= 6.5]
big.sort(key=lambda x: x['time'])
add('quakes', 'Earthquakes of magnitude 6.5 and more since January 2000', ['date', 'lat', 'lon', 'depth', 'magnitude'], ['', 'deg N', 'deg E', 'km', ''],
    [[x['date'], num(x['latitude'], 2), num(x['longitude'], 2), num(x['depth_km'], 0), num(x['magnitude_rounded'], 1)] for x in big],
    USGS + ', by way of the DataHub compilation', 'public domain (USGS); the compilation is CC BY-SA 4.0', 'Aftershocks are included. Magnitudes are mostly moment magnitudes.')
r = rows(f'{DS}/earthquakes/data/earthquakes-per-year.csv')
add('quakes_per_year', 'Number of earthquakes in the world each year', ['year', 'm6', 'm7', 'm8'], ['', 'magnitude 6 and more', 'magnitude 7 and more', 'magnitude 8 and more'],
    [[int(x['year']), int(x['magnitude_6_plus']), int(x['magnitude_7_plus']), int(x['magnitude_8_plus'])] for x in r if x['complete_year'] == 'true'],
    USGS + ' and, before the 1970s, the ISC-GEM catalogue (c) International Seismological Centre and GEM Foundation', 'CC BY-SA 4.0',
    'Counts of magnitude 6 rise before the 1970s because more seismographs were built, not because more earthquakes happened. Use the magnitude 7 counts for trends.')
r = rows(f'{DS}/atlantic-hurricanes/data/seasons.csv')
add('hurricanes', 'Atlantic hurricane seasons', ['year', 'named', 'hurricanes', 'major', 'ace'], ['', 'named storms', 'hurricanes', 'category 3 or more', 'accumulated cyclone energy, 10^4 kt^2'],
    [[int(x['year']), int(x['named_storms']), int(x['hurricanes']), int(x['major_hurricanes']), num(x['ace'], 1)] for x in r],
    'NOAA National Hurricane Center, HURDAT2', 'public domain', 'Storms far from land were often missed before satellites (about 1966): compare counts over time with care.')

# ---------- past climates ----------
c = rows(f'{PY}/EPICA_Dome_C_CO2.csv', skip=13)
ak, ck = list(c[0])[:2]
add('icecore_co2', 'Carbon dioxide in Antarctic ice, 1,000-year means', ['age', 'ppm'], ['thousand years before 1950', 'ppm'],
    binned([(float(x[ak]), float(x[ck])) for x in c if x[ak] and x[ck]], 1, 0, 805, 1),
    'Bereiter and others (2015), Geophysical Research Letters 42, 542-549 (NOAA Paleoclimatology)', 'free with credit',
    'Means of the published measurements in bins of 1,000 years, made for this school. A bin with no sample is left out.')
d = rows(f'{PY}/edc3deuttemp2007.csv')
add('icecore_temperature', 'Deuterium and temperature from the EPICA Dome C ice core, Antarctica, 1,000-year means', ['age', 'deuterium', 'temperature'],
    ['thousand years before 1950', 'per mil', 'deg C relative to the last 1,000 years'],
    binned([(float(x['Age']) / 1000, float(x['Deuterium']) if x['Deuterium'].strip() else None, float(x['Temperature']) if x['Temperature'].strip() else None) for x in d if x['Age'].strip()], 1, 0, 802, 2),
    'Jouzel and others (2007), Science 317, 793-797 (NOAA Paleoclimatology)', 'free with credit', 'Means in bins of 1,000 years, made for this school. Temperature at the site, estimated from deuterium.')
g = rows(f'{PY}/GISP2_d18O.csv')
assert list(g[0]) == ['Depth [m]', 'd18O [permil]', 'Age [yr BP]'], list(g[0])      # the age is the third column, not the first
add('greenland', 'Oxygen isotopes of the GISP2 ice core, Greenland, 200-year means', ['age', 'd18o'], ['thousand years before 1950', 'per mil'],
    binned([(float(x['Age [yr BP]']) / 1000, float(x['d18O [permil]'])) for x in g if x['Age [yr BP]'].strip() and x['d18O [permil]'].strip()], 0.2, 0, 60, 2),
    'Grootes and others (1993); Stuiver, Grootes and Braziunas (1995) (NOAA Paleoclimatology)', 'free with credit',
    'Means in bins of 200 years, made for this school. Higher values mean a warmer site.')
l = rows(f'{PY}/LR04.csv', skip=4)
lk = list(l[0])
add('benthic', 'Oxygen isotopes of deep-sea foraminifera, the LR04 stack of 57 records', ['age', 'd18o'], ['thousand years before present', 'per mil'],
    [[num(x[lk[0]]), num(x[lk[1]], 2)] for x in l if x[lk[0]].strip()], 'Lisiecki and Raymo (2005), Paleoceanography 20, PA1003', 'free with credit',
    'Higher values mean more ice on land, colder deep water, or both. The step is 1,000 years to 600, 2,000 to 1,500, 2,500 to 3,000 and 5,000 beyond.')
z = rows(f'{PY}/cenogrid.csv')
zk = list(z[0])
tc = [k for k in zk if 'uned time' in k][0]
oc = [k for k in zk if '18O' in k][-1]
cc = [k for k in zk if '13C' in k][-1]
add('cenozoic', 'Oxygen and carbon isotopes of deep-sea foraminifera since the end of the Cretaceous, 100,000-year means', ['age', 'd18o', 'd13c'], ['million years', 'per mil', 'per mil'],
    binned([(float(x[tc]), float(x[oc]) if x[oc].strip() else None, float(x[cc]) if x[cc].strip() else None) for x in z if x[tc].strip()], 0.1, 0, 67.1, 2),
    'Westerhold and others (2020), Science 369, 1383-1387, CENOGRID (doi:10.1594/PANGAEA.917660)', 'CC BY 4.0', 'Means in bins of 100,000 years, made for this school.')

if __name__ == '__main__':
    json.dump(REC, open(OUT, 'w', encoding='utf-8'), ensure_ascii=True, separators=(',', ':'))
    for n, v in REC.items():
        print(f"{n:22s} {len(v['data'][0]):5d} rows  {v['data'][0][0]} .. {v['data'][0][-1]}  last {[c[-1] for c in v['data'][1:]]}  {len(json.dumps(v)) // 1024} KB")
