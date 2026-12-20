(function (root) {
  'use strict';

  /* Public Health Learning Foundation: randomized practice for Biostatistics for public health (course M1).
     Every number is computed in code, and every study, place and data set is invented for practice.
     ToEGen.make('M1-04', seed) returns an item in the shape graded by ToEChecker.grade (num, table or mc).
     Conventions (the same as the course's own items): sample standard deviation with n - 1; the Welch t-test unless a
     prompt says pooled; Pearson's chi-square without a continuity correction; the Wald interval for a proportion; ratio
     intervals on the log scale (risk ratio sqrt(1/a - 1/(a+b) + 1/c - 1/(c+d)), Woolf for the odds ratio, sqrt(1/a + 1/c)
     for a rate ratio); z = 1.96 for 95%; critical values a hand computation needs are given in the prompt.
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

  // ---------- invented public health contexts ----------
  const f1 = function (x) { return (x < 0 ? '-' : '') + Math.abs(Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 10) / 10).toFixed(1); };
  const f4 = function (x) { return (x < 0 ? '-' : '') + Math.abs(r4(x)).toFixed(4); };
  const r1 = function (x) { return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 10) / 10; };
  const comma = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  const SYM = [
    { what: 'systolic blood pressures (mm Hg) of adults at a workplace screening', unit: 'mm Hg', lo: 104, hi: 152 },
    { what: 'ages (years) of people vaccinated at a pop-up clinic', unit: 'years', lo: 19, hi: 74 },
    { what: 'minutes walked per day by participants in a walking program', unit: 'minutes', lo: 12, hi: 58 },
    { what: 'hemoglobin values (g/L) of pregnant people at a first prenatal visit', unit: 'g/L', lo: 102, hi: 138 },
  ];
  const SKEW = [
    { what: 'lengths of hospital stay (days) of patients admitted with pneumonia', unit: 'days', lo: 2, hi: 7, big: [24, 31, 38] },
    { what: 'days from symptom onset to a positive test among reported cases', unit: 'days', lo: 1, hi: 5, big: [17, 21, 26] },
    { what: 'emergency department wait times (minutes) on one evening', unit: 'minutes', lo: 15, hi: 60, big: [240, 290, 330] },
  ];
  function sample(r, n, lo, hi) { const xs = []; for (let i = 0; i < n; i++) xs.push(r.int(lo, hi)); return xs; }
  function binomPmf(n, k, p) { return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
  function poisPmf(k, lam) { return Math.exp(-lam + k * Math.log(lam) - lgamma(k + 1)); }
  function choose(n, k) { return Math.round(Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1))); }
  const Z = 1.96;

  // ---------- M1-01 data, variables and distributions ----------
  G['M1-01'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const m = r.pick(SYM), n = r.int(6, 9), xs = sample(r, n, m.lo, m.hi);
      if (new Set(xs).size < 4) again();
      const M = mean(xs), Md = median(xs), S = sd(xs);
      return tb({
        prompt: 'These are the ' + m.what + ' (invented): ' + list(xs) + '. Compute the mean, the median and the sample standard deviation (divide by $n - 1$). Round to two decimal places.',
        header: ['Statistic', 'Value (' + m.unit + ')'],
        rows: [['Mean', { v: r2(M) }], ['Median', { v: r2(Md) }], ['Standard deviation', { v: r2(S), tol: pathTol(S, Math.sqrt(sum(xs.map(function (x) { return (x - r2(M)) * (x - r2(M)); })) / (n - 1)), 0.011) }]],
        hints: ['Sort the values to find the median; with an even count it is the mean of the middle two.', 'Sum the squared deviations from the mean and divide by $n - 1 = ' + (n - 1) + '$ before taking the square root.'],
        why: 'Sorted: ' + list(xs.slice().sort(function (a, b) { return a - b; })) + '. Mean $= ' + sum(xs) + '/' + n + ' = ' + f2(M) + '$; median $= ' + f2(Md) + '$; the squared deviations add to ' + f2(sum(xs.map(function (x) { return (x - M) * (x - M); }))) + ', so $s = \\sqrt{' + f2(sum(xs.map(function (x) { return (x - M) * (x - M); }))) + '/' + (n - 1) + '} = ' + f2(S) + '$ ' + m.unit + '.',
        meta: { kind: kind, xs: xs },
      });
    }
    if (kind === 1) {
      const m = r.pick(SKEW), n = r.int(7, 9), xs = sample(r, n - 1, m.lo, m.hi).concat([r.pick(m.big)]);
      const M = mean(xs), Md = median(xs);
      if (M - Md < 2) again();
      const xsShown = r.shuffle(xs);
      return mc(r, {
        prompt: 'These are the ' + m.what + ' (invented): ' + list(xsShown) + '. The mean is ' + f2(M) + ' and the median is ' + f2(Md) + '. Which summary best describes a typical value, and why?',
        right: 'The median (' + f2(Md) + '), because one very long value pulls the mean up and the distribution is right-skewed.',
        wrong: ['The mean (' + f2(M) + '), because it uses every value and is always the most representative summary.',
          'The mean (' + f2(M) + '), because a right-skewed distribution has its mean below the median.',
          'Neither: with one extreme value the data should be summarized by the range alone.'],
        hints: ['Look for one value far from the rest, and ask which summary it moves.'],
        why: 'One value (' + Math.max.apply(null, xs) + ' ' + m.unit + ') sits far above the others. It raises the mean to ' + f2(M) + ' but barely moves the median (' + f2(Md) + '). For right-skewed data report the median, with the interquartile range or the full range, and say how many extreme values there were.',
        meta: { kind: kind, xs: xs },
      });
    }
    const mu = r.int(118, 132), s = r.int(11, 18), x = mu + r.pick([-1, 1]) * r.int(8, 30);
    const z = (x - mu) / s;
    return num({
      prompt: 'In an invented screening program, systolic blood pressure had a mean of ' + mu + ' mm Hg and a standard deviation of ' + s + ' mm Hg. What is the $z$-score of a person whose systolic pressure was ' + x + ' mm Hg? Round to two decimal places.',
      answer: r2(z), tol: TOL2,
      hints: ['$z = (x - \\bar{x})/s$: how many standard deviations the value lies from the mean.'],
      why: '$z = (' + x + ' - ' + mu + ')/' + s + ' = ' + f2(z) + '$: the value is ' + f2(Math.abs(z)) + ' standard deviations ' + (z > 0 ? 'above' : 'below') + ' the mean.',
      meta: { kind: kind, mu: mu, s: s, x: x },
    });
  };

  // ---------- M1-02 the binomial and Poisson distributions ----------
  G['M1-02'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const n = r.int(8, 15), p = r.pick([0.2, 0.25, 0.3, 0.4, 0.45, 0.6]), k = Math.max(0, Math.min(n, Math.round(n * p) + r.int(-2, 2)));
      const P = binomPmf(n, k, p);
      return num({
        prompt: 'In an invented county, ' + Math.round(p * 100) + '% of adults had a flu vaccination by October. In a random sample of ' + n + ' adults, what is the probability that exactly ' + k + ' had been vaccinated? Use the binomial distribution and round to four decimal places.',
        answer: r4(P), tol: '0.0006',
        hints: ['$P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$.', '$\\binom{' + n + '}{' + k + '} = ' + choose(n, k) + '$.'],
        why: '$P(X = ' + k + ') = \\binom{' + n + '}{' + k + '}(' + p + ')^{' + k + '}(' + r2(1 - p) + ')^{' + (n - k) + '} = ' + choose(n, k) + ' \\times ' + f4(Math.pow(p, k)) + ' \\times ' + f4(Math.pow(1 - p, n - k)) + ' = ' + f4(P) + '$. In Python: `math.comb(' + n + ', ' + k + ') * ' + p + '**' + k + ' * ' + r2(1 - p) + '**' + (n - k) + '`.',
        meta: { kind: kind, n: n, p: p, k: k },
      });
    }
    if (kind === 1) {
      const n = r.int(5, 20), p = r.pick([0.02, 0.03, 0.05, 0.08, 0.1, 0.12, 0.15]);
      const P = 1 - Math.pow(1 - p, n);
      return num({
        prompt: 'In an invented outbreak, each close contact of a case has ' + (/^(8|11(?!\d)|18(?!\d))/.test(String(Math.round(p * 100))) ? 'an ' : 'a ') + Math.round(p * 100) + '% chance of being infected, independently of the others. A case had ' + n + ' close contacts. What is the probability that at least one contact is infected? Round to four decimal places.',
        answer: r4(P), tol: '0.0006',
        hints: ['"At least one" is the complement of "none": $P(X \\ge 1) = 1 - P(X = 0)$.', '$P(X = 0) = (1 - p)^n$.'],
        why: '$P(X \\ge 1) = 1 - (1 - ' + p + ')^{' + n + '} = 1 - ' + f4(Math.pow(1 - p, n)) + ' = ' + f4(P) + '$. Independence is an assumption: contacts in one household share exposures, which makes infections cluster.',
        meta: { kind: kind, n: n, p: p },
      });
    }
    const lam = r.pick([1.2, 1.5, 1.8, 2.0, 2.4, 2.6, 3.0, 3.5]), k = r.int(Math.ceil(lam) + 1, Math.ceil(lam) + 4);
    let below = 0; for (let j = 0; j < k; j++) below += poisPmf(j, lam);
    const P = 1 - below;
    return num({
      prompt: 'An invented state averages ' + lam + ' reported cases of a rare infection per month, and cases arrive independently (a Poisson process). What is the probability of ' + k + ' or more cases in a month? Round to four decimal places.',
      answer: r4(P), tol: '0.0006',
      hints: ['$P(X \\ge ' + k + ') = 1 - P(X \\le ' + (k - 1) + ')$.', '$P(X = j) = e^{-\\lambda}\\lambda^j/j!$ with $\\lambda = ' + lam + '$.'],
      why: 'Add $P(X = 0)$ through $P(X = ' + (k - 1) + ')$: ' + Array.from({ length: k }, function (u, j) { return f4(poisPmf(j, lam)); }).join(' + ') + ' = ' + f4(below) + '. So $P(X \\ge ' + k + ') = 1 - ' + f4(below) + ' = ' + f4(P) + '$. In Python: `1 - phstats.poisson_cdf(' + (k - 1) + ', ' + lam + ')`.',
      meta: { kind: kind, lam: lam, k: k },
    });
  };

  // ---------- M1-03 sampling distributions and confidence intervals ----------
  G['M1-03'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const n = r.int(12, 30), m = r.pick([{ what: 'daily sodium intake (mg)', mu: [2900, 3600], s: [700, 1100], d: 0 }, { what: 'hours of sleep a night', mu: [6.2, 7.4], s: [0.9, 1.5], d: 1 }, { what: 'systolic blood pressure (mm Hg)', mu: [118, 134], s: [11, 19], d: 0 }]);
      const xbar = m.d ? r1(m.mu[0] + r.rand() * (m.mu[1] - m.mu[0])) : r.int(m.mu[0], m.mu[1]);
      const s = m.d ? r1(m.s[0] + r.rand() * (m.s[1] - m.s[0])) : r.int(m.s[0], m.s[1]);
      const tc = r3(tCrit(n - 1)), se = s / Math.sqrt(n), lo = xbar - tc * se, hi = xbar + tc * se;
      const loR = xbar - tc * r2(se), hiR = xbar + tc * r2(se);
      return tb({
        prompt: 'An invented random sample of ' + n + ' adults had mean ' + m.what + ' of ' + xbar + ' with a standard deviation of ' + s + '. Build the 95% confidence interval for the population mean. The $t$ critical value with ' + (n - 1) + ' degrees of freedom is ' + tc.toFixed(3) + '. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Standard error', { v: r2(se) }], ['Lower limit', { v: r2(lo), tol: pathTol(lo, loR, 0.011) }], ['Upper limit', { v: r2(hi), tol: pathTol(hi, hiR, 0.011) }]],
        hints: ['$SE = s/\\sqrt{n}$.', 'The interval is $\\bar{x} \\pm t^* \\times SE$.'],
        why: '$SE = ' + s + '/\\sqrt{' + n + '} = ' + f2(se) + '$; the margin is $' + tc.toFixed(3) + ' \\times ' + f2(se) + ' = ' + f2(tc * se) + '$, so the interval is ' + f2(lo) + ' to ' + f2(hi) + '.',
        meta: { kind: kind, n: n, xbar: xbar, s: s, tc: tc },
      });
    }
    if (kind === 1) {
      const n = r.int(8, 40) * 10, x = r.int(Math.round(n * 0.12), Math.round(n * 0.7)), p = x / n;
      const se = Math.sqrt(p * (1 - p) / n), lo = p - Z * se, hi = p + Z * se;
      const loR = r3(p) - Z * r4(se), hiR = r3(p) + Z * r4(se);
      const what = r.pick(['reported eating five servings of fruit and vegetables a day', 'had a dental visit in the past year', 'knew the signs of a stroke', 'had a working smoke alarm at home']);
      return tb({
        prompt: 'In an invented survey of ' + n + ' randomly sampled households, ' + x + ' ' + what + '. Build the 95% Wald confidence interval for the population proportion, $\\hat{p} \\pm 1.96\\sqrt{\\hat{p}(1-\\hat{p})/n}$. Give the proportions to three decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Sample proportion', { v: r3(p), tol: 0.0011 }], ['Lower limit', { v: r3(lo), tol: pathTol(lo, loR, 0.0011) }], ['Upper limit', { v: r3(hi), tol: pathTol(hi, hiR, 0.0011) }]],
        hints: ['$\\hat{p} = ' + x + '/' + n + '$.', 'The standard error is $\\sqrt{\\hat{p}(1-\\hat{p})/n}$.'],
        why: '$\\hat{p} = ' + f3(p) + '$, $SE = \\sqrt{' + f3(p) + ' \\times ' + f3(1 - p) + '/' + n + '} = ' + f4(se) + '$, so the interval is $' + f3(p) + ' \\pm ' + f4(Z * se) + '$: ' + f3(lo) + ' to ' + f3(hi) + '.',
        meta: { kind: kind, n: n, x: x },
      });
    }
    const s = r.int(8, 30), n = r.pick([16, 25, 36, 49, 64, 81, 100, 144]);
    return num({
      prompt: 'An invented measurement has a standard deviation of ' + s + ' units in the population. What is the standard error of the mean of a random sample of ' + n + ' people? Round to two decimal places.',
      answer: r2(s / Math.sqrt(n)), tol: TOL2,
      hints: ['$SE = \\sigma/\\sqrt{n}$; quadrupling $n$ halves the standard error.'],
      why: '$SE = ' + s + '/\\sqrt{' + n + '} = ' + s + '/' + Math.sqrt(n) + ' = ' + f2(s / Math.sqrt(n)) + '$.',
      meta: { kind: kind, s: s, n: n },
    });
  };

  // ---------- M1-04 hypothesis tests, p-values and errors ----------
  G['M1-04'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0 || kind === 1) {
      const p0 = r.pick([0.8, 0.85, 0.9, 0.95]), n = r.int(10, 40) * 10;
      const x = Math.round(n * (p0 + r.pick([-1, 1]) * (0.01 + r.rand() * 0.06)));
      if (x >= n || x <= 0) again();
      const ph = x / n, se = Math.sqrt(p0 * (1 - p0) / n), z = (ph - p0) / se;
      if (Math.abs(Math.abs(z) - Z) < 0.08) again();
      const what = r.pick(['two-year-olds up to date on measles vaccination', 'adults screened for colorectal cancer on schedule', 'pregnant people with a first-trimester prenatal visit']);
      const ctx = 'An invented health department targets ' + Math.round(p0 * 100) + '% for the share of ' + what + '. A random sample of ' + n + ' records found ' + x + ' (' + f1(100 * ph) + '%).';
      if (kind === 0) {
        const zR = (r3(ph) - p0) / r4(se);
        return num({
          prompt: ctx + ' Test $H_0: p = ' + p0 + '$ against a two-sided alternative with the one-sample $z$-test for a proportion, $z = (\\hat{p} - p_0)/\\sqrt{p_0(1-p_0)/n}$. What is $z$? Round to two decimal places.',
          answer: r2(z), tol: String(pathTol(z, zR, 0.011)),
          hints: ['Under $H_0$ the standard error uses $p_0$, not $\\hat{p}$.', '$SE = \\sqrt{' + p0 + ' \\times ' + r2(1 - p0) + '/' + n + '}$.'],
          why: '$SE = \\sqrt{' + p0 + ' \\times ' + r2(1 - p0) + '/' + n + '} = ' + f4(se) + '$, so $z = (' + f3(ph) + ' - ' + p0 + ')/' + f4(se) + ' = ' + f2(z) + '$. ' + (Math.abs(z) > Z ? 'Since $|z| > 1.96$, the difference is statistically significant at the 0.05 level.' : 'Since $|z| < 1.96$, the sample is compatible with the target at the 0.05 level.'),
          meta: { kind: kind, p0: p0, n: n, x: x },
        });
      }
      const sig = Math.abs(z) > Z, below = z < 0;
      return mc(r, {
        prompt: ctx + ' The one-sample $z$ statistic is ' + f2(z) + '. Using a two-sided test at $\\alpha = 0.05$ (critical value 1.96), what should the department conclude?',
        right: sig ? 'Reject $H_0$: the true share is probably ' + (below ? 'below' : 'above') + ' the target.' : 'Do not reject $H_0$: the sample is compatible with the target, which is not the same as proving the target is met.',
        wrong: sig ? ['Do not reject $H_0$: the sample is compatible with the target.', 'Accept $H_0$: the sample proves that the true share equals the target.', 'Reject $H_0$: the true share is probably ' + (below ? 'above' : 'below') + ' the target.']
          : ['Reject $H_0$: the true share is probably ' + (below ? 'below' : 'above') + ' the target.', 'Accept $H_0$: the sample proves that the true share equals the target exactly.', 'Reject $H_0$, because any difference from the target is meaningful.'],
        hints: ['Compare $|z|$ with 1.96, and remember that failing to reject is not proof of the null.'],
        why: '$|z| = ' + f2(Math.abs(z)) + (sig ? ' > 1.96$, so the difference is statistically significant: the evidence points to a true share ' + (below ? 'below' : 'above') + ' the target. Whether a difference of ' + f1(Math.abs(100 * (ph - p0))) + ' percentage points matters is a public health judgment, not a statistical one.' : ' < 1.96$, so the sample does not show a difference from the target. It does not prove there is none: a small sample has low power.'),
        meta: { kind: kind, p0: p0, n: n, x: x },
      });
    }
    const S = r.pick([
      ['A syndromic surveillance system signals an outbreak of gastrointestinal illness, but investigation finds only the usual background of cases.', 'A type I error (a false positive)'],
      ['A trial concludes that a smoking-cessation text program has no effect, but the program truly raises quit rates by a small amount.', 'A type II error (a false negative)'],
      ['A study plans 80% power to detect a 5-point drop in systolic blood pressure.', 'An 80% chance of a significant result if the true drop is 5 points'],
      ['A test of a new screening program uses $\\alpha = 0.05$.', 'A 5% chance of a significant result when the program truly has no effect'],
    ]);
    const all = ['A type I error (a false positive)', 'A type II error (a false negative)', 'An 80% chance of a significant result if the true drop is 5 points', 'A 5% chance of a significant result when the program truly has no effect'];
    return mc(r, {
      prompt: S[0] + ' Which description fits?',
      right: S[1], wrong: all.filter(function (x) { return x !== S[1]; }),
      hints: ['A type I error rejects a true null; a type II error fails to reject a false null; power is 1 minus the type II error rate.'],
      why: S[1] + '. ' + (S[1].indexOf('type I ') >= 0 ? 'The null (no outbreak) was true, and the system rejected it.' : S[1].indexOf('type II') >= 0 ? 'The null (no effect) was false, and the trial failed to reject it, often because the sample was too small to detect a small effect.' : S[1].indexOf('80%') >= 0 ? 'Power is the probability of rejecting the null when a specified alternative is true.' : 'The significance level is the probability of rejecting the null when it is true.'),
      meta: { kind: kind },
    });
  };

  // ---------- M1-05 comparing means ----------
  G['M1-05'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const n1 = r.int(15, 45), n2 = r.int(15, 45), m1 = r.int(120, 140), m2 = m1 - r.int(2, 12), s1 = r.int(10, 20), s2 = r.int(8, 22);
      const v1 = s1 * s1 / n1, v2 = s2 * s2 / n2, se = Math.sqrt(v1 + v2), t = (m1 - m2) / se;
      const df = Math.pow(v1 + v2, 2) / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1));
      const tR = (m1 - m2) / r2(se);
      return tb({
        prompt: 'In an invented trial, ' + n2 + ' adults in a low-sodium meal program had mean systolic blood pressure ' + m2 + ' mm Hg (SD ' + s2 + ') at 12 weeks, and ' + n1 + ' adults in usual care had mean ' + m1 + ' mm Hg (SD ' + s1 + '). Compute the Welch two-sample $t$ statistic for usual care minus the program, its standard error and its degrees of freedom (Welch-Satterthwaite). Round to two decimal places (degrees of freedom to one).',
        header: ['Quantity', 'Value'],
        rows: [['Standard error of the difference', { v: r2(se) }], ['$t$', { v: r2(t), tol: pathTol(t, tR, 0.011) }], ['Degrees of freedom', { v: r1(df), tol: 0.3 }]],
        hints: ['$SE = \\sqrt{s_1^2/n_1 + s_2^2/n_2}$.', '$\\text{df} = (s_1^2/n_1 + s_2^2/n_2)^2 / [(s_1^2/n_1)^2/(n_1 - 1) + (s_2^2/n_2)^2/(n_2 - 1)]$.'],
        why: '$s_1^2/n_1 = ' + f3(v1) + '$ and $s_2^2/n_2 = ' + f3(v2) + '$, so $SE = \\sqrt{' + f3(v1 + v2) + '} = ' + f2(se) + '$ and $t = ' + (m1 - m2) + '/' + f2(se) + ' = ' + f2(t) + '$ with ' + f1(df) + ' degrees of freedom.',
        meta: { kind: kind, n1: n1, n2: n2, m1: m1, m2: m2, s1: s1, s2: s2 },
      });
    }
    if (kind === 1) {
      const n = r.int(6, 8), before = sample(r, n, 128, 156), after = before.map(function (b) { return b - r.int(-4, 12); });
      const d = before.map(function (b, i) { return b - after[i]; });
      if (new Set(d).size < 3) again();
      const md = mean(d), sdd = sd(d), t = md / (sdd / Math.sqrt(n));
      if (!isFinite(t)) again();
      const tR = r2(md) / (r2(sdd) / Math.sqrt(n));
      return tb({
        prompt: 'An invented pilot measured systolic blood pressure (mm Hg) in the same ' + n + ' adults before and after eight weeks of a salt-reduction program.\n\n| Before | ' + before.join(' | ') + ' |\n|' + Array(n + 2).join('---|') + '\n| After | ' + after.join(' | ') + ' |\n\nCompute the mean of the differences (before minus after), their standard deviation and the paired $t$ statistic. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Mean difference', { v: r2(md) }], ['SD of the differences', { v: r2(sdd) }], ['Paired $t$', { v: r2(t), tol: pathTol(t, tR, 0.011) }]],
        hints: ['Work with the ' + n + ' differences only: before minus after for each person.', '$t = \\bar{d}/(s_d/\\sqrt{n})$ with $n - 1 = ' + (n - 1) + '$ degrees of freedom.'],
        why: 'The differences are ' + list(d) + '. Their mean is ' + f2(md) + ' and SD ' + f2(sdd) + ', so $t = ' + f2(md) + '/(' + f2(sdd) + '/\\sqrt{' + n + '}) = ' + f2(t) + '$ with ' + (n - 1) + ' degrees of freedom. A pilot without a control group cannot separate the program from regression to the mean or other changes over the eight weeks.',
        meta: { kind: kind, before: before, after: after },
      });
    }
    const n = r.int(8, 20), ms = [r.int(20, 34), r.int(20, 34), r.int(20, 34)], ss = [r.int(4, 9), r.int(4, 9), r.int(4, 9)];
    if (Math.max.apply(null, ms) - Math.min.apply(null, ms) < 3) again();
    const gm = mean(ms), msb = n * sum(ms.map(function (m) { return (m - gm) * (m - gm); })) / 2, msw = mean(ss.map(function (s) { return s * s; })), F = msb / msw;
    return tb({
      prompt: 'An invented study compared weekly minutes of vigorous activity (in tens of minutes) among adults in three neighborhoods, ' + n + ' adults each. The means were ' + list(ms) + ' and the standard deviations ' + list(ss) + '. Compute the one-way ANOVA mean squares and $F$. Round to two decimal places.',
      header: ['Quantity', 'Value'],
      rows: [['$MS_{between}$', { v: r2(msb) }], ['$MS_{within}$', { v: r2(msw) }], ['$F$', { v: r2(F), tol: pathTol(F, r2(msb) / r2(msw), 0.011) }]],
      hints: ['With equal group sizes, $MS_{within}$ is the mean of the three variances.', '$MS_{between} = n\\sum(\\bar{x}_j - \\bar{x})^2/(k - 1)$ with $k = 3$ groups.'],
      why: 'The grand mean is ' + f2(gm) + '. $MS_{between} = ' + n + ' \\times ' + f2(sum(ms.map(function (m) { return (m - gm) * (m - gm); }))) + '/2 = ' + f2(msb) + '$; $MS_{within} = (' + ss.map(function (s) { return s * s; }).join(' + ') + ')/3 = ' + f2(msw) + '$; $F = ' + f2(F) + '$ with 2 and ' + (3 * n - 3) + ' degrees of freedom (the 0.05 critical value is ' + f2(fCrit(2, 3 * n - 3)) + ').',
      meta: { kind: kind, n: n, ms: ms, ss: ss },
    });
  };

  // ---------- M1-06 contingency tables, chi-square and exact tests ----------
  G['M1-06'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const n1 = r.int(6, 20) * 10, n0 = r.int(6, 20) * 10, a = r.int(Math.round(0.15 * n1), Math.round(0.55 * n1)), c = r.int(Math.round(0.1 * n0), Math.round(0.45 * n0));
      const b = n1 - a, d = n0 - c, n = n1 + n0, m1 = a + c, m0 = b + d;
      const Ea = n1 * m1 / n, chi = n * Math.pow(a * d - b * c, 2) / (n1 * n0 * m1 * m0);
      if (Math.min(Ea, n1 * m0 / n, n0 * m1 / n, n0 * m0 / n) < 5) again();
      return tb({
        prompt: 'In an invented trial, ' + a + ' of ' + n1 + ' adults in a quit-line program and ' + c + ' of ' + n0 + ' in usual care had stopped smoking at six months. Compute the expected count of quitters in the program group under independence, and Pearson\'s chi-square statistic without a continuity correction. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Expected quitters, program group', { v: r2(Ea) }], ['$\\chi^2$', { v: r2(chi), tol: pathTol(chi, chi * 1.002, 0.011) }]],
        hints: ['Expected count $=$ row total $\\times$ column total $/$ grand total.', 'For a two-by-two table, $\\chi^2 = n(ad - bc)^2/[(a+b)(c+d)(a+c)(b+d)]$, with 1 degree of freedom.'],
        why: 'Expected $= ' + n1 + ' \\times ' + m1 + '/' + n + ' = ' + f2(Ea) + '$. $\\chi^2 = ' + n + '(' + a + ' \\times ' + d + ' - ' + b + ' \\times ' + c + ')^2/(' + n1 + ' \\times ' + n0 + ' \\times ' + m1 + ' \\times ' + m0 + ') = ' + f2(chi) + '$, ' + (chi > 3.841 ? 'above' : 'below') + ' the critical value 3.84 with 1 degree of freedom.',
        meta: { kind: kind, a: a, b: b, c: c, d: d },
      });
    }
    if (kind === 1) {
      const rows = [r.int(30, 90), r.int(30, 90)], cols = [r.int(20, 70), r.int(20, 70), r.int(20, 70)];
      const n = rows[0] + rows[1], scale = n / sum(cols);
      const colT = cols.map(function (x) { return Math.round(x * scale); });
      colT[2] = n - colT[0] - colT[1];
      if (colT[2] < 15) again();
      const E = [rows[0] * colT[0] / n, rows[0] * colT[2] / n, rows[1] * colT[1] / n];
      return tb({
        prompt: 'An invented survey cross-classified ' + n + ' adults by insurance (insured ' + rows[0] + ', uninsured ' + rows[1] + ') and their usual source of care (a doctor\'s office ' + colT[0] + ', a clinic ' + colT[1] + ', none ' + colT[2] + '). Under independence, what are the expected counts in these cells, and how many degrees of freedom does the chi-square test have? Round counts to two decimal places.',
        header: ['Cell', 'Expected count'],
        rows: [['Insured, doctor\'s office', { v: r2(E[0]) }], ['Insured, none', { v: r2(E[1]) }], ['Uninsured, clinic', { v: r2(E[2]) }], ['Degrees of freedom', { v: 2, tol: 0 }]],
        hints: ['Expected $=$ row total $\\times$ column total $/$ $n$.', 'Degrees of freedom $= (r - 1)(c - 1)$.'],
        why: 'Insured, office: $' + rows[0] + ' \\times ' + colT[0] + '/' + n + ' = ' + f2(E[0]) + '$; insured, none: $' + rows[0] + ' \\times ' + colT[2] + '/' + n + ' = ' + f2(E[1]) + '$; uninsured, clinic: $' + rows[1] + ' \\times ' + colT[1] + '/' + n + ' = ' + f2(E[2]) + '$. Degrees of freedom $= (2 - 1)(3 - 1) = 2$.',
        meta: { kind: kind, rows: rows, cols: colT },
      });
    }
    const a = r.int(1, 4), c = r.int(0, 3), n1 = r.int(8, 14), n0 = r.int(8, 14);
    const m1 = a + c, emin = Math.min(n1 * m1 / (n1 + n0), n0 * m1 / (n1 + n0));
    if (m1 < 2 || emin >= 5) again();
    return mc(r, {
      prompt: 'In an invented cluster of a rare infection, ' + a + ' of ' + n1 + ' people who used a hot tub and ' + c + ' of ' + n0 + ' who did not became ill. The smallest expected count is ' + f2(emin) + '. Which test of association fits best?',
      right: 'Fisher\'s exact test, because expected counts are small.',
      wrong: ['Pearson\'s chi-square test, because the table is two-by-two.', 'A two-sample $t$-test on the proportions ill.', 'No test can be done with so few cases.'],
      hints: ['The chi-square approximation needs expected counts of about 5 or more in every cell.'],
      why: 'With an expected count of ' + f2(emin) + ', the chi-square approximation is unreliable; Fisher\'s exact test computes the p-value from the hypergeometric distribution of the table. Small outbreaks often need exact methods.',
      meta: { kind: kind },
    });
  };

  // ---------- M1-07 risk ratios, odds ratios and their confidence intervals ----------
  G['M1-07'] = function (r) {
    const kind = r.int(0, 2);
    const n1 = r.int(8, 30) * 10, n0 = r.int(8, 30) * 10;
    const a = r.int(Math.max(5, Math.round(0.08 * n1)), Math.round(0.4 * n1)), c = r.int(Math.max(5, Math.round(0.04 * n0)), Math.round(0.3 * n0));
    const b = n1 - a, d = n0 - c, R1 = a / n1, R0 = c / n0;
    if (kind === 0) {
      const RR = R1 / R0, s = Math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0), lo = Math.exp(Math.log(RR) - Z * s), hi = Math.exp(Math.log(RR) + Z * s);
      const RRr = r2(RR), loR = Math.exp(Math.log(RRr) - Z * s), hiR = Math.exp(Math.log(RRr) + Z * s);
      if (Math.abs(RR - 1) < 0.15) again();
      return tb({
        prompt: 'In an invented cohort, ' + a + ' of ' + n1 + ' workers exposed to silica dust and ' + c + ' of ' + n0 + ' unexposed workers developed a chronic cough within five years. Compute the risk ratio and its 95% confidence interval on the log scale, $\\exp(\\ln RR \\pm 1.96\\sqrt{1/a - 1/(a+b) + 1/c - 1/(c+d)})$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Risk ratio', { v: RRr }], ['Lower limit', { v: r2(lo), tol: pathTol(lo, loR, 0.011) }], ['Upper limit', { v: r2(hi), tol: pathTol(hi, hiR, 0.011) }]],
        hints: ['Risks: $' + a + '/' + n1 + '$ and $' + c + '/' + n0 + '$.', 'Work out $\\ln RR$ and its standard error, then exponentiate the two limits.'],
        why: '$RR = ' + f3(R1) + '/' + f3(R0) + ' = ' + f2(RR) + '$; $SE(\\ln RR) = ' + f3(s) + '$; the interval is $\\exp(' + f3(Math.log(RR)) + ' \\pm 1.96 \\times ' + f3(s) + ')$ = ' + f2(lo) + ' to ' + f2(hi) + '. Report it as RR = ' + f2(RR) + ' (95% CI ' + f2(lo) + ' to ' + f2(hi) + ').',
        meta: { kind: kind, a: a, b: b, c: c, d: d },
      });
    }
    if (kind === 1) {
      const OR = (a * d) / (b * c), s = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d), lo = Math.exp(Math.log(OR) - Z * s), hi = Math.exp(Math.log(OR) + Z * s);
      const ORr = r2(OR), loR = Math.exp(Math.log(ORr) - Z * s), hiR = Math.exp(Math.log(ORr) + Z * s);
      if (Math.abs(OR - 1) < 0.15) again();
      return tb({
        prompt: 'In an invented case-control study of hip fracture in older adults, ' + a + ' of ' + n1 + ' cases and ' + c + ' of ' + n0 + ' controls took a sedating medication. Compute the odds ratio and its 95% Woolf confidence interval, $\\exp(\\ln OR \\pm 1.96\\sqrt{1/a + 1/b + 1/c + 1/d})$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Odds ratio', { v: ORr }], ['Lower limit', { v: r2(lo), tol: pathTol(lo, loR, 0.011) }], ['Upper limit', { v: r2(hi), tol: pathTol(hi, hiR, 0.011) }]],
        hints: ['Here $a$ and $b$ are exposed and unexposed cases ($' + a + '$ and $' + b + '$), $c$ and $d$ exposed and unexposed controls ($' + c + '$ and $' + d + '$).', '$OR = ad/bc$.'],
        why: '$OR = (' + a + ' \\times ' + d + ')/(' + b + ' \\times ' + c + ') = ' + f2(OR) + '$; $SE(\\ln OR) = \\sqrt{1/' + a + ' + 1/' + b + ' + 1/' + c + ' + 1/' + d + '} = ' + f3(s) + '$; the interval is ' + f2(lo) + ' to ' + f2(hi) + '. In a case-control study the odds ratio estimates the rate ratio under incidence-density sampling of controls.',
        meta: { kind: kind, a: a, b: b, c: c, d: d },
      });
    }
    const RD = R1 - R0, s = Math.sqrt(R1 * (1 - R1) / n1 + R0 * (1 - R0) / n0), lo = RD - Z * s, hi = RD + Z * s;
    return tb({
      prompt: 'In an invented trial, ' + a + ' of ' + n1 + ' children given a reminder-recall letter and ' + c + ' of ' + n0 + ' children whose families got no letter were still missing a vaccine dose at age two. Compute the risk difference (letter minus no letter) and its 95% Wald confidence interval, in percentage points to one decimal place.',
      header: ['Quantity', 'Percentage points'],
      rows: [['Risk difference', { v: r1(100 * RD), tol: 0.11 }], ['Lower limit', { v: r1(100 * lo), tol: 0.16 }], ['Upper limit', { v: r1(100 * hi), tol: 0.16 }]],
      hints: ['$RD = \\hat{p}_1 - \\hat{p}_0$.', '$SE = \\sqrt{\\hat{p}_1(1-\\hat{p}_1)/n_1 + \\hat{p}_0(1-\\hat{p}_0)/n_0}$.'],
      why: '$RD = ' + f3(R1) + ' - ' + f3(R0) + ' = ' + f3(RD) + '$ (' + f1(100 * RD) + ' points); $SE = ' + f4(s) + '$; the interval is ' + f1(100 * lo) + ' to ' + f1(100 * hi) + ' points.' + (RD < 0 ? ' The number needed to treat, $1/|RD|$, is about ' + Math.ceil(1 / Math.abs(RD)) + ' letters to prevent one child from missing a dose.' : ''),
      meta: { kind: kind, a: a, b: b, c: c, d: d },
    });
  };

  // ---------- M1-08 rates, person-time and comparing rates ----------
  G['M1-08'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0 || kind === 2) {
      const a = r.int(12, 80), c = r.int(10, 80), p1 = r.int(30, 120) * 100, p0 = r.int(30, 150) * 100;
      const R1 = 1000 * a / p1, R0 = 1000 * c / p0, IRR = R1 / R0;
      if (Math.abs(IRR - 1) < 0.15) again();
      const ctx = 'In an invented cohort of nurses, ' + a + ' needlestick injuries occurred in ' + comma(p1) + ' person-years among those working night shifts and ' + c + ' in ' + comma(p0) + ' person-years among those working days.';
      if (kind === 2) {
        return num({
          prompt: ctx + ' What is the incidence rate difference, night minus day, per 1,000 person-years? Round to two decimal places.',
          answer: r2(R1 - R0), tol: String(pathTol(R1 - R0, r2(R1) - r2(R0), 0.011)),
          hints: ['Compute each rate per 1,000 person-years first: events $\\times$ 1,000 $/$ person-years.'],
          why: 'Night: $' + a + ' \\times 1{,}000/' + comma(p1).replace(',', '{,}') + ' = ' + f2(R1) + '$; day: $' + f2(R0) + '$ per 1,000 person-years; the difference is ' + f2(R1 - R0) + ' per 1,000 person-years: about ' + f2(Math.abs(R1 - R0)) + ' ' + (R1 > R0 ? 'extra' : 'fewer') + ' injuries for every 1,000 years of night work.',
          meta: { kind: kind, a: a, c: c, p1: p1, p0: p0 },
        });
      }
      const s = Math.sqrt(1 / a + 1 / c), lo = Math.exp(Math.log(IRR) - Z * s), hi = Math.exp(Math.log(IRR) + Z * s);
      const IR = r2(IRR), loR = Math.exp(Math.log(IR) - Z * s), hiR = Math.exp(Math.log(IR) + Z * s);
      return tb({
        prompt: ctx + ' Compute both rates per 1,000 person-years, the rate ratio (night over day) and its 95% confidence interval, $\\exp(\\ln IRR \\pm 1.96\\sqrt{1/a + 1/c})$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Night rate per 1,000 person-years', { v: r2(R1) }], ['Day rate per 1,000 person-years', { v: r2(R0) }], ['Rate ratio', { v: IR, tol: pathTol(IRR, r2(R1) / r2(R0), 0.011) }], ['Lower limit', { v: r2(lo), tol: pathTol(lo, loR, 0.011) }], ['Upper limit', { v: r2(hi), tol: pathTol(hi, hiR, 0.011) }]],
        hints: ['Rate $=$ events $\\times$ 1,000 $/$ person-years.', 'The standard error of $\\ln IRR$ uses only the two event counts: $\\sqrt{1/' + a + ' + 1/' + c + '}$.'],
        why: 'Rates ' + f2(R1) + ' and ' + f2(R0) + ' per 1,000 person-years; $IRR = ' + f2(IRR) + '$; $SE(\\ln IRR) = ' + f3(s) + '$; the interval is ' + f2(lo) + ' to ' + f2(hi) + '.',
        meta: { kind: kind, a: a, c: c, p1: p1, p0: p0 },
      });
    }
    const n = r.int(6, 8), times = [], events = [];
    for (let i = 0; i < n; i++) { times.push(r.int(1, 10) / 2); events.push(r.rand() < 0.35 ? 1 : 0); }
    const E = sum(events), PT = sum(times);
    if (E === 0 || E === n) again();
    const rate = 100 * E / PT;
    const rows = times.map(function (t, i) { return '| ' + (i + 1) + ' | ' + t + ' | ' + (events[i] ? 'developed diabetes' : 'no event; follow-up ended') + ' |'; }).join('\n');
    return tb({
      prompt: 'An invented study followed ' + n + ' adults with prediabetes. Each row gives the years of follow-up until diabetes or the end of follow-up.\n\n| Person | Years followed | Outcome |\n|---|---|---|\n' + rows + '\n\nCompute the total person-years, the number of new cases and the incidence rate per 100 person-years (two decimal places).',
      header: ['Quantity', 'Value'],
      rows: [['Person-years', { v: PT, tol: 0.01 }], ['New cases', { v: E, tol: 0 }], ['Rate per 100 person-years', { v: r2(rate) }]],
      hints: ['Every person contributes time until the event or the end of follow-up, whichever comes first.', 'Rate $=$ cases $\\times$ 100 $/$ person-years.'],
      why: 'Person-years $= ' + times.join(' + ') + ' = ' + PT + '$; ' + E + ' new cases; rate $= ' + E + ' \\times 100/' + PT + ' = ' + f2(rate) + '$ per 100 person-years. With so few events, the rate is very imprecise.',
      meta: { kind: kind, times: times, events: events },
    });
  };

  // ---------- M1-09 correlation and simple linear regression ----------
  G['M1-09'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const n = r.int(5, 7), b = r.pick([-1, 1]) * (0.4 + r.rand() * 1.2);
      const x = r.shuffle([2, 4, 5, 7, 8, 10, 11, 13, 14].slice(0, 9)).slice(0, n).sort(function (u, v) { return u - v; });
      const y = x.map(function (xx) { return Math.round(30 + b * xx + r.int(-3, 3)); });
      const P = pearson(x, y), slope = P.sxy / P.sxx, icpt = P.my - slope * P.mx;
      if (Math.abs(P.r) < 0.3 || new Set(y).size < 3) again();
      return tb({
        prompt: 'An invented study of ' + n + ' counties recorded the percentage of adults who smoke ($x$) and the rate of hospital admissions for chronic lung disease per 10,000 adults ($y$).\n\n| $x$ | ' + x.join(' | ') + ' |\n|' + Array(n + 2).join('---|') + '\n| $y$ | ' + y.join(' | ') + ' |\n\nCompute the least-squares slope, the intercept and Pearson\'s $r$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Slope $b_1$', { v: r2(slope) }], ['Intercept $b_0$', { v: r2(icpt), tol: pathTol(icpt, P.my - r2(slope) * P.mx, 0.011) }], ['$r$', { v: r2(P.r) }]],
        hints: ['$b_1 = S_{xy}/S_{xx}$ with $S_{xy} = \\sum(x - \\bar{x})(y - \\bar{y})$ and $S_{xx} = \\sum(x - \\bar{x})^2$.', '$b_0 = \\bar{y} - b_1\\bar{x}$; $r = S_{xy}/\\sqrt{S_{xx}S_{yy}}$.'],
        why: '$\\bar{x} = ' + f2(P.mx) + '$, $\\bar{y} = ' + f2(P.my) + '$, $S_{xy} = ' + f2(P.sxy) + '$, $S_{xx} = ' + f2(P.sxx) + '$, $S_{yy} = ' + f2(P.syy) + '$. Slope $' + f2(slope) + '$, intercept $' + f2(icpt) + '$, $r = ' + f2(P.r) + '$. These are counties, not people: an ecological association does not show that smokers are the ones admitted.',
        meta: { kind: kind, x: x, y: y },
      });
    }
    if (kind === 1) {
      const b0 = r1(4.2 + r.rand() * 1.2), b1 = r3(0.02 + r.rand() * 0.015), age = r.int(25, 75);
      const yhat = b0 - b1 * age;
      return num({
        prompt: 'In an invented sample of adults who never smoked, the fitted line for lung function was $\\widehat{FEV_1} = ' + b0 + ' - ' + b1 + ' \\times \\text{age}$, with $FEV_1$ in liters and age in years (data from ages 25 to 75). What is the predicted $FEV_1$ at age ' + age + '? Round to two decimal places.',
        answer: r2(yhat), tol: TOL2,
        hints: ['Substitute the age into the equation.'],
        why: '$' + b0 + ' - ' + b1 + ' \\times ' + age + ' = ' + f2(yhat) + '$ liters. The slope means about ' + Math.round(b1 * 1000) + ' mL less per year of age on average; predictions outside ages 25 to 75 would be extrapolation.',
        meta: { kind: kind, b0: b0, b1: b1, age: age },
      });
    }
    const rr = r2(r.pick([-1, 1]) * (0.2 + r.rand() * 0.7));
    return num({
      prompt: 'In an invented study of ' + r.int(40, 200) + ' census tracts, the correlation between median household income and the rate of preventable hospital stays was $r = ' + f2(rr) + '$. What percentage of the variation in the rate is accounted for by a straight-line relationship with income? Round to one decimal place.',
      answer: r1(100 * rr * rr), tol: '0.11', unit: '%',
      hints: ['In simple linear regression, $R^2 = r^2$.'],
      why: '$r^2 = (' + f2(rr) + ')^2 = ' + f4(rr * rr) + '$, about ' + f1(100 * rr * rr) + '% of the variance. The rest reflects other causes and noise; and an association between tracts does not by itself show what income does for any person.',
      meta: { kind: kind, r: rr },
    });
  };

  // ---------- M1-10 multiple linear regression and confounding ----------
  G['M1-10'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const b0 = r.int(92, 104), bAge = r2(0.3 + r.rand() * 0.4), bSalt = r2(1 + r.rand() * 2), bAct = r2(-(0.5 + r.rand() * 2));
      const age = r.int(30, 70), salt = r.int(2, 6), act = r.pick([0, 1]);
      const yhat = b0 + bAge * age + bSalt * salt + bAct * act;
      return num({
        prompt: 'An invented regression of systolic blood pressure (mm Hg) gave $\\hat{y} = ' + b0 + ' + ' + f2(bAge) + '\\,\\text{age} + ' + f2(bSalt) + '\\,\\text{sodium} ' + f2(bAct).replace('-', '- ') + '\\,\\text{active}$, with age in years, sodium in grams a day and active $= 1$ for adults meeting the activity guideline. What is the predicted pressure for a ' + age + '-year-old eating ' + salt + ' g of sodium a day who is ' + (act ? '' : 'not ') + 'active? Round to two decimal places.',
        answer: r2(yhat), tol: TOL2,
        hints: ['Substitute each value, with active $= ' + act + '$.'],
        why: '$' + b0 + ' + ' + f2(bAge) + ' \\times ' + age + ' + ' + f2(bSalt) + ' \\times ' + salt + ' ' + f2(bAct).replace('-', '- ') + ' \\times ' + act + ' = ' + f2(yhat) + '$ mm Hg.',
        meta: { kind: kind, b0: b0, bAge: bAge, bSalt: bSalt, bAct: bAct, age: age, salt: salt, act: act },
      });
    }
    if (kind === 1) {
      const crude = r2(1.5 + r.rand() * 4), adj = r2(crude * (0.45 + r.rand() * 0.5));
      const pc = 100 * (crude - adj) / adj;
      return num({
        prompt: 'In an invented study, the crude regression coefficient for daily hours of screen time on a depression score was ' + f2(crude) + ' points per hour. After adjustment for sleep duration it was ' + f2(adj) + '. By what percentage did the coefficient change, using the change-in-estimate formula $(b_{\\text{crude}} - b_{\\text{adjusted}})/b_{\\text{adjusted}} \\times 100$? Round to one decimal place.',
        answer: r1(pc), tol: '0.11', unit: '%',
        hints: ['Use the adjusted coefficient as the denominator, as the formula states.'],
        why: '$(' + f2(crude) + ' - ' + f2(adj) + ')/' + f2(adj) + ' \\times 100 = ' + f1(pc) + '\\%$. A change of more than about 10% is a common rule of thumb for confounding, but only if sleep is a confounder: if screen time affects depression partly by shortening sleep, sleep is a mediator and adjusting for it removes part of the effect.',
        meta: { kind: kind, crude: crude, adj: adj },
      });
    }
    const b = r2(r.pick([-1, 1]) * (0.5 + r.rand() * 3));
    const right = 'Among adults of the same age and sex, each additional year of schooling is associated with a ' + f2(Math.abs(b)) + '-point ' + (b > 0 ? 'higher' : 'lower') + ' average score.';
    return mc(r, {
      prompt: 'An invented multiple regression of a health literacy score on years of schooling, age and sex gave a coefficient of ' + f2(b) + ' for years of schooling. Which interpretation is correct?',
      right: right,
      wrong: ['Each additional year of schooling causes the score of every person to change by ' + f2(b) + ' points.',
        'Years of schooling explains ' + f2(Math.abs(b)) + '% of the variation in the score.',
        'Among adults of the same age and sex, each additional point of the score is associated with ' + f2(Math.abs(b)) + ' more years of schooling.'],
      hints: ['A coefficient in a multiple regression compares people who differ by one unit in that variable and have the same values of the others.'],
      why: right + ' It is an average association, not a causal effect for each person, and it describes the outcome per unit of the predictor, not the other way around.',
      meta: { kind: kind, b: b },
    });
  };

  // ---------- M1-11 logistic regression ----------
  G['M1-11'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const beta = r3(r.pick([-1, 1]) * (0.2 + r.rand() * 1.1)), se = r3(0.08 + r.rand() * 0.25);
      const OR = Math.exp(beta), lo = Math.exp(beta - Z * se), hi = Math.exp(beta + Z * se);
      return tb({
        prompt: 'An invented logistic regression of flu vaccination (yes or no) among adults gave a coefficient of ' + beta.toFixed(3) + ' (standard error ' + se.toFixed(3) + ') for having a regular source of care, adjusted for age and insurance. Compute the adjusted odds ratio and its 95% confidence interval. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Odds ratio', { v: r2(OR) }], ['Lower limit', { v: r2(lo) }], ['Upper limit', { v: r2(hi) }]],
        hints: ['$OR = e^{\\beta}$.', 'The interval is $e^{\\beta \\pm 1.96\\,SE}$: compute it on the coefficient scale, then exponentiate.'],
        why: '$OR = e^{' + beta.toFixed(3) + '} = ' + f2(OR) + '$; the interval is $e^{' + beta.toFixed(3) + ' \\pm 1.96 \\times ' + se.toFixed(3) + '}$ = ' + f2(lo) + ' to ' + f2(hi) + '. Vaccination is common, so this odds ratio would overstate the risk ratio.',
        meta: { kind: kind, beta: beta, se: se },
      });
    }
    if (kind === 1) {
      const b0 = r2(-(3 + r.rand() * 2)), b1 = r3(0.03 + r.rand() * 0.04), age = r.int(30, 80);
      const lp = b0 + b1 * age, p = 1 / (1 + Math.exp(-lp));
      return num({
        prompt: 'An invented logistic model for having hypertension gave $\\text{logit}(p) = ' + f2(b0) + ' + ' + b1.toFixed(3) + ' \\times \\text{age}$, with age in years. What is the predicted probability for a ' + age + '-year-old? Round to three decimal places.',
        answer: r3(p), tol: '0.0015',
        hints: ['Compute the linear predictor first, then $p = 1/(1 + e^{-\\text{logit}})$.'],
        why: 'Logit $= ' + f2(b0) + ' + ' + b1.toFixed(3) + ' \\times ' + age + ' = ' + f3(lp).replace(/^/, lp < 0 ? '-' : '') + '$; $p = 1/(1 + e^{' + f3(-lp).replace(/^/, -lp < 0 ? '-' : '') + '}) = ' + f3(p) + '$.',
        meta: { kind: kind, b0: b0, b1: b1, age: age },
      });
    }
    const b = r3(0.3 + r.rand() * 1.2), OR = Math.exp(b);
    return mc(r, {
      prompt: 'In an invented logistic regression of current asthma on living within 150 meters of a major road (1 = yes), adjusted for age, sex and smoking at home, the coefficient was ' + b.toFixed(3) + ' ($e^{' + b.toFixed(3) + '} = ' + f2(OR) + '$). Which interpretation is correct?',
      right: 'Adjusted for age, sex and smoking at home, the odds of asthma are ' + f2(OR) + ' times as high for people living near a major road.',
      wrong: ['People living near a major road are ' + f2(OR) + ' times as likely to have asthma, whatever the prevalence.',
        'Living near a major road raises the probability of asthma by ' + b.toFixed(3) + ' percentage points.',
        'Adjusted for age, sex and smoking at home, ' + Math.round(100 * b) + '% of asthma is caused by living near a major road.'],
      hints: ['Exponentiating a logistic coefficient gives an odds ratio, not a risk ratio or a difference in probability.'],
      why: '$e^{\\beta}$ is the adjusted odds ratio. It approximates the risk ratio only when the outcome is rare; asthma is common enough that the risk ratio would be smaller. The coefficient itself is a difference in log odds.',
      meta: { kind: kind, b: b },
    });
  };

  // ---------- M1-12 nonparametric methods, sample size, power and reporting ----------
  G['M1-12'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const p = r.pick([0.1, 0.2, 0.3, 0.4, 0.5]), E = r.pick([0.02, 0.03, 0.04, 0.05]);
      const n = Math.ceil(Z * Z * p * (1 - p) / (E * E) - 1e-9);
      return num({
        prompt: 'An invented health department plans a survey to estimate the share of adults who had a blood pressure check in the past year. A pilot suggests about ' + Math.round(100 * p) + '%. How many adults are needed for a 95% margin of error of ' + Math.round(100 * E) + ' percentage points, $n = 1.96^2 p(1-p)/E^2$, rounded up?',
        answer: n, tol: '0.01',
        hints: ['Use $p = ' + p + '$ and $E = ' + E + '$, and round up to the next whole person.'],
        why: '$n = 1.96^2 \\times ' + p + ' \\times ' + r2(1 - p) + '/' + E + '^2 = ' + f2(Z * Z * p * (1 - p) / (E * E)) + '$, so ' + n + ' adults (before allowing for nonresponse, which raises the number to invite).',
        meta: { kind: kind, p: p, E: E },
      });
    }
    if (kind === 1) {
      const sigma = r.int(8, 20), delta = r.int(3, 10);
      const raw = 2 * Math.pow(1.96 + 0.84, 2) * sigma * sigma / (delta * delta), n = Math.ceil(raw - 1e-9);
      if (n < 8) again();
      return num({
        prompt: 'An invented trial will compare mean systolic blood pressure between two groups. The standard deviation is about ' + sigma + ' mm Hg, and the smallest difference worth detecting is ' + delta + ' mm Hg. With a two-sided $\\alpha = 0.05$ ($z = 1.96$) and 80% power ($z = 0.84$), how many participants are needed per group, $n = 2(z_{\\alpha/2} + z_{\\beta})^2\\sigma^2/\\Delta^2$, rounded up?',
        answer: n, tol: '0.01',
        hints: ['$(1.96 + 0.84)^2 = 7.84$.'],
        why: '$n = 2 \\times 7.84 \\times ' + sigma * sigma + '/' + delta * delta + ' = ' + f2(raw) + '$, so ' + n + ' per group, ' + 2 * n + ' in all, before allowing for dropout. Halving the difference to detect would multiply the sample size by four.',
        meta: { kind: kind, sigma: sigma, delta: delta },
      });
    }
    const S = r.pick([
      ['Two independent groups of 12 patients each, with hospital stays (days) that are strongly right-skewed with a few very long stays.', 'The Wilcoxon rank-sum (Mann-Whitney) test'],
      ['The same 10 adults rated their pain before and after a program, on a 0 to 10 scale with skewed differences.', 'The Wilcoxon signed-rank test'],
      ['Three independent groups of 9 children each, with skewed numbers of missed school days.', 'The Kruskal-Wallis test'],
    ]);
    const all = ['The Wilcoxon rank-sum (Mann-Whitney) test', 'The Wilcoxon signed-rank test', 'The Kruskal-Wallis test', 'Pearson\'s chi-square test'];
    return mc(r, {
      prompt: 'Invented data: ' + S[0] + ' Which rank-based test fits the design?',
      right: S[1], wrong: all.filter(function (x) { return x !== S[1]; }),
      hints: ['Match the test to the design: two independent groups, paired measurements, or more than two groups.'],
      why: S[1] + ' fits: ' + (S[1].indexOf('rank-sum') >= 0 ? 'it compares two independent groups using ranks, so a few very long stays do not dominate.' : S[1].indexOf('signed-rank') >= 0 ? 'it ranks the paired differences, so it suits repeated measurements on the same people.' : 'it extends the rank-sum test to more than two independent groups.') + ' Chi-square is for categorical outcomes.',
      meta: { kind: kind },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _stats: { mean: mean, sd: sd, median: median, pearson: pearson, normCdf: normCdf, tCdf: tCdf, tCrit: tCrit, chi2Crit: chi2Crit, fCrit: fCrit } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
