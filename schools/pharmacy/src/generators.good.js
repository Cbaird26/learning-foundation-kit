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

  // ---------- C10: Environmental systems I (climate, comfort and building science) ----------
  // Every top-level name of this part starts with e10. One generator per weekly lesson, keyed C10-01 ... C10-12.

  // round to d decimals (d may be negative: -1 is the nearest 10) and the half-unit tolerance that goes with it
  function e10Round(v, d) {
    if (d >= 0) return roundTo(v, d);
    const k = Math.pow(10, -d);
    return (v < 0 ? -1 : 1) * Math.round((Math.abs(v) + 1e-9) / k) * k;
  }
  function e10Tol(d) { return String(roundTo(0.5 * Math.pow(10, -d), 6)); }
  // a plain number without trailing zeros: e10N(0.680, 2) = '0.68', e10N(13, 2) = '13'
  function e10N(x, d) { return String(e10Round(x, d)); }
  // a number in text with a true minus sign
  function e10S(x, d) { return fx(x, d).replace('-', '\u2212'); }
  // a number as a math operand: negative numbers in parentheses
  function e10P(x, d) { const s = fx(x, d); return x < 0 ? '(' + s + ')' : s; }
  // the standard num item: key rounded as the prompt asks, with half a unit of the last place as tolerance (or the given one)
  function e10Num(o) {
    const key = e10Round(o.v, o.d);
    return num({ prompt: o.prompt, answer: key, tol: o.tol != null ? o.tol : e10Tol(o.d), unit: o.unit, hints: o.hints, why: o.why, meta: Object.assign({ answer: key }, o.meta) });
  }
  // a table blank with its key rounded to d decimals
  function e10B(v, d, tol) { return { v: e10Round(v, d), tol: tol != null ? tol : Number(e10Tol(d)) }; }
  function e10Sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
  function e10Pick2(r, arr, n) { return r.shuffle(arr).slice(0, n); }
  function e10Cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  const E10PROJ = ['the Harbor Street Library', 'the Maple Court Clinic', 'Birchwood Elementary School', 'the Quarry Lane Community Center', 'the Larkspur Fire Station',
    'the Foundry Street Offices', 'the Millbrook Senior Center', 'the Orchard Hill Dormitory', 'the Alder Row Townhouses', 'the Willow Creek Nature Center',
    'the Granite Hill Courthouse annex', 'the Juniper Park Recreation Center', 'the Fairview Maintenance Building', 'the Kestrel Point Visitor Center'];
  const E10TOWN = ['Pinecrest', 'Marlow Junction', 'Eastbrook', 'Cedar Hollow', 'Windmere', 'Ironwood', 'Stonebridge', 'Lake Aldrin', 'Harlow Falls', 'Redfern', 'Copper Basin', 'Northfield Heights'];

  // a wall section, inside at the left: layers [{id, fill, w (relative thickness), label}], drawn at least 34 units wide (not to scale)
  function e10WallFig(layers, title, o) {
    o = o || {};
    const d = dw(640, o.h || 290, title || 'Wall section, inside at left (not to scale)');
    const y0 = 50, y1 = (o.h || 290) - 60, X0 = 100, TOT = 440;
    const raw = layers.map(function (l) { return 34 + 16 * l.w; });
    const sc = Math.min(1, 460 / e10Sum(raw));
    let x = X0;
    const pos = [];
    layers.forEach(function (l, k) {
      const wpx = Math.max(28, raw[k] * sc);
      d.shapes.push(sRect(l.id || null, x, y0, wpx, y1 - y0, { fill: l.fill, weight: 2, label: l.label }));
      pos.push([x, x + wpx]);
      x += wpx;
    });
    d.shapes.push(sText(X0, 28, 'Inside', {}));
    d.shapes.push(sText(x, 28, 'Outside', { anchor: 'end' }));
    Object.defineProperty(d, 'pos', { value: pos, enumerable: false });
    Object.defineProperty(d, 'y0', { value: y0, enumerable: false });
    Object.defineProperty(d, 'y1', { value: y1, enumerable: false });
    return d;
  }

  // ---------- C10-01 Climate and design conditions ----------
  // a small building for the heating-energy problems: envelope UA plus infiltration
  function e10Bldg(r) {
    const name = r.pick(E10PROJ), UA = r.step(240, 960, 10), V = r.step(15000, 90000, 5000), ach = r.step(0.2, 0.7, 0.1);
    const cfm = ach * V / 60, UAair = 1.08 * cfm;
    return { name: name, UA: UA, V: V, ach: ach, cfm: cfm, UAair: UAair, UAt: UA + UAair };
  }
  const E10DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const E10MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  G['C10-01'] = function (r) {
    const kind = r.pick(['hdd-table', 'annual-gas', 'annual-kwh', 'cdd', 'design-mc', 'dd-mc']);
    if (kind === 'hdd-table') {
      const town = r.pick(E10TOWN), m0 = r.int(28, 52), hot = r.int(0, 6), hi = [], lo = [], mean = [], hdd = [];
      for (let i = 0; i < 7; i++) {
        const mu = i === hot ? r.int(66, 70) : m0 + r.int(-9, 9), s = r.int(8, 20), h = Math.round(mu + s / 2);
        hi.push(h); lo.push(h - s); mean.push((2 * h - s) / 2); hdd.push(Math.max(0, 65 - (2 * h - s) / 2));
      }
      const tot = e10Sum(hdd);
      const rows = E10DAYS.map(function (dname, i) { return [dname, hi[i] + '°F', lo[i] + '°F', e10B(mean[i], 1), e10B(hdd[i], 1)]; });
      rows.push(['Total', '—', '—', '—', e10B(tot, 1)]);
      return tb({
        prompt: 'The table gives the daily high and low outdoor temperatures for one week in ' + town + ', an invented town. Take each day\'s mean temperature as the average of its high and low, and find the heating degree days of each day on a base of 65°F ' +
          '(a day whose mean is at or above 65°F contributes none). Fill in every blank, then the total for the week. Give each entry to one decimal place.',
        header: ['Day', 'High', 'Low', 'Mean (°F)', 'Heating degree days'], rows: rows,
        hints: ['A day\'s mean is the average of its high and low; heating degree days add up only on days whose mean is below the 65°F base.',
          'For each day compute $\\text{HDD} = \\max(0,\\ 65 - T_{mean})$, then add the seven days. A day above the base counts as zero, not as a negative number.'],
        why: 'Each mean is (high + low)/2 and each day\'s HDD is 65 minus the mean. ' + E10DAYS.map(function (dname, i) { return dname + ': mean ' + fx(mean[i], 1) + '°F, ' + fx(hdd[i], 1) + ' HDD'; }).join('; ') +
          '. The warm day (' + E10DAYS[hot] + ') is above the base and adds nothing; it does not cancel the cold days. The total is ' + fx(tot, 1) + ' heating degree days.',
        meta: { kind: kind, hi: hi, lo: lo, base: 65 },
      });
    }
    if (kind === 'annual-gas' || kind === 'annual-kwh') {
      const b = e10Bldg(r), hdd = r.step(2800, 8400, 100), town = r.pick(E10TOWN);
      const btu0 = b.UAt * 24 * hdd;
      const common = e10Cap(b.name) + ' is an invented building in ' + town + '. Its envelope has $UA = ' + tnum(b.UA, 0) + '$ Btu/(h·°F) (walls, roof, floor and windows together). Its volume is ' + fmtc(b.V, 0) + ' ft³, and infiltration averages ' +
        fx(b.ach, 1) + ' air changes per hour. A typical year in ' + town + ' has ' + fmtc(hdd, 0) + ' heating degree days on a base of 65°F. Treat infiltration as an added loss of $1.08 \\times \\text{cfm}$ Btu/(h·°F), with $\\text{cfm} = \\text{ACH} \\times V / 60$, and estimate the annual heating energy as ';
      
      if (kind === 'annual-gas') {
        const eta = r.pick([0.8, 0.84, 0.9, 0.92, 0.95]), th = btu0 / eta / 1e5;
        if (th < 300) again();
        return e10Num({
          prompt: common + '$E = UA_{total} \\times 24 \\times \\text{HDD} / \\eta$. The building is heated by a gas furnace with a seasonal efficiency of ' + pct(eta, 0) + '. One therm of gas is 100,000 Btu. ' +
            'Find the annual gas use, to the nearest 10 therms.',
          v: th, d: -1, unit: 'therms',
          hints: ['Add the infiltration loss to the envelope UA first: the airflow is ACH × V / 60 in cfm, and each cfm costs 1.08 Btu/(h·°F).',
            'Multiply the total UA by 24 hours and by the degree days to get Btu of heat, divide by the furnace efficiency to get Btu of gas, then convert to therms.'],
          why: 'Infiltration: $\\text{cfm} = ' + fx(b.ach, 1) + ' \\times ' + tnum(b.V, 0) + ' / 60 = ' + tnum(b.cfm, 1) + '$ cfm, which adds $1.08 \\times ' + tnum(b.cfm, 1) + ' = ' + tnum(b.UAair, 1) + '$ Btu/(h·°F). ' +
            'The total is $UA_{total} = ' + tnum(b.UA, 0) + ' + ' + tnum(b.UAair, 1) + ' = ' + tnum(b.UAt, 1) + '$ Btu/(h·°F). Heat needed: $' + tnum(b.UAt, 1) + ' \\times 24 \\times ' + tnum(hdd, 0) + ' = ' + tnum(btu0, 0) +
            '$ Btu. Gas burned: $' + tnum(btu0, 0) + ' / ' + fx(eta, 2) + ' = ' + tnum(btu0 / eta, 0) + '$ Btu, which is ' + fmtc(th, 1) + ' therms, or ' + fmtc(e10Round(th, -1), 0) + ' therms to the nearest 10.',
          meta: { kind: kind, UA: b.UA, V: b.V, ach: b.ach, hdd: hdd, eta: eta },
        });
      }
      const cop = r.pick([2.0, 2.4, 2.8, 3.0, 3.2, 3.5]), kwh = btu0 / (cop * 3412);
      if (kwh < 3000) again();
      return e10Num({
        prompt: common + '$E = UA_{total} \\times 24 \\times \\text{HDD}$ in Btu of heat delivered. The building is heated by electric heat pumps with a seasonal coefficient of performance of ' + fx(cop, 1) +
          ' (units of heat delivered per unit of electricity used). One kWh is 3,412 Btu. Find the annual electricity use for heating, to the nearest 100 kWh.',
        v: kwh, d: -2, unit: 'kWh',
        hints: ['Add the infiltration loss to the envelope UA first: the airflow is ACH × V / 60 in cfm, and each cfm costs 1.08 Btu/(h·°F).',
          'The heat delivered in Btu is UA × 24 × HDD. Convert it to kWh with 3,412 Btu per kWh, then divide by the COP to get the electricity used.'],
        why: 'Infiltration: $\\text{cfm} = ' + fx(b.ach, 1) + ' \\times ' + tnum(b.V, 0) + ' / 60 = ' + tnum(b.cfm, 1) + '$ cfm and $1.08 \\times ' + tnum(b.cfm, 1) + ' = ' + tnum(b.UAair, 1) + '$ Btu/(h·°F), so $UA_{total} = ' + tnum(b.UAt, 1) +
          '$. Heat delivered: $' + tnum(b.UAt, 1) + ' \\times 24 \\times ' + tnum(hdd, 0) + ' = ' + tnum(btu0, 0) + '$ Btu $= ' + tnum(btu0 / 3412, 0) + '$ kWh. Dividing by the COP of ' + fx(cop, 1) + ' gives ' + fmtc(kwh, 0) + ' kWh, or ' + fmtc(e10Round(kwh, -2), 0) + ' kWh to the nearest 100.',
        meta: { kind: kind, UA: b.UA, V: b.V, ach: b.ach, hdd: hdd, cop: cop },
      });
    }
    if (kind === 'cdd') {
      const town = r.pick(E10TOWN), m0 = r.int(68, 80), cool = r.int(0, 4), hi = [], lo = [];
      for (let i = 0; i < 5; i++) {
        const mu = i === cool ? r.int(57, 63) : m0 + r.int(-4, 7), s = r.int(10, 22), h = Math.round(mu + s / 2);
        hi.push(h); lo.push(h - s);
      }
      const means = hi.map(function (h, i) { return (h + lo[i]) / 2; }), cdd = means.map(function (m) { return Math.max(0, m - 65); }), tot = e10Sum(cdd);
      if (tot < 5) again();
      return e10Num({
        prompt: 'During a summer heat spell in ' + town + ', an invented town, the daily high and low temperatures over five days were ' + hi.map(function (h, i) { return h + '°F and ' + lo[i] + '°F'; }).join('; ') +
          '. Take each day\'s mean as the average of its high and low. Find the total cooling degree days for the five days on a base of 65°F, to one decimal place.',
        v: tot, d: 1, unit: 'degree days',
        hints: ['Find each day\'s mean temperature; a cooling degree day counts only the amount by which the mean is above 65°F.', 'A day whose mean is below 65°F adds zero, not a negative number.'],
        why: 'The means are ' + means.map(function (m) { return fx(m, 1); }).join(', ') + '°F, so the cooling degree days are ' + cdd.map(function (c) { return fx(c, 1); }).join(', ') + ', which add up to ' + fx(tot, 1) + '. A cool day contributes none; it does not subtract from the hot days.',
        meta: { kind: kind, hi: hi, lo: lo, base: 65 },
      });
    }
    if (kind === 'design-mc') {
      const t996 = r.int(-12, 18), t99 = t996 + r.int(2, 4), jan = t996 + r.int(16, 26), rec = t996 - r.int(8, 20), c1 = r.int(86, 98), c04 = c1 + r.int(2, 3), w1 = r.int(68, 76), w04 = w1 + r.int(1, 2),
        hiRec = c04 + r.int(6, 12), jul = r.int(66, 76), town = r.pick(E10TOWN), proj = r.pick(E10PROJ), v = r.pick(['heat-severe', 'heat-99', 'cool']);
      const table = '\n\n| Climate value for ' + town + ' (invented data) | Value |\n|---|---:|\n| Heating design temperature, 99.6% | ' + e10S(t996, 0) + '°F |\n| Heating design temperature, 99% | ' + e10S(t99, 0) + '°F |\n| Cooling design condition, 1% | ' + c1 + '°F dry bulb, ' + w1 + '°F coincident wet bulb |\n| Cooling design condition, 0.4% | ' + c04 + '°F dry bulb, ' + w04 +
        '°F coincident wet bulb |\n| January mean temperature | ' + e10S(jan, 0) + '°F |\n| July mean temperature | ' + jul + '°F |\n| Record low and record high | ' + e10S(rec, 0) + '°F and ' + hiRec + '°F |\n\n';
      let right, wrong, q, why;
      const T = function (t) { return e10S(t, 0) + '°F'; };
      if (v === 'heat-severe') {
        right = T(t996); wrong = [T(t99), T(jan), T(rec)];
        q = 'The engineer is sizing the heating equipment for ' + proj + ' in ' + town + ' (climate data below) and the owner asks for the more severe of the two published heating design temperatures, but not for the all-time record. Which outdoor temperature should the heating load calculation use?';
        why = 'The 99.6% value (' + T(t996) + ') is colder than the 99% value (' + T(t99) + '), so it is the more severe published design temperature. ' + T(t99) + ' is the less severe of the two; ' + T(jan) + ' is a monthly mean, far milder than a design night; ' + T(rec) + ' is the record low, which would oversize the equipment for an extreme that almost never occurs.';
      } else if (v === 'heat-99') {
        right = T(t99); wrong = [T(t996), T(jan), T(rec)];
        q = 'The engineer is sizing the heating equipment for ' + proj + ' in ' + town + ' (climate data below). The design temperature is to be one that the outdoor air is colder than for about 1% of the 8,760 hours of a typical year (about 88 hours). Which outdoor temperature should the heating load calculation use?';
        why = 'Colder than the design value for 1% of the hours is the 99% heating design temperature, ' + T(t99) + '. ' + T(t996) + ' is the 99.6% value, a temperature that the air falls below for only about 35 hours; ' + T(jan) + ' is the January mean, which is much too mild for sizing; ' + T(rec) + ' is the record low.';
      } else {
        const P = function (d, w) { return d + '°F dry bulb with ' + w + '°F coincident wet bulb'; };
        right = P(c04, w04); wrong = [P(c1, w1), hiRec + '°F dry bulb with ' + w04 + '°F coincident wet bulb', jul + '°F dry bulb with ' + w1 + '°F coincident wet bulb'];
        q = 'The engineer is sizing the cooling equipment for ' + proj + ' in ' + town + ' (climate data below). The owner asks for the condition that the outdoor dry-bulb temperature exceeds for only 0.4% of the hours, together with its mean coincident wet bulb, but not the all-time record. Which outdoor condition should the cooling load calculation use?';
        why = 'The 0.4% condition is ' + P(c04, w04) + ': the dry bulb and the wet bulb that goes with it, which carries the moisture the coil must remove. The 1% pair (' + P(c1, w1) + ') is exceeded 2.5 times as often and is the less severe of the two. The record high (' + hiRec + '°F) is an extreme that equipment is not sized for, and the July mean (' + jul + '°F) is a monthly average, far below the design day.';
      }
      if (v !== 'cool') { if (!spread([t996, t99, jan, rec].map(function (x) { return x; }), 0) || new Set([t996, t99, jan, rec]).size < 4) again(); }
      return mc(r, { prompt: q + table, right: right, wrong: wrong,
        hints: ['Each number answers a different question: equipment size, the shape of the year, or an all-time extreme.', 'Equipment is sized for a design condition that the weather exceeds only a small, stated percentage of the hours.'],
        why: why, meta: { kind: kind, variant: v, t996: t996, t99: t99, jan: jan, rec: rec, c1: c1, c04: c04, w1: w1, w04: w04, hiRec: hiRec, jul: jul } });
    }
    // dd-mc: three months by the monthly-mean method
    // a spring or an autumn run of three months: one cold, one mild, one warm month (means above the base in the warm one)
    const fall = r.pick([false, true]), s0 = fall ? r.pick([8, 9]) : r.pick([2, 3]), idx = [s0, s0 + 1, s0 + 2], DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const mCold = r.int(38, 56), mMid = r.int(mCold + 4, 64), mWarm = r.int(67, 72);
    const means = fall ? [mWarm, mMid, mCold] : [mCold, mMid, mWarm];
    const dys = idx.map(function (m) { return DM[m]; });
    const right = e10Sum(means.map(function (t, i) { return Math.max(0, 65 - t) * dys[i]; }));
    const e1 = e10Sum(means.map(function (t, i) { return (65 - t) * dys[i]; })), e2 = e10Sum(means.map(function (t, i) { return Math.abs(65 - t) * dys[i]; })), e3 = e10Sum(means.map(function (t) { return Math.max(0, 65 - t) * 30; }));
    if (!spread([right, e1, e2, e3], 0.02)) again();
    const f = function (x) { return fmtc(x, 0) + ' degree days'; };
    return mc(r, {
      prompt: 'Using the monthly-mean method on a base of 65°F, find the heating degree days of the three months below. Monthly mean temperatures at an invented site: ' + idx.map(function (m, i) { return E10MON[m] + ' (' + dys[i] + ' days) ' + means[i] + '°F'; }).join('; ') + '.',
      right: f(right), wrong: [f(e1), f(e2), f(e3)],
      hints: ['Each month contributes (65 − mean) × days only when its mean is below 65°F.', 'A month at or above the base contributes nothing; it neither cancels the cold months nor counts as heating.'],
      why: 'Each month adds $(65 - T) \\times \\text{days}$ when $T < 65$: ' + idx.map(function (m, i) { return E10MON[m] + ' ' + fmtc(Math.max(0, 65 - means[i]) * dys[i], 0); }).join(', ') + ', for ' + fmtc(right, 0) + ' in all. ' + fmtc(e1, 0) + ' lets the warm month subtract degree days; ' +
        fmtc(e2, 0) + ' counts the warm month as heating by taking the absolute value; ' + fmtc(e3, 0) + ' uses 30 days for every month.',
      meta: { kind: kind, means: means, days: dys },
    });
  };

  // ---------- C10-02 Thermal comfort ----------
  // a perimeter office: six surfaces, one exterior wall with glass; temperatures by t_s = t_a - U (t_a - t_out) R_i
  function e10Room(r) {
    const Lr = r.step(14, 26, 2), Wr = r.step(12, 20, 2), Hr = r.pick([9, 10]), Aw = r.step(30, 80, 10);
    const ta = r.pick([70, 71, 72, 73, 74]), tout = r.step(-10, 30, 5), Ug = r.pick([0.3, 0.35, 0.45, 0.5, 0.6, 0.8]), Uw = r.pick([0.05, 0.06, 0.08, 0.1]);
    const tint = ta - r.int(0, 2), tfl = ta - r.int(1, 3), tcl = ta + r.int(-1, 1), Ri = 0.68;
    if (Aw > 0.6 * Wr * Hr) again();
    const tg = ta - Ug * (ta - tout) * Ri, tw = ta - Uw * (ta - tout) * Ri;
    const S = [['glass', Aw, tg], ['exterior wall', Wr * Hr - Aw, tw], ['interior walls', Wr * Hr + 2 * Lr * Hr, tint], ['floor', Lr * Wr, tfl], ['ceiling', Lr * Wr, tcl]];
    const A = e10Sum(S.map(function (s) { return s[1]; })), mrt = e10Sum(S.map(function (s) { return s[1] * s[2]; })) / A;
    return { Lr: Lr, Wr: Wr, Hr: Hr, Aw: Aw, ta: ta, tout: tout, Ug: Ug, Uw: Uw, tint: tint, tfl: tfl, tcl: tcl, Ri: Ri, tg: tg, tw: tw, S: S, A: A, mrt: mrt, top: (ta + mrt) / 2 };
  }
  function e10RoomText(rm, proj) {
    return 'A perimeter office in ' + proj + ' is ' + rm.Lr + ' ft deep and ' + rm.Wr + ' ft wide with a ' + rm.Hr + '-ft ceiling. The ' + rm.Wr + '-ft end wall is exterior and holds ' + rm.Aw + ' ft² of glass with $U = ' + fx(rm.Ug, 2) + '$ Btu/(h·ft²·°F); the rest of that wall has $U = ' +
      fx(rm.Uw, 2) + '$ Btu/(h·ft²·°F). The thermostat holds the room air at ' + rm.ta + '°F while the outdoor air is ' + e10S(rm.tout, 0) + '°F. The inside air film is R-0.68, so a surface\'s temperature is $t_s = t_a - U\\,(t_a - t_{out})\\,R_i$. The other three walls (together), the floor and the ceiling are at ' +
      rm.tint + '°F, ' + rm.tfl + '°F and ' + rm.tcl + '°F. ' + 'Take the mean radiant temperature $t_r$ as the area-weighted mean of the temperatures of the five surface groups (glass, exterior wall, the other three walls, floor and ceiling; the exterior wall area excludes the glass), and the operative temperature as $t_o = (t_a + t_r)/2$.';
  }
  function e10RoomFig(rm) {
    const d = dw(640, 300, 'Plan of the perimeter office (not to scale)');
    const sc = Math.min(400 / rm.Lr, 190 / rm.Wr), x0 = 150, y0 = 50, w = rm.Lr * sc, h = rm.Wr * sc;
    d.shapes.push(sRect(null, x0, y0, w, h, { weight: 3 }));
    const gl = Math.min(0.8, rm.Aw / (rm.Hr * rm.Wr) * 1.2) * h;
    d.shapes.push(sWindow(x0, y0 + (h - gl) / 2, x0, y0 + (h + gl) / 2));
    d.shapes.push(sText(x0, y0 - 16, 'Exterior wall at left (glass ' + rm.Aw + ' ft²)', { size: 13 }));
    d.shapes.push(sDim(x0, y0 + h + 40, x0 + w, y0 + h + 40, rm.Lr + '′-0″', 0));
    d.shapes.push(sDim(x0 + w + 40, y0, x0 + w + 40, y0 + h, rm.Wr + '′-0″', 0));
    d.shapes.push(sText(x0 + w / 2, y0 + h / 2, 'Office', { anchor: 'middle' }));
    return d;
  }

  // the comfort chart (air temperature across, relative humidity up): points [[T, RH]] lettered A.., zone {tlo, thi, rlo, rhi}
  function e10ChartPx(T, RH) { return [70 + (T - 60) * 17.667, 330 - RH * 2.9]; }
  function e10ChartFig(zone, pts, ids) {
    const d = dw(640, 400, 'Comfort chart: air temperature across, relative humidity up (invented zone)');
    d.shapes.push(sLine(70, 330, 600, 330, { weight: 2 }));
    d.shapes.push(sLine(70, 40, 70, 330, { weight: 2 }));
    for (let T = 60; T <= 90; T += 5) { const p = e10ChartPx(T, 0); d.shapes.push(sLine(p[0], 330, p[0], 336, { weight: 1 })); d.shapes.push(sText(p[0], 350, String(T), { anchor: 'middle', size: 12 })); }
    for (let R = 0; R <= 100; R += 20) { const p = e10ChartPx(60, R); d.shapes.push(sLine(64, p[1], 70, p[1], { weight: 1 })); d.shapes.push(sText(58, p[1], String(R), { anchor: 'end', size: 12 })); }
    d.shapes.push(sText(335, 378, 'Air temperature (°F)', { anchor: 'middle', size: 13 }));
    d.shapes.push(sText(20, 22, 'Relative humidity (%)', { size: 13 }));
    const a = e10ChartPx(zone.tlo, zone.rhi), b = e10ChartPx(zone.thi, zone.rlo);
    d.shapes.push(sRect(null, a[0], a[1], b[0] - a[0], b[1] - a[1], { weight: 2, dash: true }));
    d.shapes.push(sText(600, 22, 'Dashed rectangle: comfort zone', { anchor: 'end', size: 13 }));
    pts.forEach(function (p, k) { const q = e10ChartPx(p[0], p[1]); d.shapes.push(sCircle(ids[k], q[0], q[1], 13, { weight: 2, label: ids[k], fill: 'white' })); });
    return d;
  }
  // exceedance outside the zone: temperature excess in °F plus humidity excess in points divided by 2
  function e10ZoneExcess(z, p) {
    return Math.max(0, z.tlo - p[0], p[0] - z.thi) + Math.max(0, z.rlo - p[1], p[1] - z.rhi) / 2;
  }

  G['C10-02'] = function (r) {
    const kind = r.pick(['operative', 'mrt-air', 'rh', 'operative-mc', 'hot-in', 'hot-out']);
    if (kind === 'operative') {
      const rm = e10Room(r), proj = r.pick(E10PROJ);
      return e10Num({
        prompt: e10RoomText(rm, proj) + fig(e10RoomFig(rm)) + 'The figure shows the office in plan with its exterior wall at the left. Find the operative temperature at the center of the room, to the nearest 0.1°F.',
        v: rm.top, d: 1, unit: '°F',
        hints: ['Find the inside surface temperature of the glass and of the exterior wall first: $t_s = t_a - U (t_a - t_{out}) R_i$.', 'Weight each surface group\'s temperature by its area to get $t_r$, then average it with the air temperature.'],
        why: 'Glass: $t_s = ' + rm.ta + ' - ' + fx(rm.Ug, 2) + '(' + rm.ta + ' - ' + e10P(rm.tout, 0) + ')(0.68) = ' + fx(rm.tg, 2) + '$°F; exterior wall: $' + fx(rm.tw, 2) + '$°F. Areas (ft²): ' + rm.S.map(function (s) { return s[0] + ' ' + fmtc(s[1], 0); }).join(', ') + ' (total ' + fmtc(rm.A, 0) + '). ' +
          '$t_r = ' + fx(rm.mrt, 2) + '$°F. Then $t_o = (' + rm.ta + ' + ' + fx(rm.mrt, 2) + ')/2 = ' + fx(rm.top, 2) + '$°F, or ' + fx(rm.top, 1) + '°F to the nearest 0.1. The room feels ' + fx(rm.ta - rm.top, 1) + '°F cooler than the thermostat reads.',
        meta: { kind: kind, Lr: rm.Lr, Wr: rm.Wr, Hr: rm.Hr, Aw: rm.Aw, ta: rm.ta, tout: rm.tout, Ug: rm.Ug, Uw: rm.Uw, tint: rm.tint, tfl: rm.tfl, tcl: rm.tcl, Ri: rm.Ri },
      });
    }
    if (kind === 'operative-mc') {
      const rm = e10Room(r), proj = r.pick(E10PROJ), drop = rm.ta - rm.top;
      const eq = e10Sum(rm.S.map(function (s) { return s[2]; })) / rm.S.length, d1 = rm.ta - (rm.ta + eq) / 2;
      const tg2 = rm.ta - rm.Ug * (rm.ta - rm.tout), tw2 = rm.ta - rm.Uw * (rm.ta - rm.tout);
      const mrt2 = (rm.Aw * tg2 + (rm.Wr * rm.Hr - rm.Aw) * tw2 + (rm.Wr * rm.Hr + 2 * rm.Lr * rm.Hr) * rm.tint + rm.Lr * rm.Wr * (rm.tfl + rm.tcl)) / rm.A, d2 = rm.ta - (rm.ta + mrt2) / 2, d3 = rm.ta - rm.mrt;
      const vals = [drop, d1, d2, d3].map(function (x) { return e10Round(x, 1); });
      if (!spread(vals, 0.04) || vals.some(function (x) { return x < 0.3; })) again();
      const f = function (x) { return fx(x, 1) + '°F'; };
      return mc(r, {
        prompt: e10RoomText(rm, proj) + fig(e10RoomFig(rm)) + 'By how many degrees F is the operative temperature at the center of the room below the ' + rm.ta + '°F air temperature?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Compute the surface temperatures with the air film included, then weight the temperatures by area.', 'The operative temperature is the average of the air temperature and the mean radiant temperature, so it falls only half as far below the air as the MRT does.'],
        why: 'Glass $' + fx(rm.tg, 2) + '$°F and exterior wall $' + fx(rm.tw, 2) + '$°F (each with the 0.68 air film), giving $t_r = ' + fx(rm.mrt, 2) + '$°F and $t_o = ' + fx(rm.top, 2) + '$°F, which is ' + f(vals[0]) + ' below the air. ' + f(vals[1]) +
          ' averages the five surface temperatures without weighting them by area; ' + f(vals[2]) + ' leaves out the air film and so takes the glass and wall at much colder temperatures; ' + f(vals[3]) + ' is the drop of the radiant temperature itself, which forgets that the operative temperature averages it with the air.',
        meta: { kind: kind, Lr: rm.Lr, Wr: rm.Wr, Hr: rm.Hr, Aw: rm.Aw, ta: rm.ta, tout: rm.tout, Ug: rm.Ug, Uw: rm.Uw, tint: rm.tint, tfl: rm.tfl, tcl: rm.tcl, Ri: rm.Ri },
      });
    }
    if (kind === 'mrt-air') {
      const proj = r.pick(E10PROJ), tW = r.int(48, 58), tX = r.int(62, 66), tI = r.int(68, 71), tF = r.int(66, 70);
      const aW = r.step(40, 120, 10), aX = r.step(100, 220, 10), aI = r.step(200, 480, 20), aF = r.step(150, 360, 10), to = r.pick([70, 71, 72, 73]);
      const S = [['Window glass', aW, tW], ['Exterior wall', aX, tX], ['Interior walls and ceiling', aI, tI], ['Floor', aF, tF]];
      const A = e10Sum(S.map(function (s) { return s[1]; })), mrt = e10Sum(S.map(function (s) { return s[1] * s[2]; })) / A, ta = 2 * to - mrt;
      return e10Num({
        prompt: 'The surfaces around the seating area of a lobby in ' + proj + ' are listed below (invented data).\n\n| Surface | Area (ft²) | Temperature (°F) |\n|---|---:|---:|\n' + S.map(function (s) { return '| ' + s[0] + ' | ' + s[1] + ' | ' + s[2] + ' |'; }).join('\n') +
          '\n\nTake the mean radiant temperature $t_r$ as the area-weighted mean of the four surface temperatures and the operative temperature as $t_o = (t_a + t_r)/2$. The owner wants an operative temperature of ' + to + '°F in the seating area. What air temperature must the thermostat hold, to the nearest 0.1°F?',
        v: ta, d: 1, unit: '°F',
        hints: ['Weight each surface temperature by its area and divide by the total area to get $t_r$.', 'Solve $t_o = (t_a + t_r)/2$ for the air temperature: $t_a = 2 t_o - t_r$.'],
        why: 'The total area is ' + fmtc(A, 0) + ' ft², and $t_r = (' + S.map(function (s) { return s[1] + '\\times' + s[2]; }).join(' + ') + ')/' + tnum(A, 0) + ' = ' + fx(mrt, 2) + '$°F. From $t_o = (t_a + t_r)/2$, $t_a = 2(' + to + ') - ' + fx(mrt, 2) + ' = ' + fx(ta, 2) + '$°F, or ' + fx(ta, 1) + '°F. The cold glass pulls the radiant temperature down, so the air must be warmer than ' + to + '°F.',
        meta: { kind: kind, areas: S.map(function (s) { return s[1]; }), temps: S.map(function (s) { return s[2]; }), to: to },
      });
    }
    if (kind === 'rh') {
      const v = r.pick(['dew', 'heated']);
      if (v === 'dew') {
        const T = r.int(68, 78), rh = r.step(30, 65, 5), td = dewPoint(T, rh), p1 = roundTo(satP(T) / 1000, 3), p2 = roundTo(satP(td) / 1000, 3), key = 100 * p2 / p1;
        return e10Num({
          prompt: 'The air in a gallery of an invented museum is at ' + T + '°F, and a chilled mirror shows that its dew point is ' + fx(td, 1) + '°F. The saturation vapor pressure of water is ' + fx(p1, 3) + ' kPa at ' + T + '°F and ' + fx(p2, 3) + ' kPa at ' + fx(td, 1) +
            '°F. The relative humidity is the actual vapor pressure divided by the saturation pressure at the air temperature, and the actual vapor pressure equals the saturation pressure at the dew point. Find the relative humidity, to the nearest whole number of percent.',
          v: key, d: 0, unit: '%',
          hints: ['At the dew point the air is saturated, so the air\'s actual vapor pressure is the saturation pressure at the dew point.', 'Divide that pressure by the saturation pressure at the air temperature and multiply by 100.'],
          why: 'The vapor pressure of the air is ' + fx(p2, 3) + ' kPa (saturation at the dew point). Relative humidity $= ' + fx(p2, 3) + ' / ' + fx(p1, 3) + ' \\times 100 = ' + fx(key, 1) + '\\%$, which is ' + fx(key, 0) + '% to the nearest whole number. Using the saturation pressure at the dew point in the denominator would give 100%, which is the error of treating the dew point as the air temperature.',
          meta: { kind: kind, variant: v, p1: p1, p2: p2 },
        });
      }
      const To = r.step(10, 40, 5), rho = r.step(55, 90, 5), Ti = r.pick([68, 70, 72]), p1 = roundTo(satP(To) / 1000, 3), p2 = roundTo(satP(Ti) / 1000, 3), key = rho * p1 / p2;
      if (key < 3) again();
      return e10Num({
        prompt: 'Winter outdoor air at ' + To + '°F and ' + rho + '% relative humidity is heated, with no moisture added, to ' + Ti + '°F inside an invented school. The saturation vapor pressure of water is ' + fx(p1, 3) + ' kPa at ' + To + '°F and ' + fx(p2, 3) + ' kPa at ' + Ti +
          '°F. Heating changes the air\'s temperature but not its actual vapor pressure. Find the relative humidity of the heated air, to the nearest whole number of percent.',
        v: key, d: 0, unit: '%',
        hints: ['The actual vapor pressure of the outdoor air is its relative humidity times the saturation pressure at the outdoor temperature, and it does not change when the air is heated.', 'Divide that vapor pressure by the saturation pressure at the indoor temperature.'],
        why: 'Actual vapor pressure: $' + fx(rho / 100, 2) + ' \\times ' + fx(p1, 3) + ' = ' + fx(rho * p1 / 100, 3) + '$ kPa. At ' + Ti + '°F the air could hold ' + fx(p2, 3) + ' kPa, so the relative humidity is $' + fx(rho * p1 / 100, 3) + ' / ' + fx(p2, 3) + ' \\times 100 = ' + fx(key, 1) + '\\%$, or ' + fx(key, 0) + '% to the nearest whole number. Cold outdoor air is dry once it is warmed.',
        meta: { kind: kind, variant: v, rho: rho, p1: p1, p2: p2 },
      });
    }
    // hotspots on a comfort chart
    const z = { tlo: r.pick([67, 68, 69, 70]), rlo: r.pick([25, 30, 35]), rhi: r.pick([55, 60, 65]) };
    z.thi = z.tlo + r.pick([6, 7, 8]);
    const n = r.int(4, 6), ids = 'ABCDEF'.slice(0, n).split(''), pts = [];
    const farEnough = function (p) { const q = e10ChartPx(p[0], p[1]); return pts.every(function (o) { const w = e10ChartPx(o[0], o[1]); return Math.hypot(q[0] - w[0], q[1] - w[1]) >= 36; }); };
    const inside = function (p) { return p[0] >= z.tlo && p[0] <= z.thi && p[1] >= z.rlo && p[1] <= z.rhi; };
    // a lettered circle (radius 13) must lie wholly inside or wholly outside the dashed zone, never touching its edge
    const clear = function (p) {
      const a = e10ChartPx(z.tlo, z.rhi), b = e10ChartPx(z.thi, z.rlo), q = e10ChartPx(p[0], p[1]);
      const dx = Math.max(a[0] - q[0], 0, q[0] - b[0]), dy = Math.max(a[1] - q[1], 0, q[1] - b[1]);
      if (dx > 0 || dy > 0) return Math.hypot(dx, dy) >= 17;
      return Math.min(q[0] - a[0], b[0] - q[0], q[1] - a[1], b[1] - q[1]) >= 17;
    };
    const tries = function (accept) { for (let k = 0; k < 60; k++) { const p = [r.int(62, 88), r.int(8, 92)]; if (clear(p) && accept(p) && farEnough(p)) return p; } return null; };
    let ans;
    if (kind === 'hot-in') {
      const pin = tries(function (p) { return p[0] >= z.tlo + 1 && p[0] <= z.thi - 1 && p[1] >= z.rlo + 4 && p[1] <= z.rhi - 4; });
      if (!pin) again();
      pts.push(pin);
      for (let k = 1; k < n; k++) {
        const p = tries(function (q) { return !inside(q) && (q[0] < z.tlo - 1.5 || q[0] > z.thi + 1.5 || q[1] < z.rlo - 6 || q[1] > z.rhi + 6) && !(q[0] >= z.tlo - 1.5 && q[0] <= z.thi + 1.5 && q[1] >= z.rlo - 6 && q[1] <= z.rhi + 6); });
        if (!p) again();
        pts.push(p);
      }
      const perm = r.shuffle(pts.map(function (p, k) { return k; })), sh = perm.map(function (k) { return pts[k]; });
      ans = ids[perm.indexOf(0)];
      const lines = sh.map(function (p, k) {
        const why = inside(p) ? 'is inside both ranges' : p[0] < z.tlo ? 'is too cool (' + p[0] + '°F is below ' + z.tlo + '°F)' : p[0] > z.thi ? 'is too warm (' + p[0] + '°F is above ' + z.thi + '°F)' : p[1] < z.rlo ? 'is too dry (' + p[1] + '% is below ' + z.rlo + '%)' : 'is too humid (' + p[1] + '% is above ' + z.rhi + '%)';
        return ids[k] + ' (' + p[0] + '°F, ' + p[1] + '%) ' + why;
      });
      return hot({
        prompt: 'The comfort chart below plots ' + n + ' conditions, A to ' + ids[n - 1] + ', measured in rooms of an invented office. Air temperature is across and relative humidity is up. The comfort zone is the dashed rectangle: air temperature from ' + z.tlo + '°F to ' + z.thi + '°F and relative humidity from ' + z.rlo + '% to ' + z.rhi + '%.\n\n| Condition | Air temperature (°F) | Relative humidity (%) |\n|---|---:|---:|\n' +
          sh.map(function (p, k) { return '| ' + ids[k] + ' | ' + p[0] + ' | ' + p[1] + ' |'; }).join('\n') + '\n\nClick the condition that lies inside the comfort zone.',
        drawing: e10ChartFig(z, sh, ids), answer: [ans],
        hints: ['A condition is inside the zone only if both its temperature and its humidity are within the zone\'s limits.', 'Check each condition against the temperature range first, then against the humidity range.'],
        why: lines.join('; ') + '. Only ' + ans + ' satisfies both limits.',
        meta: { kind: kind, zone: z, pts: sh, ids: ids },
      });
    }
    // hot-out: the condition farthest outside the zone
    for (let k = 0; k < n; k++) { const p = tries(function () { return true; }); if (!p) again(); pts.push(p); }
    const ex = pts.map(function (p) { return e10ZoneExcess(z, p); }), sorted = ex.slice().sort(function (a, b) { return b - a; });
    if (sorted[0] < 4 || sorted[0] - sorted[1] < 2) again();
    ans = ids[ex.indexOf(sorted[0])];
    const how = function (p, k) { const et = Math.max(0, z.tlo - p[0], p[0] - z.thi), er = Math.max(0, z.rlo - p[1], p[1] - z.rhi); return ids[k] + ': ' + fx(et, 0) + '°F + ' + fx(er, 0) + '/2 = ' + fx(ex[k], 1); };
    return hot({
      prompt: 'The comfort chart below plots ' + n + ' conditions, A to ' + ids[n - 1] + ', measured in rooms of an invented office. Air temperature is across and relative humidity is up. The comfort zone is the dashed rectangle: air temperature from ' + z.tlo + '°F to ' + z.thi + '°F and relative humidity from ' + z.rlo + '% to ' + z.rhi + '%. ' +
        'Measure how far a condition lies outside the zone as its temperature excess in °F (how far its temperature is beyond the nearer limit, or 0 if within the range) plus its humidity excess in percentage points divided by 2.\n\n| Condition | Air temperature (°F) | Relative humidity (%) |\n|---|---:|---:|\n' +
        pts.map(function (p, k) { return '| ' + ids[k] + ' | ' + p[0] + ' | ' + p[1] + ' |'; }).join('\n') + '\n\nClick the condition that lies farthest outside the comfort zone.',
      drawing: e10ChartFig(z, pts, ids), answer: [ans],
      hints: ['For each condition, find how far its temperature is beyond the zone\'s temperature range and how far its humidity is beyond the humidity range.', 'Add the temperature excess to half the humidity excess, then compare the conditions.'],
      why: 'Excess = temperature excess + humidity excess/2. ' + pts.map(how).join('; ') + '. The largest is ' + ans + ' at ' + fx(sorted[0], 1) + '.',
      meta: { kind: kind, zone: z, pts: pts, ids: ids },
    });
  };

  // ---------- C10-03 Heat transfer ----------
  // conductive materials: name, k in Btu·in./(h·ft²·°F), drawing fill
  const E10MAT = [['face brick', 5.0, 'brick'], ['dense concrete', 12, 'concrete'], ['concrete block', 6.5, 'cmu'], ['gypsum board', 1.1, 'gypsum'], ['plywood sheathing', 0.8, 'plywood'],
    ['softwood framing', 0.9, 'wood'], ['mineral wool batt', 0.26, 'insulation'], ['rigid foam board', 0.2, 'rigid'], ['limestone', 9.0, 'stone']];
  // an elevation of a wall with openings (not to scale): w by h ft, openings [[w, h]]
  function e10ElevFig(w, h, ops, fill) {
    const d = dw(640, 300, 'Wall elevation (not to scale)'), sc = Math.min(360 / w, 190 / h), x0 = 130, y0 = 40;
    d.shapes.push(sRect(null, x0, y0, w * sc, h * sc, { weight: 3, fill: fill || 'cmu' }));
    let x = x0 + 24;
    ops.forEach(function (o) { d.shapes.push(sRect(null, x, y0 + (h - o[1]) * sc * 0.6, o[0] * sc, o[1] * sc, { weight: 2, fill: 'glass' })); x += o[0] * sc + 24; });
    d.shapes.push(sDim(x0, y0 + h * sc + 34, x0 + w * sc, y0 + h * sc + 34, w + '′-0″', 0));
    d.shapes.push(sDim(x0 + w * sc + 40, y0, x0 + w * sc + 40, y0 + h * sc, h + '′-0″', 0));
    return d;
  }
  // a window with the two ways the room delivers heat to its inside surface
  function e10GlassFig() {
    const d = dw(640, 240, 'Heat delivered to the inside surface of a window (not to scale)');
    d.shapes.push(sRect(null, 330, 40, 14, 160, { fill: 'glass', weight: 2 }));
    d.shapes.push(sArrow(110, 80, 326, 80, { weight: 2 })); d.shapes.push(sText(110, 62, 'Convection from the room air', { size: 13 }));
    d.shapes.push(sArrow(110, 150, 326, 150, { weight: 2 })); d.shapes.push(sText(110, 132, 'Radiation from room surfaces', { size: 13 }));
    d.shapes.push(sText(360, 120, 'Inside surface of the glass', { size: 13 }));
    d.shapes.push(sText(60, 215, 'Room', { size: 13 }));
    return d;
  }
  const E10MODES = [
    { sit: 'A tenant who sits beside a large single-glazed window in a lobby feels cold on a winter afternoon although the thermostat reads {ta}°F and the air is still.', mode: 'radiation',
      right: 'The tenant\'s body loses heat by radiation to the cold glass, which is far colder than the air.', wrong: ['The tenant loses heat by conduction through the still air to the window glass, a layer of air being a good conductor.', 'Convection currents carry the warm air away from the tenant at the same rate as at an interior wall.', 'The cold glass conducts the outdoor cold directly into the tenant\'s skin.'] },
    { sit: 'On a cold morning the facilities manager of an invented school finds frost on a classroom ceiling in a line along the outside wall, where a concrete floor slab runs through the insulated wall out to a balcony.', mode: 'conduction',
      right: 'The concrete slab conducts heat through the insulation much faster than the insulation does, a thermal bridge.', wrong: ['Wind strips heat from the balcony surface by convection, so the ceiling frosts.', 'The slab radiates its heat to the sky, so the ceiling above it frosts.', 'Warm room air rises by convection through the slab and cools against the frame.'] },
    { sit: 'During a storm the outdoor air temperature at an invented hospital stays at {ta}°F, yet the heat loss through its uninsulated wall rises sharply when a {ws}-mph wind begins.', mode: 'convection',
      right: 'The wind thins the outside air film and raises the convective coefficient, so heat leaves the wall surface faster.', wrong: ['The wind raises the conductivity of the wall material.', 'The wind increases the radiation from the wall to the sky, which is the main loss.', 'The wind adds heat to the wall by compressing the air.'] },
    { sit: 'A bright aluminum foil facing a closed attic air space cuts the heat flow across the space on a cold night, although the foil adds almost no thickness.', mode: 'radiation',
      right: 'The foil has a low emissivity, so it cuts the radiation across the air space, which would otherwise carry much of the heat.', wrong: ['The foil adds conductive resistance because metal is a poor conductor.', 'The foil stops convection by sealing the air space, and radiation across it is unaffected.', 'The foil raises the air film coefficient on the warm side.'] },
    { sit: 'A hot water pipe runs through an invented mechanical room, and the air near its ceiling is much warmer than the air at the floor.', mode: 'convection',
      right: 'Air warmed at the pipe is lighter and rises, so convection carries the heat to the ceiling.', wrong: ['Conduction through the air carries the heat upward faster than convection.', 'The pipe\'s radiation heats only the ceiling.', 'The pipe conducts heat through the floor slab to the ceiling.'] },
    { sit: 'With no wind and a still room, heat passes from the inside face of a {th}-in. masonry wall to its outside face, the two faces being at different temperatures.', mode: 'conduction',
      right: 'Heat is conducted through the solid masonry from the warm face to the cool face.', wrong: ['Convection carries the heat through the voids in the brick faster than the solid conducts it.', 'Radiation across the solid masonry carries most of the heat.', 'The heat moves by evaporation of moisture in the wall.'] }];

  // why each wrong statement of E10MODES fails, in the same order as its wrong array
  const E10MODEWHY = [
    ['Still air is a poor conductor, and the tenant is not touching the glass, so the loss is by radiation across the gap.', 'The air is still and the interior walls are warm, so this would not make the window side colder; the difference comes from the cold glass.', 'Cold is not conducted into the skin; heat leaves the warm body, and since the tenant is not touching the glass it leaves by radiation.'],
    ['Wind cools the balcony surface, but the frost is on the ceiling inside the room; the heat reaches that ceiling through the slab, by conduction.', 'Radiation to the sky does not explain frost along a line inside the room; the slab carries the heat out by conduction.', 'Convection needs a moving fluid, and air does not move through solid concrete.'],
    ['Conductivity is a property of the material and does not change with the wind.', 'Radiation depends on the surface and sky temperatures, not on the wind speed.', 'Wind does not heat the air; moving air carries heat away from the surface.'],
    ['Metals are good conductors, and a foil this thin adds almost no conductive resistance.', 'The air space is already closed; the foil\'s benefit is that it cuts the radiation across the space.', 'A higher film coefficient would let heat pass more easily, not less; the foil works by its low emissivity.'],
    ['Air is a poor conductor, and warm air rising carries the heat much faster than conduction through still air.', 'The pipe radiates to every surface it sees; radiation does not explain why the air near the ceiling is warmer than the air at the floor.', 'Conduction through a slab would warm the floor, not the air near the ceiling; buoyant warm air does that.'],
    ['The masonry is solid; any pores are tiny, so convection through them is negligible next to conduction.', 'Radiation crosses open gaps, not solid material.', 'A steady heat flow through a dry wall is conduction; evaporation needs moisture and is not the mode here.']];

  G['C10-03'] = function (r) {
    const kind = r.pick(['conduction', 'interface', 'combined', 'layers-table', 'mode-mc', 'share-mc']);
    if (kind === 'conduction') {
      const m = r.pick(E10MAT.filter(function (x) { return x[2] === 'brick' || x[2] === 'concrete' || x[2] === 'cmu' || x[2] === 'stone'; })), L = r.pick([4, 6, 8, 10, 12]), w = r.step(20, 48, 4), hh = r.pick([9, 10, 12]);
      const nop = r.int(1, 3), ops = [], oA = [];
      for (let i = 0; i < nop; i++) { const ow = r.pick([3, 4, 5, 6]), oh = r.pick([4, 5]); ops.push([ow, oh]); oA.push(ow * oh); }
      const gross = w * hh, net = gross - e10Sum(oA), ti = r.int(68, 72), to = r.step(-5, 35, 5), Q = m[1] * net * (ti - to) / L, proj = r.pick(E10PROJ);
      if (net < 0.6 * gross || Q < 800) again();
      return e10Num({
        prompt: 'A ' + w + '-ft-long, ' + hh + '-ft-high wall of ' + proj + ' is ' + L + ' in. of ' + m[0] + ' with $k = ' + fx(m[1], m[1] < 1 ? 2 : 1) + '$ Btu·in./(h·ft²·°F). It has ' + nop + ' glazed opening' + (nop > 1 ? 's' : '') + (nop > 1 ? ' (' : ', ') + ops.map(function (o) { return o[0] + ' ft by ' + o[1] + ' ft'; }).join(nop > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ', and $1') + (nop > 1 ? ')' : '') +
          ' that are not part of the wall. The inside face of the wall is at ' + ti + '°F and the outside face at ' + e10S(to, 0) + '°F. Use $Q = kA\\,\\Delta T / L$ for the net wall area. Find the conductive heat flow through the wall, to the nearest 10 Btu/h.' + fig(e10ElevFig(w, hh, ops, m[2])) +
          'The figure shows the wall in elevation with its openings (not to scale).',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Subtract the area of the openings from the gross wall area; only the net area conducts through the ' + m[0] + '.', 'Apply $Q = kA\\Delta T/L$ with $L$ in inches (the same inches as in $k$) and $\\Delta T$ between the two faces.'],
        why: 'Gross area $' + w + ' \\times ' + hh + ' = ' + gross + '$ ft²; openings $' + e10Sum(oA) + '$ ft²; net area $' + net + '$ ft². $\\Delta T = ' + ti + ' - ' + e10P(to, 0) + ' = ' + (ti - to) + '$°F. $Q = ' + fx(m[1], 2) + ' \\times ' + net + ' \\times ' + (ti - to) + ' / ' + L + ' = ' + tnum(Q, 0) + '$ Btu/h, which is ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10. Using the gross area would overstate the loss.',
        meta: { kind: kind, k: m[1], L: L, w: w, h: hh, openings: ops, ti: ti, to: to },
      });
    }
    if (kind === 'interface') {
      const ms = r.shuffle(E10MAT.filter(function (x) { return x[2] === 'brick' || x[2] === 'concrete' || x[2] === 'cmu' || x[2] === 'stone'; })).slice(0, 1), ins = r.pick([E10MAT[6], E10MAT[7]]);
      const m1 = ms[0], L1 = r.pick([4, 6, 8]), L2 = r.pick([2, 3, 3.5, 4]), ti = r.int(68, 72), to = r.step(-10, 30, 5), R1 = L1 / m1[1], R2 = L2 / ins[1], q = (ti - to) / (R1 + R2), Ti = ti - q * R1, proj = r.pick(E10PROJ);
      const layers = [{ fill: m1[2], w: L1, label: 'A' }, { fill: ins[2], w: L2 + 1, label: 'B' }];
      return e10Num({
        prompt: 'A wall of ' + proj + ' has two layers in series, inside to outside: layer A, ' + L1 + ' in. of ' + m1[0] + ' ($k = ' + fx(m1[1], 1) + '$ Btu·in./(h·ft²·°F)), and layer B, ' + fx(L2, 1).replace('.0', '') + ' in. of ' + ins[0] + ' ($k = ' + fx(ins[1], 2) + '$). The inside face of layer A is at ' + ti + '°F and the outside face of layer B is at ' + e10S(to, 0) +
          '°F. Heat flows steadily through both layers. Find the temperature at the joint between the layers, to the nearest 0.1°F.' + fig(e10WallFig(layers, 'Two-layer wall, inside at left (not to scale)', { h: 200 })),
        v: Ti, d: 1, unit: '°F',
        hints: ['Find the R-value of each layer, $R = L/k$, and the heat flux through the pair: $q = \\Delta T / (R_A + R_B)$.', 'The temperature drops across layer A by $q R_A$ from the inside face; subtract that from the inside temperature.'],
        why: '$R_A = ' + L1 + '/' + fx(m1[1], 1) + ' = ' + fx(R1, 3) + '$ and $R_B = ' + fx(L2, 1) + '/' + fx(ins[1], 2) + ' = ' + fx(R2, 3) + '$ h·ft²·°F/Btu. The flux is $q = (' + ti + ' - ' + e10P(to, 0) + ')/' + fx(R1 + R2, 3) + ' = ' + fx(q, 3) + '$ Btu/(h·ft²). The drop across A is $q R_A = ' + fx(q * R1, 2) + '$°F, so the joint is at $' + ti + ' - ' + fx(q * R1, 2) + ' = ' + fx(Ti, 2) + '$°F, or ' + fx(Ti, 1) + '°F. Almost the whole drop falls across the insulation, so the joint stays close to the inside temperature.',
        meta: { kind: kind, k1: m1[1], L1: L1, k2: ins[1], L2: L2, ti: ti, to: to },
      });
    }
    if (kind === 'combined') {
      const A = r.step(20, 120, 10), ta = r.int(70, 74), ts = r.int(44, 58), tr = ta - r.int(1, 4), hc = r.pick([0.9, 1.1, 1.3, 1.5]), hr = r.pick([0.6, 0.7, 0.8, 0.9]), proj = r.pick(E10PROJ);
      const Qc = hc * A * (ta - ts), Qr = hr * A * (tr - ts), Q = Qc + Qr;
      return e10Num({
        prompt: 'The inside surface of ' + (A === 80 ? 'an ' : 'a ') + A + '-ft² window in ' + proj + ' is at ' + ts + '°F. The room air is at ' + ta + '°F, and the other room surfaces that the glass sees (their mean radiant temperature) are at ' + tr + '°F. The convective coefficient at the glass is $h_c = ' + fx(hc, 1) + '$ Btu/(h·ft²·°F), and the linearized radiative coefficient is $h_r = ' + fx(hr, 1) +
          '$ Btu/(h·ft²·°F). Heat reaches the glass surface by convection from the air, $Q_c = h_c A (t_a - t_s)$, and by radiation from the room surfaces, $Q_r = h_r A (t_r - t_s)$.' + fig(e10GlassFig()) + 'Find the total heat delivered to the glass surface, to the nearest 10 Btu/h.',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Compute the convective part and the radiative part separately: each uses its own temperature difference to the glass surface.', 'Add the two heat flows; the two modes work in parallel at the surface.'],
        why: '$Q_c = ' + fx(hc, 1) + ' \\times ' + A + ' \\times (' + ta + ' - ' + ts + ') = ' + tnum(Qc, 0) + '$ Btu/h and $Q_r = ' + fx(hr, 1) + ' \\times ' + A + ' \\times (' + tr + ' - ' + ts + ') = ' + tnum(Qr, 0) + '$ Btu/h. Their sum is ' + fmtc(Q, 0) + ' Btu/h, or ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10. Radiation supplies ' + fx(100 * Qr / Q, 0) + '% of it, which is why a cold window chills a person even when the air is warm.',
        meta: { kind: kind, A: A, ta: ta, ts: ts, tr: tr, hc: hc, hr: hr },
      });
    }
    if (kind === 'layers-table') {
      // four layers from inside to outside, each with a realistic thickness
      const GY = ['gypsum board', 1.1, [0.5, 0.625]], BT = ['mineral wool batt', 0.26, [3.5, 5.5]], PL = ['plywood sheathing', 0.8, [0.625, 0.75]], FM = ['rigid foam board', 0.2, [1, 1.5, 2, 2.5]],
        BR = ['face brick', 5.0, [3.5, 4]], CB = ['concrete block', 6.5, [6, 8]], WS = ['wood siding', 0.9, [0.75]];
      const tpl = r.pick([[GY, BT, PL, WS], [GY, BT, FM, BR], [GY, CB, FM, BR], [GY, BT, PL, BR], [GY, BT, FM, WS]]);
      const lay = tpl.map(function (l) { return [l[0], l[1]]; }), th = tpl.map(function (l) { return r.pick(l[2]); });
      const Rs = lay.map(function (l, i) { return roundTo(th[i] / l[1], 2); }), tot = e10Sum(Rs) + 0.68 + 0.17, ti = r.int(68, 72), to = r.step(-5, 30, 5), q = roundTo((ti - to) / roundTo(tot, 2), 2), proj = r.pick(E10PROJ);
      const rows = lay.map(function (l, i) { return [l[0], e10N(th[i], 3), fx(l[1], l[1] < 1 ? 2 : 1), e10B(Rs[i], 2)]; });
      rows.push(['Total R with both air films (R-0.68 inside, R-0.17 outside)', '—', '—', e10B(tot, 2, 0.02)]);
      rows.push(['Heat flux $q = \\Delta T / R_{total}$ (Btu/(h·ft²))', '—', '—', e10B(q, 2, 0.005)]);
      return tb({
        prompt: 'A wall in ' + proj + ' is built of the four layers below, listed from inside to outside. Find the R-value of each layer from its thickness and conductivity, $R = L/k$, rounding each to two decimal places. Then add the rounded R-values and the two air films (R-0.68 inside and R-0.17 outside) to get the total, and find the steady heat flux $q$ when the inside air is at ' + ti + '°F and the outside air at ' + e10S(to, 0) +
          '°F, using the rounded total. Give every entry to two decimal places.',
        header: ['Layer', 'Thickness (in.)', 'k (Btu·in./(h·ft²·°F))', 'Entry'], rows: rows,
        hints: ['Divide each thickness in inches by its conductivity to get the layer\'s R-value.', 'Add the four R-values and the two films (layers in series add), then divide the temperature difference by the total R to get the flux.'],
        why: 'Each $R = L/k$: ' + lay.map(function (l, i) { return l[0] + ' ' + e10N(th[i], 3) + '/' + fx(l[1], 2) + ' = ' + fx(Rs[i], 2); }).join('; ') + '. The total is ' + fx(e10Sum(Rs), 2) + ' + 0.68 + 0.17 = ' + fx(tot, 2) + '. The flux is $(' + ti + ' - ' + e10P(to, 0) + ')/' + fx(tot, 2) + ' = ' + fx(q, 2) + '$ Btu/(h·ft²).',
        meta: { kind: kind, th: th, k: lay.map(function (l) { return l[1]; }), films: [0.68, 0.17], ti: ti, to: to },
      });
    }
    if (kind === 'mode-mc') {
      const s = r.pick(E10MODES), ta = r.int(70, 74), ws = r.pick([20, 25, 30, 35]), th = r.pick([8, 12]);
      const fill = function (t) { return t.replace('{ta}', ta).replace('{ws}', ws).replace('{th}', th); };
      return mc(r, {
        prompt: fill(s.sit) + ' Which statement best explains it?',
        right: s.right, wrong: s.wrong,
        hints: ['Ask whether the heat moves through a solid, with a moving fluid, or across a gap by electromagnetic waves.', 'Find what is unusual in the situation described (a cold surface, a gap, a moving fluid) and ask which mode its temperature difference drives.'],
        why: s.right + ' The other statements fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10MODEWHY[E10MODES.indexOf(s)][i]; }).join(' ') ,
        meta: { kind: kind, mode: s.mode, ta: ta },
      });
    }
    // share-mc: the share of the heat reaching a cold surface that arrives by radiation
    const ta = r.int(70, 74), tr = ta - r.int(1, 5), ts = r.int(45, 60), hc = r.pick([0.8, 1.0, 1.2, 1.5]), hr = r.pick([0.6, 0.8, 1.0, 1.2]), proj = r.pick(E10PROJ);
    const Qc = hc * (ta - ts), Qr = hr * (tr - ts), right = 100 * Qr / (Qc + Qr), e1 = 100 * hr / (hc + hr), e2 = 100 * Qc / (Qc + Qr), e3 = 100 * Qr / Qc;
    const vals = [right, e1, e2, e3].map(function (x) { return Math.round(x); });
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A cold exterior wall surface in ' + proj + ' is at ' + ts + '°F. The room air is at ' + ta + '°F, and the other room surfaces (the mean radiant temperature) are at ' + tr + '°F. Heat reaches the cold surface by convection from the air, with $h_c = ' + fx(hc, 1) + '$ Btu/(h·ft²·°F), and by radiation from the room surfaces, with a linearized $h_r = ' + fx(hr, 1) +
        '$ Btu/(h·ft²·°F). What percentage of the heat that reaches the surface arrives by radiation?',
      right: vals[0] + '%', wrong: vals.slice(1).map(function (v) { return v + '%'; }),
      hints: ['Each mode\'s heat flux per ft² is its coefficient times its own temperature difference to the surface.', 'The radiative share is the radiative flux divided by the sum of the two fluxes.'],
      why: 'Convection: $' + fx(hc, 1) + ' \\times (' + ta + ' - ' + ts + ') = ' + fx(Qc, 2) + '$ Btu/(h·ft²); radiation: $' + fx(hr, 1) + ' \\times (' + tr + ' - ' + ts + ') = ' + fx(Qr, 2) + '$. The radiative share is $' + fx(Qr, 2) + '/(' + fx(Qc + Qr, 2) + ') = ' + vals[0] + '\\%$. ' + vals[1] + '% compares the coefficients only, as though both modes had the same temperature difference; ' + vals[2] +
        '% is the convective share; ' + vals[3] + '% is the ratio of radiation to convection rather than a share of the total.',
      meta: { kind: kind, ta: ta, tr: tr, ts: ts, hc: hc, hr: hr },
    });
  };

  // ---------- C10-04 R-values and U-factors ----------
  const E10L = {
    gyp: { name: 'gypsum board', fill: 'gypsum', k: 1.1, t: 0.5, R: 0.45 },
    batt: { name: 'mineral wool batt', fill: 'insulation', k: 0.26 },
    foam: { name: 'rigid foam board', fill: 'rigid', k: 0.2 },
    ply: { name: 'plywood sheathing', fill: 'plywood', k: 0.8, t: 0.5, R: 0.62 },
    air: { name: 'ventilated air space', fill: 'none', k: null, t: 1, R: 1.0 },
    brick: { name: 'face brick', fill: 'brick', k: 5.0, t: 3.625, R: 0.73 },
    cmu: { name: 'concrete block', fill: 'cmu', k: 6.5, t: 7.625, R: 1.17 },
    siding: { name: 'wood siding', fill: 'wood', k: 0.9, t: 0.75, R: 0.83 },
  };
  const E10TEMPL = [['gyp', 'batt', 'ply', 'siding'], ['gyp', 'batt', 'ply', 'foam', 'siding'], ['gyp', 'batt', 'ply', 'foam', 'air', 'brick'], ['gyp', 'foam', 'cmu', 'brick'], ['gyp', 'batt', 'ply', 'air', 'brick']];
  // one assembly from a template: layers [{key, name, fill, k, t, R}] with the insulation's R drawn from its list
  function e10Assy(r, tm) {
    return tm.map(function (key) {
      const b = E10L[key], o = { key: key, name: b.name, fill: b.fill, k: b.k, t: b.t, R: b.R };
      if (key === 'batt') { o.t = r.pick([3.5, 5.5]); o.R = o.t === 3.5 ? r.pick([11, 13, 15]) : r.pick([19, 21, 23]); }
      if (key === 'foam') { o.R = r.pick([5, 7.5, 10, 12.5, 15]); o.t = o.R / 5; }
      return o;
    });
  }
  // a plan section of a framed wall (not to scale): inside at the bottom; studs and cavities between gypsum board and sheathing
  function e10FramedFig(depth, hasCont) {
    const d = dw(640, 250, 'Plan section of a framed wall: inside at the bottom (not to scale)'), x0 = 200, x1 = 600;
    const bands = [['Gypsum board', 'gypsum', 18], ['Studs and batts', null, 90], ['Plywood sheathing', 'plywood', 16]].concat(hasCont ? [['Continuous insulation', 'rigid', 30]] : []).concat([['Siding', 'wood', 14]]);
    let y = 205;
    bands.forEach(function (b) {
      y -= b[2];
      if (b[1]) d.shapes.push(sRect(null, x0, y, x1 - x0, b[2], { fill: b[1], weight: 2 }));
      else {
        d.shapes.push(sRect(null, x0, y, x1 - x0, b[2], { fill: 'insulation', weight: 2 }));
        [0, 1, 2].forEach(function (k) { d.shapes.push(sRect(null, x0 + k * (x1 - x0 - 22) / 2, y, 22, b[2], { fill: 'wood', weight: 2 })); });
      }
      d.shapes.push(sText(x0 - 8, y + b[2] / 2, b[0], { anchor: 'end', size: 12 }));
    });
    d.shapes.push(sText(x0, 232, 'Inside', { size: 13 })); d.shapes.push(sText(x0, y - 14, 'Outside', { size: 13 }));
    return d;
  }
  // the parallel-path effective R of a framed wall
  function e10Framed(p) {
    const base = 0.68 + 0.45 + 0.62 + 0.14 + 0.17 + (p.Rc || 0), Rcav = base + p.Rn, Rfr = base + 1.25 * p.d, U = (1 - p.f) / Rcav + p.f / Rfr;
    return { Rcav: Rcav, Rfr: Rfr, U: U, Reff: 1 / U };
  }
  function e10FramedText(p, proj) {
    return 'A wall of ' + proj + ' is framed with 2×' + (p.d === 3.5 ? '4' : '6') + ' studs (' + p.d + ' in. deep) with R-' + p.Rn + ' batts in the cavities. From inside to outside the layers are: the inside air film (R-0.68), gypsum board (R-0.45), the stud or batt, plywood sheathing (R-0.62), ' +
      (p.Rc ? 'continuous rigid insulation (R-' + p.Rc + ') across the studs and cavities, ' : '') + 'wood siding (R-0.14) and the outside air film (R-0.17). The studs are R-1.25 per inch of depth, and the framing (studs, plates and headers) takes ' + pct(p.f, 0) + ' of the wall area. ';
  }

  G['C10-04'] = function (r) {
    const kind = r.pick(['wall-table', 'parallel', 'cont-gain', 'percent-nominal', 'series-mc', 'hot-bridge', 'hot-mostR']);
    if (kind === 'wall-table') {
      const tm = r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[2], E10TEMPL[4]]), proj = r.pick(E10PROJ);
      const rin = { gyp: 0.9, batt: r.pick([3.6, 3.7, 4.0]), ply: 1.25, foam: 5, brick: 0.2 };
      const th = { gyp: 0.5, batt: r.pick([3.5, 5.5]), ply: 0.5, foam: r.pick([1, 1.5, 2, 2.5]), brick: 3.625 };
      const rows = [['Inside air film', '—', '—', '0.680']], Rs = [0.68], blanks = [], desc = [];
      tm.forEach(function (key) {
        if (rin[key] !== undefined) {
          const R = roundTo(th[key] * rin[key], 3); Rs.push(R); blanks.push(R);
          rows.push([e10Cap(E10L[key].name), fx(th[key], th[key] === 3.625 ? 3 : 1), fx(rin[key], 2), e10B(R, 3)]);
          desc.push(E10L[key].name + ' ' + e10N(th[key], 3) + ' × ' + fx(rin[key], 2) + ' = ' + fx(R, 3));
        } else {
          const fixedR = key === 'air' ? 0.9 : 0.14; Rs.push(fixedR);
          rows.push([key === 'air' ? 'Ventilated air space' : 'Wood siding', '—', '—', fx(fixedR, 3)]);
        }
      });
      rows.push(['Outside air film', '—', '—', '0.170']); Rs.push(0.17);
      const tot = roundTo(e10Sum(Rs), 3), U = roundTo(1 / tot, 3);
      rows.push(['Total R of the wall', '—', '—', e10B(tot, 3, 0.002)]);
      rows.push(['U-factor, $1/R_{total}$ (Btu/(h·ft²·°F))', '—', '—', e10B(U, 3, 0.0005)]);
      return tb({
        prompt: 'The wall of ' + proj + ' has the layers below, from inside to outside. For each layer with a thickness and an R-value per inch, find its R-value as thickness × R per inch; the other layers have their R-values given. Round each R-value to three decimal places and carry the rounded values. Then find the total R-value of the wall (air films included) and its U-factor, also to three decimal places.',
        header: ['Layer', 'Thickness (in.)', 'R per inch', 'R (h·ft²·°F/Btu)'], rows: rows,
        hints: ['A layer\'s R-value is its thickness times its R per inch; layers and air films in series add their R-values.', 'The U-factor is the reciprocal of the total R-value, which includes both air films.'],
        why: 'Layer R-values: ' + desc.join('; ') + '. Adding every layer and both films (0.68 and 0.17): $R_{total} = ' + fx(tot, 3) + '$, so $U = 1/' + fx(tot, 3) + ' = ' + fx(U, 3) + '$ Btu/(h·ft²·°F). Resistances add in series; U-factors never do.',
        meta: { kind: kind, layers: tm.map(function (key) { return rin[key] !== undefined ? { t: th[key], rin: rin[key] } : { R: key === 'air' ? 0.9 : 0.14 }; }), films: [0.68, 0.17] },
      });
    }
    if (kind === 'parallel' || kind === 'cont-gain' || kind === 'percent-nominal') {
      const d = r.pick([3.5, 5.5]), Rn = d === 3.5 ? r.pick([11, 13, 15]) : r.pick([19, 21, 23]), f = r.pick([0.15, 0.2, 0.22, 0.25]), proj = r.pick(E10PROJ);
      const Rc = kind === 'cont-gain' ? r.pick([5, 7.5, 10]) : kind === 'parallel' ? r.pick([0, 0, 5, 7.5]) : 0;
      const p = { d: d, Rn: Rn, f: f, Rc: Rc }, w = e10Framed(p), w0 = e10Framed({ d: d, Rn: Rn, f: f, Rc: 0 });
      const meta = { kind: kind, d: d, Rn: Rn, f: f, Rc: Rc };
      const txt = e10FramedText(p, proj) + 'Use the parallel-path method, $U_{avg} = f_{cav}/R_{cav} + f_{fr}/R_{fr}$ and $R_{eff} = 1/U_{avg}$, where each path\'s R-value includes every layer and both air films.' + fig(e10FramedFig(d, Rc > 0)) +
        'The figure shows a plan section of the wall: the studs and the batts between them lie between the gypsum board and the sheathing. ';
      const steps = 'Cavity path: $R_{cav} = ' + fx(w.Rcav, 2) + '$; framing path: $R_{fr} = ' + fx(w.Rfr, 2) + '$ (the stud is $1.25 \\times ' + d + ' = ' + fx(1.25 * d, 3) + '$). $U_{avg} = ' + fx(1 - f, 2) + '/' + fx(w.Rcav, 2) + ' + ' + fx(f, 2) + '/' + fx(w.Rfr, 2) + ' = ' + fx(w.U, 4) + '$, so $R_{eff} = ' + fx(w.Reff, 2) + '$. ';
      const hn = ['Build two R-values: one along the cavity (with the batt) and one along the framing (with the stud\'s R-value in place of the batt).', 'Weight the U-factors, not the R-values, by area: $U_{avg} = f_{cav}/R_{cav} + f_{fr}/R_{fr}$.'];
      if (kind === 'parallel') return e10Num({ prompt: txt + 'Find the effective R-value of the wall, to the nearest 0.1.', v: w.Reff, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu', hints: hn, why: steps + 'To the nearest 0.1 that is ' + fx(w.Reff, 1) + '. The effective R is lower than the cavity path\'s ' + fx(w.Rcav, 2) + ' because the framing path is much weaker.', meta: meta });
      if (kind === 'percent-nominal') {
        return e10Num({ prompt: txt + 'Express the effective R-value of the wall as a percentage of the batts\' nominal R-' + Rn + ', to the nearest whole number.', v: 100 * w.Reff / Rn, d: 0, tol: '1', unit: '%',
          hints: hn, why: steps + 'The effective R-value is $' + fx(w.Reff, 2) + '/' + Rn + ' = ' + fx(100 * w.Reff / Rn, 1) + '\\%$ of the nominal R-' + Rn + ', or ' + fx(100 * w.Reff / Rn, 0) + '% to the nearest whole number. The wall performs far below the number printed on the batts.', meta: meta });
      }
      const gain = w.Reff - w0.Reff;
      return e10Num({ prompt: txt + 'Find the effective R-value of this wall and of the same wall without its continuous insulation. By how much does the R-' + Rc + ' continuous insulation raise the effective R-value, to the nearest 0.1?', v: gain, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu',
        hints: ['Find the effective R-value twice: once without the continuous insulation and once with it.', 'The insulation is in series with both paths, so add its R-value to $R_{cav}$ and to $R_{fr}$ before averaging the U-factors.'],
        why: 'Without it: $R_{cav} = ' + fx(w0.Rcav, 2) + '$, $R_{fr} = ' + fx(w0.Rfr, 2) + '$, $R_{eff} = ' + fx(w0.Reff, 2) + '$. With it: $R_{cav} = ' + fx(w.Rcav, 2) + '$, $R_{fr} = ' + fx(w.Rfr, 2) + '$, $R_{eff} = ' + fx(w.Reff, 2) + '$. The gain is ' + fx(gain, 2) + ', or ' + fx(gain, 1) + ' to the nearest 0.1, which exceeds the ' + Rc + ' that was added because the foam also covers the studs, the weak path.', meta: meta });
    }
    if (kind === 'series-mc') {
      const tm = r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[2], E10TEMPL[4]]), a = e10Assy(r, tm), proj = r.pick(E10PROJ);
      const Rl = a.map(function (l) { return l.R; }), sum = e10Sum(Rl), tot = sum + 0.85, ins = a.filter(function (l) { return l.key === 'batt' || l.key === 'foam'; });
      const right = 1 / tot, e1 = e10Sum(Rl.concat([0.68, 0.17]).map(function (R) { return 1 / R; })), e2 = 1 / sum, e3 = 1 / e10Sum(ins.map(function (l) { return l.R; }));
      const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 4); });
      if (!spread(vals, 0.02)) again();
      const L = 'ABCDEFG', f = function (x) { return 'U = ' + fx(x, 4); };
      const layers = a.map(function (l, i) { return { fill: l.fill, w: l.t, label: L[i] }; });
      return mc(r, {
        prompt: 'The wall of ' + proj + ' has these layers from inside to outside: ' + a.map(function (l, i) { return L[i] + ' ' + l.name + ' (R-' + e10N(l.R, 2) + ')'; }).join(', ') + '. The inside air film is R-0.68 and the outside air film is R-0.17 (all in h·ft²·°F/Btu). The wall has no framing. What is its U-factor in Btu/(h·ft²·°F)?' + fig(e10WallFig(layers, 'Wall section, inside at left (not to scale)', { h: 230 })),
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Layers in series add their R-values, and the air films are layers too.', 'The U-factor is the reciprocal of the total R-value, never the sum of the layers\' U-factors.'],
        why: 'The total is $' + a.map(function (l) { return e10N(l.R, 2); }).concat(['0.68', '0.17']).join(' + ') + ' = ' + fx(tot, 2) + '$, so $U = 1/' + fx(tot, 2) + ' = ' + fx(right, 4) + '$. ' + fx(e1, 4) + ' adds the U-factors of the layers and films; ' + fx(e2, 4) + ' leaves out both air films; ' + fx(e3, 4) + ' counts only the insulation\'s R-value and ignores every other layer.',
        meta: { kind: kind, R: Rl, films: [0.68, 0.17] },
      });
    }
    // hotspots on a wall section
    const letters = 'ABCDEFGH';
    if (kind === 'hot-bridge') {
      const a = e10Assy(r, r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[3], E10TEMPL[2]])), insI = a.findIndex(function (l) { return l.key === 'batt' || l.key === 'foam'; });
      const bt = r.pick([['dense concrete slab edge', 12, 'concrete', 44, 36], ['steel shelf angle', 310, 'steel', 30, 0], ['steel clip', 310, 'steel', 26, 0]]);
      const ids = r.shuffle(letters.slice(0, a.length + 1).split('')), idL = ids.slice(0, a.length), idB = ids[a.length];
      const layers = a.map(function (l, i) { return { id: idL[i], fill: l.fill, w: l.t, label: idL[i] }; });
      const d = e10WallFig(layers, 'Wall section, inside at left (not to scale)');
      const xb = d.pos[insI][0], xe = d.pos[a.length - 1][1] + bt[4], ym = d.y0 + 52;
      d.shapes.push(sRect(idB, xb, ym - bt[3] / 2, xe - xb, bt[3], { fill: bt[2], weight: 2, label: idB }));
      const legend = a.map(function (l, i) { return '| ' + idL[i] + ' | ' + e10Cap(l.name) + ' | ' + (l.k == null ? '—' : fx(l.k, l.k < 1 ? 2 : 1)) + ' |'; }).concat(['| ' + idB + ' | ' + e10Cap(bt[0]) + ' | ' + bt[1] + ' |']).sort().join('\n');
      return hot({
        prompt: 'The section below is a wall of an invented building, inside at the left, with the lettered elements listed in the table (conductivity $k$ in Btu·in./(h·ft²·°F)). One element passes through the insulated part of the wall.\n\n| Element | Material | $k$ |\n|---|---|---:|\n' + legend +
          '\n\nClick the thermal bridge: the element that crosses the insulation and carries heat through it far faster than the insulation does.',
        drawing: d, answer: [idB],
        hints: ['A thermal bridge is a path of high conductivity that crosses the insulation, in parallel with it rather than in series.', 'Compare the conductivities in the table and look for the element that reaches across the insulation layer.'],
        why: 'Element ' + idB + ', the ' + bt[0] + ' ($k = ' + bt[1] + '$), runs through the insulated layer, so heat flows through it in parallel with the insulation ($k = ' + fx(a[insI].k, 2) + '$), about ' + fmtc(bt[1] / a[insI].k, 0) + ' times as readily. The layers lie in series with the insulation and do not bypass it, so they are not bridges.',
        meta: { kind: kind, ids: idL.concat([idB]), bridge: idB, ks: a.map(function (l) { return l.k; }).concat([bt[1]]), insulation: idL[insI] },
      });
    }
    // hot-mostR: the layer that adds the most R
    const a = e10Assy(r, r.pick(E10TEMPL)), ids = r.shuffle(letters.slice(0, a.length).split(''));
    const Rs = a.map(function (l) { return l.R; }), sorted = Rs.slice().sort(function (x, y) { return y - x; });
    if (sorted[0] - sorted[1] < 1) again();
    const ans = ids[Rs.indexOf(sorted[0])];
    const layers = a.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.t, label: ids[i] }; });
    const legend = a.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.t, 3) + ' | ' + e10N(l.R, 2) + ' |'; }).sort().join('\n');
    return hot({
      prompt: 'The section below is a wall of an invented clinic, inside at the left. The layers are lettered; their thicknesses (in.) and R-values (h·ft²·°F/Btu) are in the table.\n\n| Layer | Material | Thickness (in.) | R-value |\n|---|---|---:|---:|\n' + legend + '\n\nClick the layer that adds the most R-value to the wall.',
      drawing: e10WallFig(layers, 'Wall section, inside at left (not to scale)'), answer: [ans],
      hints: ['In a series wall every layer adds its own R-value; the thickest layer on the drawing is not necessarily the one with the most R.', 'Compare the R-value column, not the drawn widths (the drawing is not to scale).'],
      why: 'The R-values are ' + a.map(function (l, i) { return ids[i] + ' ' + e10N(l.R, 2); }).sort().join(', ') + '. Layer ' + ans + ' (' + a[Rs.indexOf(sorted[0])].name + ', R-' + e10N(sorted[0], 2) + ') adds the most; the next is R-' + e10N(sorted[1], 2) + '. Every other layer adds no more than that, so a layer\'s drawn width is not a guide to its R-value.',
      meta: { kind: kind, ids: ids, R: Rs },
    });
  };

  // ---------- C10-05 Heat loss ----------
  function e10House(r) {
    const L = r.step(24, 48, 4), W = r.step(20, 32, 4), H = r.pick([8, 9, 10]), nw = r.int(4, 8), aw = r.pick([12, 15, 20]), nd = 2, ad = 20;
    const o = { L: L, W: W, H: H, nw: nw, aw: aw, nd: nd, ad: ad, Uw: r.pick([0.045, 0.05, 0.06, 0.08]), Ug: r.pick([0.3, 0.35, 0.4, 0.5]), Ud: r.pick([0.2, 0.3, 0.4]), Ur: r.pick([0.025, 0.03, 0.035, 0.05]), F: r.pick([0.4, 0.5, 0.6]),
      ach: r.pick([0.3, 0.4, 0.5, 0.6]), ti: 70, to: r.step(-10, 30, 5) };
    o.dT = o.ti - o.to; o.gross = 2 * (L + W) * H; o.Awin = nw * aw; o.Adoor = nd * ad; o.Anet = o.gross - o.Awin - o.Adoor; o.P = 2 * (L + W); o.V = L * W * H; o.Af = L * W;
    o.UAw = o.Uw * o.Anet; o.UAg = o.Ug * o.Awin; o.UAd = o.Ud * o.Adoor; o.UAr = o.Ur * o.Af; o.UAf = o.F * o.P; o.UAenv = o.UAw + o.UAg + o.UAd + o.UAr + o.UAf;
    o.cfm = o.ach * o.V / 60; o.UAinf = 1.08 * o.cfm;
    return o;
  }
  function e10HousePlan(h) {
    const d = dw(640, 330, 'Plan of the building (not to scale)'), sc = Math.min(400 / h.L, 190 / h.W), x0 = 130, y0 = 60, w = h.L * sc, hh = h.W * sc;
    d.shapes.push(sRect(null, x0, y0, w, hh, { weight: 3 }));
    const sides = [[x0 + w * 0.2, y0, x0 + w * 0.34, y0], [x0 + w * 0.62, y0, x0 + w * 0.76, y0], [x0 + w * 0.2, y0 + hh, x0 + w * 0.34, y0 + hh], [x0 + w * 0.62, y0 + hh, x0 + w * 0.76, y0 + hh],
      [x0, y0 + hh * 0.3, x0, y0 + hh * 0.5], [x0 + w, y0 + hh * 0.3, x0 + w, y0 + hh * 0.5], [x0, y0 + hh * 0.7, x0, y0 + hh * 0.85], [x0 + w, y0 + hh * 0.7, x0 + w, y0 + hh * 0.85]];
    for (let i = 0; i < Math.min(h.nw, sides.length); i++) d.shapes.push(sWindow(sides[i][0], sides[i][1], sides[i][2], sides[i][3]));
    d.shapes.push(sDoor(x0 + w * 0.46, y0 + hh, 24, 270, 'right'));
    d.shapes.push(sDoor(x0 + w * 0.46, y0, 24, 90, 'left'));
    d.shapes.push(sDim(x0, y0 + hh + 34, x0 + w, y0 + hh + 34, h.L + '′-0″', 0));
    d.shapes.push(sDim(x0 + w + 40, y0, x0 + w + 40, y0 + hh, h.W + '′-0″', 0));
    d.shapes.push(sNorth(x0 - 50, y0 + 20, 16));
    return d;
  }
  function e10HouseIntro(h, proj) {
    return e10Cap(proj) + ' is a one-story building ' + h.L + ' ft by ' + h.W + ' ft in plan with ' + h.H + '-ft walls, and has ' + h.nw + ' windows of ' + h.aw + ' ft² each and ' + h.nd + ' doors of ' + h.ad + ' ft² each. Its U-factors in Btu/(h·ft²·°F) are ' + e10N(h.Uw, 3) + ' for the walls, ' + e10N(h.Ug, 2) + ' for the windows, ' + e10N(h.Ud, 2) + ' for the doors and ' + e10N(h.Ur, 3) +
      ' for the roof and ceiling; the slab edge loses heat at $F = ' + fx(h.F, 1) + '$ Btu/(h·ft·°F) of perimeter. ';
  }

  G['C10-05'] = function (r) {
    const kind = r.pick(['env-table', 'infiltration', 'ventilation', 'total-design', 'total-mc']);
    const h = e10House(r), proj = r.pick(E10PROJ);
    const hm = { kind: kind, L: h.L, W: h.W, H: h.H, nw: h.nw, aw: h.aw, nd: h.nd, ad: h.ad, Uw: h.Uw, Ug: h.Ug, Ud: h.Ud, Ur: h.Ur, F: h.F, ach: h.ach, ti: h.ti, to: h.to };
    if (kind === 'env-table') {
      const A = h.Anet, uw = roundTo(h.Uw * A, 1), ug = roundTo(h.UAg, 1), ud = roundTo(h.UAd, 1), ur = roundTo(h.UAr, 1), uf = roundTo(h.UAf, 1), tot = roundTo(uw + ug + ud + ur + uf, 1), Q = roundTo(tot * h.dT, 1);
      const tolQ = Math.round((0.25 * h.dT + 0.05) * 100) / 100;
      const rows = [['Net wall (gross wall minus windows and doors)', e10B(A, 1), e10N(h.Uw, 3), e10B(uw, 1)], ['Windows', h.Awin, e10N(h.Ug, 2), e10B(ug, 1)], ['Doors', h.Adoor, e10N(h.Ud, 2), e10B(ud, 1)],
        ['Roof and ceiling', h.Af, e10N(h.Ur, 3), e10B(ur, 1)], ['Slab edge (perimeter)', h.P, fx(h.F, 1), e10B(uf, 1)], ['Total UA', '—', '—', e10B(tot, 1, 0.3)], ['Design heat loss $Q$ (Btu/h) at $\\Delta T = ' + h.dT + '$°F', '—', '—', e10B(Q, 1, tolQ)]];
      return tb({
        prompt: e10HouseIntro(h, proj) + 'Indoor design temperature is ' + h.ti + '°F and the outdoor design temperature is ' + e10S(h.to, 0) + '°F. Find the net wall area (the gross wall area minus the windows and doors), the UA of each component ($U \\times A$, or $F \\times$ perimeter for the slab edge), the total UA and the design heat loss $Q = UA_{total}\\,\\Delta T$. Round every UA to one decimal place, carry the rounded values and give every entry to one decimal place.' + fig(e10HousePlan(h)) +
          'The plan shows the walls with their windows and doors and the building\'s two dimensions (infiltration is not part of this table).',
        header: ['Component', 'Area (ft²) or perimeter (ft)', '$U$ or $F$', 'UA (Btu/(h·°F))'], rows: rows,
        hints: ['The gross wall area is the perimeter times the wall height; subtract every window and door so that no area is counted twice.', 'Multiply each area by its U-factor (the slab edge: perimeter times $F$), add them for the total UA, then multiply by the temperature difference.'],
        why: 'Gross wall: $' + h.P + ' \\times ' + h.H + ' = ' + h.gross + '$ ft²; net wall: $' + h.gross + ' - ' + h.Awin + ' - ' + h.Adoor + ' = ' + A + '$ ft². UA: walls $' + e10N(h.Uw, 3) + ' \\times ' + A + ' = ' + fx(uw, 1) + '$; windows $' + e10N(h.Ug, 2) + ' \\times ' + h.Awin + ' = ' + fx(ug, 1) + '$; doors ' + fx(ud, 1) + '; roof $' + e10N(h.Ur, 3) + ' \\times ' + h.Af + ' = ' + fx(ur, 1) + '$; slab edge $' + fx(h.F, 1) + ' \\times ' + h.P + ' = ' + fx(uf, 1) + '$. Total $UA = ' + fx(tot, 1) + '$ Btu/(h·°F), and $Q = ' + fx(tot, 1) + ' \\times ' + h.dT + ' = ' + tnum(Q, 1) + '$ Btu/h.',
        meta: hm,
      });
    }
    if (kind === 'infiltration') {
      const Q = 1.08 * h.cfm * h.dT;
      return e10Num({
        prompt: e10Cap(proj) + ' is ' + h.L + ' ft by ' + h.W + ' ft in plan with ' + h.H + '-ft ceilings. An air-leakage study estimates that outdoor air leaks in at an average of ' + fx(h.ach, 1) + ' air changes per hour. The indoor design temperature is ' + h.ti + '°F and the outdoor design temperature is ' + e10S(h.to, 0) +
          '°F. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ and $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$. Find the design heat loss caused by infiltration, to the nearest 10 Btu/h.' + fig(e10HousePlan(h)) + 'The plan shows the building\'s plan dimensions.',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Find the volume of the building first, then the airflow in cfm; the 60 converts air changes per hour to cubic feet per minute.', 'Then the sensible heat needed to warm that air is $1.08 \\times \\text{cfm} \\times \\Delta T$.'],
        why: '$V = ' + h.L + ' \\times ' + h.W + ' \\times ' + h.H + ' = ' + tnum(h.V, 0) + '$ ft³. $\\text{cfm} = ' + fx(h.ach, 1) + ' \\times ' + tnum(h.V, 0) + ' / 60 = ' + tnum(h.cfm, 1) + '$. $\\Delta T = ' + h.ti + ' - ' + e10P(h.to, 0) + ' = ' + h.dT + '$°F. $Q = 1.08 \\times ' + tnum(h.cfm, 1) + ' \\times ' + h.dT + ' = ' + tnum(Q, 0) + '$ Btu/h, or ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10.',
        meta: hm,
      });
    }
    const Rp = r.pick([5, 7.5, 10]), Ra = r.pick([0.06, 0.12, 0.18]), occ = r.step(10, 60, 5), Af = r.step(800, 3000, 100), eps = r.pick([0, 0.5, 0.6, 0.7, 0.75]);
    const cfmv = Rp * occ + Ra * Af, Qv = 1.08 * cfmv * h.dT * (1 - eps);
    if (kind === 'ventilation') {
      return e10Num({
        prompt: 'A meeting hall in ' + proj + ' has ' + occ + ' occupants and ' + fmtc(Af, 0) + ' ft² of floor. For this problem, the code in force is taken to require outdoor air of ' + fx(Rp, 1) + ' cfm per person plus ' + fx(Ra, 2) + ' cfm per ft² of floor (use these values, adapted for this problem). The outdoor air is heated from ' + e10S(h.to, 0) + '°F to ' + h.ti + '°F' +
          (eps ? ', and a heat-recovery ventilator transfers ' + pct(eps, 0) + ' of the sensible heat from the exhaust air to the incoming air, so the load is $1.08 \\times \\text{cfm} \\times \\Delta T\\,(1 - \\varepsilon)$ with $\\varepsilon = ' + fx(eps, 2) + '$' : ' with no heat recovery, so the load is $1.08 \\times \\text{cfm} \\times \\Delta T$') + '. Find the ventilation heating load, to the nearest 10 Btu/h.',
        v: Qv, d: -1, unit: 'Btu/h',
        hints: ['First find the required outdoor airflow in cfm: the people term plus the floor-area term.', 'Apply $1.08 \\times \\text{cfm} \\times \\Delta T$ and, if there is heat recovery, multiply by $(1 - \\varepsilon)$.'],
        why: 'Airflow: $' + fx(Rp, 1) + ' \\times ' + occ + ' + ' + fx(Ra, 2) + ' \\times ' + fmtc(Af, 0).replace(',', '{,}') + ' = ' + fx(cfmv, 1) + '$ cfm. $\\Delta T = ' + h.dT + '$°F. $Q = 1.08 \\times ' + fx(cfmv, 1) + ' \\times ' + h.dT + (eps ? ' \\times ' + fx(1 - eps, 2) : '') + ' = ' + tnum(Qv, 0) + '$ Btu/h, or ' + fmtc(e10Round(Qv, -1), 0) + ' Btu/h to the nearest 10.',
        meta: { kind: kind, Rp: Rp, Ra: Ra, occ: occ, Af: Af, eps: eps, ti: h.ti, to: h.to },
      });
    }
    if (kind === 'total-design') {
      const Q = (h.UAenv + h.UAinf) * h.dT + Qv;
      return e10Num({
        prompt: 'A small community room in ' + proj + ' has the envelope below (U-factors in Btu/(h·ft²·°F); the net wall area already excludes the windows and doors).\n\n| Component | Area (ft²) | $U$ |\n|---|---:|---:|\n| Net wall | ' + h.Anet + ' | ' + e10N(h.Uw, 3) + ' |\n| Windows | ' + h.Awin + ' | ' + e10N(h.Ug, 2) + ' |\n| Doors | ' + h.Adoor + ' | ' + e10N(h.Ud, 2) + ' |\n| Roof and ceiling | ' + h.Af + ' | ' + e10N(h.Ur, 3) + ' |\n\n' +
          'The slab edge adds $F P = ' + fx(h.UAf, 1) + '$ Btu/(h·°F). The building volume is ' + fmtc(h.V, 0) + ' ft³ and infiltration is ' + fx(h.ach, 1) + ' air changes per hour. Mechanical ventilation brings in ' + e10N(cfmv, 1) + ' cfm of outdoor air' + (eps ? ' through a heat-recovery ventilator with a sensible effectiveness of ' + fx(eps, 2) : ' with no heat recovery') + '. The design temperatures are ' + h.ti + '°F indoors and ' + e10S(h.to, 0) +
          '°F outdoors. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ for infiltration and $1.08 \\times \\text{cfm} \\times \\Delta T$ for both air loads' + (eps ? ' (the ventilation load is reduced by the factor $1 - \\varepsilon$ for the heat recovery)' : '') + '. Find the total design heat loss, to the nearest 100 Btu/h.',
        v: Q, d: -2, unit: 'Btu/h',
        hints: ['Add up the conduction UA of every component first, including the slab edge, then add the infiltration and ventilation loads.', 'Conduction is $UA\\,\\Delta T$; each air load is $1.08 \\times \\text{cfm} \\times \\Delta T$; the ventilation load is reduced by $(1 - \\varepsilon)$.'],
        why: 'Envelope $UA = ' + fx(h.UAw, 1) + ' + ' + fx(h.UAg, 1) + ' + ' + fx(h.UAd, 1) + ' + ' + fx(h.UAr, 1) + ' + ' + fx(h.UAf, 1) + ' = ' + fx(h.UAenv, 1) + '$ Btu/(h·°F). Infiltration: $\\text{cfm} = ' + fx(h.cfm, 1) + '$, so $1.08 \\times ' + fx(h.cfm, 1) + ' = ' + fx(h.UAinf, 1) + '$ Btu/(h·°F). Conduction plus infiltration: $(' + fx(h.UAenv + h.UAinf, 1) + ')(' + h.dT + ') = ' + tnum((h.UAenv + h.UAinf) * h.dT, 0) + '$ Btu/h. Ventilation: $' + tnum(Qv, 0) + '$ Btu/h. Total ' + fmtc(Q, 0) + ' Btu/h, or ' + fmtc(e10Round(Q, -2), 0) + ' Btu/h to the nearest 100.',
        meta: Object.assign({}, hm, { Rp: Rp, Ra: Ra, occ: occ, AfV: Af, eps: eps, cfmv: cfmv }),
      });
    }
    // total-mc: the design heat loss with infiltration only, and three real errors
    const right = (h.UAenv + h.UAinf) * h.dT, e2 = (h.UAenv + 1.08 * h.ach * h.V) * h.dT, e3 = h.UAenv * h.dT;
    // e1: the gross wall area used for the walls (windows and doors counted twice)
    const e1v = (h.UAenv - h.UAw + h.Uw * h.gross + h.UAinf) * h.dT;
    const vals = [right, e1v, e2, e3].map(function (x) { return e10Round(x, -2); });
    if (!spread(vals, 0.03)) again();
    const f = function (x) { return fmtc(x, 0) + ' Btu/h'; };
    return mc(r, {
      prompt: e10HouseIntro(h, proj) + 'Infiltration is ' + fx(h.ach, 1) + ' air changes per hour in a volume of ' + fmtc(h.V, 0) + ' ft³. The design temperatures are ' + h.ti + '°F indoors and ' + e10S(h.to, 0) + '°F outdoors. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ and $1.08 \\times \\text{cfm} \\times \\Delta T$ for the infiltration. What is the total design heat loss, conduction plus infiltration, to the nearest 100 Btu/h?' + fig(e10HousePlan(h)) + 'The plan shows the building\'s plan dimensions.',
      right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
      hints: ['Use the net wall area for the walls and keep the infiltration in cfm, not in air changes per hour.', 'The infiltration load is $1.08 \\times \\text{cfm} \\times \\Delta T$ with $\\text{cfm} = \\text{ACH} \\times V / 60$.'],
      why: 'Net wall area ' + h.Anet + ' ft²; envelope $UA = ' + fx(h.UAenv, 1) + '$; infiltration $' + fx(h.cfm, 1) + '$ cfm gives $' + fx(h.UAinf, 1) + '$ Btu/(h·°F); the total is $(' + fx(h.UAenv + h.UAinf, 1) + ')(' + h.dT + ') = ' + tnum(right, 0) + '$ Btu/h. ' + f(vals[1]) + ' applies the wall U-factor to the gross wall area, so the windows and doors are counted twice; ' + f(vals[2]) + ' takes cfm as ACH × V without dividing by 60; ' + f(vals[3]) + ' leaves out infiltration.',
      meta: hm,
    });
  };

  // ---------- C10-06 Solar geometry ----------
  // a trig function of an angle in degrees, as TeX: \sin 44^\circ, or \sin(-17.91^\circ) for a negative angle
  function e10Trig(fn, x, d) { return x < 0 ? '\\' + fn + '(' + fx(x, d) + '^\\circ)' : '\\' + fn + ' ' + fx(x, d) + '^\\circ'; }
  const E10DATES = [[1, 20], [2, 15], [3, 21], [4, 15], [5, 20], [6, 21], [7, 25], [8, 21], [9, 21], [10, 15], [11, 10], [12, 21]];
  const E10CARD = { 180: 'south', 135: 'southeast', 150: 'south-southeast', 160: 'south-southeast', 200: 'south-southwest', 210: 'south-southwest', 225: 'southwest', 240: 'west-southwest', 90: 'east', 270: 'west' };
  function e10Sun(lat, m, d, hour) {
    const n = dayOfYear(m, d), dec = declination(n);
    return { n: n, dec: dec, alt: solarAlt(lat, dec, hour), az: solarAz(lat, dec, hour) };
  }
  function e10When(m, d, hour) { const hh = Math.floor(hour), mm = Math.round((hour - hh) * 60); return MONTHS[m - 1] + ' ' + d + ' at ' + hh + ':' + (mm < 10 ? '0' : '') + mm + ' solar time'; }
  function e10SunFormulas() {
    return 'Use Cooper\'s declination $\\delta = 23.45^\\circ \\sin\\!\\big(360^\\circ (284 + n)/365\\big)$ and the hour angle $h = 15^\\circ \\times (\\text{hour} - 12)$ in solar time, with $\\sin\\alpha = \\sin\\phi\\,\\sin\\delta + \\cos\\phi\\,\\cos\\delta\\,\\cos h$. ';
  }
  const E10AZTEXT = 'For the compass bearing $a_s$ (degrees clockwise from north) find $A = \\cos^{-1}\\!\\big[(\\sin\\delta - \\sin\\alpha\\,\\sin\\phi)/(\\cos\\alpha\\,\\cos\\phi)\\big]$ between 0° and 180°; then $a_s = A$ before solar noon and $a_s = 360^\\circ - A$ after it. ';
  // a section through a window and the overhang above it (not to scale)
  function e10OverhangFig(g, hw) {
    const d = dw(640, 300, 'Section through a window and its overhang (not to scale)'), s = 22, yh = 130, X = 380;
    d.shapes.push(sRect(null, X, 30, 22, 250, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, X, yh, 22, hw * s, { fill: 'glass', weight: 2 }));
    d.shapes.push(sRect(null, 250, yh - g * s - 14, X - 250 + 22, 14, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sDim(X + 60, yh - g * s, X + 60, yh, '', 0)); d.shapes.push(sText(X + 76, yh - g * s - 8, g + ' ft', { size: 12 }));
    d.shapes.push(sDim(X + 60, yh, X + 60, yh + hw * s, '', 0)); d.shapes.push(sText(X + 76, yh + hw * s / 2, hw + ' ft', { size: 12 }));
    d.shapes.push(sText(90, yh - g * s - 28, 'Overhang: projection D to find', { size: 13 }));
    d.shapes.push(sText(60, 150, 'Outside', {})); d.shapes.push(sText(X + 120, 60, 'Inside', {}));
    return d;
  }
  // an obstruction and its shadow on level ground (elevation, not to scale)
  function e10ShadowFig(Ho) {
    const d = dw(640, 260, 'Neighbor\'s building and its shadow (not to scale)');
    d.shapes.push(sLine(40, 210, 600, 210, { weight: 3 }));
    d.shapes.push(sRect(null, 400, 70, 60, 140, { fill: 'concrete', weight: 3 }));
    d.shapes.push(sDim(480, 70, 480, 210, Ho + ' ft', 0));
    d.shapes.push(sPoly(null, [[400, 210], [100, 210], [400, 70]], { weight: 1, dash: true }));
    d.shapes.push(sArrow(250, 30, 330, 95, { weight: 2 })); d.shapes.push(sText(150, 30, 'Sun\'s rays', { size: 13 }));
    d.shapes.push(sText(110, 190, 'Shadow', { size: 13 }));
    return d;
  }
  // a rotated building on a site plan: facades A.. with outward bearings; returns the drawing
  function e10SiteFig(theta, ids) {
    const d = dw(640, 420, 'Site plan (not to scale)'), c = [330, 215], hu = 62, hv = 98;
    const vec = function (b) { return [Math.sin(b * RAD), -Math.cos(b * RAD)]; };
    const nU = vec(theta), nV = vec(theta + 90), P = function (u, v) { return [c[0] + nU[0] * u + nV[0] * v, c[1] + nU[1] * u + nV[1] * v]; };
    d.shapes.push(sPoly(null, [P(hu, hv), P(hu, -hv), P(-hu, -hv), P(-hu, hv)], { weight: 3, fill: 'dark' }));
    const sides = [[hu, hv, 0], [hv, hu, 1], [hu, hv, 2], [hv, hu, 3]];
    sides.forEach(function (s, k) {
      const bearing = theta + 90 * k, n = vec(bearing), t = vec(bearing + 90), hn = s[0], ht = s[1] === undefined ? 0 : s[1];
      const hN = (k % 2 === 0) ? hu : hv, hT = (k % 2 === 0) ? hv : hu, sl = hT - 14, th = 26;
      const Q = function (a, b) { return [c[0] + n[0] * a + t[0] * b, c[1] + n[1] * a + t[1] * b]; };
      d.shapes.push(sPoly(ids[k], [Q(hN + 3, -sl), Q(hN + 3, sl), Q(hN + 3 + th, sl), Q(hN + 3 + th, -sl)], { weight: 2, fill: 'white' }));
      const L = Q(hN + 3 + th + 22, 0);
      d.shapes.push(sText(L[0], L[1], ids[k], { anchor: 'middle', size: 16 }));
    });
    d.shapes.push(sNorth(70, 70, 22));
    return d;
  }

  G['C10-06'] = function (r) {
    const kind = r.pick(['noon-altitude', 'altitude', 'azimuth', 'profile-mc', 'overhang', 'shadow', 'hot-facade']);
    const lat = r.pick([32, 34, 36, 38, 40, 42, 44, 46, 48]), dt = r.pick(E10DATES), proj = r.pick(E10PROJ);
    if (kind === 'noon-altitude') {
      const s = e10Sun(lat, dt[0], dt[1], 12), v = 90 - Math.abs(lat - s.dec);
      return e10Num({
        prompt: e10SunFormulas() + 'An invented site is at latitude ' + lat + '°N. Find the sun\'s altitude at solar noon on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$, with January 1 as day 1), to the nearest 0.1°. At solar noon the altitude reduces to $\\alpha = 90^\\circ - |\\phi - \\delta|$.',
        v: v, d: 1, tol: '0.1', unit: '°',
        hints: ['First find the declination for the day number with Cooper\'s formula.', 'At solar noon $\\alpha = 90^\\circ - |\\phi - \\delta|$, with the latitude $\\phi$ and the declination $\\delta$ in degrees.'],
        why: '$\\delta = 23.45^\\circ \\sin(360^\\circ \\times ' + (284 + s.n) + '/365) = ' + fx(s.dec, 2) + '^\\circ$. Then $\\alpha = 90 - |' + lat + ' - ' + e10P(s.dec, 2) + '| = ' + fx(v, 2) + '^\\circ$, or ' + fx(v, 1) + '° to the nearest 0.1.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1] },
      });
    }
    if (kind === 'altitude' || kind === 'azimuth') {
      const hour = r.pick([8, 8.5, 9, 9.5, 10, 10.5, 13.5, 14, 14.5, 15, 15.5, 16]), s = e10Sun(lat, dt[0], dt[1], hour);
      if (s.alt < 8 || Math.abs(hour - 12) < 1.4) again();
      const when = e10When(dt[0], dt[1], hour);
      if (kind === 'altitude') {
        return e10Num({
          prompt: e10SunFormulas() + 'At latitude ' + lat + '°N on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$), find the sun\'s altitude at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time, to the nearest 0.1°. Round only at the end.',
          v: s.alt, d: 1, tol: '0.1', unit: '°',
          hints: ['Find $\\delta$ for the day number and the hour angle $h = 15^\\circ \\times (\\text{hour} - 12)$; the hour angle is negative before noon.', 'Substitute into $\\sin\\alpha = \\sin\\phi\\,\\sin\\delta + \\cos\\phi\\,\\cos\\delta\\,\\cos h$ and take the inverse sine.'],
          why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$ and $h = 15 \\times (' + hour + ' - 12) = ' + fx(15 * (hour - 12), 1) + '^\\circ$. $\\sin\\alpha = \\sin ' + lat + '^\\circ ' + e10Trig('sin', s.dec, 2) + ' + \\cos ' + lat + '^\\circ ' + e10Trig('cos', s.dec, 2) + ' ' + e10Trig('cos', 15 * (hour - 12), 1) + ' = ' + fx(Math.sin(s.alt * RAD), 4) + '$, so $\\alpha = ' + fx(s.alt, 2) + '^\\circ$, or ' + fx(s.alt, 1) + '° to the nearest 0.1.',
          meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour },
        });
      }
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'At latitude ' + lat + '°N on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$), find the sun\'s compass bearing at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time, to the nearest whole degree. Round only at the end.',
        v: s.az, d: 0, tol: '1', unit: '°',
        hints: ['Find the declination and the altitude first; the azimuth formula needs both.', 'Use $A = \\cos^{-1}[\\ldots]$ and then decide, from the time of day, whether the sun is east of south (bearing $A$) or west of south (bearing $360^\\circ - A$).'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$ and $\\alpha = ' + fx(s.alt, 2) + '^\\circ$. $\\cos A = (\\sin\\delta - \\sin\\alpha\\sin\\phi)/(\\cos\\alpha\\cos\\phi)$ gives $A = ' + fx(hour < 12 ? s.az : 360 - s.az, 2) + '^\\circ$. The time is ' + (hour < 12 ? 'before' : 'after') + ' solar noon, so the bearing is ' + (hour < 12 ? '$A$' : '$360^\\circ - A$') + ' $= ' + fx(s.az, 1) + '^\\circ$, or ' + fx(s.az, 0) + '° to the nearest whole degree (' + (s.az < 180 ? 'east' : 'west') + ' of south).',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour },
      });
    }
    if (kind === 'profile-mc') {
      const alt = r.int(18, 62), aw = r.pick([135, 150, 210, 225, 240]), as = aw + r.pick([-1, 1]) * r.int(18, 55), g = (as - aw) * RAD;
      const asDeg = ((as % 360) + 360) % 360;
      if (Math.abs(asDeg - 180) < 8) again();
      const right = profileAng(alt, asDeg, aw), e1 = alt, e2 = Math.atan(Math.tan(alt * RAD) * Math.cos(g)) / RAD, e3 = profileAng(alt, asDeg, 180);
      const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.03)) again();
      const f = function (x) { return fx(x, 1) + '°'; };
      const w = E10CARD[aw] + ' (bearing ' + aw + '°)';
      return mc(r, {
        prompt: 'On a clear day at an invented site, the sun\'s altitude is ' + alt + '° and its compass bearing is ' + fx(asDeg, 0) + '°. A window wall of ' + proj + ' faces ' + w + '. What is the profile angle $\\Omega$ of the sun on this wall, given by $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ with $\\gamma$ the difference between the sun\'s bearing and the wall\'s bearing?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The angle $\\gamma$ is measured between the sun\'s bearing and the bearing of the wall\'s outward normal, not from due south unless the wall faces south.', 'Divide $\\tan\\alpha$ by $\\cos\\gamma$ (the profile angle is larger than the altitude when the sun is to one side).'],
        why: '$\\gamma = ' + fx(asDeg, 0) + ' - ' + aw + ' = ' + fx(asDeg - aw, 0) + '^\\circ$, so $\\tan\\Omega = \\tan ' + alt + '^\\circ/' + e10Trig('cos', asDeg - aw, 0) + '$ and $\\Omega = ' + fx(right, 2) + '^\\circ$. ' + f(vals[1]) + ' is the altitude itself, which is the profile angle only when the sun is directly in front of the wall; ' + f(vals[2]) + ' multiplies by $\\cos\\gamma$ instead of dividing; ' + f(vals[3]) + ' measures $\\gamma$ from due south although the wall does not face south.',
        meta: { kind: kind, alt: alt, as: asDeg, aw: aw },
      });
    }
    if (kind === 'overhang') {
      const aw = r.pick([180, 180, 180, 160, 200, 135, 225]), hour = r.pick([10, 10.5, 11, 12, 12, 13, 13.5, 14, 15]), g = r.pick([0.5, 1, 1.5]), hw = r.pick([4, 5, 6]), s = e10Sun(lat, dt[0], dt[1], hour);
      const pa = profileAng(s.alt, s.az, aw);
      if (pa === null || s.alt < 15 || Math.cos((s.az - aw) * RAD) < 0.5) again();
      const D = (g + hw) / Math.tan(pa * RAD);
      if (D < 0.8 || D > 8) again();
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'A window in a wall of ' + proj + ' that faces ' + E10CARD[aw] + ' (bearing ' + aw + '°) at latitude ' + lat + '°N is ' + hw + ' ft tall, and the underside of the horizontal overhang above it is ' + g + ' ft above the window head. The window must be fully shaded down to the sill on ' + e10When(dt[0], dt[1], hour) + ' (day number $n = ' + s.n + '$). With $\\gamma = a_s - a_w$, the profile angle is $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ and the projection needed is $D = H/\\tan\\Omega$, where $H$ is the vertical distance from the overhang\'s outer lower edge to the sill. Find the projection $D$, to the nearest 0.1 ft. Round only at the end.' + fig(e10OverhangFig(g, hw)) + 'The figure shows a section through the wall, the window and the overhang.',
        v: D, d: 1, tol: '0.1', unit: 'ft',
        hints: ['Find the sun\'s altitude and bearing at that time, then the profile angle on the wall.', '$H$ is the window height plus the gap between the overhang and the window head; then $D = H/\\tan\\Omega$.'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$, $\\alpha = ' + fx(s.alt, 2) + '^\\circ$, $a_s = ' + fx(s.az, 1) + '^\\circ$, so $\\gamma = ' + fx(s.az - aw, 1) + '^\\circ$ and $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ gives $\\Omega = ' + fx(pa, 2) + '^\\circ$. $H = ' + g + ' + ' + hw + ' = ' + (g + hw) + '$ ft, so $D = ' + (g + hw) + '/\\tan ' + fx(pa, 2) + '^\\circ = ' + fx(D, 2) + '$ ft, or ' + fx(D, 1) + ' ft to the nearest 0.1.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, aw: aw, g: g, hw: hw },
      });
    }
    if (kind === 'shadow') {
      const hour = r.pick([9, 9.5, 10, 14, 14.5, 15, 15.5]), s = e10Sun(lat, dt[0], dt[1], hour), Ho = r.step(30, 120, 10);
      if (s.alt < 12 || s.alt > 55 || s.az < 100 || s.az > 260) again();
      const reach = Ho * Math.abs(Math.cos(s.az * RAD)) / Math.tan(s.alt * RAD);
      if (reach < 8) again();
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'A neighbor\'s building at latitude ' + lat + '°N is ' + Ho + ' ft tall, and ' + proj + ' stands to its north on level ground. At ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$) the shadow of the neighbor\'s top edge falls on the ground in the direction opposite the sun\'s bearing, at a distance $H_o/\\tan\\alpha$ from the building. ' +
          'How far north of the neighbor\'s wall does the tip of that shadow reach, measured along the north–south line, to the nearest foot? Use the north–south component of the shadow, $(H_o/\\tan\\alpha)\\,|\\cos a_s|$. Round only at the end.' + fig(e10ShadowFig(Ho)) + 'The figure shows the neighbor\'s building and the line of its shadow in elevation along the sun\'s direction.',
        v: reach, d: 0, tol: '1', unit: 'ft',
        hints: ['Find the sun\'s altitude and bearing at that time; the altitude sets the shadow\'s length and the bearing its direction.', 'The shadow length is $H_o/\\tan\\alpha$; its north–south part is that length times $|\\cos a_s|$.'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$, $\\alpha = ' + fx(s.alt, 2) + '^\\circ$ and $a_s = ' + fx(s.az, 1) + '^\\circ$. Shadow length $= ' + Ho + '/\\tan ' + fx(s.alt, 2) + '^\\circ = ' + fx(Ho / Math.tan(s.alt * RAD), 1) + '$ ft. North–south component: $' + fx(Ho / Math.tan(s.alt * RAD), 1) + ' \\times |\\cos ' + fx(s.az, 1) + '^\\circ| = ' + fx(reach, 1) + '$ ft, or ' + fx(reach, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, Ho: Ho },
      });
    }
    // hot-facade: the facade of a rotated building that the sun faces most nearly head-on
    const theta = r.int(0, 89), hour = r.pick([9, 9.5, 10, 10.5, 11, 13, 13.5, 14, 15, 15.5, 16]), s = e10Sun(lat, dt[0], dt[1], hour);
    if (s.alt < 8) again();
    const ids = r.shuffle(['A', 'B', 'C', 'D']), bears = [0, 1, 2, 3].map(function (k) { return (theta + 90 * k) % 360; });
    const diff = bears.map(function (b) { const x = Math.abs(((s.az - b + 540) % 360) - 180); return x; });
    const sd = diff.slice().sort(function (a, b) { return a - b; });
    if (sd[0] > 37 || sd[1] - sd[0] < 16) again();
    const best = ids[diff.indexOf(sd[0])], give = r.rand() < 0.5;
    const tableT = '| Facade | Faces compass bearing |\n|---|---:|\n' + ids.map(function (id, k) { return '| ' + id + ' | ' + bears[k] + '° |'; }).join('\n');
    return hot({
      prompt: 'The plan shows the building of ' + proj + ' on its site, turned so that its four facades face the bearings in the table (degrees clockwise from true north).\n\n' + tableT + '\n\n' +
        (give ? 'At ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' at latitude ' + lat + '°N, the sun\'s compass bearing is ' + fx(s.az, 0) + '° (and it is above the horizon). '
          : e10SunFormulas() + E10AZTEXT + 'Find the sun\'s bearing at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$) at latitude ' + lat + '°N. ') +
        'Click the facade that receives the sun most nearly head-on, the one whose outward bearing is closest to the sun\'s bearing.',
      drawing: e10SiteFig(theta, ids), answer: [best],
      hints: ['Find the sun\'s compass bearing first, then compare it with the bearing each facade faces.', 'The facade that gets the sun head-on is the one for which the difference between its bearing and the sun\'s bearing is smallest.'],
      why: 'The sun\'s bearing is ' + fx(s.az, 1) + '°. The differences from the facade bearings are ' + ids.map(function (id, k) { return id + ' (' + bears[k] + '°) ' + fx(diff[k], 0) + '°'; }).join(', ') + '. Facade ' + best + ' has the smallest difference, ' + fx(sd[0], 0) + '°, so the sun strikes it most nearly head-on.',
      meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, theta: theta, ids: ids, bears: bears, variant: give ? 'given' : 'compute' },
    });
  };

  // ---------- C10-07 Moisture ----------
  const E10MAGNUS = 'Use the Magnus formula with temperatures in °C: $\\gamma = \\ln(\\text{RH}/100) + 17.625\\,T/(243.04 + T)$ and $T_{dp} = 243.04\\,\\gamma/(17.625 - \\gamma)$, where RH is in percent and $T_{dp}$ is in °C (convert °F with $°\\text{C} = (°\\text{F} - 32) \\times 5/9$). ';
  // wall and roof layers: [name, fill, R, relative thickness]
  const E10LY = {
    gyp: ['gypsum board', 'gypsum', 0.45, 0.5], poly: ['polyethylene sheet', 'membrane', 0, 0], osb: ['OSB sheathing', 'plywood', 0.62, 0.5], wrb: ['housewrap', 'membrane', 0, 0], siding: ['wood siding', 'wood', 0.83, 0.75],
    brick: ['brick veneer', 'brick', 0.73, 3.6], air: ['ventilated air space', 'none', 1.0, 1], cmu: ['concrete block', 'cmu', 1.17, 7.6], deck: ['plywood roof deck', 'plywood', 0.78, 0.75], under: ['underlayment', 'membrane', 0, 0], roofing: ['roofing membrane', 'membrane', 0.05, 0.2],
  };
  function e10Ly(key, R) { const b = E10LY[key]; return { name: b[0], fill: b[1], R: R === undefined ? b[2] : R, w: b[3] }; }
  function e10Batt(r, list) { const R = r.pick(list); return { name: 'mineral wool batt', fill: 'insulation', R: R, w: R / 3.7 }; }
  function e10Foam(name, r, list, per) { const R = r.pick(list); return { name: name, fill: 'rigid', R: R, w: R / per }; }
  function e10Wall(r, roof) {
    if (!roof) {
      const f = r.pick(['cavity', 'cavity-brick', 'ext-foam', 'ext-foam', 'int-foam']);
      if (f === 'cavity') return [e10Ly('gyp')].concat(r.rand() < 0.5 ? [e10Ly('poly')] : [], [e10Batt(r, [11, 13, 15, 19, 21]), e10Ly('osb'), e10Ly('wrb'), e10Ly('siding')]);
      if (f === 'cavity-brick') return [e10Ly('gyp'), e10Batt(r, [13, 15, 19]), e10Ly('osb'), e10Ly('air'), e10Ly('brick')];
      if (f === 'ext-foam') return [e10Ly('gyp'), e10Batt(r, [11, 13, 15]), e10Ly('osb'), e10Foam('rigid foam board', r, [5, 7.5, 10, 12.5, 15], 5), e10Ly('siding')];
      return [e10Ly('gyp'), e10Foam('rigid foam board', r, [5, 7.5, 10], 5), e10Ly('cmu'), e10Ly('air'), e10Ly('brick')];
    }
    const f = r.pick(['roof-batt', 'roof-foam', 'roof-above']);
    if (f === 'roof-batt') return [e10Ly('gyp')].concat(r.rand() < 0.6 ? [e10Ly('poly')] : [], [e10Batt(r, [30, 38, 49]), e10Ly('deck'), e10Ly('under'), e10Ly('roofing')]);
    if (f === 'roof-foam') return [e10Ly('gyp'), e10Foam('spray foam', r, [20, 30, 38], 6.5), e10Ly('deck'), e10Ly('under'), e10Ly('roofing')];
    return [e10Ly('gyp'), e10Batt(r, [19, 30]), e10Ly('deck'), e10Foam('rigid foam board', r, [10, 15, 20], 5.5), e10Ly('roofing')];
  }
  // face temperatures from the inside surface to the outside surface (n + 1 values for n layers)
  function e10Faces(layers, tin, tout) { return profileT([0.68].concat(layers.map(function (l) { return l.R; }), [0.17]), tin, tout).slice(1, layers.length + 2); }
  // the layer in which the temperature first falls below td (-1 if none, -2 if the inside surface is already below it), with a margin check
  function e10Cross(F, td) {
    for (let i = 0; i < F.length; i++) if (Math.abs(F[i] - td) < 0.6) return -3;
    if (F[0] < td) return -2;
    for (let j = 0; j < F.length - 1; j++) if (F[j + 1] < td) return j;
    return -1;
  }
  // why each wrong approach of E10VAP fails, in the same order as its wrong array
  const E10VAPWHY = [
    ['Polyethylene on the cold face of the sheathing blocks drying outward and leaves the sheathing exposed to the indoor vapor, so moisture collects behind it.', 'Siding sheds rain but is not a vapor or air control; in a cold climate indoor vapor and air leakage reach the cold sheathing and condense.', 'A Class I layer on each face traps any moisture that enters through an air leak or at construction, and the wall cannot dry.'],
    ['In a hot, humid climate the vapor drive is inward, so an interior polyethylene sheet stops the wall from drying to the inside and condenses moisture on its cool face.', 'Vinyl wallcovering is a very low-permeance layer on the cool, air-conditioned side, where inward-driven vapor condenses and cannot dry.', 'A Class I layer on both faces of the batts leaves no way for moisture that enters to dry out.'],
    ['The exterior foam keeps the sheathing above the indoor dew point, so it does not stay wet, and polyethylene would also stop the wall from drying inward.', 'Foam on the inside leaves the sheathing outside the insulation, colder rather than warmer.', 'Air leakage moves far more moisture and heat than diffusion does, so the wall still needs a continuous air barrier (the foam, with sealed joints, can serve).'],
    ['A Class I sheet blocks drying inward in summer, when solar-driven vapor is pushed inward, so the wall can dry in neither season.', 'Class I layers on both faces leave no drying path in either direction.', 'Air leakage carries much more moisture than diffusion, so the air barrier is the most important vapor-related layer.'],
    ['Any moisture that enters by air leakage, a leak or construction is trapped between the two Class I layers and cannot dry.', 'A second impermeable layer makes the trapping worse, not better.', 'The foil-faced foam is a Class I layer; a vented gap outside it does not give the sheathing a path through the foam.']];
  const E10VAP = [
    { sit: 'a heated 2×6 wood-frame wall with R-21 mineral wool batts, OSB sheathing and siding, in a cold climate with {hdd} heating degree days and a January mean of {jan}°F', right: 'Put a Class I or Class II vapor retarder on the interior (warm-in-winter) side of the insulation and make the air barrier continuous.',
      wrong: ['Put the polyethylene sheet on the outside face of the sheathing so that the wall dries to the inside.', 'Install no vapor control and rely on the siding to keep the wall dry.', 'Put a Class I retarder on both faces of the insulation so that no vapor can enter from either side.'] },
    { sit: 'an air-conditioned brick-veneer wall in a hot, humid climate with {cdd} cooling degree days, where the outdoor air is far more humid than the room', right: 'Leave the interior side vapor-open (no polyethylene or vinyl wall covering on the inside) and control air leakage, because the vapor drive is inward.',
      wrong: ['Put polyethylene on the inside face of the gypsum board, as in a cold climate.', 'Cover the interior with vinyl wallcovering so that humid air cannot reach the gypsum board.', 'Place a Class I retarder on both faces of the batts.'] },
    { sit: 'a cold-climate (a January mean of {jan}°F) wall with R-15 batts in the studs and R-10 rigid foam over the sheathing, so that the sheathing stays above the indoor dew point in winter', right: 'A Class III interior retarder, such as latex paint on the gypsum board, is enough because the foam keeps the sheathing warm.',
      wrong: ['A polyethylene sheet is required on the inside, because without it the sheathing will always be wet.', 'Move the rigid foam to the inside of the studs, which warms the sheathing more.', 'No air barrier is needed once the wall has exterior foam.'] },
    { sit: 'a wall in a mixed climate (about {hdd} heating degree days and {cdd} cooling degree days) that should be able to dry both inward and outward as the seasons change', right: 'Use a Class II or Class III interior retarder (for example a variable-permeance membrane) so that the wall can dry to the inside in summer.',
      wrong: ['Use a Class I polyethylene sheet on the inside, which blocks vapor in both seasons.', 'Use a Class I foil-faced foam on the outside and polyethylene on the inside so that nothing can get in.', 'Omit the air barrier, because diffusion rather than air leakage carries most of the moisture.'] },
    { sit: 'a cold-climate (a January mean of {jan}°F) wall that has polyethylene on the inside and also R-7.5 foil-faced foam, a Class I material, over the sheathing', right: 'The wall can dry in neither direction: remove the interior polyethylene (or use a more permeable foam) so that it can dry inward.',
      wrong: ['The wall is ideal: two vapor retarders keep all moisture out for the life of the building.', 'Add a second polyethylene sheet inside the sheathing to double the protection.', 'Keep both layers and add a vented gap behind the siding so that the sheathing dries outward.'] },
  ];
  // a wall section for the hotspots: lettered layers (ids letters), inside at left
  function e10CondFig(layers, ids, roof) {
    const L = layers.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.w, label: ids[i] }; });
    return e10WallFig(L, roof ? 'Roof section, inside (ceiling) at left (not to scale)' : 'Wall section, inside at left (not to scale)');
  }

  G['C10-07'] = function (r) {
    const kind = r.pick(['dewpoint', 'face-table', 'hot-wall', 'hot-roof', 'surface-rh', 'vapor-mc']);
    const proj = r.pick(E10PROJ);
    if (kind === 'dewpoint') {
      const T = r.pick([68, 69, 70, 71, 72, 74, 75]), rh = r.step(30, 65, 5), td = dewPoint(T, rh);
      const use = r.pick(['reading room', 'classroom', 'gallery', 'administrative office']);
      return e10Num({
        prompt: 'The ' + use + ' of ' + proj + ' is kept at ' + T + '°F and ' + rh + '% relative humidity. ' + E10MAGNUS + 'Find the dew point of the indoor air, to the nearest 0.1°F.',
        v: td, d: 1, tol: '0.2', unit: '°F',
        hints: ['Convert the air temperature to °C, then evaluate $\\gamma$ with the natural logarithm of the relative humidity as a fraction.', 'Compute $T_{dp}$ in °C from the formula and convert the result back to °F.'],
        why: '$T = (' + T + ' - 32) \\times 5/9 = ' + fx(fToC(T), 2) + '$°C. $\\gamma = \\ln(' + fx(rh / 100, 2) + ') + 17.625(' + fx(fToC(T), 2) + ')/(243.04 + ' + fx(fToC(T), 2) + ') = ' + fx(Math.log(rh / 100) + 17.625 * fToC(T) / (243.04 + fToC(T)), 4) + '$. $T_{dp} = 243.04\\gamma/(17.625 - \\gamma) = ' + fx(fToC(td), 2) + '$°C $= ' + fx(td, 2) + '$°F, or ' + fx(td, 1) + '°F to the nearest 0.1. Any surface colder than this will collect condensation from this air.',
        meta: { kind: kind, T: T, rh: rh },
      });
    }
    if (kind === 'face-table') {
      const a = e10Wall(r, r.rand() < 0.3), tin = 70, tout = r.step(-10, 30, 5), rh = r.step(30, 50, 5), td = dewPoint(tin, rh), F = e10Faces(a, tin, tout);
      const k = e10Cross(F, td);
      if (k === -3) again();
      const idx = k === -1 ? 0 : k === -2 ? 1 : k + 2;   // first face (inside surface = 1) below the dew point, 0 if none
      const names = ['Inside surface of the ' + a[0].name].concat(a.slice(0, -1).map(function (l, i) { return 'Between the ' + l.name + ' and the ' + a[i + 1].name; }), ['Outside surface of the ' + a[a.length - 1].name]);
      const rows = names.map(function (n, i) { return [n, e10B(F[i], 1, 0.1)]; });
      rows.push(['Dew point of the indoor air (°F)', e10B(td, 1, 0.2)]);
      rows.push(['Number of the first face below the dew point (inside surface = 1; 0 if none)', { v: idx, tol: 0 }]);
      return tb({
        prompt: 'A wall of ' + proj + ' has these layers from inside to outside: ' + a.map(function (l) { return l.name + ' (R-' + e10N(l.R, 2) + ')'; }).join(', ') + '. The inside air film is R-0.68 and the outside film R-0.17 (h·ft²·°F/Btu). Inside air is at ' + tin + '°F and ' + rh + '% relative humidity; outside air is at ' + e10S(tout, 0) + '°F. ' + E10MAGNUS +
          'Fill in the temperature at every face, in °F, to the nearest 0.1°F, then the dew point of the indoor air, and the number of the first face (counting from the inside surface as face 1) whose temperature is below the dew point (enter 0 if none is).',
        header: ['Face', 'Value'], rows: rows,
        hints: ['The temperature drop across any layer is the whole temperature difference times that layer\'s share of the total R-value (the air films count).', 'Subtract the drops one at a time starting from the inside air; the first face colder than the dew point is where condensation can begin.'],
        why: 'Total R = ' + fx(0.85 + e10Sum(a.map(function (l) { return l.R; })), 2) + ', so each unit of R drops ' + fx((tin - tout) / (0.85 + e10Sum(a.map(function (l) { return l.R; }))), 3) + '°F. The faces are ' + F.map(function (t) { return fx(t, 1); }).join(', ') + '°F from the inside surface outward. The dew point is ' + fx(td, 1) + '°F, so ' + (idx ? 'face ' + idx + ' is the first one below it' : 'no face is below it') + '.',
        meta: { kind: kind, R: a.map(function (l) { return l.R; }), films: [0.68, 0.17], tin: tin, tout: tout, rh: rh },
      });
    }
    if (kind === 'hot-wall' || kind === 'hot-roof') {
      const roof = kind === 'hot-roof'; let a, tout, rh, td, F, k, ok = false;
      for (let t = 0; t < 40 && !ok; t++) {
        a = e10Wall(r, roof); tout = r.step(-10, 35, 5); rh = r.step(30, 55, 5); td = dewPoint(70, rh); F = e10Faces(a, 70, tout); k = e10Cross(F, td);
        ok = k >= 0 && a[k].R > 0;
      }
      if (!ok) again();
      const ids = r.shuffle('ABCDEFGH'.slice(0, a.length).split('')), legend = a.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.R, 2) + ' |'; }).sort().join('\n');
      return hot({
        prompt: 'The section below is a ' + (roof ? 'roof (the ceiling is at the left)' : 'wall') + ' of ' + proj + ', with the layers lettered; their R-values (h·ft²·°F/Btu) are in the table. The inside air film is R-0.68 and the outside film R-0.17. Inside air is at 70°F with a dew point of ' + fx(td, 1) + '°F; outside air is at ' + e10S(tout, 0) +
          '°F. From the inside to the outside the layers are ' + ids.join(', ') + '.\n\n| Layer | Material | R-value |\n|---|---|---:|\n' + legend + '\n\nClick the layer in which the temperature first falls below the dew point of the indoor air, going from the inside outward (where condensation can first occur).',
        drawing: e10CondFig(a, ids, roof), answer: [ids[k]],
        hints: ['Find the temperature at each face from the R-values, working outward from the inside air.', 'The layer you want has a face above the dew point on its warm side and a face below it on its cold side.'],
        why: 'Total R = ' + fx(0.85 + e10Sum(a.map(function (l) { return l.R; })), 2) + '. The face temperatures from the inside surface outward are ' + F.map(function (t) { return fx(t, 1); }).join(', ') + '°F. The dew point is ' + fx(td, 1) + '°F, so the temperature first falls below it in layer ' + ids[k] + ' (' + a[k].name + '), between ' + fx(F[k], 1) + '°F and ' + fx(F[k + 1], 1) + '°F.',
        meta: { kind: kind, R: a.map(function (l) { return l.R; }), films: [0.68, 0.17], ids: ids, tin: 70, tout: tout, rh: rh },
      });
    }
    if (kind === 'surface-rh') {
      const ta = r.pick([68, 70, 72]), rha = r.step(30, 55, 5), U = r.pick([0.25, 0.3, 0.35, 0.4, 0.5, 0.6]), tout = r.step(-5, 30, 5), ts = ta - U * (ta - tout) * 0.68;
      const rhs = rha * Math.exp(17.625 * fToC(ta) / (243.04 + fToC(ta)) - 17.625 * fToC(ts) / (243.04 + fToC(ts)));
      if (rhs < 55 || rhs > 98) again();
      return e10Num({
        prompt: 'In a ' + r.pick(['classroom', 'lobby', 'conference room']) + ' of ' + proj + ' the air is at ' + ta + '°F and ' + rha + '% relative humidity, and the outdoor air is at ' + e10S(tout, 0) + '°F. A window has $U = ' + fx(U, 2) + '$ Btu/(h·ft²·°F) and the inside air film is R-0.68, so its inside surface is at $t_s = t_a - U\\,(t_a - t_{out})\\,R_i$. ' +
          'The air next to the glass has the same vapor pressure as the room air, so the relative humidity at the surface is $\\text{RH}_s = \\text{RH}_a \\exp\\!\\big[17.625\\,T_a/(243.04 + T_a) - 17.625\\,T_s/(243.04 + T_s)\\big]$ with $T_a$ and $T_s$ in °C. Find the relative humidity of the air at the glass surface, to the nearest whole number of percent.',
        v: rhs, d: 0, tol: '1', unit: '%',
        hints: ['Find the window\'s inside surface temperature first, including the air film, and convert both temperatures to °C.', 'Cooler air at the same vapor pressure is closer to saturation, so the relative humidity at the surface is higher than in the room.'],
        why: '$t_s = ' + ta + ' - ' + fx(U, 2) + '(' + ta + ' - ' + e10P(tout, 0) + ')(0.68) = ' + fx(ts, 2) + '$°F, which is ' + fx(fToC(ts), 2) + '°C; the air is at ' + fx(fToC(ta), 2) + '°C. $\\text{RH}_s = ' + rha + ' \\exp[17.625 \\times ' + fx(fToC(ta), 2) + '/(243.04 + ' + fx(fToC(ta), 2) + ') - 17.625 \\times ' + fx(fToC(ts), 2) + '/(243.04 + ' + fx(fToC(ts), 2) + ')] = ' + fx(rhs, 1) + '\\%$, or ' + fx(rhs, 0) + '% to the nearest whole number. Mold can grow on surfaces held above about 80% for long periods, so a value this high is a warning.',
        meta: { kind: kind, ta: ta, rha: rha, U: U, tout: tout },
      });
    }
    // vapor-mc
    const s = r.pick(E10VAP), fill = function (t) { return t.replace('{hdd}', fmtc(r.step(5000, 9000, 100), 0)).replace('{jan}', r.step(5, 25, 1)).replace('{cdd}', fmtc(r.step(2500, 4500, 100), 0)); };
    const idx = E10VAP.indexOf(s);
    return mc(r, {
      prompt: 'A designer is choosing vapor control for ' + fill(s.sit) + ' (the climate data are invented). Which approach is correct?',
      right: s.right, wrong: s.wrong,
      hints: ['Vapor drives from the warm, moist side toward the cold, dry side, and a retarder belongs on the side the moisture comes from.', 'Ask which way the assembly could dry if it gets wet: a wall with a vapor-impermeable layer on both faces cannot dry at all.'],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10VAPWHY[idx][i]; }).join(' '),
      meta: { kind: kind, scenario: idx },
    });
  };

  // ---------- C10-08 Control layers ----------
  // a layer for the control-layer hotspots: R, air permeance (cfm/ft² at 75 Pa), vapor permeance (perms), whether it stops liquid water
  function e10Cl(name, fill, w, R, air, perm, stops) { return { name: name, fill: fill, w: w, R: R, air: air, perm: perm, stops: stops }; }
  function e10CtlAssy(r) {
    const L = [e10Cl('painted gypsum board', 'gypsum', 0.5, 0.45, 0.15, 5, false)], air = r.pick(['taped', 'fluid', 'sa']), battR = r.pick([11, 13, 15, 19, 21]);
    if (air !== 'sa') L.push(r.pick([e10Cl('polyethylene sheet', 'membrane', 0, 0, 0.5, 0.06, true), e10Cl('kraft facing', 'membrane', 0, 0, 0.5, 0.4, false), e10Cl('vapor retarder paint', 'membrane', 0, 0, 0.3, 0.9, false)]));
    L.push(e10Cl('mineral wool batt', 'insulation', battR / 3.7, battR, 40, 100, false));
    if (air === 'taped') { L.push(e10Cl('OSB sheathing with taped joints', 'plywood', 0.5, 0.62, 0.0015, 2, false)); L.push(e10Cl('housewrap', 'membrane', 0, 0, 0.06, 20, true)); }
    else if (air === 'fluid') { L.push(e10Cl('OSB sheathing', 'plywood', 0.5, 0.62, 0.05, 2, false)); L.push(e10Cl('fluid-applied membrane', 'membrane', 0, 0.05, 0.0004, 15, true)); }
    else { L.push(e10Cl('OSB sheathing', 'plywood', 0.5, 0.62, 0.05, 2, false)); L.push(e10Cl('self-adhered membrane', 'membrane', 0, 0.05, 0.0002, 0.05, true)); }
    if (r.rand() < 0.45) L.push(e10Cl('rigid foam board', 'rigid', 1.5, r.pick([5, 7.5, 10]), 0.01, 1.5, false));
    if (r.rand() < 0.5) { L.push(e10Cl('ventilated air space', 'none', 1, 1.0, 5, 100, false)); L.push(e10Cl('brick veneer', 'brick', 3.6, 0.73, 0.5, 8, false)); } else L.push(e10Cl('wood siding', 'wood', 0.75, 0.83, 5, 10, false));
    return L;
  }
  // the layer a role points to by the rule stated in the prompt (null when not unique)
  function e10CtlRole(L, role) {
    const best = function (f, dir) { const v = L.map(f), m = dir > 0 ? Math.max.apply(null, v) : Math.min.apply(null, v); return v.filter(function (x) { return x === m; }).length === 1 ? v.indexOf(m) : -1; };
    if (role === 'air') return best(function (l) { return l.air; }, -1);
    if (role === 'vapor') return best(function (l) { return l.perm; }, -1);
    if (role === 'thermal') { const k = best(function (l) { return l.R; }, 1), s = L.map(function (l) { return l.R; }).sort(function (a, b) { return b - a; }); return s[0] - s[1] >= 1.5 ? k : -1; }
    let k = -1; L.forEach(function (l, i) { if (l.stops) k = i; }); return k;     // water: the outermost layer that stops liquid water
  }
  const E10RULE = { air: 'the air-control layer, the layer with the lowest air permeance', vapor: 'the vapor-control layer, the layer with the lowest vapor permeance', thermal: 'the thermal-control layer, the layer with the highest R-value', water: 'the water-control layer, the outermost layer that stops liquid water' };
  const E10CTL = [
    { q: 'A designer uses taped-joint sheathing as the air barrier of the walls and a sealed polyethylene sheet at the ceiling of an invented library. What must the details do where the wall meets the ceiling?', right: 'Join the two air barriers with a sealed, flexible transition (tape or membrane) so that the air-control layer is continuous across the junction.',
      wrong: ['Leave an open gap at the junction so that the framing can breathe, since each air barrier is complete on its own.', 'Rely on the batt insulation to stop air flow across the junction.', 'Seal only the vapor retarder across the junction; the air barrier need not be continuous there.'] },
    { q: 'An enclosure detail forces a compromise among the four control layers (water, air, vapor and thermal). Which ranking does building-science practice generally give, from the control whose failure does the most damage to the one whose failure does the least?', right: 'Water control first, then air control, then vapor control, then thermal control.',
      wrong: ['Thermal control first, because it saves the most energy, then vapor, then air, then water.', 'Vapor control first, because diffusion moves the most moisture, then water, then air, then thermal.', 'Air control first, then thermal, then water, then vapor, because air leaks are easiest to fix.'] },
    { q: 'Why does building-science practice rank air control ahead of vapor control in a wall that has small holes at electrical boxes and top plates?', right: 'Moisture carried by air leaking through small holes can far exceed the moisture diffusing through the whole field of the wall.',
      wrong: ['A vapor retarder costs more than an air barrier, so the air barrier is installed first.', 'Diffusion carries most of a wall\'s moisture, so air barriers matter only for energy.', 'The air barrier is the layer that stops rain, and rain does more damage than vapor.'] },
    { q: 'A wall has continuous rigid foam outside the sheathing. Which layer can serve as both the air barrier and the water-resistive barrier, placed on the sheathing under the foam?', right: 'A fluid-applied membrane on the sheathing, with its joints and penetrations sealed.',
      wrong: ['Unsealed housewrap with open seams, because it sheds water.', 'The mineral wool batts in the cavity, because they fill the stud space.', 'The brick veneer, because it is the outermost layer.'] },
  ];

  // why each wrong choice of E10CTL fails, in the same order as its wrong array
  const E10CTLWHY = [
    ['An open gap is an air leak; a continuous air barrier needs every joint, including the wall-to-ceiling junction, sealed.', 'Batts are air-permeable, so air moves through and around them; they are not an air barrier.', 'A vapor retarder and an air barrier are different layers; sealing one does not make the other continuous, and air leakage carries the most moisture.'],
    ['Thermal control saves energy, but its failure damages the building less than rain or leaking humid air, so it ranks last, not first.', 'Diffusion moves much less moisture than rain or air leakage, so vapor control ranks behind both.', 'Rain penetration does more damage than air leakage, so water control comes first, and thermal control ranks last rather than second.'],
    ['The ranking follows the damage each failure causes, not the cost of the layer.', 'Air leakage carries far more moisture than diffusion through the field of a wall, so air barriers matter for moisture as well as for energy.', 'Rain is controlled by the water-control layer, which is a different layer from the air barrier and not what the comparison is about.'],
    ['Housewrap with open seams leaks air, so it is not an air barrier unless its seams are sealed.', 'Batts are air-permeable and vapor-open; they are neither an air barrier nor a water barrier.', 'Brick veneer is the cladding, outside the foam; it does not lie on the sheathing and does not seal air or serve as the water-resistive barrier.']];

  G['C10-08'] = function (r) {
    const pk = r.pick(['hot', 'hot', 'hot', 'ach50', 'excess', 'ext-R', 'ach-mc', 'control-mc']), proj = r.pick(E10PROJ);
    if (pk === 'hot') {
      const role = r.pick(['air', 'vapor', 'water', 'thermal']), L = e10CtlAssy(r), k = e10CtlRole(L, role);
      if (k < 0) again();
      const ids = r.shuffle('ABCDEFGHI'.slice(0, L.length).split('')), kind = 'hot-' + role;
      const legend = L.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.R, 2) + ' | ' + e10N(l.air, 4) + ' | ' + e10N(l.perm, 2) + ' | ' + (l.stops ? 'stops' : 'passes') + ' |'; }).sort().join('\n');
      const lay = L.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.w, label: ids[i] }; });
      const fmtv = function (x, d) { return e10N(x, d); };
      const why = {
        air: 'The air permeances (cfm/ft² at 75 Pa) are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.air, 4); }).sort().join(', ') + '; the lowest is ' + fmtv(L[k].air, 4) + ', layer ' + ids[k] + ' (' + L[k].name + '). The batts, board and siding are air-permeable by comparison.',
        vapor: 'The vapor permeances (perms) are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.perm, 2); }).sort().join(', ') + '; the lowest is ' + fmtv(L[k].perm, 2) + ', layer ' + ids[k] + ' (' + L[k].name + ').',
        thermal: 'The R-values are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.R, 2); }).sort().join(', ') + '; the highest is R-' + fmtv(L[k].R, 2) + ', layer ' + ids[k] + ' (' + L[k].name + ').',
        water: 'The layers marked "stops" are ' + L.map(function (l, i) { return l.stops ? ids[i] + ' (' + l.name + ')' : null; }).filter(Boolean).join(', ') + '. The outermost of them is layer ' + ids[k] + ', the ' + L[k].name + ', which is the water-control layer; any other layer that stops liquid water lies farther inside.',
      }[role];
      return hot({
        prompt: 'The wall section below, inside at the left, is from an invented clinic. The layers are lettered; their properties are in the table: R-value (h·ft²·°F/Btu), air permeance (cfm/ft² at 75 Pa), vapor permeance (perms) and whether the layer stops liquid water. From the inside to the outside the layers are ' + ids.join(', ') + '.\n\n| Layer | Material | R | Air permeance | Vapor permeance | Liquid water |\n|---|---|---:|---:|---:|---|\n' + legend + '\n\nClick ' + E10RULE[role] + '.',
        drawing: e10WallFig(lay, 'Wall section, inside at left (not to scale)'), answer: [ids[k]],
        hints: ['Each control layer is picked out by a different property in the table: air permeance, vapor permeance, R-value, or liquid-water behavior.', 'Compare the column that matches the rule in the question and find the extreme value; thin membranes are drawn thicker than to scale so that they can be clicked.'],
        why: why, meta: { kind: kind, role: role, ids: ids, R: L.map(function (l) { return l.R; }), air: L.map(function (l) { return l.air; }), perm: L.map(function (l) { return l.perm; }), stops: L.map(function (l) { return l.stops; }) },
      });
    }
    const Lh = r.step(24, 44, 4), Wh = r.step(20, 32, 4), hag = r.pick([8, 9, 10]), st = r.pick([1, 2]), basement = r.rand() < 0.5, hb = 8;
    const Vag = Lh * Wh * hag * st, Vb = basement ? Lh * Wh * hb : 0, V = Vag + Vb, A = Lh * Wh * (st + (basement ? 1 : 0)), tgt = r.pick([2.5, 3, 3.5, 5]);
    const cfm50 = r.step(400, 2400, 20), ach = 60 * cfm50 / V, bdesc = 'An invented ' + st + '-story house has a ' + Lh + '-ft by ' + Wh + '-ft footprint and ' + hag + '-ft ceilings' + (basement ? ' above a conditioned basement with an 8-ft ceiling' : '') + '. A blower-door test at 50 pascals measures ' + fmtc(cfm50, 0) + ' cfm. The conditioned volume is ' + fmtc(V, 0) + ' ft³. ';
    if (pk === 'ach50') {
      if (ach < 0.8) again();
      return e10Num({
        prompt: bdesc.replace('The conditioned volume is ' + fmtc(V, 0) + ' ft³. ', '') + 'The conditioned volume is the footprint times the ceiling heights of all conditioned stories' + (basement ? ', basement included' : '') + '. Use $\\text{ACH}_{50} = 60\\,Q_{50}/V$. The target in the code in force, as taken for this problem, is ' + fx(tgt, 1) + ' ACH$_{50}$. Find the measured air leakage, to the nearest 0.1 ACH$_{50}$.',
        v: ach, d: 1, unit: 'ACH50',
        hints: ['Find the conditioned volume first: footprint times each story\'s ceiling height, and the basement if it is conditioned.', 'Multiply the fan flow in cfm by 60 to get cubic feet per hour, then divide by the volume.'],
        why: '$V = ' + Lh + ' \\times ' + Wh + ' \\times (' + hag * st + (basement ? ' + 8' : '') + ') = ' + tnum(V, 0) + '$ ft³. $\\text{ACH}_{50} = 60 \\times ' + tnum(cfm50, 0) + ' / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' to the nearest 0.1 — ' + (ach <= tgt ? 'within' : 'above') + ' the target of ' + fx(tgt, 1) + '.',
        meta: { kind: 'ach50', V: V, cfm50: cfm50, L: Lh, W: Wh, hag: hag, st: st, basement: basement },
      });
    }
    if (pk === 'excess') {
      const allowed = tgt * V / 60, ex = cfm50 - allowed;
      if (ex < 40) again();
      return e10Num({
        prompt: bdesc + 'The target is ' + fx(tgt, 1) + ' ACH$_{50}$ (the value in the code in force, as taken for this problem), and $\\text{ACH}_{50} = 60\\,Q_{50}/V$. By how many cfm at 50 pascals does the measured flow exceed the flow that exactly meets the target, to the nearest 10 cfm?',
        v: ex, d: -1, unit: 'cfm',
        hints: ['Turn the target around: the largest $Q_{50}$ that meets it is the target times the volume divided by 60.', 'Subtract that allowed flow from the measured flow.'],
        why: 'The allowed flow is $Q_{50} = ' + fx(tgt, 1) + ' \\times ' + tnum(V, 0) + ' / 60 = ' + fx(allowed, 1) + '$ cfm. The excess is $' + tnum(cfm50, 0) + ' - ' + fx(allowed, 1) + ' = ' + fx(ex, 1) + '$ cfm, or ' + fmtc(e10Round(ex, -1), 0) + ' cfm to the nearest 10. The measured $\\text{ACH}_{50}$ is ' + fx(ach, 2) + ' against the target ' + fx(tgt, 1) + '.',
        meta: { kind: pk, V: V, cfm50: cfm50, tgt: tgt },
      });
    }
    if (pk === 'ext-R') {
      const battR = r.pick([13, 15, 19, 21]), ratio = r.pick([0.3, 0.35, 0.4, 0.45, 0.5]), Rother = 0.68 + 0.45 + battR + 0.62 + 0.83 + 0.17, Rext = ratio * Rother / (1 - ratio);
      return e10Num({
        prompt: 'A wall of ' + proj + ' in a cold climate has, from inside to outside: the inside air film (R-0.68), gypsum board (R-0.45), R-' + battR + ' batts, OSB sheathing (R-0.62), wood siding (R-0.83) and the outside air film (R-0.17). To keep the sheathing warm, continuous insulation will be added outside the sheathing, and for this climate (a value given for this problem) the continuous insulation must provide at least ' + pct(ratio, 0) +
          ' of the total R-value of the wall, air films included. Find the least R-value of continuous insulation, to the nearest 0.1.',
        v: Rext, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu',
        hints: ['Let the foam\'s R-value be $R_x$; the total is $R_x$ plus all the other layers and films.', 'Set $R_x = \\rho\\,(R_x + R_{other})$ with $\\rho$ the required ratio, and solve for $R_x$.'],
        why: '$R_{other} = 0.68 + 0.45 + ' + battR + ' + 0.62 + 0.83 + 0.17 = ' + fx(Rother, 2) + '$. With $R_x = ' + fx(ratio, 2) + '(R_x + ' + fx(Rother, 2) + ')$, $R_x = ' + fx(ratio, 2) + ' \\times ' + fx(Rother, 2) + '/(1 - ' + fx(ratio, 2) + ') = ' + fx(Rext, 2) + '$, or R-' + fx(Rext, 1) + ' to the nearest 0.1. Check: the foam is $' + fx(Rext, 2) + '/' + fx(Rext + Rother, 2) + ' = ' + fx(100 * Rext / (Rext + Rother), 1) + '\\%$ of the total.',
        meta: { kind: pk, battR: battR, ratio: ratio },
      });
    }
    if (pk === 'ach-mc') {
      const e1 = cfm50 / V, e2 = 60 * cfm50 / A, e3 = 60 * cfm50 / Vag;
      if (!basement) again();
      const vals = [ach, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.04)) again();
      const f = function (x) { return fx(x, 1) + ' ACH50'; };
      return mc(r, {
        prompt: bdesc.replace('The conditioned volume is ' + fmtc(V, 0) + ' ft³. ', '') + 'The conditioned floor area is ' + fmtc(A, 0) + ' ft² and the above-grade volume is ' + fmtc(Vag, 0) + ' ft³. What is the air leakage at 50 pascals, in ACH$_{50}$, of the whole conditioned house?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The whole conditioned volume includes the conditioned basement.', '$\\text{ACH}_{50}$ is cubic feet per hour of leakage divided by cubic feet of volume, so the 60 minutes per hour must be in the numerator.'],
        why: '$V = ' + tnum(Vag, 0) + ' + ' + tnum(Vb, 0) + ' = ' + tnum(V, 0) + '$ ft³, so $\\text{ACH}_{50} = 60 \\times ' + tnum(cfm50, 0) + ' / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$. ' + f(vals[1]) + ' forgets the factor of 60 (the fan flow is in cubic feet per minute, but air changes are counted per hour); ' + f(vals[2]) + ' divides by floor area instead of volume; ' + f(vals[3]) + ' leaves the conditioned basement out of the volume.',
        meta: { kind: pk, V: V, cfm50: cfm50 },
      });
    }
    const s = r.pick(E10CTL);
    return mc(r, { prompt: s.q, right: s.right, wrong: s.wrong,
      hints: ['Think of the four control layers (water, air, vapor, thermal) and the job each one does.', 'Ask what would fail first, or where moisture would find a path, if the layer were interrupted or placed wrongly.'],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10CTLWHY[E10CTL.indexOf(s)][i]; }).join(' '),
      meta: { kind: pk, scenario: E10CTL.indexOf(s) } });
  };

  // ---------- C10-09 Passive heating and cooling ----------
  // storage materials: name, density (lb/ft³), specific heat (Btu/(lb·°F)); every product is exact to one decimal
  const E10STORE = [['concrete', 144, 0.2], ['brick', 120, 0.2], ['water', 62.4, 1.0], ['adobe', 105, 0.24], ['granite', 168, 0.2], ['sandstone', 140, 0.17], ['rammed earth', 110, 0.22]];
  function e10StackFig(H) {
    const d = dw(640, 330, 'Stack ventilation: low inlet, high outlet (not to scale)');
    d.shapes.push(sRect(null, 140, 150, 220, 150, { weight: 3 }));
    d.shapes.push(sRect(null, 400, 40, 60, 260, { weight: 3 }));
    d.shapes.push(sRect(null, 360, 150, 40, 150, { weight: 0 }));
    d.shapes.push(sArrow(70, 270, 138, 270, { weight: 3 })); d.shapes.push(sText(30, 240, 'Cool air in', { size: 13 }));
    d.shapes.push(sArrow(430, 100, 430, 20, { weight: 3 })); d.shapes.push(sText(480, 30, 'Warm air out (high opening)', { size: 13 }));
    d.shapes.push(sDim(530, 56, 530, 270, H + ' ft', 0));
    d.shapes.push(sText(200, 225, 'Room', { size: 14 }));
    return d;
  }
  // why each wrong approach of E10STRAT fails, in the same order as its wrong array
  const E10STRATWHY = [
    ['Daytime air at the peak temperature is hotter than a comfortable room, so ventilating by day brings heat in.', 'Direct gain adds heat in a hot season; stored heat does not cool the building.', 'A large day-night swing with dry air is where exposed mass works best, because the night can cool it; without mass the building heats quickly by day.'],
    ['The nights here stay warm and humid, so night air cannot cool the mass enough, and night flushing does not always work.', 'With no cool night to discharge it, the mass warms through the day and stays warm, so it holds heat instead of cooling.', 'In a humid climate the night air is humid, not at its driest, and it is barely cooler than the day, so opening only at night does little.'],
    ['North glass admits little winter sun, so it cannot charge the mass.', 'Carpet over a lightweight floor stores little heat and shades it from the sun, so the room overheats in the sun and cools quickly when it sets.', 'Daytime air at that temperature is far colder than the room, so ventilating takes heat out instead of bringing it in.'],
    ['The outdoor air is cooler than an overheating interior, so ventilation can carry the excess heat out and mechanical cooling is not needed.', 'The building needs no heating in these seasons, so stored solar heat only adds to the overheating.', 'Unshaded west glass admits the low afternoon sun, which makes an overheating building hotter.'],
    ['Where the winter sun rarely shines, a large area of glass admits little heat and loses heat on every dull day.', 'Night flushing removes heat by passing cool air over mass; it cools, it cannot heat a building.', 'Stripping the insulation lets heat escape quickly, and mass with no sun to charge it only adds to the loss.']];
  const E10STRAT = [
    { sit: 'an invented desert town where summer days reach {h}°F and nights fall to {l}°F, with very dry air', right: 'Keep the building closed and shaded by day, and flush it with cool night air so that exposed thermal mass is cooled for the next day.',
      wrong: ['Open every window during the day to cross-ventilate with the {h}°F outdoor air.', 'Add a large area of unshaded south glass as direct gain, because stored heat cools the building.', 'Build a light, well-insulated envelope with no exposed mass, because night air cannot cool a building with mass.'] },
    { sit: 'an invented coastal town where summer days reach {h}°F and nights stay near {l}°F, with air that is humid day and night', right: 'Shade the glass and use cross-ventilation and air movement, because night air is too warm and damp for night flushing of mass to work.',
      wrong: ['Night-flush a heavy exposed concrete floor, because night air always cools mass.', 'Close the building tightly all day and all night and rely on thermal mass alone.', 'Open the building only at night, when the outdoor air is at its driest.'] },
    { sit: 'an invented mountain site with cold, clear winter days of {h}°F and nights near {l}°F, where the sun shines on most winter days', right: 'Use south-facing direct-gain glazing with thermal mass in the floor and walls, with an overhang to shade the glass in summer.',
      wrong: ['Put the main glazing on the north wall so that mass inside is never heated by the sun.', 'Use a lightweight floor with carpet over it so that the room warms up quickly.', 'Rely on cross-ventilation in winter, which brings in the heat of the daytime air.'] },
    { sit: 'an invented temperate town whose spring and fall days reach {h}°F and whose nights fall to {l}°F, with moderate humidity, in a building that needs no heating in those seasons but would overheat in the afternoon from sun and occupants', right: 'Use operable windows placed for cross-ventilation, because the outdoor air is cooler than the indoor temperature the building would otherwise reach.',
      wrong: ['Seal the building and run mechanical cooling all day, since natural ventilation cannot work when the outdoor air is as warm as {h}°F.', 'Add south glass and mass to store solar heat in spring and fall.', 'Use large unshaded west glazing so that the afternoon sun warms the building.'] },
    { sit: 'an invented cold, cloudy valley with winter days of {h}°F and nights near {l}°F, where the sun seldom shines in winter', right: 'Put the effort into insulation and air tightness first; direct solar gain adds little where the winter sun is rarely out.',
      wrong: ['Use a large area of south glass as the main heat source, with thermal mass to store the sun\'s heat.', 'Rely on night flushing of exposed mass to heat the building.', 'Remove all insulation from the mass walls so that they can store more heat.'] },
  ];

  G['C10-09'] = function (r) {
    const kind = r.pick(['mass-Q', 'mass-swing', 'solar-gain', 'stack', 'stack-heat', 'cross', 'mass-table', 'strategy-mc']), proj = r.pick(E10PROJ);
    if (kind === 'mass-Q') {
      const m = r.pick(E10STORE.filter(function (x) { return x[0] !== 'water'; })), A = r.step(300, 1500, 100), t = r.pick([3, 4, 5, 6]), dT = r.pick([6, 8, 10, 12, 15]), V = A * t / 12, Q = m[1] * m[2] * V * dT;
      return e10Num({
        prompt: 'The sunspace of ' + proj + ' has ' + fmtc(A, 0) + ' ft² of ' + m[0] + ' floor, ' + t + ' in. thick, in direct sun. The ' + m[0] + ' has a density of ' + m[1] + ' lb/ft³ and a specific heat of ' + fx(m[2], 2) + ' Btu/(lb·°F). On a sunny winter day the floor\'s temperature rises by ' + dT + '°F through its whole thickness. Use $Q = \\rho\\,c\\,V\\,\\Delta T$. How much heat does the floor store, to the nearest 100 Btu?',
        v: Q, d: -2, unit: 'Btu',
        hints: ['Find the volume in ft³ (the thickness must be in feet), then the heat capacity per ft³: density times specific heat.', 'Multiply the heat capacity of the whole volume by the temperature rise.'],
        why: '$V = ' + fmtc(A, 0).replace(',', '{,}') + ' \\times ' + t + '/12 = ' + tnum(V, 1) + '$ ft³. The heat capacity per ft³ is $' + m[1] + ' \\times ' + fx(m[2], 2) + ' = ' + fx(m[1] * m[2], 1) + '$ Btu/(ft³·°F). $Q = ' + fx(m[1] * m[2], 1) + ' \\times ' + tnum(V, 1) + ' \\times ' + dT + ' = ' + tnum(Q, 0) + '$ Btu, or ' + fmtc(e10Round(Q, -2), 0) + ' Btu to the nearest 100.',
        meta: { kind: kind, rho: m[1], c: m[2], A: A, t: t, dT: dT },
      });
    }
    if (kind === 'mass-swing' || kind === 'solar-gain') {
      const n = r.int(3, 8), w = r.pick([3, 4, 5, 6]), hh = r.pick([4, 5, 6]), A = n * w * hh, shgc = r.pick([0.35, 0.4, 0.45, 0.5, 0.6]), H = r.step(700, 1500, 50), Q = shgc * A * H;
      if (kind === 'solar-gain') {
        return e10Num({
          prompt: 'The south wall of ' + proj + ' has ' + n + ' windows, each ' + w + ' ft wide by ' + hh + ' ft high, glazed with a solar heat gain coefficient of ' + fx(shgc, 2) + '. On a clear winter day the sun delivers ' + fmtc(H, 0) + ' Btu per ft² of south glass over the whole day. Use $Q_{day} = \\text{SHGC} \\times A \\times H$. Find the solar heat admitted in a day, to the nearest 1,000 Btu.',
          v: Q, d: -3, unit: 'Btu',
          hints: ['Find the total glass area first.', 'Multiply the area by the solar heat gain coefficient and by the day\'s radiation per ft².'],
          why: '$A = ' + n + ' \\times ' + w + ' \\times ' + hh + ' = ' + A + '$ ft². $Q_{day} = ' + fx(shgc, 2) + ' \\times ' + A + ' \\times ' + tnum(H, 0) + ' = ' + tnum(Q, 0) + '$ Btu, or ' + fmtc(e10Round(Q, -3), 0) + ' Btu to the nearest 1,000.',
          meta: { kind: kind, n: n, w: w, h: hh, shgc: shgc, H: H },
        });
      }
      const m = r.pick(E10STORE), Vm = r.step(100, 600, 50), dT = Q / (m[1] * m[2] * Vm);
      if (dT < 2 || dT > 30) again();
      return e10Num({
        prompt: 'A sunspace of ' + proj + ' admits sunlight through ' + n + ' south windows, each ' + w + ' ft by ' + hh + ' ft, with a solar heat gain coefficient of ' + fx(shgc, 2) + '. On a clear winter day the sun delivers ' + fmtc(H, 0) + ' Btu per ft² of south glass (so $Q_{day} = \\text{SHGC} \\times A \\times H$). All of that heat is stored in ' + fmtc(Vm, 0) + ' ft³ of ' + m[0] + ' ($\\rho = ' + m[1] + '$ lb/ft³ and $c = ' + fx(m[2], 2) + '$ Btu/(lb·°F)), whose temperature rises by $\\Delta T = Q/(\\rho c V)$. Find the temperature rise of the ' + m[0] + ', to the nearest 0.1°F.',
        v: dT, d: 1, unit: '°F',
        hints: ['Find the day\'s solar gain first: SHGC × glass area × radiation per ft².', 'Divide the stored heat by the heat capacity of the mass, density × specific heat × volume.'],
        why: '$A = ' + A + '$ ft², so $Q_{day} = ' + fx(shgc, 2) + ' \\times ' + A + ' \\times ' + tnum(H, 0) + ' = ' + tnum(Q, 0) + '$ Btu. The heat capacity is $' + m[1] + ' \\times ' + fx(m[2], 2) + ' \\times ' + fmtc(Vm, 0).replace(',', '{,}') + ' = ' + tnum(m[1] * m[2] * Vm, 0) + '$ Btu/°F. $\\Delta T = ' + tnum(Q, 0) + '/' + tnum(m[1] * m[2] * Vm, 0) + ' = ' + fx(dT, 2) + '$°F, or ' + fx(dT, 1) + '°F to the nearest 0.1.',
        meta: { kind: kind, n: n, w: w, h: hh, shgc: shgc, H: H, rho: m[1], c: m[2], Vm: Vm },
      });
    }
    if (kind === 'stack' || kind === 'stack-heat') {
      const A = r.pick([3, 4, 5, 6, 8, 10]), H = r.step(10, 32, 2), to = r.int(62, 74), ti = to + r.int(6, 14), Ti = ti + 459.67, Q = 60 * 0.65 * A * Math.sqrt(32.2 * H * (ti - to) / Ti);
      const base = 'Stack ventilation is planned for a summer night in ' + proj + ': an inlet and an outlet, each with a free area of ' + A + ' ft², are ' + H + ' ft apart vertically (center to center). The indoor air is at ' + ti + '°F and the night air at ' + to + '°F. Use the simplified formula $Q = 60\\,C_d\\,A\\sqrt{g\\,H\\,(t_i - t_o)/T_i}$ with $C_d = 0.65$, $g = 32.2$ ft/s² and $T_i = t_i + 459.67$ in °R; it assumes equal free areas, a uniform indoor temperature and no wind. ';
      if (kind === 'stack') {
        return e10Num({
          prompt: base + 'Find the airflow, to the nearest 10 cfm.' + fig(e10StackFig(H)) + 'The figure shows the low inlet, the high outlet and the vertical distance between them.',
          v: Q, d: -1, unit: 'cfm',
          hints: ['Convert the indoor temperature to an absolute temperature before dividing; the temperature difference in the numerator stays in °F.', 'Evaluate the square root in ft/s, then multiply by 60 to get ft³/min, the discharge coefficient and the free area.'],
          why: '$T_i = ' + ti + ' + 459.67 = ' + fx(Ti, 2) + '$°R. $\\sqrt{32.2 \\times ' + H + ' \\times ' + (ti - to) + '/' + fx(Ti, 2) + '} = ' + fx(Math.sqrt(32.2 * H * (ti - to) / Ti), 3) + '$ ft/s. $Q = 60 \\times 0.65 \\times ' + A + ' \\times ' + fx(Math.sqrt(32.2 * H * (ti - to) / Ti), 3) + ' = ' + fx(Q, 1) + '$ cfm, or ' + fmtc(e10Round(Q, -1), 0) + ' cfm to the nearest 10.',
          meta: { kind: kind, A: A, H: H, ti: ti, to: to },
        });
      }
      const Qh = 1.08 * Q * (ti - to);
      return e10Num({
        prompt: base + 'The air that leaves is $\\Delta T = t_i - t_o$ warmer than the air that enters, and it removes heat at $1.08 \\times \\text{cfm} \\times \\Delta T$. Find the heat that the stack airflow removes from the room, to the nearest 100 Btu/h.' + fig(e10StackFig(H)) + 'The figure shows the low inlet, the high outlet and the vertical distance between them.',
        v: Qh, d: -2, unit: 'Btu/h',
        hints: ['Find the stack airflow in cfm first with the formula, using the absolute indoor temperature in the denominator.', 'Then the heat removed is $1.08 \\times \\text{cfm} \\times (t_i - t_o)$.'],
        why: '$T_i = ' + fx(Ti, 2) + '$°R and the airflow is $60 \\times 0.65 \\times ' + A + ' \\times \\sqrt{32.2 \\times ' + H + ' \\times ' + (ti - to) + '/' + fx(Ti, 2) + '} = ' + fx(Q, 1) + '$ cfm. The heat removed is $1.08 \\times ' + fx(Q, 1) + ' \\times ' + (ti - to) + ' = ' + tnum(Qh, 0) + '$ Btu/h, or ' + fmtc(e10Round(Qh, -2), 0) + ' Btu/h to the nearest 100.',
        meta: { kind: kind, A: A, H: H, ti: ti, to: to },
      });
    }
    if (kind === 'cross') {
      const n = r.int(2, 6), w = r.pick([2.5, 3, 4]), hh = r.pick([3, 4, 5]), op = r.pick([0.5, 0.6, 0.75]), mph = r.pick([4, 5, 6, 8, 10]), E = r.pick([0.5, 0.5, 0.25]), A = n * w * hh * op, Q = E * A * 88 * mph;
      const V = r.step(8000, 40000, 2000), v = r.pick(['cfm', 'ach']), ach = Q * 60 / V;
      const base = 'The windward wall of ' + proj + ' has ' + n + ' windows of ' + fx(w, 1) + ' ft by ' + hh + ' ft, each opening ' + pct(op, 0) + ' of its area, and the leeward wall has outlets at least as large. A ' + mph + '-mph wind blows straight at the windward wall (1 mph = 88 ft/min). Use $Q = E\\,A\\,V$, with the effectiveness $E = ' + fx(E, 2) + '$ (' + (E === 0.5 ? 'wind perpendicular to the opening' : 'wind at an angle to the opening') + '), the free inlet area $A$ and the wind speed $V$ in ft/min. ';
      if (v === 'cfm' || ach < 0.2) {
        return e10Num({
          prompt: base + 'Find the airflow through the building, to the nearest 10 cfm.', v: Q, d: -1, unit: 'cfm',
          hints: ['The free inlet area is the number of windows times their area times the open fraction.', 'Convert the wind speed to ft/min, then multiply $E \\times A \\times V$.'],
          why: '$A = ' + n + ' \\times ' + fx(w, 1) + ' \\times ' + hh + ' \\times ' + fx(op, 2) + ' = ' + fx(A, 2) + '$ ft². $V = ' + mph + ' \\times 88 = ' + (mph * 88) + '$ ft/min. $Q = ' + fx(E, 2) + ' \\times ' + fx(A, 2) + ' \\times ' + (mph * 88) + ' = ' + tnum(Q, 0) + '$ cfm, or ' + fmtc(e10Round(Q, -1), 0) + ' cfm to the nearest 10.',
          meta: { kind: kind, variant: 'cfm', n: n, w: w, h: hh, op: op, mph: mph, E: E },
        });
      }
      return e10Num({
        prompt: base + 'The building\'s volume is ' + fmtc(V, 0) + ' ft³. Find the air changes per hour that the wind produces, to the nearest 0.1 air change per hour.', v: ach, d: 1, unit: 'ACH',
        hints: ['Find the airflow in cfm first: effectiveness × free area × wind speed in ft/min.', 'Air changes per hour are the airflow times 60 divided by the volume.'],
        why: '$A = ' + fx(A, 2) + '$ ft² and $Q = ' + fx(E, 2) + ' \\times ' + fx(A, 2) + ' \\times ' + (mph * 88) + ' = ' + tnum(Q, 0) + '$ cfm. $\\text{ACH} = ' + tnum(Q, 0) + ' \\times 60 / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, variant: 'ach', n: n, w: w, h: hh, op: op, mph: mph, E: E, V: V },
      });
    }
    if (kind === 'mass-table') {
      const ms = r.shuffle(E10STORE).slice(0, r.int(3, 4)), dT = r.pick([6, 8, 10, 12]), Vs = ms.map(function () { return r.step(20, 200, 10); });
      const hc = ms.map(function (m) { return roundTo(m[1] * m[2], 1); }), Qs = ms.map(function (m, i) { return roundTo(hc[i] * Vs[i] * dT, 1); }), tot = e10Sum(Qs);
      const rows = ms.map(function (m, i) { return [e10Cap(m[0]), fx(m[1], m[1] % 1 ? 1 : 0), fx(m[2], 2), e10B(hc[i], 1), Vs[i], e10B(Qs[i], 1)]; });
      rows.push(['Total', '—', '—', '—', e10Sum(Vs), e10B(tot, 1)]);
      return tb({
        prompt: 'A passive-solar room of ' + proj + ' will hold the thermal-mass volumes listed below, and each material\'s temperature will rise by ' + dT + '°F on a sunny day. Find the heat capacity per ft³ of each material ($\\rho c$, density times specific heat) and the heat each volume stores, $Q = \\rho\\,c\\,V\\,\\Delta T$, then the total. Give every entry to one decimal place.',
        header: ['Material', 'Density (lb/ft³)', 'Specific heat (Btu/(lb·°F))', '$\\rho c$ (Btu/(ft³·°F))', 'Volume (ft³)', 'Heat stored (Btu)'], rows: rows,
        hints: ['Multiply the density by the specific heat to get the heat capacity per cubic foot.', 'The heat stored by a volume is its heat capacity per ft³ times the volume times the temperature rise; add the rows for the total.'],
        why: ms.map(function (m, i) { return m[0] + ': $\\rho c = ' + m[1] + ' \\times ' + fx(m[2], 2) + ' = ' + fx(hc[i], 1) + '$, $Q = ' + fx(hc[i], 1) + ' \\times ' + Vs[i] + ' \\times ' + dT + ' = ' + tnum(Qs[i], 1) + '$ Btu'; }).join('; ') + '. The total is ' + fmtc(tot, 1) + ' Btu.' + (ms.some(function (m) { return m[0] === 'water'; }) ? ' Water stores more heat per cubic foot than any of the solids because of its high specific heat.' : ''),
        meta: { kind: kind, rho: ms.map(function (m) { return m[1]; }), c: ms.map(function (m) { return m[2]; }), V: Vs, dT: dT },
      });
    }
    const s = r.pick(E10STRAT), si = E10STRAT.indexOf(s), rg = [[88, 104, 62, 74], [88, 94, 76, 80], [30, 42, 8, 15], [68, 76, 44, 52], [24, 34, 10, 18]][si], hv = r.int(rg[0], rg[1]), lv = r.int(rg[2], rg[3]);
    const fill = function (t) { return t.replace(/\{h\}/g, hv).replace(/\{l\}/g, lv); };
    const sit = fill(s.sit);
    return mc(r, { prompt: 'The design team is choosing a passive strategy for ' + proj + ' in ' + sit + '. Which approach fits this climate?', right: fill(s.right), wrong: s.wrong.map(fill),
      hints: ['A passive strategy works only if the climate supplies what it needs: sun, a cool night, or a breeze.', 'Compare the day and night temperatures and the humidity with what each strategy requires.'],
      why: fill(s.right) + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + fill(w).replace(/\.$/, '') + '": ' + E10STRATWHY[si][i]; }).join(' '),
      meta: { kind: kind, scenario: E10STRAT.indexOf(s) } });
  };

  // ---------- C10-10 Daylighting ----------
  // a plan of a side-lit room (window wall at the left, north arrow): depth Dr ft, width Wr ft, desks [{id, d (ft from the window wall to the center), y (ft from the top wall)}]
  function e10DayPlan(Dr, Wr, desks, clickable) {
    const sc = Math.min(440 / Dr, 320 / Wr), x0 = 90, y0 = 46, w = Dr * sc, hgt = Wr * sc, d = dw(640, Math.round(y0 + hgt + 74), 'Plan of a classroom (window wall at the left; desks lettered)');
    d.shapes.push(sRect(null, x0, y0, w, hgt, { weight: 3 }));
    d.shapes.push(sWindow(x0, y0 + hgt * 0.12, x0, y0 + hgt * 0.88));
    (desks || []).forEach(function (k) { d.shapes.push(sRect(clickable === false ? null : k.id, x0 + k.d * sc - 20, y0 + k.y * sc - 13, 40, 26, { weight: 2, fill: 'white', label: k.id })); });
    d.shapes.push(sDim(x0, y0 + hgt + 30, x0 + w, y0 + hgt + 30, ftin(Dr), 0));
    d.shapes.push(sDim(x0 + w + 36, y0, x0 + w + 36, y0 + hgt, ftin(Wr), 0));
    d.shapes.push(sNorth(x0 - 46, y0 + 20, 15));
    return d;
  }
  // a classroom with glass area, surfaces and reflectances for the average daylight factor
  function e10Dayroom(r) {
    const L = r.step(24, 36, 2), W = r.step(18, 26, 2), H = r.pick([9, 10, 11]), n = r.int(3, 7), w = r.pick([3, 4, 5]), hh = r.pick([5, 6, 7]), Wg = n * w * hh;
    const rf = r.pick([0.2, 0.25, 0.3, 0.35]), rc = r.pick([0.7, 0.75, 0.8]), rw = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), T = r.pick([0.65, 0.7, 0.75, 0.8]), th = r.pick([60, 70, 75, 80, 90]), M = r.pick([0.8, 0.85, 0.9, 0.95]);
    const Af = L * W, Aw = 2 * (L + W) * H - Wg, A = 2 * Af + Aw + Wg, R = (rf * Af + rc * Af + rw * Aw + 0.1 * Wg) / A, DF = T * Wg * th * M / (A * (1 - R * R));
    return { L: L, W: W, H: H, n: n, w: w, hh: hh, Wg: Wg, rf: rf, rc: rc, rw: rw, T: T, th: th, M: M, Af: Af, Aw: Aw, A: A, R: R, DF: DF };
  }
  function e10DayroomText(q, proj) {
    return 'A classroom of ' + proj + ' is ' + q.L + ' ft by ' + q.W + ' ft with ' + (q.H === 11 ? 'an ' : 'a ') + q.H + '-ft ceiling. Its window wall has ' + q.n + ' windows, each ' + q.w + ' ft wide by ' + q.hh + ' ft high (' + q.Wg + ' ft² of glass in all). The glass has a visible transmittance of ' + fx(q.T, 2) + ', the angle of visible sky seen from the middle of a window is ' + q.th + '°, and the maintenance factor is ' + fx(q.M, 2) +
      '. Reflectances: floor ' + fx(q.rf, 2) + ', ceiling ' + fx(q.rc, 2) + ', walls ' + fx(q.rw, 2) + ' (the window wall area excludes the glass), and the glass counts as ' + fx(0.1, 2) + '. $A$ is the area of all interior surfaces, including the floor, ceiling, walls and glass, and $R$ is their area-weighted average reflectance. The average daylight factor is $\\text{DF} = T\\,W\\,\\theta\\,M/[A\\,(1 - R^2)]$ in percent, with $W$ the glass area and $\\theta$ in degrees. ';
  }

  G['C10-10'] = function (r) {
    const kind = r.pick(['df', 'df-average', 'glass', 'depth-lumens', 'hot-beyond', 'hot-lowest', 'df-mc']), proj = r.pick(E10PROJ);
    if (kind === 'df') {
      const v = r.pick(['df', 'illum']);
      if (v === 'df') {
        const Eout = r.step(5000, 20000, 500), Ein = r.step(10, 60, 2) / 1, df = Ein * 10.764 / Eout * 100;
        if (df < 0.5 || df > 8) again();
        return e10Num({
          prompt: 'On a heavily overcast day, a light meter at a desk in a classroom of ' + proj + ' reads ' + Ein + ' fc. At the same moment an unobstructed horizontal sensor outdoors reads ' + fmtc(Eout, 0) + ' lux. One footcandle is 10.764 lux. Find the daylight factor at the desk, in percent, to the nearest 0.1%.',
          v: df, d: 1, unit: '%',
          hints: ['Put both readings in the same unit first; the daylight factor is a ratio of illuminances.', '$\\text{DF} = E_{in}/E_{out} \\times 100\\%$, with $E_{in}$ converted from footcandles to lux.'],
          why: '$E_{in} = ' + Ein + ' \\times 10.764 = ' + fx(Ein * 10.764, 1) + '$ lux. $\\text{DF} = ' + fx(Ein * 10.764, 1) + ' / ' + tnum(Eout, 0) + ' \\times 100 = ' + fx(df, 2) + '\\%$, or ' + fx(df, 1) + '% to the nearest 0.1. Dividing footcandles by lux directly would give a number 10.764 times too small.',
          meta: { kind: kind, variant: v, Ein: Ein, Eout: Eout },
        });
      }
      const DF = r.step(1.5, 6, 0.1), Eout = r.step(400, 1500, 50), Ein = DF / 100 * Eout;
      return e10Num({
        prompt: 'The classroom of ' + proj + ' has a daylight factor of ' + fx(DF, 1) + '% at a desk near the window wall. At a moment when an unobstructed horizontal sensor outdoors reads ' + fmtc(Eout, 0) + ' fc under a uniformly overcast sky, what is the illuminance at the desk, to the nearest 0.1 fc?',
        v: Ein, d: 1, unit: 'fc',
        hints: ['The daylight factor is the ratio of the indoor illuminance to the outdoor one, as a percentage.', 'Convert the percentage to a fraction and multiply by the outdoor illuminance; both are already in footcandles.'],
        why: '$E_{in} = \\text{DF} \\times E_{out} = ' + fx(DF / 100, 3) + ' \\times ' + tnum(Eout, 0) + ' = ' + fx(Ein, 2) + '$ fc, or ' + fx(Ein, 1) + ' fc to the nearest 0.1.',
        meta: { kind: kind, variant: v, DF: DF, Eout: Eout },
      });
    }
    if (kind === 'df-average' || kind === 'df-mc' || kind === 'glass') {
      const q = e10Dayroom(r), meta = { kind: kind, L: q.L, W: q.W, H: q.H, n: q.n, w: q.w, hh: q.hh, rf: q.rf, rc: q.rc, rw: q.rw, T: q.T, th: q.th, M: q.M };
      const figs = fig(e10DayPlan(q.L, q.W, [])) + 'The plan shows the room\'s plan dimensions and its window wall at the left.';
      if (kind === 'df-average') {
        return e10Num({
          prompt: e10DayroomText(q, proj) + 'Find the average daylight factor of the room, to the nearest 0.1%. Round only at the end.' + figs,
          v: q.DF, d: 1, tol: '0.1', unit: '%',
          hints: ['Find the surface areas first: floor, ceiling, walls net of the glass, and the glass; their sum is $A$.', 'Weight each reflectance by its area to get $R$, then evaluate $T W \\theta M / [A(1 - R^2)]$.'],
          why: 'Floor and ceiling ' + q.Af + ' ft² each; walls $2(' + q.L + ' + ' + q.W + ')(' + q.H + ') - ' + q.Wg + ' = ' + q.Aw + '$ ft²; glass ' + q.Wg + ' ft². $A = ' + tnum(q.A, 0) + '$ ft². $R = (' + fx(q.rf, 2) + ' \\times ' + q.Af + ' + ' + fx(q.rc, 2) + ' \\times ' + q.Af + ' + ' + fx(q.rw, 2) + ' \\times ' + q.Aw + ' + 0.1 \\times ' + q.Wg + ')/' + tnum(q.A, 0) + ' = ' + fx(q.R, 3) + '$. $\\text{DF} = ' + fx(q.T, 2) + ' \\times ' + q.Wg + ' \\times ' + q.th + ' \\times ' + fx(q.M, 2) + '/[' + tnum(q.A, 0) + ' \\times (1 - ' + fx(q.R * q.R, 3) + ')] = ' + fx(q.DF, 2) + '\\%$, or ' + fx(q.DF, 1) + '% to the nearest 0.1.',
          meta: meta,
        });
      }
      if (kind === 'glass') {
        const tgt = r.pick([2, 2.5, 3, 4, 5]), Wn = tgt * q.A * (1 - q.R * q.R) / (q.T * q.th * q.M), Rr = roundTo(q.R, 3);
        const Wk = tgt * q.A * (1 - Rr * Rr) / (q.T * q.th * q.M);
        if (Wk < 20) again();
        return e10Num({
          prompt: 'A classroom of ' + proj + ' has interior surfaces of total area $A = ' + tnum(q.A, 0) + '$ ft² with an area-weighted average reflectance $R = ' + fx(Rr, 3) + '$. Its glass has a visible transmittance of ' + fx(q.T, 2) + ', the angle of visible sky from the middle of a window is ' + q.th + '°, and the maintenance factor is ' + fx(q.M, 2) +
            '. The average daylight factor is $\\text{DF} = T\\,W\\,\\theta\\,M/[A\\,(1 - R^2)]$ in percent, with $W$ the glass area and $\\theta$ in degrees. What glass area is needed for an average daylight factor of ' + fx(tgt, 1) + '%, to the nearest whole number of square feet?',
          v: Wk, d: 0, unit: 'ft²',
          hints: ['Solve the average daylight factor formula for the glass area $W$.', '$W = \\text{DF}\\,A\\,(1 - R^2)/(T\\,\\theta\\,M)$, with the daylight factor in percent as the formula uses it.'],
          why: '$W = ' + fx(tgt, 1) + ' \\times ' + fmtc(q.A, 0).replace(',', '{,}') + ' \\times (1 - ' + fx(Rr * Rr, 4) + ')/(' + fx(q.T, 2) + ' \\times ' + q.th + ' \\times ' + fx(q.M, 2) + ') = ' + fx(Wk, 1) + '$ ft², or ' + fx(Wk, 0) + ' ft² to the nearest whole number.',
          meta: { kind: kind, A: q.A, R: Rr, T: q.T, th: q.th, M: q.M, tgt: tgt },
        });
      }
      // df-mc
      const e1 = q.T * q.Wg * q.th * q.M / (q.A * (1 - q.R)), e2 = q.T * q.Wg * q.th * q.M / (q.Af * (1 - q.R * q.R)), e3 = q.T * q.Wg * q.th / (q.A * (1 - q.R * q.R));
      const vals = [q.DF, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.04)) again();
      const f = function (x) { return fx(x, 1) + '%'; };
      return mc(r, {
        prompt: e10DayroomText(q, proj) + 'What is the average daylight factor of the room?' + figs,
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The area $A$ in the formula is the total area of all the room\'s interior surfaces, not just the floor.', 'The reflectance enters as $1 - R^2$, and the maintenance factor multiplies the glass term.'],
        why: '$A = ' + tnum(q.A, 0) + '$ ft², $R = ' + fx(q.R, 3) + '$, so $\\text{DF} = ' + fx(q.DF, 2) + '\\%$. ' + f(vals[1]) + ' uses $(1 - R)$ instead of $(1 - R^2)$; ' + f(vals[2]) + ' uses only the floor area for $A$; ' + f(vals[3]) + ' leaves out the maintenance factor.',
        meta: meta,
      });
    }
    if (kind === 'depth-lumens') {
      const k = r.pick([1.5, 2, 2.5]), hd = r.pick([8, 9, 10]), Dr = r.step(26, 40, 2), Wr = r.step(18, 30, 2), Z = k * hd, E = r.pick([30, 40, 50]), lum = r.pick([3200, 4000, 5000, 6000]), cu = r.pick([0.5, 0.55, 0.6, 0.65]), llf = r.pick([0.7, 0.75, 0.8, 0.85]);
      if (Dr - Z < 4) again();
      const Ab = Wr * (Dr - Z), x = E * Ab / (lum * cu * llf);
      if (Math.abs(x - Math.round(x)) < 0.06 || x < 1.5) again();
      return e10Num({
        prompt: 'A classroom of ' + proj + ' is ' + Dr + ' ft deep from its window wall and ' + Wr + ' ft wide. The window head is ' + hd + ' ft above the floor. As a rule of thumb for this problem, the daylit zone reaches ' + fx(k, 1) + ' times the head height from the window wall; the part of the room beyond it will be lit by electric light alone, to an average ' + E + ' fc. Each luminaire gives ' + fmtc(lum, 0) + ' lumens, with a coefficient of utilization of ' + fx(cu, 2) + ' and a light loss factor of ' + fx(llf, 2) +
          '. Use $N = EA/(\\text{lumens} \\times \\text{CU} \\times \\text{LLF})$ with $A$ the floor area beyond the daylit zone, and round up to a whole number of luminaires. How many luminaires does that part of the room need?' + fig(e10DayPlan(Dr, Wr, [])) + 'The plan shows the room\'s depth and width with its window wall at the left.',
        v: Math.ceil(x), d: 0, tol: '0', unit: 'luminaires',
        hints: ['Find the depth of the daylit zone from the rule of thumb, and subtract it from the room depth to get the depth that needs electric light.', 'Multiply that depth by the room width for the area, then apply the lumen method and round up.'],
        why: 'The daylit depth is $' + fx(k, 1) + ' \\times ' + hd + ' = ' + fx(Z, 1) + '$ ft, leaving $' + Dr + ' - ' + fx(Z, 1) + ' = ' + fx(Dr - Z, 1) + '$ ft, or $A = ' + fx(Dr - Z, 1) + ' \\times ' + Wr + ' = ' + fx(Ab, 1) + '$ ft². $N = ' + E + ' \\times ' + fx(Ab, 1) + '/(' + tnum(lum, 0) + ' \\times ' + fx(cu, 2) + ' \\times ' + fx(llf, 2) + ') = ' + fx(x, 2) + '$, which rounds up to ' + Math.ceil(x) + ' luminaires.',
        meta: { kind: kind, k: k, hd: hd, Dr: Dr, Wr: Wr, E: E, lum: lum, cu: cu, llf: llf },
      });
    }
    // hotspots on a classroom plan
    const Dr = r.step(24, 36, 2), Wr = r.step(18, 26, 2), n = 6, ids = 'ABCDEF'.split(''), ys = r.shuffle([0, 1, 2, 3, 4, 5]).map(function (i) { return Wr * (0.1 + 0.8 * (i + 0.5) / 6); });
    if (kind === 'hot-beyond') {
      const k = r.pick([1.5, 2, 2.5]), hd = r.pick([8, 9, 10]), Z = k * hd;
      if (Dr - Z < 6) again();
      const ds = []; for (let i = 0; i < n - 1; i++) ds.push(roundTo(2 + r.rand() * (Z - 2 - 3.0), 1));
      ds.push(roundTo(Z + 2.5 + r.rand() * (Dr - 2.5 - Z - 2.5 - 1.5 > 0 ? Dr - 2.5 - Z - 2.5 : 0.5), 1));
      if (ds[n - 1] > Dr - 2.5) again();
      const perm = r.shuffle([0, 1, 2, 3, 4, 5]), desks = perm.map(function (p, i) { return { id: ids[i], d: ds[p], y: ys[i] }; }), ans = ids[perm.indexOf(n - 1)];
      return hot({
        prompt: 'The plan shows a classroom of ' + proj + ' with its window wall at the left. The window head is ' + hd + ' ft above the floor, and for this problem the daylit zone reaches ' + fx(k, 1) + ' times the head height from the window wall. The distances from the window wall to the centers of the lettered desks are:\n\n| Desk | ' + desks.map(function (x) { return x.id; }).join(' | ') + ' |\n|---|' + desks.map(function () { return '---:'; }).join('|') + '|\n| Distance (ft) | ' + desks.map(function (x) { return fx(x.d, 1); }).join(' | ') + ' |\n\nClick the desk that lies beyond the daylit zone.',
        drawing: e10DayPlan(Dr, Wr, desks), answer: [ans],
        hints: ['First find how deep the daylit zone is: the rule of thumb times the window head height.', 'Compare each desk\'s distance from the window wall with that depth.'],
        why: 'The daylit zone is $' + fx(k, 1) + ' \\times ' + hd + ' = ' + fx(Z, 1) + '$ ft deep. ' + desks.map(function (x) { return x.id + ' at ' + fx(x.d, 1) + ' ft is ' + (x.d > Z ? 'beyond' : 'inside'); }).join('; ') + ' the zone. Only desk ' + ans + ' needs electric light for daytime tasks.',
        meta: { kind: kind, k: k, hd: hd, ids: ids, d: desks.map(function (x) { return x.d; }) },
      });
    }
    // hot-lowest: the lowest daylight factor from a table of measured values
    const df = [], base = r.step(2.5, 6, 0.1);
    for (let i = 0; i < n; i++) df.push(roundTo(base * Math.exp(-r.rand() * 1.6) + r.rand() * 0.4, 1));
    const sorted = df.slice().sort(function (a, b) { return a - b; });
    if (sorted[1] - sorted[0] < 0.3 || sorted[0] < 0.3) again();
    const ans = ids[df.indexOf(sorted[0])];
    const desks = ids.map(function (id, i) { return { id: id, d: roundTo(3 + (Dr - 6) * (i + r.rand() * 0.6) / n, 1), y: ys[i] }; });
    return hot({
      prompt: 'The plan shows a classroom of ' + proj + ' with its window wall at the left. A daylight survey on an overcast day measured these daylight factors at the lettered desks:\n\n| Desk | ' + ids.join(' | ') + ' |\n|---|' + ids.map(function () { return '---:'; }).join('|') + '|\n| Daylight factor (%) | ' + df.map(function (x) { return fx(x, 1); }).join(' | ') + ' |\n\nClick the desk with the lowest daylight factor.',
      drawing: e10DayPlan(Dr, Wr, desks), answer: [ans],
      hints: ['Read the measured values from the table, not from the desk\'s position in the plan.', 'Find the smallest daylight factor in the table and the desk it belongs to.'],
      why: 'The measured values are ' + ids.map(function (id, i) { return id + ' ' + fx(df[i], 1) + '%'; }).join(', ') + '. The lowest is ' + fx(sorted[0], 1) + '%, at desk ' + ans + '. (The values are measurements; a desk\'s distance from the window is only one of the things that sets its daylight factor.)',
      meta: { kind: kind, ids: ids, df: df },
    });
  };

  // ---------- C10-11 Energy codes and energy use intensity ----------
  function e10Meter(r) {
    const A = r.step(8000, 60000, 1000), kwh = Math.round(A * r.step(8, 18, 0.5) / 100) * 100, th = Math.round(A * r.step(0.2, 0.7, 0.05) / 10) * 10;
    return { A: A, kwh: kwh, th: th, eui: (kwh * 3.412 + th * 100) / A };
  }
  const E10FUELS = [['Electricity', 'kWh', 3.412, 2.8], ['Natural gas', 'therms', 100, 1.05], ['Propane', 'gallons', 91.5, 1.01]];

  G['C10-11'] = function (r) {
    const kind = r.pick(['eui', 'savings', 'target-gas', 'source', 'fuel-table', 'tradeoff', 'eui-mc', 'savings-mc']), proj = r.pick(E10PROJ), b = e10Meter(r);
    if (kind === 'eui') {
      return e10Num({
        prompt: 'In a year the meters of ' + proj + ', an invented building of ' + fmtc(b.A, 0) + ' ft² of gross floor area, recorded ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. Find the site energy use intensity, in kBtu/(ft²·yr), to the nearest 0.1.',
        v: b.eui, d: 1, unit: 'kBtu/(ft²·yr)',
        hints: ['Convert each fuel to kBtu before adding: electricity and gas cannot be added in their own units.', 'Divide the total kBtu by the gross floor area.'],
        why: 'Electricity: $' + tnum(b.kwh, 0) + ' \\times 3.412 = ' + tnum(b.kwh * 3.412, 0) + '$ kBtu. Gas: $' + tnum(b.th, 0) + ' \\times 100 = ' + tnum(b.th * 100, 0) + '$ kBtu. Total $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu. $\\text{EUI} = ' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '/' + tnum(b.A, 0) + ' = ' + fx(b.eui, 2) + '$ kBtu/(ft²·yr), or ' + fx(b.eui, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th },
      });
    }
    if (kind === 'savings' || kind === 'savings-mc') {
      const f1 = r.pick([0.7, 0.75, 0.8, 0.85]), f2 = r.pick([0.6, 0.7, 0.8, 0.9]), bk = Math.round(b.kwh / f1 / 100) * 100, bt = Math.round(b.th / f2 / 10) * 10, eb = (bk * 3.412 + bt * 100) / b.A, ep = b.eui;
      const sv = 100 * (eb - ep) / eb;
      const txt = e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area. A baseline building of the same size and use, meeting the reference code, would use ' + fmtc(bk, 0) + ' kWh of electricity and ' + fmtc(bt, 0) + ' therms of gas in a year. The proposed design is predicted to use ' + fmtc(b.kwh, 0) + ' kWh and ' + fmtc(b.th, 0) + ' therms. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. ';
      const meta = { kind: kind, A: b.A, kwh: b.kwh, th: b.th, bkwh: bk, bth: bt };
      if (kind === 'savings') {
        return e10Num({
          prompt: txt + 'Find the percent energy savings of the proposed design against the baseline, based on site energy, to the nearest 0.1%.',
          v: sv, d: 1, tol: '0.1', unit: '%',
          hints: ['Find the site EUI (or just the total kBtu) of the baseline and of the proposed design.', 'The percent savings is the reduction divided by the baseline, times 100.'],
          why: 'Baseline: $' + tnum(bk * 3.412 + bt * 100, 0) + '$ kBtu, an EUI of ' + fx(eb, 2) + '. Proposed: $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu, an EUI of ' + fx(ep, 2) + '. Savings $= (' + fx(eb, 2) + ' - ' + fx(ep, 2) + ')/' + fx(eb, 2) + ' \\times 100 = ' + fx(sv, 2) + '\\%$, or ' + fx(sv, 1) + '% to the nearest 0.1.',
          meta: meta,
        });
      }
      const e1 = 100 * (eb - ep) / ep, e2 = 100 * ep / eb, e3 = 100 * (bk - b.kwh) / bk;
      const vals = [sv, e1, e2, e3].map(function (x) { return Math.round(x); });
      if (!spread(vals, 0.04) || sv < 4) again();
      const f = function (x) { return x + '%'; };
      return mc(r, {
        prompt: txt + 'What are the percent energy savings of the proposed design against the baseline, based on site energy?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Convert both fuels to kBtu for each building, add them, and compare the two totals.', 'Savings are measured against the baseline: the reduction divided by the baseline, not by the proposed use.'],
        why: 'Baseline EUI ' + fx(eb, 2) + ', proposed ' + fx(ep, 2) + ' kBtu/(ft²·yr); savings $= (' + fx(eb, 2) + ' - ' + fx(ep, 2) + ')/' + fx(eb, 2) + ' = ' + vals[0] + '\\%$. ' + vals[1] + '% divides the reduction by the proposed use instead of the baseline; ' + vals[2] + '% is the proposed use as a percentage of the baseline, not the saving; ' + vals[3] + '% counts only the electricity and ignores the gas.',
        meta: meta,
      });
    }
    if (kind === 'target-gas') {
      const T = r.step(40, 90, 5), ok = b.kwh * 3.412, mx = (T * b.A - ok) / 100;
      if (mx < 300) again();
      return e10Num({
        prompt: e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area and uses ' + fmtc(b.kwh, 0) + ' kWh of electricity a year. The owner wants a site energy use intensity of no more than ' + T + ' kBtu/(ft²·yr). Using 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu, what is the most natural gas the building may use in a year, to the nearest 10 therms?',
        v: mx, d: -1, unit: 'therms',
        hints: ['The target EUI times the floor area is the building\'s whole annual allowance in kBtu.', 'Subtract the electricity (in kBtu) from the allowance and convert what is left to therms.'],
        why: 'Allowance: $' + T + ' \\times ' + tnum(b.A, 0) + ' = ' + tnum(T * b.A, 0) + '$ kBtu. Electricity uses $' + tnum(b.kwh, 0) + ' \\times 3.412 = ' + tnum(ok, 0) + '$ kBtu, leaving $' + tnum(T * b.A - ok, 0) + '$ kBtu, or $' + fx(mx, 1) + '$ therms. To the nearest 10 that is ' + fmtc(e10Round(mx, -1), 0) + ' therms.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, T: T },
      });
    }
    if (kind === 'source') {
      const fe = r.pick([2.4, 2.8, 3.0]), fg = r.pick([1.0, 1.05, 1.1]), se = (b.kwh * 3.412 * fe + b.th * 100 * fg) / b.A;
      return e10Num({
        prompt: e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area and uses ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas in a year. For this problem the source energy factors are ' + fx(fe, 2) + ' for electricity and ' + fx(fg, 2) + ' for natural gas (values given for this problem; they depend on the grid and the year). Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. Find the source energy use intensity, in kBtu/(ft²·yr), to the nearest 0.1.',
        v: se, d: 1, unit: 'kBtu/(ft²·yr)',
        hints: ['Convert each fuel to site kBtu first, then multiply each by its own source factor.', 'Add the source energies and divide by the gross floor area.'],
        why: 'Electricity: $' + tnum(b.kwh * 3.412, 0) + ' \\times ' + fx(fe, 2) + ' = ' + tnum(b.kwh * 3.412 * fe, 0) + '$ kBtu of source energy. Gas: $' + tnum(b.th * 100, 0) + ' \\times ' + fx(fg, 2) + ' = ' + tnum(b.th * 100 * fg, 0) + '$ kBtu. Total $' + tnum(b.kwh * 3.412 * fe + b.th * 100 * fg, 0) + '$ kBtu, so source EUI $= ' + fx(se, 2) + '$ kBtu/(ft²·yr), or ' + fx(se, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th, fe: fe, fg: fg },
      });
    }
    if (kind === 'fuel-table') {
      const nf = r.int(2, 3), fl = E10FUELS.slice(0, nf), use = [b.kwh, b.th, r.step(500, 3000, 100)].slice(0, nf), fs = fl.map(function () { return 0; });
      const fac = fl.map(function (f, i) { return i === 0 ? r.pick([2.4, 2.8, 3.0]) : i === 1 ? r.pick([1.0, 1.05, 1.1]) : r.pick([1.0, 1.01, 1.1]); });
      const site = fl.map(function (f, i) { return Math.round(use[i] * f[2]); }), src = fl.map(function (f, i) { return Math.round(site[i] * fac[i]); });
      const st = e10Sum(site), ss = e10Sum(src);
      const rows = fl.map(function (f, i) { return [f[0], fmtc(use[i], 0) + ' ' + f[1], fx(f[2], f[2] === 3.412 ? 3 : f[2] === 91.5 ? 1 : 0) + ' kBtu per ' + f[1].replace(/s$/, ''), e10B(site[i], 0), fx(fac[i], 2), e10B(src[i], 0, Math.round((0.5 + 0.5 * fac[i] + 0.1) * 10) / 10)]; });
      rows.push(['Total', '—', '—', e10B(st, 0, 0.5 * nf + 0.5), '—', e10B(ss, 0, Math.round((0.5 + 0.5 * 3 * nf + 0.5 * nf + 0.5) * 10) / 10)]);
      return tb({
        prompt: 'The meters of ' + proj + ', an invented building, recorded the annual fuel use in the table. Convert each fuel to site energy in kBtu with the conversion given, then to source energy with the source factor given (factors for this problem), rounding each entry to the nearest whole number and carrying the rounded site energy into the source calculation. Then add the totals. Give every entry to the nearest whole number.',
        header: ['Fuel', 'Annual use', 'Conversion', 'Site energy (kBtu)', 'Source factor', 'Source energy (kBtu)'], rows: rows,
        hints: ['Site energy is the use times the conversion factor to kBtu; source energy is the site energy times the source factor.', 'Add each column of kBtu for the totals; never add kWh, therms and gallons directly.'],
        why: fl.map(function (f, i) { return f[0] + ': $' + tnum(use[i], 0) + ' \\times ' + (f[2] === 3.412 ? '3.412' : e10N(f[2], 1)) + ' = ' + tnum(site[i], 0) + '$ kBtu site, $\\times ' + fx(fac[i], 2) + ' = ' + tnum(src[i], 0) + '$ kBtu source'; }).join('; ') + '. Totals: ' + fmtc(st, 0) + ' kBtu site and ' + fmtc(ss, 0) + ' kBtu source.',
        meta: { kind: kind, use: use, conv: fl.map(function (f) { return f[2]; }), fac: fac },
      });
    }
    if (kind === 'tradeoff') {
      const Aw = r.step(4000, 9000, 500), Ar = r.step(6000, 15000, 500), Ag = r.step(800, 2400, 100), mw = r.pick([0.064, 0.07, 0.08]), mr = r.pick([0.03, 0.032, 0.04]), mg = r.pick([0.32, 0.38, 0.4, 0.45]);
      const pw = mw - r.pick([0.015, 0.02, 0.025]), pr = mr - r.pick([0.004, 0.006, 0.008]), allowed = mw * Aw + mr * Ar + mg * Ag, Ug = (allowed - pw * Aw - pr * Ar) / Ag;
      if (Ug < 0.2 || Ug > 0.9) again();
      return e10Num({
        prompt: 'The code excerpt written for this problem (the code in force for the project) allows the total-UA trade-off: the building complies if the proposed $\\sum U A$ is no more than $\\sum U_{max} A$ for the same areas, with maximum U-factors (Btu/(h·ft²·°F)) of ' + fx(mw, 3) + ' for walls, ' + fx(mr, 3) + ' for roofs and ' + fx(mg, 2) + ' for glazing. ' + e10Cap(proj) + ', an invented building, has ' + fmtc(Aw, 0) + ' ft² of net wall, ' + fmtc(Ar, 0) + ' ft² of roof and ' + fmtc(Ag, 0) + ' ft² of glazing. The design proposes $U = ' + fx(pw, 3) + '$ for the walls and $U = ' + fx(pr, 3) + '$ for the roof. What is the highest glazing U-factor that still complies, to two decimal places?',
        v: Ug, d: 2, unit: 'Btu/(h·ft²·°F)',
        hints: ['Find the allowed total UA by applying the maximum U-factors to all three areas.', 'Subtract the proposed wall and roof UA from it and divide what is left by the glazing area.'],
        why: 'Allowed: $' + fx(mw, 3) + ' \\times ' + tnum(Aw, 0) + ' + ' + fx(mr, 3) + ' \\times ' + tnum(Ar, 0) + ' + ' + fx(mg, 2) + ' \\times ' + tnum(Ag, 0) + ' = ' + tnum(allowed, 1) + '$ Btu/(h·°F). The proposed walls and roof use $' + fx(pw, 3) + ' \\times ' + tnum(Aw, 0) + ' + ' + fx(pr, 3) + ' \\times ' + tnum(Ar, 0) + ' = ' + tnum(pw * Aw + pr * Ar, 1) + '$, leaving $' + tnum(allowed - pw * Aw - pr * Ar, 1) + '$ for the glass: $U_g = ' + fx(Ug, 3) + '$, or ' + fx(Ug, 2) + ' to two decimal places. The better walls and roof buy a poorer window.',
        meta: { kind: kind, Aw: Aw, Ar: Ar, Ag: Ag, mw: mw, mr: mr, mg: mg, pw: pw, pr: pr },
      });
    }
    // eui-mc
    const net = Math.round(b.A * r.pick([0.8, 0.85, 0.88]) / 100) * 100, right = b.eui, e1 = (b.kwh + b.th * 100) / b.A, e2 = (b.kwh * 3.412 + b.th * 100) / net, e3 = (b.kwh * 3.412 + b.th * 10) / b.A;
    const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
    if (!spread(vals, 0.04)) again();
    const f = function (x) { return fx(x, 1) + ' kBtu/(ft²·yr)'; };
    return mc(r, {
      prompt: 'In a year the meters of ' + proj + ', an invented building, recorded ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas. The building has ' + fmtc(b.A, 0) + ' ft² of gross floor area, of which ' + fmtc(net, 0) + ' ft² is net rentable. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu, and report the energy use intensity on the gross floor area. What is the site EUI?',
      right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
      hints: ['Convert both fuels to kBtu, add them, and divide by the gross floor area.', 'One therm is 100 kBtu and one kWh is 3.412 kBtu.'],
      why: 'Total site energy is $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu, so $\\text{EUI} = ' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '/' + tnum(b.A, 0) + ' = ' + fx(right, 1) + '$. ' + f(vals[1]) + ' adds kWh to kBtu of gas without converting the electricity; ' + f(vals[2]) + ' divides by the net rentable area instead of the gross area; ' + f(vals[3]) + ' counts a therm as 10 kBtu.',
      meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th },
    });
  };

  // ---------- C10-12 Simulation in outline ----------
  // why each wrong choice of E10SIM fails (same order as its wrong array), and a pair of hints for each scenario
  const E10SIMWHY = [
    ['Meters record what the building actually used; a 40% gap points to inputs such as weather, schedules or plug loads that need checking, so the bills are not simply wrong.', 'Tuning an input to a value that is not true makes the totals match for the wrong reason and hides the real cause.', 'A finer time step changes numerical detail, not wrong inputs such as schedules or plug loads, so the gap would remain.'],
    ['The annual energy use intensity is a result the program calculates from its inputs.', 'The peak heating load is a result calculated from the envelope, the schedules and the weather.', 'The hours that rooms are too warm are a result of the run, not something the designer enters.'],
    ['Changing several inputs at once cannot show which one caused the difference.', 'Another building has a different design, use and weather, so its bills do not test this change.', 'A different weather file changes the result for reasons other than the glazing, so the comparison is no longer fair.'],
    ['An engine can be validated and still give a wrong answer from a wrong input; a result three times too large is a signal to look for an input error.', 'Adjusting the answer to match an expectation hides a possible error instead of finding it.', 'Deleting an input that is hard to know removes a real heat loss and hides the discrepancy.']];
  const E10SIMHINT = [
    ['Ask which inputs of a simulation come from the real building: weather, schedules, equipment and occupancy.', 'Look for the response that checks the model against evidence from the building.'],
    ['Ask which numbers a designer types in and which numbers the program works out.', 'An input describes the building or its use; a result is what the run reports back.'],
    ['To see what one change does, only that change should differ between the two runs.', 'Everything else, including the weather and the schedules, should stay the same.'],
    ['A simulation gives a wrong answer when an input is wrong, however good the engine is.', 'A rough check by hand shows whether the result is the right size.']];
  const E10SIM = [
    { sit: 'An energy simulation of {P}, an invented project, predicted 40% less annual energy than the first year of utility bills showed. What is the best first step in finding the cause?', right: 'Calibrate the model: compare its weather file, occupancy schedules and plug loads with what actually happened in the building.', wrong: ['Accept the bills as wrong, because a simulation is more accurate than meters.', 'Change the wall R-values until the totals match, whatever the actual walls are.', 'Rerun the same model with a finer time step and report the new total.'], key: 'calibrate' },
    { sit: 'A designer sets up an energy model of {P}, an invented project. Which of the following is an input to the simulation rather than a result it produces?', right: 'The R-value of the roof assembly.', wrong: ['The annual energy use intensity.', 'The peak heating load.', 'The number of hours the rooms are predicted to be too warm.'], key: 'R-value' },
    { sit: 'The team for {P}, an invented project, wants to know whether a larger south window area saves energy. They have one model of the current design. Which approach gives a result they can trust?', right: 'Change only the south glazing area, keep the weather file, schedules and every other input the same, and compare the two results.', wrong: ['Change the window area, the HVAC type and the schedules together, then compare.', 'Compare the new model with a different building\'s bills.', 'Use a different weather file for the second run to test robustness.'], key: 'only the south glazing' },
    { sit: 'A simulation of {P}, an invented project, reports a peak heating load that is three times what the designer expected. Before trusting or changing the design, what should the designer do?', right: 'Check the result against a quick hand estimate of the envelope $UA$ and air leakage at the design temperature difference.', wrong: ['Trust the software, because its engine is validated.', 'Round the result down to the number expected and move on.', 'Delete the air leakage input, since it is the hardest to know.'], key: 'hand estimate' },
  ];

  G['C10-12'] = function (r) {
    const kind = r.pick(['balance-point', 'bin-table', 'annual-compare', 'step', 'sim-mc', 'balance-mc']), proj = r.pick(E10PROJ);
    if (kind === 'balance-point' || kind === 'balance-mc') {
      const UA = r.step(300, 1200, 50), tset = r.pick([68, 70, 72]), q1 = r.step(4000, 14000, 500), q2 = r.step(0, 6000, 500);
      const Q = q1 + q2, tb = tset - Q / UA;
      if (tb < 20 || tb > 62) again();
      const txt = e10Cap(proj) + ', an invented building, has a heat loss coefficient of $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) for envelope and air leakage together. The thermostat is set at ' + tset + '°F. In the hours considered, internal gains average ' + fmtc(q1, 0) + ' Btu/h' + (q2 ? ' and solar gains average ' + fmtc(q2, 0) + ' Btu/h' : ' and there is no useful solar gain') + '. ';
      const meta = { kind: kind, UA: UA, tset: tset, q1: q1, q2: q2 };
      if (kind === 'balance-point') {
        return e10Num({
          prompt: txt + 'Find the balance-point outdoor temperature, below which the building needs heating, to one decimal place.',
          v: tb, d: 1, unit: '°F',
          hints: ['At the balance point the heat lost, $UA(T_{set} - T_{bal})$, equals the free gains.', 'Solve for $T_{bal}$: set temperature minus gains divided by $UA$.'],
          why: 'Total gains $' + tnum(Q, 0) + '$ Btu/h. $T_{bal} = T_{set} - Q/UA = ' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + fx(tb, 2) + '$°F, or ' + fx(tb, 1) + ' to one decimal place.',
          meta: meta,
        });
      }
      const vals = [tb, tset + Q / UA, Q / UA, tset - q1 / UA].map(function (x) { return Math.round(x); });
      if (!q2 || !spread(vals, 0.04)) again();
      const f = function (x) { return x + '°F'; };
      return mc(r, {
        prompt: txt + 'What is the balance-point outdoor temperature, to the nearest degree?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Heat lost to the outdoors at the balance point equals all the free heat gains, internal and solar together.', 'The gains lower the temperature at which heating is needed: subtract their effect from the set temperature.'],
        why: '$T_{bal} = ' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + fx(tb, 2) + '$°F, about ' + vals[0] + '°F. ' + vals[1] + '°F adds the gains to the set temperature instead of subtracting; ' + vals[2] + '°F is only the temperature rise the gains cause, not an outdoor temperature; ' + vals[3] + '°F leaves out the solar gains.',
        meta: meta,
      });
    }
    if (kind === 'bin-table') {
      const UA = r.step(300, 900, 50), tset = r.pick([68, 70, 72]), tbal = r.int(48, 58), Q = UA * (tset - tbal), n = r.int(3, 4);
      const bins = [tbal - 8, tbal - 18, tbal - 28, tbal - 38].slice(0, n).map(function (t, i) { return Math.round(t / 5) * 5; });
      const hrs = bins.map(function () { return r.step(100, 300, 20); });
      const load = bins.map(function (t) { return UA * (tbal - t); }), en = bins.map(function (t, i) { return Math.round(load[i] * hrs[i] / 1000); });
      if (bins.some(function (t) { return t >= tbal; }) || en.some(function (e, i) { return Math.abs(load[i] * hrs[i] / 1000 - e) > 1e-6; })) again();
      const total = e10Sum(en);
      const rows = bins.map(function (t, i) { return [e10S(t, 0) + '°F', fmtc(hrs[i], 0), e10B(load[i], 0), e10B(en[i], 0)]; });
      rows.push(['Total', fmtc(e10Sum(hrs), 0), '—', e10B(total, 0)]);
      return tb({
        prompt: e10Cap(proj) + ', an invented building, has $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) and a thermostat set point of ' + tset + '°F. Its internal and solar gains average ' + fmtc(Q, 0) + ' Btu/h. In a bin analysis the year\'s hours are sorted into outdoor-temperature bins, listed below with the hours in each. Find the balance point, then for each bin the heating load while the bin lasts, $UA(T_{bal} - T_{bin})$, and the heating energy of the bin in kBtu, to the nearest whole number. Add the energies for the total.',
        header: ['Bin temperature', 'Hours in bin', 'Heating load (Btu/h)', 'Heating energy (kBtu)'], rows: rows,
        hints: ['The balance point is $T_{set} - Q_{gains}/UA$; every bin listed is colder than it.', 'Energy is load times hours, divided by 1,000 to give kBtu.'],
        why: 'Balance point $' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + tbal + '$°F. ' + bins.map(function (t, i) { return (i ? 'at ' : 'At ') + e10S(t, 0) + '°F the load is $' + tnum(UA, 0) + ' \\times (' + tbal + ' - ' + e10P(t, 0) + ') = ' + tnum(load[i], 0) + '$ Btu/h, and $' + tnum(load[i], 0) + ' \\times ' + hrs[i] + ' / 1000 = ' + tnum(en[i], 0) + '$ kBtu'; }).join('; ') + '. Total ' + fmtc(total, 0) + ' kBtu.',
        meta: { kind: kind, UA: UA, tset: tset, Q: Q, bins: bins, hours: hrs },
      });
    }
    if (kind === 'annual-compare') {
      const tset = r.pick([68, 70, 72]), Q = r.step(6000, 16000, 1000), UAa = r.step(500, 900, 50), UAb = UAa - r.step(100, 250, 50);
      const bins = [55, 45, 35, 25, 15], hrs = bins.map(function () { return r.step(300, 900, 50); });
      const E = function (UA) { const tb = tset - Q / UA; let s = 0; bins.forEach(function (t, i) { if (t < tb) s += UA * (tb - t) * hrs[i] / 1000; }); return s; };
      const sv = E(UAa) - E(UAb), ea = E(UAa), eb = E(UAb);
      if (UAb < 250 || sv < 400 || eb < 100 || Math.abs(sv / 10 - Math.floor(sv / 10) - 0.5) < 0.02) again();
      return e10Num({
        prompt: 'For ' + proj + ', an invented building, a designer compares two envelopes: option A has $UA = ' + fmtc(UAa, 0) + '$ Btu/(h·°F) and option B, with more insulation, has $UA = ' + fmtc(UAb, 0) + '$ Btu/(h·°F). The thermostat is set at ' + tset + '°F and gains average ' + fmtc(Q, 0) + ' Btu/h in both. The year\'s hours fall in these bins: ' +
          bins.map(function (t, i) { return fmtc(hrs[i], 0) + ' h at ' + t + '°F'; }).join(', ') + '. Heating is needed only in bins colder than the balance point of each option, with load $UA(T_{bal} - T_{bin})$. How much heating energy does option B save in a year compared with option A, to the nearest 10 kBtu?',
        v: sv, d: -1, unit: 'kBtu',
        hints: ['Each option has its own balance point, $T_{set} - Q/UA$; a bin only counts if it is colder than that.', 'Add load times hours over the counted bins for each option, in kBtu, then subtract.'],
        why: 'Option A: $T_{bal} = ' + fx(tset - Q / UAa, 1) + '$°F, heating energy $' + tnum(ea, 0) + '$ kBtu. Option B: $T_{bal} = ' + fx(tset - Q / UAb, 1) + '$°F, heating energy $' + tnum(eb, 0) + '$ kBtu. Saving $' + tnum(sv, 1) + '$ kBtu, or ' + fmtc(e10Round(sv, -1), 0) + ' kBtu to the nearest 10. Option B also lowers its own balance point, so some mild bins drop out of its count.',
        meta: { kind: kind, tset: tset, Q: Q, UAa: UAa, UAb: UAb, bins: bins, hours: hrs },
      });
    }
    if (kind === 'step') {
      const UA = r.step(300, 900, 50), C = r.step(8000, 30000, 1000), Tout = r.step(10, 40, 5), T0 = r.int(58, 66), Q = r.step(6000, 20000, 1000), dt = r.pick([0.5, 1]);
      const T1 = T0 + (Q - UA * (T0 - Tout)) * dt / C, T2 = T1 + (Q - UA * (T1 - Tout)) * dt / C;
      if (Math.abs(T1 - T0) < 0.15 || Math.abs(T1 - T0) > 3) again();
      return e10Num({
        prompt: 'A simple time-step model treats a room of ' + proj + ', an invented building, as one lumped mass: $T_{k+1} = T_k + \\big(Q - UA\\,(T_k - T_{out})\\big)\\,\\Delta t / C$. Use $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F), heat capacity $C = ' + tnum(C, 0) + '$ Btu/°F, free heat gain $Q = ' + tnum(Q, 0) + '$ Btu/h, outdoor temperature ' + Tout + '°F and a time step $\\Delta t = ' + dt + '$ h. The room starts at ' + T0 + '°F. Carry full precision between steps. What is the room temperature after two time steps, to two decimal places?',
        v: T2, d: 2, unit: '°F',
        hints: ['Step 1: the net heat is $Q - UA(T_0 - T_{out})$; multiply by $\\Delta t$ and divide by $C$ to get the temperature change.', 'Use the new temperature as the starting point for the second step, with the same $Q$ and $T_{out}$.'],
        why: 'Step 1: $T_1 = ' + T0 + ' + (' + tnum(Q, 0) + ' - ' + tnum(UA, 0) + '(' + T0 + ' - ' + Tout + '))(' + dt + ')/' + tnum(C, 0) + ' = ' + fx(T1, 3) + '$°F. Step 2: $T_2 = ' + fx(T1, 3) + ' + (' + tnum(Q, 0) + ' - ' + tnum(UA, 0) + '(' + fx(T1, 3) + ' - ' + Tout + '))(' + dt + ')/' + tnum(C, 0) + ' = ' + fx(T2, 3) + '$°F, or ' + fx(T2, 2) + ' to two decimal places. The room drifts toward the temperature where gains equal losses, $T_{out} + Q/UA$.',
        meta: { kind: kind, UA: UA, C: C, Tout: Tout, T0: T0, Q: Q, dt: dt },
      });
    }
    const si = r.int(0, E10SIM.length - 1), s = E10SIM[si];
    return mc(r, {
      prompt: s.sit.replace('{P}', proj), right: s.right, wrong: s.wrong,
      hints: E10SIMHINT[si],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10SIMWHY[si][i]; }).join(' '),
      meta: { kind: kind, scenario: si },
    });
  };

/* Part C12: fresh ARE-style problems for Environmental systems II (HVAC, plumbing, fire protection, electrical,
   renewable energy, lighting, controls, acoustics and integration). Every number is drawn and computed in code; people,
   firms and buildings are invented; code-like values are given in each prompt as the values to use. */

// ---------- helpers (prefix m12) ----------
const m12Off = ['Maple Court Offices', 'Redwood Plaza Offices', 'Summit Row Offices', 'Lakeview Training Center', 'Granite Point Medical Office'];
const m12Hall = ['Meridian Civic Center', 'Northgate Community College', 'Brightwater Hotel', 'Lakeview Training Center', 'Willow Run Elementary School'];
const m12Bld = ['Harbor Street Library', 'Maple Court Offices', 'Cedar Flats Housing', 'Juniper Street Clinic', 'Lakeview Training Center',
  'Northgate Community College', 'Willow Run Elementary School', 'Brightwater Hotel', 'Meridian Civic Center', 'Fernwood Public Library',
  'Alder Creek Middle School', 'Granite Point Medical Office'];
function m12R(v, d) { if (d >= 0) return roundTo(v, d); const k = Math.pow(10, -d); return Math.round((v + 1e-9) / k) * k; }
// a tolerance: 0.6 of one step of the rounding, or rel times the answer when that is larger
function m12Tol(v, d, rel) { const st = Math.pow(10, -d); return String(+Math.max(0.6 * st, (rel || 0) * Math.abs(v)).toPrecision(3)); }
function m12Rnd(d, unit) {
  const u = unit ? (unit === '%' || unit.charAt(0) === '°' ? unit : ' ' + unit) : '';
  if (d === 1) return 'to the nearest 0.1' + u;
  if (d === 2) return 'to the nearest 0.01' + u;
  if (d === 3) return 'to the nearest 0.001' + u;
  if (d === -1) return 'to the nearest 10' + u;
  if (d === -2) return 'to the nearest 100' + u;
  return 'to the nearest whole number';
}
// a num item whose key is v rounded to d decimals as the prompt asks
function m12Num(o) {
  const a = m12R(o.v, o.d);
  return num({ prompt: o.prompt, answer: a, tol: o.tol != null ? o.tol : m12Tol(a, o.d, o.rel), unit: o.unit, hints: o.hints, why: o.why, meta: o.meta });
}
// a count that a rule rounds up: whole number, no tolerance
function m12Cnt(o) { return num({ prompt: o.prompt, answer: o.v, tol: '0', unit: o.unit, hints: o.hints, why: o.why, meta: o.meta }); }
// numeric mc: right value and three errors, labelled with a formatter; again() unless the four are well separated
function m12Mc(r, o) {
  const vals = [o.right].concat(o.wrong);
  if (!spread(vals, o.rel || 0.03)) again();
  const f = o.fmt;
  return mc(r, { prompt: o.prompt, right: f(o.right), wrong: o.wrong.map(f), hints: o.hints, why: o.why, meta: o.meta });
}
// 'a' or 'an' before a word
function m12An(w) { return /^[aeiou]/i.test(w) ? 'an' : 'a'; }
// buildings that plausibly hold a mix of classrooms, offices, dining, a gym and meeting rooms; and ones with laboratories
const m12Mixed = ['Northgate Community College', 'Meridian Civic Center', 'Lakeview Training Center'];
const m12Sch = ['Willow Run Elementary School', 'Alder Creek Middle School', 'Northgate Community College', 'Lakeview Training Center'];
const m12Labs = ['Pinecrest Research Laboratories', 'Northgate Community College', 'Lakeview Training Center'];
// 'a, b and c'
function m12Join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
const m12L = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
// a ceil that ignores 1e-9 noise
function m12Ceil(x) { return Math.ceil(x - 1e-9); }
// a negative number in parentheses inside a subtraction; a signed term for an addition ('+ 3.5' or '- 3.5')
function m12P(x) { return x < 0 ? '(' + x + ')' : String(x); }
function m12Sg(x, d) { return (x < 0 ? '- ' : '+ ') + fx(Math.abs(x), d); }
// call fn up to n times (it returns an object, or null to try again); redraw the item when every try fails
function m12Try(n, fn) { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; } again(); }
// the kind of problem is drawn once per item (not on every redraw), so that rejected draws do not skew the mix
function m12Kind(r, list, tag) { const k = 'k_' + (tag || ''); if (r[k] === undefined) r[k] = r.pick(list); return r[k]; }

// ---------- C12-01 HVAC systems ----------
const m12Sys = [
  { s: 'The Pinecrest Research Laboratories (an invented building) are three stories of chemistry laboratories. Fume hoods exhaust most of the air from every laboratory, the rooms must be supplied with 100% outdoor air that is not recirculated between laboratories, and each laboratory module needs its own temperature control.',
    right: 'An all-air variable air volume system with 100% outdoor air, exhaust heat recovery and reheat at each zone',
    wrong: ['Fan-coil units in each laboratory on chilled and hot water, with a small ventilation duct, because pipes are smaller than ducts',
      'Radiant ceiling panels on hot and chilled water, because they need no fans and no ducts',
      'A split heat pump in each laboratory that recirculates room air, because it is the least costly equipment'],
    why: 'Laboratory air is exhausted in large volumes and must be replaced with outdoor air, so the air itself has to be conditioned centrally and carried to every module: an all-air system does this. The fan-coil units recirculate laboratory air and their small ventilation duct cannot replace what the hoods exhaust; the radiant panels carry heat but bring no ventilation air at all; the split heat pumps recirculate room air and bring in no outdoor air.' },
  { s: 'The Brightwater Hotel (an invented building) has 120 guest rooms off double-loaded corridors. The corridor ceilings leave only 12 in. for ducts, every guest must control the room temperature and the noise, and each room needs only a small amount of ventilation air.',
    right: 'An air-water system: a fan-coil unit in each room on chilled and hot water, plus a small central duct that delivers ventilation air along the corridor',
    wrong: ['An all-air system with a large supply duct and a terminal box in every room, because air can carry both the heat and the ventilation',
      'Hydronic baseboard heating in every room, because water carries heat in small pipes',
      'One constant-volume air handler for each floor with a single thermostat, because it has the fewest parts'],
    why: 'Water carries heat in pipes a fraction of the size of ducts, so the fan-coil units fit the shallow ceilings and give each room its own control; the small ventilation duct supplies the little outdoor air a room needs. The all-air system would need ducts that do not fit in 12 in. and a box in every room; baseboard heating supplies no cooling and no ventilation; one thermostat per floor cannot give each guest control.' },
  { s: 'The Meridian Civic Center (an invented building) has a 600-seat auditorium. Its occupancy changes from empty to full within minutes, it needs a large volume of ventilation air when full, and the room must be quiet during performances.',
    right: 'An all-air system on a variable air volume air handler outside the room, with low-velocity ducts and diffusers that vary the airflow with occupancy',
    wrong: ['Fan-coil units in the seating area, because water pipes are small and easy to hide',
      'A radiant floor on hot and chilled water, because radiant surfaces make no noise',
      'A baseboard hot water loop with operable windows, because it uses the least energy'],
    why: 'The load swings with the audience and most of it is people and ventilation air, so the system must carry a large and variable airflow: an all-air system with the fans outside the room and low-velocity ducts does this quietly. Fan-coil units in the seating add fan noise and cannot carry the ventilation; a radiant floor responds too slowly and supplies no air; baseboard heat does no cooling and no ventilation.' },
  { s: 'The Fernwood Public Works garage (an invented building) is a heated vehicle repair bay with a very high ceiling, few people, no cooling requirement, and a concrete floor slab that is being poured new. Exhaust from the vehicles, and the makeup air for it, are handled by a separate system.',
    right: 'A hydronic system with hot water tubing in the slab and hot water unit heaters, because only heat is needed',
    wrong: ['An all-air variable air volume system with cooling coils and reheat, because it is the most flexible',
      'A chilled beam system with a ventilation duct, because it is air-water',
      'Electric resistance baseboard at the walls, because it needs no pipes or ducts'],
    why: 'Only heating is needed, the people are few, and the tall space makes air systems waste heat at the ceiling, so hot water in the new slab and unit heaters is the plain fit. The VAV system would pay for ducts and cooling coils that the load never uses; chilled beams exist to carry a cooling load that this building does not have; resistance baseboard cannot warm a tall room evenly and has a COP of only 1.' },
  { s: 'The Alder Creek Middle School (an invented building) is a masonry school being renovated. The existing ceilings are only 9 ft high and have no room above them for ducts, the classrooms need cooling and a modest amount of outdoor air, and the structure cannot take new large openings.',
    right: 'An air-water system: chilled water and hot water to fan-coil or chilled-beam terminals, with small dedicated outdoor-air ducts',
    wrong: ['An all-air variable air volume system with a large supply duct to every classroom',
      'Hot water radiators only, because the building already has a boiler',
      'Electric baseboard with window air conditioners, because they require no building work'],
    why: 'Water carries most of the heat, so the pipes and the small outdoor-air ducts fit through the existing walls and ceilings without new large openings. All-air distribution needs ducts several times larger than the space allows; radiators give no cooling and no ventilation; baseboard heating plus window units give no controlled ventilation and cannot be coordinated as one system.' },
];

G['C12-01'] = function (r) {
  const kind = m12Kind(r, ['air-cfm', 'water-gpm', 'ratio', 'coil-table', 'system-mc', 'system-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'air-cfm') {
    const on = r.pick(m12Off);
    const A = r.step(2000, 6000, 500), per = r.pick([100, 125, 150]), n = Math.round(A / per);
    const lpd = r.step(0.8, 1.2, 0.1), epd = r.step(0.8, 1.6, 0.1), env = r.step(6000, 20000, 1000), tr = 75, ts = r.pick([53, 55, 57]);
    const qp = n * 250, ql = lpd * A * 3.412, qe = epd * A * 3.412, q = qp + ql + qe + env, dT = tr - ts, cfm = q / (1.08 * dT);
    return m12Num({
      prompt: 'One floor of the ' + on + ' (an invented building) is ' + fmtc(A, 0) + ' ft² of open office with ' + n + ' people. At the peak hour each person gives off 250 Btu/h of sensible heat, the lighting uses ' + fx(lpd, 1) +
        ' W/ft² and the equipment ' + fx(epd, 1) + ' W/ft² (take 1 W as 3.412 Btu/h), and the envelope and sun add ' + fmtc(env, 0) + ' Btu/h. The room is held at ' + tr + '°F and the supply air is at ' + ts +
        '°F. Using $\\text{cfm} = Q/(1.08\\,\\Delta T)$, find the supply airflow the floor needs, in cfm, ' + m12Rnd(-1, 'cfm') + '.',
      v: cfm, d: -1, unit: 'cfm',
      hints: ['Add every sensible gain first: people, lights, equipment (watts times 3.412) and the envelope.', 'Then divide the total by $1.08\\,\\Delta T$, where $\\Delta T$ is the room temperature minus the supply temperature.'],
      why: 'People: $' + n + ' \\times 250 = ' + tnum(qp, 0) + '$ Btu/h. Lights: $' + fx(lpd, 1) + ' \\times ' + tnum(A, 0) + ' \\times 3.412 = ' + tnum(ql, 0) + '$ Btu/h. Equipment: $' + fx(epd, 1) + ' \\times ' + tnum(A, 0) + ' \\times 3.412 = ' + tnum(qe, 0) +
        '$ Btu/h. With the envelope gain, $Q = ' + tnum(q, 0) + '$ Btu/h. $\\Delta T = ' + tr + ' - ' + ts + ' = ' + dT + '$°F, so $\\text{cfm} = ' + tnum(q, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$, which is ' + fmtc(m12R(cfm, -1), 0) + ' cfm to the nearest 10 cfm.',
      meta: { kind: kind, A: A, n: n, lpd: lpd, epd: epd, env: env, tr: tr, ts: ts },
    });
  }
  if (kind === 'water-gpm') {
    const T = r.step(40, 200, 10), f = r.pick([0.6, 0.7, 0.75, 0.8]), ts = r.pick([42, 44, 45]), dT = r.pick([10, 12, 14, 16]);
    const q = T * f * 12000, gpm = q / (500 * dT);
    return m12Num({
      prompt: 'The chilled water plant of the ' + bn + ' (an invented building) has a peak cooling load of ' + T + ' tons (1 ton = 12,000 Btu/h). The fan-coil loop serves ' + pct(f, 0) + ' of that load; the rest is served by a separate air handler loop. Water leaves the chiller at ' + ts +
        '°F and returns from the fan-coil loop at ' + (ts + dT) + '°F. Using $Q = 500 \\times \\text{gpm} \\times \\Delta T$, find the flow in the fan-coil loop, in gpm, ' + m12Rnd(1, 'gpm') + '.',
      v: gpm, d: 1, unit: 'gpm',
      hints: ['First find the load the fan-coil loop carries, in Btu/h.', 'Then divide by $500\\,\\Delta T$, with $\\Delta T$ the water temperature rise across the loop.'],
      why: 'The fan-coil loop carries $' + T + ' \\times ' + fx(f, 2) + ' = ' + fx(T * f, 1) + '$ tons, which is $' + tnum(q, 0) + '$ Btu/h. The water rises $' + (ts + dT) + ' - ' + ts + ' = ' + dT + '$°F, so $\\text{gpm} = ' + tnum(q, 0) + '/(500 \\times ' + dT + ') = ' + fx(gpm, 1) + '$ gpm. Using 1.08 in place of 500 would treat the water as air.',
      meta: { kind: kind, T: T, f: f, ts: ts, dT: dT },
    });
  }
  if (kind === 'ratio') {
    const q = r.step(60000, 300000, 20000), dTa = r.pick([18, 20, 22]), dTw = r.pick([10, 12, 14, 16]);
    const cfm = q / (1.08 * dTa), gpm = q / (500 * dTw), ratio = cfm / (gpm * 0.1337);
    return m12Num({
      prompt: 'A zone group in the ' + bn + ' (an invented building) has a sensible load of ' + fmtc(q, 0) + ' Btu/h. If the load were carried by air, the supply air would be ' + dTa + '°F cooler than the room; if it were carried by chilled water, the water would warm by ' + dTw +
        '°F. Use $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$ for air and $Q = 500 \\times \\text{gpm} \\times \\Delta T$ for water, and 1 gallon = 0.1337 ft³. How many cubic feet of air must move per minute for each cubic foot of water per minute that carries the same load? Give the ratio ' + m12Rnd(0) + '.',
      v: ratio, d: 0, rel: 0.002, unit: '',
      hints: ['Find the airflow in cfm and the water flow in gpm for the same $Q$, then put both in cubic feet per minute.', 'Water in cubic feet per minute is gpm times 0.1337; divide the air volume flow by it.'],
      why: 'Air: $\\text{cfm} = ' + tnum(q, 0) + '/(1.08 \\times ' + dTa + ') = ' + tnum(cfm, 1) + '$. Water: $\\text{gpm} = ' + tnum(q, 0) + '/(500 \\times ' + dTw + ') = ' + fx(gpm, 2) + '$ gpm, which is $' + fx(gpm, 2) + ' \\times 0.1337 = ' + fx(gpm * 0.1337, 3) + '$ ft³/min. The ratio is $' + tnum(cfm, 1) + '/' + fx(gpm * 0.1337, 3) + ' = ' + tnum(ratio, 0) +
        '$: thousands of times as much air volume as water volume, which is why water moves heat in small pipes and air needs large ducts.',
      meta: { kind: kind, q: q, dTa: dTa, dTw: dTw },
    });
  }
  if (kind === 'coil-table') {
    const rows = [
      { n: 'Heating coil (hot water)', q: r.step(120000, 400000, 20000), u: 'Btu/h', dT: r.pick([20, 30, 40]) },
      { n: 'Chilled water coil', q: r.step(10, 60, 5), u: 'tons', dT: r.pick([10, 12, 14]) },
      { n: 'Preheat coil (hot water)', q: r.step(60000, 200000, 10000), u: 'Btu/h', dT: r.pick([30, 40]) },
      { n: 'Fan-coil unit (chilled water)', q: r.step(6000, 24000, 1000), u: 'Btu/h', dT: r.pick([8, 10, 12]) }];
    rows.forEach(function (w) { w.btu = w.u === 'tons' ? w.q * 12000 : w.q; w.g = roundTo(w.btu / (500 * w.dT), 1); });
    const tot = roundTo(rows.reduce(function (s, w) { return s + w.g; }, 0), 1);
    const out = rows.map(function (w) { return [w.n, fmtc(w.q, 0) + ' ' + w.u, String(w.dT), { v: w.g, tol: 0.06 }]; });
    out.push(['Total flow (sum of the rounded flows)', '', '', { v: tot, tol: 0.1 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the water coils below. Using $\\text{gpm} = Q/(500\\,\\Delta T)$ with $Q$ in Btu/h and $\\Delta T$ the water temperature change across the coil in °F, fill in the flow of each coil ' + m12Rnd(1, 'gpm') + '. Convert tons to Btu/h first (1 ton = 12,000 Btu/h). Enter the total as the sum of the rounded flows.',
      header: ['Coil', 'Load', 'Water ΔT (°F)', 'Flow (gpm)'], rows: out,
      hints: ['Divide each load, in Btu/h, by 500 times its water temperature difference.', 'The chilled water coil is given in tons: multiply by 12,000 first.'],
      why: rows.map(function (w) { return w.n + ': ' + (w.u === 'tons' ? fmtc(w.q, 0) + ' tons is ' + fmtc(w.btu, 0) + ' Btu/h; ' : '') + '$' + tnum(w.btu, 0) + '/(500 \\times ' + w.dT + ') = ' + fx(w.g, 1) + '$ gpm'; }).join('. ') + '. The total is $' + fx(tot, 1) + '$ gpm.',
      meta: { kind: kind, rows: rows.map(function (w) { return { q: w.q, u: w.u, dT: w.dT }; }) },
    });
  }
  // system-mc
  const k = r.int(0, m12Sys.length - 1), S = m12Sys[k];
  return mc(r, {
    prompt: S.s + ' Which HVAC approach best fits this building?',
    right: S.right, wrong: S.wrong,
    hints: ['Ask what has to carry the heat and what has to carry the ventilation air in this building.', 'Compare how much duct space, noise and control each choice needs with what the building allows.'],
    why: S.why,
    meta: { kind: kind, scenario: k },
  });
};

// ---------- C12-02 Loads, airflow and ducts ----------
// a supply duct plan: trunk S1 (from the air handler), S2, S3 and two branches S4 (up, 2 diffusers) and S5 (down, 2 diffusers);
// d = six diffuser airflows; ids = the region ID of S1..S5
function m12DuctFig(d6, ids) {
  const d = dw(680, 340, 'Supply duct plan: diffusers labeled in cfm (not to scale)');
  const Y = 170, TH = 24, J1 = 262, J2 = 442, XE = 600, BW = 20;
  d.shapes.push(sRect(null, 16, 146, 56, 48, { weight: 2, label: 'AHU' }));
  d.shapes.push(sRect(ids[0], 72, Y - TH / 2, J1 - 72, TH, { fill: 'gypsum', weight: 2, label: ids[0].slice(-1) }));
  d.shapes.push(sRect(ids[1], J1, Y - TH / 2, J2 - J1, TH, { fill: 'gypsum', weight: 2, label: ids[1].slice(-1) }));
  d.shapes.push(sRect(ids[2], J2, Y - TH / 2, XE - J2, TH, { fill: 'gypsum', weight: 2, label: ids[2].slice(-1) }));
  d.shapes.push(sRect(ids[3], J1 - BW / 2, 84, BW, Y - TH / 2 - 84, { fill: 'gypsum', weight: 2, label: ids[3].slice(-1) }));
  d.shapes.push(sRect(ids[4], J2 - BW / 2, Y + TH / 2, BW, 262 - Y - TH / 2, { fill: 'gypsum', weight: 2, label: ids[4].slice(-1) }));
  const sq = function (cx, cy, v, ty) { d.shapes.push(sRect(null, cx - 12, cy - 12, 24, 24, { weight: 2 })); d.shapes.push(sText(cx, ty, v + ' cfm', { anchor: 'middle' })); };
  d.shapes.push(sLine(J1 - 60, 84, J1 + 60, 84, { weight: 2 }));
  sq(J1 - 60, 84, d6[0], 54); sq(J1 + 60, 84, d6[1], 54);
  d.shapes.push(sLine(J2 - 60, 262, J2 + 60, 262, { weight: 2 }));
  sq(J2 - 60, 262, d6[2], 300); sq(J2 + 60, 262, d6[3], 300);
  sq(XE + 14, Y, d6[4], 142);
  d.shapes.push(sLine(520, 118, 520, Y - TH / 2, { weight: 2 }));
  sq(520, 106, d6[5], 76);
  return d;
}

G['C12-02'] = function (r) {
  const kind = m12Kind(r, ['duct-dia', 'load-equip', 'hot-duct', 'airflow-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'duct-dia') {
    const nz = r.int(2, 6), q = r.step(9000, 30000, 1500), ts = r.pick([53, 55, 57]), V = r.step(800, 1500, 100);
    const dT = 75 - ts, cfm = nz * q / (1.08 * dT), A = cfm / V, D = 24 * Math.sqrt(A / Math.PI);
    return m12Num({
      prompt: 'One air handler in the ' + bn + ' (an invented building) serves ' + nz + ' identical zones, each with a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The rooms are held at 75°F and the supply air is at ' + ts + '°F. The main supply duct is round and is sized for a velocity of ' + tnum(V, 0) +
        ' fpm. Using $\\text{cfm} = Q/(1.08\\,\\Delta T)$ and $A = \\text{cfm}/V$, find the diameter of the main duct, in inches, ' + m12Rnd(1, 'inch') + '.',
      v: D, d: 1, rel: 0.002, unit: 'in.',
      hints: ['Find the total airflow first: the sum of the zone loads over $1.08\\,\\Delta T$.', 'Divide the airflow by the velocity to get the area in ft², then use $A = \\pi D^2/4$ and convert feet to inches.'],
      why: 'The total load is $' + nz + ' \\times ' + tnum(q, 0) + ' = ' + tnum(nz * q, 0) + '$ Btu/h and $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, so $\\text{cfm} = ' + tnum(nz * q, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The area is $A = ' + tnum(cfm, 0) + '/' + tnum(V, 0) + ' = ' + fx(A, 2) +
        '$ ft². Then $D = 2\\sqrt{A/\\pi} = 2\\sqrt{' + fx(A, 2) + '/\\pi} = ' + fx(D / 12, 3) + '$ ft, or ' + fx(D, 1) + ' in.',
      meta: { kind: kind, nz: nz, q: q, ts: ts, V: V },
    });
  }
  if (kind === 'load-equip') {
    const hn = r.pick(m12Hall);
    const sizes = [5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50];
    const qs = r.step(36000, 420000, 6000), dg = r.pick([20, 25, 30, 35, 40]), dT = r.pick([18, 20, 22]);
    const cfm = qs / (1.08 * dT), ql = 0.68 * cfm * dg, tons = (qs + ql) / 12000;
    let size = null;
    for (let i = 0; i < sizes.length; i++) if (sizes[i] >= tons) { size = sizes[i]; break; }
    if (size === null || tons < 3) again();
    for (let i = 0; i < sizes.length; i++) if (Math.abs(sizes[i] - tons) < 0.12) again();
    return num({
      prompt: 'The assembly hall of the ' + hn + ' (an invented building) has a sensible cooling load of ' + fmtc(qs, 0) + ' Btu/h, which a single packaged cooling unit must remove by supplying air ' + dT + '°F cooler than the room. The supply air is also drier than the room air by ' + dg +
        ' grains of water per pound of dry air, so the unit must remove a latent load too. Take the latent load as $Q_L = 0.68 \\times \\text{cfm} \\times \\Delta\\text{grains}$ and the sensible load as $Q_S = 1.08 \\times \\text{cfm} \\times \\Delta T$ (1 ton = 12,000 Btu/h). The manufacturer lists packaged units of ' + sizes.join(', ') +
        ' tons. Find the size of the smallest listed unit whose capacity covers the total (sensible plus latent) load. Give the listed size exactly as listed, in tons.',
      answer: size, tol: '0', unit: 'tons',
      hints: ['Find the airflow from the sensible load first; the latent load needs that airflow.', 'Add the sensible and latent loads, convert to tons, then pick the next listed size at or above it.'],
      why: 'The airflow is $\\text{cfm} = ' + tnum(qs, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The latent load is $0.68 \\times ' + tnum(cfm, 0) + ' \\times ' + dg + ' = ' + tnum(ql, 0) + '$ Btu/h, so the total is $' + tnum(qs + ql, 0) + '$ Btu/h, or $' + fx(tons, 2) + '$ tons. The smallest listed unit at or above that is ' + size +
        ' tons. A unit chosen from the sensible load alone ($' + fx(qs / 12000, 2) + '$ tons) would leave the latent load uncovered.',
      meta: { kind: kind, qs: qs, dg: dg, dT: dT, sizes: sizes },
    });
  }
  if (kind === 'hot-duct') {
    let d6 = [];
    for (let i = 0; i < 6; i++) d6.push(r.step(100, 400, 25));
    const S = { 1: d6.reduce(function (a, b) { return a + b; }, 0), 4: d6[0] + d6[1], 5: d6[2] + d6[3], 3: d6[4] + d6[5] };
    S[2] = S[3] + S[5];
    const vals = [S[1], S[2], S[3], S[4], S[5]];
    if (!spread(vals, 0.01)) again();
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (Math.abs(vals[i] - vals[j]) < 50) again();
    const lets = r.shuffle(['A', 'B', 'C', 'D', 'E']).map(function (x) { return 'seg-' + x; });   // lets[k] is the id of S(k+1)
    const ids = [lets[0], lets[1], lets[2], lets[3], lets[4]];
    const v = r.rand() < 0.6 ? 'value' : 'most';
    let ans, ptxt, wtxt;
    if (v === 'value') {
      const t = r.pick([2, 3, 4, 5]);
      ans = ids[t - 1];
      ptxt = 'Click the duct segment that carries ' + tnum(S[t], 0) + ' cfm.';
      wtxt = 'Each segment carries the sum of the diffusers beyond it. The two upper diffusers give ' + fmtc(S[4], 0) + ' cfm, the two lower ones ' + fmtc(S[5], 0) + ' cfm and the two at the end ' + fmtc(S[3], 0) + ' cfm; the segment after the lower branch carries ' + fmtc(S[3], 0) + ' + ' + fmtc(S[5], 0) + ' = ' + fmtc(S[2], 0) + ' cfm, and the segment at the air handler carries all six, ' + fmtc(S[1], 0) + ' cfm. The segment that carries ' + fmtc(S[t], 0) + ' cfm is the one marked ' + ans.slice(-1) + '.';
    } else {
      const c = [[3, S[3]], [4, S[4]], [5, S[5]]].sort(function (a, b) { return b[1] - a[1]; });
      if (c[0][1] - c[1][1] < 50) again();
      ans = ids[c[0][0] - 1];
      ptxt = 'Of the three segments that serve diffusers directly (the upper branch, the lower branch and the end section), click the one that carries the most air.';
      wtxt = 'Add the diffusers each segment serves: the upper branch carries ' + fmtc(S[4], 0) + ' cfm, the lower branch ' + fmtc(S[5], 0) + ' cfm and the end section ' + fmtc(S[3], 0) + ' cfm. The largest is ' + fmtc(c[0][1], 0) + ' cfm, in the segment marked ' + ans.slice(-1) + '. The segments nearer the air handler carry more, but they do not serve diffusers directly.';
    }
    return hot({
      prompt: 'The plan shows the supply duct system of the ' + bn + ' (an invented building): the air handler (AHU) feeds a main that branches upward and downward and ends at two diffusers. Each diffuser is labeled with its airflow in cfm, and each duct segment carries every diffuser beyond it. ' + ptxt,
      drawing: m12DuctFig(d6, ids), answer: [ans],
      hints: ['A segment carries the sum of all the diffusers downstream of it.', 'Add the diffusers beyond each segment and compare the sums with the target.'],
      why: wtxt,
      meta: { kind: kind, d6: d6, ids: ids, variant: v, S: S },
    });
  }
  // airflow-mc
  const q = r.step(12000, 60000, 1500), ts = r.pick([53, 55, 57]), to = r.pick([92, 95, 98]);
  const dT = 75 - ts, right = q / (1.08 * dT), e1 = q / dT, e2 = q / (1.08 * (to - ts)), e3 = q / (0.68 * dT);
  return m12Mc(r, {
    prompt: 'A conference room has a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The room is held at 75°F, the supply air is at ' + ts + '°F and the outdoor air is at ' + to + '°F. What supply airflow does the room need, to the nearest 10 cfm? Use the standard sensible-heat equation for air.',
    right: m12R(right, -1), wrong: [m12R(e1, -1), m12R(e2, -1), m12R(e3, -1)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
    hints: ['The airflow depends on the temperature difference between the room and the supply air.', 'Check which constant belongs to air and sensible heat: it is not the one for latent heat, and the equation does not have a bare $\\Delta T$.'],
    why: 'For sensible heat in air, $\\text{cfm} = Q/(1.08\\,\\Delta T)$ with $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, which gives ' + fmtc(m12R(right, -1), 0) + ' cfm. ' + fmtc(m12R(e1, -1), 0) + ' cfm leaves the factor 1.08 out; ' + fmtc(m12R(e2, -1), 0) + ' cfm uses the outdoor temperature in place of the room temperature; ' +
      fmtc(m12R(e3, -1), 0) + ' cfm uses 0.68, the constant for latent heat.',
    meta: { kind: kind, q: q, ts: ts, to: to },
  });
};

// ---------- C12-03 Ventilation and indoor air quality ----------
// ventilation rates to use in the problem: people rate Rp (cfm/person), area rate Ra (cfm/ft²), floor area per person
const m12Vt = [
  { n: 'classroom', rp: 10, ra: 0.12, pp: 30 }, { n: 'office', rp: 5, ra: 0.06, pp: 150 }, { n: 'library reading room', rp: 5, ra: 0.12, pp: 80 },
  { n: 'conference room', rp: 5, ra: 0.06, pp: 20 }, { n: 'computer lab', rp: 10, ra: 0.12, pp: 40 }, { n: 'dining room', rp: 7.5, ra: 0.18, pp: 15 },
  { n: 'gym', rp: 20, ra: 0.06, pp: 100 }];

G['C12-03'] = function (r) {
  const kind = m12Kind(r, ['voz', 'ach', 'oa-fraction', 'vbz-table', 'vent-mc']);
  const bn = kind === 'ach' ? r.pick(m12Labs) : kind === 'oa-fraction' ? r.pick(m12Bld) : r.pick(m12Mixed);
  if (kind === 'voz' || kind === 'vent-mc') {
    const T = r.pick(m12Vt), A = r.step(600, 3000, 100), P = Math.max(4, Math.round(A / T.pp)), Ez = r.pick([0.8, 0.9, 1.0]);
    const vbz = T.rp * P + T.ra * A, voz = vbz / Ez;
    const intro = m12An(T.n).replace(/^a/, 'A') + ' ' + T.n + ' in the ' + bn + ' (an invented building) has ' + fmtc(A, 0) + ' ft² of floor area and is designed for ' + P + ' people. For this problem use a people rate $R_p = ' + T.rp + '$ cfm per person, an area rate $R_a = ' + T.ra + '$ cfm per ft² and a zone air distribution effectiveness $E_z = ' + fx(Ez, 1) + '$, with $V_{bz} = R_p P_z + R_a A_z$ and $V_{oz} = V_{bz}/E_z$.';
    if (kind === 'voz') {
      return m12Num({
        prompt: intro + ' Find the outdoor airflow the zone needs, $V_{oz}$, in cfm, ' + m12Rnd(0) + '.',
        v: voz, d: 0, unit: 'cfm',
        hints: ['First find the breathing-zone airflow $V_{bz}$ from the people and the area.', 'Then divide by the zone air distribution effectiveness: a lower $E_z$ means more outdoor air is needed.'],
        why: '$V_{bz} = ' + T.rp + ' \\times ' + P + ' + ' + T.ra + ' \\times ' + tnum(A, 0) + ' = ' + tnum(T.rp * P, 1) + ' + ' + tnum(T.ra * A, 1) + ' = ' + tnum(vbz, 1) + '$ cfm. Then $V_{oz} = ' + tnum(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + tnum(voz, 1) + '$ cfm, which is ' + fmtc(m12R(voz, 0), 0) + ' cfm.',
        meta: { kind: kind, rp: T.rp, ra: T.ra, P: P, A: A, Ez: Ez },
      });
    }
    const e1 = T.rp * P / Ez, e2 = vbz, e3 = vbz * Ez;
    return m12Mc(r, {
      prompt: intro + ' How much outdoor air does the zone need, to the nearest whole cfm?',
      right: m12R(voz, 0), wrong: [m12R(e1, 0), m12R(e2, 0), m12R(e3, 0)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
      hints: ['The zone needs air for its people and also for its floor area.', 'A distribution effectiveness below 1 raises the outdoor air required.'],
      why: '$V_{bz} = ' + tnum(vbz, 1) + '$ cfm and $V_{oz} = ' + tnum(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + tnum(voz, 1) + '$ cfm, so ' + fmtc(m12R(voz, 0), 0) + ' cfm is right. ' + fmtc(m12R(e1, 0), 0) + ' cfm counts only the people rate; ' + fmtc(m12R(e2, 0), 0) + ' cfm stops at the breathing-zone airflow and never divides by $E_z$; ' +
        fmtc(m12R(e3, 0), 0) + ' cfm multiplies by $E_z$ instead of dividing, so it lowers the outdoor air when it should raise it.',
      meta: { kind: kind, rp: T.rp, ra: T.ra, P: P, A: A, Ez: Ez },
    });
  }
  if (kind === 'vbz-table') {
    const ts = r.shuffle(m12Vt).slice(0, 4), rows = [];
    let tot = 0;
    const data = ts.map(function (T) {
      const A = r.step(500, 2400, 100), P = Math.max(3, Math.round(A / T.pp)), v = m12R(T.rp * P + T.ra * A, 0);
      tot += v; return { n: T.n, rp: T.rp, ra: T.ra, A: A, P: P, v: v };
    });
    data.forEach(function (w) { rows.push([w.n, String(w.P), fmtc(w.A, 0), String(w.rp), String(w.ra), { v: w.v, tol: 0.6 }]); });
    rows.push(['Total (sum of the rounded values)', '', '', '', '', { v: tot, tol: 1.5 }]);
    return tb({
      prompt: 'A floor of the ' + bn + ' (an invented building) has the spaces below. For this problem use the people rate $R_p$ (cfm per person) and the area rate $R_a$ (cfm per ft²) in the table, with $V_{bz} = R_p P_z + R_a A_z$. Fill in the breathing-zone airflow of each space ' + m12Rnd(0) + ' (in cfm), then the total of the rounded values.',
      header: ['Space', 'People', 'Area (ft²)', 'Rp (cfm/person)', 'Ra (cfm/ft²)', 'Vbz (cfm)'], rows: rows,
      hints: ['For each row multiply the people by $R_p$ and the area by $R_a$, then add the two.', 'Add the rounded results for the total.'],
      why: data.map(function (w) { return w.n + ': $' + w.rp + ' \\times ' + w.P + ' + ' + w.ra + ' \\times ' + tnum(w.A, 0) + ' = ' + tnum(w.rp * w.P + w.ra * w.A, 1) + '$, so ' + fmtc(w.v, 0) + ' cfm'; }).join('; ') + '. The total of the rounded values is ' + fmtc(tot, 0) + ' cfm.',
      meta: { kind: kind, rows: data.map(function (w) { return { rp: w.rp, ra: w.ra, A: w.A, P: w.P }; }) },
    });
  }
  if (kind === 'ach') {
    const L = r.step(20, 50, 2), W = r.step(16, 36, 2), H = r.pick([9, 10, 12]), c1 = r.step(300, 900, 50), c2 = r.step(300, 900, 50), c3 = r.pick([0, 0, r.step(200, 600, 50)]);
    const cfm = c1 + c2 + c3, ach = cfm * 60 / (L * W * H);
    const diff = [c1, c2].concat(c3 ? [c3] : []);
    return m12Num({
      prompt: 'A laboratory in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft with a ' + H + ' ft ceiling. It has ' + diff.length + ' supply diffusers delivering ' + m12Join(diff.map(function (x) { return x + ' cfm'; })) + '. Find the air changes per hour, ' + m12Rnd(1) + '.',
      v: ach, d: 1,
      hints: ['Find the room volume in ft³ and the total supply airflow in cfm.', 'Air changes per hour = airflow in cfm times 60, divided by the volume.'],
      why: 'The volume is $' + L + ' \\times ' + W + ' \\times ' + H + ' = ' + tnum(L * W * H, 0) + '$ ft³ and the supply is $' + diff.join(' + ') + ' = ' + tnum(cfm, 0) + '$ cfm. $\\text{ACH} = ' + tnum(cfm, 0) + ' \\times 60/' + tnum(L * W * H, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' air changes per hour. Forgetting the 60 would give the changes per minute.',
      meta: { kind: kind, L: L, W: W, H: H, cfms: diff },
    });
  }
  // oa-fraction
  const nz = r.int(3, 5), zs = [];
  for (let i = 0; i < nz; i++) zs.push(r.step(120, 600, 20));
  const sum = zs.reduce(function (a, b) { return a + b; }, 0), S = m12R(sum / r.pick([0.12, 0.15, 0.18, 0.2, 0.22, 0.25]), -2);
  const f = sum / S;
  if (f > 0.4) again();
  return m12Num({
    prompt: 'An air handler in the ' + bn + ' (an invented building) serves ' + nz + ' zones whose required outdoor airflows are ' + m12Join(zs.map(function (x) { return x + ' cfm'; })) + '. For this problem the outdoor air intake must equal the sum of the zone values, and the supply fan delivers ' + tnum(S, 0) + ' cfm. What fraction of the supply air is outdoor air? Give the answer as a percent, ' + m12Rnd(1, '%') + '.',
    v: f * 100, d: 1, unit: '%',
    hints: ['Add the zone outdoor airflows to get the outdoor air the unit must take in.', 'Divide that by the supply airflow and multiply by 100.'],
    why: 'The intake is $' + zs.join(' + ') + ' = ' + tnum(sum, 0) + '$ cfm. The fraction is $' + tnum(sum, 0) + '/' + tnum(S, 0) + ' = ' + fx(f, 4) + '$, which is ' + fx(f * 100, 1) + '%.',
    meta: { kind: kind, zs: zs, S: S },
  });
};

// ---------- C12-04 Energy recovery and heat pumps ----------
const m12Elec = [
  { s: 'The Granite Point Medical Office (an invented building) is replacing its gas boiler with an air-source heat pump and the owner wants the highest winter COP the equipment can give. Which design choice helps most?',
    right: 'Serve the building with low-temperature heating water, such as radiant floors or oversized fan coils, because a smaller lift between the source and the delivered heat raises the COP',
    wrong: ['Raise the delivered water temperature to 180°F, because hotter water carries more heat for each unit of electricity',
      'Replace the heat pump with electric resistance strips, because resistance heating has the highest COP of any electric heating',
      'Put the outdoor unit in a shaded north court that stays colder than the open air, because colder air is denser and carries more heat'],
    why: 'COP falls as the lift (the temperature difference between the source and the delivered heat) grows, so low-temperature delivery raises it. Water at 180°F widens the lift and lowers the COP; resistance strips have a COP of exactly 1, which is below what any working heat pump delivers; a colder source, like the shaded court, widens the lift as well and lowers the COP.' },
  { s: 'The Cedar Flats Housing (an invented 40-unit apartment building) will replace its gas boilers with air-source heat pumps. Which statement describes what the architect must plan for?',
    right: 'Room for added electrical service and panel capacity, outdoor units with clearances and a sound review, and a check of the coldest hours of the year, when the COP is lowest',
    wrong: ['Size the new electrical service by converting the old boiler input in Btu/h to kilowatts, because the energy delivered to the building is the same',
      'No outdoor space or sound review is needed, because heat pumps are silent and move heat without moving air',
      'The COP stays the same on the coldest day of the year, so only the average winter day needs to be checked'],
    why: 'Electrification moves the heating load onto the electrical system, so the service, panels, outdoor units and their sound all need space and review, and the design must be checked when the COP is lowest. The boiler input in Btu/h includes its combustion losses and is not the heat pump\'s electric input (output divided by COP); outdoor units move large volumes of air and do make noise; the COP falls as the outdoor air gets colder, so the coldest day governs.' },
];

G['C12-04'] = function (r) {
  const kind0 = m12Kind(r, ['erv-temp', 'erv-heat', 'erv-coil', 'hp-input', 'cost-table', 'mc', 'mc']);
  const bn = r.pick(m12Bld);
  const kind = kind0 === 'mc' ? m12Kind(r, ['hp-mc', 'erv-mc', 'electrify-mc'], 'sub') : kind0;
  const winter = r.rand() < 0.65;
  const To = winter ? r.step(-5, 30, 5) : r.step(88, 98, 2), Tr = winter ? r.pick([70, 72]) : 75, eps = r.step(0.55, 0.8, 0.05);
  const Ts = To + eps * (Tr - To), cfm = r.step(1000, 6000, 250);
  const sea = winter ? 'In winter' : 'In summer';
  if (kind === 'erv-temp' || kind === 'erv-mc') {
    const txt = sea + ' the outdoor air at the ' + bn + ' (an invented building) is at ' + To + '°F and the return air at ' + Tr + '°F. An energy recovery ventilator has a sensible effectiveness of $\\varepsilon = ' + fx(eps, 2) + '$ with equal supply and return airflows, so $T_{supply} = T_{out} + \\varepsilon\\,(T_{return} - T_{out})$.';
    if (kind === 'erv-temp') {
      return m12Num({
        prompt: txt + ' Find the temperature of the outdoor air leaving the ERV, ' + m12Rnd(1, '°F') + '.',
        v: Ts, d: 1, unit: '°F',
        hints: ['The ERV moves a fraction $\\varepsilon$ of the way from the outdoor temperature to the return temperature.', 'Find the temperature difference, multiply it by $\\varepsilon$ and add it to the outdoor temperature.'],
        why: '$T_{supply} = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + To + ' ' + m12Sg(eps * (Tr - To), 2) + ' = ' + fx(Ts, 2) + '$°F, which is ' + fx(Ts, 1) + '°F.',
        meta: { kind: kind, To: To, Tr: Tr, eps: eps },
      });
    }
    const e1 = eps * Math.abs(Tr - To), e2 = Tr - eps * (Tr - To), e3 = (To + Tr) / 2;
    return m12Mc(r, {
      prompt: txt + ' What is the temperature of the air leaving the ERV on the outdoor-air side, to the nearest 0.1°F?',
      right: m12R(Ts, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + '°F'; },
      hints: ['Start from the outdoor temperature: the ERV brings the air part of the way toward the return temperature.', 'The recovered fraction is $\\varepsilon$ of the whole temperature difference.'],
      why: '$T_{supply} = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + fx(Ts, 1) + '$°F. ' + fx(e1, 1) + '°F is only the temperature change, with the outdoor temperature left out; ' + fx(e2, 1) + '°F subtracts the change from the return temperature; ' + fx(e3, 1) + '°F is the average of the two temperatures, which would be an effectiveness of 0.5.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps },
    });
  }
  if (kind === 'erv-heat') {
    const Q = 1.08 * cfm * eps * Math.abs(Tr - To);
    return m12Num({
      prompt: sea + ' an energy recovery ventilator in the ' + bn + ' (an invented building) treats ' + tnum(cfm, 0) + ' cfm of outdoor air at ' + To + '°F with ' + Tr + '°F return air and a sensible effectiveness of ' + fx(eps, 2) + '. Using $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$ with $\\Delta T$ the temperature change of the outdoor air, find the heat the ERV ' + (winter ? 'recovers' : 'removes') + ', in Btu/h, ' + m12Rnd(-1, 'Btu/h') + '.',
      v: Q, d: -1, rel: 0.002, unit: 'Btu/h',
      hints: ['First find how many degrees the ERV changes the outdoor air.', 'Multiply that change by $1.08 \\times \\text{cfm}$.'],
      why: 'The air changes by $' + fx(eps, 2) + ' \\times |' + Tr + ' - ' + m12P(To) + '| = ' + fx(eps * Math.abs(Tr - To), 2) + '$°F, so $Q = 1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + fx(eps * Math.abs(Tr - To), 2) + ' = ' + tnum(Q, 0) + '$ Btu/h. That is heat the ' + (winter ? 'heating' : 'cooling') + ' coil no longer has to supply.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps, cfm: cfm },
    });
  }
  if (kind === 'erv-coil') {
    const Td = winter ? r.pick([62, 65, 68]) : r.pick([55, 58]);
    const Tcoil = Ts, Q = 1.08 * cfm * Math.abs(Td - Tcoil);
    if (winter ? Td <= Ts + 2 : Td >= Ts - 2) again();
    return m12Num({
      prompt: sea + ' the outdoor air for the ' + bn + ' (an invented building) is ' + tnum(cfm, 0) + ' cfm at ' + To + '°F, and the return air is at ' + Tr + '°F. An ERV with sensible effectiveness ' + fx(eps, 2) + ' pretreats the outdoor air, and a coil then ' + (winter ? 'heats' : 'cools') + ' it to ' + Td +
        '°F. Using $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$, find the load on the coil, in Btu/h, ' + m12Rnd(-1, 'Btu/h') + '.',
      v: Q, d: -1, rel: 0.006, unit: 'Btu/h',
      hints: ['Find the temperature of the air leaving the ERV first.', 'The coil handles the difference between the ERV leaving temperature and the target temperature.'],
      why: 'The ERV delivers $T = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + fx(Ts, 2) + '$°F. The coil changes the air from ' + fx(Ts, 2) + '°F to ' + Td + '°F, a difference of ' + fx(Math.abs(Td - Ts), 2) + '°F, so $Q = 1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + fx(Math.abs(Td - Ts), 2) + ' = ' + tnum(Q, 0) + '$ Btu/h. Without the ERV the coil would carry $1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + Math.abs(Td - To) + ' = ' + tnum(1.08 * cfm * Math.abs(Td - To), 0) + '$ Btu/h.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps, cfm: cfm, Td: Td },
    });
  }
  if (kind === 'hp-input') {
    if (r.rand() < 0.6) {
      const UA = r.step(1500, 9000, 500), Ti = 70, Tc = r.step(5, 25, 5), vc = r.step(500, 2000, 100), cop = r.step(1.8, 3.6, 0.1);
      const Q = (UA + 1.08 * vc) * (Ti - Tc), kw = Q / (3412 * cop);
      return m12Num({
        prompt: 'On the design winter day the envelope of the ' + bn + ' (an invented building) loses heat at $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) and ventilation brings in ' + tnum(vc, 0) + ' cfm of outdoor air with no recovery. Inside is ' + Ti + '°F and outside ' + Tc + '°F. An air-source heat pump delivers the whole load at a COP of ' + fx(cop, 1) +
          ' at that temperature (1 kW = 3,412 Btu/h). Using $Q = UA\\,\\Delta T$ and $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$, find the electric input of the heat pump, in kW, ' + m12Rnd(1, 'kW') + '.',
        v: kw, d: 1, unit: 'kW',
        hints: ['Add the envelope loss and the ventilation load, both at the same temperature difference.', 'Convert the heat to kW and divide by the COP: the input is the output divided by the COP.'],
        why: '$\\Delta T = ' + Ti + ' - ' + Tc + ' = ' + (Ti - Tc) + '$°F. Envelope: $' + tnum(UA, 0) + ' \\times ' + (Ti - Tc) + ' = ' + tnum(UA * (Ti - Tc), 0) + '$ Btu/h; ventilation: $1.08 \\times ' + tnum(vc, 0) + ' \\times ' + (Ti - Tc) + ' = ' + tnum(1.08 * vc * (Ti - Tc), 0) + '$ Btu/h; total $' + tnum(Q, 0) + '$ Btu/h, or ' + fx(Q / 3412, 1) + ' kW of heat. The input is $' + fx(Q / 3412, 2) + '/' + fx(cop, 1) + ' = ' + fx(kw, 2) + '$ kW.',
        meta: { kind: kind, mode: 'cop', UA: UA, Ti: Ti, Tc: Tc, vc: vc, cop: cop },
      });
    }
    const tons = r.step(5, 60, 2.5), eer = r.step(9, 14, 0.5);
    const kw = tons * 12000 / (eer * 1000);
    return m12Num({
      prompt: 'A rooftop heat pump serving the ' + bn + ' (an invented building) has a cooling capacity of ' + fx(tons, 1) + ' tons (1 ton = 12,000 Btu/h) and an energy efficiency ratio of ' + fx(eer, 1) + ' Btu/h per watt at the design condition. Find its electric input, in kW, ' + m12Rnd(1, 'kW') + '.',
      v: kw, d: 1, unit: 'kW',
      hints: ['EER is the cooling output in Btu/h divided by the input in watts.', 'Convert tons to Btu/h, divide by the EER for watts, then divide by 1,000.'],
      why: 'The capacity is $' + fx(tons, 1) + ' \\times 12{,}000 = ' + tnum(tons * 12000, 0) + '$ Btu/h. The input is $' + tnum(tons * 12000, 0) + '/' + fx(eer, 1) + ' = ' + tnum(tons * 12000 / eer, 0) + '$ W, which is ' + fx(kw, 2) + ' kW.',
      meta: { kind: kind, mode: 'eer', tons: tons, eer: eer },
    });
  }
  if (kind === 'cost-table') {
    const Qm = r.step(40, 120, 10), eff = r.step(0.8, 0.96, 0.02), pg = r.step(0.9, 1.8, 0.05), cop = r.step(2.2, 3.6, 0.1), pe = r.step(0.1, 0.22, 0.01);
    const Q = Qm * 1e6, therm = m12R(Q / (eff * 1e5), 0), kwh = m12R(Q / (3412 * cop), 0), cg = m12R(therm * pg, 0), ce = m12R(kwh * pe, 0), sv = cg - ce;
    if (Math.abs(sv) < 25) again();
    return tb({
      prompt: 'The ' + bn + ' (an invented building) needs ' + Qm + ' million Btu of delivered heat in a year. Compare a gas furnace of ' + pct(eff, 0) + ' efficiency using gas at ' + usd(pg, 2) + ' per therm (1 therm = 100,000 Btu) with a heat pump of seasonal COP ' + fx(cop, 1) + ' using electricity at ' + usd(pe, 2) + ' per kWh (1 kWh = 3,412 Btu). Round each energy use to the nearest whole number, compute each cost from the rounded energy to the nearest whole dollar, and compute the saving as the furnace cost minus the heat pump cost (negative if the heat pump costs more).',
      header: ['System', 'Energy use', 'Unit', 'Annual cost (\\$)'],
      rows: [['Gas furnace', { v: therm, tol: 0.6 }, 'therms', { v: cg, tol: 1 }], ['Heat pump', { v: kwh, tol: Math.max(1, Math.round(0.002 * kwh)) }, 'kWh', { v: ce, tol: 1 }], ['Saving of the heat pump', '', '', { v: sv, tol: 1 }]],
      hints: ['Furnace fuel is the delivered heat divided by the efficiency; the heat pump electricity is the delivered heat divided by the COP, after converting Btu to kWh.', 'Multiply each rounded energy by its price, and subtract the heat pump cost from the furnace cost.'],
      why: 'Furnace: $' + tnum(Q, 0) + '/(' + fx(eff, 2) + ' \\times 100{,}000) = ' + tnum(Q / (eff * 1e5), 1) + '$ therms, or ' + tnum(therm, 0) + ', costing ' + usd(cg, 0) + '. Heat pump: $' + tnum(Q, 0) + '/3{,}412 = ' + tnum(Q / 3412, 0) + '$ kWh of delivered heat, and dividing by the COP of ' + fx(cop, 1) + ' gives $' + tnum(Q / (3412 * cop), 0) + '$ kWh, so ' + tnum(kwh, 0) + ' kWh, costing ' + usd(ce, 0) + '. The saving is ' + usd(cg, 0) + ' minus ' + usd(ce, 0) + ', or ' + (sv < 0 ? 'a loss of ' + usd(-sv, 0) + ' (the heat pump costs more)' : usd(sv, 0)) + '.',
      meta: { kind: kind, Qm: Qm, eff: eff, pg: pg, cop: cop, pe: pe },
    });
  }
  if (kind === 'hp-mc') {
    const Qm = r.step(40, 120, 10), cop = r.step(2.2, 3.6, 0.1), pe = r.step(0.1, 0.22, 0.01), Q = Qm * 1e6;
    const right = Q / (3412 * cop) * pe, e1 = Q / 3412 * pe, e2 = Q * cop / 3412 * pe, e3 = Q / (cop * 1000) * pe;
    return m12Mc(r, {
      prompt: 'A heat pump with a seasonal COP of ' + fx(cop, 1) + ' delivers ' + Qm + ' million Btu of heat to the ' + bn + ' (an invented building) in a year. Electricity costs ' + usd(pe, 2) + ' per kWh and 1 kWh = 3,412 Btu. What is the annual electricity cost, to the nearest dollar?',
      right: m12R(right, 0), wrong: [m12R(e1, 0), m12R(e2, 0), m12R(e3, 0)], fmt: function (v) { return usd(v, 0); },
      hints: ['The electricity used is the delivered heat divided by the COP, converted from Btu to kWh.', 'A COP above 1 means each kWh of electricity delivers more than one kWh of heat.'],
      why: 'Delivered heat is $' + tnum(Q, 0) + '/3{,}412 = ' + tnum(Q / 3412, 0) + '$ kWh, and dividing by the COP gives $' + tnum(Q / (3412 * cop), 0) + '$ kWh, costing ' + usd(right, 0) + '. ' + usd(e1, 0) + ' leaves out the COP, as if the heat were made by resistance heating; ' + usd(e2, 0) + ' multiplies by the COP instead of dividing; ' + usd(e3, 0) + ' uses 1,000 Btu per kWh in place of 3,412 and so mixes up the units.',
      meta: { kind: kind, Qm: Qm, cop: cop, pe: pe },
    });
  }
  const k = r.int(0, m12Elec.length - 1), S = m12Elec[k];
  return mc(r, { prompt: S.s, right: S.right, wrong: S.wrong, hints: ['Think about what the COP depends on and where the electricity now has to come from.', 'Test each statement against how a heat pump moves heat and what it adds to the building.'], why: S.why, meta: { kind: kind, scenario: k } });
};

// ---------- C12-05 Plumbing ----------
// fixture, fixture units (invented values for the problem), and a plausible range of counts
const m12Fx = [['lavatory', 1, 4, 16], ['water closet', 3, 4, 14], ['shower', 2, 2, 8], ['kitchen sink', 1.5, 1, 4], ['dishwasher', 1.5, 1, 3], ['clothes washer', 2, 2, 6], ['urinal', 3, 2, 8], ['service sink', 3, 1, 4]];
const m12Plum = ['Northgate Community College', 'Meridian Civic Center', 'Lakeview Training Center', 'Brightwater Hotel'];
const m12Dem = [[20, 15], [40, 24], [60, 31], [80, 37], [100, 42], [150, 54]];
function m12Interp(tab, x) {
  for (let i = 0; i < tab.length - 1; i++) if (x >= tab[i][0] && x <= tab[i + 1][0]) return tab[i][1] + (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]) * (tab[i + 1][1] - tab[i][1]);
  return null;
}
// a riser diagram: floors at heights hs (ft above the main); fixtures [{id, floor, slot}]
function m12RiserFig(hs, fx6) {
  const d = dw(680, 420, 'Cold water riser diagram (not to scale)');
  const sc = 300 / hs[hs.length - 1], yb = 380, X0 = 150;
  const yy = function (h) { return yb - h * sc; };
  d.shapes.push(sLine(X0, yb, X0, yy(hs[hs.length - 1]) - 14, { weight: 4 }));
  d.shapes.push(sLine(20, yb, X0, yb, { weight: 4 }));
  d.shapes.push(sText(20, yb + 18, 'Street main (0′)', {}));
  hs.forEach(function (h, k) {
    const y = yy(h);
    d.shapes.push(sLine(20, y, 660, y, { weight: 1, dash: true }));
    d.shapes.push(sText(20, y - 12, 'Level ' + (k + 1) + ' (+' + h + '′)', {}));
    const xs = fx6.filter(function (f) { return f.floor === k; }).map(function (f) { return 270 + f.slot * 150; });
    if (xs.length) d.shapes.push(sLine(X0, y, Math.max.apply(null, xs), y, { weight: 3 }));
  });
  fx6.forEach(function (f) { d.shapes.push(sCircle('fx-' + f.id, 270 + f.slot * 150, yy(hs[f.floor]), 17, { weight: 2, fill: 'white', label: f.id })); });
  return d;
}

G['C12-05'] = function (r) {
  const kind = m12Kind(r, ['fu-table', 'pressure', 'drain-fall', 'heater', 'riser-hot', 'pressure-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'fu-table') {
    const fxs = r.shuffle(m12Fx).slice(0, 5).map(function (f) { return { n: f[0], u: f[1], c: r.int(f[2], f[3]) }; });
    const tot = fxs.reduce(function (s, f) { return s + f.c * f.u; }, 0);
    if (tot < 25 || tot > 140) again();
    const gpm = m12Interp(m12Dem, tot), g1 = m12R(gpm, 1);
    const rows = fxs.map(function (f) { return [f.n, String(f.c), fx(f.u, 1), { v: f.c * f.u, tol: 0 }]; });
    rows.push(['Total fixture units', '', '', { v: tot, tol: 0 }]);
    rows.push(['Design demand from the table (gpm)', '', '', { v: g1, tol: 0.06 }]);
    return tb({
      prompt: 'The ' + r.pick(m12Plum) + ' (an invented building) has the fixtures below. For this problem use the fixture-unit values in the worksheet and the demand table below (invented values), reading the design demand by straight-line interpolation between neighboring entries: ' +
        m12Dem.map(function (p) { return p[0] + ' units: ' + p[1] + ' gpm'; }).join('; ') + '. Fill in the units of each fixture type (count times units each), the total, and the design demand, ' + m12Rnd(1, 'gpm') + '.',
      header: ['Fixture', 'Count', 'Units each', 'Units'], rows: rows,
      hints: ['Multiply the count by the fixture units for each row, then add the rows.', 'Find the two table entries on either side of the total and interpolate the flow between them.'],
      why: fxs.map(function (f) { return f.n + ': $' + f.c + ' \\times ' + fx(f.u, 1) + ' = ' + fx(f.c * f.u, 1) + '$'; }).join('; ') + '. The total is ' + fx(tot, 1) + ' fixture units. Between ' + m12Dem.filter(function (p, i) { return tot >= p[0] && tot <= m12Dem[Math.min(i + 1, 5)][0]; }).map(function (p) { const i = m12Dem.indexOf(p); return p[0] + ' units (' + p[1] + ' gpm) and ' + m12Dem[i + 1][0] + ' units (' + m12Dem[i + 1][1] + ' gpm)'; })[0] +
        ', the demand is ' + fx(gpm, 2) + ' gpm, or ' + fx(g1, 1) + ' gpm.',
      meta: { kind: kind, fxs: fxs.map(function (f) { return { c: f.c, u: f.u }; }), dem: m12Dem },
    });
  }
  if (kind === 'pressure' || kind === 'pressure-mc') {
    const Ps = r.step(48, 80, 1), h = r.step(20, 90, 2), lm = r.step(2, 8, 1), lb = r.step(4, 10, 1), lf = r.step(3, 12, 1), Pr = r.pick([8, 15, 20, 25]);
    const dh = 0.433 * h, avail = Ps - dh - lm - lb - lf;
    if (avail < 3) again();
    const intro = 'The street main at the ' + bn + ' (an invented building) is at ' + Ps + ' psi. The highest fixture is ' + h + ' ft above the main. Between the main and that fixture the water meter loses ' + lm + ' psi, the backflow preventer ' + lb + ' psi and the pipe, valves and fittings ' + lf + ' psi. Take 0.433 psi per foot of height.';
    if (kind === 'pressure') {
      const margin = r.rand() < 0.5;
      return m12Num({
        prompt: intro + (margin ? ' The fixture needs ' + Pr + ' psi to work. Find the pressure left over at the fixture beyond what it needs (a negative number means a shortfall), ' : ' Find the pressure available at the fixture, ') + m12Rnd(1, 'psi') + '.',
        v: margin ? avail - Pr : avail, d: 1, unit: 'psi',
        hints: ['Each foot of height costs 0.433 psi; find the loss for the whole height.', 'Subtract the height loss and every device loss from the street pressure' + (margin ? ', then subtract the pressure the fixture needs.' : '.')],
        why: 'The height costs $0.433 \\times ' + h + ' = ' + fx(dh, 1) + '$ psi. Available pressure: $' + Ps + ' - ' + fx(dh, 1) + ' - ' + lm + ' - ' + lb + ' - ' + lf + ' = ' + fx(avail, 1) + '$ psi.' + (margin ? ' The fixture needs ' + Pr + ' psi, so $' + fx(avail, 1) + ' - ' + Pr + ' = ' + fx(avail - Pr, 1) + '$ psi remain.' : ''),
        meta: { kind: kind, Ps: Ps, h: h, lm: lm, lb: lb, lf: lf, Pr: margin ? Pr : null },
      });
    }
    const e1 = Ps - lm - lb - lf, e2b = Ps - dh * 2 - lm - lb - lf, e3 = Ps - dh;
    return m12Mc(r, {
      prompt: intro + ' What pressure is available at the fixture, to the nearest 0.1 psi?',
      right: m12R(avail, 1), wrong: [m12R(e1, 1), m12R(e2b, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' psi'; },
      hints: ['Water pressure falls as the water climbs and as it passes devices.', 'Count the height loss once, at 0.433 psi per foot, and then every device loss.'],
      why: 'The height costs $0.433 \\times ' + h + ' = ' + fx(dh, 1) + '$ psi, so $' + Ps + ' - ' + fx(dh, 1) + ' - ' + (lm + lb + lf) + ' = ' + fx(avail, 1) + '$ psi. ' + fx(e1, 1) + ' psi leaves out the height; ' + fx(e2b, 1) + ' psi counts the height loss twice; ' + fx(e3, 1) + ' psi leaves out the meter, backflow preventer and friction.',
      meta: { kind: kind, Ps: Ps, h: h, lm: lm, lb: lb, lf: lf },
    });
  }
  if (kind === 'drain-fall') {
    const s1 = r.pick([1 / 8, 1 / 4]), s2 = s1 === 0.25 ? 1 / 8 : 1 / 4, L1 = r.step(20, 80, 5), L2 = r.step(20, 90, 5), e0 = r.step(98, 106, 0.25);
    const fall = (L1 * s1 + L2 * s2), e1 = e0 - fall / 12;
    const sl = function (s) { return s === 0.25 ? '1/4' : '1/8'; };
    const d = dw(640, 220, 'Building drain, profile (vertical scale exaggerated, not to scale)');
    // the runs are drawn with horizontal lengths in proportion to L1 and L2 and drops in proportion to length times slope
    const xm = Math.round(60 + 520 * L1 / (L1 + L2)), kd = 70 / fall, y1 = Math.round(70 + kd * L1 * s1), y2 = Math.round(70 + kd * fall);
    d.shapes.push(sPline(null, [[60, 70], [xm, y1], [580, y2]], { weight: 4 }));
    d.shapes.push(sLine(60, 70, 60, 170, { weight: 1, dash: true })); d.shapes.push(sLine(xm, y1, xm, 170, { weight: 1, dash: true })); d.shapes.push(sLine(580, y2, 580, 170, { weight: 1, dash: true }));
    d.shapes.push(sDim(60, 190, xm, 190, L1 + ' ft at ' + sl(s1) + ' in. per ft', 0)); d.shapes.push(sDim(xm, 190, 580, 190, L2 + ' ft at ' + sl(s2) + ' in. per ft', 0));
    d.shapes.push(sText(60, 48, 'Invert ' + fx(e0, 2) + ' ft', {})); d.shapes.push(sText(580, y2 - 22, 'Invert ?', { anchor: 'end' }));
    return m12Num({
      prompt: 'A building drain at the ' + bn + ' (an invented building) leaves the stack with its invert (the inside bottom of the pipe) at elevation ' + fx(e0, 2) + ' ft. It runs ' + L1 + ' ft at a slope of ' + sl(s1) + ' in. per foot, then ' + L2 + ' ft at ' + sl(s2) + ' in. per foot to the street sewer. The figure shows the two runs (the slopes are exaggerated).' + fig(d) +
        'Find the invert elevation where the drain meets the sewer, in feet, ' + m12Rnd(2, 'ft') + '.',
      v: e1, d: 2, unit: 'ft',
      hints: ['Find the fall of each run in inches: length times slope.', 'Add the falls, convert inches to feet, and subtract from the starting invert.'],
      why: 'The first run falls $' + L1 + ' \\times ' + sl(s1) + ' = ' + fx(L1 * s1, 2) + '$ in. and the second $' + L2 + ' \\times ' + sl(s2) + ' = ' + fx(L2 * s2, 2) + '$ in., a total of $' + fx(fall, 2) + '$ in., or $' + fx(fall / 12, 3) + '$ ft. The downstream invert is $' + fx(e0, 2) + ' - ' + fx(fall / 12, 3) + ' = ' + fx(e1, 3) + '$ ft, which is ' + fx(e1, 2) + ' ft. Forgetting to convert inches to feet would drop the invert by dozens of feet.',
      meta: { kind: kind, L1: L1, s1: s1, L2: L2, s2: s2, e0: e0 },
    });
  }
  if (kind === 'heater') {
    const dT = r.pick([60, 70, 80]), eff = r.step(0.8, 0.98, 0.02);
    if (r.rand() < 0.5) {
      const inp = r.step(150000, 600000, 25000), gph = inp * eff / (8.33 * dT);
      return m12Num({
        prompt: 'A gas water heater in the ' + bn + ' (an invented building) has an input of ' + tnum(inp, 0) + ' Btu/h and a thermal efficiency of ' + pct(eff, 0) + '. It heats water from 50°F to ' + (50 + dT) + '°F. Taking 1 gallon of water as 8.33 lb and its specific heat as 1 Btu/(lb·°F), find the recovery rate in gallons per hour, ' + m12Rnd(0) + '.',
        v: gph, d: 0, unit: 'gph',
        hints: ['The heat that reaches the water is the input times the efficiency.', 'Divide by $8.33 \\times \\Delta T$ to get gallons per hour.'],
        why: 'The output is $' + tnum(inp, 0) + ' \\times ' + fx(eff, 2) + ' = ' + tnum(inp * eff, 0) + '$ Btu/h. Each gallon needs $8.33 \\times ' + dT + ' = ' + fx(8.33 * dT, 1) + '$ Btu, so the recovery is $' + tnum(inp * eff, 0) + '/' + fx(8.33 * dT, 1) + ' = ' + fx(gph, 1) + '$ gph, or ' + m12R(gph, 0) + ' gph.',
        meta: { kind: kind, mode: 'recovery', inp: inp, eff: eff, dT: dT },
      });
    }
    const gph = r.step(60, 400, 20), inp = gph * 8.33 * dT / eff;
    return m12Num({
      prompt: 'The peak hour at the ' + bn + ' (an invented building) draws ' + gph + ' gallons of hot water, all of which must be heated in that hour from 50°F to ' + (50 + dT) + '°F with no storage credit. The heater has a thermal efficiency of ' + pct(eff, 0) + '. Taking 1 gallon of water as 8.33 lb and its specific heat as 1 Btu/(lb·°F), find the input rating the heater needs, in Btu/h, ' + m12Rnd(-2, 'Btu/h') + '.',
      v: inp, d: -2, rel: 0.002, unit: 'Btu/h',
      hints: ['The heat in the water is $8.33 \\times \\text{gph} \\times \\Delta T$.', 'The heater input is that heat divided by the efficiency.'],
      why: 'The water takes $8.33 \\times ' + gph + ' \\times ' + dT + ' = ' + tnum(8.33 * gph * dT, 0) + '$ Btu/h. Dividing by the efficiency, $' + tnum(8.33 * gph * dT, 0) + '/' + fx(eff, 2) + ' = ' + tnum(inp, 0) + '$ Btu/h of input, or ' + tnum(m12R(inp, -2), 0) + ' Btu/h to the nearest 100.',
      meta: { kind: kind, mode: 'input', gph: gph, eff: eff, dT: dT },
    });
  }
  // riser-hot
  const fs = r.pick([10, 12, 14]), h1 = r.step(4, 12, 2), hs = [0, 1, 2, 3].map(function (k) { return h1 + k * fs; });
  let slots = [];
  for (let k = 0; k < 4; k++) slots.push({ floor: k, slot: 0 });
  const extra = r.shuffle([0, 1, 2, 3]).slice(0, 2);
  extra.forEach(function (k) { slots.push({ floor: k, slot: 1 }); });
  const lets = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F']);
  const f6 = slots.map(function (s, i) { return { id: lets[i], floor: s.floor, slot: s.slot, loss: r.step(6, 26, 1) }; });
  const Ps = r.step(55, 80, 1);
  f6.forEach(function (f) { f.avail = Ps - 0.433 * hs[f.floor] - f.loss; });
  const sorted = f6.slice().sort(function (a, b) { return a.avail - b.avail; });
  if (sorted[1].avail - sorted[0].avail < 1.2) again();
  const ord = f6.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  return hot({
    prompt: 'The riser diagram shows the cold water supply of the ' + bn + ' (an invented building): the street main at the bottom, the riser, and the branch to each lettered fixture, with the height of each level above the main marked on the drawing. The street pressure is ' + Ps + ' psi. Take 0.433 psi per foot of height. The pressure lost between the main and each fixture (meter, backflow preventer, pipe and fittings) is: ' +
      ord.map(function (f) { return f.id + ' ' + f.loss + ' psi'; }).join(', ') + '. Click the fixture with the lowest available pressure.',
    drawing: m12RiserFig(hs, f6), answer: ['fx-' + sorted[0].id],
    hints: ['The available pressure at a fixture is the street pressure minus the height loss minus its own losses.', 'Read each fixture\'s level from the drawing, compute the height loss at 0.433 psi per foot, and compare all six.'],
    why: 'Available pressure = street pressure $- 0.433 \\times \\text{height} - \\text{loss}$. ' + ord.map(function (f) { return f.id + ': $' + Ps + ' - ' + fx(0.433 * hs[f.floor], 1) + ' - ' + f.loss + ' = ' + fx(f.avail, 1) + '$ psi'; }).join('; ') + '. The lowest is fixture ' + sorted[0].id + ' at ' + fx(sorted[0].avail, 1) + ' psi: the highest fixture is not automatically the weakest, because a fixture on a lower level with a larger loss can have less pressure.',
    meta: { kind: kind, Ps: Ps, hs: hs, fixtures: f6.map(function (f) { return { id: f.id, floor: f.floor, loss: f.loss }; }) },
  });
};

// ---------- C12-06 Fire protection ----------
const m12Fire = [
  { s: 'A cold-climate parking garage at the Granite Point Medical Office (an invented site) is open on two sides and is not heated. The garage needs automatic sprinkler protection and its pipes would freeze in winter.',
    right: 'A dry-pipe system, because the pipes hold pressurized air or nitrogen and water is held back at a valve until a head opens',
    wrong: ['A wet-pipe system, because water in the pipes at all times gives the fastest response',
      'A standpipe-only system, because the fire department can supply it and nothing stays in the pipes',
      'A deluge system, because open heads cannot freeze'],
    why: 'In an unheated space water-filled pipes freeze, so the pipes are kept dry: a dry-pipe system holds the water back at a valve until a head opens. A wet-pipe system would freeze; a standpipe system is a fire department tool and does not give the automatic sprinkler protection the garage needs; a deluge system opens every head at once, which is far more water than a garage fire needs.' },
  { s: 'The Fernwood Public Library (an invented building) keeps its rare book collection in a heated, climate-controlled vault. The owner wants sprinkler protection but is very concerned about water damage if a head is knocked off by accident.',
    right: 'A preaction system, because the pipes are dry until a detector signals a fire, so a broken head alone does not release water',
    wrong: ['A wet-pipe system, because it is the simplest and puts water at the head at once',
      'A deluge system, because it discharges water only where the fire is',
      'A dry-pipe system, because dry pipes can never leak'],
    why: 'A preaction system keeps the pipes dry and fills them only when a detector confirms a fire, so a damaged head alone does not discharge water: this protects the books. A wet-pipe system would pour water from a broken head; a deluge system opens every head in the area at once and floods the vault; a dry-pipe system opens when one head fails, so a broken head still lets water in once the air escapes.' },
  { s: 'The Meridian Civic Center (an invented building) has a fuel-handling shop where a fire could spread across the whole floor in seconds. The designer wants water to flow from every head over the hazard area as soon as a fire is detected.',
    right: 'A deluge system, because its open heads on dry pipes all discharge when the detector opens the valve',
    wrong: ['A wet-pipe system, because only the heads near the fire open',
      'A dry-pipe system, because it holds the water back until the heads open',
      'A preaction system with closed heads, because it needs two signals to release water'],
    why: 'A deluge system has open heads on dry pipes and a valve that a detector opens, so every head flows at once over a fast-spreading hazard. In a wet-pipe system only the heads whose elements melt discharge, which is too slow and too little here; a dry-pipe system also opens head by head; a preaction system with closed heads still waits for each head to open.' },
  { s: 'A four-story heated office building (the Maple Court Offices, an invented building) needs sprinklers throughout. Nothing in the building stores water-sensitive material and no area is exposed to freezing.',
    right: 'A wet-pipe system, because the pipes hold water at all times and each head opens by itself when heated',
    wrong: ['A dry-pipe system, because dry pipes are always safer in an occupied building',
      'A deluge system, because it covers the whole floor at once',
      'A preaction system, because every building needs a detector before water is released'],
    why: 'In a heated building with no special hazard the simplest system, wet-pipe, is the fit: water waits at every head and only the heads near the fire open. Dry-pipe is for spaces that can freeze and responds more slowly; deluge floods a whole area and is for fast-spreading hazards; preaction adds detection and cost that an ordinary office does not need.' },
];

G['C12-06'] = function (r) {
  const kind = m12Kind(r, ['count', 'design-flow', 'riser-pressure', 'rcp-hot', 'system-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'count') {
    const L = r.step(24, 60, 2), W = r.step(18, 40, 2), S = r.pick([12, 15]), C = r.pick([100, 130, 200]);
    let best = null;
    for (let nx = 1; nx <= 10; nx++) for (let ny = 1; ny <= 10; ny++) {
      if (L / nx <= S + 1e-9 && W / ny <= S + 1e-9 && (L / nx) * (W / ny) <= C + 1e-9 && (best === null || nx * ny < best[0] * best[1])) best = [nx, ny];
    }
    if (!best) again();
    const sc = Math.min(380 / L, 200 / W), x0 = 50, y0 = 30;
    const d = dw(Math.round(x0 + L * sc + 110), Math.round(y0 + W * sc + 56), 'Room plan (not to scale)');
    d.shapes.push(sRect(null, x0, y0, L * sc, W * sc, { weight: 3 }));
    d.shapes.push(sDim(x0, y0 + W * sc + 30, x0 + L * sc, y0 + W * sc + 30, ftin(L), 0));
    d.shapes.push(sDim(x0 + L * sc + 34, y0, x0 + L * sc + 34, y0 + W * sc, ftin(W), 0));
    return m12Cnt({
      prompt: 'The room below in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft and will have a uniform rectangular grid of sprinklers. For this problem a head may be spaced no more than ' + S + ' ft from its neighbors in either direction, and may cover no more than ' + C + ' ft² of floor. The room plan shows the two dimensions.' + fig(d) +
        'Find the smallest number of heads in a uniform grid that satisfies both limits, as a whole number of heads.',
      v: best[0] * best[1], unit: 'heads',
      hints: ['In a uniform grid with $n_x$ heads along the length and $n_y$ along the width, the spacings are $L/n_x$ and $W/n_y$ and the coverage of a head is their product.', 'Start from the fewest heads that meet the spacing limit in each direction, then check the coverage and add a row or column if it is exceeded.'],
      why: 'Try grids until both limits hold. Spacing needs at least $\\lceil ' + L + '/' + S + ' \\rceil = ' + m12Ceil(L / S) + '$ heads along the length and $\\lceil ' + W + '/' + S + ' \\rceil = ' + m12Ceil(W / S) + '$ along the width. The smallest grid meeting spacing and coverage is ' + best[0] + ' by ' + best[1] + ': the spacings are ' + fx(L / best[0], 2) + ' ft and ' + fx(W / best[1], 2) + ' ft and each head covers ' + fx(L / best[0] * W / best[1], 1) + ' ft², under the limits of ' + S + ' ft and ' + C + ' ft². That is ' + best[0] * best[1] + ' heads. Dividing the room area by the coverage alone can give fewer heads than a grid with equal spacing allows.',
      meta: { kind: kind, L: L, W: W, S: S, C: C },
    });
  }
  if (kind === 'design-flow') {
    const dens = r.pick([0.1, 0.15, 0.2, 0.25]), A = r.step(1000, 2000, 100), dry = r.rand() < 0.5, H = r.pick([100, 250, 500]);
    const area = dry ? A * 1.3 : A, Q = dens * area + H;
    return m12Num({
      prompt: 'A ' + (dry ? 'dry-pipe' : 'wet-pipe') + ' sprinkler system for the ' + bn + ' (an invented building) is designed for a density of ' + fx(dens, 2) + ' gpm per ft² over a design area of ' + tnum(A, 0) + ' ft²' + (dry ? ' as a wet-pipe system; because this system is dry, the design area is increased by 30%' : '') + '. A hose stream allowance of ' + H + ' gpm is added to the sprinkler flow. Find the total water supply demand, in gpm, ' + m12Rnd(0) + '.',
      v: Q, d: 0, unit: 'gpm',
      hints: ['Find the design area that applies to this type of system.', 'Sprinkler flow is density times design area; add the hose stream allowance.'],
      why: (dry ? 'The dry system design area is $1.3 \\times ' + tnum(A, 0) + ' = ' + tnum(area, 0) + '$ ft². ' : 'The design area is ' + tnum(A, 0) + ' ft². ') + 'The sprinklers flow $' + fx(dens, 2) + ' \\times ' + tnum(area, 0) + ' = ' + tnum(dens * area, 0) + '$ gpm. Adding the hose allowance, $' + tnum(dens * area, 0) + ' + ' + H + ' = ' + tnum(Q, 0) + '$ gpm.',
      meta: { kind: kind, dens: dens, A: A, dry: dry, H: H },
    });
  }
  if (kind === 'riser-pressure') {
    const dens = r.pick([0.1, 0.15, 0.2]), cov = r.pick([100, 120, 130]), K = r.pick([5.6, 8.0]), fr = r.step(6, 18, 1), h = r.step(20, 80, 2);
    const qh = dens * cov, Ph = Math.pow(qh / K, 2), Pb = Ph + fr + 0.433 * h;
    if (Ph < 7) again();
    return m12Num({
      prompt: 'The most remote sprinkler in the ' + bn + ' (an invented building) must deliver the design density of ' + fx(dens, 2) + ' gpm per ft² over its coverage of ' + cov + ' ft². The flow from a head follows $Q = K\\sqrt{P}$, with $Q$ in gpm, $P$ in psi and a K-factor of $K = ' + fx(K, 1) + '$. Friction in the piping between the riser base and that head is ' + fr + ' psi, and the head is ' + h + ' ft above the base of the riser (0.433 psi per foot). Find the pressure needed at the base of the riser, in psi, ' + m12Rnd(1, 'psi') + '.',
      v: Pb, d: 1, rel: 0.003, unit: 'psi',
      hints: ['First find the flow the remote head must give, then the pressure at the head from $Q = K\\sqrt{P}$.', 'Add friction and the height loss to the head pressure.'],
      why: 'The head flow is $' + fx(dens, 2) + ' \\times ' + cov + ' = ' + fx(qh, 1) + '$ gpm, so $P = (Q/K)^2 = (' + fx(qh, 1) + '/' + fx(K, 1) + ')^2 = ' + fx(Ph, 2) + '$ psi. At the riser base: $' + fx(Ph, 2) + ' + ' + fr + ' + 0.433 \\times ' + h + ' = ' + fx(Pb, 1) + '$ psi.',
      meta: { kind: kind, dens: dens, cov: cov, K: K, fr: fr, h: h },
    });
  }
  if (kind === 'rcp-hot') {
    const S = r.pick([12, 15]), C = r.pick([100, 120, 130]);
    const okf = function (w, h, nx, ny) { return w / nx <= S && h / ny <= S && (w / nx) * (h / ny) <= C; };
    const clear = function (w, h, nx, ny) { return Math.abs(w / nx - S) > 0.6 && Math.abs(h / ny - S) > 0.6 && Math.abs((w / nx) * (h / ny) - C) > 4; };
    const bad = r.int(0, 5), rooms = [];
    for (let i = 0; i < 6; i++) {
      const w = r.step(20, 40, 2), h = r.step(16, 30, 2);
      const opts = [];
      for (let nx = 1; nx <= 6; nx++) for (let ny = 1; ny <= 6; ny++) {
        if (nx * ny < 2 || nx * ny > 12 || w / nx < 3.6 || h / ny < 3.6 || !clear(w, h, nx, ny)) continue;
        if ((i === bad) === !okf(w, h, nx, ny)) opts.push([nx, ny]);
      }
      if (!opts.length) again();
      const p = r.pick(opts);
      rooms.push({ w: w, h: h, nx: p[0], ny: p[1], id: m12L[i] });
    }
    const d = dw(680, 440, 'Reflected ceiling plans of six rooms (not to scale)');
    rooms.forEach(function (R, i) {
      const cx = 24 + (i % 3) * 220, cy = 24 + Math.floor(i / 3) * 214;
      d.shapes.push(sRect('room-' + R.id, cx, cy, R.w * 5, R.h * 5, { weight: 3 }));
      for (let a = 0; a < R.nx; a++) for (let b = 0; b < R.ny; b++) d.shapes.push(sCircle(null, cx + (a + 0.5) * R.w * 5 / R.nx, cy + (b + 0.5) * R.h * 5 / R.ny, 6, { fill: 'white', weight: 2 }));
      d.shapes.push(sText(cx, cy + R.h * 5 + 18, R.id + ': ' + R.w + '′ × ' + R.h + '′', {}));
    });
    const ans = rooms[bad];
    return hot({
      prompt: 'The reflected ceiling plans show six rooms of the ' + bn + ' (an invented building), each with a uniform grid of sprinklers (the circles) and its length and width. For this problem a head may be spaced no more than ' + S + ' ft from its neighbors in either direction and may cover no more than ' + C + ' ft² of floor. One room has a grid that breaks one of the limits. Click that room.',
      drawing: d, answer: ['room-' + ans.id],
      hints: ['For each room divide the length and the width by the number of heads along each side to find the spacings.', 'Multiply the two spacings for the coverage of one head and compare with ' + C + ' ft² and the spacing limit of ' + S + ' ft.'],
      why: rooms.map(function (R) { return R.id + ' (' + R.w + ' × ' + R.h + ' ft, ' + R.nx + ' by ' + R.ny + ' heads): spacings ' + fx(R.w / R.nx, 1) + ' ft and ' + fx(R.h / R.ny, 1) + ' ft, coverage ' + fx(R.w / R.nx * R.h / R.ny, 1) + ' ft²'; }).join('; ') + '. Only room ' + ans.id + ' exceeds a limit, so it is the room to click.',
      meta: { kind: kind, S: S, C: C, rooms: rooms.map(function (R) { return { id: R.id, w: R.w, h: R.h, nx: R.nx, ny: R.ny }; }) },
    });
  }
  const k = r.int(0, m12Fire.length - 1), F = m12Fire[k];
  return mc(r, { prompt: F.s + ' Which sprinkler system type best fits this space?', right: F.right, wrong: F.wrong,
    hints: ['Think about what is in the pipes before a fire and what must happen for water to flow.', 'Match the hazard (freezing, accidental discharge, fast fire spread or an ordinary heated building) to the system built for it.'], why: F.why, meta: { kind: kind, scenario: k } });
};

// ---------- C12-07 Electrical systems ----------
G['C12-07'] = function (r) {
  const kind = m12Kind(r, ['current', 'vdrop', 'circuits', 'demand-table', 'elec-mc', 'elec-mc']);
  const bn = r.pick(m12Bld);
  const S3 = Math.sqrt(3);
  if (kind === 'current') {
    const three = r.rand() < 0.6, V = three ? r.pick([208, 480]) : r.pick([120, 208, 240, 277]), pf = r.step(0.8, 0.95, 0.05);
    const motor = r.rand() < 0.5;
    let P, txt;
    if (motor) {
      const hp = r.pick([5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), eta = r.step(0.85, 0.95, 0.01);
      P = hp * 0.746 / eta;
      txt = 'A motor in the ' + bn + ' (an invented building) delivers ' + fx(hp, 1) + ' hp at its shaft with an efficiency of ' + fx(eta, 2) + ' (1 hp = 0.746 kW)';
      var meta = { kind: kind, three: three, V: V, pf: pf, hp: hp, eta: eta };
    } else {
      P = three ? r.step(12, 150, 3) : r.step(2, 14, 0.5);
      txt = 'A load in the ' + bn + ' (an invented building) draws ' + fx(P, 1) + ' kW';
      var meta = { kind: kind, three: three, V: V, pf: pf, kw: P };
    }
    const I = three ? P * 1000 / (S3 * V * pf) : P * 1000 / (V * pf);
    return m12Num({
      prompt: txt + ' from a ' + (three ? 'three-phase supply at ' + V + ' V line to line' : 'single-phase supply at ' + V + ' V') + ' at a power factor of ' + fx(pf, 2) + '. Using $I = P/(' + (three ? '\\sqrt{3}\\,V\\,pf' : 'V\\,pf') + ')$ with $P$ the electrical input in watts, find the line current in amperes, ' + m12Rnd(1, 'A') + '.',
      v: I, d: 1, unit: 'A',
      hints: [motor ? 'Convert the shaft power to an electrical input in kW: divide by the efficiency after converting horsepower.' : 'Convert the load from kW to watts.', three ? 'For three phase divide by $\\sqrt{3}$ times the line voltage times the power factor.' : 'For single phase divide by the voltage times the power factor.'],
      why: (motor ? 'The input is $' + fx(meta.hp, 1) + ' \\times 0.746/' + fx(meta.eta, 2) + ' = ' + fx(P, 2) + '$ kW. ' : '') + '$I = ' + tnum(P * 1000, 0) + '/(' + (three ? '\\sqrt{3} \\times ' : '') + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 2) + '$ A, which is ' + fx(I, 1) + ' A.' + (three ? ' Leaving out $\\sqrt{3}$ would give ' + fx(P * 1000 / (V * pf), 1) + ' A, about 73% too much.' : ''),
      meta: meta,
    });
  }
  if (kind === 'vdrop') {
    const three = r.rand() < 0.6, V = three ? r.pick([208, 480]) : r.pick([120, 208, 240]), pf = r.step(0.85, 0.95, 0.05);
    const P = three ? r.step(20, 120, 5) : r.step(3, 12, 0.5), L = r.step(80, 400, 20), R = r.pick([0.12, 0.2, 0.31, 0.49, 0.78]);
    const I = three ? P * 1000 / (S3 * V * pf) : P * 1000 / (V * pf), vd = (three ? S3 : 2) * I * R * L / 1000, p = vd / V * 100;
    if (p < 0.8 || p > 6) again();
    return m12Num({
      prompt: 'A feeder in the ' + bn + ' (an invented building) serves a load of ' + fx(P, 1) + ' kW at ' + V + ' V ' + (three ? 'three-phase' : 'single-phase') + ' and a power factor of ' + fx(pf, 2) + '. The conductors have a resistance of ' + fx(R, 2) + ' ohm per 1,000 ft and the feeder is ' + L + ' ft long one way. Use $I = P/(' + (three ? '\\sqrt{3}\\,V\\,pf' : 'V\\,pf') + ')$ and a voltage drop of $' + (three ? '\\sqrt{3}' : '2') + '\\,I R L/1000$. Find the voltage drop as a percent of ' + V + ' V, ' + m12Rnd(2, '%') + '.',
      v: p, d: 2, rel: 0.003, unit: '%',
      hints: ['Find the line current first, from the power, the voltage and the power factor.', 'Then the drop in volts is the factor ' + (three ? '$\\sqrt{3}$' : '2') + ' times $I R L/1000$; divide by the voltage and multiply by 100.'],
      why: '$I = ' + tnum(P * 1000, 0) + '/(' + (three ? '\\sqrt{3} \\times ' : '') + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 2) + '$ A. The drop is $' + (three ? '\\sqrt{3}' : '2') + ' \\times ' + fx(I, 2) + ' \\times ' + fx(R, 2) + ' \\times ' + L + '/1000 = ' + fx(vd, 2) + '$ V, which is $' + fx(vd, 2) + '/' + V + ' = ' + tpct(vd / V, 2) + '$ of the voltage.',
      meta: { kind: kind, three: three, V: V, pf: pf, kw: P, L: L, R: R },
    });
  }
  if (kind === 'circuits') {
    const A = r.step(2000, 12000, 500), w = r.pick([1.0, 1.2, 1.5]), nr = r.step(20, 90, 5), V = 120, Ib = r.pick([15, 20]), lim = r.pick([0.8, 0.8, 0.75]);
    const tot = A * w + nr * 180, per = V * Ib * lim, n = tot / per;
    if (Math.abs(n - Math.round(n)) < 0.05 || n > 40) again();
    return m12Cnt({
      prompt: 'A wing of the ' + bn + ' (an invented building) has ' + tnum(A, 0) + ' ft² of floor with a lighting and general load of ' + fx(w, 1) + ' VA per ft², plus ' + nr + ' receptacle outlets counted at 180 VA each. The loads are served by ' + V + ' V, ' + Ib + ' A branch circuits, and for this problem each circuit may carry no more than ' + pct(lim, 0) + ' of its rating. Find the number of branch circuits needed, rounded up to a whole number.',
      v: m12Ceil(n), unit: 'circuits',
      hints: ['Add the area load and the receptacle load in VA.', 'A circuit may carry the voltage times the breaker rating times the loading limit; divide and round up.'],
      why: 'The load is $' + fx(w, 1) + ' \\times ' + tnum(A, 0) + ' + ' + nr + ' \\times 180 = ' + tnum(tot, 0) + '$ VA. Each circuit carries $' + V + ' \\times ' + Ib + ' \\times ' + fx(lim, 2) + ' = ' + tnum(per, 0) + '$ VA. The ratio is $' + fx(n, 2) + '$, so ' + m12Ceil(n) + ' circuits are needed. Rounding down would leave some circuits overloaded.',
      meta: { kind: kind, A: A, w: w, nr: nr, V: V, Ib: Ib, lim: lim },
    });
  }
  if (kind === 'demand-table') {
    const V = r.pick([208, 480]);
    const nm = r.shuffle([['Lighting', 1.0], ['Receptacles', 0.5], ['HVAC', 1.0], ['Elevator', 0.75], ['Kitchen equipment', 0.65], ['Fire pump', 1.0]]).slice(0, 4);
    const rows = [], data = [];
    let tot = 0;
    nm.forEach(function (x) { const c = r.step(6, 60, 3), dm = m12R(c * x[1], 1); tot += dm; data.push({ n: x[0], c: c, f: x[1], d: dm }); });
    tot = m12R(tot, 1);
    const I = tot * 1000 / (S3 * V);
    data.forEach(function (w) { rows.push([w.n, fx(w.c, 1), fx(w.f, 2), { v: w.d, tol: 0.06 }]); });
    rows.push(['Total demand (kVA, sum of the rounded values)', '', '', { v: tot, tol: 0.1 }]);
    rows.push(['Service current at ' + V + ' V three-phase (A)', '', '', { v: m12R(I, 1), tol: 0.2 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the connected loads below. For this problem the demand of each load is its connected load times the demand factor in the table. Fill in the demand of each load, the total, and the service current for a ' + V + ' V three-phase service using $I = \\text{kVA} \\times 1000/(\\sqrt{3}\\,V)$ from the rounded total. Round each demand to the nearest 0.1 kVA and the current to the nearest 0.1 A.',
      header: ['Load', 'Connected (kVA)', 'Demand factor', 'Demand (kVA)'], rows: rows,
      hints: ['Multiply each connected load by its demand factor.', 'Add the demands, then divide the total in volt-amperes by $\\sqrt{3}$ times the voltage.'],
      why: data.map(function (w) { return w.n + ': $' + fx(w.c, 1) + ' \\times ' + fx(w.f, 2) + ' = ' + fx(w.d, 1) + '$ kVA'; }).join('; ') + '. The total is ' + fx(tot, 1) + ' kVA, and $I = ' + tnum(tot * 1000, 0) + '/(\\sqrt{3} \\times ' + V + ') = ' + fx(I, 1) + '$ A. The connected total would be ' + fx(data.reduce(function (s, w) { return s + w.c; }, 0), 1) + ' kVA, which would oversize the service.',
      meta: { kind: kind, V: V, rows: data.map(function (w) { return { c: w.c, f: w.f }; }) },
    });
  }
  // elec-mc
  const V = r.pick([208, 480]), P = r.step(24, 150, 6), pf = r.step(0.8, 0.95, 0.05);
  const I = P * 1000 / (S3 * V * pf), e1 = P * 1000 / (V * pf), e2 = P * 1000 / (S3 * V), e3 = P * 1000 * pf / (S3 * V);
  return m12Mc(r, {
    prompt: 'A three-phase, ' + V + ' V (line to line) panel in the ' + bn + ' (an invented building) serves a load of ' + P + ' kW at a power factor of ' + fx(pf, 2) + '. What is the line current, to the nearest 0.1 A?',
    right: m12R(I, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' A'; },
    hints: ['Three-phase current involves $\\sqrt{3}$, the line voltage and the power factor.', 'Check that the power is in watts when the voltage is in volts.'],
    why: '$I = ' + tnum(P * 1000, 0) + '/(\\sqrt{3} \\times ' + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 1) + '$ A. ' + fx(e1, 1) + ' A forgets $\\sqrt{3}$ and treats the load as single phase; ' + fx(e2, 1) + ' A leaves out the power factor; ' + fx(e3, 1) + ' A multiplies by the power factor instead of dividing by it.',
    meta: { kind: kind, V: V, kw: P, pf: pf },
  });
};

// ---------- C12-08 Renewable energy ----------
G['C12-08'] = function (r) {
  const kind = m12Kind(r, ['array-size', 'modules', 'roof', 'output', 'battery', 'compare-table', 'compare-table', 'pv-mc', 'pv-mc']);
  const bn = r.pick(m12Bld);
  const E = r.step(40000, 400000, 10000), PSH = r.step(3.8, 5.8, 0.1), der = r.step(0.74, 0.86, 0.01);
  const kw = E / (PSH * 365 * der);
  const site = 'at a site with ' + fx(PSH, 1) + ' peak sun hours per day and a system derate of ' + fx(der, 2);
  if (kind === 'array-size') {
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh of electricity a year, and the owner wants a rooftop photovoltaic array to supply all of it ' + site + '. Using $P_{DC} = E/(PSH \\times 365 \\times d)$, find the array size in kW (DC), ' + m12Rnd(1, 'kW') + '.',
      v: kw, d: 1, unit: 'kW',
      hints: ['Annual energy equals the array size times the peak sun hours, the days in a year and the derate.', 'Solve for the array size by dividing the energy by those three factors.'],
      why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + tnum(E, 0) + '/' + tnum(PSH * 365 * der, 1) + ' = ' + fx(kw, 2) + '$ kW. Leaving out the derate would give ' + fx(E / (PSH * 365), 1) + ' kW, an array about ' + Math.round((1 - der) * 100) + '% too small.',
      meta: { kind: kind, E: E, PSH: PSH, d: der },
    });
  }
  if (kind === 'modules' || kind === 'roof') {
    const Wm = r.pick([380, 400, 420, 440]), am = r.pick([20.5, 21.5, 22.5]), mult = r.pick([1.0, 1.0, 1.6]);
    const Nx = kw * 1000 / Wm, N = m12Ceil(Nx);
    if (Math.abs(Nx - Math.round(Nx)) < 0.2) again();
    if (kind === 'modules') {
      return m12Cnt({
        prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a photovoltaic array to supply all of it ' + site + '. Each module is rated ' + Wm + ' W (DC). Using $P_{DC} = E/(PSH \\times 365 \\times d)$, find the number of modules, rounded up to a whole module.',
        v: N, unit: 'modules',
        hints: ['Find the array size in kW first.', 'Divide by the module rating in kW and round up.'],
        why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 2) + '$ kW. Each module is ' + fx(Wm / 1000, 3) + ' kW, so $' + fx(kw, 2) + '/' + fx(Wm / 1000, 3) + ' = ' + fx(Nx, 1) + '$, rounded up to ' + N + ' modules. Rounding down would leave the array short of the load.',
        meta: { kind: kind, E: E, PSH: PSH, d: der, Wm: Wm },
      });
    }
    const roof = N * am * mult;
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a rooftop photovoltaic array to supply all of it ' + site + '. Each module is rated ' + Wm + ' W (DC) and covers ' + fx(am, 1) + ' ft². ' + (mult > 1 ? 'The modules are mounted in tilted rows on a flat roof, so each module needs ' + fx(mult, 1) + ' times its own area of roof for row spacing.' : 'The modules lie flat on a sloped roof, so each module needs only its own area.') +
        ' Round the number of modules up to a whole module, then find the roof area needed, in ft², ' + m12Rnd(0) + '.',
      v: roof, d: 0, unit: 'ft²',
      hints: ['Find the array size, then the whole number of modules.', 'Multiply the modules by the roof area each one needs.'],
      why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 2) + '$ kW, so $' + fx(kw, 2) + '/' + fx(Wm / 1000, 3) + ' = ' + fx(Nx, 1) + '$ rounds up to ' + N + ' modules. The roof needed is $' + N + ' \\times ' + fx(am, 1) + ' \\times ' + fx(mult, 1) + ' = ' + tnum(roof, 1) + '$ ft², or ' + tnum(m12R(roof, 0), 0) + ' ft².',
      meta: { kind: kind, E: E, PSH: PSH, d: der, Wm: Wm, am: am, mult: mult },
    });
  }
  if (kind === 'output') {
    const n = r.step(60, 400, 10), Wm = r.pick([380, 400, 420, 440]), deg = r.pick([0, 0.005, 0.007]), yr = deg ? r.pick([10, 15, 20]) : 1;
    const out1 = n * Wm / 1000 * PSH * 365 * der, out = out1 * Math.pow(1 - deg, yr - 1);
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) has an array of ' + n + ' modules rated ' + Wm + ' W (DC) each, ' + site + '. ' + (deg ? 'The output falls by ' + pct(deg, 1) + ' a year, compounding, so that year $n$ gives $(1 - ' + fx(deg, 3) + ')^{n-1}$ of the first-year output. Find the energy the array produces in year ' + yr + ', in kWh, ' : 'Find the energy the array produces in the first year, in kWh, ') + m12Rnd(0, 'kWh') + '.',
      v: out, d: 0, rel: 0.0005, unit: 'kWh',
      hints: ['Find the array size in kW from the module count and rating.', 'Multiply by the peak sun hours, 365 and the derate' + (deg ? ', then apply the yearly decline for the years that have passed' : '') + '.'],
      why: 'The array is $' + n + ' \\times ' + fx(Wm / 1000, 3) + ' = ' + fx(n * Wm / 1000, 2) + '$ kW. First-year energy is $' + fx(n * Wm / 1000, 2) + ' \\times ' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ' = ' + tnum(out1, 0) + '$ kWh.' + (deg ? ' In year ' + yr + ' the output is $' + tnum(out1, 0) + ' \\times (1 - ' + fx(deg, 3) + ')^{' + (yr - 1) + '} = ' + tnum(out, 0) + '$ kWh.' : ''),
      meta: { kind: kind, n: n, Wm: Wm, PSH: PSH, d: der, deg: deg, yr: yr },
    });
  }
  if (kind === 'battery') {
    const pool = r.shuffle([['emergency lighting', 2.5], ['refrigeration', 4.0], ['server room', 3.5], ['elevator', 6.0], ['pumps', 3.0], ['communications', 1.5]]).slice(0, 3);
    const P = pool.reduce(function (s, x) { return s + x[1]; }, 0), t = r.pick([4, 6, 8, 12]), dod = r.pick([0.8, 0.9]), eta = r.pick([0.9, 0.92, 0.95]);
    const cap = P * t / (dod * eta);
    return m12Num({
      prompt: 'During an outage the ' + bn + ' (an invented building) must carry these critical loads for ' + t + ' hours: ' + pool.map(function (x) { return x[0] + ' ' + fx(x[1], 1) + ' kW'; }).join(', ') + '. The battery can be discharged to a depth of discharge of ' + fx(dod, 2) + ' and the round-trip battery and inverter efficiency is ' + fx(eta, 2) + '. Using $E_{rated} = P\\,t/(DoD \\times \\eta)$, find the rated battery capacity in kWh, ' + m12Rnd(1, 'kWh') + '.',
      v: cap, d: 1, unit: 'kWh',
      hints: ['Add the loads to get the power, and multiply by the hours for the energy the load uses.', 'Divide by the depth of discharge and the efficiency: the battery must hold more than the load uses.'],
      why: 'The load is $' + pool.map(function (x) { return fx(x[1], 1); }).join(' + ') + ' = ' + fx(P, 1) + '$ kW, so it uses $' + fx(P, 1) + ' \\times ' + t + ' = ' + fx(P * t, 1) + '$ kWh. The rated capacity is $' + fx(P * t, 1) + '/(' + fx(dod, 2) + ' \\times ' + fx(eta, 2) + ') = ' + fx(cap, 2) + '$ kWh, or ' + fx(cap, 1) + ' kWh. Using the load energy alone would undersize the battery.',
      meta: { kind: kind, P: P, t: t, dod: dod, eta: eta },
    });
  }
  if (kind === 'compare-table') {
    const use = r.step(60000, 300000, 10000);
    const A = { n: 'South roof', kw: r.step(20, 90, 5), psh: r.step(4.2, 5.6, 0.1), d: r.step(0.78, 0.86, 0.01) };
    const B = { n: 'East-west roof', kw: r.step(20, 90, 5), psh: r.step(3.6, 4.8, 0.1), d: r.step(0.74, 0.84, 0.01) };
    [A, B].forEach(function (a) { a.e = m12R(a.kw * a.psh * 365 * a.d, 0); a.s = m12R(a.e / use * 100, 1); });
    const te = A.e + B.e, ts = m12R(te / use * 100, 1);
    if (ts > 100) again();
    const row = function (a) { return [a.n, fx(a.kw, 0), fx(a.psh, 1), fx(a.d, 2), { v: a.e, tol: 1 }, { v: a.s, tol: 0.06 }]; };
    return tb({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(use, 0) + ' kWh a year and is studying two arrays. Fill in the annual energy of each, $E = P_{DC} \\times PSH \\times 365 \\times d$, rounded to the nearest whole kWh, and each share of the building\'s use, computed from the rounded energy and rounded to the nearest 0.1%. For the last row add the two rounded energies.',
      header: ['Array', 'DC size (kW)', 'Peak sun hours', 'Derate', 'Energy (kWh)', 'Share of use (%)'], rows: [row(A), row(B), ['Both arrays', '', '', '', { v: te, tol: 2 }, { v: ts, tol: 0.06 }]],
      hints: ['For each array multiply the size, the peak sun hours, 365 and the derate.', 'Divide each rounded energy by the building use and multiply by 100.'],
      why: [A, B].map(function (a) { return a.n + ': $' + fx(a.kw, 0) + ' \\times ' + fx(a.psh, 1) + ' \\times 365 \\times ' + fx(a.d, 2) + ' = ' + tnum(a.kw * a.psh * 365 * a.d, 0) + '$ kWh, which is ' + pct(a.e / use, 1) + ' of the use'; }).join('; ') + '. Together they give ' + fmtc(te, 0) + ' kWh, or ' + pct(te / use, 1) + ' of the use, so the rest still comes from the grid.',
      meta: { kind: kind, use: use, arrays: [A, B].map(function (a) { return { kw: a.kw, psh: a.psh, d: a.d }; }) },
    });
  }
  // pv-mc
  const DH = r.pick([10, 11, 12]);
  const e1 = E / (PSH * 365), e2 = E * der / (PSH * 365), e3 = E / (DH * 365 * der);
  return m12Mc(r, {
    prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a photovoltaic array to supply all of it ' + site + '. The sun is up about ' + DH + ' hours a day. What DC array size is needed, to the nearest 0.1 kW?',
    right: m12R(kw, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' kW'; },
    hints: ['Annual energy is array size times peak sun hours times 365 times the derate; solve for the size.', 'Peak sun hours are not the hours of daylight, and the derate reduces output.'],
    why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 1) + '$ kW. ' + fx(e1, 1) + ' kW leaves out the derate and so undersizes the array; ' + fx(e2, 1) + ' kW multiplies by the derate instead of dividing; ' + fx(e3, 1) + ' kW uses the hours of daylight in place of peak sun hours, which overstates the sun the array receives.',
    meta: { kind: kind, E: E, PSH: PSH, d: der, DH: DH },
  });
};

// ---------- C12-09 Lighting ----------
// section through a room: ceiling height H, pendant drop dp, work plane wp (ft)
function m12SecFig(H, dp, wp) {
  const d = dw(560, 320, 'Section through the room (not to scale)');
  const fy = 280, s = 210 / H, cy = fy - H * s, ly = cy + dp * s, wy = fy - wp * s;
  d.shapes.push(sLine(110, fy, 450, fy, { weight: 4 })); d.shapes.push(sLine(110, cy, 450, cy, { weight: 3 }));
  d.shapes.push(sLine(110, cy, 110, fy, { weight: 3 })); d.shapes.push(sLine(450, cy, 450, fy, { weight: 3 }));
  d.shapes.push(sRect(null, 250, ly, 60, 10, { fill: 'white', weight: 2 }));
  if (dp > 0) d.shapes.push(sLine(280, cy, 280, ly, { weight: 1 }));
  d.shapes.push(sLine(110, wy, 450, wy, { weight: 1, dash: true }));
  d.shapes.push(sText(330, wy + 14, 'work plane', {}));
  d.shapes.push(sText(318, ly + 6, 'luminaire', {}));
  d.shapes.push(sDim(70, cy, 70, fy, ftin(H), 0));
  d.shapes.push(sDim(150, wy, 150, fy, ftin(wp), 0));
  if (dp > 0) d.shapes.push(sDim(222, cy, 222, ly, ftin(dp), 0));
  return d;
}
function m12Cu(tab, rcr) { return m12Interp(tab, rcr); }

// a plan with luminaires (X, Y types) and lettered points; sizes in feet, scale s units per foot
function m12PointFig(W, D, lums, pts) {
  const s = Math.min(540 / W, 330 / D), ox = 50, oy = 28;
  const d = dw(640, 420, 'Plan of a room with luminaires (X, Y) and points A to E (grid lines every 4 ft)');
  d.shapes.push(sRect(null, ox, oy, W * s, D * s, { weight: 3 }));
  for (let x = 4; x < W; x += 4) d.shapes.push(sLine(ox + x * s, oy, ox + x * s, oy + D * s, { weight: 1, dash: true }));
  for (let y = 4; y < D; y += 4) d.shapes.push(sLine(ox, oy + y * s, ox + W * s, oy + y * s, { weight: 1, dash: true }));
  for (let x = 0; x <= W; x += 4) d.shapes.push(sText(ox + x * s, oy + D * s + 16, x + '′', { anchor: 'middle' }));
  for (let y = 0; y <= D; y += 4) d.shapes.push(sText(ox - 8, oy + y * s, y + '′', { anchor: 'end' }));
  lums.forEach(function (l) { d.shapes.push(sCircle(null, ox + l.x * s, oy + l.y * s, 9, { fill: 'white', weight: 2 })); d.shapes.push(sText(ox + l.x * s, oy + l.y * s, l.t, { anchor: 'middle', size: 12 })); });
  pts.forEach(function (p) { d.shapes.push(sCircle('pt-' + p.id, ox + p.x * s, oy + p.y * s, 11, { weight: 2, label: p.id })); });
  d.shapes.push(sNorth(ox + W * s + 30, oy + 20, 14));
  return d;
}

G['C12-09'] = function (r) {
  const kind = m12Kind(r, ['rcr', 'lumen-N', 'lumen-E', 'point-E', 'lpd', 'point-hot', 'point-hot', 'lumen-mc', 'point-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'rcr') {
    const L = r.step(20, 60, 2), W = r.step(14, 36, 2), H = r.pick([9, 10, 12, 14]), dp = r.pick([0, 0, 1, 2]), wp = r.pick([2.5, 2.5, 3]);
    const h = H - dp - wp, rcr = 5 * h * (L + W) / (L * W);
    return m12Num({
      prompt: 'A room in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft with a ' + H + ' ft ceiling. The luminaires ' + (dp ? 'hang ' + dp + ' ft below the ceiling' : 'are recessed in the ceiling') + ' and the work plane is ' + fx(wp, 1) + ' ft above the floor. The section shows these heights.' + fig(m12SecFig(H, dp, wp)) +
        'Using $RCR = 5h(L + W)/(LW)$ with $h$ the height of the luminaires above the work plane, find the room cavity ratio, ' + m12Rnd(2) + '.',
      v: rcr, d: 2, unit: '',
      hints: ['The cavity height $h$ runs from the work plane up to the luminaires, not from the floor.', 'Substitute $h$, $L$ and $W$ into the formula.'],
      why: 'The luminaires are ' + (H - dp) + ' ft above the floor and the work plane is ' + fx(wp, 1) + ' ft, so $h = ' + (H - dp) + ' - ' + fx(wp, 1) + ' = ' + fx(h, 1) + '$ ft. Then $RCR = 5 \\times ' + fx(h, 1) + ' \\times (' + L + ' + ' + W + ')/(' + L + ' \\times ' + W + ') = ' + fx(rcr, 3) + '$, or ' + fx(rcr, 2) + '. Measuring $h$ from the floor would give ' + fx(5 * (H - dp) * (L + W) / (L * W), 2) + '.',
      meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp },
    });
  }
  const L = r.step(24, 60, 2), W = r.step(16, 36, 2), H = r.pick([9, 10, 12]), dp = r.pick([0, 1]), wp = 2.5, h = H - dp - wp, rcr = 5 * h * (L + W) / (L * W);
  const cu2 = r.step(0.62, 0.76, 0.01), cu3 = roundTo(cu2 - r.step(0.04, 0.07, 0.01), 2), cu4 = roundTo(cu3 - r.step(0.04, 0.07, 0.01), 2);
  const tab = [[2, cu2], [3, cu3], [4, cu4]];
  const Phi = r.pick([3000, 3600, 4200, 4800, 5400]), llf = r.step(0.7, 0.88, 0.02), Et = r.pick([30, 40, 50, 60]), A = L * W;
  if (kind === 'lumen-N' || kind === 'lumen-mc') {
    if (rcr < 2.1 || rcr > 3.9) again();
    const nOf = function (x) { return Et * A / (Phi * m12Cu(tab, x) * llf); };
    const Nx = nOf(rcr), N = m12Ceil(Nx);
    if (N !== m12Ceil(nOf(m12R(rcr, 2))) || N !== m12Ceil(nOf(m12R(rcr, 1))) || Math.abs(Nx - Math.round(Nx)) < 0.05 || N > 60) again();
    const cu = m12Cu(tab, rcr);
    const intro = 'A ' + L + ' ft by ' + W + ' ft room in the ' + bn + ' (an invented building) has a ' + H + ' ft ceiling and ' + (dp ? 'pendant luminaires hung ' + dp + ' ft below it' : 'recessed luminaires') + ', and the work plane is 2.5 ft above the floor. The goal is an average maintained illuminance of ' + Et + ' fc. Each luminaire gives ' + tnum(Phi, 0) + ' lumens and the light loss factor is ' + fx(llf, 2) + '. The coefficient of utilization is ' + tab.map(function (p) { return fx(p[1], 2) + ' at $RCR = ' + p[0] + '$'; }).join(', ') + ', interpolated linearly between those values. Use $RCR = 5h(L + W)/(LW)$ and $N = EA/(\\Phi \\cdot CU \\cdot LLF)$.';
    const whyN = 'The cavity height is $h = ' + (H - dp) + ' - 2.5 = ' + fx(h, 1) + '$ ft, so $RCR = ' + fx(rcr, 2) + '$. Interpolating between the tabulated values gives $CU = ' + fx(cu, 3) + '$. Then $N = ' + Et + ' \\times ' + tnum(A, 0) + '/(' + tnum(Phi, 0) + ' \\times ' + fx(cu, 3) + ' \\times ' + fx(llf, 2) + ') = ' + fx(Nx, 2) + '$, rounded up to ' + N + ' luminaires.';
    if (kind === 'lumen-N') {
      return m12Cnt({
        prompt: intro + ' Find the number of luminaires, rounded up to a whole number of luminaires.',
        v: N, unit: 'luminaires',
        hints: ['Find the room cavity ratio first, then interpolate the CU from the table.', 'Put $E$, $A$, $\\Phi$, $CU$ and $LLF$ into the lumen method and round up.'],
        why: whyN + ' Rounding down would leave the room below ' + Et + ' fc.',
        meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp, tab: tab, Phi: Phi, llf: llf, E: Et },
      });
    }
    const e1 = m12Ceil(Et * A / (Phi * cu)), e2 = m12Ceil(Et * A / (Phi * llf)), e3 = Math.floor(Nx);
    return m12Mc(r, {
      prompt: intro + ' How many luminaires does the lumen method call for? Round up to a whole number of luminaires.',
      right: N, wrong: [e1, e2, e3], fmt: function (v) { return v + ' luminaires'; },
      hints: ['Interpolate the CU from the room cavity ratio before using the formula.', 'Use every factor in the denominator, and round up.'],
      why: whyN + ' ' + e1 + ' luminaires leaves out the light loss factor; ' + e2 + ' leaves out the coefficient of utilization; ' + e3 + ' rounds down, which falls short of the target.',
      meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp, tab: tab, Phi: Phi, llf: llf, E: Et },
    });
  }
  if (kind === 'lumen-E') {
    const cu = r.step(0.55, 0.75, 0.01), Nx = Et * A / (Phi * cu * llf), rows = r.int(2, 6), cols = m12Ceil(Nx / rows), n = rows * cols;
    if (n > 60 || n < 6) again();
    const E = n * Phi * cu * llf / A;
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) has a ' + L + ' ft by ' + W + ' ft room lit by ' + n + ' luminaires in ' + rows + ' rows of ' + cols + ', each giving ' + tnum(Phi, 0) + ' lumens. The coefficient of utilization is ' + fx(cu, 2) + ' and the light loss factor is ' + fx(llf, 2) + '. Using $E = N\\,\\Phi\\,CU\\,LLF/A$, find the average maintained illuminance, in footcandles, ' + m12Rnd(1, 'fc') + '.',
      v: E, d: 1, unit: 'fc',
      hints: ['Find the number of luminaires from the rows and the columns.', 'The lumens that reach the work plane are the total lumens times CU times LLF; divide by the area.'],
      why: 'The total is $' + rows + ' \\times ' + cols + ' = ' + n + '$ luminaires and the area is $' + L + ' \\times ' + W + ' = ' + tnum(A, 0) + '$ ft². $E = ' + n + ' \\times ' + tnum(Phi, 0) + ' \\times ' + fx(cu, 2) + ' \\times ' + fx(llf, 2) + '/' + tnum(A, 0) + ' = ' + fx(E, 2) + '$ fc, which is ' + fx(E, 1) + ' fc.',
      meta: { kind: kind, L: L, W: W, rows: rows, cols: cols, Phi: Phi, cu: cu, llf: llf },
    });
  }
  if (kind === 'point-E' || kind === 'point-mc') {
    const hh = r.step(6, 12, 1), I = r.step(600, 3000, 100), x1 = r.step(2, 10, 1), two = kind === 'point-E' && r.rand() < 0.5, I2 = r.step(600, 3000, 100), x2 = r.step(2, 12, 1);
    const E1 = I * hh / Math.pow(Math.hypot(hh, x1), 3), E2 = I2 * hh / Math.pow(Math.hypot(hh, x2), 3), d1 = Math.hypot(hh, x1);
    if (kind === 'point-E') {
      const E = E1 + (two ? E2 : 0);
      return m12Num({
        prompt: 'A luminaire in the ' + bn + ' (an invented building) hangs ' + hh + ' ft above a work surface and gives ' + tnum(I, 0) + ' cd toward a point on the surface ' + x1 + ' ft to the side of the spot directly below it' + (two ? '. A second luminaire at the same height gives ' + tnum(I2, 0) + ' cd toward the same point and is ' + x2 + ' ft to the side of the spot below it' : '') + '. Using $E = I\\cos\\theta/d^2$ on a horizontal surface, with $\\theta$ the angle between the vertical and the ray to the point and $d$ the distance from the luminaire to the point, find the illuminance at the point' + (two ? ' from both luminaires' : '') + ', in fc, ' + m12Rnd(1, 'fc') + '.',
        v: E, d: 1, unit: 'fc',
        hints: ['Find the distance $d$ from the luminaire to the point, and the cosine of the angle from the vertical: height over distance.', 'Compute $I\\cos\\theta/d^2$ for each luminaire' + (two ? ' and add the two' : '') + '.'],
        why: (two ? 'First luminaire: ' : '') + '$d = \\sqrt{' + hh + '^2 + ' + x1 + '^2} = ' + fx(d1, 2) + '$ ft and $\\cos\\theta = ' + hh + '/' + fx(d1, 2) + ' = ' + fx(hh / d1, 3) + '$, so $E = ' + tnum(I, 0) + ' \\times ' + fx(hh / d1, 3) + '/' + fx(d1 * d1, 1) + ' = ' + fx(E1, 2) + '$ fc.' + (two ? ' Second luminaire: $d = ' + fx(Math.hypot(hh, x2), 2) + '$ ft and $E = ' + fx(E2, 2) + '$ fc; the two add to $' + fx(E, 2) + '$ fc.' : '') + ' The answer is ' + fx(E, 1) + ' fc.',
        meta: { kind: kind, h: hh, I: I, x1: x1, two: two, I2: I2, x2: x2 },
      });
    }
    const cs = hh / d1, right = I * cs / (d1 * d1), e1 = I / (d1 * d1), e2 = I * (x1 / d1) / (d1 * d1), e3 = I * cs / (hh * hh);
    return m12Mc(r, {
      prompt: 'A luminaire in the ' + bn + ' (an invented building) hangs ' + hh + ' ft above a work surface and gives ' + tnum(I, 0) + ' cd toward a point on the surface ' + x1 + ' ft to the side of the spot directly below it. What is the illuminance on the horizontal surface at that point, to the nearest 0.1 fc?',
      right: m12R(right, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' fc'; },
      hints: ['The illuminance on a horizontal surface is the intensity times the cosine of the angle from the vertical, over the square of the distance to the point.', 'The distance is the slant distance from the luminaire to the point, not the mounting height.'],
      why: '$d = \\sqrt{' + hh + '^2 + ' + x1 + '^2} = ' + fx(d1, 2) + '$ ft and $\\cos\\theta = ' + fx(cs, 3) + '$, so $E = ' + tnum(I, 0) + ' \\times ' + fx(cs, 3) + '/' + fx(d1 * d1, 1) + ' = ' + fx(right, 1) + '$ fc. ' + fx(e1, 1) + ' fc leaves out the cosine; ' + fx(e2, 1) + ' fc uses the sine of the angle in place of the cosine; ' + fx(e3, 1) + ' fc divides by the square of the mounting height instead of the slant distance.',
      meta: { kind: kind, h: hh, I: I, x1: x1 },
    });
  }
  if (kind === 'lpd') {
    const n = r.int(10, 80), Wl = r.pick([28, 32, 36, 40, 48]), al = r.step(0.7, 1.1, 0.05), Ar = r.step(1500, 6000, 100);
    const lpd = n * Wl / Ar;
    if (lpd < 0.4 || lpd > 1.5) again();
    if (r.rand() < 0.5) {
      return m12Num({
        prompt: 'The design for a ' + tnum(Ar, 0) + ' ft² floor of the ' + bn + ' (an invented building) has ' + n + ' luminaires of ' + Wl + ' W each. For this problem the lighting power density allowance is ' + fx(al, 2) + ' W/ft². Find the design\'s lighting power density, in W/ft², ' + m12Rnd(2, 'W/ft²') + '.',
        v: lpd, d: 2, unit: 'W/ft²',
        hints: ['Find the total connected watts first.', 'Divide by the floor area.'],
        why: 'The connected load is $' + n + ' \\times ' + Wl + ' = ' + tnum(n * Wl, 0) + '$ W, so $LPD = ' + tnum(n * Wl, 0) + '/' + tnum(Ar, 0) + ' = ' + fx(lpd, 3) + '$ W/ft², or ' + fx(lpd, 2) + ' W/ft². That is ' + (lpd <= al ? 'within' : 'over') + ' the allowance of ' + fx(al, 2) + ' W/ft².',
        meta: { kind: kind, mode: 'lpd', n: n, W: Wl, al: al, A: Ar },
      });
    }
    const mx = Math.floor(al * Ar / Wl + 1e-9);
    if (Math.abs(al * Ar / Wl - Math.round(al * Ar / Wl)) < 0.05) again();
    return m12Cnt({
      prompt: 'A ' + tnum(Ar, 0) + ' ft² floor of the ' + bn + ' (an invented building) will use luminaires of ' + Wl + ' W each. For this problem the lighting power density allowance is ' + fx(al, 2) + ' W/ft² of floor area. What is the greatest whole number of luminaires the design may use without exceeding the allowance?',
      v: mx, unit: 'luminaires',
      hints: ['The allowed connected load is the allowance times the floor area.', 'Divide by the watts per luminaire and round down: more luminaires would exceed the allowance.'],
      why: 'The allowed load is $' + fx(al, 2) + ' \\times ' + tnum(Ar, 0) + ' = ' + tnum(al * Ar, 0) + '$ W, and $' + tnum(al * Ar, 0) + '/' + Wl + ' = ' + fx(al * Ar / Wl, 2) + '$, so at most ' + mx + ' luminaires may be used. Rounding up would exceed the allowance.',
      meta: { kind: kind, mode: 'count', al: al, W: Wl, A: Ar },
    });
  }
  // point-hot
  const W2 = r.step(16, 24, 2), D2 = r.step(12, 18, 2), hh = r.step(7, 10, 1), IX = r.pick([900, 1200, 1500]), IY = IX / 2;
  const lums = [], used = {};
  const nl = r.int(3, 5);
  for (let i = 0; i < nl; i++) {
    const x = r.int(1, W2 / 2 - 1) * 2, y = r.int(1, D2 / 2 - 1) * 2, kk = x + ',' + y;
    if (used[kk]) again();
    used[kk] = 1; lums.push({ x: x, y: y, t: r.rand() < 0.5 ? 'X' : 'Y' });
  }
  if (!lums.some(function (l) { return l.t === 'X'; }) || !lums.some(function (l) { return l.t === 'Y'; })) again();
  const pts = [], pl = r.shuffle(['A', 'B', 'C', 'D', 'E']), s = Math.min(540 / W2, 330 / D2);
  for (let i = 0; i < 5; i++) {
    const x = r.int(1, W2 / 2 - 1) * 2, y = r.int(1, D2 / 2 - 1) * 2;
    if (pts.some(function (p) { return Math.hypot(p.x - x, p.y - y) * s < 30; }) || lums.some(function (l) { return Math.hypot(l.x - x, l.y - y) * s < 24; })) again();
    pts.push({ id: pl[i], x: x, y: y });
  }
  pts.forEach(function (p) { p.E = 0; lums.forEach(function (l) { const I = l.t === 'X' ? IX : IY, d = Math.hypot(hh, Math.hypot(l.x - p.x, l.y - p.y)); p.E += I * hh / (d * d * d); }); });
  const srt = pts.slice().sort(function (a, b) { return b.E - a.E; });
  if (srt[0].E < 1.07 * srt[1].E) again();
  const ord = pts.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  return hot({
    prompt: 'The plan shows a room in the ' + bn + ' (an invented building) with ' + nl + ' luminaires, marked X and Y, and five points A to E on the work plane. The grid lines are 4 ft apart and the luminaires are ' + hh + ' ft above the work plane. A type X luminaire gives ' + tnum(IX, 0) + ' cd and a type Y luminaire ' + tnum(IY, 0) + ' cd toward every point (take the intensity as the same in all directions toward the points). Using $E = I\\cos\\theta/d^2$ from every luminaire, click the point with the highest illuminance.',
    drawing: m12PointFig(W2, D2, lums, pts), answer: ['pt-' + srt[0].id],
    hints: ['For each point and each luminaire, find the horizontal distance from the plan and then the slant distance $d = \\sqrt{h^2 + x^2}$.', 'Each luminaire adds $I\\,h/d^3$ at a point (because $\\cos\\theta = h/d$); add the contributions at each point and compare.'],
    why: 'Each luminaire adds $I h/d^3$ at a point. The totals are ' + ord.map(function (p) { return p.id + ' ' + fx(p.E, 2) + ' fc'; }).join(', ') + '. The highest is point ' + srt[0].id + ', at ' + fx(srt[0].E, 2) + ' fc. The point nearest a luminaire is not always the brightest: two or three luminaires close to a point can add more than one directly above it.',
    meta: { kind: kind, W: W2, D: D2, h: hh, IX: IX, IY: IY, lums: lums, pts: pts.map(function (p) { return { id: p.id, x: p.x, y: p.y }; }) },
  });
};

// ---------- C12-10 Lighting controls and daylight integration ----------
// a classroom plan with luminaire rows parallel to the window wall (side: 'bottom', 'top', 'left' or 'right');
// rows: distances (ft) from the window wall to the row centerline
function m12DayFig(side, along, depth, dists) {
  const horiz = side === 'bottom' || side === 'top', RW = horiz ? along : depth, RH = horiz ? depth : along;
  const s = Math.min(480 / RW, 300 / RH), ox = 40, oy = 44, w = RW * s, h = RH * s, th = Math.max(2.4 * s, 20);
  const d = dw(680, 420, 'Classroom plan: luminaire rows and their distance from the window wall (not to scale)');
  d.shapes.push(sRect(null, ox, oy, w, h, { weight: 3 }));
  const wins = [0.12, 0.42, 0.72].map(function (f) { return [f, f + 0.16]; });
  wins.forEach(function (q) {
    if (side === 'bottom') d.shapes.push(sWindow(ox + q[0] * w, oy + h, ox + q[1] * w, oy + h));
    else if (side === 'top') d.shapes.push(sWindow(ox + q[0] * w, oy, ox + q[1] * w, oy));
    else if (side === 'left') d.shapes.push(sWindow(ox, oy + q[0] * h, ox, oy + q[1] * h));
    else d.shapes.push(sWindow(ox + w, oy + q[0] * h, ox + w, oy + q[1] * h));
  });
  dists.forEach(function (dd, i) {
    let x, y, rw, rh, lx, ly, anchor;
    if (side === 'bottom') { x = ox + 0.06 * w; rw = 0.88 * w; rh = th; y = oy + h - dd * s - th / 2; lx = ox + w + 10; ly = y + th / 2; anchor = 'start'; }
    else if (side === 'top') { x = ox + 0.06 * w; rw = 0.88 * w; rh = th; y = oy + dd * s - th / 2; lx = ox + w + 10; ly = y + th / 2; anchor = 'start'; }
    else if (side === 'left') { y = oy + 0.06 * h; rh = 0.88 * h; rw = th; x = ox + dd * s - th / 2; lx = x + th / 2; ly = oy - 14; anchor = 'middle'; }
    else { y = oy + 0.06 * h; rh = 0.88 * h; rw = th; x = ox + w - dd * s - th / 2; lx = x + th / 2; ly = oy - 14; anchor = 'middle'; }
    d.shapes.push(sRect('row-' + (i + 1), x, y, rw, rh, { weight: 2, fill: 'white' }));
    const nl = 5;
    for (let k = 0; k < nl; k++) {
      const f = (k + 0.5) / nl;
      if (horiz) d.shapes.push(sCircle(null, x + f * rw, y + rh / 2, 5, { weight: 2 }));
      else d.shapes.push(sCircle(null, x + rw / 2, y + f * rh, 5, { weight: 2 }));
    }
    d.shapes.push(sText(lx, ly, ftin(dd, true), { anchor: anchor }));
  });
  d.shapes.push(sText(ox + w / 2, oy + h + 30, 'Windows on the ' + side + ' wall', { anchor: 'middle' }));
  d.shapes.push(sNorth(640, 40, 14));
  return d;
}
// occupancy sensor plan: 3 by 2 work areas w by h ft, sensors [{x, y}] (ft from the plan's left top), radius R
function m12SensFig(w, h, sens, R) {
  const mxo = R - w / 2 + 6.5, myo = R - h / 2 + 6.5;
  const s = Math.min(660 / (3 * w + 2 * mxo), 420 / (2 * h + 2 * myo)), ox = mxo * s + 8, oy = myo * s + 8;
  const d = dw(680, 440, 'Open office plan with ceiling occupancy sensors (drawn to scale; dashed circles show each sensor\'s coverage)');
  for (let i = 0; i < 6; i++) {
    const cx = ox + (i % 3) * w * s, cy = oy + Math.floor(i / 3) * h * s;
    d.shapes.push(sRect('area-' + m12L[i], cx, cy, w * s, h * s, { weight: 2 }));
    d.shapes.push(sText(cx + 6, cy + 14, m12L[i] + ' (' + w + '′ × ' + h + '′)', {}));
  }
  sens.forEach(function (q) { d.shapes.push(sCircle(null, ox + q.x * s, oy + q.y * s, R * s, { dash: true, weight: 1 })); d.shapes.push(sCircle(null, ox + q.x * s, oy + q.y * s, 4, { fill: 'solid', weight: 1 })); });
  d.shapes.push(sNorth(640, 36, 14));
  return d;
}

G['C12-10'] = function (r) {
  const kind = m12Kind(r, ['combined', 'combined', 'payback', 'zone-table', 'hot-daylight', 'hot-sensor', 'payback-mc', 'wire-mc']);
  const bn = kind === 'hot-daylight' || kind === 'wire-mc' ? r.pick(m12Sch) : kind === 'hot-sensor' || kind === 'zone-table' ? r.pick(m12Off) : r.pick(m12Bld);
  if (kind === 'combined' || kind === 'payback' || kind === 'payback-mc') {
    const n = r.step(12, 60, 4), Wl = r.pick([28, 32, 36, 40, 46]), hrs = r.step(2400, 4000, 200), m = r.int(3, Math.max(3, Math.floor(n / 3))), sd = r.step(0.3, 0.6, 0.05), f = r.step(0.1, 0.3, 0.05);
    const E0 = n * Wl * hrs / 1000, E1 = E0 - m * Wl * hrs * sd / 1000, E2 = E1 * (1 - f), sv = E0 - E2;
    const base = 'The ' + bn + ' (an invented building) has ' + n + ' luminaires of ' + Wl + ' W that run ' + tnum(hrs, 0) + ' hours a year. The ' + m + ' luminaires in the window row will be dimmed by a daylight sensor that saves ' + pct(sd, 0) + ' of their energy, and occupancy sensors will then cut the energy of the whole room\'s remaining lighting by ' + pct(f, 0) + '.';
    const whyS = 'Without controls: $' + n + ' \\times ' + Wl + ' \\times ' + tnum(hrs, 0) + '/1000 = ' + tnum(E0, 1) + '$ kWh. Daylight dimming saves $' + m + ' \\times ' + Wl + ' \\times ' + tnum(hrs, 0) + ' \\times ' + fx(sd, 2) + '/1000 = ' + tnum(m * Wl * hrs * sd / 1000, 1) + '$ kWh, leaving $' + tnum(E1, 1) + '$ kWh. Occupancy sensing leaves $' + tnum(E1, 1) + ' \\times ' + fx(1 - f, 2) + ' = ' + tnum(E2, 1) + '$ kWh, so the controls save $' + tnum(sv, 1) + '$ kWh a year.';
    if (kind === 'combined') {
      return m12Num({
        prompt: base + ' Find the annual lighting energy the two controls save together, in kWh, ' + m12Rnd(0, 'kWh') + '.',
        v: sv, d: 0, rel: 0.002, unit: 'kWh',
        hints: ['Find the energy without controls first, then the energy after daylight dimming.', 'Apply the occupancy reduction to what is left after dimming, not to the original energy.'],
        why: whyS + ' Applying the occupancy percentage to the original energy would overstate the saving, because the two controls act one after the other.',
        meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f },
      });
    }
    const ns = r.pick([2, 3, 4, 6]), cs = r.step(120, 260, 20), cd = r.step(60, 140, 10), cc = r.step(500, 2000, 250), pr = r.step(0.1, 0.2, 0.01);
    const first = ns * cs + m * cd + cc, pb = first / (sv * pr);
    if (pb < 1 || pb > 20) again();
    const costTxt = ' The occupancy sensors cost ' + usd(cs, 0) + ' each (' + ns + ' needed), the dimming hardware costs ' + usd(cd, 0) + ' per dimmed luminaire, and commissioning costs ' + usd(cc, 0) + '. Electricity costs ' + usd(pr, 2) + ' per kWh.';
    if (kind === 'payback') {
      return m12Num({
        prompt: base + costTxt + ' Find the simple payback of the controls, in years, ' + m12Rnd(1, 'years') + '.',
        v: pb, d: 1, rel: 0.003, unit: 'years',
        hints: ['Find the annual energy saved by both controls, then its value in dollars.', 'Simple payback is the first cost divided by the annual savings.'],
        why: whyS + ' The savings are ' + fmtc(sv, 1) + ' kWh at ' + usd(pr, 2) + ' per kWh, or ' + usd(sv * pr, 0) + ' a year, and the first cost is ' + ns + ' sensors at ' + usd(cs, 0) + ' plus ' + m + ' dimming kits at ' + usd(cd, 0) + ' plus ' + usd(cc, 0) + ' for commissioning, or ' + usd(first, 0) + '. The payback is ' + usd(first, 0) + ' divided by ' + usd(sv * pr, 0) + ', or ' + fx(pb, 2) + ' years.',
        meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f, ns: ns, cs: cs, cd: cd, cc: cc, pr: pr },
      });
    }
    const e1 = first / (E0 * pr), e2 = (first - cc) / (sv * pr), e3 = first / ((m * Wl * hrs * sd / 1000 + E0 * f) * pr);
    return m12Mc(r, {
      prompt: base + costTxt + ' What is the simple payback, in years, to the nearest 0.1 year?',
      right: m12R(pb, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' years'; },
      hints: ['Payback compares the first cost with the dollars saved each year.', 'The savings are the energy saved by the controls times the price of energy.'],
      why: whyS + ' The first cost is ' + usd(first, 0) + ' and the savings are ' + usd(sv * pr, 0) + ' a year, so the payback is ' + fx(pb, 1) + ' years. ' + fx(e1, 1) + ' years divides by the cost of all the lighting energy instead of the energy saved; ' + fx(e2, 1) + ' years leaves the commissioning cost out of the first cost; ' + fx(e3, 1) + ' years applies the occupancy saving to the original energy instead of the energy left after dimming, which overstates the savings.',
      meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f, ns: ns, cs: cs, cd: cd, cc: cc, pr: pr },
    });
  }
  if (kind === 'zone-table') {
    const zs = r.shuffle([['Open office', 'daylight dimming', 0.35], ['Corridor', 'occupancy sensing', 0.25], ['Conference room', 'occupancy sensing', 0.4], ['Private office', 'vacancy sensing', 0.3], ['Lobby', 'none', 0]]).slice(0, 4);
    const data = zs.map(function (z) { const n = r.step(6, 40, 2), Wl = r.pick([28, 32, 36, 40]), hrs = r.step(2000, 4000, 250); const e = m12R(n * Wl * hrs / 1000, 0); return { z: z, n: n, W: Wl, hrs: hrs, e: e, sv: m12R(e * z[2], 0) }; });
    const te = data.reduce(function (s, x) { return s + x.e; }, 0), ts = data.reduce(function (s, x) { return s + x.sv; }, 0);
    const rows = data.map(function (x) { return [x.z[0] + ' (' + x.z[1] + ')', String(x.n), String(x.W), tnum(x.hrs, 0).replace(/\{,\}/g, ','), pct(x.z[2], 0), { v: x.e, tol: 0.6 }, { v: x.sv, tol: 0.6 }]; });
    rows.push(['Total', '', '', '', '', { v: te, tol: 1 }, { v: ts, tol: 1 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the lighting zones below. Fill in the annual energy of each zone without controls, $n \\times W \\times \\text{hours}/1000$, to the nearest whole kWh, and the energy the control saves, computed from the rounded energy times the saving share and rounded to the nearest whole kWh. Enter 0 where a zone has no control saving, and enter the totals as the sums of the rounded values.',
      header: ['Zone (control)', 'Luminaires', 'Watts each', 'Hours a year', 'Saving share', 'Energy without control (kWh)', 'Energy saved (kWh)'], rows: rows,
      hints: ['Multiply the luminaires, the watts and the hours, and divide by 1,000.', 'The saving is the rounded energy times the zone\'s saving share; the totals add the rounded entries.'],
      why: data.map(function (x) { return x.z[0] + ': $' + x.n + ' \\times ' + x.W + ' \\times ' + tnum(x.hrs, 0) + '/1000 = ' + tnum(x.n * x.W * x.hrs / 1000, 1) + '$, so ' + tnum(x.e, 0) + ' kWh, and the saving is $' + tnum(x.e, 0) + ' \\times ' + fx(x.z[2], 2) + ' = ' + tnum(x.e * x.z[2], 1) + '$, so ' + tnum(x.sv, 0) + ' kWh'; }).join('; ') + '. The totals are ' + tnum(te, 0) + ' kWh and ' + tnum(ts, 0) + ' kWh saved.',
      meta: { kind: kind, rows: data.map(function (x) { return { n: x.n, W: x.W, hrs: x.hrs, share: x.z[2] }; }) },
    });
  }
  if (kind === 'hot-daylight') {
    const side = r.pick(['bottom', 'top', 'left', 'right']), hw = r.pick([7, 8, 9]), primary = r.rand() < 0.5;
    const d1 = r.step(2.5, hw - 0.5, 0.5), sp = r.step(5.5, 8, 0.5), nr = r.int(4, 5);
    const dists = []; for (let i = 0; i < nr; i++) dists.push(d1 + i * sp);
    const inP = dists.map(function (x) { return x <= hw; }), inS = dists.map(function (x) { return x > hw && x <= 2 * hw; });
    if (inP.filter(Boolean).length !== 1 || inS.filter(Boolean).length !== 1) again();
    if (dists.some(function (x) { return Math.abs(x - hw) < 0.4 || Math.abs(x - 2 * hw) < 0.4; })) again();
    const along = r.step(24, 32, 2), depth = Math.max(r.step(26, 34, 2), dists[nr - 1] + 3);
    const ans = (primary ? inP : inS).indexOf(true) + 1;
    return hot({
      prompt: 'The plan shows the luminaire rows of a classroom in the ' + bn + ' (an invented building). Each row is labeled with the distance from the window wall to the row\'s centerline. The window head height is ' + hw + ' ft. For this problem the primary daylight zone extends from the window wall inward one head height, and the secondary zone from one to two head heights. Click the luminaire row that lies in the ' + (primary ? 'primary' : 'secondary') + ' daylight zone.',
      drawing: m12DayFig(side, along, depth, dists), answer: ['row-' + ans],
      hints: ['Find the depth of the primary zone and of the secondary zone from the head height.', 'Compare each row\'s distance with those depths; exactly one row falls in the zone asked for.'],
      why: 'The primary zone reaches ' + hw + ' ft from the window wall and the secondary zone reaches ' + 2 * hw + ' ft. The rows are ' + dists.map(function (x) { return ftin(x, true); }).join(', ') + ' from the window wall. The row at ' + ftin(dists[ans - 1], true) + ' is the one ' + (primary ? 'within ' + hw + ' ft' : 'between ' + hw + ' and ' + 2 * hw + ' ft') + ', so that row is the one to click.',
      meta: { kind: kind, side: side, hw: hw, primary: primary, dists: dists },
    });
  }
  if (kind === 'hot-sensor') {
    const w = r.step(16, 24, 2), h = r.step(14, 20, 2), c = Math.hypot(w / 2, h / 2), R = Math.ceil((c + 1.8) * 2) / 2;
    const bad = r.int(0, 5), sens = [];
    const mx = function (dx, dy) { let m = 0; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { m = Math.max(m, Math.hypot(w / 2 * q[0] - dx, h / 2 * q[1] - dy)); }); return m; };
    for (let i = 0; i < 6; i++) {
      const cx = (i % 3 + 0.5) * w, cy = (Math.floor(i / 3) + 0.5) * h;
      let dx, dy;
      if (i === bad) {
        const q = r.pick([[-1, -1], [1, -1], [-1, 1], [1, 1]]), ang = Math.atan2(q[1] * h, q[0] * w) + (r.rand() - 0.5) * 0.2, off = r.step(4, 6, 0.5);
        dx = off * Math.cos(ang); dy = off * Math.sin(ang);
        if (mx(dx, dy) < R + 1.0) again();
      } else {
        const ang = r.rand() * 2 * Math.PI, off = r.step(0, 0.5, 0.25);
        dx = off * Math.cos(ang); dy = off * Math.sin(ang);
        if (mx(dx, dy) > R - 0.7) again();
      }
      sens.push({ x: cx + dx, y: cy + dy, i: i });
    }
    return hot({
      prompt: 'The plan shows six work areas in the ' + bn + ' (an invented building), each ' + w + ' ft by ' + h + ' ft, and the ceiling occupancy sensor that serves each one. A sensor detects people within a circle of radius ' + fx(R, 1) + ' ft (the dashed circle). An area is fully covered only if all four of its corners lie inside its sensor\'s circle; otherwise someone sitting still near the far edge could be left in the dark when the lights time out. One area is not fully covered. Click that area.',
      drawing: m12SensFig(w, h, sens, R), answer: ['area-' + m12L[bad]],
      hints: ['The distance from a sensor to a corner is the square root of the sum of the squares of the offsets in the two directions.', 'Check the corner farthest from each sensor against the radius.'],
      why: 'A sensor at the center of an area has its corners ' + fx(c, 1) + ' ft away, inside the ' + fx(R, 1) + ' ft radius. Each area\'s sensor is within about half a foot of its center except in area ' + m12L[bad] + ', where the sensor is displaced about ' + fx(Math.hypot(sens[bad].x - (bad % 3 + 0.5) * w, sens[bad].y - (Math.floor(bad / 3) + 0.5) * h), 1) + ' ft, so the corner on the far side is more than ' + fx(R, 1) + ' ft away. Area ' + m12L[bad] + ' is the one that is not fully covered.',
      meta: { kind: kind, w: w, h: h, R: R, sens: sens.map(function (q) { return { x: q.x, y: q.y }; }) },
    });
  }
  // wire-mc
  return mc(r, {
    prompt: 'A classroom in the ' + bn + ' (an invented building) has four rows of luminaires parallel to a window wall that faces a clear sky. The owner wants daylight-responsive dimming. Which wiring and control layout fits?',
    right: 'Each row on its own circuit, with a photosensor that dims the rows nearest the window as daylight rises and the rows deep in the room left on the general circuit at full output',
    wrong: ['All four rows on one circuit with the photosensor over the back wall, because the back of the room is darkest',
      'Only the row farthest from the window on a dimming circuit, because that row has the longest run of wire',
      'Every row dimmed together to the same level by one photosensor on the window wall, because the sensor sees the daylight there'],
    hints: ['Daylight falls off quickly with distance from the window.', 'Dim only the luminaires that receive enough daylight to be dimmed, and let the others stay at full output.'],
    why: 'Daylight is strongest near the window and falls off quickly with distance, so the rows near the window can be dimmed while the rows deep in the room cannot; for that each row (or zone of rows) must be on its own circuit, controlled by a photosensor that sees the daylight in its zone. One circuit with the sensor over the back wall would dim all the rows together, so the window side would stay too bright or the back too dark; the farthest row receives almost no daylight, so dimming it saves little and darkens the back of the room; dimming every row together to the level the window side needs would leave the rear of the room under-lit.',
    meta: { kind: kind },
  });
};

// ---------- C12-11 Acoustics ----------
// finishes by surface (invented absorption coefficients to use in the problem)
const m12AbCeil = [['acoustic ceiling tile', 0.70], ['perforated metal pan ceiling', 0.60], ['slatted wood ceiling panels', 0.45]];
const m12AbCeilAny = m12AbCeil.concat([['painted gypsum board', 0.05], ['plaster', 0.04]]);
const m12AbFloor = [['carpet on pad', 0.30], ['wood floor', 0.08], ['concrete', 0.02], ['resilient tile', 0.03]];
const m12AbWall = [['painted gypsum board', 0.05], ['plaster', 0.04], ['wood paneling', 0.10], ['concrete', 0.02]];
const m12AbWallAny = m12AbWall.concat([['fabric wall panels', 0.80], ['heavy drapes', 0.55], ['slatted wood panels', 0.45]]);
function m12Db(ls) { return 10 * Math.log10(ls.reduce(function (s, l) { return s + Math.pow(10, l / 10); }, 0)); }
// the room drawn as a net: ceiling above the rear wall, the left and right walls beside it, the front wall at the far right, the floor below
function m12NetFig(W, D, H, ids) {
  const s = Math.min(540 / (2 * W + 2 * D), 330 / (2 * D + H)), ox = 56, oy = 40;
  const d = dw(640, 420, 'Room surfaces laid out flat (not to scale)');
  const rx = ox + D * s, ry = oy + D * s;
  d.shapes.push(sRect('srf-' + ids.ceiling, rx, oy, W * s, D * s, { weight: 2, label: ids.ceiling }));
  d.shapes.push(sRect('srf-' + ids.left, ox, ry, D * s, H * s, { weight: 2, label: ids.left }));
  d.shapes.push(sRect('srf-' + ids.rear, rx, ry, W * s, H * s, { weight: 2, label: ids.rear }));
  d.shapes.push(sRect('srf-' + ids.right, rx + W * s, ry, D * s, H * s, { weight: 2, label: ids.right }));
  d.shapes.push(sRect('srf-' + ids.front, rx + (W + D) * s, ry, W * s, H * s, { weight: 2, label: ids.front }));
  d.shapes.push(sRect('srf-' + ids.floor, rx, ry + H * s, W * s, D * s, { weight: 2, label: ids.floor }));
  d.shapes.push(sDim(rx, oy - 12, rx + W * s, oy - 12, ftin(W), 0));
  d.shapes.push(sDim(rx - 16, oy, rx - 16, oy + D * s, ftin(D), 0));
  d.shapes.push(sDim(ox - 16, ry, ox - 16, ry + H * s, ftin(H), 0));
  return d;
}

G['C12-11'] = function (r) {
  const kind = m12Kind(r, ['absorb-table', 'rt', 'add-tile', 'db-add', 'db-dist', 'nr', 'surface-hot', 'db-mc', 'rt-mc']);
  const bn = r.pick(m12Bld);
  const room = function () { const L = r.step(24, 60, 2), W = r.step(18, 40, 2), H = r.pick([9, 10, 12, 14]); return { L: L, W: W, H: H, V: L * W * H }; };
  if (kind === 'absorb-table' || kind === 'rt' || kind === 'rt-mc' || kind === 'add-tile') {
    const R0 = room(), fl = r.pick(m12AbFloor), ce = r.pick(m12AbCeil), wl = r.pick(m12AbWall);
    const Af = R0.L * R0.W, Aw = 2 * (R0.L + R0.W) * R0.H, Awin = r.step(60, 200, 20);
    const gl = ['glass', 0.12];
    const surf = [['Ceiling, ' + ce[0], Af, ce[1]], ['Floor, ' + fl[0], Af, fl[1]], ['Walls, ' + wl[0] + ' (net of the windows)', Aw - Awin, wl[1]], ['Windows, ' + gl[0], Awin, gl[1]]];
    const intro = 'A room in the ' + bn + ' (an invented building) is ' + R0.L + ' ft by ' + R0.W + ' ft with a ' + R0.H + ' ft ceiling, so its volume is ' + tnum(R0.V, 0) + ' ft³. Its surfaces are: ' + surf.map(function (q) { return q[0] + ', ' + tnum(q[1], 0) + ' ft², $\\alpha = ' + fx(q[2], 2) + '$'; }).join('; ') + '.';
    const A = surf.reduce(function (s, q) { return s + q[1] * q[2]; }, 0), rt = 0.049 * R0.V / A;
    const mk = { L: R0.L, W: R0.W, H: R0.H, surf: surf.map(function (q) { return { a: q[1], al: q[2] }; }) };
    if (kind === 'absorb-table') {
      const ab = surf.map(function (q) { return m12R(q[1] * q[2], 2); }), tot = m12R(ab.reduce(function (s, x) { return s + x; }, 0), 2), rtr = m12R(0.049 * R0.V / tot, 2);
      const rows = surf.map(function (q, i) { return [q[0], tnum(q[1], 0).replace(/\{,\}/g, ','), fx(q[2], 2), { v: ab[i], tol: 0.006 }]; });
      rows.push(['Total absorption (sabins)', '', '', { v: tot, tol: 0.006 }]);
      rows.push(['Reverberation time (s)', '', '', { v: rtr, tol: 0.006 }]);
      return tb({
        prompt: intro.replace(/\$\\alpha = /g, 'α = ').replace(/\$/g, '') + ' Fill in the absorption of each surface (area times α) to the nearest 0.01 sabin, the total as the sum of the rounded values, and the reverberation time from Sabine\'s formula, $RT = 0.049\\,V/A$ with $V$ in ft³ and $A$ in sabins, to the nearest 0.01 s.',
        header: ['Surface', 'Area (ft²)', 'α', 'Absorption (sabins)'], rows: rows,
        hints: ['Each surface absorbs its area times its coefficient.', 'Add the absorptions, then divide 0.049 times the volume by the total.'],
        why: surf.map(function (q, i) { return q[0].split(',')[0] + ': $' + tnum(q[1], 0) + ' \\times ' + fx(q[2], 2) + ' = ' + tnum(ab[i], 2) + '$ sabins'; }).join('; ') + '. The total is $' + tnum(tot, 2) + '$ sabins and $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(tot, 2) + ' = ' + fx(rtr, 2) + '$ s.',
        meta: { kind: kind, room: mk },
      });
    }
    if (kind === 'rt') {
      const extra = r.pick([0, 0, r.step(20, 120, 10)]);
      const A2 = A + extra, rt2 = 0.049 * R0.V / A2;
      return m12Num({
        prompt: intro + (extra ? ' The furniture and the people add ' + extra + ' sabins.' : '') + ' Using Sabine\'s formula $RT = 0.049\\,V/A$ with $V$ in ft³ and $A$ in sabins, find the reverberation time, in seconds, ' + m12Rnd(2, 's') + '.',
        v: rt2, d: 2, unit: 's',
        hints: ['Find each surface\'s absorption: its area times its coefficient.', 'Add them' + (extra ? ' and the sabins from furniture and people' : '') + ', then divide 0.049 times the volume by the total.'],
        why: 'The absorption of the surfaces is $' + surf.map(function (q) { return tnum(q[1], 0) + ' \\times ' + fx(q[2], 2); }).join(' + ') + ' = ' + tnum(A, 2) + '$ sabins' + (extra ? ', and with the furniture and people, $' + tnum(A2, 2) : ', so $A = ' + tnum(A, 2)) + '$ sabins. $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(A2, 2) + ' = ' + fx(rt2, 3) + '$ s, which is ' + fx(rt2, 2) + ' s.',
        meta: { kind: kind, room: mk, extra: extra },
      });
    }
    if (kind === 'rt-mc') {
      const e1 = 0.049 * R0.V / (A - surf[0][1] * surf[0][2]), e2 = 0.161 * R0.V / A, e3 = 0.049 * R0.V / (surf.reduce(function (s, q) { return s + q[2]; }, 0) / surf.length * surf.reduce(function (s, q) { return s + q[1]; }, 0));
      return m12Mc(r, {
        prompt: intro + ' What is the reverberation time by Sabine\'s formula $RT = 0.049\\,V/A$, in seconds, to the nearest 0.01 s?',
        right: m12R(rt, 2), wrong: [m12R(e1, 2), m12R(e2, 2), m12R(e3, 2)], fmt: function (v) { return fx(v, 2) + ' s'; },
        hints: ['The absorption $A$ is in sabins: area times coefficient, summed over the surfaces.', 'Check that the constant matches the units of the volume.'],
        why: 'The surfaces absorb $' + tnum(A, 2) + '$ sabins, so $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(A, 2) + ' = ' + fx(rt, 2) + '$ s. ' + fx(e1, 2) + ' s leaves the ceiling out of the absorption; ' + fx(e2, 2) + ' s uses 0.161, the constant for meters, with a volume in cubic feet; ' + fx(e3, 2) + ' s averages the four coefficients without weighting them by area.',
        meta: { kind: kind, room: mk },
      });
    }
    // add-tile: target RT; tile replaces the painted walls
    const paint = wl[1];
    const target = r.pick([0.6, 0.7, 0.8, 1.0, 1.2]), need = 0.049 * R0.V / target - A;
    const tileA = need / (0.7 - paint);
    if (need < 20 || tileA > 0.8 * (Aw - Awin) || tileA < 30) again();
    return m12Num({
      prompt: intro + ' The designer wants a reverberation time of ' + fx(target, 1) + ' s by Sabine\'s formula, $RT = 0.049\\,V/A$. Acoustic tile with $\\alpha = 0.70$ will replace part of the walls (' + wl[0] + ', $\\alpha = ' + fx(paint, 2) + '$). Find the area of wall to cover with tile, in ft², ' + m12Rnd(0, 'ft²') + '.',
      v: tileA, d: 0, rel: 0.005, unit: 'ft²',
      hints: ['Find the total absorption the target reverberation time requires, then the absorption that must be added.', 'Each square foot of tile in place of the wall adds $0.70 - \\alpha_{wall}$ sabins.'],
      why: 'The room has $A = ' + tnum(A, 2) + '$ sabins now. The target needs $A = 0.049 \\times ' + tnum(R0.V, 0) + '/' + fx(target, 1) + ' = ' + tnum(0.049 * R0.V / target, 2) + '$ sabins, so $' + fx(need, 2) + '$ sabins must be added. Each square foot of tile in place of the wall gains $0.70 - ' + fx(paint, 2) + ' = ' + fx(0.7 - paint, 2) + '$ sabins, so the area is $' + fx(need, 2) + '/' + fx(0.7 - paint, 2) + ' = ' + fx(tileA, 1) + '$ ft². Using $0.70$ alone for the gain would cover too little wall.',
      meta: { kind: kind, room: mk, target: target, paint: paint },
    });
  }
  if (kind === 'db-add' || kind === 'db-mc') {
    const same = r.rand() < 0.4, n = r.int(3, 4);
    let ls;
    if (same) { const L1 = r.step(55, 78, 1); ls = []; for (let i = 0; i < n; i++) ls.push(L1); }
    else { ls = []; const base = r.step(58, 78, 1); for (let i = 0; i < n; i++) ls.push(base - r.int(0, 8)); }
    const tot = m12Db(ls);
    const nw = n === 3 ? 'three' : 'four';
    const desc = same ? nw.charAt(0).toUpperCase() + nw.slice(1) + ' identical machines run in a workroom of the ' + bn + ' (an invented building); each alone gives ' + ls[0] + ' dB at the listener\'s position.' : 'In the ' + bn + ' (an invented building) ' + nw + ' sources are measured at a listener\'s position, each alone giving ' + m12Join(ls.map(function (l) { return l + ' dB'; })) + '.';
    if (kind === 'db-add') {
      return m12Num({
        prompt: desc + ' Find the combined sound level when all run together, using $L = 10\\log_{10}\\sum 10^{L_i/10}$, in dB, ' + m12Rnd(1, 'dB') + '.',
        v: tot, d: 1, unit: 'dB',
        hints: ['Levels in decibels cannot be added directly: convert each to $10^{L/10}$ first.', 'Add the converted values and take $10\\log_{10}$ of the sum.'],
        why: 'The terms $10^{L/10}$ are ' + ls.map(function (l) { return tnum(Math.pow(10, l / 10), 0); }).join(', ') + '. Their sum is $' + tnum(ls.reduce(function (s, l) { return s + Math.pow(10, l / 10); }, 0), 0) + '$ and $10\\log_{10}$ of it is ' + fx(tot, 2) + ' dB, or ' + fx(tot, 1) + ' dB. ' + (same ? 'For ' + nw + ' identical sources the level rises by $10\\log_{10} ' + n + ' = ' + fx(10 * Math.log10(n), 1) + '$ dB.' : 'The result is only a few decibels above the loudest source.'),
        meta: { kind: kind, ls: ls },
      });
    }
    const e1 = ls.reduce(function (s, l) { return s + l; }, 0), e2 = Math.max.apply(null, ls) + 3 * (n - 1), e3 = ls.reduce(function (s, l) { return s + l; }, 0) / n;
    return m12Mc(r, {
      prompt: desc + ' What is the combined level when all run together, to the nearest 0.1 dB?',
      right: m12R(tot, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' dB'; },
      hints: ['Decibels are logarithmic, so they do not add like ordinary numbers.', 'Convert each level to a power ratio, add, and convert back.'],
      why: 'Converting and summing gives ' + fx(tot, 1) + ' dB. ' + fx(e1, 1) + ' dB adds the decibel values arithmetically; ' + fx(e2, 1) + ' dB adds 3 dB for every extra source whatever its level; ' + fx(e3, 1) + ' dB averages the levels, which can never exceed the loudest source.',
      meta: { kind: kind, ls: ls },
    });
  }
  if (kind === 'db-dist') {
    const L1 = r.step(70, 92, 1), d1 = r.pick([5, 10, 20]), d2 = d1 * r.pick([2, 3, 4, 5, 8]);
    const L2 = L1 - 20 * Math.log10(d2 / d1), B = Math.round(L2) + r.int(-6, 6), tot = m12Db([L2, B]);
    if (L2 < 40 || B < 30) again();
    return m12Num({
      prompt: 'A rooftop unit at the ' + bn + ' (an invented building) makes ' + L1 + ' dB at ' + d1 + ' ft and behaves as a point source in the open, so its level falls by $20\\log_{10}(d_2/d_1)$ with distance. The neighboring property line is ' + d2 + ' ft from the unit, where the background sound alone is ' + B + ' dB. Find the combined level at the property line with the unit running, in dB, ' + m12Rnd(1, 'dB') + '.',
      v: tot, d: 1, rel: 0.001, unit: 'dB',
      hints: ['First find the unit\'s level at the property line from the distance change.', 'Then combine that level with the background level as decibels are combined: $10\\log_{10}(10^{L_1/10} + 10^{L_2/10})$.'],
      why: 'The level at ' + d2 + ' ft is $' + L1 + ' - 20\\log_{10}(' + d2 + '/' + d1 + ') = ' + L1 + ' - ' + fx(20 * Math.log10(d2 / d1), 1) + ' = ' + fx(L2, 1) + '$ dB. Combined with the ' + B + ' dB background: $10\\log_{10}(10^{' + fx(L2, 1) + '/10} + 10^{' + B + '/10}) = ' + fx(tot, 2) + '$ dB, or ' + fx(tot, 1) + ' dB. Adding the two levels arithmetically would give ' + fx(L2 + B, 1) + ' dB.',
      meta: { kind: kind, L1: L1, d1: d1, d2: d2, B: B },
    });
  }
  if (kind === 'nr') {
    const S = r.step(120, 300, 20), Sd = r.pick([20, 21, 24, 30]), TLw = r.step(40, 55, 1), TLd = r.step(20, 32, 1), A = r.step(150, 600, 50);
    const Sw = S - Sd, tc = 10 * Math.log10(S / (Sw * Math.pow(10, -TLw / 10) + Sd * Math.pow(10, -TLd / 10))), nr = tc - 10 * Math.log10(S / A);
    return m12Num({
      prompt: 'A ' + tnum(S, 0) + ' ft² partition between two rooms of the ' + bn + ' (an invented building) includes a ' + Sd + ' ft² door. The wall has a transmission loss of ' + TLw + ' dB and the door ' + TLd + ' dB. The receiving room has ' + A + ' sabins of absorption. First find the composite transmission loss, $TL = 10\\log_{10}\\left(S_{total}/\\sum S_i 10^{-TL_i/10}\\right)$, then the noise reduction $NR = TL - 10\\log_{10}(S/A)$ with $S$ the partition area. Find the noise reduction, in dB, ' + m12Rnd(1, 'dB') + '.',
      v: nr, d: 1, rel: 0.001, unit: 'dB',
      hints: ['Each part transmits an amount proportional to its area times $10^{-TL/10}$; add them and compare with the total area.', 'Then subtract $10\\log_{10}(S/A)$ for the receiving room\'s absorption.'],
      why: 'The wall transmits $' + tnum(Sw, 0) + ' \\times 10^{-' + TLw + '/10} = ' + fx(Sw * Math.pow(10, -TLw / 10) * 1000, 3) + ' \\times 10^{-3}$ and the door $' + Sd + ' \\times 10^{-' + TLd + '/10} = ' + fx(Sd * Math.pow(10, -TLd / 10) * 1000, 3) + ' \\times 10^{-3}$. The composite is $TL = 10\\log_{10}(' + tnum(S, 0) + '/' + fx((Sw * Math.pow(10, -TLw / 10) + Sd * Math.pow(10, -TLd / 10)) * 1000, 3) + ' \\times 10^{-3}) = ' + fx(tc, 2) + '$ dB. Then $NR = ' + fx(tc, 2) + ' - 10\\log_{10}(' + tnum(S, 0) + '/' + A + ') = ' + fx(nr, 2) + '$ dB. The door, though a small part of the area, sets the composite loss.',
      meta: { kind: kind, S: S, Sd: Sd, TLw: TLw, TLd: TLd, A: A },
    });
  }
  // surface-hot
  const W = r.step(24, 40, 2), D = r.step(20, 32, 2), H = r.step(9, 14, 1);
  const names = ['ceiling', 'floor', 'rear wall', 'left wall', 'right wall', 'front wall'], keys = ['ceiling', 'floor', 'rear', 'left', 'right', 'front'];
  const area = { ceiling: W * D, floor: W * D, rear: W * H, left: D * H, right: D * H, front: W * H };
  const lets = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F']), ids = {}, mats = {};
  keys.forEach(function (k, i) { ids[k] = lets[i]; mats[k] = r.pick(k === 'ceiling' ? m12AbCeilAny : k === 'floor' ? m12AbFloor : m12AbWallAny); });
  const val = keys.map(function (k) { return { k: k, v: area[k] * mats[k][1] }; }).sort(function (a, b) { return b.v - a.v; });
  if (val[0].v < 1.12 * val[1].v) again();
  const ord = keys.slice().sort(function (a, b) { return ids[a] < ids[b] ? -1 : 1; });
  return hot({
    prompt: 'The drawing lays out the six surfaces of a room in the ' + bn + ' (an invented building) flat: the ceiling above the rear wall, the left and right walls beside it, the front wall at the far right and the floor below. The room is ' + ftin(W) + ' wide, ' + ftin(D) + ' deep and ' + ftin(H) + ' high. The finishes and absorption coefficients are: ' +
      ord.map(function (k) { return ids[k] + ', the ' + names[keys.indexOf(k)] + ', ' + mats[k][0] + ' ($\\alpha = ' + fx(mats[k][1], 2) + '$)'; }).join('; ') + '. Click the surface that adds the most absorption to the room.',
    drawing: m12NetFig(W, D, H, ids), answer: ['srf-' + ids[val[0].k]],
    hints: ['Find the area of each surface from the room dimensions: the floor and ceiling are width times depth, the walls are a length times the height.', 'Multiply each area by its coefficient and compare the six products.'],
    why: ord.map(function (k) { return ids[k] + ' (' + names[keys.indexOf(k)] + '): $' + tnum(area[k], 0) + ' \\times ' + fx(mats[k][1], 2) + ' = ' + tnum(area[k] * mats[k][1], 1) + '$ sabins'; }).join('; ') + '. The largest is ' + ids[val[0].k] + ' (' + tnum(val[0].v, 1) + ' sabins). The largest surface is not necessarily the one that adds the most: the coefficient counts as much as the area.',
    meta: { kind: kind, W: W, D: D, H: H, ids: ids, alpha: keys.reduce(function (o, k) { o[k] = mats[k][1]; return o; }, {}) },
  });
};

// ---------- C12-12 Integrating systems ----------
// a vertical stack of layers (top to bottom), each {t: label, h: inches}; drawn with a minimum height so that thin layers read
function m12StackFig(items, title) {
  const d = dw(560, 380, title);
  const tot = items.reduce(function (s, x) { return s + x.h; }, 0);
  let hs = items.map(function (x) { return Math.max(22, x.h / tot * 290); });
  const sum = hs.reduce(function (s, x) { return s + x; }, 0);
  if (sum > 310) hs = hs.map(function (x) { return x * 310 / sum; });
  let y = 20;
  items.forEach(function (x, i) {
    d.shapes.push(sRect(null, 60, y, 190, hs[i], { weight: 2, fill: x.fill || 'none' }));
    d.shapes.push(sText(268, y + hs[i] / 2, x.t + ' ' + x.h + '″', {}));
    y += hs[i];
  });
  d.shapes.push(sText(60, 362, 'Heights in inches; layers not to scale', {}));
  return d;
}
// steel beam in elevation with a web opening and the duct through it, then clearance and luminaire (inches from the underside of the slab down)
function m12WebFig(bm, dd, co, c, hl) {
  const d = dw(560, 380, 'Steel beam with the duct through its web opening, from the underside of the slab down (not to scale)');
  const k = 270 / (bm + c + hl), hb = bm * k, ho = (dd + 2 * co) * k, hd = dd * k, y0 = 20, yo = y0 + (hb - ho) / 2;
  d.shapes.push(sRect(null, 60, y0, 190, hb, { weight: 2, fill: 'steel' }));
  d.shapes.push(sRect(null, 110, yo, 90, ho, { weight: 2, fill: 'white' }));
  d.shapes.push(sRect(null, 114, yo + (ho - hd) / 2, 82, hd, { weight: 2, fill: 'gypsum' }));
  d.shapes.push(sText(268, y0 + 14, 'Steel beam ' + bm + '″', {}));
  d.shapes.push(sText(268, yo + ho / 2 - 12, 'Web opening ' + (+(dd + 2 * co).toFixed(1)) + '″', {}));
  d.shapes.push(sText(268, yo + ho / 2 + 12, 'Supply duct ' + dd + '″', {}));
  const hc = Math.max(22, c * k), hh = Math.max(22, hl * k);
  d.shapes.push(sRect(null, 60, y0 + hb, 190, hc, { weight: 2 }));
  d.shapes.push(sText(268, y0 + hb + hc / 2, 'Clearance ' + c + '″', {}));
  d.shapes.push(sRect(null, 60, y0 + hb + hc, 190, hh, { weight: 2 }));
  d.shapes.push(sText(268, y0 + hb + hc + hh / 2, 'Recessed luminaire ' + hl + '″', {}));
  d.shapes.push(sText(60, 362, 'Heights in inches; layers not to scale', {}));
  return d;
}
function m12CorePlan(W, H, s, ox, oy, title) {
  const d = dw(640, 380, title);
  d.shapes.push(sRect(null, ox, oy, W * s, H * s, { weight: 3 }));
  for (let x = 10; x < W; x += 10) d.shapes.push(sLine(ox + x * s, oy, ox + x * s, oy + H * s, { weight: 1, dash: true }));
  for (let y = 10; y < H; y += 10) d.shapes.push(sLine(ox, oy + y * s, ox + W * s, oy + y * s, { weight: 1, dash: true }));
  for (let x = 0; x <= W; x += 10) d.shapes.push(sText(ox + x * s, oy + H * s + 16, x + '′', { anchor: 'middle', size: 11 }));
  for (let y = 0; y <= H; y += 10) d.shapes.push(sText(ox - 8, oy + y * s, y + '′', { anchor: 'end', size: 11 }));
  d.shapes.push(sNorth(ox + W * s + 34, oy + 40, 14));
  return d;
}

G['C12-12'] = function (r) {
  const kind = m12Kind(r, ['ff-table', 'shaft', 'shaft', 'plenum', 'plenum', 'shaft-hot', 'mech-hot', 'ff-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'ff-table' || kind === 'ff-mc') {
    const hl = r.step(4, 8, 1), c1 = r.step(1, 3, 1), dd = r.step(12, 24, 2), c2 = r.step(1, 3, 1), sl = r.step(6, 10, 1), bm = r.step(16, 30, 2), hc = r.pick([108, 114, 120, 126]);
    const cav = hl + c1 + dd + c2, str = sl + bm, ff = hc + cav + str;
    const txt = 'In a typical bay of the ' + bn + ' (an invented building) the ceiling cavity holds recessed luminaires ' + hl + ' in. deep under a supply duct ' + dd + ' in. deep, with ' + c1 + ' in. of clearance between the luminaires and the duct and ' + c2 + ' in. between the duct and the structure. The structure is a slab ' + sl + ' in. thick on beams that project ' + bm + ' in. below the slab, and the clear ceiling height is ' + ftin(hc / 12) + ' (' + hc + ' in.). The duct crosses under the beams, with the luminaires below it.';
    if (kind === 'ff-table') {
      return tb({
        prompt: txt + ' Complete the table: the ceiling cavity depth (luminaire, clearance, duct and clearance), the structure depth (slab plus beam), the floor-to-floor height in inches, and the floor-to-floor height in feet to the nearest 0.01 ft.',
        header: ['Item', 'Depth (in.)'],
        rows: [['Recessed luminaire', String(hl)], ['Clearance, luminaire to duct', String(c1)], ['Supply duct', String(dd)], ['Clearance, duct to structure', String(c2)], ['Ceiling cavity depth', { v: cav, tol: 0 }],
          ['Slab', String(sl)], ['Beam below the slab', String(bm)], ['Structure depth', { v: str, tol: 0 }], ['Clear ceiling height', String(hc)], ['Floor-to-floor height (in.)', { v: ff, tol: 0 }], ['Floor-to-floor height (ft)', { v: m12R(ff / 12, 2), tol: 0.006 }]],
        hints: ['Add the cavity items from the luminaires up to the structure, with both clearances.', 'Floor-to-floor is the clear height plus the cavity plus the structure; divide inches by 12 for feet.'],
        why: 'Cavity: $' + hl + ' + ' + c1 + ' + ' + dd + ' + ' + c2 + ' = ' + cav + '$ in. Structure: $' + sl + ' + ' + bm + ' = ' + str + '$ in. Floor-to-floor: $' + hc + ' + ' + cav + ' + ' + str + ' = ' + ff + '$ in., which is $' + ff + '/12 = ' + fx(ff / 12, 3) + '$ ft, or ' + fx(ff / 12, 2) + ' ft (' + ftin(ff / 12) + ').',
        meta: { kind: kind, hl: hl, c1: c1, dd: dd, c2: c2, sl: sl, bm: bm, hc: hc },
      });
    }
    const e1 = hc + hl + dd + str, e2 = hc + cav + sl, e3 = hc + Math.max(hl, dd) + c1 + c2 + str;
    return m12Mc(r, {
      prompt: txt + ' What floor-to-floor height does this bay need, in inches?', rel: 0.012,
      right: ff, wrong: [e1, e2, e3], fmt: function (v) { return v + ' in.'; },
      hints: ['Stack everything from the finished floor up to the underside of the floor above: clear height, cavity, structure.', 'The luminaires and the duct are one above the other here, so both depths and both clearances count.'],
      why: 'The cavity is $' + hl + ' + ' + c1 + ' + ' + dd + ' + ' + c2 + ' = ' + cav + '$ in. and the structure $' + sl + ' + ' + bm + ' = ' + str + '$ in., so $' + hc + ' + ' + cav + ' + ' + str + ' = ' + ff + '$ in. ' + e1 + ' in. leaves out the two clearances; ' + e2 + ' in. counts the slab but not the beams; ' + e3 + ' in. counts only the deeper of the luminaire and the duct, as if they were side by side, although the duct passes above the luminaires.',
      meta: { kind: kind, hl: hl, c1: c1, dd: dd, c2: c2, sl: sl, bm: bm, hc: hc },
    });
  }
  if (kind === 'shaft') {
    const nd = r.int(2, 3), names = r.shuffle(['supply', 'return', 'toilet exhaust', 'kitchen exhaust']).slice(0, nd), ds = [];
    for (let i = 0; i < nd; i++) ds.push({ n: names[i], q: r.step(2000, 14000, 500), v: r.pick([1200, 1500, 1800, 2000]) });
    const fac = r.pick([1.5, 1.8, 2.0]), a = ds.reduce(function (s, x) { return s + x.q / x.v; }, 0), sa = fac * a;
    return m12Num({
      prompt: 'A vertical shaft in the core of the ' + bn + ' (an invented building) carries these ducts: ' + ds.map(function (x) { return x.n + ' ' + tnum(x.q, 0) + ' cfm at ' + tnum(x.v, 0) + ' fpm'; }).join('; ') + '. For this problem the shaft\'s area must be ' + fx(fac, 1) + ' times the sum of the duct areas, to allow for insulation, access and the shaft wall. Using $A = \\text{cfm}/V$, find the shaft area, in ft², ' + m12Rnd(1, 'ft²') + '.',
      v: sa, d: 1, rel: 0.002, unit: 'ft²',
      hints: ['Find each duct\'s area from its airflow and velocity.', 'Add the duct areas and multiply by the shaft allowance.'],
      why: ds.map(function (x) { return x.n + ': $' + tnum(x.q, 0) + '/' + tnum(x.v, 0) + ' = ' + fx(x.q / x.v, 2) + '$ ft²'; }).join('; ') + '. The ducts total $' + fx(a, 2) + '$ ft², and the shaft is $' + fx(fac, 1) + ' \\times ' + fx(a, 2) + ' = ' + fx(sa, 2) + '$ ft², or ' + fx(sa, 1) + ' ft². Using the duct areas alone would leave no room for insulation or access.',
      meta: { kind: kind, ducts: ds.map(function (x) { return { q: x.q, v: x.v }; }), fac: fac },
    });
  }
  if (kind === 'plenum') {
    const through = r.rand() < 0.4, hl = r.step(4, 8, 1), dd = r.step(12, 24, 2), c = r.step(1, 3, 1), c2 = r.step(1, 3, 1), co = r.pick([1.5, 2, 3]);
    if (!through) {
      const bm = r.step(16, 30, 2), pl = bm + c + dd + c2 + hl;
      const items = [{ t: 'Beam below the slab', h: bm, fill: 'concrete' }, { t: 'Clearance', h: c }, { t: 'Supply duct', h: dd, fill: 'gypsum' }, { t: 'Clearance', h: c2 }, { t: 'Recessed luminaire', h: hl }];
      return m12Num({
        prompt: 'At one crossing in the ' + bn + ' (an invented building) a supply duct ' + dd + ' in. deep runs under a beam that projects ' + bm + ' in. below the slab. There is ' + c + ' in. of clearance between the beam and the duct and ' + c2 + ' in. between the duct and the recessed luminaires, which are ' + hl + ' in. deep. The ceiling plane is at the bottom of the luminaires. The figure stacks these from the underside of the slab down.' + fig(m12StackFig(items, 'Beam and duct crossing, from the underside of the slab down (not to scale)')) +
          'Find the plenum depth needed, from the underside of the slab to the ceiling plane, in inches, ' + m12Rnd(0, 'in.') + '.',
        v: pl, d: 0, unit: 'in.',
        hints: ['List what is stacked between the underside of the slab and the ceiling plane at the crossing.', 'Add the beam, both clearances, the duct and the luminaires.'],
        why: 'At the crossing the stack is the beam, a clearance, the duct, a clearance and the luminaires: $' + bm + ' + ' + c + ' + ' + dd + ' + ' + c2 + ' + ' + hl + ' = ' + pl + '$ in. Away from the beam the plenum could be shallower, but the crossing governs.',
        meta: { kind: kind, mode: 'under', bm: bm, c: c, dd: dd, c2: c2, hl: hl },
      });
    }
    const bm = r.step(24, 40, 2);
    if (dd + 2 * co > bm / 2) again();
    const pl = bm + c + hl;
    const fig2 = m12WebFig(bm, dd, co, c, hl);
    return m12Num({
      prompt: 'At one crossing in the ' + bn + ' (an invented building) the engineer lets a supply duct ' + dd + ' in. deep pass through an opening in the web of a steel beam that projects ' + bm + ' in. below the slab. For this problem an opening may be no deeper than half the beam depth and needs ' + fx(co, 1) + ' in. of clearance above and below the duct. Below the beam there is ' + c + ' in. of clearance to recessed luminaires ' + hl + ' in. deep, and the ceiling plane is at the bottom of the luminaires.' + fig(fig2) +
        'Find the plenum depth needed, from the underside of the slab to the ceiling plane, in inches, ' + m12Rnd(0, 'in.') + '.',
      v: pl, d: 0, unit: 'in.',
      hints: ['If the duct passes through the beam, it does not add to the depth under the beam.', 'The plenum is then the beam depth plus the clearance and the luminaires below it.'],
      why: 'The opening is $' + dd + ' + 2 \\times ' + fx(co, 1) + ' = ' + fx(dd + 2 * co, 1) + '$ in., within half the beam depth ($' + bm + '/2 = ' + bm / 2 + '$ in.), so the duct sits inside the beam. The plenum is $' + bm + ' + ' + c + ' + ' + hl + ' = ' + pl + '$ in. Stacking the duct under the beam instead would add its ' + dd + ' in. depth and two more clearances that this crossing does not need.',
      meta: { kind: kind, mode: 'through', bm: bm, c: c, dd: dd, hl: hl, co: co },
    });
  }
  if (kind === 'shaft-hot') {
    const W = 120, H = 60, s = 4.6, ox = 46, oy = 20;
    const cfg = m12Try(300, function () {
      const zs = [], sh = [], lets = r.shuffle(['A', 'B', 'C', 'D', 'E']);
      for (let i = 0; i < 4; i++) {
        const x = r.step(10, 110, 10), y = r.step(10, 50, 10);
        if (zs.some(function (q) { return Math.abs(q.x - x) + Math.abs(q.y - y) < 40; })) return null;
        zs.push({ x: x, y: y, id: i + 1 });
      }
      for (let i = 0; i < 5; i++) {
        const x = r.step(10, 110, 10), y = r.step(10, 50, 10);
        if (sh.some(function (q) { return Math.abs(q.x - x) < 20 && Math.abs(q.y - y) < 20; })) return null;
        sh.push({ x: x, y: y, id: lets[i] });
      }
      if (sh.some(function (q) { return zs.some(function (z) { return q.x + 6 > z.x - 1 && q.x - 6 < z.x + 15 && q.y + 5 > z.y - 6 && q.y - 5 < z.y + 2; }); })) return null;
      sh.forEach(function (q) { q.run = Math.max.apply(null, zs.map(function (z) { return Math.abs(z.x - q.x) + Math.abs(z.y - q.y); })); });
      const srt = sh.slice().sort(function (a, b) { return a.run - b.run; });
      if (srt[1].run - srt[0].run < 10) return null;
      return { zs: zs, sh: sh, srt: srt };
    });
    const zs = cfg.zs, sh = cfg.sh, srt = cfg.srt;
    const d = m12CorePlan(W, H, s, ox, oy, 'Floor plan: candidate shaft locations and the zones served (grid lines every 10 ft)');
    zs.forEach(function (z) { d.shapes.push(sCircle(null, ox + z.x * s, oy + z.y * s, 5, { fill: 'solid', weight: 1 })); d.shapes.push(sText(ox + z.x * s + (z.x > 80 ? -9 : 9), oy + z.y * s - 11, 'Zone ' + z.id, { anchor: z.x > 80 ? 'end' : 'start' })); });
    sh.forEach(function (q) { d.shapes.push(sRect('sh-' + q.id, ox + (q.x - 6) * s, oy + (q.y - 5) * s, 12 * s, 10 * s, { weight: 2, fill: 'white', label: q.id })); });
    const ord = sh.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    return hot({
      prompt: 'The plan shows a floor of the ' + bn + ' (an invented building) that is 120 ft by 60 ft, four zones that the air handling system must serve (the dots, measured at the center of each zone) and five possible locations for the vertical duct shaft (the lettered boxes, measured at their centers). The main duct runs from the shaft to a zone along orthogonal lines, so its length is the horizontal distance plus the vertical distance. Click the shaft location that gives the shortest main duct run to the farthest zone.',
      drawing: d, answer: ['sh-' + srt[0].id],
      hints: ['For each shaft location, find the duct run to each of the four zones: the horizontal distance plus the vertical distance.', 'Keep the longest run for each location, and choose the location whose longest run is smallest.'],
      why: 'The longest run from each location to a zone is ' + ord.map(function (q) { return q.id + ' ' + q.run + ' ft'; }).join(', ') + '. The smallest is ' + srt[0].run + ' ft at location ' + srt[0].id + '. The location nearest the middle of the floor is not always the best: what matters is the farthest zone from each location.',
      meta: { kind: kind, zones: zs.map(function (z) { return { x: z.x, y: z.y }; }), shafts: sh.map(function (q) { return { id: q.id, x: q.x, y: q.y }; }) },
    });
  }
  // mech-hot
  const Wb = 120, s = 4.6, ox = 40, oy = 24, areq = r.step(600, 1200, 100);
  const adj = function (a, b) {
    const ox2 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy2 = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    return (a.x1 === b.x0 || b.x1 === a.x0) && oy2 >= 10 || (a.y1 === b.y0 || b.y1 === a.y0) && ox2 >= 10;
  };
  const cfg = m12Try(400, function () {
    const hrs = [r.pick([20, 24, 28]), r.pick([20, 24, 28]), r.pick([20, 24, 28])], spaces = [];
    let y0 = 0, li = 0;
    const lets = r.shuffle(m12L.concat(['I', 'J', 'K']));
    for (let k = 0; k < 3; k++) {
      const n = r.int(2, 4), widths = [];
      let left = Wb / 10;
      for (let i = 0; i < n; i++) {
        const rem = n - i - 1;
        if (i < n - 1 && left - 2 * rem < 2) return null;
        const w = i === n - 1 ? left : r.int(2, left - 2 * rem);
        widths.push(w * 10); left -= w;
      }
      if (widths.some(function (w) { return w < 20; })) return null;
      let x = 0;
      widths.forEach(function (w) { spaces.push({ x0: x, x1: x + w, y0: y0, y1: y0 + hrs[k], id: lets[li++], q: r.rand() < 0.3, row: k }); x += w; });
      y0 += hrs[k];
    }
    const Hb = y0;
    spaces.forEach(function (a) {
      a.area = (a.x1 - a.x0) * (a.y1 - a.y0);
      a.ext = a.x0 === 0 || a.x1 === Wb || a.y0 === 0 || a.y1 === Hb;
      a.nq = spaces.some(function (b) { return b !== a && b.q && adj(a, b); });
      a.ok = a.area >= areq && a.ext && !a.nq && !a.q;
    });
    const okl = spaces.filter(function (a) { return a.ok; });
    if (okl.length !== 1 || spaces.length > 11) return null;
    if (spaces.some(function (a) { return Math.abs(a.area - areq) < 60; })) return null;
    return { spaces: spaces, okl: okl };
  });
  const spaces = cfg.spaces, okl = cfg.okl;
  const d = dw(640, 420, 'Floor plan: candidate spaces for the mechanical room (not to scale)');
  spaces.forEach(function (a) {
    d.shapes.push(sRect('sp-' + a.id, ox + a.x0 * s, oy + a.y0 * s, (a.x1 - a.x0) * s, (a.y1 - a.y0) * s, { weight: 3 }));
    d.shapes.push(sText(ox + a.x0 * s + 6, oy + a.y0 * s + 14, a.id, {}));
    d.shapes.push(sText(ox + (a.x0 + a.x1) / 2 * s, oy + (a.y0 + a.y1) / 2 * s + 6, (a.x1 - a.x0) + '′ × ' + (a.y1 - a.y0) + '′', { anchor: 'middle', size: 13 }));
    if (a.q) d.shapes.push(sText(ox + (a.x0 + a.x1) / 2 * s, oy + (a.y0 + a.y1) / 2 * s + 24, 'quiet', { anchor: 'middle', size: 13 }));
  });
  d.shapes.push(sNorth(ox + Wb * s + 26, oy + 20, 14));
  const ans = okl[0];
  const why = spaces.map(function (a) { return a.id + ': ' + fmtc(a.area, 0) + ' ft²' + (a.area >= areq ? '' : ' (too small)') + (a.ext ? '' : ', no exterior wall') + (a.q ? ', itself quiet' : '') + (a.nq ? ', shares a wall with a quiet space' : ''); }).join('; ');
  return hot({
    prompt: 'The plan shows the spaces of a floor of the ' + bn + ' (an invented building), each with its dimensions; spaces marked "quiet" are sensitive to noise. The mechanical room needs at least ' + tnum(areq, 0) + ' ft², must have an exterior wall for the outdoor-air louver, must not itself be a quiet space and must not share a wall of 10 ft or more with a quiet space. Click the space that meets all four conditions.',
    drawing: d, answer: ['sp-' + ans.id],
    hints: ['Find the area of each space from its dimensions, and note which ones touch the outside of the building.', 'Then remove any space that is quiet or shares a wall of 10 ft or more with a quiet space.'],
    why: 'Checking each space: ' + why + '. Only space ' + ans.id + ' meets the area, exterior wall and noise conditions.',
    meta: { kind: kind, areq: areq, W: Wb, spaces: spaces.map(function (a) { return { id: a.id, x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, q: a.q }; }) },
  });
};

// ---------- safety net: TeX thousands separators belong inside math only; in plain text they become ordinary commas ----------
function m12Plain(t) {
  if (typeof t !== 'string' || t.indexOf('{,}') < 0) return t;
  let out = '', math = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '\\' && t[i + 1] === '$') { out += '\\$'; i++; continue; }
    if (ch === '$') { math = !math; out += ch; continue; }
    if (!math && t.substr(i, 3) === '{,}') { out += ','; i += 2; continue; }
    out += ch;
  }
  return out;
}
Object.keys(G).filter(function (k) { return k.indexOf('C12-') === 0; }).forEach(function (k) {
  const f = G[k];
  G[k] = function (r) {
    const it = f(r);
    it.prompt = m12Plain(it.prompt); it.solution = m12Plain(it.solution);
    if (it.hints) it.hints = it.hints.map(m12Plain);
    if (it.choices) it.choices = it.choices.map(m12Plain);
    return it;
  };
});

  // ===== Codes, life safety and accessibility (C14): helpers (every top-level name starts with k14) =====
  const k14Up = function (x) { return Math.ceil(x - 1e-9); };
  const k14Dn = function (x) { return Math.floor(x + 1e-9); };
  const k14LET = 'ABCDEFGH';
  // a markdown table for a prompt: header (array) and rows (arrays of text)
  function k14Md(header, rows) {
    return '| ' + header.join(' | ') + ' |\n|' + header.map(function () { return '---'; }).join('|') + '|\n' +
      rows.map(function (q) { return '| ' + q.join(' | ') + ' |'; }).join('\n') + '\n';
  }
  // a calendar date from a day number (day 0 is January 1 of an invented year)
  function k14Date(n) {
    const d = new Date(Date.UTC(2022, 0, 1) + n * 86400000);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }
  // hours as text: 2 h, 1.5 h
  const k14Hrs = function (h) { return String(h) + ' h'; };
  const k14Dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const k14Take = function (r, arr, n) { return r.shuffle(arr).slice(0, n); };
  // a multiple-choice item from the right text and three {t, why} wrong texts; the solution names each by its content
  function k14Mc(r, o) {
    const wr = o.wrong.map(function (w) { return w.t; });
    return mc(r, { prompt: o.prompt, right: o.right, wrong: wr, hints: o.hints, meta: o.meta,
      why: o.why + ' ' + o.wrong.map(function (w) { return '\u201c' + w.t.replace(/[.]$/, '') + '\u201d is wrong: ' + w.why; }).join(' ') });
  }
  // a list in words: 'a', 'a and b', 'a, b and c'
  const k14And = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  const k14Proj = ['Harbor Street Library', 'Cedar Flats Housing', 'the Maple Street clinic', 'the Riverside fire station', 'Juniper Court Apartments', 'the Lakeview Community Center', 'the Stone Bridge Office Building'];
  // a tight bounding check for text of a plan: nothing

  // ===== C14-01: model codes, adoption and enforcement =====
  const k14Roles = [
    { stem: 'Which statement correctly describes the building official?',
      right: 'The building official is appointed by the jurisdiction to administer and enforce the adopted code: reviewing plans, issuing permits, inspecting the work and issuing the certificate of occupancy.',
      wrong: [
        { t: 'The building official is the owner\u2019s agent, who certifies on the owner\u2019s behalf that the design complies with the code.', why: 'the building official represents the jurisdiction and the public, not the owner or the design team.' },
        { t: 'The building official writes the model code and publishes each new edition.', why: 'standards organizations write and publish model codes; the building official enforces the code the jurisdiction adopted.' },
        { t: 'The building official controls the contractor\u2019s means and methods and is responsible for safety on the construction site.', why: 'the contractor controls means, methods and site safety; the building official inspects for compliance with the code.' },
        { t: 'The building official may waive any adopted requirement for a project when the owner asks.', why: 'a modification is limited to an alternative that the official finds provides equivalent safety, or to the jurisdiction\u2019s formal relief process.' }] },
    { stem: 'Which statement correctly describes the authority having jurisdiction (AHJ)?',
      right: 'The AHJ is the organization, office or individual that has legal responsibility for enforcing a requirement, for example the building official for the building code or the fire marshal for the fire code.',
      wrong: [
        { t: 'The AHJ is the design professional of record, who has authority over the design and the code analysis.', why: 'the design professional of record is responsible for the design, but does not enforce the code on the jurisdiction\u2019s behalf.' },
        { t: 'The AHJ is the organization that publishes the model code and rules on its meaning for every jurisdiction.', why: 'a model code\u2019s publisher has no enforcement authority; the jurisdiction that adopted the code does.' },
        { t: 'The AHJ is always the building official, because the building department enforces every code that applies to a building.', why: 'other officials, such as the fire marshal, the health department or the zoning administrator, are the AHJ for their own codes.' },
        { t: 'The AHJ is the project\u2019s general contractor, who decides which provisions of the code apply to the work.', why: 'the contractor must follow the code and does not enforce it or decide which provisions apply.' }] },
    { stem: 'Which statement correctly describes the design professional of record?',
      right: 'The licensed architect or engineer who prepares, or supervises the preparation of, the construction documents and is responsible for the design\u2019s compliance with the adopted codes.',
      wrong: [
        { t: 'The building official, whose review moves responsibility for code compliance from the designer to the jurisdiction.', why: 'plan review checks the documents but does not relieve the designer of responsibility for the design.' },
        { t: 'The contractor, who must correct any code deficiency in the design at no cost to the owner.', why: 'the contractor builds from the documents; responsibility for the design stays with the design professional of record.' },
        { t: 'The owner\u2019s representative, who signs the permit application as the person responsible for the design.', why: 'an owner\u2019s representative manages the owner\u2019s interests and does not take responsibility for the design.' },
        { t: 'A code consultant, who takes over all code responsibility as soon as one is hired.', why: 'a consultant advises; the design professional of record remains responsible for the design.' }] },
    { stem: 'Who issues the certificate of occupancy?',
      right: 'The building official, after the final inspection shows that the work complies with the permit and the adopted code.',
      wrong: [
        { t: 'The architect, when the architect certifies substantial completion.', why: 'substantial completion is a contract milestone; only the jurisdiction can authorize occupancy.' },
        { t: 'The contractor, when the last item on the punch list is finished.', why: 'finishing the punch list is a contract matter and does not authorize occupancy.' },
        { t: 'The owner, after making the final payment.', why: 'payment does not make a building legal to occupy; the building official\u2019s certificate does.' }] },
    { stem: 'A plan reviewer\u2019s comment conflicts with the architect\u2019s reading of the code. What is the best first step?',
      right: 'Ask the plan reviewer for the code section and intent behind the comment and, if the disagreement remains, take it to the building official for a written interpretation or use the jurisdiction\u2019s appeal process.',
      wrong: [
        { t: 'Ignore the comment, because the architect\u2019s seal makes the architect\u2019s reading final.', why: 'a seal states the designer\u2019s responsibility; it does not override the official who enforces the code.' },
        { t: 'Build as drawn and settle the question at the final inspection.', why: 'a disagreement left to the end can force costly rework or delay the certificate of occupancy.' },
        { t: 'Ask the contractor to choose the reading that costs less.', why: 'the contractor does not interpret the code, and cost does not decide a life-safety question.' }] },
    { stem: 'Which statement about the 2010 ADA Standards and the building permit is correct?',
      right: 'A building permit and a certificate of occupancy do not establish compliance with the 2010 ADA Standards, which are enforced under federal civil rights law.',
      wrong: [
        { t: 'A certificate of occupancy certifies that the building complies with the 2010 ADA Standards.', why: 'the building department enforces the adopted building code, and passing its review does not settle ADA compliance.' },
        { t: 'The 2010 ADA Standards apply only where the local building code has adopted them.', why: 'the ADA is federal law and applies whether or not the local code adopts it.' },
        { t: 'The building official enforces the ADA Standards through the permit, so the designer can rely on that review alone.', why: 'enforcement of the ADA is through civil rights law, so the designer must also check the Standards.' }] },
    { stem: 'A new edition of a model code is published. What makes it binding on a project?',
      right: 'Adoption by the jurisdiction\u2019s legislative body, which names the edition and any amendments; the project follows the code in force on the date the jurisdiction sets.',
      wrong: [
        { t: 'Publication of the edition by the standards organization.', why: 'a model code is only a document until a legislative body adopts it.' },
        { t: 'The architect\u2019s choice to design to the newest edition.', why: 'the designer works from the adopted edition and its amendments, not from the newest model code.' },
        { t: 'Approval of the permit application by the building official.', why: 'the official enforces the code already adopted and cannot adopt an edition by approving an application.' }] },
    { stem: 'Which statement about a local amendment to a model code is correct?',
      right: 'A local amendment adds to, deletes or changes the model code\u2019s text for that jurisdiction, so the designer works from the model code as adopted and amended.',
      wrong: [
        { t: 'A local amendment also applies in neighboring jurisdictions that adopted the same edition.', why: 'an amendment is local law and binds only the adopting jurisdiction.' },
        { t: 'A local amendment is advisory unless the project\u2019s architect chooses to follow it.', why: 'adopted amendments are part of the law, and the architect has no option to ignore them.' },
        { t: 'A local amendment may lower a requirement only on the owner\u2019s written request.', why: 'amendments are made by the adopting body for the whole jurisdiction, not at an owner\u2019s request.' }] }
  ];

  G['C14-01'] = function (r) {
    const kind = r.pick(['edition', 'timeline', 'roles', 'fee']);
    const proj = r.pick(k14Proj);
    if (kind === 'edition') {
      const ed1 = r.pick([2018, 2021]), ed2 = ed1 + 3;
      const d1 = r.int(0, 200), d2 = d1 + r.int(120, 300), d3 = d2 + r.int(150, 400);
      const regime = function (d) { return d < d2 ? [ed1, 1] : d < d3 ? [ed1, 2] : [ed2, 3]; };
      const lab = function (x) { return x[1] === 0 ? 'the ' + x[0] + ' edition without local amendments' : 'the ' + x[0] + ' edition with local Amendment Set ' + x[1]; };
      const B = r.pick([d2, d3]), trap = r.pick(['late', 'early', 'none']);
      let s, c, g;
      if (trap === 'late') { c = B + r.int(3, 25); s = B - r.int(2, 20); g = c + r.int(20, 60); }
      else if (trap === 'early') { c = B - r.int(3, 25); s = c - r.int(5, 30); g = B + r.int(3, 40); }
      else { c = r.int(d1 + 40, d3 + 250); s = c - r.int(3, 20); g = c + r.int(20, 60); if ([d2, d3].some(function (b) { return b >= s - 2 && b <= g + 2; })) again(); }
      if (s < d1) again();
      const right = regime(c);
      const cands = [[regime(s), 'the code in force on the date of the first submission (' + k14Date(s) + '), but an incomplete application does not fix the code'],
        [regime(g), 'the code in force on the date the permit was issued (' + k14Date(g) + '), but the county\u2019s rule looks to the date the application was deemed complete'],
        [[ed2, 0], 'the newest model code edition without local amendments, but a published edition is not law until adopted, and the county\u2019s amendments apply with it'],
        [[ed1, 1], 'the county\u2019s original adoption (Ordinance A with Amendment Set 1), which a later ordinance had already replaced when the application was deemed complete'],
        [[ed2, 2], 'a mix of the newest edition with the old amendment set; each amendment set goes with the edition it amends'],
        [[ed1, 3], 'a mix of the older edition with the newer amendment set; each amendment set goes with the edition it amends']];
      const seen = {}; seen[lab(right)] = 1;
      const wr = [];
      cands.forEach(function (q) { const t = lab(q[0]); if (!seen[t]) { seen[t] = 1; wr.push({ t: t, why: 'it is ' + q[1] + '.' }); } });
      if (wr.length < 3) again();
      const first = wr.slice(0, 2).filter(function (w, i) { return i < 2 && (w.why.indexOf('first submission') > 0 || w.why.indexOf('permit was issued') > 0); });
      const pick = first.concat(r.shuffle(wr.filter(function (w) { return first.indexOf(w) < 0; }))).slice(0, 3);
      const ord = ['A', 'B', 'C'];
      return k14Mc(r, {
        prompt: 'Marlow County (an invented jurisdiction) adopts the model International Building Code by ordinance. Ordinance A, effective ' + k14Date(d1) + ', adopted the ' + ed1 +
          ' edition with local Amendment Set 1. Ordinance B, effective ' + k14Date(d2) + ', replaced Amendment Set 1 with Amendment Set 2 and kept the ' + ed1 +
          ' edition. Ordinance C, effective ' + k14Date(d3) + ', adopted the ' + ed2 + ' edition together with Amendment Set 3.\n\nFor ' + proj + ', the design team submitted a permit application on ' + k14Date(s) +
          '. The department found it incomplete and received the last missing item on ' + k14Date(c) + '. The permit was issued on ' + k14Date(g) +
          '. By the county\u2019s rule, the code in force on the date an application is deemed complete governs the project, and an application is deemed complete on the day the last missing item arrives. Which code governs the design?',
        right: lab(right), wrong: pick,
        hints: ['Find the one date the county\u2019s rule uses, then see which ordinance was in force on that date.', 'Put the three effective dates on a line and place the date the application was deemed complete between them.'],
        why: 'The rule uses the date the application was deemed complete, ' + k14Date(c) + '. That date falls after Ordinance ' + ord[right[1] - 1] + ' took effect' + (right[1] < 3 ? ' and before the next ordinance' : '') + ', so ' + lab(right) + ' is in force and governs.',
        meta: { kind: kind, ed1: ed1, d1: d1, d2: d2, d3: d3, s: s, c: c, g: g, right: lab(right) } });
    }
    if (kind === 'timeline') {
      const n = r.int(2, 4), R1 = r.pick([10, 15, 20]), R2 = r.pick([5, 8, 10]), A = r.int(5, 12), C0 = r.pick([2, 3, 5]), I = r.int(2, 5);
      const cal = r.rand() < 0.5;
      const wk = C0 + R1 + (n - 1) * (A + R2) + I;
      const ans = cal ? roundTo(wk * 7 / 5, 0) : wk;
      return num({
        prompt: 'The Eastbrook Building Department (an invented office) reviews the permit application for ' + proj + ' as follows. A completeness check takes ' + C0 + ' working days, and then the first plan review takes ' + R1 +
          ' working days. If the plans are not approved, the department issues comments; the design team needs ' + A + ' working days to respond, and each re-review of a resubmittal takes ' + R2 +
          ' working days. This project is approved on review number ' + n + ' (so it is resubmitted ' + (n - 1) + (n === 2 ? ' time' : ' times') + '), and the permit is issued ' + I +
          ' working days after approval. All of these durations run one after another, and the design team\u2019s response time counts toward the total.\n\nFrom the day the application is received to the day the permit is issued, how many ' +
          (cal ? 'calendar days pass if every 5 working days equal 7 calendar days? Round to the nearest whole day.' : 'working days pass? Give your answer to the nearest whole working day.'),
        answer: ans, tol: '0', unit: cal ? 'calendar days' : 'working days',
        hints: ['List every step in order: the check, the first review, then a response and a re-review for each resubmittal, then the issuance.', 'There are ' + (n - 1) + ' response and re-review pairs, so add ' + (n - 1) + ' \u00d7 (response + re-review) to the check, the first review and the issuance.' + (cal ? ' Convert to calendar days at the end.' : '')],
        why: 'Working days: ' + C0 + ' (check) + ' + R1 + ' (first review) + ' + (n - 1) + '(' + A + ' + ' + R2 + ') (' + (n - 1) + (n === 2 ? ' resubmittal' : ' resubmittals') + ') + ' + I + ' (issuance) = ' + wk + '.' +
          (cal ? ' At 7 calendar days per 5 working days, ' + wk + ' \u00d7 7/5 = ' + fx(wk * 1.4, 1) + ', which is ' + ans + ' calendar days.' : ' The permit is issued ' + wk + ' working days after receipt.'),
        meta: { kind: kind, n: n, R1: R1, R2: R2, A: A, C0: C0, I: I, cal: cal } });
    }
    if (kind === 'roles') {
      const q = r.pick(k14Roles);
      const wr = k14Take(r, q.wrong, 3);
      return k14Mc(r, { prompt: q.stem + ' (Choose the one best answer.)', right: q.right, wrong: wr,
        hints: ['Ask whose interests and legal authority each statement describes: the public\u2019s, the owner\u2019s, the designer\u2019s or the contractor\u2019s.', 'Eliminate the statements that give one party a power that the code or the contracts give to another.'],
        why: 'The correct statement is: ' + q.right,
        meta: { kind: kind, stem: q.stem } });
    }
    // fee: a permit fee schedule with tiers, a plan review percentage and extra review cycles
    const V = r.int(1500, 9400) * 500 + 0, F1 = r.pick([3250, 4100, 4750, 5400]), r1 = r.pick([5.5, 6, 6.5, 7.25]), r2 = r.pick([4, 4.5, 5]);
    const n = r.int(2, 5), fr = r.pick([250, 300, 350, 400, 450]);
    const u1 = k14Up((Math.min(V, 2000000) - 500000) / 1000), u2 = V > 2000000 ? k14Up((V - 2000000) / 1000) : 0;
    if (V <= 600000) again();
    const permit = F1 + u1 * r1 + u2 * r2, review = 0.6 * permit, extra = Math.max(0, n - 2) * fr, tot = permit + review + extra;
    return num({
      prompt: 'The Eastbrook Building Department (an invented office) publishes this fee schedule. Permit fee: ' + usd(F1, 0) + ' for the first ' + usd(500000, 0) + ' of construction valuation, plus ' + usd(r1) +
        ' for each additional ' + usd(1000, 0) + ' (or fraction of ' + usd(1000, 0) + ') from ' + usd(500000, 0) + ' to ' + usd(2000000, 0) + ', plus ' + usd(r2) + ' for each additional ' + usd(1000, 0) +
        ' (or fraction) above ' + usd(2000000, 0) + '. Plan review fee: 60% of the permit fee. Each review cycle after the second costs ' + usd(fr, 0) + '.\n\n' +
        proj.charAt(0).toUpperCase() + proj.slice(1) + ' has a construction valuation of ' + usd(V, 0) + ' and needs ' + n + ' review cycles. Find the total of the permit fee, the plan review fee and the extra review charges. Give your answer to the nearest dollar.',
      answer: roundTo(tot, 0), tol: '0.5', unit: 'dollars',
      hints: ['Split the valuation into the first ' + usd(500000, 0) + ', the part up to ' + usd(2000000, 0) + ' and any part above, and count each part in thousands, rounding a fraction of a thousand up.', 'Add the three tiers to get the permit fee, then take 60% of it for plan review and add ' + (n > 2 ? (n - 2) + ' extra review ' + (n - 2 === 1 ? 'cycle' : 'cycles') : 'no extra review charge') + '.'],
      why: 'The part from ' + usd(500000, 0) + ' to ' + usd(Math.min(V, 2000000), 0) + ' is ' + fmtc(u1, 0) + ' thousands (rounded up), so it costs ' + fmtc(u1, 0) + ' \u00d7 ' + usd(r1) + ' = ' + usd(u1 * r1) + '.' +
        (u2 ? ' The part above ' + usd(2000000, 0) + ' is ' + fmtc(u2, 0) + ' thousands, which cost ' + usd(u2 * r2) + '.' : ' Nothing is above ' + usd(2000000, 0) + '.') +
        ' The permit fee is ' + usd(F1, 0) + ' + ' + usd(u1 * r1) + (u2 ? ' + ' + usd(u2 * r2) : '') + ' = ' + usd(permit) + '. Plan review is 60% of that, ' + usd(review) + '. Extra cycles: ' + Math.max(0, n - 2) + ' \u00d7 ' + usd(fr, 0) + ' = ' + usd(extra, 0) +
        '. Total ' + usd(tot) + ', or ' + usd(roundTo(tot, 0), 0) + ' to the nearest dollar.',
      meta: { kind: kind, V: V, F1: F1, r1: r1, r2: r2, n: n, fr: fr } });
  };

  // ===== C14-02: occupancy classification =====
  const k14Rules2 = '- Group A (Assembly): a space where 50 or more people gather for dining, drinking, worship, meetings or entertainment.\n' +
    '- Group B (Business): offices, banks, outpatient clinics where patients go home the same day, and professional services; also a dining or meeting space for fewer than 50 people.\n' +
    '- Group E (Educational): instruction of 6 or more people, through grade 12, for more than 12 hours per week (instruction of fewer people or for fewer hours is Group B).\n' +
    '- Group F (Factory): making, assembling or repairing products.\n' +
    '- Group M (Mercantile): display and sale of goods to the public.\n' +
    '- Group S (Storage): storage of goods, including a warehouse that does not display or sell goods to the public.\n' +
    '- Group R: R-1 for sleeping units rented for stays of fewer than 30 days; R-2 for three or more dwelling units rented for stays of 30 days or longer; R-3 for one or two dwelling units.\n';
  const k14GN = { A: 'Group A (Assembly)', B: 'Group B (Business)', E: 'Group E (Educational)', F: 'Group F (Factory)', M: 'Group M (Mercantile)', S: 'Group S (Storage)', 'R-1': 'Group R-1 (transient residential)', 'R-2': 'Group R-2 (apartments)', 'R-3': 'Group R-3 (one or two dwellings)' };
  // one scenario for each family: the description, the right group, and three wrong groups with the error behind each
  function k14Use(r, fam) {
    if (fam === 'dining') {
      const N = r.pick([24, 32, 38, 44, 46, 54, 62, 78, 96, 120, 150]), big = N >= 50;
      return { desc: 'a dining room that will hold ' + N + ' people at tables', right: big ? 'A' : 'B', m: { N: N }, ok: big ? 'a dining space for ' + N + ' people, which is 50 or more, is assembly' : 'a dining space for ' + N + ' people, which is fewer than 50, is business',
        wrong: [[big ? 'B' : 'A', big ? 'read the threshold the wrong way: ' + N + ' people is 50 or more, so the space is assembly' : 'read the threshold the wrong way: ' + N + ' people is fewer than 50, so the space is business'], ['M', 'treated the sale of meals as the sale of goods to the public'], ['S', 'classified the space by the food stored in its kitchen']] };
    }
    if (fam === 'school') {
      const N = r.pick([3, 4, 5, 8, 10, 14, 18]), H = r.pick([4, 6, 9, 15, 20, 28]), isE = N >= 6 && H > 12;
      return { desc: 'a tutoring center that gives lessons in grades 3 to 8 to ' + N + ' students for ' + H + ' hours per week', right: isE ? 'E' : 'B', m: { N: N, H: H },
      ok: isE ? 'instruction of ' + N + ' students (6 or more) for ' + H + ' hours per week (more than 12) through grade 12 is educational' : (N < 6 ? 'instruction of only ' + N + ' students is fewer than the 6 that Group E needs, so it is business' : 'instruction for ' + H + ' hours per week is not more than 12, so it is business'),
        wrong: [[isE ? 'B' : 'E', isE ? 'applied the exception for fewer people or fewer hours, but ' + N + ' students for ' + H + ' hours meets both thresholds' : 'chose Group E although ' + (N < 6 ? N + ' students is fewer than the 6 that the rule needs' : H + ' hours per week is not more than 12')], ['A', 'treated a classroom as a place of assembly'], ['M', 'treated paid lessons as sales to the public']] };
    }
    if (fam === 'lodging') {
      const U = r.pick([1, 2, 3, 6, 10, 24]), stay = r.pick(['2 nights', '1 week', '12 months', '6 months', '3 nights']), tr = stay === '2 nights' || stay === '1 week' || stay === '3 nights';
      const right = tr ? 'R-1' : U >= 3 ? 'R-2' : 'R-3';
      const pool = ['R-1', 'R-2', 'R-3', 'B'].filter(function (g) { return g !== right; });
      const why = { 'R-1': 'used the transient group although the stays are 30 days or longer', 'R-2': 'counted the building as apartments although ' + (tr ? 'the stays are under 30 days' : 'it has fewer than three units'), 'R-3': 'used the one- or two-dwelling group although ' + (tr ? 'the stays are under 30 days' : 'there are three or more units'), B: 'classified it as offices and ignored that people sleep there' };
      return { desc: 'a building with ' + U + ' ' + (U === 1 ? 'unit' : 'units') + ' where people sleep, rented for typical stays of ' + stay, right: right, m: { U: U, stay: stay },
        ok: tr ? 'sleeping units rented for stays of ' + stay + ' (fewer than 30 days) are transient residential' : (U >= 3 ? U + ' dwelling units rented for stays of 30 days or longer are apartments' : 'one or two dwelling units rented for stays of 30 days or longer are a one- or two-dwelling building'),
        wrong: pool.map(function (g) { return [g, why[g]]; }) };
    }
    if (fam === 'store') {
      const pub = r.rand() < 0.5;
      return { desc: pub ? 'a building-supply business with a showroom floor where the public picks out and buys tile and fixtures' : 'a building-supply business that keeps tile and fixtures on racks and ships orders that customers place by phone, with no sales floor and no display',
        right: pub ? 'M' : 'S', m: { pub: pub }, ok: pub ? 'goods displayed and sold to the public on a sales floor are mercantile' : 'goods kept on racks and shipped, with no display or sales floor, are storage', wrong: [[pub ? 'S' : 'M', pub ? 'looked only at the racks and ignored the public sales floor' : 'treated any sale of goods as mercantile although the goods are not displayed or sold on a sales floor'], ['F', 'confused handling products with making them'], ['B', 'classified it by its sales office']] };
    }
    const mk = r.rand() < 0.5;
    return { desc: mk ? 'a shop where ' + r.pick([6, 9, 12]) + ' workers assemble and repair cabinets from purchased parts' : 'an office where ' + r.pick([6, 9, 12]) + ' designers draw cabinets on computers', right: mk ? 'F' : 'B', m: { mk: mk }, ok: mk ? 'assembling and repairing products is factory use' : 'drawing designs on computers is professional office work, which is business',
      wrong: [[mk ? 'B' : 'F', mk ? 'treated the shop as an office although products are assembled and repaired there' : 'confused designing products with making them'], [mk ? 'S' : 'M', mk ? 'treated the parts on hand as the main use' : 'treated the cabinets that are designed as goods sold to the public'], ['A', 'treated the workers as a gathering of people']] };
  }
  const k14Pieces = [['A', 'banquet room for N people', function (r) { return r.pick([60, 80, 120, 180]); }], ['B', 'dental clinic where patients go home the same day', null], ['B', 'insurance office', null], ['B', 'meeting room for N people', function (r) { return r.pick([20, 30, 40]); }],
    ['E', 'classroom for 24 children in grades 1 to 6, used 25 hours per week', null], ['F', 'workshop where staff assemble and repair furniture', null], ['M', 'gift shop with a public sales floor', null], ['S', 'storage room for goods that are not sold to the public', null],
    ['R-1', 'guest rooms rented by the night', null], ['R-2', '12 apartments rented on 12-month leases', null]];

  G['C14-02'] = function (r) {
    const kind = r.pick(['classify', 'classify', 'accessory', 'accessory', 'mixed', 'hot']);
    if (kind === 'classify') {
      const fam = r.pick(['dining', 'school', 'lodging', 'store', 'shop']), u = k14Use(r, fam);
      const wr = k14Take(r, u.wrong, 3).map(function (w) { return { t: k14GN[w[0]], why: 'it ' + w[1] + '.' }; });
      return k14Mc(r, {
        prompt: 'Use only these simplified rules (adapted for this problem; the adopted code governs real projects) to classify the main use of the space described.\n\n' + k14Rules2 + '\nThe space is ' + u.desc + '. Which occupancy group applies?',
        right: k14GN[u.right], wrong: wr,
        hints: ['Find the rule that names the activity first, then test its threshold (the number of people, the hours or the length of stay).', 'Check the number in the description against the threshold in the rule, and note which side of it the space falls on.'],
        why: 'The rules put this use in ' + k14GN[u.right] + ': ' + u.ok + '. The tempting alternatives each carry an error:',
        meta: { kind: kind, fam: fam, m: u.m, right: u.right } });
    }
    if (kind === 'accessory') {
      const a1 = r.step(60, 140, 10), b1 = r.step(70, 110, 10), a2 = r.step(20, 60, 10), b2 = r.step(20, 50, 10);
      const A = a1 * b1 + a2 * b2, lim = 0.10 * A;
      const use = r.pick([['training room', 'A'], ['storage room', 'S'], ['gift counter area', 'M']]);
      const rm = Math.round(lim * r.step(0.5, 1.4, 0.1) / 10) * 10;
      if (Math.abs(rm - lim) < 30) again();
      const askMax = r.rand() < 0.5;
      const ans = askMax ? lim : Math.abs(rm - lim);
      const over = rm > lim;
      return num({
        prompt: 'One story of an office building (Group B) is L-shaped: a main wing ' + a1 + ' ft by ' + b1 + ' ft plus a second wing ' + a2 + ' ft by ' + b2 + ' ft, measured to the inside of the exterior walls. A ' + use[0] + ' of ' + fmtc(rm, 0) +
          ' ft\u00b2 on the story is a Group ' + use[1] + ' use. In this problem a minor use is treated as accessory to the main occupancy when its area is no more than 10% of the area of the story.\n\n' +
          (askMax ? 'What is the largest area, in ft\u00b2, that the ' + use[0] + ' could have and still be accessory? Give your answer to the nearest whole ft\u00b2.' :
            'By how many ft\u00b2 does the ' + use[0] + ' ' + (over ? 'exceed' : 'fall below') + ' the largest area that qualifies as accessory? Give your answer to the nearest whole ft\u00b2 as a positive number.'),
        answer: ans, tol: '0.5', unit: 'ft\u00b2',
        hints: ['The 10% rule is applied to the whole story, so first find the area of the L-shaped story as two rectangles.', 'Multiply the story area by 0.10 to get the limit on the accessory use' + (askMax ? '.' : ', then compare it with ' + fmtc(rm, 0) + ' ft\u00b2.')],
        why: 'Story area: ' + a1 + ' \u00d7 ' + b1 + ' + ' + a2 + ' \u00d7 ' + b2 + ' = ' + fmtc(A, 0) + ' ft\u00b2. The accessory limit is 0.10 \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(lim, 0) + ' ft\u00b2.' +
          (askMax ? ' So the ' + use[0] + ' can be at most ' + fmtc(lim, 0) + ' ft\u00b2.' : ' The ' + use[0] + ' at ' + fmtc(rm, 0) + ' ft\u00b2 ' + (over ? 'exceeds' : 'is below') + ' the limit by ' + fmtc(Math.abs(rm - lim), 0) + ' ft\u00b2' + (over ? ', so it is not accessory.' : ', so it is accessory.')),
        meta: { kind: kind, a1: a1, b1: b1, a2: a2, b2: b2, rm: rm, askMax: askMax } });
    }
    if (kind === 'mixed') {
      const gs = k14Take(r, [['A', 'Assembly'], ['B', 'Business'], ['M', 'Mercantile'], ['S', 'Storage'], ['R', 'Residential']], 3);
      const rows = gs.map(function (g) { const al = r.step(9000, 30000, 1000), ratioTarget = r.step(0.15, 0.55, 0.05); return { g: g, al: al, area: Math.round(al * ratioTarget / 50) * 50 }; });
      const tot = rows.reduce(function (t, q) { return t + q.area; }, 0);
      const sh = rows.map(function (q) { return roundTo(100 * q.area / tot, 2); }), ra = rows.map(function (q) { return roundTo(q.area / q.al, 2); });
      const sumR = roundTo(ra[0] + ra[1] + ra[2], 2), ok = sumR <= 1 ? 1 : 0;
      if (Math.abs(sumR - 1) < 0.05) again();
      const grid = rows.map(function (q, k) { return ['Group ' + q.g[0], q.g[1], fmtc(q.area, 0), fmtc(q.al, 0), { v: sh[k], tol: 0.005 }, { v: ra[k], tol: 0.005 }]; });
      grid.push(['Total', '', { v: tot, tol: 0 }, '', '', { v: sumR, tol: 0.005 }]);
      grid.push(['Complies? (1 = yes, 0 = no)', '', '', '', '', { v: ok, tol: 0 }]);
      return tb({
        prompt: 'A story of a building (invented) holds three occupancies that are separated from one another. The table lists the actual area of each occupancy on the story and the allowable area per story for its group in the building\u2019s construction type (invented values). Under the separated-occupancies method, the story complies when the sum of the ratios of actual area to allowable area is no more than 1. Fill in each occupancy\u2019s share of the total story area, in percent, and its ratio of actual area to allowable area; then find the total actual area and the sum of the ratios. Round every share and ratio to two decimal places, and add the rounded ratios. Enter 1 if the story complies and 0 if it does not.',
        header: ['Group', 'Use', 'Actual area (ft\u00b2)', 'Allowable area (ft\u00b2)', 'Share of story (%)', 'Ratio'], rows: grid,
        hints: ['The ratio for each group is its actual area divided by its own allowable area; the share is its actual area divided by the total of the three actual areas.', 'Add the three ratios (as rounded); the building complies only if the sum is 1 or less.'],
        why: 'Total actual area = ' + rows.map(function (q) { return fmtc(q.area, 0); }).join(' + ') + ' = ' + fmtc(tot, 0) + ' ft\u00b2. Ratios: ' + rows.map(function (q, k) { return fmtc(q.area, 0) + '/' + fmtc(q.al, 0) + ' = ' + fx(ra[k], 2); }).join('; ') +
          '. Shares: ' + sh.map(function (x) { return fx(x, 2) + '%'; }).join(', ') + '. The ratios add to ' + fx(sumR, 2) + ', which is ' + (ok ? 'no more than 1, so the occupancies comply.' : 'more than 1, so the story does not comply.'),
        meta: { kind: kind, areas: rows.map(function (q) { return q.area; }), allow: rows.map(function (q) { return q.al; }) } });
    }
    // hot: a plan of six spaces with lettered rooms and a legend of uses; click the space of the group asked
    const groups = k14Take(r, ['A', 'B', 'E', 'F', 'M', 'S', 'R-1', 'R-2'], 6);
    const uses = groups.map(function (g) {
      const cand = k14Pieces.filter(function (p) { return p[0] === g; }), p = r.pick(cand);
      return { g: g, text: p[1].replace('N', p[2] ? p[2](r) : 'N') };
    });
    const askK = r.int(0, 5), askG = groups[askK];
    const order = r.shuffle([0, 1, 2, 3, 4, 5]);
    const d = dw(700, 330, 'Plan of a mixed-use building (not to scale)');
    const ids = [];
    order.forEach(function (ui, slot) {
      const col = slot % 3, row = Math.floor(slot / 3), x = 20 + col * 210, y = row === 0 ? 30 : 200;
      const id = 'room-' + k14LET[slot].toLowerCase();
      ids.push(id);
      d.shapes.push(sRect(id, x, y, 200, 100, { weight: 2, label: k14LET[slot] }));
    });
    d.shapes.push(sRect(null, 20, 134, 620, 62, { fill: 'none', weight: 1 }));
    d.shapes.push(sText(330, 165, 'Corridor', { anchor: 'middle', size: 14 }));
    d.shapes.push(sNorth(675, 50, 14));
    const slotOf = {}; order.forEach(function (ui, slot) { slotOf[ui] = slot; });
    const legend = k14Md(['Space', 'Use'], order.map(function (ui, slot) { return [k14LET[slot], uses[ui].text]; }));
    return hot({
      prompt: 'The plan shows six spaces of a building, lettered A to F. The uses are:\n\n' + legend + '\nUse only these simplified rules (adapted for this problem).\n\n' + k14Rules2 + '\nClick the space that must be classified in Group ' + askG + '.',
      drawing: d, answer: ['room-' + k14LET[slotOf[askK]].toLowerCase()],
      hints: ['Classify each lettered space with the rules, using the numbers in its description, before you look for Group ' + askG + '.', 'Only one space falls in Group ' + askG + '; the others fall in five different groups.'],
      why: 'Applying the rules to the six uses gives: ' + order.map(function (ui, slot) { return k14LET[slot] + ' (' + uses[ui].text + ') is Group ' + uses[ui].g; }).join('; ') + '. So the space to click is ' + k14LET[slotOf[askK]] + '.',
      meta: { kind: 'hot-uses', uses: order.map(function (ui, slot) { return { room: 'room-' + k14LET[slot].toLowerCase(), text: uses[ui].text, g: uses[ui].g }; }), ask: askG } });
  };

  // ===== C14-03: construction types and fire-resistance ratings =====
  // invented table of required ratings (hours): frame, exterior bearing wall, floor, roof
  const k14T3 = { 'I-A': [3, 3, 2, 1.5], 'I-B': [2, 2, 2, 1], 'II-A': [1, 1, 1, 1], 'II-B': [0, 0, 0, 0], 'III-A': [1, 2, 1, 1], 'III-B': [0, 2, 0, 0], 'V-A': [1, 1, 1, 1], 'V-B': [0, 0, 0, 0] };
  const k14E3 = ['Primary structural frame', 'Exterior bearing wall', 'Floor construction', 'Roof construction'];
  // invented limits for Group B from least to most protected type: height (ft), stories, area per story (ft2)
  const k14Ty = ['V-B', 'V-A', 'III-B', 'II-B', 'II-A', 'I-B'], k14TyH = [40, 50, 55, 75, 85, 160], k14TyS = [2, 3, 4, 5, 6, 11], k14TyA = [12000, 18000, 20000, 24000, 36000, 60000];

  // a section through a two-story building with clickable zones on the elements of structure
  function k14Section(ids) {
    const d = dw(700, 360, 'Section through a two-story building (not to scale)');
    d.shapes.push(sLine(30, 320, 560, 320, { weight: 2 }));
    d.shapes.push(sRect(null, 70, 80, 24, 240, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 94, 200, 466, 20, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, 70, 80, 490, 20, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, 330, 220, 20, 100, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 330, 100, 20, 100, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 520, 100, 20, 220, { fill: 'steel', weight: 2 }));
    d.shapes.push(sZone(ids.extwall, 70, 230, 24, 80));
    d.shapes.push(sZone(ids.floor, 104, 200, 200, 20));
    d.shapes.push(sZone(ids.roof, 104, 80, 200, 20));
    d.shapes.push(sZone(ids.intwall, 330, 230, 20, 80));
    d.shapes.push(sZone(ids.frame, 520, 230, 20, 80));
    d.shapes.push(sText(570, 90, 'Roof', { size: 14 })); d.shapes.push(sArrow(568, 90, 545, 90, { weight: 1 }));
    d.shapes.push(sText(570, 210, 'Floor', { size: 14 })); d.shapes.push(sArrow(568, 210, 545, 210, { weight: 1 }));
    d.shapes.push(sText(560, 270, 'Column', { size: 14 })); d.shapes.push(sArrow(558, 270, 545, 270, { weight: 1 }));
    d.shapes.push(sText(360, 300, 'Interior bearing wall', { size: 14 })); d.shapes.push(sArrow(358, 300, 352, 292, { weight: 1 }));
    d.shapes.push(sText(106, 340, 'Exterior bearing wall', { size: 14 })); d.shapes.push(sArrow(150, 332, 94, 300, { weight: 1 }));
    return d;
  }

  G['C14-03'] = function (r) {
    const kind = r.pick(['rating', 'rating', 'schedule', 'least', 'hot']);
    if (kind === 'rating' || kind === 'schedule') {
      const types = Object.keys(k14T3), tp = r.pick(types), row = k14T3[tp];
      const spr = r.rand() < 0.65, redF = r.pick([0.5, 1]), minF = r.pick([0.5, 1]), redR = r.pick([0.5, 1]);
      if (spr && row[2] < minF) again(); // a table rating that is already below the minimum is not raised by the reduction rule
      const req = function (k) { if (!spr) return row[k]; return k === 2 ? Math.max(minF, row[k] - redF) : k === 3 ? Math.max(0, row[k] - redR) : row[k]; };
      const shown = k14Take(r, types.filter(function (t) { return t !== tp; }), 2).concat([tp]);
      const order = r.shuffle(shown);
      const tab = k14Md(['Type', 'Frame (h)', 'Exterior bearing wall (h)', 'Floor (h)', 'Roof (h)'], order.map(function (t) { return [t].concat(k14T3[t].map(String)); }));
      const rule = spr ? ' The building is sprinklered throughout. Where a building is sprinklered throughout, the floor rating in the table may be reduced by ' + redF + ' h, but not below ' + minF + ' h, and the roof rating may be reduced by ' + redR + ' h, but not below 0 h; the frame and wall ratings are not reduced.' :
        ' The building is not sprinklered, so the table values apply without reduction.';
      if (kind === 'rating') {
        const k = r.pick(spr ? [2, 3] : [0, 1, 2, 3]);
        return num({
          prompt: 'The table below gives the required fire-resistance rating of building elements by type of construction (invented values, adapted for this problem).\n\n' + tab + '\nA Group B office building is Type ' + tp + '.' + rule + ' How many hours of fire resistance does the ' + k14E3[k].toLowerCase() + ' require? Give your answer in hours.',
          answer: req(k), tol: '0', unit: 'hours',
          hints: ['Find the row for Type ' + tp + ' and read the column for the ' + k14E3[k].toLowerCase() + '.', spr ? 'Apply the sprinkler reduction to that value, and do not go below the minimum the rule gives.' : 'The building has no sprinklers, so no reduction applies.'],
          why: 'Type ' + tp + ' has ' + k14T3[tp][k] + ' h for the ' + k14E3[k].toLowerCase() + ' in the table.' +
            (spr && k >= 2 ? ' With sprinklers throughout the rule allows a reduction of ' + (k === 2 ? redF : redR) + ' h but not below ' + (k === 2 ? minF : 0) + ' h, so the requirement is max(' + (k === 2 ? minF : 0) + ', ' + k14T3[tp][k] + ' \u2212 ' + (k === 2 ? redF : redR) + ') = ' + req(k) + ' h.' : ' No reduction applies, so the requirement is ' + req(k) + ' h.'),
          meta: { kind: kind, type: tp, row: row, spr: spr, redF: redF, minF: minF, redR: redR, k: k } });
      }
      const blanks = [0, 1, 2, 3].map(function (k) { return [k14E3[k], String(row[k]), { v: req(k), tol: 0 }]; });
      const mx = Math.max.apply(null, [0, 1, 2, 3].map(req)), cnt = [0, 1, 2, 3].filter(function (k) { return req(k) >= 1; }).length;
      blanks.push(['Highest rating required of any element (h)', '', { v: mx, tol: 0 }]);
      blanks.push(['Number of these elements that require at least 1 h', '', { v: cnt, tol: 0 }]);
      return tb({
        prompt: 'The table below gives the required fire-resistance ratings by type of construction (invented values, adapted for this problem).\n\n' + tab + '\nA Group B office building is Type ' + tp + '.' + rule +
          ' Complete the schedule of required ratings for the building: the rating each element needs, in hours, then the highest of the four ratings and how many of the four elements need at least 1 h.',
        header: ['Element', 'Table rating for Type ' + tp + ' (h)', 'Required rating (h)'], rows: blanks,
        hints: ['Start from the Type ' + tp + ' row of the table.', spr ? 'Reduce only the floor and roof ratings, by the amounts the rule gives, and respect the minimums.' : 'With no sprinklers, the required ratings equal the table ratings.'],
        why: 'The Type ' + tp + ' row gives ' + row.join(', ') + ' h for the frame, wall, floor and roof.' + (spr ? ' The floor is reduced to max(' + minF + ', ' + row[2] + ' \u2212 ' + redF + ') = ' + req(2) + ' h and the roof to max(0, ' + row[3] + ' \u2212 ' + redR + ') = ' + req(3) + ' h.' : ' With no sprinklers they stay as listed.') +
          ' The required ratings are ' + [0, 1, 2, 3].map(req).join(', ') + ' h; the highest is ' + mx + ' h and ' + cnt + ' of the four elements need at least 1 h.',
        meta: { kind: kind, type: tp, row: row, spr: spr, redF: redF, minF: minF, redR: redR } });
    }
    if (kind === 'least') {
      const st = r.int(0, 1), idx = [0, 1, 2, 3, 4].map(function (i) { return i + st; });
      const am = r.pick([0.8, 1, 1.2, 1.5]);
      const Hs = idx.map(function (i) { return k14TyH[i]; }), Ss = idx.map(function (i) { return k14TyS[i]; }), As = idx.map(function (i) { return Math.round(k14TyA[i] * am / 500) * 500; });
      const kk = r.int(1, 4), bind = r.int(0, 2);
      const lo = [Hs[kk - 1], Ss[kk - 1], As[kk - 1]], hi = [Hs[kk], Ss[kk], As[kk]];
      const val = [0, 1, 2].map(function (c) {
        if (c === bind) { if (c === 1) { if (hi[1] <= lo[1]) again(); return r.int(lo[1] + 1, hi[1]); } const q = lo[c] + (hi[c] - lo[c]) * r.step(0.2, 1, 0.1); return c === 0 ? Math.round(q) : Math.round(q / 100) * 100; }
        const lowv = c === 1 ? Math.max(1, lo[1] - 1) : lo[c] * 0.4; return c === 1 ? r.int(lowv, Math.min(hi[1], lo[1])) : (c === 0 ? Math.round(lowv + (lo[c] - lowv) * r.rand()) : Math.round((lowv + (lo[c] - lowv) * r.rand()) / 100) * 100);
      });
      const pass = function (j) { return val[0] <= Hs[j] && val[1] <= Ss[j] && val[2] <= As[j]; };
      let right = -1; for (let j = 0; j < 5; j++) if (pass(j)) { right = j; break; }
      if (right < 1 || right > 4) again();
      const shown = k14Take(r, [0, 1, 2, 3, 4].filter(function (j) { return j !== right; }), 3);
      if (!shown.some(function (j) { return j < right; }) || !shown.some(function (j) { return j > right; })) again();
      const reason = function (j) {
        if (j > right) return 'it meets every limit but is more protected, and so more costly, than necessary.';
        const f = []; if (val[0] > Hs[j]) f.push('the ' + val[0] + '-ft height exceeds its ' + Hs[j] + '-ft limit'); if (val[1] > Ss[j]) f.push('the ' + val[1] + ' stories exceed its ' + Ss[j] + '-story limit'); if (val[2] > As[j]) f.push('the ' + fmtc(val[2], 0) + ' ft\u00b2 story exceeds its ' + fmtc(As[j], 0) + ' ft\u00b2 limit');
        return 'it fails a limit, because ' + k14And(f) + '.';
      };
      const tab = k14Md(['Type', 'Height (ft)', 'Stories', 'Area per story (ft\u00b2)'], idx.map(function (i, j) { return ['Type ' + k14Ty[i], String(Hs[j]), String(Ss[j]), fmtc(As[j], 0)]; }));
      return k14Mc(r, {
        prompt: 'The table below lists, from the least protected type to the most protected, the invented limits for a Group B building (adapted for this problem; no increases apply). A designer proposes an office building ' + val[0] + ' ft high with ' + val[1] + ' stories above grade and ' + fmtc(val[2], 0) + ' ft\u00b2 on its largest story.\n\n' + tab +
          '\nWhich is the least protected type of construction that permits the building?',
        right: 'Type ' + k14Ty[idx[right]], wrong: shown.map(function (j) { return { t: 'Type ' + k14Ty[idx[j]], why: reason(j) }; }),
        hints: ['A type permits the building only if all three limits (height, stories and area) are at least as large as the design\u2019s values.', 'Start from the least protected type and move down the table until all three limits are met.'],
        why: 'Check the types from the least protected: the first type whose height, stories and area limits are all at least ' + val[0] + ' ft, ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 is Type ' + k14Ty[idx[right]] + '.',
        meta: { kind: kind, types: idx.map(function (i) { return k14Ty[i]; }), H: Hs, S: Ss, A: As, design: val, right: 'Type ' + k14Ty[idx[right]] } });
    }
    // hot: click the element of structure with the highest required rating
    const els = ['frame', 'extwall', 'intwall', 'floor', 'roof'], nm = { frame: 'Column (primary frame)', extwall: 'Exterior bearing wall', intwall: 'Interior bearing wall', floor: 'Floor construction', roof: 'Roof construction' };
    const rt = {}, vals = [0, 1, 1.5, 2, 3];
    els.forEach(function (e) { rt[e] = r.pick(vals); });
    const mx = Math.max.apply(null, els.map(function (e) { return rt[e]; })), top = els.filter(function (e) { return rt[e] === mx; });
    if (top.length !== 1 || mx < 1) again();
    const ids = {}; els.forEach(function (e) { ids[e] = e; });
    return hot({
      prompt: 'The section below shows a two-story building: an exterior bearing wall at the left, a floor, a roof, an interior bearing wall and a steel column. The invented table gives the fire-resistance rating that each element requires for this building\u2019s type of construction.\n\n' +
        k14Md(['Element', 'Required rating (h)'], r.shuffle(els).map(function (e) { return [nm[e], String(rt[e])]; })) + '\nClick the element that needs the highest fire-resistance rating under this table.',
      drawing: k14Section(ids), answer: top,
      hints: ['Read the rating for every element from the table before you look at the section.', 'Match each name in the table to the element it labels on the section, and choose the one with the largest number of hours.'],
      why: 'The ratings are ' + els.map(function (e) { return nm[e].toLowerCase() + ' ' + rt[e] + ' h'; }).join(', ') + '. The highest is ' + mx + ' h, for the ' + nm[top[0]].toLowerCase() + ', which is the element to click.',
      meta: { kind: 'hot-section', ratings: rt } });
  };

  // ===== C14-04: allowable height and area =====
  // a site plan: a building with an open-space strip on each side; sides = {north: {w: ft, label}, east: ..., south: ..., west: ...}; ids true makes the strips clickable
  function k14Front(sides, ids) {
    const d = dw(700, 345, 'Site plan: open space around a building (not to scale)');
    const bx = 260, by = 112, bw = 180, bh = 110;
    const th = function (w) { return Math.max(24, Math.min(84, w * 2.4)); };
    const tN = th(sides.north.w), tS = th(sides.south.w), tE = th(sides.east.w), tW = th(sides.west.w);
    d.shapes.push(sRect(ids ? 'north-side' : null, bx, by - tN, bw, tN, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'south-side' : null, bx, by + bh, bw, tS, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'east-side' : null, bx + bw, by, tE, bh, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'west-side' : null, bx - tW, by, tW, bh, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(null, bx, by, bw, bh, { fill: 'dark', weight: 3 }));
    d.shapes.push(sText(bx + bw / 2, by + bh / 2, 'Building', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw / 2, by - tN - 12, sides.north.label + ', ' + sides.north.w + ' ft', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw / 2, by + bh + tS + 12, sides.south.label + ', ' + sides.south.w + ' ft', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw + tE + 8, by + bh / 2, sides.east.label + ',', { size: 14 }));
    d.shapes.push(sText(bx + bw + tE + 8, by + bh / 2 + 18, sides.east.w + ' ft', { size: 14 }));
    d.shapes.push(sText(bx - tW - 8, by + bh / 2, sides.west.label + ',', { anchor: 'end', size: 14 }));
    d.shapes.push(sText(bx - tW - 8, by + bh / 2 + 18, sides.west.w + ' ft', { anchor: 'end', size: 14 }));
    d.shapes.push(sNorth(660, 50, 14));
    return d;
  }
  const k14Open = ['Public street', 'Public alley', 'Open yard'];
  // a design that needs the type at index kk: AH, AS, AA are the allowable height, stories and area of each type (increasing); bind is the binding limit
  function k14Design(r, AH, AS, AA, kk, bind) {
    const lo = [AH[kk - 1], AS[kk - 1], AA[kk - 1]], hi = [AH[kk], AS[kk], AA[kk]], v = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      if (c === bind) {
        if (hi[c] - lo[c] < (c === 2 ? 300 : 1)) again();
        v[c] = c === 1 ? r.int(lo[c] + 1, hi[c]) : c === 0 ? Math.floor(lo[c] + 1 + r.rand() * (hi[c] - lo[c] - 1)) : Math.ceil((lo[c] + (hi[c] - lo[c]) * r.step(0.2, 0.9, 0.1)) / 100) * 100;
      } else v[c] = c === 1 ? r.int(Math.max(1, lo[c] - 1), lo[c]) : c === 0 ? Math.round(lo[c] * r.step(0.6, 1, 0.05)) : Math.round(lo[c] * r.step(0.4, 1, 0.05) / 100) * 100;
    }
    return v;
  }

  G['C14-04'] = function (r) {
    const kind = r.pick(['area', 'stories', 'stories', 'type', 'hot']);
    if (kind === 'area' || kind === 'hot') {
      const L = r.step(120, 260, 10), Wd = r.step(70, 160, 10), P = 2 * (L + Wd);
      const q = { north: [L], south: [L], east: [Wd], west: [Wd] };
      const names = ['north', 'east', 'south', 'west'], sd = {};
      if (kind === 'hot') {
        const win = r.pick(names);
        names.forEach(function (n) { sd[n] = { len: q[n][0], w: n === win ? r.int(20, 40) : r.int(4, 18), label: r.pick(k14Open) }; });
        const nonq = names.filter(function (n) { return n !== win; });
        return hot({
          prompt: 'The site plan below shows a building with the open space or public way on each of its four sides; the width of each is written beside it. In this problem a side counts as open frontage when it faces a public way or open space that is at least 20 ft wide, measured at right angles to the side. Click the side of the building that qualifies as open frontage.',
          drawing: k14Front(sd, true), answer: [win + '-side'],
          hints: ['Compare the width written beside each side with the 20-ft minimum.', 'Only the side whose open space is at least 20 ft wide counts, whatever kind of space it is.'],
          why: 'The widths are ' + names.map(function (n) { return n + ' ' + sd[n].w + ' ft'; }).join(', ') + '. Only the ' + win + ' side has a width of at least 20 ft (' + sd[win].w + ' ft), so it is the open frontage. The other sides are ' + nonq.map(function (n) { return sd[n].w; }).join(', ') + ' ft wide, under the 20-ft minimum.',
          meta: { kind: 'hot-frontage', widths: { north: sd.north.w, east: sd.east.w, south: sd.south.w, west: sd.west.w } } });
      }
      names.forEach(function (n) { sd[n] = { len: q[n][0], w: r.pick([6, 10, 14, 22, 25, 30, 36, 45]), label: r.pick(k14Open) }; });
      const qual = names.filter(function (n) { return sd[n].w >= 20; });
      const F = qual.reduce(function (t, n) { return t + sd[n].len; }, 0);
      if (!qual.length || F / P < 0.3) again();
      const Wavg = qual.reduce(function (t, n) { return t + sd[n].len * Math.min(sd[n].w, 30); }, 0) / F;
      const fp = roundTo(F / P, 3), Wr = roundTo(Wavg, 3), If = roundTo((fp - 0.25) * Wr / 30, 3);
      const Is = r.pick([0, 2]), a = L * Wd; // the one story is the whole footprint, so the story area follows from the plan dimensions
      const At = Math.round(a / ((1 + If + Is) * r.step(0.7, 1.3, 0.05)) / 500) * 500;
      if (At < 3000 || At > 40000) again();
      const Aa = roundTo(At * (1 + If + Is), 0), mg = Aa - a;
      const tl = Math.max(1, k14Up(At * 0.0012));
      if (Math.abs(mg) < Math.max(200, 4 * tl)) again();
      const rows = [['Perimeter $P$ (ft)', { v: P, tol: 0 }], ['Frontage length $F$ on sides at least 20 ft wide (ft)', { v: F, tol: 0 }], ['$F/P$', { v: fp, tol: 0.0005 }],
        ['Width $W$ (ft): the average width of the qualifying sides weighted by length, each side counted as no more than 30 ft', { v: Wr, tol: 0.0005 }], ['Frontage increase $I_f$', { v: If, tol: 0.001 }],
        ['Allowable area per story $A_a$ (ft\u00b2)', { v: Aa, tol: tl }], ['Does the story comply (its area is no more than $A_a$)? Enter 1 for yes, 0 for no', { v: mg >= 0 ? 1 : 0, tol: 0 }]];
      return tb({
        prompt: 'A one-story Group B building ' + L + ' ft by ' + Wd + ' ft has the open space and public ways below on its four sides (invented site).' + fig(k14Front(sd, false)) +
          'Use $I_f = \\left(\\dfrac{F}{P} - 0.25\\right)\\dfrac{W}{30}$, where $F$ is the length of perimeter that faces a public way or open space at least 20 ft wide, $P$ is the perimeter and $W$ is the average width of those open spaces, weighted by the length of each side and with each width taken as no more than 30 ft. The tabular area is $A_t$ = ' + fmtc(At, 0) +
          ' ft\u00b2 (invented), the sprinkler increase is $I_s$ = ' + (Is ? '2.0 (sprinklered throughout)' : '0 (not sprinklered)') + ', and $A_a = A_t(1 + I_f + I_s)$. The building has one story, which fills the whole ' + L + ' ft by ' + Wd + ' ft plan, so the story is ' + fmtc(a, 0) + ' ft\u00b2. Fill in each step. Round $F/P$, $W$ and $I_f$ to three decimal places and carry the rounded values forward; round the areas to the nearest whole ft\u00b2.',
        header: ['Step', 'Value'], rows: rows,
        hints: ['The perimeter is twice the sum of the two dimensions; the frontage $F$ adds the lengths of the sides whose open space is at least 20 ft wide.', 'Weight each qualifying width (capped at 30 ft) by its side length to get $W$, then use the formula for $I_f$ and finish with $A_a$.'],
        why: '$P = 2(' + L + ' + ' + Wd + ') = ' + P + '$ ft. The qualifying sides are ' + qual.join(', ') + ', so $F = ' + F + '$ ft and $F/P = ' + fx(fp, 3) + '$. $W$ = ' + fx(Wr, 3) + ' ft. $I_f = (' + fx(fp, 3) + ' - 0.25)(' + fx(Wr, 3) + '/30) = ' + fx(If, 3) + '$. $A_a = ' + fmtc(At, 0) + '(1 + ' + fx(If, 3) + ' + ' + Is + ') = ' + fmtc(Aa, 0) + '$ ft\u00b2. The story is ' + fmtc(a, 0) + ' ft\u00b2, which is ' + fmtc(Math.abs(mg), 0) + ' ft\u00b2 ' + (mg >= 0 ? 'under' : 'over') + ' the allowable area, so it ' + (mg >= 0 ? 'complies' : 'does not comply') + '.',
        meta: { kind: kind, L: L, W: Wd, sides: sd, At: At, Is: Is, a: a } });
    }
    if (kind === 'stories') {
      const S = r.int(2, 6), H = r.pick([45, 50, 55, 65, 75, 85]), h1 = r.pick([14, 16, 18]), hf = r.pick([11, 12, 12.5, 13]);
      const ls = S + 1, lh = H + 20, byH = 1 + k14Dn((lh - h1) / hf), ans = Math.min(ls, byH);
      if (byH === ls) again();
      return num({
        prompt: 'A Group B building will be sprinklered throughout. The invented limits for its construction type are an allowable height of ' + H + ' ft and ' + S + ' stories above grade plane. Because the building is sprinklered throughout, the limits increase by 20 ft in height and 1 story. The first story is ' + fx(h1, 0) + ' ft high and every story above it is ' + hf +
          ' ft high (building height is measured from grade plane to the roof, so the first story adds ' + fx(h1, 0) + ' ft and each story above it adds ' + hf + ' ft). The building must satisfy both the height limit and the story limit. What is the greatest whole number of stories the designer may build above grade?',
        answer: ans, tol: '0', unit: 'stories',
        hints: ['Apply the sprinkler increase to both limits, then check each limit separately.', 'For the height limit, subtract the first story\u2019s height from the allowable height and divide by the typical story height, rounding down.'],
        why: 'With sprinklers the limits are ' + ls + ' stories and ' + lh + ' ft. Height allows 1 + \u230a(' + lh + ' \u2212 ' + h1 + ')/' + hf + '\u230b = 1 + ' + (byH - 1) + ' = ' + byH + ' stories. The story limit allows ' + ls + '. The smaller governs: ' + ans + ' stories.',
        meta: { kind: kind, S: S, H: H, h1: h1, hf: hf } });
    }
    // type: the least restrictive type of four that permits a design, with the sprinkler and frontage increases
    const st = r.int(0, 2), idx = [0, 1, 2, 3].map(function (i) { return i + st; }), spr = r.rand() < 0.6, If = r.step(0.1, 0.6, 0.05), Is = spr ? 2 : 0;
    const Hs = idx.map(function (i) { return k14TyH[i]; }), Ss = idx.map(function (i) { return k14TyS[i]; }), As = idx.map(function (i) { return k14TyA[i]; });
    const AH = Hs.map(function (x) { return x + (spr ? 20 : 0); }), AS = Ss.map(function (x) { return x + (spr ? 1 : 0); }), AA = As.map(function (x) { return x * (1 + If + Is); });
    const kk = r.int(1, 3), bind = r.int(0, 2), val = k14Design(r, AH, AS, AA, kk, bind);
    const pass = function (j) { return val[0] <= AH[j] && val[1] <= AS[j] && val[2] <= AA[j]; };
    let right = -1; for (let j = 0; j < 4; j++) if (pass(j)) { right = j; break; }
    if (right !== kk) again();
    const reason = function (j) {
      if (j > right) return 'it meets every limit but is more protected than necessary, so it is not the least restrictive.';
      const f = []; if (val[0] > AH[j]) f.push('the ' + val[0] + '-ft height exceeds its ' + AH[j] + '-ft limit'); if (val[1] > AS[j]) f.push('the ' + val[1] + ' stories exceed its ' + AS[j] + '-story limit'); if (val[2] > AA[j]) f.push('the ' + fmtc(val[2], 0) + ' ft\u00b2 story exceeds its allowable ' + fmtc(AA[j], 0) + ' ft\u00b2');
      return 'it fails, because ' + k14And(f) + '.';
    };
    const tab = k14Md(['Type', 'Height (ft)', 'Stories', 'Tabular area per story (ft\u00b2)'], idx.map(function (i, j) { return ['Type ' + k14Ty[i], String(Hs[j]), String(Ss[j]), fmtc(As[j], 0)]; }));
    return k14Mc(r, {
      prompt: 'The invented table below gives the tabular limits for a Group B building. ' + (spr ? 'The building is sprinklered throughout, which adds 1 story and 20 ft to the height and adds $I_s = 2.0$ to the area factor.' : 'The building is not sprinklered, so no sprinkler increases apply.') +
        ' The frontage increase is $I_f = ' + fx(If, 2) + '$, and the allowable area per story is $A_a = A_t(1 + I_f + I_s)$.\n\n' + tab + '\nThe design is ' + val[0] + ' ft high with ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 on each story. Which is the least restrictive of these types that permits the design?',
      right: 'Type ' + k14Ty[idx[right]], wrong: [0, 1, 2, 3].filter(function (j) { return j !== right; }).map(function (j) { return { t: 'Type ' + k14Ty[idx[j]], why: reason(j) }; }),
      hints: ['Apply the increases to each type\u2019s tabular limits first: height and stories get the sprinkler increase, and the area is multiplied by $(1 + I_f + I_s)$.', 'Test the types from the least protected up; the first one whose three adjusted limits all cover the design is the answer.'],
      why: 'The adjusted limits are ' + idx.map(function (i, j) { return 'Type ' + k14Ty[i] + ': ' + AH[j] + ' ft, ' + AS[j] + ' stories, ' + fmtc(AA[j], 0) + ' ft\u00b2'; }).join('; ') + '. The first type that covers ' + val[0] + ' ft, ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 is Type ' + k14Ty[idx[right]] + '.',
      meta: { kind: kind, types: idx.map(function (i) { return k14Ty[i]; }), H: Hs, S: Ss, A: As, spr: spr, If: If, design: val, right: 'Type ' + k14Ty[idx[right]] } });
  };

  // ===== C14-05: occupant load =====
  // invented occupant load factors (ft2 per occupant) and their basis
  const k14OL = [['Business offices', 150, 'gross'], ['Assembly with tables and chairs', 15, 'net'], ['Classrooms', 20, 'net'], ['Mercantile sales floor', 60, 'gross'], ['Commercial kitchen', 200, 'gross'],
    ['Storage', 300, 'gross'], ['Exercise room', 50, 'gross'], ['Library reading room', 50, 'net']];
  const k14OLoad = function (gross, ded, f, basis) { return k14Up((basis === 'net' ? gross - ded : gross) / f); };

  G['C14-05'] = function (r) {
    const kind = r.pick(['floor', 'net', 'twouse', 'seats', 'errors', 'hot']);
    if (kind === 'floor' || kind === 'hot') {
      const n = kind === 'floor' ? 4 : 5, rooms = k14Take(r, k14OL, n).map(function (u) {
        const gross = r.step(400, 2400, 20), ded = u[2] === 'net' ? r.step(40, 160, 10) : r.step(0, 100, 10);
        return { use: u[0], f: u[1], basis: u[2], gross: gross, ded: ded, used: u[2] === 'net' ? gross - ded : gross, load: k14OLoad(gross, ded, u[1], u[2]) };
      });
      if (kind === 'floor') {
        const total = rooms.reduce(function (t, q) { return t + q.load; }, 0);
        const rows = rooms.map(function (q, k) { return ['Room ' + (101 + k), q.use, fmtc(q.gross, 0), String(q.ded), String(q.f), q.basis, { v: q.used, tol: 0 }, { v: q.load, tol: 0 }]; });
        rows.push(['Floor total', '', '', '', '', '', '', { v: total, tol: 0 }]);
        return tb({
          prompt: 'The first floor of the Lakeview Community Center (invented) has the rooms below. The occupant load factors (invented values, adapted for this problem) are in ft\u00b2 per occupant and each applies to the gross or the net area as shown. The deductions are closets, toilet rooms and equipment spaces that are subtracted only where the factor is based on net area; where the factor is based on gross area, use the gross area. For each room, find the area used and the occupant load, rounding each room\u2019s load up to a whole number of occupants, and then add the rounded loads for the floor.',
          header: ['Room', 'Use', 'Gross area (ft\u00b2)', 'Deductions (ft\u00b2)', 'Factor', 'Basis', 'Area used (ft\u00b2)', 'Occupant load'], rows: rows,
          hints: ['First decide, room by room, whether the area used is the gross area or the gross area less the deductions.', 'Divide the area used by the factor, round that room\u2019s load up, and only then add the rooms.'],
          why: rooms.map(function (q, k) { return 'Room ' + (101 + k) + ': ' + (q.basis === 'net' ? fmtc(q.gross, 0) + ' \u2212 ' + q.ded + ' = ' + fmtc(q.used, 0) + ' ft\u00b2 net' : fmtc(q.gross, 0) + ' ft\u00b2 gross') + ', ' + fmtc(q.used, 0) + '/' + q.f + ' = ' + fx(q.used / q.f, 2) + ', rounded up to ' + q.load; }).join('. ') + '. The floor total is ' + rooms.map(function (q) { return q.load; }).join(' + ') + ' = ' + total + ' occupants.',
          meta: { kind: kind, rooms: rooms.map(function (q) { return { f: q.f, basis: q.basis, gross: q.gross, ded: q.ded }; }) } });
      }
      const loads = rooms.map(function (q) { return q.load; }), mx = Math.max.apply(null, loads), srt = loads.slice().sort(function (a, b) { return b - a; });
      if (srt[1] > 0.92 * srt[0]) again();
      const k = loads.indexOf(mx);
      const pos = [[20, 30, 210, 120], [240, 30, 210, 120], [460, 30, 210, 120], [20, 190, 320, 120], [350, 190, 320, 120]];
      const d = dw(720, 330, 'Floor plan (not to scale; areas are in the table)');
      rooms.forEach(function (q, j) { d.shapes.push(sRect('room-' + k14LET[j].toLowerCase(), pos[j][0], pos[j][1], pos[j][2], pos[j][3], { weight: 2, label: k14LET[j] })); });
      d.shapes.push(sRect(null, 20, 150, 650, 40, { fill: 'none', weight: 1 }));
      d.shapes.push(sText(345, 170, 'Corridor', { anchor: 'middle', size: 14 }));
      d.shapes.push(sNorth(700, 40, 12));
      const tab = k14Md(['Room', 'Use', 'Gross area (ft\u00b2)', 'Deductions (ft\u00b2)', 'Factor (ft\u00b2 per occupant)', 'Basis'], rooms.map(function (q, j) { return [k14LET[j], q.use, fmtc(q.gross, 0), String(q.ded), String(q.f), q.basis]; }));
      return hot({
        prompt: 'The plan shows five rooms of a building, lettered A to E. Their uses, areas and invented occupant load factors are in the table. Deductions (closets and equipment spaces) are subtracted only where the factor is based on net area; where it is based on gross area, use the gross area. Each room\u2019s load is rounded up to a whole number.\n\n' + tab + '\nClick the room with the largest occupant load.',
        drawing: d, answer: ['room-' + k14LET[k].toLowerCase()],
        hints: ['Find the area used in each room (gross or net as the basis says) and divide it by the room\u2019s factor.', 'The room with the largest area is not necessarily the one with the largest load, because the factors differ.'],
        why: 'The loads are ' + rooms.map(function (q, j) { return k14LET[j] + ' = ' + q.load; }).join(', ') + ' occupants (area used divided by the factor, rounded up). The largest is room ' + k14LET[k] + ', ' + mx + ' occupants.',
        meta: { kind: 'hot-largest', rooms: rooms.map(function (q, j) { return { id: 'room-' + k14LET[j].toLowerCase(), f: q.f, basis: q.basis, gross: q.gross, ded: q.ded }; }) } });
    }
    if (kind === 'net') {
      const a = r.step(40, 90, 2), b = r.step(30, 60, 2), sa = r.step(10, 20, 2), sb = r.step(10, 24, 2), cn = r.int(1, 3), ca = r.pick([6, 8]), cb = r.pick([6, 8]);
      const f = r.pick([7, 15, 20]), gross = a * b, ded = sa * sb + cn * ca * cb, net = gross - ded;
      const ans = k14Up(net / f);
      return num({
        prompt: 'A multipurpose room in a school (invented) measures ' + a + ' ft by ' + b + ' ft to the inside of its walls. It contains a raised stage ' + sa + ' ft by ' + sb + ' ft and ' + cn + (cn === 1 ? ' storage closet ' : ' storage closets ') + ca + ' ft by ' + cb +
          ' ft each. The invented occupant load factor for the room\u2019s use is ' + f + ' ft\u00b2 per occupant, applied to the net floor area, which excludes the stage and the closets. Find the occupant load of the room, rounded up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['The factor applies to the net area, so subtract the stage and the closets from the gross area of the room first.', 'Divide the net area by the factor and round up.'],
        why: 'Gross area = ' + a + ' \u00d7 ' + b + ' = ' + fmtc(gross, 0) + ' ft\u00b2. Deductions = ' + sa + ' \u00d7 ' + sb + ' + ' + cn + ' \u00d7 ' + ca + ' \u00d7 ' + cb + ' = ' + fmtc(ded, 0) + ' ft\u00b2. Net area = ' + fmtc(net, 0) + ' ft\u00b2. Load = ' + fmtc(net, 0) + '/' + f + ' = ' + fx(net / f, 2) + ', rounded up to ' + ans + ' occupants.',
        meta: { kind: kind, a: a, b: b, sa: sa, sb: sb, cn: cn, ca: ca, cb: cb, f: f } });
    }
    if (kind === 'twouse') {
      const pairs = r.shuffle([['a gymnasium', 50, 'gross'], ['a banquet hall with tables and chairs', 15, 'net'], ['a reception with standing guests', 5, 'net'], ['a training room', 20, 'net']]).slice(0, 2);
      const a = r.step(50, 100, 2), b = r.step(40, 70, 2), ded = r.step(100, 400, 20), gross = a * b;
      const loads = pairs.map(function (p) { return k14Up((p[2] === 'net' ? gross - ded : gross) / p[1]); });
      if (loads[0] === loads[1]) again();
      const ans = Math.max(loads[0], loads[1]);
      return num({
        prompt: 'A multipurpose room measures ' + a + ' ft by ' + b + ' ft (' + fmtc(gross, 0) + ' ft\u00b2 gross), and ' + ded + ' ft\u00b2 of it is taken by a stage and storage that count as deductions where the factor is based on net area. The room may be used as ' + pairs[0][0] + ' (invented factor ' + pairs[0][1] + ' ft\u00b2 per occupant on the ' + pairs[0][2] +
          ' area) or as ' + pairs[1][0] + ' (invented factor ' + pairs[1][1] + ' ft\u00b2 per occupant on the ' + pairs[1][2] + ' area). The room is never used for both at once. What occupant load must the room be designed for? Round each load up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['Compute the occupant load under each use, using the right area (gross or net) for each factor.', 'A room used two different ways is designed for the larger of the two loads, not their sum.'],
        why: 'As ' + pairs[0][0] + ': ' + fmtc(pairs[0][2] === 'net' ? gross - ded : gross, 0) + '/' + pairs[0][1] + ' = ' + fx((pairs[0][2] === 'net' ? gross - ded : gross) / pairs[0][1], 2) + ', which is ' + loads[0] + ' occupants. As ' + pairs[1][0] + ': ' + fmtc(pairs[1][2] === 'net' ? gross - ded : gross, 0) + '/' + pairs[1][1] + ' = ' + fx((pairs[1][2] === 'net' ? gross - ded : gross) / pairs[1][1], 2) + ', which is ' + loads[1] + ' occupants. The larger, ' + ans + ', governs.',
        meta: { kind: kind, gross: gross, ded: ded, uses: pairs.map(function (p) { return { f: p[1], basis: p[2] }; }) } });
    }
    if (kind === 'seats') {
      const N = r.step(80, 320, 4), w = r.int(2, 8), As = r.step(300, 900, 30), fs = r.pick([5, 7, 10]);
      const stand = k14Up(As / fs), ans = N + w + stand;
      return num({
        prompt: 'A lecture hall (invented) has ' + N + ' fixed seats and ' + w + ' wheelchair spaces, and each wheelchair space counts as one occupant in addition to the seats. A standing area at the back of the hall measures ' + fmtc(As, 0) + ' ft\u00b2 net, and the invented occupant load factor for standing space is ' + fs +
          ' ft\u00b2 per occupant. For fixed seating the load is the number of seats. What is the occupant load of the hall? Round the standing area\u2019s load up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['Count the seats and the wheelchair spaces directly; use the factor only for the standing area.', 'Round the standing area\u2019s load up, then add the three parts.'],
        why: 'Fixed seats ' + N + ' + wheelchair spaces ' + w + ' + standing area ' + fmtc(As, 0) + '/' + fs + ' = ' + fx(As / fs, 2) + ', rounded up to ' + stand + '. The total is ' + N + ' + ' + w + ' + ' + stand + ' = ' + ans + ' occupants.',
        meta: { kind: kind, N: N, w: w, As: As, fs: fs } });
    }
    // errors: one space with a short table of factors; the wrong choices are real errors
    for (let t = 0; t < 60; t++) {
    const tabu = k14Take(r, k14OL, 3), u = tabu[0], other = tabu[1];
    const gross = r.step(600, 3000, 20), ded = r.step(60, 240, 10);
    const used = u[2] === 'net' ? gross - ded : gross, alt = u[2] === 'net' ? gross : gross - ded;
    const right = k14Up(used / u[1]), w1 = k14Up(alt / u[1]), w2 = k14Dn(used / u[1]), w3 = k14Up(used / other[1]);
    if (!spread([right, w1, w2, w3], 0.02)) continue;
    return k14Mc(r, {
      prompt: 'A space of ' + fmtc(gross, 0) + ' ft\u00b2 gross, with ' + ded + ' ft\u00b2 of closets and equipment space, has the use \u201c' + u[0].toLowerCase() + '\u201d in the invented table of factors (ft\u00b2 per occupant) below:\n\n' + k14Md(['Use', 'Factor', 'Basis'], tabu.map(function (q) { return [q[0], String(q[1]), q[2]]; })) +
        '\nWhat is the occupant load of the space, rounded up to a whole occupant?',
      right: right + ' occupants', wrong: [
        { t: w1 + ' occupants', why: 'it used the ' + (u[2] === 'net' ? 'gross' : 'net') + ' area, but the factor for ' + u[0].toLowerCase() + ' is based on the ' + u[2] + ' area.' },
        { t: w2 + ' occupants', why: 'it rounded down; an occupant load always rounds up to a whole person.' },
        { t: w3 + ' occupants', why: 'it used the factor of ' + other[0].toLowerCase() + ' (' + other[1] + ' ft\u00b2), the wrong row of the table.' }],
      hints: ['Check whether the factor for this use is based on the net or the gross area before choosing the area.', 'Divide that area by the factor for this use only, and round up.'],
      why: 'The factor for ' + u[0].toLowerCase() + ' is ' + u[1] + ' ft\u00b2 per occupant on the ' + u[2] + ' area. The area used is ' + fmtc(used, 0) + ' ft\u00b2' + (u[2] === 'net' ? ' (' + fmtc(gross, 0) + ' \u2212 ' + ded + ')' : '') + ', so the load is ' + fmtc(used, 0) + '/' + u[1] + ' = ' + fx(used / u[1], 2) + ', rounded up to ' + right + '.',
      meta: { kind: kind, gross: gross, ded: ded, f: u[1], basis: u[2], fother: other[1], right: right + ' occupants' } });
    }
    again();
  };

  // ===== C14-06: means of egress =====
  const k14Exits = function (N) { return N <= 49 ? 1 : N <= 500 ? 2 : N <= 1000 ? 3 : 4; };
  const k14ExT = 'Use these invented exit counts, which depend on the occupant load: 1 exit for a load up to 49, 2 exits for 50 to 500, 3 exits for 501 to 1,000, and 4 exits for more than 1,000.';

  G['C14-06'] = function (r) {
    const kind = r.pick(['exits', 'width', 'doors', 'sep', 'travel', 'widthmc', 'parts', 'hot']);
    if (kind === 'exits') {
      const rooms = k14Take(r, k14OL, r.int(3, 4)).map(function (u) { const a = r.step(300, 14000, 100); return { use: u[0], f: u[1], basis: u[2], a: a, load: k14Up(a / u[1]) }; });
      const N = rooms.reduce(function (t, q) { return t + q.load; }, 0);
      [49, 50, 500, 501, 1000, 1001].forEach(function (b) { if (Math.abs(N - b) <= 0.04 * b) again(); });
      if (N < 20 || N > 1800) again();
      const ans = k14Exits(N);
      return num({
        prompt: 'One story of a building (invented) has the spaces below. Each area is the area the factor applies to, and the invented occupant load factors are in ft\u00b2 per occupant.\n\n' +
          k14Md(['Space', 'Area (ft\u00b2)', 'Factor'], rooms.map(function (q) { return [q.use, fmtc(q.a, 0), String(q.f)]; })) + '\n' + k14ExT + ' Round each space\u2019s load up to a whole number of occupants, add the loads, and give the number of exits the story requires as a whole number.',
        answer: ans, tol: '0', unit: 'exits',
        hints: ['Find the load of each space by dividing its area by its factor and rounding up, then add the loads.', 'Compare the story\u2019s total with the thresholds that set the number of exits.'],
        why: rooms.map(function (q) { return q.use + ': ' + fmtc(q.a, 0) + '/' + q.f + ' = ' + fx(q.a / q.f, 2) + ' \u2192 ' + q.load; }).join('; ') + '. The story\u2019s load is ' + rooms.map(function (q) { return q.load; }).join(' + ') + ' = ' + fmtc(N, 0) + ' occupants, so the story needs ' + ans + ' exits.',
        meta: { kind: kind, rooms: rooms.map(function (q) { return { a: q.a, f: q.f }; }) } });
    }
    if (kind === 'width') {
      const ns = r.pick([2, 3]), N = ns * r.int(60, 400), fct = 0.3, w = fct * N / ns, ans = Math.max(w, 44);
      return num({
        prompt: 'A story of an office building (invented) has an occupant load of ' + fmtc(N, 0) + ', and its occupants are shared equally among ' + ns + ' exit stairs. For stairs the invented egress width factor is 0.3 in. per occupant, and no stair may be narrower than 44 in. What is the least width, in inches, of each stair? Give your answer to the nearest 0.1 in.',
        answer: fx(ans, 1), tol: '0.05', unit: 'in.',
        hints: ['Each stair serves ' + 'the load divided by the number of stairs.', 'Multiply that load by the width factor, then compare the result with the 44-in. minimum and take the larger.'],
        why: 'Each stair serves ' + fmtc(N, 0) + '/' + ns + ' = ' + fmtc(N / ns, 0) + ' occupants, so the width from the factor is 0.3 \u00d7 ' + fmtc(N / ns, 0) + ' = ' + fx(w, 1) + ' in. The minimum is 44 in., so each stair must be ' + fx(ans, 1) + ' in. wide' + (w < 44 ? ' (the minimum governs).' : '.'),
        meta: { kind: kind, N: N, ns: ns } });
    }
    if (kind === 'doors') {
      const N = r.step(60, 700, 10), cw = r.pick([32, 34, 36]), req = 0.2 * N, ans = Math.max(2, k14Up(req / cw));
      return num({
        prompt: 'An assembly room (invented) has an occupant load of ' + N + '. Its exit doors are ' + cw + ' in. clear width each. The invented egress width factor for doors is 0.2 in. per occupant, and a room with a load of 50 or more needs at least 2 exit doors. How many exit doors does the room need? Round up to a whole number of doors.',
        answer: ans, tol: '0', unit: 'doors',
        hints: ['Find the total clear width the factor requires, then see how many doors of the given clear width provide it.', 'Check the result against the minimum of 2 doors for a load of 50 or more.'],
        why: 'Required width = 0.2 \u00d7 ' + N + ' = ' + fx(req, 1) + ' in. Each door gives ' + cw + ' in., so ' + fx(req, 1) + '/' + cw + ' = ' + fx(req / cw, 2) + ', rounded up to ' + k14Up(req / cw) + ' doors. The load is 50 or more, so at least 2 doors are needed; the room needs ' + ans + '.',
        meta: { kind: kind, N: N, cw: cw } });
    }
    if (kind === 'sep') {
      const L = r.step(90, 200, 10), W = r.step(50, 100, 10), spr = r.rand() < 0.5, fr = spr ? 3 : 2, D = Math.hypot(L, W), req = D / fr;
      if (r.rand() < 0.5) {
        return num({
          prompt: 'A rectangular floor of a building (invented) measures ' + L + ' ft by ' + W + ' ft, and the building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Two exits are required. The invented rule says they must be separated by at least one-half of the overall diagonal of the area served, or one-third of the diagonal where the building is sprinklered throughout, measured in a straight line between the exits. What is the least separation, to the nearest foot?',
          answer: roundTo(req, 0), tol: '0.5', unit: 'ft',
          hints: ['The overall diagonal of a rectangle comes from the Pythagorean theorem.', 'Take the fraction that matches the sprinkler condition: ' + (spr ? 'one-third' : 'one-half') + '.'],
          why: 'The diagonal is $D = \\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft. The building is ' + (spr ? '' : 'not ') + 'sprinklered, so the separation is at least $D/' + fr + ' = ' + fx(req, 1) + '$ ft, or ' + roundTo(req, 0) + ' ft to the nearest foot.',
          meta: { kind: kind, L: L, W: W, spr: spr, mode: 'min' } });
      }
      const y1 = r.step(10, W - 10, 5), x2 = r.step(10, L - 10, 5), act = Math.hypot(x2, W - y1), mg = roundTo(act - req, 0);
      if (Math.abs(act - req) < 3 || Math.abs(Math.abs(act - req) % 1 - 0.5) < 0.05) again();
      return num({
        prompt: 'A rectangular floor measures ' + L + ' ft (east\u2013west) by ' + W + ' ft (north\u2013south), and the building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Exit 1 is on the west wall, ' + y1 + ' ft north of the southwest corner. Exit 2 is on the north wall, ' + x2 +
          ' ft east of the northwest corner. The invented rule requires the exits to be at least one-half of the overall diagonal apart, or one-third where sprinklered throughout, measured in a straight line. Find the actual separation minus the required separation, to the nearest foot (a negative result means the exits are too close).',
        answer: mg, tol: '0.5', unit: 'ft',
        hints: ['The straight-line distance between the exits comes from the east\u2013west and north\u2013south differences in their positions.', 'Subtract the required separation (a fraction of the floor\u2019s diagonal) from the actual separation.'],
        why: 'The two exits differ by ' + x2 + ' ft east\u2013west and ' + (W - y1) + ' ft north\u2013south, so the actual separation is $\\sqrt{' + x2 + '^2 + ' + (W - y1) + '^2} = ' + fx(act, 1) + '$ ft. The diagonal is $\\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft, so the required separation is $D/' + fr + ' = ' + fx(req, 1) + '$ ft. The difference is ' + fx(act - req, 1) + ' ft, or ' + mg + ' ft to the nearest foot.',
        meta: { kind: kind, L: L, W: W, spr: spr, y1: y1, x2: x2, mode: 'margin' } });
    }
    if (kind === 'travel') {
      const spr = r.rand() < 0.5, lim = spr ? 300 : 200, ex = r.int(14, 40), ey = r.int(10, 30), c1 = r.int(30, 110), c2 = r.int(8, 30);
      const diag = Math.hypot(ex, ey), tot = diag + c1 + c2, mg = lim - tot;
      if (mg < 3 || Math.abs((mg % 1) - 0.5) < 0.06) again();
      return num({
        prompt: 'In a Group B building (invented), the most remote point of an open office is ' + ex + ' ft east and ' + ey + ' ft north of the office door, and a person walks straight to the door. From the door the path runs ' + c1 + ' ft along a corridor and then ' + c2 + ' ft to the exit door. The building is ' + (spr ? '' : 'not ') +
          'sprinklered throughout, and the invented limit on travel distance is ' + lim + ' ft (' + (spr ? 'sprinklered' : 'unsprinklered') + '). How many more feet of travel could the path add and still meet the limit? Give your answer to the nearest foot.',
        answer: roundTo(mg, 0), tol: '0.5', unit: 'ft',
        hints: ['Travel distance is measured along the path a person walks, so the walk across the office is the hypotenuse of a right triangle.', 'Add the straight walk, the corridor and the last leg, then subtract the total from the limit.'],
        why: 'The walk across the office is $\\sqrt{' + ex + '^2 + ' + ey + '^2} = ' + fx(diag, 1) + '$ ft. The total path is ' + fx(diag, 1) + ' + ' + c1 + ' + ' + c2 + ' = ' + fx(tot, 1) + ' ft. The limit is ' + lim + ' ft, so ' + fx(mg, 1) + ' ft remain, or ' + roundTo(mg, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, ex: ex, ey: ey, c1: c1, c2: c2, spr: spr } });
    }
    if (kind === 'widthmc') {
      for (let t = 0; t < 60; t++) {
        const ns = r.pick([2, 3]), N = ns * r.int(60, 400), right = Math.max(0.3 * N / ns, 44), w1 = 0.2 * N / ns, w2 = 0.3 * N, w3 = 44;
        if (!(0.3 * N / ns > 44) || !spread([right, w1, w2, w3], 0.03)) continue;
        return k14Mc(r, {
          prompt: 'A story of an office building (invented) has an occupant load of ' + fmtc(N, 0) + ', shared equally among ' + ns + ' exit stairs. The invented egress width factors are 0.3 in. per occupant for stairs and 0.2 in. per occupant for other components such as doors, and no stair may be narrower than 44 in. What is the least width of each stair?',
          right: fx(right, 1) + ' in.', wrong: [
            { t: fx(w1, 1) + ' in.', why: 'it used the 0.2 in. factor for doors and other components instead of the 0.3 in. factor for stairs.' },
            { t: fx(w2, 1) + ' in.', why: 'it applied the factor to the whole load, but each stair serves only its share of the occupants.' },
            { t: '44.0 in.', why: 'it used only the minimum width, but the calculated width is larger and governs.' }],
          hints: ['Decide which factor applies to stairs, and which share of the load each stair serves.', 'Multiply the share by the stair factor and compare the result with the 44-in. minimum.'],
          why: 'Each stair serves ' + fmtc(N, 0) + '/' + ns + ' = ' + fmtc(N / ns, 0) + ' occupants, and the stair factor is 0.3 in., so the width is ' + fx(right, 1) + ' in., which is more than the 44-in. minimum.',
          meta: { kind: kind, N: N, ns: ns, right: fx(right, 1) + ' in.' } });
      }
      again();
    }
    if (kind === 'parts') {
      const defs = { 'Exit access': 'the part that leads to an exit: rooms, aisles, corridors and the doors between them', 'Exit': 'the protected part that carries a person to the outside, such as an enclosed exit stair, an exit passageway or an exterior exit door at the level of discharge', 'Exit discharge': 'the part between the end of an exit and a public way', 'Public way': 'the street or similar open space that the discharge leads to' };
      const els = [['an enclosed exit stair with rated walls', 'Exit'], ['a corridor that leads from a classroom door to an exit stair', 'Exit access'], ['the walk that leads from the building\u2019s exterior exit door to the public street', 'Exit discharge'],
        ['an aisle between desks in an open office', 'Exit access'], ['an exterior exit door at the level of discharge', 'Exit'], ['a fenced yard that leads from an exit door to the street', 'Exit discharge'],
        ['a rated exit passageway that leads from an exit stair to the building\u2019s exterior door', 'Exit'], ['the open floor and the room doors that lead occupants to a corridor', 'Exit access']];
      const q = r.pick(els);
      return k14Mc(r, {
        prompt: 'A means of egress has an exit access, an exit and an exit discharge, and ends at a public way. In a building (invented), which part of the means of egress is ' + q[0] + '?',
        right: q[1], wrong: Object.keys(defs).filter(function (k) { return k !== q[1]; }).map(function (k) { return { t: k, why: 'it is ' + defs[k] + ', which does not describe this element.' }; }),
        hints: ['Recall what each part of a means of egress covers, from the occupant\u2019s room to the street.', 'The exit is the protected part; the exit access leads to it and the exit discharge leads away from it.'],
        why: 'The ' + q[1].toLowerCase() + ' is ' + defs[q[1]] + ', which describes ' + q[0] + '.', meta: { kind: kind, element: q[0], right: q[1] } });
    }
    // hot: click the candidate location for the second exit that meets the separation rule
    const L = r.step(100, 200, 10), W = r.step(60, 100, 10), spr = r.rand() < 0.5, fr = spr ? 3 : 2, D = Math.hypot(L, W), req = D / fr, y1 = r.step(15, W - 15, 5);
    const sc = Math.min(560 / L, 270 / W), X0 = 70, Y0 = 50;
    const px = function (p) { return [X0 + p[0] * sc, Y0 + (W - p[1]) * sc]; };
    const perim = function () {
      const e = r.int(0, 3);
      if (e === 0) return [0, r.step(5, W - 5, 5)]; if (e === 1) return [r.step(5, L - 5, 5), W]; if (e === 2) return [L, r.step(5, W - 5, 5)]; return [r.step(5, L - 5, 5), 0];
    };
    let cand = null;
    for (let t = 0; t < 800 && !cand; t++) {
      const cs = [perim(), perim(), perim(), perim(), perim()], ds = cs.map(function (c) { return k14Dist(c, [0, y1]); });
      const good = ds.filter(function (x) { return x >= 1.08 * req; }).length, bad = ds.filter(function (x) { return x <= 0.92 * req; }).length;
      if (good !== 1 || bad !== 4) continue;
      let okp = true;
      const P = cs.map(px).concat([px([0, y1])]);
      for (let i = 0; i < P.length && okp; i++) for (let j = i + 1; j < P.length; j++) if (k14Dist(P[i], P[j]) < 34) { okp = false; break; }
      if (okp) cand = cs;
    }
    if (!cand) again();
    const ds = cand.map(function (c) { return k14Dist(c, [0, y1]); }), win = ds.findIndex(function (x) { return x >= req; });
    const d = dw(720, Math.round(Y0 + W * sc + 70), 'Floor plan with five candidate locations for the second exit (not to scale)');
    d.shapes.push(sRect(null, X0, Y0, L * sc, W * sc, { weight: 3 }));
    const e1 = px([0, y1]);
    d.shapes.push(sRect(null, e1[0] - 5, e1[1] - 12, 10, 24, { fill: 'solid', weight: 2 }));
    d.shapes.push(sText(e1[0] + 12, e1[1], 'Exit 1', { size: 14 }));
    cand.forEach(function (c, j) { const p = px(c); d.shapes.push(sCircle('exit-' + k14LET[j].toLowerCase(), p[0], p[1], 13, { weight: 2, label: k14LET[j], fill: 'white' })); });
    d.shapes.push(sNorth(680, 40, 12));
    d.shapes.push(sDim(X0, Y0 + W * sc + 30, X0 + L * sc, Y0 + W * sc + 30, L + ' ft', 0));
    return hot({
      prompt: 'The rectangular floor below measures ' + L + ' ft by ' + W + ' ft and is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Exit 1 is on the west wall, ' + y1 + ' ft north of the southwest corner. A second exit is required at one of five candidate locations on the walls, lettered A to E. The invented rule says the two exits must be at least one-half of the overall diagonal of the floor apart, or one-third where sprinklered throughout, measured in a straight line. The positions of the candidates, in feet east and north of the southwest corner, are:\n\n' +
        k14Md(['Candidate', 'East (ft)', 'North (ft)'], cand.map(function (c, j) { return [k14LET[j], String(c[0]), String(c[1])]; })) + '\nClick the candidate location that meets the separation rule.',
      drawing: d, answer: ['exit-' + k14LET[win].toLowerCase()],
      hints: ['Find the required separation first: the overall diagonal of the floor times ' + (spr ? 'one-third' : 'one-half') + '.', 'Measure the straight-line distance from exit 1 to each candidate with the east and north differences.'],
      why: 'The diagonal is $\\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft, so the required separation is $D/' + fr + ' = ' + fx(req, 1) + '$ ft. The distances from exit 1 are ' + ds.map(function (x, j) { return k14LET[j] + ' ' + fx(x, 1) + ' ft'; }).join(', ') + '. Only ' + k14LET[win] + ' is at least ' + fx(req, 1) + ' ft away.',
      meta: { kind: 'hot-separation', L: L, W: W, spr: spr, y1: y1, cands: cand } });
  };

  // ===== C14-07: fire separation =====
  const k14SepT = { AB: 2, AF: 3, AM: 2, AR: 2, AS: 3, BF: 2, BM: 1, BR: 2, BS: 1, FM: 2, FR: 3, FS: 1, MR: 2, MS: 1, RS: 3 };
  const k14GL = ['A', 'B', 'F', 'M', 'R', 'S'];
  const k14Sep = function (a, b, spr) { if (a === b) return 0; const v = k14SepT[[a, b].sort().join('')]; return spr ? Math.max(1, v - 1) : v; };
  const k14Door = function (wall, cat) { return wall >= 3 ? 3 : wall >= 2 ? 1.5 : wall >= 1 ? (cat === 'exit' ? 1 : 0.75) : 0; };
  const k14SepMat = function () { return '\n\n' + k14Md([''].concat(k14GL.map(function (g) { return 'Group ' + g; })), k14GL.map(function (a) { return ['Group ' + a].concat(k14GL.map(function (b) { return String(k14Sep(a, b, false)); })); })) + '\n'; };
  const k14DoorTab = k14Md(['Wall rating', 'Required door (fire-protection) rating'], [['3 h', '3 h'], ['2 h', '1.5 h'], ['1 h, exit or shaft enclosure', '1 h'], ['1 h, any other wall', '0.75 h']]);
  const k14SprRule = 'Where the building is sprinklered throughout, each required separation between occupancies is reduced by 1 h, but not below 1 h.';

  G['C14-07'] = function (r) {
    const kind = r.pick(['sep', 'openings', 'door', 'schedule', 'hot']);
    if (kind === 'sep') {
      const g = k14Take(r, k14GL, 2), spr = r.rand() < 0.5, tf = r.pick([1, 2]), sh = k14Sep(g[0], g[1], spr), ans = Math.max(sh, tf);
      return num({
        prompt: 'A building (invented) has a Group ' + g[0] + ' occupancy on the first story and a Group ' + g[1] + ' occupancy on the second story. The invented table below gives the required fire-resistance rating, in hours, of the separation between two occupancies.' + k14SepMat() + k14SprRule +
          ' The building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. The floor between the stories is also the floor construction of the building\u2019s type, which requires a rating of ' + tf + ' h, and the floor must satisfy both requirements. How many hours of fire resistance must the floor have?',
        answer: ans, tol: '0', unit: 'hours',
        hints: ['Find the separation between Group ' + g[0] + ' and Group ' + g[1] + ' in the table, and apply the sprinkler reduction if it applies.', 'The floor must meet the larger of the separation rating and the floor rating that the type of construction requires.'],
        why: 'The table gives ' + k14Sep(g[0], g[1], false) + ' h between Group ' + g[0] + ' and Group ' + g[1] + '.' + (spr ? ' With sprinklers throughout it is reduced by 1 h but not below 1 h, which gives ' + sh + ' h.' : ' The building is not sprinklered, so ' + sh + ' h applies.') + ' The floor must also have ' + tf + ' h for the type of construction, and the larger governs: ' + ans + ' h.',
        meta: { kind: kind, g: g, spr: spr, tf: tf } });
    }
    if (kind === 'openings') {
      const L = r.step(40, 120, 5), H = r.pick([10, 12, 14]), nd = r.int(1, 4), nw = r.int(0, 4), wa = r.pick([[4, 5], [3, 4], [5, 6]]);
      const lim = 0.25 * L * H, used = nd * 21 + nw * wa[0] * wa[1], left = lim - used, ans = k14Dn(left / 21);
      if (ans < 1 || ans > 9 || Math.abs(left / 21 - Math.round(left / 21)) < 0.04 && left / 21 > 0) again();
      return num({
        prompt: 'A fire barrier in a building (invented) is ' + L + ' ft long and ' + H + ' ft high. In this problem the total area of openings in the wall may be no more than 25% of the wall\u2019s area. The wall already has ' + nd + (nd === 1 ? ' door' : ' doors') + ' of 3 ft by 7 ft' + (nw ? ' and ' + nw + (nw === 1 ? ' window' : ' windows') + ' of ' + wa[0] + ' ft by ' + wa[1] + ' ft' : '') +
          '. How many more 3-ft by 7-ft doors can be added without exceeding the limit? Give the greatest whole number of doors.',
        answer: ans, tol: '0', unit: 'doors',
        hints: ['Find the largest total area of openings the wall may have, then subtract the area of the openings already in it.', 'Divide the remaining area by 21 ft\u00b2, the area of one door, and round down.'],
        why: 'Wall area = ' + L + ' \u00d7 ' + H + ' = ' + fmtc(L * H, 0) + ' ft\u00b2, and 25% of it is ' + fx(lim, 1) + ' ft\u00b2. Existing openings: ' + nd + ' \u00d7 21' + (nw ? ' + ' + nw + ' \u00d7 ' + wa[0] * wa[1] : '') + ' = ' + used + ' ft\u00b2. The remaining area is ' + fx(left, 1) + ' ft\u00b2, which is ' + fx(left / 21, 2) + ' doors, so ' + ans + ' more doors fit.',
        meta: { kind: kind, L: L, H: H, nd: nd, nw: nw, wa: wa } });
    }
    if (kind === 'door' || kind === 'schedule') {
      const spr = r.rand() < 0.5;
      if (kind === 'door') {
        const stair = r.rand() < 0.5;
        let wall, cat, desc, ctx;
        if (stair) { const n = r.int(2, 6); wall = n >= 4 ? 2 : 1; cat = 'exit'; desc = 'the enclosure of an exit stair that connects ' + n + ' stories'; ctx = 'In this problem an exit stair enclosure that connects 4 or more stories must be rated 2 h, and one that connects fewer than 4 stories must be rated 1 h.'; }
        else { const g = k14Take(r, k14GL, 2); wall = k14Sep(g[0], g[1], spr); cat = 'other'; desc = 'the wall that separates a Group ' + g[0] + ' occupancy from a Group ' + g[1] + ' occupancy in a building that is ' + (spr ? '' : 'not ') + 'sprinklered throughout'; ctx = 'The invented table gives the required rating of the separation between two occupancies, in hours.' + k14SepMat() + k14SprRule; }
        const right = k14Door(wall, cat), vals = [3, 1.5, 1, 0.75], labs = { 3: 'a 3 h wall', 1.5: 'a 2 h wall', 1: 'a 1 h exit or shaft enclosure', 0.75: 'any other 1 h wall' };
        const wr = vals.filter(function (v) { return v !== right; }).map(function (v) {
          return { t: k14Hrs(v), why: v === wall ? 'it gives the door the same 1 h rating as the wall, but a 1 h wall that is not an exit or shaft enclosure takes a 0.75 h door.' :
            'it is the door rating for ' + labs[v] + ', not for this wall, which is rated ' + wall + ' h' + (wall === 1 ? (cat === 'exit' ? ' and is an exit or shaft enclosure' : ' and is not an exit or shaft enclosure') : '') + '.' };
        });
        return k14Mc(r, {
          prompt: 'A door will be placed in ' + desc + '. ' + ctx + ' The invented table of door ratings by wall rating is:\n\n' + k14DoorTab + '\nWhat fire-protection rating must the door have?',
          right: k14Hrs(right), wrong: wr,
          hints: ['First find the wall\u2019s required rating, then use the door table.', 'For a 1 h wall, check whether the wall is an exit or shaft enclosure or any other wall.'],
          why: 'The wall must be rated ' + wall + ' h' + (stair ? '' : ' (from the separation table' + (spr ? ' with the sprinkler reduction' : '') + ')') + ', and it is ' + (cat === 'exit' ? 'an exit or shaft enclosure' : 'not an exit or shaft enclosure') + '. The door table gives ' + k14Hrs(right) + '.',
          meta: { kind: kind, stair: stair, wall: wall, cat: cat, right: k14Hrs(right) } });
      }
      const types = k14Take(r, ['stair', 'corr', 'occ', 'tenant', 'fire'], 4), g = k14Take(r, k14GL, 2), n = r.int(2, 6);
      const name = { stair: 'Exit stair enclosure connecting ' + n + ' stories', corr: 'Corridor wall', occ: 'Wall between Group ' + g[0] + ' and Group ' + g[1], tenant: 'Tenant separation wall', fire: 'Fire wall' };
      const wallOf = { stair: n >= 4 ? 2 : 1, corr: spr ? 0 : 1, occ: k14Sep(g[0], g[1], spr), tenant: 1, fire: 3 };
      const catOf = { stair: 'exit', corr: 'other', occ: 'other', tenant: 'other', fire: 'other' };
      const rows = types.map(function (t) { return [name[t], { v: wallOf[t], tol: 0 }, { v: k14Door(wallOf[t], catOf[t]), tol: 0 }]; });
      const rules = '- An exit stair enclosure connecting 4 or more stories is rated 2 h; one connecting fewer than 4 stories is rated 1 h.\n- Corridor walls are rated 1 h in a building that is not sprinklered throughout, and no rating is required in a building that is sprinklered throughout.\n- Tenant separation walls are rated 1 h.\n- A fire wall is rated 3 h.\n- A wall between two occupancies is rated from the separation table below.\n';
      return tb({
        prompt: 'A building (invented) is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Use these invented rules to fill in the rating of each wall, in hours, and the fire-protection rating of a door in it (enter 0 where nothing is required).\n\n' + rules + '\nSeparation between two occupancies, in hours:' + k14SepMat() + k14SprRule + '\nDoor ratings by wall rating:\n\n' + k14DoorTab,
        header: ['Wall', 'Wall rating (h)', 'Door rating (h)'], rows: rows,
        hints: ['Find each wall\u2019s rating from the rules (and the separation table for the wall between occupancies), then look up its door in the door table.', 'A 1 h wall has a 1 h door only if it is an exit or shaft enclosure; any other 1 h wall takes a 0.75 h door.'],
        why: types.map(function (t) { return name[t] + ': ' + wallOf[t] + ' h wall, ' + k14Door(wallOf[t], catOf[t]) + ' h door'; }).join('; ') + '.',
        meta: { kind: kind, spr: spr, rows: types.map(function (t) { return { t: t, n: n, g: g }; }) } });
    }
    // hot: click the wall that needs the greatest rating of separation between the uses shown
    const spr = r.rand() < 0.5, cx = [30, 238, 446], cy = [30, 158], cw = 190, ch = 110, gp = 18;
    let gr = null, walls = null, top = null, mx = 0;
    for (let t = 0; t < 300 && !top; t++) {
      const g6 = [0, 1, 2, 3, 4, 5].map(function () { return r.pick(k14GL); }), ws = [];
      for (let row = 0; row < 2; row++) for (let c = 0; c < 2; c++) ws.push({ a: row * 3 + c, b: row * 3 + c + 1, x: cx[c] + cw, y: cy[row], w: gp, h: ch });
      for (let c = 0; c < 3; c++) ws.push({ a: c, b: c + 3, x: cx[c], y: cy[0] + ch, w: cw, h: gp });
      ws.forEach(function (q, k) { q.id = 'wall-' + (k + 1); q.h2 = k14Sep(g6[q.a], g6[q.b], spr); });
      const m = Math.max.apply(null, ws.map(function (q) { return q.h2; })), tp = ws.filter(function (q) { return q.h2 === m; });
      if (tp.length === 1 && m >= 1) { gr = g6; walls = ws; top = tp; mx = m; }
    }
    if (!top) again();
    const d = dw(700, 300, 'Plan of a story with six spaces (not to scale)');
    gr.forEach(function (g, k) { const c = k % 3, row = Math.floor(k / 3); d.shapes.push(sRect(null, cx[c], cy[row], cw, ch, { weight: 1 })); d.shapes.push(sText(cx[c] + cw / 2, cy[row] + ch / 2, 'Group ' + g, { anchor: 'middle', size: 16 })); });
    [0, 1].forEach(function (c) { d.shapes.push(sRect(null, cx[c] + cw, cy[0] + ch, gp, gp, { fill: 'solid' })); });
    walls.forEach(function (q) { d.shapes.push(sRect(q.id, q.x, q.y, q.w, q.h, { fill: 'solid', weight: 2 })); });
    d.shapes.push(sNorth(672, 40, 12));
    return hot({
      prompt: 'The plan shows six spaces of one story, each labeled with its occupancy group, and seven walls between them. The invented table gives the required rating of the separation between two occupancies, in hours; two spaces of the same group need no separation.' + k14SepMat() + k14SprRule +
        ' The building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Click the wall that must be a fire barrier with the greatest required rating.',
      drawing: d, answer: [top[0].id],
      hints: ['Read the groups on both sides of each wall and look up that pair in the table.', 'Apply the sprinkler reduction to every pair before comparing, and treat a wall between two spaces of the same group as needing none.'],
      why: 'The required ratings are ' + walls.map(function (q) { return q.id.replace('wall-', 'wall ') + ' (Group ' + gr[q.a] + ' and Group ' + gr[q.b] + ') ' + q.h2 + ' h'; }).join('; ') + '. The greatest is ' + mx + ' h, for ' + top[0].id.replace('wall-', 'wall ') + '.',
      meta: { kind: 'hot-wall', spr: spr, groups: gr, walls: walls.map(function (q) { return { id: q.id, a: q.a, b: q.b }; }) } });
  };

  // ===== C14-08: sprinklers and their effect on the code =====
  const k14Spr = [
    { stem: 'In this problem\u2019s rules, a Group B building that is sprinklered throughout gets a travel-distance limit of 300 ft instead of 200 ft and a minimum exit separation of one-third of the diagonal instead of one-half. Which statement about the effect of sprinklers is correct?',
      right: 'Sprinklering throughout lengthens the allowed travel distance and shortens the required separation of two exits, but the building still needs the number of exits its occupant load requires.',
      wrong: [{ t: 'Sprinklers replace a required second exit, so a building that is sprinklered throughout may have one exit at any occupant load.', why: 'sprinkler credits relax travel distance and separation; they do not remove the exits that the occupant load requires.' },
        { t: 'Sprinklers lengthen the allowed travel distance but leave the required separation of the exits at one-half of the diagonal.', why: 'the problem\u2019s rules also reduce the separation to one-third of the diagonal where sprinklered throughout.' },
        { t: 'Sprinklers increase the required separation of the exits to two-thirds of the diagonal, so the exits must be farther apart.', why: 'the rule goes the other way: a sprinklered building needs less separation, one-third of the diagonal.' }] },
    { stem: 'Which statement about the limits of a sprinkler credit is correct?',
      right: 'A credit that depends on sprinklers throughout assumes a system that is designed and installed to the standard and kept in service, so the credit is only as reliable as the system\u2019s maintenance and supervision.',
      wrong: [{ t: 'The credits apply in full where only the corridors are sprinklered.', why: 'the credits require sprinklers throughout the building.' },
        { t: 'Sprinkler credits can always be combined, so one system may be used to take every increase and every reduction that the code offers.', why: 'the adopted code names provisions in which the same system may not be credited twice for the same purpose.' },
        { t: 'Once the building is approved, the credits remain even if the system is later shut off for years.', why: 'the code requires supervision and maintenance because the credits depend on the system working.' }] },
    { stem: 'A large Group S building is divided into two fire areas by a rated fire barrier. In this problem automatic sprinklers are required when a fire area exceeds 12,000 ft\u00b2. Which statement is correct?',
      right: 'Each fire area is compared with the 12,000 ft\u00b2 threshold separately, so the division can keep both below it, at the cost of the rated barrier and its openings.',
      wrong: [{ t: 'The whole building\u2019s area is compared with the threshold, so dividing it changes nothing.', why: 'the threshold applies to the fire area, which is bounded by the rated construction.' },
        { t: 'A fire barrier removes the need for any exits from the fire area it encloses.', why: 'a barrier divides fire areas; exits are still required by occupant load.' },
        { t: 'Any partition divides the building into fire areas, whether or not it is rated.', why: 'a fire area is enclosed by exterior walls, fire walls, fire barriers and horizontal assemblies, not by ordinary partitions.' }] },
    { stem: 'Which statement about sprinklers and fire alarm systems is correct?',
      right: 'Water flowing in the sprinkler pipes operates the building\u2019s alarm, yet a manual fire alarm system may still be required by the occupant load or occupancy.',
      wrong: [{ t: 'A sprinkler system makes any manual fire alarm system unnecessary.', why: 'alarm thresholds are separate provisions, set by occupancy and occupant load.' },
        { t: 'A fire alarm system holds a fire small by discharging water from heads near the fire.', why: 'that describes sprinklers; an alarm warns occupants and calls for help.' },
        { t: 'Alarms need only audible signals because occupants who cannot hear are not a code concern.', why: 'notification appliances must include visible signals so that people who cannot hear are alerted.' }] },
    { stem: 'A story is larger than its allowable area per story. The owner asks whether adding sprinklers throughout can help. Which statement is correct?',
      right: 'Yes: the allowable area per story is $A_t(1 + I_f + I_s)$, so a sprinkler increase $I_s$ enlarges it and may bring the story within the limit.',
      wrong: [{ t: 'No: sprinklers increase only the allowable height and stories, never the area.', why: 'the problem\u2019s rules add $I_s$ to the area factor as well as adding a story and 20 ft of height.' },
        { t: 'Yes, but only if the building gives up its frontage increase, because the two increases cannot be combined.', why: 'the formula adds $I_f$ and $I_s$ together.' },
        { t: 'Yes, because the sprinkler increase replaces the tabular area with one fixed area that is the same for every group.', why: 'in this problem the increase is added to the factor that multiplies each group\u2019s own tabular area; it does not replace it.' }] }
  ];

  G['C14-08'] = function (r) {
    const kind = r.pick(['margin', 'sepdiff', 'heads', 'compare', 'concept']);
    if (kind === 'margin') {
      const L = r.step(100, 240, 10), Wd = r.step(60, 140, 10), P = 2 * (L + Wd), F = r.step(Math.round(P * 0.35 / 10) * 10, Math.round(P * 0.85 / 10) * 10, 10), W = r.pick([20, 24, 26, 30]);
      if (F / P <= 0.3) again();
      const If = (F / P - 0.25) * W / 30, a = L * Wd; // the story fills the whole plan, so its area follows from the dimensions
      const atLo = Math.ceil(Math.max(3000, (a + 500) / (3 + If) + 1) / 500) * 500, atHi = Math.floor(a / ((1 + If) * 1.05) / 500) * 500;
      if (atHi < atLo) again();
      const At = r.step(atLo, atHi, 500), A1 = At * (1 + If), A2 = At * (1 + If + 2);
      if (a >= A2 - 500) again();
      const ans = roundTo(A2 - a, 0);
      return num({
        prompt: 'A one-story Group B building ' + L + ' ft by ' + Wd + ' ft has ' + F + ' ft of its perimeter facing a public way or open space ' + W + ' ft wide. The tabular area is $A_t$ = ' + fmtc(At, 0) + ' ft\u00b2 (invented). Use $I_f = \\left(\\dfrac{F}{P} - 0.25\\right)\\dfrac{W}{30}$ (with $W$ no more than 30 ft), the sprinkler increase $I_s = 2.0$ for a building sprinklered throughout, and $A_a = A_t(1 + I_f + I_s)$. The single story fills the whole plan, so it is ' +
          fmtc(a, 0) + ' ft\u00b2, which is more than the unsprinklered allowable area. How many ft\u00b2 below the sprinklered allowable area is the story? Round only at the end, to the nearest whole ft\u00b2.',
        answer: ans, tol: '1', unit: 'ft\u00b2',
        hints: ['Find the perimeter, then $F/P$ and the frontage increase $I_f$.', 'Compute the sprinklered allowable area $A_t(1 + I_f + I_s)$ and subtract the area of the story.'],
        why: '$P = 2(' + L + ' + ' + Wd + ') = ' + P + '$ ft, so $F/P = ' + fx(F / P, 4) + '$ and $I_f = (' + fx(F / P, 4) + ' - 0.25)(' + W + '/30) = ' + fx(If, 4) + '$. Unsprinklered, $A_a = ' + fmtc(A1, 0) + '$ ft\u00b2, less than the story. Sprinklered, $A_a = ' + fmtc(At, 0) + '(1 + ' + fx(If, 4) + ' + 2) = ' + fmtc(A2, 0) + '$ ft\u00b2. The story is ' + fmtc(A2 - a, 0) + ' ft\u00b2 below it.',
        meta: { kind: kind, L: L, W: Wd, F: F, Wq: W, At: At, a: a } });
    }
    if (kind === 'sepdiff') {
      const L = r.step(90, 220, 10), W = r.step(50, 110, 10), D = Math.hypot(L, W), diff = D / 2 - D / 3;
      if (Math.abs((D / 6) % 1 - 0.5) < 0.06) again();
      return num({
        prompt: 'A rectangular floor of a Group B building (invented) measures ' + L + ' ft by ' + W + ' ft. Two exits are required. The invented rule requires them to be at least one-half of the floor\u2019s overall diagonal apart, or one-third of the diagonal where the building is sprinklered throughout. By how many feet may the required separation be reduced if the designer sprinklers the building throughout? Give your answer to the nearest foot.',
        answer: roundTo(diff, 0), tol: '0.5', unit: 'ft',
        hints: ['Find the overall diagonal first.', 'Compute the required separation for each condition, one-half and one-third of the diagonal, and subtract.'],
        why: '$D = \\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft. Unsprinklered, the separation is $D/2 = ' + fx(D / 2, 1) + '$ ft; sprinklered, $D/3 = ' + fx(D / 3, 1) + '$ ft. The reduction is ' + fx(diff, 1) + ' ft, or ' + roundTo(diff, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, L: L, W: W } });
    }
    if (kind === 'heads') {
      const S = r.pick([12, 15]), C = r.pick([100, 130, 168]), L = r.step(20, 90, 2), W = r.step(14, 50, 2);
      let best = Infinity;
      for (let nx = 1; nx <= 60; nx++) for (let ny = 1; ny <= 60; ny++) { if (L / nx <= S && W / ny <= S && (L / nx) * (W / ny) <= C && nx * ny < best) best = nx * ny; }
      if (best < 4 || best > 70) again();
      let nxb = 0, nyb = 0;
      for (let nx = 1; nx <= 60; nx++) for (let ny = 1; ny <= 60; ny++) if (nx * ny === best && L / nx <= S && W / ny <= S && (L / nx) * (W / ny) <= C && !nxb) { nxb = nx; nyb = ny; }
      return num({
        prompt: 'A rectangular room of a storage building (invented) measures ' + L + ' ft by ' + W + ' ft. Sprinkler heads are laid out on a regular grid of equal rectangular cells, one head at the center of each cell. In this problem the spacing between heads may be at most ' + S + ' ft in each direction, and each head may cover at most ' + C +
          ' ft\u00b2 (the area of its cell). What is the fewest number of heads that satisfies both limits? Give a whole number of heads.',
        answer: best, tol: '0', unit: 'heads',
        hints: ['Choose the number of columns and rows so that each cell is no more than ' + S + ' ft on a side.', 'Then check the area of a cell against ' + C + ' ft\u00b2, and add a row or column until it passes; try the options for the smallest product.'],
        why: 'The grid needs at least ' + k14Up(L / S) + ' columns and ' + k14Up(W / S) + ' rows for spacing, but the cell area must also be at most ' + C + ' ft\u00b2. The fewest total is ' + nxb + ' columns by ' + nyb + ' rows = ' + best + ' heads: the cells are ' + fx(L / nxb, 2) + ' ft by ' + fx(W / nyb, 2) + ' ft, or ' + fx(L / nxb * W / nyb, 1) + ' ft\u00b2 each.',
        meta: { kind: kind, S: S, C: C, L: L, W: W } });
    }
    if (kind === 'compare') {
      const H = r.pick([40, 55, 75, 85]), S = r.int(2, 6), At = r.step(12000, 36000, 1000), If = r.step(0.1, 0.5, 0.05), L = r.step(90, 220, 10), W = r.step(50, 110, 10), D = Math.hypot(L, W), X = r.step(150, 330, 10);
      const A1 = roundTo(At * (1 + If), 0), A2 = roundTo(At * (1 + If + 2), 0);
      const t1 = roundTo(D / 2, 1), t2 = roundTo(D / 3, 1);
      if (Math.abs((D / 2) * 10 % 1 - 0.5) < 0.06 || Math.abs((D / 3) * 10 % 1 - 0.5) < 0.06) again();
      const rows = [['Allowable height (ft)', String(H), { v: H + 20, tol: 0 }], ['Allowable stories', String(S), { v: S + 1, tol: 0 }], ['Allowable area per story (ft\u00b2)', { v: A1, tol: 0 }, { v: A2, tol: 0 }],
        ['Travel-distance limit (ft)', '200', '300'], ['Does a farthest travel distance of ' + X + ' ft comply? (1 = yes, 0 = no)', { v: X <= 200 ? 1 : 0, tol: 0 }, { v: X <= 300 ? 1 : 0, tol: 0 }],
        ['Minimum separation of two exits (ft)', { v: t1, tol: 0.05 }, { v: t2, tol: 0.05 }]];
      return tb({
        prompt: 'A Group B building (invented) has a rectangular floor ' + L + ' ft by ' + W + ' ft. Its tabular limits are ' + H + ' ft in height, ' + S + ' stories and $A_t$ = ' + fmtc(At, 0) + ' ft\u00b2 per story, and its frontage increase is $I_f = ' + fx(If, 2) + '$. Complete the table of limits without and with sprinklers throughout. Sprinklers throughout add 20 ft and 1 story to the height limits and add $I_s = 2.0$ to the area factor, so $A_a = A_t(1 + I_f + I_s)$; the travel-distance limits are 200 ft and 300 ft; and the exit separation must be at least one-half of the floor\u2019s diagonal, or one-third where sprinklered. Round to the nearest 0.1 where a value is not a whole number.',
        header: ['Provision', 'Unsprinklered', 'Sprinklered throughout'], rows: rows,
        hints: ['Add the sprinkler increases to the height and the stories, and add $I_s$ inside the parentheses for the area.', 'The exit separation uses the diagonal of the floor: one-half unsprinklered, one-third sprinklered.'],
        why: 'Sprinklered: height ' + H + ' + 20 = ' + (H + 20) + ' ft; stories ' + S + ' + 1 = ' + (S + 1) + '; area ' + fmtc(At, 0) + '(1 + ' + fx(If, 2) + ' + 2) = ' + fmtc(A2, 0) + ' ft\u00b2 (unsprinklered ' + fmtc(A1, 0) + ' ft\u00b2). A travel distance of ' + X + ' ft ' + (X <= 200 ? 'meets both limits' : X <= 300 ? 'fails the 200-ft limit but meets the 300-ft limit' : 'fails both limits') + '. The diagonal is ' + fx(D, 1) + ' ft, so the separation is ' + fx(t1, 1) + ' ft unsprinklered and ' + fx(t2, 1) + ' ft sprinklered.',
        meta: { kind: kind, H: H, S: S, At: At, If: If, L: L, W: W, X: X } });
    }
    const q = r.pick(k14Spr), wr = k14Take(r, q.wrong, 3);
    return k14Mc(r, { prompt: q.stem + ' (Choose the one best answer.)', right: q.right, wrong: wr,
      hints: ['Check each statement against the rules given in the question rather than against what sounds reasonable.', 'Eliminate any statement that claims more than sprinklers, fire barriers or alarms actually do.'],
      why: 'The correct statement is: ' + q.right, meta: { kind: kind, stem: q.stem } });
  };

  // ===== C14-09: accessibility, the 2010 ADA Standards =====
  const k14Cls = function (s) { return s <= 1 / 20 + 1e-12 ? 'walk' : s <= 1 / 12 + 1e-12 ? 'ramp' : 'steep'; };
  const k14ClsT = { walk: 'a walking surface with no ramp requirements', ramp: 'a ramp, which must meet the ramp provisions', steep: 'too steep: steeper than the 1:12 maximum for a ramp' };
  const k14SlopeIn = function (r, cls) { return cls === 'walk' ? r.step(0.025, 0.045, 0.001) : cls === 'ramp' ? r.step(0.058, 0.076, 0.001) : r.step(0.092, 0.12, 0.001); };

  G['C14-09'] = function (r) {
    const kind = r.pick(['percent', 'ratio', 'classify', 'cross', 'door', 'hot']);
    if (kind === 'percent' || kind === 'ratio' || kind === 'classify') {
      const cls = r.pick(['walk', 'ramp', 'steep']), L = r.step(18, 70, 2), s0 = k14SlopeIn(r, cls), dl = roundTo(s0 * L, 2), e1 = r.step(98, 104, 0.01), up = r.rand() < 0.5, e2 = roundTo(up ? e1 + dl : e1 - dl, 2);
      const s = dl / L, x = 1 / s;
      if (dl < 0.25) again();
      const desc = 'A segment of an outdoor route runs from point A, elevation ' + fx(e1, 2) + ' ft, to point B, elevation ' + fx(e2, 2) + ' ft, over a horizontal distance of ' + L + ' ft.';
      if (kind === 'percent') {
        return num({
          prompt: desc + ' Find the running slope of the segment as a percent, to the nearest 0.1%.',
          answer: fx(100 * s, 1), tol: '0.05', unit: '%',
          hints: ['The running slope is the change in elevation divided by the horizontal distance, not the other way around.', 'Subtract the two elevations, divide by ' + L + ' ft, and multiply by 100.'],
          why: 'The change in elevation is |' + fx(e2, 2) + ' \u2212 ' + fx(e1, 2) + '| = ' + fx(dl, 2) + ' ft. The slope is ' + fx(dl, 2) + '/' + L + ' = ' + fx(s, 4) + ', or ' + fx(100 * s, 1) + '%.',
          meta: { kind: kind, e1: e1, e2: e2, L: L } });
      }
      if (kind === 'ratio') {
        return num({
          prompt: desc + ' Express the running slope as 1:x, where x is the horizontal run for each 1 unit of rise. Give x to the nearest 0.1.',
          answer: fx(x, 1), tol: '0.1', unit: '',
          hints: ['Slope as a ratio puts 1 unit of rise over x units of run, so x is the run divided by the rise.', 'Divide ' + L + ' ft by the change in elevation.'],
          why: 'The rise is |' + fx(e2, 2) + ' \u2212 ' + fx(e1, 2) + '| = ' + fx(dl, 2) + ' ft over a run of ' + L + ' ft, so $x = ' + L + '/' + fx(dl, 2) + ' = ' + fx(x, 1) + '$ and the slope is 1:' + fx(x, 1) + '.',
          meta: { kind: kind, e1: e1, e2: e2, L: L } });
      }
      const pct = 100 * s, mk = function (p, rt, c) { return fx(p, 1) + '% (1:' + fx(rt, 1) + '), ' + k14ClsT[c]; };
      const right = mk(pct, x, cls), others = ['walk', 'ramp', 'steep'].filter(function (c) { return c !== cls; });
      const sinv = x / 100, winv = mk(x, 100 / x, k14Cls(sinv));
      const why = { 'ramp>walk': 'it called the segment a walking surface although it is steeper than 1:20', 'ramp>steep': 'it called the segment too steep although it is no steeper than 1:12', 'walk>ramp': 'it treated a slope no steeper than 1:20 as a ramp', 'walk>steep': 'it called a gentle slope too steep',
        'steep>walk': 'it ignored that the slope is steeper than 1:12', 'steep>ramp': 'it allowed a ramp steeper than the 1:12 maximum' };
      const wr = [{ t: winv, why: 'it inverted the slope, dividing run by rise (' + L + '/' + fx(dl, 2) + ') and reading the result as a percent.' }].concat(others.map(function (c) { return { t: mk(pct, x, c), why: why[cls + '>' + c] + '.' }; }));
      if (new Set(wr.map(function (w) { return w.t; }).concat([right])).size < 4) again();
      return k14Mc(r, {
        prompt: desc + ' The 2010 ADA Standards limit the running slope of a ramp to 1:12 (405.2); in this problem a route with a running slope no steeper than 1:20 is a walking surface, and anything steeper than 1:20 is a ramp. Which statement describes the segment correctly?',
        right: right, wrong: wr,
        hints: ['Find the running slope as rise over run, then compare it with 1:20 (5%) and 1:12 (8.33%).', 'A slope of 1:x is steeper than 1:20 when x is less than 20, and steeper than 1:12 when x is less than 12.'],
        why: 'The rise is ' + fx(dl, 2) + ' ft over ' + L + ' ft, so the slope is ' + fx(pct, 1) + '% (1:' + fx(x, 1) + '), which is ' + k14ClsT[cls] + '.',
        meta: { kind: kind, e1: e1, e2: e2, L: L, right: right } });
    }
    if (kind === 'cross') {
      const w = r.pick([4, 5, 6, 7]), allowed = w * 12 / 48, d = roundTo(allowed + r.step(0.2, 1.4, 0.05), 2), dft = d / 12, e1 = r.step(99, 103, 0.01);
      const eL = e1, eR = roundTo(e1 + roundTo(dft, 4), 4);
      return num({
        prompt: 'A walk is ' + w + ' ft wide. Its cross slope may be no steeper than 1:48 (the limit given for this problem). A survey shows that the edge on the high side is ' + fx(d, 2) + ' in. higher than the edge on the low side, measured across the full width of the walk. By how many inches must the difference be reduced to just meet the limit? Give your answer to the nearest 0.01 in.',
        answer: fx(d - allowed, 2), tol: '0.005', unit: 'in.',
        hints: ['A cross slope of 1:48 means 1 in. of fall for every 48 in. of width.', 'Convert the width to inches, divide by 48 to find the greatest allowed fall, and subtract it from the measured difference.'],
        why: 'The width is ' + w + ' \u00d7 12 = ' + (w * 12) + ' in., so the greatest allowed difference is ' + (w * 12) + '/48 = ' + fx(allowed, 2) + ' in. The measured difference is ' + fx(d, 2) + ' in., so it must be reduced by ' + fx(d, 2) + ' \u2212 ' + fx(allowed, 2) + ' = ' + fx(d - allowed, 2) + ' in.',
        meta: { kind: kind, w: w, d: d } });
    }
    if (kind === 'door') {
      const ds = [0, 1, 2].map(function () { return r.step(33.25, 36.5, 0.25); }), t = 1.75, mn = Math.min.apply(null, ds), ans = mn - t - 32;
      return num({
        prompt: 'An accessible route passes through three doors in series, with these widths between the stops: ' + ds.map(function (x) { return fx(x, 2) + ' in.'; }).join(', ') + ' Each door leaf is ' + fx(t, 2) + ' in. thick, and in this problem the clear width of a door equals the width between the stops minus the thickness of the leaf when it is open to 90\u00b0. The 2010 ADA Standards require at least 32 in. of clear width (404.2.3). The narrowest clear width on the route governs. What is that clear width minus 32 in., in inches? Give an exact answer; a negative result means the route does not comply.',
        answer: ans, tol: '0', unit: 'in.',
        hints: ['Find the clear width of each door by subtracting the leaf thickness from its width between the stops.', 'Only the narrowest door matters; subtract 32 in. from its clear width.'],
        why: 'The clear widths are ' + ds.map(function (x) { return fx(x - t, 2); }).join(', ') + ' in. The narrowest is ' + fx(mn - t, 2) + ' in., so the result is ' + fx(mn - t, 2) + ' \u2212 32 = ' + fx(ans, 2) + ' in., which ' + (ans >= 0 ? 'meets' : 'does not meet') + ' the 32-in. minimum.',
        meta: { kind: kind, ds: ds, t: t } });
    }
    // hot: click the segment of a site route that does not comply (steeper than 1:12), or that is a ramp
    const ask = r.pick(['steep', 'ramp']);
    const cats = r.shuffle(ask === 'steep' ? ['steep', 'ramp', 'ramp', 'walk', 'walk'] : ['ramp', 'steep', 'walk', 'walk', 'walk']);
    const segs = [];
    let e = r.step(98, 104, 0.01);
    const nodes = [e];
    for (let k = 0; k < 5; k++) {
      const L = r.step(24, 60, 2), s0 = k14SlopeIn(r, cats[k]), dl = roundTo(s0 * L, 2), dir = r.rand() < 0.5 ? 1 : -1, e2 = roundTo(e + dir * dl, 2), s = dl / L;
      if (k14Cls(s) !== cats[k] || dl < 0.2) again();
      segs.push({ L: L, e1: e, e2: e2, s: s, cls: cats[k] }); e = e2; nodes.push(e);
    }
    const pos = [[60, 70], [260, 70], [260, 160], [460, 160], [460, 250], [640, 250]];
    const d = dw(700, 330, 'Accessible route on a site (not to scale)');
    const rects = [[71, 59, 178, 22], [249, 81, 22, 68], [271, 149, 178, 22], [449, 171, 22, 68], [471, 239, 158, 22]];
    rects.forEach(function (q, k) { d.shapes.push(sRect('seg-' + (k + 1), q[0], q[1], q[2], q[3], { weight: 2, label: String(k + 1) })); });
    pos.forEach(function (p) { d.shapes.push(sRect(null, p[0] - 11, p[1] - 11, 22, 22, { fill: 'solid' })); });
    const lab = [[60, 40, 'middle'], [260, 40, 'middle'], [246, 160, 'end'], [486, 160, 'start'], [446, 250, 'end'], [640, 280, 'middle']];
    nodes.forEach(function (v, k) { d.shapes.push(sText(lab[k][0], lab[k][1], 'P' + (k + 1) + '  EL ' + fx(v, 2), { anchor: lab[k][2], size: 14 })); });
    const ll = [[160, 98, 'middle'], [283, 115, 'start'], [360, 190, 'middle'], [483, 205, 'start'], [550, 278, 'middle']];
    segs.forEach(function (sg, k) { d.shapes.push(sText(ll[k][0], ll[k][1], sg.L + ' ft', { anchor: ll[k][2], size: 14 })); });
    d.shapes.push(sNorth(670, 50, 14));
    const win = [];
    segs.forEach(function (sg, k) { if (sg.cls === ask) win.push('seg-' + (k + 1)); });
    const tab = k14Md(['Segment', 'From', 'To', 'Elevation at start (ft)', 'Elevation at end (ft)', 'Horizontal length (ft)'], segs.map(function (sg, k) { return [String(k + 1), 'P' + (k + 1), 'P' + (k + 2), fx(sg.e1, 2), fx(sg.e2, 2), String(sg.L)]; }));
    return hot({
      prompt: 'The site plan shows an accessible route of five numbered segments between points P1 to P6; each point carries its spot elevation (EL, in feet) and each segment its horizontal length. The data are:\n\n' + tab +
        '\nThe 2010 ADA Standards limit the running slope of a ramp to 1:12 (405.2). In this problem a route segment is a walking surface when its running slope is no steeper than 1:20, a ramp when it is steeper than 1:20 and no steeper than 1:12, and not compliant as a ramp when it is steeper than 1:12. ' +
        (ask === 'steep' ? 'Click the segment whose running slope is steeper than 1:12.' : 'Click the segment that is a ramp under these rules.'),
      drawing: d, answer: win,
      hints: ['Find each segment\u2019s running slope as the change in elevation divided by its horizontal length.', 'Compare each slope with 1:20 (5%) and 1:12 (8.33%).'],
      why: 'The running slopes are ' + segs.map(function (sg, k) { return 'segment ' + (k + 1) + ': ' + fx(Math.abs(sg.e2 - sg.e1), 2) + '/' + sg.L + ' = ' + fx(100 * sg.s, 1) + '%'; }).join('; ') + '. ' + (ask === 'steep' ? 'Only segment ' + win[0].replace('seg-', '') + ' is steeper than 8.33% (1:12).' : 'Only segment ' + win[0].replace('seg-', '') + ' is steeper than 5% (1:20) and no steeper than 8.33% (1:12).'),
      meta: { kind: 'hot-segment', ask: ask, segs: segs.map(function (sg) { return { L: sg.L, e1: sg.e1, e2: sg.e2 }; }) } });
  };

  // ===== C14-10: toilet rooms, ramps and parking =====
  const k14Park = function (N) { return N <= 25 ? 1 : N <= 50 ? 2 : N <= 75 ? 3 : N <= 100 ? 4 : N <= 150 ? 5 : N <= 200 ? 6 : N <= 300 ? 7 : N <= 400 ? 8 : N <= 500 ? 9 : 9 + k14Up((N - 500) / 100); };
  const k14ParkT = k14Md(['Total spaces in the lot', 'Minimum accessible spaces'], [['1 to 25', '1'], ['26 to 50', '2'], ['51 to 75', '3'], ['76 to 100', '4'], ['101 to 150', '5'], ['151 to 200', '6'], ['201 to 300', '7'], ['301 to 400', '8'], ['401 to 500', '9'], ['More than 500', '9, plus 1 for each 100 spaces or fraction of 100 over 500']]);
  const k14RampTxt = function (n, rise) { return n + ' runs, each rising ' + fx(rise, 1) + ' in. at a slope of 1:12 and ' + fx(rise, 1) + ' ft long, with ' + (n - 1) + (n === 2 ? ' landing' : ' landings') + ' between them'; };

  G['C14-10'] = function (r) {
    const kind = r.pick(['ramp', 'parking', 'stall', 'wc', 'layout', 'hot']);
    if (kind === 'ramp') {
      const H = r.step(14, 140, 2), runs = k14Up(H / 30), ends = r.rand() < 0.5, ans = H + 5 * (runs - 1) + (ends ? 10 : 0);
      return num({
        prompt: 'The floor of an entrance (invented) is ' + ftin(H / 12) + ' above the walk. A ramp will connect them under the 2010 ADA Standards: the running slope is no steeper than 1:12 (405.2), a run rises no more than 30 in. (405.6), and each landing is at least 60 in. long (405.7.3). Use the fewest runs, divide the rise equally among them, make each run exactly 1:12, and put a 60-in. landing between runs' +
          (ends ? ' and at the top and the bottom of the ramp' : '') + '. What is the total length of the ramp, runs and landings together, in feet? Give your answer to the nearest 0.1 ft.',
        answer: fx(ans, 1), tol: '0.05', unit: 'ft',
        hints: ['Find the number of runs from the total rise and the 30-in. limit, and round up.', 'Each inch of rise needs 12 in. (1 ft) of run at 1:12; then add 5 ft for each 60-in. landing.'],
        why: 'The rise is ' + H + ' in., so ' + H + '/30 = ' + fx(H / 30, 2) + ', rounded up to ' + runs + ' run' + (runs === 1 ? '' : 's') + ' of ' + fx(H / runs, 1) + ' in. Each run is 12 \u00d7 ' + fx(H / runs, 1) + ' = ' + fx(12 * H / runs, 1) + ' in. long, so the runs total ' + H + ' ft. Landings: ' + (runs - 1) + (ends ? ' between runs plus 2 at the ends = ' + (runs + 1) : ' between runs') + ' at 5 ft each = ' + (5 * (runs - 1 + (ends ? 2 : 0))) + ' ft. The total length is ' + fx(ans, 1) + ' ft.',
        meta: { kind: kind, H: H, ends: ends } });
    }
    if (kind === 'parking') {
      const N1 = r.int(30, 560), N2 = r.int(30, 560), k = r.pick([4, 6, 8]), a1 = k14Park(N1), a2 = k14Park(N2), v1 = k14Up(a1 / k), v2 = k14Up(a2 / k);
      if (a1 < 2 || a2 < 2 || a1 === a2) again();
      return num({
        prompt: 'A campus (invented) has two parking lots, one with ' + N1 + ' spaces and one with ' + N2 + ' spaces. The invented scoping table for accessible spaces is:\n\n' + k14ParkT + '\nIn each lot, 1 of every ' + k + ' accessible spaces, or fraction thereof, must be van accessible. Each lot is counted separately. How many van-accessible spaces are required in the two lots together? Give a whole number of spaces.',
        answer: v1 + v2, tol: '0', unit: 'spaces',
        hints: ['Find the minimum number of accessible spaces for each lot from the table, one lot at a time.', 'Divide each lot\u2019s accessible spaces by ' + k + ', round up for that lot, and then add the two lots.'],
        why: 'Lot 1: ' + N1 + ' spaces need ' + a1 + ' accessible spaces, so ' + a1 + '/' + k + ' = ' + fx(a1 / k, 2) + ', rounded up to ' + v1 + '. Lot 2: ' + N2 + ' spaces need ' + a2 + ' accessible spaces, so ' + a2 + '/' + k + ' = ' + fx(a2 / k, 2) + ', rounded up to ' + v2 + '. Together ' + (v1 + v2) + ' van-accessible spaces.',
        meta: { kind: kind, N1: N1, N2: N2, k: k } });
    }
    if (kind === 'stall') {
      const n = r.int(3, 9), aisles = k14Up(n / 2), tot = (96 * n + 60 * aisles) / 12;
      return num({
        prompt: 'A row of ' + n + ' accessible car spaces (invented layout) is laid out side by side. Each space is 96 in. wide (502.2) and each access aisle is 60 in. wide (502.3.1). Two adjacent spaces may share one aisle, which sits between them; any space left over has its own aisle. Use the fewest aisles. What is the total width of the row, spaces and aisles together, in feet? Give your answer to the nearest 0.1 ft.',
        answer: fx(tot, 1), tol: '0.05', unit: 'ft',
        hints: ['Pair the spaces so that each pair shares one aisle; an odd space needs an aisle of its own.', 'Add the widths of all spaces and all aisles in inches, then divide by 12.'],
        why: 'The ' + n + ' spaces take ' + n + ' \u00d7 96 = ' + (96 * n) + ' in. They need ' + aisles + ' aisles (' + n + '/2 rounded up), which take ' + aisles + ' \u00d7 60 = ' + (60 * aisles) + ' in. The total is ' + (96 * n + 60 * aisles) + ' in., or ' + fx(tot, 1) + ' ft.',
        meta: { kind: kind, n: n } });
    }
    if (kind === 'wc') {
      const B = r.pick([14, 15, 16]), c = r.pick([11.5, 12, 13, 14, 14.5, 15, 15.5, 18.5, 19, 20, 21, 22]), a = c - B / 2, mv = c < 16 ? 16 - c : c - 18;
      return num({
        prompt: 'In a single-user toilet room (invented), the near edge of a water closet is ' + fx(a, 1) + ' in. from the side wall, and the fixture is ' + B + ' in. wide. The 2010 ADA Standards place the centerline of the water closet 16 to 18 in. from the side wall (604.2). By how many inches must the fixture be moved to bring its centerline to the nearest limit of that range? Give your answer to the nearest 0.1 in.',
        answer: fx(mv, 1), tol: '0.05', unit: 'in.',
        hints: ['The centerline of a symmetrical fixture is half its width beyond its near edge.', 'Compare the centerline distance with 16 in. and 18 in. and find how far it is from the nearer limit.'],
        why: 'The centerline is ' + fx(a, 1) + ' + ' + B + '/2 = ' + fx(c, 1) + ' in. from the wall, ' + (c < 16 ? 'which is under the 16-in. lower limit, so the fixture moves ' + fx(mv, 1) + ' in. away from the wall.' : 'which is over the 18-in. upper limit, so the fixture moves ' + fx(mv, 1) + ' in. toward the wall.'),
        meta: { kind: kind, a: a, B: B } });
    }
    if (kind === 'layout') {
      const H = r.step(34, 120, 2), n = k14Up(H / 30), rise = H / n;
      if (n < 2) again();
      const rm = H / (n - 1), rp = H / (n + 1);
      const wr = [{ t: k14RampTxt(n - 1, rm), why: 'each run would rise ' + fx(rm, 1) + ' in., more than the 30-in. limit.' },
        { t: n + ' runs, each rising ' + fx(rise, 1) + ' in. at a slope of 1:10 and ' + fx(rise * 10 / 12, 1) + ' ft long, with ' + (n - 1) + (n === 2 ? ' landing' : ' landings') + ' between them', why: 'a 1:10 slope is steeper than the 1:12 maximum.' },
        { t: k14RampTxt(n + 1, rp), why: 'it complies but uses more runs and landings than necessary, and so is longer than the fewest-run layout.' }];
      return k14Mc(r, {
        prompt: 'An entrance (invented) is ' + H + ' in. above the walk. Under the 2010 ADA Standards a ramp has a running slope no steeper than 1:12 (405.2), a run rises no more than 30 in. (405.6), and landings are at least 60 in. long (405.7.3). Which layout complies with the fewest runs and, with that number of runs, the shortest total length?',
        right: k14RampTxt(n, rise), wrong: wr,
        hints: ['Find the fewest runs that keep each run\u2019s rise at 30 in. or less.', 'Split the rise equally, use exactly 1:12 for the shortest length, and count one landing between each pair of runs.'],
        why: H + '/30 = ' + fx(H / 30, 2) + ', so the fewest runs is ' + n + ', each rising ' + fx(rise, 1) + ' in.; at 1:12 each run is ' + fx(rise, 1) + ' ft long, with ' + (n - 1) + ' landing' + (n === 2 ? '' : 's') + ' between them.',
        meta: { kind: kind, H: H, right: k14RampTxt(n, rise) } });
    }
    // hot: a toilet room plan with five lettered elements; click the one that does not comply
    const els = ['wc', 'turn', 'door', 'disp', 'lav'], bad = r.pick(els), letters = r.shuffle([0, 1, 2, 3, 4]);
    const val = { wc: bad === 'wc' ? r.pick([14, 14.5, 19, 20]) : r.pick([16, 16.5, 17, 17.5, 18]), turn: bad === 'turn' ? r.pick([54, 56, 58]) : r.pick([60, 63, 66]), door: bad === 'door' ? r.pick([29.5, 30.5, 31]) : r.pick([32, 32.5, 34, 36]),
      disp: bad === 'disp' ? r.pick([52, 54, 56]) : r.pick([40, 44, 46, 48]), lav: bad === 'lav' ? r.pick([[30, 42], [26, 48], [28, 44]]) : r.pick([[30, 48], [32, 50], [36, 48]]) };
    const nm = { wc: 'Water closet', turn: 'Turning space', door: 'Door', disp: 'Paper towel dispenser', lav: 'Lavatory clear floor space' };
    const as = { wc: 'centerline ' + val.wc + ' in. from the side wall', turn: 'circle ' + val.turn + ' in. in diameter', door: 'clear width ' + val.door + ' in.', disp: 'operable part ' + val.disp + ' in. above the floor', lav: val.lav[0] + ' in. wide along the wall by ' + val.lav[1] + ' in. out from the wall (forward approach)' };
    const L = {}; els.forEach(function (e, k) { L[e] = k14LET[letters[k]]; });
    const x0 = 30, y0 = 40, S = 2.8, RW = 336, RH = 308, cxw = x0 + RW - val.wc * S, rt = val.turn / 2 * S;
    // plan scale: 2.8 drawing units per inch, so the room is 120 in. by 110 in.
    const d = dw(480, 470, 'Single-user toilet room, 10\u2032-0\u2033 by 9\u2032-2\u2033 (not to scale)');
    d.shapes.push(sRect(null, x0, y0, RW, RH, { weight: 4 }));
    // water closet on the east side wall: 15 in. wide by 28 in. deep, centered on its centerline
    d.shapes.push(sRect('wc', cxw - 7.5 * S, y0, 15 * S, 28 * S, { fill: 'white', weight: 2, label: L.wc }));
    // lavatory clear floor space (forward approach): width along the wall, depth out from the wall, with the lavatory on the wall at its center
    const lx = x0 + 30, lw = val.lav[0] * S, ld = val.lav[1] * S;
    d.shapes.push(sRect('lav', lx, y0, lw, ld, { fill: 'none', weight: 1, dash: true, label: L.lav }));
    d.shapes.push(sRect(null, lx + lw / 2 - 11 * S, y0, 22 * S, 18 * S, { fill: 'white', weight: 2 }));
    d.shapes.push(sRect('disp', x0, y0 + 170, 8 * S, 16 * S, { fill: 'white', weight: 2, label: L.disp }));
    d.shapes.push(sCircle('turn', x0 + RW / 2 + 37, y0 + 200, rt, { weight: 1, dash: true, label: L.turn }));
    const dl = val.door * S, dx = 148;
    d.shapes.push(sDoor(dx, y0 + RH, dl, 0));
    d.shapes.push(sZone('door', dx, y0 + RH - 4, dl, 26, { label: L.door }));
    d.shapes.push(sDim(x0, y0, x0 + RW, y0, '10\u2032-0\u2033', 14));
    d.shapes.push(sDim(x0 + RW, y0, x0 + RW, y0 + RH, '9\u2032-2\u2033', 18));
    d.shapes.push(sNorth(440, 70, 14));
    const ord = els.slice().sort(function (a, b) { return L[a] < L[b] ? -1 : 1; });
    return hot({
      prompt: 'The plan shows a single-user toilet room with five lettered elements. As built, they are:\n\n' + k14Md(['Letter', 'Element', 'As built'], ord.map(function (e) { return [L[e], nm[e], as[e]]; })) +
        '\nUse these 2010 ADA Standards values: the centerline of a water closet is 16 to 18 in. from the side wall (604.2); a wheelchair turning space is a 60-in. circle (304.3); a door has at least 32 in. of clear width (404.2.3); a clear floor space is at least 30 in. by 48 in. (305.3); and an operable part is within an unobstructed forward reach of no higher than 48 in. and no lower than 15 in. (308.2.1). The door swings out of the room. Click the element that does not comply.',
      drawing: d, answer: [bad],
      hints: ['Compare each element\u2019s as-built dimension with the value that applies to it.', 'Four of the five meet their limits; look for the dimension that falls outside its range or under its minimum.'],
      why: ord.map(function (e) { return nm[e] + ' (' + L[e] + '): ' + as[e] + (e === bad ? ', which does not comply' : ', which complies'); }).join('; ') + '. The element to click is the ' + nm[bad].toLowerCase() + ', ' + L[bad] + '.',
      meta: { kind: 'hot-toilet', bad: bad, val: val } });
  };

  // ===== C14-11: plumbing, energy and zoning codes =====
  const k14Tier = function (p, F, r1, r2) { return p <= F ? k14Up(p / r1) : F / r1 + k14Up((p - F) / r2); };

  G['C14-11'] = function (r) {
    const kind = r.pick(['fixtures', 'far', 'cover', 'buildable', 'govern', 'hot']);
    if (kind === 'fixtures') {
      const N = r.step(110, 520, 10), p = k14Up(N / 2), wc = k14Tier(p, 50, 25, 50), lv = k14Tier(p, 80, 40, 80), df = k14Up(N / 100);
      const rows = [['Persons of each sex', 'Half of the occupants, rounded up', { v: p, tol: 0 }, '\u2014'], ['Water closets', '1 per 25 persons for the first 50, then 1 per 50 for the rest', { v: wc, tol: 0 }, { v: 2 * wc, tol: 0 }],
        ['Lavatories', '1 per 40 persons for the first 80, then 1 per 80 for the rest', { v: lv, tol: 0 }, { v: 2 * lv, tol: 0 }], ['Drinking fountains', '1 per 100 persons in the building', '\u2014', { v: df, tol: 0 }]];
      return tb({
        prompt: 'A business building (invented) has an occupant load of ' + N + '. The invented plumbing ratios below apply to each sex, and the occupants are half male and half female, with the number of persons of each sex rounded up. A fixture count for each sex is the first block of persons at the first ratio plus the rest at the second ratio, with each part rounded up to a whole fixture. Drinking fountains are counted for the whole building, rounded up. Complete the table.',
        header: ['Fixture', 'Ratio (adapted for this problem)', 'For each sex', 'Both sexes'], rows: rows,
        hints: ['Find the number of persons of each sex first.', 'For a fixture with two ratios, take the first block of persons at the first ratio and the remaining persons at the second, rounding each part up before adding.'],
        why: 'Persons of each sex: ' + N + '/2 = ' + fx(N / 2, 1) + ', rounded up to ' + p + '. Water closets for each sex: ' + (p <= 50 ? p + '/25 rounded up = ' + wc : '2 for the first 50, plus ' + (p - 50) + '/50 rounded up = ' + k14Up((p - 50) / 50) + ', total ' + wc) + '; for both sexes ' + (2 * wc) + '. Lavatories for each sex: ' + (p <= 80 ? p + '/40 rounded up = ' + lv : '2 for the first 80, plus ' + (p - 80) + '/80 rounded up = ' + k14Up((p - 80) / 80) + ', total ' + lv) + '; for both sexes ' + (2 * lv) + '. Drinking fountains: ' + N + '/100 rounded up = ' + df + '.',
        meta: { kind: kind, N: N } });
    }
    if (kind === 'far') {
      const W = r.step(60, 140, 10), D = r.step(100, 200, 10), far = r.pick([1, 1.5, 2, 2.5, 3]), ex = r.step(1000, 9000, 500), A = W * D, ans = far * A - ex;
      if (ans < 1000) again();
      return num({
        prompt: 'A lot (invented) is ' + W + ' ft wide and ' + D + ' ft deep. The zoning district allows a floor area ratio (FAR) of ' + far + ', which is the total gross floor area divided by the lot area. A building with ' + fmtc(ex, 0) + ' ft\u00b2 of gross floor area already stands on the lot. How many more ft\u00b2 of gross floor area may be added? Give your answer to the nearest whole ft\u00b2.',
        answer: ans, tol: '0.5', unit: 'ft\u00b2',
        hints: ['Find the lot area, then the total gross floor area that the FAR allows.', 'Subtract the floor area that already exists.'],
        why: 'The lot is ' + W + ' \u00d7 ' + D + ' = ' + fmtc(A, 0) + ' ft\u00b2. At a FAR of ' + far + ' the allowed gross floor area is ' + far + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(far * A, 0) + ' ft\u00b2. Subtracting the existing ' + fmtc(ex, 0) + ' ft\u00b2 leaves ' + fmtc(ans, 0) + ' ft\u00b2.',
        meta: { kind: kind, W: W, D: D, far: far, ex: ex } });
    }
    if (kind === 'cover') {
      const W = r.step(60, 140, 10), D = r.step(100, 200, 10), far = r.pick([1, 1.5, 2, 2.5, 3, 3.5]), cov = r.pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]), q = far / cov;
      if (Math.abs(q - Math.round(q)) < 0.06) again();
      const A = W * D, fp = cov * A, gfa = far * A, st = k14Dn(gfa / fp);
      return num({
        prompt: 'A lot (invented) is ' + W + ' ft by ' + D + ' ft. The zoning district limits lot coverage (the footprint as a share of the lot area) to ' + pct(cov, 0) + ' and the floor area ratio (total gross floor area divided by lot area) to ' + far + '. A developer builds the largest footprint that the coverage limit allows, with every story the same size as the footprint. What is the greatest number of full stories the FAR allows? Give a whole number of stories.',
        answer: st, tol: '0', unit: 'stories',
        hints: ['Find the largest footprint from the coverage limit and the largest total floor area from the FAR.', 'Divide the total floor area by the footprint and round down to full stories.'],
        why: 'The lot is ' + fmtc(A, 0) + ' ft\u00b2. The footprint is at most ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(fp, 0) + ' ft\u00b2, and the gross floor area is at most ' + far + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(gfa, 0) + ' ft\u00b2. That is ' + fx(gfa / fp, 2) + ' stories of the full footprint, so ' + st + ' full stories.',
        meta: { kind: kind, W: W, D: D, far: far, cov: cov } });
    }
    if (kind === 'buildable' || kind === 'govern') {
      const W = r.step(60, 130, 10), D = r.step(100, 190, 10), f = r.pick([20, 25, 30]), rr = r.pick([15, 20, 25]), s = r.pick([5, 8, 10]), cov = r.pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]);
      const A = W * D, B = (W - 2 * s) * (D - f - rr), C = cov * A;
      if (W - 2 * s < 20) again();
      if (kind === 'buildable') {
        if (Math.abs(B - C) < 0.05 * Math.max(B, C)) again();
        return num({
          prompt: 'A lot (invented) is ' + W + ' ft wide and ' + D + ' ft deep. The setbacks are ' + f + ' ft at the front, ' + rr + ' ft at the rear and ' + s + ' ft at each side, and lot coverage may be no more than ' + pct(cov, 0) + ' of the lot area. What is the largest footprint, in ft\u00b2, that the lot allows? Give your answer to the nearest whole ft\u00b2.',
          answer: roundTo(Math.min(B, C), 0), tol: '0.5', unit: 'ft\u00b2',
          hints: ['Find the buildable area inside the setbacks and the footprint the coverage limit allows.', 'The footprint must satisfy both limits, so it is the smaller of the two.'],
          why: 'The buildable area is (' + W + ' \u2212 2 \u00d7 ' + s + ') \u00d7 (' + D + ' \u2212 ' + f + ' \u2212 ' + rr + ') = ' + (W - 2 * s) + ' \u00d7 ' + (D - f - rr) + ' = ' + fmtc(B, 0) + ' ft\u00b2. The coverage limit is ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(C, 0) + ' ft\u00b2. The smaller, ' + fmtc(Math.min(B, C), 0) + ' ft\u00b2, governs.',
          meta: { kind: kind, W: W, D: D, f: f, r: rr, s: s, cov: cov } });
      }
      const far = r.pick([1, 1.5, 2, 2.5]), stor = r.int(2, 4), F3 = far * A / stor, bad = (W - s) * (D - f - rr);
      const vals = [B, C, F3, bad], right = Math.min(B, C, F3);
      if (!spread(vals, 0.03)) again();
      const names = ['the buildable area inside the setbacks', 'the lot coverage limit', 'the floor area ratio spread over ' + stor + ' stories'];
      const wr = [{ t: fmtc(bad, 0) + ' ft\u00b2', why: 'it used the side setback only once, as if the lot had a setback on one side.' }];
      [B, C, F3].forEach(function (v, k) { if (v !== right) wr.push({ t: fmtc(v, 0) + ' ft\u00b2', why: 'it is ' + names[k] + ', which is not the smallest of the three limits.' }); });
      return k14Mc(r, {
        prompt: 'A lot (invented) is ' + W + ' ft by ' + D + ' ft, with setbacks of ' + f + ' ft at the front, ' + rr + ' ft at the rear and ' + s + ' ft at each side. Lot coverage may be no more than ' + pct(cov, 0) + ' and the floor area ratio is ' + far + '. A ' + stor + '-story building with equal stories is planned. What is the largest footprint that satisfies the setbacks, the coverage limit and the FAR?',
        right: fmtc(right, 0) + ' ft\u00b2', wrong: wr,
        hints: ['Each rule sets its own limit on the footprint: the buildable area, the coverage and the FAR divided by the number of stories.', 'The footprint must meet all three, so it is the smallest of them.'],
        why: 'Buildable area: ' + (W - 2 * s) + ' \u00d7 ' + (D - f - rr) + ' = ' + fmtc(B, 0) + ' ft\u00b2. Coverage: ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(C, 0) + ' ft\u00b2. FAR: ' + far + ' \u00d7 ' + fmtc(A, 0) + '/' + stor + ' = ' + fmtc(F3, 0) + ' ft\u00b2. The smallest, ' + fmtc(right, 0) + ' ft\u00b2, governs.',
        meta: { kind: kind, W: W, D: D, f: f, r: rr, s: s, cov: cov, far: far, stor: stor, right: fmtc(right, 0) + ' ft\u00b2' } });
    }
    // hot: a site plan with four parts of a building; click the part that violates a setback
    const sb = { front: r.pick([20, 25, 30]), rear: r.pick([15, 20, 25]), side: r.pick([5, 8, 10]) };
    const parts = ['porch', 'main', 'wing', 'addition'], bad = r.pick(parts);
    const need = { porch: sb.front, main: sb.side, wing: sb.side, addition: sb.rear };
    const dist = {};
    parts.forEach(function (p) { dist[p] = p === bad ? need[p] - (p === 'main' ? r.int(1, Math.min(need[p] - 1, 3)) : r.int(2, Math.min(need[p] - 1, 6))) : need[p] + r.int(2, 10); });
    const dp = dist.porch, dW = dist.main, dE = dist.wing, dR = dist.addition;
    const fm = dp + r.int(8, 14), mw = r.int(30, 44), md = r.step(40, 60, 2), ww = r.int(14, 22), ad = r.int(10, 20), pw = r.int(14, 20), aw = r.int(16, 26), wd = md - r.int(6, 12);
    const W = dW + mw + ww + dE, D = fm + md + ad + dR;
    if (W > 150 || D > 170) again();
    const sc = Math.min(300 / W, 340 / D), X0 = 40, Y0 = 30, px = function (x) { return X0 + x * sc; }, py = function (y) { return Y0 + (D - y) * sc; };
    const letters = r.shuffle([0, 1, 2, 3]), Lt = {}; parts.forEach(function (p, k) { Lt[p] = k14LET[letters[k]]; });
    const d = dw(420, Math.round(Y0 + D * sc + 50), 'Site plan with a proposed building in four parts (not to scale)');
    d.shapes.push(sRect(null, X0, Y0, W * sc, D * sc, { weight: 2 }));
    d.shapes.push(sRect('part-' + Lt.main.toLowerCase(), px(dW), py(fm + md), mw * sc, md * sc, { weight: 3, label: Lt.main }));
    d.shapes.push(sRect('part-' + Lt.porch.toLowerCase(), px(dW + 4), py(fm), pw * sc, (fm - dp) * sc, { weight: 3, label: Lt.porch }));
    d.shapes.push(sRect('part-' + Lt.wing.toLowerCase(), px(dW + mw), py(fm + wd), ww * sc, wd * sc, { weight: 3, label: Lt.wing }));
    d.shapes.push(sRect('part-' + Lt.addition.toLowerCase(), px(dW + 4), py(fm + md + ad), aw * sc, ad * sc, { weight: 3, label: Lt.addition }));
    // a short dimension keeps its words beside the line, outside the lot or clear of the building, so they never cross a wall
    const dimv = function (x, ya, yb, t) { const long = Math.abs(ya - yb) >= 46; d.shapes.push(sDim(x, ya, x, yb, long ? t : '', 0)); if (!long) d.shapes.push(sText(x + 6, (ya + yb) / 2, t, { size: 14 })); };
    const dimh = function (y, xa, xb, t, left) { const long = Math.abs(xa - xb) >= 46; d.shapes.push(sDim(xa, y, xb, y, long ? t : '', 0)); if (!long) d.shapes.push(left ? sText(Math.min(xa, xb) - 6, y, t, { anchor: 'end', size: 14 }) : sText(Math.max(xa, xb) + 6, y, t, { size: 14 })); };
    dimv(px(dW + 4 + pw / 2), py(0), py(dp), dp + ' ft');
    dimh(py(fm + md / 2), px(0), px(dW), dW + ' ft', true);
    dimh(py(fm + wd / 2), px(W - dE), px(W), dE + ' ft', false);
    dimv(px(dW + 4 + aw / 2), py(D - dR), py(D), dR + ' ft');
    d.shapes.push(sText(X0 + W * sc / 2, Y0 + D * sc + 24, 'Street', { anchor: 'middle', size: 14 }));
    d.shapes.push(sNorth(385, 50, 12));
    const nm = { porch: 'Entry porch (front)', main: 'Main block', wing: 'East wing', addition: 'Rear addition' };
    const order = parts.slice().sort(function (a, b) { return Lt[a] < Lt[b] ? -1 : 1; });
    const line = { porch: 'front lot line', main: 'west side lot line', wing: 'east side lot line', addition: 'rear lot line' };
    return hot({
      prompt: 'The site plan shows a proposed building in four parts, lettered A to D, on a lot with the street at the bottom. The distance from each part to the nearest lot line is written on the plan. The invented zoning ordinance sets a front setback of ' + sb.front + ' ft, a rear setback of ' + sb.rear + ' ft and side setbacks of ' + sb.side + ' ft, and no part of the building (porches and additions included) may be closer to a lot line than its setback.\n\n' +
        k14Md(['Letter', 'Part', 'Closest approach to a lot line'], order.map(function (p) { return [Lt[p], nm[p], dist[p] + ' ft to the ' + line[p]]; })) + '\nClick the part of the building that violates a setback.',
      drawing: d, answer: ['part-' + Lt[bad].toLowerCase()],
      hints: ['Match each part with the lot line it faces and the setback that applies to that line.', 'A part violates a setback when its distance to the lot line is less than the setback.'],
      why: order.map(function (p) { return Lt[p] + ' (' + nm[p].toLowerCase() + '): ' + dist[p] + ' ft to the ' + line[p] + ', setback ' + need[p] + ' ft, ' + (dist[p] < need[p] ? 'violates' : 'complies'); }).join('; ') + '. The violating part is ' + Lt[bad] + '.',
      meta: { kind: 'hot-setback', sb: sb, dist: dist, bad: bad, W: W, D: D, ids: { porch: 'part-' + Lt.porch.toLowerCase(), main: 'part-' + Lt.main.toLowerCase(), wing: 'part-' + Lt.wing.toLowerCase(), addition: 'part-' + Lt.addition.toLowerCase() },
        geo: { porch: [dW + 4, dp, dW + 4 + pw, fm], main: [dW, fm, dW + mw, fm + md], wing: [dW + mw, fm, dW + mw + ww, fm + wd], addition: [dW + 4, fm + md, dW + 4 + aw, fm + md + ad] } } });
  };

  // ===== C14-12: code analysis as a design tool =====
  // one draw of a floor for the code analysis; with wantFail, exactly one check fails and a single design change resolves it
  function k14Draw12(r, wantFail) {
    const target = wantFail ? r.pick(['exits', 'width', 'travel', 'sep']) : null;
    for (let tries = 0; tries < 600; tries++) {
      // the floor is a rectangle, so its gross area is its length times its width; the exits case needs a very large floor plate
      const big = target === 'exits', L = big ? r.step(270, 300, 10) : r.step(90, 300, 10), W = big ? r.step(270, 300, 10) : r.step(50, 300, 10), A = L * W;
      const N = k14Up(A / 150), exReq = k14Exits(N), spr = r.rand() < 0.5, limT = spr ? 300 : 200;
      if ([49, 50, 500, 501].some(function (b) { return Math.abs(N - b) <= 0.05 * b; })) continue;
      const ep = Math.max(1, exReq + r.pick(big ? [-1] : [-1, 0, 0, 1])), wreq = Math.max(0.3 * N / ep, 44), wp = r.step(36, 96, 2);
      if (ep < 2 || Math.abs(3 * N / ep - Math.round(3 * N / ep)) > 1e-9) continue; // a separation of two exits needs at least two exits
      const t = r.step(120, 330, 5), D = Math.hypot(L, W), sepReq = D / (spr ? 3 : 2), sp = r.step(30, 330, 5);
      if (Math.abs(wp - wreq) < 2 || Math.abs(t - limT) < 5 || Math.abs(sp - sepReq) < 5 || Math.abs((sepReq * 10) % 1 - 0.5) < 0.06) continue;
      const f1 = ep >= exReq ? 1 : 0, f2 = wp >= wreq ? 1 : 0, f3 = t <= limT ? 1 : 0, f4 = sp >= sepReq ? 1 : 0;
      const o = { A: A, N: N, exReq: exReq, spr: spr, limT: limT, ep: ep, wreq: wreq, wp: wp, t: t, L: L, W: W, D: D, sepReq: sepReq, sp: sp, f1: f1, f2: f2, f3: f3, f4: f4 };
      if (!wantFail) return o;
      const fails = [];
      if (!f1) fails.push('exits'); if (!f2) fails.push('width'); if (!f3 && !spr && t <= 300) fails.push('travel'); if (!f4 && !spr && sp >= D / 3 + 4) fails.push('sep');
      const real = [f1, f2, f3, f4].filter(function (x) { return !x; }).length;
      if (fails.length !== 1 || real !== 1 || (fails[0] === 'width' && !(wreq > 44))) continue;
      if (fails[0] === 'width' && !spread([wreq, 0.2 * N / ep, 44], 0.03)) continue;
      if (fails[0] !== target) continue;
      o.fail = fails[0];
      return o;
    }
    return null;
  }

  G['C14-12'] = function (r) {
    const kind = r.pick(['analysis', 'fix', 'deadend', 'hot']);
    if (kind === 'analysis' || kind === 'fix') {
      const p = k14Draw12(r, kind === 'fix');
      if (!p) again();
      const A = p.A, N = p.N, exReq = p.exReq, spr = p.spr, limT = p.limT, ep = p.ep, wreq = p.wreq, wp = p.wp, t = p.t, L = p.L, W = p.W, D = p.D, sepReq = p.sepReq, sp = p.sp, f1 = p.f1, f2 = p.f2, f3 = p.f3, f4 = p.f4;
      const rules = 'The invented occupant load factor for the floor is 150 ft\u00b2 per occupant on the gross area. ' + k14ExT + ' Each exit is a stair that serves an equal share of the occupants; the invented stair width factor is 0.3 in. per occupant and no stair may be narrower than 44 in. The travel-distance limit is 200 ft unsprinklered and 300 ft sprinklered. The two exits farthest apart must be at least one-half of the floor\u2019s overall diagonal apart, or one-third where sprinklered throughout.';
      const fl = 'The floor of the Stone Bridge Office Building (invented) is a Group B rectangle ' + L + ' ft by ' + W + ' ft with ' + fmtc(A, 0) + ' ft\u00b2 of gross area, ' + (spr ? '' : 'not ') + 'sprinklered throughout. The design provides ' + ep + (ep === 1 ? ' exit stair' : ' exit stairs') + ' of ' + wp + ' in. width each, a farthest travel distance of ' + t + ' ft, and ' + sp + ' ft between the two exits farthest apart. ';
      if (kind === 'analysis') {
        const rows = [['Occupant load (occupants)', '\u2014', { v: N, tol: 0 }, '\u2014'], ['Number of exits', { v: exReq, tol: 0 }, String(ep), { v: f1, tol: 0 }], ['Width of each exit stair (in.)', { v: roundTo(wreq, 1), tol: 0.05 }, String(wp), { v: f2, tol: 0 }],
          ['Travel distance (ft)', String(limT) + ' (limit)', String(t), { v: f3, tol: 0 }], ['Separation of the two farthest exits (ft)', { v: roundTo(sepReq, 1), tol: 0.05 }, String(sp), { v: f4, tol: 0 }]];
        return tb({
          prompt: fl + 'Complete the code analysis table for the floor: the occupant load, the number of exits required, the width each stair needs, the exit separation required, and, for each check, enter 1 if the provided value meets the requirement and 0 if it does not. ' + rules + ' Round the occupant load up to a whole occupant and round widths and separations to the nearest 0.1.',
          header: ['Item', 'Required', 'Provided', 'Complies? (1 = yes, 0 = no)'], rows: rows,
          hints: ['Work down the table in the order of a code analysis: occupant load first, because the number of exits and the stair widths depend on it.', 'Each stair serves the load divided by the number of stairs provided; then compare each provided value with its requirement.'],
          why: 'Occupant load: ' + fmtc(A, 0) + '/150 = ' + fx(A / 150, 2) + ', rounded up to ' + N + '. The thresholds require ' + exReq + ' exits; ' + ep + ' provided ' + (f1 ? 'complies' : 'does not comply') + '. Each of the ' + ep + ' stairs serves ' + fx(N / ep, 1) + ' occupants, so the width is max(0.3 \u00d7 ' + fx(N / ep, 1) + ', 44) = ' + fx(wreq, 1) + ' in.; ' + wp + ' in. ' + (f2 ? 'complies' : 'does not comply') + '. Travel distance ' + t + ' ft against ' + limT + ' ft ' + (f3 ? 'complies' : 'does not comply') +
            '. The diagonal is ' + fx(D, 1) + ' ft, so the separation is at least ' + fx(sepReq, 1) + ' ft; ' + sp + ' ft ' + (f4 ? 'complies' : 'does not comply') + '.',
          meta: { kind: kind, A: A, spr: spr, ep: ep, wp: wp, t: t, L: L, W: W, sp: sp } });
      }
      // fix: the design fails one check; which change resolves it?
      const fl2 = p.fail;
      let right, wrong, why, stem;
      if (fl2 === 'exits') {
        stem = 'The analysis finds that the floor has an occupant load of ' + N + ' and only ' + ep + ' exits.';
        right = 'Add ' + (exReq - ep === 1 ? 'one more exit' : (exReq - ep) + ' more exits') + ', so that the floor has ' + exReq + ' exits';
        wrong = [{ t: 'Widen the existing stairs', why: 'width does not change the number of exits the load requires.' }, { t: 'Sprinkler the floor throughout', why: 'sprinklers do not change the number of exits the occupant load requires.' }, { t: 'Move the existing exit so that the travel distance is shorter', why: 'travel distance is a separate check and does not change the number of exits.' }];
        why = 'The load of ' + N + ' requires ' + exReq + ' exits and the design has ' + ep + ', so an exit must be added.';
      } else if (fl2 === 'width') {
        const w1 = 0.2 * N / ep;
        stem = 'The analysis finds that each of the ' + ep + ' exit stairs is ' + wp + ' in. wide, which is less than the width that the occupant load of ' + N + ', shared equally among the stairs, requires.';
        right = 'Widen each stair to at least ' + fx(wreq, 1) + ' in.';
        wrong = [{ t: 'Widen each stair to ' + fx(w1, 1) + ' in.', why: 'it used the 0.2 in. factor for doors and other components instead of the 0.3 in. factor for stairs.' }, { t: 'Widen each stair to the 44-in. minimum', why: 'the minimum width is a floor under the calculated width; the calculated width of ' + fx(wreq, 1) + ' in. is larger.' }, { t: 'Sprinkler the floor throughout', why: 'sprinklers do not change the width factor in this problem.' }];
        why = 'Each stair serves ' + fx(N / ep, 1) + ' occupants at 0.3 in. each, which is ' + fx(wreq, 1) + ' in., more than the ' + wp + ' in. provided.';
      } else if (fl2 === 'travel') {
        stem = 'The analysis finds that the floor is not sprinklered and its farthest travel distance of ' + t + ' ft is over the 200-ft limit.';
        right = 'Sprinkler the floor throughout, so that the 300-ft limit applies';
        wrong = [{ t: 'Widen the corridors from 44 in. to 60 in.', why: 'corridor width does not shorten the path that a person walks.' }, { t: 'Reduce the occupant load of the floor', why: 'the travel-distance limit does not depend on the occupant load.' }, { t: 'Widen each exit stair', why: 'stair width has no effect on travel distance.' }];
        why = 'The ' + t + '-ft path is over 200 ft but under 300 ft, so sprinklers throughout bring it within the sprinklered limit.';
      } else {
        stem = 'The analysis finds that the floor is not sprinklered, and the two exits farthest apart are ' + sp + ' ft apart, less than one-half of the ' + fx(D, 1) + '-ft diagonal.';
        right = 'Sprinkler the floor throughout, so that one-third of the diagonal (' + fx(D / 3, 1) + ' ft) applies';
        wrong = [{ t: 'Move one exit closer to the other', why: 'that reduces the separation, which is already too small.' }, { t: 'Widen each exit stair', why: 'stair width does not change the separation of the exits.' }, { t: 'Reduce the occupant load', why: 'the separation rule depends on the diagonal of the floor, not on the occupant load.' }];
        why = 'The separation of ' + sp + ' ft is under ' + fx(D / 2, 1) + ' ft but over ' + fx(D / 3, 1) + ' ft, so sprinklers throughout make it comply.';
      }
      return k14Mc(r, {
        prompt: fl + stem + ' ' + rules + ' Which design change resolves the failed check?', right: right, wrong: wrong,
        hints: ['Identify which check failed and which quantity that check depends on.', 'Eliminate any change that does not affect the quantity the failed check uses.'],
        why: why, meta: { kind: kind, fail: fl2, A: A, N: N, ep: ep, wp: wp, t: t, L: L, W: W, sp: sp, right: right } });
    }
    if (kind === 'deadend') {
      const spr = r.rand() < 0.5, lim = spr ? 50 : 20, b = r.int(20, 60), a = r.int(b + lim + 3, b + lim + 40);
      return num({
        prompt: 'A corridor on a floor of a Group B building (invented) runs from an exit stair at its west end ' + a + ' ft to a closed end wall at the east. A second corridor branches off ' + b + ' ft from the stair and leads to another exit. A dead-end corridor is the part of a corridor that has only one way out; here that is the stretch beyond the branch. The building is ' +
          (spr ? '' : 'not ') + 'sprinklered throughout, and the invented dead-end limit is ' + lim + ' ft. By how many feet does the dead end exceed the limit? Give your answer to the nearest foot.',
        answer: a - b - lim, tol: '0.5', unit: 'ft',
        hints: ['Only the part of the corridor beyond the branch is a dead end, because a person there has no second way out.', 'Subtract the distance to the branch from the corridor\u2019s length, then subtract the limit.'],
        why: 'The dead end runs from the branch at ' + b + ' ft to the end wall at ' + a + ' ft: ' + a + ' \u2212 ' + b + ' = ' + (a - b) + ' ft. The limit is ' + lim + ' ft, so it exceeds the limit by ' + (a - b - lim) + ' ft.',
        meta: { kind: kind, a: a, b: b, spr: spr } });
    }
    // hot: click the corridor that exceeds the dead-end limit
    const spr = r.rand() < 0.5, lim = spr ? 50 : 20, LM = r.step(110, 180, 10), over = lim + r.int(6, 25), under = [0, 1].map(function () { return r.int(8, lim - 5); });
    const lens = r.shuffle([over, under[0], under[1]]);
    const sc = Math.min(560 / LM, 170 / Math.max.apply(null, lens));
    const X0 = 70, XM = X0 + LM * sc, yM = 200, cwid = 22;
    const xs = r.shuffle([0, 1, 2]).map(function (k) { return X0 + 70 + k * ((LM * sc - 140) / 2.4); }).sort(function (a, b) { return a - b; }), ups = r.shuffle([true, false, true]);
    const letters = r.shuffle([0, 1, 2, 3]), id = ['main', 'branch-1', 'branch-2', 'branch-3'], Lt = {};
    id.forEach(function (n, k) { Lt[n] = k14LET[letters[k]]; });
    const d = dw(700, 440, 'Corridors of one floor (not to scale)');
    d.shapes.push(sRect('main', X0, yM - cwid / 2, LM * sc, cwid, { weight: 2, fill: 'none', label: Lt.main }));
    const dd = [];
    xs.forEach(function (x, k) {
      const len = lens[k] * sc, up = ups[k], y0 = up ? yM - cwid / 2 - len : yM + cwid / 2;
      d.shapes.push(sRect('branch-' + (k + 1), x - cwid / 2, y0, cwid, len, { weight: 2, fill: 'none', label: Lt['branch-' + (k + 1)] }));
      d.shapes.push(sText(x + cwid / 2 + 8, y0 + len / 2, lens[k] + ' ft', { size: 14 }));
    });
    d.shapes.push(sText(X0 - 8, yM, 'Exit', { anchor: 'end', size: 14 })); d.shapes.push(sText(XM + 8, yM, 'Exit', { size: 14 }));
    d.shapes.push(sDim(X0, 412, XM, 412, LM + ' ft', 0));
    d.shapes.push(sNorth(670, 50, 14));
    const win = 'branch-' + (lens.indexOf(over) + 1);
    const order = id.slice().sort(function (a, b) { return Lt[a] < Lt[b] ? -1 : 1; });
    const lenOf = function (n) { return n === 'main' ? LM : lens[+n.slice(-1) - 1]; };
    return hot({
      prompt: 'The plan shows the corridors of one floor of a building (invented) that is ' + (spr ? '' : 'not ') + 'sprinklered throughout. The corridors are lettered A to D, and their lengths are written on the plan:\n\n' +
        k14Md(['Letter', 'Corridor', 'Length (ft)'], order.map(function (n) { return [Lt[n], n === 'main' ? 'Corridor with an exit at each end' : 'Corridor that branches off the main corridor and ends at a wall', String(lenOf(n))]; })) +
        '\nA dead-end corridor has only one way out. The invented limit on the length of a dead-end corridor is ' + lim + ' ft. Click the corridor that exceeds the dead-end limit.',
      drawing: d, answer: [win],
      hints: ['First decide which corridors are dead ends: those with only one way out.', 'Compare the length of each dead-end corridor with the limit; a long corridor with an exit at each end is not a dead end.'],
      why: 'The corridor with an exit at each end (' + Lt.main + ', ' + LM + ' ft) is not a dead end, however long it is. The dead ends are ' + order.filter(function (n) { return n !== 'main'; }).map(function (n) { return Lt[n] + ' (' + lenOf(n) + ' ft)'; }).join(', ') + '. With a limit of ' + lim + ' ft, only ' + Lt[win] + ' (' + over + ' ft) exceeds it.',
      meta: { kind: 'hot-deadend', spr: spr, lim: lim, LM: LM, lens: lens, win: win } });
  };

  // ================= C7: Structures I (statics and strength of materials) =================
  // Fresh ARE-style problems, one generator per weekly lesson (C7-01 ... C7-12). Every top-level name starts with s7.
  // Conventions of the lessons: kips, feet and inches; sagging moment positive; truss tension positive; counterclockwise
  // moments positive in statics; all code-like values are given in the prompt as the values to use for the problem.

  // ---------- small helpers ----------
  const s7r = function (x) { return Math.round(x * 10) / 10; };
  // "to the nearest 0.1 kip" (d decimals; d = 0 gives "to the nearest whole number")
  const s7Say = function (d, unit) { return 'to the nearest ' + (d <= 0 ? 'whole number' : d === 1 ? '0.1' : d === 2 ? '0.01' : '0.001') + (d > 0 && unit ? ' ' + unit : ''); };
  // tolerance string: mult steps of the rounding asked for, half a step by default
  const s7Tol = function (d, mult) { return String(roundTo((mult || 0.5) * Math.pow(10, -d), d + 2)); };
  const s7Clean = function (t) { return String(t).replace(/\+ -/g, '- ').replace(/- -/g, '+ '); };
  const s7Ft = function (x) { return ftin(x).replace(/'/g, '\u2032').replace(/"/g, '\u2033'); };     // 12′-6″ for drawing text
  const s7In = function (x) { return fx(x, 3).replace(/\.?0+$/, '') + '\u2033'; };                // 3.5″ for drawing text
  const s7N = function (x, d) { return fx(x, d); };
  const s7Sum = function (a) { return a.reduce(function (t, v) { return t + v; }, 0); };
  const s7Ceil = function (x) { return Math.ceil(x - 1e-9); };
  const s7Hints = function (h) { return h.map(s7Clean); };
  // the indefinite article before a number read aloud (an 8-kip load, a 12-kip load, an 18 ft column)
  const s7A = function (n, cap) { const t = String(n), a = /^(8(?!\d)|11(?!\d)|18(?!\d)|8\d(?!\d))/.test(t) ? 'an' : 'a'; return cap ? a.charAt(0).toUpperCase() + a.slice(1) : a; };

  // a num item: v is the exact value, d the decimals asked; the key is the value rounded as the prompt asks
  function s7Num(o) {
    return num({ prompt: o.prompt, answer: fx(roundTo(o.v, o.d), o.d), tol: o.tol != null ? o.tol : s7Tol(o.d, o.mult), unit: o.unit || '',
      hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta });
  }
  // an mc item with numeric choices: vals[0] is the key, the rest are the results of real errors; d decimals shown
  function s7Mc(r, o) {
    const v = o.vals.map(function (x) { return roundTo(x, o.d); });
    if (!spread(v, 0.03)) again();
    const t = v.map(function (x) { return o.fmt(x); });
    return mc(r, { prompt: o.prompt, right: t[0], wrong: t.slice(1), hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta });
  }
  function s7Tb(o) { return tb({ prompt: o.prompt, header: o.header, rows: o.rows, hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta }); }
  // a blank cell with its key rounded to d decimals
  const s7B = function (v, d, mult) { return { v: roundTo(v, d), tol: roundTo((mult || 0.5) * Math.pow(10, -d), d + 2) }; };

  // ---------- drawing helpers ----------
  // a narrow clickable member (rectangle along the line from (x1,y1) to (x2,y2)), trimmed at both ends
  function s7Mem(id, x1, y1, x2, y2, wid, trim, o) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy * wid / 2, ny = ux * wid / 2;
    const ax = x1 + ux * trim, ay = y1 + uy * trim, bx = x2 - ux * trim, by = y2 - uy * trim;
    return sPoly(id, [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]].map(function (p) { return [s7r(p[0]), s7r(p[1])]; }), o);
  }
  // a support symbol under the point (x, y) of a beam: pin (triangle), roller (circle); id makes it clickable
  function s7Support(d, x, y, t, id) {
    if (t === 'pin') d.shapes.push(sPoly(id || null, [[s7r(x), y + 2], [s7r(x - 14), y + 26], [s7r(x + 14), y + 26]], { weight: 2 }));
    else if (t === 'roller') d.shapes.push(sCircle(id || null, s7r(x), y + 14, 12, { weight: 2 }));
  }
  // label placement: a text of n characters at size sz centered at x, kept inside [lo, hi]
  const s7Clamp = function (x, n, sz, lo, hi) { const w = 0.62 * sz * n / 2; return Math.max(lo + w, Math.min(hi - w, x)); };

  // a beam with supports, loads and dimensions. o: L (ft), sup [{x, t: 'pin'|'roller'|'fixed-left'|'fixed-right', lab}],
  // loads [{t:'P', x, lab} | {t:'w', x1, x2, lab}], title, dims (true by default), y0 (vertical offset of the beam line)
  function s7BeamFig(o) {
    const X0 = 70, X1 = 570, s = (X1 - X0) / o.L, y = o.y0 || 164, d = dw(640, o.h || 296, o.title || 'Beam (loads not to scale)');
    const px = function (x) { return s7r(X0 + x * s); };
    let lo = 0, hi = o.L;
    o.sup.forEach(function (sp) { lo = Math.min(lo, sp.x); hi = Math.max(hi, sp.x); });
    (o.sup || []).forEach(function (sp) {
      if (sp.t === 'fixed-left') d.shapes.push(sRect(null, px(sp.x) - 26, y - 38, 26, 90, { fill: 'concrete', weight: 2 }));
      if (sp.t === 'fixed-right') d.shapes.push(sRect(null, px(sp.x), y - 38, 26, 90, { fill: 'concrete', weight: 2 }));
    });
    d.shapes.push(sLine(px(0), y, px(o.L), y, { weight: 4 }));
    const arrows = [];
    (o.loads || []).forEach(function (l) {
      if (l.t === 'w') {
        const a = px(l.x1), b = px(l.x2), n = Math.max(2, Math.round((b - a) / 24));
        for (let k = 0; k <= n; k++) { const x = s7r(a + k * (b - a) / n); d.shapes.push(sArrow(x, y - 36, x, y - 3, { weight: 1 })); }
        d.shapes.push(sLine(a, y - 36, b, y - 36, { weight: 1 }));
        l.px = [a, b];
      } else { arrows.push(px(l.x)); }
    });
    let prevX = -1e9, prevTier = 1;
    (o.loads || []).slice().sort(function (a, b) { return (a.t === 'w' ? -1 : a.x) - (b.t === 'w' ? -1 : b.x); }).forEach(function (l) {
      if (l.t === 'w') {
        const n = l.lab.length, sz = 16, w = 0.62 * sz * n;
        // a place for the label that no point-load arrow crosses: left end, right end, then centered
        const cands = [l.px[0] + w / 2, l.px[1] - w / 2, (l.px[0] + l.px[1]) / 2];
        let x = cands[2];
        for (let k = 0; k < cands.length; k++) {
          const c = s7Clamp(cands[k], n, sz, 8, 632);
          if (arrows.every(function (ax) { return Math.abs(ax - c) > w / 2 + 6; })) { x = c; break; }
        }
        d.shapes.push(sText(s7r(s7Clamp(x, n, sz, 8, 632)), y - 50, l.lab, { anchor: 'middle' }));
      } else {
        const x = px(l.x), wl = 0.62 * 16 * l.lab.length, tier = x - prevX < wl + 10 ? 1 - prevTier : 0;
        prevX = x; prevTier = tier;
        d.shapes.push(sArrow(x, y - 108 - 24 * tier, x, y - 4, { weight: 3 }));
        d.shapes.push(sText(s7r(s7Clamp(x, l.lab.length, 16, 8, 632)), y - 120 - 24 * tier, l.lab, { anchor: 'middle' }));
      }
    });
    (o.sup || []).forEach(function (sp) {
      const x = px(sp.x);
      if (sp.t === 'pin' || sp.t === 'roller') s7Support(d, x, y, sp.t, null);
      if (sp.lab) d.shapes.push(sText(x, y + 46, sp.lab, { anchor: 'middle' }));
    });
    if (o.dims !== false) {
      let st = [0, o.L];
      (o.sup || []).forEach(function (sp) { st.push(sp.x); });
      (o.loads || []).forEach(function (l) { st.push(l.t === 'w' ? l.x1 : l.x); if (l.t === 'w') st.push(l.x2); });
      st = Array.from(new Set(st.map(function (v) { return roundTo(v, 3); }))).sort(function (a, b) { return a - b; });
      if (st[0] < 0) st = st; // overhang to the left is drawn from the first station
      const yy = y + 80;
      for (let k = 0; k < st.length - 1; k++) d.shapes.push(sDim(px(st[k]), yy, px(st[k + 1]), yy, s7Ft(st[k + 1] - st[k]), 0));
      if (st.length > 2) d.shapes.push(sDim(px(st[0]), yy + 34, px(st[st.length - 1]), yy + 34, s7Ft(st[st.length - 1] - st[0]), 0));
    }
    return d;
  }

  // =================== C7-01 Loads and load paths ===================
  const s7Sites = ['Harbor Street Library', 'Maple Court Clinic', 'Cedar Flats Apartments', 'Riverside Community Center', 'Linden Avenue School', 'Northgate Fire Station',
    'Orchard Lane Market', 'Westbrook Arts Building', 'Juniper Park Pavilion', 'Lakeview Senior Center', 'Stonebridge Office Building', 'Granite Hill Gymnasium'];

  // floor or roof assembly layers, top to bottom: [name, unit weight pcf, thicknesses in.] and [name, psf options]
  const S7ASM = {
    floor: { pcf: [['Stone tile', 160, [0.75, 1.5]], ['Mortar bed', 120, [1.5, 2, 3]], ['Concrete topping', 150, [2, 3, 4, 5]], ['Lightweight concrete fill', 120, [2, 3, 4]],
      ['Plywood subfloor', 36, [0.5, 1, 1.5]], ['Gypsum board ceiling', 48, [0.5, 0.625]]],
      psf: [['Steel deck and joists', [8, 10, 12]], ['Mechanical and electrical allowance', [3, 4, 5]], ['Suspended ceiling system', [2, 3]]], word: 'floor' },
    roof: { pcf: [['Gravel ballast', 120, [1, 1.5, 2]], ['Lightweight insulating concrete', 120, [2, 3, 4]], ['Plywood sheathing', 36, [0.5, 1, 1.5]], ['Gypsum board ceiling', 48, [0.5, 0.625]]],
      psf: [['Roof membrane', [1, 1.5, 2]], ['Rigid insulation', [1, 1.5, 2, 3]], ['Steel deck', [2, 2.5, 3]], ['Steel framing allowance', [4, 5, 6]], ['Mechanical and electrical allowance', [3, 4]]], word: 'roof' },
  };

  // a plan of the column grid: xs and ys are the bay sizes (ft). ids: 'col' (columns clickable) or 'gir' (girder segments clickable) or null
  function s7GridFig(xs, ys, mode, title) {
    const sumX = s7Sum(xs), sumY = s7Sum(ys), s = Math.min(440 / sumX, 250 / sumY), X0 = 110, Y0 = 94;
    const d = dw(640, Math.round(Y0 + sumY * s + 52), title);
    const cx = [0], cy = [0];
    xs.forEach(function (v) { cx.push(cx[cx.length - 1] + v); });
    ys.forEach(function (v) { cy.push(cy[cy.length - 1] + v); });
    const X = function (i) { return s7r(X0 + cx[i] * s); }, Y = function (j) { return s7r(Y0 + cy[j] * s); };
    const LET = 'ABCDEFG';
    d.shapes.push(sRect(null, X(0), Y(0), s7r(sumX * s), s7r(sumY * s), { weight: 1, dash: true }));
    for (let j = 0; j < cy.length; j++) d.shapes.push(sLine(X(0), Y(j), X(xs.length), Y(j), { weight: mode === 'gir' ? 3 : 2 }));
    // bay dimensions along the top and left, gridline letters and numbers
    for (let i = 0; i < xs.length; i++) d.shapes.push(sDim(X(i), 44, X(i + 1), 44, s7Ft(xs[i]), 0));
    for (let j = 0; j < ys.length; j++) d.shapes.push(sDim(46, Y(j), 46, Y(j + 1), s7Ft(ys[j]), 0));
    for (let i = 0; i <= xs.length; i++) d.shapes.push(sText(X(i), 70, LET[i], { anchor: 'middle' }));
    for (let j = 0; j <= ys.length; j++) d.shapes.push(sText(86, Y(j), String(j + 1), { anchor: 'middle' }));
    return { d: d, X: X, Y: Y };
  }

  // the framing plan of a strip of joists or beams (the tributary strip of the middle one dashed)
  function s7StripFig(sp, L, labelBeam) {
    const X0 = 100, X1 = 540, k = Math.min(9, 120 / (2 * sp)), d = dw(640, 290, 'Floor framing plan: three beams between two girders (not to scale)');
    const y0 = 80, h = Math.max(sp * k, 56), px = function (x) { return X0 + x * (X1 - X0) / L; };
    d.shapes.push(sLine(X0, y0 - 26, X0, y0 + 2 * h + 26, { weight: 4 }), sLine(X1, y0 - 26, X1, y0 + 2 * h + 26, { weight: 4 }));
    for (let j = 0; j < 3; j++) d.shapes.push(sLine(X0, s7r(y0 + j * h), X1, s7r(y0 + j * h), { weight: j === 1 ? 3 : 2 }));
    d.shapes.push(sRect(null, X0 + 3, s7r(y0 + h / 2), X1 - X0 - 6, s7r(h), { weight: 1, dash: true }));
    d.shapes.push(sText(X0 + 12, s7r(y0 + h - 12), labelBeam, {}));
    d.shapes.push(sText(X0 + 8, y0 - 36, 'Girder', {}), sText(X1 - 8, y0 - 36, 'Girder', { anchor: 'end' }));
    d.shapes.push(sDim(X0, s7r(y0 + 2 * h + 52), X1, s7r(y0 + 2 * h + 52), s7Ft(L), 0));
    d.shapes.push(sDim(X1 + 30, y0, X1 + 30, s7r(y0 + h), s7Ft(sp), 0), sDim(X1 + 30, s7r(y0 + h), X1 + 30, s7r(y0 + 2 * h), s7Ft(sp), 0));
    return d;
  }

  G['C7-01'] = function (r) {
    const kind = r.pick(['edge-beam', 'edge-beam', 'column-load', 'column-load', 'dead-table', 'hot-column', 'hot-girder', 'mc-reaction', 'mc-reaction']);
    const site = r.pick(s7Sites);
    if (kind === 'edge-beam') {
      const D = r.step(55, 95, 5), Lv = r.pick([40, 50, 60, 80, 100]), b = r.step(16, 30, 2), c = r.pick([0, 0, 2, 3, 4]), q = r.pick([12, 18, 25, 40]), h = r.step(10, 14, 1);
      const bt = b / 2 + c, wf = (D + Lv) * bt, ww = q * h, w = wf + ww;
      const cap = c > 0 ? ', and the slab overhangs the edge beam by ' + c + ' ft' : '';
      const d = dw(640, 270, 'Section through the floor at the edge beam (not to scale)');
      const X0 = 70, tot = c + b + 3, s = 500 / tot, xe = X0 + c * s, xi = xe + b * s, ys = 130;
      d.shapes.push(sRect(null, X0, ys, s7r(tot * s), 14, { fill: 'concrete', weight: 2 }));
      d.shapes.push(sRect(null, s7r(xe - 13), ys + 14, 26, 40, { fill: 'steel', weight: 2 }), sRect(null, s7r(xi - 13), ys + 14, 26, 40, { fill: 'steel', weight: 2 }));
      d.shapes.push(sRect(null, s7r(xe - 9), ys - 70, 18, 70, { fill: 'brick', weight: 2 }));
      d.shapes.push(sText(s7r(xe + 18), ys - 40, 'Wall', {}));
      d.shapes.push(sText(s7r(xe), ys + 74, 'Edge beam', { anchor: 'middle' }), sText(s7r(xi), ys + 74, 'Next beam', { anchor: 'middle' }));
      d.shapes.push(sDim(s7r(xe), ys + 118, s7r(xi), ys + 118, s7Ft(b), 0));
      if (c > 0) d.shapes.push(sDim(X0, ys + 118, s7r(xe), ys + 118, s7Ft(c), 0));
      return s7Num({
        prompt: 'At the ' + site + ', a one-way floor slab spans between steel beams ' + b + ' ft apart. The edge beam runs along the building edge' + cap + '. The floor carries a dead load of ' + D +
          ' psf and a live load of ' + Lv + ' psf (the edge beam\u2019s own weight is included in the dead load). A wall of cladding and framing stands on the edge beam: it weighs ' + q +
          ' psf of wall surface and is ' + h + ' ft high. The slab collects load halfway to the next beam.' + fig(d) +
          'The figure shows a section through the floor at the edge: the wall above the edge beam, the slab, the edge beam and the next beam. Find the total uniform load on the edge beam, in plf, ' + s7Say(0) + '.',
        v: w, d: 0, unit: 'plf',
        hints: ['The edge beam collects the slab halfway to the next beam on one side, and on the other side only the overhang (if there is one).',
          'Multiply the sum of the area loads by that tributary width, then add the wall: its weight per square foot times its height is already a load per foot of beam.'],
        why: 'Tributary width: $b_{trib} = b/2 + c = ' + fx(b / 2, 1) + ' + ' + c + ' = ' + fx(bt, 1) + '$ ft. The floor gives $(D + L)\\, b_{trib} = (' + D + ' + ' + Lv + ')(' + fx(bt, 1) + ') = ' + tnum(wf, 0) +
          '$ plf. The wall gives ' + q + ' psf $\\times$ ' + h + ' ft $= ' + tnum(ww, 0) + '$ plf. Total: $' + tnum(wf, 0) + ' + ' + tnum(ww, 0) + ' = ' + tnum(w, 0) + '$ plf.',
        meta: { kind: kind, D: D, L: Lv, b: b, c: c, q: q, h: h },
      });
    }
    if (kind === 'column-load') {
      const a = r.step(18, 32, 2), b = r.step(18, 32, 2), pos = r.pick(['interior', 'edge', 'corner']), nf = r.int(2, 5);
      const Df = r.step(70, 110, 5), Lf = r.pick([50, 60, 80, 100]), Dr = r.step(20, 40, 5), S = r.step(20, 50, 5);
      const f = pos === 'interior' ? 1 : pos === 'edge' ? 0.5 : 0.25, AT = a * b * f, per = nf * (Df + Lf) + Dr + S, P = AT * per / 1000;
      const sc = Math.min(380 / (2 * a), 190 / (2 * b)), d = dw(640, Math.round(60 + 2 * b * sc + 36), 'Typical floor plan: two bays each way (not to scale)');
      const X0 = Math.round(320 - a * sc), Y0 = 60, s = sc, X = function (i) { return s7r(X0 + i * a * s); }, Y = function (j) { return s7r(Y0 + j * b * s); };
      const ci = pos === 'interior' ? 1 : pos === 'edge' ? 1 : 0, cj = pos === 'interior' ? 1 : 0;
      d.shapes.push(sRect(null, X(0), Y(0), s7r(2 * a * s), s7r(2 * b * s), { weight: 1 }));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const on = i === ci && j === cj;
        d.shapes.push(sRect(null, s7r(X(i) - 9), s7r(Y(j) - 9), 18, 18, on ? { fill: 'solid', weight: 2 } : { fill: 'white', weight: 2 }));
      }
      d.shapes.push(sDim(X(0), Y(0) - 28, X(1), Y(0) - 28, s7Ft(a), 0), sDim(X(1), Y(0) - 28, X(2), Y(0) - 28, s7Ft(a), 0));
      d.shapes.push(sDim(X(0) - 40, Y(0), X(0) - 40, Y(1), s7Ft(b), 0), sDim(X(0) - 40, Y(1), X(0) - 40, Y(2), s7Ft(b), 0));
      const where = pos === 'interior' ? 'an interior column' : pos === 'edge' ? 'an edge column (on an outer column line, not at a corner)' : 'a corner column';
      return s7Num({
        prompt: 'The ' + site + ' is a ' + (nf + 1) + '-story building on a regular grid of bays ' + s7Ft(a) + ' by ' + s7Ft(b) + ' (the figure shows two bays each way; the column in question is the solid square). ' +
          'Each of the ' + nf + ' supported floors carries a dead load of ' + Df + ' psf and a live load of ' + Lf + ' psf. The roof carries a dead load of ' + Dr + ' psf and a snow load of ' + S +
          ' psf. Do not reduce the live load. Using tributary areas, find the total axial gravity load in ' + where + ' at the base of the lowest story, in kips, ' + s7Say(1, 'kip') + '. Ignore the weight of the column itself.' + fig(d),
        v: P, d: 1, unit: 'kips',
        hints: ['A column collects half of each adjoining bay on every side that has a bay: a full bay for an interior column, half for an edge column, a quarter for a corner column.',
          'Add the area loads that reach the column through all the floors and the roof (dead and live, snow and dead), multiply by the tributary area, and convert pounds to kips.'],
        why: 'Tributary area of the ' + pos + ' column (' + (pos === 'interior' ? 'a full bay in each direction' : pos === 'edge' ? 'a full bay along the outer line and half a bay across it, as the figure shows' : 'half a bay in each direction') + '): ' + (pos === 'interior' ? '$' + a + ' \\times ' + b + '$' : pos === 'edge' ? '$' + a + ' \\times ' + b + '/2$' : '$(' + a + '/2)(' + b + '/2)$') + ' $= ' + tnum(AT, 1) + '$ ft². Load per square foot through the building: ' + nf + ' floors $\\times$ (' + Df + ' + ' + Lf + ') = ' +
          nf * (Df + Lf) + ' psf, plus the roof ' + Dr + ' + ' + S + ' = ' + (Dr + S) + ' psf, a total of ' + per + ' psf. $P = ' + tnum(AT, 1) + ' \\times ' + per + ' = ' + tnum(AT * per, 0) + '$ lb $= ' + tnum(P, 1) + '$ kips.',
        meta: { kind: kind, a: a, b: b, pos: pos, nf: nf, Df: Df, Lf: Lf, Dr: Dr, S: S },
      });
    }
    if (kind === 'dead-table') {
      const A = S7ASM[r.pick(['floor', 'roof'])];
      const npcf = r.int(2, 3), npsf = r.int(1, 2);
      const pcfIdx = r.shuffle(A.pcf.map(function (_, i) { return i; })).slice(0, npcf).sort(function (x, y) { return x - y; });
      const psfIdx = r.shuffle(A.psf.map(function (_, i) { return i; })).slice(0, npsf).sort(function (x, y) { return x - y; });
      const rows = [], layers = [];
      pcfIdx.forEach(function (i) { const l = A.pcf[i], t = r.pick(l[2]); layers.push({ name: l[0], t: t, pcf: l[1], w: l[1] * t / 12 }); });
      psfIdx.forEach(function (i) { const l = A.psf[i], w = r.pick(l[1]); layers.push({ name: l[0], t: null, pcf: null, w: w }); });
      const order = A.pcf.map(function (l) { return l[0]; }).concat(A.psf.map(function (l) { return l[0]; }));
      layers.sort(function (x, y) { return order.indexOf(x.name) - order.indexOf(y.name); });
      const tot = s7Sum(layers.map(function (l) { return l.w; })), sp = r.pick([12, 16, 24]), line = tot * sp / 12;
      layers.forEach(function (l) { rows.push(l.t == null ? [l.name, 'given', 'given', fx(l.w, 1)] : [l.name, fx(l.t, 3).replace(/0+$/, '').replace(/\.$/, ''), String(l.pcf), { v: roundTo(l.w, 1), tol: 0.05 }]); });
      rows.push(['Total dead load (psf)', '', '', { v: roundTo(tot, 1), tol: 0.05 }]);
      rows.push(['Line load on one joist at ' + sp + ' in. on center (plf)', '', '', { v: roundTo(line, 1), tol: 0.05 }]);
      const pcfL = layers.filter(function (l) { return l.t != null; });
      return s7Tb({
        prompt: 'The ' + A.word + ' of the ' + site + ' is built up from the layers below, listed from the top surface down. A layer with a thickness and a unit weight weighs (thickness in inches $\\div$ 12) $\\times$ unit weight, in psf; the other layers are given in psf. ' +
          'Fill in the weight of each layer and the total dead load, in psf, then the line load on one joist spaced ' + sp + ' in. on center, in plf (the total in psf times the joist spacing in feet; use the exact fraction ' + sp + '/12 ft, not a rounded decimal). The last two rows are the total in psf and the line load in plf. Round each entry ' + s7Say(1) + '.',
        header: ['Layer', 'Thickness (in.)', 'Unit weight (pcf)', 'Result'], rows: rows,
        hints: ['A layer 6 in. thick at 100 pcf weighs $100 \\times (6/12) = 50$ psf: thickness in feet times unit weight.', 'Add the layer weights for the total in psf; the joist\u2019s tributary width is its spacing, so multiply the total by the spacing in feet.'],
        why: pcfL.map(function (l) { return l.name + ': $(' + fx(l.t, 3).replace(/0+$/, '').replace(/\.$/, '') + '/12)(' + l.pcf + ') = ' + fx(l.w, 1) + '$ psf'; }).join('; ') + '. The given layers add ' + fx(s7Sum(layers.filter(function (l) { return l.t == null; }).map(function (l) { return l.w; })), 1) +
          ' psf. Total dead load $= ' + fx(tot, 1) + '$ psf. The joist spacing is ' + sp + '/12 ft, so the line load is $' + fx(tot, 1) + ' \\times ' + sp + '/12 = ' + fx(line, 1) + '$ plf.',
        meta: { kind: kind, layers: layers.map(function (l) { return { t: l.t, pcf: l.pcf, w: l.w }; }), sp: sp },
      });
    }
    if (kind === 'hot-column' || kind === 'hot-girder') {
      const nx = r.pick([2, 3]), ny = r.pick([2, 3]);
      const xs = [], ys = [];
      for (let i = 0; i < nx; i++) xs.push(r.step(20, 32, 2));
      for (let j = 0; j < ny; j++) ys.push(r.step(18, 30, 2));
      if (new Set(xs).size < 2 || new Set(ys).size < 2) again();
      const p = r.pick([110, 120, 130, 140, 150, 160]), nf = kind === 'hot-column' ? r.int(1, 4) : 1;
      const half = function (a, i) { return ((i > 0 ? a[i - 1] : 0) + (i < a.length ? a[i] : 0)) / 2; };
      const gf = s7GridFig(xs, ys, kind === 'hot-column' ? 'col' : 'gir', kind === 'hot-column' ? 'Framing plan: column grid (not to scale)' : 'Framing plan: girders on the grid lines (not to scale)');
      const d = gf.d, vals = [];
      if (kind === 'hot-column') {
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) vals.push({ id: 'col-' + 'ABCD'[i] + (j + 1), v: half(xs, i) * half(ys, j) * p * nf / 1000, i: i, j: j });
        vals.forEach(function (c) { d.shapes.push(sRect(c.id, s7r(gf.X(c.i) - 12), s7r(gf.Y(c.j) - 12), 24, 24, { fill: 'solid', weight: 2 })); });
      } else {
        for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) vals.push({ id: 'gir-' + (j + 1) + 'ABCD'[i] + 'ABCD'[i + 1], v: xs[i] * half(ys, j) * p * nf / 1000, i: i, j: j });
        for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) d.shapes.push(sRect(null, s7r(gf.X(i) - 9), s7r(gf.Y(j) - 9), 18, 18, { fill: 'solid', weight: 2 }));
        vals.forEach(function (c) { d.shapes.push(sRect(c.id, s7r(gf.X(c.i) + 14), s7r(gf.Y(c.j) - 10), s7r(gf.X(c.i + 1) - gf.X(c.i) - 28), 20, { fill: 'none', weight: 1, dash: true })); });
      }
      const sorted = vals.slice().sort(function (a, b) { return b.v - a.v; });
      if (sorted[0].v < 1.08 * sorted[1].v) again();
      const best = sorted[0];
      const what = kind === 'hot-column' ? 'column' : 'girder segment';
      const total = nf === 1 ? 'one floor' : nf + ' floors of equal load';
      return hot({
        prompt: 'The framing plan below is a typical floor of the ' + site + '. Beams span in the vertical direction of the plan and bear on girders that run along the numbered grid lines (1, 2, 3 ...) from column to column; the column lines are lettered. The bays are not all the same size, as the dimensions show. ' +
          'The floor and its finishes weigh ' + p + ' psf in all' + (kind === 'hot-column' ? ', and the column stack carries ' + total : '') + '. Click the ' + what + ' that carries the largest ' + (kind === 'hot-column' ? 'axial load from the floors' : 'total load') + '.',
        drawing: d, answer: [best.id],
        hints: kind === 'hot-column' ? ['Each column collects the floor halfway to its neighbors in both directions.', 'Compute the tributary area of every column from the bay dimensions; the column with the largest area has the largest load because the load per square foot is the same.']
          : ['A girder supports the beams that frame into it: it collects the floor halfway to the next girder line on each side, over its own length.', 'For each segment, multiply its length by its tributary width; the largest product carries the most load.'],
        why: kind === 'hot-column' ? 'Tributary area of a column is the half-bay width on each side times the half-bay depth above and below. ' + sorted.slice(0, 3).map(function (c) { return c.id.replace('col-', '') + ': ' + tnum(c.v * 1000 / (p * nf), 0) + ' ft²'; }).join(', ') +
          '. Column ' + best.id.replace('col-', '') + ' has the largest tributary area, ' + tnum(best.v * 1000 / (p * nf), 0) + ' ft², so it carries ' + fx(best.v, 1) + ' kips from ' + nf + (nf === 1 ? ' floor' : ' floors') + ' at ' + p + ' psf.' :
          'Load on a girder segment = length $\\times$ tributary width $\\times$ ' + p + ' psf. ' + 'The three largest segments are ' + sorted.slice(0, 3).map(function (c) { return 'line ' + c.id[4] + ' from ' + c.id[5] + ' to ' + c.id[6] + ' (' + fx(c.v, 1) + ' kips)'; }).join(', ') + '. ' +
          'The segment on line ' + best.id[4] + ' from ' + best.id[5] + ' to ' + best.id[6] + ' carries the most: ' + fx(best.v, 1) + ' kips.',
        meta: { kind: kind, xs: xs, ys: ys, p: p, nf: nf },
      });
    }
    // mc-reaction: the end reaction of a floor beam
    const sp = r.pick([4, 5, 6, 8, 10]), L = r.step(20, 32, 2), D = r.step(55, 95, 5), Lv = r.pick([40, 50, 60, 80, 100]), wp = r.step(100, 400, 50);
    const w = (D + Lv) * sp + wp, R = w * L / 2 / 1000, e1 = w * L / 1000, e2 = ((D + Lv) * 2 * sp + wp) * L / 2 / 1000, e3 = (D + Lv) * sp * L / 2 / 1000;
    return s7Mc(r, {
      prompt: 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between girders and is one of a row of parallel beams spaced ' + sp + ' ft on center. The floor carries a dead load of ' + D + ' psf (the beam\u2019s weight included) and a live load of ' + Lv +
        ' psf. A masonry partition weighing ' + wp + ' plf runs along the full length of this beam. The slab collects load halfway to the neighboring beams.' + fig(s7StripFig(sp, L, 'Beam')) +
        'The figure is a plan of three parallel beams between two girders, with the dashed strip showing the floor area that the middle beam collects. What is the load that this beam delivers to each girder (its end reaction)?',
      vals: [R, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
      hints: ['The beam\u2019s line load is the floor loads times its tributary width, plus the partition, which is already a line load.', 'A uniformly loaded simple beam sends half of its total load to each end.'],
      why: 'Line load $w = (D + L)\\,s + w_p = (' + D + ' + ' + Lv + ')(' + sp + ') + ' + wp + ' = ' + tnum(w, 0) + '$ plf. Each end receives half of $wL$: $' + tnum(w, 0) + ' \\times ' + L + '/2 = ' + tnum(w * L / 2, 0) + '$ lb $= ' + fx(R, 1) + '$ kips. ' + fx(e1, 1) +
        ' kips is the whole load $wL$, which is the total on the beam and not what one girder receives; ' + fx(e2, 1) + ' kips takes the tributary width as ' + 2 * sp + ' ft (the full spacing on each side instead of half); ' + fx(e3, 1) + ' kips leaves out the partition.',
      meta: { kind: kind, s: sp, L: L, D: D, Lv: Lv, wp: wp },
    });
  };

  // =================== C7-02 Forces and moments ===================
  const S7D2R = Math.PI / 180;
  // a force's direction in words from its angle (degrees counterclockwise from +x)
  function s7Dir(a) {
    const q = a < 90 ? 0 : a < 180 ? 1 : a < 270 ? 2 : 3;
    const off = [a, 180 - a, a - 180, 360 - a][q];
    return [ 'up and to the right, ' + off + '\u00b0 above the horizontal', 'up and to the left, ' + off + '\u00b0 above the horizontal',
      'down and to the left, ' + off + '\u00b0 below the horizontal', 'down and to the right, ' + off + '\u00b0 below the horizontal'][q];
  }
  // components of a force (kips) at angle a degrees counterclockwise from +x
  const s7Fx = function (F, a) { return F * Math.cos(a * S7D2R); };
  const s7Fy = function (F, a) { return F * Math.sin(a * S7D2R); };
  const s7Sub = ['\u2081', '\u2082', '\u2083'];

  // forces pulling away from a point O; each {F, a}; the figure labels the magnitude and the angle from the horizontal
  function s7ForceFig(fs) {
    const d = dw(640, 310, 'Forces acting on a connection (not to scale)'), ox = 320, oy = 155, mx = Math.max.apply(null, fs.map(function (f) { return f.F; }));
    d.shapes.push(sLine(ox - 190, oy, ox + 190, oy, { weight: 1, dash: true }));
    const placed = [], small = [], big = [];
    fs.forEach(function (f, k) {
      const len = 70 + 60 * f.F / mx, c = Math.cos(f.a * S7D2R), s = Math.sin(f.a * S7D2R), hx = ox + len * c, hy = oy - len * s;
      d.shapes.push(sArrow(ox, oy, s7r(hx), s7r(hy), { weight: 3 }));
      const lab = 'F' + (k + 1) + ' = ' + f.F + ' kips';
      const right = c >= 0, tx = hx + (right ? 8 : -8), ty = hy + (s >= 0 ? -8 : 12);
      d.shapes.push(sText(s7r(Math.max(8, Math.min(632, tx))), s7r(ty), lab, { anchor: right ? 'start' : 'end', size: 14 }));
      const ref = c >= 0 ? 0 : 180, ang = [f.a, 180 - f.a, f.a - 180, 360 - f.a][f.a < 90 ? 0 : f.a < 180 ? 1 : f.a < 270 ? 2 : 3];
      const midA = (ref + (f.a > 180 && c >= 0 ? f.a - 360 : f.a)) / 2, rr = 54;
      if (ang < 30) small.push({ f: f, c: c, s: s, ang: ang });
      else big.push({ f: f, c: c, s: s, ang: ang, midA: midA, rr: rr });
    });
    const rays = fs.map(function (g) { return [Math.cos(g.a * S7D2R), -Math.sin(g.a * S7D2R)]; });
    const clear = function (x, y) {
      const hitL = placed.some(function (p) { return Math.abs(p[0] - x) < 36 && Math.abs(p[1] - y) < 16; });
      const hitR = rays.some(function (u) { const t = (x - ox) * u[0] + (y - oy) * u[1]; if (t < 0) return false; return Math.abs((x - ox) * u[1] - (y - oy) * u[0]) < 13; });
      return !hitL && !hitR && Math.abs(y - oy) >= 9;
    };
    big.forEach(function (q) {
      let best = null;
      [54, 76, 98].forEach(function (rr) {
        if (best) return;
        const x = ox + rr * Math.cos(q.midA * S7D2R), y = oy - rr * Math.sin(q.midA * S7D2R);
        if (clear(x, y)) best = [x, y];
      });
      if (!best) best = [ox + q.rr * Math.cos(q.midA * S7D2R), oy - q.rr * Math.sin(q.midA * S7D2R)];
      placed.push(best);
      d.shapes.push(sText(s7r(best[0]), s7r(best[1]), q.ang + '\u00b0', { anchor: 'middle', size: 13 }));
    });
    // narrow wedges: put the angle beside the force at the first spot that touches no other label or force
    small.forEach(function (q) {
      let best = null;
      [[52, 1], [52, -1], [80, 1], [80, -1], [104, 1], [104, -1], [130, 1], [130, -1]].forEach(function (cand) {
        if (best) return;
        const x = ox + cand[0] * q.c, y = oy - cand[0] * q.s + cand[1] * 17 * (q.s >= 0 ? -1 : 1);
        if (clear(x, y)) best = [x, y];
      });
      if (!best) best = [ox + 52 * q.c, oy - 52 * q.s + (q.s >= 0 ? -13 : 13)];
      placed.push(best);
      d.shapes.push(sText(s7r(best[0]), s7r(best[1]), q.ang + '\u00b0', { anchor: 'middle', size: 13 }));
    });
    // the letter O goes in the widest gap between the forces
    const angs = fs.map(function (f) { return f.a; }).sort(function (p, q) { return p - q; });
    let gap = -1, gmid = 0;
    angs.forEach(function (a, i) { const nx = i + 1 < angs.length ? angs[i + 1] : angs[0] + 360, g = nx - a; if (g > gap) { gap = g; gmid = a + g / 2; } });
    const og = s7r(ox + 22 * Math.cos(gmid * S7D2R)), oq = s7r(oy - 22 * Math.sin(gmid * S7D2R) + (Math.abs(Math.sin(gmid * S7D2R)) < 0.3 ? -10 : 0));
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(og, oq, 'O', { anchor: 'middle', size: 14 }));
    return d;
  }

  // a post with a force applied at P, (x, y) feet from the base O
  function s7MomentFig(x, y, F, a) {
    const d = dw(640, 350, 'A force applied to a post (not to scale)'), s = Math.min(22, 170 / y, 250 / x), ox = 210, oy = 285;
    const px = ox + x * s, py = oy - y * s, c = Math.cos(a * S7D2R), sn = Math.sin(a * S7D2R);
    d.shapes.push(sLine(ox - 40, oy, ox + 40, oy, { weight: 2 }), sLine(ox, oy, ox, s7r(py - 20), { weight: 4 }));
    d.shapes.push(sLine(ox, s7r(py), s7r(px), s7r(py), { weight: 3 }));
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(ox - 12, oy + 18, 'O', { anchor: 'end', size: 14 }));
    d.shapes.push(sCircle(null, s7r(px), s7r(py), 4, { fill: 'solid', weight: 1 }), sText(s7r(px + (c >= 0 ? -14 : 12)), s7r(py + (c >= 0 ? 16 : 22)), 'P', { anchor: c >= 0 ? 'end' : 'start', size: 14 }));
    d.shapes.push(sArrow(s7r(px), s7r(py), s7r(px + 80 * c), s7r(py - 80 * sn), { weight: 3 }));
    if (c >= 0) d.shapes.push(sText(s7r(Math.min(540, px + 80 * c + 8)), s7r(py - 80 * sn + (sn >= 0 ? -8 : 14)), 'F = ' + F + ' kips', { anchor: 'start', size: 14 }));
    else d.shapes.push(sText(s7r(px + 12), s7r(py - 14), 'F = ' + F + ' kips', { anchor: 'start', size: 14 }));
    d.shapes.push(sDim(ox, oy + 44, s7r(px), oy + 44, s7Ft(x), 0));
    d.shapes.push(sDim(ox - 40, oy, ox - 40, s7r(py), s7Ft(y), 0));
    return d;
  }

  G['C7-02'] = function (r) {
    const kind = r.pick(['resultant', 'resultant', 'components-table', 'moment', 'moment', 'cables', 'boom', 'mc-moment', 'mc-moment']);
    const site = r.pick(s7Sites);
    const pickForces = function (n) {
      const fs = [], used = [];
      for (let k = 0; k < n; k++) {
        const F = r.step(4, 20, 1), a = r.int(10, 80) + 90 * r.int(0, 3);
        fs.push({ F: F, a: a });
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dd = Math.abs(fs[i].a - fs[j].a) % 360; if (Math.min(dd, 360 - dd) < 40) again(); }
      return fs;
    };
    const stepsOf = function (fs) {
      return fs.map(function (f, k) { return 'F' + (k + 1) + ': $F_x = ' + f.F + '\\cos ' + (f.a <= 90 ? f.a : f.a <= 180 ? 180 - f.a : f.a <= 270 ? f.a - 180 : 360 - f.a) + '^\\circ$ with its sign $= ' + fx(s7Fx(f.F, f.a), 2) + '$, $F_y = ' + fx(s7Fy(f.F, f.a), 2) + '$ kips'; }).join('; ');
    };
    if (kind === 'resultant' || kind === 'components-table') {
      const n = kind === 'resultant' ? r.int(2, 3) : 3, fs = pickForces(n);
      const Rx = s7Sum(fs.map(function (f) { return s7Fx(f.F, f.a); })), Ry = s7Sum(fs.map(function (f) { return s7Fy(f.F, f.a); })), R = Math.hypot(Rx, Ry);
      const mx = Math.max.apply(null, fs.map(function (f) { return f.F; }));
      if (R < 0.3 * mx) again();
      const list = fs.map(function (f, k) { return 'F' + (k + 1) + ' = ' + f.F + ' kips acts ' + s7Dir(f.a); }).join('; ');
      const base = 'The forces in ' + (kind === 'resultant' ? 'the figure act' : 'the table act') + ' on a gusset plate at the ' + site + ' (a connection in a steel frame), all pulling away from the point O. ' + list + '. Take $x$ positive to the right and $y$ positive up.';
      if (kind === 'resultant') {
        const wantAng = r.rand() < 0.5;
        let th = Math.atan2(Ry, Rx) / S7D2R; if (th < 0) th += 360;
        const why0 = stepsOf(fs) + '. Sums: $R_x = ' + fx(Rx, 2) + '$ kips and $R_y = ' + fx(Ry, 2) + '$ kips.';
        if (!wantAng) return s7Num({
          prompt: base + fig(s7ForceFig(fs)) + 'The figure shows the forces and their angles from the horizontal. Find the magnitude of the resultant of the forces, in kips, ' + s7Say(1, 'kip') + '.',
          v: R, d: 1, mult: 1, unit: 'kips',
          hints: ['Resolve every force into a horizontal and a vertical component, with signs: right and up are positive.', 'Add the components separately, then combine the two sums with $R = \\sqrt{R_x^2 + R_y^2}$.'],
          why: why0 + ' $R = \\sqrt{' + fx(Rx, 2) + '^2 + ' + fx(Ry, 2) + '^2} = ' + fx(R, 1) + '$ kips.',
          meta: { kind: kind, forces: fs, ask: 'R' },
        });
        return s7Num({
          prompt: base + fig(s7ForceFig(fs)) + 'The figure shows the forces and their angles from the horizontal. Find the direction of the resultant as an angle measured counterclockwise from the positive $x$ axis, between 0\u00b0 and 360\u00b0, in degrees, ' + s7Say(1, 'degree') + '.',
          v: th, d: 1, mult: 1, unit: '\u00b0',
          hints: ['Sum the horizontal and the vertical components separately, keeping their signs.', 'The angle is $\\tan^{-1}(R_y/R_x)$, but check the quadrant from the signs of $R_x$ and $R_y$ before you answer.'],
          why: why0 + ' The reference angle is $\\tan^{-1}(|R_y|/|R_x|) = ' + fx(Math.atan(Math.abs(Ry / Rx)) / S7D2R, 1) + '^\\circ$; with $R_x$ ' + (Rx >= 0 ? 'positive' : 'negative') + ' and $R_y$ ' + (Ry >= 0 ? 'positive' : 'negative') +
            ' the resultant lies ' + (Rx >= 0 ? (Ry >= 0 ? 'up and to the right' : 'down and to the right') : (Ry >= 0 ? 'up and to the left' : 'down and to the left')) + ', so the angle from the positive $x$ axis is $' + fx(th, 1) + '^\\circ$.',
          meta: { kind: kind, forces: fs, ask: 'angle' },
        });
      }
      // components-table: carry rounded components
      const rows = [], cx = [], cy = [];
      fs.forEach(function (f, k) {
        const a = roundTo(s7Fx(f.F, f.a), 2), b = roundTo(s7Fy(f.F, f.a), 2); cx.push(a); cy.push(b);
        rows.push(['F' + (k + 1), String(f.F), s7Dir(f.a), { v: a, tol: 0.005 }, { v: b, tol: 0.005 }]);
      });
      const sx = roundTo(s7Sum(cx), 2), sy = roundTo(s7Sum(cy), 2), Rr = Math.hypot(sx, sy);
      rows.push(['Sum', '', '', { v: sx, tol: 0.01 }, { v: sy, tol: 0.01 }]);
      rows.push(['Resultant magnitude R', '', '', { v: roundTo(Rr, 2), tol: 0.01 }, '']);
      return s7Tb({
        prompt: base + fig(s7ForceFig(fs)) + 'Fill in the table: the horizontal and vertical components of each force (right and up positive), their sums, and the magnitude of the resultant. Round each component ' + s7Say(2, 'kip') +
          ', add the rounded components for the sums, and find the resultant from the rounded sums.',
        header: ['Force', 'Magnitude (kips)', 'Direction', 'Horizontal component (kips)', 'Vertical component (kips)'], rows: rows,
        hints: ['Each component is the magnitude times the cosine (horizontal) or sine (vertical) of the angle from the horizontal, with the sign set by the direction in words.', 'Sum the components in each column, then $R = \\sqrt{(\\sum F_x)^2 + (\\sum F_y)^2}$.'],
        why: stepsOf(fs) + '. Sums: $\\sum F_x = ' + fx(sx, 2) + '$ and $\\sum F_y = ' + fx(sy, 2) + '$ kips. $R = \\sqrt{' + fx(sx, 2) + '^2 + ' + fx(sy, 2) + '^2} = ' + fx(Rr, 2) + '$ kips.',
        meta: { kind: kind, forces: fs },
      });
    }
    if (kind === 'moment' || kind === 'mc-moment') {
      const x = r.step(3, 9, 1), y = r.step(4, 14, 1), F = r.step(4, 16, 1), a = r.int(20, 70) + 90 * r.int(0, 3);
      const Fx = s7Fx(F, a), Fy = s7Fy(F, a), M = x * Fy - y * Fx;
      if (Math.abs(M) < 0.15 * Math.max(Math.abs(x * Fy), Math.abs(y * Fx))) again();
      const fg = s7MomentFig(x, y, F, a);
      const base = 'A bracket for a ' + site + ' sign is fixed to a post at O. A cable pulls on the bracket at point P, which is ' + x + ' ft to the right of O and ' + y + ' ft above it. The cable force is F = ' + F + ' kips, acting ' + s7Dir(a) + '.' + fig(fg);
      const why0 = 'Components of F: $F_x = ' + fx(Fx, 2) + '$ kips and $F_y = ' + fx(Fy, 2) + '$ kips (right and up positive). With P at $(' + x + ', ' + y + ')$ ft, $M_O = x F_y - y F_x = (' + x + ')(' + fx(Fy, 2) + ') - (' + y + ')(' + fx(Fx, 2) + ') = ' + fx(M, 1) + '$ kip-ft';
      if (kind === 'moment') return s7Num({
        prompt: base + 'The figure shows the post, the point P and the force. Find the moment of the force about O, in kip-ft, ' + s7Say(1, 'kip-ft') + ', counterclockwise positive.',
        v: M, d: 1, mult: 1, unit: 'kip-ft',
        hints: ['Resolve the force into horizontal and vertical components; each component has its own moment arm about O.', 'A vertical component acts at the horizontal distance $x$ and a horizontal component at the vertical distance $y$; counterclockwise is positive, so $M = x F_y - y F_x$.'],
        why: why0 + ', ' + (M >= 0 ? 'counterclockwise' : 'clockwise') + '. Check with the perpendicular distance: $d = |M|/F = ' + fx(Math.abs(M) / F, 2) + '$ ft, which is less than the distance $' + fx(Math.hypot(x, y), 2) + '$ ft from O to P because the force does not act perpendicular to OP.',
        meta: { kind: kind, x: x, y: y, F: F, a: a },
      });
      const e1 = F * Math.hypot(x, y) * (M >= 0 ? 1 : -1), e2 = x * Fx - y * Fy, e3 = x * Fy;
      return s7Mc(r, {
        prompt: base + 'The figure shows the post, the point P and the force. What is the moment of the force about O, counterclockwise positive?',
        vals: [M, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kip-ft'; },
        hints: ['The moment arm of a force is the perpendicular distance from the point to its line of action, not the distance to where it is applied.', 'Resolve the force into components: the vertical component acts at the distance $x$, the horizontal component at the distance $y$, and they turn the post in opposite directions.'],
        why: why0 + '. ' + fx(e1, 1) + ' kip-ft multiplies the whole force by the distance OP, but the force is not perpendicular to OP; ' + fx(e2, 1) + ' kip-ft swaps the components (cosine and sine exchanged); ' + fx(e3, 1) + ' kip-ft counts only the vertical component and forgets that the horizontal component also turns the post about O.',
        meta: { kind: kind, x: x, y: y, F: F, a: a },
      });
    }
    if (kind === 'cables') {
      const W = r.step(4, 20, 1), al = r.step(20, 65, 5), be = r.step(20, 65, 5);
      if (al === be) again();
      const TA = W * Math.cos(be * S7D2R) / Math.sin((al + be) * S7D2R), TB = W * Math.cos(al * S7D2R) / Math.sin((al + be) * S7D2R), askA = r.rand() < 0.5;
      const d = dw(640, 300, 'A weight hung from two cables (not to scale)'), cx = 320, cy = 200, Lc = 170;
      const ax = cx - Lc * Math.cos(al * S7D2R), ay = cy - Lc * Math.sin(al * S7D2R), bx = cx + Lc * Math.cos(be * S7D2R), by = cy - Lc * Math.sin(be * S7D2R);
      d.shapes.push(sLine(s7r(ax), s7r(ay), cx, cy, { weight: 3 }), sLine(cx, cy, s7r(bx), s7r(by), { weight: 3 }));
      d.shapes.push(sCircle(null, s7r(ax), s7r(ay), 6, { fill: 'white', weight: 2 }), sCircle(null, s7r(bx), s7r(by), 6, { fill: 'white', weight: 2 }));
      d.shapes.push(sText(s7r(ax - 12), s7r(ay + 4), 'A', { anchor: 'end' }), sText(s7r(bx + 12), s7r(by + 4), 'B', { anchor: 'start' }), sText(cx + 12, cy + 16, 'C', {}));
      d.shapes.push(sArrow(cx, cy, cx, cy + 70, { weight: 3 }), sText(cx + 10, cy + 60, 'W = ' + W + ' kips', {}));
      d.shapes.push(sLine(cx - 150, cy, cx - 6, cy, { weight: 1, dash: true }), sLine(cx + 6, cy, cx + 150, cy, { weight: 1, dash: true }));
      const dxa = Math.min(130, Math.max(54, 20 / Math.tan(al * S7D2R) + 24)), dxb = Math.min(130, Math.max(54, 20 / Math.tan(be * S7D2R) + 24));
      d.shapes.push(sText(s7r(cx - dxa), cy - 9, al + '\u00b0', { anchor: 'middle', size: 14 }), sText(s7r(cx + dxb), cy - 9, be + '\u00b0', { anchor: 'middle', size: 14 }));
      const T = askA ? TA : TB;
      return s7Num({
        prompt: s7A(W, true) + ' ' + W + '-kip lighting truss for the ' + site + ' lobby hangs from point C, where two cables meet. Cable AC runs up and to the left to a ceiling anchor at A, ' + al + '\u00b0 above the horizontal, and cable BC runs up and to the right to an anchor at B, ' + be + '\u00b0 above the horizontal. Ignore the weight of the cables.' + fig(d) +
          'The figure shows the two cables meeting at C with the weight hanging from C. Find the tension in cable ' + (askA ? 'AC' : 'BC') + ', in kips, ' + s7Say(2, 'kip') + '.',
        v: T, d: 2, mult: 1, unit: 'kips',
        hints: ['Point C is in equilibrium: the horizontal components of the two tensions must balance each other, and the vertical components must balance the weight.', 'Write $T_{AC}\\cos\\alpha = T_{BC}\\cos\\beta$ and $T_{AC}\\sin\\alpha + T_{BC}\\sin\\beta = W$, then solve the two equations for the two tensions.'],
        why: 'Horizontal: $T_{AC}\\cos ' + al + '^\\circ = T_{BC}\\cos ' + be + '^\\circ$, so $T_{BC} = ' + fx(Math.cos(al * S7D2R) / Math.cos(be * S7D2R), 4) + '\\,T_{AC}$. Vertical: $T_{AC}\\sin ' + al + '^\\circ + T_{BC}\\sin ' + be + '^\\circ = ' + W +
          '$. Substituting and solving gives $T_{AC} = W\\cos\\beta/\\sin(\\alpha + \\beta) = ' + fx(TA, 2) + '$ kips and $T_{BC} = W\\cos\\alpha/\\sin(\\alpha + \\beta) = ' + fx(TB, 2) + '$ kips. Check: the vertical components ' + fx(TA * Math.sin(al * S7D2R), 2) + ' + ' + fx(TB * Math.sin(be * S7D2R), 2) + ' = ' + W + ' kips.',
        meta: { kind: kind, W: W, al: al, be: be, ask: askA ? 'A' : 'B' },
      });
    }
    // boom: a horizontal strut and a tie hold a load at the tip
    const W = r.step(4, 20, 1), th = r.step(25, 60, 5), Lb = r.step(8, 16, 2), askCable = r.rand() < 0.5;
    const T = W / Math.sin(th * S7D2R), Cs = W / Math.tan(th * S7D2R);
    const d = dw(640, 350, 'A strut and a cable holding a load (not to scale)'), wx = 130, ty = 265;
    const Ld = Math.max(130, Math.min(360, 150 / Math.tan(th * S7D2R))), tx = wx + Ld, cyy = ty - Ld * Math.tan(th * S7D2R);
    d.shapes.push(sRect(null, wx - 26, 10, 26, 330, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sLine(wx, ty, tx, ty, { weight: 5 }), sLine(wx, s7r(cyy), tx, ty, { weight: 3 }));
    d.shapes.push(sCircle(null, tx, ty, 5, { fill: 'solid', weight: 1 }), sArrow(tx, ty, tx, ty + 62, { weight: 3 }), sText(tx + 10, ty + 52, 'W = ' + W + ' kips', {}));
    d.shapes.push(sText(s7r((wx + tx) / 2), ty + 22, 'Strut', { anchor: 'middle' }), sText(s7r((wx + tx) / 2 + 12), s7r((cyy + ty) / 2 - 12), 'Cable', { anchor: 'start' }));
    d.shapes.push(sText(s7r(tx - 56), ty - 12, th + '\u00b0', { anchor: 'end', size: 14 }));
    const ask = askCable ? T : -Cs;
    return s7Num({
      prompt: 'A canopy over the entrance of the ' + site + ' is held out from a wall by a horizontal steel strut, ' + Lb + ' ft long, pinned to the wall at one end. A cable runs from the free end of the strut up to the wall, making an angle of ' + th + '\u00b0 with the horizontal strut. ' + s7A(W, true) + ' ' + W +
        '-kip load hangs from the free end. Ignore the weights of the strut and the cable.' + fig(d) + 'The figure shows the strut, the cable and the load at the free end. Find the ' + (askCable ? 'tension in the cable, in kips, ' + s7Say(2, 'kip') + '.' : 'force in the strut, in kips, ' + s7Say(2, 'kip') + ', with tension positive and compression negative.'),
      v: ask, d: 2, mult: 1, unit: 'kips',
      hints: ['The free end is a point in equilibrium under three forces: the load, the cable pull and the strut force.', 'The vertical component of the cable must carry the load: $T\\sin\\theta = W$. The horizontal component of the cable pulls the end toward the wall, so the strut must push back: $C = T\\cos\\theta$.'],
      why: 'Vertical equilibrium of the free end: $T\\sin ' + th + '^\\circ = ' + W + '$, so $T = ' + W + '/\\sin ' + th + '^\\circ = ' + fx(T, 2) + '$ kips (tension). Horizontal: the cable pulls toward the wall with $T\\cos ' + th + '^\\circ = ' + fx(Cs, 2) + '$ kips, which the strut resists by pushing outward: the strut is in compression, $' + fx(-Cs, 2) + '$ kips with tension positive.',
      meta: { kind: kind, W: W, th: th, ask: askCable ? 'T' : 'C' },
    });
  };

  // =================== C7-03 Supports and reactions ===================
  const s7Kips = function (v, d) { return fx(v, d == null ? 1 : d) + ' kips'; };

  // text describing loads for a prompt, and the matching drawing labels
  function s7LoadWords(loads, L) {
    const parts = loads.slice().sort(function (p, q) { return (p[0] === 'w' ? -1 : p[1]) - (q[0] === 'w' ? -1 : q[1]); }).map(function (l) {
      if (l[0] === 'w') return 'a uniform load of ' + l[3] + ' kip/ft ' + (L != null && l[1] === 0 && l[2] === L ? 'over the whole span' : 'from ' + l[1] + ' ft to ' + l[2] + ' ft from the left end');
      return s7A(l[2]) + ' ' + l[2] + '-kip point load at ' + l[1] + ' ft from the left end';
    });
    return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
  }
  function s7LoadLabs(loads) {
    return loads.map(function (l) { return l[0] === 'w' ? { t: 'w', x1: l[1], x2: l[2], lab: 'w = ' + l[3] + ' kip/ft' } : { t: 'P', x: l[1], lab: 'P = ' + l[2] + ' kips' }; });
  }
  // moment-about-a-support terms for the solutions: sum of load * arm measured from x0
  function s7MomTerms(loads, x0) {
    return loads.map(function (l) {
      if (l[0] === 'P') return l[2] + '(' + fx(Math.abs(l[1] - x0), 1).replace(/\.0$/, '') + ')';
      const len = l[2] - l[1], arm = Math.abs((l[1] + l[2]) / 2 - x0);
      return l[3] + '(' + len + ')(' + fx(arm, 1).replace(/\.0$/, '') + ')';
    }).join(' + ');
  }

  G['C7-03'] = function (r) {
    const kind = r.pick(['simple-pt', 'simple-pt', 'overhang', 'overhang', 'cant-table', 'mc-reaction', 'mc-reaction', 'hot-support', 'hot-support']);
    const site = r.pick(s7Sites);
    if (kind === 'simple-pt' || kind === 'mc-reaction') {
      const L = r.step(16, 40, 2), np = r.int(1, 2), loads = [], xa = r.step(0, L - 8, 2), xb = r.step(xa + 4, Math.min(L, xa + 20), 2), w = r.step(0.6, 2.4, 0.2);
      const pts = [];
      for (let k = 0; k < np; k++) { const a = r.step(2, L - 2, 2), P = r.step(4, 24, 2); if (a > xa - 1 && a < xb + 1) again(); pts.push([a, P]); }
      if (np === 2 && pts[0][0] === pts[1][0]) again();
      pts.sort(function (p, q) { return p[0] - q[0]; });
      loads.push(['w', xa, xb, w]);
      pts.forEach(function (p) { loads.push(['P', p[0], p[1]]); });
      const b = beam(L, loads, [0, L]), RA = b.reactions.A, RB = b.reactions.B;
      if (RA < 1 || RB < 1) again();
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads) });
      const desc = 'A steel beam over the lobby of the ' + site + ' spans ' + L + ' ft between a pin support at A (left end) and a roller support at B (right end). It carries ' + s7LoadWords(loads, L) + '. The beam\u2019s own weight is included in the loads.';
      const tot = b.total;
      if (kind === 'simple-pt') {
        const askB = r.rand() < 0.5, x0 = askB ? 0 : L, R = askB ? RB : RA, other = askB ? RA : RB;
        return s7Num({
          prompt: desc + fig(fg) + 'The figure shows the beam with its loads and dimensions. Find the vertical reaction at ' + (askB ? 'B' : 'A') + ', in kips, ' + s7Say(1, 'kip') + '.',
          v: R, d: 1, unit: 'kips',
          hints: ['Take moments about the other support, so that its unknown reaction drops out of the equation.', 'Replace the uniform load by its resultant (load per foot times its length) acting at the middle of the loaded length, then solve $\\sum M = 0$.'],
          why: 'Moments about ' + (askB ? 'A' : 'B') + ': the reaction at ' + (askB ? 'B' : 'A') + ' times ' + L + ' ft equals ' + s7MomTerms(loads, x0) + ' $= ' + fx(R * L, 1) + '$ kip-ft, so the reaction is $' + fx(R, 1) +
            '$ kips. Check: the total load is ' + fx(tot, 1) + ' kips, and the other reaction is ' + fx(tot, 1) + ' $-$ ' + fx(R, 1) + ' = ' + fx(other, 1) + ' kips.',
          meta: { kind: kind, L: L, loads: loads, ask: askB ? 'B' : 'A' },
        });
      }
      const len = xb - xa, mid = (xa + xb) / 2, ptM = s7Sum(pts.map(function (p) { return p[1] * p[0]; }));
      const e1 = (ptM + w * len * L / 2) / L, e2 = RA, e3 = (ptM + w * L * L / 2) / L;
      return s7Mc(r, {
        prompt: desc + fig(fg) + 'The figure shows the beam with its loads and dimensions. What is the vertical reaction at B?',
        vals: [RB, e1, e2, e3], d: 1, fmt: function (v) { return s7Kips(v); },
        hints: ['Sum moments about A so that $R_A$ drops out; the uniform load acts as a single force at the middle of the part of the span it covers.', 'The arm of each load is its distance from A, not from the middle of the beam.'],
        why: 'Moments about A: $R_B(' + L + ') = ' + s7MomTerms(loads, 0) + ' = ' + fx(RB * L, 1) + '$ kip-ft, so $R_B = ' + fx(RB, 1) + '$ kips. ' + fx(e1, 1) + ' kips places the resultant of the uniform load at midspan (' + fx(L / 2, 0) + ' ft) instead of ' + fx(mid, 1) + ' ft; ' +
          fx(e2, 1) + ' kips is the reaction at A, found when the moment arms are measured from the wrong support; ' + fx(e3, 1) + ' kips spreads the uniform load over the whole span instead of ' + len + ' ft.',
        meta: { kind: kind, L: L, loads: loads },
      });
    }
    if (kind === 'overhang') {
      const bsp = r.step(16, 28, 2), c = r.step(4, 10, 2), L = bsp + c, w = r.step(0.4, 1.6, 0.2), P = r.step(6, 30, 2), two = r.rand() < 0.5, x2 = r.step(4, bsp - 4, 2), P2 = r.step(4, 16, 2);
      const loads = [['w', 0, L, w], ['P', L, P]];
      if (two) loads.splice(1, 0, ['P', x2, P2]);
      const b = beam(L, loads, [0, bsp]), RA = b.reactions.A, RB = b.reactions.B;
      if (Math.abs(RA) < 1 || Math.abs(RB) < 1) again();
      const askB = r.rand() < 0.5, R = askB ? RB : RA;
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: bsp, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with an overhang (loads not to scale)' });
      const mom = w + ' (' + L + ')(' + fx(L / 2, 1).replace(/\.0$/, '') + ') + ' + P + '(' + L + ')' + (two ? ' + ' + P2 + '(' + x2 + ')' : '');
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' carries a balcony slab on an overhang. It is supported by a pin at A (left end) and a roller at B, ' + bsp + ' ft from A, and extends ' + c + ' ft beyond B, so its total length is ' + L + ' ft. It carries a uniform load of ' + w + ' kip/ft over its whole length' +
          (two ? ', ' + s7A(P2) + ' ' + P2 + '-kip point load ' + x2 + ' ft from A' : '') + ' and ' + s7A(P) + ' ' + P + '-kip point load at the free end (the beam\u2019s weight is included).' + fig(fg) +
          'The figure shows the beam with its support and loads. Find the vertical reaction at ' + (askB ? 'B' : 'A') + ', in kips, ' + s7Say(1, 'kip') + ', taking upward as positive. A negative answer means the support pushes down on the beam.',
        v: R, d: 1, unit: 'kips',
        hints: ['Take moments about A to find $R_B$; the overhang load has a large arm and can make the reaction at A negative.', 'Add the vertical forces for the other reaction: $R_A + R_B$ equals the total load.'],
        why: 'Moments about A (counterclockwise positive): $R_B(' + bsp + ') - [' + mom + '] = 0$, so $R_B = ' + fx(RB, 1) + '$ kips. The total load is ' + fx(b.total, 1) + ' kips, so $R_A = ' + fx(b.total, 1) + ' - ' + fx(RB, 1) + ' = ' + fx(RA, 1) + '$ kips' + (RA < 0 ? ', which is negative: A is pulled down by the overhang and must hold the beam down' : '') + '.',
        meta: { kind: kind, bsp: bsp, L: L, loads: loads, ask: askB ? 'B' : 'A' },
      });
    }
    if (kind === 'cant-table') {
      const L = r.step(8, 16, 2), w = r.step(0.4, 1.6, 0.2), P = r.step(4, 20, 2), xp = r.pick([L, L, L - 2, L - 4]), loads = [['w', 0, L, w], ['P', xp, P]];
      const b = beam(L, loads, 'cantilever'), Rv = b.reactions.R, Mf = Math.abs(b.reactions.M), x0 = L - 4, Ms = Math.abs(b.M(x0));
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'fixed-left' }], loads: s7LoadLabs(loads), title: 'Cantilever beam fixed at the left (loads not to scale)' });
      return s7Tb({
        prompt: 'A cantilevered steel canopy beam at the ' + site + ' is built into a concrete wall at its left end and is free at the right end, ' + L + ' ft away. It carries a uniform load of ' + w + ' kip/ft over its full length and ' + s7A(P) + ' ' + P + '-kip point load ' + xp + ' ft from the wall (beam weight included).' + fig(fg) +
          'The figure shows the beam fixed at the left. Fill in the vertical reaction at the fixed end, the moment the wall must resist at the fixed end, and the bending moment in the beam 4 ft from the free end. Give the two moments as positive magnitudes. Round each entry ' + s7Say(1) + '.',
        header: ['Quantity', 'Value'],
        rows: [['Vertical reaction at the fixed end (kips)', s7B(Rv, 1)], ['Moment at the fixed end, magnitude (kip-ft)', s7B(Mf, 1)], ['Bending moment 4 ft from the free end, magnitude (kip-ft)', s7B(Ms, 1)]],
        hints: ['A cantilever\u2019s fixed support supplies a vertical force equal to the total load and a moment equal to the moment of all the loads about the support.', 'For the moment at a cut, keep the free-end piece: it is the loads beyond the cut times their distances from the cut.'],
        why: 'Total load: $' + w + '(' + L + ') + ' + P + ' = ' + fx(Rv, 1) + '$ kips. Fixed-end moment: $' + w + '(' + L + ')(' + fx(L / 2, 1).replace(/\.0$/, '') + ') + ' + P + '(' + xp + ') = ' + fx(Mf, 1) + '$ kip-ft. At the cut ' + x0 + ' ft from the wall, the free piece is 4 ft long: ' + (xp > x0 ? w + '(4)(2) + ' + P + '(' + fx(xp - x0, 0) + ')' : w + '(4)(2)') + ' $= ' + fx(Ms, 1) + '$ kip-ft.',
        meta: { kind: kind, L: L, loads: loads },
      });
    }
    // hot-support: three separate simple beams
    const spans = [], bs = [];
    for (let k = 0; k < 3; k++) {
      const L = r.step(12, 30, 2), w = r.step(0.2, 1.4, 0.2), a = r.step(2, L - 2, 2), P = r.step(2, 20, 2);
      spans.push({ L: L, w: w, a: a, P: P }); bs.push(beam(L, [['w', 0, L, w], ['P', a, P]], [0, L]));
    }
    const regs = [];
    bs.forEach(function (b, k) { regs.push({ id: 's' + (2 * k + 1), v: b.reactions.A, k: k, side: 'L' }); regs.push({ id: 's' + (2 * k + 2), v: b.reactions.B, k: k, side: 'R' }); });
    const srt = regs.slice().sort(function (p, q) { return q.v - p.v; });
    if (srt[0].v < 1.06 * srt[1].v) again();
    const d = dw(640, 372, 'Three separate beams on their supports (loads not to scale)'), X0 = 110, sc = 480 / 30;
    spans.forEach(function (sp, k) {
      const y = 90 + 112 * k, x1 = X0 + sp.L * sc, xp = X0 + sp.a * sc;
      d.shapes.push(sText(8, y + 4, 'Beam ' + (k + 1), { size: 14 }));
      const n = Math.max(3, Math.round((x1 - X0) / 36));
      for (let j = 0; j <= n; j++) { const x = s7r(X0 + j * (x1 - X0) / n); d.shapes.push(sArrow(x, y - 28, x, y - 3, { weight: 1 })); }
      d.shapes.push(sLine(X0, y - 28, s7r(x1), y - 28, { weight: 1 }), sLine(X0, y, s7r(x1), y, { weight: 4 }));
      d.shapes.push(sArrow(s7r(xp), y - 50, s7r(xp), y - 4, { weight: 3 }), sText(s7r(xp > 440 ? xp - 8 : xp + 8), y - 46, 'P = ' + sp.P + ' kips', { size: 13, anchor: xp > 440 ? 'end' : 'start' }));
      d.shapes.push(xp < (X0 + x1) / 2 ? sText(s7r(x1), y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13, anchor: 'end' }) : sText(X0, y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13 }));
      d.shapes.push(sPoly('s' + (2 * k + 1), [[X0, y + 2], [X0 - 15, y + 26], [X0 + 15, y + 26]], { weight: 2 }), sCircle('s' + (2 * k + 2), s7r(x1), y + 14, 12, { weight: 2 }));
      d.shapes.push(sDim(X0, y + 38, s7r(x1), y + 38, s7Ft(sp.L), 0));
    });
    const best = srt[0];
    const lst = spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ' spans ' + sp.L + ' ft and carries ' + sp.w + ' kip/ft over its whole span and ' + s7A(sp.P) + ' ' + sp.P + '-kip point load ' + sp.a + ' ft from its left support'; }).join('; ');
    return hot({
      prompt: 'Three separate simple beams in the ' + site + ' are each carried by a pin at the left end and a roller at the right end. ' + lst + '. Beam weights are included. Click the support that has the largest vertical reaction of the six.',
      drawing: d, answer: [best.id],
      hints: ['Each beam is its own free body: find both reactions of each beam by moments about one support and the total load.', 'The uniform load splits equally; the point load splits in proportion to its distance from the opposite support.'],
      why: spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ': left ' + fx(bs[k].reactions.A, 1) + ' kips, right ' + fx(bs[k].reactions.B, 1) + ' kips'; }).join('; ') + '. The largest is ' + fx(best.v, 1) + ' kips at the ' + (best.side === 'L' ? 'left (pin)' : 'right (roller)') + ' support of Beam ' + (best.k + 1) + '. Each reaction is $wL/2$ plus the point load times its distance from the other support over $L$.',
      meta: { kind: kind, spans: spans, answer: best.id },
    });
  };

  // =================== C7-04 Trusses ===================
  const S7LET = 'ABCDEFGHIJKLMNOPQ';
  // a parallel-chord truss: type 'pratt', 'howe' or 'warren', n panels of p ft, depth h ft; pin at joint 0, roller at joint n
  function s7TrussBuild(type, n, p, h) {
    const nodes = [], mem = [];
    for (let i = 0; i <= n; i++) nodes.push({ x: i * p, y: 0, nm: S7LET[i] });
    if (type === 'warren') for (let i = 0; i < n; i++) nodes.push({ x: (i + 0.5) * p, y: h, nm: S7LET[n + 1 + i] });
    else for (let i = 0; i <= n; i++) nodes.push({ x: i * p, y: h, nm: S7LET[n + 1 + i] });
    const T = function (i) { return n + 1 + i; };
    const add = function (a, b, kind) { mem.push({ a: a, b: b, kind: kind, id: 'mem-' + [nodes[a].nm, nodes[b].nm].sort().join('') }); };
    for (let i = 0; i < n; i++) add(i, i + 1, 'bot');
    if (type === 'warren') {
      for (let i = 0; i < n - 1; i++) add(T(i), T(i + 1), 'top');
      for (let i = 0; i < n; i++) { add(i, T(i), 'diag'); add(T(i), i + 1, 'diag'); }
    } else {
      for (let i = 0; i < n; i++) add(T(i), T(i + 1), 'top');
      for (let i = 0; i <= n; i++) add(i, T(i), 'vert');
      for (let i = 0; i < n; i++) {
        const left = i < n / 2;
        if (type === 'pratt') { if (left) add(T(i), i + 1, 'diag'); else add(T(i + 1), i, 'diag'); }
        else { if (left) add(i, T(i + 1), 'diag'); else add(i + 1, T(i), 'diag'); }
      }
    }
    return { nodes: nodes, mem: mem, n: n, p: p, h: h, type: type, L: n * p };
  }
  // method of joints, all joints at once: loads is an array of downward point loads per node (kips); returns {F: [...] tension positive, RA, RB} or null
  function s7TrussSolve(tr, loads) {
    const nn = tr.nodes.length, m = tr.mem.length, N = m + 3;
    if (2 * nn !== N) return null;
    const A = [], b = [];
    for (let k = 0; k < 2 * nn; k++) { A.push(new Array(N).fill(0)); b.push(0); }
    tr.mem.forEach(function (e, j) {
      const pa = tr.nodes[e.a], pb = tr.nodes[e.b], L = Math.hypot(pb.x - pa.x, pb.y - pa.y), cx = (pb.x - pa.x) / L, cy = (pb.y - pa.y) / L;
      A[2 * e.a][j] += cx; A[2 * e.a + 1][j] += cy; A[2 * e.b][j] -= cx; A[2 * e.b + 1][j] -= cy;
    });
    A[0][m] = 1; A[1][m + 1] = 1; A[2 * tr.n + 1][m + 2] = 1;
    loads.forEach(function (P, k) { b[2 * k + 1] = P || 0; });
    for (let c = 0; c < N; c++) {
      let q = c;
      for (let i = c + 1; i < N; i++) if (Math.abs(A[i][c]) > Math.abs(A[q][c])) q = i;
      if (Math.abs(A[q][c]) < 1e-10) return null;
      const t = A[c]; A[c] = A[q]; A[q] = t; const tb2 = b[c]; b[c] = b[q]; b[q] = tb2;
      for (let i = 0; i < N; i++) if (i !== c && A[i][c] !== 0) { const f = A[i][c] / A[c][c]; for (let k = c; k < N; k++) A[i][k] -= f * A[c][k]; b[i] -= f * b[c]; }
    }
    const x = b.map(function (v, i) { return v / A[i][i]; });
    return { F: x.slice(0, m).map(function (v) { return Math.abs(v) < 1e-9 ? 0 : v; }), RA: x[m + 1], RB: x[m + 2] };
  }
  // members that carry no force by inspection of unloaded joints (two non-collinear members, or three with two collinear); supports are skipped
  function s7ZeroInspect(tr, loads) {
    const zero = new Set(), nn = tr.nodes.length;
    zero.at = {};
    let changed = true;
    const dir = function (e, k) { const o = tr.nodes[e.a === k ? e.b : e.a], c = tr.nodes[k], L = Math.hypot(o.x - c.x, o.y - c.y); return [(o.x - c.x) / L, (o.y - c.y) / L]; };
    while (changed) {
      changed = false;
      for (let k = 0; k < nn; k++) {
        if (loads[k] || k === 0 || k === tr.n) continue;
        const ms = [];
        tr.mem.forEach(function (e, j) { if ((e.a === k || e.b === k) && !zero.has(j)) ms.push(j); });
        if (ms.length === 2) {
          const u = dir(tr.mem[ms[0]], k), v = dir(tr.mem[ms[1]], k);
          if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 1e-9) { zero.add(ms[0]); zero.add(ms[1]); zero.at[ms[0]] = [k, 2]; zero.at[ms[1]] = [k, 2]; changed = true; }
        } else if (ms.length === 3) {
          for (let a = 0; a < 3; a++) {
            const o = ms.filter(function (_, i) { return i !== a; }), u = dir(tr.mem[o[0]], k), v = dir(tr.mem[o[1]], k);
            if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-9 && u[0] * v[0] + u[1] * v[1] < 0) { zero.add(ms[a]); zero.at[ms[a]] = [k, 3]; changed = true; }
          }
        }
      }
    }
    return zero;
  }
  // the three members crossed by a vertical cut at x = xc (null if not three)
  function s7TrussCut(tr, xc) {
    const o = { top: null, bot: null, diag: null };
    tr.mem.forEach(function (e, j) {
      const a = tr.nodes[e.a], b = tr.nodes[e.b];
      if (e.kind === 'vert') return;
      if (Math.min(a.x, b.x) < xc && Math.max(a.x, b.x) > xc) o[e.kind] = j;
    });
    return o.top == null || o.bot == null || o.diag == null ? null : o;
  }
  function s7TrussWords(tr) {
    const L = tr.nodes.slice(0, tr.n + 1).map(function (q) { return q.nm; });
    const top = tr.nodes.slice(tr.n + 1).map(function (q) { return q.nm; });
    const kindTxt = tr.type === 'pratt' ? 'a Pratt truss: a vertical at every joint, and diagonals that slope down toward midspan' : tr.type === 'howe' ? 'a Howe truss: a vertical at every joint, and diagonals that slope up toward midspan' : 'a Warren truss: no verticals, and diagonals that alternate in direction between the chords';
    return 'The truss is ' + kindTxt + '. It has ' + tr.n + ' panels of ' + tr.p + ' ft and is ' + tr.h + ' ft deep. The bottom joints, left to right, are ' + L.join(', ') + ' and the top joints are ' + top.join(', ') + ' (also left to right). It is supported by a pin at A and a roller at ' + L[tr.n] + '.';
  }
  function s7LoadList(tr, loads) {
    const parts = [];
    loads.forEach(function (P, k) { if (P) parts.push(tr.nodes[k].nm + ' (' + P + ' kips)'); });
    return parts.join(', ');
  }
  // the drawing; hot = members are clickable polygons with the ids of tr.mem
  function s7TrussFig(tr, loads, hot) {
    const s = Math.min(500 / tr.L, 190 / tr.h), X0 = 70, yt = 84, yb = yt + tr.h * s;
    const px = function (k) { return s7r(X0 + tr.nodes[k].x * s); }, py = function (k) { return s7r(tr.nodes[k].y === 0 ? yb : yt); };
    const d = dw(640, Math.round(yb + 134), (hot ? 'Truss: members are clickable bars' : 'Truss with joint loads') + ' (not to scale)');
    const dirAt = function (e, k) { const o = e.a === k ? e.b : e.a, dx = px(o) - px(k), dy = py(o) - py(k), L = Math.hypot(dx, dy); return [dx / L, dy / L]; };
    if (hot) tr.mem.forEach(function (e) { d.shapes.push(sLine(px(e.a), py(e.a), px(e.b), py(e.b), { weight: 3 })); });
    tr.mem.forEach(function (e) {
      if (!hot) { d.shapes.push(sLine(px(e.a), py(e.a), px(e.b), py(e.b), { weight: 3 })); return; }
      const trimFor = function (k) {
        const here = dirAt(e, k); let mn = Math.PI;
        tr.mem.forEach(function (f) { if (f !== e && (f.a === k || f.b === k)) { const o = dirAt(f, k), c = Math.abs(here[0] * o[0] + here[1] * o[1]); mn = Math.min(mn, Math.acos(Math.min(1, c)) ); } });
        const ang = Math.min(mn, Math.PI - mn);
        return Math.max(13, 19 / Math.max(0.35, Math.sin(Math.max(ang, 0.35))));
      };
      const len = Math.hypot(px(e.b) - px(e.a), py(e.b) - py(e.a));
      let t1 = trimFor(e.a), t2 = trimFor(e.b); const cap = 0.3 * len; t1 = Math.min(t1, cap); t2 = Math.min(t2, cap);
      const ux = (px(e.b) - px(e.a)) / len, uy = (py(e.b) - py(e.a)) / len;
      const ax = px(e.a) + ux * t1, ay = py(e.a) + uy * t1, bx = px(e.b) - ux * t2, by = py(e.b) - uy * t2;
      d.shapes.push(s7Mem(e.id, ax, ay, bx, by, 17, 0, { weight: 1 }));
    });
    tr.nodes.forEach(function (q, k) {
      d.shapes.push(sCircle(null, px(k), py(k), 4, { fill: 'white', weight: 2 }));
      const top = q.y > 0;
      if (k === 0) d.shapes.push(sText(px(k) - 20, py(k) + 22, q.nm, { anchor: 'end', size: 14 }));
      else if (k === tr.n) d.shapes.push(sText(px(k) + 20, py(k) + 22, q.nm, { anchor: 'start', size: 14 }));
      else d.shapes.push(sText(px(k) - 8, top ? py(k) - 12 : py(k) + 22, q.nm, { anchor: 'end', size: 14 }));
    });
    loads.forEach(function (P, k) {
      if (!P) return;
      const top = tr.nodes[k].y > 0, x = px(k);
      if (top) d.shapes.push(sArrow(x, yt - 52, x, yt - 6, { weight: 3 }), sText(x, yt - 62, P + ' kips', { anchor: 'middle', size: 14 }));
      else d.shapes.push(sArrow(x, yb + 6, x, yb + 52, { weight: 3 }), sText(x, yb + 66, P + ' kips', { anchor: 'middle', size: 14 }));
    });
    // downward loads on the bottom chord are drawn as arrows pointing down from the joint
    s7Support(d, px(0), yb, 'pin', null); s7Support(d, px(tr.n), yb, 'roller', null);
    d.shapes.push(sDim(px(0), yb + 108, px(tr.n), yb + 108, s7Ft(tr.L) + ' = ' + tr.n + ' panels of ' + s7Ft(tr.p), 0));
    d.shapes.push(sDim(s7r(X0 + tr.L * s + 40), yt, s7r(X0 + tr.L * s + 40), yb, s7Ft(tr.h), 0));
    return d;
  }

  G['C7-04'] = function (r) {
    const kind = r.pick(['sec-member', 'sec-member', 'joint', 'truss-table', 'hot-zero', 'hot-zero', 'mc-chord', 'mc-chord']);
    const site = r.pick(s7Sites);
    const type = r.pick(kind === 'joint' ? ['warren'] : ['pratt', 'howe', 'warren']);
    const n = type === 'warren' ? r.pick([4, 5, 6]) : r.pick([4, 6]), p = r.pick([8, 10, 12]), h = r.pick([8, 10, 12]);
    const tr = s7TrussBuild(type, n, p, h), nn = tr.nodes.length;
    const loads = new Array(nn).fill(0);
    const topSide = r.rand() < 0.5;
    const cand = [];
    tr.nodes.forEach(function (q, k) { if (k === 0 || k === n) return; if (topSide ? q.y > 0 : q.y === 0) cand.push(k); });
    if (type !== 'warren' && topSide) { /* interior top joints only */ const c2 = cand.filter(function (k) { return k !== n + 1 && k !== 2 * n + 1; }); cand.length = 0; c2.forEach(function (k) { cand.push(k); }); }
    const symmetric = kind === 'mc-chord' || kind === 'truss-table';
    if (kind === 'hot-zero') {
      const take = r.shuffle(cand).slice(0, r.int(2, Math.max(2, cand.length - 1)));
      take.forEach(function (k) { loads[k] = r.step(4, 16, 2); });
    } else if (symmetric) { const P = r.step(4, 16, 2); cand.forEach(function (k) { loads[k] = P; }); }
    else cand.forEach(function (k) { loads[k] = r.step(4, 16, 2); });
    if (loads.filter(function (v) { return v; }).length < 2) again();
    const sol = s7TrussSolve(tr, loads);
    if (!sol) again();
    const F = sol.F, mids = function (j) { return tr.mem[j]; };
    const Pxs = []; loads.forEach(function (P, k) { if (P) Pxs.push([tr.nodes[k].x, P]); });
    const Mx = function (x) { return sol.RA * x - s7Sum(Pxs.filter(function (q) { return q[0] < x; }).map(function (q) { return q[1] * (x - q[0]); })); };
    const nm = function (j) { return tr.mem[j].id.replace('mem-', ''); };
    const desc = 'A roof truss at the ' + site + ' carries downward joint loads of ' + s7LoadList(tr, loads) + '. ' + s7TrussWords(tr) + ' ';
    const fg = s7TrussFig(tr, loads, false);
    const lbl = { top: 'top chord', bot: 'bottom chord', diag: 'diagonal' };
    if (kind === 'sec-member' || kind === 'mc-chord') {
      const k = kind === 'mc-chord' ? r.int(1, n - 1) : r.int(1, n - 1);
      const xc = type === 'warren' ? k * p + 0.25 * p : (k - 1 + 0.5) * p + (kind === 'mc-chord' ? 0 : 0);
      const cut = s7TrussCut(tr, type === 'warren' ? xc : (k - 1 + 0.5) * p + 0);
      if (!cut) again();
      const which = kind === 'mc-chord' ? 'top' : r.pick(['top', 'bot', 'diag', 'diag']);
      const j = cut[which], dj = tr.mem[cut.diag];
      const da = tr.nodes[dj.a], db = tr.nodes[dj.b], lowJ = da.y === 0 ? da : db, hiJ = da.y === 0 ? db : da;
      const xcut = type === 'warren' ? xc : (k - 1 + 0.5) * p;
      const V = sol.RA - s7Sum(Pxs.filter(function (q) { return q[0] < xcut; }).map(function (q) { return q[1]; }));
      const phi = Math.atan2(h, Math.abs(db.x - da.x)), left = da.x < db.x ? da : db, sgn = left.y === 0 ? 1 : -1;
      const hand = which === 'top' ? -Mx(lowJ.x) / h : which === 'bot' ? Mx(hiJ.x) / h : -V / (sgn * Math.sin(phi));
      if (Math.abs(hand - F[j]) > 1e-6) throw new Error('truss hand check ' + type + ' ' + which);
      if (Math.abs(F[j]) < 0.5) again();
      const cutTxt = 'Cut the truss with a vertical section through the panel that contains member ' + nm(j) + ', crossing the top chord ' + nm(cut.top) + ', the diagonal ' + nm(cut.diag) + ' and the bottom chord ' + nm(cut.bot) + '.';
      const method = which === 'diag' ? 'Shear in the panel: $V = R_A - \\sum P = ' + fx(sol.RA, 2) + ' - ' + fx(sol.RA - V, 2) + ' = ' + fx(V, 2) + '$ kips. The diagonal makes an angle $\\phi$ with the horizontal, $\\tan\\phi = ' + h + '/' + fx(Math.abs(db.x - da.x), 1) + '$, so $\\sin\\phi = ' + fx(Math.sin(phi), 4) + '$; ' + (sgn > 0 ? 'its left end is at the bottom, so it rises to the right and $F\\sin\\phi$ acts upward on the left piece' : 'its left end is at the top, so it falls to the right and $F\\sin\\phi$ acts downward on the left piece') + '. $\\sum F_y = 0$ gives $F = ' + fx(-V / (sgn * Math.sin(phi)), 2) + '$ kips.'
        : which === 'top' ? 'Take moments about joint ' + lowJ.nm + ', where the diagonal meets the bottom chord, so that only the top chord has a moment arm ($' + h + '$ ft): the bending moment of the loads at that joint is $M = R_A x - \\sum P d = ' + fx(Mx(lowJ.x), 2) + '$ kip-ft, so $F = -M/h = ' + fx(F[j], 2) + '$ kips.'
        : 'Take moments about joint ' + hiJ.nm + ', where the diagonal meets the top chord, so that only the bottom chord has a moment arm ($' + h + '$ ft): the bending moment of the loads at that joint is $M = R_A x - \\sum P d = ' + fx(Mx(hiJ.x), 2) + '$ kip-ft, so $F = M/h = ' + fx(F[j], 2) + '$ kips.';
      const ra = 'The reaction at A is $R_A = ' + fx(sol.RA, 2) + '$ kips (moments about the roller). ';
      if (kind === 'sec-member') return s7Num({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of sections, find the force in member ' + nm(j) + ' (the ' + lbl[which] + ' of one panel), in kips, ' + s7Say(1, 'kip') + ', with tension positive and compression negative.',
        v: F[j], d: 1, mult: 1, unit: 'kips',
        hints: ['Find the reactions first, then cut the truss through three members including the one you want, and keep the left piece.', which === 'diag' ? 'A vertical cut leaves one vertical force equation, $\\sum F_y = 0$, in which the two chords do not appear.' : 'Take moments about the joint where the other two cut members meet: only the member you want has a moment arm.'],
        why: ra + cutTxt + ' ' + method + ' Check: tension is positive, ' + (F[j] < 0 ? 'so the negative sign means compression.' : 'so the positive sign means tension.'),
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(j) },
      });
      // mc-chord: the top chord of the panel; errors
      const Mj = Mx(lowJ.x), Mmid = Math.max.apply(null, tr.nodes.slice(0, n + 1).map(function (q) { return Mx(q.x); })), Ld = Math.hypot(Math.abs(db.x - da.x), h);
      const vals = [-Mj / h, Mj / h, -Mmid / h, -Mj / Ld];
      return s7Mc(r, {
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of sections, what is the force in top chord member ' + nm(cut.top) + '? Tension is positive and compression is negative.',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Cut through the panel with this top chord and take moments about the bottom joint where the diagonal meets the bottom chord.', 'The moment arm of the top chord about that joint is the truss depth, and a top chord under downward loads is pushed.'],
        why: ra + 'Cutting through members ' + nm(cut.top) + ', ' + nm(cut.diag) + ' and ' + nm(cut.bot) + ' and taking moments about joint ' + lowJ.nm + ': $M = ' + fx(Mj, 2) + '$ kip-ft there, so $F = -M/h = ' + fx(vals[0], 1) + '$ kips (compression). ' + fx(vals[1], 1) +
          ' kips has the right size but the wrong sense (a top chord of a simply supported truss is in compression); ' + fx(vals[2], 1) + ' kips uses the largest moment in the truss (' + fx(Mmid, 1) + ' kip-ft) instead of the moment at joint ' + lowJ.nm + '; ' + fx(vals[3], 1) + ' kips divides by the diagonal\u2019s length instead of the depth of the truss.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(cut.top) },
      });
    }
    if (kind === 'joint') {
      const askDiag = r.rand() < 0.5, j = tr.mem.findIndex(function (e) { return askDiag ? (e.a === 0 && e.kind === 'diag') : (e.a === 0 && e.kind === 'bot'); });
      const jd = tr.mem.findIndex(function (e) { return e.a === 0 && e.kind === 'diag'; }), jb = tr.mem.findIndex(function (e) { return e.a === 0 && e.kind === 'bot'; });
      const th = Math.atan2(h, p / 2), hand = askDiag ? -sol.RA / Math.sin(th) : sol.RA / Math.tan(th);
      if (Math.abs(hand - F[j]) > 1e-6) throw new Error('joint hand check');
      return s7Num({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of joints at the pin support A, find the force in member ' + nm(j) + ' (the ' + (askDiag ? 'end diagonal' : 'first bottom chord member') + '), in kips, ' + s7Say(1, 'kip') + ', with tension positive and compression negative.',
        v: F[j], d: 1, mult: 1, unit: 'kips',
        hints: ['Find the vertical reaction at A first, by taking moments about the roller.', 'At joint A the unknowns are the end diagonal and the first bottom chord member: the vertical reaction must be balanced by the vertical component of the diagonal, and the horizontal component of the diagonal by the chord.'],
        why: 'Moments about the roller give $R_A = ' + fx(sol.RA, 2) + '$ kips. The end diagonal rises ' + h + ' ft in ' + fx(p / 2, 1) + ' ft, so $\\sin\\theta = ' + fx(Math.sin(th), 4) + '$ and $\\cos\\theta = ' + fx(Math.cos(th), 4) + '$. Joint A, $\\sum F_y = 0$: $R_A + F_{' + nm(jd) + '}\\sin\\theta = 0$, so $F_{' + nm(jd) + '} = ' + fx(-sol.RA / Math.sin(th), 2) + '$ kips (compression). $\\sum F_x = 0$: $F_{' + nm(jb) + '} + F_{' + nm(jd) + '}\\cos\\theta = 0$, so $F_{' + nm(jb) + '} = ' + fx(sol.RA / Math.tan(th), 2) + '$ kips (tension). Asked: ' + nm(j) + ' $= ' + fx(F[j], 2) + '$ kips.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(j) },
      });
    }
    if (kind === 'truss-table') {
      const idx = r.shuffle(tr.mem.map(function (_, i) { return i; }).filter(function (i) { return Math.abs(F[i]) >= 0.5; })).slice(0, 5);
      if (idx.length < 5) again();
      idx.sort(function (a, b) { return a - b; });
      const rows = idx.map(function (j) { return ['Member ' + nm(j) + ' (' + (tr.mem[j].kind === 'vert' ? 'vertical' : lbl[tr.mem[j].kind]) + ')', s7B(F[j], 1, 1)]; });
      return s7Tb({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Fill in the force in each member listed, in kips, with tension positive and compression negative. Round each entry ' + s7Say(1, 'kip') + '.',
        header: ['Member', 'Force (kips)'], rows: rows,
        hints: ['Start with the reactions, then work joint by joint from the support, or cut a section through the panel of the member you want.', 'Check the signs: the chords of a simply supported truss under downward loads are in compression on top and in tension at the bottom.'],
        why: 'Reactions: $R_A = ' + fx(sol.RA, 2) + '$ and $R_B = ' + fx(sol.RB, 2) + '$ kips. Working joint by joint from the pin (each joint needs $\\sum F_x = 0$ and $\\sum F_y = 0$), or cutting sections, gives ' + idx.map(function (j) { return nm(j) + ' $= ' + fx(F[j], 1) + '$'; }).join(', ') + ' kips; a negative value is compression.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, members: idx.map(nm) },
      });
    }
    // hot-zero
    const zi = s7ZeroInspect(tr, loads), truth = [];
    F.forEach(function (v, j) { if (v === 0) truth.push(j); });
    if (!truth.length || truth.length !== zi.size || truth.some(function (j) { return !zi.has(j); })) again();
    const dh = s7TrussFig(tr, loads, true);
    return hot({
      prompt: desc + 'The figure draws each member as a bar that you can click. Under these loads, click a member that carries no force (a zero-force member).',
      drawing: dh, answer: truth.map(function (j) { return tr.mem[j].id; }),
      hints: ['Look for an unloaded joint where only two members meet that are not in line, or where three meet and two of them are collinear.', 'The member that is not in line with the other two at such a joint carries nothing, because nothing else can balance it.'],
      why: 'Joint-by-joint inspection: ' + truth.map(function (j) { const at = zi.at[j] || [0, 2], k = at[0]; return nm(j) + ' is zero-force: joint ' + tr.nodes[k].nm + ' is unloaded and ' + (at[1] === 2 ? 'only two members that are not in line meet there, so neither can balance the other' : 'three members meet there, two of them in line, so the third cannot be balanced by anything') + ''; }).join('; ') + '. (At a joint, members already shown to carry nothing are left out when counting.) A zero-force member carries nothing under these loads but still braces the truss under other loadings.',
      meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads },
    });
  };

  // =================== C7-05 Shear and moment diagrams ===================
  const s7Dec = function (v, d) { return fx(v, d).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1'); };

  G['C7-05'] = function (r) {
    const kind = r.pick(['mmax', 'zero-shear', 'vm-table', 'hot-segment', 'hot-segment', 'mc-mmax', 'mc-mmax', 'neg-moment']);
    const site = r.pick(s7Sites);
    const L = r.step(16, 36, 2); let w = r.step(0.4, 1.6, 0.2);
    const simple = function (a, P) { const loads = [['w', 0, L, w], ['P', a, P]]; return { loads: loads, b: beam(L, loads, [0, L]) }; };
    const figOf = function (loads, sup, extra) {
      return s7BeamFig({ L: L, sup: sup || [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with its loads (loads not to scale)' });
    };
    if (kind === 'mmax' || kind === 'zero-shear' || kind === 'mc-mmax') {
      let a = r.step(4, L - 4, 2), P = r.step(6, 24, 2);
      if (kind === 'mc-mmax') {
        for (let t = 0; t < 40; t++) {
          const bb = simple(a, P).b;
          if (Math.abs(a - L / 2) >= 4 && spread([bb.maxM, w * L * L / 8 + P * L / 4, bb.M(L / 2), bb.M(a)], 0.04)) break;
          a = r.step(4, L - 4, 2); P = r.step(10, 28, 2); w = r.step(0.4, 1.0, 0.2);
        }
      }
      if (Math.abs(a - L / 2) < 4) again();
      const s = simple(a, P), b = s.b, RA = b.reactions.A, RB = b.reactions.B, Vl = RA - w * a, Vr = Vl - P;
      const x0 = Vl < 0 ? RA / w : Vr > 0 ? a + Vr / w : a, Mx = b.maxM;
      if (Math.abs(b.atMax - x0) > 1e-6) throw new Error('C7-05 zero shear check');
      const desc = 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between a pin at A and a roller at B. It carries a uniform load of ' + w + ' kip/ft over the whole span and ' + s7A(P) + ' ' + P + '-kip point load ' + a + ' ft from A (the beam\u2019s weight is included).';
      const steps = 'The reactions are $R_A = ' + fx(RA, 2) + '$ and $R_B = ' + fx(RB, 2) + '$ kips. Just left of the point load the shear is $R_A - w a = ' + fx(Vl, 2) + '$ kips and just right of it $' + fx(Vr, 2) + '$ kips. ' +
        (Vl < 0 ? 'The shear is already negative at the load, so it crossed zero in the smooth stretch to its left, where $V = R_A - w x = 0$ gives $x = R_A/w = ' + fx(x0, 2) + '$ ft.' : Vr > 0 ? 'The shear is still positive after the load, so it crosses zero to its right: $x = a + V_{right}/w = ' + fx(x0, 2) + '$ ft.' : 'The shear changes sign at the point load itself, so the maximum moment is under the load, $x = ' + a + '$ ft.');
      const mTxt = '$M_{max} = R_A x - w x^2/2' + (x0 > a ? ' - P(x - a)' : '') + ' = ' + fx(Mx, 1) + '$ kip-ft.';
      if (kind === 'zero-shear') {
        if (!(Vl < 0 || Vr > 0)) again();
        return s7Num({
          prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. Find the distance from A to the point where the shear is zero, in feet, ' + s7Say(2, 'ft') + '.',
          v: x0, d: 2, mult: 1, unit: 'ft',
          hints: ['Find $R_A$ first, then follow the shear diagram from A: it starts at $R_A$, falls by $w$ per foot and drops by $P$ at the point load.', 'Decide whether the shear crosses zero before or after the point load, then solve $V = 0$ in that stretch.'],
          why: steps, meta: { kind: kind, L: L, w: w, a: a, P: P },
        });
      }
      if (kind === 'mmax') return s7Num({
        prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. Find the largest bending moment in the beam, in kip-ft, ' + s7Say(1, 'kip-ft') + '.',
        v: Mx, d: 1, unit: 'kip-ft',
        hints: ['The largest moment is where the shear changes sign; find the reactions, then follow the shear diagram from the left support.', 'Compute the moment at that point from the reaction and the loads to its left (the moment is the area under the shear diagram).'],
        why: steps + ' ' + mTxt, meta: { kind: kind, L: L, w: w, a: a, P: P },
      });
      const e1 = w * L * L / 8 + P * L / 4, e2 = b.M(L / 2), e3 = b.M(a);
      return s7Mc(r, {
        prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. What is the largest bending moment in the beam?',
        vals: [Mx, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kip-ft'; },
        hints: ['The largest moment is where the shear passes through zero, which is not necessarily at midspan or under the load.', 'Find the reactions, locate the zero of the shear diagram, and take the moment there.'],
        why: steps + ' ' + mTxt + ' ' + fx(e1, 1) + ' kip-ft adds $wL^2/8$ and $PL/4$, but $PL/4$ holds only for a load at midspan and the two maxima do not occur at the same point; ' + fx(e2, 1) + ' kip-ft is the moment at midspan, which is not where the shear is zero; ' +
          fx(e3, 1) + ' kip-ft is the moment under the point load, where the shear jumps but does not change sign.',
        meta: { kind: kind, L: L, w: w, a: a, P: P },
      });
    }
    if (kind === 'vm-table') {
      const a = r.step(4, L - 4, 2), P = r.step(6, 24, 2), s = simple(a, P), b = s.b;
      const xs = [];
      [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34].forEach(function (x) { if (x < L && x !== a) xs.push(x); });
      const pick = r.shuffle(xs).slice(0, 4).sort(function (p, q) { return p - q; });
      if (pick.length < 4) again();
      const rows = pick.map(function (x) { return [x + ' ft', s7B(b.V(x), 1, 1), s7B(b.M(x), 1, 1)]; });
      return s7Tb({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft between a pin at A and a roller at B. It carries a uniform load of ' + w + ' kip/ft over the whole span and ' + s7A(P) + ' ' + P + '-kip point load ' + a + ' ft from A (beam weight included).' + fig(figOf(s.loads)) +
          'The figure shows the beam with its loads. Fill in the shear (upward force on the left piece positive) and the bending moment (sagging positive) at each section, measured from A. Round each entry ' + s7Say(1) + '.',
        header: ['Section at', 'Shear V (kips)', 'Moment M (kip-ft)'], rows: rows,
        hints: ['Find the reactions, then cut the beam at each section and keep the left piece.', 'The shear is $R_A$ minus the loads to the left of the cut; the moment is $R_A x$ minus the moment of those loads about the cut.'],
        why: 'Reactions: $R_A = ' + fx(b.reactions.A, 2) + '$ and $R_B = ' + fx(b.reactions.B, 2) + '$ kips. ' + pick.map(function (x) { return (x === pick[0] ? 'At ' : 'at ') + x + ' ft: $V = ' + fx(b.reactions.A, 2) + ' - ' + w + '(' + x + ')' + (x > a ? ' - ' + P : '') + ' = ' + fx(b.V(x), 1) + '$ kips and $M = ' + fx(b.reactions.A, 2) + '(' + x + ') - ' + w + '(' + x + ')^2/2' + (x > a ? ' - ' + P + '(' + (x - a) + ')' : '') + ' = ' + fx(b.M(x), 1) + '$ kip-ft'; }).join('; ') + '.',
        meta: { kind: kind, L: L, w: w, a: a, P: P, xs: pick },
      });
    }
    if (kind === 'hot-segment') {
      const m = r.pick([6, 8]), seg = L / m, loads = [], np = r.int(1, 2);
      const partial = r.rand() < 0.5, xa = partial ? r.step(0, L / 2, 2) : 0, xb = partial ? r.step(xa + 6, L, 2) : L;
      loads.push(['w', xa, xb, w]);
      for (let k = 0; k < np; k++) { const a = r.step(2, L - 2, 2); if (loads.some(function (l) { return l[0] === 'P' && l[1] === a; })) again(); loads.push(['P', a, r.step(6, 24, 2)]); }
      const b = beam(L, loads, [0, L]), x0 = b.atMax, idx = Math.floor(x0 / seg + 1e-9), fr = x0 / seg - idx;
      if (b.reactions.A < 1 || b.reactions.B < 1 || fr < 0.18 || fr > 0.82) again();
      const d = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin' }, { x: L, t: 'roller' }], loads: s7LoadLabs(loads), dims: false, title: 'Beam divided into ' + m + ' equal segments (loads not to scale)' });
      const X0 = 70, sc = 500 / L, y = 164;
      for (let i = 0; i < m; i++) {
        d.shapes.push(sZone('seg-' + 'ABCDEFGH'[i], s7r(X0 + i * seg * sc), y - 24, s7r(seg * sc), 104, {}));
        d.shapes.push(sText(s7r(X0 + (i + 0.5) * seg * sc), y + 68, 'ABCDEFGH'[i], { anchor: 'middle' }));
        if (i > 0) d.shapes.push(sLine(s7r(X0 + i * seg * sc), y - 24, s7r(X0 + i * seg * sc), y + 80, { weight: 1, dash: true }));
      }
      d.shapes.push(sDim(X0, y + 108, X0 + 500, y + 108, s7Ft(L) + ' (' + m + ' segments of ' + s7Ft(seg) + ')', 0));
      return hot({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft between a pin at the left end and a roller at the right end. It carries ' + s7LoadWords(loads, L) + ' (beam weight included). For the drawing, the beam is divided into ' + m + ' equal segments lettered from the left. Click the segment in which the largest bending moment occurs.',
        drawing: d, answer: ['seg-' + 'ABCDEFGH'[idx]],
        hints: ['The bending moment is largest where the shear changes sign.', 'Find the reactions, follow the shear from the left support to its zero crossing, and see which segment contains that point.'],
        why: 'The reactions are $R_A = ' + fx(b.reactions.A, 2) + '$ and $R_B = ' + fx(b.reactions.B, 2) + '$ kips. The shear changes sign at ' + fx(x0, 2) + ' ft from the left end, where the moment is ' + fx(b.maxM, 1) + ' kip-ft. Each segment is ' + fx(seg, 2) + ' ft long, so that point lies in segment ' + 'ABCDEFGH'[idx] + ' (from ' + fx(idx * seg, 2) + ' ft to ' + fx((idx + 1) * seg, 2) + ' ft).',
        meta: { kind: kind, L: L, loads: loads, m: m },
      });
    }
    // neg-moment: an overhanging beam
    const bsp = r.step(14, 26, 2), c = r.step(4, 10, 2), LL = bsp + c, P = r.step(4, 20, 2), loads = [['w', 0, LL, w], ['P', LL, P]];
    const b = beam(LL, loads, [0, bsp]), askSup = r.rand() < 0.5, xq = askSup ? bsp : bsp / 2, Mv = b.M(xq);
    if (Math.abs(Mv) < 3) again();
    const d = s7BeamFig({ L: LL, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: bsp, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with an overhang (loads not to scale)' });
    return s7Num({
      prompt: 'A steel beam at the ' + site + ' is supported by a pin at A and a roller at B, ' + bsp + ' ft from A, and overhangs B by ' + c + ' ft to carry a canopy. It carries a uniform load of ' + w + ' kip/ft over its whole ' + LL + ' ft length and ' + s7A(P) + ' ' + P + '-kip point load at the free end (beam weight included).' + fig(d) +
        'The figure shows the beam with its support and loads. Find the bending moment ' + (askSup ? 'at B' : 'at the midpoint of the span between A and B') + ', in kip-ft, ' + s7Say(1, 'kip-ft') + ', with sagging moment positive and hogging moment negative.',
      v: Mv, d: 1, unit: 'kip-ft',
      hints: askSup ? ['Cut the beam just right of B and keep the overhang: that free piece carries only its own loads, so you do not need any reaction.', 'The overhang\u2019s loads push it down, so it bends the beam over B with the tension on the top: the moment is hogging, negative.']
        : ['Find the reactions first, then cut the beam at the midpoint of span AB and keep the left piece.', 'The moment is $R_A x - w x^2/2$ with $x$ measured from A; the sign tells whether the span sags or hogs there.'],
      why: askSup ? 'Take the free piece to the right of B: its loads are $w c = ' + fx(w * c, 2) + '$ kips acting ' + fx(c / 2, 1) + ' ft from B and the ' + P + '-kip load ' + c + ' ft from B. $M_B = -[' + w + '(' + c + ')(' + fx(c / 2, 1) + ') + ' + P + '(' + c + ')] = ' + fx(Mv, 1) + '$ kip-ft (hogging).'
        : 'Moments about B for the reactions: $R_A = ' + fx(b.reactions.A, 2) + '$ kips. At $x = ' + fx(xq, 1) + '$ ft: $M = R_A x - w x^2/2 = ' + fx(b.reactions.A, 2) + '(' + fx(xq, 1) + ') - ' + w + '(' + fx(xq, 1) + ')^2/2 = ' + fx(Mv, 1) + '$ kip-ft (' + (Mv >= 0 ? 'sagging' : 'hogging') + ').',
      meta: { kind: kind, bsp: bsp, c: c, w: w, P: P, ask: askSup ? 'B' : 'mid' },
    });
  };

  // =================== C7-06 Section properties ===================
  const s7T1 = function (v) { return Math.max(0.01, Math.floor(9.9 * Math.abs(v)) / 1000); };
  const S7SECNAME = { T: 'T-shaped', L: 'L-shaped', C: 'channel (web at the bottom)', I: 'built-up I-shaped' };
  // a shape made of rectangles {b, h, y0, x0} (inches); y0 is the height of the bottom edge above the base
  function s7SecMake(r, type) {
    let rects, p;
    if (type === 'T') {
      const bf = r.step(8, 16, 2), tf = r.pick([1.5, 2, 2.5, 3]), tw = r.pick([2, 3, 4]), D = r.step(8, 14, 1);
      p = { bf: bf, tf: tf, tw: tw, D: D, W: bf };
      rects = [{ b: tw, h: D - tf, y0: 0, x0: (bf - tw) / 2 }, { b: bf, h: tf, y0: D - tf, x0: 0 }];
    } else if (type === 'L') {
      const b = r.step(4, 8, 1), D = r.step(6, 10, 1), t = r.pick([0.5, 1, 1.5]);
      p = { b: b, t: t, D: D, W: b };
      rects = [{ b: t, h: D, y0: 0, x0: 0 }, { b: b - t, h: t, y0: 0, x0: t }];
    } else if (type === 'C') {
      const bw = r.step(8, 12, 2), tw = r.pick([1, 1.5, 2]), tf = r.pick([1.5, 2, 2.5]), D = r.step(8, 12, 1);
      p = { bw: bw, tw: tw, tf: tf, D: D, W: bw };
      rects = [{ b: bw, h: tw, y0: 0, x0: 0 }, { b: tf, h: D - tw, y0: tw, x0: 0 }, { b: tf, h: D - tw, y0: tw, x0: bw - tf }];
    } else {
      const b1 = r.pick([8, 10, 12]), t1 = r.pick([1, 1.5, 2]), tw = r.pick([1, 1.5, 2]), hw = r.step(8, 12, 1), b2 = r.pick([6, 8]), t2 = r.pick([1, 1.5]);
      if (b2 >= b1) again();
      p = { b1: b1, t1: t1, tw: tw, hw: hw, b2: b2, t2: t2, D: t1 + hw + t2, W: b1 };
      rects = [{ b: b1, h: t1, y0: 0, x0: 0 }, { b: tw, h: hw, y0: t1, x0: (b1 - tw) / 2 }, { b: b2, h: t2, y0: t1 + hw, x0: (b1 - b2) / 2 }];
    }
    return { type: type, p: p, rects: rects };
  }
  function s7SecWords(sh) {
    const p = sh.p, t = sh.type, n = function (x) { return fx(x, 3).replace(/\.?0+$/, ''); };
    if (t === 'T') return 'a T-shaped section with a flange ' + n(p.bf) + ' in. wide and ' + n(p.tf) + ' in. thick on top of a stem ' + n(p.tw) + ' in. wide, ' + n(p.D) + ' in. overall depth';
    if (t === 'L') return 'an L-shaped section (an angle) with a vertical leg ' + n(p.D) + ' in. tall and a horizontal leg ' + n(p.b) + ' in. long at the bottom, both legs ' + n(p.t) + ' in. thick';
    if (t === 'C') return 'a channel lying with its web at the bottom: the web is ' + n(p.bw) + ' in. wide and ' + n(p.tw) + ' in. thick, and two upright flanges ' + n(p.tf) + ' in. thick rise from its ends to an overall depth of ' + n(p.D) + ' in.';
    return 'a built-up I-shaped section: a bottom plate ' + n(p.b1) + ' in. wide and ' + n(p.t1) + ' in. thick, a web ' + n(p.tw) + ' in. thick and ' + n(p.hw) + ' in. high, and a top plate ' + n(p.b2) + ' in. wide and ' + n(p.t2) + ' in. thick, all centered on one vertical axis';
  }
  function s7SecProps(rects) {
    const A = s7Sum(rects.map(function (q) { return q.b * q.h; })), yb = s7Sum(rects.map(function (q) { return q.b * q.h * (q.y0 + q.h / 2); })) / A;
    const I = s7Sum(rects.map(function (q) { return q.b * Math.pow(q.h, 3) / 12 + q.b * q.h * Math.pow(q.y0 + q.h / 2 - yb, 2); }));
    const D = Math.max.apply(null, rects.map(function (q) { return q.y0 + q.h; }));
    return { A: A, yb: yb, I: I, D: D, St: I / (D - yb), Sb: I / yb };
  }
  function s7SecFig(sh, title) {
    const p = sh.p, s = Math.min(210 / p.D, 340 / p.W), X = function (x) { return s7r(180 + x * s); }, Y = function (y) { return s7r(56 + (p.D - y) * s); };
    const d = dw(640, Math.round(56 + p.D * s + 74), title || 'Cross section (not to scale)');
    sh.rects.forEach(function (q) { d.shapes.push(sRect(null, X(q.x0), Y(q.y0 + q.h), s7r(q.b * s), s7r(q.h * s), { fill: 'steel', weight: 2 })); });
    const hd = function (x1, x2, y, off, txt) { d.shapes.push(sDim(X(x1), off, X(x2), off, s7In(txt), 0)); };
    const vd = function (y1, y2, x, txt) { d.shapes.push(sDim(x, Y(y1), x, Y(y2), s7In(txt), 0)); };
    vd(0, p.D, X(0) - 44, p.D);
    if (sh.type === 'T') { hd(0, p.bf, 0, Y(p.D) - 22, p.bf); vd(p.D - p.tf, p.D, X(p.W) + 36, p.tf); hd((p.bf - p.tw) / 2, (p.bf + p.tw) / 2, 0, Y(0) + 28, p.tw); }
    else if (sh.type === 'L') { hd(0, p.b, 0, Y(0) + 28, p.b); hd(0, p.t, 0, Y(p.D) - 22, p.t); vd(0, p.t, X(p.W) + 36, p.t); }
    else if (sh.type === 'C') { hd(0, p.bw, 0, Y(0) + 28, p.bw); hd(0, p.tf, 0, Y(p.D) - 22, p.tf); vd(0, p.tw, X(p.W) + 36, p.tw); }
    else {
      hd(0, p.b1, 0, Y(0) + 28, p.b1); hd((p.b1 - p.b2) / 2, (p.b1 + p.b2) / 2, 0, Y(p.D) - 22, p.b2);
      vd(0, p.t1, X(p.W) + 36, p.t1); vd(p.t1, p.t1 + p.hw, X(p.W) + 36, p.hw); vd(p.t1 + p.hw, p.D, X(p.W) + 36, p.t2);
      d.shapes.push(sText(s7r(X((p.b1 - p.tw) / 2) - 8), Y(p.t1 + p.hw / 2), 'web ' + s7In(p.tw), { anchor: 'end', size: 13 }));
    }
    return d;
  }

  G['C7-06'] = function (r) {
    const kind = r.pick(['centroid', 'centroid', 'inertia-table', 'inertia-table', 'S', 'S', 'mc-flat', 'mc-flat']);
    const site = r.pick(s7Sites);
    if (kind === 'mc-flat') {
      const sz = r.pick([[1.5, 5.5], [1.5, 7.25], [1.5, 9.25], [1.5, 11.25], [3.5, 9.25], [3.5, 11.25], [2.5, 9.25]]), b = sz[0], h = sz[1], rt = h / b, askI = r.rand() < 0.5;
      const mem = r.pick(['floor joist', 'rafter', 'header', 'floor beam']);
      const d = dw(640, 240, 'Same member, on edge and laid flat (not to scale)'), s = Math.min(150 / h, 200 / b * 1.4, 14);
      d.shapes.push(sRect(null, 120, 40, s7r(b * s), s7r(h * s), { fill: 'wood', weight: 2 }), sText(130 + b * s, 40 + h * s / 2, 'On edge', { size: 14 }));
      d.shapes.push(sRect(null, 400, s7r(40 + h * s - b * s), s7r(h * s), s7r(b * s), { fill: 'wood', weight: 2 }), sText(400 + h * s / 2, s7r(40 + h * s + 20), 'Laid flat', { anchor: 'middle', size: 14 }));
      d.shapes.push(sDim(120, s7r(40 + h * s + 24), s7r(120 + b * s), s7r(40 + h * s + 24), s7In(b), 0));
      d.shapes.push(sDim(94, 40, 94, s7r(40 + h * s), s7In(h), 0));
      const vals = askI ? [rt * rt, rt, rt * rt * rt, 1 / (rt * rt)] : [rt, rt * rt, 1 / rt, 1];
      return s7Mc(r, {
        prompt: 'A ' + mem + ' at the ' + site + ' is a rectangular wood member ' + b + ' in. wide and ' + h + ' in. deep (actual dimensions). It can be installed on edge, with the ' + h + ' in. dimension vertical, or laid flat, with the ' + b + ' in. dimension vertical.' + fig(d) +
          'The figure shows the same member in both positions. How many times as large is the ' + (askI ? 'moment of inertia' : 'section modulus') + ' for bending on edge as for bending when laid flat?',
        vals: vals, d: 3, fmt: function (v) { return (v >= 10 ? fx(v, 0) : v >= 1 ? fx(v, 2) : fx(v, 3)) + ' times'; },
        hints: ['Write $I = bh^3/12$ and $S = bh^2/6$ for each position, where $h$ is the dimension measured in the direction of bending.', askI ? 'The ratio of the two moments of inertia is the ratio of the depths squared.' : 'The ratio of the two section moduli is the ratio of the depths.'],
        why: 'On edge the depth is ' + h + ' in. and flat it is ' + b + ' in., a depth ratio of $' + h + '/' + b + ' = ' + fx(rt, 3) + '$. ' + (askI ? 'Since $I = bh^3/12$ and the same $b \\cdot h$ pair is used, $I_{edge}/I_{flat} = (h/b)^2 = ' + fx(rt * rt, 2) + '$. ' + fx(rt, 2) + ' is the ratio for the section modulus, not the moment of inertia; ' + fx(rt * rt * rt, 1) + ' cubes the depth ratio without noticing that the width also changes; ' + fx(1 / (rt * rt), 3) + ' has the ratio upside down.'
          : 'Since $S = bh^2/6$, $S_{edge}/S_{flat} = h/b = ' + fx(rt, 2) + '$. ' + fx(rt * rt, 1) + ' is the ratio for the moment of inertia, not the section modulus; ' + fx(1 / rt, 3) + ' has the ratio upside down; 1 treats the two as equal because the area is the same.'),
        meta: { kind: kind, b: b, h: h, ask: askI ? 'I' : 'S' },
      });
    }
    const type = r.pick(kind === 'inertia-table' ? ['T', 'L', 'C', 'I'] : ['T', 'L', 'C', 'I']);
    const sh = s7SecMake(r, type), pr = s7SecProps(sh.rects), fg = s7SecFig(sh);
    const intro = 'A steel fabricator at the ' + site + ' builds ' + s7SecWords(sh) + '.' + fig(fg) + 'The figure shows the section with its dimensions. ';
    const rectsMeta = sh.rects.map(function (q) { return [q.b, q.h, q.y0]; });
    if (kind === 'centroid') return s7Num({
      prompt: intro + 'Find the distance from the bottom of the section to its centroid, in inches, ' + s7Say(2, 'in.') + '.',
      v: pr.yb, d: 2, unit: 'in.',
      hints: ['Break the shape into rectangles and measure the centroid of each from the bottom edge.', 'Use $\\bar y = \\sum A_i y_i / \\sum A_i$ with $y_i$ the height of each rectangle\u2019s own center above the bottom.'],
      why: sh.rects.map(function (q, k) { return 'Piece ' + (k + 1) + ': $A = ' + fx(q.b * q.h, 2) + '$ in.², $y = ' + fx(q.y0 + q.h / 2, 3).replace(/0+$/, '') + '$ in., $Ay = ' + fx(q.b * q.h * (q.y0 + q.h / 2), 2) + '$ in.³'; }).join('; ') + '. $\\bar y = ' + fx(pr.yb * pr.A, 2) + ' / ' + fx(pr.A, 2) + ' = ' + fx(pr.yb, 2) + '$ in. Check: it lies between the bottom (0) and the top (' + pr.D + ' in.).',
      meta: { kind: kind, rects: rectsMeta },
    });
    if (kind === 'S') {
      const top = r.rand() < 0.5, S = top ? pr.St : pr.Sb;
      return s7Num({
        prompt: intro + 'The section bends about its horizontal centroidal axis. Find the section modulus $S$ to the ' + (top ? 'top' : 'bottom') + ' fiber, in in.³, ' + s7Say(1, 'in.³') + '.',
        v: S, d: 1, mult: 1, unit: 'in.³',
        hints: ['Find the centroid, then the moment of inertia about it with the parallel-axis theorem: $I = \\sum (I_0 + A d^2)$.', 'The section modulus is $I/c$, where $c$ is the distance from the centroid to the fiber you want: the section is not symmetric, so top and bottom differ.'],
        why: '$\\bar y = ' + fx(pr.yb, 3) + '$ in. from the bottom, so $c_{top} = ' + fx(pr.D - pr.yb, 3) + '$ in. and $c_{bot} = ' + fx(pr.yb, 3) + '$ in. $I = \\sum (b h^3/12 + A d^2) = ' + fx(pr.I, 2) + '$ in.⁴. $S_{' + (top ? 'top' : 'bottom') + '} = I/c = ' + fx(pr.I, 2) + '/' + fx(top ? pr.D - pr.yb : pr.yb, 3) + ' = ' + fx(S, 2) + '$ in.³',
        meta: { kind: kind, rects: rectsMeta, side: top ? 'top' : 'bottom' },
      });
    }
    // inertia-table: at most three rectangles
    const yb2 = roundTo(pr.yb, 2), rows = [];
    let sA = 0, sAy = 0, sAd = 0, sI0 = 0;
    sh.rects.forEach(function (q, k) {
      const A = q.b * q.h, yc = q.y0 + q.h / 2, I0 = q.b * Math.pow(q.h, 3) / 12, dd = yc - yb2, Ad = A * dd * dd;
      sA += A; sAy += A * yc; sAd += Ad; sI0 += I0;
      const tt = function (v) { return { v: roundTo(v, 2), tol: s7T1(v) }; };
      rows.push(['Piece ' + (k + 1) + ' (' + fx(q.b, 3).replace(/\.?0+$/, '') + ' \u00d7 ' + fx(q.h, 3).replace(/\.?0+$/, '') + ')', fx(yc, 3).replace(/\.?0+$/, ''), { v: roundTo(A, 2), tol: 0.005 }, { v: roundTo(A * yc, 2), tol: 0.005 }, tt(I0), tt(Ad)]);
    });
    const tt2 = function (v) { return { v: roundTo(v, 2), tol: s7T1(v) }; };
    rows.push(['Sum', '', { v: roundTo(sA, 2), tol: 0.005 }, { v: roundTo(sAy, 2), tol: 0.005 }, '', tt2(sAd)]);
    rows.push(['I about the centroid = \u03a3I\u2080 + \u03a3Ad\u00b2 (in.\u2074)', '', '', '', '', tt2(sI0 + sAd)]);
    return s7Tb({
      prompt: intro + 'Treat the section as the rectangles listed below (width \u00d7 height, in inches); the table gives the height $y$ of each rectangle\u2019s own center above the bottom. The centroid of the whole section is at $\\bar y = ' + fx(yb2, 2) + '$ in. above the bottom; use that value for $d = y - \\bar y$. ' +
        'Fill in the area $A$, the product $Ay$, the rectangle\u2019s own moment of inertia $I_0 = bh^3/12$ and the transferred term $Ad^2$ for each piece, then the sums and the moment of inertia of the whole section about its centroidal axis. Round each entry ' + s7Say(2) + '.',
      header: ['Piece (b \u00d7 h, in.)', 'y (in.)', 'A (in.\u00b2)', 'Ay (in.\u00b3)', 'I\u2080 (in.\u2074)', 'Ad\u00b2 (in.\u2074)'], rows: rows,
      hints: ['Each rectangle\u2019s area is $b \\times h$, its $Ay$ is the area times the given $y$, and its own moment of inertia is $bh^3/12$.', 'The parallel-axis term is the piece\u2019s area times the square of the distance between its center and the centroid of the whole section, $d = y - \\bar y$.'],
      why: 'With $\\bar y = ' + fx(yb2, 2) + '$ in.: ' + sh.rects.map(function (q, k) { const yc = q.y0 + q.h / 2; return 'Piece ' + (k + 1) + ': $A = ' + fx(q.b * q.h, 2) + '$, $I_0 = ' + fx(q.b * Math.pow(q.h, 3) / 12, 2) + '$, $d = ' + fx(yc - yb2, 2) + '$ in., $Ad^2 = ' + fx(q.b * q.h * Math.pow(yc - yb2, 2), 2) + '$'; }).join('; ') +
        '. Sums: $\\sum A = ' + fx(sA, 2) + '$, $\\sum Ay = ' + fx(sAy, 2) + '$ (check: $\\sum Ay / \\sum A = ' + fx(sAy / sA, 2) + '$), $\\sum Ad^2 = ' + fx(sAd, 2) + '$. $I = \\sum I_0 + \\sum Ad^2 = ' + fx(sI0, 2) + ' + ' + fx(sAd, 2) + ' = ' + fx(sI0 + sAd, 2) + '$ in.⁴',
      meta: { kind: kind, rects: rectsMeta, yb: yb2 },
    });
  };

  // =================== C7-07 Stress ===================
  const S7LUMBER = [[3.5, 5.5, '4\u00d76'], [3.5, 7.25, '4\u00d78'], [3.5, 9.25, '4\u00d710'], [3.5, 11.25, '4\u00d712'], [5.5, 9.25, '6\u00d710'], [5.5, 11.25, '6\u00d712'], [1.5, 9.25, '2\u00d710'], [1.5, 11.25, '2\u00d712']];

  G['C7-07'] = function (r) {
    const kind = r.pick(['rod', 'rod', 'bend-wood', 'bend-y', 'shear', 'mc-bend', 'mc-bend', 'hot-fiber', 'hot-fiber']);
    const site = r.pick(s7Sites);
    if (kind === 'rod') {
      const B = r.step(4, 8, 1), Lb = r.step(8, 16, 2), p = r.pick([60, 80, 100]), nr = r.pick([2, 4]), dia = r.pick([0.5, 0.625, 0.75, 0.875, 1, 1.25]);
      const P = p * B * Lb / nr / 1000, A = Math.PI * dia * dia / 4, sg = P / A;
      const d = dw(640, 250, 'Balcony hung from steel rods (not to scale)');
      d.shapes.push(sRect(null, 80, 50, 14, 150, { fill: 'concrete', weight: 2 }), sRect(null, 94, 150, 360, 14, { fill: 'steel', weight: 2 }));
      for (let k = 0; k < nr; k++) { const x = nr === 2 ? 150 + k * 280 : 150 + k * 93; d.shapes.push(sLine(x, 40, x, 150, { weight: 3 })); }
      d.shapes.push(sLine(94, 40, 460, 40, { weight: 2 }), sText(460, 28, 'Roof structure above', { anchor: 'end', size: 14 }));
      d.shapes.push(sText(280, 186, 'Balcony slab and framing', { anchor: 'middle', size: 14 }), sText(280, 212, nr + ' hanger rods (equal share of load)', { anchor: 'middle', size: 14 }));
      return s7Num({
        prompt: 'A balcony at the ' + site + ' is ' + B + ' ft deep and ' + Lb + ' ft long. It is hung from the roof structure by ' + nr + ' identical steel rods, which share the load equally. The balcony carries a total load (dead and live, framing included) of ' + p + ' psf over its whole area. Each rod is ' + dia + ' in. in diameter and has no threads or upsets that change its area.' + fig(d) +
          'The figure shows the balcony and its rods. Find the axial tensile stress in one rod, in ksi, ' + s7Say(2, 'ksi') + '.',
        v: sg, d: 2, mult: 1, unit: 'ksi',
        hints: ['The load on one rod is the total load on the balcony divided by the number of rods; convert pounds to kips.', 'The rod\u2019s area is $\\pi d^2/4$, and the stress is $\\sigma = P/A$.'],
        why: 'Total load $= ' + p + ' \\times ' + B + ' \\times ' + Lb + ' = ' + tnum(p * B * Lb, 0) + '$ lb; each rod carries $' + tnum(p * B * Lb / nr, 0) + '$ lb $= ' + fx(P, 3) + '$ kips. $A = \\pi (' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $\\sigma = P/A = ' + fx(P, 3) + '/' + fx(A, 4) + ' = ' + fx(sg, 2) + '$ ksi (tension).',
        meta: { kind: kind, B: B, Lb: Lb, p: p, nr: nr, dia: dia },
      });
    }
    if (kind === 'bend-wood' || kind === 'shear') {
      const sz = r.pick(S7LUMBER), b = sz[0], h = sz[1], L = r.step(8, 18, 2), w = r.step(100, 500, 50);
      const bm = beam(L, [['w', 0, L, w / 1000]], [0, L]);
      if (kind === 'bend-wood') {
        const M = bm.maxM * 12 * 1000, S = b * h * h / 6, sg = M / S;
        return s7Num({
          prompt: 'A ' + sz[2] + ' wood joist (actual size ' + b + ' in. by ' + h + ' in., bending about the axis that makes the ' + h + ' in. side vertical) spans ' + L + ' ft, simply supported, in the ' + site + '. It carries a uniform load of ' + w + ' plf, the joist\u2019s own weight included. Find the maximum bending stress, in psi, ' + s7Say(0) + '.',
          v: sg, d: 0, unit: 'psi',
          hints: ['Find the maximum moment $wL^2/8$ and convert it to lb-in. by multiplying kip-ft or lb-ft by 12.', 'Use $S = bh^2/6$ for the rectangle, then $\\sigma = M/S$ with the moment in lb-in. and $S$ in in.³ so that the stress comes out in psi.'],
          why: '$M_{max} = wL^2/8 = ' + w + '(' + L + ')^2/8 = ' + tnum(bm.maxM * 1000, 0) + '$ lb-ft $= ' + tnum(M, 0) + '$ lb-in. $S = bh^2/6 = ' + b + '(' + h + ')^2/6 = ' + fx(S, 2) + '$ in.³ $\\sigma = M/S = ' + tnum(M, 0) + '/' + fx(S, 2) + ' = ' + tnum(sg, 0) + '$ psi.',
          meta: { kind: kind, b: b, h: h, L: L, w: w },
        });
      }
      const P = r.step(500, 2500, 250), a = r.step(2, L - 2, 2), b2 = beam(L, [['w', 0, L, w / 1000], ['P', a, P / 1000]], [0, L]), V = b2.maxV * 1000, tau = 1.5 * V / (b * h);
      return s7Num({
        prompt: 'A ' + sz[2] + ' wood beam (actual size ' + b + ' in. by ' + h + ' in.) spans ' + L + ' ft between simple supports in the ' + site + '. It carries a uniform load of ' + w + ' plf (beam weight included) and a ' + tnum(P, 0) + '-lb point load ' + a + ' ft from the left support. Find the largest shear stress in the beam, in psi, ' + s7Say(1, 'psi') + ', using the formula for a rectangular section.',
        v: tau, d: 1, unit: 'psi',
        hints: ['The largest shear force in a simple beam is the larger reaction.', 'For a rectangle, the largest shear stress is at the neutral axis and equals $1.5\\,V/A$, 1.5 times the average.'],
        why: 'Reactions: $R_A = ' + tnum(b2.reactions.A * 1000, 0) + '$ lb and $R_B = ' + tnum(b2.reactions.B * 1000, 0) + '$ lb, so $V_{max} = ' + tnum(V, 0) + '$ lb. $A = ' + b + ' \\times ' + h + ' = ' + fx(b * h, 2) + '$ in.². $\\tau_{max} = 1.5 V/A = 1.5(' + tnum(V, 0) + ')/' + fx(b * h, 2) + ' = ' + fx(tau, 1) + '$ psi.',
        meta: { kind: kind, b: b, h: h, L: L, w: w, P: P, a: a },
      });
    }
    if (kind === 'bend-y') {
      const L = r.step(16, 32, 2), w = r.step(0.8, 2.4, 0.2), I = r.pick([300, 400, 500, 600, 800, 1000, 1200]), D = r.pick([12, 14, 16, 18, 20]), y = r.step(2, D / 2 - 1, 1);
      const M = w * L * L / 8 * 12, sg = M * y / I;
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft, simply supported, and carries a uniform load of ' + w + ' kip/ft (its own weight included). The section is symmetric, ' + D + ' in. deep, with a moment of inertia $I = ' + I + '$ in.⁴ about its horizontal centroidal axis. ' +
          'Find the bending stress, in ksi, ' + s7Say(2, 'ksi') + ', at a point ' + y + ' in. above the neutral axis at midspan (give the magnitude; the stress there is compressive).',
        v: sg, d: 2, mult: 1, unit: 'ksi',
        hints: ['The stress at a distance $y$ from the neutral axis is $\\sigma = My/I$, so you need the midspan moment first, in kip-in.', 'Convert $M = wL^2/8$ from kip-ft to kip-in. by multiplying by 12.'],
        why: '$M = wL^2/8 = ' + w + '(' + L + ')^2/8 = ' + fx(w * L * L / 8, 1) + '$ kip-ft $= ' + fx(M, 1) + '$ kip-in. $\\sigma = My/I = ' + fx(M, 1) + '(' + y + ')/' + I + ' = ' + fx(sg, 2) + '$ ksi, compressive because the point is above the neutral axis under a sagging moment. (The extreme fiber, ' + D / 2 + ' in. from the axis, would carry ' + fx(M * D / 2 / I, 2) + ' ksi.)',
        meta: { kind: kind, L: L, w: w, I: I, y: y },
      });
    }
    if (kind === 'mc-bend') {
      const L = r.step(14, 30, 2), w = r.step(1.0, 3.0, 0.2), Sx = r.pick([54.6, 64.7, 78.0, 92.2, 108]), Sy = r.pick([8.2, 11.2, 14.4, 17.2]);
      const M = w * L * L / 8, sg = M * 12 / Sx, e1 = M / Sx, e2 = M / (12 * Sx), e3 = M * 12 / Sy;
      return s7Mc(r, {
        prompt: 'A steel wide-flange beam at the ' + site + ' spans ' + L + ' ft, simply supported, carrying a uniform load of ' + w + ' kip/ft (beam weight included). The beam bends about its strong axis. Its section modulus is $S_x = ' + Sx + '$ in.³ about the strong axis and $S_y = ' + Sy + '$ in.³ about the weak axis. What is the maximum bending stress?',
        vals: [sg, e1, e2, e3], d: 2, fmt: function (v) { return fx(v, 2) + ' ksi'; },
        hints: ['The maximum moment is $wL^2/8$; make sure the units agree before dividing by $S$.', 'The beam bends about its strong axis: use the section modulus for that axis, and a moment in kip-in. if $S$ is in in.³ and the stress is to be in ksi.'],
        why: '$M = wL^2/8 = ' + fx(M, 1) + '$ kip-ft $= ' + fx(M * 12, 1) + '$ kip-in., and $\\sigma = M/S_x = ' + fx(M * 12, 1) + '/' + Sx + ' = ' + fx(sg, 2) + '$ ksi. ' + fx(e1, 2) + ' ksi divides kip-ft by $S$ without converting to kip-in.; ' + fx(e2, 2) + ' ksi converts the wrong way, dividing by 12; ' + fx(e3, 2) + ' ksi uses the weak-axis section modulus although the beam bends about the strong axis.',
        meta: { kind: kind, L: L, w: w, Sx: Sx, Sy: Sy },
      });
    }
    // hot-fiber
    const sh = s7SecMake(r, 'T'), flip = r.rand() < 0.5, p = sh.p, D = p.D;
    const rects = sh.rects.map(function (q) { return { b: q.b, h: q.h, x0: q.x0, y0: flip ? D - q.y0 - q.h : q.y0 }; });
    const pr = s7SecProps(rects), ct = D - pr.yb, cb = pr.yb;
    const M = r.step(20, 120, 10) * (r.rand() < 0.5 ? 1 : -1), ask = r.pick(['tension', 'compression', 'magnitude']);
    const s = Math.min(200 / D, 300 / p.W);
    if (ct * s < 30 || cb * s < 30) again();
    if (ask === 'magnitude' && Math.abs(ct - cb) < 0.12 * D) again();
    const tens = M > 0 ? 'bottom' : 'top', comp = M > 0 ? 'top' : 'bottom', far = ct > cb ? 'top' : 'bottom';
    const target = ask === 'tension' ? tens : ask === 'compression' ? comp : far;
    const X = function (x) { return s7r(190 + x * s); }, Y = function (y) { return s7r(50 + (D - y) * s); };
    const d = dw(640, Math.round(50 + D * s + 60), 'T-shaped beam cross section (not to scale)');
    rects.forEach(function (q) { d.shapes.push(sRect(null, X(q.x0), Y(q.y0 + q.h), s7r(q.b * s), s7r(q.h * s), { fill: 'steel', weight: 2 })); });
    const topR = rects.filter(function (q) { return Math.abs(q.y0 + q.h - D) < 1e-9; })[0], botR = rects.filter(function (q) { return q.y0 === 0; })[0];
    d.shapes.push(sZone('fiber-top', X(topR.x0), Y(D), s7r(topR.b * s), 20, {}), sZone('fiber-bottom', X(botR.x0), s7r(Y(0) - 20), s7r(botR.b * s), 20, {}), sZone('neutral-axis', X(0), s7r(Y(pr.yb) - 10), s7r(p.W * s), 20, {}));
    d.shapes.push(sLine(s7r(X(0) - 10), Y(pr.yb), s7r(X(p.W) + 10), Y(pr.yb), { weight: 1, center: true }));
    d.shapes.push(sText(s7r(X(p.W) + 22), Y(D) + 10, 'Top edge', { size: 14 }), sText(s7r(X(p.W) + 22), s7r(Y(pr.yb) - 14), 'Neutral axis', { size: 14 }), sText(s7r(X(p.W) + 22), Y(0) - 10, 'Bottom edge', { size: 14 }));
    d.shapes.push(sDim(X(0) - 40, Y(0), X(0) - 40, Y(D), s7In(D) + ' deep', 0));
    const bwide = rects.filter(function (q) { return q.b === p.bf; })[0], stem = rects.filter(function (q) { return q.b === p.tw; })[0];
    const ask2 = { tension: 'the largest tensile bending stress', compression: 'the largest compressive bending stress', magnitude: 'the largest bending stress, whether tension or compression' }[ask];
    return hot({
      prompt: 'A steel T-shaped beam at the ' + site + ' has a flange ' + p.bf + ' in. wide and ' + p.tf + ' in. thick and a stem ' + p.tw + ' in. wide; its overall depth is ' + D + ' in. It is installed with the ' + (flip ? 'stem pointing up and the flange at the bottom' : 'flange at the top and the stem pointing down') + '. At one section it carries a ' + (M > 0 ? 'sagging (positive)' : 'hogging (negative)') + ' bending moment of ' + Math.abs(M) + ' kip-ft. Click the place on the section where ' + ask2 + ' occurs.',
      drawing: d, answer: ['fiber-' + target],
      hints: ask === 'magnitude' ? ['Bending stress is proportional to the distance from the neutral axis, which passes through the centroid.', 'Find the centroid, then compare the distances from it to the top and the bottom edges: the farther edge is stressed more.']
        : ['A sagging moment compresses the top of the beam and stretches the bottom; a hogging moment does the opposite.', 'The extreme fibers carry the largest stress on their side, because stress grows with distance from the neutral axis.'],
      why: 'The centroid is ' + fx(pr.yb, 2) + ' in. above the bottom, so the top edge is ' + fx(ct, 2) + ' in. and the bottom edge ' + fx(cb, 2) + ' in. from the neutral axis; $I = ' + fx(pr.I, 1) + '$ in.⁴. A ' + (M > 0 ? 'sagging' : 'hogging') + ' moment puts the ' + comp + ' edge in compression and the ' + tens + ' edge in tension. The stresses are ' + fx(Math.abs(M) * 12 * ct / pr.I, 2) + ' ksi at the top and ' + fx(Math.abs(M) * 12 * cb / pr.I, 2) + ' ksi at the bottom, so ' +
        (ask === 'magnitude' ? 'the largest is at the ' + far + ' edge, the one farther from the neutral axis.' : 'the largest ' + ask + ' is at the ' + target + ' edge.') + ' The stress is zero at the neutral axis.',
      meta: { kind: kind, rects: rects.map(function (q) { return [q.b, q.h, q.y0]; }), M: M, ask: ask },
    });
  };

  // =================== C7-08 Material behavior ===================
  G['C7-08'] = function (r) {
    const kind = r.pick(['elong', 'elong', 'strain', 'thermal-free', 'thermal-stress', 'fs-rod', 'fs-beam', 'test-table', 'mc-compare', 'mc-compare']);
    const site = r.pick(s7Sites);
    const mats = { steel: ['structural steel', 29000, 6.5], aluminum: ['aluminum alloy', 10000, 13], concrete: ['concrete', 3600, 5.5] };
    if (kind === 'elong' || kind === 'strain') {
      const mk = r.pick(['steel', 'steel', 'aluminum']), E = mats[mk][1];
      if (kind === 'elong') {
        const P = r.step(6, 40, 2), L = r.step(6, 30, 2), dia = r.pick([0.5, 0.625, 0.75, 0.875, 1, 1.25]), A = Math.PI * dia * dia / 4, dl = P * L * 12 / (A * E);
        if (P / A > (mk === 'steel' ? 30 : 20)) again();
        const d = dw(640, 260, 'A tie rod under load (not to scale)');
        d.shapes.push(sRect(null, 120, 30, 200, 14, { fill: 'concrete', weight: 2 }), sLine(220, 44, 220, 190, { weight: 4 }), sRect(null, 190, 190, 60, 20, { fill: 'steel', weight: 2 }));
        d.shapes.push(sArrow(220, 210, 220, 250, { weight: 3 }), sText(232, 238, 'P = ' + P + ' kips', { size: 14 }), sDim(262, 44, 262, 190, s7Ft(L), 0));
        return s7Num({
          prompt: 'A ' + dia + ' in. diameter ' + mats[mk][0] + ' tie rod, ' + L + ' ft long, hangs from the framing of the ' + site + ' and carries a steady tension of ' + P + ' kips at its lower end (the rod\u2019s weight and any threads are ignored). For this material, $E = ' + tnum(E, 0) + '$ ksi.' + fig(d) +
            'The figure shows the rod hanging from the structure with the load at the bottom. Find the elongation of the rod, in inches, ' + s7Say(3, 'in.') + '.',
          v: dl, d: 3, mult: 1, unit: 'in.',
          hints: ['The elongation of a uniform bar is $\\delta = PL/AE$; keep every length in inches.', 'The area of a round rod is $\\pi d^2/4$, and the length of ' + L + ' ft must be converted to inches before you use the formula.'],
          why: '$A = \\pi(' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $L = ' + L + ' \\times 12 = ' + L * 12 + '$ in. $\\delta = PL/AE = (' + P + ')(' + L * 12 + ')/[(' + fx(A, 4) + ')(' + tnum(E, 0) + ')] = ' + fx(dl, 3) + '$ in. Check: the stress is ' + fx(P / A, 1) + ' ksi, below the yield stress of a typical ' + mats[mk][0] + ', so the elastic formula applies.',
          meta: { kind: kind, P: P, L: L, dia: dia, E: E },
        });
      }
      const P = r.step(10, 60, 2), b = r.pick([1, 1.5, 2]), t = r.pick([0.25, 0.375, 0.5]), A = b * t, eps = P / A / E * 1e6;
      if (P / A > (mk === 'steel' ? 30 : 20)) again();
      return s7Num({
        prompt: 'A flat ' + mats[mk][0] + ' bar ' + b + ' in. wide and ' + t + ' in. thick is a tension member in a truss of the ' + site + '. It carries a tension of ' + P + ' kips, and $E = ' + tnum(E, 0) + '$ ksi. Find the axial strain in the bar, expressed in microstrain (millionths of an inch per inch, that is, strain $\\times 10^6$), ' + s7Say(0) + '. Round only at the end.',
        v: eps, d: 0, unit: 'microstrain',
        hints: ['First find the stress, $\\sigma = P/A$, in ksi.', 'Then Hooke\u2019s law gives $\\varepsilon = \\sigma/E$; multiply by 1,000,000 to express it in microstrain.'],
        why: '$A = ' + b + ' \\times ' + t + ' = ' + fx(A, 3) + '$ in.². $\\sigma = ' + P + '/' + fx(A, 3) + ' = ' + fx(P / A, 2) + '$ ksi. $\\varepsilon = \\sigma/E = ' + fx(P / A, 2) + '/' + tnum(E, 0) + ' = ' + fx(P / A / E, 6) + '$, which is ' + tnum(eps, 0) + ' microstrain.',
        meta: { kind: kind, P: P, b: b, t: t, E: E },
      });
    }
    if (kind === 'thermal-free') {
      const mk = r.pick(['steel', 'aluminum', 'concrete']), al = mats[mk][2], L = r.step(60, 240, 20), dT = r.step(50, 110, 10), sec = r.pick([1, 2]);
      const dl = al * 1e-6 * L * 12 * dT * sec;
      const d = dw(640, 200, (sec === 1 ? 'A roof section, fixed at one end' : 'Roof sections meeting at an expansion joint') + ' (not to scale)');
      d.shapes.push(sRect(null, 60, 80, 220, 20, { fill: 'steel', weight: 2 }), sRect(null, 40, 60, 20, 60, { fill: 'concrete', weight: 2 }));
      if (sec === 2) d.shapes.push(sRect(null, 340, 80, 220, 20, { fill: 'steel', weight: 2 }), sRect(null, 560, 60, 20, 60, { fill: 'concrete', weight: 2 }));
      if (sec === 1) d.shapes.push(sText(290, 70, 'Free end', { anchor: 'middle', size: 14 }), sDim(60, 150, 280, 150, s7Ft(L), 0));
      else d.shapes.push(sText(310, 70, 'Joint', { anchor: 'middle', size: 14 }), sDim(60, 150, 280, 150, s7Ft(L), 0), sDim(340, 150, 560, 150, s7Ft(L), 0));
      const dsc = sec === 1 ? 'one ' + mats[mk][0] + ' roof section ' + L + ' ft long, fixed at its far end and free to move at the joint end' : 'two ' + mats[mk][0] + ' roof sections, each ' + L + ' ft long, fixed at their far ends and meeting at an expansion joint between them';
      return s7Num({
        prompt: 'At the ' + site + ', ' + dsc + '. The coefficient of thermal expansion is $\\alpha = ' + mats[mk][2] + ' \\times 10^{-6}$ per °F. The structure is erected at a temperature that later rises by ' + dT + '°F.' + fig(d) +
          'The figure shows ' + (sec === 1 ? 'the section, fixed at the far end' : 'the sections, fixed at the far ends') + '. Find the ' + (sec === 1 ? 'movement of the free end' : 'total closing of the joint between the two sections') + ' caused by the temperature rise, in inches, ' + s7Say(3, 'in.') + '. The sections are free to expand.',
        v: dl, d: 3, unit: 'in.',
        hints: ['A free member changes length by $\\Delta L = \\alpha L \\Delta T$; use the length in inches.', sec === 1 ? 'Convert the length to inches before multiplying.' : 'Each section grows toward the joint, so the joint closes by the sum of their two growths.'],
        why: 'One section grows $\\alpha L\\,\\Delta T = (' + mats[mk][2] + ' \\times 10^{-6})(' + L * 12 + ')(' + dT + ') = ' + fx(dl / sec, 3) + '$ in.' + (sec === 2 ? ' Both sections grow toward the joint, so it closes by $2 \\times ' + fx(dl / 2, 3) + ' = ' + fx(dl, 3) + '$ in.' : ''),
        meta: { kind: kind, alpha: al, L: L, dT: dT, sec: sec },
      });
    }
    if (kind === 'thermal-stress') {
      const mk = r.pick(['steel', 'aluminum', 'concrete']), E = mats[mk][1], al = mats[mk][2], dT = r.step(40, 100, 10), A = r.pick([2, 3, 4, 6, 8]), askF = r.rand() < 0.5;
      const sg = E * al * 1e-6 * dT, Fv = sg * A;
      return s7Num({
        prompt: (mk === 'aluminum' ? 'An ' : 'A ') + mats[mk][0] + ' member in the ' + site + ' is rigidly held at both ends so that it cannot change length, and its temperature rises by ' + dT + '°F. For this material $E = ' + tnum(E, 0) + '$ ksi and $\\alpha = ' + al + ' \\times 10^{-6}$ per °F. The cross-sectional area is ' + A + ' in.². Find the ' +
          (askF ? 'axial compressive force that the restraints must resist, in kips, ' + s7Say(1, 'kip') : 'compressive stress that develops in the member, in ksi, ' + s7Say(2, 'ksi')) + '.',
        v: askF ? Fv : sg, d: askF ? 1 : 2, unit: askF ? 'kips' : 'ksi',
        hints: ['If the member were free it would grow by $\\alpha L\\Delta T$; the restraints push it back to its original length.', 'The restrained strain is $\\alpha\\Delta T$, so the stress is $E\\alpha\\Delta T$' + (askF ? ', and the force is that stress times the area.' : '.')],
        why: '$\\sigma = E\\alpha\\Delta T = (' + tnum(E, 0) + ')(' + al + ' \\times 10^{-6})(' + dT + ') = ' + fx(sg, 2) + '$ ksi' + (askF ? '; $P = \\sigma A = ' + fx(sg, 2) + ' \\times ' + A + ' = ' + fx(Fv, 1) + '$ kips.' : '.') + ' The length drops out, and the member is in compression because it is prevented from expanding.',
        meta: { kind: kind, E: E, alpha: al, dT: dT, A: A, ask: askF ? 'P' : 'sigma' },
      });
    }
    if (kind === 'fs-rod') {
      const Fy = r.pick([36, 50, 60]), FS = r.pick([1.5, 1.67, 2, 2.5]), dia = r.pick([0.75, 1, 1.25, 1.5]), A = Math.PI * dia * dia / 4, Fa = Fy / FS, P = Fa * A;
      return s7Num({
        prompt: 'A threaded steel hanger rod at the ' + site + ' is ' + dia + ' in. in diameter (use the full area; ignore the thread). The steel has a yield stress of ' + Fy + ' ksi, and the design uses a factor of safety of ' + FS + ' against yielding. Find the largest tensile load the rod may carry, in kips, ' + s7Say(1, 'kip') + '.',
        v: P, d: 1, unit: 'kips',
        hints: ['The allowable stress is the yield stress divided by the factor of safety.', 'The allowable load is the allowable stress times the rod\u2019s area.'],
        why: '$F_{allow} = F_y/FS = ' + Fy + '/' + FS + ' = ' + fx(Fa, 2) + '$ ksi. $A = \\pi(' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $P_{allow} = F_{allow} A = ' + fx(Fa, 2) + ' \\times ' + fx(A, 4) + ' = ' + fx(P, 1) + '$ kips.',
        meta: { kind: kind, Fy: Fy, FS: FS, dia: dia },
      });
    }
    if (kind === 'fs-beam') {
      const Fy = r.pick([36, 50]), FS = r.pick([1.5, 1.67, 2]), S = r.pick([38.8, 54.6, 64.7, 78.0, 92.2, 108]), L = r.step(14, 30, 2), Fa = Fy / FS, M = Fa * S / 12, w = 8 * M / (L * L);
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft, simply supported, and bends about its strong axis, for which the section modulus is $S = ' + S + '$ in.³ The steel has a yield stress of ' + Fy + ' ksi and the design uses a factor of safety of ' + FS + '; the beam is checked for bending only, with the allowable stress equal to the yield stress divided by the factor of safety. ' +
          'Find the largest uniform load, including the beam\u2019s own weight, that the beam may carry, in kip/ft, ' + s7Say(2, 'kip/ft') + '.',
        v: w, d: 2, mult: 1, unit: 'kip/ft',
        hints: ['The allowable moment is the allowable stress times the section modulus, with the units made consistent (kip-in. to kip-ft).', 'For a simple span under uniform load, $M = wL^2/8$, so $w = 8M/L^2$.'],
        why: '$F_{allow} = ' + Fy + '/' + FS + ' = ' + fx(Fa, 2) + '$ ksi. $M_{allow} = F_{allow}S = ' + fx(Fa, 2) + ' \\times ' + S + ' = ' + fx(Fa * S, 1) + '$ kip-in. $= ' + fx(M, 1) + '$ kip-ft. $w = 8M/L^2 = 8(' + fx(M, 1) + ')/' + L + '^2 = ' + fx(w, 2) + '$ kip/ft.',
        meta: { kind: kind, Fy: Fy, FS: FS, S: S, L: L },
      });
    }
    if (kind === 'test-table') {
      const mk = r.pick(['steel', 'aluminum']), E = mats[mk][1], A = r.pick([0.25, 0.5]), lv = mk === 'steel' ? [8, 14, 20, 26] : [4, 8, 12, 16];
      const rows = [], sec = [];
      lv.forEach(function (sg, k) {
        const P = sg * A, eps = Math.round(sg / E * 1e6 * (1 + (r.rand() - 0.5) * 0.03)), Es = sg / eps * 1000;
        sec.push(Es);
        rows.push(['Reading ' + (k + 1), fx(P, 2), String(eps), s7B(sg, 2, 1), s7B(Es, 2, 1)]);
      });
      rows.push(['Average of the four secant moduli (\u00d710\u00b3 ksi)', '', '', '', s7B(s7Sum(sec) / 4, 2, 1)]);
      return s7Tb({
        prompt: 'A tension test on ' + (mk === 'aluminum' ? 'an ' : 'a ') + mats[mk][0] + ' coupon for the ' + site + ' laboratory has a cross-sectional area of ' + A + ' in.². The load and the strain read from a strain gage are listed below; all four readings are in the elastic range. Fill in the stress for each reading, in ksi, and the secant modulus $\\sigma/\\varepsilon$ in thousands of ksi (the strain is in microstrain, so divide stress by strain $\\times 10^{-6}$ and then by 1,000), then the average secant modulus. Round each entry ' + s7Say(2) + '.',
        header: ['Reading', 'Load P (kips)', 'Strain \u03b5 (microstrain)', 'Stress \u03c3 (ksi)', 'Secant modulus (\u00d710\u00b3 ksi)'], rows: rows,
        hints: ['Stress is the load divided by the area of the coupon, in ksi.', 'Strain in microstrain is a millionth: $\\varepsilon = \\text{reading} \\times 10^{-6}$; then $E = \\sigma/\\varepsilon$ in ksi.'],
        why: 'The stress is $P/A$ for each load: ' + lv.map(function (sg) { return fx(sg, 2); }).join(', ') + ' ksi. Dividing each stress by its strain gives the secant modulus: ' + sec.map(function (v) { return fx(v, 2); }).join(', ') + ' (thousands of ksi), average ' + fx(s7Sum(sec) / 4, 2) + '. The values are close to each other and to the handbook value for ' + mats[mk][0] + ', $E \\approx ' + tnum(E, 0) + '$ ksi, which is what a straight, elastic stress-strain line means.',
        meta: { kind: kind, A: A, loads: lv.map(function (sg) { return sg * A; }), eps: rows.slice(0, 4).map(function (rw) { return Number(rw[2]); }) },
      });
    }
    // mc-compare: the strain ratio under equal stress
    const wE = r.pick([1400, 1600, 1800]), wF = r.pick([1.0, 1.2, 1.5]), fc = r.pick([3, 4, 5]), cE = 57000 * Math.sqrt(fc * 1000) / 1000;
    const M = { steel: { n: 'structural steel', E: 29000, F: 50 }, wood: { n: 'structural lumber', E: wE, F: wF }, concrete: { n: 'concrete', E: cE, F: fc } };
    const pair = r.pick([['steel', 'wood'], ['steel', 'concrete'], ['concrete', 'wood']]), A = M[pair[0]], B = M[pair[1]];
    const rat = A.E / B.E, vals = [rat, 1 / rat, A.F / B.F, rat * 1000];
    return s7Mc(r, {
      prompt: 'A designer at the ' + site + ' compares materials using these typical values for the problem. Structural steel: $E = 29{,}000$ ksi, yield stress 50 ksi. Structural lumber: $E = ' + tnum(wE, 0) + '$ ksi, compressive strength ' + wF + ' ksi. Concrete: compressive strength $f\'_c = ' + fc + '$ ksi and $E_c = 57{,}000\\sqrt{f\'_c}$ with $f\'_c$ in psi, giving $E_c$ in psi (about ' + tnum(cE * 1000, 0) + ' psi, or ' + fx(cE, 0) + ' ksi). ' +
        'Under the same compressive stress, well within the elastic range, how many times as much strain does ' + B.n + ' have as ' + A.n + '?',
      vals: vals, d: 3, fmt: function (v) { return (v >= 100 ? fx(v, 0) : v >= 1 ? fx(v, 1) : fx(v, 3)) + ' times'; },
      hints: ['Strain under a given stress is $\\varepsilon = \\sigma/E$, so the ratio of strains is the inverse ratio of the moduli.', 'Strength (the stress a material can take) says nothing about how much it strains at a lower stress; use the moduli, in the same units.'],
      why: 'For the same stress, $\\varepsilon_B/\\varepsilon_A = E_A/E_B = ' + tnum(A.E, 0) + '/' + tnum(B.E, 0) + ' = ' + fx(rat, 1) + '$. ' + fx(1 / rat, 3) + ' is the ratio upside down (the stiffer material strains less, not more); ' + fx(A.F / B.F, 1) + ' is the ratio of the strengths, which does not control strain at equal stress; ' + tnum(rat * 1000, 0) + ' mixes units, with one modulus in psi and the other in ksi.',
      meta: { kind: kind, EA: A.E, EB: B.E, FA: A.F, FB: B.F },
    });
  };

  // =================== C7-09 Deflection ===================
  // midspan deflection of a simple span: uniform load w (kip/ft) and/or a central point load P (kips); L ft, E ksi, I in.^4
  const s7DU = function (w, L, E, I) { return 5 * (w / 12) * Math.pow(L * 12, 4) / (384 * E * I); };
  const s7DP = function (P, L, E, I) { return P * Math.pow(L * 12, 3) / (48 * E * I); };

  G['C7-09'] = function (r) {
    const kind = r.pick(['defl-uniform', 'defl-wood', 'defl-point', 'defl-cant', 'req-I', 'super-table', 'mc-limit', 'mc-limit']);
    const site = r.pick(s7Sites);
    const L = r.step(16, 32, 2), E = 29000, I = r.pick([300, 400, 500, 600, 800, 1000, 1200, 1500]);
    const udlFig = function (L, w, extra) {
      return s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: [{ t: 'w', x1: 0, x2: L, lab: 'w = ' + w + ' kip/ft' }].concat(extra || []), title: 'Simply supported beam (loads not to scale)' });
    };
    if (kind === 'defl-uniform') {
      const w = r.step(0.4, 2.0, 0.2), dl = s7DU(w, L, E, I);
      if (dl < 0.15 || dl > L * 12 / 120) again();
      return s7Num({
        prompt: 'A steel beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a uniform load of ' + w + ' kip/ft. Its moment of inertia is $I = ' + tnum(I, 0) + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(udlFig(L, w)) + 'The figure shows the beam and its load. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['Use $\\Delta = 5wL^4/(384EI)$ with $E$ in ksi and $I$ in in.⁴, so the load must be in kip/in. and the span in inches.', 'Divide $w$ by 12 to get kip/in. and multiply $L$ by 12 to get inches.'],
        why: '$w = ' + w + '/12 = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + L + ' \\times 12 = ' + L * 12 + '$ in. $\\Delta = 5wL^4/(384EI) = 5(' + fx(w / 12, 5) + ')(' + L * 12 + ')^4/[384(29{,}000)(' + tnum(I, 0) + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, w: w, L: L, E: E, I: I },
      });
    }
    if (kind === 'defl-wood') {
      const sz = r.pick(S7LUMBER), b = sz[0], h = sz[1], Lw = r.step(10, 18, 2), w = r.step(60, 240, 20), Ew = r.pick([1400, 1600, 1800]);
      const Iw = b * h * h * h / 12, dl = s7DU(w / 1000, Lw, Ew, Iw);
      if (dl < 0.1 || dl > Lw * 12 / 120) again();
      return s7Num({
        prompt: 'A ' + sz[2] + ' wood joist (actual size ' + b + ' in. by ' + h + ' in., on edge) in the ' + site + ' spans ' + Lw + ' ft between simple supports and carries a uniform load of ' + w + ' plf. For this lumber $E = ' + tnum(Ew, 0) + '$ ksi. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['Find $I = bh^3/12$ for the rectangle first, in in.⁴.', 'Convert the load to kip/in. ($w$ in plf divided by 12,000) and the span to inches before using $5wL^4/384EI$.'],
        why: '$I = bh^3/12 = ' + b + '(' + h + ')^3/12 = ' + fx(Iw, 1) + '$ in.⁴. $w = ' + w + '/12{,}000 = ' + fx(w / 12000, 6) + '$ kip/in., $L = ' + Lw * 12 + '$ in. $\\Delta = 5wL^4/(384EI) = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, w: w / 1000, L: Lw, E: Ew, I: Iw, b: b, h: h },
      });
    }
    if (kind === 'defl-point') {
      const P = r.step(8, 40, 2), dl = s7DP(P, L, E, I);
      if (dl < 0.15 || dl > L * 12 / 120) again();
      const d = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: [{ t: 'P', x: L / 2, lab: 'P = ' + P + ' kips' }], title: 'Simply supported beam (loads not to scale)' });
      return s7Num({
        prompt: 'A steel transfer beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a single ' + P + '-kip column load at midspan (ignore the beam\u2019s own weight). $I = ' + tnum(I, 0) + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(d) + 'The figure shows the beam with its midspan load. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['For a central point load, $\\Delta = PL^3/(48EI)$.', 'Convert the span to inches before cubing it.'],
        why: '$L = ' + L * 12 + '$ in. $\\Delta = PL^3/(48EI) = ' + P + '(' + L * 12 + ')^3/[48(29{,}000)(' + tnum(I, 0) + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, P: P, L: L, E: E, I: I },
      });
    }
    if (kind === 'defl-cant') {
      const Lc = r.step(6, 14, 2), uni = r.rand() < 0.5, w = r.step(0.4, 1.6, 0.2), P = r.step(2, 12, 1), Ic = r.pick([100, 150, 200, 300, 400]);
      const dl = uni ? (w / 12) * Math.pow(Lc * 12, 4) / (8 * E * Ic) : P * Math.pow(Lc * 12, 3) / (3 * E * Ic);
      if (dl < 0.1 || dl > Lc * 12 / 60) again();
      const d = s7BeamFig({ L: Lc, sup: [{ x: 0, t: 'fixed-left' }], loads: [uni ? { t: 'w', x1: 0, x2: Lc, lab: 'w = ' + w + ' kip/ft' } : { t: 'P', x: Lc, lab: 'P = ' + P + ' kips' }], title: 'Cantilever (loads not to scale)' });
      return s7Num({
        prompt: 'A steel canopy beam in the ' + site + ' is built into a wall and projects ' + Lc + ' ft. It carries ' + (uni ? 'a uniform load of ' + w + ' kip/ft over its whole length' : '' + s7A(P) + ' ' + P + '-kip point load at its free end') + ' (ignore the beam\u2019s weight). $I = ' + Ic + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(d) + 'The figure shows the cantilever and its load. Find the deflection of the free end, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: [uni ? 'For a cantilever with a uniform load, the end deflection is $wL^4/(8EI)$.' : 'For a cantilever with an end load, the end deflection is $PL^3/(3EI)$.', 'Use kips and inches throughout: the load per inch (if uniform) is the load per foot divided by 12 and the length is in inches.'],
        why: uni ? '$w = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + Lc * 12 + '$ in. $\\Delta = wL^4/(8EI) = ' + fx(dl, 2) + '$ in.' : '$L = ' + Lc * 12 + '$ in. $\\Delta = PL^3/(3EI) = ' + P + '(' + Lc * 12 + ')^3/[3(29{,}000)(' + Ic + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, Lc: Lc, uni: uni, w: w, P: P, E: E, I: Ic },
      });
    }
    if (kind === 'req-I') {
      const w = r.step(0.4, 1.6, 0.2), n = r.pick([240, 360, 480]), da = L * 12 / n, Ir = 5 * (w / 12) * Math.pow(L * 12, 4) / (384 * E * da);
      return s7Num({
        prompt: 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between simple supports. The live load of ' + w + ' kip/ft acts alone on the deflection check, and the deflection under it must not exceed $L/' + n + '$. $E = 29{,}000$ ksi.' + fig(udlFig(L, w)) +
          'The figure shows the beam and its live load. Find the smallest moment of inertia that meets the limit, in in.⁴, ' + s7Say(1, 'in.\u2074') + '.',
        v: Ir, d: 1, mult: 1, unit: 'in.\u2074',
        hints: ['First find the allowable deflection: the span in inches divided by ' + n + '.', 'Set $5wL^4/(384EI)$ equal to that allowable deflection and solve for $I$.'],
        why: '$\\Delta_{allow} = L/' + n + ' = ' + L * 12 + '/' + n + ' = ' + fx(da, 3) + '$ in. $I_{req} = 5wL^4/(384E\\Delta_{allow}) = 5(' + fx(w / 12, 5) + ')(' + L * 12 + ')^4/[384(29{,}000)(' + fx(da, 3) + ')] = ' + fx(Ir, 1) + '$ in.⁴',
        meta: { kind: kind, w: w, L: L, n: n, E: E },
      });
    }
    if (kind === 'super-table') {
      const w = r.step(0.4, 1.6, 0.2), P = r.step(6, 24, 2), n = r.pick([240, 360]), du = s7DU(w, L, E, I), dp = s7DP(P, L, E, I), tot = du + dp, da = L * 12 / n;
      const d = udlFig(L, w, [{ t: 'P', x: L / 2, lab: 'P = ' + P + ' kips' }]);
      const f2 = function (v) { return s7B(v, 2, 1); };
      return s7Tb({
        prompt: 'A steel girder in the ' + site + ' spans ' + L + ' ft between simple supports. It carries a uniform load of ' + w + ' kip/ft and a central point load of ' + P + ' kips, both acting together (service loads; the beam\u2019s weight is included). $I = ' + tnum(I, 0) + '$ in.⁴, $E = 29{,}000$ ksi, and the deflection under the total load is limited to $L/' + n + '$.' + fig(d) +
          'The figure shows the girder with both loads. Fill in the midspan deflection caused by each load alone, the total by superposition, the allowable deflection, and the margin (allowable minus total; a negative value means the limit is exceeded). Give every entry in inches, ' + s7Say(2, 'in.') + '.',
        header: ['Item', 'Deflection (in.)'],
        rows: [['Uniform load alone', f2(du)], ['Point load alone', f2(dp)], ['Total (superposition)', f2(tot)], ['Allowable, L/' + n, f2(da)], ['Margin (allowable minus total)', f2(da - tot)]],
        hints: ['Use $5wL^4/384EI$ for the uniform load and $PL^3/48EI$ for the point load, each in kips and inches.', 'For an elastic beam the deflections of the two loads at the same point add; the allowable value is the span in inches divided by ' + n + '.'],
        why: 'Uniform: $5wL^4/384EI = ' + fx(du, 2) + '$ in. Point: $PL^3/48EI = ' + fx(dp, 2) + '$ in. Total $= ' + fx(tot, 2) + '$ in. Allowable $= ' + L * 12 + '/' + n + ' = ' + fx(da, 2) + '$ in. Margin $= ' + fx(da, 2) + ' - ' + fx(tot, 2) + ' = ' + fx(da - tot, 2) + '$ in. (' + (da >= tot ? 'the girder passes' : 'the girder fails') + ').',
        meta: { kind: kind, w: w, P: P, L: L, E: E, I: I, n: n },
      });
    }
    // mc-limit
    const w = r.step(0.6, 2.4, 0.2), n = r.pick([240, 360]), lim = L * 12 / n, dl = s7DU(w, L, E, I);
    if (Math.abs(dl / lim - 1) < 0.15 || dl / lim > 2.5 || dl / lim < 0.3) again();
    const vals = [dl, dl / 1728, dl * 1.6, dl * 12];
    return s7Mc(r, {
      prompt: 'A steel beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a uniform live load of ' + w + ' kip/ft. $I = ' + tnum(I, 0) + '$ in.⁴, $E = 29{,}000$ ksi, and the live-load deflection is limited to $L/' + n + '$.' + fig(udlFig(L, w)) + 'The figure shows the beam and its load. Which statement about the beam is correct?',
      vals: vals, d: 4, fmt: function (v) { const ok = v <= lim; return (ok ? 'Passes: ' : 'Fails: ') + '\u0394 = ' + fx(v, v < 0.1 ? 4 : 2) + ' in. ' + (ok ? 'is within' : 'exceeds') + ' the limit of ' + fx(lim, 2) + ' in.'; },
      hints: ['Compute the midspan deflection with $5wL^4/(384EI)$ in kips and inches, then compare it with $L/' + n + '$ in inches.', 'Check the units: if the span is left in feet or the load left in kip/ft, the answer is off by a power of 12.'],
      why: '$w = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + L * 12 + '$ in.: $\\Delta = 5wL^4/(384EI) = ' + fx(dl, 2) + '$ in. against $L/' + n + ' = ' + fx(lim, 2) + '$ in., so the beam ' + (dl <= lim ? 'passes' : 'fails') + '. ' + fx(dl / 1728, 4) + ' in. leaves the span in feet and the load in kip/ft (the result is 1,728 times too small); ' + fx(dl * 1.6, 2) + ' in. uses the point-load formula $PL^3/48EI$ with the total uniform load as if it were at midspan; ' + fx(dl * 12, 2) + ' in. leaves the load in kip/ft while converting the span to inches.',
      meta: { kind: kind, w: w, L: L, E: E, I: I, n: n },
    });
  };

  // =================== C7-10 Columns ===================
  const S7ENDS = [['fixed', 'free', 2.0], ['fixed', 'pinned', 0.7], ['fixed', 'fixed', 0.5], ['pinned', 'pinned', 1.0], ['pinned', 'fixed', 0.7]];
  const s7EndWords = function (c) {
    const b = c[0] === 'fixed' ? 'fixed against rotation and movement at the base' : 'pinned at the base', t = c[1] === 'free' ? 'free at the top (free to sway)' : c[1] === 'pinned' ? 'pinned and held in position at the top' : 'fixed and held in position at the top';
    return b + ' and ' + t;
  };
  // invented steel column section: A, Ix, Iy printed to 0.1, radii to 0.01 from the printed values
  function s7ColSection(r) {
    const A = r.step(9, 28, 0.5), ry = r.step(1.8, 3.6, 0.05), ratio = r.pick([2.4, 2.8, 3.2, 3.6, 4.2, 4.8, 5.4]);
    const Iy = roundTo(A * ry * ry, 1), Ix = roundTo(Iy * ratio, 1);
    return { A: A, Ix: Ix, Iy: Iy, rx: roundTo(Math.sqrt(Ix / A), 2), ry: roundTo(Math.sqrt(Iy / A), 2) };
  }
  const s7Pe = function (E, I, KL) { return Math.PI * Math.PI * E * I / (KL * KL); };
  // columns drawn side by side. each {L, base, top, brace, lab, id}
  function s7ColsFig(cols, title) {
    const n = cols.length, cellW = 560 / n, ybase = 266, maxL = Math.max.apply(null, cols.map(function (c) { return c.L; })), sc = Math.min(9, 180 / maxL), d = dw(640, 340, title);
    cols.forEach(function (c, i) {
      const cx = s7r(40 + cellW * (i + 0.5)), h = c.L * sc, yt = s7r(ybase - h);
      if (c.base === 'fixed') d.shapes.push(sRect(null, cx - 28, ybase, 56, 16, { fill: 'concrete', weight: 2 }));
      else { d.shapes.push(sPoly(null, [[cx, ybase], [cx - 15, ybase + 24], [cx + 15, ybase + 24]], { weight: 2 }), sLine(cx - 24, ybase + 24, cx + 24, ybase + 24, { weight: 2 })); }
      d.shapes.push(sLine(cx, ybase, cx, yt, { weight: 4 }));
      let ytop = yt;
      if (c.top === 'pinned') { d.shapes.push(sPoly(null, [[cx, yt], [cx - 13, yt - 20], [cx + 13, yt - 20]], { weight: 2 }), sLine(cx - 22, yt - 20, cx + 22, yt - 20, { weight: 2 })); ytop = yt - 20; }
      if (c.top === 'fixed') { d.shapes.push(sRect(null, cx - 28, yt - 16, 56, 16, { fill: 'concrete', weight: 2 })); ytop = yt - 16; }
      d.shapes.push(sArrow(cx, s7r(ytop - 40), cx, s7r(ytop - 3), { weight: 3 }), sText(cx + 8, s7r(ytop - 30), 'P', { size: 14 }));
      if (c.brace) {
        const ym = s7r(ybase - h / 2);
        d.shapes.push(sRect(null, cx + 26, ym - 22, 12, 44, { fill: 'concrete', weight: 2 }), sLine(cx, ym, cx + 26, ym, { weight: 3 }), sText(cx + 42, ym + 4, 'brace', { size: 12 }));
      }
      d.shapes.push(sDim(cx - 36, ybase, cx - 36, yt, s7Ft(c.L), 0), sText(cx, ybase + 46, c.lab || '', { anchor: 'middle' }));
      if (c.id) d.shapes.push(sRect(c.id, cx - 14, s7r(ytop - 40), 28, s7r(ybase - ytop + 40), { fill: 'none', weight: 1, dash: true }));
    });
    return d;
  }
  const s7Tpe = function (v) { return Math.max(0.1, Math.floor(4.9 * Math.abs(v)) / 1000); };

  G['C7-10'] = function (r) {
    const kind = r.pick(['euler', 'euler', 'slender', 'slender-table', 'hot-column', 'hot-column', 'mc-column', 'mc-column']);
    const site = r.pick(s7Sites), E = 29000;
    if (kind === 'hot-column') {
      const types = r.shuffle([['fixed', 'free', 2.0, false], ['fixed', 'pinned', 0.7, false], ['fixed', 'fixed', 0.5, false], ['pinned', 'pinned', 1.0, false], ['pinned', 'pinned', 1.0, true]]).slice(0, 4);
      const cols = types.map(function (t, i) { return { base: t[0], top: t[1], K: t[2], brace: t[3], L: r.step(10, 24, 2), lab: 'ABCD'[i], id: 'col-' + 'ABCD'[i] }; });
      cols.forEach(function (c) { c.KL = c.K * (c.brace ? c.L / 2 : c.L); });
      const srt = cols.slice().sort(function (a, b) { return b.KL - a.KL; });
      if (srt[0].KL < 1.1 * srt[1].KL) again();
      const d = s7ColsFig(cols, 'Four columns of the same section (not to scale)');
      const words = cols.map(function (c) { return 'Column ' + c.lab + ': ' + c.L + ' ft high, ' + s7EndWords([c.base, c.top]) + (c.brace ? ', with a brace at mid-height that stops sideways movement at that point (so the unbraced length is half the height)' : '') + ' ($K = ' + c.K + '$)'; }).join('; ');
      const best = srt[0], Iy = r.pick([60, 90, 120, 180]);
      return hot({
        prompt: 'Four steel columns in the ' + site + ' have the same section ($I = ' + Iy + '$ in.⁴ about the axis they buckle about, $E = 29{,}000$ ksi) and carry axial loads. ' + words + '. Each column buckles about the same axis, and the effective length factors $K$ are given for the end conditions. Click the column with the smallest Euler buckling load.',
        drawing: d, answer: [best.id],
        hints: ['All four columns have the same $E$ and $I$, so the Euler load $\\pi^2 EI/(KL)^2$ depends only on the effective length $KL$.', 'The longest effective length gives the smallest load; a brace halves the unbraced length of a pinned column.'],
        why: 'Effective lengths $KL$: ' + cols.map(function (c) { return c.lab + ' = ' + c.K + ' \\times ' + (c.brace ? c.L / 2 : c.L) + ' = ' + fx(c.KL, 1) + ' ft'; }).join('; ') + '. Since $P_e \\propto 1/(KL)^2$, column ' + best.lab + ' (largest $KL$, ' + fx(best.KL, 1) + ' ft) has the smallest Euler load: ' + fx(s7Pe(E, Iy, best.KL * 12), 0) + ' kips with $I = ' + Iy + '$ in.⁴.',
        meta: { kind: kind, cols: cols.map(function (c) { return { K: c.K, L: c.L, brace: c.brace, KL: c.KL }; }), answer: best.id },
      });
    }
    // the non-hotspot kinds redraw their own data until it suits the kind, so every kind keeps its share of items
    const s7c10body = function () {
      const sec = s7ColSection(r), L = r.step(12, 30, 2), et = r.pick(S7ENDS), K = et[2];
      const pgSec = 'a steel column with area $A = ' + sec.A + '$ in.², $I_x = ' + sec.Ix + '$ in.⁴, $I_y = ' + sec.Iy + '$ in.⁴ (so $r_x = ' + sec.rx + '$ in. and $r_y = ' + sec.ry + '$ in.)';
      if (kind === 'euler') {
        const KL = K * L * 12, Pe = s7Pe(E, sec.Iy, KL);
        if (Pe < 20 || Pe > 5000 || KL / sec.ry < 100) again();
        const d = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: false, lab: '' }], 'Column and its end conditions (not to scale)');
        return s7Num({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. It is ' + s7EndWords(et) + ', for which $K = ' + K + '$, and it has no intermediate bracing about either axis. Use Euler\u2019s formula for its elastic buckling load (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(d) + 'The figure shows the column with its end conditions and axial load. Find the Euler buckling load, in kips, ' + s7Say(1, 'kip') + '.',
          v: Pe, d: 1, mult: 1, unit: 'kips',
          hints: ['The column buckles about the axis with the smaller moment of inertia, because that axis has the smaller radius of gyration.', 'Use $P_e = \\pi^2 E I/(KL)^2$ with $KL$ in inches.'],
          why: 'Weak axis: $I_y = ' + sec.Iy + '$ in.⁴ (smaller than $I_x$). $KL = ' + K + ' \\times ' + L + ' \\times 12 = ' + fx(KL, 1) + '$ in. $P_e = \\pi^2(29{,}000)(' + sec.Iy + ')/(' + fx(KL, 1) + ')^2 = ' + fx(Pe, 1) + '$ kips. (About the strong axis it would be ' + fx(s7Pe(E, sec.Ix, KL), 1) + ' kips, so that axis does not govern.)',
          meta: { kind: kind, Iy: sec.Iy, Ix: sec.Ix, L: L, K: K, E: E },
        });
      }
      const braced = r.rand() < 0.7, Kx = K, Ky = K, KLx = Kx * L * 12, KLy = Ky * (braced ? L / 2 : L) * 12;
      const sx = KLx / sec.rx, sy = KLy / sec.ry, Px = s7Pe(E, sec.Ix, KLx), Py = s7Pe(E, sec.Iy, KLy), brTxt = braced ? 'A brace at mid-height prevents buckling about the weak (y) axis at that point, so the unbraced length about the weak axis is half the height; the strong (x) axis is unbraced over the full height.' : 'There is no intermediate bracing about either axis.';
      const endTxt = 'The column is ' + s7EndWords(et) + ', so $K = ' + K + '$ for both axes (a brace is treated as a pinned point, with the same $K$ on each part).';
      const d = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: braced, lab: '' }], 'Column and its end conditions (not to scale)');
      if (kind === 'slender') {
        const gv = Math.max(sx, sy);
        return s7Num({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + '. ' + endTxt + ' ' + brTxt + fig(d) + 'The figure shows the column with its end conditions' + (braced ? ' and its brace' : '') + '. Find the governing slenderness ratio $KL/r$ (the larger of the two axes), ' + s7Say(1) + '.',
          v: gv, d: 1, mult: 1,
          hints: ['Compute $KL/r$ for each axis with that axis\u2019s own unbraced length and radius of gyration.', 'The larger slenderness ratio governs, because it gives the lower buckling stress.'],
          why: 'Strong axis: $KL/r = ' + K + '(' + L * 12 + ')/' + sec.rx + ' = ' + fx(sx, 1) + '$. Weak axis: $KL/r = ' + K + '(' + fx(braced ? L * 6 : L * 12, 0) + ')/' + sec.ry + ' = ' + fx(sy, 1) + '$. The ' + (sx > sy ? 'strong' : 'weak') + ' axis governs: $KL/r = ' + fx(gv, 1) + '$.',
          meta: { kind: kind, rx: sec.rx, ry: sec.ry, L: L, K: K, braced: braced },
        });
      }
      if (kind === 'slender-table') {
        if (Math.min(KLx / sec.rx, KLy / sec.ry) < 100) again();
        const rows = [['Strong axis (x)', fx(L, 1), s7B(KLx, 1, 1), { v: roundTo(sx, 1), tol: Math.max(0.1, s7Tpe(sx)) }, { v: roundTo(Px, 1), tol: s7Tpe(Px) }],
          ['Weak axis (y)', fx(braced ? L / 2 : L, 1), s7B(KLy, 1, 1), { v: roundTo(sy, 1), tol: Math.max(0.1, s7Tpe(sy)) }, { v: roundTo(Py, 1), tol: s7Tpe(Py) }],
          ['Governing Euler load (kips)', '', '', '', { v: roundTo(Math.min(Px, Py), 1), tol: s7Tpe(Math.min(Px, Py)) }]];
        return s7Tb({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. ' + endTxt + ' ' + brTxt + ' Use Euler\u2019s formula for its elastic buckling loads (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(d) + 'The figure shows the column with its end conditions' + (braced ? ' and its brace' : '') + '. Fill in, for each axis, the effective length $KL$ in inches, the slenderness ratio $KL/r$ and the Euler buckling load $\\pi^2 EI/(KL)^2$ in kips, then the governing Euler load. Round each entry ' + s7Say(1) + '.',
          header: ['Axis', 'Unbraced length (ft)', 'KL (in.)', 'KL/r', 'Euler load (kips)'], rows: rows,
          hints: ['The effective length is $K$ times the unbraced length for that axis, converted to inches.', 'The axis with the larger $KL/r$ (or the smaller Euler load) governs; the two criteria agree only if $I = A r^2$ holds for both axes.'],
          why: 'Strong axis: $KL = ' + fx(KLx, 1) + '$ in., $KL/r = ' + fx(sx, 1) + '$, $P_e = ' + fx(Px, 1) + '$ kips. Weak axis: $KL = ' + fx(KLy, 1) + '$ in., $KL/r = ' + fx(sy, 1) + '$, $P_e = ' + fx(Py, 1) + '$ kips. The smaller Euler load, ' + fx(Math.min(Px, Py), 1) + ' kips, governs (the ' + (Px < Py ? 'strong' : 'weak') + ' axis).',
          meta: { kind: kind, A: sec.A, Ix: sec.Ix, Iy: sec.Iy, rx: sec.rx, ry: sec.ry, L: L, K: K, braced: braced, E: E },
        });
      }
      // mc-column: the governing Euler load with a brace at mid-height about the weak axis
      const Lw = L / 2, gov = Math.min(Px, Py), govI = Px < Py ? sec.Ix : sec.Iy, govKL = Px < Py ? KLx : KLy;
      const bracedAll = true, KLy2 = K * Lw * 12, Py2 = s7Pe(E, sec.Iy, KLy2), gov2 = Math.min(Px, Py2), isX = Px < Py2;
      const vals = [gov2, Math.max(Px, Py2), s7Pe(E, isX ? sec.Ix : sec.Iy, (isX ? L : Lw) * 12), s7Pe(E, sec.Iy, K * L * 12)];
      if (K === 1 || Math.min(K * L * 12 / sec.rx, KLy2 / sec.ry) < 100) again();
      const dd = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: true, lab: '' }], 'Column with a brace at mid-height (not to scale)');
      return s7Mc(r, {
        prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. It is ' + s7EndWords(et) + ' ($K = ' + K + '$ for both axes), and a brace at mid-height prevents buckling about the weak (y) axis at that point, so the unbraced length about the weak axis is ' + Lw + ' ft; about the strong axis it is ' + L + ' ft. Use Euler\u2019s formula for its elastic buckling loads (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(dd) +
          'The figure shows the column, its end conditions and the brace. What is the Euler buckling load of the column?',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Compute the Euler load about each axis with that axis\u2019s own moment of inertia and unbraced length; the smaller load governs.', 'Do not assume the weak axis governs: the brace may make it stronger than the strong axis.'],
        why: 'Strong axis: $P_e = \\pi^2(29{,}000)(' + sec.Ix + ')/(' + K + ' \\times ' + L * 12 + ')^2 = ' + fx(Px, 1) + '$ kips. Weak axis, braced: $P_e = \\pi^2(29{,}000)(' + sec.Iy + ')/(' + K + ' \\times ' + Lw * 12 + ')^2 = ' + fx(Py2, 1) + '$ kips. The smaller, ' + fx(gov2, 1) + ' kips, governs (the ' + (isX ? 'strong' : 'weak') + ' axis). ' +
          fx(vals[1], 1) + ' kips is the load of the axis that does not govern; ' + fx(vals[2], 1) + ' kips ignores $K$ on the governing axis (pinned-pinned assumed); ' + fx(vals[3], 1) + ' kips uses the weak axis over the full height and ignores the brace.',
        meta: { kind: kind, Ix: sec.Ix, Iy: sec.Iy, L: L, K: K, E: E },
      });
    };
    for (let t = 0; t < 120; t++) { try { return s7c10body(); } catch (e) { if (e !== RETRY) throw e; } }
    again();
  };

  // =================== C7-11 Load combinations ===================
  function s7Lrfd(D, L, S) {
    return [1.4 * D, 1.2 * D + 1.6 * L + 0.5 * S, 1.2 * D + 1.6 * S + L];
  }
  function s7Asd(D, L, S) {
    return [D + L, D + S, D + 0.75 * L + 0.75 * S];
  }
  const S7LRFD_TXT = 'Use these combinations: $1.4D$, $1.2D + 1.6L + 0.5S$ and $1.2D + 1.6S + L$.';
  const S7ASD_TXT = 'Use these allowable stress design combinations: $D + L$, $D + S$ and $D + 0.75L + 0.75S$.';
  function s7LoadsTxt(D, L, S) {
    return 'dead load $D = ' + D + '$ kips, live load $L = ' + L + '$ kips and snow load $S = ' + S + '$ kips';
  }
  function s7Top2(a) { const s = a.slice().sort(function (x, y) { return y - x; }); return s[0] >= 1.03 * s[1]; }

  G['C7-11'] = function (r) {
    const kind = r.pick(['governing', 'governing', 'uplift', 'llr', 'llr', 'combo-table', 'asd', 'mc-combo', 'mc-combo']);
    const site = r.pick(s7Sites);
    const D = r.step(8, 40, 1), L = r.step(6, 50, 1), S = r.step(4, 36, 1);
    if (kind === 'governing' || kind === 'combo-table' || kind === 'mc-combo') {
      const c = s7Lrfd(D, L, S), gov = Math.max(c[0], c[1], c[2]), gi = c.indexOf(gov);
      if (!s7Top2(c)) again();
      const names = ['1.4D', '1.2D + 1.6L + 0.5S', '1.2D + 1.6S + L'];
      const base = 'A column in the ' + site + ' carries ' + s7LoadsTxt(D, L, S) + '. ' + S7LRFD_TXT + ' ';
      const why = 'Combination 1: $1.4(' + D + ') = ' + fx(c[0], 1) + '$. Combination 2: $1.2(' + D + ') + 1.6(' + L + ') + 0.5(' + S + ') = ' + fx(c[1], 1) + '$. Combination 3: $1.2(' + D + ') + 1.6(' + S + ') + ' + L + ' = ' + fx(c[2], 1) + '$. The largest is ' + fx(gov, 1) + ' kips, from $' + names[gi] + '$';
      if (kind === 'governing') {
        return s7Num({
          prompt: base + 'Find the required strength (the largest factored load), ' + s7Say(1, 'kip') + '.',
          v: gov, d: 1, mult: 1, unit: 'kips',
          hints: ['Evaluate all three combinations with the same loads.', 'The required strength is the largest of the three.'],
          why: why + '.', meta: { kind: kind, D: D, L: L, S: S },
        });
      }
      if (kind === 'combo-table') {
        const rows = [0, 1, 2].map(function (i) { return [names[i], s7B(c[i], 1, 1)]; });
        rows.push(['Governing (largest)', s7B(gov, 1, 1)]);
        return s7Tb({
          prompt: base + 'Fill in each factored load, ' + s7Say(1, 'kip') + ', and the governing value.',
          header: ['Combination', 'Factored load (kips)'], rows: rows,
          hints: ['Multiply each load by its factor and add.', 'The governing value is the largest of the three.'],
          why: why + '.', meta: { kind: kind, D: D, L: L, S: S },
        });
      }
      const vals = [gov, D + L + S, 1.2 * D + 1.6 * L + 1.6 * S, c.slice().sort(function (x, y) { return y - x; })[1]];
      return s7Mc(r, {
        prompt: base + 'What is the required strength?',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Compute all three combinations before choosing.', 'The factors apply to each load separately; the sum of the unfactored loads is not a combination.'],
        why: why + '. ' + fx(vals[1], 1) + ' kips is the unfactored sum; ' + fx(vals[2], 1) + ' kips applies the factor 1.6 to both live and snow loads together, which no combination does; ' + fx(vals[3], 1) + ' kips is the second-largest combination, not the governing one.',
        meta: { kind: kind, D: D, L: L, S: S },
      });
    }
    if (kind === 'asd') {
      const c = s7Asd(D, L, S), gov = Math.max(c[0], c[1], c[2]);
      if (!s7Top2(c)) again();
      const A = r.step(2, 6, 0.5), sig = gov / A;
      const names = ['D + L', 'D + S', 'D + 0.75L + 0.75S'];
      return s7Num({
        prompt: 'A short column in the ' + site + ' carries service ' + s7LoadsTxt(D, L, S) + ' and has a cross-sectional area of ' + A + ' in.². ' + S7ASD_TXT + ' Find the stress in the column under the governing combination, in ksi, ' + s7Say(2, 'ksi') + '.',
        v: sig, d: 2, mult: 1, unit: 'ksi',
        hints: ['Find the governing load first: evaluate all three combinations with the service loads.', 'Stress is the governing load divided by the area.'],
        why: '$D + L = ' + fx(c[0], 2) + '$, $D + S = ' + fx(c[1], 2) + '$, $D + 0.75L + 0.75S = ' + fx(c[2], 2) + '$ kips. The largest is ' + fx(gov, 2) + ' kips ($' + names[c.indexOf(gov)] + '$), so $\\sigma = ' + fx(gov, 2) + '/' + A + ' = ' + fx(sig, 2) + '$ ksi.',
        meta: { kind: kind, D: D, L: L, S: S, A: A },
      });
    }
    if (kind === 'uplift') {
      const Dr = r.step(6, 30, 1), W = r.step(Math.ceil(0.9 * Dr + 4), Math.ceil(0.9 * Dr + 30), 1);
      const net = W - 0.9 * Dr;
      return s7Num({
        prompt: 'The roof of the ' + site + ' is held down at one column by a dead load of $D = ' + Dr + '$ kips, and wind suction pulls it up with $W = ' + W + '$ kips. For uplift, use the combination $0.9D + 1.0W$, with $W$ acting upward and $D$ downward. Find the net upward force the connection must resist, ' + s7Say(1, 'kip') + '.',
        v: net, d: 1, mult: 1, unit: 'kips',
        hints: ['The dead load helps here: reduce it by the factor 0.9.', 'Net uplift is the wind force minus the reduced dead load.'],
        why: 'Reduced dead load $0.9(' + Dr + ') = ' + fx(0.9 * Dr, 2) + '$ kips downward. Net uplift $= ' + W + ' - ' + fx(0.9 * Dr, 2) + ' = ' + fx(net, 1) + '$ kips. (Using $1.2D$ would give ' + fx(W - 1.2 * Dr, 1) + ' kips and understate the uplift.)',
        meta: { kind: kind, D: Dr, W: W },
      });
    }
    // llr
    const L0 = r.pick([40, 50, 60, 80, 100]), KLL = r.pick([1, 2, 4]), AT = r.step(150, 900, 50), fl = r.pick([1, 2, 3, 4]);
    const lim = fl >= 2 ? 0.4 : 0.5, f = 0.25 + 15 / Math.sqrt(KLL * AT);
    if (KLL * AT < 500 || f > 0.95) again();
    const Lr = L0 * Math.max(f, lim);
    if (f < lim) again();
    const supp = fl === 1 ? 'the member supports one floor, so the reduced load may not be less than $0.5L_0$' : 'the member supports ' + fl + ' floors, so the reduced load may not be less than $0.4L_0$';
    return s7Num({
      prompt: 'A member in the ' + site + ' supports a tributary area of $A_T = ' + AT + '$ ft² with an unreduced live load $L_0 = ' + L0 + '$ psf. Use the reduction $L = L_0\\left(0.25 + \\dfrac{15}{\\sqrt{K_{LL} A_T}}\\right)$ with $K_{LL} = ' + KLL + '$ (use these values for the problem); ' + supp + '. Find the reduced live load, in psf, ' + s7Say(1, 'psf') + '.',
      v: Lr, d: 1, mult: 1, unit: 'psf',
      hints: ['Compute $K_{LL}A_T$, take its square root, and divide 15 by it.', 'Check the result against the lower limit on the reduced load.'],
      why: '$K_{LL}A_T = ' + KLL * AT + '$, $\\sqrt{K_{LL}A_T} = ' + fx(Math.sqrt(KLL * AT), 2) + '$, factor $= 0.25 + 15/' + fx(Math.sqrt(KLL * AT), 2) + ' = ' + fx(f, 3) + '$, which exceeds the limit ' + lim + '. $L = ' + L0 + ' \\times ' + fx(f, 3) + ' = ' + fx(Lr, 1) + '$ psf.',
      meta: { kind: kind, L0: L0, KLL: KLL, AT: AT, fl: fl },
    });
  };

  // =================== C7-12 Rules of thumb ===================
  const S7SYS = [['Wood joists', 8, 16], ['One-way concrete slab', 17, 26], ['Steel beams', 27, 45], ['Steel trusses', 46, 120]];
  const S7MEM = [['Steel beam', 20, 16, 40], ['Steel girder', 15, 24, 44], ['One-way slab', 28, 10, 24], ['Truss', 12, 40, 100]];

  G['C7-12'] = function (r) {
    const kind = r.pick(['clear-height', 'joists', 'column-area', 'depth-table', 'depth-table', 'span-mc', 'span-mc', 'hot-bay', 'hot-bay', 'beam-depth']);
    const site = r.pick(s7Sites);
    if (kind === 'beam-depth') {
      const m = r.pick(S7MEM.slice(0, 3)), Ls = r.step(m[2], m[3], 2), dep = Ls * 12 / m[1];
      return s7Num({
        prompt: 'For schematic design of the ' + site + ', use a span-to-depth ratio of $L/d = ' + m[1] + '$ (a value to use for the problem) for a ' + m[0].toLowerCase() + '. The member spans ' + Ls + ' ft. Find the estimated depth, in inches, ' + s7Say(1, 'in.') + '.',
        v: dep, d: 1, mult: 1, unit: 'in.',
        hints: ['Convert the span to inches before dividing.', 'Depth equals the span in inches divided by the ratio.'],
        why: '$d = ' + Ls + ' \\times 12/' + m[1] + ' = ' + fx(dep, 2) + '$ in., so about ' + fx(dep, 1) + ' in.',
        meta: { kind: kind, L: Ls, ratio: m[1] },
      });
    }
    if (kind === 'clear-height') {
      const H = r.pick([12, 13, 14, 15]), t = r.pick([4, 5, 6, 8]), Ls = r.step(24, 40, 2), ratio = r.pick([18, 20, 22, 24]), z = r.step(8, 18, 2);
      const dep = Ls * 12 / ratio, clear = H * 12 - t - dep - z;
      const d = dw(640, 300, 'Section through one floor (not to scale)');
      d.shapes.push(sRect(null, 120, 60, 300, 22, { weight: 2 }), sRect(null, 120, 82, 300, 40, { weight: 2 }), sRect(null, 120, 122, 300, 26, { dash: true, weight: 1 }),
        sDim(90, 60, 90, 230, s7Ft(H) + ' floor to floor', 0), sText(440, 74, 'slab ' + t + '\u2033', { size: 14 }), sText(440, 106, 'beam depth', { size: 14 }), sText(440, 140, 'ceiling and services ' + z + '\u2033', { size: 14 }),
        sLine(120, 230, 420, 230, { weight: 3 }), sLine(120, 60, 420, 60, { weight: 3 }));
      return s7Num({
        prompt: 'A floor in the ' + site + ' is ' + H + ' ft from floor to floor. The floor structure is ' + s7A(t) + ' ' + t + ' in. slab on beams that span ' + Ls + ' ft with a depth of $L/' + ratio + '$ (a value to use for the problem), and ' + z + ' in. below the beams holds the ceiling and services.' + fig(d) + 'The figure shows the layers within the floor-to-floor height. Find the clear height from the finished floor to the ceiling, in inches, ' + s7Say(1, 'in.') + '.',
        v: clear, d: 1, mult: 1, unit: 'in.',
        hints: ['The beam depth is its span in inches divided by the ratio.', 'Subtract the slab, the beam and the ceiling zone from the floor-to-floor height in inches.'],
        why: 'Beam depth $= ' + Ls + ' \\times 12/' + ratio + ' = ' + fx(dep, 2) + '$ in. Floor to floor $= ' + H + ' \\times 12 = ' + H * 12 + '$ in. Clear $= ' + H * 12 + ' - ' + t + ' - ' + fx(dep, 2) + ' - ' + z + ' = ' + fx(clear, 1) + '$ in.',
        meta: { kind: kind, H: H, t: t, L: Ls, ratio: ratio, z: z },
      });
    }
    if (kind === 'joists') {
      const W = r.step(12, 40, 2), s = r.pick([12, 16, 19.2, 24]), n = s7Ceil(W * 12 / s) + 1;
      return s7Num({
        prompt: 'Floor joists in the ' + site + ' are spaced ' + s + ' in. on center across a bay that is ' + W + ' ft wide. The first joist sits at one edge of the bay and the last at the other edge; the spacing may be reduced slightly so the last joist lands on the edge. How many joists does the bay need? Give a whole number.',
        v: n, d: 0, tol: '0', unit: 'joists',
        hints: ['Convert the bay width to inches and divide by the spacing.', 'Round the number of spaces up to a whole number, then add one for the joist at the start.'],
        why: 'Spaces $= ' + W + ' \\times 12/' + s + ' = ' + fx(W * 12 / s, 2) + '$, rounded up to ' + (n - 1) + '. Joists $= ' + (n - 1) + ' + 1 = ' + n + '$.',
        meta: { kind: kind, W: W, s: s },
      });
    }
    if (kind === 'column-area') {
      const w = r.pick([100, 120, 150, 180]), a = r.step(18, 32, 2), b = r.step(18, 32, 2), fl = r.int(2, 8), fa = r.pick([6, 8, 10, 12]);
      const P = w * a * b * fl / 1000, A = P / fa;
      return s7Num({
        prompt: 'An interior column in the ' + site + ' supports a tributary area of ' + a + ' ft by ' + b + ' ft on each of ' + fl + ' floors, with a total load of ' + w + ' psf on every floor (roof included). For a preliminary size, use an average axial stress of ' + fa + ' ksi (a value to use for the problem). Find the required cross-sectional area, in square inches, ' + s7Say(1, 'in.²') + '.',
        v: A, d: 1, mult: 1, unit: 'in.²',
        hints: ['Column load = load per square foot × tributary area × number of floors, in kips.', 'Area equals the load divided by the stress.'],
        why: '$P = ' + w + ' \\times ' + a + ' \\times ' + b + ' \\times ' + fl + '/1000 = ' + fx(P, 2) + '$ kips. $A = P/\\sigma = ' + fx(P, 2) + '/' + fa + ' = ' + fx(A, 2) + '$ in.²',
        meta: { kind: kind, w: w, a: a, b: b, fl: fl, f: fa },
      });
    }
    if (kind === 'depth-table') {
      const ms = r.shuffle(S7MEM.slice()).slice(0, 4);
      const rows = ms.map(function (m) { const Ls = r.step(m[2], m[3], 2); return [m[0], String(Ls), String(m[1]), s7B(Ls * 12 / m[1], 1, 1)]; });
      return s7Tb({
        prompt: 'For schematic design of the ' + site + ', estimate each member\u2019s depth from its span and the span-to-depth ratio given (values to use for the problem). Fill in each depth, in inches, ' + s7Say(1, 'in.') + '.',
        header: ['Member', 'Span (ft)', 'Ratio L/d', 'Depth (in.)'], rows: rows,
        hints: ['Convert each span to inches.', 'Depth equals the span in inches divided by the ratio.'],
        why: rows.map(function (q) { return q[0] + ': $' + q[1] + ' \\times 12/' + q[2] + ' = ' + fx(q[3].v, 1) + '$ in.'; }).join(' '),
        meta: { kind: kind, rows: rows.map(function (q) { return { span: +q[1], ratio: +q[2] }; }) },
      });
    }
    if (kind === 'span-mc') {
      const i = r.int(0, 3), sp = r.int(S7SYS[i][1], S7SYS[i][2]);
      const txt = S7SYS.map(function (q) { return q[0] + ' ' + q[1] + ' to ' + q[2] + ' ft'; }).join('; ');
      return mc(r, {
        prompt: 'For the ' + site + ', a structural engineer lists the spans each system suits (values to use for the problem): ' + txt + '. A bay must span ' + sp + ' ft. Which system suits it?',
        right: S7SYS[i][0], wrong: S7SYS.filter(function (_, j) { return j !== i; }).map(function (q) { return q[0]; }),
        hints: s7Hints(['Compare the span with each range in the list.', 'Only one range contains the span.']),
        why: s7Clean('The span ' + sp + ' ft lies in the range ' + S7SYS[i][1] + ' to ' + S7SYS[i][2] + ' ft of ' + S7SYS[i][0].toLowerCase() + '. ' + S7SYS.filter(function (_, j) { return j !== i; }).map(function (q) { return q[0] + ' (' + q[1] + ' to ' + q[2] + ' ft): ' + (sp > q[2] ? 'too short a range for a span this long' : 'meant for longer spans than this'); }).join('; ') + '.'),
        meta: { kind: kind, span: sp, systems: S7SYS.map(function (q) { return { name: q[0], lo: q[1], hi: q[2] }; }), right: S7SYS[i][0] },
      });
    }
    // hot-bay: six bays, each with a member type and span; click the one needing the deepest member
    const bays = [];
    for (let k = 0; k < 6; k++) { const m = r.pick(S7MEM.slice(0, 3)); bays.push({ type: m[0], ratio: m[1], span: r.step(m[2], m[3], 2) }); }
    bays.forEach(function (b) { b.dep = b.span * 12 / b.ratio; });
    const srt = bays.slice().sort(function (a, b) { return b.dep - a.dep; });
    if (srt[0].dep < 1.08 * srt[1].dep) again();
    const bi = bays.indexOf(srt[0]), d = dw(640, 300, 'Framing plan: six bays (not to scale)');
    bays.forEach(function (b, k) {
      const col = k % 3, row = Math.floor(k / 3), x = 30 + col * 200, y = 40 + row * 120;
      d.shapes.push(sRect(null, x, y, 190, 110, { weight: 2 }), sZone('bay-' + (k + 1), x + 4, y + 4, 182, 102, {}),
        sText(x + 95, y + 50, 'Bay ' + (k + 1), { anchor: 'middle', size: 16 }), sText(x + 95, y + 78, b.type + ', ' + b.span + ' ft', { anchor: 'middle', size: 14 }));
    });
    return hot({
      prompt: 'In the ' + site + ', each bay of the framing plan is framed with the member shown and spans the length given. Use these span-to-depth ratios (values to use for the problem): steel beam $L/20$, steel girder $L/15$, one-way slab $L/28$. Click the bay whose member needs the deepest section by this rule.',
      drawing: d, answer: ['bay-' + (bi + 1)],
      hints: ['Depth in inches equals the span in inches divided by the ratio for that member type.', 'A long span does not always need the deepest member: a girder\u2019s smaller ratio makes it deeper than a beam of the same span.'],
      why: bays.map(function (b, k) { return 'Bay ' + (k + 1) + ': $' + b.span + ' \\times 12/' + b.ratio + ' = ' + fx(b.dep, 1) + '$ in.'; }).join(' ') + ' The deepest is bay ' + (bi + 1) + ', at ' + fx(srt[0].dep, 1) + ' in.',
      meta: { kind: kind, bays: bays.map(function (b) { return { span: b.span, ratio: b.ratio }; }), answer: 'bay-' + (bi + 1) },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _bld: { beam: beam, satP: satP, dewPoint: dewPoint, profileT: profileT, declination: declination, solarAlt: solarAlt, solarAz: solarAz,
      profileAng: profileAng, sunriseHour: sunriseHour, dayOfYear: dayOfYear, hotHit: hotHit, hotKeyPoint: hotKeyPoint, shapeBounds: shapeBounds,
      fx: fx, roundTo: roundTo, spread: spread, ftin: ftin } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
