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


  // ===== Actuarial Science Learning Foundation: fresh problems for A1 (Long-term) and A2 (Short-term actuarial mathematics) =====
  // ---------- helpers (every name starts with fa) ----------
  const faFirst = ['Dana', 'Marcus', 'Priya', 'Owen', 'Lena', 'Tomas', 'Mei', 'Amara', 'Hector', 'Sofia', 'Kwame', 'Ingrid', 'Rafael', 'Yuki', 'Noor', 'Elias', 'Camila', 'Dmitri', 'Fatima', 'Jonas'];
  const faLast = ['Whitfield', 'Ortega', 'Raman', 'Castillo', 'Brooks', 'Alvarez', 'Lin', 'Okafor', 'Lindqvist', 'Tanaka', 'Haddad', 'Novak', 'Mensah', 'Ferreira', 'Kowalski', 'Bianchi', 'Nakamura', 'Sullivan', 'Adeyemi', 'Petrov'];
  const faCos = ['Bayview Mutual', 'Granite Peak Life', 'Meridian Assurance', 'Harbor Point Life', 'Cedar Ridge Assurance', 'Lakeshore Mutual', 'Summit Trail Insurance', 'Redwood Fidelity Life', 'Northgate Assurance', 'Silverbrook Insurance', 'Evergreen Life', 'Copperfield Mutual'];
  const faCosP = ['Bayview Mutual', 'Granite Peak Mutual', 'Meridian Casualty', 'Harbor Point Casualty', 'Cedar Ridge Assurance', 'Lakeshore Mutual', 'Summit Trail Insurance', 'Redwood Casualty', 'Northgate Casualty', 'Silverbrook Insurance', 'Evergreen Casualty', 'Copperfield Mutual'];
  function faName(r) { return r.pick(faFirst) + ' ' + r.pick(faLast); }
  function faCo(r) { return r.pick(faCos); }
  function faCoP(r) { return r.pick(faCosP); }
  function faM(s) { return '$' + s + '$'; }
  function faAng(n) { return '\\angl{' + n + '}'; }
  // a tolerance (as a string) that covers the key and the listed alternative answers, within what the test allows
  function faTolOf(key, alts, base) {
    let t = base;
    (alts || []).forEach(function (a) { t = Math.max(t, Math.abs(key - a) + base / 2); });
    if (t > Math.max(0.0015, 0.005 * Math.abs(key)) + 1e-12 && !(Number.isInteger(key) && t <= 0.5)) again();
    return String(Math.round(t * 1e7) / 1e7);
  }
  const faR5 = function (x) { return roundTo(x, 5); };
  function faPos(x) { if (!(x > 0)) again(); return x; }
  // SULT values as the SOA prints them (5%): l to one decimal, q to six, annuity-due to four, insurance to five, nE_x to five
  function faSV(x) {
    return { l: roundTo(SULT.l(x), 1), q: roundTo(SULT.q(x), 6), a: roundTo(SULT.adue(x, 0.05), 4), A: roundTo(SULT.A(x, 0.05), 5), A2: roundTo(SULT.A(x, 0.1025), 5) };
  }
  function faEn(x, n) { return roundTo(SULT.E(x, n, 0.05), 5); }
  const faAgeA = function (x) { return 'A_{' + x + '}'; };
  const faAgeD = function (x) { return '\\ddot{a}_{' + x + '}'; };
  // money to the nearest dollar: key and tolerance
  const faDollarTol = '0.5';
  function faPlainList(xs) { return xs.join(', '); }
  // a markdown table
  function faTable(header, rows) {
    return '\n\n| ' + header.join(' | ') + ' |\n|' + header.map(function () { return '---:'; }).join('|') + '|\n' + rows.map(function (rw) { return '| ' + rw.join(' | ') + ' |'; }).join('\n') + '\n\n';
  }
  // the mc builder: the right choice and four wrong ones as strings, checked for separation by the caller
  function faMcVals(vals) {
    if (!spread(vals, 0.005)) again();
    if (vals.every(function (v) { return Math.abs(v) < 1; })) { for (let a = 0; a < vals.length; a++) for (let b = a + 1; b < vals.length; b++) if (Math.abs(vals[a] - vals[b]) < 2.5e-4) again(); }
  }

  // ===================== A1-01 =====================
  G['A1-01'] = function (r) {
    const kind = r.pick(['db-pension', 'disability-epv', 'dc-replacement']);
    const who = faName(r), co = faCo(r);
    if (kind === 'db-pension') {
      const n = r.int(18, 34), acc = r.pick([0.015, 0.016, 0.0175, 0.018, 0.02]);
      const s1 = r.int(460, 900) * 100, s2 = s1 + r.int(8, 30) * 100, s3 = s2 + r.int(8, 30) * 100;
      const early = r.int(1, 4), red = r.pick([0.04, 0.05, 0.06]), cola = r.pick([0.01, 0.015, 0.02, 0.025]), k = r.int(3, 6);
      const fas = (s1 + s2 + s3) / 3;
      const key = r2(acc * n * fas * (1 - red * early) * Math.pow(1 + cola, k - 1));
      const alt = r2(acc * n * r2(fas) * (1 - red * early) * Math.pow(1 + cola, k - 1));
      const unred = acc * n * fas, red1 = unred * (1 - red * early);
      return num({
        prompt: who + ' retires from ' + co + ' with ' + n + ' years of service, ' + early + (early === 1 ? ' year' : ' years') + ' before the plan\'s normal retirement age. The plan is a defined benefit plan: at normal retirement age it pays an annual pension of ' + pct(acc, 2) +
          ' of final average salary for each year of service, where final average salary is the average of the last three years\' salaries (' + usd(s1, 0) + ', ' + usd(s2, 0) + ' and ' + usd(s3, 0) + '). For early retirement the pension is reduced by ' + pct(red, 0) +
          ' of the unreduced pension for each year of early retirement (a simple reduction). The pension is paid annually in advance for life, and each payment after the first is ' + pct(cola, 1) + ' larger than the one before. Find the pension payment made at the start of year ' + k + ' of retirement, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['First find the final average salary and the unreduced pension: accrual rate × years of service × final average salary.',
          'Reduce for early retirement (a simple reduction), then increase the first payment by the annual increase for ' + (k - 1) + ' years.'],
        why: 'The final average salary is (' + usd(s1, 0) + ' + ' + usd(s2, 0) + ' + ' + usd(s3, 0) + ')/3 = ' + usd(fas) + '. The unreduced pension is ' + pct(acc, 2) + ' × ' + n + ' × ' + usd(fas) + ' = ' + usd(unred) +
          '. The early retirement reduction is ' + pct(red * early, 0) + ' (' + early + ' × ' + pct(red, 0) + '), so the first payment is ' + usd(unred) + ' × ' + fx(1 - red * early, 2) + ' = ' + usd(red1) + '. Payment ' + k + ' is ' + (k - 1) + ' increases later: ' + usd(red1) + ' × ' + faM(fx(1 + cola, 3) + '^{' + (k - 1) + '}') + ' = ' + usd(key) + '.',
        meta: { kind: kind, n: n, acc: acc, sal: [s1, s2, s3], early: early, red: red, cola: cola, k: k },
      });
    }
    if (kind === 'disability-epv') {
      const M = r.int(10, 40) * 100, i = r.int(35, 60) / 1000, cnt = r.int(20, 80) * 50;
      const p1 = r.int(8, 15) / 1000, p2 = p1 + r.int(3, 8) / 1000, p3 = p2 + r.int(3, 8) / 1000, p4 = p3 + r.int(2, 6) / 1000;
      const ps = [p1, p2, p3, p4], v = 1 / (1 + i);
      const per = 12 * M * (p2 * v * v + p3 * v * v * v + p4 * Math.pow(v, 4));
      const key = r2(cnt * per);
      return num({
        prompt: co + ' sells a disability income policy that pays ' + usd(M, 0) + ' a month while the insured is disabled, after a one-year elimination period, with coverage lasting four years in all. To keep the model simple, the benefit for each of years 2, 3 and 4 is 12 × ' + usd(M, 0) +
          ', paid at the end of that year only if the insured is disabled at that time; no benefit is paid for year 1 because of the elimination period. The probabilities that an insured is disabled at the ends of years 1, 2, 3 and 4 are ' +
          ps.map(function (p) { return fx(p, 3); }).join(', ') + ' respectively. At an annual effective rate of ' + pct(i, 1) + ', find the expected present value of the benefits for a block of ' + fmtc(cnt, 0) + ' identical policies, to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['Each policy\'s expected present value is the annual benefit times the sum, over the years that pay, of ' + faM('\\Pr(\\text{disabled at the end of year } k)\\,v^k') + '.',
          'Year 1 pays nothing because of the elimination period. Multiply the result for one policy by the number of policies.'],
        why: 'The annual benefit is 12 × ' + usd(M, 0) + ' = ' + usd(12 * M, 0) + '. For one policy the expected present value is ' + usd(12 * M, 0) + ' × ' + faM('(' + fx(p2, 3) + 'v^2 + ' + fx(p3, 3) + 'v^3 + ' + fx(p4, 3) + 'v^4)') + ' with ' + faM('v = 1/' + fx(1 + i, 3)) + ', which is ' + usd(per) +
          '. For ' + fmtc(cnt, 0) + ' policies the total is ' + usd(key) + '.',
        meta: { kind: kind, M: M, i: i, cnt: cnt, p: ps },
      });
    }
    // defined contribution plan: the replacement ratio
    const S0 = r.int(40, 70) * 1000, sg = r.pick([0.02, 0.025, 0.03, 0.035]), c = r.pick([0.06, 0.08, 0.10, 0.12]), n = r.int(25, 38), j = r.pick([0.04, 0.05, 0.06]);
    const ad = r.int(130, 170) / 10;
    const acc = function (growth) { let f = 0; for (let k = 1; k <= n; k++) f += c * S0 * Math.pow(1 + growth, k - 1) * Math.pow(1 + j, n - k); return f; };
    const Sn = S0 * Math.pow(1 + sg, n - 1);
    const fund = acc(sg), ratio = (fund / ad) / Sn;
    const vals = [ratio, (fund * (1 + j) / ad) / Sn, (acc(0) / ad) / Sn, (fund / (ad - 1)) / Sn, (fund / ad) / S0];
    faMcVals(vals);
    const strs = vals.map(function (x) { return pct(x, 1); });
    if (new Set(strs).size < 5) again();
    return mc(r, {
      prompt: who + ' joins a defined contribution plan at ' + co + ' with a first-year salary of ' + usd(S0, 0) + '. Salary rises ' + pct(sg, 1) + ' a year. At the end of each year ' + who.split(' ')[0] + ' and the employer together contribute ' + pct(c, 0) +
        ' of that year\'s salary, and the account earns interest at an annual effective rate of ' + pct(j, 0) + '. After ' + n + ' years of contributions the account is used to buy a life annuity-due, at a price of ' + fx(ad, 1) + ' for each 1 of annual payment' +
        '. The replacement ratio is the first annual annuity payment divided by the salary in year ' + n + '. What is the replacement ratio?',
      right: strs[0], wrong: strs.slice(1),
      hints: ['Each contribution is a percent of that year\'s salary, so the contributions grow with salary and then accumulate at the account rate to the end of year ' + n + '.',
        'The annuity payment is the account divided by the price per 1 of annual annuity-due; compare it with the final-year salary.'],
      why: 'The account is ' + faM('\\sum_{k=1}^{' + n + '} ' + tpct(c, 0) + '\\times\\$' + tnum(S0, 0) + '\\times ' + fx(1 + sg, 3) + '^{k-1}\\times ' + fx(1 + j, 2) + '^{' + n + '-k}') + ', which equals ' + usd(fund) + '. The annual annuity payment is ' + usd(fund) + '/' + fx(ad, 1) + ' = ' + usd(fund / ad) +
        ', and the final salary is ' + usd(Sn) + ', so the ratio is ' + strs[0] + '. ' + strs[1] + ' accumulates every contribution one year too long (contributions treated as made at the start of the year). ' + strs[2] + ' ignores salary growth in the contributions. ' +
        strs[3] + ' divides by the price of an annuity-immediate, ' + fx(ad - 1, 1) + ', instead of the annuity-due price. ' + strs[4] + ' compares the income with the first-year salary instead of the final salary.',
      meta: { kind: kind, S0: S0, sg: sg, c: c, n: n, j: j, ad: ad },
    });
  };

  // ===================== A1-02 =====================
  G['A1-02'] = function (r) {
    const kind = r.pick(['de-moivre', 'makeham-prob', 'piecewise-mc']);
    if (kind === 'de-moivre') {
      const x = r.int(30, 60), w = r.int(35, 70), n = r.int(12, w - 6), om = x + w;
      const m1 = n - n * n / (2 * w), m2 = n * n - 2 * n * n * n / (3 * w), key = r3(m2 - m1 * m1);
      return num({
        prompt: 'Mortality follows de Moivre\'s law with limiting age ' + faM('\\omega = ' + om) + '. For a life aged ' + x + ', let ' + faM('T_{' + x + '}') + ' be the future lifetime and let ' + faM('Y = \\min(T_{' + x + '}, ' + n + ')') +
          ' be the number of years the life survives in the next ' + n + ' years (so ' + faM('Y = ' + n) + ' if the life is still alive then). Find ' + faM('\\operatorname{Var}(Y)') + ', to three decimal places.',
        answer: key, tol: '0.001',
        hints: ['Under de Moivre ' + faM('{}_tp_{' + x + '} = 1 - t/' + w) + ' for ' + faM('0 \\le t \\le ' + w) + '. Use ' + faM('E[Y^k] = \\int_0^{' + n + '} k\\,t^{k-1}\\,{}_tp_{' + x + '}\\,dt') + '.',
          'Compute ' + faM('E[Y]') + ' and ' + faM('E[Y^2]') + ' separately and subtract.'],
        why: 'With ' + faM('{}_tp_{' + x + '} = 1 - t/' + w) + ', ' + faM('E[Y] = \\int_0^{' + n + '}(1 - t/' + w + ')\\,dt = ' + n + ' - ' + n + '^2/(2\\cdot ' + w + ') = ' + fx(m1, 4)) + ' and ' + faM('E[Y^2] = \\int_0^{' + n + '} 2t(1 - t/' + w + ')\\,dt = ' + n + '^2 - 2\\cdot ' + n + '^3/(3\\cdot ' + w + ') = ' + fx(m2, 4)) +
          '. So ' + faM('\\operatorname{Var}(Y) = ' + fx(m2, 4) + ' - ' + fx(m1, 4) + '^2 = ' + fx(key, 3)) + '.',
        meta: { kind: kind, x: x, w: w, n: n },
      });
    }
    if (kind === 'makeham-prob') {
      const A = r.int(2, 6) / 10000, B = r.int(2, 6) / 100000, c = r.pick([1.08, 1.09, 1.1, 1.11]), x = r.int(40, 55), a = r.int(5, 15), b = a + r.int(5, 12);
      const S = function (y) { return Math.exp(-A * y - B * (Math.pow(c, y) - 1) / Math.log(c)); };
      const key = r4((S(x + a) - S(x + b)) / S(x));
      if (!(key > 0.02 && key < 0.9)) again();
      const alt = r4(S(x + a) / S(x)) - r4(S(x + b) / S(x));
      return num({
        prompt: 'Mortality follows Makeham\'s law with force of mortality ' + faM('\\mu_y = A + Bc^y') + ', where ' + faM('A = ' + fx(A, 4)) + ', ' + faM('B = ' + fx(B, 5)) + ' and ' + faM('c = ' + fx(c, 2)) + '. Find the probability that a life aged ' + x + ' dies between ages ' + (x + a) + ' and ' + (x + b) + ', that is ' + faM('{}_{' + a + '|' + (b - a) + '}q_{' + x + '}') + ', to four decimal places.',
        answer: key, tol: faTolOf(key, [alt], 0.0001),
        hints: ['Under Makeham\'s law ' + faM('{}_tp_x = \\exp\\{-At - Bc^x(c^t - 1)/\\ln c\\}') + '.',
          faM('{}_{u|t}q_x = {}_up_x - {}_{u+t}p_x') + '.'],
        why: faM('{}_{' + a + '}p_{' + x + '} = ' + fx(S(x + a) / S(x), 5)) + ' and ' + faM('{}_{' + b + '}p_{' + x + '} = ' + fx(S(x + b) / S(x), 5)) + ' from ' + faM('{}_tp_x = \\exp\\{-At - Bc^x(c^t-1)/\\ln c\\}') + '. The probability of dying between the two ages is the difference, ' + fx(key, 4) + '.',
        meta: { kind: kind, A: A, B: B, c: c, x: x, a: a, b: b },
      });
    }
    // piecewise constant force of mortality
    const a = r.int(55, 70), x = a - r.int(3, 9), n = r.int(10, 18), m1 = r.int(8, 25) / 1000, m2 = m1 + r.int(6, 25) / 1000;
    if (!(x + n > a + 2)) again();
    const t1 = a - x, t2 = x + n - a;
    const vals = [Math.exp(-m1 * t1 - m2 * t2), Math.exp(-n * m1), Math.exp(-n * m2), Math.exp(-n * (m1 + m2) / 2), Math.exp(-m1 * t2 - m2 * t1)];
    faMcVals(vals);
    const s = vals.map(function (v) { return fx(v, 4); });
    return mc(r, {
      prompt: 'The force of mortality of a population is a constant ' + faM('\\mu = ' + fx(m1, 3)) + ' below age ' + a + ' and a constant ' + faM('\\mu = ' + fx(m2, 3)) + ' from age ' + a + ' on. What is the probability that a life aged ' + x + ' survives to age ' + (x + n) + '?',
      right: s[0], wrong: s.slice(1),
      hints: ['Survival probabilities multiply over the stretches of life with different forces; use ' + faM('p = e^{-\\int \\mu}') + '.',
        'Split the ' + n + ' years at age ' + a + '.'],
      why: 'The life spends ' + t1 + ' years below age ' + a + ' and ' + t2 + ' years from age ' + a + ' on, so ' + faM('{}_{' + n + '}p_{' + x + '} = e^{-' + fx(m1, 3) + '\\cdot ' + t1 + ' - ' + fx(m2, 3) + '\\cdot ' + t2 + '} = ' + s[0]) + '. ' + s[1] + ' uses the lower force for all ' + n + ' years, ' + s[2] + ' uses the higher force for all ' + n +
        ' years, ' + s[3] + ' uses the average of the two forces, and ' + s[4] + ' swaps the two stretches (the higher force for the years below age ' + a + ').',
      meta: { kind: kind, a: a, x: x, n: n, m1: m1, m2: m2 },
    });
  };

  // ===================== A1-03 =====================
  G['A1-03'] = function (r) {
    const kind = r.pick(['life-table', 'udd-survival', 'complete-temp', 'frac-mc']);
    const who = faName(r);
    if (kind === 'life-table') {
      const x = r.int(60, 80), l0 = r.int(90, 140) * 10;
      const l = [l0];
      const qs = [r.int(6, 12) / 100, r.int(12, 20) / 100, r.int(20, 32) / 100, r.int(30, 50) / 100];
      for (let k = 0; k < 4; k++) l.push(Math.round(l[k] * (1 - qs[k])));
      if (!(l[4] > 20 && l[4] < l[3])) again();
      l.push(0);
      const dd = [], qq = [], ee = [];
      for (let k = 0; k < 5; k++) {
        dd.push(l[k] - l[k + 1]); qq.push(r4(dd[k] / l[k]));
        let e = 0; for (let j = k + 1; j < 5; j++) e += l[j] / l[k];
        ee.push(r3(e));
      }
      const rows = [];
      for (let k = 0; k < 5; k++) rows.push([String(x + k), fmtc(l[k], 0), { v: dd[k], tol: 0 }, { v: qq[k], tol: 0.0001 }, k < 4 ? { v: ee[k], tol: 0.001 } : '0.000']);
      return tb({
        prompt: 'A small invented life table for a group of annuitants at Cedar Ridge Assurance starts at age ' + x + ' and has no survivors at age ' + (x + 5) + '. Complete the table: the number of deaths ' + faM('d_y = l_y - l_{y+1}') + ', the probability of death ' + faM('q_y = d_y/l_y') +
          ' to four decimal places, and the curtate expectation of life ' + faM('e_y = \\sum_{k\\ge 1} {}_kp_y') + ' to three decimal places. Compute each entry from the values of ' + faM('l_y') + ' (not from rounded entries).',
        header: ['Age $y$', '$l_y$', '$d_y$', '$q_y$', 'Curtate $e_y$'], rows: rows,
        hints: ['Deaths are the drop in l from one age to the next; at the last age every survivor dies in the year.',
          faM('e_y = (l_{y+1} + l_{y+2} + \\cdots)/l_y') + ' sums the survivors at every later age and divides by the survivors at age y.'],
        why: 'Deaths: ' + dd.join(', ') + '. ' + faM('q_y = d_y/l_y') + ': ' + qq.map(function (q) { return fx(q, 4); }).join(', ') + '. For example ' + faM('e_{' + x + '} = (' + l.slice(1, 5).join(' + ') + ')/' + l[0] + ' = ' + fx(ee[0], 3)) + '. The curtate expectations are ' + ee.slice(0, 4).map(function (e) { return fx(e, 3); }).join(', ') + ' for the first four ages, and 0 at the last age since nobody survives it.',
        meta: { kind: kind, x: x, l: l },
      });
    }
    if (kind === 'udd-survival') {
      const a = r.int(45, 75), b = a + r.int(3, 9), f = r.pick([0.25, 0.5, 0.75]), g = r.pick([0.25, 0.4, 0.5, 0.6, 0.75]);
      const la = faSV(a).l, la1 = faSV(a + 1).l, lb = faSV(b).l, lb1 = faSV(b + 1).l;
      const l1 = la - f * (la - la1), l2 = lb - g * (lb - lb1), key = r4(l2 / l1);
      return num({
        prompt: 'Using the following values from a life table, find the probability that a life aged ' + fx(a + f, 2) + ' survives to age ' + fx(b + g, 2) + ', assuming a uniform distribution of deaths between integer ages. ' + faM('l_{' + a + '} = ' + tnum(la, 1) + ',\\; l_{' + (a + 1) + '} = ' + tnum(la1, 1) + ',\\; l_{' + b + '} = ' + tnum(lb, 1) + ',\\; l_{' + (b + 1) + '} = ' + tnum(lb1, 1)) + '. Give the answer to four decimal places.',
        answer: key, tol: '0.0001',
        hints: ['Under UDD, ' + faM('l_{y+s} = l_y - s\\,(l_y - l_{y+1})') + ' for 0 ≤ s ≤ 1.',
          'The probability is ' + faM('l_{' + fx(b + g, 2) + '}/l_{' + fx(a + f, 2) + '}') + '.'],
        why: faM('l_{' + fx(a + f, 2) + '} = ' + fx(la, 1) + ' - ' + fx(f, 2) + '(' + fx(la - la1, 1) + ') = ' + fx(l1, 2)) + ' and ' + faM('l_{' + fx(b + g, 2) + '} = ' + fx(lb, 1) + ' - ' + fx(g, 2) + '(' + fx(lb - lb1, 1) + ') = ' + fx(l2, 2)) + ', so the probability is ' + fx(l2, 2) + '/' + fx(l1, 2) + ' = ' + fx(key, 4) + '.',
        meta: { kind: kind, a: a, b: b, f: f, g: g },
      });
    }
    if (kind === 'complete-temp') {
      const x = r.int(45, 78), n = r.int(3, 6);
      const ls = []; for (let k = 0; k <= n; k++) ls.push(faSV(x + k).l);
      let e = 0; for (let k = 1; k <= n; k++) e += ls[k] / ls[0];
      const key = r3(e + 0.5 * (1 - ls[n] / ls[0]));
      return num({
        prompt: 'A life table gives the numbers of survivors ' + faM(ls.map(function (v, k) { return 'l_{' + (x + k) + '} = ' + tnum(v, 1); }).join(',\\; ')) + '. Assuming a uniform distribution of deaths between integer ages, find the ' + n + '-year temporary complete expectation of life ' + faM('\\mathring{e}_{' + x + ':' + faAng(n) + '}') + ' of a life aged ' + x + ', to three decimal places.',
        answer: key, tol: '0.001',
        hints: [faM('\\mathring{e}_{x:' + faAng('n') + '} = \\int_0^n {}_tp_x\\,dt') + '. Under UDD each year contributes the average of its starting and ending survival probabilities.',
          faM('\\mathring{e}_{x:' + faAng('n') + '} = e_{x:' + faAng('n') + '} + \\tfrac12\\,{}_nq_x') + ' where ' + faM('e_{x:' + faAng('n') + '} = \\sum_{k=1}^{n}{}_kp_x') + '.'],
        why: faM('e_{' + x + ':' + faAng(n) + '} = (' + ls.slice(1).map(function (v) { return fx(v, 1); }).join(' + ') + ')/' + fx(ls[0], 1) + ' = ' + fx(e, 5)) + ' and ' + faM('{}_{' + n + '}q_{' + x + '} = 1 - ' + fx(ls[n], 1) + '/' + fx(ls[0], 1) + ' = ' + fx(1 - ls[n] / ls[0], 5)) + '. So ' + faM('\\mathring{e}_{' + x + ':' + faAng(n) + '} = ' + fx(e, 5) + ' + \\tfrac12(' + fx(1 - ls[n] / ls[0], 5) + ') = ' + fx(key, 3)) + '.',
        meta: { kind: kind, x: x, n: n },
      });
    }
    // fractional ages: which assumption
    const age = r.int(78, 92), q = r.int(60, 220) / 1000, s = r.pick([0.3, 0.4, 0.5, 0.6]), t = r.pick([0.2, 0.3, 0.4]);
    if (s + t > 1) again();
    const asm = r.pick(['UDD', 'CF', 'BAL']);
    const udd = s * q / (1 - t * q), cf = 1 - Math.pow(1 - q, s), bal = s * q / (1 - (1 - s - t) * q);
    const val = { UDD: udd, CF: cf, BAL: bal };
    const names = { UDD: 'a uniform distribution of deaths between integer ages (UDD)', CF: 'a constant force of mortality between integer ages', BAL: 'the Balducci assumption (a hyperbolic survival function between integer ages)' };
    const right = val[asm];
    const wr = [];
    ['UDD', 'CF', 'BAL'].forEach(function (k) { if (k !== asm) wr.push(val[k]); });
    wr.push(s * q, (s + t) * q);
    const vals = [right].concat(wr);
    faMcVals(vals);
    const strs = vals.map(function (v) { return fx(v, 5); });
    return mc(r, {
      prompt: 'For a life table, ' + faM('q_{' + age + '} = ' + fx(q, 3)) + '. Assuming ' + names[asm] + ', what is the probability that a life aged ' + fx(age + t, 1) + ' dies before age ' + fx(age + t + s, 1) + ', that is ' + faM('{}_{' + fx(s, 1) + '}q_{' + fx(age + t, 1) + '}') + '?',
      right: strs[0], wrong: strs.slice(1),
      hints: ['Write the probability as ' + faM('1 - l_{' + fx(age + t + s, 1) + '}/l_{' + fx(age + t, 1) + '}') + ' with ' + faM('l') + ' interpolated by the stated assumption.',
        asm === 'UDD' ? faM('{}_sq_{x+t} = sq_x/(1 - tq_x)') + ' under UDD.' : asm === 'CF' ? 'Under a constant force ' + faM('{}_sp_{x+t} = (p_x)^s') + ' whatever the age within the year.' : faM('{}_sq_{x+t} = sq_x/(1 - (1-s-t)q_x)') + ' under the Balducci assumption.'],
      why: 'Under ' + names[asm] + ' the probability is ' + strs[0] + ' (' + (asm === 'UDD' ? faM('sq/(1 - tq)') : asm === 'CF' ? faM('1 - (1-q)^s') : faM('sq/(1 - (1-s-t)q)')) + ' with ' + faM('s = ' + fx(s, 1) + ',\\; t = ' + fx(t, 1) + ',\\; q = ' + fx(q, 3)) + '). ' +
        (function () { const o = []; let i = 1; ['UDD', 'CF', 'BAL'].forEach(function (k) { if (k !== asm) { o.push(strs[i] + ' is the value under ' + (k === 'UDD' ? 'UDD' : k === 'CF' ? 'a constant force' : 'the Balducci assumption')); i++; } }); return o.join(' and ') + ', neither of which is the assumption stated in the problem'; })() +
        '. ' + strs[3] + ' is ' + faM('s\\,q_x') + ', which ignores that the life is already ' + fx(t, 1) + ' into the year, and ' + strs[4] + ' is ' + faM('(s+t)\\,q_x') + ', the probability of dying between ages ' + age + ' and ' + fx(age + t + s, 1) + ' without conditioning on survival to age ' + fx(age + t, 1) + '.',
      meta: { kind: kind, age: age, q: q, s: s, t: t, asm: asm },
    });
  };

  // ===================== A1-04 =====================
  function faSelectTable(r) {
    const a = r.int(40, 65), u0 = r.int(35, 70) / 10000, g1 = 1 + r.int(7, 12) / 100, g2 = 1 + r.int(7, 12) / 100;
    const u = [roundTo(u0, 4), roundTo(u0 * g1, 4), roundTo(u0 * g1 * g2, 4)], rows = [];
    for (let k = 0; k < 3; k++) rows.push({ x: a + k, q0: roundTo(u[k] * r.pick([0.55, 0.6, 0.65, 0.7]), 4), q1: roundTo(u[k] * r.pick([0.8, 0.85, 0.9]), 4), u: u[k] });
    if (!(rows[0].q0 > 0.0005 && rows[0].q0 < rows[0].q1 && rows[0].q1 < rows[0].u)) again();
    return { a: a, rows: rows };
  }
  function faSelectMd(T) {
    return faTable(['Select age $[x]$', '$q_{[x]}$', '$q_{[x]+1}$', 'Ultimate $q_{x+2}$', 'Age $x+2$'], T.rows.map(function (rw) { return [String(rw.x), fx(rw.q0, 4), fx(rw.q1, 4), fx(rw.u, 4), String(rw.x + 2)]; }));
  }
  G['A1-04'] = function (r) {
    const kind = r.pick(['select-prob', 'select-apv', 'select-table', 'select-mc']);
    if (kind === 'select-prob') {
      const T = faSelectTable(r), a = T.a, R = T.rows;
      const p0 = 1 - R[0].q0, p1 = 1 - R[0].q1, pu = 1 - R[0].u, qn = R[1].u;
      const key = faR5(p0 * p1 * (R[0].u + pu * qn));
      return num({
        prompt: 'A life insurer uses a select and ultimate mortality table with a two-year select period. The table gives the probabilities of death for lives selected at age x:' + faSelectMd(T) +
          'Find the probability that a life selected at age ' + a + ' survives two years and then dies in the third or fourth year after selection, ' + faM('{}_{2|2}q_{[' + a + ']}') + ', to five decimal places.',
        answer: key, tol: '0.00001',
        hints: ['Survive years 1 and 2 with ' + faM('p_{[' + a + ']}\\,p_{[' + a + ']+1}') + '; after that mortality is ultimate.',
          'The ultimate probability at age ' + (a + 3) + ' is the last entry of the row for the life selected at age ' + (a + 1) + ' (its age ' + (a + 1) + ' + 2 is ' + (a + 3) + ').'],
        why: faM('{}_{2|2}q_{[' + a + ']} = p_{[' + a + ']}\\,p_{[' + a + ']+1}\\,(q_{' + (a + 2) + '} + p_{' + (a + 2) + '}\\,q_{' + (a + 3) + '})') + ' with ' + faM('p_{[' + a + ']} = ' + fx(p0, 4) + ',\\; p_{[' + a + ']+1} = ' + fx(p1, 4) + ',\\; q_{' + (a + 2) + '} = ' + fx(R[0].u, 4) + ',\\; q_{' + (a + 3) + '} = ' + fx(qn, 4)) + '. So the probability is ' + fx(p0 * p1, 5) + ' × (' + fx(R[0].u, 4) + ' + ' + fx(pu, 4) + ' × ' + fx(qn, 4) + ') = ' + fx(key, 5) + '.',
        meta: { kind: kind, a: a, rows: R },
      });
    }
    if (kind === 'select-apv') {
      const x = r.int(38, 62), F = r.pick([50000, 100000, 250000, 500000]), f1 = r.pick([0.5, 0.6, 0.7, 0.75, 0.8]), f2 = r.pick([0.8, 0.85, 0.9, 0.95]);
      const q0 = faSV(x).q, q1 = faSV(x + 1).q, q2 = faSV(x + 2).q;
      const sq1 = f1 * q0, sq2 = f2 * q1, v = 1 / 1.05;
      const A = v * sq1 + v * v * (1 - sq1) * sq2 + v * v * v * (1 - sq1) * (1 - sq2) * q2;
      const key = r2(F * A);
      return num({
        prompt: 'Granite Peak Life issues a 3-year term insurance with a death benefit of ' + usd(F, 0) + ', paid at the end of the year of death, to a life selected at age ' + x + '. Mortality has a two-year select period: ' + faM('q_{[' + x + ']} = ' + fx(f1, 2) + '\\,q_{' + x + '}') + ', ' + faM('q_{[' + x + ']+1} = ' + fx(f2, 2) + '\\,q_{' + (x + 1) + '}') + ' and ultimate mortality after that, where ' +
          faM('q_{' + x + '} = ' + fx(q0, 6) + ',\\; q_{' + (x + 1) + '} = ' + fx(q1, 6) + ',\\; q_{' + (x + 2) + '} = ' + fx(q2, 6)) + '. The annual effective interest rate is 5%. Find the actuarial present value of the benefit, to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['First build the select death probabilities: ' + faM('q_{[x]}') + ' and ' + faM('q_{[x]+1}') + ' from the factors, then ' + faM('q_{x+2}') + ' is ultimate.',
          faM('\\text{APV} = F\\,(v\\,q_1 + v^2\\,p_1 q_2 + v^3\\,p_1 p_2 q_3)') + ', where ' + faM('q_1, q_2, q_3') + ' are the death probabilities in years 1, 2 and 3 (the first two select, the third ultimate) and ' + faM('p_k = 1 - q_k') + '.'],
        why: 'The select probabilities are ' + faM('q_{[' + x + ']} = ' + fx(f1, 2) + '(' + fx(q0, 6) + ') = ' + fx(sq1, 7)) + ' and ' + faM('q_{[' + x + ']+1} = ' + fx(f2, 2) + '(' + fx(q1, 6) + ') = ' + fx(sq2, 7)) + '. Then ' + faM('A = v(' + fx(sq1, 7) + ') + v^2(' + fx(1 - sq1, 7) + ')(' + fx(sq2, 7) + ') + v^3(' + fx((1 - sq1) * (1 - sq2), 7) + ')(' + fx(q2, 6) + ') = ' + fx(A, 7)) + ', so the APV is ' + usd(F, 0) + ' × ' + fx(A, 7) + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, F: F, f1: f1, f2: f2 },
      });
    }
    if (kind === 'select-table') {
      const a = r.int(46, 66), L = [faSV(a + 2).l, faSV(a + 3).l, faSV(a + 4).l];
      const qa = [], rows = [], ans = [];
      for (let k = 0; k < 3; k++) {
        const q1 = roundTo(0.0008 + 0.0002 * k + r.int(0, 6) / 10000, 4), q0 = roundTo(q1 * 0.7, 4);
        const l1 = roundTo(L[k] / (1 - q1), 1), l0 = roundTo(l1 / (1 - q0), 1);
        const alt1 = L[k] / (1 - q1), alt0 = alt1 / (1 - q0);
        qa.push([q0, q1, l1, l0, alt1, alt0]);
        rows.push([String(a + k), fx(q0, 4), fx(q1, 4), { v: l0, tol: 0.1 }, { v: l1, tol: 0.1 }, fmtc(L[k], 1)]);
      }
      return tb({
        prompt: 'Part of a select and ultimate table with a two-year select period is shown. The values of ' + faM('l_{x+2}') + ' (ultimate) are given for the three select ages x, together with the select probabilities of death. Reconstruct the numbers of lives ' + faM('l_{[x]+1}') + ' and ' + faM('l_{[x]}') +
          ' for each row, working back from ' + faM('l_{x+2}') + ' with ' + faM('l_{[x]+1} = l_{x+2}/(1 - q_{[x]+1})') + ' and ' + faM('l_{[x]} = l_{[x]+1}/(1 - q_{[x]})') + '. Round each entry to one decimal place and use the rounded ' + faM('l_{[x]+1}') + ' to compute ' + faM('l_{[x]}') + '.',
        header: ['Select age $x$', '$q_{[x]}$', '$q_{[x]+1}$', '$l_{[x]}$', '$l_{[x]+1}$', '$l_{x+2}$'], rows: rows,
        hints: ['A life selected at x who survives the first year is one of the ' + faM('l_{[x]+1}') + ' lives; surviving the second year leaves ' + faM('l_{x+2}') + '.',
          faM('l_{[x]+1}\\,p_{[x]+1} = l_{x+2}') + ', so divide by ' + faM('1 - q_{[x]+1}') + '; then repeat one step back.'],
        why: qa.map(function (z, k) { return 'Row ' + (a + k) + ': ' + faM('l_{[' + (a + k) + ']+1} = ' + fx(L[k], 1) + '/(1 - ' + fx(z[1], 4) + ') = ' + fx(z[2], 1)) + ' and ' + faM('l_{[' + (a + k) + ']} = ' + fx(z[2], 1) + '/(1 - ' + fx(z[0], 4) + ') = ' + fx(z[3], 1)) + '.'; }).join(' '),
        meta: { kind: kind, a: a, qa: qa, L: L },
      });
    }
    // select-mc
    const T = faSelectTable(r), a = T.a, R = T.rows;
    const right = 1 - (1 - R[1].q1) * (1 - R[1].u);                  // [a+1]+1 then ultimate at a+3 (end of row a+1)
    const w1 = 1 - (1 - R[2].q0) * (1 - R[2].q1);                    // treated as newly selected at attained age a+2
    const w2 = 1 - (1 - R[1].q0) * (1 - R[1].q1);                    // used the row for the selection age as if new
    const w3 = 1 - (1 - R[0].u) * (1 - R[1].u);                      // ultimate only: q_{a+2} and q_{a+3}
    const w4 = 1 - (1 - R[1].q1) * (1 - R[0].u);                     // the wrong ultimate entry (age a+2 instead of a+3)
    const vals = [right, w1, w2, w3, w4];
    faMcVals(vals);
    const s = vals.map(function (v) { return fx(v, 5); });
    return mc(r, {
      prompt: 'A mortality table has a two-year select period. The probabilities of death are:' + faSelectMd(T) + 'A life is now aged ' + (a + 2) + ', having been selected at age ' + (a + 1) + ' one year ago. What is the probability that this life dies within the next two years?',
      right: s[0], wrong: s.slice(1),
      hints: ['The life is one year past selection: the first factor is ' + faM('p_{[' + (a + 1) + ']+1}') + '. What is the second factor, at age ' + (a + 3) + ', after the select period?',
        'The ultimate probability at age ' + (a + 3) + ' is in the row for selection age ' + (a + 1) + ' (age ' + (a + 1) + ' + 2).'],
      why: 'Survival over the two years is ' + faM('p_{[' + (a + 1) + ']+1}\\,p_{' + (a + 3) + '} = (1 - ' + fx(R[1].q1, 4) + ')(1 - ' + fx(R[1].u, 4) + ')') + ', so the probability of death is ' + s[0] + '. ' + s[1] + ' treats the life as newly selected at its attained age (' + faM('q_{[' + (a + 2) + ']}, q_{[' + (a + 2) + ']+1}') + '). ' + s[2] + ' uses ' + faM('q_{[' + (a + 1) + ']}, q_{[' + (a + 1) + ']+1}') +
        ', the first two years after selection, as if selection had just happened. ' + s[3] + ' uses ultimate mortality only, ' + faM('q_{' + (a + 2) + '}') + ' and ' + faM('q_{' + (a + 3) + '}') + ', ignoring the selection effect in the second year. ' + s[4] + ' takes the ultimate probability at age ' + (a + 2) + ' instead of age ' + (a + 3) + '.',
      meta: { kind: kind, a: a, rows: R },
    });
  };

  // ===================== A1-05 =====================
  // an issue age and term for SULT problems, with x + n <= 85
  function faXN(r, xs, ns) { const x = r.pick(xs), n = r.pick(ns); if (x + n > 85) again(); return [x, n]; }
  const faV = 1 / 1.05;
  G['A1-05'] = function (r) {
    const kind = r.pick(['endow-apv', 'step-benefit', 'sd-whole', 'recursion', 'endow-mc']);
    const who = faName(r);
    if (kind === 'endow-apv' || kind === 'step-benefit' || kind === 'endow-mc') {
      const xn = faXN(r, [30, 35, 40, 45, 50, 55, 60], [10, 15, 20]), x = xn[0], n = xn[1];
      const Ax = faSV(x).A, Axn = faSV(x + n).A, nE = faEn(x, n);
      const given = faM(faAgeA(x) + ' = ' + fx(Ax, 5)) + ', ' + faM(faAgeA(x + n) + ' = ' + fx(Axn, 5)) + ' and ' + faM('{}_{' + n + '}E_{' + x + '} = ' + fx(nE, 5));
      const term = Ax - nE * Axn, endow = term + nE;
      if (kind === 'endow-apv') {
        const F = r.pick([25000, 50000, 75000, 100000, 150000, 250000]);
        const key = r2(F * endow), alt = r2(F * (roundTo(term, 5) + nE));
        return num({
          prompt: who + ', aged ' + x + ', buys a ' + n + '-year endowment insurance from Granite Peak Life with a benefit of ' + usd(F, 0) + ', paid at the end of the year of death or at the end of ' + n + ' years if the insured survives. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given +
            '. Find the actuarial present value of the benefit, to the nearest cent.',
          answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
          hints: ['An endowment insurance is a term insurance plus a pure endowment: ' + faM('A_{x:' + faAng('n') + '} = A^{\\;1}_{x:' + faAng('n') + '} + {}_nE_x') + '.',
            faM('A^{\\;1}_{x:' + faAng('n') + '} = A_x - {}_nE_x\\,A_{x+n}') + ' (the whole life insurance less the part after year ' + n + ').'],
          why: faM('A^{\\;1}_{' + x + ':' + faAng(n) + '} = ' + fx(Ax, 5) + ' - ' + fx(nE, 5) + '(' + fx(Axn, 5) + ') = ' + fx(term, 6)) + ', so ' + faM('A_{' + x + ':' + faAng(n) + '} = ' + fx(term, 6) + ' + ' + fx(nE, 5) + ' = ' + fx(endow, 6)) + ' and the APV is ' + usd(F, 0) + ' × ' + fx(endow, 6) + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, n: n, F: F },
        });
      }
      if (kind === 'step-benefit') {
        const F1 = r.pick([50000, 100000, 150000, 200000]), F2 = F1 * r.pick([1.5, 2, 2.5, 3]);
        const apv = F1 * term + F2 * nE * Axn, key = r2(apv);
        return num({
          prompt: 'A whole life insurance issued at age ' + x + ' pays ' + usd(F1, 0) + ' if death occurs in the first ' + n + ' years and ' + usd(F2, 0) + ' if death occurs later, at the end of the year of death. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. Find the actuarial present value of the benefit, to the nearest cent.',
          answer: key, tol: '0.01', unit: 'dollars',
          hints: ['Split the benefit into a ' + n + '-year term insurance of ' + usd(F1, 0) + ' and a ' + n + '-year deferred whole life insurance of ' + usd(F2, 0) + '.',
            faM('A^{\\;1}_{x:' + faAng('n') + '} = A_x - {}_nE_x A_{x+n}') + ' and ' + faM('{}_{n|}A_x = {}_nE_x\\,A_{x+n}') + '.'],
          why: 'The term part is ' + faM('A^{\\;1}_{' + x + ':' + faAng(n) + '} = ' + fx(Ax, 5) + ' - ' + fx(nE, 5) + '(' + fx(Axn, 5) + ') = ' + fx(term, 6)) + ' and the deferred part is ' + faM('{}_{' + n + '|}A_{' + x + '} = ' + fx(nE, 5) + '(' + fx(Axn, 5) + ') = ' + fx(nE * Axn, 6)) + '. The APV is ' + usd(F1, 0) + ' × ' + fx(term, 6) + ' + ' + usd(F2, 0) + ' × ' + fx(nE * Axn, 6) + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, n: n, F1: F1, F2: F2 },
        });
      }
      // endow-mc
      const F = r.pick([20000, 50000, 80000, 100000, 200000]);
      const vals = [F * endow, F * term, F * (term + 2 * nE), F * Ax, F * nE * Axn];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: 'Bayview Mutual issues a ' + n + '-year endowment insurance with a benefit of ' + usd(F, 0) + ' to a life aged ' + x + '. The benefit is paid at the end of the year of death, or at the end of year ' + n + ' on survival. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. What is the actuarial present value of the benefit?',
        right: s[0], wrong: s.slice(1),
        hints: ['The benefit is paid whether the life dies or survives, so it is the sum of a term insurance and a pure endowment.',
          faM('A_{x:' + faAng('n') + '} = A_x - {}_nE_x A_{x+n} + {}_nE_x') + '.'],
        why: faM('A_{' + x + ':' + faAng(n) + '} = ' + fx(Ax, 5) + ' - ' + fx(nE, 5) + '(' + fx(Axn, 5) + ') + ' + fx(nE, 5) + ' = ' + fx(endow, 6)) + ', and ' + usd(F, 0) + ' × ' + fx(endow, 6) + ' = ' + s[0] + '. ' + s[1] + ' is the term insurance alone: it leaves out the pure endowment paid on survival. ' + s[2] + ' counts the pure endowment twice. ' + s[3] +
          ' is the whole life insurance, which keeps paying after year ' + n + '. ' + s[4] + ' is only the deferred insurance ' + faM('{}_{' + n + '|}A_x') + ', the benefit for deaths after year ' + n + '.',
        meta: { kind: kind, x: x, n: n, F: F },
      });
    }
    if (kind === 'sd-whole') {
      const x = r.pick([30, 35, 40, 45, 50, 55, 60, 65]), F = r.pick([25000, 50000, 100000, 200000, 500000]);
      const A = faSV(x).A, A2 = faSV(x).A2, key = r2(F * Math.sqrt(A2 - A * A));
      return num({
        prompt: 'A whole life insurance issued to a life aged ' + x + ' pays ' + usd(F, 0) + ' at the end of the year of death. Mortality follows the Standard Ultimate Life Table. At 5% interest, ' + faM(faAgeA(x) + ' = ' + fx(A, 5)) + ', and at the rate 10.25% (the rate for second moments) the value is ' + faM('{}^2A_{' + x + '} = ' + fx(A2, 5)) +
          '. Find the standard deviation of the present value of the benefit at 5% interest, to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['The present value is ' + faM('Z = F v^{K+1}') + ', so ' + faM('E[Z] = F A_x') + ' and ' + faM('E[Z^2] = F^2\\,{}^2A_x') + '.',
          faM('\\operatorname{Var}(Z) = F^2({}^2A_x - A_x^2)') + '; take the square root.'],
        why: faM('\\operatorname{Var}(Z) = (' + tnum(F, 0) + ')^2(' + fx(A2, 5) + ' - ' + fx(A, 5) + '^2) = (' + tnum(F, 0) + ')^2(' + fx(A2 - A * A, 7) + ')') + ', so the standard deviation is ' + usd(F, 0) + ' × ' + fx(Math.sqrt(A2 - A * A), 6) + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, F: F },
      });
    }
    // recursion
    const x = r.pick([35, 40, 45, 50, 55, 60, 65]), F = r.pick([50000, 100000, 250000]);
    const Ax = faSV(x).A, qx = faSV(x).q;
    const A1 = ((1 + 0.05) * Ax - qx) / (1 - qx), key = r2(F * A1), alt = r2(F * roundTo(A1, 5));
    return num({
      prompt: 'For a life aged ' + x + ', the Standard Ultimate Life Table at 5% interest gives ' + faM(faAgeA(x) + ' = ' + fx(Ax, 5)) + ' and ' + faM('q_{' + x + '} = ' + fx(qx, 6)) + '. Whole life insurance pays at the end of the year of death. Use the recursion between ' + faM(faAgeA(x)) + ' and ' + faM(faAgeA(x + 1)) + ' to find the actuarial present value, at age ' + (x + 1) + ', of a whole life insurance of ' + usd(F, 0) + ', to the nearest cent.',
      answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
      hints: ['Condition on the first year: ' + faM('A_x = v\\,q_x + v\\,p_x\\,A_{x+1}') + '.',
        'Solve for ' + faM('A_{x+1}') + ' and multiply by the benefit.'],
      why: faM('A_{' + (x + 1) + '} = [(1.05)A_{' + x + '} - q_{' + x + '}]/p_{' + x + '} = [1.05(' + fx(Ax, 5) + ') - ' + fx(qx, 6) + ']/' + fx(1 - qx, 6) + ' = ' + fx(A1, 6)) + ', so the APV is ' + usd(F, 0) + ' × ' + fx(A1, 6) + ' = ' + usd(key) + '.',
      meta: { kind: kind, x: x, F: F },
    });
  };

  // ===================== A1-06 =====================
  G['A1-06'] = function (r) {
    const kind = r.pick(['temp-ann', 'deferred', 'guarantee', 'ann-mc', 'ann-recursion']);
    const who = faName(r);
    if (kind === 'temp-ann' || kind === 'ann-mc') {
      const xn = faXN(r, [35, 40, 45, 50, 55, 60, 65, 70], [5, 10, 15, 20]), x = xn[0], n = xn[1];
      const ax = faSV(x).a, axn = faSV(x + n).a, nE = faEn(x, n);
      const given = faM(faAgeD(x) + ' = ' + fx(ax, 4)) + ', ' + faM(faAgeD(x + n) + ' = ' + fx(axn, 4)) + ' and ' + faM('{}_{' + n + '}E_{' + x + '} = ' + fx(nE, 5));
      const tdue = ax - nE * axn;
      if (kind === 'temp-ann') {
        const P = r.pick([1200, 2000, 2500, 3000, 4800, 6000]), key = r2(P * tdue), alt = r2(P * roundTo(tdue, 4));
        return num({
          prompt: who + ', aged ' + x + ', will receive ' + usd(P, 0) + ' at the start of each year for the next ' + n + ' years, provided ' + who.split(' ')[0] + ' is alive to receive each payment. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. Find the actuarial present value of these payments, to the nearest cent.',
          answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
          hints: ['This is a ' + n + '-year temporary life annuity-due: ' + faM('\\ddot{a}_{x:' + faAng('n') + '} = \\ddot{a}_x - {}_nE_x\\,\\ddot{a}_{x+n}') + '.',
            'Multiply by the annual payment.'],
          why: faM('\\ddot{a}_{' + x + ':' + faAng(n) + '} = ' + fx(ax, 4) + ' - ' + fx(nE, 5) + '(' + fx(axn, 4) + ') = ' + fx(tdue, 5)) + ', so the APV is ' + usd(P, 0) + ' × ' + fx(tdue, 5) + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, n: n, P: P },
        });
      }
      const P = r.pick([1000, 1500, 2000, 5000, 10000]);
      const vals = [tdue - 1 + nE, tdue, tdue - 1, ax - 1, tdue + nE].map(function (v) { return P * v; });
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: 'A life aged ' + x + ' will receive ' + usd(P, 0) + ' at the end of each year for up to ' + n + ' years, provided the life survives to each payment date. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. What is the actuarial present value of the payments?',
        right: s[0], wrong: s.slice(1),
        hints: ['Payments at the end of each year form an annuity-immediate: ' + faM('a_{x:' + faAng('n') + '} = \\ddot{a}_{x:' + faAng('n') + '} - 1 + {}_nE_x') + '.',
          faM('\\ddot{a}_{x:' + faAng('n') + '} = \\ddot{a}_x - {}_nE_x\\ddot{a}_{x+n}') + '.'],
        why: faM('\\ddot{a}_{' + x + ':' + faAng(n) + '} = ' + fx(ax, 4) + ' - ' + fx(nE, 5) + '(' + fx(axn, 4) + ') = ' + fx(tdue, 5)) + ' and ' + faM('a_{' + x + ':' + faAng(n) + '} = ' + fx(tdue, 5) + ' - 1 + ' + fx(nE, 5) + ' = ' + fx(tdue - 1 + nE, 5)) + ', giving ' + s[0] + '. ' + s[1] + ' is the annuity-due, with the first payment now rather than at the end of year 1. ' + s[2] +
          ' subtracts 1 but forgets to add back the last payment ' + faM('{}_nE_x') + '. ' + s[3] + ' is the whole life annuity-immediate, which does not stop at year ' + n + '. ' + s[4] + ' adds ' + faM('{}_nE_x') + ' to the temporary annuity-due without removing the payment at time 0, so it counts one payment too many.',
        meta: { kind: kind, x: x, n: n, P: P },
      });
    }
    if (kind === 'deferred') {
      const u = r.pick([10, 12, 15, 18, 20, 25]), x = 65 - u, P = r.pick([18000, 24000, 30000, 36000, 42000]);
      const a65 = faSV(65).a, uE = faEn(x, u);
      const key = r2(P * uE * a65);
      return num({
        prompt: who + ' is ' + x + ' and will retire at 65. Harbor Point Credit Union\'s pension plan will then pay ' + usd(P, 0) + ' at the start of each year for as long as ' + who.split(' ')[0] + ' lives; nothing is paid before 65, and nothing is paid at death before 65. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM('{}_{' + u + '}E_{' + x + '} = ' + fx(uE, 5)) + ' and ' + faM('\\ddot{a}_{65} = ' + fx(a65, 4)) + '. Find the actuarial present value of the pension at age ' + x + ', to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['The pension is a deferred life annuity-due: ' + faM('{}_{' + u + '|}\\ddot{a}_{' + x + '} = {}_{' + u + '}E_{' + x + '}\\,\\ddot{a}_{65}') + '.',
          'Discount for interest and survival for ' + u + ' years with ' + faM('{}_{' + u + '}E_{' + x + '}') + ', then value the annuity at 65.'],
        why: faM('{}_{' + u + '|}\\ddot{a}_{' + x + '} = ' + fx(uE, 5) + ' × ' + fx(a65, 4) + ' = ' + fx(uE * a65, 5)) + ', so the APV is ' + usd(P, 0) + ' × ' + fx(uE * a65, 5) + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, u: u, P: P },
      });
    }
    if (kind === 'guarantee') {
      const x = r.pick([60, 62, 65, 68, 70, 72, 75]), g = r.pick([5, 10, 15]), P = r.pick([1000, 1500, 2400, 3600, 5000]);
      const ag = (1 - Math.pow(faV, g)) / (0.05 / 1.05), gE = faEn(x, g), axg = faSV(x + g).a;
      const key = r2(P * (ag + gE * axg)), alt = r2(P * (roundTo(ag, 4) + gE * axg));
      return num({
        prompt: 'A life annuity-due of ' + usd(P, 0) + ' a year is issued at age ' + x + ' with a ' + g + '-year guarantee: the first ' + g + ' payments are made whether or not the annuitant is alive, and payments continue for life after that. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' +
          faM('{}_{' + g + '}E_{' + x + '} = ' + fx(gE, 5)) + ' and ' + faM('\\ddot{a}_{' + (x + g) + '} = ' + fx(axg, 4)) + '. Find the actuarial present value, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Split the payments: ' + g + ' certain payments, then a life annuity-due deferred ' + g + ' years.',
          faM('\\ddot{a}_{' + faAng(g) + '} = (1 - v^{' + g + '})/d') + ' with ' + faM('d = 0.05/1.05') + '; the deferred part is ' + faM('{}_{' + g + '}E_{' + x + '}\\,\\ddot{a}_{' + (x + g) + '}') + '.'],
        why: faM('\\ddot{a}_{' + faAng(g) + '} = ' + fx(ag, 5)) + ' and ' + faM('{}_{' + g + '}E_{' + x + '}\\,\\ddot{a}_{' + (x + g) + '} = ' + fx(gE, 5) + ' \\times ' + fx(axg, 4) + ' = ' + fx(gE * axg, 5)) + '. The APV is ' + usd(P, 0) + ' × (' + fx(ag, 5) + ' + ' + fx(gE * axg, 5) + ') = ' + usd(key) + '.',
        meta: { kind: kind, x: x, g: g, P: P },
      });
    }
    // ann-recursion
    const x = r.pick([55, 60, 65, 70, 75]), P = r.pick([2000, 3000, 4000, 6000]);
    const ax = faSV(x).a, qx = faSV(x).q;
    const a1 = (ax - 1) * 1.05 / (1 - qx), imm = a1 - 1;
    const key = r2(P * imm), alt = r2(P * (roundTo(a1, 4) - 1));
    return num({
      prompt: 'Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeD(x) + ' = ' + fx(ax, 4)) + ' and ' + faM('q_{' + x + '} = ' + fx(qx, 6)) + '. Use the recursion for life annuities to find the actuarial present value, for a life aged ' + (x + 1) + ', of a life annuity-immediate paying ' + usd(P, 0) + ' at the end of each year, to the nearest cent.',
      answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
      hints: ['Condition on the first year: ' + faM('\\ddot{a}_x = 1 + v\\,p_x\\,\\ddot{a}_{x+1}') + '. Solve for ' + faM('\\ddot{a}_{x+1}') + '.',
        'The annuity-immediate is ' + faM('a_{x+1} = \\ddot{a}_{x+1} - 1') + '.'],
      why: faM('\\ddot{a}_{' + (x + 1) + '} = (\\ddot{a}_{' + x + '} - 1)(1.05)/p_{' + x + '} = (' + fx(ax, 4) + ' - 1)(1.05)/' + fx(1 - qx, 6) + ' = ' + fx(a1, 5)) + ', so ' + faM('a_{' + (x + 1) + '} = ' + fx(imm, 5)) + ' and the APV is ' + usd(P, 0) + ' × ' + fx(imm, 5) + ' = ' + usd(key) + '.',
      meta: { kind: kind, x: x, P: P },
    });
  };

  // ===================== A1-07 =====================
  function faAlphaBeta(m) {
    const i = 0.05, d = i / 1.05, im = m * (Math.pow(1 + i, 1 / m) - 1), dm = m * (1 - Math.pow(1 + i, -1 / m));
    return { alpha: i * d / (im * dm), beta: (i - im) / (im * dm), im: im, dm: dm };
  }
  const faPer = { 2: 'half-year', 4: 'quarter', 12: 'month' };
  G['A1-07'] = function (r) {
    const kind = r.pick(['udd-ann', 'woolhouse', 'mthly-ins', 'mthly-mc']);
    const m = r.pick([2, 4, 12]), who = faName(r);
    if (kind === 'udd-ann' || kind === 'mthly-mc') {
      const x = r.pick([55, 60, 62, 65, 67, 70, 72, 75]), ax = faSV(x).a, ab = faAlphaBeta(m);
      const X = r.pick([100, 150, 200, 250, 400, 500, 800]) * (m === 12 ? 1 : m === 4 ? 3 : 6);
      const amm = ab.alpha * ax - ab.beta;
      if (kind === 'udd-ann') {
        const key = r2(m * X * amm);
        return num({
          prompt: who + ', aged ' + x + ', buys a whole life annuity that pays ' + usd(X, 0) + ' at the start of each ' + faPer[m] + ' while alive. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeD(x) + ' = ' + fx(ax, 4)) + '. Assume a uniform distribution of deaths between integer ages. Find the actuarial present value of the annuity, to the nearest cent.',
          answer: key, tol: '0.01', unit: 'dollars',
          hints: ['Value 1 a year payable ' + m + ' times a year: ' + faM('\\ddot{a}^{(' + m + ')}_x \\approx \\alpha(' + m + ')\\,\\ddot{a}_x - \\beta(' + m + ')') + ' under UDD, with ' + faM('\\alpha(m) = \\dfrac{id}{i^{(m)}d^{(m)}}') + ' and ' + faM('\\beta(m) = \\dfrac{i - i^{(m)}}{i^{(m)}d^{(m)}}') + '.',
            'At 5%, ' + faM('\\alpha(' + m + ') = ' + fx(ab.alpha, 5)) + ' and ' + faM('\\beta(' + m + ') = ' + fx(ab.beta, 5)) + '. The annual payment is ' + m + ' × ' + usd(X, 0) + '.'],
          why: faM('i^{(' + m + ')} = ' + fx(ab.im, 6) + ',\\; d^{(' + m + ')} = ' + fx(ab.dm, 6) + ',\\; \\alpha(' + m + ') = ' + fx(ab.alpha, 6) + ',\\; \\beta(' + m + ') = ' + fx(ab.beta, 6)) + '. So ' + faM('\\ddot{a}^{(' + m + ')}_{' + x + '} = ' + fx(ab.alpha, 6) + '(' + fx(ax, 4) + ') - ' + fx(ab.beta, 6) + ' = ' + fx(amm, 5)) + ', and the APV is ' + m + ' × ' + usd(X, 0) + ' × ' + fx(amm, 5) + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, m: m, X: X },
        });
      }
      const vals = [m * X * amm, m * X * ax, m * X * (ax - 1), X * amm, m * X * (ab.alpha * ax + ab.beta)];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: 'A life aged ' + x + ' receives a whole life annuity paying ' + usd(X, 0) + ' at the start of each ' + faPer[m] + ' while alive. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeD(x) + ' = ' + fx(ax, 4)) + ', and deaths are uniformly distributed between integer ages. What is the actuarial present value of the annuity?',
        right: s[0], wrong: s.slice(1),
        hints: ['Use ' + faM('\\ddot{a}^{(m)}_x = \\alpha(m)\\ddot{a}_x - \\beta(m)') + ' for payments of 1 a year made ' + m + ' times a year.',
          'The annual rate of payment is ' + m + ' × ' + usd(X, 0) + '. With ' + faM('\\alpha(' + m + ') = ' + fx(ab.alpha, 5) + ',\\; \\beta(' + m + ') = ' + fx(ab.beta, 5)) + '.'],
        why: faM('\\ddot{a}^{(' + m + ')}_{' + x + '} = ' + fx(ab.alpha, 5) + '(' + fx(ax, 4) + ') - ' + fx(ab.beta, 5) + ' = ' + fx(amm, 4)) + ', so the APV is ' + m + ' × ' + usd(X, 0) + ' × ' + fx(amm, 4) + ' = ' + s[0] + '. ' + s[1] + ' uses the annual annuity-due ' + faM('\\ddot{a}_x') + ', which pays once a year at the start of the year. ' + s[2] + ' uses the annual annuity-immediate ' + faM('a_x = \\ddot{a}_x - 1') + '. ' + s[3] +
          ' values only one payment of ' + usd(X, 0) + ' per year instead of ' + m + '. ' + s[4] + ' adds ' + faM('\\beta(' + m + ')') + ' instead of subtracting it.',
        meta: { kind: kind, x: x, m: m, X: X },
      });
    }
    if (kind === 'woolhouse') {
      const x = r.pick([55, 60, 62, 65, 67, 70, 72, 75]), ax = faSV(x).a, mu = roundTo(0.00022 + 2.7e-6 * Math.pow(1.124, x), 6), dl = Math.log(1.05);
      const key = r4(ax - (m - 1) / (2 * m) - (m * m - 1) / (12 * m * m) * (mu + dl) - 1 / m);
      return num({
        prompt: 'Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeD(x) + ' = ' + fx(ax, 4)) + ' and force of mortality ' + faM('\\mu_{' + x + '} = ' + fx(mu, 6)) + '. Use Woolhouse\'s two-term approximation to find the value of a whole life annuity of 1 a year, paid in equal instalments at the end of each ' + faPer[m] + ' while the life survives, ' + faM('a^{(' + m + ')}_{' + x + '}') + ', for a life aged ' + x + '. Give the answer to four decimal places.',
        answer: key, tol: '0.0001',
        hints: [faM('\\ddot{a}^{(m)}_x \\approx \\ddot{a}_x - \\dfrac{m-1}{2m} - \\dfrac{m^2-1}{12m^2}(\\mu_x + \\delta)') + ' with ' + faM('\\delta = \\ln 1.05') + '.',
          'Instalments at the end of each period: ' + faM('a^{(m)}_x = \\ddot{a}^{(m)}_x - \\dfrac1m') + '.'],
        why: faM('\\delta = \\ln 1.05 = ' + fx(dl, 6)) + '. Then ' + faM('\\ddot{a}^{(' + m + ')}_{' + x + '} \\approx ' + fx(ax, 4) + ' - ' + fx((m - 1) / (2 * m), 6) + ' - ' + fx((m * m - 1) / (12 * m * m), 6) + '(' + fx(mu + dl, 6) + ') = ' + fx(ax - (m - 1) / (2 * m) - (m * m - 1) / (12 * m * m) * (mu + dl), 5)) + ', and ' + faM('a^{(' + m + ')}_{' + x + '} = ' + fx(ax - (m - 1) / (2 * m) - (m * m - 1) / (12 * m * m) * (mu + dl), 5) + ' - ' + fx(1 / m, 6) + ' = ' + fx(key, 4)) + '.',
        meta: { kind: kind, x: x, m: m },
      });
    }
    // mthly-ins
    const x = r.pick([30, 35, 40, 45, 50, 55, 60]), F = r.pick([50000, 100000, 200000, 500000]), A = faSV(x).A;
    const cont = r.pick([true, false]);
    const fac = cont ? 0.05 / Math.log(1.05) : 0.05 / (m * (Math.pow(1.05, 1 / m) - 1));
    const key = r2(F * fac * A);
    return num({
      prompt: 'Whole life insurance with a benefit of ' + usd(F, 0) + ' is issued to a life aged ' + x + '. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeA(x) + ' = ' + fx(A, 5)) + ', and deaths are uniformly distributed between integer ages. The benefit is paid ' + (cont ? 'at the moment of death' : 'at the end of the ' + faPer[m] + ' in which death occurs') + '. Find the actuarial present value, to the nearest cent.',
      answer: key, tol: '0.01', unit: 'dollars',
      hints: ['Under UDD, ' + (cont ? faM('\\bar{A}_x = \\dfrac{i}{\\delta}A_x') : faM('A^{(m)}_x = \\dfrac{i}{i^{(m)}}A_x')) + '.',
        cont ? faM('\\delta = \\ln 1.05') + '.' : faM('i^{(' + m + ')} = ' + m + '[(1.05)^{1/' + m + '} - 1]') + '.'],
      why: (cont ? faM('\\delta = \\ln 1.05 = ' + fx(Math.log(1.05), 6) + ',\\; i/\\delta = ' + fx(fac, 6)) : faM('i^{(' + m + ')} = ' + fx(m * (Math.pow(1.05, 1 / m) - 1), 6) + ',\\; i/i^{(' + m + ')} = ' + fx(fac, 6))) + '. The APV is ' + usd(F, 0) + ' × ' + fx(fac, 6) + ' × ' + fx(A, 5) + ' = ' + usd(key) + '.',
      meta: { kind: kind, x: x, F: F, m: m, cont: cont },
    });
  };

  // ===================== A1-08 =====================
  G['A1-08'] = function (r) {
    const kind = r.pick(['net-prem', 'gross-prem', 'limited-mc']);
    const who = faName(r);
    if (kind === 'net-prem') {
      const type = r.pick(['whole', 'term', 'endow']), F = r.pick([50000, 100000, 150000, 250000, 500000]);
      const xn = faXN(r, [30, 35, 40, 45, 50, 55, 60], [10, 15, 20]), x = xn[0], n = xn[1];
      const sv = faSV(x), sn = faSV(x + n), nE = faEn(x, n);
      const nm = type === 'whole' ? 'whole life insurance' : type === 'term' ? n + '-year term insurance' : n + '-year endowment insurance';
      const term = sv.A - nE * sn.A, tAnn = sv.a - nE * sn.a;
      let key, alt;
      if (type === 'whole') { key = r2(F * sv.A / sv.a); alt = key; }
      else if (type === 'term') { key = r2(F * term / tAnn); alt = r2(F * roundTo(term, 5) / roundTo(tAnn, 4)); }
      else { key = r2(F * (term + nE) / tAnn); alt = r2(F * (roundTo(term, 5) + nE) / roundTo(tAnn, 4)); }
      const given = faM(faAgeA(x) + ' = ' + fx(sv.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(sv.a, 4) + ',\\; ' + faAgeA(x + n) + ' = ' + fx(sn.A, 5) + ',\\; ' + faAgeD(x + n) + ' = ' + fx(sn.a, 4) + ',\\; {}_{' + n + '}E_{' + x + '} = ' + fx(nE, 5));
      return num({
        prompt: who + ', aged ' + x + ', buys a ' + (type === 'whole' ? '' : '') + nm + ' with a benefit of ' + usd(F, 0) + ' payable at the end of the year of death' + (type === 'endow' ? ' (or at the end of year ' + n + ' on survival)' : '') + '. Level net premiums are payable annually in advance ' + (type === 'whole' ? 'for life' : 'for ' + n + ' years') +
          ' while the insured is alive. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. Find the annual net premium by the equivalence principle, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Equivalence principle: the APV of the premiums equals the APV of the benefit.',
          type === 'whole' ? faM('P = F\\,A_x/\\ddot{a}_x') + '.' : type === 'term' ? faM('P = F\\,A^{\\;1}_{x:' + faAng('n') + '}/\\ddot{a}_{x:' + faAng('n') + '}') + ', with ' + faM('A^{\\;1}_{x:' + faAng('n') + '} = A_x - {}_nE_xA_{x+n}') + ' and ' + faM('\\ddot{a}_{x:' + faAng('n') + '} = \\ddot{a}_x - {}_nE_x\\ddot{a}_{x+n}') + '.' :
            faM('P = F\\,A_{x:' + faAng('n') + '}/\\ddot{a}_{x:' + faAng('n') + '}') + ', with ' + faM('A_{x:' + faAng('n') + '} = A_x - {}_nE_xA_{x+n} + {}_nE_x') + ' and ' + faM('\\ddot{a}_{x:' + faAng('n') + '} = \\ddot{a}_x - {}_nE_x\\ddot{a}_{x+n}') + '.'],
        why: type === 'whole' ? 'The premium is ' + faM('P = F A_x/\\ddot{a}_x') + ' = ' + usd(F, 0) + ' × ' + fx(sv.A, 5) + '/' + fx(sv.a, 4) + ' = ' + usd(key) + '.' :
          'The temporary annuity is ' + faM('\\ddot{a}_{' + x + ':' + faAng(n) + '} = ' + fx(sv.a, 4) + ' - ' + fx(nE, 5) + '(' + fx(sn.a, 4) + ') = ' + fx(tAnn, 5)) + ' and the term insurance is ' + faM('A^{\\;1}_{' + x + ':' + faAng(n) + '} = ' + fx(sv.A, 5) + ' - ' + fx(nE, 5) + '(' + fx(sn.A, 5) + ') = ' + fx(term, 6)) + '. ' +
            (type === 'term' ? 'The premium is ' + usd(F, 0) + ' × ' + fx(term, 6) + '/' + fx(tAnn, 5) + ' = ' + usd(key) + '.' : 'The endowment insurance is ' + faM('A_{' + x + ':' + faAng(n) + '} = ' + fx(term, 6) + ' + ' + fx(nE, 5) + ' = ' + fx(term + nE, 6)) + ', so the premium is ' + usd(F, 0) + ' × ' + fx(term + nE, 6) + '/' + fx(tAnn, 5) + ' = ' + usd(key) + '.'),
        meta: { kind: kind, type: type, x: x, n: n, F: F },
      });
    }
    if (kind === 'gross-prem') {
      const type = r.pick(['whole', 'term']), F = r.pick([100000, 150000, 250000, 400000]);
      const xn = faXN(r, [30, 35, 40, 45, 50, 55], [15, 20]), x = xn[0], n = xn[1];
      const f1 = r.pick([0.3, 0.4, 0.5]), c = r.pick([0.04, 0.05, 0.06]), e0 = r.pick([60, 80, 100, 150]), e = r.pick([10, 15, 20, 25]), s = r.pick([100, 150, 200, 250]);
      const sv = faSV(x), sn = faSV(x + n), nE = faEn(x, n);
      const A = type === 'whole' ? sv.A : sv.A - nE * sn.A, ad = type === 'whole' ? sv.a : sv.a - nE * sn.a;
      const key = r2(((F + s) * A + e0 + e * (ad - 1)) / (ad - f1 - c * (ad - 1)));
      const alt = r2(((F + s) * (type === 'whole' ? A : roundTo(A, 5)) + e0 + e * (roundTo(ad, 4) - 1)) / (roundTo(ad, 4) - f1 - c * (roundTo(ad, 4) - 1)));
      const given = type === 'whole' ? faM(faAgeA(x) + ' = ' + fx(sv.A, 5)) + ' and ' + faM(faAgeD(x) + ' = ' + fx(sv.a, 4)) :
        faM(faAgeA(x) + ' = ' + fx(sv.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(sv.a, 4) + ',\\; ' + faAgeA(x + n) + ' = ' + fx(sn.A, 5) + ',\\; ' + faAgeD(x + n) + ' = ' + fx(sn.a, 4) + ',\\; {}_{' + n + '}E_{' + x + '} = ' + fx(nE, 5));
      return num({
        prompt: 'Meridian Assurance prices a ' + (type === 'whole' ? 'whole life insurance' : n + '-year term insurance') + ' for a life aged ' + x + ' with a benefit of ' + usd(F, 0) + ' paid at the end of the year of death. The level gross premium is payable annually in advance ' + (type === 'whole' ? 'for life' : 'for ' + n + ' years') + '. Expenses are: ' + pct(f1, 0) + ' of the first premium and ' + pct(c, 0) + ' of each later premium; ' + usd(e0, 0) +
          ' when the policy is issued and ' + usd(e, 0) + ' at the start of each later policy year the premium is paid; and a settlement expense of ' + usd(s, 0) + ' paid with the death benefit. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. Find the gross premium by the equivalence principle, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['APV of gross premiums = APV of benefits + APV of expenses. Write each as a multiple of an annuity-due or of an insurance value.',
          'Let ' + faM('s') + ' be the settlement expense, ' + faM('e_0') + ' and ' + faM('e') + ' the per-policy expenses, and ' + faM('f_1') + ' and ' + faM('c') + ' the first-year and renewal percentages of premium: ' + faM('G\\,\\ddot{a} = (F + s)A + e_0 + e(\\ddot{a} - 1) + G[f_1 + c(\\ddot{a} - 1)]') + ' with ' + (type === 'whole' ? faM('\\ddot{a} = \\ddot{a}_x,\\; A = A_x') : faM('\\ddot{a} = \\ddot{a}_{x:' + faAng('n') + '},\\; A = A^{\\;1}_{x:' + faAng('n') + '}')) + '.'],
        why: (type === 'whole' ? '' : 'The temporary values are ' + faM('\\ddot{a}_{' + x + ':' + faAng(n) + '} = ' + fx(ad, 5) + ',\\; A^{\\;1}_{' + x + ':' + faAng(n) + '} = ' + fx(A, 6)) + '. ') + 'The equation is ' + faM('G(' + fx(ad, 5) + ') = (' + tnum(F + s, 0) + ')(' + fx(A, 6) + ') + ' + e0 + ' + ' + e + '(' + fx(ad - 1, 5) + ') + G[' + fx(f1, 2) + ' + ' + fx(c, 2) + '(' + fx(ad - 1, 5) + ')]') + ', so ' + faM('G = ' + fx((F + s) * A + e0 + e * (ad - 1), 2) + '/' + fx(ad - f1 - c * (ad - 1), 5)) + ' = ' + usd(key) + '.',
        meta: { kind: kind, type: type, x: x, n: n, F: F, f1: f1, c: c, e0: e0, e: e, s: s },
      });
    }
    // limited-mc
    const F = r.pick([50000, 100000, 200000, 300000]);
    const xh = faXN(r, [30, 35, 40, 45, 50], [10, 15, 20]), x = xh[0], h = xh[1];
    const sv = faSV(x), sh = faSV(x + h), hE = faEn(x, h);
    const tAnn = sv.a - hE * sh.a;
    const vals = [F * sv.A / tAnn, F * sv.A / sv.a, F * sv.A / (tAnn - 1 + hE), F * sv.A / (sv.a - sh.a), F * (sv.A - hE * sh.A) / tAnn];
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v); });
    return mc(r, {
      prompt: 'A whole life insurance of ' + usd(F, 0) + ' is issued to a life aged ' + x + ', with the benefit paid at the end of the year of death. Level net premiums are payable annually in advance for ' + h + ' years only (while alive). Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeA(x) + ' = ' + fx(sv.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(sv.a, 4) + ',\\; ' + faAgeD(x + h) + ' = ' + fx(sh.a, 4) + ',\\; ' + faAgeA(x + h) + ' = ' + fx(sh.A, 5) + ',\\; {}_{' + h + '}E_{' + x + '} = ' + fx(hE, 5)) + '. What is the annual net premium?',
      right: s[0], wrong: s.slice(1),
      hints: ['The premiums are paid for ' + h + ' years, so the premium annuity is a temporary annuity-due, not a whole life annuity.',
        faM('P = F\\,A_x/\\ddot{a}_{x:' + faAng('h') + '}') + ' with ' + faM('\\ddot{a}_{x:' + faAng('h') + '} = \\ddot{a}_x - {}_hE_x\\ddot{a}_{x+h}') + '.'],
      why: faM('\\ddot{a}_{' + x + ':' + faAng(h) + '} = ' + fx(sv.a, 4) + ' - ' + fx(hE, 5) + '(' + fx(sh.a, 4) + ') = ' + fx(tAnn, 5)) + ', so ' + faM('P = ' + tnum(F, 0) + '(' + fx(sv.A, 5) + ')/' + fx(tAnn, 5)) + ' = ' + s[0] + '. ' + s[1] + ' divides by the whole life annuity-due, as if premiums were paid for life. ' + s[2] + ' uses the temporary annuity-immediate ' + faM('\\ddot{a}_{x:' + faAng('h') + '} - 1 + {}_hE_x') + ', premiums at the end of the year. ' + s[3] +
        ' leaves out the survival factor ' + faM('{}_hE_x') + ' in the temporary annuity. ' + s[4] + ' puts a ' + h + '-year term insurance in the numerator instead of the whole life insurance.',
      meta: { kind: kind, x: x, h: h, F: F },
    });
  };

  // ===================== A1-09 =====================
  const faD = 0.05 / 1.05;
  G['A1-09'] = function (r) {
    const kind = r.pick(['var-loss', 'portfolio', 'extra-risk', 'var-mc']);
    const who = faName(r);
    const x = r.pick([30, 35, 40, 45, 50, 55, 60]), F = r.pick([50000, 100000, 200000, 250000, 500000]);
    const sv = faSV(x), c2 = sv.A2 - sv.A * sv.A;
    if (kind === 'var-loss') {
      const P = Math.round(F * sv.A / sv.a / 10) * 10;
      const sd = (F + P / faD) * Math.sqrt(c2), key = r2(sd);
      return num({
        prompt: 'Whole life insurance with a benefit of ' + usd(F, 0) + ', paid at the end of the year of death, is issued to a life aged ' + x + ', with a level annual premium of ' + usd(P, 0) + ' payable in advance for life. The loss at issue is ' + faM('L = F\\,v^{K+1} - P\\,\\ddot{a}_{' + faAng('K+1') + '}') + ', where ' + faM('F') + ' is the benefit, ' + faM('P') + ' the annual premium and ' + faM('K') + ' the curtate future lifetime of the insured. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' +
          faM(faAgeA(x) + ' = ' + fx(sv.A, 5)) + ' and ' + faM('{}^2A_{' + x + '} = ' + fx(sv.A2, 5)) + ' (the second moment, calculated at 10.25% interest). Find the standard deviation of the loss at issue, to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['Write ' + faM('\\ddot{a}_{' + faAng('K+1') + '} = (1 - v^{K+1})/d') + ' so that ' + faM('L = (F + P/d)\\,v^{K+1} - P/d') + ' is a linear function of ' + faM('v^{K+1}') + '.',
          faM('\\operatorname{Var}(L) = (F + P/d)^2\\,({}^2A_x - A_x^2)') + ' with ' + faM('d = 0.05/1.05') + '.'],
        why: faM('F + P/d = ' + tnum(F, 0) + ' + ' + tnum(P, 0) + '/' + fx(faD, 6) + ' = ' + tnum(F + P / faD, 2)) + ' and ' + faM('{}^2A_x - A_x^2 = ' + fx(sv.A2, 5) + ' - ' + fx(sv.A, 5) + '^2 = ' + fx(c2, 7)) + ', so the standard deviation is ' + usd(F + P / faD) + ' × ' + fx(Math.sqrt(c2), 6) + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, F: F, P: P },
      });
    }
    if (kind === 'portfolio') {
      const n = r.pick([100, 400, 900, 2500]), zp = r.pick([[0.95, 1.645], [0.99, 2.326], [0.975, 1.96]]), z = zp[1];
      const k = z * Math.sqrt(c2) / Math.sqrt(n), den = sv.a - k / faD;
      faPos(den);
      const P = F * (sv.A + k) / den, key = r2(P);
      return num({
        prompt: 'Lakeshore Mutual issues ' + fmtc(n, 0) + ' identical, independent whole life insurances to lives aged ' + x + ', each with a benefit of ' + usd(F, 0) + ' paid at the end of the year of death and a level annual premium ' + faM('P') + ' payable in advance for life. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' +
          faM(faAgeA(x) + ' = ' + fx(sv.A, 5) + ',\\; {}^2A_{' + x + '} = ' + fx(sv.A2, 5) + ',\\; \\ddot{a}_{' + x + '} = ' + fx(sv.a, 4)) + '. Use a normal approximation (with ' + faM('z = ' + fx(z, 3)) + ' for a probability of ' + fx(zp[0], 3) + ') to find the smallest premium ' + faM('P') + ' for which the probability that the total loss at issue is at most 0 is ' + fx(zp[0], 3) + '. Give ' + faM('P') + ' to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['The loss of one policy has ' + faM('E[L] = F A_x - P\\ddot{a}_x') + ' and ' + faM('\\operatorname{sd}(L) = (F + P/d)\\sqrt{{}^2A_x - A_x^2}') + ', where ' + faM('d = 0.05/1.05') + '.',
          'Total loss ≤ 0 with probability ' + fx(zp[0], 3) + ' means ' + faM('E[L] + z\\,\\operatorname{sd}(L)/\\sqrt{n} = 0') + '. This is linear in ' + faM('P') + '.'],
        why: 'Let ' + faM('k = z\\sqrt{{}^2A_x - A_x^2}/\\sqrt{n} = ' + fx(z, 3) + '(' + fx(Math.sqrt(c2), 6) + ')/' + fx(Math.sqrt(n), 4) + ' = ' + fx(k, 6)) + '. The condition ' + faM('F A_x - P\\ddot{a}_x + k(F + P/d) = 0') + ' gives ' + faM('P = F(A_x + k)/(\\ddot{a}_x - k/d) = ' + tnum(F, 0) + '(' + fx(sv.A + k, 6) + ')/(' + fx(den, 5) + ')') + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, F: F, n: n, z: z, pz: zp[0] },
      });
    }
    if (kind === 'extra-risk') {
      const m = r.pick([2, 3, 4]), s1 = faSV(x + 1), q = sv.q;
      const qq = m * q, Ap = faV * qq + faV * (1 - qq) * s1.A, ap = 1 + faV * (1 - qq) * s1.a;
      const key = r2(F * Ap / ap), alt = r2(F * roundTo(Ap, 5) / roundTo(ap, 4));
      return num({
        prompt: who + ', aged ' + x + ', is rated as a substandard risk by Redwood Fidelity Life: in the first policy year the probability of death is ' + m + ' times the standard value, and after that mortality is standard. The policy is a whole life insurance of ' + usd(F, 0) + ' paid at the end of the year of death, with level net premiums payable annually in advance for life. Standard mortality is the Standard Ultimate Life Table at 5% interest, with ' +
          faM('q_{' + x + '} = ' + fx(q, 6) + ',\\; ' + faAgeA(x + 1) + ' = ' + fx(s1.A, 5) + ',\\; ' + faAgeD(x + 1) + ' = ' + fx(s1.a, 4)) + '. Find the annual net premium, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Condition on the first year with the modified death probability ' + faM('q^* = ' + m + 'q_{' + x + '}') + ': ' + faM('A^* = v q^* + v(1 - q^*)A_{x+1}') + ' and ' + faM('\\ddot{a}^* = 1 + v(1 - q^*)\\ddot{a}_{x+1}') + '.',
          faM('P = F A^*/\\ddot{a}^*') + '.'],
        why: faM('q^* = ' + m + '(' + fx(q, 6) + ') = ' + fx(qq, 6)) + '. Then ' + faM('A^* = (' + fx(qq, 6) + ' + ' + fx(1 - qq, 6) + '\\times ' + fx(s1.A, 5) + ')/1.05 = ' + fx(Ap, 6)) + ' and ' + faM('\\ddot{a}^* = 1 + ' + fx(1 - qq, 6) + '(' + fx(s1.a, 4) + ')/1.05 = ' + fx(ap, 5)) + ', so ' + faM('P = ' + tnum(F, 0) + '(' + fx(Ap, 6) + ')/' + fx(ap, 5)) + ' = ' + usd(key) + '.',
        meta: { kind: kind, x: x, F: F, m: m },
      });
    }
    // var-mc
    const A = sv.A, c = Math.sqrt(c2), ad = sv.a;
    const P = F * A / ad;
    const vals = [F * c / (1 - A), F * c, (F + P / 0.05) * c, F * c / ad, F * c / Math.sqrt(1 - A)];
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v); });
    return mc(r, {
      prompt: 'Whole life insurance with a benefit of ' + usd(F, 0) + ', paid at the end of the year of death, is issued to a life aged ' + x + ' with a level annual premium payable in advance for life, set by the equivalence principle. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + faM(faAgeA(x) + ' = ' + fx(A, 5) + ',\\; {}^2A_{' + x + '} = ' + fx(sv.A2, 5) + ',\\; \\ddot{a}_{' + x + '} = ' + fx(ad, 4)) + '. What is the standard deviation of the loss at issue?',
      right: s[0], wrong: s.slice(1),
      hints: ['At the equivalence premium ' + faM('P = F A_x/\\ddot{a}_x') + ', and ' + faM('F + P/d = F/(1 - A_x)') + ' because ' + faM('d\\,\\ddot{a}_x = 1 - A_x') + '.',
        faM('\\operatorname{sd}(L) = \\dfrac{F\\sqrt{{}^2A_x - A_x^2}}{1 - A_x}') + '.'],
      why: faM('\\sqrt{{}^2A_x - A_x^2} = \\sqrt{' + fx(sv.A2, 5) + ' - ' + fx(A, 5) + '^2} = ' + fx(c, 6)) + ', and ' + faM('\\operatorname{sd}(L) = ' + tnum(F, 0) + '(' + fx(c, 6) + ')/(1 - ' + fx(A, 5) + ')') + ' = ' + s[0] + '. ' + s[1] + ' is the standard deviation of the benefit alone, ' + faM('F\\sqrt{{}^2A - A^2}') + ', which ignores the premiums. ' + s[2] + ' uses ' + faM('P/i') + ' where ' + faM('P/d') + ' belongs (premiums are paid in advance). ' + s[3] + ' divides by ' + faM('\\ddot{a}_x') + ' instead of ' + faM('1 - A_x = d\\,\\ddot{a}_x') + '. ' + s[4] + ' divides by ' + faM('\\sqrt{1 - A_x}') + ': the factor ' + faM('1 - A_x') + ' must be squared in the variance, so it divides the standard deviation once.',
      meta: { kind: kind, x: x, F: F },
    });
  };

  // ===================== A1-10 =====================
  G['A1-10'] = function (r) {
    const kind = r.pick(['pv-prosp', 'recursion', 'v-table', 'pv-mc']);
    const who = faName(r);
    if (kind === 'pv-prosp' || kind === 'pv-mc') {
      const xt = faXN(r, [30, 35, 40, 45, 50], [5, 10, 15, 20]), x = xt[0], t = xt[1], F = r.pick([50000, 100000, 200000, 250000, 500000]);
      const s0 = faSV(x), st = faSV(x + t);
      const P = F * s0.A / s0.a;
      if (kind === 'pv-prosp') {
        const key = r2(F * st.A - P * st.a), alt = r2(F * st.A - r2(P) * st.a);
        return num({
          prompt: who + ' bought a whole life insurance of ' + usd(F, 0) + ' at age ' + x + ' from Northgate Assurance, with a level net annual premium payable in advance for life and the benefit paid at the end of the year of death. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' +
            faM(faAgeA(x) + ' = ' + fx(s0.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(s0.a, 4) + ',\\; ' + faAgeA(x + t) + ' = ' + fx(st.A, 5) + ',\\; ' + faAgeD(x + t) + ' = ' + fx(st.a, 4)) + '. The policy has been in force ' + t + ' years and ' + who.split(' ')[0] + ' is still alive. Find the net premium policy value at time ' + t + ' (before the premium then due), to the nearest cent.',
          answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
          hints: ['First find the net premium by the equivalence principle: ' + faM('P = F A_x/\\ddot{a}_x') + '.',
            'Prospectively ' + faM('{}_tV = F A_{x+t} - P\\,\\ddot{a}_{x+t}') + ': the future benefit less the future premiums, the premium due at time ' + t + ' being the first of them.'],
          why: faM('P = ' + tnum(F, 0) + '(' + fx(s0.A, 5) + ')/' + fx(s0.a, 4) + ' = ' + tnum(P, 4)) + '. Then ' + faM('{}_{' + t + '}V = ' + tnum(F, 0) + '(' + fx(st.A, 5) + ') - ' + fx(P, 4) + '(' + fx(st.a, 4) + ')') + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, t: t, F: F },
        });
      }
      const Pr = r2(P);
      const vals = [F * st.A - Pr * st.a, F * st.A - Pr * s0.a, F * s0.A - Pr * st.a, F * st.A - Pr * (st.a - 1), F * st.A];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: 'A whole life insurance of ' + usd(F, 0) + ' was issued ' + t + ' years ago to a life now aged ' + (x + t) + '. The benefit is paid at the end of the year of death, and the level net annual premium of ' + usd(Pr) + ' is payable in advance for life; the policy value is taken at time ' + t + ' before the premium due then is paid. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' +
          faM(faAgeA(x) + ' = ' + fx(s0.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(s0.a, 4) + ',\\; ' + faAgeA(x + t) + ' = ' + fx(st.A, 5) + ',\\; ' + faAgeD(x + t) + ' = ' + fx(st.a, 4)) + '. What is the net premium policy value at time ' + t + '?',
        right: s[0], wrong: s.slice(1),
        hints: ['Prospective policy value: the APV of future benefits less the APV of future premiums, both at the current age ' + (x + t) + '.',
          faM('{}_tV = F A_{x+t} - P\\,\\ddot{a}_{x+t}') + '; the premium due at time ' + t + ' is the first payment of the annuity-due.'],
        why: faM('{}_{' + t + '}V = ' + tnum(F, 0) + '(' + fx(st.A, 5) + ') - ' + fx(Pr, 2) + '(' + fx(st.a, 4) + ')') + ' = ' + s[0] + '. ' + s[1] + ' uses ' + faM('\\ddot{a}_{' + x + '}') + ' (the annuity at the issue age) for the premiums. ' + s[2] + ' uses ' + faM('A_{' + x + '}') + ' (the issue age) for the benefit. ' + s[3] + ' drops the premium due at time ' + t + ', valuing the premiums as ' + faM('\\ddot{a}_{x+t} - 1') + '. ' + s[4] + ' ignores the future premiums.',
        meta: { kind: kind, x: x, t: t, F: F, P: Pr },
      });
    }
    if (kind === 'recursion') {
      const b = r.pick([50000, 100000, 200000]), P = r.int(15, 35) * 100, Vt = r.int(8, 40) * 1000, q = r.int(3, 25) / 1000, i = r.pick([0.04, 0.05, 0.06]), t = r.int(3, 18);
      const Vn = ((Vt + P) * (1 + i) - q * b) / (1 - q);
      if (r.rand() < 0.5) {
        const key = r2(Vn);
        return num({
          prompt: 'A life insurance of ' + usd(b, 0) + ' paid at the end of the year of death has a level net annual premium of ' + usd(P, 0) + ' payable in advance. The net premium policy value at the end of year ' + t + ' (before the premium then due) is ' + usd(Vt, 0) + ', the probability of death in policy year ' + (t + 1) + ' is ' + fx(q, 3) + ', and the annual effective interest rate is ' + pct(i, 0) + '. Find the policy value at the end of year ' + (t + 1) + ' (again before the next premium), to the nearest cent.',
          answer: key, tol: '0.01', unit: 'dollars',
          hints: ['Policy value recursion: ' + faM('({}_tV + P)(1 + i) = q_{x+t}\\,b + p_{x+t}\\,{}_{t+1}V') + '.',
            'Solve for ' + faM('{}_{t+1}V') + ': ' + faM('{}_{t+1}V = [({}_tV + P)(1+i) - q\\,b]/p') + '.'],
          why: faM('{}_{' + (t + 1) + '}V = [(' + tnum(Vt, 0) + ' + ' + tnum(P, 0) + ')(' + fx(1 + i, 2) + ') - ' + fx(q, 3) + '(' + tnum(b, 0) + ')]/' + fx(1 - q, 3) + ' = ' + tnum(key, 2)) + ', that is ' + usd(key) + '.',
          meta: { kind: kind, variant: 'forward', b: b, P: P, Vt: Vt, q: q, i: i, t: t },
        });
      }
      const Vn2 = Vn, key = faR5(q);
      return num({
        prompt: 'A life insurance of ' + usd(b, 0) + ' paid at the end of the year of death has a level net annual premium of ' + usd(P, 0) + ' payable in advance. The net premium policy values at the end of years ' + t + ' and ' + (t + 1) + ' (before the premium then due) are ' + usd(Vt, 0) + ' and ' + usd(Vn2) + ', and the annual effective interest rate is ' + pct(i, 0) + '. Find the probability of death in policy year ' + (t + 1) + ', to five decimal places.',
        answer: key, tol: '0.00001',
        hints: ['Policy value recursion: ' + faM('({}_tV + P)(1 + i) = q\\,b + (1 - q)\\,{}_{t+1}V') + '.',
          'Collect the terms in q: ' + faM('q\\,(b - {}_{t+1}V) = ({}_tV + P)(1+i) - {}_{t+1}V') + '.'],
        why: faM('q = [({}_{' + t + '}V + P)(1+i) - {}_{' + (t + 1) + '}V]/(b - {}_{' + (t + 1) + '}V) = [(' + tnum(Vt, 0) + ' + ' + tnum(P, 0) + ')(' + fx(1 + i, 2) + ') - ' + tnum(Vn2, 2) + ']/(' + tnum(b, 0) + ' - ' + tnum(Vn2, 2) + ') = ' + fx(key, 5)) + '.',
        meta: { kind: kind, variant: 'solve-q', b: b, P: P, Vt: Vt, Vn: Vn2, i: i, t: t },
      });
    }
    // v-table: backward recursion for an endowment insurance with a given premium
    const F = r.pick([50000, 100000, 200000]), P = Math.round(F * r.int(14, 16) / 100 / 100) * 100, i = r.pick([0.04, 0.05, 0.06]);
    const x = r.int(40, 60), q = []; for (let k = 0; k < 5; k++) q.push(r.int(3, 9) / 1000 + k * 0.002);
    q.forEach(function (z, k) { q[k] = roundTo(z, 3); });
    const V = [], Vu = []; V[5] = F; Vu[5] = F;
    for (let k = 4; k >= 0; k--) {
      V[k] = roundTo((q[k] * F + (1 - q[k]) * V[k + 1]) / (1 + i) - P, 2);
      Vu[k] = (q[k] * F + (1 - q[k]) * Vu[k + 1]) / (1 + i) - P;
    }
    const rows = [];
    for (let k = 0; k <= 5; k++) rows.push([String(k), k < 5 ? fx(q[k], 3) : '-', k < 5 ? { v: V[k], tol: roundTo(Math.max(0.01, Math.abs(V[k] - Vu[k]) + 0.005), 4) } : fmtc(F, 2)]);
    for (let k = 0; k < 5; k++) if (!(V[k] > 1000)) again();
    return tb({
      prompt: 'Cedar Ridge Assurance issues a 5-year endowment insurance to ' + who + ', aged ' + x + ': a benefit of ' + usd(F, 0) + ' is paid at the end of the year of death, or at the end of year 5 on survival. The annual premium of ' + usd(P, 0) + ' is paid in advance, and the annual effective interest rate is ' + pct(i, 0) + '. The probability of death ' + faM('q_{x+t}') + ' in policy year ' + faM('t+1') + ' is given for each year. Complete the table of net premium policy values ' + faM('{}_tV') + ' (at time ' + faM('t') + ', before the premium then due), working backward from ' + faM('{}_5V = ' + tnum(F, 0)) + ' with the recursion ' +
        faM('({}_tV + P)(1 + i) = q_{x+t}\\,F + p_{x+t}\\,{}_{t+1}V') + ', where ' + faM('F') + ' is the benefit and ' + faM('p_{x+t} = 1 - q_{x+t}') + '. Round each value to the nearest cent and use the rounded value in the next step.',
      header: ['$t$', '$q_{x+t}$', 'Policy value at $t$'], rows: rows,
      hints: ['Start at ' + faM('t = 5') + ', where the policy value is the maturity benefit, and solve the recursion for ' + faM('{}_tV') + ' in terms of ' + faM('{}_{t+1}V') + '.',
        faM('{}_tV = [q_{x+t}F + p_{x+t}\\,{}_{t+1}V]/(1+i) - P') + '.'],
      why: 'Working backward: ' + [4, 3, 2, 1, 0].map(function (k) { return faM('{}_{' + k + '}V = [' + fx(q[k], 3) + '(' + tnum(F, 0) + ') + ' + fx(1 - q[k], 3) + '(' + tnum(V[k + 1], 2) + ')]/' + fx(1 + i, 2) + ' - ' + tnum(P, 0) + ' = ' + tnum(V[k], 2)); }).join('; ') + '.',
      meta: { kind: kind, F: F, P: P, i: i, q: q, x: x },
    });
  };

  // ===================== A1-11 =====================
  G['A1-11'] = function (r) {
    const kind = r.pick(['gpv', 'gross-recursion', 'expense-mc']);
    const who = faName(r);
    if (kind === 'gpv' || kind === 'expense-mc') {
      const xt = faXN(r, [30, 35, 40, 45, 50], [5, 10, 15, 20]), x = xt[0], t = xt[1], F = r.pick([50000, 100000, 200000, 250000]);
      const s0 = faSV(x), st = faSV(x + t);
      const c = r.pick([0.04, 0.05, 0.06]), e = r.pick([20, 25, 30, 40]), s = r.pick([100, 150, 200, 250]);
      const G0 = r2(1.12 * F * s0.A / s0.a);
      const Vg = (F + s) * st.A + e * st.a - G0 * (1 - c) * st.a;
      const given = faM(faAgeA(x + t) + ' = ' + fx(st.A, 5)) + ' and ' + faM(faAgeD(x + t) + ' = ' + fx(st.a, 4));
      const setup = 'Harbor Point Life issued a whole life insurance of ' + usd(F, 0) + ' ' + t + ' years ago to ' + who + ', now aged ' + (x + t) + '. The benefit is paid at the end of the year of death. The gross annual premium is ' + usd(G0) + ', payable in advance for life. Renewal expenses are ' + pct(c, 0) + ' of each premium and ' + usd(e, 0) +
        ' per policy at the start of each policy year, and a settlement expense of ' + usd(s, 0) + ' is paid with the death benefit. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '.';
      if (kind === 'gpv') {
        const key = r2(Vg);
        return num({
          prompt: setup + ' Find the gross premium policy value now (time ' + t + ', before the premium and expense due), to the nearest cent.',
          answer: key, tol: '0.01', unit: 'dollars',
          hints: ['Gross premium policy value = APV of future benefits and expenses less APV of future gross premiums.',
            'Let ' + faM('s') + ' be the settlement expense, ' + faM('e') + ' the per-policy expense, ' + faM('c') + ' the percentage expense and ' + faM('G') + ' the gross premium: ' + faM('{}_tV^g = (F + s)A_{x+t} + e\\,\\ddot{a}_{x+t} - G(1 - c)\\,\\ddot{a}_{x+t}') + '.'],
          why: faM('{}_{' + t + '}V^g = (' + tnum(F + s, 0) + ')(' + fx(st.A, 5) + ') + ' + e + '(' + fx(st.a, 4) + ') - ' + fx(G0, 2) + '(' + fx(1 - c, 2) + ')(' + fx(st.a, 4) + ')') + ' = ' + usd(key) + '.',
          meta: { kind: kind, x: x, t: t, F: F, G: G0, c: c, e: e, s: s },
        });
      }
      const Pn = F * s0.A / s0.a;
      const vals = [Vg, (F + s) * st.A + e * st.a - G0 * st.a, (F + s) * st.A - G0 * (1 - c) * st.a, F * st.A - Pn * st.a, (F + s) * st.A + e * st.a - Pn * (1 - c) * st.a];
      faMcVals(vals);
      const sx = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: setup + ' What is the gross premium policy value now (time ' + t + ', before the premium and expense due)?',
        right: sx[0], wrong: sx.slice(1),
        hints: ['List the future cash flows with their loadings: benefit plus settlement expense, the annual expense, and the premium net of its percentage expense.',
          'Let ' + faM('s') + ' be the settlement expense, ' + faM('e') + ' the per-policy expense, ' + faM('c') + ' the percentage expense and ' + faM('G') + ' the gross premium: ' + faM('{}_tV^g = (F + s)A_{x+t} + (e - G(1-c))\\,\\ddot{a}_{x+t}') + '.'],
        why: faM('{}_{' + t + '}V^g = (' + tnum(F + s, 0) + ')(' + fx(st.A, 5) + ') + (' + e + ' - ' + fx(G0, 2) + '\\times ' + fx(1 - c, 2) + ')(' + fx(st.a, 4) + ')') + ' = ' + sx[0] + '. ' + sx[1] + ' forgets that the percentage expense reduces the premium income (it uses the full premium ' + faM('G') + ' instead of ' + faM('G(1-c)') + '). ' + sx[2] + ' leaves out the annual per-policy expense. ' + sx[3] + ' is the net premium policy value, with the net premium ' + usd(Pn) + ' and no expenses. ' + sx[4] + ' applies the expense loading to the net premium ' + usd(Pn) + ' instead of the gross premium that is actually collected.',
        meta: { kind: kind, x: x, t: t, F: F, G: G0, c: c, e: e, s: s },
      });
    }
    // gross-recursion
    const x = r.pick([35, 40, 45, 50, 55, 60]), F = r.pick([50000, 100000, 250000]), first = r.rand() < 0.5, t = first ? 0 : r.int(2, 9);
    const s0 = faSV(x), qx = faSV(x + t).q, s = r.pick([100, 150, 200]);
    const G0 = r2(1.12 * F * s0.A / s0.a);
    const c1 = r.pick([0.3, 0.4, 0.5]), e1 = r.pick([80, 100, 150, 200]), c = r.pick([0.04, 0.05, 0.06]), e = r.pick([20, 25, 30]);
    const Vt = first ? 0 : r.int(2, 40) * 100;
    const cc = first ? c1 : c, ee = first ? e1 : e;
    const Vn = ((Vt + G0 * (1 - cc) - ee) * 1.05 - qx * (F + s)) / (1 - qx), key = r2(Vn);
    if (Math.abs(Vn) < 1) again();
    return num({
      prompt: 'A whole life insurance of ' + usd(F, 0) + ' is issued to ' + who + ', aged ' + x + ', with a gross annual premium of ' + usd(G0) + ' payable in advance. The benefit is paid at the end of the year of death along with a settlement expense of ' + usd(s, 0) + '. ' +
        (first ? 'In the first policy year expenses are ' + pct(c1, 0) + ' of the premium plus ' + usd(e1, 0) + ' per policy at the start of the year.' : 'In every policy year after the first, expenses are ' + pct(c, 0) + ' of the premium plus ' + usd(e, 0) + ' per policy at the start of the year, and the gross premium policy value at the end of year ' + t + ' (before the premium and expenses then due) is ' + usd(Vt, 0) + '.') +
        ' The probability of death in policy year ' + (t + 1) + ' is ' + faM('q_{' + (x + t) + '} = ' + fx(qx, 6)) + ' and the annual effective interest rate is 5%. Find the gross premium policy value at the end of year ' + (t + 1) + ' (before the next premium and expenses), to the nearest cent. If the value is negative, give it with its minus sign.',
      answer: key, tol: '0.01', unit: 'dollars',
      hints: ['Recursion with expenses: ' + faM('({}_tV^g + G - c\\,G - e)(1 + i) = q\\,(F + s) + p\\,{}_{t+1}V^g') + ', where ' + faM('c') + ' is the percentage expense, ' + faM('e') + ' the per-policy expense, ' + faM('G') + ' the gross premium, ' + faM('s') + ' the settlement expense and ' + faM('p = 1 - q') + '.',
        'Solve for ' + faM('{}_{t+1}V^g') + (first ? '; at the start of the policy the policy value is 0.' : '.')],
      why: faM('{}_{' + (t + 1) + '}V^g = [(' + tnum(Vt, 0) + ' + ' + fx(G0, 2) + '(' + fx(1 - cc, 2) + ') - ' + ee + ')(1.05) - ' + fx(qx, 6) + '(' + tnum(F + s, 0) + ')]/' + fx(1 - qx, 6)) + ' = ' + usd(key) + (first ? (key < 0 ? '. The value is negative because the first-year expenses exceed what the premium, with interest, can pay for after the cost of insurance.' : '. The value is positive: the premium net of the first-year expenses, with interest, more than pays the expected cost of insurance for the year.') : '.'),
      meta: { kind: kind, first: first, x: x, t: t, F: F, G: G0, c1: c1, e1: e1, c: c, e: e, s: s, Vt: Vt },
    });
  };

  // ===================== A1-12 =====================
  G['A1-12'] = function (r) {
    const kind = r.pick(['retro-V', 'negative-V', 'asset-share', 'retro-mc']);
    const who = faName(r);
    if (kind === 'retro-V' || kind === 'retro-mc') {
      const xt = faXN(r, [30, 35, 40, 45, 50, 55], [10, 15, 20]), x = xt[0], t = xt[1], F = r.pick([50000, 100000, 200000, 250000]);
      const s0 = faSV(x), st = faSV(x + t), tE = faEn(x, t);
      const P = r2(F * s0.A / s0.a);
      const tA = s0.a - tE * st.a, tT = s0.A - tE * st.A;
      const retro = (P * tA - F * tT) / tE, prosp = F * st.A - P * st.a;
      const given = faM(faAgeA(x) + ' = ' + fx(s0.A, 5) + ',\\; ' + faAgeD(x) + ' = ' + fx(s0.a, 4) + ',\\; ' + faAgeA(x + t) + ' = ' + fx(st.A, 5) + ',\\; ' + faAgeD(x + t) + ' = ' + fx(st.a, 4) + ',\\; {}_{' + t + '}E_{' + x + '} = ' + fx(tE, 5));
      if (kind === 'retro-V') {
        const key = r2(retro);
        return num({
          prompt: 'A whole life insurance of ' + usd(F, 0) + ' issued at age ' + x + ' pays the benefit at the end of the year of death; the net annual premium is ' + usd(P) + ' payable in advance for life. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. Use the retrospective formula to find the net premium policy value ' + faM('{}_{' + t + '}V') + ' at time ' + t + ' (before the premium then due), to the nearest cent.',
          answer: key, tol: faTolOf(key, [r2(prosp)], 0.01), unit: 'dollars',
          hints: ['Retrospective: accumulate the premiums paid and subtract the cost of insurance for the ' + t + ' years, both with interest and survival: ' + faM('{}_tV = \\dfrac{P\\,\\ddot{a}_{x:' + faAng('t') + '} - F\\,A^{\\;1}_{x:' + faAng('t') + '}}{{}_tE_x}') + '.',
            faM('\\ddot{a}_{x:' + faAng('t') + '} = \\ddot{a}_x - {}_tE_x\\ddot{a}_{x+t}') + ' and ' + faM('A^{\\;1}_{x:' + faAng('t') + '} = A_x - {}_tE_xA_{x+t}') + '.'],
          why: faM('\\ddot{a}_{' + x + ':' + faAng(t) + '} = ' + fx(s0.a, 4) + ' - ' + fx(tE, 5) + '(' + fx(st.a, 4) + ') = ' + fx(tA, 5)) + ' and ' + faM('A^{\\;1}_{' + x + ':' + faAng(t) + '} = ' + fx(s0.A, 5) + ' - ' + fx(tE, 5) + '(' + fx(st.A, 5) + ') = ' + fx(tT, 6)) + '. So ' + faM('{}_{' + t + '}V = [' + fx(P, 2) + '(' + fx(tA, 5) + ') - ' + tnum(F, 0) + '(' + fx(tT, 6) + ')]/' + fx(tE, 5)) + ' = ' + usd(key) + '. The prospective value ' + faM('F A_{x+t} - P\\ddot{a}_{x+t}') + ' agrees to within rounding of the printed table values.',
          meta: { kind: kind, x: x, t: t, F: F, P: P },
        });
      }
      const vals = [retro, P * tA - F * tT, (P * tA - F * tT) * tE, P * tA / tE, (P * tA - F * tT) * Math.pow(1.05, t)];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v); });
      return mc(r, {
        prompt: 'A whole life insurance of ' + usd(F, 0) + ' issued at age ' + x + ' pays the benefit at the end of the year of death; the net annual premium is ' + usd(P) + ' payable in advance for life. Mortality follows the Standard Ultimate Life Table at 5% interest, with ' + given + '. What is the net premium policy value at time ' + t + ' (before the premium then due), computed retrospectively?',
        right: s[0], wrong: s.slice(1),
        hints: ['The retrospective value is the accumulated premiums less the accumulated death claims, per survivor: divide the APVs over the first ' + t + ' years by ' + faM('{}_tE_x') + '.',
          faM('{}_tV = [P\\,\\ddot{a}_{x:' + faAng('t') + '} - F\\,A^{\\;1}_{x:' + faAng('t') + '}]/{}_tE_x') + '.'],
        why: faM('{}_{' + t + '}V = [' + fx(P, 2) + '(' + fx(tA, 5) + ') - ' + tnum(F, 0) + '(' + fx(tT, 6) + ')]/' + fx(tE, 5)) + ' = ' + s[0] + '. ' + s[1] + ' is the APV of the first ' + t + ' years\' premiums less claims at issue, not accumulated to time ' + t + '. ' + s[2] + ' multiplies by ' + faM('{}_tE_x') + ' instead of dividing. ' + s[3] + ' leaves out the cost of insurance. ' + s[4] + ' accumulates with interest only, ignoring the survivorship that ' + faM('1/{}_tE_x') + ' includes.',
        meta: { kind: kind, x: x, t: t, F: F, P: P },
      });
    }
    if (kind === 'negative-V') {
      const F = r.pick([100000, 200000, 400000]), i = r.pick([0.04, 0.05, 0.06]), q0 = r.int(4, 12) / 1000, g = r.pick([1.12, 1.15, 1.2]), t = r.int(1, 2);
      const q = [0, 1, 2, 3].map(function (k) { return roundTo(q0 * Math.pow(g, k), 4); }), b = [F, 0.75 * F, 0.5 * F, 0.25 * F];
      let num_ = 0, den = 0, surv = 1;
      for (let k = 0; k < 4; k++) { num_ += Math.pow(1 + i, -(k + 1)) * surv * q[k] * b[k]; den += Math.pow(1 + i, -k) * surv; surv *= 1 - q[k]; }
      const P = num_ / den, Pr = r2(P);
      let V = 0, Vr = 0;
      for (let k = 0; k < t; k++) { V = ((V + P) * (1 + i) - q[k] * b[k]) / (1 - q[k]); Vr = ((Vr + Pr) * (1 + i) - q[k] * b[k]) / (1 - q[k]); }
      const key = r2(V);
      if (!(V < -1)) again();
      return num({
        prompt: 'A 4-year decreasing term insurance pays ' + usd(b[0], 0) + ', ' + usd(b[1], 0) + ', ' + usd(b[2], 0) + ' and ' + usd(b[3], 0) + ' at the end of the year of death in years 1, 2, 3 and 4. The probabilities of death in the four years are ' + q.map(function (z) { return fx(z, 4); }).join(', ') + ' (each for a life alive at the start of that year), and the annual effective interest rate is ' + pct(i, 0) + '. A level net premium is paid at the start of each year while the insured lives, set by the equivalence principle. Find the net premium policy value at the end of year ' + t + ' (before the next premium), to the nearest cent. The value is negative: enter it with its minus sign.',
        answer: key, tol: faTolOf(key, [r2(Vr)], 0.01), unit: 'dollars',
        hints: ['Find the net premium first: ' + faM('P = \\sum_k v^{k+1}\\,{}_kp_x\\,q_k\\,b_{k+1}\\Big/\\sum_k v^k\\,{}_kp_x') + ' over ' + faM('k = 0, 1, 2, 3') + ', where ' + faM('q_k') + ' is the death probability in year ' + faM('k+1') + ' and ' + faM('b_{k+1}') + ' the benefit for that year.',
          'Then run the recursion forward from ' + faM('{}_0V = 0') + ': ' + faM('{}_{k+1}V = [({}_kV + P)(1+i) - q_k b_{k+1}]/(1 - q_k)') + '.'],
        why: 'The premium is ' + faM('P = ' + fx(num_, 4) + '/' + fx(den, 6) + ' = ' + fx(P, 4)) + '. Recursion: ' + (t === 1 ? faM('{}_1V = [(0 + ' + fx(P, 4) + ')(' + fx(1 + i, 2) + ') - ' + fx(q[0], 4) + '(' + tnum(b[0], 0) + ')]/' + fx(1 - q[0], 4) + ' = ' + tnum(V, 2)) : 'first ' + faM('{}_1V = ' + tnum(((P) * (1 + i) - q[0] * b[0]) / (1 - q[0]), 2)) + ', then ' + faM('{}_2V = [({}_1V + P)(' + fx(1 + i, 2) + ') - ' + fx(q[1], 4) + '(' + tnum(b[1], 0) + ')]/' + fx(1 - q[1], 4) + ' = ' + tnum(V, 2))) + '. The value is negative because the death cost in the early years, when the benefit is large, exceeds the level premium, so the policy value is ' + usd(key) + '.',
        meta: { kind: kind, F: F, i: i, q: q, b: b, t: t },
      });
    }
    // asset-share
    const F = r.pick([50000, 100000, 200000]), G0 = r.int(7, 16) * 100 + r.int(0, 3) * 25, i = r.pick([0.05, 0.06, 0.07]);
    const c1 = r.pick([0.3, 0.4, 0.45]), c = r.pick([0.05, 0.06, 0.08]), e1 = r.pick([100, 150, 200]), e = r.pick([20, 25, 30]);
    const q = [r.int(15, 30) / 10000, r.int(25, 40) / 10000, r.int(35, 55) / 10000];
    const cs = [c1, c, c], es = [e1, e, e];
    let AS = 0, ASr = 0;
    for (let k = 0; k < 3; k++) { AS = ((AS + G0 * (1 - cs[k]) - es[k]) * (1 + i) - q[k] * F) / (1 - q[k]); ASr = roundTo(((ASr + G0 * (1 - cs[k]) - es[k]) * (1 + i) - q[k] * F) / (1 - q[k]), 2); }
    const key = r2(AS);
    return num({
      prompt: 'Redwood Fidelity Life sold a block of life insurance policies three years ago, each with a death benefit of ' + usd(F, 0) + ' paid at the end of the year of death and a gross annual premium of ' + usd(G0) + ' payable in advance. In the first year expenses are ' + pct(c1, 0) + ' of the premium plus ' + usd(e1, 0) + ' per policy; in each later year they are ' + pct(c, 0) + ' of the premium plus ' + usd(e, 0) + ' per policy, all at the start of the year. Assume no withdrawals. Funds earn interest at an annual effective rate of ' + pct(i, 0) + ', and the probabilities of death actually experienced in policy years 1, 2 and 3 are ' + q.map(function (z) { return fx(z, 4); }).join(', ') +
        '. Find the asset share per policy in force at the end of year 3 (the accumulated fund per surviving policy, the death benefits being paid from the fund), to the nearest cent.',
      answer: key, tol: faTolOf(key, [r2(ASr)], 0.01), unit: 'dollars',
      hints: ['Year by year: ' + faM('AS_k = [(AS_{k-1} + G(1 - c_k) - e_k)(1 + i) - q_k F]/(1 - q_k)') + ', where ' + faM('G') + ' is the gross premium, ' + faM('c_k') + ' and ' + faM('e_k') + ' are the percentage and per-policy expenses in year ' + faM('k') + ', ' + faM('q_k') + ' is the probability of death and ' + faM('F') + ' the death benefit; ' + faM('AS_0 = 0') + '.',
        'The fund per policy in force is what remains after the death benefits are paid, shared among the survivors.'],
      why: (function () { const out = []; let a = 0; for (let k = 0; k < 3; k++) { const n2 = ((a + G0 * (1 - cs[k]) - es[k]) * (1 + i) - q[k] * F) / (1 - q[k]); out.push(faM('AS_' + (k + 1) + ' = [(' + fx(a, 2) + ' + ' + fx(G0 * (1 - cs[k]), 2) + ' - ' + es[k] + ')(' + fx(1 + i, 2) + ') - ' + fx(q[k], 4) + '(' + tnum(F, 0) + ')]/' + fx(1 - q[k], 4) + ' = ' + tnum(n2, 2))); a = n2; } return out.join('; '); })() + '. So the asset share is ' + usd(key) + '.',
      meta: { kind: kind, F: F, G: G0, i: i, c: cs, e: es, q: q },
    });
  };

  // ---------- A2 helpers: severity models in the Loss Models parameterizations ----------
  // sev = { k: 'exp', th } or { k: 'par', al, th }; lev(x) = E[X ^ x], sf(x) = Pr(X > x)
  function faLev(s, x) {
    if (x <= 0) return 0;
    if (s.k === 'exp') return s.th * (1 - Math.exp(-x / s.th));
    return s.th / (s.al - 1) * (1 - Math.pow(s.th / (x + s.th), s.al - 1));
  }
  function faSf(s, x) { return s.k === 'exp' ? Math.exp(-x / s.th) : Math.pow(s.th / (x + s.th), s.al); }
  function faMean(s) { return s.k === 'exp' ? s.th : s.th / (s.al - 1); }
  function faSevText(s) { return s.k === 'exp' ? 'an exponential distribution with mean ' + faM('\\theta = \\$' + tnum(s.th, 0)) : 'a Pareto distribution with ' + faM('\\alpha = ' + s.al) + ' and ' + faM('\\theta = \\$' + tnum(s.th, 0)) + ', so that ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}'); }
  function faSevTex(s) { return s.k === 'exp' ? 'Exponential}(\\theta = ' + tnum(s.th, 0) + ')' : 'Pareto}(\\alpha = ' + s.al + ',\\ \\theta = ' + tnum(s.th, 0) + ')'; }
  function faRandSev(r, kinds) {
    const k = r.pick(kinds || ['exp', 'par']);
    if (k === 'exp') return { k: 'exp', th: r.int(10, 60) * 100 };
    return { k: 'par', al: r.pick([2, 3, 4]), th: r.int(20, 90) * 100 };
  }
  // expected payment per loss (or per payment) with an ordinary deductible d, maximum covered loss u, coinsurance a, inflation rr on the loss
  function faPayment(s, d, u, a, rr, per) {
    const f = 1 + rr, top = u == null ? Infinity : u / f;
    const lev = function (x) { return x === Infinity ? faMean(s) : faLev(s, x); };
    const perLoss = a * f * (lev(top) - faLev(s, d / f));
    return per === 'payment' ? perLoss / faSf(s, d / f) : perLoss;
  }

  // ===================== A2-01 =====================
  G['A2-01'] = function (r) {
    const kind = r.pick(['quota-share', 'surplus-share', 'xol-stoploss', 'claims-made-mc']);
    const co = faCoP(r);
    if (kind === 'quota-share') {
      const P = r.int(80, 200) * 100000, lr = r.int(55, 85) / 100, L = P * lr, e = r.pick([0.25, 0.28, 0.3, 0.32]), q = r.pick([0.3, 0.4, 0.5, 0.25]), c = r.pick([0.25, 0.3, 0.35]);
      const key = Math.round((1 - q) * (P - L) - e * P + c * q * P);
      return num({
        prompt: co + ' writes a book of homeowners policies with ' + usd(P, 0) + ' of earned premium and incurs losses of ' + usd(L, 0) + '. Its own expenses are ' + pct(e, 0) + ' of the gross premium. It has a ' + pct(q, 0) + ' quota share treaty: it cedes ' + pct(q, 0) + ' of the premium and of every loss to a reinsurer, who pays a ceding commission of ' + pct(c, 0) +
          ' of the ceded premium. Find the insurer\'s underwriting result (premium kept plus ceding commission, less retained losses and its expenses), to the nearest dollar. If it is a loss, enter it with a minus sign.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['Under quota share the insurer keeps ' + fx(1 - q, 2) + ' of the premium and of the losses; the commission is a percentage of the ceded premium only.',
          'Result = retained premium + ceding commission − retained losses − expenses (the expenses are on the gross premium).'],
        why: 'Retained premium is ' + usd((1 - q) * P, 0) + ' and retained losses are ' + usd((1 - q) * L, 0) + '. The ceding commission is ' + pct(c, 0) + ' × ' + usd(q * P, 0) + ' = ' + usd(c * q * P, 0) + ', and expenses are ' + pct(e, 0) + ' × ' + usd(P, 0) + ' = ' + usd(e * P, 0) + '. The result is ' + usd((1 - q) * P, 0) + ' + ' + usd(c * q * P, 0) + ' − ' + usd((1 - q) * L, 0) + ' − ' + usd(e * P, 0) + ' = ' + (key < 0 ? '−' : '') + usd(Math.abs(key), 0) + '.',
        meta: { kind: kind, P: P, L: L, e: e, q: q, c: c },
      });
    }
    if (kind === 'surplus-share') {
      const R = r.pick([100000, 200000, 250000]), k = r.pick([3, 4, 5]);
      const S = [R * r.pick([0.5, 0.8]), R * r.pick([1.5, 2, 2.5]), R * r.pick([3, 3.5, 4]) , R * (k + 1 + r.pick([0.5, 1, 2]))].map(function (v) { return Math.round(v); });
      const Ls = S.map(function (s) { return Math.round(s * r.int(10, 60) / 100 / 1000) * 1000; });
      const frac = S.map(function (s) { return Math.min(Math.max(s - R, 0), k * R) / s; });
      const rec = Ls.reduce(function (a, l, j) { return a + frac[j] * l; }, 0), key = Math.round(rec);
      return num({
        prompt: co + ' has a surplus share treaty on its property risks with a retention of ' + usd(R, 0) + ' per risk and a capacity of ' + k + ' lines (so the reinsurer takes up to ' + usd(k * R, 0) + ' of the sum insured above the retention). Each loss is shared in the same proportion as the sum insured. Four risks suffer losses: sums insured ' + S.map(function (s) { return usd(s, 0); }).join(', ') + ' with losses ' + Ls.map(function (l) { return usd(l, 0); }).join(', ') +
          ' respectively. Find the total amount the reinsurer pays, to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['For a risk with sum insured ' + faM('S') + ', the ceded fraction is ' + faM('\\min(\\max(S - R, 0),\\ kR)/S') + ', where ' + faM('R = \\$' + tnum(R, 0)) + ' is the retention and ' + faM('kR = \\$' + tnum(k * R, 0)) + ' is the capacity (' + faM('k = ' + k) + ' lines). The reinsurer pays that fraction of the loss.',
          'A risk below the retention cedes nothing; a risk above retention plus capacity cedes only the capacity.'],
        why: S.map(function (s, j) { return 'Risk ' + (j + 1) + ': ceded fraction ' + fx(frac[j], 4) + ', reinsurer pays ' + usd(frac[j] * Ls[j], 2); }).join('; ') + '. The total is ' + usd(rec, 2) + ', about ' + usd(key, 0) + '.',
        meta: { kind: kind, R: R, k: k, S: S, L: Ls },
      });
    }
    if (kind === 'xol-stoploss') {
      if (r.rand() < 0.5) {
        const R = r.pick([100000, 150000, 250000]), Lim = r.pick([200000, 300000, 400000]);
        const ev = []; for (let j = 0; j < 6; j++) ev.push(r.int(15, 90) * 10000 + (j === 0 ? 400000 : 0));
        const rec = ev.reduce(function (a, l) { return a + Math.min(Math.max(l - R, 0), Lim); }, 0), tot = ev.reduce(function (a, l) { return a + l; }, 0), key = tot - rec;
        return num({
          prompt: co + ' has a per-occurrence excess of loss treaty covering ' + usd(Lim, 0) + ' in excess of ' + usd(R, 0) + ' for each occurrence (the reinsurer pays the part of each occurrence loss above ' + usd(R, 0) + ', up to ' + usd(Lim, 0) + '). Six occurrences produce losses of ' + ev.map(function (l) { return usd(l, 0); }).join(', ') + '. How much of the total loss does the insurer retain (including any amount above the top of the layer), to the nearest dollar?',
          answer: key, tol: faDollarTol, unit: 'dollars',
          hints: ['For each occurrence loss ' + faM('X') + ', the reinsurer pays ' + faM('\\min(\\max(X - ' + tnum(R, 0) + ', 0),\\ ' + tnum(Lim, 0) + ')') + ': the part above the retention, capped at the layer limit.',
            'The insurer keeps total losses minus total recoveries.'],
          why: 'Recoveries by occurrence: ' + ev.map(function (l) { return usd(Math.min(Math.max(l - R, 0), Lim), 0); }).join(', ') + ', total ' + usd(rec, 0) + '. Total losses are ' + usd(tot, 0) + ', so the insurer retains ' + usd(tot, 0) + ' − ' + usd(rec, 0) + ' = ' + usd(key, 0) + '.',
          meta: { kind: kind, variant: 'xol', R: R, Lim: Lim, ev: ev },
        });
      }
      const P = r.int(40, 120) * 100000, a = r.pick([0.7, 0.75, 0.8]), b = r.pick([0.1, 0.15, 0.2]), lr = r.int(80, 120) / 100, L = P * lr;
      const rec = Math.min(Math.max(L - a * P, 0), b * P), key = Math.round(L - rec);
      return num({
        prompt: co + ' buys an aggregate stop-loss treaty on its commercial auto book: the reinsurer pays aggregate losses above ' + pct(a, 0) + ' of the earned premium, up to a limit of ' + pct(b, 0) + ' of the earned premium. Earned premium is ' + usd(P, 0) + ' and aggregate losses are ' + usd(L, 0) + '. Find the insurer\'s net retained losses after the treaty, to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['The attachment point is ' + pct(a, 0) + ' of premium and the limit is ' + pct(b, 0) + ' of premium.',
          faM('\\text{Recovery} = \\min(\\max(L - \\text{attachment}, 0),\\ \\text{limit})') + ', where ' + faM('L') + ' is aggregate losses; retained = losses − recovery.'],
        why: 'The attachment point is ' + usd(a * P, 0) + ' and the limit is ' + usd(b * P, 0) + '. The recovery is ' + faM('\\min(\\max(\\$' + tnum(L, 0) + ' - \\$' + tnum(a * P, 0) + ', 0),\\ \\$' + tnum(b * P, 0) + ')') + ' = ' + usd(rec, 0) + ', so the insurer retains ' + usd(L, 0) + ' − ' + usd(rec, 0) + ' = ' + usd(key, 0) + '.',
        meta: { kind: kind, variant: 'stop', P: P, a: a, b: b, L: L },
      });
    }
    // claims-made-mc
    const y0 = 2026, retro = 2024, cl = [];
    [[2026, 2026], [2026, 2027], [2025, 2026], [2023, 2026], [2024, 2025]].forEach(function (t) { cl.push({ occ: t[0], rep: t[1], amt: r.int(8, 90) * 5000 }); });
    for (let j = 0; j < 3; j++) { const occ = r.int(2023, 2026), rep = Math.min(2027, occ + r.int(0, 2)); cl.push({ occ: occ, rep: rep, amt: r.int(8, 90) * 5000 }); }
    const cl0 = cl.slice(); cl.length = 0; r.shuffle(cl0).forEach(function (c) { cl.push(c); });
    const sumf = function (f) { return cl.reduce(function (a, c) { return a + (f(c) ? c.amt : 0); }, 0); };
    const vals = [sumf(function (c) { return c.rep === y0 && c.occ >= retro; }), sumf(function (c) { return c.occ === y0; }), sumf(function (c) { return c.rep === y0; }), sumf(function (c) { return c.occ >= retro && c.rep <= y0; }), sumf(function (c) { return c.occ === y0 && c.rep === y0; })];
    if (!(vals[0] > 0)) again();
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v, 0); });
    return mc(r, {
      prompt: 'Bayview Mutual issues professional liability policies on a claims-made basis. The ' + y0 + ' policy (in force during calendar year ' + y0 + ') has a retroactive date of January 1, ' + retro + ': it pays a claim if the claim is reported during ' + y0 + ' and the event that caused it happened on or after the retroactive date. Eight claims are known, with the year of the event, the year the claim was reported, and the amount:' +
        faTable(['Claim', 'Year of event', 'Year reported', 'Amount'], cl.map(function (c, j) { return [String(j + 1), String(c.occ), String(c.rep), usd(c.amt, 0)]; })) + 'How much does the ' + y0 + ' claims-made policy pay?',
      right: s[0], wrong: s.slice(1),
      hints: ['A claims-made policy looks at when the claim is reported (and at the retroactive date), not only when the event happened.',
        'Keep the claims reported in ' + y0 + ' with an event date on or after January 1, ' + retro + '.'],
      why: 'The ' + y0 + ' claims-made policy pays the claims reported in ' + y0 + ' whose event is on or after the retroactive date, a total of ' + s[0] + '. ' + s[1] + ' is what an occurrence policy for ' + y0 + ' would pay: every claim with an ' + y0 + ' event, however late it is reported. ' + s[2] + ' ignores the retroactive date. ' + s[3] + ' includes claims reported before ' + y0 + ', which earlier policies pay. ' + s[4] + ' requires both the event and the report to fall in ' + y0 + ', which is neither basis.',
      meta: { kind: kind, y0: y0, retro: retro, claims: cl },
    });
  };

  // ===================== A2-02 =====================
  G['A2-02'] = function (r) {
    const kind = r.pick(['pay', 'ler', 'franchise-mc']);
    const co = faCoP(r);
    if (kind === 'pay') {
      const s = faRandSev(r), d = r.int(2, 12) * 50 * (s.th >= 3000 ? 2 : 1), a = r.pick([1, 0.9, 0.8]), rr = r.pick([0, 0, 0.05, 0.08, 0.1]);
      const ud = Math.round((s.th * r.int(10, 40) / 10) / 500) * 500, u = d + Math.max(ud, 500);
      const per = r.pick(['loss', 'payment']), useLimit = r.rand() < 0.5;
      const key = r2(faPayment(s, d, u, a, rr, per));
      if (!(key > 1)) again();
      const y = a * (u - d);
      return num({
        prompt: co + ' covers losses ' + faM('X') + ' that follow ' + faSevText(s) + '. The policy has an ordinary deductible of ' + usd(d, 0) + (useLimit ? ' and a policy limit of ' + usd(y, 0) + ' (the most it pays on one loss, after coinsurance)' : ' and a maximum covered loss of ' + usd(u, 0)) + (a < 1 ? ', and the insurer pays ' + pct(a, 0) + ' of the covered loss above the deductible (coinsurance)' : '') +
          '. ' + (rr > 0 ? 'Losses will be ' + pct(rr, 0) + ' higher next year than the distribution above because of inflation, while the deductible and the limit stay the same. ' : '') + 'Find the expected payment per ' + per + ', to the nearest cent.',
        answer: key, tol: '0.01', unit: 'dollars',
        hints: ['Inflate the loss (multiply by ' + fx(1 + rr, 2) + ') and then apply the deductible and the limit. Equivalent: use the original distribution at ' + faM('d/' + fx(1 + rr, 2)) + ' and ' + faM('u/' + fx(1 + rr, 2)) + '.',
          faM('E[Y^L] = \\alpha_c(1+r)\\{E[X\\wedge u/(1+r)] - E[X\\wedge d/(1+r)]\\}') + (per === 'payment' ? ', and divide by ' + faM('\\Pr(X > d/(1+r))') + ' for the expected payment per payment.' : '.') + (useLimit ? ' The maximum covered loss is the deductible plus the limit divided by the coinsurance.' : '')],
        why: 'The maximum covered loss is ' + usd(u, 0) + (useLimit ? ' (the deductible plus ' + usd(y, 0) + '/' + fx(a, 2) + ')' : '') + '. With inflation factor ' + fx(1 + rr, 2) + ', ' + faM('E[X\\wedge ' + fx(u / (1 + rr), 2) + '] = ' + fx(faLev(s, u / (1 + rr)), 4) + '),\\; E[X\\wedge ' + fx(d / (1 + rr), 2) + '] = ' + fx(faLev(s, d / (1 + rr)), 4)).replace('),', ',') + '. The expected payment per loss is ' + fx(a, 2) + ' × ' + fx(1 + rr, 2) + ' × (' + fx(faLev(s, u / (1 + rr)), 4) + ' − ' + fx(faLev(s, d / (1 + rr)), 4) + ') = ' + usd(faPayment(s, d, u, a, rr, 'loss')) +
          (per === 'payment' ? '. Divide by the probability a loss exceeds the deductible, ' + fx(faSf(s, d / (1 + rr)), 6) + ', to get ' + usd(key) + ' per payment.' : '.'),
        meta: { kind: kind, sev: s, d: d, u: u, a: a, rr: rr, per: per },
      });
    }
    if (kind === 'ler') {
      const s = faRandSev(r), d = r.int(2, 14) * 100, rr = r.pick([0, 0, 0.05, 0.1, 0.15]);
      const key = r2(100 * faLev(s, d / (1 + rr)) / faMean(s));
      return num({
        prompt: 'Losses on a ' + co + ' product follow ' + faSevText(s) + (rr > 0 ? ' today; next year every loss will be ' + pct(rr, 0) + ' larger' : '') + '. The insurer is considering an ordinary deductible of ' + usd(d, 0) + (rr > 0 ? ' (not indexed)' : '') + '. Find the loss elimination ratio ' + (rr > 0 ? 'next year' : '') + ', as a percent to two decimal places.',
        answer: key, tol: '0.01', unit: '%',
        hints: ['The loss elimination ratio is the fraction of expected losses removed by the deductible: ' + faM('E[X\\wedge d]/E[X]') + '.',
          rr > 0 ? 'With inflation, losses are ' + faM('(1+r)X') + ', so the ratio is ' + faM('E[X\\wedge d/(1+r)]/E[X]') + ' (the ' + faM('1+r') + ' cancels).' : 'Use the limited expected value of the stated distribution at the deductible.'],
        why: faM('E[X\\wedge ' + fx(d / (1 + rr), 2) + '] = ' + fx(faLev(s, d / (1 + rr)), 4)) + ' and ' + faM('E[X] = ' + fx(faMean(s), 2)) + ', so the loss elimination ratio is ' + fx(faLev(s, d / (1 + rr)), 4) + '/' + fx(faMean(s), 2) + ' = ' + fx(key, 2) + '%.',
        meta: { kind: kind, sev: s, d: d, rr: rr },
      });
    }
    // franchise deductible, exponential severity, inflation
    const th = r.int(10, 50) * 100, d = r.int(3, 12) * 100, rr = r.pick([0.05, 0.08, 0.1, 0.12]);
    const dp = d / (1 + rr), Sp = Math.exp(-dp / th), S0 = Math.exp(-d / th), lev = function (x) { return th * (1 - Math.exp(-x / th)); };
    const right = (1 + rr) * (th - lev(dp)) + d * Sp;
    const vals = [right, (1 + rr) * (th - lev(dp)), (1 + rr) * (th - lev(d) + d * S0), right / Sp, (1 + rr) * (th - lev(d))];
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v); });
    return mc(r, {
      prompt: co + ' covers losses that follow an exponential distribution with mean ' + usd(th, 0) + ' this year. Next year every loss will be ' + pct(rr, 0) + ' higher because of inflation. The policy has a franchise deductible of ' + usd(d, 0) + ' (not indexed): if the loss is at most ' + usd(d, 0) + ' nothing is paid; if it is larger, the full loss is paid. What is the expected payment per loss next year?',
      right: s[0], wrong: s.slice(1),
      hints: ['Inflate first: next year\'s loss is ' + faM('X^* = ' + fx(1 + rr, 2) + 'X') + ' and the franchise deductible applies to ' + faM('X^*') + '.',
        'Payment per loss = ' + faM('E[X^*] - E[X^*\\wedge d] + d\\,\\Pr(X^* > d)') + ' for a franchise deductible; the last term pays the part below the deductible whenever the loss exceeds it.'],
      why: faM('X^* = ' + fx(1 + rr, 2) + 'X') + ', so ' + faM('E[X^*\\wedge ' + tnum(d, 0) + '] = ' + fx(1 + rr, 2) + 'E[X\\wedge ' + fx(dp, 2) + ']') + ' and ' + faM('\\Pr(X^* > ' + tnum(d, 0) + ') = e^{-' + fx(dp, 2) + '/' + tnum(th, 0) + '} = ' + fx(Sp, 5)) + '. The payment per loss is ' + fx(1 + rr, 2) + '(' + fx(th, 0) + ' − ' + fx(lev(dp), 2) + ') + ' + fx(d, 0) + ' × ' + fx(Sp, 5) + ' = ' + s[0] + '. ' + s[1] + ' treats the deductible as ordinary (it leaves out the ' + usd(d, 0) + ' paid on losses above it). ' + s[2] + ' applies the inflation after the deductible: it uses the deductible at its original size inside the original distribution. ' + s[3] + ' is the payment per payment (divided by the probability of a payment). ' + s[4] + ' is an ordinary deductible with inflation applied after the deductible, both errors.',
      meta: { kind: kind, th: th, d: d, rr: rr },
    });
  };

  // ===================== A2-03 =====================
  G['A2-03'] = function (r) {
    const kind = r.pick(['pareto-tvar', 'lognormal', 'pareto-moments', 'tail-mc']);
    const co = faCoP(r);
    if (kind === 'pareto-tvar' || kind === 'tail-mc') {
      const al = r.pick([2, 2.5, 3, 4]), th = r.int(10, 80) * 100, p = r.pick([0.9, 0.95, 0.99]);
      const VaR = th * (Math.pow(1 - p, -1 / al) - 1), TVaR = VaR + (VaR + th) / (al - 1);
      if (kind === 'pareto-tvar') {
        const key = Math.round(TVaR);
        return num({
          prompt: 'Claim sizes at ' + co + ' follow a Pareto distribution with ' + faM('\\alpha = ' + al) + ' and ' + faM('\\theta = \\$' + tnum(th, 0)) + ', so that ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}') + '. Find the tail value at risk ' + faM('\\text{TVaR}_{' + fx(p, 2) + '}') + ', the expected claim size given that it exceeds the ' + fx(100 * p, 0) + 'th percentile, to the nearest dollar.',
          answer: key, tol: faDollarTol, unit: 'dollars',
          hints: ['First find ' + faM('\\text{VaR}_p') + ' by solving ' + faM('1 - \\left(\\dfrac{\\theta}{x+\\theta}\\right)^{\\alpha} = p') + '.',
            faM('\\text{TVaR}_p = \\text{VaR}_p + e(\\text{VaR}_p)') + ' with the Pareto mean excess function ' + faM('e(d) = \\dfrac{d + \\theta}{\\alpha - 1}') + '.'],
          why: faM('\\text{VaR}_{' + fx(p, 2) + '} = \\theta[(1-p)^{-1/\\alpha} - 1] = ' + tnum(th, 0) + '[' + fx(1 - p, 2) + '^{-1/' + al + '} - 1] = ' + tnum(VaR, 2)) + '. The mean excess loss is ' + faM('(' + fx(VaR, 2) + ' + ' + tnum(th, 0) + ')/(' + al + ' - 1) = ' + tnum((VaR + th) / (al - 1), 2)) + ', so ' + faM('\\text{TVaR} = ' + tnum(VaR, 2) + ' + ' + tnum((VaR + th) / (al - 1), 2) + ' = ' + tnum(TVaR, 2)) + ', about ' + usd(key, 0) + '.',
          meta: { kind: kind, al: al, th: th, p: p },
        });
      }
      const vals = [TVaR, VaR, (VaR + th) / (al - 1), VaR + th / (al - 1), VaR + th];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v, 0); });
      return mc(r, {
        prompt: 'Claim sizes at ' + co + ' follow a Pareto distribution with ' + faM('\\alpha = ' + al) + ' and ' + faM('\\theta = \\$' + tnum(th, 0)) + ', so that ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}') + '. What is the tail value at risk ' + faM('\\text{TVaR}_{' + fx(p, 2) + '}') + '?',
        right: s[0], wrong: s.slice(1),
        hints: ['TVaR is the expected claim size given that it exceeds the percentile ' + faM('\\text{VaR}_p') + ': it equals ' + faM('\\text{VaR}_p + e(\\text{VaR}_p)') + '.',
          'For a Pareto, ' + faM('e(d) = (d + \\theta)/(\\alpha - 1)') + ' and ' + faM('\\text{VaR}_p = \\theta[(1-p)^{-1/\\alpha} - 1]') + '.'],
        why: faM('\\text{VaR}_{' + fx(p, 2) + '} = ' + tnum(VaR, 2)) + ' and ' + faM('e(\\text{VaR}) = ' + tnum((VaR + th) / (al - 1), 2)) + ', so TVaR = ' + s[0] + '. ' + s[1] + ' is the percentile itself, not the expected claim beyond it. ' + s[2] + ' is the mean excess loss alone, the expected amount above the percentile, without adding the percentile back. ' + s[3] + ' uses ' + faM('\\theta/(\\alpha-1)') + ' for the mean excess loss, forgetting that a Pareto\'s mean excess grows with the threshold. ' + s[4] + ' adds ' + faM('\\theta') + ' instead of the mean excess loss.',
        meta: { kind: kind, al: al, th: th, p: p },
      });
    }
    if (kind === 'lognormal') {
      const mu = r.int(70, 90) / 10, sg = r.int(6, 14) / 10;
      if (r.rand() < 0.5) {
        const z0 = r.int(-10, 15) / 10, c = Math.round(Math.exp(mu + sg * z0) / 50) * 50, z = (Math.log(c) - mu) / sg, zr = roundTo(z, 2);
        if (Math.abs(z - zr) > 0.003) again();
        const key = r4(1 - phiTable(z)), alt = 1 - normCdf(z);
        const tbl = [zr - 0.01, zr, zr + 0.01];
        return num({
          prompt: 'Loss sizes at ' + co + ' follow a lognormal distribution (' + faM('\\ln X') + ' is normal with mean ' + faM('\\mu') + ' and standard deviation ' + faM('\\sigma') + ') with ' + faM('\\mu = ' + fx(mu, 1) + ',\\ \\sigma = ' + fx(sg, 1)) + '. Use these normal table values: ' + tbl.map(function (v) { return faM('\\Phi(' + fx(v, 2) + ') = ' + fx(phiTable(v), 4)); }).join(', ') + '. Find the probability that a loss exceeds ' + usd(c, 0) + ', to four decimal places.',
          answer: key, tol: faTolOf(key, [alt], 0.0001),
          hints: ['Standardize: ' + faM('z = (\\ln c - \\mu)/\\sigma') + ', where ' + faM('c') + ' is the amount, and round ' + faM('z') + ' to two decimals to read the table.',
            faM('\\Pr(X > c) = 1 - \\Phi(z)') + '.'],
          why: faM('z = (\\ln ' + tnum(c, 0) + ' - ' + fx(mu, 1) + ')/' + fx(sg, 1) + ' = (' + fx(Math.log(c), 4) + ' - ' + fx(mu, 1) + ')/' + fx(sg, 1) + ' = ' + fx(z, 4)) + ', which rounds to ' + fx(zr, 2) + '. So ' + faM('\\Pr(X > ' + tnum(c, 0) + ') = 1 - \\Phi(' + fx(zr, 2) + ') = 1 - ' + fx(phiTable(z), 4) + ' = ' + fx(key, 4)) + '.',
          meta: { kind: kind, variant: 'prob', mu: mu, sg: sg, c: c },
        });
      }
      const key = Math.round(Math.sqrt(Math.exp(sg * sg) - 1) * Math.exp(mu + sg * sg / 2));
      return num({
        prompt: 'Loss sizes at ' + co + ' follow a lognormal distribution (' + faM('\\ln X') + ' is normal with mean ' + faM('\\mu') + ' and standard deviation ' + faM('\\sigma') + ') with ' + faM('\\mu = ' + fx(mu, 1) + ',\\ \\sigma = ' + fx(sg, 1)) + '. Find the standard deviation of a loss, to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['Lognormal moments: ' + faM('E[X^k] = \\exp(k\\mu + k^2\\sigma^2/2)') + '.',
          faM('\\operatorname{Var}(X) = E[X^2] - E[X]^2 = (e^{\\sigma^2} - 1)\\,e^{2\\mu + \\sigma^2}') + '.'],
        why: faM('E[X] = e^{' + fx(mu, 1) + ' + ' + fx(sg * sg / 2, 3) + '} = ' + tnum(Math.exp(mu + sg * sg / 2), 2)) + ' and ' + faM('\\operatorname{Var}(X) = (e^{' + fx(sg * sg, 2) + '} - 1)\\,e^{2(' + fx(mu, 1) + ') + ' + fx(sg * sg, 2) + '}') + ', so the standard deviation is ' + usd(key, 0) + '.',
        meta: { kind: kind, variant: 'sd', mu: mu, sg: sg },
      });
    }
    // pareto-moments
    const al = r.pick([2.5, 3, 3.5, 4, 5]), th = r.int(20, 90) * 100;
    const m = roundTo(th / (al - 1), 2), sd = roundTo(Math.sqrt(2 * th * th / ((al - 1) * (al - 2)) - Math.pow(th / (al - 1), 2)), 2);
    const k = (sd * sd + m * m) / (m * m); if (!(k > 2.05)) again();
    const al2 = (2 * k - 2) / (k - 2), th2 = m * (al2 - 1), key = Math.round(th2);
    return num({
      prompt: 'A claim severity at ' + co + ' is modeled by a Pareto distribution (two-parameter, ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}') + '). The mean claim is ' + usd(m) + ' and the standard deviation is ' + usd(sd) + '. Fit ' + faM('\\alpha') + ' and ' + faM('\\theta') + ' by matching the mean and the variance, and give ' + faM('\\theta') + ' to the nearest dollar.',
      answer: key, tol: faDollarTol, unit: 'dollars',
      hints: ['Pareto moments: ' + faM('E[X] = \\dfrac{\\theta}{\\alpha-1}') + ' and ' + faM('E[X^2] = \\dfrac{2\\theta^2}{(\\alpha-1)(\\alpha-2)}') + '.',
        'Divide: ' + faM('E[X^2]/E[X]^2 = \\dfrac{2(\\alpha-1)}{\\alpha-2} = k') + ', so ' + faM('\\alpha = \\dfrac{2k-2}{k-2}') + ', then ' + faM('\\theta = E[X](\\alpha-1)') + '.'],
      why: faM('E[X^2] = ' + fx(sd, 2) + '^2 + ' + fx(m, 2) + '^2,\\; k = E[X^2]/E[X]^2 = ' + fx(k, 5)) + '. Then ' + faM('\\alpha = (2k-2)/(k-2) = ' + fx(al2, 4)) + ' and ' + faM('\\theta = ' + fx(m, 2) + '(' + fx(al2, 4) + ' - 1) = ' + fx(th2, 2)) + ', about ' + usd(key, 0) + '.',
      meta: { kind: kind, m: m, sd: sd },
    });
  };

  // ---------- frequency helpers ----------
  function faFreqAB(f) {
    if (f.k === 'poi') return { a: 0, b: f.lam, p0: Math.exp(-f.lam) };
    if (f.k === 'bin') return { a: -f.q / (1 - f.q), b: (f.m + 1) * f.q / (1 - f.q), p0: Math.pow(1 - f.q, f.m) };
    return { a: f.beta / (1 + f.beta), b: (f.r - 1) * f.beta / (1 + f.beta), p0: Math.pow(1 + f.beta, -f.r) };
  }
  function faFreqPmf(f, kmax) {
    const ab = faFreqAB(f), p = [ab.p0];
    for (let k = 1; k <= kmax; k++) p.push((ab.a + ab.b / k) * p[k - 1]);
    return p;
  }
  function faFreqText(f) {
    if (f.k === 'poi') return 'Poisson with ' + faM('\\lambda = ' + fx(f.lam, 2));
    if (f.k === 'bin') return 'binomial with ' + faM('m = ' + f.m) + ' trials and success probability ' + faM('q = ' + fx(f.q, 2));
    return 'negative binomial with ' + faM('r = ' + fx(f.r, 1)) + ' and ' + faM('\\beta = ' + fx(f.beta, 2)) + ' (mean ' + faM('r\\beta') + ', variance ' + faM('r\\beta(1+\\beta)') + ')';
  }
  function faRandFreq(r) {
    const k = r.pick(['poi', 'bin', 'nb']);
    if (k === 'poi') return { k: k, lam: r.int(12, 30) / 10 };
    if (k === 'bin') return { k: k, m: r.int(6, 12), q: r.int(10, 40) / 100 };
    return { k: k, r: r.int(15, 50) / 10, beta: r.int(3, 12) / 10 };
  }

  // ===================== A2-04 =====================
  G['A2-04'] = function (r) {
    const kind = r.pick(['ab0-id', 'deductible-freq', 'zm-table', 'zm-mc']);
    const co = faCoP(r);
    if (kind === 'ab0-id') {
      const f = faRandFreq(r), p = faFreqPmf(f, 3), pr = p.slice(0, 3).map(function (v) { return roundTo(v, 6); });
      const b = 2 * (pr[1] / pr[0] - pr[2] / pr[1]), a = pr[1] / pr[0] - b, key = r4((a + b / 3) * pr[2]);
      return num({
        prompt: 'The number of claims per policy at ' + co + ' follows a member of the (a,b,0) class, with ' + faM('p_0 = ' + fx(pr[0], 6) + ',\\; p_1 = ' + fx(pr[1], 6) + ',\\; p_2 = ' + fx(pr[2], 6)) + '. Find ' + faM('p_3') + ', to four decimal places.',
        answer: key, tol: faTolOf(key, [r4(p[3])], 0.0001),
        hints: ['The recursion is ' + faM('p_k = (a + b/k)\\,p_{k-1}') + ', so ' + faM('p_1/p_0 = a + b') + ' and ' + faM('p_2/p_1 = a + b/2') + '.',
          'Solve for ' + faM('a') + ' and ' + faM('b') + ' (' + faM('b = 2(p_1/p_0 - p_2/p_1)') + '), then ' + faM('p_3 = (a + b/3)\\,p_2') + '.'],
        why: faM('p_1/p_0 = ' + fx(pr[1] / pr[0], 5) + ',\\; p_2/p_1 = ' + fx(pr[2] / pr[1], 5)) + ', so ' + faM('b = 2(' + fx(pr[1] / pr[0], 5) + ' - ' + fx(pr[2] / pr[1], 5) + ') = ' + fx(b, 5) + ',\\; a = ' + fx(a, 5)) + '. ' + (a < -1e-3 ? 'Since ' + faM('a < 0') + ', the distribution is binomial. ' : Math.abs(a) < 1e-3 ? 'Since ' + faM('a \\approx 0') + ', the distribution is Poisson. ' : 'Since ' + faM('a > 0') + ', the distribution is negative binomial. ') + 'Then ' + faM('p_3 = (' + fx(a, 5) + ' + ' + fx(b / 3, 5) + ')(' + fx(pr[2], 6) + ') = ' + fx(key, 4)) + '.',
        meta: { kind: kind, p: pr },
      });
    }
    if (kind === 'deductible-freq') {
      const fk = r.pick(['poi', 'nb']), f = fk === 'poi' ? { k: 'poi', lam: r.int(20, 80) / 10 } : { k: 'nb', r: r.int(20, 60) / 10, beta: r.int(5, 20) / 10 };
      const s = faRandSev(r), d = r.int(2, 10) * 100, v = faSf(s, d);
      let key;
      if (f.k === 'poi') { const mu = f.lam * v; key = r4(1 - Math.exp(-mu) * (1 + mu)); }
      else { const be = f.beta * v, p0 = Math.pow(1 + be, -f.r), p1 = f.r * be / (1 + be) * p0; key = r4(1 - p0 - p1); }
      if (!(key > 0.02 && key < 0.98)) again();
      return num({
        prompt: 'At ' + co + ', the number of losses in a year is ' + faFreqText(f) + ', and loss sizes are independent and follow ' + faSevText(s) + '. A new ordinary deductible of ' + usd(d, 0) + ' means only losses above the deductible produce a payment. Find the probability that there are at least two payments in a year, to four decimal places.',
        answer: key, tol: '0.0001',
        hints: ['The probability that a loss produces a payment is ' + faM('v = \\Pr(X > d)') + '. Thinning keeps the family: ' + (f.k === 'poi' ? 'Poisson ' + faM('\\lambda') + ' becomes ' + faM('v\\lambda') + '.' : 'negative binomial ' + faM('(r, \\beta)') + ' becomes ' + faM('(r, v\\beta)') + '.'),
          'Then ' + faM('\\Pr(N^P \\ge 2) = 1 - p_0 - p_1') + ' for the payment-count distribution.'],
        why: faM('v = \\Pr(X > ' + tnum(d, 0) + ') = ' + fx(v, 5)) + '. ' + (f.k === 'poi' ? 'The number of payments is Poisson with mean ' + faM('' + fx(f.lam * v, 5)) + ', so ' + faM('1 - e^{-\\mu}(1 + \\mu) = ' + fx(key, 4)) + '.' : 'The number of payments is negative binomial with ' + faM('r = ' + fx(f.r, 1) + ',\\; \\beta^* = ' + fx(f.beta * v, 5)) + ', so ' + faM('p_0 = (1+\\beta^*)^{-r}') + ', ' + faM('p_1 = \\dfrac{r\\beta^*}{1+\\beta^*}p_0') + ' and the probability is ' + fx(key, 4) + '.'),
        meta: { kind: kind, f: f, sev: s, d: d },
      });
    }
    if (kind === 'zm-table' || kind === 'zm-mc') {
      const f = faRandFreq(r), p = faFreqPmf(f, 4), p0m = r.int(5, 50) / 100;
      if (Math.abs(p0m - p[0]) < 0.03) again();
      const zm = [p0m]; for (let k = 1; k <= 3; k++) zm.push((1 - p0m) / (1 - p[0]) * p[k]);
      if (kind === 'zm-table') {
        const rows = [];
        for (let k = 0; k <= 3; k++) rows.push([String(k), { v: roundTo(p[k], 5), tol: 0.00001 }, k === 0 ? fx(p0m, 5) : { v: roundTo(zm[k], 5), tol: 0.00001 }]);
        return tb({
          prompt: 'The number of claims on a policy at ' + co + ' has a base distribution that is ' + faFreqText(f) + '. The insurer uses the zero-modified version with ' + faM('p^M_0 = ' + fx(p0m, 2)) + ': ' + faM('p^M_k = \\dfrac{1 - p^M_0}{1 - p_0}\\,p_k') + ' for ' + faM('k \\ge 1') + '. Complete the table of the base probabilities ' + faM('p_k') + ' and the zero-modified probabilities ' + faM('p^M_k') + ', to five decimal places.',
          header: ['$k$', 'Base $p_k$', 'Zero-modified $p^M_k$'], rows: rows,
          hints: ['Compute the base probabilities (the ' + faM('(a,b,0)') + ' class) with the recursion ' + faM('p_k = (a + b/k)p_{k-1}') + ' starting from ' + faM('p_0') + ', or directly from the base distribution\'s formula.',
            'Every base probability for ' + faM('k\\ge 1') + ' is scaled by the same factor ' + faM('(1 - p_0^M)/(1 - p_0)') + '.'],
          why: 'Base probabilities: ' + p.slice(0, 4).map(function (v) { return fx(v, 5); }).join(', ') + '. The scaling factor is ' + faM('(1 - ' + fx(p0m, 2) + ')/(1 - ' + fx(p[0], 5) + ') = ' + fx((1 - p0m) / (1 - p[0]), 5)) + ', which gives zero-modified probabilities ' + zm.slice(1).map(function (v) { return fx(v, 5); }).join(', ') + ' for ' + faM('k = 1, 2, 3') + '.',
          meta: { kind: kind, f: f, p0m: p0m },
        });
      }
      const right = zm[2], vals = [right, p[2], (1 - p0m) * p[2], p[2] * (1 - p[0]) / (1 - p0m), p[2] / (1 - p[0])];
      if (vals.some(function (v) { return !(v > 0.001 && v < 1); })) again();
      faMcVals(vals);
      const s = vals.map(function (v) { return fx(v, 5); });
      return mc(r, {
        prompt: 'The number of claims on a policy at ' + co + ' has a base distribution that is ' + faFreqText(f) + '. The insurer uses the zero-modified version with ' + faM('p^M_0 = ' + fx(p0m, 2)) + ' (the probability of zero claims is changed to this value and the probabilities of ' + faM('k \\ge 1') + ' are scaled by a common factor so that the total stays 1). What is ' + faM('p^M_2') + '?',
        right: s[0], wrong: s.slice(1),
        hints: ['A zero-modified distribution keeps the shape of the base distribution for ' + faM('k \\ge 1') + ' but rescales it so the total probability is 1.',
          faM('p^M_k = \\dfrac{1 - p^M_0}{1 - p_0}\\,p_k') + ' for ' + faM('k\\ge 1') + '.'],
        why: 'The base probabilities are ' + faM('p_0 = ' + fx(p[0], 5) + ',\\; p_2 = ' + fx(p[2], 5)) + ', so ' + faM('p^M_2 = \\dfrac{1 - ' + fx(p0m, 2) + '}{1 - ' + fx(p[0], 5) + '}(' + fx(p[2], 5) + ') = ' + s[0]) + '. ' + s[1] + ' is the unmodified base probability. ' + s[2] + ' scales by ' + faM('1 - p^M_0') + ' without dividing by ' + faM('1 - p_0') + '. ' + s[3] + ' inverts the scaling factor, multiplying by ' + faM('(1 - p_0)/(1 - p^M_0)') + ' instead of ' + faM('(1 - p^M_0)/(1 - p_0)') + '. ' + s[4] + ' is the zero-truncated probability, which has ' + faM('p^T_0 = 0') + ' instead of ' + faM('p^M_0') + '.',
        meta: { kind: kind, f: f, p0m: p0m },
      });
    }
  };

  // ===================== A2-05 =====================
  G['A2-05'] = function (r) {
    const kind = r.pick(['cp-normal', 'nb-agg', 'ded-agg', 'agg-mc']);
    const co = faCoP(r);
    if (kind === 'cp-normal') {
      const lam = r.int(8, 40) * 10, mu = r.int(8, 40) * 100, cv = r.pick([1, 1.5, 2]), sg = mu * cv, zp = r.pick([[0.95, 1.645], [0.99, 2.326], [0.9, 1.282]]);
      const ES = lam * mu, VS = lam * (sg * sg + mu * mu), key = Math.round(ES + zp[1] * Math.sqrt(VS));
      return num({
        prompt: co + ' insures a portfolio in which claims occur according to a Poisson distribution with a mean of ' + lam + ' claims a year. Claim sizes are independent with mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '. Using a normal approximation for the total annual claims (with z = ' + fx(zp[1], 3) + ' for a probability of ' + fx(zp[0], 2) + '), find the total premium needed so that the probability that claims exceed it is ' + fx(1 - zp[0], 2) + ', to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['For a compound Poisson: ' + faM('E[S] = \\lambda\\,E[X]') + ' and ' + faM('\\operatorname{Var}(S) = \\lambda\\,E[X^2]') + ' with ' + faM('E[X^2] = \\sigma^2 + \\mu^2') + '.',
          'Premium = ' + faM('E[S] + z\\sqrt{\\operatorname{Var}(S)}') + '.'],
        why: faM('E[S] = ' + lam + '(' + tnum(mu, 0) + ') = ' + tnum(ES, 0) + ',\\; \\operatorname{Var}(S) = ' + lam + '(' + tnum(sg, 0) + '^2 + ' + tnum(mu, 0) + '^2) = ' + tnum(VS, 0)) + ', so the standard deviation is ' + usd(Math.sqrt(VS), 2) + ' and the premium is ' + usd(ES, 0) + ' + ' + fx(zp[1], 3) + ' × ' + usd(Math.sqrt(VS), 2) + ' = ' + usd(key, 0) + '.',
        meta: { kind: kind, lam: lam, mu: mu, sg: sg, z: zp[1] },
      });
    }
    if (kind === 'nb-agg' || kind === 'agg-mc') {
      const rr = r.pick([2, 3, 4, 5, 6]), be = r.pick([0.5, 1, 1.5, 2]), mu = r.int(5, 30) * 100, sg = mu * r.pick([0.5, 1, 1.5]);
      const EN = rr * be, VN = rr * be * (1 + be), key = Math.sqrt(EN * sg * sg + VN * mu * mu);
      const txt = co + ' models annual claim counts with a negative binomial distribution with ' + faM('r = ' + rr) + ' and ' + faM('\\beta = ' + fx(be, 1)) + ' (mean ' + faM('r\\beta') + ', variance ' + faM('r\\beta(1+\\beta)') + '). Claim sizes are independent of the number of claims, with mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '.';
      if (kind === 'nb-agg') {
        return num({
          prompt: txt + ' Find the standard deviation of total annual claims, to the nearest dollar.',
          answer: Math.round(key), tol: faDollarTol, unit: 'dollars',
          hints: ['Total claims have ' + faM('E[S] = E[N]E[X]') + ' and ' + faM('\\operatorname{Var}(S) = E[N]\\operatorname{Var}(X) + \\operatorname{Var}(N)\\,E[X]^2') + '.',
            'For the negative binomial, ' + faM('E[N] = r\\beta') + ' and ' + faM('\\operatorname{Var}(N) = r\\beta(1+\\beta)') + '.'],
          why: faM('E[N] = ' + fx(EN, 2) + ',\\; \\operatorname{Var}(N) = ' + fx(VN, 2)) + '. So ' + faM('\\operatorname{Var}(S) = ' + fx(EN, 2) + '(' + tnum(sg, 0) + ')^2 + ' + fx(VN, 2) + '(' + tnum(mu, 0) + ')^2 = ' + tnum(key * key, 0)) + ' and the standard deviation is ' + usd(key, 2) + ', about ' + usd(Math.round(key), 0) + '.',
          meta: { kind: kind, r: rr, beta: be, mu: mu, sg: sg },
        });
      }
      const vals = [key, Math.sqrt(EN * (sg * sg + mu * mu)), Math.sqrt(EN * sg * sg), Math.sqrt(VN * mu * mu), Math.sqrt(VN * sg * sg + EN * mu * mu)];
      faMcVals(vals);
      const s = vals.map(function (v) { return usd(v, 0); });
      return mc(r, {
        prompt: txt + ' What is the standard deviation of total annual claims?',
        right: s[0], wrong: s.slice(1),
        hints: ['Use the conditional variance formula: ' + faM('\\operatorname{Var}(S) = E[N]\\operatorname{Var}(X) + \\operatorname{Var}(N)E[X]^2') + '.',
          'The frequency is not Poisson, so ' + faM('\\operatorname{Var}(N) \\ne E[N]') + '; use ' + faM('r\\beta(1+\\beta)') + '.'],
        why: faM('\\operatorname{Var}(S) = ' + fx(EN, 2) + '(' + tnum(sg, 0) + ')^2 + ' + fx(VN, 2) + '(' + tnum(mu, 0) + ')^2') + ' gives a standard deviation of ' + s[0] + '. ' + s[1] + ' treats the frequency as Poisson (' + faM('\\lambda E[X^2]') + ' with ' + faM('\\lambda = E[N]') + '), which misses the extra variance of the negative binomial. ' + s[2] + ' keeps only the severity term ' + faM('E[N]\\operatorname{Var}(X)') + ', missing the variance-of-frequency term. ' + s[3] + ' keeps only the frequency term. ' + s[4] + ' swaps the two variances.',
        meta: { kind: kind, r: rr, beta: be, mu: mu, sg: sg },
      });
    }
    if (kind === 'ded-agg') {
      const lam = r.int(20, 120), th = r.int(10, 50) * 100, d = r.int(2, 10) * 100, par = r.rand() < 0.5;
      let EY2, v, txt;
      if (par) { v = Math.pow(th / (d + th), 3); EY2 = Math.pow(th + d, 2); txt = 'a Pareto distribution with ' + faM('\\alpha = 3') + ' and ' + faM('\\theta = \\$' + tnum(th, 0)) + ', so that ' + faM('S(x) = (\\theta/(x+\\theta))^{3}'); }
      else { v = Math.exp(-d / th); EY2 = 2 * th * th; txt = 'exponential with mean ' + usd(th, 0); }
      const VS = lam * v * EY2, key = Math.round(Math.sqrt(VS));
      return num({
        prompt: 'At ' + co + ', the number of losses in a year is Poisson with mean ' + lam + ', and loss sizes are independent with a ' + txt + ' distribution. An ordinary deductible of ' + usd(d, 0) + ' applies to each loss. Find the standard deviation of the insurer\'s total annual payments, to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['Payments are Poisson with mean ' + faM('\\lambda v') + ', where ' + faM('v = \\Pr(X > d)') + '; the size of a payment is ' + faM('Y^P = X - d \\mid X > d') + '.',
          faM('\\operatorname{Var}(S) = \\lambda v\\,E[(Y^P)^2]') + (par ? ': for a Pareto, ' + faM('Y^P') + ' is Pareto with ' + faM('\\alpha = 3') + ' and ' + faM('\\theta + d') + ', with second moment ' + faM('(\\theta+d)^2') + '.' : ': for an exponential, ' + faM('Y^P') + ' is again exponential with mean ' + faM('\\theta') + ', with second moment ' + faM('2\\theta^2') + '.')],
        why: faM('v = ' + fx(v, 5)) + ' so the expected number of payments is ' + fx(lam * v, 4) + ', and ' + faM('E[(Y^P)^2] = ' + tnum(EY2, 0)) + '. Then ' + faM('\\operatorname{Var}(S) = ' + fx(lam * v, 4) + '(' + tnum(EY2, 0) + ') = ' + tnum(VS, 0)) + ' and the standard deviation is ' + usd(key, 0) + '.',
        meta: { kind: kind, lam: lam, th: th, d: d, par: par },
      });
    }
  };

  // ===================== A2-06 =====================
  function faPanjerPois(lam, f, kmax) {
    const g = [Math.exp(-lam)];
    for (let k = 1; k <= kmax; k++) { let s = 0; for (let j = 1; j <= Math.min(k, f.length); j++) s += j * f[j - 1] * g[k - j]; g.push(lam / k * s); }
    return g;
  }
  G['A2-06'] = function (r) {
    const kind = r.pick(['panjer-table', 'panjer-nb', 'convolution-sl', 'panjer-mc']);
    const co = faCoP(r);
    const f3 = function () { const a = r.int(2, 6), b = r.int(1, 9 - a); return [a / 10, b / 10, roundTo(1 - a / 10 - b / 10, 1)]; };
    if (kind === 'panjer-table') {
      const lam = r.pick([0.6, 0.8, 1, 1.2, 1.5]), f = f3(), g = faPanjerPois(lam, f, 4);
      const rows = []; let c = 0;
      for (let s = 0; s <= 4; s++) { c += g[s]; rows.push([String(s), { v: roundTo(g[s], 4), tol: 0.0002 }, { v: roundTo(c, 4), tol: 0.0002 }]); }
      return tb({
        prompt: 'Annual claims at ' + co + ' follow a compound Poisson model: the number of claims is Poisson with ' + faM('\\lambda = ' + fx(lam, 1)) + ', and each claim is ' + usd(1000, 0) + ', ' + usd(2000, 0) + ' or ' + usd(3000, 0) + ' with probabilities ' + f.map(function (v) { return fx(v, 1); }).join(', ') + ' respectively. Let ' + faM('S') + ' be total claims in thousands of dollars. Use Panjer\'s recursion to complete the table of ' + faM('g_s = \\Pr(S = s)') + ' and the cumulative probability ' + faM('\\Pr(S \\le s)') + ' to four decimal places.',
        header: ['$s$ (thousands)', '$\\Pr(S = s)$', '$\\Pr(S \\le s)$'], rows: rows,
        hints: ['Start with ' + faM('g_0 = e^{-\\lambda}') + ' (no claims, since claims are at least 1).',
          'For a compound Poisson, ' + faM('g_k = \\dfrac{\\lambda}{k}\\sum_{j=1}^{\\min(k,3)} j\\,f_j\\,g_{k-j}') + ', where ' + faM('f_j') + ' is the probability that a claim is ' + faM('j') + ' thousand.'],
        why: faM('g_0 = e^{-' + fx(lam, 1) + '} = ' + fx(g[0], 5)) + '. Then ' + [1, 2, 3, 4].map(function (k) { return faM('g_' + k + ' = ' + fx(g[k], 5)); }).join(', ') + ' from the recursion. Adding them up gives the cumulative probabilities ' + rows.map(function (rw) { return fx(rw[2].v, 4); }).join(', ') + '.',
        meta: { kind: kind, lam: lam, f: f },
      });
    }
    if (kind === 'panjer-nb') {
      const rr = r.pick([1, 1.5, 2, 3]), be = r.pick([0.5, 0.8, 1, 1.5]), f1 = r.int(3, 8) / 10, f = [f1, roundTo(1 - f1, 1)];
      const a = be / (1 + be), b = (rr - 1) * be / (1 + be), g = [Math.pow(1 + be, -rr)];
      for (let k = 1; k <= 3; k++) { let s = 0; for (let j = 1; j <= Math.min(k, 2); j++) s += (a + b * j / k) * f[j - 1] * g[k - j]; g.push(s); }
      const key = faR5(g[3]);
      return num({
        prompt: 'Total claims at ' + co + ' follow a compound model with a negative binomial claim count (' + faM('r = ' + fx(rr, 1)) + ', ' + faM('\\beta = ' + fx(be, 1)) + '; mean ' + faM('r\\beta') + ', variance ' + faM('r\\beta(1+\\beta)') + ') and claim sizes of 1 or 2 (thousand dollars) with probabilities ' + fx(f[0], 1) + ' and ' + fx(f[1], 1) + '. Use Panjer\'s recursion to find the probability that total claims equal 3 (thousand), to five decimal places.',
        answer: key, tol: '0.00001',
        hints: ['Negative binomial: ' + faM('a = \\beta/(1+\\beta)') + ', ' + faM('b = (r-1)\\beta/(1+\\beta)') + ', and ' + faM('g_0 = (1+\\beta)^{-r}') + '.',
          faM('g_k = \\sum_{j=1}^{\\min(k,2)}\\left(a + \\dfrac{bj}{k}\\right)f_j\\,g_{k-j}') + '.'],
        why: faM('a = ' + fx(a, 5) + ',\\; b = ' + fx(b, 5) + ',\\; g_0 = ' + fx(g[0], 5)) + '. Then ' + faM('g_1 = (a+b)f_1g_0 = ' + fx(g[1], 5)) + ', ' + faM('g_2 = (a + b/2)f_1g_1 + (a+b)f_2g_0 = ' + fx(g[2], 5)) + ' and ' + faM('g_3 = (a + b/3)f_1g_2 + (a + 2b/3)f_2g_1 = ' + fx(key, 5)) + '.',
        meta: { kind: kind, r: rr, beta: be, f: f },
      });
    }
    if (kind === 'convolution-sl') {
      const p1 = r.int(25, 45) / 100, p2 = r.int(10, 25) / 100, p0 = roundTo(1 - p1 - p2, 2), f = f3(), d = r.pick([2, 3]);
      const dist = {};
      const add = function (s, p) { dist[s] = (dist[s] || 0) + p; };
      add(0, p0);
      f.forEach(function (fj, j) { add(j + 1, p1 * fj); });
      f.forEach(function (fi, i) { f.forEach(function (fj, j) { add(i + j + 2, p2 * fi * fj); }); });
      let sl = 0; Object.keys(dist).forEach(function (s) { if (+s > d) sl += (+s - d) * dist[s]; });
      const key = r4(sl);
      return num({
        prompt: 'A small book at ' + co + ' has either 0, 1 or 2 claims in a year, with probabilities ' + fx(p0, 2) + ', ' + fx(p1, 2) + ' and ' + fx(p2, 2) + '. Each claim is independently 1, 2 or 3 (thousand dollars) with probabilities ' + f.map(function (v) { return fx(v, 1); }).join(', ') + '. A stop-loss cover pays the amount by which total claims exceed ' + d + ' (thousand). Find the expected payment, in thousands of dollars, to four decimal places.',
        answer: key, tol: '0.0001',
        hints: ['Build the distribution of total claims ' + faM('S') + ': 0 claims gives 0; one claim gives the severity itself; two claims give the sum of two severities (convolution).',
          faM('E[(S - ' + d + ')_+] = \\sum_{s > ' + d + '}(s - ' + d + ')\\Pr(S = s)') + '.'],
        why: 'The distribution of total claims ' + faM('S') + ' is ' + faM(Object.keys(dist).map(function (s) { return '\\Pr(S = ' + s + ') = ' + fx(dist[s], 5); }).join(',\\; ')) + '. The stop-loss premium is ' + faM(Object.keys(dist).filter(function (s) { return +s > d; }).map(function (s) { return '(' + s + ' - ' + d + ')(' + fx(dist[s], 5) + ')'; }).join(' + ') + ' = ' + fx(key, 4)) + '.',
        meta: { kind: kind, p: [p0, p1, p2], f: f, d: d },
      });
    }
    // panjer-mc
    const lam = r.pick([0.6, 0.8, 1, 1.2, 1.5, 2]), f = f3(); if (f[0] < 0.2) again();
    const e = Math.exp(-lam), right = e * (lam * f[1] + lam * lam * f[0] * f[0] / 2);
    const vals = [right, e * lam * f[1], e * lam * lam * f[0] * f[0] / 2, e * (lam * f[1] + lam * lam * f[0] / 2), e * lam * lam / 2];
    faMcVals(vals);
    const s = vals.map(function (v) { return fx(v, 5); });
    return mc(r, {
      prompt: 'Annual claims at ' + co + ' follow a compound Poisson model with ' + faM('\\lambda = ' + fx(lam, 1)) + ' and claim sizes of 1, 2 or 3 (thousand dollars) with probabilities ' + f.map(function (v) { return fx(v, 1); }).join(', ') + '. What is the probability that total claims equal exactly 2 (thousand)?',
      right: s[0], wrong: s.slice(1),
      hints: ['Total claims of 2 can come from one claim of 2 or two claims of 1.',
        'Here ' + faM('f_j') + ' is the probability that a claim is ' + faM('j') + ' thousand. Weight each by its Poisson probability: ' + faM('e^{-\\lambda}\\lambda\\,f_2') + ' and ' + faM('e^{-\\lambda}(\\lambda^2/2)\\,f_1^2') + '.'],
      why: 'One claim of 2: ' + faM('e^{-\\lambda}\\lambda f_2 = ' + s[1]) + '. Two claims of 1 each: ' + faM('e^{-\\lambda}(\\lambda^2/2)f_1^2 = ' + s[2]) + '. The sum is ' + s[0] + '. ' + s[1] + ' alone leaves out the two-claim path. ' + s[2] + ' alone leaves out the one-claim path. ' + s[3] + ' forgets to square ' + faM('f_1') + ' in the two-claim term. ' + s[4] + ' is only ' + faM('\\Pr(N = 2)') + ', which ignores the claim sizes.',
      meta: { kind: kind, lam: lam, f: f },
    });
  };

  // ===================== A2-07 =====================
  G['A2-07'] = function (r) {
    const kind = r.pick(['pareto-mle', 'lognormal-mle', 'grouped-exp', 'weibull-mc']);
    const co = faCoP(r);
    if (kind === 'pareto-mle') {
      const n = r.int(6, 8), th = r.pick([500, 1000, 2000, 2500]), xs = []; for (let j = 0; j < n; j++) xs.push(r.int(2, 40) * 100 + r.int(0, 9) * 10);
      const ls = xs.map(function (x) { return Math.log((x + th) / th); }), S = sum(ls), key = r4(n / S), alt = r4(n / sum(ls.map(function (l) { return roundTo(l, 4); })));
      return num({
        prompt: co + ' observes ' + n + ' claims: ' + xs.map(function (x) { return usd(x, 0); }).join(', ') + '. Claim sizes are modeled as Pareto with the two-parameter form ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}') + ' with ' + faM('\\theta = ' + tnum(th, 0)) + ' known. Find the maximum likelihood estimate of ' + faM('\\alpha') + ', to four decimal places.',
        answer: key, tol: faTolOf(key, [alt], 0.0001),
        hints: ['The log-likelihood is ' + faM('n\\ln\\alpha + n\\alpha\\ln\\theta - (\\alpha+1)\\sum\\ln(x_i+\\theta)') + '. Set its derivative in ' + faM('\\alpha') + ' to zero.',
          faM('\\hat\\alpha = n\\Big/\\sum_i \\ln\\dfrac{x_i + \\theta}{\\theta}') + '.'],
        why: faM('\\sum\\ln((x_i + ' + tnum(th, 0) + ')/' + tnum(th, 0) + ') = ' + fx(S, 5)) + ', so ' + faM('\\hat\\alpha = ' + n + '/' + fx(S, 5) + ' = ' + fx(key, 4)) + '.',
        meta: { kind: kind, th: th, x: xs },
      });
    }
    if (kind === 'lognormal-mle') {
      const n = r.int(5, 6), xs = []; for (let j = 0; j < n; j++) xs.push(r.int(5, 60) * 100);
      const ls = xs.map(Math.log), mu = mean(ls), s2 = sum(ls.map(function (l) { return (l - mu) * (l - mu); })) / n, key = Math.round(Math.exp(mu + s2 / 2));
      const lr = ls.map(function (l) { return roundTo(l, 4); }), mur = mean(lr), s2r = sum(lr.map(function (l) { return (l - mur) * (l - mur); })) / n, alt = Math.exp(mur + s2r / 2);
      return num({
        prompt: co + ' observes ' + n + ' claims: ' + xs.map(function (x) { return usd(x, 0); }).join(', ') + '. Claim sizes are modeled as lognormal (' + faM('\\ln X') + ' is normal with mean ' + faM('\\mu') + ' and variance ' + faM('\\sigma^2') + '). Find the maximum likelihood estimate of the mean claim size ' + faM('E[X] = e^{\\mu + \\sigma^2/2}') + ', to the nearest dollar.',
        answer: key, tol: faTolOf(key, [alt], 0.5), unit: 'dollars',
        hints: ['The maximum likelihood estimates are ' + faM('\\hat\\mu = \\tfrac1n\\sum\\ln x_i') + ' and ' + faM('\\hat\\sigma^2 = \\tfrac1n\\sum(\\ln x_i - \\hat\\mu)^2') + ' (divide by ' + faM('n') + ', not ' + faM('n - 1') + ').',
          'By invariance the MLE of the mean is ' + faM('e^{\\hat\\mu + \\hat\\sigma^2/2}') + '.'],
        why: faM('\\hat\\mu = ' + fx(mu, 5) + ',\\; \\hat\\sigma^2 = ' + fx(s2, 5)) + ', so the estimated mean is ' + faM('e^{' + fx(mu, 5) + ' + ' + fx(s2 / 2, 5) + '}') + ' = ' + usd(key, 0) + '.',
        meta: { kind: kind, x: xs },
      });
    }
    if (kind === 'grouped-exp') {
      const c = r.pick([500, 1000, 2000]), n1 = r.int(20, 50), n2 = r.int(10, 30), n3 = r.int(5, 20);
      const y = (n2 + 2 * n3) / (n1 + 2 * n2 + 2 * n3), key = Math.round(-c / Math.log(y)), alt = -c / Math.log(roundTo(y, 4));
      return num({
        prompt: co + ' groups ' + (n1 + n2 + n3) + ' claims by size: ' + n1 + ' claims of at most ' + usd(c, 0) + ', ' + n2 + ' claims above ' + usd(c, 0) + ' and up to ' + usd(2 * c, 0) + ', and ' + n3 + ' claims above ' + usd(2 * c, 0) + '. Claim sizes are modeled as exponential with mean ' + faM('\\theta') + '. Find the maximum likelihood estimate of ' + faM('\\theta') + ' from the grouped data, to the nearest dollar.',
        answer: key, tol: faTolOf(key, [alt], 0.5), unit: 'dollars',
        hints: ['Let ' + faM('y = e^{-' + tnum(c, 0) + '/\\theta}') + '. The three group probabilities are ' + faM('1 - y') + ', ' + faM('y(1 - y)') + ' and ' + faM('y^2') + '.',
          'Let ' + faM('n_1, n_2, n_3') + ' be the three group counts. Maximize ' + faM('(n_1 + n_2)\\ln(1-y) + (n_2 + 2n_3)\\ln y') + ': ' + faM('\\hat y = \\dfrac{n_2 + 2n_3}{n_1 + 2n_2 + 2n_3}') + ', then ' + faM('\\hat\\theta = -' + tnum(c, 0) + '/\\ln\\hat y') + '.'],
        why: faM('\\hat y = (' + n2 + ' + ' + 2 * n3 + ')/(' + n1 + ' + ' + 2 * n2 + ' + ' + 2 * n3 + ') = ' + fx(y, 5)) + ', so ' + faM('\\hat\\theta = -' + tnum(c, 0) + '/\\ln(' + fx(y, 5) + ') = ' + tnum(-c / Math.log(y), 2)) + ', about ' + usd(key, 0) + '.',
        meta: { kind: kind, c: c, n: [n1, n2, n3] },
      });
    }
    const tau = r.pick([2, 3]), n = r.int(5, 8), xs = []; for (let j = 0; j < n; j++) xs.push(r.int(5, 40) * 100);
    const T = sum(xs.map(function (x) { return Math.pow(x, tau); })), right = Math.pow(T / n, 1 / tau);
    const gam = tau === 2 ? 0.886227 : 0.892980, vals = [right, mean(xs), right * gam, Math.pow(T / (n - 1), 1 / tau), Math.pow(T, 1 / tau) / n];
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v, 2); });
    return mc(r, {
      prompt: co + ' observes ' + n + ' claims: ' + xs.map(function (x) { return usd(x, 0); }).join(', ') + '. Claim sizes are modeled as Weibull with known shape ' + faM('\\tau = ' + tau) + ' and survival function ' + faM('S(x) = e^{-(x/\\theta)^{\\tau}}') + '. What is the maximum likelihood estimate of ' + faM('\\theta') + '?',
      right: s[0], wrong: s.slice(1),
      hints: ['The log-likelihood is ' + faM('\\sum[\\ln\\tau - \\tau\\ln\\theta + (\\tau - 1)\\ln x_i - (x_i/\\theta)^\\tau]') + '. Differentiate in ' + faM('\\theta') + '.',
        faM('\\hat\\theta^{\\tau} = \\tfrac1n\\sum x_i^{\\tau}') + ', so take the ' + faM('1/\\tau') + ' power.'],
      why: faM('\\sum x_i^{' + tau + '} = ' + tnum(T, 0)) + ', so ' + faM('\\hat\\theta^{' + tau + '} = ' + tnum(T / n, 2)) + ' and ' + faM('\\hat\\theta = ' + fx(right, 2)) + ' = ' + s[0] + '. ' + s[1] + ' is the sample mean, which estimates the mean of the distribution, not ' + faM('\\theta') + '. ' + s[2] + ' is ' + faM('\\hat\\theta\\,\\Gamma(1 + 1/\\tau)') + ', the mean of the fitted Weibull, which is not the scale parameter ' + faM('\\theta') + '. ' + s[3] + ' divides by ' + faM('n - 1') + ' instead of ' + faM('n') + '. ' + s[4] + ' takes the root of the total and divides by ' + faM('n') + ', instead of dividing the total by ' + faM('n') + ' first.',
      meta: { kind: kind, tau: tau, x: xs },
    });
  };

  // ===================== A2-08 =====================
  function faCens(r) {
    const d = r.pick([500, 1000, 1500]), u = d + r.pick([5000, 8000, 10000]), n = r.int(6, 8), xs = [];
    for (let j = 0; j < n; j++) xs.push(d + r.int(3, 70) * 100 + r.int(0, 9) * 10);
    const ncen = r.int(1, 2);
    for (let j = 0; j < ncen; j++) xs[j] = u;
    for (let j = 0; j < n; j++) if (xs[j] > u) xs[j] = u - r.int(1, 20) * 100;
    const k = xs.filter(function (x) { return x < u; }).length;
    if (k < 3) again();
    return { d: d, u: u, n: n, xs: r.shuffle(xs), k: k };
  }
  G['A2-08'] = function (r) {
    const kind = r.pick(['pareto-trunc', 'loglik', 'exp-mle', 'exp-mc']);
    const co = faCoP(r), D = faCens(r), d = D.d, u = D.u, xs = D.xs, k = D.k, n = D.n;
    const list = xs.map(function (x) { return usd(x, 0); }).join(', ');
    const setup = co + ' sells a policy with an ordinary deductible of ' + usd(d, 0) + ' and a maximum covered loss of ' + usd(u, 0) + '. Losses of at most ' + usd(d, 0) + ' are not reported to the insurer. For ' + n + ' reported losses, the ground-up loss amounts are ' + list + ' (an amount of ' + usd(u, 0) + ' means the loss was at least ' + usd(u, 0) + ': it is censored there).';
    const cm = Math.min;
    if (kind === 'pareto-trunc') {
      const th = r.pick([1000, 2000, 3000]), ls = xs.map(function (x) { return Math.log((cm(x, u) + th) / (d + th)); }), S = sum(ls), key = r4(k / S), alt = r4(k / sum(ls.map(function (l) { return roundTo(l, 4); })));
      return num({
        prompt: setup + ' Ground-up losses follow a Pareto distribution with survival function ' + faM('S(x) = (\\theta/(x+\\theta))^{\\alpha}') + ', where ' + faM('\\theta = \\$' + tnum(th, 0)) + ' is known and ' + faM('\\alpha') + ' is unknown. Find the maximum likelihood estimate of ' + faM('\\alpha') + ', to four decimal places.',
        answer: key, tol: faTolOf(key, [alt], 0.0001),
        hints: ['Each uncensored loss contributes ' + faM('f(x)/S(d)') + ' to the likelihood and each censored loss contributes ' + faM('S(u)/S(d)') + '.',
          faM('\\hat\\alpha = k\\Big/\\sum_i \\ln\\dfrac{\\min(x_i,u)+\\theta}{d+\\theta}') + ', where k is the number of uncensored losses.'],
        why: 'There are k = ' + k + ' uncensored losses. ' + faM('\\sum\\ln\\dfrac{\\min(x_i,u) + \\theta}{d + \\theta} = ' + fx(S, 5)) + ', so ' + faM('\\hat\\alpha = ' + k + '/' + fx(S, 5) + ' = ' + fx(key, 4)) + '.',
        meta: { kind: kind, d: d, u: u, th: th, x: xs },
      });
    }
    if (kind === 'loglik') {
      const par = r.rand() < 0.5, th = r.pick([2000, 3000, 4000]), al = r.pick([2, 3]);
      const lnS = function (x) { return par ? al * (Math.log(th) - Math.log(x + th)) : -x / th; };
      const lnf = function (x) { return par ? Math.log(al) + al * Math.log(th) - (al + 1) * Math.log(x + th) : -Math.log(th) - x / th; };
      let ll = 0; xs.forEach(function (x) { ll += (x < u ? lnf(x) : lnS(u)) - lnS(d); });
      const key = r2(ll);
      return num({
        prompt: setup + ' Ground-up losses are modeled as ' + (par ? 'Pareto with ' + faM('\\alpha = ' + al) + ' and ' + faM('\\theta = \\$' + tnum(th, 0)) + ' (survival function ' + faM('(\\theta/(x+\\theta))^{\\alpha}') + ')' : 'exponential with mean ' + faM('\\theta = \\$' + tnum(th, 0))) + '. Find the value of the log-likelihood function of these ' + n + ' observations, to two decimal places. If the value is negative, give it with its minus sign.',
        answer: key, tol: '0.01',
        hints: ['Contribution of an uncensored loss x: ' + faM('\\ln f(x) - \\ln S(d)') + ' (left truncation at d). Contribution of a censored loss: ' + faM('\\ln S(u) - \\ln S(d)') + '.',
          par ? faM('\\ln f(x) = \\ln\\alpha + \\alpha\\ln\\theta - (\\alpha+1)\\ln(x+\\theta)') + ' and ' + faM('\\ln S(x) = \\alpha\\ln\\theta - \\alpha\\ln(x+\\theta)') + '.' : faM('\\ln f(x) = -\\ln\\theta - x/\\theta') + ' and ' + faM('\\ln S(x) = -x/\\theta') + '.'],
        why: 'There are ' + k + ' uncensored and ' + (n - k) + ' censored observations. ' + (par ? 'Summing ' + faM('\\ln f(x) - \\ln S(d)') + ' over the uncensored losses and ' + faM('\\ln S(u) - \\ln S(d)') + ' over the censored ones gives' : faM('\\ell = -k\\ln\\theta - \\sum(\\min(x_i,u) - d)/\\theta') + ' gives') + ' a log-likelihood of ' + fx(key, 2) + '.',
        meta: { kind: kind, d: d, u: u, par: par, th: th, al: al, x: xs },
      });
    }
    const sumx = sum(xs.map(function (x) { return cm(x, u) - d; }));
    if (kind === 'exp-mle') {
      const ys = xs.map(function (x) { return cm(x, u) - d; }), key = Math.round(sumx / k);
      return num({
        prompt: co + ' sells a policy with an ordinary deductible of ' + usd(d, 0) + ' and a policy limit that makes the maximum payment ' + usd(u - d, 0) + '. Only payments are recorded (losses below the deductible produce none). The ' + n + ' payments are ' + ys.map(function (y) { return usd(y, 0); }).join(', ') + '; a payment of ' + usd(u - d, 0) + ' means the loss was at or above the maximum covered loss (the amount is censored). Ground-up losses are exponential with mean ' + faM('\\theta') + '. Find the maximum likelihood estimate of ' + faM('\\theta') + ', to the nearest dollar.',
        answer: key, tol: faDollarTol, unit: 'dollars',
        hints: ['By the memoryless property each payment, measured from the deductible, is exponential with mean ' + faM('\\theta') + '; the censored ones only tell us the loss exceeded the limit.',
          faM('\\hat\\theta = \\dfrac{\\text{total of all payments}}{\\text{number of uncensored payments}}') + '.'],
        why: 'The payments total ' + usd(sumx, 0) + ' and ' + k + ' of them are uncensored, so ' + faM('\\hat\\theta = ' + tnum(sumx, 0) + '/' + k + ' = ' + tnum(sumx / k, 2)) + ', about ' + usd(key, 0) + '.',
        meta: { kind: kind, d: d, u: u, y: ys },
      });
    }
    const sm = sum(xs.map(function (x) { return cm(x, u); }));
    const vals = [sumx / k, sm / k, sumx / n, sm / n, sm / k - d];
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v, 2); });
    return mc(r, {
      prompt: setup + ' Ground-up losses are exponential with mean ' + faM('\\theta') + '. What is the maximum likelihood estimate of ' + faM('\\theta') + '?',
      right: s[0], wrong: s.slice(1),
      hints: ['Left truncation at d: measure each loss from the deductible, ' + faM('\\min(x,u) - d') + '. Censored losses add to the exposure but not to the count.',
        faM('\\hat\\theta = \\sum(\\min(x_i,u) - d)\\big/k') + ' with k the number of uncensored losses.'],
      why: faM('\\sum(\\min(x_i,u) - d) = ' + tnum(sumx, 0)) + ' over ' + k + ' uncensored losses gives ' + s[0] + '. ' + s[1] + ' forgets the truncation (it does not subtract the deductible from each loss). ' + s[2] + ' divides by all ' + n + ' observations, counting the censored ones as events. ' + s[3] + ' makes both mistakes. ' + s[4] + ' subtracts the deductible only once, from the average, instead of from every loss.',
      meta: { kind: kind, d: d, u: u, x: xs },
    });
  };

  // ===================== A2-09 =====================
  const faZTab = { 0.9: 1.645, 0.95: 1.96, 0.99: 2.576 };
  const faZTexts = 'The relevant normal percentiles are ' + faM('z_{0.90} = 1.282,\\ z_{0.95} = 1.645,\\ z_{0.975} = 1.960,\\ z_{0.995} = 2.576') + '.';
  G['A2-09'] = function (r) {
    const kind = r.pick(['std-agg', 'std-exposure', 'partial', 'std-mc']);
    const co = faCoP(r), p = r.pick([0.9, 0.95, 0.99]), k = r.pick([0.05, 0.1, 0.025]), z = faZTab[p], zex = normInv((1 + p) / 2);
    const nF = (z / k) * (z / k), nFex = (zex / k) * (zex / k);
    const ztext = 'Use ' + faM('z = ' + fx(z, 3)) + ' (the normal percentile for probability ' + fx((1 + p) / 2, 3) + ').';
    if (kind === 'std-agg') {
      const cv = r.pick([1, 1.5, 2, 2.5, 3]), kk = roundTo(nF * (1 + cv * cv), 1), alt = roundTo(nFex * (1 + cv * cv), 1);
      return num({
        prompt: co + ' wants total claims to be fully credible when the observed total is within ' + pct(k, 1) + ' of the expected total with probability ' + fx(p, 2) + '. The number of claims is Poisson and the coefficient of variation of a claim size is ' + fx(cv, 1) + '. ' + ztext + ' Find the full credibility standard, as an expected number of claims, to one decimal place.',
        answer: kk, tol: faTolOf(kk, [alt], 0.05),
        hints: ['Here ' + faM('z') + ' is the standard normal percentile for the stated probability and ' + faM('k') + ' is the allowed relative error. For the number of claims alone the standard is ' + faM('(z/k)^2') + '. Aggregate claims add the severity variation.',
          faM('n_F = (z/k)^2\\,(1 + \\mathrm{CV}_X^2)') + ' for a Poisson number of claims.'],
        why: faM('(z/k)^2 = (' + fx(z, 3) + '/' + fx(k, 3) + ')^2 = ' + fx(nF, 4)) + ', and ' + faM('1 + \\mathrm{CV}^2 = 1 + ' + fx(cv * cv, 2) + ' = ' + fx(1 + cv * cv, 2)) + ', so ' + faM('n_F = ' + fx(kk, 1)) + ' claims.',
        meta: { kind: kind, p: p, k: k, z: z, cv: cv },
      });
    }
    if (kind === 'std-exposure') {
      const cv = r.pick([1, 1.5, 2]), lam = r.pick([0.05, 0.08, 0.1, 0.12]), kk = Math.round(nF * (1 + cv * cv) / lam), alt = nFex * (1 + cv * cv) / lam;
      return num({
        prompt: 'For a line of business at ' + co + ', the number of claims per car-year is Poisson with mean ' + fx(lam, 2) + ' and the coefficient of variation of a claim size is ' + fx(cv, 1) + '. Total claims are fully credible if they are within ' + pct(k, 1) + ' of the expected total with probability ' + fx(p, 2) + '. ' + ztext + ' How many car-years of exposure are needed for full credibility, to the nearest car-year?',
        answer: kk, tol: faTolOf(kk, [alt], 0.5),
        hints: ['First find the standard in expected claims, ' + faM('n_F = (z/k)^2(1 + \\mathrm{CV}^2)') + '.',
          'Convert to exposures by dividing by the expected number of claims per exposure.'],
        why: faM('n_F = (' + fx(z, 3) + '/' + fx(k, 3) + ')^2(1 + ' + fx(cv * cv, 2) + ') = ' + fx(nF * (1 + cv * cv), 3)) + ' claims, and dividing by ' + fx(lam, 2) + ' claims per car-year gives ' + fx(nF * (1 + cv * cv) / lam, 2) + ', which is ' + fmtc(kk, 0) + ' car-years.',
        meta: { kind: kind, p: p, k: k, z: z, cv: cv, lam: lam },
      });
    }
    if (kind === 'partial') {
      const n = Math.round(nF * r.int(30, 85) / 100), Zc = Math.min(1, Math.sqrt(n / nF)), X = r.int(40, 90) * 10, M = r.int(40, 90) * 10 + r.int(0, 9) * 10;
      if (X === M) again();
      const key = r2(Zc * X + (1 - Zc) * M), alt = r2(Math.sqrt(n / nFex) * X + (1 - Math.sqrt(n / nFex)) * M);
      return num({
        prompt: co + ' uses limited fluctuation credibility for the claim frequency standard: the number of claims is Poisson, and full credibility requires results within ' + pct(k, 1) + ' of the mean with probability ' + fx(p, 2) + '. ' + ztext + ' A group had ' + fmtc(n, 0) + ' claims, and its average claim cost per policy was ' + usd(X, 0) + ', while the manual rate is ' + usd(M, 0) + ' per policy. Use the square-root rule for partial credibility to find the credibility-weighted estimate, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Full credibility standard: ' + faM('n_F = (z/k)^2') + '. Partial credibility: ' + faM('Z = \\sqrt{n/n_F}') + ' (at most 1).',
          'Estimate = ' + faM('Z\\bar X + (1 - Z)M') + '.'],
        why: faM('n_F = (' + fx(z, 3) + '/' + fx(k, 3) + ')^2 = ' + fx(nF, 3) + ',\\; Z = \\sqrt{' + fmtc(n, 0) + '/' + fx(nF, 3) + '} = ' + fx(Zc, 5)) + '. The estimate is ' + fx(Zc, 5) + '(' + fx(X, 0) + ') + ' + fx(1 - Zc, 5) + '(' + fx(M, 0) + ') = ' + usd(key) + '.',
        meta: { kind: kind, p: p, k: k, z: z, n: n, X: X, M: M },
      });
    }
    const cv = r.pick([1.5, 2, 2.5, 3]), zlow = { 0.9: 1.282, 0.95: 1.645, 0.99: 2.576 }[p];
    const right = nF * cv * cv, vals = [right, (zlow / k) * (zlow / k) * cv * cv, nF, nF * (1 + cv * cv), nF * cv];
    faMcVals(vals);
    const s = vals.map(function (v) { return fx(v, 1); });
    return mc(r, {
      prompt: co + ' wants the average claim size (the severity) from its experience to be within ' + pct(k, 1) + ' of the true mean with probability ' + fx(p, 2) + '. Claim sizes are independent with coefficient of variation ' + fx(cv, 1) + '. ' + faZTexts + ' What is the full credibility standard, as a number of claims?',
      right: s[0], wrong: s.slice(1),
      hints: ['"Within k with probability p" is two-sided, so the percentile is ' + faM('z_{(1+p)/2}') + '.',
        'For the average claim size, ' + faM('n_S = (z/k)^2\\,\\mathrm{CV}_X^2') + '.'],
      why: 'Here ' + faM('z = z_{' + fx((1 + p) / 2, 3) + '} = ' + fx(z, 3)) + ', so ' + faM('n_S = (' + fx(z, 3) + '/' + fx(k, 3) + ')^2(' + fx(cv, 1) + ')^2 = ' + s[0]) + '. ' + s[1] + ' uses the percentile for probability ' + fx(p, 2) + ' instead of ' + fx((1 + p) / 2, 3) + ' (a one-sided percentile). ' + s[2] + ' is the frequency standard ' + faM('(z/k)^2') + ', which leaves out the severity variation. ' + s[3] + ' is the aggregate standard with ' + faM('1 + \\mathrm{CV}^2') + ', which also counts the claim-count variation. ' + s[4] + ' multiplies by ' + faM('\\mathrm{CV}') + ' instead of ' + faM('\\mathrm{CV}^2') + '.',
      meta: { kind: kind, p: p, k: k, z: z, cv: cv },
    });
  };

  // ===================== A2-10 =====================
  const faMonths = ['February 1', 'March 1', 'April 1', 'May 1', 'June 1', 'July 1', 'August 1', 'September 1', 'October 1', 'November 1', 'December 1'];
  G['A2-10'] = function (r) {
    const kind = r.pick(['lr-method', 'pure-premium', 'olf', 'pricing-mc']);
    const co = faCoP(r);
    if (kind === 'lr-method') {
      const tau = r.pick([0.03, 0.04, 0.05, 0.06]), V = r.pick([0.2, 0.22, 0.25]), Q = r.pick([0.03, 0.05, 0.06]);
      const yrs = [4, 3, 2], rows = [], alt = { num: 0, den: 0 };
      let nu = 0, de = 0, nuA = 0;
      for (let j = 0; j < 3; j++) {
        const ep = r.int(1400, 2200), olf = r.int(1040, 1180) / 1000, rep = Math.round(ep * r.int(52, 74) / 100), ldf = r.int(1010, 1200) / 1000;
        nu += rep * ldf * Math.pow(1 + tau, yrs[j]); nuA += rep * ldf * roundTo(Math.pow(1 + tau, yrs[j]), 4); de += ep * olf;
        rows.push({ ep: ep, olf: olf, rep: rep, ldf: ldf, t: yrs[j] });
      }
      const key = r2(100 * (nu / de / (1 - V - Q) - 1)), altk = r2(100 * (nuA / de / (1 - V - Q) - 1));
      return num({
        prompt: co + ' reviews rates on a commercial property line for a future policy period. Experience by accident year (premium and losses in thousands of dollars):' +
          faTable(['Accident year', 'Earned premium', 'On-level factor', 'Reported losses', 'Development factor to ultimate', 'Trend years'], rows.map(function (rw, j) { return [String(2022 + j), fmtc(rw.ep, 0), fx(rw.olf, 3), fmtc(rw.rep, 0), fx(rw.ldf, 3), String(rw.t)]; })) +
          'The annual loss trend is ' + pct(tau, 0) + ' (compounded over the trend years). Variable expenses are ' + pct(V, 0) + ' of premium and the profit and contingency provision is ' + pct(Q, 0) + '. Use the loss ratio method to find the indicated rate change, as a percent to two decimal places. Give a decrease as a negative number.',
        answer: key, tol: faTolOf(key, [altk], 0.01), unit: '%',
        hints: ['On-level premium = earned premium × on-level factor. Ultimate losses = reported × development factor; trended losses = ultimate × ' + faM('(1+\\tau)^{t}') + ', where ' + faM('\\tau') + ' is the annual trend and ' + faM('t') + ' the number of trend years. Premium is never trended.',
          'Indicated change = ' + faM('\\dfrac{\\text{trended ultimate losses}/\\text{on-level premium}}{1 - V - Q} - 1') + '.'],
        why: 'Trended ultimate losses total ' + fx(nu, 2) + ' and on-level premium totals ' + fx(de, 2) + ' (thousands), a trended loss ratio of ' + fx(nu / de, 5) + '. The permissible loss ratio is 1 − ' + fx(V, 2) + ' − ' + fx(Q, 2) + ' = ' + fx(1 - V - Q, 2) + ', so the indicated change is ' + fx(nu / de, 5) + '/' + fx(1 - V - Q, 2) + ' − 1 = ' + fx(key, 2) + '%.',
        meta: { kind: kind, tau: tau, V: V, Q: Q, rows: rows },
      });
    }
    if (kind === 'pure-premium') {
      const pp = r.int(300, 700), F = r.int(20, 60), V = r.pick([0.15, 0.18, 0.2, 0.22]), Q = r.pick([0.03, 0.05, 0.07]), CP = r.int(55, 110) * 10, Z = r.pick([0.4, 0.5, 0.6, 0.75]), cmp = r.pick([0.02, 0.03, 0.04, 0.05]);
      const P = (pp + F) / (1 - V - Q), ind = P / CP - 1, key = r2(100 * (Z * ind + (1 - Z) * cmp)), alt = r2(100 * (Z * (r2(P) / CP - 1) + (1 - Z) * cmp));
      return num({
        prompt: 'For a personal umbrella product, ' + co + ' projects a trended pure premium of ' + usd(pp, 0) + ' per exposure, with fixed expenses of ' + usd(F, 0) + ' per exposure, variable expenses of ' + pct(V, 0) + ' of premium and a profit provision of ' + pct(Q, 0) + ' of premium. The current average premium is ' + usd(CP, 0) + ' per exposure. The indication has credibility ' + fx(Z, 2) + ' and the complement of credibility is a rate change of ' + pct(cmp, 0) + '. Find the credibility-weighted indicated rate change, as a percent to two decimal places.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: '%',
        hints: ['Pure premium method: indicated premium = ' + faM('(\\text{pure premium} + F)/(1 - V - Q)') + ', where ' + faM('F') + ' is the fixed expense per exposure, ' + faM('V') + ' the variable expense ratio and ' + faM('Q') + ' the profit provision (fixed expenses go in the numerator).',
          'Indicated change = indicated premium ÷ current premium − 1; then ' + faM('Z\\times\\text{indicated} + (1 - Z)\\times\\text{complement}') + '.'],
        why: 'The indicated premium is (' + usd(pp, 0) + ' + ' + usd(F, 0) + ')/' + fx(1 - V - Q, 2) + ' = ' + usd(P) + ', so the indicated change is ' + usd(P) + '/' + usd(CP, 0) + ' − 1 = ' + fx(100 * ind, 3) + '%. Weighted: ' + fx(Z, 2) + '(' + fx(100 * ind, 3) + '%) + ' + fx(1 - Z, 2) + '(' + pct(cmp, 0) + ') = ' + fx(key, 2) + '%.',
        meta: { kind: kind, pp: pp, F: F, V: V, Q: Q, CP: CP, Z: Z, cmp: cmp },
      });
    }
    if (kind === 'olf') {
      const m = r.int(0, 10), f = (m + 1) / 12, rc = r.pick([0.05, 0.06, 0.08, 0.1, 0.12]);
      const s = (1 - f) * (1 - f) / 2, key = r4((1 + rc) / (1 + s * rc)), alt = r4((1 + rc) / (1 + roundTo(s, 4) * rc));
      return num({
        prompt: co + ' writes annual homeowners policies uniformly through the year. A rate increase of ' + pct(rc, 0) + ' takes effect on ' + faMonths[m] + ' of calendar year 2025 and applies to policies written on or after that date. Use the parallelogram method to find the on-level factor for calendar year 2025 earned premium (the factor that restates the premium at the rates now in effect), to four decimal places.',
        answer: key, tol: faTolOf(key, [alt], 0.0001),
        hints: ['The fraction of calendar-year earned premium that comes from policies written after the change is ' + faM('(1 - f)^2/2') + ', where ' + faM('f') + ' is the fraction of the year elapsed when the change takes effect.',
          'Average rate level = ' + faM('1 + (\\text{new share})\\times\\text{rate change}') + '; on-level factor = current level ÷ average level = ' + faM('(1 + c)/(1 + s\\,c)') + ', where ' + faM('c') + ' is the rate change and ' + faM('s') + ' the new-rate share.'],
        why: faM('f = ' + (m + 1) + '/12 = ' + fx(f, 4) + ',\\; s = (1 - f)^2/2 = ' + fx(s, 5)) + '. The average rate level in 2025 is ' + faM('1 + ' + fx(s, 5) + '(' + fx(rc, 2) + ') = ' + fx(1 + s * rc, 5)) + ', so the on-level factor is ' + fx(1 + rc, 2) + '/' + fx(1 + s * rc, 5) + ' = ' + fx(key, 4) + '.',
        meta: { kind: kind, m: m, rc: rc },
      });
    }
    const P0 = r.int(900, 2500), lr0 = r.int(55, 75) / 100, rep = Math.round(P0 * lr0), ldf = r.int(1050, 1250) / 1000, tau = r.pick([0.04, 0.05, 0.06]), t = r.pick([2, 3]), V = r.pick([0.2, 0.25]), Q = r.pick([0.04, 0.05, 0.06]);
    const tr = Math.pow(1 + tau, t), plr = 1 - V - Q;
    const vals = [100 * (rep * ldf * tr / P0 / plr - 1), 100 * (rep * tr / P0 / plr - 1), 100 * (rep * ldf * tr / P0 / (1 - V) - 1), 100 * (rep * ldf / P0 / plr - 1), 100 * (rep * ldf * tr / P0 - plr)];
    faMcVals(vals.map(function (v) { return v + 100; }));
    const s = vals.map(function (v) { return fx(v, 2) + '%'; });
    if (new Set(s).size < 5) again();
    return mc(r, {
      prompt: co + ' is reviewing a line of business. On-level earned premium for the experience period is ' + usd(P0, 0) + ' thousand, reported losses are ' + usd(rep, 0) + ' thousand, and the loss development factor to ultimate is ' + fx(ldf, 3) + '. Losses must be trended ' + t + ' years at ' + pct(tau, 0) + ' a year. Variable expenses are ' + pct(V, 0) + ' of premium and the profit provision is ' + pct(Q, 0) + '. What is the indicated rate change from the loss ratio method?',
      right: s[0], wrong: s.slice(1),
      hints: ['Expected loss ratio = reported × development × trend ÷ on-level premium. Premium is already on-level and is not trended.',
        'Indicated change = (expected loss ratio) ÷ (permissible loss ratio) − 1, with permissible loss ratio ' + faM('1 - V - Q') + ' (' + faM('V') + ' = variable expense ratio, ' + faM('Q') + ' = profit provision).'],
      why: 'Trended ultimate losses are ' + fx(rep * ldf * tr, 2) + ' thousand, a loss ratio of ' + fx(rep * ldf * tr / P0, 5) + '; the permissible loss ratio is ' + fx(plr, 2) + ', so the change is ' + s[0] + '. ' + s[1] + ' leaves out the loss development factor. ' + s[2] + ' uses ' + faM('1 - V') + ' as the permissible loss ratio, leaving out the profit provision. ' + s[3] + ' leaves out the trend. ' + s[4] + ' subtracts the permissible loss ratio from the loss ratio (a difference in points) instead of dividing and subtracting 1.',
      meta: { kind: kind, P0: P0, rep: rep, ldf: ldf, tau: tau, t: t, V: V, Q: Q },
    });
  };

  // ===================== A2-11 =====================
  function faTriangle(r) {
    const f = [r.int(160, 200) / 100, r.int(115, 135) / 100, r.int(104, 112) / 100], tri = [];
    for (let i = 0; i < 4; i++) {
      const row = [r.int(80, 120) * 100];
      for (let j = 0; j < 3 - i; j++) row.push(Math.round(row[j] * f[j] * (1 + r.int(-80, 80) / 1000)));
      tri.push(row);
    }
    return tri;
  }
  function faCL(tri) {
    const fs = [];
    for (let j = 0; j < 3; j++) { let a = 0, b = 0; tri.forEach(function (row) { if (row.length > j + 1) { a += row[j + 1]; b += row[j]; } }); fs.push(a / b); }
    return fs;
  }
  function faTriMd(tri) {
    return faTable(['Accident year', 'Age 12', 'Age 24', 'Age 36', 'Age 48'], tri.map(function (row, i) { const c = []; for (let j = 0; j < 4; j++) c.push(j < row.length ? fmtc(row[j], 0) : '-'); return [String(2022 + i)].concat(c); }));
  }
  G['A2-11'] = function (r) {
    const kind = r.pick(['cl-factors', 'cl-reserve', 'bf-reserve', 'cl-mc']);
    const co = faCoP(r), tri = faTriangle(r), fs = faCL(tri), tail = r.pick([1, 1.02, 1.03, 1.05]);
    const cdf = [fs[0] * fs[1] * fs[2] * tail, fs[1] * fs[2] * tail, fs[2] * tail, tail];
    const fr = fs.map(function (v) { return roundTo(v, 4); });
    const cdfr = [fr[0] * fr[1] * fr[2] * tail, fr[1] * fr[2] * tail, fr[2] * tail, tail];
    const latest = tri.map(function (row) { return row[row.length - 1]; });
    const lead = co + ' has the cumulative paid claims triangle below, in thousands of dollars (accident years 2022 to 2025 observed at 12-month development ages).' + faTriMd(tri);
    if (kind === 'cl-factors') {
      const rows = [];
      for (let j = 0; j < 4; j++) rows.push([String(12 * (j + 1)), j < 3 ? { v: r4(fs[j]), tol: 0.0001 } : fx(tail, 4) + ' (tail)', { v: r4(cdf[j]), tol: roundTo(Math.max(0.0001, Math.abs(cdf[j] - cdfr[j]) + 0.00005), 4) }]);
      return tb({
        prompt: lead + 'Complete the table with the volume-weighted age-to-age factor from each age to the next, and the cumulative development factor to ultimate at each age. The tail factor from age 48 to ultimate is ' + fx(tail, 4) + '. Give each factor to four decimal places; compute the cumulative factors from the unrounded age-to-age factors.',
        header: ['Age (months)', 'Age-to-age factor to next age', 'Cumulative factor to ultimate'], rows: rows,
        hints: ['Volume-weighted factor: ' + faM('\\hat f_j = \\sum_i C_{i,j+1}\\big/\\sum_i C_{i,j}') + ' over the accident years observed at both ages.',
          'The cumulative factor at an age is the product of the remaining age-to-age factors and the tail factor.'],
        why: 'Volume-weighted factors: ' + fs.map(function (v, j) { return faM('\\hat f_{' + (12 * (j + 1)) + '} = ' + fx(v, 5)); }).join(', ') + '. Cumulative factors: ' + cdf.map(function (v, j) { return fx(v, 4) + ' at age ' + (12 * (j + 1)); }).join(', ') + '.',
        meta: { kind: kind, tri: tri, tail: tail },
      });
    }
    if (kind === 'cl-reserve') {
      const unpaid = latest.reduce(function (a, l, i) { return a + l * (cdf[3 - i] - 1); }, 0), unpaidR = latest.reduce(function (a, l, i) { return a + l * (cdfr[3 - i] - 1); }, 0);
      const key = Math.round(unpaid);
      return num({
        prompt: lead + 'Using the chain-ladder method with volume-weighted age-to-age factors and a tail factor of ' + fx(tail, 4) + ', find the total unpaid claim estimate for all accident years, in thousands of dollars, to the nearest thousand.',
        answer: key, tol: faTolOf(key, [unpaidR], 0.5), unit: 'thousand dollars',
        hints: ['Compute the volume-weighted age-to-age factors, then the cumulative development factor for each accident year\'s latest age.',
          'Unpaid = latest paid × (cumulative factor − 1), summed over accident years.'],
        why: 'The volume-weighted factors are ' + fs.map(function (v) { return fx(v, 4); }).join(', ') + ', so the cumulative factors at ages 12, 24, 36, 48 are ' + cdf.map(function (v) { return fx(v, 4); }).join(', ') + '. Unpaid by accident year: ' + latest.map(function (l, i) { return fmtc(l, 0) + ' × ' + fx(cdf[3 - i] - 1, 4) + ' = ' + fx(l * (cdf[3 - i] - 1), 1); }).join('; ') + '. The total is ' + fx(unpaid, 1) + ', about ' + fmtc(key, 0) + ' thousand.',
        meta: { kind: kind, tri: tri, tail: tail },
      });
    }
    if (kind === 'bf-reserve') {
      const elr = r.int(60, 80) / 100, P = [r.int(150, 220) * 100, r.int(150, 220) * 100], cd = [r.int(180, 260) / 100, r.int(125, 160) / 100], pd = [r.int(30, 60) * 100, r.int(50, 90) * 100];
      const un = [0, 1].map(function (i) { return elr * P[i] * (1 - 1 / cd[i]); }), key = Math.round(un[0] + un[1]);
      return num({
        prompt: co + ' uses the Bornhuetter-Ferguson method with an expected loss ratio of ' + pct(elr, 0) + '. The two most recent accident years have earned premium of ' + usd(P[0] * 1000, 0) + ' and ' + usd(P[1] * 1000, 0) + ', paid claims to date of ' + usd(pd[0] * 1000, 0) + ' and ' + usd(pd[1] * 1000, 0) + ', and cumulative development factors to ultimate of ' + fx(cd[0], 2) + ' and ' + fx(cd[1], 2) + ' respectively. Find the total unpaid claim estimate for the two years, in thousands of dollars, to the nearest thousand.',
        answer: key, tol: faDollarTol, unit: 'thousand dollars',
        hints: ['BF unpaid = expected loss ratio × premium × (1 − 1/CDF): the part of expected ultimate losses not yet developed.',
          'The paid claims to date do not enter the BF unpaid estimate; add the two years.'],
        why: 'Year 1: ' + fx(elr, 2) + ' × ' + fmtc(P[0], 0) + ' × (1 − 1/' + fx(cd[0], 2) + ') = ' + fx(un[0], 2) + ' thousand. Year 2: ' + fx(elr, 2) + ' × ' + fmtc(P[1], 0) + ' × (1 − 1/' + fx(cd[1], 2) + ') = ' + fx(un[1], 2) + ' thousand. The total is ' + fx(un[0] + un[1], 2) + ', about ' + fmtc(key, 0) + ' thousand.',
        meta: { kind: kind, elr: elr, P: P, cd: cd },
      });
    }
    // cl-mc: latest accident year, no tail
    const cd0 = fs[0] * fs[1] * fs[2], elr = r.int(60, 80) / 100, prem = Math.round(latest[3] * r.int(220, 320) / 100 / 100) * 100;
    const sa = [0, 1, 2].map(function (j) { let a = 0, c = 0; tri.forEach(function (row) { if (row.length > j + 1) { a += row[j + 1] / row[j]; c++; } }); return a / c; });
    const cdS = sa[0] * sa[1] * sa[2], L = latest[3];
    const vals = [L * (cd0 - 1), L * (cdS - 1), L * cd0, elr * prem * (1 - 1 / cd0), L * (1 - 1 / cd0)];
    faMcVals(vals);
    const s = vals.map(function (v) { return fmtc(v, 0); });
    return mc(r, {
      prompt: lead + 'The latest accident year, 2025, has earned premium of ' + fmtc(prem, 0) + ' thousand, and the expected loss ratio for it is ' + pct(elr, 0) + '. There is no tail beyond age 48. Using the chain-ladder method with volume-weighted factors, what is the unpaid claim estimate for accident year 2025, in thousands of dollars?',
      right: s[0], wrong: s.slice(1),
      hints: ['Chain-ladder unpaid = latest paid × (cumulative development factor − 1), with the cumulative factor the product of the volume-weighted factors from age 12 to age 48.',
        'Volume-weighted factors divide the sum of the later column by the sum of the earlier column, over the accident years observed at both ages.'],
      why: 'The volume-weighted factors are ' + fs.map(function (v) { return fx(v, 4); }).join(', ') + ', so the cumulative factor from age 12 is ' + fx(cd0, 4) + ' and the unpaid estimate is ' + fmtc(L, 0) + ' × (' + fx(cd0, 4) + ' − 1) = ' + s[0] + ' thousand. ' + s[1] + ' uses simple averages of the individual factors (' + fx(cdS, 4) + ' cumulative) instead of volume-weighted ones. ' + s[2] + ' is the ultimate loss, not the unpaid amount (the paid to date is not subtracted). ' + s[3] + ' is the Bornhuetter-Ferguson estimate from the expected loss ratio, a different method. ' + s[4] + ' applies the unpaid fraction ' + faM('1 - 1/\\text{CDF}') + ' to paid losses instead of to ultimate losses.',
      meta: { kind: kind, tri: tri, elr: elr, prem: prem },
    });
  };

  // ===================== A2-12 =====================
  G['A2-12'] = function (r) {
    const kind = r.pick(['binom-1', 'binom-2', 'bs-parity', 'binom-mc']);
    const co = faCoP(r);
    const S0 = r.pick([40, 50, 60, 80, 100]), u = r.pick([1.15, 1.2, 1.25, 1.3, 1.4]), dn = r.pick([0.7, 0.75, 0.8, 0.85, 0.9]), rf = r.pick([0.03, 0.04, 0.05, 0.06]), dv = r.pick([0, 0, 0.02]), h = r.pick([0.5, 1]);
    const K = Math.round(S0 * r.int(90, 112) / 100), call = r.rand() < 0.5;
    const pstar = (Math.exp((rf - dv) * h) - dn) / (u - dn);
    if (!(pstar > 0.1 && pstar < 0.9)) again();
    const pay = function (s) { return call ? Math.max(s - K, 0) : Math.max(K - s, 0); };
    const word = call ? 'call' : 'put';
    const setup = 'A stock sells for ' + usd(S0, 2) + (dv > 0 ? ' and pays a continuous dividend yield of ' + pct(dv, 0) : ' and pays no dividends') + '. Over each period of ' + (h === 1 ? 'one year' : 'six months') + ' the price either rises to ' + fx(u, 2) + ' times its starting level or falls to ' + fx(dn, 2) + ' times its starting level. The continuously compounded risk-free rate is ' + pct(rf, 0) + '.';
    if (kind === 'binom-1') {
      const Cu = pay(S0 * u), Cd = pay(S0 * dn), pr = (Math.exp((rf - dv) * h) - dn) / (u - dn), key = r2(Math.exp(-rf * h) * (pr * Cu + (1 - pr) * Cd));
      const pa = roundTo(pr, 4), alt = r2(Math.exp(-rf * h) * (pa * Cu + (1 - pa) * Cd));
      if (!(key > 0.5)) again();
      return num({
        prompt: setup + ' Use a one-period binomial tree to find the price of a European ' + word + ' option on the stock with strike ' + usd(K, 0) + ' that expires at the end of one period, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Risk-neutral probability of an up move: ' + faM('p^* = \\dfrac{e^{(r-\\delta)h} - d}{u - d}') + ', where ' + faM('r') + ' is the risk-free rate, ' + faM('\\delta') + ' the dividend yield, ' + faM('h') + ' the period length in years, and ' + faM('u') + ' and ' + faM('d') + ' the up and down factors.',
          'Price = ' + faM('e^{-rh}[p^*\\,V_u + (1 - p^*)\\,V_d]') + ', with ' + faM('V_u, V_d') + ' the option payoffs at the two prices.'],
        why: faM('p^* = (e^{' + fx(rf - dv, 2) + '\\times ' + fx(h, 1) + '} - ' + fx(dn, 2) + ')/(' + fx(u, 2) + ' - ' + fx(dn, 2) + ') = ' + fx(pr, 5)) + '. The payoffs are ' + faM('V_u = ' + fx(Cu, 2) + '') + ' and ' + faM('V_d = ' + fx(Cd, 2)) + ', so the price is ' + faM('e^{-' + fx(rf * h, 3) + '}[' + fx(pr, 5) + '(' + fx(Cu, 2) + ') + ' + fx(1 - pr, 5) + '(' + fx(Cd, 2) + ')]') + ' = ' + usd(key) + '.',
        meta: { kind: kind, S0: S0, u: u, d: dn, r: rf, dv: dv, h: h, K: K, call: call },
      });
    }
    if (kind === 'binom-2') {
      const pr = pstar, Cuu = pay(S0 * u * u), Cud = pay(S0 * u * dn), Cdd = pay(S0 * dn * dn);
      const key = r2(Math.exp(-2 * rf * h) * (pr * pr * Cuu + 2 * pr * (1 - pr) * Cud + (1 - pr) * (1 - pr) * Cdd));
      const pa = roundTo(pr, 4), alt = r2(Math.exp(-2 * rf * h) * (pa * pa * Cuu + 2 * pa * (1 - pa) * Cud + (1 - pa) * (1 - pa) * Cdd));
      if (!(key > 0.5)) again();
      return num({
        prompt: setup + ' Use a two-period binomial tree (two successive periods with the same up and down factors) to find the price of a European ' + word + ' option with strike ' + usd(K, 0) + ' that expires at the end of the second period, to the nearest cent.',
        answer: key, tol: faTolOf(key, [alt], 0.01), unit: 'dollars',
        hints: ['Find ' + faM('p^* = (e^{(r-\\delta)h} - d)/(u - d)') + ' for one period (' + faM('r') + ' risk-free rate, ' + faM('\\delta') + ' dividend yield, ' + faM('h') + ' period length in years, ' + faM('u, d') + ' up and down factors); it is the same at every node of a European option.',
          'The price is the discounted risk-neutral expectation of the payoffs at the three end nodes ' + faM('uu, ud, dd') + ', with probabilities ' + faM('p^{*2},\\ 2p^*(1-p^*),\\ (1-p^*)^2') + '.'],
        why: faM('p^* = ' + fx(pr, 5)) + '. The end prices are ' + fx(S0 * u * u, 2) + ', ' + fx(S0 * u * dn, 2) + ' and ' + fx(S0 * dn * dn, 2) + ' with ' + word + ' payoffs ' + fx(Cuu, 2) + ', ' + fx(Cud, 2) + ' and ' + fx(Cdd, 2) + '. The price is ' + faM('e^{-' + fx(2 * rf * h, 3) + '}[' + fx(pr * pr, 5) + '(' + fx(Cuu, 2) + ') + ' + fx(2 * pr * (1 - pr), 5) + '(' + fx(Cud, 2) + ') + ' + fx((1 - pr) * (1 - pr), 5) + '(' + fx(Cdd, 2) + ')]') + ' = ' + usd(key) + '.',
        meta: { kind: kind, S0: S0, u: u, d: dn, r: rf, dv: dv, h: h, K: K, call: call },
      });
    }
    if (kind === 'bs-parity') {
      const sg = r.pick([0.2, 0.25, 0.3, 0.35]), T = r.pick([0.5, 1, 1.5]), div = r.pick([0, 0.02, 0.03]);
      const d1 = (Math.log(S0 / K) + (rf - div + sg * sg / 2) * T) / (sg * Math.sqrt(T)), d2 = d1 - sg * Math.sqrt(T);
      const N1 = roundTo(normCdf(d1), 4), N2 = roundTo(normCdf(d2), 4), N1x = normCdf(d1), N2x = normCdf(d2);
      const C = S0 * Math.exp(-div * T) * N1 - K * Math.exp(-rf * T) * N2, Cx = S0 * Math.exp(-div * T) * N1x - K * Math.exp(-rf * T) * N2x;
      const parity = r.rand() < 0.5, pf = function (c) { return c - S0 * Math.exp(-div * T) + K * Math.exp(-rf * T); };
      const key = r2(parity ? pf(C) : C), altk = r2(parity ? pf(Cx) : Cx);
      return num({
        prompt: 'A stock sells for ' + usd(S0, 2) + (div > 0 ? ' and pays a continuous dividend yield of ' + pct(div, 0) : ' and pays no dividends') + '. A European call and a European put each have strike ' + usd(K, 0) + ' and expire in ' + (T === 1 ? '1 year' : fx(T, 1) + ' years') + '. The continuously compounded risk-free rate is ' + pct(rf, 0) + ' and the volatility is ' + pct(sg, 0) + '. In the Black-Scholes formula, ' + faM('\\Phi(d_1) = ' + fx(N1, 4) + '\\text{ and }\\Phi(d_2) = ' + fx(N2, 4)) + '. ' + (parity ? 'Find the price of the put, using put-call parity, to the nearest cent.' : 'Find the price of the call, to the nearest cent.'),
        answer: key, tol: faTolOf(key, [altk], 0.01), unit: 'dollars',
        hints: [faM('C = S_0e^{-\\delta T}\\Phi(d_1) - Ke^{-rT}\\Phi(d_2)') + ', where ' + faM('S_0') + ' is the stock price, ' + faM('K') + ' the strike, ' + faM('T') + ' the time to expiry, ' + faM('\\delta') + ' the dividend yield and ' + faM('r') + ' the risk-free rate.', parity ? 'Put-call parity: ' + faM('C - P = S_0e^{-\\delta T} - Ke^{-rT}') + ', so ' + faM('P = C - S_0e^{-\\delta T} + Ke^{-rT}') + '.' : 'Compute the two discount factors ' + faM('e^{-\\delta T}') + ' and ' + faM('e^{-rT}') + '.'],
        why: faM('C = ' + fx(S0, 2) + '\\,e^{-' + fx(div * T, 3) + '}(' + fx(N1, 4) + ') - ' + fx(K, 0) + '\\,e^{-' + fx(rf * T, 3) + '}(' + fx(N2, 4) + ') = ' + fx(C, 4)) + (parity ? '. By put-call parity ' + faM('P = ' + fx(C, 4) + ' - ' + fx(S0 * Math.exp(-div * T), 4) + ' + ' + fx(K * Math.exp(-rf * T), 4) + ' = ' + fx(pf(C), 4)) + ', about ' + usd(key) + '.' : ', that is ' + usd(key) + '.'),
        meta: { kind: kind, S0: S0, K: K, T: T, r: rf, div: div, sg: sg, parity: parity },
      });
    }
    // binom-mc: a put
    const Pu = Math.max(K - S0 * u, 0), Pd = Math.max(K - S0 * dn, 0), Cu = Math.max(S0 * u - K, 0), Cd = Math.max(S0 * dn - K, 0), disc = Math.exp(-rf * h), pReal = r.pick([0.55, 0.6, 0.65]);
    const right = disc * (pstar * Pu + (1 - pstar) * Pd);
    const vals = [right, disc * (pstar * Cu + (1 - pstar) * Cd), disc * ((1 - pstar) * Pu + pstar * Pd), pstar * Pu + (1 - pstar) * Pd, disc * (pReal * Pu + (1 - pReal) * Pd)];
    if (!(right > 0.5)) again();
    faMcVals(vals);
    const s = vals.map(function (v) { return usd(v); });
    return mc(r, {
      prompt: setup + ' Investors believe the stock has a probability of ' + fx(pReal, 2) + ' of rising in a period. What is the price of a one-period European put option on the stock with strike ' + usd(K, 0) + '?',
      right: s[0], wrong: s.slice(1),
      hints: ['Price with the risk-neutral probability, not the real-world probability: ' + faM('p^* = (e^{(r-\\delta)h} - d)/(u - d)') + ' (' + faM('r') + ' risk-free rate, ' + faM('\\delta') + ' dividend yield, ' + faM('h') + ' period length, ' + faM('u, d') + ' up and down factors).',
        'A put with strike ' + faM('K') + ' pays ' + faM('\\max(K - S, 0)') + ' when the stock price is ' + faM('S') + '; discount the expected payoff at the risk-free rate.'],
      why: faM('p^* = ' + fx(pstar, 5)) + ' and the put payoffs are ' + fx(Pu, 2) + ' (up) and ' + fx(Pd, 2) + ' (down), so the price is ' + faM('e^{-' + fx(rf * h, 3) + '}[' + fx(pstar, 5) + '(' + fx(Pu, 2) + ') + ' + fx(1 - pstar, 5) + '(' + fx(Pd, 2) + ')]') + ' = ' + s[0] + '. ' + s[1] + ' is the price of a call, with the wrong payoff. ' + s[2] + ' swaps the probabilities of the up and down moves. ' + s[3] + ' is the expected payoff without discounting. ' + s[4] + ' uses the real-world probability ' + fx(pReal, 2) + ' instead of the risk-neutral probability.',
      meta: { kind: kind, S0: S0, u: u, d: dn, r: rf, dv: dv, h: h, K: K, pReal: pReal },
    });
  };

  /* Part C5 and C7: fresh exam-style problems for Probability for risk and insurance (C5) and Theory of interest (C7). */
  // ---------- helpers (every top-level name starts with pf) ----------
  const pfNames = ['Dana Whitfield', 'Marcus Ortega', 'Priya Raman', 'Owen Castillo', 'Lena Brooks', 'Tomasz Nowak', 'Amara Okafor',
    'Hiroshi Tanaka', 'Sofia Marchetti', 'Jamal Peterson', 'Mei-Ling Chou', 'Rafael Santos', 'Ingrid Halvorsen', 'Kwame Mensah',
    'Yasmin Haddad', 'Elena Petrova', 'Darius Whitaker', 'Nadia Karimi', 'Callum Reid', 'Beatriz Alvarez', 'Tariq Rahman',
    'Hannah Goldberg', 'Mateo Vargas', 'Aiko Nakamura', 'Samuel Adeyemi', 'Clara Lindqvist', 'Vikram Desai', 'Noelle Thibodeaux',
    'Leif Andersen', 'Zainab Bello'];
  const pfCos = ['Bayview Mutual', 'Granite Peak Life', 'Meridian Casualty', 'Harbor Point Credit Union', 'Northfield Casualty',
    'Cedar Ridge Life', 'Summit Ridge Insurance', 'Willow Creek Mutual', 'Pinecrest Assurance', 'Lakeshore Packaging'];
  function pfWho(r) { return r.pick(pfNames); }
  function pfCo(r) { return r.pick(pfCos); }
  function pfM(s) { return '$' + s + '$'; }
  // n distinct non-negative integer parts of `total`, each at least `min`
  function pfSplit(r, total, parts, min) {
    const c = [];
    for (let k = 0; k < parts; k++) c.push(min);
    let left = total - min * parts;
    while (left > 0) { c[r.int(0, parts - 1)]++; left--; }
    return c;
  }
  // rounding for an answer: two decimals when it is at least 2.5 in size, four decimals otherwise
  function pfDec(v) {
    return Math.abs(v) >= 2.5 ? { d: 2, tol: '0.01', w: 'two decimal places' } : { d: 4, tol: '0.0001', w: 'four decimal places' };
  }
  function pfComb(n, k) {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let c = 1;
    for (let j = 1; j <= k; j++) c = c * (n - k + j) / j;
    return Math.round(c);
  }
  function pfBinPmf(n, k, p) { return k < 0 || k > n ? 0 : pfComb(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k); }
  function pfBinCdf(n, k, p) { let s = 0; for (let j = 0; j <= k; j++) s += pfBinPmf(n, j, p); return s; }
  function pfPoisPmf(l, k) { return k < 0 ? 0 : Math.exp(-l + k * Math.log(l) - lgamma(k + 1)); }
  function pfPoisCdf(l, k) { let s = 0; for (let j = 0; j <= k; j++) s += pfPoisPmf(l, j); return s; }
  function pfHyper(N, K, n, k) { return pfComb(K, k) * pfComb(N - K, n - k) / pfComb(N, n); }
  // Phi(z) as the exam's table gives it for a positive or negative z
  function pfPhi(z) { return z >= 0 ? phiTable(z) : r4(1 - phiTable(-z)); }
  // the table values Phi(z) for the (rounded, non-negative) z values needed, as text
  function pfPhiTxt(zs) {
    const u = Array.from(new Set(zs.map(function (z) { return fx(Math.abs(z), 2); }))).sort(function (a, b) { return a - b; });
    return u.map(function (z) { return '$\\Phi(' + z + ') = ' + f4(phiTable(+z)) + '$'; }).join(', ');
  }
  // a tolerance for a money answer: the cent, widened to cover a path that rounds a factor
  function pfTolM(exact, alt) {
    const t = Math.max(0.01, Math.abs(exact - alt) + 0.006);
    return String(r3(Math.min(t, 0.0045 * Math.abs(exact))));
  }
  function pfBisect(f, lo, hi) {            // a root of f in [lo, hi] when f(lo) and f(hi) differ in sign
    let flo = f(lo);
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if ((fm < 0) === (flo < 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function pfSign(x) { return x < 0 ? '-' : ''; }
  // an ordinal in words-and-digits: 1st, 2nd, 3rd, 4th, 11th, 21st
  function pfOrd(n) {
    const t = n % 100, u = n % 10;
    return n + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th');
  }
  // 'a' or 'an' before a number: an 8-year, an 11-year, an 18-year, a 10-year
  function pfA(n) { return /^(8|11|18|8\d)/.test(String(n)) ? 'an' : 'a'; }
  // '1 year' or '5 years'
  function pfYrs(n) { return n + (n === 1 ? ' year' : ' years'); }
  // a plain number for TeX: 1 instead of 1.0, 2.5 stays 2.5
  // decimals for a threshold that may or may not be a whole number: 0 or 2
  function pfDp(x) { return Math.abs(x - Math.round(x)) < 1e-9 ? 0 : 2; }
  // 'Standard normal table value(s): $\Phi(z) = ...$' (singular when only one value is needed)
  function pfPhiLead(zs) {
    const n = new Set(zs.map(function (z) { return fx(Math.abs(z), 2); })).size;
    return 'Standard normal table ' + (n === 1 ? 'value' : 'values') + ': ' + pfPhiTxt(zs);
  }
  // an exponent in TeX, omitted when it is 1
  function pfExp(p) { return p === 1 ? '' : '^{' + p + '}'; }
  function pfTrim(x) { return String(+x); }
  // 'a, b and c' joined with an Oxford-free 'and'
  function pfAnd(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }

  // ====================================================================================================
  // C5 PROBABILITY FOR RISK AND INSURANCE
  // ====================================================================================================

  // ---------- C5-01 General probability ----------
  G['C5-01'] = function (r) {
    const kind = r.pick(['venn3', 'panel', 'audit', 'claimno', 'exactly-one-mc', 'exactly-one-mc']);
    if (kind === 'venn3') {
      const c = pfSplit(r, 100, 8, 3);
      const oA = c[0], oB = c[1], oC = c[2], ab = c[3], ac = c[4], bc = c[5], abc = c[6];
      const A = oA + ab + ac + abc, B = oB + ab + bc + abc, C = oC + ac + bc + abc, AB = ab + abc, AC = ac + abc, BC = bc + abc;
      const ask = r.pick(['none', 'one', 'two']);
      const ev = r.pick([['an auto policy', 'a homeowners policy', 'a renters policy'], ['a life policy', 'a disability policy', 'a long-term care policy'],
        ['a collision claim', 'a theft claim', 'a glass claim']]);
      const co = pfCo(r);
      const p2 = function (x) { return fx(x / 100, 2); };
      const ans = ask === 'none' ? c[7] : ask === 'one' ? oA + oB + oC : ab + ac + bc;
      const askTxt = ask === 'none' ? 'has none of the three' : ask === 'one' ? 'has exactly one of the three' : 'has exactly two of the three';
      const uni = A + B + C - AB - AC - BC + abc;
      const why = ask === 'none'
        ? 'By inclusion–exclusion, ' + pfM('\\Pr(A\\cup B\\cup C) = ' + p2(A) + ' + ' + p2(B) + ' + ' + p2(C) + ' - ' + p2(AB) + ' - ' + p2(AC) + ' - ' + p2(BC) + ' + ' + p2(abc) + ' = ' + p2(uni)) +
          '. The probability of none of the three is the complement: ' + pfM('1 - ' + p2(uni) + ' = ' + p2(ans)) + '.'
        : ask === 'one'
          ? 'Exactly one means ' + pfM('\\Pr(A)+\\Pr(B)+\\Pr(C) - 2[\\Pr(A\\cap B)+\\Pr(A\\cap C)+\\Pr(B\\cap C)] + 3\\Pr(A\\cap B\\cap C)') + ' (each pair is counted twice among the singles and the triple three times). That is ' +
            pfM(p2(A + B + C) + ' - 2(' + p2(AB + AC + BC) + ') + 3(' + p2(abc) + ') = ' + p2(ans)) + '.'
          : 'Exactly two means each pair, less the triple counted three times: ' + pfM('[\\Pr(A\\cap B)+\\Pr(A\\cap C)+\\Pr(B\\cap C)] - 3\\Pr(A\\cap B\\cap C) = ' + p2(AB + AC + BC) + ' - 3(' + p2(abc) + ') = ' + p2(ans)) + '.';
      return num({
        prompt: 'At ' + co + ', a customer is chosen at random. Let ' + pfM('A') + ' be the event that the customer has ' + ev[0] + ', ' + pfM('B') + ' that the customer has ' + ev[1] + ' and ' + pfM('C') +
          ' that the customer has ' + ev[2] + '. Then ' + pfM('\\Pr(A) = ' + p2(A)) + ', ' + pfM('\\Pr(B) = ' + p2(B)) + ', ' + pfM('\\Pr(C) = ' + p2(C)) + ', ' + pfM('\\Pr(A\\cap B) = ' + p2(AB)) + ', ' +
          pfM('\\Pr(A\\cap C) = ' + p2(AC)) + ', ' + pfM('\\Pr(B\\cap C) = ' + p2(BC)) + ' and ' + pfM('\\Pr(A\\cap B\\cap C) = ' + p2(abc)) + '. Find the probability that the customer ' + askTxt + '. Give the answer as a decimal.',
        answer: roundTo(ans / 100, 4), tol: '0.0001',
        hints: ['Start with the probability of at least one event, ' + pfM('\\Pr(A\\cup B\\cup C)') + ', by inclusion–exclusion: add the singles, subtract the pairs, add the triple.',
          ask === 'none' ? 'The complement of "at least one" is "none".' : 'Count how many times each region of the Venn diagram is included in the sum you form, and correct for it.'],
        why: why, meta: { kind: kind, ask: ask, A: A, B: B, C: C, AB: AB, AC: AC, BC: BC, ABC: abc },
      });
    }
    if (kind === 'panel') {
      const m = [r.int(4, 8), r.int(4, 8), r.int(3, 7)], k = r.int(4, 6), T = m[0] + m[1] + m[2];
      const co = pfCo(r);
      const all = pfComb(T, k), w1 = pfComb(T - m[0], k), w2 = pfComb(T - m[1], k), w3 = pfComb(T - m[2], k);
      const p12 = pfComb(T - m[0] - m[1], k), p13 = pfComb(T - m[0] - m[2], k), p23 = pfComb(T - m[1] - m[2], k);
      const ans = all - w1 - w2 - w3 + p12 + p13 + p23;
      return num({
        prompt: co + ' is forming a review committee of ' + k + ' people from ' + m[0] + ' claims adjusters, ' + m[1] + ' underwriters and ' + m[2] + ' actuarial analysts. How many different committees contain at least one person from each of the three groups?',
        answer: ans, tol: '0', unit: 'committees',
        hints: ['Count all committees, then remove those that miss at least one group (the complement), using inclusion–exclusion on the three "missing group" events.',
          'Total ' + pfM('\\binom{' + T + '}{' + k + '}') + '; missing the adjusters leaves ' + pfM('\\binom{' + (T - m[0]) + '}{' + k + '}') + ' committees; add back the committees missing two groups.'],
        why: 'There are ' + pfM('\\binom{' + T + '}{' + k + '} = ' + tnum(all, 0)) + ' committees in all. Missing the adjusters: ' + pfM('\\binom{' + (T - m[0]) + '}{' + k + '} = ' + tnum(w1, 0)) + '; missing the underwriters: ' + pfM('\\binom{' + (T - m[1]) + '}{' + k + '} = ' + tnum(w2, 0)) +
          '; missing the analysts: ' + pfM('\\binom{' + (T - m[2]) + '}{' + k + '} = ' + tnum(w3, 0)) + '. Missing two groups means all ' + k + ' people come from the third group, which can be done in ' + fmtc(p12, 0) + ' ways (all analysts), ' + fmtc(p13, 0) + ' ways (all underwriters) and ' + fmtc(p23, 0) + ' ways (all adjusters); missing all three groups is impossible. ' +
          'Inclusion–exclusion gives ' + pfM(tnum(all, 0) + ' - ' + tnum(w1 + w2 + w3, 0) + ' + ' + tnum(p12 + p13 + p23, 0) + ' = ' + tnum(ans, 0)) + ' committees.',
        meta: { kind: kind, m: m, k: k },
      });
    }
    if (kind === 'audit') {
      const N = r.int(24, 60), D = r.int(6, Math.floor(N / 2)), n = r.int(5, 9), j = r.int(1, 3);
      let p = 0;
      for (let x = j; x <= Math.min(n, D); x++) p += pfHyper(N, D, n, x);
      if (p < 0.03 || p > 0.97) again();
      const who = pfWho(r), co = pfCo(r);
      let low = 0;
      for (let x = 0; x < j; x++) low += pfHyper(N, D, n, x);
      return num({
        prompt: co + ' holds ' + N + ' claim files, of which ' + D + ' contain a coding error. ' + who + ' audits ' + n + ' files chosen at random without replacement. Find the probability that at least ' + j + ' of the audited files ' + (j === 1 ? 'contains' : 'contain') + ' a coding error, to four decimal places.',
        answer: r4(p), tol: '0.0001',
        hints: ['Every set of ' + n + ' files is equally likely, so each probability is a ratio of counts: ' + pfM('\\binom{' + D + '}{x}\\binom{' + (N - D) + '}{' + n + '-x}\\big/\\binom{' + N + '}{' + n + '}') + '.',
          j === 1 ? 'It is easier to compute the complement, no file with an error.' : 'Add the probabilities for ' + j + ' up to ' + Math.min(n, D) + ' errors, or subtract those for fewer than ' + j + ' from 1.'],
        why: 'Let ' + pfM('X') + ' be the number of audited files with an error: ' + pfM('\\Pr(X = x) = \\binom{' + D + '}{x}\\binom{' + (N - D) + '}{' + n + '-x}\\big/\\binom{' + N + '}{' + n + '}') + ', and the number of equally likely samples is ' + pfM('\\binom{' + N + '}{' + n + '} = ' + tnum(pfComb(N, n), 0)) + '. ' +
          'The complement ' + pfM('\\Pr(X < ' + j + ') = ' + f4(low)) + ', so ' + pfM('\\Pr(X \\ge ' + j + ') = 1 - ' + f4(low) + ' = ' + f4(p)) + '.',
        meta: { kind: kind, N: N, D: D, n: n, j: j },
      });
    }
    if (kind === 'claimno') {
      const L = r.int(2, 3), Dg = r.int(3, 4), co = pfCo(r);
      let perm = 1;
      for (let k = 0; k < L; k++) perm *= 26 - k;
      const ans = perm * 9 * Math.pow(10, Dg - 1);
      return num({
        prompt: 'Claim numbers at ' + co + ' consist of ' + L + ' letters followed by ' + Dg + ' digits. The ' + L + ' letters (from the 26-letter alphabet) must be different from one another, the digits may repeat, and the first digit cannot be 0. How many different claim numbers are possible?',
        answer: ans, tol: '0', unit: 'claim numbers',
        hints: ['Use the multiplication rule: count the choices for each position in turn.', 'Letters: ' + Array.from({ length: L }, function (_, k) { return 26 - k; }).join(' × ') + '. Digits: the first has 9 choices, each of the others has 10.'],
        why: 'The letters form an ordered selection without repetition: ' + Array.from({ length: L }, function (_, k) { return 26 - k; }).join(' × ') + ' = ' + fmtc(perm, 0) + '. The first digit has 9 choices and each of the other ' + (Dg - 1) + ' digits has 10, giving ' + fmtc(9 * Math.pow(10, Dg - 1), 0) +
          ' digit strings. By the multiplication rule there are ' + pfM(tnum(perm, 0) + '\\times' + tnum(9 * Math.pow(10, Dg - 1), 0) + ' = ' + tnum(ans, 0)) + ' claim numbers.',
        meta: { kind: kind, L: L, D: Dg },
      });
    }
    // mc: exactly one of two events
    const a = r.int(30, 60) / 100, b = r.int(30, 60) / 100;
    const lo = Math.max(0.05, a + b - 0.95), hi = Math.min(a, b) - 0.05;
    if (hi <= lo + 0.02) again();
    const c = r.int(Math.ceil(lo * 100), Math.floor(hi * 100)) / 100;
    const vals = [a + b - 2 * c, a + b - c, 1 - (a + b - c), a + b - 2 * a * b, a + b];
    if (a + b > 0.98 || !spread(vals)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    const co = pfCo(r);
    return mc(r, {
      prompt: 'At ' + co + ', ' + pfM('\\Pr(A) = ' + fx(a, 2)) + ', ' + pfM('\\Pr(B) = ' + fx(b, 2)) + ' and ' + pfM('\\Pr(A\\cap B) = ' + fx(c, 2)) + ' for two events ' + pfM('A') + ' and ' + pfM('B') + '. What is the probability that exactly one of the two events occurs?',
      right: right, wrong: wrong,
      hints: ['"Exactly one" means ' + pfM('A') + ' without ' + pfM('B') + ', or ' + pfM('B') + ' without ' + pfM('A') + '.', pfM('\\Pr(A\\cap B^c) = \\Pr(A) - \\Pr(A\\cap B)') + '.'],
      why: pfM('\\Pr(A\\cap B^c) = ' + fx(a, 2) + ' - ' + fx(c, 2) + '') + ' and ' + pfM('\\Pr(A^c\\cap B) = ' + fx(b, 2) + ' - ' + fx(c, 2)) + ', so exactly one event occurs with probability ' + pfM('\\Pr(A)+\\Pr(B)-2\\Pr(A\\cap B) = ' + right) + '. ' +
        wrong[0] + ' is ' + pfM('\\Pr(A\\cup B)') + ', which also counts the case where both occur. ' + wrong[1] + ' is the probability of neither event. ' + wrong[2] + ' wrongly assumes independence, ' + pfM('\\Pr(A\\cap B) = \\Pr(A)\\Pr(B)') +
        ', which the problem does not state. ' + wrong[3] + ' is ' + pfM('\\Pr(A)+\\Pr(B)') + ' with the overlap never removed.',
      meta: { kind: kind, a: a, b: b, c: c },
    });
  };

  // ---------- C5-02 Conditional probability, independence, Bayes ----------
  G['C5-02'] = function (r) {
    const kind = r.pick(['bayes3', 'update', 'test', 'indep', 'table', 'conditional-mc', 'conditional-mc']);
    const classes = ['low-risk', 'moderate-risk', 'high-risk'];
    if (kind === 'bayes3' || kind === 'update' || kind === 'table') {
      const sh = pfSplit(r, 100, 3, 15);
      const pc = [r.int(2, 6) / 100, r.int(8, 16) / 100, r.int(20, 40) / 100];
      const co = pfCo(r);
      const joint = sh.map(function (s, k) { return s / 100 * pc[k]; });
      const tot = sum(joint);
      if (kind === 'bayes3') {
        const idx = r.int(0, 2);
        const ans = joint[idx] / tot;
        if (ans < 0.03 || ans > 0.97) again();
        return num({
          prompt: co + ' classifies its drivers as low-risk (' + sh[0] + '% of policyholders), moderate-risk (' + sh[1] + '%) and high-risk (' + sh[2] + '%). The probability of at least one claim in a year is ' + fx(pc[0], 2) + ' for a low-risk driver, ' + fx(pc[1], 2) + ' for a moderate-risk driver and ' + fx(pc[2], 2) +
            ' for a high-risk driver. A policyholder chosen at random made at least one claim this year. Find the probability that the policyholder is ' + classes[idx] + ', to four decimal places.',
          answer: r4(ans), tol: '0.0001',
          hints: ['Use the law of total probability to find the probability of a claim, then Bayes\' theorem.', pfM('\\Pr(\\text{class}\\mid\\text{claim}) = \\Pr(\\text{claim}\\mid\\text{class})\\Pr(\\text{class})\\big/\\Pr(\\text{claim})') + '.'],
          why: 'Joint probabilities: ' + sh.map(function (s, k) { return pfM('\\Pr(\\text{' + classes[k] + '}\\cap\\text{claim}) = ' + fx(s / 100, 2) + '\\times' + fx(pc[k], 2) + ' = ' + f4(joint[k])); }).join('; ') + '. Total probability of a claim: ' + pfM(f4(joint[0]) + ' + ' + f4(joint[1]) + ' + ' + f4(joint[2]) + ' = ' + f4(tot)) +
            '. By Bayes\' theorem the probability of ' + classes[idx] + ' given a claim is ' + pfM(f4(joint[idx]) + '/' + f4(tot) + ' = ' + f4(ans)) + '.',
          meta: { kind: kind, shares: sh, pc: pc, idx: idx },
        });
      }
      if (kind === 'update') {
        // no claim in year 1, probability of a claim in year 2 (claims independent given the class)
        const num2 = sh.reduce(function (a, s, k) { return a + s / 100 * (1 - pc[k]) * pc[k]; }, 0);
        const den = sh.reduce(function (a, s, k) { return a + s / 100 * (1 - pc[k]); }, 0);
        const ans = num2 / den;
        return num({
          prompt: co + ' classifies its drivers as low-risk (' + sh[0] + '% of policyholders), moderate-risk (' + sh[1] + '%) and high-risk (' + sh[2] + '%). In any year a driver makes at least one claim with probability ' + fx(pc[0], 2) + ' (low-risk), ' + fx(pc[1], 2) + ' (moderate-risk) or ' + fx(pc[2], 2) +
            ' (high-risk), and, given the class, years are independent. A policyholder chosen at random made no claim in year 1. Find the probability that this policyholder makes at least one claim in year 2, to four decimal places.',
          answer: r4(ans), tol: '0.0001',
          hints: ['Find the class probabilities given no claim in year 1 (Bayes), then average the year-2 claim probabilities over them.', 'Let ' + pfM('N_1') + ' be "no claim in year 1" and ' + pfM('C_2') + ' be "a claim in year 2". Then ' + pfM('\\Pr(C_2\\mid N_1) = \\Pr(N_1\\cap C_2)/\\Pr(N_1)') + ', with both parts from the law of total probability.'],
          why: 'Let ' + pfM('N_1') + ' be "no claim in year 1", ' + pfM('C_2') + ' be "a claim in year 2", ' + pfM('\\pi_k') + ' the share of class ' + pfM('k') + ' and ' + pfM('p_k') + ' its claim probability. Then ' + pfM('\\Pr(N_1) = \\sum_k \\pi_k(1-p_k) = ' + f4(den)) + ' and ' + pfM('\\Pr(N_1\\cap C_2) = \\sum_k \\pi_k(1-p_k)p_k = ' + f4(num2)) + ' (independence within a class). So ' + pfM('\\Pr(C_2\\mid N_1) = ' + f4(num2) + '/' + f4(den) + ' = ' + f4(ans)) + '. This is less than the unconditional claim probability ' + pfM(f4(tot)) + ', because a year without a claim shifts weight toward the safer classes.',
          meta: { kind: kind, shares: sh, pc: pc },
        });
      }
      // table
      const rows = sh.map(function (s, k) {
        return [classes[k], fx(s / 100, 2), fx(pc[k], 2), { v: r4(joint[k]), tol: 0.0001 }, { v: r4(joint[k] / tot), tol: 0.0001 }];
      });
      rows.push(['All classes', '1.00', 'not needed', { v: r4(tot), tol: 0.0001 }, '1.0000']);
      return tb({
        prompt: co + ' studies annual claims by driver class. In each row, ' + pfM('\\Pr(\\text{class}\\cap\\text{claim})') + ' is the share times the claim probability, and ' + pfM('\\Pr(\\text{class}\\mid\\text{claim})') + ' is that joint probability divided by the total in the last row. Fill in the blanks to four decimal places, working from the given shares and probabilities without rounding in between.',
        header: ['Class', 'Share of drivers', 'Pr(claim | class)', 'Pr(class and claim)', 'Pr(class | claim)'],
        rows: rows,
        hints: ['Multiply the share by the claim probability in each row, then add the three products for the last row.', 'Divide each joint probability by the total probability of a claim.'],
        why: 'Joint probabilities: ' + sh.map(function (s, k) { return fx(s / 100, 2) + ' × ' + fx(pc[k], 2) + ' = ' + f4(joint[k]); }).join('; ') + '. Their sum is ' + f4(tot) + ', the probability of a claim. Dividing: ' + joint.map(function (j, k) { return f4(j) + '/' + f4(tot) + ' = ' + f4(j / tot); }).join('; ') + '.',
        meta: { kind: kind, shares: sh, pc: pc },
      });
    }
    if (kind === 'test') {
      const a = r.int(2, 12) / 100, se = r.int(70, 95) / 100, fp = r.int(3, 15) / 100;
      const ask = r.pick(['not-flagged', 'flagged']);
      const co = pfCo(r);
      const fl = a * se + (1 - a) * fp;
      const ans = ask === 'flagged' ? a * se / fl : a * (1 - se) / (1 - fl);
      return num({
        prompt: co + ' screens claims for fraud. ' + pct(a, 0) + ' of claims are fraudulent. The screen flags ' + pct(se, 0) + ' of fraudulent claims and ' + pct(fp, 0) + ' of genuine claims. A claim is chosen at random and ' + (ask === 'flagged' ? 'is flagged' : 'is not flagged') + '. Find the probability that the claim is fraudulent, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Let ' + pfM('F') + ' be "fraudulent" and ' + pfM('S') + ' be "flagged". Find ' + pfM('\\Pr(S)') + ' by the law of total probability' + (ask === 'flagged' ? '.' : ', then use its complement.'),
          'Bayes: ' + (ask === 'flagged' ? pfM('\\Pr(F\\mid S) = \\Pr(S\\mid F)\\Pr(F)/\\Pr(S)') : pfM('\\Pr(F\\mid S^c) = \\Pr(S^c\\mid F)\\Pr(F)/\\Pr(S^c)')) + '.'],
        why: pfM('\\Pr(S) = ' + fx(se, 2) + '(' + fx(a, 2) + ') + ' + fx(fp, 2) + '(' + fx(1 - a, 2) + ') = ' + f4(fl)) + '. ' + (ask === 'flagged'
          ? pfM('\\Pr(F\\mid S) = ' + f4(a * se) + '/' + f4(fl) + ' = ' + f4(ans)) + '.'
          : pfM('\\Pr(S^c) = 1 - ' + f4(fl) + ' = ' + f4(1 - fl)) + ', so ' + pfM('\\Pr(F\\mid S^c) = ' + fx(1 - se, 2) + '(' + fx(a, 2) + ')/' + f4(1 - fl) + ' = ' + f4(ans)) + '.'),
        meta: { kind: kind, a: a, se: se, fp: fp, ask: ask },
      });
    }
    if (kind === 'indep') {
      const a = r.int(20, 60) / 100, u = r.int(Math.round(a * 100) + 15, 92) / 100;
      const b = (u - a) / (1 - a);
      if (b < 0.05 || b > 0.9) again();
      const ask = r.pick(['A-not-B', 'both']);
      const ans = ask === 'both' ? a * b : a * (1 - b);
      const co = pfCo(r);
      return num({
        prompt: 'At ' + co + ', two independent systems ' + pfM('A') + ' and ' + pfM('B') + ' guard a data center. The event ' + pfM('A') + ' is that system A fails during a year and ' + pfM('B') + ' that system B fails. ' + pfM('\\Pr(A) = ' + fx(a, 2)) + ' and the probability that at least one fails is ' + pfM('\\Pr(A\\cup B) = ' + fx(u, 2)) +
          '. Find the probability that ' + (ask === 'both' ? 'both systems fail' : 'system A fails and system B does not') + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Independence gives ' + pfM('\\Pr(A\\cup B) = \\Pr(A)+\\Pr(B)-\\Pr(A)\\Pr(B)') + '; solve it for ' + pfM('\\Pr(B)') + '.', ask === 'both' ? 'Then multiply, since independent.' : 'The events ' + pfM('A') + ' and ' + pfM('B^c') + ' are also independent.'],
        why: pfM(fx(u, 2) + ' = ' + fx(a, 2) + ' + \\Pr(B)(1 - ' + fx(a, 2) + ')') + ' gives ' + pfM('\\Pr(B) = (' + fx(u, 2) + ' - ' + fx(a, 2) + ')/' + fx(1 - a, 2) + ' = ' + f4(b)) + '. ' + (ask === 'both'
          ? pfM('\\Pr(A\\cap B) = ' + fx(a, 2) + '\\times' + f4(b) + ' = ' + f4(ans)) + '.' : pfM('\\Pr(A\\cap B^c) = ' + fx(a, 2) + '(1 - ' + f4(b) + ') = ' + f4(ans)) + '.'),
        meta: { kind: kind, a: a, u: u, ask: ask },
      });
    }
    // mc: P(A|B) and its look-alikes
    const a = r.int(30, 60) / 100, b = r.int(30, 60) / 100;
    const lo = Math.max(0.05, a + b - 0.95), hi = Math.min(a, b) - 0.05;
    if (hi <= lo + 0.02) again();
    const c = r.int(Math.ceil(lo * 100), Math.floor(hi * 100)) / 100;
    const vals = [c / b, c / a, c / (a + b - c), (a - c) / (1 - b), c];
    if (!spread(vals)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    return mc(r, {
      prompt: 'For two events ' + pfM('A') + ' and ' + pfM('B') + ' in a homeowners portfolio, ' + pfM('\\Pr(A) = ' + fx(a, 2)) + ', ' + pfM('\\Pr(B) = ' + fx(b, 2)) + ' and ' + pfM('\\Pr(A\\cap B) = ' + fx(c, 2)) + '. What is ' + pfM('\\Pr(A\\mid B)') + '?',
      right: right, wrong: wrong,
      hints: ['The conditioning event ' + pfM('B') + ' becomes the new sample space, so it belongs in the denominator.'],
      why: pfM('\\Pr(A\\mid B) = \\Pr(A\\cap B)/\\Pr(B) = ' + fx(c, 2) + '/' + fx(b, 2) + ' = ' + right) + '. ' + wrong[0] + ' is ' + pfM('\\Pr(B\\mid A)') + ', with the roles of the events swapped. ' + wrong[1] + ' divides by ' + pfM('\\Pr(A\\cup B)') + ' instead of ' + pfM('\\Pr(B)') + '. ' + wrong[2] + ' is ' + pfM('\\Pr(A\\mid B^c)') +
        ', the wrong conditioning event. ' + wrong[3] + ' is the joint probability ' + pfM('\\Pr(A\\cap B)') + ', never divided by anything.',
      meta: { kind: kind, a: a, b: b, c: c },
    });
  };

  // ---------- C5-03 Discrete random variables ----------
  G['C5-03'] = function (r) {
    const kind = r.pick(['pmf-var', 'capped-payout', 'cdf-recover', 'linear-mc', 'linear-mc']);
    if (kind === 'pmf-var') {
      const K = r.int(4, 6), c = pfSplit(r, 100, K, 4), u = r.int(0, K - 1);
      const xs = []; for (let k = 0; k < K; k++) xs.push(k);
      const e = sum(xs.map(function (x, k) { return x * c[k] / 100; })), e2 = sum(xs.map(function (x, k) { return x * x * c[k] / 100; }));
      const ask = r.pick(['var', 'sd']);
      const v = e2 - e * e, ans = ask === 'var' ? v : Math.sqrt(v);
      const d = pfDec(ans);
      const given = xs.map(function (x, k) { return k === u ? pfM('\\Pr(X=' + x + ') = k') : pfM('\\Pr(X=' + x + ') = ' + fx(c[k] / 100, 2)); });
      return num({
        prompt: 'The number of claims ' + pfM('X') + ' on a small-business policy in a year has ' + given.join(', ') + ', and no other values. Find the ' + (ask === 'var' ? 'variance' : 'standard deviation') + ' of ' + pfM('X') + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['The probabilities sum to 1, which gives ' + pfM('k') + '.', pfM('\\operatorname{Var}(X) = E[X^2] - (E[X])^2') + (ask === 'sd' ? ', and the standard deviation is its square root.' : '.')],
        why: pfM('k = ' + fx(c[u] / 100, 2)) + ' because the probabilities must sum to 1. Then ' + pfM('E[X] = ' + fx(e, 4)) + ' and ' + pfM('E[X^2] = ' + fx(e2, 4)) + ', so ' + pfM('\\operatorname{Var}(X) = ' + fx(e2, 4) + ' - ' + fx(e, 4) + '^2 = ' + fx(v, 4)) + (ask === 'sd' ? ', and the standard deviation is ' + pfM('\\sqrt{' + fx(v, 4) + '} = ' + fx(ans, 4)) + '.' : '.'),
        meta: { kind: kind, p: c.map(function (x) { return x / 100; }), ask: ask },
      });
    }
    if (kind === 'capped-payout') {
      const K = r.int(5, 7), c = pfSplit(r, 100, K, 3), cap = r.int(2, K - 2), unit = r.pick([150, 200, 250, 400, 500]);
      const e = sum(c.map(function (p, x) { return unit * Math.min(x, cap) * p / 100; }));
      const co = pfCo(r);
      const pm = c.map(function (p, x) { return pfM('\\Pr(N=' + x + ') = ' + fx(p / 100, 2)); });
      return num({
        prompt: co + ' pays a medical-expense benefit of ' + usd(unit, 0) + ' for each doctor visit in a year, up to a maximum of ' + cap + ' visits. The number of visits ' + pfM('N') + ' has ' + pm.join(', ') + '. Find the expected benefit paid per policy per year, to the nearest cent.',
        answer: r2(e), tol: '0.01', unit: 'dollars',
        hints: ['The benefit is ' + usd(unit, 0) + ' × ' + pfM('\\min(N, ' + cap + ')') + '. Visits beyond ' + cap + ' still pay only for ' + cap + '.', pfM('E[\\min(N,' + cap + ')] = \\sum_x \\min(x,' + cap + ')\\Pr(N=x)') + '.'],
        why: pfM('E[\\min(N,' + cap + ')] = ' + c.map(function (p, x) { return Math.min(x, cap) + '(' + fx(p / 100, 2) + ')'; }).join(' + ') + ' = ' + fx(e / unit, 4)) + '. The expected benefit is ' + usd(unit, 0) + ' × ' + fx(e / unit, 4) + ' = ' + usd(e) + '.',
        meta: { kind: kind, p: c.map(function (x) { return x / 100; }), cap: cap, unit: unit },
      });
    }
    if (kind === 'cdf-recover') {
      const K = r.int(4, 5), c = pfSplit(r, 100, K, 4);
      const F = []; let acc = 0;
      c.forEach(function (p) { acc += p; F.push(acc); });
      const e = sum(c.map(function (p, x) { return (x + 1) * p / 100; })), e2 = sum(c.map(function (p, x) { return (x + 1) * (x + 1) * p / 100; }));
      const v = e2 - e * e, d = pfDec(v);
      const fs = F.map(function (f, k) { return pfM('F(' + (k + 1) + ') = ' + fx(f / 100, 2)); });
      return num({
        prompt: 'The number of days ' + pfM('X') + ' to settle a small claim takes the values 1, 2, ..., ' + K + ' days only. Its distribution function is ' + fs.join(', ') + ' (so ' + pfM('F(x) = 0') + ' for ' + pfM('x<1') + ', and ' + pfM('F(x)=F(k)') + ' for ' + pfM('k\\le x<k+1') + '). Find ' + pfM('\\operatorname{Var}(X)') + ', to ' + d.w + '.',
        answer: roundTo(v, d.d), tol: d.tol,
        hints: ['Recover the probability function from the jumps: ' + pfM('\\Pr(X=k) = F(k) - F(k-1)') + '.', pfM('\\operatorname{Var}(X)=E[X^2]-(E[X])^2') + '.'],
        why: 'The jumps give ' + c.map(function (p, x) { return pfM('\\Pr(X=' + (x + 1) + ') = ' + fx(p / 100, 2)); }).join(', ') + '. Then ' + pfM('E[X] = ' + fx(e, 4)) + ', ' + pfM('E[X^2] = ' + fx(e2, 4)) + ' and ' + pfM('\\operatorname{Var}(X) = ' + fx(e2, 4) + ' - ' + fx(e, 4) + '^2 = ' + fx(v, 4)) + '.',
        meta: { kind: kind, F: F.map(function (x) { return x / 100; }) },
      });
    }
    // mc: variance of a linear function
    const mu = r.int(2, 6), s2 = r.int(4, 25), a = r.int(2, 9), b = r.int(5, 60);
    const vals = [a * a * s2, a * s2, a * a * s2 + b, a * Math.sqrt(s2), a * a * (s2 + mu * mu)];
    if (!spread(vals)) again();
    const right = fmtc(vals[0], 2), wrong = vals.slice(1).map(function (x) { return fmtc(x, 2); });
    return mc(r, {
      prompt: 'The number of claims ' + pfM('X') + ' on a policy has mean ' + mu + ' and variance ' + s2 + '. The policy\'s annual cost to the insurer is ' + pfM('Y = ' + a + 'X + ' + b) + ' (in hundreds of dollars). What is ' + pfM('\\operatorname{Var}(Y)') + '?',
      right: right, wrong: wrong,
      hints: ['A constant added to a random variable does not change its spread, and a constant multiplier is squared in the variance.'],
      why: pfM('\\operatorname{Var}(aX+b) = a^2\\operatorname{Var}(X) = ' + a + '^2(' + s2 + ') = ' + right) + '. ' + wrong[0] + ' forgets to square the multiplier. ' + wrong[1] + ' adds the constant ' + b + ', which shifts the mean but not the variance. ' + wrong[2] + ' is the standard deviation ' + pfM(a + '\\sigma_X') + ', not the variance. ' + wrong[3] + ' is the second moment ' + pfM('E[(aX)^2]') + ', which includes the squared mean.',
      meta: { kind: kind, mu: mu, s2: s2, a: a, b: b },
    });
  };

  // ---------- C5-04 Discrete distributions ----------
  G['C5-04'] = function (r) {
    const kind = r.pick(['binomial', 'poisson', 'negbin', 'pois-table', 'geom-mc', 'geom-mc']);
    if (kind === 'binomial') {
      const n = r.int(12, 30), p = r.int(5, 40) / 100, lo = r.int(1, 3), hi = lo + r.int(2, 4);
      let ans = 0;
      for (let k = lo; k <= hi; k++) ans += pfBinPmf(n, k, p);
      if (ans < 0.03 || ans > 0.97) again();
      const co = pfCo(r);
      return num({
        prompt: co + ' insures ' + n + ' independent small businesses, each of which makes a claim in a year with probability ' + fx(p, 2) + '. Find the probability that between ' + lo + ' and ' + hi + ' of the businesses (inclusive) make a claim, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The number of claimants ' + pfM('X') + ' is binomial with ' + pfM('n = ' + n) + ' and ' + pfM('p = ' + fx(p, 2)) + '.', pfM('\\Pr(X=k) = \\binom{' + n + '}{k}p^k(1-p)^{' + n + '-k}') + '; add the probabilities for ' + lo + ' to ' + hi + '.'],
        why: 'With ' + pfM('X\\sim\\text{Binomial}(' + n + ', ' + fx(p, 2) + ')') + ', ' + Array.from({ length: hi - lo + 1 }, function (_, j) { return pfM('\\Pr(X=' + (lo + j) + ') = ' + f4(pfBinPmf(n, lo + j, p))); }).join(', ') + '. The sum is ' + f4(ans) + '.',
        meta: { kind: kind, n: n, p: p, lo: lo, hi: hi },
      });
    }
    if (kind === 'poisson') {
      const rate = r.int(3, 20) / 10, days = r.pick([7, 14, 30]), k = r.int(2, 5);
      const L = rate * days / 7;
      const ask = r.pick(['atleast', 'given']);
      let ans;
      if (ask === 'atleast') ans = 1 - pfPoisCdf(L, k - 1);
      else ans = pfPoisPmf(L, k) / (1 - Math.exp(-L));
      if (ans < 0.03 || ans > 0.97 || L > 14) again();
      return num({
        prompt: 'Claims reported to a regional office arrive as a Poisson process at an average of ' + rate + ' per week. ' + (ask === 'atleast'
          ? 'Find the probability that at least ' + k + ' claims arrive in ' + days + ' days'
          : 'Given that at least one claim arrives in ' + days + ' days, find the probability that exactly ' + k + ' claims arrive') + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Scale the rate to the period: the number of claims ' + pfM('N') + ' is Poisson with mean ' + pfM('\\lambda = ' + rate + '\\times' + days + '/7 = ' + fx(L, 4)) + '.', ask === 'atleast' ? 'Use the complement: ' + pfM('\\Pr(N\\ge ' + k + ') = 1-\\Pr(N\\le ' + (k - 1) + ')') + '.' : 'Conditioning on ' + pfM('N\\ge1') + ' divides by ' + pfM('1-e^{-\\lambda}') + '.'],
        why: 'The mean count is ' + pfM('\\lambda = ' + fx(L, 4)) + '. ' + (ask === 'atleast'
          ? pfM('\\Pr(N\\le ' + (k - 1) + ') = ' + f4(pfPoisCdf(L, k - 1))) + ', so ' + pfM('\\Pr(N\\ge ' + k + ') = 1 - ' + f4(pfPoisCdf(L, k - 1)) + ' = ' + f4(ans)) + '.'
          : pfM('\\Pr(N=' + k + ') = e^{-\\lambda}\\lambda^{' + k + '}/' + k + '! = ' + f4(pfPoisPmf(L, k))) + ' and ' + pfM('\\Pr(N\\ge1) = 1-e^{-\\lambda} = ' + f4(1 - Math.exp(-L))) + ', so the answer is ' + pfM(f4(pfPoisPmf(L, k)) + '/' + f4(1 - Math.exp(-L)) + ' = ' + f4(ans)) + '.'),
        meta: { kind: kind, rate: rate, days: days, k: k, ask: ask },
      });
    }
    if (kind === 'negbin') {
      const p = r.int(20, 50) / 100, R = r.int(2, 4), n = R + r.int(2, 6);
      const ans = pfComb(n - 1, R - 1) * Math.pow(p, R) * Math.pow(1 - p, n - R);
      const who = pfWho(r);
      return num({
        prompt: who + ' phones prospective customers, and each call independently ends in a policy sale with probability ' + fx(p, 2) + '. Find the probability that the ' + pfOrd(R) + ' sale occurs on exactly the ' + pfOrd(n) + ' call, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The ' + pfOrd(R) + ' sale lands on call ' + n + ' when call ' + n + ' is a sale and exactly ' + (R - 1) + ' of the first ' + (n - 1) + ' calls ' + (R === 2 ? 'is a sale' : 'are sales') + '.', pfM('\\binom{' + (n - 1) + '}{' + (R - 1) + '}p^{' + R + '}(1-p)^{' + (n - R) + '}') + '.'],
        why: 'Choose which of the first ' + (n - 1) + ' calls ' + (R === 2 ? 'is the 1 earlier sale' : 'are the ' + (R - 1) + ' earlier sales') + ': ' + pfM('\\binom{' + (n - 1) + '}{' + (R - 1) + '} = ' + pfComb(n - 1, R - 1)) + '. Then ' + pfM(pfComb(n - 1, R - 1) + '\\times' + fx(p, 2) + '^{' + R + '}\\times' + fx(1 - p, 2) + '^{' + (n - R) + '} = ' + f4(ans)) + '.',
        meta: { kind: kind, p: p, R: R, n: n },
      });
    }
    if (kind === 'pois-table') {
      const L = r.int(15, 45) / 10;
      const pm = [], head = [];
      let acc = 0;
      for (let k = 0; k <= 5; k++) { const v = pfPoisPmf(L, k); pm.push(v); acc += v; }
      const rows = pm.map(function (v, k) { return [String(k), { v: r4(v), tol: 0.0001 }]; });
      rows.push(['6 or more', { v: r4(1 - acc), tol: 0.0001 }]);
      return tb({
        prompt: 'The number of claims ' + pfM('N') + ' on a fleet policy in a year is Poisson with mean ' + pfM('\\lambda = ' + L) + '. Complete the probability table, giving each probability to four decimal places (compute each from the formula; do not round in between).',
        header: ['Claims k', 'Pr(N = k)'], rows: rows,
        hints: ['Use ' + pfM('\\Pr(N=k) = e^{-\\lambda}\\lambda^k/k!') + ', or the recursion ' + pfM('\\Pr(N=k) = \\Pr(N=k-1)\\lambda/k') + ' starting from ' + pfM('e^{-\\lambda}') + '.', 'The last row is the complement of the other six.'],
        why: pfM('\\Pr(N=0) = e^{-' + L + '} = ' + f4(pm[0])) + ', then each probability is the one before it times ' + pfM('\\lambda/k') + ': ' + pm.slice(1).map(function (v, k) { return pfM('\\Pr(N=' + (k + 1) + ') = ' + f4(v)); }).join(', ') + '. The six probabilities sum to ' + f4(acc) + ', so six or more claims has probability ' + f4(1 - acc) + '.',
        meta: { kind: kind, lam: L },
      });
    }
    // mc: geometric
    const p = r.int(10, 40) / 100, k = r.int(3, 6);
    const q = 1 - p;
    const vals = [Math.pow(q, k - 1) * p, Math.pow(q, k) * p, k * p * Math.pow(q, k - 1), 1 - Math.pow(q, k), Math.pow(q, k - 1)];
    if (!spread(vals)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    return mc(r, {
      prompt: 'Each inspected policy independently has a coverage error with probability ' + fx(p, 2) + '. An auditor inspects policies one at a time until the first error is found. What is the probability that the first error is found on the ' + pfOrd(k) + ' policy inspected?',
      right: right, wrong: wrong,
      hints: ['The first error on the ' + pfOrd(k) + ' inspection means ' + (k - 1) + ' clean policies followed by an error.'],
      why: 'The number of inspections to the first error is geometric: ' + pfM('\\Pr(X=' + k + ') = (1-p)^{' + (k - 1) + '}p = ' + fx(q, 2) + '^{' + (k - 1) + '}(' + fx(p, 2) + ') = ' + right) + '. ' + wrong[0] + ' uses ' + k + ' clean policies before the error, one too many. ' + wrong[1] + ' is the binomial probability of exactly one error in ' + k + ' policies, which allows the error in any position. ' + wrong[2] + ' is ' + pfM('\\Pr(X\\le ' + k + ')') + ', the chance of finding an error by the ' + pfOrd(k) + ' policy. ' + wrong[3] + ' is the chance that the first ' + (k - 1) + ' policies are clean, with no error required on the ' + pfOrd(k) + '.',
      meta: { kind: kind, p: p, k: k },
    });
  };

  // ---------- C5-05 Continuous random variables ----------
  G['C5-05'] = function (r) {
    const kind = r.pick(['poly-density', 'pareto-pct', 'pareto-cond', 'piecewise-mean', 'survival-mc', 'survival-mc']);
    if (kind === 'poly-density') {
      const p = r.int(1, 3), m = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const c = (p + 1) * (p + 2) / Math.pow(m, p + 2);
      const mean = m * (p + 1) / (p + 3), ex2 = m * m * (p + 1) * (p + 2) / ((p + 3) * (p + 4)), sdv = Math.sqrt(ex2 - mean * mean);
      const ask = r.pick(['mean', 'sd', 'prob']);
      const a = r.int(1, m - 1) * 1;
      const cdf = function (x) { return c * (m * Math.pow(x, p + 1) / (p + 1) - Math.pow(x, p + 2) / (p + 2)); };
      const ans = ask === 'mean' ? mean : ask === 'sd' ? sdv : 1 - cdf(a);
      const d = ask === 'prob' ? { d: 4, tol: '0.0001', w: 'four decimal places' } : pfDec(ans);
      if (ask === 'prob' && (ans < 0.03 || ans > 0.97)) again();
      return num({
        prompt: 'The size ' + pfM('X') + ' of a loss (in thousands of dollars) has density ' + pfM('f(x) = c\\,x' + pfExp(p) + '(' + m + ' - x)') + ' for ' + pfM('0<x<' + m) + ' and 0 elsewhere. Find ' +
          (ask === 'mean' ? 'the expected loss ' + pfM('E[X]') + ' (in thousands of dollars)' : ask === 'sd' ? 'the standard deviation of ' + pfM('X') + ' (in thousands of dollars)' : pfM('\\Pr(X>' + a + ')')) + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['First find ' + pfM('c') + ' from ' + pfM('\\int_0^{' + m + '}f(x)\\,dx = 1') + '.', ask === 'prob' ? 'Integrate the density from ' + pfM(a) + ' to ' + pfM(m) + ', or subtract ' + pfM('F(' + a + ')') + ' from 1.' : 'Integrate ' + pfM('x f(x)') + (ask === 'sd' ? ' and ' + pfM('x^2f(x)') : '') + ' over ' + pfM('(0,' + m + ')') + '.'],
        why: pfM('\\int_0^{' + m + '}x' + pfExp(p) + '(' + m + '-x)\\,dx = ' + m + '^{' + (p + 2) + '}/' + ((p + 1) * (p + 2))) + ', so ' + pfM('c = ' + ((p + 1) * (p + 2)) + '/' + m + '^{' + (p + 2) + '} = ' + fx(c, 6)) + '. ' + (ask === 'prob'
          ? pfM('F(x) = c[' + m + 'x^{' + (p + 1) + '}/' + (p + 1) + ' - x^{' + (p + 2) + '}/' + (p + 2) + ']') + ', so ' + pfM('F(' + a + ') = ' + f4(cdf(a))) + ' and ' + pfM('\\Pr(X>' + a + ') = 1 - ' + f4(cdf(a)) + ' = ' + f4(ans)) + '.'
          : pfM('E[X] = c\\int_0^{' + m + '}x^{' + (p + 1) + '}(' + m + '-x)\\,dx = ' + fx(mean, 4)) + (ask === 'sd' ? ' and ' + pfM('E[X^2] = ' + fx(ex2, 4)) + ', so ' + pfM('\\sigma = \\sqrt{' + fx(ex2, 4) + '-' + fx(mean, 4) + '^2} = ' + fx(sdv, 4)) + '.' : '.')),
        meta: { kind: kind, p: p, m: m, ask: ask, a: a },
      });
    }
    if (kind === 'pareto-pct' || kind === 'pareto-cond') {
      const al = r.pick([2, 3, 4]), th = r.pick([1000, 1500, 2000, 2500, 3000, 5000]);
      const co = pfCo(r);
      if (kind === 'pareto-pct') {
        const p = r.pick([0.5, 0.75, 0.9, 0.95]);
        const f = Math.pow(1 - p, -1 / al), x = th * (f - 1), alt = th * (roundTo(f, 4) - 1);
        return num({
          prompt: 'Loss amounts ' + pfM('X') + ' at ' + co + ' have distribution function ' + pfM('F(x) = 1 - \\left(\\dfrac{' + tnum(th, 0) + '}{x + ' + tnum(th, 0) + '}\\right)^{' + al + '}') + ' for ' + pfM('x>0') + '. Find the ' + pfOrd(Math.round(p * 100)) + ' percentile of the loss distribution, to the nearest cent.',
          answer: r2(x), tol: pfTolM(x, alt), unit: 'dollars',
          hints: ['The ' + pfOrd(Math.round(p * 100)) + ' percentile is the ' + pfM('x') + ' with ' + pfM('F(x) = ' + p) + '.', 'Solve ' + pfM('\\left(\\dfrac{' + tnum(th, 0) + '}{x+' + tnum(th, 0) + '}\\right)^{' + al + '} = ' + fx(1 - p, 2)) + ' for ' + pfM('x') + '.'],
          why: pfM('\\left(\\dfrac{' + tnum(th, 0) + '}{x+' + tnum(th, 0) + '}\\right)^{' + al + '} = ' + fx(1 - p, 2)) + ' gives ' + pfM('\\dfrac{x+' + tnum(th, 0) + '}{' + tnum(th, 0) + '} = ' + fx(1 - p, 2) + '^{-1/' + al + '} = ' + fx(f, 6)) + ', so ' + pfM('x = ' + tnum(th, 0) + '(' + fx(f, 6) + ' - 1) = ' + tnum(x, 2)) + '.',
          meta: { kind: kind, al: al, th: th, p: p },
        });
      }
      const a = r.pick([500, 1000, 2000, 3000]), b = a + r.pick([1000, 2000, 3000, 5000]);
      const ans = Math.pow((a + th) / (b + th), al);
      return num({
        prompt: 'Loss amounts ' + pfM('X') + ' at ' + co + ' have distribution function ' + pfM('F(x) = 1 - \\left(\\dfrac{' + tnum(th, 0) + '}{x + ' + tnum(th, 0) + '}\\right)^{' + al + '}') + ' for ' + pfM('x>0') + '. Given that a loss exceeds ' + usd(a, 0) + ', find the probability that it exceeds ' + usd(b, 0) + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Use ' + pfM('\\Pr(X>b\\mid X>a) = S(b)/S(a)') + ' for ' + pfM('b>a') + ', where ' + pfM('S = 1-F') + '.', pfM('S(x) = \\left(\\dfrac{' + tnum(th, 0) + '}{x+' + tnum(th, 0) + '}\\right)^{' + al + '}') + '.'],
        why: pfM('S(' + tnum(a, 0) + ') = (' + tnum(th, 0) + '/' + tnum(a + th, 0) + ')^{' + al + '}') + ' and ' + pfM('S(' + tnum(b, 0) + ') = (' + tnum(th, 0) + '/' + tnum(b + th, 0) + ')^{' + al + '}') + '. The ratio is ' + pfM('\\left(\\dfrac{' + tnum(a + th, 0) + '}{' + tnum(b + th, 0) + '}\\right)^{' + al + '} = ' + f4(ans)) + '.',
        meta: { kind: kind, al: al, th: th, a: a, b: b },
      });
    }
    if (kind === 'piecewise-mean') {
      const a = r.int(2, 5), b = a + r.int(2, 7), ratio = r.pick([2, 3, 0.5, 1.5]);
      const k = 1 / (a + ratio * (b - a));
      const mean = k * (a * a / 2 + ratio * (b * b - a * a) / 2);
      const d = pfDec(mean);
      return num({
        prompt: 'The time ' + pfM('T') + ' (in days) to process a claim has a density that equals a constant ' + pfM('k') + ' for ' + pfM('0<t<' + a) + ' and ' + pfM(pfTrim(ratio) + 'k') + ' for ' + pfM(a + '<t<' + b) + ', and is 0 elsewhere. Find the expected processing time ' + pfM('E[T]') + ', to ' + d.w + '.',
        answer: roundTo(mean, d.d), tol: d.tol, unit: 'days',
        hints: ['The total area must be 1: ' + pfM('k\\,[' + a + ' + ' + pfTrim(ratio) + '(' + b + '-' + a + ')] = 1') + '.', pfM('E[T] = \\int t f(t)\\,dt') + ' over each piece.'],
        why: pfM('k(' + a + ' + ' + pfTrim(ratio) + '\\times' + (b - a) + ') = 1') + ', so ' + pfM('k = ' + fx(k, 6)) + '. Then ' + pfM('E[T] = k\\left[\\dfrac{' + a + '^2}{2} + ' + pfTrim(ratio) + '\\dfrac{' + b + '^2-' + a + '^2}{2}\\right] = ' + fx(mean, 4)) + ' days.',
        meta: { kind: kind, a: a, b: b, ratio: ratio },
      });
    }
    // mc: survival function and the mean
    const p = r.int(2, 5), b = r.pick([20, 30, 40, 50, 60, 80, 100]);
    const vals = [b / (p + 1), b / p, b * (1 - Math.pow(0.5, 1 / p)), b * p / (p + 1), b / (p + 2)];
    if (!spread(vals)) again();
    const right = fx(vals[0], 2), wrong = vals.slice(1).map(function (x) { return fx(x, 2); });
    return mc(r, {
      prompt: 'The time ' + pfM('X') + ' (in months) until a warranty claim is filed has survival function ' + pfM('S(x) = (1 - x/' + b + ')^{' + p + '}') + ' for ' + pfM('0\\le x\\le' + b) + '. What is ' + pfM('E[X]') + ', in months?',
      right: right, wrong: wrong,
      hints: ['For a non-negative variable, ' + pfM('E[X] = \\int_0^\\infty S(x)\\,dx') + '.'],
      why: pfM('E[X] = \\int_0^{' + b + '}(1-x/' + b + ')^{' + p + '}dx = ' + b + '/' + (p + 1) + ' = ' + right) + '. ' + wrong[0] + ' loses one power in the integration (it uses ' + b + '/' + p + '). ' + wrong[1] + ' is the median, ' + pfM('S(x)=\\tfrac12') + ', not the mean. ' + wrong[2] + ' is ' + pfM('b - E[X]') + ', the mean of the reversed variable. ' + wrong[3] + ' integrates one power too many.',
      meta: { kind: kind, p: p, b: b },
    });
  };

  // ---------- C5-06 Continuous distributions ----------
  G['C5-06'] = function (r) {
    const kind = r.pick(['expo-memoryless', 'gamma-wait', 'normal-prob', 'normal-pct', 'beta', 'normal-mc', 'normal-mc']);
    const zs = function () { return r.int(20, 220) / 100; };
    if (kind === 'expo-memoryless') {
      const th = r.int(4, 40) / 2, s = r.int(2, 30), t = r.int(2, 20);
      const ask = r.pick(['within', 'expect', 'beyond']);
      const ans = ask === 'within' ? 1 - Math.exp(-t / th) : ask === 'beyond' ? Math.exp(-t / th) : s + th;
      const d = ask === 'expect' ? pfDec(ans) : { d: 4, tol: '0.0001', w: 'four decimal places' };
      return num({
        prompt: 'The time ' + pfM('X') + ' (in days) between claims on a policy is exponential with mean ' + th + ' days. It has been ' + s + ' days since the last claim, with no new claim in that time. ' + (ask === 'within'
          ? 'Find the probability that the next claim arrives within the following ' + t + ' days' : ask === 'beyond' ? 'Find the probability that there is still no claim ' + t + ' days from now' : 'Find the expected total time ' + pfM('E[X\\mid X>' + s + ']') + ' since the last claim, in days') + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['The exponential distribution is memoryless: given ' + pfM('X>' + s) + ', the remaining time ' + pfM('X-' + s) + ' is exponential with the same mean ' + th + '.', ask === 'expect' ? 'So the expected total time is ' + s + ' plus the mean.' : pfM('\\Pr(X-' + s + '\\le t) = 1-e^{-t/' + th + '}') + '.'],
        why: 'By the memoryless property the ' + s + ' days already elapsed are irrelevant, and the remaining time is exponential with mean ' + th + '. ' + (ask === 'within' ? pfM('1 - e^{-' + t + '/' + th + '} = ' + f4(ans)) : ask === 'beyond' ? pfM('e^{-' + t + '/' + th + '} = ' + f4(ans)) : pfM(s + ' + ' + th + ' = ' + fx(ans, 2))) + '.',
        meta: { kind: kind, th: th, s: s, t: t, ask: ask },
      });
    }
    if (kind === 'gamma-wait') {
      const al = r.int(2, 5), th = r.int(5, 30) / 10, x = r.int(Math.round(al * th * 5), Math.round(al * th * 16)) / 10;
      const ask = r.pick(['exceeds', 'within']);
      const cdf = gammaincLower(al, x / th), ans = ask === 'within' ? cdf : 1 - cdf;
      if (ans < 0.03 || ans > 0.97) again();
      return num({
        prompt: 'The waiting time ' + pfM('X') + ' (in months) until the ' + pfOrd(al) + ' claim on a commercial policy has a gamma distribution with shape ' + pfM('\\alpha = ' + al) + ' and scale ' + pfM('\\theta = ' + th) + ' (mean ' + pfM('\\alpha\\theta') + '). Find the probability that the ' + pfOrd(al) + ' claim ' + (ask === 'within' ? 'occurs within ' + x + ' months' : 'takes longer than ' + x + ' months to arrive') + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['For an integer shape, ' + pfM('\\Pr(X>x) = \\sum_{k=0}^{\\alpha-1}e^{-x/\\theta}(x/\\theta)^k/k!') + ': the ' + pfOrd(al) + ' claim has not arrived when fewer than ' + al + ' claims have, a Poisson count with mean ' + pfM('x/\\theta') + '.', 'Here ' + pfM('x/\\theta = ' + fx(x / th, 4)) + '.'],
        why: 'The ' + pfOrd(al) + ' claim arrives after time ' + pfM('x') + ' exactly when the Poisson count of claims up to ' + pfM('x') + ', with mean ' + pfM(x + '/' + th + ' = ' + fx(x / th, 4)) + ', is at most ' + (al - 1) + '. So ' + pfM('\\Pr(X>' + x + ') = ' + f4(1 - cdf)) + (ask === 'within' ? ' and the answer is ' + pfM('1 - ' + f4(1 - cdf) + ' = ' + f4(ans)) : '') + '.',
        meta: { kind: kind, al: al, th: th, x: x, ask: ask },
      });
    }
    if (kind === 'normal-prob') {
      const mu = r.int(40, 400), sg = r.pick([2, 4, 5, 8, 10, 12, 15, 20]), z1 = -zs(), z2 = zs();
      const a = mu + z1 * sg, b = mu + z2 * sg;
      const ans = pfPhi(z2) - pfPhi(z1);
      const co = pfCo(r);
      return num({
        prompt: 'The annual aggregate claims ' + pfM('X') + ' (in thousands of dollars) of a group policy at ' + co + ' are normally distributed with mean ' + mu + ' and standard deviation ' + sg + '. Find ' + pfM('\\Pr(' + fx(a, 2) + '<X<' + fx(b, 2) + ')') + ', to four decimal places. ' + pfPhiLead([z1, z2]) + '; for negative arguments use ' + pfM('\\Phi(-z) = 1-\\Phi(z)') + '.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Standardize: ' + pfM('z = (x-\\mu)/\\sigma') + ' for each endpoint.', pfM('\\Pr(a<X<b) = \\Phi(z_b) - \\Phi(z_a)') + '.'],
        why: pfM('z_a = (' + fx(a, 2) + '-' + mu + ')/' + sg + ' = ' + fx(z1, 2)) + ' and ' + pfM('z_b = (' + fx(b, 2) + '-' + mu + ')/' + sg + ' = ' + fx(z2, 2)) + '. Then ' + pfM('\\Phi(' + fx(z2, 2) + ') - \\Phi(' + fx(z1, 2) + ') = ' + f4(pfPhi(z2)) + ' - ' + f4(pfPhi(z1)) + ' = ' + f4(ans)) + '.',
        meta: { kind: kind, mu: mu, sg: sg, a: a, b: b, z1: z1, z2: z2, phi1: pfPhi(z1), phi2: pfPhi(z2) },
      });
    }
    if (kind === 'normal-pct') {
      const mu = r.int(100, 900), sg = r.pick([12, 25, 40, 50, 75, 120]), p = r.pick([0.8, 0.9, 0.95, 0.975, 0.99]);
      const z = roundTo(normInv(p), 3), x = mu + z * sg;
      return num({
        prompt: 'Monthly claim costs ' + pfM('X') + ' (in dollars) for a pool are normally distributed with mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '. The insurer wants a reserve ' + pfM('x') + ' with ' + pfM('\\Pr(X\\le x) = ' + p) + '. Use the standard normal percentile ' + pfM('z_{' + p + '} = ' + fx(z, 3)) + ' and give ' + pfM('x') + ' to the nearest cent.',
        answer: r2(x), tol: '0.01', unit: 'dollars',
        hints: ['A normal percentile is ' + pfM('x = \\mu + z\\sigma') + '.', 'Here ' + pfM('z = ' + fx(z, 3)) + '.'],
        why: pfM('x = \\mu + z\\sigma = ' + mu + ' + ' + fx(z, 3) + '(' + sg + ') = ' + fx(x, 2)) + ', so the reserve is ' + usd(x) + '.',
        meta: { kind: kind, mu: mu, sg: sg, p: p, z: z },
      });
    }
    if (kind === 'beta') {
      const a = r.int(2, 5), b = r.int(2, 6), x = r.int(20, 80) / 100;
      const ask = r.pick(['sd', 'less', 'greater']);
      const mean = a / (a + b), vr = a * b / ((a + b) * (a + b) * (a + b + 1));
      const cdf = betainc(a, b, x);
      const ans = ask === 'sd' ? Math.sqrt(vr) : ask === 'less' ? cdf : 1 - cdf;
      const who = pfCo(r);
      const K = (function () { let c = 1; for (let k = 2; k <= a + b - 1; k++) c *= k; let d = 1; for (let k = 2; k <= a - 1; k++) d *= k; for (let k = 2; k <= b - 1; k++) d *= k; return c / d; })();
      const bpoly = 'x' + pfExp(a - 1) + '(1-x)' + pfExp(b - 1);
      return num({
        prompt: 'The proportion ' + pfM('X') + ' of a property\'s value that is lost in a fire at ' + who + ' has a beta distribution with parameters ' + pfM('a = ' + a) + ' and ' + pfM('b = ' + b) + ', with density ' + pfM('f(x) = \\dfrac{\\Gamma(a+b)}{\\Gamma(a)\\Gamma(b)}x^{a-1}(1-x)^{b-1}') + ' on ' + pfM('(0,1)') + '. ' + (ask === 'sd'
          ? 'Find the standard deviation of ' + pfM('X') : ask === 'less' ? 'Find ' + pfM('\\Pr(X<' + fx(x, 2) + ')') : 'Find ' + pfM('\\Pr(X>' + fx(x, 2) + ')')) + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: [ask === 'sd' ? 'For a beta distribution ' + pfM('E[X] = a/(a+b)') + ' and ' + pfM('\\operatorname{Var}(X) = \\dfrac{ab}{(a+b)^2(a+b+1)}') + '.' : 'With integer parameters the density is a polynomial; integrate ' + pfM(bpoly) + ' after expanding, and divide by the beta function ' + pfM('B(a,b) = \\dfrac{(a-1)!(b-1)!}{(a+b-1)!}') + ' (equivalently, multiply by the constant in the density).',
          ask === 'sd' ? 'The standard deviation is the square root of the variance.' : 'The normalizing constant is ' + pfM('\\dfrac{\\Gamma(a+b)}{\\Gamma(a)\\Gamma(b)} = \\dfrac{' + (a + b - 1) + '!}{' + (a - 1) + '!\\,' + (b - 1) + '!} = ' + K) + '.'],
        why: ask === 'sd' ? pfM('\\operatorname{Var}(X) = \\dfrac{' + a + '\\times' + b + '}{' + (a + b) + '^2(' + (a + b + 1) + ')} = ' + fx(vr, 6)) + ', so the standard deviation is ' + pfM(fx(ans, 4)) + '.'
          : 'The constant is ' + pfM('\\Gamma(' + (a + b) + ')/[\\Gamma(' + a + ')\\Gamma(' + b + ')] = ' + K) + ', so ' + pfM('f(x) = ' + K + bpoly) + ' on ' + pfM('(0,1)') + '. Integrating this polynomial from 0 to ' + fx(x, 2) + ' gives ' + pfM('\\Pr(X<' + fx(x, 2) + ') = ' + f4(cdf)) + (ask === 'greater' ? ', so ' + pfM('\\Pr(X>' + fx(x, 2) + ') = 1 - ' + f4(cdf) + ' = ' + f4(ans)) : '') + '.',
        meta: { kind: kind, a: a, b: b, x: x, ask: ask },
      });
    }
    // mc: normal right tail with look-alikes
    const sg = r.pick([4, 5, 8, 10, 20, 25]), mu = sg * r.int(1, 2) + r.int(0, sg - 1), z = r.int(30, 200) / 100;
    const a = mu + z * sg;
    const z2 = (a - mu) / (sg * sg), z3 = a / sg;
    if (z3 > 3.8) again();
    const vals = [1 - pfPhi(z), pfPhi(z), 2 * (1 - pfPhi(z)), 1 - pfPhi(z2), 1 - pfPhi(z3)];
    if (!spread(vals, 0.01)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    const co = pfCo(r);
    return mc(r, {
      prompt: 'A claim ' + pfM('X') + ' at ' + co + ' is normally distributed with mean ' + mu + ' and standard deviation ' + sg + ' (in thousands of dollars). What is ' + pfM('\\Pr(X>' + fx(a, 2) + ')') + '? ' + pfPhiLead([z, z2, z3]) + '.',
      right: right, wrong: wrong,
      hints: ['Standardize with the standard deviation, not the variance, and decide which tail the question asks for.'],
      why: pfM('z = (' + fx(a, 2) + '-' + mu + ')/' + sg + ' = ' + fx(z, 2)) + ', so ' + pfM('\\Pr(X>' + fx(a, 2) + ') = 1-\\Phi(' + fx(z, 2) + ') = 1 - ' + f4(pfPhi(z)) + ' = ' + right) + '. ' + wrong[0] + ' is ' + pfM('\\Phi(z)') + ', the wrong tail. ' + wrong[1] + ' doubles the tail, as if the question asked for both tails. ' + wrong[2] + ' divides by the variance ' + sg * sg + ' instead of the standard deviation. ' + wrong[3] + ' forgets to subtract the mean before dividing.',
      meta: { kind: kind, mu: mu, sg: sg, a: a, z: z },
    });
  };


  // ---------- C5-07 Insurance payments ----------
  G['C5-07'] = function (r) {
    const kind = r.pick(['ded-limit', 'uniform-infl', 'per-payment', 'ler', 'loss-table', 'order-mc', 'order-mc']);
    const co = pfCo(r);
    if (kind === 'ded-limit') {
      const th = r.pick([800, 1000, 1500, 2000, 2500, 4000]), d = r.pick([250, 500, 1000, 1500]), u = r.pick([1000, 2000, 3000, 5000]);
      const e1 = Math.exp(-d / th), e2 = Math.exp(-(d + u) / th);
      const el = th * (e1 - e2), alt = th * (roundTo(e1, 4) - roundTo(e2, 4));
      const ask = r.pick(['loss', 'annual']);
      const lam = r.int(20, 150);
      const ans = ask === 'loss' ? el : lam * el, altA = ask === 'loss' ? alt : lam * alt;
      if (el < 20) again();
      return num({
        prompt: 'Losses ' + pfM('X') + ' on a commercial property policy at ' + co + ' are exponential with mean ' + usd(th, 0) + '. The policy has an ordinary deductible of ' + usd(d, 0) + ' and pays at most ' + usd(u, 0) + ' on any one loss (the payment is the loss in excess of the deductible, capped at ' + usd(u, 0) + '). ' +
          (ask === 'loss' ? 'Find the expected payment per loss' : 'Losses occur at an expected rate of ' + lam + ' per year. Find the expected total payments per year') + ', to the nearest cent.',
        answer: r2(ans), tol: pfTolM(ans, altA), unit: 'dollars',
        hints: ['The payment is ' + pfM('Y = \\min(\\max(X-' + tnum(d, 0) + ',0),' + tnum(u, 0) + ')') + ', so ' + pfM('E[Y] = E[X\\wedge ' + tnum(d + u, 0) + '] - E[X\\wedge ' + tnum(d, 0) + ']') + '.', 'For an exponential, ' + pfM('E[X\\wedge x] = \\theta(1-e^{-x/\\theta})') + '.'],
        why: pfM('E[X\\wedge ' + tnum(d + u, 0) + '] = ' + tnum(th, 0) + '(1-e^{-' + tnum(d + u, 0) + '/' + tnum(th, 0) + '}) = ' + tnum(th * (1 - e2), 2)) + ' and ' + pfM('E[X\\wedge ' + tnum(d, 0) + '] = ' + tnum(th, 0) + '(1-e^{-' + tnum(d, 0) + '/' + tnum(th, 0) + '}) = ' + tnum(th * (1 - e1), 2)) + '. The expected payment per loss is the difference, ' + usd(el, ask === 'annual' ? 4 : 2) + '.' +
          (ask === 'annual' ? ' With ' + lam + ' expected losses a year the expected annual payments are ' + lam + ' × ' + usd(el, 4) + ' = ' + usd(ans) + '.' : ''),
        meta: { kind: kind, th: th, d: d, u: u, ask: ask, lam: lam },
      });
    }
    if (kind === 'uniform-infl') {
      const b = r.pick([5000, 8000, 10000, 12000, 15000, 20000]), infl = r.int(3, 9) / 100, al = r.pick([0.75, 0.8, 0.9]);
      const B = b * (1 + infl), d = r.pick([500, 1000, 1500, 2000]);
      const ans = al * (B - d) * (B - d) / (2 * B);
      return num({
        prompt: 'Next year\'s losses at ' + co + ' are this year\'s losses ' + pfM('X') + ', uniformly distributed on ' + pfM('(0,' + tnum(b, 0) + ')') + ', inflated by ' + pct(infl, 0) + '. The policy applies an ordinary deductible of ' + usd(d, 0) + ' to the inflated loss, and the insurer then pays ' + pct(al, 0) + ' of the amount above the deductible. Find the expected payment per loss next year, to the nearest cent.',
        answer: r2(ans), tol: '0.01', unit: 'dollars',
        hints: ['The inflated loss ' + pfM('Y = ' + fx(1 + infl, 2) + 'X') + ' is uniform on ' + pfM('(0,' + tnum(B, 2) + ')') + '.', pfM('E[(Y-d)_+] = \\dfrac{(B-d)^2}{2B}') + ' for uniform on ' + pfM('(0,B)') + ' and ' + pfM('d<B') + '; multiply by the coinsurance fraction.'],
        why: pfM('B = ' + tnum(b, 0) + '\\times' + fx(1 + infl, 2) + ' = ' + tnum(B, 2)) + '. For a uniform loss on ' + pfM('(0,B)') + ', ' + pfM('E[(Y-d)_+] = \\int_d^B (y-d)\\dfrac{dy}{B} = \\dfrac{(B-d)^2}{2B} = \\dfrac{(' + tnum(B - d, 2) + ')^2}{' + tnum(2 * B, 2) + '} = ' + tnum((B - d) * (B - d) / (2 * B), 4)) + '.' +
          ' The insurer pays ' + pct(al, 0) + ' of that: ' + usd(ans) + '.',
        meta: { kind: kind, b: b, infl: infl, al: al, d: d },
      });
    }
    if (kind === 'per-payment') {
      const th = r.pick([500, 800, 1000, 1500, 2000]), d = r.pick([250, 500, 1000]), u = r.pick([1000, 1500, 2000, 3000]);
      const e = Math.exp(-u / th), ans = th * (1 - e), alt = th * (1 - roundTo(e, 4));
      const pay = Math.exp(-d / th);
      return num({
        prompt: 'Losses ' + pfM('X') + ' at ' + co + ' are exponential with mean ' + usd(th, 0) + '. A policy has an ordinary deductible of ' + usd(d, 0) + ' and pays at most ' + usd(u, 0) + ' on any one loss (the payment is the loss in excess of the deductible, capped at ' + usd(u, 0) + '). Find the expected payment per payment, that is, the expected payment given that a payment is made, to the nearest cent.',
        answer: r2(ans), tol: pfTolM(ans, alt), unit: 'dollars',
        hints: ['A payment is made only when ' + pfM('X>' + tnum(d, 0)) + '. The expected payment per payment is the expected payment per loss divided by ' + pfM('\\Pr(X>' + tnum(d, 0) + ')') + '.', 'Or use the memoryless property: given ' + pfM('X>' + tnum(d, 0)) + ', the excess ' + pfM('X-' + tnum(d, 0)) + ' is again exponential with mean ' + usd(th, 0) + '.'],
        why: 'Given ' + pfM('X>' + tnum(d, 0)) + ', the excess loss is exponential with the same mean (memoryless), and the payment is that excess capped at ' + usd(u, 0) + ': ' + pfM('E = \\theta(1-e^{-' + tnum(u, 0) + '/' + tnum(th, 0) + '}) = ' + tnum(th, 0) + '(1-' + fx(e, 6) + ') = ' + tnum(ans, 2)) + '. Check by the long way: the expected payment per loss is ' + usd(th * (Math.exp(-d / th) - Math.exp(-(d + u) / th))) + ' and the probability of a payment is ' + pfM('e^{-' + tnum(d, 0) + '/' + tnum(th, 0) + '} = ' + f4(pay)) + ', giving the same ' + usd(ans) + '.',
        meta: { kind: kind, th: th, d: d, u: u },
      });
    }
    if (kind === 'ler') {
      const al = r.pick([2, 3, 4]), th = r.pick([1000, 1500, 2000, 3000, 5000]), d = r.pick([250, 500, 1000, 2000]);
      const ans = 1 - Math.pow(th / (d + th), al - 1);
      return num({
        prompt: 'Losses at ' + co + ' follow a Pareto distribution with ' + pfM('\\alpha = ' + al) + ' and ' + pfM('\\theta = ' + tnum(th, 0)) + ', so that ' + pfM('S(x) = \\left(\\dfrac{' + tnum(th, 0) + '}{x+' + tnum(th, 0) + '}\\right)^{' + al + '}') + ' for ' + pfM('x>0') + '. The insurer is considering an ordinary deductible of ' + usd(d, 0) + '. Find the loss elimination ratio, the fraction of expected losses removed by the deductible, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: [pfM('\\text{LER} = E[X\\wedge d]/E[X]') + '.', 'For this Pareto, ' + pfM('E[X] = \\theta/(\\alpha-1)') + ' and ' + pfM('E[X\\wedge d] = \\dfrac{\\theta}{\\alpha-1}\\left[1-\\left(\\dfrac{\\theta}{d+\\theta}\\right)^{\\alpha-1}\\right]') + '.'],
        why: pfM('E[X] = ' + tnum(th, 0) + '/' + (al - 1) + ' = ' + tnum(th / (al - 1), 2)) + ' and ' + pfM('E[X\\wedge ' + tnum(d, 0) + '] = ' + tnum(th / (al - 1), 2) + '[1 - (' + tnum(th, 0) + '/' + tnum(th + d, 0) + ')' + pfExp(al - 1) + '] = ' + tnum(th / (al - 1) * ans, 2)) + '. The ratio is ' + pfM('E[X\\wedge ' + tnum(d, 0) + ']/E[X] = 1 - (' + tnum(th, 0) + '/' + tnum(th + d, 0) + ')' + pfExp(al - 1) + ' = ' + f4(ans)) + '.',
        meta: { kind: kind, al: al, th: th, d: d },
      });
    }
    if (kind === 'loss-table') {
      const d = r.pick([500, 1000, 1500]), al = r.pick([0.8, 0.75, 0.9]), M = r.pick([2000, 2500, 3000]);
      const xs = [];
      for (let k = 0; k < 6; k++) xs.push(r.int(1, 28) * 250);
      const pay = xs.map(function (x) { return Math.min(al * Math.max(x - d, 0), M); });
      if (!pay.some(function (p) { return p === 0; }) || !pay.some(function (p) { return p === M; }) || pay.every(function (p) { return p === 0 || p === M; })) again();
      const tot = sum(pay);
      const rows = xs.map(function (x, k) { return [String(k + 1), fmtc(x, 0), { v: pay[k], tol: 0.01 }]; });
      rows.push(['Average per loss', '', { v: r2(tot / 6), tol: 0.01 }]);
      return tb({
        prompt: 'A policy at ' + co + ' pays ' + pct(al, 0) + ' of each loss in excess of an ordinary deductible of ' + usd(d, 0) + ', but never more than ' + usd(M, 0) + ' on any one loss. Six losses occur. Fill in the insurer\'s payment on each loss and the average payment per loss (over all six losses), in dollars, to the nearest cent.',
        header: ['Loss number', 'Loss amount (dollars)', 'Insurer payment (dollars)'], rows: rows,
        hints: ['For each loss, subtract the deductible (not below 0), multiply by ' + fx(al, 2) + ', then cap at ' + usd(M, 0) + '.', 'The average per loss is the total of the six payments divided by 6, including the losses that produce no payment.'],
        why: 'Payment = ' + pfM('\\min(' + fx(al, 2) + '\\max(x-' + tnum(d, 0) + ',0),\\ ' + tnum(M, 0) + ')') + ' for a loss ' + pfM('x') + ': ' + xs.map(function (x, k) { return usd(x, 0) + ' → ' + usd(pay[k]); }).join('; ') + '. The total is ' + usd(tot) + ', so the average per loss is ' + usd(tot) + '/6 = ' + usd(tot / 6) + '.',
        meta: { kind: kind, d: d, al: al, M: M, losses: xs },
      });
    }
    // mc: the order in which deductible, limit and coinsurance apply
    const d = r.pick([500, 1000, 2000]), u = r.pick([10000, 15000, 20000, 25000]), al = r.pick([0.7, 0.75, 0.8, 0.9]);
    const X = u + r.pick([2000, 5000, 8000, 12000]);
    const key = al * (u - d);
    const vals = [key, al * (X - d), al * u - d, u - d, al * u];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: 'A policy at ' + co + ' covers losses up to a maximum covered loss of ' + usd(u, 0) + '. The deductible of ' + usd(d, 0) + ' is subtracted from the covered loss, and the insurer then pays ' + pct(al, 0) + ' of the result. A loss of ' + usd(X, 0) + ' occurs. How much does the insurer pay?',
      right: right, wrong: wrong,
      hints: ['First cap the loss at the maximum covered loss, then subtract the deductible, then apply the coinsurance fraction.'],
      why: 'The covered loss is ' + usd(u, 0) + ', the deductible leaves ' + usd(u - d, 0) + ', and ' + pct(al, 0) + ' of that is ' + right + '. ' + wrong[0] + ' ignores the maximum covered loss and uses the whole ' + usd(X, 0) + ' loss. ' + wrong[1] + ' applies the deductible after the coinsurance, to the insurer\'s share instead of the covered loss. ' + wrong[2] + ' forgets the coinsurance. ' + wrong[3] + ' forgets the deductible.',
      meta: { kind: kind, d: d, u: u, al: al, X: X },
    });
  };

  // ---------- C5-08 Transformations and moment generating functions ----------
  G['C5-08'] = function (r) {
    const kind = r.pick(['mgf-linear', 'mgf-discrete', 'sum-poisson', 'cdf-transform', 'lognormal-mc', 'lognormal-mc']);
    if (kind === 'mgf-linear') {
      const fam = r.pick(['bin', 'pois', 'gamma']);
      const a = r.int(2, 5), b = r.int(1, 20);
      let mu, vr, mg;
      let meta;
      if (fam === 'bin') {
        const n = r.int(8, 30), p = r.int(10, 60) / 100;
        mu = n * p; vr = n * p * (1 - p);
        mg = pfM('M_X(t) = (' + fx(1 - p, 2) + ' + ' + fx(p, 2) + 'e^{t})^{' + n + '}');
        meta = { fam: fam, n: n, p: p };
      } else if (fam === 'pois') {
        const l = r.int(15, 90) / 10;
        mu = l; vr = l;
        mg = pfM('M_X(t) = \\exp\\{' + l + '(e^{t}-1)\\}');
        meta = { fam: fam, lam: l };
      } else {
        const al = r.int(2, 6), th = r.int(5, 40) / 10;
        mu = al * th; vr = al * th * th;
        mg = pfM('M_X(t) = (1-' + th + 't)^{-' + al + '}');
        meta = { fam: fam, alpha: al, theta: th };
      }
      const ey2 = a * a * (vr + mu * mu) + 2 * a * b * mu + b * b;
      const d = pfDec(ey2);
      meta.kind = kind; meta.a = a; meta.b = b;
      return num({
        prompt: 'The moment generating function of the ' + (fam === 'gamma' ? 'claim size ' + pfM('X') + ' (in thousands of dollars)' : 'number of claims ' + pfM('X')) + ' on a policy is ' + mg + ' for ' + (fam === 'gamma' ? pfM('t<' + fx(1 / (mu / (fam === 'gamma' ? meta.alpha : 1)), 4)) : 'all real ' + pfM('t')) + '. The policy\'s cost is ' + pfM('Y = ' + a + 'X + ' + b) + (fam === 'gamma' ? ' (in thousands of dollars)' : '') + '. Find ' + pfM('E[Y^2]') + ', to ' + d.w + '.',
        answer: roundTo(ey2, d.d), tol: d.tol,
        hints: ['Recognize the family from the form of the moment generating function and read off ' + pfM('E[X]') + ' and ' + pfM('\\operatorname{Var}(X)') + ' (or differentiate: ' + pfM('E[X] = M_X\'(0)') + ', ' + pfM('E[X^2] = M_X\'\'(0)') + ').', pfM('E[Y^2] = \\operatorname{Var}(Y) + (E[Y])^2') + ' with ' + pfM('E[Y] = ' + a + 'E[X] + ' + b) + ' and ' + pfM('\\operatorname{Var}(Y) = ' + a + '^2\\operatorname{Var}(X)') + '.'],
        why: 'This is the ' + (fam === 'bin' ? 'binomial' : fam === 'pois' ? 'Poisson' : 'gamma') + ' moment generating function, so ' + pfM('E[X] = ' + fx(mu, 4)) + ' and ' + pfM('\\operatorname{Var}(X) = ' + fx(vr, 4)) + '. Then ' + pfM('E[Y] = ' + a + '(' + fx(mu, 4) + ') + ' + b + ' = ' + fx(a * mu + b, 4)) + ' and ' + pfM('\\operatorname{Var}(Y) = ' + a + '^2(' + fx(vr, 4) + ') = ' + fx(a * a * vr, 4)) + ', so ' + pfM('E[Y^2] = ' + fx(a * a * vr, 4) + ' + ' + fx(a * mu + b, 4) + '^2 = ' + fx(ey2, 4)) + '.',
        meta: meta,
      });
    }
    if (kind === 'mgf-discrete') {
      const vals = r.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, r.int(3, 4)).sort(function (x, y) { return x - y; });
      const ps = pfSplit(r, 100, vals.length, 8);
      const terms = vals.map(function (v, k) { return fx(ps[k] / 100, 2) + (v === 0 ? '' : v === 1 ? 'e^{t}' : 'e^{' + v + 't}'); });
      const e = sum(vals.map(function (v, k) { return v * ps[k] / 100; })), e2 = sum(vals.map(function (v, k) { return v * v * ps[k] / 100; }));
      const ask = r.pick(['var', 'tail']);
      const thr = vals[r.int(0, vals.length - 2)];
      const tail = sum(vals.map(function (v, k) { return v > thr ? ps[k] / 100 : 0; }));
      const ans = ask === 'var' ? e2 - e * e : tail;
      const d = ask === 'var' ? pfDec(ans) : { d: 4, tol: '0.0001', w: 'four decimal places' };
      return num({
        prompt: 'The number of days ' + pfM('X') + ' a claim stays open has moment generating function ' + pfM('M_X(t) = ' + terms.join(' + ')) + '. Find ' + (ask === 'var' ? pfM('\\operatorname{Var}(X)') : pfM('\\Pr(X>' + thr + ')')) + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['A moment generating function of the form ' + pfM('\\sum_k p_ke^{x_kt}') + ' belongs to a discrete variable that takes the value ' + pfM('x_k') + ' with probability ' + pfM('p_k') + '.', ask === 'var' ? pfM('\\operatorname{Var}(X) = E[X^2]-(E[X])^2') + ' from the probabilities.' : 'Add the probabilities of the values above ' + thr + '.'],
        why: 'Reading the coefficients: ' + vals.map(function (v, k) { return pfM('\\Pr(X=' + v + ') = ' + fx(ps[k] / 100, 2)); }).join(', ') + '. ' + (ask === 'var'
          ? pfM('E[X] = ' + fx(e, 4)) + ', ' + pfM('E[X^2] = ' + fx(e2, 4)) + ', and ' + pfM('\\operatorname{Var}(X) = ' + fx(e2, 4) + ' - ' + fx(e, 4) + '^2 = ' + fx(ans, 4)) + '.' : pfM('\\Pr(X>' + thr + ') = ' + fx(ans, 2)) + '.'),
        meta: { kind: kind, x: vals, p: ps.map(function (x) { return x / 100; }), ask: ask, thr: thr },
      });
    }
    if (kind === 'sum-poisson') {
      const l1 = r.int(5, 30) / 10, l2 = r.int(5, 30) / 10, k = r.int(2, 8);
      const L = l1 + l2, ans = pfPoisCdf(L, k);
      if (ans < 0.03 || ans > 0.97) again();
      const co = pfCo(r);
      return num({
        prompt: 'At ' + co + ', the number of auto claims ' + pfM('N_1') + ' in a month is Poisson with mean ' + l1 + ', and the number of homeowners claims ' + pfM('N_2') + ' is Poisson with mean ' + l2 + ', independent of ' + pfM('N_1') + '. Find the probability that the total number of claims in a month is at most ' + k + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The moment generating function of the sum of independent variables is the product of their moment generating functions.', 'The product ' + pfM('\\exp\\{' + l1 + '(e^t-1)\\}\\exp\\{' + l2 + '(e^t-1)\\}') + ' is a Poisson moment generating function.'],
        why: pfM('M_{N_1+N_2}(t) = \\exp\\{(' + l1 + '+' + l2 + ')(e^t-1)\\}') + ', so the total ' + pfM('N = N_1+N_2') + ' is Poisson with mean ' + pfM(fx(L, 1)) + '. Then ' + pfM('\\Pr(N\\le ' + k + ') = \\sum_{j=0}^{' + k + '}e^{-' + fx(L, 1) + '}' + fx(L, 1) + '^j/j! = ' + f4(ans)) + '.',
        meta: { kind: kind, l1: l1, l2: l2, k: k },
      });
    }
    if (kind === 'cdf-transform') {
      const th = r.int(15, 40) / 10, s = r.int(2, 6), c = r.pick([25, 50, 100, 200]);
      const ans = Math.exp(-s / th);
      const co = pfCo(r);
      return num({
        prompt: 'The time ' + pfM('X') + ' (in years) to settle a liability claim at ' + co + ' is exponential with mean ' + th + ' years. The settlement cost is ' + pfM('Y = ' + c + 'X^2') + ' thousand dollars. Find the probability that the cost exceeds ' + tnum(c * s * s, 0) + ' thousand dollars, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: [pfM('Y>' + tnum(c * s * s, 0)) + ' is the same event as ' + pfM('X^2>' + s * s) + ', and ' + pfM('X>0') + '.', pfM('\\Pr(X>x) = e^{-x/\\theta}') + '.'],
        why: pfM('\\Pr(Y>' + tnum(c * s * s, 0) + ') = \\Pr(X^2>' + s * s + ') = \\Pr(X>' + s + ')') + ' because ' + pfM('X') + ' is positive and squaring is increasing. This equals ' + pfM('e^{-' + s + '/' + th + '} = ' + f4(ans)) + '.',
        meta: { kind: kind, th: th, s: s, c: c },
      });
    }
    // mc: the mean of a lognormal
    const mu = r.int(30, 60) / 10, sg = r.int(3, 10) / 10;
    const vals = [Math.exp(mu + sg * sg / 2), Math.exp(mu), Math.exp(mu + sg * sg), Math.exp(mu + sg), Math.exp(mu) * (1 + sg * sg / 2)];
    if (!spread(vals, 0.01)) again();
    const right = fmtc(vals[0], 2), wrong = vals.slice(1).map(function (x) { return fmtc(x, 2); });
    return mc(r, {
      prompt: 'The log of a claim size is normally distributed: ' + pfM('\\ln Y\\sim N(\\mu=' + mu + ',\\ \\sigma^2=' + fx(sg * sg, 2) + ')') + ', so ' + pfM('Y = e^{X}') + ' with ' + pfM('X\\sim N(' + mu + ',' + fx(sg * sg, 2) + ')') + '. Claim sizes are in dollars. What is ' + pfM('E[Y]') + '?',
      right: right, wrong: wrong,
      hints: [pfM('E[e^{X}] = M_X(1)') + ', where the moment generating function of a normal is ' + pfM('M_X(t) = e^{\\mu t + \\sigma^2t^2/2}') + '.'],
      why: pfM('E[Y] = M_X(1) = e^{\\mu+\\sigma^2/2} = e^{' + mu + '+' + fx(sg * sg / 2, 3) + '} = ' + right) + '. ' + wrong[0] + ' is ' + pfM('e^{\\mu}') + ', the median of ' + pfM('Y') + ', not its mean. ' + wrong[1] + ' uses ' + pfM('\\sigma^2') + ' where ' + pfM('\\sigma^2/2') + ' belongs. ' + wrong[2] + ' uses ' + pfM('\\sigma') + ' in the exponent instead of ' + pfM('\\sigma^2/2') + '. ' + wrong[3] + ' expands ' + pfM('e^{\\sigma^2/2}') + ' to first order, which is only an approximation.',
      meta: { kind: kind, mu: mu, sg: sg },
    });
  };

  // ---------- C5-09 Joint distributions ----------
  G['C5-09'] = function (r) {
    const kind = r.pick(['joint-pmf', 'joint-density', 'race', 'marginal-table', 'cond-mc', 'cond-mc']);
    if (kind === 'joint-pmf') {
      const c = pfSplit(r, 100, 9, 2);
      const P = function (x, y) { return c[3 * x + y] / 100; };
      const lst = [];
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) lst.push(pfM('\\Pr(X=' + x + ',Y=' + y + ') = ' + fx(P(x, y), 2)));
      const ask = r.pick(['cond', 'sum', 'condE']);
      const y0 = r.int(0, 2), k = r.int(2, 3), x0 = r.int(0, 2);
      let ans, q, why;
      if (ask === 'cond') {
        const my = P(0, y0) + P(1, y0) + P(2, y0);
        ans = P(x0, y0) / my;
        q = 'Find ' + pfM('\\Pr(X=' + x0 + '\\mid Y=' + y0 + ')');
        why = pfM('\\Pr(Y=' + y0 + ') = ' + fx(my, 2)) + ' (add the column), so ' + pfM('\\Pr(X=' + x0 + '\\mid Y=' + y0 + ') = ' + fx(P(x0, y0), 2) + '/' + fx(my, 2) + ' = ' + f4(ans)) + '.';
      } else if (ask === 'sum') {
        ans = 0;
        for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x + y >= k) ans += P(x, y);
        q = 'Find ' + pfM('\\Pr(X+Y\\ge ' + k + ')');
        const cells = [];
        for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x + y >= k) cells.push(pfM('\\Pr(X=' + x + ',Y=' + y + ') = ' + fx(P(x, y), 2)));
        why = 'The cells with ' + pfM('x+y\\ge ' + k) + ' are ' + cells.join(', ') + '. Their sum is ' + pfM('\\Pr(X+Y\\ge ' + k + ') = ' + f4(ans)) + '.';
      } else {
        const my = P(0, y0) + P(1, y0) + P(2, y0);
        ans = (P(1, y0) + 2 * P(2, y0)) / my;
        q = 'Find ' + pfM('E[X\\mid Y=' + y0 + ']');
        why = pfM('\\Pr(Y=' + y0 + ') = ' + fx(my, 2)) + ', and the conditional probabilities of ' + pfM('X=0,1,2') + ' are ' + [0, 1, 2].map(function (x) { return f4(P(x, y0) / my); }).join(', ') + '. So ' + pfM('E[X\\mid Y=' + y0 + '] = ' + f4(ans)) + '.';
      }
      const d = ask === 'condE' ? pfDec(ans) : { d: 4, tol: '0.0001', w: 'four decimal places' };
      const co = pfCo(r);
      return num({
        prompt: 'For a household insured at ' + co + ', ' + pfM('X') + ' is the number of auto claims and ' + pfM('Y') + ' the number of homeowners claims in a year (each 0, 1 or 2). The joint probability function is: ' + lst.join('; ') + '. ' + q + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['Read the probabilities as a 3 by 3 table: rows ' + pfM('x') + ', columns ' + pfM('y') + '.', ask === 'sum' ? 'Mark the cells with ' + pfM('x+y\\ge ' + k) + ' and add them.' : 'A conditional probability is the cell probability divided by the marginal probability of the conditioning value.'],
        why: why, meta: { kind: kind, ask: ask, p: c.map(function (x) { return x / 100; }), y0: y0, k: k, x0: x0 },
      });
    }
    if (kind === 'joint-density') {
      const b = r.int(1, 3), k = 2 / (1 + b);
      const ask = r.pick(['condE', 'joint', 'marg']);
      const x0 = r.pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75]), s = r.pick([0.3, 0.4, 0.5, 0.6, 0.7]), t = r.pick([0.4, 0.5, 0.6, 0.8]);
      let ans, q, why;
      if (ask === 'condE') {
        ans = (x0 / 2 + b / 3) / (x0 + b / 2);
        q = 'Find ' + pfM('E[Y\\mid X=' + x0 + ']');
        why = 'The marginal density of ' + pfM('X') + ' is ' + pfM('f_X(x) = k(x + ' + b + '/2)') + '. Given ' + pfM('X=' + x0) + ', ' + pfM('f(y\\mid x) = (x+' + b + 'y)/(x+' + b + '/2)') + ' and ' + pfM('E[Y\\mid X=x_0] = \\dfrac{x_0/2 + ' + b + '/3}{x_0 + ' + b + '/2}') + ' with ' + pfM('x_0 = ' + x0) + ', which is ' + pfM(f4(ans)) + '.';
      } else if (ask === 'joint') {
        ans = k * (s * s * t / 2 + b * s * t * t / 2);
        q = 'Find ' + pfM('\\Pr(X<' + s + ',Y<' + t + ')');
        why = pfM('\\Pr(X<' + s + ',Y<' + t + ') = k\\int_0^{' + s + '}\\int_0^{' + t + '}(x+' + b + 'y)\\,dy\\,dx = k\\left[\\dfrac{' + s + '^2\\cdot' + t + '}{2}+' + b + '\\dfrac{' + s + '\\cdot' + t + '^2}{2}\\right] = ' + f4(ans)) + '.';
      } else {
        ans = 1 - k * (s * s / 2 + b * s / 2);
        q = 'Find ' + pfM('\\Pr(X>' + s + ')');
        why = pfM('f_X(x) = \\int_0^1 k(x+' + b + 'y)\\,dy = k(x+' + b + '/2)') + ', so ' + pfM('\\Pr(X\\le ' + s + ') = k[' + s + '^2/2 + ' + b + '(' + s + ')/2] = ' + f4(1 - ans)) + ' and ' + pfM('\\Pr(X>' + s + ') = ' + f4(ans)) + '.';
      }
      const co = pfCo(r);
      return num({
        prompt: 'At ' + co + ', ' + pfM('X') + ' and ' + pfM('Y') + ' are the scaled sizes (each between 0 and 1) of the building and contents losses in a fire, with joint density ' + pfM('f(x,y) = k(x + ' + b + 'y)') + ' for ' + pfM('0<x<1,\\ 0<y<1') + ' and 0 elsewhere, where ' + pfM('k') + ' is a constant. ' + q + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['First find ' + pfM('k') + ' from ' + pfM('\\int_0^1\\int_0^1 f(x,y)\\,dy\\,dx = 1') + ': it gives ' + pfM('k(1/2+' + b + '/2) = 1') + '.', ask === 'condE' ? 'Condition by dividing the joint density by the marginal density of ' + pfM('X') + ' at ' + x0 + ', then integrate ' + pfM('y\\,f(y\\mid x)') + '.' : ask === 'joint' ? 'Integrate the density over the rectangle.' : 'Integrate out ' + pfM('y') + ' to get the marginal density of ' + pfM('X') + '.'],
        why: pfM('k = 1/(1/2+' + b + '/2) = 2/(1+' + b + ') = ' + fx(k, 4)) + '. ' + why, meta: { kind: kind, b: b, ask: ask, x0: x0, s: s, t: t },
      });
    }
    if (kind === 'race') {
      const thx = r.int(2, 12) * 5, thy = r.int(2, 12) * 5;
      if (thx === thy) again();
      const t = r.pick([10, 15, 20, 30, 40]);
      const ask = r.pick(['first', 'neither', 'both']);
      const ans = ask === 'first' ? thy / (thx + thy) : ask === 'neither' ? Math.exp(-t * (1 / thx + 1 / thy)) : (1 - Math.exp(-t / thx)) * (1 - Math.exp(-t / thy));
      if (ans < 0.03 || ans > 0.97) again();
      const co = pfCo(r);
      return num({
        prompt: 'At ' + co + ', the time ' + pfM('X') + ' (in days) until the next auto claim is exponential with mean ' + thx + ', and the time ' + pfM('Y') + ' until the next homeowners claim is exponential with mean ' + thy + ', independent of ' + pfM('X') + '. Find the probability that ' + (ask === 'first' ? 'the next auto claim arrives before the next homeowners claim' : ask === 'neither' ? 'neither kind of claim arrives within ' + t + ' days' : 'both kinds of claim arrive within ' + t + ' days') + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['Independence means the joint density is the product of the two exponential densities.', ask === 'first' ? pfM('\\Pr(X<Y) = \\int_0^\\infty \\tfrac{1}{' + thx + '}e^{-x/' + thx + '}e^{-x/' + thy + '}dx') + '.' : ask === 'neither' ? 'Both ' + pfM('X>' + t) + ' and ' + pfM('Y>' + t) + ' must hold; multiply the survival probabilities.' : 'Multiply ' + pfM('\\Pr(X\\le ' + t + ')') + ' and ' + pfM('\\Pr(Y\\le ' + t + ')') + '.'],
        why: ask === 'first' ? pfM('\\Pr(X<Y) = \\dfrac{1/' + thx + '}{1/' + thx + '+1/' + thy + '} = \\dfrac{' + thy + '}{' + (thx + thy) + '} = ' + f4(ans)) + ', because the first claim of either kind arrives at the combined rate and is an auto claim with probability equal to the auto share of that rate.'
          : ask === 'neither' ? pfM('\\Pr(X>' + t + ')\\Pr(Y>' + t + ') = e^{-' + t + '/' + thx + '}e^{-' + t + '/' + thy + '} = ' + f4(ans)) + '.' : pfM('(1-e^{-' + t + '/' + thx + '})(1-e^{-' + t + '/' + thy + '}) = ' + f4(1 - Math.exp(-t / thx)) + '\\times' + f4(1 - Math.exp(-t / thy)) + ' = ' + f4(ans)) + '.',
        meta: { kind: kind, thx: thx, thy: thy, t: t, ask: ask },
      });
    }
    if (kind === 'marginal-table') {
      const c = pfSplit(r, 100, 9, 3);
      const rows = [];
      for (let x = 0; x < 3; x++) {
        const row = ['X = ' + x];
        for (let y = 0; y < 3; y++) row.push(fx(c[3 * x + y] / 100, 2));
        row.push({ v: (c[3 * x] + c[3 * x + 1] + c[3 * x + 2]) / 100, tol: 0.0001 });
        rows.push(row);
      }
      rows.push(['Marginal of Y', { v: (c[0] + c[3] + c[6]) / 100, tol: 0.0001 }, { v: (c[1] + c[4] + c[7]) / 100, tol: 0.0001 }, { v: (c[2] + c[5] + c[8]) / 100, tol: 0.0001 }, '1.00']);
      return tb({
        prompt: 'The table gives the joint probability function of the number of auto claims ' + pfM('X') + ' and the number of homeowners claims ' + pfM('Y') + ' for a household (each 0, 1 or 2). Fill in the marginal probabilities as decimals: the row totals are the marginal probabilities of ' + pfM('X') + ' and the column totals those of ' + pfM('Y') + '.',
        header: ['', 'Y = 0', 'Y = 1', 'Y = 2', 'Marginal of X'], rows: rows,
        hints: ['The marginal probability of ' + pfM('X=x') + ' is the sum of the joint probabilities across the row.', 'The marginal probability of ' + pfM('Y=y') + ' is the sum down the column; all marginals sum to 1.'],
        why: 'Row sums: ' + [0, 1, 2].map(function (x) { return pfM('\\Pr(X=' + x + ') = ' + fx((c[3 * x] + c[3 * x + 1] + c[3 * x + 2]) / 100, 2)); }).join(', ') + '. Column sums: ' + [0, 1, 2].map(function (y) { return pfM('\\Pr(Y=' + y + ') = ' + fx((c[y] + c[y + 3] + c[y + 6]) / 100, 2)); }).join(', ') + '.',
        meta: { kind: kind, p: c.map(function (x) { return x / 100; }) },
      });
    }
    // mc: a conditional probability from a two-by-two table
    const c = pfSplit(r, 100, 4, 6);
    const p00 = c[0] / 100, p01 = c[1] / 100, p10 = c[2] / 100, p11 = c[3] / 100;
    const vals = [p11 / (p10 + p11), p11, p11 / (p01 + p11), p01 + p11, p01 / (p00 + p01)];
    if (!spread(vals)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    const co = pfCo(r);
    return mc(r, {
      prompt: 'At ' + co + ', ' + pfM('X') + ' indicates whether a policyholder had an auto claim (1) or not (0), and ' + pfM('Y') + ' whether the same policyholder had a homeowners claim (1) or not (0). The joint probabilities are ' + pfM('\\Pr(0,0) = ' + fx(p00, 2)) + ', ' + pfM('\\Pr(0,1) = ' + fx(p01, 2)) + ', ' + pfM('\\Pr(1,0) = ' + fx(p10, 2)) + ' and ' + pfM('\\Pr(1,1) = ' + fx(p11, 2)) + ', where ' + pfM('\\Pr(x,y)') + ' means ' + pfM('\\Pr(X=x,Y=y)') + '. What is ' + pfM('\\Pr(Y=1\\mid X=1)') + '?',
      right: right, wrong: wrong,
      hints: ['Restrict to the row ' + pfM('X=1') + ' and divide by its total.'],
      why: pfM('\\Pr(X=1) = ' + fx(p10, 2) + '+' + fx(p11, 2) + ' = ' + fx(p10 + p11, 2)) + ', so ' + pfM('\\Pr(Y=1\\mid X=1) = ' + fx(p11, 2) + '/' + fx(p10 + p11, 2) + ' = ' + right) + '. ' + wrong[0] + ' is the joint probability, never divided by the marginal. ' + wrong[1] + ' is ' + pfM('\\Pr(X=1\\mid Y=1)') + ', with the roles of the variables swapped. ' + wrong[2] + ' is the marginal probability ' + pfM('\\Pr(Y=1)') + ', ignoring the condition. ' + wrong[3] + ' is ' + pfM('\\Pr(Y=1\\mid X=0)') + ', the wrong row.',
      meta: { kind: kind, p: [p00, p01, p10, p11] },
    });
  };

  // ---------- C5-10 Covariance, correlation, conditional expectation ----------
  G['C5-10'] = function (r) {
    const kind = r.pick(['cov-sd', 'agg-sd', 'mix-var', 'rho', 'var-diff-mc', 'var-diff-mc']);
    const co = pfCo(r);
    if (kind === 'cov-sd') {
      const sx = r.int(3, 12), sy = r.int(3, 12), rho = r.pick([-0.6, -0.4, -0.2, 0.2, 0.3, 0.5, 0.7, 0.8]), a = r.pick([1, 2, 3]), b = r.pick([-2, -1, 1, 2, 3]);
      const v = a * a * sx * sx + b * b * sy * sy + 2 * a * b * rho * sx * sy;
      if (v < 9) again();
      const ans = Math.sqrt(v), d = pfDec(ans);
      return num({
        prompt: 'At ' + co + ', the annual losses ' + pfM('X') + ' on its auto book and ' + pfM('Y') + ' on its homeowners book (in millions of dollars) have standard deviations ' + sx + ' and ' + sy + ' and correlation ' + pfM('\\rho = ' + rho) + '. A reinsurance arrangement leaves the company with ' + pfM('W = ' + (a === 1 ? '' : a) + 'X ' + (b < 0 ? '-' : '+') + ' ' + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'Y') + '. Find the standard deviation of ' + pfM('W') + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: [pfM('\\operatorname{Var}(aX+bY) = a^2\\operatorname{Var}(X) + b^2\\operatorname{Var}(Y) + 2ab\\operatorname{Cov}(X,Y)') + '.', pfM('\\operatorname{Cov}(X,Y) = \\rho\\sigma_X\\sigma_Y = ' + fx(rho * sx * sy, 2)) + '.'],
        why: pfM('\\operatorname{Cov}(X,Y) = ' + rho + '(' + sx + ')(' + sy + ') = ' + fx(rho * sx * sy, 2)) + '. Then ' + pfM('\\operatorname{Var}(W) = ' + a * a + '(' + sx * sx + ') + ' + b * b + '(' + sy * sy + ') + 2(' + a * b + ')(' + fx(rho * sx * sy, 2) + ') = ' + fx(v, 4)) + ', and the standard deviation is ' + pfM('\\sqrt{' + fx(v, 4) + '} = ' + fx(ans, 4)) + '.',
        meta: { kind: kind, sx: sx, sy: sy, rho: rho, a: a, b: b },
      });
    }
    if (kind === 'agg-sd') {
      const EN = r.int(8, 40), VN = EN * r.pick([1, 1.5, 2, 3]), mu = r.pick([1500, 2000, 2500, 3000, 4000, 6000]), sg = r.pick([1000, 1500, 2000, 3000, 4000]);
      const v = EN * sg * sg + VN * mu * mu, ans = Math.sqrt(v);
      if (ans < 3000) again();
      return num({
        prompt: 'At ' + co + ', the number of claims ' + pfM('N') + ' in a year has mean ' + EN + ' and variance ' + pfTrim(VN) + '. Claim sizes are independent and identically distributed, and independent of ' + pfM('N') + ', with mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '. Find the standard deviation of the total claims ' + pfM('S = X_1+\\cdots+X_N') + ', to the nearest dollar.',
        answer: roundTo(ans, 0), tol: '0.02%', unit: 'dollars',
        hints: ['Use the law of total variance: ' + pfM('\\operatorname{Var}(S) = E[N]\\operatorname{Var}(X) + \\operatorname{Var}(N)(E[X])^2') + '.', 'Take the square root at the end.'],
        why: pfM('\\operatorname{Var}(S) = ' + EN + '(' + tnum(sg * sg, 0) + ') + ' + pfTrim(VN) + '(' + tnum(mu * mu, 0) + ') = ' + tnum(v, 0)) + '. The standard deviation is ' + pfM('\\sqrt{' + tnum(v, 0) + '} = ' + tnum(ans, 2)) + ', or ' + usd(ans, 0) + ' to the nearest dollar.',
        meta: { kind: kind, EN: EN, VN: VN, mu: mu, sg: sg },
      });
    }
    if (kind === 'mix-var') {
      const sh = pfSplit(r, 100, 3, 10), lam = [r.int(3, 6) / 10, r.int(10, 20) / 10, r.int(25, 45) / 10];
      const el = sum(sh.map(function (s, k) { return s / 100 * lam[k]; })), el2 = sum(sh.map(function (s, k) { return s / 100 * lam[k] * lam[k]; }));
      const ans = el + el2 - el * el, d = pfDec(ans);
      return num({
        prompt: co + ' places insureds in three risk classes holding ' + sh[0] + '%, ' + sh[1] + '% and ' + sh[2] + '% of its policies. The number of claims in a year for an insured in each class is Poisson with mean ' + lam[0] + ', ' + lam[1] + ' and ' + lam[2] + ' respectively. For a policy chosen at random, find the variance of the number of claims ' + pfM('N') + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['Let ' + pfM('\\Lambda') + ' be the Poisson mean of the chosen policy\'s class. Then ' + pfM('\\operatorname{Var}(N) = E[\\operatorname{Var}(N\\mid\\Lambda)] + \\operatorname{Var}(E[N\\mid\\Lambda])') + '.', 'For a Poisson variable the conditional variance equals the conditional mean: ' + pfM('E[\\operatorname{Var}(N\\mid\\Lambda)] = E[\\Lambda]') + '.'],
        why: pfM('E[\\Lambda] = ' + fx(el, 4)) + ' and ' + pfM('E[\\Lambda^2] = ' + fx(el2, 4)) + ', so ' + pfM('\\operatorname{Var}(\\Lambda) = ' + fx(el2 - el * el, 4)) + '. Then ' + pfM('\\operatorname{Var}(N) = ' + fx(el, 4) + ' + ' + fx(el2 - el * el, 4) + ' = ' + fx(ans, 4)) + '.',
        meta: { kind: kind, shares: sh, lam: lam },
      });
    }
    if (kind === 'rho') {
      const sx = r.int(2, 9), sy = r.int(2, 9), mx = r.int(5, 30), my = r.int(5, 30);
      const rho0 = r.pick([-0.7, -0.5, -0.3, 0.2, 0.4, 0.6, 0.75]);
      const exy = roundTo(mx * my + rho0 * sx * sy, 2);
      const cov = exy - mx * my, ans = cov / (sx * sy);
      if (Math.abs(ans) < 0.1 || Math.abs(ans) > 0.95) again();
      return num({
        prompt: 'For two lines of business at ' + co + ', the annual claim counts ' + pfM('X') + ' and ' + pfM('Y') + ' satisfy ' + pfM('E[X] = ' + mx) + ', ' + pfM('E[Y] = ' + my) + ', ' + pfM('\\operatorname{Var}(X) = ' + sx * sx) + ', ' + pfM('\\operatorname{Var}(Y) = ' + sy * sy) + ' and ' + pfM('E[XY] = ' + fx(exy, 2)) + '. Find the correlation coefficient ' + pfM('\\rho') + ', to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: [pfM('\\operatorname{Cov}(X,Y) = E[XY] - E[X]E[Y]') + '.', pfM('\\rho = \\operatorname{Cov}(X,Y)/(\\sigma_X\\sigma_Y)') + ', with ' + pfM('\\sigma_X = \\sqrt{' + sx * sx + '}') + ' and ' + pfM('\\sigma_Y = \\sqrt{' + sy * sy + '}') + '.'],
        why: pfM('\\operatorname{Cov}(X,Y) = ' + fx(exy, 2) + ' - ' + mx + '(' + my + ') = ' + fx(cov, 2)) + '. With ' + pfM('\\sigma_X = ' + sx) + ' and ' + pfM('\\sigma_Y = ' + sy) + ', ' + pfM('\\rho = ' + fx(cov, 2) + '/(' + sx + '\\times' + sy + ') = ' + f4(ans)) + '.',
        meta: { kind: kind, mx: mx, my: my, vx: sx * sx, vy: sy * sy, exy: exy },
      });
    }
    // mc: variance of a difference
    const sx = r.int(3, 9), sy = r.int(3, 9), rho = r.pick([0.3, 0.4, 0.5, 0.6, 0.8]);
    const cv = rho * sx * sy, vx = sx * sx, vy = sy * sy;
    const vals = [vx + vy - 2 * cv, vx + vy + 2 * cv, vx + vy, vx + vy - cv, vx - vy];
    if (!spread(vals) || vals.some(function (x) { return x <= 0; })) again();
    const right = fx(vals[0], 2), wrong = vals.slice(1).map(function (x) { return fx(x, 2); });
    return mc(r, {
      prompt: 'Two correlated loss variables at ' + co + ' have ' + pfM('\\operatorname{Var}(X) = ' + vx) + ', ' + pfM('\\operatorname{Var}(Y) = ' + vy) + ' and correlation ' + pfM('\\rho = ' + rho) + '. What is ' + pfM('\\operatorname{Var}(X-Y)') + '?',
      right: right, wrong: wrong,
      hints: [pfM('\\operatorname{Var}(X-Y) = \\operatorname{Var}(X)+\\operatorname{Var}(Y)-2\\operatorname{Cov}(X,Y)') + ', and ' + pfM('\\operatorname{Cov}(X,Y) = \\rho\\sigma_X\\sigma_Y') + '.'],
      why: pfM('\\operatorname{Cov}(X,Y) = ' + rho + '(' + sx + ')(' + sy + ') = ' + fx(cv, 2)) + ', so ' + pfM('\\operatorname{Var}(X-Y) = ' + vx + '+' + vy + '-2(' + fx(cv, 2) + ') = ' + right) + '. ' + wrong[0] + ' adds the covariance term, which is correct for ' + pfM('X+Y') + ' but not for the difference. ' + wrong[1] + ' ignores the covariance altogether. ' + wrong[2] + ' subtracts the covariance once instead of twice. ' + wrong[3] + ' subtracts the variances instead of adding them.',
      meta: { kind: kind, vx: vx, vy: vy, rho: rho },
    });
  };

  // ---------- C5-11 Sums of independent variables and order statistics ----------
  G['C5-11'] = function (r) {
    const kind = r.pick(['series', 'parallel', 'order-uniform', 'sum-normal', 'order-table', 'min-max-mc', 'min-max-mc']);
    const co = pfCo(r);
    if (kind === 'series') {
      const n = r.int(3, 6), th = r.pick([100, 200, 300, 500, 800]);
      const ask = r.pick(['prob', 'mean']);
      const t = Math.round(th / n * r.int(4, 24) / 10);
      const ans = ask === 'prob' ? Math.exp(-n * t / th) : th / n;
      if (ask === 'prob' && (ans < 0.03 || ans > 0.97)) again();
      const d = ask === 'prob' ? { d: 4, tol: '0.0001', w: 'four decimal places' } : pfDec(ans);
      return num({
        prompt: 'A machine at ' + co + '\'s data center needs all ' + n + ' of its independent components to work. Each component\'s lifetime is exponential with mean ' + th + ' days. ' + (ask === 'prob' ? 'Find the probability that the machine is still working after ' + t + ' days' : 'Find the expected number of days until the machine first fails') + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['The machine fails at the minimum of the ' + n + ' lifetimes. For independent exponentials the minimum is exponential with rate equal to the sum of the rates.', 'Here the minimum has mean ' + pfM(th + '/' + n + ' = ' + fx(th / n, 4)) + ' days.'],
        why: 'The minimum of ' + n + ' independent exponentials with mean ' + th + ' is exponential with mean ' + pfM(th + '/' + n + ' = ' + fx(th / n, 4)) + ' days. ' + (ask === 'prob' ? pfM('\\Pr(\\min>' + t + ') = e^{-' + t + '/' + fx(th / n, 4) + '} = ' + f4(ans)) + '.' : 'So the expected time to the first failure is ' + fx(ans, 4) + ' days.'),
        meta: { kind: kind, n: n, th: th, t: t, ask: ask },
      });
    }
    if (kind === 'parallel') {
      const n = r.int(2, 4), th = r.pick([100, 200, 300, 500]), t = Math.round(th * r.int(5, 20) / 10);
      const ans = 1 - Math.pow(1 - Math.exp(-t / th), n);
      if (ans < 0.03 || ans > 0.97) again();
      return num({
        prompt: 'A server cluster at ' + co + ' has ' + n + ' independent servers and keeps running as long as at least one of them works. Each server\'s lifetime is exponential with mean ' + th + ' days. Find the probability that the cluster is still running after ' + t + ' days, to four decimal places.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The cluster\'s lifetime is the maximum of the ' + n + ' lifetimes, and ' + pfM('\\Pr(\\max\\le t) = [F(t)]^{' + n + '}') + '.', 'The cluster is running after ' + t + ' days when the maximum exceeds ' + t + ': take the complement.'],
        why: pfM('F(' + t + ') = 1 - e^{-' + t + '/' + th + '} = ' + f4(1 - Math.exp(-t / th))) + ', so ' + pfM('\\Pr(\\max\\le ' + t + ') = ' + f4(1 - Math.exp(-t / th)) + '^{' + n + '} = ' + f4(1 - ans)) + ' and ' + pfM('\\Pr(\\max>' + t + ') = ' + f4(ans)) + '.',
        meta: { kind: kind, n: n, th: th, t: t },
      });
    }
    if (kind === 'order-uniform') {
      const n = r.int(4, 9), k = r.int(1, n), b = r.pick([10, 12, 20, 30, 50, 60]);
      const ask = r.pick(['mean', 'var', 'range']);
      const ans = ask === 'mean' ? k * b / (n + 1) : ask === 'var' ? k * (n + 1 - k) * b * b / ((n + 1) * (n + 1) * (n + 2)) : (n - 1) * b / (n + 1);
      const d = pfDec(ans);
      const ord = pfOrd;
      return num({
        prompt: 'The times (in days) for ' + n + ' independent claims to be settled at ' + co + ' are each uniformly distributed on ' + pfM('(0,' + b + ')') + '. Let ' + pfM('Y_{(1)}<\\cdots<Y_{(' + n + ')}') + ' be the ordered times. ' + (ask === 'mean' ? 'Find ' + pfM('E[Y_{(' + k + ')}]') + ', the expected ' + ord(k) + ' smallest time' : ask === 'var' ? 'Find ' + pfM('\\operatorname{Var}(Y_{(' + k + ')})') + ', the variance of the ' + ord(k) + ' smallest time' : 'Find the expected range ' + pfM('E[Y_{(' + n + ')} - Y_{(1)}]')) + ', to ' + d.w + '.',
        answer: roundTo(ans, d.d), tol: d.tol,
        hints: ['For ' + n + ' independent uniform variables on ' + pfM('(0,b)') + ', the ' + pfM('k') + 'th order statistic is ' + pfM('b\\cdot\\text{Beta}(k,\\,' + n + '+1-k)') + ', with mean ' + pfM('kb/(n+1)') + ' and variance ' + pfM('\\dfrac{k(n+1-k)b^2}{(n+1)^2(n+2)}') + '.', ask === 'range' ? 'The expected range is ' + pfM('E[Y_{(n)}]-E[Y_{(1)}] = (n-1)b/(n+1)') + '.' : 'Substitute ' + pfM('n=' + n + ',\\ k=' + k + ',\\ b=' + b) + '.'],
        why: ask === 'mean' ? pfM('E[Y_{(' + k + ')}] = ' + k + '(' + b + ')/' + (n + 1) + ' = ' + fx(ans, 4)) + '.' : ask === 'var' ? pfM('\\operatorname{Var}(Y_{(' + k + ')}) = \\dfrac{' + k + '(' + (n + 1 - k) + ')(' + b + ')^2}{' + (n + 1) + '^2(' + (n + 2) + ')} = ' + fx(ans, 4)) + '.' : pfM('E[Y_{(' + n + ')}] = ' + n + '(' + b + ')/' + (n + 1)) + ' and ' + pfM('E[Y_{(1)}] = ' + b + '/' + (n + 1)) + ', so the expected range is ' + pfM(fx(ans, 4)) + ' days.',
        meta: { kind: kind, n: n, k: k, b: b, ask: ask },
      });
    }
    if (kind === 'sum-normal') {
      const tri = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20]]);
      const m1 = r.int(20, 120), m2 = r.int(20, 120), z = r.int(30, 220) / 100, above = r.pick([true, false]);
      const mS = m1 + m2, sS = tri[2];
      const s = mS + (above ? z : -z) * sS;
      const ans = above ? 1 - pfPhi(z) : 1 - pfPhi(z);
      return num({
        prompt: 'At ' + co + ', the claims ' + pfM('X_1') + ' from one portfolio are normal with mean ' + m1 + ' and standard deviation ' + tri[0] + ', and the claims ' + pfM('X_2') + ' from an independent portfolio are normal with mean ' + m2 + ' and standard deviation ' + tri[1] + ' (all in thousands of dollars). Find the probability that the total ' + pfM('X_1+X_2') + ' is ' + (above ? 'more than ' : 'less than ') + fx(s, 2) + ', to four decimal places. ' + pfPhiLead([z]) + '.',
        answer: r4(ans), tol: '0.0001',
        hints: ['A sum of independent normal variables is normal: the means add and so do the variances.', 'The standard deviation of the total is ' + pfM('\\sqrt{' + tri[0] * tri[0] + ' + ' + tri[1] * tri[1] + '} = ' + sS) + '.'],
        why: 'The total is normal with mean ' + pfM(m1 + ' + ' + m2 + ' = ' + mS) + ' and variance ' + pfM(tri[0] * tri[0] + ' + ' + tri[1] * tri[1] + ' = ' + sS * sS) + ', so the standard deviation is ' + sS + '. Then ' + pfM('z = (' + fx(s, 2) + '-' + mS + ')/' + sS + ' = ' + fx(above ? z : -z, 2)) + ' and the probability is ' + pfM(above ? '1-\\Phi(' + fx(z, 2) + ') = ' + f4(ans) : '\\Phi(-' + fx(z, 2) + ') = 1-\\Phi(' + fx(z, 2) + ') = ' + f4(ans)) + '.',
        meta: { kind: kind, m1: m1, m2: m2, s1: tri[0], s2: tri[1], s: s, above: above, z: z, phi: phiTable(z) },
      });
    }
    if (kind === 'order-table') {
      const n = r.int(4, 6), b = r.pick([10, 12, 15, 20, 30, 40, 60]);
      const rows = [];
      for (let k = 1; k <= n; k++) rows.push([String(k), { v: r4(k * b / (n + 1)), tol: 0.0001 }, { v: r4(k * (n + 1 - k) * b * b / ((n + 1) * (n + 1) * (n + 2))), tol: 0.0001 }]);
      return tb({
        prompt: 'The settlement times (in days) of ' + n + ' independent claims are each uniformly distributed on ' + pfM('(0,' + b + ')') + '. Complete the table of the mean and variance of the ' + pfM('k') + 'th smallest settlement time ' + pfM('Y_{(k)}') + ', to four decimal places.',
        header: ['k', 'E[Y(k)]', 'Var(Y(k))'], rows: rows,
        hints: ['For ' + n + ' uniform variables on ' + pfM('(0,b)') + ', ' + pfM('E[Y_{(k)}] = kb/(n+1)') + '.', pfM('\\operatorname{Var}(Y_{(k)}) = \\dfrac{k(n+1-k)b^2}{(n+1)^2(n+2)}') + '.'],
        why: 'With ' + pfM('n = ' + n + ',\\ b = ' + b) + ', ' + pfM('E[Y_{(k)}] = ' + b + 'k/' + (n + 1)) + ' and ' + pfM('\\operatorname{Var}(Y_{(k)}) = k(' + (n + 1) + '-k)(' + b * b + ')/(' + (n + 1) * (n + 1) * (n + 2) + ')') + '. For example, ' + pfM('k=1') + ' gives mean ' + fx(b / (n + 1), 4) + ' and variance ' + fx(n * b * b / ((n + 1) * (n + 1) * (n + 2)), 4) + '.',
        meta: { kind: kind, n: n, b: b },
      });
    }
    // mc: expected first failure versus last failure
    const n = r.int(3, 6), th = r.pick([60, 90, 120, 180, 240]);
    let H = 0;
    for (let k = 1; k <= n; k++) H += 1 / k;
    const vals = [th / n, th * H, th, n * th, th / Math.sqrt(n)];
    if (!spread(vals)) again();
    const right = fx(vals[0], 2), wrong = vals.slice(1).map(function (x) { return fx(x, 2); });
    return mc(r, {
      prompt: 'A system at ' + co + ' has ' + n + ' independent components in series, so it fails as soon as any one component fails. Each component\'s lifetime is exponential with mean ' + th + ' days. What is the expected number of days until the system fails?',
      right: right, wrong: wrong,
      hints: ['The system lifetime is the minimum of the component lifetimes. What is the distribution of the minimum of independent exponentials?'],
      why: 'The minimum of ' + n + ' independent exponentials with mean ' + th + ' is exponential with rate ' + pfM(n + '/' + th) + ', so its mean is ' + pfM(th + '/' + n + ' = ' + right) + ' days. ' + wrong[0] + ' is the expected time until the last component fails (the maximum), ' + pfM(th + '(' + (n === 3 ? '1+1/2+1/3' : '1+1/2+\\cdots+1/' + n) + ')') + '. ' + wrong[1] + ' is the mean of a single component, as if the system did not matter. ' + wrong[2] + ' multiplies by the number of components instead of dividing. ' + wrong[3] + ' scales by the square root, the rule for the standard error of a mean, which does not apply here.',
      meta: { kind: kind, n: n, th: th },
    });
  };

  // ---------- C5-12 The central limit theorem ----------
  G['C5-12'] = function (r) {
    const kind = r.pick(['clt-total', 'binom-cc', 'premium', 'pois-cc', 'cc-mc', 'cc-mc']);
    const co = pfCo(r);
    if (kind === 'clt-total') {
      const n = r.pick([64, 81, 100, 144, 196, 225, 400]), sq = Math.sqrt(n), mu = r.int(8, 40) * 100, sg = r.pick([200, 300, 400, 500, 800]);
      const z = r.int(30, 240) / 100, above = r.pick([true, false]);
      const T = n * mu + (above ? z : -z) * sg * sq;
      const ans = 1 - pfPhi(z);
      return num({
        prompt: co + ' insures ' + n + ' independent policies. Each policy\'s annual claim amount has mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '. Use the central limit theorem to approximate the probability that the total claims are ' + (above ? 'more than ' : 'less than ') + usd(T, pfDp(T)) + ', to four decimal places. ' + pfPhiLead([z]) + '.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The total ' + pfM('S') + ' is approximately normal with mean ' + pfM('n\\mu') + ' and standard deviation ' + pfM('\\sigma\\sqrt{n}') + '.', 'Standardize the threshold and use the table value (for a negative ' + pfM('z') + ', ' + pfM('\\Phi(-z) = 1-\\Phi(z)') + ').'],
        why: 'The total has mean ' + pfM(n + '(' + tnum(mu, 0) + ') = ' + tnum(n * mu, 0)) + ' and standard deviation ' + pfM(tnum(sg, 0) + '\\sqrt{' + n + '} = ' + tnum(sg * sq, 0)) + '. So ' + pfM('z = (' + tnum(T, pfDp(T)) + ' - ' + tnum(n * mu, 0) + ')/' + tnum(sg * sq, 0) + ' = ' + fx(above ? z : -z, 2)) + ' and the probability is ' + pfM(above ? '1-\\Phi(' + fx(z, 2) + ') = ' + f4(ans) : '\\Phi(-' + fx(z, 2) + ') = 1-\\Phi(' + fx(z, 2) + ') = ' + f4(ans)) + '.',
        meta: { kind: kind, n: n, mu: mu, sg: sg, T: T, above: above, z: z, phi: phiTable(z) },
      });
    }
    if (kind === 'binom-cc') {
      const n = r.pick([80, 100, 150, 200, 250, 300, 400]), p = r.pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.4]);
      const m = n * p, s = Math.sqrt(n * p * (1 - p)), k = Math.round(m + r.int(-18, 18) / 10 * s);
      const ask = r.pick(['atleast', 'atmost']);
      const zraw = ask === 'atleast' ? (k - 0.5 - m) / s : (k + 0.5 - m) / s, z = roundTo(zraw, 2);
      const ans = ask === 'atleast' ? 1 - pfPhi(z) : pfPhi(z);
      if (ans < 0.02 || ans > 0.98) again();
      return num({
        prompt: 'Each of ' + n + ' independent policies at ' + co + ' produces a claim in a year with probability ' + fx(p, 2) + '. Use the normal approximation with a continuity correction to estimate the probability that ' + (ask === 'atleast' ? 'at least ' + k : 'at most ' + k) + ' policies produce a claim, to four decimal places. Round ' + pfM('z') + ' to two decimals. ' + pfPhiLead([z]) + '.',
        answer: r4(ans), tol: '0.0001',
        hints: ['The count ' + pfM('X') + ' is binomial with mean ' + pfM('np = ' + fx(m, 2)) + ' and variance ' + pfM('np(1-p) = ' + fx(n * p * (1 - p), 4)) + '.', ask === 'atleast' ? pfM('\\Pr(X\\ge ' + k + ')') + ' becomes ' + pfM('\\Pr(X>' + (k - 0.5) + ')') + ' for the continuous approximation.' : pfM('\\Pr(X\\le ' + k + ')') + ' becomes ' + pfM('\\Pr(X<' + (k + 0.5) + ')') + ' for the continuous approximation.'],
        why: 'Mean ' + pfM(fx(m, 2)) + ' and standard deviation ' + pfM('\\sqrt{' + fx(n * p * (1 - p), 4) + '} = ' + fx(s, 4)) + '. With the continuity correction ' + pfM('z = (' + fx(ask === 'atleast' ? k - 0.5 : k + 0.5, 1) + ' - ' + fx(m, 2) + ')/' + fx(s, 4) + ' = ' + fx(zraw, 4) + '\\approx ' + fx(z, 2)) + '. ' + (ask === 'atleast' ? pfM('\\Pr(X\\ge ' + k + ')\\approx 1-\\Phi(' + fx(z, 2) + ')' + ' = ' + f4(ans)) : pfM('\\Pr(X\\le ' + k + ')\\approx\\Phi(' + fx(z, 2) + ') = ' + f4(ans))) + '.',
        meta: { kind: kind, n: n, p: p, k: k, ask: ask, z: z, phi: phiTable(Math.abs(z)) },
      });
    }
    if (kind === 'premium') {
      const n = r.pick([100, 225, 400, 625, 900]), mu = r.int(4, 30) * 50, sg = r.int(3, 20) * 50;
      const lev = r.pick([[0.90, 1.282], [0.95, 1.645], [0.99, 2.326]]);
      const P = mu + lev[1] * sg / Math.sqrt(n);
      return num({
        prompt: co + ' sells ' + n + ' independent policies. Each policy\'s annual claim amount has mean ' + usd(mu, 0) + ' and standard deviation ' + usd(sg, 0) + '. The company charges the same premium ' + pfM('P') + ' for each policy and wants the probability that total claims exceed total premiums to be ' + pct(1 - lev[0], 0) + '. Using the central limit theorem and the standard normal ' + pfOrd(Math.round(lev[0] * 100)) + ' percentile ' + pfM('z = ' + lev[1]) + ', find ' + pfM('P') + ' to the nearest cent.',
        answer: r2(P), tol: '0.01', unit: 'dollars',
        hints: ['Total claims are approximately normal with mean ' + pfM('n\\mu') + ' and standard deviation ' + pfM('\\sigma\\sqrt{n}') + '. Total premium ' + pfM('nP') + ' must equal the ' + pfOrd(Math.round(lev[0] * 100)) + ' percentile of total claims.', pfM('nP = n\\mu + z\\sigma\\sqrt{n}') + ', so ' + pfM('P = \\mu + z\\sigma/\\sqrt{n}') + '.'],
        why: pfM('nP = n\\mu + z\\sigma\\sqrt{n}') + ' gives ' + pfM('P = \\mu + z\\sigma/\\sqrt{n} = ' + mu + ' + ' + lev[1] + '(' + sg + ')/\\sqrt{' + n + '} = ' + mu + ' + ' + fx(lev[1] * sg / Math.sqrt(n), 4) + ' = ' + fx(P, 2)) + ', so the premium is ' + usd(P) + ' per policy.',
        meta: { kind: kind, n: n, mu: mu, sg: sg, z: lev[1] },
      });
    }
    if (kind === 'pois-cc') {
      const lam = r.pick([64, 81, 100, 121, 144, 169, 196, 225]), s = Math.sqrt(lam);
      const k = Math.round(lam + r.int(-18, 18) / 10 * s);
      const ask = r.pick(['atleast', 'atmost']);
      const zraw = ask === 'atleast' ? (k - 0.5 - lam) / s : (k + 0.5 - lam) / s, z = roundTo(zraw, 2);
      const ans = ask === 'atleast' ? 1 - pfPhi(z) : pfPhi(z);
      if (ans < 0.02 || ans > 0.98) again();
      return num({
        prompt: 'The number of claims ' + pfM('N') + ' reported to ' + co + ' in a quarter is Poisson with mean ' + lam + '. Use the normal approximation with a continuity correction to estimate the probability that ' + (ask === 'atleast' ? 'at least ' + k : 'at most ' + k) + ' claims are reported, to four decimal places. Round ' + pfM('z') + ' to two decimals. ' + pfPhiLead([z]) + '.',
        answer: r4(ans), tol: '0.0001',
        hints: ['For a Poisson variable the mean and the variance are both ' + lam + ', so the standard deviation is ' + pfM('\\sqrt{' + lam + '} = ' + s) + '.', ask === 'atleast' ? 'Use ' + pfM('\\Pr(N\\ge ' + k + ')\\approx\\Pr(Z>(' + (k - 0.5) + '-' + lam + ')/' + s + ')') + '.' : 'Use ' + pfM('\\Pr(N\\le ' + k + ')\\approx\\Pr(Z<(' + (k + 0.5) + '-' + lam + ')/' + s + ')') + '.'],
        why: pfM('z = (' + fx(ask === 'atleast' ? k - 0.5 : k + 0.5, 1) + ' - ' + lam + ')/' + s + ' = ' + fx(zraw, 4) + '\\approx ' + fx(z, 2)) + '. ' + (ask === 'atleast' ? pfM('\\Pr(N\\ge ' + k + ')\\approx 1-\\Phi(' + fx(z, 2) + ') = ' + f4(ans)) : pfM('\\Pr(N\\le ' + k + ')\\approx\\Phi(' + fx(z, 2) + ') = ' + f4(ans))) + '.',
        meta: { kind: kind, lam: lam, k: k, ask: ask, z: z, phi: phiTable(Math.abs(z)) },
      });
    }
    // mc: the continuity correction
    const combos = [[64, 0.5], [100, 0.5], [144, 0.5], [196, 0.5], [256, 0.5], [100, 0.2], [225, 0.2], [400, 0.2], [625, 0.2], [100, 0.1], [400, 0.1], [900, 0.1]];
    const cb = r.pick(combos), n = cb[0], p = cb[1], m = n * p, s2 = n * p * (1 - p), s = Math.sqrt(s2);
    const k = Math.round(m + r.int(-15, 15) / 10 * s);
    const zk = (k + 0.5 - m) / s, z = roundTo(zk, 2), z1 = roundTo((k - m) / s, 2), z2 = roundTo((k - 0.5 - m) / s, 2), z3 = roundTo((k + 0.5 - m) / s2, 2);
    if (Math.abs(z) < 0.3 || Math.abs(z) > 3.5) again();
    const vals = [pfPhi(z), pfPhi(z1), pfPhi(z2), pfPhi(z3), 1 - pfPhi(z)];
    if (!spread(vals, 0.01)) again();
    const right = f4(vals[0]), wrong = vals.slice(1).map(f4);
    return mc(r, {
      prompt: 'Each of ' + n + ' independent policies at ' + co + ' produces a claim with probability ' + fx(p, 2) + '. Using the normal approximation with a continuity correction, what is the approximate probability that at most ' + k + ' policies produce a claim? Round each ' + pfM('z') + ' to two decimals. ' + pfPhiLead([z, z1, z2, z3]) + '.',
      right: right, wrong: wrong,
      hints: ['For "at most ' + k + '" the continuous approximation should include all of the interval up to ' + pfM(fx(k + 0.5, 1)) + '.'],
      why: 'The count has mean ' + pfM(fx(m, 1)) + ' and standard deviation ' + pfM('\\sqrt{' + fx(s2, 2) + '} = ' + fx(s, 2)) + '. With the continuity correction, ' + pfM('\\Pr(X\\le ' + k + ')\\approx\\Pr(Z<(' + fx(k + 0.5, 1) + '-' + fx(m, 1) + ')/' + fx(s, 2) + ') = \\Phi(' + fx(z, 2) + ') = ' + right) + '. ' + wrong[0] + ' leaves out the continuity correction. ' + wrong[1] + ' corrects in the wrong direction (' + fx(k - 0.5, 1) + ' instead of ' + fx(k + 0.5, 1) + '). ' + wrong[2] + ' divides by the variance ' + fx(s2, 2) + ' instead of the standard deviation. ' + wrong[3] + ' is the upper tail, the probability of more than ' + k + ' claimants.',
      meta: { kind: kind, n: n, p: p, k: k, z: z, z1: z1, z2: z2, z3: z3 },
    });
  };


  // ====================================================================================================
  // C7 THEORY OF INTEREST
  // ====================================================================================================
  function pfR6(x) { return roundTo(x, 6); }
  function pfAngl(n) { return '\\angl{' + n + '}'; }
  function pfPct(x) { return fx(100 * x, 2); }          // 0.0575 -> '5.75' (a percent without its sign)
  function pfRate(r, lo, hi) { return r.int(lo, hi) / 1000; }   // a rate in tenths of a percent, e.g. 0.055

  // ---------- C7-01 Interest: accumulation functions, simple and compound interest, present value ----------
  G['C7-01'] = function (r) {
    const kind = r.pick(['accum-fn', 'simple-equiv', 'pv-flows', 'time-to-grow', 'accum-table', 'fraction-mc', 'fraction-mc']);
    const who = pfWho(r), co = pfCo(r);
    if (kind === 'accum-fn') {
      const b = r.int(30, 80) / 1000, c = r.int(2, 6) / 1000, K = r.pick([1000, 2500, 5000, 8000, 10000]), k = r.int(2, 6);
      const a = function (t) { return 1 + b * t + c * t * t; };
      const ask = r.pick(['rate', 'interest']);
      const ik = (a(k) - a(k - 1)) / a(k - 1), intr = K * (a(k) - a(k - 1));
      return num({
        prompt: who + ' deposits ' + usd(K, 0) + ' in a fund at ' + co + ' whose accumulation function is ' + pfM('a(t) = 1 + ' + b + 't + ' + c + 't^2') + ' (with ' + pfM('t') + ' in years). ' +
          (ask === 'rate' ? 'Find the effective annual rate of interest earned by the fund during year ' + k + ' (from time ' + (k - 1) + ' to time ' + k + '), as a percent to two decimal places.' : 'Find the interest earned during year ' + k + ' (from time ' + (k - 1) + ' to time ' + k + '), to the nearest cent.'),
        answer: ask === 'rate' ? r2(100 * ik) : r2(intr), tol: '0.01', unit: ask === 'rate' ? '%' : 'dollars',
        hints: ['The accumulated value at time ' + pfM('t') + ' is ' + pfM('A(t) = ' + tnum(K, 0) + 'a(t)') + '.', ask === 'rate' ? pfM('i_{' + k + '} = [a(' + k + ')-a(' + (k - 1) + ')]/a(' + (k - 1) + ')') + '.' : 'Interest in year ' + pfM(k) + ' is ' + pfM('A(' + k + ') - A(' + (k - 1) + ')') + '.'],
        why: pfM('a(' + k + ') = ' + fx(a(k), 6)) + ' and ' + pfM('a(' + (k - 1) + ') = ' + fx(a(k - 1), 6)) + '. ' + (ask === 'rate' ? pfM('i_{' + k + '} = (' + fx(a(k), 6) + ' - ' + fx(a(k - 1), 6) + ')/' + fx(a(k - 1), 6) + ' = ' + tpct(ik, 2)) + '.' : 'Interest = ' + usd(K, 0) + ' × (' + fx(a(k), 6) + ' − ' + fx(a(k - 1), 6) + ') = ' + usd(intr) + '.'),
        meta: { kind: kind, b: b, c: c, K: K, k: k, ask: ask },
      });
    }
    if (kind === 'simple-equiv') {
      const rs = pfRate(r, 40, 120), k = r.int(3, 12);
      const i = Math.pow(1 + k * rs, 1 / k) - 1;
      return num({
        prompt: 'A deposit at ' + co + ' earns simple interest at ' + pct(rs, 1) + ' per year for ' + k + ' years. At what annual effective rate of compound interest would the same deposit accumulate to the same amount in ' + k + ' years? Give the rate as a percent to two decimal places.',
        answer: r2(100 * i), tol: '0.01', unit: '%',
        hints: ['Compare the accumulation factors: simple interest gives ' + pfM('1 + ' + k + '(' + fx(rs, 3) + ')') + ' and compound interest gives ' + pfM('(1+i)^{' + k + '}') + '.', 'Set them equal and take the ' + pfOrd(k) + ' root.'],
        why: 'Simple interest accumulates ' + pfM('1 + ' + k + '(' + fx(rs, 3) + ') = ' + fx(1 + k * rs, 4)) + ' per dollar. Setting ' + pfM('(1+i)^{' + k + '} = ' + fx(1 + k * rs, 4)) + ' gives ' + pfM('i = ' + fx(1 + k * rs, 4) + '^{1/' + k + '} - 1 = ' + tpct(i, 2)) + '.',
        meta: { kind: kind, rs: rs, k: k },
      });
    }
    if (kind === 'pv-flows') {
      const i = pfRate(r, 35, 95), ts = [r.int(1, 4), r.int(5, 8), r.int(9, 14)], cf = [r.int(4, 30) * 100, r.int(4, 30) * 100, r.int(4, 30) * 100];
      const pv = sum(cf.map(function (c, k) { return c * Math.pow(1 + i, -ts[k]); })), alt = sum(cf.map(function (c, k) { return c * pfR6(Math.pow(1 + i, -ts[k])); }));
      return num({
        prompt: co + ' owes ' + who + ' ' + pfAnd(cf.map(function (c, k) { return usd(c, 0) + ' in ' + pfYrs(ts[k]); })) + '. At an annual effective rate of ' + pct(i, 1) + ', find the present value of these payments today, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Discount each payment separately: ' + pfM('C\\,v^{t}') + ' with ' + pfM('v = 1/(1+i) = ' + fx(1 / (1 + i), 6)) + '.', 'Add the three present values.'],
        why: cf.map(function (c, k) { return usd(c, 0) + ' × ' + fx(Math.pow(1 + i, -ts[k]), 6) + ' = ' + usd(c * Math.pow(1 + i, -ts[k])); }).join('; ') + '. The total is ' + usd(pv) + '.',
        meta: { kind: kind, i: i, t: ts, cf: cf },
      });
    }
    if (kind === 'time-to-grow') {
      const P = r.pick([2000, 5000, 8000, 10000, 25000]), mult = r.pick([1.5, 2, 2.5, 3]);
      const useD = r.pick([false, true]);
      const rate = useD ? pfRate(r, 30, 90) : pfRate(r, 35, 95);
      const g = useD ? -Math.log(1 - rate) : Math.log(1 + rate);
      const n = Math.log(mult) / g;
      if (n < 3 || n > 40) again();
      return num({
        prompt: who + ' invests ' + usd(P, 0) + ' at ' + co + ' at an annual effective ' + (useD ? 'rate of discount of ' + pct(rate, 1) : 'rate of interest of ' + pct(rate, 1)) + '. After how many years will the fund first reach ' + usd(P * mult, 0) + '? Give the time in years to two decimal places (treat time as continuous).',
        answer: r2(n), tol: '0.01', unit: 'years',
        hints: [useD ? 'An effective discount rate ' + pfM('d') + ' means each year multiplies the fund by ' + pfM('(1-d)^{-1}') + '.' : 'Each year multiplies the fund by ' + pfM('1+i') + '.', 'Solve ' + pfM(pfTrim(mult) + ' = ' + (useD ? '(1-d)^{-n}' : '(1+i)^n')) + ' with logarithms.'],
        why: (useD ? pfM('(1-' + fx(rate, 3) + ')^{-n} = ' + pfTrim(mult) + '\\Rightarrow n = \\dfrac{\\ln ' + pfTrim(mult) + '}{-\\ln(1-' + fx(rate, 3) + ')} = \\dfrac{' + fx(Math.log(mult), 6) + '}{' + fx(g, 6) + '} = ' + fx(n, 2)) : pfM('(1+' + fx(rate, 3) + ')^n = ' + pfTrim(mult) + '\\Rightarrow n = \\dfrac{\\ln ' + pfTrim(mult) + '}{\\ln ' + fx(1 + rate, 3) + '} = \\dfrac{' + fx(Math.log(mult), 6) + '}{' + fx(g, 6) + '} = ' + fx(n, 2))) + ' years.',
        meta: { kind: kind, P: P, mult: mult, rate: rate, useD: useD },
      });
    }
    if (kind === 'accum-table') {
      const b = r.int(50, 90) / 1000, c = r.int(2, 6) / 1000, K = r.pick([2000, 5000, 10000]);
      const a = function (t) { return 1 + b * t + c * t * t; };
      const rows = [];
      for (let k = 1; k <= 4; k++) rows.push([String(k), { v: r2(K * a(k)), tol: 0.01 }, { v: r2(100 * (a(k) - a(k - 1)) / a(k - 1)), tol: 0.01 }]);
      return tb({
        prompt: who + ' deposits ' + usd(K, 0) + ' at time 0 in a fund at ' + co + ' with accumulation function ' + pfM('a(t) = 1 + ' + b + 't + ' + c + 't^2') + '. Complete the table: the fund value at the end of each year to the nearest cent, and the effective annual rate of interest earned during that year as a percent to two decimal places.',
        header: ['End of year k', 'Fund value A(k) (dollars)', 'Rate in year k (%)'], rows: rows,
        hints: ['The value at time ' + pfM('k') + ' is ' + pfM('A(k) = ' + tnum(K, 0) + 'a(k)') + '.', 'The rate in year ' + pfM('k') + ' is ' + pfM('i_k = A(k)/A(k-1) - 1') + ', with ' + pfM('A(0) = ' + tnum(K, 0)) + '.'],
        why: 'For example, ' + pfM('a(1) = ' + fx(a(1), 6)) + ' gives ' + usd(K * a(1)) + ' and ' + pfM('i_1 = ' + tpct(a(1) - 1, 2)) + '; ' + pfM('a(2) = ' + fx(a(2), 6)) + ' gives ' + usd(K * a(2)) + ' and ' + pfM('i_2 = (' + fx(a(2), 6) + ' - ' + fx(a(1), 6) + ')/' + fx(a(1), 6) + ' = ' + tpct(a(2) / a(1) - 1, 2)) + '. The same steps give years 3 and 4.',
        meta: { kind: kind, b: b, c: c, K: K },
      });
    }
    // mc: accumulation over a fractional number of years
    const K = r.pick([2000, 5000, 8000, 12000]), i = pfRate(r, 60, 120), n = r.int(2, 5), f = r.pick([0.25, 0.5, 0.75]), t = n + f;
    const vals = [K * Math.pow(1 + i, t), K * (1 + i * t), K * Math.pow(1 + i, -t), K * Math.pow(1 + i, n + 1), K * Math.pow(1 + i, n)];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: who + ' deposits ' + usd(K, 0) + ' at ' + co + ' at an annual effective rate of ' + pct(i, 1) + '. Interest compounds at every time, including fractional times, so the accumulation function is ' + pfM('(1+i)^t') + '. What is the accumulated value after ' + t + ' years?',
      right: right, wrong: wrong,
      hints: ['With compound interest the exponent is the elapsed time in years, whole or fractional.'],
      why: 'The accumulated value is ' + pfM(tnum(K, 0) + '(1+' + fx(i, 3) + ')^{' + t + '}') + ' = ' + right + '. ' + wrong[0] + ' uses simple interest, ' + pfM(tnum(K, 0) + '(1+it)') + ', which understates compound growth. ' + wrong[1] + ' is the present value ' + pfM(tnum(K, 0) + '(1+i)^{-t}') + ', discounting instead of accumulating. ' + wrong[2] + ' rounds the time up to ' + (n + 1) + ' years, and ' + wrong[3] + ' rounds it down to ' + n + ' years.',
      meta: { kind: kind, K: K, i: i, t: t },
    });
  };

  // ---------- C7-02 Nominal and effective rates, discount, force of interest ----------
  G['C7-02'] = function (r) {
    const kind = r.pick(['nominal-eff', 'equiv-rates', 'force', 'disc-price', 'rates-table', 'eff-mc', 'eff-mc']);
    const co = pfCo(r), who = pfWho(r);
    const mname = { 2: 'semiannually', 4: 'quarterly', 12: 'monthly' };
    if (kind === 'nominal-eff') {
      const m = r.pick([2, 4, 12]), j = pfRate(r, 50, 140), dir = r.pick(['to-eff', 'from-eff', 'to-d']);
      if (dir === 'to-eff') {
        const i = effFromNominal(j, m);
        return num({
          prompt: 'A savings account at ' + co + ' pays a nominal annual rate of ' + pct(j, 1) + ' convertible ' + mname[m] + '. Find the annual effective rate of interest as a percent to two decimal places.',
          answer: r2(100 * i), tol: '0.01', unit: '%',
          hints: ['Interest of ' + pfM('i^{(' + m + ')}/' + m) + ' is credited each ' + (m === 2 ? 'half-year' : m === 4 ? 'quarter' : 'month') + '.', pfM('1+i = (1+i^{(' + m + ')}/' + m + ')^{' + m + '}') + '.'],
          why: pfM('1+i = (1+' + fx(j, 3) + '/' + m + ')^{' + m + '} = ' + fx(1 + i, 6)) + ', so ' + pfM('i = ' + tpct(i, 2)) + '.',
          meta: { kind: kind, dir: dir, j: j, m: m },
        });
      }
      if (dir === 'from-eff') {
        const i = pfRate(r, 50, 140), jm = nominalFromEff(i, m);
        return num({
          prompt: 'A loan at ' + co + ' charges an annual effective rate of ' + pct(i, 1) + '. Find the equivalent nominal annual rate convertible ' + mname[m] + ', as a percent to two decimal places.',
          answer: r2(100 * jm), tol: '0.01', unit: '%',
          hints: ['Equivalent rates give the same accumulation over a year: ' + pfM('(1+i^{(' + m + ')}/' + m + ')^{' + m + '} = 1+i') + '.', 'Solve for ' + pfM('i^{(' + m + ')}') + '.'],
          why: pfM('i^{(' + m + ')} = ' + m + '[(1+i)^{1/' + m + '} - 1] = ' + m + '[' + fx(Math.pow(1 + i, 1 / m), 6) + ' - 1] = ' + tpct(jm, 2)) + '.',
          meta: { kind: kind, dir: dir, i: i, m: m },
        });
      }
      const d = effFromNominal(j, m) / (1 + effFromNominal(j, m));
      return num({
        prompt: 'A savings account at ' + co + ' pays a nominal annual rate of interest of ' + pct(j, 1) + ' convertible ' + mname[m] + '. Find the equivalent annual effective rate of discount, as a percent to two decimal places.',
        answer: r2(100 * d), tol: '0.01', unit: '%',
        hints: ['First find the annual effective rate of interest ' + pfM('i = (1+i^{(' + m + ')}/' + m + ')^{' + m + '}-1') + '.', 'Then ' + pfM('d = i/(1+i)') + ', which is the same as ' + pfM('d = 1 - v') + '.'],
        why: pfM('i = (1+' + fx(j, 3) + '/' + m + ')^{' + m + '} - 1 = ' + tpct(effFromNominal(j, m), 4)) + ' and ' + pfM('d = i/(1+i) = ' + tpct(d, 2)) + '.',
        meta: { kind: kind, dir: dir, j: j, m: m },
      });
    }
    if (kind === 'equiv-rates') {
      const m = r.pick([2, 4, 12]), p = r.pick([2, 4, 12]);
      if (p === m) again();
      const dm = pfRate(r, 40, 110);
      const i = effFromNominalD(dm, m), ip = nominalFromEff(i, p);
      return num({
        prompt: 'A discount note at ' + co + ' is quoted at a nominal annual rate of discount of ' + pct(dm, 1) + ' convertible ' + mname[m] + '. Find the equivalent nominal annual rate of interest convertible ' + mname[p] + ', as a percent to two decimal places.',
        answer: r2(100 * ip), tol: '0.01', unit: '%',
        hints: ['Convert to the annual effective rate first: ' + pfM('1+i = (1-d^{(' + m + ')}/' + m + ')^{-' + m + '}') + '.', 'Then ' + pfM('i^{(' + p + ')} = ' + p + '[(1+i)^{1/' + p + '}-1]') + '.'],
        why: pfM('1+i = (1-' + fx(dm, 3) + '/' + m + ')^{-' + m + '} = ' + fx(1 + i, 6)) + ', so ' + pfM('i = ' + tpct(i, 4)) + '. Then ' + pfM('i^{(' + p + ')} = ' + p + '[' + fx(1 + i, 6) + '^{1/' + p + '} - 1] = ' + tpct(ip, 2)) + '.',
        meta: { kind: kind, dm: dm, m: m, p: p },
      });
    }
    if (kind === 'force') {
      const a0 = r.int(20, 60) / 1000, b0 = r.int(2, 8) / 1000, t1 = r.int(0, 3), t2 = t1 + r.int(3, 8), K = r.pick([2000, 5000, 10000, 20000]);
      const ex = a0 * (t2 - t1) + b0 * (t2 * t2 - t1 * t1) / 2, av = K * Math.exp(ex), alt = K * Math.exp(roundTo(ex, 5));
      return num({
        prompt: who + ' deposits ' + usd(K, 0) + ' at ' + co + ' at time ' + t1 + ' (in years). The force of interest at time ' + pfM('t') + ' is ' + pfM('\\delta_t = ' + a0 + ' + ' + b0 + 't') + '. Find the accumulated value at time ' + t2 + ', to the nearest cent.',
        answer: r2(av), tol: pfTolM(av, alt), unit: 'dollars',
        hints: ['The accumulation from time ' + pfM('t_1') + ' to ' + pfM('t_2') + ' is ' + pfM('\\exp\\left(\\int_{t_1}^{t_2}\\delta_t\\,dt\\right)') + '.', pfM('\\int_{' + t1 + '}^{' + t2 + '}(' + a0 + '+' + b0 + 't)\\,dt = ' + a0 + '(' + (t2 - t1) + ') + ' + b0 + '(' + t2 + '^2-' + t1 + '^2)/2') + '.'],
        why: 'The integral is ' + pfM(fx(ex, 6)) + ', so the accumulation factor is ' + pfM('e^{' + fx(ex, 6) + '} = ' + fx(Math.exp(ex), 6)) + ' and the accumulated value is ' + usd(K, 0) + ' × ' + fx(Math.exp(ex), 6) + ' = ' + usd(av) + '.',
        meta: { kind: kind, a0: a0, b0: b0, t1: t1, t2: t2, K: K },
      });
    }
    if (kind === 'disc-price') {
      const m = r.pick([2, 4, 12]), dm = pfRate(r, 40, 100), n = r.int(2, 6), F = r.pick([5000, 10000, 25000, 50000]);
      const pr = F * Math.pow(1 - dm / m, m * n), alt = F * pfR6(Math.pow(1 - dm / m, m * n));
      return num({
        prompt: co + ' sells a zero-coupon note that pays ' + usd(F, 0) + ' in ' + n + ' years. The price is set using a nominal annual rate of discount of ' + pct(dm, 1) + ' convertible ' + mname[m] + '. Find the price today, to the nearest cent.',
        answer: r2(pr), tol: pfTolM(pr, alt), unit: 'dollars',
        hints: ['With a nominal discount rate ' + pfM('d^{(' + m + ')}') + ', each ' + (m === 2 ? 'half-year' : m === 4 ? 'quarter' : 'month') + ' multiplies the value by ' + pfM('1-d^{(' + m + ')}/' + m) + ' when discounting.', 'There are ' + m * n + ' such periods in ' + n + ' years.'],
        why: pfM('P = ' + tnum(F, 0) + '(1-' + fx(dm, 3) + '/' + m + ')^{' + m * n + '} = ' + tnum(F, 0) + '(' + fx(1 - dm / m, 6) + ')^{' + m * n + '} = ' + tnum(pr, 2)) + ', so the price is ' + usd(pr) + '.',
        meta: { kind: kind, m: m, dm: dm, n: n, F: F },
      });
    }
    if (kind === 'rates-table') {
      const i = pfRate(r, 40, 120);
      const rows = [['Annual effective interest rate i', pfPct(i)],
        ['Nominal interest rate i^(2), convertible semiannually', { v: r2(100 * nominalFromEff(i, 2)), tol: 0.01 }],
        ['Nominal interest rate i^(4), convertible quarterly', { v: r2(100 * nominalFromEff(i, 4)), tol: 0.01 }],
        ['Nominal interest rate i^(12), convertible monthly', { v: r2(100 * nominalFromEff(i, 12)), tol: 0.01 }],
        ['Annual effective discount rate d', { v: r2(100 * dOf(i)), tol: 0.01 }],
        ['Nominal discount rate d^(4), convertible quarterly', { v: r2(100 * 4 * (1 - Math.pow(1 + i, -1 / 4))), tol: 0.01 }],
        ['Force of interest delta', { v: r2(100 * deltaOf(i)), tol: 0.01 }]];
      return tb({
        prompt: 'At ' + co + ', the annual effective rate of interest is ' + pct(i, 1) + '. Fill in each equivalent rate as a percent to two decimal places.',
        header: ['Rate', 'Value (%)'], rows: rows,
        hints: ['Equivalent rates give the same accumulation over a year. Nominal interest: ' + pfM('i^{(m)} = m[(1+i)^{1/m}-1]') + '; discount: ' + pfM('d = i/(1+i)') + ' and ' + pfM('d^{(m)} = m[1-(1+i)^{-1/m}]') + '.', 'The force of interest is ' + pfM('\\delta = \\ln(1+i)') + '.'],
        why: pfM('i^{(2)} = ' + tpct(nominalFromEff(i, 2), 2)) + ', ' + pfM('i^{(4)} = ' + tpct(nominalFromEff(i, 4), 2)) + ', ' + pfM('i^{(12)} = ' + tpct(nominalFromEff(i, 12), 2)) + ', ' + pfM('d = ' + fx(i, 3) + '/' + fx(1 + i, 3) + ' = ' + tpct(dOf(i), 2)) + ', ' + pfM('d^{(4)} = 4[1-(' + fx(1 + i, 3) + ')^{-1/4}] = ' + tpct(4 * (1 - Math.pow(1 + i, -1 / 4)), 2)) + ' and ' + pfM('\\delta = \\ln ' + fx(1 + i, 3) + ' = ' + tpct(deltaOf(i), 2)) + '.',
        meta: { kind: kind, i: i },
      });
    }
    // mc: nominal versus effective
    const m = r.pick([2, 4, 12]), j = r.int(80, 160) / 1000;
    const vals = [effFromNominal(j, m), j, Math.exp(j) - 1, effFromNominalD(j, m), nominalFromEff(j, m)];
    if (!spread(vals, 0.003)) again();
    const right = pct(vals[0], 2), wrong = vals.slice(1).map(function (x) { return pct(x, 2); });
    return mc(r, {
      prompt: 'A credit union deposit at ' + co + ' pays a nominal annual interest rate of ' + pct(j, 1) + ' convertible ' + mname[m] + '. What is the annual effective rate of interest?',
      right: right, wrong: wrong,
      hints: ['Interest is credited ' + m + ' times a year at ' + pfM('i^{(' + m + ')}/' + m) + ' each time. Compound it over a year.'],
      why: pfM('i = (1+' + fx(j, 3) + '/' + m + ')^{' + m + '} - 1 = ' + tpct(vals[0], 2)) + '. ' + wrong[0] + ' is the nominal rate itself, ignoring the compounding within the year. ' + wrong[1] + ' treats the nominal rate as a force of interest, ' + pfM('e^{j}-1') + '. ' + wrong[2] + ' uses the discount formula ' + pfM('(1-d^{(m)}/m)^{-m}-1') + ' on an interest rate. ' + wrong[3] + ' converts in the wrong direction, treating the rate as an effective rate and finding the nominal rate that matches it.',
      meta: { kind: kind, j: j, m: m },
    });
  };

  // ---------- C7-03 Equations of value, yield rates, solving for time and rate ----------
  G['C7-03'] = function (r) {
    const kind = r.pick(['single-payment', 'solve-x', 'yield-rate', 'time-to-target', 'pv-table', 'compare-mc', 'compare-mc']);
    const who = pfWho(r), co = pfCo(r);
    if (kind === 'single-payment' || kind === 'compare-mc') {
      const i = pfRate(r, 40, 100), t1 = r.int(1, 3), t2 = t1 + r.int(2, 4), T = t2 + r.int(2, 5), D1 = r.int(5, 40) * 100, D2 = r.int(5, 40) * 100;
      const key = D1 * Math.pow(1 + i, T - t1) + D2 * Math.pow(1 + i, T - t2);
      const prompt = who + ' owes ' + co + ' ' + usd(D1, 0) + ' due in ' + pfYrs(t1) + ' and ' + usd(D2, 0) + ' due in ' + pfYrs(t2) + ', and wants to settle both debts with one payment in ' + pfYrs(T) + '. At an annual effective rate of ' + pct(i, 1);
      if (kind === 'single-payment') {
        const alt = D1 * pfR6(Math.pow(1 + i, T - t1)) + D2 * pfR6(Math.pow(1 + i, T - t2));
        return num({
          prompt: prompt + ', find the amount of that single payment, to the nearest cent.',
          answer: r2(key), tol: pfTolM(key, alt), unit: 'dollars',
          hints: ['Choose the date of the new payment, time ' + T + ', as the comparison date and accumulate each debt to it.', pfM('X = D_1(1+i)^{' + T + '-' + t1 + '} + D_2(1+i)^{' + T + '-' + t2 + '}') + '.'],
          why: 'At time ' + T + ', ' + usd(D1, 0) + ' has accumulated for ' + pfYrs(T - t1) + ' and ' + usd(D2, 0) + ' for ' + pfYrs(T - t2) + ': ' + pfM('X = ' + tnum(D1, 0) + '(' + fx(1 + i, 3) + ')^{' + (T - t1) + '} + ' + tnum(D2, 0) + '(' + fx(1 + i, 3) + ')^{' + (T - t2) + '} = ' + tnum(key, 2)) + '. The single payment is ' + usd(key) + '.',
          meta: { kind: kind, i: i, t1: t1, t2: t2, T: T, D1: D1, D2: D2 },
        });
      }
      const vals = [key, D1 * Math.pow(1 + i, -t1) + D2 * Math.pow(1 + i, -t2), D1 + D2, D1 * Math.pow(1 + i, t1 - T) + D2 * Math.pow(1 + i, t2 - T), D1 * (1 + i * (T - t1)) + D2 * (1 + i * (T - t2))];
      if (!spread(vals)) again();
      const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
      return mc(r, {
        prompt: prompt + ', what is the amount of that single payment?',
        right: right, wrong: wrong,
        hints: ['The payment is made at time ' + T + ', so the debts must be moved to that date. Is each debt earlier or later than time ' + T + '?'],
        why: 'Both debts fall due before time ' + T + ', so each is accumulated: ' + pfM(tnum(D1, 0) + '(1+i)^{' + (T - t1) + '} + ' + tnum(D2, 0) + '(1+i)^{' + (T - t2) + '}') + ' comes to ' + right + '. ' + wrong[0] + ' is the present value at time 0, never moved to time ' + T + '. ' + wrong[1] + ' adds the debts with no interest. ' + wrong[2] + ' discounts each debt back from its due date instead of accumulating it forward to time ' + T + ', the wrong direction. ' + wrong[3] + ' accumulates with simple interest instead of compound interest.',
        meta: { kind: kind, i: i, t1: t1, t2: t2, T: T, D1: D1, D2: D2 },
      });
    }
    if (kind === 'solve-x') {
      const i = pfRate(r, 40, 100), L = r.int(10, 80) * 500, a = r.int(2, 4), b = a + r.int(2, 4), mult = r.pick([2, 3]);
      const X = L / (Math.pow(1 + i, -a) + mult * Math.pow(1 + i, -b)), alt = L / (pfR6(Math.pow(1 + i, -a)) + mult * pfR6(Math.pow(1 + i, -b)));
      return num({
        prompt: who + ' borrows ' + usd(L, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ' and agrees to repay it with a payment of ' + pfM('X') + ' at the end of year ' + a + ' and a payment of ' + pfM(mult + 'X') + ' at the end of year ' + b + '. Find ' + pfM('X') + ', to the nearest cent.',
        answer: r2(X), tol: pfTolM(X, alt), unit: 'dollars',
        hints: ['At the loan date, the loan equals the present value of the repayments: ' + pfM(tnum(L, 0) + ' = Xv^{' + a + '} + ' + mult + 'Xv^{' + b + '}') + '.', 'Factor out ' + pfM('X') + ' and divide.'],
        why: pfM(tnum(L, 0) + ' = X[v^{' + a + '} + ' + mult + 'v^{' + b + '}] = X[' + fx(Math.pow(1 + i, -a), 6) + ' + ' + mult + '(' + fx(Math.pow(1 + i, -b), 6) + ')] = X(' + fx(Math.pow(1 + i, -a) + mult * Math.pow(1 + i, -b), 6) + ')') + ', so ' + pfM('X = ' + tnum(L, 0) + '/' + fx(Math.pow(1 + i, -a) + mult * Math.pow(1 + i, -b), 6) + ' = ' + tnum(X, 2)) + '.',
        meta: { kind: kind, i: i, L: L, a: a, b: b, mult: mult },
      });
    }
    if (kind === 'yield-rate') {
      const t1 = r.int(1, 3), t2 = t1 + r.int(1, 4), C1 = r.int(4, 30) * 100, C2 = r.int(4, 30) * 100, i0 = r.int(30, 140) / 1000;
      const P = r2(C1 * Math.pow(1 + i0, -t1) + C2 * Math.pow(1 + i0, -t2));
      const y = pfBisect(function (i) { return C1 * Math.pow(1 + i, -t1) + C2 * Math.pow(1 + i, -t2) - P; }, 0, 1);
      return num({
        prompt: who + ' invests ' + usd(P) + ' at ' + co + ' in a contract that returns ' + usd(C1, 0) + ' at the end of year ' + t1 + ' and ' + usd(C2, 0) + ' at the end of year ' + t2 + '. Find the annual effective yield rate, as a percent to two decimal places.',
        answer: r2(100 * y), tol: '0.01', unit: '%',
        hints: ['The yield rate ' + pfM('i') + ' makes the present value of the returns equal the investment: ' + pfM(tnum(P, 2) + ' = ' + tnum(C1, 0) + 'v^{' + t1 + '} + ' + tnum(C2, 0) + 'v^{' + t2 + '}') + '.', 'Solve numerically (a financial calculator, or trial and error): try rates and adjust until the present value of the returns is ' + usd(P) + '.'],
        why: 'Solving ' + pfM(tnum(P, 2) + ' = ' + tnum(C1, 0) + '(1+i)^{-' + t1 + '} + ' + tnum(C2, 0) + '(1+i)^{-' + t2 + '}') + ' numerically gives ' + pfM('i = ' + tpct(y, 2)) + '. Check: ' + usd(C1, 0) + ' × ' + fx(Math.pow(1 + y, -t1), 6) + ' + ' + usd(C2, 0) + ' × ' + fx(Math.pow(1 + y, -t2), 6) + ' = ' + usd(C1 * Math.pow(1 + y, -t1) + C2 * Math.pow(1 + y, -t2)) + '.',
        meta: { kind: kind, P: P, t1: t1, t2: t2, C1: C1, C2: C2 },
      });
    }
    if (kind === 'time-to-target') {
      const P = r.pick([3000, 5000, 8000, 12000]), mult = r.pick([1.4, 1.6, 1.8, 2.2, 2.5]), i = pfRate(r, 35, 95);
      const T = P * mult, n = Math.log(T / P) / Math.log(1 + i);
      if (n < 3 || n > 30) again();
      return num({
        prompt: who + ' puts ' + usd(P, 0) + ' into an account at ' + co + ' that earns an annual effective rate of ' + pct(i, 1) + ' and wants it to grow to ' + usd(T, 0) + '. How many years does it take? Give the time in years to two decimal places.',
        answer: r2(n), tol: '0.01', unit: 'years',
        hints: ['Solve ' + pfM(tnum(P, 0) + '(1+i)^n = ' + tnum(T, 0)) + ' for ' + pfM('n') + ' using logarithms.', pfM('n = \\ln(' + fx(mult, 1) + ')/\\ln(1+i)') + '.'],
        why: pfM('(1+' + fx(i, 3) + ')^n = ' + fx(mult, 1) + '\\ \\Rightarrow\\ n = \\dfrac{\\ln ' + fx(mult, 1) + '}{\\ln ' + fx(1 + i, 3) + '} = \\dfrac{' + fx(Math.log(mult), 6) + '}{' + fx(Math.log(1 + i), 6) + '} = ' + fx(n, 2)) + ' years.',
        meta: { kind: kind, P: P, T: T, i: i },
      });
    }
    // pv-table
    const i = pfRate(r, 40, 100), ts = [1, 3, 5, 8].map(function (t) { return t + r.int(0, 1); }), cf = ts.map(function () { return r.int(5, 40) * 100; });
    const pvs = cf.map(function (c, k) { return c * Math.pow(1 + i, -ts[k]); });
    const rows = ts.map(function (t, k) { return [String(t), fmtc(cf[k], 0), { v: r2(pvs[k]), tol: 0.01 }]; });
    rows.push(['Total', fmtc(sum(cf), 0), { v: r2(sum(pvs)), tol: 0.02 }]);
    return tb({
      prompt: co + ' expects the following payments. At an annual effective rate of ' + pct(i, 1) + ', fill in the present value of each payment at time 0 (to the nearest cent) and the total present value. Compute each from the stated rate without rounding the discount factors.',
      header: ['Time (years)', 'Payment (dollars)', 'Present value (dollars)'], rows: rows,
      hints: ['Each present value is ' + pfM('C(1+i)^{-t}') + '.', 'The total is the sum of the four present values, which is the value of the equation of value at time 0.'],
      why: cf.map(function (c, k) { return usd(c, 0) + ' × ' + fx(Math.pow(1 + i, -ts[k]), 6) + ' = ' + usd(pvs[k]); }).join('; ') + '. The total present value is ' + usd(sum(pvs)) + '.',
      meta: { kind: kind, i: i, t: ts, cf: cf },
    });
  };

  // ---------- C7-04 Level annuities ----------
  G['C7-04'] = function (r) {
    const kind = r.pick(['loan-payment', 'accum-due', 'deferred', 'solve-n', 'perpetuity', 'factor-table', 'deferred-mc', 'deferred-mc']);
    const who = pfWho(r), co = pfCo(r);
    const i = pfRate(r, 35, 95);
    if (kind === 'loan-payment') {
      const L = r.int(10, 80) * 1000, n = r.int(5, 25);
      const P = L / aImm(n, i), alt = L / pfR6(aImm(n, i));
      return num({
        prompt: who + ' borrows ' + usd(L, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ' and repays it with level payments at the end of each year for ' + n + ' years. Find the annual payment, to the nearest cent.',
        answer: r2(P), tol: pfTolM(P, alt), unit: 'dollars',
        hints: ['The loan is the present value of an annuity-immediate: ' + pfM('L = P\\,a_{' + pfAngl(n) + '}') + '.', pfM('a_{' + pfAngl(n) + '} = (1-v^{' + n + '})/i') + '.'],
        why: pfM('a_{' + pfAngl(n) + '} = (1-1.' + String(Math.round(i * 1000)).padStart(3, '0') + '^{-' + n + '})/' + fx(i, 3) + ' = ' + fx(aImm(n, i), 6)) + ', so ' + pfM('P = ' + tnum(L, 0) + '/' + fx(aImm(n, i), 6) + ' = ' + tnum(P, 2)) + ', or ' + usd(P) + ' a year.',
        meta: { kind: kind, L: L, n: n, i: i },
      });
    }
    if (kind === 'accum-due') {
      const P = r.int(4, 30) * 100, n = r.int(8, 30);
      const av = P * sDue(n, i), alt = P * pfR6(sDue(n, i));
      return num({
        prompt: who + ' deposits ' + usd(P, 0) + ' at the start of each year for ' + n + ' years into a retirement account at ' + co + ' earning an annual effective rate of ' + pct(i, 1) + '. Find the account balance at the end of year ' + n + ', immediately after the interest for the year is credited, to the nearest cent.',
        answer: r2(av), tol: pfTolM(av, alt), unit: 'dollars',
        hints: ['Deposits at the start of each year form an annuity-due; the balance at the end of year ' + n + ' is its accumulated value ' + pfM('P\\,\\ddot{s}_{' + pfAngl(n) + '}') + '.', pfM('\\ddot{s}_{' + pfAngl(n) + '} = (1+i)s_{' + pfAngl(n) + '} = [(1+i)^{' + n + '}-1]/d') + '.'],
        why: 'With ' + pfM('d = ' + fx(dOf(i), 6)) + ', ' + pfM('\\ddot{s}_{' + pfAngl(n) + '} = ((1+' + fx(i, 3) + ')^{' + n + '}-1)/d = ' + fx(sDue(n, i), 6)) + ', so the balance is ' + usd(P, 0) + ' × ' + fx(sDue(n, i), 6) + ' = ' + usd(av) + '.',
        meta: { kind: kind, P: P, n: n, i: i },
      });
    }
    if (kind === 'deferred') {
      const P = r.int(8, 40) * 100, k = r.int(3, 12), m = r.int(8, 25);
      const pv = P * aImm(m, i) * Math.pow(1 + i, -k), alt = P * pfR6(aImm(m, i)) * pfR6(Math.pow(1 + i, -k));
      return num({
        prompt: who + ' will receive ' + usd(P, 0) + ' at the end of each year for ' + m + ' years from ' + co + ', with the first payment at the end of year ' + (k + 1) + '. Find the present value today at an annual effective rate of ' + pct(i, 1) + ', to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['The annuity-immediate of ' + m + ' payments, valued one period before its first payment, is at time ' + k + '.', pfM('PV = P\\,a_{' + pfAngl(m) + '}\\,v^{' + k + '}') + '.'],
        why: 'Just before the first payment, at time ' + k + ', the value is ' + usd(P, 0) + ' × ' + fx(aImm(m, i), 6) + ' = ' + usd(P * aImm(m, i)) + ', where ' + pfM('a_{' + pfAngl(m) + '} = ' + fx(aImm(m, i), 6)) + '. Discounting ' + pfYrs(k) + ': ' + usd(P * aImm(m, i)) + ' × ' + fx(Math.pow(1 + i, -k), 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, P: P, k: k, m: m, i: i },
      });
    }
    if (kind === 'solve-n') {
      const L = r.int(10, 60) * 1000, P = Math.round(L * i * r.int(14, 30) / 10 / 100) * 100;
      if (P <= L * i * 1.1) again();
      const n = -Math.log(1 - L * i / P) / Math.log(1 + i), nf = Math.floor(n);
      if (n - nf < 0.08 || n - nf > 0.92 || nf < 3) again();
      return num({
        prompt: who + ' borrows ' + usd(L, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ' and repays it with payments of ' + usd(P, 0) + ' at the end of each year, followed by a smaller final payment one year after the last full payment. How many full payments of ' + usd(P, 0) + ' are made?',
        answer: nf, tol: '0', unit: 'payments',
        hints: ['Solve ' + pfM(tnum(L, 0) + ' = ' + tnum(P, 0) + '\\,a_{' + pfAngl('n') + '}') + ' for ' + pfM('n') + '; it will not be a whole number.', pfM('a_{' + pfAngl('n') + '} = (1-v^n)/i') + ' gives ' + pfM('v^n = 1 - Li/P') + '.'],
        why: pfM('a_{' + pfAngl('n') + '} = ' + tnum(L, 0) + '/' + tnum(P, 0) + ' = ' + fx(L / P, 6)) + ', so ' + pfM('v^n = 1 - ' + fx(i, 3) + '(' + fx(L / P, 6) + ') = ' + fx(1 - L * i / P, 6)) + ' and ' + pfM('n = -\\ln(' + fx(1 - L * i / P, 6) + ')/\\ln(' + fx(1 + i, 3) + ') = ' + fx(n, 4)) + '. So ' + nf + ' full payments are made, and the final smaller payment follows.',
        meta: { kind: kind, L: L, P: P, i: i },
      });
    }
    if (kind === 'perpetuity') {
      const P = r.int(10, 60) * 500, f = r.int(1, 8), due = r.pick([false, true]);
      // payments of P forever: first at the end of year f (immediate form deferred f-1 years)
      const pv = P / i * Math.pow(1 + i, -(f - 1));
      return num({
        prompt: co + ' wants to endow a scholarship that pays ' + usd(P, 0) + ' at the end of each year forever, with the first payment at the end of year ' + f + '. At an annual effective rate of ' + pct(i, 1) + ', find the amount that must be deposited today, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, P / i * pfR6(Math.pow(1 + i, -(f - 1)))), unit: 'dollars',
        hints: ['A perpetuity-immediate pays at the end of each year, starting one year after the date at which it is valued, and is worth ' + pfM('P/i') + ' there.', f === 1 ? 'Here the first payment is one year from today, so no deferral is needed.' : 'Here that date is the end of year ' + (f - 1) + ', so discount ' + pfM('P/i') + ' back ' + pfYrs(f - 1) + '.'],
        why: 'At time ' + (f - 1) + ' the perpetuity is worth ' + usd(P, 0) + '/' + fx(i, 3) + ' = ' + usd(P / i) + '. ' + (f === 1 ? 'That time is today, so the deposit is ' + usd(pv) + '.' : 'Discounting ' + pfYrs(f - 1) + ' gives ' + usd(P / i) + ' × ' + fx(Math.pow(1 + i, -(f - 1)), 6) + ' = ' + usd(pv) + '.'),
        meta: { kind: kind, P: P, f: f, i: i },
      });
    }
    if (kind === 'factor-table') {
      const ns = [r.int(5, 12), r.int(15, 30)];
      const rows = ns.map(function (n) {
        return [String(n), { v: r4(aImm(n, i)), tol: 0.0001 }, { v: r4(aDue(n, i)), tol: 0.0001 }, { v: r4(sImm(n, i)), tol: 0.0001 }, { v: r4(sDue(n, i)), tol: 0.0001 }];
      });
      return tb({
        prompt: 'At an annual effective rate of ' + pct(i, 1) + ', fill in the value of an annuity of 1 per year for ' + ns[0] + ' years and for ' + ns[1] + ' years, to four decimal places.',
        header: ['Number of payments n', 'Present value, payments at year ends', 'Present value, payments at year starts', 'Accumulated value at time n, payments at year ends', 'Accumulated value at time n, payments at year starts'], rows: rows,
        hints: ['Annuity-immediate: ' + pfM('a_{' + pfAngl('n') + '} = (1-v^n)/i') + ' and ' + pfM('s_{' + pfAngl('n') + '} = ((1+i)^n-1)/i') + '.', 'The annuity-due factors are the immediate factors times ' + pfM('1+i') + ': ' + pfM('\\ddot{a}_{' + pfAngl('n') + '} = (1+i)a_{' + pfAngl('n') + '}') + ' and ' + pfM('\\ddot{s}_{' + pfAngl('n') + '} = (1+i)s_{' + pfAngl('n') + '}') + '.'],
        why: ns.map(function (n) { return 'For ' + pfM('n = ' + n) + ': ' + pfM('a_{' + pfAngl(n) + '} = ' + f4(aImm(n, i)) + ',\\ \\ddot{a}_{' + pfAngl(n) + '} = ' + f4(aDue(n, i)) + ',\\ s_{' + pfAngl(n) + '} = ' + f4(sImm(n, i)) + ',\\ \\ddot{s}_{' + pfAngl(n) + '} = ' + f4(sDue(n, i))); }).join('. ') + '.',
        meta: { kind: kind, i: i, ns: ns },
      });
    }
    // mc: a deferred annuity
    const P = r.int(8, 40) * 100, k = r.int(3, 10), m = r.int(8, 20);
    const vals = [P * aImm(m, i) * Math.pow(1 + i, -k), P * aImm(m, i) * Math.pow(1 + i, -(k + 1)), P * aImm(m, i) * Math.pow(1 + i, -(k - 1)), P * m * Math.pow(1 + i, -k), P * aImm(k + m, i)];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: co + ' will pay ' + who + ' ' + usd(P, 0) + ' at the end of each year for ' + m + ' years, with the first payment at the end of year ' + (k + 1) + '. At an annual effective rate of ' + pct(i, 1) + ', what is the present value today of these payments?',
      right: right, wrong: wrong,
      hints: ['The ' + m + ' payments form an annuity-immediate. At what time is it valued by the formula ' + pfM('a_{' + pfAngl(m) + '}') + '?'],
      why: 'The annuity-immediate formula values the payments one period before the first one, which is time ' + k + '. So ' + pfM('PV = P\\,a_{' + pfAngl(m) + '}\\,v^{' + k + '}') + ' = ' + right + '. ' + wrong[0] + ' discounts ' + (k + 1) + ' years, as if the first payment came at the end of year ' + (k + 2) + '. ' + wrong[1] + ' discounts only ' + (k - 1) + ' years. ' + wrong[2] + ' counts the ' + m + ' payments at face value, ' + pfM(m + 'P') + ', with no interest, and discounts only the deferral. ' + wrong[3] + ' is the value of ' + (k + m) + ' payments with none deferred.',
      meta: { kind: kind, P: P, k: k, m: m, i: i },
    });
  };

  // ---------- C7-05 Annuities payable more or less often than interest is convertible; continuous annuities ----------
  G['C7-05'] = function (r) {
    const kind = r.pick(['mthly-nominal', 'every-k-years', 'continuous', 'mthly-effective', 'mthly-table', 'frequency-mc', 'frequency-mc']);
    const who = pfWho(r), co = pfCo(r);
    if (kind === 'mthly-nominal') {
      const P = r.int(2, 12) * 50, n = r.int(3, 20), j = pfRate(r, 50, 100);
      const pv = P * aImm(12 * n, j / 12), alt = P * pfR6(aImm(12 * n, j / 12));
      return num({
        prompt: who + ' takes ' + pfA(n) + ' ' + n + '-year car loan from ' + co + ' at a nominal annual rate of ' + pct(j, 1) + ' convertible monthly and repays it with payments of ' + usd(P, 0) + ' at the end of each month. Find the amount borrowed, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Payments and interest conversion are both monthly, so work with the monthly rate ' + pfM('j = i^{(12)}/12 = ' + fx(j / 12, 6)) + ' and ' + pfM(12 * n) + ' payments.', 'The amount borrowed is the present value ' + pfM('P\\,a_{' + pfAngl(12 * n) + '\\,j}') + '.'],
        why: pfM('j = ' + fx(j, 3) + '/12 = ' + fx(j / 12, 6)) + ', and ' + pfM('a_{' + pfAngl(12 * n) + '\\,j} = (1-(1+j)^{-' + 12 * n + '})/j = ' + fx(aImm(12 * n, j / 12), 6)) + '. The amount borrowed is ' + usd(P, 0) + ' × ' + fx(aImm(12 * n, j / 12), 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, P: P, n: n, j: j },
      });
    }
    if (kind === 'every-k-years') {
      const k = r.pick([2, 3, 4, 5]), cnt = r.int(4, 10), N = k * cnt, P = r.int(4, 30) * 100, i = pfRate(r, 40, 90);
      const pv = P * aImm(N, i) / sImm(k, i), alt = P * pfR6(aImm(N, i)) / pfR6(sImm(k, i));
      return num({
        prompt: 'A trust at ' + co + ' pays ' + usd(P, 0) + ' at the end of every ' + pfOrd(k) + ' year for ' + N + ' years (so ' + cnt + ' payments, the first at the end of year ' + k + '). At an annual effective rate of ' + pct(i, 1) + ', find the present value today, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Find the level payment ' + pfM('R') + ' made at the end of every year that is equivalent to ' + usd(P, 0) + ' at the end of every ' + k + ' years: ' + pfM('R\\,s_{' + pfAngl(k) + '} = ' + tnum(P, 0)) + '.', 'Then the present value is ' + pfM('R\\,a_{' + pfAngl(N) + '}') + '.'],
        why: pfM('R = ' + tnum(P, 0) + '/s_{' + pfAngl(k) + '} = ' + tnum(P, 0) + '/' + fx(sImm(k, i), 6) + ' = ' + tnum(P / sImm(k, i), 4)) + ', and ' + pfM('a_{' + pfAngl(N) + '} = ' + fx(aImm(N, i), 6)) + ', so the present value is ' + usd(P / sImm(k, i), 4) + ' × ' + fx(aImm(N, i), 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, k: k, N: N, P: P, i: i },
      });
    }
    if (kind === 'continuous') {
      const R = r.int(4, 40) * 500, n = r.int(5, 25), i = pfRate(r, 40, 90), dl = Math.log(1 + i);
      const pv = R * (1 - Math.exp(-dl * n)) / dl, alt = R * (1 - pfR6(Math.exp(-dl * n))) / pfR6(dl);
      return num({
        prompt: co + ' pays a pension that is modeled as a continuous payment stream at a rate of ' + usd(R, 0) + ' per year for ' + n + ' years. At an annual effective interest rate of ' + pct(i, 1) + ', find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['A continuous annuity of ' + pfM('R') + ' per year has present value ' + pfM('R\\,\\bar{a}_{' + pfAngl(n) + '}') + ', with ' + pfM('\\bar{a}_{' + pfAngl(n) + '} = (1-v^{' + n + '})/\\delta') + '.', 'The force of interest is ' + pfM('\\delta = \\ln(1+i) = ' + fx(dl, 6)) + '.'],
        why: pfM('\\delta = \\ln ' + fx(1 + i, 3) + ' = ' + fx(dl, 6)) + ' and ' + pfM('\\bar{a}_{' + pfAngl(n) + '} = (1-' + fx(Math.pow(1 + i, -n), 6) + ')/' + fx(dl, 6) + ' = ' + fx((1 - Math.pow(1 + i, -n)) / dl, 6)) + '. The present value is ' + usd(R, 0) + ' × ' + fx((1 - Math.pow(1 + i, -n)) / dl, 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, R: R, n: n, i: i },
      });
    }
    if (kind === 'mthly-effective') {
      const P = r.int(2, 14) * 50, n = r.int(3, 15), i = pfRate(r, 40, 90), jm = Math.pow(1 + i, 1 / 12) - 1;
      const pv = P * aImm(12 * n, jm), alt = P * aImm(12 * n, roundTo(jm, 7));
      return num({
        prompt: who + ' will receive ' + usd(P, 0) + ' at the end of each month for ' + n + ' years from an annuity issued by ' + co + '. The annual effective rate of interest is ' + pct(i, 1) + '. Find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['The effective monthly rate is ' + pfM('j = (1+i)^{1/12}-1') + '; use it with ' + pfM(12 * n) + ' monthly payments.', pfM('PV = P\\,a_{' + pfAngl(12 * n) + '\\,j}') + '. (Equivalently ' + pfM('12P\\,a^{(12)}_{' + pfAngl(n) + '}') + ' with ' + pfM('a^{(12)}_{' + pfAngl(n) + '} = a_{' + pfAngl(n) + '}\\,i/i^{(12)}') + '.)'],
        why: pfM('j = ' + fx(1 + i, 3) + '^{1/12} - 1 = ' + fx(jm, 7)) + ', and ' + pfM('a_{' + pfAngl(12 * n) + '\\,j} = (1-(1+j)^{-' + 12 * n + '})/j = ' + fx(aImm(12 * n, jm), 6)) + '. The present value is ' + usd(P, 0) + ' × ' + fx(aImm(12 * n, jm), 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, P: P, n: n, i: i },
      });
    }
    if (kind === 'mthly-table') {
      const i = pfRate(r, 40, 90), n = r.int(8, 25);
      const rows = [2, 4, 12].map(function (m) {
        const im = nominalFromEff(i, m);
        return [String(m), { v: r2(100 * im), tol: 0.01 }, { v: r4(aImm(n, i) * i / im), tol: 0.0001 }];
      });
      return tb({
        prompt: 'At an annual effective rate of ' + pct(i, 1) + ', ' + pfM('a_{' + pfAngl(n) + '} = ' + f4(aImm(n, i))) + '. For an annuity lasting ' + n + ' years that pays 1 per year in ' + pfM('m') + ' equal installments, one at the end of each ' + pfM('1/m') + ' of a year, fill in the equivalent nominal rate ' + pfM('i^{(m)}') + ' as a percent to two decimal places and the present value ' + pfM('a^{(m)}_{' + pfAngl(n) + '}') + ' to four decimal places.',
        header: ['m (payments per year)', 'Nominal rate i^(m) (%)', 'Present value of the annuity a^(m)'], rows: rows,
        hints: [pfM('i^{(m)} = m[(1+i)^{1/m}-1]') + '.', pfM('a^{(m)}_{' + pfAngl(n) + '} = \\dfrac{i}{i^{(m)}}\\,a_{' + pfAngl(n) + '}') + '.'],
        why: [2, 4, 12].map(function (m) { const im = nominalFromEff(i, m); return 'For ' + pfM('m = ' + m) + ': ' + pfM('i^{(' + m + ')} = ' + tpct(im, 2)) + ' and ' + pfM('a^{(' + m + ')}_{' + pfAngl(n) + '} = ' + fx(i, 3) + '(' + f4(aImm(n, i)) + ')/' + fx(im, 6) + ' = ' + f4(aImm(n, i) * i / im)); }).join('. ') + '.',
        meta: { kind: kind, i: i, n: n },
      });
    }
    // mc: monthly payments
    const P = r.int(2, 12) * 50, n = r.int(5, 20), i = pfRate(r, 50, 100), jm = Math.pow(1 + i, 1 / 12) - 1, dl = Math.log(1 + i);
    const vals = [P * aImm(12 * n, jm), 12 * P * aImm(n, i), P * aImm(12 * n, i / 12), P * aImm(12 * n, i), 12 * P * aDue(n, i)];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: co + ' pays ' + who + ' ' + usd(P, 0) + ' at the end of each month for ' + n + ' years. At an annual effective rate of ' + pct(i, 1) + ', what is the present value of the payments?',
      right: right, wrong: wrong,
      hints: ['Payments are monthly, so the interest rate per period must be the effective monthly rate equivalent to the annual effective rate.'],
      why: pfM('j = (1+i)^{1/12}-1 = ' + fx(jm, 7)) + ' and ' + pfM('PV = P\\,a_{' + pfAngl(12 * n) + '\\,j}') + ' = ' + right + '. ' + wrong[0] + ' pays the year\'s ' + usd(12 * P, 0) + ' at the end of each year, which delays the money. ' + wrong[1] + ' divides the annual effective rate by 12 as if it were a nominal rate convertible monthly. ' + wrong[2] + ' uses the annual effective rate ' + pct(i, 1) + ' as the rate for each month. ' + wrong[3] + ' pays the year\'s ' + usd(12 * P, 0) + ' at the start of each year, which is too early.',
      meta: { kind: kind, P: P, n: n, i: i },
    });
  };

  // ---------- C7-06 Varying annuities ----------
  G['C7-06'] = function (r) {
    const kind = r.pick(['increasing', 'arithmetic', 'decreasing', 'geometric', 'perpetuity', 'pv-table', 'geometric-mc', 'geometric-mc']);
    const who = pfWho(r), co = pfCo(r);
    const i = pfRate(r, 40, 95);
    if (kind === 'increasing') {
      const P = r.int(2, 20) * 50, n = r.int(5, 20);
      const pv = P * Ia(n, i), alt = P * pfR6(Ia(n, i));
      return num({
        prompt: co + ' pays a benefit of ' + usd(P, 0) + ' at the end of year 1, ' + usd(2 * P, 0) + ' at the end of year 2, and so on, increasing by ' + usd(P, 0) + ' each year, with the last payment of ' + usd(n * P, 0) + ' at the end of year ' + n + '. At an annual effective rate of ' + pct(i, 1) + ', find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Payments ' + pfM('P, 2P, \\ldots, nP') + ' with ' + pfM('P = \\$' + tnum(P, 0)) + ' and ' + pfM('n = ' + n) + ' at the end of the years form ' + pfM('P\\,(Ia)_{' + pfAngl(n) + '}') + '.', pfM('(Ia)_{' + pfAngl(n) + '} = (\\ddot{a}_{' + pfAngl(n) + '} - nv^n)/i') + '.'],
        why: pfM('\\ddot{a}_{' + pfAngl(n) + '} = ' + fx(aDue(n, i), 6) + ',\\ nv^n = ' + fx(n * Math.pow(1 + i, -n), 6)) + ', so ' + pfM('(Ia)_{' + pfAngl(n) + '} = (' + fx(aDue(n, i), 6) + ' - ' + fx(n * Math.pow(1 + i, -n), 6) + ')/' + fx(i, 3) + ' = ' + fx(Ia(n, i), 6)) + '. The present value is ' + usd(P, 0) + ' × ' + fx(Ia(n, i), 6) + ' = ' + usd(pv) + '.',
        meta: { kind: kind, P: P, n: n, i: i },
      });
    }
    if (kind === 'arithmetic') {
      const n = r.int(6, 20), F = r.int(10, 40) * 100, up = r.pick([true, false]);
      const G0 = up ? r.int(2, 10) * 20 : -r.int(2, 8) * 10;
      if (F + (n - 1) * G0 <= 0) again();
      const base = (aImm(n, i) - n * Math.pow(1 + i, -n)) / i;
      const pv = F * aImm(n, i) + G0 * base, alt = F * pfR6(aImm(n, i)) + G0 * pfR6(base);
      return num({
        prompt: co + ' pays ' + who + ' ' + pfA(n) + ' ' + n + '-year annuity with the first payment of ' + usd(F, 0) + ' at the end of year 1, and each later payment ' + (up ? usd(G0, 0) + ' larger' : usd(-G0, 0) + ' smaller') + ' than the one before (the last payment is at the end of year ' + n + '). At an annual effective rate of ' + pct(i, 1) + ', find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Split the payments into a level part ' + pfM('F = \\$' + tnum(F, 0)) + ' (the first payment) and an arithmetic part ' + pfM('0, G, 2G, \\ldots, (n-1)G') + ' with ' + pfM('G = ' + pfSign(G0) + '\\$' + tnum(Math.abs(G0), 0)) + ' and ' + pfM('n = ' + n) + '.', pfM('PV = F\\,a_{' + pfAngl(n) + '} + G\\,\\dfrac{a_{' + pfAngl(n) + '}-nv^n}{i}') + ' (with ' + pfM('G') + ' negative for a decreasing sequence).'],
        why: pfM('a_{' + pfAngl(n) + '} = ' + fx(aImm(n, i), 6)) + ' and ' + pfM('(a_{' + pfAngl(n) + '}-nv^n)/i = ' + fx(base, 6)) + '. So ' + pfM('PV = ' + tnum(F, 0) + '(' + fx(aImm(n, i), 6) + ') ' + (G0 < 0 ? '-' : '+') + ' ' + Math.abs(G0) + '(' + fx(base, 6) + ') = ' + tnum(pv, 2)) + ', or ' + usd(pv) + '.',
        meta: { kind: kind, n: n, F: F, G: G0, i: i },
      });
    }
    if (kind === 'decreasing') {
      const P = r.int(2, 20) * 50, n = r.int(5, 15);
      const av = P * Da(n, i) * Math.pow(1 + i, n), alt = P * pfR6(Da(n, i)) * pfR6(Math.pow(1 + i, n));
      return num({
        prompt: who + ' deposits ' + usd(n * P, 0) + ' at the end of year 1, ' + usd((n - 1) * P, 0) + ' at the end of year 2, and so on, with each deposit ' + usd(P, 0) + ' smaller than the one before, until a final deposit of ' + usd(P, 0) + ' at the end of year ' + n + '. The account at ' + co + ' earns an annual effective rate of ' + pct(i, 1) + '. Find the account balance at the end of year ' + n + ', to the nearest cent.',
        answer: r2(av), tol: pfTolM(av, alt), unit: 'dollars',
        hints: ['The deposits ' + pfM('nP, (n-1)P, \\ldots, P') + ' have present value ' + pfM('P\\,(Da)_{' + pfAngl(n) + '}') + ', where ' + pfM('(Da)_{' + pfAngl(n) + '} = (n - a_{' + pfAngl(n) + '})/i') + '.', 'Accumulate the present value ' + n + ' years: multiply by ' + pfM('(1+i)^{' + n + '}') + '.'],
        why: pfM('(Da)_{' + pfAngl(n) + '} = (' + n + ' - ' + fx(aImm(n, i), 6) + ')/' + fx(i, 3) + ' = ' + fx(Da(n, i), 6)) + '. Present value ' + usd(P, 0) + ' × ' + fx(Da(n, i), 6) + ' = ' + usd(P * Da(n, i)) + ', and the balance at the end of year ' + n + ' is ' + usd(P * Da(n, i)) + ' × ' + fx(Math.pow(1 + i, n), 6) + ' = ' + usd(av) + '.',
        meta: { kind: kind, P: P, n: n, i: i },
      });
    }
    if (kind === 'geometric') {
      const n = r.int(6, 25), F = r.int(10, 60) * 100, g = r.int(15, 60) / 1000;
      if (Math.abs(g - i) < 0.005) again();
      const q = (1 + g) / (1 + i), pv = F * (1 - Math.pow(q, n)) / (i - g), alt = F * (1 - pfR6(Math.pow(q, n))) / (i - g);
      return num({
        prompt: 'A pension at ' + co + ' pays ' + usd(F, 0) + ' at the end of year 1, and each later payment is ' + pct(g, 1) + ' larger than the one before, for ' + n + ' years in all (the last payment is at the end of year ' + n + '). At an annual effective rate of ' + pct(i, 1) + ', find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['The payments are ' + pfM('F, F(1+g), F(1+g)^2, \\ldots') + ', a geometric progression.', pfM('PV = F\\,\\dfrac{1-\\left(\\frac{1+g}{1+i}\\right)^n}{i-g}') + '.'],
        why: pfM('\\dfrac{1+g}{1+i} = \\dfrac{' + fx(1 + g, 3) + '}{' + fx(1 + i, 3) + '} = ' + fx(q, 6)) + ', so ' + pfM('PV = ' + tnum(F, 0) + '\\times\\dfrac{1-' + fx(Math.pow(q, n), 6) + '}{' + fx(i - g, 3) + '} = ' + tnum(pv, 2)) + '. The present value is ' + usd(pv) + '.',
        meta: { kind: kind, n: n, F: F, g: g, i: i },
      });
    }
    if (kind === 'perpetuity') {
      const mode = r.pick(['arith', 'geo']);
      if (mode === 'arith') {
        const P = r.int(2, 20) * 50, pv = P * (1 + i) / (i * i);
        return num({
          prompt: co + ' establishes a fund that pays ' + usd(P, 0) + ' at the end of year 1, ' + usd(2 * P, 0) + ' at the end of year 2, ' + usd(3 * P, 0) + ' at the end of year 3, and so on, increasing by ' + usd(P, 0) + ' each year forever. At an annual effective rate of ' + pct(i, 1) + ', find the amount needed today, to the nearest cent.',
          answer: r2(pv), tol: '0.01', unit: 'dollars',
          hints: ['The present value of the increasing perpetuity-immediate is ' + pfM('P\\,(Ia)_{\\infty}') + ', with ' + pfM('(Ia)_\\infty = \\dfrac{1}{id} = \\dfrac{1+i}{i^2}') + '.'],
          why: pfM('(Ia)_\\infty = (1+' + fx(i, 3) + ')/' + fx(i, 3) + '^2 = ' + fx((1 + i) / (i * i), 4)) + ', so the amount is ' + usd(P, 0) + ' × ' + fx((1 + i) / (i * i), 4) + ' = ' + usd(pv) + '.',
          meta: { kind: kind, mode: mode, P: P, i: i },
        });
      }
      const F = r.int(10, 60) * 100, g = r.int(10, Math.round(i * 1000) - 8) / 1000;
      if (g <= 0 || i - g < 0.008) again();
      const pv = F / (i - g);
      return num({
        prompt: co + ' sets up a perpetual payment stream with ' + usd(F, 0) + ' at the end of year 1 and each later payment ' + pct(g, 1) + ' larger than the one before, forever. At an annual effective rate of ' + pct(i, 1) + ', find the present value, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, pv), unit: 'dollars',
        hints: ['A geometric perpetuity converges when ' + pfM('g<i') + ': ' + pfM('PV = F/(i-g)') + '.'],
        why: pfM('PV = F/(i-g) = ' + tnum(F, 0) + '/(' + fx(i, 3) + '-' + fx(g, 3) + ') = ' + tnum(pv, 2)) + ', or ' + usd(pv) + '.',
        meta: { kind: kind, mode: mode, F: F, g: g, i: i },
      });
    }
    if (kind === 'pv-table') {
      const F = r.int(10, 40) * 100, G0 = r.int(2, 10) * 50, n = 4;
      const pays = [0, 1, 2, 3].map(function (k) { return F + k * G0; });
      const pvs = pays.map(function (p, k) { return p * Math.pow(1 + i, -(k + 1)); });
      const rows = pays.map(function (p, k) { return [String(k + 1), { v: p, tol: 0.01 }, { v: r2(pvs[k]), tol: 0.01 }]; });
      rows.push(['Total', '', { v: r2(sum(pvs)), tol: 0.02 }]);
      return tb({
        prompt: co + ' pays ' + who + ' an annuity for ' + n + ' years. The first payment, at the end of year 1, is ' + usd(F, 0) + ', and each later payment is ' + usd(G0, 0) + ' larger than the one before. At an annual effective rate of ' + pct(i, 1) + ', fill in each payment and its present value (to the nearest cent), then the total present value.',
        header: ['End of year', 'Payment (dollars)', 'Present value (dollars)'], rows: rows,
        hints: ['Payment ' + pfM('k') + ' is ' + pfM('F + (k-1)G') + ' with ' + pfM('F = \\$' + tnum(F, 0)) + ' and ' + pfM('G = \\$' + tnum(G0, 0)) + '.', 'Discount payment ' + pfM('k') + ' by ' + pfM('v^k') + ' and add the four present values.'],
        why: pays.map(function (p, k) { return 'Year ' + (k + 1) + ': ' + usd(p, 0) + ' × ' + fx(Math.pow(1 + i, -(k + 1)), 6) + ' = ' + usd(pvs[k]); }).join('; ') + '. The total is ' + usd(sum(pvs)) + ' (the same as ' + pfM(tnum(F, 0) + 'a_{' + pfAngl(n) + '} + ' + G0 + '(a_{' + pfAngl(n) + '}-' + n + 'v^{' + n + '})/i') + ').',
        meta: { kind: kind, F: F, G: G0, i: i },
      });
    }
    // mc: geometric annuity
    const n = r.int(8, 20), F = r.int(10, 50) * 100, g = r.int(15, 50) / 1000;
    if (Math.abs(g - i) < 0.008) again();
    const q = (1 + g) / (1 + i);
    const vals = [F * (1 - Math.pow(q, n)) / (i - g), F * aImm(n, i), F * aImm(n, i - g), F * (1 - Math.pow(q, n)) / (i + g), F * (1 + g) * (1 - Math.pow(q, n)) / (i - g)];
    if (i - g <= 0.01 || !spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: co + ' pays ' + who + ' ' + usd(F, 0) + ' at the end of year 1, with each later payment ' + pct(g, 1) + ' larger than the one before, for ' + n + ' years. At an annual effective rate of ' + pct(i, 1) + ', what is the present value of the payments?',
      right: right, wrong: wrong,
      hints: ['The ratio of successive payments is ' + pfM('1+g') + ', so each discounted payment is ' + pfM('\\frac{1+g}{1+i}') + ' times the previous one.'],
      why: 'With ' + pfM('F = \\$' + tnum(F, 0)) + ' and ' + pfM('g = ' + fx(g, 3)) + ', ' + pfM('PV = F\\,\\dfrac{1-((1+g)/(1+i))^{' + n + '}}{i-g}') + ' = ' + right + '. ' + wrong[0] + ' ignores the growth and treats the payments as level. ' + wrong[1] + ' uses ' + pfM('a_{' + pfAngl(n) + '}') + ' at the rate ' + pfM('i-g') + ' instead of the proper ratio. ' + wrong[2] + ' puts ' + pfM('i+g') + ' in the denominator, a sign error. ' + wrong[3] + ' starts the progression with a first payment of ' + pfM('F(1+g)') + ' instead of ' + pfM('F') + '.',
      meta: { kind: kind, n: n, F: F, g: g, i: i },
    });
  };


  // ---------- C7-07 Loans: amortization ----------
  G['C7-07'] = function (r) {
    const kind = r.pick(['balance', 'principal-portion', 'total-interest', 'final-payment', 'schedule-table', 'interest-mc', 'interest-mc']);
    const who = pfWho(r), co = pfCo(r);
    const i = pfRate(r, 40, 95), L = r.int(10, 90) * 1000, n = r.int(8, 25), k = r.int(3, n - 3);
    const P = L / aImm(n, i), Pr = r2(P);
    const bal = function (j) { return P * aImm(n - j, i); };
    const loanTxt = who + ' borrows ' + usd(L, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ', to be repaid with ' + n + ' level payments at the end of each year.';
    if (kind === 'balance') {
      const alt = Pr * aImm(n - k, i);
      return num({
        prompt: loanTxt + ' Find the outstanding loan balance immediately after the payment at the end of year ' + k + ', to the nearest cent.',
        answer: r2(bal(k)), tol: pfTolM(bal(k), alt), unit: 'dollars',
        hints: ['Find the level payment ' + pfM('P = L/a_{' + pfAngl(n) + '}') + ' first.', 'Prospectively, the balance is the present value of the ' + (n - k) + ' remaining payments: ' + pfM('B_{' + k + '} = P\\,a_{' + pfAngl(n - k) + '}') + '.'],
        why: pfM('P = ' + tnum(L, 0) + '/' + fx(aImm(n, i), 6) + ' = ' + tnum(P, 2)) + '. The ' + (n - k) + ' remaining payments have present value ' + pfM('B_{' + k + '} = P\\,a_{' + pfAngl(n - k) + '} = ' + tnum(P, 2) + '(' + fx(aImm(n - k, i), 6) + ') = ' + tnum(bal(k), 2)) + '. (Retrospectively, ' + pfM('\\$' + tnum(L, 0) + '(1+i)^{' + k + '}') + ' minus the accumulated value of the payments made gives the same value.)',
        meta: { kind: kind, L: L, n: n, i: i, k: k },
      });
    }
    if (kind === 'principal-portion') {
      const pk = P * Math.pow(1 + i, -(n - k + 1)), alt = Pr * pfR6(Math.pow(1 + i, -(n - k + 1)));
      return num({
        prompt: loanTxt + ' Find the amount of principal repaid by the payment at the end of year ' + k + ', to the nearest cent.',
        answer: r2(pk), tol: pfTolM(pk, alt), unit: 'dollars',
        hints: ['The principal repaid in payment ' + pfM('t') + ' is ' + pfM('P\\,v^{n-t+1}') + ', or the payment minus ' + pfM('i') + ' times the previous balance.', 'First find ' + pfM('P = L/a_{' + pfAngl(n) + '}') + '.'],
        why: pfM('P = ' + tnum(P, 2)) + '. The principal repaid in payment ' + k + ' is ' + pfM('P\\,v^{' + (n - k + 1) + '} = ' + tnum(P, 2) + '(' + fx(Math.pow(1 + i, -(n - k + 1)), 6) + ') = ' + tnum(pk, 2)) + '. Check: interest ' + usd(i * bal(k - 1)) + ' on the previous balance ' + usd(bal(k - 1)) + ' leaves ' + usd(P) + ' − ' + usd(i * bal(k - 1)) + ' = ' + usd(pk) + '.',
        meta: { kind: kind, L: L, n: n, i: i, k: k },
      });
    }
    if (kind === 'total-interest') {
      const ti = k * P - (L - bal(k)), alt = k * Pr - (L - Pr * aImm(n - k, i));
      return num({
        prompt: loanTxt + ' Find the total interest paid in the first ' + k + ' payments, to the nearest cent.',
        answer: r2(ti), tol: pfTolM(ti, alt), unit: 'dollars',
        hints: ['Total paid in ' + k + ' payments is ' + pfM(k + 'P') + ', of which the part that reduced the principal is ' + pfM('L - B_{' + k + '}') + '.', 'The rest is interest.'],
        why: pfM('P = ' + tnum(P, 2)) + ' and ' + pfM('B_{' + k + '} = P\\,a_{' + pfAngl(n - k) + '} = ' + tnum(bal(k), 2)) + '. Principal repaid: ' + usd(L) + ' − ' + usd(bal(k)) + ' = ' + usd(L - bal(k)) + '. Payments total ' + k + ' × ' + usd(P) + ' = ' + usd(k * P) + ', so interest is ' + usd(ti) + '.',
        meta: { kind: kind, L: L, n: n, i: i, k: k },
      });
    }
    if (kind === 'final-payment') {
      const Lq = r.int(10, 60) * 1000, Pq = Math.round(Lq * i * r.int(14, 30) / 10 / 100) * 100;
      if (Pq <= Lq * i * 1.1) again();
      const nn = -Math.log(1 - Lq * i / Pq) / Math.log(1 + i), nf = Math.floor(nn);
      if (nn - nf < 0.08 || nn - nf > 0.92 || nf < 3) again();
      const fin = (Lq * Math.pow(1 + i, nf) - Pq * sImm(nf, i)) * (1 + i);
      return num({
        prompt: who + ' borrows ' + usd(Lq, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ' and pays ' + usd(Pq, 0) + ' at the end of each year for as many years as needed, then a smaller final payment one year after the last full payment. Find the final payment, to the nearest cent.',
        answer: r2(fin), tol: '0.01', unit: 'dollars',
        hints: ['Find the number of full payments ' + pfM('n') + ' from ' + pfM('a_{' + pfAngl('n') + '} \\le L/P') + ' (round down).', 'The final payment is the balance after the last full payment, grown one year: ' + pfM('(L(1+i)^n - P\\,s_{' + pfAngl('n') + '})(1+i)') + '.'],
        why: pfM('n = -\\ln(1 - Li/P)/\\ln(1+i) = ' + fx(nn, 4)) + ', so there are ' + nf + ' full payments. The balance after them is ' + usd(Lq, 0) + ' × ' + fx(Math.pow(1 + i, nf), 6) + ' − ' + usd(Pq, 0) + ' × ' + fx(sImm(nf, i), 6) + ' = ' + usd(Lq * Math.pow(1 + i, nf) - Pq * sImm(nf, i)) + '. One more year of interest gives the final payment ' + usd(fin) + '.',
        meta: { kind: kind, L: Lq, P: Pq, i: i },
      });
    }
    if (kind === 'schedule-table') {
      let B = L; const rows = [];
      for (let t = 1; t <= 4; t++) {
        const it = r2(i * B), pr = roundTo(Pr - it, 2), nb = roundTo(B - pr, 2);
        rows.push([String(t), { v: it, tol: 0.02 }, { v: pr, tol: 0.02 }, { v: nb, tol: 0.02 }]);
        B = nb;
      }
      return tb({
        prompt: loanTxt + ' The level payment, to the nearest cent, is ' + usd(Pr) + '. Complete the first four rows of the amortization schedule, rounding each entry to the nearest cent and carrying the rounded balance forward.',
        header: ['Year', 'Interest (dollars)', 'Principal repaid (dollars)', 'Balance after payment (dollars)'], rows: rows,
        hints: ['Interest in a year is ' + pfM('i') + ' times the balance at the start of the year.', 'Principal repaid is the payment minus the interest; the new balance is the old balance minus the principal repaid.'],
        why: rows.map(function (rw, t) { return 'Year ' + (t + 1) + ': interest ' + usd(rw[1].v) + ', principal ' + usd(rw[2].v) + ', balance ' + usd(rw[3].v); }).join('; ') + '.',
        meta: { kind: kind, L: L, n: n, i: i, P: Pr },
      });
    }
    // mc: the interest in a payment
    const vals = [i * bal(k - 1), i * bal(k), i * L, P - i * bal(k - 1), P * i];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: loanTxt + ' How much of the payment at the end of year ' + k + ' is interest?',
      right: right, wrong: wrong,
      hints: ['Interest accrues on the balance outstanding during the year, that is, the balance just after the previous payment.'],
      why: pfM('P = ' + tnum(P, 2)) + ' and ' + pfM('B_{' + (k - 1) + '} = P\\,a_{' + pfAngl(n - k + 1) + '} = ' + tnum(bal(k - 1), 2)) + ', so the interest is ' + pfM(fx(i, 3) + '\\times' + tnum(bal(k - 1), 2)) + ' = ' + right + '. ' + wrong[0] + ' charges interest on the balance after payment ' + k + ', one year too late. ' + wrong[1] + ' charges interest on the original loan, as if nothing had been repaid. ' + wrong[2] + ' is the principal repaid, not the interest. ' + wrong[3] + ' takes ' + pfM('i') + ' times the payment.',
      meta: { kind: kind, L: L, n: n, i: i, k: k },
    });
  };

  // ---------- C7-08 Sinking funds, refinancing, varying payments ----------
  G['C7-08'] = function (r) {
    const kind = r.pick(['sf-cost', 'sf-yield', 'sf-net', 'refinance', 'varying-balance', 'sf-table', 'sf-mc', 'sf-mc']);
    const who = pfWho(r), co = pfCo(r);
    const i = pfRate(r, 60, 110), j = pfRate(r, 30, Math.round(i * 1000) - 15), L = r.int(10, 80) * 1000, n = r.int(6, 20);
    if (j <= 0.02) again();
    const D = L / sImm(n, j);
    const sfTxt = who + ' borrows ' + usd(L, 0) + ' from ' + co + ' for ' + n + ' years at an annual effective rate of ' + pct(i, 1) + ', paying the interest at the end of each year. To repay the principal, the borrower makes level deposits at the end of each year into a sinking fund earning an annual effective rate of ' + pct(j, 1) + ', which will exactly accumulate to ' + usd(L, 0) + ' at the end of year ' + n + '.';
    if (kind === 'sf-cost') {
      const alt = L * i + L / pfR6(sImm(n, j));
      return num({
        prompt: sfTxt + ' Find the total amount paid out each year (interest plus sinking fund deposit), to the nearest cent.',
        answer: r2(L * i + D), tol: pfTolM(L * i + D, alt), unit: 'dollars',
        hints: ['Annual interest is ' + pfM('Li') + '. The deposit ' + pfM('D') + ' satisfies ' + pfM('D\\,s_{' + pfAngl(n) + '\\,j} = L') + ', where ' + pfM('j = ' + fx(j, 3)) + ' is the sinking fund rate.', 'Total outlay is ' + pfM('Li + L/s_{' + pfAngl(n) + '\\,j}') + '.'],
        why: 'Interest: ' + usd(L, 0) + ' × ' + fx(i, 3) + ' = ' + usd(L * i) + '. Deposit: with ' + pfM('j = ' + fx(j, 3)) + ', ' + pfM('s_{' + pfAngl(n) + '\\,j} = ' + fx(sImm(n, j), 6)) + ', so ' + usd(L, 0) + '/' + fx(sImm(n, j), 6) + ' = ' + usd(D) + '. Total ' + usd(L * i + D) + ' a year.',
        meta: { kind: kind, L: L, n: n, i: i, j: j },
      });
    }
    if (kind === 'sf-yield') {
      const out = L * i + r2(D);
      const y = pfBisect(function (x) { return out * aImm(n, x) - L; }, 0.0001, 1);
      return num({
        prompt: sfTxt + ' The yearly outlay (interest plus deposit) is ' + usd(out) + '. Find the annual effective yield rate the borrower actually pays on the loan, as a percent to two decimal places.',
        answer: r2(100 * y), tol: '0.01', unit: '%',
        hints: ['Treat the yearly outlay as the payment of an ordinary loan: ' + pfM(tnum(L, 0) + ' = ' + tnum(out, 2) + '\\,a_{' + pfAngl(n) + '\\,y}') + '.', 'Solve for ' + pfM('y') + ' numerically; it will be above ' + pct(i, 1) + ', because the sinking fund earns less than the loan costs.'],
        why: pfM('a_{' + pfAngl(n) + '\\,y} = ' + tnum(L, 0) + '/' + tnum(out, 2) + ' = ' + fx(L / out, 6)) + ' gives ' + pfM('y = ' + tpct(y, 4)) + ', which is more than ' + pct(i, 1) + '.',
        meta: { kind: kind, L: L, n: n, out: out },
      });
    }
    if (kind === 'sf-net') {
      const k = r.int(3, n - 2), fund = D * sImm(k, j), alt = r2(D) * sImm(k, j);
      return num({
        prompt: sfTxt + ' Find the net amount of the debt (the loan minus the sinking fund balance) immediately after the deposit at the end of year ' + k + ', to the nearest cent.',
        answer: r2(L - fund), tol: pfTolM(L - fund, L - alt), unit: 'dollars',
        hints: ['The sinking fund earns ' + pfM('j = ' + fx(j, 3)) + '. The deposit is ' + pfM('D = L/s_{' + pfAngl(n) + '\\,j}') + ', and the fund after ' + k + ' deposits is ' + pfM('D\\,s_{' + pfAngl(k) + '\\,j}') + '.', 'Net debt = loan − fund balance.'],
        why: pfM('D = ' + tnum(L, 0) + '/' + fx(sImm(n, j), 6) + ' = ' + tnum(D, 2)) + '. The fund holds ' + pfM('D\\,s_{' + pfAngl(k) + '\\,j} = ' + tnum(D, 2) + '(' + fx(sImm(k, j), 6) + ') = ' + tnum(fund, 2)) + ', so the net debt is ' + usd(L) + ' − ' + usd(fund) + ' = ' + usd(L - fund) + '.',
        meta: { kind: kind, L: L, n: n, j: j, k: k },
      });
    }
    if (kind === 'refinance') {
      const P = L / aImm(n, i), k = r.int(2, n - 3), n2 = r.int(5, 20), i2 = pfRate(r, 35, Math.round(i * 1000) - 10);
      if (i2 <= 0.03) again();
      const B = P * aImm(n - k, i), P2 = B / aImm(n2, i2), alt = (r2(P) * aImm(n - k, i)) / pfR6(aImm(n2, i2));
      return num({
        prompt: who + ' borrows ' + usd(L, 0) + ' from ' + co + ' at an annual effective rate of ' + pct(i, 1) + ', to be repaid with ' + n + ' level payments at the end of each year. Right after the payment at the end of year ' + k + ', the borrower refinances the outstanding balance with a new loan at an annual effective rate of ' + pct(i2, 1) + ', repaid with ' + n2 + ' level payments at the end of each year. Find the new annual payment, to the nearest cent.',
        answer: r2(P2), tol: pfTolM(P2, alt), unit: 'dollars',
        hints: ['The new loan equals the outstanding balance after payment ' + k + ': ' + pfM('B_{' + k + '} = P\\,a_{' + pfAngl(n - k) + '}') + '.', 'The new payment is ' + pfM('B_{' + k + '}/a_{' + pfAngl(n2) + '\\,i_2}') + ', where ' + pfM('i_2 = ' + tpct(i2, 1)) + ' is the rate on the new loan.'],
        why: pfM('P = ' + tnum(P, 2)) + ' and ' + pfM('B_{' + k + '} = ' + tnum(P, 2) + '(' + fx(aImm(n - k, i), 6) + ') = ' + tnum(B, 2)) + '. The new payment is ' + pfM(tnum(B, 2) + '/' + fx(aImm(n2, i2), 6) + ' = ' + tnum(P2, 2)) + '.',
        meta: { kind: kind, L: L, n: n, i: i, k: k, n2: n2, i2: i2 },
      });
    }
    if (kind === 'varying-balance') {
      const F = r.int(10, 40) * 100, G0 = r.int(2, 10) * 50, nn = r.int(6, 15), k = r.int(2, nn - 3);
      let b = 0;
      for (let t = k + 1; t <= nn; t++) b += (F + (t - 1) * G0) * Math.pow(1 + i, -(t - k));
      const m = nn - k, first = F + k * G0, base = (aImm(m, i) - m * Math.pow(1 + i, -m)) / i;
      const alt = first * pfR6(aImm(m, i)) + G0 * pfR6(base);
      return num({
        prompt: co + ' makes a loan to ' + who + ' at an annual effective rate of ' + pct(i, 1) + '. The loan is repaid with payments at the end of each year for ' + nn + ' years: ' + usd(F, 0) + ' at the end of year 1, and each later payment is ' + usd(G0, 0) + ' larger than the one before. Find the outstanding balance immediately after the payment at the end of year ' + k + ', to the nearest cent.',
        answer: r2(b), tol: pfTolM(b, alt), unit: 'dollars',
        hints: ['The balance is the present value of the remaining ' + m + ' payments. The first remaining payment is ' + pfM('\\$' + tnum(F, 0) + ' + ' + k + '(\\$' + tnum(G0, 0) + ') = \\$' + tnum(first, 0)) + '.', 'Value the remaining payments as an arithmetic annuity: ' + pfM('\\$' + tnum(first, 0) + '\\,a_{' + pfAngl(m) + '} + \\$' + tnum(G0, 0) + '(a_{' + pfAngl(m) + '} - ' + m + 'v^{' + m + '})/i') + '.'],
        why: 'The ' + m + ' remaining payments start at ' + usd(first, 0) + ' and rise by ' + usd(G0, 0) + ': ' + pfM(tnum(first, 0) + '\\,a_{' + pfAngl(m) + '} + ' + tnum(G0, 0) + '\\,(a_{' + pfAngl(m) + '}-' + m + 'v^{' + m + '})/i = ' + tnum(first, 0) + '(' + fx(aImm(m, i), 6) + ') + ' + tnum(G0, 0) + '(' + fx(base, 6) + ') = ' + tnum(b, 2)) + '.',
        meta: { kind: kind, F: F, G: G0, n: nn, i: i, k: k },
      });
    }
    if (kind === 'sf-table') {
      const Dr = r2(D); let bal = 0; const rows = [];
      for (let t = 1; t <= 4; t++) {
        const it = r2(j * bal), nb = roundTo(bal + it + Dr, 2);
        rows.push([String(t), { v: it, tol: 0.02 }, { v: nb, tol: 0.02 }]);
        bal = nb;
      }
      return tb({
        prompt: sfTxt + ' The yearly deposit, to the nearest cent, is ' + usd(Dr) + '. Complete the first four rows of the sinking fund schedule, rounding each entry to the nearest cent and carrying the rounded balance forward.',
        header: ['Year', 'Interest earned by the fund (dollars)', 'Fund balance after deposit (dollars)'], rows: rows,
        hints: ['Interest earned in a year is ' + pfM('j') + ' times the balance at the start of the year (the deposit comes at the end).', 'New balance = old balance + interest + deposit.'],
        why: rows.map(function (rw, t) { return 'Year ' + (t + 1) + ': interest ' + usd(rw[1].v) + ', balance ' + usd(rw[2].v); }).join('; ') + '. In year 1 the fund has no balance to earn interest, so the first balance is the deposit.',
        meta: { kind: kind, L: L, n: n, j: j, D: Dr },
      });
    }
    // mc: sinking fund outlay
    const vals = [L * i + D, L / aImm(n, i), L * i, L / sImm(n, j), L * (i + 1 / n)];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: sfTxt + ' What is the total amount paid out each year, interest plus sinking fund deposit?',
      right: right, wrong: wrong,
      hints: ['The yearly cost has two parts: the interest on the full loan, and the deposit that grows at the fund\'s own rate.'],
      why: 'Interest ' + usd(L * i) + ' plus the deposit ' + pfM('L/s_{' + pfAngl(n) + '\\,j}') + ' = ' + usd(D) + ' gives ' + right + '. ' + wrong[0] + ' is the level payment of an ordinary amortized loan at ' + pct(i, 1) + ', which ignores the sinking fund. ' + wrong[1] + ' is the interest alone, with the sinking fund deposit forgotten. ' + wrong[2] + ' is the deposit alone, with the interest forgotten. ' + wrong[3] + ' assumes the fund earns no interest, so the deposit is ' + pfM('L/n') + '.',
      meta: { kind: kind, L: L, n: n, i: i, j: j },
    });
  };

  // ---------- C7-09 Bonds ----------
  function pfBondPrice(F, rc, C, y, n) { return F * rc * aImm(n, y) + C * Math.pow(1 + y, -n); }
  G['C7-09'] = function (r) {
    const kind = r.pick(['price', 'book-value', 'amortization', 'yield', 'schedule-table', 'price-mc', 'price-mc']);
    const co = pfCo(r);
    const F = r.pick([1000, 5000, 10000]), yrs = r.int(4, 15), n = 2 * yrs;
    const cr = pfRate(r, 30, 90), jn = pfRate(r, 30, 100);
    if (Math.abs(cr - jn) < 0.012) again();
    const rc = cr / 2, y = jn / 2;
    const prem = r.pick([1, 1, 1.03, 1.05]), C = F * prem;
    const px = pfBondPrice(F, rc, C, y, n);
    const bondTxt = co + ' issues a ' + yrs + '-year bond with face value ' + usd(F, 0) + ' and an annual coupon rate of ' + pct(cr, 1) + ' paid semiannually, redeemable at ' + (prem === 1 ? 'par' : usd(C, 0)) + ' at maturity';
    if (kind === 'price') {
      const alt = F * rc * pfR6(aImm(n, y)) + C * pfR6(Math.pow(1 + y, -n));
      return num({
        prompt: bondTxt + '. An investor wants a yield of ' + pct(jn, 1) + ' per year, a nominal rate convertible semiannually. Find the price the investor should pay, to the nearest cent.',
        answer: r2(px), tol: pfTolM(px, alt), unit: 'dollars',
        hints: ['Work per half-year: coupon ' + pfM('Fr = ' + usd(F * rc).replace('\\$', '\\$')) + ' (use ' + usd(F, 0) + ' × ' + fx(rc, 4) + '), ' + n + ' periods, and a yield of ' + pfM(fx(y, 4)) + ' per period.', pfM('P = Fr\\,a_{' + pfAngl(n) + '\\,y} + C\\,v^{' + n + '}') + '.'],
        why: 'The semiannual coupon is ' + usd(F * rc) + ' and the semiannual yield is ' + pfM(tpct(y, 2)) + '. At that yield ' + pfM('a_{' + pfAngl(n) + '} = ' + fx(aImm(n, y), 6)) + ' and ' + pfM('v^{' + n + '} = ' + fx(Math.pow(1 + y, -n), 6)) + ', so the price is ' + usd(F * rc) + ' × ' + fx(aImm(n, y), 6) + ' + ' + usd(C, 0) + ' × ' + fx(Math.pow(1 + y, -n), 6) + ' = ' + usd(px) + '.',
        meta: { kind: kind, F: F, rc: rc, C: C, y: y, n: n },
      });
    }
    if (kind === 'book-value') {
      const k = r.int(3, n - 3), bv = pfBondPrice(F, rc, C, y, n - k), alt = F * rc * pfR6(aImm(n - k, y)) + C * pfR6(Math.pow(1 + y, -(n - k)));
      return num({
        prompt: bondTxt + ', bought to yield ' + pct(jn, 1) + ' nominal per year convertible semiannually. Find the book value of the bond immediately after the ' + pfOrd(k) + ' coupon is paid, to the nearest cent.',
        answer: r2(bv), tol: pfTolM(bv, alt), unit: 'dollars',
        hints: ['The book value is the price of the remaining cash flows at the original yield: ' + pfM('BV_k = Fr\\,a_{' + pfAngl(n - k) + '\\,y} + C\\,v^{' + (n - k) + '}') + '.', 'After ' + k + ' coupons, ' + (n - k) + ' coupons remain.'],
        why: 'With ' + (n - k) + ' coupons left, ' + pfM('a_{' + pfAngl(n - k) + '} = ' + fx(aImm(n - k, y), 6)) + ' and ' + pfM('v^{' + (n - k) + '} = ' + fx(Math.pow(1 + y, -(n - k)), 6)) + ' at the semiannual yield. So ' + usd(F * rc) + ' × ' + fx(aImm(n - k, y), 6) + ' + ' + usd(C, 0) + ' × ' + fx(Math.pow(1 + y, -(n - k)), 6) + ' = ' + usd(bv) + '.',
        meta: { kind: kind, F: F, rc: rc, C: C, y: y, n: n, k: k },
      });
    }
    if (kind === 'amortization') {
      const k = r.int(2, n - 2), bvPrev = pfBondPrice(F, rc, C, y, n - k + 1);
      const amort = Math.abs(F * rc - y * bvPrev), isPrem = F * rc > y * bvPrev;
      return num({
        prompt: bondTxt + ', bought to yield ' + pct(jn, 1) + ' nominal per year convertible semiannually. Find the amount by which the book value is ' + (isPrem ? 'written down (amortization of premium)' : 'written up (accumulation of discount)') + ' when the ' + pfOrd(k) + ' coupon is paid, to the nearest cent.',
        answer: r2(amort), tol: pfTolM(amort, amort), unit: 'dollars',
        hints: ['Interest earned in a period is ' + pfM('y') + ' times the book value at its start; the coupon is ' + usd(F * rc) + '.', 'The change in book value is the difference between the two. The book value before coupon ' + k + ' is the price of the remaining ' + (n - k + 1) + ' coupons.'],
        why: 'Book value before coupon ' + k + ': ' + usd(bvPrev) + '. Interest earned ' + usd(y * bvPrev) + ' = ' + fx(y, 4) + ' × ' + usd(bvPrev) + '; coupon ' + usd(F * rc) + '. The difference ' + usd(amort) + ' is ' + (isPrem ? 'the premium written down (the coupon exceeds the interest earned)' : 'the discount accumulated (the interest earned exceeds the coupon)') + '.',
        meta: { kind: kind, F: F, rc: rc, C: C, y: y, n: n, k: k },
      });
    }
    if (kind === 'yield') {
      const P = r2(pfBondPrice(F, rc, F, y, n));
      const yy = pfBisect(function (x) { return pfBondPrice(F, rc, F, x, n) - P; }, 0.0005, 0.5);
      return num({
        prompt: co + ' issues a ' + yrs + '-year bond with face value ' + usd(F, 0) + ' and an annual coupon rate of ' + pct(cr, 1) + ' paid semiannually, redeemable at par. An investor buys it for ' + usd(P) + '. Find the investor\'s yield as a nominal annual rate convertible semiannually, as a percent to two decimal places.',
        answer: r2(200 * yy), tol: '0.01', unit: '%',
        hints: ['Find the half-yearly yield ' + pfM('y') + ' that solves ' + pfM(tnum(P, 2) + ' = ' + usd(F * rc).replace('\\$', '') + '\\,a_{' + pfAngl(n) + '\\,y} + ' + tnum(F, 0) + 'v^{' + n + '}') + ' numerically.', 'The nominal annual yield is ' + pfM('2y') + '.'],
        why: 'Solving numerically gives a half-yearly yield ' + pfM('y = ' + tpct(yy, 4)) + ', so the nominal annual yield convertible semiannually is ' + pfM('2y = ' + tpct(2 * yy, 2)) + '. Check: ' + usd(F * rc) + ' × ' + fx(aImm(n, yy), 6) + ' + ' + usd(F, 0) + ' × ' + fx(Math.pow(1 + yy, -n), 6) + ' = ' + usd(pfBondPrice(F, rc, F, yy, n)) + '.',
        meta: { kind: kind, F: F, rc: rc, n: n, P: P },
      });
    }
    if (kind === 'schedule-table') {
      const P = r2(px), cp = r2(F * rc); let B = P; const rows = [];
      for (let t = 1; t <= 4; t++) {
        const it = r2(y * B), am = roundTo(Math.abs(cp - it), 2);
        if (am < 4.2) again();
        const nb = roundTo(cp > it ? B - am : B + am, 2);
        rows.push([String(t), { v: it, tol: 0.02 }, { v: am, tol: 0.02 }, { v: nb, tol: 0.02 }]);
        B = nb;
      }
      return tb({
        prompt: bondTxt + ', bought for ' + usd(P) + ' (a yield of ' + pct(jn, 1) + ' nominal per year convertible semiannually). The semiannual coupon is ' + usd(cp) + '. Complete the first four rows of the amortization schedule: the interest earned, the amount by which the book value changes (premium amortized or discount accumulated, as a positive number), and the book value after the coupon. Round each entry to the nearest cent and carry the rounded book value forward.',
        header: ['Coupon', 'Interest earned (dollars)', 'Change in book value (dollars)', 'Book value after coupon (dollars)'], rows: rows,
        hints: ['Interest earned is the half-yearly yield ' + pfM(fx(y, 4)) + ' times the book value at the start of the period.', 'The book value falls by (coupon − interest) for a premium bond and rises by (interest − coupon) for a discount bond.'],
        why: rows.map(function (rw, t) { return 'Coupon ' + (t + 1) + ': interest ' + usd(rw[1].v) + ', change ' + usd(rw[2].v) + ', book value ' + usd(rw[3].v); }).join('; ') + '. The bond is bought at a ' + (P > C ? 'premium' : 'discount') + ', so the book value ' + (P > C ? 'falls' : 'rises') + ' toward the redemption value.',
        meta: { kind: kind, F: F, rc: rc, C: C, y: y, P: P },
      });
    }
    // mc: bond price
    if (prem === 1) again();
    const iann = Math.pow(1 + y, 2) - 1;
    const vals = [px, pfBondPrice(F, rc, C, jn, n), F * cr * aImm(yrs, iann) + C * Math.pow(1 + iann, -yrs), pfBondPrice(F, rc, F, y, n), pfBondPrice(F, cr, C, y, n)];
    if (!spread(vals)) again();
    const right = usd(vals[0]), wrong = vals.slice(1).map(function (x) { return usd(x); });
    return mc(r, {
      prompt: bondTxt + '. An investor wants a yield of ' + pct(jn, 1) + ' per year, a nominal rate convertible semiannually. What price should the investor pay?',
      right: right, wrong: wrong,
      hints: ['Use the half-year as the period: the coupon is the coupon rate divided by 2 times the face value, the yield per period is half the nominal yield, and the redemption value is not the face value.'],
      why: pfM('P = Fr\\,a_{' + pfAngl(n) + '\\,y} + C\\,v^{' + n + '}') + ' with ' + pfM('Fr = ' + usd(F * rc)) + ' (' + n + ' periods at ' + pfM(tpct(y, 2)) + ') gives ' + right + '. ' + wrong[0] + ' uses the full nominal yield ' + pct(jn, 1) + ' as the yield per half-year. ' + wrong[1] + ' pays the coupons once a year and uses the annual effective yield. ' + wrong[2] + ' redeems at the face value instead of ' + usd(C, 0) + '. ' + wrong[3] + ' uses the annual coupon rate as the coupon per half-year, doubling the coupons.',
      meta: { kind: kind, F: F, rc: rc, C: C, y: y, n: n },
    });
  };

  // ---------- C7-10 Callable bonds, NPV and IRR ----------
  G['C7-10'] = function (r) {
    const kind = r.pick(['callable', 'npv', 'irr', 'reinvest', 'twr-dwr', 'npv-table', 'callable-mc', 'callable-mc']);
    const co = pfCo(r), who = pfWho(r);
    if (kind === 'callable' || kind === 'callable-mc') {
      const F = r.pick([1000, 5000]), yrs = r.int(12, 25), a = r.int(5, 9), cr = pfRate(r, 40, 100), jn = pfRate(r, 40, 100);
      if (Math.abs(cr - jn) < 0.015) again();
      const rc = cr / 2, y = jn / 2;
      const prices = []; for (let t = 2 * a; t <= 2 * yrs; t++) prices.push(pfBondPrice(F, rc, F, y, t));
      const pmin = Math.min.apply(null, prices), pmax = Math.max.apply(null, prices);
      const tmin = 2 * a + prices.indexOf(pmin);
      const txt = co + ' issues a ' + yrs + '-year bond with face value ' + usd(F, 0) + ' and an annual coupon rate of ' + pct(cr, 1) + ' paid semiannually. The bond may be redeemed at par (' + usd(F, 0) + ') by the issuer on any coupon date from the end of year ' + a + ' to maturity at the end of year ' + yrs + '. An investor wants a yield of at least ' + pct(jn, 1) + ' per year, a nominal rate convertible semiannually, whenever the bond is redeemed';
      if (kind === 'callable') {
        return num({
          prompt: txt + '. Find the highest price the investor can pay and still be sure of that yield, to the nearest cent.',
          answer: r2(pmin), tol: pfTolM(pmin, pmin), unit: 'dollars',
          hints: ['Compare the coupon rate with the yield rate. If the coupon rate is higher, the bond sells at a premium, and early redemption hurts the investor (a premium is lost sooner); if it is lower, the bond sells at a discount and the latest redemption hurts the investor.', 'Compute the price at the worst redemption date and use that.'],
          why: 'The semiannual coupon rate is ' + pfM(tpct(rc, 2)) + ' and the semiannual yield is ' + pfM(tpct(y, 2)) + '. ' + (rc > y ? 'The coupon rate exceeds the yield, so the bond sells at a premium and the issuer\'s best choice is the earliest redemption date: ' : 'The coupon rate is below the yield, so the bond sells at a discount and the issuer\'s best choice is the latest redemption date, maturity: ') + 'redemption after ' + tmin + ' coupons gives ' + usd(F * rc) + ' × ' + fx(aImm(tmin, y), 6) + ' + ' + usd(F, 0) + ' × ' + fx(Math.pow(1 + y, -tmin), 6) + ' = ' + usd(pmin) + '. The price at any other date is higher (up to ' + usd(pmax) + '), so ' + usd(pmin) + ' guarantees the yield.',
          meta: { kind: kind, F: F, yrs: yrs, a: a, rc: rc, y: y },
        });
      }
      const mid = 2 * a + Math.floor((2 * yrs - 2 * a) / 2), pmid = pfBondPrice(F, rc, F, y, mid);
      const pyr = pfBondPrice(F, rc, F, jn, tmin);
      const vals = [pmin, pmax, pmid, F, pyr];
      if (!spread(vals)) again();
      const right = usd(pmin), wrong = vals.slice(1).map(function (x) { return usd(x); });
      return mc(r, {
        prompt: txt + '. What is the highest price the investor can pay and still be sure of that yield?',
        right: right, wrong: wrong,
        hints: ['Is the bond bought at a premium or at a discount? That decides which redemption date is worst for the investor.'],
        why: (rc > y ? 'The coupon rate exceeds the yield: a premium bond, so the worst case is the earliest redemption, after ' + tmin + ' coupons.' : 'The coupon rate is below the yield: a discount bond, so the worst case is the latest redemption, at maturity after ' + tmin + ' coupons.') + ' The price at that date is ' + right + '. ' + wrong[0] + ' is the price at the other extreme date, which is best for the investor and does not guarantee the yield. ' + wrong[1] + ' is the price for a redemption halfway between. ' + wrong[2] + ' is the face value, ignoring the difference between the coupon and yield rates. ' + wrong[3] + ' uses the full nominal yield as the rate per half-year.',
        meta: { kind: kind, F: F, yrs: yrs, a: a, rc: rc, y: y },
      });
    }
    if (kind === 'npv') {
      const i = pfRate(r, 40, 120), I = r.int(20, 80) * 1000, cf = [r.int(5, 25) * 1000, r.int(5, 25) * 1000, r.int(5, 25) * 1000, r.int(5, 25) * 1000];
      const pv = sum(cf.map(function (c, t) { return c * Math.pow(1 + i, -(t + 1)); })), v = pv - I;
      if (Math.abs(v) < 500) again();
      const alt = sum(cf.map(function (c, t) { return c * pfR6(Math.pow(1 + i, -(t + 1))); })) - I;
      return num({
        prompt: co + ' can invest ' + usd(I, 0) + ' now in a project that returns ' + pfAnd(cf.map(function (c, t) { return usd(c, 0) + ' at the end of year ' + (t + 1); })) + '. At an annual effective rate of ' + pct(i, 1) + ', find the net present value of the project (present value of returns minus the investment), to the nearest cent. A negative answer means the project loses value.',
        answer: r2(v), tol: pfTolM(v, alt), unit: 'dollars',
        hints: ['Discount each return to time 0 at ' + pct(i, 1) + ' and add them.', 'Subtract the ' + usd(I, 0) + ' invested at time 0.'],
        why: cf.map(function (c, t) { return usd(c, 0) + ' × ' + fx(Math.pow(1 + i, -(t + 1)), 6) + ' = ' + usd(c * Math.pow(1 + i, -(t + 1))); }).join('; ') + '. The returns have present value ' + usd(pv) + ', so the net present value is ' + usd(pv) + ' − ' + usd(I, 0) + ' = ' + (v < 0 ? '−' : '') + usd(Math.abs(v)) + '.',
        meta: { kind: kind, i: i, I: I, cf: cf },
      });
    }
    if (kind === 'irr') {
      const i0 = r.int(40, 180) / 1000, R1 = r.int(5, 30) * 1000, R2 = r.int(5, 30) * 1000;
      const I = r2(R1 / (1 + i0) + R2 / Math.pow(1 + i0, 2));
      const v = (-R1 + Math.sqrt(R1 * R1 + 4 * R2 * I)) / (2 * R2), y = 1 / v - 1;
      return num({
        prompt: co + ' invests ' + usd(I) + ' now in a project that returns ' + usd(R1, 0) + ' at the end of year 1 and ' + usd(R2, 0) + ' at the end of year 2. Find the internal rate of return, as an annual effective percent to two decimal places.',
        answer: r2(100 * y), tol: '0.01', unit: '%',
        hints: ['The internal rate of return makes the net present value zero: ' + pfM(tnum(I, 2) + ' = ' + tnum(R1, 0) + 'v + ' + tnum(R2, 0) + 'v^2') + '.', 'This is a quadratic in ' + pfM('v = 1/(1+i)') + ': ' + pfM(tnum(R2, 0) + 'v^2 + ' + tnum(R1, 0) + 'v - ' + tnum(I, 2) + ' = 0') + '. Take the positive root.'],
        why: pfM('v = \\dfrac{-' + tnum(R1, 0) + ' + \\sqrt{' + tnum(R1, 0) + '^2 + 4(' + tnum(R2, 0) + ')(' + tnum(I, 2) + ')}}{2(' + tnum(R2, 0) + ')} = ' + fx(v, 6)) + ', so ' + pfM('i = 1/v - 1 = ' + tpct(y, 2)) + '.',
        meta: { kind: kind, I: I, R1: R1, R2: R2 },
      });
    }
    if (kind === 'reinvest') {
      const F = r.pick([1000, 5000, 10000]), n = r.int(5, 15), c0 = pfRate(r, 60, 110), kr = pfRate(r, 20, Math.round(c0 * 1000) - 15);
      if (kr < 0.02) again();
      const av = F * c0 * sImm(n, kr) + F, y = Math.pow(av / F, 1 / n) - 1;
      return num({
        prompt: who + ' buys ' + pfA(n) + ' ' + n + '-year bond at ' + co + ' for its face value of ' + usd(F, 0) + '. The bond pays an annual coupon of ' + pct(c0, 1) + ' of face at the end of each year and is redeemed at par at the end of year ' + n + '. Each coupon is reinvested at an annual effective rate of ' + pct(kr, 1) + ' until the end of year ' + n + '. Find the annual effective yield rate actually earned over the ' + n + ' years, as a percent to two decimal places.',
        answer: r2(100 * y), tol: '0.01', unit: '%',
        hints: ['Accumulate the coupons at the reinvestment rate ' + pfM('k = ' + fx(kr, 3)) + ': ' + pfM('Fr\\,s_{' + pfAngl(n) + '\\,k}') + ', and add the redemption of ' + pfM('F') + '.', 'The yield ' + pfM('y') + ' satisfies ' + pfM('F(1+y)^{' + n + '}') + ' = the total accumulated at time ' + n + '.'],
        why: pfM('s_{' + pfAngl(n) + '\\,k} = ' + fx(sImm(n, kr), 6)) + ', so the coupons accumulate to ' + usd(F * c0) + ' × ' + fx(sImm(n, kr), 6) + ' = ' + usd(F * c0 * sImm(n, kr)) + ' and the total at time ' + n + ' is ' + usd(av) + '. Then ' + pfM('(1+y)^{' + n + '} = ' + fx(av / F, 6) + '\\Rightarrow y = ' + tpct(y, 4)) + ', which is less than the coupon rate ' + pct(c0, 1) + ' because the reinvestment rate is lower.',
        meta: { kind: kind, F: F, n: n, c0: c0, kr: kr },
      });
    }
    if (kind === 'twr-dwr') {
      const A0 = r.pick([10000, 20000, 50000]), Dp = r.pick([2000, 5000, 10000]), s = r.pick([0.25, 0.5, 0.75]);
      const g1 = r.int(-30, 80) / 1000, g2 = r.int(-30, 80) / 1000;
      const Vs = r2(A0 * (1 + g1)), B = r2((Vs + Dp) * (1 + g2));
      const which = r.pick(['time', 'dollar']);
      const twr = (Vs / A0) * (B / (Vs + Dp)) - 1, dwr = (B - A0 - Dp) / (A0 + Dp * (1 - s));
      const ans = which === 'time' ? twr : dwr;
      if (Math.abs(100 * ans) < 2.5) again();
      return num({
        prompt: who + '\'s account at ' + co + ' holds ' + usd(A0, 0) + ' at the start of the year. At the point ' + fx(s, 2) + ' of the way through the year, just before a deposit of ' + usd(Dp, 0) + ', the account is worth ' + usd(Vs) + '. At the end of the year it is worth ' + usd(B) + '. ' + (which === 'time'
          ? 'Find the time-weighted annual rate of return, as a percent to two decimal places.'
          : 'Find the dollar-weighted annual rate of return ' + pfM('i') + ', defined by ' + pfM(tnum(A0, 0) + '(1+i) + ' + tnum(Dp, 0) + '(1+' + fx(1 - s, 2) + 'i) = ' + tnum(B, 2)) + ' (simple interest for the part of the year after the deposit; the value just before the deposit is not needed), as a percent to two decimal places.'),
        answer: r2(100 * ans), tol: '0.01', unit: '%',
        hints: which === 'time'
          ? ['Split the year at the deposit. The growth factor of the first part is ' + pfM('V_s/A_0') + ' and of the second part is ' + pfM('B/(V_s + D)') + '.', 'Multiply the two growth factors and subtract 1.']
          : ['Solve the equation of value for ' + pfM('i') + ' (it is linear): ' + pfM('i = \\dfrac{B - A_0 - D}{A_0 + D(1-s)}') + ', where ' + pfM('A_0') + ' is the opening balance, ' + pfM('D') + ' the deposit, ' + pfM('B') + ' the closing balance and ' + pfM('s') + ' the fraction of the year before the deposit.', 'Here the deposit is invested for ' + fx(1 - s, 2) + ' of a year.'],
        why: which === 'time'
          ? pfM('\\dfrac{' + tnum(Vs, 2) + '}{' + tnum(A0, 0) + '} = ' + fx(Vs / A0, 6)) + ' for the first part and ' + pfM('\\dfrac{' + tnum(B, 2) + '}{' + tnum(Vs + Dp, 2) + '} = ' + fx(B / (Vs + Dp), 6)) + ' for the second, so the time-weighted return is ' + pfM(fx(Vs / A0, 6) + '\\times' + fx(B / (Vs + Dp), 6) + ' - 1 = ' + tpct(twr, 2)) + '.'
          : pfM('i = \\dfrac{' + tnum(B, 2) + ' - ' + tnum(A0, 0) + ' - ' + tnum(Dp, 0) + '}{' + tnum(A0, 0) + ' + ' + tnum(Dp, 0) + '(' + fx(1 - s, 2) + ')} = ' + tpct(dwr, 2)) + '.',
        meta: { kind: kind, A0: A0, Dp: Dp, s: s, Vs: Vs, B: B, which: which },
      });
    }
    // npv-table
    const fA = [-r.int(20, 50) * 1000, r.int(10, 30) * 1000, r.int(10, 30) * 1000, r.int(10, 30) * 1000];
    const fB = [-r.int(20, 50) * 1000, r.int(5, 15) * 1000, r.int(10, 25) * 1000, r.int(20, 40) * 1000];
    const rates = [0.04, 0.08, 0.12];
    const npv = function (f, i) { return sum(f.map(function (c, t) { return c * Math.pow(1 + i, -t); })); };
    if (rates.some(function (i) { return Math.abs(npv(fA, i)) < 50 || Math.abs(npv(fB, i)) < 50; })) again();
    const rows = rates.map(function (i) { return [pct(i, 0), { v: r2(npv(fA, i)), tol: 0.01 }, { v: r2(npv(fB, i)), tol: 0.01 }]; });
    return tb({
      prompt: co + ' compares two projects with cash flows (in dollars) at times 0, 1, 2 and 3 of ' + fA.map(function (c) { return (c < 0 ? '−' : '') + fmtc(Math.abs(c), 0); }).join(', ') + ' for project A and ' + fB.map(function (c) { return (c < 0 ? '−' : '') + fmtc(Math.abs(c), 0); }).join(', ') + ' for project B. Fill in each net present value at the given annual effective rate, to the nearest cent (a negative value is typed with a minus sign).',
      header: ['Rate i', 'NPV of project A (dollars)', 'NPV of project B (dollars)'], rows: rows,
      hints: ['The net present value is ' + pfM('\\sum_t C_t(1+i)^{-t}') + ' with the investment at time 0 counted as negative.', 'Compute each of the six values separately from the stated rate.'],
      why: rates.map(function (i) { return 'At ' + pct(i, 0) + ': A is ' + usd(npv(fA, i)) + ' and B is ' + usd(npv(fB, i)); }).join('; ') + '.',
      meta: { kind: kind, fA: fA, fB: fB, rates: rates },
    });
  };

  // ---------- C7-11 The term structure ----------
  G['C7-11'] = function (r) {
    const kind = r.pick(['forward', 'multi-forward', 'pv-curve', 'par-coupon', 'bootstrap', 'spot-table', 'forward-mc', 'forward-mc']);
    const co = pfCo(r);
    let s;
    // build a gently rising curve instead
    const b0 = r.int(30, 55) / 1000, st = r.int(3, 8) / 1000;
    s = [1, 2, 3, 4, 5].map(function (k) { return roundTo(b0 + st * (k - 1) - (k > 3 ? st * (k - 3) * 0.5 : 0), 3); });
    const sp = function (t) { return s[t - 1]; };
    const fw = function (a, b) { return Math.pow(Math.pow(1 + sp(b), b) / Math.pow(1 + sp(a), a), 1 / (b - a)) - 1; };
    const spTxt = s.map(function (x, k) { return pfM('s_{' + (k + 1) + '} = ' + tpct(x, 1)); }).join(', ');
    if (kind === 'forward') {
      const k = r.int(2, 5), f = fw(k - 1, k);
      return num({
        prompt: 'The annual effective spot rates (zero-coupon yields) on bonds issued by ' + co + ' for terms of 1 to 5 years are ' + spTxt + '. Find the one-year forward rate for the year from time ' + (k - 1) + ' to time ' + k + ', as an annual effective percent to two decimal places.',
        answer: r2(100 * f), tol: '0.01', unit: '%',
        hints: ['A ' + k + '-year investment at the spot rate must equal a ' + (k - 1) + '-year investment at its spot rate followed by one year at the forward rate.', pfM('(1+s_{' + k + '})^{' + k + '} = (1+s_{' + (k - 1) + '})^{' + (k - 1) + '}(1+f_{' + (k - 1) + ',' + k + '})') + '.'],
        why: pfM('1+f = (1+' + fx(sp(k), 3) + ')^{' + k + '}/(1+' + fx(sp(k - 1), 3) + ')^{' + (k - 1) + '} = ' + fx(Math.pow(1 + sp(k), k), 6) + '/' + fx(Math.pow(1 + sp(k - 1), k - 1), 6) + ' = ' + fx(1 + f, 6)) + ', so ' + pfM('f_{' + (k - 1) + ',' + k + '} = ' + tpct(f, 2)) + '.',
        meta: { kind: kind, s: s, k: k },
      });
    }
    if (kind === 'multi-forward') {
      const a = r.int(1, 2), b = r.int(a + 2, 5), f = fw(a, b);
      return num({
        prompt: 'The annual effective spot rates on bonds issued by ' + co + ' for terms of 1 to 5 years are ' + spTxt + '. Find the annualized forward rate for the ' + (b - a) + ' years from time ' + a + ' to time ' + b + ', as an annual effective percent to two decimal places.',
        answer: r2(100 * f), tol: '0.01', unit: '%',
        hints: [pfM('(1+s_{' + b + '})^{' + b + '} = (1+s_{' + a + '})^{' + a + '}(1+f)^{' + (b - a) + '}') + '.', 'Solve for ' + pfM('f') + ' with a ' + pfM('1/' + (b - a)) + ' power.'],
        why: pfM('(1+f)^{' + (b - a) + '} = ' + fx(Math.pow(1 + sp(b), b), 6) + '/' + fx(Math.pow(1 + sp(a), a), 6) + ' = ' + fx(Math.pow(1 + f, b - a), 6)) + ', so ' + pfM('f = ' + fx(Math.pow(1 + f, b - a), 6) + '^{1/' + (b - a) + '} - 1 = ' + tpct(f, 2)) + '.',
        meta: { kind: kind, s: s, a: a, b: b },
      });
    }
    if (kind === 'pv-curve') {
      const cf = [1, 2, 3, 4].map(function () { return r.int(5, 40) * 100; });
      const pv = sum(cf.map(function (c, t) { return c * Math.pow(1 + sp(t + 1), -(t + 1)); })), alt = sum(cf.map(function (c, t) { return c * pfR6(Math.pow(1 + sp(t + 1), -(t + 1))); }));
      return num({
        prompt: 'The annual effective spot rates on bonds issued by ' + co + ' for terms of 1 to 5 years are ' + spTxt + '. Find the present value of payments of ' + pfAnd(cf.map(function (c) { return usd(c, 0); })) + ' due at the ends of years 1, 2, 3 and 4 respectively, to the nearest cent.',
        answer: r2(pv), tol: pfTolM(pv, alt), unit: 'dollars',
        hints: ['Discount each payment at the spot rate for its own term: ' + pfM('C_t(1+s_t)^{-t}') + '.', 'Add the four present values.'],
        why: cf.map(function (c, t) { return usd(c, 0) + ' × ' + fx(Math.pow(1 + sp(t + 1), -(t + 1)), 6) + ' = ' + usd(c * Math.pow(1 + sp(t + 1), -(t + 1))); }).join('; ') + '. The total is ' + usd(pv) + '.',
        meta: { kind: kind, s: s, cf: cf },
      });
    }
    if (kind === 'par-coupon') {
      const n = r.int(3, 5);
      let den = 0; for (let t = 1; t <= n; t++) den += Math.pow(1 + sp(t), -t);
      const c = (1 - Math.pow(1 + sp(n), -n)) / den;
      return num({
        prompt: 'The annual effective spot rates on bonds issued by ' + co + ' for terms of 1 to 5 years are ' + spTxt + '. Find the annual coupon rate (a percent of face, coupons paid at the end of each year) of a ' + n + '-year bond from the same issuer that sells at par, as a percent to two decimal places.',
        answer: r2(100 * c), tol: '0.01', unit: '%',
        hints: ['A par bond has price equal to face value: ' + pfM('1 = c\\sum_{t=1}^{' + n + '}v_t + v_{' + n + '}') + ' with ' + pfM('v_t = (1+s_t)^{-t}') + '.', pfM('c = (1 - v_{' + n + '})/\\sum_{t=1}^{' + n + '}v_t') + '.'],
        why: 'The discount factors are ' + Array.from({ length: n }, function (_, t) { return pfM('v_{' + (t + 1) + '} = ' + fx(Math.pow(1 + sp(t + 1), -(t + 1)), 6)); }).join(', ') + '. Their sum is ' + fx(den, 6) + ', so ' + pfM('c = (1 - ' + fx(Math.pow(1 + sp(n), -n), 6) + ')/' + fx(den, 6) + ' = ' + tpct(c, 2)) + '.',
        meta: { kind: kind, s: s, n: n },
      });
    }
    if (kind === 'bootstrap') {
      const s1 = s[0], s2 = s[1], s3t = s[2] + r.int(-2, 2) / 1000, c = r.int(30, 70) / 10;
      const P = r2(c / (1 + s1) + c / Math.pow(1 + s2, 2) + (100 + c) / Math.pow(1 + s3t, 3));
      const v3 = (P - c / (1 + s1) - c / Math.pow(1 + s2, 2)) / (100 + c), s3 = Math.pow(v3, -1 / 3) - 1;
      return num({
        prompt: 'The 1-year and 2-year annual effective spot rates on bonds issued by ' + co + ' are ' + pfM('s_1 = ' + tpct(s1, 1)) + ' and ' + pfM('s_2 = ' + tpct(s2, 1)) + '. A 3-year bond with face value 100 and an annual coupon of ' + c + ' paid at the end of each year sells for ' + fx(P, 2) + '. Find the 3-year spot rate ' + pfM('s_3') + ', as an annual effective percent to two decimal places.',
        answer: r2(100 * s3), tol: '0.01', unit: '%',
        hints: ['Price the first two coupons with the known spot rates: ' + pfM(c + '/(1+s_1) + ' + c + '/(1+s_2)^2') + '.', 'The remainder of the price is the present value of ' + pfM(fx(100 + c, 1)) + ' at time 3, which gives ' + pfM('(1+s_3)^{-3}') + '.'],
        why: 'The first two coupons are worth ' + fx(c / (1 + s1), 4) + ' + ' + fx(c / Math.pow(1 + s2, 2), 4) + ' = ' + fx(c / (1 + s1) + c / Math.pow(1 + s2, 2), 4) + '. So ' + pfM('(1+s_3)^{-3} = (' + fx(P, 2) + ' - ' + fx(c / (1 + s1) + c / Math.pow(1 + s2, 2), 4) + ')/' + fx(100 + c, 1) + ' = ' + fx(v3, 6)) + ' and ' + pfM('s_3 = ' + fx(v3, 6) + '^{-1/3} - 1 = ' + tpct(s3, 2)) + '.',
        meta: { kind: kind, s1: s1, s2: s2, c: c, P: P },
      });
    }
    if (kind === 'spot-table') {
      const rows = s.map(function (x, k) {
        return [String(k + 1), pfPct(x), { v: r4(Math.pow(1 + x, -(k + 1))), tol: 0.0001 }, k === 0 ? 'same as spot' : { v: r2(100 * fw(k, k + 1)), tol: 0.01 }];
      });
      return tb({
        prompt: 'The annual effective spot rates (percent) on bonds issued by ' + co + ' are shown. Fill in each discount factor ' + pfM('v_k = (1+s_k)^{-k}') + ' to four decimal places and each one-year forward rate ' + pfM('f_{k-1,k}') + ' as a percent to two decimal places.',
        header: ['Term k (years)', 'Spot rate s_k (%)', 'Discount factor', 'One-year forward rate for year k (%)'], rows: rows,
        hints: ['The discount factor is ' + pfM('(1+s_k)^{-k}') + '.', 'The forward rate for year ' + pfM('k') + ' is ' + pfM('v_{k-1}/v_k - 1') + ', using the unrounded discount factors.'],
        why: s.map(function (x, k) { return 'k = ' + (k + 1) + ': ' + pfM('v = ' + f4(Math.pow(1 + x, -(k + 1)))) + (k > 0 ? ', ' + pfM('f = ' + tpct(fw(k, k + 1), 2)) : ''); }).join('; ') + '.',
        meta: { kind: kind, s: s },
      });
    }
    // mc: forward rate
    const k = r.int(3, 5), f = fw(k - 1, k);
    const vals = [f, sp(k), sp(k) - sp(k - 1), sp(k - 1), Math.pow(Math.pow(1 + sp(k), k) / Math.pow(1 + sp(k - 1), k - 1), 1 / k) - 1];
    if (!spread(vals, 0.01)) again();
    const right = pct(vals[0], 2), wrong = vals.slice(1).map(function (x) { return pct(x, 2); });
    return mc(r, {
      prompt: 'The annual effective spot rates on bonds issued by ' + co + ' for terms of 1 to 5 years are ' + spTxt + '. What is the one-year forward rate for the year from time ' + (k - 1) + ' to time ' + k + '?',
      right: right, wrong: wrong,
      hints: ['Forward rates come from the ratio of accumulation factors: the ' + k + '-year factor over the ' + (k - 1) + '-year factor.'],
      why: pfM('1+f = (1+s_{' + k + '})^{' + k + '}/(1+s_{' + (k - 1) + '})^{' + (k - 1) + '}') + ' gives ' + pfM('f = ' + tpct(f, 2)) + '. ' + wrong[0] + ' is the ' + k + '-year spot rate, an average over all ' + k + ' years. ' + wrong[1] + ' is the difference of the two spot rates, which ignores the compounding. ' + wrong[2] + ' is the previous spot rate ' + pfM('s_{' + (k - 1) + '}') + ', which is the average over the first ' + (k - 1) + ' years only. ' + wrong[3] + ' takes the ' + pfOrd(k) + ' root of the ratio of accumulation factors, spreading the one-year growth over ' + k + ' years instead of one.',
      meta: { kind: kind, s: s, k: k },
    });
  };

  // ---------- C7-12 Duration, convexity, immunization ----------
  G['C7-12'] = function (r) {
    const kind = r.pick(['macaulay', 'price-estimate', 'redington-zero', 'matching', 'duration-table', 'duration-mc', 'duration-mc']);
    const co = pfCo(r);
    const i = pfRate(r, 40, 100);
    const flows = function () {
      const ts = [r.int(1, 3), r.int(4, 6), r.int(7, 10)];
      return { t: ts, c: ts.map(function () { return r.int(5, 40) * 1000; }) };
    };
    const stats = function (f) {
      const pv = f.c.map(function (c, k) { return c * Math.pow(1 + i, -f.t[k]); });
      const P = sum(pv), D = sum(pv.map(function (p, k) { return p * f.t[k]; })) / P;
      const dd = sum(f.c.map(function (c, k) { return c * f.t[k] * (f.t[k] + 1) * Math.pow(1 + i, -f.t[k] - 2); })) / P;
      return { pv: pv, P: P, D: D, Dm: D / (1 + i), C: dd };
    };
    if (kind === 'macaulay') {
      const f = flows(), st = stats(f), d = pfDec(st.D);
      return num({
        prompt: co + ' owes liabilities of ' + pfAnd(f.c.map(function (c, k) { return usd(c, 0) + ' at the end of year ' + f.t[k]; })) + '. At an annual effective rate of ' + pct(i, 1) + ', find the Macaulay duration of the liabilities, in years, to ' + d.w + '.',
        answer: roundTo(st.D, d.d), tol: d.tol, unit: 'years',
        hints: ['The Macaulay duration is the present-value-weighted average time: ' + pfM('D_{mac} = \\sum t\\,PV_t\\big/\\sum PV_t') + '.', 'Compute each present value ' + pfM('C_t v^t') + ' first.'],
        why: f.c.map(function (c, k) { return 'Year ' + f.t[k] + ': PV ' + usd(st.pv[k]); }).join('; ') + '. Total ' + usd(st.P) + '. The present values weighted by time sum to ' + fmtc(sum(st.pv.map(function (p, k) { return p * f.t[k]; })), 2) + ', so ' + pfM('D_{mac} = ' + tnum(sum(st.pv.map(function (p, k) { return p * f.t[k]; })), 2) + '/' + tnum(st.P, 2) + ' = ' + fx(st.D, 4)) + ' years.',
        meta: { kind: kind, i: i, t: f.t, c: f.c },
      });
    }
    if (kind === 'price-estimate') {
      const f = flows(), st = stats(f), dl = r.pick([-0.01, 0.01, 0.015, -0.015]);
      const est = st.P * (1 - st.Dm * dl + st.C * dl * dl / 2);
      const alt = st.P * (1 - roundTo(st.Dm, 4) * dl + roundTo(st.C, 4) * dl * dl / 2);
      return num({
        prompt: co + ' owes liabilities of ' + pfAnd(f.c.map(function (c, k) { return usd(c, 0) + ' at the end of year ' + f.t[k]; })) + '. At an annual effective rate of ' + pct(i, 1) + ' the present value is ' + usd(st.P) + '. Use the modified duration ' + pfM('D_{mod} = ' + f4(st.Dm)) + ' and the convexity ' + pfM('C = ' + f4(st.C)) + ' (the second derivative of the present value with respect to ' + pfM('i') + ', divided by the present value) to estimate the present value if the rate changes to ' + pct(i + dl, 1) + ', to the nearest cent.',
        answer: r2(est), tol: pfTolM(est, alt), unit: 'dollars',
        hints: ['The second-order estimate is ' + pfM('P(i+\\Delta) \\approx P\\,[1 - D_{mod}\\Delta + \\tfrac12 C\\Delta^2]') + '.', 'Here ' + pfM('\\Delta = ' + fx(dl, 3)) + '.'],
        why: pfM('\\Delta = ' + fx(dl, 3)) + ', so ' + pfM('P[1 - ' + f4(st.Dm) + '(' + fx(dl, 3) + ') + \\tfrac12(' + f4(st.C) + ')(' + fx(dl, 3) + ')^2] = ' + tnum(st.P, 2) + '(' + fx(1 - st.Dm * dl + st.C * dl * dl / 2, 6) + ') = ' + tnum(est, 2)) + '. The exact present value at the new rate is ' + usd(sum(f.c.map(function (c, k) { return c * Math.pow(1 + i + dl, -f.t[k]); }))) + ', close to the estimate.',
        meta: { kind: kind, i: i, t: f.t, c: f.c, dl: dl, Dm: roundTo(st.Dm, 4), C: roundTo(st.C, 4) },
      });
    }
    if (kind === 'redington-zero') {
      const T = r.int(6, 10), a = r.int(2, T - 2), b = r.int(T + 2, T + 6), Lq = r.int(10, 80) * 1000;
      const PVL = Lq * Math.pow(1 + i, -T), PVb = PVL * (T - a) / (b - a), face = PVb * Math.pow(1 + i, b), alt = PVL * (T - a) / (b - a) * pfR6(Math.pow(1 + i, b));
      return num({
        prompt: co + ' must pay ' + usd(Lq, 0) + ' at the end of year ' + T + '. It will immunize this liability against small changes in the interest rate by buying two zero-coupon bonds, one maturing at the end of year ' + a + ' and one at the end of year ' + b + ', so that the present value and the Macaulay duration of the assets equal those of the liability. The annual effective rate is ' + pct(i, 1) + '. Find the maturity value of the year-' + b + ' bond, to the nearest cent.',
        answer: r2(face), tol: pfTolM(face, alt), unit: 'dollars',
        hints: ['Let the present values invested in the two bonds be ' + pfM('A') + ' and ' + pfM('B') + '. Then ' + pfM('A + B = PV_L') + ' and ' + pfM(a + 'A + ' + b + 'B = ' + T + '\\,PV_L') + ' (duration of a zero-coupon bond is its maturity).', 'Solve for ' + pfM('B = PV_L\\,(T-a)/(b-a)') + ' with ' + pfM('T = ' + T + ',\\ a = ' + a + ',\\ b = ' + b) + ', and accumulate it ' + b + ' years.'],
        why: pfM('PV_L = ' + tnum(Lq, 0) + '(1+' + fx(i, 3) + ')^{-' + T + '} = ' + tnum(PVL, 2)) + '. The two conditions give ' + pfM('B = PV_L\\dfrac{' + T + '-' + a + '}{' + b + '-' + a + '} = ' + tnum(PVb, 2)) + ' invested in the year-' + b + ' bond, whose maturity value is ' + pfM(tnum(PVb, 2) + '(1+' + fx(i, 3) + ')^{' + b + '} = ' + tnum(face, 2)) + '. (The convexity condition holds because the assets are spread more widely than the liability.)',
        meta: { kind: kind, i: i, T: T, a: a, b: b, L: Lq },
      });
    }
    if (kind === 'matching') {
      const L = [r.int(15, 40) * 1000, r.int(15, 40) * 1000, r.int(20, 60) * 1000];
      const c3 = pfRate(r, 40, 80), c2 = pfRate(r, 30, 70), y3 = pfRate(r, 40, 90), y2 = pfRate(r, 40, 90), y1 = pfRate(r, 30, 80);
      const F3 = L[2] / (1 + c3), F2 = (L[1] - c3 * F3) / (1 + c2), F1 = L[0] - c3 * F3 - c2 * F2;
      if (F1 <= 0 || F2 <= 0) again();
      const P3 = F3 * (c3 * aImm(3, y3) + Math.pow(1 + y3, -3)), P2 = F2 * (c2 * aImm(2, y2) + Math.pow(1 + y2, -2)), P1 = F1 / (1 + y1);
      const cost = P3 + P2 + P1;
      return num({
        prompt: co + ' has liabilities of ' + usd(L[0], 0) + ', ' + usd(L[1], 0) + ' and ' + usd(L[2], 0) + ' due at the ends of years 1, 2 and 3. It will match them exactly with a 3-year bond (annual coupon rate ' + pct(c3, 1) + ', priced to yield ' + pct(y3, 1) + '), a 2-year bond (annual coupon rate ' + pct(c2, 1) + ', priced to yield ' + pct(y2, 1) + ') and a 1-year zero-coupon bond (priced to yield ' + pct(y1, 1) + '), all annual effective yields, bought with face amounts chosen so that the cash received each year equals the liability due. Coupons are paid annually and all bonds are redeemed at par. Find the total cost of the portfolio today, to the nearest cent.',
        answer: r2(cost), tol: '0.01', unit: 'dollars',
        hints: ['Match from the longest liability backward: the 3-year bond\'s face ' + pfM('F_3') + ' covers the year-3 liability with its final coupon and redemption, so ' + pfM('F_3(1+c_3) = L_3') + ', where ' + pfM('c_3') + ' is its coupon rate and ' + pfM('L_3') + ' the year-3 liability.', 'Then the year-2 liability less the 3-year bond\'s coupon is covered by the 2-year bond; the 1-year zero covers what is left in year 1. Price each bond at its own yield and add.'],
        why: pfM('F_3 = ' + tnum(L[2], 0) + '/' + fx(1 + c3, 3) + ' = ' + tnum(F3, 2)) + '; the year-2 liability less the 3-year coupon is ' + usd(L[1], 0) + ' − ' + usd(c3 * F3) + ', so ' + pfM('F_2 = ' + tnum(L[1] - c3 * F3, 2) + '/' + fx(1 + c2, 3) + ' = ' + tnum(F2, 2)) + '; the 1-year face is ' + usd(L[0], 0) + ' − ' + usd(c3 * F3) + ' − ' + usd(c2 * F2) + ' = ' + usd(F1) + '. Prices: 3-year ' + usd(P3) + ', 2-year ' + usd(P2) + ', 1-year ' + usd(P1) + ', for a total of ' + usd(cost) + '.',
        meta: { kind: kind, L: L, c3: c3, c2: c2, y3: y3, y2: y2, y1: y1 },
      });
    }
    if (kind === 'duration-table') {
      const f = flows(); f.t = [1, 2, 3, 4]; f.c = f.t.map(function () { return r.int(5, 40) * 1000; });
      const pv = f.c.map(function (c, k) { return c * Math.pow(1 + i, -f.t[k]); }), tp = pv.map(function (p, k) { return p * f.t[k]; });
      const rows = f.t.map(function (t, k) { return [String(t), fmtc(f.c[k], 0), { v: r2(pv[k]), tol: 0.01 }, { v: r2(tp[k]), tol: 0.01 }]; });
      rows.push(['Total', fmtc(sum(f.c), 0), { v: r2(sum(pv)), tol: 0.02 }, { v: r2(sum(tp)), tol: 0.02 }]);
      return tb({
        prompt: co + ' owes the payments below. At an annual effective rate of ' + pct(i, 1) + ', fill in the present value of each payment, the present value times the time, and the two totals, to the nearest cent. (The Macaulay duration is the second total divided by the first.)',
        header: ['Time t (years)', 'Payment (dollars)', 'Present value (dollars)', 't × present value (dollars)'], rows: rows,
        hints: ['Each present value is ' + pfM('C(1+i)^{-t}') + '.', 'Multiply each present value by its time ' + pfM('t') + ', then add each column.'],
        why: f.t.map(function (t, k) { return 'Year ' + t + ': PV ' + usd(pv[k]) + ', t × PV ' + usd(tp[k]); }).join('; ') + '. The totals are ' + usd(sum(pv)) + ' and ' + usd(sum(tp)) + ', so the Macaulay duration is ' + fx(sum(tp) / sum(pv), 4) + ' years.',
        meta: { kind: kind, i: i, t: f.t, c: f.c },
      });
    }
    // mc: duration and the price change
    const f = flows(), st = stats(f), dl = r.pick([0.005, 0.01, 0.015]);
    const key = st.P * st.D * dl / (1 + i);
    const vals = [key, st.P * st.D * dl, st.P * st.D * dl * (1 + i), st.P * st.C * dl];
    if (!spread(vals)) again();
    const right = 'falls by ' + usd(vals[0]), wrong = [wrongTxt(vals[1], 'falls'), 'rises by ' + usd(vals[0]), wrongTxt(vals[2], 'falls'), wrongTxt(vals[3], 'falls')];
    function wrongTxt(x, w) { return w + ' by ' + usd(x); }
    return mc(r, {
      prompt: co + '\'s liabilities of ' + pfAnd(f.c.map(function (c, k) { return usd(c, 0) + ' at the end of year ' + f.t[k]; })) + ' have a present value of ' + usd(st.P) + ' and a Macaulay duration of ' + fx(st.D, 4) + ' years at an annual effective rate of ' + pct(i, 1) + '. Using the first-order approximation with the modified duration (no convexity term), what is the approximate change in the present value if the rate rises to ' + pct(i + dl, 1) + '?',
      right: right, wrong: wrong,
      hints: ['The percentage change is minus the modified duration times the rate change, and the modified duration is the Macaulay duration divided by ' + pfM('1+i') + '.'],
      why: pfM('D_{mod} = ' + fx(st.D, 4) + '/' + fx(1 + i, 3) + ' = ' + fx(st.Dm, 4)) + ' and ' + pfM('\\Delta PV \\approx -PV\\,D_{mod}\\Delta = -' + tnum(st.P, 2) + '(' + fx(st.Dm, 4) + ')(' + fx(dl, 3) + ')') + ', so the present value ' + right + '. A fall of ' + usd(vals[1]) + ' uses the Macaulay duration without dividing by ' + pfM('1+i') + '. A rise of ' + usd(vals[0]) + ' has the correct size but the wrong sign: present values fall when rates rise. A fall of ' + usd(vals[2]) + ' multiplies by ' + pfM('1+i') + ' instead of dividing, which overstates the modified duration. A fall of ' + usd(vals[3]) + ' multiplies by the convexity ' + pfM('C') + ' in place of the modified duration.',
      meta: { kind: kind, i: i, t: f.t, c: f.c, dl: dl },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _stats: { mean: mean, sd: sd, median: median, pearson: pearson, normCdf: normCdf, normInv: normInv, phiTable: phiTable, tCdf: tCdf, tCrit: tCrit, chi2Crit: chi2Crit, fCrit: fCrit },
    _act: { spread: spread, roundTo: roundTo, fx: fx, fmtc: fmtc, usd: usd, tnum: tnum, pct: pct, tpct: tpct, aImm: aImm, aDue: aDue, sImm: sImm, sDue: sDue,
      dOf: dOf, deltaOf: deltaOf, effFromNominal: effFromNominal, nominalFromEff: nominalFromEff, effFromNominalD: effFromNominalD,
      Ia: Ia, Da: Da, lifeTable: lifeTable, SULT: SULT } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
