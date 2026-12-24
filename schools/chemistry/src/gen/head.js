(function (root) {
  'use strict';

  /* Chemistry and Biochemistry Learning Foundation: fresh problems with new numbers, and fresh structures to click.
     Every number is computed in code with the site's chemistry library (src/chemlib.js, the JavaScript twin of the
     Python chem module), and every structure question is keyed by the structure engine (src/mol.js) itself.
     ToEGen.make('C2-05', seed) returns an item in the shape graded by ToEChecker.grade (num, table, mc or mol).
     Conventions (the same as the courses' own items): every constant, atomic mass and tabulated value a problem
     needs is printed in its prompt; the prompt says how to report the answer; an answer asked to three significant
     figures is graded within 1%, one asked to decimal places within half a unit of the last place, or within one unit when the exact
     answer lies so close to a rounding boundary that rounding along the way gives its neighbor.
     This file is built by scripts/build_generators.py from src/gen/head.js, the part files and src/gen/tail.js.
     A generator attaches non-enumerable test metadata as `$m` (a kind, and `py`, a Python expression that computes
     the same answer with the chem module, for the cross-check); make() hides it as `item.meta`. */
  const G = {};                                   // lesson id -> generator(r) -> item
  const RETRY = { retry: true };
  function again() { throw RETRY; }               // reject this draw; make() redraws
  const ENV = typeof globalThis !== 'undefined' ? globalThis : root;
  // the chemistry library and the structure engine load after this file in the page, so they are looked up when used
  const CH = function () { return root.ToEChem || ENV.ToEChem; };
  const MOL = function () { return root.ToEMol || ENV.ToEMol; };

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
  // given); a count has neither.
  // Half a unit is taken as 0.51 of one: a key such as 23.505 sits on the boundary between 23.50 and 23.51, and the
  // answer rounded as asked must not miss by the last binary digit.
  const SF_TOL = { 2: '5%', 3: '1%', 4: '0.1%', 5: '0.01%' };
  const half = function (dp) { return Number((0.51 * Math.pow(10, -dp)).toPrecision(3)); };
  // An answer whose exact value lies within 0.15 of a unit of a rounding boundary (4.7552, which is 4.76 and almost 4.75) is graded within
  // one unit instead, which accepts the two values on either side of it and nothing else: a learner who rounds along the way gets the
  // other one. The same rule as for the courses' own questions (tests/tolerance_audit.py). Pass `tol: half(dp)` to keep the narrow one,
  // as accurate masses do, where the last decimal place is the point.
  const fair = function (x, dp) {
    const u = Math.abs(x) * Math.pow(10, dp), d = Math.abs(u - Math.floor(u) - 0.5);
    return d < 0.15 ? Number(Math.pow(10, -dp).toPrecision(3)) : half(dp);
  };
  function num(o) {
    let answer, tol;
    if (o.sf) { answer = key(o.answer, o.sf); tol = SF_TOL[o.sf]; }
    else if (o.dp != null) { answer = String(roundTo(o.answer, o.dp + 2)); tol = String(o.tol != null ? o.tol : fair(o.answer, o.dp)); }
    else { answer = String(o.answer); tol = '0'; }
    return { type: 'num', prompt: o.prompt, answer: answer, tol: tol, unit: o.unit || '', hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a worksheet. rows: arrays of cells, each a text or {v: number, dp} for a blank graded to dp decimal places
  function tb(o) {
    const grid = [], answer = [], tols = [];
    o.rows.forEach(function (row) {
      grid.push(row.map(function (c) {
        if (c !== null && typeof c === 'object') {
          answer.push(roundTo(c.v, c.dp == null ? 2 : c.dp)); tols.push(c.tol != null ? c.tol : half(c.dp == null ? 2 : c.dp));
          return { k: answer.length - 1 };
        }
        return { t: String(c) };
      }));
    });
    return { type: 'table', prompt: o.prompt, header: o.header, grid: grid, answer: answer, tols: tols, hints: o.hints, solution: o.why, $m: o.meta };
  }
  // multiple choice: the right choice and exactly three wrong ones, shuffled
  function mc(r, o) {
    const choices = r.shuffle([o.right].concat(o.wrong));
    return { type: 'mc', prompt: o.prompt, choices: choices, answer: choices.indexOf(o.right), hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a structure to click, keyed by the structure engine: `what` is a name the engine can work out (chirality-centers,
  // methylene-carbons, group:ester ...). The answer labels are written into the SMILES here, hydrogens included.
  function molq(o) {
    const E = MOL(), m = E.parse(o.smiles);
    if (m.errors.length) throw new Error('generator structure ' + o.smiles + ': ' + m.errors.join('; '));
    E.layout(m, { maxW: 9 });
    if (m.clash > 0) throw new Error('generator structure ' + o.smiles + ' cannot be drawn');
    const ids = E.derive(m, o.what);
    if (!ids || ids.unsure) again();
    const pick = /^group:/.test(o.what) ? 'group' : /bonds$/.test(o.what) ? 'bond' : 'atom';
    const targets = E.targets(m, pick);
    if (!ids.length || targets.length < 3 || ids.length >= targets.length) again();
    if (o.min && ids.length < o.min) again();
    if (o.max && ids.length > o.max) again();
    if (o.most && ids.length > o.most * targets.length) again();      // a question whose answer is nearly every part is not worth asking
    const cls = new Map(), answers = [];
    const put = function (k, c) { if (cls.has(k) && cls.get(k) !== c) again(); cls.set(k, c); };
    if (pick === 'atom') { ids.forEach(function (id) { put(+id.slice(1), 1); }); answers.push('1'); }
    else if (pick === 'bond') ids.forEach(function (id, n) { const b = m.bonds[+id.slice(1)]; put(b.a, 2 * n + 1); put(b.b, 2 * n + 2); answers.push((2 * n + 1) + '-' + (2 * n + 2)); });
    else ids.forEach(function (id, n) { const g = E.groups(m)[+id.slice(1)]; put(g.atoms[0], n + 1); answers.push(String(n + 1)); });
    let s = m.smiles;
    Array.from(cls.keys()).sort(function (x, y) { return m.atoms[y].at[0] - m.atoms[x].at[0]; }).forEach(function (k) {
      const a = m.atoms[k], src = s.slice(a.at[0], a.at[1]);
      const rep = a.bracket ? src.replace(/(:\d+)?\]$/, ':' + cls.get(k) + ']') : '[' + src + (a.h === 0 ? '' : a.h === 1 ? 'H' : 'H' + a.h) + ':' + cls.get(k) + ']';
      s = s.slice(0, a.at[0]) + rep + s.slice(a.at[1]);
    });
    const m2 = E.parse(s);
    if (m2.errors.length || E.formula(m2) !== E.formula(m)) throw new Error('generator labels changed the molecule: ' + o.smiles + ' -> ' + s);
    const item = { type: 'mol', prompt: o.prompt, smiles: s, name: o.name, formula: E.formula(m), pick: pick, answer: answers.join(', '), hints: o.hints, solution: o.why,
      $m: Object.assign({ what: o.what, plain: o.smiles, n: ids.length }, o.meta || {}) };
    if (ids.length > 1 || o.all) item.select = 'all';
    return item;
  }
  // what the engine makes of a structure, worked out once for each: formula, the different carbons and how many of
  // them carry 3, 2, 1 and 0 hydrogens, the functional groups, and n(what) for anything the engine can count
  const FACTS = {};
  function facts(smiles) {
    if (FACTS[smiles]) return FACTS[smiles];
    const E = MOL(), m = E.parse(smiles);
    if (m.errors.length) throw new Error('generator structure ' + smiles + ': ' + m.errors.join('; '));
    E.layout(m, {});
    // carbons in the same surroundings in space give one signal (the engine's shape analysis). plain: every carbon of the same constitution is
    // also in the same surroundings, so the count is the one any textbook gives; a generator that asks for a count of signals uses only these
    const S = E.shape(m), hOf = {}, flatC = {};
    m.atoms.forEach(function (a) { if (a.el === 'C') { hOf[S.cls[a.i]] = a.h; flatC[a.sym] = 1; } });
    const sig = [0, 0, 0, 0];
    Object.keys(hOf).forEach(function (k) { sig[Math.min(3, hOf[k])]++; });
    const count = {};
    const n = function (what) {
      if (count[what] === undefined) { const d = E.derive(m, what); count[what] = !d || d.unsure ? null : d.length; }
      return count[what];
    };
    return (FACTS[smiles] = { formula: E.formula(m), carbons: m.atoms.filter(function (a) { return a.el === 'C'; }).length, differentCarbons: Object.keys(hOf).length,
      c: sig[0], ch: sig[1], ch2: sig[2], ch3: sig[3], unsure: m.atoms.some(function (a) { return a.para; }) || !!S.unsure,
      plain: !S.unsure && Object.keys(hOf).length === Object.keys(flatC).length, unsaturation: E.unsaturation(m), drawable: !(m.clash > 0),
      groups: E.groups(m).map(function (g) { return g.type; }), n: n });
  }
  // the answer atoms of a structure question in words, for a solution: ['the carbon bonded to carbon and oxygen (double bond), with one hydrogen (2 of these)', ...]
  function atomList(smiles, what) {
    const E = MOL(), m = E.parse(smiles);
    E.layout(m, {});
    const ids = E.derive(m, what) || [], seen = {}, order = [];
    ids.forEach(function (id) {
      const w = E.atomWords(m, +id.slice(1)).replace(/^(\w+), bonded to/, '$1 bonded to').replace(/; /g, ', with ');
      if (!seen[w]) { seen[w] = 0; order.push(w); }
      seen[w]++;
    });
    return order.map(function (w) { return 'the ' + w + (seen[w] > 1 ? ' (' + seen[w] + ' of these)' : ''); });
  }
  // a drawn structure in text
  const draw = function (smiles, name) { return '{{mol ' + smiles + (name ? ' | ' + name : '') + '}}'; };

  // ---------- constants as the prompts print them ----------
  const R_J = 8.314, R_LATM = 0.08206, FARADAY = 96485, N_AVO = 6.022e23;
