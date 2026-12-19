(function (root) {
  'use strict';

  /* Architecture Learning Foundation: fresh ARE-style problems for Structures I (C7), Environmental systems I (C10),
     Environmental systems II (C12) and Codes, life safety and accessibility (C14). Every number is computed in code,
     and every person, firm, project and site is invented for practice.
     ToEGen.make('C7-05', seed) returns an item in the shape graded by ToEChecker.grade (num, table, mc or hotspot).
     Conventions (the same as the courses' own items): U.S. customary units; loads act downward; sagging moments are
     positive; truss tension is positive; R-values include the air films given in the prompt; the sun by solar time with
     Cooper's declination; code values are given in the prompt as the values to use, never stated as facts.
     Money in text is written with an escaped dollar sign (\$) so that it is not read as math.
     This file is built by scripts/build_generators.py from src/gen/head.js, the part files and src/gen/tail.js.
     A generator attaches non-enumerable test metadata as `$m`; make() hides it as `item.meta`. */
  const G = {};                                   // lesson id -> generator(r) -> item
  const RETRY = { retry: true };
  function again() { throw RETRY; }               // reject this draw; make() redraws

  // ---------- seeded random numbers ----------
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeR(seed) {
    const rand = mulberry32(Math.imul((seed >>> 0) ^ 0x5bd1e995, 0x9E3779B1));
    rand(); rand();
    return {
      rand: rand,
      int: function (a, b) { return a + Math.floor(rand() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(rand() * arr.length)]; },
      shuffle: function (arr) {
        const o = arr.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; }
        return o;
      },
      // a value from lo to hi in steps of step (inclusive): r.step(8, 24, 2) is one of 8, 10, ..., 24
      step: function (lo, hi, st) { const n = Math.round((hi - lo) / st); return Math.round((lo + st * Math.floor(rand() * (n + 1))) * 1e9) / 1e9; },
    };
  }
  function make(key, seed) {
    const gen = G[key];
    if (!gen) throw new Error('No generator for ' + key);
    if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 4294967296);
    const r = makeR(seed);
    let item = null;
    for (let tries = 0; tries < 500 && !item; tries++) {
      try { item = gen(r); } catch (e) { if (e !== RETRY) throw e; }
    }
    if (!item) throw new Error('Generator ' + key + ' kept rejecting its draws');
    const meta = item.$m;
    delete item.$m;
    item.gen = key;
    item.seed = seed;
    if (meta !== undefined) Object.defineProperty(item, 'meta', { value: meta, enumerable: false });
    return item;
  }

  // ---------- numbers and money in text ----------
  // round half away from zero to d decimals (with a nudge for binary representation)
  function roundTo(x, d) {
    const k = Math.pow(10, d), s = x < 0 ? -1 : 1;
    return s * Math.round((Math.abs(x) + 1e-9) * k) / k;
  }
  // fixed decimals without thousands separators: fx(0.123456, 4) = '0.1235'
  function fx(x, d) { const y = roundTo(x, d); return (y === 0 ? 0 : y).toFixed(d); }
  // thousands separators: fmtc(1234567.891) = '1,234,567.89'; fmtc(98576.43, 1) = '98,576.4'
  function fmtc(x, d) {
    d = d == null ? 2 : d;
    const y = roundTo(x, d);
    const parts = Math.abs(y).toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (y < 0 ? '-' : '') + parts.join('.');
  }
  // money in text: usd(1250) is the characters \$1,250.00 (the page shows $1,250.00); usd(1250, 0) is \$1,250
  function usd(x, d) { return (roundTo(x, d == null ? 2 : d) < 0 ? '-' : '') + '\\$' + fmtc(Math.abs(x), d == null ? 2 : d); }
  // a number inside math, with TeX-safe thousands separators: tnum(1234.5, 2) = '1{,}234.50'
  function tnum(x, d) { return fmtc(x, d == null ? 2 : d).replace(/,/g, '{,}'); }
  // percents: pct(0.0525) = '5.25%' in text; tpct(0.0525) = '5.25\\%' inside math (a bare % starts a TeX comment)
  function pct(x, d) { return fx(100 * x, d == null ? 2 : d) + '%'; }
  function tpct(x, d) { return fx(100 * x, d == null ? 2 : d) + '\\%'; }
  // a length in feet as feet and inches: ftin(12.5) = 12'-6" (to the nearest inch unless d16 is true: sixteenths)
  function ftin(feet, d16) {
    const den = d16 ? 16 : 1, tot = Math.round(Math.abs(feet) * 12 * den), ft = Math.floor(tot / (12 * den)), rem = tot - ft * 12 * den;
    const inch = Math.floor(rem / den), fr = rem - inch * den;
    let s = (feet < 0 ? '-' : '') + ft + "'-" + inch;
    if (fr) { let a = fr, b = den; while (a % 2 === 0) { a /= 2; b /= 2; } s += ' ' + a + '/' + b; }
    return s + '"';
  }
  const tex = function (s) { return '$' + s + '$'; };

  // true when every pair of values differs by at least rel (relative) and 1e-4 (absolute); check numeric mc choices
  // with it before building them, and call again() when it fails
  function spread(vals, rel) {
    rel = rel == null ? 0.02 : rel;
    for (let a = 0; a < vals.length; a++) for (let b = a + 1; b < vals.length; b++)
      if (!(Math.abs(vals[a] - vals[b]) >= Math.max(1e-4, rel * Math.max(Math.abs(vals[a]), Math.abs(vals[b]))))) return false;
    return true;
  }

  // ---------- item builders ----------
  // a number. tol: '0.05' (absolute) or '0.5%' (relative); unit: plain text such as 'kip-ft' or '°F'
  function num(o) {
    return { type: 'num', prompt: o.prompt, answer: String(o.answer), tol: o.tol == null ? '0' : String(o.tol), unit: o.unit || '', hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a worksheet. rows: arrays of cells, each a text or {v: number, tol} for a blank the learner fills in
  function tb(o) {
    const grid = [], answer = [], tols = [];
    o.rows.forEach(function (row) {
      grid.push(row.map(function (c) {
        if (c !== null && typeof c === 'object') {
          answer.push(c.v); tols.push(c.tol != null ? c.tol : 0.005);
          return { k: answer.length - 1 };
        }
        return { t: String(c) };
      }));
    });
    return { type: 'table', prompt: o.prompt, header: o.header, grid: grid, answer: answer, tols: tols, hints: o.hints, solution: o.why, $m: o.meta };
  }
  // multiple choice in the ARE's form: the right choice and exactly three wrong ones, shuffled
  function mc(r, o) {
    const choices = r.shuffle([o.right].concat(o.wrong));
    return { type: 'mc', prompt: o.prompt, choices: choices, answer: choices.indexOf(o.right), hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a hotspot: the learner clicks a region of the drawing; answer is the list of IDs that count as right
  function hot(o) {
    const kp = hotKeyPoint(o.drawing, o.answer);
    if (!kp) again();
    return { type: 'hotspot', prompt: o.prompt, drawing: o.drawing, answer: o.answer.slice(), kp: kp, hints: o.hints, solution: o.why, $m: o.meta };
  }

  // a figure inside a prompt, an example step or a solution: fig(d) is a ```drawingjson block that the page draws
  function fig(d) { return '\n\n```drawingjson\n' + JSON.stringify(d) + '\n```\n\n'; }

  // ---------- drawings (the JSON that toolkit/drawfmt.py makes from a ```drawing block; app_draw.js draws it) ----------
  // dw(w, h, title, scale) starts a drawing; the s* helpers make shapes (o: options such as {fill: 'brick', weight: 3, label: 'A'})
  function dw(w, h, title, scale) { const d = { w: w, h: h, shapes: [] }; if (title) d.title = title; if (scale) d.scale = scale; return d; }
  const opt = function (s, o) { if (o) Object.keys(o).forEach(function (k) { if (o[k] != null) s[k] = o[k]; }); return s; };
  const withId = function (k, id) { const s = { k: k }; if (id) s.id = id; return s; };
  function sRect(id, x, y, w, h, o) { return opt(Object.assign(withId('rect', id), { x: x, y: y, w: w, h: h }), o); }
  function sZone(id, x, y, w, h, o) { return opt({ k: 'zone', id: id, x: x, y: y, w: w, h: h }, o); }
  function sPoly(id, pts, o) { return opt(Object.assign(withId('poly', id), { pts: pts }), o); }
  function sPline(id, pts, o) { return opt(Object.assign(withId('pline', id), { pts: pts }), o); }
  function sCircle(id, cx, cy, rr, o) { return opt(Object.assign(withId('circle', id), { cx: cx, cy: cy, r: rr }), o); }
  function sLine(x1, y1, x2, y2, o) { return opt({ k: 'line', x1: x1, y1: y1, x2: x2, y2: y2 }, o); }
  function sArrow(x1, y1, x2, y2, o) { return opt({ k: 'arrow', x1: x1, y1: y1, x2: x2, y2: y2 }, o); }
  function sText(x, y, text, o) { return opt({ k: 'text', text: String(text), x: x, y: y }, o); }
  function sDim(x1, y1, x2, y2, text, off) { return { k: 'dim', text: String(text), x1: x1, y1: y1, x2: x2, y2: y2, off: off || 0 }; }
  function sDoor(x, y, w, rot, swing) { const s = { k: 'door', x: x, y: y, w: w, rot: rot }; if (swing) s.swing = swing; return s; }
  function sWindow(x1, y1, x2, y2) { return { k: 'window', x1: x1, y1: y1, x2: x2, y2: y2 }; }
  function sNorth(x, y, rr) { return { k: 'north', x: x, y: y, r: rr }; }

  // the site's hit test (ToEChecker.hotHit): the topmost region with an ID containing the point, else the nearest within 1.5%
  const HOTK = { rect: 1, poly: 1, circle: 1, zone: 1 };
  function hotDist(sh, x, y) {
    if (sh.k === 'rect' || sh.k === 'zone') return Math.hypot(Math.max(sh.x - x, 0, x - (sh.x + sh.w)), Math.max(sh.y - y, 0, y - (sh.y + sh.h)));
    if (sh.k === 'circle') return Math.max(0, Math.hypot(x - sh.cx, y - sh.cy) - sh.r);
    const P = sh.pts;
    let inside = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) return 0;
    let best = Infinity;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
      best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    }
    return best;
  }
  function hotHit(d, x, y) {
    const R = d.shapes.filter(function (s) { return s.id && HOTK[s.k]; });
    for (let i = R.length - 1; i >= 0; i--) if (hotDist(R[i], x, y) === 0) return R[i].id;
    const pad = 0.015 * Math.max(d.w, d.h);
    let best = null, bd = Infinity;
    R.forEach(function (s) { const dd = hotDist(s, x, y); if (dd <= pad && dd < bd) { bd = dd; best = s.id; } });
    return best;
  }
  function shapeBounds(s) {
    if (s.k === 'rect' || s.k === 'zone') return [s.x, s.y, s.x + s.w, s.y + s.h];
    if (s.k === 'circle') return [s.cx - s.r, s.cy - s.r, s.cx + s.r, s.cy + s.r];
    const xs = s.pts.map(function (p) { return p[0]; }), ys = s.pts.map(function (p) { return p[1]; });
    return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
  }
  // a point of an answer region that the hit test grades right, nearest the region's middle (null if none)
  function hotKeyPoint(d, ids) {
    for (let k = 0; k < ids.length; k++) {
      const s = d.shapes.filter(function (q) { return q.id === ids[k] && HOTK[q.k]; })[0];
      if (!s) continue;
      const b = shapeBounds(s), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, n = 24;
      let best = null, bd = Infinity;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = b[0] + (i + 0.5) * (b[2] - b[0]) / n, y = b[1] + (j + 0.5) * (b[3] - b[1]) / n;
        if (hotDist(s, x, y) > 0 || ids.indexOf(hotHit(d, x, y)) < 0) continue;
        const dd = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (dd < bd) { bd = dd; best = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; }
      }
      if (best) return best;
    }
    return null;
  }

  // ---------- structures (the same method as the building module's beam()) ----------
  // loads: ['P', x, P], ['w', x1, x2, w], ['M', x, M] (downward and clockwise positive); supports: [a, b] or 'cantilever'
  function beam(L, loads, supports) {
    const F = loads.reduce(function (s, l) { return s + (l[0] === 'P' ? l[2] : l[0] === 'w' ? l[3] * (l[2] - l[1]) : 0); }, 0);
    const M0 = loads.reduce(function (s, l) { return s + (l[0] === 'P' ? l[2] * l[1] : l[0] === 'w' ? l[3] * (l[2] - l[1]) * (l[1] + l[2]) / 2 : l[2]); }, 0);
    let reactions, pts, fixed = 0;
    if (supports === 'cantilever') { reactions = { R: F, M: M0 }; pts = [[0, F]]; fixed = M0; }
    else { const a = supports[0], b = supports[1], RB = (M0 - F * a) / (b - a); reactions = { A: F - RB, B: RB }; pts = [[a, F - RB], [b, RB]]; }
    const V = function (x, left) {
      let v = 0;
      pts.forEach(function (q) { if (left ? q[0] < x : q[0] <= x) v += q[1]; });
      loads.forEach(function (l) {
        if (l[0] === 'P' && (left ? l[1] < x : l[1] <= x)) v -= l[2];
        else if (l[0] === 'w' && x > l[1]) v -= l[3] * (Math.min(x, l[2]) - l[1]);
      });
      return v;
    };
    const M = function (x, right) {
      let m = 0;
      pts.forEach(function (q) { if (q[0] < x) m += q[1] * (x - q[0]); });
      loads.forEach(function (l) {
        if (l[0] === 'P' && l[1] < x) m -= l[2] * (x - l[1]);
        else if (l[0] === 'w' && x > l[1]) { const e = Math.min(x, l[2]); m -= l[3] * (e - l[1]) * (x - (l[1] + e) / 2); }
        else if (l[0] === 'M' && (l[1] < x || (right && l[1] === x))) m += l[2];
      });
      if (supports === 'cantilever' && (x > 0 || right)) m -= fixed;
      return m;
    };
    let xs = [0, L];
    loads.forEach(function (l) { xs.push(l[1]); if (l[0] === 'w') xs.push(l[2]); });
    pts.forEach(function (q) { xs.push(q[0]); });
    xs = Array.from(new Set(xs)).sort(function (a, b) { return a - b; });
    const crit = xs.slice();
    for (let i = 0; i < xs.length - 1; i++) { const va = V(xs[i]), vb = V(xs[i + 1], true); if (va * vb < 0) crit.push(xs[i] + (xs[i + 1] - xs[i]) * va / (va - vb)); }
    crit.sort(function (a, b) { return a - b; });
    const maxM = Math.max.apply(null, crit.map(function (x) { return Math.max(M(x), M(x, true)); }));
    const minM = Math.min.apply(null, crit.map(function (x) { return Math.min(M(x), M(x, true)); }));
    const maxV = Math.max.apply(null, crit.map(function (x) { return Math.max(Math.abs(V(x)), Math.abs(V(x, true))); }));
    const atMax = crit.filter(function (x) { return Math.abs(Math.max(M(x), M(x, true)) - maxM) < 1e-9 * Math.max(1, Math.abs(maxM)); })[0];
    return { reactions: reactions, V: V, M: M, crit: crit, maxM: maxM, minM: minM, maxV: maxV, atMax: atMax, total: F };
  }

  // ---------- heat and moisture (the same formulas as the building module) ----------
  const fToC = function (f) { return (f - 32) * 5 / 9; };
  const cToF = function (c) { return c * 9 / 5 + 32; };
  // saturation vapor pressure (Pa) at T in °F (Magnus, Alduchov and Eskridge), and the dew point (°F) of air at T and rh (%)
  function satP(tF) { const c = fToC(tF); return 610.94 * Math.exp(17.625 * c / (c + 243.04)); }
  function dewPoint(tF, rh) { const c = fToC(tF), g = Math.log(rh / 100) + 17.625 * c / (243.04 + c); return cToF(243.04 * g / (17.625 - g)); }
  // temperatures at every face of layers in series (R-values, inside first): Rs.length + 1 values from t_in to t_out
  function profileT(Rs, tin, tout) {
    const tot = Rs.reduce(function (a, b) { return a + b; }, 0), out = [tin];
    let t = tin;
    Rs.forEach(function (R) { t -= (tin - tout) * R / tot; out.push(t); });
    return out;
  }

  // ---------- the sun (textbook method: Cooper's declination and solar time; azimuth as a compass bearing) ----------
  const RAD = Math.PI / 180;
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dayOfYear(m, d) { let n = d; for (let k = 0; k < m - 1; k++) n += DAYS[k]; return n; }
  function declination(n) { return 23.45 * Math.sin(RAD * 360 * (284 + n) / 365); }
  function solarAlt(lat, dec, hour) {
    const s = Math.sin(lat * RAD) * Math.sin(dec * RAD) + Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(15 * (hour - 12) * RAD);
    return Math.asin(Math.max(-1, Math.min(1, s))) / RAD;
  }
  function solarAz(lat, dec, hour) {
    const H = 15 * (hour - 12) * RAD, f = lat * RAD, d = dec * RAD;
    const e = -Math.cos(d) * Math.sin(H), n = Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H);
    return ((Math.atan2(e, n) / RAD) % 360 + 360) % 360;
  }
  function profileAng(alt, az, wall) { const g = (az - wall) * RAD; return Math.cos(g) <= 1e-12 ? null : Math.atan(Math.tan(alt * RAD) / Math.cos(g)) / RAD; }
  function sunriseHour(lat, dec) { const c = -Math.tan(lat * RAD) * Math.tan(dec * RAD); return c <= -1 ? 0 : c >= 1 ? 12 : 12 - Math.acos(c) / RAD / 15; }

  // ---------- invented people and firms ----------
  const NAMES = ['Ana Ruiz', 'Daniel Okafor', 'Mei Lin', 'Priya Natarajan', 'Marcus Bell', 'Sofia Haddad', 'Tomás Ferreira', 'Grace Kim', 'Jamal Wright',
    'Elena Petrova', 'Kwame Mensah', 'Hannah Cohen', 'Luis Ortega', 'Aisha Rahman', 'Owen Murphy', 'Yuki Tanaka', 'Fatima Diallo', 'Noah Castillo'];
  const FIRMS = ['Halverson Rowe Architects', 'Cedar Line Studio', 'Northgate Design Group', 'Brightwater Architects', 'Stone Arch Partners',
    'Meridian Building Design', 'Lakeshore Collaborative', 'Juniper & Vale Architects'];

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _bld: { beam: beam, satP: satP, dewPoint: dewPoint, profileT: profileT, declination: declination, solarAlt: solarAlt, solarAz: solarAz,
      profileAng: profileAng, sunriseHour: sunriseHour, dayOfYear: dayOfYear, hotHit: hotHit, hotKeyPoint: hotKeyPoint, shapeBounds: shapeBounds,
      fx: fx, roundTo: roundTo, spread: spread, ftin: ftin } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
