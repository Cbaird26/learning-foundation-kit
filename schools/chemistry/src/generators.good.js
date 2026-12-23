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
  // D10 Biopharmaceutics and pharmacokinetics: a fresh problem for each of the twelve weekly lessons.
  // Every patient and every product is invented; every target concentration and protocol value is stated in the prompt
  // as the value to use for the problem. First-order elimination unless a problem says otherwise.
  // ===================================================================================================================

  const d10Name = function (r) { return r.pick(NAMES); };
  // an invented study drug, so that no real product's parameters are implied
  const D10_DRUGS = ['a study drug coded PX-114', 'a study drug coded RM-208', 'a study drug coded ZF-317',
    'a study drug coded AL-436', 'a study drug coded KT-529', 'a study drug coded NV-640'];
  const d10Drug = function (r) { return r.pick(D10_DRUGS); };
  // a patient whose weight matters
  function d10Patient(r) {
    const yrs = r.int(22, 84), kg = r.step(50, 108, 0.5);
    return { who: 'a ' + yrs + '-year-old patient', age: yrs, kg: kg };
  }

  // ---------- week 1: ADME as rates ----------
  G['D10-01'] = function (r) {
    const kind = r.pick(['fraction', 'firstorder', 'rate']);
    const t12 = r.step(1.5, 14, 0.5);
    const k = kFromHalfLife(t12);
    if (kind === 'fraction') {
      const n = r.int(1, 6);
      const left = 100 * Math.pow(0.5, n);
      return num({
        prompt: 'A drug is eliminated by a first-order process with a half-life of ' + dose(t12, 1) + ' hours. What ' +
          'percentage of an intravenous dose remains in the body ' + fx(n * t12, 1) + ' hours after it is given? Give ' +
          'your answer to three decimal places.',
        answer: fx(left, 3), tol: '0.0005', unit: '%',
        hints: ['Count how many half-lives the elapsed time is.',
          fx(n * t12, 1) + ' hours is ' + n + ' half-' + (n === 1 ? 'life' : 'lives') + ', and each one halves what is left.'],
        why: fx(n * t12, 1) + ' h ÷ ' + dose(t12, 1) + ' h = ' + n + ' half-' + (n === 1 ? 'life' : 'lives') + ', so the ' +
          'fraction remaining is 0.5' + (n > 1 ? ' raised to the power ' + n : '') + ' = ' + fx(left / 100, 5) + ', that is ' +
          fx(left, 3) + '%. First-order elimination removes a constant fraction in each interval, not a constant amount: ' +
          'after four half-lives about 6% is left, which is why steady state is treated as reached by then.',
        meta: { kind: 'fraction', t12: t12, n: n, left: left },
      });
    }
    if (kind === 'firstorder') {
      // the rate constant is drawn at the precision the prompt prints it, so the student's k is the key's k
      const kGiven = r.step(0.03, 0.35, 0.0005);
      const c0 = r.step(8, 60, 0.5);
      const t = r.step(1, 24, 0.5);
      const ct = c0 * Math.exp(-kGiven * t);
      const t12Given = Math.LN2 / kGiven;            // the half-life behind that rate constant
      if (ct < 0.2) again();
      return num({
        prompt: 'The plasma concentration of ' + d10Drug(r) + ' falls from ' + dose(c0, 1) + ' mg/L by a first-order ' +
          'process with a rate constant of ' + fx(kGiven, 4) + ' h⁻¹. What is the concentration ' + dose(t, 1) +
          ' hours later? Give your answer to two decimal places.',
        answer: fx(ct, 2), tol: '0.005', unit: 'mg/L',
        hints: ['A first-order fall is exponential: C = C₀e^(−kt).',
          dose(c0, 1) + ' × e^(−' + fx(kGiven, 4) + ' × ' + dose(t, 1) + ').'],
        why: 'C = C₀e^(−kt) = ' + dose(c0, 1) + ' × e^(−' + fx(kGiven, 4) + ' × ' + dose(t, 1) + ') = ' + dose(c0, 1) +
          ' × ' + fx(Math.exp(-kGiven * t), 4) + ' = ' + fx(ct, 2) + ' mg/L. The half-life behind that rate constant is ' +
          'ln 2 / ' + fx(kGiven, 4) + ' = ' + fx(t12Given, 2) + ' h. Subtracting a fixed amount an hour instead of a fixed ' +
          'fraction is the error that makes a concentration go negative.',
        meta: { kind: 'firstorder', c0: c0, k: kGiven, t: t, ct: ct, t12: t12Given },
      });
    }
    const c1 = r.step(10, 50, 0.5);
    const hours = r.step(2, 12, 0.5);
    // the second level is rounded to the two decimals the prompt prints, then the key is worked out from that value
    const c2 = roundTo(c1 * Math.exp(-k * hours), 2);
    if (c2 < 0.5) again();
    const kk = kFromLevels(c1, 0, c2, hours);
    const wrong = [(c1 - c2) / hours, Math.log(c2 / c1) / hours * -1 * 2, (c1 - c2) / c1 / hours]
      .map(function (v) { return roundTo(Math.abs(v), 4); });
    const vals = [roundTo(kk, 4)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'Two plasma concentrations of ' + d10Drug(r) + ' are measured on the elimination phase: ' + dose(c1, 1) +
        ' mg/L, and ' + fx(c2, 2) + ' mg/L exactly ' + dose(hours, 1) + ' hours later. What is the elimination rate ' +
        'constant, to four decimal places?',
      right: fx(kk, 4) + ' /h',
      wrong: [fx(wrong[0], 4) + ' /h', fx(wrong[1], 4) + ' /h', fx(wrong[2], 4) + ' /h'],
      hints: ['A first-order rate constant comes from the logarithm of the ratio, not from the difference.',
        'k = ln(C₁/C₂) ÷ (t₂ − t₁).'],
      why: 'k = ln(' + dose(c1, 1) + '/' + fx(c2, 2) + ') / ' + dose(hours, 1) + ' = ' + fx(Math.log(c1 / c2), 4) +
        ' / ' + dose(hours, 1) + ' = ' + fx(kk, 4) + ' h⁻¹, a half-life of ' + fx(Math.LN2 / kk, 2) +
        ' h. Dividing the fall in concentration by the time gives ' + fx(wrong[0], 4) +
        ', which has the units of a zero-order rate (mg/L an hour) and is not a rate constant at all.',
      meta: { kind: 'rate', c1: c1, c2: c2, hours: hours, k: kk },
    });
  };

  // ---------- week 2: the one-compartment bolus ----------
  G['D10-02'] = function (r) {
    const kind = r.pick(['vd', 'profile', 'c0']);
    const d = r.pick([100, 200, 250, 400, 500, 600, 750, 1000]);
    const vd = r.step(12, 95, 0.5);
    const t12 = r.step(2, 16, 0.5);
    const k = kFromHalfLife(t12);
    if (kind === 'vd') {
      const c0 = d / vd;
      // the prompt prints C₀ to two decimals, so only keep draws where working back from that value lands on the key
      if (Math.abs(d / roundTo(c0, 2) - vd) > 0.03) again();
      return num({
        prompt: 'An intravenous bolus of ' + d + ' mg of ' + d10Drug(r) + ' is given to ' + d10Patient(r).who +
          '. The concentration extrapolated back to the moment of the dose is ' + fx(c0, 2) +
          ' mg/L. What is the volume of distribution, to the nearest 0.1 L?',
        answer: fx(vd, 1), tol: '0.05', unit: 'L',
        hints: ['The volume of distribution relates the dose in the body to the concentration measured in plasma.',
          'Vd = dose ÷ C₀.'],
        why: 'Vd = dose / C₀ = ' + d + ' mg / ' + fx(c0, 2) + ' mg/L = ' + fx(vd, 1) + ' L. It is an apparent volume: ' +
          'it is the volume the dose would have to occupy to give the concentration measured, not a real body space, ' +
          'which is why a drug that concentrates in tissue can have a volume larger than the body.',
        meta: { kind: 'vd', d: d, c0: c0, vd: vd },
      });
    }
    if (kind === 'profile') {
      const times = [0, r.int(1, 3), r.int(4, 7), r.int(8, 14)];
      const rows = times.map(function (t) { return ['At ' + t + ' h', { v: roundTo(bolusConc(d, vd, k, t), 2), tol: 0.005 }]; });
      return tb({
        prompt: 'An intravenous bolus of ' + d + ' mg of ' + d10Drug(r) + ' is given to a patient with a volume of ' +
          'distribution of ' + fx(vd, 1) + ' L and a half-life of ' + dose(t12, 1) +
          ' hours. Complete the concentration-time profile; give every value to two decimal places.',
        header: ['Time after the dose', 'Concentration (mg/L)'],
        rows: rows,
        hints: ['Start from C₀ = dose ÷ Vd, then let it fall exponentially.',
          'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, and C = C₀e^(−kt).'],
        why: 'C₀ = ' + d + ' / ' + fx(vd, 1) + ' = ' + fx(d / vd, 2) + ' mg/L, and k = ln 2 / ' + dose(t12, 1) + ' = ' +
          fx(k, 4) + ' h⁻¹. Each later value is C₀e^(−kt): at ' + times[1] + ' h, ' + fx(bolusConc(d, vd, k, times[1]), 2) +
          ' mg/L; at ' + times[2] + ' h, ' + fx(bolusConc(d, vd, k, times[2]), 2) + ' mg/L; at ' + times[3] + ' h, ' +
          fx(bolusConc(d, vd, k, times[3]), 2) + ' mg/L. Plotted on a logarithmic concentration axis these points fall ' +
          'on a straight line, which is what identifies the process as first order.',
        meta: { kind: 'profile', d: d, vd: vd, t12: t12, k: k, times: times },
      });
    }
    const target = r.step(4, 40, 0.5);
    const ld = loadingDose(target, vd);
    const wrong = [target * vd / 1000, target / vd, ld * 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(ld, 1)].concat(wrong);
    if (!spread(vals, 0.05) || ld > 4000) again();
    return mc(r, {
      prompt: 'A protocol for this problem sets a target concentration of ' + dose(target, 1) + ' mg/L immediately ' +
        'after an intravenous loading dose of ' + d10Drug(r) + '. The patient\'s volume of distribution is ' + fx(vd, 1) +
        ' L, and the drug is given intravenously, so no correction for bioavailability is needed. What loading dose ' +
        'reaches the target, to the nearest 0.1 mg?',
      right: fmtc(ld, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['A loading dose fills the volume of distribution to the target concentration.',
        'Loading dose = target concentration × Vd.'],
      why: 'Loading dose = target × Vd = ' + dose(target, 1) + ' mg/L × ' + fx(vd, 1) + ' L = ' + fmtc(ld, 1) +
        ' mg. The half-life does not enter: a loading dose depends on the volume to be filled, while the maintenance ' +
        'dose depends on the clearance that empties it. Dividing by the volume instead gives ' + fmtc(wrong[1], 1) +
        ' mg, far too little to reach the target.',
      meta: { kind: 'c0', target: target, vd: vd, ld: ld },
    });
  };

  // ---------- week 3: clearance ----------
  G['D10-03'] = function (r) {
    const kind = r.pick(['cl', 'extraction', 'unbound']);
    if (kind === 'cl') {
      const vd = r.step(15, 90, 0.5), t12 = r.step(2, 18, 0.5);
      const k = kFromHalfLife(t12), cl = clearance(k, vd);
      return num({
        prompt: d10Drug(r) + ' has a volume of distribution of ' + fx(vd, 1) + ' L and a half-life of ' + dose(t12, 1) +
          ' hours in this patient. What is its clearance, to two decimal places?',
        answer: fx(cl, 2), tol: '0.005', unit: 'L/h',
        hints: ['Clearance links the rate constant to the volume it empties.',
          'CL = k × Vd, with k = ln 2 / half-life.'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so CL = k × Vd = ' + fx(k, 4) + ' × ' + fx(vd, 1) +
          ' = ' + fx(cl, 2) + ' L/h. Clearance and volume are the independent quantities and the half-life follows from ' +
          'them: a drug can have a long half-life because its clearance is low or because its volume is large, and the ' +
          'two have different consequences for dosing.',
        meta: { kind: 'cl', vd: vd, t12: t12, k: k, cl: cl },
      });
    }
    if (kind === 'extraction') {
      const flow = r.pick([1.5, 1.35, 1.2, 0.9]);
      const er = r.step(0.05, 0.9, 0.05);
      const cl = flow * er * 60;                    // L/h, and exact at two decimals for every draw above
      // the volume is drawn, not derived, so each cell comes straight from the three stated values
      const vdKnown = r.step(15, 200, 0.5);
      const kHere = cl / vdKnown;
      if (kHere < 0.05 || kHere > 0.5) again();
      return tb({
        prompt: 'For this problem, take hepatic blood flow as ' + dose(flow, 2) + ' L/min and ' + d10Drug(r) +
          '\'s hepatic extraction ratio as ' + fx(er, 2) + ', with hepatic metabolism its only route of elimination. ' +
          'The drug\'s volume of distribution in this patient is ' + fx(vdKnown, 1) +
          ' L. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Hepatic clearance (L/h)', { v: roundTo(cl, 2), tol: 0.005 }],
          ['Elimination rate constant (1/h)', { v: roundTo(kHere, 2), tol: 0.005 }],
          ['Fraction escaping the liver on first pass', { v: roundTo(1 - er, 2), tol: 0.005 }]],
        hints: ['Hepatic clearance is the blood the liver clears completely: flow × extraction ratio.',
          'Then CL = k Vd gives the rate constant, and what the liver does not extract is what reaches the circulation.'],
        why: 'Hepatic clearance = flow × extraction ratio = ' + dose(flow, 2) + ' L/min × ' + fx(er, 2) + ' = ' +
          fx(flow * er, 3) + ' L/min, which is ' + fx(cl, 2) + ' L/h. Rearranging CL = k Vd gives k = ' + fx(cl, 2) +
          ' / ' + fx(vdKnown, 1) + ' = ' + fx(kHere, 4) + ' h⁻¹, a half-life of ' + fx(Math.LN2 / kHere, 1) +
          ' h. The fraction escaping the liver on first pass is 1 − ' + fx(er, 2) + ' = ' + fx(1 - er, 2) +
          ', the most an oral dose of this drug could deliver. An extraction ratio of ' + fx(er, 2) +
          ' makes this a ' + (er >= 0.7 ? 'high-extraction drug, whose clearance tracks liver blood flow and which shows a large first-pass effect by mouth'
            : er <= 0.3 ? 'low-extraction drug, whose clearance depends on enzyme activity and protein binding rather than on blood flow'
              : 'drug of intermediate extraction, sensitive to both blood flow and enzyme activity') + '.',
        meta: { kind: 'extraction', flow: flow, er: er, cl: cl, vd: vdKnown, k: kHere },
      });
    }
    const fuA = r.step(0.02, 0.3, 0.01);
    const fuB = roundTo(fuA * r.pick([1.5, 2, 2.5, 3]), 4);
    if (fuB > 0.9) again();
    // both unbound fractions are printed to two decimals, so neither may carry a third
    if (roundTo(fuB, 2) !== fuB) again();
    const clTotal = r.step(1, 20, 0.5);
    const clNew = clTotal * fuB / fuA;              // the answer: total clearance rises with the unbound fraction
    const wrong = [clTotal * fuA / fuB, clTotal * fuA, clTotal].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(clNew, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, ' + d10Drug(r) + ' is a low-extraction drug cleared by the liver, so its clearance is ' +
        'proportional to the unbound fraction. In a patient with normal albumin its unbound fraction is ' + fx(fuA, 2) +
        ' and its clearance is ' + dose(clTotal, 1) + ' L/h. In a patient with a low albumin the unbound fraction is ' +
        fx(fuB, 2) + '. For the second patient, what is the clearance of total (bound plus unbound) drug, to two decimal places?',
      right: fx(clNew, 2) + ' L/h',
      wrong: [fx(wrong[0], 2) + ' L/h', fx(wrong[1], 2) + ' L/h', fx(wrong[2], 2) + ' L/h'],
      hints: ['For a low-extraction drug, only the unbound drug is available to the enzymes, so clearance rises with the unbound fraction.',
        'The unbound fraction rises from ' + fx(fuA, 2) + ' to ' + fx(fuB, 2) + ': scale the clearance by that ratio.'],
      why: 'Total clearance scales with the unbound fraction for a low-extraction drug, so it becomes ' + dose(clTotal, 1) +
        ' × ' + fx(fuB, 2) + ' / ' + fx(fuA, 2) + ' = ' + fx(clTotal * fuB / fuA, 2) +
        ' L/h. The important consequence is that the total concentration falls while the unbound concentration, which ' +
        'is what acts, stays about the same: this is exactly why a total phenytoin level in a patient with a low albumin ' +
        'is corrected before it is interpreted.',
      meta: { kind: 'unbound', fuA: fuA, fuB: fuB, clTotal: clTotal, clNew: clTotal * fuB / fuA },
    });
  };

  // ---------- week 4: area under the curve ----------
  G['D10-04'] = function (r) {
    const kind = r.pick(['trapezoid', 'aucdose', 'extrapolate']);
    if (kind === 'trapezoid') {
      const c0 = r.step(10, 40, 0.5), t12 = r.step(3, 10, 0.5);
      const k = kFromHalfLife(t12);
      const times = [0, 2, 4, 8];
      const concs = times.map(function (t) { return roundTo(c0 * Math.exp(-k * t), 1); });
      const auc = aucTrapezoid(times, concs);
      return num({
        prompt: 'Plasma concentrations of ' + d10Drug(r) + ' after an intravenous bolus are ' + fx(concs[0], 1) +
          ', ' + fx(concs[1], 1) + ', ' + fx(concs[2], 1) + ' and ' + fx(concs[3], 1) + ' mg/L at 0, 2, 4 and 8 hours. ' +
          'Using the linear trapezoidal rule, what is the area under the curve from 0 to 8 hours, to two decimal places?',
        answer: fx(auc, 2), tol: '0.005', unit: 'mg·h/L',
        hints: ['Each trapezoid is the average of its two concentrations times the time between them.',
          'Add the three trapezoids: 0 to 2 h, 2 to 4 h and 4 to 8 h. The last one is twice as wide.'],
        why: 'The trapezoids are 2 × (' + fx(concs[0], 1) + ' + ' + fx(concs[1], 1) + ')/2 = ' +
          fx(2 * (concs[0] + concs[1]) / 2, 2) + ', 2 × (' + fx(concs[1], 1) + ' + ' + fx(concs[2], 1) + ')/2 = ' +
          fx(2 * (concs[1] + concs[2]) / 2, 2) + ' and 4 × (' + fx(concs[2], 1) + ' + ' + fx(concs[3], 1) + ')/2 = ' +
          fx(4 * (concs[2] + concs[3]) / 2, 2) + ', which add to ' + fx(auc, 2) + ' mg·h/L. Forgetting that the last ' +
          'interval is four hours wide rather than two is the usual slip. The linear rule slightly overestimates a ' +
          'falling exponential, which is why the log-trapezoidal rule is preferred on the elimination phase.',
        meta: { kind: 'trapezoid', times: times, concs: concs, auc: auc },
      });
    }
    if (kind === 'aucdose') {
      const d = r.pick([200, 250, 400, 500, 750, 1000]);
      const cl = r.step(1.5, 20, 0.5);
      const auc = d / cl;
      return num({
        prompt: 'An intravenous dose of ' + d + ' mg of ' + d10Drug(r) + ' is given to a patient whose clearance of it ' +
          'is ' + dose(cl, 1) + ' L/h. What is the area under the concentration-time curve from zero to infinity, to ' +
          'two decimal places?',
        answer: fx(auc, 2), tol: '0.005', unit: 'mg·h/L',
        hints: ['Total exposure after an intravenous dose depends only on the dose and the clearance.',
          'AUC = dose ÷ CL.'],
        why: 'AUC = dose / CL = ' + d + ' mg / ' + dose(cl, 1) + ' L/h = ' + fx(auc, 2) +
          ' mg·h/L. Neither the volume of distribution nor the half-life appears: they decide the shape of the curve, ' +
          'but the area under it is fixed by how much drug was given and how fast the body clears it. That is why ' +
          'exposure targets are met by changing the daily dose rather than the interval.',
        meta: { kind: 'aucdose', d: d, cl: cl, auc: auc },
      });
    }
    const cLast = r.step(0.5, 8, 0.1);
    const t12 = r.step(2, 12, 0.5);
    const k = kFromHalfLife(t12);
    const tail = cLast / k;
    const measured = r.step(20, 120, 1);
    const total = measured + tail;
    const wrong = [measured + cLast * t12, measured + cLast / t12, tail].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(total, 1)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'The area under the concentration-time curve of ' + d10Drug(r) + ' measured up to the last sample is ' +
        fx(measured, 1) + ' mg·h/L. The last measured concentration is ' + fx(cLast, 1) + ' mg/L and the terminal ' +
        'half-life is ' + dose(t12, 1) + ' hours. What is the area under the curve extrapolated to infinity, to the ' +
        'nearest 0.1 mg·h/L?',
      right: fmtc(total, 1) + ' mg·h/L',
      wrong: [fmtc(wrong[0], 1) + ' mg·h/L', fmtc(wrong[1], 1) + ' mg·h/L', fmtc(wrong[2], 1) + ' mg·h/L'],
      hints: ['The tail beyond the last sample is the area of an exponential that decays with the terminal rate constant.',
        'The tail is C_last ÷ k, with k = ln 2 / half-life; add it to the measured area.'],
      why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so the extrapolated tail is C_last / k = ' +
        fx(cLast, 1) + ' / ' + fx(k, 4) + ' = ' + fx(tail, 1) + ' mg·h/L, and the total is ' + fx(measured, 1) + ' + ' +
        fx(tail, 1) + ' = ' + fmtc(total, 1) + ' mg·h/L. Multiplying the last concentration by the half-life instead ' +
        'gives ' + fmtc(wrong[0], 1) + ': the tail is C/k, and k is ln 2 divided by the half-life, not the half-life ' +
        'itself. A tail that is a large share of the total means the sampling stopped too early for the estimate to be ' +
        'reliable.',
      meta: { kind: 'extrapolate', cLast: cLast, t12: t12, k: k, measured: measured, tail: tail, total: total },
    });
  };

  // ---------- week 5: continuous infusion ----------
  G['D10-05'] = function (r) {
    const kind = r.pick(['css', 'rate', 'approach']);
    const cl = r.step(1.5, 18, 0.5);
    const t12 = r.step(2, 14, 0.5);
    const k = kFromHalfLife(t12);
    const vd = cl / k;
    if (kind === 'css') {
      const rate = r.step(5, 120, 2.5);
      const css = cssInfusion(rate, cl);
      return num({
        prompt: d10Drug(r) + ' is infused intravenously at a constant ' + dose(rate, 1) +
          ' mg/h into a patient whose clearance of it is ' + dose(cl, 1) +
          ' L/h. What is the steady-state concentration, to two decimal places?',
        answer: fx(css, 2), tol: '0.005', unit: 'mg/L',
        hints: ['At steady state the rate in equals the rate out, and the rate out is clearance times concentration.',
          'Css = infusion rate ÷ CL.'],
        why: 'At steady state, rate in = rate out, so ' + dose(rate, 1) + ' mg/h = CL × Css and Css = ' + dose(rate, 1) +
          ' / ' + dose(cl, 1) + ' = ' + fx(css, 2) + ' mg/L. Only the rate and the clearance matter: the volume of ' +
          'distribution decides how long steady state takes to arrive, not the level it arrives at.',
        meta: { kind: 'css', rate: rate, cl: cl, css: css },
      });
    }
    if (kind === 'rate') {
      const target = r.step(2, 30, 0.5);
      const rate = target * cl;
      const ld = loadingDose(target, vd);
      return tb({
        prompt: 'A protocol for this problem sets a target steady-state concentration of ' + dose(target, 1) +
          ' mg/L for ' + d10Drug(r) + '. The patient\'s clearance is ' + dose(cl, 1) + ' L/h and the half-life is ' +
          dose(t12, 1) + ' hours; the drug is given intravenously. Complete the table; give every value to the nearest 0.1.',
        header: ['Quantity', 'Value'],
        rows: [['Volume of distribution (L)', { v: roundTo(vd, 1), tol: 0.05 }],
          ['Infusion rate for the target (mg/h)', { v: roundTo(rate, 1), tol: 0.05 }],
          // a student who carries the volume rounded to 0.1 L into the loading dose is still within this tolerance
          ['Loading dose for the target (mg)', { v: roundTo(ld, 1), tol: Math.max(0.05, ld * 0.002) }],
          ['Hours to reach 94% of steady state (four half-lives)', { v: roundTo(4 * t12, 1), tol: 0.05 }]],
        hints: ['Get the volume from the clearance and the half-life first.',
          'The infusion rate comes from the clearance, the loading dose from the volume.'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so Vd = CL / k = ' + dose(cl, 1) + ' / ' +
          fx(k, 4) + ' = ' + fx(vd, 1) + ' L. The infusion rate is target × CL = ' + dose(target, 1) + ' × ' +
          dose(cl, 1) + ' = ' + fx(rate, 1) + ' mg/h, and the loading dose is target × Vd = ' + fx(ld, 1) +
          ' mg. Without the loading dose the concentration would take four half-lives, ' + fx(4 * t12, 1) +
          ' hours, to come within about 6% of the target; with it, the target is reached at once and then held.',
        meta: { kind: 'rate', target: target, cl: cl, t12: t12, vd: vd, rate: rate, ld: ld },
      });
    }
    const rate = r.step(10, 100, 5);
    const css = cssInfusion(rate, cl);
    const hours = r.step(t12 * 0.5, t12 * 3, t12 * 0.5);
    // the elapsed time is printed to one decimal, so a quarter-hour draw would not be the time the student works with
    if (roundTo(hours, 1) !== hours) again();
    const c = infusionConc(rate, vd, k, hours);
    const pctOf = 100 * c / css;
    return num({
      prompt: d10Drug(r) + ' is infused at ' + dose(rate, 1) + ' mg/h, with no loading dose, into a patient whose ' +
        'clearance is ' + dose(cl, 1) + ' L/h and whose half-life for the drug is ' + dose(t12, 1) +
        ' hours. What percentage of the eventual steady-state concentration is reached after ' + dose(hours, 1) +
        ' hours? Give your answer to one decimal place.',
      answer: fx(pctOf, 1), tol: '0.05', unit: '%',
      hints: ['The approach to steady state depends only on how many half-lives have passed, not on the rate.',
        'The fraction of steady state reached is 1 − e^(−kt), with k = ln 2 / half-life.'],
      why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, and the fraction of steady state reached in ' +
        dose(hours, 1) + ' h is 1 − e^(−' + fx(k, 4) + ' × ' + dose(hours, 1) + ') = ' + fx(1 - Math.exp(-k * hours), 4) +
        ', that is ' + fx(pctOf, 1) + '%. In half-lives that is ' + fx(hours / t12, 2) +
        ', and the familiar landmarks follow: 50% after one half-life, 75% after two, 87.5% after three and about 94% ' +
        'after four, whatever the drug and whatever the rate.',
      meta: { kind: 'approach', rate: rate, cl: cl, t12: t12, hours: hours, css: css, c: c, pct: pctOf },
    });
  };

  // ---------- week 6: intermittent infusions and accumulation ----------
  G['D10-06'] = function (r) {
    const kind = r.pick(['accum', 'sspeak', 'first']);
    const t12 = r.step(3, 15, 0.5);
    const k = kFromHalfLife(t12);
    const tau = r.pick([6, 8, 12, 24]);
    if (kind === 'accum') {
      const af = accumulation(k, tau);
      return num({
        prompt: d10Drug(r) + ' has a half-life of ' + dose(t12, 1) + ' hours and is given every ' + tau +
          ' hours. By what factor does the concentration accumulate at steady state, compared with what one dose alone ' +
          'would give? Give your answer to three decimal places.',
        answer: fx(af, 3), tol: '0.0005', unit: '',
        hints: ['Accumulation depends on how much is left when the next dose arrives.',
          'The accumulation factor is 1 ÷ (1 − e^(−kτ)).'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so e^(−kτ) = e^(−' + fx(k, 4) + ' × ' + tau +
          ') = ' + fx(Math.exp(-k * tau), 4) + ' and the accumulation factor is 1 / (1 − ' + fx(Math.exp(-k * tau), 4) +
          ') = ' + fx(af, 3) + '. A drug dosed once every half-life accumulates exactly twofold; dosed at long ' +
          'intervals relative to its half-life it barely accumulates at all.',
        meta: { kind: 'accum', t12: t12, tau: tau, k: k, af: af },
      });
    }
    if (kind === 'sspeak') {
      const d = r.pick([250, 500, 750, 1000, 1500]);
      const vd = r.step(20, 80, 1);
      const tinf = r.pick([0.5, 1, 1.5, 2]);
      if (tinf >= tau) again();
      const ss = ssInfusion(d, vd, k, tau, tinf);
      return tb({
        prompt: d10Drug(r) + ' is given as ' + d + ' mg infused over ' + dose(tinf, 1) + ' hour' +
          (tinf === 1 ? '' : 's') + ' every ' + tau + ' hours to a patient with a volume of distribution of ' + fx(vd, 0) +
          ' L and a half-life of ' + dose(t12, 1) + ' hours. Complete the table for steady state; give every value to ' +
          'two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Peak at the end of the infusion (mg/L)', { v: roundTo(ss[0], 2), tol: 0.005 }],
          ['Trough at the end of the interval (mg/L)', { v: roundTo(ss[1], 2), tol: 0.005 }],
          ['Average steady-state concentration (mg/L)', { v: roundTo(cssAvg(d, k * vd, tau), 2), tol: 0.005 }]],
        hints: ['Build the steady-state peak from the infusion rate, then carry it down to the end of the interval.',
          'The average concentration is the daily dose over the clearance, spread across the interval: Css,avg = dose ÷ (CL × τ).'],
        why: 'k = ' + fx(k, 4) + ' h⁻¹ and CL = k Vd = ' + fx(k * vd, 2) + ' L/h. The steady-state peak at the end of ' +
          'the infusion is (' + d + '/' + dose(tinf, 1) + ') / (' + fx(k, 4) + ' × ' + fx(vd, 0) + ') × (1 − e^(−k t_inf)) / (1 − e^(−kτ)) = ' +
          fx(ss[0], 2) + ' mg/L, and the trough ' + fx(tau - tinf, 1) + ' hours later is ' + fx(ss[0], 2) + ' × e^(−' +
          fx(k, 4) + ' × ' + fx(tau - tinf, 1) + ') = ' + fx(ss[1], 2) + ' mg/L. The average, ' +
          fx(cssAvg(d, k * vd, tau), 2) + ' mg/L, lies between them and is what the exposure target depends on.',
        meta: { kind: 'sspeak', d: d, vd: vd, t12: t12, tau: tau, tinf: tinf, k: k, cmax: ss[0], cmin: ss[1] },
      });
    }
    const d = r.pick([200, 400, 500, 800, 1000]);
    const vd = r.step(20, 70, 1);
    const firstPeak = d / vd;
    const ssPeak = firstPeak * accumulation(k, tau);
    const wrong = [firstPeak, ssPeak * 2, firstPeak * tau / t12].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(ssPeak, 2)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: d10Drug(r) + ' is given as a ' + d + ' mg intravenous bolus every ' + tau +
        ' hours to a patient with a volume of distribution of ' + fx(vd, 0) + ' L and a half-life of ' + dose(t12, 1) +
        ' hours. What is the peak concentration at steady state, to two decimal places?',
      right: fx(ssPeak, 2) + ' mg/L',
      wrong: [fx(wrong[0], 2) + ' mg/L', fx(wrong[1], 2) + ' mg/L', fx(wrong[2], 2) + ' mg/L'],
      hints: ['Start with the peak one dose alone would give, then allow for what has accumulated from earlier doses.',
        'Steady-state peak = (dose ÷ Vd) ÷ (1 − e^(−kτ)).'],
      why: 'One dose alone gives ' + d + '/' + fx(vd, 0) + ' = ' + fx(firstPeak, 2) +
        ' mg/L. At steady state the accumulation factor 1/(1 − e^(−kτ)) = ' + fx(accumulation(k, tau), 3) +
        ' applies, so the peak is ' + fx(ssPeak, 2) + ' mg/L. Answering ' + fx(firstPeak, 2) +
        ' mg/L reports the first dose rather than steady state, which is the distinction a trough drawn too early also ' +
        'misses.',
      meta: { kind: 'first', d: d, vd: vd, t12: t12, tau: tau, firstPeak: firstPeak, ssPeak: ssPeak },
    });
  };

  // ---------- week 7: oral absorption and bioavailability ----------
  G['D10-07'] = function (r) {
    const kind = r.pick(['tmax', 'f', 'cmax']);
    const ka = r.step(0.4, 2.4, 0.1);
    const t12 = r.step(3, 14, 0.5);
    const k = kFromHalfLife(t12);
    if (ka <= k * 1.5) again();
    if (kind === 'tmax') {
      const tm = oralTmax(ka, k);
      return num({
        prompt: 'An oral dose of ' + d10Drug(r) + ' is absorbed with a first-order rate constant of ' + dose(ka, 1) +
          ' h⁻¹ and eliminated with a half-life of ' + dose(t12, 1) +
          ' hours. When does the concentration peak, to two decimal places?',
        answer: fx(tm, 2), tol: '0.005', unit: 'h',
        hints: ['The peak is where absorption and elimination balance, so the slope is zero.',
          't_max = ln(k_a / k) ÷ (k_a − k), with k = ln 2 / half-life.'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so t_max = ln(' + dose(ka, 1) + '/' + fx(k, 4) +
          ') / (' + dose(ka, 1) + ' − ' + fx(k, 4) + ') = ' + fx(Math.log(ka / k), 4) + ' / ' + fx(ka - k, 4) + ' = ' +
          fx(tm, 2) + ' h. The time of the peak depends only on the two rate constants, never on the dose or the ' +
          'bioavailability: a larger dose raises the peak without moving it.',
        meta: { kind: 'tmax', ka: ka, t12: t12, k: k, tmax: tm },
      });
    }
    if (kind === 'f') {
      const dOral = r.pick([100, 200, 250, 500]);
      const dIv = r.pick([50, 100, 200]);
      const aucIv = r.step(10, 60, 0.5);
      const f = r.step(0.2, 0.95, 0.05);
      const aucOral = f * aucIv * dOral / dIv;
      // the oral area is printed to two decimals; keep only draws where working F back from that value lands on the key
      if (Math.abs((roundTo(aucOral, 2) / dOral) / (aucIv / dIv) - f) > 0.0003) again();
      return num({
        prompt: 'In a crossover study of ' + d10Drug(r) + ', an intravenous dose of ' + dIv + ' mg gave an area under ' +
          'the curve of ' + dose(aucIv, 1) + ' mg·h/L, and an oral dose of ' + dOral + ' mg gave ' + fx(aucOral, 2) +
          ' mg·h/L. What is the absolute bioavailability of the oral dose, to three decimal places?',
        answer: fx(f, 3), tol: '0.0005', unit: '',
        hints: ['Compare the exposure per milligram by each route.',
          'F = (AUC_oral / dose_oral) ÷ (AUC_iv / dose_iv).'],
        why: 'F = (' + fx(aucOral, 2) + '/' + dOral + ') / (' + dose(aucIv, 1) + '/' + dIv + ') = ' +
          fx(aucOral / dOral, 5) + ' / ' + fx(aucIv / dIv, 5) + ' = ' + fx(f, 3) + ', that is ' + fx(100 * f, 1) +
          '% of the dose reaching the circulation. Comparing the areas without dividing by the doses is the usual ' +
          'error and would give ' + fx(aucOral / aucIv, 3) + ' here, which is not a bioavailability at all when the ' +
          'two doses differ.',
        meta: { kind: 'f', dOral: dOral, dIv: dIv, aucIv: aucIv, aucOral: aucOral, f: f },
      });
    }
    const d = r.pick([100, 200, 250, 400, 500]);
    const vd = r.step(20, 90, 1);
    const f = r.step(0.3, 0.95, 0.05);
    const cm = oralCmax(d, vd, ka, k, f);
    const wrong = [oralCmax(d, vd, ka, k, 1), d / vd, cm / f / 2].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(cm, 2)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'An oral dose of ' + d + ' mg of ' + d10Drug(r) + ' has a bioavailability of ' + fx(f, 2) +
        '. The patient\'s volume of distribution is ' + fx(vd, 0) + ' L, the absorption rate constant is ' + dose(ka, 1) +
        ' h⁻¹ and the elimination half-life is ' + dose(t12, 1) +
        ' hours. What is the peak concentration after a single dose, to two decimal places?',
      right: fx(cm, 2) + ' mg/L',
      wrong: [fx(wrong[0], 2) + ' mg/L', fx(wrong[1], 2) + ' mg/L', fx(wrong[2], 2) + ' mg/L'],
      hints: ['Find when the peak occurs first, then put that time into the concentration equation.',
        'C(t) = F·D·k_a / (V_d(k_a − k)) × (e^(−kt) − e^(−k_a t)), evaluated at t_max.'],
      why: 't_max = ln(' + dose(ka, 1) + '/' + fx(k, 4) + ')/(' + dose(ka, 1) + ' − ' + fx(k, 4) + ') = ' +
        fx(oralTmax(ka, k), 2) + ' h, and putting that into the Bateman equation with F = ' + fx(f, 2) + ' gives ' +
        fx(cm, 2) + ' mg/L. Leaving the bioavailability out gives ' + fx(wrong[0], 2) +
        ' mg/L, and treating the oral dose as though it all appeared at once (dose ÷ Vd) gives ' + fx(wrong[1], 2) +
        ' mg/L: both ignore that only part of an oral dose reaches the circulation, and that it arrives gradually while ' +
        'elimination is already under way.',
      meta: { kind: 'cmax', d: d, vd: vd, ka: ka, t12: t12, k: k, f: f, cmax: cm },
    });
  };

  // ---------- week 8: bioequivalence and the Biopharmaceutics Classification System ----------
  G['D10-08'] = function (r) {
    const kind = r.pick(['ratio', 'ci', 'bcs']);
    if (kind === 'ratio') {
      const testAuc = r.step(60, 140, 0.5);
      const refAuc = r.step(60, 140, 0.5);
      const ratio = 100 * testAuc / refAuc;
      if (ratio < 70 || ratio > 140) again();
      return num({
        prompt: 'In a bioequivalence study of a generic ' + d10Drug(r) + ', the test product gave a geometric mean area ' +
          'under the curve of ' + dose(testAuc, 1) + ' mg·h/L and the reference product ' + dose(refAuc, 1) +
          ' mg·h/L. What is the test-to-reference ratio, as a percentage, to one decimal place?',
        answer: fx(ratio, 1), tol: '0.05', unit: '%',
        hints: ['The ratio compares the test with the reference, in that order.',
          '100 × test ÷ reference.'],
        why: '100 × ' + dose(testAuc, 1) + ' / ' + dose(refAuc, 1) + ' = ' + fx(ratio, 1) +
          '%. Bioequivalence is judged not on the point estimate but on the 90% confidence interval of this ratio, ' +
          'which must lie wholly within 80% to 125% for both AUC and peak concentration; a point estimate inside the ' +
          'range with a wide interval does not pass.',
        meta: { kind: 'ratio', testAuc: testAuc, refAuc: refAuc, ratio: ratio },
      });
    }
    if (kind === 'ci') {
      const point = r.step(84, 118, 1);
      const halfWidth = r.step(4, 22, 1);
      const lo = point - halfWidth, hi = point + halfWidth;
      const pass = lo >= 80 && hi <= 125;
      const right = pass ? 'Bioequivalent: the whole interval lies within 80% to 125%'
        : 'Not bioequivalent: part of the interval lies outside 80% to 125%';
      const other = pass ? 'Not bioequivalent: part of the interval lies outside 80% to 125%'
        : 'Bioequivalent: the whole interval lies within 80% to 125%';
      return mc(r, {
        prompt: 'A bioequivalence study of a generic ' + d10Drug(r) + ' gives a test-to-reference ratio for the area ' +
          'under the curve of ' + fx(point, 0) + '%, with a 90% confidence interval of ' + fx(lo, 0) + '% to ' + fx(hi, 0) +
          '%. For this problem, apply the usual acceptance range of 80% to 125% for the confidence interval. What does ' +
          'this result show?',
        right: right,
        wrong: [other,
          'Bioequivalent, because the point estimate is within 80% to 125%',
          'Not bioequivalent, because the point estimate is not exactly 100%'],
        hints: ['The decision rests on the confidence interval, not on the point estimate.',
          'Check whether both ends of the interval, ' + fx(lo, 0) + '% and ' + fx(hi, 0) + '%, lie inside 80% to 125%.'],
        why: 'The interval runs from ' + fx(lo, 0) + '% to ' + fx(hi, 0) + '%, which ' +
          (pass ? 'lies wholly inside the 80% to 125% range, so the products are bioequivalent on this measure.'
            : 'extends outside the 80% to 125% range, so bioequivalence is not shown, even though the point estimate of ' +
            fx(point, 0) + '% is itself inside the range.') +
          ' Judging by the point estimate alone ignores the precision of the study, and requiring the ratio to be 100% ' +
          'would fail every real study: no two batches are ever identical.',
        meta: { kind: 'ci', point: point, lo: lo, hi: hi, pass: pass },
      });
    }
    const classes = [
      ['high solubility and high permeability', 'I', 'dissolution is rarely the limit, so a rapidly dissolving product usually behaves like a solution'],
      ['low solubility and high permeability', 'II', 'dissolution limits absorption, so the formulation and particle size matter a great deal'],
      ['high solubility and low permeability', 'III', 'permeability limits absorption, so the membrane rather than the formulation sets the pace'],
      ['low solubility and low permeability', 'IV', 'both steps limit absorption, and oral delivery is difficult'],
    ];
    const pick = r.pick(classes);
    const wrongs = classes.filter(function (c) { return c[1] !== pick[1]; }).map(function (c) { return 'Class ' + c[1]; });
    return mc(r, {
      prompt: 'Under the Biopharmaceutics Classification System, ' + d10Drug(r) + ' shows ' + pick[0] +
        '. Which class does it fall into?',
      right: 'Class ' + pick[1],
      wrong: wrongs,
      hints: ['The system classifies a drug on two axes: how well it dissolves and how well it crosses the gut wall.',
        'Class I is high on both; class IV is low on both; classes II and III are high on one each.'],
      why: 'A drug with ' + pick[0] + ' is class ' + pick[1] + ': ' + pick[2] +
        '. The classification matters because it predicts when dissolution testing can stand in for a study in people: ' +
        'for a rapidly dissolving class I product a biowaiver may be possible, while a class II product\'s absorption ' +
        'depends on the formulation and usually cannot be waived.',
      meta: { kind: 'bcs', cls: pick[1], description: pick[0] },
    });
  };

  // ---------- week 9: dosage regimen design ----------
  G['D10-09'] = function (r) {
    const kind = r.pick(['dose', 'interval', 'both']);
    const cl = r.step(2, 16, 0.5);
    const t12 = r.step(3, 14, 0.5);
    const k = kFromHalfLife(t12);
    const vd = cl / k;
    if (kind === 'dose') {
      const target = r.step(3, 25, 0.5);
      const tau = r.pick([8, 12, 24]);
      const f = r.pick([1, 0.8, 0.9, 0.75]);
      const d = maintenanceDose(target, cl, tau, 1, f);
      return num({
        prompt: 'A protocol for this problem sets an average steady-state concentration of ' + dose(target, 1) +
          ' mg/L for ' + d10Drug(r) + ', given every ' + tau + ' hours by mouth with a bioavailability of ' + dose(f, 2) +
          '. The patient\'s clearance is ' + dose(cl, 1) + ' L/h. What maintenance dose reaches the target, to the ' +
          'nearest 0.1 mg?',
        answer: fx(d, 1), tol: '0.05', unit: 'mg',
        hints: ['Over one interval, the drug that must be absorbed equals the drug the body clears.',
          'Dose = Css,avg × CL × τ ÷ F.'],
        why: 'Dose = Css,avg × CL × τ / F = ' + dose(target, 1) + ' × ' + dose(cl, 1) + ' × ' + tau + ' / ' + dose(f, 2) +
          ' = ' + fx(d, 1) + ' mg every ' + tau + ' hours. Leaving the bioavailability out would under-dose by a factor ' +
          'of ' + dose(f, 2) + '; dividing by the interval instead of multiplying would give a dose far too small to ' +
          'cover it.',
        meta: { kind: 'dose', target: target, tau: tau, f: f, cl: cl, d: d },
      });
    }
    if (kind === 'interval') {
      const cmax = r.step(10, 40, 1);
      const cmin = r.step(1, cmax * 0.5, 0.5);
      if (!(cmin > 0 && cmin < cmax * 0.6)) again();
      const tinf = r.pick([0.5, 1]);
      const tau = intervalForTargets(k, cmax, cmin, tinf);
      if (tau < 4 || tau > 48) again();
      return num({
        prompt: 'A protocol for this problem sets a peak of ' + fx(cmax, 0) + ' mg/L at the end of a ' + dose(tinf, 1) +
          '-hour infusion of ' + d10Drug(r) + ' and a trough of ' + dose(cmin, 1) +
          ' mg/L at the end of the interval. The patient\'s half-life is ' + dose(t12, 1) +
          ' hours. What dosing interval does that imply, to two decimal places?',
        answer: fx(tau, 2), tol: '0.005', unit: 'h',
        hints: ['Work out how long the concentration takes to fall from the peak to the trough, then add the infusion time.',
          'τ = ln(C_max/C_min) ÷ k + t_inf.'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹. Falling from ' + fx(cmax, 0) + ' to ' +
          dose(cmin, 1) + ' mg/L takes ln(' + fx(cmax, 0) + '/' + dose(cmin, 1) + ')/k = ' + fx(Math.log(cmax / cmin) / k, 2) +
          ' h, and the infusion itself takes ' + dose(tinf, 1) + ' h, so the interval is ' + fx(tau, 2) +
          ' h. In practice this is then rounded to a workable schedule and the dose adjusted to match, because a ward ' +
          'cannot give a drug every ' + fx(tau, 2) + ' hours.',
        meta: { kind: 'interval', cmax: cmax, cmin: cmin, tinf: tinf, t12: t12, k: k, tau: tau },
      });
    }
    const target = r.step(5, 20, 0.5);
    const tau = r.pick([8, 12, 24]);
    const d = maintenanceDose(target, cl, tau);
    const wrong = [d / tau, d * tau, target * vd].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(d, 1)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A protocol for this problem sets an average steady-state concentration of ' + dose(target, 1) +
        ' mg/L for ' + d10Drug(r) + ', given intravenously every ' + tau + ' hours. The patient\'s clearance is ' +
        dose(cl, 1) + ' L/h and the volume of distribution is ' + fx(vd, 1) +
        ' L. What maintenance dose should be given each time, to the nearest 0.1 mg?',
      right: fmtc(d, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['A maintenance dose replaces what the body clears over one interval.',
        'Dose = Css,avg × CL × τ.'],
      why: 'Dose = ' + dose(target, 1) + ' mg/L × ' + dose(cl, 1) + ' L/h × ' + tau + ' h = ' + fmtc(d, 1) +
        ' mg. The volume of distribution is a distractor here: it sets the loading dose (' + fmtc(target * vd, 1) +
        ' mg), not the maintenance dose. Clearance empties the body, so clearance decides what must be replaced.',
      meta: { kind: 'both', target: target, tau: tau, cl: cl, vd: vd, d: d },
    });
  };

  // ---------- week 10: Michaelis-Menten elimination ----------
  G['D10-10'] = function (r) {
    const kind = r.pick(['css', 'rate', 'params']);
    const vmax = r.step(300, 900, 20);
    const km = r.step(2, 12, 0.5);
    if (kind === 'css') {
      const rate = r.step(vmax * 0.3, vmax * 0.85, vmax * 0.05);
      const css = mmCss(rate, vmax, km);
      return num({
        prompt: 'For this problem, ' + d10Drug(r) + ' is eliminated by a saturable process with V_max = ' + fx(vmax, 0) +
          ' mg/day and K_m = ' + dose(km, 1) + ' mg/L in this patient. At a maintenance dose of ' + fx(rate, 0) +
          ' mg/day, what is the steady-state concentration, to two decimal places?',
        answer: fx(css, 2), tol: '0.005', unit: 'mg/L',
        hints: ['At steady state the dosing rate equals the elimination rate, which follows Michaelis-Menten kinetics.',
          'Css = K_m × rate ÷ (V_max − rate).'],
        why: 'Css = K_m R / (V_max − R) = ' + dose(km, 1) + ' × ' + fx(rate, 0) + ' / (' + fx(vmax, 0) + ' − ' +
          fx(rate, 0) + ') = ' + fx(km * rate, 0) + ' / ' + fx(vmax - rate, 0) + ' = ' + fx(css, 2) +
          ' mg/L. The dangerous feature of saturable elimination is in that denominator: as the dose approaches V_max ' +
          'the concentration rises steeply, so a small dose increase can produce a very large rise.',
        meta: { kind: 'css', vmax: vmax, km: km, rate: rate, css: css },
      });
    }
    if (kind === 'rate') {
      const css = r.step(5, 25, 0.5);
      const rate = mmRate(css, vmax, km);
      return tb({
        prompt: 'For this problem, ' + d10Drug(r) + ' is eliminated by a saturable process with V_max = ' + fx(vmax, 0) +
          ' mg/day and K_m = ' + dose(km, 1) + ' mg/L in this patient. Complete the table; give every value to the ' +
          'nearest 0.1.',
        header: ['Quantity', 'Value'],
        rows: [['Dose that gives a steady state of ' + dose(css, 1) + ' mg/L (mg/day)', { v: roundTo(rate, 1), tol: 0.05 }],
          ['Dose that gives twice that concentration (mg/day)', { v: roundTo(mmRate(2 * css, vmax, km), 1), tol: 0.05 }],
          ['Ratio of the second dose to the first', { v: roundTo(mmRate(2 * css, vmax, km) / rate, 1), tol: 0.05 }]],
        hints: ['Turn the steady-state relationship around: R = V_max × Css ÷ (K_m + Css).',
          'Work out both doses, then compare them: with saturable elimination the ratio is not 2.'],
        why: 'R = V_max Css / (K_m + Css), so the first dose is ' + fx(vmax, 0) + ' × ' + dose(css, 1) + ' / (' +
          dose(km, 1) + ' + ' + dose(css, 1) + ') = ' + fx(rate, 1) + ' mg/day, and doubling the concentration needs ' +
          fx(mmRate(2 * css, vmax, km), 1) + ' mg/day, only ' + fx(mmRate(2 * css, vmax, km) / rate, 2) +
          ' times as much. The relationship runs the other way too, and that is the clinical point: a dose increase of ' +
          'a few tens of percent can more than double the concentration, which is why phenytoin doses are changed in ' +
          'small steps with a level after each.',
        meta: { kind: 'rate', vmax: vmax, km: km, css: css, rate: rate },
      });
    }
    const r1v = r.step(200, 500, 20);
    const c1 = mmCss(r1v, vmax, km);
    const r2v = r.step(r1v + 40, Math.min(vmax * 0.9, r1v + 240), 20);
    if (!(r2v > r1v)) again();
    const c2 = mmCss(r2v, vmax, km);
    if (c2 <= c1 || c2 > 60) again();
    const wrong = [vmax * 1.5, (r1v + r2v) / 2, vmax / 2].map(function (v) { return roundTo(v, 0); });
    const vals = [roundTo(vmax, 0)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A patient taking ' + d10Drug(r) + ', which is eliminated by a saturable process, reaches a steady-state ' +
        'concentration of ' + fx(c1, 2) + ' mg/L on ' + fx(r1v, 0) + ' mg/day and ' + fx(c2, 2) + ' mg/L on ' +
        fx(r2v, 0) + ' mg/day. What is V_max, to the nearest whole mg/day?',
      right: fmtc(vmax, 0) + ' mg/day',
      wrong: [fmtc(wrong[0], 0) + ' mg/day', fmtc(wrong[1], 0) + ' mg/day', fmtc(wrong[2], 0) + ' mg/day'],
      hints: ['Two steady states give two equations in V_max and K_m.',
        'Write R = V_max − K_m(R/Css) for each regimen and solve the pair.'],
      why: 'Writing R = V_max − K_m (R/Css) for both regimens and subtracting gives K_m = (R₂ − R₁)/((R₁/Css₁) − (R₂/Css₂)) = ' +
        dose(km, 1) + ' mg/L, and substituting back gives V_max = ' + fmtc(vmax, 0) +
        ' mg/day. Averaging the two doses, which gives ' + fmtc(wrong[1], 0) +
        ' mg/day, treats the relationship as straight-line; the whole point of saturable elimination is that it is not.',
      meta: { kind: 'params', vmax: vmax, km: km, r1: r1v, c1: c1, r2: r2v, c2: c2 },
    });
  };

  // ---------- week 11: two-compartment distribution ----------
  G['D10-11'] = function (r) {
    const kind = r.pick(['phase', 'sampling', 'vol']);
    if (kind === 'phase') {
      const alphaT12 = r.step(0.3, 1.5, 0.1);
      const betaT12 = r.step(4, 30, 0.5);
      if (betaT12 < alphaT12 * 5) again();
      const alpha = kFromHalfLife(alphaT12), beta = kFromHalfLife(betaT12);
      return tb({
        prompt: 'After an intravenous bolus, the plasma concentration of ' + d10Drug(r) +
          ' falls in two phases: a rapid distribution phase with a half-life of ' + dose(alphaT12, 1) +
          ' hours and a slower terminal phase with a half-life of ' + dose(betaT12, 1) +
          ' hours. Complete the table; give every value to four decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Distribution rate constant α (1/h)', { v: roundTo(alpha, 4), tol: 0.00005 }],
          ['Terminal rate constant β (1/h)', { v: roundTo(beta, 4), tol: 0.00005 }],
          ['Hours until the distribution phase is essentially over (four α half-lives)', { v: roundTo(4 * alphaT12, 4), tol: 0.00005 }]],
        hints: ['Each phase has its own rate constant, each from its own half-life.',
          'A rate constant is ln 2 divided by that phase\'s half-life.'],
        why: 'α = ln 2 / ' + dose(alphaT12, 1) + ' = ' + fx(alpha, 4) + ' h⁻¹ and β = ln 2 / ' + dose(betaT12, 1) +
          ' = ' + fx(beta, 4) + ' h⁻¹. Distribution is essentially complete after about four of its half-lives, that is ' +
          fx(4 * alphaT12, 1) + ' hours, and only after that does the terminal slope describe elimination. A level drawn ' +
          'inside the distribution phase reads the fall from redistribution, not from clearance, which is exactly why a ' +
          'peak is drawn after distribution rather than at the end of an infusion.',
        meta: { kind: 'phase', alphaT12: alphaT12, betaT12: betaT12, alpha: alpha, beta: beta },
      });
    }
    if (kind === 'sampling') {
      const alphaT12 = r.step(0.3, 1.2, 0.1);
      const wait = roundTo(4 * alphaT12, 1);
      const tinf = r.pick([0.5, 1]);
      const earliest = roundTo(tinf + wait, 1);
      return num({
        prompt: d10Drug(r) + ' is infused over ' + dose(tinf, 1) + ' hour' + (tinf === 1 ? '' : 's') +
          ' and distributes with a half-life of ' + dose(alphaT12, 1) + ' hours. Taking distribution as complete after ' +
          'four distribution half-lives, how many hours after the start of the infusion is the earliest a level can be ' +
          'drawn that reflects elimination rather than distribution? Give your answer to one decimal place.',
        answer: fx(earliest, 1), tol: '0.05', unit: 'h',
        hints: ['Distribution begins when the drug enters the circulation and takes about four of its own half-lives.',
          'Add the infusion time to four distribution half-lives.'],
        why: 'Four distribution half-lives is 4 × ' + dose(alphaT12, 1) + ' = ' + fx(wait, 1) +
          ' hours after the infusion ends, and the infusion itself lasts ' + dose(tinf, 1) + ' hour' +
          (tinf === 1 ? '' : 's') + ', so the earliest useful time is ' + fx(earliest, 1) +
          ' hours after it started. Drawing earlier reads the distribution phase and overestimates both the peak and ' +
          'the elimination rate; this is the reason protocols specify when a level is drawn, and why a level without a ' +
          'recorded time cannot be used.',
        meta: { kind: 'sampling', alphaT12: alphaT12, tinf: tinf, earliest: earliest },
      });
    }
    const d = r.pick([250, 500, 750, 1000]);
    const cExtrap = r.step(15, 60, 0.5);
    const vc = d / cExtrap;
    const vss = vc * r.pick([1.5, 2, 2.5, 3]);
    const wrong = [vss, d / (cExtrap / 2), vc / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(vc, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'An intravenous bolus of ' + d + ' mg of ' + d10Drug(r) + ' gives a concentration of ' + dose(cExtrap, 1) +
        ' mg/L when the first phase of the curve is extrapolated back to time zero. For this problem the volume of ' +
        'distribution at steady state is ' + fx(vss, 1) +
        ' L. What is the volume of the central compartment, to the nearest 0.1 L?',
      right: fx(vc, 1) + ' L',
      wrong: [fx(wrong[0], 1) + ' L', fx(wrong[1], 1) + ' L', fx(wrong[2], 1) + ' L'],
      hints: ['At the instant of a bolus the drug has not yet left the compartment it was injected into.',
        'The central volume is the dose divided by the concentration extrapolated back to time zero.'],
      why: 'The central volume is dose / C(0) = ' + d + ' / ' + dose(cExtrap, 1) + ' = ' + fx(vc, 1) +
        ' L, the space the drug appears to occupy before it distributes. The steady-state volume, ' + fx(vss, 1) +
        ' L, is larger because it includes the peripheral tissue the drug reaches later. The central volume is what a ' +
        'loading dose fills quickly, so it is the one that decides how high an injection given too fast will drive the ' +
        'concentration.',
      meta: { kind: 'vol', d: d, cExtrap: cExtrap, vc: vc, vss: vss },
    });
  };

  // ---------- week 12: pharmacodynamics ----------
  G['D10-12'] = function (r) {
    const kind = r.pick(['emax', 'ec50', 'linked']);
    const emax = r.step(40, 100, 5);
    const ec50 = r.step(1, 20, 0.5);
    if (kind === 'emax') {
      const c = r.step(0.5, 60, 0.5);
      const e = emax * c / (ec50 + c);
      return num({
        prompt: 'For this problem, the effect of ' + d10Drug(r) + ' follows an E_max model with E_max = ' + fx(emax, 0) +
          ' units and EC₅₀ = ' + dose(ec50, 1) + ' mg/L. What effect does a concentration of ' + dose(c, 1) +
          ' mg/L produce, to two decimal places?',
        answer: fx(e, 2), tol: '0.005', unit: 'units',
        hints: ['The E_max model is a saturating curve, not a straight line.',
          'E = E_max × C ÷ (EC₅₀ + C).'],
        why: 'E = E_max C / (EC₅₀ + C) = ' + fx(emax, 0) + ' × ' + dose(c, 1) + ' / (' + dose(ec50, 1) + ' + ' +
          dose(c, 1) + ') = ' + fx(e, 2) + ' units, which is ' + fx(100 * e / emax, 1) +
          '% of the maximum. The shape matters clinically: below the EC₅₀ a dose increase buys a lot of effect, and ' +
          'well above it the curve flattens, so further increases add adverse effects without adding benefit.',
        meta: { kind: 'emax', emax: emax, ec50: ec50, c: c, e: e },
      });
    }
    if (kind === 'ec50') {
      const c = r.step(2, 40, 0.5);
      const frac = r.step(0.2, 0.85, 0.05);
      const e = emax * frac;
      const ec = c * (emax - e) / e;
      if (ec < 0.2 || ec > 100) again();
      return num({
        prompt: 'For this problem, the effect of ' + d10Drug(r) + ' follows an E_max model with E_max = ' + fx(emax, 0) +
          ' units. A concentration of ' + dose(c, 1) + ' mg/L produces an effect of ' + fx(e, 2) +
          ' units. What is the EC₅₀, to two decimal places?',
        answer: fx(ec, 2), tol: '0.005', unit: 'mg/L',
        hints: ['Rearrange the E_max equation to make EC₅₀ the subject.',
          'EC₅₀ = C(E_max − E) ÷ E.'],
        why: 'From E = E_max C/(EC₅₀ + C), EC₅₀ = C(E_max − E)/E = ' + dose(c, 1) + ' × (' + fx(emax, 0) + ' − ' +
          fx(e, 2) + ') / ' + fx(e, 2) + ' = ' + fx(ec, 2) + ' mg/L. The effect here is ' + fx(100 * frac, 0) +
          '% of maximum, so the concentration must be ' + (frac > 0.5 ? 'above' : 'below') +
          ' the EC₅₀, which it is: that sign check catches most algebra slips in this rearrangement.',
        meta: { kind: 'ec50', emax: emax, c: c, e: e, ec50: ec },
      });
    }
    const t12 = r.step(3, 12, 0.5);
    const k = kFromHalfLife(t12);
    const c0 = r.step(20, 80, 1);
    const hours = r.step(2, 20, 1);
    const ct = c0 * Math.exp(-k * hours);
    const e0 = emax * c0 / (ec50 + c0);
    const et = emax * ct / (ec50 + ct);
    const dropC = 100 * (1 - ct / c0), dropE = 100 * (1 - et / e0);
    if (ct < ec50 * 0.2) again();
    const wrong = [dropC, dropE * 2, dropE / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(dropE, 1)].concat(wrong);
    if (!spread(vals, 0.05) || wrong.some(function (v) { return v <= 0 || v >= 100; })) again();
    return mc(r, {
      prompt: 'For this problem, the effect of ' + d10Drug(r) + ' follows an E_max model with E_max = ' + fx(emax, 0) +
        ' units and EC₅₀ = ' + dose(ec50, 1) + ' mg/L, and the drug has a half-life of ' + dose(t12, 1) +
        ' hours. The concentration falls from ' + fx(c0, 0) + ' mg/L over ' + fx(hours, 0) +
        ' hours. By what percentage does the effect fall over that time, to one decimal place?',
      right: fx(dropE, 1) + '%',
      wrong: [fx(wrong[0], 1) + '%', fx(wrong[1], 1) + '%', fx(wrong[2], 1) + '%'],
      hints: ['Find the concentration at the later time first, then the effect at each concentration.',
        'The effect is not proportional to the concentration, so the two percentages differ.'],
      why: 'After ' + fx(hours, 0) + ' h the concentration is ' + fx(c0, 0) + 'e^(−' + fx(k, 4) + ' × ' + fx(hours, 0) +
        ') = ' + fx(ct, 2) + ' mg/L, a fall of ' + fx(dropC, 1) + '%. The effects are ' + fx(e0, 2) + ' and ' +
        fx(et, 2) + ' units, a fall of only ' + fx(dropE, 1) +
        '%. The effect falls more slowly than the concentration because the curve saturates: at concentrations above ' +
        'the EC₅₀ much of the receptor occupancy is maintained even as drug is cleared, which is why some drugs act ' +
        'longer than their half-life alone would suggest.',
      meta: { kind: 'linked', emax: emax, ec50: ec50, t12: t12, c0: c0, hours: hours, ct: ct, dropC: dropC, dropE: dropE },
    });
  };

  // ===================================================================================================================
  // D13 Clinical pharmacokinetics, therapeutic drug monitoring and pharmacogenomics: a fresh problem for each of the
  // twelve weekly lessons. Every patient is invented. Every target concentration, reference range, equation constant
  // and protocol value is stated in the prompt as the value to use for the problem, never as a current clinical
  // requirement: the learner is told to check the current guideline and the institution's protocol in the lessons.
  // ===================================================================================================================

    // reject a draw whose value sits exactly on a half at the place it is rounded to: JavaScript rounds such a value up
  // and Python rounds it to even, so the two would disagree about the key
  function halfSafe(x, d) {
    const y = Math.abs(x) * Math.pow(10, d);
    if (Math.abs(y - Math.floor(y) - 0.5) < 1e-6) again();
    return x;
  }

  // a patient whose size and kidney function matter
  function d13Patient(r) {
    const female = r.pick([true, false]);
    return { female: female, sex: female ? 'woman' : 'man', her: female ? 'her' : 'his',
      age: r.int(25, 92), cm: r.int(150, 193), kg: r.step(48, 140, 0.5) };
  }

  // ---------- week 1: estimating kidney function ----------
  G['D13-01'] = function (r) {
    const kind = r.pick(['cg', 'egfr', 'weight']);
    const p = d13Patient(r);
    const scr = r.step(0.6, 3.2, 0.05);              // mg/dL, exact at the two decimals the prompt prints
    const ibwKg = ibw(p.cm, p.female);
    if (ibwKg < 40) again();
    if (kind === 'cg') {
      // the rule the prompt states: use ideal body weight, or the actual weight when it is lower
      const useKg = Math.min(ibwKg, p.kg);
      const cc = crcl(p.age, useKg, scr, p.female);
      if (cc < 8 || cc > 160) again();
      halfSafe(cc, 1);
      return num({
        prompt: 'A ' + p.age + '-year-old ' + p.sex + ' is ' + p.cm + ' cm tall, weighs ' + fx(p.kg, 1) +
          ' kg, and has a serum creatinine of ' + fx(scr, 2) + ' mg/dL. For this problem, estimate creatinine ' +
          'clearance with the Cockcroft-Gault equation, using ideal body weight from the Devine equation (' +
          (p.female ? '45.5' : '50') + ' kg plus 2.3 kg for every inch over 5 feet, with 1 inch = 2.54 cm) unless the ' +
          'actual weight is lower, in which case use the actual weight. What is the estimated creatinine clearance, ' +
          'to one decimal place?',
        answer: fx(cc, 1), tol: '0.05', unit: 'mL/min',
        hints: ['Work out ideal body weight first, then decide which weight the rule sends you to.',
          'CrCl = (140 − age) × weight ÷ (72 × SCr), multiplied by 0.85 for a woman.'],
        why: 'Height ' + p.cm + ' cm is ' + fx(p.cm / 2.54, 1) + ' inches, so ideal body weight is ' +
          (p.female ? '45.5' : '50') + ' + 2.3 × ' + fx(p.cm / 2.54 - 60, 1) + ' = ' + fx(ibwKg, 1) + ' kg. The actual ' +
          'weight is ' + fx(p.kg, 1) + ' kg, so the rule sends you to ' + fx(useKg, 1) + ' kg. CrCl = (140 − ' + p.age +
          ') × ' + fx(useKg, 1) + ' / (72 × ' + fx(scr, 2) + ')' + (p.female ? ' × 0.85' : '') + ' = ' + fx(cc, 1) +
          ' mL/min. Cockcroft-Gault gives a clearance in mL/min for one person, which is what weight-based drug dosing ' +
          'needs; it is not the same quantity as an eGFR normalized to 1.73 m² of body surface area.',
        meta: { kind: 'cg', age: p.age, cm: p.cm, kg: p.kg, scr: scr, female: p.female, useKg: useKg, crcl: cc },
      });
    }
    if (kind === 'egfr') {
      const e = egfr(scr, p.age, p.female);
      if (e < 10 || e > 130) again();
      halfSafe(e, 1);
      // each wrong choice is one recognisable slip, not a random number
      const kappaOther = p.female ? 0.9 : 0.7, alphaOther = p.female ? -0.302 : -0.241;
      const rrOther = scr / kappaOther;
      const swapped = 142 * Math.pow(Math.min(rrOther, 1), alphaOther) * Math.pow(Math.max(rrOther, 1), -1.2) *
        Math.pow(0.9938, p.age) * (p.female ? 1.012 : 1);
      const wrong = [e * 1.159, swapped, e / (p.female ? 1.012 : 0.9)].map(function (v) { return roundTo(v, 1); });
      const vals = [roundTo(e, 1)].concat(wrong);
      if (!spread(vals, 0.04)) again();
      return mc(r, {
        prompt: 'A ' + p.age + '-year-old ' + p.sex + ' has a serum creatinine of ' + fx(scr, 2) + ' mg/dL. Using the ' +
          '2021 CKD-EPI creatinine equation, eGFR = 142 × min(SCr/κ, 1)^α × max(SCr/κ, 1)^−1.200 × 0.9938^age × 1.012 ' +
          'if female, where κ is ' + (p.female ? '0.7 and α is −0.241 for a woman' : '0.9 and α is −0.302 for a man') +
          ', what is the estimated glomerular filtration rate, to one decimal place?',
        right: fx(e, 1) + ' mL/min/1.73 m²',
        wrong: [fx(wrong[0], 1) + ' mL/min/1.73 m²', fx(wrong[1], 1) + ' mL/min/1.73 m²', fx(wrong[2], 1) + ' mL/min/1.73 m²'],
        hints: ['Work out SCr/κ first, then decide which of the two power terms is doing the work.',
          'When SCr/κ is above 1 the min term is 1, and when it is below 1 the max term is 1.'],
        why: 'SCr/κ = ' + fx(scr, 2) + ' / ' + (p.female ? '0.7' : '0.9') + ' = ' + fx(scr / (p.female ? 0.7 : 0.9), 3) +
          ', so eGFR = 142 × ' + fx(Math.pow(Math.min(scr / (p.female ? 0.7 : 0.9), 1), p.female ? -0.241 : -0.302), 4) +
          ' × ' + fx(Math.pow(Math.max(scr / (p.female ? 0.7 : 0.9), 1), -1.2), 4) + ' × ' + fx(Math.pow(0.9938, p.age), 4) +
          (p.female ? ' × 1.012' : '') + ' = ' + fx(e, 1) + ' mL/min/1.73 m². ' + fx(wrong[0], 1) +
          ' is what the older equation gave with its race coefficient, which the 2021 equation removed. An eGFR is ' +
          'normalized to body surface area, so it is the number for staging kidney disease, while drug dosing that was ' +
          'studied against Cockcroft-Gault needs a clearance in mL/min for this person.',
        meta: { kind: 'egfr', age: p.age, scr: scr, female: p.female, egfr: e },
      });
    }
    // which weight to use: the three body sizes a dosing decision rests on
    if (!(p.kg > ibwKg * 1.25)) again();
    const adj = adjbw(ibwKg, p.kg, 0.4);
    const b = bmi(p.kg, p.cm);
    halfSafe(ibwKg, 1); halfSafe(adj, 1); halfSafe(b, 1);
    return tb({
      prompt: 'A ' + p.age + '-year-old ' + p.sex + ' is ' + p.cm + ' cm tall and weighs ' + fx(p.kg, 1) +
        ' kg. For this problem use the Devine equation for ideal body weight (' + (p.female ? '45.5' : '50') +
        ' kg plus 2.3 kg for every inch over 5 feet, with 1 inch = 2.54 cm) and an adjustment factor of 0.4 for ' +
        'adjusted body weight. Complete the table; give every value to one decimal place.',
      header: ['Quantity', 'Value'],
      rows: [['Ideal body weight (kg)', { v: roundTo(ibwKg, 1), tol: 0.05 }],
        ['Adjusted body weight (kg)', { v: roundTo(adj, 1), tol: 0.05 }],
        ['Body mass index (kg/m²)', { v: roundTo(b, 1), tol: 0.05 }]],
      hints: ['Convert the height to inches before the ideal weight, and to metres before the index.',
        'Adjusted body weight = ideal + 0.4 × (actual − ideal).'],
      why: 'Height ' + p.cm + ' cm is ' + fx(p.cm / 2.54, 1) + ' inches, ' + fx(p.cm / 2.54 - 60, 1) +
        ' over 5 feet, so ideal body weight is ' + fx(ibwKg, 1) + ' kg. Adjusted body weight is ' + fx(ibwKg, 1) +
        ' + 0.4 × (' + fx(p.kg, 1) + ' − ' + fx(ibwKg, 1) + ') = ' + fx(adj, 1) + ' kg, and the body mass index is ' +
        fx(p.kg, 1) + ' / ' + fx(p.cm / 100, 2) + '² = ' + fx(b, 1) + ' kg/m². Each weight answers a different ' +
        'question: a drug that stays in lean tissue is dosed on the ideal weight, one that distributes partly into fat ' +
        'on the adjusted weight, and the index describes the body rather than dosing it.',
      meta: { kind: 'weight', cm: p.cm, kg: p.kg, female: p.female, ibw: ibwKg, adj: adj, bmi: b },
    });
  };

  // ---------- week 2: dosing in kidney disease and dialysis ----------
  G['D13-02'] = function (r) {
    const kind = r.pick(['adjust', 'interval', 'supplement']);
    const fe = r.step(0.5, 0.95, 0.05);              // fraction of the dose excreted unchanged, exact at two decimals
    const crclNorm = r.pick([100, 120]);
    const crclNow = r.step(10, 70, 1);
    const kf = 1 - fe * (1 - crclNow / crclNorm);    // the dose fraction for this clearance
    if (kf < 0.15 || kf > 0.9) again();
    if (kind === 'adjust') {
      const pctOf = 100 * kf;
      halfSafe(pctOf, 1);
      return num({
        prompt: 'For this problem, ' + fx(100 * fe, 0) + '% of a dose of an antimicrobial is excreted unchanged by the ' +
          'kidney, and its dose is adjusted by the fraction method with a normal creatinine clearance of ' + crclNorm +
          ' mL/min. A patient\u2019s creatinine clearance is ' + crclNow + ' mL/min. What percentage of the normal dose ' +
          'should the patient receive? Give your answer to one decimal place.',
        answer: fx(pctOf, 1), tol: '0.05', unit: '%',
        hints: ['Only the part of the dose cleared by the kidney is affected; the rest is unchanged.',
          'The dose fraction is 1 − fe × (1 − CrCl/normal CrCl).'],
        why: 'The kidney handles ' + fx(fe, 2) + ' of the dose, and this patient has ' + fx(crclNow / crclNorm, 3) +
          ' of normal clearance, so the dose fraction is 1 − ' + fx(fe, 2) + ' × (1 − ' + fx(crclNow / crclNorm, 3) +
          ') = ' + fx(kf, 3) + ', that is ' + fx(pctOf, 1) + '% of the normal dose. Notice what happens as fe falls: a ' +
          'drug cleared mostly by the liver needs little adjustment however poor the kidney function is, which is why ' +
          'the first question about a renally dosed drug is how much of it leaves unchanged in the urine.',
        meta: { kind: 'adjust', fe: fe, crclNorm: crclNorm, crclNow: crclNow, kf: kf, pct: pctOf },
      });
    }
    if (kind === 'interval') {
      const tauNorm = r.pick([6, 8, 12, 24]);
      const tauNew = tauNorm / kf;
      if (tauNew > 96) again();
      halfSafe(tauNew, 1);
      return num({
        prompt: 'For this problem, ' + fx(100 * fe, 0) + '% of a dose of an antimicrobial is excreted unchanged by the ' +
          'kidney, its usual interval is every ' + tauNorm + ' hours, and its dose is adjusted by the fraction method ' +
          'with a normal creatinine clearance of ' + crclNorm + ' mL/min. A patient\u2019s creatinine clearance is ' +
          crclNow + ' mL/min. Keeping the usual dose and lengthening the interval instead, what interval does the ' +
          'fraction method give? Give your answer in hours, to one decimal place.',
        answer: fx(tauNew, 1), tol: '0.05', unit: 'hours',
        hints: ['Work out the dose fraction first.',
          'Keeping the amount per dose and dividing the interval by that fraction holds the same average concentration.'],
        why: 'The dose fraction is 1 − ' + fx(fe, 2) + ' × (1 − ' + crclNow + '/' + crclNorm + ') = ' + fx(kf, 3) +
          '. Lengthening the interval instead of cutting the dose gives ' + tauNorm + ' / ' + fx(kf, 3) + ' = ' +
          fx(tauNew, 1) + ' hours, which in practice is rounded to a workable interval such as ' +
          [12, 24, 36, 48, 72].reduce(function (best, v) {
            return Math.abs(v - tauNew) < Math.abs(best - tauNew) ? v : best; }, 12) +
          ' hours. The two routes are not interchangeable: a longer interval at the full dose keeps the peak and ' +
          'deepens the trough, which suits a concentration-dependent antimicrobial, while a smaller dose at the usual ' +
          'interval keeps the trough up, which suits a drug that must stay above a concentration.',
        meta: { kind: 'interval', fe: fe, crclNorm: crclNorm, crclNow: crclNow, kf: kf, tauNorm: tauNorm, tauNew: tauNew },
      });
    }
    // a supplemental dose after haemodialysis
    const kgD = r.step(55, 95, 0.5);
    const vdPerKg = r.pick([0.2, 0.25, 0.3, 0.7]);
    const vd = vdPerKg * kgD;
    const pre = r.step(12, 30, 0.5);
    const removed = r.step(0.25, 0.6, 0.05);
    const post = pre * (1 - removed);
    const target = r.step(Math.min(pre, 20), 30, 0.5);
    if (!(target > post + 2)) again();
    const supp = vd * (target - post);
    halfSafe(supp, 1);
    const wrong = [vd * target, vd * (pre - post), supp / (1 - removed)].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(supp, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient weighing ' + fx(kgD, 1) + ' kg is on haemodialysis. For this problem take the volume of ' +
        'distribution of the drug as ' + fx(vdPerKg, 2) + ' L/kg and the target concentration after the session as ' +
        fx(target, 1) + ' mg/L. The concentration before the session was ' + fx(pre, 1) + ' mg/L, and the session ' +
        'removes ' + fx(100 * removed, 0) + '% of the drug in the body. What supplemental dose should be given after ' +
        'the session, to the nearest 0.1 mg?',
      right: fmtc(supp, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['Work out the concentration the session leaves behind before you work out what has to be replaced.',
        'A supplemental dose is Vd × (target − measured).'],
      why: 'The volume of distribution is ' + fx(vdPerKg, 2) + ' × ' + fx(kgD, 1) + ' = ' + fx(vd, 1) +
        ' L. The session leaves ' + fx(pre, 1) + ' × (1 − ' + fx(removed, 2) + ') = ' + fx(post, 2) +
        ' mg/L, so the gap to the target is ' + fx(target, 1) + ' − ' + fx(post, 2) + ' = ' + fx(target - post, 2) +
        ' mg/L, and the supplemental dose is ' + fx(vd, 1) + ' × ' + fx(target - post, 2) + ' = ' + fmtc(supp, 1) +
        ' mg. ' + fmtc(wrong[0], 1) + ' is the full loading dose, which would be given to a patient starting from ' +
        'nothing, not to one who still has drug on board. Timing matters as much as the arithmetic: a dose given ' +
        'before the session is partly dialysed away.',
      meta: { kind: 'supplement', kg: kgD, vdPerKg: vdPerKg, vd: vd, pre: pre, removed: removed, post: post,
        target: target, supp: supp },
    });
  };

  // ---------- week 3: liver disease, obesity, children and older adults ----------
  G['D13-03'] = function (r) {
    const kind = r.pick(['adjbw', 'child', 'hepatic']);
    if (kind === 'adjbw') {
      const female = r.pick([true, false]);
      const cm = r.int(152, 190);
      const ibwKg = ibw(cm, female);
      if (ibwKg < 42) again();
      const kg = r.step(Math.ceil(ibwKg * 1.4 * 2) / 2, Math.ceil(ibwKg * 2.2 * 2) / 2, 0.5);
      const mgPerKg = r.pick([4, 4.5, 5, 5.5, 6, 7]);
      const adj = adjbw(ibwKg, kg, 0.4);
      const d = mgPerKg * adj;
      halfSafe(d, 1);
      return num({
        prompt: 'A ' + (female ? 'woman' : 'man') + ' who is ' + cm + ' cm tall weighs ' + fx(kg, 1) + ' kg. For this ' +
          'problem the drug is dosed at ' + fx(mgPerKg, 1) + ' mg/kg of adjusted body weight, with ideal body weight ' +
          'from the Devine equation (' + (female ? '45.5' : '50') + ' kg plus 2.3 kg for every inch over 5 feet, with ' +
          '1 inch = 2.54 cm) and an adjustment factor of 0.4. What dose should be given, to the nearest 0.1 mg?',
        answer: fx(d, 1), tol: '0.05', unit: 'mg',
        hints: ['Ideal body weight first, then adjusted body weight, then the dose.',
          'Adjusted body weight = ideal + 0.4 × (actual − ideal).'],
        why: 'Ideal body weight is ' + (female ? '45.5' : '50') + ' + 2.3 × ' + fx(cm / 2.54 - 60, 1) + ' = ' +
          fx(ibwKg, 1) + ' kg, so adjusted body weight is ' + fx(ibwKg, 1) + ' + 0.4 × (' + fx(kg, 1) + ' − ' +
          fx(ibwKg, 1) + ') = ' + fx(adj, 1) + ' kg and the dose is ' + fx(mgPerKg, 1) + ' × ' + fx(adj, 1) + ' = ' +
          fx(d, 1) + ' mg. Dosing on the full weight would have given ' + fx(mgPerKg * kg, 1) +
          ' mg. The factor 0.4 is a statement about the drug, not about the patient: it says how much of the extra ' +
          'tissue the drug distributes into, so a drug that stays in water takes a lower factor and a lipophilic one ' +
          'takes a higher one.',
        meta: { kind: 'adjbw', cm: cm, kg: kg, female: female, ibw: ibwKg, adj: adj, mgPerKg: mgPerKg, d: d },
      });
    }
    if (kind === 'child') {
      const kg = r.step(6, 38, 0.5);
      const perKgDay = r.pick([20, 25, 30, 40, 45, 50]);
      const times = r.pick([2, 3, 4]);
      const conc = r.pick([25, 40, 50, 100, 125, 250]);   // mg per 5 mL, as a suspension is labelled
      const perDay = perKgDay * kg;
      const each = perDay / times;
      const ml = each / (conc / 5);
      halfSafe(perDay, 1); halfSafe(each, 1); halfSafe(ml, 1);
      if (ml < 1 || ml > 30) again();
      return tb({
        prompt: 'A child weighing ' + fx(kg, 1) + ' kg is prescribed an oral antibiotic at ' + perKgDay +
          ' mg/kg/day, divided into ' + times + ' doses a day. The suspension on the shelf is labelled ' + conc +
          ' mg per 5 mL. Complete the table; give every value to one decimal place.',
        header: ['Quantity', 'Value'],
        rows: [['Total dose each day (mg)', { v: roundTo(perDay, 1), tol: 0.05 }],
          ['Amount in each dose (mg)', { v: roundTo(each, 1), tol: 0.05 }],
          ['Volume of suspension in each dose (mL)', { v: roundTo(ml, 1), tol: 0.05 }]],
        hints: ['A mg/kg/day order is for the whole day: work out the day first, then divide it.',
          'Turn the label into mg per mL before the volume.'],
        why: 'The day\u2019s dose is ' + perKgDay + ' × ' + fx(kg, 1) + ' = ' + fx(perDay, 1) + ' mg, so each of the ' +
          times + ' doses is ' + fx(perDay, 1) + ' / ' + times + ' = ' + fx(each, 1) + ' mg. The suspension holds ' +
          conc + ' / 5 = ' + fx(conc / 5, 1) + ' mg/mL, so each dose is ' + fx(each, 1) + ' / ' + fx(conc / 5, 1) +
          ' = ' + fx(ml, 1) + ' mL. Giving the whole day\u2019s amount at each administration is the error this layout ' +
          'is designed to prevent, and it is one of the commonest in paediatric dispensing. A volume this size is also ' +
          'worth a sanity check against the child\u2019s age and the oral syringes the pharmacy stocks.',
        meta: { kind: 'child', kg: kg, perKgDay: perKgDay, times: times, conc: conc, perDay: perDay, each: each, ml: ml },
      });
    }
    // Child-Pugh points to a stated dose reduction
    const rows = [['bilirubin', r.int(1, 3)], ['albumin', r.int(1, 3)], ['prothrombin time', r.int(1, 3)],
      ['ascites', r.int(1, 3)], ['encephalopathy', r.int(1, 3)]];
    let points = 0;
    rows.forEach(function (x) { points += x[1]; });
    const cls = points <= 6 ? 'A' : points <= 9 ? 'B' : 'C';
    const cut = { A: 0, B: 0.5, C: 0.75 }[cls];
    const normal = r.pick([100, 150, 200, 250, 300, 400, 500]);
    const newDose = normal * (1 - cut);
    const wrong = [normal * (cls === 'A' ? 0.5 : cls === 'B' ? 0.75 : 0.5), normal * cut, normal * (1 - cut / 2)]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(newDose, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, score liver disease with five items, each worth 1, 2 or 3 points, and read the class ' +
        'from the total: 5 to 6 points is class A, 7 to 9 is class B, and 10 to 15 is class C. The protocol for the ' +
        'drug says: no change in class A, half the usual dose in class B, and a quarter of the usual dose in class C. ' +
        'A patient scores ' + rows.map(function (x) { return x[1] + ' for ' + x[0]; }).join(', ') +
        '. The usual dose is ' + normal + ' mg. What dose does the protocol give, to the nearest 0.1 mg?',
      right: fmtc(newDose, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['Add the five scores before you look at the class.',
        'Then read the protocol: it states what fraction of the usual dose each class receives.'],
      why: 'The five items add to ' + points + ' points, which is class ' + cls + ', so the protocol gives ' +
        (cls === 'A' ? 'the usual dose' : cls === 'B' ? 'half the usual dose' : 'a quarter of the usual dose') + ': ' +
        fmtc(newDose, 1) + ' mg. A score like this is a blunt instrument: it says nothing about which enzyme is ' +
        'impaired, and a drug cleared by one pathway may be affected far more or far less than the score suggests. ' +
        'The product\u2019s own labelling and a monitoring plan carry more weight than the arithmetic.',
      meta: { kind: 'hepatic', rows: rows, points: points, cls: cls, cut: cut, normal: normal, newDose: newDose },
    });
  };

  // ---------- week 4: sampling and interpreting drug levels ----------
  G['D13-04'] = function (r) {
    const kind = r.pick(['steady', 'early', 'predict']);
    const t12 = r.step(2, 14, 0.5);
    const k = kFromHalfLife(t12);
    const tau = r.pick([6, 8, 12, 24]);
    if (kind === 'steady') {
      const first = r.step(1, 8, 0.1);              // the trough after the first dose, printed to one decimal
      const af = accumulation(k, tau);
      const css = first * af;
      if (css > 60) again();
      halfSafe(css, 2);
      return num({
        prompt: 'A drug with a half-life of ' + fx(t12, 1) + ' hours is given every ' + tau +
          ' hours. The concentration measured just before the second dose is ' + fx(first, 1) +
          ' mg/L. Assuming first-order elimination and no change in dose, what trough does this predict at steady ' +
          'state? Give your answer to two decimal places.',
        answer: fx(css, 2), tol: '0.005', unit: 'mg/L',
        hints: ['A trough before the second dose is the trough after one dose, with nothing accumulated yet.',
          'Multiply it by the accumulation factor 1 ÷ (1 − e^(−kτ)).'],
        why: 'k = ln 2 / ' + fx(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so the accumulation factor is 1 / (1 − e^(−' +
          fx(k, 4) + ' × ' + tau + ')) = ' + fx(af, 3) + ' and the steady-state trough is ' + fx(first, 1) + ' × ' +
          fx(af, 3) + ' = ' + fx(css, 2) + ' mg/L. This is why a level drawn on the first day can be reassuring and ' +
          'still be followed by an unsafe one: the first trough is the accumulation factor smaller than the trough the ' +
          'patient is heading for.',
        meta: { kind: 'steady', t12: t12, tau: tau, k: k, first: first, af: af, css: css },
      });
    }
    if (kind === 'early') {
      const measured = r.step(1, 20, 0.1);
      const early = r.pick([0.25, 0.5, 0.75, 1, 1.5, 2]);  // hours before the dose was due
      const trueTrough = measured * Math.exp(-k * early);
      halfSafe(trueTrough, 2);
      return num({
        prompt: 'A trough was ordered for immediately before a dose of a drug whose half-life is ' + fx(t12, 1) +
          ' hours, but the sample was drawn ' + fx(early, 2) + ' hours early. The result is ' + fx(measured, 1) +
          ' mg/L. Assuming first-order elimination over that gap, what would the trough have been at the scheduled ' +
          'time? Give your answer to two decimal places.',
        answer: fx(trueTrough, 2), tol: '0.005', unit: 'mg/L',
        hints: ['A sample drawn early is drawn while the concentration is still falling, so it is higher than the trough.',
          'Carry it forward over the gap: C = C_measured × e^(−k × gap).'],
        why: 'k = ln 2 / ' + fx(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, so over ' + dose(early, 2) +
          ' hours the concentration falls by a factor of e^(−' + fx(k, 4) + ' × ' + dose(early, 2) + ') = ' +
          fx(Math.exp(-k * early), 4) + ', giving ' + fx(measured, 1) + ' × ' + fx(Math.exp(-k * early), 4) + ' = ' +
          fx(trueTrough, 2) + ' mg/L. Correcting a mistimed level is better than reporting it as drawn, but it rests ' +
          'on knowing the real draw time: the first thing to establish about any level that does not fit the patient ' +
          'is when the blood was actually taken and when the last dose actually went in.',
        meta: { kind: 'early', t12: t12, k: k, measured: measured, early: early, trough: trueTrough },
      });
    }
    // predicting the trough at the end of the interval from a measured peak
    const tinf = r.pick([0.5, 1]);
    const peak = r.step(4, 40, 0.5);
    const trough = peak * Math.exp(-k * (tau - tinf));
    if (trough < 0.3) again();
    halfSafe(trough, 2);
    const wrong = [peak * Math.exp(-k * tau), peak * Math.exp(-k * (tau + tinf)), peak / 2]
      .map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(trough, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A drug with a half-life of ' + fx(t12, 1) + ' hours is given as a ' + fx(tinf, 1) +
        '-hour infusion every ' + tau + ' hours. A level drawn at the end of an infusion at steady state is ' +
        fx(peak, 1) + ' mg/L. What trough does this predict just before the next dose, to two decimal places?',
      right: fx(trough, 2) + ' mg/L',
      wrong: [fx(wrong[0], 2) + ' mg/L', fx(wrong[1], 2) + ' mg/L', fx(wrong[2], 2) + ' mg/L'],
      hints: ['Count the hours the concentration actually falls for: the interval less the infusion time.',
        'C_trough = C_peak × e^(−k × (τ − t_inf)).'],
      why: 'k = ln 2 / ' + fx(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹, and the fall runs for ' + tau + ' − ' + fx(tinf, 1) +
        ' = ' + fx(tau - tinf, 1) + ' hours, so the trough is ' + fx(peak, 1) + ' × e^(−' + fx(k, 4) + ' × ' +
        fx(tau - tinf, 1) + ') = ' + fx(trough, 2) + ' mg/L. ' + fx(wrong[0], 2) +
        ' comes from letting it fall for the whole interval, which forgets that the peak is measured at the end of the ' +
        'infusion and not at the moment the dose started.',
      meta: { kind: 'predict', t12: t12, k: k, tau: tau, tinf: tinf, peak: peak, trough: trough },
    });
  };

  // ---------- week 5: aminoglycosides, extended-interval and conventional dosing ----------
  G['D13-05'] = function (r) {
    const kind = r.pick(['dosewt', 'predict', 'convert']);
    const female = r.pick([true, false]);
    const cm = r.int(152, 190);
    const ibwKg = ibw(cm, female);
    if (ibwKg < 42) again();
    if (kind === 'dosewt') {
      const heavy = r.pick([true, false]);
      const kg = heavy ? r.step(Math.ceil(ibwKg * 1.4 * 2) / 2, Math.ceil(ibwKg * 2 * 2) / 2, 0.5)
        : r.step(Math.ceil(ibwKg * 0.85 * 2) / 2, Math.floor(ibwKg * 1.2 * 2) / 2, 0.5);
      const useKg = kg > ibwKg * 1.25 ? adjbw(ibwKg, kg, 0.4) : Math.min(kg, ibwKg);
      const mgPerKg = r.pick([5, 5.5, 6, 6.5, 7]);
      const d = mgPerKg * useKg;
      halfSafe(d, 1);
      return num({
        prompt: 'A ' + (female ? 'woman' : 'man') + ' who is ' + cm + ' cm tall weighs ' + fx(kg, 1) +
          ' kg and is to start extended-interval gentamicin at ' + fx(mgPerKg, 1) + ' mg/kg. For this problem the ' +
          'protocol says to dose on ideal body weight from the Devine equation (' + (female ? '45.5' : '50') +
          ' kg plus 2.3 kg for every inch over 5 feet, with 1 inch = 2.54 cm), or on the actual weight when it is ' +
          'lower, except that when the actual weight is more than 1.25 times the ideal weight the dosing weight is ' +
          'ideal + 0.4 × (actual − ideal). What dose should be given, to the nearest 0.1 mg?',
        answer: fx(d, 1), tol: '0.05', unit: 'mg',
        hints: ['Work out the ideal weight, then compare the actual weight with 1.25 times it.',
          'Only then choose the weight the protocol sends you to, and multiply.'],
        why: 'Ideal body weight is ' + (female ? '45.5' : '50') + ' + 2.3 × ' + fx(cm / 2.54 - 60, 1) + ' = ' +
          fx(ibwKg, 1) + ' kg, and 1.25 times that is ' + fx(ibwKg * 1.25, 1) + ' kg. The actual weight of ' +
          fx(kg, 1) + ' kg is ' + (kg > ibwKg * 1.25 ? 'above' : 'not above') + ' that, so the dosing weight is ' +
          (kg > ibwKg * 1.25 ? fx(ibwKg, 1) + ' + 0.4 × (' + fx(kg, 1) + ' − ' + fx(ibwKg, 1) + ') = ' + fx(useKg, 1)
            : fx(useKg, 1)) + ' kg and the dose is ' + fx(mgPerKg, 1) + ' × ' + fx(useKg, 1) + ' = ' + fx(d, 1) +
          ' mg. Aminoglycosides distribute into body water rather than fat, which is why the full weight overdoses a ' +
          'heavier patient; the practical dose is then rounded to a convenient amount and confirmed with a level.',
        meta: { kind: 'dosewt', cm: cm, kg: kg, female: female, ibw: ibwKg, useKg: useKg, mgPerKg: mgPerKg, d: d },
      });
    }
    if (kind === 'predict') {
      const kg = r.step(52, 96, 0.5);
      const vdPerKg = r.pick([0.25, 0.3]);
      const vd = vdPerKg * kg;
      const t12 = r.step(2, 8, 0.5);
      const k = kFromHalfLife(t12);
      const tau = r.pick([8, 12, 24, 36]);
      const tinf = r.pick([0.5, 1]);
      const d = r.pick([80, 100, 120, 160, 200, 240, 320, 400, 480]);
      const ss = ssInfusion(d, vd, k, tau, tinf);
      if (ss[0] > 40 || ss[1] < 0.05 || ss[1] > 12) again();
      const auc = auc24FromLevels(ss[0], ss[1], k, tinf, tau);
      halfSafe(ss[0], 2); halfSafe(ss[1], 2); halfSafe(auc, 2);
      return tb({
        prompt: 'A patient weighing ' + fx(kg, 1) + ' kg is given ' + d + ' mg of gentamicin as a ' + fx(tinf, 1) +
          '-hour infusion every ' + tau + ' hours. For this problem take the volume of distribution as ' +
          fx(vdPerKg, 2) + ' L/kg and the half-life as ' + fx(t12, 1) +
          ' hours. Complete the table for steady state; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Peak at the end of the infusion (mg/L)', { v: roundTo(ss[0], 2), tol: 0.005 }],
          ['Trough at the end of the interval (mg/L)', { v: roundTo(ss[1], 2), tol: 0.005 }],
          ['Area under the curve over 24 hours (mg·h/L)', { v: roundTo(auc, 2), tol: Math.max(0.005, auc * 0.002) }]],
        hints: ['Build the peak from the infusion rate, the volume and the two exponential terms, then carry it down.',
          'The area over one interval is the infusion trapezoid plus (peak − trough)/k; scale it to 24 hours.'],
        why: 'The volume of distribution is ' + fx(vdPerKg, 2) + ' × ' + fx(kg, 1) + ' = ' + fx(vd, 1) +
          ' L and k = ln 2 / ' + fx(t12, 1) + ' = ' + fx(k, 4) + ' h⁻¹. The steady-state peak is (' + d + '/' +
          fx(tinf, 1) + ') / (' + fx(k, 4) + ' × ' + fx(vd, 1) + ') × (1 − e^(−k t_inf)) / (1 − e^(−kτ)) = ' +
          fx(ss[0], 2) + ' mg/L, and it falls over ' + fx(tau - tinf, 1) + ' hours to ' + fx(ss[1], 2) +
          ' mg/L. The area over one interval is ' + fx(tinf * (ss[0] + ss[1]) / 2, 2) + ' + (' + fx(ss[0], 2) + ' − ' +
          fx(ss[1], 2) + ')/' + fx(k, 4) + ' = ' + fx(tinf * (ss[1] + ss[0]) / 2 + (ss[0] - ss[1]) / k, 2) +
          ' mg·h/L, which over 24 hours is ' + fx(auc, 2) + ' mg·h/L. Extended-interval dosing aims at a high peak and ' +
          'a trough low enough to let the kidney and the inner ear recover, so a predicted trough is as much a safety ' +
          'check as the peak is an efficacy one.',
        meta: { kind: 'predict', kg: kg, vdPerKg: vdPerKg, vd: vd, t12: t12, k: k, tau: tau, tinf: tinf, d: d,
          cmax: ss[0], cmin: ss[1], auc: auc },
      });
    }
    // conventional three-times-daily dosing from a daily amount
    const kg = r.step(52, 96, 0.5);
    const perKgDay = r.pick([4.5, 5, 5.5, 6, 7]);
    const perDay = perKgDay * kg;
    const times = 3;
    const each = perDay / times;
    // the volume is printed to one decimal, so it is rounded there before the peak is worked out from it
    const vd = roundTo(r.pick([0.25, 0.3]) * kg, 1);
    const peak = each / vd;
    halfSafe(each, 1); halfSafe(peak, 2);
    // each wrong choice is one recognisable slip; none may repeat another, or every draw would be rejected
    const wrong = [perDay / vd, each / kg, each / (vd * times)].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(peak, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient weighing ' + fx(kg, 1) + ' kg is prescribed gentamicin ' + fx(perKgDay, 1) +
        ' mg/kg/day in three equal doses. For this problem take the volume of distribution as ' + fx(vd, 1) +
        ' L and ignore the drug remaining from earlier doses. What peak concentration does one dose give immediately ' +
        'after it is in, to two decimal places?',
      right: fx(peak, 2) + ' mg/L',
      wrong: [fx(wrong[0], 2) + ' mg/L', fx(wrong[1], 2) + ' mg/L', fx(wrong[2], 2) + ' mg/L'],
      hints: ['A mg/kg/day order is for the whole day: find the amount in one dose first.',
        'Then C = dose ÷ Vd.'],
      why: 'The day\u2019s dose is ' + fx(perKgDay, 1) + ' × ' + fx(kg, 1) + ' = ' + fx(perDay, 1) +
        ' mg, so each of the three doses is ' + fx(each, 1) + ' mg and the peak it gives is ' + fx(each, 1) + ' / ' +
        fx(vd, 1) + ' = ' + fx(peak, 2) + ' mg/L. ' + fx(wrong[0], 2) +
        ' is what the whole day\u2019s dose would give at once, which is the arithmetic behind extended-interval ' +
        'dosing: the same daily amount in one dose gives a peak about three times as high and a trough far lower, ' +
        'which is the trade the two schedules make.',
      meta: { kind: 'convert', kg: kg, perKgDay: perKgDay, perDay: perDay, each: each, vd: vd, peak: peak },
    });
  };

  // ---------- week 6: individualizing aminoglycosides from levels ----------
  G['D13-06'] = function (r) {
    const kind = r.pick(['sz', 'newdose', 'newtau']);
    const tinf = r.pick([0.5, 1]);
    const tau = r.pick([8, 12, 24]);
    // the two kinds that are given the parameters draw them at the precision their prompts print, so that the
    // learner's k and Vd are the key's k and Vd; only the Sawchuk-Zaske kind works them out from levels
    const pk = kind === 'sz' ? null
      : { k: roundTo(r.step(0.03, 0.35, 0.0005), 4), vd: roundTo(r.step(10, 60, 0.25), 2) };
    if (kind === 'sz') {
      // two levels around a dose, both drawn at the precision the prompt prints them
      const d = r.pick([80, 100, 120, 140, 160, 180, 200]);
      const t1 = tinf + r.pick([0.5, 1]);
      const t2 = r.pick([tau - 1, tau - 0.5]);
      const c1 = r.step(3, 12, 0.1);
      const c2 = r.step(0.4, 2.5, 0.1);
      if (!(c2 < c1 * 0.6) || !(t2 > t1 + 2)) again();
      const sz = levelsToParameters(c1, t1, c2, t2, d, tinf, tau);
      if (sz.tHalf < 1 || sz.tHalf > 14 || sz.vd < 8 || sz.vd > 60) again();
      const pk = sz;
      halfSafe(pk.tHalf, 2); halfSafe(pk.vd, 2); halfSafe(pk.cl, 2);
      return tb({
        prompt: 'A patient on gentamicin ' + d + ' mg as a ' + fx(tinf, 1) + '-hour infusion every ' + tau +
          ' hours has two levels drawn at steady state: ' + fx(c1, 1) + ' mg/L at ' + fx(t1, 1) + ' hours and ' +
          fx(c2, 1) + ' mg/L at ' + fx(t2, 1) + ' hours, both measured from the start of the infusion. Complete the ' +
          'table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Half-life (hours)', { v: roundTo(pk.tHalf, 2), tol: 0.005 }],
          ['Volume of distribution (L)', { v: roundTo(pk.vd, 2), tol: Math.max(0.005, pk.vd * 0.002) }],
          ['Clearance (L/h)', { v: roundTo(pk.cl, 2), tol: Math.max(0.005, pk.cl * 0.002) }]],
        hints: ['The two levels give the rate constant first: k = ln(C₁/C₂) ÷ (t₂ − t₁).',
          'Extrapolate back to the end of the infusion for the peak, forward for the trough, then use the infusion ' +
            'equation to get the volume.'],
        why: 'k = ln(' + fx(c1, 1) + '/' + fx(c2, 1) + ') / (' + fx(t2, 1) + ' − ' + fx(t1, 1) + ') = ' +
          fx(pk.k, 4) + ' h⁻¹, a half-life of ' + fx(pk.tHalf, 2) + ' hours. Extrapolating back to the end of the ' +
          'infusion gives a peak of ' + fx(pk.cmax, 2) + ' mg/L and forward to the end of the interval a trough of ' +
          fx(pk.cmin, 2) + ' mg/L. Putting those into the steady-state infusion equation gives Vd = ' + fx(pk.vd, 2) +
          ' L, and clearance is k Vd = ' + fx(pk.k, 4) + ' × ' + fx(pk.vd, 2) + ' = ' + fx(pk.cl, 2) +
          ' L/h. These are this patient\u2019s own parameters rather than the population\u2019s, which is the whole ' +
          'point of drawing two levels: the next dose can be built from them.',
        meta: { kind: 'sz', d: d, tinf: tinf, tau: tau, t1: t1, t2: t2, c1: c1, c2: c2,
          k: pk.k, tHalf: pk.tHalf, vd: pk.vd, cl: pk.cl, cmax: pk.cmax, cmin: pk.cmin },
      });
    }
    if (kind === 'newdose') {
      const targetPeak = r.step(6, 20, 0.5);
      const newTau = r.pick([8, 12, 24, 36]);
      const nd = doseForPeak(targetPeak, pk.k, pk.vd, tinf, newTau);
      if (nd > 900) again();
      halfSafe(nd, 1);
      return num({
        prompt: 'From two levels, a patient on gentamicin has an elimination rate constant of ' + fx(pk.k, 4) +
          ' h⁻¹ and a volume of distribution of ' + fx(pk.vd, 2) + ' L. The team wants a steady-state peak of ' +
          fx(targetPeak, 1) + ' mg/L at the end of a ' + fx(tinf, 1) + '-hour infusion given every ' + newTau +
          ' hours. What dose does that need? Give your answer to the nearest 0.1 mg.',
        answer: fx(nd, 1), tol: '0.05', unit: 'mg',
        hints: ['Rearrange the steady-state infusion equation for the dose.',
          'Dose = C_peak × k × Vd × t_inf × (1 − e^(−kτ)) ÷ (1 − e^(−k t_inf)).'],
        why: 'Dose = ' + fx(targetPeak, 1) + ' × ' + fx(pk.k, 4) + ' × ' + fx(pk.vd, 2) + ' × ' + fx(tinf, 1) +
          ' × (1 − e^(−' + fx(pk.k, 4) + ' × ' + newTau + ')) / (1 − e^(−' + fx(pk.k, 4) + ' × ' + fx(tinf, 1) +
          ')) = ' + fx(nd, 1) + ' mg, which would be rounded to a convenient amount and then confirmed with a level. ' +
          'Because the dose is built from this patient\u2019s own k and Vd, it carries their kidney function and body ' +
          'water with it, which a weight-based dose does only on average.',
        meta: { kind: 'newdose', k: pk.k, vd: pk.vd, tinf: tinf, tau: newTau, target: targetPeak, d: nd },
      });
    }
    // the interval that lets the concentration fall from one target to another
    const cmaxT = r.step(8, 24, 0.5);
    const cminT = r.step(0.5, 2.5, 0.1);
    if (!(cminT < cmaxT * 0.3)) again();
    const newTau = intervalForTargets(pk.k, cmaxT, cminT, tinf);
    if (newTau > 72) again();
    halfSafe(newTau, 2);
    const wrong = [Math.log(cmaxT / cminT) / pk.k, newTau - 2 * tinf, Math.log(cmaxT / cminT) / pk.k + 2 * tinf]
      .map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(newTau, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient on gentamicin has an elimination rate constant of ' + fx(pk.k, 4) +
        ' h⁻¹ from two measured levels. The team wants a peak of ' + fx(cmaxT, 1) +
        ' mg/L at the end of a ' + fx(tinf, 1) + '-hour infusion and a trough of ' + fx(cminT, 1) +
        ' mg/L just before the next dose. What dosing interval does that need, to two decimal places?',
      right: fx(newTau, 2) + ' hours',
      wrong: [fx(wrong[0], 2) + ' hours', fx(wrong[1], 2) + ' hours', fx(wrong[2], 2) + ' hours'],
      hints: ['Work out how long the fall from the peak to the trough takes.',
        'Then remember the infusion itself is part of the interval: τ = ln(C_peak/C_trough)/k + t_inf.'],
      why: 'The fall from ' + fx(cmaxT, 1) + ' to ' + fx(cminT, 1) + ' mg/L takes ln(' + fx(cmaxT, 1) + '/' +
        fx(cminT, 1) + ') / ' + fx(pk.k, 4) + ' = ' + fx(Math.log(cmaxT / cminT) / pk.k, 2) +
        ' hours, and the infusion adds ' + fx(tinf, 1) + ' hours, giving ' + fx(newTau, 2) +
        ' hours, which in practice becomes the nearest workable interval. ' + fx(wrong[0], 2) +
        ' leaves the infusion time out, which shortens every interval it is used on and lifts the trough.',
      meta: { kind: 'newtau', k: pk.k, tinf: tinf, cmaxT: cmaxT, cminT: cminT, tau: newTau },
    });
  };

  // ---------- week 7: vancomycin, AUC-guided dosing ----------
  G['D13-07'] = function (r) {
    const kind = r.pick(['cl', 'auc', 'dose']);
    const crclNow = r.step(30, 140, 1);
    const factor = r.pick([0.65, 0.7, 0.75, 0.8]);
    // mL/min to L/h, rounded to the two decimals every prompt below prints, so the stated clearance is the one used
    const clLh = roundTo(factor * crclNow * 60 / 1000, 2);
    if (kind === 'cl') {
      halfSafe(clLh, 2);
      return num({
        prompt: 'For this problem, estimate vancomycin clearance as ' + fx(factor, 2) +
          ' times creatinine clearance. A patient\u2019s creatinine clearance is ' + crclNow +
          ' mL/min. What is the estimated vancomycin clearance in litres per hour, to two decimal places?',
        answer: fx(clLh, 2), tol: '0.005', unit: 'L/h',
        hints: ['Scale the creatinine clearance by the stated factor first, and keep the units in mL/min.',
          'Then convert: 1 mL/min is 60 mL/h, which is 0.06 L/h.'],
        why: 'Vancomycin clearance is ' + fx(factor, 2) + ' × ' + crclNow + ' = ' + fx(factor * crclNow, 2) +
          ' mL/min, and × 60 / 1000 gives ' + fx(clLh, 2) + ' L/h. Nearly all of a vancomycin dose leaves unchanged in ' +
          'the urine, which is why its clearance tracks the kidney so closely and why a changing creatinine matters more ' +
          'for this drug than for one the liver clears.',
        meta: { kind: 'cl', crcl: crclNow, factor: factor, cl: clLh },
      });
    }
    if (kind === 'auc') {
      const perDose = r.pick([500, 750, 1000, 1250, 1500, 1750, 2000]);
      const tau = r.pick([8, 12, 24]);
      const daily = perDose * 24 / tau;
      const auc = daily / clLh;
      if (auc < 150 || auc > 1200) again();
      halfSafe(auc, 1);
      return num({
        prompt: 'A patient whose vancomycin clearance is estimated as ' + fx(clLh, 2) + ' L/h is given ' + perDose +
          ' mg every ' + tau + ' hours. What area under the curve over 24 hours does that predict at steady state? ' +
          'Give your answer to one decimal place.',
        answer: fx(auc, 1), tol: '0.05', unit: 'mg·h/L',
        hints: ['Find the amount given in 24 hours first.',
          'At steady state the 24-hour area is the daily dose divided by clearance.'],
        why: 'The daily dose is ' + perDose + ' × 24/' + tau + ' = ' + fmtc(daily, 0) + ' mg, so the 24-hour area is ' +
          fmtc(daily, 0) + ' / ' + fx(clLh, 2) + ' = ' + fx(auc, 1) + ' mg·h/L. The area depends on the total given in ' +
          'a day and on clearance, and not on how the day is divided: ' + perDose + ' mg every ' + tau +
          ' hours and ' + fmtc(daily / 2, 0) + ' mg every 12 hours give the same area, with different peaks and troughs.',
        meta: { kind: 'auc', cl: clLh, perDose: perDose, tau: tau, daily: daily, auc: auc },
      });
    }
    // the dose for a target area
    const targetAuc = r.step(400, 600, 25);
    const tau = r.pick([8, 12, 24]);
    const daily = targetAuc * clLh;
    const perDose = daily * tau / 24;
    if (perDose < 250 || perDose > 2500) again();
    halfSafe(perDose, 1);
    const wrong = [targetAuc * clLh, perDose * 24 / tau / 2, targetAuc * clLh * tau / 12]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(perDose, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient whose vancomycin clearance is estimated as ' + fx(clLh, 2) +
        ' L/h is to be dosed to a 24-hour area under the curve of ' + targetAuc + ' mg·h/L, given every ' + tau +
        ' hours. What amount in each dose does that need, to the nearest 0.1 mg?',
      right: fmtc(perDose, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['The target area and the clearance give the amount for a whole day.',
        'Then divide the day among its doses: each dose is the daily amount × τ ÷ 24.'],
      why: 'The daily dose is ' + targetAuc + ' × ' + fx(clLh, 2) + ' = ' + fmtc(daily, 1) + ' mg, so each dose ' +
        'given every ' + tau + ' hours is ' + fmtc(daily, 1) + ' × ' + tau + '/24 = ' + fmtc(perDose, 1) +
        ' mg, which would be rounded to a practical amount such as ' +
        [250, 500, 750, 1000, 1250, 1500, 1750, 2000].reduce(function (best, v) {
          return Math.abs(v - perDose) < Math.abs(best - perDose) ? v : best; }, 1000) + ' mg. ' +
        fmtc(wrong[0], 1) + ' is the amount for the whole day, which given every ' + tau + ' hours would deliver ' +
        fx(24 / tau, 1) + ' times the intended area.',
      meta: { kind: 'dose', cl: clLh, targetAuc: targetAuc, tau: tau, daily: daily, perDose: perDose },
    });
  };

  // ---------- week 8: vancomycin levels, Bayesian methods and toxicity ----------
  G['D13-08'] = function (r) {
    const kind = r.pick(['area', 'newtrough', 'ratio']);
    const tinf = r.pick([1, 1.5, 2]);
    const tau = r.pick([8, 12, 24]);
    const peak = r.step(18, 40, 0.5);
    const trough = r.step(5, 18, 0.5);
    if (!(trough < peak * 0.75)) again();
    const k = Math.log(peak / trough) / (tau - tinf);
    if (k < 0.02 || k > 0.3) again();
    if (kind === 'area') {
      const during = tinf * (peak + trough) / 2;
      const after = (peak - trough) / k;
      const auc24 = (during + after) * 24 / tau;
      if (auc24 < 200 || auc24 > 1000) again();
      halfSafe(during, 2); halfSafe(after, 2); halfSafe(auc24, 2);
      return tb({
        prompt: 'A patient on vancomycin, given as a ' + fx(tinf, 1) + '-hour infusion every ' + tau +
          ' hours, has a steady-state peak of ' + fx(peak, 1) + ' mg/L at the end of an infusion and a trough of ' +
          fx(trough, 1) + ' mg/L just before the next dose. Taking the rise during the infusion as a straight line, ' +
          'complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Area during the infusion (mg·h/L)', { v: roundTo(during, 2), tol: 0.005 }],
          ['Area from the end of the infusion to the trough (mg·h/L)', { v: roundTo(after, 2), tol: Math.max(0.005, after * 0.002) }],
          ['Area over 24 hours (mg·h/L)', { v: roundTo(auc24, 2), tol: Math.max(0.005, auc24 * 0.002) }]],
        hints: ['The infusion part is a trapezoid: the average of the two concentrations times the infusion time.',
          'The falling part is (peak − trough) ÷ k, with k from the two levels; then scale one interval to 24 hours.'],
        why: 'k = ln(' + fx(peak, 1) + '/' + fx(trough, 1) + ') / (' + tau + ' − ' + fx(tinf, 1) + ') = ' + fx(k, 4) +
          ' h⁻¹. The infusion trapezoid is ' + fx(tinf, 1) + ' × (' + fx(peak, 1) + ' + ' + fx(trough, 1) + ')/2 = ' +
          fx(during, 2) + ' mg·h/L, and the falling part is (' + fx(peak, 1) + ' − ' + fx(trough, 1) + ')/' + fx(k, 4) +
          ' = ' + fx(after, 2) + ' mg·h/L. One interval therefore holds ' + fx(during + after, 2) +
          ' mg·h/L, and 24 hours holds ' + fx(during + after, 2) + ' × 24/' + tau + ' = ' + fx(auc24, 2) +
          ' mg·h/L. Two levels give the area directly; a Bayesian program does the same job from one level by bringing ' +
          'the population\u2019s parameters to bear, which is why it needs fewer samples and why it must be told the ' +
          'real dose and sample times.',
        meta: { kind: 'area', tinf: tinf, tau: tau, peak: peak, trough: trough, k: k,
          during: during, after: after, auc24: auc24 },
      });
    }
    if (kind === 'newtrough') {
      const oldDose = r.pick([750, 1000, 1250, 1500]);
      const newDose = r.pick([500, 750, 1000, 1250, 1500, 1750]);
      if (newDose === oldDose) again();
      const nt = trough * newDose / oldDose;
      halfSafe(nt, 2);
      return num({
        prompt: 'A patient on vancomycin ' + oldDose + ' mg every ' + tau + ' hours has a steady-state trough of ' +
          fx(trough, 1) + ' mg/L. The dose is changed to ' + newDose + ' mg every ' + tau +
          ' hours, with no change in clearance or in the interval. What trough does that predict at the new steady ' +
          'state? Give your answer to two decimal places.',
        answer: fx(nt, 2), tol: '0.005', unit: 'mg/L',
        hints: ['Nothing about the patient has changed, so the kinetics are still first order and linear.',
          'Concentrations then scale with the dose: multiply by the ratio of the new dose to the old.'],
        why: 'The dose ratio is ' + newDose + '/' + oldDose + ' = ' + fx(newDose / oldDose, 3) + ', so the trough ' +
          'becomes ' + fx(trough, 1) + ' × ' + fx(newDose / oldDose, 3) + ' = ' + fx(nt, 2) +
          ' mg/L. This proportionality holds only while elimination stays first order and the interval is unchanged: ' +
          'change the interval as well and the peak and trough move differently, because the interval decides how far ' +
          'the concentration falls between doses while the dose decides how high it starts.',
        meta: { kind: 'newtrough', tau: tau, trough: trough, oldDose: oldDose, newDose: newDose, newTrough: nt },
      });
    }
    // the area to MIC ratio
    const auc24 = r.step(300, 700, 10);
    const mic = r.pick([0.5, 1, 2]);
    const ratio = auc24 / mic;
    halfSafe(ratio, 1);
    const wrong = [auc24 * mic, ratio / 24, auc24 / (mic * 2)].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(ratio, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient on vancomycin has an area under the curve over 24 hours of ' + fx(auc24, 0) +
        ' mg·h/L, and the organism\u2019s minimum inhibitory concentration is reported as ' + fx(mic, 1) +
        ' mg/L. What is the ratio of the area to the minimum inhibitory concentration, to one decimal place?',
      right: fmtc(ratio, 1),
      wrong: [fmtc(wrong[0], 1), fmtc(wrong[1], 1), fmtc(wrong[2], 1)],
      hints: ['The ratio is the area divided by the concentration that stops the organism growing.',
        'The units cancel, so the answer has none.'],
      why: fx(auc24, 0) + ' / ' + fx(mic, 1) + ' = ' + fmtc(ratio, 1) +
        '. The ratio matters because the same area is adequate against a susceptible organism and inadequate against a ' +
        'less susceptible one: doubling the reported minimum inhibitory concentration halves the ratio without the ' +
        'patient or the dose changing at all. A reported value also carries method-to-method variation, which is one ' +
        'reason protocols are written around an area rather than around a ratio alone.',
      meta: { kind: 'ratio', auc24: auc24, mic: mic, ratio: ratio },
    });
  };

  // ---------- week 9: phenytoin and other antiseizure drugs ----------
  G['D13-09'] = function (r) {
    const kind = r.pick(['albumin', 'mmdose', 'uremic']);
    if (kind === 'albumin') {
      const measured = r.step(4, 18, 0.1);
      const alb = r.step(1.8, 3.4, 0.1);
      const corrected = measured / (0.2 * alb + 0.1);
      halfSafe(corrected, 2);
      return num({
        prompt: 'A patient taking phenytoin has a total concentration of ' + fx(measured, 1) +
          ' mg/L and a serum albumin of ' + fx(alb, 1) + ' g/dL, with normal kidney function. For this problem ' +
          'correct the concentration with C_corrected = C_measured ÷ (0.2 × albumin + 0.1). What is the corrected ' +
          'concentration? Give your answer to two decimal places.',
        answer: fx(corrected, 2), tol: '0.005', unit: 'mg/L',
        hints: ['Work out the bracket first: 0.2 × albumin + 0.1.',
          'Then divide the measured concentration by it.'],
        why: '0.2 × ' + fx(alb, 1) + ' + 0.1 = ' + fx(0.2 * alb + 0.1, 3) + ', so the corrected concentration is ' +
          fx(measured, 1) + ' / ' + fx(0.2 * alb + 0.1, 3) + ' = ' + fx(corrected, 2) +
          ' mg/L. A low albumin leaves less protein to bind phenytoin, so a larger share of the total is free and ' +
          'active: the measured total understates what the patient is exposed to. The correction is an estimate, and ' +
          'where the decision is close a free phenytoin concentration answers the question directly.',
        meta: { kind: 'albumin', measured: measured, alb: alb, corrected: corrected },
      });
    }
    if (kind === 'mmdose') {
      const vmax = r.step(400, 900, 20);
      const km = r.step(2, 12, 0.5);
      const target = r.step(8, 20, 0.5);
      const rate = mmRate(target, vmax, km);
      if (rate > vmax * 0.95) again();
      halfSafe(rate, 1);
      return num({
        prompt: 'For this problem, a patient\u2019s phenytoin kinetics are described by V_max = ' + fx(vmax, 0) +
          ' mg/day and K_m = ' + fx(km, 1) + ' mg/L. What daily dose gives a steady-state total concentration of ' +
          fx(target, 1) + ' mg/L? Give your answer to the nearest 0.1 mg/day.',
        answer: fx(rate, 1), tol: '0.05', unit: 'mg/day',
        hints: ['At steady state what goes in equals what is metabolised.',
          'Rate = V_max × Css ÷ (K_m + Css).'],
        why: 'Rate = ' + fx(vmax, 0) + ' × ' + fx(target, 1) + ' / (' + fx(km, 1) + ' + ' + fx(target, 1) + ') = ' +
          fmtc(rate, 1) + ' mg/day, which would be given as a practical daily amount from the capsule strengths ' +
          'available. The relationship is not a straight line: raising the target from ' + fx(target, 1) + ' to ' +
          fx(target + 5, 1) + ' mg/L needs ' + fmtc(mmRate(target + 5, vmax, km) - rate, 1) +
          ' mg/day more, and because the dose is near V_max a further small increase can lift the concentration a long ' +
          'way. This is why phenytoin is changed in small steps with a level after each.',
        meta: { kind: 'mmdose', vmax: vmax, km: km, target: target, rate: rate },
      });
    }
    // the correction when kidney function is poor
    const measured = r.step(4, 18, 0.1);
    const alb = r.step(1.8, 3.4, 0.1);
    const uremic = measured / (0.1 * alb + 0.1);
    const normalCorr = measured / (0.2 * alb + 0.1);
    halfSafe(uremic, 2);
    const wrong = [normalCorr, measured / (0.1 * alb), measured * (0.1 * alb + 0.1)]
      .map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(uremic, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient taking phenytoin has a total concentration of ' + fx(measured, 1) +
        ' mg/L, a serum albumin of ' + fx(alb, 1) + ' g/dL and a creatinine clearance below 10 mL/min. For this ' +
        'problem use C_corrected = C_measured ÷ (0.1 × albumin + 0.1) when creatinine clearance is below 10 mL/min, ' +
        'and ÷ (0.2 × albumin + 0.1) otherwise. What is the corrected concentration, to two decimal places?',
      right: fx(uremic, 2) + ' mg/L',
      wrong: [fx(wrong[0], 2) + ' mg/L', fx(wrong[1], 2) + ' mg/L', fx(wrong[2], 2) + ' mg/L'],
      hints: ['Read the condition before you choose the coefficient.',
        'Poor kidney function changes the binding further, so the coefficient is halved.'],
      why: 'This patient\u2019s clearance is below 10 mL/min, so the coefficient is 0.1: 0.1 × ' + fx(alb, 1) +
        ' + 0.1 = ' + fx(0.1 * alb + 0.1, 3) + ' and the corrected concentration is ' + fx(measured, 1) + ' / ' +
        fx(0.1 * alb + 0.1, 3) + ' = ' + fx(uremic, 2) + ' mg/L. Using the ordinary coefficient would have given ' +
        fx(normalCorr, 2) + ' mg/L, an underestimate: in kidney failure, retained substances displace phenytoin from ' +
        'albumin as well, so the same total concentration carries still more free drug.',
      meta: { kind: 'uremic', measured: measured, alb: alb, uremic: uremic, normal: normalCorr },
    });
  };

  // ---------- week 10: digoxin, lithium and the immunosuppressants ----------
  G['D13-10'] = function (r) {
    const kind = r.pick(['digvd', 'digdose', 'lithium']);
    if (kind === 'digvd') {
      const kg = r.step(45, 110, 0.5);
      const cc = r.step(15, 110, 1);
      const vd = 3.8 * kg + 3.1 * cc;
      halfSafe(vd, 1);
      return num({
        prompt: 'For this problem, estimate the volume of distribution of digoxin as Vd = 3.8 × weight in kg + 3.1 × ' +
          'creatinine clearance in mL/min, in litres. A patient weighs ' + fx(kg, 1) +
          ' kg and has a creatinine clearance of ' + cc + ' mL/min. What is the estimated volume of distribution, ' +
          'to one decimal place?',
        answer: fx(vd, 1), tol: '0.05', unit: 'L',
        hints: ['Put the weight through the first term and the clearance through the second, then add them.',
          'Both terms are in litres, so no conversion is needed.'],
        why: '3.8 × ' + fx(kg, 1) + ' = ' + fx(3.8 * kg, 1) + ' L and 3.1 × ' + cc + ' = ' + fx(3.1 * cc, 1) +
          ' L, which add to ' + fx(vd, 1) + ' L. A volume of several hundred litres is far larger than the body, and ' +
          'that is the point: digoxin sits in cardiac and skeletal muscle rather than in plasma, so a level drawn ' +
          'before distribution is complete reads high and says nothing useful. The clearance term is in the equation ' +
          'because poor kidney function reduces tissue binding as well as elimination.',
        meta: { kind: 'digvd', kg: kg, crcl: cc, vd: vd },
      });
    }
    if (kind === 'digdose') {
      const vd = r.step(200, 640, 5);
      const target = r.step(0.6, 1.2, 0.1);          // mcg/L, printed to one decimal
      const f = r.pick([1, 0.7, 0.8]);
      const ld = target * vd / f;
      halfSafe(ld, 1);
      const wrong = [target * vd, target * vd * f, ld / 1000].map(function (v) { return roundTo(v, 1); });
      const vals = [roundTo(ld, 1)].concat(wrong);
      if (!spread(vals, 0.05)) again();
      return mc(r, {
        prompt: 'A patient has an estimated digoxin volume of distribution of ' + fx(vd, 0) +
          ' L. For this problem the target concentration is ' + fx(target, 1) +
          ' mcg/L and the bioavailability of the formulation being used is ' + fx(f, 2) +
          '. What total loading dose does that need, to the nearest 0.1 microgram?',
        right: fmtc(ld, 1) + ' micrograms',
        wrong: [fmtc(wrong[0], 1) + ' micrograms', fmtc(wrong[1], 1) + ' micrograms', fmtc(wrong[2], 1) + ' micrograms'],
        hints: ['A loading dose fills the volume of distribution to the target concentration.',
          'Then divide by bioavailability, because only that fraction of what is given arrives.'],
        why: 'Target × Vd = ' + fx(target, 1) + ' × ' + fx(vd, 0) + ' = ' + fmtc(target * vd, 1) +
          ' micrograms must reach the circulation, and since only ' + fx(f, 2) + ' of what is given arrives, the dose ' +
          'is ' + fmtc(target * vd, 1) + ' / ' + fx(f, 2) + ' = ' + fmtc(ld, 1) +
          ' micrograms. Dividing by bioavailability makes the dose larger, and multiplying by it, which gives ' +
          fmtc(wrong[1], 1) + ' micrograms, is the slip to watch for. In practice a load like this is given in ' +
          'divided doses hours apart, with the patient reassessed between them.',
        meta: { kind: 'digdose', vd: vd, target: target, f: f, ld: ld },
      });
    }
    // lithium at steady state
    const cl = r.step(0.8, 2.4, 0.05);               // L/h, printed to two decimals
    const perDose = r.pick([300, 600, 900, 1200]);
    const tau = r.pick([12, 24]);
    const mw = 36.9;                                  // lithium carbonate: mmol of lithium per 36.9 mg
    const mmolPerDose = perDose / mw;
    const css = mmolPerDose * 24 / tau / (cl * 24);
    if (css < 0.3 || css > 1.6) again();
    halfSafe(css, 2);
    return num({
      prompt: 'For this problem, take ' + fx(mw, 1) + ' mg of lithium carbonate as supplying 1 mmol of lithium, and a ' +
        'patient\u2019s lithium clearance as ' + fx(cl, 2) + ' L/h. The patient takes ' + perDose +
        ' mg of lithium carbonate every ' + tau + ' hours. What average steady-state concentration does that predict? ' +
        'Give your answer in mmol/L, to two decimal places.',
      answer: fx(css, 2), tol: '0.005', unit: 'mmol/L',
      hints: ['Turn the dose into millimoles of lithium first, then into millimoles a day.',
        'The average concentration is the amount given per hour divided by clearance.'],
      why: 'Each dose supplies ' + perDose + ' / ' + fx(mw, 1) + ' = ' + fx(mmolPerDose, 2) +
        ' mmol of lithium, so the day supplies ' + fx(mmolPerDose * 24 / tau, 2) + ' mmol. Dividing by the clearance ' +
        'over a day, ' + fx(cl, 2) + ' × 24 = ' + fx(cl * 24, 1) + ' L, gives ' + fx(css, 2) +
        ' mmol/L. Lithium is reported in millimoles per litre, cleared almost entirely by the kidney, and handled like ' +
        'sodium, so dehydration, a low-salt diet, a thiazide or a non-steroidal anti-inflammatory can raise the ' +
        'concentration without the dose changing at all.',
      meta: { kind: 'lithium', cl: cl, perDose: perDose, tau: tau, mmolPerDose: mmolPerDose, css: css },
    });
  };

  // ---------- week 11: pharmacogenomics, genotypes and phenotypes ----------
  G['D13-11'] = function (r) {
    const kind = r.pick(['score', 'hardy', 'carriers']);
    const ALLELES = [['*1', 1], ['*2', 1], ['*9', 0.5], ['*10', 0.25], ['*17', 1.5], ['*41', 0.5],
      ['*3', 0], ['*4', 0], ['*5', 0], ['*6', 0]];
    if (kind === 'score') {
      const a = r.pick(ALLELES), b = r.pick(ALLELES);
      const score = a[1] + b[1];
      const phen = score === 0 ? 'poor metaboliser' : score <= 1 ? 'intermediate metaboliser'
        : score <= 2.25 ? 'normal metaboliser' : 'ultrarapid metaboliser';
      const wrongScores = [score + 0.5, score === 0 ? 1 : Math.max(0, score - 0.5), a[1] * b[1] === 0 ? score + 1 : score * 2]
        .map(function (v) { return roundTo(v, 2); });
      const vals = [roundTo(score, 2)].concat(wrongScores);
      if (!spread(vals, 0.05)) again();
      const label = function (s) {
        const p = s === 0 ? 'poor metaboliser' : s <= 1 ? 'intermediate metaboliser'
          : s <= 2.25 ? 'normal metaboliser' : 'ultrarapid metaboliser';
        return 'activity score ' + fx(s, 2) + ', ' + p;
      };
      return mc(r, {
        prompt: 'For this problem, score each copy of a gene by its allele: ' +
          ALLELES.map(function (x) { return x[0] + ' = ' + fx(x[1], 2); }).join(', ') +
          '. Add the two copies to get the activity score, and read the phenotype from it: 0 is a poor metaboliser, ' +
          'more than 0 up to 1.00 is an intermediate metaboliser, more than 1.00 up to 2.25 is a normal metaboliser, ' +
          'and above 2.25 is an ultrarapid metaboliser. A patient carries ' + a[0] + '/' + b[0] +
          '. What is the activity score and the phenotype it gives?',
        right: label(score),
        wrong: [label(wrongScores[0]), label(wrongScores[1]), label(wrongScores[2])],
        hints: ['Look up each allele separately; the two copies are scored independently.',
          'Add the two values, then read the band the total falls in.'],
        why: a[0] + ' scores ' + fx(a[1], 2) + ' and ' + b[0] + ' scores ' + fx(b[1], 2) + ', so the activity score is ' +
          fx(score, 2) + ', a ' + phen + '. An activity score is a translation, not a measurement: it turns a genotype ' +
          'into a predicted phenotype so that a dosing recommendation can be written for it, and it says nothing about ' +
          'the interacting drugs, the organ function or the adherence that also decide what the patient is exposed to. ' +
          'A strong inhibitor can make a normal metaboliser behave like a poor one.',
        meta: { kind: 'score', a: a[0], b: b[0], score: score, phenotype: phen },
      });
    }
    if (kind === 'hardy') {
      const q = r.step(0.05, 0.45, 0.01);            // the variant allele frequency, exact at two decimals
      const p = 1 - q;
      const hom = p * p, het = 2 * p * q, varHom = q * q;
      halfSafe(hom, 4); halfSafe(het, 4); halfSafe(varHom, 4);
      return tb({
        prompt: 'In a population the variant allele of a gene has a frequency of ' + fx(q, 2) +
          '. Assuming Hardy-Weinberg equilibrium, complete the table of expected genotype frequencies; give every ' +
          'value to four decimal places.',
        header: ['Genotype', 'Expected frequency'],
        rows: [['Two reference alleles', { v: roundTo(hom, 4), tol: 0.00005 }],
          ['One of each', { v: roundTo(het, 4), tol: 0.00005 }],
          ['Two variant alleles', { v: roundTo(varHom, 4), tol: 0.00005 }]],
        hints: ['The reference allele frequency is 1 minus the variant frequency.',
          'The three genotype frequencies are p², 2pq and q², and they add to 1.'],
        why: 'p = 1 − ' + fx(q, 2) + ' = ' + fx(p, 2) + ', so p² = ' + fx(hom, 4) + ', 2pq = ' + fx(het, 4) +
          ' and q² = ' + fx(varHom, 4) + '; they add to ' + fx(hom + het + varHom, 4) +
          '. Notice how much of the variant sits in heterozygotes: at this frequency, ' + fx(100 * het, 1) +
          '% of people carry one copy and only ' + fx(100 * varHom, 1) +
          '% carry two. That is why testing for the homozygous genotype alone misses most carriers, and why allele ' +
          'frequencies differ enough between ancestral populations that a panel designed for one may perform poorly ' +
          'in another.',
        meta: { kind: 'hardy', q: q, p: p, hom: hom, het: het, varHom: varHom },
      });
    }
    // how many people in a clinic carry a genotype
    const freq = r.step(0.01, 0.2, 0.01);
    const n = r.pick([250, 400, 500, 750, 1000, 1200, 1500, 2000]);
    const expect = freq * n;
    halfSafe(expect, 1);
    return num({
      prompt: 'A clinic has ' + fmtc(n, 0) + ' patients on a drug whose dosing depends on a genotype. For this ' +
        'problem the genotype that calls for a changed dose has a frequency of ' + fx(freq, 2) +
        ' in this population. How many of the clinic\u2019s patients would be expected to carry it? Give your answer ' +
        'to one decimal place.',
      answer: fx(expect, 1), tol: '0.05', unit: 'patients',
      hints: ['An expected count is the frequency times the number of people.',
        'Keep it as a decimal: the question asks for the expectation, not a whole number of people.'],
      why: fx(freq, 2) + ' × ' + fmtc(n, 0) + ' = ' + fmtc(expect, 1) +
        ' patients. An expectation is an average over many clinics like this one, so the actual number varies: with ' +
        'this many patients the count would commonly fall a few either side. The figure is still what a service plans ' +
        'around, because it says how often the result will change a prescription and therefore whether pre-emptive ' +
        'testing is worth building a workflow for.',
      meta: { kind: 'carriers', freq: freq, n: n, expect: expect },
    });
  };

  // ---------- week 12: pharmacogenomics in practice ----------
  G['D13-12'] = function (r) {
    const kind = r.pick(['nnt', 'test', 'dosepheno']);
    if (kind === 'nnt') {
      const riskGenotyped = r.step(0.02, 0.09, 0.005);
      const riskUsual = r.step(riskGenotyped + 0.02, riskGenotyped + 0.12, 0.005);
      const arr = riskUsual - riskGenotyped;
      const nnt = 1 / arr;
      if (nnt > 400) again();
      halfSafe(nnt, 1);
      return num({
        prompt: 'In a trial of genotype-guided dosing, ' + fx(100 * riskUsual, 1) +
          '% of patients dosed in the usual way had the event and ' + fx(100 * riskGenotyped, 1) +
          '% of those dosed by genotype did. How many patients would have to be dosed by genotype to prevent one ' +
          'event? Give your answer to one decimal place.',
        answer: fx(nnt, 1), tol: '0.05', unit: 'patients',
        hints: ['Find the difference in risk between the two groups first.',
          'The number needed to treat is 1 divided by that difference.'],
        why: 'The absolute risk reduction is ' + fx(100 * riskUsual, 1) + '% − ' + fx(100 * riskGenotyped, 1) +
          '% = ' + fx(100 * arr, 1) + ' percentage points, that is ' + fx(arr, 4) + ', so the number needed to treat ' +
          'is 1 / ' + fx(arr, 4) + ' = ' + fx(nnt, 1) +
          ' patients. Whether that is worth doing depends on what the event costs the patient, what the test costs, ' +
          'how long the result takes and whether the dose can wait for it. A number needed to treat is the honest way ' +
          'to compare those, and the relative risk reduction, which here sounds like a ' +
          fx(100 * arr / riskUsual, 0) + '% improvement, is not.',
        meta: { kind: 'nnt', riskUsual: riskUsual, riskGenotyped: riskGenotyped, arr: arr, nnt: nnt },
      });
    }
    if (kind === 'test') {
      const tp = r.int(30, 180), fp = r.int(5, 60), fn = r.int(2, 30), tn = r.int(200, 900);
      const dg = diagnostic(tp, fp, fn, tn);
      halfSafe(dg.sensitivity, 3); halfSafe(dg.specificity, 3); halfSafe(dg.ppv, 3); halfSafe(dg.npv, 3);
      return tb({
        prompt: 'A genotype test for an allele that predicts a severe reaction was compared with sequencing in ' +
          fmtc(tp + fp + fn + tn, 0) + ' people. It called ' + tp + ' of the carriers correctly and missed ' + fn +
          ', and it called ' + tn + ' of the non-carriers correctly and wrongly flagged ' + fp +
          '. Complete the table; give every value to three decimal places.',
        header: ['Measure', 'Value'],
        rows: [['Sensitivity', { v: roundTo(dg.sensitivity, 3), tol: 0.0005 }],
          ['Specificity', { v: roundTo(dg.specificity, 3), tol: 0.0005 }],
          ['Positive predictive value', { v: roundTo(dg.ppv, 3), tol: 0.0005 }],
          ['Negative predictive value', { v: roundTo(dg.npv, 3), tol: 0.0005 }]],
        hints: ['Sensitivity and specificity look along the true state: the carriers, then the non-carriers.',
          'The predictive values look along the test result instead: everyone the test called positive, then negative.'],
        why: 'Sensitivity is ' + tp + '/(' + tp + ' + ' + fn + ') = ' + fx(dg.sensitivity, 3) + ' and specificity is ' +
          tn + '/(' + tn + ' + ' + fp + ') = ' + fx(dg.specificity, 3) + '. Turning to the results instead, the ' +
          'positive predictive value is ' + tp + '/(' + tp + ' + ' + fp + ') = ' + fx(dg.ppv, 3) +
          ' and the negative predictive value is ' + tn + '/(' + tn + ' + ' + fn + ') = ' + fx(dg.npv, 3) +
          '. The first pair belongs to the test and the second to this population: carriers were ' +
          fx(100 * dg.prevalence, 1) + '% of the people studied, and in a population where they are rarer the same ' +
          'test would have a lower positive predictive value with sensitivity and specificity unchanged. That is why a ' +
          'positive result on a screening panel is confirmed before a drug is withheld on the strength of it.',
        meta: { kind: 'test', tp: tp, fp: fp, fn: fn, tn: tn, sensitivity: dg.sensitivity,
          specificity: dg.specificity, ppv: dg.ppv, npv: dg.npv },
      });
    }
    // a dose set by phenotype
    const usual = r.pick([5, 7.5, 10, 15, 20, 25, 30, 40, 50]);
    const cut = r.pick([0.25, 0.3, 0.35, 0.4, 0.5, 0.6]);
    const newDose = usual * (1 - cut);
    halfSafe(newDose, 2);
    const wrong = [usual * cut, usual * (1 + cut), newDose / (1 - cut)].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(newDose, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, a guideline says to reduce the starting dose of a drug by ' + fx(100 * cut, 0) +
        '% in patients with a particular metaboliser phenotype. A patient with that phenotype would usually be started ' +
        'on ' + fx(usual, 1) + ' mg a day. What starting dose does the guideline give, to two decimal places?',
      right: fx(newDose, 2) + ' mg a day',
      wrong: [fx(wrong[0], 2) + ' mg a day', fx(wrong[1], 2) + ' mg a day', fx(wrong[2], 2) + ' mg a day'],
      hints: ['A reduction of a percentage leaves the rest of the dose, not that percentage of it.',
        'Multiply by 1 minus the reduction.'],
      why: 'Reducing by ' + fx(100 * cut, 0) + '% leaves ' + fx(100 * (1 - cut), 0) + '%: ' + fx(usual, 1) + ' × ' +
        fx(1 - cut, 2) + ' = ' + fx(newDose, 2) + ' mg a day. Giving ' + fx(100 * cut, 0) + '% of the dose, which is ' +
        fx(wrong[0], 2) + ' mg, is the commonest reading error in a recommendation worded this way, and the next step ' +
        'in practice is to find a strength and a schedule that deliver the reduced dose, since a tablet may not divide ' +
        'to it. A genotype sets the starting dose; the response and any monitoring then guide it from there.',
      meta: { kind: 'dosepheno', usual: usual, cut: cut, newDose: newDose },
    });
  };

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

  // ===================================================================================================================
  // P1 NAPLEX review I: a fresh exam-style problem for each of the twelve weekly lessons, across the first two domains
  // of the content outline (foundational knowledge, and the medication-use process). Every patient, prescription and
  // product is invented. Every conversion factor, caloric value, reference range, beyond-use rule and examination fact
  // a problem needs is stated in the prompt as the value to use for the problem, never as a current requirement: the
  // lessons send candidates to NABP and their board of pharmacy for the rules that change.
  // Items here are written for this course; none is taken from or modelled on a released or commercial item.
  // ===================================================================================================================

  const P1_DRUGS = ['a study drug coded BN-205', 'a study drug coded CD-411', 'a study drug coded GX-118',
    'a study drug coded HM-733', 'a study drug coded SR-602', 'a study drug coded TQ-349'];
  const p1Drug = function (r) { return r.pick(P1_DRUGS); };

  // reject a draw that sits exactly on a half at the place it is rounded to, where JavaScript and Python disagree
  function p1Half(x, d) {
    const y = Math.abs(x) * Math.pow(10, d);
    if (Math.abs(y - Math.floor(y) - 0.5) < 1e-6) again();
    return x;
  }

  // ---------- week 1: how the examination works, and a study plan ----------
  G['P1-01'] = function (r) {
    const kind = r.pick(['pace', 'scored', 'plan']);
    if (kind === 'pace') {
      const questions = r.pick([120, 150, 180, 200, 225]);
      const minutes = r.pick([120, 150, 180, 240, 300, 360]);
      const per = minutes / questions;
      if (per < 0.6 || per > 2.6) again();
      p1Half(per, 2);
      return num({
        prompt: 'A practice paper sets ' + questions + ' questions to be answered in ' + minutes +
          ' minutes. On average, how long does that allow for each question? Give your answer in minutes, to two ' +
          'decimal places.',
        answer: fx(per, 2), tol: '0.005', unit: 'minutes',
        hints: ['Divide the time by the number of questions, not the other way round.',
          'Check the units of the answer: minutes per question.'],
        why: minutes + ' / ' + questions + ' = ' + fx(per, 2) + ' minutes a question, that is about ' +
          fx(per * 60, 0) + ' seconds. The average is a pacing check rather than a target for every item: a short ' +
          'recall question takes a fraction of it and a patient profile with a calculation takes several times it, so ' +
          'the useful habit is to notice at a quarter and a half of the paper whether you are ahead of the average or ' +
          'behind it.',
        meta: { kind: 'pace', questions: questions, minutes: minutes, per: per },
      });
    }
    if (kind === 'scored') {
      const total = 225, scored = 200;
      const share = r.pick([0.25, 0.4, 0.05]);
      const n = scored * share;
      p1Half(n, 1);
      const wrong = [total * share, scored * share * 2, (total - scored) * share]
        .map(function (v) { return roundTo(v, 1); });
      const vals = [roundTo(n, 1)].concat(wrong);
      if (!spread(vals, 0.05)) again();
      return mc(r, {
        prompt: 'For this problem, take the examination as ' + total + ' questions of which ' + scored +
          ' are scored, the other ' + (total - scored) + ' being pretest questions that do not count, and take one ' +
          'domain as ' + fx(100 * share, 0) + '% of the scored questions. About how many scored questions come from ' +
          'that domain, to the nearest 0.1?',
        right: fmtc(n, 1) + ' questions',
        wrong: [fmtc(wrong[0], 1) + ' questions', fmtc(wrong[1], 1) + ' questions', fmtc(wrong[2], 1) + ' questions'],
        hints: ['The percentages in a content outline are shares of the scored questions.',
          'So multiply the scored count, not the total count, by the share.'],
        why: fx(100 * share, 0) + '% of ' + scored + ' is ' + fmtc(n, 1) + ' questions. Applying the share to all ' +
          total + ', which gives ' + fmtc(wrong[0], 1) +
          ', counts the pretest questions as though they were scored. The practical use of the figure is to decide how ' +
          'much study a domain is worth: a domain of this size rewards a day of revision far more than one worth a ' +
          'twentieth of the paper does.',
        meta: { kind: 'scored', total: total, scored: scored, share: share, n: n },
      });
    }
    // how many items a day to finish a question bank before the examination
    const bank = r.pick([600, 800, 900, 1000, 1200, 1500, 1800, 2000]);
    const doneFrac = r.step(0.1, 0.6, 0.05);
    const days = r.pick([14, 21, 28, 30, 35, 42, 45, 56, 60]);
    const left = bank * (1 - doneFrac);
    const perDay = left / days;
    p1Half(perDay, 1);
    return num({
      prompt: 'A candidate has worked through ' + fx(100 * doneFrac, 0) + '% of a bank of ' + fmtc(bank, 0) +
        ' practice questions and has ' + days + ' days left before the examination. How many questions a day would ' +
        'finish the bank in that time? Give your answer to one decimal place.',
      answer: fx(perDay, 1), tol: '0.05', unit: 'questions a day',
      hints: ['Work out how many questions are still left before you divide by anything.',
        'Then divide what is left by the days available.'],
      why: fx(100 * doneFrac, 0) + '% done leaves ' + fx(100 * (1 - doneFrac), 0) + '%, that is ' + fmtc(left, 0) +
        ' questions, and ' + fmtc(left, 0) + ' / ' + days + ' = ' + fmtc(perDay, 1) +
        ' a day. A plan built this way is worth checking against the time each question really takes with its ' +
        'explanation read: at a few minutes apiece, ' + fmtc(perDay, 0) +
        ' questions is a substantial part of a day, and a plan that cannot be kept is worse than a smaller one that can.',
      meta: { kind: 'plan', bank: bank, doneFrac: doneFrac, days: days, left: left, perDay: perDay },
    });
  };

  // ---------- week 2: pharmaceutical science ----------
  G['P1-02'] = function (r) {
    const kind = r.pick(['halflife', 'clear', 'occupancy']);
    if (kind === 'halflife') {
      const t12 = r.step(1.5, 20, 0.5);
      const target = r.pick([0.9, 0.75, 0.5, 0.25, 0.1, 0.05]);
      const t = Math.log(1 / target) / kFromHalfLife(t12);
      p1Half(t, 2);
      return num({
        prompt: 'A drug is eliminated by a first-order process with a half-life of ' + dose(t12, 1) +
          ' hours. How long does it take for the amount in the body to fall to ' + fx(100 * target, 0) +
          '% of the dose given? Give your answer in hours, to two decimal places.',
        answer: fx(t, 2), tol: '0.005', unit: 'hours',
        hints: ['Turn the half-life into a rate constant: k = ln 2 ÷ half-life.',
          'Then t = ln(1 ÷ fraction remaining) ÷ k.'],
        why: 'k = ln 2 / ' + dose(t12, 1) + ' = ' + fx(kFromHalfLife(t12), 4) + ' h⁻¹, so t = ln(1/' + fx(target, 2) +
          ') / ' + fx(kFromHalfLife(t12), 4) + ' = ' + fx(t, 2) + ' hours, which is ' + fx(t / t12, 2) +
          ' half-lives. Reading the answer in half-lives is the quicker route in an examination: half of the dose is ' +
          'gone in one, three quarters in two, and about 94% in four, so a fraction that is a power of a half can be ' +
          'counted off without a calculator.',
        meta: { kind: 'halflife', t12: t12, target: target, t: t },
      });
    }
    if (kind === 'clear') {
      const d = r.pick([100, 200, 250, 400, 500, 750, 1000]);
      const c0 = r.step(2, 40, 0.5);
      const t12 = r.step(2, 18, 0.5);
      const vd = d / c0;
      const cl = kFromHalfLife(t12) * vd;
      p1Half(vd, 1); p1Half(cl, 2);
      return tb({
        prompt: 'An intravenous bolus of ' + d + ' mg of ' + p1Drug(r) + ' gives a concentration of ' + dose(c0, 1) +
          ' mg/L extrapolated back to the moment of the dose, and the drug has a half-life of ' + dose(t12, 1) +
          ' hours. Complete the table; give every value to four decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Volume of distribution (L)', { v: roundTo(vd, 4), tol: 0.00005 }],
          ['Elimination rate constant (1/h)', { v: roundTo(kFromHalfLife(t12), 4), tol: 0.00005 }],
          ['Clearance (L/h)', { v: roundTo(cl, 4), tol: 0.00005 }]],
        hints: ['The volume comes from the dose and the concentration at time zero.',
          'The rate constant comes from the half-life, and clearance is the two of them multiplied: CL = k Vd.'],
        why: 'Vd = ' + d + ' / ' + dose(c0, 1) + ' = ' + fx(vd, 4) + ' L, k = ln 2 / ' + dose(t12, 1) + ' = ' +
          fx(kFromHalfLife(t12), 4) + ' h⁻¹, and CL = ' + fx(kFromHalfLife(t12), 4) + ' × ' + fx(vd, 4) + ' = ' +
          fx(cl, 4) + ' L/h. The three are not independent: any two of them fix the third, which is why an examination ' +
          'item can give a half-life and a volume and ask for a clearance, or a clearance and a volume and ask for a ' +
          'half-life, and all of them are the same relationship read in different directions.',
        meta: { kind: 'clear', d: d, c0: c0, t12: t12, vd: vd, k: kFromHalfLife(t12), cl: cl },
      });
    }
    // receptor occupancy from a stated dissociation constant
    const kd = r.step(1, 40, 0.5);
    const conc = r.step(1, 120, 0.5);
    const occ = 100 * conc / (kd + conc);
    p1Half(occ, 1);
    // each wrong choice is a recognisable slip and, like the answer, a percentage below 100
    const wrong = [100 * kd / (kd + conc),                      // the receptors left free
      100 * conc / (2 * kd + conc),                             // the dissociation constant read as twice its value
      100 * Math.pow(conc / (kd + conc), 2)]                    // occupancy of two sites rather than one
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(occ, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, the binding of ' + p1Drug(r) + ' to its receptor follows occupancy = C ÷ (K_D + C), ' +
        'with a dissociation constant K_D of ' + dose(kd, 1) + ' nanomolar. At a concentration of ' + dose(conc, 1) +
        ' nanomolar, what percentage of the receptors are occupied, to one decimal place?',
      right: fx(occ, 1) + '%',
      wrong: [fx(wrong[0], 1) + '%', fx(wrong[1], 1) + '%', fx(wrong[2], 1) + '%'],
      hints: ['Put the concentration over the sum of the concentration and the dissociation constant.',
        'At a concentration equal to K_D the answer must come out at 50%: use that to check your arrangement.'],
      why: fx(conc, 1) + ' / (' + dose(kd, 1) + ' + ' + fx(conc, 1) + ') = ' + fx(occ / 100, 4) + ', that is ' +
        fx(occ, 1) + '%. Putting the dissociation constant on top instead gives ' +
        fx(100 * kd / (kd + conc), 1) + '%, which is the share of receptors left free. The shape of this relationship is the same as the one behind E_max and behind ' +
        'Michaelis-Menten kinetics, and it is worth recognising: occupancy climbs steeply at low concentrations and ' +
        'then flattens, so doubling the concentration well above K_D buys very little extra occupancy and may buy a ' +
        'good deal of off-target effect.',
      meta: { kind: 'occupancy', kd: kd, conc: conc, occupancy: occ },
    });
  };

  // ---------- week 3: pharmaceutical calculations I ----------
  G['P1-03'] = function (r) {
    const kind = r.pick(['percent', 'dilute', 'alligate']);
    if (kind === 'percent') {
      const grams = r.step(0.5, 30, 0.5);
      const ml = r.pick([30, 60, 90, 120, 240, 480, 500, 1000]);
      const p = percentWv(grams, ml);
      if (p < 0.05 || p > 25) again();
      p1Half(p, 3);
      return num({
        prompt: 'A preparation contains ' + dose(grams, 1) + ' g of ' + p1Drug(r) + ' in ' + ml +
          ' mL of solution. What is its percentage strength, weight in volume? Give your answer to three decimal places.',
        answer: fx(p, 3), tol: '0.0005', unit: '%',
        hints: ['Percentage strength weight in volume is grams in 100 mL.',
          'Set up the proportion: grams ÷ mL = x ÷ 100.'],
        why: dose(grams, 1) + ' g / ' + ml + ' mL × 100 = ' + fx(p, 3) +
          '% w/v, which is also ' + fx(p * 10, 3) + ' mg/mL. Keeping the definition in mind rather than a formula is ' +
          'what makes these quick: w/v is always grams in 100 mL, w/w grams in 100 g and v/v millilitres in 100 mL, so ' +
          'an answer in mg/mL is ten times the percentage and needs no second calculation.',
        meta: { kind: 'percent', grams: grams, ml: ml, percent: p },
      });
    }
    if (kind === 'dilute') {
      const c1 = r.pick([5, 10, 20, 23.4, 25, 50, 70]);
      const c2 = r.step(0.5, Math.max(1, c1 * 0.6), 0.5);
      if (!(c2 < c1)) again();
      const v2 = r.pick([30, 60, 100, 120, 250, 500, 1000]);
      const v1 = c2 * v2 / c1;
      if (v1 < 1 || v1 > v2) again();
      p1Half(v1, 2); p1Half(v2 - v1, 2);
      return tb({
        prompt: 'A pharmacy stocks ' + p1Drug(r) + ' as a ' + dose(c1, 1) + '% w/v concentrate and needs ' + v2 +
          ' mL of a ' + dose(c2, 1) + '% w/v solution. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Volume of concentrate (mL)', { v: roundTo(v1, 2), tol: 0.005 }],
          ['Volume of diluent to add (mL)', { v: roundTo(v2 - v1, 2), tol: 0.005 }],
          ['Grams of drug in the finished solution (g)', { v: roundTo(gramsFromPercent(c2, v2), 2), tol: 0.005 }]],
        hints: ['C₁V₁ = C₂V₂ gives the concentrate; the diluent is whatever is left of the final volume.',
          'The drug in the finished solution can be checked from either end: it is the same amount before and after.'],
        why: 'V₁ = C₂V₂/C₁ = ' + dose(c2, 1) + ' × ' + v2 + ' / ' + dose(c1, 1) + ' = ' + fx(v1, 2) +
          ' mL of concentrate, so ' + v2 + ' − ' + fx(v1, 2) + ' = ' + fx(v2 - v1, 2) +
          ' mL of diluent brings it to volume. The finished solution holds ' + dose(c2, 1) + ' × ' + v2 + '/100 = ' +
          fx(gramsFromPercent(c2, v2), 2) + ' g, and the concentrate held ' + dose(c1, 1) + ' × ' + fx(v1, 2) +
          '/100 = ' + fx(gramsFromPercent(c1, v1), 2) +
          ' g: the same amount, which is the check worth making. Dilution changes the volume and the concentration and ' +
          'never the amount of drug.',
        meta: { kind: 'dilute', c1: c1, c2: c2, v1: v1, v2: v2, grams: gramsFromPercent(c2, v2) },
      });
    }
    // alligation between two strengths on the shelf
    const high = r.pick([10, 20, 25, 50, 70, 95]);
    const low = r.pick([0, 1, 2, 2.5, 5]);
    const target = r.step(low + 0.5, high - 0.5, 0.5);
    if (!(target > low && target < high)) again();
    const total = r.pick([60, 100, 120, 240, 454, 500]);
    const parts = alligationAmounts(high, low, target, total);
    p1Half(parts[0], 2);
    const wrong = [total - parts[0], total * target / high, parts[0] / 2].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(parts[0], 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A pharmacy has ' + p1Drug(r) + ' as a ' + dose(high, 1) + '% ointment and a ' + dose(low, 1) +
        '% ointment, and needs ' + total + ' g of a ' + dose(target, 1) +
        '% ointment. How much of the stronger ointment does that take, to two decimal places?',
      right: fmtc(parts[0], 2) + ' g',
      wrong: [fmtc(wrong[0], 2) + ' g', fmtc(wrong[1], 2) + ' g', fmtc(wrong[2], 2) + ' g'],
      hints: ['Alligation compares each strength with the target: the parts are the differences, crossed over.',
        'The stronger product takes the parts from (target − weaker), and the two part counts add to the whole.'],
      why: 'The stronger product takes ' + fx(target - low, 1) + ' parts and the weaker ' + fx(high - target, 1) +
        ' parts, ' + fx(high - low, 1) + ' parts in all, so the stronger contributes ' + total + ' × ' +
        fx(target - low, 1) + '/' + fx(high - low, 1) + ' = ' + fmtc(parts[0], 2) + ' g and the weaker ' +
        fmtc(parts[1], 2) + ' g. The check is the drug itself: ' + fmtc(parts[0], 2) + ' g at ' + dose(high, 1) +
        '% plus ' + fmtc(parts[1], 2) + ' g at ' + dose(low, 1) + '% gives ' +
        fx(gramsFromPercent(high, parts[0]) + gramsFromPercent(low, parts[1]), 3) + ' g of drug, and ' + total +
        ' g at ' + dose(target, 1) + '% needs ' + fx(gramsFromPercent(target, total), 3) + ' g. Crossing the ' +
        'differences the wrong way is the usual slip, and this check catches it every time.',
      meta: { kind: 'alligate', high: high, low: low, target: target, total: total,
        strong: parts[0], weak: parts[1] },
    });
  };

  // ---------- week 4: pharmaceutical calculations II ----------
  G['P1-04'] = function (r) {
    const kind = r.pick(['drip', 'electrolyte', 'nutrition']);
    if (kind === 'drip') {
      const volume = r.pick([50, 100, 250, 500, 1000]);
      const hours = r.step(0.5, 12, 0.5);
      const df = r.pick([10, 15, 20, 60]);
      const mlh = flowRate(volume, hours);
      const gtt = dripRate(volume, hours * 60, df);
      if (mlh > 999 || gtt > 200) again();
      p1Half(mlh, 2); p1Half(gtt, 2);
      return tb({
        prompt: 'An order is for ' + volume + ' mL of an intravenous solution over ' + dose(hours, 1) +
          ' hours, and the administration set delivers ' + df +
          ' drops per mL. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Rate in millilitres an hour (mL/h)', { v: roundTo(mlh, 2), tol: 0.005 }],
          ['Rate in drops a minute (drops/min)', { v: roundTo(gtt, 2), tol: 0.005 }],
          ['Millilitres given in the first 30 minutes (mL)', { v: roundTo(mlh / 2, 2), tol: 0.005 }]],
        hints: ['The rate in mL/h is the volume over the hours; keep it before you convert.',
          'Drops a minute is mL/min × the drop factor, so divide the hourly rate by 60 first.'],
        why: volume + ' mL / ' + dose(hours, 1) + ' h = ' + fx(mlh, 2) + ' mL/h, which is ' + fx(mlh / 60, 3) +
          ' mL/min, and × ' + df + ' drops/mL gives ' + fx(gtt, 2) + ' drops a minute. Half an hour at that rate is ' +
          fx(mlh / 2, 2) + ' mL. Drop counts are rounded to whole drops at the bedside, since half a drop cannot be ' +
          'given, and a pump is set in mL/h: which of the two an item wants is decided by the equipment it describes, ' +
          'so read that line before calculating.',
        meta: { kind: 'drip', volume: volume, hours: hours, df: df, mlh: mlh, gtt: gtt },
      });
    }
    if (kind === 'electrolyte') {
      const salts = [['potassium chloride', 74.5, 1], ['sodium chloride', 58.5, 1],
        ['sodium bicarbonate', 84, 1], ['calcium chloride', 111, 2], ['magnesium sulfate', 120.4, 2]];
      const salt = r.pick(salts);
      const mg = r.pick([250, 500, 750, 1000, 1500, 2000, 3000]);
      const mEq = meq(mg, salt[1], salt[2]);
      p1Half(mEq, 2);
      return num({
        prompt: 'For this problem, take the molecular weight of ' + salt[0] + ' as ' + dose(salt[1], 1) +
          ' and the total valence of the salt as ' + salt[2] + '. How many milliequivalents are in ' + fmtc(mg, 0) +
          ' mg of it? Give your answer to two decimal places.',
        answer: fx(mEq, 2), tol: '0.005', unit: 'mEq',
        hints: ['One milliequivalent is one millimole divided by the valence, so start from the millimoles.',
          'mEq = mg × valence ÷ molecular weight.'],
        why: fmtc(mg, 0) + ' mg / ' + dose(salt[1], 1) + ' = ' + fx(mg / salt[1], 3) +
          ' mmol, and each millimole supplies ' + salt[2] + ' mEq, giving ' + fx(mEq, 2) +
          ' mEq. The valence is where these go wrong: a divalent salt supplies twice the milliequivalents its ' +
          'millimoles suggest, so the figure has to be read off the salt in the order and not off the element.',
        meta: { kind: 'electrolyte', salt: salt[0], mw: salt[1], valence: salt[2], mg: mg, meq: mEq },
      });
    }
    // calories in a parenteral nutrition formula
    const volume = r.pick([1000, 1500, 2000, 2400]);
    const dexPct = r.step(10, 25, 2.5);
    const aaPct = r.step(2, 6, 0.5);
    const lipidPct = r.pick([20, 30]);
    const lipidMl = r.pick([100, 200, 250, 500]);
    const dexG = gramsFromPercent(dexPct, volume);
    const aaG = gramsFromPercent(aaPct, volume);
    const lipidG = gramsFromPercent(lipidPct, lipidMl);
    const kcal = dexG * 3.4 + aaG * 4 + lipidG * 9;
    p1Half(kcal, 1);
    const wrong = [dexG * 4 + aaG * 4 + lipidG * 9, dexG * 3.4 + lipidG * 9, dexG * 3.4 + aaG * 4 + lipidMl * 2]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(kcal, 1)].concat(wrong);
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A parenteral nutrition order is for ' + volume + ' mL containing ' + dose(dexPct, 1) +
        '% dextrose and ' + dose(aaPct, 1) + '% amino acids, with ' + lipidMl + ' mL of a ' + lipidPct +
        '% lipid emulsion given alongside it. For this problem take dextrose monohydrate as 3.4 kcal/g, amino acids ' +
        'as 4 kcal/g and lipid as 9 kcal/g. How many kilocalories does the day supply, to one decimal place?',
      right: fmtc(kcal, 1) + ' kcal',
      wrong: [fmtc(wrong[0], 1) + ' kcal', fmtc(wrong[1], 1) + ' kcal', fmtc(wrong[2], 1) + ' kcal'],
      hints: ['Turn each percentage into grams first: grams = percent × volume ÷ 100.',
        'Then apply each caloric value, remembering that dextrose monohydrate is not 4 kcal/g.'],
      why: 'Dextrose: ' + dose(dexPct, 1) + '% of ' + volume + ' mL is ' + fx(dexG, 1) + ' g, at 3.4 kcal/g = ' +
        fmtc(dexG * 3.4, 1) + ' kcal. Amino acids: ' + fx(aaG, 1) + ' g at 4 kcal/g = ' + fmtc(aaG * 4, 1) +
        ' kcal. Lipid: ' + lipidPct + '% of ' + lipidMl + ' mL is ' + fx(lipidG, 1) + ' g at 9 kcal/g = ' +
        fmtc(lipidG * 9, 1) + ' kcal. The total is ' + fmtc(kcal, 1) + ' kcal. Using 4 kcal/g for dextrose gives ' +
        fmtc(wrong[0], 1) + ' kcal: the monohydrate in a parenteral solution carries water with it, which is why its ' +
        'caloric value is lower than the dietary figure, and protein calories are sometimes left out of the total ' +
        'altogether when non-protein calories are what is wanted.',
      meta: { kind: 'nutrition', volume: volume, dexPct: dexPct, aaPct: aaPct, lipidPct: lipidPct, lipidMl: lipidMl,
        dexG: dexG, aaG: aaG, lipidG: lipidG, kcal: kcal },
    });
  };

  // ---------- week 5: compounding ----------
  G['P1-05'] = function (r) {
    const kind = r.pick(['weighable', 'aliquot', 'stability']);
    if (kind === 'weighable') {
      const sens = r.pick([6, 6.5, 10, 15, 20]);
      const err = r.pick([0.02, 0.05, 0.1]);
      const mwq = minWeighable(sens, err);
      p1Half(mwq, 1);
      return num({
        prompt: 'A balance has a sensitivity requirement of ' + dose(sens, 1) +
          ' mg, and the pharmacy will accept an error of no more than ' + fx(100 * err, 0) +
          '% on a weighing. What is the smallest quantity that may be weighed on it? Give your answer to one decimal ' +
          'place.',
        answer: fx(mwq, 1), tol: '0.05', unit: 'mg',
        hints: ['The sensitivity requirement is the error the balance itself can introduce.',
          'The smallest acceptable quantity makes that error equal to the acceptable percentage.'],
        why: 'The minimum weighable quantity is the sensitivity requirement divided by the acceptable error: ' +
          dose(sens, 1) + ' / ' + fx(err, 2) + ' = ' + fx(mwq, 1) +
          ' mg. Below that quantity the balance\u2019s own error is a larger share of the weight than the pharmacy ' +
          'will accept, and the answer is an aliquot rather than a more careful weighing: dilute a weighable amount ' +
          'and take a measured part of it.',
        meta: { kind: 'weighable', sens: sens, err: err, mwq: mwq },
      });
    }
    if (kind === 'aliquot') {
      const want = r.step(1, 20, 0.5);               // mg of drug wanted
      const weigh = r.pick([100, 120, 150, 200, 250, 300]);
      const dilTotal = r.pick([1000, 1200, 1500, 2000, 2500, 3000]);
      const aliquot = want * dilTotal / weigh;
      if (aliquot < 10 || aliquot > dilTotal) again();
      p1Half(aliquot, 2);
      return num({
        prompt: 'A prescription needs ' + dose(want, 1) + ' mg of ' + p1Drug(r) +
          ', which is below the smallest quantity the balance may weigh. The pharmacist weighs ' + weigh +
          ' mg of the drug, mixes it uniformly with lactose to a total of ' + fmtc(dilTotal, 0) +
          ' mg, and will weigh out part of that mixture. What weight of the mixture holds the quantity needed? Give ' +
          'your answer to two decimal places.',
        answer: fx(aliquot, 2), tol: '0.005', unit: 'mg',
        hints: ['Work out what share of the mixture is drug.',
          'Then set a proportion: drug wanted ÷ drug in the mixture = aliquot ÷ total mixture.'],
        why: 'The mixture holds ' + weigh + ' mg of drug in ' + fmtc(dilTotal, 0) + ' mg, that is ' +
          fx(weigh / dilTotal, 4) + ' of its weight, so ' + dose(want, 1) + ' mg of drug sits in ' + dose(want, 1) +
          ' × ' + fmtc(dilTotal, 0) + ' / ' + weigh + ' = ' + fx(aliquot, 2) +
          ' mg of the mixture. Two things make an aliquot valid rather than merely arithmetical: the mixture must be ' +
          'uniform, which is a geometric-dilution and mixing question, and both the weighing of the drug and the ' +
          'weighing of the aliquot must themselves be above the minimum weighable quantity.',
        meta: { kind: 'aliquot', want: want, weigh: weigh, dilTotal: dilTotal, aliquot: aliquot },
      });
    }
    // the Q10 estimate of shelf life at another temperature
    const shelf = r.pick([30, 60, 90, 180, 365, 730]);
    const t1 = r.pick([5, 25]);
    const t2 = r.pick([25, 30, 40, 50]);
    if (t2 <= t1) again();
    const q10 = r.pick([2, 3]);
    const newShelf = q10ShelfLife(shelf, t1, t2, q10);
    if (newShelf < 0.5) again();
    p1Half(newShelf, 2);
    const wrong = [shelf * Math.pow(q10, (t2 - t1) / 10), shelf / (q10 * (t2 - t1) / 10), shelf / q10]
      .map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(newShelf, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A preparation of ' + p1Drug(r) + ' has a shelf life of ' + shelf + ' days at ' + t1 +
        ' °C. For this problem estimate the effect of temperature with a Q₁₀ of ' + q10 +
        ', meaning the rate of degradation changes by that factor for every 10 °C. What shelf life does that predict ' +
        'at ' + t2 + ' °C, to two decimal places?',
      right: fmtc(newShelf, 2) + ' days',
      wrong: [fmtc(wrong[0], 2) + ' days', fmtc(wrong[1], 2) + ' days', fmtc(wrong[2], 2) + ' days'],
      hints: ['Count how many 10 °C steps separate the two temperatures; it need not be a whole number.',
        'A higher temperature degrades faster, so the shelf life is divided by Q₁₀ raised to that number of steps.'],
      why: 'The gap is ' + (t2 - t1) + ' °C, that is ' + fx((t2 - t1) / 10, 1) + ' steps of 10 °C, so the shelf life ' +
        'becomes ' + shelf + ' / ' + q10 + '^' + fx((t2 - t1) / 10, 1) + ' = ' + fmtc(newShelf, 2) +
        ' days. Multiplying instead of dividing, which gives ' + fmtc(wrong[0], 2) +
        ' days, has the preparation lasting longer in the warm, and a moment\u2019s thought about what heat does to a ' +
        'suspension catches it. The estimate is a rule of thumb for a single degradation pathway and is no substitute ' +
        'for the beyond-use date the compounding standards give, or for stability data on the actual preparation.',
      meta: { kind: 'stability', shelf: shelf, t1: t1, t2: t2, q10: q10, newShelf: newShelf },
    });
  };

  // ---------- week 6: drug development, research design and biostatistics ----------
  G['P1-06'] = function (r) {
    const kind = r.pick(['nnt', 'chi', 'predictive']);
    if (kind === 'nnt') {
      const nT = r.pick([200, 250, 400, 500, 800, 1000]);
      const nC = r.pick([200, 250, 400, 500, 800, 1000]);
      const a = r.int(10, Math.floor(nT * 0.25));
      const c = r.int(a + 5, Math.min(nC - 1, Math.floor(nC * 0.4)));
      const tt = twoByTwo(a, nT - a, c, nC - c);
      if (!(tt.arr > 0.01)) again();
      p1Half(tt.nnt, 1); p1Half(100 * tt.arr, 2); p1Half(100 * tt.rrr, 1);
      return tb({
        prompt: 'In a trial of ' + p1Drug(r) + ', ' + a + ' of ' + nT + ' patients on the drug had the event and ' +
          c + ' of ' + nC + ' on placebo did. Complete the table; give every value to two decimal places.',
        header: ['Measure', 'Value'],
        rows: [['Event rate on the drug (%)', { v: roundTo(100 * tt.riskTreated, 2), tol: 0.005 }],
          ['Event rate on placebo (%)', { v: roundTo(100 * tt.riskControl, 2), tol: 0.005 }],
          ['Absolute risk reduction (percentage points)', { v: roundTo(100 * tt.arr, 2), tol: 0.005 }],
          ['Number needed to treat (patients)', { v: roundTo(tt.nnt, 2), tol: Math.max(0.005, tt.nnt * 0.002) }]],
        hints: ['Each event rate is that group\u2019s events over that group\u2019s patients.',
          'The absolute risk reduction is the difference between them, and the number needed to treat is 1 divided by ' +
            'that difference as a proportion.'],
        why: 'The drug group\u2019s rate is ' + a + '/' + nT + ' = ' + fx(100 * tt.riskTreated, 2) +
          '% and the placebo group\u2019s is ' + c + '/' + nC + ' = ' + fx(100 * tt.riskControl, 2) +
          '%, a difference of ' + fx(100 * tt.arr, 2) + ' percentage points, so the number needed to treat is 1 / ' +
          fx(tt.arr, 4) + ' = ' + fx(tt.nnt, 2) + ' patients. The same difference can be reported as a relative risk ' +
          'reduction of ' + fx(100 * tt.rrr, 1) +
          '%, which sounds larger and says nothing about how common the event was: the absolute figures are what tell ' +
          'a patient what the drug is likely to do for them.',
        meta: { kind: 'nnt', a: a, nT: nT, c: c, nC: nC, riskTreated: tt.riskTreated, riskControl: tt.riskControl,
          arr: tt.arr, rrr: tt.rrr, nnt: tt.nnt },
      });
    }
    if (kind === 'chi') {
      const a = r.int(20, 120), b = r.int(20, 160), c = r.int(20, 120), d = r.int(20, 160);
      const n = a + b + c + d;
      const chi = n * Math.pow(a * d - b * c, 2) / ((a + b) * (c + d) * (a + c) * (b + d));
      if (chi < 0.2 || chi > 40) again();
      p1Half(chi, 3);
      return num({
        prompt: 'A study reports these counts: ' + a + ' patients on the drug reached the endpoint and ' + b +
          ' did not; ' + c + ' on placebo reached it and ' + d +
          ' did not. For this problem, compute the chi-square statistic from the shortcut for a two-by-two table, ' +
          'χ² = N(ad − bc)² ÷ [(a+b)(c+d)(a+c)(b+d)], with no continuity correction. What is it, to three decimal ' +
          'places?',
        answer: fx(chi, 3), tol: '0.0005', unit: '',
        hints: ['N is every patient in the table, here ' + fmtc(n, 0) + '.',
          'Work out ad − bc first, square it, and keep the four row and column totals for the denominator.'],
        why: 'ad − bc = ' + a + '×' + d + ' − ' + b + '×' + c + ' = ' + fmtc(a * d - b * c, 0) +
          ', and the row and column totals are ' + (a + b) + ', ' + (c + d) + ', ' + (a + c) + ' and ' + (b + d) +
          '. So χ² = ' + fmtc(n, 0) + ' × ' + fmtc(Math.pow(a * d - b * c, 2), 0) + ' / ' +
          fmtc((a + b) * (c + d) * (a + c) * (b + d), 0) + ' = ' + fx(chi, 3) +
          '. With one degree of freedom a value above about 3.84 corresponds to p below 0.05, so this result is ' +
          (chi > 3.84 ? 'inside' : 'outside') + ' that conventional threshold. A statistic is not a clinical ' +
          'conclusion: it says how surprising the counts would be if the drug did nothing, and nothing about how large ' +
          'or how useful the difference is.',
        meta: { kind: 'chi', a: a, b: b, c: c, d: d, n: n, chi: chi },
      });
    }
    // predictive values from a screening test
    const tp = r.int(40, 200), fp = r.int(10, 150), fn = r.int(5, 50), tn = r.int(150, 900);
    const dg = diagnostic(tp, fp, fn, tn);
    p1Half(100 * dg.ppv, 1);
    const wrong = [100 * dg.sensitivity, 100 * dg.npv, 100 * dg.specificity]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(100 * dg.ppv, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A screening test was compared with a reference standard in ' + fmtc(tp + fp + fn + tn, 0) +
        ' people. It was positive in ' + tp + ' who had the condition and in ' + fp +
        ' who did not, and negative in ' + tn + ' who did not have it and in ' + fn +
        ' who did. Of the people the test called positive, what percentage have the condition? Give your answer to ' +
        'one decimal place.',
      right: fx(100 * dg.ppv, 1) + '%',
      wrong: [fx(wrong[0], 1) + '%', fx(wrong[1], 1) + '%', fx(wrong[2], 1) + '%'],
      hints: ['The question looks along the test result, not along the true condition.',
        'So the denominator is everyone the test called positive.'],
      why: 'The test called ' + (tp + fp) + ' people positive, and ' + tp + ' of them have the condition: ' + tp +
        '/' + (tp + fp) + ' = ' + fx(100 * dg.ppv, 1) + '%. That is the positive predictive value. Sensitivity, ' +
        fx(wrong[0], 1) + '%, answers the other question, how many of those with the condition the test finds, and the ' +
        'two are easy to swap because the same four numbers make both. The predictive value also depends on how common ' +
        'the condition is: here ' + fx(100 * dg.prevalence, 1) +
        '% of those tested had it, and in a population where it is rarer the same test would be positive far more often ' +
        'in people who do not have it.',
      meta: { kind: 'predictive', tp: tp, fp: fp, fn: fn, tn: tn, ppv: dg.ppv, npv: dg.npv,
        sensitivity: dg.sensitivity, specificity: dg.specificity },
    });
  };

  // ---------- week 7: prescriptions and orders ----------
  G['P1-07'] = function (r) {
    const kind = r.pick(['days', 'quantity', 'equivalent']);
    const perDose = r.pick([0.5, 1, 1.5, 2, 3]);
    const times = r.pick([1, 2, 3, 4]);
    if (kind === 'days') {
      const dispensed = r.pick([20, 30, 60, 90, 100, 120, 180]);
      const perDay = perDose * times;
      const days = dispensed / perDay;
      if (days < 3 || days > 200) again();
      p1Half(days, 1);
      return num({
        prompt: 'A prescription reads: take ' + dose(perDose, 1) + ' tablet' + (perDose === 1 ? '' : 's') + ' by ' +
          'mouth ' + (times === 1 ? 'once' : times === 2 ? 'twice' : times + ' times') + ' a day. ' + dispensed +
          ' tablets are dispensed. How many days will they last? Give your answer to one decimal place.',
        answer: fx(days, 1), tol: '0.05', unit: 'days',
        hints: ['Work out the tablets a day first.',
          'Then divide the quantity dispensed by that.'],
        why: dose(perDose, 1) + ' × ' + times + ' = ' + dose(perDose * times, 1) + ' tablets a day, so ' + dispensed +
          ' / ' + dose(perDay, 1) + ' = ' + fx(days, 1) + ' days. A days\u2019 supply decides when a refill is due and ' +
          'whether an insurer will pay for it, so it is reported as a whole number of days in practice, rounded down ' +
          'to ' + Math.floor(days) + ' here: the patient cannot take a fraction of a day\u2019s worth, and a supply ' +
          'that looks a day longer than it is brings the patient back to an empty bottle.',
        meta: { kind: 'days', perDose: perDose, times: times, dispensed: dispensed, perDay: perDay, days: days },
      });
    }
    if (kind === 'quantity') {
      const days = r.pick([5, 7, 10, 14, 21, 28, 30, 90]);
      const mlPerDose = r.step(2.5, 15, 2.5);
      const total = mlPerDose * times * days;
      if (total > 1200) again();
      p1Half(total, 1);
      const bottles = [60, 100, 118, 120, 150, 200, 237, 300, 473];
      const fits = bottles.filter(function (b) { return b >= total; });
      if (!fits.length) again();
      return tb({
        prompt: 'A prescription reads: give ' + dose(mlPerDose, 1) + ' mL by mouth ' +
          (times === 1 ? 'once' : times === 2 ? 'twice' : times + ' times') + ' a day for ' + days +
          ' days. Complete the table; give every value to one decimal place.',
        header: ['Quantity', 'Value'],
        rows: [['Millilitres a day (mL)', { v: roundTo(mlPerDose * times, 1), tol: 0.05 }],
          ['Total millilitres for the course (mL)', { v: roundTo(total, 1), tol: 0.05 }],
          ['Millilitres left over from a ' + fits[0] + ' mL bottle (mL)', { v: roundTo(fits[0] - total, 1), tol: 0.05 }]],
        hints: ['A day first, then the course.',
          'The leftover is the stock bottle less the course: it is what the patient is left holding.'],
        why: dose(mlPerDose, 1) + ' × ' + times + ' = ' + fx(mlPerDose * times, 1) + ' mL a day, and over ' + days +
          ' days that is ' + fmtc(total, 1) + ' mL. Dispensing the ' + fits[0] + ' mL bottle leaves ' +
          fx(fits[0] - total, 1) + ' mL over. The leftover matters for an antibiotic or a controlled substance: a ' +
          'course dispensed whole leaves medicine in the house after it is finished, which is the argument for ' +
          'dispensing closer to the course and for telling the patient how to dispose of the rest.',
        meta: { kind: 'quantity', mlPerDose: mlPerDose, times: times, days: days, total: total, bottle: fits[0] },
      });
    }
    // a dose equivalence from a stated conversion table
    const table = [['A', 1], ['B', r.pick([2, 4, 5, 10])], ['C', r.pick([0.25, 0.5, 0.75])]];
    const fromDrug = r.pick([table[1], table[2]]);
    const mgFrom = r.pick([5, 10, 20, 25, 40, 50, 100]);
    const mgTo = mgFrom / fromDrug[1];
    p1Half(mgTo, 2);
    const wrong = [mgFrom * fromDrug[1], mgTo / 2, mgFrom].map(function (v) { return roundTo(v, 2); });
    const vals = [roundTo(mgTo, 2)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, a formulary states that ' + dose(fromDrug[1], 2) + ' mg of drug ' + fromDrug[0] +
        ' is equivalent to 1 mg of drug A. A patient takes ' + mgFrom + ' mg of drug ' + fromDrug[0] +
        ' a day. What daily dose of drug A does the table make equivalent, to two decimal places?',
      right: fmtc(mgTo, 2) + ' mg',
      wrong: [fmtc(wrong[0], 2) + ' mg', fmtc(wrong[1], 2) + ' mg', fmtc(wrong[2], 2) + ' mg'],
      hints: ['Write the table as a ratio with its units, then cancel: mg of A per mg of ' + fromDrug[0] + '.',
        'Check the direction against the table before you divide or multiply.'],
      why: 'The table gives 1 mg of A per ' + dose(fromDrug[1], 2) + ' mg of ' + fromDrug[0] + ', so ' + mgFrom +
        ' mg × (1 mg A / ' + dose(fromDrug[1], 2) + ' mg ' + fromDrug[0] + ') = ' + fmtc(mgTo, 2) +
        ' mg of A. Running the ratio the other way gives ' + fmtc(wrong[0], 2) +
        ' mg, and writing the units out is what catches it. An equivalence table is a starting point and not a rule: ' +
        'published tables disagree with one another, they are usually derived at one dose range, and a switch is ' +
        'normally made with a margin and then followed up rather than at the full calculated dose.',
      meta: { kind: 'equivalent', fromDrug: fromDrug[0], ratio: fromDrug[1], mgFrom: mgFrom, mgTo: mgTo },
    });
  };

  // ---------- week 8: immunization services, storage, stability and disposal ----------
  G['P1-08'] = function (r) {
    const kind = r.pick(['doses', 'temperature', 'beyonduse']);
    if (kind === 'doses') {
      const vialMl = r.pick([5, 10]);
      const perDoseMl = r.pick([0.25, 0.5]);
      const overfill = r.pick([0, 0, 0.3, 0.5]);
      const doses = Math.floor((vialMl + overfill) / perDoseMl);
      const clinic = r.pick([40, 60, 75, 100, 120, 150, 200, 250]);
      const vials = clinic / doses;
      p1Half(vials, 2);
      return tb({
        prompt: 'A multi-dose vial holds ' + dose(vialMl, 1) + ' mL of labelled volume' +
          (overfill ? ' plus ' + dose(overfill, 1) + ' mL of overfill' : '') + ', and each dose is ' +
          dose(perDoseMl, 2) + ' mL. A clinic expects ' + clinic +
          ' patients. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Whole doses a vial yields', { v: doses, tol: 0.005 }],
          ['Vials needed, as a calculated value', { v: roundTo(vials, 2), tol: 0.005 }],
          ['Millilitres of vaccine the clinic uses (mL)', { v: roundTo(clinic * perDoseMl, 2), tol: 0.005 }]],
        hints: ['Only whole doses can be drawn from a vial: a part dose is not given.',
          'Then divide the patients by the whole doses a vial gives.'],
        why: 'The vial holds ' + dose(vialMl + overfill, 1) + ' mL, which at ' + dose(perDoseMl, 2) +
          ' mL a dose is ' + fx((vialMl + overfill) / perDoseMl, 2) + ' doses, so ' + doses +
          ' whole doses may be drawn. For ' + clinic + ' patients that is ' + clinic + ' / ' + doses + ' = ' +
          fx(vials, 2) + ' vials, which the clinic orders as ' + Math.ceil(vials) +
          ': a fraction of a vial cannot be ordered, and a clinic that rounds down turns patients away. Doses are not ' +
          'pooled between vials, and once a multi-dose vial is entered its own beyond-use time starts running.',
        meta: { kind: 'doses', vialMl: vialMl, perDoseMl: perDoseMl, overfill: overfill, doses: doses,
          clinic: clinic, vials: vials },
      });
    }
    if (kind === 'temperature') {
      const cLow = r.pick([2, 2.2, 2.5]);
      const cHigh = r.pick([8, 8.5]);
      const reading = r.step(-2, 14, 0.1);
      const f = reading * 9 / 5 + 32;
      p1Half(f, 2);
      return num({
        prompt: 'A refrigerator log is kept in degrees Fahrenheit, but the thermometer reads ' + dose(reading, 1) +
          ' °C. For this problem the acceptable range is ' + dose(cLow, 1) + ' °C to ' + dose(cHigh, 1) +
          ' °C. What is the reading in degrees Fahrenheit? Give your answer to two decimal places.',
        answer: fx(f, 2), tol: '0.005', unit: '°F',
        hints: ['°F = °C × 9/5 + 32: the multiplication comes before the addition.',
          'A check: 0 °C is 32 °F and 10 °C is 50 °F, so the answer should sit sensibly between or outside those.'],
        why: dose(reading, 1) + ' × 9/5 = ' + fx(reading * 9 / 5, 2) + ', and + 32 gives ' + fx(f, 2) + ' °F. That is ' +
          (reading < cLow ? 'below' : reading > cHigh ? 'above' : 'inside') + ' the acceptable range of ' +
          dose(cLow, 1) + ' °C to ' + dose(cHigh, 1) + ' °C (' + fx(cLow * 9 / 5 + 32, 1) + ' °F to ' +
          fx(cHigh * 9 / 5 + 32, 1) + ' °F)' +
          (reading < cLow || reading > cHigh ? ', so the stock is quarantined and the manufacturer or the immunization '
            + 'program is asked about each product before any of it is given' : '') +
          '. Adding 32 before multiplying is the usual slip, and it moves the answer far enough to turn an acceptable ' +
          'reading into an excursion or hide one.',
        meta: { kind: 'temperature', reading: reading, cLow: cLow, cHigh: cHigh, f: f },
      });
    }
    // how long an opened or reconstituted product has left
    const hours = r.pick([4, 6, 12, 24, 28, 48, 72, 96]);
    const used = r.step(0.5, Math.max(1, hours - 1), 0.5);
    if (!(used < hours)) again();
    const left = hours - used;
    p1Half(left, 1);
    const wrong = [hours + used, used, left / 2].map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(left, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'For this problem, a reconstituted product\u2019s beyond-use time is ' + hours +
        ' hours from the moment it is mixed, kept refrigerated. A vial was mixed ' + dose(used, 1) +
        ' hours ago. How long is left before it must be discarded, to one decimal place?',
      right: fmtc(left, 1) + ' hours',
      wrong: [fmtc(wrong[0], 1) + ' hours', fmtc(wrong[1], 1) + ' hours', fmtc(wrong[2], 1) + ' hours'],
      hints: ['The beyond-use time runs from mixing, not from the next dose.',
        'Subtract the time already elapsed from the whole beyond-use time.'],
      why: hours + ' − ' + dose(used, 1) + ' = ' + fmtc(left, 1) +
        ' hours left. The arithmetic is trivial and the practice is not: the time runs from the moment of mixing, so ' +
        'the vial has to be labelled then with the date and time it expires, in a form the next person to pick it up ' +
        'can read without having to work anything out. A beyond-use time is also not a potency guarantee: it is the ' +
        'period the product has been shown to stay within specification under the stated storage, and warming it ' +
        'shortens it.',
      meta: { kind: 'beyonduse', hours: hours, used: used, left: left },
    });
  };

  // ---------- week 9: timed practice, foundational knowledge ----------
  G['P1-09'] = function (r) {
    const kind = r.pick(['auc', 'bioavailability', 'ionized']);
    if (kind === 'auc') {
      const d = r.pick([100, 200, 250, 400, 500, 600, 750, 1000]);
      const cl = r.step(1, 30, 0.5);
      const auc = d / cl;
      p1Half(auc, 2);
      return num({
        prompt: 'A single intravenous dose of ' + d + ' mg of ' + p1Drug(r) +
          ' is given to a patient whose clearance of the drug is ' + dose(cl, 1) +
          ' L/h. What is the area under the concentration-time curve from the dose to infinity? Give your answer to ' +
          'two decimal places.',
        answer: fx(auc, 2), tol: '0.005', unit: 'mg·h/L',
        hints: ['The area depends on the dose that reaches the circulation and on clearance, and on nothing else.',
          'AUC = dose ÷ clearance for an intravenous dose.'],
        why: 'AUC = ' + d + ' / ' + dose(cl, 1) + ' = ' + fx(auc, 2) +
          ' mg·h/L. Notice what is not in the equation: the volume of distribution and the half-life change the shape ' +
          'of the curve but not the area under it, so two patients with the same clearance and different volumes have ' +
          'the same exposure from the same dose, reached by different routes.',
        meta: { kind: 'auc', d: d, cl: cl, auc: auc },
      });
    }
    if (kind === 'bioavailability') {
      const dIv = r.pick([50, 100, 200]);
      const dOral = r.pick([100, 200, 250, 500]);
      const aucIv = r.step(10, 60, 0.5);
      const f = r.step(0.2, 0.95, 0.05);
      const aucOral = f * aucIv * dOral / dIv;
      // the oral area is printed to two decimals, so only keep draws where F read back from it lands on the key
      if (Math.abs((roundTo(aucOral, 2) / dOral) / (aucIv / dIv) - f) > 0.0003) again();
      p1Half(100 * f, 1);
      // the raw-area comparison is only a plausible wrong choice while it stays below 100%
      if (!(dOral >= dIv) || !(f * dOral / dIv < 0.98)) again();
      const wrong = [100 * aucOral / aucIv,                     // the two areas compared without correcting for dose
        100 * f * dIv / dOral,                                  // the dose correction applied upside down
        100 * (1 - f)]                                          // the share that never reached the circulation
        .map(function (v) { return roundTo(v, 1); });
      const vals = [roundTo(100 * f, 1)].concat(wrong);
      if (!spread(vals, 0.05)) again();
      return mc(r, {
        prompt: 'In a crossover study of ' + p1Drug(r) + ', an intravenous dose of ' + dIv +
          ' mg gave an area under the curve of ' + dose(aucIv, 1) + ' mg·h/L and an oral dose of ' + dOral +
          ' mg gave ' + fx(aucOral, 2) + ' mg·h/L. What is the absolute bioavailability of the oral dose, as a ' +
          'percentage to one decimal place?',
        right: fx(100 * f, 1) + '%',
        wrong: [fx(wrong[0], 1) + '%', fx(wrong[1], 1) + '%', fx(wrong[2], 1) + '%'],
        hints: ['The two doses differ, so the areas cannot be compared until each is put on a per-milligram footing.',
          'F = (AUC_oral ÷ dose_oral) ÷ (AUC_iv ÷ dose_iv).'],
        why: 'Per milligram, the oral dose gave ' + fx(aucOral / dOral, 4) + ' and the intravenous dose ' +
          fx(aucIv / dIv, 4) + ' mg·h/L per mg, so F = ' + fx(f, 3) + ', that is ' + fx(100 * f, 1) +
          '%. Comparing the raw areas gives ' + fx(wrong[0], 1) +
          '% and is the commonest error here. What the figure does not say is why: a bioavailability of ' +
          fx(100 * f, 0) + '% may come from incomplete absorption, from first-pass metabolism in the gut wall or the ' +
          'liver, or from both, and the three have different consequences for an interaction.',
        meta: { kind: 'bioavailability', dIv: dIv, dOral: dOral, aucIv: aucIv, aucOral: aucOral, f: f },
      });
    }
    // the fraction ionized from the Henderson-Hasselbalch equation
    const acid = r.pick([true, false]);
    const pka = r.step(3, 10, 0.1);
    const ph = r.pick([1.2, 2.0, 5.0, 6.0, 7.4, 8.0]);
    const ion = fractionIonized(pka, ph, acid);
    if (ion < 0.001 || ion > 0.999) again();
    p1Half(100 * ion, 2);
    return num({
      prompt: 'A weak ' + (acid ? 'acid' : 'base') + ' has a pK_a of ' + dose(pka, 1) +
        '. What percentage of it is ionized at pH ' + dose(ph, 1) + '? Give your answer to two decimal places.',
      answer: fx(100 * ion, 2), tol: '0.005', unit: '%',
      hints: ['Write the Henderson-Hasselbalch equation for ' + (acid ? 'an acid' : 'a base') +
          ': the ratio of ionized to un-ionized is 10^(' + (acid ? 'pH − pK_a' : 'pK_a − pH') + ').',
        'Then turn the ratio into a fraction of the whole: ratio ÷ (1 + ratio).'],
      why: 'For a weak ' + (acid ? 'acid' : 'base') + ', the ionized-to-un-ionized ratio is 10^(' +
        (acid ? dose(ph, 1) + ' − ' + dose(pka, 1) : dose(pka, 1) + ' − ' + dose(ph, 1)) + ') = ' +
        fx(Math.pow(10, acid ? ph - pka : pka - ph), 4) + ', and as a share of the whole that is ' +
        fx(100 * ion, 2) + '%. The rule behind it is worth carrying into the examination without the arithmetic: a ' +
        'weak acid is ionized above its pK_a and a weak base below it, and the un-ionized form is the one that crosses ' +
        'membranes, which is why pH changes alter absorption and renal reabsorption in opposite directions for the two.',
      meta: { kind: 'ionized', acid: acid, pka: pka, ph: ph, ionized: ion },
    });
  };

  // ---------- week 10: timed practice, the medication-use process ----------
  G['P1-10'] = function (r) {
    const kind = r.pick(['weightrate', 'pumprate', 'renal']);
    const kg = r.step(45, 130, 0.5);
    if (kind === 'weightrate') {
      const mcgKgMin = r.step(0.5, 20, 0.5);
      const concMgMl = r.pick([1, 2, 4, 8, 16]);
      const mlh = mcgKgMin * kg * 60 / 1000 / concMgMl;
      if (mlh < 0.5 || mlh > 300) again();
      p1Half(mlh, 2);
      return num({
        prompt: 'A patient weighing ' + fx(kg, 1) + ' kg is to receive ' + dose(mcgKgMin, 1) +
          ' micrograms per kilogram per minute of ' + p1Drug(r) + ', and the bag is ' + concMgMl +
          ' mg/mL. What pump rate does that need? Give your answer in millilitres an hour, to two decimal places.',
        answer: fx(mlh, 2), tol: '0.005', unit: 'mL/h',
        hints: ['Build the chain one unit at a time: micrograms a minute, then an hour, then milligrams, then millilitres.',
          'Write each factor as a fraction and cancel the units; the answer must come out in mL/h.'],
        why: dose(mcgKgMin, 1) + ' mcg/kg/min × ' + fx(kg, 1) + ' kg = ' + fx(mcgKgMin * kg, 1) +
          ' mcg/min, × 60 = ' + fmtc(mcgKgMin * kg * 60, 1) + ' mcg/h, ÷ 1,000 = ' +
          fx(mcgKgMin * kg * 60 / 1000, 3) + ' mg/h, ÷ ' + concMgMl + ' mg/mL = ' + fx(mlh, 2) +
          ' mL/h. Setting the chain out and cancelling the units is slower to write and faster to get right than a ' +
          'remembered formula, and it is the method that survives an unfamiliar unit on the examination.',
        meta: { kind: 'weightrate', kg: kg, mcgKgMin: mcgKgMin, concMgMl: concMgMl, mlh: mlh },
      });
    }
    if (kind === 'pumprate') {
      const mlh = r.step(2, 60, 0.5);
      const concMgMl = r.pick([1, 2, 4, 8, 16]);
      const mcgKgMin = mlh * concMgMl * 1000 / 60 / kg;
      if (mcgKgMin < 0.2 || mcgKgMin > 60) again();
      p1Half(mcgKgMin, 3);
      return num({
        prompt: 'A pump is running at ' + dose(mlh, 1) + ' mL/h with a bag of ' + p1Drug(r) + ' at ' + concMgMl +
          ' mg/mL, in a patient weighing ' + fx(kg, 1) +
          ' kg. What dose is that in micrograms per kilogram per minute? Give your answer to three decimal places.',
        answer: fx(mcgKgMin, 3), tol: '0.0005', unit: 'mcg/kg/min',
        hints: ['This is the previous calculation run backwards: start from the millilitres an hour.',
          'mL/h × mg/mL gives mg/h; then to micrograms, then per minute, then per kilogram.'],
        why: dose(mlh, 1) + ' mL/h × ' + concMgMl + ' mg/mL = ' + fx(mlh * concMgMl, 2) + ' mg/h, × 1,000 = ' +
          fmtc(mlh * concMgMl * 1000, 0) + ' mcg/h, ÷ 60 = ' + fx(mlh * concMgMl * 1000 / 60, 2) + ' mcg/min, ÷ ' +
          fx(kg, 1) + ' kg = ' + fx(mcgKgMin, 3) +
          ' mcg/kg/min. Checking a running infusion in this direction is a real task, not an exercise: it is how a ' +
          'pharmacist confirms that what the pump is doing matches what the order says, and a tenfold error in a bag ' +
          'concentration shows up here immediately.',
        meta: { kind: 'pumprate', kg: kg, mlh: mlh, concMgMl: concMgMl, mcgKgMin: mcgKgMin },
      });
    }
    // a renally adjusted dose from a stated table
    const age = r.int(30, 92);
    const scr = r.step(0.8, 3.5, 0.05);
    const female = r.pick([true, false]);
    const cc = crcl(age, kg, scr, female);
    if (cc < 10 || cc > 120) again();
    const normal = r.pick([250, 400, 500, 750, 1000]);
    const band = cc >= 50 ? 1 : cc >= 30 ? 0.5 : 0.25;
    const newDose = normal * band;
    p1Half(newDose, 1);
    const wrong = [normal * (cc >= 50 ? 0.5 : cc >= 30 ? 0.25 : 1), normal * (band === 1 ? 0.25 : band * 2), normal - newDose]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(newDose, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A ' + age + '-year-old ' + (female ? 'woman' : 'man') + ' weighing ' + fx(kg, 1) +
        ' kg has a serum creatinine of ' + fx(scr, 2) + ' mg/dL. For this problem, estimate creatinine clearance ' +
        'with Cockcroft-Gault on the actual body weight, and use this table: at 50 mL/min or above give the usual ' +
        'dose of ' + normal + ' mg, from 30 to 49 mL/min give half of it, and below 30 mL/min give a quarter. What ' +
        'dose does the table give, to the nearest 0.1 mg?',
      right: fmtc(newDose, 1) + ' mg',
      wrong: [fmtc(wrong[0], 1) + ' mg', fmtc(wrong[1], 1) + ' mg', fmtc(wrong[2], 1) + ' mg'],
      hints: ['Estimate the clearance first; the table cannot be read until you have it.',
        'CrCl = (140 − age) × weight ÷ (72 × SCr), × 0.85 for a woman.'],
      why: 'CrCl = (140 − ' + age + ') × ' + fx(kg, 1) + ' / (72 × ' + fx(scr, 2) + ')' +
        (female ? ' × 0.85' : '') + ' = ' + fx(cc, 1) + ' mL/min, which falls in the ' +
        (cc >= 50 ? '50 mL/min or above' : cc >= 30 ? '30 to 49 mL/min' : 'below 30 mL/min') + ' band, so the dose is ' +
        fmtc(newDose, 1) + ' mg. Two things decide the answer and both are worth checking twice: which weight the ' +
        'estimate uses, and which side of a band boundary the result falls on, since a clearance of ' + fx(cc, 1) +
        ' mL/min is close enough to a boundary in many patients that a small change in creatinine moves the dose.',
      meta: { kind: 'renal', age: age, kg: kg, scr: scr, female: female, crcl: cc, normal: normal,
        band: band, newDose: newDose },
    });
  };

  // ---------- week 11: practice examination on the first two domains ----------
  G['P1-11'] = function (r) {
    const kind = r.pick(['profile', 'strength', 'exposure']);
    if (kind === 'profile') {
      const kg = r.step(8, 40, 0.5);
      const mgKgDose = r.step(5, 25, 0.5);
      const times = r.pick([2, 3, 4]);
      const conc = r.pick([125, 200, 250, 400]);     // mg per 5 mL
      const each = mgKgDose * kg;
      const ml = each / (conc / 5);
      if (ml < 1 || ml > 30) again();
      p1Half(each, 1); p1Half(ml, 2); p1Half(each * times, 1);
      return tb({
        prompt: 'A child weighing ' + fx(kg, 1) + ' kg is prescribed ' + dose(mgKgDose, 1) + ' mg/kg a dose, ' +
          (times === 2 ? 'twice' : times + ' times') + ' a day, of a suspension labelled ' + conc +
          ' mg per 5 mL. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Milligrams in each dose (mg)', { v: roundTo(each, 2), tol: 0.005 }],
          ['Millilitres in each dose (mL)', { v: roundTo(ml, 2), tol: 0.005 }],
          ['Milligrams the child receives each day (mg)', { v: roundTo(each * times, 2), tol: 0.005 }]],
        hints: ['This order is mg/kg a dose, not mg/kg a day: read that line before anything else.',
          'Turn the label into mg/mL, then convert the dose.'],
        why: 'Each dose is ' + dose(mgKgDose, 1) + ' × ' + fx(kg, 1) + ' = ' + fx(each, 2) +
          ' mg. The suspension is ' + conc + '/5 = ' + fx(conc / 5, 1) + ' mg/mL, so each dose is ' + fx(each, 2) +
          ' / ' + fx(conc / 5, 1) + ' = ' + fx(ml, 2) + ' mL, and the day comes to ' + fx(each, 2) + ' × ' + times +
          ' = ' + fx(each * times, 2) + ' mg, which is ' + fx(mgKgDose * times, 1) +
          ' mg/kg/day. Reading "a dose" as "a day" or the reverse is among the most frequent paediatric errors, and ' +
          'the habit that prevents it is to restate the order in both forms, as this table does, before dispensing.',
        meta: { kind: 'profile', kg: kg, mgKgDose: mgKgDose, times: times, conc: conc, each: each, ml: ml },
      });
    }
    if (kind === 'strength') {
      const ratio = r.pick([1000, 2000, 5000, 10000, 50000]);
      const mlWanted = r.step(0.1, 10, 0.1);
      const mgIn = mlWanted * (1000 / ratio);
      p1Half(mgIn, 3);
      return num({
        prompt: 'A solution of ' + p1Drug(r) + ' is labelled 1:' + fmtc(ratio, 0) +
          ' w/v. How many milligrams of the drug are in ' + dose(mlWanted, 1) +
          ' mL? Give your answer to three decimal places.',
        answer: fx(mgIn, 3), tol: '0.0005', unit: 'mg',
        hints: ['A ratio strength w/v means 1 g in that many millilitres.',
          'Convert the gram to milligrams before the proportion, or convert at the end: either works if you do it once.'],
        why: '1:' + fmtc(ratio, 0) + ' w/v is 1 g in ' + fmtc(ratio, 0) + ' mL, that is ' + fmtc(1000, 0) +
          ' mg in ' + fmtc(ratio, 0) + ' mL, so ' + dose(mlWanted, 1) + ' mL holds ' + dose(mlWanted, 1) + ' × ' +
          fmtc(1000, 0) + ' / ' + fmtc(ratio, 0) + ' = ' + fx(mgIn, 3) + ' mg. That is also ' +
          fx(100 / ratio, 4) + '% w/v or ' + fx(1000 / ratio, 3) +
          ' mg/mL. Ratio strengths are a trap worth rehearsing because the larger number is the weaker product, which ' +
          'is the opposite of a percentage, and because epinephrine and similar products have appeared on labels in ' +
          'both forms.',
        meta: { kind: 'strength', ratio: ratio, mlWanted: mlWanted, mg: mgIn },
      });
    }
    // comparing exposure between two regimens of the same drug
    const cl = r.step(2, 20, 0.5);
    const d1 = r.pick([250, 500, 750, 1000]);
    const tau1 = r.pick([6, 8, 12, 24]);
    const d2 = r.pick([250, 500, 750, 1000, 1500]);
    const tau2 = r.pick([6, 8, 12, 24]);
    const auc1 = d1 * 24 / tau1 / cl, auc2 = d2 * 24 / tau2 / cl;
    if (Math.abs(auc1 - auc2) < Math.max(auc1, auc2) * 0.1) again();
    const change = 100 * (auc2 - auc1) / auc1;
    p1Half(Math.abs(change), 1);
    const wrong = [100 * (d2 - d1) / d1, 100 * (auc1 - auc2) / auc2, change / 2]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(change, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A patient on ' + p1Drug(r) + ' is changed from ' + d1 + ' mg every ' + tau1 + ' hours to ' + d2 +
        ' mg every ' + tau2 + ' hours, with no change in clearance, which is ' + dose(cl, 1) +
        ' L/h. By what percentage does the area under the curve over 24 hours change? Give your answer to one decimal ' +
        'place, with a minus sign for a fall.',
      right: fx(change, 1) + '%',
      wrong: [fx(wrong[0], 1) + '%', fx(wrong[1], 1) + '%', fx(wrong[2], 1) + '%'],
      hints: ['The 24-hour area depends on the amount given in 24 hours and on clearance.',
        'Work out each regimen\u2019s daily dose first; the clearance then cancels out of the comparison.'],
      why: 'The first regimen gives ' + fmtc(d1 * 24 / tau1, 0) + ' mg a day and the second ' +
        fmtc(d2 * 24 / tau2, 0) + ' mg a day, so the areas are ' + fx(auc1, 1) + ' and ' + fx(auc2, 1) +
        ' mg·h/L, a change of ' + fx(change, 1) + '%. Because clearance is unchanged it cancels, so the comparison is ' +
        'really between the two daily amounts: comparing the dose sizes alone, which gives ' + fx(wrong[0], 1) +
        '%, ignores the change of interval and is wrong whenever the interval moves. The peak and trough do change, ' +
        'and for a drug whose effect follows the peak or the time above a concentration that matters as much as the ' +
        'area does.',
      meta: { kind: 'exposure', cl: cl, d1: d1, tau1: tau1, d2: d2, tau2: tau2, auc1: auc1, auc2: auc2, change: change },
    });
  };

  // ---------- week 12: error analysis and targeted review ----------
  G['P1-12'] = function (r) {
    const kind = r.pick(['score', 'weighted', 'gap']);
    if (kind === 'score') {
      const total = r.pick([40, 50, 60, 75, 80, 100, 120]);
      const right = r.int(Math.floor(total * 0.4), total - 1);
      const pct = 100 * right / total;
      p1Half(pct, 2);
      return tb({
        prompt: 'On a practice set of ' + total + ' questions a candidate answered ' + right +
          ' correctly. Complete the table; give every value to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Percentage correct (%)', { v: roundTo(pct, 2), tol: 0.005 }],
          ['Percentage incorrect (%)', { v: roundTo(100 - pct, 2), tol: 0.005 }],
          ['Questions missed', { v: total - right, tol: 0.005 }]],
        hints: ['A percentage correct is the correct answers over the questions asked.',
          'The two percentages must add to 100, which is the quickest check on both.'],
        why: right + '/' + total + ' = ' + fx(pct, 2) + '% correct, so ' + fx(100 - pct, 2) + '% wrong, that is ' +
          (total - right) + ' questions. A single percentage is a weak diagnosis: ' + (total - right) +
          ' missed questions spread evenly across the content mean something quite different from the same number ' +
          'clustered in one domain, and the useful next step is to sort the missed items by domain and by cause, ' +
          'separating what was not known from what was known and misread.',
        meta: { kind: 'score', total: total, right: right, pct: pct },
      });
    }
    if (kind === 'weighted') {
      const w = [0.25, 0.25, 0.4, 0.05, 0.05];
      const scores = w.map(function () { return r.step(0.4, 0.95, 0.01); });
      let overall = 0;
      for (let i = 0; i < w.length; i++) overall += w[i] * scores[i];
      p1Half(100 * overall, 2);
      return num({
        prompt: 'For this problem, take the five domains of the content outline as weighing ' +
          w.map(function (x) { return fx(100 * x, 0) + '%'; }).join(', ') +
          ' of the scored questions. A candidate scores ' +
          scores.map(function (x) { return fx(100 * x, 0) + '%'; }).join(', ') +
          ' on them in that order. What is the weighted overall percentage? Give your answer to two decimal places.',
        answer: fx(100 * overall, 2), tol: '0.005', unit: '%',
        hints: ['A weighted average multiplies each score by its share, not by 1/5.',
          'The weights add to 1, so the weighted scores add straight to the answer.'],
        why: w.map(function (x, i) { return fx(100 * x, 0) + '% × ' + fx(100 * scores[i], 0) + '%'; }).join(' + ') +
          ' = ' + fx(100 * overall, 2) + '%. The plain average of the five scores is ' +
          fx(100 * scores.reduce(function (s, x) { return s + x; }, 0) / 5, 2) +
          '%, which weights a domain worth a twentieth of the paper as heavily as one worth two fifths of it. That is ' +
          'the practical lesson for revision: an hour spent on the heaviest domain moves the overall figure several ' +
          'times as far as an hour spent on the lightest.',
        meta: { kind: 'weighted', weights: w, scores: scores, overall: overall },
      });
    }
    // how many of the remaining questions must be right to reach a target
    const total = r.pick([100, 120, 150, 180, 200, 225]);
    const done = r.pick([30, 40, 50, 60, 80, 100]);
    if (done >= total) again();
    const rightSoFar = r.int(Math.floor(done * 0.3), done - 1);
    const target = r.step(0.6, 0.9, 0.05);
    const need = target * total - rightSoFar;
    const remaining = total - done;
    if (need <= 0 || need > remaining) again();
    p1Half(need, 1);
    const wrong = [target * remaining, target * total, remaining - need]
      .map(function (v) { return roundTo(v, 1); });
    const vals = [roundTo(need, 1)].concat(wrong);
    if (!spread(vals, 0.05)) again();
    return mc(r, {
      prompt: 'A candidate is ' + done + ' questions into a ' + total + '-question practice examination and has ' +
        rightSoFar + ' of them right. To finish with ' + fx(100 * target, 0) +
        '% of the whole paper correct, how many of the remaining ' + (total - done) +
        ' questions must be right? Give your answer to one decimal place.',
      right: fmtc(need, 1) + ' questions',
      wrong: [fmtc(wrong[0], 1) + ' questions', fmtc(wrong[1], 1) + ' questions', fmtc(wrong[2], 1) + ' questions'],
      hints: ['Work out how many correct answers the whole paper needs for that percentage.',
        'Then take off the ones already banked.'],
      why: fx(100 * target, 0) + '% of ' + total + ' is ' + fx(target * total, 1) + ' questions, and ' + rightSoFar +
        ' are already right, so ' + fx(target * total, 1) + ' − ' + rightSoFar + ' = ' + fmtc(need, 1) +
        ' of the remaining ' + (total - done) + ' must be right, a rate of ' +
        fx(100 * need / (total - done), 1) + '% from here. Applying the target to the remaining questions instead, ' +
        'which gives ' + fmtc(wrong[0], 1) + ', ignores how the first ' + done +
        ' went. The arithmetic is also a fair picture of the real examination, where questions are answered in order ' +
        'with no going back, so each answer is final when it is given.',
      meta: { kind: 'gap', total: total, done: done, rightSoFar: rightSoFar, target: target, need: need,
        remaining: remaining },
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
