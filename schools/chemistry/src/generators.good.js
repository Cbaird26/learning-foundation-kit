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

  // ---------- shared data: compounds, reactions and constants (every value a prompt uses is printed in the prompt) ----------
  // [formula, name]
  const gCompounds = [['H2O', 'water'], ['CO2', 'carbon dioxide'], ['NaCl', 'sodium chloride'], ['C6H12O6', 'glucose'], ['CaCO3', 'calcium carbonate'],
    ['NH3', 'ammonia'], ['CH4', 'methane'], ['C2H6O', 'ethanol'], ['H2SO4', 'sulfuric acid'], ['NaOH', 'sodium hydroxide'], ['MgO', 'magnesium oxide'],
    ['Fe2O3', 'iron(III) oxide'], ['KNO3', 'potassium nitrate'], ['Al2O3', 'aluminum oxide'], ['C12H22O11', 'sucrose'], ['CuSO4', 'copper(II) sulfate'],
    ['CaCl2', 'calcium chloride'], ['NaHCO3', 'sodium hydrogen carbonate'], ['C2H4O2', 'acetic acid'], ['CH4N2O', 'urea'], ['KCl', 'potassium chloride'],
    ['MgSO4', 'magnesium sulfate'], ['C3H8', 'propane'], ['SO2', 'sulfur dioxide'], ['Ca(OH)2', 'calcium hydroxide'], ['Na2CO3', 'sodium carbonate'],
    ['AgNO3', 'silver nitrate'], ['K2SO4', 'potassium sulfate'], ['H3PO4', 'phosphoric acid'], ['NH4NO3', 'ammonium nitrate']];
  // solutes that dissolve in water without reacting, for molarity problems
  const gSolutes = [['NaCl', 'sodium chloride'], ['C6H12O6', 'glucose'], ['KNO3', 'potassium nitrate'], ['C12H22O11', 'sucrose'], ['CaCl2', 'calcium chloride'],
    ['NaOH', 'sodium hydroxide'], ['KCl', 'potassium chloride'], ['MgSO4', 'magnesium sulfate'], ['Na2CO3', 'sodium carbonate'], ['CuSO4', 'copper(II) sulfate'],
    ['K2SO4', 'potassium sulfate'], ['AgNO3', 'silver nitrate']];
  // balanced reactions: [[coefficient, formula, name] ...] for reactants and products
  const gReactions = [
    { r: [[1, 'CH4', 'methane'], [2, 'O2', 'oxygen']], p: [[1, 'CO2', 'carbon dioxide'], [2, 'H2O', 'water']] },
    { r: [[1, 'C3H8', 'propane'], [5, 'O2', 'oxygen']], p: [[3, 'CO2', 'carbon dioxide'], [4, 'H2O', 'water']] },
    { r: [[2, 'C2H6', 'ethane'], [7, 'O2', 'oxygen']], p: [[4, 'CO2', 'carbon dioxide'], [6, 'H2O', 'water']] },
    { r: [[1, 'C2H6O', 'ethanol'], [3, 'O2', 'oxygen']], p: [[2, 'CO2', 'carbon dioxide'], [3, 'H2O', 'water']] },
    { r: [[1, 'N2', 'nitrogen'], [3, 'H2', 'hydrogen']], p: [[2, 'NH3', 'ammonia']] },
    { r: [[2, 'H2', 'hydrogen'], [1, 'O2', 'oxygen']], p: [[2, 'H2O', 'water']] },
    { r: [[2, 'Al', 'aluminum'], [3, 'Cl2', 'chlorine']], p: [[2, 'AlCl3', 'aluminum chloride']] },
    { r: [[1, 'Fe2O3', 'iron(III) oxide'], [3, 'CO', 'carbon monoxide']], p: [[2, 'Fe', 'iron'], [3, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'Mg', 'magnesium'], [1, 'O2', 'oxygen']], p: [[2, 'MgO', 'magnesium oxide']] },
    { r: [[4, 'Fe', 'iron'], [3, 'O2', 'oxygen']], p: [[2, 'Fe2O3', 'iron(III) oxide']] },
    { r: [[1, 'Zn', 'zinc'], [2, 'HCl', 'hydrogen chloride']], p: [[1, 'ZnCl2', 'zinc chloride'], [1, 'H2', 'hydrogen']] },
    { r: [[2, 'Na', 'sodium'], [1, 'Cl2', 'chlorine']], p: [[2, 'NaCl', 'sodium chloride']] },
    { r: [[1, 'C6H12O6', 'glucose'], [6, 'O2', 'oxygen']], p: [[6, 'CO2', 'carbon dioxide'], [6, 'H2O', 'water']] },
    { r: [[2, 'SO2', 'sulfur dioxide'], [1, 'O2', 'oxygen']], p: [[2, 'SO3', 'sulfur trioxide']] },
    { r: [[4, 'NH3', 'ammonia'], [5, 'O2', 'oxygen']], p: [[4, 'NO', 'nitrogen monoxide'], [6, 'H2O', 'water']] },
    { r: [[1, 'P4', 'white phosphorus'], [5, 'O2', 'oxygen']], p: [[1, 'P4O10', 'tetraphosphorus decoxide']] },
    { r: [[1, 'TiCl4', 'titanium(IV) chloride'], [2, 'Mg', 'magnesium']], p: [[1, 'Ti', 'titanium'], [2, 'MgCl2', 'magnesium chloride']] },
    { r: [[1, 'SiO2', 'silicon dioxide'], [2, 'C', 'carbon']], p: [[1, 'Si', 'silicon'], [2, 'CO', 'carbon monoxide']] },
  ];
  // one-reactant decompositions, for problems that start from a single mass
  const gDecomp = [
    { r: [[1, 'CaCO3', 'calcium carbonate']], p: [[1, 'CaO', 'calcium oxide'], [1, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'KClO3', 'potassium chlorate']], p: [[2, 'KCl', 'potassium chloride'], [3, 'O2', 'oxygen']] },
    { r: [[2, 'NaHCO3', 'sodium hydrogen carbonate']], p: [[1, 'Na2CO3', 'sodium carbonate'], [1, 'H2O', 'water'], [1, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'H2O2', 'hydrogen peroxide']], p: [[2, 'H2O', 'water'], [1, 'O2', 'oxygen']] },
  ];
  const gSide = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + tf(x[1]); }).join(' + '); };
  const gEq = function (rx) { return tex(gSide(rx.r) + ' \\to ' + gSide(rx.p)); };
  // the same equation as the chem module's balance() reads it, for the cross-check
  const gEqPlain = function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1]; }).join(' + '); }; return s(rx.r) + ' -> ' + s(rx.p); };
  // "M(glucose) = 180.156 and M(CO2) = 44.009 g/mol"
  const gMasses = function (list) {
    const seen = [];
    list.forEach(function (x) { if (seen.indexOf(x[1]) < 0) seen.push(x[1]); });
    return seen.map(function (f) { return tex('M(' + tf(f) + ') = ' + fx(mm(f), 3)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' g/mol';
  };
  // weak acids with the Ka the prompt prints (values as general chemistry tables give them)
  const gAcids = [['acetic acid', 1.8e-5], ['formic acid', 1.8e-4], ['benzoic acid', 6.3e-5], ['hypochlorous acid', 3.5e-8], ['hydrofluoric acid', 6.8e-4],
    ['propanoic acid', 1.3e-5], ['lactic acid', 1.4e-4], ['hydrocyanic acid', 6.2e-10], ['chloroacetic acid', 1.4e-3], ['nitrous acid', 4.5e-4]];
  const gBases = [['ammonia', 1.8e-5], ['methylamine', 4.4e-4], ['pyridine', 1.7e-9], ['aniline', 4.3e-10], ['trimethylamine', 6.4e-5]];
  // standard reduction potentials (V) as general chemistry tables give them: [oxidized form, reduced form, electrons, E°, metal name]
  const gCouples = [['Ag^+', 'Ag', 1, 0.80, 'silver'], ['Cu^2+', 'Cu', 2, 0.34, 'copper'], ['Pb^2+', 'Pb', 2, -0.13, 'lead'], ['Sn^2+', 'Sn', 2, -0.14, 'tin'],
    ['Ni^2+', 'Ni', 2, -0.25, 'nickel'], ['Cd^2+', 'Cd', 2, -0.40, 'cadmium'], ['Fe^2+', 'Fe', 2, -0.44, 'iron'], ['Zn^2+', 'Zn', 2, -0.76, 'zinc'],
    ['Al^3+', 'Al', 3, -1.66, 'aluminum'], ['Mg^2+', 'Mg', 2, -2.37, 'magnesium']];
  // standard enthalpies of formation (kJ/mol) as general chemistry tables give them
  const gHf = { 'CO2(g)': -393.5, 'H2O(l)': -285.8, 'H2O(g)': -241.8, 'CH4(g)': -74.8, 'C2H6(g)': -84.7, 'C3H8(g)': -103.8, 'C2H5OH(l)': -277.7, 'NH3(g)': -46.1,
    'NO(g)': 90.3, 'NO2(g)': 33.2, 'SO2(g)': -296.8, 'SO3(g)': -395.7, 'CO(g)': -110.5, 'C2H4(g)': 52.3, 'C2H2(g)': 226.7, 'CaCO3(s)': -1206.9, 'CaO(s)': -635.1,
    'O2(g)': 0, 'N2(g)': 0, 'H2(g)': 0 };
  // reactions for enthalpy problems: [[coefficient, species] ...]
  const gThermo = [
    { r: [[1, 'CH4(g)'], [2, 'O2(g)']], p: [[1, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of methane' },
    { r: [[1, 'C3H8(g)'], [5, 'O2(g)']], p: [[3, 'CO2(g)'], [4, 'H2O(l)']], what: 'the combustion of propane' },
    { r: [[2, 'C2H6(g)'], [7, 'O2(g)']], p: [[4, 'CO2(g)'], [6, 'H2O(l)']], what: 'the combustion of ethane' },
    { r: [[1, 'C2H5OH(l)'], [3, 'O2(g)']], p: [[2, 'CO2(g)'], [3, 'H2O(l)']], what: 'the combustion of ethanol' },
    { r: [[2, 'C2H2(g)'], [5, 'O2(g)']], p: [[4, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of ethyne' },
    { r: [[1, 'C2H4(g)'], [3, 'O2(g)']], p: [[2, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of ethene' },
    { r: [[2, 'SO2(g)'], [1, 'O2(g)']], p: [[2, 'SO3(g)']], what: 'the oxidation of sulfur dioxide' },
    { r: [[2, 'NO(g)'], [1, 'O2(g)']], p: [[2, 'NO2(g)']], what: 'the oxidation of nitrogen monoxide' },
    { r: [[1, 'CaCO3(s)']], p: [[1, 'CaO(s)'], [1, 'CO2(g)']], what: 'the decomposition of calcium carbonate' },
    { r: [[2, 'CO(g)'], [1, 'O2(g)']], p: [[2, 'CO2(g)']], what: 'the oxidation of carbon monoxide' },
    { r: [[4, 'NH3(g)'], [5, 'O2(g)']], p: [[4, 'NO(g)'], [6, 'H2O(g)']], what: 'the oxidation of ammonia' },
  ];
  // a species with its state as math: gSp('H2O(l)') = '\\text{H}_2\\text{O}(l)'
  const gSp = function (s) { const m = /^(.*)\((\w+)\)$/.exec(s); return tf(m[1]) + '(' + m[2] + ')'; };
  const gThermoEq = function (rx) { const s = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + gSp(x[1]); }).join(' + '); }; return tex(s(rx.r) + ' \\to ' + s(rx.p)); };
  const gSigned = function (v, d) { return (v > 0 ? '+' : v < 0 ? '-' : '') + fx(Math.abs(v), d); };

  // ---------- high-school chemistry (H8) and general chemistry I (C1): the calculation lessons ----------
  // atomic masses as the prompts print them
  const gAW = { H: '1.008', C: '12.011', N: '14.007', O: '15.999', Na: '22.990', Mg: '24.305', Al: '26.982', Si: '28.085', P: '30.974', S: '32.06', Cl: '35.45',
    K: '39.098', Ca: '40.078', Ti: '47.867', Fe: '55.845', Cu: '63.546', Zn: '65.38', Ag: '107.87' };
  const gMolecular = ['H2O', 'CO2', 'C6H12O6', 'NH3', 'CH4', 'C2H6O', 'C12H22O11', 'SO2', 'C3H8', 'CH4N2O', 'C2H4O2'];
  const gQ = function (v, d, unit) { return tex(fx(v, d) + '\\ \\text{' + unit + '}'); };
  // a three-figure quantity: gThree(r, 1) is 1.00 to 9.99, gThree(r, 2) is 10.0 to 99.9; returns [value, decimals]
  const gThree = function (r, mag) { const k = r.int(100, 999); return [roundTo(k * Math.pow(10, mag - 3), 3 - mag), Math.max(0, 3 - mag)]; };
  const gSF3 = ' Give your answer to three significant figures.';
  const gName = function (c) { return c[1] + ' (' + tex(tf(c[0])) + ')'; };

  // H8-06 the mole
  G['H8-06'] = function (r) {
    const kind = r.pick(['g->mol', 'mol->g', 'particles', 'molar mass']);
    if (kind === 'molar mass') {
      const c = r.pick(gCompounds.filter(function (x) { return Object.keys(CH().parseFormula(x[0])).every(function (e) { return gAW[e]; }); }));
      const cnt = CH().parseFormula(c[0]), els = Object.keys(cnt);
      const total = els.reduce(function (t, e) { return t + cnt[e] * Number(gAW[e]); }, 0);
      return num({ prompt: 'Calculate the molar mass of ' + gName(c) + ', in g/mol, using ' + els.map(function (e) { return tex('\\text{' + e + '} = ' + gAW[e]); }).join(', ') + '. Give your answer to two decimal places.',
        answer: total, dp: 2, tol: 0.01, unit: 'g/mol',
        hints: ['Count the atoms of each element in one formula unit.', 'Multiply each atomic mass by the number of its atoms, then add.'],
        why: tex(els.map(function (e) { return (cnt[e] > 1 ? cnt[e] + '(' + gAW[e] + ')' : gAW[e]); }).join(' + ') + ' = ' + fx(total, 2)) + ' g/mol.',
        meta: { kind: kind, py: els.map(function (e) { return cnt[e] + '*' + gAW[e]; }).join(' + ') } });
    }
    const c = r.pick(kind === 'particles' ? gCompounds.filter(function (x) { return gMolecular.indexOf(x[0]) >= 0; }) : gCompounds), Mm = mm(c[0]);
    if (kind === 'g->mol') {
      const q = gThree(r, r.pick([1, 2, 3])), n = q[0] / Mm;
      return num({ prompt: 'How many moles are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Moles are grams divided by the molar mass.'],
        why: tex('n = \\dfrac{' + fx(q[0], q[1]) + '\\ \\text{g}}{' + fx(Mm, 3) + '\\ \\text{g/mol}} = ' + tsg(n, 3)) + ' mol.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm } });
    }
    if (kind === 'mol->g') {
      const q = gThree(r, r.pick([0, 1])), g = q[0] * Mm;
      return num({ prompt: 'What is the mass of ' + gQ(q[0], q[1], 'mol') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Grams are moles times the molar mass.'],
        why: tex('m = ' + fx(q[0], q[1]) + '\\ \\text{mol} \\times ' + fx(Mm, 3) + '\\ \\text{g/mol} = ' + tsg(g, 3)) + ' g.',
        meta: { kind: kind, py: q[0] + ' * ' + Mm } });
    }
    const q = gThree(r, r.pick([1, 2])), N = q[0] / Mm * N_AVO;
    return num({ prompt: 'How many molecules are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and ' +
        tex('N_A = 6.022\\times10^{23}\\ \\text{mol}^{-1}') + '.' + gSF3 + ' Type a power of ten as, for example, 1.25e23.',
      answer: N, sf: 3, unit: 'molecules', hints: ['First find the moles: grams divided by the molar mass.', 'Then multiply the moles by the Avogadro constant.'],
      why: tex('n = ' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + ' = ' + tsg(q[0] / Mm, 4) + '\\ \\text{mol}') + ', and ' + tex(tsg(q[0] / Mm, 4) + ' \\times 6.022\\times10^{23} = ' + tsg(N, 3)) + ' molecules.',
      meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * 6.022e23' } });
  };

  // one species of a reaction as text, and the mole ratio between two of them
  const gPickPair = function (r, rx) {
    const a = r.pick(rx.r), others = rx.r.concat(rx.p).filter(function (x) { return x !== a; });
    return [a, r.pick(others)];
  };

  // H8-08 stoichiometry (one reactant given, the others in excess)
  G['H8-08'] = function (r) {
    const kind = r.pick(['mol-mol', 'mass-mass', 'mass needed']);
    const rx = r.pick(gReactions.concat(gDecomp));
    if (kind === 'mol-mol') {
      const pr = gPickPair(r, rx), a = pr[0], b = pr[1], q = gThree(r, r.pick([0, 1])), n = q[0] * b[0] / a[0];
      const isProduct = rx.p.indexOf(b) >= 0;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', how many moles of ' + b[2] + ' ' + (isProduct ? 'form when' : 'react with') + ' ' + gQ(q[0], q[1], 'mol') + ' of ' + a[2] +
          (isProduct ? ' reacts completely?' : '?') + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Read the mole ratio from the coefficients of the balanced equation.', 'The ratio of ' + b[2] + ' to ' + a[2] + ' is ' + b[0] + ' to ' + a[0] + '.'],
        why: tex(fx(q[0], q[1]) + '\\ \\text{mol} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} = ' + tsg(n, 3)) + ' mol of ' + b[2] + '.',
        meta: { kind: kind, py: q[0] + ' * ' + b[0] + ' / ' + a[0] } });
    }
    const a = r.pick(rx.r), b = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]);
    const q = gThree(r, r.pick([1, 2]));
    if (kind === 'mass-mass') {
      const g = q[0] / Ma * b[0] / a[0] * Mb;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', what mass of ' + b[2] + ' forms from ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] +
          (rx.r.length > 1 ? ', with the other reactant in excess' : '') + '? Use ' + gMasses([a, b]) + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Grams of ' + a[2] + ' to moles, then the mole ratio, then moles of ' + b[2] + ' to grams.', 'The mole ratio of ' + b[2] + ' to ' + a[2] + ' is ' + b[0] + ' to ' + a[0] + '.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} \\times ' + fx(Mb, 3) + ' = ' + tsg(g, 3)) + ' g of ' + b[2] + '.',
        meta: { kind: kind, py: q[0] + ' / ' + Ma + ' * ' + b[0] + ' / ' + a[0] + ' * ' + Mb } });
    }
    const g = q[0] / Mb * a[0] / b[0] * Ma;
    return num({ prompt: 'For the reaction ' + gEq(rx) + ', what mass of ' + a[2] + ' is needed to make ' + gQ(q[0], q[1], 'g') + ' of ' + b[2] + '? Use ' + gMasses([a, b]) + '.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Work backward: grams of ' + b[2] + ' to moles, the mole ratio, then moles of ' + a[2] + ' to grams.', 'The mole ratio of ' + a[2] + ' to ' + b[2] + ' is ' + a[0] + ' to ' + b[0] + '.'],
      why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mb, 3) + '} \\times \\dfrac{' + a[0] + '}{' + b[0] + '} \\times ' + fx(Ma, 3) + ' = ' + tsg(g, 3)) + ' g of ' + a[2] + '.',
      meta: { kind: kind, py: q[0] + ' / ' + Mb + ' * ' + a[0] + ' / ' + b[0] + ' * ' + Ma } });
  };

  const gKelvin = ' Convert with ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
  const gGases = [['CO2', 'carbon dioxide'], ['N2', 'nitrogen'], ['O2', 'oxygen'], ['CH4', 'methane'], ['Ar', 'argon'], ['He', 'helium'], ['Ne', 'neon'], ['NH3', 'ammonia']];

  // H8-09 gases
  G['H8-09'] = function (r) {
    const kind = r.pick(['boyle', 'charles', 'ideal', 'combined']);
    if (kind === 'boyle') {
      const P1 = r.step(0.50, 3.00, 0.05), V1 = r.step(1.00, 9.50, 0.25), P2 = r.step(0.40, 4.00, 0.05);
      if (Math.abs(P1 - P2) < 0.2) again();
      const V2 = P1 * V1 / P2;
      return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + gQ(P1, 2, 'atm') + '. The temperature stays constant while the pressure changes to ' + gQ(P2, 2, 'atm') + '. What is the new volume?' + gSF3,
        answer: V2, sf: 3, unit: 'L', hints: ['At constant temperature, pressure times volume stays the same.'],
        why: tex('V_2 = \\dfrac{P_1V_1}{P_2} = \\dfrac{' + fx(P1, 2) + ' \\times ' + fx(V1, 2) + '}{' + fx(P2, 2) + '} = ' + tsg(V2, 3)) + ' L.',
        meta: { kind: kind, py: P1 + ' * ' + V1 + ' / ' + P2 } });
    }
    if (kind === 'charles') {
      const V1 = r.step(1.00, 9.50, 0.25), t1 = r.int(5, 40), t2 = r.int(60, 250), V2 = V1 * (t2 + 273.15) / (t1 + 273.15);
      return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + tex(t1 + '.0\\ ^\\circ\\text{C}') + '. It is heated at constant pressure to ' + tex(t2 + '.0\\ ^\\circ\\text{C}') + '. What is its new volume?' + gKelvin + gSF3,
        answer: V2, sf: 3, unit: 'L', hints: ['At constant pressure, volume is proportional to the temperature in kelvin, not in degrees Celsius.', 'Convert both temperatures to kelvin first.'],
        why: tex('V_2 = V_1\\dfrac{T_2}{T_1} = ' + fx(V1, 2) + ' \\times \\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '} = ' + tsg(V2, 3)) + ' L.',
        meta: { kind: kind, py: V1 + ' * (' + t2 + ' + 273.15) / (' + t1 + ' + 273.15)' } });
    }
    if (kind === 'ideal') {
      const P = r.step(0.80, 2.50, 0.05), V = r.step(1.00, 25.0, 0.5), t = r.int(0, 80), n = P * V / (R_LATM * (t + 273.15));
      return num({ prompt: 'How many moles of gas are in ' + gQ(V, 1, 'L') + ' at ' + gQ(P, 2, 'atm') + ' and ' + tex(t + '.0\\ ^\\circ\\text{C}') + '? Use ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + '.' + gKelvin + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Use the ideal gas law, solved for the amount: $n = PV/(RT)$.', 'The temperature must be in kelvin.'],
        why: tex('n = \\dfrac{PV}{RT} = \\dfrac{' + fx(P, 2) + ' \\times ' + fx(V, 1) + '}{0.08206 \\times ' + fx(t + 273.15, 2) + '} = ' + tsg(n, 3)) + ' mol.',
        meta: { kind: kind, py: 'chem.ideal_gas(P=' + P + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    const P1 = r.step(0.80, 2.00, 0.05), V1 = r.step(1.00, 9.00, 0.25), t1 = r.int(10, 35), V2 = r.step(1.00, 12.0, 0.25), t2 = r.int(50, 200);
    if (Math.abs(V1 - V2) < 0.5) again();
    const P2 = P1 * V1 * (t2 + 273.15) / ((t1 + 273.15) * V2);
    return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + gQ(P1, 2, 'atm') + ' and ' + tex(t1 + '.0\\ ^\\circ\\text{C}') + '. What is its pressure after it is brought to ' + gQ(V2, 2, 'L') + ' and ' +
        tex(t2 + '.0\\ ^\\circ\\text{C}') + '?' + gKelvin + gSF3,
      answer: P2, sf: 3, unit: 'atm', hints: ['For a fixed amount of gas, $PV/T$ stays the same.', 'Use kelvin for both temperatures.'],
      why: tex('P_2 = P_1\\dfrac{V_1}{V_2}\\dfrac{T_2}{T_1} = ' + fx(P1, 2) + ' \\times \\dfrac{' + fx(V1, 2) + '}{' + fx(V2, 2) + '} \\times \\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '} = ' + tsg(P2, 3)) + ' atm.',
      meta: { kind: kind, py: P1 + ' * ' + V1 + ' / ' + V2 + ' * (' + t2 + ' + 273.15) / (' + t1 + ' + 273.15)' } });
  };

  // H8-10 solutions and concentration
  G['H8-10'] = function (r) {
    const kind = r.pick(['molarity', 'dilution', 'stock volume', 'mass']);
    if (kind === 'dilution' || kind === 'stock volume') {
      const c1 = r.pick([1.00, 2.00, 3.00, 6.00, 12.0, 0.500]), V2 = r.pick([100.0, 250.0, 500.0, 1000.0]);
      if (kind === 'dilution') {
        const V1 = r.step(5.0, 50.0, 2.5), c2 = c1 * V1 / V2;
        return num({ prompt: gQ(V1, 1, 'mL') + ' of a ' + gQ(c1, 2, 'M') + ' solution is diluted with water to a total volume of ' + gQ(V2, 1, 'mL') + '. What is the new concentration, in mol/L?' + gSF3,
          answer: c2, sf: 3, unit: 'M', hints: ['Dilution does not change the moles of solute: $M_1V_1 = M_2V_2$.'],
          why: tex('M_2 = \\dfrac{M_1V_1}{V_2} = \\dfrac{' + fx(c1, 2) + ' \\times ' + fx(V1, 1) + '}{' + fx(V2, 1) + '} = ' + tsg(c2, 3)) + ' M.',
          meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', v1=' + V1 + ', v2=' + V2 + ')' } });
      }
      const c2 = r.pick([0.100, 0.250, 0.0500, 0.150, 0.200]);
      if (c2 >= c1) again();
      const V1 = c2 * V2 / c1;
      return num({ prompt: 'What volume of a ' + gQ(c1, 2, 'M') + ' stock solution is needed to prepare ' + gQ(V2, 1, 'mL') + ' of a ' + gQ(c2, 3, 'M') + ' solution?' + gSF3,
        answer: V1, sf: 3, unit: 'mL', hints: ['The moles of solute in the stock you take equal the moles in the final solution: $M_1V_1 = M_2V_2$.'],
        why: tex('V_1 = \\dfrac{M_2V_2}{M_1} = \\dfrac{' + fx(c2, 3) + ' \\times ' + fx(V2, 1) + '}{' + fx(c1, 2) + '} = ' + tsg(V1, 3)) + ' mL.',
        meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', c2=' + c2 + ', v2=' + V2 + ')' } });
    }
    const c = r.pick(gSolutes), Mm = mm(c[0]), V = r.pick([100.0, 250.0, 500.0, 750.0, 1000.0]);
    if (kind === 'molarity') {
      const q = gThree(r, r.pick([1, 2])), M1 = q[0] / Mm / (V / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. What is its concentration in mol/L? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: M1, sf: 3, unit: 'M', hints: ['Molarity is moles of solute per liter of solution.', 'Convert grams to moles and milliliters to liters.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '\\ \\text{L}} = ' + tsg(M1, 3)) + ' M.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' / (' + V + ' / 1000)' } });
    }
    const conc = r.pick([0.100, 0.250, 0.500, 0.150, 0.0500, 1.00]), g = conc * V / 1000 * Mm;
    return num({ prompt: 'What mass of ' + gName(c) + ' is needed to make ' + gQ(V, 1, 'mL') + ' of a ' + gQ(conc, 3, 'M') + ' solution? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Moles needed are the molarity times the volume in liters.', 'Then convert moles to grams with the molar mass.'],
      why: tex(fx(conc, 3) + ' \\times ' + fx(V / 1000, 4) + ' \\times ' + fx(Mm, 3) + ' = ' + tsg(g, 3)) + ' g.',
      meta: { kind: kind, py: conc + ' * ' + V + ' / 1000 * ' + Mm } });
  };

  const gPow = [[1.0, 1], [2.5, 1], [5.0, 1], [1.0, 2], [2.0, 2], [3.2, 2], [4.0, 2], [6.3, 2], [7.5, 2], [1.0, 3], [1.6, 3], [2.5, 3], [5.0, 3], [8.0, 3], [1.0, 4], [3.0, 4], [4.5, 4]];
  const gConc = function (p) { return tex(fx(p[0], 1) + '\\times10^{-' + p[1] + '}\\ \\text{M}'); };

  // H8-11 acids and bases: strong acids and strong bases
  G['H8-11'] = function (r) {
    const kind = r.pick(['pH strong acid', 'pH strong base', 'H from pH', 'OH from pH']);
    if (kind === 'pH strong acid') {
      const p = r.pick(gPow), acid = r.pick([['HCl', 'hydrochloric acid'], ['HNO3', 'nitric acid'], ['HBr', 'hydrobromic acid']]), c = p[0] * Math.pow(10, -p[1]), pH = -Math.log10(c);
      return num({ prompt: 'Find the pH of ' + gConc(p) + ' ' + acid[1] + ' (' + tex(tf(acid[0])) + '), a strong acid. Give your answer to two decimal places.',
        answer: pH, dp: 2, hints: ['A strong acid ionizes completely, so the hydronium ion concentration equals the acid concentration.', '$\\text{pH} = -\\log[\\text{H}_3\\text{O}^+]$.'],
        why: tex('\\text{pH} = -\\log(' + fx(p[0], 1) + '\\times10^{-' + p[1] + '}) = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.pH_strong(c_acid=' + c + ')' } });
    }
    if (kind === 'pH strong base') {
      const p = r.pick(gPow), base = r.pick([['NaOH', 'sodium hydroxide'], ['KOH', 'potassium hydroxide']]), c = p[0] * Math.pow(10, -p[1]), pH = 14 + Math.log10(c);
      return num({ prompt: 'Find the pH of ' + gConc(p) + ' ' + base[1] + ' (' + tex(tf(base[0])) + '), a strong base, at ' + tex('25\\ ^\\circ\\text{C}') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Give your answer to two decimal places.',
        answer: pH, dp: 2, hints: ['A strong base ionizes completely, so the hydroxide ion concentration equals the base concentration.', 'Find the pOH first, then subtract it from 14.00.'],
        why: tex('\\text{pOH} = -\\log(' + fx(p[0], 1) + '\\times10^{-' + p[1] + '}) = ' + fx(-Math.log10(c), 2)) + ', so ' + tex('\\text{pH} = 14.00 - ' + fx(-Math.log10(c), 2) + ' = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.pH_strong(c_base=' + c + ')' } });
    }
    const pH = r.int(120, 1280) / 100;
    if (kind === 'H from pH') {
      const h = Math.pow(10, -pH);
      return num({ prompt: 'A solution has pH ' + fx(pH, 2) + '. Find its hydronium ion concentration in mol/L, to two significant figures. Type a power of ten as, for example, 3.2e-5.',
        answer: h, sf: 2, unit: 'M', hints: ['Undo the logarithm: $[\\text{H}_3\\text{O}^+] = 10^{-\\text{pH}}$.'],
        why: tex('[\\text{H}_3\\text{O}^+] = 10^{-' + fx(pH, 2) + '} = ' + tsg(h, 2)) + ' M. Two decimal places in a pH give two significant figures in the concentration.',
        meta: { kind: kind, py: '10 ** -' + pH } });
    }
    const oh = Math.pow(10, pH - 14);
    return num({ prompt: 'A solution has pH ' + fx(pH, 2) + ' at ' + tex('25\\ ^\\circ\\text{C}') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Find its hydroxide ion concentration in mol/L, to two significant figures. Type a power of ten as, for example, 3.2e-5.',
      answer: oh, sf: 2, unit: 'M', hints: ['Find the pOH first: $\\text{pOH} = 14.00 - \\text{pH}$.', 'Then $[\\text{OH}^-] = 10^{-\\text{pOH}}$.'],
      why: tex('\\text{pOH} = 14.00 - ' + fx(pH, 2) + ' = ' + fx(14 - pH, 2)) + ', so ' + tex('[\\text{OH}^-] = 10^{-' + fx(14 - pH, 2) + '} = ' + tsg(oh, 2)) + ' M.',
      meta: { kind: kind, py: '10 ** (' + pH + ' - 14)' } });
  };

  const gIsoEls = [['Li', 'lithium'], ['B', 'boron'], ['Mg', 'magnesium'], ['Si', 'silicon'], ['Cl', 'chlorine'], ['Cu', 'copper'], ['Br', 'bromine']];
  const gMetals = [['Cu', 'copper'], ['Fe', 'iron'], ['Al', 'aluminum'], ['Ag', 'silver'], ['Zn', 'zinc'], ['Mg', 'magnesium'], ['Ti', 'titanium']];

  // C1-01 atoms, isotopes and the mole
  G['C1-01'] = function (r) {
    const kind = r.pick(['average real', 'average invented', 'atoms', 'element moles', 'mass percent']);
    if (kind === 'average real' || kind === 'average invented') {
      let iso, what;
      if (kind === 'average real') {
        const el = r.pick(gIsoEls);
        iso = CH().isotopes(el[0]).filter(function (x) { return x[2] > 0.0005; }).map(function (x) { return [x[0], roundTo(x[1], 4), roundTo(100 * x[2], 2)]; });
        what = 'Natural ' + el[1] + ' has ' + (iso.length === 2 ? 'two' : 'three') + ' stable isotopes';
      } else {
        const A = r.int(60, 190), a1 = r.int(20, 80) + r.int(0, 99) / 100, d = r.pick([2, 2, 3]);
        iso = [[A, roundTo(A - r.int(40, 90) / 1000, 4), a1], [A + d, roundTo(A + d - r.int(40, 90) / 1000, 4), roundTo(100 - a1, 2)]];
        what = 'A hypothetical element has two isotopes';
      }
      if (Math.abs(iso.reduce(function (t, x) { return t + x[2]; }, 0) - 100) > 0.005) again();
      const avg = iso.reduce(function (t, x) { return t + x[1] * x[2] / 100; }, 0);
      return num({ prompt: what + ': ' + iso.map(function (x) { return 'mass ' + fx(x[1], 4) + ' u, abundance ' + fx(x[2], 2) + '%'; }).join('; ') + '. Find the average atomic mass in u, to two decimal places.',
        answer: avg, dp: 2, tol: 0.006, unit: 'u', hints: ['The average is weighted: each isotope counts in proportion to its abundance.', 'Multiply each mass by its abundance as a fraction, then add.'],
        why: tex(iso.map(function (x) { return '(' + fx(x[1], 4) + ')(' + fx(x[2] / 100, 4) + ')'; }).join(' + ') + ' = ' + fx(avg, 2)) + ' u.',
        meta: { kind: kind, py: iso.map(function (x) { return x[1] + ' * ' + x[2] + ' / 100'; }).join(' + ') } });
    }
    if (kind === 'atoms') {
      const el = r.pick(gMetals), q = gThree(r, r.pick([0, 1, 2])), N = q[0] / Number(gAW[el[0]]) * N_AVO;
      return num({ prompt: 'How many atoms are in ' + gQ(q[0], q[1], 'g') + ' of ' + el[1] + '? Use an atomic mass of ' + gAW[el[0]] + ' g/mol and ' + tex('N_A = 6.022\\times10^{23}\\ \\text{mol}^{-1}') + '.' + gSF3 + ' Type a power of ten as, for example, 1.25e23.',
        answer: N, sf: 3, unit: 'atoms', hints: ['Grams to moles with the atomic mass, then moles to atoms with the Avogadro constant.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + gAW[el[0]] + '} \\times 6.022\\times10^{23} = ' + tsg(N, 3)) + ' atoms.',
        meta: { kind: kind, py: q[0] + ' / ' + gAW[el[0]] + ' * 6.022e23' } });
    }
    const c = r.pick(gCompounds.filter(function (x) { return Object.keys(CH().parseFormula(x[0])).every(function (e) { return gAW[e]; }) && Object.keys(CH().parseFormula(x[0])).length > 1; }));
    const cnt = CH().parseFormula(c[0]), el = r.pick(Object.keys(cnt)), Mm = mm(c[0]);
    const elName = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Mg: 'magnesium', Al: 'aluminum', Si: 'silicon', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', K: 'potassium', Ca: 'calcium', Fe: 'iron', Cu: 'copper', Ag: 'silver' }[el];
    if (kind === 'element moles') {
      const q = gThree(r, r.pick([1, 2])), n = q[0] / Mm * cnt[el];
      return num({ prompt: 'How many moles of ' + elName + ' atoms are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Find the moles of the compound first.', 'Each formula unit holds ' + cnt[el] + ' ' + elName + ' atom' + (cnt[el] > 1 ? 's' : '') + '.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mm, 3) + '} \\times ' + cnt[el] + ' = ' + tsg(n, 3)) + ' mol of ' + elName + ' atoms.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * ' + cnt[el] } });
    }
    const pctv = 100 * cnt[el] * Number(gAW[el]) / Mm;
    return num({ prompt: 'Find the percent by mass of ' + elName + ' in ' + gName(c) + '. Use an atomic mass of ' + gAW[el] + ' g/mol for ' + elName + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' for the compound.' + gSF3,
      answer: pctv, sf: 3, unit: '%', hints: ['Mass percent is the mass of the element in one mole of the compound, divided by the molar mass, times 100.', 'One formula unit holds ' + cnt[el] + ' ' + elName + ' atom' + (cnt[el] > 1 ? 's' : '') + '.'],
      why: tex('\\dfrac{' + cnt[el] + ' \\times ' + gAW[el] + '}{' + fx(Mm, 3) + '} \\times 100 = ' + tsg(pctv, 3) + '\\%') + '.',
      meta: { kind: kind, py: '100 * ' + cnt[el] + ' * ' + gAW[el] + ' / ' + Mm } });
  };

  // C1-02 stoichiometry and limiting reagents
  G['C1-02'] = function (r) {
    const kind = r.pick(['limiting', 'percent yield', 'excess left']);
    if (kind === 'percent yield') {
      const rx = r.pick(gReactions.concat(gDecomp)), a = r.pick(rx.r), b = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]);
      const q = gThree(r, r.pick([1, 2])), theo = q[0] / Ma * b[0] / a[0] * Mb, actual = Number(sg(theo * r.int(55, 95) / 100, 3)), y = 100 * actual / theo;
      return num({ prompt: 'In the reaction ' + gEq(rx) + ', ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] + (rx.r.length > 1 ? ' reacts with the other reactant in excess' : ' reacts') + ' and ' + tex(sg(actual, 3) + '\\ \\text{g}') +
          ' of ' + b[2] + ' is collected. Find the percent yield. Use ' + gMasses([a, b]) + '.' + gSF3,
        answer: y, sf: 3, unit: '%', hints: ['Find the theoretical yield of ' + b[2] + ' from the mass of ' + a[2] + '.', 'Percent yield is the actual yield divided by the theoretical yield, times 100.'],
        why: 'Theoretical yield: ' + tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} \\times ' + fx(Mb, 3) + ' = ' + tsg(theo, 4) + '\\ \\text{g}') + '. Percent yield: ' +
          tex('\\dfrac{' + sg(actual, 3) + '}{' + tsg(theo, 4) + '} \\times 100 = ' + tsg(y, 3) + '\\%') + '.',
        meta: { kind: kind, py: '100 * ' + actual + ' / (' + q[0] + ' / ' + Ma + ' * ' + b[0] + ' / ' + a[0] + ' * ' + Mb + ')' } });
    }
    const rx = r.pick(gReactions), a = rx.r[0], b = rx.r[1], p = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]), Mp = mm(p[1]);
    const qa = gThree(r, r.pick([1, 2])), xa = qa[0] / Ma / a[0];
    // the second reactant between 0.45 and 2.2 times the stoichiometric amount, and never within 8% of it
    const f = r.pick([0.45, 0.6, 0.75, 0.88, 1.15, 1.3, 1.6, 2.2]), mb = Number(sg(xa * f * b[0] * Mb, 3)), xb = mb / Mb / b[0];
    if (Math.abs(xa / xb - 1) < 0.06) again();
    const lim = xa < xb ? a : b, ex = xa < xb ? b : a, x = Math.min(xa, xb);
    const given = gQ(qa[0], qa[1], 'g') + ' of ' + a[2] + ' and ' + tex(sg(mb, 3) + '\\ \\text{g}') + ' of ' + b[2];
    if (kind === 'limiting') {
      const g = x * p[0] * Mp;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', ' + given + ' are mixed and react until one runs out. What mass of ' + p[2] + ' can form? Use ' + gMasses([a, b, p]) + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Convert each reactant to moles and divide by its coefficient: the smaller result marks the limiting reactant.', 'Use the limiting reactant alone to find the mass of ' + p[2] + '.'],
        why: 'Moles divided by coefficient: ' + a[2] + ' ' + tex(tsg(xa, 4)) + ', ' + b[2] + ' ' + tex(tsg(xb, 4)) + ', so ' + lim[2] + ' is limiting. Then ' + tex(tsg(x, 4) + ' \\times ' + p[0] + ' \\times ' + fx(Mp, 3) + ' = ' + tsg(g, 3)) + ' g of ' + p[2] + '.',
        meta: { kind: kind, py: 'min(' + qa[0] + ' / ' + Ma + ' / ' + a[0] + ', ' + mb + ' / ' + Mb + ' / ' + b[0] + ') * ' + p[0] + ' * ' + Mp } });
    }
    const start = ex === a ? qa[0] : mb, Mex = ex === a ? Ma : Mb, left = start - x * ex[0] * Mex;
    if (left < 0.15 * start) again();
    return num({ prompt: 'For the reaction ' + gEq(rx) + ', ' + given + ' are mixed and react until one runs out. What mass of the reactant in excess is left over? Use ' + gMasses([a, b]) + '.' + gSF3,
      answer: left, sf: 3, unit: 'g', hints: ['Find the limiting reactant first: moles divided by coefficient, the smaller one.', 'Work out how much of the other reactant the limiting one uses up, and subtract that from what you started with.'],
      why: 'Moles divided by coefficient: ' + a[2] + ' ' + tex(tsg(xa, 4)) + ', ' + b[2] + ' ' + tex(tsg(xb, 4)) + ', so ' + lim[2] + ' is limiting and ' + ex[2] + ' is in excess. It uses ' +
        tex(tsg(x, 4) + ' \\times ' + ex[0] + ' \\times ' + fx(Mex, 3) + ' = ' + tsg(x * ex[0] * Mex, 4) + '\\ \\text{g}') + ' of ' + ex[2] + ', leaving ' + tex(sg(start, 3) + ' - ' + tsg(x * ex[0] * Mex, 4) + ' = ' + tsg(left, 3)) + ' g.',
      meta: { kind: kind, py: '(lambda xa, xb: ' + (ex === a ? qa[0] + ' - min(xa, xb) * ' + a[0] + ' * ' + Ma : mb + ' - min(xa, xb) * ' + b[0] + ' * ' + Mb) + ')(' + qa[0] + ' / ' + Ma + ' / ' + a[0] + ', ' + mb + ' / ' + Mb + ' / ' + b[0] + ')' } });
  };

  const gAcidBase = [['HCl', 'hydrochloric acid', 1], ['HNO3', 'nitric acid', 1], ['H2SO4', 'sulfuric acid', 2]];
  // precipitations: [limiting solute, its name, moles of precipitate per mole of it, precipitate, its name, the other solution]
  const gPrecip = [['AgNO3', 'silver nitrate', 1, 'AgCl', 'silver chloride', 'sodium chloride'], ['BaCl2', 'barium chloride', 1, 'BaSO4', 'barium sulfate', 'sodium sulfate'],
    ['Pb(NO3)2', 'lead(II) nitrate', 1, 'PbI2', 'lead(II) iodide', 'potassium iodide'], ['CaCl2', 'calcium chloride', 1, 'CaCO3', 'calcium carbonate', 'sodium carbonate'],
    ['AgNO3', 'silver nitrate', 0.5, 'Ag2CrO4', 'silver chromate', 'potassium chromate']];
  // salts and the ion a problem asks about: [formula, name, ion, ions per formula unit]
  const gIons = [['CaCl2', 'calcium chloride', 'Cl^-', 2], ['Na2SO4', 'sodium sulfate', 'Na^+', 2], ['K3PO4', 'potassium phosphate', 'K^+', 3], ['Al(NO3)3', 'aluminum nitrate', 'NO3^-', 3],
    ['MgCl2', 'magnesium chloride', 'Cl^-', 2], ['Na2CO3', 'sodium carbonate', 'Na^+', 2], ['Fe2(SO4)3', 'iron(III) sulfate', 'SO4^2-', 3]];

  // C1-03 reactions in aqueous solution
  G['C1-03'] = function (r) {
    const kind = r.pick(['titration volume', 'precipitate', 'ion concentration', 'water to add']);
    if (kind === 'titration volume') {
      const ac = r.pick(gAcidBase), base = r.pick([['NaOH', 'sodium hydroxide'], ['KOH', 'potassium hydroxide']]);
      const ca = r.pick([0.100, 0.125, 0.150, 0.200, 0.250, 0.0500]), Va = r.pick([10.00, 20.00, 25.00, 50.00]), cb = r.pick([0.100, 0.125, 0.150, 0.200, 0.250]);
      const Vb = ac[2] * ca * Va / cb;
      return num({ prompt: 'What volume of ' + gQ(cb, 3, 'M') + ' ' + base[1] + ' (' + tex(tf(base[0])) + ') neutralizes ' + gQ(Va, 2, 'mL') + ' of ' + gQ(ca, 3, 'M') + ' ' + ac[1] + ' (' + tex(tf(ac[0])) + ') completely?' + gSF3,
        answer: Vb, sf: 3, unit: 'mL', hints: ['Find the moles of acid, then the moles of hydroxide needed.', 'One mole of ' + ac[1] + ' needs ' + ac[2] + ' mole' + (ac[2] > 1 ? 's' : '') + ' of hydroxide.'],
        why: tex('V = \\dfrac{' + ac[2] + ' \\times ' + fx(ca, 3) + ' \\times ' + fx(Va, 2) + '}{' + fx(cb, 3) + '} = ' + tsg(Vb, 3)) + ' mL.',
        meta: { kind: kind, py: 'chem.equivalence_volume(' + ca + ', ' + Va + ', ' + cb + ', protons=' + ac[2] + ')' } });
    }
    if (kind === 'precipitate') {
      const pp = r.pick(gPrecip), c = r.pick([0.100, 0.150, 0.200, 0.250, 0.500]), V = r.pick([20.0, 25.0, 40.0, 50.0, 75.0, 100.0]), Mp = mm(pp[3]), g = c * V / 1000 * pp[2] * Mp;
      return num({ prompt: gQ(V, 1, 'mL') + ' of ' + gQ(c, 3, 'M') + ' ' + pp[1] + ' (' + tex(tf(pp[0])) + ') is mixed with an excess of ' + pp[5] + ' solution. What mass of ' + pp[4] + ' (' + tex(tf(pp[3])) +
          ') precipitates? Use ' + tex('M(' + tf(pp[3]) + ') = ' + fx(Mp, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Moles of ' + pp[1] + ' are its molarity times its volume in liters.', (pp[2] === 1 ? 'Each mole of ' + pp[1] + ' gives one mole of ' + pp[4] + '.' : 'Two moles of ' + pp[1] + ' give one mole of ' + pp[4] + '.')],
        why: tex(fx(c, 3) + ' \\times ' + fx(V / 1000, 4) + (pp[2] === 1 ? '' : ' \\times \\tfrac{1}{2}') + ' \\times ' + fx(Mp, 3) + ' = ' + tsg(g, 3)) + ' g of ' + pp[4] + '.',
        meta: { kind: kind, py: c + ' * ' + V + ' / 1000 * ' + pp[2] + ' * ' + Mp } });
    }
    if (kind === 'ion concentration') {
      const s = r.pick(gIons), Mm = mm(s[0]), q = gThree(r, r.pick([0, 1])), V = r.pick([100.0, 250.0, 500.0]), conc = q[0] / Mm * s[3] / (V / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + s[1] + ' (' + tex(tf(s[0])) + ') is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Find the concentration of ' + tex(tf(s[2])) + ' ions in mol/L. Use ' +
          tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and assume the salt dissociates completely.' + gSF3,
        answer: conc, sf: 3, unit: 'M', hints: ['Find the molarity of the salt first.', 'Each formula unit releases ' + s[3] + ' of these ions.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '} \\times ' + s[3] + ' = ' + tsg(conc, 3)) + ' M.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * ' + s[3] + ' / (' + V + ' / 1000)' } });
    }
    const c1 = r.pick([1.00, 2.00, 0.500, 0.250, 6.00]), V1 = r.pick([10.0, 20.0, 25.0, 50.0]), c2 = r.pick([0.100, 0.0500, 0.0250, 0.200, 0.125]);
    if (c2 >= c1 * 0.8) again();
    const w = c1 * V1 / c2 - V1;
    return num({ prompt: 'How much water must be added to ' + gQ(V1, 1, 'mL') + ' of a ' + gQ(c1, 3, 'M') + ' solution to bring its concentration down to ' + gQ(c2, 4, 'M') + '? Assume the volumes add.' + gSF3,
      answer: w, sf: 3, unit: 'mL', hints: ['Find the final volume from $M_1V_1 = M_2V_2$.', 'The water to add is the final volume minus the volume you started with.'],
      why: tex('V_2 = \\dfrac{' + fx(c1, 3) + ' \\times ' + fx(V1, 1) + '}{' + fx(c2, 4) + '} = ' + tsg(c1 * V1 / c2, 4) + '\\ \\text{mL}') + ', so the water added is ' + tex(tsg(c1 * V1 / c2, 4) + ' - ' + fx(V1, 1) + ' = ' + tsg(w, 3)) + ' mL.',
      meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', v1=' + V1 + ', c2=' + c2 + ') - ' + V1 } });
  };

  // gases that a decomposition gives off: [reaction, the gas, moles of gas per mole of reactant]
  const gGasFrom = [[gDecomp[0], 'CO2', 'carbon dioxide', 1], [gDecomp[1], 'O2', 'oxygen', 1.5], [gDecomp[2], 'CO2', 'carbon dioxide', 0.5]];

  // C1-04 gases
  G['C1-04'] = function (r) {
    const kind = r.pick(['pressure', 'molar mass from density', 'partial pressure', 'gas from a solid', 'mass of gas']);
    const t = r.int(5, 95), T = t + 273.15, tT = tex(t + '.0\\ ^\\circ\\text{C}'), useR = ' Use ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + ' and ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
    if (kind === 'pressure') {
      const n = gThree(r, r.pick([0, 1])), V = r.step(2.0, 30.0, 0.5), P = n[0] * R_LATM * T / V;
      return num({ prompt: 'Find the pressure, in atm, of ' + gQ(n[0], n[1], 'mol') + ' of an ideal gas in a ' + gQ(V, 1, 'L') + ' container at ' + tT + '.' + useR + gSF3,
        answer: P, sf: 3, unit: 'atm', hints: ['Solve the ideal gas law for pressure: $P = nRT/V$.'],
        why: tex('P = \\dfrac{' + fx(n[0], n[1]) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(V, 1) + '} = ' + tsg(P, 3)) + ' atm.',
        meta: { kind: kind, py: 'chem.ideal_gas(n=' + n[0] + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    if (kind === 'molar mass from density') {
      const d = r.step(0.60, 4.50, 0.01), P = r.step(0.80, 1.50, 0.01), Mg = d * R_LATM * T / P;
      return num({ prompt: 'An unknown gas has a density of ' + gQ(d, 2, 'g/L') + ' at ' + tT + ' and ' + gQ(P, 2, 'atm') + '. Find its molar mass in g/mol.' + useR + gSF3,
        answer: Mg, sf: 3, unit: 'g/mol', hints: ['Write the moles in the ideal gas law as mass over molar mass.', '$M = dRT/P$, with the density $d$ in g/L.'],
        why: tex('M = \\dfrac{dRT}{P} = \\dfrac{' + fx(d, 2) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(P, 2) + '} = ' + tsg(Mg, 3)) + ' g/mol.',
        meta: { kind: kind, py: d + ' * 0.08206 * (' + t + ' + 273.15) / ' + P } });
    }
    if (kind === 'partial pressure') {
      const gs = r.shuffle(gGases).slice(0, 3), ns = gs.map(function () { return r.int(10, 95) / 100; }), Pt = r.step(0.90, 5.00, 0.05), k = r.int(0, 2), tot = ns[0] + ns[1] + ns[2], Pp = ns[k] / tot * Pt;
      return num({ prompt: 'A mixture of ' + gs.map(function (g, i) { return gQ(ns[i], 2, 'mol') + ' of ' + g[1]; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' has a total pressure of ' + gQ(Pt, 2, 'atm') +
          '. Find the partial pressure of the ' + gs[k][1] + ', in atm.' + gSF3,
        answer: Pp, sf: 3, unit: 'atm', hints: ['Each gas contributes pressure in proportion to its mole fraction.', 'Partial pressure is the mole fraction times the total pressure.'],
        why: tex('P = \\dfrac{' + fx(ns[k], 2) + '}{' + fx(tot, 2) + '} \\times ' + fx(Pt, 2) + ' = ' + tsg(Pp, 3)) + ' atm.',
        meta: { kind: kind, py: ns[k] + ' / (' + ns.join(' + ') + ') * ' + Pt } });
    }
    if (kind === 'gas from a solid') {
      const gf = r.pick(gGasFrom), rx = gf[0], a = rx.r[0], Ma = mm(a[1]), q = gThree(r, r.pick([0, 1])), P = r.step(0.90, 1.20, 0.01), V = q[0] / Ma * gf[3] * R_LATM * T / P;
      return num({ prompt: 'When heated, ' + a[2] + ' decomposes: ' + gEq(rx) + '. What volume of ' + gf[2] + ', measured at ' + tT + ' and ' + gQ(P, 2, 'atm') + ', forms from ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] + '? Use ' +
          tex('M(' + tf(a[1]) + ') = ' + fx(Ma, 3) + '\\ \\text{g/mol}') + ', ' + useR.replace(/^ Use /, '') + gSF3,
        answer: V, sf: 3, unit: 'L', hints: ['Find the moles of ' + a[2] + ', then the moles of ' + gf[2] + ' from the equation.', 'Then use $V = nRT/P$.'],
        why: tex('n = \\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times ' + (gf[3] === 1 ? '1' : gf[3] === 1.5 ? '\\tfrac{3}{2}' : '\\tfrac{1}{2}') + ' = ' + tsg(q[0] / Ma * gf[3], 4) + '\\ \\text{mol}') + ', and ' +
          tex('V = \\dfrac{' + tsg(q[0] / Ma * gf[3], 4) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(P, 2) + '} = ' + tsg(V, 3)) + ' L.',
        meta: { kind: kind, py: 'chem.ideal_gas(n=' + q[0] + ' / ' + Ma + ' * ' + gf[3] + ', P=' + P + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    const g = r.pick(gGases), Mg = mm(g[0]), V = r.step(1.0, 40.0, 0.5), P = r.step(0.80, 3.00, 0.05), mass = P * V / (R_LATM * T) * Mg;
    return num({ prompt: 'What mass of ' + g[1] + ' (' + tex(tf(g[0])) + ') fills a ' + gQ(V, 1, 'L') + ' container at ' + tT + ' and ' + gQ(P, 2, 'atm') + '? Use ' + tex('M = ' + fx(Mg, 3) + '\\ \\text{g/mol}') + ', ' + useR.replace(/^ Use /, '') + gSF3,
      answer: mass, sf: 3, unit: 'g', hints: ['Find the moles from $n = PV/(RT)$.', 'Then multiply by the molar mass.'],
      why: tex('m = \\dfrac{' + fx(P, 2) + ' \\times ' + fx(V, 1) + '}{0.08206 \\times ' + fx(T, 2) + '} \\times ' + fx(Mg, 3) + ' = ' + tsg(mass, 3)) + ' g.',
      meta: { kind: kind, py: 'chem.ideal_gas(P=' + P + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206) * ' + Mg } });
  };

  // fuels: [name, formula, molar mass printed, enthalpy of combustion in kJ/mol as tables give it]
  const gFuels = [['methane', 'CH4', -890.3], ['propane', 'C3H8', -2220], ['ethanol', 'C2H6O', -1367], ['octane', 'C8H18', -5471], ['hydrogen', 'H2', -285.8], ['butane', 'C4H10', -2877]];

  // C1-05 thermochemistry
  G['C1-05'] = function (r) {
    const kind = r.pick(['heat', 'specific heat', 'formation', 'fuel']);
    if (kind === 'heat') {
      const m = r.int(25, 500), t1 = r.int(15, 30) + r.int(0, 9) / 10, t2 = t1 + r.int(8, 65) + r.int(0, 9) / 10, q = m * 4.184 * (t2 - t1) / 1000;
      return num({ prompt: 'How much heat, in kJ, does ' + tex(m + '.0\\ \\text{g}') + ' of water absorb when it warms from ' + tex(fx(t1, 1) + '\\ ^\\circ\\text{C}') + ' to ' + tex(fx(t2, 1) + '\\ ^\\circ\\text{C}') +
          '? Use a specific heat of ' + tex('4.184\\ \\text{J/(g·}^\\circ\\text{C)}') + '.' + gSF3,
        answer: q, sf: 3, unit: 'kJ', hints: ['$q = mc\\,\\Delta T$.', 'The result comes out in joules: divide by 1000 for kilojoules.'],
        why: tex('q = ' + m + '.0 \\times 4.184 \\times (' + fx(t2, 1) + ' - ' + fx(t1, 1) + ') = ' + tsg(q * 1000, 4) + '\\ \\text{J} = ' + tsg(q, 3)) + ' kJ.',
        meta: { kind: kind, py: 'chem.heat(' + m + ', 4.184, ' + fx(t2, 1) + ' - ' + fx(t1, 1) + ') / 1000' } });
    }
    if (kind === 'specific heat') {
      const cm = r.pick([0.129, 0.235, 0.385, 0.449, 0.897, 0.523, 0.140]), m = r.int(40, 150), mw = r.pick([100, 125, 150, 200]), th = r.int(85, 100), tc = r.int(18, 25);
      const tf0 = (m * cm * th + mw * 4.184 * tc) / (m * cm + mw * 4.184), tfin = roundTo(tf0, 2);
      if (tfin - tc < 1.2) again();
      const c = mw * 4.184 * (tfin - tc) / (m * (th - tfin));
      return num({ prompt: 'A ' + tex(m + '.0\\ \\text{g}') + ' piece of metal at ' + tex(th + '.0\\ ^\\circ\\text{C}') + ' is dropped into ' + tex(mw + '.0\\ \\text{g}') + ' of water at ' + tex(tc + '.00\\ ^\\circ\\text{C}') +
          ' in an insulated cup. The final temperature is ' + tex(fx(tfin, 2) + '\\ ^\\circ\\text{C}') + '. Find the specific heat of the metal in J/(g·°C). Use ' + tex('4.184\\ \\text{J/(g·}^\\circ\\text{C)}') + ' for water and assume no heat is lost.' + gSF3,
        answer: c, sf: 3, unit: 'J/(g·°C)', hints: ['The heat the metal loses equals the heat the water gains.', 'Set $m_\\text{metal}c_\\text{metal}(T_\\text{hot} - T_f) = m_\\text{water}(4.184)(T_f - T_\\text{cold})$ and solve for the specific heat of the metal.'],
        why: 'Heat gained by the water: ' + tex(mw + '.0 \\times 4.184 \\times (' + fx(tfin, 2) + ' - ' + tc + '.00) = ' + tsg(mw * 4.184 * (tfin - tc), 4) + '\\ \\text{J}') + '. The metal lost the same, so ' +
          tex('c = \\dfrac{' + tsg(mw * 4.184 * (tfin - tc), 4) + '}{' + m + '.0 \\times (' + th + '.0 - ' + fx(tfin, 2) + ')} = ' + tsg(c, 3)) + ' J/(g·°C).',
        meta: { kind: kind, py: mw + ' * 4.184 * (' + fx(tfin, 2) + ' - ' + tc + ') / (' + m + ' * (' + th + ' - ' + fx(tfin, 2) + '))' } });
    }
    if (kind === 'formation') {
      const rx = r.pick(gThermo), sp = rx.r.concat(rx.p).filter(function (x) { return gHf[x[1]] !== 0; });
      const sum = function (xs) { return xs.reduce(function (t, x) { return t + x[0] * gHf[x[1]]; }, 0); }, dH = sum(rx.p) - sum(rx.r);
      const term = function (xs) { return xs.filter(function (x) { return gHf[x[1]] !== 0; }).map(function (x) { return (x[0] > 1 ? x[0] : '') + '(' + gSigned(gHf[x[1]], 1) + ')'; }).join(' + ') || '0'; };
      return num({ prompt: 'Find the standard enthalpy change, in kJ, of ' + rx.what + ' as written: ' + gThermoEq(rx) + '. Use these standard enthalpies of formation in kJ/mol: ' +
          sp.map(function (x) { return tex(gSp(x[1]) + '\\ ' + gSigned(gHf[x[1]], 1)); }).join('; ') + '. Elements in their standard states are zero. Give your answer to one decimal place.',
        answer: dH, dp: 1, unit: 'kJ', hints: ['Add the enthalpies of formation of the products, each times its coefficient, and subtract the same sum for the reactants.', 'An element in its standard state contributes zero.'],
        why: tex('\\Delta H^\\circ = [' + term(rx.p) + '] - [' + term(rx.r) + '] = ' + gSigned(dH, 1)) + ' kJ.',
        meta: { kind: kind, py: '(' + rx.p.map(function (x) { return x[0] + ' * ' + gHf[x[1]]; }).join(' + ') + ') - (' + rx.r.map(function (x) { return x[0] + ' * ' + gHf[x[1]]; }).join(' + ') + ')' } });
    }
    const fuel = r.pick(gFuels), Mf = mm(fuel[1]), q = gThree(r, r.pick([0, 1, 2])), heatOut = q[0] / Mf * Math.abs(fuel[2]);
    return num({ prompt: 'Burning ' + fuel[0] + ' (' + tex(tf(fuel[1])) + ') releases ' + tex(fmtInt(Math.abs(fuel[2])) + '\\ \\text{kJ}') + ' per mole. How much heat, in kJ, is released when ' + gQ(q[0], q[1], 'g') + ' of ' + fuel[0] +
        ' burns? Use ' + tex('M = ' + fx(Mf, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
      answer: heatOut, sf: 3, unit: 'kJ', hints: ['Convert the mass of fuel to moles.', 'Multiply the moles by the heat released per mole.'],
      why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mf, 3) + '} \\times ' + fmtInt(Math.abs(fuel[2])) + ' = ' + tsg(heatOut, 3)) + ' kJ released.',
      meta: { kind: kind, py: q[0] + ' / ' + Mf + ' * ' + Math.abs(fuel[2]) } });
  };
  // a value as tables print it: 890.3 stays 890.3, 2220 stays 2220
  function fmtInt(v) { return String(v); }

  // ---------- general chemistry II (C2): colligative properties, kinetics, equilibrium ----------
  const gSF2 = ' Give your answer to two significant figures.';
  const gDP2 = ' Give your answer to two decimal places.';
  // "Type a power of ten as ..." when the answer needs one
  const gSci = function (v, n) {
    if (!/e/.test(sg(v, n))) return '';
    return Math.abs(v) >= 1 ? ' Type a large number in full or with a power of ten, for example 5.2e4.' : ' Type a power of ten as, for example, 4.2e-3.';
  };
  const gCap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  // a value with as few figures as show it exactly, two or three: 0.45, 0.0384, 1.8\times10^{-2}
  const gMin = function (x) { return Number(x.toPrecision(2)) === Number(x.toPrecision(3)) ? tsg(x, 2) : tsg(x, 3); };
  // a number read from a mantissa and a power of ten, without floating-point crumbs: gE(462, -5) is 0.00462
  const gE = function (k, e) { return Number(k + 'e' + e); };
  // Where a shortcut and the exact route give slightly different numbers, a draw is kept only when both, rounded as
  // the prompt asks, are graded right against the key.
  const gBothDp = function (keyValue, other, dp, tol) { return Math.abs(Number(fx(other, dp)) - roundTo(keyValue, dp + 2)) <= 0.95 * tol; };
  const gBothSf = function (keyValue, other, n, rel) { const k = Number(key(keyValue, n)); return Math.abs(Number(sg(other, n)) - k) <= 0.95 * rel * Math.abs(k); };

  // solutes for colligative problems: [formula, name, i] with i = 1 for molecules that stay whole and the number of ions for salts taken as fully dissociated
  const gColl = [['C6H12O6', 'glucose', 1], ['C12H22O11', 'sucrose', 1], ['CH4N2O', 'urea', 1], ['C2H6O2', 'ethylene glycol', 1], ['C3H8O3', 'glycerol', 1],
    ['NaCl', 'sodium chloride', 2], ['KCl', 'potassium chloride', 2], ['CaCl2', 'calcium chloride', 3], ['MgCl2', 'magnesium chloride', 3], ['K2SO4', 'potassium sulfate', 3]];
  // solvents with the freezing-point constants general chemistry tables give, in °C/m
  const gSolvents = [['water', 1.86], ['benzene', 5.12], ['chloroform', 4.68], ['nitrobenzene', 7.00]];
  const gDeg = function (s) { return tex(s + '\\ ^\\circ\\text{C}'); };

  // C2-01 colligative properties
  G['C2-01'] = function (r) {
    const kind = r.pick(['freezing depression', 'boiling point', 'molar mass from freezing', 'osmotic pressure', 'molar mass from osmotic pressure', 'vapor pressure']);
    if (kind === 'freezing depression' || kind === 'boiling point') {
      const c = r.pick(gColl), Mm = mm(c[0]), q = gThree(r, r.pick([1, 2])), w = r.pick([100.0, 150.0, 200.0, 250.0, 500.0, 750.0, 1000.0]);
      const molal = q[0] / Mm / (w / 1000);
      const ions = c[2] > 1 ? ' Assume the salt dissociates completely.' : ' ' + gCap(c[1]) + ' does not dissociate in water.';
      const iHint = c[2] > 1 ? 'One formula unit of ' + c[1] + ' gives ' + ['', '', 'two', 'three'][c[2]] + ' ions, so $i = ' + c[2] + '$.' : 'A molecule that stays whole in solution has $i = 1$.';
      const mLine = tex('m = \\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(w / 1000, 4) + '\\ \\text{kg}} = ' + tsg(molal, 4) + '\\ m');
      const given = gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in ' + gQ(w, 1, 'g') + ' of water.';
      if (kind === 'freezing depression') {
        const dT = c[2] * 1.86 * molal;
        if (dT < 0.3 || dT > 12) again();
        return num({ prompt: given + ' Find the freezing-point depression ' + tex('\\Delta T_f') + ', a positive number in °C. Use ' + tex('K_f = 1.86\\ ^\\circ\\text{C}/m') + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + ions + gSF3,
          answer: dT, sf: 3, unit: '°C', hints: ['Molality is moles of solute per kilogram of solvent.', iHint, '$\\Delta T_f = i K_f m$.'],
          why: mLine + ', and ' + tex('\\Delta T_f = ' + c[2] + ' \\times 1.86 \\times ' + tsg(molal, 4) + ' = ' + tsg(dT, 3)) + ' °C.',
          meta: { kind: kind, py: 'chem.freezing_point_depression(1.86, ' + q[0] + ' / ' + Mm + ' / (' + w + ' / 1000), i=' + c[2] + ')' } });
      }
      const dTb = c[2] * 0.512 * molal;
      if (dTb < 0.10 || dTb > 5) again();
      return num({ prompt: given + ' Find the boiling point of the solution at 1 atm, in °C. Pure water boils at ' + gDeg('100.00') + '. Use ' + tex('K_b = 0.512\\ ^\\circ\\text{C}/m') + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + ions + gDP2,
        answer: 100 + dTb, dp: 2, unit: '°C', hints: ['Molality is moles of solute per kilogram of solvent.', iHint, '$\\Delta T_b = i K_b m$, and the boiling point rises by that much.'],
        why: mLine + ', and ' + tex('\\Delta T_b = ' + c[2] + ' \\times 0.512 \\times ' + tsg(molal, 4) + ' = ' + tsg(dTb, 3)) + ' °C, so the solution boils at ' + tex('100.00 + ' + fx(dTb, 2) + ' = ' + fx(100 + dTb, 2)) + ' °C.',
        meta: { kind: kind, py: '100 + chem.boiling_point_elevation(0.512, ' + q[0] + ' / ' + Mm + ' / (' + w + ' / 1000), i=' + c[2] + ')' } });
    }
    if (kind === 'molar mass from freezing') {
      const sv = r.pick(gSolvents), Mt = r.int(60, 350), q = gThree(r, 1), ws = r.pick([50.0, 75.0, 100.0, 125.0, 150.0, 200.0]);
      const dT = roundTo(sv[1] * (q[0] / Mt) / (ws / 1000), 2);
      if (dT < 1 || dT > 15) again();
      const molal = dT / sv[1], Mfound = q[0] / (molal * ws / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of an unknown compound that does not dissociate is dissolved in ' + gQ(ws, 1, 'g') + ' of ' + sv[0] + '. The solution freezes ' + gDeg(fx(dT, 2)) + ' below pure ' + sv[0] +
          '. Find the molar mass of the compound in g/mol. Use ' + tex('K_f = ' + fx(sv[1], 2) + '\\ ^\\circ\\text{C}/m') + ' for ' + sv[0] + '.' + gSF3,
        answer: Mfound, sf: 3, unit: 'g/mol', hints: ['Find the molality from $\\Delta T_f = K_f m$.', 'Molality times kilograms of solvent gives moles of solute.', 'Molar mass is grams divided by moles.'],
        why: tex('m = \\dfrac{' + fx(dT, 2) + '}{' + fx(sv[1], 2) + '} = ' + tsg(molal, 4) + '\\ m') + ', so the moles of solute are ' + tex(tsg(molal, 4) + ' \\times ' + fx(ws / 1000, 4) + ' = ' + tsg(molal * ws / 1000, 4)) + ' and ' +
          tex('M = \\dfrac{' + fx(q[0], q[1]) + '}{' + tsg(molal * ws / 1000, 4) + '} = ' + tsg(Mfound, 3)) + ' g/mol.',
        meta: { kind: kind, py: sv[1] + ' * ' + q[0] + ' / (' + dT + ' * ' + ws + ' / 1000)' } });
    }
    const andRT = tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + ' and ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
    if (kind === 'osmotic pressure') {
      const c = r.pick(gColl.filter(function (x) { return x[2] === 1; })), Mm = mm(c[0]), q = gThree(r, r.pick([0, 1])), V = r.pick([100.0, 250.0, 500.0]), t = r.int(15, 40);
      const conc = q[0] / Mm / (V / 1000), P = conc * R_LATM * (t + 273.15);
      if (P < 0.05 || P > 30) again();
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Find its osmotic pressure in atm at ' + gDeg(t + '.0') + '. ' + gCap(c[1]) +
          ' does not dissociate. Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ', ' + andRT + gSF3,
        answer: P, sf: 3, unit: 'atm', hints: ['Find the molarity of the solution first.', '$\\Pi = iMRT$ with $i = 1$ and the temperature in kelvin.'],
        why: tex('M = \\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '} = ' + tsg(conc, 4) + '\\ \\text{M}') + ', and ' + tex('\\Pi = ' + tsg(conc, 4) + ' \\times 0.08206 \\times ' + fx(t + 273.15, 2) + ' = ' + tsg(P, 3)) + ' atm.',
        meta: { kind: kind, py: 'chem.osmotic_pressure(' + q[0] + ' / ' + Mm + ' / (' + V + ' / 1000), T=' + t + ' + 273.15)' } });
    }
    if (kind === 'molar mass from osmotic pressure') {
      const Mt = r.int(50, 900) * 100, q = gThree(r, 0), V = r.pick([25.0, 50.0, 100.0]), t = r.pick([20, 25, 37]);
      const P = Number(sg(q[0] / Mt / (V / 1000) * R_LATM * (t + 273.15), 3));
      if (P < 0.001 || P > 2) again();
      const n = P * (V / 1000) / (R_LATM * (t + 273.15)), Mfound = q[0] / n;
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of a protein is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Its osmotic pressure at ' + gDeg(t + '.0') + ' is ' + tex(tsg(P, 3) + '\\ \\text{atm}') +
          '. Find the molar mass of the protein in g/mol, taking ' + tex('i = 1') + '. Use ' + andRT + gSF3 + gSci(Mfound, 3),
        answer: Mfound, sf: 3, unit: 'g/mol', hints: ['Solve $\\Pi = MRT$ for the molarity, then multiply by the volume in liters to get moles.', 'Molar mass is grams divided by moles.'],
        why: tex('n = \\dfrac{\\Pi V}{RT} = \\dfrac{' + tsg(P, 3) + ' \\times ' + fx(V / 1000, 4) + '}{0.08206 \\times ' + fx(t + 273.15, 2) + '} = ' + tsg(n, 4) + '\\ \\text{mol}') + ', so ' +
          tex('M = \\dfrac{' + fx(q[0], q[1]) + '}{' + tsg(n, 4) + '} = ' + tsg(Mfound, 3)) + ' g/mol.',
        meta: { kind: kind, py: q[0] + ' * 0.08206 * (' + t + ' + 273.15) / (' + P + ' * ' + V + ' / 1000)' } });
    }
    const c = r.pick(gColl.filter(function (x) { return x[2] === 1; })), Mm = mm(c[0]), q = gThree(r, 2), w = r.pick([100.0, 150.0, 200.0, 250.0]);
    const ns = q[0] / Mm, nw = w / 18.015, X = nw / (nw + ns), P = 23.76 * X;
    if (23.76 - P < 0.10) again();
    return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in ' + gQ(w, 1, 'g') + ' of water at ' + gDeg('25') + '. Find the vapor pressure of water above the solution, in torr. Pure water has a vapor pressure of ' +
        tex('23.76\\ \\text{torr}') + ' at this temperature, and ' + c[1] + ' is nonvolatile and does not dissociate. Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' for ' + c[1] + ' and ' + tex('18.015\\ \\text{g/mol}') + ' for water.' + gDP2,
      answer: P, dp: 2, unit: 'torr', hints: ['Find the moles of water and the moles of solute.', 'The mole fraction of water is its moles over the total moles.', 'Raoult\'s law: $P = X_\\text{water}P^\\circ$.'],
      why: 'Moles of water: ' + tex(fx(w, 1) + ' / 18.015 = ' + tsg(nw, 4)) + '. Moles of ' + c[1] + ': ' + tex(fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + ' = ' + tsg(ns, 4)) + '. ' +
        tex('X_\\text{water} = \\dfrac{' + tsg(nw, 4) + '}{' + tsg(nw, 4) + ' + ' + tsg(ns, 4) + '} = ' + fx(X, 4)) + ', so ' + tex('P = ' + fx(X, 4) + ' \\times 23.76 = ' + fx(P, 2)) + ' torr.',
      meta: { kind: kind, py: '23.76 * (' + w + ' / 18.015) / (' + w + ' / 18.015 + ' + q[0] + ' / ' + Mm + ')' } });
  };

  // C2-02 chemical kinetics
  G['C2-02'] = function (r) {
    const kind = r.pick(['half-life', 'first-order amount', 'rate constant', 'order', 'activation energy', 'second-order amount']);
    const unit = r.pick(['s', 'min']), per = '\\ \\text{' + unit + '}^{-1}', unitWord = unit === 's' ? 'seconds' : 'minutes';
    if (kind === 'half-life') {
      const p = r.pick([4, 5]), k = gE(r.int(100, 999), -p), th = Math.LN2 / k;
      return num({ prompt: 'A first-order reaction has ' + tex('k = ' + fx(k, p) + per) + '. Find its half-life in ' + unitWord + '.' + gSF3,
        answer: th, sf: 3, unit: unit, hints: ['For a first-order reaction the half-life does not depend on the concentration.', '$t_{1/2} = \\ln 2 / k = 0.693/k$.'],
        why: tex('t_{1/2} = \\dfrac{0.693}{' + fx(k, p) + '} = ' + tsg(th, 3)) + ' ' + unit + '.',
        meta: { kind: kind, py: 'chem.half_life(1, ' + k + ')' } });
    }
    if (kind === 'first-order amount') {
      const p = r.pick([4, 5]), k = gE(r.int(100, 999), -p), c0 = r.step(0.200, 1.50, 0.05), t = Number(sg(r.int(30, 250) / 100 / k, 2)), c = c0 * Math.exp(-k * t);
      return num({ prompt: 'A first-order reaction has ' + tex('k = ' + fx(k, p) + per) + ' and starts at ' + tex('[\\text{A}]_0 = ' + fx(c0, 3) + '\\ \\text{M}') + '. Find ' + tex('[\\text{A}]') + ' after ' + tex(t + '\\ \\text{' + unit + '}') + '.' + gSF3,
        answer: c, sf: 3, unit: 'M', hints: ['The integrated first-order law is $[\\text{A}] = [\\text{A}]_0 e^{-kt}$.', 'Work out the exponent $kt$ first.'],
        why: tex('kt = ' + fx(k, p) + ' \\times ' + t + ' = ' + tsg(k * t, 4)) + ', so ' + tex('[\\text{A}] = ' + fx(c0, 3) + '\\,e^{-' + tsg(k * t, 4) + '} = ' + tsg(c, 3)) + ' M.',
        meta: { kind: kind, py: 'chem.first_order(' + c0 + ', ' + k + ', ' + t + ')' } });
    }
    if (kind === 'rate constant') {
      const c0 = r.step(0.400, 1.20, 0.05), ct = Number(sg(c0 * r.int(12, 80) / 100, 3)), t = r.pick([30.0, 45.0, 60.0, 90.0, 120.0, 150.0, 300.0]), k = Math.log(c0 / ct) / t;
      return num({ prompt: 'In a first-order reaction the concentration falls from ' + tex(fx(c0, 3) + '\\ \\text{M}') + ' to ' + tex(tsg(ct, 3) + '\\ \\text{M}') + ' in ' + tex(fx(t, 1) + '\\ \\text{' + unit + '}') + '. Find the rate constant in ' +
          tex('\\text{' + unit + '}^{-1}') + '.' + gSF3 + gSci(k, 3),
        answer: k, sf: 3, unit: unit + '^-1', hints: ['Use $\\ln([\\text{A}]_0/[\\text{A}]) = kt$.', 'Divide the logarithm by the time.'],
        why: tex('k = \\dfrac{\\ln(' + fx(c0, 3) + ' / ' + tsg(ct, 3) + ')}{' + fx(t, 1) + '} = \\dfrac{' + tsg(Math.log(c0 / ct), 4) + '}{' + fx(t, 1) + '} = ' + tsg(k, 3)) + ' ' + unit + '$^{-1}$.',
        meta: { kind: kind, py: 'math.log(' + c0 + ' / ' + ct + ') / ' + t } });
    }
    if (kind === 'order') {
      const n = r.pick([0, 1, 2]), f = r.pick([2, 3, 4]), c1 = r.pick([0.10, 0.15, 0.20, 0.25, 0.050]), e = r.int(2, 5);
      const rate1 = gE(r.pick([12, 15, 20, 24, 25, 30, 36, 40, 45, 50, 60, 75, 80]), -e - 1), rate2 = rate1 * Math.pow(f, n);
      const rates = n === 0 ? 'the initial rate stays at ' + tex(gMin(rate1) + '\\ \\text{M/s}') : 'the initial rate rises from ' + tex(gMin(rate1)) + ' to ' + tex(gMin(rate2) + '\\ \\text{M/s}');
      return num({ prompt: 'When ' + tex('[\\text{A}]') + ' is raised from ' + tex(gMin(c1) + '\\ \\text{M}') + ' to ' + tex(gMin(c1 * f) + '\\ \\text{M}') + ' with everything else held constant, ' + rates + '. What is the order of the reaction with respect to A?',
        answer: n, hints: ['Compare the factor by which the concentration changes with the factor by which the rate changes.', 'If the concentration rises by a factor $f$ and the rate by $f^n$, the order is $n$.'],
        why: 'The concentration rises by a factor of ' + f + (n === 0 ? ' and the rate does not change: the rate does not depend on ' + tex('[\\text{A}]') + ', so the order is 0.'
          : ' and the rate by a factor of ' + Math.pow(f, n) + ', which is ' + tex(f + '^{' + n + '}') + ', so the order is ' + n + '.'),
        meta: { kind: kind, py: 'round(math.log(' + rate2 + ' / ' + rate1 + ') / math.log(' + f + '))' } });
    }
    if (kind === 'activation energy') {
      const EaT = r.int(40, 120), T1 = r.pick([290, 298, 300, 310, 320]), T2 = T1 + r.pick([10, 15, 20, 25, 30, 40]), k1 = gE(r.int(100, 999), -r.int(4, 7));
      const k2 = Number(sg(k1 * Math.exp(-EaT * 1000 / R_J * (1 / T2 - 1 / T1)), 3)), Ea = R_J * Math.log(k2 / k1) / (1 / T1 - 1 / T2) / 1000;
      return num({ prompt: 'A rate constant is ' + tex(tsg(k1, 3) + '\\ \\text{s}^{-1}') + ' at ' + tex(T1 + '\\ \\text{K}') + ' and ' + tex(tsg(k2, 3) + '\\ \\text{s}^{-1}') + ' at ' + tex(T2 + '\\ \\text{K}') + '. Find the activation energy in kJ/mol. Use ' +
          tex('\\ln\\dfrac{k_2}{k_1} = \\dfrac{E_a}{R}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)') + ' with ' + tex('R = 8.314\\ \\text{J/(mol·K)}') + '.' + gSF3,
        answer: Ea, sf: 3, unit: 'kJ/mol', hints: ['Work out $\\ln(k_2/k_1)$ and $1/T_1 - 1/T_2$ separately.', 'Solve for $E_a$ in J/mol, then divide by 1000.'],
        why: tex('\\ln\\dfrac{k_2}{k_1} = ' + tsg(Math.log(k2 / k1), 4)) + ' and ' + tex('\\dfrac{1}{' + T1 + '} - \\dfrac{1}{' + T2 + '} = ' + tsg(1 / T1 - 1 / T2, 4) + '\\ \\text{K}^{-1}') + ', so ' +
          tex('E_a = \\dfrac{8.314 \\times ' + tsg(Math.log(k2 / k1), 4) + '}{' + tsg(1 / T1 - 1 / T2, 4) + '} = ' + tsg(Ea * 1000, 3) + '\\ \\text{J/mol} = ' + tsg(Ea, 3)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.activation_energy(' + k1 + ', ' + T1 + ', ' + k2 + ', ' + T2 + ')' } });
    }
    const k = r.step(0.010, 0.500, 0.005), c0 = r.step(0.100, 1.00, 0.05), t = r.pick([10.0, 20.0, 30.0, 60.0, 120.0]);
    if (k * t * c0 < 0.2 || k * t * c0 > 5) again();
    const c = 1 / (1 / c0 + k * t);
    return num({ prompt: 'A reaction that is second order in A has ' + tex('k = ' + fx(k, 3) + '\\ \\text{M}^{-1}\\text{s}^{-1}') + ' and ' + tex('[\\text{A}]_0 = ' + fx(c0, 3) + '\\ \\text{M}') + '. Find ' + tex('[\\text{A}]') + ' after ' + tex(fx(t, 1) + '\\ \\text{s}') + '.' + gSF3,
      answer: c, sf: 3, unit: 'M', hints: ['The integrated second-order law is $1/[\\text{A}] = 1/[\\text{A}]_0 + kt$.', 'Find $1/[\\text{A}]$ first, then take the reciprocal.'],
      why: tex('\\dfrac{1}{[\\text{A}]} = \\dfrac{1}{' + fx(c0, 3) + '} + ' + fx(k, 3) + ' \\times ' + fx(t, 1) + ' = ' + tsg(1 / c0 + k * t, 4) + '\\ \\text{M}^{-1}') + ', so ' + tex('[\\text{A}] = ' + tsg(c, 3)) + ' M.',
      meta: { kind: kind, py: 'chem.second_order(' + c0 + ', ' + k + ', ' + t + ')' } });
  };

  // gas-phase equilibria: [[coefficient, formula] ...]
  const gEquil = [
    { r: [[1, 'N2O4']], p: [[2, 'NO2']] },
    { r: [[1, 'H2'], [1, 'I2']], p: [[2, 'HI']] },
    { r: [[1, 'PCl5']], p: [[1, 'PCl3'], [1, 'Cl2']] },
    { r: [[2, 'SO2'], [1, 'O2']], p: [[2, 'SO3']] },
    { r: [[1, 'N2'], [3, 'H2']], p: [[2, 'NH3']] },
    { r: [[1, 'CO'], [1, 'H2O']], p: [[1, 'CO2'], [1, 'H2']] },
    { r: [[2, 'NO'], [1, 'O2']], p: [[2, 'NO2']] },
    { r: [[1, 'CO'], [2, 'H2']], p: [[1, 'CH3OH']] },
  ];
  const gEqSide = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + tf(x[1]) + '(g)'; }).join(' + '); };
  const gEqm = function (rx) { return tex(gEqSide(rx.r) + ' \\rightleftharpoons ' + gEqSide(rx.p)); };
  const gBr = function (f) { return '[' + tf(f) + ']'; };
  // the mass-action expression in symbols and with numbers put in
  const gKexpr = function (rx, conc, d) {
    const sym = function (xs) { return xs.map(function (x) { return gBr(x[1]) + (x[0] > 1 ? '^' + x[0] : ''); }).join(''); };
    const val = function (xs) { return xs.map(function (x) { return '(' + fx(conc[x[1]], d) + ')' + (x[0] > 1 ? '^' + x[0] : ''); }).join(''); };
    return ['\\dfrac{' + sym(rx.p) + '}{' + sym(rx.r) + '}', '\\dfrac{' + val(rx.p) + '}{' + val(rx.r) + '}'];
  };
  const gKval = function (rx, conc) {
    let K = 1;
    rx.p.forEach(function (x) { K *= Math.pow(conc[x[1]], x[0]); });
    rx.r.forEach(function (x) { K /= Math.pow(conc[x[1]], x[0]); });
    return K;
  };
  const gKpy = function (rx, conc) {
    const s = function (xs) { return xs.map(function (x) { return conc[x[1]] + ' ** ' + x[0]; }).join(' * '); };
    return '(' + s(rx.p) + ') / (' + s(rx.r) + ')';
  };
  const gList = function (xs) { return xs.join(', ').replace(/, ([^,]*)$/, ' and $1'); };

  // C2-04 chemical equilibrium
  G['C2-04'] = function (r) {
    const kind = r.pick(['Kc', 'Q and direction', 'equilibrium concentration', 'equilibrium concentration', 'Kp']);
    if (kind === 'Kc' || kind === 'Q and direction') {
      const rx = r.pick(gEquil), sp = rx.r.concat(rx.p), conc = {}, d = kind === 'Kc' ? 3 : 2;
      sp.forEach(function (x) { conc[x[1]] = kind === 'Kc' ? r.int(10, 950) / 1000 : r.int(10, 95) / 100; });
      const K = gKval(rx, conc), ex = gKexpr(rx, conc, d);
      const list = gList(sp.map(function (x) { return tex(gBr(x[1]) + ' = ' + fx(conc[x[1]], d) + '\\ \\text{M}'); }));
      if (kind === 'Kc') {
        return num({ prompt: 'For ' + gEqm(rx) + ', the equilibrium concentrations are ' + list + '. Find ' + tex('K_c') + '.' + gSF3 + gSci(K, 3),
          answer: K, sf: 3, hints: ['Products go on top and reactants on the bottom.', 'Raise each concentration to the power of its coefficient in the balanced equation.'],
          why: tex('K_c = ' + ex[0] + ' = ' + ex[1] + ' = ' + tsg(K, 3)) + '.',
          meta: { kind: kind, py: gKpy(rx, conc) } });
      }
      const Kc = Number(sg(K * r.pick([0.02, 0.1, 0.25, 4, 10, 50]), 2));
      if (Math.abs(Math.log10(K / Kc)) < 0.3) again();
      const less = K < Kc;
      const opts = ['$Q < K_c$, so the reaction runs toward the products.', '$Q > K_c$, so the reaction runs toward the reactants.', '$Q < K_c$, so the reaction runs toward the reactants.', '$Q > K_c$, so the reaction runs toward the products.'];
      const right = less ? opts[0] : opts[1];
      return mc(r, { prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(Kc, 2)) + ' at a certain temperature. A mixture holds ' + list + '. Which statement is correct?',
        right: right, wrong: opts.filter(function (o) { return o !== right; }),
        hints: ['Work out the reaction quotient $Q$ with the same expression as $K_c$, using the concentrations given.', 'If $Q$ is smaller than $K_c$ there are too few products, so the reaction makes more of them; if $Q$ is larger, it runs back.'],
        why: tex('Q = ' + ex[0] + ' = ' + ex[1] + ' = ' + tsg(K, 3)) + ', which is ' + (less ? 'less' : 'greater') + ' than ' + tex('K_c = ' + tsg(Kc, 2)) + '. The reaction runs toward the ' + (less ? 'products' : 'reactants') + ' until $Q$ equals $K_c$.',
        meta: { kind: kind, q: K, k: Kc } });
    }
    if (kind === 'equilibrium concentration') {
      const type = r.pick(['A=B+C', 'A+B=2C', 'A=2B', 'A+B=C+D']), c0 = r.step(0.20, 2.00, 0.05);
      let rx, K, x, setup, start, ask;
      if (type === 'A=B+C') {
        rx = gEquil[2]; K = gE(r.int(10, 99), r.pick([-3, -2])); x = (-K + Math.sqrt(K * K + 4 * K * c0)) / 2;
        setup = tex('\\dfrac{x^2}{' + fx(c0, 2) + ' - x} = ' + tsg(K, 2)) + ', which rearranges to ' + tex('x^2 + ' + tsg(K, 2) + 'x - ' + tsg(K * c0, 3) + ' = 0') + '. The positive root is ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' ' + tex(tf('PCl5')) + ' and no products';
        ask = r.pick([['Cl2', x, 'x'], ['PCl3', x, 'x'], ['PCl5', c0 - x, fx(c0, 2) + ' - x']]);
      } else if (type === 'A+B=2C') {
        rx = gEquil[1]; K = r.int(20, 80); x = c0 * Math.sqrt(K) / (2 + Math.sqrt(K));
        setup = tex('\\dfrac{(2x)^2}{(' + fx(c0, 2) + ' - x)^2} = ' + K) + '. Take the square root of both sides: ' + tex('\\dfrac{2x}{' + fx(c0, 2) + ' - x} = ' + tsg(Math.sqrt(K), 4)) + ', so ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' each of ' + tex(tf('H2')) + ' and ' + tex(tf('I2')) + ' and no ' + tex(tf('HI'));
        ask = r.pick([['HI', 2 * x, '2x'], ['H2', c0 - x, fx(c0, 2) + ' - x'], ['I2', c0 - x, fx(c0, 2) + ' - x']]);
      } else if (type === 'A=2B') {
        rx = gEquil[0]; K = gE(r.int(10, 99), r.pick([-4, -3, -2])); x = (-K + Math.sqrt(K * K + 16 * K * c0)) / 8;
        setup = tex('\\dfrac{(2x)^2}{' + fx(c0, 2) + ' - x} = ' + tsg(K, 2)) + ', which rearranges to ' + tex('4x^2 + ' + tsg(K, 2) + 'x - ' + tsg(K * c0, 3) + ' = 0') + '. The positive root is ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' ' + tex(tf('N2O4')) + ' and no ' + tex(tf('NO2'));
        ask = r.pick([['NO2', 2 * x, '2x'], ['N2O4', c0 - x, fx(c0, 2) + ' - x']]);
      } else {
        rx = gEquil[5]; K = gE(r.int(5, 99), -1); x = c0 * Math.sqrt(K) / (1 + Math.sqrt(K));
        setup = tex('\\dfrac{x^2}{(' + fx(c0, 2) + ' - x)^2} = ' + tsg(K, 2)) + '. Take the square root of both sides: ' + tex('\\dfrac{x}{' + fx(c0, 2) + ' - x} = ' + tsg(Math.sqrt(K), 4)) + ', so ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' each of ' + tex(tf('CO')) + ' and ' + tex(tf('H2O')) + ' and no products';
        ask = r.pick([['CO2', x, 'x'], ['H2', x, 'x'], ['CO', c0 - x, fx(c0, 2) + ' - x']]);
      }
      const st = {}, nu = {};
      rx.r.forEach(function (s) { st[s[1]] = c0; nu[s[1]] = -s[0]; });
      rx.p.forEach(function (s) { st[s[1]] = 0; nu[s[1]] = s[0]; });
      const eqm = CH().equilibrium(K, st, nu), v = eqm[ask[0]];
      if (Math.abs(v - ask[1]) > 1e-6 * Math.abs(v) || v < 0.01 * c0) again();     // the two routes agree, and nothing is nearly used up
      const pyD = function (o) { return '{' + Object.keys(o).map(function (k2) { return "'" + k2 + "': " + o[k2]; }).join(', ') + '}'; };
      return num({ prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(K, 2)) + ' at a certain temperature. A flask starts with ' + start + '. Find the equilibrium concentration of ' + tex(tf(ask[0])) + ' in mol/L. Solve exactly: do not neglect $x$.' + gSF3,
        answer: v, sf: 3, unit: 'M', hints: ['Set up an ICE table with $x$ as the amount of the first reactant that reacts.', 'Write $K_c$ in terms of $x$ and solve for $x$.', 'The concentration asked for is ' + tex(ask[2]) + '.'],
        why: 'With $x$ the concentration of ' + tex(tf(rx.r[0][1])) + ' that reacts, ' + setup + ' The concentration of ' + tex(tf(ask[0])) + ' is ' + tex(ask[2] + ' = ' + tsg(v, 3)) + ' M.',
        meta: { kind: kind + ' ' + type, py: 'chem.equilibrium(' + K + ', ' + pyD(st) + ', ' + pyD(nu) + ")['" + ask[0] + "']" } });
    }
    const rx = r.pick(gEquil.filter(function (q) { return q.p.reduce(function (t, s) { return t + s[0]; }, 0) !== q.r.reduce(function (t, s) { return t + s[0]; }, 0); }));
    const dn = rx.p.reduce(function (t, s) { return t + s[0]; }, 0) - rx.r.reduce(function (t, s) { return t + s[0]; }, 0);
    const Kc = gE(r.int(100, 999), r.int(-6, 0)), T = r.step(300, 900, 25), Kp = Kc * Math.pow(R_LATM * T, dn);
    return num({ prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(Kc, 3)) + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('K_p') + '. Use ' + tex('K_p = K_c(RT)^{\\Delta n}') + ' with ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + '.' + gSF3 + gSci(Kp, 3),
      answer: Kp, sf: 3, hints: ['$\\Delta n$ is the moles of gas on the product side minus the moles of gas on the reactant side.', 'Here $\\Delta n = ' + dn + '$.'],
      why: tex('\\Delta n = ' + dn) + ' and ' + tex('RT = 0.08206 \\times ' + T + ' = ' + tsg(R_LATM * T, 4)) + ', so ' + tex('K_p = ' + tsg(Kc, 3) + ' \\times (' + tsg(R_LATM * T, 4) + ')^{' + dn + '} = ' + tsg(Kp, 3)) + '.',
      meta: { kind: kind, py: Kc + ' * (0.08206 * ' + T + ') ** ' + dn } });
  };

  // ---------- general chemistry II (C2): acids and bases, buffers, titrations, solubility ----------
  const gKa = function (v) { return tex('K_a = ' + tsg(v, 2)); };
  const gM = function (c, n) { return tex(tsg(c, n == null ? 2 : n) + '\\ \\text{M}'); };
  const gWeakC = [0.050, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.75, 1.0];

  // C2-05 acids and bases
  G['C2-05'] = function (r) {
    const kind = r.pick(['weak acid pH', 'weak acid pH', 'Ka from pH', 'percent ionization', 'weak base pH', 'conjugate constant', 'two hydroxides']);
    if (kind === 'weak acid pH') {
      const a = r.pick(gAcids), C = r.pick(gWeakC), Ka = a[1];
      const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2, xa = Math.sqrt(Ka * C), pH = -Math.log10(x), pHa = -Math.log10(xa);
      if (!gBothDp(pH, pHa, 2, 0.01)) again();
      const same = fx(pH, 2) === fx(pHa, 2);
      return num({ prompt: 'Find the pH of ' + gM(C) + ' ' + a[0] + ' (' + gKa(Ka) + ').' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['A weak acid ionizes only slightly. With $x = [\\text{H}_3\\text{O}^+]$, $K_a = x^2/(C - x)$.', 'When $x$ is small next to $C$, $x \\approx \\sqrt{K_aC}$.', '$\\text{pH} = -\\log x$.'],
        why: tex('x \\approx \\sqrt{K_aC} = \\sqrt{(' + tsg(Ka, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', so ' + tex('\\text{pH} = ' + fx(pHa, 2)) + '. Solving ' + tex('x^2 + K_ax - K_aC = 0') + ' without the shortcut gives ' +
          (same ? 'the same pH to two decimal places.' : tex('\\text{pH} = ' + fx(pH, 2)) + '; either answer is accepted.'),
        meta: { kind: kind, py: 'chem.pH_weak_acid(' + C + ', -math.log10(' + Ka + '))' } });
    }
    if (kind === 'Ka from pH') {
      const KaT = gE(r.int(10, 99), -r.int(5, 8)), C = r.pick([0.050, 0.10, 0.15, 0.20, 0.25, 0.50]);
      const pH = roundTo(-Math.log10((-KaT + Math.sqrt(KaT * KaT + 4 * KaT * C)) / 2), 2), x = Math.pow(10, -pH), Ka = x * x / (C - x);
      if (!gBothSf(Ka, x * x / C, 2, 0.05)) again();
      return num({ prompt: 'A ' + gM(C) + ' solution of a weak monoprotic acid has pH ' + fx(pH, 2) + '. Find ' + tex('K_a') + ' of the acid.' + gSF2 + ' Type a power of ten as, for example, 1.8e-5.',
        answer: Ka, sf: 2, hints: ['The pH gives the hydronium ion concentration: $x = 10^{-\\text{pH}}$.', 'At equilibrium $[\\text{H}_3\\text{O}^+] = [\\text{A}^-] = x$ and $[\\text{HA}] = C - x$.', '$K_a = x^2/(C - x)$.'],
        why: tex('x = 10^{-' + fx(pH, 2) + '} = ' + tsg(x, 3) + '\\ \\text{M}') + ', so ' + tex('K_a = \\dfrac{x^2}{C - x} = \\dfrac{(' + tsg(x, 3) + ')^2}{' + tsg(C, 2) + ' - ' + tsg(x, 3) + '} = ' + tsg(Ka, 2)) + '.',
        meta: { kind: kind, py: '(10 ** -' + pH + ') ** 2 / (' + C + ' - 10 ** -' + pH + ')' } });
    }
    if (kind === 'percent ionization') {
      const a = r.pick(gAcids), C = r.pick(gWeakC), Ka = a[1];
      const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2, pc = 100 * x / C, pa = 100 * Math.sqrt(Ka / C);
      if (pc > 12 || !gBothSf(pc, pa, 2, 0.05)) again();
      return num({ prompt: 'Find the percent ionization of ' + gM(C) + ' ' + a[0] + ' (' + gKa(Ka) + ').' + gSF2,
        answer: pc, sf: 2, unit: '%', hints: ['Find $x = [\\text{H}_3\\text{O}^+]$ from $K_a = x^2/(C - x)$, or from the shortcut $x \\approx \\sqrt{K_aC}$.', 'Percent ionization is $100x/C$.'],
        why: tex('x \\approx \\sqrt{(' + tsg(Ka, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(Math.sqrt(Ka * C), 3) + '\\ \\text{M}') + ', so the percent ionization is ' + tex('\\dfrac{' + tsg(Math.sqrt(Ka * C), 3) + '}{' + tsg(C, 2) + '} \\times 100 = ' + tsg(pa, 2) + '\\%') +
          '. Solving the quadratic without the shortcut gives ' + tex(tsg(pc, 2) + '\\%') + '.',
        meta: { kind: kind, py: '100 * 10 ** -chem.pH_weak_acid(' + C + ', -math.log10(' + Ka + ')) / ' + C } });
    }
    if (kind === 'weak base pH') {
      const b = r.pick(gBases), C = r.pick(gWeakC), Kb = b[1];
      const x = (-Kb + Math.sqrt(Kb * Kb + 4 * Kb * C)) / 2, xa = Math.sqrt(Kb * C), pH = 14 + Math.log10(x), pHa = 14 + Math.log10(xa);
      if (!gBothDp(pH, pHa, 2, 0.01)) again();
      const same = fx(pH, 2) === fx(pHa, 2);
      return num({ prompt: 'Find the pH of ' + gM(C) + ' ' + b[0] + ' (' + tex('K_b = ' + tsg(Kb, 2)) + ') at ' + gDeg('25') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '.' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['A weak base makes hydroxide ions: with $x = [\\text{OH}^-]$, $K_b = x^2/(C - x)$.', 'When $x$ is small next to $C$, $x \\approx \\sqrt{K_bC}$.', 'Find the pOH from $x$, then subtract it from 14.00.'],
        why: tex('x \\approx \\sqrt{(' + tsg(Kb, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', so ' + tex('\\text{pOH} = ' + fx(-Math.log10(xa), 2)) + ' and ' + tex('\\text{pH} = 14.00 - ' + fx(-Math.log10(xa), 2) + ' = ' + fx(pHa, 2)) +
          '. Solving the quadratic without the shortcut gives ' + (same ? 'the same pH to two decimal places.' : tex('\\text{pH} = ' + fx(pH, 2)) + '; either answer is accepted.'),
        meta: { kind: kind, py: 'chem.pH_weak_base(' + C + ', -math.log10(' + Kb + '))' } });
    }
    if (kind === 'conjugate constant') {
      const acid = r.int(0, 1) === 1, s = acid ? r.pick(gAcids) : r.pick(gBases), K = 1.0e-14 / s[1];
      return num({ prompt: gCap(s[0]) + ' has ' + tex((acid ? 'K_a' : 'K_b') + ' = ' + tsg(s[1], 2)) + '. Find ' + tex(acid ? 'K_b' : 'K_a') + ' of its conjugate ' + (acid ? 'base' : 'acid') + ' at ' + gDeg('25') + ', where ' + tex('K_w = 1.0\\times10^{-14}') + '.' + gSF2 +
          ' Type a power of ten as, for example, 5.6e-10.',
        answer: K, sf: 2, hints: ['For a conjugate acid-base pair, $K_a \\times K_b = K_w$.'],
        why: tex((acid ? 'K_b' : 'K_a') + ' = \\dfrac{K_w}{' + (acid ? 'K_a' : 'K_b') + '} = \\dfrac{1.0\\times10^{-14}}{' + tsg(s[1], 2) + '} = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: '1.0e-14 / ' + s[1] } });
    }
    const base = r.pick([['Ba(OH)2', 'barium hydroxide', [0.0010, 0.0020, 0.0025, 0.0050, 0.010, 0.020, 0.025, 0.050]], ['Ca(OH)2', 'calcium hydroxide', [0.0010, 0.0020, 0.0025, 0.0040, 0.0050, 0.010]],
      ['Sr(OH)2', 'strontium hydroxide', [0.0010, 0.0020, 0.0025, 0.0050, 0.010, 0.020]]]);
    const c = r.pick(base[2]), pOH = -Math.log10(2 * c), pH = 14 - pOH;
    return num({ prompt: 'Find the pH of ' + gM(c) + ' ' + base[1] + ', ' + tex(tf(base[0])) + ', at ' + gDeg('25') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Assume it dissociates completely.' + gDP2,
      answer: pH, dp: 2, hints: ['Each formula unit releases two hydroxide ions.', 'Find the pOH from $[\\text{OH}^-]$, then subtract it from 14.00.'],
      why: tex('[\\text{OH}^-] = 2 \\times ' + tsg(c, 2) + ' = ' + tsg(2 * c, 2) + '\\ \\text{M}') + ', so ' + tex('\\text{pOH} = ' + fx(pOH, 2)) + ' and ' + tex('\\text{pH} = 14.00 - ' + fx(pOH, 2) + ' = ' + fx(pH, 2)) + '.',
      meta: { kind: kind, py: 'chem.pH_strong(c_base=2 * ' + c + ')' } });
  };

  // conjugate pairs for buffers: [acid, base, pKa, acid name, base name]
  const gPairs = [['CH3COOH', 'CH3COO^-', 4.76, 'acetic acid', 'acetate'], ['HCOOH', 'HCOO^-', 3.75, 'formic acid', 'formate'], ['NH4^+', 'NH3', 9.25, 'ammonium', 'ammonia'],
    ['H2PO4^-', 'HPO4^2-', 7.21, 'dihydrogen phosphate', 'hydrogen phosphate'], ['HCO3^-', 'CO3^2-', 10.33, 'hydrogen carbonate', 'carbonate'], ['C6H5COOH', 'C6H5COO^-', 4.20, 'benzoic acid', 'benzoate'],
    ['HOCl', 'OCl^-', 7.46, 'hypochlorous acid', 'hypochlorite']];
  // weak acids and their sodium salts: [acid, pKa, salt, formula of the salt]
  const gSalts = [['acetic acid', 4.76, 'sodium acetate', 'C2H3NaO2'], ['formic acid', 3.75, 'sodium formate', 'CHNaO2'], ['lactic acid', 3.86, 'sodium lactate', 'C3H5NaO3'],
    ['benzoic acid', 4.20, 'sodium benzoate', 'C7H5NaO2'], ['propanoic acid', 4.87, 'sodium propanoate', 'C3H5NaO2']];
  const gPk = function (v) { return tex('\\text{p}K_a = ' + fx(v, 2)); };

  // C2-06 buffers and the Henderson-Hasselbalch equation
  G['C2-06'] = function (r) {
    const kind = r.pick(['buffer pH', 'ratio', 'after adding', 'after adding', 'mass of salt']);
    if (kind === 'buffer pH') {
      const p = r.pick(gPairs), a = r.int(5, 50) / 100, b = r.int(5, 50) / 100;
      if (a === b) again();
      const pH = p[2] + Math.log10(b / a);
      return num({ prompt: 'A buffer contains ' + tex(fx(a, 2) + '\\ \\text{M}\\ ' + tf(p[0])) + ' and ' + tex(fx(b, 2) + '\\ \\text{M}\\ ' + tf(p[1])) + '. The ' + tex('\\text{p}K_a') + ' of ' + tex(tf(p[0])) + ' is ' + fx(p[2], 2) + '. Find the pH.' + gDP2,
        answer: pH, dp: 2, hints: ['Use the Henderson-Hasselbalch equation: $\\text{pH} = \\text{p}K_a + \\log([\\text{base}]/[\\text{acid}])$.', 'The base is ' + tex(tf(p[1])) + ' and the acid is ' + tex(tf(p[0])) + '.'],
        why: tex('\\text{pH} = ' + fx(p[2], 2) + ' + \\log\\dfrac{' + fx(b, 2) + '}{' + fx(a, 2) + '} = ' + fx(p[2], 2) + ' ' + (b > a ? '+' : '-') + ' ' + fx(Math.abs(Math.log10(b / a)), 2) + ' = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(' + p[2] + ', ' + b + ', ' + a + ')' } });
    }
    if (kind === 'ratio') {
      const p = r.pick(gPairs), d = r.int(-90, 90) / 100;
      if (Math.abs(d) < 0.05) again();
      const pH = roundTo(p[2] + d, 2), ratio = Math.pow(10, pH - p[2]);
      return num({ prompt: 'A buffer made from ' + tex(tf(p[0])) + ' and ' + tex(tf(p[1])) + ' (' + gPk(p[2]) + ') is to have pH ' + fx(pH, 2) + '. What must the ratio ' + tex('[' + tf(p[1]) + ']/[' + tf(p[0]) + ']') + ' be?' + gSF3,
        answer: ratio, sf: 3, hints: ['Rearrange the Henderson-Hasselbalch equation: $[\\text{base}]/[\\text{acid}] = 10^{\\text{pH} - \\text{p}K_a}$.'],
        why: tex('\\dfrac{[' + tf(p[1]) + ']}{[' + tf(p[0]) + ']} = 10^{' + fx(pH, 2) + ' - ' + fx(p[2], 2) + '} = 10^{' + fx(pH - p[2], 2) + '} = ' + tsg(ratio, 3)) + '.',
        meta: { kind: kind, py: '10 ** (' + pH + ' - ' + p[2] + ')' } });
    }
    if (kind === 'after adding') {
      const p = r.pick(gPairs), nHA = r.int(10, 50) / 100, nA = r.int(10, 50) / 100, acid = r.int(0, 1) === 1, n = r.int(1, 12) / 100;
      if (n > 0.5 * Math.min(nHA, nA)) again();
      const a2 = acid ? nHA + n : nHA - n, b2 = acid ? nA - n : nA + n, pH = p[2] + Math.log10(b2 / a2);
      return num({ prompt: '$1.00\\ \\text{L}$ of a buffer contains ' + tex(fx(nHA, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[0])) + ' and ' + tex(fx(nA, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[1])) + ' (' + gPk(p[2]) + '). Find the pH after ' +
          tex(fx(n, 2) + '\\ \\text{mol}') + ' of ' + (acid ? 'HCl' : 'NaOH') + ' is added. Assume the volume does not change.' + gDP2,
        answer: pH, dp: 2, hints: [acid ? 'The added strong acid converts that many moles of the base form into the acid form.' : 'The added strong base converts that many moles of the acid form into the base form.',
          'Work out the new moles of each form, then use $\\text{pH} = \\text{p}K_a + \\log(\\text{base}/\\text{acid})$.'],
        why: 'The ' + (acid ? 'HCl' : 'NaOH') + ' turns ' + tex(fx(n, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(acid ? p[1] : p[0])) + ' into ' + tex(tf(acid ? p[0] : p[1])) + ', leaving ' + tex(fx(a2, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[0])) + ' and ' +
          tex(fx(b2, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[1])) + '. ' + tex('\\text{pH} = ' + fx(p[2], 2) + ' + \\log\\dfrac{' + fx(b2, 2) + '}{' + fx(a2, 2) + '} = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(' + p[2] + ', ' + b2 + ', ' + a2 + ')' } });
    }
    const s = r.pick(gSalts), Ms = mm(s[3]), V = r.pick([250.0, 500.0, 1000.0]), cHA = r.pick([0.100, 0.150, 0.200, 0.250, 0.500]), d = r.int(-60, 60) / 100;
    if (Math.abs(d) < 0.05) again();
    const pH = roundTo(s[1] + d, 2), nHA = cHA * V / 1000, nA = nHA * Math.pow(10, pH - s[1]), g = nA * Ms;
    return num({ prompt: 'What mass of ' + s[2] + ' (' + tex('M = ' + fx(Ms, 3) + '\\ \\text{g/mol}') + ') must be dissolved in ' + gQ(V, 1, 'mL') + ' of ' + gM(cHA, 3) + ' ' + s[0] + ' (' + gPk(s[1]) + ') to make a buffer of pH ' + fx(pH, 2) +
        '? Assume the volume does not change.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Find the ratio of base to acid the pH calls for: $10^{\\text{pH} - \\text{p}K_a}$.', 'Moles of acid are its molarity times the volume in liters; multiply by the ratio for the moles of salt.', 'Convert the moles of salt to grams.'],
      why: 'The ratio of base to acid must be ' + tex('10^{' + fx(pH, 2) + ' - ' + fx(s[1], 2) + '} = ' + tsg(Math.pow(10, pH - s[1]), 4)) + '. The acid is ' + tex(fx(cHA, 3) + ' \\times ' + fx(V / 1000, 4) + ' = ' + tsg(nHA, 4) + '\\ \\text{mol}') +
        ', so the salt is ' + tex(tsg(nHA, 4) + ' \\times ' + tsg(Math.pow(10, pH - s[1]), 4) + ' = ' + tsg(nA, 4) + '\\ \\text{mol}') + ', which is ' + tex(tsg(nA, 4) + ' \\times ' + fx(Ms, 3) + ' = ' + tsg(g, 3)) + ' g.',
      meta: { kind: kind, py: cHA + ' * ' + V + ' / 1000 * 10 ** (' + pH + ' - ' + s[1] + ') * ' + Ms } });
  };

  // C2-07 titrations
  G['C2-07'] = function (r) {
    const kind = r.pick(['analyte concentration', 'strong before', 'strong after', 'buffer region', 'half-equivalence', 'equivalence point']);
    if (kind === 'analyte concentration') {
      const ac = r.pick(gAcidBase), Va = r.pick([10.00, 20.00, 25.00]), cb = r.pick([0.1000, 0.1250, 0.2000, 0.0500]), Vb = roundTo(ac[2] * (r.int(40, 250) / 1000) * Va / cb, 2);
      if (Vb < 10 || Vb > 50) again();
      const ca = cb * Vb / (ac[2] * Va);
      return num({ prompt: 'A ' + gQ(Va, 2, 'mL') + ' sample of ' + ac[1] + ', ' + tex(tf(ac[0])) + ', needs ' + gQ(Vb, 2, 'mL') + ' of ' + tex(fx(cb, 4) + '\\ \\text{M}') + ' NaOH to neutralize it completely. Find the concentration of the acid in mol/L.' + gSF3,
        answer: ca, sf: 3, unit: 'M', hints: ['Moles of NaOH are its molarity times its volume in liters.', 'One mole of ' + ac[1] + ' reacts with ' + ac[2] + ' mole' + (ac[2] > 1 ? 's' : '') + ' of NaOH.', 'Divide the moles of acid by the volume of the sample in liters.'],
        why: tex('c = \\dfrac{' + fx(cb, 4) + ' \\times ' + fx(Vb, 2) + '}{' + (ac[2] > 1 ? ac[2] + ' \\times ' : '') + fx(Va, 2) + '} = ' + tsg(ca, 3)) + ' M.',
        meta: { kind: kind, py: cb + ' * ' + Vb + ' / (' + ac[2] + ' * ' + Va + ')' } });
    }
    const ca = r.pick([0.100, 0.150, 0.200]), Va = r.pick([20.0, 25.0, 50.0]), cb = r.pick([0.100, 0.150, 0.200]), Veq = ca * Va / cb;
    if (kind === 'strong before' || kind === 'strong after') {
      const before = kind === 'strong before', Vb = roundTo(Veq * (before ? r.int(20, 90) : r.int(110, 180)) / 100, 1);
      if (Math.abs(Vb - Veq) < 1) again();
      const ex = Math.abs(ca * Va - cb * Vb) / (Va + Vb), pH = before ? -Math.log10(ex) : 14 + Math.log10(ex);
      return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' HCl is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH after ' + gQ(Vb, 1, 'mL') + ' of NaOH has been added' + (before ? '.' : ', at ' + gDeg('25') + ' where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '.') + gDP2,
        answer: pH, dp: 2, hints: ['Find the millimoles of acid at the start and of base added, and subtract to see which is left over.', 'Divide the leftover millimoles by the total volume in mL to get its concentration.',
          before ? 'Acid is left over, so $\\text{pH} = -\\log[\\text{H}_3\\text{O}^+]$.' : 'Base is left over, so find the pOH and subtract it from 14.00.'],
        why: 'Acid: ' + tex(fx(ca, 3) + ' \\times ' + fx(Va, 1) + ' = ' + fx(ca * Va, 2) + '\\ \\text{mmol}') + '. Base: ' + tex(fx(cb, 3) + ' \\times ' + fx(Vb, 1) + ' = ' + fx(cb * Vb, 2) + '\\ \\text{mmol}') + '. The ' + (before ? 'acid' : 'base') + ' left over is ' +
          tex(fx(Math.abs(ca * Va - cb * Vb), 2) + '\\ \\text{mmol}') + ' in ' + tex(fx(Va + Vb, 1) + '\\ \\text{mL}') + ', which is ' + tex(tsg(ex, 3) + '\\ \\text{M}') + ', so ' +
          (before ? tex('\\text{pH} = ' + fx(pH, 2)) : tex('\\text{pOH} = ' + fx(-Math.log10(ex), 2)) + ' and ' + tex('\\text{pH} = ' + fx(pH, 2))) + '.',
        meta: { kind: kind, py: 'chem.titration_pH(' + ca + ', ' + Va + ', ' + cb + ', ' + Vb + ')' } });
    }
    if (kind === 'half-equivalence') {
      const Ka = gE(r.int(10, 99), -r.int(4, 10)), pH = -Math.log10(Ka);
      return num({ prompt: 'A weak monoprotic acid with ' + gKa(Ka) + ' is titrated with a strong base. Find the pH at the half-equivalence point.' + gDP2,
        answer: pH, dp: 2, hints: ['At the half-equivalence point half of the acid has been turned into its conjugate base, so their concentrations are equal.', 'When $[\\text{A}^-] = [\\text{HA}]$, $\\text{pH} = \\text{p}K_a$.'],
        why: 'At the half-equivalence point ' + tex('[\\text{A}^-] = [\\text{HA}]') + ', so ' + tex('\\text{pH} = \\text{p}K_a = -\\log(' + tsg(Ka, 2) + ') = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: '-math.log10(' + Ka + ')' } });
    }
    const a = r.pick(gAcids), Ka = a[1], pKa = -Math.log10(Ka);
    if (kind === 'buffer region') {
      const Vb = roundTo(Veq * r.int(20, 80) / 100, 1), nb = cb * Vb, na = ca * Va, pH = pKa + Math.log10(nb / (na - nb));
      if (Math.abs(CH().titrationPH(ca, Va, cb, Vb, [pKa]) - pH) > 0.004) again();      // the Henderson-Hasselbalch value must agree with the exact one
      return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' ' + a[0] + ' (' + gKa(Ka) + ') is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH after ' + gQ(Vb, 1, 'mL') + ' of NaOH has been added.' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['The NaOH turns an equal amount of the acid into its conjugate base, so before the equivalence point the flask holds a buffer.', 'Find the millimoles of conjugate base made and of acid left.',
          '$\\text{pH} = \\text{p}K_a + \\log(\\text{base}/\\text{acid})$, with $\\text{p}K_a = -\\log K_a$.'],
        why: 'Acid at the start: ' + tex(fx(ca, 3) + ' \\times ' + fx(Va, 1) + ' = ' + fx(na, 2) + '\\ \\text{mmol}') + '. Base added: ' + tex(fx(cb, 3) + ' \\times ' + fx(Vb, 1) + ' = ' + fx(nb, 2) + '\\ \\text{mmol}') + ', which makes that much conjugate base and leaves ' +
          tex(fx(na - nb, 2) + '\\ \\text{mmol}') + ' of acid. ' + tex('\\text{pH} = ' + fx(pKa, 2) + ' + \\log\\dfrac{' + fx(nb, 2) + '}{' + fx(na - nb, 2) + '} = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(-math.log10(' + Ka + '), ' + cb + ' * ' + Vb + ', ' + ca + ' * ' + Va + ' - ' + cb + ' * ' + Vb + ')' } });
    }
    const cA = ca * Va / (Va + Veq), Kb = 1.0e-14 / Ka, x = (-Kb + Math.sqrt(Kb * Kb + 4 * Kb * cA)) / 2, xa = Math.sqrt(Kb * cA), pH = 14 + Math.log10(x), pHa = 14 + Math.log10(xa);
    if (Math.abs(Veq - roundTo(Veq, 1)) > 1e-9 || !gBothDp(pH, pHa, 2, 0.01)) again();
    // an acid strong enough to leave a very weak conjugate base makes so little hydroxide that water's own share shows: leave those out
    if (Math.abs(CH().titrationPH(ca, Va, cb, Veq, [pKa]) - pH) > 0.002) again();
    return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' ' + a[0] + ' (' + gKa(Ka) + ') is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH at the equivalence point, at ' + gDeg('25') + ' where ' + tex('K_w = 1.0\\times10^{-14}') + '.' + gDP2,
      answer: pH, dp: 2, tol: 0.01, hints: ['At the equivalence point all of the acid has become its conjugate base, in the combined volume of the two solutions.', 'The conjugate base is a weak base with $K_b = K_w/K_a$.',
        'Find $[\\text{OH}^-] \\approx \\sqrt{K_bC}$, then the pOH, then the pH.'],
      why: 'The equivalence point comes at ' + tex(fx(Veq, 1) + '\\ \\text{mL}') + ' of NaOH, so the conjugate base has concentration ' + tex('\\dfrac{' + fx(ca, 3) + ' \\times ' + fx(Va, 1) + '}{' + fx(Va, 1) + ' + ' + fx(Veq, 1) + '} = ' + tsg(cA, 3) + '\\ \\text{M}') + '. ' +
        tex('K_b = \\dfrac{1.0\\times10^{-14}}{' + tsg(Ka, 2) + '} = ' + tsg(Kb, 2)) + ', so ' + tex('[\\text{OH}^-] \\approx \\sqrt{(' + tsg(Kb, 2) + ')(' + tsg(cA, 3) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', ' + tex('\\text{pOH} = ' + fx(-Math.log10(xa), 2)) + ' and ' +
        tex('\\text{pH} = ' + fx(pHa, 2)) + '.',
      meta: { kind: kind, py: 'chem.titration_pH(' + ca + ', ' + Va + ', ' + cb + ', ' + ca + ' * ' + Va + ' / ' + cb + ', pKas=[-math.log10(' + Ka + ')])' } });
  };

  // sparingly soluble salts with the Ksp values tables give at 25 °C:
  // [formula, name, Ksp, cations per formula unit, anions per formula unit, cation, anion, a soluble salt of the anion, a soluble salt of the cation]
  const gKsp = [
    ['AgCl', 'silver chloride', 1.8e-10, 1, 1, 'Ag^+', 'Cl^-', 'NaCl', 'AgNO3'],
    ['AgBr', 'silver bromide', 5.4e-13, 1, 1, 'Ag^+', 'Br^-', 'NaBr', 'AgNO3'],
    ['BaSO4', 'barium sulfate', 1.1e-10, 1, 1, 'Ba^2+', 'SO4^2-', 'Na2SO4', 'BaCl2'],
    ['CaCO3', 'calcium carbonate', 3.4e-9, 1, 1, 'Ca^2+', 'CO3^2-', 'Na2CO3', 'CaCl2'],
    ['PbSO4', 'lead(II) sulfate', 2.5e-8, 1, 1, 'Pb^2+', 'SO4^2-', 'Na2SO4', 'Pb(NO3)2'],
    ['CaF2', 'calcium fluoride', 3.5e-11, 1, 2, 'Ca^2+', 'F^-', 'NaF', 'CaCl2'],
    ['PbI2', 'lead(II) iodide', 9.8e-9, 1, 2, 'Pb^2+', 'I^-', 'KI', 'Pb(NO3)2'],
    ['PbCl2', 'lead(II) chloride', 1.7e-5, 1, 2, 'Pb^2+', 'Cl^-', 'NaCl', 'Pb(NO3)2'],
    ['Mg(OH)2', 'magnesium hydroxide', 5.6e-12, 1, 2, 'Mg^2+', 'OH^-', 'NaOH', 'MgCl2'],
    ['Ag2CrO4', 'silver chromate', 1.1e-12, 2, 1, 'Ag^+', 'CrO4^2-', 'K2CrO4', 'AgNO3'],
    ['Ag2SO4', 'silver sulfate', 1.2e-5, 2, 1, 'Ag^+', 'SO4^2-', 'Na2SO4', 'AgNO3'],
  ];
  const gKspT = function (s) { return tex('K_{sp} = ' + tsg(s[2], 2)); };
  const gPw = function (base, n) { return n > 1 ? base + '^' + n : base; };
  // Ksp in symbols, and in terms of the molar solubility s
  const gKspSym = function (s) { return gPw('[' + tf(s[5]) + ']', s[3]) + gPw('[' + tf(s[6]) + ']', s[4]); };
  const gKspS = function (s) { return gPw('(' + (s[3] > 1 ? s[3] : '') + 's)', s[3]) + gPw('(' + (s[4] > 1 ? s[4] : '') + 's)', s[4]); };
  const gSolub = function (K, m, n) { return Math.pow(K / (Math.pow(m, m) * Math.pow(n, n)), 1 / (m + n)); };

  // C2-08 solubility equilibria
  G['C2-08'] = function (r) {
    const kind = r.pick(['Ksp from solubility', 'solubility', 'solubility of a pattern', 'common ion', 'precipitate or not', 'ion to start precipitation']);
    const two = ' Give your answer to two significant figures. Type a power of ten as, for example, 3.7e-11.';
    if (kind === 'Ksp from solubility') {
      const s = r.pick(gKsp), sol = Number(sg(gSolub(s[2], s[3], s[4]) * r.int(60, 160) / 100, 2)), K = Math.pow(s[3] * sol, s[3]) * Math.pow(s[4] * sol, s[4]);
      return num({ prompt: 'At a certain temperature the molar solubility of ' + s[1] + ', ' + tex(tf(s[0])) + ', in water is ' + gM(sol) + '. Calculate ' + tex('K_{sp}') + ' at that temperature.' + two,
        answer: K, sf: 2, hints: ['Write the dissolving equation and count the ions each formula unit gives.', 'With $s$ the molar solubility, ' + tex('[' + tf(s[5]) + '] = ' + (s[3] > 1 ? s[3] : '') + 's') + ' and ' + tex('[' + tf(s[6]) + '] = ' + (s[4] > 1 ? s[4] : '') + 's') + '.',
          tex('K_{sp} = ' + gKspSym(s)) + '.'],
        why: tex('K_{sp} = ' + gKspSym(s) + ' = ' + gKspS(s).replace(/s/g, '\\,' + tsg(sol, 2)).replace(/\((\d?)\\,/g, function (m0, d) { return '(' + (d ? d + ' \\times ' : ''); }) + ' = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: '(' + s[3] + ' * ' + sol + ') ** ' + s[3] + ' * (' + s[4] + ' * ' + sol + ') ** ' + s[4] } });
    }
    if (kind === 'solubility' || kind === 'solubility of a pattern') {
      let m, n, K, what, cat, an;
      if (kind === 'solubility') { const s = r.pick(gKsp); m = s[3]; n = s[4]; K = s[2]; what = s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + '),'; cat = tf(s[5]); an = tf(s[6]); }
      else {
        const pt = r.pick([[1, 1, 'MX', 'M^+', 'X^-'], [1, 2, 'MX2', 'M^2+', 'X^-'], [2, 1, 'M2X', 'M^+', 'X^2-'], [1, 3, 'MX3', 'M^3+', 'X^-']]);
        m = pt[0]; n = pt[1]; K = gE(r.int(10, 99), -r.int(9, 20)); cat = tf(pt[3]); an = tf(pt[4]);
        what = 'a salt of formula ' + tex(tf(pt[2])) + ', which dissolves as ' + tex((m > 1 ? m + '\\,' : '') + cat) + ' and ' + tex((n > 1 ? n + '\\,' : '') + an) + ' and has ' + tex('K_{sp} = ' + tsg(K, 2)) + ',';
      }
      const sol = gSolub(K, m, n), coef = Math.pow(m, m) * Math.pow(n, n), pw = m + n;
      return num({ prompt: 'Find the molar solubility of ' + what + ' in pure water, in mol/L.' + two,
        answer: sol, sf: 2, unit: 'M', hints: ['With $s$ the molar solubility, ' + tex('[' + cat + '] = ' + (m > 1 ? m : '') + 's') + ' and ' + tex('[' + an + '] = ' + (n > 1 ? n : '') + 's') + '.',
          'Put those into the $K_{sp}$ expression: ' + tex('K_{sp} = ' + (coef > 1 ? coef : '') + 's^' + pw) + '.', 'Solve for $s$ with a ' + ['', '', 'square', 'cube', 'fourth'][pw] + ' root.'],
        why: tex('K_{sp} = ' + gPw('(' + (m > 1 ? m : '') + 's)', m) + gPw('(' + (n > 1 ? n : '') + 's)', n) + ' = ' + (coef > 1 ? coef : '') + 's^' + pw) + ', so ' +
          tex('s = ' + (pw === 2 ? '\\sqrt{' : '\\sqrt[' + pw + ']{') + (coef > 1 ? '\\dfrac{' + tsg(K, 2) + '}{' + coef + '}' : tsg(K, 2)) + '} = ' + tsg(sol, 2)) + ' M.',
        meta: { kind: kind, py: 'chem.ksp_solubility(' + K + ', ' + m + ', ' + n + ')' } });
    }
    if (kind === 'common ion') {
      const s = r.pick(gKsp), m = s[3], n = s[4], c = r.pick([0.010, 0.020, 0.050, 0.10, 0.20, 0.50]);
      // the anion is already there at concentration c; what dissolves adds a negligible amount to it
      const sol = m === 1 ? s[2] / Math.pow(c, n) : Math.sqrt(s[2] / (4 * c));
      if (sol > 0.002 * c) again();
      const expr = m === 1 ? (n === 1 ? '\\dfrac{' + tsg(s[2], 2) + '}{' + tsg(c, 2) + '}' : '\\dfrac{' + tsg(s[2], 2) + '}{(' + tsg(c, 2) + ')^2}') : '\\sqrt{\\dfrac{' + tsg(s[2], 2) + '}{4(' + tsg(c, 2) + ')}}';
      const balance = m === 1 ? tex('(s)(' + tsg(c, 2) + ')' + (n > 1 ? '^2' : '') + ' = ' + tsg(s[2], 2)) : tex('(2s)^2(' + tsg(c, 2) + ') = ' + tsg(s[2], 2));
      return num({ prompt: 'Find the molar solubility of ' + s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + '), in ' + gM(c) + ' ' + tex(tf(s[7])) + '.' + two,
        answer: sol, sf: 2, unit: 'M', hints: ['The solution already holds ' + tex(tf(s[6])) + ' at ' + gM(c) + ', far more than the salt adds, so take ' + tex('[' + tf(s[6]) + '] = ' + tsg(c, 2)) + '.',
          'With $s$ the molar solubility, ' + tex('[' + tf(s[5]) + '] = ' + (m > 1 ? m : '') + 's') + '. Put both into ' + tex('K_{sp} = ' + gKspSym(s)) + ' and solve for $s$.'],
        why: balance + ', so ' + tex('s = ' + expr + ' = ' + tsg(sol, 2)) + ' M. The common ion makes the salt far less soluble than in pure water, where ' + tex('s = ' + tsg(gSolub(s[2], m, n), 2)) + ' M.',
        meta: { kind: kind, py: 'chem.ksp_solubility(' + s[2] + ', ' + m + ', ' + n + ', common_anion=' + c + ')' } });
    }
    if (kind === 'precipitate or not') {
      const s = r.pick(gKsp), m = s[3], n = s[4], sT = gSolub(s[2], m, n), V1 = r.pick([25.0, 50.0, 100.0]), V2 = r.pick([25.0, 50.0, 100.0]);
      const c1 = Number(sg(sT * m * r.pick([0.2, 0.5, 2, 5, 20, 100]), 2)), c2 = Number(sg(sT * n * r.pick([0.2, 0.5, 2, 5, 20, 100]), 2));
      if (c1 > 0.5 || c2 > 0.5) again();
      const cat = c1 * V1 / (V1 + V2), an = c2 * V2 / (V1 + V2), Q = Math.pow(cat, m) * Math.pow(an, n);
      if (Math.abs(Math.log10(Q / s[2])) < 0.4) again();
      const forms = Q > s[2];
      const opts = ['$Q > K_{sp}$, so a precipitate forms.', '$Q < K_{sp}$, so no precipitate forms.', '$Q > K_{sp}$, so no precipitate forms.', '$Q < K_{sp}$, so a precipitate forms.'];
      const right = forms ? opts[0] : opts[1];
      return mc(r, { prompt: gQ(V1, 1, 'mL') + ' of ' + gM(c1) + ' ' + tex(tf(s[8])) + ' is mixed with ' + gQ(V2, 1, 'mL') + ' of ' + gM(c2) + ' ' + tex(tf(s[7])) + '. For ' + s[1] + ', ' + tex(tf(s[0])) + ', ' + gKspT(s) + '. What happens?',
        right: right, wrong: opts.filter(function (o) { return o !== right; }),
        hints: ['Mixing dilutes both solutions: find each ion concentration in the combined volume first.', 'Work out ' + tex('Q = ' + gKspSym(s)) + ' with those concentrations and compare it with $K_{sp}$.'],
        why: 'After mixing, ' + tex('[' + tf(s[5]) + '] = \\dfrac{' + tsg(c1, 2) + ' \\times ' + fx(V1, 1) + '}{' + fx(V1 + V2, 1) + '} = ' + tsg(cat, 2) + '\\ \\text{M}') + ' and ' +
          tex('[' + tf(s[6]) + '] = \\dfrac{' + tsg(c2, 2) + ' \\times ' + fx(V2, 1) + '}{' + fx(V1 + V2, 1) + '} = ' + tsg(an, 2) + '\\ \\text{M}') + '. ' + tex('Q = ' + gKspSym(s) + ' = ' + tsg(Q, 2)) + ', which is ' + (forms ? 'greater' : 'less') + ' than ' + gKspT(s) +
          ', so ' + (forms ? 'the solution holds more ions than it can keep and ' + s[1] + ' precipitates.' : 'the solution is not saturated and nothing precipitates.'),
        meta: { kind: kind, q: Q, k: s[2] } });
    }
    const s = r.pick(gKsp), m = s[3], n = s[4], c = gE(r.int(10, 99), -r.int(3, 5));
    // one ion is given; find the concentration of the other that just reaches Ksp
    const givenCat = m === 1, need = givenCat ? Math.pow(s[2] / c, 1 / n) : Math.sqrt(s[2] / c);
    if (need > 0.5 || need < 1e-12) again();
    const gv = givenCat ? s[5] : s[6], fd = givenCat ? s[6] : s[5], pw = givenCat ? n : m;
    return num({ prompt: 'A solution has ' + tex('[' + tf(gv) + '] = ' + tsg(c, 2) + '\\ \\text{M}') + '. What concentration of ' + tex(tf(fd)) + ', in mol/L, is just enough to start the precipitation of ' + s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + ')?' + two,
      answer: need, sf: 2, unit: 'M', hints: ['Precipitation starts when the ion product just reaches $K_{sp}$.', 'Set ' + tex(gKspSym(s) + ' = K_{sp}') + ' and solve for ' + tex('[' + tf(fd) + ']') + '.'],
      why: tex(gPw('[' + tf(fd) + ']', pw) + ' = \\dfrac{' + tsg(s[2], 2) + '}{' + tsg(c, 2) + '} = ' + tsg(s[2] / c, 3)) + (pw > 1 ? ', so ' + tex('[' + tf(fd) + '] = \\sqrt{' + tsg(s[2] / c, 3) + '} = ' + tsg(need, 2)) + ' M.' : ', so ' + tex('[' + tf(fd) + '] = ' + tsg(need, 2)) + ' M.'),
      meta: { kind: kind, py: '(' + s[2] + ' / ' + c + ') ** (1 / ' + pw + ')' } });
  };

  // ---------- general chemistry II (C2): free energy, electrochemistry, nuclear chemistry ----------
  // standard molar entropies in J/(mol·K), as general chemistry tables give them
  const gS0 = { 'N2(g)': 191.6, 'H2(g)': 130.7, 'NH3(g)': 192.8, 'O2(g)': 205.2, 'SO2(g)': 248.2, 'SO3(g)': 256.8, 'CO(g)': 197.7, 'CO2(g)': 213.8, 'H2O(g)': 188.8, 'H2O(l)': 70.0,
    'CH4(g)': 186.3, 'NO(g)': 210.8, 'NO2(g)': 240.1, 'C2H4(g)': 219.3, 'C2H6(g)': 229.2, 'C2H2(g)': 200.9, 'C3H8(g)': 270.3, 'C2H5OH(l)': 160.7 };
  const gEntropyRx = gThermo.filter(function (rx) { return rx.r.concat(rx.p).every(function (x) { return gS0[x[1]] != null; }); }).concat([
    { r: [[1, 'N2(g)'], [3, 'H2(g)']], p: [[2, 'NH3(g)']], what: 'the synthesis of ammonia' },
    { r: [[1, 'C2H4(g)'], [1, 'H2(g)']], p: [[1, 'C2H6(g)']], what: 'the hydrogenation of ethene' },
    { r: [[2, 'H2(g)'], [1, 'O2(g)']], p: [[2, 'H2O(l)']], what: 'the formation of liquid water' },
    { r: [[2, 'H2(g)'], [1, 'O2(g)']], p: [[2, 'H2O(g)']], what: 'the formation of water vapor' },
  ]);
  const gRJ = tex('R = 8.314\\ \\text{J/(mol·K)}');
  const gKJ = function (v, d) { return tex(gSigned(v, d) + '\\ \\text{kJ}'); };

  // C2-09 entropy and free energy
  G['C2-09'] = function (r) {
    const kind = r.pick(['free energy', 'crossover temperature', 'free energy from K', 'K from free energy', 'free energy at Q', 'entropy change']);
    if (kind === 'free energy' || kind === 'crossover temperature') {
      const sH = r.pick([1, -1]), sS = kind === 'crossover temperature' ? sH : r.pick([1, -1]), dH = sH * r.int(100, 2500) / 10, dS = sS * r.int(30, 300);
      if (kind === 'free energy') {
        const T = r.pick([273, 298, 310, 350, 400, 500, 600]), dG = dH - T * dS / 1000;
        if (Math.abs(dG) < 1) again();
        return num({ prompt: 'A process has ' + tex('\\Delta H = ' + gSigned(dH, 1) + '\\ \\text{kJ}') + ' and ' + tex('\\Delta S = ' + gSigned(dS, 0) + '\\ \\text{J/K}') + '. Find ' + tex('\\Delta G') + ' at ' + tex(T + '\\ \\text{K}') + ', in kJ. Give your answer to one decimal place.',
          answer: dG, dp: 1, unit: 'kJ', hints: ['$\\Delta G = \\Delta H - T\\Delta S$.', 'Convert $\\Delta S$ from J/K to kJ/K before you combine it with $\\Delta H$.'],
          why: tex('\\Delta G = ' + gSigned(dH, 1) + ' - (' + T + ')(' + gSigned(dS / 1000, 3) + ') = ' + gSigned(dG, 1)) + ' kJ. The process is ' + (dG < 0 ? 'spontaneous' : 'not spontaneous') + ' at this temperature.',
          meta: { kind: kind, py: 'chem.gibbs(' + dH + ', ' + dS + ', ' + T + ')' } });
      }
      const Tc = 1000 * dH / dS;
      if (Tc < 150 || Tc > 2000) again();
      return num({ prompt: 'A process has ' + tex('\\Delta H = ' + gSigned(dH, 1) + '\\ \\text{kJ}') + ' and ' + tex('\\Delta S = ' + gSigned(dS, 0) + '\\ \\text{J/K}') + '. At what temperature, in K, is ' + tex('\\Delta G = 0') +
          ', so that the process changes between spontaneous and nonspontaneous? Take ' + tex('\\Delta H') + ' and ' + tex('\\Delta S') + ' as constant.' + gSF3,
        answer: Tc, sf: 3, unit: 'K', hints: ['Set $\\Delta G = \\Delta H - T\\Delta S = 0$ and solve for $T$.', 'Put $\\Delta H$ and $\\Delta S$ in the same energy unit first.'],
        why: tex('T = \\dfrac{\\Delta H}{\\Delta S} = \\dfrac{' + fmtInt(Math.abs(dH) * 1000) + '\\ \\text{J}}{' + Math.abs(dS) + '\\ \\text{J/K}} = ' + tsg(Tc, 3)) + ' K. The process is spontaneous ' + (sH > 0 ? 'above' : 'below') + ' this temperature.',
        meta: { kind: kind, py: '1000 * ' + dH + ' / ' + dS } });
    }
    const T = r.pick([298, 310, 350, 400, 500]);
    if (kind === 'free energy from K') {
      const K = gE(r.int(10, 99), r.int(-13, 11)), dG = -R_J * T * Math.log(K) / 1000;
      if (Math.abs(dG) < 1) again();
      return num({ prompt: 'A reaction has ' + tex('K = ' + tsg(K, 2)) + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('\\Delta G^\\circ') + ' in kJ/mol. Use ' + tex('\\Delta G^\\circ = -RT\\ln K') + ' with ' + gRJ + '.' + gSF3,
        answer: dG, sf: 3, unit: 'kJ/mol', hints: ['Find $\\ln K$ first.', 'The result of $-RT\\ln K$ is in J/mol: divide by 1000.', 'When $K$ is less than 1, $\\Delta G^\\circ$ is positive.'],
        why: tex('\\ln K = ' + tsg(Math.log(K), 4)) + ', so ' + tex('\\Delta G^\\circ = -(8.314)(' + T + ')(' + tsg(Math.log(K), 4) + ') = ' + tsg(dG * 1000, 3) + '\\ \\text{J/mol} = ' + tsg(dG, 3)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.dG_from_K(' + K + ', ' + T + ')' } });
    }
    if (kind === 'K from free energy') {
      const dG = r.pick([1, -1]) * r.int(10, 400) / 10, K = Math.exp(-dG * 1000 / (R_J * T));
      return num({ prompt: 'A reaction has ' + tex('\\Delta G^\\circ = ' + gSigned(dG, 1) + '\\ \\text{kJ/mol}') + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('K') + '. Use ' + tex('K = e^{-\\Delta G^\\circ/RT}') + ' with ' + gRJ + '.' + gSF2 + gSci(K, 2),
        answer: K, sf: 2, hints: ['Convert $\\Delta G^\\circ$ to J/mol so that it matches $R$.', 'Work out the exponent $-\\Delta G^\\circ/(RT)$ first, then raise $e$ to it.'],
        why: tex('-\\dfrac{\\Delta G^\\circ}{RT} = -\\dfrac{' + fmtInt(roundTo(dG * 1000, 0)) + '}{(8.314)(' + T + ')} = ' + tsg(-dG * 1000 / (R_J * T), 4)) + ', so ' + tex('K = e^{' + tsg(-dG * 1000 / (R_J * T), 4) + '} = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: 'chem.K_from_dG(' + dG + ', ' + T + ')' } });
    }
    if (kind === 'free energy at Q') {
      const dG0 = r.pick([1, -1]) * r.int(50, 400) / 10, Q = gE(r.int(10, 99), r.int(-7, 2)), dG = dG0 + R_J * T * Math.log(Q) / 1000;
      if (Math.abs(dG) < 1) again();
      return num({ prompt: 'A reaction has ' + tex('\\Delta G^\\circ = ' + gSigned(dG0, 1) + '\\ \\text{kJ/mol}') + '. Find ' + tex('\\Delta G') + ' in kJ/mol at ' + tex(T + '\\ \\text{K}') + ' when the reaction quotient is ' + tex('Q = ' + tsg(Q, 2)) + '. Use ' +
          tex('\\Delta G = \\Delta G^\\circ + RT\\ln Q') + ' with ' + gRJ + '. Give your answer to one decimal place.',
        answer: dG, dp: 1, unit: 'kJ/mol', hints: ['Work out $RT\\ln Q$ in J/mol, then divide by 1000 to get kJ/mol.', 'Add it to $\\Delta G^\\circ$, keeping the signs.'],
        why: tex('RT\\ln Q = (8.314)(' + T + ')(' + tsg(Math.log(Q), 4) + ') = ' + tsg(R_J * T * Math.log(Q), 4) + '\\ \\text{J/mol} = ' + gSigned(R_J * T * Math.log(Q) / 1000, 1) + '\\ \\text{kJ/mol}') + ', so ' +
          tex('\\Delta G = ' + gSigned(dG0, 1) + ' + (' + gSigned(R_J * T * Math.log(Q) / 1000, 1) + ') = ' + gSigned(dG, 1)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.dG_nonstandard(' + dG0 + ', ' + Q + ', ' + T + ')' } });
    }
    const rx = r.pick(gEntropyRx), sp = [];
    rx.r.concat(rx.p).forEach(function (x) { if (sp.indexOf(x[1]) < 0) sp.push(x[1]); });
    const sum = function (xs) { return xs.reduce(function (t, x) { return t + x[0] * gS0[x[1]]; }, 0); }, dS = sum(rx.p) - sum(rx.r);
    const term = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] : '') + '(' + fx(gS0[x[1]], 1) + ')'; }).join(' + '); };
    const gas = function (xs) { return xs.reduce(function (t, x) { return t + (/\(g\)$/.test(x[1]) ? x[0] : 0); }, 0); }, dGas = gas(rx.p) - gas(rx.r);
    return num({ prompt: 'Find ' + tex('\\Delta S^\\circ') + ', in J/K, for ' + rx.what + ' as written: ' + gThermoEq(rx) + '. Use these standard molar entropies in J/(mol·K): ' +
        sp.map(function (x) { return tex(gSp(x) + '\\ ' + fx(gS0[x], 1)); }).join('; ') + '. Give your answer to one decimal place.',
      answer: dS, dp: 1, unit: 'J/K', hints: ['Add the entropies of the products, each times its coefficient, and subtract the same sum for the reactants.', 'Elements do not have zero entropy: include every species.'],
      why: tex('\\Delta S^\\circ = [' + term(rx.p) + '] - [' + term(rx.r) + '] = ' + gSigned(dS, 1)) + ' J/K.' + (dGas * dS > 0 ? (dS < 0 ? ' The entropy falls because the reaction makes fewer moles of gas than it uses.'
        : ' The entropy rises because the reaction makes more moles of gas than it uses.') : ''),
      meta: { kind: kind, py: '(' + rx.p.map(function (x) { return x[0] + ' * ' + gS0[x[1]]; }).join(' + ') + ') - (' + rx.r.map(function (x) { return x[0] + ' * ' + gS0[x[1]]; }).join(' + ') + ')' } });
  };

  const gGcd = function (a, b) { return b ? gGcd(b, a % b) : a; };
  const gHalf = function (c) { return tex(tf(c[0]) + '/' + tf(c[1])); };
  const gE0 = function (v) { return tex('E^\\circ = ' + gSigned(v, 2) + '\\ \\text{V}'); };
  // a cell from two couples: the higher reduction potential is the cathode
  const gCell = function (r) {
    const two = r.shuffle(gCouples).slice(0, 2), cat = two[0][3] > two[1][3] ? two[0] : two[1], an = cat === two[0] ? two[1] : two[0];
    const n = cat[2] * an[2] / gGcd(cat[2], an[2]), kc = n / cat[2], ka = n / an[2], E = cat[3] - an[3];
    const co = function (k) { return k > 1 ? k + '\\,' : ''; };
    return { first: two[0], second: two[1], cat: cat, an: an, n: n, kc: kc, ka: ka, E: E,
      eq: tex(co(kc) + tf(cat[0]) + ' + ' + co(ka) + tf(an[1]) + ' \\to ' + co(kc) + tf(cat[1]) + ' + ' + co(ka) + tf(an[0])) };
  };
  const gFar = tex('F = 96\\,485\\ \\text{C/mol}');
  // metals plated from solution: [ion, metal, electrons, symbol]
  const gPlate = [['Cu^2+', 'copper', 2, 'Cu'], ['Ag^+', 'silver', 1, 'Ag'], ['Ni^2+', 'nickel', 2, 'Ni'], ['Zn^2+', 'zinc', 2, 'Zn'], ['Al^3+', 'aluminum', 3, 'Al'], ['Cr^3+', 'chromium', 3, 'Cr'], ['Au^3+', 'gold', 3, 'Au']];

  // C2-10 electrochemistry
  G['C2-10'] = function (r) {
    const kind = r.pick(['cell potential', 'free energy', 'Nernst', 'Nernst', 'electrolysis', 'log K']);
    if (kind === 'electrolysis') {
      const mt = r.pick(gPlate), Mm = mm(mt[3]), I = r.step(0.50, 10.0, 0.25), tm = r.pick([10.0, 15.0, 20.0, 30.0, 45.0, 60.0, 90.0, 120.0]), g = I * tm * 60 / (mt[2] * FARADAY) * Mm;
      return num({ prompt: 'A current of ' + tex(fx(I, 2) + '\\ \\text{A}') + ' passes through a solution of ' + tex(tf(mt[0])) + ' for ' + tex(fx(tm, 1) + '\\ \\text{min}') + '. What mass of ' + mt[1] + ' is deposited? Use ' +
          tex('M(\\text{' + mt[3] + '}) = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and ' + gFar + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Charge is current times time in seconds.', 'Divide the charge by $F$ to get moles of electrons.', 'Each ' + tex(tf(mt[0])) + ' ion needs ' + mt[2] + ' electron' + (mt[2] > 1 ? 's' : '') + '.'],
        why: 'Charge: ' + tex(fx(I, 2) + ' \\times ' + fx(tm * 60, 0) + '\\ \\text{s} = ' + tsg(I * tm * 60, 4) + '\\ \\text{C}') + '. Moles of electrons: ' + tex(tsg(I * tm * 60, 4) + ' / 96\\,485 = ' + tsg(I * tm * 60 / FARADAY, 4)) + '. Moles of ' + mt[1] + ': ' +
          tex(tsg(I * tm * 60 / FARADAY, 4) + ' / ' + mt[2] + ' = ' + tsg(I * tm * 60 / FARADAY / mt[2], 4)) + ', which is ' + tex(tsg(I * tm * 60 / FARADAY / mt[2], 4) + ' \\times ' + fx(Mm, 3) + ' = ' + tsg(g, 3)) + ' g.',
        meta: { kind: kind, py: 'chem.electrolysis_mass(' + I + ', ' + tm + ' * 60, ' + Mm + ', ' + mt[2] + ')' } });
    }
    const c = gCell(r);
    if (c.E < 0.05) again();
    if (kind === 'cell potential') {
      return num({ prompt: 'A galvanic cell joins a ' + gHalf(c.first) + ' half-cell (' + gE0(c.first[3]) + ') to a ' + gHalf(c.second) + ' half-cell (' + gE0(c.second[3]) + '). Find ' + tex('E^\\circ_\\text{cell}') + ' in volts.' + gDP2,
        answer: c.E, dp: 2, unit: 'V', hints: ['The half-cell with the higher reduction potential is the cathode.', '$E^\\circ_\\text{cell} = E^\\circ_\\text{cathode} - E^\\circ_\\text{anode}$. Do not multiply a potential by a coefficient.'],
        why: 'The ' + gHalf(c.cat) + ' couple has the higher reduction potential, so it is the cathode and ' + c.an[4] + ' is oxidized at the anode. ' + tex('E^\\circ_\\text{cell} = ' + gSigned(c.cat[3], 2) + ' - (' + gSigned(c.an[3], 2) + ') = ' + fx(c.E, 2)) + ' V.',
        meta: { kind: kind, py: c.cat[3] + ' - (' + c.an[3] + ')' } });
    }
    if (kind === 'free energy') {
      const dG = -c.n * FARADAY * c.E / 1000;
      return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find ' + tex('\\Delta G^\\circ') + ' in kJ for the reaction as written. Use ' + tex('\\Delta G^\\circ = -nFE^\\circ') + ' with ' + gFar + '.' + gSF3,
        answer: dG, sf: 3, unit: 'kJ', hints: ['Count the electrons transferred in the balanced equation: each ' + tex(tf(c.cat[0])) + ' ion gains ' + c.cat[2] + '.', 'Here $n = ' + c.n + '$.', 'A volt times a coulomb is a joule: divide by 1000 for kJ.'],
        why: 'The equation moves ' + c.n + ' electron' + (c.n > 1 ? 's' : '') + ', so ' + tex('\\Delta G^\\circ = -(' + c.n + ')(96\\,485)(' + fx(c.E, 2) + ') = ' + tsg(dG * 1000, 3) + '\\ \\text{J} = ' + tsg(dG, 3)) + ' kJ.',
        meta: { kind: kind, py: 'chem.dG_from_E(' + c.n + ', ' + roundTo(c.E, 2) + ')' } });
    }
    if (kind === 'log K') {
      const lk = c.n * c.E / 0.0592;
      if (lk > 40) again();
      return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find ' + tex('\\log K') + ' for the reaction at ' + gDeg('25') + '. Use ' + tex('\\log K = \\dfrac{nE^\\circ}{0.0592}') + '. Give your answer to one decimal place.',
        answer: lk, dp: 1, tol: 0.1, hints: ['Count the electrons transferred in the balanced equation.', 'Here $n = ' + c.n + '$.'],
        why: tex('\\log K = \\dfrac{(' + c.n + ')(' + fx(c.E, 2) + ')}{0.0592} = ' + fx(lk, 1)) + ', so $K$ is about ' + tex('10^{' + fx(lk, 0) + '}') + ': the reaction goes essentially to completion.',
        meta: { kind: kind, py: c.n + ' * ' + roundTo(c.E, 2) + ' / 0.0592' } });
    }
    const cc = r.pick([1.0, 0.50, 0.10, 0.050, 0.010, 0.0010]), ca = r.pick([1.0, 0.50, 0.10, 0.050, 0.010, 0.0010]);
    const Q = Math.pow(ca, c.ka) / Math.pow(cc, c.kc), E = c.E - 0.0592 / c.n * Math.log10(Q);
    if (Math.abs(E - c.E) < 0.01) again();
    const qs = '\\dfrac{[' + tf(c.an[0]) + ']' + (c.ka > 1 ? '^' + c.ka : '') + '}{[' + tf(c.cat[0]) + ']' + (c.kc > 1 ? '^' + c.kc : '') + '}';
    const qv = '\\dfrac{(' + tsg(ca, 2) + ')' + (c.ka > 1 ? '^' + c.ka : '') + '}{(' + tsg(cc, 2) + ')' + (c.kc > 1 ? '^' + c.kc : '') + '}';
    return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find the cell potential at ' + gDeg('25') + ' when ' + tex('[' + tf(c.an[0]) + '] = ' + tsg(ca, 2) + '\\ \\text{M}') + ' and ' +
        tex('[' + tf(c.cat[0]) + '] = ' + tsg(cc, 2) + '\\ \\text{M}') + '. Use ' + tex('E = E^\\circ - \\dfrac{0.0592}{n}\\log Q') + '.' + gDP2,
      answer: E, dp: 2, unit: 'V', hints: ['Pure metals do not appear in $Q$: only the ions do, products over reactants, each raised to its coefficient.', 'Here ' + tex('Q = ' + qs) + ' and $n = ' + c.n + '$.',
        'When $Q$ is less than 1 the potential is higher than $E^\\circ$; when $Q$ is greater than 1 it is lower.'],
      why: tex('Q = ' + qs + ' = ' + qv + ' = ' + tsg(Q, 3)) + ' and $n = ' + c.n + '$, so ' + tex('E = ' + fx(c.E, 2) + ' - \\dfrac{0.0592}{' + c.n + '}\\log(' + tsg(Q, 3) + ') = ' + fx(E, 2)) + ' V.',
      meta: { kind: kind, py: 'chem.nernst(' + roundTo(c.E, 2) + ', ' + c.n + ', ' + ca + ' ** ' + c.ka + ' / ' + cc + ' ** ' + c.kc + ')' } });
  };

  // nuclides with the half-lives tables give: [name, half-life, unit]
  const gNuclides = [['iodine-131', 8.02, 'd'], ['fluorine-18', 110, 'min'], ['cobalt-60', 5.27, 'y'], ['technetium-99m', 6.01, 'h'], ['cesium-137', 30.1, 'y'], ['strontium-90', 28.8, 'y'],
    ['phosphorus-32', 14.3, 'd'], ['iodine-123', 13.2, 'h'], ['hydrogen-3 (tritium)', 12.3, 'y'], ['radon-222', 3.82, 'd'], ['sodium-24', 15.0, 'h']];
  // decays: [nuclide, Z, A, kind]
  const gDecays = [['uranium-238', 92, 238, 'alpha'], ['radium-226', 88, 226, 'alpha'], ['polonium-210', 84, 210, 'alpha'], ['radon-222', 86, 222, 'alpha'], ['americium-241', 95, 241, 'alpha'], ['thorium-232', 90, 232, 'alpha'],
    ['iodine-131', 53, 131, 'beta'], ['carbon-14', 6, 14, 'beta'], ['strontium-90', 38, 90, 'beta'], ['cobalt-60', 27, 60, 'beta'], ['phosphorus-32', 15, 32, 'beta'], ['cesium-137', 55, 137, 'beta'], ['hydrogen-3 (tritium)', 1, 3, 'beta'],
    ['fluorine-18', 9, 18, 'positron'], ['carbon-11', 6, 11, 'positron'], ['nitrogen-13', 7, 13, 'positron'], ['oxygen-15', 8, 15, 'positron'], ['sodium-22', 11, 22, 'positron']];
  const gDecayWord = { alpha: 'alpha emission', beta: 'beta-minus emission', positron: 'positron emission' };
  const gHL = function (nu) { return tex('t_{1/2} = ' + nu[1] + '\\ \\text{' + nu[2] + '}'); };
  const gTimeWord = { d: 'days', h: 'hours', min: 'minutes', y: 'years' };

  // C2-11 nuclear chemistry
  G['C2-11'] = function (r) {
    const kind = r.pick(['percent remaining', 'activity', 'decay constant', 'time to fall', 'carbon dating', 'daughter']);
    if (kind === 'daughter') {
      const d = r.pick(gDecays), askZ = r.int(0, 1) === 1, dZ = d[3] === 'alpha' ? -2 : d[3] === 'beta' ? 1 : -1, dA = d[3] === 'alpha' ? -4 : 0;
      const rule = d[3] === 'alpha' ? 'An alpha particle carries away 2 protons and 2 neutrons, so the atomic number falls by 2 and the mass number by 4.'
        : d[3] === 'beta' ? 'In beta-minus decay a neutron becomes a proton, so the atomic number rises by 1 and the mass number stays the same.'
          : 'In positron emission a proton becomes a neutron, so the atomic number falls by 1 and the mass number stays the same.';
      return num({ prompt: gCap(d[0]) + ' (' + tex('Z = ' + d[1]) + ') decays by ' + gDecayWord[d[3]] + '. What is the ' + (askZ ? 'atomic' : 'mass') + ' number of the daughter nuclide?',
        answer: askZ ? d[1] + dZ : d[2] + dA, hints: ['Mass number and charge are both conserved in a nuclear equation.', d[3] === 'alpha' ? 'An alpha particle is a helium-4 nucleus.' : d[3] === 'beta' ? 'A beta-minus particle is an electron, with charge $-1$ and mass number 0.' : 'A positron has charge $+1$ and mass number 0.'],
        why: rule + ' The daughter has ' + tex('Z = ' + (d[1] + dZ)) + ' and ' + tex('A = ' + (d[2] + dA)) + '.',
        meta: { kind: kind + ' ' + d[3], py: askZ ? d[1] + ' + ' + dZ : d[2] + ' + ' + dA } });
    }
    if (kind === 'carbon dating') {
      const p = r.int(50, 950) / 10, age = 5730 * Math.log(100 / p) / Math.LN2;
      return num({ prompt: 'A piece of wood has ' + fx(p, 1) + '% of the carbon-14 activity of living wood. Find its age in years. Carbon-14 has ' + tex('t_{1/2} = 5730\\ \\text{y}') + '.' + gSF3 + gSci(age, 3),
        answer: age, sf: 3, unit: 'y', hints: ['The fraction remaining is $(1/2)^{t/t_{1/2}}$.', 'Take logarithms: $t = t_{1/2}\\,\\dfrac{\\ln(N_0/N)}{\\ln 2}$.'],
        why: tex('t = 5730 \\times \\dfrac{\\ln(100/' + fx(p, 1) + ')}{\\ln 2} = 5730 \\times ' + tsg(Math.log(100 / p) / Math.LN2, 4) + ' = ' + tsg(age, 3)) + ' y.',
        meta: { kind: kind, py: '5730 * math.log(100 / ' + p + ') / math.log(2)' } });
    }
    const nu = r.pick(gNuclides), th = nu[1], u = nu[2];
    if (kind === 'decay constant') {
      const lam = Math.LN2 / th;
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. Find its decay constant in ' + tex('\\text{' + u + '}^{-1}') + '.' + gSF3 + gSci(lam, 3),
        answer: lam, sf: 3, unit: u + '^-1', hints: ['$\\lambda = \\ln 2 / t_{1/2} = 0.693/t_{1/2}$.'],
        why: tex('\\lambda = \\dfrac{0.693}{' + th + '} = ' + tsg(lam, 3)) + ' ' + u + '$^{-1}$.',
        meta: { kind: kind, py: 'math.log(2) / ' + th } });
    }
    if (kind === 'time to fall') {
      const p = r.int(2, 90), t = th * Math.log(100 / p) / Math.LN2;
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. How long, in ' + gTimeWord[u] + ', does it take for the activity of a sample to fall to ' + p + '% of its starting value?' + gSF3,
        answer: t, sf: 3, unit: u, hints: ['The fraction remaining is $(1/2)^{t/t_{1/2}}$.', 'Take logarithms: $t = t_{1/2}\\,\\dfrac{\\ln(A_0/A)}{\\ln 2}$.'],
        why: tex('t = ' + th + ' \\times \\dfrac{\\ln(100/' + p + ')}{\\ln 2} = ' + th + ' \\times ' + tsg(Math.log(100 / p) / Math.LN2, 4) + ' = ' + tsg(t, 3)) + ' ' + u + '.',
        meta: { kind: kind, py: th + ' * math.log(100 / ' + p + ') / math.log(2)' } });
    }
    const t = Number(sg(th * r.int(20, 400) / 100, 3)), frac = Math.pow(0.5, t / th);
    if (frac < 0.01) again();
    if (kind === 'percent remaining') {
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. What percent of a sample remains after ' + tex(t + '\\ \\text{' + u + '}') + '?' + gSF3,
        answer: 100 * frac, sf: 3, unit: '%', hints: ['Find how many half-lives have passed: $t/t_{1/2}$. It need not be a whole number.', 'The fraction remaining is $(1/2)^{t/t_{1/2}}$.'],
        why: tex('\\dfrac{t}{t_{1/2}} = \\dfrac{' + t + '}{' + th + '} = ' + tsg(t / th, 4)) + ' half-lives, so the fraction remaining is ' + tex('(1/2)^{' + tsg(t / th, 4) + '} = ' + tsg(frac, 3)) + ', or ' + tex(tsg(100 * frac, 3) + '\\%') + '.',
        meta: { kind: kind, py: '100 * 0.5 ** (' + t + ' / ' + th + ')' } });
    }
    const A0 = r.int(50, 900), A = A0 * frac;
    return num({ prompt: 'A sample of ' + nu[0] + ' (' + gHL(nu) + ') has an activity of ' + tex(A0 + '\\ \\text{MBq}') + '. What is its activity after ' + tex(t + '\\ \\text{' + u + '}') + '?' + gSF3,
      answer: A, sf: 3, unit: 'MBq', hints: ['Activity falls in the same way as the number of nuclei: by half in each half-life.', '$A = A_0(1/2)^{t/t_{1/2}}$.'],
      why: tex('\\dfrac{t}{t_{1/2}} = \\dfrac{' + t + '}{' + th + '} = ' + tsg(t / th, 4)) + ', so ' + tex('A = ' + A0 + ' \\times (1/2)^{' + tsg(t / th, 4) + '} = ' + tsg(A, 3)) + ' MBq.',
      meta: { kind: kind, py: 'chem.first_order(' + A0 + ', math.log(2) / ' + th + ', ' + t + ')' } });
  };

  // ---------- structures to click and to count: the structure engine works out every key ----------
  // Compounds drawn without stereochemistry: [name, SMILES]. Names are current IUPAC names (butan-2-ol), with the
  // everyday name where that is the one a learner meets.
  const gMols = [
    ['2-methylbutane', 'CCC(C)C'], ['2,2-dimethylbutane', 'CCC(C)(C)C'], ['2,3-dimethylbutane', 'CC(C)C(C)C'], ['2-methylpentane', 'CCCC(C)C'], ['2,4-dimethylpentane', 'CC(C)CC(C)C'],
    ['methylcyclohexane', 'CC1CCCCC1'], ['1,1-dimethylcyclohexane', 'CC1(C)CCCCC1'], ['2-methylpropene', 'CC(C)=C'], ['2-methylbut-2-ene', 'CC=C(C)C'], ['hex-1-ene', 'C=CCCCC'], ['cyclohexene', 'C1=CCCCC1'],
    ['cyclohexa-1,4-diene', 'C1C=CCC=C1'], ['hex-1-yne', 'C#CCCCC'], ['pent-2-yne', 'CC#CCC'], ['propene', 'CC=C'], ['propyne', 'CC#C'], ['3-methylbut-1-yne', 'CC(C)C#C'], ['penta-1,2-diene', 'C=C=CCC'],
    ['pent-1-en-4-yne', 'C=CCC#C'], ['hex-1-en-5-yne', 'C=CCCC#C'],
    ['propan-2-ol', 'CC(C)O'], ['butan-1-ol', 'CCCCO'], ['2-methylpropan-2-ol', 'CC(C)(C)O'], ['pentan-3-ol', 'CCC(O)CC'], ['cyclopentanol', 'OC1CCCC1'], ['butane-1,4-diol', 'OCCCCO'],
    ['diethyl ether', 'CCOCC'], ['oxolane (tetrahydrofuran)', 'C1CCOC1'], ['2-methoxy-2-methylpropane', 'COC(C)(C)C'], ['1,2-dimethoxyethane', 'COCCOC'],
    ['phenylmethanol', 'OCc1ccccc1'], ['2-phenylpropan-2-ol', 'CC(C)(O)c1ccccc1'], ['phenol', 'Oc1ccccc1'], ['4-methylphenol', 'Cc1ccc(O)cc1'], ['methoxybenzene', 'COc1ccccc1'], ['1-methoxy-4-methylbenzene', 'COc1ccc(C)cc1'],
    ['propanal', 'CCC=O'], ['butanal', 'CCCC=O'], ['3-methylbutanal', 'CC(C)CC=O'], ['acetone', 'CC(C)=O'], ['butan-2-one', 'CCC(C)=O'], ['hexan-2-one', 'CCCCC(C)=O'], ['heptan-4-one', 'CCCC(=O)CCC'],
    ['3,3-dimethylbutan-2-one', 'CC(=O)C(C)(C)C'], ['pentane-2,4-dione', 'CC(=O)CC(C)=O'], ['4-methylpent-3-en-2-one', 'CC(=O)C=C(C)C'], ['but-3-en-2-one', 'CC(=O)C=C'], ['but-3-yn-2-one', 'CC(=O)C#C'],
    ['cyclopentanone', 'O=C1CCCC1'], ['1-phenylethanone', 'CC(=O)c1ccccc1'], ['benzaldehyde', 'O=Cc1ccccc1'],
    ['acetic acid', 'CC(=O)O'], ['propanoic acid', 'CCC(=O)O'], ['2-methylpropanoic acid', 'CC(C)C(=O)O'], ['hexanedioic acid', 'OC(=O)CCCCC(O)=O'], ['benzoic acid', 'OC(=O)c1ccccc1'], ['4-methylbenzoic acid', 'Cc1ccc(cc1)C(O)=O'],
    ['methyl acetate', 'COC(C)=O'], ['ethyl acetate', 'CCOC(C)=O'], ['propyl acetate', 'CCCOC(C)=O'], ['propan-2-yl acetate', 'CC(C)OC(C)=O'], ['2-methylpropyl acetate', 'CC(C)COC(C)=O'], ['3-methylbutyl acetate', 'CC(C)CCOC(C)=O'],
    ['benzyl acetate', 'CC(=O)OCc1ccccc1'], ['methyl benzoate', 'COC(=O)c1ccccc1'], ['ethyl benzoate', 'CCOC(=O)c1ccccc1'], ['methyl 4-methylbenzoate', 'COC(=O)c1ccc(C)cc1'], ['diethyl propanedioate', 'CCOC(=O)CC(=O)OCC'],
    ['N-methylacetamide', 'CNC(C)=O'], ['N,N-dimethylformamide', 'CN(C)C=O'], ['propanamide', 'CCC(N)=O'], ['N-phenylacetamide', 'CC(=O)Nc1ccccc1'], ['acetic anhydride', 'CC(=O)OC(C)=O'], ['propanoyl chloride', 'CCC(=O)Cl'],
    ['propan-1-amine', 'CCCN'], ['N-ethylethanamine', 'CCNCC'], ['N,N-diethylethanamine', 'CCN(CC)CC'], ['aniline', 'Nc1ccccc1'], ['acetonitrile', 'CC#N'], ['propanenitrile', 'CCC#N'], ['prop-2-enenitrile', 'C=CC#N'], ['benzonitrile', 'N#Cc1ccccc1'],
    ['bromoethane', 'CCBr'], ['1-bromobutane', 'CCCCBr'], ['2-chloropropane', 'CC(C)Cl'], ['2-bromo-2-methylpropane', 'CC(C)(C)Br'], ['2-chloro-2-methylbutane', 'CCC(C)(C)Cl'], ['1,3-dichloropropane', 'ClCCCCl'],
    ['1-bromo-3-chloropropane', 'ClCCCBr'], ['1,2-dibromoethane', 'BrCCBr'], ['chlorobenzene', 'Clc1ccccc1'], ['1,2-dichlorobenzene', 'Clc1ccccc1Cl'], ['1,3-dichlorobenzene', 'Clc1cccc(Cl)c1'], ['1,4-dichlorobenzene', 'Clc1ccc(Cl)cc1'],
    ['1-chloro-4-methylbenzene', 'Cc1ccc(Cl)cc1'], ['nitrobenzene', '[O-][N+](=O)c1ccccc1'],
    ['methylbenzene', 'Cc1ccccc1'], ['ethylbenzene', 'CCc1ccccc1'], ['1,2-dimethylbenzene', 'Cc1ccccc1C'], ['1,3-dimethylbenzene', 'Cc1cccc(C)c1'], ['1,3,5-trimethylbenzene', 'Cc1cc(C)cc(C)c1'], ['1-ethyl-4-methylbenzene', 'CCc1ccc(C)cc1'],
    ['propan-2-ylbenzene', 'CC(C)c1ccccc1'], ['tert-butylbenzene', 'CC(C)(C)c1ccccc1'], ['ethenylbenzene', 'C=Cc1ccccc1'], ['ethynylbenzene', 'C#Cc1ccccc1'], ['naphthalene', 'c1ccc2ccccc2c1'], ['biphenyl', 'c1ccc(cc1)c1ccccc1'],
    ['diphenylmethane', 'C(c1ccccc1)c1ccccc1'],
    ['4-methoxybenzaldehyde', 'COc1ccc(C=O)cc1'], ['4-hydroxybenzaldehyde', 'O=Cc1ccc(O)cc1'], ['1-(4-methoxyphenyl)ethanone', 'COc1ccc(cc1)C(C)=O'], ['4-aminobenzoic acid', 'Nc1ccc(cc1)C(O)=O'], ['4-nitrophenol', '[O-][N+](=O)c1ccc(O)cc1'],
    ['4-aminophenol', 'Nc1ccc(O)cc1'], ['2-hydroxybenzoic acid (salicylic acid)', 'OC(=O)c1ccccc1O'], ['methyl 2-hydroxybenzoate', 'COC(=O)c1ccccc1O'], ['ethyl 4-aminobenzoate (benzocaine)', 'CCOC(=O)c1ccc(N)cc1'],
    ['ethyl 4-nitrobenzoate', 'CCOC(=O)c1ccc(cc1)[N+]([O-])=O'], ['vanillin', 'COc1cc(C=O)ccc1O'], ['eugenol', 'COc1cc(CC=C)ccc1O'], ['paracetamol', 'CC(=O)Nc1ccc(O)cc1'], ['aspirin', 'CC(=O)Oc1ccccc1C(=O)O'],
    ['lidocaine', 'CCN(CC)CC(=O)Nc1c(C)cccc1C'], ['dopamine', 'NCCc1ccc(O)c(O)c1'], ['citric acid', 'OC(=O)CC(O)(CC(=O)O)C(=O)O'],
  ];
  // Compounds drawn without stereochemistry that have chirality centers (for finding and counting the centers)
  const gFlatChiral = [['butan-2-ol', 'CCC(C)O'], ['2-chlorobutane', 'CCC(C)Cl'], ['3-methylhexane', 'CCC(C)CCC'], ['2-methylbutan-1-ol', 'CCC(C)CO'], ['pentan-2-ol', 'CCCC(C)O'], ['1-phenylethanol', 'CC(O)c1ccccc1'],
    ['alanine', 'NC(C)C(=O)O'], ['lactic acid', 'CC(O)C(=O)O'], ['serine', 'NC(CO)C(=O)O'], ['cysteine', 'NC(CS)C(=O)O'], ['phenylalanine', 'NC(Cc1ccccc1)C(=O)O'], ['tyrosine', 'NC(Cc1ccc(O)cc1)C(=O)O'],
    ['threonine', 'CC(O)C(N)C(=O)O'], ['isoleucine', 'CCC(C)C(N)C(=O)O'], ['malic acid', 'OC(CC(=O)O)C(=O)O'], ['tartaric acid', 'OC(C(O)C(=O)O)C(=O)O'], ['2,3-dibromobutane', 'CC(Br)C(Br)C'], ['2-bromo-3-chlorobutane', 'CC(Br)C(C)Cl'],
    ['ibuprofen', 'CC(C)Cc1ccc(cc1)C(C)C(=O)O'], ['adrenaline', 'CNCC(O)c1ccc(O)c(O)c1'], ['carvone', 'CC1=CCC(CC1=O)C(C)=C'], ['limonene', 'CC1=CCC(CC1)C(C)=C'], ['menthol', 'CC1CCC(C(C1)O)C(C)C'], ['3-methylcyclohexanone', 'CC1CCCC(=O)C1'],
    ['2-methylcyclohexanol', 'CC1CCCCC1O'], ['1,2-dimethylcyclohexane', 'CC1CCCCC1C'], ['glucose (the ring form)', 'OCC1OC(O)C(O)C(O)C1O'], ['ribose (the ring form)', 'OCC1OC(O)C(O)C1O'], ['nicotine', 'CN1CCCC1c1cccnc1'], ['proline', 'OC(=O)C1CCCN1'],
    ['glyceraldehyde', 'OCC(O)C=O'], ['erythrose', 'OCC(O)C(O)C=O'], ['citronellal', 'CC(CCC=C(C)C)CC=O'], ['linalool', 'CC(C)=CCCC(C)(O)C=C'], ['2-phenylpropanoic acid', 'CC(C(=O)O)c1ccccc1'], ['naproxen', 'COc1ccc2cc(ccc2c1)C(C)C(O)=O'],
    ['propranolol', 'CC(C)NCC(O)COc1cccc2ccccc12'], ['chloramphenicol', 'O=C(NC(CO)C(O)c1ccc(cc1)[N+]([O-])=O)C(Cl)Cl'], ['aspartame', 'COC(=O)C(Cc1ccccc1)NC(=O)C(N)CC(=O)O'], ['ephedrine', 'CC(NC)C(O)c1ccccc1']];
  // One stereoisomer of each, drawn with wedges (for assigning R and S): [name, SMILES]
  const gStereo = [['butan-2-ol', 'C[C@H](O)CC'], ['butan-2-ol', 'C[C@@H](O)CC'], ['2-chlorobutane', 'C[C@H](Cl)CC'], ['2-bromobutane', 'C[C@@H](Br)CC'], ['alanine', 'N[C@@H](C)C(=O)O'], ['alanine', 'N[C@H](C)C(=O)O'],
    ['lactic acid', 'C[C@H](O)C(=O)O'], ['lactic acid', 'C[C@@H](O)C(=O)O'], ['2-methylbutan-1-ol', 'CC[C@H](C)CO'], ['1-phenylethanol', 'C[C@H](O)c1ccccc1'], ['1-phenylethanamine', 'C[C@@H](N)c1ccccc1'],
    ['2-chloropropanoic acid', 'C[C@H](Cl)C(=O)O'], ['3-methylhexane', 'CC[C@H](C)CCC'], ['glyceraldehyde', 'OC[C@@H](O)C=O'], ['glyceraldehyde', 'OC[C@H](O)C=O'], ['butan-2-amine', 'C[C@H](N)CC'],
    ['ibuprofen', 'CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O'], ['carvone', 'CC1=CC[C@@H](CC1=O)C(C)=C'], ['limonene', 'CC1=CC[C@@H](CC1)C(C)=C'], ['serine', 'N[C@@H](CO)C(=O)O'], ['cysteine', 'N[C@@H](CS)C(=O)O'],
    ['phenylalanine', 'N[C@@H](Cc1ccccc1)C(=O)O'], ['3-methylcyclohexanone', 'C[C@H]1CCCC(=O)C1'], ['naproxen', 'COc1ccc2cc(ccc2c1)[C@H](C)C(O)=O'], ['adrenaline', 'CNC[C@H](O)c1ccc(O)c(O)c1'], ['pentan-2-ol', 'CCC[C@H](C)O'],
    ['hexan-3-ol', 'CC[C@H](O)CCC'], ['proline', 'OC(=O)[C@@H]1CCCN1'], ['nicotine', 'CN1CCC[C@H]1c1cccnc1'], ['citronellal', 'C[C@@H](CCC=C(C)C)CC=O'], ['methyl lactate', 'C[C@H](O)C(=O)OC'], ['3-hydroxybutanoic acid', 'C[C@@H](O)CC(=O)O'],
    ['2-phenylpropanoic acid', 'C[C@@H](C(=O)O)c1ccccc1'], ['propranolol', 'CC(C)NC[C@H](O)COc1cccc2ccccc12'], ['linalool', 'CC(C)=CCC[C@@](C)(O)C=C'],
    ['threonine', 'C[C@@H](O)[C@H](N)C(=O)O'], ['isoleucine', 'CC[C@H](C)[C@H](N)C(=O)O'], ['tartaric acid', 'O[C@H]([C@@H](O)C(=O)O)C(=O)O'], ['tartaric acid', 'O[C@@H]([C@@H](O)C(=O)O)C(=O)O'], ['2,3-dibromobutane', 'C[C@H](Br)[C@H](Br)C'],
    ['2,3-dibromobutane', 'C[C@H](Br)[C@@H](Br)C'], ['menthol', 'C[C@@H]1CC[C@H]([C@@H](C1)O)C(C)C'], ['ephedrine', 'C[C@H](NC)[C@H](O)c1ccccc1'], ['glucose (the ring form)', 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O'],
    ['ribose (the ring form)', 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H]1O'], ['1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@H]1C'], ['1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@@H]1C'], ['2-methylcyclohexanol', 'C[C@H]1CCCC[C@@H]1O'],
    ['2-chloro-3-methylpentane', 'CC[C@H](C)[C@H](C)Cl'], ['4-hydroxyproline', 'O[C@H]1CN[C@@H](C1)C(=O)O'], ['chloramphenicol', 'O=C(N[C@H](CO)[C@H](O)c1ccc(cc1)[N+]([O-])=O)C(Cl)Cl'],
    ['1,3-dimethylcyclopentane', 'C[C@H]1CC[C@@H](C)C1'], ['2-bromo-3-chlorobutane', 'C[C@H](Br)[C@@H](C)Cl'], ['erythrose', 'OC[C@@H](O)[C@@H](O)C=O'], ['aspartame', 'COC(=O)[C@H](Cc1ccccc1)NC(=O)[C@@H](N)CC(=O)O'],
    ['ascorbic acid (vitamin C)', 'OC[C@H](O)[C@H]1OC(=O)C(O)=C1O'], ['penicillin G', 'CC1(C)S[C@@H]2[C@H](NC(=O)Cc3ccccc3)C(=O)N2[C@H]1C(=O)O']];
  // Alkenes, some of which can exist as E and Z isomers: [name, SMILES]
  const gAlkenes = [['but-2-ene', 'C/C=C/C'], ['pent-2-ene', 'CC/C=C/C'], ['hex-3-ene', 'CC/C=C/CC'], ['hexa-2,4-diene', 'C/C=C/C=C/C'], ['penta-1,3-diene', 'C=C/C=C/C'], ['4-methylpent-2-ene', 'C/C=C/C(C)C'],
    ['3-methylpent-2-ene', 'CC/C(C)=C/C'], ['1-chloroprop-1-ene', 'C/C=C/Cl'], ['1,2-dichloroethene', 'Cl/C=C/Cl'], ['but-2-enoic acid', 'C/C=C/C(=O)O'], ['3-phenylprop-2-enal (cinnamaldehyde)', 'O=C/C=C/c1ccccc1'],
    ['1,2-diphenylethene', 'c1ccccc1/C=C/c1ccccc1'], ['octa-1,5-diene', 'C=CCC/C=C/CC'], ['2-methylhexa-2,4-diene', 'CC(C)=C/C=C/C'], ['geraniol', 'CC(C)=CCC/C(C)=C/CO'], ['hept-2-ene', 'CCCC/C=C/C'],
    ['hexa-1,4-diene', 'C=CC/C=C/C'], ['pent-3-en-2-one', 'C/C=C/C(C)=O']];
  // Compounds with three or more functional groups, for picking one group out
  const gGroupMols = ['aspirin', 'paracetamol', 'vanillin', 'eugenol', '2-hydroxybenzoic acid (salicylic acid)', 'methyl 2-hydroxybenzoate', 'ethyl 4-aminobenzoate (benzocaine)', '4-aminobenzoic acid', 'lidocaine', 'dopamine',
    'citric acid', '4-hydroxybenzaldehyde', '1-(4-methoxyphenyl)ethanone', '4-methoxybenzaldehyde', '4-nitrophenol', '4-aminophenol', 'ethyl 4-nitrobenzoate'];
  const gGroupMore = [['serine', 'NC(CO)C(=O)O'], ['cysteine', 'NC(CS)C(=O)O'], ['adrenaline', 'CNCC(O)c1ccc(O)c(O)c1'], ['phenylalanine', 'NC(Cc1ccccc1)C(=O)O'], ['threonine', 'CC(O)C(N)C(=O)O'], ['tyrosine', 'NC(Cc1ccc(O)cc1)C(=O)O'],
    ['malic acid', 'OC(CC(=O)O)C(=O)O'], ['3-phenylprop-2-enal (cinnamaldehyde)', 'O=C/C=C/c1ccccc1'], ['glyceraldehyde', 'OCC(O)C=O']];
  // how a group is asked for and what defines it: [one, several, name as a choice, definition]
  const gGroupText = {
    ester: ['the ester group', 'every ester group', 'ester', 'An ester is a carbonyl carbon bonded to an oxygen that carries a carbon group: $\\text{C(=O)–O–C}$.'],
    amide: ['the amide group', 'every amide group', 'amide', 'An amide is a carbonyl carbon bonded directly to nitrogen: $\\text{C(=O)–N}$.'],
    'carboxylic acid': ['the carboxylic acid group', 'every carboxylic acid group', 'carboxylic acid', 'A carboxylic acid is a carbonyl carbon bonded to an OH group: $\\text{C(=O)–OH}$.'],
    amine: ['the amine group', 'every amine group', 'amine', 'An amine is a nitrogen bonded to carbon and hydrogen only, with no carbonyl group on the carbon next to it.'],
    alcohol: ['the alcohol OH group', 'every alcohol OH group', 'alcohol', 'An alcohol is an OH group on an $sp^3$ carbon.'],
    phenol: ['the phenol OH group', 'every phenol OH group', 'phenol', 'A phenol is an OH group bonded directly to an aromatic ring.'],
    ketone: ['the ketone group', 'every ketone group', 'ketone', 'A ketone is a carbonyl group with carbon on both sides: $\\text{C–C(=O)–C}$.'],
    aldehyde: ['the aldehyde group', 'every aldehyde group', 'aldehyde', 'An aldehyde is a carbonyl group whose carbon carries a hydrogen: $\\text{C(=O)H}$.'],
    ether: ['the ether oxygen', 'every ether oxygen', 'ether', 'An ether is an oxygen between two carbons, neither of them a carbonyl carbon: $\\text{C–O–C}$.'],
    alkene: ['the carbon-carbon double bond', 'every carbon-carbon double bond that is not part of an aromatic ring', 'alkene', 'An alkene is a carbon-carbon double bond that is not part of an aromatic ring.'],
    alkyne: ['the carbon-carbon triple bond', 'every carbon-carbon triple bond', 'alkyne', 'An alkyne is a carbon-carbon triple bond.'],
    nitro: ['the nitro group', 'every nitro group', 'nitro group', 'A nitro group is a nitrogen bonded to two oxygens and to carbon: $\\text{–NO}_2$.'],
    nitrile: ['the nitrile group', 'every nitrile group', 'nitrile', 'A nitrile is a carbon-nitrogen triple bond: $\\text{C≡N}$.'],
    thiol: ['the thiol group', 'every thiol group', 'thiol', 'A thiol is an SH group on carbon.'],
    arene: ['the aromatic ring', 'every aromatic ring', 'arene (aromatic ring)', 'An arene is a benzene-type ring.'],
    'alkyl halide': ['the halogen of the alkyl halide', 'every halogen atom', 'alkyl halide', 'An alkyl halide is a halogen on an $sp^3$ carbon.'],
    anhydride: ['the anhydride group', 'every anhydride group', 'acid anhydride', 'An anhydride is two carbonyl carbons joined through one oxygen: $\\text{C(=O)–O–C(=O)}$.'],
    'acyl halide': ['the acyl halide group', 'every acyl halide group', 'acyl halide', 'An acyl halide is a carbonyl carbon bonded to a halogen: $\\text{C(=O)–Cl}$.'],
  };
  const gHyb = { sp3: '$sp^3$-hybridized', sp2: '$sp^2$-hybridized', sp: '$sp$-hybridized' };
  const gHybRule = 'A carbon with four single bonds is $sp^3$; a carbon with one double bond is $sp^2$; a carbon with a triple bond, or with two double bonds, is $sp$.';
  const gFind = function (name) { const x = gMols.filter(function (q) { return q[0] === name; })[0]; if (!x) throw new Error('no compound ' + name); return x; };
  const gCount = function (n, one, many) { return n === 1 ? 'is one ' + one : 'are ' + n + ' ' + many; };
  const gJoin = function (xs) { return xs.join('; '); };
  // "There are 3 such carbons: ..." with the atoms named in words when that is short enough to help
  const gThere = function (n, one, many, list) { return 'There ' + gCount(n, one, many) + (list.length && list.length <= 3 ? ': ' + gJoin(list) + '.' : '.'); };
  // the functional groups of a compound as a list: "two carboxylic acid groups, alcohol"
  const gGroupList = function (F) {
    const seen = [];
    F.groups.forEach(function (g) { if (seen.indexOf(g) < 0) seen.push(g); });
    return gList(seen.map(function (g) { const k = F.groups.filter(function (x) { return x === g; }).length; return (gGroupText[g] ? gGroupText[g][2] : g) + (k > 1 ? ' (' + k + ')' : ''); }));
  };

  // a molecular formula in Hill order from element counts
  const gHill = function (cnt) {
    let s = 'C' + (cnt.C > 1 ? cnt.C : '') + (cnt.H ? 'H' + (cnt.H > 1 ? cnt.H : '') : '');
    ['Br', 'Cl', 'F', 'N', 'O', 'S'].forEach(function (e) { if (cnt[e]) s += e + (cnt[e] > 1 ? cnt[e] : ''); });
    return s;
  };
  // degrees of unsaturation from a molecular formula
  const gDoU = function (r, kind, hard) {
    const c = r.int(3, hard ? 14 : 9), o = r.int(0, hard ? 4 : 2), n = r.pick(hard ? [0, 0, 1, 2, 3] : [0, 0, 0, 1]), x = r.pick(hard ? [0, 0, 1, 2] : [0, 0, 0, 1]), hal = r.pick(['Cl', 'Br', 'F']);
    const d = r.int(0, hard ? 8 : 5), h = 2 * c + 2 + n - x - 2 * d;
    if (h < Math.max(2, Math.ceil(c / 2))) again();
    const cnt = { C: c, H: h, N: n, O: o };
    cnt[hal] = x;
    const f = gHill(cnt);
    return num({ prompt: 'How many degrees of unsaturation (rings plus pi bonds) does a compound of formula ' + tex(tf(f)) + ' have?',
      answer: d, hints: ['For ' + tex('\\text{C}_c\\text{H}_h\\text{N}_n\\text{O}_o\\text{X}_x') + ', the count is ' + tex('(2c + 2 + n - h - x)/2') + ', where X is a halogen.',
        'Oxygen does not change the count. A halogen counts like a hydrogen. Each nitrogen raises by one the number of hydrogens a saturated compound would have.'],
      why: tex('\\dfrac{2(' + c + ') + 2 + ' + n + ' - ' + h + ' - ' + x + '}{2} = \\dfrac{' + (2 * c + 2 + n - h - x) + '}{2} = ' + d) + '.' + (o ? ' The oxygen atoms do not enter the count.' : '') +
        (d === 0 ? ' The compound is saturated and has no rings.' : d >= 4 ? ' A count of four or more often means a benzene ring, which takes four by itself.' : ''),
      meta: { kind: kind, py: "chem.unsaturation('" + f + "')" } });
  };

  // a compound from a library, drawn again when the lesson already uses it in its own examples, records or questions
  // (gFree, in part_7_used.js, written by scripts/gen_used.js from the lessons as they stand)
  const gKeep = function (lesson, mol) { if (typeof gFree !== 'undefined' && !gFree(lesson, mol)) again(); return mol; };
  const gPick = function (r, lesson, list) { return gKeep(lesson, r.pick(list)); };

  // C14-01 structure, bonding and hybridization
  G['C14-01'] = function (r) {
    const kind = r.pick(['sp2 carbons', 'sp2 carbons', 'sp3 carbons', 'sp3 carbons', 'sp carbons', 'sp carbons', 'sp carbons', 'count', 'count', 'unsaturation']);
    if (kind === 'unsaturation') return gDoU(r, kind, false);
    const mol = gPick(r, 'C14-01', gMols), F = facts(mol[1]), hy = kind === 'count' ? r.pick(['sp3', 'sp2', 'sp']) : kind.split(' ')[0], n = F.n(hy + '-carbons');
    // a compound worth asking about has carbons of more than one kind, and is small
    if (n === null || F.carbons > 9 || [F.n('sp3-carbons'), F.n('sp2-carbons'), F.n('sp-carbons')].filter(function (v) { return v > 0; }).length < 2) again();
    const list = atomList(mol[1], hy + '-carbons');
    if (kind === 'count') {
      if (n === 0 && r.int(0, 2) > 0) again();
      return num({ prompt: 'How many ' + gHyb[hy] + ' carbon atoms does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
        answer: n, hints: ['Look at the bonds on each carbon in turn.', gHybRule],
        why: (n === 0 ? 'None of its carbons is ' + gHyb[hy] + '. ' : gThere(n, 'such carbon', 'such carbons', list) + ' ') + gHybRule,
        meta: { kind: kind + ' ' + hy, py: "struct('" + mol[1] + "').count('" + hy + "-carbons')" } });
    }
    return molq({ smiles: mol[1], name: mol[0], what: hy + '-carbons', most: 0.6, prompt: 'Click every ' + gHyb[hy] + ' carbon atom in ' + mol[0] + '.',
      hints: ['Look at the bonds on each carbon in turn.', gHybRule], why: gThere(n, 'such carbon', 'such carbons', list) + ' ' + gHybRule, meta: { kind: kind } });
  };

  // C14-02 functional groups and nomenclature
  G['C14-02'] = function (r) {
    const kind = r.pick(['click a group', 'click a group', 'name the group']);
    if (kind === 'click a group') {
      const mol = gKeep('C14-02', r.int(0, 2) > 0 ? gFind(r.pick(gGroupMols)) : r.pick(gGroupMore)), F = facts(mol[1]);
      const types = F.groups.filter(function (t, i) { return gGroupText[t] && F.groups.indexOf(t) === i; });
      if (!types.length) again();
      const t = r.pick(types), k = F.groups.filter(function (g) { return g === t; }).length, G0 = gGroupText[t];
      return molq({ smiles: mol[1], name: mol[0], what: 'group:' + t, prompt: 'Click ' + (k > 1 ? G0[1] : G0[0]) + ' in ' + mol[0] + '.',
        hints: ['Find every atom that is not carbon or hydrogen, and every multiple bond: each functional group is built around one of them.', G0[3]],
        why: G0[3] + ' ' + gCap(mol[0]) + ' has ' + (k > 1 ? k + ' of them' : 'one') + '. Its functional groups are: ' + gGroupList(F) + '.',
        meta: { kind: kind + ': ' + t } });
    }
    const mol = gPick(r, 'C14-02', gMols), F = facts(mol[1]), own = F.groups.filter(function (t, i) { return gGroupText[t] && F.groups.indexOf(t) === i; });
    if (!own.length || own.length > 2 || F.groups.some(function (t) { return !gGroupText[t]; })) again();
    const t = r.pick(own), clash = { alcohol: 'phenol', phenol: 'alcohol' };
    const others = Object.keys(gGroupText).filter(function (g) { return F.groups.indexOf(g) < 0 && g !== clash[t] && g !== 'arene' && g !== 'anhydride' && g !== 'acyl halide'; });
    const wrong = r.shuffle(others).slice(0, 3);
    return mc(r, { prompt: 'Which functional group does this compound contain? ' + draw(mol[1], 'a compound to classify'),
      right: gCap(gGroupText[t][2]), wrong: wrong.map(function (g) { return gCap(gGroupText[g][2]); }),
      hints: ['Find every atom that is not carbon or hydrogen, and every multiple bond.', 'Check what each of those atoms is bonded to: the neighbors decide the name of the group.'],
      why: gGroupText[t][3] + ' The compound is ' + mol[0] + '.' + (own.length > 1 ? ' It also contains ' + gGroupText[own.filter(function (g) { return g !== t; })[0]][0].replace(/^the /, 'an ').replace(/^an ([^aeio])/, 'a $1') + '.' : ''),
      meta: { kind: kind } });
  };

  const gWords = function (E, m, i) { return 'the ' + E.atomWords(m, i).replace(/^(\w+), bonded to/, '$1 bonded to').replace(/; /g, ', with '); };
  // the chirality centers of a drawn stereoisomer: [{ desc: 'R' or 'S', ranked: [the four groups in words, highest priority first] }]
  const gCenters = function (smiles) {
    const E = MOL(), m = E.parse(smiles);
    E.layout(m, {});
    const ds = E.descriptors(m).atoms, out = [];
    Object.keys(ds).forEach(function (i) {
      const a = m.atoms[+i], pr = E.rank(m, +i, a.slots.map(function (s) { return s === 'H' ? 'H' : s; }));
      if (!pr || (ds[i] !== 'R' && ds[i] !== 'S')) return;
      out.push({ desc: ds[i], at: gWords(E, m, +i), ranked: pr.map(function (j) { return j === 'H' ? 'the hydrogen' : gWords(E, m, j); }) });
    });
    return out;
  };
  const gCipHints = ['Rank the four groups on the center by atomic number at the first point of difference along each branch.',
    'Look from the side opposite the lowest-priority group and trace priorities 1 to 2 to 3: clockwise is R, counterclockwise is S.', 'A wedge comes toward you and a hashed bond goes away from you.'];
  const gCenterRule = 'A chirality center is a carbon with four different groups on it. A carbon with two identical groups, or one in a double bond, cannot be one.';
  const gStereoName = function (mol, n) { return mol[0] + (n > 1 ? ' (one stereoisomer)' : ' (one enantiomer)'); };

  // C14-05 stereochemistry
  G['C14-05'] = function (r) {
    const kind = r.pick(['chirality centers', 'count centers', 'R or S', 'R or S', 'most stereoisomers', 'enantiomeric excess', 'specific rotation']);
    if (kind === 'chirality centers' || kind === 'count centers') {
      const zero = kind === 'count centers' && r.int(0, 3) === 0, mol = zero ? gPick(r, 'C14-05', gMols) : gPick(r, 'C14-05', gFlatChiral), F = facts(mol[1]), n = F.n('chirality-centers');
      if (n === null || F.carbons > 11 || n > 3 || (zero ? n !== 0 || F.carbons < 4 : n < 1)) again();
      const list = atomList(mol[1], 'chirality-centers');
      if (kind === 'count centers') {
        return num({ prompt: 'How many chirality centers does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
          answer: n, hints: ['Check each $sp^3$ carbon: does it carry four different groups?', 'Two branches are different if they differ anywhere along their length, not only at the first atom.'],
          why: (n === 0 ? gCap(mol[0]) + ' has none: every $sp^3$ carbon in it carries at least two identical groups. ' : gThere(n, 'chirality center', 'chirality centers', list) + ' ') + gCenterRule,
          meta: { kind: kind, py: "struct('" + mol[1] + "').count('chirality-centers')" } });
      }
      return molq({ smiles: mol[1], name: mol[0], what: 'chirality-centers', prompt: 'Click ' + (n > 1 ? 'every chirality center' : 'the chirality center') + ' in ' + mol[0] + '.',
        hints: ['Check each $sp^3$ carbon: does it carry four different groups?', 'Two branches are different if they differ anywhere along their length, not only at the first atom.'],
        why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule, meta: { kind: kind } });
    }
    if (kind === 'R or S') {
      const mol = gPick(r, 'C14-05', gStereo), cs = gCenters(mol[1]);
      if (cs.length !== 1 || facts(mol[1]).carbons > 13) again();
      const c = cs[0];
      return mc(r, { prompt: 'What is the configuration of the chirality center in this molecule? ' + draw(mol[1], gStereoName(mol, 1)),
        right: c.desc, wrong: ['R', 'S', 'E', 'Z'].filter(function (x) { return x !== c.desc; }), hints: gCipHints,
        why: 'From highest to lowest priority, the groups on the center are: ' + gJoin(c.ranked) + '. With the lowest-priority group pointing away, the other three run ' + (c.desc === 'R' ? 'clockwise' : 'counterclockwise') + ', so the center is ' + c.desc +
          '. E and Z describe double bonds, not chirality centers.',
        meta: { kind: kind, desc: c.desc } });
    }
    if (kind === 'most stereoisomers') {
      const n = r.int(1, 7);
      return num({ prompt: 'A compound has ' + n + ' chirality center' + (n > 1 ? 's' : '') + ' and no symmetry that would make any of its stereoisomers identical. What is the maximum number of stereoisomers?',
        answer: Math.pow(2, n), hints: ['Each chirality center can be R or S, independently of the others.', 'With $n$ centers the maximum is $2^n$.'],
        why: 'Each center can be R or S, so the maximum is ' + tex('2^{' + n + '} = ' + Math.pow(2, n)) + '. A compound with a meso form has fewer.',
        meta: { kind: kind, py: '2 ** ' + n } });
    }
    if (kind === 'enantiomeric excess') {
      const pure = r.pick([1, -1]) * r.int(10, 150), ee = r.int(5, 95), obs = roundTo(pure * ee / 100, 1), ans = 100 * obs / pure;
      return num({ prompt: 'A sample of a chiral compound has a specific rotation of ' + tex(gSigned(obs, 1) + '^\\circ') + '. The pure enantiomer of the same sign has ' + tex('[\\alpha] = ' + gSigned(pure, 0) + '^\\circ') +
          '. Find the enantiomeric excess, in percent. Give your answer to one decimal place.',
        answer: ans, dp: 1, unit: '%', hints: ['Enantiomeric excess is the observed specific rotation divided by that of the pure enantiomer, times 100.'],
        why: tex('\\text{ee} = \\dfrac{' + fx(Math.abs(obs), 1) + '}{' + Math.abs(pure) + '} \\times 100 = ' + fx(ans, 1) + '\\%') + '. The sample holds ' + fx(50 + ans / 2, 1) + '% of the major enantiomer and ' + fx(50 - ans / 2, 1) + '% of the minor one.',
        meta: { kind: kind, py: '100 * ' + obs + ' / ' + pure } });
    }
    const conc = r.pick([0.050, 0.10, 0.20, 0.25, 0.50]), len = r.pick([0.50, 1.0, 2.0]), a = r.pick([1, -1]) * r.int(5, 250) / 10, sr = a / (len * conc);
    return num({ prompt: 'A solution of a chiral compound at ' + tex(tsg(conc, 2) + '\\ \\text{g/mL}') + ' in a ' + tex(tsg(len, 2) + '\\ \\text{dm}') + ' tube rotates plane-polarized light by ' + tex(gSigned(a, 1) + '^\\circ') +
        '. Find the specific rotation ' + tex('[\\alpha]') + ' in degrees, with its sign.' + gSF3,
      answer: sr, sf: 3, hints: ['$[\\alpha] = \\dfrac{\\alpha}{l \\times c}$, with the path length $l$ in dm and the concentration $c$ in g/mL.', 'The specific rotation has the same sign as the observed rotation.'],
      why: tex('[\\alpha] = \\dfrac{' + gSigned(a, 1) + '}{' + tsg(len, 2) + ' \\times ' + tsg(conc, 2) + '} = ' + (sr < 0 ? '-' : '+') + tsg(Math.abs(sr), 3) + '^\\circ') + '.',
      meta: { kind: kind, py: a + ' / (' + len + ' * ' + conc + ')' } });
  };

  // U8-03 stereochemistry: chirality, topicity, prochirality and descriptors
  G['U8-03'] = function (r) {
    const kind = r.pick(['chirality centers', 'chirality centers', 'chirality centers', 'R centers', 'R centers', 'R centers', 'S centers', 'S centers', 'S centers', 'E/Z bonds', 'count centers', 'count centers']);
    if (kind === 'E/Z bonds') {
      const mol = gPick(r, 'U8-03', gAlkenes), plain = mol[1].replace(/[\/\\]/g, ''), n = facts(plain).n('ez-bonds');
      if (!n) again();
      return molq({ smiles: plain, name: mol[0], what: 'ez-bonds', prompt: 'Click every double bond in ' + mol[0] + ' that can exist as separate E and Z isomers.',
        hints: ['A double bond gives E and Z isomers only when each of its two carbons carries two different groups.', 'A carbon with two hydrogens, or two identical groups, rules the bond out.'],
        why: 'A double bond gives E and Z isomers only when each of its two carbons carries two different groups. Here ' + (n === 1 ? 'one double bond passes' : n + ' double bonds pass') + ' that test.', meta: { kind: kind } });
    }
    if (kind === 'chirality centers' || kind === 'count centers') {
      const mol = gPick(r, 'U8-03', gFlatChiral), F = facts(mol[1]), n = F.n('chirality-centers');
      if (!n || n < 2) again();
      const list = atomList(mol[1], 'chirality-centers');
      if (kind === 'count centers') {
        return num({ prompt: 'How many chirality centers does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
          answer: n, hints: ['Check each $sp^3$ atom: does it carry four different groups?', 'In a ring, compare the two paths around the ring from the atom: if they differ, they count as different groups.'],
          why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule + ' With ' + n + ' centers there can be at most ' + tex('2^{' + n + '} = ' + Math.pow(2, n)) + ' stereoisomers.',
          meta: { kind: kind, py: "struct('" + mol[1] + "').count('chirality-centers')" } });
      }
      return molq({ smiles: mol[1], name: mol[0], what: 'chirality-centers', prompt: 'Click every chirality center in ' + mol[0] + '.',
        hints: ['Check each $sp^3$ atom: does it carry four different groups?', 'In a ring, compare the two paths around the ring from the atom: if they differ, they count as different groups.'],
        why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule, meta: { kind: kind } });
    }
    const want = kind === 'R centers' ? 'R' : 'S', mol = gPick(r, 'U8-03', gStereo), cs = gCenters(mol[1]), hit = cs.filter(function (c) { return c.desc === want; });
    if (cs.length < 2 || !hit.length || cs.length !== facts(mol[1]).n('chirality-centers')) again();
    return molq({ smiles: mol[1], name: gStereoName(mol, cs.length), what: want.toLowerCase() + '-centers', all: true,
      prompt: 'This stereoisomer of ' + mol[0] + ' has ' + cs.length + ' chirality centers. Click every one that has the ' + want + ' configuration.', hints: gCipHints,
      why: 'Of the ' + cs.length + ' centers, ' + hit.length + (hit.length === 1 ? ' is ' : ' are ') + want + ' and ' + (cs.length - hit.length) + (cs.length - hit.length === 1 ? ' is ' : ' are ') + (want === 'R' ? 'S' : 'R') +
        '. At each center, rank the four groups by atomic number at the first point of difference, look with the lowest-priority group pointing away from you, and read priorities 1 to 2 to 3: clockwise is R and counterclockwise is S.' +
        (cs.length === 2 && cs[0].at !== cs[1].at ? ' ' + cs.map(function (c) { return gCap(c.at) + ' is ' + c.desc + '.'; }).join(' ') : ''),
      meta: { kind: kind } });
  };

  // proton splitting patterns: [the protons, their neighbors, the number of lines]
  const gSplit = [['the $\\text{CH}_3$ protons of an ethyl group, $\\text{CH}_3\\text{CH}_2\\text{–O–}$', 'two equivalent protons on the next carbon', 3], ['the $\\text{CH}_2$ protons of an ethyl group, $\\text{CH}_3\\text{CH}_2\\text{–O–}$', 'three equivalent protons on the next carbon', 4],
    ['the CH proton of an isopropyl group, $(\\text{CH}_3)_2\\text{CH–O–}$', 'six equivalent protons on the two neighboring carbons', 7], ['the $\\text{CH}_3$ protons of an isopropyl group, $(\\text{CH}_3)_2\\text{CH–O–}$', 'one proton on the next carbon', 2],
    ['the $\\text{CH}_3$ protons of a methyl ketone, $\\text{CH}_3\\text{C(=O)–}$', 'no protons on the next carbon', 1], ['the nine protons of a tert-butyl group, $(\\text{CH}_3)_3\\text{C–}$', 'no protons on the next carbon', 1],
    ['the $\\text{OCH}_3$ protons of a methyl ester, $\\text{–C(=O)OCH}_3$', 'no protons on the next atom', 1], ['the CH proton of $\\text{CH}_3\\text{CHCl}_2$', 'three equivalent protons on the next carbon', 4],
    ['the $\\text{CH}_3$ protons of $\\text{CH}_3\\text{CHCl}_2$', 'one proton on the next carbon', 2], ['the $\\text{CH}_2$ protons of $\\text{ClCH}_2\\text{CHCl}_2$', 'one proton on the next carbon', 2],
    ['the CH proton of $\\text{ClCH}_2\\text{CHCl}_2$', 'two equivalent protons on the next carbon', 3], ['the CH proton of 2-bromopropane, $\\text{CH}_3\\text{CHBrCH}_3$', 'six equivalent protons on the two neighboring carbons', 7],
    ['the central $\\text{CH}_2$ protons of 1,3-dichloropropane, $\\text{ClCH}_2\\text{CH}_2\\text{CH}_2\\text{Cl}$', 'four equivalent protons on the two neighboring carbons', 5], ['the $\\text{CH}_3$ protons of methylbenzene, $\\text{C}_6\\text{H}_5\\text{CH}_3$', 'no protons on the next carbon', 1]];
  const gNoCarbonNMR = ['N,N-dimethylformamide'];      // slow rotation about the amide bond makes its two methyl groups different

  // the carbon-13 signals of a compound in words, for a solution
  const gSignals = function (F) {
    const p = [];
    if (F.ch3) p.push(F.ch3 + ' from $\\text{CH}_3$ carbons');
    if (F.ch2) p.push(F.ch2 + ' from $\\text{CH}_2$ carbons');
    if (F.ch) p.push(F.ch + ' from CH carbons');
    if (F.c) p.push(F.c + ' from carbons with no hydrogens');
    return gList(p);
  };

  // C15-01 NMR spectroscopy
  G['C15-01'] = function (r) {
    const kind = r.pick(['carbon signals', 'carbon signals', 'chemical shift', 'frequency', 'lines', 'unsaturation']);
    if (kind === 'unsaturation') return gDoU(r, kind, false);
    if (kind === 'carbon signals') {
      const mol = gPick(r, 'C15-01', gMols), F = facts(mol[1]);
      // only compounds whose count is the same by any textbook's rule: no two carbons of the same constitution in different surroundings
      // (the two CH3 on C2 of 2-methylbut-2-ene), which the reused lesson does not teach
      if (F.unsure || !F.plain || F.n('chirality-centers') !== 0 || gNoCarbonNMR.indexOf(mol[0]) >= 0 || F.carbons < 3 || F.carbons > 10) again();
      return num({ prompt: 'How many signals does the carbon-13 NMR spectrum of ' + mol[0] + ' show? ' + draw(mol[1], mol[0]),
        answer: F.differentCarbons, hints: ['Each different kind of carbon gives one signal.', 'Carbons that a symmetry operation of the molecule swaps are the same kind and share a signal.'],
        why: gCap(mol[0]) + ' has ' + F.carbons + ' carbons in ' + F.differentCarbons + ' different environments' + (F.differentCarbons < F.carbons ? ', because symmetry makes some of them equivalent' : ', with no two equivalent') + ': ' + gSignals(F) + '.',
        meta: { kind: kind, py: "struct('" + mol[1] + "').different_carbons" } });
    }
    if (kind === 'chemical shift' || kind === 'frequency') {
      const mhz = r.pick([60, 90, 200, 300, 400, 500, 600]), hz = Math.round(r.int(50, 1000) / 100 * mhz), ppm = hz / mhz;
      if (kind === 'chemical shift') {
        return num({ prompt: 'On a ' + mhz + ' MHz spectrometer a proton resonates ' + hz + ' Hz downfield from TMS. What is its chemical shift in ppm?' + gDP2,
          answer: ppm, dp: 2, unit: 'ppm', hints: ['Chemical shift in ppm is the shift in Hz divided by the spectrometer frequency in MHz.'],
          why: tex('\\delta = \\dfrac{' + hz + '\\ \\text{Hz}}{' + mhz + '\\ \\text{MHz}} = ' + fx(ppm, 2)) + ' ppm.',
          meta: { kind: kind, py: 'chem.nmr_ppm(' + hz + ', ' + mhz + ')' } });
      }
      const d = roundTo(ppm, 2), mhz2 = r.pick([60, 90, 200, 300, 400, 500, 600].filter(function (x) { return x !== mhz; }));
      return num({ prompt: 'A proton has a chemical shift of ' + tex('\\delta\\ ' + fx(d, 2)) + '. How far from TMS, in Hz, does it resonate on a ' + mhz2 + ' MHz spectrometer?' + gSF3,
        answer: d * mhz2, sf: 3, unit: 'Hz', hints: ['The shift in Hz is the chemical shift in ppm times the spectrometer frequency in MHz.', 'The chemical shift in ppm does not depend on the spectrometer; the shift in Hz does.'],
        why: tex(fx(d, 2) + '\\ \\text{ppm} \\times ' + mhz2 + '\\ \\text{MHz} = ' + tsg(d * mhz2, 3)) + ' Hz.',
        meta: { kind: kind, py: 'chem.nmr_hz(' + d + ', ' + mhz2 + ')' } });
    }
    const sp = r.pick(gSplit);
    return num({ prompt: 'In a proton NMR spectrum, how many lines does the signal of ' + sp[0] + ' show? Take neighboring protons three bonds away as the only ones that split it.',
      answer: sp[2], hints: ['Count the equivalent protons on the neighboring carbons.', 'With $n$ equivalent neighbors the signal has $n + 1$ lines.'],
      why: 'These protons have ' + sp[1] + ', so the signal has ' + tex((sp[2] - 1) + ' + 1 = ' + sp[2]) + ' line' + (sp[2] > 1 ? 's' : '') + (sp[2] === 1 ? ': a singlet.' : '.'),
      meta: { kind: kind, py: (sp[2] - 1) + ' + 1' } });
  };

  // descriptions that add up to a number of degrees of unsaturation: [text, count, elements it needs, carbons it needs]
  const gDoUParts = [['no rings and no multiple bonds', 0, '', 1], ['one ring and no multiple bonds', 1, '', 3], ['one C=C double bond and no rings', 1, '', 2], ['one C=O double bond and no rings', 1, 'O', 1],
    ['one ring and one C=O double bond', 2, 'O', 4], ['one C≡C triple bond and no rings', 2, '', 2], ['two C=O double bonds and no rings', 2, 'OO', 2], ['one C≡N triple bond and no rings', 2, 'N', 2],
    ['two rings and one C=C double bond', 3, '', 5], ['one C≡N triple bond and one ring', 3, 'N', 4], ['three rings and no multiple bonds', 3, '', 6], ['a benzene ring and nothing else unsaturated', 4, '', 6],
    ['a benzene ring and one C=O double bond', 5, 'O', 7], ['a benzene ring and one other ring', 5, '', 9], ['a benzene ring and one C≡N triple bond', 6, 'N', 7], ['a benzene ring and two C=O double bonds', 6, 'OO', 8],
    ['a naphthalene ring system (two fused benzene rings)', 7, '', 10]];
  const gCompoundsU7 = function () { return gMols.filter(function (x) { const F = facts(x[1]); return F.carbons >= 3 && F.carbons <= 12; }); };

  // U7-01 the strategy of structure determination: formulas, hydrogen deficiency and the nitrogen rule
  G['U7-01'] = function (r) {
    const kind = r.pick(['from a formula', 'from a formula', 'from a structure', 'what it could be', 'nitrogen rule']);
    if (kind === 'from a formula') return gDoU(r, kind, true);
    if (kind === 'from a structure') {
      const mol = gPick(r, 'U7-01', gCompoundsU7()), F = facts(mol[1]);
      return num({ prompt: 'How many degrees of unsaturation does ' + mol[0] + ' have? Count them from the structure. ' + draw(mol[1], mol[0]),
        answer: F.unsaturation, hints: ['Each ring counts one. Each double bond counts one, and each triple bond two.', 'A benzene ring counts four: one ring and three double bonds.'],
        why: 'Counting rings and pi bonds in the structure gives ' + F.unsaturation + '. The formula, ' + tex(tf(F.formula)) + ', gives the same number.',
        meta: { kind: kind, py: "chem.unsaturation('" + F.formula + "')" } });
    }
    if (kind === 'what it could be') {
      const right = r.pick(gDoUParts), d = right[1], c = right[3] + r.int(0, 4), o = (right[2].match(/O/g) || []).length + r.int(0, 1), n = (right[2].match(/N/g) || []).length, h = 2 * c + 2 + n - 2 * d;
      if (h < 2) again();
      const wrong = r.shuffle(gDoUParts.filter(function (p) { return p[1] !== d; })).slice(0, 3);
      const f = gHill({ C: c, H: h, N: n, O: o });
      return mc(r, { prompt: 'A compound has the formula ' + tex(tf(f)) + '. Which description is consistent with its number of degrees of unsaturation?',
        right: gCap(right[0]), wrong: wrong.map(function (p) { return gCap(p[0]); }),
        hints: ['Work out the degrees of unsaturation from the formula: ' + tex('(2c + 2 + n - h - x)/2') + '.', 'A ring or a double bond counts one, a triple bond two, and a benzene ring four.'],
        why: 'The formula gives ' + tex('\\dfrac{2(' + c + ') + 2 + ' + n + ' - ' + h + '}{2} = ' + d) + ' degree' + (d === 1 ? '' : 's') + ' of unsaturation. Only "' + right[0] + '" adds up to ' + d + ': the others give ' +
          gList(wrong.map(function (p) { return String(p[1]); })) + '.',
        meta: { kind: kind } });
    }
    const c = r.int(3, 12), o = r.int(0, 3), n = r.int(0, 3), d = r.int(0, 5), h = 2 * c + 2 + n - 2 * d;
    if (h < Math.max(2, Math.ceil(c / 2))) again();
    const mass = 12 * c + h + 14 * n + 16 * o, odd = mass % 2 === 1;
    const opts = ['An odd number of nitrogen atoms', 'An even number of nitrogen atoms, which may be zero', 'Exactly two nitrogen atoms', 'Nothing: the nitrogen rule needs the formula first'];
    return mc(r, { prompt: 'A compound that contains only C, H, N and O gives a molecular ion at ' + tex('m/z\\ ' + mass) + '. What does the nitrogen rule say about it?',
      right: odd ? opts[0] : opts[1], wrong: opts.filter(function (x, i) { return i !== (odd ? 0 : 1); }),
      hints: ['Carbon and oxygen have even masses and even valences; hydrogen has an odd mass and an odd valence.', 'Nitrogen is the odd one out: an even mass with an odd valence.', 'An odd molecular mass means an odd number of nitrogens.'],
      why: 'The molecular ion has an ' + (odd ? 'odd' : 'even') + ' mass, so the compound has an ' + (odd ? 'odd' : 'even') + ' number of nitrogen atoms' + (odd ? '.' : ', which includes none at all.') + ' One formula that fits is ' + tex(tf(gHill({ C: c, H: h, N: n, O: o }))) + '.',
      meta: { kind: kind } });
  };

  // masses of the lightest isotopes in u, as the prompts print them
  const gIso = { C: ['^{12}\\text{C}', 12.000000], H: ['^{1}\\text{H}', 1.007825], N: ['^{14}\\text{N}', 14.003074], O: ['^{16}\\text{O}', 15.994915], S: ['^{32}\\text{S}', 31.972071], Cl: ['^{35}\\text{Cl}', 34.968853], Br: ['^{79}\\text{Br}', 78.918338] };
  const gIsoText = function (els) { return gList(els.map(function (e) { return tex(gIso[e][0] + ' = ' + gIso[e][1].toFixed(6)); })) + ' u'; };
  const gExact = function (f) { const cnt = CH().parseFormula(f); return Object.keys(cnt).reduce(function (t, e) { if (!gIso[e]) again(); return t + cnt[e] * gIso[e][1]; }, 0); };
  // formulas that share a nominal mass
  const gIsobars = [['C3H6O', 'C2H2O2', 'C4H10', 'C2H6N2'], ['C4H8O', 'C3H4O2', 'C5H12', 'C3H8N2'], ['C5H10O', 'C4H6O2', 'C6H14', 'C4H10N2'], ['C6H12O', 'C5H8O2', 'C7H16', 'C5H12N2', 'C4H4O3'],
    ['C7H8O', 'C6H4O2', 'C8H12', 'C6H8N2'], ['C8H10O', 'C7H6O2', 'C7H10N2', 'C9H14', 'C4H10O4'], ['C8H8O2', 'C9H12O', 'C10H16', 'C7H8N2O', 'C5H12O4'], ['C9H10O2', 'C10H14O', 'C8H6O3', 'C11H18', 'C9H14N2'],
    ['C10H12O', 'C9H8O2', 'C11H16', 'C9H12N2']];

  // U7-02 mass spectrometry: the molecular ion, isotope patterns and accurate masses
  G['U7-02'] = function (r) {
    const kind = r.pick(['monoisotopic mass', 'M+2 height', 'M+1 height', 'carbons from M+1', 'formula from mass']);
    if (kind === 'monoisotopic mass') {
      const mol = gPick(r, 'U7-02', gCompoundsU7()), f = facts(mol[1]).formula, cnt = CH().parseFormula(f), els = ['C', 'H', 'N', 'O', 'S', 'Cl', 'Br'].filter(function (e) { return cnt[e]; }), mass = gExact(f);
      if (Math.abs(mass - CH().monoisotopicMass(f)) > 2e-5) throw new Error('monoisotopic mass of ' + f);
      return num({ prompt: 'Calculate the monoisotopic mass of ' + mol[0] + ', ' + tex(tf(f)) + ': the mass of a molecule built from the lightest isotope of each element. Use ' + gIsoText(els) + '. Give your answer to four decimal places.',
        answer: mass, dp: 4, tol: half(4), unit: 'u', hints: ['Multiply the mass of each isotope by the number of atoms of that element, then add.', 'Keep all the decimal places until the end: accurate masses are compared in the fourth decimal place.'],
        why: tex(els.map(function (e) { return cnt[e] + '(' + gIso[e][1].toFixed(6) + ')'; }).join(' + ') + ' = ' + fx(mass, 4)) + ' u. The average molar mass, ' + fx(mm(f), 2) + ' g/mol, is larger because it includes the heavier isotopes.',
        meta: { kind: kind, py: "chem.monoisotopic_mass('" + f + "')" } });
    }
    if (kind === 'M+2 height') {
      const nCl = r.int(0, 3), nBr = r.int(0, 2);
      if (nCl + nBr === 0 || nCl + nBr > 3) again();
      const ratio = 100 * (nCl * 24.2 / 75.8 + nBr * 49.3 / 50.7);
      const has = gList([nCl ? (nCl === 1 ? 'one chlorine atom' : ['', '', 'two', 'three'][nCl] + ' chlorine atoms') : '', nBr ? (nBr === 1 ? 'one bromine atom' : 'two bromine atoms') : ''].filter(function (x) { return x; }));
      const ab = gList([nCl ? 'chlorine is 75.8% $^{35}\\text{Cl}$ and 24.2% $^{37}\\text{Cl}$' : '', nBr ? 'bromine is 50.7% $^{79}\\text{Br}$ and 49.3% $^{81}\\text{Br}$' : ''].filter(function (x) { return x; }));
      const terms = [nCl ? nCl + ' \\times \\dfrac{24.2}{75.8}' : '', nBr ? nBr + ' \\times \\dfrac{49.3}{50.7}' : ''].filter(function (x) { return x; }).join(' + ');
      return num({ prompt: 'A molecule contains ' + has + ' and no other element with an abundant heavy isotope. Taking the M peak as 100, find the height of the M+2 peak. In nature, ' + ab + '.' + gSF3,
        answer: ratio, sf: 3, hints: ['The M peak comes from molecules in which every halogen atom is the light isotope.', 'The M+2 peak comes from molecules with exactly one heavy halogen atom, which can sit at any of the halogen positions.',
          'For each halogen atom, add the ratio of heavy to light abundance.'],
        why: 'Each halogen atom adds the ratio of its heavy to its light isotope: ' + tex('100 \\times \\left(' + terms + '\\right) = ' + tsg(ratio, 3)) + '.' +
          (nCl === 1 && !nBr ? ' One chlorine gives the familiar 3 to 1 pair of peaks.' : nBr === 1 && !nCl ? ' One bromine gives the familiar pair of nearly equal peaks.' : ''),
        meta: { kind: kind, py: '100 * (' + nCl + ' * 24.2 / 75.8 + ' + nBr + ' * 49.3 / 50.7)' } });
    }
    if (kind === 'M+1 height') {
      const n = r.int(3, 30);
      return num({ prompt: 'Estimate the height of the M+1 peak, taking the M peak as 100, for a compound with ' + n + ' carbon atoms. Count only carbon-13, which is 1.1% of natural carbon. Give your answer to one decimal place.',
        answer: 1.1 * n, dp: 1, hints: ['Each carbon atom has a 1.1% chance of being carbon-13.', 'The M+1 peak is about 1.1% of M for every carbon in the molecule.'],
        why: tex(n + ' \\times 1.1 = ' + fx(1.1 * n, 1)) + '. Hydrogen, nitrogen and oxygen add only a little more.',
        meta: { kind: kind, py: '1.1 * ' + n } });
    }
    if (kind === 'carbons from M+1') {
      const n = r.int(4, 24), m1 = roundTo(1.1 * n + r.int(-2, 2) / 10, 1);
      if (Math.abs(m1 / 1.1 - n) > 0.3) again();
      return num({ prompt: 'In a mass spectrum the M peak has height 100 and the M+1 peak has height ' + fx(m1, 1) + '. Taking 1.1 per carbon atom and ignoring other elements, how many carbon atoms does the molecule contain?',
        answer: n, hints: ['The M+1 peak is about 1.1% of M for every carbon in the molecule.', 'Divide the M+1 height by 1.1 and round to a whole number.'],
        why: tex(fx(m1, 1) + ' / 1.1 = ' + fx(m1 / 1.1, 1)) + ', so the molecule has ' + n + ' carbon atoms.',
        meta: { kind: kind, py: 'round(' + m1 + ' / 1.1)' } });
    }
    const set = r.pick(gIsobars), right = r.pick(set), others = r.shuffle(set.filter(function (f) { return f !== right; })).slice(0, 3), all = [right].concat(others);
    const masses = all.map(gExact), nominal = Math.round(masses[0]);
    if (masses.some(function (m) { return Math.round(m) !== nominal; }) || !spread(masses, 5e-5)) throw new Error('isobar set ' + set.join(' '));
    const els = ['C', 'H', 'N', 'O'].filter(function (e) { return all.some(function (f) { return CH().parseFormula(f)[e]; }); });
    return mc(r, { prompt: 'An accurate mass measurement gives a molecular ion at ' + tex('m/z\\ ' + fx(masses[0], 4)) + '. Which formula fits? Use ' + gIsoText(els) + '.',
      right: tex(tf(right)), wrong: others.map(function (f) { return tex(tf(f)); }),
      hints: ['All four formulas have the same whole-number mass, ' + nominal + '. They differ in the decimal places.', 'Work out the monoisotopic mass of each formula to four decimal places and compare.',
        'Hydrogen lies a little above a whole number and oxygen a little below, so a formula rich in hydrogen has the larger mass.'],
      why: 'The monoisotopic masses are ' + gList(all.map(function (f, i) { return tex(tf(f) + '\\ ' + fx(masses[i], 4)); })) + '. Only ' + tex(tf(right)) + ' matches ' + fx(masses[0], 4) + '.',
      meta: { kind: kind } });
  };

  const gDept = { 'methyl-carbons': ['every $\\text{CH}_3$ carbon', 'A $\\text{CH}_3$ carbon gives a positive peak in DEPT-135 and no peak in DEPT-90.', 'CH3'],
    'methylene-carbons': ['every carbon that gives a negative peak in a DEPT-135 spectrum', 'Only $\\text{CH}_2$ carbons point down in DEPT-135.', 'CH2'],
    'methine-carbons': ['every carbon that gives a peak in a DEPT-90 spectrum', 'Only CH carbons appear in DEPT-90. Aromatic CH carbons count.', 'CH'],
    'carbons-without-hydrogens': ['every carbon that is missing from all the DEPT spectra', 'A carbon with no hydrogens on it gives a signal in the ordinary carbon-13 spectrum and none in any DEPT spectrum.', 'C'] };

  // U7-08 carbon-13 NMR and DEPT
  G['U7-08'] = function (r) {
    const kind = r.pick(['signals', 'signals', 'DEPT click', 'DEPT click', 'DEPT-135 negative', 'DEPT-90']);
    const mol = gPick(r, 'U7-08', gMols), F = facts(mol[1]);
    if (F.unsure || !F.plain || F.n('chirality-centers') !== 0 || gNoCarbonNMR.indexOf(mol[0]) >= 0 || F.carbons < 4) again();
    if (kind === 'signals') {
      return num({ prompt: 'How many signals does the proton-decoupled carbon-13 NMR spectrum of ' + mol[0] + ' show? ' + draw(mol[1], mol[0]),
        answer: F.differentCarbons, hints: ['Each different kind of carbon gives one signal, whatever the number of hydrogens on it.', 'Look for a mirror plane or an axis: carbons that it swaps share a signal.'],
        why: gCap(mol[0]) + ' has ' + F.carbons + ' carbons in ' + F.differentCarbons + ' different environments' + (F.differentCarbons < F.carbons ? ', because symmetry makes some of them equivalent' : ', with no two equivalent') + ': ' + gSignals(F) + '.',
        meta: { kind: kind, py: "struct('" + mol[1] + "').different_carbons" } });
    }
    if (kind === 'DEPT click') {
      const what = r.pick(Object.keys(gDept)), n = F.n(what);
      if (!n) again();
      return molq({ smiles: mol[1], name: mol[0], what: what, most: 0.7, all: true, prompt: 'In the structure of ' + mol[0] + ', click ' + gDept[what][0] + '.',
        hints: ['Count the hydrogens on each carbon: a skeletal drawing leaves them out, so work them out from the bonds.', gDept[what][1]],
        why: gDept[what][1] + ' ' + gThere(n, 'such carbon', 'such carbons', atomList(mol[1], what)), meta: { kind: kind + ': ' + gDept[what][2] } });
    }
    const neg = kind === 'DEPT-135 negative', n = neg ? F.ch2 : F.ch;
    if (n === 0 && r.int(0, 2) > 0) again();
    return num({ prompt: (neg ? 'How many signals point down (negative peaks) in the DEPT-135 spectrum of ' : 'How many signals appear in the DEPT-90 spectrum of ') + mol[0] + '? ' + draw(mol[1], mol[0]),
      answer: n, hints: [neg ? 'Only $\\text{CH}_2$ carbons give negative peaks in DEPT-135.' : 'Only CH carbons appear in DEPT-90. Aromatic CH carbons count.', 'Equivalent carbons share one signal: count different environments, not atoms.'],
      why: gCap(mol[0]) + ' has ' + F.differentCarbons + ' carbon signals: ' + gSignals(F) + '. ' + (neg ? 'The $\\text{CH}_2$ signals are the ones that point down in DEPT-135' : 'The CH signals are the ones that appear in DEPT-90') + ', so the answer is ' + n + '.',
      meta: { kind: kind, py: "struct('" + mol[1] + "')." + (neg ? 'ch2_signals' : 'ch_signals') } });
  };

  // ---------- biochemistry (C16): amino acids, enzyme kinetics and inhibition ----------
  // amino acids with the pKa values biochemistry tables give: [name, alpha-carboxyl, alpha-amino, side chain, 'acid' or 'base' for the side chain]
  const gAA = [['glycine', 2.34, 9.60], ['alanine', 2.34, 9.69], ['valine', 2.32, 9.62], ['leucine', 2.36, 9.60], ['isoleucine', 2.36, 9.68], ['serine', 2.21, 9.15], ['threonine', 2.11, 9.62], ['phenylalanine', 1.83, 9.13],
    ['methionine', 2.28, 9.21], ['proline', 1.99, 10.96], ['asparagine', 2.02, 8.80], ['glutamine', 2.17, 9.13], ['tryptophan', 2.38, 9.39],
    ['aspartic acid', 1.88, 9.60, 3.65, 'acid'], ['glutamic acid', 2.19, 9.67, 4.25, 'acid'], ['histidine', 1.82, 9.17, 6.00, 'base'], ['lysine', 2.18, 8.95, 10.53, 'base'], ['arginine', 2.17, 9.04, 12.48, 'base']];
  // ionizable side chains: [group, amino acid, pKa, charge of the protonated form]
  const gSideChains = [['imidazole side chain', 'histidine', 6.00, 1], ['thiol side chain', 'cysteine', 8.18, 0], ['amino side chain', 'lysine', 10.53, 1], ['phenol side chain', 'tyrosine', 10.07, 0],
    ['carboxyl side chain', 'glutamic acid', 4.25, 0], ['carboxyl side chain', 'aspartic acid', 3.65, 0]];
  const gPKs = function (a) { return fx(a[1], 2) + ' (alpha-carboxyl)' + (a[3] != null ? ', ' : ' and ') + fx(a[2], 2) + ' (alpha-amino)' + (a[3] != null ? ' and ' + fx(a[3], 2) + ' (side chain)' : ''); };
  const gChargeTex = function (z) { return z === 0 ? '$0$' : '$' + (z > 0 ? '+' : '-') + Math.abs(z) + '$'; };

  // C16-01 amino acids and protein structure
  G['C16-01'] = function (r) {
    const kind = r.pick(['isoelectric point', 'isoelectric point', 'net charge', 'ratio of forms', 'fraction protonated']);
    if (kind === 'isoelectric point') {
      const a = r.pick(gAA), lo = a[4] === 'base' ? a[2] : a[1], hi = a[4] === 'acid' ? a[3] : a[4] === 'base' ? a[3] : a[2], pI = (lo + hi) / 2;
      const why = a[4] === 'acid' ? 'The form with no net charge has one carboxyl group ionized. It lies between the two carboxyl pKa values, so' : a[4] === 'base' ? 'The form with no net charge has lost the proton of its alpha-carboxyl group and one more. It lies between the two highest pKa values, so'
        : 'With no ionizable side chain, the form with no net charge (the zwitterion) lies between the two pKa values, so';
      return num({ prompt: gCap(a[0]) + ' has pKa values of ' + gPKs(a) + '. What is its isoelectric point?' + gDP2,
        answer: pI, dp: 2, hints: ['The isoelectric point is the average of the two pKa values on either side of the form with no net charge.',
          a[4] === 'acid' ? 'An acidic amino acid has no net charge when just one of its two carboxyl groups is ionized.' : a[4] === 'base' ? 'A basic amino acid has no net charge only after its alpha-carboxyl group and one of its two positive groups have lost a proton.'
            : 'With no ionizable side chain, average the alpha-carboxyl and alpha-amino pKa values.'],
        why: why + ' ' + tex('\\text{pI} = \\dfrac{' + fx(lo, 2) + ' + ' + fx(hi, 2) + '}{2} = ' + fx(pI, 2)) + '.',
        meta: { kind: kind + (a[4] ? ' ' + a[4] : ''), py: 'chem.isoelectric_point([(' + a[1] + ', 0), (' + a[2] + ', 1)' + (a[3] != null ? ', (' + a[3] + ', ' + (a[4] === 'base' ? 1 : 0) + ')' : '') + '])' } });
    }
    if (kind === 'net charge') {
      const a = r.pick(gAA), pH = r.pick([1.0, 3.0, 5.0, 7.0, 8.0, 11.0, 13.0]), pks = [a[1], a[2]].concat(a[3] != null ? [a[3]] : []);
      if (pks.some(function (p) { return Math.abs(p - pH) < 1.2; })) again();
      const z = (pH > a[1] ? -1 : 0) + (pH < a[2] ? 1 : 0) + (a[4] === 'acid' ? (pH > a[3] ? -1 : 0) : a[4] === 'base' ? (pH < a[3] ? 1 : 0) : 0);
      const others = r.shuffle([-2, -1, 0, 1, 2].filter(function (v) { return v !== z; })).slice(0, 3);
      const parts = ['the alpha-carboxyl group is ' + (pH > a[1] ? 'ionized ($-1$)' : 'protonated ($0$)'), 'the alpha-amino group is ' + (pH < a[2] ? 'protonated ($+1$)' : 'neutral ($0$)')];
      if (a[4] === 'acid') parts.push('the side-chain carboxyl group is ' + (pH > a[3] ? 'ionized ($-1$)' : 'protonated ($0$)'));
      if (a[4] === 'base') parts.push('the side chain is ' + (pH < a[3] ? 'protonated ($+1$)' : 'neutral ($0$)'));
      return mc(r, { prompt: gCap(a[0]) + ' has pKa values of ' + gPKs(a) + '. What is the net charge of its main form at pH ' + fx(pH, 1) + '?',
        right: gChargeTex(z), wrong: others.map(gChargeTex),
        hints: ['Take each ionizable group in turn: below its pKa it holds its proton, above its pKa it has lost it.', 'A carboxyl group is 0 with its proton and $-1$ without. An amino group is $+1$ with its proton and 0 without.'],
        why: 'At pH ' + fx(pH, 1) + ' ' + gList(parts) + '. The net charge is ' + gChargeTex(z) + '.',
        meta: { kind: kind } });
    }
    if (kind === 'ratio of forms') {
      const a = r.pick(gAA), carboxyl = r.int(0, 1) === 1, pK = carboxyl ? a[1] : a[2], d = r.int(-150, 150) / 100;
      if (Math.abs(d) < 0.1) again();
      const pH = roundTo(pK + d, 2), ratio = Math.pow(10, pH - pK);
      const top = carboxyl ? '[\\text{COO}^-]' : '[\\text{NH}_2]', bot = carboxyl ? '[\\text{COOH}]' : '[\\text{NH}_3^+]';
      return num({ prompt: 'The alpha-' + (carboxyl ? 'carboxyl' : 'amino') + ' group of ' + a[0] + ' has a pKa of ' + fx(pK, 2) + '. At pH ' + fx(pH, 2) + ', what is the ratio ' + tex(top + '/' + bot) + '?' + gSF3 + gSci(ratio, 3),
        answer: ratio, sf: 3, hints: ['Use the Henderson-Hasselbalch equation: $\\text{pH} = \\text{p}K_a + \\log([\\text{base}]/[\\text{acid}])$.', 'The ratio is $10^{\\text{pH} - \\text{p}K_a}$.'],
        why: tex('\\dfrac{' + top + '}{' + bot + '} = 10^{' + fx(pH, 2) + ' - ' + fx(pK, 2) + '} = 10^{' + fx(pH - pK, 2) + '} = ' + tsg(ratio, 3)) + '.',
        meta: { kind: kind, py: '10 ** (' + pH + ' - ' + pK + ')' } });
    }
    const s = r.pick(gSideChains), d = r.int(-150, 150) / 100, pH = roundTo(s[2] + d, 1);
    if (Math.abs(pH - s[2]) < 0.05) again();
    const f = 1 / (1 + Math.pow(10, pH - s[2]));
    return num({ prompt: 'The ' + s[0] + ' of ' + s[1] + ' has a pKa of about ' + fx(s[2], 2) + '. What fraction of these side chains is protonated at pH ' + fx(pH, 1) + '? Give your answer as a decimal to three decimal places.',
      answer: f, dp: 3, hints: ['The ratio of deprotonated to protonated forms is $10^{\\text{pH} - \\text{p}K_a}$.', 'The fraction protonated is $\\dfrac{1}{1 + 10^{\\text{pH} - \\text{p}K_a}}$.'],
      why: tex('10^{' + fx(pH, 1) + ' - ' + fx(s[2], 2) + '} = ' + tsg(Math.pow(10, pH - s[2]), 3)) + ', so the fraction protonated is ' + tex('\\dfrac{1}{1 + ' + tsg(Math.pow(10, pH - s[2]), 3) + '} = ' + fx(f, 3)) + '. ' +
        (pH < s[2] ? 'Below the pKa more than half is protonated.' : 'Above the pKa less than half is protonated.'),
      meta: { kind: kind, py: '1 / (1 + 10 ** (' + pH + ' - ' + s[2] + '))' } });
  };

  const gUmol = '\\ \\mu\\text{mol/min}', gmM = '\\ \\text{mM}';

  // C16-03 enzyme kinetics
  G['C16-03'] = function (r) {
    const kind = r.pick(['velocity', 'substrate for a fraction', 'turnover number', 'maximum velocity', 'catalytic efficiency']);
    const Km = r.pick([0.20, 0.50, 1.0, 1.5, 2.0, 2.5, 4.0, 5.0, 8.0, 10, 12, 20]), Vmax = r.int(4, 100) * 5;
    if (kind === 'velocity' || kind === 'maximum velocity') {
      const S = roundTo(Km * r.pick([0.2, 0.25, 0.5, 1.5, 2, 3, 4, 5, 9]), 2), v = Vmax * S / (Km + S);
      if (kind === 'velocity') {
        return num({ prompt: 'An enzyme has ' + tex('V_\\text{max} = ' + Vmax + gUmol) + ' and ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. Find the velocity at ' + tex('[S] = ' + tsg(S, 2) + gmM) + ', in μmol/min.' + gSF3,
          answer: v, sf: 3, unit: 'μmol/min', hints: ['Use the Michaelis-Menten equation: $v = \\dfrac{V_\\text{max}[S]}{K_m + [S]}$.', 'Keep $K_m$ and $[S]$ in the same unit.'],
          why: tex('v = \\dfrac{' + Vmax + ' \\times ' + tsg(S, 2) + '}{' + tsg(Km, 2) + ' + ' + tsg(S, 2) + '} = ' + tsg(v, 3)) + ' μmol/min, which is ' + fx(100 * v / Vmax, 0) + '% of $V_\\text{max}$.',
          meta: { kind: kind, py: 'chem.michaelis_menten(' + S + ', ' + Vmax + ', ' + Km + ')' } });
      }
      const vp = Number(sg(v, 3)), Vm = vp * (Km + S) / S;
      return num({ prompt: 'An enzyme with ' + tex('K_m = ' + tsg(Km, 2) + gmM) + ' has a velocity of ' + tex(tsg(vp, 3) + gUmol) + ' at ' + tex('[S] = ' + tsg(S, 2) + gmM) + '. Find ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
        answer: Vm, sf: 3, unit: 'μmol/min', hints: ['Rearrange the Michaelis-Menten equation for $V_\\text{max}$.', '$V_\\text{max} = v\\,\\dfrac{K_m + [S]}{[S]}$.'],
        why: tex('V_\\text{max} = ' + tsg(vp, 3) + ' \\times \\dfrac{' + tsg(Km, 2) + ' + ' + tsg(S, 2) + '}{' + tsg(S, 2) + '} = ' + tsg(Vm, 3)) + ' μmol/min.',
        meta: { kind: kind, py: vp + ' * (' + Km + ' + ' + S + ') / ' + S } });
    }
    if (kind === 'substrate for a fraction') {
      const pct = r.pick([10, 20, 25, 40, 60, 75, 80, 90, 95]), f = pct / 100, S = f * Km / (1 - f);
      return num({ prompt: 'An enzyme has ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. What substrate concentration, in mM, gives ' + pct + '% of ' + tex('V_\\text{max}') + '?' + gSF3,
        answer: S, sf: 3, unit: 'mM', hints: ['Set $v/V_\\text{max} = \\dfrac{[S]}{K_m + [S]}$ equal to the fraction wanted.', 'Solving for $[S]$ gives $[S] = \\dfrac{f}{1 - f}K_m$.'],
        why: tex('[S] = \\dfrac{' + fx(f, 2) + '}{1 - ' + fx(f, 2) + '} \\times ' + tsg(Km, 2) + ' = ' + tsg(S, 3)) + ' mM. At $[S] = K_m$ the velocity is exactly half of $V_\\text{max}$.',
        meta: { kind: kind, py: pct + ' / 100 / (1 - ' + pct + ' / 100) * ' + Km } });
    }
    if (kind === 'turnover number') {
      const Vm = r.int(2, 180) * 5, Et = r.pick([0.010, 0.020, 0.050, 0.10, 0.25, 0.40, 0.50, 1.0, 2.0]), kcat = Vm / Et;
      return num({ prompt: 'At saturating substrate a reaction runs at ' + tex('V_\\text{max} = ' + Vm + '\\ \\mu\\text{M/s}') + ' with a total enzyme concentration of ' + tex(tsg(Et, 2) + '\\ \\mu\\text{M}') + '. Find ' + tex('k_\\text{cat}') + ' in ' + tex('\\text{s}^{-1}') + '.' + gSF3 + gSci(kcat, 3),
        answer: kcat, sf: 3, unit: 's^-1', hints: ['At saturation every enzyme molecule is working, so $V_\\text{max} = k_\\text{cat}[E]_t$.', 'Divide $V_\\text{max}$ by the total enzyme concentration, in the same concentration unit.'],
        why: tex('k_\\text{cat} = \\dfrac{V_\\text{max}}{[E]_t} = \\dfrac{' + Vm + '}{' + tsg(Et, 2) + '} = ' + tsg(kcat, 3) + '\\ \\text{s}^{-1}') + ': each enzyme molecule turns over that many substrate molecules every second.',
        meta: { kind: kind, py: Vm + ' / ' + Et } });
    }
    const kcat = r.pick([1.5, 12, 40, 150, 400, 1000, 2500, 14000]), KmU = r.pick([2.0, 5.0, 12, 25, 40, 95, 150, 400, 2500]), eff = kcat / (KmU * 1e-6);
    return num({ prompt: 'An enzyme has ' + tex('k_\\text{cat} = ' + kcat + '\\ \\text{s}^{-1}') + ' and ' + tex('K_m = ' + tsg(KmU, 2) + '\\ \\mu\\text{M}') + '. Find its catalytic efficiency, ' + tex('k_\\text{cat}/K_m') + ', in ' + tex('\\text{M}^{-1}\\text{s}^{-1}') +
        '.' + gSF2 + ' Type a power of ten as, for example, 1.6e7.',
      answer: eff, sf: 2, unit: 'M^-1 s^-1', hints: ['Convert $K_m$ from μM to M first: $1\\ \\mu\\text{M} = 10^{-6}\\ \\text{M}$.', 'Then divide $k_\\text{cat}$ by $K_m$.'],
      why: tex('\\dfrac{k_\\text{cat}}{K_m} = \\dfrac{' + kcat + '}{' + tsg(KmU * 1e-6, 2) + '} = ' + tsg(eff, 2) + '\\ \\text{M}^{-1}\\text{s}^{-1}') + '. Values near ' + tex('10^8') + ' to ' + tex('10^9') + ' mean the enzyme is limited only by how fast substrate can diffuse to it.',
      meta: { kind: kind, py: kcat + ' / (' + KmU + ' * 1e-6)' } });
  };

  const gLBx = '\\ \\text{mM}^{-1}', gLBy = '\\ \\text{min}/\\mu\\text{mol}';
  // how a Lineweaver-Burk line changes, and what that means
  const gInhib = [['Competitive inhibitor', 'has the same y-intercept as the control but a steeper slope', 'The y-intercept, $1/V_\\text{max}$, is unchanged, so $V_\\text{max}$ is unchanged; the steeper slope means a higher apparent $K_m$. More substrate can outcompete the inhibitor.'],
    ['Competitive inhibitor', 'crosses the y-axis at the same point as the control, and crosses the x-axis closer to the origin', 'The same y-intercept means the same $V_\\text{max}$. An x-intercept, $-1/K_m$, closer to zero means a higher apparent $K_m$.'],
    ['Uncompetitive inhibitor', 'is parallel to the control line and lies above it', 'A parallel line has the same slope, $K_m/V_\\text{max}$, with a higher y-intercept: $V_\\text{max}$ and the apparent $K_m$ fall by the same factor. The inhibitor binds only the enzyme-substrate complex.'],
    ['Uncompetitive inhibitor', 'has the same slope as the control but a higher y-intercept and an x-intercept farther from the origin', 'The same slope with a higher y-intercept means $V_\\text{max}$ and the apparent $K_m$ both fall by the same factor.'],
    ['Pure noncompetitive inhibitor', 'crosses the x-axis at the same point as the control but has a higher y-intercept', 'The same x-intercept, $-1/K_m$, means $K_m$ is unchanged; the higher y-intercept means a lower $V_\\text{max}$. More substrate cannot restore the velocity.'],
    ['Pure noncompetitive inhibitor', 'has a steeper slope and a higher y-intercept than the control, and the two lines meet on the x-axis', 'Lines that meet on the x-axis share $-1/K_m$, so $K_m$ is unchanged, while the higher y-intercept means a lower $V_\\text{max}$.'],
    ['Not an inhibitor: the velocity has gone up', 'crosses the x-axis at the same point as the control but has a lower y-intercept', 'A lower y-intercept, $1/V_\\text{max}$, means a higher $V_\\text{max}$: the compound speeds the enzyme up, so it is an activator and not an inhibitor.']];

  // C16-04 enzyme regulation and inhibition
  G['C16-04'] = function (r) {
    const kind = r.pick(['Vmax from the intercept', 'Km from the intercept', 'Km from two points', 'apparent Km', 'apparent Vmax', 'kind of inhibitor']);
    if (kind === 'kind of inhibitor') {
      const s = r.pick(gInhib), names = ['Competitive inhibitor', 'Uncompetitive inhibitor', 'Pure noncompetitive inhibitor', 'Not an inhibitor: the velocity has gone up'];
      return mc(r, { prompt: 'A compound is added to an enzyme assay. On a Lineweaver-Burk plot, the new line ' + s[1] + '. What is the compound?',
        right: s[0], wrong: names.filter(function (n) { return n !== s[0]; }),
        hints: ['The y-intercept is $1/V_\\text{max}$ and the x-intercept is $-1/K_m$.', 'Decide what has happened to $V_\\text{max}$ and to the apparent $K_m$, then match the pattern.'],
        why: s[2], meta: { kind: kind + ': ' + s[0] } });
    }
    if (kind === 'Vmax from the intercept') {
      const Vm = r.pick([20, 25, 40, 50, 80, 100, 125, 200, 250, 400, 500]), b = 1 / Vm;
      return num({ prompt: 'A Lineweaver-Burk plot crosses the y-axis at ' + tex(gMin(b) + gLBy) + '. Find ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
        answer: Vm, sf: 3, unit: 'μmol/min', hints: ['The y-intercept of a Lineweaver-Burk plot is $1/V_\\text{max}$.'],
        why: tex('V_\\text{max} = \\dfrac{1}{' + gMin(b) + '} = ' + tsg(Vm, 3)) + ' μmol/min.',
        meta: { kind: kind, py: '1 / ' + b } });
    }
    if (kind === 'Km from the intercept') {
      const Km = r.pick([0.20, 0.25, 0.40, 0.50, 0.80, 1.0, 1.25, 2.0, 2.5, 4.0, 5.0, 8.0, 10]), x = -1 / Km;
      return num({ prompt: 'A Lineweaver-Burk line crosses the x-axis at ' + tex('-' + gMin(1 / Km) + gLBx) + '. Find ' + tex('K_m') + ' in mM.' + gSF3,
        answer: Km, sf: 3, unit: 'mM', hints: ['The x-intercept of a Lineweaver-Burk plot is $-1/K_m$.'],
        why: tex('K_m = \\dfrac{-1}{-' + gMin(1 / Km) + '} = ' + tsg(Km, 3)) + ' mM.',
        meta: { kind: kind, py: '-1 / ' + x } });
    }
    if (kind === 'Km from two points') {
      const Vm = r.pick([20, 25, 40, 50, 100, 200]), Km = r.pick([0.50, 1.0, 2.0, 2.5, 4.0, 5.0, 10]), xs = r.shuffle([0.10, 0.20, 0.25, 0.40, 0.50, 0.80, 1.0]).slice(0, 2).sort(function (p, q) { return p - q; });
      const ys = xs.map(function (x) { return Number(((Km * x + 1) / Vm).toPrecision(8)); });
      if (ys.some(function (y) { return String(y).length > 7; })) again();
      const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]), icpt = ys[0] - slope * xs[0], found = slope / icpt;
      return num({ prompt: 'A Lineweaver-Burk line passes through ' + tex('(1/[S],\\ 1/v) = (' + xs[0] + ',\\ ' + ys[0] + ')') + ' and ' + tex('(' + xs[1] + ',\\ ' + ys[1] + ')') + ', with ' + tex('[S]') + ' in mM and ' + tex('v') + ' in μmol/min. Find ' + tex('K_m') + ' in mM.' + gSF3,
        answer: found, sf: 3, unit: 'mM', hints: ['Find the slope of the line from the two points.', 'Find the y-intercept from the slope and one point: it equals $1/V_\\text{max}$.', 'The slope is $K_m/V_\\text{max}$, so $K_m$ is the slope divided by the y-intercept.'],
        why: 'Slope: ' + tex('\\dfrac{' + ys[1] + ' - ' + ys[0] + '}{' + xs[1] + ' - ' + xs[0] + '} = ' + tsg(slope, 3)) + '. Intercept: ' + tex(ys[0] + ' - ' + tsg(slope, 3) + ' \\times ' + xs[0] + ' = ' + tsg(icpt, 3)) + '. ' +
          tex('K_m = \\dfrac{' + tsg(slope, 3) + '}{' + tsg(icpt, 3) + '} = ' + tsg(found, 3)) + ' mM, and ' + tex('V_\\text{max} = 1/' + tsg(icpt, 3) + ' = ' + tsg(1 / icpt, 3)) + ' μmol/min.',
        meta: { kind: kind, py: '(lambda s: s / (' + ys[0] + ' - s * ' + xs[0] + '))((' + ys[1] + ' - ' + ys[0] + ') / (' + xs[1] + ' - ' + xs[0] + '))' } });
    }
    const I = r.pick([1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0, 10, 15, 20]), Ki = r.pick([0.50, 1.0, 2.0, 2.5, 4.0, 5.0, 10]), factor = 1 + I / Ki;
    if (kind === 'apparent Km') {
      const Km = r.pick([0.20, 0.50, 1.0, 1.5, 2.0, 2.5, 4.0, 5.0, 8.0]), app = Km * factor;
      return num({ prompt: 'An enzyme has ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. A competitive inhibitor is present at ' + tex(tsg(I, 2) + '\\ \\mu\\text{M}') + ' and has ' + tex('K_i = ' + tsg(Ki, 2) + '\\ \\mu\\text{M}') + '. Find the apparent ' + tex('K_m') + ' in mM.' + gSF3,
        answer: app, sf: 3, unit: 'mM', hints: ['A competitive inhibitor raises the apparent $K_m$ and leaves $V_\\text{max}$ alone.', 'Apparent $K_m = K_m\\left(1 + \\dfrac{[I]}{K_i}\\right)$.'],
        why: tex('K_m^\\text{app} = ' + tsg(Km, 2) + ' \\times \\left(1 + \\dfrac{' + tsg(I, 2) + '}{' + tsg(Ki, 2) + '}\\right) = ' + tsg(Km, 2) + ' \\times ' + tsg(factor, 3) + ' = ' + tsg(app, 3)) + ' mM.',
        meta: { kind: kind, py: Km + ' * (1 + ' + I + ' / ' + Ki + ')' } });
    }
    const Vm = r.int(4, 100) * 5, app = Vm / factor;
    return num({ prompt: 'An enzyme has ' + tex('V_\\text{max} = ' + Vm + gUmol) + '. A pure noncompetitive inhibitor is present at ' + tex(tsg(I, 2) + '\\ \\mu\\text{M}') + ' and has ' + tex('K_i = ' + tsg(Ki, 2) + '\\ \\mu\\text{M}') + '. Find the apparent ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
      answer: app, sf: 3, unit: 'μmol/min', hints: ['A pure noncompetitive inhibitor lowers $V_\\text{max}$ and leaves $K_m$ alone.', 'Apparent $V_\\text{max} = \\dfrac{V_\\text{max}}{1 + [I]/K_i}$.'],
      why: tex('V_\\text{max}^\\text{app} = \\dfrac{' + Vm + '}{1 + ' + tsg(I, 2) + '/' + tsg(Ki, 2) + '} = \\dfrac{' + Vm + '}{' + tsg(factor, 3) + '} = ' + tsg(app, 3)) + ' μmol/min.',
      meta: { kind: kind, py: Vm + ' / (1 + ' + I + ' / ' + Ki + ')' } });
  };

  // Written by scripts/gen_used.js; do not edit. The library compounds that each lesson with a structure generator already uses in its own
  // examples, records and questions: its generator leaves them out.
  const gUsedIn = {
    'C14-01': ['acetone', 'aspirin', 'propene'],
    'C14-02': ['2-methylcyclohexanol', '2-methylpentane', 'aspirin', 'butan-1-ol', 'methylcyclohexane', 'phenol'],
    'C14-05': ['2,3-dibromobutane', 'ibuprofen'],
    'C15-01': ['1-bromobutane', '2-bromobutane', 'ethyl acetate'],
    'U7-01': ['4-methoxybenzaldehyde', 'benzonitrile', 'hexan-2-one', 'methyl benzoate'],
    'U7-02': ['pentane-2,4-dione'],
    'U7-08': ['1-phenylethanol', 'ethyl acetate'],
    'U8-03': ['diethyl propanedioate', 'propan-2-ol']
  };
  const gFree = function (lesson, mol) { return (gUsedIn[lesson] || []).indexOf(mol[0]) < 0; };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _h: { roundTo: roundTo, fx: fx, parts: parts, sg: sg, tsg: tsg, key: key, tf: tf, spread: spread, facts: facts, atomList: atomList } };
  // the data behind the problems, for the cross-check (gen/gen_xcheck.py): absent when a part is left out of a test build
  api._data = function () {
    const d = {};
    if (typeof gReactions !== 'undefined') d.reactions = gReactions.concat(gDecomp).map(function (rx) { return { eq: gEqPlain(rx), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gThermo !== 'undefined') d.thermo = gThermo.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1].replace(/\(\w+\)$/, '').replace('C2H5OH', 'C2H6O'); }).join(' + '); };
      return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gEquil !== 'undefined') d.equil = gEquil.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1]; }).join(' + '); }; return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gEntropyRx !== 'undefined') d.entropy = gEntropyRx.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1].replace(/\(\w+\)$/, '').replace('C2H5OH', 'C2H6O'); }).join(' + '); };
      return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gKsp !== 'undefined') d.ksp = gKsp;
    if (typeof gCouples !== 'undefined') d.couples = gCouples;
    if (typeof gPlate !== 'undefined') d.plate = gPlate;
    if (typeof gIons !== 'undefined') d.ions = gIons;
    if (typeof gPrecip !== 'undefined') d.precip = gPrecip;
    if (typeof gAcidBase !== 'undefined') d.acids = gAcidBase;
    if (typeof gColl !== 'undefined') d.coll = gColl;
    if (typeof gIsobars !== 'undefined') d.isobars = gIsobars;
    if (typeof gMols !== 'undefined') d.mols = gMols.concat(gFlatChiral, gStereo, gAlkenes, gGroupMore);
    if (typeof gDecays !== 'undefined') d.decays = gDecays;
    return d;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
