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
  // given) or `near` (10 for "to the nearest 10 m"); a count has none of them.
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
    else if (o.near) { answer = String(roundTo(o.answer, 2)); tol = String(Number((o.near * fair(o.answer / o.near, 0)).toPrecision(3))); }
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
  G['C8-01'] = function (r) {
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
  G['C8-02'] = function (r) {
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
  G['C8-03'] = function (r) {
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
  G['C8-04'] = function (r) {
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
  G['C8-05'] = function (r) {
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
  G['C9-01'] = function (r) {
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
  G['C9-02'] = function (r) {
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
  G['C9-04'] = function (r) {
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
  G['C9-05'] = function (r) {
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
  G['C9-06'] = function (r) {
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
  G['C9-07'] = function (r) {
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
  G['C9-08'] = function (r) {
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
  G['C9-09'] = function (r) {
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
  G['C9-10'] = function (r) {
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
  G['C9-11'] = function (r) {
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

  // ---------------------------------------------------------------------------------------------------------------------
  // A1, atmospheric thermodynamics: moist air, thickness, potential temperature, saturation, cloud base, stability
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a1Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K', a1Rd = tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}'), a1Grav = tex('g = 9.81\\ \\mathrm{m/s^2}');
  const a1Bolton = tex('e_\\mathrm{s} = 6.112\\,\\exp\\!\\left(\\dfrac{17.67\\,t}{t + 243.5}\\right)') + ' hPa, with ' + tex('t') + ' in °C';
  // a temperature in text with a true minus sign; a whole number with its thousands marked, in text and in math; a number inside a formula, in
  // parentheses when it is negative
  const a1C = function (t, d) { return fx(t, d == null ? 1 : d).replace('-', '−') + ' °C'; };
  const a1N = function (x) { return x.toLocaleString('en-US'); };
  const a1M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a1P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a1Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // the same answer must come out for a learner who rounds along the way
  const a1Same = function (a, b, dp) { if (fx(a, dp) !== fx(b, dp)) again(); };

  // where air is sampled: [words, pressure in hPa, temperature in °C, relative humidity in percent]
  const a1Damp = [
    ['above a lagoon', [1006, 1016, 1], [26, 32, 0.5], [58, 78, 1]],
    ['in a palm house', [994, 1014, 1], [23, 29, 0.5], [72, 92, 1]],
    ['in a clearing of a rain forest', [978, 1004, 1], [24, 29, 0.5], [74, 92, 1]],
    ['over a salt marsh in August', [1006, 1020, 1], [22, 29, 0.5], [62, 86, 1]]
  ];
  const a1Places = a1Damp.concat([
    ['at an airfield on a high plateau', [770, 840, 1], [14, 29, 0.5], [25, 55, 1]],
    ['at the top of a mountain railroad', [690, 750, 1], [3, 14, 0.5], [45, 90, 1]],
    ['over a frosty meadow', [1004, 1030, 1], [-12, -2, 0.5], [80, 98, 1]]
  ]);
  const a1Draw = function (r, s) {
    const p = r.step.apply(null, s[1]), T = r.step.apply(null, s[2]), e = E().satVapor(T) * r.step.apply(null, s[3]) / 100;
    return { p: p, T: T, e: roundTo(e, 1), w: roundTo(E().mixingRatio(e, p), 1) };
  };
  // two masses of air side by side: [words, pressure, [name, temperature, relative humidity] twice]
  const a1Pairs = [
    ['A dry line separates two masses of air on a plain', [925, 970, 1], ['West of the line', [33, 39, 0.5], [9, 17, 1]], ['East of the line', [27, 31, 0.5], [55, 70, 1]]],
    ['On a summer afternoon a sea breeze has pushed a little way inland', [1008, 1018, 1], ['Over the hot land', [30, 36, 0.5], [25, 40, 1]], ['In the sea breeze', [21, 25, 0.5], [72, 88, 1]]],
    ['The door of a greenhouse stands open on a winter morning', [990, 1015, 1], ['Inside', [23, 30, 0.5], [70, 88, 1]], ['Outside', [-4, 9, 0.5], [55, 85, 1]]]
  ];
  G['A1-01'] = function (r) {
    const kind = r.pick(['density', 'virtual temperature', 'vapor from density', 'two air masses', 'lightest or heaviest']);
    const short = tex('T_\\mathrm{v} = T(1 + 0.61w)') + ', with ' + tex('T') + ' in kelvins (' + a1Zero + ') and ' + tex('w') + ' in kg/kg';
    if (kind === 'density') {
      const s = r.pick(a1Places), q = a1Draw(r, s), tv = (q.T + 273.15) * (1 + 0.00061 * q.w), d = 100 * q.p / (287 * tv), dry = 100 * q.p / (287 * (q.T + 273.15)), less = 100 * (1 - d / dry);
      return num({ prompt: 'The air ' + s[0] + ' has a pressure of ' + q.p + ' hPa, a temperature of ' + a1C(q.T) + ' and a mixing ratio of ' + fx(q.w, 1) + ' g/kg. Use ' + short + ', and ' + a1Rd + '. One hectopascal is 100 Pa. What is the density of this air? Answer in kg/m³ to three decimal places.',
        answer: d, dp: 3, tol: 0.001, unit: 'kg/m³', hints: ['Put the whole effect of the vapor into the temperature first. After that the gas law for dry air will serve.', tex('\\rho = \\dfrac{p}{R_\\mathrm{d}T_\\mathrm{v}}') + ', with the pressure in pascals.'],
        why: tex('T_\\mathrm{v} = ' + fx(q.T + 273.15, 2) + ' \\times (1 + 0.61 \\times ' + fx(q.w / 1000, 4) + ') = ' + fx(tv, 2)) + ' K, and ' + tex('\\rho = \\dfrac{' + a1M(100 * q.p) + '}{287 \\times ' + fx(tv, 2) + '} = ' + fx(d, 3)) + ' kg/m³. ' +
          (less >= 0.6 ? 'Dry air at the same temperature and pressure would have ' + fx(dry, 3) + ' kg/m³: vapor makes air lighter, not heavier.' : 'The vapor lightens it by only ' + fx(less, 1) + '%; ' + (q.p < 900 ? 'the height of the place matters far more.' : 'there is little of it in air this cold.')),
        meta: { kind: kind, py: '100 * ' + q.p + ' / (287 * (' + q.T + ' + 273.15) + 0.61 * 0.287 * ' + q.w + ' * (' + q.T + ' + 273.15))' } });
    }
    if (kind === 'virtual temperature') {
      const s = r.pick(a1Damp), q = a1Draw(r, s), w = 0.622 * q.e / (q.p - q.e), tv = (q.T + 273.15) * (1 + w / 0.622) / (1 + w);
      return num({ prompt: 'The air ' + s[0] + ' is at ' + a1C(q.T) + ' and ' + q.p + ' hPa, and its vapor pressure is ' + fx(q.e, 1) + ' hPa. Use ' + tex('w = \\dfrac{0.622\\,e}{p - e}') + ' and the exact form ' + tex('T_\\mathrm{v} = T\\,\\dfrac{1 + w/0.622}{1 + w}') + ', with ' + tex('w') + ' in kg/kg and ' + tex('T') +
          ' in kelvins (' + a1Zero + '). What is its virtual temperature? Answer in °C to one decimal place.',
        answer: tv - 273.15, dp: 1, unit: '°C', hints: ['The virtual temperature is the temperature at which dry air would be as light as this air, so it lies above the reading of the thermometer.', 'Find the mixing ratio first and keep four figures of it. Stay in kelvins until the last step.'],
        why: tex('w = \\dfrac{0.622 \\times ' + fx(q.e, 1) + '}{' + q.p + ' - ' + fx(q.e, 1) + '} = ' + fx(w, 5)) + ' and ' + tex('T_\\mathrm{v} = ' + fx(q.T + 273.15, 2) + ' \\times \\dfrac{' + fx(1 + w / 0.622, 5) + '}{' + fx(1 + w, 5) + '} = ' + fx(tv, 2)) + ' K, which is ' + fx(tv - 273.15, 1) +
          ' °C. Dry air would have to be ' + fx(tv - q.T - 273.15, 1) + ' °C warmer than this air to be as light.',
        meta: { kind: kind, py: '(' + q.T + ' + 273.15) / (1 - 0.378 * ' + q.e + ' / ' + q.p + ') - 273.15' } });
    }
    if (kind === 'vapor from density') {
      const s = r.pick(a1Damp), q = a1Draw(r, s), tv = roundTo((q.T + 273.15) * (1 + 0.00061 * q.w) - 273.15, 1), k = (tv + 273.15) / (q.T + 273.15), w = (k - 1) / 0.61;
      return num({ prompt: 'Moist air ' + s[0] + ' is at ' + a1C(q.T) + '. It has the same density as dry air at ' + a1C(tv) + ' and the same pressure. Use ' + short + '. What is the mixing ratio of the moist air? Answer in g/kg to one decimal place.',
        answer: 1000 * w, dp: 1, tol: 0.1, unit: 'g/kg', hints: ['The temperature at which dry air is as light as the sample has a name of its own.', 'Divide the two temperatures in kelvins and keep five decimals. Take away 1, then divide by 0.61.'],
        why: 'The virtual temperature is ' + a1C(tv) + ', so ' + tex('1 + 0.61w = \\dfrac{' + fx(tv + 273.15, 2) + '}{' + fx(q.T + 273.15, 2) + '} = ' + fx(k, 5)) + ' and ' + tex('w = ' + fx(w, 4)) + ' kg/kg, or ' + fx(1000 * w, 1) + ' g/kg. Near 300 K each degree between the two temperatures stands for about 5.5 g/kg of vapor.',
        meta: { kind: kind, py: '1000 * (' + tv + ' - ' + q.T + ') / (0.61 * (' + q.T + ' + 273.15))' } });
    }
    if (kind === 'two air masses') {
      const s = r.pick(a1Pairs), p = r.step.apply(null, s[1]);
      const A = [s[2], s[3]].map(function (m) {
        const T = r.step.apply(null, m[1]), w = roundTo(2 * E().mixingRatio(E().satVapor(T) * r.step.apply(null, m[2]) / 100, p), 0) / 2, tv = (T + 273.15) * (1 + 0.00061 * w) - 273.15, rho = function (x) { return 100 * p / (287 * (x + 273.15)); };
        a1Same(rho(tv), rho(roundTo(tv, 1)), 3);
        return { name: m[0], T: T, w: w, tv: tv, d: rho(tv) };
      }), gap = A[0].T - A[1].T, gapV = A[0].tv - A[1].tv;
      if (A[0].w < 0.5 || A[1].w < 0.5 || gapV < 0.8 || fx(A[0].d, 3) === fx(A[1].d, 3)) again();
      return tb({ prompt: s[0] + ', where the pressure is ' + p + ' hPa (one hectopascal is 100 Pa). Use ' + short + ', and ' + tex('\\rho = p/(R_\\mathrm{d}T_\\mathrm{v})') + ' with ' + a1Rd + '. Fill in the virtual temperatures in °C to one decimal place and the densities in kg/m³ to three decimal places.',
        header: ['Air', 'Temperature (°C)', 'Mixing ratio (g/kg)', 'Virtual temperature (°C)', 'Density (kg/m³)'],
        rows: A.map(function (a) { return [a.name, fx(a.T, 1).replace('-', '−'), fx(a.w, 1), a1Cell(a.tv, 1), a1Cell(a.d, 3, 0.001)]; }),
        hints: ['Turn each mixing ratio into kg/kg and each temperature into kelvins first.', 'The density takes the virtual temperature in kelvins and the pressure in pascals.'],
        why: A.map(function (a) { return a.name + ': ' + tex(fx(a.T + 273.15, 2) + ' \\times (1 + 0.61 \\times ' + fx(a.w / 1000, 4) + ') = ' + fx(a.tv + 273.15, 2)) + ' K, or ' + a1C(a.tv) + ', and ' + tex(a1M(100 * p) + '/(287 \\times ' + fx(a.tv + 273.15, 2) + ') = ' + fx(a.d, 3)) + ' kg/m³. '; }).join('') +
          (gapV < gap ? 'The temperatures differ by ' + fx(gap, 1) + ' °C and the virtual temperatures by only ' + fx(gapV, 1) + ' °C, but the cooler air is still the denser.' : 'The temperatures differ by ' + fx(gap, 1) + ' °C and the virtual temperatures by ' + fx(gapV, 1) + ' °C: the warm air is also the moister, and lighter on both counts.'),
        meta: { kind: kind, py: '[v for T, w in [(' + A[0].T + ', ' + A[0].w + '), (' + A[1].T + ', ' + A[1].w + ')] for tv in [(T + 273.15) + 0.00061 * w * (T + 273.15)] for v in (tv - 273.15, ' + p + ' / (2.87 * tv))]' } });
    }
    const light = r.int(0, 1) === 1, T0 = r.step(24, 31, 0.5), w0 = r.int(13, 18), tv = function (s) { return (s[0] + 273.15) * (1 + 0.00061 * s[1]) - 273.15; };
    // the right one first, then the picks of someone who looks at the thermometer alone, at the vapor alone, or thinks vapor makes air heavy
    const set = light ? [[T0, w0], [T0 + r.step(0.5, 1.5, 0.5), r.int(4, 7)], [T0 - r.step(3, 5, 0.5), w0 + r.int(1, 3)], [T0 - r.step(0.5, 2, 0.5), r.int(1, 3)]]
      : [[T0, r.int(3, 5)], [T0 - r.step(0.5, 1.5, 0.5), r.int(13, 17)], [T0 + r.step(2, 4, 0.5), r.int(18, 22)], [T0 + r.step(1.5, 3.5, 0.5), r.int(1, 2)]];
    const v = set.map(tv), text = function (s) { return a1C(s[0]) + ' with ' + s[1] + ' g/kg of vapor'; };
    if (set.some(function (s) { return s[1] > 0.95 * E().mixingRatio(E().satVapor(s[0]), 1000); }) || set[2][0] === set[3][0]) again();
    if (v.slice(1).some(function (x) { return light ? x > v[0] - 0.5 : x < v[0] + 0.5; })) again();
    return mc(r, { prompt: 'Four samples of clear air are all at 1000 hPa. Use ' + short + '. Which of them is the ' + (light ? 'lightest, with the lowest' : 'heaviest, with the highest') + ' density?',
      right: text(set[0]), wrong: set.slice(1).map(text),
      hints: ['At one pressure the density depends on the virtual temperature alone.', 'Near 300 K each gram of vapor in a kilogram of air adds about 0.18 °C to the virtual temperature.'],
      why: 'The virtual temperatures are ' + v.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1) + ' °C for the air at ' + a1C(set[i][0]); }).join(', ') + '. The ' + (light ? 'highest' : 'lowest') + ' value goes with the ' + (light ? 'lowest' : 'highest') + ' density. ' +
        (light ? 'It belongs neither to the hottest sample nor to the most humid one.' : 'It does not belong to the sample with the lowest reading on the thermometer, which its vapor makes lighter.'),
      meta: { kind: kind } });
  };

  // kinds of sky: [words for a flight, virtual temperature at 1000 hPa in °C, lapse rate in °C per km, words for a chart]
  const a1Skies = [
    ['in a heat wave', [24, 31, 0.2], [6.2, 7.2, 0.1], 'of a heat wave'],
    ['in an outbreak of arctic air', [-18, -8, 0.2], [4.6, 6.2, 0.1], 'of an outbreak of arctic air'],
    ['on a mild spring day', [10, 17, 0.2], [5.8, 6.8, 0.1], 'for a mild spring day'],
    ['over a tropical sea', [26, 30, 0.2], [5.6, 6.2, 0.1], 'of a tropical sea']
  ];
  // the thickness of a layer with the constants the prompts print
  const a1Dz = function (p1, p2, t) { return 287 * (t + 273.15) / 9.81 * Math.log(p1 / p2); };
  const a1Const = a1Rd + ', ' + a1Grav + ' and ' + a1Zero;
  G['A1-02'] = function (r) {
    const kind = r.pick(['thickness', 'mean temperature', 'pressure below', 'balloon heights', 'thickest or thinnest']);
    const sky = r.pick(a1Skies), T0 = r.step.apply(null, sky[1]), lapse = r.step.apply(null, sky[2]);
    const at = function (p) { return roundTo(T0 - lapse * 8.2 * Math.log(1000 / p) + (p < 1000 ? r.step(-0.8, 0.8, 0.2) : 0), 1); };
    if (kind === 'thickness') {
      const q = r.pick([[1000, 850], [925, 700], [850, 700], [850, 500], [700, 500], [500, 400]]), t1 = at(q[0]), t2 = at(q[1]), m = (t1 + t2) / 2, d = a1Dz(q[0], q[1], m);
      return num({ prompt: 'A balloon sent up ' + sky[0] + ' finds virtual temperatures of ' + a1C(t1) + ' at ' + q[0] + ' hPa and ' + a1C(t2) + ' at ' + q[1] + ' hPa. Take the average of the two as the mean of the layer, and use ' + a1Const + '. How thick is the layer between the two pressures? Answer in meters, to the nearest meter.',
        answer: d, dp: 0, tol: 1, unit: 'm', hints: ['The thickness depends on the mean virtual temperature in kelvins and on the ratio of the two pressures, not on their difference.', tex('\\Delta z = \\dfrac{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}{g}\\,\\ln\\dfrac{p_1}{p_2}') + ', with the natural logarithm.'],
        why: 'The mean is ' + a1C(m, 2) + ', or ' + fx(m + 273.15, 2) + ' K, and ' + tex('\\Delta z = \\dfrac{287 \\times ' + fx(m + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + a1M(roundTo(d, 0))) + ' m. ' +
          (r.int(0, 1) ? 'Each kelvin of mean temperature is worth ' + fx(287 / 9.81 * Math.log(q[0] / q[1]), 1) + ' m in this layer.' : 'With ' + tex('\\log_{10}') + ' in place of the natural logarithm the layer would come out 2.3 times too thin.'),
        meta: { kind: kind, py: 'earth.thickness(' + q[0] + ', ' + q[1] + ', (' + t1 + ' + (' + t2 + ')) / 2) * earth.g / 9.81' } });
    }
    if (kind === 'mean temperature') {
      const q = r.pick([[1000, 500], [1000, 850], [850, 500], [850, 700], [700, 500]]), z0 = r.step(-60, 240, 2), t1 = at(q[0]), t2 = at(q[1]);
      const z1 = Math.round(q[0] === 1000 ? z0 : z0 + a1Dz(1000, q[0], (T0 + t1) / 2)), z2 = Math.round(z1 + a1Dz(q[0], q[1], (t1 + t2) / 2)), k = 9.81 * (z2 - z1) / (287 * Math.log(q[0] / q[1])), t = k - 273.15;
      if (Math.abs(t) < 0.5 || Math.abs(z1) < 4) again();
      if (Math.abs(roundTo(9.81 * (z2 - z1) / (287 * Number(Math.log(q[0] / q[1]).toPrecision(4))) - 273.15, 1) - t) > 0.099) again();       // a logarithm to four figures must do
      return num({ prompt: 'On a chart ' + sky[3] + ' the ' + q[0] + ' hPa surface lies ' + a1N(Math.abs(z1)) + ' m ' + (z1 < 0 ? 'below' : 'above') + ' sea level, and the ' + q[1] + ' hPa surface lies ' + a1N(z2) + ' m above sea level. Use ' + a1Const +
          '. What is the mean virtual temperature of the air between the two surfaces? Answer in °C to one decimal place, with a minus sign if it is below zero.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['The thickness of the layer tells its temperature. Find it from the two heights first.', tex('\\overline{T_\\mathrm{v}} = \\dfrac{g\\,\\Delta z}{R_\\mathrm{d}\\ln(p_1/p_2)}') + ', in kelvins.'],
        why: 'The layer is ' + tex(a1M(z2) + (z1 < 0 ? ' + ' : ' - ') + a1M(Math.abs(z1)) + ' = ' + a1M(z2 - z1)) + ' m thick, so ' + tex('\\overline{T_\\mathrm{v}} = \\dfrac{9.81 \\times ' + a1M(z2 - z1) + '}{287 \\times \\ln(' + q[0] + '/' + q[1] + ')} = ' + fx(k, 2)) + ' K, or ' + a1C(t) + '. ' +
          (z1 < 0 ? 'The lower surface lies below sea level because the pressure there is under 1000 hPa.' : 'The height of the upper surface by itself would not do: it depends on the pressure at the ground as well.'),
        meta: { kind: kind, py: 'earth.solve(lambda t: earth.thickness(' + q[0] + ', ' + q[1] + ', t) * earth.g / 9.81 - ' + (z2 - z1) + ', -90, 60)' } });
    }
    if (kind === 'pressure below') {
      const plain = r.int(0, 1) === 1, z = plain ? r.step(160, 1480, 10) : r.step(620, 1640, 10), t = r.int(plain ? -14 : -9, plain ? 26 : 16), H = 287 * (t + 273.15) / 9.81;
      const p2 = roundTo((plain ? r.step(1000, 1033, 0.1) : r.step(860, 950, 0.1)) * Math.exp(-z / H), 1), p1 = p2 * Math.exp(z / H), cold = p2 * Math.exp(9.81 * z / (287 * (t + 263.15)));
      return num({ prompt: (plain ? 'A station ' + a1N(z) + ' m above sea level reads ' + fx(p2, 1) + ' hPa. To put it on a sea-level map, an analyst imagines a column of air from the station down to the sea, with a mean virtual temperature of ' + a1C(t, 0)
          : 'A hut stands ' + a1N(z) + ' m above the valley station of a cable car. Its barometer reads ' + fx(p2, 1) + ' hPa, and the air between the two places has a mean virtual temperature of ' + a1C(t, 0)) + '. Use ' + a1Const + '. ' + (plain ? 'What sea-level pressure does the analyst plot?' : 'What does a barometer at the valley station read?') + ' Answer in hPa to one decimal place.',
        answer: p1, dp: 1, tol: 0.1, unit: 'hPa', hints: ['The thickness of the layer is known this time, and the pressure at its bottom is not.', 'Turn the hypsometric equation round: ' + tex('p_1 = p_2\\,\\exp\\!\\left(\\dfrac{g\\,\\Delta z}{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}\\right)') + '.'],
        why: tex('\\dfrac{9.81 \\times ' + a1M(z) + '}{287 \\times ' + fx(t + 273.15, 2) + '} = ' + fx(z / H, 5)) + ', so ' + tex('p_1 = ' + fx(p2, 1) + '\\,e^{' + fx(z / H, 5) + '} = ' + fx(p1, 1)) + ' hPa. ' +
          (plain ? 'The column is imagined, because the ground is in the way: with air 10 °C colder the map would show ' + fx(cold - p1, 1) + ' hPa more.' : 'On the way down the pressure grows by the same fraction, not by the same number of hectopascals, in every 100 m.'),
        meta: { kind: kind, py: 'earth.solve(lambda p: earth.thickness(p, ' + p2 + ', ' + t + ') * earth.g / 9.81 - ' + z + ', ' + p2 + ', 1300)' } });
    }
    if (kind === 'balloon heights') {
      const P = r.pick([[1000, 850, 700], [850, 700, 500], [925, 850, 700], [700, 500, 400]]), T = P.map(at), sonde = r.int(0, 1) === 1;
      const z0 = Math.round((P[0] === 1000 ? 0 : a1Dz(1000, P[0], (T0 + T[0]) / 2)) + r.step(20, 200, 1)), d = [a1Dz(P[0], P[1], (T[0] + T[1]) / 2), a1Dz(P[1], P[2], (T[1] + T[2]) / 2)], top = [z0 + d[0], z0 + d[0] + d[1]];
      if (Math.round(top[1]) !== z0 + Math.round(d[0]) + Math.round(d[1])) again();
      const row = function (i) { return [P[i] + ' to ' + P[i + 1] + ' hPa', fx(T[i], 1).replace('-', '−'), fx(T[i + 1], 1).replace('-', '−'), a1Cell(d[i], 0, 1), a1Cell(top[i], 0, 1)]; };
      return tb({ prompt: (sonde ? 'An aircraft drops a sensor on a parachute ' : 'A balloon carries a sensor up ') + sky[0] + '. The ' + P[0] + ' hPa surface is ' + a1N(z0) + ' m above sea level. The table gives the virtual temperature at the bottom and at the top of two layers. Use the average of the two for each layer, ' + a1Const +
          '. Fill in each thickness and the height above sea level of the top of each layer, in meters, to the nearest meter.',
        header: ['Layer', 'Virtual temperature at the bottom (°C)', 'Virtual temperature at the top (°C)', 'Thickness (m)', 'Height of the top (m)'], rows: [row(0), row(1)],
        hints: ['Work out one layer at a time with ' + tex('\\Delta z = \\dfrac{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}{g}\\,\\ln\\dfrac{p_1}{p_2}') + '.', 'The top of the lower layer is the bottom of the upper one: add each thickness to the height you already have.'],
        why: 'The means are ' + a1C((T[0] + T[1]) / 2, 2) + ' and ' + a1C((T[1] + T[2]) / 2, 2) + ', so the thicknesses are ' + tex('\\dfrac{287 \\times ' + fx((T[0] + T[1]) / 2 + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + P[0] + '}{' + P[1] + '} = ' + a1M(Math.round(d[0]))) + ' m and ' +
          tex('\\dfrac{287 \\times ' + fx((T[1] + T[2]) / 2 + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + P[1] + '}{' + P[2] + '} = ' + a1M(Math.round(d[1]))) + ' m. Added to ' + a1N(z0) + ' m they put the tops at ' + a1N(Math.round(top[0])) + ' and ' + a1N(Math.round(top[1])) + ' m. One hectopascal takes up ' + fx(d[0] / (P[0] - P[1]), 1) + ' m in the lower layer and ' + fx(d[1] / (P[1] - P[2]), 1) + ' m in the upper one.',
        meta: { kind: kind, py: '[v * earth.g / 9.81 + z for v, z in [(earth.thickness(' + P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + '), 0), (earth.thickness(' + P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + '), ' + z0 + '), (earth.thickness(' + P[1] + ', ' + P[2] + ', ' + (T[1] + T[2]) / 2 + '), 0), (earth.thickness(' +
          P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + ') + earth.thickness(' + P[1] + ', ' + P[2] + ', ' + (T[1] + T[2]) / 2 + '), ' + z0 + ')]]' } });
    }
    const thick = r.int(0, 1) === 1, span = function (a, b, lo, hi) { return [a, b, r.int(lo, hi)]; };
    // the right one first; then the picks by temperature alone and by the number of hectopascals
    const L = thick ? [r.pick([span(300, 200, -54, -44), span(250, 160, -58, -50), span(400, 260, -42, -32), span(200, 130, -62, -54)]), span(1000, r.pick([850, 860, 880, 900]), 19, 27), span(1000, r.pick([750, 760, 770, 780]), 2, 9), r.pick([span(560, 500, -18, -8), span(620, 560, -14, -4), span(480, 430, -24, -14)])]
      : [r.pick([span(1000, 900, 20, 28), span(1010, 910, 20, 28), span(1000, 910, 20, 28)]), r.pick([span(300, 220, -56, -47), span(280, 200, -57, -49)]), r.pick([span(420, 360, -34, -24), span(380, 320, -40, -30)]), r.pick([span(700, 600, -12, 0), span(660, 560, -15, -3)])];
    const D = L.map(function (x) { return a1Dz(x[0], x[1], x[2]); }), text = function (x) { return x[0] + ' to ' + x[1] + ' hPa, averaging ' + a1C(x[2], 0); };
    if (!spread(D, 0.08) || D.slice(1).some(function (x) { return thick ? x > 0.92 * D[0] : x < 1.08 * D[0]; })) again();
    return mc(r, { prompt: 'Four layers of air from different soundings are given by the pressures at their bottom and top and by their mean virtual temperatures. Which layer is the ' + (thick ? 'thickest' : 'thinnest') + ', measured in meters from bottom to top? Take ' + a1Zero + '.',
      right: text(L[0]), wrong: L.slice(1).map(text),
      hints: ['Neither the temperature nor the number of hectopascals decides it alone.', 'Compare the mean virtual temperature in kelvins times ' + tex('\\ln(p_1/p_2)') + ' for the four layers.'],
      why: 'With ' + tex('R_\\mathrm{d}/g = 29.26') + ' m/K the thicknesses are ' + D.map(function (x, i) { return (i === 3 ? 'and ' : '') + a1N(roundTo(x / 10, 0) * 10) + ' m from ' + L[i][0] + ' to ' + L[i][1] + ' hPa'; }).join(', ') + '. ' +
        (thick ? 'Low pressure makes a large ratio out of a modest difference, and that outweighs the cold.' : 'Near sea level the ratio of the two pressures is close to one, so even warm air makes a thin layer.'),
      meta: { kind: kind } });
  };

  // where dry air is met: [words, pressure in hPa, temperature in °C]
  const a1Dry = [
    ['on a high plateau', [610, 690, 5], [-8, 14, 0.5]],
    ['at the cruising height of an airliner', [210, 290, 5], [-62, -44, 0.5]],
    ['in the middle of the troposphere', [450, 580, 5], [-28, -6, 0.5]],
    ['on the floor of a desert basin below sea level', [1012, 1038, 1], [24, 44, 0.5]]
  ];
  const a1Theta = function (t, p) { return (t + 273.15) * Math.pow(1000 / p, 0.286); };
  const a1Poisson = tex('\\theta = T\\left(\\dfrac{1000\\ \\mathrm{hPa}}{p}\\right)^{0.286}') + ', with temperatures in kelvins (' + a1Zero + ')';
  G['A1-04'] = function (r) {
    const kind = r.pick(['potential temperature', 'new pressure', 'pressure reached', 'two streams', 'highest or lowest']);
    if (kind === 'potential temperature') {
      const s = r.pick(a1Dry), p = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), th = a1Theta(t, p);
      if (th < 280 || th > 352) again();
      return num({ prompt: 'Dry air ' + s[0] + ' is at ' + a1C(t) + ' and ' + p + ' hPa. Use ' + a1Poisson + '. What is its potential temperature? Answer in kelvins to one decimal place.',
        answer: th, dp: 1, tol: 0.1, unit: 'K', hints: ['Ask what the temperature would be if the air were brought to 1000 hPa without any exchange of heat. Would it be higher or lower?', 'Convert to kelvins, then multiply by the ratio of pressures raised to the power 0.286. Keep four decimals of that power.'],
        why: tex('\\theta = ' + fx(t + 273.15, 2) + ' \\times \\left(\\dfrac{1000}{' + p + '}\\right)^{0.286} = ' + fx(t + 273.15, 2) + ' \\times ' + fx(Math.pow(1000 / p, 0.286), 4) + ' = ' + fx(th, 1)) + ' K. ' +
          (p > 1000 ? 'It lies below the temperature, because air taken from here to 1000 hPa expands and cools.' : 'Brought to 1000 hPa without losing heat, this air would arrive at ' + a1C(th - 273.15) + '.'),
        meta: { kind: kind, py: 'math.exp(math.log(' + t + ' + 273.15) + 0.286 * (math.log(1000) - math.log(' + p + ')))' } });
    }
    if (kind === 'new pressure') {
      const way = r.pick(['down', 'up', 'mine']);
      const p1 = way === 'down' ? r.step(690, 780, 5) : way === 'up' ? r.step(900, 970, 5) : r.step(860, 960, 5), t1 = way === 'down' ? r.step(-12, 6, 0.5) : way === 'up' ? r.step(28, 40, 0.5) : r.step(4, 24, 0.5);
      const p2 = way === 'down' ? r.step(880, 980, 5) : way === 'up' ? r.step(680, 800, 5) : p1 + r.step(120, 260, 5), f = Math.pow(p2 / p1, 0.286), t2 = (t1 + 273.15) * f - 273.15;
      if (Math.abs(t2) < 0.5) again();
      const story = way === 'down' ? 'Dry air crosses the crest of a ridge at ' + a1C(t1) + ' and ' + p1 + ' hPa and rushes down to a valley floor at ' + p2 + ' hPa. No heat enters or leaves it on the way.'
        : way === 'up' ? 'Hot, dry air leaves a desert plain at ' + a1C(t1) + ' and ' + p1 + ' hPa and climbs a sunny slope to a crest at ' + p2 + ' hPa. No cloud forms, and the heat it exchanges on the way can be neglected.'
          : 'Fans draw dry air down the shaft of a deep mine, from ' + a1C(t1) + ' and ' + p1 + ' hPa at the surface to a gallery at ' + p2 + ' hPa. Neglect any heat from the walls.';
      return num({ prompt: story + ' Use ' + a1Poisson + '. How warm is the air when it arrives? Answer in °C to one decimal place' + (way === 'down' ? ', with a minus sign if it is below zero.' : '.'),
        answer: t2, dp: 1, tol: 0.1, unit: '°C', hints: ['One property of the air is the same at both ends of the trip.', 'Write the equation for both ends and divide: ' + tex('\\dfrac{T_2}{T_1} = \\left(\\dfrac{p_2}{p_1}\\right)^{0.286}') + '. Keep four decimals of the power.'],
        why: tex('T_2 = ' + fx(t1 + 273.15, 2) + ' \\times \\left(\\dfrac{' + p2 + '}{' + p1 + '}\\right)^{0.286} = ' + fx(t1 + 273.15, 2) + ' \\times ' + fx(f, 5) + ' = ' + fx(t2 + 273.15, 2)) + ' K, or ' + a1C(t2) + '. ' +
          (p2 > p1 ? 'The air is ' + fx(t2 - t1, 1) + ' °C warmer although no heat was added: its surroundings did work on it as they squeezed it.' : 'The air is ' + fx(t1 - t2, 1) + ' °C cooler although no heat was taken away: it spent energy on pushing its surroundings back.'),
        meta: { kind: kind, py: 'math.exp(math.log(' + t1 + ' + 273.15) + 0.286 * (math.log(' + p2 + ') - math.log(' + p1 + '))) - 273.15' } });
    }
    if (kind === 'pressure reached') {
      const up = r.int(0, 1) === 1, t1 = up ? r.step(24, 40, 0.5) : r.step(-32, -12, 0.5), p1 = up ? r.step(890, 975, 5) : r.step(430, 600, 5), t2 = up ? r.pick([0, 5, 10]) : r.pick([-5, 0, 5]), k = (t2 + 273.15) / (t1 + 273.15), p2 = p1 * Math.pow(k, 1 / 0.286);
      if (p2 < 480 || p2 > 930 || Math.abs(p2 - p1) < 70) again();
      return num({ prompt: (up ? 'A bubble of dry air leaves hot ground at ' + a1C(t1) + ' and ' + p1 + ' hPa. It rises without forming cloud and without exchanging heat. At what pressure has it cooled to ' : 'Behind a cold front dry air at ' + a1C(t1) + ' and ' + p1 + ' hPa sinks so fast that it exchanges no heat. At what pressure has it warmed to ') + a1C(t2) +
          '? Use ' + a1Poisson + '. Answer in hPa, to the nearest whole number.',
        answer: p2, dp: 0, tol: 1, unit: 'hPa', hints: ['Its potential temperature is the same at both pressures, so the ratio of the temperatures gives the ratio of the pressures.', tex('\\dfrac{p_2}{p_1} = \\left(\\dfrac{T_2}{T_1}\\right)^{1/0.286}') + ', with both temperatures in kelvins. Keep four decimals of their ratio.'],
        why: tex('p_2 = ' + p1 + ' \\times \\left(\\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '}\\right)^{1/0.286} = ' + p1 + ' \\times ' + fx(p2 / p1, 4) + ' = ' + fx(p2, 0)) + ' hPa. The temperature in kelvins changed by ' + fx(100 * Math.abs(k - 1), 0) + '% and the pressure by ' + fx(100 * Math.abs(p2 / p1 - 1), 0) + '%, because the exponent turned round is about 3.5.',
        meta: { kind: kind, py: 'earth.solve(lambda p: (' + t1 + ' + 273.15) * (p / ' + p1 + ') ** 0.286 - (' + t2 + ' + 273.15), 100, 1100)' } });
    }
    if (kind === 'two streams') {
      const s = r.pick([['Two streams of dry air meet in a valley in the lee of a ridge, at ', 'Air from the plain upwind', 'Air from above the plain'], ['Two streams of dry air sink to the floor of a desert basin, at ', 'Air from the rim of the basin', 'Air from high above the rim']]);
      // the higher stream has the higher potential temperature, by 3 to 12 K
      const pv = r.step(920, 985, 5), pa = r.step(855, 905, 5), pb = r.step(700, 790, 5), ta = r.step(6, 20, 0.5), tb0 = Math.round(2 * ((a1Theta(ta, pa) + r.int(3, 12)) * Math.pow(pb / 1000, 0.286) - 273.15)) / 2;
      const A = [[s[1], pa, ta], [s[2], pb, tb0]].map(function (x) { const th = a1Theta(x[2], x[1]), f = Math.pow(pv / 1000, 0.286); a1Same(th * f - 273.15, roundTo(th, 1) * f - 273.15, 1); return x.concat([th, th * f - 273.15]); });
      if (ta - tb0 < 1) again();
      return tb({ prompt: s[0] + pv + ' hPa. On the way neither has exchanged heat or formed cloud. The table says where each stream began. Use ' + a1Poisson + '. Fill in the potential temperatures in kelvins and the temperatures on arrival at ' + pv + ' hPa in °C, all to one decimal place.',
        header: ['Stream', 'Pressure at the start (hPa)', 'Temperature at the start (°C)', 'Potential temperature (K)', 'Temperature on arrival (°C)'],
        rows: A.map(function (x) { return [x[0], String(x[1]), fx(x[2], 1).replace('-', '−'), a1Cell(x[3], 1, 0.1), a1Cell(x[4], 1, 0.1)]; }),
        hints: ['Find the potential temperature of each stream first. It stays the same all the way.', 'On arrival ' + tex('T = \\theta\\,(p/1000)^{0.286}') + '; take away 273.15 at the end. Keep four decimals of each power.'],
        why: A.map(function (x) { return x[0] + ': ' + tex('\\theta = ' + fx(x[2] + 273.15, 2) + ' \\times (1000/' + x[1] + ')^{0.286} = ' + fx(x[3], 1)) + ' K, and ' + tex('T = ' + fx(x[3], 1) + ' \\times ' + fx(pv / 1000, 3) + '^{0.286} = ' + fx(x[4] + 273.15, 1)) + ' K, or ' + a1C(x[4]) + '. '; }).join('') +
          'The higher stream started ' + fx(ta - tb0, 1) + ' °C colder and arrives ' + fx(roundTo(A[1][4], 1) - roundTo(A[0][4], 1), 1) + ' °C warmer.',
        meta: { kind: kind, py: '[v for p, t in [(' + pa + ', ' + ta + '), (' + pb + ', ' + tb0 + ')] for v in ((t + 273.15) / (p / 1000) ** 0.286, (t + 273.15) * (' + pv + ' / p) ** 0.286 - 273.15)]' } });
    }
    const high = r.int(0, 1) === 1;
    // the right one first; then the picks by the thermometer, by the lowest pressure and by the highest pressure
    const S = high ? [[r.step(-10, -2, 1), r.step(480, 550, 10)], [r.step(29, 36, 1), r.step(910, 960, 10)], [r.step(-56, -48, 1), r.step(280, 330, 10)], [r.step(12, 22, 1), r.step(1012, 1030, 2)]]
      : [[r.step(-22, -12, 1), r.step(930, 980, 10)], [r.step(-58, -50, 1), r.step(290, 340, 10)], [r.step(-47, -40, 1), r.step(200, 250, 10)], [r.step(-5, 4, 1), r.step(1014, 1034, 2)]];
    const th = S.map(function (s) { return a1Theta(s[0], s[1]); }), text = function (s) { return a1C(s[0], 0) + ' at ' + s[1] + ' hPa'; };
    if (th.slice(1).some(function (x) { return high ? x > th[0] - 4 : x < th[0] + 4; })) again();
    return mc(r, { prompt: 'Four samples of dry air were taken on different days and at different heights. Suppose each is brought to 1000 hPa without any exchange of heat. Which one arrives the ' + (high ? 'warmest' : 'coldest') + '? Use ' + tex('\\theta = T(1000/p)^{0.286}') + ', with ' + tex('p') + ' in hPa and temperatures in kelvins (' + a1Zero + ').',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['A thermometer compares air at different pressures. That is not a fair comparison.', 'Work out the potential temperature of each sample.'],
      why: 'The potential temperatures are ' + th.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 0) + ' K for the air at ' + S[i][1] + ' hPa'; }).join(', ') + '. ' +
        (high ? 'The thermometer reads highest at ' + S[1][1] + ' hPa, but that air has little compression ahead of it.' : 'The thermometer reads lowest at ' + S[1][1] + ' hPa, but that air has a long compression ahead of it.'),
      meta: { kind: kind } });
  };

  // surfaces in a room, from the coldest to the warmest: [where, temperature of the air, [surface, its temperature] three times]
  const a1Rooms = [
    ['a kitchen', [20, 24, 1], [['the cold-water pipe', [6, 9, 0.5]], ['the window', [11, 13.5, 0.5]], ['the outer wall', [15.5, 18, 0.5]]]],
    ['a cellar', [15, 18, 1], [['the water main', [5, 7, 0.5]], ['the stone floor', [9, 11, 0.5]], ['the brick wall', [12.5, 14, 0.5]]]],
    ['a greenhouse at dawn', [16, 20, 1], [['the metal frame', [4, 7, 0.5]], ['the glass', [8.5, 10.5, 0.5]], ['the leaves', [12.5, 14.5, 0.5]]]]
  ];
  G['A1-05'] = function (r) {
    const kind = r.pick(['saturation', 'slope', 'boiling', 'two waters', 'where water condenses']);
    if (kind === 'saturation') {
      const s = r.pick([['a mountain lake whose surface is at ', [3, 14, 0.5]], ['wet leaves in a forest at ', [15, 29, 0.5]], ['the wet skin of a swimmer at ', [28, 34, 0.5]], ['supercooled drops in a winter cloud at ', [-16, -3, 0.5]]]), t = r.step.apply(null, s[1]), e = E().satVapor(t), dp = e < 10 ? 2 : 1, x = 17.67 * t / (t + 243.5);
      return num({ prompt: 'What is the saturation vapor pressure over ' + s[0] + a1C(t) + '? Use Bolton\'s formula for liquid water, ' + a1Bolton + '. Answer in hPa to ' + (dp === 2 ? 'two decimal places' : 'one decimal place') + '.',
        answer: e, dp: dp, unit: 'hPa', hints: ['This formula takes degrees Celsius, not kelvins.', 'Work out the fraction first. It has no unit' + (t < 0 ? ', and it is negative here.' : '.')],
        why: tex('\\dfrac{17.67 \\times ' + a1P(t, 1) + '}{' + fx(t, 1) + ' + 243.5} = ' + fx(x, 4)) + ' and ' + tex('e_\\mathrm{s} = 6.112\\,e^{' + fx(x, 4) + '} = ' + fx(e, dp)) + ' hPa. ' +
          (t < 0 ? 'Over ice at the same temperature it would be lower, because ice holds its molecules more tightly.' : 'The temperature of the water sets this value; the pressure of the air above it hardly matters.'),
        meta: { kind: kind, py: 'earth.saturation_vapor_pressure(' + t + ')' } });
    }
    if (kind === 'slope') {
      const s = r.pick(['At the surface of a pond, at ', 'On the wet cloth around a thermometer bulb, at ', 'Inside a cloud, at ']), t = s.indexOf('cloud') > 0 ? r.step(-6, 12, 0.5) : r.step(5, 33, 0.5), T = t + 273.15, e = roundTo(E().satVapor(t), 2), d = 2.5e6 * e / (461.5 * T * T);
      return num({ prompt: s + a1C(t) + ' (' + fx(T, 2) + ' K), the saturation vapor pressure over water is ' + fx(e, 2) + ' hPa. Use the Clausius–Clapeyron equation with ' + tex('L_\\mathrm{v} = 2.50\\times10^{6}') + ' J/kg and ' + tex('R_\\mathrm{v} = 461.5\\ \\mathrm{J\\,kg^{-1}K^{-1}}') +
          '. How steeply does the saturation vapor pressure rise with temperature there? Answer in hPa per °C, to three significant figures.',
        answer: d, sf: 3, unit: 'hPa/°C', hints: ['The slope is wanted, not a new vapor pressure. Its size depends on the vapor pressure itself.', tex('\\dfrac{de_\\mathrm{s}}{dT} = \\dfrac{L_\\mathrm{v}\\,e_\\mathrm{s}}{R_\\mathrm{v}T^2}') + ', with the temperature in kelvins.'],
        why: tex('\\dfrac{2.50\\times10^{6} \\times ' + fx(e, 2) + '}{461.5 \\times ' + fx(T, 2) + '^2} = ' + tsg(d, 3)) + ' hPa per °C. That is ' + fx(100 * d / e, 1) + '% of the vapor pressure for each degree.',
        meta: { kind: kind, py: '(' + e + ' * math.exp(2.5e6 / 461.5 * (1 / ' + fx(T, 2) + ' - 1 / ' + fx(T + 0.01, 2) + ')) - ' + e + ' * math.exp(2.5e6 / 461.5 * (1 / ' + fx(T, 2) + ' - 1 / ' + fx(T - 0.01, 2) + '))) / 0.02' } });
    }
    if (kind === 'boiling') {
      const s = r.pick([['A pressure cooker holds its contents at ', [1650, 2050, 10], ' in the cooker'], ['A food plant thickens fruit juice in a vacuum pan at ', [260, 480, 10], ' in the pan'], ['At a research camp high on an ice cap the pressure of the air is ', [560, 700, 5], ' at the camp']]), p = r.step.apply(null, s[1]);
      const x = Math.log(p / 1013.25), inv = 1 / 373.15 - 461.5 / 2.26e6 * x, t = 1 / inv - 273.15;
      return num({ prompt: s[0] + p + ' hPa. Water boils at 100.0 °C (373.15 K) when the pressure is 1013.25 hPa. Use the Clausius–Clapeyron equation with a constant ' + tex('L_\\mathrm{v} = 2.26\\times10^{6}') + ' J/kg, the value near the boiling point, with ' + tex('R_\\mathrm{v} = 461.5\\ \\mathrm{J\\,kg^{-1}K^{-1}}') + ' and with ' + a1Zero +
          '. At what temperature does water boil' + s[2] + '? Answer in °C to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['Water boils when its saturation vapor pressure equals the pressure around it.', 'Integrated, the equation reads ' + tex('\\ln\\dfrac{e_2}{e_1} = \\dfrac{L_\\mathrm{v}}{R_\\mathrm{v}}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)') + '. Solve it for ' + tex('1/T_2') + ' and keep all the digits.'],
        why: tex('\\ln(' + p + '/1013.25) = ' + fx(x, 4)) + ', so ' + tex('\\dfrac{1}{T_2} = \\dfrac{1}{373.15} - \\dfrac{461.5}{2.26\\times10^{6}} \\times ' + a1P(x, 4) + ' = ' + fx(inv, 7)) + ' per kelvin and ' + tex('T_2 = ' + fx(t + 273.15, 1)) + ' K, or ' + fx(t, 1) + ' °C. ' +
          (t > 100 ? 'Food cooks faster there because the water is hotter, not because it boils harder.' : p < 500 ? 'At so low a temperature the juice thickens without a cooked taste.' : 'However hard it boils there, the water gets no hotter than this.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: 1013.25 * math.exp(2.26e6 / 461.5 * (1 / 373.15 - 1 / T)) - ' + p + ', 280, 440) - 273.15' } });
    }
    if (kind === 'two waters') {
      const s = r.pick([[['A polar sea', [0, 5, 0.5]], ['A tropical sea', [25, 29, 0.5]]], [['A mountain lake', [4, 9, 0.5]], ['A fish pond in the lowlands', [20, 25, 0.5]]]]), dt = r.pick([2, 2.5, 3, 4]);
      const A = s.map(function (x) { const t = r.step.apply(null, x[1]), e1 = roundTo(E().satVapor(t), 2), e2 = E().satVapor(t + dt); a1Same(100 * (e2 / e1 - 1), 100 * (roundTo(e2, 2) / e1 - 1), 0); return { name: x[0], t: t, e1: e1, e2: e2, up: 100 * (e2 / e1 - 1) }; });
      if (fx(A[0].up, 0) === fx(A[1].up, 0)) again();
      return tb({ prompt: 'Two bodies of water warm by the same ' + fx(dt, 1) + ' °C. Use Bolton\'s formula, ' + a1Bolton + '. Fill in the saturation vapor pressure at each surface after the warming, in hPa to two decimal places, and its rise in percent, to the nearest whole number.',
        header: ['Water', 'Before (°C)', 'After (°C)', tex('e_\\mathrm{s}') + ' before (hPa)', tex('e_\\mathrm{s}') + ' after (hPa)', 'Rise (%)'],
        rows: A.map(function (a) { return [a.name, fx(a.t, 1), fx(a.t + dt, 1), fx(a.e1, 2), a1Cell(a.e2, 2, 0.01), a1Cell(a.up, 0)]; }),
        hints: ['Put the new temperature of each surface into the formula, in degrees Celsius. Keep four decimals of the exponent.', 'The rise in percent is 100 times the change, divided by the value before.'],
        why: A.map(function (a) { return a.name + ': ' + tex('6.112\\,\\exp(17.67 \\times ' + fx(a.t + dt, 1) + '/' + fx(a.t + dt + 243.5, 1) + ') = ' + fx(a.e2, 2)) + ' hPa, a rise of ' + fx(a.up, 0) + '%. '; }).join('') +
          'The cold water gains more in percent; the warm water gains more in hectopascals, ' + fx(A[1].e2 - A[1].e1, 1) + ' against ' + fx(A[0].e2 - A[0].e1, 1) + '.',
        meta: { kind: kind, py: '[v for t, e in [(' + A[0].t + ', ' + A[0].e1 + '), (' + A[1].t + ', ' + A[1].e1 + ')] for n in [earth.saturation_vapor_pressure(t + ' + dt + ')] for v in (n, 100 * (n - e) / e)]' } });
    }
    const s = r.pick(a1Rooms), ta = r.step.apply(null, s[1]), ts = s[2].map(function (x) { return r.step.apply(null, x[1]); }), es = ts.map(function (t) { return E().satVapor(t); }), air = E().satVapor(ta), n = r.pick([0, 1, 1, 2, 2, 3]);
    const lo = n === 0 ? es[0] - 2.5 : es[n - 1], hi = n === 3 ? air : es[n], e = roundTo(lo + r.step(0.2, 0.8, 0.1) * (hi - lo), 1), name = s[2].map(function (x) { return x[0]; });
    if (es.some(function (x) { return Math.abs(e / x - 1) < 0.05; }) || e > 0.95 * air) again();
    const all = ['On none of the three', 'Only on ' + name[0], 'On ' + name[0] + ' and on ' + name[1], 'On all three'];
    return mc(r, { prompt: 'The air in ' + s[0] + ' is at ' + a1C(ta, 0) + ' and has a vapor pressure of ' + fx(e, 1) + ' hPa. There ' + name[0] + ' is at ' + a1C(ts[0]) + ', ' + name[1] + ' at ' + a1C(ts[1]) + ' and ' + name[2] + ' at ' + a1C(ts[2]) + '. Use Bolton\'s formula, ' + a1Bolton + '. Where does water condense?',
      right: all[n], wrong: all.filter(function (_, i) { return i !== n; }),
      hints: ['Air that touches a surface takes on its temperature. What matters is whether that air then has more vapor than the surface is in balance with.', 'Work out the saturation vapor pressure at the temperature of each surface and compare it with the vapor pressure of the air.'],
      why: 'Saturation is at ' + fx(es[0], 1) + ' hPa on ' + name[0] + ', ' + fx(es[1], 1) + ' hPa on ' + name[1] + ' and ' + fx(es[2], 1) + ' hPa on ' + name[2] + '. Water collects where the ' + fx(e, 1) + ' hPa in the air is more than that. ' +
        (n === 0 ? 'Being colder than the air is not enough to make a surface wet.' : 'At its own temperature the air would need ' + fx(air, 1) + ' hPa to be saturated, but that does not keep the colder surfaces dry.'),
      meta: { kind: kind } });
  };

  // where the moisture is measured: [words, pressure in hPa, temperature in °C, relative humidity in percent]
  const a1Moist = [
    ['In a cloud forest', [780, 860, 1], [13, 20, 0.5], [86, 99, 1]],
    ['At a desert airstrip', [900, 960, 1], [30, 40, 0.5], [8, 22, 1]],
    ['On a ferry at sea', [1002, 1022, 1], [16, 27, 0.5], [68, 92, 1]],
    ['At a hut below a glacier', [690, 760, 1], [2, 12, 0.5], [40, 95, 1]]
  ];
  const a1Dew = tex('T_\\mathrm{d} = \\dfrac{243.5\\,x}{17.67 - x}') + ' (in °C) with ' + tex('x = \\ln\\dfrac{e}{6.112\\ \\mathrm{hPa}}');
  G['A1-06'] = function (r) {
    const kind = r.pick(['mixing ratio', 'cloud base', 'condensation pressure', 'one day', 'most or least vapor']);
    if (kind === 'mixing ratio') {
      const s = r.pick(a1Moist), p = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), rh = r.step.apply(null, s[3]), es = roundTo(E().satVapor(t), 2), e = rh / 100 * es, w = 622 * e / (p - e), rough = 622 * e / p;
      return num({ prompt: s[0] + ' the pressure is ' + p + ' hPa, the temperature ' + a1C(t) + ' and the relative humidity ' + rh + '%. The saturation vapor pressure at ' + a1C(t) + ' is ' + fx(es, 2) + ' hPa. Use ' + tex('w = \\dfrac{0.622\\,e}{p - e}') + '. What is the mixing ratio of the air? Answer in g/kg to one decimal place.',
        answer: w, dp: 1, unit: 'g/kg', hints: ['The formula needs the vapor pressure of the air itself. The relative humidity says what share of the saturation value that is.', 'The formula gives kg/kg. Multiply by 1000 at the end.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es, 2) + ' = ' + fx(e, 2)) + ' hPa, and ' + tex('w = \\dfrac{0.622 \\times ' + fx(e, 2) + '}{' + p + ' - ' + fx(e, 2) + '} = ' + fx(w / 1000, 5)) + ' kg/kg, or ' + fx(w, 1) + ' g/kg. ' +
          (fx(rough, 1) !== fx(w, 1) ? 'Dividing by the whole pressure in place of ' + tex('p - e') + ' would give ' + fx(rough, 1) + ' g/kg.' : 'With so little vapor, dividing by the whole pressure would give the same figure.'),
        meta: { kind: kind, py: 'earth.mixing_ratio(' + rh + ' * ' + es + ' / 100, ' + p + ')' } });
    }
    if (kind === 'cloud base') {
      const where = r.pick(['an airfield', 'a vineyard', 'a camp of balloon pilots']), H = r.step(40, 1180, 10), t = r.step(18, 34, 0.5), rh = r.int(28, 72), es = roundTo(E().satVapor(t), 2), e = rh / 100 * es, x = Math.log(e / 6.112), td = 243.5 * x / (17.67 - x), up = 125 * (t - td), z = H + up;
      if (up < 600 || up > 2900 || td < 1 || td > 25) again();
      const up2 = 125 * (t - roundTo(td, 2));
      if (fx((H + up2) / 10, 0) !== fx(z / 10, 0)) again();
      if ([-0.01, 0, 0.01].some(function (e) { return Math.abs(roundTo((H + 125 * (t - roundTo(td + e, 1))) / 10, 0) * 10 - z) > 9.9; })) again();       // a dew point rounded to one decimal must still do
      return num({ prompt: 'On a sunny afternoon ' + where + ' ' + a1N(H) + ' m above sea level reports ' + a1C(t) + ' and a relative humidity of ' + rh + '%. The saturation vapor pressure at ' + a1C(t) + ' is ' + fx(es, 2) + ' hPa. Use ' + a1Dew + ', and allow 125 m of lift for each degree between temperature and dew point. How high above sea level are the bases of the cumulus clouds that form over the place? Answer in meters, to the nearest 10 m.',
        answer: z, dp: 0, tol: 10, unit: 'm', hints: ['Three steps: the vapor pressure from the relative humidity, the dew point from the vapor pressure, the height from the gap between temperature and dew point.', 'The 125 m for each degree count from the place where the air was measured. Keep the dew point to two decimals.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es, 2) + ' = ' + fx(e, 2)) + ' hPa, ' + tex('x = ' + fx(x, 4)) + ' and ' + tex('T_\\mathrm{d} = ' + fx(td, 2) + '\\,^\\circ\\mathrm{C}') + '. The bases form ' + tex('125 \\times (' + fx(t, 1) + ' - ' + fx(td, 2) + ') = ' + a1M(roundTo(up2, 0))) + ' m above the ground. With the ' + a1N(H) + ' m of the ground itself that makes ' + a1N(roundTo(z / 10, 0) * 10) + ' m above sea level, to the nearest 10 m.' +
          (H >= 200 ? ' A pilot who forgot the height of the ground would look for them ' + a1N(H) + ' m too low.' : ' The rule assumes that the rising air is as moist as the air at the instrument.'),
        meta: { kind: kind, py: H + ' + earth.cloud_base(' + t + ', earth.dew_point(' + rh + ' * ' + es + ' / 100))' } });
    }
    if (kind === 'condensation pressure') {
      const where = r.pick(['Air over a field of sugar cane', 'Air in an upland valley', 'Air beside a reservoir']), upland = where.indexOf('upland') > 0, p = upland ? r.int(860, 930) : r.int(975, 1015), t = upland ? r.step(12, 27, 0.5) : r.step(20, 34, 0.5), td = roundTo(t - r.step(3, 15, 0.5), 1);
      if (td < -2 || td > (upland ? 20 : 26)) again();
      const T = t + 273.15, D = td + 273.15, a = 1 / (D - 56), b = Math.log(T / D) / 800, TL = 1 / (a + b) + 56, pl = p * Math.pow(TL / T, 3.5);
      if (Math.abs(Math.round(p * Math.pow(roundTo(TL, 1) / T, 3.5)) - pl) > 0.95) again();             // and so must a temperature rounded to one decimal
      return num({ prompt: where + ' has a pressure of ' + p + ' hPa, a temperature of ' + a1C(t) + ' and a dew point of ' + a1C(td) + '. Use Bolton\'s formula for the temperature at the condensation level, ' + tex('T_\\mathrm{L} = \\dfrac{1}{\\frac{1}{T_\\mathrm{d} - 56} + \\frac{\\ln(T/T_\\mathrm{d})}{800}} + 56') + ', and then ' + tex('p_\\mathrm{L} = p\\,(T_\\mathrm{L}/T)^{3.50}') +
          ', with all temperatures in kelvins (' + a1Zero + '). At what pressure does cloud form when this air is lifted? Answer in hPa, to the nearest whole number.',
        answer: pl, dp: 0, tol: 1, unit: 'hPa', hints: ['The air is not saturated yet. It cools as it is lifted until it reaches its condensation level.', 'Find the two small fractions in the denominator first and keep five figures of each. An error of 0.1 K in ' + tex('T_\\mathrm{L}') + ' moves the pressure by about 1 hPa.'],
        why: tex('\\dfrac{1}{' + fx(D - 56, 2) + '} + \\dfrac{\\ln(' + fx(T, 2) + '/' + fx(D, 2) + ')}{800} = ' + fx(a, 7) + ' + ' + fx(b, 7) + ' = ' + fx(roundTo(a, 7) + roundTo(b, 7), 7)) + ', so ' + tex('T_\\mathrm{L} = ' + fx(TL, 2)) + ' K and ' + tex('p_\\mathrm{L} = ' + p + ' \\times (' + fx(TL, 2) + '/' + fx(T, 2) + ')^{3.50} = ' + fx(pl, 0)) +
          ' hPa. By the rule of 125 m for each degree between temperature and dew point this level lies ' + a1N(roundTo(12.5 * (t - td), 0) * 10) + ' m up.',
        meta: { kind: kind, py: 'earth.lcl(' + t + ', ' + td + ', ' + p + ')[0]' } });
    }
    if (kind === 'one day') {
      const where = r.pick(['At a wind farm', 'On a fairground', 'At a quarry']), td = r.step(2, 18, 0.2), t1 = roundTo(td + r.step(0.8, 3.2, 0.4), 1), t2 = roundTo(t1 + r.step(8, 16, 0.4), 1), e = E().satVapor(td), R = function (t) { return 100 * e / E().satVapor(t); };
      return tb({ prompt: where + ' the dew point stays at ' + a1C(td) + ' from sunrise to the middle of the afternoon while the sun warms the air. Use Bolton\'s formula, ' + a1Bolton + ', and allow 125 m of lift for each degree between temperature and dew point. Fill in the relative humidity to the nearest whole percent and the height of the condensation level above the ground to the nearest meter.',
        header: ['Time', 'Temperature (°C)', 'Relative humidity (%)', 'Condensation level (m)'],
        rows: [['Sunrise', fx(t1, 1), a1Cell(R(t1), 0), a1Cell(125 * (t1 - td), 0)], ['Middle of the afternoon', fx(t2, 1), a1Cell(R(t2), 0), a1Cell(125 * (t2 - td), 0)]],
        hints: ['The vapor pressure of the air is the saturation value at its dew point.', 'Relative humidity is 100 times that vapor pressure over the saturation value at the temperature of the air.'],
        why: 'The vapor pressure is ' + tex('e_\\mathrm{s}(' + fx(td, 1) + ') = ' + fx(e, 2)) + ' hPa all day. At sunrise ' + tex('100 \\times ' + fx(e, 2) + '/' + fx(E().satVapor(t1), 2) + ' = ' + fx(R(t1), 0)) + '% and ' + tex('125 \\times ' + fx(t1 - td, 1) + ' = ' + fx(125 * (t1 - td), 0)) + ' m. In the afternoon ' +
          tex('100 \\times ' + fx(e, 2) + '/' + fx(E().satVapor(t2), 2) + ' = ' + fx(R(t2), 0)) + '% and ' + tex('125 \\times ' + fx(t2 - td, 1) + ' = ' + a1M(roundTo(125 * (t2 - td), 0))) + ' m. The relative humidity fell although no vapor was lost.',
        meta: { kind: kind, py: '[v for t in (' + t1 + ', ' + t2 + ') for v in (earth.relative_humidity(t, ' + td + '), earth.cloud_base(t, ' + td + '))]' } });
    }
    const most = r.int(0, 1) === 1;
    // [temperature, relative humidity]: the right one first; then the picks by the highest (or lowest) relative humidity, by the heat, and a mild one
    const S = most ? [[r.int(25, 31), r.int(55, 70)], [r.int(4, 11), r.int(93, 99)], [r.int(37, 43), r.int(8, 18)], [r.int(17, 22), r.int(75, 88)]]
      : [[r.int(-6, 3), r.int(90, 98)], [r.int(36, 43), r.int(10, 18)], [r.int(9, 14), r.int(70, 85)], [r.int(20, 27), r.int(38, 55)]];
    const sat = S.map(function (s) { return roundTo(E().satVapor(s[0]), 1); }), e = S.map(function (s, i) { return s[1] / 100 * sat[i]; }), text = function (s) { return a1C(s[0], 0) + ' with a relative humidity of ' + s[1] + '%'; };
    if (e.slice(1).some(function (x) { return most ? x > 0.88 * e[0] : x < 1.15 * e[0]; })) again();
    return mc(r, { prompt: 'Four places report at the same hour, all at a pressure near 1000 hPa. Bolton\'s formula gives saturation vapor pressures of ' + [0, 1, 2, 3].sort(function (a, b) { return S[a][0] - S[b][0]; }).map(function (i, k) { return (k === 3 ? 'and ' : '') + fx(sat[i], 1) + ' hPa at ' + a1C(S[i][0], 0); }).join(', ') +
        '. In which place does each kilogram of air carry the ' + (most ? 'most' : 'least') + ' water vapor?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Relative humidity compares the air with its own saturation value, and that value is different in each place.', 'Find the vapor pressure in each place. At one pressure the mixing ratio follows it.'],
      why: 'The vapor pressures are ' + e.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1) + ' hPa at ' + a1C(S[i][0], 0); }).join(', ') + '. ' +
        (most ? 'The air with the highest relative humidity, at ' + a1C(S[1][0], 0) + ', is close to saturation, but saturation there is only ' + fx(sat[1], 1) + ' hPa.' : 'The air nearest to saturation has the least vapor, and the air with the lowest relative humidity has ' + fx(e[1] / e[0], 1) + ' times as much.'),
      meta: { kind: kind } });
  };

  // stable layers: [words, mean potential temperature in K, its rise in K per km]
  const a1Layers = [
    ['a layer in the middle of the troposphere', [296, 318, 1], [2, 6, 0.1]],
    ['an inversion over a cold lake', [280, 294, 1], [12, 40, 1]],
    ['the lower stratosphere', [350, 420, 2], [14, 26, 0.5]]
  ];
  G['A1-09'] = function (r) {
    const kind = r.pick(['frequency', 'period', 'gradient from the period', 'two layers', 'on or back']);
    if (kind === 'frequency') {
      const s = r.pick(a1Layers), th = r.step.apply(null, s[1]), q = r.step.apply(null, s[2]), n = Math.sqrt(9.81 / th * q / 1000);
      return num({ prompt: 'In ' + s[0] + ' the potential temperature averages ' + th + ' K and rises by ' + fx(q, 1) + ' K for each kilometer of height. Use ' + a1Grav + '. What is the Brunt–Väisälä frequency of the layer? Answer in s⁻¹ to three significant figures.',
        answer: n, sf: 3, unit: 's⁻¹', hints: ['The gradient has to be in kelvins per meter.', tex('N = \\sqrt{\\dfrac{g}{\\theta}\\,\\dfrac{d\\theta}{dz}}') + '.'],
        why: tex('N = \\sqrt{\\dfrac{9.81}{' + th + '} \\times ' + fx(q / 1000, 4) + '} = ' + tsg(n, 3)) + ' s⁻¹. This is an angle in radians for each second, not a number of swings: one swing takes ' + tex('2\\pi/N') + ', here ' + fx(2 * Math.PI / n / 60, 1) + ' minutes.',
        meta: { kind: kind, py: 'earth.brunt_vaisala(' + th + ', ' + q + ' / 1000) * math.sqrt(9.81 / earth.g)' } });
    }
    if (kind === 'period') {
      const inv = r.int(0, 3) === 0, g = inv ? -r.step(2, 14, 0.5) : r.step(3.5, 8.8, 0.1), t = inv ? r.step(-8, 14, 0.5) : r.step(-42, 12, 0.5), T = t + 273.15, n2 = 9.81 / T * (0.00977 - g / 1000), P = 2 * Math.PI / Math.sqrt(n2) / 60;
      return num({ prompt: r.pick(['A sounding shows a layer near ', 'An aircraft climbs through a layer near ']) + a1C(t) + ' in which the temperature ' + (inv ? 'rises with height by ' : 'falls with height by ') + fx(Math.abs(g), 1) + ' °C per km. A parcel of unsaturated air in it is pushed up a little and let go. Use ' + a1Grav + ', ' + tex('\\Gamma_\\mathrm{d} = 0.00977') + ' K/m and ' + a1Zero +
          '. By parcel theory, how long does one full swing take? Answer in minutes to one decimal place.',
        answer: P, dp: 1, tol: 0.1, unit: 'min', hints: ['Count the lapse rate ' + tex('\\gamma') + ' positive when temperature falls with height, and write it in K/m.', tex('N^2 = \\dfrac{g}{T}\\,(\\Gamma_\\mathrm{d} - \\gamma)') + ', and one swing takes ' + tex('2\\pi/N') + ' seconds.'],
        why: tex('N^2 = \\dfrac{9.81}{' + fx(T, 2) + '} \\times (0.00977 - ' + a1P(g / 1000, 4) + ') = ' + tsg(n2, 4)) + ' s⁻², so ' + tex('N = ' + tsg(Math.sqrt(n2), 4)) + ' s⁻¹ and ' + tex('2\\pi/N = ' + fx(60 * P, 0)) + ' s, or ' + fx(P, 1) + ' minutes. ' +
          (inv ? 'An inversion pushes the parcel back hard, so the swing is short.' : g > 7.8 ? 'The layer is close to neutral, so the push back is weak and the swing is slow.' : 'A real parcel has to move other air out of its way and swings more slowly than this.'),
        meta: { kind: kind, py: '2 * math.pi * math.sqrt((' + t + ' + 273.15) / (9.81 * (0.00977 - (' + g + ') / 1000))) / 60' } });
    }
    if (kind === 'gradient from the period') {
      const s = r.pick([['A thin layer of smoke lies over a calm valley. Once disturbed, it rises and falls every ', 284, 300], ['The top of a bank of haze over a cold sea is disturbed by a passing gust and then rises and falls every ', 276, 288], ['A small balloon that floats a few kilometers up is disturbed and then bobs up and down every ', 300, 318]]);
      const P = r.step(5.6, 14, 0.2), th = r.int(s[1], s[2]), n = 2 * Math.PI / (60 * P), q = 1000 * th * n * n / 9.81;
      return num({ prompt: s[0] + fx(P, 1) + ' minutes. The potential temperature of the air there averages ' + th + ' K. Use ' + a1Grav + ' and treat the motion as a simple buoyancy oscillation. By how much does the potential temperature rise with height? Answer in K per km to one decimal place.',
        answer: q, dp: 1, tol: 0.1, unit: 'K/km', hints: ['The period gives the Brunt–Väisälä frequency: ' + tex('N = 2\\pi') + ' divided by the period in seconds.', 'Then ' + tex('\\dfrac{d\\theta}{dz} = \\dfrac{\\theta N^2}{g}') + ' in K/m.'],
        why: tex('N = \\dfrac{2\\pi}{' + fx(60 * P, 0) + '} = ' + tsg(n, 4)) + ' s⁻¹ and ' + tex('\\dfrac{d\\theta}{dz} = \\dfrac{' + th + ' \\times ' + fx(n, 5) + '^2}{9.81} = ' + fx(q / 1000, 5)) + ' K/m, or ' + fx(q, 1) + ' K per km. Half this period would take four times the gradient.',
        meta: { kind: kind, py: 'earth.solve(lambda G: 2 * math.pi / math.sqrt(9.81 / ' + th + ' * G / 1000) - 60 * ' + P + ', 0.01, 200)' } });
    }
    if (kind === 'two layers') {
      // the lower layer: [name, lapse rate in °C per km, thickness in m, temperature at the bottom in °C]; the upper one is colder all through
      const s = r.pick([['Near the ground on a clear night', [-12, -2, 0.2], 500, [-4, 12, 0.5]], ['Sinking air under a high', [-6, 3, 0.2], 1000, [-2, 12, 0.5]], ['Over a field of snow', [-9, -1, 0.2], 500, [-18, -4, 0.5]]]);
      const layer = function (name, g, h, b) { const top = roundTo(b - g * h / 1000, 1), m = (b + top) / 2 + 273.15, n2 = 9.81 / m * (9.77 - g) / 1000; return { name: name, g: g, h: h, b: b, top: top, m: m, n2: n2, P: 2 * Math.PI / Math.sqrt(n2) / 60 }; };
      const low = layer(s[0], r.step.apply(null, s[1]), s[2], r.step.apply(null, s[3])), A = [low, layer('Higher up', r.step(4, 8.4, 0.2), r.pick([1000, 2000]), Math.round(2 * (low.top - r.step(3, 9, 0.5))) / 2)];
      if (Math.abs(A[0].g) < 0.3) again();
      return tb({ prompt: 'A balloon measures the temperature at the bottom and at the top of two layers of unsaturated air. Count the lapse rate ' + tex('\\gamma') + ' positive when temperature falls with height. Use ' + tex('N^2 = \\dfrac{g}{T}\\,(\\Gamma_\\mathrm{d} - \\gamma)') + ' with the mean temperature of each layer in kelvins (' + a1Zero + '), ' + a1Grav + ' and ' + tex('\\Gamma_\\mathrm{d} = 9.77') +
          ' °C per km. Fill in each lapse rate in °C per km and the period ' + tex('2\\pi/N') + ' in minutes, all to one decimal place.',
        header: ['Layer', 'Thickness (m)', 'Bottom (°C)', 'Top (°C)', 'Lapse rate (°C per km)', 'Period (min)'],
        rows: A.map(function (a) { return [a.name, a1N(a.h), fx(a.b, 1).replace('-', '−'), fx(a.top, 1).replace('-', '−'), { v: a.g, dp: 1 }, a1Cell(a.P, 1, 0.1)]; }),
        hints: ['The lapse rate is the temperature at the bottom minus the temperature at the top, divided by the thickness in kilometers.', 'Write ' + tex('\\Gamma_\\mathrm{d} - \\gamma') + ' in K/m before you put it into the formula.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\gamma = ' + fx(a.g, 1)) + ' °C per km, ' + tex('N^2 = \\dfrac{9.81}{' + fx(a.m, 2) + '} \\times ' + fx((9.77 - a.g) / 1000, 5) + ' = ' + tsg(a.n2, 3)) + ' s⁻² and a period of ' + fx(a.P, 1) + ' minutes. '; }).join('') +
          (A[0].g < 0 ? 'The lower layer is an inversion. It is the more stable of the two and has the shorter period.' : 'The layer with the smaller lapse rate is the more stable one and has the shorter period.'),
        meta: { kind: kind, py: '[v for b, t, h in [' + A.map(function (a) { return '(' + a.b + ', ' + a.top + ', ' + a.h + ')'; }).join(', ') + '] for v in ((b - t) / h * 1000, math.pi / 30 / math.sqrt(9.81 / ((b + t) / 2 + 273.15) * (0.00977 - (b - t) / h)))]' } });
    }
    // four layers by [lapse rate in °C per km, thickness in m, temperature at the bottom]: an unstable one, the one with the greatest fall of temperature in all, one
    // that cools faster than the average atmosphere but slower than the parcel, and an inversion. The question is where a parcel goes on, or where it is pushed back hardest
    const L = [[r.step(11.6, 18, 0.4), r.pick([150, 200, 250]), r.step(26, 36, 1)], [r.step(5.8, 7.4, 0.2), r.pick([2000, 2500, 3000]), r.step(8, 20, 1)], [r.step(8, 9, 0.2), r.pick([400, 500, 600]), r.step(4, 18, 1)], [-r.step(6, 20, 1), r.pick([100, 300]), r.step(-6, 6, 1)]]
      .map(function (x) { const top = roundTo(x[2] - x[0] * x[1] / 1000, 1); return { h: x[1], b: x[2], top: top, g: 1000 * (x[2] - top) / x[1] }; });
    if (L[0].g < 11.4 || L[2].g > 9.1 || L[3].g > -3) again();
    const on = r.int(0, 1) === 1, text = function (x) { return a1C(x.b) + ' at the bottom, ' + a1C(x.top) + ' at the top, ' + a1N(x.h) + ' m thick'; };
    return mc(r, { prompt: 'Four layers of unsaturated air were measured on different days. A parcel that rises without exchanging heat or mixing cools by 9.8 °C per km. In which layer would a parcel that is nudged up a little ' + (on ? 'go on rising?' : 'be pushed back the hardest?'),
      right: text(L[on ? 0 : 3]), wrong: (on ? L.slice(1) : L.slice(0, 3)).map(text),
      hints: ['Compare how fast the surroundings cool with height with how fast the parcel does.', 'Divide each change of temperature by the thickness of the layer in kilometers.'],
      why: 'With height the temperature falls by ' + fx(L[0].g, 1) + ' °C per km in the layer ' + a1N(L[0].h) + ' m thick, by ' + fx(L[1].g, 1) + ' in the one ' + a1N(L[1].h) + ' m thick and by ' + fx(L[2].g, 1) + ' in the one ' + a1N(L[2].h) + ' m thick; in the layer ' + a1N(L[3].h) +
        ' m thick it rises. ' + (on ? 'Only where the surroundings cool faster than 9.8 °C per km does the parcel end up warmer than they are. The greatest fall in all, ' + fx(L[1].b - L[1].top, 1) + ' °C, is spread over too much height.' : 'There the parcel cools while its surroundings grow warmer, so it is soon much colder and heavier than they are.'),
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A2, dynamics I: the Coriolis parameter and drift, geostrophic, gradient and thermal wind, Ekman layers
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a2Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), a2Grav = tex('g = 9.81\\ \\mathrm{m/s^2}'), a2Rd = tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}');
  // the size of the Coriolis parameter with the printed Omega; a latitude (south negative) in text; the line of a solution that finds f
  const a2f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const a2Lat = function (lat, d) { return fx(Math.abs(lat), d || 0) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const a2F = function (lat) { return tex((lat < 0 ? '|f|' : 'f') + ' = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(a2f(lat), 4)) + ' s⁻¹'; };
  const a2Side = function (r, lo, hi) { return (r.int(0, 1) ? 1 : -1) * r.int(lo, hi); };          // a latitude in either hemisphere
  const a2Land = function (r, lo, hi) { return r.int(0, 1) ? r.int(lo, hi) : -r.int(lo, Math.min(hi, 50)); };          // the same for a place on land: in the south the continents end near 50°
  const a2N = function (x) { return x.toLocaleString('en-US'); };
  const a2M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a2Three = function (x) { return x >= 1000 ? a2M(Number(x.toPrecision(3))) : tsg(x, 3); };        // three significant figures in math: 1,360 and not a power of ten
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a2Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  const a2Compass = ['north', 'east', 'south', 'west'], a2Free = 'Suppose that neither the pilot nor the air opposes the Coriolis force on it. ';
  G['A2-03'] = function (r) {
    const kind = r.pick(['parameter', 'latitude', 'time to drift', 'two places', 'which side']);
    if (kind === 'parameter') {
      const s = r.pick([['A weather buoy floats at ', 68, 66], ['A lighthouse stands at ', 70, 54], ['An airport lies at ', 72, 53], ['A research ship drifts at ', 78, 70]]), south = r.int(0, 1), lat = (south ? -1 : 1) * r.step(5, s[1 + south], 0.5), f = Math.sign(lat) * a2f(lat);
      return num({ prompt: s[0] + a2Lat(lat, 1) + '. Use ' + a2Om + ' and count southern latitudes as negative. What is the Coriolis parameter there? Answer in s⁻¹ to three significant figures. Type a power of ten as 6.02e-3.',
        answer: f, sf: 3, unit: 's⁻¹', hints: ['Only the part of the rotation about the local vertical counts. That part is full at the pole and zero at the equator.', tex('f = 2\\Omega\\sin\\varphi') + ', and the sine of a negative angle is negative.'],
        why: tex('f = 2 \\times 7.292\\times10^{-5} \\times \\sin' + (lat < 0 ? '(' + fx(lat, 1) + '^\\circ)' : ' ' + fx(lat, 1) + '^\\circ') + ' = ' + tsg(f, 3)) + ' s⁻¹, ' + fx(100 * Math.abs(f) / 1.4584e-4, 0) + '% of its size at the pole. ' + (lat < 0 ? 'The minus sign says that moving air is turned to its left there.' : 'It is positive, so moving air is turned to its right there.'),
        meta: { kind: kind, py: 'earth.coriolis(' + lat + ')' } });
    }
    if (kind === 'latitude') {
      if (r.int(0, 1)) {
        const f = Number(a2f(r.step(14, 66, 0.1)).toPrecision(3)), s = f / (2 * 7.292e-5), la = E().deg(Math.asin(s));
        return num({ prompt: 'A computer model of a bay in the Northern Hemisphere treats the bay as flat and uses one value of the Coriolis parameter for all of it, ' + tex('f = ' + tsg(f, 3)) + ' s⁻¹. Use ' + a2Om + '. At what latitude is that value exact? Answer in degrees to one decimal place.',
          answer: la, dp: 1, tol: 0.1, unit: 'degrees', hints: ['The Coriolis parameter grows from zero at the equator to ' + tex('2\\Omega') + ' at the pole.', 'Solve ' + tex('f = 2\\Omega\\sin\\varphi') + ' for the sine first, and keep four figures of it.'],
          why: tex('\\sin\\varphi = \\dfrac{' + tsg(f, 3) + '}{2 \\times 7.292\\times10^{-5}} = ' + fx(s, 4)) + ', so ' + tex('\\varphi = ' + fx(la, 1) + '^\\circ') + '. North of that line the model turns the water too little, and south of it too much.',
          meta: { kind: kind, py: 'earth.solve(lambda la: earth.coriolis(la) - ' + f + ', 0, 89)' } });
      }
      const w = roundTo(E().deg(7.292e-5 * 3600) * Math.sin(E().rad(r.step(14, 62, 0.1))), 1), rate = E().rad(w) / 3600, s = rate / 7.292e-5, la = E().deg(Math.asin(s));
      return num({ prompt: 'A long pendulum hangs in the hall of a museum in the Northern Hemisphere. The plane of its swing turns over the floor at the rate ' + tex('\\Omega\\sin\\varphi') + ', which is half the Coriolis parameter. In one hour it turns by ' + fx(w, 1) + '°. Use ' + a2Om + ', in radians per second. At what latitude is the museum? Answer in degrees to one decimal place.',
        answer: la, dp: 1, tol: 0.1, unit: 'degrees', hints: ['Turn the angle for one hour into radians per second: multiply by ' + tex('\\pi/180') + ' and divide by 3,600.', 'That rate divided by ' + tex('\\Omega') + ' is the sine of the latitude.'],
        why: tex('\\dfrac{' + fx(w, 1) + ' \\times \\pi/180}{3{,}600} = ' + tsg(rate, 4)) + ' s⁻¹, so ' + tex('\\sin\\varphi = \\dfrac{' + tsg(rate, 4) + '}{7.292\\times10^{-5}} = ' + fx(s, 4)) + ' and ' + tex('\\varphi = ' + fx(la, 1) + '^\\circ') + '. At the pole the plane would turn right round in just under 24 hours, and at the equator not at all.',
        meta: { kind: kind, py: 'earth.solve(lambda la: math.degrees(earth.coriolis(la) / 2) * 3600 - ' + w + ', 0, 89)' } });
    }
    if (kind === 'time to drift') {
      const puck = r.int(0, 1) === 1, lat = puck ? r.int(44, 66) : a2Side(r, 22, 64), u = puck ? r.int(6, 14) : r.step(180, 250, 10), y = puck ? r.pick([0.5, 1, 1.5, 2]) : r.pick([1000, 2000, 3000, 5000]), f = a2f(lat), t = Math.sqrt(2 * y / (f * u)), side = lat < 0 ? 'left' : 'right';
      return num({ prompt: (puck ? 'A puck slides without friction over a wide frozen lake near ' + a2Lat(lat) + ', at ' + u + ' m/s. Use ' + a2Om + '. How long does it take to drift ' + fx(y, 1) + ' m to the ' + side + ' of the line it started on?'
          : 'An aircraft flies at ' + u + ' m/s near ' + a2Lat(lat) + '. ' + a2Free + 'Use ' + a2Om + '. How long does it take to drift ' + y / 1000 + ' km to the ' + side + ' of the line it started on?') + ' Answer in seconds to three significant figures.',
        answer: t, sf: 3, unit: 's', hints: ['The Coriolis acceleration points straight to the side and has the size ' + tex('fu') + ' for a speed ' + tex('u') + '. In so short a time it hardly changes.', 'A steady sideways acceleration ' + tex('a') + ' gives a drift of ' + tex('\\tfrac12 at^2') + '. Solve that for the time, with the drift in meters.'],
        why: a2F(lat) + ', so ' + tex('t = \\sqrt{\\dfrac{2 \\times ' + (puck ? fx(y, 1) : a2M(y)) + '}{' + tsg(f, 4) + ' \\times ' + u + '}} = ' + tsg(t, 3)) + ' s. ' +
          (puck ? 'By then the puck has slid about ' + a2N(roundTo(u * t / 10, 0) * 10) + ' m, so in an ordinary game nobody would notice.' : 'By then the aircraft has flown about ' + fx(u * t / 1000, 0) + ' km. A slight tilt of the wings is enough to stop the drift.'),
        meta: { kind: kind, py: 'math.sqrt(' + y + ' / (earth.OMEGA * math.sin(math.radians(' + Math.abs(lat) + ')) * ' + u + '))' } });
    }
    if (kind === 'two places') {
      const train = r.int(0, 1) === 1, la = [a2Side(r, train ? 10 : 6, train ? 22 : 18), train ? a2Land(r, 44, 62) : a2Side(r, 50, 70)], f = la.map(a2f);
      const names = [train ? 'In the tropics' : 'Over a tropical island', (train ? 'Far to the ' : 'Over a fjord far to the ') + (la[1] < 0 ? 'south' : 'north')];
      if (train) {
        const m = r.step(380, 520, 20), u = r.int(62, 84), F = f.map(function (x) { return m * x * u; });
        return tb({ prompt: 'Two trains of ' + m + ' tonnes run at ' + u + ' m/s on level, straight track, each at a different latitude. The rails must push each train sideways just hard enough to balance the Coriolis force, ' + tex('F = mfu') + '. One tonne is 1,000 kg. Use ' + a2Om + '. Fill in the size of the Coriolis parameter in units of ' + tex('10^{-5}') + ' s⁻¹ and the push in kilonewtons, all to two decimal places.',
          header: ['Train', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-5}') + ' s⁻¹)', 'Push of the rails (kN)'],
          rows: [0, 1].map(function (i) { return [names[i], a2Lat(la[i]), a2Cell(1e5 * f[i], 2), a2Cell(F[i], 2, 0.01)]; }),
          hints: ['The Coriolis parameter depends on the sine of the latitude; its size is the same north and south of the equator.', 'With the mass in tonnes the force comes out in kilonewtons.'],
          why: [0, 1].map(function (i) { return 'At ' + a2Lat(la[i]) + ' ' + a2F(la[i]) + ' and ' + tex(m + ' \\times ' + tsg(f[i], 4) + ' \\times ' + u + ' = ' + fx(F[i], 2)) + ' kN. '; }).join('') + 'Each train weighs about ' + a2N(roundTo(m * 9.81 / 10, 0) * 10) + ' kN, so no passenger can feel the push.',
          meta: { kind: kind, py: '[v for la in (' + la.map(Math.abs).join(', ') + ') for v in (1e5 * earth.coriolis(la), ' + m + ' * earth.coriolis(la) * ' + u + ')]' } });
      }
      const u = r.step(200, 260, 10), min = r.pick([8, 10, 12]), y = f.map(function (x) { return x * u * Math.pow(60 * min, 2) / 2000; });
      return tb({ prompt: 'Two aircraft fly at ' + u + ' m/s, each at a different latitude. ' + a2Free.replace('on it', 'on them') + 'Use ' + a2Om + ' and treat the sideways acceleration ' + tex('fu') + ' as steady. Fill in the size of the Coriolis parameter in units of ' + tex('10^{-5}') + ' s⁻¹ and the distance each aircraft has drifted to the side after ' + min + ' minutes in km, all to two decimal places.',
        header: ['Aircraft', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-5}') + ' s⁻¹)', 'Drift (km)'],
        rows: [0, 1].map(function (i) { return [names[i], a2Lat(la[i]), a2Cell(1e5 * f[i], 2), a2Cell(y[i], 2, 0.01)]; }),
        hints: ['The Coriolis parameter depends on the sine of the latitude; its size is the same north and south of the equator.', 'The drift is ' + tex('\\tfrac12 fu\\,t^2') + ', with the time in seconds.'],
        why: [0, 1].map(function (i) { return 'At ' + a2Lat(la[i]) + ' ' + a2F(la[i]) + ' and ' + tex('\\tfrac12 \\times ' + tsg(f[i], 4) + ' \\times ' + u + ' \\times ' + 60 * min + '^2 = ' + a2Three(1000 * y[i])) + ' m, or ' + fx(y[i], 2) + ' km. '; }).join('') +
          (la[0] * la[1] < 0 ? 'The northern aircraft drifts to its right and the southern one to its left.' : 'Both drift to their ' + (la[0] < 0 ? 'left' : 'right') + ', because both are in the ' + (la[0] < 0 ? 'Southern' : 'Northern') + ' Hemisphere.'),
        meta: { kind: kind, py: '[v for la in (' + la.map(Math.abs).join(', ') + ') for v in (1e5 * earth.coriolis(la), earth.coriolis(la) * ' + u + ' * (' + min + ' * 60) ** 2 / 2 / 1000)]' } });
    }
    const s = r.pick([['A survey drone', [20, 40, 2], [5, 12]], ['A small aircraft', [60, 90, 5], [4, 8]], ['A jet', [200, 250, 10], [3, 6]]]), u = r.step.apply(null, s[1]), min = r.int(s[2][0], s[2][1]), lat = a2Side(r, 22, 64), h = r.int(0, 3), side = a2Compass[(h + (lat < 0 ? 3 : 1)) % 4], other = a2Compass[(h + (lat < 0 ? 1 : 3)) % 4];
    const y = a2f(lat) * u * Math.pow(60 * min, 2) / 2, text = function (x, d) { return 'About ' + a2N(Number(x.toPrecision(2))) + ' m to the ' + d; };
    return mc(r, { prompt: s[0] + ' flies due ' + a2Compass[h] + ' at ' + u + ' m/s for ' + min + ' minutes near ' + a2Lat(lat) + '. ' + a2Free + 'Use ' + a2Om + '. How far from its first line is it at the end, and on which side?',
      right: text(y, side), wrong: [text(y, other), text(2 * y, side), text(y / 2, side)],
      hints: ['To which hand is a moving object turned in this hemisphere? Then find that side on the compass.', 'With the sideways acceleration ' + tex('fu') + ' the drift is ' + tex('\\tfrac12 fu\\,t^2') + ', where ' + tex('f = 2\\Omega\\sin\\varphi') + '.'],
      why: 'In the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere a moving object is turned to its ' + (lat < 0 ? 'left' : 'right') + ', which is the ' + side + ' side for one that heads ' + a2Compass[h] + '. Here ' + a2F(lat) + ', and ' + tex('\\tfrac12 \\times ' + tsg(a2f(lat), 4) + ' \\times ' + u + ' \\times ' + 60 * min + '^2 = ' + a2Three(y)) +
        ' m. Leaving out the ' + tex('\\tfrac12') + ' doubles the distance, and using ' + tex('\\Omega') + ' in place of ' + tex('2\\Omega') + ' halves it.',
      meta: { kind: kind } });
  };

  // motions by [name, typical speed in m/s, typical length in km, latitude]: broad ones, near geostrophic balance, and small ones, far from it
  const a2Broad = [['A winter storm over the ocean', [16, 26, 1], [900, 1500, 50], [42, 62]], ['The wind around a broad high', [10, 14, 1], [700, 1000, 50], [32, 50]], ['An eddy in the ocean', [0.4, 0.9, 0.1], [30, 50, 5], [25, 44]]];
  const a2Small = [['A sea breeze', [4, 8, 0.5], [25, 60, 5], [20, 44]], ['A wind blowing down a valley', [3, 7, 0.5], [15, 40, 5], [36, 52]], ['The cold outflow of a thunderstorm', [12, 20, 1], [15, 40, 5], [28, 44]]];
  G['A2-04'] = function (r) {
    const kind = r.pick(['isobars', 'height surface', 'gradient from the flow', 'two motions', 'best balance']);
    if (kind === 'isobars') {
      const lat = a2Side(r, 28, 66), rho = r.pick([1.15, 1.2, 1.25]), n = 4 * r.int(1, 3), top = 4 * r.int(247, 257), f = a2f(lat), d = roundTo(100 * n / (rho * f * r.step(8, 28, 0.5)) / 1e4, 0) * 10, V = 100 * n / (rho * f * d * 1000);
      if (d < 90 || d > 900) again();
      return num({ prompt: r.pick(['On a surface map of the ocean', 'On the weather map of a windy day', 'On the surface map of a forecast']) + ' the ' + top + ' hPa isobar and the ' + (top - n) + ' hPa isobar run side by side, ' + d + ' km apart, near ' + a2Lat(lat) + '. The density of the air is ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + '; one hectopascal is 100 Pa. What is the speed of the geostrophic wind between the two isobars? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['In geostrophic balance the pressure gradient force and the Coriolis force have the same size.', tex('V_\\mathrm{g} = \\dfrac{1}{\\rho f}\\,\\dfrac{\\Delta p}{\\Delta n}') + ', with the pressure difference in pascals and the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{' + a2M(100 * n) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. It blows along the isobars with the low pressure on its ' + (lat < 0 ? 'right' : 'left') + '. Near the ground friction makes the real wind slower.',
        meta: { kind: kind, py: 'earth.geostrophic(' + n + ' * 100 / (' + d + ' * 1000), ' + lat + ', density=' + rho + ')' } });
    }
    if (kind === 'height surface') {
      const lat = a2Side(r, 26, 62), f = a2f(lat), sea = r.int(0, 2) === 0;
      if (sea) {
        const d = r.step(60, 160, 5), z = roundTo(r.step(0.4, 1.7, 0.05) * f * d * 1000 / 9.81, 2), V = 9.81 * z / (f * d * 1000);
        if (z < 0.2 || z > 1.4) again();
        return num({ prompt: 'A radar satellite finds that the sea surface stands ' + fx(z, 2) + ' m higher on one side of an ocean current than on the other. The current is ' + d + ' km wide and lies near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. If the current is geostrophic, how fast does the surface water flow on average? Answer in m/s to three significant figures.',
          answer: V, sf: 3, unit: 'm/s', hints: ['The slope of the sea surface makes the pressure gradient, and the Coriolis force on the moving water balances it.', tex('V_\\mathrm{g} = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ', with both lengths in meters.'],
          why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{9.81}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(z, 2) + '}{' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. The higher water is on the ' + (lat < 0 ? 'left' : 'right') + ' of the flow, because the current lies in the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere.',
          meta: { kind: kind, py: 'earth.geostrophic_height(' + z + ', ' + d + ', ' + lat + ') * 9.81 / earth.g' } });
      }
      const q = r.pick([[500, 60, 5880, 14, [14, 40, 0.5]], [300, 120, 9600, 24, [25, 62, 0.5]], [850, 30, 1530, 5, [8, 22, 0.5]]]), z = q[2] - q[1] * Math.round((q[3] * (Math.abs(lat) - 25)) / q[1]) - q[1] * r.int(0, 1), d = roundTo(9.81 * q[1] / (f * r.step.apply(null, q[4])) / 1e4, 0) * 10, V = 9.81 * q[1] / (f * d * 1000);
      return num({ prompt: 'On a chart of the ' + q[0] + ' hPa surface the ' + a2N(z) + ' m contour and the ' + a2N(z - q[1]) + ' m contour run side by side, ' + d + ' km apart, near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. What is the speed of the geostrophic wind between them? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['On a surface of constant pressure the slope of the surface takes the place of the pressure gradient.', tex('V_\\mathrm{g} = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ', with both lengths in meters.'],
        why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{9.81}{' + tsg(f, 4) + '} \\times \\dfrac{' + q[1] + '}{' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. No density is needed on a chart of this kind: at one latitude equal slopes mean equal geostrophic winds at every level.',
        meta: { kind: kind, py: 'earth.geostrophic_height(' + q[1] + ', ' + d + ', ' + lat + ') * 9.81 / earth.g' } });
    }
    if (kind === 'gradient from the flow') {
      const lat = a2Side(r, 28, 64), f = a2f(lat);
      if (r.int(0, 1)) {
        const V = r.int(8, 30), rho = r.pick([1.15, 1.2, 1.25]), d = 400 / (rho * f * V) / 1000;
        return num({ prompt: 'A forecaster draws isobars every 4 hPa. Near ' + a2Lat(lat) + ' the geostrophic wind is ' + V + ' m/s and the density of the air ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + '; one hectopascal is 100 Pa. How far apart are the isobars there? Answer in km to three significant figures.',
          answer: d, sf: 3, unit: 'km', hints: ['The wind sets the pressure gradient that balances it. How far must you go to cross 4 hPa?', tex('\\Delta n = \\dfrac{\\Delta p}{\\rho f V_\\mathrm{g}}') + ' gives the distance in meters.'],
          why: a2F(lat) + ', so ' + tex('\\Delta n = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + V + '} = ' + a2Three(1000 * d)) + ' m, or ' + sg(d, 3) + ' km. At a lower latitude the same wind goes with isobars farther apart.',
          meta: { kind: kind, py: 'earth.solve(lambda d: earth.geostrophic(400 / (d * 1000), ' + lat + ', density=' + rho + ') - ' + V + ', 1, 9000)' } });
      }
      const V = r.step(0.4, 1.8, 0.1), d = r.step(60, 160, 10), z = f * V * d * 1000 / 9.81;
      if (z > 1.5) again();
      return num({ prompt: 'Drifting buoys show that an ocean current ' + d + ' km wide flows at ' + fx(V, 1) + ' m/s on average near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. If the current is geostrophic, how much higher does the sea stand on one side of it than on the other? Answer in meters to three significant figures.',
        answer: z, sf: 3, unit: 'm', hints: ['The Coriolis force on the water has to be balanced by the push of a sloping surface.', tex('\\Delta Z = \\dfrac{fV_\\mathrm{g}\\,\\Delta n}{g}') + ', with the width in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta Z = \\dfrac{' + tsg(f, 4) + ' \\times ' + fx(V, 1) + ' \\times ' + a2M(1000 * d) + '}{9.81} = ' + tsg(z, 3)) + ' m. No sailor would notice so gentle a slope, but the radar of a satellite can measure it.',
        meta: { kind: kind, py: 'earth.solve(lambda z: earth.geostrophic_height(z, ' + d + ', ' + lat + ') * 9.81 / earth.g - ' + V + ', 0, 50)' } });
    }
    if (kind === 'two motions') {
      const A = [r.pick(a2Broad), r.pick(a2Small)].map(function (m) { const U = r.step.apply(null, m[1]), L = r.step.apply(null, m[2]), lat = a2Side(r, m[3][0], m[3][1]), f = a2f(lat); return { name: m[0], U: U, L: L, lat: lat, f: f, Ro: U / (f * L * 1000) }; });
      if (A[0].Ro < 0.1 || A[0].Ro > 0.35 || A[1].Ro < 1) again();
      return tb({ prompt: 'The Rossby number ' + tex('Ro = U/(fL)') + ' compares the acceleration of a flow with the Coriolis acceleration; ' + tex('U') + ' is a typical speed of the flow and ' + tex('L') + ' a typical length. Use ' + a2Om + '. For the two motions fill in the size of the Coriolis parameter in units of ' + tex('10^{-4}') + ' s⁻¹, to three decimal places, and the Rossby number, to two decimal places.',
        header: ['Motion', tex('U') + ' (m/s)', tex('L') + ' (km)', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-4}') + ' s⁻¹)', tex('Ro')],
        rows: A.map(function (a) { return [a.name, String(a.U), a2N(a.L), a2Lat(a.lat), a2Cell(1e4 * a.f, 3), a2Cell(a.Ro, 2, 0.01)]; }),
        hints: [tex('f = 2\\Omega\\sin\\varphi') + '; its size is the same north and south of the equator.', 'Turn the length into meters. The Rossby number has no unit.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\dfrac{' + a.U + '}{' + tsg(a.f, 4) + ' \\times ' + a2M(1000 * a.L) + '} = ' + fx(a.Ro, 2)) + '. '; }).join('') + 'The first number is far below 1, so that flow is close to geostrophic. In the second motion the acceleration is as large as the Coriolis effect or larger, and the balance fails.',
        meta: { kind: kind, py: '[v for U, L, la in [' + A.map(function (a) { return '(' + a.U + ', ' + a.L + ', ' + a.lat + ')'; }).join(', ') + '] for v in (1e4 * abs(earth.coriolis(la)), earth.rossby_number(U, L, la))]' } });
    }
    // [speed, length in km, latitude]: the right one first; then the slowest, the longest and the one nearest the pole
    const S = [[r.int(9, 15), r.step(1000, 1600, 100), r.int(36, 52)], [r.int(3, 6), r.step(20, 60, 10), r.int(28, 55)], [r.int(14, 22), r.step(2000, 2900, 100), r.int(3, 7)], [r.int(14, 22), r.step(80, 240, 20), r.int(66, 78)]], Ro = S.map(function (s) { return s[0] / (a2f(s[2]) * s[1] * 1000); });
    const best = r.int(0, 1) === 1;
    if (Ro.slice(1).some(function (x) { return x < 1.5 * Ro[0]; }) || S[0][2] === S[1][2] || (!best && Ro[1] < 1.4 * Math.max(Ro[2], Ro[3]))) again();
    const text = function (s) { return s[0] + ' m/s over ' + a2N(s[1]) + ' km at ' + a2Lat(s[2]); };
    return mc(r, { prompt: 'Four motions of the air are described by a typical speed, a typical length and a latitude. Use ' + a2Om + '. ' + (best ? 'For which of them is the geostrophic wind the best estimate of the real wind?' : 'Which of them feels the rotation of Earth the least?'),
      right: text(S[best ? 0 : 1]), wrong: S.filter(function (_, i) { return i !== (best ? 0 : 1); }).map(text),
      hints: [best ? 'The estimate is good where the air accelerates little beside the Coriolis acceleration.' : 'Rotation matters little where the air accelerates much more than the Coriolis force could make it.', 'Compare the Rossby numbers, ' + tex('Ro = U/(fL)') + ' with ' + tex('f = 2\\Omega\\sin\\varphi') + '.'],
      why: 'The Rossby numbers are ' + Ro.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 2) + ' at ' + a2Lat(S[i][2]); }).join(', ') + '. ' + (best ? 'The smallest marks the best balance. The slowest wind covers too short a distance, the longest motion lies too close to the equator, and a high latitude does not make up for a small size.' : 'The largest marks the motion that rotation touches least. It is the slowest of the four, but its air crosses so short a distance that it has no time to be turned.'),
      meta: { kind: kind } });
  };

  // pressure systems by [words, latitude, radius of the isobars in km, geostrophic wind in m/s]
  const a2Lows = [['The isobars of a winter low over the sea', [42, 62], [300, 900, 50], [18, 44]], ['The contours of a closed low on a 500 hPa chart', [34, 50], [300, 700, 50], [18, 40]], ['The isobars of a tropical storm', [12, 24], [120, 250, 10], [30, 70]]];
  const a2Quad = tex('V = -\\dfrac{fR}{2} + \\sqrt{\\dfrac{f^2R^2}{4} + fRV_\\mathrm{g}}'), a2QuadHigh = tex('V = \\dfrac{fR}{2} - \\sqrt{\\dfrac{f^2R^2}{4} - fRV_\\mathrm{g}}');
  G['A2-06'] = function (r) {
    const kind = r.pick(['around a low', 'around a high', 'gradient from the wind', 'limit of a high', 'two radii']);
    if (kind === 'around a low') {
      const s = r.pick(a2Lows), lat = a2Side(r, s[1][0], s[1][1]), R = r.step.apply(null, s[2]), Vg = r.int(s[3][0], s[3][1]), h = a2f(lat) * R * 500, V = -h + Math.sqrt(h * h + 2 * h * Vg);
      return num({ prompt: s[0] + ' near ' + a2Lat(lat) + ' are spaced for a geostrophic wind of ' + Vg + ' m/s. They curve around the center with a radius of ' + R + ' km. Use ' + a2Om + '. How fast does the wind blow there, above the layer that friction slows? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Around a low part of the pressure gradient force has to turn the air. Is what remains for the Coriolis force to balance more or less than on a straight path?', 'The balance is ' + tex('\\dfrac{V^2}{R} + fV = fV_\\mathrm{g}') + '. Its positive root is ' + a2Quad + '.'],
        why: a2F(lat) + ' and ' + tex('fR/2 = ' + fx(h, 2)) + ' m/s, so ' + tex('V = -' + fx(h, 2) + ' + \\sqrt{' + fx(h, 2) + '^2 + 2 \\times ' + fx(h, 2) + ' \\times ' + Vg + '} = ' + tsg(V, 3)) + ' m/s. That is ' + fx(100 * (1 - V / Vg), 0) + '% less than the geostrophic wind' + (Vg / h > 4 ? '. On so tight a curve the Coriolis force does little, and geostrophic balance is no guide.' : ', because part of the pressure gradient force is spent on turning the air.'),
        meta: { kind: kind, py: 'earth.gradient_wind(' + Vg + ', ' + R + ', ' + lat + ')' } });
    }
    if (kind === 'around a high') {
      const lat = a2Side(r, 28, 58), R = r.step(400, 1200, 50), Vg = r.int(7, 18), h = a2f(lat) * R * 500, d = h * h - 2 * h * Vg;
      if (d < 0.02 * h * h) again();
      const vals = [h - Math.sqrt(d), -h + Math.sqrt(h * h + 2 * h * Vg), Vg, h + Math.sqrt(d)];
      if (!spread(vals, 0.1)) again();
      const text = function (v) { return 'About ' + fx(v, 1) + ' m/s'; };
      return mc(r, { prompt: 'The isobars around ' + r.pick(['a summer high over the ocean', 'a slow high in the path of the westerlies', lat > 34 ? 'a winter high over a continent' : 'a broad high']) + ' near ' + a2Lat(lat) + ' are spaced for a geostrophic wind of ' + Vg + ' m/s, and they curve with a radius of ' + a2N(R) + ' km. Use ' + a2Om + '. Two speeds would balance the forces, and nature shows the smaller one. How fast does the wind blow around this high, above the layer of friction?',
        right: text(vals[0]), wrong: vals.slice(1).map(text),
        hints: ['Around a high the Coriolis force must balance the pressure gradient force and turn the air as well. Does that take a faster or a slower wind than on a straight path?', 'The balance is ' + tex('fV - \\dfrac{V^2}{R} = fV_\\mathrm{g}') + '. The smaller root is ' + a2QuadHigh + '.'],
        why: a2F(lat) + ' and ' + tex('fR/2 = ' + fx(h, 2)) + ' m/s, so ' + tex('V = ' + fx(h, 2) + ' - \\sqrt{' + fx(h, 2) + '^2 - 2 \\times ' + fx(h, 2) + ' \\times ' + Vg + '} = ' + fx(vals[0], 1)) + ' m/s, faster than the geostrophic wind. The balance for a low would give ' + fx(vals[1], 1) + ' m/s, and the other root for a high is ' + fx(vals[3], 1) + ' m/s.',
        meta: { kind: kind } });
    }
    if (kind === 'gradient from the wind') {
      const low = r.int(0, 1) === 1, lat = a2Side(r, 34, 60), f = a2f(lat), rho = r.pick([1, 1.1, 1.2]), R = low ? r.step(250, 700, 10) : r.step(500, 1200, 20), V = low ? r.int(14, 34) : r.int(7, 18), a = f * V, c = V * V / (R * 1000), g = 1000 * rho * (low ? a + c : a - c);
      if (!low && V > 0.42 * f * R * 1000) again();
      return num({ prompt: r.pick(['An aircraft above the layer of friction measures a wind of ', 'A balloon that drifts above the layer of friction shows a wind of ']) + V + ' m/s, ' + a2N(R) + ' km from the center of a ' + (low ? 'low' : 'high') + ' near ' + a2Lat(lat) + '. The isobars are circles around the center, and the density of the air is ' + fx(rho, 1) + ' kg/m³. Use ' + a2Om + '. How strong is the pressure gradient there? One pascal per meter is 1,000 hPa per 100 km. Answer in hPa per 100 km to three significant figures.',
        answer: g, sf: 3, unit: 'hPa per 100 km', hints: [low ? 'The pressure gradient force pulls toward the low. It has to balance the Coriolis force and also turn the air.' : 'Around a high the Coriolis force points inward. It balances the pressure gradient force, and part of it turns the air.', tex('\\dfrac{1}{\\rho}\\,\\dfrac{\\partial p}{\\partial n} = fV ' + (low ? '+' : '-') + ' \\dfrac{V^2}{R}') + ', with the radius in meters.'],
        why: a2F(lat) + ', so ' + tex('fV = ' + tsg(a, 4)) + ' m/s² and ' + tex('V^2/R = ' + tsg(c, 4)) + ' m/s². Then ' + tex(fx(rho, 1) + ' \\times (' + tsg(a, 4) + (low ? ' + ' : ' - ') + tsg(c, 4) + ') = ' + tsg(g / 1000, 3)) + ' Pa/m, or ' + sg(g, 3) + ' hPa per 100 km. A forecaster who took the wind for geostrophic would have found ' + sg(1000 * rho * a, 3) + ', too ' + (low ? 'little' : 'much') + '.',
        meta: { kind: kind, py: rho + ' * abs(earth.coriolis(' + lat + ')) * 1000 * earth.solve(lambda v: earth.gradient_wind(v, ' + R + ', ' + lat + ', low=' + (low ? 'True' : 'False') + ') - ' + V + ', 0.01, ' + (low ? 40 * V : 'abs(earth.coriolis(' + lat + ')) * ' + R + ' * 249.9999') + ')' } });
    }
    if (kind === 'limit of a high') {
      const lat = a2Side(r, 26, 60), f = a2f(lat), R = r.step(200, 900, 20), m = 1000 * R;
      if (r.int(0, 1)) {
        const rho = r.pick([1.15, 1.2, 1.25]), g = 1000 * rho * f * f * m / 4;
        if (g < 0.2) again();
        return num({ prompt: 'A high near ' + a2Lat(lat) + ' has isobars that curve with a radius of ' + R + ' km. The density of the air is ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + ' and neglect friction. What is the steepest pressure gradient for which a balanced wind can still blow around it? One pascal per meter is 1,000 hPa per 100 km. Answer in hPa per 100 km to three significant figures.',
          answer: g, sf: 3, unit: 'hPa per 100 km', hints: ['The balance is a quadratic equation for the speed. When does it stop having a real solution?', 'In ' + a2QuadHigh + ' the root needs ' + tex('V_\\mathrm{g} \\le fR/4') + '. Turn that geostrophic wind back into a gradient, ' + tex('\\rho fV_\\mathrm{g}') + '.'],
          why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} \\le fR/4 = ' + fx(f * m / 4, 2)) + ' m/s, and ' + tex('\\rho fV_\\mathrm{g} = ' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + fx(f * m / 4, 2) + ' = ' + tsg(g / 1000, 3)) + ' Pa/m, or ' + sg(g, 3) + ' hPa per 100 km. This is why isobars lie far apart near the center of a high. A low has no such limit.',
          meta: { kind: kind, py: rho + ' * earth.coriolis(' + lat + ') ** 2 * ' + R + ' * 1000 * 250' } });
      }
      const V = f * m / 2;
      if (V > 40) again();
      return num({ prompt: 'Around a high the isobars cannot be packed as closely as one likes. If they were any closer than a certain limit, no wind could balance the forces. One such high lies near ' + a2Lat(lat) + ', and its isobars curve with a radius of ' + R + ' km. Use ' + a2Om + ' and neglect friction. How fast does the wind blow when the isobars are just at the limit? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['The balance is a quadratic equation for the speed. At the limit its two solutions fall together.', 'In ' + a2QuadHigh + ' the root is zero at the limit.'],
        why: a2F(lat) + ', so ' + tex('V = \\dfrac{fR}{2} = \\dfrac{' + tsg(f, 4) + ' \\times ' + a2M(m) + '}{2} = ' + tsg(V, 3)) + ' m/s. The isobars alone would suggest half of this, a geostrophic wind of ' + tex('fR/4 = ' + tsg(V / 2, 3)) + ' m/s.',
        meta: { kind: kind, py: 'earth.gradient_wind(abs(earth.coriolis(' + lat + ')) * ' + R + ' * 250 * (1 - 1e-12), ' + R + ', ' + lat + ', low=False)' } });
    }
    const lat = a2Side(r, 32, 60), f = Number(a2f(lat).toPrecision(3)), R = [r.step(300, 600, 50), r.step(1000, 2000, 100)], Vg = r.int(6, 14), h = R.map(function (x) { return f * x * 500; });
    if (Vg > 0.46 * h[0]) again();
    const V = h.map(function (x) { return [-x + Math.sqrt(x * x + 2 * x * Vg), x - Math.sqrt(x * x - 2 * x * Vg)]; });
    return tb({ prompt: 'On one map the isobars have the same spacing everywhere, and it goes with a geostrophic wind of ' + Vg + ' m/s. In some places they curve around a low, in others around a high. The size of the Coriolis parameter is ' + tex(tsg(f, 3)) + ' s⁻¹ throughout. Fill in the speed of the wind above the layer of friction for two radii of curvature, in m/s to one decimal place. For the high take the smaller of the two balanced speeds.',
      header: ['Radius of the curve', 'Around a low (m/s)', 'Around a high (m/s)'],
      rows: R.map(function (x, i) { return [a2N(x) + ' km', a2Cell(V[i][0], 1), a2Cell(V[i][1], 1)]; }),
      hints: ['On a curve the pressure gradient force and the Coriolis force no longer balance: their difference turns the air.', 'Low: ' + a2Quad + '. High: ' + a2QuadHigh + '.'],
      why: R.map(function (x, i) { return 'At ' + a2N(x) + ' km ' + tex('fR/2 = ' + fx(h[i], 2)) + ' m/s, which gives ' + tex('-' + fx(h[i], 2) + ' + \\sqrt{' + fx(h[i], 2) + '^2 + 2 \\times ' + fx(h[i], 2) + ' \\times ' + Vg + '} = ' + fx(V[i][0], 1)) + ' m/s around the low and ' + tex(fx(h[i], 2) + ' - \\sqrt{' + fx(h[i], 2) + '^2 - 2 \\times ' + fx(h[i], 2) + ' \\times ' + Vg + '} = ' + fx(V[i][1], 1)) + ' m/s around the high. '; }).join('') +
        'The wider the curve, the closer both come to ' + Vg + ' m/s.',
      meta: { kind: kind, py: '[2 * ' + Vg + ' / (1 + math.sqrt(1 + s * 4 * ' + Vg + ' / (' + f + ' * R * 1000))) for R in (' + R.join(', ') + ') for s in (1, -1)]' } });
  };

  // layers of the atmosphere by the pressures at their bottom and top, in hPa
  const a2Slabs = [[850, 500], [850, 300], [700, 300], [1000, 500], [925, 500]];
  const a2Shear = function (f, dT, km, p1, p2) { return 287 / f * dT / (1000 * km) * Math.log(p1 / p2); };
  G['A2-07'] = function (r) {
    const kind = r.pick(['change with height', 'wind aloft', 'temperature contrast', 'layer by layer', 'where the cold air is']);
    const use = 'Use ' + a2Rd + ' and ' + a2Om + '. ';
    if (kind === 'change with height') {
      const where = r.pick(['Across a winter storm track', 'Off the east coast of a continent', 'Over a wide plain']), lat = where.indexOf('track') > 0 ? a2Side(r, 30, 62) : a2Land(r, 30, 62), f = a2f(lat), q = r.pick(a2Slabs), km = r.pick([500, 600, 800, 1000, 1200, 1500]), dT = roundTo(r.step(6, 18, 0.5) * km / 1000, 1), V = a2Shear(f, dT, km, q[0], q[1]);
      if (V < 8 || V > 62) again();
      return num({ prompt: where + ' near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C colder at a place ' + a2N(km) + ' km closer to the pole. ' + use + 'By how much does the west wind grow from ' + q[0] + ' to ' + q[1] + ' hPa, if it is geostrophic? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Pressure falls faster with height in cold air. So the pressure surfaces tilt more and more toward the cold side the higher you go.', tex('\\Delta V_\\mathrm{g} = \\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + ', with the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta V_\\mathrm{g} = \\dfrac{287}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(dT, 1) + '}{' + a2M(1000 * km) + '} \\times \\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + tsg(V, 3)) + ' m/s. This is the change through the layer. The wind at ' + q[0] + ' hPa has to be added to find the wind at ' + q[1] + ' hPa.',
        meta: { kind: kind, py: 'earth.thermal_wind(' + dT + ', ' + km + ', ' + lat + ', ' + q[0] + ', ' + q[1] + ')' } });
    }
    if (kind === 'wind aloft') {
      const hot = r.int(0, 2) === 0, lat = hot ? r.int(13, 21) : a2Side(r, 32, 60), f = a2f(lat), q = hot ? r.pick([[925, 650], [925, 700], [850, 600]]) : r.pick([[850, 500], [850, 300], [700, 300]]), dT = hot ? r.step(3, 6, 0.5) : r.step(7, 16, 0.5), V = (hot ? -1 : 1) * a2Shear(f, dT, 1000, q[0], q[1]), u = hot ? r.int(1, 5) : r.pick([-1, 1, 1]) * r.int(3, 12), top = u + V;
      if (Math.abs(top) < 0.6 * Math.abs(V) || Math.abs(top) > 66) again();
      const from = function (x) { return x < 0 ? 'east' : 'west'; }, V2 = fx(Math.abs(V), Math.abs(top) < 10 ? 2 : 1);
      return num({ prompt: (hot ? 'In summer a hot desert lies north of a cooler, greener land. Near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C warmer at a place 1,000 km to the north.' : 'Near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C colder at a place 1,000 km closer to the pole.') +
          ' At ' + q[0] + ' hPa the geostrophic wind blows from the ' + from(u) + ' at ' + Math.abs(u) + ' m/s. ' + use + 'What is the geostrophic wind at ' + q[1] + ' hPa? Count a wind from the west as positive and a wind from the east as negative. Answer in m/s to three significant figures.',
        answer: top, sf: 3, unit: 'm/s', hints: ['Find the change of the wind through the layer first. ' + (hot ? 'Which way does it point when the warm air lies toward the pole?' : 'Colder air toward the pole adds wind from the west, in either hemisphere.'), 'The size of the change is ' + tex('\\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + '. Add it, with its sign, to the wind at the lower level.'],
        why: a2F(lat) + ', and the change has the size ' + tex('\\dfrac{287}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(dT, 1) + '}{1{,}000{,}000} \\times \\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + V2) + ' m/s, from the ' + from(V) + '. So the wind is ' + tex((u < 0 ? '(' + u + ')' : u) + (V < 0 ? ' - ' : ' + ') + V2 + ' = ' + tsg(top, 3)) + ' m/s. ' +
          (hot ? 'The heat of the desert has turned a light west wind into an east wind aloft.' : u < 0 ? 'The wind has turned round with height.' : 'The strongest winds lie high above the sharpest contrast of temperature.'),
        meta: { kind: kind, py: u + (hot ? ' - ' : ' + ') + 'earth.thermal_wind(' + dT + ', 1000, ' + lat + ', ' + q[0] + ', ' + q[1] + ')' } });
    }
    if (kind === 'temperature contrast') {
      const lat = a2Side(r, 30, 62), f = a2f(lat), q = r.pick(a2Slabs), u = r.int(4, 14), v = u + r.int(12, 42), km = r.pick([500, 800, 1000]), dT = f * (v - u) * 1000 * km / (287 * Math.log(q[0] / q[1]));
      if (1000 * dT / km < 5 || 1000 * dT / km > 20) again();
      return num({ prompt: r.pick(['Over a weather station', 'Over an island']) + ' near ' + a2Lat(lat) + ' the geostrophic wind blows from the west at both levels of a sounding: at ' + u + ' m/s at ' + q[0] + ' hPa and at ' + v + ' m/s at ' + q[1] + ' hPa. ' + use + 'How much colder, on average through this layer, is the air ' + a2N(km) + ' km closer to the pole? Answer in °C to three significant figures.',
        answer: dT, sf: 3, unit: '°C', hints: ['Only the difference between the two winds tells about temperature.', tex('\\Delta T = \\dfrac{f\\,\\Delta V_\\mathrm{g}\\,\\Delta n}{R_\\mathrm{d}\\ln(p_1/p_2)}') + ', with the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta T = \\dfrac{' + tsg(f, 4) + ' \\times ' + (v - u) + ' \\times ' + a2M(1000 * km) + '}{287 \\times \\ln(' + q[0] + '/' + q[1] + ')} = ' + tsg(dT, 3)) + ' °C. One balloon has measured a contrast of temperature that stretches over hundreds of kilometers to its north and south.',
        meta: { kind: kind, py: 'earth.solve(lambda t: earth.thermal_wind(t, ' + km + ', ' + lat + ', ' + q[0] + ', ' + q[1] + ') - (' + v + ' - ' + u + '), 0, 90)' } });
    }
    if (kind === 'layer by layer') {
      const lat = a2Side(r, 34, 58), f = Number(a2f(lat).toPrecision(3)), P = r.pick([[850, 500, 250, 150], [850, 600, 300, 200], [700, 500, 250, 100]]), u = r.int(3, 12), T = [r.step(8, 14, 0.5), r.step(6, 12, 0.5), -r.step(3, 9, 0.5)], V = T.map(function (t, i) { return a2Shear(f, t, 1000, P[i], P[i + 1]); });
      const W = [u + V[0], u + V[0] + V[1], u + V[0] + V[1] + V[2]], sum = [0, 1, 2].map(function (n) { return u + V.slice(0, n + 1).reduce(function (a, x) { return a + roundTo(x, 1); }, 0); });
      if (W.some(function (x, i) { return fx(x, 1) !== fx(sum[i], 1); }) || W[1] > 66 || W[2] < 4) again();
      return tb({ prompt: 'At one place in middle latitudes the size of the Coriolis parameter is ' + tex(tsg(f, 3)) + ' s⁻¹. At ' + P[0] + ' hPa the geostrophic wind blows from the west at ' + u + ' m/s. The table says how much colder the air of each layer is 1,000 km closer to the pole; a negative number means that it is warmer there. Use ' + a2Rd +
          '. Fill in the change of the west wind through each layer, with a minus sign for a decrease, and the wind at the top of the layer, all in m/s to one decimal place.',
        header: ['Layer (hPa)', 'Colder toward the pole by (°C)', 'Change of the wind (m/s)', 'Wind at the top (m/s)'],
        rows: [0, 1, 2].map(function (i) { return [P[i] + ' to ' + P[i + 1], fx(T[i], 1).replace('-', '−'), a2Cell(V[i], 1, 0.1), a2Cell(W[i], 1, 0.1)]; }),
        hints: ['For each layer the change is ' + tex('\\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + '.', 'Start from the wind at ' + P[0] + ' hPa and add one change after another.'],
        why: 'The first change is ' + tex('\\dfrac{287}{' + tsg(f, 3) + '} \\times \\dfrac{' + fx(T[0], 1) + '}{1{,}000{,}000} \\times \\ln\\dfrac{' + P[0] + '}{' + P[1] + '} = ' + fx(V[0], 1)) + ' m/s; the others are ' + fx(V[1], 1) + ' and ' + fx(V[2], 1).replace('-', '−') + ' m/s. Added to ' + u + ' m/s they give ' + W.map(function (x) { return fx(x, 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m/s. The jet lies at ' + P[2] + ' hPa, where the contrast of temperature changes sign.',
        meta: { kind: kind, py: '(lambda c: [c[0], ' + u + ' + c[0], c[1], ' + u + ' + c[0] + c[1], c[2], ' + u + ' + sum(c)])([earth.thermal_wind(t, 1000, 90, a, b) * earth.coriolis(90) / ' + f + ' for t, a, b in [' + T.map(function (t, i) { return '(' + t + ', ' + P[i] + ', ' + P[i + 1] + ')'; }).join(', ') + ']])' } });
    }
    const at = r.pick(['a weather station', 'an island', 'a city']), lat = at === 'a city' ? a2Land(r, 28, 62) : a2Side(r, 28, 62), h = r.int(0, 3), q = r.pick([[850, 500], [850, 300], [700, 300]]), more = r.int(0, 1) === 1, a = r.int(5, 13), b = a + r.int(6, 20), v1 = more ? a : b, v2 = more ? b : a;
    // the shear points the way the wind blows when it grows with height, and the other way when it weakens; cold air lies on its left in the north, on its right in the south
    const to = (h + 2) % 4, shear = more ? to : h, cold = (shear + (lat < 0 ? 1 : 3)) % 4, text = function (d) { return 'To the ' + a2Compass[d]; };
    return mc(r, { prompt: 'Over ' + at + ' near ' + a2Lat(lat) + ' the geostrophic wind blows from the ' + a2Compass[h] + ' at all levels: at ' + v1 + ' m/s at ' + q[0] + ' hPa and at ' + v2 + ' m/s at ' + q[1] + ' hPa. On which side of the ' + at.replace(/^an? /, '') + ' is the air between these levels coldest?',
      right: text(cold), wrong: [0, 1, 2, 3].filter(function (d) { return d !== cold; }).map(text),
      hints: ['Only the change of the wind with height tells about temperature. Take the wind at the upper level minus the wind at the lower one. Which way does that arrow point?', 'The arrow has the cold air on its left in the Northern Hemisphere and on its right in the Southern Hemisphere.'],
      why: 'The wind blows toward the ' + a2Compass[to] + ' and ' + (more ? 'grows' : 'weakens') + ' with height, so the change points toward the ' + a2Compass[shear] + '. In the ' + (lat < 0 ? 'Southern Hemisphere the cold air lies on the right' : 'Northern Hemisphere the cold air lies on the left') + ' of that arrow, which is the ' + a2Compass[cold] + '. ' +
        (more ? 'Neither the side the wind comes from nor the side it blows to is the cold one.' : 'A look at the wind alone, and not at its change, would give the opposite side.'),
      meta: { kind: kind } });
  };

  const a2Stress = tex('\\tau = \\rho_\\mathrm{a}C_\\mathrm{d}U^2') + ' with ' + tex('\\rho_\\mathrm{a} = 1.2') + ' kg/m³ and ' + tex('C_\\mathrm{d} = 1.3\\times10^{-3}');
  G['A2-09'] = function (r) {
    const kind = r.pick(['transport', 'Ekman depth', 'mixing from the depth', 'upwelling', 'which way']);
    if (kind === 'transport') {
      const trade = r.int(0, 1) === 1, lat = trade ? a2Side(r, 10, 26) : a2Side(r, 34, 60), f = a2f(lat), U = trade ? r.step(5, 10, 0.5) : r.step(6, 15, 0.5), tau = 0.00156 * U * U, m = tau / (1025 * f);
      return num({ prompt: (trade ? 'A steady trade wind of ' : r.pick(['Behind a cold front a steady wind of ', 'For several days a wind of '])) + fx(U, 1) + ' m/s blows over the ocean near ' + a2Lat(lat) + '. Its stress on the water is ' + a2Stress + '. The density of seawater is 1025 kg/m³. Use ' + a2Om + '. What volume of water does the Ekman layer carry sideways each second, for each meter along the wind? Answer in m²/s to three significant figures.',
        answer: m, sf: 3, unit: 'm²/s', hints: ['Over the whole layer the Coriolis force on the moving water balances the stress of the wind. The strength of the mixing does not matter.', 'The transport is ' + tex('\\dfrac{\\tau}{\\rho f}') + ', with the density of the water.'],
        why: tex('\\tau = 1.2 \\times 1.3\\times10^{-3} \\times ' + fx(U, 1) + '^2 = ' + tsg(tau, 4)) + ' Pa and ' + a2F(lat) + ', so the transport is ' + tex('\\dfrac{' + tsg(tau, 4) + '}{1025 \\times ' + tsg(f, 4) + '} = ' + tsg(m, 3)) + ' m²/s. It goes at a right angle to the wind, to its ' + (lat < 0 ? 'left' : 'right') + ' in the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere.',
        meta: { kind: kind, py: 'earth.ekman_transport(earth.wind_stress(' + U + '), ' + lat + ')' } });
    }
    if (kind === 'Ekman depth' || kind === 'mixing from the depth') {
      const air = r.int(0, 1) === 1, lat = air ? a2Land(r, 30, 62) : a2Side(r, 15, 62), f = a2f(lat), K0 = air ? r.step(2, 12, 0.5) : r.pick([0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.08]), D0 = Math.PI * Math.sqrt(2 * K0 / f), size = lat < 0 ? '|f|' : 'f';
      if (kind === 'Ekman depth') return num({ prompt: (air ? 'Turbulence stirs the lowest air over a plain near ' + a2Lat(lat) + ' with an eddy viscosity ' + tex('K') + ' of ' + fx(K0, 1) + ' m²/s. Take the depth of the Ekman layer as ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + ', the lowest height at which the wind blows along the isobars.'
            : 'The wind stirs the upper ocean near ' + a2Lat(lat) + ' with an eddy viscosity ' + tex('K') + ' of ' + K0 + ' m²/s. Take the depth of the Ekman layer as ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + ', the depth at which the current has turned right round from its direction at the surface.') + ' Use ' + a2Om + '. How deep is the layer? Answer in meters to three significant figures.',
          answer: D0, sf: 3, unit: 'm', hints: ['Mixing spreads the drag of the ' + (air ? 'ground upward' : 'wind downward') + ', and rotation limits how far it reaches.', 'Find ' + tex('f = 2\\Omega\\sin\\varphi') + ' first, then put ' + tex('K') + ' and the size of ' + tex('f') + ' under the square root.'],
          why: a2F(lat) + ', so ' + tex('D = \\pi\\sqrt{\\dfrac{2 \\times ' + (air ? fx(K0, 1) : K0) + '}{' + tsg(f, 4) + '}} = ' + a2Three(D0)) + ' m. Four times the mixing would make the layer only twice as deep.',
          meta: { kind: kind, py: 'math.pi / math.sqrt(abs(earth.coriolis(' + lat + ')) / 2 / ' + K0 + ')' } });
      const D = air ? roundTo(D0 / 10, 0) * 10 : Math.round(D0), K = f * D * D / (2 * Math.PI * Math.PI);
      return num({ prompt: (air ? 'Balloons show that the wind over a plain near ' + a2Lat(lat) + ' crosses the isobars at the ground, turns with height, and first blows along them ' + a2N(D) + ' m up.' : 'Current meters on a mooring near ' + a2Lat(lat) + ' show that the current driven by the wind turns with depth and runs opposite to the surface current at ' + D + ' m.') + ' Take this as the depth of the Ekman layer, ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + '. Use ' + a2Om +
          '. What eddy viscosity ' + tex('K') + ' does that imply? Answer in m²/s to three significant figures.',
        answer: K, sf: 3, unit: 'm²/s', hints: ['Square both sides of the formula to free ' + tex('K') + '.', tex('K = \\dfrac{' + size + 'D^2}{2\\pi^2}') + '.'],
        why: a2F(lat) + ', so ' + tex('K = \\dfrac{' + tsg(f, 4) + ' \\times ' + a2M(D) + '^2}{2\\pi^2} = ' + tsg(K, 3)) + ' m²/s. ' + (air ? 'That is about ' + a2N(Number((K / 1.5e-5).toPrecision(1))) + ' times the viscosity of still air: turbulence does the mixing, not molecules.' : 'That is about ' + a2N(Number((K / 1e-6).toPrecision(1))) + ' times the viscosity of still water: turbulence does the mixing, not molecules.'),
        meta: { kind: kind, py: 'earth.solve(lambda k: math.pi * math.sqrt(2 * k / abs(earth.coriolis(' + lat + '))) - ' + D + ', 1e-6, 200)' } });
    }
    if (kind === 'upwelling') {
      const lat = a2Side(r, 18, 46), f = Number(a2f(lat).toPrecision(3)), km = r.pick([12, 15, 20, 25, 30]), U1 = r.step(4, 8, 0.5), ratio = r.pick([1.5, 2]), U = [U1, roundTo(U1 * ratio, 2)], m = U.map(function (u) { return 0.00156 * u * u / (1025 * f); }), w = m.map(function (x) { return x / (1000 * km) * 86400; });
      if (U[1] * 10 % 1 || w[1] > 20) again();
      const when = r.pick([['First week', 'Second week'], ['Quiet month', 'Windy month']]);
      return tb({ prompt: 'A steady wind blows along a straight coast, so that the Ekman layer carries surface water out to sea. Water from below rises to replace it in a strip ' + km + ' km wide along the shore. The size of the Coriolis parameter there is ' + tex(tsg(f, 3)) + ' s⁻¹, the density of seawater is 1025 kg/m³, and the stress of the wind is ' + a2Stress +
          '. One day is 86,400 s. Fill in the transport out to sea for each meter of coast, in m²/s to three decimal places, and the speed at which the water rises in the strip, in meters per day to two decimal places.',
        header: ['Time', 'Wind (m/s)', 'Transport (m²/s)', 'Upward speed (m/day)'],
        rows: [0, 1].map(function (i) { return [when[i], fx(U[i], 1), a2Cell(m[i], 3, 0.001), a2Cell(w[i], 2, 0.01)]; }),
        hints: ['The transport is the stress of the wind divided by the density of the water and the size of ' + tex('f') + '.', 'The same volume has to come up through the strip: divide the transport by the width of the strip in meters, then turn seconds into days.'],
        why: [0, 1].map(function (i) { return 'With ' + fx(U[i], 1) + ' m/s ' + tex('\\tau = ' + tsg(0.00156 * U[i] * U[i], 4)) + ' Pa, the transport is ' + tex('\\dfrac{' + tsg(0.00156 * U[i] * U[i], 4) + '}{1025 \\times ' + tsg(f, 3) + '} = ' + fx(m[i], 3)) + ' m²/s and the water rises at ' + tex('\\dfrac{' + fx(m[i], 3) + '}{' + a2M(1000 * km) + '} \\times 86{,}400 = ' + fx(w[i], 2)) + ' m per day. '; }).join('') +
          'A wind ' + (ratio === 2 ? 'twice' : 'one and a half times') + ' as strong brings up ' + (ratio === 2 ? 'four' : '2.25') + ' times as much water, because the stress grows with the square of the speed.',
        meta: { kind: kind, py: '[v for U in (' + U.join(', ') + ') for t in [earth.wind_stress(U) / 1025 / ' + f + '] for v in (t, t * 86.4 / ' + km + ')]' } });
    }
    // the wind comes from h and blows toward h + 4 on a compass of eight points; the transport is a quarter turn to the right of that in the north, to the left in the south
    const coast = r.int(0, 1) === 1, lat = coast ? a2Land(r, 12, 60) : a2Side(r, 12, 62), eight = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], h = 2 * r.int(0, 3), to = (h + 4) % 8, s = lat < 0 ? -1 : 1, at = function (k) { return eight[(to + s * k + 8) % 8]; }, text = function (d) { return 'Toward the ' + d; };
    if (coast) {
      // the water has to go toward `sea`; the wind that does it blows a quarter turn to the left of that in the north, to the right in the south, and is named for where it comes from
      const sea = 2 * r.int(0, 3), from = function (k) { return 'From the ' + eight[(k + 16) % 8]; }, blow = sea - 2 * s;
      return mc(r, { prompt: 'A straight coast near ' + a2Lat(lat) + ' has the land to the ' + eight[(sea + 4) % 8] + ' and the open ocean to the ' + eight[sea] + '. Fishing is good there when the water of the Ekman layer moves straight out to sea and cold water rich in nutrients comes up from below. From which direction must a steady wind blow to bring that about?',
        right: from(blow + 4), wrong: [from(blow), from(sea + 4), from(sea)],
        hints: ['The Ekman layer as a whole does not move with the wind but at a right angle to it.', 'Which side of the wind it moves to depends on the hemisphere. And a wind is named for where it comes from.'],
        why: 'In the ' + (lat < 0 ? 'Southern Hemisphere the layer moves 90° to the left' : 'Northern Hemisphere the layer moves 90° to the right') + ' of the wind. To move toward the ' + eight[sea] + ' it needs a wind that blows toward the ' + eight[(blow + 16) % 8] + ', which is a wind from the ' + eight[(blow + 20) % 8] + '. A wind straight out to sea would carry the layer along the coast, not away from it.',
        meta: { kind: kind } });
    }
    return mc(r, { prompt: 'A steady wind of ' + r.int(6, 14) + ' m/s blows from the ' + eight[h] + ' over the open ocean near ' + a2Lat(lat) + '. Friction and the rotation of Earth act on the upper tens of meters of water. Taken over the whole of this layer, which way does the water move?',
      right: text(at(2)), wrong: [text(at(-2)), text(at(0)), text(at(1))],
      hints: ['A wind is named for where it comes from. Which way does it push?', 'The transport of the whole Ekman layer is at a right angle to the wind, to one side in the Northern Hemisphere and to the other in the Southern.'],
      why: 'The wind blows toward the ' + at(0) + '. In the ' + (lat < 0 ? 'Southern Hemisphere the transport is 90° to its left' : 'Northern Hemisphere the transport is 90° to its right') + ', which is toward the ' + at(2) + '. In the classic solution the water right at the surface runs only 45° from the wind, toward the ' + at(1) + '. If a coast lay to the ' + at(-2) + ', this wind would draw surface water away from it and deep water would rise.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A3, dynamics II: gravity and mountain waves, Rossby waves, the growth of storms in Eady's model
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a3Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), a3Grav = tex('g = 9.81\\ \\mathrm{m/s^2}'), a3Unit = '\\ \\mathrm{m^{-1}\\,s^{-1}}';                // the unit of beta, inside math
  // the size of f and its change toward the pole with the printed Omega and the radius 6,371 km; a latitude (south negative) in text; the line that finds f
  const a3f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const a3Beta = function (lat) { return 2 * 7.292e-5 * Math.cos(E().rad(lat)) / 6.371e6; };
  const a3Lat = function (lat) { return Math.abs(lat) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const a3F = function (lat) { return tex((lat < 0 ? '|f|' : 'f') + ' = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(a3f(lat), 4)) + ' s⁻¹'; };
  const a3Side = function (r, lo, hi) { return (r.int(0, 1) ? 1 : -1) * r.int(lo, hi); };
  const a3Land = function (r, lo, hi) { return r.int(0, 1) ? r.int(lo, hi) : -r.int(lo, Math.min(hi, 50)); };          // the same for a place on land: in the south the continents end near 50°
  const a3N = function (x) { return x.toLocaleString('en-US'); };
  const a3M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a3Three = function (x) { return x >= 1000 ? a3M(Number(x.toPrecision(3))) : tsg(x, 3); };        // three significant figures in math: 6,050 and not a power of ten
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a3Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  // cold air under warmer air: [words, with # for its depth, depth in m, how much colder its potential temperature is in K, potential temperature of the air above in K]
  const a3Pools = [
    ['Thunderstorms have left a pool of cold air# on a plain', [500, 1500, 50], [3, 9, 0.5], [299, 308, 1]],
    ['A layer of cool sea air# has moved in over a coast', [200, 600, 20], [5, 12, 0.5], [291, 303, 1]],
    ['On a winter morning a layer of cold air# lies in a wide basin', [250, 700, 25], [4, 12, 0.5], [277, 290, 1]]
  ];
  // what sends out internal waves: [words, horizontal wavelength in km, vertical wavelength in km, N in 1/s]
  const a3Sources = [
    ['A line of thunderstorms', [30, 90, 5], [8, 18, 1], [0.0095, 0.012, 0.0005]],
    ['A jet stream that is out of balance', [120, 300, 10], [4, 9, 0.5], [0.01, 0.013, 0.0005]],
    ['A cold front that runs across a plateau', [20, 60, 5], [5, 12, 0.5], [0.0095, 0.012, 0.0005]]
  ];
  G['A3-06'] = function (r) {
    const kind = r.pick(['wave on cold air', 'internal wave', 'vertical wavelength', 'fading with height', 'which ridges']);
    if (kind === 'wave on cold air') {
      const s = r.pick(a3Pools), h = r.step.apply(null, s[1]), d = r.step.apply(null, s[2]), th = r.step.apply(null, s[3]), gr = 9.81 * d / th;
      if (r.int(0, 2) > 0) {
        const c = Math.sqrt(gr * h);
        return num({ prompt: s[0].replace('#', ' ' + a3N(h) + ' m deep') + '. Its potential temperature is ' + fx(d, 1) + ' K lower than that of the air above, which is ' + th + ' K. Long gravity waves on top of the cold air travel through it at ' + tex('c = \\sqrt{g\'h}') + ', where ' + tex('g\' = g\\,\\Delta\\theta/\\theta') + ' and ' + tex('h') + ' is its depth. Use ' + a3Grav +
            '. How fast do the waves travel? Answer in m/s to three significant figures.',
          answer: c, sf: 3, unit: 'm/s', hints: ['Only the small difference in density pulls the top of the cold air level again, so gravity acts at a reduced strength.', 'Find the reduced gravity ' + tex('g\'') + ' first, with the potential temperature of the air above in the denominator.'],
          why: tex('g\' = 9.81 \\times \\dfrac{' + fx(d, 1) + '}{' + th + '} = ' + tsg(gr, 4)) + ' m/s², and ' + tex('c = \\sqrt{' + tsg(gr, 4) + ' \\times ' + a3M(h) + '} = ' + tsg(c, 3)) + ' m/s. On water of the same depth, with nothing but thin air above, the full ' + tex('g') + ' would act and the waves would run at ' + fx(Math.sqrt(9.81 * h), 0) + ' m/s.',
          meta: { kind: kind, py: '(9.81 * ' + h + ' * (1 - (' + th + ' - ' + d + ') / ' + th + ')) ** 0.5' } });
      }
      const c = roundTo(Math.sqrt(gr * h), 1), H = c * c / gr;
      return num({ prompt: s[0].replace('#', '') + '. Its potential temperature is ' + fx(d, 1) + ' K lower than that of the air above, which is ' + th + ' K. Barometers show that long gravity waves on top of the cold air travel through it at ' + fx(c, 1) + ' m/s. Their speed is ' + tex('c = \\sqrt{g\'h}') + ', where ' + tex('g\' = g\\,\\Delta\\theta/\\theta') + ' and ' + tex('h') + ' is the depth of the cold air. Use ' + a3Grav +
          '. How deep is the cold air? Answer in meters to three significant figures.',
        answer: H, sf: 3, unit: 'm', hints: ['The barometers measure the depth without a balloon: the deeper the cold air, the faster its waves.', 'Find ' + tex('g\'') + ' first. Then square both sides of ' + tex('c = \\sqrt{g\'h}') + '.'],
        why: tex('g\' = 9.81 \\times \\dfrac{' + fx(d, 1) + '}{' + th + '} = ' + tsg(gr, 4)) + ' m/s², and ' + tex('h = \\dfrac{c^2}{g\'} = \\dfrac{' + fx(c, 1) + '^2}{' + tsg(gr, 4) + '} = ' + a3Three(H)) + ' m. The speed enters squared, so an error of 5% in it makes an error of 10% in the depth.',
        meta: { kind: kind, py: c + ' ** 2 * ' + th + ' / 9.81 / ' + d } });
    }
    if (kind === 'internal wave') {
      const s = r.pick(a3Sources), Lx = r.step.apply(null, s[1]), Lz = r.step.apply(null, s[2]), n = r.step.apply(null, s[3]), k = 2 * Math.PI / (1000 * Lx), m = 2 * Math.PI / (1000 * Lz), K = Math.sqrt(k * k + m * m), c = n / K;
      if (Lx < 2 * Lz) again();
      return num({ prompt: s[0] + ' sends out an internal gravity wave through air with ' + tex('N = ' + fx(n, 4)) + ' s⁻¹. The wavelength is ' + Lx + ' km along the ground and ' + Lz + ' km in the vertical. The dispersion relation is ' + tex('\\omega^2 = \\dfrac{N^2k^2}{k^2 + m^2}') + ', where the wavenumbers ' + tex('k') + ' and ' + tex('m') + ' are ' + tex('2\\pi') + ' divided by the horizontal and the vertical wavelength. How fast do the crests travel along the ground, relative to the air? Answer in m/s to three significant figures.',
        answer: c, sf: 3, unit: 'm/s', hints: ['The phase speed along the ground is ' + tex('\\omega/k') + '. Divide the dispersion relation by ' + tex('k^2') + '.', tex('c = \\dfrac{N}{\\sqrt{k^2 + m^2}}') + ', with both wavelengths in meters.'],
        why: tex('k = ' + tsg(k, 4)) + ' and ' + tex('m = ' + tsg(m, 4)) + ' per meter, so ' + tex('c = \\dfrac{' + fx(n, 4) + '}{' + tsg(K, 4) + '} = ' + tsg(c, 3)) + ' m/s. ' + (n / m > 1.02 * c ? 'A much longer wave with the same vertical wavelength would travel at ' + tex('N/m = ' + tsg(n / m, 3)) + ' m/s.' : 'The wave is so long that ' + tex('N/m') + ' alone gives nearly the same speed: the vertical wavelength decides.'),
        meta: { kind: kind, py: n + ' * 1000 / (2 * math.pi * math.hypot(1 / ' + Lx + ', 1 / ' + Lz + '))' } });
    }
    if (kind === 'vertical wavelength' || kind === 'fading with height') {
      const up = kind === 'vertical wavelength', N = up ? r.step(0.009, 0.014, 0.0005) : r.step(0.008, 0.012, 0.0005), U = up ? r.int(7, 22) : r.int(13, 34), limit = 2 * Math.PI * U / N / 1000, L = up ? Math.round(limit * r.step(1.3, 3, 0.1)) : Math.round(2 * limit * r.step(0.3, 0.76, 0.02)) / 2, l = N / U, k = 2 * Math.PI / (1000 * L);
      const story = r.pick(['A steady wind of ' + U + ' m/s crosses a set of parallel ridges ' + L + ' km apart.', 'Air streams at ' + U + ' m/s across a plateau cut by parallel valleys, ' + L + ' km from one ridge to the next.']) + ' The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹ at all heights. The waves over the ridges stand still, and ';
      if (up) {
        if (L > 45 || l < 1.2 * k) again();
        const m = Math.sqrt(l * l - k * k), z = 2 * Math.PI / m / 1000;
        return num({ prompt: story + 'their vertical wavenumber ' + tex('m') + ' follows from ' + tex('m^2 = l^2 - k^2') + ', with ' + tex('l = N/U') + ' and ' + tex('k = 2\\pi') + ' divided by the distance between the ridges. What is the vertical wavelength, ' + tex('2\\pi/m') + '? Answer in km to three significant figures.',
          answer: z, sf: 3, unit: 'km', hints: ['Find ' + tex('l') + ' and ' + tex('k') + ' first, both per meter. The larger one tells whether the wave climbs.', 'Take the difference of the squares, then the root.'],
          why: tex('l = ' + tsg(l, 4)) + ' and ' + tex('k = ' + tsg(k, 4)) + ' per meter, so ' + tex('m = \\sqrt{l^2 - k^2} = ' + tsg(m, 4)) + ' per meter and ' + tex('2\\pi/m = ' + a3M(Number((1000 * z).toPrecision(3)))) + ' m, or ' + sg(z, 3) + ' km. Because ' + tex('l') + ' is larger than ' + tex('k') + ', the wave climbs with its crests leaning into the wind and carries energy upward.',
          meta: { kind: kind, py: '1 / math.sqrt((' + N + ' * 1000 / (2 * math.pi * ' + U + ')) ** 2 - 1 / ' + L + ' ** 2)' } });
      }
      if (L < 2 || k < 1.25 * l) again();
      const q = r.pick([['half', 2], ['one fifth', 5], ['one tenth', 10]]), mu = Math.sqrt(k * k - l * l), z = Math.log(q[1]) / mu;
      if (z > 7500) again();
      return num({ prompt: story + tex('k = 2\\pi') + ' divided by the distance between the ridges is larger than ' + tex('l = N/U') + '. So the waves fade with height as ' + tex('e^{-\\mu z}') + ', with ' + tex('\\mu^2 = k^2 - l^2') + '. How far above the ridge tops have they faded to ' + q[0] + ' of their size there? Answer in meters to three significant figures.',
        answer: z, sf: 3, unit: 'm', hints: ['Find ' + tex('l') + ' and ' + tex('k') + ' first, both per meter, and from them ' + tex('\\mu') + '.', 'Set ' + tex('e^{-\\mu z}') + ' equal to the share that is left and take the natural logarithm.'],
        why: tex('l = ' + tsg(l, 4)) + ' and ' + tex('k = ' + tsg(k, 4)) + ' per meter, so ' + tex('\\mu = \\sqrt{k^2 - l^2} = ' + tsg(mu, 4)) + ' per meter and ' + tex('z = \\dfrac{\\ln ' + q[1] + '}{\\mu} = ' + a3Three(z)) + ' m. Under the same wind, ridges more than ' + tex('2\\pi U/N = ' + fx(limit, 1)) + ' km apart would send their waves up instead.',
        meta: { kind: kind, py: 'earth.solve(lambda z: math.exp(-z * math.sqrt((2 * math.pi / ' + 1000 * L + ') ** 2 - (' + N + ' / ' + U + ') ** 2)) - 1 / ' + q[1] + ', 0, 1e6)' } });
    }
    const N = r.pick([0.009, 0.01, 0.011, 0.012]), limit = function (U) { return 2 * Math.PI * U / N / 1000; };
    // [distance between ridges in km, wind in m/s]: the right one first; then the widest ridges, the weakest wind and the strongest wind
    const S = [[r.int(9, 15), r.step(1.25, 1.7, 0.05)], [r.int(29, 38), r.step(0.68, 0.84, 0.04)], [r.int(5, 8), r.step(0.5, 0.8, 0.05)], [r.int(41, 50), r.step(0.3, 0.55, 0.05)]].map(function (x) { return [Math.round(limit(x[0]) * x[1]), x[0]]; });
    if (S.some(function (s, i) { return i === 0 ? s[0] < 1.15 * limit(s[1]) : s[0] > 0.87 * limit(s[1]) || s[0] < 2; }) || S[1][0] < S[0][0] + 2 || S[1][0] < S[3][0] + 1 || S[2][1] > S[0][1] - 2 || S[0][0] === S[3][0]) again();
    const text = function (s) { return 'Ridges ' + s[0] + ' km apart in a wind of ' + s[1] + ' m/s'; };
    return mc(r, { prompt: 'In four places a steady wind crosses parallel ridges. The air everywhere has ' + tex('N = ' + fx(N, 3)) + ' s⁻¹, and the wind is the same at all heights. In which place do the standing waves climb on into the stratosphere, and not fade with height?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Compare the time the air needs from one ridge to the next with the time of one buoyancy swing, ' + tex('2\\pi/N') + '.', 'Waves climb where ' + tex('k = 2\\pi/L') + ', with ' + tex('L') + ' the distance between the ridges, is smaller than ' + tex('l = N/U') + '.'],
      why: 'The waves climb where the ridges are more than ' + tex('2\\pi U/N') + ' apart. That distance is ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(limit(s[1]), 1) + ' km for ' + s[1] + ' m/s'; }).join(', ') + '. Only the ridges ' + S[0][0] + ' km apart in the wind of ' + S[0][1] + ' m/s lie beyond it. A strong wind crosses even wide ridges too fast for buoyancy to keep up.',
      meta: { kind: kind } });
  };

  const a3Wave = tex('c = U - \\dfrac{\\beta}{k^2 + l^2}');
  G['A3-07'] = function (r) {
    const kind = r.pick(['phase speed', 'stationary wavelength', 'mean wind', 'around the globe', 'which wave moves west']);
    if (kind === 'phase speed') {
      const lat = r.int(32, 62), b = Number(a3Beta(lat).toPrecision(3)), Lx = r.step(3000, 9000, 100), Ly = r.int(0, 1) ? r.step(4000, 12000, 500) : 0, U = r.int(8, 30), k2 = Math.pow(2 * Math.PI / (1000 * Lx), 2), l2 = Ly ? Math.pow(2 * Math.PI / (1000 * Ly), 2) : 0, back = b / (k2 + l2), c = U - back, sum = Number(k2.toPrecision(4)) + Number(l2.toPrecision(4));
      if (Math.abs(c) < 1 || c < -9 || c > 22) again();
      return num({ prompt: 'Near ' + a3Lat(lat) + ' the mean wind blows from the west at ' + U + ' m/s, and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. ' + r.pick(['A Rossby wave there has a wavelength of ', 'The troughs of the westerlies there form a Rossby wave with a wavelength of ']) + a3N(Lx) + ' km from west to east' + (Ly ? ' and of ' + a3N(Ly) + ' km from south to north' : ' and is so long from south to north that ' + tex('l') + ' may be taken as zero') + '. Its phase speed is ' + a3Wave + ', where ' + tex('k') + (Ly ? ' and ' + tex('l') + ' are ' + tex('2\\pi') + ' divided by the two wavelengths' : ' is ' + tex('2\\pi') + ' divided by the wavelength') +
          '. How fast do the crests move over the ground? Count eastward as positive. Answer in m/s to one decimal place.',
        answer: c, dp: 1, tol: 0.1, unit: 'm/s', hints: ['A Rossby wave always runs west through the air. The wind carries it east.', 'Find ' + tex(Ly ? 'k^2 + l^2' : 'k^2') + ' first, with wavelengths in meters, and keep four figures of it.'],
        why: tex('k^2' + (Ly ? ' + l^2' : '') + ' = ' + (Ly ? tsg(k2, 4) + ' + ' + tsg(l2, 4) + ' = ' : '') + tsg(sum, 4)) + ' m⁻², so ' + tex('c = ' + U + ' - \\dfrac{' + tsg(b, 3) + '}{' + tsg(sum, 4) + '} = ' + U + ' - ' + fx(back, 1) + ' = ' + fx(c, 1)) + ' m/s. ' + (c > 0 ? 'The wind wins: the crests drift east, more slowly than the air.' : 'The wave is long enough to run west faster than the wind carries it east.'),
        meta: { kind: kind, py: U + ' - ' + b + ' / (4 * math.pi ** 2 * (1 / (' + Lx + ' * 1000) ** 2' + (Ly ? ' + 1 / (' + Ly + ' * 1000) ** 2' : '') + '))' } });
    }
    if (kind === 'stationary wavelength') {
      const ridge = r.int(0, 1) === 1, lat = ridge ? a3Land(r, 32, 62) : a3Side(r, 32, 62), U = r.int(8, 26), b = a3Beta(lat), L = 2 * Math.PI * Math.sqrt(U / b) / 1000;
      return num({ prompt: (ridge ? 'Near ' + a3Lat(lat) + ' a long mountain range stands across a west wind of ' + U + ' m/s. It sets up a train of Rossby waves downstream that stand still over the ground.' : 'Near ' + a3Lat(lat) + ' the troughs and ridges of a train of Rossby waves have stayed over the same places for two weeks, in a west wind of ' + U + ' m/s.') + ' The waves are very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + '. Take ' + tex('\\beta = \\dfrac{2\\Omega\\cos\\varphi}{a}') + ' with ' + a3Om + ' and the radius of Earth ' + tex('a') + ' = 6,371 km. How long are the waves from crest to crest? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: ['A wave stands still when it runs west through the air just as fast as the wind carries it east.', 'Set ' + tex('U = \\beta/k^2') + ' and solve for the wavelength: ' + tex('L = 2\\pi\\sqrt{U/\\beta}') + '.'],
        why: tex('\\beta = \\dfrac{2 \\times 7.292\\times10^{-5} \\times \\cos ' + Math.abs(lat) + '^\\circ}{6{,}371{,}000} = ' + tsg(b, 4) + a3Unit) + ', so ' + tex('L = 2\\pi\\sqrt{\\dfrac{' + U + '}{' + tsg(b, 4) + '}} = ' + a3M(Number((1000 * L).toPrecision(3)))) + ' m, or ' + a3N(Number(L.toPrecision(3))) + ' km. Shorter waves would drift east in this wind, and longer ones would move west.',
        meta: { kind: kind, py: 'earth.solve(lambda L: earth.rossby_wave_speed(' + U + ', L, ' + lat + '), 100, 60000)' } });
    }
    if (kind === 'mean wind') {
      const lat = r.int(34, 60), b = Number(a3Beta(lat).toPrecision(3)), Lx = r.step(4000, 9000, 100), k = 2 * Math.PI / (1000 * Lx), days = r.int(3, 8), U0 = r.int(9, 28), D = Math.round((U0 - b / (k * k)) * days * 86400 / 1e5) * 100, c = 1000 * D / (86400 * days), U = c + b / (k * k);
      if (Math.abs(D) < 300 || c < -5 || c > 14 || U < 7 || U > 32) again();
      return num({ prompt: r.pick(['A trough in the westerlies belongs to a Rossby wave ', 'A ridge of high pressure aloft belongs to a Rossby wave ']) + a3N(Lx) + ' km long. In ' + days + ' days it moves ' + a3N(Math.abs(D)) + ' km to the ' + (D > 0 ? 'east' : 'west') + '. The wave is very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + ', and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. One day is 86,400 s. How strong is the mean west wind ' + tex('U') + '? Answer in m/s to one decimal place.',
        answer: U, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Find the speed of the wave over the ground first, negative if it moves west.', 'Solve the formula for the wind: ' + tex('U = c + \\beta/k^2') + ', with ' + tex('k = 2\\pi') + ' divided by the wavelength in meters.'],
        why: tex('c = \\dfrac{' + (D < 0 ? '-' : '') + a3M(1000 * Math.abs(D)) + '}{' + days + ' \\times 86{,}400} = ' + fx(c, 2)) + ' m/s and ' + tex('\\beta/k^2 = ' + tsg(b, 3) + ' \\times \\left(\\dfrac{' + a3M(1000 * Lx) + '}{2\\pi}\\right)^2 = ' + fx(b / (k * k), 2)) + ' m/s, so ' + tex('U = ' + (c < 0 ? '(' + fx(c, 2) + ')' : fx(c, 2)) + ' + ' + fx(b / (k * k), 2) + ' = ' + fx(U, 1)) + ' m/s. The air streams through the wave ' + (c > 0 ? 'faster than the wave itself moves.' : 'from west to east while the wave itself moves west.'),
        meta: { kind: kind, py: D + ' / (' + days + ' * 86.4) + ' + b + ' * (' + Lx + ' * 1000 / (2 * math.pi)) ** 2' } });
    }
    if (kind === 'around the globe') {
      const lat = r.int(42, 64), b = Number(a3Beta(lat).toPrecision(3)), s = [r.int(2, 4), r.int(5, 8)], step = 10 * s[0] * s[1], C = Math.round(2 * Math.PI * 6371 * Math.cos(E().rad(lat)) / step) * step, U = r.int(11, 24), L = s.map(function (n) { return C / n; }), c = L.map(function (x) { return U - b * Math.pow(1000 * x / (2 * Math.PI), 2); }), word = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight' };
      if (Math.abs(c[1]) < 1 || c[0] > -2 || c[0] < -34) again();
      return tb({ prompt: 'The circle of latitude ' + lat + '° N is about ' + a3N(C) + ' km long, and Rossby waves have to fit around it a whole number of times. Take waves that are very long from south to north, so that ' + tex('l = 0') + ' in ' + a3Wave + '. The mean wind blows from the west at ' + U + ' m/s, and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. Fill in the wavelength of each wave in km, to the nearest kilometer, and the speed of its crests over the ground in m/s, to one decimal place, with a minus sign for motion to the west.',
        header: ['Crests around the globe', 'Wavelength (km)', 'Speed of the crests (m/s)'],
        rows: [0, 1].map(function (i) { return [word[s[i]], a3Cell(L[i], 0), a3Cell(c[i], 1, 0.1)]; }),
        hints: ['Divide the length of the circle by the number of crests.', 'With ' + tex('k = 2\\pi/L') + ' the wave runs west through the air at ' + tex('\\beta/k^2 = \\beta\\left(\\dfrac{L}{2\\pi}\\right)^2') + '.'],
        why: [0, 1].map(function (i) { return word[s[i]] + ' crests: ' + tex('L = ' + a3M(C) + '/' + s[i] + ' = ' + a3M(L[i])) + ' km and ' + tex('c = ' + U + ' - ' + fx(U - c[i], 1) + ' = ' + fx(c[i], 1)) + ' m/s. '; }).join('') + 'The long wave moves west and the short one ' + (c[1] > 0 ? 'east' : 'moves west more slowly') + '. In the real atmosphere the longest waves move west much more slowly than this, because the formula leaves out the stretching of columns of air.',
        meta: { kind: kind, py: '[v for n in (' + s.join(', ') + ') for v in (' + C + ' / n, ' + U + ' - ' + b + ' / (2 * math.pi * n / (' + C + ' * 1000)) ** 2)]' } });
    }
    const lat = r.int(36, 58), b = Number(a3Beta(lat).toPrecision(3)), still = function (U) { return 2 * Math.PI * Math.sqrt(U / b) / 1000; }, near = function (x) { return Math.round(x / 100) * 100; };
    // [wavelength in km, wind in m/s]: the right one first; then the longest wave, the wave in the weakest wind and the one in the strongest wind
    const S = [[r.int(9, 13), r.step(1.14, 1.3, 0.04)], [r.int(28, 36), r.step(0.78, 0.88, 0.02)], [r.int(5, 7), r.step(0.6, 0.85, 0.05)], [r.int(40, 48), r.step(0.45, 0.65, 0.05)]].map(function (x) { return [near(still(x[0]) * x[1]), x[0]]; }), c = S.map(function (s) { return s[1] - b * Math.pow(1000 * s[0] / (2 * Math.PI), 2); });
    if (c[0] > -1.5 || c.slice(1).some(function (x) { return x < 1; }) || S[1][0] < S[0][0] + 400 || S[1][0] < S[3][0] + 300 || S[0][0] === S[3][0]) again();
    const text = function (s) { return a3N(s[0]) + ' km long in a west wind of ' + s[1] + ' m/s'; };
    return mc(r, { prompt: 'Four Rossby waves are found near ' + a3Lat(lat) + ' in different weeks. All are very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + ', and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. Which of them moves west over the ground?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Every Rossby wave runs west through the air. It moves west over the ground only if it outruns the wind.', 'With ' + tex('k = 2\\pi/L') + ' the term ' + tex('\\beta/k^2') + ' grows with the square of the wavelength. Compare it with the wind.'],
      why: 'The speeds over the ground are ' + c.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1).replace('-', '−') + ' m/s for the wave of ' + a3N(S[i][0]) + ' km'; }).join(', ') + ', with eastward positive. The longest wave runs west through the air fastest, but it also sits in a much stronger wind.',
      meta: { kind: kind } });
  };

  const a3Eady = tex('\\sigma = 0.31\\,\\dfrac{f}{N}\\,\\dfrac{dU}{dz}');
  // the rate per day of the fastest wave: f in 1/s, shear in 1/s, N in 1/s
  const a3Rate = function (f, shear, N) { return 0.31 * f / N * shear * 86400; };
  G['A3-09'] = function (r) {
    const kind = r.pick(['growth rate', 'wind needed', 'fastest wave', 'two storm seasons', 'which grows fastest']);
    if (kind === 'growth rate') {
      const where = r.pick(['Under a jet stream near ', 'Over a stormy ocean near ', 'Along the east coast of a continent near ']), lat = where.indexOf('coast') > 0 ? a3Land(r, 34, 60) : a3Side(r, 34, 60), f = a3f(lat), N = r.step(0.0105, 0.0135, 0.0005), H = r.step(8, 12, 0.5), dU = r.int(18, 46), s = a3Rate(f, dU / (1000 * H), N);
      if (s < 0.35 || s > 1.35) again();
      return num({ prompt: where + a3Lat(lat) + ' the west wind grows steadily with height, by ' + dU + ' m/s from the ground to the tropopause ' + fx(H, 1) + ' km up. The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹. In Eady\'s model the fastest wave grows at the rate ' + a3Eady + '. Use ' + a3Om + ' and the size of ' + tex('f') + '; one day is 86,400 s. What is the growth rate? Answer per day, to three significant figures.',
        answer: s, sf: 3, unit: 'per day', hints: ['The shear ' + tex('dU/dz') + ' is the growth of the wind divided by the height in meters.', 'The formula gives a rate per second. A day has 86,400 seconds, so the rate per day is that many times larger.'],
        why: a3F(lat) + ' and ' + tex('dU/dz = ' + dU + '/' + a3M(1000 * H) + ' = ' + tsg(dU / (1000 * H), 4)) + ' s⁻¹, so ' + tex('\\sigma = 0.31 \\times \\dfrac{' + tsg(f, 4) + '}{' + fx(N, 4) + '} \\times ' + tsg(dU / (1000 * H), 4) + ' \\times 86{,}400 = ' + tsg(s, 3)) + ' per day. A weak wave grows by a factor of ' + tex('e = 2.7') + ' in ' + fx(1 / s, 1) + ' days.',
        meta: { kind: kind, py: '0.31 * ' + dU + ' * 86400 / (1000 * earth.deformation_radius(' + N + ', ' + H + ' * 1000, ' + lat + '))' } });
    }
    if (kind === 'wind needed') {
      const lat = a3Side(r, 36, 60), f = a3f(lat), N = r.step(0.0105, 0.0135, 0.0005), H = r.step(8, 12, 0.5), T = r.step(14, 40, 1), s = Math.log(2) / (3600 * T), dU = s * N / (0.31 * f) * 1000 * H;
      if (dU < 14 || dU > 55) again();
      return num({ prompt: r.pick(['A young storm', 'A weak disturbance']) + ' near ' + a3Lat(lat) + ' doubles its strength every ' + T + ' hours. Suppose that it grows like the fastest wave of Eady\'s model, at the rate ' + a3Eady + '. The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹, the tropopause is ' + fx(H, 1) + ' km up, and the west wind grows steadily with height. Use ' + a3Om + ' and the size of ' + tex('f') + '. By how much is the wind at the tropopause stronger than at the ground? Answer in m/s to three significant figures.',
        answer: dU, sf: 3, unit: 'm/s', hints: ['A wave that grows as ' + tex('e^{\\sigma t}') + ' doubles when ' + tex('\\sigma t = \\ln 2') + '. Find the rate per second first.', 'Solve the formula for the shear ' + tex('dU/dz') + ', then multiply by the height of the tropopause in meters.'],
        why: tex('\\sigma = \\dfrac{\\ln 2}{' + a3M(3600 * T) + '} = ' + tsg(s, 4)) + ' s⁻¹ and ' + a3F(lat) + '. The shear is ' + tex('\\dfrac{\\sigma N}{0.31f}') + ', and over ' + a3N(1000 * H) + ' m it adds up to ' + tex('\\dfrac{' + tsg(s, 4) + ' \\times ' + fx(N, 4) + ' \\times ' + a3M(1000 * H) + '}{0.31 \\times ' + tsg(f, 4) + '} = ' + tsg(dU, 3)) + ' m/s. A storm that grows faster than its jet allows often has help from the heat of condensation.',
        meta: { kind: kind, py: 'earth.solve(lambda dU: 0.31 * dU / (1000 * earth.deformation_radius(' + N + ', ' + H + ' * 1000, ' + lat + ')) * 3600 * ' + T + ' - math.log(2), 0, 900)' } });
    }
    if (kind === 'fastest wave') {
      const sea = r.int(0, 2) === 0, lat = a3Side(r, sea ? 28 : 34, sea ? 52 : 62), f = a3f(lat), N = sea ? r.step(0.003, 0.006, 0.0005) : r.step(0.01, 0.0135, 0.0005), H = sea ? r.step(500, 1200, 50) : r.step(8000, 12000, 500), Ld = N * H / f / 1000, L = 3.9 * Ld;
      if (L > 6500) again();
      return num({ prompt: (sea ? 'In the upper ' + a3N(H) + ' m of the ocean near ' + a3Lat(lat) + ' the current weakens steadily with depth, and the water there has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹.' : 'Near ' + a3Lat(lat) + ' the west wind grows steadily with height up to the tropopause, ' + fx(H / 1000, 1) + ' km up, and the air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹.') + ' In Eady\'s model the wave that grows fastest is 3.9 deformation radii long, and the deformation radius is ' + tex('NH/f') + ' for a layer of depth ' + tex('H') + '. Use ' + a3Om + ' and the size of ' + tex('f') + '. How long is that wave? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: ['The strength of the ' + (sea ? 'current' : 'wind') + ' sets how fast the wave grows, not how long it is.', 'Find ' + tex('f = 2\\Omega\\sin\\varphi') + ' and the deformation radius first, with the depth in meters.'],
        why: a3F(lat) + ', so ' + tex('NH/f = \\dfrac{' + fx(N, 4) + ' \\times ' + a3M(H) + '}{' + tsg(f, 4) + '} = ' + a3M(Number((1000 * Ld).toPrecision(3)))) + ' m, or ' + a3N(Number(Ld.toPrecision(3))) + ' km, and 3.9 times that is ' + a3N(Number(L.toPrecision(3))) + ' km. ' + (sea ? 'Storms in the sea are far smaller than storms in the air, because ' + tex('NH') + ' is far smaller there.' : 'Waves shorter than about 2.6 deformation radii, here ' + a3N(roundTo(2.62 * Ld / 100, 0) * 100) + ' km, do not grow at all in this model.'),
        meta: { kind: kind, py: '3.9 * earth.deformation_radius(' + N + ', ' + H + ', ' + lat + ')' } });
    }
    if (kind === 'two storm seasons') {
      const lat = r.int(38, 56), f = Number(a3f(lat).toPrecision(3)), two = r.pick([['Winter', 'Summer', [246, 256], [260, 268]], ['Off the east coast of a continent', 'In the middle of a continent in summer', [250, 260], [262, 270]]]);
      const A = [[r.step(9, 14, 0.5), r.step(0.0105, 0.012, 0.0005), r.int(two[2][0], two[2][1])], [r.step(3.5, 6.5, 0.5), r.step(0.0115, 0.013, 0.0005), r.int(two[3][0], two[3][1])]].map(function (x, i) {
        const shear = 9.81 / (f * x[2]) * x[0] / 1e6, rate = a3Rate(f, shear, x[1]);
        return { name: two[i], dT: x[0], N: x[1], T: x[2], shear: 1000 * shear, rate: rate };
      });
      return tb({ prompt: 'The strength of storms follows the contrast of temperature between equator and pole. By the thermal wind relation the west wind grows with height at the rate ' + tex('\\dfrac{dU}{dz} = \\dfrac{g}{fT}\\,\\dfrac{\\Delta T}{\\Delta y}') + ', and the fastest wave of Eady\'s model grows at ' + a3Eady + '. Use ' + a3Grav + ' and ' + tex('f = ' + tsg(f, 3)) + ' s⁻¹; one day is 86,400 s. The table gives the fall of temperature toward the pole over 1,000 km, the mean temperature and ' + tex('N') +
          '. Fill in the growth of the wind with height in m/s per km and the growth rate per day, both to two decimal places.',
        header: ['Case', tex('\\Delta T') + ' over 1,000 km (K)', tex('T') + ' (K)', tex('N') + ' (s⁻¹)', tex('dU/dz') + ' (m/s per km)', 'Growth rate (per day)'],
        rows: A.map(function (a) { return [a.name, fx(a.dT, 1), String(a.T), fx(a.N, 4), a3Cell(a.shear, 2, 0.01), a3Cell(a.rate, 2, 0.01)]; }),
        hints: ['Put the distance of 1,000 km into meters. The shear then comes out in s⁻¹, and 0.001 s⁻¹ is 1 m/s per km.', 'Use the shear in s⁻¹ for the growth rate, and multiply by the seconds in a day.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\dfrac{9.81}{' + tsg(f, 3) + ' \\times ' + a.T + '} \\times \\dfrac{' + fx(a.dT, 1) + '}{1{,}000{,}000} = ' + tsg(a.shear / 1000, 3)) + ' s⁻¹, or ' + fx(a.shear, 2) + ' m/s per km, and ' + tex('0.31 \\times \\dfrac{' + tsg(f, 3) + '}{' + fx(a.N, 4) + '} \\times ' + tsg(a.shear / 1000, 3) + ' \\times 86{,}400 = ' + fx(a.rate, 2)) + ' per day. '; }).join('') +
          'The Coriolis parameter cancels in the second result, so the contrast of temperature and ' + tex('N') + ' decide.',
        meta: { kind: kind, py: '[v for dT, T, N in [' + A.map(function (a) { return '(' + a.dT + ', ' + a.T + ', ' + a.N + ')'; }).join(', ') + '] for v in (9.81 * dT / T / ' + f + ' / 1000, 0.31 * 9.81 * dT * 0.0864 / (N * T))]' } });
    }
    // [shear in m/s per km, N in 1/s, latitude]: the right one first; then the strongest shear, the highest latitude and the least stable air
    const S = [[r.step(3, 3.7, 0.1), r.pick([0.0105, 0.011, 0.0115]), r.int(46, 56)], [r.step(4.1, 4.8, 0.1), r.pick([0.013, 0.0135, 0.014]), r.int(23, 30)], [r.step(1.5, 2.3, 0.1), r.pick([0.012, 0.0125]), r.int(64, 72)], [r.step(1.4, 2, 0.1), r.pick([0.0085, 0.009]), r.int(34, 43)]], q = S.map(function (s) { return a3Rate(a3f(s[2]), s[0] / 1000, s[1]); });
    if (q.slice(1).some(function (x) { return x > 0.85 * q[0]; })) again();
    const text = function (s) { return fx(s[0], 1) + ' m/s per km, ' + tex('N = ' + fx(s[1], 4)) + ' s⁻¹, at ' + a3Lat(s[2]); };
    return mc(r, { prompt: 'Four regions of west wind are described by the growth of the wind with height, by ' + tex('N') + ' and by latitude. In Eady\'s model the fastest wave grows at the rate ' + a3Eady + ', with ' + tex('f = 2\\Omega\\sin\\varphi') + ' and ' + a3Om + '. In which region does a storm grow fastest?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Three things decide together: the shear, the rotation at that latitude, and the stability of the air, which holds growth back.', 'Only the ratio of the rates matters, so compare ' + tex('\\sin\\varphi') + ' times the shear divided by ' + tex('N') + '.'],
      why: 'The rates are ' + q.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 2) + ' per day at ' + a3Lat(S[i][2]); }).join(', ') + '. The strongest shear lies too close to the equator and in more stable air, and neither a high latitude nor a small ' + tex('N') + ' makes up for a weak shear.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A4, physical meteorology: blackbody laws and brightness temperature, Beer's law on slant paths, rain rate and reflectivity
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a4Sigma = tex('\\sigma = 5.67\\times10^{-8}\\ \\mathrm{W\\,m^{-2}K^{-4}}'), a4Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K';
  const a4Flux = function (k) { return 5.67e-8 * Math.pow(k, 4); };
  // a temperature in text with a true minus sign; a whole number with its thousands marked, in text and in math
  const a4C = function (t, d) { return fx(t, d == null ? 1 : d).replace('-', '−') + ' °C'; };
  const a4N = function (x) { return x.toLocaleString('en-US'); };
  const a4M = function (x) { return a4N(x).replace(/,/g, '{,}'); };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a4Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // surfaces seen from above: [words, emissivity over the infrared as a whole, temperature in °C]
  const a4Ground = [
    ['a field of fresh snow', [0.97, 0.99, 0.01], [-28, -2, 0.5]],
    ['a dune of dry sand', [0.89, 0.92, 0.01], [22, 62, 0.5]],
    ['a calm lake', [0.96, 0.98, 0.01], [3, 26, 0.5]],
    ['a wet meadow', [0.96, 0.98, 0.01], [5, 24, 0.5]],
    ['an asphalt road', [0.93, 0.95, 0.01], [10, 58, 0.5]],
    ['a plowed field of dry soil', [0.91, 0.94, 0.01], [6, 44, 0.5]]
  ];
  // what an aircraft looks down on: [words, brightness temperature in °C, what the result says]
  const a4Views = [
    ['the top of a tall thunderstorm', [-72, -46, 0.1], 'A thick cloud is nearly a blackbody, so the top itself is about this cold: it stands many kilometers up.'],
    ['a deck of low cloud over the sea', [-3, 13, 0.1], 'Low cloud is nearly as warm as the sea under it, which makes the two hard to tell apart in an infrared picture.'],
    ['thick sea ice in the polar night', [-38, -14, 0.1], 'The water under the ice is near −2 °C: the ice keeps most of its heat from the sky.'],
    ['a sandy desert before sunrise', [1, 19, 0.1], 'Dry sand is not quite a blackbody, so the ground itself is a few degrees warmer than this.']
  ];
  // a warm and a cold body: [name in a table, words, lowest and highest temperature in °C]
  const a4Pairs = [
    [['Desert ground at noon', 'desert ground at noon', 38, 58], ['Top of a thundercloud', 'the top of a thundercloud', -66, -44]],
    [['Tropical sea', 'a tropical sea', 25, 30], ['Antarctic snow in winter', 'Antarctic snow in winter', -70, -46]],
    [['Street in the summer sun', 'a street in the summer sun', 36, 56], ['Thick ice cloud', 'a thick ice cloud', -58, -34]],
    [['Hot spring', 'a hot spring', 52, 78], ['Snow around it', 'the snow around it', -26, -6]]
  ];
  G['A4-01'] = function (r) {
    const kind = r.pick(['flux', 'brightness temperature', 'real temperature', 'two bodies', 'how many times']);
    if (kind === 'flux') {
      const s = r.pick(a4Ground), e = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), k = t + 273.15, f = e * a4Flux(k);
      return num({ prompt: 'The surface of ' + s[0] + ' is at ' + a4C(t) + ' and has an emissivity of ' + fx(e, 2) + ' in the infrared. Use ' + a4Sigma + ' and ' + a4Zero + '. How much infrared radiation does each square meter of it give off? Answer in W/m² to three significant figures.',
        answer: f, sf: 3, unit: 'W/m²', hints: ['The emissivity is the share of a blackbody\'s radiation that a real surface at the same temperature gives off.', tex('F = \\varepsilon\\sigma T^4') + ', with the temperature in kelvins.'],
        why: tex('F = ' + fx(e, 2) + ' \\times 5.67\\times10^{-8} \\times ' + fx(k, 2) + '^4 = ' + tsg(f, 3)) + ' W/m². ' + (e > 0.945 ? 'With the temperature left in °C the sum would come to less than 1 W/m².' : 'A blackbody at the same temperature would give off ' + fx(f / e - f, 0) + ' W/m² more.'),
        meta: { kind: kind, py: e + ' * earth.blackbody_flux(' + t + ' + 273.15)' } });
    }
    if (kind === 'brightness temperature') {
      const s = r.pick(a4Views), f = roundTo(a4Flux(r.step.apply(null, s[1]) + 273.15), 1), k = Math.pow(f / 5.67e-8, 0.25), t = k - 273.15;
      if (Math.abs(t) < 0.5) again();
      return num({ prompt: 'An aircraft flies just above ' + s[0] + '. Its radiometer looks straight down, takes in the whole infrared spectrum and measures a flux of ' + fx(f, 1) + ' W/m². The brightness temperature is the temperature of a blackbody that would give off the same flux. Use ' + a4Sigma + ' and ' + a4Zero +
          '. What brightness temperature does the instrument report? Answer in °C to one decimal place, with a minus sign if it is below zero.',
        answer: t, dp: 1, unit: '°C', hints: ['The flux is known this time. Which temperature gives it?', tex('T_\\mathrm{b} = (F/\\sigma)^{1/4}') + ' in kelvins. A fourth root is a square root taken twice.'],
        why: tex('T_\\mathrm{b} = \\left(\\dfrac{' + fx(f, 1) + '}{5.67\\times10^{-8}}\\right)^{1/4} = (' + tsg(f / 5.67e-8, 4) + ')^{1/4} = ' + fx(k, 2)) + ' K, or ' + a4C(t) + '. ' + s[2],
        meta: { kind: kind, py: 'earth.blackbody_temperature(' + f + ') - 273.15' } });
    }
    if (kind === 'real temperature') {
      const s = r.pick(a4Ground), e = r.step.apply(null, s[1]), tb0 = roundTo(Math.pow(e, 0.25) * (r.step.apply(null, s[2]) + 273.15) - 273.15, 1), k = (tb0 + 273.15) / Math.pow(e, 0.25), t = k - 273.15;
      if (Math.abs(t) < 0.5 || Math.abs(tb0) < 0.5) again();
      return num({ prompt: 'A radiometer that takes in the whole infrared spectrum looks down at the surface of ' + s[0] + ' and reports a brightness temperature of ' + a4C(tb0) + '. That is the temperature of a blackbody that would give off the same flux, but this surface has an emissivity of ' + fx(e, 2) +
          '. Neglect the radiation from the sky that it reflects. Use ' + a4Sigma + ' and ' + a4Zero + '. What is the real temperature of the surface? Answer in °C to one decimal place' + (t < 3 ? ', with a minus sign if it is below zero.' : '.'),
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['The surface gives off less than a blackbody would at its temperature. Is it warmer or colder than the instrument says?', 'The two descriptions give the same flux: ' + tex('\\varepsilon\\sigma T^4 = \\sigma T_\\mathrm{b}^4') + ', with temperatures in kelvins.'],
        why: tex('T = \\dfrac{T_\\mathrm{b}}{\\varepsilon^{1/4}} = \\dfrac{' + fx(tb0 + 273.15, 2) + '}{' + fx(e, 2) + '^{1/4}} = \\dfrac{' + fx(tb0 + 273.15, 2) + '}{' + fx(Math.pow(e, 0.25), 4) + '} = ' + fx(k, 2)) + ' K, or ' + a4C(t) + '. The constant ' + tex('\\sigma') + ' drops out. Read as a thermometer, the instrument would be ' + fx(roundTo(t, 1) - tb0, 1) + ' °C too low.',
        meta: { kind: kind, py: 'earth.blackbody_temperature(earth.blackbody_flux(' + tb0 + ' + 273.15) / ' + e + ') - 273.15' } });
    }
    const p = r.pick(a4Pairs), warm = r.step(p[0][2], p[0][3], 1), cold = r.step(p[1][2], p[1][3], 1);
    if (kind === 'two bodies') {
      // one body is known by its temperature, the other by the peak of its spectrum
      const known = r.int(0, 1), T = known === 0 ? roundTo(warm + 273.15 + r.step(-0.8, 0.8, 0.1), 1) : roundTo(cold + 273.15 + r.step(-0.8, 0.8, 0.1), 1), lam = roundTo(2898 / ((known === 0 ? cold : warm) + 273.15), 2), T2 = 2898 / lam;
      const a = [p[known][0], fx(T, 1), a4Cell(2898 / T, 2), a4Cell(a4Flux(T), 0)], b = [p[1 - known][0], a4Cell(T2, 1), fx(lam, 2), a4Cell(a4Flux(T2), 0, a4Flux(roundTo(T2, 1)))];
      return tb({ prompt: 'Treat both of these as blackbodies. The spectrum of a blackbody is strongest at ' + tex('\\lambda_\\mathrm{max} = 2898/T') + ' micrometers, and its flux is ' + tex('\\sigma T^4') + ', with ' + a4Sigma + ' and ' + tex('T') +
          ' in kelvins. One of the two is known by its temperature and the other by its spectrum. Fill in the wavelength in micrometers to two decimal places, the temperature in kelvins to one decimal place, and the fluxes in W/m² to the nearest whole number.',
        header: ['Blackbody', 'Temperature (K)', 'Peak wavelength (μm)', 'Flux (W/m²)'], rows: known === 0 ? [a, b] : [b, a],
        hints: ['Wien\'s law works both ways: temperature times peak wavelength is always 2898 when they are in kelvins and micrometers.', 'Find the missing temperature before you look for its flux.'],
        why: p[known][0] + ': ' + tex('2898/' + fx(T, 1) + ' = ' + fx(2898 / T, 2)) + ' μm and ' + tex('5.67\\times10^{-8} \\times ' + fx(T, 1) + '^4 = ' + fx(a4Flux(T), 0)) + ' W/m². ' + p[1 - known][0] + ': ' + tex('2898/' + fx(lam, 2) + ' = ' + fx(T2, 1)) + ' K and ' +
          tex('5.67\\times10^{-8} \\times ' + fx(T2, 1) + '^4 = ' + fx(a4Flux(T2), 0)) + ' W/m². The colder body gives off less, and its spectrum peaks at a longer wavelength.',
        meta: { kind: kind, py: known === 0 ? '[2898 / ' + T + ', earth.blackbody_flux(' + T + '), 2898 / ' + lam + ', earth.blackbody_flux(2898 / ' + lam + ')]' : '[2898 / ' + lam + ', earth.blackbody_flux(2898 / ' + lam + '), 2898 / ' + T + ', earth.blackbody_flux(' + T + ')]' } });
    }
    // the right ratio; then the first power, four times the ratio instead of its fourth power, and the square
    const q = (warm + 273.15) / (cold + 273.15), right = Math.pow(q, 4), wrong = [q, 4 * q, q * q], say = function (x) { return 'About ' + fx(x, 1) + ' times'; };
    if (!spread(wrong.concat([right]), 0.1)) again();
    return mc(r, { prompt: 'Treat ' + p[0][1] + ', at ' + a4C(warm, 0) + ', and ' + p[1][1] + ', at ' + a4C(cold, 0) + ', as blackbodies, and use ' + a4Zero + '. About how many times as much radiation does a square meter of the warm one give off as a square meter of the cold one?',
      right: say(right), wrong: wrong.map(say),
      hints: ['A ratio of temperatures means something only in kelvins.', 'The flux grows with the fourth power of the temperature, and the constant is the same for both.'],
      why: tex('\\left(\\dfrac{' + fx(warm + 273.15, 2) + '}{' + fx(cold + 273.15, 2) + '}\\right)^4 = ' + fx(q, 3) + '^4 = ' + fx(right, 1)) + '. The temperatures themselves differ by a factor of only ' + fx(q, 1) + '; the fourth power widens the gap.',
      meta: { kind: kind } });
  };

  // skies for sunlight taken as a whole: [words, vertical optical depth]
  const a4Skies = [
    ['On a clear day in the mountains', [0.18, 0.28, 0.01]],
    ['On a hazy summer day', [0.4, 0.8, 0.01]],
    ['Under a veil of thin cirrus', [0.45, 0.95, 0.01]],
    ['On a day when smoke from distant fires fills the sky', [0.8, 1.4, 0.01]]
  ];
  // where a Sun photometer stands: [words, vertical optical depth at 0.50 micrometers]
  const a4Sites = [['on the deck of a ship far from land', [0.19, 0.3, 0.01]], ['on a rooftop in a large city', [0.35, 0.9, 0.01]], ['at the edge of a dusty desert', [0.4, 1.1, 0.01]], ['at a mountain hut', [0.12, 0.2, 0.01]]];
  // layers from the top of the air down: [name, vertical optical depth]
  const a4Layers = [['Volcanic haze in the stratosphere', [0.06, 0.2, 0.01]], ['Thin cirrus', [0.15, 0.6, 0.01]], ['Smoke a few kilometers up', [0.25, 0.9, 0.01]], ['Haze near the ground', [0.15, 0.7, 0.01]]];
  G['A4-02'] = function (r) {
    const kind = r.pick(['direct beam', 'optical depth', 'lowest Sun', 'two layers', 'longer path']);
    if (kind === 'direct beam') {
      const s = r.pick(a4Skies), tau = r.step.apply(null, s[1]), el = r.int(17, 72), m = 1 / Math.cos(E().rad(90 - el)), I = 1361 * Math.exp(-tau * m);
      if (tau * m > 2.6 || m < 1.1) again();
      return num({ prompt: s[0] + ', the air has a vertical optical depth of ' + fx(tau, 2) + ' for sunlight taken as a whole. The Sun stands ' + el + '° above the horizon, and its beam carries 1,361 W/m² before it meets the atmosphere. How much does the direct beam bring to a surface at the ground that faces the Sun? Answer in W/m² to three significant figures.',
        answer: I, sf: 3, unit: 'W/m²', hints: ['A slanting beam meets more air than a vertical one, and the law counts angles from the vertical.', tex('I = I_0\\,e^{-\\tau/\\cos\\theta}') + ', with ' + tex('\\theta') + ' the zenith angle. Keep four figures of ' + tex('\\tau/\\cos\\theta') + '.'],
        why: 'The zenith angle is ' + tex('90^\\circ - ' + el + '^\\circ = ' + (90 - el) + '^\\circ') + ', so ' + tex('I = 1361\\,e^{-' + fx(tau, 2) + '/\\cos ' + (90 - el) + '^\\circ} = 1361\\,e^{-' + fx(tau * m, 3) + '} = ' + tsg(I, 3)) + ' W/m². From straight overhead ' + fx(100 * Math.exp(-tau), 0) + '% of the beam would get through; along the slant only ' + fx(100 * I / 1361, 0) + '% does.',
        meta: { kind: kind, py: '1361 * earth.transmission(' + tau + ', 90 - ' + el + ')' } });
    }
    if (kind === 'optical depth') {
      const s = r.pick(a4Sites), th = r.int(18, 68), m = 1 / Math.cos(E().rad(th)), V0 = r.step(620, 980, 5), V = Math.round(V0 * Math.exp(-r.step.apply(null, s[1]) * m)), tau = Math.log(V0 / V) / m;
      if (V < 100) again();
      return num({ prompt: 'A Sun photometer stands ' + s[0] + ' and measures the direct beam at a wavelength of 0.50 μm. Above the atmosphere its signal would be ' + V0 + ' mV. With the Sun ' + th + '° from the vertical it reads ' + V + ' mV. What is the vertical optical depth of the air at this wavelength? Answer to three significant figures.',
        answer: tau, sf: 3, unit: '', hints: ['The two signals tell how much the beam lost on its slanting way. The question is about the way straight down.', tex('\\tau = \\cos\\theta\\,\\ln(I_0/I)') + ', with the natural logarithm.'],
        why: tex('\\tau = \\cos ' + th + '^\\circ \\times \\ln\\dfrac{' + V0 + '}{' + V + '} = ' + fx(1 / m, 4) + ' \\times ' + fx(tau * m, 4) + ' = ' + tsg(tau, 3)) + '. Without the cosine the result would be ' + sg(tau * m, 3) + ', the depth along the beam, which changes through the day as the Sun moves.',
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + V0 + ' * earth.transmission(t, ' + th + ') - ' + V + ', 0, 5)' } });
    }
    if (kind === 'lowest Sun') {
      const s = r.pick(a4Skies), tau = r.step.apply(null, s[1]), pass = r.pick([20, 25, 30, 40, 50, 60, 70]), L = Math.log(100 / pass), el = E().deg(Math.asin(Math.min(1, tau / L)));
      if (el < 14 || el > 64) again();
      return num({ prompt: s[0] + ', the air has a vertical optical depth of ' + fx(tau, 2) + ' for sunlight taken as a whole. How high above the horizon must the Sun stand for ' + pass + '% of its direct beam to reach the ground? Answer in degrees to one decimal place.',
        answer: el, dp: 1, tol: 0.1, unit: 'degrees', hints: ['Find the optical depth along the beam that lets this share through. How many times the vertical one is it?', tex('\\cos\\theta = \\dfrac{\\tau}{\\ln(I_0/I)}') + ', with ' + tex('\\theta') + ' measured from the vertical and not from the horizon.'],
        why: 'The beam may meet an optical depth of ' + tex('\\ln(100/' + pass + ') = ' + fx(L, 4)) + '. So ' + tex('\\cos\\theta = ' + fx(tau, 2) + '/' + fx(L, 4) + ' = ' + fx(tau / L, 4)) + ' and ' + tex('\\theta = ' + fx(90 - el, 1) + '^\\circ') + ', which puts the Sun ' + fx(el, 1) + '° above the horizon. When it is lower than that, its beam crosses more air and less gets through.',
        meta: { kind: kind, py: 'earth.solve(lambda e: earth.transmission(' + tau + ', 90 - e) - ' + pass / 100 + ', 1, 89.9)' } });
    }
    if (kind === 'two layers') {
      const i = r.int(0, 2), j = r.int(i + 1, 3), A = [a4Layers[i], a4Layers[j]], t = A.map(function (a) { return r.step.apply(null, a[1]); }), th = r.int(22, 66), m = 1 / Math.cos(E().rad(th)), all = (t[0] + t[1]) * m;
      if (all > 3) again();
      const s = t.map(function (x) { return x * m; }), p = s.map(function (x) { return 100 * Math.exp(-x); }), P = 100 * Math.exp(-all);
      const total = ['Both together', fx(t[0] + t[1], 2), a4Cell(all, 3, roundTo(s[0], 3) + roundTo(s[1], 3)), a4Cell(P, 1, 100 * Math.exp(-roundTo(all, 3)))];
      if (fx(roundTo(p[0], 1) * roundTo(p[1], 1) / 100, 1) !== fx(P, 1)) again();
      return tb({ prompt: 'Sunlight comes down through two layers, with the Sun ' + th + '° from the vertical. The table gives their vertical optical depths. Fill in the optical depths along the beam to three decimal places, and the share of the beam that passes, in percent to one decimal place.',
        header: ['Layer', 'Vertical optical depth', 'Optical depth along the beam', 'Share that passes (%)'],
        rows: A.map(function (a, k) { return [a[0], fx(t[k], 2), a4Cell(s[k], 3), a4Cell(p[k], 1, 100 * Math.exp(-roundTo(s[k], 3)))]; }).concat([total]),
        hints: ['The slanting path through a flat layer is ' + tex('1/\\cos\\theta') + ' times as long as the vertical one.', 'The share that passes is ' + tex('e^{-\\tau/\\cos\\theta}') + '. For both layers use the sum of their depths.'],
        why: tex('1/\\cos ' + th + '^\\circ = ' + fx(m, 4)) + '. The depths along the beam are ' + fx(s[0], 3) + ' and ' + fx(s[1], 3) + ', and ' + tex('e^{-' + fx(s[0], 3) + '} = ' + fx(p[0] / 100, 3)) + ', ' + tex('e^{-' + fx(s[1], 3) + '} = ' + fx(p[1] / 100, 3)) + ' and ' + tex('e^{-' + fx(all, 3) + '} = ' + fx(P / 100, 3)) +
          '. Optical depths add, while the shares multiply: ' + tex(fx(p[0] / 100, 3) + ' \\times ' + fx(p[1] / 100, 3) + ' = ' + fx(P / 100, 3)) + '.',
        meta: { kind: kind, py: '[' + [t[0], t[1], roundTo(t[0] + t[1], 2)].map(function (x) { return '-math.log(earth.transmission(' + x + ', ' + th + ')), 100 * earth.transmission(' + x + ', ' + th + ')'; }).join(', ') + ']' } });
    }
    // the right share; then the cosine used the wrong way round, the beam cut by the cosine, and the loss scaled instead of the depth
    const star = r.int(0, 1) === 1, th = r.int(44, 72), c = Math.cos(E().rad(th)), over = r.step(52, 84, 1), x = over / 100, right = 100 * Math.pow(x, 1 / c), wrong = [100 * Math.pow(x, c), over * c, 100 * (1 - (1 - x) / c)];
    const all = wrong.concat([right]).map(function (v) { return Math.round(v); });
    if (all.some(function (v) { return v < 4; }) || !spread(all, 0.1)) again();
    return mc(r, { prompt: (star ? 'On a clear night ' + over + '% of the light of a star straight overhead gets through the air above an observatory. What share of the light of a star ' + th + '° from the vertical gets through the same air?'
        : 'When the Sun stands straight overhead, ' + over + '% of its direct beam gets through the air above a tropical island. What share gets through when the Sun is ' + th + '° from the vertical and the air is the same?'),
      right: 'About ' + all[3] + '%', wrong: all.slice(0, 3).map(function (v) { return 'About ' + v + '%'; }),
      hints: ['Every stretch of path takes the same share of what is left when the light reaches it.', 'The path is ' + tex('1/\\cos\\theta') + ' times as long, so the optical depth is that many times as great.'],
      why: 'The path is ' + tex('1/\\cos ' + th + '^\\circ = ' + fx(1 / c, 2)) + ' times as long, and ' + tex(fx(x, 2) + '^{' + fx(1 / c, 2) + '} = ' + fx(right / 100, 2)) + '. Making the loss of ' + (100 - over) + '% that many times as great would give ' + all[2] + '%, but the far part of the path has less light to take from.',
      meta: { kind: kind } });
  };

  // the two relations of the lesson, printed in every prompt that needs them
  const a4Rain = 'Radars report ' + tex('10\\log_{10} Z') + ' in dBZ, with the reflectivity factor ' + tex('Z') + ' in mm⁶/m³. For rain use ' + tex('Z = 200R^{1.6}') + ', with ' + tex('R') + ' in mm/h.';
  const a4Rate = function (dbz) { return Math.pow(Math.pow(10, dbz / 10) / 200, 1 / 1.6); };
  G['A4-10'] = function (r) {
    const kind = r.pick(['rain rate', 'reflectivity', 'drops', 'passing storm', 'stronger echo']);
    if (kind === 'rain rate') {
      const s = r.pick([['Steady rain ahead of a warm front gives', [22, 35, 0.5]], ['A summer shower gives', [35, 46, 0.5]], ['A cloudburst over a tropical coast gives', [45, 52, 0.5]], ['Drizzle from a low cloud gives', [8, 17, 0.5]]]), z = r.step.apply(null, s[1]), Z = Math.pow(10, z / 10), R = a4Rate(z);
      return num({ prompt: s[0] + ' a radar echo of ' + fx(z, 1) + ' dBZ. ' + a4Rain + ' How hard is it raining? Answer in mm/h to three significant figures.',
        answer: R, sf: 3, unit: 'mm/h', hints: ['Undo the logarithm first, then the power.', tex('Z = 10^{\\mathrm{dBZ}/10}') + ' and ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: tex('Z = 10^{' + fx(z / 10, 2) + '} = ' + tsg(Z, 4)) + ' and ' + tex('R = \\left(\\dfrac{' + tsg(Z, 4) + '}{200}\\right)^{1/1.6} = ' + tsg(R, 3)) + ' mm/h. An echo 10 dBZ stronger would mean 4.2 times as much rain, not 10 times.',
        meta: { kind: kind, py: 'earth.rain_rate(' + z + ')' } });
    }
    if (kind === 'reflectivity') {
      const s = r.pick([['A gauge at a farm records steady rain at ', [1.2, 9.5, 0.1]], ['A gauge in a city park records a downpour at ', [18, 62, 0.5]], ['A gauge on a small island records a passing shower at ', [6, 24, 0.2]]]), R = r.step.apply(null, s[1]), Z = 200 * Math.pow(R, 1.6), z = 10 * Math.log10(Z);
      return num({ prompt: s[0] + fx(R, 1) + ' mm/h. ' + a4Rain + ' What reflectivity should a radar show in the rain above the gauge? Answer in dBZ to one decimal place.',
        answer: z, dp: 1, unit: 'dBZ', hints: ['Find the reflectivity factor of this rain before you think of decibels.', 'Raise the rain rate to the power 1.6, multiply by 200, then take ten times the logarithm to base 10.'],
        why: tex('Z = 200 \\times ' + fx(R, 1) + '^{1.6} = ' + tsg(Z, 4)) + ' mm⁶/m³, and ' + tex('10\\log_{10} Z = ' + fx(z, 1)) + ' dBZ. Rain twice as hard would show only 4.8 dBZ more.',
        meta: { kind: kind, py: 'earth.reflectivity_dbz(' + R + ')' } });
    }
    if (kind === 'drops') {
      // counts follow a Marshall and Palmer spectrum, in classes one millimeter wide
      const lam = 4.1 * Math.pow(r.step(4, 40, 1), -0.21), n = [1, 2, 3, 4].map(function (d) { return Number((8000 * Math.exp(-lam * d) * r.step(0.8, 1.2, 0.05)).toPrecision(2)); }).map(Math.round), D = n[3] >= 2 ? [1, 2, 3, 4] : [1, 2, 3];
      if (n[2] < 2 || n[3] === 1) again();
      const part = D.map(function (d, i) { return n[i] * Math.pow(d, 6); }), Z = E().sum(part), R = Math.pow(Z / 200, 1 / 1.6), big = D.length, list = D.map(function (d, i) { return (i === big - 1 ? 'and ' : '') + a4N(n[i]) + ' drops ' + d + ' mm across'; }).join(', ');
      return num({ prompt: 'An instrument that counts and sizes raindrops finds, in each cubic meter of air, ' + list + '. The reflectivity factor ' + tex('Z') + ' is the sum, over all the drops in a cubic meter, of the sixth power of the diameter in millimeters. For rain use ' + tex('Z = 200R^{1.6}') + ', with ' + tex('R') +
          ' in mm/h. What rain rate would a radar make of these drops? Answer in mm/h to three significant figures.',
        answer: R, sf: 3, unit: 'mm/h', hints: ['Work out what each size adds to the sum before you turn to the rain.', 'A drop 2 mm across adds ' + tex('2^6 = 64') + ' mm⁶ and one 3 mm across ' + tex('3^6 = 729') + ' mm⁶. Then ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: tex('Z = ' + D.map(function (d, i) { return a4M(n[i]) + ' \\times ' + a4M(Math.pow(d, 6)); }).join(' + ') + ' = ' + a4M(Z)) + ' mm⁶/m³, and ' + tex('R = \\left(\\dfrac{' + a4M(Z) + '}{200}\\right)^{1/1.6} = ' + tsg(R, 3)) + ' mm/h. The ' + a4N(n[big - 1]) + ' largest drops send back ' + fx(100 * part[big - 1] / Z, 0) + '% of the echo and the ' + a4N(n[0]) + ' smallest ' + fx(100 * part[0] / Z, 0) + '%.',
        meta: { kind: kind, py: 'earth.rain_rate(10 * math.log10(sum(n * d ** 6 for n, d in [' + D.map(function (d, i) { return '(' + n[i] + ', ' + d + ')'; }).join(', ') + '])))' } });
    }
    if (kind === 'passing storm') {
      const s = r.pick([
        ['A squall line passes over a small town.', ['Leading edge', [33, 41], [5, 12]], ['Heavy core', [46, 51], [8, 20]], ['Trailing rain', [25, 32], [50, 130]]],
        ['A winter storm passes over a valley. The air is above freezing all the way down.', ['Rain ahead of the warm front', [24, 31], [120, 260]], ['Showers in the warm air', [34, 42], [12, 35]], ['Band along the cold front', [42, 48], [8, 20]]]
      ]);
      const A = s.slice(1).map(function (q) { const z = r.int(q[1][0], q[1][1]), t = r.int(q[2][0], q[2][1]), R = a4Rate(z), d = roundTo(R, 1) * t / 60; return { name: q[0], z: z, t: t, R: R, d: d, off: Math.abs(roundTo(d, 1) - roundTo(R * t / 60, 1)) }; });
      const sum = E().sum(A.map(function (a) { return a.d; })), top = A.reduce(function (a, b) { return b.d > a.d ? b : a; }), time = E().sum(A.map(function (a) { return a.t; }));
      if (A.some(function (a) { return a.d < 0.95 || a.off > 0.11; })) again();
      return tb({ prompt: s[0] + ' ' + a4Rain + ' Fill in the rain rate of each part in mm/h to one decimal place. Then use these rounded rates to find the depth of rain that each part leaves, in millimeters to one decimal place.',
        header: ['Part of the storm', 'Reflectivity (dBZ)', 'Lasts (minutes)', 'Rain rate (mm/h)', 'Rain (mm)'],
        rows: A.map(function (a) { return [a.name, String(a.z), String(a.t), a4Cell(a.R, 1), Object.assign(a4Cell(a.d, 1), a.off > 0.05 ? { tol: 0.1 } : {})]; }),
        hints: ['Turn each reflectivity into a rain rate first: ' + tex('R = (10^{\\mathrm{dBZ}/10}/200)^{1/1.6}') + '.', 'A rate in millimeters per hour, times the minutes over 60, is a depth.'],
        why: A.map(function (a) { return a.name + ': ' + tex('(10^{' + fx(a.z / 10, 1) + '}/200)^{1/1.6} = ' + fx(a.R, 1)) + ' mm/h, and ' + tex(fx(a.R, 1) + ' \\times ' + a.t + '/60 = ' + fx(a.d, 1)) + ' mm. '; }).join('') +
          'The part that brings the most rain lasts ' + top.t + ' of the ' + time + ' minutes and brings ' + fx(100 * top.d / sum, 0) + '% of it.',
        meta: { kind: kind, py: '[v for z, t in [' + A.map(function (a) { return '(' + a.z + ', ' + a.t + ')'; }).join(', ') + '] for v in (earth.rain_rate(z), round(earth.rain_rate(z), 1) * t / 60)]' } });
    }
    // the right factor; then the factor of Z itself, the exponent used the wrong way round, and the ratio of the two numbers in dBZ
    const z1 = r.int(20, 42), dz = r.pick([5, 6, 7, 8, 9, 10, 11, 12, 13, 14]), z2 = z1 + dz, down = r.int(0, 1) === 1, right = Math.pow(10, dz / 16), wrong = [Math.pow(10, dz / 10), Math.pow(10, 0.16 * dz), z2 / z1];
    if (z2 > 52 || !spread(wrong.concat([right]), 0.15)) again();
    const say = function (x) { return 'About ' + (x < 9.95 ? fx(x, 1) : a4N(Number(x.toPrecision(2)))) + ' times'; };
    return mc(r, { prompt: (down ? 'As a shower dies, its echo weakens from ' + z2 + ' to ' + z1 + ' dBZ. ' : 'In a few minutes the echo of a growing shower strengthens from ' + z1 + ' to ' + z2 + ' dBZ. ') + a4Rain + (down ? ' About how many times as hard did it rain at first as it does at the end?' : ' About how many times as hard does it rain at the end as at first?'),
      right: say(right), wrong: wrong.map(say),
      hints: ['A difference in decibels stands for a ratio of the reflectivity factors, whatever their size.', 'The ratio of the factors is ' + tex('10^{\\Delta/10}') + ', with ' + tex('\\Delta') + ' the difference in dBZ. The rain rate follows ' + tex('Z^{1/1.6}') + '.'],
      why: tex('Z') + ' changes by a factor of ' + tex('10^{' + fx(dz / 10, 1) + '} = ' + tsg(wrong[0], 2)) + ', and the rain rate by ' + tex('10^{' + fx(dz / 10, 1) + '/1.6} = ' + fx(right, 1)) + '. The echo depends on the sixth power of the diameter of the drops, so it grows faster than the rain does.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A5, synoptic meteorology: precipitable water and vapor transport from a short table, and scores for forecasts
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a5Const = tex('g = 9.81\\ \\mathrm{m/s^2}') + '. One hectopascal is 100 Pa, and 1 kg of water on a square meter is 1 mm deep.';
  // a small table inside a prompt: rows of cells, on lines of their own
  const a5Grid = function (rows) { return '\n\n' + rows.map(function (c) { return '| ' + c.join(' | ') + ' |'; }).join('\n') + '\n\n'; };
  // a blank of a worksheet; a draw whose value stands on the edge between two roundings is thrown away
  const a5Cell = function (v, dp) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };
  // specific humidity falls off roughly as a power of the pressure: a value for pressure p with some scatter, in g/kg to one decimal place
  const a5Q = function (r, q0, n, p) { return roundTo(q0 * Math.pow(p / 1000, n) * r.step(0.93, 1.07, 0.01), 1); };

  // where a balloon goes up: [words, specific humidity near 1000 hPa in g/kg]
  const a5Columns = [
    ['A balloon sent up from a tropical island in the wet season', [15.5, 18.5, 0.1]],
    ['A balloon sent up on a sticky summer evening', [11.5, 15, 0.1]],
    ['A balloon sent up near a west coast on a mild winter day', [6, 9, 0.1]],
    ['A balloon sent up in an outbreak of cold, dry air', [1.8, 3.4, 0.1]]
  ];
  G['A5-07'] = function (r) {
    const kind = r.pick(['precipitable water', 'dead sensor', 'speed of the vapor', 'transport by layers', 'busiest layer']);
    if (kind === 'precipitable water') {
      const s = r.pick(a5Columns), P = r.pick([[1000, 850, 700, 500], [1000, 900, 700, 500], [1000, 850, 600, 400]]), n = r.step(2.3, 3.4, 0.1), q0 = r.step.apply(null, s[1]);
      const q = P.map(function (p, i) { return i === 0 ? q0 : a5Q(r, q0, n, p); }), W = E().sum([0, 1, 2].map(function (i) { return (q[i] + q[i + 1]) / 2 * (P[i] - P[i + 1]); })) / 98.1;
      if (q.some(function (x, i) { return i > 0 && x > q[i - 1] - 0.2; }) || q[3] < 0.1 || W < 2) again();
      return num({ prompt: s[0] + ' measures these specific humidities:' + a5Grid([['Pressure (hPa)'].concat(P), ['Specific humidity (g/kg)'].concat(q.map(function (x) { return fx(x, 1); }))]) +
          'Take the mean of each layer as the average of the values at its two levels, neglect the vapor above ' + P[3] + ' hPa, and use ' + a5Const + ' How much precipitable water does the column hold? Answer in millimeters to one decimal place.',
        answer: W, dp: 1, unit: 'mm', hints: ['Each layer weighs ' + tex('\\Delta p/g') + ' on every square meter. What share of that weight is vapor?', tex('W = \\dfrac{1}{g}\\sum \\bar{q}\\,\\Delta p') + ', with the humidity in kg/kg and the pressure in pascals.'],
        why: tex('\\dfrac{100}{1000 \\times 9.81}(' + [0, 1, 2].map(function (i) { return fx((q[i] + q[i + 1]) / 2, 2) + ' \\times ' + (P[i] - P[i + 1]); }).join(' + ') + ') = ' + fx(W, 1)) + ' mm. The factors 100 and 1000 turn hectopascals into pascals and grams into kilograms. ' +
          (W >= 25 ? 'A storm that leaves more rain than this must draw in vapor from the air around it.' : 'Even if every bit of this vapor fell, it would make no more than ' + (W < 10 ? 'a light' : 'a moderate') + ' rain.'),
        meta: { kind: kind, py: '(' + q[0] + ' * (' + P[0] + ' - ' + P[1] + ') + ' + q[1] + ' * (' + P[0] + ' - ' + P[2] + ') + ' + q[2] + ' * (' + P[1] + ' - ' + P[3] + ') + ' + q[3] + ' * (' + P[2] + ' - ' + P[3] + ')) / 2 / 98.1' } });
    }
    if (kind === 'dead sensor') {
      const top = r.pick([[700, 400], [700, 300], [600, 300], [500, 300]]), low = r.step(9, 44, 0.1), up = roundTo(low * ({ 700: 0.3, 600: 0.18, 500: 0.09 })[top[0]] * r.step(0.7, 1.3, 0.05), 1), dp = top[0] - top[1], q = up * 98.1 / dp, one = 98.1 / dp;
      if (up < 1.5) again();
      return num({ prompt: r.pick(['The humidity sensor of a balloon ices up at ', 'The humidity sensor of a balloon goes dead at ']) + top[0] + ' hPa. Below that height the sounding adds up to ' + fx(low, 1) + ' mm of precipitable water. A GPS receiver at the launch site senses the vapor of the whole column and gives ' + fx(low + up, 1) + ' mm. Suppose that the rest of the vapor lies between ' + top[0] + ' and ' + top[1] +
          ' hPa, and use ' + a5Const + ' What is the mean specific humidity of that layer? Answer in g/kg to two decimal places.',
        answer: q, dp: 2, tol: 0.01, unit: 'g/kg', hints: ['The two values differ by the water in the layer that the sensor missed.', 'Turn the relation for one layer round: ' + tex('\\bar{q} = g\\,\\Delta W/\\Delta p') + ', with the water in kg/m² and the pressure in pascals.'],
        why: 'The layer holds ' + tex(fx(low + up, 1) + ' - ' + fx(low, 1) + ' = ' + fx(up, 1)) + ' mm, so ' + tex('\\bar{q} = \\dfrac{9.81 \\times ' + fx(up, 1) + '}{' + a5M(100 * dp) + '} = ' + fx(q / 1000, 5)) + ' kg/kg, or ' + fx(q, 2) + ' g/kg. An error of 1 mm in the value for the whole column would change this by ' + fx(one, 2) + ' g/kg.',
        meta: { kind: kind, py: 'earth.solve(lambda q: q / 1000 * ' + dp + ' * 100 / 9.81 - (' + roundTo(low + up, 1) + ' - ' + low + '), 0, 50)' } });
    }
    if (kind === 'speed of the vapor') {
      const s = r.pick([['A long, narrow stream of moist air crosses a mountainous coast. A sounding in the middle of it gives ', [24, 46]], ['Humid air flows north across a plain on a spring night. A sounding in the middle of the stream gives ', [26, 44]], ['Moist air flows out of the tropics ahead of a cold front. A sounding in the middle of the stream gives ', [30, 55]]]);
      const W = r.int(s[1][0], s[1][1]), T = roundTo(W * r.step(9, 27, 0.1), -1), v = T / W;
      return num({ prompt: s[0] + W + ' mm of precipitable water and an integrated vapor transport of ' + a5N(T) + ' kg/(m s). One millimeter of precipitable water is 1 kg on each square meter. How fast does the vapor travel, on average over the column? Answer in m/s to one decimal place.',
        answer: v, dp: 1, unit: 'm/s', hints: ['The transport is the mass of vapor that crosses each meter of a line in a second. How much vapor stands over each square meter?', 'The transport equals the vapor over a square meter times the speed at which it moves.'],
        why: tex('\\dfrac{' + a5M(T) + '\\ \\mathrm{kg\\,m^{-1}s^{-1}}}{' + W + '\\ \\mathrm{kg\\,m^{-2}}} = ' + fx(v, 1)) + ' m/s. This mean counts every layer by the vapor in it, so it follows the wind of the lowest few kilometers and not that of the jet stream.',
        meta: { kind: kind, py: 'earth.solve(lambda v: ' + W + ' * v - ' + T + ', 0, 300)' } });
    }
    if (kind === 'transport by layers') {
      const s = r.pick(['Moist air streams toward a mountainous coast.', 'A low-level jet carries moist air toward a line of storms.', 'Moist air flows toward a warm front.']), P = r.pick([[1000, 850, 700, 500], [1000, 900, 700, 500], [1000, 850, 700, 400]]);
      const q0 = r.step(7, 15, 0.1), n = r.step(2.4, 3.2, 0.1), v1 = r.int(8, 19), v2 = v1 + r.int(2, 11), v3 = v2 + r.int(1, 11), V = [v1, v2, v3];
      const q = V.map(function (_, i) { return a5Q(r, q0, n, (P[i] + P[i + 1]) / 2); }), T = V.map(function (v, i) { return q[i] * v * (P[i] - P[i + 1]) / 98.1; }), all = E().sum(T);
      if (E().sum(T.map(Math.round)) !== Math.round(all) || Math.abs(all - 250) < 25) again();
      return tb({ prompt: s + ' The table gives the mean specific humidity of three layers and the mean speed of the wind in them. The wind blows the same way at every height. Use ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '; one hectopascal is 100 Pa. Fill in the vapor transport of each layer and of the whole column in kg/(m s), to the nearest whole number.',
        header: ['Layer (hPa)', 'Specific humidity (g/kg)', 'Wind (m/s)', 'Vapor transport in kg/(m s)'],
        rows: V.map(function (v, i) { return [P[i] + ' to ' + P[i + 1], fx(q[i], 1), String(v), a5Cell(T[i], 0)]; }).concat([['All three layers', '', '', a5Cell(all, 0)]]),
        hints: ['Three things set the transport of a layer: how moist it is, how fast it moves and how much air it holds.', 'For each layer ' + tex('\\bar{q}\\,\\bar{V}\\,\\Delta p/g') + ', with the humidity in kg/kg and the pressure in pascals.'],
        why: V.map(function (v, i) { return tex('0.' + ('0000' + Math.round(q[i] * 10)).slice(-4) + ' \\times ' + v + ' \\times ' + a5M(100 * (P[i] - P[i + 1])) + '/9.81 = ' + fx(T[i], 0)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', in all ' + a5N(Math.round(all)) + ' kg/(m s). ' +
          (all >= 250 ? 'A stream that carries more than about 250 kg/(m s) far across an ocean is commonly called an atmospheric river.' : 'Atmospheric rivers are commonly said to begin near 250 kg/(m s), so this stream falls short of one.'),
        meta: { kind: kind, py: '[' + V.map(function (v, i) { return q[i] + ' / 9.81 * ' + v + ' * ' + (P[i] - P[i + 1]) / 10; }).join(', ') + ', (' + V.map(function (v, i) { return q[i] * 10 + ' * ' + v * (P[i] - P[i + 1]); }).join(' + ') + ') / 981]' } });
    }
    // four layers of one column: the busiest is neither always the moistest nor the windiest nor the thickest
    const goal = r.pick([0, 1, 2]), P = r.pick([[1000, 850, 700, 500, 300], [1000, 900, 750, 550, 300], [1000, 925, 700, 500, 250]]), q0 = r.step(8, 16, 0.1), n = r.step.apply(null, [[2.3, 3.2, 0.1], [1.9, 2.8, 0.1], [1.5, 2.2, 0.1]][goal]), v1 = r.int(goal === 0 ? 12 : 6, goal === 0 ? 24 : 15);
    const V = [v1, v1 + [r.int(1, 4), r.int(5, 12), r.int(2, 9)][goal]];
    V.push(V[1] + [r.int(1, 7), r.int(1, 7), r.int(8, 18)][goal]); V.push(V[2] + r.int(4, 14));
    const q = V.map(function (_, i) { return a5Q(r, q0, n, (P[i] + P[i + 1]) / 2); }), T = V.map(function (v, i) { return q[i] * v * (P[i] - P[i + 1]) / 98.1; }), name = V.map(function (_, i) { return P[i] + ' to ' + P[i + 1] + ' hPa'; });
    if (T.some(function (t, i) { return i !== goal && t > 0.88 * T[goal]; }) || q.some(function (x, i) { return i > 0 && x >= q[i - 1]; }) || V[3] > 55) again();
    return mc(r, { prompt: r.pick(['A stream of moist air crosses a coast.', 'Moist air flows north ahead of a cold front.', 'Moist air flows toward a mountain range.']) + ' The wind blows the same way at every height, and the table gives the mean specific humidity and the mean wind of four layers:' +
        a5Grid([['Layer (hPa)'].concat(name.map(function (x) { return x.replace(' hPa', ''); })), ['Specific humidity (g/kg)'].concat(q.map(function (x) { return fx(x, 1); })), ['Wind (m/s)'].concat(V)]) + 'Which layer carries the most water vapor?',
      right: 'The layer from ' + name[goal], wrong: name.filter(function (_, i) { return i !== goal; }).map(function (x) { return 'The layer from ' + x; }),
      hints: ['A layer can carry much vapor because it is moist, because it moves fast or because it holds much air.', 'Compare the products ' + tex('\\bar{q}\\,\\bar{V}\\,\\Delta p') + '. The constant ' + tex('1/g') + ' is the same for all.'],
      why: 'From the lowest layer up, the products are ' + V.map(function (v, i) { return (i === 3 ? 'and ' : '') + tex(fx(q[i], 1) + ' \\times ' + v + ' \\times ' + (P[i] - P[i + 1]) + ' = ' + a5M(Math.round(q[i] * v * (P[i] - P[i + 1])))); }).join(', ') + '. ' +
        ['The lowest layer is the slowest, but it holds so much vapor that it still carries the most.', 'The lowest layer is moister and the highest is faster, but this one has enough of both.', 'This layer is drier than the two below it, but its speed ' + (P[2] - P[3] > P[1] - P[2] ? 'and its thickness make up for that.' : 'makes up for that.')][goal],
      meta: { kind: kind } });
  };
  // whole numbers with their thousands marked, in text and in math
  function a5N(x) { return x.toLocaleString('en-US'); }
  function a5M(x) { return a5N(x).replace(/,/g, '{,}'); }

  // what an office says yes or no to: [the event, days in the record]
  const a5Events = [['fog at an airport', [180, 240, 365]], ['frost in a valley of orchards', [120, 150, 180]], ['thunderstorms over a lake', [92, 123, 153]], ['gales on a stretch of coast', [180, 212, 365]], ['freezing rain on a mountain road', [120, 151, 180]]];
  // counts of hits, false alarms, misses and quiet days for an event that is not common
  const a5Counts = function (r, days) {
    const a = r.int(9, 38), b = r.int(4, 46), c = r.int(4, 30), d = days - a - b - c;
    if (d < 1.2 * (a + b + c)) again();
    return [a, b, c, d];
  };
  // the two-by-two table, with the forecasts in the rows or in the columns
  const a5Two = function (r, k) {
    return r.int(0, 1) ? a5Grid([['', 'Event', 'No event'], ['Forecast', k[0], k[1]], ['Not forecast', k[2], k[3]]]) : a5Grid([['', 'Forecast', 'Not forecast'], ['Event', k[0], k[2]], ['No event', k[1], k[3]]]);
  };
  G['A5-11'] = function (r) {
    const kind = r.pick(['scores', 'Brier score', 'skill', 'false alarms', 'what the table shows']);
    if (kind === 'scores') {
      const s = r.pick(a5Events), days = r.pick(s[1]), k = a5Counts(r, days), a = k[0], b = k[1], c = k[2], d = k[3], v = [a / (a + c), b / (a + b), (a + b) / (a + c), (a + d) / days];
      return tb({ prompt: 'An office keeps score of its yes-or-no forecasts of ' + s[0] + ', one for each of ' + days + ' days:' + a5Two(r, k) + 'Fill in the four scores, each to two decimal places.',
        header: ['Score', 'Value'], rows: [['Hit rate', a5Cell(v[0], 2)], ['False alarm ratio', a5Cell(v[1], 2)], ['Bias', a5Cell(v[2], 2)], ['Share of all forecasts that were right', a5Cell(v[3], 2)]],
        hints: ['The hit rate looks only at the days with an event. The false alarm ratio looks only at the days for which one was forecast.', 'The bias is the number of days for which the event was forecast over the number of days on which it happened.'],
        why: 'The event happened on ' + (a + c) + ' days and was forecast for ' + (a + b) + '. Hit rate ' + tex(a + '/' + (a + c) + ' = ' + fx(v[0], 2)) + ', false alarm ratio ' + tex(b + '/' + (a + b) + ' = ' + fx(v[1], 2)) + ', bias ' + tex((a + b) + '/' + (a + c) + ' = ' + fx(v[2], 2)) + ', share right ' + tex((a + d) + '/' + days + ' = ' + fx(v[3], 2)) +
          '. The last score flatters: a forecast of "no" on every day would earn ' + fx((b + d) / days, 2) + ' on it and never score a hit.',
        meta: { kind: kind, py: '[1 - ' + c + ' / ' + (a + c) + ', 1 - ' + a + ' / ' + (a + b) + ', ' + (a + b) + ' / ' + (a + c) + ', 1 - (' + b + ' + ' + c + ') / ' + days + ']' } });
    }
    if (kind === 'Brier score') {
      const s = r.pick([['rain', 'Rain'], ['snow', 'Snow'], ['thunder', 'Thunder'], ['frost', 'Frost']]), p = [1, 2, 3, 4, 5].map(function () { return r.pick([0, 10, 10, 20, 20, 30, 40, 50, 60, 70, 80, 80, 90, 90, 100]); }), o = p.map(function (x) { return r.rand() * 100 < x ? 1 : 0; }), hit = E().sum(o);
      const miss = p.map(function (x, i) { return Math.pow(x / 100 - o[i], 2); }), B = E().sum(miss) / 5, worst = miss.indexOf(Math.max.apply(null, miss));
      if (hit === 0 || hit === 5 || B < 0.02 || Math.abs(B - 0.25) < 0.02 || p.filter(function (x) { return x === 0 || x === 100; }).length > 1 || miss.filter(function (x) { return Math.abs(x - miss[worst]) < 1e-9; }).length > 1) again();
      return num({ prompt: 'On five days a forecaster gave these chances of ' + s[0] + ':' + a5Grid([['Day', 1, 2, 3, 4, 5], ['Forecast chance'].concat(p.map(function (x) { return x + '%'; })), [s[1] + ' came'].concat(o.map(function (x) { return x ? 'yes' : 'no'; }))]) + 'What is the Brier score of the five forecasts? Answer to three decimal places.',
        answer: B, dp: 3, unit: '', hints: ['Write each chance as a number from 0 to 1, and what happened as 1 or 0.', 'Square the difference for every day, then take the mean: ' + tex('\\dfrac{1}{N}\\sum (p - o)^2') + '.'],
        why: tex('\\dfrac{' + miss.map(function (x) { return fx(x, 2); }).join(' + ') + '}{5} = ' + fx(B, 3)) + '. Zero would be perfect, and 50% every day would score 0.250. The largest penalty comes from day ' + (worst + 1) + ', when ' + (o[worst] ? s[0] + ' came after a forecast of ' + (p[worst] < 35 ? 'only ' : '') + p[worst] + '%.' : 'a forecast of ' + p[worst] + '% was followed by no ' + s[0] + '.'),
        meta: { kind: kind, py: 'earth.brier([' + p.map(function (x) { return x / 100; }).join(', ') + '], [' + o.join(', ') + '])' } });
    }
    if (kind === 'skill') {
      const s = r.pick([['Over a winter and spring', 'snow', 'It snowed'], ['Over a wet season', 'rain', 'It rained'], ['Over two summers', 'thunder', 'It thundered']]), c = r.pick([0.1, 0.12, 0.14, 0.15, 0.16, 0.2, 0.24, 0.25, 0.3, 0.35, 0.4]), days = r.pick([150, 200]), k = Math.round(c * days), ref = c * (1 - c);
      const B = roundTo(ref * (1 - r.step(-0.22, 0.52, 0.01)), 3), S = 1 - B / ref;
      if (Math.abs(k / days - c) > 1e-9 || Math.abs(S) < 0.03) again();
      return num({ prompt: s[0] + ' a forecaster gave the chance of ' + s[1] + ' on each of ' + days + ' days, and the Brier score of these forecasts is ' + fx(B, 3) + '. ' + s[2] + ' on ' + k + ' of the days. As the reference take a forecast that gives the same chance every day, namely the share of days on which ' + s[2].charAt(0).toLowerCase() + s[2].slice(1) +
          '. What is the Brier skill score of the forecaster against this reference? Answer to two decimal places, with a minus sign if it is negative.',
        answer: S, dp: 2, tol: 0.01, unit: '', hints: ['Find the Brier score of the reference first. On ' + k + ' days it misses by one amount, on all the others by another.', 'The skill score is ' + tex('1 - \\mathrm{BS}/\\mathrm{BS_{ref}}') + '. For a constant chance ' + tex('c') + ' the reference scores ' + tex('c(1 - c)') + '.'],
        why: 'The reference says ' + fx(100 * c, 0) + '% every day and scores ' + tex(fx(c, 2) + '(1 - ' + fx(c, 2) + ')^2 + ' + fx(1 - c, 2) + ' \\times ' + fx(c, 2) + '^2 = ' + fx(ref, 4)) + '. The skill is ' + tex('1 - ' + fx(B, 3) + '/' + fx(ref, 4) + ' = ' + fx(S, 2)) + '. ' +
          (S > 0 ? 'The forecasts do away with ' + fx(100 * S, 0) + '% of the error that anyone would make who knew only how often it happens.' : 'It is negative: someone who knew only how often it happens would have scored better.'),
        meta: { kind: kind, py: 'earth.skill(' + B + ', earth.brier([' + k + ' / ' + days + '] * ' + days + ', [1] * ' + k + ' + [0] * ' + (days - k) + '))' } });
    }
    if (kind === 'false alarms') {
      const s = r.pick([['flash floods in its district', 'floods'], ['gales on its stretch of coast', 'gales'], ['damaging hail in its district', 'hailstorms'], ['ice storms in its district', 'ice storms']]), h = r.pick([[1, 2], [3, 5], [7, 10], [3, 4], [4, 5], [9, 10]]), g = r.pick([[4, 5], [3, 4], [7, 10], [3, 5], [1, 2], [2, 5], [3, 10], [1, 4]]);
      // the hits are a multiple of both numerators, so that every count comes out whole
      const step = h[0] % g[0] === 0 ? h[0] : g[0] % h[0] === 0 ? g[0] : h[0] * g[0], a = step * r.int(Math.ceil(12 / step), Math.max(Math.ceil(12 / step), Math.floor(66 / step))), H = h[0] / h[1], F = roundTo(1 - g[0] / g[1], 2), n = Math.round(a / H), W = Math.round(a * g[1] / g[0]), b = W - a;
      if (b < 10 || b === a || b === n - a || W > 220) again();
      return num({ prompt: 'In ten years an office warned of ' + s[0] + ' many times. In that time there were ' + n + ' ' + s[1] + '. Its hit rate was ' + fx(H, 2) + ' and its false alarm ratio ' + fx(F, 2) + '. Each hit is one warning for one event. How many of its warnings were false alarms? Answer to the nearest whole number.',
        answer: b, dp: 0, unit: 'warnings', hints: ['The hit rate is a share of the events, and the false alarm ratio is a share of the warnings.', 'Find the hits first. They are ' + tex('1 - \\mathrm{FAR}') + ' of all the warnings.'],
        why: 'The hits are ' + tex(fx(H, 2) + ' \\times ' + n + ' = ' + a) + '. They make up ' + tex('1 - ' + fx(F, 2) + ' = ' + fx(1 - F, 2)) + ' of the warnings, so there were ' + tex(a + '/' + fx(1 - F, 2) + ' = ' + W) + ' warnings, of which ' + tex(W + ' - ' + a + ' = ' + b) +
          ' were false. Taking ' + fx(100 * F, 0) + '% of the events instead of the warnings would give ' + fx(F * n, 0) + '.',
        meta: { kind: kind, py: H + ' * ' + n + ' * ' + F + ' / (1 - ' + F + ')' } });
    }
    // two readings of the same table: too often or too seldom, and more or fewer than half of the alarms false
    const s = r.pick(a5Events), days = r.pick(s[1]), k = a5Counts(r, days), a = k[0], b = k[1], c = k[2], d = k[3], bias = (a + b) / (a + c), far = b / (a + b);
    if (Math.abs(bias - 1) < 0.15 || Math.abs(far - 0.5) < 0.08) again();
    const say = function (often, half1) { return 'The event was forecast ' + (often ? 'more' : 'less') + ' often than it happened, and ' + (half1 ? 'more' : 'fewer') + ' than half of the alarms were false.'; };
    return mc(r, { prompt: 'An office keeps score of its yes-or-no forecasts of ' + s[0] + ', one for each of ' + days + ' days:' + a5Two(r, k) + 'What does the table show?',
      right: say(bias > 1, far > 0.5), wrong: [say(bias > 1, far <= 0.5), say(bias <= 1, far > 0.5), say(bias <= 1, far <= 0.5)],
      hints: ['Two sums settle the first half: for how many days was the event forecast, and on how many days did it happen?', 'An alarm is a day for which the event was forecast. The false alarm ratio is the share of those days on which it did not come.'],
      why: 'The event was forecast for ' + tex(a + ' + ' + b + ' = ' + (a + b)) + ' days and happened on ' + tex(a + ' + ' + c + ' = ' + (a + c)) + ', a bias of ' + fx(bias, 2) + '. Of the ' + (a + b) + ' alarms ' + b + ' were false, a ratio of ' + fx(far, 2) + '. Dividing those ' + b + ' by the ' + (b + d) + ' days without an event gives ' + fx(b / (b + d), 2) + ', the false alarm rate, which is a different score.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A6, mesoscale and tropical meteorology: shear and helicity from a hodograph, the winds of a hurricane, surge and forward motion
  // ---------------------------------------------------------------------------------------------------------------------
  // a number in text with a true minus sign; a number inside a formula, in parentheses when it is negative; thousands marked in text and in math
  const a6T = function (x, d) { return fx(x, d || 0).replace('-', '−'); };
  const a6P = function (x, d) { return x < 0 ? '(' + fx(x, d || 0) + ')' : fx(x, d || 0); };
  const a6N = function (x) { return x.toLocaleString('en-US'); };
  const a6M = function (x) { return a6N(x).replace(/,/g, '{,}'); };
  // a small table inside a prompt: rows of cells, on lines of their own
  const a6Grid = function (rows) { return '\n\n' + rows.map(function (c) { return '| ' + c.join(' | ') + ' |'; }).join('\n') + '\n\n'; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a6Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // winds at 0, 1, 2, 3 and 6 km in whole m/s, [u toward the east, v toward the north]: they turn clockwise with height, strongly before
  // storms in spring and weakly in the still air of summer
  const a6Hodo = function (r, strong) {
    const add = function (w, a, b, c, d) { return [w[0] + r.int(a, b), w[1] + r.int(c, d)]; };
    const w0 = strong ? [r.int(-7, -1), r.int(2, 8)] : [r.int(-3, 1), r.int(1, 4)], w1 = strong ? add(w0, 3, 7, 3, 8) : add(w0, 0, 3, 0, 3), w2 = strong ? add(w1, 3, 7, 0, 4) : add(w1, 0, 2, -1, 2);
    const w3 = strong ? add(w2, 3, 7, -3, 2) : add(w2, 0, 2, -1, 2);
    return [w0, w1, w2, w3, strong ? add(w3, 5, 14, -5, 3) : add(w3, 0, 5, -2, 2)];
  };
  const a6Uv = tex('u') + ' is the wind toward the east and ' + tex('v') + ' the wind toward the north, both in m/s.';
  // the table of a hodograph: heights in km, then u and v
  const a6Table = function (H, W) { return a6Grid([['Height (km)'].concat(H), [tex('u') + ' (m/s)'].concat(W.map(function (w) { return a6T(w[0]); })), [tex('v') + ' (m/s)'].concat(W.map(function (w) { return a6T(w[1]); }))]); };
  // storm-relative helicity of one layer, from the winds below and above and the motion of the storm
  const a6Srh = function (a, b, c) { return (b[0] - c[0]) * (a[1] - c[1]) - (a[0] - c[0]) * (b[1] - c[1]); };
  G['A6-03'] = function (r) {
    const kind = r.pick(['bulk shear', 'turning wind', 'wind needed aloft', 'helicity by layers', 'helicity of one layer']);
    if (kind === 'bulk shear') {
      const strong = r.int(0, 3) > 0, all = a6Hodo(r, strong), W = [all[0], all[1], all[3], all[4]], H = [0, 1, 3, 6], top = r.pick([3, 3, 2]), d = [W[top][0] - W[0][0], W[top][1] - W[0][1]], S = Math.hypot(d[0], d[1]), v0 = Math.hypot(W[0][0], W[0][1]), v1 = Math.hypot(W[top][0], W[top][1]);
      if (S < 4 || Math.abs(S - 20) < 0.6 || Math.abs(S - 10) < 0.6 || Math.abs(S - Math.abs(v1 - v0)) < 0.5) again();
      return num({ prompt: 'A balloon sent up ' + (strong ? r.pick(['ahead of a dry line in spring', 'in the warm air ahead of a cold front']) : r.pick(['on a still summer afternoon', 'in warm air far from any front'])) + ' measures the wind at four heights:' + a6Table(H, W) + a6Uv + ' How large is the bulk shear from the ground to ' + H[top] + ' km? Answer in m/s to one decimal place.',
        answer: S, dp: 1, unit: 'm/s', hints: ['The shear is a vector: the wind at the top of the layer minus the wind at the ground. The heights in between do not enter.', 'Subtract ' + tex('u') + ' from ' + tex('u') + ' and ' + tex('v') + ' from ' + tex('v') + ', then take the length of the arrow that is left.'],
        why: tex('\\sqrt{(' + W[top][0] + (W[0][0] < 0 ? ' + ' : ' - ') + Math.abs(W[0][0]) + ')^2 + (' + W[top][1] + ' - ' + W[0][1] + ')^2} = \\sqrt{' + a6P(d[0]) + '^2 + ' + a6P(d[1]) + '^2} = ' + fx(S, 1)) + ' m/s. ' +
          (top !== 3 ? 'The difference of the two speeds, ' + fx(Math.abs(v1 - v0), 1) + ' m/s, would leave out the turning of the wind.' : S >= 20 ? 'Shear of about 20 m/s or more over 6 km favors supercells where the air is unstable enough.' : S >= 10 ? 'Shear of 10 to 20 m/s over 6 km tends to gather storms into clusters and lines.' : 'With less than about 10 m/s over 6 km, storms tend to be short-lived.'),
        meta: { kind: kind, py: 'abs(complex(' + W[top][0] + ', ' + W[top][1] + ') - complex(' + W[0][0] + ', ' + W[0][1] + '))' } });
    }
    if (kind === 'turning wind') {
      const d0 = r.step(120, 190, 5), d1 = r.step(215, 290, 5), a = r.int(4, 13), b = r.int(16, 38), turn = d1 - d0, S = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(E().rad(turn)));
      if (turn < 35 || turn > 150 || Math.abs(turn - 90) < 1) again();
      return num({ prompt: 'At a weather station the wind blows from ' + d0 + '° at ' + a + ' m/s. ' + r.pick(['A wind profiler', 'A weather balloon']) + ' finds that 6 km up it blows from ' + d1 + '° at ' + b + ' m/s. How large is the bulk shear between the ground and 6 km? Answer in m/s to one decimal place.',
        answer: S, dp: 1, unit: 'm/s', hints: ['The shear is the difference of two arrows and not of two speeds. Draw both from one point on a hodograph.', 'The angle between the arrows is the difference of the two directions. The law of cosines gives the side that joins their tips.'],
        why: 'The wind turns by ' + tex(d1 + '^\\circ - ' + d0 + '^\\circ = ' + turn + '^\\circ') + ', so the shear is ' + tex('\\sqrt{' + a + '^2 + ' + b + '^2 - 2 \\times ' + a + ' \\times ' + b + ' \\cos ' + turn + '^\\circ} = ' + fx(S, 1)) + ' m/s. If the wind had kept its direction, the shear would be only ' + (b - a) + ' m/s.',
        meta: { kind: kind, py: 'math.hypot(' + b + ' * math.sin(math.radians(' + d1 + ')) - ' + a + ' * math.sin(math.radians(' + d0 + ')), ' + b + ' * math.cos(math.radians(' + d1 + ')) - ' + a + ' * math.cos(math.radians(' + d0 + ')))' } });
    }
    if (kind === 'wind needed aloft') {
      const u = r.pick([-9, -8, -7, -6, -5, -4, -3, 3, 4, 5, 6]), v = r.int(3, 11), S = r.pick([18, 20, 20, 22, 25]), x = Math.sqrt(S * S - v * v), U = x + u;
      return num({ prompt: 'Near the ground the wind has a component of ' + Math.abs(u) + ' m/s toward the ' + (u < 0 ? 'west' : 'east') + ' and one of ' + v + ' m/s toward the north. Six kilometers up it blows straight from the west. How fast must it blow there for the bulk shear over these 6 km to reach ' + S + ' m/s? Answer in m/s to one decimal place.',
        answer: U, dp: 1, unit: 'm/s', hints: ['A wind from the west has no component toward the north. How much of the shear do the northward components alone make up?', 'With ' + tex('u_6') + ' the wind aloft, ' + tex('(u_6 - u_0)^2 + (0 - v_0)^2 = S^2') + '. A wind toward the west counts as negative.'],
        why: tex('u_6 = ' + a6P(u) + ' + \\sqrt{' + S + '^2 - ' + v + '^2} = ' + a6P(u) + ' + ' + fx(x, 1) + ' = ' + fx(U, 1)) + ' m/s. ' + (u < 0 ? 'The low-level wind blows partly against the flow aloft, so less wind is needed up there than ' + S + ' m/s.' : U > S ? 'The low-level wind already blows partly along with the flow aloft, so more than ' + S + ' m/s is needed up there.' : 'The low-level wind blows partly along with the flow aloft, which adds to the wind that is needed up there.'),
        meta: { kind: kind, py: 'earth.solve(lambda x: math.hypot(x - (' + u + '), ' + v + ') - ' + S + ', ' + u + ', 100)' } });
    }
    // the storm moves to the right of the mean wind of the lowest 6 km
    const W = a6Hodo(r, true), avg = function (k) { return (W[0][k] + W[1][k] + W[2][k] + 1.5 * W[3][k] + 1.5 * W[4][k]) / 6; }, dx = W[4][0] - W[0][0], dy = W[4][1] - W[0][1], L = Math.hypot(dx, dy), c = [Math.round(avg(0) + 6.5 * dy / L), Math.round(avg(1) - 6.5 * dx / L)];
    const rel = function (w) { return [w[0] - c[0], w[1] - c[1]]; }, pair = function (w) { return '(' + w[0] + ',\\,' + w[1] + ')'; };
    const move = 'The storm itself moves with ' + tex('c_x = ' + c[0]) + ' m/s toward the east and ' + tex('c_y = ' + c[1]) + ' m/s toward the north.';
    if (kind === 'helicity by layers') {
      const H = [0, 1, 2, 3], s = [0, 1, 2].map(function (i) { return a6Srh(W[i], W[i + 1], c); }), all = E().sum(s), low = W.slice(0, 4);
      if (Math.abs(all - 150) < 12 || all < 60 || s.some(function (x) { return Math.abs(x) < 5; })) again();
      const R = low.map(rel), term = function (a, b) { return a6P(b[0]) + '\\times' + a6P(a[1]) + ' - ' + a6P(a[0]) + '\\times' + a6P(b[1]); };
      return tb({ prompt: 'A storm feeds on air from the lowest 3 km. The table gives the wind there:' + a6Table(H, low) + a6Uv + ' ' + move + ' Find the storm-relative helicity of each layer and of all three together in m²/s², to the nearest whole number. It counts as positive where the wind, seen from the storm, turns clockwise with height.',
        header: ['Layer', 'Helicity (m²/s²)'], rows: [['0 to 1 km', a6Cell(s[0], 0)], ['1 to 2 km', a6Cell(s[1], 0)], ['2 to 3 km', a6Cell(s[2], 0)], ['0 to 3 km', a6Cell(all, 0)]],
        hints: ['Take the motion of the storm away from every wind first: that is the wind as the storm feels it.', 'For a layer with relative winds ' + tex("(u'_1, v'_1)") + ' below and ' + tex("(u'_2, v'_2)") + ' above, the helicity is ' + tex("u'_2 v'_1 - u'_1 v'_2") + '.'],
        why: 'Seen from the storm the winds are ' + tex(R.map(pair).join(',\\ ')) + ' m/s. The layers give ' + tex(term(R[0], R[1]) + ' = ' + s[0]) + ', ' + tex(term(R[1], R[2]) + ' = ' + s[1]) + ' and ' + tex(term(R[2], R[3]) + ' = ' + s[2]) + ', in all ' + all + ' m²/s². ' +
          (all > 150 ? 'More than about 150 m²/s² in the lowest 3 km is often taken as a sign that storms may rotate.' : 'Forecasters often look for more than about 150 m²/s² in this layer before they expect rotating storms.'),
        meta: { kind: kind, py: '(lambda W, c: (lambda s: s + [sum(s)])([((a - c) * (b - c).conjugate()).imag for a, b in zip(W, W[1:])]))([' + low.map(function (w) { return 'complex(' + w.join(', ') + ')'; }).join(', ') + '], complex(' + c.join(', ') + '))' } });
    }
    // the right helicity; then the winds over the ground in place of the winds seen from the storm, the sign turned round, and half the value (the area on the hodograph)
    const s = a6Srh(W[0], W[1], c), wrong = [a6Srh(W[0], W[1], [0, 0]), -s, s / 2], a = rel(W[0]), b = rel(W[1]);
    if (s < 40 || s % 2 !== 0 || !spread(wrong.concat([s]), 0.1) || Math.abs(wrong[0]) < 5) again();
    const say = function (x) { return a6T(x) + ' m²/s²'; };
    return mc(r, { prompt: 'Two arrows of a hodograph show the wind that feeds a storm. At the ground ' + tex('u = ' + W[0][0]) + ' and ' + tex('v = ' + W[0][1]) + ' m/s. One kilometer up ' + tex('u = ' + W[1][0]) + ' and ' + tex('v = ' + W[1][1]) + ' m/s. Here ' + tex('u') + ' points east and ' + tex('v') + ' north. ' + move +
        ' What is the storm-relative helicity of the lowest kilometer? It counts as positive where the wind, seen from the storm, turns clockwise with height.',
      right: say(s), wrong: wrong.map(say),
      hints: ['Helicity depends on the wind that the storm feels as it moves, not on the wind over the ground.', 'Its size is twice the area that the relative wind sweeps out on the hodograph: ' + tex("u'_2 v'_1 - u'_1 v'_2") + '.'],
      why: 'Seen from the storm the winds are ' + tex(pair(a)) + ' and ' + tex(pair(b)) + ' m/s, and ' + tex(a6P(b[0]) + '\\times' + a6P(a[1]) + ' - ' + a6P(a[0]) + '\\times' + a6P(b[1]) + ' = ' + s) + ' m²/s². The winds over the ground would give ' + a6T(wrong[0]) + ' m²/s², as if the storm stood still.',
      meta: { kind: kind } });
  };

  const a6Ring = ['a hurricane over warm water', 'a mature hurricane', 'a hurricane that nears a chain of islands'];
  // the Coriolis parameter as the prompts print it, in units of 10^-5 per second to one decimal place
  const a6F = function (lat) { return roundTo(2 * 7.292 * Math.sin(E().rad(lat)), 1); };
  G['A6-11'] = function (r) {
    const kind = r.pick(['wind of the eyewall', 'wind far from the eye', 'pressure gradient', 'two rings', 'deeper storm']);
    const rho = r.step(1.08, 1.16, 0.01);
    if (kind === 'wind of the eyewall') {
      const R = r.int(16, 46), dr = r.pick([5, 8, 10]), dp = roundTo(rho * Math.pow(r.int(38, 76), 2) / (R * 1000) * dr * 10, 1), V = Math.sqrt(R * 100 * dp / (rho * dr));
      if (dp < 6 || dp > 34) again();
      return num({ prompt: 'In the eyewall of ' + r.pick(a6Ring) + ', ' + R + ' km from the center, the pressure rises outward by ' + fx(dp, 1) + ' hPa in ' + dr + ' km. The air has a density of ' + fx(rho, 2) + ' kg/m³, and 1 hPa is 100 Pa. This close to the center the Coriolis force can be neglected. How fast does the air circle the center in cyclostrophic balance? Answer in m/s to one decimal place.',
        answer: V, dp: 1, unit: 'm/s', hints: ['The pressure force toward the center is all that holds the air on its circle.', tex('\\dfrac{V^2}{r} = \\dfrac{1}{\\rho}\\,\\dfrac{\\Delta p}{\\Delta r}') + ', with pascals and meters.'],
        why: tex('V = \\sqrt{\\dfrac{' + a6M(R * 1000) + '}{' + fx(rho, 2) + '} \\times \\dfrac{' + a6M(Math.round(dp * 100)) + '}{' + a6M(dr * 1000) + '}} = ' + fx(V, 1)) + ' m/s. The Coriolis force would lower this by no more than about 2 m/s, so it was safe to leave it out.',
        meta: { kind: kind, py: 'earth.solve(lambda v: ' + rho + ' * v * v / ' + R + 'e3 - ' + dp + ' * 100 / ' + dr + 'e3, 0, 300)' } });
    }
    if (kind === 'wind far from the eye') {
      const lat = r.int(13, 31), f = a6F(lat), R = r.step(120, 340, 10), V0 = r.int(14, 32), dp = roundTo(rho * (V0 * V0 / (R * 1000) + f * 1e-5 * V0) * 1000, 1), G0 = dp * 100 / 1e5 / rho, h = f * 1e-5 * R * 1000 / 2, V = -h + Math.sqrt(h * h + R * 1000 * G0), Vc = Math.sqrt(R * 1000 * G0);
      if (Vc - V < 2 || dp < 1.5) again();
      return num({ prompt: 'At latitude ' + lat + '° N, ' + R + ' km from the center of ' + r.pick(a6Ring) + ', the pressure rises outward by ' + fx(dp, 1) + ' hPa in 100 km. The air has a density of ' + fx(rho, 2) + ' kg/m³, the Coriolis parameter is ' + tex('f = ' + fx(f, 1) + '\\times10^{-5}\\ \\mathrm{s^{-1}}') + ', and 1 hPa is 100 Pa. How fast is the gradient wind there? Answer in m/s to one decimal place.',
        answer: V, dp: 1, tol: 0.1, unit: 'm/s', hints: ['This far out the Coriolis force is no longer small. It pulls outward together with the centrifugal force.', tex('\\dfrac{V^2}{r} + fV = \\dfrac{1}{\\rho}\\,\\dfrac{\\Delta p}{\\Delta r}') + ' is a quadratic equation for ' + tex('V') + '. Only its positive root makes sense.'],
        why: 'The pressure gradient pulls the air inward at ' + tex('\\dfrac{' + a6M(Math.round(dp * 100)) + '}{' + fx(rho, 2) + ' \\times 100{,}000} = ' + tsg(G0, 4)) + ' m/s², and ' + tex('fr/2 = ' + fx(h, 2)) + ' m/s. So ' + tex('V = -' + fx(h, 2) + ' + \\sqrt{' + fx(h, 2) + '^2 + ' + a6M(R * 1000) + ' \\times ' + tsg(G0, 4) + '} = ' + fx(V, 1)) + ' m/s. Cyclostrophic balance, without ' + tex('f') + ', would give ' + fx(Vc, 1) + ' m/s, which is too much.',
        meta: { kind: kind, py: 'earth.solve(lambda v: v * v / ' + R + 'e3 + ' + f + 'e-5 * v - ' + dp + ' * 100 / 1e5 / ' + rho + ', 0, 300)' } });
    }
    if (kind === 'pressure gradient') {
      const R = r.int(14, 48), V = r.int(38, 78), g = rho * V * V / R / 100;
      if (g < 0.5) again();
      return num({ prompt: 'An aircraft finds that the air in the eyewall of ' + r.pick(a6Ring) + ' circles the center at ' + V + ' m/s, at a distance of ' + R + ' km. The density of the air is ' + fx(rho, 2) + ' kg/m³, and 1 hPa is 100 Pa. Neglect the Coriolis force. How steeply must the pressure rise outward to hold the air on its circle? Answer in hPa per kilometer to two decimal places.',
        answer: g, dp: 2, tol: 0.01, unit: 'hPa/km', hints: ['Work out the acceleration that keeps air on so tight a circle. The pressure gradient must supply it.', tex('\\dfrac{\\Delta p}{\\Delta r} = \\dfrac{\\rho V^2}{r}') + ' comes out in pascals per meter. One pascal per meter is 10 hPa per kilometer.'],
        why: tex('\\dfrac{' + fx(rho, 2) + ' \\times ' + V + '^2}{' + a6M(R * 1000) + '} = ' + fx(g / 10, 4)) + ' Pa/m, or ' + fx(g, 2) + ' hPa/km. That is about ' + Number((g / 0.05).toPrecision(1)) + ' times as steep as the 5 hPa in 100 km that bring gales in a winter storm.',
        meta: { kind: kind, py: '10 * ' + rho + ' * (' + V + ' / ' + R + 'e3) * ' + V } });
    }
    if (kind === 'two rings') {
      const lat = r.int(12, 30), f = a6F(lat), A = [[r.int(20, 48), r.int(38, 68)], [r.step(180, 380, 10), r.int(12, 26)]].map(function (x) { const c = x[1] * x[1] / x[0], k = f * x[1] / 100; return { R: x[0], V: x[1], c: c, k: k, q: c / k }; });
      if (A[1].q > 4 || A[0].q < 12) again();
      return tb({ prompt: 'A hurricane stands at latitude ' + lat + '° N, where the Coriolis parameter is ' + tex('f = ' + fx(f, 1) + '\\times10^{-5}\\ \\mathrm{s^{-1}}') + '. The table gives the wind at two distances from its center. Fill in the centrifugal acceleration ' + tex('V^2/r') + ' and the Coriolis acceleration ' + tex('fV') + ' in thousandths of a m/s², to two decimal places, and the ratio of the first to the second, to one decimal place.',
        header: ['Distance (km)', 'Wind (m/s)', 'Centrifugal (10⁻³ m/s²)', 'Coriolis (10⁻³ m/s²)', 'Centrifugal over Coriolis'],
        rows: A.map(function (a) { return [String(a.R), String(a.V), a6Cell(a.c, 2), a6Cell(a.k, 2), a6Cell(a.q, 1, roundTo(a.c, 2) / roundTo(a.k, 2))]; }),
        hints: ['Put the distance in meters. One thousandth of a m/s² is 0.001 m/s².', 'The ratio of the two is ' + tex('V/(fr)') + ', a Rossby number.'],
        why: A.map(function (a) { return 'At ' + a.R + ' km: ' + tex(a.V + '^2/' + a6M(a.R * 1000) + ' = ' + fx(a.c / 1000, 5)) + ' and ' + tex(fx(f, 1) + '\\times10^{-5} \\times ' + a.V + ' = ' + fx(a.k / 1000, 5)) + ' m/s², a ratio of ' + fx(a.q, 1) + '. '; }).join('') +
          'Near the eye the Coriolis force hardly counts and cyclostrophic balance will do; far out the gradient wind equation is needed.',
        meta: { kind: kind, py: '[x for R, V in [(' + A[0].R + ', ' + A[0].V + '), (' + A[1].R + ', ' + A[1].V + ')] for x in (V * V / R, ' + f + 'e-2 * V, V / (' + f + 'e-5 * R * 1000))]' } });
    }
    // the right wind; then wind taken as proportional to the drop, the extra hectopascals added as m/s, and the square in place of the root
    const V1 = r.int(32, 48), p1 = r.int(22, 40), q = r.step(1.5, 2.3, 0.05), p2 = Math.round(p1 * q), k = p2 / p1, right = V1 * Math.sqrt(k), wrong = [V1 * k, V1 + p2 - p1, V1 * k * k];
    if (right > 78 || !spread(wrong.concat([right]), 0.1)) again();
    const say = function (x) { return 'About ' + fx(x, 0) + ' m/s'; };
    return mc(r, { prompt: 'Within ' + r.pick(['a day', 'thirty hours', 'two days']) + ' a hurricane deepens. Across the same ring around its eye the pressure used to change by ' + p1 + ' hPa, and now it changes by ' + p2 + ' hPa. The air there circled the center at ' + V1 + ' m/s before. Its density has hardly changed, and this close to the center the Coriolis force can be neglected. How fast does the air circle there now?',
      right: say(right), wrong: wrong.map(say),
      hints: ['In cyclostrophic balance the pressure gradient goes with the square of the wind.', 'At a fixed distance and density ' + tex('V_2/V_1 = \\sqrt{\\Delta p_2/\\Delta p_1}') + '.'],
      why: tex('V_2 = ' + V1 + ' \\times \\sqrt{' + p2 + '/' + p1 + '} = ' + V1 + ' \\times ' + fx(Math.sqrt(k), 3) + ' = ' + fx(right, 0)) + ' m/s. The pressure change grew by ' + fx(100 * (k - 1), 0) + '% and the wind by only ' + fx(100 * (Math.sqrt(k) - 1), 0) + '%.',
      meta: { kind: kind } });
  };

  G['A6-12'] = function (r) {
    const kind = r.pick(['wind setup', 'water over the ground', 'time left', 'two sides', 'two shelves']);
    if (kind === 'wind setup') {
      const L = r.step(30, 160, 5), h = r.int(9, 38), U = r.int(28, 52), cd = r.pick([0.002, 0.0022, 0.0024]), tau = 1.2 * cd * U * U, eta = tau * L * 1000 / (1025 * 9.81 * h);
      if (eta < 0.5 || eta > 7) again();
      return num({ prompt: 'A hurricane drives a steady wind of ' + U + ' m/s toward the shore across a shelf ' + L + ' km wide, where the water is ' + h + ' m deep on average. The wind drags on the sea with a stress of ' + tex('\\rho_\\mathrm{a} C_\\mathrm{d} U^2') + '. Use ' + tex('\\rho_\\mathrm{a} = 1.2\\ \\mathrm{kg/m^3}') + ' for the air, ' + tex('C_\\mathrm{d} = ' + fx(cd, 4)) + ', ' + tex('1025\\ \\mathrm{kg/m^3}') + ' for seawater and ' + tex('g = 9.81\\ \\mathrm{m/s^2}') +
          '. The water piles up until its slope balances the wind. How much higher does the wind make the sea at the shore than at the outer edge of the shelf? Answer in meters to three significant figures.',
        answer: eta, sf: 3, unit: 'm', hints: ['Find the stress first. In balance the weight of the sloping water pushes back as hard as the wind pushes.', 'The slope is ' + tex('\\dfrac{\\tau}{\\rho g h}') + ', with the density of seawater. Multiply it by the width of the shelf in meters.'],
        why: tex('\\tau = 1.2 \\times ' + fx(cd, 4) + ' \\times ' + U + '^2 = ' + fx(tau, 3)) + ' N/m², and ' + tex('\\dfrac{' + fx(tau, 3) + ' \\times ' + a6M(L * 1000) + '}{1025 \\times 9.81 \\times ' + h + '} = ' + sg(eta, 3)) + ' m. ' + (r.int(0, 1) ? 'Over water twice as deep the same wind would raise the shore only half as much.' : 'A wind twice as strong would raise it four times as much.'),
        meta: { kind: kind, py: '1.2 * ' + cd + ' * ' + U + ' ** 2 / (1025 * 9.81) / ' + h + ' * ' + L + 'e3' } });
    }
    if (kind === 'water over the ground') {
      const wind = r.step(1.6, 5.2, 0.1), pc = r.int(922, 982), pn = r.pick([1010, 1011, 1012, 1013]), tide = r.pick([-0.6, -0.5, -0.4, -0.3, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]), ground = r.step(1.1, 3.6, 0.1), low = (pn - pc) / 100, depth = wind + low + tide - ground;
      if (depth < 0.55 || depth > 3.6) again();
      return num({ prompt: 'A hurricane comes ashore when the tide stands ' + fx(Math.abs(tide), 1) + ' m ' + (tide < 0 ? 'below' : 'above') + ' mean sea level. Its wind raises the sea at the coast by ' + fx(wind, 1) + ' m. The pressure in it is ' + pc + ' hPa where the usual value is ' + pn + ' hPa, and the sea rises by 1 cm for every hectopascal that is missing. A street near the shore lies ' + fx(ground, 1) +
          ' m above mean sea level. How deep does the water stand in the street, without the waves? Answer in meters to two decimal places.',
        answer: depth, dp: 2, unit: 'm', hints: ['Find the height of the sea above mean sea level first. Three things set it.', 'Tide plus the rise by wind plus the rise by low pressure gives the storm tide. Then compare it with the height of the street.'],
        why: 'The low pressure adds ' + tex(pn + ' - ' + pc + ' = ' + (pn - pc)) + ' cm. The sea stands ' + tex((tide < 0 ? '-' : '') + fx(Math.abs(tide), 1) + ' + ' + fx(wind, 1) + ' + ' + fx(low, 2) + ' = ' + fx(tide + wind + low, 2)) + ' m above mean sea level, so the street is under ' + tex(fx(tide + wind + low, 2) + ' - ' + fx(ground, 1) + ' = ' + fx(depth, 2)) +
          ' m of water. Moving water only 0.3 to 0.6 m deep can carry away most vehicles.',
        meta: { kind: kind, py: '(' + pn + ' - ' + pc + ') * 0.01 - (' + ground + ' - (' + tide + ') - ' + wind + ')' } });
    }
    if (kind === 'time left') {
      const s = r.pick(['an island', 'a harbor town', 'a low stretch of coast']), c = r.step(3.5, 9.5, 0.1), D = r.step(380, 980, 10), R = r.step(140, 340, 10), t = (D - R) / (3.6 * c);
      if (D - R < 180) again();
      return num({ prompt: 'The center of a hurricane is ' + D + ' km from ' + s + ' and heads straight for it at ' + fx(c, 1) + ' m/s. Winds of tropical storm strength reach ' + R + ' km ahead of the center. If nothing about the storm changes, in how many hours do these winds arrive? Answer to one decimal place.',
        answer: t, dp: 1, unit: 'hours', hints: ['The wind arrives before the center does. How far does the storm still have to move?', 'One meter per second is 3.6 km/h.'],
        why: 'The edge of the strong wind has ' + tex(D + ' - ' + R + ' = ' + (D - R)) + ' km to go at ' + tex(fx(c, 1) + ' \\times 3.6 = ' + fx(3.6 * c, 2)) + ' km/h, which takes ' + tex((D - R) + '/' + fx(3.6 * c, 2) + ' = ' + fx(t, 1)) + ' h. The center needs ' + fx(D / (3.6 * c), 1) + ' h, but work out of doors must be finished before the wind comes, not before the eye does.',
        meta: { kind: kind, py: D + ' / (3.6 * ' + c + ') - ' + R + ' / (3.6 * ' + c + ')' } });
    }
    if (kind === 'two sides') {
      const south = r.int(0, 2) === 0, V = r.int(36, 62), c = r.int(3, 12), k = r.pick([0.0024, 0.0026, 0.0028]), hi = V + c, lo = V - c, way = south ? r.pick(['south', 'southwest', 'west']) : r.pick(['north', 'northwest', 'west', 'northeast']);
      const right = south ? lo : hi, left = south ? hi : lo, S = function (v) { return k * v * v; };
      return tb({ prompt: 'A tropical cyclone in the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere moves ' + way + ' at ' + c + ' m/s. Around its center the air circles at ' + V + ' m/s, measured by someone who moves along with the storm. Suppose that the whole forward speed adds to the wind on one side of the track and takes away from it on the other. The stress on the sea is ' + tex(fx(k, 4) + '\\,V^2') +
          ' N/m², with the wind over the water in m/s. Right and left are meant for someone who looks the way the storm moves. Fill in the winds over the water to the nearest whole number and the stresses to two decimal places.',
        header: ['Side of the track', 'Wind over the water (m/s)', 'Stress on the water (N/m²)'], rows: [['Right', a6Cell(right, 0), a6Cell(S(right), 2)], ['Left', a6Cell(left, 0), a6Cell(S(left), 2)]],
        hints: ['Which way does the air turn around a low in this hemisphere? On one side it blows the way the storm moves.', 'Seen from above, air circles a low counterclockwise in the Northern Hemisphere and clockwise in the Southern.'],
        why: 'In the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere the air circles a low ' + (south ? 'clockwise' : 'counterclockwise') + ', so on the ' + (south ? 'left' : 'right') + ' it blows the way the storm moves: ' + tex(V + ' + ' + c + ' = ' + hi) + ' m/s there and ' + tex(V + ' - ' + c + ' = ' + lo) + ' m/s on the other side. The stresses are ' + tex(fx(k, 4) + ' \\times ' + hi + '^2 = ' + fx(S(hi), 2)) + ' and ' + tex(fx(k, 4) + ' \\times ' + lo + '^2 = ' + fx(S(lo), 2)) +
          ' N/m²: the wind on the stronger side is ' + fx(hi / lo, 1) + ' times as fast and pushes the water ' + fx(hi * hi / lo / lo, 1) + ' times as hard.',
        meta: { kind: kind, py: '[' + (south ? V + ' - ' + c : V + ' + ' + c) + ', ' + k + ' * (' + V + ' ** 2 + ' + c + ' ** 2 ' + (south ? '-' : '+') + ' 2 * ' + V + ' * ' + c + '), ' + (south ? V + ' + ' + c : V + ' - ' + c) + ', ' + k + ' * (' + V + ' ** 2 + ' + c + ' ** 2 ' + (south ? '+' : '-') + ' 2 * ' + V + ' * ' + c + ')]' } });
    }
    // the right ratio; then the width alone, the depths used the wrong way round, and the depths alone
    const L1 = r.step(20, 60, 5), h1 = r.step(24, 50, 2), L2 = r.step(70, 180, 10), h2 = r.step(10, 22, 1), w = L2 / L1, d = h1 / h2, right = w * d, wrong = [w, w / d, d];
    if (w < 1.6 || right > 14 || !spread(wrong.concat([right]), 0.12)) again();
    const say = function (x) { return 'About ' + fx(x, 1) + ' times as high'; };
    return mc(r, { prompt: 'The same hurricane wind blows toward the shore over two shelves. One is ' + L1 + ' km wide with water ' + h1 + ' m deep on average, and the other is ' + L2 + ' km wide with water ' + h2 + ' m deep. The wind piles the water up until the slope of the surface is ' + tex('\\tau/(\\rho g h)') + ', where ' + tex('\\tau') + ' is the stress of the wind and ' + tex('h') +
        ' the depth. How high does the wind raise the sea at the shore of the broad shelf, compared with the narrow one?',
      right: say(right), wrong: wrong.map(say),
      hints: ['The slope tells how fast the surface climbs toward the shore. The width tells how far it climbs.', 'The rise is the slope times the width, so it goes as the width over the depth.'],
      why: 'The rise goes as the width over the depth: ' + tex('\\dfrac{' + L2 + '/' + h2 + '}{' + L1 + '/' + h1 + '} = ' + fx(right, 1)) + '. The broad shelf gives the wind ' + fx(w, 1) + ' times the distance to push over, and its shallow water makes the slope ' + fx(d, 1) + ' times as steep.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A7, atmospheric measurement: accuracy, spread and lag of a sensor, the range and speed limits of a radar, rain from reflectivity
  // ---------------------------------------------------------------------------------------------------------------------
  // a number in text with a true minus sign, with a plus sign when it is asked for; thousands marked in text and in math
  const a7T = function (x, d, plus) { return (plus && x > 0 ? '+' : '') + fx(x, d == null ? 1 : d).replace('-', '−'); };
  const a7N = function (x) { return x.toLocaleString('en-US'); };
  const a7M = function (x) { return a7N(x).replace(/,/g, '{,}'); };
  const a7P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  const a7List = function (xs) { return xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a7Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // sensors read five times where the truth is known: [words, true value, unit, size of a typical scatter]
  const a7Tests = [
    ['A thermometer stands in a stirred bath that is held at 5.0 °C.', 5, '°C', 0.3],
    ['A barometer stands beside a standard instrument that holds steady at 1002.4 hPa.', 1002.4, 'hPa', 0.4],
    ['A humidity sensor sits in a chamber that is held at 75.0% relative humidity.', 75, '%', 1.2],
    ['An anemometer turns in a wind tunnel that is held at 12.0 m/s.', 12, 'm/s', 0.3],
    ['A thermometer stands in a tank that is held at 25.0 °C.', 25, '°C', 0.3]
  ];
  // a sensor that is moved to another place: [the sensor, words before and after its time constant, unit, start, end, time constant in s]
  const a7Moves = [
    ['A thermometer', 'is carried from a heated hut at ', ' out into air at ', ' °C', [17, 23, 0.5], [-15, 4, 0.5], [30, 95, 5]],
    ['A thermometer on a car', 'comes out of a long tunnel, where the air is at ', ', into air at ', ' °C', [13, 18, 0.5], [24, 36, 0.5], [20, 60, 2]],
    ['The humidity sensor of a balloon', 'leaves a cloud, where it reads ', ', and enters dry air at ', '%', [96, 100, 1], [12, 40, 1], [10, 45, 1]],
    ['A thermometer in a shelter', 'stands in air that a gust front cools at once from ', ' to ', ' °C', [27, 34, 0.5], [15, 21, 0.5], [40, 130, 5]]
  ];
  G['A7-01'] = function (r) {
    const kind = r.pick(['mean, bias and spread', 'reading on the way', 'time to wait', 'time constant', 'fit for service']);
    if (kind === 'mean, bias and spread') {
      const s = r.pick(a7Tests), off = s[3] * r.pick([-1, 1]) * r.step(0.6, 2.4, 0.1), x = [1, 2, 3, 4, 5].map(function () { return roundTo(s[1] + off + s[3] * r.step(-1.4, 1.4, 0.1), 1); }), m = E().mean(x), b = m - s[1], sd = E().stdev(x), q = E().sum(x.map(function (v) { return Math.pow(v - m, 2); }));
      if (Math.abs(b) < 0.1 || sd < 0.12) again();
      return tb({ prompt: s[0] + ' Five readings give ' + a7List(x.map(function (v) { return a7T(v) + (s[2] === '%' ? '%' : ''); })) + (s[2] === '%' ? '' : ' ' + s[2]) + '. Fill in the mean, the bias with its sign, and the standard deviation, with ' + tex('n - 1') + ' in the denominator, each to two decimal places.',
        header: ['Quantity', 'Value (' + s[2] + ')'], rows: [['Mean of the readings', a7Cell(m, 2)], ['Bias', a7Cell(b, 2)], ['Standard deviation', a7Cell(sd, 2)]],
        hints: ['The bias compares the mean with the truth. The spread compares the readings with one another.', tex('s = \\sqrt{\\dfrac{\\sum (x - \\bar{x})^2}{n - 1}}') + ', with the mean of the readings and not the true value.'],
        why: 'The mean is ' + a7T(m, 2) + ' and the bias ' + tex(fx(m, 2) + ' - ' + fx(s[1], 1) + ' = ' + fx(b, 2)) + '. The squared differences from the mean add up to ' + fx(q, 3) + ', so ' + tex('s = \\sqrt{' + fx(q, 3) + '/4} = ' + fx(sd, 2)) + '. ' + (Math.abs(b) > sd ? 'The bias is the larger fault here, and a calibration can take it away.' : 'The scatter is the larger fault here. A calibration cannot take it away, but averaging many readings makes it smaller.'),
        meta: { kind: kind, py: '[earth.mean(' + JSON.stringify(x) + '), earth.mean([v - ' + s[1] + ' for v in ' + JSON.stringify(x) + ']), earth.stdev(' + JSON.stringify(x) + ')]' } });
    }
    const s = r.pick(a7Moves), y0 = r.step.apply(null, s[4]), y1 = r.step.apply(null, s[5]), tau = r.step.apply(null, s[6]), D = y0 - y1, u = s[3], say = function (y) { return a7T(y, u === '%' ? 0 : 1) + u; };
    const law = 'Its reading covers the share ' + tex('1 - e^{-t/\\tau}') + ' of the change in a time ' + tex('t') + '.';
    if (kind === 'reading on the way') {
      const t = Math.round(tau * r.step(0.4, 2.4, 0.1)), f = Math.exp(-t / tau), y = y1 + D * f;
      if (Math.abs(y) < 0.4) again();
      return num({ prompt: s[0] + ' has a time constant of ' + tex('\\tau = ' + tau) + ' s. It ' + s[1] + say(y0) + s[2] + say(y1) + '. ' + law + ' What does it read ' + t + ' s later? Answer in ' + (u === '%' ? 'percent' : '°C') + ' to one decimal place' + (y < 3 ? ', with a minus sign if it is below zero.' : '.'),
        answer: y, dp: 1, tol: 0.1, unit: u.trim(), hints: ['How much of the change is still missing after that time?', 'The reading is the new value plus what is left of the difference: ' + tex('y = y_\\mathrm{new} + (y_\\mathrm{old} - y_\\mathrm{new})\\,e^{-t/\\tau}') + '.'],
        why: 'The share still missing is ' + tex('e^{-' + t + '/' + tau + '} = ' + fx(f, 4)) + ', so it reads ' + tex(fx(y1, u === '%' ? 0 : 1) + (D < 0 ? ' - ' : ' + ') + fx(Math.abs(D), u === '%' ? 0 : 1) + ' \\times ' + fx(f, 4) + ' = ' + fx(y, 1)) + u + '. It is still ' + fx(Math.abs(y - y1), 1) + u.replace('%', ' percentage points') + ' away from the truth.',
        meta: { kind: kind, py: y0 + ' - (' + y0 + ' - (' + y1 + ')) * (1 - math.exp(-' + t + ' / ' + tau + '))' } });
    }
    if (kind === 'time to wait') {
      const near = u === '%' ? r.pick([1, 2, 5]) : r.pick([0.2, 0.3, 0.5, 1]), t = tau * Math.log(Math.abs(D) / near), k = t / tau;
      if (t < 20) again();
      return num({ prompt: s[0] + ' has a time constant of ' + tex('\\tau = ' + tau) + ' s. It ' + s[1] + say(y0) + s[2] + say(y1) + '. ' + law + ' How long does it take until the reading is within ' + (u === '%' ? near + ' percentage point' + (near === 1 ? '' : 's') : fx(near, 1) + ' °C') + ' of the truth? Answer in seconds, to the nearest second.',
        answer: t, dp: 0, tol: 1, unit: 's', hints: ['The difference between the reading and the truth dies away as ' + tex('e^{-t/\\tau}') + '. How large is it at the start, and how large may it be at the end?', tex('t = \\tau\\,\\ln\\dfrac{\\text{difference at the start}}{\\text{difference allowed}}') + '.'],
        why: tex('t = ' + tau + ' \\times \\ln\\dfrac{' + fx(Math.abs(D), u === '%' ? 0 : 1) + '}{' + near + '} = ' + tau + ' \\times ' + fx(k, 3) + ' = ' + fx(t, 0)) + ' s, or ' + fx(k, 1) + ' time constants. After one time constant 37% of the difference is still there.',
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + Math.abs(D) + ' * math.exp(-t / ' + tau + ') - ' + near + ', 0, 5000)' } });
    }
    if (kind === 'time constant') {
      const t = Math.round(tau * r.step(0.5, 2, 0.1)), y = roundTo(y1 + D * Math.exp(-t / tau), 1), q = D / (y - y1), T = t / Math.log(q);
      return num({ prompt: s[0] + ' ' + s[1] + say(y0) + s[2] + say(y1) + '. After ' + t + ' s it reads ' + a7T(y) + u + '. ' + law + ' What is its time constant ' + tex('\\tau') + '? Answer in seconds to three significant figures.',
        answer: T, sf: 3, unit: 's', hints: ['Compare the difference from the truth at the start with the difference that is left.', tex('e^{-t/\\tau}') + ' is the share that is left. Take the natural logarithm of it.'],
        why: 'The difference fell from ' + fx(Math.abs(D), 1) + ' to ' + fx(Math.abs(y - y1), 1) + ', so ' + tex('\\tau = \\dfrac{' + t + '}{\\ln(' + fx(Math.abs(D), 1) + '/' + fx(Math.abs(y - y1), 1) + ')} = \\dfrac{' + t + '}{' + fx(Math.log(q), 4) + '} = ' + sg(T, 3)) + ' s. A sensor in a stronger wind would follow faster, because the time constant falls as the air moves faster past it.',
        meta: { kind: kind, py: 'earth.solve(lambda T: (' + y0 + ' - (' + y1 + ')) * math.exp(-' + t + ' / T) - (' + y + ' - (' + y1 + ')), 1, 5000)' } });
    }
    // a sensor judged by two limits: which of its two faults is too large
    const T = r.pick(a7Tests), lim = T[2] === '%' ? [2, 1.5] : T[2] === 'hPa' ? [0.4, 0.3] : [0.3, 0.2], badB = r.int(0, 1) === 1, badS = r.int(0, 1) === 1, sg1 = r.pick([-1, 1]);
    const off = sg1 * lim[0] * (badB ? r.step(1.6, 2.8, 0.1) : r.step(0, 0.5, 0.1)), w = lim[1] * (badS ? 1.9 : 0.5), x = [1, 2, 3, 4, 5].map(function () { return roundTo(T[1] + off + w * r.step(-1.5, 1.5, 0.1), 1); }), m = E().mean(x), b = m - T[1], sd = E().stdev(x);
    if (badB ? Math.abs(b) < 1.35 * lim[0] : Math.abs(b) > 0.7 * lim[0]) again();
    if (badS ? sd < 1.35 * lim[1] : sd > 0.75 * lim[1]) again();
    const tell = function (p, q) { return p && q ? 'Its bias and its spread are both too large.' : p ? 'Its bias is too large, and its spread is within the limit.' : q ? 'Its bias is within the limit, and its spread is too large.' : 'Its bias and its spread are both within the limits.'; };
    const unit = function (v, d, plus) { return a7T(v, d, plus) + (T[2] === '%' ? ' percentage points' : ' ' + T[2]); };
    return mc(r, { prompt: T[0] + ' Five readings give ' + a7List(x.map(function (v) { return a7T(v) + (T[2] === '%' ? '%' : ''); })) + (T[2] === '%' ? '' : ' ' + T[2]) + '. A network accepts a sensor whose bias is no larger than ' + unit(lim[0], 1) + ', up or down, and whose standard deviation, with ' + tex('n - 1') + ', is no larger than ' + unit(lim[1], 1) + '. What do the readings say about this one?',
      right: tell(badB, badS), wrong: [tell(badB, !badS), tell(!badB, badS), tell(!badB, !badS)],
      hints: ['Judge the two faults one at a time: how far the mean lies from the truth, and how far the readings lie from one another.', 'Work out the mean first. The standard deviation is measured from that mean, not from the true value.'],
      why: 'The mean is ' + a7T(m, 2) + ', a bias of ' + unit(b, 2, true) + ', and the standard deviation is ' + unit(sd, 2) + '. ' + (badB && badS ? 'A calibration would cure the first fault and leave the second.' : badB ? 'So steady an error can be taken out by calibration.' : badS ? 'No correction takes scatter away; only the average of many readings makes it smaller.' : 'The sensor can go into service as it is.'),
      meta: { kind: kind } });
  };

  const a7Light = tex('3.00\\times10^8\\ \\mathrm{m/s}');
  // the bands of weather radars: wavelength in cm
  const a7Bands = [[10, 11, 0.1], [5.3, 5.7, 0.1], [3.1, 3.3, 0.1]];
  G['A7-04'] = function (r) {
    const kind = r.pick(['echo time', 'storm in the wrong place', 'range against speed', 'two settings', 'setting that serves both']);
    if (kind === 'echo time') {
      if (r.int(0, 1)) {
        const t = r.int(120, 1380), d = 0.15 * t;
        return num({ prompt: 'A weather radar sends out a pulse. The echo of ' + r.pick(['a shower', 'a snow squall', 'a line of storms']) + ' comes back ' + a7N(t) + ' μs later. Radio waves travel at ' + a7Light + ', and 1 μs is ' + tex('10^{-6}') + ' s. How far away is it? Answer in kilometers to one decimal place.',
          answer: d, dp: 1, unit: 'km', hints: ['Where was the wave halfway through that time?', 'The wave covers the distance twice, so ' + tex('r = ct/2') + '.'],
          why: tex('r = \\dfrac{3.00\\times10^8 \\times ' + a7M(t) + '\\times10^{-6}}{2} = ' + a7M(150 * t)) + ' m, or ' + fx(d, 1) + ' km. Without the 2 the result would be the whole trip, out and back.',
          meta: { kind: kind, py: '3e8 * (' + t + 'e-6 / 2) / 1000' } });
      }
      const d = r.step(24, 228, 1), t = d / 0.15;
      return num({ prompt: r.pick(['A shower', 'A snow squall', 'A line of storms']) + ' stands ' + d + ' km from a weather radar. Radio waves travel at ' + a7Light + '. How long after a pulse leaves the radar does its echo come back? Answer in microseconds, to the nearest whole number.',
        answer: t, dp: 0, unit: 'μs', hints: ['The wave must reach the rain and return.', tex('t = 2r/c') + ', with the range in meters. One second is a million microseconds.'],
        why: tex('t = \\dfrac{2 \\times ' + a7M(d * 1000) + '}{3.00\\times10^8} = ' + tsg(t * 1e-6, 4)) + ' s, or ' + a7N(Math.round(t)) + ' μs. Every 150 m of range adds one microsecond.',
        meta: { kind: kind, py: '2 * ' + d + ' / 0.3' } });
    }
    if (kind === 'storm in the wrong place') {
      const f = r.step(700, 1300, 10), R = 150000 / f, d = r.int(Math.ceil(R) + 12, Math.min(290, Math.floor(1.9 * R))), x = d - R;
      return num({ prompt: 'A weather radar sends out ' + a7N(f) + ' pulses a second. ' + r.pick(['A tall storm', 'A line of tall storms', 'A band of heavy rain']) + ' stands ' + d + ' km away. Its echo returns only after the next pulse has left, and the radar takes it for an echo of that pulse. Radio waves travel at ' + a7Light + '. At what distance does the radar show it? Answer in kilometers to one decimal place.',
        answer: x, dp: 1, unit: 'km', hints: ['How far out can an echo come from and still return before the next pulse leaves?', 'The unambiguous range is ' + tex('c/(2\\,\\mathrm{PRF})') + ', with PRF the number of pulses a second. An echo from beyond it appears that much too close.'],
        why: 'The unambiguous range is ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(f) + '} = ' + a7M(Math.round(1000 * R))) + ' m, or ' + fx(R, 1) + ' km, so the storm appears at ' + tex(d + ' - ' + fx(R, 1) + ' = ' + fx(d - roundTo(R, 1), 1)) + ' km. If the radar changed its pulse rate, this false echo would jump while the true ones stayed in place.',
        meta: { kind: kind, py: '((2 * ' + d + 'e3 / 3e8) - 1 / ' + f + ') * 3e8 / 2 / 1000' } });
    }
    if (kind === 'range against speed') {
      const band = r.pick([a7Bands[0], a7Bands[0], a7Bands[1]]), lam = r.step.apply(null, band), k = 3e8 * lam / 100 / 8, back = r.int(0, 1) === 1;
      if (back) {
        const v = r.int(lam > 8 ? 18 : 10, lam > 8 ? 38 : 24), R = k / v / 1000;
        return num({ prompt: 'A Doppler radar works at a wavelength of ' + fx(lam, 1) + ' cm. Its pulses come just often enough to measure speeds of up to ' + v + ' m/s, toward it or away from it, without folding. Radio waves travel at ' + a7Light + '. Out to what distance does it show every echo in its true place? Answer in kilometers to one decimal place.',
          answer: R, dp: 1, tol: 0.1, unit: 'km', hints: ['One number ties the two limits together: how many pulses the radar sends out in a second.', 'Find it from ' + tex('v_\\mathrm{max} = \\mathrm{PRF}\\,\\lambda/4') + ', then use ' + tex('r_\\mathrm{max} = c/(2\\,\\mathrm{PRF})') + '.'],
          why: tex('\\mathrm{PRF} = \\dfrac{4 \\times ' + v + '}{' + fx(lam / 100, 3) + '} = ' + a7M(roundTo(400 * v / lam, 1))) + ' pulses a second, and ' + tex('r_\\mathrm{max} = \\dfrac{3.00\\times10^8}{2 \\times ' + a7M(roundTo(400 * v / lam, 1)) + '} = ' + a7M(Math.round(1000 * R))) + ' m, or ' + fx(R, 1) + ' km. A radar that must measure faster winds has to put up with a shorter range.',
          meta: { kind: kind, py: '3e8 * ' + lam + ' / 100 / (8 * ' + v + ') / 1000' } });
      }
      const X = r.step(90, 230, 5), v = k / (X * 1000), f = 150000 / X;
      return num({ prompt: 'A Doppler radar works at a wavelength of ' + fx(lam, 1) + ' cm. It must show every echo out to ' + X + ' km in its true place, and sends out its pulses as often as that allows. Radio waves travel at ' + a7Light + '. What is the greatest speed, toward it or away from it, that it can then measure without folding? Answer in m/s to one decimal place.',
        answer: v, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Each pulse must have time to travel to the farthest echo and back before the next one leaves. How many pulses a second does that allow?', 'From ' + tex('r_\\mathrm{max} = c/(2\\,\\mathrm{PRF})') + ' find the pulse rate, then use ' + tex('v_\\mathrm{max} = \\mathrm{PRF}\\,\\lambda/4') + '.'],
        why: tex('\\mathrm{PRF} = \\dfrac{3.00\\times10^8}{2 \\times ' + a7M(X * 1000) + '} = ' + a7M(roundTo(f, 1))) + ' pulses a second, and ' + tex('v_\\mathrm{max} = \\dfrac{' + a7M(roundTo(f, 1)) + ' \\times ' + fx(lam / 100, 3) + '}{4} = ' + fx(v, 1)) + ' m/s. ' + (v < 25 ? 'Many storms bring faster winds than this, so their speeds will fold.' : 'Only the strongest storms bring faster winds than this.'),
        meta: { kind: kind, py: '3e8 / ' + X + 'e3 * (' + lam + ' / 100) / 8' } });
    }
    if (kind === 'two settings') {
      const lam = r.step.apply(null, r.pick([a7Bands[0], a7Bands[1], a7Bands[2]])), f = [r.step(320, 560, 10), r.step(850, 1300, 10)], A = f.map(function (x) { return { f: x, R: 150000 / x, v: x * lam / 400 }; });
      return tb({ prompt: 'A Doppler radar with a wavelength of ' + fx(lam, 1) + ' cm can send out its pulses slowly or fast. Radio waves travel at ' + a7Light + '. For each setting fill in the greatest distance at which echoes appear in their true place, in kilometers to one decimal place, and the greatest speed that is measured without folding, in m/s to two decimal places.',
        header: ['Pulses a second', 'Unambiguous range (km)', 'Largest speed (m/s)'], rows: A.map(function (a) { return [a7N(a.f), a7Cell(a.R, 1), a7Cell(a.v, 2)]; }),
        hints: ['An echo must be back before the next pulse leaves. That sets the range.', tex('r_\\mathrm{max} = \\dfrac{c}{2\\,\\mathrm{PRF}}') + ' and ' + tex('v_\\mathrm{max} = \\dfrac{\\mathrm{PRF}\\,\\lambda}{4}') + ', with the wavelength in meters.'],
        why: A.map(function (a) { return 'With ' + a7N(a.f) + ' pulses: ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(a.f) + '} = ' + a7M(Math.round(1000 * a.R))) + ' m, or ' + fx(a.R, 1) + ' km, and ' + tex('\\dfrac{' + a7M(a.f) + ' \\times ' + fx(lam / 100, 3) + '}{4} = ' + fx(a.v, 2)) + ' m/s. '; }).join('') +
          'What one setting gains in range it loses in speed. That is why many weather radars scan the same sky with both.',
        meta: { kind: kind, py: '[x for f in (' + f.join(', ') + ') for x in (0.5 * 3e8 * (1 / f) / 1000, earth.nyquist(f, ' + lam + '))]' } });
    }
    // the right setting, then three of the five that fail: too many pulses (too little range), too few (too little speed), or a short wavelength (too little speed)
    const L = r.step.apply(null, a7Bands[0]), l = r.step.apply(null, a7Bands[1]), f = r.step(850, 1500, 50), fast = f + r.step(300, 650, 50), slow = f - r.step(250, 500, 50), range = function (q) { return 150000 / q[0]; }, speed = function (q) { return q[0] * q[1] / 400; };
    const X = 5 * Math.floor(range([f, L]) * r.step(0.82, 0.93, 0.01) / 5), V = Math.floor(speed([f, L]) * r.step(0.82, 0.93, 0.01)), bad = r.shuffle([[f, l], [fast, L], [slow, L], [fast, l], [slow, l]]).slice(0, 3);
    if (range([fast, L]) > 0.93 * X || speed([slow, L]) > 0.93 * V || speed([f, l]) > 0.93 * V || slow < 400 || !bad.some(function (q) { return range(q) < X; }) || !bad.some(function (q) { return range(q) > X; })) again();
    const say = function (q) { return a7N(q[0]) + ' pulses a second at a wavelength of ' + fx(q[1], 1) + ' cm'; };
    return mc(r, { prompt: 'A Doppler radar for ' + r.pick(['an airport', 'a coast where tropical storms come ashore', 'a wide plain with violent storms']) + ' must show every echo out to ' + X + ' km in its true place and measure speeds of up to ' + V + ' m/s without folding. Radio waves travel at ' + a7Light + '. Which setting does both?',
      right: say([f, L]), wrong: bad.map(say),
      hints: ['Test each setting against both demands. The range depends only on the number of pulses a second.', 'The limits are ' + tex('c/(2\\,\\mathrm{PRF})') + ' for the range and ' + tex('\\mathrm{PRF}\\,\\lambda/4') + ' for the speed.'],
      why: 'With ' + a7N(f) + ' pulses a second at ' + fx(L, 1) + ' cm the limits are ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(f) + '}') + ' m, or ' + fx(range([f, L]), 0) + ' km, and ' + tex('\\dfrac{' + a7M(f) + ' \\times ' + fx(L / 100, 3) + '}{4} = ' + fx(speed([f, L]), 1)) + ' m/s. The others reach ' +
        bad.map(function (q, i) { return (i === 2 ? 'and ' : '') + fx(range(q), 0) + ' km and ' + fx(speed(q), 1) + ' m/s (' + a7N(q[0]) + ' pulses, ' + fx(q[1], 1) + ' cm)'; }).join(', ') + '. Each of them misses at least one demand.',
      meta: { kind: kind } });
  };

  // the two relations of the lesson: [a, b, as math]
  const a7Z = [[300, 1.4, tex('Z = 300R^{1.4}')], [200, 1.6, tex('Z = 200R^{1.6}')]];
  const a7Units = 'Here ' + tex('Z') + ' is in mm⁶/m³ and ' + tex('R') + ' in mm/h, and radars report ' + tex('10\\log_{10} Z') + ' in dBZ.';
  const a7R = function (dbz, z) { return Math.pow(Math.pow(10, dbz / 10) / z[0], 1 / z[1]); };
  const a7Sum = function (dbz, z, R) { return tex('\\left(\\dfrac{10^{' + fx(dbz / 10, 2).replace(/0$/, '') + '}}{' + z[0] + '}\\right)^{1/' + z[1] + '} = ' + R); };
  G['A7-07'] = function (r) {
    const kind = r.pick(['hail limit', 'five scans', 'radar out of tune', 'two relations', 'which relation fits']);
    if (kind === 'hail limit') {
      const cap = r.pick([51, 53, 53, 55]), z = r.int(45, 64), t = r.int(5, 24), used = Math.min(z, cap), R = a7R(used, a7Z[0]), d = R * t / 60, full = a7R(z, a7Z[0]) * t / 60;
      if (Math.abs(z - cap) < 2 || fx(roundTo(R, 1) * t / 60, 1) !== fx(d, 1)) again();
      return num({ prompt: 'To turn echoes into rain, a radar uses ' + a7Z[0][2] + '. ' + a7Units + ' Because hail sends back far more than rain does, it counts every echo above ' + cap + ' dBZ as if it were ' + cap + ' dBZ. The core of a storm with an echo of ' + z + ' dBZ stands over ' + r.pick(['a village', 'a reservoir', 'a rain gauge']) + ' for ' + t + ' minutes. How much rain does the radar add up there in that time? Answer in millimeters to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: 'mm', hints: ['Which reflectivity goes into the relation here: the one that was measured, or the limit?', tex('R = (Z/300)^{1/1.4}') + ' gives millimeters per hour. Multiply by the minutes over 60.'],
        why: (z > cap ? 'The echo is above the limit, so ' + cap + ' dBZ counts: ' : 'The echo is below the limit, so it counts in full: ') + a7Sum(used, a7Z[0], fx(R, 1)) + ' mm/h, and ' + tex(fx(R, 1) + ' \\times ' + t + '/60 = ' + fx(d, 1)) + ' mm. ' + (z > cap ? 'Without the limit the radar would claim ' + fx(full, 1) + ' mm, much of it an effect of ice and not of rain.' : 'At the limit of ' + cap + ' dBZ the rate would be ' + fx(a7R(cap, a7Z[0]), 0) + ' mm/h, the most that this radar ever reports.'),
        meta: { kind: kind, py: 'earth.rain_rate(min(' + z + ', ' + cap + '), 300, 1.4) * ' + t + ' / 60' } });
    }
    if (kind === 'five scans') {
      const rel = r.pick([a7Z[0], a7Z[0], a7Z[1]]), dt = r.pick([4, 5, 6, 10]), top = r.int(42, 50), z = [top - r.int(8, 16), top - r.int(2, 7), top, top - r.int(3, 8), top - r.int(9, 18)], R = z.map(function (x) { return a7R(x, rel); }), d = E().sum(R) * dt / 60, m = E().mean(z), flat = a7R(m, rel) * 5 * dt / 60;
      if (z[1] === z[3] || fx(E().sum(R.map(function (x) { return roundTo(x, 1); })) * dt / 60, 1) !== fx(d, 1)) again();
      return num({ prompt: 'A radar looks at a small river basin every ' + dt + ' minutes. As a storm crosses it, five scans in a row show ' + a7List(z) + ' dBZ. Let each scan stand for ' + dt + ' minutes, and use ' + rel[2] + '. ' + a7Units + ' How much rain falls on the basin in these ' + 5 * dt + ' minutes? Answer in millimeters to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: 'mm', hints: ['Rain adds up, and decibels do not. Turn each scan into a rain rate first.', 'Add the five rates and multiply by ' + dt + '/60 of an hour.'],
        why: 'The rates are ' + a7List(R.map(function (x) { return fx(x, 1); })) + ' mm/h, and ' + tex('(' + R.map(function (x) { return fx(x, 1); }).join(' + ') + ') \\times ' + dt + '/60 = ' + fx(d, 1)) + ' mm. The average of the five reflectivities, ' + fx(m, 1) + ' dBZ, would give only ' + fx(flat, 1) + ' mm, because the strongest echoes bring far more than their share.',
        meta: { kind: kind, py: 'sum(earth.rain_rate(z, ' + rel[0] + ', ' + rel[1] + ') for z in ' + JSON.stringify(z) + ') / (60 / ' + dt + ')' } });
    }
    if (kind === 'radar out of tune') {
      const rel = r.pick(a7Z), e = r.step(1, 4.5, 0.5), low = r.int(0, 1) === 1, f = Math.pow(10, (low ? -1 : 1) * e / (10 * rel[1])), p = 100 * Math.abs(f - 1);
      return num({ prompt: 'A check against a metal sphere of known size shows that a radar reads every echo ' + fx(e, 1) + ' dB too ' + (low ? 'weak' : 'strong') + '. Its rain rates come from ' + rel[2] + '. ' + a7Units + ' By what percentage are its rain rates too ' + (low ? 'low' : 'high') + '? Answer in percent to one decimal place.',
        answer: p, dp: 1, tol: 0.1, unit: '%', hints: ['An error in decibels is a factor in ' + tex('Z') + ', the same for weak and strong echoes.', 'The factor in ' + tex('Z') + ' is ' + tex('10^{' + (low ? '-' : '') + '\\Delta/10}') + ', with ' + tex('\\Delta') + ' the error in dB. The rain rate changes by its power ' + tex('1/' + rel[1]) + '.'],
        why: 'The rain rates come out ' + tex('10^{' + (low ? '-' : '') + fx(e / 10, 2) + '/' + rel[1] + '} = ' + fx(f, 4)) + ' times the true ones, which is ' + fx(p, 1) + '% too ' + (low ? 'low' : 'high') + '. The error is a share of the rain, so it does the most harm in the heaviest storms.',
        meta: { kind: kind, py: '100 * abs(earth.rain_rate(40 ' + (low ? '-' : '+') + ' ' + e + ', ' + rel[0] + ', ' + rel[1] + ') / earth.rain_rate(40, ' + rel[0] + ', ' + rel[1] + ') - 1)' } });
    }
    if (kind === 'two relations') {
      const s = r.pick([['Steady rain from a warm front', 'Thunderstorm on a summer evening'], ['Rain behind a squall line', 'Core of the squall line']]), z = [r.int(24, 33), r.int(42, 52)], A = z.map(function (x) { return [a7R(x, a7Z[0]), a7R(x, a7Z[1])]; });
      return tb({ prompt: 'Two relations between reflectivity and rain are in common use: ' + a7Z[0][2] + ' for storms and ' + a7Z[1][2] + ' for steady rain. ' + a7Units + ' Fill in the rain rate that each relation gives for the two echoes, in mm/h to one decimal place.',
        header: ['Echo', 'Reflectivity (dBZ)', 'From ' + a7Z[0][2] + ' (mm/h)', 'From ' + a7Z[1][2] + ' (mm/h)'], rows: z.map(function (x, i) { return [s[i], String(x), a7Cell(A[i][0], 1), a7Cell(A[i][1], 1)]; }),
        hints: ['Undo the logarithm first: ' + tex('Z = 10^{\\mathrm{dBZ}/10}') + '.', 'Then ' + tex('R = (Z/300)^{1/1.4}') + ' or ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: z.map(function (x, i) { return 'At ' + x + ' dBZ: ' + a7Sum(x, a7Z[0], fx(A[i][0], 1)) + ' and ' + a7Sum(x, a7Z[1], fx(A[i][1], 1)) + ' mm/h. '; }).join('') + 'The two relations agree near 37 dBZ. Below that the first gives less rain than the second, and above it more.',
        meta: { kind: kind, py: '[earth.rain_rate(z, a, b) for z in (' + z.join(', ') + ') for a, b in ((300, 1.4), (200, 1.6))]' } });
    }
    // which relation comes closer to a gauge, and on which side of it: the two judgments give four statements
    const z = r.pick([r.int(24, 31), r.int(43, 51), r.int(43, 51)]), t = z < 35 ? r.pick([60, 90, 120, 150]) : r.pick([12, 15, 18, 20, 24, 30]), a = a7R(z, a7Z[0]) * t / 60, b = a7R(z, a7Z[1]) * t / 60, gap = Math.abs(a - b), lo = Math.min(a, b), g = roundTo(r.pick([lo - gap * r.step(0.3, 1.2, 0.1), lo + gap * r.step(0.15, 0.35, 0.05), lo + gap * r.step(0.65, 0.85, 0.05), lo + gap * r.step(1.3, 2.2, 0.1)]), 1);
    const first = Math.abs(a - g) < Math.abs(b - g), high = (first ? a : b) > g;
    if (g < 1 || Math.abs(Math.abs(a - g) - Math.abs(b - g)) < 0.25 * gap || Math.abs((first ? a : b) - g) < 0.12 || fx(a, 1) === fx(g, 1) || fx(b, 1) === fx(g, 1)) again();
    const say = function (p, q) { return a7Z[p ? 0 : 1][2] + ' comes closer, and it gives too ' + (q ? 'much' : 'little') + ' rain.'; };
    return mc(r, { prompt: 'The radar echo above a rain gauge holds steady at ' + z + ' dBZ for ' + t + ' minutes, and the gauge catches ' + fx(g, 1) + ' mm in that time. Compare two relations with it: ' + a7Z[0][2] + ' and ' + a7Z[1][2] + '. ' + a7Units + ' Which statement is true?',
      right: say(first, high), wrong: [say(first, !high), say(!first, high), say(!first, !high)],
      hints: ['Turn the echo into a depth of rain twice, once with each relation.', 'The depth is the rain rate times the minutes over 60. Then compare both depths with the gauge.'],
      why: 'The first relation gives ' + tex(fx(a7R(z, a7Z[0]), 2) + ' \\times ' + t + '/60 = ' + fx(a, 1)) + ' mm and the second ' + tex(fx(a7R(z, a7Z[1]), 2) + ' \\times ' + t + '/60 = ' + fx(b, 1)) + ' mm, against ' + fx(g, 1) + ' mm in the gauge. One gauge does not settle which relation is better: the sizes of the drops change from storm to storm.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // A8, atmospheric chemistry: measures of composition, one-box models and lifetimes, the smoke of an ordinary stack
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a8Gas = tex('R = 8.314\\ \\mathrm{J\\,mol^{-1}K^{-1}}'), a8Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K', a8Avo = tex('N_\\mathrm{A} = 6.022\\times10^{23}\\ \\mathrm{mol^{-1}}');
  const a8Base = a8Gas + ' and ' + a8Zero + '. One hectopascal is 100 Pa';
  // a temperature in text with a true minus sign; thousands marked in text and in math; moles of air in a cubic meter
  const a8C = function (t, d) { return fx(t, d == null ? 0 : d).replace('-', '−') + ' °C'; };
  const a8N = function (x) { return x.toLocaleString('en-US'); };
  const a8M = function (x) { return a8N(x).replace(/,/g, '{,}'); };
  const a8Mol = function (p, t) { return 100 * p / (8.314 * (t + 273.15)); };
  const a8MolTex = function (p, t) { return tex('\\dfrac{' + a8M(100 * p) + '}{8.314 \\times ' + fx(t + 273.15, 2) + '} = ' + fx(a8Mol(p, t), 2)) + ' mol'; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a8Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // gases of the lower air: [name, molar mass in g/mol, where it is measured, mixing ratio in ppb, temperature in °C]
  const a8Gases = [
    ['ozone', 48.0, 'downwind of a large city on a hot afternoon', [45, 115, 1], [25, 36, 1]],
    ['nitrogen dioxide', 46.0, 'beside a busy road', [14, 88, 1], [-3, 24, 1]],
    ['sulfur dioxide', 64.1, 'downwind of a smelter', [8, 75, 1], [4, 27, 1]],
    ['carbon monoxide', 28.0, 'in a narrow street at rush hour', [250, 950, 10], [1, 22, 1]],
    ['ammonia', 17.0, 'beside a cattle farm', [12, 60, 1], [10, 28, 1]]
  ];
  G['A8-01'] = function (r) {
    const kind = r.pick(['mass from mixing ratio', 'mixing ratio from mass', 'number density', 'two stations', 'rising air']);
    const g = r.pick(a8Gases), x = r.step.apply(null, g[3]), t = r.step.apply(null, g[4]), p = r.int(960, 1026), mass = 'The molar mass of ' + g[0] + ' is ' + fx(g[1], 1) + ' g/mol. ';
    if (kind === 'mass from mixing ratio') {
      const n = a8Mol(p, t), c = n * x * 1e-9 * g[1] * 1e6;
      return num({ prompt: 'The air ' + g[2] + ' holds ' + x + ' ppb of ' + g[0] + ' by volume, which means ' + x + ' molecules in every billion. The air is at ' + a8C(t) + ' and ' + p + ' hPa. ' + mass + 'Use ' + a8Base + '. What is the mass concentration of the gas? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['Start with one cubic meter of air. How many moles of all its gases does it hold?', 'The gas law gives ' + tex('n/V = p/(RT)') + '. Take the share of the gas, then multiply by its molar mass. One gram is ' + tex('10^6') + ' μg.'],
        why: 'A cubic meter of this air holds ' + a8MolTex(p, t) + '. So it holds ' + tex(fx(n, 2) + ' \\times ' + x + '\\times10^{-9} \\times ' + fx(g[1], 1) + ' = ' + tsg(c * 1e-6, 4)) + ' g of the gas, or ' + sg(c, 3) + ' μg/m³. ' + (g[1] > 40 ? 'In colder or denser air the same mixing ratio would weigh more.' : 'A heavier gas at the same mixing ratio would weigh more in proportion to its molar mass.'),
        meta: { kind: kind, py: '1e3 * ' + x + ' * ' + g[1] + ' / (8.314 * (' + t + ' + 273.15) / (' + p + ' * 100)) / 1e6' } });
    }
    if (kind === 'mixing ratio from mass') {
      const n = a8Mol(p, t), c = Number((n * x * g[1] / 1000).toPrecision(3)), y = c * 1000 / (n * g[1]);
      return num({ prompt: 'A monitor ' + g[2] + ' reports ' + a8Sg3(c) + ' μg/m³ of ' + g[0] + '. The air is at ' + a8C(t) + ' and ' + p + ' hPa. ' + mass + 'Use ' + a8Base + '. What is the mixing ratio of the gas by volume? Answer in ppb to three significant figures.',
        answer: y, sf: 3, unit: 'ppb', hints: ['A mixing ratio compares numbers of molecules, so turn the mass into moles first.', 'Divide the moles of the gas in a cubic meter by the moles of air in it, ' + tex('p/(RT)') + '. One part in a billion is ' + tex('10^{-9}') + '.'],
        why: 'The gas amounts to ' + tex('\\dfrac{' + tsg(c * 1e-6, 3) + '}{' + fx(g[1], 1) + '} = ' + tsg(c * 1e-6 / g[1], 4)) + ' mol in a cubic meter, and the air to ' + a8MolTex(p, t) + '. The ratio is ' + tex(tsg(y * 1e-9, 3)) + ', or ' + sg(y, 3) + ' ppb. The mass alone cannot be compared with a value from another height; the mixing ratio can.',
        meta: { kind: kind, py: 'earth.solve(lambda y: y * 1e-9 * ' + p + ' * 100 * ' + g[1] + ' * 1e6 / (8.314 * (' + t + ' + 273.15)) - ' + c + ', 0, 1e5)' } });
    }
    if (kind === 'number density') {
      if (r.int(0, 2) === 0) {
        // the other way round, for a radical that is counted in molecules
        const s = r.pick([['hydroxyl radicals', 'at noon over a tropical sea', [2, 9.5, 0.1], 1e6, [24, 30, 1]], ['hydroxyl radicals', 'at midday in a forest clearing', [1, 6, 0.1], 1e6, [16, 27, 1]], ['nitrate radicals', 'at night on a hillside above a city', [1.5, 9.5, 0.1], 1e8, [6, 20, 1]]]), N = r.step.apply(null, s[2]), T = r.step.apply(null, s[4]), air = a8Mol(p, T) * 6.022e23 / 1e6, y = N * s[3] / air * 1e12;
        return num({ prompt: 'An instrument counts ' + tex(fx(N, 1) + '\\times10^{' + Math.round(Math.log10(s[3])) + '}') + ' ' + s[0] + ' in each cubic centimeter of air ' + s[1] + '. The air is at ' + a8C(T) + ' and ' + p + ' hPa. Use ' + a8Avo + ', ' + a8Base + '. What is their mixing ratio in ppt, that is, in parts per trillion (' + tex('10^{-12}') + ')? Answer to three significant figures.',
          answer: y, sf: 3, unit: 'ppt', hints: ['Find how many molecules of all kinds a cubic centimeter of this air holds.', 'That is ' + tex('pN_\\mathrm{A}/(RT)') + ' for a cubic meter, which is a million cubic centimeters.'],
          why: 'A cubic meter of the air holds ' + a8MolTex(p, T) + ', so a cubic centimeter holds ' + tex(fx(a8Mol(p, T), 2) + ' \\times 6.022\\times10^{23} \\times 10^{-6} = ' + tsg(air, 4)) + ' molecules. The share is ' + tex('\\dfrac{' + fx(N, 1) + '\\times10^{' + Math.round(Math.log10(s[3])) + '}}{' + tsg(air, 4) + '} = ' + tsg(y * 1e-12, 3)) + ', or ' + sg(y, 3) + ' ppt. ' +
            (y < 1 ? 'Such traces suffice because each radical reacts within about a second and new ones keep forming.' : 'By day sunlight breaks these radicals up within seconds, so they gather only in the dark.'),
          meta: { kind: kind, py: '1e12 * ' + N + ' * ' + s[3] + ' * 1e6 * 8.314 * (' + T + ' + 273.15) / (6.022e23 * ' + p + ' * 100)' } });
      }
      const air = a8Mol(p, t) * 6.022e23 / 1e6, N = x * 1e-9 * air;
      return num({ prompt: 'The air ' + g[2] + ' holds ' + x + ' ppb of ' + g[0] + ' by volume, which means ' + x + ' molecules in every billion. The air is at ' + a8C(t) + ' and ' + p + ' hPa. Use ' + a8Avo + ', ' + a8Base + '. What is the number density of the gas? Answer in molecules per cubic centimeter to three significant figures. Type a power of ten as 1.23e12.',
        answer: N, sf: 3, unit: 'molecules/cm³', hints: ['The molar mass is not needed, because only numbers of molecules are compared.', 'A cubic meter of air holds ' + tex('pN_\\mathrm{A}/(RT)') + ' molecules. It is a million cubic centimeters.'],
        why: 'A cubic meter of the air holds ' + a8MolTex(p, t) + ', so a cubic centimeter holds ' + tex(fx(a8Mol(p, t), 2) + ' \\times 6.022\\times10^{23} \\times 10^{-6} = ' + tsg(air, 4)) + ' molecules, and ' + tex(tsg(air, 4) + ' \\times ' + x + '\\times10^{-9} = ' + tsg(N, 3)) + ' of them are ' + g[0] + '. Rates of reaction are worked out with number densities like this one.',
        meta: { kind: kind, py: '6.022e23 * ' + x + 'e-9 * ' + p + ' * 100 / (8.314 * (' + t + ' + 273.15) * 1e6)' } });
    }
    if (kind === 'two stations') {
      const h = r.pick([['Harbor', 'Mountain hut', [1005, 1024], [16, 29], [690, 745], [-3, 9]], ['Valley floor', 'Summit', [945, 975], [12, 26], [715, 770], [-2, 10]], ['City at sea level', 'City on a high plateau', [1006, 1022], [14, 28], [745, 790], [6, 17]]]), gas = r.pick([a8Gases[0], a8Gases[1], a8Gases[3]]), q = gas[0] === 'carbon monoxide' ? r.step(80, 260, 5) : r.int(24, 70);
      const A = [[h[0], r.int(h[2][0], h[2][1]), r.int(h[3][0], h[3][1])], [h[1], r.int(h[4][0], h[4][1]), r.int(h[5][0], h[5][1])]].map(function (s) { const n = a8Mol(s[1], s[2]); return { name: s[0], p: s[1], t: s[2], n: n, c: n * q * gas[1] / 1000 }; });
      return tb({ prompt: 'Two stations measure the same mixing ratio of ' + gas[0] + ', ' + q + ' ppb by volume. The molar mass of ' + gas[0] + ' is ' + fx(gas[1], 1) + ' g/mol. Use ' + a8Base + '. Fill in how many moles of air a cubic meter holds at each station, to two decimal places, and the mass concentration of ' + gas[0] + ' in μg/m³, to one decimal place.',
        header: ['Station', 'Pressure (hPa)', 'Temperature (°C)', 'Air (mol/m³)', gas[0].charAt(0).toUpperCase() + gas[0].slice(1) + ' (μg/m³)'],
        rows: A.map(function (a) { return [a.name, String(a.p), String(a.t).replace('-', '−'), a8Cell(a.n, 2), a8Cell(a.c, 1, roundTo(a.n, 2) * q * gas[1] / 1000)]; }),
        hints: ['Find the air first: ' + tex('n/V = p/(RT)') + ', with pascals and kelvins.', 'The gas is ' + q + ' billionths of those moles. Times its molar mass, that is its mass in grams.'],
        why: A.map(function (a) { return a.name + ': ' + a8MolTex(a.p, a.t) + ', and ' + tex(fx(a.n, 2) + ' \\times ' + q + '\\times10^{-9} \\times ' + fx(gas[1], 1) + ' = ' + tsg(a.c * 1e-6, 4)) + ' g, or ' + fx(a.c, 1) + ' μg. '; }).join('') + 'The mixing ratios agree, yet the higher station finds ' + fx(100 * (1 - A[1].c / A[0].c), 0) + '% less gas in each cubic meter, because its air is thinner.',
        meta: { kind: kind, py: '[v for p, t in [(' + A[0].p + ', ' + A[0].t + '), (' + A[1].p + ', ' + A[1].t + ')] for v in (p / (0.08314 * (t + 273.15)), ' + q + ' * ' + gas[1] + ' * p / (83.14 * (t + 273.15)))]' } });
    }
    // air that rises without mixing: its mixing ratio stays, its mass concentration falls; the wrong ones let the wrong quantity fall, both, or neither
    const t1 = r.int(16, 32), up = r.pick([[850, 9], [800, 13], [700, 20], [600, 29]]), t2 = t1 - up[1] - r.int(-1, 2), p1 = r.pick([990, 1000, 1010]), k = up[0] * (t1 + 273.15) / (p1 * (t2 + 273.15)), gas = r.pick([a8Gases[0], a8Gases[3]]), q = gas[0] === 'ozone' ? r.int(48, 95) : r.step(180, 600, 10), c1 = a8Mol(p1, t1) * q * gas[1] / 1000, c2 = c1 * k;
    const say = function (a, b) { return 'About ' + fx(a, 0) + ' ppb and ' + fx(b, 0) + ' μg/m³'; };
    return mc(r, { prompt: 'Near the ground the air is at ' + a8C(t1) + ' and ' + p1 + ' hPa. It holds ' + q + ' ppb of ' + gas[0] + ' by volume, which is ' + fx(c1, 0) + ' μg/m³ there. A thunderstorm lifts it to ' + up[0] + ' hPa, where it is at ' + a8C(t2) + '. On the way it neither mixes with other air nor loses any ' + gas[0] + '. Use ' + a8Zero + '. What does it hold up there?',
      right: say(q, c2), wrong: [say(q * k, c2), say(q, c1), say(q * k, c1)],
      hints: ['A mixing ratio compares molecules with molecules, and a mass concentration compares mass with volume. Which of them notices that the air expands?', 'The number of molecules in a cubic meter goes as ' + tex('p/T') + ', with the temperature in kelvins.'],
      why: 'The molecules spread out together, so the mixing ratio stays at ' + q + ' ppb. Each cubic meter now holds ' + tex('\\dfrac{' + up[0] + '}{' + p1 + '} \\times \\dfrac{' + fx(t1 + 273.15, 2) + '}{' + fx(t2 + 273.15, 2) + '} = ' + fx(k, 3)) + ' of what it held, and ' + tex(fx(c1, 0) + ' \\times ' + fx(k, 3) + ' = ' + fx(roundTo(c1, 0) * k, 0)) + ' μg/m³. That is why air at different heights is compared by mixing ratio.',
      meta: { kind: kind } });
  };
  // three significant figures in text, with thousands marked instead of a power of ten
  function a8Sg3(x) { return x >= 1000 ? a8N(Number(x.toPrecision(3))) : sg(x, 3); }

  // gases that stay in the air for years: [name, burden, unit of mass, lifetime in years, yearly growth of the burden in percent]
  const a8Long = [
    ['methane', [4900, 5500, 10], 'Tg', [8.6, 9.8, 0.1], [0.2, 0.8, 0.05]],
    ['nitrous oxide', [2450, 2700, 10], 'Tg', [108, 122, 1], [0.2, 0.45, 0.05]],
    ['a gas used in refrigerators', [180, 460, 5], 'Gg', [12, 16, 0.5], [2, 6, 0.5]],
    ['a solvent that is still in use', [60, 190, 5], 'Gg', [4.2, 6.4, 0.1], [1, 4, 0.5]]
  ];
  G['A8-02'] = function (r) {
    const kind = r.pick(['city box', 'source of a growing gas', 'after a cut', 'three losses', 'share that is left']);
    if (kind === 'city box') {
      const g = r.pick([['nitrogen oxides', [600, 3200, 50], [4, 11, 0.5]], ['sulfur dioxide', [250, 1600, 50], [18, 48, 2]], ['carbon monoxide', [6000, 28000, 500], [600, 1200, 100]]]), E0 = r.step.apply(null, g[1]), chem = r.step.apply(null, g[2]), wind = r.step(1.5, 8, 0.5), L = r.int(14, 38), W = r.int(12, 30), H = r.step(0.4, 1.6, 0.1), tau = 1 / (1 / wind + 1 / chem), m = E0 * tau, V = L * W * H, c = m / V;
      if (c < 2 || L < W) again();
      return num({ prompt: 'Treat the air over a city as a well-mixed box, ' + L + ' km long, ' + W + ' km wide and ' + fx(H, 1) + ' km deep. Traffic and industry put ' + a8N(E0) + ' kg of ' + g[0] + ' into it every hour. The wind carries the gas out with a lifetime of ' + fx(wind, 1) + ' h, and reactions remove it with a lifetime of ' + (chem % 1 ? fx(chem, 1) : a8N(chem)) +
          ' h. The air that blows in is clean. What is the concentration of the gas once it is steady? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['In a steady state as much leaves the box every hour as enters it. What is the lifetime against both losses together?', 'Lifetimes add as rates: ' + tex('1/\\tau = 1/\\tau_1 + 1/\\tau_2') + '. The mass in the box is the source times ' + tex('\\tau') + '. One kilogram in a cubic kilometer is 1 μg/m³.'],
        why: tex('\\tau = \\dfrac{1}{1/' + fx(wind, 1) + ' + 1/' + (chem % 1 ? fx(chem, 1) : a8M(chem)) + '} = ' + fx(tau, 3)) + ' h, so the box holds ' + tex(a8M(E0) + ' \\times ' + fx(tau, 3) + ' = ' + a8M(Math.round(m))) + ' kg. Its volume is ' + tex(L + ' \\times ' + W + ' \\times ' + fx(H, 1) + ' = ' + fx(V, 1)) + ' km³, which gives ' + sg(c, 3) + ' kg/km³, or as many μg/m³. ' +
          (chem > 5 * wind ? 'The wind does nearly all the work here: on a calm day the concentration would soar.' : 'Leaving out the reactions would give ' + sg(E0 * wind / V, 3) + ' μg/m³, which is too much.'),
        meta: { kind: kind, py: E0 + ' * ' + wind + ' * ' + chem + ' / (' + wind + ' + ' + chem + ') / (' + L + ' * ' + W + ' * ' + H + ')' } });
    }
    if (kind === 'source of a growing gas') {
      const g = r.pick(a8Long), m = r.step.apply(null, g[1]), tau = r.step.apply(null, g[3]), grow = Number((m * r.step.apply(null, g[4]) / 100).toPrecision(2)), loss = m / tau, S = loss + grow, big = tau >= 100;
      if (grow < 1) again();
      return num({ prompt: 'Suppose that the atmosphere holds ' + a8N(m) + ' ' + g[2] + ' of ' + g[0] + ', that the gas has a lifetime of ' + fx(tau, big || tau % 1 === 0 ? 0 : 1) + ' years, and that the amount in the air grows by ' + grow + ' ' + g[2] + ' a year. How much of it enters the air each year from all its sources together? Answer in ' + g[2] + ' per year to three significant figures.',
        answer: S, sf: 3, unit: g[2] + '/yr', hints: ['The gas is not in a steady state. Where does the part of the source go that is not removed?', 'The change in a year is the source minus the loss: ' + tex('\\dfrac{dm}{dt} = S - \\dfrac{m}{\\tau}') + '.'],
        why: 'Each year the air loses ' + tex(a8M(m) + '/' + fx(tau, big || tau % 1 === 0 ? 0 : 1) + ' = ' + fx(loss, 1)) + ' ' + g[2] + '. The source must make up for that and supply the growth: ' + tex(fx(loss, 1) + ' + ' + grow + ' = ' + sg(S, 3)) + ' ' + g[2] + ' per year. The amount would stop growing if the sources fell by ' + fx(100 * grow / S, 0) + '%.',
        meta: { kind: kind, py: '(' + m + ' + ' + grow + ' * ' + tau + ') / ' + tau } });
    }
    if (kind === 'after a cut') {
      const g = r.pick([['a gas used in refrigerators', 'ppt', [60, 140, 2], [12, 16, 0.5], 'years', [3, 30, 1]], ['a solvent', 'ppt', [20, 60, 1], [4, 7, 0.5], 'years', [2, 12, 1]], ['soot over a wide plain', 'ng/m³', [600, 2400, 50], [4, 9, 0.5], 'days', [2, 16, 1]]]), c0 = r.step.apply(null, g[2]), tau = r.step.apply(null, g[3]), t = r.step.apply(null, g[5]), cut = r.pick([25, 30, 40, 50, 60, 70, 75, 80]), c1 = c0 * (1 - cut / 100), f = Math.exp(-t / tau), c = c1 + (c0 - c1) * f;
      if (f < 0.12 || f > 0.8) again();
      return num({ prompt: 'The concentration of ' + g[0] + ' has long been steady at ' + a8N(c0) + ' ' + g[1] + '. Its lifetime is ' + fx(tau, tau % 1 ? 1 : 0) + ' ' + g[4] + '. Then all its sources are cut by ' + cut + '% at once, and stay at the new level. What is the concentration ' + t + ' ' + g[4] + ' later? Answer in ' + g[1] + ' to three significant figures.',
        answer: c, sf: 3, unit: g[1], hints: ['Where would the concentration end up after a very long time?', 'The distance to the new steady state shrinks as ' + tex('e^{-t/\\tau}') + ': ' + tex('c(t) = c_\\mathrm{new} + (c_\\mathrm{old} - c_\\mathrm{new})\\,e^{-t/\\tau}') + '.'],
        why: 'The new steady state is ' + tex(fx(1 - cut / 100, 2) + ' \\times ' + a8M(c0) + ' = ' + a8M(roundTo(c1, 2))) + ' ' + g[1] + '. With ' + tex('e^{-' + t + '/' + fx(tau, tau % 1 ? 1 : 0) + '} = ' + fx(f, 4)) + ' the concentration is ' + tex(a8M(roundTo(c1, 2)) + ' + ' + a8M(roundTo(c0 - c1, 2)) + ' \\times ' + fx(f, 4) + ' = ' + (c >= 1000 ? a8M(Number(c.toPrecision(3))) : sg(c, 3))) + ' ' + g[1] + '. So far ' + fx(100 * (1 - f), 0) + '% of the whole drop has taken place.',
        meta: { kind: kind, py: c0 + ' * (1 - ' + cut / 100 + ' * (1 - math.exp(-' + t + ' / ' + tau + ')))' } });
    }
    if (kind === 'three losses') {
      const s = r.pick([['sulfur dioxide in a layer of clouds and clear air', [['Reaction with hydroxyl', [6, 14, 0.5]], ['Uptake by cloud water', [1.5, 5, 0.1]], ['Deposition on the ground', [2, 5, 0.1]]]], ['nitric acid in the lowest kilometers of the air', [['Washout by rain', [2, 6, 0.1]], ['Deposition on the ground', [1, 3, 0.1]], ['Breakup by sunlight', [12, 24, 1]]]], ['a pollutant in the air over a city', [['Reaction with hydroxyl', [0.6, 2, 0.1]], ['Wind that carries it away', [0.3, 0.9, 0.05]], ['Deposition on the ground', [2, 6, 0.1]]]]]);
      const T = s[1].map(function (x) { return r.step.apply(null, x[1]); }), k = T.map(function (x) { return 1 / x; }), K = E().sum(k), tau = 1 / K, dec = T.map(function (x) { return Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? 1 : 2; });
      const best = T.indexOf(Math.min.apply(null, T));
      return tb({ prompt: 'Three processes remove ' + s[0] + '. The table gives the lifetime of the gas against each of them alone. Fill in the rate of each loss and of all three together, per day, to three decimal places, and the lifetime against all three in days, to two decimal places.',
        header: ['Loss', 'Lifetime (days)', 'Rate (per day)'], rows: s[1].map(function (x, i) { return [x[0], fx(T[i], dec[i]), a8Cell(k[i], 3)]; }).concat([['All three together', a8Cell(tau, 2, 1 / E().sum(k.map(function (x) { return roundTo(x, 3); }))), a8Cell(K, 3, E().sum(k.map(function (x) { return roundTo(x, 3); })))]]),
        hints: ['A lifetime is one over a rate. Losses that act side by side add their rates, not their lifetimes.', tex('\\dfrac{1}{\\tau} = \\dfrac{1}{\\tau_1} + \\dfrac{1}{\\tau_2} + \\dfrac{1}{\\tau_3}') + '.'],
        why: 'The rates are ' + k.map(function (x, i) { return (i === 2 ? 'and ' : '') + tex('1/' + fx(T[i], dec[i]) + ' = ' + fx(x, 3)); }).join(', ') + ' per day, in all ' + fx(K, 3) + '. The lifetime is ' + tex('1/' + fx(K, 3) + ' = ' + fx(tau, 2)) + ' days, shorter than the shortest of the three. ' + 'The fastest loss does ' + fx(100 * k[best] / K, 0) + '% of the work.',
        meta: { kind: kind, py: '(lambda T: [1 / T[0], 1 / T[1], 1 / T[2], T[0] * T[1] * T[2] / (T[0] * T[1] + T[1] * T[2] + T[0] * T[2]), (T[0] * T[1] + T[1] * T[2] + T[0] * T[2]) / (T[0] * T[1] * T[2])])([' + T.join(', ') + '])' } });
    }
    // the right share; then the lifetime taken for a half-life, the loss taken as steady, and the share that is gone
    const g = r.pick([['All the sources of a gas used in refrigerators come to an end on one day. The gas', [12, 16, 1], 'years'], ['The last factory that lets a certain solvent into the air shuts down. The solvent', [4, 8, 0.5], 'years'], ['The last old foam that leaks a certain gas is destroyed. The gas', [45, 60, 1], 'years'], ['A large forest fire burns out, and no more smoke enters the air. The smoke that is already there', [4, 9, 0.5], 'days']]), tau = r.step.apply(null, g[1]), t = Math.round(tau * r.step(0.3, 0.9, 0.02)), f = Math.exp(-t / tau), v = [100 * f, 100 * Math.pow(0.5, t / tau), 100 * (1 - t / tau), 100 * (1 - f)].map(function (x) { return Math.round(x); });
    if (t < 1 || v[2] < 5 || !spread(v, 0.12)) again();
    const say = function (x) { return 'About ' + x + '%'; };
    return mc(r, { prompt: g[0] + ' has a lifetime of ' + fx(tau, tau % 1 ? 1 : 0) + ' ' + g[2] + ': at every moment it is removed at a rate of ' + tex('1/' + fx(tau, tau % 1 ? 1 : 0)) + ' of what is there per ' + g[2].slice(0, -1) + '. What share of it is still in the air after ' + t + ' ' + g[2] + '?',
      right: say(v[0]), wrong: v.slice(1).map(say),
      hints: ['The loss is a share of what is left, so it slows down as the amount falls.', 'After one lifetime ' + tex('e^{-1}') + ', or 37%, is left. After a time ' + tex('t') + ' it is ' + tex('e^{-t/\\tau}') + '.'],
      why: tex('e^{-' + t + '/' + fx(tau, tau % 1 ? 1 : 0) + '} = ' + fx(f, 2)) + '. Reading the lifetime as a half-life would give ' + v[1] + '%, and a loss that never slows down would leave ' + v[2] + '%. The half-life is shorter than the lifetime: ' + tex(fx(tau, tau % 1 ? 1 : 0) + '\\ln 2 = ' + fx(tau * Math.LN2, 1)) + ' ' + g[2] + '.',
      meta: { kind: kind } });
  };

  // ordinary stacks: [words, what they give off, grams per second, effective height in m]
  const a8Stacks = [
    ['A coal-fired power plant', 'sulfur dioxide', [90, 520, 10], [120, 210, 5]],
    ['A cement works', 'dust', [12, 60, 1], [55, 105, 5]],
    ['A paper mill', 'sulfur dioxide', [20, 90, 1], [50, 100, 5]],
    ['A plant that burns waste for heat', 'nitrogen dioxide', [15, 70, 1], [60, 120, 5]]
  ];
  const a8Up = 'The height counts the stack and the rise of the warm smoke above it.';
  const a8Round = function (s) { return Number(s.toPrecision(s < 100 ? 2 : 3)); };
  // micrograms per cubic meter at the ground below the axis of the plume, which the ground reflects
  const a8Ground = function (Q, u, sy, sz, H) { return Q * 1e6 / (Math.PI * u * sy * sz) * Math.exp(-H * H / (2 * sz * sz)); };
  G['A8-11'] = function (r) {
    const kind = r.pick(['ground below the plume', 'greatest value', 'allowed emission', 'three distances', 'higher stack']);
    const s = r.pick(a8Stacks), Q = r.step.apply(null, s[2]), H = r.step.apply(null, s[3]), u = r.step(2.5, 9, 0.5), cls = u <= 3.5 ? r.pick(['B', 'C']) : u <= 6 ? r.pick(['C', 'D']) : 'D';   // sunny and calm, or windy
    const sp = function (x) { const p = E().plumeSpread(x, cls); return [a8Round(p[0]), a8Round(p[1])]; };
    const story = s[0] + ' gives off ' + Q + ' g of ' + s[1] + ' a second at an effective height of ' + H + ' m. ' + a8Up + ' The wind blows at ' + fx(u, 1) + ' m/s. ';
    if (kind === 'ground below the plume') {
      const x = r.step(1000, 9000, 500), w = sp(x), c = a8Ground(Q, u, w[0], w[1], H), z = H * H / (2 * w[1] * w[1]);
      if (c < 5 || z > 3 || z < 0.05) again();
      return num({ prompt: story + 'At a village ' + fx(x / 1000, 1) + ' km straight downwind the spreads of the plume are ' + tex('\\sigma_y = ' + w[0]) + ' m and ' + tex('\\sigma_z = ' + w[1]) + ' m, and the ground reflects the smoke. What concentration does the plume add at the ground there? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['The village lies below the axis of the plume, so only the height of the axis enters the exponent. The reflection doubles the value.', tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,\\exp\\!\\left(-\\dfrac{H^2}{2\\sigma_z^2}\\right)') + ' at the ground. One gram is ' + tex('10^6') + ' μg.'],
        why: tex('\\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + w[0] + ' \\times ' + w[1] + '} = ' + a8M(Number((c * Math.exp(z)).toPrecision(4)))) + ' and ' + tex('e^{-' + H + '^2/(2 \\times ' + w[1] + '^2)} = ' + fx(Math.exp(-z), 4)) + ', so the plume adds ' + a8Sg3(c) + ' μg/m³. Without the reflection from the ground the result would be half as large.',
        meta: { kind: kind, py: 'earth.plume(' + Q + 'e6, ' + u + ', ' + w[0] + ', ' + w[1] + ', ' + H + ')' } });
    }
    if (kind === 'greatest value') {
      // the distance at which the vertical spread reaches the height over the square root of two
      const want = H / Math.SQRT2; let x = 100; while (E().plumeSpread(x, cls)[1] < want && x < 40000) x += 20;
      const sy = a8Round(E().plumeSpread(x, cls)[0]), c = a8Ground(Q, u, sy, want, H);
      if (x > 12000 || c < 8) again();
      return num({ prompt: story + 'Its two spreads grow in step as the smoke drifts away. For such a plume the concentration at the ground is greatest where ' + tex('\\sigma_z = H/\\sqrt{2}') + ', with ' + tex('H') + ' the effective height. Here that is ' + fx(x / 1000, 1) + ' km downwind, where ' + tex('\\sigma_y = ' + sy) + ' m. The ground reflects the smoke. How large is this greatest concentration? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['Find the vertical spread at that place first. What does the exponent become there?', 'At the ground ' + tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ', and here the exponent is ' + tex('-1') + '.'],
        why: tex('\\sigma_z = ' + H + '/\\sqrt{2} = ' + fx(want, 1)) + ' m makes the exponent ' + tex('-1') + ', so ' + tex('C = \\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + sy + ' \\times ' + fx(want, 1) + '}\\,e^{-1} = ' + (c >= 1000 ? a8M(Number(c.toPrecision(3))) : sg(c, 3))) + ' μg/m³. Closer to the stack the smoke is still overhead, and farther away it is more dilute.',
        meta: { kind: kind, py: 'earth.plume(' + Q + 'e6, ' + u + ', ' + sy + ', ' + H + ' / 2 ** 0.5, ' + H + ')' } });
    }
    if (kind === 'allowed emission') {
      const x = r.step(1500, 8000, 500), w = sp(x), lim = r.pick([150, 180, 200, 250, 300]), back = r.step(10, 60, 5), z = H * H / (2 * w[1] * w[1]), room = lim - back, q = room / a8Ground(1, u, w[0], w[1], H);
      if (z > 2.5 || z < 0.05 || q < 10 || q > 950) again();
      return num({ prompt: s[0] + ' sends its smoke out at an effective height of ' + H + ' m. ' + a8Up + ' The wind blows at ' + fx(u, 1) + ' m/s toward a school ' + fx(x / 1000, 1) + ' km away, where the spreads of the plume are ' + tex('\\sigma_y = ' + w[0]) + ' m and ' + tex('\\sigma_z = ' + w[1]) + ' m. The ground reflects the smoke. In this problem the limit for ' + s[1] + ' is ' + lim + ' μg/m³, and other sources already bring ' + back +
          ' μg/m³ to the school. How much ' + s[1] + ' may the stack give off at most, so that the limit is met there in this wind? Answer in grams per second to three significant figures.',
        answer: q, sf: 3, unit: 'g/s', hints: ['Not the whole limit is free for this stack. How much may the plume add?', 'Solve ' + tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ' for ' + tex('Q') + ', and turn micrograms into grams.'],
        why: 'The plume may add ' + tex(lim + ' - ' + back + ' = ' + room) + ' μg/m³. So ' + tex('Q = ' + room + '\\times10^{-6} \\times \\pi \\times ' + fx(u, 1) + ' \\times ' + w[0] + ' \\times ' + w[1] + ' \\times e^{' + H + '^2/(2 \\times ' + w[1] + '^2)} = ' + sg(q, 3)) + ' g/s. ' + (r.int(0, 1) ? 'In a lighter wind the smoke would be less diluted and the stack would have to give off less.' : 'Other winds and other places set limits of their own, and the strictest of them counts.'),
        meta: { kind: kind, py: '(' + lim + ' - ' + back + ') / earth.plume(1e6, ' + u + ', ' + w[0] + ', ' + w[1] + ', ' + H + ')' } });
    }
    if (kind === 'three distances') {
      const xs = r.pick([[1000, 2000, 4000], [1500, 3000, 6000], [1000, 2500, 5000], [2000, 4000, 8000]]), A = xs.map(function (x) { const w = sp(x), c = a8Ground(Q, u, w[0], w[1], H), z = H * H / (2 * w[1] * w[1]); return { x: x, w: w, c: c, z: z, alt: Q * 1e6 / (Math.PI * u * w[0] * w[1]) * roundTo(Math.exp(-z), 4) }; });
      if (A.some(function (a) { return a.c < 10 || a.c > 1500; }) || !spread(A.map(function (a) { return a.c; }), 0.05)) again();
      const top = A.reduce(function (a, b) { return b.c > a.c ? b : a; });
      return tb({ prompt: story + 'The ground reflects the smoke. The table gives the spreads of the plume at three distances straight downwind. Fill in what the plume adds to the concentration at the ground, in μg/m³, to the nearest whole number.',
        header: ['Distance (km)', tex('\\sigma_y') + ' (m)', tex('\\sigma_z') + ' (m)', 'Concentration at the ground (μg/m³)'], rows: A.map(function (a) { return [fx(a.x / 1000, 1), String(a.w[0]), String(a.w[1]), a8Cell(a.c, 0, a.alt)]; }),
        hints: ['Two things change with distance: the smoke spreads over a larger area, and more of it reaches the ground.', tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ' at the ground, with ' + tex('H') + ' the effective height. One gram is ' + tex('10^6') + ' μg.'],
        why: A.map(function (a) { return 'At ' + fx(a.x / 1000, 1) + ' km: ' + tex('\\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + a.w[0] + ' \\times ' + a.w[1] + '} \\times ' + fx(Math.exp(-a.z), 4) + ' = ' + a8M(Math.round(a.c))) + '. '; }).join('') + 'Of the three places the one ' + fx(top.x / 1000, 1) + ' km away gets the most: ' +
          (top.x === xs[0] ? 'from there on the smoke is ever more dilute.' : top.x === xs[2] ? 'closer to the stack most of the smoke is still overhead.' : 'closer in most of the smoke is still overhead, and farther out it is more dilute.'),
        meta: { kind: kind, py: '[' + A.map(function (a) { return 'earth.plume(' + Q + 'e6, ' + u + ', ' + a.w[0] + ', ' + a.w[1] + ', ' + H + ')'; }).join(', ') + ']' } });
    }
    // the right factor; then the first power of the height, no change at all in the height of the smoke but the same place kept, and the cube
    const h1 = r.step(50, 110, 5), h2 = h1 + r.step(20, 90, 5), k = h1 / h2, right = 100 * k * k, wrong = [100 * k, 100 * Math.exp(1 - 1 / (k * k)), 100 * k * k * k];
    const v = [right].concat(wrong).map(function (x) { return Math.round(x); });
    if (v.some(function (x) { return x < 8; }) || !spread(v, 0.12)) again();
    const say = function (x) { return 'About ' + x + '% of the old value'; };
    return mc(r, { prompt: r.pick(['A brickworks', 'A foundry', 'A small power plant']) + ' replaces its stack, and the effective height of its smoke grows from ' + h1 + ' to ' + h2 + ' m. The emission and the wind stay the same. The spreads of the plume grow in step with distance, with ' + tex('\\sigma_z/\\sigma_y') + ' always the same. Then the greatest concentration at the ground lies where ' + tex('\\sigma_z = H/\\sqrt{2}') + ', at a place that moves outward as ' + tex('H') +
        ' grows. How large is the greatest concentration now?',
      right: say(v[0]), wrong: v.slice(1).map(say),
      hints: ['At the place of the greatest value the exponent is the same for both stacks. What is left of the formula?', 'There the concentration goes as ' + tex('1/(\\sigma_y\\sigma_z)') + ', and both spreads are proportional to the effective height.'],
      why: 'Where the concentration is greatest both spreads are proportional to ' + tex('H') + ', so it goes as ' + tex('1/H^2') + ': ' + tex('(' + h1 + '/' + h2 + ')^2 = ' + fx(k * k, 2)) + '. At the old place it falls even further, to ' + v[2] + '%, but the greatest value has moved outward.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // C1, physical geology: isostasy and heat, ages and the order of events, distances from P and S waves, streams and groundwater
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,800 in text and 2{,}800 in math; a negative one with a true minus sign in text
  const c1N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c1M = function (x, d) { return c1N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  // n significant figures with commas and without powers of ten, as math: 1{,}240
  const c1S = function (x, n) { const e = Math.floor(Math.log10(Math.abs(x)) + 1e-12), k = Math.pow(10, Math.max(0, e - n + 1)); return c1M(k * roundTo(x / k, Math.max(0, n - 1 - e)), Math.max(0, n - 1 - e)); };

  // how fast rock warms downward: place, gradient in °C/km, temperature of the ground in °C, depth of a borehole in km, what is behind the gradient
  const c1Heat = [
    ['an old shield', [12, 19, 1], [-4, 8, 1], [3, 9.5, 0.1], 'Old, thick lithosphere warms slowly downward, which is one reason why the deepest mines are in such places.'],
    ['a plain far from any plate edge', [22, 31, 1], [5, 18, 1], [2, 8, 0.1], 'Do not carry the gradient much deeper. At 100 km the same sum would give rock hot enough to melt, and S waves show that it is solid there.'],
    ['a young rift valley', [42, 78, 2], [14, 27, 1], [1, 3.6, 0.1], 'Thin, stretched lithosphere brings hot mantle close to the surface in a rift.']
  ];
  G['C1-02'] = function (r) {
    const kind = r.pick(['base of the crust', 'height from the root', 'seafloor depth', 'temperature', 'balance']);
    const rc = r.step(2700, 2850, 10), rm = r.pick([3250, 3300, 3300, 3350]), dr = rm - rc, C = c1M(rc), MM = c1M(rm);
    const rocks = 'Use ' + c1N(rc) + ' kg/m³ for the crust and ' + c1N(rm) + ' kg/m³ for the mantle. ', formula = 'r = \\dfrac{h\\rho_\\mathrm{c}}{\\rho_\\mathrm{m} - \\rho_\\mathrm{c}}';
    if (kind === 'base of the crust') {
      const h = r.step(1.2, 4.9, 0.1), H = r.int(28, 42), root = E().isostaticRoot(h, rc, rm), what = r.pick(['mountain range', 'plateau', 'highland']);
      if (root > 34) again();
      return num({ prompt: 'A ' + what + ' stands ' + fx(h, 1) + ' km above a plain at sea level. Seismic waves place the base of the crust ' + H + ' km below the plain. ' + rocks + 'If the ' + what + ' is in isostatic balance, how far below sea level is the base of the crust beneath it? Answer in kilometers to one decimal place.',
        answer: H + root, dp: 1, unit: 'km', hints: ['The extra crust, height plus root, weighs as much as the mantle that the root replaces.', 'The root is ' + tex(formula) + ', measured down from the base of the plain\'s crust.'],
        why: 'The root is ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + C + '}{' + dr + '} = ' + fx(root, 1)) + ' km, and ' + tex(H + ' + ' + fx(root, 1) + ' = ' + fx(H + roundTo(root, 1), 1)) + ' km. The height is not added, because it lies above sea level.',
        meta: { kind: kind, py: H + ' + earth.isostatic_root(' + h + ', ' + rc + ', ' + rm + ')' } });
    }
    if (kind === 'height from the root') {
      const root = r.step(4, 26, 0.5), h = 1000 * root * dr / rc;
      if (h < 700 || h > 5000) again();
      const land = r.pick(['highland', 'plateau']), say = land === 'highland' ? 'Seismic waves show that the base of the crust lies ' + fx(root, 1) + ' km deeper under a highland than under the coastal plain beside it, which stands at sea level. ' :
        'A plateau rises beside a coastal plain that stands at sea level. Seismic waves place the base of the crust ' + fx(root, 1) + ' km deeper under the plateau than under the plain. ';
      return num({ prompt: say + rocks + 'If the ' + land + ' is in isostatic balance, how high above sea level does it stand? Answer in meters, to the nearest 10 m.',
        answer: h, near: 10, unit: 'm', hints: ['A root of light crust in place of mantle can hold up a certain height and no more.', 'Solve ' + tex(formula) + ' for ' + tex('h') + '.'],
        why: tex('h = \\dfrac{r(\\rho_\\mathrm{m} - \\rho_\\mathrm{c})}{\\rho_\\mathrm{c}} = \\dfrac{' + fx(root, 1) + ' \\times ' + dr + '}{' + C + '} = ' + fx(h / 1000, 2)) + ' km, or ' + c1N(10 * roundTo(h / 10, 0)) + ' m. If the land stands much higher than that, something besides the root, such as hot, light mantle, is helping to hold it up.',
        meta: { kind: kind, py: '1000 * ' + root + ' / earth.isostatic_root(1, ' + rc + ', ' + rm + ')' } });
    }
    if (kind === 'seafloor depth') {
      const c = r.step(2750, 2850, 10), o = r.pick([2870, 2900, 2900, 2930, 2950]), Hc = r.int(26, 36), Ho = r.pick([5, 6, 7, 7, 8]), top = o * Ho + 3300 * (Hc - Ho), d = (top - c * Hc) / 2270;
      if (d < 4 || d > 6) again();
      const say = r.int(0, 1) ? 'The crust along a coast at sea level is ' + Hc + ' km thick, with a density of ' + c1N(c) + ' kg/m³. Offshore, the ocean crust is ' + Ho + ' km thick, with a density of ' + c1N(o) + ' kg/m³. ' :
        'A ship surveys the ocean floor off a coast that stands at sea level. The crust of the coast is ' + Hc + ' km thick, with a density of ' + c1N(c) + ' kg/m³. The crust under the ocean is ' + Ho + ' km thick, with a density of ' + c1N(o) + ' kg/m³. ';
      return num({ prompt: say + 'Use 1,030 kg/m³ for seawater and 3,300 kg/m³ for the mantle. If the two columns weigh the same down to ' + Hc + ' km, how deep is the sea there? Answer in kilometers to one decimal place.',
        answer: d, dp: 1, unit: 'km', hints: ['Add up density times thickness for each column. The ocean column holds water, crust and mantle.', 'With water of depth ' + tex('d') + ', the mantle in the ocean column is ' + tex(Hc + ' - ' + Ho + ' - d') + ' km thick.'],
        why: 'The coast weighs ' + tex(c1M(c) + ' \\times ' + Hc + ' = ' + c1M(c * Hc)) + ', in kg/m³ times km. The ocean column weighs ' + tex('1{,}030d + ' + c1M(o) + ' \\times ' + Ho + ' + 3{,}300(' + (Hc - Ho) + ' - d) = ' + c1M(top) + ' - 2{,}270d') + '. So ' + tex('d = \\dfrac{' + c1M(top) + ' - ' + c1M(c * Hc) + '}{2{,}270} = ' + fx(d, 1)) + ' km. Leaving out the weight of the water would give only ' + fx((top - c * Hc) / 3300, 1) + ' km.',
        meta: { kind: kind, py: 'earth.solve(lambda d: 1030 * d + ' + o + ' * ' + Ho + ' + 3300 * (' + Hc + ' - d - ' + Ho + ') - ' + c + ' * ' + Hc + ', 0, 20)' } });
    }
    if (kind === 'temperature') {
      const p = r.pick(c1Heat), g = r.step.apply(null, p[1]), T0 = r.step.apply(null, p[2]);
      if (r.int(0, 1)) {
        const z = r.step.apply(null, p[3]), T = T0 + g * z;
        return num({ prompt: 'Under ' + p[0] + ' the rock warms by ' + g + ' °C for each kilometer of depth. The ground at the surface averages ' + c1N(T0) + ' °C. How hot is the rock at the bottom of a borehole ' + fx(z, 1) + ' km deep, if the gradient stays the same all the way? Answer in degrees Celsius, to the nearest whole degree.',
          answer: T, dp: 0, unit: '°C', hints: ['The ground is not at 0 °C, so start from its temperature.', tex('T = T_0 + Gz') + ', with ' + tex('G') + ' the gradient and ' + tex('z') + ' the depth.'],
          why: tex('T = ' + T0 + ' + ' + g + ' \\times ' + fx(z, 1) + ' = ' + fx(T, 0)) + ' °C. ' + p[4], meta: { kind: kind, py: 'earth.geotherm(' + z + ', ' + g + ' * 2.5, 2.5, 0, ' + T0 + ')' } });
      }
      const z1 = r.step(0.8, 1.9, 0.1), T1 = Math.round(T0 + g * z1), G1 = (T1 - T0) / z1, goal = r.pick([120, 150, 180]), z = (goal - T0) / G1;
      if (z < z1 + 0.7 || z > 9.5) again();
      return num({ prompt: 'Under ' + p[0] + ' the ground averages ' + c1N(T0) + ' °C at the surface, and a thermometer ' + fx(z1, 1) + ' km down a borehole reads ' + T1 + ' °C. An energy company needs rock at ' + goal + ' °C. If the gradient stays the same, how deep must it drill? Answer in kilometers to one decimal place.',
        answer: z, dp: 1, unit: 'km', hints: ['Find the gradient first, from the two temperatures.', 'Then ask how many kilometers it takes to get from the temperature of the ground to ' + goal + ' °C.'],
        why: 'The gradient is ' + tex('\\dfrac{' + T1 + ' - ' + (T0 < 0 ? '(' + T0 + ')' : T0) + '}{' + fx(z1, 1) + '} = ' + roundTo(G1, 2)) + ' °C/km, and ' + tex('z = \\dfrac{' + goal + ' - ' + (T0 < 0 ? '(' + T0 + ')' : T0) + '}{' + roundTo(G1, 2) + '} = ' + fx(z, 1)) + ' km. ' +
          (z > 6 ? 'That is deeper than nearly all wells, so the company would do better to look for a place with a steeper gradient.' : z > 3.5 ? 'A hole that deep can be drilled, but it costs far more than one half as deep.' : 'That is within easy reach of a drill, which is why energy companies look for places with a steep gradient.'),
        meta: { kind: kind, py: z1 + ' * (' + goal + ' - ' + T0 + ') / (' + T1 + ' - ' + T0 + ')' } });
    }
    const h = r.step(1.4, 4.6, 0.1), need = roundTo(E().isostaticRoot(h, rc, rm), 1), off = r.step(2.5, 9, 0.1) * (r.int(0, 1) ? 1 : -1), has = roundTo(need + off, 1), gap = fx(Math.abs(off), 1), thin = off < 0;
    if (has < 2.5 || has > 38 || Math.abs(off) > 0.6 * need) again();
    const thing = r.pick(['block', 'range']), says = function (move, size) { return 'It would ' + move + ', because its root is ' + gap + ' km too ' + size; };
    return mc(r, { prompt: (thing === 'block' ? 'A block of crust stands ' : 'A short mountain range stands ') + fx(h, 1) + ' km above a plain at sea level. Seismic waves show that its root reaches ' + fx(has, 1) + ' km below the base of the plain\'s crust. ' + rocks + 'For now a stiff plate holds the ' + thing + ' where it is. What would the ' + thing + ' do if the plate gave way?',
      right: says(thin ? 'sink' : 'rise', thin ? 'thin' : 'thick'), wrong: [says(thin ? 'rise' : 'sink', thin ? 'thin' : 'thick'), says('sink', thin ? 'thick' : 'thin'), says('rise', thin ? 'thick' : 'thin')],
      hints: ['Work out the root that a ' + thing + ' of this height needs, and compare it with the root that it has.', 'Crust is lighter than mantle. Is a ' + thing + ' with a deep root held up by it or pulled down?'],
      why: 'Balance asks for a root of ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + C + '}{' + dr + '} = ' + fx(need, 1)) + ' km, and this one has ' + fx(has, 1) + ' km. ' +
        (thin ? 'It is ' + gap + ' km short of the light crust that would hold the ' + thing + ' up, so the ' + thing + ' would sink.' : 'It has ' + gap + ' km more light crust than it needs, so the ' + thing + ' would rise, like a cork held under water.') + ' A root does not drag a ' + thing + ' down, because it is lighter than the mantle around it.',
      meta: { kind: kind } });
  };

  // the clocks: half-life and ages in one unit; step: an age is asked to the nearest such step and graded within one of them;
  // things: [subject, verb, what the isotope is compared with, the thing for short, range of ages]; claim: [subject, what the isotope belonged to, the thing for short, range of ages]
  const c1Clocks = [
    { iso: 'uranium-235', T: 704, unit: 'million years', step: 1, ask: 'Answer in millions of years, to the nearest million years.',
      things: [['Zircon crystals from a granite', 'hold', 'that they began with', 'granite', [120, 2400, 10]], ['Zircon crystals from a bed of volcanic ash', 'hold', 'that they began with', 'ash bed', [90, 2000, 10]]],
      claim: [['A dike of granite', 'its zircon crystals began with', 'dike', [120, 2400, 10]], ['A bed of volcanic ash', 'its zircon crystals began with', 'ash', [90, 2000, 10]]] },
    { iso: 'potassium-40', T: 1250, unit: 'million years', step: 10, ask: 'Answer in millions of years, to the nearest 10 million years.',
      things: [['Feldspar crystals from a lava flow', 'hold', 'that they began with', 'lava flow', [250, 2400, 10]], ['Flakes of mica from a granite', 'hold', 'that they began with', 'granite', [250, 2600, 10]]],
      claim: [['A lava flow', 'its feldspar crystals began with', 'lava', [250, 2400, 10]]] },
    { iso: 'uranium-238', T: 4468, unit: 'million years', step: 10, ask: 'Answer in millions of years, to the nearest 10 million years.',
      things: [['Zircon crystals from a gneiss', 'hold', 'that they began with', 'gneiss', [800, 3700, 10]], ['Zircon crystals from a granite', 'hold', 'that they began with', 'granite', [600, 3400, 10]]],
      claim: [['A gneiss', 'its zircon crystals began with', 'gneiss', [800, 3700, 10]]] },
    { iso: 'carbon-14', T: 5700, unit: 'years', step: 100, ask: 'Answer in years, to the nearest 100 years.',
      things: [['A spruce trunk from old lake clay', 'holds', 'that it held when the tree was alive', 'trunk', [6000, 34000, 100]], ['A bone from the floor of a cave', 'holds', 'that it held when the animal was alive', 'bone', [2000, 30000, 100]], ['A layer of peat from the bottom of a bog', 'holds', 'that it held when its plants were alive', 'peat', [1500, 13000, 100]]],
      claim: [['A bone from the floor of a cave', 'it held when the animal was alive', 'bone', [2000, 30000, 100]], ['A layer of peat from the bottom of a bog', 'it held when its plants were alive', 'peat', [1500, 13000, 100]]] }
  ];
  // an undated bed between two dated rocks: the older one and the younger one, how each shows its place, and the isotope that dated both
  const c1Between = [
    { bed: 'conglomerate', say: 'A bed of conglomerate lies on the worn top of a granite, and pebbles of that granite lie in it. A dike cuts through both.', of: ['Zircon crystals from the granite', 'those from the dike'], old: 'granite', young: 'dike', clock: 0,
      why: 'The conglomerate holds pebbles of the granite, so it is younger than the granite. The dike cuts the conglomerate, so it is younger still.' },
    { bed: 'limestone', say: 'A bed of limestone lies on a lava flow whose top had already weathered to soil. A granite has baked the limestone where the two meet.', of: ['Feldspar crystals from the lava flow', 'those from the granite'], old: 'lava flow', young: 'granite', clock: 1,
      why: 'The limestone was laid down on the lava flow, so it is younger than the flow. It was there to be baked by the granite, so it is older than the granite.' },
    { bed: 'shale', say: 'A bed of shale lies on a layer of volcanic ash. A dike cuts through the ash and the shale.', of: ['Zircon crystals from the ash', 'those from the dike'], old: 'ash', young: 'dike', clock: 0,
      why: 'The shale was laid down on the ash, so it is younger than the ash. The dike cuts the shale, so it is younger still.' }
  ];
  G['C1-08'] = function (r) {
    const kind = r.pick(['age', 'percent left', 'age limit', 'ages and order', 'order of events']);
    const later = function (f, T) { return T * Math.log(100 / f) / Math.LN2; };                         // age from the percent left
    const sum = function (f, T, end) { return '\\dfrac{\\ln(1/' + fx(f / 100, 3) + ')}{\\ln 2} \\times ' + c1M(T) + ' = ' + end; }, near = function (t, c) { return c1M(c.step * roundTo(t / c.step, 0)); };
    const rule = 'With a fraction ' + tex('f') + ' left, ' + tex('n = \\dfrac{\\ln(1/f)}{\\ln 2}') + ' half-lives have passed, and the age is ' + tex('n') + ' times the half-life.';
    if (kind === 'age') {
      const c = r.pick(c1Clocks), s = r.pick(c.things), f = roundTo(100 * Math.pow(0.5, r.step.apply(null, s[4]) / c.T), 1), t = later(f, c.T), n = t / c.T;
      if (f < 2 || Math.abs(n - Math.round(n)) < 0.03) again();
      const whole = Math.floor(n), up = c1Pct(whole), dn = c1Pct(whole + 1);
      return num({ prompt: s[0] + ' still ' + s[1] + ' ' + fx(f, 1) + '% of the ' + c.iso + ' ' + s[2] + '. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. How old is the ' + s[3] + '? ' + c.ask,
        answer: t, dp: 0, tol: c.step, unit: c.unit, hints: ['Between which two whole numbers of half-lives does ' + fx(f, 1) + '% fall?', rule],
        why: tex('n = \\dfrac{\\ln(1/' + fx(f / 100, 3) + ')}{\\ln 2} = ' + fx(n, 4)) + ' half-lives, and ' + tex(fx(n, 4) + ' \\times ' + c1M(c.T) + ' = ' + near(t, c)) + ' ' + c.unit + '. As a check, ' + fx(f, 1) + '% lies between ' + up + '% and ' + dn + '%, so ' + (whole === 0 ? 'less than one half-life' : 'more than ' + c1Word[whole] + (whole === 1 ? ' half-life' : ' half-lives') + ' but fewer than ' + c1Word[whole + 1]) + ' must have passed.',
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + f + ' - 1, earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'percent left') {
      const c = r.pick(c1Clocks), s = r.pick(c.claim), t = r.step.apply(null, s[3]), f = 100 * E().fractionLeft(t, c.T);
      return num({ prompt: s[0] + ' is thought to be ' + c1N(t) + ' ' + c.unit + ' old. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. If the age is right, what percent of the ' + c.iso + ' that ' + s[1] + ' should a laboratory find? Answer in percent, to one decimal place.',
        answer: f, dp: 1, unit: '%', hints: ['How many half-lives fit into that age? The number need not be whole.', 'After ' + tex('n') + ' half-lives the fraction left is ' + tex('\\left(\\tfrac{1}{2}\\right)^n') + '.'],
        why: tex('n = ' + c1M(t) + '/' + c1M(c.T) + ' = ' + fx(t / c.T, 4)) + ', and ' + tex('\\left(\\tfrac{1}{2}\\right)^{' + fx(t / c.T, 4) + '} = ' + fx(f / 100, 3)) + ', or ' + fx(f, 1) + '%. A laboratory that finds clearly more than this has shown that the ' + s[2] + ' is younger.',
        meta: { kind: kind, py: '100 * math.exp(-earth.decay_constant(' + c.T + ') * ' + t + ')' } });
    }
    if (kind === 'age limit') {
      const b = r.pick(c1Between), c = c1Clocks[b.clock], young0 = r.step(60, 900, 10), old0 = young0 + r.step(150, 1300, 10), fo = roundTo(100 * Math.pow(0.5, old0 / c.T), 1), fy = roundTo(100 * Math.pow(0.5, young0 / c.T), 1);
      const to = later(fo, c.T), ty = later(fy, c.T), most = r.int(0, 1) === 1, t = most ? to : ty;
      return num({ prompt: b.say + ' ' + b.of[0] + ' still hold ' + fx(fo, 1) + '% of the ' + c.iso + ' that they began with, and ' + b.of[1] + ' ' + fx(fy, 1) + '%. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. What is the ' + (most ? 'greatest' : 'least') + ' age that the ' + b.bed + ' can have? ' + c.ask,
        answer: t, dp: 0, tol: c.step, unit: c.unit, hints: ['Put the three rocks in order first. Which dated rock was there before the ' + b.bed + ', and which came after it?', rule],
        why: b.why + ' The ' + (most ? b.old : b.young) + ' therefore sets the ' + (most ? 'greatest' : 'least') + ' age: ' + tex(sum(most ? fo : fy, c.T, near(t, c))) + ' ' + c.unit + '. The ' + (most ? b.young : b.old) + ', at ' + near(most ? ty : to, c).replace('{,}', ',') + ' ' + c.unit + ', sets the ' + (most ? 'least' : 'greatest') + '.',
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + (most ? fo : fy) + ' - 1, earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'ages and order') {
      const rocks = r.shuffle([[r.pick(['Granite', 'Ash bed']), 'uranium-235', 704, [250, 2400, 10]], [r.pick(['Lava flow', 'Dike']), 'potassium-40', 1250, [250, 2600, 10]], ['Gneiss', 'uranium-238', 4468, [500, 2900, 10]]]).map(function (q) {
        const f = roundTo(100 * Math.pow(0.5, r.step.apply(null, q[3]) / q[2]), 1); return { name: q[0], iso: q[1], T: q[2], f: f, t: later(f, q[2]) };
      });
      const rank = function (x) { return 1 + rocks.filter(function (y) { return y.t > x.t; }).length; }, byAge = rocks.slice().sort(function (a, b) { return b.t - a.t; }), least = rocks.reduce(function (a, b) { return b.f < a.f ? b : a; });
      if (byAge[0].t < 1.1 * byAge[1].t || byAge[1].t < 1.1 * byAge[2].t) again();
      const trap = least !== byAge[0], small = function (x) { return x.name.toLowerCase(); };
      return tb({ prompt: 'Three rocks were dated, each with a different isotope. Find the age of each, to three significant figures, and number the rocks in order of age, with 1 for the oldest.',
        header: ['Rock', 'Isotope', 'Half-life (million years)', 'Parent left (%)', 'Age (million years)', 'Order'],
        rows: rocks.map(function (x) { return [x.name, x.iso, c1N(x.T), fx(x.f, 1), { v: x.t, dp: 0, tol: Number((0.0098 * x.t).toPrecision(3)) }, { v: rank(x), dp: 0, tol: 0.5 }]; }),
        hints: ['The half-lives differ, so the percent left does not show which rock is oldest.', rule],
        why: rocks.map(function (x) { return x.name + ': ' + tex(sum(x.f, x.T, c1S(x.t, 3))) + ' million years.'; }).join(' ') + (trap ? ' The ' + small(byAge[0]) + ' is the oldest, although the ' + small(least) + ' has the least of its parent left, because the half-lives differ.' : ' The ' + small(least) + ' is the oldest and also has the least of its parent left, but the percent alone could not have shown it, because the half-lives differ.'),
        meta: { kind: kind, py: '[' + rocks.map(function (x) { return 'earth.decay_age(100 / ' + x.f + ' - 1, earth.decay_constant(' + x.T + ')), ' + rank(x); }).join(', ') + ']' } });
    }
    // The order of events. L: lower beds laid down, T: tilting or folding, I: dike or granite, U: upper bed laid down, F: fault. The text states which came
    // before which; a wrong order is offered only when it breaks one of the stated relations.
    const low = r.pick(['limestone', 'shale']), upper = r.pick(['sandstone', 'conglomerate']), bend = r.pick([['tilted', 'tilting', 'steeply tilted'], ['folded', 'folding', 'tightly folded']]), body = r.pick(['dike', 'granite']), order = r.pick(['LTIUF', 'LTUIF', 'LTUFI', 'LTFIU', 'LTIFU', 'LTFUI']);
    const at = function (q, x) { return q.indexOf(x); }, before = function (q, a, b) { return at(q, a) < at(q, b); }, worn = 'the worn surface under the ' + upper;
    const early = before(order, 'I', 'U'), fEarly = before(order, 'F', 'U'), fFirst = before(order, 'F', 'I');
    const sayI = (body === 'dike' ? 'A dike ' : 'A body of granite ') + (early ? (body === 'dike' ? 'cuts the ' + bend[0] + ' ' + low + ' and ends at ' + worn + '.' : 'cuts the ' + bend[0] + ' ' + low + ', and pebbles of the granite lie in the ' + upper + '.') : (body === 'dike' ? 'cuts through the ' + bend[0] + ' ' + low + ' and the ' + upper + ' alike.' : 'cuts the ' + bend[0] + ' ' + low + ' and has baked the base of the ' + upper + '.'));
    const sayF = 'A fault shifts the ' + low + (fEarly ? '' : ' and the ' + upper) + (fFirst ? '' : fEarly ? ' and the ' + body : ', and the ' + body + ' too') + (fEarly ? ' but ends at ' + worn : '') + '.' + (fFirst ? ' The ' + body + ' crosses the fault without a break.' : '');
    const whyI = early ? (body === 'dike' ? 'The dike ends at the worn surface, so it was worn down before the ' + upper + ' was laid on it.' : 'Pebbles of the granite in the ' + upper + ' show that the granite was there first.') : (body === 'dike' ? 'The dike cuts the ' + upper + ', so it is younger.' : 'The granite baked the ' + upper + ', so the ' + upper + ' was there first.');
    const whyF = { LTIUF: 'The fault shifts all the other rocks, so it came last.', LTUIF: 'The fault shifts all the other rocks, so it came last.',
      LTUFI: 'The fault shifts the ' + upper + ', so it is younger than that bed, and the ' + body + ' crosses the fault without a break, so the ' + body + ' came last.',
      LTFIU: 'The fault stops at the worn surface too, and the ' + body + ' crosses it without a break, so the fault is older than both the ' + body + ' and the ' + upper + '.',
      LTIFU: 'The fault shifts the ' + body + ' but stops at the worn surface, so it came between the ' + body + ' and the ' + upper + '.',
      LTFUI: 'The fault stops at the worn surface, so it is older than the ' + upper + '.' }[order];
    const stated = ['LT', 'LI', 'LF', 'LU', 'TU', early ? 'IU' : 'UI', fEarly ? 'FU' : 'UF', fFirst ? 'FI' : 'IF'], fits = function (q) { return stated.every(function (p) { return before(q, p[0], p[1]); }); };
    const swap = function (a, b) { return order.split('').map(function (x) { return x === a ? b : x === b ? a : x; }).join(''); }, drop = function (x) { return order.replace(x, ''); };
    // cross-cutting read the wrong way round; the contact with the upper bed misread; the fault taken for the last event; igneous rock taken for the floor; tilting taken for the last event
    const slips = r.shuffle([swap('I', 'F'), swap('I', 'U')]).concat(r.shuffle([swap('F', 'U'), drop('F') + 'F', 'I' + drop('I'), drop('T') + 'T', 'LU' + drop('U').slice(1)])).filter(function (q, i, a) { return q !== order && !fits(q) && a.indexOf(q) === i; });
    if (slips.length < 3 || !fits(order)) again();
    const names = { L: low, T: bend[1], I: body, U: upper, F: 'fault' }, list = function (q) { const t = q.split('').map(function (x) { return names[x]; }).join(', '); return t.charAt(0).toUpperCase() + t.slice(1); };
    return mc(r, { prompt: 'A cliff shows beds of ' + low + ' that are ' + bend[2] + '. A flat bed of ' + upper + ' lies across their worn edges. ' + sayI + ' ' + sayF + ' In what order did these things come about, from first to last?',
      right: list(order), wrong: slips.slice(0, 3).map(list), hints: ['Whatever cuts, tilts or shifts a rock is younger than that rock.', 'Ask of the ' + body + ' and of the fault: was the ' + upper + ' there yet?'],
      why: 'The ' + low + ' had to be there before anything could tilt or cut it. The ' + upper + ' lies flat across worn edges, so the ' + bend[1] + ' and a time of erosion came before it. ' + whyI + ' ' + whyF, meta: { kind: kind } });
  };
  const c1Word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], c1Pct = function (n) { return String(roundTo(100 / Math.pow(2, n), 1)); };

  const c1Two = function (x) { return (x < 10 ? '0' : '') + x; };
  // a time of day from hours, minutes and tenths of a second past the hour: 14:07:52.6
  const c1Clock = function (h, m, tenths) { const M1 = m + Math.floor(tenths / 600), t = tenths % 600; return c1Two((h + Math.floor(M1 / 60)) % 24) + ':' + c1Two(M1 % 60) + ':' + c1Two(Math.floor(t / 10)) + '.' + t % 10; };
  G['C1-10'] = function (r) {
    const kind = r.pick(['distance', 'lag', 'start time', 'three stations', 'epicenter']);
    const speeds = 'Take 6.0 km/s for P waves and 3.5 km/s for S waves. ', site = r.pick(['At a station', 'At a station on an island', 'At a station beside a dam', 'At a station in an old mine']), worth = '\\dfrac{6.0 \\times 3.5}{6.0 - 3.5} = 8.4';
    if (kind === 'distance') {
      const h = r.int(0, 23), m = r.int(0, 59), p = r.int(10, 599), lag = r.int(31, 415), d = E().spDistance(lag / 10, 6, 3.5);
      return num({ prompt: site + ' the P wave of an earthquake arrives at ' + c1Clock(h, m, p) + ' and the S wave at ' + c1Clock(h, m, p + lag) + '. ' + speeds + 'How far from the station did the earthquake start? Answer in kilometers, to the nearest kilometer.',
        answer: d, dp: 0, unit: 'km', hints: ['How many seconds is the S wave behind the P wave?', 'A second of lag is worth ' + tex('\\dfrac{6.0 \\times 3.5}{6.0 - 3.5}') + ' km.'],
        why: 'The S wave is ' + fx(lag / 10, 1) + ' s behind. Each second is worth ' + tex(worth) + ' km, so ' + tex('d = ' + fx(lag / 10, 1) + ' \\times 8.4 = ' + fx(d, 0)) + ' km. A slip of 0.1 s in picking a wave would change this by less than 1 km.',
        meta: { kind: kind, py: 'earth.sp_distance(' + lag / 10 + ', 6.0, 3.5)' } });
    }
    if (kind === 'lag') {
      const d = r.int(24, 340), s = d / 8.4, where = r.pick(['a hospital', 'a school', 'a railroad bridge', 'a dam', 'a small town']);
      return num({ prompt: 'An earthquake starts ' + d + ' km from ' + where + '. ' + speeds + 'How many seconds after the first P wave does the first S wave arrive there? Answer to one decimal place.',
        answer: s, dp: 1, unit: 's', hints: ['Both waves set out at the same moment. How long does each take?', 'Subtract the two travel times, or use what one second of lag is worth.'],
        why: tex('\\dfrac{' + d + '}{3.5} - \\dfrac{' + d + '}{6.0} = ' + fx(d / 3.5, 2) + ' - ' + fx(d / 6, 2) + ' = ' + fx(s, 1)) + ' s. The S wave shakes the ground harder, so the first small jolt is the time to Drop, Cover, and Hold On.',
        meta: { kind: kind, py: d + ' * (6.0 - 3.5) / (6.0 * 3.5)' } });
    }
    if (kind === 'start time') {
      const h = r.int(0, 23), m = r.int(0, 59), lag = r.step(3.4, 32, 0.1), run = 1.4 * lag, p = r.step(Math.ceil(run) + 3, 59.8, 0.1);
      if (p > 59.9) again();
      const hm = c1Two(h) + ':' + c1Two(m), d = 8.4 * lag;
      return num({ prompt: site + ' the P wave of an earthquake arrives at ' + hm + ':' + (p < 10 ? '0' : '') + fx(p, 1) + ', and the S wave comes ' + fx(lag, 1) + ' s later. ' + speeds + 'How many seconds after ' + hm + ':00 did the earthquake start? Answer to one decimal place.',
        answer: p - run, dp: 1, unit: 's', hints: ['The lag gives the distance. How long did the P wave need to cover it?', 'The earthquake started that much earlier than the P wave arrived.'],
        why: 'The distance is ' + tex(fx(lag, 1) + ' \\times 8.4 = ' + roundTo(d, 2)) + ' km, which the P wave covers in ' + tex(roundTo(d, 2) + '/6.0 = ' + roundTo(run, 2)) + ' s. The start was at ' + tex(fx(p, 1) + ' - ' + roundTo(run, 2) + ' = ' + fx(p - run, 1)) + ' s. Every station should give the same moment, and one that does not has a wrong clock or a badly picked wave.',
        meta: { kind: kind, py: p + ' - earth.sp_distance(' + lag + ', 6.0, 3.5) / 6.0' } });
    }
    if (kind === 'three stations') {
      const who = r.pick([['North station', 'East station', 'West station'], ['Harbor station', 'Hill station', 'Island station']]), t0 = r.step(2, 20, 0.1), hm = c1Two(r.int(0, 23)) + ':' + c1Two(r.int(0, 59)), ds = [], rows = [];
      while (ds.length < 3) { const d = r.int(28, 260); if (ds.every(function (x) { return Math.abs(x - d) > 14; })) ds.push(d); }
      ds.forEach(function (d, i) {
        const p = roundTo(t0 + d / 6, 1), s = roundTo(t0 + d / 3.5, 1), lag = roundTo(s - p, 1);
        rows.push({ name: who[i], p: p, s: s, lag: lag, d: 8.4 * lag });
      });
      const near = rows.reduce(function (a, b) { return b.d < a.d ? b : a; });
      return tb({ prompt: 'Three stations record one earthquake. Times are in seconds after ' + hm + ':00. ' + speeds + 'Find how far the S wave lags behind the P wave at each station, in seconds to one decimal place, and the distance to the earthquake, to the nearest kilometer.',
        header: ['Station', 'P wave (s)', 'S wave (s)', 'Lag (s)', 'Distance (km)'], rows: rows.map(function (x) { return [x.name, fx(x.p, 1), fx(x.s, 1), { v: x.lag, dp: 1 }, { v: x.d, dp: 0, tol: 0.5 }]; }),
        hints: ['The lag is the S time minus the P time.', 'A second of lag is worth ' + tex('\\dfrac{6.0 \\times 3.5}{6.0 - 3.5}') + ' km.'],
        why: 'Each second of lag is worth ' + tex(worth) + ' km. ' + rows.map(function (x) { return x.name + ': ' + tex(fx(x.s, 1) + ' - ' + fx(x.p, 1) + ' = ' + fx(x.lag, 1)) + ' s and ' + tex(fx(x.lag, 1) + ' \\times 8.4 = ' + fx(x.d, 0)) + ' km.'; }).join(' ') + ' The ' + near.name.toLowerCase() + ' is closest, and there the two waves are closest together.',
        meta: { kind: kind, py: '[' + rows.map(function (x) { return x.s + ' - ' + x.p + ', earth.sp_distance(' + x.s + ' - ' + x.p + ', 6.0, 3.5)'; }).join(', ') + ']' } });
    }
    // Four places and three stations. Each station stands where it is as far from the epicenter as from one other place, and equally far from the remaining two
    // (it lies on two perpendicular bisectors). So every distance is found at exactly two places, no choice stands out, and each wrong place fits one station.
    const cross = function (p, q, u, v) {                                // the point as far from p as from q, and as far from u as from v
      const a = q[0] - p[0], b = q[1] - p[1], c = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2, d = v[0] - u[0], e = v[1] - u[1], f = (v[0] * v[0] + v[1] * v[1] - u[0] * u[0] - u[1] * u[1]) / 2, k = a * e - b * d;
      return [(c * e - b * f) / k, (a * f - c * d) / k];
    };
    let P = null, near = null, far = null;
    for (let tries = 0; tries < 80 && !P; tries++) {
      const q = [0, 1, 2, 3].map(function () { return [r.int(0, 240), r.int(0, 240)]; }), S = [cross(q[0], q[1], q[2], q[3]), cross(q[0], q[2], q[1], q[3]), cross(q[0], q[3], q[1], q[2])];
      const gap = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, a = S.map(function (x) { return gap(x, q[0]); }), b = [gap(S[0], q[2]), gap(S[1], q[1]), gap(S[2], q[1])];
      if (a.concat(b).every(function (x) { return x > 25 && x < 290; }) && a.every(function (x, k) { return Math.abs(x - b[k]) > 0.22 * Math.max(x, b[k]); })) { P = q; near = a; far = b; }
    }
    if (!P) again();
    const lags = near.map(function (x) { return roundTo(x / 8.4, 1); }), D = lags.map(function (x) { return Math.round(8.4 * x); }), O = far.map(Math.round);
    const places = r.shuffle(['The dam', 'The hot springs', 'The old mine', 'The ferry town', 'The mountain pass']), line = function (p, o) { return p + ', ' + o[0] + ' km from station 1, ' + o[1] + ' km from station 2 and ' + o[2] + ' km from station 3'; };
    return mc(r, { prompt: 'The S wave of a shallow earthquake follows the P wave by ' + fx(lags[0], 1) + ' s at station 1, by ' + fx(lags[1], 1) + ' s at station 2 and by ' + fx(lags[2], 1) + ' s at station 3. ' + speeds + 'Which of these places was at the epicenter?',
      right: line(places[0], D), wrong: [line(places[1], [D[0], O[1], O[2]]), line(places[2], [O[0], D[1], O[2]]), line(places[3], [O[0], O[1], D[2]])], hints: ['Turn each lag into a distance. What is one second worth?', 'The epicenter has to fit every station, not only one of them.'],
      why: 'Each second of lag is worth ' + tex(worth) + ' km, so the distances are ' + tex(fx(lags[0], 1) + ' \\times 8.4 = ' + D[0]) + ', ' + tex(fx(lags[1], 1) + ' \\times 8.4 = ' + D[1]) + ' and ' + tex(fx(lags[2], 1) + ' \\times 8.4 = ' + D[2]) + ' km. Only ' + places[0].toLowerCase() + ' fits all three. Each of the other places fits one station, and one station tells how far away an earthquake was but not in which direction.', meta: { kind: kind } });
  };

  // streams that belong together: name, width, mean depth and mean speed as [lowest, highest, step]
  const c1Streams = [['A mountain creek', [2, 5, 0.5], [0.2, 0.5, 0.05], [0.5, 1.5, 0.05]], ['A small river', [10, 26, 1], [0.6, 1.6, 0.1], [0.4, 1.3, 0.05]], ['A large river', [70, 190, 5], [2.2, 5.8, 0.2], [0.6, 1.8, 0.05]]];
  // layers and their hydraulic conductivity in m/day
  const c1Layers = [['gravel', [110, 320, 10]], ['coarse sand', [25, 80, 1]], ['medium sand', [6, 20, 1]], ['fine sand', [1.5, 5, 0.5]]];
  G['C1-11'] = function (r) {
    const kind = r.pick(['gradient', 'discharge', 'same discharge', 'Darcy', 'which layer']);
    if (kind === 'gradient') {
      const scene = r.pick(['contours', 'lowland', 'height']);
      if (scene === 'contours') {
        const top = r.step(640, 2400, 20), drop = r.pick([40, 60, 80, 100, 120]), L = r.step(1.8, 7.5, 0.1), v = drop / L;
        if (v < 8 || v > 55) again();
        return num({ prompt: 'On a map a mountain stream crosses the ' + c1N(top) + ' m contour and, ' + fx(L, 1) + ' km farther along its channel, the ' + c1N(top - drop) + ' m contour. What is the average gradient of this reach? Answer in meters per kilometer, to one decimal place.',
          answer: v, dp: 1, unit: 'm/km', hints: ['How far does the water fall between the two contours?', 'Divide the fall by the distance along the channel.'],
          why: tex('\\dfrac{' + c1M(top) + ' - ' + c1M(top - drop) + '}{' + fx(L, 1) + '} = ' + fx(v, 1)) + ' m/km. Measure along the bends of the channel. The straight distance is shorter and would make the stream look too steep.',
          meta: { kind: kind, py: '1 / (' + fx(L, 1) + ' / ' + drop + ')' } });
      }
      if (scene === 'lowland') {
        const L = r.int(22, 95), v0 = r.step(0.15, 0.95, 0.01), top = r.int(60, 320), drop = Math.round(v0 * L), v = drop / L;
        if (drop < 8 || drop > top - 5) again();
        return num({ prompt: 'A river leaves a lake at ' + top + ' m above sea level. At a town ' + L + ' km farther along its channel, the river stands at ' + (top - drop) + ' m. What is the average gradient of the river between the two? Answer in meters per kilometer, to two decimal places.',
          answer: v, dp: 2, unit: 'm/km', hints: ['How far does the river fall on the way?', 'Divide the fall by the distance along the channel.'],
          why: tex('\\dfrac{' + top + ' - ' + (top - drop) + '}{' + L + '} = ' + fx(v, 2)) + ' m/km. That is a gentle slope, as rivers have in their lower courses. Near its source a stream may fall ten or fifty times as steeply.',
          meta: { kind: kind, py: '1 / (' + L + ' / ' + drop + ')' } });
      }
      const g = r.step(2.4, 18, 0.2), L = r.step(3.5, 19, 0.1), top = r.int(420, 1650), end = top - g * L;
      if (end < 60) again();
      return num({ prompt: 'A stream leaves a spring at ' + c1N(top) + ' m above sea level. Over the next ' + fx(L, 1) + ' km of its channel the average gradient is ' + fx(g, 1) + ' m per kilometer. How high above sea level is the stream at the end of that stretch? Answer in meters, to the nearest meter.',
        answer: end, dp: 0, unit: 'm', hints: ['The gradient tells how far the water falls in each kilometer.', 'Find the whole fall, and take it from the height of the spring.'],
        why: 'The stream falls ' + tex(fx(g, 1) + ' \\times ' + fx(L, 1) + ' = ' + fx(g * L, 1)) + ' m, and ' + tex(c1M(top) + ' - ' + fx(g * L, 1) + ' = ' + c1M(end)) + ' m. It is only an average: streams are usually steeper near their source than farther down.',
        meta: { kind: kind, py: top + ' - ' + fx(L, 1) + ' * ' + fx(g, 1) } });
    }
    const s = r.pick(c1Streams), w = r.step.apply(null, s[1]), d = r.step.apply(null, s[2]), v = r.step.apply(null, s[3]), Q = w * d * v, W = function (x) { return String(x); };
    if (kind === 'discharge') return num({ prompt: s[0] + ' is ' + W(w) + ' m wide and ' + fx(d, s[2][2] < 0.1 ? 2 : 1) + ' m deep on average at a gauging station, and its water moves at ' + fx(v, 2) + ' m/s on average. What is its discharge? Answer in cubic meters per second, to three significant figures.',
      answer: Q, sf: 3, unit: 'm³/s', hints: ['How much water passes in one second? Picture a block as wide and as deep as the channel.', 'The block is as long as the distance that the water moves in one second.'],
      why: tex('Q = ' + W(w) + ' \\times ' + fx(d, s[2][2] < 0.1 ? 2 : 1) + ' \\times ' + fx(v, 2) + ' = ' + c1S(Q, 3)) + ' m³/s. Use the average depth and speed. The water in the middle is deeper and faster, and its figures would make the discharge too large.',
      meta: { kind: kind, py: '(' + W(w) + ' * ' + d + ') / (1 / ' + v + ')' } });
    if (kind === 'same discharge') {
      const w2 = r.step(0.45, 0.9, 0.05) * w, wb = s[1][2] < 1 ? roundTo(w2, 1) : Math.round(w2), db = roundTo(d * r.pick([0.8, 0.9, 1.1, 1.2, 1.4, 1.6, 1.8]), s[2][2] < 0.1 ? 2 : 1), vb = Q / (wb * db), dd = s[2][2] < 0.1 ? 2 : 1;
      if (vb < 0.3 || vb > 3.2 || Math.abs(vb / v - 1) < 0.12) again();
      const gap = r.int(0, 1) ? ['under a bridge', 'under the bridge', 'around the bridge'] : ['in a rocky narrows', 'in the narrows', 'in the narrows'];
      return num({ prompt: s[0] + ' is ' + W(w) + ' m wide and ' + fx(d, dd) + ' m deep on average, and it flows at ' + fx(v, 2) + ' m/s. Farther down, ' + gap[0] + ', the channel is ' + W(wb) + ' m wide and ' + fx(db, dd) + ' m deep on average. No water joins or leaves in between. How fast does the water flow ' + gap[1] + ', on average? Answer in meters per second, to two decimal places.',
        answer: vb, dp: 2, unit: 'm/s', hints: ['The same amount of water must pass both places in every second.', 'Set width times depth times speed at one place equal to the same product at the other.'],
        why: tex('\\dfrac{' + W(w) + ' \\times ' + fx(d, dd) + ' \\times ' + fx(v, 2) + '}{' + W(wb) + ' \\times ' + fx(db, dd) + '} = ' + fx(vb, 2)) + ' m/s. ' + (vb > v ? 'The channel is smaller there, so the water has to move faster, and it can scour the bed ' + gap[2] + '.' : 'The channel is larger there, so the water moves more slowly, and it may drop some of its sand and gravel.'),
        meta: { kind: kind, py: v + ' * (' + W(w) + ' / ' + W(wb) + ') * (' + d + ' / ' + db + ')' } });
    }
    if (kind === 'Darcy') {
      const m = r.pick(c1Layers), K = r.step.apply(null, m[1]), L = r.step(150, 900, 50), b = r.int(4, 24), wide = r.step(120, 600, 20), h1 = r.step(18, 95, 0.1), dh = r.step(0.4, 7, 0.1), i = dh / L, q = K * i * b * wide, A = b * wide;
      if (i < 0.001 || i > 0.012 || q < 12 || (m[0] === 'gravel' && i > 0.004)) again();
      const where = 'Two wells reach a layer of ' + m[0] + ' that is ' + b + ' m thick and ' + wide + ' m wide. The second well lies ' + L + ' m from the first, straight down the flow. The water stands ' + fx(h1, 1) + ' m above sea level in the first well and ' + fx(h1 - dh, 1) + ' m in the second. ';
      const slope = 'The gradient is ' + tex('i = \\dfrac{' + fx(h1, 1) + ' - ' + fx(h1 - dh, 1) + '}{' + L + '} = ' + sg(i, 4)) + ' and the area is ' + tex('A = ' + b + ' \\times ' + wide + ' = ' + c1M(A)) + ' m². ';
      if (r.int(0, 2)) return num({ prompt: where + 'The hydraulic conductivity of the ' + m[0] + ' is ' + fx(K, m[1][2] < 1 ? 1 : 0) + ' m/day. How much water flows through the layer in a day? Answer in cubic meters per day, to three significant figures.',
        answer: q, sf: 3, unit: 'm³/day', hints: ['The gradient is the drop in the water level divided by the distance between the wells.', 'Darcy\'s law: ' + tex('Q = KiA') + ', with ' + tex('A') + ' the area that the water passes through, thickness times width.'],
        why: slope + 'So ' + tex('Q = KiA = ' + fx(K, m[1][2] < 1 ? 1 : 0) + ' \\times ' + sg(i, 4) + ' \\times ' + c1M(A) + ' = ' + c1S(q, 3)) + ' m³/day. That is only ' + sg(q / A, 2) + ' m³ a day through each square meter, because groundwater moves slowly.',
        meta: { kind: kind, py: 'earth.darcy(' + K + ', ' + dh + ' / ' + L + ', ' + b + ' * ' + wide + ')' } });
      const qq = Number(q.toPrecision(3)), k = qq / (i * A);
      return num({ prompt: where + 'A ditch across the whole layer catches all the water that flows through it, ' + c1N(qq, qq < 100 ? 1 : 0) + ' m³ a day. What is the hydraulic conductivity of the layer? Answer in meters per day, to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['The gradient is the drop in the water level divided by the distance between the wells.', 'Solve Darcy\'s law, ' + tex('Q = KiA') + ', for ' + tex('K') + '.'],
        why: slope + 'So ' + tex('K = \\dfrac{Q}{iA} = \\dfrac{' + c1M(qq, qq < 100 ? 1 : 0) + '}{' + sg(i, 4) + ' \\times ' + c1M(A) + '} = ' + c1S(k, 3)) + ' m/day, a usual value for ' + m[0] + '. Leaving out the gradient would give only ' + sg(qq / A, 2) + ' m/day, far too little for ' + m[0] + '.',
        meta: { kind: kind, py: qq + ' * ' + L + ' / (' + b + ' * ' + wide + ' * ' + dh + ')' } });
    }
    // four layers: the most water is found where conductivity times gradient is largest; the traps are the steepest water table and the highest conductivity
    const four = [['Gravel', r.step(100, 300, 10), r.step(0.2, 1.2, 0.1)], ['Coarse sand', r.step(25, 60, 5), r.step(1, 6, 0.5)], ['Fine sand', r.step(2, 6, 0.5), r.step(8, 32, 1)], ['Sandy clay', r.pick([0.01, 0.02, 0.05]), r.step(35, 80, 5)]].map(function (q) { return { name: q[0], K: q[1], g: q[2], v: q[1] * q[2] / 1000 }; });
    const best = four.slice().sort(function (a, b) { return b.v - a.v; });
    if (best[0].v < 1.5 * best[1].v) again();
    const say = function (q) { return q.name + ' with a conductivity of ' + q.K + ' m/day, where the water table falls ' + q.g + ' m in a kilometer'; };
    return mc(r, { prompt: 'Groundwater flows through four layers. Through which one does the most water pass in a day, for each square meter that it crosses?', right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['Neither the most open layer nor the steepest water table settles it alone.', 'By Darcy\'s law the flow through one square meter is ' + tex('Ki') + ', with ' + tex('i') + ' the fall in meters for each meter of distance.'],
      why: 'In cubic meters a day through each square meter: ' + four.map(function (q) { return q.name.toLowerCase() + ' ' + tex(q.K + ' \\times ' + roundTo(q.g / 1000, 6) + ' = ' + Number(q.v.toPrecision(2))); }).join(', ') + '. The water table is steepest in the sandy clay because so little water gets through it.', meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // C2, historical geology: ages from counts of parent and daughter atoms, and how fast a dated section piled up
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 10,000 in text and 10{,}000 in math
  const c2N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }); };
  const c2M = function (x, d) { return c2N(x, d).replace(/,/g, '{,}'); };
  // three significant figures with commas and without powers of ten
  const c2S = function (x) { const e = Math.floor(Math.log10(x) + 1e-12), k = Math.pow(10, Math.max(0, e - 2)); return c2N(k * roundTo(x / k, Math.max(0, 2 - e)), Math.max(0, 2 - e)); };
  // the clocks: parent, daughter, half-life in millions of years, the number of parent atoms a count is given for, what is dated, the range of ages in millions of years
  const c2Clocks = [
    { iso: 'uranium-238', kid: 'lead-206', T: 4468, per: 10000, of: [['a zircon crystal from a bed of volcanic ash', 'crystal'], ['a zircon crystal from a granite', 'crystal'], ['a zircon crystal from a gneiss', 'crystal']], lo: 150, hi: 3800 },
    { iso: 'uranium-235', kid: 'lead-207', T: 704, per: 1000, of: [['a zircon crystal from a bed of volcanic ash', 'crystal'], ['a zircon crystal from a granite', 'crystal']], lo: 110, hi: 2600 },
    { iso: 'rubidium-87', kid: 'strontium-87', T: 49600, per: 100000, of: [['a flake of mica from a granite', 'mica'], ['a flake of mica from a gneiss', 'mica']], lo: 300, hi: 3200 }
  ];
  // bases of periods on the International Chronostratigraphic Chart, version 2026/06, in millions of years as the chart prints them
  const c2Bases = [['Paleogene', '66.0'], ['Cretaceous', '143.1'], ['Jurassic', '201.4'], ['Triassic', '251.902'], ['Permian', '298.9'], ['Carboniferous', '358.86'], ['Devonian', '419.62'], ['Silurian', '443.1'], ['Ordovician', '486.85'], ['Cambrian', '538.8']];
  // rocks, how fast they pile up in meters per million years, the time between two ash beds and the age of the upper one in millions of years (chalk is Cretaceous)
  const c2Beds = [['chalk', [6, 30, 0.1], [0.8, 6, 0.1], [66.5, 92, 0.1]], ['shale', [15, 75, 0.1], [0.6, 4.5, 0.1], [18, 470, 0.1]], ['lake mudstone', [90, 380, 0.7], [0.3, 1.6, 0.1], [5, 250, 0.1]], ['river sandstone and mudstone', [60, 260, 0.7], [0.4, 2.5, 0.1], [5, 330, 0.1]]];
  G['C2-02'] = function (r) {
    const kind = r.pick(['age from counts', 'counts for an age', 'rate', 'dated section', 'fossil bed']);
    if (kind === 'age from counts') {
      const c = r.pick(c2Clocks), s = r.pick(c.of), D = Math.round(c.per * (Math.pow(2, r.int(c.lo, r.int(0, 1) ? 535 : c.hi) / c.T) - 1)), t = c.T * Math.log(1 + D / c.per) / Math.LN2;
      if (D < 100 || Math.abs(D / c.per - 1) < 0.03) again();
      const w = E().whenParts(t), below = E().whenParts(t * 1.02), above = E().whenParts(t * 0.98), sure = w.period && w.period === below.period && w.period === above.period;
      return num({ prompt: 'In ' + s[0] + ' a laboratory counts ' + c2N(D) + ' atoms of ' + c.kid + ' made by decay for every ' + c2N(c.per) + ' atoms of ' + c.iso + '. The half-life of ' + c.iso + ' is ' + c2N(c.T) + ' million years. How old is the ' + s[1] + '? Answer in millions of years, to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['Every daughter atom was once a parent atom. How many parents were there at the start for each one that is left?', 'With ' + tex('D') + ' daughters and ' + tex('P') + ' parents, ' + tex('t = \\dfrac{T_{1/2}}{\\ln 2}\\,\\ln\\left(1 + \\dfrac{D}{P}\\right)') + '.'],
        why: tex('t = \\dfrac{' + c2M(c.T) + '}{\\ln 2} \\times \\ln\\left(1 + \\dfrac{' + c2M(D) + '}{' + c2M(c.per) + '}\\right) = ' + c2S(t).replace(',', '{,}')) + ' million years. ' +
          (sure && t < 538 ? 'On the time scale that falls in the ' + w.period + '.' : D < c.per ? 'The half-life times ' + tex('D/P') + ' would give only ' + c2S(c.T * D / c.per) + '. That shortcut is right only when there are as many daughters as parents.' : 'There are more daughters than parents, so more than one half-life has passed, and the age must be greater than ' + c2N(c.T) + ' million years.'),
        meta: { kind: kind, py: 'earth.decay_age(' + D + ' / ' + c.per + ', earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'counts for an age') {
      const c = c2Clocks[r.int(0, 1)], per = 10000, base = r.int(0, 2) > 0 ? r.pick(c2Bases) : null, t = base ? Number(base[1]) : r.int(85, 1450), D = per * (Math.pow(2, t / c.T) - 1);
      return num({ prompt: (base ? 'The time scale puts the base of the ' + base[0] + ' at ' + base[1] + ' million years ago. A zircon crystal grew in volcanic ash at just that time. ' : 'A bed of volcanic ash is thought to be ' + c2N(t) + ' million years old. ') + 'The half-life of ' + c.iso + ' is ' + c2N(c.T) + ' million years. How many atoms of ' + c.kid + ' made by decay should ' +
        (base ? 'the crystal' : 'its zircon crystals') + ' hold today for every ' + c2N(per) + ' atoms of ' + c.iso + '? Answer to three significant figures.',
        answer: D, sf: 3, unit: 'atoms', hints: ['For each parent atom that is left today there were ' + tex('2^{t/T_{1/2}}') + ' at the start.', tex('\\dfrac{D}{P} = 2^{t/T_{1/2}} - 1') + '. Keep five figures of the power, because the 1 is taken away at the end.'],
        why: tex('D = ' + c2M(per) + ' \\times \\left(2^{' + (base ? base[1] : t) + '/' + c2M(c.T) + '} - 1\\right) = ' + c2S(D).replace(',', '{,}')) + ' atoms. A crystal that holds clearly fewer is younger, or it has lost some of its lead.',
        meta: { kind: kind, py: per + ' * math.expm1(earth.decay_constant(' + c.T + ') * ' + t + ')' } });
    }
    if (kind === 'rate') {
      const b = r.pick(c2Beds), dt = r.step.apply(null, b[2]), top = r.step.apply(null, b[3]), low = roundTo(top + dt, 1), h = roundTo(r.step.apply(null, b[1]) * dt, 1), v = h / dt, cm = r.int(0, 1) === 1;
      return num({ prompt: 'Two beds of volcanic ash in a cliff of ' + b[0] + ' have been dated. The lower one is ' + fx(low, 1) + ' million years old, the upper one is ' + fx(top, 1) + ' million years old, and ' + fx(h, 1) + ' m of rock lies between them. How fast, on average, did the section pile up? ' +
        (cm ? 'Answer in centimeters per thousand years, to two decimal places.' : 'Answer in meters per million years, to one decimal place.'),
        answer: cm ? v / 10 : v, dp: cm ? 2 : 1, unit: cm ? 'cm per thousand years' : 'm per million years', hints: ['How long did it take for the rock between the two ash beds to be laid down?', cm ? 'Divide the thickness by the time. One meter in a million years is 0.1 cm in a thousand years.' : 'Divide the thickness by that time.'],
        why: tex('\\dfrac{' + c2M(h, 1) + '}{' + fx(low, 1) + ' - ' + fx(top, 1) + '} = ' + fx(v, 1)) + ' m per million years' + (cm ? ', or ' + fx(v / 10, 2) + ' cm in a thousand years' : '') + '. It is a rate for rock. The sediment was thicker before later beds pressed the water out of it.',
        meta: { kind: kind, py: '(' + h + ' * 100) / ((' + low + ' - ' + top + ') * 1000)' + (cm ? '' : ' * 10') } });
    }
    if (kind === 'dated section') {
      const base = r.step(16, 55, 1), slow = r.int(0, 2), t0 = r.step(30, 480, 0.1), dts = [0, 1, 2].map(function (i) { return i === slow ? r.step(1.4, 3.8, 0.1) : r.step(0.5, 2.4, 0.1); });
      const hs = dts.map(function (d, i) { return roundTo(base * d * (i === slow ? r.step(0.08, 0.22, 0.01) : r.step(0.8, 1.25, 0.05)), 1); }), v = hs.map(function (h, i) { return h / dts[i]; });
      if (v.some(function (x) { const u = 10 * x; return Math.abs(u - Math.floor(u) - 0.5) < 0.03; }) || hs.some(function (h) { return h < 1.5; })) again();
      const ages = [t0]; dts.forEach(function (d, i) { ages.push(roundTo(ages[i] - d, 1)); });
      const names = ['ash 1 and ash 2', 'ash 2 and ash 3', 'ash 3 and ash 4'], cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
      return tb({ prompt: 'Four beds of volcanic ash lie in a cliff of shale, with ash 1 at the bottom and ash 4 at the top. They are ' + fx(ages[0], 1) + ', ' + fx(ages[1], 1) + ', ' + fx(ages[2], 1) + ' and ' + fx(ages[3], 1) + ' million years old, in that order. Find how long each stretch of shale took and how fast it piled up, each to one decimal place.',
        header: ['Shale between', 'Thickness (m)', 'Time (million years)', 'Rate (m per million years)'], rows: names.map(function (n, i) { return [cap(n), fx(hs[i], 1), { v: dts[i], dp: 1 }, { v: v[i], dp: 1 }]; }),
        hints: ['The time is the difference between the ages of the two ash beds.', 'The rate is the thickness divided by the time.'],
        why: names.map(function (n, i) { return cap(n) + ': ' + tex(fx(ages[i], 1) + ' - ' + fx(ages[i + 1], 1) + ' = ' + fx(dts[i], 1)) + ' million years and ' + tex(fx(hs[i], 1) + '/' + fx(dts[i], 1) + ' = ' + fx(v[i], 1)) + ' m per million years.'; }).join(' ') +
          ' The stretch between ' + names[slow] + ' is thin for its time. Either little mud came in, or beds are missing there and the section has a gap.',
        meta: { kind: kind, py: '[' + dts.map(function (d, i) { return ages[i] + ' - ' + ages[i + 1] + ', 1 / ((' + ages[i] + ' - ' + ages[i + 1] + ') / ' + hs[i] + ')'; }).join(', ') + ']' } });
    }
    // the age of a bed between two dated ones; the wrong ages: older upward, counted from the wrong ash bed, halfway whatever the height
    const top = r.step(2.4, 20, 0.1), dt = r.step(2, 14, 0.1), low = roundTo(top + dt, 1), h = r.int(24, 160), x = r.int(4, h - 4), part = x / h, vals = [low - part * dt, low + part * dt, top + part * dt, (low + top) / 2];
    if (part < 0.12 || part > 0.88 || dt < 0.2 * low || !spread(vals, 0.05)) again();
    const what = r.pick(['mammal teeth', 'fossil leaves', 'turtle bones', 'fish scales']), rock = r.pick(['mudstone', 'shale', 'siltstone']), say = function (a) { return 'About ' + fx(a, 1) + ' million years'; };
    return mc(r, { prompt: 'Two beds of volcanic ash lie ' + h + ' m apart in a cliff of ' + rock + '. The lower one is ' + fx(low, 1) + ' million years old and the upper one is ' + fx(top, 1) + ' million years old. A bed with ' + what + ' lies ' + x + ' m above the lower ash. If the section piled up at a steady rate, how old is the bed with the ' + what + '?',
      right: say(vals[0]), wrong: vals.slice(1).map(say), hints: ['Is the bed older or younger than the lower ash?', 'Find how long one meter took, and count upward from the lower ash.'],
      why: 'The ' + h + ' m of rock took ' + tex(fx(low, 1) + ' - ' + fx(top, 1) + ' = ' + fx(dt, 1)) + ' million years, so ' + x + ' m took ' + tex('\\dfrac{' + x + '}{' + h + '} \\times ' + fx(dt, 1) + ' = ' + fx(part * dt, 2)) + '. Rocks get younger upward, so the age is ' + tex(fx(low, 1) + ' - ' + fx(part * dt, 2) + ' = ' + fx(vals[0], 1)) + ' million years. A gap in the section would spoil this sum, which is why more than two dates are better.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // C3, weather and the atmosphere: pressure and thickness, humidity from Bolton's formula, cloud base and stability, the geostrophic wind
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,450 in text and 2{,}450 in math; a negative one with a true minus sign in text. Pressures in hPa take no comma.
  const c3N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c3M = function (x, d) { return c3N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  const c3Neg = function (x, d) { return x < 0 ? '(' + fx(x, d || 0) + ')' : fx(x, d || 0); };             // a negative number inside a sum
  const c3Ten = function (x) { return 10 * roundTo(x / 10, 0); };
  const c3Air = 'Use ' + tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}') + ', ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + ' and ' + tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K. ';
  const c3Hyp = 'z_2 - z_1 = \\dfrac{R_\\mathrm{d}\\overline{T}}{g}\\ln\\dfrac{p_1}{p_2}';
  // heights and what is there: the sentence, who measures, the range in m, the mean temperature of the air below in °C
  const c3High = [['A tethered balloon floats {z} m above sea level.', 'around the balloon', [400, 3500, 50], [-4, 20, 1]], ['A mountain railroad station stands {z} m above sea level.', 'at the station', [1400, 3900, 20], [-9, 14, 1]], ['An airliner cruises {z} m above sea level.', 'outside the airliner', [9600, 12000, 100], [-32, -20, 1]]];
  // layers between two pressures and the mean temperatures found in them
  const c3Layers = [[1000, 850, [-12, 22, 1]], [850, 700, [-16, 13, 1]], [700, 500, [-28, -3, 1]], [1000, 500, [-20, 11, 1]], [500, 300, [-48, -25, 1]]];
  G['C3-01'] = function (r) {
    const kind = r.pick(['pressure at a height', 'height of a pressure', 'thickness', 'mean temperature', 'stack of layers']);
    const K = function (t) { return fx(t + 273.15, 2); }, scale = function (t) { return 287 * (t + 273.15) / 9.81; };
    if (kind === 'pressure at a height') {
      const s = r.pick(c3High), z = r.step.apply(null, s[2]), p0 = r.int(998, 1032), plain = z < 5000 && r.int(0, 1) === 1, T = r.step.apply(null, s[3]), H = plain ? r.step(7.8, 8.6, 0.1) * 1000 : scale(T), p = p0 * Math.exp(-z / H);
      return num({ prompt: s[0].replace('{z}', c3N(z)) + ' The pressure at sea level below it is ' + p0 + ' hPa' + (plain ? '. Use ' + tex('p = p_0\\,e^{-z/H}') + ' with a scale height of ' + fx(H / 1000, 1) + ' km. ' : ', and the air between has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air) + 'What is the pressure ' + s[1] + '? Answer to the nearest hPa.',
        answer: p, dp: 0, unit: 'hPa', hints: [plain ? 'Put the height and the scale height in the same unit.' : 'Find the scale height first: ' + tex('H = R_\\mathrm{d}\\overline{T}/g') + ', with the temperature in kelvins.', plain ? 'The exponent is negative, because pressure falls with height.' : 'Then ' + tex('p = p_0\\,e^{-z/H}') + '.'],
        why: (plain ? '' : tex('H = \\dfrac{287 \\times ' + K(T) + '}{9.81} = ' + c3M(H)) + ' m, and ') + tex('p = ' + p0 + '\\,e^{-' + c3M(z) + '/' + c3M(H) + '} = ' + fx(p, 0)) + ' hPa. That is ' + fx(100 * p / p0, 0) + '% of the pressure at sea level, so ' + fx(100 * p / p0, 0) + '% of the mass of the air lies higher up.',
        meta: { kind: kind, py: plain ? p0 + ' / math.exp(' + z / 1000 + ' / ' + H / 1000 + ')' : p0 + ' * math.exp(-' + z + ' / (earth.thickness(math.e, 1, ' + T + ') * earth.GRAVITY / 9.81))' } });
    }
    if (kind === 'height of a pressure') {
      const p0 = r.int(1000, 1030), p = r.int(520, 900), T = Math.round((p > 700 ? 9 : p > 550 ? 1 : -6) + r.int(-9, 9)), z = scale(T) * Math.log(p0 / p), who = r.pick([['A weather balloon radios a pressure of ' + p + ' hPa.', 'the balloon'], ['A barometer on a glider reads ' + p + ' hPa.', 'the glider'], ['An observatory on a mountain reports a pressure of ' + p + ' hPa.', 'the observatory']]);
      return num({ prompt: who[0] + ' The pressure at sea level is ' + p0 + ' hPa, and the air between has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air + 'How high above sea level is ' + who[1] + '? Answer in meters, to the nearest 10 m.',
        answer: z, near: 10, unit: 'm', hints: ['The layer runs from sea level, where the pressure is larger, up to ' + who[1] + '.', tex(c3Hyp) + ', with ' + tex('p_1') + ' the pressure at the bottom and the temperature in kelvins.'],
        why: tex('\\dfrac{287 \\times ' + K(T) + '}{9.81} \\ln\\dfrac{' + p0 + '}{' + p + '} = ' + c3M(z)) + ' m, or ' + c3N(c3Ten(z)) + ' m. In air 10 °C warmer the same pressure would lie about ' + c3N(2870 / 9.81 * Math.log(p0 / p)) + ' m higher, because warm air fills more height.',
        meta: { kind: kind, py: 'earth.thickness(' + p0 + ', ' + p + ', ' + T + ') * earth.GRAVITY / 9.81' } });
    }
    const L = r.pick(c3Layers), T = r.step.apply(null, L[2]), dz = scale(T) * Math.log(L[0] / L[1]), one = 287 / 9.81 * Math.log(L[0] / L[1]), where = r.pick(['Over an airport', 'Over a ship at sea', 'Over a ski town', 'Over an island']);
    if (kind === 'thickness') return num({ prompt: where + ' the layer between the ' + L[0] + ' hPa and ' + L[1] + ' hPa surfaces has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air + 'How thick is the layer? Answer in meters, to the nearest 10 m.',
      answer: dz, near: 10, unit: 'm', hints: ['Turn the temperature into kelvins first.', tex(c3Hyp) + ', with the larger pressure on top in the logarithm.'],
      why: tex('\\dfrac{287 \\times ' + K(T) + '}{9.81} \\ln\\dfrac{' + L[0] + '}{' + L[1] + '} = ' + c3M(dz)) + ' m, or ' + c3N(c3Ten(dz)) + ' m. Each degree of warming would make this layer about ' + fx(one, 0) + ' m thicker.',
      meta: { kind: kind, py: 'earth.thickness(' + L[0] + ', ' + L[1] + ', ' + T + ') * earth.GRAVITY / 9.81' } });
    if (kind === 'mean temperature') {
      const thick = c3Ten(scale(T + r.step(-0.5, 0.5, 0.1)) * Math.log(L[0] / L[1])), kelvin = thick / one, t = kelvin - 273.15;
      if (Math.abs(t) < 0.5) again();
      return num({ prompt: where + ' the layer between the ' + L[0] + ' hPa and ' + L[1] + ' hPa surfaces is ' + c3N(thick) + ' m thick. ' + c3Air + 'What is the mean temperature of the layer? Answer in degrees Celsius, to one decimal place.',
        answer: t, dp: 1, unit: '°C', hints: ['Solve ' + tex(c3Hyp) + ' for the mean temperature.', 'The formula gives kelvins. Take away 273.15 at the end.'],
        why: tex('\\overline{T} = \\dfrac{9.81 \\times ' + c3M(thick) + '}{287 \\ln(' + L[0] + '/' + L[1] + ')} = ' + fx(kelvin, 2)) + ' K, and ' + tex(fx(kelvin, 2) + ' - 273.15 = ' + fx(t, 1)) + ' °C. A chart of thickness is a chart of temperature: where the layer is thinner, the air is colder.',
        meta: { kind: kind, py: thick + ' / (earth.R_DRY / 9.81 * (math.log(' + L[0] + ') - math.log(' + L[1] + '))) - 273.15' } });
    }
    const t1 = r.int(-6, 18), ts = [t1, t1 - r.int(7, 10), 0], P = [1000, 850, 700, 500]; ts[2] = ts[1] - r.int(11, 14);
    const exact = ts.map(function (t, i) { return scale(t) * Math.log(P[i] / P[i + 1]); }), step = exact.map(c3Ten), tops = [step[0], step[0] + step[1], step[0] + step[1] + step[2]];
    if (exact.some(function (x) { return Math.abs(x / 10 - Math.floor(x / 10) - 0.5) < 0.12; })) again();
    return tb({ prompt: 'Over a weather ship the pressure at sea level is exactly 1000 hPa. The table gives the mean temperature of three layers of the air above. ' + c3Air + 'Find the thickness of each layer and the height of its top above sea level, all to the nearest 10 m. Add up the rounded thicknesses.',
      header: ['Layer (hPa)', 'Mean temperature (°C)', 'Thickness (m)', 'Height of its top (m)'], rows: ts.map(function (t, i) { return [P[i] + ' to ' + P[i + 1], c3N(t), { v: step[i], dp: 0, tol: 5.1 }, { v: tops[i], dp: 0, tol: i ? 10.1 : 5.1 }]; }),
      hints: [tex(c3Hyp) + ', with the temperature in kelvins.', 'Each layer stands on the top of the one below it.'],
      why: ts.map(function (t, i) { return tex('\\dfrac{287 \\times ' + K(t) + '}{9.81} \\ln\\dfrac{' + P[i] + '}{' + P[i + 1] + '} = ' + c3M(exact[i])) + ' m'; }).join(', ') + '. Rounded and added up, the tops lie at ' + c3N(tops[0]) + ', ' + c3N(tops[1]) + ' and ' + c3N(tops[2]) + ' m. The first two layers hold the same mass of air, yet the upper one is thicker, although it is colder, because its air is under less pressure.',
      meta: { kind: kind, py: '[' + ts.map(function (t, i) { return 'round(earth.thickness(' + P[i] + ', ' + P[i + 1] + ', ' + t + ') * earth.GRAVITY / 98.1) * 10, ' + ts.slice(0, i + 1).map(function (u, k) { return 'round(earth.thickness(' + P[k] + ', ' + P[k + 1] + ', ' + u + ') * earth.GRAVITY / 98.1) * 10'; }).join(' + '); }).join(', ') + ']' } });
  };

  const c3Bolton = 'Use ' + tex('e_\\mathrm{s} = 6.112\\,\\exp\\left(\\dfrac{17.67\\,T}{T + 243.5}\\right)') + ' for the saturation vapor pressure in hPa, with ' + tex('T') + ' in °C. ';
  const c3Es = function (t) { return '6.112\\,\\exp\\left(\\dfrac{17.67 \\times ' + c3Neg(t, 1) + '}{' + fx(t, 1) + ' + 243.5}\\right)'; };
  // four kinds of air for the comparison: temperature in °C and relative humidity in percent
  const c3Kinds = [[[3, 10, 0.5], [96, 100, 1]], [[33, 41, 0.5], [12, 24, 1]], [[19, 25, 0.5], [42, 66, 1]], [[11, 16, 0.5], [76, 93, 1]]];
  G['C3-03'] = function (r) {
    const kind = r.pick(['relative humidity', 'dew point', 'mixing ratio', 'same air, new temperature', 'highest dew point']), es = E().satVapor;
    if (kind === 'relative humidity') {
      const T = r.step(-4, 38, 0.5), d = roundTo(T - r.step(1, 21, 0.5), 1), rh = 100 * es(d) / es(T);
      if (d < -14 || rh < 15) again();
      return num({ prompt: r.pick(['A weather station reports', 'At an airport an instrument measures']) + ' an air temperature of ' + c3N(T, 1) + ' °C and a dew point of ' + c3N(d, 1) + ' °C. ' + c3Bolton + 'What is the relative humidity? Answer to the nearest whole percent.',
        answer: rh, dp: 0, unit: '%', hints: ['The vapor that is in the air is given by the saturation value at the dew point.', 'Relative humidity is the vapor pressure divided by the saturation vapor pressure at the air temperature.'],
        why: tex('e = ' + c3Es(d) + ' = ' + fx(es(d), 2)) + ' hPa and ' + tex('e_\\mathrm{s} = ' + fx(es(T), 2)) + ' hPa at ' + c3N(T, 1) + ' °C, so the relative humidity is ' + tex(fx(es(d), 2) + '/' + fx(es(T), 2) + ' = ' + fx(rh, 0) + '\\%') + '. The dew point tells how much vapor there is, and the temperature how much there could be.',
        meta: { kind: kind, py: 'earth.relative_humidity(' + T + ', ' + d + ')' } });
    }
    const back = tex('T_\\mathrm{d} = \\dfrac{243.5\\,x}{17.67 - x}') + ' with ' + tex('x = \\ln\\dfrac{e}{6.112}');
    if (kind === 'dew point') {
      const inside = r.int(0, 1) === 1, T = inside ? r.step(18, 25, 0.5) : r.step(2, 27, 0.5), rh = inside ? r.int(28, 68) : r.int(25, 94), e = rh / 100 * es(T), d = E().dewPoint(e), x = Math.log(e / 6.112);
      if (d < -12 || Math.abs(d) < 0.3) again();
      return num({ prompt: (inside ? 'The air in a room is at ' : 'In the evening the air over a meadow is at ') + fx(T, 1) + ' °C, with a relative humidity of ' + rh + '%. ' + c3Bolton + 'What is the dew point? Answer in degrees Celsius, to one decimal place.',
        answer: d, dp: 1, unit: '°C', hints: ['Find the vapor pressure first, from the saturation value and the relative humidity.', 'Then ask at what temperature that would be the saturation value: ' + back + '.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es(T), 3) + ' = ' + fx(e, 3)) + ' hPa. Then ' + tex('x = \\ln\\dfrac{' + fx(e, 3) + '}{6.112} = ' + fx(x, 3)) + ' and ' + tex('T_\\mathrm{d} = \\dfrac{243.5 \\times ' + c3Neg(x, 3) + '}{17.67 - ' + c3Neg(x, 3) + '} = ' + fx(d, 1)) + ' °C. ' +
          (inside ? (d > 2 ? 'Drops will form on any window that is colder than that.' : 'Only a very cold window would gather water or frost in this dry air.') : d > 0 ? 'If the grass cools to that temperature in the night, dew will form on it.' : 'If the grass cools to that temperature in the night, frost will form on it.'),
        meta: { kind: kind, py: 'earth.dew_point(' + rh + ' / 100 * earth.saturation_vapor_pressure(' + T + '))' } });
    }
    if (kind === 'mixing ratio') {
      const s = r.pick([['At a station by the sea', [1002, 1030, 1]], ['At a station on a high plain', [820, 875, 1]], ['At a mountain station', [690, 760, 1]]]), p = r.step.apply(null, s[1]), cool = p < 900 ? 9 : 0, T = r.step(8, 33, 0.5) - cool, d = roundTo(T - r.step(2, 14, 0.5), 1), e = es(d), w = 622 * e / (p - e);
      if (d < -8 || w < 2) again();
      return num({ prompt: s[0] + ' the pressure is ' + p + ' hPa, the air temperature ' + c3N(T, 1) + ' °C and the dew point ' + c3N(d, 1) + ' °C. ' + c3Bolton + 'The mixing ratio is ' + tex('w = \\dfrac{622\\,e}{p - e}') + ' grams of water vapor for each kilogram of dry air. What is it here? Answer in g/kg, to one decimal place.',
        answer: w, dp: 1, unit: 'g/kg', hints: ['Which of the two temperatures tells how much vapor is in the air?', 'Put the dew point into the formula to get ' + tex('e') + ', and then use the mixing ratio.'],
        why: tex('e = ' + c3Es(d) + ' = ' + fx(e, 2)) + ' hPa, and ' + tex('w = \\dfrac{622 \\times ' + fx(e, 2) + '}{' + p + ' - ' + fx(e, 2) + '} = ' + fx(w, 1)) + ' g/kg. The air temperature is not needed. With it in place of the dew point you would get the most that the air could hold, ' + fx(622 * es(T) / (p - es(T)), 1) + ' g/kg.',
        meta: { kind: kind, py: 'earth.mixing_ratio(earth.saturation_vapor_pressure(' + d + '), ' + p + ')' } });
    }
    if (kind === 'same air, new temperature') {
      const warm = r.int(0, 1) === 1, a = warm ? r.step(-14, 9, 0.5) : r.step(20, 32, 0.5), rh = warm ? r.int(62, 96) : r.int(30, 60), b = warm ? r.step(19, 23, 0.5) : roundTo(a - r.step(4, 10, 0.5), 1), out = rh * es(a) / es(b);
      if (out > 92 || out < 10) again();
      return num({ prompt: (warm ? 'Outdoor air at ' + c3N(a, 1) + ' °C, with a relative humidity of ' + rh + '%, comes into a house and is heated to ' + fx(b, 1) + ' °C. No water is added. ' : 'On a clear evening the air over a field cools from ' + fx(a, 1) + ' °C to ' + fx(b, 1) + ' °C. It began with a relative humidity of ' + rh + '%, and no water is added or lost. ') + c3Bolton + 'What is the relative humidity afterward, if the pressure stays the same? Answer to the nearest whole percent.',
        answer: out, dp: 0, unit: '%', hints: ['The vapor pressure stays the same. What changes?', 'Divide the vapor pressure by the saturation value at the new temperature.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es(a), 3) + ' = ' + fx(rh / 100 * es(a), 2)) + ' hPa before and after. At ' + fx(b, 1) + ' °C saturation is ' + fx(es(b), 2) + ' hPa, and ' + tex(fx(rh / 100 * es(a), 2) + '/' + fx(es(b), 2) + ' = ' + fx(out, 0) + '\\%') + '. ' + (warm ? 'Heating makes the air feel dry without taking any water out of it.' : 'Cooling raises the relative humidity without adding any water. At 100% fog or dew would begin.'),
        meta: { kind: kind, py: rh + ' * math.exp(17.67 * 243.5 * (' + a + ' - ' + b + ') / ((' + a + ' + 243.5) * (' + b + ' + 243.5)))' } });
    }
    // the highest dew point belongs to the largest vapor pressure; the traps are the highest temperature and the highest relative humidity
    const four = c3Kinds.map(function (k) { const T = r.step.apply(null, k[0]), h = r.step.apply(null, k[1]); return { T: T, h: h, e: h / 100 * es(T) }; }), best = four.slice().sort(function (a, b) { return b.e - a.e; });
    if (best[0].e < 1.12 * best[1].e) again();
    const say = function (q) { return 'Air at ' + fx(q.T, 1) + ' °C with a relative humidity of ' + q.h + '%'; };
    return mc(r, { prompt: 'Four stations report the temperature and the relative humidity. ' + c3Bolton + 'Which air has the highest dew point?', right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['The dew point goes with the vapor pressure, not with the relative humidity.', 'For each station multiply the saturation vapor pressure by the relative humidity.'],
      why: 'The vapor pressures are ' + four.map(function (q) { return tex(fx(q.h / 100, 2) + ' \\times ' + fx(es(q.T), 2) + ' = ' + fx(q.e, 2)) + ' hPa at ' + fx(q.T, 1) + ' °C'; }).join(', ') + '. The most vapor means the highest dew point, here ' + fx(E().dewPoint(best[0].e), 1) + ' °C. Neither the hottest nor the most humid air has to win.', meta: { kind: kind } });
  };

  G['C3-04'] = function (r) {
    const kind = r.pick(['cloud base', 'dew point from the base', 'over the mountains', 'stable or not', 'rising air']);
    if (kind === 'cloud base') {
      const T = r.step(12, 35, 0.2), d = roundTo(T - r.step(3, 18, 0.2), 1), b = 125 * (T - d), town = r.int(0, 1) ? r.step(180, 1650, 10) : 0;
      if (d < -2) again();
      return num({ prompt: 'On a sunny afternoon small cumulus clouds grow over ' + (town ? 'a town ' + c3N(town) + ' m above sea level' : 'flat country') + '. At the ground the air is at ' + fx(T, 1) + ' °C with a dew point of ' + c3N(d, 1) + ' °C. Allow 125 m of height for each degree between the two. How high ' + (town ? 'above sea level' : 'above the ground') + ' is the base of the clouds? Answer in meters, to the nearest 10 m.',
        answer: b + town, near: 10, unit: 'm', hints: ['How many degrees lie between the temperature and the dew point?', town ? 'The rule gives the height above the ground. The question asks for the height above sea level.' : 'Multiply that spread by 125 m.'],
        why: tex('125 \\times (' + fx(T, 1) + ' - ' + c3Neg(d, 1) + ') = ' + c3M(b)) + ' m above the ground' + (town ? ', and ' + tex(c3M(town) + ' + ' + c3M(b) + ' = ' + c3M(town + b)) + ' m above sea level' : '') + '. The rule works for clouds made of air that rises from the ground, not for a layer of cloud that drifts in from elsewhere.',
        meta: { kind: kind, py: town + ' + earth.cloud_base(' + T + ', ' + d + ')' } });
    }
    if (kind === 'dew point from the base') {
      const T = r.step(14, 35, 0.2), b = r.step(450, 2300, 50), d = T - b / 125;
      if (d < 0) again();
      return num({ prompt: 'Observers at an airfield report ' + fx(T, 1) + ' °C and small cumulus clouds with their base ' + c3N(b) + ' m above the ground. The clouds are made of air that rises from the ground. Allow 125 m of height for each degree between the temperature and the dew point at the ground. What is the dew point there? Answer in degrees Celsius, to one decimal place.',
        answer: d, dp: 1, unit: '°C', hints: ['How many degrees does a base at that height stand for?', 'The dew point is lower than the temperature by that many degrees.'],
        why: tex(c3M(b) + '/125 = ' + roundTo(b / 125, 2)) + ' degrees, and ' + tex(fx(T, 1) + ' - ' + roundTo(b / 125, 2) + ' = ' + fx(d, 1)) + ' °C. Rising air cools by 9.8 °C in a kilometer and its dew point falls by only about 1.8 °C, so the two close in on each other by 8 °C in each kilometer, or 1 °C in 125 m.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.cloud_base(' + T + ', d) - ' + b + ', -40, ' + T + ')' } });
    }
    const wet = r.pick([5, 5.4, 5.6, 6, 6.4]), rates = 'Rising air cools by 9.8 °C per kilometer until its cloud forms and by ' + fx(wet, 1) + ' °C per kilometer inside the cloud';
    if (kind === 'over the mountains') {
      const T = r.step(8, 26, 0.5), base = r.step(400, 1600, 100), top = r.step(1800, 3800, 100), end = r.pick([0, 0, 200, 400, 600]), up = T - 9.8 * base / 1000 - wet * (top - base) / 1000, out = up + 9.8 * (top - end) / 1000;
      if (top - base < 800 || Math.abs(out) < 0.5) again();
      return num({ prompt: 'Moist air at ' + fx(T, 1) + ' °C leaves a coast at sea level and is pushed over a mountain range ' + c3N(top) + ' m high. Cloud forms at ' + c3N(base) + ' m, and all the water that condenses falls as rain or snow on the way up. ' + rates + '. Sinking air warms by 9.8 °C per kilometer. How warm is the air when it reaches ' + (end ? 'a valley ' + end + ' m above sea level' : 'a plain at sea level') + ' on the far side? Answer in degrees Celsius, to one decimal place.',
        answer: out, dp: 1, unit: '°C', hints: ['Follow the air in three steps: up to the cloud base, up to the crest, and down again.', 'Going down there is no cloud left, so the whole way down counts at 9.8 °C per kilometer.'],
        why: 'At the crest the air is at ' + tex(fx(T, 1) + ' - 9.8 \\times ' + fx(base / 1000, 1) + ' - ' + fx(wet, 1) + ' \\times ' + fx((top - base) / 1000, 1) + ' = ' + roundTo(up, 2)) + ' °C. On the far side it reaches ' + tex(roundTo(up, 2) + ' + 9.8 \\times ' + fx((top - end) / 1000, 1) + ' = ' + fx(out, 1)) + ' °C. ' + (end ? 'It arrives warmer than it was at the same height on the way up' : 'It arrives warmer than it set out') + ', because it keeps the heat that the vapor gave off when it condensed.',
        meta: { kind: kind, py: T + ' - 9.8 * ' + end / 1000 + ' + (9.8 - ' + wet + ') * (' + top + ' - ' + base + ') / 1000' } });
    }
    if (kind === 'stable or not') {
      // the class first, then readings that belong to it: a layer that loses more than 9.8 °C per kilometer is found close to hot ground
      const cls = r.int(0, 2), z1 = cls === 2 ? r.step(10, 60, 10) : r.step(200, 1500, 100), z2 = z1 + (cls === 2 ? r.step(250, 600, 50) : r.step(500, 2000, 100)), warmUp = cls === 0 && r.int(0, 2) === 0;
      const rate0 = cls === 0 ? (warmUp ? -r.step(1.5, 8, 0.1) : r.step(1.5, wet - 0.8, 0.1)) : cls === 1 ? r.step(wet + 0.7, 9.1, 0.1) : r.step(10.6, 14.5, 0.1), T1 = cls === 2 ? r.step(27, 39, 0.1) : warmUp ? r.step(-6, 12, 0.1) : r.step(6, 26, 0.1);
      const T2 = roundTo(T1 - rate0 * (z2 - z1) / 1000, 1), rate = (T1 - T2) / (z2 - z1) * 1000;
      if (Math.abs(rate - wet) < 0.5 || Math.abs(rate - 9.8) < 0.5 || (cls === 0) !== (rate < wet) || (cls === 2) !== (rate > 9.8)) again();
      const says = ['Dry air and cloudy air would both sink back', 'Dry air would sink back, but cloudy air would go on rising', 'Dry air and cloudy air would both go on rising', 'Dry air would go on rising, but cloudy air would sink back'];
      const name = ['stable for dry and for cloudy air', 'conditionally unstable', 'unstable for dry and for cloudy air'][cls];
      return mc(r, { prompt: 'A weather balloon measures ' + c3N(T1, 1) + ' °C at ' + c3N(z1) + ' m and ' + c3N(T2, 1) + ' °C at ' + c3N(z2) + ' m above the ground. ' + rates + '. Suppose that air from the lower level is pushed up a little. What would it do when the push stops?',
        right: says[cls], wrong: says.filter(function (_, i) { return i !== cls; }), hints: ['By how many degrees does the air around it change in each kilometer?', 'A parcel goes on rising only if it stays warmer than the air around it, that is, if it cools more slowly than the layer does.'],
        why: 'The layer cools by ' + tex('\\dfrac{' + fx(T1, 1) + ' - ' + c3Neg(T2, 1) + '}{' + roundTo((z2 - z1) / 1000, 2) + '} = ' + fx(rate, 1)) + ' °C per kilometer' + (warmUp ? ', which means that it gets warmer upward. ' : '. ') +
          (cls === 0 ? 'Even cloudy air cools faster than that, so any rising parcel is soon colder than the air around it.' : cls === 1 ? 'Dry air cools faster than that and is soon colder than the air around it. Cloudy air cools more slowly and stays warmer.' : 'Dry air and cloudy air both cool more slowly than that, so either one stays warmer than the air around it. Such layers form just above hot ground.') + ' The layer is ' + name + '.',
        meta: { kind: kind } });
    }
    // rising air against the air around it at three heights; all numbers come out to a tenth of a degree
    const T = r.step(22, 34, 0.5), base = r.pick([1000, 1500]), hs = base === 1000 ? [500, 2000, r.pick([3000, 3500])] : [1000, 2000, r.pick([3500, 4000])];
    const up = hs.map(function (h) { return roundTo(T - 9.8 * Math.min(h, base) / 1000 - wet * Math.max(0, h - base) / 1000, 1); }), mood = r.pick(['push', 'push', 'rise', 'sink']);
    const diff = mood === 'rise' ? [r.step(0.3, 1.2, 0.1), r.step(1.2, 2.6, 0.1), r.step(2.2, 5.5, 0.1)] : mood === 'sink' ? [-r.step(0.4, 1.4, 0.1), -r.step(1.3, 3, 0.1), -r.step(2.6, 6, 0.1)] : [-r.step(0.4, 1.8, 0.1), r.step(0.4, 1.9, 0.1), r.step(2, 5.5, 0.1)];
    const env = up.map(function (u, i) { return roundTo(u - diff[i], 1); });
    // the surroundings must be possible: no layer that cools faster than about 9.8 °C per kilometer
    if ([0, 1, 2].some(function (i) { const h0 = i ? hs[i - 1] : 0, t0 = i ? env[i - 1] : T; return (t0 - env[i]) / (hs[i] - h0) * 1000 > (i ? 9.4 : 12); })) again();
    return tb({ prompt: 'On a summer afternoon air leaves the ground at ' + fx(T, 1) + ' °C and rises. Its cloud forms at ' + c3N(base) + ' m. ' + rates + '. The table gives the temperature of the air around it. Find the temperature of the rising air at each height, and how much warmer it is than the air around it (a negative number if it is colder), all to one decimal place.',
      header: ['Height above the ground (m)', 'Air around it (°C)', 'Rising air (°C)', 'Rising air minus air around it (°C)'], rows: hs.map(function (h, i) { return [c3N(h), c3N(env[i], 1), { v: up[i], dp: 1 }, { v: diff[i], dp: 1 }]; }),
      hints: ['Use the faster rate up to ' + c3N(base) + ' m and the slower one above it.', 'Then take the temperature of the air around it away from that of the rising air.'],
      why: hs.map(function (h, i) { return 'At ' + c3N(h) + ' m: ' + tex(fx(T, 1) + ' - 9.8 \\times ' + fx(Math.min(h, base) / 1000, 1) + (h > base ? ' - ' + fx(wet, 1) + ' \\times ' + fx((h - base) / 1000, 1) : '') + ' = ' + fx(up[i], 1)) + ' and ' + tex(fx(up[i], 1) + ' - ' + c3Neg(env[i], 1) + ' = ' + fx(diff[i], 1)) + ' °C.'; }).join(' ') + ' ' +
        ({ push: 'Low down the rising air is colder than its surroundings and needs a push. Higher up it is warmer and goes on by itself. Thunderstorms often start in this way.', rise: 'The rising air is warmer than its surroundings at every height, so it goes on rising by itself.', sink: 'The rising air is colder than its surroundings at every height, so it sinks back as soon as the push stops.' }[mood]),
      meta: { kind: kind, py: '[' + hs.map(function (h, i) { const u = T + ' - 9.8 * min(' + h + ', ' + base + ') / 1000 - ' + wet + ' * max(0, ' + h + ' - ' + base + ') / 1000'; return u + ', ' + u + ' - (' + env[i] + ')'; }).join(', ') + ']' } });
  };

  const c3Spin = ' Use ' + tex('f = 2\\Omega\\sin\\varphi') + ' with ' + tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}') + ', and an air density of ';
  G['C3-06'] = function (r) {
    const kind = r.pick(['wind from the isobars', 'spacing of the isobars', 'pressure difference', 'three latitudes', 'direction and speed']);
    const la = r.int(28, 66), south = r.int(0, 3) === 0, rho = r.step(1.15, 1.3, 0.01), f = 2 * 7.292e-5 * Math.sin(E().rad(la)), at = la + '° ' + (south ? 'S' : 'N'), dens = fx(rho, 2) + ' kg/m³. ';
    const fSum = 'f = 2(7.292\\times10^{-5})\\sin ' + la + '^\\circ = ' + tsg(f, 4), law = tex('V = \\dfrac{1}{\\rho f}\\,\\dfrac{\\Delta p}{\\Delta n}');
    if (kind === 'wind from the isobars') {
      const map = r.int(0, 1) === 1, d = map ? r.step(130, 620, 10) : r.step(300, 900, 10), dp = map ? 4 : r.step(3, 18, 0.1), v = 100 * dp / (rho * f * d * 1000), p1 = r.step(998, 1012, 0.1);
      if (v < 4 || v > 38) again();
      return num({ prompt: (map ? 'On a weather map isobars are drawn every 4 hPa. Near ' + at + ' they run straight and lie ' + d + ' km apart. ' : 'Near ' + at + ' two ships lie ' + d + ' km apart, straight across the isobars from each other. One reports ' + fx(p1, 1) + ' hPa and the other ' + fx(p1 + dp, 1) + ' hPa. ').trim() + c3Spin + dens + 'How fast is the geostrophic wind? Answer in meters per second, to one decimal place.',
        answer: v, dp: 1, unit: 'm/s', hints: ['Turn the pressure difference into pascals and the distance into meters.', 'The pressure gradient force balances the Coriolis force: ' + law + '.'],
        why: tex(fSum) + ' per second, and ' + tex('V = \\dfrac{' + fx(100 * dp, 0) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + c3M(d * 1000) + '} = ' + fx(v, 1)) + ' m/s. Near the ground friction slows the wind and turns it a little toward the low.',
        meta: { kind: kind, py: 'earth.geostrophic(' + fx(100 * dp, 0) + ' / ' + d * 1000 + ', ' + la + ', ' + rho + ')' } });
    }
    if (kind === 'spacing of the isobars') {
      const v = r.step(6, 34, 1), d = 400 / (rho * f * v) / 1000;
      if (d < 100 || d > 750) again();
      return num({ prompt: 'A weather map near ' + at + ' has an isobar for every 4 hPa.' + c3Spin + dens + 'How far apart do straight isobars lie where the geostrophic wind blows at ' + v + ' m/s? Answer in kilometers, to three significant figures.',
        answer: d, sf: 3, unit: 'km', hints: ['Start from ' + law + ' and solve for the distance ' + tex('\\Delta n') + '.', 'Between two isobars the pressure changes by 400 Pa.'],
        why: tex(fSum) + ' per second, and ' + tex('\\Delta n = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + v + '} = ' + c3M(c3Three(1000 * d))) + ' m, or ' + sg(d, 3) + ' km. For twice the wind the isobars would lie half as far apart.',
        meta: { kind: kind, py: '400 * earth.geostrophic(1, ' + la + ', ' + rho + ') / ' + v + ' / 1000' } });
    }
    if (kind === 'pressure difference') {
      const v = r.step(6, 32, 1), d = r.step(250, 900, 10), dp = rho * f * v * d * 1000 / 100;
      if (dp < 2.5 || dp > 28) again();
      return num({ prompt: 'Near ' + at + ' a weather balloon shows a geostrophic wind of ' + v + ' m/s.' + c3Spin + dens + 'By how many hectopascals does the pressure differ between two places at the same height that lie ' + d + ' km apart, straight across the wind? Answer to one decimal place.',
        answer: dp, dp: 1, unit: 'hPa', hints: ['Solve ' + law + ' for the pressure difference ' + tex('\\Delta p') + '.', 'With meters, seconds and kilograms the answer comes in pascals. One hPa is 100 Pa.'],
        why: tex(fSum) + ' per second, and ' + tex('\\Delta p = ' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + v + ' \\times ' + c3M(d * 1000) + ' = ' + c3M(c3Three(100 * dp))) + ' Pa, or ' + fx(dp, 1) + ' hPa. The pressure is lower on the ' + (south ? 'right' : 'left') + ' of the wind, because this is the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere.',
        meta: { kind: kind, py: v + ' * ' + rho + ' * abs(earth.coriolis(' + (south ? -la : la) + ')) * ' + d + 'e3 / 100' } });
    }
    if (kind === 'three latitudes') {
      const lats = [r.int(22, 34), r.int(40, 50), r.int(57, 72)], d = r.step(260, 560, 20), fs = lats.map(function (x) { return 2 * 7.292e-5 * Math.sin(E().rad(x)); }), vs = fs.map(function (x) { return 400 / (rho * x * d * 1000); });
      const edge = function (x, k) { const u = Math.abs(x) * Math.pow(10, k); return Math.abs(u - Math.floor(u) - 0.5) < 0.06; };
      if (vs[0] > 34 || vs[2] < 4 || fs.some(function (x) { return edge(1e5 * x, 2); }) || vs.some(function (x) { return edge(x, 1); })) again();
      return tb({ prompt: 'On a map of the Northern Hemisphere isobars drawn every 4 hPa lie ' + d + ' km apart at three latitudes.' + c3Spin + dens + 'Find ' + tex('f') + ' in units of ' + tex('10^{-5}') + ' per second, to two decimal places, and the geostrophic wind, to one decimal place.',
        header: ['Latitude', tex('f') + ' (' + tex('10^{-5}') + ' per second)', 'Wind (m/s)'], rows: lats.map(function (x, i) { return [x + '° N', { v: 1e5 * fs[i], dp: 2 }, { v: vs[i], dp: 1 }]; }),
        hints: ['The Coriolis parameter grows with the sine of the latitude.', law + ', with 400 Pa between isobars and the distance in meters.'],
        why: lats.map(function (x, i) { return 'At ' + x + '°: ' + tex('f = ' + fx(1e5 * fs[i], 2) + '\\times10^{-5}') + ' per second and ' + tex('V = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + fx(1e5 * fs[i], 2) + '\\times10^{-5} \\times ' + c3M(d * 1000) + '} = ' + fx(vs[i], 1)) + ' m/s.'; }).join(' ') + ' The same spacing means a stronger wind nearer the equator, where a slower turning of the ground has to balance the same push.',
        meta: { kind: kind, py: '[' + lats.map(function (x) { return '1e5 * earth.coriolis(' + x + '), earth.geostrophic(400 / ' + d + 'e3, ' + x + ', ' + rho + ')'; }).join(', ') + ']' } });
    }
    // two directions and two speeds make the four choices, so neither the direction nor the speed stands out
    const lowAt = r.pick(['north', 'south', 'east', 'west']), km = r.step(400, 1000, 50), high = r.int(1016, 1032), low = high - r.int(6, 22), v = 100 * (high - low) / (rho * f * km * 1000);
    // with the low on the left (Northern Hemisphere) the wind comes from: low in the north, west; in the south, east; in the east, north; in the west, south
    const from = { north: 'west', south: 'east', east: 'north', west: 'south' }, other = { north: 'south', south: 'north', east: 'west', west: 'east' }, right = south ? other[from[lowAt]] : from[lowAt], turned = r.int(0, 1) ? other[right] : other[lowAt];
    if (v < 5 || v > 24) again();
    const say = function (q, x) { return 'From the ' + q + ', at ' + fx(x, 0) + ' m/s'; };
    return mc(r, { prompt: 'Near ' + at + ' the sea-level pressure is ' + high + ' hPa at one town and ' + low + ' hPa at another, ' + km + ' km to the ' + lowAt + '. The isobars between them are straight and evenly spaced.' + c3Spin + dens + 'What geostrophic wind blows between the towns?',
      right: say(right, v), wrong: [say(turned, v), say(right, 2 * v), say(turned, 2 * v)], hints: ['The wind does not blow from high to low. It blows along the isobars, with low pressure on its left in the Northern Hemisphere and on its right in the Southern.', law + ', with the pressure in pascals and the distance in meters.'],
      why: 'Low pressure lies to the ' + lowAt + ' and must be on the ' + (south ? 'right' : 'left') + ' of the wind in the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere, so the wind blows toward the ' + other[right] + ', from the ' + right + '. ' + tex(fSum) + ' per second, and ' + tex('V = \\dfrac{' + fx(100 * (high - low), 0) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + c3M(km * 1000) + '} = ' + fx(v, 0)) + ' m/s. Leaving out the 2 in ' + tex('2\\Omega\\sin\\varphi') + ' would double the speed.',
      meta: { kind: kind } });
  };
  // three significant figures as a plain number
  const c3Three = function (x) { return Number(x.toPrecision(3)); };

  // ---------------------------------------------------------------------------------------------------------------------
  // C4, oceanography: density of seawater and salt budgets, waves in deep and shallow water, tides from two constituents
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,800 in text and 2{,}800 in math; a negative one with a true minus sign in text
  const c4N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c4M = function (x, d) { return c4N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  const c4Neg = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };                        // a negative number inside a sum
  const c4Three = function (x) { const e = Math.floor(Math.log10(x) + 1e-12), k = Math.pow(10, Math.max(0, e - 2)); return c4M(k * roundTo(x / k, Math.max(0, 2 - e)), Math.max(0, 2 - e)); };   // 4,310 with three figures, as math
  const c4Rho = function (T, S) { return 1027 - 0.17 * (T - 10) + 0.78 * (S - 35); };
  const c4Line = 'Near 10 °C the density of seawater at the surface is close to ' + tex('\\rho = 1027 - 0.17\\,(T - 10) + 0.78\\,(S - 35)') + ' kg/m³, with the temperature ' + tex('T') + ' in °C and the salinity ' + tex('S') + ' in grams of salt per kilogram. ';
  const c4Sum = function (T, S) { return '1027 - 0.17 \\times ' + c4Neg(T - 10, 1) + ' + 0.78 \\times ' + c4Neg(S - 35, 1); };
  G['C4-03'] = function (r) {
    const kind = r.pick(['density', 'equal density', 'salt stays', 'through the strait', 'three layers']);
    if (kind === 'density') {
      const T = r.step(4, 18, 0.1), S = r.step(33, 37, 0.1), d = c4Rho(T, S), a = -0.17 * (T - 10), b = 0.78 * (S - 35);
      if (Math.abs(T - 10) < 0.6 || Math.abs(S - 35) < 0.25) again();
      return num({ prompt: r.pick(['A bucket of surface water', 'A bottle filled just below the surface']) + ' has a temperature of ' + fx(T, 1) + ' °C and a salinity of ' + fx(S, 1) + ' g/kg. ' + c4Line + 'What is its density? Answer in kg/m³, to two decimal places.',
        answer: d, dp: 2, unit: 'kg/m³', hints: ['Find the two differences first, from 10 °C and from 35 g/kg. Each may be negative.', 'Warmth makes water lighter and salt makes it heavier.'],
        why: tex('\\rho = ' + c4Sum(T, S) + ' = ' + fx(d, 2)) + ' kg/m³. Being ' + (T > 10 ? 'warmer' : 'colder') + ' than 10 °C ' + (a < 0 ? 'takes away ' : 'adds ') + fx(Math.abs(a), 2) + ', and being ' + (S > 35 ? 'saltier' : 'fresher') + ' than 35 g/kg ' + (b < 0 ? 'takes away ' : 'adds ') + fx(Math.abs(b), 2) + '.',
        meta: { kind: kind, py: '1027 + 1.7 - 27.3 - 0.17 * ' + T + ' + 0.78 * ' + S } });
    }
    if (kind === 'equal density') {
      const T1 = r.step(5, 13, 0.1), S1 = r.step(34, 36, 0.1), S2 = roundTo(S1 + r.step(0.3, 1.4, 0.1) * (r.int(0, 2) ? 1 : -1), 1), T2 = T1 + 0.78 * (S2 - S1) / 0.17, salty = S2 > S1;
      if (T2 < 2 || T2 > 19) again();
      return num({ prompt: 'A basin is filled with water of ' + fx(T1, 1) + ' °C and ' + fx(S1, 1) + ' g/kg. ' + (salty ? 'Saltier' : 'Fresher') + ' water, with ' + fx(S2, 1) + ' g/kg, flows in from the side. ' + c4Line + 'At what temperature would the ' + (salty ? 'saltier' : 'fresher') + ' water have just the same density as the water in the basin? Answer in degrees Celsius, to one decimal place.',
        answer: T2, dp: 1, unit: '°C', hints: ['How much density does the difference in salinity ' + (salty ? 'add' : 'take away') + '?', 'Each degree of warming takes away 0.17 kg/m³. How many degrees make up for the salt?'],
        why: 'The salt makes a difference of ' + tex('0.78 \\times ' + fx(Math.abs(S2 - S1), 1) + ' = ' + fx(0.78 * Math.abs(S2 - S1), 3)) + ' kg/m³, which is worth ' + tex(fx(0.78 * Math.abs(S2 - S1), 3) + '/0.17 = ' + fx(Math.abs(T2 - T1), 2)) + ' degrees. So ' + tex('T = ' + fx(T1, 1) + (salty ? ' + ' : ' - ') + fx(Math.abs(T2 - T1), 2) + ' = ' + fx(T2, 1)) + ' °C. If the ' + (salty ? 'saltier' : 'fresher') + ' water is colder than that it sinks under the water of the basin, and if it is warmer it spreads over the top.',
        meta: { kind: kind, py: 'earth.solve(lambda x: (0.78 * ' + S2 + ' - 0.17 * x) - (0.78 * ' + S1 + ' - 0.17 * ' + T1 + '), -40, 60)' } });
    }
    if (kind === 'salt stays') {
      const scene = r.pick(['lagoon', 'estuary', 'ice']);
      if (scene === 'lagoon') {
        const d1 = r.step(0.8, 3, 0.05), d2 = roundTo(d1 * r.step(0.35, 0.85, 0.01), 2), S = r.step(33, 38, 0.5), out = S * d1 / d2;
        return num({ prompt: 'A sandbar cuts off a lagoon from the sea. The lagoon is ' + fx(d1, 2) + ' m deep, has steep sides, and holds water with a salinity of ' + fx(S, 1) + ' g/kg. In a dry summer it shrinks to a depth of ' + fx(d2, 2) + ' m, and no water flows in or out. What is its salinity then? Ignore the small change in density. Answer in g/kg, to one decimal place.',
          answer: out, dp: 1, unit: 'g/kg', hints: ['Water leaves as vapor. What happens to the salt?', 'The depth times the salinity must stay the same.'],
          why: tex('\\dfrac{' + fx(S, 1) + ' \\times ' + fx(d1, 2) + '}{' + fx(d2, 2) + '} = ' + fx(out, 1)) + ' g/kg. All of the salt is still there, dissolved in less water.', meta: { kind: kind, py: S + ' / (' + d2 + ' / ' + d1 + ')' } });
      }
      if (scene === 'estuary') {
        const a = r.step(0.5, 6, 0.1), b = r.step(2, 14, 0.1), S = r.step(31, 36, 0.1), out = S * b / (a + b);
        if (out < 9 || out > 32) again();
        return num({ prompt: 'After heavy rain a river pours ' + fx(a, 1) + ' million m³ of fresh water into a bay that holds ' + fx(b, 1) + ' million m³ of seawater with a salinity of ' + fx(S, 1) + ' g/kg. Take the river water as free of salt, and suppose that the two mix completely before any water leaves. What is the salinity of the mixture? Ignore the small difference in density. Answer in g/kg, to one decimal place.',
          answer: out, dp: 1, unit: 'g/kg', hints: ['The river adds water but no salt.', 'Spread the salt of the seawater through the whole volume.'],
          why: tex('\\dfrac{' + fx(b, 1) + ' \\times ' + fx(S, 1) + '}{' + fx(a, 1) + ' + ' + fx(b, 1) + '} = ' + fx(out, 1)) + ' g/kg. The salt is only that of the seawater, spread through more water. A plain average of 0 and ' + fx(S, 1) + ' would be right only for equal volumes.', meta: { kind: kind, py: S + ' * (1 - ' + a + ' / (' + a + ' + ' + b + '))' } });
      }
      const S = r.step(32, 35.5, 0.1), ice = r.step(120, 400, 10), si = r.step(3, 9, 0.5), out = (1000 * S - ice * si) / (1000 - ice);
      return num({ prompt: 'In a polar bay 1,000 kg of seawater with a salinity of ' + fx(S, 1) + ' g/kg freezes in part. The ' + ice + ' kg of sea ice that forms keeps ' + fx(si, 1) + ' g of salt per kilogram, and the rest of the salt stays in the water. What is the salinity of the water that is left? Answer in g/kg, to one decimal place.',
        answer: out, dp: 1, unit: 'g/kg', hints: ['How many grams of salt were there at the start, and how many went into the ice?', 'Divide the salt that is left by the kilograms of water that are left.'],
        why: tex('\\dfrac{1{,}000 \\times ' + fx(S, 1) + ' - ' + ice + ' \\times ' + fx(si, 1) + '}{1{,}000 - ' + ice + '} = \\dfrac{' + c4M(1000 * S - ice * si) + '}{' + (1000 - ice) + '} = ' + fx(out, 1)) + ' g/kg. Water this cold and salty is dense and sinks, which is how some of the densest water in the ocean is made.',
        meta: { kind: kind, py: S + ' + ' + ice + ' * (' + S + ' - ' + si + ') / (1000 - ' + ice + ')' } });
    }
    if (kind === 'through the strait') {
      // a sea that loses water to the air (saltier water leaves below) or one that rivers fill (fresher water leaves at the top)
      const dry = r.int(0, 1) === 1, Si = r.step(35.4, 36.8, 0.1), So = roundTo(dry ? Si + r.step(1.2, 4, 0.1) : Si - r.step(8, 19, 0.1), 1);
      const sea = dry ? 'An invented sea in a dry climate loses more water to the air than rain and rivers bring. Ocean water with a salinity of ' + fx(Si, 1) + ' g/kg flows in at the top of its strait, and water with ' + fx(So, 1) + ' g/kg flows out below. ' :
        'Large rivers bring an invented sea more water than it loses to the air. Water with a salinity of ' + fx(So, 1) + ' g/kg flows out at the top of its strait, and ocean water with ' + fx(Si, 1) + ' g/kg flows in below. ', steady = 'The amounts of water and of salt in the sea do not change over the years. ';
      if (r.int(0, 1)) {
        const qi = dry ? r.step(0.4, 1.8, 0.05) : r.step(0.1, 0.5, 0.01), qo = qi * Si / So, net = Math.abs(qo - qi);
        return num({ prompt: sea + 'The inflow from the ocean is ' + fx(qi, 2) + ' million m³/s. ' + steady + 'How large is the outflow? Answer in million m³/s, to three significant figures.', answer: qo, sf: 3, unit: 'million m³/s',
          hints: ['The salt that comes in must equal the salt that goes out.', 'The amount of salt goes with the flow times the salinity.'],
          why: tex('\\dfrac{' + fx(qi, 2) + ' \\times ' + fx(Si, 1) + '}{' + fx(So, 1) + '} = ' + sg(qo, 3)) + ' million m³/s. The difference, ' + sg(net, 2) + ' million m³/s, is the water that ' + (dry ? 'the sea loses to the air beyond what rain and rivers bring.' : 'rivers and rain bring beyond what the sea loses to the air.'),
          meta: { kind: kind, py: qi + ' / (' + So + ' / ' + Si + ')' } });
      }
      const net = dry ? r.step(0.02, 0.09, 0.005) : r.step(0.05, 0.4, 0.01), qi = net * So / Math.abs(So - Si);
      return num({ prompt: sea + (dry ? 'The net loss of water to the air is ' : 'The net gain of fresh water is ') + fx(net, 3).replace(/0$/, '') + ' million m³/s. ' + steady + 'How large must the inflow from the ocean be? Answer in million m³/s, to three significant figures.', answer: qi, sf: 3, unit: 'million m³/s',
        hints: ['Write one balance for water and one for salt. The outflow is the inflow ' + (dry ? 'minus the net loss.' : 'plus the net gain.'), 'Flow times salinity must be the same for the inflow and the outflow.'],
        why: 'With inflow ' + tex('Q') + ', the salt balance is ' + tex(fx(Si, 1) + '\\,Q = ' + fx(So, 1) + '\\,(Q ' + (dry ? '-' : '+') + ' ' + fx(net, 3).replace(/0$/, '') + ')') + ', so ' + tex('Q = \\dfrac{' + fx(So, 1) + ' \\times ' + fx(net, 3).replace(/0$/, '') + '}{' + (dry ? fx(So, 1) + ' - ' + fx(Si, 1) : fx(Si, 1) + ' - ' + fx(So, 1)) + '} = ' + sg(qi, 3)) + ' million m³/s. ' +
          (dry ? 'That is ' + fx(qi / net, 0) + ' times the water that is lost, because the outflow is only a little saltier than the inflow and must be large to carry the salt away.' : 'The outflow is ' + sg(qi + net, 3) + ' million m³/s, larger than the inflow by the fresh water that the rivers bring.'),
        meta: { kind: kind, py: net + ' / abs(1 - ' + Si + ' / ' + So + ')' } });
    }
    const w = [0, 1, 2].map(function (i) { const T = r.step(3, 18, 0.1), S = r.step(33.2, 36.8, 0.1); return { name: 'Sample ' + (i + 1), T: T, S: S, d: c4Rho(T, S) }; });
    const byRho = w.slice().sort(function (a, b) { return a.d - b.d; }), rank = function (x) { return byRho.indexOf(x) + 1; }, salt = w.reduce(function (a, b) { return b.S > a.S ? b : a; }), cold = w.reduce(function (a, b) { return b.T < a.T ? b : a; });
    if (byRho[1].d - byRho[0].d < 0.15 || byRho[2].d - byRho[1].d < 0.15 || salt === cold || w.some(function (x) { const u = 100 * x.d; return Math.abs(u - Math.floor(u) - 0.5) < 0.05; })) again();
    return tb({ prompt: 'Three samples of seawater are poured gently into a tall glass tank and settle in layers without mixing. ' + c4Line + 'Find the density of each sample to two decimal places, and number the layers from 1 at the top to 3 at the bottom.',
      header: ['Water', 'Temperature (°C)', 'Salinity (g/kg)', 'Density (kg/m³)', 'Layer'], rows: w.map(function (x) { return [x.name, fx(x.T, 1), fx(x.S, 1), { v: x.d, dp: 2 }, { v: rank(x), dp: 0, tol: 0.5 }]; }),
      hints: ['Put each temperature and salinity into the formula.', 'The lightest water ends up on top.'],
      why: w.map(function (x) { return x.name + ': ' + tex(c4Sum(x.T, x.S) + ' = ' + fx(x.d, 2)) + ' kg/m³.'; }).join(' ') + ' ' + byRho[2].name + ' is the heaviest and lies at the bottom' + (byRho[2] === salt ? '. It is the saltiest, but not the coldest.' : byRho[2] === cold ? '. It is the coldest, but not the saltiest.' : ', although it is neither the saltiest nor the coldest.'),
      meta: { kind: kind, py: '[' + w.map(function (x) { return '1027 + 1.7 - 27.3 - 0.17 * ' + x.T + ' + 0.78 * ' + x.S + ', ' + rank(x); }).join(', ') + ']' } });
  };

  const c4Deep = 'Where the water is deeper than half a wavelength, ' + tex('c = \\dfrac{gT}{2\\pi}') + ' and ' + tex('L = \\dfrac{gT^2}{2\\pi}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '. ';
  G['C4-07'] = function (r) {
    const kind = r.pick(['deep water', 'period of a swell', 'tsunami', 'onto the shoal', 'fastest wave']), g = 9.81, tau = 2 * Math.PI;
    if (kind === 'deep water') {
      const T = r.step(5, 19, 0.5), L = g * T * T / tau, c = g * T / tau, len = r.int(0, 1) === 1, ts = String(T);
      return num({ prompt: 'A swell with a period of ' + ts + ' s crosses the open ocean. ' + c4Deep + (len ? 'How far apart are its crests? Answer in meters, to three significant figures.' : 'How fast do its crests move? Answer in meters per second, to one decimal place.'),
        answer: len ? L : c, sf: len ? 3 : null, dp: len ? null : 1, unit: len ? 'm' : 'm/s', hints: ['In deep water the period alone sets the speed and the length of a wave.', len ? 'Square the period before you multiply.' : 'Longer periods mean faster waves.'],
        why: tex(len ? 'L = \\dfrac{9.81 \\times ' + ts + '^2}{2\\pi} = ' + c4Three(L) : 'c = \\dfrac{9.81 \\times ' + ts + '}{2\\pi} = ' + fx(c, 1)) + (len ? ' m. ' : ' m/s. ') + 'For this swell the sea counts as deep wherever there is more than ' + fx(L / 2, 0) + ' m of water.',
        meta: { kind: kind, py: len ? 'earth.wavelength(' + ts + ', 5000) * 9.81 / earth.GRAVITY' : 'earth.wave_speed(' + ts + ', 5000) * 9.81 / earth.GRAVITY' } });
    }
    if (kind === 'period of a swell') {
      const L = r.int(45, 480), T = Math.sqrt(tau * L / g);
      return num({ prompt: r.pick(['A picture from a satellite shows', 'From an airplane a pilot sees']) + ' a swell in the open ocean with crests ' + L + ' m apart. Where the water is deeper than half a wavelength, ' + tex('L = \\dfrac{gT^2}{2\\pi}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '. What is the period of the swell? Answer in seconds, to one decimal place.',
        answer: T, dp: 1, unit: 's', hints: ['Solve the formula for ' + tex('T^2') + ' first.', 'Then take the square root.'],
        why: tex('T = \\sqrt{\\dfrac{2\\pi \\times ' + L + '}{9.81}} = ' + fx(T, 1)) + ' s. ' + (T > 12 ? 'Periods this long come from large storms, often far away.' : T < 7 ? 'Periods this short belong to waves raised by winds nearby.' : 'A crest passes a fixed buoy once in that time, and the period stays the same all the way to the beach.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: earth.wavelength(T, 9000) * 9.81 / earth.GRAVITY - ' + L + ', 1, 40)' } });
    }
    if (kind === 'tsunami') {
      const rule = 'A tsunami is so long that even the deep ocean is shallow for it, so its speed is ' + tex('c = \\sqrt{gh}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + ' and ' + tex('h') + ' the depth of the water. ', D = r.step(700, 6500, 50);
      if (r.int(0, 1)) {
        const h = r.step(3000, 5200, 50), c = Math.sqrt(g * h), t = D * 1000 / c / 3600;
        return num({ prompt: 'An earthquake under the sea sends out a tsunami. An island lies ' + c4N(D) + ' km away, across ocean that is ' + c4N(h) + ' m deep on average. ' + rule + 'How many hours does the tsunami take to reach the island? Answer to two decimal places.',
          answer: t, dp: 2, tol: 0.01, unit: 'hours', hints: ['Find the speed in meters per second first.', 'Divide the distance in meters by the speed, and turn the seconds into hours.'],
          why: tex('c = \\sqrt{9.81 \\times ' + c4M(h) + '} = ' + fx(c, 1)) + ' m/s, and ' + tex('\\dfrac{' + c4M(D * 1000) + '}{' + fx(c, 1) + ' \\times 3{,}600} = ' + fx(t, 2)) + ' hours. A coast close to the earthquake has only minutes, so strong or long shaking there means going to high ground at once, without waiting for a warning.',
          meta: { kind: kind, py: D + ' / (math.sqrt(9.81 * ' + h + ') * 3.6)' } });
      }
      const h0 = r.step(3000, 5200, 50), t = roundTo(D * 1000 / Math.sqrt(g * h0) / 3600, 2), c = D * 1000 / (t * 3600), h = c * c / g;
      return num({ prompt: 'The first wave of a tsunami crosses ' + c4N(D) + ' km of open ocean in ' + fx(t, 2) + ' hours. ' + rule + 'What average depth does this crossing point to? Answer in meters, to three significant figures.',
        answer: h, sf: 3, unit: 'm', hints: ['How fast did the wave travel, in meters per second?', 'Square the speed and divide by ' + tex('g') + '.'],
        why: tex('c = \\dfrac{' + c4M(D * 1000) + '}{' + fx(t, 2) + ' \\times 3{,}600} = ' + fx(c, 1)) + ' m/s, and ' + tex('h = \\dfrac{c^2}{g} = \\dfrac{' + fx(c, 1) + '^2}{9.81} = ' + c4Three(h)) + ' m. The wave feels the whole depth of the ocean, which is why its speed tells the depth.',
        meta: { kind: kind, py: '(' + D + ' / ' + t + ' / 3.6) ** 2 / 9.81' } });
    }
    if (kind === 'onto the shoal') {
      const T = r.step(9, 18, 0.5), h = r.step(1.5, 5, 0.5), cd = g * T / tau, Ld = cd * T, cs = Math.sqrt(g * h), Ls = cs * T, ts = String(T);
      if (h / Ls > 0.047) again();
      const three = function (x) { return { v: x, dp: Math.max(0, 2 - Math.floor(Math.log10(x))), tol: Number((0.0098 * x).toPrecision(3)) }; };
      return tb({ prompt: 'A swell with a period of ' + ts + ' s comes in from the open ocean and passes over a shoal where the water is ' + fx(h, 1) + ' m deep. ' + c4Deep + 'Where the water is shallower than a twentieth of a wavelength, as it is over this shoal, ' + tex('c = \\sqrt{gh}') + ' and ' + tex('L = cT') + '. Fill in the speed and the wavelength in both places, to three significant figures.',
        header: ['Place', 'Speed (m/s)', 'Wavelength (m)'], rows: [['Open ocean', three(cd), three(Ld)], ['Over the shoal', three(cs), three(Ls)]],
        hints: ['In deep water the depth does not matter, and in shallow water the period does not matter for the speed.', 'The period is the same in both places.'],
        why: 'In the open ocean ' + tex('c = \\dfrac{9.81 \\times ' + ts + '}{2\\pi} = ' + sg(cd, 3)) + ' m/s and ' + tex('L = \\dfrac{9.81 \\times ' + ts + '^2}{2\\pi} = ' + sg(Ld, 3)) + ' m. Over the shoal ' + tex('c = \\sqrt{9.81 \\times ' + fx(h, 1) + '} = ' + sg(cs, 3)) + ' m/s and ' + tex('L = \\sqrt{9.81 \\times ' + fx(h, 1) + '} \\times ' + ts + ' = ' + sg(Ls, 3)) + ' m. The waves slow down and crowd together, and because each carries its energy in a shorter space they grow taller.',
        meta: { kind: kind, py: '[9.81 / math.tau * ' + ts + ', earth.wavelength(' + ts + ', 5000) * 9.81 / earth.GRAVITY, (9.81 * ' + h + ') ** 0.5, ' + ts + ' * (9.81 * ' + h + ') ** 0.5]' } });
    }
    // four waves: a long swell and a short one in deep water, a tsunami on a shelf, and the longest swell of all on a shoal
    const T1 = r.step(12, 18, 1), T2 = r.step(5, 9, 1), T3 = T1 + r.int(1, 3), h1 = r.step(3000, 4500, 100), h2 = h1 + r.step(400, 1500, 100), hs = r.step(15, 110, 5), h3 = r.step(1.5, 4, 0.5);
    const four = [{ t: 'A swell with a period of ' + T1 + ' s where the sea is ' + c4N(h1) + ' m deep', v: g * T1 / tau, s: 'c = \\dfrac{9.81 \\times ' + T1 + '}{2\\pi} = ' }, { t: 'A swell with a period of ' + T2 + ' s where the sea is ' + c4N(h2) + ' m deep', v: g * T2 / tau, s: 'c = \\dfrac{9.81 \\times ' + T2 + '}{2\\pi} = ' },
      { t: 'A tsunami with a period of 1,200 s where the sea is ' + hs + ' m deep', v: Math.sqrt(g * hs), s: 'c = \\sqrt{9.81 \\times ' + hs + '} = ' }, { t: 'A swell with a period of ' + T3 + ' s where the sea is ' + fx(h3, 1) + ' m deep', v: Math.sqrt(g * h3), s: 'c = \\sqrt{9.81 \\times ' + fx(h3, 1) + '} = ' }];
    const best = four.slice().sort(function (a, b) { return b.v - a.v; });
    if (best[0].v < 1.15 * best[1].v || h3 / (T3 * Math.sqrt(g * h3)) > 0.047) again();
    return mc(r, { prompt: 'Four waves travel in different places. ' + c4Deep + 'Where the water is shallower than a twentieth of a wavelength, ' + tex('c = \\sqrt{gh}') + '. One of these two rules holds for each wave here. Which wave travels fastest?', right: best[0].t, wrong: best.slice(1).map(function (q) { return q.t; }),
      hints: ['Decide for each wave whether the water is deep or shallow for it. The wavelength decides, not the depth alone.', 'In deep water the period sets the speed, and in shallow water the depth sets it.'],
      why: 'The two swells over thousands of meters of water are deep-water waves: ' + tex(four[0].s + fx(four[0].v, 1)) + ' m/s and ' + tex(four[1].s + fx(four[1].v, 1)) + ' m/s. The tsunami is hundreds of times as long as the sea there is deep, and ' + tex(four[2].s + fx(four[2].v, 1)) + ' m/s. The swell in ' + fx(h3, 1) + ' m of water feels the bottom, and ' + tex(four[3].s + fx(four[3].v, 1)) + ' m/s. Neither the greatest depth nor the longest period settles it alone.', meta: { kind: kind } });
  };

  // the parts of the tide: name for the reader, period in hours as the prompts print it
  const c4Parts = { M2: ['the main tide of the Moon', 12.42], S2: ['the main tide of the Sun', 12], K1: ['a daily tide', 23.93] };
  const c4Days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  G['C4-08'] = function (r) {
    const kind = r.pick(['height at a time', 'spring and neap', 'next high water', 'spring to spring', 'two parts']), cos = function (t, P) { return Math.cos(2 * Math.PI * t / P); };
    const A = r.step(0.4, 2.4, 0.01), B = roundTo(A * r.step(0.25, 0.48, 0.01), 2), low = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    if (kind === 'height at a time' || kind === 'two parts') {
      const two = kind === 'height at a time' && r.int(0, 2) === 0 ? 'K1' : 'S2', P = 12.42, Q = c4Parts[two][1], b0 = r.step(0.4, 5.6, 0.1);
      const term = function (a, t, p) { return fx(a, 2) + '\\cos\\dfrac{360^\\circ \\times ' + c4Neg(t, 1) + '}{' + fx(p, 2) + '}'; };
      const start = 'At a port the tide is the sum of two parts: ' + c4Parts.M2[0] + ', with an amplitude of ' + fx(A, 2) + ' m and a period of 12.42 h, and ' + c4Parts[two][0] + ', with an amplitude of ' + fx(B, 2) + ' m and a period of ' + fx(Q, 2) + ' h. The first is highest at ' + tex('t = 0') + ' and the second at ' + tex('t = ' + fx(b0, 1)) + ' h, so ' +
        tex('h = ' + fx(A, 2) + '\\cos\\dfrac{360^\\circ\\,t}{12.42} + ' + fx(B, 2) + '\\cos\\dfrac{360^\\circ\\,(t - ' + fx(b0, 1) + ')}{' + fx(Q, 2) + '}') + ' meters above mean sea level. ';
      const pyOne = function (a, t, p) { return a + ' * math.sin(math.radians(90 - 360 * (' + t + ') / ' + p + '))'; };
      if (kind === 'height at a time') {
        const t = r.step(1, 23.5, 0.5), m = A * cos(t, P), s = B * cos(t - b0, Q), h = m + s, bar = r.int(0, 1) ? r.step(1.4, 4.5, 0.1) : 0, out = bar + h;
        if (Math.abs(out) < 0.12 || (bar && out < 0.3)) again();
        return num({ prompt: start + (bar ? 'The sandbar at the harbor mouth lies ' + fx(bar, 1) + ' m below mean sea level. How deep is the water over it at ' + tex('t = ' + fx(t, 1)) + ' h? Answer in meters, to two decimal places.' : 'How high is the water at ' + tex('t = ' + fx(t, 1)) + ' h? Answer in meters, to two decimal places. The answer is negative if the water is below mean sea level.'),
          answer: out, dp: 2, tol: 0.01, unit: 'm', hints: ['Work out the two parts one at a time, with the calculator set to degrees.', bar ? 'Add the two parts, and then add the depth of the bar below mean sea level.' : 'Add the two parts. Each may be negative.'],
          why: tex(term(A, t, P) + ' = ' + fx(m, 3)) + ' m and ' + tex(term(B, t - b0, Q) + ' = ' + fx(s, 3)) + ' m. The sum is ' + tex(fx(m, 3) + ' + ' + c4Neg(s, 3) + ' = ' + fx(h, 2)) + ' m' + (bar ? ', and ' + tex(fx(bar, 1) + ' + ' + c4Neg(h, 2) + ' = ' + fx(out, 2)) + ' m of water' : '') + '. ' +
            (m * s < 0 ? 'The two parts work against each other at that hour.' : 'The two parts work together at that hour.') + ' With the calculator in radians both would come out wrong.',
          meta: { kind: kind, py: (bar ? bar + ' + ' : '') + pyOne(A, t, P) + ' + ' + pyOne(B, t + ' - ' + b0, Q) } });
      }
      const t1 = r.step(1, 11, 0.5), t2 = r.step(t1 + 3, 23.5, 0.5), rows = [t1, t2].map(function (t) { return { t: t, m: A * cos(t, P), s: B * cos(t - b0, Q) }; });
      const near = function (x) { const u = 100 * Math.abs(x); return Math.abs(u - Math.floor(u) - 0.5) < 0.06; };
      if (rows.some(function (q) { return near(q.m) || near(q.s) || roundTo(q.m, 2) + roundTo(q.s, 2) - roundTo(q.m + q.s, 2) > 0.004 || roundTo(q.m, 2) + roundTo(q.s, 2) - roundTo(q.m + q.s, 2) < -0.004 || Math.abs(q.s) < 0.02 || Math.abs(q.m) < 0.02; })) again();
      return tb({ prompt: start + 'Fill in each part and the water level at the two times, in meters to two decimal places. Write heights below mean sea level as negative numbers.',
        header: ['Time (h)', low(c4Parts.M2[0]) + ' (m)', low(c4Parts[two][0]) + ' (m)', 'Water level (m)'], rows: rows.map(function (q) { return [fx(q.t, 1), { v: q.m, dp: 2 }, { v: q.s, dp: 2 }, { v: roundTo(q.m, 2) + roundTo(q.s, 2), dp: 2, tol: 0.0101 }]; }),
        hints: ['Set the calculator to degrees. A whole turn of 360° is one period.', 'The water level is the sum of the two parts.'],
        why: rows.map(function (q) { return 'At ' + fx(q.t, 1) + ' h: ' + tex(term(A, q.t, P) + ' = ' + fx(q.m, 2)) + ', ' + tex(term(B, q.t - b0, Q) + ' = ' + fx(q.s, 2)) + ' and ' + tex(fx(q.m, 2) + ' + ' + c4Neg(q.s, 2) + ' = ' + fx(q.m + q.s, 2)) + ' m.'; }).join(' ') + ' Real tide tables add up dozens of such parts, each with its own period.',
        meta: { kind: kind, py: '[' + rows.map(function (q) { const a = pyOne(A, q.t, P), b = pyOne(B, q.t + ' - ' + b0, Q); return a + ', ' + b + ', ' + a + ' + ' + b; }).join(', ') + ']' } });
    }
    if (kind === 'spring and neap') {
      const way = r.pick(['spring', 'neap', 'back']), sp = 2 * (A + B), np = 2 * (A - B);
      if (way !== 'back') return num({ prompt: 'At a port the main tide of the Moon has an amplitude of ' + fx(A, 2) + ' m and the main tide of the Sun one of ' + fx(B, 2) + ' m. What is the range of the tide, from low water to high water, at ' + way + ' tides, when the two are ' + (way === 'spring' ? 'high together' : 'opposed, so that one is high while the other is low') + '? Leave out all smaller parts of the tide. Answer in meters, to two decimal places.',
        answer: way === 'spring' ? sp : np, dp: 2, unit: 'm', hints: ['An amplitude is measured from mean sea level, so it is only half of a range.', way === 'spring' ? 'When the two are high together their amplitudes add.' : 'When one is high while the other is low, the smaller takes away from the larger.'],
        why: tex('2 \\times (' + fx(A, 2) + (way === 'spring' ? ' + ' : ' - ') + fx(B, 2) + ') = ' + fx(way === 'spring' ? sp : np, 2)) + ' m. ' + (way === 'spring' ? 'This happens near new moon and full moon, when the Sun and the Moon pull along one line. A week later the range is only ' + fx(np, 2) + ' m.' : 'This happens near the quarter moons, when the Sun and the Moon pull at right angles. A week later the range is ' + fx(sp, 2) + ' m.'),
        meta: { kind: kind, py: '(' + A + (way === 'spring' ? ' + ' : ' - ') + B + ') - (-' + A + (way === 'spring' ? ' - ' : ' + ') + B + ')' } });
      const s1 = roundTo(sp, 1), n1 = roundTo(np, 1), sun = r.int(0, 1) === 1, a = sun ? (s1 - n1) / 4 : (s1 + n1) / 4;
      if (a < 0.1) again();
      return num({ prompt: 'A tide table for a port gives a range of ' + fx(s1, 1) + ' m at spring tides and ' + fx(n1, 1) + ' m at neap tides. Suppose that only the main tides of the Moon and of the Sun matter there. At spring tides they are high together, and at neap tides one is high while the other is low. What is the amplitude of the ' + (sun ? 'Sun\'s' : 'Moon\'s') + ' tide? Answer in meters, to two decimal places.',
        answer: a, dp: 2, unit: 'm', hints: ['A range is twice an amplitude. Write one equation for the spring tides and one for the neap tides.', (sun ? 'Subtract' : 'Add') + ' the two equations.'],
        why: 'With amplitudes ' + tex('M') + ' and ' + tex('S') + ', ' + tex('2(M + S) = ' + fx(s1, 1)) + ' and ' + tex('2(M - S) = ' + fx(n1, 1)) + '. ' + (sun ? 'Subtracting' : 'Adding') + ' gives ' + tex('4' + (sun ? 'S' : 'M') + ' = ' + fx(sun ? s1 - n1 : s1 + n1, 1)) + ', so ' + tex((sun ? 'S' : 'M') + ' = ' + fx(sun ? s1 - n1 : s1 + n1, 1) + '/4 = ' + fx(a, 2)) + ' m. The Moon\'s tide is the larger, because the Moon is so much nearer.',
        meta: { kind: kind, py: s1 + ' / 4 ' + (sun ? '-' : '+') + ' ' + n1 + ' / 4' } });
    }
    if (kind === 'next high water') {
      const m0 = r.step(20, 720, 5), t0 = m0 / 60, days = r.int(2, 6), first = r.int(0, 6), k = Math.ceil((24 * days - t0) / 12.42), t = t0 + 12.42 * k - 24 * days;
      if (t < 1 || t > 12 || first + days > 6 && days > 5) again();
      const h = Math.floor(t0), clock = ((h + 11) % 12 + 1) + ':' + (m0 % 60 < 10 ? '0' : '') + m0 % 60 + (h < 12 ? ' a.m.' : ' p.m.'), day = c4Days[(first + days) % 7];
      return num({ prompt: 'At a port with two high waters a day, each comes 12.42 hours after the one before. The first high water of ' + c4Days[first] + ' is at ' + clock + ' How many hours after midnight does the first high water of the following ' + day + ' come? Answer to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: 'hours', hints: ['How many hours lie between midnight at the start of ' + c4Days[first] + ' and midnight at the start of ' + day + '?', 'Go on adding 12.42 hours until you are past that midnight.'],
        why: 'There are ' + tex(days + ' \\times 24 = ' + 24 * days) + ' hours from the start of ' + c4Days[first] + ' to the start of ' + day + '. The first high water is ' + fx(t0, 2) + ' hours into ' + c4Days[first] + ', and ' + tex(fx(t0, 2) + ' + ' + k + ' \\times 12.42 = ' + fx(t0 + 12.42 * k, 2)) + ' is the first time past that midnight. So it comes at ' + tex(fx(t0 + 12.42 * k, 2) + ' - ' + 24 * days + ' = ' + fx(t, 1)) + ' hours. Two tides take 24.84 hours, so each day they come about 50 minutes later.',
        meta: { kind: kind, py: '(' + m0 + ' / 60 - 24 * ' + days + ') % 12.42' } });
    }
    // the two periods and what brings them together again
    const real = r.int(0, 3) === 0, two = real ? r.pick([[12, 12.42, 'At a port the two largest parts of the tide are the main tide of the Sun, with a period of 12.00 h, and the main tide of the Moon, with 12.42 h.'], [12.42, 12.66, 'The main tide of the Moon has a period of 12.42 h. A second part of the tide, which is there because the Moon is not always at the same distance, has a period of 12.66 h.'], [23.93, 25.82, 'On some coasts there is only one high water a day, and the two largest parts of the tide have periods of 23.93 h and 25.82 h.']]) : null;
    const p = real ? two[0] : r.step(7.2, 16, 0.01), q = real ? two[1] : roundTo(p * r.step(1.03, 1.12, 0.002), 2), beat = 1 / (1 / p - 1 / q) / 24;
    if (beat < 2.5) again();
    return num({ prompt: (real ? two[2] : 'An invented planet is covered by an ocean. The tide raised by its star has a period of ' + fx(p, 2) + ' h, and the tide raised by its moon one of ' + fx(q, 2) + ' h.') + ' When both are high together the range of the tide is largest. How many days of 24 hours pass from one such time to the next? Answer to one decimal place.',
      answer: beat, dp: 1, unit: 'days', hints: ['The faster of the two has to gain one whole cycle on the slower.', tex('\\dfrac{1}{T} = \\dfrac{1}{P_1} - \\dfrac{1}{P_2}') + ', with ' + tex('P_1') + ' the shorter period.'],
      why: tex('T = \\dfrac{1}{1/' + fx(p, 2) + ' - 1/' + fx(q, 2) + '} = ' + fx(24 * beat, 1)) + ' h, and ' + tex(fx(24 * beat, 1) + '/24 = ' + fx(beat, 1)) + ' days. ' + (real ? (p === 12 ? 'That is the time from one spring tide to the next, about two weeks.' : p < 13 ? 'That is close to the time the Moon takes to go from its nearest point around to its nearest point again.' : 'Coasts with one tide a day have their own large and small tides, about two weeks apart.') : 'The closer the two periods are, the longer it takes. On Earth, with 12.00 h and 12.42 h, it is about 14.8 days.'),
      meta: { kind: kind, py: fx(p, 2) + ' * ' + fx(q, 2) + ' / (' + fx(q, 2) + ' - ' + fx(p, 2) + ') / 24' } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // C5, the climate system: the temperature of a planet, the carbon cycle, forcing and warming
  // ---------------------------------------------------------------------------------------------------------------------
  const c5Sigma = 5.67e-8, c5Use = tex('\\sigma = 5.67\\times10^{-8}\\ \\mathrm{W\\,m^{-2}K^{-4}}'), c5Co2 = tex('\\mathrm{CO_2}');
  const c5N = function (x) { return x.toLocaleString('en-US'); };                              // 1,361 in text
  const c5M = function (x) { return c5N(x).replace(/,/g, '{,}'); };                            // 1{,}361 inside math
  const c5R = function (x) { return c5M(Number(x.toPrecision(3))); };                          // three figures inside math, with commas: 42{,}900
  const c5Deg = function (x) { return fx(x, 0).replace('-', '−'); };                           // whole degrees in text
  // planets without air: [what covers them, albedo, starlight in W/m² on a square meter that faces the star]; ice lasts only far from a star
  const c5Bare = [['dark lava', [0.06, 0.13, 0.01], [900, 5200, 20]], ['gray dust', [0.11, 0.19, 0.01], [700, 3600, 20]],
    ['pale sand', [0.25, 0.36, 0.01], [600, 3000, 20]], ['clean ice', [0.55, 0.72, 0.01], [40, 320, 5]]];
  // planets with air: [what they have, albedo, the surface temperatures in K at which they can look like that]
  const c5Airy = [['wide oceans and few clouds', [0.16, 0.25, 0.01], [279, 335]], ['clouds over half of its face', [0.28, 0.38, 0.01], [276, 340]],
    ['ice caps that reach the middle latitudes', [0.4, 0.52, 0.01], [262, 281]], ['a bright haze all around it', [0.55, 0.72, 0.01], [250, 380]]];

  G['C5-01'] = function (r) {
    const kind = r.pick(['no air', 'under layers', 'albedo', 'layer by layer', 'warmest or coldest']);
    const light = function (S) { return 'A square meter that faces its star receives ' + c5N(S) + ' W/m² of starlight'; };
    if (kind === 'no air') {
      const q = r.pick(c5Bare), a = r.step.apply(null, q[1]), S = r.step.apply(null, q[2]), A = S * (1 - a) / 4, T = Math.pow(A / c5Sigma, 0.25);
      return num({ prompt: 'An invented planet without air is covered with ' + q[0] + ' and has an albedo of ' + fx(a, 2) + '. ' + light(S) + '. Treat the planet as a blackbody that is equally warm all over and in balance, and use ' + c5Use + '. What is its temperature? Answer in kelvins, to the nearest kelvin.',
        answer: T, dp: 0, unit: 'K', hints: ['The planet stops a disk of starlight but radiates from its whole surface, and the surface of a sphere is four times as large as the disk. The albedo is the share of the light that is sent straight back.', 'In balance ' + tex('\\dfrac{S(1 - \\alpha)}{4} = \\sigma T^4') + '.'],
        why: 'An average square meter absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + sg(A, 4)) + ' W/m², so ' + tex('T = \\left(\\dfrac{' + sg(A, 4) + '}{5.67\\times10^{-8}}\\right)^{1/4} = ' + fx(T, 0)) + ' K. Leaving out the 4 would give ' + fx(T * Math.SQRT2, 0) + ' K.',
        meta: { kind: kind, py: 'earth.planet_temperature(' + S + ', ' + a + ')' } });
    }
    if (kind === 'under layers') {
      const q = r.pick(c5Airy), a = r.step.apply(null, q[1]), n = r.int(1, 3), goal = r.int(q[2][0], q[2][1]);
      const S = Math.round(4 * c5Sigma * Math.pow(goal, 4) / ((n + 1) * (1 - a)) / 10) * 10, A = S * (1 - a) / 4, T = Math.pow((n + 1) * A / c5Sigma, 0.25), C = T - 273.15, bare = Math.pow(A / c5Sigma, 0.25) - 273.15;
      if (Math.abs(C) < 2) again();
      return num({ prompt: 'An invented planet has ' + q[0] + '. Its albedo is ' + fx(a, 2) + '. ' + light(S) + ', and the planet is in balance. Its air acts like ' + (n === 1 ? 'one layer that lets starlight through and absorbs' : ['two', 'three'][n - 2] + ' layers that let starlight through and absorb') + ' all infrared. Use ' + c5Use + ' and 0 °C = 273.15 K. How warm is the ground? Answer in °C, to the nearest degree.',
        answer: C, dp: 0, unit: '°C', hints: ['Without air the ground would have to send out just the starlight that it absorbs. A layer sends as much infrared down as up, so the ground gets more and has to send out more.', tex('\\sigma T_\\mathrm{s}^4 = (n + 1)\\,\\dfrac{S(1 - \\alpha)}{4}') + ' for ' + tex('n') + ' layers. The law gives kelvins.'],
        why: 'The planet absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + fx(A, 1)) + ' W/m², and the ground sends out ' + ['twice', 'three times', 'four times'][n - 1] + ' as much. So ' + tex('T_\\mathrm{s} = \\left(\\dfrac{' + (n + 1) + ' \\times ' + fx(A, 1) + '}{5.67\\times10^{-8}}\\right)^{1/4} = ' + fx(T, 1)) + ' K, which is ' + c5Deg(C) + ' °C. Without its air the planet would be at ' + c5Deg(bare) + ' °C.',
        meta: { kind: kind, py: 'earth.planet_temperature(' + S + ', ' + a + ', ' + n + ') - 273.15' } });
    }
    if (kind === 'albedo') {
      const goal = r.step(0.08, 0.76, 0.01), S = r.step(420, 2800, 20), T = Math.round(Math.pow(S * (1 - goal) / (4 * c5Sigma), 0.25)), out = c5Sigma * Math.pow(T, 4), a = 1 - 4 * out / S;
      if (a < 0.06 || a > 0.79) again();
      return num({ prompt: r.pick(['A telescope collects the infrared of an invented planet and finds that the planet as a whole radiates', 'A spacecraft on its way past an invented planet finds that the planet as a whole radiates']) + ' like a blackbody at ' + T + ' K. ' + light(S) + ', and the planet is in balance. Use ' + c5Use + '. What is its albedo? Answer to two decimal places.',
        answer: a, dp: 2, unit: '', hints: ['Work out how much an average square meter sends out. In balance it absorbs as much.', tex('\\dfrac{S(1 - \\alpha)}{4} = \\sigma T^4') + '. Solve for ' + tex('1 - \\alpha') + ' first.'],
        why: 'An average square meter sends out ' + tex('5.67\\times10^{-8} \\times ' + T + '^4 = ' + sg(out, 4)) + ' W/m² and absorbs as much, so ' + tex('1 - \\alpha = \\dfrac{4 \\times ' + sg(out, 4) + '}{' + c5M(S) + '} = ' + fx(1 - a, 3)) + ' and ' + tex('\\alpha = ' + fx(a, 2)) + '. ' + (a < 0.2 ? 'So little reflected light points to dark rock or open sea under a clear sky.' : a < 0.45 ? 'Earth, with its clouds, ice and sand, reflects 0.30.' : 'Only ice, snow or bright clouds send back that much.'),
        meta: { kind: kind, py: '1 - 4 * earth.blackbody_flux(' + T + ') / ' + S } });
    }
    if (kind === 'layer by layer') {
      const m = r.int(8, 18), k = r.int(8, 40), S = 80 * k, a = 1 - m / 20, A = k * m, T = [1, 2, 3].map(function (j) { return Math.pow(j * A / c5Sigma, 0.25); });      // the flows come out whole
      if (A < 130 || A > 300) again();
      const row = function (name, j) { return [name, { v: j * A, dp: 0, tol: 0.5 }, { v: T[j - 1], dp: 0, tol: Math.min(1, fair(T[j - 1], 0)) }]; };
      return tb({ prompt: 'The air of an invented planet acts like two layers, one above the other. Both let starlight through and absorb all infrared, and each sends out as much infrared upward as downward. ' + light(S) + ', the albedo is ' + fx(a, 2) + ', and everything is in balance. Use ' + c5Use + '. Fill in the infrared that each level sends upward and its temperature, all to the nearest whole number.',
        header: ['Level', 'Infrared sent upward (W/m²)', 'Temperature (K)'],
        rows: [row('Upper layer', 1), row('Lower layer', 2), row('Ground', 3)],
        hints: ['Start at the top. Only the upper layer radiates to space, so it must send up as much as the planet absorbs.', 'Then balance the upper layer: what it sends out on both sides has to come from the lower layer. For the temperatures use ' + tex('T = (F/\\sigma)^{1/4}') + ', with ' + tex('F') + ' the infrared sent upward.'],
        why: 'The planet absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + A) + ' W/m², and the upper layer sends that much to space. It loses as much downward, so the lower layer has to supply ' + 2 * A + ' W/m². The ground sends up ' + tex(A + ' + ' + 2 * A + ' = ' + 3 * A) + ' W/m², the starlight and the infrared that reach it. The temperatures are ' + T.map(function (t) { return fx(t, 0); }).join(', ').replace(/, (\d+)$/, ' and $1') + ' K: each level is warmer than the one above it.',
        meta: { kind: kind, py: '[' + [0, 1, 2].map(function (n) { return (n + 1) + ' * ' + S + ' * (1 - ' + fx(a, 2) + ') / 4, earth.planet_temperature(' + S + ', ' + fx(a, 2) + ', ' + n + ')'; }).join(', ') + ']' } });
    }
    // the right planet comes first; the others lead in one property each: starlight, albedo, layers
    const hot = r.int(0, 1) === 1, P = hot ? [[r.step(1100, 1700, 50), r.step(0.24, 0.4, 0.01), r.int(1, 2)], [r.step(2200, 3400, 50), r.step(0.6, 0.75, 0.01), r.int(0, 1)], [r.step(500, 900, 50), r.step(0.06, 0.14, 0.01), r.int(0, 1)], [r.step(300, 700, 50), r.step(0.42, 0.58, 0.01), 3]]
      : [[r.step(650, 1000, 50), r.step(0.48, 0.6, 0.01), 1], [r.step(300, 500, 50), r.step(0.08, 0.25, 0.01), r.int(2, 3)], [r.step(2400, 3600, 50), r.step(0.66, 0.78, 0.01), r.int(1, 2)], [r.step(1700, 2800, 50), r.step(0.1, 0.32, 0.01), 0]];
    const up = P.map(function (p) { return (p[2] + 1) * p[0] * (1 - p[1]) / 4; }), say = function (p) { return c5N(p[0]) + ' W/m² of starlight, an albedo of ' + fx(p[1], 2) + ' and ' + ['no layers', 'one layer', 'two layers', 'three layers'][p[2]] + ' of air'; };
    if (up.some(function (x, i) { return i > 0 && (hot ? x > 0.8 * up[0] : x < 1.25 * up[0]); })) again();
    return mc(r, { prompt: 'Four invented planets are in balance with their stars. For each you know the starlight on a square meter that faces the star, the albedo, and how the air behaves: like a number of layers that let starlight through and absorb all infrared. Which planet has the ' + (hot ? 'warmest' : 'coldest') + ' ground?',
      right: say(P[0]), wrong: P.slice(1).map(say),
      hints: ['The warmer the ground, the more infrared it sends out. How much does each ground have to send out?', 'It sends out ' + tex('(n + 1)\\,\\dfrac{S(1 - \\alpha)}{4}') + ' under ' + tex('n') + ' layers of air.'],
      why: 'On the planet with ' + c5N(P[0][0]) + ' W/m² of starlight the ground sends out ' + tex((P[0][2] + 1) + ' \\times ' + c5M(P[0][0]) + ' \\times ' + fx(1 - P[0][1], 2) + '/4 = ' + fx(up[0], 0)) + ' W/m². On the others the same sum gives ' +
        (hot ? fx(up[1], 0) + ' for the one with the most starlight, ' + fx(up[2], 0) + ' for the darkest and ' + fx(up[3], 0) + ' for the one with the most layers.' : fx(up[1], 0) + ' for the one with the least starlight, ' + fx(up[2], 0) + ' for the brightest and ' + fx(up[3], 0) + ' for the one without layers.') + ' No single property decides; the product does.',
      meta: { kind: kind } });
  };

  // where carbon turns into carbon dioxide on land: [the story, hectares, tonnes of carbon from each hectare]
  const c5Losses = [['The peat of a drained bog rots away. The bog covers ', [600, 9500, 100], [3, 8.5, 0.5], ' hectares, and every hectare loses ', ' tonnes of carbon a year. All of it goes into the air as ', ' How much ', ' is that in a year?'],
    ['A wildfire burns ', [300, 8500, 100], [18, 55, 1], ' hectares of forest, and every hectare gives off ', ' tonnes of carbon. All of it goes into the air as ', ' How much ', ' is that?']];
  const c5Sources = [['A family car', [2.4, 5.8, 0.1], 1], ['The oven of a village bakery', [6, 19, 0.5], 1], ['A small ferry', [220, 780, 10], 0]];
  // stores in which carbon comes and goes: [name, unit, stock, residence time in years, decimals of the flow, the start, the change up, the change down, the question]
  const c5Stores = [
    { stock: [44, 88, 1], tau: [20, 34], dp: 1, unit: 'tonnes per hectare', text: function (s, a) { return 'The soil of a field holds ' + s + ' tonnes of carbon on each hectare. Roots and straw bring in ' + a + ' tonnes a year, and decay takes out as much. '; },
      up: 'Then the farmer grows a second crop every winter, and the input rises to ', down: 'Then the farmer sells the straw instead of leaving it on the field, and the input falls to ', tail: ' tonnes a year. ', ask: 'At how many tonnes per hectare does the soil level off?' },
    { stock: [1800, 8600, 100], tau: [3, 9], dp: 0, unit: 'tonnes', text: function (s, a) { return 'The water of a lake holds ' + s + ' tonnes of dissolved carbon. Streams bring in ' + a + ' tonnes a year, and as much leaves the lake. '; },
      up: 'Then a wood upstream is cleared, and the streams bring in ', down: 'Then a bog upstream is drained and planted, and the streams bring in only ', tail: ' tonnes a year. ', ask: 'At how many tonnes does the carbon in the lake level off?' },
    { stock: [640, 1500, 10], tau: [2, 5], dp: 0, unit: 'g/m²', text: function (s, a) { return 'The litter on a forest floor holds ' + s + ' grams of carbon on each square meter. Falling leaves and twigs bring in ' + a + ' grams a year, and decay takes out as much. '; },
      up: 'Then the trees close their canopy, and the fall of leaves grows to ', down: 'Then some of the trees are felled, and the fall of leaves drops to ', tail: ' grams a year. ', ask: 'At how many grams per square meter does the litter level off?' }
  ];

  G['C5-03'] = function (r) {
    const kind = r.pick(['carbon dioxide', 'allowed emissions', 'new level', 'yearly budget', 'longest stay']);
    const same = tex('1\\ \\mathrm{t\\,C} = 3.664\\ \\mathrm{t\\,CO_2}'), gig = tex('1\\ \\mathrm{Gt\\,C} = 3.664\\ \\mathrm{Gt\\,CO_2}');
    if (kind === 'carbon dioxide') {
      const scene = r.int(0, 3), hints = ['A tonne of carbon and a tonne of ' + c5Co2 + ' are different amounts. How much carbon is there?', 'One tonne of carbon makes 3.664 tonnes of ' + c5Co2 + ', because the two oxygen atoms add their weight.'];
      if (scene === 0) {
        const m = r.step(0.8, 6.4, 0.1), p = r.int(48, 86), c = m * p / 100;
        return num({ prompt: 'A power station burns ' + fx(m, 1) + ' million tonnes of coal a year. The coal is ' + p + '% carbon by mass, and all of that carbon leaves the stack as ' + c5Co2 + '. Use ' + same + '. How much ' + c5Co2 + ' does the station give off in a year? Answer in millions of tonnes, to three significant figures.',
          answer: 3.664 * c, sf: 3, unit: 'million tonnes', hints: hints,
          why: 'The coal holds ' + tex(fx(m, 1) + ' \\times ' + fx(p / 100, 2) + ' = ' + sg(c, 4)) + ' million tonnes of carbon, which make ' + tex(sg(c, 4) + ' \\times 3.664 = ' + sg(3.664 * c, 3)) + ' million tonnes of ' + c5Co2 + '. The gas weighs more than the coal did, because its oxygen comes out of the air.',
          meta: { kind: kind, py: m + ' * ' + p + ' / 100 * 3.664' } });
      }
      if (scene === 3) {
        const q = r.pick(c5Sources), e = r.step.apply(null, q[1]), p = r.int(46, 52), c = e / 3.664;
        return num({ prompt: q[0] + ' gives off ' + fx(e, q[2]) + ' tonnes of ' + c5Co2 + ' a year. The dry wood of a pine is ' + p + '% carbon by mass. Use ' + same + '. How many tonnes of this wood hold as much carbon as goes into the air in a year? Answer to three significant figures.',
          answer: 100 * c / p, sf: 3, unit: 'tonnes', hints: hints,
          why: 'The gas holds ' + tex(fx(e, q[2]) + '/3.664 = ' + sg(c, 4)) + ' tonnes of carbon, and ' + tex(sg(c, 4) + '/' + fx(p / 100, 2) + ' = ' + sg(100 * c / p, 3)) + ' tonnes of wood hold as much. Taking the tonnes of ' + c5Co2 + ' for tonnes of carbon would give ' + c5N(Number((100 * e / p).toPrecision(3))) + ' tonnes of wood.',
          meta: { kind: kind, py: e + ' / 3.664 / (' + p + ' / 100)' } });
      }
      const q = c5Losses[scene - 1], ha = r.step.apply(null, q[1]), t = r.step.apply(null, q[2]), c = ha * t;
      return num({ prompt: q[0] + c5N(ha) + q[3] + t + q[4] + c5Co2 + '. Use ' + same + '.' + q[5] + c5Co2 + q[6] + ' Answer in tonnes, to three significant figures.',
        answer: 3.664 * c, sf: 3, unit: 'tonnes', hints: hints,
        why: 'The land loses ' + tex(c5M(ha) + ' \\times ' + t + ' = ' + c5M(c)) + ' tonnes of carbon, which make ' + tex(c5M(c) + ' \\times 3.664 = ' + c5R(3.664 * c)) + ' tonnes of ' + c5Co2 + '. Say which of the two you mean in a report: the same loss looks 3.7 times smaller in tonnes of carbon.',
        meta: { kind: kind, py: ha + ' * ' + t + ' * 3.664' } });
    }
    if (kind === 'allowed emissions') {
      const R = r.int(18, 95), s = r.int(42, 55), from = r.int(428, 440), plan = r.int(0, 1) === 1, x = R * 2.12, y = 100 * x / s, z = 3.664 * y;
      return num({ prompt: (plan ? 'Suppose that the ' + c5Co2 + ' in the air may rise by another ' + R + ' ppm and no further' : 'In an invented scenario the ' + c5Co2 + ' in the air climbs from ' + from + ' to ' + (from + R) + ' ppm') + '. Of all that people emit, ' + s + '% stays in the air. Use 2.12 Gt C for each ppm and ' + gig + '. How much ' + c5Co2 + (plan ? ' could people emit in all?' : ' do people emit in all on the way?') + ' Answer in Gt of ' + c5Co2 + ' (1 Gt is a billion tonnes), to three significant figures.',
        answer: z, sf: 3, unit: 'Gt', hints: ['How many Gt of carbon does the air gain? That is only the share that stays.', 'Divide the gain by the share to get all the carbon emitted, then change carbon to ' + c5Co2 + '.'],
        why: 'The air gains ' + (plan ? '' : tex((from + R) + ' - ' + from + ' = ' + R) + ' ppm, or ') + tex(R + ' \\times 2.12 = ' + fx(x, 1)) + ' Gt C. That is ' + s + '% of ' + tex(fx(x, 1) + '/' + fx(s / 100, 2) + ' = ' + fx(y, 1)) + ' Gt C, and ' + tex(fx(y, 1) + ' \\times 3.664 = ' + c5R(z)) + ' Gt of ' + c5Co2 + '. At 43 Gt a year, close to what people emitted in 2026, that takes about ' + Math.round(z / 43) + ' years.',
        meta: { kind: kind, py: R + ' * 2.12 * 3.664 / (' + s + ' / 100)' } });
    }
    if (kind === 'new level') {
      const q = r.pick(c5Stores), s = r.step.apply(null, q.stock), tau0 = r.step(q.tau[0], q.tau[1], 0.1), unit = q.dp ? 0.1 : 10, a = Math.round(s / tau0 / unit) * unit, more = r.int(0, 1) === 1, b = Math.round(a * (more ? r.step(1.15, 1.5, 0.01) : r.step(0.6, 0.86, 0.01)) / unit) * unit, tau = s / a, z = b * tau;
      const f = function (x) { return q.dp ? fx(x, 1) : c5N(Math.round(x)); }, g = function (x) { return f(x).replace(/,/g, '{,}'); };
      return num({ prompt: q.text(c5N(s), f(a)) + (more ? q.up : q.down) + f(b) + q.tail + 'Every year the same share of the stock leaves as before. ' + q.ask + ' Answer to three significant figures.',
        answer: z, sf: 3, unit: q.unit, hints: ['The average stay of the carbon does not change. Find it from the old stock and the old flow.', 'A steady stock is the flow times the residence time.'],
        why: 'Carbon stays ' + tex(c5M(s) + '/' + g(a) + ' = ' + sg(tau, 3)) + ' years on average, so the new steady stock is ' + tex(g(b) + ' \\times ' + sg(tau, 3) + ' = ' + c5R(z)) + ' ' + q.unit + '. The stock needs time to get there: after three residence times, about ' + Math.round(3 * tau) + ' years, it has covered 95% of the way.',
        meta: { kind: kind, py: s + ' * ' + fx(b, 1) + ' / ' + fx(a, 1) } });
    }
    if (kind === 'yearly budget') {
      const F = r.step(33, 41, 0.1), L = r.step(2.6, 6.4, 0.1), g = r.step(1.5, 3.6, 0.1), sea = r.step(2.4, 3.2, 0.1), v = [F / 3.664, L / 3.664, 2.12 * g], land = v[0] + v[1] - v[2] - sea, w = v.map(function (x) { return roundTo(x, 2); });
      if (land < 0.7 || land > 5 || Math.abs(w[0] + w[1] - w[2] - sea - roundTo(land, 2)) > 0.004) again();                 // so that the printed sum adds up
      const cell = function (x) { return { v: x, dp: 1, tol: fair(x, 1) }; };
      return tb({ prompt: 'Here is a year of the global carbon budget, with figures made up for this problem. Everything that is emitted ends up in the air, in the sea or on land. Use ' + gig + ' and 2.12 Gt C for each ppm. Fill in the last column, in Gt C to one decimal place.',
        header: ['Flow', 'Reported as', 'Gt C'],
        rows: [['Emitted by fossil fuels and cement', fx(F, 1) + ' Gt ' + c5Co2, cell(v[0])], ['Emitted by clearing forest and other changes of land use', fx(L, 1) + ' Gt ' + c5Co2, cell(v[1])], ['Growth of the ' + c5Co2 + ' in the air', fx(g, 1) + ' ppm', cell(v[2])],
          ['Uptake by the sea', fx(sea, 1) + ' Gt C', fx(sea, 1)], ['Uptake by the land', 'whatever is left', { v: land, dp: 1, tol: 0.1 }]],
        hints: ['Put every flow in the same unit before you add or subtract.', 'Emissions = growth in the air + uptake by the sea + uptake by the land.'],
        why: 'Emitted: ' + tex(fx(F, 1) + '/3.664 = ' + fx(v[0], 2)) + ' and ' + tex(fx(L, 1) + '/3.664 = ' + fx(v[1], 2)) + ' Gt C. Growth in the air: ' + tex(fx(g, 1) + ' \\times 2.12 = ' + fx(v[2], 2)) + ' Gt C. What is left went into the land: ' + tex(fx(v[0], 2) + ' + ' + fx(v[1], 2) + ' - ' + fx(v[2], 2) + ' - ' + fx(sea, 1) + ' = ' + fx(land, 2)) + ' Gt C. In this year ' + fx(100 * v[2] / (v[0] + v[1]), 0) + '% of the emissions stayed in the air.',
        meta: { kind: kind, py: '[' + F + ' / 3.664, ' + L + ' / 3.664, 2.12 * ' + g + ', (' + F + ' + ' + L + ') / 3.664 - 2.12 * ' + g + ' - ' + sea + ']' } });
    }
    // the right store comes first; the others hold the most, pass on the least, and pass on the most
    const names = r.shuffle(['spruce wood', 'beech wood', 'oak wood', 'pasture soil', 'reed marsh', 'heath']), pair = function (s, tau, by) { return [Math.round(s / 100) * 100, Math.max(by, Math.round(s / tau / by) * by)]; };
    const B = [pair(r.int(8500, 17000), r.int(52, 88), 10), pair(r.int(24000, 48000), r.int(20, 38), 50), pair(r.int(1200, 3600), r.int(19, 40), 5), pair(r.int(7000, 19000), r.int(4, 9), 50)], tau = B.map(function (b) { return b[0] / b[1]; });
    if (B[2][1] >= B[0][1] || B[3][1] <= B[1][1] || Math.max(tau[1], tau[2], tau[3]) > 0.78 * tau[0]) again();
    const say = function (b, i) { return 'The ' + names[i] + ': holds ' + c5N(b[0]) + ' tonnes, passes on ' + c5N(b[1]) + ' tonnes a year'; };
    return mc(r, { prompt: 'Four stores of carbon ' + r.pick(['on an invented island', 'in an invented valley', 'around an invented lake']) + ' have hardly changed for many years, because each passes on as much carbon every year as it takes in. In which of them does an atom of carbon stay longest on average?',
      right: say(B[0], 0), wrong: B.slice(1).map(function (b, i) { return say(b, i + 1); }),
      hints: ['Neither the amount held nor the amount passed on answers the question alone.', 'The residence time is the stock divided by the flow.'],
      why: 'Stock over flow gives ' + tex(c5M(B[0][0]) + '/' + c5M(B[0][1]) + ' = ' + fx(tau[0], 0)) + ' years for the ' + names[0] + ', against ' + fx(tau[1], 0) + ' for the ' + names[1] + ', which holds the most, ' + fx(tau[2], 0) + ' for the ' + names[2] + ', which passes on the least, and ' + fx(tau[3], 0) + ' for the ' + names[3] + ', which passes on the most.',
      meta: { kind: kind } });
  };

  G['C5-07'] = function (r) {
    const kind = r.pick(['forcing', 'warming', 'level for a warming', 'feedback from the past', 'strongest rise']);
    const law = tex('F = 5.35\\ln(C/C_0)') + ' W/m²', dbl = 5.35 * Math.LN2;
    if (kind === 'forcing') {
      const scene = r.int(0, 2), a = [r.pick([278, 425, 430, 440]), 280, r.step(820, 1200, 10)][scene], b = [r.step(480, 940, 10), r.int(180, 232), r.step(420, 680, 10)][scene], F = E().co2Forcing(b, a);
      if (Math.abs(F) < 0.6) again();
      return num({ prompt: ['In an invented scenario the ' + c5Co2 + ' in the air climbs from ' + a + ' to ' + b + ' ppm.', 'As an ice age sets in, the ' + c5Co2 + ' in the air falls from ' + a + ' to ' + b + ' ppm.', 'Over millions of years of an invented past, the weathering of new mountains draws the ' + c5Co2 + ' in the air down from ' + c5N(a) + ' to ' + b + ' ppm.'][scene] +
          ' Use ' + law + ', which is positive when it warms. How large is the forcing? Answer in W/m² to two decimal places, with a minus sign if it is negative.',
        answer: F, dp: 2, unit: 'W/m²', hints: ['The forcing depends on the ratio of the new level to the old one and not on the difference.', 'Divide the new level by the old one, take the natural logarithm and multiply by 5.35.'],
        why: tex('F = 5.35\\ln(' + b + '/' + c5M(a) + ') = 5.35 \\times ' + (F < 0 ? '(' + fx(F / 5.35, 4) + ')' : fx(F / 5.35, 4)) + ' = ' + fx(F, 2)) + ' W/m². ' + (F < 0 ? 'The sign is negative because less ' + c5Co2 + ' lets more infrared escape to space.' : 'Every doubling adds the same ' + tex('5.35\\ln 2 = 3.71') + ' W/m², so each further ppm does a little less than the one before.'),
        meta: { kind: kind, py: 'earth.co2_forcing(' + b + ', ' + a + ')' } });
    }
    if (kind === 'warming') {
      const b = r.step(420, 1100, 10), lam = r.step(0.8, 1.8, 0.05), F = E().co2Forcing(b, 278), T = F / lam;
      if (T < 1.2 || T > 7) again();
      return num({ prompt: r.pick(['In one climate model', 'In an invented climate']) + ' the feedback parameter is ' + tex('\\lambda = ' + fx(lam, 2)) + ' W/m² per °C: for each degree that the surface warms, the planet sends that much more to space. The ' + c5Co2 + ' in the air rises from 278 to ' + c5N(b) + ' ppm, stays there, and nothing else is changed from outside. Use ' + law + '. How much warmer is the surface once the planet is in balance again? Answer in °C to one decimal place.',
        answer: T, dp: 1, unit: '°C', hints: ['The surface warms until the extra infrared sent to space equals the forcing.', 'Find the forcing first, then divide it by the feedback parameter: ' + tex('T = F/\\lambda') + '.'],
        why: tex('F = 5.35\\ln(' + c5M(b) + '/278) = ' + fx(F, 2)) + ' W/m², and ' + tex('T = ' + fx(F, 2) + '/' + fx(lam, 2) + ' = ' + fx(T, 1)) + ' °C. The deep ocean takes centuries to warm, so the surface lags behind this figure for a long time.',
        meta: { kind: kind, py: 'earth.co2_forcing(' + b + ') / ' + lam } });
    }
    if (kind === 'level for a warming') {
      const T = r.step(1.4, 4, 0.1), lam = r.step(0.8, 1.8, 0.05), F = roundTo(lam * T, 4), C = 278 * Math.exp(F / 5.35);
      if (C > 900) again();
      return num({ prompt: 'Suppose that the world is to level off ' + fx(T, 1) + ' °C warmer than it was when the air held 278 ppm of ' + c5Co2 + ', and that ' + c5Co2 + ' is the only thing that changes from outside. The feedback parameter is ' + tex('\\lambda = ' + fx(lam, 2)) + ' W/m² per °C: for each degree of warming the planet sends that much more to space. Use ' + law + '. At what level must the ' + c5Co2 + ' stop? Answer in ppm, to three significant figures.',
        answer: C, sf: 3, unit: 'ppm', hints: ['Work backward. What forcing keeps the planet that much warmer? In balance ' + tex('F = \\lambda T') + '.', 'Solve ' + tex('F = 5.35\\ln(C/C_0)') + ' for ' + tex('C') + ': divide by 5.35, take the exponential and multiply by ' + tex('C_0') + '.'],
        why: tex('F = ' + fx(lam, 2) + ' \\times ' + fx(T, 1) + ' = ' + fx(F, 2)) + ' W/m², so ' + tex('C = 278\\,e^{' + fx(F, 2) + '/5.35} = ' + c5R(C)) + ' ppm. In the real world methane adds to the warming and haze takes some away, so ' + c5Co2 + ' alone does not settle the level.',
        meta: { kind: kind, py: 'earth.solve(lambda c: earth.co2_forcing(c) - ' + lam + ' * ' + T + ', 278, 3000)' } });
    }
    if (kind === 'feedback from the past') {
      const cold = r.int(0, 1) === 1, c = cold ? r.int(182, 215) : r.step(400, 860, 10), x = cold ? r.step(3.2, 5.8, 0.1) : r.step(0.8, 2.4, 0.1), F1 = Math.abs(E().co2Forcing(c, 280)), F = F1 + x, T = roundTo(F / r.step(0.9, 1.7, 0.01), 1), lam = F / T;
      return num({ prompt: (cold ? 'In an invented ice age, modeled on the real ones, ' + c5Co2 + ' falls from 280 to ' + c + ' ppm. Wide ice sheets and dust also send more sunlight back, which takes away another ' + fx(x, 1) + ' W/m². The world ends up ' + fx(T, 1) + ' °C colder'
          : 'In an invented warm age of the distant past ' + c5Co2 + ' stood at ' + c + ' ppm instead of 280. There was less ice and more forest, so the ground also absorbed another ' + fx(x, 1) + ' W/m² of sunlight. The world was ' + fx(T, 1) + ' °C warmer') + ' and in balance. Use ' + law + ' for ' + c5Co2 + ' and count the rest as forcing too. By how much does the infrared sent to space change for each degree? This is the feedback parameter ' + tex('\\lambda') + '. Answer in W/m² per °C, as a positive number to two decimal places.',
        answer: lam, dp: 2, unit: 'W/m² per °C', hints: ['Add up everything that ' + (cold ? 'cooled' : 'warmed') + ' the planet from outside, in W/m².', 'In balance ' + tex('T = F/\\lambda') + ', so divide the whole forcing by the change in temperature.'],
        why: 'The change in ' + c5Co2 + ' ' + (cold ? 'takes away ' : 'adds ') + tex('5.35\\ln(' + (cold ? '280/' + c : c + '/280') + ') = ' + fx(F1, 2)) + ' W/m², which makes ' + tex(fx(F1, 2) + ' + ' + fx(x, 1) + ' = ' + fx(F, 2)) + ' W/m² in all. So ' + tex('\\lambda = ' + fx(F, 2) + '/' + fx(T, 1) + ' = ' + fx(lam, 2)) + ' W/m² per °C. In a climate like this one, a doubling of ' + c5Co2 + ' would bring ' + tex('3.71/' + fx(lam, 2) + ' = ' + fx(dbl / lam, 1)) + ' °C.',
        meta: { kind: kind, py: '(abs(earth.co2_forcing(' + c + ', 280)) + ' + x + ') / ' + T } });
    }
    // the right rise comes first; the others have the largest difference, the highest end and the lowest start
    const five = function (x) { return Math.round(x / 5) * 5; }, a = [r.step(230, 300, 5), r.step(520, 680, 5), r.step(800, 960, 5), r.step(160, 195, 5)];
    const b = [five(a[0] * r.step(1.45, 1.65, 0.01)), a[1] + r.step(190, 260, 5), a[2] + r.step(80, 140, 5), five(a[3] * r.step(1.2, 1.32, 0.01))], F = a.map(function (x, i) { return E().co2Forcing(b[i], x); });
    if (F.some(function (f, i) { return i > 0 && f > 0.86 * F[0]; }) || b[1] - a[1] < b[0] - a[0] + 20 || b[2] < b[1] + 20) again();
    const say = function (i) { return 'From ' + c5N(a[i]) + ' to ' + c5N(b[i]) + ' ppm'; };
    return mc(r, { prompt: 'In four invented climates that are alike in every other way, ' + c5Co2 + ' rises from one steady level to another. Its forcing is ' + law + '. Which rise warms the surface most in the end?',
      right: say(0), wrong: [say(1), say(2), say(3)],
      hints: ['The feedback is the same in all four, so the strongest forcing brings the most warming.', 'Compare the ratios ' + tex('C/C_0') + ', not the differences.'],
      why: 'From ' + a[0] + ' to ' + b[0] + ' ppm the ratio is ' + tex(b[0] + '/' + a[0] + ' = ' + fx(b[0] / a[0], 2)) + ', and the forcing ' + tex('5.35\\ln ' + fx(b[0] / a[0], 2) + ' = ' + fx(5.35 * Math.log(roundTo(b[0] / a[0], 2)), 2)) + ' W/m². The rise with the largest difference, ' + (b[1] - a[1]) + ' ppm, gives ' + fx(F[1], 2) + ' W/m², the one that ends highest ' + fx(F[2], 2) + ', and the one that starts lowest ' + fx(F[3], 2) + '. The logarithm counts how many times the gas has grown, not by how many ppm.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // C6, maps and field methods: distances and slopes from a map, dips in a wall and compass bearings, the thickness of beds
  // ---------------------------------------------------------------------------------------------------------------------
  const c6N = function (x) { return x.toLocaleString('en-US'); };                              // 24,000 in text
  const c6M = function (x) { return c6N(x).replace(/,/g, '{,}'); };                            // 24{,}000 inside math
  const c6Az = function (a) { return ('00' + ((Math.round(a) % 360 + 360) % 360)).slice(-3); };  // a direction in three digits: 007, 214
  const c6Az1 = function (a) { return ('00' + a.toFixed(1)).slice(-5); };                      // the same with a decimal: 007.5
  const c6Toward = function (a) { return ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'][Math.round(((a % 360 + 360) % 360) / 22.5) % 16]; };
  const c6Tan = function (a) { return Math.tan(E().rad(a)); }, c6Sin = function (a) { return Math.sin(E().rad(a)); };
  const c6Edge = function (x) { return Math.abs(x - Math.floor(x) - 0.5) < 0.15; };             // so near a half that rounding along the way could tip it
  // routes that may not be steep: [what, the limits in percent, the climb in meters, map scales]
  const c6Routes = [['A narrow-gauge railroad', [2, 2.5, 3, 3.5], [60, 160, 20], [25000, 50000]], ['A path for wheelchairs', [4, 4.5, 5], [20, 60, 10], [10000, 24000]],
    ['A farm road', [8, 9, 10, 12], [60, 180, 20], [10000, 24000, 25000]], ['A ski run for beginners', [12, 14, 15, 18], [80, 220, 20], [10000, 24000]]];
  // profiles: the horizontal scale and the meters that 1 cm of the vertical axis can stand for
  const c6Profiles = [[24000, [120, 60, 48, 30]], [25000, [125, 100, 50, 25]], [50000, [250, 200, 125, 50]], [100000, [500, 400, 250, 200, 100]]];

  G['C6-02'] = function (r) {
    const kind = r.pick(['slope between contours', 'shortest line', 'true slope', 'legs of a trail', 'steepest']);
    const ground = function (cm, scale) { return cm * scale / 100; };                          // meters on the ground
    const way = function (cm, scale) { return tex(fx(cm, 1) + ' \\times ' + c6M(scale) + ' = ' + c6M(Math.round(cm * scale))) + ' cm, or ' + c6N(roundTo(ground(cm, scale), 1)) + ' m'; };
    if (kind === 'slope between contours') {
      const scene = r.int(0, 2), rise = 20 * [r.int(1, 6), r.int(2, 8), r.int(4, 14)][scene], low = 20 * r.int(12, 80), scale = r.pick([[24000, 25000, 50000], [24000, 25000], [10000, 24000, 25000]][scene]);
      const goal = [r.step(5, 55, 0.5) / 1000, r.step(0.03, 0.13, 0.002), c6Tan(r.int(9, 36))][scene], cm = roundTo(rise / goal / scale * 100, 1), d = ground(cm, scale), q = rise / d;
      if (cm < 0.8 || cm > 18) again();
      const v = [1000 * q, 100 * q, E().deg(Math.atan(q))][scene], up = c6N(low + rise), dn = c6N(low), diff = tex(c6M(low + rise) + ' - ' + c6M(low) + ' = ' + rise) + ' m';
      return num({ prompt: ['On an invented map at 1:' + c6N(scale) + ' a creek crosses the ' + up + ' m contour and, farther down, the ' + dn + ' m contour. The edge of a sheet of paper, turned along every bend, shows ' + fx(cm, 1) + ' cm of creek between the two. What is the gradient of the creek? Answer in meters per kilometer, to one decimal place.',
        'On an invented map at 1:' + c6N(scale) + ' a straight road climbs from the ' + dn + ' m contour to the ' + up + ' m contour. The two crossings are ' + fx(cm, 1) + ' cm apart. What is the slope of the road? Answer in percent, to one decimal place.',
        'On the side of an invented hill the ' + dn + ' m and ' + up + ' m contours lie ' + fx(cm, 1) + ' cm apart, measured straight down the slope on a map at 1:' + c6N(scale) + '. What is the slope angle of the hillside? Answer in degrees, to one decimal place.'][scene],
        answer: v, dp: 1, unit: ['m/km', '%', '°'][scene], hints: ['Turn the centimeters of map into meters of ground first, and take the change in elevation from the contours.', ['The gradient is the drop in meters divided by the length in kilometers.', 'The percent slope is ' + tex('100 \\times \\text{rise}/\\text{run}') + '.', 'The slope angle is ' + tex('\\arctan(\\text{rise}/\\text{run})') + '.'][scene]],
        why: 'On the ground the distance is ' + way(cm, scale) + ', and the change in elevation is ' + diff + '. ' + [tex('\\dfrac{' + rise + '\\ \\text{m}}{' + sg(d / 1000, 4) + '\\ \\text{km}} = ' + fx(v, 1)) + ' m/km. ' + (v > 12 ? 'That is a lively hill stream: big rivers near the sea fall less than 1 m/km.' : 'That is gentle for hill country, but big rivers near the sea fall less than 1 m/km.'),
          tex('100 \\times ' + rise + '/' + c6M(roundTo(d, 1)) + ' = ' + fx(v, 1)) + '%. As an angle that is only ' + fx(E().deg(Math.atan(q)), 1) + '°, since percent and degrees are different scales.',
          tex('\\arctan(' + rise + '/' + c6M(roundTo(d, 1)) + ') = ' + fx(v, 1)) + '°. The same slope is ' + fx(100 * q, 0) + ' percent.'][scene],
        meta: { kind: kind, py: ['(' + rise + ' / 1000) / (' + cm + ' * ' + scale + ' / 1e5) * 1000', '100 * ' + rise + ' / (' + cm + ' * ' + scale + ' / 100)', '90 - math.degrees(math.atan2(' + cm + ' * ' + scale + ' / 100, ' + rise + '))'][scene] } });
    }
    if (kind === 'shortest line') {
      const q = r.pick(c6Routes), p = r.pick(q[1]), rise = r.step.apply(null, q[2]), scale = r.pick(q[3]), low = 20 * r.int(6, 60), d = 100 * rise / p, cm = 100 * d / scale;
      if (cm < 2 || cm > 45) again();
      return num({ prompt: q[0] + ' may climb no more than ' + p + ' percent. It has to rise from the ' + c6N(low) + ' m contour to the ' + c6N(low + rise) + ' m contour of an invented map at 1:' + c6N(scale) + '. What is the shortest that its line on the map can be? Answer in centimeters, to one decimal place.',
        answer: cm, dp: 1, unit: 'cm', hints: ['How many meters of level distance does the climb need at that slope?', 'Percent slope is ' + tex('100 \\times \\text{rise}/\\text{run}') + '. Solve it for the run, then divide by the scale denominator.'],
        why: 'The climb is ' + rise + ' m, so the run is at least ' + tex(rise + '/' + sg(p / 100, 2) + ' = ' + c6M(Math.round(d))) + ' m. One centimeter of this map is ' + scale / 100 + ' m of ground, so the line takes ' + tex(c6M(Math.round(d)) + '/' + scale / 100 + ' = ' + fx(cm, 1)) + ' cm. Where the two contours lie closer together than that, the line has to wind across the slope.',
        meta: { kind: kind, py: rise + ' / (' + p + ' / 100) / (' + scale + ' / 100)' } });
    }
    if (kind === 'true slope') {
      const q = r.pick(c6Profiles), H = q[0], V = r.pick(q[1]), ve = H / (100 * V), a = r.int(15, 62), t = E().deg(Math.atan(c6Tan(a) / ve)), s = r.pick([['valley', 'one wall of the valley'], ['ridge', 'the steeper side of the ridge'], ['volcano', 'one flank of the volcano'], ['sea bluff', 'the face of the bluff']]);
      if (t < 2.5 || t > (s[0] === 'sea bluff' ? 60 : 33)) again();
      return num({ prompt: 'A profile across an invented ' + s[0] + ' has a horizontal scale of 1:' + c6N(H) + '. On its vertical axis 1 cm stands for ' + V + ' m. In the drawing ' + s[1] + ' slopes at ' + a + '°. How steep is it on the ground? Answer in degrees, to one decimal place.',
        answer: t, dp: 1, unit: '°', hints: ['How much is the vertical axis stretched? Write it as a scale too: how many centimeters of height does 1 cm stand for?', 'Exaggeration multiplies rise over run. Divide the tangent of the drawn angle by it, then take the arctangent.'],
        why: 'On the vertical axis 1 cm stands for ' + c6N(100 * V) + ' cm, so the vertical exaggeration is ' + tex(c6M(H) + '/' + c6M(100 * V) + ' = ' + ve) + '. Then ' + tex('\\tan\\theta = \\tan ' + a + '^\\circ/' + ve + ' = ' + fx(c6Tan(a) / ve, 4)) + ' and ' + tex('\\theta = ' + fx(t, 1) + '^\\circ') + '. Dividing the angle itself by ' + ve + ' would give ' + fx(a / ve, 1) + '°' + (t - a / ve < 0.4 ? ', which comes close only because the drawn slope is gentle.' : ', which is too little.'),
        meta: { kind: kind, py: 'math.degrees(math.atan(math.tan(math.radians(' + a + ')) * ' + V + ' * 100 / ' + H + '))' } });
    }
    if (kind === 'legs of a trail') {
      const scale = r.pick([10000, 24000, 25000, 50000]), goal = r.shuffle([r.int(32, 62), r.int(74, 118), r.int(138, 232)]);      // three legs, clearly different in steepness
      let cm, rise, d, g, ok = false;
      for (let k = 0; k < 60 && !ok; k++) {
        cm = goal.map(function () { return scale === 10000 ? r.step(3.5, 9.5, 0.1) : r.step(1.4, 6.8, 0.1); });
        d = cm.map(function (x) { return Math.round(ground(x, scale)); });
        rise = d.map(function (x, i) { return 10 * Math.max(2, Math.round(x * goal[i] / 1e4)); });
        g = d.map(function (x, i) { return 1000 * rise[i] / x; });
        ok = !g.some(c6Edge) && spread(rise, 0.1) && spread(g, 0.12) && spread(cm, 0.08);
      }
      if (!ok) again();
      const top = rise.indexOf(Math.max.apply(null, rise)), steep = g.indexOf(Math.max.apply(null, g));
      return tb({ prompt: 'A trail on an invented map at 1:' + c6N(scale) + ' has three straight legs, and all of them climb. For each leg fill in the ground distance in meters and the gradient in meters per kilometer, all to the nearest whole number.',
        header: ['Leg', 'On the map (cm)', 'Climb (m)', 'Ground distance (m)', 'Gradient (m/km)'],
        rows: [0, 1, 2].map(function (i) { return [String(i + 1), fx(cm[i], 1), String(rise[i]), { v: d[i], dp: 0, tol: 0.5 }, { v: g[i], dp: 0, tol: 0.5 }]; }),
        hints: ['One centimeter of this map stands for ' + scale / 100 + ' m of ground.', 'The gradient is the climb in meters divided by the ground distance in kilometers.'],
        why: 'One centimeter is ' + scale / 100 + ' m of ground, so the legs are ' + d.map(function (x) { return c6N(x); }).join(' m, ').replace(/, ([^m]*)$/, ' and $1') + ' m long. Their gradients are ' + g.map(function (x, i) { return tex(rise[i] + '/' + fx(d[i] / 1000, 3) + ' = ' + fx(x, 0)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m/km. ' +
          (top === steep ? 'The leg that climbs most is also the steepest here, but only the distance could show that.' : 'The leg that climbs most, ' + rise[top] + ' m, is not the steepest, because it is also longer.'),
        meta: { kind: kind, py: '[' + cm.map(function (x, i) { return x + ' * ' + scale + ' / 100, ' + rise[i] + ' / (' + x + ' * ' + scale + ' / 1e5)'; }).join(', ') + ']' } });
    }
    // the steepest comes first; the others climb most, look shortest on the map, and share the scale of the first
    const big = r.pick([24000, 25000]), P = [[r.step(2.2, 3.4, 0.1), big, 10 * r.int(9, 14)], [r.step(2.6, 4.2, 0.1), 100000, 10 * r.int(20, 32)], [r.step(1, 1.8, 0.1), r.pick([50000, 62500]), 10 * r.int(6, 12)], [r.step(3.6, 5.4, 0.1), big, 10 * r.int(8, 15)]];
    const m = P.map(function (p) { return 100 * p[2] / ground(p[0], p[1]); }), say = function (p) { return 'It climbs ' + p[2] + ' m along ' + fx(p[0], 1) + ' cm of a map at 1:' + c6N(p[1]); };
    if (m[1] > 0.82 * m[0] || m[2] > 0.82 * m[0] || m[3] > 0.82 * m[0] || m[0] > 24) again();
    return mc(r, { prompt: 'Four straight ' + r.pick(['trails', 'farm tracks', 'power lines']) + ' were measured on four invented maps, each with its own scale. Which one is the steepest?',
      right: say(P[0]), wrong: [say(P[1]), say(P[2]), say(P[3])],
      hints: ['A centimeter does not stand for the same distance on every map.', 'Turn each length into meters of ground, then divide the climb by it.'],
      why: 'The one that climbs ' + P[0][2] + ' m along ' + fx(P[0][0], 1) + ' cm covers ' + c6N(Math.round(ground(P[0][0], P[0][1]))) + ' m of ground: ' + tex('100 \\times ' + P[0][2] + '/' + c6M(Math.round(ground(P[0][0], P[0][1]))) + ' = ' + fx(m[0], 1)) + ' percent. The one with the greatest climb has ' + fx(m[1], 1) + ' percent, the one with the shortest line on paper ' + fx(m[2], 1) + ' percent, and the other one at 1:' + c6N(big) + ' has ' + fx(m[3], 1) + ' percent.',
      meta: { kind: kind } });
  };

  // the angle between a line and a strike, 0 to 90 degrees, with the sum that gives it
  const c6Between = function (b, s) {
    const hi = Math.max(b, s), lo = Math.min(b, s), d = hi - lo, g = function (x) { return x + '^\\circ'; };
    if (d <= 90) return [d, g(hi) + ' - ' + g(lo) + ' = ' + g(d)];
    if (d <= 180) return [180 - d, '180^\\circ - (' + g(hi) + ' - ' + g(lo) + ') = ' + g(180 - d)];
    if (d <= 270) return [d - 180, g(hi) + ' - ' + g(lo) + ' - 180^\\circ = ' + g(d - 180)];
    return [360 - d, '360^\\circ - (' + g(hi) + ' - ' + g(lo) + ') = ' + g(360 - d)];
  };
  const c6Bed = function (s, d) { return 'strike ' + c6Az(s) + ' and dip ' + d + ' (dips ' + c6Toward(s + 90) + ')'; };
  const c6Stone = ['sandstone', 'limestone', 'shale', 'slate', 'siltstone'], c6Walls = [['A road cut', 'vertical walls that run', 'the walls', 'In them'], ['A trench', 'vertical walls that run', 'the walls', 'In them'], ['A railroad cut', 'vertical walls that run', 'the walls', 'In them'], ['A quarry', 'a vertical wall that runs', 'the wall', 'In it']];

  G['C6-03'] = function (r) {
    const kind = r.pick(['apparent dip', 'true dip', 'declination', 'correct, then cut', 'level or steep']);
    const rule = tex('\\tan\\alpha = \\tan\\delta\\,\\sin\\beta');
    if (kind === 'apparent dip') {
      const s = r.int(0, 359), dip = r.int(18, 72), b = r.int(0, 359), q = c6Between(b, s), w = r.pick(c6Walls);
      if (q[0] < 14 || q[0] > 80) again();
      const a = E().apparentDip(dip, q[0]);
      return num({ prompt: 'Beds of ' + r.pick(c6Stone) + ' in an invented area have ' + c6Bed(s, dip) + '. ' + w[0] + ' there has ' + w[1] + ' along the bearing ' + c6Az(b) + '. All directions are from true north. At what angle do the beds seem to slope in ' + w[2] + '? Answer in degrees, to one decimal place.',
        answer: a, dp: 1, unit: '°', hints: ['Only a face at a right angle to the strike shows the true dip. What angle does this one make with the strike? A line has two ends, so take the smaller angle.', rule + ', with ' + tex('\\beta') + ' the angle between the face and the strike.'],
        why: 'The face makes an angle of ' + tex('\\beta = ' + q[1]) + ' with the strike. So ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + q[0] + '^\\circ = ' + fx(c6Tan(dip) * c6Sin(q[0]), 4)) + ' and ' + tex('\\alpha = ' + fx(a, 1) + '^\\circ') + '. The beds look ' + (dip - a > 8 ? 'much ' : '') + 'gentler than they are; an apparent dip is never more than the true one.',
        meta: { kind: kind, py: 'earth.apparent_dip(' + dip + ', ' + b + ' - ' + s + ') * (1 if math.sin(math.radians(' + b + ' - ' + s + ')) > 0 else -1)' } });
    }
    if (kind === 'true dip') {
      const s = r.int(0, 359), b = r.int(0, 359), q = c6Between(b, s), a = Math.round(E().apparentDip(r.int(20, 68), q[0])), d = E().deg(Math.atan(c6Tan(a) / c6Sin(q[0]))), w = r.pick(c6Walls);
      if (q[0] < 18 || q[0] > 72 || a < 8 || d > 75) again();
      return num({ prompt: w[0] + ' in an invented area has ' + w[1] + ' along the bearing ' + c6Az(b) + '. ' + w[3] + ' beds of ' + r.pick(c6Stone) + ' slope at ' + a + '°. On the ground above, the strike of the same beds is ' + c6Az(s) + '. Both directions are from true north. What is the true dip of the beds? Answer in degrees, to one decimal place.',
        answer: d, dp: 1, unit: '°', hints: ['What you see in the face is an apparent dip. Is the true dip more or less than that?', 'Solve ' + rule + ' for ' + tex('\\delta') + ', with ' + tex('\\beta') + ' the angle between the face and the strike.'],
        why: 'The face makes an angle of ' + tex('\\beta = ' + q[1]) + ' with the strike. So ' + tex('\\tan\\delta = \\dfrac{\\tan ' + a + '^\\circ}{\\sin ' + q[0] + '^\\circ} = ' + fx(c6Tan(a) / c6Sin(q[0]), 4)) + ' and ' + tex('\\delta = ' + fx(d, 1) + '^\\circ') + '. Multiplying by the sine would give ' + fx(E().apparentDip(a, q[0]), 1) + '°, but no bed dips less than the slope that a face shows.',
        meta: { kind: kind, py: 'earth.true_dip(' + a + ', ' + q[0] + ')' } });
    }
    if (kind === 'declination') {
      const dec = r.step(3.5, 19, 0.5), east = r.int(0, 1) === 1, read = r.int(0, 1) === 1, plus = east === read, wrap = r.int(0, 2) === 0;
      const x = wrap ? (plus ? 360 - r.step(1, dec, 0.5) + 0.5 : r.step(1, dec, 0.5) - 0.5) : r.step(25, 330, 0.5), raw = plus ? x + dec : x - dec, v = (raw + 360) % 360, bad = ((plus ? x - dec : x + dec) + 360) % 360;
      if (v < 1 || v > 359 || x < 0.5 || x > 359.5) again();
      const what = r.pick(['a radio mast', 'a church tower', 'a lighthouse', 'a rocky summit']), side = east ? 'east' : 'west';
      return num({ prompt: 'At an invented place the magnetic declination is ' + fx(dec, 1) + '° ' + (east ? 'E' : 'W') + ': a compass needle points ' + fx(dec, 1) + '° ' + side + ' of true north. ' +
          (read ? 'A compass whose declination ring is set to zero reads ' + c6Az1(x) + '° to ' + what + '. What is the true bearing?' : 'On a map the true bearing from where you stand to ' + what + ' is ' + c6Az1(x) + '°. What will a compass read in that direction if its declination ring is set to zero?') + ' Answer in degrees from 0 to 360, to one decimal place.',
        answer: v, dp: 1, unit: '°', hints: ['A true bearing is counted from true north and a compass bearing from where the needle points. Draw both norths and the line of sight. Which of the two angles is larger?', 'True bearing = compass bearing + declination, with an east declination positive and a west one negative.'],
        why: 'The needle points ' + side + ' of true north, so a compass reads ' + (east ? 'less' : 'more') + ' than the true bearing. ' + tex(fx(x, 1) + (plus ? ' + ' : ' - ') + fx(dec, 1) + ' = ' + fx(raw, 1)) + '°' + (raw < 0 ? ', and a bearing just below 0° is ' + tex(fx(raw, 1) + ' + 360 = ' + fx(v, 1)) + '°' : raw >= 360 ? ', and past 360° the count starts again: ' + tex(fx(raw, 1) + ' - 360 = ' + fx(v, 1)) + '°' : '') + '. Going the other way would give ' + c6Az1(bad) + '°, wrong by twice the declination.',
        meta: { kind: kind, py: '(' + x + (read ? ' + ' : ' - ') + '(' + (east ? '' : '-') + dec + ')) % 360' } });
    }
    if (kind === 'correct, then cut') {
      const dec = r.int(4, 17), east = r.int(0, 1) === 1, sr = r.int(18, 341), s = east ? sr + dec : sr - dec, dip = r.int(24, 68), b = r.int(0, 359), q = c6Between(b, s), a = E().apparentDip(dip, q[0]), raw = E().apparentDip(dip, c6Between(b, sr)[0]);
      if (q[0] < 14 || q[0] > 78 || Math.abs(a - raw) < 0.7) again();
      return num({ prompt: 'The strike of an invented bed of ' + r.pick(c6Stone) + ' was read as ' + c6Az(sr) + ' with a compass whose declination ring had been left at zero. The magnetic declination there is ' + dec + '° ' + (east ? 'E' : 'W') + ', so the needle points ' + dec + '° ' + (east ? 'east' : 'west') + ' of true north. The bed dips ' + dip + '°. ' + r.pick(['A trench with vertical walls will be dug', 'A road cut with vertical walls will be made']) + ' along the true bearing ' + c6Az(b) + '. At what angle will the bed seem to slope in its walls? Answer in degrees, to one decimal place.',
        answer: a, dp: 1, unit: '°', hints: ['The strike and the wall have to be measured from the same north. Correct the strike first.', 'Then ' + rule + ', with ' + tex('\\beta') + ' the angle between the wall and the true strike.'],
        why: 'The true strike is ' + tex(sr + (east ? ' + ' : ' - ') + dec + ' = ' + s) + '°, and the wall makes an angle of ' + tex('\\beta = ' + q[1]) + ' with it. So ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + q[0] + '^\\circ = ' + fx(c6Tan(dip) * c6Sin(q[0]), 4)) + ' and ' + tex('\\alpha = ' + fx(a, 1) + '^\\circ') + '. With the strike as it was read, the answer would come out as ' + fx(raw, 1) + '°.',
        meta: { kind: kind, py: 'math.degrees(math.atan(math.tan(math.radians(' + dip + ')) * abs(math.sin(math.radians(' + b + ' - (' + sr + (east ? ' + ' : ' - ') + dec + '))))))' } });
    }
    // turns from the strike: the right face first; the others are the ones whose numbers look right
    const flat = r.int(0, 1) === 1, sign = function () { return r.pick([-1, 1]); }, s = r.int(0, 359), dip = r.int(28, 66);
    const turn = flat ? [180 + sign() * r.int(2, 7), sign() * r.int(17, 28), 90 + sign() * r.int(0, 11), 180 + sign() * r.int(38, 58)] : [270 + sign() * r.int(2, 8), sign() * r.int(0, 8), 90 + sign() * r.int(36, 52), 180 + sign() * r.int(18, 32)];
    const cut = turn.map(function (t) { return ((s + t) % 360 + 360) % 360; }), beta = cut.map(function (b) { return c6Between(b, s)[0]; }), a = beta.map(function (x) { return E().apparentDip(dip, x); });
    const order = r.shuffle([1, 2, 3]), list = function (v) { return order.map(function (i) { return v[i]; }).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
    return mc(r, { prompt: 'Beds of ' + r.pick(c6Stone) + ' in an invented area have ' + c6Bed(s, dip) + '. Four road cuts with vertical walls are planned, along the bearings ' + r.shuffle(cut.slice()).map(c6Az).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. All directions are from true north. In the walls of which cut will the beds look ' + (flat ? 'most nearly level' : 'steepest') + '?',
      right: 'The cut along ' + c6Az(cut[0]), wrong: cut.slice(1).map(function (b) { return 'The cut along ' + c6Az(b); }),
      hints: ['The beds look level in a wall that runs along their strike and show the true dip in a wall at a right angle to it.', 'A line runs in two directions: a cut along ' + c6Az(s + 180) + ' is also a cut along ' + c6Az(s) + '. Find the angle between each cut and the strike.'],
      why: 'The cut along ' + c6Az(cut[0]) + ' makes an angle of ' + beta[0] + '° with the line of the strike, so ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + beta[0] + '^\\circ') + ' gives an apparent dip of ' + fx(a[0], 0) + '°. The cuts along ' + list(cut.map(c6Az)) + ' make angles of ' + list(beta.map(function (x) { return x + '°'; })) + ' and show ' + list(a.map(function (x) { return fx(x, 0) + '°'; })) + '.',
      meta: { kind: kind } });
  };

  // beds and the thicknesses in meters that they can have
  const c6Beds = [['gypsum', 4, 45], ['limestone', 12, 160], ['sandstone', 6, 120], ['volcanic tuff', 4, 80], ['quartzite', 10, 140], ['conglomerate', 5, 60]];

  G['C6-05'] = function (r) {
    const kind = r.pick(['slanting path', 'sloping ground', 'thickness known', 'measured section', 'thickest bed']);
    const bed = r.pick(c6Beds), fits = function (t) { return t >= bed[1] && t <= bed[2]; };
    if (kind === 'slanting path') {
      const L = r.int(40, 380), th = r.int(25, 74), dip = r.int(12, 68), w = L * c6Sin(th), t = w * c6Sin(dip), what = r.pick(['farm track', 'stretch of railroad', 'irrigation ditch', 'stretch of trail']);
      if (!fits(t)) again();
      return num({ prompt: 'A straight, level ' + what + ' stays on an invented bed of ' + bed[0] + ' for ' + L + ' m. It makes an angle of ' + th + '° with the strike of the bed, and the bed dips ' + dip + '°. What is the true thickness of the bed? Answer in meters, to one decimal place.',
        answer: t, dp: 1, unit: 'm', hints: ['The bed has to be measured at a right angle to its strike. How wide is it in that direction?', 'First ' + tex('w = L\\sin\\theta') + ', then ' + tex('t = w\\sin\\delta') + '.'],
        why: 'At a right angle to the strike the bed is ' + tex('w = ' + L + '\\sin ' + th + '^\\circ = ' + fx(w, 1)) + ' m wide, so ' + tex('t = ' + fx(w, 1) + '\\sin ' + dip + '^\\circ = ' + fx(t, 1)) + ' m. Taking the ' + L + ' m for the width would give ' + fx(L * c6Sin(dip), 1) + ' m.',
        meta: { kind: kind, py: 'earth.true_thickness(' + L + ' * math.sin(math.radians(' + th + ')), ' + dip + ')' } });
    }
    if (kind === 'sloping ground') {
      const w = r.int(15, 170), dip = r.int(16, 64), sl = r.int(6, 28), same = r.int(0, 1) === 1, ang = same ? dip - sl : dip + sl, t = w * c6Sin(ang), ways = r.pick([['east', 'west'], ['west', 'east'], ['north', 'south'], ['south', 'north']]), hill = r.pick(['An invented hillside', 'One side of an invented valley', 'The outer side of an invented ridge']);
      if (ang < 9 || ang > 84 || !fits(t)) again();
      return num({ prompt: hill + ' falls toward the ' + (same ? ways[0] : ways[1]) + ' at ' + sl + '°. A bed of ' + bed[0] + ' in it dips ' + dip + '° toward the ' + ways[0] + '. A tape laid on the ground straight down the slope, at a right angle to the strike, crosses the bed in ' + w + ' m. What is the true thickness of the bed? Answer in meters, to one decimal place.',
        answer: t, dp: 1, unit: 'm', hints: ['Sketch the hill from the side. What angle does the tape make with the bed?', 'The thickness is the length on the tape times the sine of that angle. The two slopes add when they fall in opposite directions and subtract when they fall the same way.'],
        why: (same ? 'Ground and bed both fall toward the ' + ways[0] + ', so the angle between them is ' + tex(dip + ' - ' + sl + ' = ' + ang) : 'Ground and bed fall in opposite directions, so the angle between them is ' + tex(dip + ' + ' + sl + ' = ' + ang)) + '°, and ' + tex('t = ' + w + '\\sin ' + ang + '^\\circ = ' + fx(t, 1)) + ' m. On level ground the same ' + w + ' m would stand for ' + fx(w * c6Sin(dip), 1) + ' m.',
        meta: { kind: kind, py: 'earth.true_thickness(' + w + ', ' + dip + ', ' + sl + (same ? ', True' : '') + ')' } });
    }
    if (kind === 'thickness known') {
      if (r.int(0, 1)) {
        const coal = r.int(0, 1) === 1, t = coal ? r.step(1.2, 7.5, 0.1) : r.step(bed[1], Math.min(bed[2], 60), 0.5), dip = r.int(9, 62), w = t / c6Sin(dip);
        return num({ prompt: 'In ' + r.pick(['a mine', 'a deep quarry']) + ' an invented ' + (coal ? 'seam of coal' : 'bed of ' + bed[0]) + ' is ' + fx(t, 1) + ' m thick, measured at a right angle to its surfaces. It dips ' + dip + '° and comes up to level ground nearby. How wide is the band that it makes there, at a right angle to its strike? Answer in meters, to one decimal place.',
          answer: w, dp: 1, unit: 'm', hints: ['Which is larger, the width of the band or the thickness?', 'Solve ' + tex('t = w\\sin\\delta') + ' for ' + tex('w') + '.'],
          why: tex('w = \\dfrac{t}{\\sin\\delta} = \\dfrac{' + fx(t, 1) + '}{\\sin ' + dip + '^\\circ} = ' + fx(w, 1)) + ' m. ' + (dip < 30 ? 'At so gentle a dip a little rock makes a wide band.' : 'At a gentler dip the same bed would make a wider band.'),
          meta: { kind: kind, py: 'earth.solve(lambda w: earth.true_thickness(w, ' + dip + ') - ' + t + ', 0, 5000)' } });
      }
      const w = r.int(12, 190), t = r.step(bed[1], bed[2], 0.5), d = E().deg(Math.asin(Math.min(1, t / w)));
      if (d < 10 || d > 66) again();
      return num({ prompt: 'In a gorge an invented bed of ' + bed[0] + ' is ' + fx(t, 1) + ' m thick, measured at a right angle to its surfaces. On the level plain above the gorge the same bed makes a band ' + w + ' m wide, measured at a right angle to its strike. What is its dip? Answer in degrees, to one decimal place.',
        answer: d, dp: 1, unit: '°', hints: ['The width of the band is the long side of a right triangle, and the thickness is the side opposite the dip.', tex('t = w\\sin\\delta') + ', so ' + tex('\\delta = \\arcsin(t/w)') + '.'],
        why: tex('\\sin\\delta = ' + fx(t, 1) + '/' + w + ' = ' + fx(t / w, 4)) + ', so ' + tex('\\delta = ' + fx(d, 1) + '^\\circ') + '. The arctangent of the same ratio would give ' + fx(E().deg(Math.atan(t / w)), 1) + '°, but the band is the long side of the triangle and not the side next to the dip.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.true_thickness(' + w + ', d) - ' + t + ', 0.01, 89.9)' } });
    }
    if (kind === 'measured section') {
      const dip = r.int(16, 66), names = r.shuffle(['sandstone', 'shale', 'limestone', 'siltstone', 'conglomerate']).slice(0, 3), w = [0, 1, 2].map(function () { return r.step(8, 64, 0.1); }), at = [0, w[0], w[0] + w[1], w[0] + w[1] + w[2]].map(function (x) { return roundTo(x, 1); }), k = c6Sin(dip);
      const t = [0, 1, 2].map(function (i) { return (at[i + 1] - at[i]) * k; }), all = at[3] * k;
      return tb({ prompt: 'A tape is stretched over level ground at a right angle to the strike of a stack of invented beds, which all dip ' + dip + '°. The table gives the places on the tape where each bed begins and ends. Fill in the true thicknesses in meters, to one decimal place.',
        header: ['Bed', 'Begins at (m)', 'Ends at (m)', 'True thickness (m)'],
        rows: [0, 1, 2].map(function (i) { return [names[i].charAt(0).toUpperCase() + names[i].slice(1), fx(at[i], 1), fx(at[i + 1], 1), { v: t[i], dp: 1, tol: fair(t[i], 1) }]; }).concat([['All three', '0.0', fx(at[3], 1), { v: all, dp: 1, tol: 0.1 }]]),
        hints: ['How much of the tape does each bed cover?', 'On level ground ' + tex('t = w\\sin\\delta') + ', with ' + tex('w') + ' the width of the bed on the tape.'],
        why: 'Every width is multiplied by ' + tex('\\sin ' + dip + '^\\circ = ' + fx(k, 4)) + ': ' + [0, 1, 2].map(function (i) { return tex(fx(at[i + 1] - at[i], 1) + ' \\times ' + fx(k, 4) + ' = ' + fx(t[i], 1)); }).join(', ') + ' and, for the whole stack, ' + tex(fx(at[3], 1) + ' \\times ' + fx(k, 4) + ' = ' + fx(all, 1)) + ' m. A section drawn with the widths instead would come out ' + fx(1 / k, 1) + ' times too thick.',
        meta: { kind: kind, py: '[' + [0, 1, 2].map(function (i) { return 'earth.true_thickness(' + fx(at[i + 1], 1) + ' - ' + fx(at[i], 1) + ', ' + dip + ')'; }).concat(['earth.true_thickness(' + fx(at[3], 1) + ', ' + dip + ')']).join(', ') + ']' } });
    }
    // the thickest bed comes first; the others have the widest band, the steepest dip, and the largest width times cosine
    const wide = r.int(145, 210), B = [[r.int(70, 112), r.int(40, 57)], [wide, r.int(12, 20)], [r.int(28, 48), r.int(72, 87)], [wide - r.int(3, 7), r.int(4, 8)]], t = B.map(function (b) { return b[0] * c6Sin(b[1]); }), cos = function (b) { return b[0] * Math.cos(E().rad(b[1])); };
    if (Math.max(t[1], t[2], t[3]) > 0.82 * t[0] || cos(B[3]) <= cos(B[1])) again();
    const say = function (b) { return 'The one with a band ' + b[0] + ' m wide and a dip of ' + b[1] + '°'; };
    return mc(r, { prompt: 'Four invented beds of ' + r.pick(['sandstone', 'limestone', 'quartzite']) + ' crop out on level ground. The width of each band was measured at a right angle to its strike. Which bed is the thickest?',
      right: say(B[0]), wrong: [say(B[1]), say(B[2]), say(B[3])],
      hints: ['A band can be wide because the bed is thick or because the bed lies nearly flat.', 'On level ground ' + tex('t = w\\sin\\delta') + '.'],
      why: tex('t = w\\sin\\delta') + ' gives ' + tex(B[0][0] + '\\sin ' + B[0][1] + '^\\circ = ' + fx(t[0], 0)) + ' m for the band of ' + B[0][0] + ' m. The widest band stands for ' + fx(t[1], 0) + ' m, the steepest bed is ' + fx(t[2], 0) + ' m thick, and the bed that dips ' + B[3][1] + '° is only ' + fx(t[3], 0) + ' m thick, although the cosine of its dip would put it first.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // H15, Earth and space science: half-lives and ages, average speeds of erosion and of streams, carbon and carbon dioxide
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 17,100 in text and 17{,}100 in math
  const h15N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }); };
  const h15M = function (x, d) { return h15N(x, d).replace(/,/g, '{,}'); };
  // The clocks. T: half-life in the unit of the age; dp or near: how an age is reported; most: the whole half-lives that such samples reach;
  // had: when the clock started; events: the same, with an age; pair: an older thing and a younger one; end: a closing remark.
  const h15Clocks = [
    { iso: 'carbon-14', T: 5700, unit: 'years', dp: 0, near: 100, most: 5, ask: 'Answer in years, to the nearest 100 years.',
      samples: ['A piece of charcoal from an old hearth', 'A log from the gravel of a river bank', 'A seed from the mud of a dry lake'], had: 'that it held when the plant was alive', names: ['Charcoal', 'Log', 'Seeds'],
      events: [['A landslide buried a forest {t} ago.', 'the carbon-14 that the trees held then'], ['A cooking fire in a cave went out {t} ago.', 'the carbon-14 that its wood held then']],
      pair: ['Two layers of charcoal lie in the floor of a cave. The lower one holds {p}% of the carbon-14 that living wood has, and the upper one holds {q}%.', 'How much time passed between the two fires?', 'Less carbon-14 is left in the lower layer, as it should be, because lower layers are older.', 'lower layer', 'upper layer'],
      end: 'Carbon-14 works back to about 50,000 years. After that too little is left to measure.' },
    { iso: 'uranium-235', T: 704, unit: 'million years', dp: 0, most: 5, ask: 'Answer in millions of years, to the nearest whole number.',
      samples: ['A zircon crystal from a granite', 'A zircon crystal from a gneiss', 'A zircon crystal from an old bed of volcanic ash'], had: 'that it began with', names: ['Granite', 'Gneiss', 'Ash bed'],
      events: [['A granite cooled {t} ago.', 'the uranium-235 that its zircon crystals held then'], ['Volcanic ash settled on a sea floor {t} ago.', 'the uranium-235 that its zircon crystals held then']],
      pair: ['A dike of granite cuts through a gneiss. Zircon crystals from the gneiss hold {p}% of the uranium-235 that they began with, and crystals from the dike hold {q}%.', 'How much time passed between the two rocks?', 'Less uranium-235 is left in the gneiss, as it should be, because a rock must be there before a dike can cut it.', 'gneiss', 'dike'],
      end: 'The clock started when the crystal grew, so this is the age of the crystal and not of its atoms.' },
    { iso: 'potassium-40', T: 1.25, unit: 'billion years', dp: 2, most: 3, ask: 'Answer in billions of years, to two decimal places.',
      samples: ['A feldspar crystal from a lava flow', 'A flake of mica from a granite'], had: 'that it began with', names: ['Lava flow', 'Granite', 'Ash bed'],
      events: [['A lava flow cooled {t} ago.', 'the potassium-40 that its feldspar crystals held then'], ['A granite cooled {t} ago.', 'the potassium-40 that its flakes of mica held then']],
      pair: ['One lava flow lies on top of another. Crystals from the lower flow hold {p}% of the potassium-40 that they began with, and crystals from the upper flow hold {q}%.', 'How much time passed between the two eruptions?', 'Less potassium-40 is left in the lower flow, as it should be, because lower layers are older.', 'lower flow', 'upper flow'],
      end: 'The clock started when the rock cooled, so this is the age of the solid rock.' },
    { iso: 'beryllium-10', T: 1.4, unit: 'million years', dp: 1, most: 5, ask: 'Answer in millions of years, to one decimal place.',
      samples: ['A layer of mud from the deep-sea floor', 'A layer of clay in a core from the deep sea'], had: 'that it held when it was fresh', names: ['Red clay', 'Dark mud', 'Pale mud'],
      events: [['A layer of mud settled on the deep-sea floor {t} ago.', 'the beryllium-10 that it held then']],
      pair: ['Two dark layers stand out in a core of mud from the deep-sea floor. The lower one holds {p}% of the beryllium-10 that fresh mud has, and the upper one holds {q}%.', 'How much time passed between the two layers?', 'Less beryllium-10 is left in the lower layer, as it should be, because lower layers are older.', 'lower layer', 'upper layer'],
      end: 'Mud farther down must be older, so even less of its beryllium-10 should be left.' },
    { iso: 'lead-210', T: 22, unit: 'years', dp: 0, most: 5, ask: 'Answer in years, to the nearest whole number.',
      samples: ['A layer of mud from the floor of a lake', 'A layer of mud from a salt marsh'], had: 'that it held when it was fresh', names: ['Lake mud', 'Marsh mud', 'Pond mud'],
      events: [['A layer of mud settled on the floor of a lake {t} ago.', 'the lead-210 that it held then'], ['A flood covered a salt marsh with mud {t} ago.', 'the lead-210 that the mud held then']],
      pair: ['Two floods left layers of silt in the mud of a lake. The mud beside the lower layer holds {p}% of the lead-210 that fresh mud has, and the mud beside the upper one holds {q}%.', 'How much time passed between the two floods?', 'Less lead-210 is left beside the lower layer, as it should be, because lower layers are older.', 'lower flood layer', 'upper flood layer'],
      end: 'After five or six half-lives too little is left to measure, so lead-210 dates only the last century or so.' }
  ];
  const h15Part = ['', 'half', 'one quarter', 'one eighth', 'one sixteenth', 'one thirty-second'], h15Count = ['', 'one', 'two', 'three', 'four', 'five'];
  // a quantity cut in half n times, as math: 100\% \to 50\% \to 25\%
  const h15Halve = function (x, n, say) { const a = []; for (let k = 0; k <= n; k++) a.push(say(x / Math.pow(2, k))); return a.join(' \\to '); };

  G['H15-03'] = function (r) {
    const kind = r.pick(['percent left', 'age', 'time between', 'worksheet', 'percent decayed']);
    const c = r.pick(h15Clocks), say = function (x) { return h15N(c.near ? c.near * roundTo(x / c.near, 0) : x, c.dp) + ' ' + c.unit; }, m = function (x) { return h15M(x, c.dp); };
    const half = ' The half-life of ' + c.iso + ' is ' + say(c.T) + '. ', lam = 'earth.decay_constant(' + c.T + ')', pc = function (x) { return x + '\\%'; };
    const age = function (o) { return num(Object.assign(o, { unit: c.unit }, c.near ? { near: c.near } : { dp: c.dp })); };
    if (kind === 'percent left') {
      const n = r.int(2, c.most), s = r.pick(c.events), left = 100 / Math.pow(2, n), gone = r.int(0, 2) === 0, a = gone ? 100 - left : left;
      return num({ prompt: s[0].replace('{t}', say(n * c.T)) + half + 'What percent of ' + s[1] + (gone ? ' has decayed since then?' : ' is left?') + ' Answer in percent, to one decimal place.',
        answer: a, dp: 1, unit: '%', hints: ['How many half-lives fit into that time?', 'Start from 100% and cut it in half once for each half-life.' + (gone ? ' The rest has decayed.' : '')],
        why: tex(m(n * c.T) + ' / ' + m(c.T) + ' = ' + n) + ' half-lives have passed, and ' + tex(h15Halve(100, n, pc)) + ' is what they leave' + (gone ? '. So ' + tex('100\\% - ' + left + '\\% = ' + fx(a, 1) + '\\%') + ' has decayed. ' : n > 3 ? ', or ' + fx(a, 1) + '% to one decimal place. ' : '. ') +
          'Each half-life takes half of what is still there, so the parent does not run out after two.',
        meta: { kind: kind, py: (gone ? '100 - ' : '') + '100 * earth.fraction_left(' + fx(n * c.T, c.dp) + ', ' + c.T + ')' } });
    }
    if (kind === 'age') {
      const n = r.int(c.iso === 'potassium-40' ? 1 : 2, c.most), how = r.pick(['percent', 'atoms', 'part'].concat(c.near ? ['clicks', 'clicks'] : [])), s = r.pick(c.samples), left = r.int(3, 30) * 5, start = left * Math.pow(2, n);
      if (how === 'clicks' && (start < 500 || start > 2500)) again();
      const what = how === 'percent' ? s + ' holds ' + 100 / Math.pow(2, n) + '% of the ' + c.iso + ' ' + c.had + '.' :
        how === 'atoms' ? s + ' holds ' + left + ' atoms of ' + c.iso + ' for every ' + h15N(start) + ' ' + c.had + '.' :
        how === 'part' ? s + ' holds only ' + h15Part[n] + ' of the ' + c.iso + ' ' + c.had + '.' :
        'In a laboratory\'s counter, the carbon from living wood gives ' + h15N(start) + ' clicks an hour. The same mass of carbon from a log in a river bank gives ' + left + '.';
      const chain = how === 'percent' ? h15Halve(100, n, pc) : how === 'part' ? '1' + [1, 2, 3, 4, 5].slice(0, n).map(function (k) { return ' \\to \\tfrac{1}{' + Math.pow(2, k) + '}'; }).join('') : h15Halve(start, n, function (x) { return h15M(x); });
      return age({ prompt: what + half + (how === 'clicks' ? 'How old is the log? ' : 'How old is it? ') + c.ask, answer: n * c.T,
        hints: ['How many times must the starting amount be cut in half to reach what is left?', 'Each halving takes one half-life, so multiply the number of halvings by the half-life.'],
        why: tex(chain) + ' is ' + h15Count[n] + (n === 1 ? ' halving' : ' halvings') + ', and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(n * c.T)) + ' ' + c.unit + '. ' + c.end,
        meta: { kind: kind, py: 'earth.decay_age(' + start + ' / ' + left + ' - 1, ' + lam + ')' } });
    }
    if (kind === 'time between') {
      const q = r.int(1, c.most - 1), p = r.int(q + 1, c.most), old = 100 / Math.pow(2, p), young = 100 / Math.pow(2, q);
      return age({ prompt: c.pair[0].replace('{p}', old).replace('{q}', young) + half + c.pair[1] + ' ' + c.ask, answer: (p - q) * c.T,
        hints: ['Find how many half-lives old each one is.', 'Only the half-lives between the two count.'],
        why: 'The ' + c.pair[3] + ' is ' + h15Count[p] + ' half-lives old and the ' + c.pair[4] + ' ' + h15Count[q] + ', so ' + tex('(' + p + ' - ' + q + ') \\times ' + m(c.T) + ' = ' + m((p - q) * c.T)) + ' ' + c.unit + ' passed between them. ' + c.pair[2],
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + old + ' - 1, ' + lam + ') - earth.decay_age(100 / ' + young + ' - 1, ' + lam + ')' } });
    }
    if (kind === 'worksheet') {
      const ns = r.shuffle([1, 2, 3, 4].slice(0, Math.min(4, c.most))).slice(0, 3), given = r.shuffle(['n', 'p', 't']), names = r.shuffle(c.names), py = [], say3 = [];
      const Iso = c.iso.charAt(0).toUpperCase() + c.iso.slice(1);
      const rows = ns.map(function (n, i) {
        const p = 100 / Math.pow(2, n), t = n * c.T, ts = h15N(t, c.dp), N = { v: n, dp: 0, tol: 0.5 }, P = { v: p, dp: 2 }, A = { v: t, dp: c.dp, tol: c.dp ? null : 0.5 }, hl = n === 1 ? ' half-life' : ' half-lives';
        if (given[i] === 'n') {
          py.push('100 * 0.5 ** ' + n, n + ' * ' + c.T);
          say3.push(names[i] + ': ' + n + hl + (n === 1 ? ' leaves ' : ' leave ') + p + '%, and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(t)) + ' ' + c.unit + '.');
          return [names[i], String(n), P, A];
        }
        if (given[i] === 'p') {
          py.push('math.log2(100 / ' + p + ')', 'earth.decay_age(100 / ' + p + ' - 1, ' + lam + ')');
          say3.push(names[i] + ': ' + tex(h15Halve(100, n, pc)) + ' takes ' + n + hl + ', and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(t)) + ' ' + c.unit + '.');
          return [names[i], N, String(p), A];
        }
        py.push(fx(t, c.dp) + ' / ' + c.T, '100 * earth.fraction_left(' + fx(t, c.dp) + ', ' + c.T + ')');
        say3.push(names[i] + ': ' + tex(m(t) + ' / ' + m(c.T) + ' = ' + n) + hl + ', which ' + (n === 1 ? 'leaves ' : 'leave ') + p + '%.');
        return [names[i], N, P, ts];
      });
      return tb({ prompt: 'A laboratory dates three samples by their ' + c.iso + ', which has a half-life of ' + say(c.T) + '. Fill in the blanks. Every value comes out exactly, so do not round.',
        header: ['Sample', 'Half-lives passed', Iso + ' left (%)', 'Age (' + c.unit + ')'], rows: rows,
        hints: ['One half-life leaves 50%, two leave 25%. Go on halving.', 'The age is the number of half-lives times the length of one.'],
        why: say3.join(' ') + ' The number of half-lives is the step that joins the percent to the age.', meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    const n = r.int(2, Math.min(4, c.most)), gone = 100 - 100 / Math.pow(2, n), s = r.pick(c.samples);
    // the wrong ages: half of the first amount lost in every half-life; the percent decayed taken for the percent left; one eighth left taken for eight half-lives
    const vals = [n, gone / 50, Math.log2(100 / gone), Math.pow(2, n)].map(function (k) { return k * c.T; });
    if (!spread(vals, 0.1)) again();
    return mc(r, { prompt: s + ' has lost ' + gone + '% of the ' + c.iso + ' ' + c.had + '.' + half + 'How old is it?',
      right: say(vals[0]), wrong: vals.slice(1).map(say), hints: ['Find the percent that is left before you count half-lives.', 'How many times must 100% be cut in half to reach that percent?'],
      why: tex('100\\% - ' + gone + '\\% = ' + 100 / Math.pow(2, n) + '\\%') + ' is left. That takes ' + h15Count[n] + ' halvings, and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(vals[0])) + ' ' + c.unit + '. The loss is not steady. Each half-life takes half of what is still there, so losing ' + gone + '% takes ' + h15Count[n] + ' half-lives and not ' + gone / 50 + '.',
      meta: { kind: kind } });
  };

  // 13.75 hours after midnight is 1:45 p.m.
  const h15Hour = function (h) { const k = Math.floor(h), q = Math.round((h - k) * 60); return ((k + 11) % 12 + 1) + ':' + (q < 10 ? '0' : '') + q + (k < 12 ? ' a.m.' : ' p.m.'); };
  // Slow wearing away: the scene; distance and time as [lowest, highest, step]; the report; the factor from distance over time as printed to the
  // unit of the report; decimals; the range of rates found in nature; the sum's units; a closing remark
  const h15Worn = [
    { say: function (d, t) { return 'A river has cut its gorge ' + h15N(d) + ' m deep in the last ' + fx(t, 1) + ' million years.'; }, d: [180, 1500, 10], t: [0.9, 8, 0.1], f: 0.001, dp: 2, lo: 0.1, hi: 0.9, unit: 'mm per year', ask: 'Answer in millimeters per year, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 1000) + '\\ \\text{mm}}{' + h15M(t * 1e6) + '\\ \\text{years}}'; }, turn: 'Turn the meters into millimeters, and write the time out in years.', end: 'This is an average. The river cuts most in its floods and very little in between.' },
    { say: function (d, t) { return 'Old maps show that the edge of a sea cliff has moved back ' + d + ' m in ' + t + ' years.'; }, d: [9, 95, 1], t: [45, 150, 5], f: 100, dp: 1, lo: 12, hi: 140, unit: 'cm per year', ask: 'Answer in centimeters per year, to one decimal place.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 100) + '\\ \\text{cm}}{' + t + '\\ \\text{years}}'; }, turn: 'Turn the meters into centimeters first.', end: 'This is an average. A cliff can stand still for years and then lose several meters in one storm.' },
    { say: function (d, t) { return 'A waterfall has worn its way ' + fx(d, 1) + ' km up its valley in the ' + h15N(t) + ' years since the ice melted.'; }, d: [1.5, 9.5, 0.1], t: [9000, 14000, 500], f: 100000, dp: 1, lo: 12, hi: 95, unit: 'cm per year', ask: 'Answer in centimeters per year, to one decimal place.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 1e5) + '\\ \\text{cm}}{' + h15M(t) + '\\ \\text{years}}'; }, turn: 'A kilometer is 100,000 centimeters.', end: 'This is an average. The fall jumps back whenever a block of its lip breaks off.' },
    { say: function (d, t) { return 'The soil around an old fence post on a plowed slope has gone down ' + d + ' cm in ' + t + ' years.'; }, d: [4, 26, 1], t: [35, 110, 5], f: 10, dp: 2, lo: 0.5, hi: 6, unit: 'mm per year', ask: 'Answer in millimeters per year, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + d * 10 + '\\ \\text{mm}}{' + t + '\\ \\text{years}}'; }, turn: 'Turn the centimeters into millimeters first.', end: 'New soil forms much more slowly than that, so the field is using its soil up.' },
    { say: function (d, t) { return 'Rain has worn back the face of a marble gravestone by ' + fx(d, 1) + ' mm in ' + t + ' years.'; }, d: [1.2, 5.8, 0.1], t: [90, 210, 5], f: 100, dp: 2, lo: 0.7, hi: 4.5, unit: 'mm per century', ask: 'Answer in millimeters per century, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + fx(d, 1) + '\\ \\text{mm}}{' + t + '\\ \\text{years}} \\times 100\\ \\text{years}'; }, turn: 'Find the wear in one year, then in a hundred.', end: 'Rain is slightly acid, and marble dissolves in acid.' }
  ];
  // places that wear away, for the comparison: [what the choice says, distance, its unit in mm, time in years, short name]
  const h15Places = [
    ['A field that lost {d} cm of soil in {t} years', [6, 16, 1], 10, [25, 75, 5], 'field'],
    ['A sea cliff that moved back {d} m in {t} years', [3, 9, 1], 1000, [1300, 5200, 100], 'cliff'],
    ['A valley floor that a glacier lowered {d} m in {t} years', [40, 95, 5], 1000, [13000, 42000, 1000], 'valley floor'],
    ['A rocky stream bed that was cut {d} cm deeper in {t} years', [60, 190, 10], 10, [300, 900, 50], 'stream bed']
  ];
  G['H15-07'] = function (r) {
    const kind = r.pick(['stream speed', 'erosion rate', 'time needed', 'worksheet', 'fastest']);
    if (kind === 'stream speed') {
      if (r.int(0, 1)) {
        const v0 = r.step(0.25, 1.2, 0.05), L = r.pick([10, 12, 15, 20, 25, 30, 40].filter(function (x) { return x / v0 > 12 && x / v0 < 90; }));
        const t = r.shuffle([0.88, 0.94, 1, 1.05, 1.11]).slice(0, 3).map(function (k) { return Math.round(k * L / v0); });
        t[2] -= (t[0] + t[1] + t[2]) % 3;                             // so that the average is a whole number of seconds
        const mean = (t[0] + t[1] + t[2]) / 3;
        return num({ prompt: 'From a path beside a small creek, students time an orange as it floats ' + L + ' m downstream. It takes ' + t[0] + ' s, ' + t[1] + ' s and ' + t[2] + ' s in three runs. Use the average of the three times. How fast does the water at the surface move? Answer in meters per second, to two decimal places.',
          answer: L / mean, dp: 2, unit: 'm/s', hints: ['Speed is distance divided by time.', 'Add the three times and divide by three before you use them.'],
          why: 'The average time is ' + tex('(' + t.join(' + ') + ')/3 = ' + mean) + ' s, and ' + tex(L + '/' + mean + ' = ' + fx(L / mean, 2)) + ' m/s. The creek as a whole moves more slowly than this, because water drags along its bed and banks.',
          meta: { kind: kind, py: '3 * ' + L + ' / (' + t.join(' + ') + ')' } });
      }
      const start = r.step(6, 10.5, 0.25), h = r.step(2.5, 9.5, 0.25), d = roundTo(h * r.step(1.8, 6.8, 0.1), 1), v = d / h;
      return num({ prompt: 'A drifting buoy reports its position by satellite. It passes a bridge at ' + h15Hour(start) + ' and a ferry landing ' + fx(d, 1) + ' km downstream at ' + h15Hour(start + h) + ' on the same day. How fast did it drift, on average? Answer in kilometers per hour, to two decimal places.',
        answer: v, dp: 2, unit: 'km/h', hints: ['How many hours passed between the two times? Write the minutes as part of an hour.', 'Divide the distance by the hours.'],
        why: 'From ' + h15Hour(start) + ' to ' + h15Hour(start + h) + ' is ' + String(h) + ' hours, and ' + tex(fx(d, 1) + '/' + String(h) + ' = ' + fx(v, 2)) + ' km/h. ' + (v < 4.3 ? 'A person walks faster than that, at about 5 km/h.' : v < 5.8 ? 'That is about as fast as a person walks.' : 'That is a little faster than a person walks, which is about 5 km/h.'),
        meta: { kind: kind, py: fx(d, 1) + ' / (' + Math.round(h * 60) + ' / 60)' } });
    }
    if (kind === 'erosion rate') {
      const w = r.pick(h15Worn), d = r.step.apply(null, w.d), t = r.step.apply(null, w.t), v = d / t * w.f;
      if (v < w.lo || v > w.hi) again();
      return num({ prompt: w.say(d, t) + ' How fast is that, on average? ' + w.ask, answer: v, dp: w.dp, unit: w.unit, hints: ['An average speed is a distance divided by the time it took.', w.turn],
        why: tex(w.sum(d, t) + ' = ' + fx(v, w.dp)) + ' ' + w.unit + '. ' + w.end, meta: { kind: kind, py: '1 / (' + t + ' / (' + d + ' * ' + w.f + '))' } });
    }
    if (kind === 'time needed') {
      const scene = r.pick(['cliff', 'cliff', 'mud', 'gorge']);
      if (scene === 'cliff') {
        const T = r.pick([40, 50, 60, 80, 90, 100, 120]), v = r.step(0.15, 0.9, 0.05), back = roundTo(v * T, 6), x = r.int(14, 85), t = x / v, thing = r.pick(['A lighthouse', 'A coast road', 'The nearest house']);
        if (back !== Math.round(back) || t < 20 || t > 260) again();
        return num({ prompt: 'Old maps show that the edge of a sea cliff has moved back ' + back + ' m in the last ' + T + ' years. ' + thing + ' is now ' + x + ' m from the edge. If the cliff keeps the same average speed, in how many years will the edge get there? Answer to the nearest whole number of years.'.replace('nearest whole number of years', 'nearest whole year'),
          answer: t, dp: 0, unit: 'years', hints: ['First find how far the cliff moves back in one year.', 'Then divide the distance that is left by that speed.'],
          why: 'The edge moves back ' + tex(back + '/' + T + ' = ' + fx(v, 2)) + ' m a year, and ' + tex(x + '/' + fx(v, 2) + ' = ' + fx(t, 0)) + ' years. It is only an average, and one bad storm could bring the edge there much sooner.',
          meta: { kind: kind, py: x + ' * ' + T + ' / ' + back } });
      }
      if (scene === 'mud') {
        const v = r.step(0.4, 1.6, 0.05), x = r.int(8, 90), t = x * 1000 / v / 3600;
        if (t < 2 || t > 40) again();
        return num({ prompt: 'After a storm, muddy water passes a bridge and moves down a river at an average of ' + fx(v, 2) + ' m/s. A town takes its drinking water from the river ' + x + ' km farther down. How many hours pass before the mud arrives there? Answer to one decimal place.',
          answer: t, dp: 1, unit: 'hours', hints: ['Time is distance divided by speed. Use meters for both.', 'That gives seconds. There are 3,600 of them in an hour.'],
          why: tex('\\dfrac{' + h15M(x * 1000) + '\\ \\text{m}}{' + fx(v, 2) + '\\ \\text{m/s}} = ' + h15M(x * 1000 / v)) + ' s, and ' + tex(h15M(x * 1000 / v) + '/3{,}600 = ' + fx(t, 1)) + ' hours. The fastest water, in the middle of the river, brings the first mud a little sooner.',
          meta: { kind: kind, py: x + ' / (' + fx(v, 2) + ' * 3.6)' } });
      }
      const v = r.step(0.1, 0.8, 0.05), x = r.step(220, 1500, 10), t = x / v / 1000;
      if (t < 0.6 || t > 9.5) again();
      return num({ prompt: 'A river deepens its gorge by ' + fx(v, 2) + ' mm a year, on average. The gorge is ' + h15N(x) + ' m deep. How long has the river been cutting it, if the average has not changed? Answer in millions of years, to two decimal places.',
        answer: t, dp: 2, unit: 'million years', hints: ['How many millimeters deep is the gorge?', 'Divide that by the millimeters cut in one year, and write the years as millions.'],
        why: tex('\\dfrac{' + h15M(x * 1000) + '\\ \\text{mm}}{' + fx(v, 2) + '\\ \\text{mm per year}} = ' + h15M(x * 1000 / v)) + ' years, or ' + fx(t, 2) + ' million. A change too slow to see in a lifetime makes a gorge when it goes on long enough.',
        meta: { kind: kind, py: x + ' / (' + fx(v, 2) + ' * 1000)' } });
    }
    if (kind === 'worksheet') {
      const names = ['North Fork', 'East Fork', 'South Fork', 'West Fork'], blank = r.shuffle(['rate', 'rate', 'time', 'depth']), py = [], why = [], all = [];
      const speeds = r.shuffle([0.12, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6]);
      const rows = names.map(function (name, i) {
        // a time that no other river has, for a gorge 100 to 1,600 m deep and of its own depth
        const v = speeds[i], fit = [0.5, 0.8, 1.2, 1.5, 2, 2.4, 2.5, 3, 3.5, 4, 5, 6].filter(function (x) {
          return 1000 * v * x >= 100 && 1000 * v * x <= 1600 && !all.some(function (a) { return a.t === x || a.d === roundTo(1000 * v * x, 6); });
        });
        if (!fit.length) again();
        const t = r.pick(fit), d = roundTo(1000 * v * t, 6);
        all.push({ v: v, t: t, d: d, name: name });
        if (blank[i] === 'rate') { py.push('(' + d + ' * 1000) / (' + t + ' * 1e6)'); why.push(name + ': ' + tex('\\dfrac{' + h15M(d) + '}{1{,}000 \\times ' + fx(t, 1) + '} = ' + fx(v, 2)) + ' mm per year.'); return [name, h15N(d), fx(t, 1), { v: v, dp: 2 }]; }
        if (blank[i] === 'time') { py.push('(' + d + ' * 1000) / ' + v + ' / 1e6'); why.push(name + ': ' + tex('\\dfrac{' + h15M(d) + '}{1{,}000 \\times ' + fx(v, 2) + '} = ' + fx(t, 1)) + ' million years.'); return [name, h15N(d), { v: t, dp: 1 }, fx(v, 2)]; }
        py.push(v + ' / 1000 * ' + t + ' * 1e6'); why.push(name + ': ' + tex('1{,}000 \\times ' + fx(v, 2) + ' \\times ' + fx(t, 1) + ' = ' + h15M(d)) + ' m.'); return [name, { v: d, dp: 0 }, fx(t, 1), fx(v, 2)];
      });
      const deep = all.reduce(function (a, b) { return b.d > a.d ? b : a; }), fast = all.reduce(function (a, b) { return b.v > a.v ? b : a; });
      return tb({ prompt: 'Four rivers have each cut a gorge. A river that cuts 1 mm a year cuts 1,000 m in a million years. Fill in the blanks. Every value comes out exactly, so do not round.',
        header: ['River', 'Depth of the gorge (m)', 'Time (million years)', 'Average speed of cutting (mm per year)'], rows: rows,
        hints: ['Depth is speed times time. The other two come from the same rule, turned around.', 'With the depth in meters and the time in millions of years, multiply or divide by 1,000 to change the units.'],
        why: why.join(' ') + (deep === fast ? ' ' + deep.name + ' cut fastest and also has the deepest gorge, but a slow river with more time can cut as deep.' : ' ' + deep.name + ' has the deepest gorge, but ' + fast.name + ' cut the fastest.'),
        meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    const D = r.step(500, 1500, 10), T = r.step(2, 9, 0.5), list = r.shuffle(h15Places).slice(0, 3).map(function (p) {
      const d = r.step.apply(null, p[1]), t = r.step.apply(null, p[3]);
      return { text: p[0].replace('{d}', d).replace('{t}', h15N(t)), v: d * p[2] / t, name: p[4] };
    }).concat([{ text: 'A gorge that a river cut ' + h15N(D) + ' m deep in ' + fx(T, 1) + ' million years', v: D / T / 1000, name: 'gorge' }]).sort(function (a, b) { return b.v - a.v; });
    if (list[0].v < 1.4 * list[1].v || list[0].v > 9) again();
    return mc(r, { prompt: 'Rock or soil was carried away from each of these places. Which one wore away fastest, on average?', right: list[0].text, wrong: list.slice(1).map(function (p) { return p.text; }),
      hints: ['A great distance may have taken a very long time. Look at distance and time together.', 'Turn every distance into millimeters and divide it by the number of years.'],
      why: 'In millimeters per year: ' + list.map(function (p) { return 'the ' + p.name + ' ' + tex(sg(p.v, 2)); }).join(', ') + '. The gorge is by far the deepest cut, but it took millions of years.', meta: { kind: kind } });
  };

  // [the scene, amounts as [lowest, highest, step], decimals of the amount, the question, the unit of the answer, true when the amount is carbon]
  const h15Carbon = [
    ['The trees on one hectare of old forest hold {x} tonnes of carbon.', [95, 240, 1], 0, 'If a fire turned all of it into carbon dioxide, how many tonnes of carbon dioxide would that make?', 'tonnes', true],
    ['The coal that a power plant burns in a year holds {x} million tonnes of carbon.', [0.8, 3.6, 0.1], 1, 'How many million tonnes of carbon dioxide does the plant give off?', 'million tonnes', true],
    ['The gasoline that a car burns in a year holds {x} kg of carbon.', [700, 1900, 10], 0, 'How many kilograms of carbon dioxide does the car give off?', 'kg', true],
    ['A city gives off {x} million tonnes of carbon dioxide in a year.', [4.5, 48, 0.1], 1, 'How many million tonnes of carbon does that gas hold?', 'million tonnes', false],
    ['A cement plant gives off {x} thousand tonnes of carbon dioxide in a year.', [350, 1450, 10], 0, 'How many thousand tonnes of carbon does that gas hold?', 'thousand tonnes', false],
    ['A quiet volcano gives off {x} tonnes of carbon dioxide in a day.', [400, 6000, 50], 0, 'How many tonnes of carbon does that gas hold?', 'tonnes', false]
  ];
  const h15Pairs = [['A steel company', 'A cement company', 'company'], ['An airline', 'A shipping line', 'business'], ['A port city', 'A mountain city', 'city'], ['An island nation', 'Its neighbor on the mainland', 'nation']];
  G['H15-10'] = function (r) {
    const kind = r.pick(['convert', 'share that stayed', 'rise in the air', 'budget', 'who emits more']);
    const rule = ' Use 44 tonnes of carbon dioxide for every 12 tonnes of carbon. ';
    if (kind === 'convert') {
      const s = r.pick(h15Carbon), x = r.step.apply(null, s[1]), y = s[5] ? x * 44 / 12 : x * 12 / 44, out = y >= 1000 ? h15M(10 * roundTo(y / 10, 0)) : sg(y, 3);
      return num({ prompt: s[0].replace('{x}', h15N(x, s[2])) + (s[4] === 'kg' ? ' Use 44 kg of carbon dioxide for every 12 kg of carbon. ' : rule) + s[3] + ' Answer to three significant figures.',
        answer: y, sf: 3, unit: s[4], hints: ['Which weighs more, some carbon or the carbon dioxide that it makes?', s[5] ? 'Every 12 parts of carbon make 44 parts of carbon dioxide.' : 'Only 12 parts in every 44 of carbon dioxide are carbon.'],
        why: tex(h15M(x, s[2]) + ' \\times \\dfrac{' + (s[5] ? '44}{12' : '12}{44') + '} = ' + out) + ' ' + s[4] + (s[5] ? '. The gas weighs more than the carbon did, because every carbon atom takes on two oxygen atoms from the air.' : '. The rest of the mass is oxygen.'),
        meta: { kind: kind, py: s[5] ? x + ' * (12 + 2 * 16) / 12' : x + ' - ' + x + ' * 32 / 44' } });
    }
    const E = r.step(36, 44, 0.1), p = r.step(1.6, 3.3, 0.1);          // billion tonnes of carbon dioxide emitted in a year, and the rise in ppm
    if (kind === 'share that stayed') {
      const how = r.pick(['gas', 'carbon', 'mixed']), C = roundTo(E * 12 / 44, 1), s = how === 'gas' ? 100 * 7.8 * p / E : how === 'carbon' ? 100 * 2.12 * p / C : 100 * 2.12 * 44 / 12 * p / E;
      if (s < 32 || s > 68) again();
      const start = 'Suppose that in one year people put ' + (how === 'carbon' ? fx(C, 1) + ' billion tonnes of carbon' : fx(E, 1) + ' billion tonnes of carbon dioxide') + ' into the air' + (how === 'carbon' ? ' as carbon dioxide' : '') + ', and the amount in the air goes up by ' + fx(p, 1) + ' ppm. ';
      const fact = how === 'gas' ? 'Each ppm of carbon dioxide in the air weighs 7.8 billion tonnes. ' : 'Each ppm of carbon dioxide in the air holds 2.12 billion tonnes of carbon' + (how === 'mixed' ? ', and 12 tonnes of carbon make 44 tonnes of carbon dioxide. ' : '. ');
      const up = how === 'gas' ? 7.8 * p : how === 'carbon' ? 2.12 * p : 2.12 * 44 / 12 * p, sum = how === 'gas' ? fx(p, 1) + ' \\times 7.8' : how === 'carbon' ? fx(p, 1) + ' \\times 2.12' : fx(p, 1) + ' \\times 2.12 \\times \\dfrac{44}{12}';
      return num({ prompt: start + fact + 'What percent of that year\'s emissions stayed in the air? Answer to the nearest whole percent.', answer: s, dp: 0, unit: '%',
        hints: ['First turn the rise in ppm into billions of tonnes.', how === 'mixed' ? 'Carbon must be compared with carbon, or carbon dioxide with carbon dioxide. Convert one of the two.' : 'Then divide what the air gained by what was emitted.'],
        why: 'The air gained ' + tex(sum + ' = ' + roundTo(up, 3)) + ' billion tonnes' + (how === 'mixed' ? ' of carbon dioxide' : '') + ', and ' + tex(roundTo(up, 3) + '/' + fx(how === 'carbon' ? C : E, 1) + ' = ' + fx(s, 0) + '\\%') + '. ' +
          (s > 55 ? 'That is more than usual: the land and the sea took up less than half.' : s < 42 ? 'That is less than usual: the land and the sea took up well over half.' : 'Plants, soils and the sea took up the rest. The measured average for 2016 to 2025 was about 48%.'),
        meta: { kind: kind, py: how === 'gas' ? '100 * ' + fx(p, 1) + ' / (' + fx(E, 1) + ' / 7.8)' : how === 'carbon' ? '100 * ' + fx(p, 1) + ' / (' + fx(C, 1) + ' / 2.12)' : '100 * ' + fx(p, 1) + ' * 2.12 / (' + fx(E, 1) + ' * 12 / 44)' } });
    }
    if (kind === 'rise in the air') {
      const e = r.step(14, 44, 0.5), s = r.int(40, 56), stay = roundTo(e * s / 100, 3), up = stay / 7.8;
      return num({ prompt: 'Suppose that in some year people put ' + fx(e, 1) + ' billion tonnes of carbon dioxide into the air and that ' + s + '% of it stays there. Each ppm of carbon dioxide in the air weighs 7.8 billion tonnes. By how many ppm does the amount in the air go up that year? Answer to two decimal places.',
        answer: up, dp: 2, unit: 'ppm', hints: ['How many billion tonnes stay in the air?', 'Divide that by the weight of one ppm.'],
        why: tex(fx(e, 1) + ' \\times ' + fx(s / 100, 2) + ' = ' + stay) + ' billion tonnes stay, and ' + tex(stay + '/7.8 = ' + fx(up, 2)) + ' ppm. ' + (e < 33 ? 'Emissions this low would be a large cut from those of 2025, and the amount in the air would still go up, only more slowly.' : 'While part of every year\'s emissions stays, the amount in the air goes on rising, even in a year when emissions fall a little.'),
        meta: { kind: kind, py: fx(e, 1) + ' / 7.8 - ' + fx(e, 1) + ' * ' + (100 - s) + ' / 780' } });
    }
    if (kind === 'budget') {
      const py = [], why = [], shares = [], rises = [1.6, 1.7, 1.8, 1.9, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3.1, 3.2];
      const rows = ['First', 'Second'].map(function (name) {
        // a rise that gives the same share, in whole percent, with the mass rounded or not, and a share unlike that of the other year
        const C = r.step(9.8, 12, 0.1), fit = rises.filter(function (x) {
          const s = 212 * x / C, s2 = 100 * roundTo(2.12 * x, 1) / C;
          return s > 32 && s < 66 && roundTo(s, 0) === roundTo(s2, 0) && Math.abs(s - Math.floor(s) - 0.5) > 0.1 && !shares.some(function (o) { return Math.abs(o - s) < 5; });
        });
        if (!fit.length) again();
        const q = r.pick(fit), up = 2.12 * q, s = 100 * up / C;
        shares.push(s); py.push('2.12 * ' + q, C + ' - 2.12 * ' + q, '100 / (' + C + ' / 2.12 / ' + q + ')');
        why.push(name + ' year: ' + tex('2.12 \\times ' + fx(q, 1) + ' = ' + fx(up, 1)) + ' stayed, ' + tex(fx(C, 1) + ' - ' + fx(up, 1) + ' = ' + fx(C - roundTo(up, 1), 1)) + ' was taken up, and ' + tex(fx(up, 1) + '/' + fx(C, 1) + ' = ' + fx(s, 0) + '\\%') + '.');
        return [name, fx(C, 1), fx(q, 1), { v: up, dp: 1 }, { v: C - up, dp: 1 }, { v: s, dp: 0, tol: 0.5 }];
      });
      return tb({ prompt: 'The table follows the carbon that people put into the air in two invented years. Each ppm of carbon dioxide in the air holds 2.12 billion tonnes of carbon. What does not stay in the air is taken up by the land and the sea. Fill in the blanks, with masses of carbon to one decimal place and shares to the nearest whole percent.',
        header: ['Year', 'Emitted (billion tonnes)', 'Rise in the air (ppm)', 'Stayed in the air (billion tonnes)', 'Taken up (billion tonnes)', 'Share that stayed (%)'], rows: rows,
        hints: ['The rise in ppm times 2.12 gives the carbon that stayed.', 'Whatever did not stay was taken up, and the share is what stayed divided by what was emitted.'],
        why: why.join(' ') + ' The share swings from year to year because the land takes up more carbon in some years than in others.', meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    // one report counts carbon and the other carbon dioxide; the wrong answers compare the printed numbers, convert the wrong way, or give the difference in carbon
    const w = r.pick(h15Pairs), c = r.step(2.2, 9.5, 0.1), a = c * 44 / 12, g = roundTo(a * r.pick([0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 1.2, 1.3, 1.4, 1.5]), 1), d = Math.abs(a - g), first = a > g;
    const low = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); }, the = function (s) { return s.replace(/^(An?|The) /, 'The '); };
    const line = function (who, x) { return the(who) + ', by about ' + fx(x, 1) + ' million tonnes of carbon dioxide'; };
    if (!spread([d, d * 12 / 44, g - c, g - c * 12 / 44], 0.12) || d * 12 / 44 < 0.3) again();
    return mc(r, { prompt: w[0] + ' reports that it gives off ' + fx(c, 1) + ' million tonnes of carbon a year. ' + w[1] + ' reports ' + fx(g, 1) + ' million tonnes of carbon dioxide a year.' + rule + 'Which ' + w[2] + ' gives off more carbon dioxide, and by how much?',
      right: line(first ? w[0] : w[1], d), wrong: [line(first ? w[0] : w[1], d * 12 / 44), line(w[1], g - c), line(w[1], g - c * 12 / 44)],
      hints: ['The two reports do not count the same thing.', 'Turn the carbon into carbon dioxide, which weighs more, and then subtract.'],
      why: 'The carbon in the first report makes ' + tex(fx(c, 1) + ' \\times 44/12 = ' + fx(a, 1)) + ' million tonnes of carbon dioxide, and the difference is ' + tex(first ? fx(a, 1) + ' - ' + fx(g, 1) + ' = ' + fx(d, 1) : fx(g, 1) + ' - ' + fx(a, 1) + ' = ' + fx(d, 1)) + '. Subtracting the two printed numbers would set carbon against carbon dioxide.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S1, mineralogy: Miller indices and the angles between faces, X-ray diffraction, mineral formulas from analyses
  // ---------------------------------------------------------------------------------------------------------------------
  const s1Name = function (f) { return '(' + f.map(function (x) { return x < 0 ? '\\bar{' + -x + '}' : String(x); }).join('') + ')'; };      // [2, 1, -3] is (21\bar{3})
  const s1Gcd = function (a, b) { return b ? s1Gcd(b, a % b) : a; };
  const s1Frac = function (n, d) { const g = s1Gcd(Math.abs(n), d); n /= g; d /= g; return d === 1 ? String(n) : (n < 0 ? '-' : '') + '\\tfrac{' + Math.abs(n) + '}{' + d + '}'; };
  const s1Dot = function (f, g) { return f[0] * g[0] + f[1] * g[1] + f[2] * g[2]; };
  const s1Phi = function (f, g) { return E().deg(Math.acos(Math.max(-1, Math.min(1, s1Dot(f, g) / Math.sqrt(s1Dot(f, f) * s1Dot(g, g)))))); };      // between two normals of a cubic crystal
  const s1Paren = function (x) { return x < 0 ? '(' + x + ')' : String(x); };
  // the sum in the cosine and the roots under it, as printed: 1 \times 2 + 1 \times 1 + 0 \times 1
  const s1Cos = function (f, g) { return '\\dfrac{' + [0, 1, 2].map(function (i) { return s1Paren(f[i]) + ' \\times ' + s1Paren(g[i]); }).join(' + ') + '}{\\sqrt{' + s1Dot(f, f) + '}\\,\\sqrt{' + s1Dot(g, g) + '}}'; };
  // orthorhombic minerals and their cell edges a, b, c in ångströms
  const s1Cells = [['Topaz', 4.65, 8.80, 8.39], ['Aragonite', 4.96, 7.97, 5.74], ['Olivine rich in magnesium', 4.76, 10.21, 5.98], ['Andalusite', 7.80, 7.90, 5.56]];
  const s1Low = [[1, 1, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [2, 1, 0], [1, 2, 0], [0, 2, 1], [0, 1, 2], [1, 0, 2], [2, 0, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [2, 2, 1], [2, 1, 2], [1, 2, 2], [3, 2, 1], [2, 1, 3], [1, 2, 3], [1, 3, 2], [3, 1, 2], [2, 3, 1], [1, 3, 0], [3, 1, 0], [2, 1, 4], [1, 2, 4]];
  // cubic minerals with forms that their crystals show
  const s1Forms = [['Garnet', [[1, 1, 0], [2, 1, 1], [3, 2, 1]]], ['Fluorite', [[1, 0, 0], [1, 1, 1], [1, 1, 0], [3, 1, 1], [2, 1, 0]]], ['Magnetite', [[1, 1, 1], [1, 1, 0], [3, 1, 1]]], ['Galena', [[1, 0, 0], [1, 1, 1], [1, 1, 0], [2, 2, 1]]]];
  // two faces that meet in an edge: [mineral, the shape, the faces]
  const s1Edges = [['garnet', 'a dodecahedron', [1, 1, 0], [1, 0, 1]], ['garnet', 'a trapezohedron', [2, 1, 1], [2, 1, -1]], ['garnet', 'a trapezohedron', [2, 1, 1], [1, 2, 1]], ['pyrite', 'a pyritohedron', [2, 1, 0], [2, -1, 0]], ['pyrite', 'a pyritohedron', [2, 1, 0], [1, 0, 2]],
    ['fluorite', 'a tetrahexahedron', [2, 1, 0], [2, 0, 1]], ['fluorite', 'a cube with beveled edges', [1, 0, 0], [3, 1, 0]], ['fluorite', 'a cube with beveled edges', [1, 0, 0], [2, 1, 0]], ['magnetite', 'an octahedron with its edges cut off', [1, 1, 1], [1, 1, 0]],
    ['an invented cubic mineral', 'a trapezohedron', [3, 1, 1], [3, 1, -1]], ['an invented cubic mineral', 'a trapezohedron', [3, 1, 1], [1, 3, 1]], ['an invented cubic mineral', 'a trisoctahedron', [2, 2, 1], [2, 1, 2]], ['an invented cubic mineral', 'a trisoctahedron', [2, 2, 1], [2, 2, -1]],
    ['an invented cubic mineral', 'a hexoctahedron', [3, 2, 1], [3, 1, 2]], ['an invented cubic mineral', 'a hexoctahedron', [3, 2, 1], [3, 2, -1]]];
  // faces beside (001): [the face, the face whose tilt is 90 degrees less this one, the face with the nearest tilt]
  const s1Tilts = [[[1, 1, 2], [1, 1, 1], [1, 2, 3]], [[1, 1, 3], [3, 3, 2], [0, 1, 2]], [[3, 3, 2], [1, 1, 3], [0, 2, 1]], [[2, 2, 1], [1, 1, 4], [0, 3, 1]], [[1, 1, 4], [2, 2, 1], [0, 1, 3]], [[0, 1, 3], [0, 3, 1], [1, 1, 4]], [[0, 3, 1], [0, 1, 3], [2, 2, 1]], [[0, 1, 2], [0, 2, 1], [1, 1, 3]], [[0, 2, 1], [0, 1, 2], [3, 3, 2]]];
  // turn both faces the same way by a symmetry of the cube: the angle between them stays as it is
  const s1Turn = function (r, f, g) { const o = r.shuffle([0, 1, 2]), s = [r.pick([1, 1, -1]), r.pick([1, 1, -1]), r.pick([1, 1, -1])], t = function (v) { return o.map(function (i, k) { return v[i] ? v[i] * s[k] : 0; }); }; return [t(f), t(g)]; };

  G['S1-02'] = function (r) {
    const kind = r.pick(['indices from cuts', 'where it cuts', 'angle of the normals', 'inside angle', 'which face']);
    const cubic = tex('\\cos\\phi = \\dfrac{h_1h_2 + k_1k_2 + l_1l_2}{\\sqrt{h_1^2 + k_1^2 + l_1^2}\\,\\sqrt{h_2^2 + k_2^2 + l_2^2}}'), abc = ['a', 'b', 'c'];
    if (kind === 'indices from cuts' || kind === 'where it cuts') {
      const q = r.pick(s1Cells), edge = q.slice(1), cell = q[0] + ' is orthorhombic, with the cell edges ' + tex('a = ' + fx(edge[0], 2)) + ' Å, ' + tex('b = ' + fx(edge[1], 2)) + ' Å and ' + tex('c = ' + fx(edge[2], 2)) + ' Å. ';
      if (kind === 'where it cuts') {
        const f = r.pick(s1Low), on = r.shuffle([0, 1, 2].filter(function (i) { return f[i]; })), i = on[0], j = on[1], x = r.step(4, 24, 0.1), n = x / edge[i], m = n * f[i] / f[j], z = m * edge[j];
        if (f[i] === f[j] || z < 2 || z > 45) again();
        return num({ prompt: cell + 'A crystal has the face ' + tex(s1Name(f)) + '. Move the face, parallel to itself, until it cuts the ' + tex(abc[i]) + ' axis at ' + fx(x, 1) + ' Å. Where does it cut the ' + tex(abc[j]) + ' axis? Answer in Å, to one decimal place.',
          answer: z, dp: 1, unit: 'Å', hints: ['The indices are the reciprocals of the cuts, counted in cell edges. Moving the face keeps the ratio of the cuts.', 'Count the given cut in edges of its own axis, change it by the ratio of the two indices, and turn it back into ångströms with the other edge.'],
          why: 'The cut on ' + tex(abc[i]) + ' is ' + tex(fx(x, 1) + '/' + fx(edge[i], 2) + ' = ' + sg(n, 4)) + ' cell edges. The cuts go with the reciprocals of the indices, so on ' + tex(abc[j]) + ' the face cuts ' + tex(sg(n, 4) + ' \\times ' + f[i] + '/' + f[j] + ' = ' + sg(m, 4)) + ' edges, which is ' + tex(sg(m, 4) + ' \\times ' + fx(edge[j], 2) + ' = ' + fx(z, 1)) + ' Å. ' + (f[j] > f[i] ? 'The larger index belongs to the axis that is cut after fewer edges.' : 'The smaller index belongs to the axis that is cut after more edges.'),
          meta: { kind: kind, py: x + ' * ' + f[i] + ' / ' + f[j] + ' * ' + edge[j] + ' / ' + edge[i] } });
      }
      const pickFace = function () { const f = r.pick(s1Low).slice(), on = [0, 1, 2].filter(function (i) { return f[i]; }); if (r.int(0, 4) < 2) f[r.pick(on)] *= -1; return f; };
      const F = [pickFace(), pickFace()], p = F.map(function (f) { const L = f.reduce(function (m, x) { return x ? m * Math.abs(x) / s1Gcd(m, Math.abs(x)) : m; }, 1); return r.pick(L % 2 ? [L, 2 * L] : [L / 2, L]); });      // the smallest number that clears the fractions
      const X = F.map(function (f, n) { return f.map(function (h, i) { return h ? roundTo(p[n] / h * edge[i], 2) : null; }); }), m0 = F.map(function (f) { return f.map(Math.abs).join(); });
      if (m0[0] === m0[1] || X[0].concat(X[1]).some(function (x) { return Math.abs(x) > 48; }) || p[0] === 1 && p[1] === 1) again();
      const cut = function (n) { return F[n].map(function (h, i) { return h ? tex(s1Frac(p[n], Math.abs(h)).replace(/^/, h < 0 ? '-' : '') + abc[i]) : null; }).filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
      return tb({ prompt: cell + 'Two faces of a crystal were extended until they cut the axes at the distances in the table. "Parallel" means that the face never cuts that axis, and a minus sign means the negative side. Fill in the Miller indices as whole numbers, with a minus sign where a bar belongs.',
        header: ['Face', 'Cuts a at (Å)', 'Cuts b at (Å)', 'Cuts c at (Å)', 'h', 'k', 'l'],
        rows: [0, 1].map(function (n) { return [String(n + 1)].concat(X[n].map(function (x) { return x === null ? 'parallel' : fx(x, 2).replace('-', '−'); }), F[n].map(function (h) { return { v: h, dp: 0, tol: 0.01 }; })); }),
        hints: ['Count each distance in edges of its own axis: divide it by ' + tex('a') + ', ' + tex('b') + ' or ' + tex('c') + '.', 'Take the reciprocals, with zero for an axis that is never cut, and multiply all three by the smallest number that clears the fractions.'],
        why: [0, 1].map(function (n) { return 'Face ' + (n + 1) + ' cuts at ' + cut(n) + '. The reciprocals are ' + F[n].map(function (h) { return tex(h ? s1Frac(h, p[n]) : '0'); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + (p[n] > 1 ? ', and ' + p[n] + ' times each gives ' : ', which gives ') + tex(s1Name(F[n])) + '.'; }).join(' ') + ' The indices are not the distances: the nearer the cut, the larger the index.',
        meta: { kind: kind, py: '[round(v * m) for f in (' + X.map(function (x) { return '(' + x.map(function (d, i) { return '(' + (d === null ? 'None' : d) + ', ' + edge[i] + ')'; }).join(', ') + ')'; }).join(', ') + ') for rs in [[(e / x if x else 0) for x, e in f]] for m in [next(n for n in range(1, 61) if all(abs(v * n - round(v * n)) < 0.03 for v in rs))] for v in rs]' } });
    }
    if (kind === 'angle of the normals') {
      const q = r.pick(s1Forms), f = r.pick(q[1]), g0 = r.pick(q[1]), t = s1Turn(r, g0, g0), g = t[0], phi = s1Phi(f, g);
      if (phi < 12 || phi > 88.5 || Math.abs(phi - 54.74) < 0.1 || Math.abs(phi - 30) < 0.1 || Math.abs(phi - 70.53) < 0.1) again();      // the lesson works these three
      return num({ prompt: q[0] + ' is cubic, and one of its crystals shows the faces ' + tex(s1Name(f)) + ' and ' + tex(s1Name(g)) + '. What angle do the normals of these two faces make with each other? Answer in degrees, to one decimal place.',
        answer: phi, dp: 1, unit: '°', hints: ['In a cubic crystal the normal of ' + tex('(hkl)') + ' points along ' + tex('[hkl]') + '. Take the dot product of the two directions.', cubic + '.'],
        why: tex('\\cos\\phi = ' + s1Cos(f, g) + ' = ' + fx(Math.cos(E().rad(phi)), 4)) + ', so ' + tex('\\phi = ' + fx(phi, 1) + '^\\circ') + '. Every crystal of ' + q[0].toLowerCase() + ', large or small, shows the same angle between these two faces.',
        meta: { kind: kind, py: 'math.degrees(math.atan2(math.sqrt(' + s1Dot(f, f) * s1Dot(g, g) + ' - ' + s1Dot(f, g) + ' ** 2), ' + s1Dot(f, g) + '))' } });
    }
    if (kind === 'inside angle') {
      const q = r.pick(s1Edges), t = s1Turn(r, q[2], q[3]), f = t[0], g = t[1], phi = s1Phi(f, g);
      return num({ prompt: 'A crystal of ' + q[0] + ' has the shape of ' + q[1] + '. The faces ' + tex(s1Name(f)) + ' and ' + tex(s1Name(g)) + ' meet in an edge, and the crystal is cubic. A contact goniometer laid across that edge reads the inside angle, through the crystal. What should it read? Answer in degrees, to one decimal place.',
        answer: 180 - phi, dp: 1, unit: '°', hints: ['Find the angle between the normals first. Is that the angle that the goniometer reads?', cubic + ', and the two angles add up to 180°.'],
        why: tex('\\cos\\phi = ' + s1Cos(f, g) + ' = ' + fx(Math.cos(E().rad(phi)), 4)) + ', so the normals make an angle of ' + fx(phi, 1) + '° and the goniometer reads ' + tex('180^\\circ - ' + fx(phi, 1) + '^\\circ = ' + fx(180 - phi, 1) + '^\\circ') + '. The flatter the edge, the closer the reading comes to 180°.',
        meta: { kind: kind, py: '180 - math.degrees(math.acos((' + [0, 1, 2].map(function (i) { return s1Paren(f[i]) + ' * ' + s1Paren(g[i]); }).join(' + ') + ') / math.sqrt(' + s1Dot(f, f) + ' * ' + s1Dot(g, g) + ')))' } });
    }
    // one bar in every name: on the first or the second index, or, for a face at the bottom of the crystal, on the third
    const q = r.pick(s1Tilts), bar = function (f) { const v = r.int(0, 1) ? [f[1], f[0], f[2]] : f.slice(), k = v[0] && v[1] ? r.int(0, 1) : v[0] ? 0 : 1; v[k] = -v[k]; return v; };
    const face = bar(q[0]), low = [Math.abs(face[0]), Math.abs(face[1]), -face[2]], comp = bar(q[1]), near = bar(q[2]), top = [0, 0, 1], phi = s1Phi(face, top), read = roundTo(180 - phi, 1);
    return mc(r, { prompt: 'A crystal of an invented cubic mineral has a flat top, the face ' + tex('(001)') + '. A goniometer laid across the edge between the top and a slanting face reads an inside angle of ' + fx(read, 1) + '°, good to 0.3°. Which face is the slanting one?',
      right: tex(s1Name(face)), wrong: [low, comp, near].map(function (f) { return tex(s1Name(f)); }),
      hints: ['The goniometer does not read the angle between the normals. How are the two related?', 'In a cubic crystal the normal of ' + tex('(hkl)') + ' makes an angle with that of ' + tex('(001)') + ' whose cosine is ' + tex('l/\\sqrt{h^2 + k^2 + l^2}') + '.'],
      why: 'The normals make an angle of ' + tex('180^\\circ - ' + fx(read, 1) + '^\\circ = ' + fx(180 - read, 1) + '^\\circ') + '. For ' + tex(s1Name(face)) + ' the cosine is ' + tex(face[2] + '/\\sqrt{' + s1Dot(face, face) + '} = ' + fx(Math.cos(E().rad(phi)), 4)) + ', which is ' + fx(phi, 1) + '°. The normal of ' + tex(s1Name(low)) + ' does stand ' + fx(s1Phi(low, top), 1) + '° from that of the top, but that face is at the bottom of the crystal. The normals of ' + tex(s1Name(comp)) + ' and ' + tex(s1Name(near)) + ' stand ' + fx(s1Phi(comp, top), 1) + '° and ' + fx(s1Phi(near, top), 1) + '° from it, and the instrument is good enough to rule both out.',
      meta: { kind: kind } });
  };

  const s1Lam = 1.5406, s1Copper = 'the copper line, 1.5406 Å';
  // powders: [what gives the peak, the spacing in ångströms from, to, what the spacing says]
  const s1Powders = [['Clay from an invented salt marsh gives its first strong peak', 12.4, 15.4, 'Smectite, a clay that swells, has layers this far apart, and the distance grows with the water between them.'],
    ['Powder from an invented black shale gives its first strong peak', 9.92, 10.18, 'The layers of mica and of its fine-grained relative illite lie about 10 Å apart.'],
    ['Powder from an invented green schist gives its first strong peak', 14.02, 14.36, 'The layers of chlorite repeat after about 14 Å.'],
    ['A white vein in an invented limestone gives its strongest peak', 2.985, 3.034, 'The strongest reflection of pure calcite has 3.04 Å. Magnesium, a smaller ion, draws the sheets closer together.'],
    ['Olivine from an invented lava gives the peak of its planes ' + '$(130)$', 2.77, 2.829, 'This spacing grows from 2.77 Å in olivine without iron to 2.83 Å in olivine without magnesium.'],
    ['Brown sphalerite from an invented mine gives its strongest peak', 3.122, 3.141, 'Pure zinc sulfide has 3.12 Å here, and iron in place of zinc widens the crystal a little.']];
  // cubic minerals whose cell changes with their composition: [what, the edge from, to, the planes, what the edge says]
  const s1Series = [['Red garnet from an invented schist was ground to powder', 11.47, 11.6, [4, 2, 0], 'Garnets run from 11.46 Å with magnesium to 12.05 Å with calcium and iron, so the cell alone narrows down the composition.'],
    ['Green garnet from an invented marble was ground to powder', 11.85, 12.03, [4, 2, 0], 'Garnets run from 11.46 Å with magnesium to 12.05 Å with calcium and iron, so the cell alone narrows down the composition.'],
    ['Black grains from an invented beach were ground to powder', 8.11, 8.36, [3, 1, 1], 'Spinel has 8.08 Å and magnetite 8.40 Å, and mixtures of the two lie between.'],
    ['A brown oxide of magnesium and iron was made in a furnace and ground to powder', 4.22, 4.3, [2, 0, 0], 'Pure MgO has 4.21 Å. Iron ions are larger than magnesium ions and widen the cell.'],
    ['A gray mineral of lead, sulfur and selenium from an invented vein was ground to powder', 5.95, 6.11, [2, 2, 0], 'Pure galena has 5.94 Å. Selenium ions are larger than sulfur ions and widen the cell.']];
  // cubic minerals with one composition: [name, edge, planes that give clear peaks]
  const s1Cubic = [['Sylvite', 6.29, [[2, 0, 0], [2, 2, 0], [4, 2, 0], [4, 2, 2]]], ['Pyrite', 5.42, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1]]], ['Sphalerite', 5.41, [[1, 1, 1], [2, 2, 0], [3, 1, 1], [3, 3, 1]]], ['Gold', 4.08, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1]]], ['Copper', 3.61, [[1, 1, 1], [2, 0, 0], [2, 2, 0]]],
    ['Diamond', 3.57, [[1, 1, 1], [2, 2, 0], [3, 1, 1]]], ['Uraninite', 5.47, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1], [3, 3, 1]]], ['Spinel', 8.08, [[2, 2, 0], [3, 1, 1], [4, 0, 0]]], ['Cuprite', 4.27, [[1, 1, 1], [2, 0, 0], [2, 2, 0]]], ['Grossular garnet', 11.85, [[4, 0, 0], [4, 2, 0], [4, 2, 2]]]];
  // the planes that go with N = h² + k² + l², for the sums that three squares can make
  const s1Planes = { 1: [1, 0, 0], 2: [1, 1, 0], 3: [1, 1, 1], 4: [2, 0, 0], 5: [2, 1, 0], 6: [2, 1, 1], 8: [2, 2, 0], 9: [3, 0, 0], 10: [3, 1, 0], 11: [3, 1, 1], 12: [2, 2, 2], 13: [3, 2, 0], 14: [3, 2, 1], 16: [4, 0, 0], 17: [4, 1, 0], 18: [4, 1, 1], 19: [3, 3, 1], 20: [4, 2, 0], 21: [4, 2, 1], 22: [3, 3, 2], 24: [4, 2, 2], 25: [4, 3, 0], 26: [5, 1, 0], 27: [5, 1, 1], 29: [5, 2, 0], 30: [5, 2, 1], 32: [4, 4, 0], 33: [5, 2, 2], 34: [5, 3, 0], 35: [5, 3, 1], 36: [6, 0, 0], 37: [6, 1, 0], 38: [6, 1, 1], 40: [6, 2, 0],
    41: [6, 2, 1], 42: [5, 4, 1], 43: [5, 3, 3], 44: [6, 2, 2], 45: [6, 3, 0], 46: [6, 3, 1], 48: [4, 4, 4], 49: [6, 3, 2], 50: [5, 4, 3], 51: [5, 5, 1], 52: [6, 4, 0], 53: [6, 4, 1], 54: [6, 3, 3], 56: [6, 4, 2], 57: [5, 4, 4], 58: [7, 3, 0], 59: [5, 5, 3], 61: [6, 4, 3], 62: [6, 5, 1], 64: [8, 0, 0], 65: [6, 5, 2], 66: [5, 5, 4], 67: [7, 3, 3], 68: [6, 4, 4], 69: [7, 4, 2] };
  const s1Two = function (d) { const s = s1Lam / (2 * d); return s < 0.999 ? 2 * E().deg(Math.asin(s)) : null; };       // the chart angle of a spacing
  const s1D = function (two) { return s1Lam / (2 * Math.sin(E().rad(two / 2))); };                                       // the spacing of a chart angle

  G['S1-04'] = function (r) {
    const kind = r.pick(['spacing', 'cell edge', 'where the peak stands', 'whole numbers', 'which planes']);
    if (kind === 'spacing') {
      const q = r.pick(s1Powders), two = roundTo(s1Two(q[1] + (q[2] - q[1]) * r.rand()), 2), d = s1D(two);
      return num({ prompt: q[0] + ' at ' + tex('2\\theta = ' + fx(two, 2) + '^\\circ') + ' with ' + s1Copper + '. How far apart are the sheets of atoms that made the peak? Take ' + tex('n = 1') + ' and answer in Å, to two decimal places.',
        answer: d, dp: 2, unit: 'Å', hints: ["The chart shows the angle between the beam and the detector. Which angle does Bragg's law use?", tex('d = \\dfrac{\\lambda}{2\\sin\\theta}') + ', with half of the chart angle.'],
        why: tex('\\theta = ' + fx(two, 2) + '^\\circ/2 = ' + fx(two / 2, 3) + '^\\circ') + ' and ' + tex('d = \\dfrac{1.5406}{2 \\times ' + fx(Math.sin(E().rad(two / 2)), 5) + '} = ' + fx(d, 2)) + ' Å. ' + q[3],
        meta: { kind: kind, py: '1.5406 / math.sqrt(2 * (1 - math.cos(math.radians(' + two + '))))' } });
    }
    if (kind === 'cell edge') {
      const q = r.pick(s1Series), N = s1Dot(q[3], q[3]), two = roundTo(s1Two((q[1] + (q[2] - q[1]) * r.rand()) / Math.sqrt(N)), 2), d = s1D(two), a = d * Math.sqrt(N);
      return num({ prompt: q[0] + '. Its crystals are cubic, and with ' + s1Copper + ', its planes ' + tex(s1Name(q[3])) + ' give a peak at ' + tex('2\\theta = ' + fx(two, 2) + '^\\circ') + '. How long is the edge of the cell? Take ' + tex('n = 1') + ' and answer in Å, to two decimal places.',
        answer: a, dp: 2, unit: 'Å', hints: ['First find the spacing of these planes from half of the chart angle.', 'In a cubic crystal ' + tex('a = d\\sqrt{h^2 + k^2 + l^2}') + '.'],
        why: tex('d = \\dfrac{1.5406}{2\\sin ' + fx(two / 2, 3) + '^\\circ} = ' + fx(d, 4)) + ' Å, and ' + tex('a = ' + fx(d, 4) + ' \\times \\sqrt{' + N + '} = ' + fx(a, 2)) + ' Å. ' + q[4],
        meta: { kind: kind, py: 'math.sqrt(1.5406 ** 2 * ' + N + ' / (2 * (1 - math.cos(math.radians(' + two + ')))))' } });
    }
    if (kind === 'where the peak stands') {
      const q = r.pick(s1Cubic), f = r.pick(q[2]), N = s1Dot(f, f), d = q[1] / Math.sqrt(N), two = s1Two(d);
      return num({ prompt: q[0] + ' is cubic, and the edge of its cell is ' + fx(q[1], 2) + ' Å. At what chart angle ' + tex('2\\theta') + ' does the peak of its planes ' + tex(s1Name(f)) + ' stand with ' + s1Copper + '? Take ' + tex('n = 1') + ' and answer in degrees, to one decimal place.',
        answer: two, dp: 1, unit: '°', hints: ['How far apart are these planes? In a cubic crystal ' + tex('d = \\dfrac{a}{\\sqrt{h^2 + k^2 + l^2}}') + '.', 'Solve ' + tex('n\\lambda = 2d\\sin\\theta') + ' for the angle. The chart shows twice that angle.'],
        why: tex('d = ' + fx(q[1], 2) + '/\\sqrt{' + N + '} = ' + fx(d, 4)) + ' Å and ' + tex('\\sin\\theta = \\dfrac{1.5406}{2 \\times ' + fx(d, 4) + '} = ' + fx(s1Lam / 2 / d, 4)) + ', so ' + tex('\\theta = ' + fx(two / 2, 2) + '^\\circ') + ' and ' + tex('2\\theta = ' + fx(two, 1) + '^\\circ') + '. ' + (N < 9 ? 'Planes with small indices lie far apart and give peaks at low angles.' : 'Planes with larger indices lie closer together and give peaks at higher angles.'),
        meta: { kind: kind, py: 'math.degrees(math.acos(1 - 2 * ' + N + ' * (1.5406 / (2 * ' + q[1] + ')) ** 2))' } });
    }
    if (kind === 'whole numbers') {
      const L = r.pick([[3, [4, 8, 11, 12, 16, 19, 20], 'All of them belong to the list 3, 4, 8, 11, 12, 16, 19, 20 of a lattice with points in the middle of every face.'], [2, [4, 6, 8, 10, 12, 14], 'All of them are even, as in a lattice with a point in the middle of the cell.'], [1, [2, 3, 4, 5, 6, 8, 9], 'Odd and even numbers both appear, one after another, as in a lattice with points at the corners only.']]);
      const from = r.int(0, L[1].length - 4), Ns = [L[0]].concat(L[1].slice(from, from + 4)), a = r.step(L[0] === 1 ? 3.4 : 4.2, L[0] === 1 ? 6.2 : 8.6, 0.01), two = Ns.map(function (N) { const t = s1Two(a / Math.sqrt(N)); return t === null || t > 118 ? again() : roundTo(t, 2); });
      const s2 = two.map(function (t) { return Math.pow(Math.sin(E().rad(t / 2)), 2); }), unit = s2[0] / Ns[0];
      return tb({ prompt: 'An invented cubic mineral was run in a diffractometer with a single wavelength. Five of its peaks are in the table, and the first comes from the planes ' + tex(s1Name(s1Planes[L[0]])) + '. For the others fill in ' + tex('N = h^2 + k^2 + l^2') + ', a whole number.',
        header: ['Peak', '2θ (degrees)', 'N'],
        rows: two.map(function (t, i) { return [String(i + 1), fx(t, 2), i ? { v: Ns[i], dp: 0, tol: 0.1 } : String(Ns[0])]; }),
        hints: ['In a cubic crystal ' + tex('\\sin^2\\theta') + ' grows in step with ' + tex('N') + ', because the wavelength and the cell are the same for every peak.', 'Halve each angle, square its sine and divide by the value for the first peak. Then multiply by the ' + tex('N') + ' of the first peak.'],
        why: 'For the first peak ' + tex('\\sin^2\\theta = ' + fx(s2[0], 5)) + (Ns[0] > 1 ? ', which is ' + tex(fx(s2[0], 5) + '/' + Ns[0] + ' = ' + fx(unit, 5)) + ' for each unit of ' + tex('N') : '') + '. The others are ' + s2.slice(1).map(function (x) { return fx(x, 4); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and dividing by ' + fx(unit, 5) + ' gives ' + s2.slice(1).map(function (x) { return fx(x / unit, 2); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. ' + L[2],
        meta: { kind: kind, py: '[' + two.slice(1).map(function (t) { return 'round(' + Ns[0] + ' * (1 - math.cos(math.radians(' + t + '))) / (1 - math.cos(math.radians(' + two[0] + '))))'; }).join(', ') + ']' } });
    }
    const q = r.pick(s1Cubic), f = r.pick(q[2]), N = s1Dot(f, f), two = roundTo(s1Two(q[1] / Math.sqrt(N)), 1), d = s1D(two), found = Math.pow(q[1] / d, 2);
    // the mistakes: the whole chart angle in the sine, a/d taken for its square, the 2 left out of Bragg's law
    const slips = [4 * Math.pow(q[1] * Math.sin(E().rad(two)) / s1Lam, 2), q[1] / d, found / 4], planes = slips.map(function (x) { let best = 1; Object.keys(s1Planes).forEach(function (k) { if (Math.abs(k - x) < Math.abs(best - x)) best = +k; }); return best; });
    if (Math.abs(found - N) > 0.12 || slips[0] > 69 || new Set(planes.concat([N])).size < 4) again();
    return mc(r, { prompt: q[0] + ' is cubic, and the edge of its cell is ' + fx(q[1], 2) + ' Å. With ' + s1Copper + ', one of its peaks stands at ' + tex('2\\theta = ' + fx(two, 1) + '^\\circ') + '. Which planes made the peak? Take ' + tex('n = 1') + '.',
      right: tex(s1Name(f)), wrong: planes.map(function (n) { return tex(s1Name(s1Planes[n])); }),
      hints: ['Find the spacing of the planes first. How does it compare with the edge of the cell?', 'In a cubic crystal ' + tex('(a/d)^2 = h^2 + k^2 + l^2') + '.'],
      why: tex('d = \\dfrac{1.5406}{2\\sin ' + fx(two / 2, 2) + '^\\circ} = ' + fx(d, 3)) + ' Å and ' + tex('(a/d)^2 = (' + fx(q[1], 2) + '/' + fx(d, 3) + ')^2 = ' + fx(found, 1)) + ', which is ' + tex(f.map(function (x) { return x + '^2'; }).join(' + ')) + '. The sum comes out near ' + fx(slips[0], 0) + ' with the whole chart angle in the sine, near ' + fx(slips[1], 0) + ' when ' + tex('a/d') + ' is not squared, and near ' + fx(slips[2], slips[2] < 1 ? 1 : 0) + " without the 2 in Bragg's law.",
      meta: { kind: kind } });
  };

  // molar masses in g/mol as the prompts print them, then the cations and the oxygens in one unit of the oxide
  const s1Ox = { Si: ['SiO₂', 60.08, 1, 2, 'SiO_2'], Al: ['Al₂O₃', 101.96, 2, 3, 'Al_2O_3'], Fe: ['FeO', 71.84, 1, 1, 'FeO'], Mg: ['MgO', 40.30, 1, 1, 'MgO'], Ca: ['CaO', 56.08, 1, 1, 'CaO'], Na: ['Na₂O', 61.98, 2, 1, 'Na_2O'], K: ['K₂O', 94.20, 2, 1, 'K_2O'] };
  const s1Tex = function (c) { return tex('\\mathrm{' + s1Ox[c][4] + '}'); };
  // an analysis in percent by mass, two decimals, from the atoms in a formula; the total is that of a real analysis
  const s1Analysis = function (r, atoms) {
    const keys = Object.keys(atoms), mass = keys.map(function (c) { return atoms[c] / s1Ox[c][2] * s1Ox[c][1]; }), sum = mass.reduce(function (a, b) { return a + b; }, 0), total = r.step(98.9, 100.6, 0.1), out = {};
    keys.forEach(function (c, i) { out[c] = roundTo(mass[i] / sum * total, 2); });
    return out;
  };
  // back from the printed percents to atoms on n oxygens
  const s1Atoms = function (wt, n) {
    const keys = Object.keys(wt), o = keys.map(function (c) { return wt[c] / s1Ox[c][1] * s1Ox[c][3]; }), sum = o.reduce(function (a, b) { return a + b; }, 0), out = {};
    keys.forEach(function (c) { out[c] = wt[c] / s1Ox[c][1] * s1Ox[c][2] * n / sum; });
    return { atoms: out, oxygens: o, sum: sum, factor: n / sum };
  };
  const s1PyAtoms = function (wt, n, c) { return n + ' * ' + s1Ox[c][2] + ' * ' + wt[c] + ' / ' + s1Ox[c][1] + ' / (' + Object.keys(wt).map(function (k) { return s1Ox[k][3] + ' * ' + wt[k] + ' / ' + s1Ox[k][1]; }).join(' + ') + ')'; };
  const s1And = function (list) { return list.join(', ').replace(/, ([^,]*)$/, ' and $1'); };
  // minerals for the worksheet: [name, oxygens, sites for cations, atoms]
  const s1Minerals = [['An olivine from an invented basalt', 'olivine', 4, 3, function (r) { const x = r.step(0.56, 0.92, 0.01); return { Si: 1, Fe: 2 * (1 - x), Mg: 2 * x }; }],
    ['A pyroxene from an invented gabbro', 'a pyroxene', 6, 4, function (r) { const x = r.step(0.55, 0.94, 0.01); return { Si: 2, Fe: 1 - x, Mg: x, Ca: 1 }; }],
    ['A plagioclase from an invented granite', 'a feldspar', 8, 5, function (r) { const x = r.step(0.14, 0.86, 0.01); return { Si: 3 - x, Al: 1 + x, Ca: x, Na: 1 - x }; }],
    ['A garnet from an invented gneiss', 'a garnet', 12, 8, function (r) { const u = r.step(0.5, 0.74, 0.01), v = r.step(0.08, 0.2, 0.01); return { Si: 3, Al: 2, Fe: 3 * u, Mg: 3 * (1 - u - v), Ca: 3 * v }; }]];

  G['S1-08'] = function (r) {
    const kind = r.pick(['recalculation', 'Fo or An', 'aluminum in the chains', 'percent from a formula', 'which formula']);
    if (kind === 'recalculation') {
      const q = r.pick(s1Minerals), wt = s1Analysis(r, q[4](r)), z = s1Atoms(wt, q[2]), keys = Object.keys(wt), all = keys.reduce(function (s, c) { return s + z.atoms[c]; }, 0);
      return tb({ prompt: q[0] + ' was analyzed with a microprobe. Recalculate the analysis on ' + q[2] + ' oxygens. Fill in the number of cations in the formula, to two decimal places.',
        header: ['Oxide', 'Percent by mass', 'Molar mass (g/mol)', 'Cations on ' + q[2] + ' oxygens'],
        rows: keys.map(function (c) { return [s1Ox[c][0], fx(wt[c], 2), fx(s1Ox[c][1], 2), { v: z.atoms[c], dp: 2, tol: fair(z.atoms[c], 2) }]; }),
        hints: ['Count atoms and not grams. Percent over molar mass gives the moles of each oxide in 100 g; how many moles of oxygen come with them?', 'The factor is ' + q[2] + ' over the sum of the oxygens. The cations are the moles of the oxide, times the cations in it' + (wt.Al ? ' (2 for alumina' + (wt.Na ? ' and soda' : '') + ')' : '') + ', times the factor.'],
        why: 'The oxygens in 100 g are ' + tex(z.oxygens.map(function (x) { return fx(x, 4); }).join(' + ') + ' = ' + fx(z.sum, 4)) + ' mol, so the factor is ' + tex(q[2] + '/' + fx(z.sum, 4) + ' = ' + fx(z.factor, 4)) + '. That gives ' + s1And(keys.map(function (c) { return c + ' ' + fx(z.atoms[c], 2); })) + '. The cations add up to ' + fx(all, 2) + ', and ' + q[1] + ' on ' + q[2] + ' oxygens has room for ' + q[3] + ', so the formula passes.',
        meta: { kind: kind, py: '[' + keys.map(function (c) { return s1PyAtoms(wt, q[2], c); }).join(', ') + ']' } });
    }
    if (kind === 'Fo or An') {
      if (r.int(0, 1)) {
        const x = r.step(0.42, 0.93, 0.01), wt = s1Analysis(r, { Si: 1, Fe: 2 * (1 - x), Mg: 2 * x }), a = wt.Mg / 40.30, b = wt.Fe / 71.84, Fo = 100 * a / (a + b);
        return num({ prompt: 'An olivine from ' + r.pick(['an invented lava flow', 'an invented dike', 'an invented meteorite']) + ' contains ' + fx(wt.Mg, 2) + '% MgO and ' + fx(wt.Fe, 2) + '% FeO by mass. The molar masses are 40.30 g/mol for MgO and 71.84 g/mol for FeO. What is its Fo number, ' + tex('100\\,\\mathrm{Mg}/(\\mathrm{Mg} + \\mathrm{Fe})') + ', counted in atoms? Answer to the nearest whole number.',
          answer: Fo, dp: 0, unit: '', hints: ['An iron atom weighs more than twice as much as a magnesium atom, so percents by mass do not count atoms.', 'Divide each percent by its molar mass. Each of these oxides holds one metal atom.'],
          why: tex(fx(wt.Mg, 2) + '/40.30 = ' + fx(a, 4)) + ' mol of Mg and ' + tex(fx(wt.Fe, 2) + '/71.84 = ' + fx(b, 4)) + ' mol of Fe in 100 g, so ' + tex('\\mathrm{Fo} = \\dfrac{100 \\times ' + fx(a, 4) + '}{' + fx(a, 4) + ' + ' + fx(b, 4) + '} = ' + fx(Fo, 0)) + '. The percents by mass alone would have given ' + fx(100 * wt.Mg / (wt.Mg + wt.Fe), 0) + '.',
          meta: { kind: kind, py: '100 / (1 + ' + wt.Fe + ' * 40.30 / (71.84 * ' + wt.Mg + '))' } });
      }
      const k = r.step(0.01, 0.04, 0.01), x = r.step(0.12, 0.86, 0.01), wt = s1Analysis(r, { Si: 3 - x, Al: 1 + x, Ca: x, Na: 1 - x - k, K: k }), a = wt.Ca / 56.08, b = 2 * wt.Na / 61.98, c = 2 * wt.K / 94.20, An = 100 * a / (a + b + c), slip = 100 * a / (a + b / 2 + c / 2);
      return num({ prompt: 'A plagioclase from ' + r.pick(['an invented andesite', 'an invented gneiss', 'an invented granite']) + ' contains ' + fx(wt.Ca, 2) + '% CaO, ' + fx(wt.Na, 2) + '% ' + s1Tex('Na') + ' and ' + fx(wt.K, 2) + '% ' + s1Tex('K') + ' by mass. The molar masses are 56.08, 61.98 and 94.20 g/mol. What is its An number, ' + tex('100\\,\\mathrm{Ca}/(\\mathrm{Ca} + \\mathrm{Na} + \\mathrm{K})') + ', counted in atoms? Answer to the nearest whole number.',
        answer: An, dp: 0, unit: '', hints: ['Turn each percent into moles of the oxide first. How many metal atoms does one unit of each oxide hold?', 'One ' + s1Tex('Na') + ' or ' + s1Tex('K') + ' holds two metal atoms, and one CaO holds one.'],
        why: 'In 100 g there are ' + tex(fx(wt.Ca, 2) + '/56.08 = ' + fx(a, 4)) + ' mol of Ca, ' + tex('2 \\times ' + fx(wt.Na, 2) + '/61.98 = ' + fx(b, 4)) + ' mol of Na and ' + tex('2 \\times ' + fx(wt.K, 2) + '/94.20 = ' + fx(c, 4)) + ' mol of K. So ' + tex('\\mathrm{An} = \\dfrac{100 \\times ' + fx(a, 4) + '}{' + fx(a + b + c, 4) + '} = ' + fx(An, 0)) + '. Without the 2 for sodium and potassium it would come out as ' + fx(slip, 0) + '.',
        meta: { kind: kind, py: '100 / (1 + (2 * ' + wt.Na + ' / 61.98 + 2 * ' + wt.K + ' / 94.20) / (' + wt.Ca + ' / 56.08))' } });
    }
    if (kind === 'aluminum in the chains') {
      const deep = r.int(0, 1) === 1, y = deep ? r.step(0.05, 0.13, 0.005) : r.step(0.12, 0.24, 0.005), m = deep ? r.step(0.08, 0.12, 0.01) : r.step(0.16, 0.38, 0.01), wt = s1Analysis(r, { Si: 2 - y, Al: 2 * y, Fe: (2 - y) * m, Mg: (2 - y) * (1 - m) }), z = s1Atoms(wt, 6), t = 2 - z.atoms.Si;
      return num({ prompt: 'A pyroxene from ' + (deep ? 'an invented block of mantle rock' : 'an invented granulite, a rock from the deep crust,') + ' contains ' + fx(wt.Si, 2) + '% ' + s1Tex('Si') + ', ' + fx(wt.Al, 2) + '% ' + s1Tex('Al') + ', ' + fx(wt.Fe, 2) + '% FeO and ' + fx(wt.Mg, 2) + '% MgO by mass. The molar masses are 60.08, 101.96, 71.84 and 40.30 g/mol. On 6 oxygens a pyroxene has 2 tetrahedral sites, and aluminum fills those that silicon leaves empty. How many tetrahedral aluminum atoms are there on 6 oxygens? Answer to two decimal places.',
        answer: t, dp: 2, tol: 0.01, unit: '', hints: ['Find the silicon on 6 oxygens first. For that you need the moles of oxygen that all four oxides bring along.', 'The factor is 6 over the sum of the oxygens. Tetrahedral aluminum is 2 less the silicon.'],
        why: 'The oxygens in 100 g are ' + tex(z.oxygens.map(function (x) { return fx(x, 4); }).join(' + ') + ' = ' + fx(z.sum, 4)) + ' mol, and the factor is ' + tex('6/' + fx(z.sum, 4) + ' = ' + fx(z.factor, 4)) + '. Silicon is ' + tex(fx(wt.Si, 2) + '/60.08 \\times ' + fx(z.factor, 4) + ' = ' + fx(z.atoms.Si, 3)) + ', which leaves ' + tex('2 - ' + fx(z.atoms.Si, 3) + ' = ' + fx(t, 2)) + ' for aluminum. The formula holds ' + fx(z.atoms.Al, 2) + ' aluminum in all, so the rest sits beside magnesium and iron.',
        meta: { kind: kind, py: '2 - ' + s1PyAtoms(wt, 6, 'Si') } });
    }
    if (kind === 'percent from a formula') {
      const scene = r.int(0, 2);
      if (scene < 2) {
        const ol = scene === 0, n = ol ? 1 : 2, x = 2 * r.step(0.52, 0.93, 0.01), iron = r.int(0, 1) === 1, w = [x * 40.30, (2 - x) * 71.84, n * 60.08], all = w[0] + w[1] + w[2], v = 100 * w[iron ? 1 : 0] / all, share = 100 * (iron ? 2 - x : x) / 2;
        return num({ prompt: (ol ? 'An olivine' : 'A pyroxene') + ' has the formula ' + tex('(\\mathrm{Mg}_{' + fx(x, 2) + '}\\mathrm{Fe}_{' + fx(2 - x, 2) + '})' + (ol ? '\\mathrm{SiO_4}' : '\\mathrm{Si_2O_6}')) + '. The molar masses are 40.30 g/mol for MgO, 71.84 g/mol for FeO and 60.08 g/mol for ' + s1Tex('Si') + '. What percentage by mass of ' + (iron ? 'FeO' : 'MgO') + ' should an analysis show? Answer to one decimal place.',
          answer: v, dp: 1, unit: '%', hints: ['Write the formula as a sum of oxides. How many units of each does it hold?', 'Multiply each number by its molar mass. The percentage is the mass of the one oxide over the mass of all.'],
          why: 'One formula unit weighs ' + tex(fx(x, 2) + ' \\times 40.30 + ' + fx(2 - x, 2) + ' \\times 71.84 + ' + (ol ? '' : '2 \\times ') + '60.08 = ' + fx(all, 2)) + ' g/mol, and ' + tex('100 \\times ' + fx(iron ? w[1] : w[0], 2) + '/' + fx(all, 2) + ' = ' + fx(v, 1)) + '% of that is ' + (iron ? 'FeO' : 'MgO') + '. ' + (iron ? 'Iron fills ' + fx(share, 0) + '% of the sites that it shares with magnesium, but FeO makes up ' + fx(100 * w[1] / (w[0] + w[1]), 0) + '% of the mass of the two oxides.' : 'Run backward like this, the recalculation is a good way to check a formula.'),
          meta: { kind: kind, py: '100 * ' + (iron ? '(2 - ' + fx(x, 2) + ') * 71.84' : fx(x, 2) + ' * 40.30') + ' / (' + fx(x, 2) + ' * 40.30 + (2 - ' + fx(x, 2) + ') * 71.84 + ' + n + ' * 60.08)' } });
      }
      const x = r.step(0.15, 0.85, 0.01), soda = r.int(0, 1) === 1, w = { Na: (1 - x) / 2 * 61.98, Ca: x * 56.08, Al: (1 + x) / 2 * 101.96, Si: (3 - x) * 60.08 }, all = w.Na + w.Ca + w.Al + w.Si, v = 100 * (soda ? w.Na : w.Ca) / all;
      return num({ prompt: 'A plagioclase has the formula ' + tex('\\mathrm{Na}_{' + fx(1 - x, 2) + '}\\mathrm{Ca}_{' + fx(x, 2) + '}\\mathrm{Al}_{' + fx(1 + x, 2) + '}\\mathrm{Si}_{' + fx(3 - x, 2) + '}\\mathrm{O_8}') + '. The molar masses are 61.98 g/mol for ' + s1Tex('Na') + ', 56.08 for CaO, 101.96 for ' + s1Tex('Al') + ' and 60.08 for ' + s1Tex('Si') + '. What percentage by mass of ' + (soda ? s1Tex('Na') : 'CaO') + ' should an analysis show? Answer to one decimal place.',
        answer: v, dp: 1, unit: '%', hints: ['Write the formula as a sum of oxides. Two sodium atoms make one ' + s1Tex('Na') + ', and two aluminum atoms make one ' + s1Tex('Al') + '.', 'Multiply the number of units of each oxide by its molar mass. The percentage is the mass of the one oxide over the mass of all.'],
        why: 'One formula unit weighs ' + tex(fx((1 - x) / 2, 3) + ' \\times 61.98 + ' + fx(x, 2) + ' \\times 56.08 + ' + fx((1 + x) / 2, 3) + ' \\times 101.96 + ' + fx(3 - x, 2) + ' \\times 60.08 = ' + fx(all, 2)) + ' g/mol, and ' + tex('100 \\times ' + fx(soda ? w.Na : w.Ca, 2) + '/' + fx(all, 2) + ' = ' + fx(v, 1)) + '% of that is ' + (soda ? s1Tex('Na') : 'CaO') + '. Sodium and aluminum count half, because their oxides hold two atoms each.',
        meta: { kind: kind, py: '100 * ' + (soda ? '(1 - ' + x + ') / 2 * 61.98' : x + ' * 56.08') + ' / (262.23 * (1 - ' + x + ') + 278.20 * ' + x + ')' } });
    }
    // the shares of the first metal: the right one, the percents by mass taken for atoms, the two exchanged, and one more slip
    const plag = r.int(0, 1) === 1, ol = r.int(0, 1) === 1;
    let wt, A, B, a, b, share, ok = false;
    for (let k = 0; k < 40 && !ok; k++) {
      const x = plag ? r.step(0.24, 0.78, 0.01) : r.step(0.55, 0.9, 0.01);
      wt = s1Analysis(r, plag ? { Si: 3 - x, Al: 1 + x, Ca: x, Na: 1 - x } : { Si: ol ? 1 : 2, Fe: 2 * (1 - x), Mg: 2 * x });
      A = plag ? wt.Ca : wt.Mg; B = plag ? wt.Na : wt.Fe; a = plag ? A / 56.08 : A / 40.30; b = plag ? 2 * B / 61.98 : B / 71.84;
      share = [a / (a + b), A / (A + B), b / (a + b), plag ? a / (a + b / 2) : A * 40.30 / (A * 40.30 + B * 71.84)].map(function (v) { return roundTo(v, 2); });
      ok = spread(share, 0.07) && spread(share.map(function (v) { return 1 - v; }), 0.07);
    }
    if (!ok) again();
    const say = function (v) { return tex(plag ? '\\mathrm{Na}_{' + fx(1 - v, 2) + '}\\mathrm{Ca}_{' + fx(v, 2) + '}\\mathrm{Al}_{' + fx(1 + v, 2) + '}\\mathrm{Si}_{' + fx(3 - v, 2) + '}\\mathrm{O_8}' : '(\\mathrm{Mg}_{' + fx(2 * v, 2) + '}\\mathrm{Fe}_{' + fx(2 - 2 * v, 2) + '})' + (ol ? '\\mathrm{SiO_4}' : '\\mathrm{Si_2O_6}')); };
    return mc(r, { prompt: plag ? 'A plagioclase from an invented lava contains ' + fx(wt.Si, 2) + '% ' + s1Tex('Si') + ', ' + fx(wt.Al, 2) + '% ' + s1Tex('Al') + ', ' + fx(wt.Ca, 2) + '% CaO and ' + fx(wt.Na, 2) + '% ' + s1Tex('Na') + ' by mass. The molar masses are 60.08, 101.96, 56.08 and 61.98 g/mol. Which formula on 8 oxygens fits the analysis?'
        : (ol ? 'An olivine' : 'A pyroxene without calcium') + ' from an invented lava contains ' + fx(wt.Si, 2) + '% ' + s1Tex('Si') + ', ' + fx(wt.Fe, 2) + '% FeO and ' + fx(wt.Mg, 2) + '% MgO by mass. The molar masses are 60.08, 71.84 and 40.30 g/mol. Which formula on ' + (ol ? 4 : 6) + ' oxygens fits the analysis?',
      right: say(share[0]), wrong: share.slice(1).map(say),
      hints: ['The formulas differ in how two metals share a site. Compare the numbers of their atoms, not their percents.', plag ? 'Divide by the molar masses, and remember that one ' + s1Tex('Na') + ' holds two sodium atoms.' : 'Divide each percent by the molar mass of its oxide. Magnesium and iron together fill 2 sites.'],
      why: plag ? 'In 100 g there are ' + tex(fx(A, 2) + '/56.08 = ' + fx(a, 4)) + ' mol of Ca and ' + tex('2 \\times ' + fx(B, 2) + '/61.98 = ' + fx(b, 4)) + ' mol of Na, so calcium fills ' + tex(fx(a, 4) + '/' + fx(a + b, 4) + ' = ' + fx(share[0], 2)) + ' of the large site. Counting one sodium for each ' + s1Tex('Na') + ' would give ' + fx(share[3], 2) + ', and reading the percents by mass as atoms ' + fx(share[1], 2) + '. The formula with ' + fx(share[2], 2) + ' has the two metals exchanged.'
        : 'In 100 g there are ' + tex(fx(A, 2) + '/40.30 = ' + fx(a, 4)) + ' mol of Mg and ' + tex(fx(B, 2) + '/71.84 = ' + fx(b, 4)) + ' mol of Fe, so magnesium fills ' + tex('2 \\times ' + fx(a, 4) + '/' + fx(a + b, 4) + ' = ' + fx(2 * a / (a + b), 2)) + ' of the 2 sites. Reading the percents by mass as atoms would give ' + fx(2 * share[1], 2) + ', and multiplying by the molar masses where one should divide ' + fx(2 * share[3], 2) + '. The formula with ' + fx(2 * share[2], 2) + ' has the two metals exchanged.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S10, engineering geology: weights and voids of soil samples, effective stress, consolidation settlement, long slopes with water
  // ---------------------------------------------------------------------------------------------------------------------
  // a number inside math with a negative one in parentheses; the distance of x from the nearest rounding boundary at d decimals,
  // in units of the last place; two significant figures as a number
  const s10P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  const s10Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };
  const s10Two = function (x) { return Number(x.toPrecision(2)); };
  const S10W = 9.81;                                                        // unit weight of water, kN/m³, as the prompts print it

  // soils: [what it is, density of the grains (g/cm³), void ratio, share of the voids filled with water]
  const s10Soils = [
    ['silty sand', [2.65, 2.68, 0.01], [0.42, 0.78, 0.01], [0.30, 0.70, 0.01]],
    ['lean clay', [2.70, 2.74, 0.01], [0.60, 1.05, 0.01], [0.75, 0.96, 0.01]],
    ['soft lake clay', [2.70, 2.78, 0.01], [1.15, 1.95, 0.01], [0.95, 0.99, 0.01]],
    ['glacial till', [2.68, 2.72, 0.01], [0.26, 0.45, 0.01], [0.60, 0.95, 0.01]]
  ];
  G['S10-02'] = function (r) {
    const kind = r.pick(['void ratio', 'saturated unit weight', 'added water', 'worksheet', 'tightest packing']);
    if (kind === 'saturated unit weight') {
      const w = r.pick([['The silty sand of a hillside', 'Weeks of rain fill all of its voids'], ['The silty sand behind a retaining wall', 'A blocked drain lets all of its voids fill'], ['The silty sand of a road fill', 'A flood beside the road fills all of its voids']]);
      const Gs = r.step(2.65, 2.70, 0.01), wc = r.int(6, 16), g0 = roundTo(Gs * S10W * (1 + wc / 100) / (1 + r.step(0.45, 0.85, 0.01)), 1), gd = g0 / (1 + wc / 100), e = Gs * S10W / gd - 1, n = e / (1 + e), g = gd + n * S10W;
      if (wc / 100 * Gs / e > 0.8 || g - g0 < 0.8) again();
      return num({ prompt: w[0] + ' has a unit weight of ' + fx(g0, 1) + ' kN/m³ at a water content of ' + wc + '%. Its grains have a specific gravity of ' + fx(Gs, 2) + ', and water weighs 9.81 kN/m³. ' + w[1] + ' with water, and the volume of the soil stays the same. What is its unit weight now? Answer in kN/m³ to one decimal place.',
        answer: g, dp: 1, tol: 0.1, unit: 'kN/m³', hints: ['The grains stay as they are. Find the dry unit weight and the share of the volume that is voids, then fill the voids with water.', tex('\\gamma_d = \\dfrac{\\gamma}{1 + w}') + ', ' + tex('e = \\dfrac{G_s\\gamma_w}{\\gamma_d} - 1') + ' and ' + tex('n = \\dfrac{e}{1 + e}') + '.'],
        why: tex('\\gamma_d = ' + fx(g0, 1) + '/' + fx(1 + wc / 100, 2) + ' = ' + fx(gd, 2)) + ' kN/m³, ' + tex('e = \\dfrac{' + fx(Gs, 2) + ' \\times 9.81}{' + fx(gd, 2) + '} - 1 = ' + fx(e, 3)) + ' and ' + tex('n = ' + fx(n, 3)) + '. With the voids full, ' + tex('\\gamma = ' + fx(gd, 2) + ' + ' + fx(n, 3) + ' \\times 9.81 = ' + fx(g, 1)) + ' kN/m³, or about ' + fx(g * 6.366, 0) +
          ' pounds per cubic foot. The soil is ' + fx(100 * (g / g0 - 1), 0) + '% heavier, and the pressure of the water in its voids weakens it as well.',
        meta: { kind: kind, py: '(' + Gs + ' + ' + (roundTo(Gs - 1, 2)) + ' * 0 + (' + Gs + ' * 9.81 * (1 + ' + wc + ' / 100) / ' + g0 + ' - 1)) * 9.81 / (' + Gs + ' * 9.81 * (1 + ' + wc + ' / 100) / ' + g0 + ')' } });
    }
    if (kind === 'added water') {
      const w1 = r.int(4, 10), w2 = w1 + r.int(3, 7), g0 = r.step(15.4, 18, 0.1), gd = g0 / (1 + w1 / 100), dry = 1000 * gd * (w2 - w1) / 100 / S10W, wet = 1000 * g0 * (w2 - w1) / 100 / S10W;
      return num({ prompt: 'Soil for ' + r.pick(['a road fill', 'a small earth dam', 'the pad of a warehouse']) + ' has a unit weight of ' + fx(g0, 1) + ' kN/m³ in the borrow pit, at a water content of ' + w1 + '%. It must be brought to a water content of ' + w2 + '% before it is rolled. How much water must be added to each cubic meter of soil from the pit? Water weighs 9.81 kN/m³, and a cubic meter is 1,000 liters. Answer in liters, to the nearest liter.',
        answer: dry, dp: 0, tol: 1, unit: 'liters', hints: ['A water content is the weight of the water divided by the weight of the dry soil. Adding water does not change the dry soil.', 'Find the dry unit weight, ' + tex('\\gamma_d = \\gamma/(1 + w)') + ', and take the difference between the two water contents of it.'],
        why: tex('\\gamma_d = ' + fx(g0, 1) + '/' + fx(1 + w1 / 100, 2) + ' = ' + fx(gd, 2)) + ' kN/m³, so each cubic meter needs ' + tex(fx(gd, 2) + ' \\times ' + fx((w2 - w1) / 100, 2) + ' = ' + fx(gd * (w2 - w1) / 100, 3)) + ' kN of water, and ' + tex('1000 \\times ' + fx(gd * (w2 - w1) / 100, 3) + '/9.81 = ' + fx(dry, 0)) + ' liters. Taking ' + (w2 - w1) + '% of the moist weight instead of the dry weight would give ' + fx(wet, 0) + ' liters.',
        meta: { kind: kind, py: '1000 * ' + g0 + ' / 9.81 * ((1 + ' + w2 + ' / 100) / (1 + ' + w1 + ' / 100) - 1)' } });
    }
    if (kind === 'tightest packing') {
      const gr = r.step(16.9, 18.2, 0.1), wr = r.int(9, 13), soil = r.pick(['silty sand', 'sandy silt']);
      const four = [[gr, wr], [gr - r.step(0.4, 1.1, 0.1), wr + r.int(5, 9)], [gr - r.step(0.8, 2, 0.1), wr - r.int(4, 6)], [gr - r.step(0.6, 1.8, 0.1), wr + r.int(-2, 3)]].map(function (x) { const g = roundTo(x[0] * (1 + x[1] / 100), 1); return { g: g, w: x[1], d: g / (1 + x[1] / 100) }; });
      const full = function (x) { return x.w / 100 * 2.67 / (2.67 * S10W / x.d - 1); }, top = Math.max.apply(null, four.map(function (x) { return x.g; }));
      // the heaviest and the driest must both be wrong, and none may hold more water than its voids
      if (four[1].g !== top || four[0].g > top - 0.2 || four.slice(1).some(function (x) { return x.d > four[0].d - 0.35; }) || four.some(function (x) { return full(x) > 0.96; })) again();
      const say = function (x) { return fx(x.g, 1) + ' kN/m³ at a water content of ' + x.w + '%'; };
      return mc(r, { prompt: 'Four samples come from one layer of ' + soil + ', so their grains have the same density. Each is listed with its unit weight as it came out of the ground and its water content. Which sample is packed most tightly, with the lowest void ratio?',
        right: say(four[0]), wrong: four.slice(1).map(say),
        hints: ['The weight as it came out of the ground includes water, and water does not pack the grains.', 'Compare the dry unit weights, ' + tex('\\gamma_d = \\gamma/(1 + w)') + '.'],
        why: 'The dry unit weights are ' + four.slice().sort(function (a, b) { return b.d - a.d; }).map(function (x, i) { return tex(fx(x.g, 1) + '/' + fx(1 + x.w / 100, 2) + ' = ' + fx(x.d, 1)); }).join(', ') + ' kN/m³, and the highest belongs to the tightest packing. The heaviest sample owes its weight to water, and the driest one is loose.',
        meta: { kind: kind } });
    }
    const s = r.pick(s10Soils), rho = r.step.apply(null, s[1]), e0 = r.step.apply(null, s[2]), V = r.int(180, 920), Ms = Math.round(rho * V / (1 + e0)), M = Ms + Math.round(r.step.apply(null, s[3]) * e0 * Ms / rho);
    if (kind === 'void ratio') {
      const oven = r.int(0, 1) === 1, wc = roundTo(100 * (M - Ms) / Ms, 1), md = oven ? Ms : M / (1 + wc / 100), Vs = md / rho, e = V / Vs - 1;
      return num({ prompt: (oven ? 'A tube holds ' + V + ' cm³ of ' + s[0] + ' with a mass of ' + M + ' g. After a day in the oven the same soil has a mass of ' + Ms + ' g.' : 'A sample of ' + s[0] + ' has a volume of ' + V + ' cm³, a mass of ' + M + ' g and a water content of ' + fx(wc, 1) + '%.') + ' Its grains have a density of ' + fx(rho, 2) + ' g/cm³. What is the void ratio of the soil in the ground? Answer to two decimal places.',
        answer: e, dp: 2, tol: 0.01, unit: '', hints: [oven ? 'Only the dry mass belongs to the grains.' : 'The mass includes water. The dry mass is the whole mass divided by ' + tex('1 + w') + '.', 'The dry mass and the density of the grains give the volume of the grains. The rest of the sample is voids, and ' + tex('e = V_v/V_s') + '.'],
        why: (oven ? '' : tex('M_s = ' + M + '/' + fx(1 + wc / 100, 3) + ' = ' + fx(md, 1)) + ' g. ') + 'The grains fill ' + tex(fx(md, oven ? 0 : 1) + '/' + fx(rho, 2) + ' = ' + fx(Vs, 1)) + ' cm³ and the voids ' + tex(V + ' - ' + fx(Vs, 1) + ' = ' + fx(V - Vs, 1)) + ' cm³, so ' + tex('e = ' + fx(V - Vs, 1) + '/' + fx(Vs, 1) + ' = ' + fx(e, 2)) + '. ' +
          (e > 1.05 ? 'The voids take up more room than the grains, which is usual in soft clay.' : 'The porosity compares the same voids with the whole volume and is ' + fx(100 * e / (1 + e), 0) + '%.'),
        meta: { kind: kind, py: V + ' * ' + rho + ' / ' + (oven ? Ms : '(' + M + ' / (1 + ' + wc + ' / 100))') + ' - 1' } });
    }
    const w = 100 * (M - Ms) / Ms, g0 = S10W * M / V, gd = S10W * Ms / V, Vv = V - Ms / rho, n = 100 * Vv / V, sat = 100 * (M - Ms) / Vv;
    if (sat > 99 || [w, g0, gd].some(function (x) { return s10Edge(x, 1) < 0.04; })) again();
    return tb({ prompt: r.pick(['A block of ', 'A core of ']) + s[0] + ' has a volume of ' + V + ' cm³ and a mass of ' + M + ' g. Dried in an oven, it has a mass of ' + Ms + ' g. Its grains have a density of ' + fx(rho, 2) + ' g/cm³ and water has 1.00 g/cm³. A density of 1 g/cm³ corresponds to a unit weight of 9.81 kN/m³. Fill in the worksheet, every number to one decimal place.',
      header: ['Property', 'Value'], rows: [['Water content (%)', { v: w, dp: 1 }], ['Unit weight in the ground (kN/m³)', { v: g0, dp: 1 }], ['Dry unit weight (kN/m³)', { v: gd, dp: 1 }], ['Porosity (%)', { v: n, dp: 1, tol: 0.1 }], ['Degree of saturation (%)', { v: sat, dp: 1, tol: 0.1 }]],
      hints: ['Three volumes and masses settle everything: the grains, the water and the whole sample.', 'Water content compares the water with the dry mass, porosity compares the voids with the whole volume, and saturation compares the water with the voids.'],
      why: 'The water has a mass of ' + tex(M + ' - ' + Ms + ' = ' + (M - Ms)) + ' g and the grains a volume of ' + tex(Ms + '/' + fx(rho, 2) + ' = ' + fx(Ms / rho, 1)) + ' cm³, which leaves ' + fx(Vv, 1) + ' cm³ of voids. So ' + tex('w = ' + (M - Ms) + '/' + Ms + ' = ' + fx(w, 1) + '\\%') + ', ' + tex('\\gamma = 9.81 \\times ' + M + '/' + V + ' = ' + fx(g0, 1)) + ' and ' + tex('\\gamma_d = 9.81 \\times ' + Ms + '/' + V + ' = ' + fx(gd, 1)) + ' kN/m³, ' +
        tex('n = ' + fx(Vv, 1) + '/' + V + ' = ' + fx(n, 1) + '\\%') + ' and ' + tex('S = ' + (M - Ms) + '/' + fx(Vv, 1) + ' = ' + fx(sat, 1) + '\\%') + '. ' + (sat > 90 ? 'The voids are nearly full, as they are below a water table.' : sat > 65 ? 'Air still fills part of the voids, so the soil could take up more water.' : 'Much of the space between the grains holds air, so rain would make this soil a good deal heavier.'),
      meta: { kind: kind, py: '(lambda M, Ms, V, rho: [100 * (M / Ms - 1), 9.81 * M / V, 9.81 * Ms / V, 100 - 100 * Ms / (rho * V), 100 * (M - Ms) * rho / (rho * V - Ms)])(' + M + ', ' + Ms + ', ' + V + ', ' + rho + ')' } });
  };

  // two layers: [upper soil, its unit weight above and below the water table (kN/m³), lower soil, its unit weight]
  const s10Ground = [
    ['sand', [16.4, 18, 0.1], [19, 20.4, 0.1], 'soft clay', [15.8, 17.6, 0.1]],
    ['silty sand', [17, 18.4, 0.1], [19.4, 20.6, 0.1], 'stiff clay', [18.6, 20, 0.1]],
    ['gravel', [18, 19.4, 0.1], [20.6, 21.8, 0.1], 'lake clay', [16.2, 18, 0.1]]
  ];
  G['S10-03'] = function (r) {
    const kind = r.pick(['effective stress', 'worksheet', 'depth', 'pit', 'change']);
    if (kind === 'pit') {
      const H = r.step(7, 16, 0.5), g = r.step(17.6, 20, 0.1), a = r.step(-3, 1.5, 0.5), u = S10W * (H + a), left = u / g, D = H - left;
      if (D < 1.5 || left < 2) again();
      return num({ prompt: 'A pit is to be dug in a layer of clay ' + fx(H, 1) + ' m thick that weighs ' + fx(g, 1) + ' kN/m³. Below the clay lies sand with water under pressure: in a pipe set in the sand the water rises to ' + (a < 0 ? fx(-a, 1) + ' m below the ground surface' : a > 0 ? fx(a, 1) + ' m above the ground surface' : 'the level of the ground surface') + '. Water weighs 9.81 kN/m³. How deep can a wide, dry pit go before the effective stress at the top of the sand falls to zero? Answer in meters to one decimal place.',
        answer: D, dp: 1, tol: 0.1, unit: 'm', hints: ['At that point the clay left under the pit weighs just as much as the water in the sand pushes up.', 'The water pushes with 9.81 kN/m³ times its height above the top of the sand. Divide that by the unit weight of the clay to get the thickness that must stay.'],
        why: 'The water pushes up with ' + tex('9.81 \\times ' + fx(H + a, 1) + ' = ' + fx(u, 1)) + ' kPa, so ' + tex(fx(u, 1) + '/' + fx(g, 1) + ' = ' + fx(left, 2)) + ' m of clay must stay, and ' + tex(fx(H, 1) + ' - ' + fx(left, 2) + ' = ' + fx(D, 1)) + ' m can be dug. At that depth the floor of the pit would heave, so a real pit stops well above it, or wells lower the pressure first.',
        meta: { kind: kind, py: 'earth.solve(lambda D: ' + g + ' * (' + H + ' - D) - 9.81 * (' + H + ' + (' + a + ')), 0, ' + H + ')' } });
    }
    if (kind === 'change') {
      const d = r.step(1.5, 5, 0.5), g = r.step(17, 19.6, 0.1), up = S10W * d, soil = g * d, net = (g - S10W) * d;
      const plus = function (x) { return 'It rises by ' + fx(x, 1) + ' kPa'; }, minus = function (x) { return 'It falls by ' + fx(x, 1) + ' kPa'; }, none = 'It does not change';
      const depth = r.int(6, 9) + ' m below the ';
      const c = r.pick([
        ['The bed of a lake is clay that weighs G kN/m³. The lake rises by D m and stays there until the water in the clay has come to the same level of pressure. What happens to the vertical effective stress ' + depth + 'bed?', none, [plus(up), minus(up), plus(soil)],
          'The extra water adds ' + tex('9.81 \\times D = U') + ' kPa to the total stress and the same to the pore pressure, so the difference between them stays as it was. A deeper lake does not press the grains of its bed together.'],
        ['New drains lower the water table in a clay plain by D m, and the pore pressures settle to match. The clay above the new water table stays full of water by capillarity, so all of it still weighs G kN/m³. What happens to the vertical effective stress ' + depth + 'ground, where the clay is still below the water table?', plus(up), [minus(up), none, plus(soil)],
          'The total stress stays the same, because the clay weighs what it did. The pore pressure falls by ' + tex('9.81 \\times D = U') + ' kPa, and the grains take up that much. This is how draining or pumping makes land sink.'],
        ['Irrigation raises the water table under a field of silt by D m, and the pore pressures settle to match. The silt above was already full of water by capillarity, so all of it still weighs G kN/m³. What happens to the vertical effective stress ' + depth + 'ground, which was below the water table all along?', minus(up), [plus(up), none, minus(soil)],
          'The total stress stays the same, because the silt weighs what it did. The pore pressure rises by ' + tex('9.81 \\times D = U') + ' kPa, and the grains carry that much less. Wetter ground is weaker ground for this reason.'],
        ['A wide fill D m high that weighs G kN/m³ is placed in a few days on soft clay full of water. The water table stays at the top of the clay. What happens to the vertical effective stress in the middle of the thick clay in those few days?', none, [plus(soil), plus(net), minus(soil)],
          'The fill adds ' + tex('G \\times D = A') + ' kPa to the total stress, but the water cannot leave the clay in a few days, so the pore pressure takes the whole load at first. The grains take it over slowly, as the water drains.'],
        ['A wide fill D m high that weighs G kN/m³ was placed on soft clay years ago, and the extra pore pressure has long since drained away. The water table stays at the top of the clay. How did the vertical effective stress in the clay change from before the fill to now?', plus(soil), [none, plus(net), minus(soil)],
          'The fill adds ' + tex('G \\times D = A') + ' kPa to the total stress. The pore pressure is back where it was, so the grains carry all of the load. The fill stands above the water table, so its full weight counts.']
      ]);
      const put = function (s) { return s.replace(/\bD\b/g, fx(d, 1)).replace(/\bG\b/g, fx(g, 1)).replace(/\bU\b/g, fx(up, 1)).replace(/\bA\b(?=\$)/g, fx(soil, 1)); };
      return mc(r, { prompt: put(c[0]) + ' Water weighs 9.81 kN/m³.', right: c[1], wrong: c[2],
        hints: ['Ask separately what happens to the total stress and what happens to the pore pressure.', 'The effective stress is the total stress minus the pore pressure.'],
        why: put(c[3]), meta: { kind: kind } });
    }
    if (kind === 'depth') {
      const q = r.pick([['silty sand', [17, 18.4, 0.1], [19.4, 20.6, 0.1]], ['silt', [16, 17.5, 0.1], [18.2, 19.6, 0.1]]]), gm = r.step.apply(null, q[1]), gs = r.step.apply(null, q[2]), zw = r.step(1, 4, 0.5), X = r.step(60, 180, 5), at = gm * zw, z = zw + (X - at) / (gs - S10W);
      if (z < zw + 2 || z > 20) again();
      return num({ prompt: 'A deep bed of ' + q[0] + ' weighs ' + fx(gm, 1) + ' kN/m³ above the water table, which is ' + fx(zw, 1) + ' m down, and ' + fx(gs, 1) + ' kN/m³ below it. The water stands still and weighs 9.81 kN/m³. ' + r.pick(['A laboratory wants a sample from the depth where the vertical effective stress is ', 'An instrument must be set at the depth where the vertical effective stress is ']) + X + ' kPa. How deep is that below the ground? Answer in meters to one decimal place.',
        answer: z, dp: 1, tol: 0.1, unit: 'm', hints: ['Find the effective stress at the water table first. Is it already enough?', 'Below the water table each meter adds only the unit weight of the soil minus that of water.'],
        why: 'At the water table the effective stress is ' + tex(fx(gm, 1) + ' \\times ' + fx(zw, 1) + ' = ' + fx(at, 1)) + ' kPa. Below it each meter adds ' + tex(fx(gs, 1) + ' - 9.81 = ' + fx(gs - S10W, 2)) + ' kPa, so ' + tex('z = ' + fx(zw, 1) + ' + \\dfrac{' + X + ' - ' + fx(at, 1) + '}{' + fx(gs - S10W, 2) + '} = ' + fx(z, 1)) + ' m. If the water table were far below, the same stress would come at ' + fx(X / gm, 1) + ' m.',
        meta: { kind: kind, py: 'earth.solve(lambda z: ' + gm + ' * ' + zw + ' + ' + gs + ' * (z - ' + zw + ') - 9.81 * (z - ' + zw + ') - ' + X + ', ' + zw + ', 60)' } });
    }
    const t = r.pick(s10Ground), gm = r.step.apply(null, t[1]), gs = r.step.apply(null, t[2]), gc = r.step.apply(null, t[4]), step = kind === 'worksheet' ? 1 : 0.5;
    const d1 = r.step(4, 9, step), zw = r.step(1, d1 - 1, step), z = d1 + r.step(1, 7, step), f = function (x) { return fx(x, step === 1 ? 0 : 1); };
    const total = function (x) { return gm * zw + gs * (Math.min(x, d1) - zw) + gc * Math.max(0, x - d1); }, pore = function (x) { return S10W * (x - zw); };
    if (gs - gm < 1.2) again();
    const site = 'Below a level site, ' + f(d1) + ' m of ' + t[0] + ' covers ' + t[3] + ', and the water table is ' + f(zw) + ' m down. The ' + t[0] + ' weighs ' + fx(gm, 1) + ' kN/m³ above the water table and ' + fx(gs, 1) + ' kN/m³ below it, and the ' + t[3] + ' weighs ' + fx(gc, 1) + ' kN/m³. The water stands still and weighs 9.81 kN/m³. ';
    const hints = ['Add up the weight of every layer above the point for the total stress. The pore pressure depends only on the depth below the water table.', "The effective stress is " + tex("\\sigma' = \\sigma - u") + ', with ' + tex('u = 9.81') + ' kN/m³ times the depth below the water table.'];
    if (kind === 'worksheet') {
      const zs = [d1, z];
      if (zs.some(function (x) { return s10Edge(pore(x), 1) < 0.05; })) again();
      return tb({ prompt: site + 'Fill in the vertical stresses at the bottom of the ' + t[0] + ' and at a depth of ' + f(z) + ' m, in kPa to one decimal place.',
        header: ['Depth', 'Total stress (kPa)', 'Pore pressure (kPa)', 'Effective stress (kPa)'], rows: zs.map(function (x) { return [f(x) + ' m', { v: total(x), dp: 1 }, { v: pore(x), dp: 1 }, { v: total(x) - pore(x), dp: 1 }]; }),
        hints: hints,
        why: 'At ' + f(d1) + ' m ' + tex('\\sigma = ' + fx(gm, 1) + ' \\times ' + f(zw) + ' + ' + fx(gs, 1) + ' \\times ' + f(d1 - zw) + ' = ' + fx(total(d1), 1)) + ' kPa and ' + tex('u = 9.81 \\times ' + f(d1 - zw) + ' = ' + fx(pore(d1), 1)) + ' kPa. The ' + t[3] + ' adds ' + tex(fx(gc, 1) + ' \\times ' + f(z - d1) + ' = ' + fx(gc * (z - d1), 1)) + ' kPa to the total stress, and ' + tex('u = 9.81 \\times ' + f(z - zw) + ' = ' + fx(pore(z), 1)) +
          ' kPa at ' + f(z) + ' m. Between the two depths the total stress grows by ' + fx(gc * (z - d1), 1) + ' kPa but the effective stress by only ' + fx((gc - S10W) * (z - d1), 1) + ' kPa.',
        meta: { kind: kind, py: '[x for z in (' + d1 + ', ' + z + ') for s, u in [(' + gs + ' * min(z, ' + d1 + ') - ' + roundTo(gs - gm, 1) + ' * ' + zw + ' + ' + gc + ' * max(0, z - ' + d1 + '), 9.81 * (z - ' + zw + '))] for x in (s, u, s - u)]' } });
    }
    const s = total(z), u = pore(z), se = s - u;
    return num({ prompt: site + 'What is the vertical effective stress ' + f(z) + ' m below the ground? Answer in kPa to one decimal place.',
      answer: se, dp: 1, unit: 'kPa', hints: hints,
      why: tex('\\sigma = ' + fx(gm, 1) + ' \\times ' + f(zw) + ' + ' + fx(gs, 1) + ' \\times ' + f(d1 - zw) + ' + ' + fx(gc, 1) + ' \\times ' + f(z - d1) + ' = ' + fx(s, 2)) + ' kPa and ' + tex('u = 9.81 \\times ' + f(z - zw) + ' = ' + fx(u, 2)) + ' kPa, so ' + tex("\\sigma' = " + fx(s, 2) + ' - ' + fx(u, 2) + ' = ' + fx(se, 1)) + ' kPa. The water carries ' + fx(100 * u / s, 0) + '% of the total stress, and only the rest presses the grains together.',
      meta: { kind: kind, py: gm + ' * ' + zw + ' + (' + gs + ' - 9.81) * (' + d1 + ' - ' + zw + ') + (' + gc + ' - 9.81) * (' + z + ' - ' + d1 + ')' } });
  };

  G['S10-04'] = function (r) {
    const kind = r.pick(['settlement', 'compression index', 'allowable load', 'sublayers', 'second stage']);
    const e0 = r.step(0.85, 1.75, 0.05), Cc = roundTo((e0 - 0.35) * r.step(0.42, 0.56, 0.02), 2), H = r.step(2, 8, 0.5);          // softer clay is more compressible
    const law = tex("S = \\dfrac{C_c H}{1 + e_0}\\log_{10}\\dfrac{\\sigma'_1}{\\sigma'_0}");
    if (kind === 'compression index') {
      const s = r.pick([[50, 100], [50, 200], [100, 200], [100, 400], [200, 400], [80, 320], [150, 300], [100, 300]]), e1 = roundTo(e0 + r.step(-0.04, 0.04, 0.001), 3), e2 = roundTo(e1 - Cc * Math.log10(s[1] / s[0]), 3), k = (e1 - e2) / Math.log10(s[1] / s[0]);
      return num({ prompt: 'A sample of ' + r.pick(['soft lake clay', 'soft marine clay']) + ' is loaded in a consolidation test beyond any stress it has carried before. Its void ratio comes to rest at ' + fx(e1, 3) + ' under ' + s[0] + ' kPa and at ' + fx(e2, 3) + ' under ' + s[1] + ' kPa. What is its compression index? Answer to two decimal places.',
        answer: k, dp: 2, unit: '', hints: ['Plotted against the logarithm of the stress, the void ratio of such a clay falls along a straight line. The index is its slope.', tex('C_c = \\dfrac{e_1 - e_2}{\\log_{10}(\\sigma_2/\\sigma_1)}') + '.'],
        why: tex('C_c = \\dfrac{' + fx(e1, 3) + ' - ' + fx(e2, 3) + '}{\\log_{10}(' + s[1] + '/' + s[0] + ')} = \\dfrac{' + fx(e1 - e2, 3) + '}{' + fx(Math.log10(s[1] / s[0]), 3) + '} = ' + fx(k, 2)) + '. The index is the loss of void ratio for a tenfold rise in stress, and here the stress rose only ' + (s[1] / s[0] === 2 ? 'twofold' : s[1] / s[0] === 3 ? 'threefold' : 'fourfold') + '.',
        meta: { kind: kind, py: '(' + e1 + ' - ' + e2 + ') * math.log(10) / math.log(' + s[1] + ' / ' + s[0] + ')' } });
    }
    if (kind === 'sublayers') {
      const h = r.pick([1.5, 2, 2.5, 3]), gb = r.step(6.5, 8.5, 0.5), top = r.int(32, 60), s0 = [0, 1, 2].map(function (i) { return Math.round(top + gb * h * i); }), a = r.int(40, 80), k = r.step(0.7, 0.86, 0.02), ds = [a, Math.round(a * k), Math.round(a * k * k)];
      const S = s0.map(function (s, i) { return 100 * Cc * h / (1 + e0) * Math.log10((s + ds[i]) / s); }), all = S[0] + S[1] + S[2];
      if (Math.abs(S.reduce(function (x, y) { return x + roundTo(y, 1); }, 0) - all) > 0.06 || S[2] < 2) again();
      const name = ['Top', 'Middle', 'Bottom'];
      return tb({ prompt: 'A thick layer of soft clay will carry a new ' + r.pick(['storage tank', 'grain silo']) + '. The load spreads with depth, so the clay is divided into three parts, each ' + fx(h, 1) + ' m thick. All of it has a void ratio of ' + fx(e0, 2) + ' and a compression index of ' + fx(Cc, 2) + ', and it has never carried more than it does now. From the effective stresses at the middle of each part, find how much each part and the whole layer will settle, in centimeters to one decimal place.',
        header: ['Part of the clay', 'Stress now (kPa)', 'Added stress (kPa)', 'Settlement (cm)'], rows: name.map(function (x, i) { return [x + ' ' + fx(h, 1) + ' m', String(s0[i]), String(ds[i]), { v: S[i], dp: 1, tol: 0.1 }]; }).concat([['Whole layer', '', '', { v: all, dp: 1, tol: 0.1 }]]),
        hints: ['The final stress is the stress now plus the added stress. Only their ratio enters.', law + ', with ' + tex('H') + ' the thickness of one part.'],
        why: 'For the top part ' + tex('S = \\dfrac{' + fx(Cc, 2) + ' \\times ' + fx(100 * h, 0) + '\\ \\text{cm}}{1 + ' + fx(e0, 2) + '}\\log_{10}\\dfrac{' + (s0[0] + ds[0]) + '}{' + s0[0] + '} = ' + fx(S[0], 1)) + ' cm, and the others follow in the same way. Together they make ' + fx(all, 1) + ' cm. The top part gives ' + fx(100 * S[0] / all, 0) + '% of it, because it carries the least now and receives the most.',
        meta: { kind: kind, py: '(lambda q: q + [sum(q)])([' + s0.map(function (s, i) { return '100 * ' + h + ' * ' + Cc + ' * math.log(1 + ' + ds[i] + ' / ' + s + ') / math.log(10) / (1 + ' + e0 + ')'; }).join(', ') + '])' } });
    }
    const s0 = r.step(40, 150, 5);
    if (kind === 'second stage') {
      const ds = r.step(30, 90, 5), f1 = Math.log10((s0 + ds) / s0), f2 = Math.log10((s0 + 2 * ds) / (s0 + ds)), S1 = 10 * Math.round(100 * Cc * H / (1 + e0) * f1), S2 = S1 * f2 / f1;
      const vals = [S2, S1, S1 + S2].concat([r.pick([S1 * s0 / (s0 + ds), S1 * (s0 + 2 * ds) / (s0 + ds)])]).map(s10Two), say = function (x) { return 'About ' + x + ' mm'; };
      if (S1 < 80 || S1 > 900 || !spread(vals, 0.1)) again();
      return mc(r, { prompt: r.pick(['A wide road fill', 'A wide fill for a new neighborhood']) + ' added ' + ds + ' kPa to a layer of soft clay that had never carried more than the ' + s0 + ' kPa it had at its middle. In the years since, the layer has settled ' + S1 + ' mm, and the settlement is complete. Now a second fill with the same weight will be placed on the first. How much more will the layer settle?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['The second fill starts from a higher stress than the first did.', 'Settlement goes as the logarithm of the final stress over the initial stress, so compare the two logarithms.'],
        why: tex(S1 + ' \\times \\dfrac{\\log_{10}(' + (s0 + 2 * ds) + '/' + (s0 + ds) + ')}{\\log_{10}(' + (s0 + ds) + '/' + s0 + ')} = ' + S1 + ' \\times \\dfrac{' + fx(f2, 3) + '}{' + fx(f1, 3) + '} = ' + vals[0]) + ' mm. Clay stiffens as it is squeezed, so an equal load adds less each time.',
        meta: { kind: kind } });
    }
    const clay = function (what) { return what + ' stands on a layer of clay ' + fx(H, 1) + ' m thick. At the middle of the clay the effective stress is ' + s0 + ' kPa, the most it has ever been. The clay has a void ratio of ' + fx(e0, 2) + ' and a compression index of ' + fx(Cc, 2) + '. '; };
    if (kind === 'allowable load') {
      const S = r.pick([25, 30, 40, 50, 60, 75, 80, 100, 120]), x = S * (1 + e0) / (1000 * Cc * H), add = s0 * (Math.pow(10, x) - 1);
      if (add < 10 || add > 95) again();
      return num({ prompt: clay(r.pick(['A site for a warehouse', 'A site for a water tank'])) + 'The ' + 'layer may settle by no more than ' + S + ' mm. How much stress can be added at the middle of the clay? Answer in kPa, to the nearest kilopascal.',
        answer: add, dp: 0, tol: 1, unit: 'kPa', hints: ['Put the greatest settlement into the settlement equation. The final stress is then the only unknown.', 'From ' + law + ' find the logarithm first, then raise 10 to it.'],
        why: tex("\\log_{10}\\dfrac{\\sigma'_1}{\\sigma'_0} = \\dfrac{" + fx(S / 1000, 3) + ' \\times (1 + ' + fx(e0, 2) + ')}{' + fx(Cc, 2) + ' \\times ' + fx(H, 1) + '} = ' + fx(x, 4)) + ', so ' + tex("\\sigma'_1 = " + s0 + ' \\times 10^{' + fx(x, 4) + '} = ' + fx(s0 + add, 1)) + ' kPa, and ' + tex(fx(s0 + add, 1) + ' - ' + s0 + ' = ' + fx(add, 0)) + ' kPa can be added. A fill that weighs 20 kN/m³ would do that at a height of only ' + fx(add / 20, 1) + ' m.',
        meta: { kind: kind, py: 'earth.solve(lambda d: 1000 * ' + Cc + ' * ' + H + ' / (1 + ' + e0 + ') * math.log10((' + s0 + ' + d) / ' + s0 + ') - ' + S + ', 0, 2000)' } });
    }
    const ds = r.step(20, 90, 5), S = 1000 * Cc * H / (1 + e0) * Math.log10((s0 + ds) / s0);
    if (ds > 1.4 * s0 || S < 60) again();
    return num({ prompt: clay(r.pick(['A new road fill', 'A new housing estate', 'A new grain store'])) + 'The new load adds ' + ds + ' kPa there. How much will the clay settle in the end? Answer in millimeters to three significant figures.',
      answer: S, sf: 3, unit: 'mm', hints: ['The stress has never been higher, so the clay follows its compression index all the way from the initial to the final stress.', law + ', where ' + tex("\\sigma'_1") + ' is the final stress, not the added one.'],
      why: tex('S = \\dfrac{' + fx(Cc, 2) + ' \\times ' + fx(1000 * H, 0) + '}{1 + ' + fx(e0, 2) + '}\\log_{10}\\dfrac{' + s0 + ' + ' + ds + '}{' + s0 + '} = ' + fx(1000 * Cc * H / (1 + e0), 0) + ' \\times ' + fx(Math.log10((s0 + ds) / s0), 4) + ' = ' + fx(S, S < 100 ? 1 : 0)) + ' mm. Most of it comes slowly, over months or years, as water is squeezed out of the clay.',
      meta: { kind: kind, py: Cc + ' * ' + H + ' * 1e3 * math.log(1 + ' + ds + ' / ' + s0 + ') / math.log(10) / (1 + ' + e0 + ')' } });
  };

  // long slopes: [what it is, cohesion (kPa), friction angle (degrees), unit weight (kN/m³), depth of the weak surface (m), slope (degrees)]
  const s10Slopes = [
    ['A long hillside of silty soil', [3, 9, 0.5], [26, 32, 1], [18, 19.6, 0.1], [1.5, 4, 0.5], [18, 28, 1]],
    ['The long side of a road cut in weathered granite', [5, 12, 0.5], [30, 36, 1], [18.5, 20.5, 0.1], [2, 5, 0.5], [26, 36, 1]],
    ['The long side of an old road fill', [2, 6, 0.5], [28, 33, 1], [18.5, 20, 0.1], [1, 3, 0.5], [20, 28, 1]]
  ];
  G['S10-07'] = function (r) {
    const kind = r.pick(['factor of safety', 'critical water', 'friction angle', 'worksheet', 'rule']);
    const law = tex("F = \\dfrac{c' + (\\gamma z - \\gamma_w h)\\cos^2\\beta\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta}") + ', with ' + tex('h') + ' the height of the water above the weak surface';
    if (kind === 'friction angle') {
      const b = r.int(10, 24), g = r.step(18, 20, 0.1), z = r.step(1.5, 4, 0.5), full = r.int(0, 1) === 1, h = full ? z : r.step(0.5, z - 0.5, 0.5), t = g * z * Math.tan(E().rad(b)) / (g * z - S10W * h), phi = E().deg(Math.atan(t));
      if (phi < 20 || phi > 38) again();
      return num({ prompt: 'After ' + r.pick(['a week of rain', 'a quick thaw']) + ' a long, even slope of ' + b + '° slid on a surface parallel to the ground and ' + fx(z, 1) + ' m below it, measured straight down. Water was seeping parallel to the slope and ' + (full ? 'filled the soil to the ground surface' : 'stood ' + fx(h, 1) + ' m above that surface') + '. The soil weighs ' + fx(g, 1) + ' kN/m³ throughout, and water 9.81 kN/m³. If the soil had no cohesion, what was its friction angle on that surface, in terms of effective stress? Answer in degrees to one decimal place.',
        answer: phi, dp: 1, tol: 0.1, unit: 'degrees', hints: ['At the moment of sliding the factor of safety was 1.', 'With ' + tex("c' = 0") + ' and ' + tex('F = 1') + ', ' + tex("(\\gamma z - \\gamma_w h)\\tan\\varphi' = \\gamma z\\tan\\beta") + ', where ' + tex('h') + ' is the height of the water above the surface.'],
        why: tex("\\tan\\varphi' = \\dfrac{" + fx(g * z, 1) + ' \\times \\tan ' + b + '^\\circ}{' + fx(g * z, 1) + ' - 9.81 \\times ' + fx(h, 1) + '} = ' + fx(t, 3)) + ', so ' + tex("\\varphi' = " + fx(phi, 1) + '^\\circ') + '. Without water the same soil would stand at any slope up to that angle; with it, the slope failed at ' + b + '°.',
        meta: { kind: kind, py: 'earth.solve(lambda p: earth.infinite_slope(0, p, ' + g + ', ' + z + ', ' + b + ', ' + h + ' / ' + z + ') - 1, 1, 80)' } });
    }
    const q = r.pick(s10Slopes), c = r.step.apply(null, q[1]), phi = r.step.apply(null, q[2]), g = r.step.apply(null, q[3]), z = r.step.apply(null, q[4]), b = r.step.apply(null, q[5]), rad = E().rad, C2 = Math.pow(Math.cos(rad(b)), 2), tp = Math.tan(rad(phi)), drive = g * z * Math.sin(rad(b)) * Math.cos(rad(b));
    const F = function (h) { return (c + (g * z - S10W * h) * C2 * tp) / drive; }, dry = F(0);
    const site = q[0] + ' slopes at ' + b + '°. A weak surface runs parallel to the ground, ' + fx(z, 1) + ' m below it, measured straight down. The soil weighs ' + fx(g, 1) + ' kN/m³ throughout. On the weak surface it has a cohesion of ' + fx(c, 1) + ' kPa and a friction angle of ' + phi + '°, both in terms of effective stress. Water weighs 9.81 kN/m³. ';
    const pull = tex('\\gamma z\\sin\\beta\\cos\\beta = ' + fx(g * z, 1) + ' \\times \\sin ' + b + '^\\circ \\times \\cos ' + b + '^\\circ = ' + fx(drive, 2));
    if (kind === 'critical water') {
      const h = (c + g * z * C2 * tp - drive) / (S10W * C2 * tp), share = Math.round(100 * h / z);
      if (dry < 1.08 || h < 0.3 || h > z - 0.2) again();
      return num({ prompt: site + 'After rain, water collects on the weak surface and seeps parallel to the slope. How high above the weak surface can it stand before the factor of safety falls to 1? Answer in meters, measured straight up, to one decimal place.',
        answer: h, dp: 1, tol: 0.1, unit: 'm', hints: ['When the factor of safety is 1, the strength on the weak surface equals the stress that drives the slide.', law + '. Set ' + tex('F = 1') + ' and solve for ' + tex('h') + '.'],
        why: 'The driving stress is ' + pull + ' kPa. Dry, the strength is ' + tex(fx(c, 1) + ' + ' + fx(g * z, 1) + ' \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(c + g * z * C2 * tp, 2)) + ' kPa. Each meter of water takes away ' + tex('9.81 \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(S10W * C2 * tp, 2)) + ' kPa, so ' + tex('h = \\dfrac{' + fx(c + g * z * C2 * tp, 2) + ' - ' + fx(drive, 2) + '}{' + fx(S10W * C2 * tp, 2) + '} = ' + fx(h, 1)) + ' m. ' +
          (share <= 65 ? 'The slope would slide with only ' + share + '% of the soil full of water.' : 'It takes a soil that is ' + share + '% full of water to set this slope moving.'),
        meta: { kind: kind, py: z + ' * earth.solve(lambda m: earth.infinite_slope(' + c + ', ' + phi + ', ' + g + ', ' + z + ', ' + b + ', m) - 1, 0, 1)' } });
    }
    if (kind === 'worksheet') {
      const hs = [z / 2, z], u = hs.map(function (h) { return S10W * h * C2; }), fs = [dry].concat(hs.map(F));
      if (dry < 1.2 || dry > 2.6 || fs[2] < 0.6) again();
      return tb({ prompt: site + 'Compare the slope when it is dry, when water seeping parallel to it fills the lower half of the soil, and when the water reaches the ground surface. Fill in the pore pressure on the weak surface and the factor of safety, each to two decimal places.',
        header: ['Height of the water above the weak surface (m)', 'Pore pressure on it (kPa)', 'Factor of safety'],
        rows: [['0', '0', { v: fs[0], dp: 2, tol: 0.01 }], [String(roundTo(hs[0], 2)), { v: u[0], dp: 2, tol: 0.01 }, { v: fs[1], dp: 2, tol: 0.01 }], [String(hs[1]), { v: u[1], dp: 2, tol: 0.01 }, { v: fs[2], dp: 2, tol: 0.01 }]],
        hints: ['With seepage parallel to the slope the pore pressure on the weak surface is ' + tex('u = \\gamma_w h\\cos^2\\beta') + '. It is taken from the stress that presses the soil together, not from the stress that drives the slide.', law + '.'],
        why: 'The driving stress is ' + pull + ' kPa in all three cases. Full of water, the soil has ' + tex('u = 9.81 \\times ' + fx(z, 1) + ' \\times \\cos^2 ' + b + '^\\circ = ' + fx(u[1], 2)) + ' kPa on the weak surface, and ' + tex('F = \\dfrac{' + fx(c, 1) + ' + (' + fx(g * z * C2, 2) + ' - ' + fx(u[1], 2) + ')\\tan ' + phi + '^\\circ}{' + fx(drive, 2) + '} = ' + fx(fs[2], 2)) + ', against ' + fx(fs[0], 2) + ' when dry. ' +
          (fs[2] < 0.995 ? 'Below 1 the slope slides, and nothing but the water has changed.' : 'Nothing but the water has changed, and it has used up most of the margin or a good part of it.'),
        meta: { kind: kind, py: '[' + ['earth.infinite_slope(' + [c, phi, g, z, b, 0].join(', ') + ')'].concat([0.5, 1].map(function (m) { return '9.81 * ' + m + ' * ' + z + ' * (1 + math.cos(math.radians(2 * ' + b + '))) / 2, earth.infinite_slope(' + [c, phi, g, z, b, m].join(', ') + ')'; })).join(', ') + ']' } });
    }
    const h = r.step(0.5, z, 0.5), wet = F(h);
    if (kind === 'rule') {
      const rule = r.pick([1.25, 1.3, 1.4, 1.5]), buoyant = (c + (g * z - S10W * h) * C2 * tp) / (drive * (g * z - S10W * h) / (g * z)), loose = wet - c / drive, bare = (c + g * z * C2 * tp - S10W * h * tp) / drive;
      const others = r.shuffle([loose, bare]).filter(function (x) { return x > 0.3 && spread([wet, dry, buoyant, x], 0.07); });
      if (!others.length || wet < 0.8 || Math.abs(wet - rule) < 0.05) again();
      const vals = [wet, dry, buoyant, others[0]].map(function (x) { return roundTo(x, 2); }), ok = function (x) { return x >= rule; };
      if (!spread(vals, 0.07) || vals.every(ok) || !vals.some(ok) || vals.some(function (x) { return Math.abs(x - rule) < 0.02; })) again();
      const say = function (x) { return (ok(x) ? 'It meets the rule, with a factor of safety of ' : 'It falls short of the rule, with a factor of safety of ') + fx(x, 2); };
      return mc(r, { prompt: site + 'In the wet season water seeping parallel to the slope stands ' + fx(h, 1) + ' m above the weak surface. A local rule asks for a factor of safety of at least ' + fx(rule, 2) + ' in the wet season. Does the slope meet it?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['Water adds no strength. It carries part of the weight that would press the soil together on the weak surface.', law + '.'],
        why: tex('F = \\dfrac{' + fx(c, 1) + ' + (' + fx(g * z, 1) + ' - 9.81 \\times ' + fx(h, 1) + ')\\cos^2 ' + b + '^\\circ\\tan ' + phi + '^\\circ}{' + fx(g * z, 1) + '\\sin ' + b + '^\\circ\\cos ' + b + '^\\circ} = ' + fx(wet, 2)) + '. Leaving out the water would give ' + fx(dry, 2) + ', and taking its weight from the driving stress as well would give ' + fx(buoyant, 2) + '.',
        meta: { kind: kind } });
    }
    if (h > z - 0.5 || wet < 0.85 || wet > 2.4 || dry - wet < 0.08) again();
    return num({ prompt: site + 'Water seeping parallel to the slope stands ' + fx(h, 1) + ' m above the weak surface. What is the factor of safety against sliding? Answer to two decimal places.',
      answer: wet, dp: 2, tol: 0.01, unit: '', hints: ['Compare the strength of the soil on the weak surface with the stress that the weight of the soil sets up along it. Water takes away from the first and not from the second.', law + '.'],
      why: 'The driving stress is ' + pull + ' kPa. The strength is ' + tex(fx(c, 1) + ' + (' + fx(g * z, 1) + ' - 9.81 \\times ' + fx(h, 1) + ') \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(wet * drive, 2)) + ' kPa, so ' + tex('F = ' + fx(wet * drive, 2) + '/' + fx(drive, 2) + ' = ' + fx(wet, 2)) + '. ' +
        (wet < 0.995 ? 'Below 1 the soil cannot hold, and such a slope would already be moving.' : wet < 1.25 ? 'It stands with little to spare, and more water could use up the margin.' : 'Without the water the same slope would have ' + fx(dry, 2) + '.'),
      meta: { kind: kind, py: 'earth.infinite_slope(' + [c, phi, g, z, b, h + ' / ' + z].join(', ') + ')' } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S4, structural geology: stress on a plane, Coulomb failure and pore pressure, three-point problems, the speed of plates
  // ---------------------------------------------------------------------------------------------------------------------
  // Compression is positive, and theta runs from the direction of the largest stress to the normal of the plane, as in the lessons.
  const s4Half = function (x) { return fx(x, Number.isInteger(x) ? 0 : 1); };                 // 69 or 69.5: half of a whole number
  const s4Az = function (a) { return ('00' + (Math.round(a) % 360)).slice(-3); };             // an azimuth in three digits
  const s4Cap = function (t) { return t[0].toUpperCase() + t.slice(1); };
  const s4Toward = function (a) { return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(a / 45) % 8]; };
  // where the rock is, and whether its largest stress is vertical (the crust stretches) or horizontal (it is squeezed)
  const s4Ground = [['Under the floor of a rift valley', true], ['Under a coastal plain whose crust is being stretched', true], ['At the front of a growing mountain range', false], ['Under a high plateau squeezed from both sides', false]];
  const s4Sides = [['east', 'east and west'], ['west', 'east and west'], ['north', 'north and south'], ['south', 'north and south']];
  const s4Cuts = [['a fault', 'the fault'], ['a bedding plane', 'the bedding plane'], ['an old fracture', 'the fracture']];
  // principal stresses in whole MPa: the vertical one is the weight of 1.3 to 4.5 km of rock, and friction limits the ratio of the two
  const s4Stress = function (r) {
    const g = r.pick(s4Ground), side = r.pick(s4Sides), up = g[1], v = up ? r.int(40, 118) : r.int(34, 66);
    const h = Math.round(v * (up ? r.step(0.6, 0.8, 0.01) : r.step(1.5, 2.3, 0.05))), s1 = up ? v : h, s3 = up ? h : v;
    return { where: g[0], up: up, dir: side[0], from: side[1], s1: s1, s3: s3, c: (s1 + s3) / 2, R: (s1 - s3) / 2,
      text: up ? 'The largest principal stress there is vertical, ' + s1 + ' MPa, and the smallest is horizontal, ' + s3 + ' MPa from ' + side[1] + '.'
        : 'The largest principal stress there is horizontal, ' + s1 + ' MPa from ' + side[1] + ', and the smallest is vertical, ' + s3 + ' MPa.' };
  };
  const s4Theta = function (s, d) { return s.up ? tex('\\theta = ' + d + '^\\circ') : tex('\\theta = 90^\\circ - ' + d + '^\\circ = ' + (90 - d) + '^\\circ'); };
  const s4Tau = '\\tau = \\dfrac{\\sigma_1 - \\sigma_3}{2}\\sin 2\\theta', s4Sig = '\\sigma_\\mathrm{n} = \\dfrac{\\sigma_1 + \\sigma_3}{2} + \\dfrac{\\sigma_1 - \\sigma_3}{2}\\cos 2\\theta';

  G['S4-01'] = function (r) {
    const kind = r.pick(['normal stress', 'largest stress', 'two planes at right angles', 'two faults', 'which plane']);
    if (kind === 'normal stress') {
      const s = s4Stress(r), cut = r.pick(s4Cuts), d = r.int(0, 1) ? r.int(12, 38) : r.int(52, 84), th = s.up ? d : 90 - d, sn = E().mohr(s.s1, s.s3, th)[0];
      return num({ prompt: s.where + ', ' + cut[0] + ' dips ' + d + '° toward the ' + s.dir + '. ' + s.text + ' Compression is positive. What is the normal stress on ' + cut[1] + '? Answer in MPa to one decimal place.',
        answer: sn, dp: 1, unit: 'MPa', hints: ['Sketch the plane edge-on and draw its normal. The angle ' + tex('\\theta') + ' runs from the direction of the largest stress to that normal, and the normal of a plane stands as far from vertical as the plane dips.', tex(s4Sig) + '.'],
        why: (s.up ? 'The largest stress is vertical, so ' + tex('\\theta') + ' equals the dip, ' + d + '°. ' : 'The largest stress is horizontal, so ' + s4Theta(s, d) + '. ') + tex('\\sigma_\\mathrm{n} = ' + s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos ' + 2 * th + '^\\circ = ' + fx(sn, 1)) + ' MPa. ' +
          (!s.up ? 'Taking the dip itself for ' + tex('\\theta') + ' would give ' + fx(2 * s.c - sn, 1) + ' MPa.' : d > 45 ? 'So steep a plane is pressed mostly by the horizontal stress, and the answer lies nearer ' + s.s3 + ' than ' + s.s1 + '.' : 'So gentle a plane is pressed mostly by the vertical stress, and the answer lies nearer ' + s.s1 + ' than ' + s.s3 + '.'),
        meta: { kind: kind, py: s.s1 + ' * math.cos(math.radians(' + th + ')) ** 2 + ' + s.s3 + ' * math.sin(math.radians(' + th + ')) ** 2' } });
    }
    if (kind === 'largest stress') {
      const lab = r.int(0, 1) === 1, s = s4Stress(r), th = lab ? r.int(52, 66) : r.int(24, 66), s3 = lab ? r.step(15, 60, 5) : s.s3, half = lab ? s3 * r.step(0.3, 0.75, 0.01) : s.R;
      const t = roundTo(half * Math.sin(2 * E().rad(th)), 1), diff = 2 * t / Math.sin(2 * E().rad(th)), s1 = s3 + diff;
      const story = lab ? 'A cylinder of ' + r.pick(['granite', 'sandstone', 'marble']) + ' with a smooth saw cut through it stands in a laboratory press. The normal of the cut makes ' + th + '° with the axis of the cylinder. Oil presses on the sides with ' + s3 + ' MPa, the smallest principal stress, and a piston presses along the axis with the largest. The shear stress on the cut is ' + fx(t, 1) + ' MPa. How large is the stress from the piston?'
        : s.where + ', a fault dips ' + (s.up ? th : 90 - th) + '° toward the ' + s.dir + '. ' + (s.up ? 'The smallest principal stress there is horizontal, ' + s3 + ' MPa from ' + s.from + ', and the largest is vertical.' : 'The smallest principal stress there is vertical, ' + s3 + ' MPa, and the largest is horizontal, from ' + s.from + '.') + ' The shear stress on the fault is ' + fx(t, 1) + ' MPa. How large is the largest principal stress?';
      return num({ prompt: story + ' Answer in MPa to one decimal place.',
        answer: s1, dp: 1, unit: 'MPa', hints: ['Shear stress comes from the difference between the two principal stresses. Find that difference first.', tex(s4Tau) + ', with ' + tex('\\theta') + ' from the direction of the largest stress to the normal of the plane.'],
        why: tex('\\sigma_1 - \\sigma_3 = \\dfrac{2 \\times ' + fx(t, 1) + '}{\\sin ' + 2 * th + '^\\circ} = ' + fx(diff, 1)) + ' MPa, so ' + tex('\\sigma_1 = ' + s3 + ' + ' + fx(diff, 1) + ' = ' + fx(s1, 1)) + ' MPa. No plane there carries more shear stress than half of the difference, ' + fx(diff / 2, 1) + ' MPa.',
        meta: { kind: kind, py: s3 + ' + ' + t + ' / (math.sin(math.radians(' + th + ')) * math.cos(math.radians(' + th + ')))' } });
    }
    if (kind === 'two planes at right angles') {
      const place = r.pick(['In the rock beside a deep shaft', 'In the roof of an underground powerhouse', 'Below the foot of a high dam']), a = r.int(24, 78), b = r.int(18, 78), t = r.int(4, 17), big = r.int(0, 1) === 1;
      const c = (a + b) / 2, R = Math.hypot((a - b) / 2, t), x = big ? c + R : c - R;
      if (Math.abs(a - b) < 6 || c - R < 8 || (c + R) / (c - R) > 2.8) again();
      return num({ prompt: place + ', the normal stress at one point is ' + a + ' MPa on a horizontal plane and ' + b + ' MPa on a vertical plane. The shear stress on each of the two is ' + t + ' MPa, and the direction of the intermediate principal stress lies in both. What is the ' + (big ? 'largest' : 'smallest') + ' principal stress there? Answer in MPa to one decimal place.',
        answer: x, dp: 1, unit: 'MPa', hints: ['On the Mohr circle two planes at right angles stand at opposite ends of a diameter. Where is its center?', 'The radius is ' + tex('\\sqrt{\\left(\\dfrac{\\sigma_a - \\sigma_b}{2}\\right)^2 + \\tau^2}') + ', with ' + tex('\\sigma_a') + ' and ' + tex('\\sigma_b') + ' the two normal stresses.'],
        why: 'The center is ' + tex('(' + a + ' + ' + b + ')/2 = ' + s4Half(c)) + ' MPa and the radius ' + tex('\\sqrt{' + s4Half(Math.abs(a - b) / 2) + '^2 + ' + t + '^2} = ' + fx(R, 2)) + ' MPa, so the stress is ' + tex(s4Half(c) + (big ? ' + ' : ' - ') + fx(R, 2) + ' = ' + fx(x, 1)) + ' MPa. Neither measured normal stress is a principal stress, because both planes carry shear.',
        meta: { kind: kind, py: 'earth.principal(' + a + ', ' + b + ', ' + t + ')[' + (big ? 0 : 1) + ']' } });
    }
    if (kind === 'two faults') {
      const s = s4Stress(r), d = r.shuffle([r.int(14, 40), r.int(50, 82)]), th = d.map(function (x) { return s.up ? x : 90 - x; }), m = th.map(function (x) { return E().mohr(s.s1, s.s3, x); });
      const hard = m[0][1] > m[1][1] ? 0 : 1, soft = 1 - hard;                                // the fault that carries more shear stress, and the other
      if (m[hard][1] - m[soft][1] < 0.8 || m[soft][1] < 1) again();
      const cell = function (v) { return { v: v, dp: 1, tol: fair(v, 1) }; };
      return tb({ prompt: s.where + ', two faults lie close together. One dips ' + d[0] + '° and the other ' + d[1] + '°, both toward the ' + s.dir + '. ' + s.text + ' Compression is positive, and ' + tex('\\theta') + ' is the angle from the direction of the largest stress to the normal of the fault. Fill in ' + tex('\\theta') + ' in whole degrees and the stresses in MPa to one decimal place.',
        header: ['Fault', 'θ (degrees)', 'Normal stress (MPa)', 'Shear stress (MPa)'],
        rows: [0, 1].map(function (i) { return ['Dips ' + d[i] + '°', { v: th[i], dp: 0, tol: 0.5 }, cell(m[i][0]), cell(m[i][1])]; }),
        hints: ['Which way does the largest stress point? The normal of a fault stands as far from vertical as the fault dips.', tex(s4Sig) + ' and ' + tex(s4Tau) + '.'],
        why: 'The center of the Mohr circle is ' + s4Half(s.c) + ' MPa and its radius ' + s4Half(s.R) + ' MPa. ' + [0, 1].map(function (i) { return 'For the dip of ' + d[i] + '°, ' + s4Theta(s, d[i]) + ', ' + tex(s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos ' + 2 * th[i] + '^\\circ = ' + fx(m[i][0], 1)) + ' and ' + tex(s4Half(s.R) + '\\sin ' + 2 * th[i] + '^\\circ = ' + fx(m[i][1], 1)) + '.'; }).join(' ') + ' ' +
          (m[hard][0] < m[soft][0] ? 'The fault that dips ' + d[hard] + '° is pushed along harder and pressed together less, so it is the easier of the two to move.' : 'The fault that dips ' + d[hard] + '° is pushed along harder but is also pressed together harder, so only its friction can say whether it would move first.'),
        meta: { kind: kind, py: '[' + th.map(function (x) { return x + ', earth.mohr(' + s.s1 + ', ' + s.s3 + ', ' + x + ')[0], earth.mohr(' + s.s1 + ', ' + s.s3 + ', ' + x + ')[1]'; }).join(', ') + ']' } });
    }
    const s = s4Stress(r), shear = r.int(0, 2) > 0, near = r.pick([-1, 1]);
    // one plane near 45 degrees, one near the dip at which such faults break (60 or 30 degrees), a gentle one and a steep one
    const dips = s.up ? [r.int(9, 24), 45 + near * r.int(0, 4), r.int(58, 66), r.int(76, 87)] : [r.int(4, 14), r.int(24, 32), 45 + near * r.int(0, 4), r.int(68, 84)];
    const m = dips.map(function (d) { return E().mohr(s.s1, s.s3, s.up ? d : 90 - d)[shear ? 1 : 0]; }), best = m.indexOf(Math.max.apply(null, m)), text = function (d) { return 'The one that dips ' + d + '°'; };
    if (m.some(function (v, i) { return i !== best && v > 0.95 * m[best]; })) again();
    return mc(r, { prompt: s.where + ', four old fractures all dip toward the ' + s.dir + ', at ' + dips[0] + '°, ' + dips[1] + '°, ' + dips[2] + '° and ' + dips[3] + '°. ' + s.text + ' Which fracture is ' + (shear ? 'pushed along hardest, that is, which carries the greatest shear stress?' : 'pressed together hardest, that is, which carries the greatest normal stress?'),
      right: text(dips[best]), wrong: dips.filter(function (d, i) { return i !== best; }).map(text),
      hints: ['Find ' + tex('\\theta') + ' for each fracture, from the direction of the largest stress to the normal. Is the largest stress vertical or horizontal here?', shear ? 'The shear stress goes with ' + tex('\\sin 2\\theta') + '. For which angle is that largest?' : 'The normal stress goes with ' + tex('\\cos 2\\theta') + ', which is largest when the normal points along the largest stress.'],
      why: (s.up ? tex('\\theta') + ' is the dip, and ' : tex('\\theta') + ' is 90° minus the dip, and ') + (shear ? tex('\\tau = ' + s4Half(s.R) + '\\sin 2\\theta') : tex('\\sigma_\\mathrm{n} = ' + s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos 2\\theta')) + ' gives ' + m.map(function (v) { return fx(v, 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' MPa, from the gentlest to the steepest. ' +
        (shear ? 'Shear stress is greatest on the plane closest to 45°, not on the steepest.' : s.up ? 'The gentlest plane lies most nearly across the vertical stress, which is the largest.' : 'The steepest plane lies most nearly across the horizontal stress, which is the largest.'),
      meta: { kind: kind } });
  };

  // what fills a break in rock: its cohesion in MPa and its angle of friction in degrees
  const s4Breaks = [['A fault lined with clay gouge', [0.5, 2.5, 0.5], [12, 21]], ['A fault filled with crushed limestone', [1, 4, 0.5], [29, 35]], ['A bedding plane in shale', [1, 4, 0.5], [19, 26]], ['A rough joint in granite', [1, 3, 0.5], [35, 41]]];
  // whole rock: its cohesion in MPa and its angle of internal friction in degrees
  const s4Rocks = [['sandstone', [8, 22], [30, 39]], ['limestone', [10, 26], [33, 41]], ['granite', [24, 45], [46, 54]], ['shale', [6, 16], [21, 29]]];
  const s4Wet = [['Near a site where carbon dioxide is stored underground', 'The carbon dioxide is pumped into the rock'], ['Under a valley that a new reservoir is filling', 'The lake presses water into the ground'], ['Near a geothermal field', 'Cold water is pumped into the hot rock']];

  G['S4-03'] = function (r) {
    const kind = r.pick(['strength', 'rise to slip', 'before and after', 'two tests', 'which slips first']);
    if (kind === 'strength') {
      const q = r.pick(s4Breaks), c = r.step.apply(null, q[1]), phi = r.int(q[2][0], q[2][1]), sn = r.int(36, 104), p = Math.round(sn * r.step(0.32, 0.78, 0.01)), t = E().coulombStrength(sn, c, phi, p), dry = c + sn * Math.tan(E().rad(phi));
      return num({ prompt: q[0] + ' has a cohesion of ' + fx(c, 1) + ' MPa and an angle of friction of ' + phi + '°. The normal stress on it is ' + sn + ' MPa and the pore pressure ' + p + ' MPa. By the Coulomb criterion, what is the largest shear stress it can carry without slipping? Answer in MPa to one decimal place.',
        answer: t, dp: 1, unit: 'MPa', hints: ['The water carries part of the load. Which part of the normal stress is left for friction?', tex('\\tau = c + (\\sigma_\\mathrm{n} - p)\\tan\\varphi') + '.'],
        why: tex('\\tau = ' + fx(c, 1) + ' + (' + sn + ' - ' + p + ')\\tan ' + phi + '^\\circ = ' + fx(c, 1) + ' + ' + fx(t - c, 1) + ' = ' + fx(roundTo(t - c, 1) + c, 1)) + ' MPa. With no pore pressure it could carry ' + fx(dry, 1) + ' MPa.',
        meta: { kind: kind, py: 'earth.coulomb_strength(' + sn + ', ' + c + ', ' + phi + ', ' + p + ')' } });
    }
    if (kind === 'rise to slip') {
      const w = r.pick(s4Wet), sn = r.int(38, 96), p0 = Math.round(sn * r.step(0.34, 0.46, 0.01)), mu = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), t = roundTo(mu * sn * (1 - r.step(0.58, 0.86, 0.01)), 1), eff = t / mu, rise = sn - eff - p0;
      if (rise < 3) again();
      return num({ prompt: w[0] + ', an old fault carries a normal stress of ' + sn + ' MPa and a shear stress of ' + fx(t, 1) + ' MPa. Its friction coefficient is ' + fx(mu, 2) + ', it has no cohesion, and the pore pressure in it is ' + p0 + ' MPa. ' + w[1] + ', and the stresses on the fault stay the same. By how much can the pore pressure rise before the fault slips? Answer in MPa to one decimal place.',
        answer: rise, dp: 1, unit: 'MPa', hints: ['When the fault slips, its strength has fallen to the shear stress it carries. How much effective normal stress does it still have at that moment?', 'Solve ' + tex('\\tau = \\mu(\\sigma_\\mathrm{n} - p)') + ' for ' + tex('p') + ', then compare it with the pore pressure now.'],
        why: 'At slip ' + tex('\\sigma_\\mathrm{n} - p = \\dfrac{' + fx(t, 1) + '}{' + fx(mu, 2) + '} = ' + fx(eff, 2)) + ' MPa, so ' + tex('p = ' + sn + ' - ' + fx(eff, 2) + ' = ' + fx(sn - roundTo(eff, 2), 2)) + ' MPa. That is ' + tex(fx(sn - roundTo(eff, 2), 2) + ' - ' + p0 + ' = ' + fx(rise, 1)) + ' MPa above the pressure now. The pressure does not push the fault along; it takes away the clamping.',
        meta: { kind: kind, py: '(' + mu + ' * (' + sn + ' - ' + p0 + ') - ' + t + ') / ' + mu } });
    }
    if (kind === 'before and after') {
      const w = r.pick(s4Wet), sn = r.int(40, 95), p0 = Math.round(sn * r.step(0.34, 0.46, 0.01)), p1 = p0 + r.int(6, 22), mu = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), t = roundTo(mu * (sn - p0) * r.step(0.45, 0.85, 0.01), 1);
      const row = function (p) { const s = mu * (sn - p); return [sn - p, s, s - t]; }, a = row(p0), b = row(p1);
      const exact = function (x) { return Math.abs(10 * x - Math.round(10 * x)) < 1e-6; };                      // so that every printed line adds up
      if (p1 > 0.85 * sn || Math.abs(b[2]) < 1 || a[2] < 1 || !exact(a[1]) || !exact(b[1])) again();
      const cells = function (v) { return v.map(function (x) { return { v: x, dp: 1 }; }); };
      return tb({ prompt: w[0] + ', an old fault carries a normal stress of ' + sn + ' MPa and a shear stress of ' + fx(t, 1) + ' MPa. Its friction coefficient is ' + fx(mu, 2) + ' and it has no cohesion. ' + w[1] + ', and the pore pressure in the fault climbs from ' + p0 + ' to ' + p1 + ' MPa while the stresses on it stay the same. Fill in the table in MPa to one decimal place. The last column is negative when the fault cannot hold.',
        header: ['Pore pressure', 'Effective normal stress (MPa)', 'Strength (MPa)', 'Strength minus shear stress (MPa)'],
        rows: [[p0 + ' MPa, before'].concat(cells(a)), [p1 + ' MPa, after'].concat(cells(b))],
        hints: ['Friction works with the normal stress less the pore pressure.', 'The strength is ' + tex('\\mu(\\sigma_\\mathrm{n} - p)') + '. The pressure changes the strength; it does not change the shear stress.'],
        why: 'Before: ' + tex(sn + ' - ' + p0 + ' = ' + a[0]) + ', ' + tex(fx(mu, 2) + ' \\times ' + a[0] + ' = ' + fx(a[1], 1)) + ' and ' + tex(fx(a[1], 1) + ' - ' + fx(t, 1) + ' = ' + fx(a[2], 1)) + ' MPa. After: ' + tex(sn + ' - ' + p1 + ' = ' + b[0]) + ', ' + tex(fx(mu, 2) + ' \\times ' + b[0] + ' = ' + fx(b[1], 1)) + ' and ' + tex(fx(b[1], 1) + ' - ' + fx(t, 1) + ' = ' + fx(b[2], 1)) + ' MPa. ' +
          (b[2] < 0 ? 'The fault slips before the pressure gets that high, although nothing pushes it harder than before.' : 'The fault still holds, but with less to spare than before, although nothing pushes it harder.'),
        meta: { kind: kind, py: '[f(p) for p in (' + p0 + ', ' + p1 + ') for f in (lambda p: ' + sn + ' - p, lambda p: earth.coulomb_strength(' + sn + ', 0, math.degrees(math.atan(' + mu + ')), p), lambda p: ' + mu + ' * ' + sn + ' - ' + mu + ' * p - ' + t + ')]' } });
    }
    if (kind === 'two tests') {
      const q = r.pick(s4Rocks), c = r.int(q[1][0], q[1][1]), phi = r.int(q[2][0], q[2][1]), a = r.int(4, 16), b = a + r.pick([15, 20, 25, 30]), A = Math.round(E().failureS1(a, c, phi)), B = Math.round(E().failureS1(b, c, phi));
      const N = (B - A) / (b - a), half = E().deg(Math.atan(Math.sqrt(N))), brk = r.int(0, 1) === 1, x = brk ? 90 - half : 2 * half - 90;
      if (Math.abs(x - Math.floor(x) - 0.5) < 0.08) again();
      return num({ prompt: 'Two cylinders of the same ' + q[0] + ' are broken in a press. With ' + a + ' MPa on its sides the first breaks when the stress along its axis reaches ' + A + ' MPa. With ' + b + ' MPa on its sides the second breaks at ' + B + ' MPa. At failure ' + tex('\\sigma_1 = \\sigma_3 N + 2c\\sqrt{N}') + ' with ' + tex('N = \\tan^2(45^\\circ + \\varphi/2)') + '. ' +
          (brk ? 'What angle should the break make with the axis of the cylinder? The rock breaks on the plane whose normal lies ' + tex('45^\\circ + \\varphi/2') + ' from the axis.' : 'What is the angle of internal friction, ' + tex('\\varphi') + '?') + ' Answer to the nearest degree.',
        answer: x, dp: 0, unit: 'degrees', hints: ['The part of the strength that comes from cohesion is the same in both tests, so it drops out when you subtract one test from the other.', tex('N') + ' is the rise of the axial stress for each MPa on the sides. The inverse tangent of its square root is ' + tex('45^\\circ + \\varphi/2') + '.'],
        why: tex('N = \\dfrac{' + B + ' - ' + A + '}{' + b + ' - ' + a + '} = ' + fx(N, 3)) + ', and the inverse tangent of ' + tex('\\sqrt{N} = ' + fx(Math.sqrt(N), 3)) + ' is ' + fx(half, 2) + '°. ' + (brk ? 'That is the angle of the normal, so the break itself lies at ' + tex('90^\\circ - ' + fx(half, 2) + '^\\circ = ' + fx(x, 0) + '^\\circ') + ' to the axis. The stronger the friction, the closer the break runs to the direction of the push.'
          : 'So ' + tex('\\varphi = 2(' + fx(half, 2) + '^\\circ - 45^\\circ) = ' + fx(x, 0) + '^\\circ') + '. The ratio of the two stresses in a single test is not ' + tex('N') + ', because part of the strength is cohesion.'),
        meta: { kind: kind, py: (brk ? '45 - 0.5 * ' : '') + 'math.degrees(math.asin((' + B + ' - ' + A + ' - ' + b + ' + ' + a + ') / (' + B + ' - ' + A + ' + ' + b + ' - ' + a + ')))' } });
    }
    const s1 = r.int(58, 112), s3 = Math.round(s1 * r.step(0.58, 0.7, 0.01)), mu = r.pick([0.55, 0.6, 0.65]), p0 = Math.round(s1 * r.step(0.32, 0.38, 0.01));
    // on one Mohr circle: the plane that slips first, the one with the most shear stress, the one pressed least and a gentle one
    const f = [r.int(59, 66), r.int(42, 47), r.int(79, 86), r.int(16, 28)].map(function (th) { return E().mohr(s1, s3, th).map(function (v) { return roundTo(v, 1); }); }), ps = f.map(function (v) { return v[0] - v[1] / mu; }), text = function (v) { return 'The one with ' + fx(v[0], 1) + ' MPa across it and ' + fx(v[1], 1) + ' MPa along it'; };
    if (ps[1] - ps[0] < 1.5 || ps[0] < p0 + 3) again();
    const order = r.shuffle([0, 1, 2, 3]);
    return mc(r, { prompt: r.pick(['Four old faults cross a deep sandstone into which carbon dioxide will be pumped for storage.', 'Four old faults cross the granite around a geothermal well into which cold water will be pumped.']) + ' The pore pressure is ' + p0 + ' MPa in all four and will rise by the same amount in each, while the stresses on the faults stay as they are. The faults have a friction coefficient of ' + fx(mu, 2) + ' and no cohesion. Which one slips first?',
      right: text(f[0]), wrong: [text(f[1]), text(f[2]), text(f[3])],
      hints: ['A fault slips when the shear stress along it reaches the friction coefficient times the effective normal stress. Which fault gets there at the lowest pore pressure?', 'Work out ' + tex('p = \\sigma_\\mathrm{n} - \\tau/\\mu') + ' for each fault.'],
      why: 'Slip needs ' + tex('p = \\sigma_\\mathrm{n} - \\tau/' + fx(mu, 2)) + ', which is ' + order.map(function (i) { return fx(ps[i], 1) + ' MPa for the fault with ' + fx(f[i][0], 1) + ' MPa across it'; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The lowest is ' + fx(ps[0], 1) + ' MPa. The fault with the most shear stress is held together too well to go first, and the one that is pressed least is hardly pushed along.',
      meta: { kind: kind } });
  };

  // beds that wells or outcrops can meet: [the first mention, the later one, dips in degrees]
  const s4Beds = [['the top of a coal seam', 'the seam', [3, 12]], ['the top of a buried lava flow', 'the flow', [3, 14]], ['the top of a gypsum bed', 'the gypsum', [5, 24]], ['the top of a limestone bed', 'the limestone', [8, 32]]];
  const s4Rule = 'By the right-hand rule the bed dips to the right when you look along the strike.';
  // three wells at the corner and the two ends of a right angle, with whole-meter heights of the bed; dE and dN carry signs
  const s4Wells = function (r) {
    const q = r.pick(s4Beds), dip = r.step(q[2][0], q[2][1], 0.1), az = r.int(0, 359), dE = r.pick([-1, 1]) * r.step(200, 800, 50), dN = r.pick([-1, 1]) * r.step(200, 800, 50), k = Math.tan(E().rad(dip));
    const zE = -Math.round(dE * Math.sin(E().rad(az)) * k), zN = -Math.round(dN * Math.cos(E().rad(az)) * k), zA = r.int(140, 420) - Math.min(0, zE, zN);
    if (Math.abs(zE) < 9 || Math.abs(zN) < 9 || Math.max(Math.abs(zE), Math.abs(zN)) > 260) again();
    const sd = E().threePoint([0, 0, zA], [dE, 0, zA + zE], [0, dN, zA + zN]);
    return { bed: q, dE: dE, dN: dN, zA: zA, zB: zA + zE, zC: zA + zN, strike: sd[0], dip: sd[1], fE: -100 * zE / dE, fN: -100 * zN / dN,
      text: 'Three wells reach ' + q[0] + '. It stands ' + zA + ' m above sea level in the first well, ' + (zA + zE) + ' m in the second, ' + Math.abs(dE) + ' m due ' + (dE > 0 ? 'east' : 'west') + ' of the first, and ' + (zA + zN) + ' m in the third, ' + Math.abs(dN) + ' m due ' + (dN > 0 ? 'north' : 'south') + ' of the first.',
      py: 'earth.three_point((0, 0, ' + zA + '), (' + dE + ', 0, ' + (zA + zE) + '), (0, ' + dN + ', ' + (zA + zN) + '))' };
  };
  const s4Falls = function (w) {              // how fast the bed falls east or west and north or south, in meters for each meter
    const one = function (dz, d, f, a, b) { return tex(Math.abs(dz) + '/' + Math.abs(d) + ' = ' + sg(Math.abs(dz / d), 3)) + ' to the ' + (f > 0 ? a : b); };
    return 'For each meter the bed falls ' + one(w.zB - w.zA, w.dE, w.fE, 'east', 'west') + ' and ' + one(w.zC - w.zA, w.dN, w.fN, 'north', 'south');
  };
  const s4Angle = function (w) { return tex('\\arctan(' + sg(Math.abs(w.fE / 100), 3) + '/' + sg(Math.abs(w.fN / 100), 3) + ') = ' + fx(E().deg(Math.atan(Math.abs(w.fE / w.fN))), 0) + '^\\circ'); };

  G['S4-10'] = function (r) {
    const kind = r.pick(['two at one height', 'strike', 'fourth well', 'steps', 'which plane']);
    if (kind === 'two at one height') {
      const q = r.pick([['the top of a sandstone bed', [12, 52]], ['the base of a lava flow', [5, 18]], ['a thin bed of limestone', [15, 56]]]), s = r.int(5, 174), side = r.pick([-1, 1]), be = r.int(32, 76), L = r.step(140, 620, 10), z = r.int(260, 940);
      const drop = Math.round(L * Math.sin(E().rad(be)) * Math.tan(E().rad(r.int(q[1][0], q[1][1])))), to = E().mod(s + side * be, 360), d = L * Math.sin(E().rad(be)), dip = E().deg(Math.atan(drop / d)), app = E().deg(Math.atan(drop / L));
      if (drop < 12 || drop / L > 0.62 || z - drop < 60 || dip - app < 1.2 || fx(E().deg(Math.atan(drop / roundTo(d, 1))), 1) !== fx(dip, 1)) again();
      return num({ prompt: 'A geologist finds ' + q[0] + ' at three places on a hillside. The first two stand at the same height, ' + z + ' m, and the second lies in the direction ' + s4Az(s) + '° from the first. The third lies ' + L + ' m from the first on the map, in the direction ' + s4Az(to) + '°, at a height of ' + (z - drop) + ' m. How steeply does the surface dip, if it is a plane? Answer to the nearest 0.1 degree.',
        answer: dip, dp: 1, tol: 0.1, unit: 'degrees', hints: ['A line through two points of the same height on a plane is level, so it runs along the strike.', 'The dip is measured at right angles to the strike. How far does the third place lie from the line through the first two?'],
        why: 'The third place lies ' + be + '° off the strike line, so its distance from that line is ' + tex(L + '\\sin ' + be + '^\\circ = ' + fx(d, 1)) + ' m. Over that distance the surface falls ' + drop + ' m, and ' + tex('\\delta = \\arctan(' + drop + '/' + fx(d, 1) + ') = ' + fx(dip, 1) + '^\\circ') + '. Straight from the first place to the third it falls at only ' + fx(app, 1) + '°, which is an apparent dip.',
        meta: { kind: kind, py: 'earth.three_point((0, 0, ' + z + '), (100 * math.sin(math.radians(' + s + ')), 100 * math.cos(math.radians(' + s + ')), ' + z + '), (' + L + ' * math.sin(math.radians(' + to + ')), ' + L + ' * math.cos(math.radians(' + to + ')), ' + (z - drop) + '))[1]' } });
    }
    if (kind === 'steps') {
      // the strike line is laid out first: it leaves the line from the high well to the low one at P, at the angle turn
      const q = r.pick(s4Beds), u = r.pick([['north', 0, 1], ['east', 1, 0], ['south', 0, -1], ['west', -1, 0]]), D = r.step(500, 1200, 50), p0 = D * r.step(0.25, 0.7, 0.05), turn = E().rad(r.pick([-1, 1]) * r.int(35, 145)), far = r.int(220, 620);
      const ue = u[1] * Math.cos(turn) + u[2] * Math.sin(turn), un = u[2] * Math.cos(turn) - u[1] * Math.sin(turn), mE = 10 * Math.round((p0 * u[1] + far * ue) / 10), mN = 10 * Math.round((p0 * u[2] + far * un) / 10);
      const slope = Math.tan(E().rad(r.step(q[2][0], q[2][1], 0.1))) * Math.abs(Math.sin(turn)), H = r.int(240, 520), M = H - Math.round(p0 * slope), L = H - Math.round(D * slope), P = D * (H - M) / (H - L);
      if (H - M < 12 || M - L < 12 || L < 30 || Math.abs(mE) < 60 || Math.abs(mN) < 60 || P < 100) again();
      const e = P * u[1], n = P * u[2], len = Math.hypot(mE - e, mN - n), sd = E().threePoint([0, 0, H], [mE, mN, M], [D * u[1], D * u[2], L]), dist = (D - P) * Math.abs(u[1] * (mN - n) - u[2] * (mE - e)) / len, frac = function (x) { return Math.abs(x - Math.floor(x) - 0.5); };
      if (dist < 100 || fx(E().deg(Math.atan((M - L) / roundTo(dist, 1))), 1) !== fx(sd[1], 1) || frac(sd[0]) < 0.16 || sd[0] < 10 || sd[0] > 357 || sd[1] < 2.6) again();
      return tb({ prompt: 'Three wells reach ' + q[0] + '. It stands ' + H + ' m above sea level in the high well, ' + M + ' m in the middle well and ' + L + ' m in the low well. The low well lies ' + D + ' m due ' + u[0] + ' of the high well. The middle well lies ' + Math.abs(mE) + ' m ' + (mE > 0 ? 'east' : 'west') + ' and ' + Math.abs(mN) + ' m ' + (mN > 0 ? 'north' : 'south') + ' of the high well. Work through the three-point problem, carrying the unrounded values from step to step. Fill in the distances to the nearest meter, the strike to the nearest degree and the dip to the nearest 0.1 degree. ' + s4Rule,
        header: ['Step', 'Result'],
        rows: [['Distance from the high well, toward the low well, to the point D where ' + q[1] + ' is as high as in the middle well (m)', { v: P, dp: 0, tol: fair(P, 0) }], ['Strike: the direction of the line through D and the middle well (degrees)', { v: sd[0], dp: 0, tol: 0.5 }],
          ['Distance of the low well from that line, at right angles to it (m)', { v: dist, dp: 0, tol: fair(dist, 0) }], ['Dip (degrees)', { v: sd[1], dp: 1, tol: 0.1 }]],
        hints: ['Along the straight line from the high well to the low one the height changes evenly, so D divides that line as the heights are divided.', 'D and the middle well are equally high, so the line through them is the strike line. The low well lies down the dip from it: the dip is the inverse tangent of the drop over the distance.'],
        why: 'D lies ' + tex(D + ' \\times \\dfrac{' + H + ' - ' + M + '}{' + H + ' - ' + L + '} = ' + fx(P, 0)) + ' m along the line. From there the middle well lies in the direction ' + s4Az(E().mod(E().deg(Math.atan2(mE - e, mN - n)), 360)) + '°, and with the bed dipping toward the ' + s4Toward(E().mod(sd[0] + 90, 360)) + ' the strike is ' + s4Az(sd[0]) + '. The low well lies ' + fx(dist, 1) + ' m from that line, so the dip is ' + tex('\\arctan\\dfrac{' + M + ' - ' + L + '}{' + fx(dist, 1) + '} = ' + fx(sd[1], 1) + '^\\circ') + '. All of this takes the bed for a plane, with no fold or fault between the wells.',
        meta: { kind: kind, py: '(lambda a: [(' + H + ' - ' + M + ') / ((' + H + ' - ' + L + ') / ' + D + '), a[0], (' + M + ' - ' + L + ') / math.tan(math.radians(a[1])), a[1]])(earth.three_point((0, 0, ' + H + '), (' + mE + ', ' + mN + ', ' + M + '), (' + D * u[1] + ', ' + D * u[2] + ', ' + L + ')))' } });
    }
    const w = s4Wells(r), dir = E().mod(w.strike + 90, 360), ew = w.fE > 0 ? 'east' : 'west', ns = w.fN > 0 ? 'north' : 'south';
    if (kind === 'strike') {
      if (w.strike < 11 || w.strike > 349 || Math.abs(w.strike - Math.floor(w.strike) - 0.5) < 0.05) again();
      return num({ prompt: w.text + ' What is the strike of the bed? ' + s4Rule + ' Answer in degrees clockwise from north, from 0 to 360, to the nearest degree.',
        answer: w.strike, dp: 0, unit: 'degrees', hints: ['How many meters does the bed fall for each meter to the east or west, and for each meter to the north or south? Those two falls together point down the dip.', 'The direction of dip lies between the two directions in which the bed falls. The tangent of its angle from north or south is the fall to the east or west divided by the fall to the north or south. The strike is 90° less than the direction of dip.'],
        why: s4Falls(w) + '. The direction of dip is ' + s4Angle(w) + ' from ' + ns + ' toward ' + ew + ', which is ' + s4Az(dir) + '. The strike is 90° less: ' + s4Az(w.strike) + '. The number ' + s4Az(w.strike + 180) + ' names the same line, but by the right-hand rule it would say that the bed dips toward the ' + s4Toward(E().mod(dir + 180, 360)) + '.',
        meta: { kind: kind, py: w.py + '[0]' } });
    }
    if (kind === 'fourth well') {
      const x = r.pick([-1, 1]) * r.step(100, 900, 50), y = r.pick([-1, 1]) * r.step(100, 900, 50), cx = -w.fE * x / 100, cy = -w.fN * y / 100, z = w.zA + cx + cy, ground = Math.max(w.zA, w.zB, w.zC) + r.int(18, 90), deep = ground - z;
      if (z < 5 || deep < 30 || deep > 420 || Math.abs(x) === Math.abs(w.dE) || Math.abs(y) === Math.abs(w.dN) || Math.abs(deep - Math.floor(deep) - 0.5) < 0.1 || fx(w.zA + roundTo(cx, 1) + roundTo(cy, 1), 1) !== fx(z, 1)) again();
      return num({ prompt: w.text + ' A fourth well is planned ' + Math.abs(x) + ' m ' + (x > 0 ? 'east' : 'west') + ' and ' + Math.abs(y) + ' m ' + (y > 0 ? 'north' : 'south') + ' of the first, where the ground stands ' + ground + ' m above sea level. How deep must it go to reach ' + w.bed[1] + ', if its top is a plane? Answer to the nearest meter.',
        answer: deep, dp: 0, unit: 'm', hints: ['On a plane the height changes by the same amount for every meter toward the east, and by the same amount for every meter toward the north. The two changes add up.', 'Find the height of the bed under the new well first. The depth is the height of the ground there less the height of the bed.'],
        why: s4Cap(w.bed[1]) + ' falls ' + Math.abs(w.zB - w.zA) + ' m in ' + Math.abs(w.dE) + ' m to the ' + ew + ' and ' + Math.abs(w.zC - w.zA) + ' m in ' + Math.abs(w.dN) + ' m to the ' + ns + '. So going ' + Math.abs(x) + ' m ' + (x > 0 ? 'east' : 'west') + ' it ' + (cx < 0 ? 'falls ' : 'rises ') + fx(Math.abs(cx), 1) + ' m, and going ' + Math.abs(y) + ' m ' + (y > 0 ? 'north' : 'south') + ' it ' + (cy < 0 ? 'falls ' : 'rises ') + fx(Math.abs(cy), 1) +
          ' m. Under the fourth well it stands at ' + tex(w.zA + (cx < 0 ? ' - ' : ' + ') + fx(Math.abs(cx), 1) + (cy < 0 ? ' - ' : ' + ') + fx(Math.abs(cy), 1) + ' = ' + fx(z, 1)) + ' m, so the well must go ' + tex(ground + ' - ' + fx(z, 1) + ' = ' + fx(deep, 0)) + ' m deep. A fold or a fault between the wells would spoil the forecast.',
        meta: { kind: kind, py: '(lambda a: ' + ground + ' - ' + w.zA + ' + math.tan(math.radians(a[1])) * (' + x + ' * math.sin(math.radians(a[0] + 90)) + ' + y + ' * math.cos(math.radians(a[0] + 90))))(' + w.py + ')' } });
    }
    // the direction of dip with the rise taken for the fall, the direction of dip written as the strike, and the two falls exchanged
    const swap = E().mod(E().deg(Math.atan2(Math.sign(w.fE) * Math.abs(w.fN), Math.sign(w.fN) * Math.abs(w.fE))) - 90, 360), say = function (s) { return 'Strike ' + s4Az(s) + ', dip ' + fx(w.dip, 0) + '° (toward the ' + s4Toward(E().mod(s + 90, 360)) + ')'; };
    const apart = Math.min(E().mod(swap - w.strike, 360), E().mod(w.strike - swap, 360)), off = E().mod(dir, 45);
    if (apart < 24 || (off > 17 && off < 28) || w.dip < 3) again();
    return mc(r, { prompt: w.text + ' ' + s4Rule + ' Which description fits the bed?', right: say(w.strike), wrong: [say(w.strike + 180), say(w.strike + 90), say(swap)],
      hints: ['Compare the first well with the second, and then with the third. Toward which two directions does the bed fall?', 'The bed dips somewhere between those two directions, closer to the one in which it falls faster. The strike is 90° counterclockwise from the direction of dip.'],
      why: s4Falls(w) + ', so the direction of dip lies ' + s4Angle(w) + ' from ' + ns + ' toward ' + ew + ', at ' + s4Az(dir) + '. The strike is 90° less, ' + s4Az(w.strike) + '. A strike of ' + s4Az(dir) + ' would be the direction of dip written down by mistake.',
      meta: { kind: kind } });
  };

  // plates that turn about a pole: 1 degree per million years is 111.2 mm a year at 90 degrees from the pole
  const s4R = 'Take 6,371 km for the radius of Earth; 1 km per million years is 1 mm per year.';
  const s4Speed = function (w, d) { return E().rad(w) * 6371 * Math.sin(E().rad(d)); };
  const s4Lat = function (a) { return Math.abs(a) + '° ' + (a > 0 ? 'N' : 'S'); }, s4Lon = function (a) { return Math.abs(a) + '° ' + (a > 0 ? 'E' : 'W'); };
  const s4Par = function (a) { return a < 0 ? '(' + a + '^\\circ)' : a + '^\\circ'; };
  const s4Spots = ['A volcano', 'A weather station', 'A GPS station', 'A lighthouse'];

  G['S4-11'] = function (r) {
    const kind = r.pick(['speed', 'rate of turning', 'from coordinates', 'along the boundary', 'which place']);
    const w = r.step(0.14, 1.05, 0.01), rate = tex('\\omega') + ' to radians per million years', vmax = s4Speed(w, 90);
    if (kind === 'speed') {
      const d = r.int(0, 2) ? r.int(16, 78) : r.int(102, 158), v = s4Speed(w, d);
      if (v < 10) again();
      return num({ prompt: 'One plate turns past its neighbor at ' + fx(w, 2) + '° per million years. ' + r.pick(s4Spots) + ' on it lies ' + d + '° from the pole of rotation. ' + s4R + ' How fast does this place move relative to the neighboring plate? Answer in mm per year to three significant figures.',
        answer: v, sf: 3, unit: 'mm/yr', hints: ['A plate turns as a whole, but a place near the pole of rotation goes around a smaller circle than a place 90° away.', 'Change ' + rate + ', then use ' + tex('v = \\omega R \\sin\\Delta') + ', where ' + tex('\\Delta') + ' is the distance from the pole.'],
        why: tex('v = \\left(' + fx(w, 2) + ' \\times \\dfrac{\\pi}{180}\\right)(6371)\\sin ' + d + '^\\circ = ' + sg(v, 3)) + ' mm per year. At 90° from the pole the same plate would move at ' + sg(vmax, 3) + ' mm per year, and at the pole itself it would only turn on the spot.',
        meta: { kind: kind, py: 'earth.plate_velocity(' + (90 - d) + ', 40, 90, 0, ' + w + ')[0]' } });
    }
    if (kind === 'rate of turning') {
      const d = r.int(0, 2) ? r.int(20, 80) : r.int(100, 152), v = roundTo(s4Speed(w, d), 1), x = E().deg(v / (6371 * Math.sin(E().rad(d))));
      if (v < 12) again();
      return num({ prompt: 'Satellite positions show ' + r.pick(['a lighthouse', 'a radio telescope', 'a GPS station', 'a mountain observatory']) + ' moving at ' + fx(v, 1) + ' mm per year relative to the plate next door. It lies ' + d + '° from the pole about which the two plates turn. ' + s4R + ' How fast does its plate turn? Answer in degrees per million years to three significant figures.',
        answer: x, sf: 3, unit: 'degrees per million years', hints: ['How large is the circle that the place travels? Its radius is ' + tex('R\\sin\\Delta') + ', with ' + tex('\\Delta') + ' the distance from the pole.', 'Solve ' + tex('v = \\omega R \\sin\\Delta') + ' for ' + tex('\\omega') + ', which comes out in radians per million years, and change it to degrees.'],
        why: tex('\\omega = \\dfrac{' + fx(v, 1) + '}{6371 \\sin ' + d + '^\\circ} \\times \\dfrac{180}{\\pi} = ' + sg(x, 3)) + '° per million years. Every place on the plate shares this rate, however fast it moves.',
        meta: { kind: kind, py: v + ' / earth.plate_velocity(' + (90 - d) + ', 0, 90, 0, 1)[0]' } });
    }
    if (kind === 'from coordinates') {
      const pla = r.pick([-1, 1]) * r.int(18, 78), plo = r.pick([-1, 1]) * r.int(8, 172), la = r.pick([-1, 1]) * r.int(4, 58), lo = r.pick([-1, 1]) * r.int(5, 175), dl = E().mod(lo - plo + 180, 360) - 180;
      const cd = Math.sin(E().rad(pla)) * Math.sin(E().rad(la)) + Math.cos(E().rad(pla)) * Math.cos(E().rad(la)) * Math.cos(E().rad(dl)), d = E().deg(Math.acos(cd)), v = s4Speed(w, d);
      if (d < 22 || d > 156 || Math.abs(d - 90) < 6 || Math.abs(dl) < 8 || v < 12 || sg(s4Speed(w, roundTo(d, 2)), 3) !== sg(v, 3)) again();
      return num({ prompt: 'Two plates turn past each other at ' + fx(w, 2) + '° per million years about a pole at ' + s4Lat(pla) + ', ' + s4Lon(plo) + ', and a place on their boundary lies at ' + s4Lat(la) + ', ' + s4Lon(lo) + '. Its distance ' + tex('\\Delta') + ' from the pole follows from ' + tex('\\cos\\Delta = \\sin\\varphi_\\mathrm{p}\\sin\\varphi + \\cos\\varphi_\\mathrm{p}\\cos\\varphi\\cos(\\lambda - \\lambda_\\mathrm{p})') + ', with the latitude ' + tex('\\varphi') + ' positive north, the longitude ' + tex('\\lambda') + ' positive east, and ' + tex('\\mathrm{p}') + ' for the pole. ' + s4R + ' How fast do the plates move past each other at that place? Answer in mm per year to three significant figures.',
        answer: v, sf: 3, unit: 'mm/yr', hints: ['The speed depends on where the place is only through its distance from the pole, so find that first.', 'South latitudes and west longitudes are negative. Then use ' + tex('v = \\omega R\\sin\\Delta') + ' with ' + tex('\\omega') + ' in radians per million years.'],
        why: tex('\\cos\\Delta = \\sin ' + s4Par(pla) + '\\sin ' + s4Par(la) + ' + \\cos ' + s4Par(pla) + '\\cos ' + s4Par(la) + '\\cos ' + Math.abs(dl) + '^\\circ = ' + fx(cd, 4)) + ', so ' + tex('\\Delta = ' + fx(d, 2) + '^\\circ') + ' and ' + tex('v = \\left(' + fx(w, 2) + ' \\times \\dfrac{\\pi}{180}\\right)(6371)\\sin ' + fx(d, 2) + '^\\circ = ' + sg(v, 3)) + ' mm per year. ' + (d > 90 ? 'Beyond 90° the speed falls off again, because the place is getting closer to the opposite pole.' : 'The motion runs at right angles to the great circle that joins the place to the pole.'),
        meta: { kind: kind, py: 'earth.plate_velocity(' + la + ', ' + lo + ', ' + pla + ', ' + plo + ', ' + w + ')[0]' } });
    }
    if (kind === 'along the boundary') {
      const d1 = r.int(14, 34), d3 = r.int(62, 88), vb = r.int(Math.ceil(s4Speed(w, d1 + 6)), Math.max(Math.ceil(s4Speed(w, d1 + 6)), Math.floor(s4Speed(w, d3 - 6)))), d2 = E().deg(Math.asin(Math.min(1, vb / vmax))), v1 = s4Speed(w, d1), v3 = s4Speed(w, d3), edge = function (x) { return Math.abs(x - Math.floor(x) - 0.5) < 0.12; };
      if (v1 < 10 || vb >= vmax || d2 < d1 + 4 || d2 > d3 - 4 || edge(v1) || edge(v3) || edge(d2)) again();
      const q = r.pick([['Two plates part at a ridge.', 'on the ridge', 'Speed of parting (mm/yr)', 'New seafloor is therefore widest where the ridge is farthest from the pole.'], ['Two plates slide past each other along a line of great faults.', 'on the boundary', 'Speed of slip (mm/yr)', 'Close to the pole the same turn moves the plates much less.']]);
      return tb({ prompt: q[0] + ' They turn about a pole at ' + fx(w, 2) + '° per million years. Three places ' + q[1] + ', all less than 90° from the pole, are listed from the nearest to the farthest. ' + s4R + ' Fill in the blanks, each to the nearest whole number.',
        header: ['Place ' + q[1], 'Distance from the pole (degrees)', q[2]],
        rows: [['Nearest', String(d1), { v: v1, dp: 0, tol: 0.5 }], ['Between', { v: d2, dp: 0, tol: 0.5 }, String(vb)], ['Farthest', String(d3), { v: v3, dp: 0, tol: 0.5 }]],
        hints: ['Find the speed that a place 90° from the pole would have. Every other speed is that one times a sine.', 'For the place between, the speed is known: divide it by the speed at 90° and take the inverse sine.'],
        why: 'At 90° from the pole the speed would be ' + tex(fx(w, 2) + ' \\times \\dfrac{\\pi}{180} \\times 6371 = ' + fx(vmax, 1)) + ' mm per year. So the speeds are ' + tex(fx(vmax, 1) + '\\sin ' + d1 + '^\\circ = ' + fx(v1, 0)) + ' and ' + tex(fx(vmax, 1) + '\\sin ' + d3 + '^\\circ = ' + fx(v3, 0)) + ' mm per year, and the distance is ' + tex('\\arcsin(' + vb + '/' + fx(vmax, 1) + ') = ' + fx(d2, 0) + '^\\circ') + '. ' + q[3],
        meta: { kind: kind, py: '[earth.plate_velocity(' + (90 - d1) + ', 0, 90, 0, ' + w + ')[0], math.degrees(math.acos(math.sqrt(1 - (' + vb + ' / (' + w + ' * 6371 * math.pi / 180)) ** 2))), earth.plate_velocity(' + (90 - d3) + ', 0, 90, 0, ' + w + ')[0]]' } });
    }
    // speeds rise to 90 degrees from the pole and fall again beyond it, so neither the nearest nor the farthest place is the answer by itself
    const fast = r.int(0, 2) > 0, near = r.int(0, 1) === 1;
    const ds = fast ? (near ? [r.int(28, 46), r.int(76, 100), r.int(122, 134), r.int(148, 163)] : [r.int(18, 34), r.int(48, 62), r.int(80, 104), r.int(130, 158)])
      : (near ? [r.int(13, 24), r.int(48, 66), r.int(88, 108), r.int(134, 150)] : [r.int(28, 40), r.int(56, 70), r.int(92, 112), r.int(155, 166)]), v = ds.map(function (d) { return s4Speed(w, d); }), ext = fast ? Math.max.apply(null, v) : Math.min.apply(null, v), best = v.indexOf(ext), say = function (d) { return 'The place ' + d + '° from the pole'; };
    if (v.some(function (x, i) { return i !== best && Math.abs(x - ext) < 0.1 * Math.max(x, ext); })) again();
    return mc(r, { prompt: 'Two plates turn relative to each other at ' + fx(w, 2) + '° per million years. Four places on their long boundary lie ' + ds[0] + '°, ' + ds[1] + '°, ' + ds[2] + '° and ' + ds[3] + '° from the pole of rotation. At which of them do the plates move past each other ' + (fast ? 'fastest?' : 'most slowly?'),
      right: say(ds[best]), wrong: ds.filter(function (d, i) { return i !== best; }).map(say),
      hints: ['Think of the circle that each place travels around the axis. Where on a globe is such a circle largest?', 'The speed is ' + tex('v = \\omega R\\sin\\Delta') + ', so compare the sines of the four distances.'],
      why: 'The sines of the four distances are ' + ds.map(function (d) { return fx(Math.sin(E().rad(d)), 2); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and the speed goes with the sine. ' + (fast ? 'It is greatest near 90° from the pole. Farther away the places come closer to the opposite pole and slow down again.' : 'It is smallest close to the pole and close to the point opposite it, ' + (near ? 'and ' + ds[3] + '° from one is ' + (180 - ds[3]) + '° from the other, farther than ' + ds[0] + '°.' : 'and ' + ds[3] + '° from one is only ' + (180 - ds[3]) + '° from the other.')),
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S5, geomorphology and the last 2.6 million years: flow in channels, stream power and terraces, radiocarbon and exposure ages
  // ---------------------------------------------------------------------------------------------------------------------
  // The prompts print 1,000 kg/m3 and 9.81 m/s2, so the sums use 9,810 N/m3 and not the library's more exact gravity.
  const s5Water = 'Use ' + tex('\\rho = 1000\\ \\mathrm{kg/m^3}') + ' for water and ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '.';
  const s5Num = function (x) { return Math.round(x).toLocaleString('en-US'); }, s5Tex = function (x) { return Math.round(x) < 10000 ? String(Math.round(x)) : s5Num(x).replace(/,/g, '{,}'); };   // 12,400 in text and in math
  const s5Three = function (x) { return Number(x.toPrecision(3)); }, s5Sf = function (x) { return x < 1000 ? sg(x, 3) : s5Tex(s5Three(x)); };                  // three figures: 265 or 1370
  const s5And = function (a) { return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  // streams for gauging: [first mention, later mention, bank strips (width, depth, speed), middle strip (width, depth, speed)]
  const s5Streams = [['A creek', 'the creek', [[1.2, 2.6, 0.2], [0.15, 0.4, 0.05], [0.15, 0.45, 0.05]], [[1.6, 3.6, 0.2], [0.45, 0.9, 0.05], [0.55, 1.1, 0.05]]],
    ['A river', 'the river', [[6, 14, 1], [0.5, 1.4, 0.1], [0.3, 0.7, 0.05]], [[10, 24, 1], [1.7, 3.4, 0.1], [0.9, 1.8, 0.1]]]];
  // what covers a bed, and the shear stress in Pa at which it begins to move (a Shields number near 0.045)
  const s5Beds = [['gravel the size of peas', [5, 7]], ['gravel the size of walnuts', [21, 27]], ['cobbles the size of a fist', [62, 74]]];

  G['S5-04'] = function (r) {
    const kind = r.pick(['gauging', 'narrower or wider', 'two channels', 'depth to move the bed', 'which river']);
    if (kind === 'gauging') {
      const q = r.pick(s5Streams), draw = function (a) { return a.map(function (x) { return r.step.apply(null, x); }); }, s = [draw(q[2]), draw(q[3]), draw(q[2])], small = q[0] === 'A creek';
      const Q = s.map(function (x) { return x[0] * x[1] * x[2]; }), all = Q[0] + Q[1] + Q[2], w = s[0][0] + s[1][0] + s[2][0], say = function (x) { return fx(x[0], small ? 1 : 0) + ' m wide and ' + fx(x[1], small ? 2 : 1) + ' m deep, and its water moves at ' + fx(x[2], 2) + ' m/s'; };
      const prod = function (x) { return fx(x[0], small ? 1 : 0) + ' \\times ' + fx(x[1], small ? 2 : 1) + ' \\times ' + fx(x[2], 2); };
      return num({ prompt: q[0] + ' is gauged in three strips. The strip along the left bank is ' + say(s[0]) + '. The middle strip is ' + say(s[1]) + '. The strip along the right bank is ' + say(s[2]) + '. Depths and speeds are averages over each strip. What is the discharge of ' + q[1] + '? Answer in cubic meters per second to three significant figures.',
        answer: all, sf: 3, unit: 'm³/s', hints: ['Discharge is the volume of water that passes in each second. Find it for one strip at a time.', 'For each strip multiply width, depth and speed, then add the three. One average speed for the whole width would not do, because the deep water is also the fast water.'],
        why: tex('Q = ' + s.map(prod).join(' + ') + ' = ' + sg(all, 3)) + ' m³/s. The middle strip carries ' + fx(100 * Q[1] / all, 0) + '% of the water in ' + fx(100 * s[1][0] / w, 0) + '% of the width.',
        meta: { kind: kind, py: 'sum(a * b * c for a, b, c in [' + s.map(function (x) { return '(' + x.join(', ') + ')'; }).join(', ') + '])' } });
    }
    if (kind === 'narrower or wider') {
      const W = r.int(34, 95), H = r.step(1, 2.6, 0.1), V = r.step(0.5, 1.3, 0.05), w = Math.round(W * r.step(0.32, 0.58, 0.02)), h = roundTo(H * r.step(1.2, 1.9, 0.1), 1), v = W * H * V / (w * h), way = r.pick(['in', 'out', 'depth']);
      if (v < 1.3 * V || v > 0.75 * Math.sqrt(9.81 * h)) again();
      const v2 = roundTo(v, 1), Q = way === 'out' ? w * h * v2 : W * H * V, ans = way === 'in' ? v : way === 'out' ? Q / (W * H) : Q / (w * v2);
      if (sg(Number(sg(Q, 4)) * ans / Q, 3) !== sg(ans, 3)) again();
      const plain = fx(W, 0) + ' m wide and ' + fx(H, 1) + ' m deep', gorge = fx(w, 0) + ' m wide and ' + fx(h, 1) + ' m deep';
      const story = way === 'out' ? 'In a gorge, a river is ' + gorge + ' on average, and its water moves at ' + fx(v2, 1) + ' m/s. Below the gorge the valley opens, and the river is ' + plain + '. No stream joins it on the way. How fast does the water move below the gorge?'
        : 'A river is ' + plain + ' on average, and its water moves at ' + fx(V, 2) + ' m/s. Downstream it enters a gorge, where ' + (way === 'in' ? 'it is ' + gorge + '. No stream joins it on the way. How fast does the water move in the gorge?' : 'it is only ' + fx(w, 0) + ' m wide and a float shows that the water moves at ' + fx(v2, 1) + ' m/s on average. No stream joins it on the way. How deep is the river in the gorge, on average?');
      return num({ prompt: story + ' Answer in ' + (way === 'depth' ? 'meters' : 'm/s') + ' to three significant figures.',
        answer: ans, sf: 3, unit: way === 'depth' ? 'm' : 'm/s', hints: ['What is the same in both places, if no water joins the river or leaves it?', 'The discharge ' + tex('Q = whv') + ' is the same. Find it where you know all three.'],
        why: way === 'out' ? tex('Q = ' + w + ' \\times ' + fx(h, 1) + ' \\times ' + fx(v2, 1) + ' = ' + sg(Q, 4)) + ' m³/s, so ' + tex('v = \\dfrac{' + sg(Q, 4) + '}{' + W + ' \\times ' + fx(H, 1) + '} = ' + sg(ans, 3)) + ' m/s. The water slows because the cross-section grows from ' + sg(w * h, 3) + ' to ' + sg(W * H, 3) + ' m².'
          : tex('Q = ' + W + ' \\times ' + fx(H, 1) + ' \\times ' + fx(V, 2) + ' = ' + sg(Q, 4)) + ' m³/s, so ' + (way === 'in' ? tex('v = \\dfrac{' + sg(Q, 4) + '}{' + w + ' \\times ' + fx(h, 1) + '} = ' + sg(ans, 3)) + ' m/s. The water speeds up because the cross-section shrinks from ' + sg(W * H, 3) + ' to ' + sg(w * h, 3) + ' m².'
            : tex('h = \\dfrac{' + sg(Q, 4) + '}{' + w + ' \\times ' + fx(v2, 1) + '} = ' + sg(ans, 3)) + ' m. The river makes up for the lost width partly by speed and partly by depth.'),
        meta: { kind: kind, py: way === 'in' ? V + ' * (' + W + ' / ' + w + ') * (' + H + ' / ' + h + ')' : way === 'out' ? v2 + ' * (' + w + ' / ' + W + ') * (' + h + ' / ' + H + ')' : H + ' * (' + W + ' / ' + w + ') * (' + V + ' / ' + v2 + ')' } });
    }
    if (kind === 'two channels') {
      const h1 = r.pick([0.6, 0.8, 1, 1.2, 1.5]), k = r.pick([2, 3, 4]), w2 = r.int(5, 16), w1 = k * w2, h2 = roundTo(k * h1, 1), fall = r.step(0.6, 4, 0.1), S = roundTo(fall / 1000, 4), A = w1 * h1;
      if (w1 / h1 < 12 || w2 / h2 < 1.7) again();
      const row = function (w, h) { const P = w + 2 * h, R = A / P; return [P, R, 9810 * R * S]; }, a = row(w1, h1), b = row(w2, h2), same = function (v) { return fx(9810 * roundTo(v[1], 3) * S, 1) === fx(v[2], 1); }, cells = function (v) { return [{ v: v[0], dp: 1 }, { v: v[1], dp: 3, tol: fair(v[1], 3) }, { v: v[2], dp: 1, tol: fair(v[2], 1) }]; };
      if (!same(a) || !same(b)) again();                                   // the rounded hydraulic radius leads to the same stress
      const line = function (w, h, v) { return tex('P = ' + w + ' + 2 \\times ' + fx(h, 1) + ' = ' + fx(v[0], 1)) + ' m, ' + tex('R = ' + fx(A, 1) + '/' + fx(v[0], 1) + ' = ' + fx(v[1], 3)) + ' m and ' + tex('\\tau = 1000 \\times 9.81 \\times ' + fx(v[1], 3) + ' \\times ' + S + ' = ' + fx(v[2], 1)) + ' Pa'; };
      return tb({ prompt: r.pick(['A wide, shallow river and a narrow canal beside it', 'A natural channel and the straight channel dug to replace it']) + ' run down the same slope of ' + S + ', and the water in each fills the same cross-section area, ' + fx(A, 1) + ' m². Both cross-sections are rectangles. ' + s5Water + ' Fill in the wetted perimeter to one decimal place, the hydraulic radius to three decimal places and the mean bed shear stress in pascals to one decimal place.',
        header: ['Channel', 'Wetted perimeter (m)', 'Hydraulic radius (m)', 'Shear stress (Pa)'],
        rows: [[w1 + ' m wide, ' + fx(h1, 1) + ' m deep'].concat(cells(a)), [w2 + ' m wide, ' + fx(h2, 1) + ' m deep'].concat(cells(b))],
        hints: ['The wetted perimeter is the length of bed and banks that the water touches: the bottom and two sides, not the surface.', 'The hydraulic radius is ' + tex('R = A/P') + ', and the mean shear stress is ' + tex('\\tau = \\rho g R S') + '.'],
        why: 'The wide channel: ' + line(w1, h1, a) + '. The narrow one: ' + line(w2, h2, b) + '. The same water touches less bed and bank in the narrow channel, so each square meter there feels more drag.',
        meta: { kind: kind, py: '[f(w, h) for w, h in ((' + w1 + ', ' + h1 + '), (' + w2 + ', ' + h2 + ')) for f in (lambda w, h: w + 2 * h, lambda w, h: 1 / (1 / h + 2 / w), lambda w, h: earth.bed_shear(1 / (1 / h + 2 / w), ' + S + ') * 9.81 / earth.GRAVITY)]' } });
    }
    if (kind === 'depth to move the bed') {
      const q = r.pick(s5Beds), t = r.int(q[1][0], q[1][1]), fall = roundTo(t / (9.81 * r.step(0.7, 2.8, 0.1)), 1), h = t / (9.81 * fall);
      if (fall < 0.2 || h < 0.5 || h > 3.4) again();
      return num({ prompt: 'The bed of a wide river is covered with ' + q[0] + '. Stones of this size begin to move when the shear stress on the bed reaches ' + t + ' Pa. The river falls ' + fx(fall, 1) + ' m in each kilometer. In so wide a channel the hydraulic radius is nearly equal to the depth. ' + s5Water + ' How deep must the water be for the bed to begin to move? Answer in meters to two decimal places.',
        answer: h, dp: 2, unit: 'm', hints: ['Shear stress on the bed grows with depth and with slope. The slope here is a number without units: the fall divided by the distance, both in meters.', 'Solve ' + tex('\\tau = \\rho g h S') + ' for the depth.'],
        why: 'The slope is ' + tex(fx(fall, 1) + '/1000 = ' + fx(fall / 1000, 4)) + ', so ' + tex('h = \\dfrac{' + t + '}{1000 \\times 9.81 \\times ' + fx(fall / 1000, 4) + '} = ' + fx(h, 2)) + ' m. On a slope half as steep the river would have to run twice as deep to move the same stones.',
        meta: { kind: kind, py: t + ' / (earth.bed_shear(1, ' + fall + ' / 1000) * 9.81 / earth.GRAVITY)' } });
    }
    // one river of middling depth and slope, one steep and shallow, one deep and flat, one very wide
    const c = [[r.int(11, 19), r.step(1.7, 2.5, 0.1), r.step(2.2, 3.4, 0.1)], [r.int(6, 12), r.step(0.4, 0.7, 0.1), r.step(4.6, 7.5, 0.1)], [r.int(30, 52), r.step(3.8, 5.6, 0.1), r.step(0.3, 0.6, 0.1)], [r.int(85, 140), r.step(1.1, 1.6, 0.1), r.step(0.8, 1.4, 0.1)]];
    const tau = c.map(function (x) { return 9.81 * x[0] * x[1] / (x[0] + 2 * x[1]) * x[2]; }), text = function (x) { return x[0] + ' m wide and ' + fx(x[1], 1) + ' m deep, falling ' + fx(x[2], 1) + ' m in each kilometer'; }, R0 = c[0][0] * c[0][1] / (c[0][0] + 2 * c[0][1]);
    if (tau.slice(1).some(function (v) { return v > 0.85 * tau[0]; }) || fx(9.81 * roundTo(R0, 3) * c[0][2], 0) !== fx(tau[0], 0)) again();
    return mc(r, { prompt: r.pick(['Four rivers run full to their banks after rain.', 'Four rivers are in flood and just fill their channels.']) + ' Each channel is nearly a rectangle. ' + s5Water + ' In which river is the mean shear stress on the bed and banks greatest?',
      right: text(c[0]), wrong: c.slice(1).map(text),
      hints: ['Neither the depth nor the slope decides alone. The stress goes with the two multiplied together.', tex('\\tau = \\rho g R S') + ', where the hydraulic radius ' + tex('R') + ' is the cross-section area divided by the wetted perimeter, width plus twice the depth.'],
      why: 'In the river ' + c[0][0] + ' m wide ' + tex('R = \\dfrac{' + c[0][0] + ' \\times ' + fx(c[0][1], 1) + '}{' + c[0][0] + ' + 2 \\times ' + fx(c[0][1], 1) + '} = ' + fx(R0, 3)) + ' m and ' + tex('\\tau = 1000 \\times 9.81 \\times ' + fx(R0, 3) + ' \\times ' + fx(c[0][2] / 1000, 4) + ' = ' + fx(tau[0], 0)) + ' Pa. The steepest river is so shallow that it reaches only ' + fx(tau[1], 0) + ' Pa, the deepest is so flat that it reaches ' + fx(tau[2], 0) + ' Pa, and the widest reaches ' + fx(tau[3], 0) + ' Pa.',
      meta: { kind: kind } });
  };

  // rivers in flood: [name, discharge in m3/s, fall in m per km, width in m]
  const s5Floods = [['A mountain river in flood', [40, 180, 5], [8, 24, 0.5], [12, 30, 1]], ['A river in flood among foothills', [150, 600, 10], [2, 6, 0.1], [32, 80, 1]], ['A river in flood on a broad plain', [400, 2400, 50], [0.2, 0.9, 0.1], [90, 260, 5]]];
  const s5Dated = function (ka) { return ka <= 42 ? 'Charcoal in the gravel has a calibrated radiocarbon age of ' + s5Num(1000 * ka) + ' years. ' : 'Luminescence shows that sand in the gravel was buried ' + s5Num(1000 * ka) + ' years ago. '; };

  G['S5-05'] = function (r) {
    const kind = r.pick(['power on the bed', 'cutting rate', 'steady cutting', 'down the river', 'fastest interval']);
    if (kind === 'power on the bed') {
      const q = r.pick(s5Floods), Q = r.step.apply(null, q[1]), fall = r.step.apply(null, q[2]), w = r.step.apply(null, q[3]), p = 9.81 * Q * fall / w;
      if (Q / w < 2 || Q / w > 14) again();
      return num({ prompt: q[0] + ' carries ' + s5Num(Q) + ' m³/s through a channel ' + w + ' m wide that falls ' + fx(fall, 1) + ' m in each kilometer. ' + s5Water + ' How much power does the falling water spend on each square meter of the bed? Answer in W/m² to three significant figures.',
        answer: p, sf: 3, unit: 'W/m²', hints: ['Find the power along one meter of the river first: the weight of the water that passes in a second, times the drop in that meter.', 'That is ' + tex('\\Omega = \\rho g Q S') + ' in watts for each meter of length. Spread it over the width of the bed.'],
        why: tex('\\dfrac{\\rho g Q S}{w} = \\dfrac{1000 \\times 9.81 \\times ' + s5Tex(Q) + ' \\times ' + fx(fall / 1000, 4) + '}{' + w + '} = ' + s5Sf(p)) + ' W/m². If a gorge squeezed the same flood to half the width at the same slope, each square meter of its bed would take twice the power.',
        meta: { kind: kind, py: 'earth.stream_power(' + Q + ', ' + fall + ' / 1000) * 9.81 / earth.GRAVITY / ' + w } });
    }
    if (kind === 'cutting rate') {
      const ka = r.int(14, 230), rock = Math.round(ka * r.pick([0.12, 0.16, 0.2, 0.26, 0.33, 0.42, 0.55, 0.7, 0.9])), cap = r.int(2, 8), rate = rock / ka;
      if (rock < 5 || rock > 95 || rate < 0.105) again();
      return num({ prompt: 'A flat terrace stands ' + (rock + cap) + ' m above the bed of a river that flows on bare rock. The uppermost ' + cap + ' m of the terrace are river gravel, and the rest is rock. ' + s5Dated(ka) + 'How fast has the river cut into the rock since it left the gravel behind? Answer in mm per year to two decimal places.',
        answer: rate, dp: 2, unit: 'mm/yr', hints: ['When the gravel was laid down, the river flowed over the rock just beneath it. How far below that surface is the bed now?', 'Divide the depth of rock that was cut by the age. One meter in 1,000 years is 1 mm per year.'],
        why: 'The river has cut ' + tex((rock + cap) + ' - ' + cap + ' = ' + rock) + ' m of rock, and ' + tex('\\dfrac{' + s5Tex(1000 * rock) + '\\ \\text{mm}}{' + s5Tex(1000 * ka) + '\\ \\text{years}} = ' + fx(rate, 2)) + ' mm per year. Taking the whole height of the terrace would count the gravel as rock and give ' + fx((rock + cap) / ka, 2) + ' mm per year.',
        meta: { kind: kind, py: '1000 * (' + (rock + cap) + ' - ' + cap + ') / ' + 1000 * ka } });
    }
    if (kind === 'steady cutting') {
      const a1 = r.int(18, 140), h1 = Math.round(a1 * r.pick([0.15, 0.2, 0.28, 0.36, 0.45, 0.6, 0.8])), byAge = r.int(0, 1) === 1, h2 = Math.round(h1 * r.step(1.4, 2.8, 0.1)), a2 = byAge ? a1 * h2 / h1 : Math.round(a1 * r.step(1.3, 2.6, 0.05)), high = h1 * a2 / a1;
      if (h1 < 8 || h2 > 160 || a2 > 380 || high > 160) again();
      const given = r.pick(['Two terraces stand above a river that is cutting down into rock.', 'A river in a rising mountain range has left two terraces on the side of its valley.']) + ' The rock surface of the lower one is ' + h1 + ' m above the river bed, and ' + s5Num(1000 * a1) + ' years have passed since the river flowed there. ';
      return num({ prompt: given + (byAge ? 'The rock surface of the higher one is ' + h2 + ' m above the bed, and nothing on it can be dated. If the river has cut down at one steady rate, for how long has the higher terrace been dry? Answer in thousands of years, to the nearest whole number.'
          : 'The higher one is ' + s5Num(1000 * a2) + ' years old, but a landslide hides its rock surface. If the river has cut down at one steady rate, how high above the bed should that surface be? Answer to the nearest meter.'),
        answer: byAge ? a2 : high, dp: 0, unit: byAge ? 'thousand years' : 'm', hints: ['What does the lower terrace tell you about the rate of cutting?', byAge ? 'At one steady rate the time grows in proportion to the height.' : 'At one steady rate the height grows in proportion to the time.'],
        why: byAge ? tex(a1 + ' \\times \\dfrac{' + h2 + '}{' + h1 + '} = ' + fx(a2, 0)) + ' thousand years, at a steady ' + fx(h1 / a1, 2) + ' mm per year. Rivers often cut in bursts, so an age like this is an estimate and not a date.'
          : tex(h1 + ' \\times \\dfrac{' + a2 + '}{' + a1 + '} = ' + fx(high, 0)) + ' m, at a steady ' + fx(h1 / a1, 2) + ' mm per year. If drilling found the surface at another height, the river did not cut at one steady rate.',
        meta: { kind: kind, py: byAge ? h2 + ' / (' + h1 + ' / ' + a1 + ')' : a2 + ' / (' + a1 + ' / ' + h1 + ')' } });
    }
    if (kind === 'down the river') {
      const k = r.step(2.8, 4.2, 0.2), reach = [['In the mountains', r.int(4, 18), r.step(12, 36, 1)], ['In the foothills', r.int(35, 110), r.step(2.5, 7.5, 0.5)], ['On the plain', r.step(180, 700, 10), r.step(0.2, 0.8, 0.1)]].map(function (x) { return x.concat(Math.round(k * Math.sqrt(x[1]))); });
      const W = reach.map(function (x) { return 9.81 * x[1] * x[2]; }), u = W.map(function (p, i) { return p / reach[i][3]; }), top = W.indexOf(Math.max.apply(null, W));
      if (W.some(function (p, i) { return i !== top && p > 0.93 * W[top]; }) || u[0] < 1.05 * u[1] || u[1] < 1.05 * u[2]) again();
      return tb({ prompt: r.pick(['A river gathers water on its way down while its slope falls off. Three reaches are measured on one day. ', 'Three reaches of one river are surveyed on the same day, from its upper valley to the plain. ']) + s5Water + ' Fill in the stream power for each meter of channel length, to the nearest whole number, and the power on each square meter of bed, to one decimal place.',
        header: ['Reach', 'Discharge (m³/s)', 'Fall (m per km)', 'Width (m)', 'Power per meter of length (W/m)', 'Power on the bed (W/m²)'],
        rows: reach.map(function (x, i) { return [x[0], String(x[1]), fx(x[2], 1), String(x[3]), { v: W[i], dp: 0, tol: fair(W[i], 0) }, { v: u[i], dp: 1, tol: fair(u[i], 1) }]; }),
        hints: ['Turn each fall into a slope without units: meters down for each meter along.', 'The power per meter of length is ' + tex('\\Omega = \\rho g Q S') + '. Divide it by the width for the power on the bed.'],
        why: reach.map(function (x, i) { return x[0] + ', ' + tex('9810 \\times ' + x[1] + ' \\times ' + fx(x[2] / 1000, 4) + ' = ' + s5Tex(W[i])) + ' W/m, which over a width of ' + x[3] + ' m is ' + fx(u[i], 1) + ' W/m²'; }).join('. ') + '. ' +
          (top === 0 ? 'The mountain reach leads on both counts: its steep slope outweighs its small flow.' : (top === 1 ? 'The middle reach has the most power for each meter of its length, because it already has much water and still a good slope' : 'The reach on the plain has the most power for each meter of its length, because of its great flow') + ', yet each square meter of bed is worked hardest upstream, where the channel is steep and narrow.'),
        meta: { kind: kind, py: '[v for q, s, w in (' + reach.map(function (x) { return '(' + x[1] + ', ' + x[2] + ', ' + x[3] + ')'; }).join(', ') + ') for v in (q * s * 9.81, q / w * s * 9.81)]' } });
    }
    // heights and ages from the top of the flight down to the river; the fastest interval is neither the highest step nor the longest wait
    const ages = [r.int(118, 178), r.int(66, 98), r.int(38, 52), r.int(12, 24), 0], rates = r.shuffle([r.step(0.16, 0.3, 0.02), r.step(0.36, 0.5, 0.02), r.step(0.56, 0.7, 0.02), r.step(0.95, 1.3, 0.05)]), step = rates.map(function (v, i) { return Math.round(v * (ages[i] - ages[i + 1])); }), rate = step.map(function (d, i) { return d / (ages[i] - ages[i + 1]); });
    const best = rate.indexOf(Math.max.apply(null, rate)), high = [0, 1, 2, 3].map(function (i) { return step.slice(i).reduce(function (a, b) { return a + b; }, 0); }), mean = high.map(function (h, i) { return h / ages[i]; }), when = function (i) { return i < 3 ? 'Between ' + s5Num(1000 * ages[i]) + ' and ' + s5Num(1000 * ages[i + 1]) + ' years ago' : 'In the last ' + s5Num(1000 * ages[3]) + ' years'; };
    if (best === step.indexOf(Math.max.apply(null, step)) || rate.some(function (v, i) { return i !== best && v > 0.8 * rate[best]; }) || step.some(function (d) { return d < 4; })) again();
    return mc(r, { prompt: r.pick(['Four rock terraces step down to a river.', 'A gorge has four rock terraces on one side, one above the other.']) + ' Their rock surfaces stand ' + s5And(high.map(String)) + ' m above the river bed, and the river left them ' + s5And(ages.slice(0, 4).map(function (a) { return s5Num(1000 * a); })) + ' years ago, in the same order. When did the river cut down fastest?',
      right: when(best), wrong: [0, 1, 2, 3].filter(function (i) { return i !== best; }).map(when),
      hints: ['The height and the age of one terrace give only an average rate since that time. Look at the steps between one terrace and the next.', 'For each step divide the difference in height by the difference in age. The lowest step ends at the river bed today.'],
      why: 'From the oldest step to the youngest the rates are ' + s5And(step.map(function (d, i) { return tex(d + '/' + (ages[i] - ages[i + 1]) + ' = ' + fx(rate[i], 2)); })) + ' m per thousand years, which is the same as mm per year. The greatest drop, ' + Math.max.apply(null, step) + ' m, took so long that it is not the fastest.',
      meta: { kind: kind } });
  };

  const s5Finds = ['Charcoal from a hearth under river gravel', 'A log at the base of a landslide', 'Peat from the bottom of a bog', 'A twig from the lowest mud of a lake'];
  // beryllium-10 atoms formed in a gram of quartz in a year, by height
  const s5Sites = [['near sea level', [4.2, 4.9, 0.1]], ['at 1,000 m above sea level', [8.6, 10.2, 0.1]], ['at 2,000 m above sea level', [17.5, 20.5, 0.1]], ['at 3,000 m above sea level', [32, 38, 0.5]]];
  const s5Slow = 'Beryllium-10 decays too slowly to matter here.';

  G['S5-11'] = function (r) {
    const kind = r.pick(['radiocarbon age', 'modern carbon', 'exposure age', 'boulders on a moraine', 'oldest moraine']);
    if (kind === 'radiocarbon age') {
      const F = roundTo(Math.exp(-r.int(1100, 29000) / 8033), 4), t = E().radiocarbonAge(F);
      return num({ prompt: r.pick(s5Finds) + ' holds ' + fx(F, 4) + ' times as much carbon-14, for the same amount of carbon, as the modern standard. By agreement, conventional radiocarbon ages use a mean life of 8,033 years for carbon-14. What is the conventional radiocarbon age of the sample? Answer in years, to the nearest 10 years.',
        answer: t, near: 10, unit: 'years', hints: ['Once a plant dies it takes in no more carbon-14, and what it holds falls off exponentially.', tex('F = e^{-t/8033}') + ', so ' + tex('t = -8033\\ln F') + '.'],
        why: tex('t = -8033 \\ln ' + fx(F, 4) + ' = ' + s5Tex(10 * Math.round(t / 10))) + ' years before 1950. This is not yet a calendar age: the air has not always held the same share of carbon-14, so the result must still be calibrated.',
        meta: { kind: kind, py: 'earth.radiocarbon_age(' + F + ')' } });
    }
    if (kind === 'modern carbon') {
      const T = r.step(12000, 42000, 500), m = r.pick([1, 2, 3, 4, 5, 6, 8]), F0 = Math.exp(-T / 8033), F = m / 100 + (1 - m / 100) * F0, t = E().radiocarbonAge(F);
      if (T - t < 400 || sg(m / 100 + (1 - m / 100) * Number(F0.toPrecision(4)), 4) !== sg(F, 4) || s5Three(E().radiocarbonAge(Number(F.toPrecision(4)))) !== s5Three(t)) again();
      return num({ prompt: r.pick(['Charcoal', 'Wood', 'Peat']) + ' with a true radiocarbon age of ' + s5Num(T) + ' years has been spoiled by ' + r.pick(['young rootlets', 'mold that grew on it in storage', 'plant acids that seeped down from the soil']) + ', and ' + m + '% of the carbon in the sample is now modern. Radiocarbon ages use a mean life of 8,033 years, and modern carbon has ' + tex('F = 1') + '. What radiocarbon age will the laboratory report? Answer in years to three significant figures.',
        answer: t, sf: 3, unit: 'years', hints: ['Work with the carbon-14 and not with the ages. How much of the modern amount does the old carbon still hold?', 'Mix the two in proportion, ' + tex('F = ' + fx(m / 100, 2) + ' \\times 1 + ' + fx(1 - m / 100, 2) + ' \\times F_\\text{old}') + ', and turn the mixture into an age with ' + tex('t = -8033\\ln F') + '.'],
        why: 'The old carbon still holds ' + tex('e^{-' + T + '/8033} = ' + sg(F0, 4)) + ' of the modern amount, so ' + tex('F = ' + fx(m / 100, 2) + ' + ' + fx(1 - m / 100, 2) + ' \\times ' + sg(F0, 4) + ' = ' + sg(F, 4)) + ' and ' + tex('t = -8033 \\ln ' + sg(F, 4) + ' = ' + s5Tex(s5Three(t))) + ' years. That is about ' + s5Num(Number((T - t).toPrecision(2))) + ' years too young. The older the sample, the more damage a little modern carbon does.',
        meta: { kind: kind, py: '-8033 * (math.log(' + m + ' * math.exp(' + T + ' / 8033) + 100 - ' + m + ') - math.log(100)) + ' + T } });
    }
    const site = r.pick(s5Sites), P = r.step.apply(null, site[1]);
    if (kind === 'exposure age') {
      const q = r.pick([['a granite boulder on the crest of a moraine', 'The boulder has not worn down since the glacier left it.', 'How long has the boulder been exposed?'], ['a ledge of bedrock that a glacier scraped clean', 'The ledge has not worn down since the ice melted.', 'How long ago did the ice melt from it?'], ['a cobble on an old river terrace', '', 'How long ago was the terrace left dry?']]);
      const T = q[1] ? r.step(9.5, 23, 0.1) : r.step(14, 46, 0.1), old = q[1] ? 0 : s5Three(1000 * P * r.step(1.2, 4, 0.1)), N = s5Three(1000 * P * T + old), t = (N - old) / P / 1000;
      return num({ prompt: 'Quartz from the top of ' + q[0] + ', ' + site[0] + ', holds ' + tex(tsg(N, 3)) + ' atoms of beryllium-10 per gram. At that height ' + fx(P, 1) + ' atoms form in each gram every year. ' + (q[1] || 'Cobbles in the river bed today already hold ' + tex(tsg(old, 3)) + ' atoms per gram, gathered while they lay on the slopes upstream, and those on the terrace began with as many. The terrace has not worn down.') + ' ' + s5Slow + ' ' + q[2] + ' Answer in thousands of years to one decimal place.',
        answer: t, dp: 1, unit: 'thousand years', hints: [q[1] ? 'Cosmic rays make beryllium-10 in quartz at the surface, at a steady rate. The atoms are the ticks of a clock.' : 'Which of the atoms formed after the cobble came to rest on the terrace?', 'The time is the number of atoms gained at the surface divided by the number formed each year, ' + tex('t = N/P') + '.'],
        why: tex(q[1] ? 't = \\dfrac{' + tsg(N, 3) + '}{' + fx(P, 1) + '} = ' + s5Tex(10 * Math.round(100 * t)) : 't = \\dfrac{' + tsg(N, 3) + ' - ' + tsg(old, 3) + '}{' + fx(P, 1) + '} = ' + s5Tex(10 * Math.round(100 * t))) + ' years, or ' + fx(t, 1) + ' thousand years. ' + (q[1] ? 'If the surface has worn down after all, atoms were lost with the rock and the true age is greater.' : 'Counting the atoms that the cobble brought with it would make the terrace ' + fx(N / P / 1000, 1) + ' thousand years old.'),
        meta: { kind: kind, py: '(' + N / 1000 + ' - ' + old / 1000 + ') / ' + P } });
    }
    if (kind === 'boulders on a moraine') {
      const T = r.step(11.5, 24, 0.1), odd = r.int(0, 3), late = r.int(0, 1) === 1, N = [0, 1, 2, 3].map(function (i) { return s5Three(1000 * P * T * (i === odd ? (late ? r.step(0.42, 0.66, 0.02) : r.step(1.5, 2.1, 0.05)) : r.step(0.95, 1.05, 0.01))); });
      const t = N.map(function (n) { return n / P / 1000; }), kept = t.filter(function (x, i) { return i !== odd; }), mean = (kept[0] + kept[1] + kept[2]) / 3;
      if (Math.max.apply(null, kept) - Math.min.apply(null, kept) < 0.3 || fx(kept.reduce(function (a, x) { return a + roundTo(x, 1); }, 0) / 3, 1) !== fx(mean, 1)) again();
      const q = r.pick([['on the crest of one moraine', 'long after the glacier left', 'before the glacier picked it up'], ['on the deposit of one ancient rockslide', 'long after the slide', 'before it fell']]);
      return tb({ prompt: 'Four boulders ' + q[0] + ', ' + site[0] + ', are sampled for beryllium-10. At that height ' + fx(P, 1) + ' atoms form in each gram of quartz every year. ' + s5Slow + ' Three of the boulders agree within about a tenth of their age and one does not. Fill in the exposure ages without erosion and the mean age of the three that agree, in thousands of years to one decimal place.',
        header: ['Boulder', 'Beryllium-10 (atoms per gram)', 'Exposure age (thousand years)'],
        rows: N.map(function (n, i) { return ['Boulder ' + (i + 1), tex(tsg(n, 3)), { v: t[i], dp: 1, tol: fair(t[i], 1) }]; }).concat([['Mean of the three that agree', '', { v: mean, dp: 1, tol: 0.1 }]]),
        hints: ['Each boulder is a clock of its own: divide its atoms by the number formed in a year.', 'Leave out the boulder that does not fit before you take the mean.'],
        why: 'The ages ' + tex('N/P') + ' are ' + s5And(t.map(function (x) { return fx(x, 1); })) + ' thousand years, and ' + tex('(' + kept.map(function (x) { return fx(x, 1); }).join(' + ') + ')/3 = ' + fx(mean, 1)) + ' thousand years. ' + (late ? 'The young one may have rolled over or come out of the soil ' + q[1] + '.' : 'The old one may have stood in the open on a cliff ' + q[2] + ', and brought atoms with it.'),
        meta: { kind: kind, py: '(lambda a: a + [(sum(a) - a[' + odd + ']) / 3])([n / ' + P + ' for n in (' + N.map(function (n) { return n / 1000; }).join(', ') + ')])' } });
    }
    // high places make atoms fast, so the moraine with the most atoms is not the oldest, and neither is the one where they form most slowly
    const m = [[1, r.step(19, 26, 0.1)], [3, r.step(8.5, 12, 0.1)], [0, r.step(10.5, 15.5, 0.1)], [2, r.step(12, 16, 0.1)]].map(function (x) { const p = r.step.apply(null, s5Sites[x[0]][1]), n = s5Three(1000 * p * x[1]); return { p: p, n: n, t: n / p / 1000 }; }), say = function (x) { return tex(tsg(x.n, 3)) + ' atoms per gram, where ' + fx(x.p, 1) + ' form each year'; };
    if (m[1].n < 1.1 * Math.max(m[0].n, m[3].n)) again();
    return mc(r, { prompt: r.pick(['Glaciers left four moraines at different heights in one mountain range.', 'Four moraines lie at different heights between a coast and the mountains behind it.']) + ' Boulders on each are measured for beryllium-10, which cosmic rays make in quartz at the surface, faster at greater height. The boulders have not worn down. ' + s5Slow + ' Which moraine is the oldest?',
      right: say(m[0]), wrong: m.slice(1).map(say),
      hints: ['A bucket under a fast tap fills sooner than one under a slow tap. What do you need besides the number of atoms?', 'The exposure age is ' + tex('t = N/P') + ', the atoms per gram divided by the atoms formed in a gram each year.'],
      why: 'The oldest has ' + tex('\\dfrac{' + tsg(m[0].n, 3) + '}{' + fx(m[0].p, 1) + '} = ' + s5Tex(100 * Math.round(10 * m[0].t))) + ' years. The moraine with the most atoms gives ' + s5Num(100 * Math.round(10 * m[1].t)) + ' years, because they form fast there. The one where they form most slowly gives ' + s5Num(100 * Math.round(10 * m[2].t)) + ' years, and the other ' + s5Num(100 * Math.round(10 * m[3].t)) + ' years.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S6, geochemistry and geochronology: carbonate waters, saturation indexes, isochrons, uranium-lead ages, stable isotopes
  // ---------------------------------------------------------------------------------------------------------------------
  const s6I = function (s) { return '\\mathrm{' + s + '}'; }, s6Ion = function (s) { return tex(s6I(s)); };                         // an ion or a mineral, inside math and as text
  const s6Three = function (x) { return Number(x.toPrecision(3)); }, s6Four = function (x) { return Number(x.toPrecision(4)); };
  const s6Txt = function (x) { return Math.abs(x) < 1000 ? sg(x, 3) : s6Three(x).toLocaleString('en-US'); }, s6Tex = function (x) { return s6Txt(x).replace(/,/g, Math.abs(x) < 9995 ? '' : '{,}'); };   // three figures: 427, or 1,640 in text and 1640 in math
  const s6Par = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };                                             // a number inside a formula
  const s6And = function (a) { return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  const s6Two = function (lg) { return Number(Math.pow(10, lg).toPrecision(2)); };                                              // an activity with two figures from its logarithm
  const s6Same = 'Take activities as equal to concentrations.';
  // waters in balance with a gas: [where, pressure of carbon dioxide in atm]
  const s6Gas = [['A spring rises from limestone under a forest, where the soil air is rich in carbon dioxide.', [0.012, 0.036, 0.002]], ['A well draws water from chalk under dry grassland.', [0.003, 0.009, 0.001]], ['A clear stream has come to balance with the open air.', [0.00043, 0.00043, 1]]];
  const s6Bodies = [['Stream from a peat bog', [5.2, 5.9, 0.1], [0.4, 1.2, 0.1]], ['Well in sandstone', [6.2, 6.9, 0.1], [1.5, 4, 0.1]], ['Spring in limestone', [7, 7.7, 0.1], [3, 6.5, 0.1]]];
  // analyses: [where, calcium, magnesium and sodium in mmol/L, share of sulfate and of chloride in the negative charge]
  const s6Waters = [['a spring in limestone', [1.2, 2.6], [0.15, 0.7], [0.1, 0.5], [0.04, 0.12], [0.03, 0.08]], ['a well in gravel below a granite ridge', [0.3, 0.9], [0.1, 0.4], [0.4, 1.2], [0.06, 0.18], [0.06, 0.16]],
    ['a well in shale with a little pyrite', [1.4, 2.8], [0.6, 1.6], [0.8, 2.4], [0.3, 0.55], [0.05, 0.12]], ['a well close to a salt marsh', [0.8, 1.8], [0.6, 1.6], [4, 12], [0.08, 0.14], [0.5, 0.66]]];
  // an analysis whose negative charge is the positive one times (1 - e)/(1 + e), in whole hundredths of a mmol/L
  const s6Analysis = function (r, e) {
    const q = r.pick(s6Waters), d = function (a) { return r.step(a[0], a[1], 0.01); }, ca = d(q[1]), mg = d(q[2]), na = d(q[3]), C = 2 * ca + 2 * mg + na, A = C * (1 - e) / (1 + e), so = roundTo(A * d(q[4]) / 2, 2), cl = roundTo(A * d(q[5]), 2), hc = roundTo(A - 2 * so - cl, 2);
    return { where: q[0], ca: ca, mg: mg, na: na, so: so, cl: cl, hc: hc, C: C, A: hc + 2 * so + cl };
  };

  G['S6-03'] = function (r) {
    const kind = r.pick(['pH', 'species', 'ion balance', 'missing ion', 'most carbon dioxide']);
    const gas = 'At 25 °C ' + tex('[' + s6I('H_2CO_3^*') + '] = K_\\mathrm{H}\\,p_{' + s6I('CO_2') + '}') + ' with ' + tex('K_\\mathrm{H} = 10^{-1.47}') + ' mol/(L atm), and ' + tex('K_1 = [' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']/[' + s6I('H_2CO_3^*') + '] = 10^{-6.35}') + ', where ' + s6Ion('H_2CO_3^*') + ' stands for all the dissolved carbon dioxide.';
    if (kind === 'pH') {
      const q = r.pick(s6Gas), p = r.step.apply(null, q[1]), h = Number((1000 * Math.cbrt(2 * Math.pow(10, -5.97) * p) * r.step(0.55, 1.05, 0.05)).toPrecision(2)), acid = Math.pow(10, -1.47) * p, pH = 7.82 + Math.log10(h / 1000 / p), pt = p < 0.001 ? '0.00043' : sg(p, 2);
      if (fx(6.35 + Math.log10(h / 1000 / s6Four(acid)), 2) !== fx(pH, 2)) again();
      return num({ prompt: q[0] + ' The carbon dioxide in the water is in balance with a gas pressure of ' + pt + ' atm, and the water holds ' + sg(h, 2) + ' mmol/L of bicarbonate. ' + gas + ' ' + s6Same + ' What is the pH of the water? Answer to two decimal places.',
        answer: pH, dp: 2, tol: 0.01, unit: '', hints: ['How much dissolved carbon dioxide does that pressure of gas keep in the water?', 'Solve the expression for ' + tex('K_1') + ' for ' + tex('[' + s6I('H^+') + ']') + ', with both concentrations in mol/L, and take the negative logarithm.'],
        why: tex('[' + s6I('H_2CO_3^*') + '] = 10^{-1.47} \\times ' + pt + ' = ' + tsg(acid, 4)) + ' mol/L, so ' + tex('\\mathrm{pH} = 6.35 + \\log\\dfrac{' + tsg(h / 1000, 2) + '}{' + tsg(acid, 4) + '} = ' + fx(pH, 2)) + '. ' + (p > 0.001 ? 'In the open air, where the pressure is only about 0.0004 atm, this water would give off carbon dioxide and its pH would rise.' : 'Water in a soil meets many times this pressure of carbon dioxide and is more acid for it.'),
        meta: { kind: kind, py: '-math.log10(10 ** -6.35 * 10 ** -1.47 * ' + p + ' / ' + h + ' * 1000)' } });
    }
    if (kind === 'species') {
      const w = r.shuffle(s6Bodies).slice(0, 2).map(function (q) { return [q[0], r.step.apply(null, q[1]), r.step.apply(null, q[2])]; }).sort(function (a, b) { return a[1] - b[1]; }), lake = ['Soda lake', r.step(9.4, 10.5, 0.1), r.int(20, 90)], little = 'very little';
      const x = w.map(function (q) { return Math.pow(10, q[1] - 6.35); }), y = Math.pow(10, lake[1] - 10.33), cell = function (v, d) { return { v: v, dp: d, tol: fair(v, d) }; };
      if (w.some(function (q, i) { return q[2] * Math.min(1, x[i]) / (1 + x[i]) < 0.1 || fx(q[2] / (1 + s6Four(x[i])), 2) !== fx(q[2] / (1 + x[i]), 2); }) || fx(lake[2] / (1 + s6Four(y)), 1) !== fx(lake[2] / (1 + y), 1)) again();
      return tb({ prompt: 'Three waters at 25 °C are listed with their pH and all their dissolved inorganic carbon. Use ' + tex('K_1 = [' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']/[' + s6I('H_2CO_3^*') + '] = 10^{-6.35}') + ' and ' + tex('K_2 = [' + s6I('H^+') + '][' + s6I('CO_3^{2-}') + ']/[' + s6I('HCO_3^-') + '] = 10^{-10.33}') + '. ' + s6Same + ' Where a cell says that there is very little, leave that species out. Fill in the others in mmol/L, to two decimal places in the first two waters and to one in the lake.',
        header: ['Water', 'pH', 'All carbon (mmol/L)', s6Ion('H_2CO_3^*') + ' (mmol/L)', s6Ion('HCO_3^-') + ' (mmol/L)', s6Ion('CO_3^{2-}') + ' (mmol/L)'],
        rows: w.map(function (q, i) { return [q[0], fx(q[1], 1), fx(q[2], 1), cell(q[2] / (1 + x[i]), 2), cell(q[2] * x[i] / (1 + x[i]), 2), little]; }).concat([[lake[0], fx(lake[1], 1), String(lake[2]), little, cell(lake[2] / (1 + y), 1), cell(lake[2] * y / (1 + y), 1)]]),
        hints: ['Each constant gives the ratio of two neighbors at a known pH. Which pair matters in each water?', 'The ratio of bicarbonate to ' + s6Ion('H_2CO_3^*') + ' is ' + tex('10^{\\mathrm{pH} - 6.35}') + ', and that of carbonate to bicarbonate is ' + tex('10^{\\mathrm{pH} - 10.33}') + '. The two species of a pair add up to all the carbon.'],
        why: w.map(function (q, i) { return q[0] + ': the ratio of bicarbonate to ' + s6Ion('H_2CO_3^*') + ' is ' + tex('10^{' + fx(q[1], 1) + ' - 6.35} = ' + tsg(x[i], 4)) + ', so ' + s6Ion('H_2CO_3^*') + ' is ' + tex(fx(q[2], 1) + '/(1 + ' + tsg(x[i], 4) + ') = ' + fx(q[2] / (1 + x[i]), 2)) + ' and bicarbonate the rest, ' + fx(q[2] * x[i] / (1 + x[i]), 2) + '.'; }).join(' ') + ' Soda lake: the ratio of carbonate to bicarbonate is ' + tex('10^{' + fx(lake[1], 1) + ' - 10.33} = ' + tsg(y, 4)) + ', so bicarbonate is ' + tex(lake[2] + '/(1 + ' + tsg(y, 4) + ') = ' + fx(lake[2] / (1 + y), 1)) + ' and carbonate ' + fx(lake[2] * y / (1 + y), 1) + '. Bicarbonate is the main species between pH 6.35 and 10.33.',
        meta: { kind: kind, py: '[v for c, d in (' + w.map(function (q) { return '(' + q[2] + ', ' + q[1] + ' - 6.35)'; }).concat(['(' + lake[2] + ', ' + lake[1] + ' - 10.33)']).join(', ') + ') for v in (c / 2 * (1 - math.tanh(d * math.log(10) / 2)), c / 2 * (1 + math.tanh(d * math.log(10) / 2)))]' } });
    }
    if (kind === 'ion balance') {
      const a = s6Analysis(r, r.pick([-1, 1]) * r.step(1.2, 8.8, 0.1) / 100), err = 100 * (a.C - a.A) / (a.C + a.A);
      if (Math.abs(err) < 1 || Math.abs(Math.abs(err) - 5) < 0.3) again();
      return num({ prompt: 'An analysis of water from ' + a.where + ' gives, in mmol/L, ' + fx(a.ca, 2) + ' of ' + s6Ion('Ca^{2+}') + ', ' + fx(a.mg, 2) + ' of ' + s6Ion('Mg^{2+}') + ' and ' + fx(a.na, 2) + ' of ' + s6Ion('Na^+') + ', and ' + fx(a.hc, 2) + ' of ' + s6Ion('HCO_3^-') + ', ' + fx(a.so, 2) + ' of ' + s6Ion('SO_4^{2-}') + ' and ' + fx(a.cl, 2) + ' of ' + s6Ion('Cl^-') + '. The charge-balance error is ' + tex('100 \\times \\dfrac{\\text{cations} - \\text{anions}}{\\text{cations} + \\text{anions}}') + ' percent, with both sums in milliequivalents per liter. What is it here? Answer in percent to one decimal place. It is negative when the anions carry more charge.',
        answer: err, dp: 1, unit: '%', hints: ['Water carries no net charge, so the positive and the negative charges should be equal. A millimole of which ions carries two of them?', 'Multiply each concentration by the charge of its ion before you add.'],
        why: 'Cations: ' + tex('2 \\times ' + fx(a.ca, 2) + ' + 2 \\times ' + fx(a.mg, 2) + ' + ' + fx(a.na, 2) + ' = ' + fx(a.C, 2)) + ' meq/L. Anions: ' + tex(fx(a.hc, 2) + ' + 2 \\times ' + fx(a.so, 2) + ' + ' + fx(a.cl, 2) + ' = ' + fx(a.A, 2)) + ' meq/L. The error is ' + tex('100 \\times \\dfrac{' + fx(a.C, 2) + ' - ' + fx(a.A, 2) + '}{' + fx(a.C + a.A, 2) + '} = ' + fx(err, 1)) + '%. ' + (Math.abs(err) < 5 ? 'Many laboratories accept an error of up to about 5%.' : 'Beyond about 5% many laboratories repeat the analysis or look for an ion that was left out.'),
        meta: { kind: kind, py: '200 / (1 + (' + a.hc + ' + 2 * ' + a.so + ' + ' + a.cl + ') / (2 * (' + a.ca + ' + ' + a.mg + ') + ' + a.na + ')) - 100' } });
    }
    if (kind === 'missing ion') {
      const a = s6Analysis(r, 0), m = r.pick([['sulfate', 'SO_4^{2-}', 2, 96.06], ['sodium', 'Na^+', 1, 22.99], ['chloride', 'Cl^-', 1, 35.45]]), plus = m[0] === 'sodium', have = plus ? 2 * a.ca + 2 * a.mg : a.hc + (m[0] === 'sulfate' ? a.cl : 2 * a.so), other = plus ? a.A : a.C, gap = other - have, mg = gap / m[2] * m[3];
      if (gap < 0.3 * m[2]) again();
      const cat = [[a.ca, 'Ca^{2+}'], [a.mg, 'Mg^{2+}'], [a.na, 'Na^+']], an = [[a.hc, 'HCO_3^-'], [a.so, 'SO_4^{2-}'], [a.cl, 'Cl^-']], list = cat.concat(an).filter(function (x) { return x[1] !== m[1]; }).map(function (x) { return fx(x[0], 2) + ' of ' + s6Ion(x[1]); });
      const sumTex = function (xs) { return xs.filter(function (x) { return x[1] !== m[1]; }).map(function (x) { return (/2[+-]/.test(x[1]) ? '2 \\times ' : '') + fx(x[0], 2); }).join(' + '); };
      return num({ prompt: 'An analysis of water from ' + a.where + ' gives, in mmol/L, ' + s6And(list) + '. The ' + m[0] + ', ' + s6Ion(m[1]) + ', was not measured. If the other numbers are right and nothing else is missing, how much ' + m[0] + ' does the water hold? Its molar mass is ' + fx(m[3], 2) + ' g/mol. Answer in mg/L to three significant figures.',
        answer: mg, sf: 3, unit: 'mg/L', hints: ['The positive and the negative charges must be equal. Add up both sides, counting two charges for each millimole of an ion that carries two.', 'What is missing on one side is the charge of the ' + m[0] + '. Turn that charge into mmol/L and then into mg/L.'],
        why: 'Cations: ' + tex(sumTex(cat) + ' = ' + fx(plus ? have : a.C, 2)) + ' meq/L. Anions: ' + tex(sumTex(an) + ' = ' + fx(plus ? a.A : have, 2)) + ' meq/L. The gap is ' + fx(gap, 2) + ' meq/L' + (m[2] === 2 ? ', which is ' + fx(gap / 2, 3) + ' mmol/L, because each ion carries two charges' : ', which is as many mmol/L') + '. So the water holds ' + tex(fx(gap / m[2], m[2] === 2 ? 3 : 2) + ' \\times ' + fx(m[3], 2) + ' = ' + s6Tex(mg)) + ' mg/L. An ion found this way takes on the errors of all the others.',
        meta: { kind: kind, py: '(' + (plus ? a.hc + ' + 2 * ' + a.so + ' + ' + a.cl + ' - 2 * (' + a.ca + ' + ' + a.mg + ')' : '2 * (' + a.ca + ' + ' + a.mg + ') + ' + a.na + ' - ' + a.hc + ' - ' + (m[0] === 'sulfate' ? a.cl : '2 * ' + a.so)) + ') * ' + m[3] + ' / ' + m[2] } });
    }
    // the most acid water holds little carbon, and the one richest in bicarbonate is hardly acid
    const w = [[r.step(6.8, 7.1, 0.1), r.step(4.4, 7, 0.1)], [r.step(5.9, 6.3, 0.1), r.step(0.2, 0.5, 0.1)], [r.step(7.7, 8.1, 0.1), r.step(8, 12, 0.1)], [r.step(7.3, 7.5, 0.1), r.step(1.8, 4, 0.1)]], ps = w.map(function (q) { return Math.pow(10, 7.82 - q[0]) * q[1] / 1000; }), say = function (q) { return 'pH ' + fx(q[0], 1) + ' with ' + fx(q[1], 1) + ' mmol/L of bicarbonate'; };
    if (ps.slice(1).some(function (p) { return p > 0.75 * ps[0]; })) again();
    return mc(r, { prompt: r.pick(['Four wells give water with the pH and the bicarbonate listed.', 'Four springs give water with the pH and the bicarbonate listed.']) + ' Each water gives off carbon dioxide when it reaches the air. ' + gas + ' ' + s6Same + ' In which water is the pressure of carbon dioxide highest?',
      right: say(w[0]), wrong: w.slice(1).map(say),
      hints: ['Both numbers matter. More acid pushes bicarbonate toward dissolved carbon dioxide, and more bicarbonate leaves more to push.', 'Combine the two constants: ' + tex('p_{' + s6I('CO_2') + '} = \\dfrac{[' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']}{K_1 K_\\mathrm{H}}') + '.'],
      why: 'With ' + tex('K_1K_\\mathrm{H} = 10^{-7.82}') + ', the water with the highest pressure has ' + tex('p = 10^{-' + fx(w[0][0], 1) + '} \\times ' + tsg(w[0][1] / 1000, 2) + '/10^{-7.82} = ' + sg(ps[0], 2)) + ' atm. The most acid water holds so little bicarbonate that it reaches only ' + sg(ps[1], 2) + ' atm, the one with the most bicarbonate has so high a pH that it reaches only ' + sg(ps[2], 2) + ' atm, and the last has ' + sg(ps[3], 2) + ' atm.',
      meta: { kind: kind } });
  };

  // minerals at 25 C: name, formula, the two ions with their numbers, log Ksp, usual logarithms of the activities, and what is asked for at saturation
  const s6Salts = [{ name: 'gypsum', f: 'CaSO_4\\cdot 2H_2O', a: 'Ca^{2+}', b: 'SO_4^{2-}', n: 1, k: -4.58, la: [-2.9, -2.1], lb: [-2.9, -2], water: true, find: 'b', ion: 'sulfate', mm: 96.06, given: [-2.7, -1.9], micro: false, end: 'The more calcium a water already holds, the less sulfate it can take from gypsum.' },
    { name: 'barite', f: 'BaSO_4', a: 'Ba^{2+}', b: 'SO_4^{2-}', n: 1, k: -9.97, la: [-7, -6.1], lb: [-3.8, -2.6], find: 'a', ion: 'barium', mm: 137.33, given: [-3.6, -2.4], micro: true, end: 'Where there is much sulfate, barium stays very low.' },
    { name: 'fluorite', f: 'CaF_2', a: 'Ca^{2+}', b: 'F^-', n: 2, k: -10.6, la: [-3.5, -2.6], lb: [-4.6, -3.6], find: 'b', ion: 'fluoride', mm: 19, given: [-3.6, -2.4], micro: false, end: 'The less calcium a water holds, the more fluoride it can keep.' },
    { name: 'celestite', f: 'SrSO_4', a: 'Sr^{2+}', b: 'SO_4^{2-}', n: 1, k: -6.63, la: [-4.6, -3.7], lb: [-3.2, -2], find: 'a', ion: 'strontium', mm: 87.62, given: [-3.1, -2.1], micro: false, end: 'The more sulfate a water holds, the less strontium it can keep.' }];
  const s6Reaction = function (m) { return tex(s6I(m.f) + ' \\rightleftharpoons ' + s6I(m.a) + ' + ' + (m.n > 1 ? m.n + '\\,' : '') + s6I(m.b) + (m.water ? ' + 2\\,' + s6I('H_2O') : '')); };
  const s6SI = 'Use ' + tex('\\mathrm{SI} = \\log_{10}(\\mathrm{IAP}/K_\\mathrm{sp})') + '.';

  G['S6-04'] = function (r) {
    const kind = r.pick(['one mineral', 'calcite from pH', 'how much can it hold', 'three minerals', 'dissolve or deposit']);
    if (kind === 'one mineral') {
      const m = r.pick(s6Salts), a = s6Two(r.step(m.la[0], m.la[1], 0.01)), b = s6Two(r.step(m.lb[0], m.lb[1], 0.01)), iap = a * Math.pow(b, m.n), lg = Math.log10(iap), si = lg - m.k;
      if (Math.abs(si) < 0.12 || si < -2.2) again();
      return num({ prompt: r.pick(['In a groundwater', 'In the water of a mineral spring']) + ' at 25 °C the activity of ' + s6Ion(m.a) + ' is ' + tex(tsg(a, 2)) + ' and that of ' + s6Ion(m.b) + ' is ' + tex(tsg(b, 2)) + '. ' + m.name[0].toUpperCase() + m.name.slice(1) + ' dissolves by ' + s6Reaction(m) + ', with ' + tex('\\log K_\\mathrm{sp} = ' + fx(m.k, 2)) + (m.water ? ' and an activity of 1 for water' : '') + '. What is the saturation index of ' + m.name + '? ' + s6SI + ' Answer to two decimal places. It may be negative.',
        answer: si, dp: 2, tol: 0.01, unit: '', hints: ['The ion activity product has the same form as the solubility product, but with the activities that the water really has.', m.n > 1 ? 'Two of the ' + s6Ion(m.b) + ' ions come from each ' + s6Ion(m.f) + ', so their activity is squared in the product.' : 'Multiply the two activities, take the logarithm and subtract ' + tex('\\log K_\\mathrm{sp}') + '.'],
        why: tex('\\mathrm{IAP} = (' + tsg(a, 2) + ')(' + tsg(b, 2) + ')' + (m.n > 1 ? '^2' : '') + ' = ' + tsg(iap, 3)) + ', so ' + tex('\\mathrm{SI} = ' + fx(lg, 2) + ' - ' + s6Par(m.k, 2) + ' = ' + fx(si, 2)) + '. ' + (si < 0 ? 'The index is negative: the water can still dissolve ' + m.name + '.' : 'The index is positive: the water holds more than it can keep, and ' + m.name + ' can form, though perhaps slowly.'),
        meta: { kind: kind, py: 'math.log10(' + a + ') + ' + m.n + ' * math.log10(' + b + ') + ' + (-m.k) } });
    }
    if (kind === 'calcite from pH') {
      const ca = s6Two(r.step(-3.4, -2.5, 0.01)), h = s6Two(r.step(-2.9, -2.2, 0.01)), pH = r.step(6.6, 8.4, 0.05), lc = -10.33 + Math.log10(h) + pH, si = Math.log10(ca) + lc + 8.48;
      if (Math.abs(si) < 0.12 || si < -1.6 || si > 1 || tsg(ca * s6Four(Math.pow(10, lc)), 3) !== tsg(ca * Math.pow(10, lc), 3)) again();
      return num({ prompt: r.pick(['A groundwater from limestone', 'Water dripping from the roof of a cave', 'A spring water']) + ' at 25 °C has a pH of ' + fx(pH, 2) + ' and activities of ' + tex(tsg(ca, 2)) + ' for ' + s6Ion('Ca^{2+}') + ' and ' + tex(tsg(h, 2)) + ' for ' + s6Ion('HCO_3^-') + '. What is its saturation index for calcite, ' + s6Ion('CaCO_3') + '? Use ' + tex('K_2 = a_{' + s6I('H^+') + '}\\,a_{' + s6I('CO_3^{2-}') + '}/a_{' + s6I('HCO_3^-') + '} = 10^{-10.33}') + ' and ' + tex('\\log K_\\mathrm{sp} = -8.48') + ' for calcite. ' + s6SI + ' Answer to two decimal places. It may be negative.',
        answer: si, dp: 2, tol: 0.01, unit: '', hints: ['Calcite is made of ' + s6Ion('Ca^{2+}') + ' and ' + s6Ion('CO_3^{2-}') + '. How much carbonate does bicarbonate give at this pH?', 'Find ' + tex('a_{' + s6I('CO_3^{2-}') + '}') + ' from ' + tex('K_2') + ', with ' + tex('a_{' + s6I('H^+') + '} = 10^{-\\mathrm{pH}}') + '. The ion activity product is ' + tex('a_{' + s6I('Ca^{2+}') + '}\\,a_{' + s6I('CO_3^{2-}') + '}') + '.'],
        why: tex('a_{' + s6I('CO_3^{2-}') + '} = \\dfrac{10^{-10.33} \\times ' + tsg(h, 2) + '}{10^{-' + fx(pH, 2) + '}} = ' + tsg(Math.pow(10, lc), 4)) + ', so ' + tex('\\mathrm{IAP} = (' + tsg(ca, 2) + ')(' + tsg(Math.pow(10, lc), 4) + ') = ' + tsg(ca * Math.pow(10, lc), 3)) + ' and ' + tex('\\mathrm{SI} = ' + fx(si - 8.48, 2) + ' - (-8.48) = ' + fx(si, 2)) + '. ' + (si > 0 ? 'Calcite can grow from this water, as it does in caves and kettles.' : 'This water can still dissolve limestone.'),
        meta: { kind: kind, py: 'math.log10(' + ca + ' * ' + h + ') + ' + pH + ' - 10.33 + 8.48' } });
    }
    if (kind === 'how much can it hold') {
      const m = r.pick(s6Salts), g = s6Two(r.step(m.given[0], m.given[1], 0.01)), have = m.find === 'a' ? m.b : m.a, x = Math.pow(Math.pow(10, m.k) / g, 1 / m.n), scale = m.micro ? 1e6 : 1000, out = x * m.mm * scale, u = m.micro ? 'µg/L' : 'mg/L';
      if (s6Three(s6Four(x) * m.mm * scale) !== s6Three(out)) again();
      return num({ prompt: 'A groundwater at 25 °C holds ' + tex(tsg(g, 2)) + ' mol/L of ' + s6Ion(have) + '. For ' + m.name + ', which dissolves by ' + s6Reaction(m) + ', use ' + tex('\\log K_\\mathrm{sp} = ' + fx(m.k, 2)) + (m.water ? ' and an activity of 1 for water' : '') + '. The molar mass of ' + m.ion + ' is ' + fx(m.mm, 2) + ' g/mol. ' + s6Same + ' How much ' + m.ion + ' can the water hold before it is saturated with ' + m.name + '? Answer in ' + u + ' to three significant figures.',
        answer: out, sf: 3, unit: u, hints: ['At saturation the ion activity product equals the solubility product.', (m.n > 1 ? 'Divide ' + tex('K_\\mathrm{sp}') + ' by the calcium and take the square root, because the fluoride is squared in the product.' : 'Divide ' + tex('K_\\mathrm{sp}') + ' by the ion you know.') + ' Then turn mol/L into ' + u + ' with the molar mass.'],
        why: tex('[' + s6I(m.find === 'a' ? m.a : m.b) + '] = ' + (m.n > 1 ? '\\sqrt{\\dfrac{10^{' + fx(m.k, 2) + '}}{' + tsg(g, 2) + '}}' : '\\dfrac{10^{' + fx(m.k, 2) + '}}{' + tsg(g, 2) + '}') + ' = ' + tsg(x, 4)) + ' mol/L, and ' + tex(tsg(x, 4) + ' \\times ' + fx(m.mm, 2) + ' \\times 10^{' + (m.micro ? 6 : 3) + '} = ' + s6Tex(out)) + ' ' + u + '. ' + m.end,
        meta: { kind: kind, py: '10 ** ((' + m.k + ' - math.log10(' + g + ')) / ' + m.n + ') * ' + m.mm + ' * ' + scale } });
    }
    if (kind === 'three minerals') {
      const L = { ca: r.step(-3.3, -2.2, 0.01), mg: r.step(-3.8, -2.6, 0.01), co: r.step(-6.2, -4.9, 0.01), so: r.step(-3.6, -2.1, 0.01), f: r.step(-4.7, -3.7, 0.01) };
      const all = [['Calcite', 'CaCO_3', -8.48, [[1, 'ca'], [1, 'co']]], ['Gypsum', 'CaSO_4\\cdot 2H_2O', -4.58, [[1, 'ca'], [1, 'so']]], ['Dolomite', 'CaMg(CO_3)_2', -17.09, [[1, 'ca'], [1, 'mg'], [2, 'co']]], ['Fluorite', 'CaF_2', -10.6, [[1, 'ca'], [2, 'f']]]];
      const three = r.pick([[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]).map(function (i) { return all[i]; }), iap = three.map(function (m) { return m[3].reduce(function (s, t) { return s + t[0] * L[t[1]]; }, 0); }), si = iap.map(function (v, i) { return v - three[i][2]; }), used = { ca: 'Ca^{2+}', mg: 'Mg^{2+}', co: 'CO_3^{2-}', so: 'SO_4^{2-}', f: 'F^-' };
      if (si.some(function (v) { return Math.abs(v) < 0.12; }) || si.every(function (v) { return v > 0; }) || si.every(function (v) { return v < 0; })) again();
      const ions = Object.keys(used).filter(function (k) { return three.some(function (m) { return m[3].some(function (t) { return t[1] === k; }); }); }), name = function (up) { return three.filter(function (m, i) { return (si[i] > 0) === up; }).map(function (m) { return m[0].toLowerCase(); }).join(' and '); };
      return tb({ prompt: 'The logarithms of the activities in ' + r.pick(['a groundwater', 'a spring water', 'water from a drill hole']) + ' at 25 °C are ' + s6And(ions.map(function (k) { return tex(fx(L[k], 2)) + ' for ' + s6Ion(used[k]); })) + '. Fill in the logarithm of the ion activity product and the saturation index of each mineral, to two decimal places. Take 1 for the activity of water. ' + s6SI,
        header: ['Mineral', '$\\log K_\\mathrm{sp}$', '$\\log \\mathrm{IAP}$', 'SI'],
        rows: three.map(function (m, i) { return [m[0] + ', ' + s6Ion(m[1]), tex(fx(m[2], 2)), { v: iap[i], dp: 2 }, { v: si[i], dp: 2 }]; }),
        hints: ['The logarithm of a product is the sum of the logarithms. An ion that appears twice in the formula counts twice.', 'The saturation index is ' + tex('\\log\\mathrm{IAP} - \\log K_\\mathrm{sp}') + '. Mind the minus signs.'],
        why: three.map(function (m, i) { return m[0] + ': ' + tex(m[3].map(function (t) { return (t[0] > 1 ? t[0] + ' \\times ' : '') + s6Par(L[t[1]], 2); }).join(' + ') + ' = ' + fx(iap[i], 2)) + ' and ' + tex(fx(iap[i], 2) + ' - ' + s6Par(m[2], 2) + ' = ' + fx(si[i], 2)) + '.'; }).join(' ') + ' The water can still dissolve ' + name(false) + ', and it holds more than it can keep of ' + name(true) + '.',
        meta: { kind: kind, py: '[v for a, b in (' + three.map(function (m) { return '((' + m[3].map(function (t) { return Array(t[0]).fill(L[t[1]]).join(', '); }).join(', ') + '), ' + m[2] + ')'; }).join(', ') + ') for v in (sum(a), sum(a) - b)]' } });
    }
    // the signs of the two indexes are chosen first, so that all four outcomes come up
    const upC = r.int(0, 1) === 1, upG = r.int(0, 1) === 1, ca = upG ? r.step(-2.2, -1.8, 0.01) : r.step(-3.2, -2.5, 0.01), so = r.step(upG ? -2.2 : -3.4, upG ? -1.7 : -2.6, 0.01), sg4 = ca + so + 4.58, co = roundTo((upC ? r.step(0.3, 1, 0.01) : -r.step(0.3, 1.6, 0.01)) - 8.48 - ca, 2), sc = ca + co + 8.48;
    if (Math.abs(sg4) < 0.25 || Math.abs(sg4) > 2 || (sg4 > 0) !== upG || Math.abs(sc) < 0.25) again();
    const say = function (c, g) { return c === g ? (c ? 'Deposit both calcite and gypsum' : 'Dissolve both calcite and gypsum') : c ? 'Dissolve gypsum and deposit calcite' : 'Dissolve calcite and deposit gypsum'; };
    return mc(r, { prompt: r.pick(['A groundwater at 25 °C flows into a bed that holds both calcite and gypsum.', 'Water at 25 °C drips onto broken rock that holds both calcite and gypsum.']) + ' The logarithms of its activities are ' + tex(fx(ca, 2)) + ' for ' + s6Ion('Ca^{2+}') + ', ' + tex(fx(co, 2)) + ' for ' + s6Ion('CO_3^{2-}') + ' and ' + tex(fx(so, 2)) + ' for ' + s6Ion('SO_4^{2-}') + '. Take ' + tex('\\log K_\\mathrm{sp} = -8.48') + ' for calcite, ' + s6Ion('CaCO_3') + ', and ' + tex('-4.58') + ' for gypsum, ' + s6Ion('CaSO_4\\cdot 2H_2O') + ', and 1 for the activity of water. What can the water do when it arrives?',
      right: say(upC, upG), wrong: [say(!upC, upG), say(upC, !upG), say(!upC, !upG)],
      hints: ['Find the saturation index of each mineral, ' + tex('\\log\\mathrm{IAP} - \\log K_\\mathrm{sp}') + '. The logarithm of the product is the sum of the two logarithms.', 'A water with a negative index can dissolve the mineral. One with a positive index can deposit it.'],
      why: 'Calcite: ' + tex(s6Par(ca, 2) + ' + ' + s6Par(co, 2) + ' - (-8.48) = ' + fx(sc, 2)) + '. Gypsum: ' + tex(s6Par(ca, 2) + ' + ' + s6Par(so, 2) + ' - (-4.58) = ' + fx(sg4, 2)) + '. ' + (upC === upG ? (upC ? 'Both are positive, so both minerals can form.' : 'Both are negative, so the water can dissolve both.') : 'One is negative and one is positive, so the water can dissolve ' + (upC ? 'gypsum' : 'calcite') + ' and deposit ' + (upC ? 'calcite' : 'gypsum') + '.') + ' Both minerals share the calcium, so what one does changes the index of the other.',
      meta: { kind: kind } });
  };

  // radioactive clocks: parent, decay constant per year, the two ratios, rocks to date with it and their ages in Ma
  const s6Clocks = [{ el: 'rubidium-87', lam: 1.3972e-11, lt: '1.3972\\times10^{-11}', P: '{}^{87}\\mathrm{Rb}/{}^{86}\\mathrm{Sr}', D: '{}^{87}\\mathrm{Sr}/{}^{86}\\mathrm{Sr}', rock: 'a granite', age: [140, 2800], low: ['the whole rock', [0.6, 2.8, 0.01]], high: ['muscovite', [6, 30, 0.1]], dec: 4, start: function (r) { return r.step(0.7035, 0.714, 0.0001); } },
    { el: 'samarium-147', lam: 6.524e-12, lt: '6.524\\times10^{-12}', P: '{}^{147}\\mathrm{Sm}/{}^{144}\\mathrm{Nd}', D: '{}^{143}\\mathrm{Nd}/{}^{144}\\mathrm{Nd}', rock: 'a garnet gneiss', age: [600, 3000], low: ['the whole rock', [0.11, 0.18, 0.001]], high: ['garnet', [0.6, 2.2, 0.01]], dec: 5, start: function (r, m) { return 0.51264 - 0.1967 * m + r.step(-0.0005, 0.0002, 0.0001); } },
    { el: 'lutetium-176', lam: 1.867e-11, lt: '1.867\\times10^{-11}', P: '{}^{176}\\mathrm{Lu}/{}^{177}\\mathrm{Hf}', D: '{}^{176}\\mathrm{Hf}/{}^{177}\\mathrm{Hf}', rock: 'an eclogite', age: [90, 1900], low: ['the whole rock', [0.012, 0.04, 0.001]], high: ['garnet', [0.8, 6, 0.01]], dec: 5, start: function (r, m) { return 0.28277 - 0.0332 * m + r.step(-0.0003, 0.0004, 0.0001); } }];
  const s6LamRb = '1.3972\\times10^{-11}', s6Sr = '{}^{87}\\mathrm{Sr}/{}^{86}\\mathrm{Sr}', s6RbSr = '{}^{87}\\mathrm{Rb}/{}^{86}\\mathrm{Sr}';
  const s6Grow = function (ma, lam) { return Math.exp(lam * ma * 1e6) - 1; };                                                    // e^(lambda t) - 1
  const s6Age = function (m, lt) { return 't = \\dfrac{\\ln(1 + ' + m + ')}{' + lt + '}'; };

  G['S6-08'] = function (r) {
    const kind = r.pick(['age from the slope', 'age from two points', 'starting ratio', 'along the isochron', 'off the line']);
    if (kind === 'age from the slope') {
      const c = r.pick(s6Clocks), m = Number(s6Grow(r.int(c.age[0], c.age[1]), c.lam).toPrecision(4)), t = E().decayAge(m, c.lam) / 1e6, plain = m / c.lam / 1e6;
      return num({ prompt: r.pick(['Seven', 'Eight', 'Nine']) + ' samples of ' + c.rock + ' fall on one straight line in a graph of ' + tex(c.D) + ' against ' + tex(c.P) + '. The slope of the line is ' + sg(m, 4) + '. The decay constant of ' + c.el + ' is ' + tex(c.lt) + ' per year. How old is the rock? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['The line starts out level, when all samples share one ' + tex(c.D) + ', and grows steeper as the parent decays.', 'The slope is ' + tex('e^{\\lambda t} - 1') + ', so ' + tex('t = \\ln(1 + \\text{slope})/\\lambda') + '.'],
        why: tex(s6Age(sg(m, 4), c.lt) + ' = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. ' + (plain / t > 1.012 ? 'Dividing the slope itself by the decay constant, without the logarithm, would give ' + s6Txt(plain) + ' million years, which is too old.' : 'This is the time since all the samples last had the same ' + tex(c.D) + '.'),
        meta: { kind: kind, py: 'earth.decay_age(' + m + ', ' + c.lam + ') / 1e6' } });
    }
    if (kind === 'age from two points') {
      const c = r.pick(s6Clocks), grow = s6Grow(r.int(c.age[0], c.age[1]), c.lam), p1 = r.step.apply(null, c.low[1]), p2 = r.step.apply(null, c.high[1]), d0 = c.start(r, grow), d1 = roundTo(d0 + p1 * grow, c.dec), d2 = roundTo(d0 + p2 * grow, c.dec), m = (d2 - d1) / (p2 - p1), t = E().decayAge(m, c.lam) / 1e6, pd = c.low[1][2] < 0.01 ? 3 : 2;
      if (d2 - d1 < 90 * Math.pow(10, -c.dec) || s6Three(E().decayAge(s6Four(m), c.lam)) !== s6Three(t * 1e6)) again();
      return num({ prompt: 'In ' + c.rock + ', ' + c.low[0] + ' has ' + tex(c.P + ' = ' + fx(p1, pd)) + ' and ' + tex(c.D + ' = ' + fx(d1, c.dec)) + '. Its ' + c.high[0] + ' has ' + tex(c.P + ' = ' + fx(p2, c.high[1][2] < 0.1 ? 2 : 1)) + ' and ' + tex(c.D + ' = ' + fx(d2, c.dec)) + '. The decay constant of ' + c.el + ' is ' + tex(c.lt) + ' per year. What age do the two give? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['A rock and its mineral that began with the same ' + tex(c.D) + ' lie on one isochron. What is the slope of the line through the two points?', 'The slope is the difference of the ' + tex(c.D) + ' values over the difference of the ' + tex(c.P) + ' values. Then ' + tex('t = \\ln(1 + \\text{slope})/\\lambda') + '.'],
        why: 'The slope is ' + tex('\\dfrac{' + fx(d2, c.dec) + ' - ' + fx(d1, c.dec) + '}{' + fx(p2, c.high[1][2] < 0.1 ? 2 : 1) + ' - ' + fx(p1, pd) + '} = ' + tsg(m, 4)) + ', so ' + tex(s6Age(sg(m, 4), c.lt) + ' = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. Two points always lie on a line, so only a third could test whether the rock stayed closed.',
        meta: { kind: kind, py: "earth.isochron([" + p1 + ', ' + p2 + '], [' + d1 + ', ' + d2 + '], ' + c.lam + ")['age'] / 1e6" } });
    }
    if (kind === 'starting ratio') {
      const q = r.pick([['A lava', 'when it cooled', [0.05, 0.9, 0.01], [0.7025, 0.7052, 0.0001]], ['A granite', 'when it crystallized', [0.8, 3.2, 0.01], [0.7045, 0.718, 0.0001]], ['A gneiss', 'when it formed', [0.4, 2, 0.01], [0.704, 0.713, 0.0001]]]), T = r.step(180, 2700, 10), p = r.step.apply(null, q[2]), g = s6Grow(T, 1.3972e-11), d = roundTo(r.step.apply(null, q[3]) + p * g, 4), i = d - p * g;
      if (p * g < 0.0015 || fx(p * roundTo(g, 6), 5) !== fx(p * g, 5) || fx(d - roundTo(p * g, 5), 4) !== fx(i, 4)) again();
      return num({ prompt: q[0] + ' that is ' + s6Txt(T) + ' million years old has ' + tex(s6RbSr + ' = ' + fx(p, 2)) + ' and ' + tex(s6Sr + ' = ' + fx(d, 4)) + ' today. The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. What was its ' + tex(s6Sr) + ' ' + q[1] + '? Answer to four decimal places.',
        answer: i, dp: 4, unit: '', hints: ['Some of the strontium-87 was there from the start, and some was made by rubidium since. How much was made?', tex('\\left(' + s6Sr + '\\right)_\\text{today} = \\left(' + s6Sr + '\\right)_\\text{start} + ' + s6RbSr + '\\,(e^{\\lambda t} - 1)') + '.'],
        why: tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + ', so rubidium has added ' + tex(fx(p, 2) + ' \\times ' + fx(g, 6) + ' = ' + fx(p * g, 5)) + ', and the rock began with ' + tex(fx(d, 4) + ' - ' + fx(p * g, 5) + ' = ' + fx(i, 4)) + '. ' + (i < 0.7055 ? 'So low a starting ratio points to a source in the mantle.' : i > 0.7085 ? 'So high a starting ratio points to a source in older continental crust, which is rich in rubidium.' : 'A value between that of the mantle and that of old crust may come from a mixture of the two.'),
        meta: { kind: kind, py: d + ' + ' + p + ' - ' + p + ' * math.exp(1.3972e-11 * ' + T + 'e6)' } });
    }
    // four minerals of one granite, on the line that they began at age T with the starting ratio i
    const T = r.step(320, 2600, 10), i0 = r.step(0.7035, 0.713, 0.0001), g = s6Grow(T, 1.3972e-11), mins = [['Plagioclase', r.step(0.08, 0.35, 0.01), 2], ['Potassium feldspar', r.step(2.4, 7.5, 0.1), 1], ['Muscovite', r.step(9, 18, 0.1), 1], ['Biotite', r.step(22, 38, 0.1), 1]];
    if (kind === 'along the isochron') {
      const three = [mins[0], mins[1], r.pick([mins[2], mins[3]])], v = three.map(function (m) { return i0 + m[1] * g; });
      if (three.some(function (m, k) { return fx(i0 + m[1] * roundTo(g, 6), 4) !== fx(v[k], 4); })) again();
      return tb({ prompt: 'A granite crystallized ' + s6Txt(T) + ' million years ago, and all its minerals began with ' + tex(s6Sr + ' = ' + fx(i0, 4)) + '. The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. If each mineral has stayed closed, what does each hold today? Fill in the slope of the isochron, ' + tex('e^{\\lambda t} - 1') + ', to five decimal places. Carry the unrounded slope into the ratios, and give them to four.',
        header: ['Mineral', tex(s6RbSr), tex(s6Sr) + ' today'],
        rows: [['Slope of the isochron', '', { v: g, dp: 5, tol: 0.00001 }]].concat(three.map(function (m, k) { return [m[0], fx(m[1], m[2]), { v: v[k], dp: 4, tol: 0.0001 }]; })),
        hints: ['Use the time in years: a million years is ' + tex('10^6') + ' years.', 'Each mineral has gained its ' + tex(s6RbSr) + ' times the slope. Add that to the starting ratio.'],
        why: tex('\\lambda t = ' + s6LamRb + ' \\times ' + tsg(T * 1e6, 3) + ' = ' + sg(1.3972e-11 * T * 1e6, 5)) + ', so the slope is ' + tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + ', or ' + fx(g, 5) + '. ' + three.map(function (m, k) { return m[0] + ': ' + tex(fx(i0, 4) + ' + ' + fx(m[1], m[2]) + ' \\times ' + fx(g, 6) + ' = ' + fx(v[k], 4)); }).join('. ') + '. Plagioclase holds so little rubidium that its ratio has hardly moved from where it began.',
        meta: { kind: kind, py: '(lambda m: [m] + [' + i0 + ' + x * m for x in (' + three.map(function (m) { return m[1]; }).join(', ') + ')])(1 / earth.fraction_left(' + T + 'e6, earth.half_life(1.3972e-11)) - 1)' } });
    }
    const bad = r.int(0, 3), dev = bad === 0 ? r.step(0.006, 0.014, 0.0001) : -mins[bad][1] * g * r.step(0.18, 0.4, 0.01), seen = mins.map(function (m, k) { return roundTo(i0 + m[1] * g + (k === bad ? dev : 0), 4); }), say = function (k) { return mins[k][0] + ': ' + tex(s6RbSr + ' = ' + fx(mins[k][1], mins[k][2])) + ' and ' + tex(s6Sr + ' = ' + fx(seen[k], 4)); };
    if (Math.abs(dev) < 0.005 || fx(i0 + mins[bad][1] * roundTo(g, 6), 4) !== fx(i0 + mins[bad][1] * g, 4)) again();
    return mc(r, { prompt: 'Four minerals of a granite crystallized together ' + s6Txt(T) + ' million years ago with ' + tex(s6Sr + ' = ' + fx(i0, 4)) + '. ' + r.pick(['Much later a warm fluid passed through the rock and exchanged strontium with one of them.', 'Weathering has since opened one of them, and it has exchanged strontium with rainwater.']) + ' The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. Which mineral was it?',
      right: say(bad), wrong: [0, 1, 2, 3].filter(function (k) { return k !== bad; }).map(say),
      hints: ['Minerals that stayed closed lie on one isochron. You know where it starts and how old it is, so you can work out its slope.', 'For each mineral compare its ' + tex(s6Sr) + ' with the starting ratio plus ' + tex(s6RbSr + '\\,(e^{\\lambda t} - 1)') + '.'],
      why: 'The slope of the isochron is ' + tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + '. For the ' + mins[bad][0].toLowerCase() + ' the line gives ' + tex(fx(i0, 4) + ' + ' + fx(mins[bad][1], mins[bad][2]) + ' \\times ' + fx(g, 6) + ' = ' + fx(i0 + mins[bad][1] * g, 4)) + ', but the mineral has ' + fx(seen[bad], 4) + '. The other three lie on the line. A high or a low ratio alone shows nothing: it goes with the rubidium in the mineral.',
      meta: { kind: kind } });
  };

  const s6U8 = '{}^{206}\\mathrm{Pb}/{}^{238}\\mathrm{U}', s6U5 = '{}^{207}\\mathrm{Pb}/{}^{235}\\mathrm{U}', s6PbPb = '{}^{207}\\mathrm{Pb}/{}^{206}\\mathrm{Pb}';
  const s6L8 = 1.55125e-10, s6L5 = 9.8485e-10, s6L8t = '1.55125\\times10^{-10}', s6L5t = '9.8485\\times10^{-10}';
  const s6Lams = 'The decay constants are ' + tex(s6L8t) + ' per year for uranium-238 and ' + tex(s6L5t) + ' per year for uranium-235.';
  const s6Grains = ['A zircon from a granite', 'A zircon from a layer of volcanic ash', 'A zircon from a gneiss', 'A baddeleyite from a gabbro dike'];

  G['S6-09'] = function (r) {
    const kind = r.pick(['one clock', 'ratio to expect', 'two clocks', 'lead lost', 'what the ages say']);
    if (kind === 'one clock') {
      const old = r.int(0, 1) === 1, T = r.int(70, 3400), rat = s6Four(s6Grow(T, old ? s6L5 : s6L8)), t = (old ? E().age207235(rat) : E().age206238(rat)) / 1e6, lt = old ? s6L5t : s6L8t;
      return num({ prompt: r.pick(s6Grains) + ' has ' + tex((old ? s6U5 : s6U8) + ' = ' + sg(rat, 4)) + ', counting only lead made by decay since the crystal grew. The decay constant of uranium-' + (old ? '235' : '238') + ' is ' + tex(lt) + ' per year. How old is the crystal, if it has stayed closed? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['Every atom of this lead was once an atom of uranium. How many uranium atoms were there at the start for each one left?', 'The ratio of daughter to parent is ' + tex('e^{\\lambda t} - 1') + '. Solve for ' + tex('t') + '.'],
        why: tex('t = \\dfrac{\\ln(1 + ' + sg(rat, 4) + ')}{' + lt + '} = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. ' + (old ? 'The uranium-238 clock in the same crystal should give the same age. If it does not, the crystal was opened.' : 'If the crystal has lost lead, the true age is greater.'),
        meta: { kind: kind, py: 'math.log(1 + ' + rat + ') / math.log(2) * earth.half_life(' + (old ? s6L5 : s6L8) + ') / 1e6' } });
    }
    if (kind === 'ratio to expect') {
      const which = r.pick([0, 1, 2]), T = which === 2 ? r.step(1100, 3600, 10) : r.step(120, 3600, 10), a = s6Grow(T, s6L8), b = s6Grow(T, s6L5), x = which === 0 ? a : which === 1 ? b : b / a / 137.818, name = [s6U8, s6U5, s6PbPb][which];
      return num({ prompt: r.pick(s6Grains) + ' is ' + s6Txt(T) + ' million years old and has stayed closed. ' + (which === 2 ? s6Lams + ' There are 137.818 atoms of uranium-238 today for each atom of uranium-235.' : 'The decay constant of uranium-' + (which ? '235' : '238') + ' is ' + tex(which ? s6L5t : s6L8t) + ' per year.') + ' What ' + tex(name) + ' should it have today, counting only lead made by decay? Answer to three significant figures.',
        answer: x, sf: 3, unit: '', hints: [which === 2 ? 'Find how much of each lead isotope has formed for each atom of its own uranium. Then allow for how much rarer uranium-235 is.' : 'Work with the time in years and find how far the decay has gone.', which === 2 ? tex(s6PbPb + ' = \\dfrac{e^{\\lambda_{235}t} - 1}{e^{\\lambda_{238}t} - 1} \\times \\dfrac{1}{137.818}') + '.' : 'The ratio of daughter to parent after a time ' + tex('t') + ' is ' + tex('e^{\\lambda t} - 1') + '.'],
        why: which === 2 ? tex('\\dfrac{' + tsg(b, 5) + '}{' + tsg(a, 5) + ' \\times 137.818} = ' + sg(x, 3)) + ', with ' + tex('e^{\\lambda_{235}t} - 1 = ' + tsg(b, 5)) + ' and ' + tex('e^{\\lambda_{238}t} - 1 = ' + tsg(a, 5)) + '. This ratio needs no measurement of uranium, and a loss of lead today does not change it.'
          : tex('e^{' + (which ? s6L5t : s6L8t) + ' \\times ' + tsg(T * 1e6, 3) + '} - 1 = ' + sg(x, 3)) + '. ' + (which ? 'Uranium-235 decays more than six times as fast as uranium-238, so its lead builds up sooner.' : 'Uranium-238 has a half-life close to the age of Earth, so even in old crystals less than one lead atom has formed for each uranium atom left.'),
        meta: { kind: kind, py: which === 2 ? '(lambda c: c[0] / c[1] / earth.U238_U235)(earth.concordia(' + T + 'e6))' : 'earth.concordia(' + T + 'e6)[' + (which ? 0 : 1) + ']' } });
    }
    if (kind === 'two clocks') {
      const T = r.int(900, 3100), lost = r.step(0.12, 0.38, 0.02), first = r.int(0, 1), rows = [0, 1].map(function (k) { const f = k === first ? 1 : 1 - lost; return [s6Four(f * s6Grow(T, s6L8)), s6Four(f * s6Grow(T, s6L5))]; }), ages = rows.map(function (q) { return [E().age206238(q[0]) / 1e6, E().age207235(q[1]) / 1e6]; }), bad = 1 - first;
      return tb({ prompt: 'Two zircon grains come from one ' + r.pick(['granite', 'gneiss', 'bed of volcanic ash']) + '. Their ratios count only lead made by decay. ' + s6Lams + ' Fill in the age that each ratio gives, in millions of years to the nearest whole number.',
        header: ['Grain', tex(s6U8), tex(s6U5), 'Age from the first ratio (Ma)', 'Age from the second ratio (Ma)'],
        rows: rows.map(function (q, k) { return ['Grain ' + (k + 1), sg(q[0], 4), sg(q[1], 4), { v: ages[k][0], dp: 0, tol: 1 }, { v: ages[k][1], dp: 0, tol: 1 }]; }),
        hints: ['Each ratio is a clock of its own, with its own decay constant.', tex('t = \\ln(1 + \\text{ratio})/\\lambda') + '. Keep at least five figures of the logarithm.'],
        why: rows.map(function (q, k) { return 'Grain ' + (k + 1) + ': ' + tex('\\ln(1 + ' + sg(q[0], 4) + ')/(' + s6L8t + ')') + ' gives ' + Math.round(ages[k][0]).toLocaleString('en-US') + ' and ' + tex('\\ln(1 + ' + sg(q[1], 4) + ')/(' + s6L5t + ')') + ' gives ' + Math.round(ages[k][1]).toLocaleString('en-US') + ' million years.'; }).join(' ') + ' The two ages of grain ' + (first + 1) + ' agree, so it has stayed closed. Those of grain ' + (bad + 1) + ' do not: it has lost lead, and it is older than either of its ages.',
        meta: { kind: kind, py: '[v for a, b in (' + rows.map(function (q) { return '(' + q[0] + ', ' + q[1] + ')'; }).join(', ') + ') for v in (earth.age_206_238(a) / 1e6, earth.age_207_235(b) / 1e6)]' } });
    }
    if (kind === 'lead lost') {
      const T = r.step(1500, 3500, 10), full = s6Grow(T, s6L8), got = s6Four(full * (1 - r.step(0.11, 0.62, 0.01))), x = 100 * (1 - got / full);
      if (Math.abs(x - Math.floor(x) - 0.5) < 0.05) again();
      return num({ prompt: r.pick(s6Grains) + ' has weathered at the surface in recent times and lost some of its lead, both isotopes alike. Its ' + tex(s6PbPb) + ' therefore still gives the true age, ' + s6Txt(T) + ' million years. Its ' + tex(s6U8) + ' is ' + sg(got, 4) + ', counting only lead made by decay. The decay constant of uranium-238 is ' + tex(s6L8t) + ' per year. What percentage of its lead has the crystal lost? Answer to the nearest percent.',
        answer: x, dp: 0, unit: '%', hints: ['What ' + tex(s6U8) + ' would the crystal have if it had stayed closed?', 'A closed crystal has ' + tex('e^{\\lambda t} - 1') + '. Compare what is there with what should be there.'],
        why: 'A closed crystal of that age has ' + tex('e^{\\lambda t} - 1 = ' + sg(full, 4)) + '. This one keeps ' + tex('\\dfrac{' + sg(got, 4) + '}{' + sg(full, 4) + '} = ' + fx(got / full, 3)) + ' of its lead, so it has lost ' + fx(x, 0) + '%. The uranium-238 clock by itself would say only ' + s6Txt(E().age206238(got) / 1e6) + ' million years.',
        meta: { kind: kind, py: '100 * (earth.concordia(' + T + 'e6)[1] - ' + got + ') / earth.concordia(' + T + 'e6)[1]' } });
    }
    const open = r.int(0, 2) > 0, T = r.int(open ? 1500 : 900, 3100), keep = open ? 1 - r.step(0.14, 0.4, 0.02) : 1, a = s6Four(keep * s6Grow(T, s6L8)), b = s6Four(keep * s6Grow(T, s6L5)), t1 = E().age206238(a) / 1e6, t2 = E().age207235(b) / 1e6;
    const ten = function (t) { return (10 * Math.round(t / 10)).toLocaleString('en-US'); }, closed = function (t) { return 'It is about ' + ten(t) + ' million years old and has stayed closed'; }, cross = Math.log(1 + a) / s6L5 / 1e6;
    if (open ? t2 - t1 < 130 : ten(t1) !== ten(t2)) again();
    return mc(r, { prompt: r.pick(s6Grains) + ' has ' + tex(s6U8 + ' = ' + sg(a, 4)) + ' and ' + tex(s6U5 + ' = ' + sg(b, 4)) + ', counting only lead made by decay. ' + s6Lams + ' Which statement fits the two ratios?',
      right: open ? 'It is more than ' + ten(t2) + ' million years old and has lost lead' : closed(t2),
      wrong: open ? [closed(t1), closed(t2), 'It is between ' + ten(t1) + ' and ' + ten(t2) + ' million years old and has lost lead'] : ['It is more than ' + ten(t2) + ' million years old and has lost lead', closed(cross), 'It is less than ' + ten(t2) + ' million years old and has inherited older lead'],
      hints: ['Turn each ratio into an age with its own decay constant, ' + tex('t = \\ln(1 + \\text{ratio})/\\lambda') + '. Do the two ages agree?', 'Lead that leaves a crystal makes both clocks read too young, and the uranium-238 clock more so.'],
      why: 'The ages are ' + tex('\\ln(1 + ' + sg(a, 4) + ')/(' + s6L8t + ')') + ', or ' + ten(t1) + ' million years, and ' + tex('\\ln(1 + ' + sg(b, 4) + ')/(' + s6L5t + ')') + ', or ' + ten(t2) + ' million years. ' + (open ? 'They disagree, so the crystal did not stay closed. Lost lead makes both ages too young, so the true age is greater than either and does not lie between them.' : 'They agree, so the crystal has stayed closed. The two ratios themselves differ because uranium-235 decays more than six times as fast.'),
      meta: { kind: kind } });
  };

  const s6O = '\\delta^{18}\\mathrm{O}', s6H = '\\delta\\mathrm{D}';
  // equilibrium factors for oxygen-18 between water and vapor (Majoube 1971), and between calcite and water (Kim and O'Neil 1997)
  const s6Vapor = [[0, 1.0117], [5, 1.0112], [10, 1.0107], [15, 1.0102], [20, 1.0098], [25, 1.0094], [30, 1.009]], s6Calcite = [[5, 1.0329], [10, 1.0318], [15, 1.0306], [20, 1.0295], [25, 1.0285]];
  const s6Snow = [['Snow from the middle of an ice sheet', [-52, -30, 0.1], [-400, -230, 1]], ['Rain that fell on a cool coast', [-9, -3.5, 0.1], [-64, -20, 1]], ['Water from a shrinking desert lake', [2.5, 14, 0.1], [12, 70, 1]]];

  G['S6-11'] = function (r) {
    const kind = r.pick(['delta value', 'in equilibrium', 'vapor left', 'a cooling cloud', 'evaporated water']);
    if (kind === 'delta value') {
      const q = r.pick(s6Snow), oxy = r.int(0, 1) === 1, std = oxy ? 0.0020052 : 0.00015576, R = roundTo(std * (1 + r.step.apply(null, q[oxy ? 1 : 2]) / 1000), oxy ? 7 : 8), d = 1000 * (R / std - 1), dp = oxy ? 1 : 0, rt = function (x) { return x.toFixed(oxy ? 7 : 8); };
      if (!oxy && Math.abs(d - Math.floor(d) - 0.5) < 0.08) again();
      return num({ prompt: q[0] + ' has a ratio of ' + (oxy ? 'oxygen-18 to oxygen-16' : 'deuterium to ordinary hydrogen') + ' of ' + rt(R) + '. In the standard VSMOW the ratio is ' + rt(std) + '. What is ' + tex(oxy ? s6O : s6H) + ' of the water? Answer in per mil (‰) ' + (oxy ? 'to one decimal place' : 'to the nearest whole number') + '.',
        answer: d, dp: dp, unit: '‰', hints: ['A delta value says by how many parts in a thousand the ratio of a sample differs from that of the standard.', tex('\\delta = \\left(\\dfrac{R_\\text{sample}}{R_\\text{standard}} - 1\\right) \\times 1000') + '. Carry all the digits until the end.'],
        why: tex('\\left(\\dfrac{' + rt(R) + '}{' + rt(std) + '} - 1\\right) \\times 1000 = ' + fx(d, dp)) + '‰. The water holds ' + fx(Math.abs(d) / 10, oxy ? 2 : 1) + '% ' + (d < 0 ? 'less' : 'more') + ' of the heavy isotope than the standard, which stands for average ocean water.',
        meta: { kind: kind, py: '(' + R + ' - ' + std + ') / ' + std + ' * 1000' } });
    }
    if (kind === 'in equilibrium') {
      const way = r.pick(['vapor', 'rain', 'calcite']), q = r.pick(way === 'calcite' ? s6Calcite : s6Vapor), al = q[1], d = way === 'rain' ? r.step(-28, -10, 0.1) : r.step(-12, 1.5, 0.1), x = way === 'vapor' ? (1000 + d) / al - 1000 : al * (1000 + d) - 1000;
      if (Math.abs(x) < 1) again();
      const text = way === 'vapor' ? 'Vapor rises from a lake and stays in equilibrium with the water at ' + q[0] + ' °C. The water has ' + tex(s6O + ' = ' + fx(d, 1)) + '‰. The fractionation factor between water and vapor is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{water}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the vapor?'
        : way === 'rain' ? 'The vapor in a cloud at ' + q[0] + ' °C has ' + tex(s6O + ' = ' + fx(d, 1)) + '‰, and drops form in equilibrium with it. The fractionation factor between water and vapor is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{water}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the drops?'
          : 'Calcite grows slowly in a cave pool at ' + q[0] + ' °C, in equilibrium with water of ' + tex(s6O + ' = ' + fx(d, 1)) + '‰. The fractionation factor between calcite and water is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{calcite}}{1000 + \\delta_\\text{water}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the calcite, on the same scale as the water?';
      return num({ prompt: text + ' Answer in per mil (‰) to one decimal place.',
        answer: x, dp: 1, unit: '‰', hints: ['The heavy isotope prefers the denser phase, water over vapor and calcite over water. Which way should the answer differ from the value you are given?', 'Solve the definition of ' + tex('\\alpha') + ' for the ' + tex('\\delta') + ' you want. Add 1000 first and take it away at the end.'],
        why: tex(way === 'vapor' ? '\\dfrac{1000 + ' + s6Par(d, 1) + '}{' + fx(al, 4) + '} - 1000 = ' + fx(x, 1) : fx(al, 4) + ' \\times (1000 + ' + s6Par(d, 1) + ') - 1000 = ' + fx(x, 1)) + '‰. ' + (way === 'vapor' ? 'The vapor is lighter than the water it came from, by about ' : way === 'rain' ? 'The drops are heavier than the vapor, by about ' : 'The calcite is heavier than the water, by about ') + tex('1000(\\alpha - 1) = ' + fx(1000 * (al - 1), 1)) + '‰.',
        meta: { kind: kind, py: way === 'vapor' ? d + ' - (1000 + ' + d + ') * (1 - 1 / ' + al + ')' : d + ' + (1000 + ' + d + ') * (' + al + ' - 1)' } });
    }
    if (kind === 'vapor left') {
      const q = r.pick(s6Vapor.slice(0, 5)), al = q[1], d0 = r.step(-14, -10, 0.1), d = roundTo((1000 + d0) * Math.pow(r.step(0.12, 0.88, 0.01), al - 1) - 1000, 1), f = Math.pow((1000 + d) / (1000 + d0), 1 / (al - 1)), x = 100 * f;
      if (d > d0 - 1 || x < 11 || Math.abs(x - Math.floor(x) - 0.5) < 0.06) again();
      return num({ prompt: r.pick(['Moist air crosses a mountain range', 'Moist air moves from the sea far into a continent']) + ' and loses water as rain and snow. At the start its vapor has ' + tex(s6O + ' = ' + fx(d0, 1)) + '‰, and at the end ' + tex(fx(d, 1)) + '‰. Each drop forms in equilibrium and falls out at once, with a constant fractionation factor of ' + fx(al, 4) + ' between water and vapor. What percentage of the vapor is left at the end? Answer to the nearest percent.',
        answer: x, dp: 0, unit: '%', hints: ['Rain takes more than its share of the heavy isotope, so the vapor that is left grows lighter as it shrinks. This is Rayleigh distillation.', tex('\\dfrac{1000 + \\delta}{1000 + \\delta_0} = f^{\\,\\alpha - 1}') + ', with ' + tex('f') + ' the fraction of the vapor that is left. Take logarithms to find ' + tex('f') + '.'],
        why: tex('\\ln f = \\dfrac{1}{' + fx(al - 1, 4) + '}\\ln\\dfrac{1000 + ' + s6Par(d, 1) + '}{1000 + ' + s6Par(d0, 1) + '} = ' + fx(Math.log(f), 3)) + ', so ' + tex('f = ' + fx(f, 3)) + ', or ' + fx(x, 0) + '%. The other ' + fx(100 - roundTo(x, 0), 0) + '% of the water has fallen on the way. If the air cooled as it went, ' + tex('\\alpha') + ' would have grown and the true share left would be a little larger.',
        meta: { kind: kind, py: '100 * math.exp(math.log1p((' + d + ' - ' + d0 + ') / (1000 + ' + d0 + ')) / (' + al + ' - 1))' } });
    }
    if (kind === 'a cooling cloud') {
      const q = r.pick(s6Vapor.slice(0, 5)), al = q[1], d0 = r.step(-14, -10, 0.1), fs = [r.pick([80, 75, 70]), r.pick([55, 50, 45, 40]), r.pick([25, 20, 15, 10])], v = fs.map(function (f) { return (1000 + d0) * Math.pow(f / 100, al - 1) - 1000; }), w = v.map(function (x) { return al * (1000 + x) - 1000; });
      if (w.some(function (x) { return Math.abs(x) < 1; }) || v.some(function (x, i) { return fx(al * (1000 + roundTo(x, 2)) - 1000, 1) !== fx(w[i], 1); })) again();
      return tb({ prompt: r.pick(['A cloud begins with vapor of ', 'An air mass leaves the sea with vapor of ']) + tex(s6O + ' = ' + fx(d0, 1)) + '‰ and loses water as rain. Each drop forms in equilibrium with the vapor and falls out at once, so the vapor follows ' + tex('1000 + \\delta = (1000 + \\delta_0)\\,f^{\\,\\alpha - 1}') + ', with ' + tex('f') + ' the fraction of vapor left. Take a constant ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{rain}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. Fill in both values in per mil (‰) to one decimal place.',
        header: ['Vapor left', tex(s6O) + ' of the vapor (‰)', tex(s6O) + ' of the rain falling then (‰)'],
        rows: fs.map(function (f, i) { return [f + '%', { v: v[i], dp: 1, tol: fair(v[i], 1) }, { v: w[i], dp: 1, tol: 0.1 }]; }),
        hints: ['Start with the vapor in each row. The rain follows from the vapor of the same moment, not from the vapor at the start.', 'The exponent is ' + fx(al - 1, 4) + '. Keep at least five figures of the power, because it is close to 1.'],
        why: fs.map(function (f, i) { return 'At ' + f + '% the vapor has ' + tex((1000 + d0).toFixed(1) + ' \\times ' + fx(f / 100, 2) + '^{' + fx(al - 1, 4) + '} - 1000 = ' + fx(v[i], 1)) + '‰ and the rain ' + tex(fx(al, 4) + ' \\times (1000 + ' + s6Par(v[i], 2) + ') - 1000 = ' + fx(w[i], 1)) + '‰.'; }).join(' ') + ' The last rain is far lighter than the first, although every drop was heavier than the vapor it came from.',
        meta: { kind: kind, py: '[x for f in (' + fs.join(', ') + ') for x in ((1000 + ' + d0 + ') * math.exp((' + al + ' - 1) * math.log(f / 100)) - 1000, (1000 + ' + d0 + ') * math.exp((' + al + ' - 1) * math.log(f / 100)) * ' + al + ' - 1000)]' } });
    }
    // three waters close to the meteoric water line and one that evaporation has moved away from it along a slope near 5
    const line = function (o) { return [o, Math.round(8 * o + 10 + r.pick([-1, 0, 1]))]; }, o0 = r.step(-12, -9, 0.1), up = r.step(3, 5, 0.1), ev = [roundTo(o0 + up, 1), Math.round(8 * o0 + 10 + 5 * up)], w = [ev, line(r.step(-24, -16, 0.1)), line(r.step(-3.2, -1.4, 0.1)), line(r.step(-9.5, -7.5, 0.1))], say = function (x) { return tex(s6O + ' = ' + fx(x[0], 1)) + '‰ and ' + tex(s6H + ' = ' + fx(x[1], 0)) + '‰'; };
    if (ev[0] > -4 || Math.abs(ev[0] - w[3][0]) < 0.5) again();
    return mc(r, { prompt: r.pick(['Four waters are collected on a journey from a coast to high mountains.', 'Four water samples come from different parts of one large river basin.']) + ' Rain and snow over most of the world lie close to the line ' + tex(s6H + ' = 8\\,' + s6O + ' + 10') + ', in per mil against VSMOW. Which water has lost a large part by evaporation since it fell?',
      right: say(w[0]), wrong: w.slice(1).map(say),
      hints: ['Cold and height make rain and snow lighter in both isotopes together. Evaporation does something else. What does the line predict for each water?', 'Evaporation raises ' + tex(s6O) + ' too much for the rise in ' + tex(s6H) + ', so the water falls below the line.'],
      why: 'For ' + tex(s6O + ' = ' + fx(ev[0], 1)) + '‰ the line gives ' + tex(s6H + ' = 8 \\times ' + s6Par(ev[0], 1) + ' + 10 = ' + fx(8 * ev[0] + 10, 1)) + '‰, but this water has ' + tex(fx(ev[1], 0)) + '‰, about ' + fx(8 * ev[0] + 10 - ev[1], 0) + '‰ below the line. The other three lie within about 1‰ of it. The heaviest water comes from warm rain and the lightest from cold snow, and neither needs evaporation.',
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S7, geophysics: refraction surveys, the size and distance of earthquakes, gravity corrections, isostasy
  // ---------------------------------------------------------------------------------------------------------------------
  // what lies over what: [upper layer, its speeds, lower layer, its speeds, depths to it]; speeds in m/s, depths in m
  const s7Layers = [
    ['loose, dry soil', [300, 700, 25], 'weathered shale', [1800, 2600, 50], [2, 12, 0.5]],
    ['dry sand', [350, 800, 25], 'the same sand soaked with water', [1500, 1750, 10], [3, 20, 0.5]],
    ['glacial till', [1200, 1900, 50], 'granite', [4600, 5600, 100], [8, 40, 1]],
    ['wet clay', [1500, 1700, 10], 'limestone', [3200, 4800, 100], [6, 40, 1]]
  ];
  G['S7-02'] = function (r) {
    const kind = r.pick(['crossover', 'intercept', 'critical angle', 'arrivals', 'lower speed']);
    const q = r.pick(s7Layers), v1 = r.step.apply(null, q[1]), v2 = r.step.apply(null, q[3]), h = r.step.apply(null, q[4]);
    const root = Math.sqrt(v2 * v2 - v1 * v1), ti = 2 * h * root / (v1 * v2), xc = 2 * h * Math.sqrt((v2 + v1) / (v2 - v1));
    const pair = 'At a building site ' + q[0] + ' lies on ' + q[2] + '. Seismic waves travel at ' + v1 + ' m/s in the upper layer and ' + fx(v2, 0) + ' m/s in the lower one';
    if (kind === 'crossover') {
      const x = roundTo(xc, 1), d = E().refractionDepth(v1, v2, { crossover: x });
      return num({ prompt: pair + '. On the travel-time graph the direct and the refracted waves arrive together ' + fx(x, 1) + ' m from the shot. How deep is the boundary, if it is level? Answer in meters to one decimal place.',
        answer: d, dp: 1, unit: 'm', hints: ['The depth follows from the crossover distance and the two speeds; no times are needed.', tex('h = \\dfrac{x_c}{2}\\sqrt{\\dfrac{v_2 - v_1}{v_2 + v_1}}') + '.'],
        why: tex('h = \\dfrac{' + fx(x, 1) + '}{2}\\sqrt{\\dfrac{' + v2 + ' - ' + v1 + '}{' + v2 + ' + ' + v1 + '}} = ' + fx(d, 1)) + ' m. The boundary is always less deep than half the crossover distance.',
        meta: { kind: kind, py: x + ' / 2 * math.sqrt((' + v2 + ' - ' + v1 + ') / (' + v2 + ' + ' + v1 + '))' } });
    }
    if (kind === 'intercept') {
      const t = roundTo(1000 * ti, 1); if (t < 4) again();
      const d = E().refractionDepth(v1, v2, { intercept: t / 1000 });
      return num({ prompt: pair + '. The straight line through the refracted arrivals, carried back to the shot, meets the time axis at ' + fx(t, 1) + ' ms. How deep is the boundary, if it is level? Answer in meters to one decimal place.',
        answer: d, dp: 1, unit: 'm', hints: ['Change the intercept time to seconds before you multiply by speeds in meters per second.', tex('h = \\dfrac{t_i}{2}\\,\\dfrac{v_1 v_2}{\\sqrt{v_2^2 - v_1^2}}') + '.'],
        why: tex('h = \\dfrac{' + sg(t / 1000, 4) + '}{2} \\times \\dfrac{' + v1 + ' \\times ' + v2 + '}{\\sqrt{' + v2 + '^2 - ' + v1 + '^2}} = ' + fx(d, 1)) + ' m. The intercept is the extra time the wave spends going down to the boundary and back up.',
        meta: { kind: kind, py: '(' + t + ' / 1000) / 2 / math.sqrt(1 / ' + v1 + '**2 - 1 / ' + v2 + '**2)' } });
    }
    if (kind === 'critical angle') {
      const a = E().deg(Math.asin(v1 / v2));
      return num({ prompt: pair + '. At what angle from the vertical must a wave going down meet the boundary to run along the top of the lower layer? Answer in degrees to one decimal place.',
        answer: a, dp: 1, unit: 'degrees', hints: ["In Snell's law the refracted wave travels along the boundary when its angle is 90°.", tex('\\sin i_c = v_1 / v_2') + '.'],
        why: tex('i_c = \\arcsin(' + v1 + ' / ' + v2 + ') = ' + fx(a, 1) + '^\\circ') + '. A wave that comes in at a greater angle is reflected completely.',
        meta: { kind: kind, py: 'math.degrees(math.asin(' + v1 + ' / ' + v2 + '))' } });
    }
    if (kind === 'arrivals') {
      const t = roundTo(1000 * ti, 1), near = Math.round(xc * 0.55), far = Math.round(xc * r.pick([1.6, 1.9, 2.3]));
      if (t < 4 || near < 3) again();
      const D = function (x) { return 1000 * x / v1; }, R = function (x) { return 1000 * x / v2 + t; };
      if (Math.abs(D(near) - R(near)) < 1 || Math.abs(D(far) - R(far)) < 1) again();
      return tb({ prompt: pair + ', and the refracted arrivals have an intercept time of ' + fx(t, 1) + ' ms. Fill in when each wave reaches the two geophones, in milliseconds to one decimal place.',
        header: ['Geophone', 'Direct wave (ms)', 'Refracted wave (ms)'],
        rows: [[near + ' m from the shot', { v: D(near), dp: 1 }, { v: R(near), dp: 1 }], [far + ' m from the shot', { v: D(far), dp: 1 }, { v: R(far), dp: 1 }]],
        hints: ['The direct wave covers the whole distance at the upper speed.', 'The refracted wave takes its intercept time plus the distance divided by the lower speed.'],
        why: 'At ' + near + ' m: ' + tex(near + '/' + v1 + ' = ' + fx(D(near), 1)) + ' ms and ' + tex(near + '/' + v2 + ' + ' + fx(t, 1) + '\\ \\text{ms} = ' + fx(R(near), 1)) + ' ms. At ' + far + ' m the same sums give ' + fx(D(far), 1) + ' and ' + fx(R(far), 1) +
          ' ms. Near the shot the direct wave comes first; far from it the refracted wave has overtaken.',
        meta: { kind: kind, py: '[' + [near, far].map(function (x) { return '1000 * ' + x + ' / ' + v1 + ', 1000 * ' + x + ' / ' + v2 + ' + ' + t; }).join(', ') + ']' } });
    }
    const x1 = r.step(60, 120, 10), dx = r.pick([20, 30, 40, 50, 60]), t1 = roundTo(1000 * x1 / v2 + 1000 * ti, 1), t2 = roundTo(1000 * (x1 + dx) / v2 + 1000 * ti, 1);
    if (x1 < 1.2 * xc || t2 - t1 < 5) again();
    const v = 1000 * dx / roundTo(t2 - t1, 1);
    return num({ prompt: 'On a survey line over ' + q[0] + ', the first arrivals beyond the crossover are refracted waves. They come in at ' + fx(t1, 1) + ' ms at a geophone ' + x1 + ' m from the shot and at ' + fx(t2, 1) + ' ms at one ' + (x1 + dx) +
      ' m from it. How fast do waves travel in the layer below, if the boundary is level? Answer in m/s to three significant figures.',
      answer: v, sf: 3, unit: 'm/s', hints: ['Between the two geophones the wave ran along the top of the lower layer.', 'The slope of that line on the graph is one over the lower speed: divide the distance between the geophones by the difference in time.'],
      why: tex('v_2 = \\dfrac{' + dx + '\\ \\text{m}}{' + fx(t2 - t1, 1) + '\\ \\text{ms}} = ' + tsg(v, 3)) + ' m/s. The distance from the shot divided by the whole time would mix the two layers.',
      meta: { kind: kind, py: '(' + (x1 + dx) + ' - ' + x1 + ') / ((' + t2 + ' - ' + t1 + ') / 1000)' } });
  };

  G['S7-04'] = function (r) {
    const kind = r.pick(['distance', 'magnitude', 'slip', 'ratio', 'moment']);
    if (kind === 'distance') {
      const s = r.step(3.2, 38, 0.1), d = E().spDistance(s, 6, 3.5);
      return num({ prompt: 'At a seismograph the first S wave arrives ' + fx(s, 1) + ' s after the first P wave. Take 6.0 km/s for P waves and 3.5 km/s for S waves in the crust. How far away was the earthquake? Answer in kilometers, to the nearest kilometer.',
        answer: d, dp: 0, unit: 'km', hints: ['Both waves left at the same moment and covered the same distance.', 'Each second of delay stands for ' + tex('\\dfrac{V_P V_S}{V_P - V_S} = 8.4') + ' km.'],
        why: tex('d = ' + fx(s, 1) + ' \\times \\dfrac{6.0 \\times 3.5}{6.0 - 3.5} = ' + fx(d, 0)) + ' km. One station gives a distance and no direction: the earthquake lies somewhere on a circle of that radius.',
        meta: { kind: kind, py: 'earth.sp_distance(' + s + ', 6.0, 3.5)' } });
    }
    if (kind === 'ratio') {
      const m1 = r.step(4.2, 6.6, 0.1), dm = r.pick([0.8, 1.2, 1.4, 1.6, 1.8, 2.2, 2.4]), m2 = roundTo(m1 + dm, 1), k = Math.pow(10, 1.5 * dm);
      const wrong = [Math.pow(10, dm), dm * 32, k * k / 10 > k * 1.3 ? k * 3.2 : k * 2].map(function (x) { return Number(x.toPrecision(2)); }), right = Number(k.toPrecision(2));
      if (!spread(wrong.concat([right]), 0.15)) again();
      return mc(r, { prompt: 'Two earthquakes have moment magnitudes of ' + fx(m1, 1) + ' and ' + fx(m2, 1) + '. About how many times as much energy did the larger one release?',
        right: 'About ' + right.toLocaleString('en-US') + ' times', wrong: wrong.map(function (x) { return 'About ' + x.toLocaleString('en-US') + ' times'; }),
        hints: ['One step of magnitude is not ten times the energy; it is ten times the size of the ground motion on a seismogram.', 'Energy grows by ' + tex('10^{1.5}') + ', about 32, for each whole step, so raise 10 to 1.5 times the difference.'],
        why: tex('10^{1.5 \\times ' + fx(dm, 1) + '} = ' + right.toLocaleString('en-US').replace(/,/g, '{,}')) + '. The motion of the needle would be larger by ' + tex('10^{' + fx(dm, 1) + '} = ' + wrong[0].toLocaleString('en-US').replace(/,/g, '{,}')) + ' times, which is a different question.',
        meta: { kind: kind } });
    }
    const L = r.pick([12, 15, 18, 24, 30, 40, 55, 70, 90, 120, 160]), W = r.pick([8, 10, 12, 14, 15, 16]), D = r.step(0.3, 5.5, 0.1), mu = r.pick([30, 32, 33]);
    if (D > 0.3 + L / 18 || D < L / 60) again();                       // slip grows with the length of the break
    const M0 = E().seismicMoment(L * W, D, mu * 1e9), Mw = E().momentMagnitude(M0);
    if (kind === 'slip') {
      const m = roundTo(Mw, 1), s = Math.pow(10, 1.5 * m + 9.1) / (mu * 1e9 * L * W * 1e6);
      return num({ prompt: 'Aftershocks show that an earthquake of moment magnitude ' + fx(m, 1) + ' broke a patch of fault ' + L + ' km long and ' + W + ' km deep. Take a rigidity of ' + mu + ' GPa and ' + tex('M_w = \\tfrac{2}{3}(\\log_{10} M_0 - 9.1)') + ' with ' + tex('M_0') +
        ' in N m. How far did the fault slip on average? Answer in meters to two significant figures.',
        answer: s, sf: 2, unit: 'm', hints: ['Turn the magnitude back into a moment first: ' + tex('M_0 = 10^{1.5 M_w + 9.1}') + '.', 'Then ' + tex('\\bar{D} = M_0/(\\mu A)') + ', with the area in square meters.'],
        why: tex('M_0 = 10^{' + fx(1.5 * m + 9.1, 2) + '} = ' + tsg(Math.pow(10, 1.5 * m + 9.1), 3)) + ' N m. The area is ' + tex(L + ' \\times ' + W + '\\ \\text{km}^2 = ' + tsg(L * W * 1e6, 3)) + ' m². So ' + tex('\\bar{D} = \\dfrac{' + tsg(Math.pow(10, 1.5 * m + 9.1), 3) + '}{(' + tsg(mu * 1e9, 2) + ')(' + tsg(L * W * 1e6, 3) + ')} = ' + sg(s, 2)) + ' m.',
        meta: { kind: kind, py: '10 ** (1.5 * ' + m + ' + 9.1) / (' + mu + 'e9 * ' + L + 'e3 * ' + W + 'e3)' } });
    }
    const story = 'An earthquake slipped a fault by ' + fx(D, 1) + ' m on average over a patch ' + L + ' km long and ' + W + ' km deep. The rock has a rigidity of ' + mu + ' GPa. ';
    if (kind === 'moment') return num({ prompt: story + 'Find the seismic moment in N m, to three significant figures. Type a power of ten as 1.23e19.',
      answer: M0, sf: 3, unit: 'N m', hints: ['The moment is rigidity times area times slip: ' + tex('M_0 = \\mu A \\bar{D}') + '.', 'Put everything in meters and pascals: 1 km² is ' + tex('10^6') + ' m² and 1 GPa is ' + tex('10^9') + ' Pa.'],
      why: tex('M_0 = (' + tsg(mu * 1e9, 2) + ')(' + tsg(L * 1e3, 3) + ' \\times ' + tsg(W * 1e3, 3) + ')(' + fx(D, 1) + ') = ' + tsg(M0, 3)) + ' N m, which is a moment magnitude of ' + fx(Mw, 1) + '.',
      meta: { kind: kind, py: mu + 'e9 * ' + L * W + 'e6 * ' + D } });
    return num({ prompt: story + 'Use ' + tex('M_0 = \\mu A \\bar{D}') + ' and ' + tex('M_w = \\tfrac{2}{3}(\\log_{10} M_0 - 9.1)') + ', with ' + tex('M_0') + ' in N m. What was the moment magnitude? Answer to one decimal place.',
      answer: Mw, dp: 1, tol: 0.1, unit: '', hints: ['Find the moment in N m first, with lengths in meters and the rigidity in pascals.', 'Then take the logarithm, subtract 9.1 and multiply by two thirds.'],
      why: tex('M_0 = (' + tsg(mu * 1e9, 2) + ')(' + tsg(L * W * 1e6, 3) + ')(' + fx(D, 1) + ') = ' + tsg(M0, 3)) + ' N m, and ' + tex('M_w = \\tfrac{2}{3}(' + fx(Math.log10(M0), 2) + ' - 9.1) = ' + fx(Mw, 1)) + '.',
      meta: { kind: kind, py: 'earth.moment_magnitude(earth.seismic_moment(' + L * W + ', ' + D + ', rigidity=' + mu + 'e9))' } });
  };

  G['S7-07'] = function (r) {
    const kind = r.pick(['free air', 'Bouguer slab', 'latitude', 'Bouguer anomaly', 'height error']);
    const h = r.step(24, 880, 1), rho = r.pick([2.2, 2.35, 2.5, 2.67, 2.67, 2.8]);
    if (kind === 'free air') return num({ prompt: 'A gravity station stands ' + h + ' m above the level the survey is reduced to. Gravity falls by 0.3086 mGal for each meter of height. What free-air correction, in mGal, must be added to its reading? Answer to one decimal place.',
      answer: 0.3086 * h, dp: 1, unit: 'mGal', hints: ['The station is farther from the center of Earth than the reference level, so it reads too low.', 'Multiply the height by the rate for one meter.'],
      why: tex('0.3086 \\times ' + h + ' = ' + fx(0.3086 * h, 1)) + ' mGal, added because gravity up there is weaker. It says nothing yet about the rock between the station and the level.', meta: { kind: kind, py: '0.3086 * ' + h } });
    if (kind === 'Bouguer slab') return num({ prompt: 'A gravity station stands ' + h + ' m above the reference level on rock with a density of ' + fx(rho, 2) + ' g/cm³. The pull of a wide slab is ' + tex('0.04193\\,\\rho h') + ' mGal, with ' + tex('\\rho') + ' in g/cm³ and ' + tex('h') +
      ' in meters. What does the slab under the station add to the reading, in mGal? Answer to one decimal place.',
      answer: 0.04193 * rho * h, dp: 1, unit: 'mGal', hints: ['Rock between the station and the level pulls down on the meter and makes it read higher.', 'Multiply the three numbers.'],
      why: tex('0.04193 \\times ' + fx(rho, 2) + ' \\times ' + h + ' = ' + fx(0.04193 * rho * h, 1)) + ' mGal. This is what the Bouguer correction subtracts; it is about a third as large as the free-air correction, and of the opposite sign.',
      meta: { kind: kind, py: '0.04193 * ' + rho + ' * ' + h } });
    if (kind === 'latitude') {
      const la = r.int(18, 68), km = r.step(0.8, 24, 0.1), c = 0.812 * Math.sin(2 * E().rad(la)) * km, north = r.int(0, 1) === 1;
      return num({ prompt: 'A survey in the Northern Hemisphere near latitude ' + la + '° has a station ' + fx(km, 1) + ' km ' + (north ? 'north' : 'south') + ' of the base. Normal gravity grows northward by ' + tex('0.812\\sin 2\\varphi') +
        ' mGal per kilometer. By how much does latitude alone make the station read ' + (north ? 'higher' : 'lower') + ' than the base, in mGal? Give a positive number to two decimal places.',
        answer: c, dp: 2, unit: 'mGal', hints: ['Only the distance along the meridian matters, not east or west.', 'Double the latitude before you take the sine.'],
        why: tex('0.812 \\sin(2 \\times ' + la + '^\\circ) \\times ' + fx(km, 1) + ' = ' + fx(c, 2)) + ' mGal. The correction ' + (north ? 'subtracts' : 'adds') + ' it, so that the two stations can be compared as if they stood on one parallel.',
        meta: { kind: kind, py: '0.812 * math.sin(math.radians(2 * ' + la + ')) * ' + km } });
    }
    if (kind === 'height error') {
      const e = r.step(0.2, 3, 0.1), net = 0.3086 - 0.04193 * rho;
      return num({ prompt: "A surveyor's height for a gravity station is wrong by " + fx(e, 1) + ' m. The free-air correction is 0.3086 mGal per meter, and the Bouguer correction is ' + tex('0.04193\\,\\rho') + ' mGal per meter with ' + tex('\\rho = ' + fx(rho, 2)) +
        ' g/cm³ and the opposite sign. How large an error does this leave in the Bouguer anomaly, in mGal? Answer to two decimal places.',
        answer: net * e, dp: 2, unit: 'mGal', hints: ['The two corrections pull in opposite directions, so the errors partly cancel.', 'Subtract the Bouguer rate from the free-air rate, then multiply by the error in height.'],
        why: tex('(0.3086 - 0.04193 \\times ' + fx(rho, 2) + ') \\times ' + fx(e, 1) + ' = ' + fx(net, 4) + ' \\times ' + fx(e, 1) + ' = ' + fx(net * e, 2)) + ' mGal. A buried channel may give no more than a few tenths of a mGal, which is why heights are measured to centimeters.',
        meta: { kind: kind, py: '(0.3086 - 0.04193 * ' + rho + ') * ' + e } });
    }
    const gn = r.step(979600, 981200, 0.1), an = r.step(-140, 45, 0.1), fa = 0.3086 * h, bs = 0.04193 * rho * h, go = roundTo(gn + an - fa + bs, 1), ans = go - gn + fa - bs;
    return num({ prompt: 'A station ' + h + ' m above sea level reads ' + tex(fx(go, 1).replace(/(\d)(\d{3}\.)/, '$1{,}$2')) + ' mGal. Normal gravity at its latitude is ' + tex(fx(gn, 1).replace(/(\d)(\d{3}\.)/, '$1{,}$2')) + ' mGal. The free-air correction is 0.3086 mGal per meter and the Bouguer correction ' + tex('0.04193\\,\\rho') +
      ' mGal per meter, for rock of ' + fx(rho, 2) + ' g/cm³. Find the simple Bouguer anomaly in mGal, to one decimal place. It may be negative.',
      answer: ans, dp: 1, unit: 'mGal', hints: ['Reading minus normal gravity, plus the free-air correction, minus the Bouguer correction.', 'The free-air correction is ' + fx(fa, 1) + ' mGal.'],
      why: tex(fx(go - gn, 1) + ' + ' + fx(fa, 1) + ' - ' + fx(bs, 1) + ' = ' + fx(ans, 1)) + ' mGal. ' + (ans < -30 ? 'Large negative values are usual over mountains, whose light roots replace mantle.' : ans < 5 ? 'A value this near zero says that the rock below is close to what the reduction assumed.' : 'A positive value points to denser rock below than the reduction assumed.'),
      meta: { kind: kind, py: '(' + go + ' - ' + gn + ') + ' + h + ' * (0.3086 - 0.04193 * ' + rho + ')' } });
  };

  G['S7-08'] = function (r) {
    const kind = r.pick(['root', 'crust under a range', 'seafloor depth', 'seafloor age', 'erosion']);
    const rc = r.step(2700, 2850, 10), rm = r.pick([3250, 3300, 3300, 3350]), h = r.step(0.8, 5.2, 0.1), root = E().isostaticRoot(h, rc, rm);
    const rocks = 'Take ' + rc + ' kg/m³ for the crust and ' + rm + ' kg/m³ for the mantle.';
    if (kind === 'root') return num({ prompt: 'A mountain range stands ' + fx(h, 1) + ' km above a plain at sea level and is in isostatic balance. ' + rocks + ' How far does its root reach below the base of the crust under the plain? Answer in kilometers to one decimal place.',
      answer: root, dp: 1, unit: 'km', hints: ['The extra crust, height and root together, weighs as much as the mantle the root has pushed aside.', tex('\\rho_c (h + r) = \\rho_m r') + ', so ' + tex('r = \\dfrac{h\\rho_c}{\\rho_m - \\rho_c}') + '.'],
      why: tex('r = \\dfrac{' + fx(h, 1) + ' \\times ' + rc + '}{' + rm + ' - ' + rc + '} = ' + fx(root, 1)) + ' km, ' + fx(root / h, 1) + ' times the height of the range.', meta: { kind: kind, py: h + ' * ' + rc + ' / (' + rm + ' - ' + rc + ')' } });
    if (kind === 'crust under a range') {
      const H = r.int(30, 42), all = H + h + root;
      return num({ prompt: 'The crust under a plain at sea level is ' + H + ' km thick. A plateau beside it stands ' + fx(h, 1) + ' km high and is in isostatic balance. ' + rocks + ' How thick is the crust of the plateau from top to bottom? Answer in kilometers to one decimal place.',
        answer: all, dp: 1, unit: 'km', hints: ['Three parts add up: the height, the thickness under the plain and the root.', 'The root is ' + tex('h\\rho_c/(\\rho_m - \\rho_c)') + '.'],
        why: 'The root is ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + rc + '}{' + (rm - rc) + '} = ' + fx(root, 1)) + ' km, and ' + tex(fx(h, 1) + ' + ' + H + ' + ' + fx(root, 1) + ' = ' + fx(all, 1)) + ' km.', meta: { kind: kind, py: H + ' + ' + h + ' * ' + rm + ' / (' + rm + ' - ' + rc + ')' } });
    }
    if (kind === 'seafloor depth') {
      const t = r.int(3, 68), d = 2500 + 350 * Math.sqrt(t);
      return num({ prompt: 'Seafloor younger than about 70 million years lies at a depth close to ' + tex('2500 + 350\\sqrt{t}') + ' meters, with ' + tex('t') + ' in millions of years. How deep is seafloor that is ' + t + ' million years old, before any sediment covers it? Answer in meters, to the nearest 10 m.',
        answer: d, near: 10, unit: 'm', hints: ['The ridge crest, where the floor is new, stands at 2,500 m.', 'Take the square root of the age first.'],
        why: tex('2500 + 350\\sqrt{' + t + '} = ' + fx(roundTo(d / 10, 0) * 10, 0)) + ' m. The floor sinks because the plate cools, thickens and shrinks, quickly at first and then more slowly.', meta: { kind: kind, py: '2500 + 350 * ' + t + ' ** 0.5' } });
    }
    if (kind === 'seafloor age') {
      const d = r.step(3200, 5350, 10), t = Math.pow((d - 2500) / 350, 2);
      return num({ prompt: 'Bare seafloor, clear of sediment, lies ' + d.toLocaleString('en-US') + ' m deep. For floor younger than about 70 million years the depth in meters is close to ' + tex('2500 + 350\\sqrt{t}') + ', with ' + tex('t') + ' in millions of years. How old is this floor? Answer in millions of years, to the nearest whole number.',
        answer: t, dp: 0, unit: 'million years', hints: ['Subtract the depth of the ridge crest first: how far has this floor sunk?', 'Divide by 350, then square.'],
        why: tex('\\sqrt{t} = \\dfrac{' + d + ' - 2500}{350} = ' + fx((d - 2500) / 350, 3)) + ', so ' + tex('t = ' + fx(t, 0)) + ' million years. ' + (t > 40 ? 'Old floor sinks so slowly that a small error in depth is a large error in age.' : 'Young floor sinks fast, so its depth is a good clock.'), meta: { kind: kind, py: '((' + d + ' - 2500) / 350) ** 2' } });
    }
    const e = r.step(0.8, 6, 0.1), low = 1000 * e * (1 - rc / rm);
    return num({ prompt: 'Rivers strip ' + fx(e, 1) + ' km of rock from a wide highland, and the crust rises as its load goes. ' + rocks + ' When balance is restored, how much lower does the surface stand than before the erosion? Answer in meters, to the nearest 10 m.',
      answer: low, near: 10, unit: 'm', hints: ['The mantle that flows in underneath must weigh as much as the rock that was carried away.', 'It lifts the surface by ' + tex('e\\rho_c/\\rho_m') + '. Subtract that from what was removed.'],
      why: 'The highland rises by ' + tex(fx(e, 1) + ' \\times ' + rc + '/' + rm + ' = ' + fx(e * rc / rm, 2)) + ' km, so its surface ends ' + tex(fx(1000 * e, 0) + ' - ' + fx(1000 * e * rc / rm, 0) + ' = ' + fx(low, 0)) + ' m lower. Most of what erosion takes from the top is made up from below.',
      meta: { kind: kind, py: '1000 * ' + e + ' * (' + rm + ' - ' + rc + ') / ' + rm } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S8, hydrology: the water balance, runoff by curve number, flow in open channels and stream gauging, flood frequency
  // ---------------------------------------------------------------------------------------------------------------------
  // a number as text, with commas from 10,000 up; the same inside math; inside math with a negative number in parentheses;
  // n significant figures written out in full; the distance of x from the nearest rounding boundary at d decimals, in units of the last place
  const s8N = function (x, d) {
    const p = fx(x, d || 0).split('.');
    if (p[0].replace('-', '').length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return p.join('.');
  };
  const s8T = function (x, d) { return s8N(x, d).replace(/,/g, '{,}'); };
  const s8P = function (x, d) { return x < 0 ? '(' + s8T(x, d) + ')' : s8T(x, d); };
  const s8S = function (x, n) {
    const e = parts(x, n)[1], k = Math.pow(10, Math.max(0, e - n + 1));
    return e < n ? fx(x, n - 1 - e) : s8N(roundTo(x / k, 0) * k, 0);
  };
  const s8Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };

  // basins: [what it is, rain and snow in a year (mm), evapotranspiration in a year (mm), area (km²)]
  const s8Basins = [
    ['a forested basin in rainy hills', [1180, 1620, 10], [580, 760, 10], [24, 180, 2]],
    ['a basin of farms and woodlots', [780, 1020, 10], [520, 660, 10], [60, 420, 5]],
    ['a grassland basin on dry plains', [390, 520, 5], [330, 440, 5], [180, 900, 10]],
    ['a cold mountain basin', [940, 1480, 10], [330, 480, 10], [30, 240, 2]]
  ];
  G['S8-01'] = function (r) {
    const kind = r.pick(['evapotranspiration', 'mean discharge', 'lake', 'worksheet', 'storage']);
    if (kind === 'lake') {
      const mo = r.pick([['June', 30], ['July', 31], ['August', 31], ['September', 30]]), w = r.pick([['lake', 'on sandy ground'], ['reservoir', 'behind a low dam']]);
      const A = r.step(0.8, 4.8, 0.1), rain = r.int(22, 96), ev = r.int(95, 160), lev = r.step(-90, 30, 5), qi = r.step(0.2, 1.2, 0.01);
      const qo = roundTo(qi + (rain - ev - r.int(20, 110) - lev) * A / (86.4 * mo[1]), 2), net = 1000 * (qi - qo) * 86400 * mo[1] / (A * 1e6), out = rain - ev + net - lev;
      if (qo < 0.05 || Math.abs(qi - qo) < 0.015 || out < 15 || out > 130) again();
      return num({ prompt: 'In ' + mo[0] + ', a month of ' + mo[1] + ' days, a ' + w[0] + ' of ' + fx(A, 1) + ' km² ' + w[1] + ' received ' + rain + ' mm of rain and lost ' + ev + ' mm to evaporation. Streams brought in ' + fx(qi, 2) + ' m³/s on average, and ' + fx(qo, 2) +
        ' m³/s left by the outlet. The water level ' + (lev < 0 ? 'fell by ' + (-lev) + ' mm' : lev > 0 ? 'rose by ' + lev + ' mm' : 'was the same at the end as at the start') + '. How much water seeped out through the bed, as a depth over the whole ' + w[0] + '? A day has 86,400 s. Answer in millimeters, to the nearest millimeter.',
        answer: out, dp: 0, unit: 'mm', hints: ['Turn the difference between the streams into a depth: its volume for the month divided by the area of the water.', 'What came in, minus what is known to have left, minus the rise of the level, went through the bed. A fall of the level is a negative rise.'],
        why: 'The streams together gave ' + tex('1000 \\times \\dfrac{(' + fx(qi, 2) + ' - ' + fx(qo, 2) + ') \\times 86{,}400 \\times ' + mo[1] + '}{' + fx(A, 1) + ' \\times 10^6} = ' + fx(net, 1)) + ' mm. So ' + tex(rain + ' - ' + ev + ' + ' + s8P(net, 1) + ' - ' + s8P(lev, 0) + ' = ' + fx(out, 0)) +
          ' mm seeped away. Nobody measured this term: it is what the others leave over, and it carries all their errors.',
        meta: { kind: kind, py: '((' + qi + ' - ' + qo + ') * 86400 * ' + mo[1] + ' + (' + rain + ' - ' + ev + ' - (' + lev + ')) * ' + A + ' * 1000) / (' + A + ' * 1000)' } });
    }
    if (kind === 'storage') {
      const dry = r.int(0, 1) === 1, A = r.step(40, 260, 5), P = dry ? r.step(90, 210, 5) : r.step(260, 480, 5), Q = dry ? r.step(20, 60, 5) : r.step(90, 200, 5), ET = dry ? r.step(240, 360, 5) : r.step(40, 85, 5);
      const d = P - Q - ET, v = Math.abs(d) * A / 1000, w = (dry ? P - Q : P - ET) * A / 1000;
      if (Math.abs(d) < 30 || w <= 0 || !spread([v, 10 * v, w], 0.1)) again();
      const say = function (x) { return (x < 0 ? 'It shrank by ' : 'It grew by ') + s8S(Math.abs(x), 3) + ' million m³'; };
      return mc(r, { prompt: 'Over a ' + (dry ? 'dry summer' : 'wet winter') + ' a basin of ' + A + ' km² got ' + P + ' mm of rain. Streams carried ' + Q + ' mm of water out of it, and ' + ET + ' mm went back to the air by evapotranspiration. What happened to the water stored in its soil and ground?',
        right: say(dry ? -v : v), wrong: [say(dry ? v : -v), say(dry ? -10 * v : 10 * v), say(w)],
        hints: ['What came in and did not go out is still there. What went out and did not come in was taken from storage.', 'One millimeter of water over one square kilometer is 1,000 m³.'],
        why: tex(P + ' - ' + Q + ' - ' + ET + ' = ' + d) + ' mm over the basin, and ' + tex(Math.abs(d) + ' \\times ' + A + ' \\times 1{,}000 = ' + s8T(Math.abs(d) * A * 1000)) + ' m³. ' + (dry ? 'Plants and streams drew on water that had been stored before the summer.' : 'The gain refills the soil and the ground, which will feed the streams when the rain stops.'),
        meta: { kind: kind } });
    }
    const b = r.pick(s8Basins), P = r.step.apply(null, b[1]), E0 = r.step.apply(null, b[2]), dS = r.pick([0, 0, -30, -25, -20, -15, 15, 20, 25, 30]), left = P - E0 - dS;
    const A = kind === 'worksheet' ? r.step(30, 180, 2) : r.step.apply(null, b[3]);
    if (left < 25 || (P < 600 && left > 100)) again();                  // a dry basin sheds little of its rain
    const store = dS === 0 ? 'the ground held as much water at the end of the year as at the start' : 'the water stored in the ground ' + (dS > 0 ? 'grew' : 'shrank') + ' by ' + Math.abs(dS) + ' mm';
    const less = dS === 0 ? '' : ' - ' + s8P(dS, 0);
    if (kind === 'evapotranspiration') {
      const q = Number(sg(left * A / 31536, 3)), R = 1000 * q * 31536000 / (A * 1e6), ET = P - R - dS, share = Math.round(100 * ET / P), whole = P - roundTo(R, 0) - dS;
      return num({ prompt: 'In one year ' + b[0] + ', ' + A + ' km² in area, received ' + P + ' mm of rain and snow. The stream that drains it carried ' + sg(q, 3) + ' m³/s on average, and ' + store + '. How much water went back to the air by evapotranspiration, as a depth over the basin? Take a year as 31,536,000 s. Answer in millimeters, to the nearest 10 mm.',
        answer: ET, near: 10, unit: 'mm', hints: ['Water that falls on the basin leaves by the stream, goes back to the air, or stays in the ground.', "Turn the stream into a depth first: a year's volume of water divided by the area of the basin."],
        why: 'The stream carried ' + tex('1000 \\times \\dfrac{' + sg(q, 3) + ' \\times 31{,}536{,}000}{' + A + ' \\times 10^6} = ' + fx(R, 0)) + ' mm. That leaves ' + tex(P + ' - ' + fx(R, 0) + less + ' = ' + whole) + ' mm' + (whole % 10 ? ', or ' + fx(10 * roundTo(ET / 10, 0), 0) + ' mm to the nearest 10. ' : '. ') +
          (share >= 70 ? 'The air took back ' + share + '% of what fell, and the stream had only the remainder.' : ET > R ? 'The air took back ' + share + '% of what fell, more than the stream carried off.' : 'The air took back only ' + share + '% of what fell; in so wet or so cold a place the stream carries more.'),
        meta: { kind: kind, py: '(' + (P - dS) + ' * ' + A + ' * 1000 - ' + q + ' * 31536000) / (' + A + ' * 1000)' } });
    }
    if (kind === 'mean discharge') {
      const q = left / 1000 * A * 1e6 / 31536000, q0 = (P - E0) / 1000 * A * 1e6 / 31536000;
      return num({ prompt: 'In one year ' + b[0] + ', ' + A + ' km² in area, received ' + P + ' mm of rain and snow. Evapotranspiration took ' + E0 + ' mm of it, and ' + store + '. What was the mean discharge of the stream that drains the basin? Take a year as 31,536,000 s. Answer in m³/s to three significant figures.',
        answer: q, sf: 3, unit: 'm³/s', hints: ['Find the depth of water that is left for the stream.', 'That depth in meters times the area in square meters is the volume of a year. Spread it over the seconds of the year.'],
        why: tex(P + ' - ' + E0 + less + ' = ' + left) + ' mm is left for the stream, and ' + tex('\\dfrac{' + sg(left / 1000, 3) + ' \\times ' + A + ' \\times 10^6}{31{,}536{,}000} = ' + sg(q, 3)) + ' m³/s. ' +
          (dS === 0 ? 'This is a mean: a few storms or weeks of melting carry much of the water, and on most days the stream runs lower.' : 'Leaving out the change in storage would have given ' + sg(q0, 3) + ' m³/s.'),
        meta: { kind: kind, py: '(' + P + ' - ' + E0 + ' - (' + dS + ')) * ' + A + ' / 31536' } });
    }
    const VP = P * A / 1000, VQ = roundTo(left * A / 1000, 1), R = 1000 * VQ / A, VS = dS * A / 1000, ET = P - R - dS, VE = VP - VQ - VS;
    if (VQ < 5 || [VP, R, VS, ET, VE].some(function (x) { return x !== 0 && s8Edge(x, 1) < 0.08; })) again();
    const rows = [['Rain and snow', String(P), { v: VP, dp: 1 }], ['Streamflow at the outlet', { v: R, dp: 1 }, fx(VQ, 1)]];
    if (dS) rows.push(['Change in storage', (dS < 0 ? '−' : '') + Math.abs(dS), { v: VS, dp: 1 }]);
    rows.push(['Evapotranspiration', { v: ET, dp: 1 }, { v: VE, dp: 1 }]);
    return tb({ prompt: 'Complete the water balance for one year of ' + b[0] + ', ' + A + ' km² in area. ' + (dS ? 'A gain in storage counts as positive and a loss as negative. ' : 'The water stored in the ground did not change over the year. ') + 'Give depths in millimeters over the basin and volumes in millions of cubic meters, all to one decimal place.',
      header: ['Part of the balance', 'Depth (mm)', 'Volume (million m³)'], rows: rows,
      hints: ['One millimeter of water over one square kilometer is 1,000 m³.', 'Evapotranspiration is what is left of the rain and snow after the stream and the change in storage are taken away, in either unit.'],
      why: 'Rain and snow: ' + tex(P + ' \\times ' + A + ' / 1000 = ' + fx(VP, 1)) + ' million m³. Streamflow: ' + tex('1000 \\times ' + fx(VQ, 1) + ' / ' + A + ' = ' + fx(R, 1)) + ' mm. ' + (dS ? 'Storage: ' + tex(s8P(dS, 0) + ' \\times ' + A + ' / 1000 = ' + fx(VS, 1)) + ' million m³. ' : '') +
        'Evapotranspiration: ' + tex(P + ' - ' + fx(R, 1) + less + ' = ' + fx(ET, 1)) + ' mm, which is ' + fx(VE, 1) + ' million m³. The balance closes in either unit, and depths let basins of different size be compared.',
      meta: { kind: kind, py: '[' + ['1e-3 * ' + P + ' * ' + A, VQ + ' / ' + A + ' * 1000'].concat(dS ? ['1e-3 * (' + dS + ') * ' + A] : []).concat([P + ' - (' + dS + ') - ' + VQ + ' / ' + A + ' * 1000', '(' + P + ' - (' + dS + ')) * ' + A + ' / 1000 - ' + VQ]).join(', ') + ']' } });
  };

  // ground covers and their curve numbers on soils of hydrologic groups B, C and D (tables of the Natural Resources Conservation Service)
  const s8Covers = [
    ['woods with a deep litter', [55, 70, 77]], ['a hay meadow', [58, 71, 78]], ['well-kept pasture', [61, 74, 80]], ['corn in straight rows', [78, 85, 89]],
    ['houses on quarter-acre lots', [75, 83, 87]], ['freshly graded bare ground', [86, 91, 94]], ['a shopping center', [92, 94, 95]]
  ];
  // watersheds with a gauge: [what it is, curve numbers such ground may have]
  const s8Sheds = [['a small wooded watershed', [56, 72, 1]], ['a small farmed watershed', [72, 86, 1]], ['a small watershed of houses and streets', [78, 90, 1]]];
  G['S8-05'] = function (r) {
    const kind = r.pick(['runoff', 'rain before runoff', 'curve number', 'before and after', 'larger storm']);
    const use = tex('S = 25{,}400/\\mathrm{CN} - 254') + ' in millimeters and an initial abstraction of ' + tex('0.2S'), rule = tex('Q = \\dfrac{(P - 0.2S)^2}{P + 0.8S}');
    const sOf = function (cn) { return 25400 / cn - 254; }, qOf = function (p, cn) { const s = sOf(cn), n = p - 0.2 * s; return n <= 0 ? 0 : n * n / (n + s); };
    if (kind === 'curve number') {
      const w = r.pick(s8Sheds), P = r.int(48, 130), Q = roundTo(qOf(P, r.step.apply(null, w[1])), 1);
      if (Q < 5) again();
      const S = 5 * (P + 2 * Q - Math.sqrt(4 * Q * Q + 5 * P * Q)), CN = 25400 / (S + 254);
      return num({ prompt: 'A storm of ' + P + ' mm fell on ' + w[0] + ', and the gauge at its outlet recorded ' + fx(Q, 1) + ' mm of storm runoff, as a depth over the watershed. Use ' + use + '. What curve number does this storm give the watershed? Answer to the nearest whole number.',
        answer: CN, dp: 0, unit: '', hints: ['Find ' + tex('S') + ' first: it is the one unknown in the runoff equation, ' + rule + '.', 'Solving that quadratic gives ' + tex('S = 5\\left(P + 2Q - \\sqrt{4Q^2 + 5PQ}\\right)') + '.'],
        why: tex('S = 5\\left(' + P + ' + 2 \\times ' + fx(Q, 1) + ' - \\sqrt{4 \\times ' + fx(Q, 1) + '^2 + 5 \\times ' + P + ' \\times ' + fx(Q, 1) + '}\\right) = ' + fx(S, 1)) + ' mm, and ' + tex('\\mathrm{CN} = \\dfrac{25{,}400}{' + fx(S, 1) + ' + 254} = ' + fx(CN, 0)) +
          '. Another storm would give a somewhat different number: ground that is wet beforehand sheds more, and dry ground less.',
        meta: { kind: kind, py: 'earth.solve(lambda cn: earth.curve_number_runoff(' + P + ', cn) - ' + Q + ', 40, 99)' } });
    }
    const c = r.pick(s8Covers), g = r.int(0, 2), CN = c[1][g], S = sOf(CN), Ia = 0.2 * S, soil = 'a soil of hydrologic group ' + 'BCD'[g];
    if (kind === 'runoff') {
      const P = r.int(38, 150), Q = qOf(P, CN), share = Math.round(100 * Q / P);
      if (Q < 8 || P - Ia < 20) again();
      return num({ prompt: 'A storm drops ' + P + ' mm of rain on ' + c[0] + ' over ' + soil + '. The curve number of such ground is ' + CN + '. Use ' + use + '. How much of the rain runs off, as a depth over the ground? Answer in millimeters to three significant figures.',
        answer: Q, sf: 3, unit: 'mm', hints: ['Work out ' + tex('S') + ', then take the initial abstraction from the rain. Only part of the rest runs off.', rule + '.'],
        why: tex('S = 25{,}400/' + CN + ' - 254 = ' + fx(S, 1)) + ' mm and ' + tex('0.2S = ' + fx(Ia, 1)) + ' mm, so ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(Ia, 1) + ')^2}{' + P + ' - ' + fx(Ia, 1) + ' + ' + fx(S, 1) + '} = ' + s8S(Q, 3)) + ' mm, or ' + share + '% of the rain. ' +
          (share >= 60 ? 'Ground like this takes in little of a heavy storm.' : share >= 30 ? 'The share is not fixed: a larger storm on the same ground sheds a larger part of its rain.' : 'Most of the rain wets the leaves, fills the hollows and soaks in.'),
        meta: { kind: kind, py: 'earth.curve_number_runoff(' + P + ', ' + CN + ')' } });
    }
    if (kind === 'rain before runoff') {
      const got = Math.round(Ia * r.step(0.1, 0.75, 0.05)), more = Ia - got;
      if (got < 2 || more < 2.5) again();
      return num({ prompt: 'A steady rain falls on ' + c[0] + ' over ' + soil + ', where the curve number is ' + CN + '. So far ' + got + ' mm have fallen. Use ' + use + '. How much more rain must fall before runoff begins? Answer in millimeters to one decimal place.',
        answer: more, dp: 1, tol: 0.1, unit: 'mm', hints: ['By this method nothing runs off until the rain has made up the initial abstraction.', 'Find ' + tex('S') + ', take a fifth of it, and compare that with the rain so far.'],
        why: tex('S = 25{,}400/' + CN + ' - 254 = ' + fx(S, 1)) + ' mm, so runoff begins after ' + tex('0.2 \\times ' + fx(S, 1) + ' = ' + fx(Ia, 1)) + ' mm of rain, and ' + tex(fx(Ia, 1) + ' - ' + got + ' = ' + fx(more, 1)) + ' mm are still to come. Until then the rain wets leaves, fills hollows and soaks in.',
        meta: { kind: kind, py: '0.2 * 254 * (100 - ' + CN + ') / ' + CN + ' - ' + got } });
    }
    if (kind === 'before and after') {
      const a = s8Covers[r.int(0, 2)], z = r.pick([s8Covers[4], s8Covers[6]]), n1 = a[1][g], n2 = z[1][g], P = r.step(60, 140, 5), Q1 = qOf(P, n1), Q2 = qOf(P, n2), extra = roundTo(Q2, 1) - roundTo(Q1, 1);
      if (Q1 < 5 || [sOf(n1), 0.2 * sOf(n1), sOf(n2), 0.2 * sOf(n2)].some(function (x) { return s8Edge(x, 1) < 0.02; })) again();
      const row = function (what, cn, q) { return [what, String(cn), { v: sOf(cn), dp: 1 }, { v: 0.2 * sOf(cn), dp: 1 }, { v: q, dp: 1, tol: 0.1 }]; };
      return tb({ prompt: 'A tract of ' + a[0].replace(/^a /, '') + ' over ' + soil + ' is to become ' + z[0] + '. Compare what a storm of ' + P + ' mm does before and after. Use ' + use + '. Fill in the worksheet, in millimeters to one decimal place.',
        header: ['Ground', 'Curve number', tex('S') + ' (mm)', 'Initial abstraction (mm)', 'Runoff (mm)'], rows: [row('Before', n1, Q1), row('After', n2, Q2)],
        hints: ['Work along each row: ' + tex('S') + ' first, then a fifth of it, then the runoff.', rule + '.'],
        why: 'Before: ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(0.2 * sOf(n1), 1) + ')^2}{' + P + ' - ' + fx(0.2 * sOf(n1), 1) + ' + ' + fx(sOf(n1), 1) + '} = ' + fx(Q1, 1)) + ' mm. After: ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(0.2 * sOf(n2), 1) + ')^2}{' + P + ' - ' + fx(0.2 * sOf(n2), 1) + ' + ' + fx(sOf(n2), 1) + '} = ' + fx(Q2, 1)) +
          ' mm. The same storm now sheds ' + fx(extra, 1) + ' mm more, or ' + s8N(extra * 10) + ' m³ from every hectare, and a new ' + (z[1][0] > 90 ? 'shopping center' : 'neighborhood') + ' is usually given a basin to hold such water back.',
        meta: { kind: kind, py: '[' + [n1, n2].map(function (cn) { return '254 * (100 - ' + cn + ') / ' + cn + ', 50.8 * (100 - ' + cn + ') / ' + cn + ', earth.curve_number_runoff(' + P + ', ' + cn + ')'; }).join(', ') + ']' } });
    }
    const P1 = r.step(35, 75, 5), k = r.pick([1.6, 1.8, 2, 2, 2.4]), P2 = roundTo(k * P1, 0), Q1 = qOf(P1, CN), Q2 = qOf(P2, CN);
    if (Q1 < 3 || CN > 90) again();
    const f = P2 / P1, net = (P2 - Ia) / (P1 - Ia), two = function (x) { return Number(x.toPrecision(2)); };
    const right = two(Q2 / Q1), wrong = r.shuffle([f, net, net * net, f * f].map(two)).slice(0, 3);
    if (!spread(wrong.concat([right]), 0.1)) again();
    const say = function (x) { return 'About ' + sg(x, 2) + ' times as much'; };
    return mc(r, { prompt: 'Two storms pass over ' + c[0] + ' on ' + soil + ', where the curve number is ' + CN + '. The first drops ' + P1 + ' mm of rain and the second ' + P2 + ' mm. Use ' + use + '. How much runoff does the second storm give, compared with the first?',
      right: say(right), wrong: wrong.map(say),
      hints: ['Runoff is not a fixed share of the rain, so the ratio of the two rains will not do. Find the runoff of each storm.', rule + '.'],
      why: tex('S = ' + fx(S, 1)) + ' mm and ' + tex('0.2S = ' + fx(Ia, 1)) + ' mm. The first storm gives ' + s8S(Q1, 3) + ' mm of runoff and the second ' + s8S(Q2, 3) + ' mm, and ' + tex(s8S(Q2, 3) + '/' + s8S(Q1, 3) + ' = ' + sg(right, 2)) + '. The rain itself is only ' + fx(f, 1) + ' times as much, but ' + fx(100 * Q1 / P1, 0) + '% of the first storm runs off and ' + fx(100 * Q2 / P2, 0) + '% of the second.',
      meta: { kind: kind } });
  };

  // channels: [what it is, Manning's n, fall (m in a kilometer), width of the bed (m), depth (m), run of each bank for 1 m of rise (0: upright walls)]
  const s8Channels = [
    ['a concrete canal', [0.013, 0.016, 0.001], [0.2, 0.9, 0.1], [2, 6, 0.5], [0.8, 2.2, 0.1], [1, 1.5]],
    ['a concrete flume with upright walls', [0.012, 0.015, 0.001], [0.4, 1.2, 0.1], [1.5, 4, 0.5], [0.6, 1.6, 0.1], [0]],
    ['a straight earth canal', [0.020, 0.026, 0.001], [0.2, 0.6, 0.1], [3, 9, 0.5], [0.9, 2.4, 0.1], [2, 2.5]],
    ['a stream with a gravel bed', [0.030, 0.042, 0.002], [1.5, 5, 0.5], [6, 18, 1], [0.5, 1.6, 0.1], [2, 3]],
    ['a weedy drainage ditch', [0.055, 0.080, 0.005], [0.5, 2.5, 0.5], [1, 3, 0.5], [0.4, 1.2, 0.1], [1.5, 2]]
  ];
  // reaches where the roughness is wanted: [what it is, Manning's n, cross-section (m²), hydraulic radius (m), slope, length surveyed (m)]
  const s8Reaches = [
    ['a stream with a gravel bed', [0.030, 0.044, 0.001], [4, 16, 0.1], [0.5, 1.1, 0.05], [0.0015, 0.006, 0.0001], [80, 150, 10]],
    ['a ditch choked with weeds', [0.060, 0.095, 0.001], [1.2, 4, 0.1], [0.35, 0.7, 0.05], [0.002, 0.005, 0.0001], [100, 200, 10]],
    ['a mountain stream full of boulders', [0.050, 0.075, 0.001], [3, 10, 0.1], [0.4, 0.9, 0.05], [0.010, 0.028, 0.0005], [40, 90, 10]]
  ];
  G['S8-07'] = function (r) {
    const kind = r.pick(['discharge', 'roughness', 'depth', 'gauging', 'rising water']);
    const law = 'In SI units ' + tex('V = \\dfrac{1}{n}R^{2/3}S^{1/2}');
    if (kind === 'discharge') {
      const c = r.pick(s8Channels), n = r.step.apply(null, c[1]), fall = r.step.apply(null, c[2]), b = r.step.apply(null, c[3]), h = r.step.apply(null, c[4]), z = r.pick(c[5]);
      const A = (b + z * h) * h, W = b + 2 * h * Math.sqrt(1 + z * z), R = A / W, V = Math.pow(R, 2 / 3) * Math.sqrt(fall / 1000) / n, Q = V * A, Qh = Q * Math.pow(h / R, 2 / 3);
      if (V < 0.2 || V > 3 || V / Math.sqrt(9.81 * A / (b + 2 * z * h)) > 0.85 || h > 0.8 * b) again();
      const Ws = z ? fx(b, 1) + ' + 2 \\times ' + fx(h, 1) + '\\sqrt{1 + ' + z + '^2}' : fx(b, 1) + ' + 2 \\times ' + fx(h, 1), As = z ? '(' + fx(b, 1) + ' + ' + z + ' \\times ' + fx(h, 1) + ') \\times ' + fx(h, 1) : fx(b, 1) + ' \\times ' + fx(h, 1);
      return num({ prompt: 'Water runs ' + fx(h, 1) + ' m deep in ' + c[0] + '. The bed is ' + fx(b, 1) + ' m wide' + (z ? ', and each bank slopes back ' + z + ' m for every meter it rises' : '') + '. The channel falls ' + fx(fall, 1) + " m in every kilometer, and its Manning's " + tex('n') + ' is ' + fx(n, 3) + '. How much water does it carry? Answer in m³/s to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/s', hints: ['Find the area of the flow and the length of bed and banks that it wets; the first divided by the second is the hydraulic radius ' + tex('R') + '.', law + ', with the slope ' + tex('S') + ' as a fraction. The discharge is ' + tex('VA') + '.'],
        why: tex('A = ' + As + ' = ' + sg(A, 3)) + ' m², the wetted perimeter is ' + tex(Ws + ' = ' + sg(W, 3)) + ' m, and ' + tex('R = ' + sg(R, 3)) + ' m. Then ' + tex('V = \\dfrac{' + sg(R, 3) + '^{2/3} \\times \\sqrt{' + sg(fall / 1000, 2).replace(/e(-\d+)/, ' \\times 10^{$1}') + '}}{' + fx(n, 3) + '} = ' + sg(V, 3)) + ' m/s and ' + tex('Q = VA = ' + s8S(Q, 3)) + ' m³/s. ' +
          (Qh / Q > 1.12 ? 'Using the depth for the hydraulic radius would give ' + s8S(Qh, 3) + ' m³/s, because it leaves out the drag of the ' + (z ? 'banks' : 'walls') + '.' : 'The channel is so wide for its depth that the hydraulic radius is close to the depth itself.'),
        meta: { kind: kind, py: '(lambda A, W: earth.manning(' + n + ', A / W, ' + fall + ' / 1000) * A)(' + b + ' * ' + h + ' + ' + z + ' * ' + h + ' ** 2, ' + b + ' + 2 * math.hypot(' + h + ', ' + z + ' * ' + h + '))' } });
    }
    if (kind === 'roughness') {
      const c = r.pick(s8Reaches), n0 = r.step.apply(null, c[1]), A = r.step.apply(null, c[2]), W = roundTo(A / r.step.apply(null, c[3]), 1), L = r.step.apply(null, c[5]), drop = roundTo(r.step.apply(null, c[4]) * L, 2);
      const R = A / W, S = drop / L, Q = Number(sg(A * Math.pow(R, 2 / 3) * Math.sqrt(S) / n0, 3)), n = A * Math.pow(R, 2 / 3) * Math.sqrt(S) / Q;
      if (drop < 0.2) again();
      return num({ prompt: 'A field party wants the roughness of ' + c[0] + '. They gauge a discharge of ' + sg(Q, 3) + ' m³/s through a cross-section of ' + fx(A, 1) + ' m² that wets ' + fx(W, 1) + ' m of bed and banks. Along ' + L + ' m of the channel the water surface drops ' + fx(drop, 2) + " m. What is Manning's " + tex('n') + ' for this reach, in SI units? Answer to two significant figures.',
        answer: n, sf: 2, unit: '', hints: ['Everything in the equation but the roughness was measured: get the velocity, the hydraulic radius and the slope from the data.', law + ', with ' + tex('V = Q/A') + '. Solve it for ' + tex('n') + '.'],
        why: tex('V = ' + sg(Q, 3) + '/' + fx(A, 1) + ' = ' + sg(Q / A, 3)) + ' m/s, ' + tex('R = ' + fx(A, 1) + '/' + fx(W, 1) + ' = ' + sg(R, 3)) + ' m and ' + tex('S = ' + fx(drop, 2) + '/' + L + ' = ' + sg(S, 3)) + ', so ' + tex('n = \\dfrac{' + sg(R, 3) + '^{2/3} \\times \\sqrt{' + sg(S, 3) + '}}{' + sg(Q / A, 3) + '} = ' + sg(n, 2)) + '. ' +
          (n < 0.0455 ? 'Natural streams with stones and bends commonly give values near this.' : 'So high a value says that ' + (/weeds/.test(c[0]) ? 'weeds' : 'boulders') + ' take much of the energy of the flow.'),
        meta: { kind: kind, py: 'earth.manning(1, ' + A + ' / ' + W + ', ' + drop + ' / ' + L + ') * ' + A + ' / ' + Q } });
    }
    if (kind === 'depth') {
      const w = r.pick([['A river on a broad plain', [0.026, 0.034, 0.002], [0.2, 0.7, 0.1], [90, 220, 5]], ['A wide river with a gravel bed', [0.030, 0.038, 0.002], [0.8, 2, 0.1], [40, 110, 5]]]);
      const n = r.step.apply(null, w[1]), fall = r.step.apply(null, w[2]), b = r.step.apply(null, w[3]), h0 = r.step(1.2, 4.5, 0.1), root = Math.sqrt(fall / 1000);
      const Q = Number(sg(b * Math.pow(h0, 5 / 3) * root / n, 3)), h = Math.pow(n * Q / (b * root), 0.6), V = Q / (b * h);
      if (b < 25 * h || V > 3.2 || V < 0.5) again();
      return num({ prompt: w[0] + ' is ' + b + ' m wide and carries ' + s8S(Q, 3) + " m³/s. Its bed falls " + fx(fall, 1) + " m in every kilometer, and its Manning's " + tex('n') + ' is ' + fx(n, 3) + '. The channel is so wide that its hydraulic radius can be taken as its mean depth. How deep is the water on average? Answer in meters to two decimal places.',
        answer: h, dp: 2, tol: 0.01, unit: 'm', hints: ['Write the area as width times depth, so that the depth is the only unknown.', 'In SI units ' + tex('Q = \\dfrac{1}{n}\\,b\\,h^{5/3}S^{1/2}') + ', with the slope ' + tex('S') + ' as a fraction.'],
        why: tex('h^{5/3} = \\dfrac{nQ}{b\\sqrt{S}} = \\dfrac{' + fx(n, 3) + ' \\times ' + s8T(Q, 0) + '}{' + b + ' \\times \\sqrt{' + fx(fall / 1000, 4) + '}} = ' + sg(Math.pow(h, 5 / 3), 4)) + ', so ' + tex('h = ' + sg(Math.pow(h, 5 / 3), 4) + '^{3/5} = ' + fx(h, 2)) + ' m, and the water moves at ' + fx(V, 1) + ' m/s on average. Twice the discharge would run only ' + tex('2^{3/5} = 1.5') + ' times as deep.',
        meta: { kind: kind, py: 'earth.solve(lambda h: ' + b + ' * h * earth.manning(' + n + ', h, ' + fall + ' / 1000) - ' + Q + ', 0.05, 40)' } });
    }
    if (kind === 'gauging') {
      const gap = r.pick([1.5, 2, 2.5, 3, 4]), dm = r.step(0.6, 1.9, 0.1), vm = r.step(0.35, 1.2, 0.05), shape = r.pick([[0.45, 0.85, 1, 0.6], [0.55, 1, 0.8, 0.4], [0.4, 0.75, 1, 0.7], [0.35, 0.7, 1, 0.9, 0.5], [0.5, 0.9, 1, 0.75, 0.4]]);
      const d = shape.map(function (s) { return roundTo(dm * s * r.step(0.94, 1.06, 0.02), 2); }), v = shape.map(function (s) { return roundTo(vm * Math.pow(s, 0.6) * r.step(0.94, 1.06, 0.02), 2); });
      const q = d.map(function (x, i) { return gap * x * v[i]; }), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, Q = sum(q), flat = gap * sum(d) * sum(v) / d.length;
      if (q.concat([Q]).some(function (x) { return s8Edge(x, 2) < 0.03; }) || roundTo(sum(q.map(function (x) { return roundTo(x, 2); })), 2) !== roundTo(Q, 2) || Q - flat < 0.03 * Q) again();
      const G0 = fx(gap, gap % 1 ? 1 : 0), who = r.pick(['A hydrographer', 'A field party']);
      return tb({ prompt: who + ' gauges a stream at ' + ['four', 'five'][d.length - 4] + ' verticals, ' + G0 + ' m apart. Each vertical stands for the strip of water ' + G0 + ' m wide around it. From the depth and the mean velocity at each vertical, find the discharge of every strip and of the whole stream, in m³/s to two decimal places.',
        header: ['Distance from the bank (m)', 'Depth (m)', 'Mean velocity (m/s)', 'Discharge (m³/s)'],
        rows: d.map(function (x, i) { return [fx(gap * (i + 1), gap % 1 ? 1 : 0), fx(x, 2), fx(v[i], 2), { v: q[i], dp: 2 }]; }).concat([['Whole stream', '', '', { v: Q, dp: 2, tol: 0.01 }]]),
        hints: ['The discharge of a strip is its area times its mean velocity.', 'The area of a strip is its width times its depth. Add the strips for the whole stream.'],
        why: 'The first strip carries ' + tex(G0 + ' \\times ' + fx(d[0], 2) + ' \\times ' + fx(v[0], 2) + ' = ' + fx(q[0], 2)) + ' m³/s, and the others follow in the same way. The sum is ' + tex(q.map(function (x) { return fx(x, 2); }).join(' + ') + ' = ' + fx(Q, 2)) + ' m³/s. The mean depth times the mean velocity times the same width would give only ' + fx(flat, 2) + ' m³/s, because the deep strips are also the fast ones.',
        meta: { kind: kind, py: '(lambda q: q + [sum(q)])([' + d.map(function (x, i) { return v[i] + ' * ' + gap + ' * ' + x; }).join(', ') + '])' } });
    }
    const h1 = r.step(0.8, 2, 0.1), h2 = roundTo(h1 * r.pick([1.5, 1.8, 2, 2.2, 2.5, 2.8, 3]), 1), k = h2 / h1, two = function (x) { return Number(x.toPrecision(2)); };
    const right = two(Math.pow(k, 5 / 3)), wrong = [k, Math.pow(k, 2 / 3), k * k].map(two), say = function (x) { return 'About ' + sg(x, 2) + ' times as much'; };
    if (!spread(wrong.concat([right]), 0.1)) again();
    return mc(r, { prompt: r.pick(['After two days of rain a wide river has risen from a mean depth of ', 'Below a dam that has opened its gates, a wide river rises from a mean depth of ']) + fx(h1, 1) + ' m to ' + fx(h2, 1) + ' m. Its width, slope and roughness are the same as before, and its hydraulic radius is close to its depth. How much water does it carry now, compared with before?',
      right: say(right), wrong: wrong.map(say),
      hints: ['Deeper water has more area, and it also moves faster.', "By Manning's equation the velocity grows as " + tex('h^{2/3}') + ', and the area grows as ' + tex('h') + '.'],
      why: 'The discharge grows as ' + tex('h \\times h^{2/3} = h^{5/3}') + ', and ' + tex('(' + fx(h2, 1) + '/' + fx(h1, 1) + ')^{5/3} = ' + sg(right, 2)) + '. The velocity alone is ' + sg(wrong[1], 2) + ' times as great, and the depth ' + sg(wrong[0], 2) + ' times. Each extra meter of depth adds more water than the one before.',
      meta: { kind: kind } });
  };

  // structures beside a river: [sentence for a return period T and a time in use of n years, return periods, times in use]
  const s8Works = [
    [function (T, n) { return 'A highway bridge is built to pass the ' + T + '-year flood and is meant to stand for ' + n + ' years.'; }, [50, 100, 200], [50, 60, 75, 80]],
    [function (T, n) { return 'A culvert under a farm road is sized for the ' + T + '-year flood and will be in use for ' + n + ' years.'; }, [10, 20, 25, 50], [12, 15, 20, 25, 30, 40]],
    [function (T, n) { return 'The ' + T + '-year flood would just reach the floor of a house, and its owners will pay off their loan over ' + n + ' years.'; }, [50, 100, 200, 500], [15, 20, 25, 30]],
    [function (T, n) { return 'A temporary dam keeps a river out of a building pit for ' + n + ' years and holds back anything less than the ' + T + '-year flood.'; }, [5, 10, 20, 25], [2, 3, 4]]
  ];
  // the same kinds of structures with a choice of return periods and of years in use, for a comparison
  const s8Rivals = [
    ['The temporary dam', [5, 10, 20, 25], [1, 2, 3, 4]], ['The farm levee', [10, 20, 25], [10, 15, 20, 25]], ['The culvert', [10, 25, 50], [15, 20, 25, 30]], ['The footbridge', [10, 20, 25, 50], [10, 15, 20, 30]],
    ['The town levee', [50, 100, 200], [40, 50, 60]], ['The highway bridge', [50, 100, 200], [60, 75, 80, 100]]
  ];
  const s8Ranks = ['largest', 'second largest', 'third largest', 'fourth largest', 'fifth largest', 'sixth largest'];
  // the k largest yearly peaks of an invented record (m³/s), largest first
  const s8Peaks = function (r, k) { const v = [r.step(260, 1400, 10)]; while (v.length < k) v.push(Math.round(v[v.length - 1] * r.step(0.83, 0.95, 0.01))); return v; };
  G['S8-08'] = function (r) {
    const kind = r.pick(['risk', 'design flood', 'ranked record', 'worksheet', 'most exposed']), same = ' Take the chance as the same in every year.';
    if (kind === 'risk') {
      const w = r.pick(s8Works), T = r.pick(w[1]), n = r.pick(w[2]), none = r.int(0, 2) === 0, miss = Math.pow(1 - 1 / T, n), ans = 100 * (none ? miss : 1 - miss), add = 100 * n / T;
      return num({ prompt: w[0](T, n) + ' What is the chance that ' + (none ? 'no flood' : 'at least one flood') + ' that large or larger comes in that time?' + same + ' Answer in percent to one decimal place.',
        answer: ans, dp: 1, unit: '%', hints: [none ? 'Every one of the years must pass without such a flood.' : 'Find the chance of the opposite first: every one of the years passes without such a flood.', 'In one year the chance of no such flood is ' + tex('1 - 1/T') + ', and the chances of separate years multiply.'],
        why: (none ? tex('(1 - 1/' + T + ')^{' + n + '} = ' + fx(miss, 4)) : tex('1 - (1 - 1/' + T + ')^{' + n + '} = 1 - ' + fx(miss, 4) + ' = ' + fx(1 - miss, 4))) + ', or ' + fx(ans, 1) + '%. ' +
          (none ? 'The chance of at least one such flood is the rest, ' + fx(100 - ans, 1) + '%.' : add > 100 ? 'Adding up the yearly chances would give ' + s8S(add, 3) + '%, which cannot be.' : add - ans > 2 ? 'Adding up the yearly chances would give ' + s8S(add, 3) + '%, because it counts a stretch with two floods twice.' : 'Adding up the yearly chances gives nearly the same, ' + s8S(add, 3) + '%, because the time is short beside the return period.'),
        meta: { kind: kind, py: none ? '100 * (1 - earth.risk(' + T + ', ' + n + '))' : '100 * earth.risk(' + T + ', ' + n + ')' } });
    }
    if (kind === 'design flood') {
      const w = r.pick([['A pumping station on a river bank is to serve for ', [20, 25, 30, 40]], ['A temporary dam around the site of a bridge pier is needed for ', [2, 3, 4, 5]], ['A waste pond beside a river will be in use for ', [15, 20, 30, 50]]]);
      const n = r.pick(w[1]), p = r.pick([5, 10, 15, 20, 25, 30]), T = 1 / (1 - Math.pow(1 - p / 100, 1 / n));
      if (T > 420 || T < 8) again();
      return num({ prompt: w[0] + n + ' years. A ' + p + '% chance of being flooded at least once in that time is acceptable. What is the return period of the flood it must be built to keep out?' + same + ' Answer in years to three significant figures.',
        answer: T, sf: 3, unit: 'years', hints: ['The chance that all ' + n + ' years pass without such a flood must be ' + (100 - p) + '%.', 'Set ' + tex('(1 - 1/T)^{n}') + ' equal to that chance and solve for ' + tex('T') + '. Carry five or six decimals in the root.'],
        why: tex('1/T = 1 - ' + fx(1 - p / 100, 2) + '^{1/' + n + '} = ' + fx(1 / T, 5)) + ', so ' + tex('T = ' + s8S(T, 3)) + ' years. Building for the ' + n + '-year flood, as the time in use might suggest, would leave a chance of ' + fx(100 * (1 - Math.pow(1 - 1 / n, n)), 0) + '%.',
        meta: { kind: kind, py: 'earth.solve(lambda T: earth.risk(T, ' + n + ') - ' + p + ' / 100, 1.5, 5000)' } });
    }
    const river = r.pick(['The gauge on a small river has', 'A gauge below a mountain valley has', 'The gauge at an old mill has']);
    if (kind === 'ranked record') {
      const n = r.int(23, 88), v = s8Peaks(r, 5), order = r.shuffle(v), k = r.int(2, 5), x = v[k - 1], T = (n + 1) / k, chance = r.int(0, 1) === 1;
      if (order.indexOf(x) === k - 1) again();                          // its place in the list must not give its rank away
      return num({ prompt: river + ' recorded the highest flow of every year for ' + n + ' years. The five highest of these, in the order they came, were ' + order.slice(0, 4).join(', ') + ' and ' + order[4] + ' m³/s. With the largest as rank 1, use the return period ' + tex('(n + 1)/\\text{rank}') + '. ' +
        (chance ? 'What is the chance, in any one year, of a flood of ' + x + ' m³/s or more? Answer in percent to one decimal place.' : 'What is the return period of a flood of ' + x + ' m³/s? Answer in years to one decimal place.'),
        answer: chance ? 100 / T : T, dp: 1, unit: chance ? '%' : 'years', hints: ['Put the floods in order of size. The order in which they came does not matter.', chance ? 'The chance in one year is one divided by the return period.' : tex('n') + ' is the number of years on record, not the number of floods in the list.'],
        why: 'It is the ' + s8Ranks[k - 1] + ' flood on record, so ' + tex('T = \\dfrac{' + n + ' + 1}{' + k + '} = ' + fx(T, 1)) + ' years' + (chance ? ' and ' + tex('1/T = ' + k + '/' + (n + 1) + ' = ' + fx(1 / T, 4)) + ', or ' + fx(100 / T, 1) + '%. ' : '. ') +
          'In ' + n + ' years of record it was reached or passed in ' + k + '.',
        meta: { kind: kind, py: (chance ? '100 / ' : '') + '[t for v, k, t in earth.return_period([' + order.join(', ') + '] + [1] * ' + (n - 5) + ') if v == ' + x + '][0]' } });
    }
    if (kind === 'worksheet') {
      const N = r.pick([36, 40, 42, 45, 48, 50, 54, 60, 64, 72]), m = r.pick([5, 10, 20]), v = s8Peaks(r, 6), order = r.shuffle(v);
      const ks = r.shuffle([1, 2, 3, 4, 5, 6].filter(function (k) { return (10 * N) % k === 0; })).slice(0, 3);          // return periods exact to one decimal
      const T = ks.map(function (k) { return N / k; }), risk = T.map(function (t) { return 100 * (1 - Math.pow(1 - 1 / t, m)); });
      if (risk.some(function (x) { return s8Edge(x, 1) < 0.06; })) again();
      return tb({ prompt: river + ' recorded the highest flow of every year for ' + (N - 1) + ' years. The six highest of these, in the order they came, were ' + order.slice(0, 5).join(', ') + ' and ' + order[5] + ' m³/s. With the largest as rank 1, use the return period ' + tex('(n + 1)/\\text{rank}') + ', and take the chance as the same in every year. Fill in the return period of each flood below and the chance that one as large or larger comes at least once in the next ' + m + ' years. Give every number to one decimal place.',
        header: ['Flood (m³/s)', 'Return period (years)', 'Chance in the next ' + m + ' years (%)'],
        rows: ks.map(function (k, i) { return [String(v[k - 1]), { v: T[i], dp: 1 }, { v: risk[i], dp: 1 }]; }),
        hints: ['Rank the six floods by size before you divide.', 'The chance of at least one in ' + m + ' years is ' + tex('1 - (1 - 1/T)^{' + m + '}') + '.'],
        why: ks.map(function (k, i) { return 'The flood of ' + v[k - 1] + ' m³/s is the ' + s8Ranks[k - 1] + ': ' + tex(N + '/' + k + ' = ' + fx(T[i], 1)) + ' years, and ' + tex('1 - (1 - ' + k + '/' + N + ')^{' + m + '} = ' + fx(risk[i], 1) + '\\%') + '.'; }).join(' ') + ' The largest flood gets ' + N + ' years only because the record is that long; its true return period may be very different.',
        meta: { kind: kind, py: '[x for k in (' + ks.join(', ') + ') for x in (' + N + ' / k, 100 * earth.risk(' + N + ' / k, ' + m + '))]' } });
    }
    const four = r.shuffle(s8Rivals).slice(0, 4).map(function (w) { const T = r.pick(w[1]), n = r.pick(w[2]); return { name: w[0], T: T, n: n, p: 100 * (1 - Math.pow(1 - 1 / T, n)) }; });
    const best = four.slice().sort(function (a, b) { return b.p - a.p; }), shortest = Math.min.apply(null, four.map(function (w) { return w.T; })), longest = Math.max.apply(null, four.map(function (w) { return w.n; }));
    // one of the two shortcuts, the lowest protection or the longest use, must point to a wrong one; the best must be clear
    if (best[0].p - best[1].p < 8 || (best[0].T === shortest && best[0].n === longest) || new Set(four.map(function (w) { return w.T + '/' + w.n; })).size < 4) again();
    const say = function (w) { return w.name + ', built for the ' + w.T + '-year flood and in use for ' + w.n + (w.n === 1 ? ' year' : ' years'); };
    return mc(r, { prompt: 'Four structures stand beside the same river. Each is safe from any flood smaller than the one it was built for, and each will be in use for a certain time.' + same + ' Which of them is most likely to be flooded at least once while it is in use?',
      right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['A short return period and a long time in use both raise the chance, so neither decides alone.', 'The chance of at least one such flood in ' + tex('n') + ' years is ' + tex('1 - (1 - 1/T)^n') + '.'],
      why: 'The chances are ' + best.map(function (w) { return fx(w.p, 0) + '% for ' + w.name.replace('The', 'the') + (w === best[0] ? ', ' + tex('1 - (1 - 1/' + w.T + ')^{' + w.n + '}') : ''); }).join('; ') + '. ' +
        (best[0].T === shortest ? 'Here the weakest protection does decide, but only because it must last long enough.' : best[0].n === longest ? 'Weaker protection elsewhere matters less, because those structures are needed for a shorter time.' : 'The structure with the weakest protection is not in use long enough, and the one that stands longest is better protected.'),
      meta: { kind: kind } });
  };

  // ---------------------------------------------------------------------------------------------------------------------
  // S9, hydrogeology: Darcy's law, layered ground, wells at steady flow (Thiem) and over time (Theis, Cooper–Jacob), retardation
  // ---------------------------------------------------------------------------------------------------------------------
  // a number as text, with commas from 10,000 up; the same inside math; n significant figures written out in full;
  // the distance of x from the nearest rounding boundary at d decimals, in units of the last place; two significant figures as a number
  const s9N = function (x, d) {
    const p = fx(x, d || 0).split('.');
    if (p[0].replace('-', '').length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return p.join('.');
  };
  const s9T = function (x, d) { return s9N(x, d).replace(/,/g, '{,}'); };
  const s9S = function (x, n) {
    const e = parts(x, n)[1], k = Math.pow(10, Math.max(0, e - n + 1));
    return e < n ? fx(x, n - 1 - e) : s9N(roundTo(x / k, 0) * k, 0);
  };
  const s9Sm = function (x, n) { return s9S(x, n).replace(/,/g, '{,}'); };
  const s9Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };
  const s9Two = function (x) { return Number(x.toPrecision(2)); };
  const s9Times = function (k) { return k === 2 ? 'twice' : k + ' times'; };
  const s9Gpm = function (q) { return q * 264.172 / 1440; };               // m³/day as U.S. gallons per minute

  // aquifers: [what they are made of, hydraulic conductivity (m/day), porosity, gradient]
  const s9Aquifers = [
    ['fine sand', [2, 8, 0.5], [0.30, 0.38, 0.01], [0.003, 0.012, 0.001]],
    ['medium sand', [9, 25, 1], [0.29, 0.36, 0.01], [0.002, 0.008, 0.0005]],
    ['coarse sand', [28, 70, 2], [0.27, 0.34, 0.01], [0.001, 0.005, 0.0005]],
    ['sand and gravel', [80, 240, 10], [0.22, 0.30, 0.01], [0.0006, 0.003, 0.0002]]
  ];
  G['S9-02'] = function (r) {
    const kind = r.pick(['discharge', 'seepage velocity', 'conductivity', 'three wells', 'direction']);
    if (kind === 'three wells') {
      const L1 = r.step(200, 700, 10), L2 = r.step(200, 700, 10), hA = r.step(60, 320, 0.01), hB = roundTo(hA - r.step(1.2, 8, 0.1) * L1 / 1000, 2), hC = roundTo(hB - r.step(1.2, 8, 0.1) * L2 / 1000, 2);
      const h = [hA, hB, hC], dep = h.map(function () { return r.step(1.8, 14, 0.01); }), top = h.map(function (x, i) { return roundTo(x + dep[i], 2); }), g1 = 1000 * (hA - hB) / L1, g2 = 1000 * (hB - hC) / L2;
      if (Math.max(g1, g2) < 1.4 * Math.min(g1, g2) || s9Edge(g1, 2) < 0.03 || s9Edge(g2, 2) < 0.03) again();
      const row = function (name, i, g) { return [name, fx(top[i], 2), fx(dep[i], 2), { v: h[i], dp: 2 }, g == null ? '' : { v: g, dp: 2 }]; };
      return tb({ prompt: 'Three wells in one aquifer stand in line with the flow: the second is ' + L1 + ' m beyond the first, and the third ' + L2 + ' m beyond the second. Find the head in each well, and the gradient from each well to the next in meters per kilometer. Give every number to two decimal places.',
        header: ['Well', 'Top of casing (m above sea level)', 'Depth to water below it (m)', 'Head (m above sea level)', 'Gradient to the next well (m per km)'], rows: [row('First', 0, g1), row('Second', 1, g2), row('Third', 2)],
        hints: ['The head is the elevation at which the water stands in the well.', 'Divide the drop in head between two wells by the distance between them, and count the distance in kilometers.'],
        why: 'In the first well the head is ' + tex(fx(top[0], 2) + ' - ' + fx(dep[0], 2) + ' = ' + fx(hA, 2)) + ' m, and the other two follow in the same way. The gradients are ' + tex('1000 \\times \\dfrac{' + fx(hA, 2) + ' - ' + fx(hB, 2) + '}{' + L1 + '} = ' + fx(g1, 2)) + ' and ' + tex('1000 \\times \\dfrac{' + fx(hB, 2) + ' - ' + fx(hC, 2) + '}{' + L2 + '} = ' + fx(g2, 2)) +
          ' m per km. If the same water passes through both stretches, the aquifer is thinner or less conductive in the ' + (g1 > g2 ? 'first' : 'second') + ', where the gradient is steeper.',
        meta: { kind: kind, py: '(lambda a, b, c: [a, (a - b) / (' + L1 + ' / 1000), b, (b - c) / (' + L2 + ' / 1000), c])(' + h.map(function (x, i) { return top[i] + ' - ' + dep[i]; }).join(', ') + ')' } });
    }
    if (kind === 'direction') {
      const w = r.shuffle(r.pick([['north', 'south'], ['east', 'west'], ['farm', 'school'], ['mill', 'church']])), L = r.step(160, 600, 10), dh = r.step(0.5, 4.2, 0.05), dd = r.step(0.8, 6, 0.05);
      const dB = r.step(2, 7, 0.05), dA = roundTo(dB + dd, 2), hB = r.step(60, 240, 0.05), hA = roundTo(hB + dh, 2), tA = roundTo(hA + dA, 2), tB = roundTo(hB + dB, 2);
      const ih = s9Two(dh / L), id = s9Two(dd / L), il = s9Two((tA - tB) / L);
      if (ih < 0.0012 || id < 0.0012 || !spread([ih, id, il], 0.1)) again();          // the well with the higher head has the deeper water and stands on higher ground
      const say = function (a, b, i) { return 'From the ' + a + ' well toward the ' + b + ' well, with a gradient of ' + sg(i, 2); };
      const tell = r.shuffle([[w[0], tA, dA], [w[1], tB, dB]]).map(function (x) { return 'at the ' + x[0] + ' well the top of the casing is ' + fx(x[1], 2) + ' m above sea level and the water lies ' + fx(x[2], 2) + ' m below it'; });
      return mc(r, { prompt: 'Two wells in the same aquifer stand ' + L + ' m apart. A survey finds that ' + tell.join('; ') + '. Which way does the groundwater move between them, and under what gradient?',
        right: say(w[0], w[1], ih), wrong: [say(w[1], w[0], id), say(w[0], w[1], il), say(w[1], w[0], ih)],
        hints: ['A depth to water says nothing by itself, because the two casings do not stand at the same elevation.', 'Turn each depth into a head. Water moves from the higher head to the lower, and the gradient is the difference in head divided by the distance.'],
        why: 'The heads are ' + tex(fx(tA, 2) + ' - ' + fx(dA, 2) + ' = ' + fx(hA, 2)) + ' m in the ' + w[0] + ' well and ' + tex(fx(tB, 2) + ' - ' + fx(dB, 2) + ' = ' + fx(hB, 2)) + ' m in the ' + w[1] + ' well, so the water moves from the ' + w[0] + ' well toward the ' + w[1] + ' one, and ' + tex('\\dfrac{' + fx(hA, 2) + ' - ' + fx(hB, 2) + '}{' + L + '} = ' + sg(ih, 2)) +
          '. The water lies deeper below the ' + w[0] + ' well only because the land is higher there.',
        meta: { kind: kind } });
    }
    const a = r.pick(s9Aquifers), K = r.step.apply(null, a[1]), n = r.step.apply(null, a[2]), i0 = r.step.apply(null, a[3]);
    if (kind === 'conductivity' && a[0] !== 'sand and gravel' && r.int(0, 1) === 1) {
      const len = r.step(15, 40, 5), area = r.step(20, 80, 5), dh = r.step(8, 48, 1), t = r.pick([2, 4, 5, 8, 10, 15, 20, 30]), V = Number((K / 14.4 * dh / len * area * t).toPrecision(3)), k = V * len / (area * dh * t);
      if (V < 100 || V > 3000 || dh > 2 * len) again();
      return num({ prompt: 'In the laboratory, water runs steadily through a tube packed with ' + a[0] + '. The sand fills ' + len + ' cm of the tube, which has a cross-section of ' + area + ' cm², and the head drops by ' + dh + ' cm from one end of the sand to the other. In ' + t + ' minutes ' + s9N(V, V < 1000 && V % 1 ? 1 : 0) + ' cm³ of water come through. What is the hydraulic conductivity of the sand? Use 1 cm/min = 14.4 m/day. Answer in m/day to three significant figures.',
        answer: k * 14.4, sf: 3, unit: 'm/day', hints: ["Darcy's law holds for the tube: find the discharge from the volume and the time, and the gradient from the drop in head and the length.", tex('K = \\dfrac{Q}{iA}') + ', in centimeters and minutes at first.'],
        why: tex('K = \\dfrac{V L}{A\\,\\Delta h\\,t} = \\dfrac{' + s9T(V, V % 1 ? 1 : 0) + ' \\times ' + len + '}{' + area + ' \\times ' + dh + ' \\times ' + t + '} = ' + sg(k, 3)) + ' cm/min, and ' + tex(sg(k, 3) + ' \\times 14.4 = ' + s9Sm(k * 14.4, 3)) + ' m/day. Sand packed in a tube has lost the layering it had in the ground, so a field test can give another value.',
        meta: { kind: kind, py: '1440 / 100 * ' + V + ' / ' + t + ' / earth.darcy(1, ' + dh + ' / ' + len + ', ' + area + ')' } });
    }
    const L = kind === 'conductivity' ? r.step(60, 200, 10) : r.step(150, 900, 10), dh = roundTo(i0 * L * r.step(0.9, 1.1, 0.02), 2), h1 = r.step(38, 260, 0.01), h2 = roundTo(h1 - dh, 2), i = dh / L, b = r.step(5, 32, 1);
    if (dh < (kind === 'conductivity' ? 0.2 : 0.4)) again();
    const slope = tex('i = \\dfrac{' + fx(h1, 2) + ' - ' + fx(h2, 2) + '}{' + L + '} = ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)));
    if (kind === 'conductivity') {
      const wet = r.step(2, 6, 0.5), W = r.step(100, 400, 20), Q = Number(sg(K * i * wet * W, 3)), k = Q / (i * wet * W);
      return num({ prompt: 'A ditch has been cut through ' + a[0] + ' down to clay. The lowest ' + fx(wet, 1) + ' m of the ' + a[0] + ' are full of water, and along ' + W + ' m of its length the ditch takes in ' + s9S(Q, 3) + ' m³/day from one side. Two wells on that side, ' + L + ' m apart in line with the flow, have heads of ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. What is the hydraulic conductivity of the ' + a[0] + '? Answer in m/day to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['All of this water comes through a section as high as the saturated part of the layer and as long as the stretch of ditch.', "Solve Darcy's law for the conductivity: " + tex('K = \\dfrac{Q}{iA}') + '.'],
        why: slope + ' and ' + tex('A = ' + fx(wet, 1) + ' \\times ' + W + ' = ' + s9T(wet * W)) + ' m², so ' + tex('K = \\dfrac{' + s9Sm(Q, 3) + '}{' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + ' \\times ' + s9T(wet * W) + '} = ' + s9Sm(k, 3)) + ' m/day. A value found this way is a mean over all the ground between the wells.',
        meta: { kind: kind, py: Q + ' / earth.darcy(1, (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + wet + ' * ' + W + ')' } });
    }
    if (kind === 'discharge') {
      const W = r.step(100, 900, 50), Q = K * i * b * W;
      return num({ prompt: 'Two wells in a confined aquifer of ' + a[0] + ' stand ' + L + ' m apart, one straight down the flow from the other. Their heads are ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. The aquifer is ' + b + ' m thick and has a hydraulic conductivity of ' + K + ' m/day. How much groundwater passes each day under ' + r.pick([W + ' m of a road that runs at a right angle to the flow', 'a property line ' + W + ' m long that runs at a right angle to the flow']) + '? Answer in m³/day to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/day', hints: ['The gradient is the drop in head divided by the distance between the wells.', "Darcy's law is " + tex('Q = KiA') + '. The area is what the water flows through: the thickness of the aquifer times the length of the line it passes under.'],
        why: slope + ', and ' + tex('Q = KiA = ' + K + ' \\times ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + ' \\times (' + b + ' \\times ' + W + ') = ' + s9Sm(Q, 3)) + ' m³/day, or about ' + s9S(s9Gpm(Q), 2) + ' gallons per minute. The porosity is not needed: it sets how fast the water moves, not how much passes.',
        meta: { kind: kind, py: 'earth.darcy(' + K + ', (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + b + ' * ' + W + ')' } });
    }
    const v = K * i / n;
    return num({ prompt: r.pick(['In a buried valley', 'Under a river terrace']) + ', two wells in line with the flow of an aquifer of ' + a[0] + ' stand ' + L + ' m apart and have heads of ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. The aquifer has a hydraulic conductivity of ' + K + ' m/day and a porosity of ' + fx(n, 2) + '. How far does the groundwater itself travel in a year of 365 days? Answer in meters to three significant figures.',
      answer: 365 * v, sf: 3, unit: 'm', hints: ["Darcy's law spreads the flow over the whole section, grains and all, but the water moves only through the pores.", 'The speed of the water is ' + tex('v = Ki/n') + '.'],
      why: slope + ', so ' + tex('v = \\dfrac{' + K + ' \\times ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + '}{' + fx(n, 2) + '} = ' + sg(v, 3)) + ' m/day, and in 365 days the water goes ' + s9S(365 * v, 3) + ' m. Without the porosity the answer would be ' + s9S(365 * v * n, 3) + ' m, which is the Darcy flux and not the speed of the water.',
      meta: { kind: kind, py: '365 * earth.seepage_velocity(' + K + ', (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + n + ')' } });
  };

  // beds: [what they are, hydraulic conductivity (m/day)], from the least to the most conductive
  const s9Beds = [['silt', [0.02, 0.2, 0.01]], ['fine sand', [2, 8, 0.5]], ['medium sand', [9, 25, 1]], ['coarse sand', [28, 70, 2]], ['gravel', [100, 300, 10]]];
  const s9Bed = function (r, k) { return { name: s9Beds[k][0], K: r.step.apply(null, s9Beds[k][1]), b: r.step(1.5, 8, 0.5) }; };
  G['S9-03'] = function (r) {
    const kind = r.pick(['along', 'across', 'missing layer', 'shares', 'clay seam']), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    if (kind === 'clay seam') {
      const s = s9Bed(r, r.pick([2, 3])), thick = r.step(8, 24, 1), seam = r.step(0.2, 1, 0.1), Kc = r.step(0.0005, 0.004, 0.0005), B = thick + seam, cut = 100 * (1 - (s.K * thick + Kc * seam) / B / s.K), f = s.K * (thick / s.K + seam / Kc) / B;
      const down = fx(cut, 1) + '% lower', times = function (x) { return 'about ' + s9N(s9Two(x)) + ' times lower'; };
      if (cut < 1.5 || !spread([f, s.K / Kc], 0.5)) again();
      const say = function (x, y) { return 'Along the layers ' + x + ', straight down through them ' + y; };
      return mc(r, { prompt: 'A borehole finds ' + thick + ' m of ' + s.name + ' with a single seam of clay ' + fx(seam, 1) + ' m thick in it. The sand has a hydraulic conductivity of ' + s.K + ' m/day and the clay ' + String(Kc) + ' m/day. How does the conductivity of the whole, sand and clay together, compare with that of the sand alone?',
        right: say(down, times(f)), wrong: [say(times(f), down), say(down, down), say(down, times(s.K / Kc))],
        hints: ['Along the layers the water can keep to the sand. Going down it must cross the clay.', 'Along the layers take the mean weighted by thickness. Across them divide the whole thickness by the sum of ' + tex('b/K') + '.'],
        why: 'Along the layers ' + tex('K = \\dfrac{' + s.K + ' \\times ' + thick + ' + ' + String(Kc) + ' \\times ' + fx(seam, 1) + '}{' + fx(B, 1) + '} = ' + sg((s.K * thick + Kc * seam) / B, 3)) + ' m/day, and across them ' + tex('K = \\dfrac{' + fx(B, 1) + '}{' + thick + '/' + s.K + ' + ' + fx(seam, 1) + '/' + String(Kc) + '} = ' + (s.K / f < 0.001 ? tsg(s.K / f, 3) : sg(s.K / f, 3))) +
          ' m/day. A seam that hardly matters to a well can all but stop water from seeping down.',
        meta: { kind: kind } });
    }
    if (kind === 'missing layer') {
      const u = s9Bed(r, r.pick([1, 2])), l = s9Bed(r, r.pick([3, 4])), b1 = r.step(4, 16, 0.5), B = b1 + l.b, Km = Number(sg((u.K * b1 + l.K * l.b) / B, 3)), K2 = (Km * B - u.K * b1) / l.b;
      return num({ prompt: 'A pumping test gives an aquifer ' + fx(B, 1) + ' m thick a mean hydraulic conductivity of ' + s9S(Km, 3) + ' m/day along its layers. The upper ' + fx(b1, 1) + ' m are ' + u.name + ', and a test in that part alone gives ' + u.K + ' m/day. The rest is ' + l.name + '. What is the hydraulic conductivity of the ' + l.name + '? Answer in m/day to three significant figures.',
        answer: K2, sf: 3, unit: 'm/day', hints: ['Conductivity times thickness adds up: the whole aquifer has the sum of its two parts.', 'Take the share of the ' + u.name + ' from the whole, then divide by the thickness of the ' + l.name + '.'],
        why: tex('K_2 = \\dfrac{' + s9Sm(Km, 3) + ' \\times ' + fx(B, 1) + ' - ' + u.K + ' \\times ' + fx(b1, 1) + '}{' + fx(l.b, 1) + '} = ' + s9Sm(K2, 3)) + ' m/day. The ' + u.name + ' makes up ' + fx(100 * b1 / B, 0) + '% of the thickness but carries only ' + fx(100 * u.K * b1 / (Km * B), 0) + '% of the water.',
        meta: { kind: kind, py: 'earth.solve(lambda k: earth.effective_conductivity([' + u.K + ', k], [' + b1 + ', ' + l.b + ']) - ' + Km + ', 1, 1000)' } });
    }
    const ks = kind === 'shares' ? r.shuffle([1, 2, 3, 4]).slice(0, 3) : kind === 'along' ? r.shuffle([0, 1, 2, 3, 4]).slice(0, 3) : r.shuffle([r.pick([0, 0, 1])].concat(r.shuffle([2, 3, 4]).slice(0, 2)));
    const beds = ks.map(function (k) { return s9Bed(r, k); }), B = sum(beds.map(function (x) { return x.b; })), Kb = beds.map(function (x) { return x.K * x.b; }), bK = beds.map(function (x) { return x.b / x.K; });
    const most = Kb.indexOf(Math.max.apply(null, Kb)), slow = bK.indexOf(Math.max.apply(null, bK)), q = Kb.map(function (x) { return 100 * x / sum(Kb); }), dh = bK.map(function (x) { return 100 * x / sum(bK); });
    if (kind === 'shares') {
      if (most === slow || q.concat(dh).some(function (x) { return x < 0.5; })) again();
      return tb({ prompt: 'Three level layers make up one aquifer. When water moves along them, each carries a share of the flow. When water moves straight down through them, each takes a share of the loss of head. Fill in both shares, in percent to one decimal place.',
        header: ['Layer', 'Thickness (m)', 'Hydraulic conductivity (m/day)', 'Share of the flow along the layers (%)', 'Share of the loss of head going down (%)'],
        rows: beds.map(function (x, i) { return [x.name[0].toUpperCase() + x.name.slice(1), fx(x.b, 1), String(x.K), { v: q[i], dp: 1, tol: 0.1 }, { v: dh[i], dp: 1, tol: 0.1 }]; }),
        hints: ['Along the layers all three share one gradient, so the flow in each goes as ' + tex('Kb') + '.', 'Going down, the same flow crosses all three, so the loss of head in each goes as ' + tex('b/K') + '.'],
        why: 'Along the layers the products ' + tex('Kb') + ' are ' + Kb.map(function (x) { return String(roundTo(x, 2)); }).join(', ') + ' m²/day, ' + roundTo(sum(Kb), 2) + ' in all, and each share is its part of that. Going down, the ratios ' + tex('b/K') + ' are ' + bK.map(function (x) { return sg(x, 3); }).join(', ') + ' days, ' + sg(sum(bK), 3) + ' in all. The ' +
          beds[most].name + ' leads the flow along the layers, and the ' + beds[slow].name + ' holds back the flow across them.',
        meta: { kind: kind, py: '(lambda K, b: [x for k, t in zip(K, b) for x in (100 * k * t / sum(b) / earth.effective_conductivity(K, b), 100 * t / k * earth.effective_conductivity(K, b, "across") / sum(b))])([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '])' } });
    }
    const list = beds.map(function (x, i) { return fx(x.b, 1) + ' m of ' + x.name + (i ? ' with ' : ' with a hydraulic conductivity of ') + x.K + ' m/day'; }), where = r.pick(['Under a river terrace a borehole meets three level layers: ', 'In a filled valley an aquifer consists of three level layers: ', 'On a delta a borehole meets three level layers: ']) + list[0] + ', ' + list[1] + ' and ' + list[2] + '. ';
    if (kind === 'along') {
      const k = sum(Kb) / B, share = Math.max.apply(null, q);
      if (share < 50) again();
      return num({ prompt: where + 'What single hydraulic conductivity would carry the same flow along the layers? Answer in m/day to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['Along the layers the flows add up, and a thick layer counts for more than a thin one.', 'Take the mean of the conductivities weighted by thickness.'],
        why: tex('K = \\dfrac{' + beds.map(function (x) { return x.K + ' \\times ' + fx(x.b, 1); }).join(' + ') + '}{' + fx(B, 1) + '} = ' + s9Sm(k, 3)) + ' m/day. The ' + beds[most].name + (share > 99.4 ? ' carries almost all of the flow.' : ' alone carries ' + fx(share, 0) + '% of the flow.'),
        meta: { kind: kind, py: 'earth.effective_conductivity([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '])' } });
    }
    const k = B / sum(bK), lost = Math.max.apply(null, dh);
    if (lost < 50) again();
    return num({ prompt: where + r.pick(['Rainwater seeps straight down through all three.', 'Water leaks straight down through all three toward a deeper aquifer.']) + ' What single hydraulic conductivity describes this flow? Answer in m/day to three significant figures.',
      answer: k, sf: 3, unit: 'm/day', hints: ['The same water must cross every layer, one after the other, so the resistances add up.', 'A layer resists as ' + tex('b/K') + '. Divide the whole thickness by the sum of these.'],
      why: tex('K = \\dfrac{' + fx(B, 1) + '}{' + beds.map(function (x) { return fx(x.b, 1) + '/' + x.K; }).join(' + ') + '} = ' + s9Sm(k, 3)) + ' m/day. The ' + beds[slow].name + ' is ' + fx(100 * beds[slow].b / B, 0) + '% of the thickness and takes ' + (lost > 99.4 ? 'almost all' : fx(lost, 0) + '%') + ' of the loss of head. A mean weighted by thickness would give ' + s9S(sum(Kb) / B, 3) + ' m/day.',
      meta: { kind: kind, py: 'earth.effective_conductivity([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '], "across")' } });
  };

  const s9Wells = ['An irrigation well', "A town's well", 'A test well'];
  G['S9-07'] = function (r) {
    const kind = r.pick(['transmissivity', 'distance', 'pumping rate', 'worksheet', 'three distances']), who = r.pick(s9Wells);
    const law = tex('T = \\dfrac{Q\\ln(r_2/r_1)}{2\\pi(h_2 - h_1)}');
    if (kind === 'three distances') {
      const k = r.pick([2, 3, 4, 5]), m = r.pick([1, 2]), r1 = r.pick([5, 6, 8, 10, 12, 15, 20]), r2 = r1 * k, r3 = r2 * Math.pow(k, m), d = r.step(0.24, 0.98, 0.02);
      if (r3 > 800 || (k === 2 && m === 1)) again();
      const gap = (r3 - r2) / (r2 - r1), wrong = m === 1 ? [gap, 2, 1 / k] : [gap, 3, 1], say = function (x) { return fx(x * d, 2) + ' m'; };
      if (!spread(wrong.concat([m]).map(function (x) { return x * d; }), 0.1)) again();
      return mc(r, { prompt: 'Three observation wells stand ' + r1 + ' m, ' + r2 + ' m and ' + r3 + ' m from a well that pumps steadily from a confined aquifer. The water levels no longer change, and the head in the second observation well is ' + fx(d, 2) + ' m above the head in the first. How far above the head in the second is the head in the third?',
        right: say(m), wrong: wrong.map(say),
        hints: ['The same water crosses every circle around the pumped well, so the gradient weakens as the circles grow.', 'At steady flow the difference in head goes as ' + tex('\\ln(r_2/r_1)') + ': the ratio of the distances counts, not their difference.'],
        why: tex(r3 + '/' + r2 + ' = ' + r3 / r2) + ' and ' + tex(r2 + '/' + r1 + ' = ' + k) + (m === 1 ? '. Equal ratios of distance give equal differences in head, so it is ' + fx(d, 2) + ' m again, although the wells are ' + (r3 - r2) + ' m apart instead of ' + (r2 - r1) + ' m.' :
          ', and ' + tex('\\ln ' + k * k + ' = 2\\ln ' + k) + ', so the difference is twice ' + fx(d, 2) + ' m, or ' + fx(2 * d, 2) + ' m. The gap between the wells is ' + sg(gap, 2) + ' times as wide, but only the ratio of the distances counts.'),
        meta: { kind: kind } });
    }
    if (kind === 'worksheet') {
      const T = r.step(150, 900, 10), ds = r.pick([[20, 60, 180], [10, 40, 160], [15, 60, 240], [25, 75, 225], [20, 100, 300], [30, 90, 270]]), R = r.pick([400, 500, 600, 800]), qs = r.pick([[600, 900], [800, 1200], [900, 1500], [1000, 1600], [1200, 1800], [1200, 2400], [1500, 2500]]);
      const s = function (Q, d) { return Q * Math.log(R / d) / (2 * Math.PI * T); };
      if (s(qs[0], ds[2]) < 0.15 || s(qs[1], ds[0]) > 6) again();
      return tb({ prompt: 'A confined aquifer has a transmissivity of ' + T + ' m²/day. When a well in it is pumped until the levels no longer change, the drawdown fades to nothing ' + R + ' m away. Fill in the drawdown at three distances for two pumping rates, in meters to two decimal places.',
        header: ['Distance from the well', 'Drawdown at ' + s9N(qs[0]) + ' m³/day (m)', 'Drawdown at ' + s9N(qs[1]) + ' m³/day (m)'],
        rows: ds.map(function (d) { return [d + ' m', { v: s(qs[0], d), dp: 2, tol: 0.01 }, { v: s(qs[1], d), dp: 2, tol: 0.01 }]; }),
        hints: ['Use the edge, where the drawdown is zero, as the second distance.', 'At steady flow ' + tex('s = \\dfrac{Q}{2\\pi T}\\ln\\dfrac{R}{r}') + ', with ' + tex('R') + ' the distance to that edge.'],
        why: 'At ' + ds[0] + ' m the lower rate gives ' + tex('\\dfrac{' + s9T(qs[0]) + '}{2\\pi \\times ' + T + '}\\ln\\dfrac{' + R + '}{' + ds[0] + '} = ' + fx(s(qs[0], ds[0]), 2)) + ' m, and at ' + ds[2] + ' m it gives ' + tex('\\dfrac{' + s9T(qs[0]) + '}{2\\pi \\times ' + T + '}\\ln\\dfrac{' + R + '}{' + ds[2] + '} = ' + fx(s(qs[0], ds[2]), 2)) +
          ' m. Every drawdown is ' + s9Times(roundTo(qs[1] / qs[0], 2)) + ' as large at the higher rate, but a place ' + ds[2] / ds[0] + ' times closer to the well has only ' + fx(s(qs[0], ds[0]) / s(qs[0], ds[2]), 1) + ' times the drawdown.',
        meta: { kind: kind, py: '[' + ds.map(function (d) { return qs.map(function (Q) { return 'earth.thiem_T(' + Q + ', ' + d + ', 0, ' + R + ', 1) / ' + T; }).join(', '); }).join(', ') + ']' } });
    }
    if (kind === 'pumping rate') {
      const w = r.pick([['To keep a building pit dry, a well must hold the head at the edge of the pit, ', [40, 420, 5]], ['To keep water out of a shaft, a well must hold the head at the wall of the shaft, ', [30, 260, 5]]]);
      const T = r.step.apply(null, w[1]), r1 = r.pick([8, 10, 12, 15, 18, 20]), r2 = r.pick([90, 120, 150, 180, 200, 240]), d = r.step(1.8, 6.4, 0.1), Q = 2 * Math.PI * T * d / Math.log(r2 / r1);
      return num({ prompt: w[0] + r1 + ' m away from it, ' + fx(d, 1) + ' m below the head in an observation well ' + r2 + ' m away. The aquifer is confined and has a transmissivity of ' + T + ' m²/day. How much must the well pump once the levels no longer change? Answer in m³/day to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/day', hints: ['The flow is steady, so the same water crosses the circle through the near point and the circle through the far one.', 'Solve ' + law + ' for the pumping rate.'],
        why: tex('Q = \\dfrac{2\\pi \\times ' + T + ' \\times ' + fx(d, 1) + '}{\\ln(' + r2 + '/' + r1 + ')} = \\dfrac{' + s9Sm(2 * Math.PI * T * d, 4) + '}{' + fx(Math.log(r2 / r1), 3) + '} = ' + s9Sm(Q, 3)) + ' m³/day, or about ' + s9S(s9Gpm(Q), 2) + ' gallons per minute. Holding the water twice as low would take twice the rate.',
        meta: { kind: kind, py: T + ' / earth.thiem_T(1, ' + r1 + ', 0, ' + r2 + ', ' + d + ')' } });
    }
    const T0 = r.step(100, 2200, 10), r1 = r.pick([8, 10, 12, 15, 20, 25, 30]);
    if (kind === 'distance') {
      const far = r.step(160, 900, 10), lim = r.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), Q = 10 * roundTo(2 * Math.PI * T0 * r.step(0.6, 3.2, 0.1) / Math.log(far / r1) / 10, 0), s1 = roundTo(lim + Q * Math.log(far / r1) / (2 * Math.PI * T0), 2), x = 2 * Math.PI * T0 * (s1 - lim) / Q, d = r1 * Math.exp(x);
      if (Q < 200 || Q > 5000) again();
      return num({ prompt: who + ' pumps ' + s9N(Q) + ' m³/day from a confined aquifer with a transmissivity of ' + T0 + ' m²/day, and the water levels no longer change. The drawdown is ' + fx(s1, 2) + ' m in an observation well ' + r1 + " m away. A neighbor's well can stand a drawdown of no more than " + fx(lim, 1) + " m. How far from the pumped well must the neighbor's well be? Answer in meters to two significant figures.",
        answer: d, sf: 2, unit: 'm', hints: ['The difference between two drawdowns equals the difference between the two heads.', tex('s_1 - s_2 = \\dfrac{Q}{2\\pi T}\\ln\\dfrac{r_2}{r_1}') + '. Solve it for the logarithm first.'],
        why: tex('\\ln\\dfrac{r_2}{r_1} = \\dfrac{2\\pi \\times ' + T0 + ' \\times (' + fx(s1, 2) + ' - ' + fx(lim, 1) + ')}{' + s9T(Q) + '} = ' + fx(x, 2)) + ', so ' + tex('r_2 = ' + r1 + '\\,e^{' + fx(x, 2) + '} = ' + s9S(d, 2)) + ' m. The drawdown fades with the logarithm of the distance, so the last few tenths of a meter reach a long way out.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.thiem_T(' + Q + ', ' + r1 + ', -' + s1 + ', d, -' + lim + ') - ' + T0 + ', ' + (r1 + 1) + ', 5000)' } });
    }
    const r2 = r.pick([40, 50, 60, 80, 100, 120, 150, 200]), ln = Math.log(r2 / r1), Q = 10 * roundTo(2 * Math.PI * T0 * r.step(0.5, 3, 0.1) / ln / 10, 0), dh = roundTo(Q * ln / (2 * Math.PI * T0), 2), T = Q * ln / (2 * Math.PI * dh), heads = r.int(0, 1) === 1;
    if (r2 < 3 * r1 || Q < 200 || Q > 6000) again();
    const a = heads ? r.step(20, 180, 0.01) : r.step(0.3, 2.4, 0.01), near = heads ? a : roundTo(a + dh, 2), farther = heads ? roundTo(a + dh, 2) : a;
    return num({ prompt: who + ' has pumped ' + s9N(Q) + ' m³/day from a confined aquifer for so long that the water levels no longer change. The ' + (heads ? 'head' : 'drawdown') + ' is ' + fx(near, 2) + ' m in an observation well ' + r1 + ' m away and ' + fx(farther, 2) + ' m in one ' + r2 + ' m away. What is the transmissivity of the aquifer? Answer in m²/day to three significant figures.',
      answer: T, sf: 3, unit: 'm²/day', hints: ['At steady flow the same water crosses every circle around the well, so levels at two distances are enough.', heads ? law + '.' : law + '. The difference between the drawdowns equals the difference between the heads.'],
      why: tex('T = \\dfrac{' + s9T(Q) + ' \\times \\ln(' + r2 + '/' + r1 + ')}{2\\pi \\times (' + fx(Math.max(near, farther), 2) + ' - ' + fx(Math.min(near, farther), 2) + ')} = ' + s9Sm(T, 3)) + ' m²/day. ' + (heads ? 'Common logarithms in place of natural ones would make it 2.3 times too small.' : 'The level before pumping is not needed, because it drops out of the difference.'),
      meta: { kind: kind, py: heads ? 'earth.thiem_T(' + Q + ', ' + r1 + ', ' + near + ', ' + r2 + ', ' + farther + ')' : 'earth.thiem_T(' + Q + ', ' + r1 + ', -' + near + ', ' + r2 + ', -' + farther + ')' } });
  };

  // pumping tests in which u comes out even: [T (m²/day), S, distance (m), time (min), u], for one well and for a row of wells
  const s9Even = function (Ts, Ss, ds, us, lo, hi) {
    const out = [];
    Ts.forEach(function (T) { Ss.forEach(function (S) { ds.forEach(function (d) { us.forEach(function (u) {
      const t = 1440 * d * d * S / (4 * T * u);
      if (t >= lo && t <= hi && Math.abs(t - Math.round(t)) < 1e-6) out.push([T, S, d, Math.round(t), u]);
    }); }); }); });
    return out;
  };
  const s9Ts = [80, 100, 120, 150, 180, 200, 240, 250, 300, 360, 400, 450, 500, 600, 720, 800, 900, 1000, 1200], s9Ss = [5e-5, 8e-5, 1e-4, 1.2e-4, 1.5e-4, 2e-4, 2.4e-4, 3e-4, 4e-4, 5e-4];
  const s9One = s9Even(s9Ts, s9Ss, [20, 25, 30, 40, 50, 60, 75, 80, 90, 100, 120, 150], [0.005, 0.01, 0.02, 0.05, 0.1, 0.2], 6, 1440);
  const s9Row = s9Even(s9Ts, s9Ss, [10, 15, 20, 25, 30], [0.0001, 0.0002, 0.0004, 0.0005, 0.001, 0.002], 60, 2880);
  const s9W = function (u) { return roundTo(E().wellFunction(u), 2); };     // the well function as the prompts print it
  const s9List = function (us) { const t = us.map(function (u, i) { return fx(s9W(u), 2) + ' at ' + (i ? u : tex('u = ' + u)); }); return 'The well function ' + tex('W(u)') + ' is ' + t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] + '.'; };
  G['S9-08'] = function (r) {
    const kind = r.pick(['drawdown', 'transmissivity', 'later drawdown', 'worksheet', 'same drawdown']);
    if (kind === 'same drawdown') {
      const k = r.pick([2, 3, 4, 5, 1.5, 2.5]), r0 = r.pick([10, 12, 16, 20, 24, 30, 40]), t0 = r.pick([8, 10, 12, 15, 20, 25, 30, 40]), out = r.int(0, 3) > 0, d1 = out ? r0 : r0 * k, d2 = out ? r0 * k : r0, f = d2 / d1, s = r.step(0.2, 0.9, 0.05);
      const t1 = out ? t0 : t0 * k * k, vals = [f * f, f, 1 / (f * f), Math.sqrt(f)].map(function (x) { return Number((x * t1).toPrecision(3)); });
      if (t1 % 1 || t1 > 600 || !spread(vals, 0.1) || Math.min.apply(null, vals) < 1) again();
      const say = function (x) { return 'After about ' + s9N(x, x < 10 && x % 1 ? 1 : 0) + ' minutes'; };
      return mc(r, { prompt: 'A well in a wide, uniform, confined aquifer has just started to pump at a steady rate. An observation well ' + d1 + ' m away shows a drawdown of ' + fx(s, 2) + ' m after ' + t1 + ' minutes. When will an observation well ' + d2 + ' m away show the same drawdown?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['By the Theis equation the drawdown depends on distance and time only through ' + tex('u') + '. When is ' + tex('u') + ' the same at both wells?', tex('u = \\dfrac{r^2S}{4Tt}') + ', so ' + tex('r^2/t') + ' must be the same.'],
        why: tex(t1 + ' \\times \\left(\\dfrac{' + d2 + '}{' + d1 + '}\\right)^2 = ' + s9T(vals[0], vals[0] < 10 && vals[0] % 1 ? 1 : 0)) + ' minutes. ' + (out ? 'The drawdown spreads outward ever more slowly: to go ' + s9Times(k) + ' as far takes ' + s9N(k * k, k % 1 ? 1 : 0) + ' times as long.' : 'The farther well is ' + s9Times(k) + ' as far from the pumping and waits ' + s9N(k * k, k % 1 ? 1 : 0) + ' times as long for this drawdown.'),
        meta: { kind: kind } });
    }
    if (kind === 'drawdown') {
      const c = r.pick(s9One), T = c[0], S = c[1], d = c[2], t = c[3], u = c[4], w = s9W(u), Q = 10 * roundTo(4 * Math.PI * T * r.step(0.12, 0.6, 0.02) / 10, 0), s = Q * w / (4 * Math.PI * T);
      const all = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5], k = all.indexOf(u), from = r.int(Math.max(0, k - 3), Math.min(k - 1, 4));
      if (Q < 150 || Q > 6000 || Math.abs(E().theis(Q, T, S, d, t / 1440) / s - 1) > 0.0023) again();
      return num({ prompt: r.pick(s9Wells) + ' starts to pump ' + s9N(Q) + ' m³/day from a confined aquifer with a transmissivity of ' + T + ' m²/day and a storativity of ' + tex(tsg(S, 2)) + '. What is the drawdown after ' + s9N(t) + ' minutes in an observation well ' + d + ' m away? ' + s9List(all.slice(from, from + 5)) + ' A day has 1,440 minutes. Answer in meters to three significant figures.',
        answer: s, sf: 3, unit: 'm', hints: ['Find ' + tex('u') + ' first, with the time in days because the transmissivity is in m²/day. Then take ' + tex('W(u)') + ' from the list.', tex('u = \\dfrac{r^2S}{4Tt}') + ' and ' + tex('s = \\dfrac{Q}{4\\pi T}W(u)') + '.'],
        why: tex('u = \\dfrac{' + d + '^2 \\times ' + tsg(S, 2) + '}{4 \\times ' + T + ' \\times ' + t + '/1440} = ' + u) + ', so ' + tex('W(u) = ' + fx(w, 2)) + ' and ' + tex('s = \\dfrac{' + s9T(Q) + '}{4\\pi \\times ' + T + '} \\times ' + fx(w, 2) + ' = ' + sg(s, 3)) + ' m. ' +
          (u <= 0.01 ? 'With ' + tex('u') + ' this small, the straight line of Cooper and Jacob would serve as well.' : 'Here ' + tex('u') + ' is still above 0.01, too early for the straight line of Cooper and Jacob.'),
        meta: { kind: kind, py: 'earth.theis(' + Q + ', ' + T + ', ' + S + ', ' + d + ', ' + t + ' / 1440)' } });
    }
    if (kind === 'worksheet') {
      const c = r.pick(s9Row), T = c[0], S = c[1], r0 = c[2], t = c[3], ms = r.pick([[1, 2, 5], [1, 3, 5], [1, 2, 10], [1, 3, 10], [1, 4, 10], [1, 5, 10]]), even = function (x) { return Number(x.toPrecision(6)); }, us = ms.map(function (m) { return even(c[4] * m * m); });
      if (us[2] > 0.21) again();
      const Q = 10 * roundTo(4 * Math.PI * T * r.step(0.12, 0.44, 0.02) / 10, 0), list = us.concat([even(c[4] * ms[1]), even(c[4] * ms[2])]).sort(function (a, b) { return a - b; }), s = us.map(function (u) { return Q * s9W(u) / (4 * Math.PI * T); });
      if (Q < 150 || Q > 5000) again();
      return tb({ prompt: r.pick(s9Wells) + ' has pumped ' + s9N(Q) + ' m³/day for ' + s9N(t) + ' minutes from a confined aquifer with a transmissivity of ' + T + ' m²/day and a storativity of ' + tex(tsg(S, 2)) + '. ' + s9List(list) + ' A day has 1,440 minutes. For each distance, choose the right ' + tex('W(u)') + ' from the list and find the drawdown, both to two decimal places.',
        header: ['Distance from the well', tex('W(u)'), 'Drawdown (m)'], rows: ms.map(function (m, i) { return [r0 * m + ' m', { v: s9W(us[i]), dp: 2 }, { v: s[i], dp: 2, tol: 0.01 }]; }),
        hints: ['Work out ' + tex('u') + ' for the nearest distance, with the time in days. It grows with the square of the distance.', tex('u = \\dfrac{r^2S}{4Tt}') + ' and ' + tex('s = \\dfrac{Q}{4\\pi T}W(u)') + '.'],
        why: 'At ' + r0 + ' m ' + tex('u = \\dfrac{' + r0 + '^2 \\times ' + tsg(S, 2) + '}{4 \\times ' + T + ' \\times ' + t + '/1440} = ' + us[0]) + ', so ' + tex('W(u) = ' + fx(s9W(us[0]), 2)) + ' and the drawdown is ' + tex('\\dfrac{' + s9T(Q) + '}{4\\pi \\times ' + T + '} \\times ' + fx(s9W(us[0]), 2) + ' = ' + fx(s[0], 2)) + ' m. The wells ' + ms[1] + ' and ' + ms[2] + ' times as far have ' + tex('u') + ' ' + ms[1] * ms[1] + ' and ' + ms[2] * ms[2] + ' times as large, ' + us[1] + ' and ' + us[2] +
          ', and drawdowns of ' + fx(s[1], 2) + ' and ' + fx(s[2], 2) + ' m.',
        meta: { kind: kind, py: '[x for d in (' + ms.map(function (m) { return r0 * m; }).join(', ') + ') for x in (earth.well_function(d ** 2 * ' + S + ' / (4 * ' + T + ' * ' + t + ' / 1440)), earth.theis(' + Q + ', ' + T + ', ' + S + ', d, ' + t + ' / 1440))]' } });
    }
    const T0 = r.step(80, 1200, 10), S = r.pick(s9Ss), d = r.pick([10, 15, 20, 25, 30, 40]), t1 = r.pick([20, 30, 40, 50, 60, 80, 100]), k = r.pick([3, 4, 5, 6, 8, 10, 10, 12, 15]), t2 = t1 * k, Q = 50 * roundTo(4 * Math.PI * T0 * r.step(0.14, 0.6, 0.02) / 50, 0);
    const s1 = roundTo(E().theis(Q, T0, S, d, t1 / 1440), 2), s2 = roundTo(E().theis(Q, T0, S, d, t2 / 1440), 2), per = (s2 - s1) / Math.log10(k);
    if (d * d * S / (4 * T0 * t1 / 1440) > 0.008 || s2 - s1 < 0.25 || t2 > 1440 || Q < 200 || Q > 6000) again();
    const test = r.pick(s9Wells) + ' pumps ' + s9N(Q) + ' m³/day from a confined aquifer. ', reads = 'In an observation well the drawdown is ' + fx(s1, 2) + ' m after ' + t1 + ' minutes and ' + fx(s2, 2) + ' m after ' + t2 + ' minutes, and plotted against the logarithm of time the readings between fall on a straight line. ';
    const cycle = tex('\\Delta s = \\dfrac{' + fx(s2, 2) + ' - ' + fx(s1, 2) + '}{\\log_{10}(' + t2 + '/' + t1 + ')} = ' + sg(per, 3)) + ' m for each tenfold increase in time';
    if (kind === 'transmissivity') {
      const T = Math.log(10) * Q / (4 * Math.PI * per);
      return num({ prompt: test + reads + 'What is the transmissivity of the aquifer? Answer in m²/day to three significant figures.',
        answer: T, sf: 3, unit: 'm²/day', hints: ['The slope of the line is what counts: the drawdown added over one log cycle, a tenfold increase in time.', tex('T = \\dfrac{2.303\\,Q}{4\\pi\\,\\Delta s}') + ', with ' + tex('\\Delta s') + ' for one log cycle.'],
        why: cycle + ', and ' + tex('T = \\dfrac{2.303 \\times ' + s9T(Q) + '}{4\\pi \\times ' + sg(per, 3) + '} = ' + s9Sm(T, 3)) + ' m²/day. ' + (k === 10 ? 'The two times are a factor of ten apart, so the rise between them is that of one log cycle.' : 'The times are a factor of ' + k + ' apart, not ten, so the rise of ' + fx(s2 - s1, 2) + ' m between the readings is not that of one log cycle.'),
        meta: { kind: kind, py: 'earth.cooper_jacob_T(' + Q + ', (' + s2 + ' - ' + s1 + ') * math.log(10) / math.log(' + t2 + ' / ' + t1 + '))' } });
    }
    const days = r.pick([5, 7, 10, 14, 20, 30, 60, 90]), t3 = days * 1440, s3 = s2 + per * Math.log10(t3 / t2);
    return num({ prompt: test + reads + 'If the line stays straight, what will the drawdown there be after ' + days + ' days of pumping? A day has 1,440 minutes. Answer in meters to two decimal places.',
      answer: s3, dp: 2, tol: 0.01, unit: 'm', hints: ['On this plot equal factors of time add equal amounts of drawdown.', 'Find the rise for one log cycle, then count the log cycles from the last reading: ' + tex('\\log_{10}(t_3/t_2)') + '.'],
      why: cycle + '. ' + days + ' days are ' + s9N(t3) + ' minutes, and ' + tex(fx(s2, 2) + ' + ' + sg(per, 3) + ' \\times \\log_{10}(' + s9T(t3) + '/' + t2 + ') = ' + fx(s3, 2)) + ' m. If the spreading drawdown reaches a river the line will flatten, and if it reaches a wall of tight rock it will steepen.',
      meta: { kind: kind, py: s1 + ' + (' + s2 + ' - ' + s1 + ') * math.log(' + t3 + ' / ' + t1 + ') / math.log(' + t2 + ' / ' + t1 + ')' } });
  };

  // substances dissolved in groundwater: [name, partition coefficient on organic carbon (mL/g)] (U.S. Environmental Protection Agency, Soil Screening Guidance)
  const s9Solutes = [['benzene', 62], ['trichloroethylene', 94], ['toluene', 140], ['tetrachloroethylene', 265], ['naphthalene', 1190]];
  // sands whose bulk density divided by the porosity is a whole number: [what they are, porosity, bulk density (g/cm³)]
  const s9Sands = [['sand and gravel', 0.25, 2.00], ['coarse sand', 0.30, 1.80], ['fine sand', 0.40, 1.60]];
  G['S9-11'] = function (r) {
    const kind = r.pick(['retardation', 'travel time', 'field test', 'worksheet', 'two fronts']), foc = r.pick([0.001, 0.0015, 0.002, 0.003, 0.004]);
    if (kind === 'worksheet') {
      const g = r.pick(s9Sands), years = r.int(3, 12), some = [0, 1, 2, 3, 4], pick3 = r.shuffle(some).slice(0, 3), Kd = pick3.map(function (k) { return roundTo(0.05 * Math.max(1, Math.round(s9Solutes[k][1] * foc / 0.05)), 2); }), R = Kd.map(function (x) { return roundTo(1 + g[2] * x / g[1], 1); });
      if (new Set(Kd).size < 3) again();
      const first = pick3[Kd.indexOf(Math.min.apply(null, Kd))], last = pick3[Kd.indexOf(Math.max.apply(null, Kd))], cap = function (s) { return s[0].toUpperCase() + s.slice(1); };
      return tb({ prompt: 'Three substances leak from a tank at the same time into an aquifer of ' + g[0] + ' with a porosity of ' + fx(g[1], 2) + ' and a bulk density of ' + fx(g[2], 2) + ' g/cm³. The groundwater takes ' + years + ' years to travel from the tank to a well. Fill in the retardation factor of each substance and the years that the center of its plume takes to reach the well, all to one decimal place.',
        header: ['Substance', 'Distribution coefficient (mL/g)', 'Retardation factor', 'Travel time (years)'], rows: pick3.map(function (k, i) { return [cap(s9Solutes[k][0]), fx(Kd[i], 2), { v: R[i], dp: 1 }, { v: R[i] * years, dp: 1 }]; }),
        hints: ['The part of a substance that clings to the grains stands still, so the plume lags behind the water by the retardation factor.', tex('R = 1 + \\dfrac{\\rho_b K_d}{n}') + ', and the plume takes ' + tex('R') + ' times as long as the water.'],
        why: pick3.map(function (k, i) { return cap(s9Solutes[k][0]) + ': ' + tex('R = 1 + \\dfrac{' + fx(g[2], 2) + ' \\times ' + fx(Kd[i], 2) + '}{' + fx(g[1], 2) + '} = ' + fx(R[i], 1)) + ' and ' + tex(fx(R[i], 1) + ' \\times ' + years + ' = ' + fx(R[i] * years, 1)) + ' years.'; }).join(' ') + ' One leak reaches the well as separate plumes, ' + s9Solutes[first][0] + ' first and ' + s9Solutes[last][0] + ' last.',
        meta: { kind: kind, py: '[x for kd in (' + Kd.join(', ') + ') for x in (earth.retardation(kd, ' + g[2] + ', ' + g[1] + '), ' + years + ' * earth.retardation(kd, ' + g[2] + ', ' + g[1] + '))]' } });
    }
    const a = r.pick(s9Aquifers), n = r.step.apply(null, a[2]), rho = roundTo(2.65 * (1 - n), 2), c = r.pick(s9Solutes), kd = roundTo(c[1] * foc, 2), R = 1 + rho * kd / n, ground = 'a porosity of ' + fx(n, 2) + ' and a bulk density of ' + fx(rho, 2) + ' g/cm³';
    const lawR = tex('R = 1 + \\dfrac{\\rho_b K_d}{n}');
    if (kind === 'two fronts') {
      const j = r.shuffle([0, 1, 2, 3, 4]).slice(0, 2).sort(), k1 = roundTo(s9Solutes[j[0]][1] * foc, 2), k2 = roundTo(s9Solutes[j[1]][1] * foc, 2), R1 = 1 + rho * k1 / n, R2 = 1 + rho * k2 / n, x = r.step(90, 420, 10), one = s9Solutes[j[0]][0], two = s9Solutes[j[1]][0];
      const vals = [x * R1 / R2, x * k1 / k2, x / R2, x].map(s9Two);
      if (!spread(vals, 0.1) || vals[0] < 8) again();
      const say = function (v) { return 'About ' + v + ' m'; };
      return mc(r, { prompt: one[0].toUpperCase() + one.slice(1) + ' and ' + two + ' leak from the same tank at the same time into an aquifer of ' + a[0] + ' with ' + ground + '. Their distribution coefficients there are ' + fx(k1, 2) + ' mL/g for ' + one + ' and ' + fx(k2, 2) + ' mL/g for ' + two + '. When the center of the ' + one + ' plume reaches a well ' + x + ' m from the tank, how far has the center of the ' + two + ' plume come?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['Neither plume moves with the water. Compare their speeds with each other.', 'Each plume moves at the speed of the water divided by its own retardation factor, ' + lawR + '.'],
        why: 'The retardation factors are ' + tex('1 + ' + fx(rho, 2) + ' \\times ' + fx(k1, 2) + '/' + fx(n, 2) + ' = ' + sg(R1, 3)) + ' for ' + one + ' and ' + tex('1 + ' + fx(rho, 2) + ' \\times ' + fx(k2, 2) + '/' + fx(n, 2) + ' = ' + sg(R2, 3)) + ' for ' + two + ', so ' + tex(x + ' \\times \\dfrac{' + sg(R1, 3) + '}{' + sg(R2, 3) + '} = ' + s9Sm(vals[0], 2)) + ' m. A well that shows only the first substance has not been spared the second.',
        meta: { kind: kind } });
    }
    if (kind === 'retardation') {
      if (R < 1.25) again();
      return num({ prompt: 'Groundwater carries dissolved ' + c[0] + ' through ' + a[0] + ' with ' + ground + '. The distribution coefficient of ' + c[0] + ' between the grains and the water is ' + fx(kd, 2) + ' mL/g. What is its retardation factor? Answer to three significant figures.',
        answer: R, sf: 3, unit: '', hints: ['The factor compares all of the substance, dissolved and clinging to grains, with the part that is dissolved.', lawR + ', where mL/g and cm³/g are the same.'],
        why: tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(kd, 2) + '}{' + fx(n, 2) + '} = ' + sg(R, 3)) + '. The plume moves ' + sg(R, 2) + ' times more slowly than the water, because at any moment only ' + fx(100 / R, 0) + '% of the ' + c[0] + ' is dissolved.',
        meta: { kind: kind, py: 'earth.retardation(' + kd + ', ' + rho + ', ' + n + ')' } });
    }
    if (kind === 'field test') {
      const days = r.step(60, 240, 10), xw = r.step(14, 60, 0.5), xs = roundTo(xw / R, 1), Rt = xw / xs, k = (Rt - 1) * n / rho, tracer = r.pick(['bromide', 'chloride']);
      if (Rt < 1.25 || xs < 2) again();
      return num({ prompt: 'In a field test, ' + tracer + ' and ' + c[0] + ' are released together into an aquifer of ' + a[0] + '. The ' + tracer + ' moves with the water. After ' + days + ' days the center of the ' + tracer + ' has gone ' + fx(xw, 1) + ' m and the center of the ' + c[0] + ' ' + fx(xs, 1) + ' m. The aquifer has ' + ground + '. What is the distribution coefficient of ' + c[0] + ' there? Answer in mL/g to two significant figures.',
        answer: k, sf: 2, unit: 'mL/g', hints: ['The two distances, covered in the same time, give the retardation factor.', 'Solve ' + lawR + ' for ' + tex('K_d') + '.'],
        why: tex('R = ' + fx(xw, 1) + '/' + fx(xs, 1) + ' = ' + sg(Rt, 3)) + ', so ' + tex('K_d = \\dfrac{(R - 1)n}{\\rho_b} = \\dfrac{' + sg(Rt - 1, 3) + ' \\times ' + fx(n, 2) + '}{' + fx(rho, 2) + '} = ' + sg(k, 2)) + ' mL/g. Forgetting to take away the 1, which stands for the dissolved part, would give ' + sg(Rt * n / rho, 2) + ' mL/g.',
        meta: { kind: kind, py: 'earth.solve(lambda kd: earth.retardation(kd, ' + rho + ', ' + n + ') - ' + xw + ' / ' + xs + ', 0, 50)' } });
    }
    const K = r.step.apply(null, a[1]), i = r.step.apply(null, a[3]), x = r.step(60, 500, 10), v = K * i / n, t = x * R / v / 365;
    if (R < 1.2 || t < 1.2 || t > 95) again();
    return num({ prompt: r.pick(['A tank leaks ', 'An old dump leaks ']) + c[0] + ' into an aquifer of ' + a[0] + ', ' + x + ' m up the gradient from a well. The aquifer has a hydraulic conductivity of ' + K + ' m/day, ' + ground + ', and the gradient is ' + (i < 0.001 ? fx(i, 4) : String(i)) + '. The distribution coefficient of ' + c[0] + ' is ' + fx(kd, 2) + ' mL/g. How long does the center of the plume take to reach the well, if nothing breaks the ' + c[0] + ' down on the way? Take a year as 365 days. Answer in years to three significant figures.',
      answer: t, sf: 3, unit: 'years', hints: ['Find the speed of the water first, then how much more slowly the plume moves.', 'The water moves at ' + tex('Ki/n') + ', and the plume ' + lawR + ' times more slowly.'],
      why: 'The water moves at ' + tex('\\dfrac{' + K + ' \\times ' + (i < 0.001 ? fx(i, 4) : String(i)) + '}{' + fx(n, 2) + '} = ' + sg(v, 3)) + ' m/day, and ' + tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(kd, 2) + '}{' + fx(n, 2) + '} = ' + sg(R, 3)) + ', so ' + tex('t = \\dfrac{' + x + ' \\times ' + sg(R, 3) + '}{' + sg(v, 3) + ' \\times 365} = ' + sg(t, 3)) + ' years. The water itself makes the trip in ' + sg(t / R, 2) + (sg(t / R, 2) === '1.0' ? ' year.' : ' years.'),
      meta: { kind: kind, py: x + ' * earth.retardation(' + kd + ', ' + rho + ', ' + n + ') / (365 * earth.seepage_velocity(' + K + ', ' + i + ', ' + n + '))' } });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _h: { roundTo: roundTo, fx: fx, parts: parts, sg: sg, tsg: tsg, key: key, tf: tf, spread: spread } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
