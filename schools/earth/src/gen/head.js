(function (root) {
  'use strict';

  /* Earth and Climate Science Learning Foundation: fresh problems with new numbers.
     Every number is computed in code with src/earthlib.js, the JavaScript twin of the Python earth module (and, for the
     general chemistry lessons, with src/chemlib.js). ToEGen.make('S9-08', seed) returns an item in the shape graded by
     ToEChecker.grade (num, table or mc).
     Conventions (the same as the courses' own items): every constant and tabulated value a problem needs is printed in its
     prompt; the prompt says how to report the answer; an answer asked to three significant figures is graded within 1%, one
     asked to decimal places within half a unit of the last place, or within one unit when the exact answer lies so close to
     a rounding boundary that rounding along the way gives its neighbor.
     This file is built by scripts/build_generators.py from src/gen/head.js, the part files and src/gen/tail.js.
     A generator attaches non-enumerable test metadata as `$m` (a kind, and `py`, a Python expression that computes
     the same answer with the earth module or plain arithmetic, for the cross-check); make() hides it as `item.meta`. */
  const G = {};                                   // lesson id -> generator(r) -> item
  const RETRY = { retry: true };
  function again() { throw RETRY; }               // reject this draw; make() redraws
  const ENV = typeof globalThis !== 'undefined' ? globalThis : root;
  // the libraries load after this file in the page, so they are looked up when used
  const E = function () { return root.ToEEarth || ENV.ToEEarth; };
  const CH = function () { return root.ToEChem || ENV.ToEChem; };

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
      // a value from lo to hi in steps of step (inclusive): r.step(0.5, 2.5, 0.25) is one of 0.5, 0.75, ..., 2.5
      step: function (lo, hi, st) { const n = Math.round((hi - lo) / st); return Math.round((lo + st * Math.floor(rand() * (n + 1))) * 1e9) / 1e9; },
    };
  }
  function make(key, seed) {
    const gen = G[key];
    if (!gen) throw new Error('No generator for ' + key);
    if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 4294967296);
    const r = makeR(seed);
    let item = null, spare = null, missed = 0;
    for (let tries = 0; tries < 500 && !item; tries++) {
      try {
        const it = gen(r);
        if (missed < 60 && !stepsAgree(it.solution)) { missed++; spare = it; } else item = it;
      } catch (e) { if (e !== RETRY) throw e; }
    }
    item = item || spare;
    if (!item) throw new Error('Generator ' + key + ' kept rejecting its draws');
    const meta = item.$m;
    delete item.$m;
    item.gen = key;
    item.seed = seed;
    if (meta !== undefined) Object.defineProperty(item, 'meta', { value: meta, enumerable: false });
    return item;
  }

  // ---------- the printed steps of a solution ----------
  // A solution prints rounded numbers and goes on with the exact ones, so a step could print 0.79 × 15.46 = 12.22 where a calculator shows
  // 12.21. make() draws again when a printed step misses its printed result by a last figure or two, so that every worked solution
  // adds up as it stands. A side that is not plain arithmetic (a letter, an unknown command) is not judged.
  const UNITS = /\\(?:mathrm|text|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}(?:\^(?:\{[^{}]*\}|-?\d))?/g;
  const FUN = { sin: 1, cos: 1, tan: 1, arcsin: 1, arccos: 1, arctan: 1, ln: 1, exp: 1, log: 1 };
  function texValue(src) {
    const s = src.replace(/\{,\}/g, '').replace(UNITS, ' ').replace(/\\[,;:! ]|\\left(?![a-z])|\\right(?![a-z])|~/g, ' ').replace(/−/g, '-')
      .replace(/\\[dt]frac/g, '\\frac').replace(/\\times|\\cdot(?![a-z])/g, '*').replace(/\\?%/g, ' ').trim();
    let i = 0;
    const no = function () { throw RETRY; };
    const sp = function () { while (s[i] === ' ') i++; };
    const is = function (t) { sp(); if (s.substr(i, t.length) !== t) return false; i += t.length; return true; };
    const need = function (t) { if (!is(t)) no(); };
    const number = function () { sp(); const m = /^(?:\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) no(); i += m[0].length; return Number(m[0]); };
    const group = function () { if (is('{')) { const v = expr(); need('}'); return v; } sp(); if (!/\d/.test(s[i] || '')) no(); return Number(s[i++]); };
    const round = function () { need('('); const v = expr(); need(')'); return v; };
    function call(f) {
      let k = 1;
      if (f === 'log') need('_{10}');
      if (is('^')) k = group();
      let v, deg = false;
      sp();
      if (s[i] === '(') { v = round(); } else if (s[i] === '{') { v = group(); } else v = number();
      if (/\\circ/.test(s.slice(Math.max(0, i - 7), i + 7))) { is('^\\circ'); is('^{\\circ}'); deg = true; }
      const a = deg ? v * Math.PI / 180 : v;
      const r = f === 'sin' ? Math.sin(a) : f === 'cos' ? Math.cos(a) : f === 'tan' ? Math.tan(a) : f === 'arcsin' ? Math.asin(v) * 180 / Math.PI : f === 'arccos' ? Math.acos(v) * 180 / Math.PI
        : f === 'arctan' ? Math.atan(v) * 180 / Math.PI : f === 'ln' ? Math.log(v) : f === 'exp' ? Math.exp(v) : Math.log10(v);
      return Math.pow(r, k);
    }
    function atom() {
      sp();
      const c = s[i];
      if (c === '(') return round();
      if (c === '[') { i++; const v = expr(); need(']'); return v; }
      if (c === '{') return group();
      if (c === 'e' && s[i + 1] === '^') { i++; return Math.E; }
      if (c === '\\') {
        const m = /^\\([a-z]+)/.exec(s.slice(i));
        if (!m) no();
        i += m[0].length;
        if (m[1] === 'frac') { const a = group(), b = group(); return a / b; }
        if (m[1] === 'sqrt') { sp(); if (s[i] === '[') no(); return Math.sqrt(s[i] === '{' ? group() : number()); }
        if (m[1] === 'pi') return Math.PI;
        if (FUN[m[1]]) return call(m[1]);
        no();
      }
      return number();
    }
    function power() {
      let v = atom();
      for (;;) {
        sp();
        if (s[i] !== '^') return v;
        if (/^\^(?:\\circ|\{\\circ\})/.test(s.slice(i))) { i += s[i + 1] === '{' ? 8 : 6; continue; }
        i++;
        v = Math.pow(v, group());
      }
    }
    function unary() { if (is('-')) return -unary(); if (is('+')) return unary(); return power(); }
    function term() {
      let v = unary();
      for (;;) {
        if (is('*')) v *= unary();
        else if (is('/')) v /= unary();
        else { sp(); if (s[i] === '(' || (s[i] === '\\' && /^\\(?:frac|sqrt|sin|cos|tan|ln|exp|log|pi)/.test(s.slice(i)))) v *= power(); else return v; }
      }
    }
    function expr() { let v = term(); for (;;) { if (is('+')) v += term(); else if (is('-')) v -= term(); else return v; } }
    try { const v = expr(); sp(); return i === s.length && isFinite(v) ? v : null; } catch (e) { if (e !== RETRY) throw e; return null; }
  }
  // the size of the last printed place of a plain number, or null: 5{,}150 may stand for 5,148, so its zeros are not counted
  function lastPlace(src) {
    const t = src.replace(/\{,\}/g, '').replace(UNITS, ' ').replace(/\\[,;:! ]/g, ' ').replace(/−/g, '-').replace(/\^(?:\\circ|\{\\circ\})/g, '').replace(/\\?%/g, '').replace(/[()]/g, '').trim();
    const m = /^[+-]?(\d+)(?:\.(\d+))?(?:\s*\\times\s*10\^(?:\{(-?\d+)\}|(\d)))?$/.exec(t);
    if (!m) return null;
    const zeros = !m[2] && !m[3] && !m[4] && m[1].length > 1 && /[1-9]/.test(m[1]) ? /0*$/.exec(m[1])[0].length : 0;
    return Math.pow(10, zeros - (m[2] || '').length + Number(m[3] || m[4] || 0));
  }
  function stepsAgree(text) {
    const re = /\$\$?([^$]+)\$\$?/g, t = String(text || '').replace(/\\\$/g, ' ');
    let m;
    while ((m = re.exec(t))) {
      const ps = m[1].split(/=|\\approx(?![a-z])/);
      if (ps.length < 2) continue;
      const vs = ps.map(texValue);
      for (let k = 0; k + 1 < ps.length; k++) {
        let L = vs[k];
        const V = vs[k + 1];
        if (L === null || V === null || L === 0 || V === 0) continue;
        if (/%/.test(ps[k + 1]) && !/%/.test(ps[k])) L *= 100;
        if (/\\circ/.test(ps[k]) && /\{C\}/.test(ps[k])) continue;                         // degrees Celsius turned into kelvins
        const ten = Math.round(Math.log10(Math.abs(L / V)));
        if (ten && Math.abs(L / V / Math.pow(10, ten) - 1) < 0.02) continue;               // a change of units
        const u = lastPlace(ps[k + 1]) || 0.002 * Math.abs(L), d = Math.abs(L - V);
        if (d > 0.505 * u + 1e-9 * Math.abs(L) && (d <= 3 * u || d < 0.02 * Math.abs(L))) return false;
      }
    }
    return true;
  }

  // ---------- numbers in text ----------
  // round half away from zero to d decimals (with a nudge for binary representation)
  function roundTo(x, d) {
    const k = Math.pow(10, d), s = x < 0 ? -1 : 1;
    return s * Math.round((Math.abs(x) + 1e-9 * Math.pow(10, -d)) * k) / k;
  }
  // fixed decimals: fx(0.123456, 4) = '0.1235'
  function fx(x, d) { const y = roundTo(x, d); return (y === 0 ? 0 : y).toFixed(d); }
  // n significant figures as mantissa and exponent: parts(0.000018234, 3) = ['1.82', -5]
  function parts(x, n) {
    if (x === 0) return [(0).toFixed(n - 1), 0];
    let e = Math.floor(Math.log10(Math.abs(x)));
    let m = roundTo(x / Math.pow(10, e), n - 1);
    if (Math.abs(m) >= 10) { m /= 10; e += 1; }
    return [m.toFixed(n - 1), e];
  }
  // n significant figures as plain text a learner could type: sg(0.000018234, 3) = '1.82e-5', sg(273.15, 3) = '273', sg(0.08206, 3) = '0.0821'
  function sg(x, n) {
    const p = parts(x, n), e = p[1];
    if (e >= -3 && e <= n - 1) return fx(x, n - 1 - e);
    return p[0] + 'e' + e;
  }
  // the same inside math: tsg(0.000018234, 3) = '1.82\\times10^{-5}'
  function tsg(x, n) {
    const p = parts(x, n), e = p[1];
    if (e >= -3 && e <= n - 1) return fx(x, n - 1 - e);
    return p[0] + '\\times10^{' + e + '}';
  }
  // the key of an answer asked to n significant figures, kept two figures longer than asked
  function key(x, n) { return String(Number(x.toPrecision(n + 2))); }
  const tex = function (s) { return '$' + s + '$'; };
  // a chemical formula as math in the style of the general chemistry courses: tf('Ca(OH)2') = '\\text{Ca(OH)}_2', tf('SO4^2-') = '\\text{SO}_4^{2-}'
  function tf(f) {
    const m = /^(.*?)(?:\^(\d*[+-]))?$/.exec(f), body = m[1], q = m[2];
    let out = '', run = '';
    const flush = function () { if (run) { out += '\\text{' + run + '}'; run = ''; } };
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c >= '0' && c <= '9') {
        let j = i; while (j < body.length && body[j] >= '0' && body[j] <= '9') j++;
        const d = body.slice(i, j);
        // a number that starts the formula or follows a hydrate dot is a coefficient, not a subscript
        if (i === 0 || body[i - 1] === '.') { flush(); out += d; } else { flush(); out += '_' + (d.length > 1 ? '{' + d + '}' : d); }
        i = j - 1;
      } else if (c === '.') { flush(); out += '\\cdot '; }
      else run += c;
    }
    flush();
    if (q) out += '^{' + q + '}';
    return out;
  }
  const M = function (f) { return CH().molarMass(f); };
  // a molar mass as the prompt prints it and as the problem uses it: three decimals, the way the courses give them
  const mm = function (f) { return roundTo(M(f), 3); };

  // true when every pair of values differs by at least rel (relative) and 1e-12 (absolute); check numeric mc choices
  // with it before building them, and call again() when it fails
  function spread(vals, rel) {
    rel = rel == null ? 0.02 : rel;
    for (let a = 0; a < vals.length; a++) for (let b = a + 1; b < vals.length; b++)
      if (!(Math.abs(vals[a] - vals[b]) >= Math.max(1e-300, rel * Math.max(Math.abs(vals[a]), Math.abs(vals[b]))))) return false;
    return true;
  }

  // ---------- item builders ----------
  // a number. Give `sf` (significant figures asked for: graded within 1% for three, 5% for two, 0.1% for four) or
  // `dp` (decimal places asked for: graded within half a unit of the last place, or one unit near a rounding boundary, or `tol` when
  // given) or `near` (10 for "to the nearest 10 m"); a count has none of them.
  // Half a unit is taken as 0.51 of one: a key such as 23.505 sits on the boundary between 23.50 and 23.51, and the
  // answer rounded as asked must not miss by the last binary digit.
  const SF_TOL = { 2: '5%', 3: '1%', 4: '0.1%', 5: '0.01%' };
  const half = function (dp) { return Number((0.51 * Math.pow(10, -dp)).toPrecision(3)); };
  // An answer whose exact value lies within 0.15 of a unit of a rounding boundary (4.7552, which is 4.76 and almost 4.75) is graded within
  // one unit instead, which accepts the two values on either side of it and nothing else: a learner who rounds along the way gets the
  // other one. The same rule as for the courses' own questions (tests/tolerance_audit.py). An answer of three figures or more
  // always gets a whole unit, at most 1% of it, so that rounding each step sensibly is never refused. Pass `tol: half(dp)` to keep the narrow one,
  // as accurate masses do, where the last decimal place is the point.
  const fair = function (x, dp) {
    const u = Math.abs(x) * Math.pow(10, dp), d = Math.abs(u - Math.floor(u) - 0.5);
    return d < 0.15 || u >= 100 ? Number(Math.pow(10, -dp).toPrecision(3)) : half(dp);
  };
  function num(o) {
    let answer, tol;
    if (o.sf) { answer = key(o.answer, o.sf); tol = o.tol != null ? String(o.tol) : SF_TOL[o.sf]; }
    else if (o.dp != null) { answer = String(roundTo(o.answer, o.dp + 2)); tol = String(o.tol != null ? o.tol : fair(o.answer, o.dp)); }
    else if (o.near) { answer = String(roundTo(o.answer, 2)); tol = String(Number((o.near * fair(o.answer / o.near, 0)).toPrecision(3))); }
    else { answer = String(o.answer); tol = '0'; }
    return { type: 'num', prompt: o.prompt, answer: answer, tol: tol, unit: o.unit || '', hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a worksheet. rows: arrays of cells, each a text or {v: number, dp} for a blank graded to dp decimal places
  function tb(o) {
    const grid = [], answer = [], tols = [], decs = [];
    o.rows.forEach(function (row) {
      grid.push(row.map(function (c) {
        if (c !== null && typeof c === 'object') {
          answer.push(roundTo(c.v, c.dp == null ? 2 : c.dp)); tols.push(c.tol != null ? c.tol : half(c.dp == null ? 2 : c.dp)); decs.push(c.dp == null ? null : Math.max(0, c.dp));
          return { k: answer.length - 1 };
        }
        return { t: String(c) };
      }));
    });
    return { type: 'table', prompt: o.prompt, header: o.header, grid: grid, answer: answer, tols: tols, decs: decs, hints: o.hints, solution: o.why, $m: o.meta };
  }
  // multiple choice: the right choice and exactly three wrong ones, shuffled
  function mc(r, o) {
    const choices = r.shuffle([o.right].concat(o.wrong));
    return { type: 'mc', prompt: o.prompt, choices: choices, answer: choices.indexOf(o.right), hints: o.hints, solution: o.why, $m: o.meta };
  }
  // ---------- constants as the prompts print them ----------
  const R_J = 8.314, R_LATM = 0.08206, FARADAY = 96485, N_AVO = 6.022e23;
