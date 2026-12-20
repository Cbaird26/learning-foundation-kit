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
