(function (root) {
  'use strict';

  /* Pharmacy Learning Foundation: fresh exam-style problems for Pharmaceutical calculations (D2), Biopharmaceutics
     and pharmacokinetics (D10), Clinical pharmacokinetics and therapeutic drug monitoring (D13) and NAPLEX review I
     (P1). Every number is computed in code, and every patient, prescriber, pharmacy and prescription is invented for
     practice.
     ToEGen.make('D2-05', seed) returns an item in the shape graded by ToEChecker.grade (num, table or mc).
     Conventions (the same as the courses' own items): mg, mcg, mL, mEq, mmol, mOsm, mg/L, mg/dL, kg, cm; units
     written in full; a leading zero and no trailing zero in a dose; percent strength is weight in volume; first-order
     elimination unless stated; every protocol value, target and reference range is given in the prompt as the value to
     use for the problem, never stated as a current clinical requirement.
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
  // a dose written the way a pharmacy writes it: a leading zero, no trailing zero (dose(0.5) = '0.5', dose(5) = '5')
  function dose(x, d) {
    const s = fx(x, d == null ? 2 : d);
    return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, '');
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
  // a number. tol: '0.05' (absolute) or '0.5%' (relative); unit: plain text such as 'mL' or 'mg/L'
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
  // multiple choice: the right choice and exactly three wrong ones, shuffled
  function mc(r, o) {
    const choices = r.shuffle([o.right].concat(o.wrong));
    return { type: 'mc', prompt: o.prompt, choices: choices, answer: choices.indexOf(o.right), hints: o.hints, solution: o.why, $m: o.meta };
  }

  // ---------- body size and kidney function (the same formulas as the pharmacy module) ----------
  const LB_PER_KG = 2.2;
  const lbToKg = function (lb) { return lb / LB_PER_KG; };
  const kgToLb = function (kg) { return kg * LB_PER_KG; };
  function bsaMosteller(heightCm, weightKg) { return Math.sqrt(heightCm * weightKg / 3600); }
  function bmi(weightKg, heightCm) { return weightKg / Math.pow(heightCm / 100, 2); }
  // Devine ideal body weight (kg) from height in cm
  function ibw(heightCm, female) { return (female ? 45.5 : 50) + 2.3 * (heightCm / 2.54 - 60); }
  function adjbw(ibwKg, weightKg, factor) { return ibwKg + (factor == null ? 0.4 : factor) * (weightKg - ibwKg); }
  // Cockcroft-Gault creatinine clearance (mL/min)
  function crcl(age, weightKg, scr, female) {
    const v = (140 - age) * weightKg / (72 * scr);
    return female ? v * 0.85 : v;
  }
  // the 2021 CKD-EPI creatinine equation (mL/min/1.73 m2), without a race term
  function egfr(scr, age, female) {
    const kappa = female ? 0.7 : 0.9, alpha = female ? -0.241 : -0.302, rr = scr / kappa;
    const v = 142 * Math.pow(Math.min(rr, 1), alpha) * Math.pow(Math.max(rr, 1), -1.2) * Math.pow(0.9938, age);
    return female ? v * 1.012 : v;
  }
  // Holliday-Segar maintenance fluid (mL/h with per 'hour', mL/day with per 'day')
  function maintenanceFluid(kg, per) {
    const a = per === 'day' ? 100 : 4, b = per === 'day' ? 50 : 2, c = per === 'day' ? 20 : 1;
    return a * Math.min(kg, 10) + b * Math.max(0, Math.min(kg, 20) - 10) + c * Math.max(0, kg - 20);
  }

  // ---------- concentration, dilution and alligation ----------
  const mgPerMl = function (percent) { return percent * 10; };
  const percentFromMgMl = function (mgml) { return mgml / 10; };
  const ratioToPercent = function (x) { return 100 / x; };
  const percentToRatio = function (p) { return 100 / p; };
  const gramsFromPercent = function (percent, ml) { return percent * ml / 100; };
  const percentWv = function (grams, ml) { return grams / ml * 100; };
  // alligation alternate: [parts of the stronger, parts of the weaker]
  function alligation(high, low, target) {
    if (!(Math.min(high, low) < target && target < Math.max(high, low))) again();
    return [target - low, high - target];
  }
  function alligationAmounts(high, low, target, total) {
    const p = alligation(high, low, target), s = p[0] + p[1];
    return [total * p[0] / s, total * p[1] / s];
  }
  const reconstituted = function (amount, diluentMl, powderMl) { return amount / (diluentMl + (powderMl || 0)); };

  // ---------- electrolytes and tonicity ----------
  const meq = function (mg, mw, valence) { return mg * valence / mw; };
  const mgFromMeq = function (meqAmount, mw, valence) { return meqAmount * mw / valence; };
  const mmol = function (mg, mw) { return mg / mw; };
  const mosmol = function (mg, mw, particles) { return mg / mw * particles; };
  const eValue = function (mw, i) { return 58.5 * i / (1.8 * mw); };
  function naclToAdd(volumeMl, ingredients) {
    let s = 0;
    ingredients.forEach(function (g) { s += g[0] * g[1]; });
    return 0.009 * volumeMl - s;
  }
  const isotonicVolume = function (grams, e) { return grams * e / 0.009; };

  // ---------- infusions ----------
  const flowRate = function (volumeMl, hours) { return volumeMl / hours; };
  const dripRate = function (volumeMl, minutes, dropFactor) { return volumeMl * dropFactor / minutes; };
  // a pump rate (mL/h) for a dose in the bag's own amount unit per kg (or flat) per minute or per hour
  function rateForDose(d, conc, weightKg, per) {
    const perH = d * (weightKg == null ? 1 : weightKg) * (per === 'min' ? 60 : 1);
    return perH / conc;
  }
  function doseForRate(rateMlH, conc, weightKg, per) {
    const perH = rateMlH * conc;
    return perH / (weightKg == null ? 1 : weightKg) / (per === 'min' ? 60 : 1);
  }

  // ---------- pharmacokinetics (one compartment, first-order elimination) ----------
  const LN2 = Math.LN2;
  const kFromLevels = function (c1, t1, c2, t2) { return Math.log(c1 / c2) / (t2 - t1); };
  const halfLife = function (k) { return LN2 / k; };
  const kFromHalfLife = function (t) { return LN2 / t; };
  const clearance = function (k, vd) { return k * vd; };
  const bolusConc = function (d, vd, k, t) { return d / vd * Math.exp(-k * t); };
  const infusionConc = function (rate, vd, k, t) { return rate / (k * vd) * (1 - Math.exp(-k * t)); };
  const cssInfusion = function (rate, cl) { return rate / cl; };
  const loadingDose = function (target, vd, s, f) { return target * vd / ((s == null ? 1 : s) * (f == null ? 1 : f)); };
  const maintenanceDose = function (cssAvg, cl, tau, s, f) { return cssAvg * cl * tau / ((s == null ? 1 : s) * (f == null ? 1 : f)); };
  const cssAvg = function (d, cl, tau, s, f) { return (s == null ? 1 : s) * (f == null ? 1 : f) * d / (cl * tau); };
  const accumulation = function (k, tau) { return 1 / (1 - Math.exp(-k * tau)); };
  // steady-state peak and trough for an intravenous bolus every tau hours
  function ssBolus(d, vd, k, tau) {
    const cmax = d / vd / (1 - Math.exp(-k * tau));
    return [cmax, cmax * Math.exp(-k * tau)];
  }
  // steady-state peak (end of the infusion) and trough (end of the interval) for an intermittent infusion
  function ssInfusion(d, vd, k, tau, tinf) {
    const cmax = (d / tinf) / (k * vd) * (1 - Math.exp(-k * tinf)) / (1 - Math.exp(-k * tau));
    return [cmax, cmax * Math.exp(-k * (tau - tinf))];
  }
  // one oral dose (the Bateman equation), its peak time and its peak
  function oralConc(d, vd, ka, k, t, f) { return (f == null ? 1 : f) * d * ka / (vd * (ka - k)) * (Math.exp(-k * t) - Math.exp(-ka * t)); }
  const oralTmax = function (ka, k) { return Math.log(ka / k) / (ka - k); };
  function oralCmax(d, vd, ka, k, f) { return oralConc(d, vd, ka, k, oralTmax(ka, k), f); }
  function aucTrapezoid(times, concs) {
    let s = 0;
    for (let i = 0; i < times.length - 1; i++) s += (times[i + 1] - times[i]) * (concs[i] + concs[i + 1]) / 2;
    return s;
  }
  function aucLogTrapezoid(times, concs) {
    let s = 0;
    for (let i = 0; i < times.length - 1; i++) {
      const dt = times[i + 1] - times[i], a = concs[i], b = concs[i + 1];
      s += (b < a && b > 0) ? dt * (a - b) / Math.log(a / b) : dt * (a + b) / 2;
    }
    return s;
  }
  const auc24FromDose = function (dailyDose, cl) { return dailyDose / cl; };
  const auc24FromLevels = function (cmax, cmin, k, tinf, tau) { return (tinf * (cmin + cmax) / 2 + (cmax - cmin) / k) * 24 / tau; };
  // Michaelis-Menten steady state
  function mmCss(rate, vmax, km) { if (!(rate < vmax)) again(); return km * rate / (vmax - rate); }
  const mmRate = function (css, vmax, km) { return vmax * css / (km + css); };
  // Sheiner-Tozer: a total concentration adjusted for a low albumin
  const albuminCorrected = function (cObs, albumin, factor, add) { return cObs / ((factor == null ? 0.2 : factor) * albumin + (add == null ? 0.1 : add)); };
  // Sawchuk-Zaske: the patient's own parameters from two levels drawn after the infusion ended
  function levelsToParameters(c1, t1, c2, t2, d, tinf, tau) {
    const k = Math.log(c1 / c2) / (t2 - t1);
    const cmax = c1 * Math.exp(k * (t1 - tinf));
    const cmin = cmax * Math.exp(-k * (tau - tinf));
    const vd = (d / tinf) * (1 - Math.exp(-k * tinf)) / (k * (cmax - cmin * Math.exp(-k * tinf)));
    return { k: k, tHalf: LN2 / k, cmax: cmax, cmin: cmin, vd: vd, cl: k * vd };
  }
  const intervalForTargets = function (k, cmaxT, cminT, tinf) { return Math.log(cmaxT / cminT) / k + tinf; };
  const doseForPeak = function (cmaxT, k, vd, tinf, tau) { return cmaxT * k * vd * tinf * (1 - Math.exp(-k * tau)) / (1 - Math.exp(-k * tinf)); };

  // ---------- physical pharmacy ----------
  const fractionIonized = function (pka, ph, acid) { return 1 / (1 + Math.pow(10, acid === false ? (ph - pka) : (pka - ph))); };
  const hendersonHasselbalch = function (pka, base, acid) { return pka + Math.log10(base / acid); };
  const firstOrderRemaining = function (c0, k, t) { return c0 * Math.exp(-k * t); };
  const zeroOrderRemaining = function (c0, k, t) { return Math.max(0, c0 - k * t); };
  const t90FirstOrder = function (k) { return Math.log(10 / 9) / k; };
  const q10ShelfLife = function (shelf, t1, t2, q10) { return shelf / Math.pow(q10 == null ? 2 : q10, (t2 - t1) / 10); };
  const minWeighable = function (sensitivityMg, maxError) { return sensitivityMg / (maxError == null ? 0.05 : maxError); };
  const hlbBlend = function (pairs) { let s = 0; pairs.forEach(function (p) { s += p[0] * p[1]; }); return s; };
  const hlbSplit = function (required, a, b) { return (required - b) / (a - b); };

  // ---------- trial statistics ----------
  function twoByTwo(a, b, c, d) {
    const rt = a / (a + b), rc = c / (c + d);
    return { riskTreated: rt, riskControl: rc, rr: rt / rc, arr: rc - rt, rrr: (rc - rt) / rc,
      nnt: rc - rt === 0 ? Infinity : 1 / Math.abs(rc - rt), or: (a * d) / (b * c) };
  }
  function diagnostic(tp, fp, fn, tn) {
    const sens = tp / (tp + fn), spec = tn / (tn + fp);
    return { sensitivity: sens, specificity: spec, ppv: tp / (tp + fp), npv: tn / (tn + fn),
      lrPos: spec < 1 ? sens / (1 - spec) : Infinity, lrNeg: spec > 0 ? (1 - sens) / spec : Infinity,
      accuracy: (tp + tn) / (tp + fp + fn + tn), prevalence: (tp + fn) / (tp + fp + fn + tn) };
  }
  const postTest = function (pre, lr) { const o = pre / (1 - pre) * lr; return o / (1 + o); };

  // ---------- the pharmacy as a business ----------
  const pdcSimple = function (coveredDays, periodDays) { return coveredDays / periodDays; };
  const grossMargin = function (revenue, cogs) { return (revenue - cogs) / revenue; };
  const inventoryTurnover = function (cogs, avgInventory) { return cogs / avgInventory; };
  const reimbursement = function (benchmark, discount, fee) { return benchmark * (1 - discount) + fee; };

  // ---------- invented people, pharmacies and prescribers ----------
  const NAMES = ['Ana Ruiz', 'Daniel Okafor', 'Mei Lin', 'Priya Natarajan', 'Marcus Bell', 'Sofia Haddad', 'Tomás Ferreira', 'Grace Kim', 'Jamal Wright',
    'Elena Petrova', 'Kwame Mensah', 'Hannah Cohen', 'Luis Ortega', 'Aisha Rahman', 'Owen Murphy', 'Yuki Tanaka', 'Fatima Diallo', 'Noah Castillo'];
  const PHARMACIES = ['Maple Street Pharmacy', 'Cedar Valley Pharmacy', 'Riverbend Community Pharmacy', 'Northgate Apothecary',
    'Lakeshore Health Pharmacy', 'Juniper Road Pharmacy', 'Stonebridge Pharmacy', 'Harbor Street Pharmacy'];
  const HOSPITALS = ['Cedar Valley Medical Center', 'Northgate General Hospital', 'Lakeshore Regional Hospital', 'Riverbend Children\'s Hospital',
    'Stonebridge Community Hospital', 'Harborview General Hospital'];

  // ===================================================================================================================
  // D2 Pharmaceutical calculations: a fresh problem for each of the twelve weekly lessons.
  // Every patient, prescriber and pharmacy is invented; every product strength and protocol value is stated in the
  // prompt as the value to use for the problem.
  // ===================================================================================================================

  const d2Name = function (r) { return r.pick(NAMES); };
  const d2Pharmacy = function (r) { return r.pick(PHARMACIES); };
  // a patient: age in years, weight in kg (and the pounds a chart might show), height in cm
  function d2Patient(r, kind) {
    if (kind === 'child') {
      const yrs = r.int(2, 11), kg = r.step(12, 38, 0.1);
      return { who: 'a ' + yrs + '-year-old child', age: yrs, kg: kg, lb: kg * LB_PER_KG, cm: r.int(88, 148), child: true };
    }
    const yrs = r.int(24, 86), kg = r.step(48, 112, 0.5);
    return { who: 'a ' + yrs + '-year-old patient', age: yrs, kg: kg, lb: kg * LB_PER_KG, cm: r.int(152, 188), child: false };
  }
  // "2 teaspoonfuls" and the like, with the mL the conversion gives
  const D2_HOUSEHOLD = [['teaspoonful', 5], ['tablespoonful', 15], ['fluid ounce', 29.57]];
  const d2Plural = function (word, n) { return n === 1 ? word : (word === 'fluid ounce' ? 'fluid ounces' : word + 's'); };

  // ---------- week 1: units and measurement ----------
  G['D2-01'] = function (r) {
    const kind = r.pick(['household', 'mass', 'weight']);
    if (kind === 'household') {
      const h = r.pick(D2_HOUSEHOLD), n = r.int(1, 3), days = r.int(5, 14), perDay = r.int(2, 4);
      const mlPerDose = n * h[1], total = mlPerDose * perDay * days;
      const bottle = r.pick([60, 100, 120, 150, 200, 240, 300, 473]);
      const bottles = Math.ceil(total / bottle);
      if (total > 6 * bottle) again();
      return num({
        prompt: 'A prescription for ' + d2Name(r) + ' reads: take ' + n + ' ' + d2Plural(h[0], n) + ' by mouth ' + perDay +
          ' times a day for ' + days + ' days. Use 1 teaspoonful = 5 mL, 1 tablespoonful = 15 mL and 1 fluid ounce = 29.57 mL. ' +
          'How many millilitres of the liquid are needed for the full course? Give your answer to the nearest 0.1 mL.',
        answer: fx(total, 1), tol: '0.05', unit: 'mL',
        hints: ['Turn one dose into millilitres first, then multiply by the doses a day and the days.',
          'One dose is ' + n + ' × ' + h[1] + ' mL = ' + fx(mlPerDose, 2) + ' mL.'],
        why: 'One dose is ' + n + ' × ' + h[1] + ' mL = ' + fx(mlPerDose, 2) + ' mL. At ' + perDay + ' doses a day for ' + days +
          ' days that is ' + fx(mlPerDose, 2) + ' × ' + perDay + ' × ' + days + ' = ' + fx(total, 1) + ' mL. (A ' + bottle +
          ' mL bottle would mean dispensing ' + bottles + ' of them, which is how the quantity is actually supplied.)',
        meta: { kind: 'household', n: n, per: h[1], perDay: perDay, days: days, total: total },
      });
    }
    if (kind === 'mass') {
      const mg = r.step(0.1, 2.5, 0.05), tabs = r.int(30, 90);
      const g = mg * tabs / 1000, mcg = mg * 1000;
      return tb({
        prompt: 'A pharmacy dispenses ' + tabs + ' tablets of ' + dose(mg, 2) + ' mg each for ' + d2Name(r) +
          '. Complete the table. Use 1 g = 1,000 mg and 1 mg = 1,000 micrograms. Give every value to three decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Strength of one tablet in micrograms', { v: roundTo(mcg, 3), tol: 0.0005 }],
          ['Total milligrams in the bottle', { v: roundTo(mg * tabs, 3), tol: 0.0005 }],
          ['Total grams in the bottle', { v: roundTo(g, 3), tol: 0.0005 }]],
        hints: ['Multiply by 1,000 to go from milligrams to micrograms; divide by 1,000 to go from milligrams to grams.',
          'The bottle holds ' + tabs + ' × ' + dose(mg, 2) + ' mg.'],
        why: 'One tablet is ' + dose(mg, 2) + ' mg = ' + fx(mcg, 3) + ' micrograms. The bottle holds ' + tabs + ' × ' +
          dose(mg, 2) + ' = ' + fx(mg * tabs, 3) + ' mg, which is ' + fx(g, 3) + ' g. Writing micrograms as "mcg" rather ' +
          'than with a Greek letter, and keeping the decimal point clear, is what stops a thousand-fold error here.',
        meta: { kind: 'mass', mg: mg, tabs: tabs, mcg: mcg, g: g },
      });
    }
    const lb = r.step(8, 260, 0.5), kg = lbToKg(lb);
    const wrong1 = lb * 2.2, wrong2 = lb / 2.54, wrong3 = kg * 2.2;
    const vals = [kg, wrong1, wrong2, wrong3].map(function (v) { return roundTo(v, 1); });
    if (!spread(vals, 0.03)) again();
    return mc(r, {
      prompt: 'A chart records a weight of ' + fx(lb, 1) + ' lb for ' + d2Patient(r).who +
        '. Using 1 kg = 2.2 lb, what is the weight in kilograms, to the nearest 0.1 kg?',
      right: fx(kg, 1) + ' kg',
      wrong: [fx(wrong1, 1) + ' kg', fx(wrong2, 1) + ' kg', fx(wrong3, 1) + ' kg'],
      hints: ['Pounds are the larger number of the two, so the kilograms must come out smaller.',
        'Divide the pounds by 2.2.'],
      why: fx(lb, 1) + ' lb ÷ 2.2 = ' + fx(kg, 1) + ' kg. Multiplying by 2.2 instead gives ' + fx(wrong1, 1) +
        ' kg, which is heavier than the patient and is the commonest slip; dividing by 2.54 (the inches-to-centimetres ' +
        'factor) gives ' + fx(wrong2, 1) + ' kg; and converting back to pounds again gives ' + fx(wrong3, 1) + ' kg.',
      meta: { kind: 'weight', lb: lb, kg: kg },
    });
  };

  // ---------- week 2: ratio, proportion and dimensional analysis ----------
  G['D2-02'] = function (r) {
    const kind = r.pick(['proportion', 'volume', 'strength']);
    if (kind === 'proportion') {
      const perTab = r.pick([2.5, 5, 10, 12.5, 25, 50, 100]);
      const want = perTab * r.pick([0.5, 1.5, 2, 2.5, 3]);
      const tabs = want / perTab;
      if (Math.abs(tabs - Math.round(tabs)) > 0.001 && Math.abs(tabs * 2 - Math.round(tabs * 2)) > 0.001) again();
      return num({
        prompt: 'The pharmacy stocks ' + dose(perTab, 2) + ' mg tablets. A prescriber orders ' + dose(want, 2) +
          ' mg for one dose. How many tablets is one dose? Give your answer to one decimal place.',
        answer: fx(tabs, 1), tol: '0.05', unit: 'tablets',
        hints: ['Set it up so that the milligrams cancel and tablets are left.',
          'One tablet is ' + dose(perTab, 2) + ' mg, so divide the ordered dose by the strength of a tablet.'],
        why: dose(want, 2) + ' mg × (1 tablet / ' + dose(perTab, 2) + ' mg) = ' + fx(tabs, 1) + ' tablets. Writing the ' +
          'conversion as a fraction with milligrams on the bottom is what guarantees the answer comes out in tablets: ' +
          'multiplying instead of dividing gives ' + fx(want * perTab, 1) + ', which is not a number of tablets at all.',
        meta: { kind: 'proportion', perTab: perTab, want: want, tabs: tabs },
      });
    }
    if (kind === 'volume') {
      const perMl = r.pick([2, 5, 10, 20, 25, 40, 50, 100]);
      const want = r.step(perMl * 0.4, perMl * 6, perMl * 0.2);
      const ml = want / perMl;
      if (ml < 0.2 || ml > 30) again();
      return num({
        prompt: 'An injection is labelled ' + dose(perMl, 2) + ' mg/mL. An order calls for ' + dose(want, 2) +
          ' mg. What volume is one dose, to the nearest 0.01 mL?',
        answer: fx(ml, 2), tol: '0.005', unit: 'mL',
        hints: ['The label is milligrams per millilitre, so dividing the dose by it leaves millilitres.',
          dose(want, 2) + ' mg ÷ ' + dose(perMl, 2) + ' mg/mL.'],
        why: dose(want, 2) + ' mg × (1 mL / ' + dose(perMl, 2) + ' mg) = ' + fx(ml, 2) + ' mL. A volume this size is ' +
          (ml < 1 ? 'measured in a 1 mL syringe, and a dose under 0.2 mL would be a reason to look for a more dilute product.'
            : 'drawn up in a syringe of a size that reads the volume clearly.'),
        meta: { kind: 'volume', perMl: perMl, want: want, ml: ml },
      });
    }
    const mgA = r.pick([125, 200, 250, 400, 500]);
    const mlA = r.pick([5, 10]);
    const wantMg = mgA * r.pick([1.5, 2, 2.5, 3, 4]);
    const ml = wantMg / (mgA / mlA);
    const wrong1 = wantMg / mgA, wrong2 = wantMg * mlA / 10, wrong3 = ml * 2;
    const vals = [ml, wrong1, wrong2, wrong3].map(function (v) { return roundTo(v, 1); });
    if (!spread(vals, 0.04) || ml > 120) again();
    return mc(r, {
      prompt: 'A suspension is labelled ' + mgA + ' mg per ' + mlA + ' mL. A dose of ' + dose(wantMg, 0) +
        ' mg is ordered for ' + d2Patient(r, 'child').who + '. What volume should be given, to the nearest 0.1 mL?',
      right: fx(ml, 1) + ' mL',
      wrong: [fx(wrong1, 1) + ' mL', fx(wrong2, 1) + ' mL', fx(wrong3, 1) + ' mL'],
      hints: ['First work out how many milligrams are in 1 mL.',
        'The suspension holds ' + fx(mgA / mlA, 1) + ' mg in every millilitre.'],
      why: 'The suspension is ' + mgA + ' mg / ' + mlA + ' mL = ' + fx(mgA / mlA, 1) + ' mg/mL, so ' + dose(wantMg, 0) +
        ' mg needs ' + dose(wantMg, 0) + ' ÷ ' + fx(mgA / mlA, 1) + ' = ' + fx(ml, 1) + ' mL. Dividing by the milligrams ' +
        'alone and forgetting the ' + mlA + ' mL gives ' + fx(wrong1, 1) + ' mL; assuming the product is per 10 mL gives ' +
        fx(wrong2, 1) + ' mL; and doubling the correct volume gives ' + fx(wrong3, 1) + ' mL.',
      meta: { kind: 'strength', mgA: mgA, mlA: mlA, wantMg: wantMg, ml: ml },
    });
  };

  // ---------- week 3: interpreting prescriptions and days' supply ----------
  G['D2-03'] = function (r) {
    const kind = r.pick(['days', 'quantity', 'insulin']);
    if (kind === 'days') {
      const qty = r.pick([30, 60, 90, 100, 120, 180]);
      const perDose = r.pick([1, 1, 2, 3]);
      const perDay = r.pick([1, 2, 3, 4]);
      const days = Math.floor(qty / (perDose * perDay));
      if (days < 5 || days > 120) again();
      return num({
        prompt: 'A prescription reads: take ' + perDose + ' tablet' + (perDose > 1 ? 's' : '') + ' by mouth ' +
          (perDay === 1 ? 'daily' : perDay + ' times a day') + ', quantity ' + qty +
          '. How many whole days will the quantity dispensed last? A part of a day does not count.',
        answer: String(days), tol: '0', unit: 'days',
        hints: ['Work out how many tablets the patient takes in one day.',
          'The patient takes ' + (perDose * perDay) + ' tablets a day; divide the quantity by that and round down.'],
        why: 'The daily use is ' + perDose + ' × ' + perDay + ' = ' + (perDose * perDay) + ' tablets a day, so ' + qty +
          ' tablets last ' + qty + ' ÷ ' + (perDose * perDay) + ' = ' + fx(qty / (perDose * perDay), 2) + ' days, which is ' +
          days + ' whole days. The days of supply are always rounded down: a part of a day is not a day the patient can cover, ' +
          'and that is the number a payer uses for the next refill.',
        meta: { kind: 'days', qty: qty, perDose: perDose, perDay: perDay, days: days },
      });
    }
    if (kind === 'quantity') {
      const mlDose = r.step(2.5, 15, 2.5), perDay = r.int(2, 4), days = r.pick([7, 10, 14, 21, 30]);
      const total = mlDose * perDay * days;
      const sizes = [60, 100, 120, 150, 200, 240, 300, 473];
      const size = sizes.filter(function (v) { return v >= Math.min(total, 473) / 4; })[0] || 473;
      const bottles = Math.ceil(total / size);
      if (bottles > 5) again();
      return tb({
        prompt: 'A prescription for ' + d2Name(r) + ' reads: ' + dose(mlDose, 1) + ' mL by mouth ' + perDay +
          ' times a day for ' + days + ' days. The product comes in ' + size + ' mL bottles. Complete the table; give the ' +
          'millilitres to the nearest 0.1 mL and round the number of bottles up to a whole bottle.',
        header: ['Quantity', 'Value'],
        rows: [['Millilitres a day', { v: roundTo(mlDose * perDay, 1), tol: 0.05 }],
          ['Millilitres for the course', { v: roundTo(total, 1), tol: 0.05 }],
          ['Bottles to dispense', { v: bottles, tol: 0 }]],
        hints: ['Daily volume first, then the course, then how many bottles cover it.',
          'A part of a bottle cannot be dispensed, so round the bottles up.'],
        why: 'Each day takes ' + dose(mlDose, 1) + ' × ' + perDay + ' = ' + fx(mlDose * perDay, 1) + ' mL, so ' + days +
          ' days take ' + fx(total, 1) + ' mL. At ' + size + ' mL a bottle that is ' + fx(total / size, 2) + ' bottles, ' +
          'so ' + bottles + ' bottle' + (bottles > 1 ? 's' : '') + ' are dispensed. Quantities go up to a whole package ' +
          'and the days of supply go down to a whole day: they round in opposite directions, for the same reason.',
        meta: { kind: 'quantity', mlDose: mlDose, perDay: perDay, days: days, total: total, size: size, bottles: bottles },
      });
    }
    const unitsPerDay = r.int(18, 70), mlPen = 3, unitsPerMl = 100;
    const pens = r.int(2, 5);
    const totalUnits = pens * mlPen * unitsPerMl;
    const days = Math.floor(totalUnits / unitsPerDay);
    return num({
      prompt: 'An insulin pen holds ' + mlPen + ' mL at ' + unitsPerMl + ' units/mL. ' + d2Name(r) + ' uses ' + unitsPerDay +
        ' units a day in total, and ' + pens + ' pens are dispensed. How many whole days will they last? A part of a day ' +
        'does not count.',
      answer: String(days), tol: '0', unit: 'days',
      hints: ['Work out the total units dispensed first.',
        'One pen holds ' + mlPen + ' × ' + unitsPerMl + ' = ' + (mlPen * unitsPerMl) + ' units.'],
      why: 'Each pen holds ' + mlPen + ' mL × ' + unitsPerMl + ' units/mL = ' + (mlPen * unitsPerMl) + ' units, so ' + pens +
        ' pens hold ' + totalUnits + ' units. At ' + unitsPerDay + ' units a day that is ' + fx(totalUnits / unitsPerDay, 2) +
        ' days, which is ' + days + ' whole days. Note that the units are written out in full: "U" after a number is read ' +
        'as a zero often enough that pharmacy safety standards forbid it.',
      meta: { kind: 'insulin', unitsPerDay: unitsPerDay, pens: pens, totalUnits: totalUnits, days: days },
    });
  };

  // ---------- week 4: doses by weight and body surface area ----------
  G['D2-04'] = function (r) {
    const kind = r.pick(['perkg', 'bsa', 'maxdose']);
    if (kind === 'perkg') {
      const p = d2Patient(r, r.pick(['child', 'adult']));
      const perKgDay = r.step(10, 90, 5), divided = r.pick([2, 3, 4]);
      const mgPerDose = perKgDay * p.kg / divided;
      const perMl = r.pick([25, 40, 50, 80, 100]);
      const ml = mgPerDose / perMl;
      if (ml < 0.4 || ml > 25) again();
      return tb({
        prompt: 'A protocol for this problem gives ' + dose(perKgDay, 0) + ' mg/kg/day divided into ' + divided +
          ' equal doses. ' + d2Name(r) + ' is ' + p.who + ' weighing ' + fx(p.kg, 1) + ' kg. The product on hand is ' +
          perMl + ' mg/mL. Complete the table; give the milligrams to the nearest 0.1 mg and the volume to the nearest 0.01 mL.',
        header: ['Quantity', 'Value'],
        rows: [['Total daily dose (mg)', { v: roundTo(perKgDay * p.kg, 1), tol: 0.05 }],
          ['Dose each time (mg)', { v: roundTo(mgPerDose, 1), tol: 0.05 }],
          ['Volume each time (mL)', { v: roundTo(ml, 2), tol: 0.005 }]],
        hints: ['Find the whole day first, then divide it into the number of doses.',
          'The daily dose is ' + dose(perKgDay, 0) + ' mg/kg × ' + fx(p.kg, 1) + ' kg.'],
        why: 'The daily dose is ' + dose(perKgDay, 0) + ' × ' + fx(p.kg, 1) + ' = ' + fx(perKgDay * p.kg, 1) +
          ' mg, which divided into ' + divided + ' doses is ' + fx(mgPerDose, 1) + ' mg each. At ' + perMl + ' mg/mL that ' +
          'is ' + fx(ml, 2) + ' mL a dose. Giving the whole daily dose each time, a common and dangerous slip, would be ' +
          divided + ' times the intended amount.',
        meta: { kind: 'perkg', kg: p.kg, perKgDay: perKgDay, divided: divided, mgPerDose: mgPerDose, perMl: perMl, ml: ml },
      });
    }
    if (kind === 'bsa') {
      const p = d2Patient(r, 'adult');
      const bsa = bsaMosteller(p.cm, p.kg);
      const perM2 = r.pick([50, 75, 100, 135, 175, 200, 260, 375]);
      const d = perM2 * bsa;
      return num({
        prompt: 'A protocol for this problem gives ' + perM2 + ' mg/m² for one dose. ' + d2Name(r) + ' is ' + p.who +
          ' who is ' + p.cm + ' cm tall and weighs ' + fx(p.kg, 1) + ' kg. Using the Mosteller formula, ' +
          'body surface area in m² is the square root of (height in cm × weight in kg ÷ 3600). What is the dose, to the ' +
          'nearest 0.1 mg?',
        answer: fx(d, 1), tol: '0.05', unit: 'mg',
        hints: ['Work out the body surface area first, and keep its digits for the multiplication.',
          'BSA = √(' + p.cm + ' × ' + fx(p.kg, 1) + ' ÷ 3600) = ' + fx(bsa, 3) + ' m².'],
        why: 'BSA = √(' + p.cm + ' × ' + fx(p.kg, 1) + ' / 3600) = √' + fx(p.cm * p.kg / 3600, 4) + ' = ' + fx(bsa, 3) +
          ' m². The dose is ' + perM2 + ' mg/m² × ' + fx(bsa, 3) + ' m² = ' + fx(d, 1) + ' mg. Round the body surface ' +
          'area only at the end: rounding it to two decimals first can move the dose by a milligram or more.',
        meta: { kind: 'bsa', cm: p.cm, kg: p.kg, bsa: bsa, perM2: perM2, d: d },
      });
    }
    const p = d2Patient(r, 'child');
    const perKg = r.step(5, 20, 1), cap = r.pick([250, 500, 750, 1000]);
    const raw = perKg * p.kg;
    const given = Math.min(raw, cap);
    const capped = raw > cap;
    if (Math.abs(raw - cap) < 0.08 * cap) again();
    const wrong = [raw, cap * 2, raw / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(given, 1)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A protocol for this problem gives ' + dose(perKg, 0) + ' mg/kg a dose, to a maximum of ' + cap +
        ' mg a dose. ' + d2Name(r) + ' is ' + p.who + ' weighing ' + fx(p.kg, 1) + ' kg. What single dose should be ' +
        'dispensed, to the nearest 0.1 mg?',
      right: fx(given, 1) + ' mg',
      wrong: [fx(wrong[0], 1) + ' mg', fx(wrong[1], 1) + ' mg', fx(wrong[2], 1) + ' mg'],
      hints: ['Work out the weight-based dose, then compare it with the maximum.',
        dose(perKg, 0) + ' mg/kg × ' + fx(p.kg, 1) + ' kg = ' + fx(raw, 1) + ' mg.'],
      why: 'The weight-based dose is ' + dose(perKg, 0) + ' × ' + fx(p.kg, 1) + ' = ' + fx(raw, 1) + ' mg, and the ' +
        'protocol caps a dose at ' + cap + ' mg, so the dose to dispense is ' + fx(given, 1) + ' mg' +
        (capped ? ': the calculated dose is above the ceiling, so the ceiling is given. Dispensing the uncapped ' +
          fx(raw, 1) + ' mg is the error the maximum exists to prevent.'
          : ': the calculated dose is below the ceiling, so the ceiling does not bind, and dispensing ' + cap +
          ' mg because it is "the maximum" would overdose this child.'),
      meta: { kind: 'maxdose', kg: p.kg, perKg: perKg, cap: cap, raw: raw, given: given, capped: capped },
    });
  };

  // ---------- week 5: percentage strength, ratio strength, ppm and mg/mL ----------
  G['D2-05'] = function (r) {
    const kind = r.pick(['percent', 'ratio', 'grams']);
    if (kind === 'percent') {
      const pctV = r.pick([0.45, 0.9, 1, 2, 2.5, 3, 5, 7.5, 10, 20, 23.4, 50, 70]);
      return tb({
        prompt: 'A solution is labelled ' + dose(pctV, 2) + '% w/v. Percent weight in volume means grams of solute in ' +
          '100 mL. Complete the table; give every value to three decimal places (the ratio strength denominator is a ' +
          'whole number).',
        header: ['Quantity', 'Value'],
        rows: [['Milligrams in 1 mL', { v: roundTo(mgPerMl(pctV), 3), tol: 0.0005 }],
          ['Grams in 100 mL', { v: roundTo(pctV, 3), tol: 0.0005 }],
          ['Ratio strength written 1 in x: the value of x', { v: Math.round(percentToRatio(pctV)), tol: 0.5 }]],
        hints: ['1% w/v is 1 g in 100 mL, which is 10 mg/mL.',
          'For the ratio strength, ask how many millilitres hold 1 g.'],
        why: dose(pctV, 2) + '% w/v is ' + dose(pctV, 2) + ' g in 100 mL. That is ' + fx(mgPerMl(pctV), 3) +
          ' mg in every millilitre (multiply the percent by 10), and 1 g sits in 100 ÷ ' + dose(pctV, 2) + ' = ' +
          fmtc(percentToRatio(pctV), 0) + ' mL, so the ratio strength is 1 in ' + fmtc(percentToRatio(pctV), 0) + '.',
        meta: { kind: 'percent', pct: pctV, mgml: mgPerMl(pctV), ratio: percentToRatio(pctV) },
      });
    }
    if (kind === 'ratio') {
      const x = r.pick([100, 200, 400, 500, 1000, 2000, 5000, 10000]);
      const pctV = ratioToPercent(x), mgml = mgPerMl(pctV);
      const ml = r.pick([1, 2, 5, 10, 20, 30]);
      const mg = mgml * ml;
      return num({
        prompt: 'An injection is labelled as a 1 in ' + fmtc(x, 0) + ' solution, which means 1 g of drug in ' +
          fmtc(x, 0) + ' mL. How many milligrams of drug are in ' + ml + ' mL? Give your answer to the nearest 0.01 mg.',
        answer: fx(mg, 2), tol: '0.005', unit: 'mg',
        hints: ['Work out how many milligrams are in 1 mL first.',
          '1 g in ' + fmtc(x, 0) + ' mL is 1,000 mg in ' + fmtc(x, 0) + ' mL.'],
        why: '1 g in ' + fmtc(x, 0) + ' mL is 1,000 ÷ ' + fmtc(x, 0) + ' = ' + fx(mgml, 3) + ' mg/mL, which is the same ' +
          'as ' + dose(pctV, 3) + '% w/v. In ' + ml + ' mL there are ' + fx(mgml, 3) + ' × ' + ml + ' = ' + fx(mg, 2) +
          ' mg. Reading the ratio upside down, as though the 1 were the millilitres, is the usual error and gives a ' +
          'wildly concentrated answer.',
        meta: { kind: 'ratio', x: x, pct: pctV, mgml: mgml, ml: ml, mg: mg },
      });
    }
    const pctV = r.pick([0.9, 2, 5, 10, 25, 50, 70]);
    const ml = r.pick([50, 100, 250, 500, 1000]);
    const g = gramsFromPercent(pctV, ml);
    const wrong = [pctV * ml, g / 10, g * 10].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(g, 2)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'How many grams of solute are in ' + ml + ' mL of a ' + dose(pctV, 2) + '% w/v solution? Give your answer ' +
        'to the nearest 0.01 g.',
      right: fx(g, 2) + ' g',
      wrong: [fx(wrong[0], 2) + ' g', fx(wrong[1], 2) + ' g', fx(wrong[2], 2) + ' g'],
      hints: ['Percent w/v is grams per 100 mL, so scale from 100 mL to the volume you have.',
        dose(pctV, 2) + ' g is in 100 mL; how many hundreds of millilitres is ' + ml + ' mL?'],
      why: dose(pctV, 2) + '% w/v is ' + dose(pctV, 2) + ' g per 100 mL, so ' + ml + ' mL holds ' + dose(pctV, 2) +
        ' × ' + ml + '/100 = ' + fx(g, 2) + ' g. Forgetting to divide by 100 gives ' + fx(wrong[0], 2) +
        ' g, a hundred-fold error; the other two answers are off by a further factor of ten in each direction.',
      meta: { kind: 'grams', pct: pctV, ml: ml, g: g },
    });
  };

  // ---------- week 6: density and specific gravity ----------
  G['D2-06'] = function (r) {
    const kind = r.pick(['mass', 'volume', 'sg']);
    const sg = r.step(0.78, 1.45, 0.01);
    if (kind === 'mass') {
      const ml = r.pick([30, 50, 60, 100, 120, 240, 500]);
      const g = ml * sg;
      return num({
        prompt: 'A liquid has a specific gravity of ' + fx(sg, 2) + '. What is the weight, in grams, of ' + ml +
          ' mL of it? Give your answer to the nearest 0.1 g.',
        answer: fx(g, 1), tol: '0.05', unit: 'g',
        hints: ['Specific gravity compares the liquid with water, which weighs 1 g per mL.',
          'Multiply the volume in millilitres by the specific gravity.'],
        why: 'A specific gravity of ' + fx(sg, 2) + ' means each millilitre weighs ' + fx(sg, 2) + ' g, so ' + ml +
          ' mL weigh ' + ml + ' × ' + fx(sg, 2) + ' = ' + fx(g, 1) + ' g. ' +
          (sg > 1 ? 'The liquid is denser than water, so the grams exceed the millilitres.'
            : 'The liquid is lighter than water, so the grams are fewer than the millilitres.'),
        meta: { kind: 'mass', sg: sg, ml: ml, g: g },
      });
    }
    if (kind === 'volume') {
      const g = r.pick([25, 40, 60, 75, 100, 150, 250]);
      const ml = g / sg;
      return num({
        prompt: 'A formula calls for ' + g + ' g of a liquid whose specific gravity is ' + fx(sg, 2) +
          '. What volume should be measured, to the nearest 0.1 mL?',
        answer: fx(ml, 1), tol: '0.05', unit: 'mL',
        hints: ['Grams and millilitres are the same number only for water.',
          'Divide the grams by the specific gravity to get millilitres.'],
        why: g + ' g ÷ ' + fx(sg, 2) + ' g/mL = ' + fx(ml, 1) + ' mL. Measuring ' + g + ' mL instead, as though the ' +
          'liquid were water, would ' + (sg > 1 ? 'weigh out more than the formula calls for' : 'weigh out less than the formula calls for') +
          ' by a factor of ' + fx(sg, 2) + '. Weighing a liquid on a balance avoids the conversion altogether and is ' +
          'often the better choice when the formula is written by weight.',
        meta: { kind: 'volume', sg: sg, g: g, ml: ml },
      });
    }
    const ml = r.pick([25, 50, 100]);
    const g = ml * sg;
    const wrong = [ml / g, g * ml / 100, g - ml].map(function (v) { return roundTo(v, 3); });
    const vals = [roundTo(sg, 3)].concat(wrong);
    if (!spread(vals, 0.05) || wrong.some(function (v) { return v <= 0; })) again();
    return mc(r, {
      prompt: 'A pharmacist weighs ' + ml + ' mL of a liquid and finds it to be ' + fx(g, 1) +
        ' g. What is its specific gravity, to three decimal places?',
      right: fx(sg, 3),
      wrong: [fx(wrong[0], 3), fx(wrong[1], 3), fx(wrong[2], 3)],
      hints: ['Specific gravity is the weight of the liquid compared with the weight of the same volume of water.',
        ml + ' mL of water weighs ' + ml + ' g.'],
      why: 'Specific gravity is the grams per millilitre of the liquid divided by that of water, which is 1, so it is ' +
        fx(g, 1) + ' g ÷ ' + ml + ' mL = ' + fx(sg, 3) + '. Inverting the division gives ' + fx(wrong[0], 3) +
        ', and subtracting rather than dividing gives ' + fx(wrong[2], 3) + '; specific gravity is a ratio, so it has ' +
        'no units.',
      meta: { kind: 'sg', sg: sg, ml: ml, g: g },
    });
  };

  // ---------- week 7: dilution, concentration and stock solutions ----------
  G['D2-07'] = function (r) {
    const kind = r.pick(['stockvol', 'finalstrength', 'vehicle']);
    const c1 = r.pick([10, 20, 23.4, 25, 50, 70, 85, 95]);
    if (kind === 'stockvol') {
      const c2 = r.step(c1 * 0.05, c1 * 0.6, c1 * 0.05);
      const v2 = r.pick([100, 120, 240, 250, 480, 500, 1000]);
      const v1 = c2 * v2 / c1;
      if (v1 < 2 || v1 > v2 * 0.8) again();
      return num({
        prompt: 'A pharmacist must prepare ' + v2 + ' mL of a ' + dose(c2, 3) + '% w/v solution from a ' + dose(c1, 2) +
          '% w/v stock. What volume of the stock is needed, to the nearest 0.1 mL?',
        answer: fx(v1, 1), tol: '0.05', unit: 'mL',
        hints: ['The drug does not change when vehicle is added, so C₁V₁ = C₂V₂.',
          'Solve ' + dose(c1, 2) + ' × V₁ = ' + dose(c2, 3) + ' × ' + v2 + ' for V₁.'],
        why: 'C₁V₁ = C₂V₂ gives V₁ = (' + dose(c2, 3) + ' × ' + v2 + ') / ' + dose(c1, 2) + ' = ' + fx(v1, 1) +
          ' mL of stock, made up to ' + v2 + ' mL with vehicle, which means adding ' + fx(v2 - v1, 1) +
          ' mL. Check it: ' + dose(c1, 2) + '% of ' + fx(v1, 1) + ' mL and ' + dose(c2, 3) + '% of ' + v2 +
          ' mL both contain ' + fx(c1 * v1 / 100, 3) + ' g of drug.',
        meta: { kind: 'stockvol', c1: c1, c2: c2, v2: v2, v1: v1 },
      });
    }
    if (kind === 'finalstrength') {
      const v1 = r.pick([5, 10, 15, 20, 25, 30, 50]);
      const v2 = r.pick([100, 120, 240, 250, 500, 1000]);
      if (v1 >= v2) again();
      const c2 = c1 * v1 / v2;
      return num({
        prompt: fx(v1, 0) + ' mL of a ' + dose(c1, 2) + '% w/v solution is diluted with vehicle to a final volume of ' +
          v2 + ' mL. What is the final strength, as a percent w/v, to three decimal places?',
        answer: fx(c2, 3), tol: '0.0005', unit: '%',
        hints: ['The amount of drug is unchanged; only the volume grows.',
          'C₂ = C₁V₁ / V₂.'],
        why: 'C₂ = (' + dose(c1, 2) + ' × ' + v1 + ') / ' + v2 + ' = ' + fx(c2, 3) + '% w/v. The dilution is ' + v2 +
          '/' + v1 + ' = ' + fx(v2 / v1, 2) + '-fold, and the strength falls by that same factor. Both solutions ' +
          'contain ' + fx(c1 * v1 / 100, 4) + ' g of drug.',
        meta: { kind: 'finalstrength', c1: c1, v1: v1, v2: v2, c2: c2 },
      });
    }
    const c2 = r.step(c1 * 0.1, c1 * 0.5, c1 * 0.05);
    const v1 = r.pick([10, 15, 20, 25, 30, 40, 50]);
    const v2 = c1 * v1 / c2;
    const vehicle = v2 - v1;
    if (vehicle < 5 || v2 > 2000) again();
    const wrong = [v2, vehicle / 2, v1 * c1 / c2 / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(vehicle, 1)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A pharmacist dilutes ' + v1 + ' mL of a ' + dose(c1, 2) + '% w/v solution to make a ' + dose(c2, 3) +
        '% w/v solution. How much vehicle should be added, to the nearest 0.1 mL?',
      right: fx(vehicle, 1) + ' mL',
      wrong: [fx(wrong[0], 1) + ' mL', fx(wrong[1], 1) + ' mL', fx(wrong[2], 1) + ' mL'],
      hints: ['Find the final volume first, then ask how much of it is vehicle.',
        'The vehicle added is the final volume minus the stock volume.'],
      why: 'C₁V₁ = C₂V₂ gives a final volume of (' + dose(c1, 2) + ' × ' + v1 + ') / ' + dose(c2, 3) + ' = ' +
        fx(v2, 1) + ' mL. The stock already supplies ' + v1 + ' mL of that, so the vehicle to add is ' + fx(v2, 1) +
        ' − ' + v1 + ' = ' + fx(vehicle, 1) + ' mL. Answering ' + fx(v2, 1) + ' mL gives the final volume rather than ' +
        'the vehicle, which is the distinction the question turns on.',
      meta: { kind: 'vehicle', c1: c1, c2: c2, v1: v1, v2: v2, vehicle: vehicle },
    });
  };

  // ---------- week 8: alligation ----------
  G['D2-08'] = function (r) {
    const kind = r.pick(['parts', 'amounts', 'water']);
    const high = r.pick([10, 20, 25, 50, 70, 85, 95, 100]);
    const low = r.pick([0, 2.5, 5, 10, 20]);
    if (low >= high) again();
    const target = r.step(low + (high - low) * 0.15, high - (high - low) * 0.15, (high - low) * 0.05);
    if (!(target > low && target < high)) again();
    const parts = alligation(high, low, target);
    if (kind === 'parts') {
      return tb({
        prompt: 'A pharmacist mixes a ' + dose(high, 2) + '% w/v preparation with a ' + dose(low, 2) +
          '% w/v preparation to make a ' + dose(target, 3) + '% w/v preparation. Complete the alligation; give every ' +
          'value to the nearest 0.1 (the parts in the units the percentages are written in).',
        header: ['Quantity', 'Value'],
        rows: [['Parts of the ' + dose(high, 2) + '% preparation', { v: roundTo(parts[0], 1), tol: 0.05 }],
          ['Parts of the ' + dose(low, 2) + '% preparation', { v: roundTo(parts[1], 1), tol: 0.05 }],
          ['Percentage of the mixture that is the ' + dose(high, 2) + '% preparation', { v: roundTo(100 * parts[0] / (parts[0] + parts[1]), 1), tol: 0.05 }]],
        hints: ['Take the differences across the diagonal: each preparation gets the difference between the other one and the target.',
          'Parts of the stronger = target − weaker; parts of the weaker = stronger − target.'],
        why: 'Parts of the ' + dose(high, 2) + '% preparation = ' + dose(target, 3) + ' − ' + dose(low, 2) + ' = ' +
          fx(parts[0], 1) + '; parts of the ' + dose(low, 2) + '% preparation = ' + dose(high, 2) + ' − ' +
          dose(target, 3) + ' = ' + fx(parts[1], 1) + '. The stronger preparation is ' + fx(parts[0], 1) + ' of ' +
          fx(parts[0] + parts[1], 1) + ' total parts, that is ' + fx(100 * parts[0] / (parts[0] + parts[1]), 1) +
          '%. Check: (' + dose(high, 2) + ' × ' + fx(parts[0], 3) + ' + ' + dose(low, 2) + ' × ' + fx(parts[1], 3) +
          ') ÷ ' + fx(parts[0] + parts[1], 3) + ' = ' + fx(target, 3) + '%.',
        meta: { kind: 'parts', high: high, low: low, target: target, parts: parts },
      });
    }
    if (kind === 'amounts') {
      const total = r.pick([60, 100, 120, 240, 454, 480, 500]);
      const amt = alligationAmounts(high, low, target, total);
      return tb({
        prompt: 'A pharmacist must prepare ' + total + ' g of a ' + dose(target, 3) + '% w/w ointment from a ' +
          dose(high, 2) + '% w/w ointment and a ' + dose(low, 2) + '% w/w ointment. Complete the table; give each ' +
          'amount to the nearest 0.1 g.',
        header: ['Component', 'Grams'],
        rows: [['The ' + dose(high, 2) + '% ointment', { v: roundTo(amt[0], 1), tol: 0.05 }],
          ['The ' + dose(low, 2) + '% ointment', { v: roundTo(amt[1], 1), tol: 0.05 }]],
        hints: ['Work out the parts by alligation first, then share the total between them.',
          'The parts are ' + fx(parts[0], 2) + ' and ' + fx(parts[1], 2) + ', so there are ' + fx(parts[0] + parts[1], 2) + ' parts in all.'],
        why: 'Alligation gives ' + fx(parts[0], 2) + ' parts of the ' + dose(high, 2) + '% and ' + fx(parts[1], 2) +
          ' parts of the ' + dose(low, 2) + '%, that is ' + fx(parts[0] + parts[1], 2) + ' parts in all. Each part is ' +
          total + ' ÷ ' + fx(parts[0] + parts[1], 2) + ' = ' + fx(total / (parts[0] + parts[1]), 2) + ' g, so the ' +
          'amounts are ' + fx(amt[0], 1) + ' g and ' + fx(amt[1], 1) + ' g, which add to ' + total + ' g as they must.',
        meta: { kind: 'amounts', high: high, low: low, target: target, total: total, amt: amt },
      });
    }
    // diluting with water or a base, which counts as 0%
    const total = r.pick([100, 120, 240, 480, 500]);
    const amtW = alligationAmounts(high, 0, target, total);
    const wrong = [amtW[1], total - amtW[1] * 2, amtW[0] / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(amtW[0], 1)].concat(wrong);
    if (!spread(vals, 0.04) || wrong.some(function (v) { return v <= 0 || v > total; })) again();
    return mc(r, {
      prompt: 'How many millilitres of a ' + dose(high, 2) + '% w/v solution are needed to prepare ' + total +
        ' mL of a ' + dose(target, 3) + '% w/v solution, the rest being purified water? Give your answer to the ' +
        'nearest 0.1 mL.',
      right: fx(amtW[0], 1) + ' mL',
      wrong: [fx(wrong[0], 1) + ' mL', fx(wrong[1], 1) + ' mL', fx(wrong[2], 1) + ' mL'],
      hints: ['Purified water contains no drug, so treat it as 0%.',
        'Either use C₁V₁ = C₂V₂, or alligate against 0%: both give the same answer.'],
      why: 'Water is 0% w/v, so C₁V₁ = C₂V₂ gives V₁ = (' + dose(target, 3) + ' × ' + total + ') / ' + dose(high, 2) +
        ' = ' + fx(amtW[0], 1) + ' mL of the ' + dose(high, 2) + '% solution, with ' + fx(amtW[1], 1) +
        ' mL of water to make ' + total + ' mL. Alligation gives the same split; answering ' + fx(wrong[0], 1) +
        ' mL gives the water rather than the stock.',
      meta: { kind: 'water', high: high, target: target, total: total, stock: amtW[0], water: amtW[1] },
    });
  };

  // ---------- week 9: reconstitution, flow rates and drip rates ----------
  G['D2-09'] = function (r) {
    const kind = r.pick(['reconstitute', 'flow', 'drip']);
    if (kind === 'reconstitute') {
      const amount = r.pick([500, 1000, 1500, 2000]);
      const diluent = r.step(3, 19, 0.2);
      const powder = r.step(0.2, 1.4, 0.1);
      const conc = reconstituted(amount, diluent, powder);
      const want = r.step(amount * 0.2, amount * 0.9, amount * 0.1);
      const ml = want / conc;
      if (ml < 0.3 || ml > diluent + powder) again();
      return tb({
        prompt: 'A vial holds ' + amount + ' mg of a drug as a dry powder. The label says to add ' + fx(diluent, 1) +
          ' mL of diluent, and that the powder itself occupies ' + fx(powder, 1) + ' mL. A dose of ' + dose(want, 0) +
          ' mg is ordered. Complete the table; give every value to the nearest 0.1.',
        header: ['Quantity', 'Value'],
        rows: [['Final volume in the vial (mL)', { v: roundTo(diluent + powder, 1), tol: 0.05 }],
          ['Concentration after reconstitution (mg/mL)', { v: roundTo(conc, 1), tol: 0.05 }],
          ['Volume to withdraw for the dose (mL)', { v: roundTo(ml, 1), tol: 0.05 }]],
        hints: ['The powder takes up room too, so the final volume is more than the diluent added.',
          'Concentration = ' + amount + ' mg ÷ (' + fx(diluent, 1) + ' + ' + fx(powder, 1) + ') mL.'],
        why: 'The final volume is ' + fx(diluent, 1) + ' + ' + fx(powder, 1) + ' = ' + fx(diluent + powder, 1) +
          ' mL, so the concentration is ' + amount + ' ÷ ' + fx(diluent + powder, 1) + ' = ' + fx(conc, 1) +
          ' mg/mL, and the dose needs ' + dose(want, 0) + ' ÷ ' + fx(conc, 1) + ' = ' + fx(ml, 1) +
          ' mL. Ignoring the powder volume would give ' + fx(amount / diluent, 1) + ' mg/mL and a dose volume ' +
          'smaller than the patient should receive.',
        meta: { kind: 'reconstitute', amount: amount, diluent: diluent, powder: powder, conc: conc, want: want, ml: ml },
      });
    }
    if (kind === 'flow') {
      const vol = r.pick([50, 100, 250, 500, 1000]);
      const mins = r.pick([20, 30, 45, 60, 90, 120, 240, 480, 720]);
      const mlh = vol / (mins / 60);
      return num({
        prompt: 'An infusion of ' + vol + ' mL is to run over ' + mins + ' minutes. At what rate should the pump be ' +
          'set, in millilitres an hour, to the nearest 0.1 mL/h?',
        answer: fx(mlh, 1), tol: '0.05', unit: 'mL/h',
        hints: ['A pump is set per hour, so turn the minutes into hours first.',
          mins + ' minutes is ' + fx(mins / 60, 3) + ' hours.'],
        why: mins + ' minutes is ' + fx(mins / 60, 3) + ' h, so the rate is ' + vol + ' mL ÷ ' + fx(mins / 60, 3) +
          ' h = ' + fx(mlh, 1) + ' mL/h. Equivalently, ' + vol + ' mL × 60 min/h ÷ ' + mins + ' min = ' + fx(mlh, 1) +
          ' mL/h. Setting the pump to the volume in millilitres a minute instead would run the bag in ' + fx(mins / 60, 2) +
          ' of the time intended.',
        meta: { kind: 'flow', vol: vol, mins: mins, mlh: mlh },
      });
    }
    const vol = r.pick([100, 250, 500, 1000]);
    const hours = r.pick([1, 2, 4, 6, 8, 10, 12]);
    const df = r.pick([10, 15, 20, 60]);
    const gtt = dripRate(vol, hours * 60, df);
    // a rate that lands exactly on a half has no single conventional rounding, so do not ask for one
    if (gtt < 5 || gtt > 200 || Math.abs(gtt * 2 - Math.round(gtt * 2)) < 1e-9 && Math.abs(gtt - Math.round(gtt)) > 1e-9) again();
    const wrong = [vol * df / hours, vol / hours, vol / (df * hours)].map(function (v) { return roundTo(v, 0); });
    const vals = [Math.round(gtt)].concat(wrong);
    if (!spread(vals, 0.05) || wrong.some(function (v) { return v <= 0; })) again();
    return mc(r, {
      prompt: 'An infusion of ' + vol + ' mL is to run over ' + hours + ' hour' + (hours > 1 ? 's' : '') +
        ' through a set that delivers ' + df + ' drops/mL. What drip rate should be counted, to the nearest whole ' +
        'drop a minute?',
      right: fx(Math.round(gtt), 0) + ' drops/min',
      wrong: [fx(wrong[0], 0) + ' drops/min', fx(wrong[1], 0) + ' drops/min', fx(wrong[2], 0) + ' drops/min'],
      hints: ['Drops a minute needs the volume, the drop factor and the time in minutes.',
        'Drops/min = volume (mL) × drop factor (drops/mL) ÷ time (min).'],
      why: 'The time is ' + hours + ' × 60 = ' + (hours * 60) + ' minutes, so the drip rate is ' + vol + ' × ' + df +
        ' ÷ ' + (hours * 60) + ' = ' + fx(gtt, 2) + ', which is counted as ' + Math.round(gtt) +
        ' drops a minute. Leaving the time in hours gives ' + fx(wrong[0], 0) +
        ' drops/min, sixty times too fast; quoting the pump rate in millilitres an hour as though it were drops gives ' +
        fx(wrong[1], 0) + '; and dividing by the drop factor instead of multiplying gives ' + fx(wrong[2], 0) + '.',
      meta: { kind: 'drip', vol: vol, hours: hours, df: df, gtt: gtt },
    });
  };

  // ---------- week 10: milliequivalents, millimoles and milliosmoles ----------
  const D2_SALTS = [
    ['sodium chloride (NaCl)', 58.5, 1, 2],
    ['potassium chloride (KCl)', 74.5, 1, 2],
    ['sodium bicarbonate (NaHCO₃)', 84, 1, 2],
    ['calcium chloride (CaCl₂)', 111, 2, 3],
    ['magnesium sulfate (MgSO₄)', 120.4, 2, 2],
    ['potassium phosphate, monobasic (KH₂PO₄)', 136.1, 1, 2],
  ];
  G['D2-10'] = function (r) {
    const kind = r.pick(['meq', 'mg', 'mosmol']);
    const salt = r.pick(D2_SALTS);
    const name = salt[0], mw = salt[1], val = salt[2], parts = salt[3];
    if (kind === 'meq') {
      const mg = r.pick([250, 500, 750, 1000, 1500, 2000]);
      const v = meq(mg, mw, val);
      return num({
        prompt: 'How many milliequivalents are in ' + fmtc(mg, 0) + ' mg of ' + name + '? Use a molecular weight of ' +
          fx(mw, 1) + ' g/mol and a total valence of ' + val + '. Give your answer to the nearest 0.01 mEq.',
        answer: fx(v, 2), tol: '0.005', unit: 'mEq',
        hints: ['A milliequivalent counts charge: milligrams × valence ÷ molecular weight.',
          fmtc(mg, 0) + ' × ' + val + ' ÷ ' + fx(mw, 1) + '.'],
        why: 'mEq = mg × valence / molecular weight = ' + fmtc(mg, 0) + ' × ' + val + ' / ' + fx(mw, 1) + ' = ' +
          fx(v, 2) + ' mEq. Leaving the valence out gives ' + fx(mmol(mg, mw), 2) +
          ', which is the millimoles, not the milliequivalents; for a salt of valence ' + val +
          ' the two differ by exactly that factor.',
        meta: { kind: 'meq', name: name, mg: mg, mw: mw, val: val, v: v },
      });
    }
    if (kind === 'mg') {
      const want = r.pick([10, 20, 30, 40, 50, 60, 80]);
      const mg = mgFromMeq(want, mw, val);
      return num({
        prompt: 'An order calls for ' + want + ' mEq of ' + name + '. Using a molecular weight of ' + fx(mw, 1) +
          ' g/mol and a total valence of ' + val + ', how many milligrams of the salt is that? Give your answer to the ' +
          'nearest 0.1 mg.',
        answer: fx(mg, 1), tol: '0.05', unit: 'mg',
        hints: ['Turn the milliequivalent formula around: mg = mEq × molecular weight ÷ valence.',
          want + ' × ' + fx(mw, 1) + ' ÷ ' + val + '.'],
        why: 'mg = mEq × molecular weight / valence = ' + want + ' × ' + fx(mw, 1) + ' / ' + val + ' = ' + fx(mg, 1) +
          ' mg, which is ' + fx(mg / 1000, 3) + ' g of the salt. Multiplying by the valence instead of dividing would ' +
          (val > 1 ? 'give ' + fx(want * mw * val, 1) + ' mg, four times too much for a divalent salt.'
            : 'make no difference for this monovalent salt, which is why practising with a divalent salt matters.'),
        meta: { kind: 'mg', name: name, want: want, mw: mw, val: val, mg: mg },
      });
    }
    const mg = r.pick([500, 1000, 1500, 2000, 2500]);
    const volMl = r.pick([100, 250, 500, 1000]);
    const mos = mosmol(mg, mw, parts);
    const osml = mos / (volMl / 1000);
    return tb({
      prompt: fmtc(mg, 0) + ' mg of ' + name + ' is dissolved in water to make ' + volMl +
        ' mL. Use a molecular weight of ' + fx(mw, 1) + ' g/mol, a total valence of ' + val + ', and ' + parts +
        ' particles in solution per unit. Complete the table; give the millimoles and milliequivalents to the nearest ' +
        '0.01, the milliosmoles to the nearest 0.1 and the osmolarity to the nearest 0.1 mOsm/L.',
      header: ['Quantity', 'Value'],
      rows: [['Millimoles', { v: roundTo(mmol(mg, mw), 2), tol: 0.005 }],
        ['Milliequivalents', { v: roundTo(meq(mg, mw, val), 2), tol: 0.005 }],
        ['Milliosmoles (ideal)', { v: roundTo(mos, 1), tol: 0.05 }],
        ['Osmolarity (mOsm/L)', { v: roundTo(osml, 1), tol: 0.05 }]],
      hints: ['Millimoles count molecules, milliequivalents count charge, milliosmoles count particles.',
        'Milliosmoles = millimoles × the particles each unit forms; osmolarity scales that to a litre.'],
      why: 'Millimoles = ' + fmtc(mg, 0) + ' / ' + fx(mw, 1) + ' = ' + fx(mmol(mg, mw), 2) +
        '. Milliequivalents multiply that by the valence ' + val + ', giving ' + fx(meq(mg, mw, val), 2) +
        '. Milliosmoles multiply the millimoles by the ' + parts + ' particles, giving ' + fx(mos, 1) +
        '. In ' + volMl + ' mL the osmolarity is ' + fx(mos, 1) + ' ÷ ' + fx(volMl / 1000, 3) + ' L = ' + fx(osml, 1) +
        ' mOsm/L' + (osml > 600 ? ', high enough that a peripheral vein would not tolerate it.' : '.'),
      meta: { kind: 'mosmol', name: name, mg: mg, mw: mw, val: val, parts: parts, volMl: volMl, mos: mos, osml: osml },
    });
  };

  // ---------- week 11: isotonicity and sodium chloride equivalents ----------
  G['D2-11'] = function (r) {
    const kind = r.pick(['nacl', 'evalue', 'isovol']);
    const e = r.step(0.1, 0.45, 0.01);
    if (kind === 'nacl') {
      const vol = r.pick([15, 30, 60, 100]);
      const pctDrug = r.pick([0.5, 1, 1.5, 2, 2.5, 3]);
      const g = gramsFromPercent(pctDrug, vol);
      const add = naclToAdd(vol, [[g, e]]);
      if (add <= 0.004) again();
      return num({
        prompt: 'A pharmacist is preparing ' + vol + ' mL of a ' + dose(pctDrug, 2) +
          '% w/v solution of a drug whose sodium chloride equivalent E is ' + fx(e, 2) +
          '. An isotonic solution needs the equivalent of 0.9% w/v sodium chloride. How many grams of sodium chloride ' +
          'should be added to make the preparation isotonic? Give your answer to three decimal places.',
        answer: fx(add, 3), tol: '0.0005', unit: 'g',
        hints: ['Work out how much sodium chloride an isotonic solution of this volume would need, then subtract what the drug already supplies.',
          'The drug weighs ' + fx(g, 3) + ' g, and each gram behaves like ' + fx(e, 2) + ' g of sodium chloride.'],
        why: 'An isotonic ' + vol + ' mL needs 0.009 × ' + vol + ' = ' + fx(0.009 * vol, 3) +
          ' g of sodium chloride. The drug weighs ' + dose(pctDrug, 2) + '% × ' + vol + ' mL = ' + fx(g, 3) +
          ' g, and with E = ' + fx(e, 2) + ' it behaves like ' + fx(g * e, 4) + ' g of sodium chloride. So the ' +
          'sodium chloride to add is ' + fx(0.009 * vol, 3) + ' − ' + fx(g * e, 4) + ' = ' + fx(add, 3) + ' g.',
        meta: { kind: 'nacl', vol: vol, pctDrug: pctDrug, e: e, g: g, add: add },
      });
    }
    if (kind === 'evalue') {
      const mw = r.pick([180.2, 194.2, 234.3, 259.3, 300.5, 318.1, 337.3, 376.4]);
      const i = r.pick([1, 1.5, 1.8, 2, 2.6]);
      const ev = eValue(mw, i);
      return num({
        prompt: 'A drug has a molecular weight of ' + fx(mw, 1) + ' g/mol and a dissociation factor i of ' + fx(i, 1) +
          '. Its sodium chloride equivalent is E = 58.5 i / (1.8 × molecular weight), where 58.5 is the molecular ' +
          'weight of sodium chloride and 1.8 its dissociation factor. What is E, to three decimal places?',
        answer: fx(ev, 3), tol: '0.0005', unit: '',
        hints: ['Put the numbers straight into the formula.',
          'E = 58.5 × ' + fx(i, 1) + ' ÷ (1.8 × ' + fx(mw, 1) + ').'],
        why: 'E = 58.5 × ' + fx(i, 1) + ' / (1.8 × ' + fx(mw, 1) + ') = ' + fx(58.5 * i, 2) + ' / ' + fx(1.8 * mw, 1) +
          ' = ' + fx(ev, 3) + '. So 1 g of this drug lowers the freezing point as much as ' + fx(ev, 3) +
          ' g of sodium chloride does: a heavier molecule that splits into fewer particles has a smaller E, and ' +
          'contributes less to tonicity for the same weight.',
        meta: { kind: 'evalue', mw: mw, i: i, ev: ev },
      });
    }
    const g = r.step(0.1, 0.8, 0.05);
    const vol = isotonicVolume(g, e);
    const wrong = [g * e, vol / 10, g / e].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(vol, 1)].concat(wrong);
    if (!spread(vals, 0.05) || vol > 300) again();
    return mc(r, {
      prompt: fx(g, 2) + ' g of a drug has a sodium chloride equivalent E of ' + fx(e, 2) +
        '. What volume of isotonic solution can be prepared from it with purified water alone, to the nearest 0.1 mL? ' +
        '(An isotonic solution is equivalent to 0.9% w/v sodium chloride.)',
      right: fx(vol, 1) + ' mL',
      wrong: [fx(wrong[0], 1) + ' mL', fx(wrong[1], 1) + ' mL', fx(wrong[2], 1) + ' mL'],
      hints: ['First find the weight of sodium chloride the drug is equivalent to.',
        'Then ask what volume 0.009 g/mL of sodium chloride would make up.'],
      why: 'The drug is equivalent to ' + fx(g, 2) + ' × ' + fx(e, 2) + ' = ' + fx(g * e, 4) +
        ' g of sodium chloride. An isotonic solution holds 0.9 g per 100 mL, that is 0.009 g/mL, so that weight makes ' +
        fx(g * e, 4) + ' ÷ 0.009 = ' + fx(vol, 1) + ' mL of isotonic solution. Stopping at ' + fx(g * e, 4) +
        ' g answers a different question: that is the sodium chloride equivalent, not a volume.',
      meta: { kind: 'isovol', g: g, e: e, vol: vol },
    });
  };

  // ---------- week 12: compounding and parenteral nutrition ----------
  G['D2-12'] = function (r) {
    const kind = r.pick(['pn', 'mwq', 'kcal']);
    if (kind === 'pn') {
      const dexPct = r.pick([50, 70]);
      const aaPct = r.pick([8.5, 10, 15]);
      const dexMl = r.step(200, 700, 50);
      const aaMl = r.step(300, 900, 50);
      const dexG = gramsFromPercent(dexPct, dexMl), aaG = gramsFromPercent(aaPct, aaMl);
      const kcalDex = dexG * 3.4, kcalAa = aaG * 4;
      return tb({
        prompt: 'A parenteral nutrition bag for ' + d2Patient(r, 'adult').who + ' is compounded from ' + dexMl +
          ' mL of ' + dose(dexPct, 0) + '% dextrose and ' + aaMl + ' mL of ' + dose(aaPct, 1) +
          ' % amino acids. For this problem use 3.4 kcal/g for intravenous dextrose and 4 kcal/g for amino acids. ' +
          'Complete the table; give the grams to the nearest 0.1 g and the kilocalories to the nearest whole kcal.',
        header: ['Quantity', 'Value'],
        rows: [['Grams of dextrose', { v: roundTo(dexG, 1), tol: 0.05 }],
          ['Grams of amino acids', { v: roundTo(aaG, 1), tol: 0.05 }],
          ['Kilocalories from dextrose', { v: Math.round(kcalDex), tol: 0.5 }],
          ['Kilocalories from amino acids', { v: Math.round(kcalAa), tol: 0.5 }]],
        hints: ['Percent w/v is grams per 100 mL, so each volume gives its grams first.',
          'Then multiply the grams by the kilocalories a gram that the problem gives.'],
        why: 'The dextrose supplies ' + dose(dexPct, 0) + ' g/100 mL × ' + dexMl + ' mL = ' + fx(dexG, 1) +
          ' g, and the amino acids ' + dose(aaPct, 1) + ' g/100 mL × ' + aaMl + ' mL = ' + fx(aaG, 1) +
          ' g. At 3.4 kcal/g that is ' + fmtc(kcalDex, 0) + ' kcal from dextrose, and at 4 kcal/g, ' + fmtc(kcalAa, 0) +
          ' kcal from amino acids, so ' + fmtc(kcalDex + kcalAa, 0) + ' kcal in all before any lipid. Using 4 kcal/g ' +
          'for dextrose, as for oral carbohydrate, overstates the calories here.',
        meta: { kind: 'pn', dexPct: dexPct, aaPct: aaPct, dexMl: dexMl, aaMl: aaMl, dexG: dexG, aaG: aaG, kcalDex: kcalDex, kcalAa: kcalAa },
      });
    }
    if (kind === 'mwq') {
      const sens = r.pick([0.5, 1, 2, 3, 5, 6, 10]);
      const err = r.pick([0.01, 0.02, 0.05]);
      const mwq = minWeighable(sens, err);
      const want = r.step(mwq * 0.08, mwq * 0.7, mwq * 0.02);
      const aliquotTotal = r.pick([100, 200, 500]);
      if (want <= 0) again();
      return num({
        prompt: 'A balance has a sensitivity requirement of ' + dose(sens, 1) + ' mg, and the pharmacy accepts an ' +
          'error of no more than ' + pct(err, 0) + ' when weighing. What is the smallest quantity that may be weighed ' +
          'on it, to the nearest 0.1 mg?',
        answer: fx(mwq, 1), tol: '0.05', unit: 'mg',
        hints: ['The acceptable error sets how small a weighing can be: the sensitivity requirement must be no more than that share of it.',
          'Minimum weighable quantity = sensitivity requirement ÷ acceptable error.'],
        why: 'The minimum weighable quantity is ' + dose(sens, 1) + ' mg ÷ ' + fx(err, 2) + ' = ' + fx(mwq, 1) +
          ' mg. A prescription needing ' + fx(want, 1) + ' mg, less than that, cannot be weighed directly: the ' +
          'pharmacist weighs the minimum quantity or more, dissolves or triturates it to a known total (say ' +
          aliquotTotal + ' mg of mixture), and takes an aliquot containing the dose.',
        meta: { kind: 'mwq', sens: sens, err: err, mwq: mwq, want: want },
      });
    }
    const lipidPct = r.pick([20, 30]);
    const lipidMl = r.step(100, 500, 50);
    const kcalPerMl = lipidPct === 20 ? 2 : 3;
    const kcal = lipidMl * kcalPerMl;
    const wrong = [lipidMl * lipidPct / 100 * 9, lipidMl * 1.1, kcal / 2].map(function (v) { return roundTo(v, 0); });
    const vals = [Math.round(kcal)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A parenteral nutrition order includes ' + lipidMl + ' mL of a ' + lipidPct +
        '% lipid emulsion. For this problem the label states ' + kcalPerMl +
        ' kcal/mL. How many kilocalories does the lipid supply, to the nearest whole kcal?',
      right: fmtc(kcal, 0) + ' kcal',
      wrong: [fmtc(wrong[0], 0) + ' kcal', fmtc(wrong[1], 0) + ' kcal', fmtc(wrong[2], 0) + ' kcal'],
      hints: ['The label already gives the kilocalories a millilitre, so no conversion from grams is needed.',
        'Multiply the volume by the kilocalories a millilitre.'],
      why: fmtc(kcal, 0) + ' kcal: ' + lipidMl + ' mL × ' + kcalPerMl + ' kcal/mL. Working from the grams of fat ' +
        'and 9 kcal/g gives ' + fmtc(wrong[0], 0) + ' kcal, which is wrong for an emulsion because the glycerol and ' +
        'phospholipid in it carry calories too; that is exactly why the label states kcal/mL and the order uses it.',
      meta: { kind: 'kcal', lipidPct: lipidPct, lipidMl: lipidMl, kcalPerMl: kcalPerMl, kcal: kcal },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _rx: { bsaMosteller: bsaMosteller, bmi: bmi, ibw: ibw, adjbw: adjbw, crcl: crcl, egfr: egfr, maintenanceFluid: maintenanceFluid,
      alligation: alligation, alligationAmounts: alligationAmounts, reconstituted: reconstituted, mgPerMl: mgPerMl,
      meq: meq, mmol: mmol, mosmol: mosmol, eValue: eValue, naclToAdd: naclToAdd, isotonicVolume: isotonicVolume,
      flowRate: flowRate, dripRate: dripRate, rateForDose: rateForDose, doseForRate: doseForRate,
      kFromLevels: kFromLevels, halfLife: halfLife, kFromHalfLife: kFromHalfLife, clearance: clearance,
      bolusConc: bolusConc, infusionConc: infusionConc, cssInfusion: cssInfusion, loadingDose: loadingDose,
      maintenanceDose: maintenanceDose, cssAvg: cssAvg, accumulation: accumulation, ssBolus: ssBolus, ssInfusion: ssInfusion,
      oralConc: oralConc, oralTmax: oralTmax, oralCmax: oralCmax, aucTrapezoid: aucTrapezoid, aucLogTrapezoid: aucLogTrapezoid,
      auc24FromDose: auc24FromDose, auc24FromLevels: auc24FromLevels, mmCss: mmCss, mmRate: mmRate,
      albuminCorrected: albuminCorrected, levelsToParameters: levelsToParameters, intervalForTargets: intervalForTargets,
      doseForPeak: doseForPeak, fractionIonized: fractionIonized, hendersonHasselbalch: hendersonHasselbalch,
      firstOrderRemaining: firstOrderRemaining, zeroOrderRemaining: zeroOrderRemaining, t90FirstOrder: t90FirstOrder,
      q10ShelfLife: q10ShelfLife, minWeighable: minWeighable, hlbBlend: hlbBlend, hlbSplit: hlbSplit,
      twoByTwo: twoByTwo, diagnostic: diagnostic, postTest: postTest,
      fx: fx, roundTo: roundTo, spread: spread, dose: dose, lbToKg: lbToKg } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
