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
