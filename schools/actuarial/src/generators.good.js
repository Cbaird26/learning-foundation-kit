(function (root) {
  'use strict';

  /* Actuarial Science Learning Foundation: fresh exam-style problems for Probability for risk and insurance (C5),
     Theory of interest (C7), Long-term actuarial mathematics (A1) and Short-term actuarial mathematics (A2).
     Every number is computed in code, and every person, company and policy is invented for practice.
     ToEGen.make('C7-04', seed) returns an item in the shape graded by ToEChecker.grade (num, table or mc).
     Conventions (the same as the courses' own items): rates are annual effective unless a prompt says otherwise; level
     payments are at the end of each period unless a prompt says at the start; insurance benefits are paid at the end of
     the year of death unless a prompt says otherwise; the Standard Ultimate Life Table (SULT) is Makeham's law with
     A = 0.00022, B = 0.0000027, c = 1.124 and l_20 = 100,000 at 5% interest; fractional ages follow UDD unless a prompt
     says otherwise; every table value, normal probability and critical value a hand computation needs is in the prompt.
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

  // ---------- statistics ----------
  const sum = function (xs) { return xs.reduce(function (a, b) { return a + b; }, 0); };
  const mean = function (xs) { return sum(xs) / xs.length; };
  function variance(xs) { const m = mean(xs); return sum(xs.map(function (x) { return (x - m) * (x - m); })) / (xs.length - 1); }
  const sd = function (xs) { return Math.sqrt(variance(xs)); };
  function median(xs) { const s = xs.slice().sort(function (a, b) { return a - b; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
  function pearson(x, y) {
    const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); syy += (y[i] - my) * (y[i] - my); }
    return { r: sxy / Math.sqrt(sxx * syy), sxy: sxy, sxx: sxx, syy: syy, mx: mx, my: my };
  }
  // log-gamma (Lanczos), regularized incomplete beta and gamma, as in the site's psystats module
  function lgamma(x) {
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    let a = c[0];
    const t = x + g + 0.5;
    for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(a, b, x) {
    const tiny = 1e-300, qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let h = d;
    for (let m = 1; m < 400; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      const de = d * c;
      h *= de;
      if (Math.abs(de - 1) < 1e-15) break;
    }
    return h;
  }
  function betainc(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function gammaincLower(a, x) {
    if (x <= 0) return 0;
    const gln = lgamma(a);
    if (x < a + 1) {
      let ap = a, tot = 1 / a, del = 1 / a;
      for (let i = 0; i < 1000; i++) { ap += 1; del *= x / ap; tot += del; if (Math.abs(del) < Math.abs(tot) * 1e-16) break; }
      return tot * Math.exp(-x + a * Math.log(x) - gln);
    }
    const tiny = 1e-300;
    let b = x + 1 - a, c = 1 / tiny, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
      c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      const de = d * c;
      h *= de;
      if (Math.abs(de - 1) < 1e-16) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - gln) * h;
  }
  const normCdf = function (z) { const p = 0.5 * gammaincLower(0.5, z * z / 2); return z >= 0 ? 0.5 + p : 0.5 - p; };
  function tCdf(t, df) { const tail = 0.5 * betainc(df / 2, 0.5, df / (df + t * t)); return t > 0 ? 1 - tail : tail; }
  const chi2Cdf = function (x, df) { return x <= 0 ? 0 : gammaincLower(df / 2, x / 2); };
  const fCdf = function (x, d1, d2) { return x <= 0 ? 0 : betainc(d1 / 2, d2 / 2, d1 * x / (d1 * x + d2)); };
  function bisect(f, p, lo, hi) { for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(mid) < p) lo = mid; else hi = mid; } return (lo + hi) / 2; }
  const tCrit = function (df, alpha) { return bisect(function (x) { return tCdf(x, df); }, 1 - (alpha || 0.05) / 2, 0, 1e4); };
  const chi2Crit = function (df) { return bisect(function (x) { return chi2Cdf(x, df); }, 0.95, 0, 1e4); };
  const fCrit = function (d1, d2) { return bisect(function (x) { return fCdf(x, d1, d2); }, 0.95, 0, 1e4); };

  // ---------- formatting ----------
  const r2 = function (x) { return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 100) / 100; };
  const r3 = function (x) { return Math.round((x + (x >= 0 ? 1e-10 : -1e-10)) * 1000) / 1000; };
  const r4 = function (x) { return Math.round((x + (x >= 0 ? 1e-11 : -1e-11)) * 10000) / 10000; };
  const f2 = function (x) { return (x < 0 ? '-' : '') + Math.abs(r2(x)).toFixed(2); };
  const f3 = function (x) { return Math.abs(r3(x)).toFixed(3); };
  const prob = function (p) { return f4nz(p); };                    // .8413 (APA: no leading zero)
  function f4nz(p) { const s = r4(p).toFixed(4); return s.replace(/^0\./, '.'); }
  const list = function (xs) { return xs.join(', '); };
  const tex = function (s) { return '$' + s + '$'; };
  // the tolerance for an answer rounded to two decimals, wide enough for rounding of intermediate steps
  const TOL2 = '0.011';
  // a tolerance wide enough for a learner who rounds intermediate results to two decimals along the way
  const pathTol = function (exact, alt, base) { return r3(Math.max(base, Math.abs(exact - alt) + 0.006)); };
  function num(o) {
    return { type: 'num', prompt: o.prompt, answer: String(o.answer), tol: o.tol || TOL2, unit: o.unit || '', hints: o.hints, solution: o.why, $m: o.meta };
  }
  // a worksheet. rows: arrays of cells, each a text or {v: number, tol} for a blank the learner fills in
  function tb(o) {
    const grid = [], answer = [], tols = [];
    o.rows.forEach(function (row) {
      grid.push(row.map(function (c) {
        if (c !== null && typeof c === 'object') {
          answer.push(c.v); tols.push(c.tol != null ? c.tol : 0.011);
          return { k: answer.length - 1 };
        }
        return { t: String(c) };
      }));
    });
    return { type: 'table', prompt: o.prompt, header: o.header, grid: grid, answer: answer, tols: tols, hints: o.hints, solution: o.why, $m: o.meta };
  }
  function mc(r, o) {
    const choices = r.shuffle([o.right].concat(o.wrong));
    return { type: 'mc', prompt: o.prompt, choices: choices, answer: choices.indexOf(o.right), hints: o.hints, solution: o.why, $m: o.meta };
  }


  // ---------- numbers and money in actuarial text ----------
  // round half away from zero to d decimals (with a nudge for binary representation)
  function roundTo(x, d) {
    const k = Math.pow(10, d), s = x < 0 ? -1 : 1;
    return s * Math.round((Math.abs(x) + 1e-9) * k) / k;
  }
  // fixed decimals without thousands separators: fx(0.123456, 4) = '0.1235'
  function fx(x, d) { const y = roundTo(x, d); return (y === 0 ? 0 : y).toFixed(d); }
  const f4 = function (x) { return fx(x, 4); };
  const f5 = function (x) { return fx(x, 5); };
  const f6 = function (x) { return fx(x, 6); };
  // thousands separators: fmtc(1234567.891) = '1,234,567.89'; fmtc(98576.43, 1) = '98,576.4'
  function fmtc(x, d) {
    d = d == null ? 2 : d;
    const y = roundTo(x, d);
    const parts = Math.abs(y).toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (y < 0 ? '-' : '') + parts.join('.');
  }
  // money in text: usd(1250) = '\\$1,250.00' in JS source, which the page shows as $1,250.00; usd(1250, 0) = '\\$1,250'
  function usd(x, d) { return (roundTo(x, d == null ? 2 : d) < 0 ? '-' : '') + '\\$' + fmtc(Math.abs(x), d == null ? 2 : d); }
  // a number inside math, with TeX-safe thousands separators: tnum(1234.5, 2) = '1{,}234.50'
  function tnum(x, d) { return fmtc(x, d == null ? 2 : d).replace(/,/g, '{,}'); }
  // percents: pct(0.0525) = '5.25%' in text; tpct(0.0525) = '5.25\\%' inside math (a bare % starts a TeX comment)
  function pct(x, d) { return fx(100 * x, d == null ? 2 : d) + '%'; }
  function tpct(x, d) { return fx(100 * x, d == null ? 2 : d) + '\\%'; }

  // true when every pair of values differs by at least rel (relative) and 1e-4 (absolute); check numeric mc choices
  // with it before building them, and call again() when it fails
  function spread(vals, rel) {
    rel = rel == null ? 0.005 : rel;
    for (let a = 0; a < vals.length; a++) for (let b = a + 1; b < vals.length; b++)
      if (!(Math.abs(vals[a] - vals[b]) >= Math.max(1e-4, rel * Math.max(Math.abs(vals[a]), Math.abs(vals[b]))))) return false;
    return true;
  }

  // ---------- interest ----------
  function aImm(n, i) { return i === 0 ? n : (1 - Math.pow(1 + i, -n)) / i; }          // a-angle-n at i
  function aDue(n, i) { return i === 0 ? n : aImm(n, i) * (1 + i); }                   // a-double-dot-angle-n
  function sImm(n, i) { return i === 0 ? n : (Math.pow(1 + i, n) - 1) / i; }
  function sDue(n, i) { return i === 0 ? n : sImm(n, i) * (1 + i); }
  function dOf(i) { return i / (1 + i); }
  function deltaOf(i) { return Math.log(1 + i); }
  function effFromNominal(im, m) { return Math.pow(1 + im / m, m) - 1; }               // i from i^(m)
  function nominalFromEff(i, m) { return m * (Math.pow(1 + i, 1 / m) - 1); }          // i^(m) from i
  function effFromNominalD(dm, m) { return Math.pow(1 - dm / m, -m) - 1; }             // i from d^(m)
  function Ia(n, i) { return (aDue(n, i) - n * Math.pow(1 + i, -n)) / i; }             // (Ia)-angle-n: 1, 2, ..., n at the ends
  function Da(n, i) { return (n - aImm(n, i)) / i; }                                    // (Da)-angle-n: n, n-1, ..., 1

  // ---------- life tables ----------
  // a life table from integer-age l values starting at age x0; l is 0 beyond the last age given
  function lifeTable(x0, lx) {
    const L = function (x) { const k = x - x0; return k < 0 ? NaN : k < lx.length ? lx[k] : 0; };
    const top = function (x, n) { const t = x0 + lx.length - x; return n == null ? t : Math.min(n, t); };
    const T = {
      x0: x0, omega: x0 + lx.length, l: L,
      p: function (x, t) { return L(x + (t == null ? 1 : t)) / L(x); },               // t p x
      q: function (x, t) { return 1 - T.p(x, t == null ? 1 : t); },                    // t q x
      d: function (x) { return L(x) - L(x + 1); },
      e: function (x, n) { let s = 0; for (let k = 1; k <= top(x, n); k++) s += T.p(x, k); return s; },   // curtate e_x (or n-year temporary)
      E: function (x, n, i) { return Math.pow(1 + i, -n) * T.p(x, n); },                // n E x
      Aterm: function (x, n, i) {                                                       // A^1_{x:n} (whole life when n is null), end of year of death
        let s = 0; const lx0 = L(x);
        for (let k = 0; k < top(x, n); k++) s += Math.pow(1 + i, -(k + 1)) * (L(x + k) - L(x + k + 1)) / lx0;
        return s;
      },
      A: function (x, i) { return T.Aterm(x, null, i); },
      Aendow: function (x, n, i) { return T.Aterm(x, n, i) + T.E(x, n, i); },          // A_{x:n}
      adue: function (x, i, n) {                                                        // a-double-dot_x (or the n-year temporary)
        let s = 0;
        for (let k = 0; k < top(x, n); k++) s += Math.pow(1 + i, -k) * T.p(x, k);
        return s;
      },
    };
    return T;
  }
  // the Standard Ultimate Life Table: integer ages 20 to 130 (l = 0 from 131), values as in the SOA's table at 5%
  const SULT = (function () {
    const A = 0.00022, B = 2.7e-6, c = 1.124, lnc = Math.log(c), lx = [];
    for (let x = 20; x <= 130; x++) lx.push(100000 * Math.exp(-A * (x - 20) - B * Math.pow(c, 20) * (Math.pow(c, x - 20) - 1) / lnc));
    return lifeTable(20, lx);
  })();

  // ---------- the normal distribution ----------
  // the standard normal quantile (Acklam's rational approximation polished with two Newton steps)
  function normInv(p) {
    if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const e = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const tailQ = function (q) { return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((e[0] * q + e[1]) * q + e[2]) * q + e[3]) * q + 1); };
    let x;
    if (p < 0.02425) x = tailQ(Math.sqrt(-2 * Math.log(p)));
    else if (p > 1 - 0.02425) x = -tailQ(Math.sqrt(-2 * Math.log(1 - p)));
    else {
      const q = p - 0.5, t = q * q;
      x = (((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) * q / (((((b[0] * t + b[1]) * t + b[2]) * t + b[3]) * t + b[4]) * t + 1);
    }
    for (let k = 0; k < 2; k++) x -= (normCdf(x) - p) * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
    return x;
  }
  // what the exam's normal table shows: z rounded to two decimals, Phi(z) to four decimals
  function phiTable(z) { return r4(normCdf(roundTo(z, 2))); }


  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _stats: { mean: mean, sd: sd, median: median, pearson: pearson, normCdf: normCdf, normInv: normInv, phiTable: phiTable, tCdf: tCdf, tCrit: tCrit, chi2Crit: chi2Crit, fCrit: fCrit },
    _act: { spread: spread, roundTo: roundTo, fx: fx, fmtc: fmtc, usd: usd, tnum: tnum, pct: pct, tpct: tpct, aImm: aImm, aDue: aDue, sImm: sImm, sDue: sDue,
      dOf: dOf, deltaOf: deltaOf, effFromNominal: effFromNominal, nominalFromEff: nominalFromEff, effFromNominalD: effFromNominalD,
      Ia: Ia, Da: Da, lifeTable: lifeTable, SULT: SULT } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
