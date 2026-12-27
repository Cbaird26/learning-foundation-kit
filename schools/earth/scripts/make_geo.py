"""Build src/geo.js: outlines for the maps in lessons, tools and Python pictures.
Land: Natural Earth 1:110m (public domain), clone nvkelso/natural-earth-vector. Plate boundaries: Bird (2003), PB2002, as
converted by Hugo Ahlenius, Nordpil (Open Data Commons Attribution License), clone fraxen/tectonicplates.
Coordinates are tenths of a degree, each line a first point and then steps. Boundaries fall into four kinds: r spreading ridge
or rift, t transform, s subduction (the upper plate is on the right of the direction of the line, where the teeth go) and
c collision or other convergence. Run only to refresh: python3 -I scripts/make_geo.py"""
import json, math

LAND = '/home/claude/nvkelso/natural-earth-vector/geojson/ne_110m_land.geojson'
STEPS = '/home/claude/fraxen/tectonicplates/GeoJSON/PB2002_steps.json'
OUT = '/home/claude/earth/src/geo.js'


def dp(pts, tol):
    """Douglas-Peucker simplification."""
    if len(pts) < 3:
        return pts
    keep, stack = {0, len(pts) - 1}, [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        L = math.hypot(x2 - x1, y2 - y1)
        best, bi = -1, None
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / L if L > 1e-9 else math.hypot(x - x1, y - y1)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep.add(bi)
            stack += [(a, bi), (bi, b)]
    return [pts[i] for i in sorted(keep)]


def pack(pts):
    q = []
    for x, y in pts:
        p = (round(x * 10), round(y * 10))
        if not q or q[-1] != p:
            q.append(p)
    out = [q[0][0], q[0][1]]
    for (a, b), (c, d) in zip(q, q[1:]):
        out += [c - a, d - b]
    return out


land = []
for f in json.load(open(LAND))['features']:
    g = f['geometry']
    for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        land.append(pack(dp([tuple(p[:2]) for p in poly[0]], 0.08)))
KIND = {'OSR': 'r', 'CRB': 'r', 'OTF': 't', 'CTF': 't', 'SUB': 's', 'OCB': 'c', 'CCB': 'c'}
runs, cur = [], None
for f in json.load(open(STEPS))['features']:
    p, g = f['properties'], f['geometry']
    for c in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
        k, b = KIND[p['STEPCLASS']], p['PLATEBOUND']
        side = '\\' if '\\' in b else '/' if '/' in b else '-'
        if k == 's' and side == '-':
            k = 'c'
        a = [tuple(q[:2]) for q in (c[0], c[-1])]
        if cur and cur['k'] == k and cur['b'] == b and math.hypot(cur['pts'][-1][0] - a[0][0], cur['pts'][-1][1] - a[0][1]) < 0.05:
            cur['pts'].append(a[1])
        else:
            cur = {'k': k, 'b': b, 'side': side, 'pts': list(a)}
            runs.append(cur)
lines = {'r': [], 't': [], 's': [], 'c': []}
for r in runs:
    pts = r['pts'][::-1] if r['k'] == 's' and r['side'] == '/' else r['pts']      # now the upper plate is on the right
    q = pack(dp(pts, 0.25 if r['k'] in 'sc' else 0.15))
    if len(q) >= 4:
        lines[r['k']].append(q)
text = ('/* Map outlines. Land: Natural Earth (public domain). Plate boundaries: Peter Bird, PB2002 (2003), converted by Hugo Ahlenius,\n'
        '   Nordpil (Open Data Commons Attribution License). Written by scripts/make_geo.py; do not edit. */\n'
        "(function (root) {\n  'use strict';\n  const LAND = " + json.dumps(land, separators=(',', ':')) + ';\n  const PLATES = ' +
        json.dumps(lines, separators=(',', ':')) + ''';
  const cache = {};
  function open(list) {
    return list.map((a) => { const out = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push([x / 10, y / 10]); } return out; });
  }
  // f: a frame { x, y, w, h, x0, x1, y0, y1 } in longitude and latitude; the outlines are repeated 360 degrees to the east when it needs them
  function shifted(name, list, f) {
    const all = cache[name] || (cache[name] = open(list)), out = [];
    [-360, 0, 360].forEach((s) => all.forEach((p) => {
      let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
      p.forEach((q) => { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); });
      if (b + s < f.x0 || a + s > f.x1 || d < f.y0 || c > f.y1) return;
      out.push(p.map((q) => [f.x + (q[0] + s - f.x0) / (f.x1 - f.x0) * f.w, f.y + (f.y1 - q[1]) / (f.y1 - f.y0) * f.h]));
    }));
    return out;
  }
  root.ToEGeo = {
    land: (f) => shifted('land', LAND, f),
    plates: (kind, f) => shifted('p' + kind, PLATES[kind], f),
    kinds: { r: 'spreading ridge or rift', t: 'transform fault', s: 'subduction zone (teeth on the upper plate)', c: 'collision or other convergence' },
  };
  if (typeof module !== 'undefined') module.exports = root.ToEGeo;
})(typeof window !== 'undefined' ? window : this);
''')
open(OUT, 'w', encoding='utf-8').write(text)
print(len(land), 'land outlines,', sum(len(a) // 2 for a in land), 'points;', {k: (len(v), sum(len(a) // 2 for a in v)) for k, v in lines.items()}, len(text) // 1024, 'KB')
