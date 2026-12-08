(function (root) {
  'use strict';

  /* Psychology Learning Foundation: randomized statistics practice for Statistics for the behavioral sciences (course C2).
     Every number is computed in code, and every study, participant and data set is invented for practice.
     ToEGen.make('C2-04', seed) returns an item in the shape graded by ToEChecker.grade (num, table or mc).
     Conventions (the same as the course's own items): sample standard deviation with n - 1; z = (x - M) / SD; two-tailed
     tests at alpha = .05 unless stated; critical values and normal probabilities are given in the prompt, as a printed
     table would give them. A generator may attach non-enumerable test metadata as `$m`; make() hides it as `item.meta`. */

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

  // ---------- invented study contexts ----------
  const NAMES = ['Ava', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid', 'Grace', 'Hiro', 'Imani', 'Jonah', 'Keiko', 'Luis', 'Mira', 'Nate', 'Olu', 'Priya'];
  const MEASURES = [
    { what: 'scores on a 20-item vocabulary test', unit: 'points', lo: 6, hi: 20 },
    { what: 'numbers of words recalled from a 24-word list', unit: 'words', lo: 5, hi: 20 },
    { what: 'hours of sleep the night before a test', unit: 'hours', lo: 4, hi: 10 },
    { what: 'scores on an invented 30-point stress scale', unit: 'points', lo: 4, hi: 28 },
    { what: 'numbers of puzzles solved in ten minutes', unit: 'puzzles', lo: 1, hi: 12 },
    { what: 'minutes spent studying before a quiz', unit: 'minutes', lo: 10, hi: 60 },
  ];
  // measures where one extreme score is realistic
  const SKEWED = [
    { what: 'reaction times in milliseconds on a simple detection task', lo: 250, hi: 420, big: [1150, 1400, 1800] },
    { what: 'minutes taken to finish an online survey', lo: 8, hi: 16, big: [55, 70, 95] },
    { what: 'numbers of text messages sent in one day', lo: 10, hi: 60, big: [400, 520, 650] },
    { what: 'days absent from school in one year', lo: 0, hi: 6, big: [38, 45, 60] },
  ];
  function sample(r, n, lo, hi) { const xs = []; for (let i = 0; i < n; i++) xs.push(r.int(lo, hi)); return xs; }

  // ---------- C2-01 describing data ----------
  G['C2-01'] = function (r) {
    const m = r.pick(MEASURES), n = r.int(6, 9), xs = sample(r, n, m.lo, m.hi);
    if (new Set(xs).size < 4) again();
    const M = mean(xs), Md = median(xs), S = sd(xs), rng = Math.max.apply(null, xs) - Math.min.apply(null, xs);
    const kind = r.int(0, 2);
    if (kind === 0) {
      return tb({
        prompt: 'A class project recorded ' + m.what + ' for ' + n + ' participants: ' + list(xs) + '. Complete the descriptive statistics. Use the sample standard deviation (divide by $n - 1$), and round to two decimal places.',
        header: ['Statistic', 'Value'],
        rows: [['Mean', { v: r2(M) }], ['Median', { v: r2(Md) }], ['Range', { v: rng, tol: 0.5 }], ['Standard deviation', { v: r2(S) }]],
        hints: ['The median is the middle score after sorting; with an even number of scores, average the two middle ones.', 'Sum the squared deviations from the mean, divide by $n - 1 = ' + (n - 1) + '$, then take the square root.'],
        why: 'Sorted: ' + list(xs.slice().sort(function (a, b) { return a - b; })) + '. The mean is $' + sum(xs) + ' / ' + n + ' = ' + f2(M) + '$, the median is ' + f2(Md) + ', and the range is ' + Math.max.apply(null, xs) + ' − ' + Math.min.apply(null, xs) + ' = ' + rng + '. The sum of squared deviations is ' + f2(variance(xs) * (n - 1)) + ', so $s^2 = ' + f2(variance(xs) * (n - 1)) + ' / ' + (n - 1) + ' = ' + f2(variance(xs)) + '$ and $s = ' + f2(S) + '$.',
        meta: { kind: kind },
      });
    }
    if (kind === 1) {
      return num({
        prompt: 'Find the sample standard deviation (divide by $n - 1$) of these ' + m.what + ': ' + list(xs) + '. Round to two decimal places.',
        answer: r2(S),
        hints: ['First find the mean, ' + tex('M') + '.', 'Square each deviation from the mean, add them, divide by $n - 1$ and take the square root.'],
        why: 'The mean is ' + f2(M) + '. The squared deviations sum to ' + f2(variance(xs) * (n - 1)) + '; dividing by ' + (n - 1) + ' gives the variance ' + f2(variance(xs)) + ', and its square root is ' + f2(S) + '.',
        meta: { kind: kind },
      });
    }
    // skewed data: which center?
    const sk = r.pick(SKEWED), base = sample(r, n - 1, sk.lo, sk.hi), big = r.pick(sk.big);
    const ys = base.concat([big]), My = mean(ys), Mdy = median(ys);
    if (My - Mdy < 2) again();
    return mc(r, {
      prompt: 'A small study recorded ' + sk.what + ' for ' + ys.length + ' people: ' + list(r.shuffle(ys)) + '. Which value best describes a typical person, and why?',
      right: 'The median, ' + f2(Mdy) + ', because the one extreme score pulls the mean up',
      wrong: ['The mean, ' + f2(My) + ', because it uses every score', 'The mode, because it is always the most representative value', 'The range, because it shows the spread'],
      hints: ['Look for a score far from the rest.', 'Which measure of center is resistant to an extreme score?'],
      why: 'One score (' + big + ') is far above the others, so the mean (' + f2(My) + ') is pulled toward it, while the median (' + f2(Mdy) + ') stays with the bulk of the data. For skewed data or data with an outlier, report the median (and say why). The mode is not always representative, and the range describes spread, not a typical value.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-02 z-scores, percentiles and the normal distribution ----------
  const SCALES = [
    { name: 'an IQ-style ability test', M: 100, SD: 15 }, { name: 'a T-scored anxiety measure', M: 50, SD: 10 },
    { name: 'a college entrance exam section', M: 500, SD: 100 }, { name: 'a reading fluency test', M: 120, SD: 24 },
    { name: 'a memory test', M: 40, SD: 8 }, { name: 'a job-knowledge test', M: 70, SD: 12 },
  ];
  G['C2-02'] = function (r) {
    const s = r.pick(SCALES), kind = r.int(0, 3);
    const zRaw = r.pick([-1, 1]) * r.int(10, 240) / 100;
    const x = Math.round(s.M + zRaw * s.SD);
    const z = r2((x - s.M) / s.SD);
    if (Math.abs(z) < 0.1 || Math.abs(z) > 2.6) again();
    if (kind === 0) {
      return num({
        prompt: 'Scores on ' + s.name + ' are normally distributed with a mean of ' + s.M + ' and a standard deviation of ' + s.SD + '. ' + r.pick(NAMES) + ' scores ' + x + '. What is the z-score? Round to two decimal places.',
        answer: z,
        hints: ['$z = (x - M) / SD$.'],
        why: '$z = (' + x + ' - ' + s.M + ') / ' + s.SD + ' = ' + f2(z) + '$: the score is ' + f2(Math.abs(z)) + ' standard deviations ' + (z > 0 ? 'above' : 'below') + ' the mean.',
        meta: { kind: kind },
      });
    }
    if (kind === 1) {
      const pBelow = normCdf(z), above = r.int(0, 1) === 1;
      const pa = Math.abs(z), tableP = r4(normCdf(pa));
      const ans = above ? (z > 0 ? (1 - tableP) : tableP) : (z > 0 ? tableP : (1 - tableP));
      return num({
        prompt: 'Scores on ' + s.name + ' are normally distributed with a mean of ' + s.M + ' and a standard deviation of ' + s.SD + '. What percentage of people score ' + (above ? 'above ' : 'below ') + x + '? A table gives $P(Z < ' + f2(pa) + ') = ' + prob(tableP) + '$. Round to two decimal places.',
        answer: r2(ans * 100), unit: '%', tol: '0.006',
        hints: ['Convert ' + x + ' to a z-score first.', 'The table gives the area below a positive z; use symmetry and $1 - p$ for the other tail.'],
        why: '$z = (' + x + ' - ' + s.M + ') / ' + s.SD + ' = ' + f2(z) + '$. The area below $' + f2(pa) + '$ is ' + prob(tableP) + ', so the area ' + (above ? 'above' : 'below') + ' $' + f2(z) + '$ is ' + prob(ans) + ', or ' + f2(ans * 100) + '%.',
        meta: { kind: kind, pBelow: pBelow },
      });
    }
    if (kind === 2) {
      const zz = r.pick([-1, 1]) * r.int(5, 250) / 100;
      const raw = s.M + zz * s.SD;
      return num({
        prompt: 'On ' + s.name + ' (mean ' + s.M + ', standard deviation ' + s.SD + '), what raw score corresponds to $z = ' + f2(zz) + '$? Round to two decimal places.',
        answer: r2(raw),
        hints: ['Rearrange the z formula: $x = M + z \\times SD$.'],
        why: '$x = ' + s.M + ' + (' + f2(zz) + ')(' + s.SD + ') = ' + f2(raw) + '$.',
        meta: { kind: kind },
      });
    }
    if (s.M === 50 && s.SD === 10) again();          // already T-scored
    const xs = [0, 1, 2].map(function () { return Math.round(s.M + r.int(-200, 200) / 100 * s.SD); });
    if (new Set(xs).size < 3) again();
    return tb({
      prompt: 'Scores on ' + s.name + ' have a mean of ' + s.M + ' and a standard deviation of ' + s.SD + '. Convert each raw score to a z-score and a T-score ($T = 50 + 10z$). Round to two decimal places.',
      header: ['Raw score', 'z-score', 'T-score'],
      rows: xs.map(function (v) { const zz = (v - s.M) / s.SD; return [String(v), { v: r2(zz) }, { v: r2(50 + 10 * zz), tol: 0.06 }]; }),
      hints: ['$z = (x - M)/SD$; then $T = 50 + 10z$.'],
      why: xs.map(function (v) { const zz = (v - s.M) / s.SD; return v + ': $z = ' + f2(zz) + '$, $T = 50 + 10(' + f2(zz) + ') = ' + f2(50 + 10 * zz) + '$'; }).join('; ') + '.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-03 sampling distributions and the standard error ----------
  G['C2-03'] = function (r) {
    const s = r.pick(SCALES), kind = r.int(0, 2), n = r.pick([4, 9, 16, 25, 36, 49, 64, 100]);
    const se = s.SD / Math.sqrt(n);
    if (kind === 0) {
      return num({
        prompt: 'Scores on ' + s.name + ' have a population standard deviation of ' + s.SD + '. What is the standard error of the mean for random samples of ' + n + ' people? Round to two decimal places.',
        answer: r2(se),
        hints: ['The standard error is $\\sigma / \\sqrt{n}$.'],
        why: '$\\sigma_M = ' + s.SD + ' / \\sqrt{' + n + '} = ' + s.SD + ' / ' + Math.sqrt(n) + ' = ' + f2(se) + '$.',
        meta: { kind: kind },
      });
    }
    if (kind === 1) {
      const k = r.pick([4, 9, 16]);
      return mc(r, {
        prompt: 'A researcher increases the sample size from ' + n + ' to ' + n * k + ' people. What happens to the standard error of the mean?',
        right: 'It is divided by ' + Math.sqrt(k),
        wrong: ['It is divided by ' + k, 'It stays the same', 'It is multiplied by ' + Math.sqrt(k)],
        hints: ['The standard error is $\\sigma/\\sqrt{n}$.'],
        why: 'The standard error depends on $\\sqrt{n}$, so multiplying $n$ by ' + k + ' divides it by $\\sqrt{' + k + '} = ' + Math.sqrt(k) + '$. Larger samples give more precise estimates of the mean, but precision grows with the square root of the sample size, not the sample size itself.',
        meta: { kind: kind },
      });
    }
    const dev = r.pick([-1, 1]) * r.int(10, 200) / 100 * se;
    const mbar = r2(s.M + dev), z = r2((mbar - s.M) / se);
    if (Math.abs(z) < 0.2 || Math.abs(z) > 2.5) again();
    return num({
      prompt: 'Scores on ' + s.name + ' have a population mean of ' + s.M + ' and standard deviation of ' + s.SD + '. A random sample of ' + n + ' people has a mean of ' + f2(mbar) + '. What is the z-score of this sample mean in the sampling distribution of the mean? Round to two decimal places.',
      answer: z,
      hints: ['Use the standard error, not the standard deviation: $z = (M - \\mu) / (\\sigma/\\sqrt{n})$.'],
      why: 'The standard error is $' + s.SD + '/\\sqrt{' + n + '} = ' + f2(se) + '$, so $z = (' + f2(mbar) + ' - ' + s.M + ') / ' + f2(se) + ' = ' + f2(z) + '$.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-04 confidence intervals for a mean ----------
  G['C2-04'] = function (r) {
    const m = r.pick(MEASURES), n = r.int(8, 30), conf = r.pick([95, 95, 99]);
    const M = r2(m.lo + r.rand() * (m.hi - m.lo)), S = r2((m.hi - m.lo) / r.pick([3, 4, 5]));
    const df = n - 1, tc = r3(tCrit(df, conf === 95 ? 0.05 : 0.01)), se = S / Math.sqrt(n), moe = tc * se;
    const kind = r.int(0, 1);
    if (kind === 0) {
      return tb({
        prompt: 'A sample of ' + n + ' participants had a mean of ' + f2(M) + ' and a standard deviation of ' + f2(S) + ' on ' + m.what + '. Build the ' + conf + '% confidence interval for the population mean. The critical value is $t_{crit}(' + df + ') = ' + tc.toFixed(3) + '$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Standard error', { v: r2(se) }], ['Margin of error', { v: r2(moe), tol: 0.02 }], ['Lower limit', { v: r2(M - moe), tol: 0.02 }], ['Upper limit', { v: r2(M + moe), tol: 0.02 }]],
        hints: ['Standard error: $s/\\sqrt{n}$.', 'Margin of error: $t_{crit} \\times SE$; the limits are the mean minus and plus the margin.'],
        why: '$SE = ' + f2(S) + '/\\sqrt{' + n + '} = ' + f2(se) + '$. The margin of error is $' + tc.toFixed(3) + ' \\times ' + f2(se) + ' = ' + f2(moe) + '$, so the ' + conf + '% CI is [' + f2(M - moe) + ', ' + f2(M + moe) + '].',
        meta: { kind: kind },
      });
    }
    return num({
      prompt: 'A sample of ' + n + ' people had a mean of ' + f2(M) + ' and a standard deviation of ' + f2(S) + '. What is the margin of error of the ' + conf + '% confidence interval for the mean? The critical value is $t_{crit}(' + df + ') = ' + tc.toFixed(3) + '$. Round to two decimal places.',
      answer: r2(moe), tol: '0.02',
      hints: ['First find the standard error, $s/\\sqrt{n}$.', 'Multiply it by the critical value.'],
      why: '$SE = ' + f2(S) + '/\\sqrt{' + n + '} = ' + f2(se) + '$, and the margin of error is $' + tc.toFixed(3) + ' \\times ' + f2(se) + ' = ' + f2(moe) + '$.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-05 the logic of hypothesis testing ----------
  const CLAIMS = [
    ['a new study technique raises test scores', 'the technique has no effect on scores'],
    ['a mindfulness program lowers stress', 'the program has no effect on stress'],
    ['caffeine speeds reaction time', 'caffeine has no effect on reaction time'],
    ['sleep loss impairs memory', 'sleep loss has no effect on memory'],
  ];
  G['C2-05'] = function (r) {
    const kind = r.int(0, 2), c = r.pick(CLAIMS);
    if (kind === 0) {
      const truthEffect = r.int(0, 1) === 1, rejects = r.int(0, 1) === 1;
      const OUT = ['A Type I error', 'A Type II error', 'A correct decision', 'Both a Type I and a Type II error'];
      const right = truthEffect === rejects ? OUT[2] : rejects ? OUT[0] : OUT[1];
      const why = truthEffect && rejects ? 'There is a real effect and the null hypothesis was rejected: a correct decision. The probability of this outcome when an effect exists is the power of the test, $1 - \\beta$.'
        : !truthEffect && !rejects ? 'There is no effect and the null hypothesis was not rejected: a correct decision, whose probability when the null hypothesis is true is $1 - \\alpha$.'
        : rejects ? 'The null hypothesis is true (there is no effect) but was rejected: a Type I error, whose probability is alpha.'
        : 'The null hypothesis is false (there is a real effect) but was not rejected: a Type II error, whose probability is beta; power is $1 - \\beta$.';
      return mc(r, {
        prompt: 'Researchers test whether ' + c[0] + '. The null hypothesis is that ' + c[1] + '. Suppose that in truth ' + (truthEffect ? c[0].replace(/^a |^the /, 'the ') + ' (there is a real effect)' : 'there is no effect') + ', and the researchers ' + (rejects ? 'reject' : 'fail to reject') + ' the null hypothesis. What has happened?',
        right: right,
        wrong: OUT.filter(function (o) { return o !== right; }),
        hints: ['A Type I error rejects a true null hypothesis; a Type II error fails to reject a false one.', 'One decision cannot be both kinds of error: a Type I error needs a true null hypothesis and a Type II error a false one.'],
        why: why + ' A single decision can make at most one kind of error.',
        meta: { kind: kind },
      });
    }
    if (kind === 1) {
      const p = r.pick([0.003, 0.012, 0.024, 0.041, 0.049, 0.051, 0.068, 0.12, 0.31]), alpha = r.pick([0.05, 0.01]);
      const rej = p < alpha;
      return mc(r, {
        prompt: 'A study testing whether ' + c[0] + ' finds $p = ' + String(p).replace(/^0\./, '.') + '$, with $\\alpha = ' + String(alpha).replace(/^0\./, '.') + '$ (two-tailed). Which conclusion is correct?',
        right: rej ? 'Reject the null hypothesis: the result is statistically significant' : 'Fail to reject the null hypothesis: the result is not statistically significant',
        wrong: [rej ? 'Fail to reject the null hypothesis: the result is not statistically significant' : 'Reject the null hypothesis: the result is statistically significant',
          'Accept the null hypothesis as proven true', 'The probability that the null hypothesis is true is ' + String(p).replace(/^0\./, '.')],
        hints: ['Compare $p$ with $\\alpha$.', 'A non-significant result does not prove the null hypothesis, and a $p$-value is not the probability that the null is true.'],
        why: (rej ? '$p < \\alpha$, so the result is significant and the null hypothesis is rejected.' : '$p \\ge \\alpha$, so the null hypothesis is not rejected; this is not proof that it is true, only a lack of evidence against it.') + ' A $p$-value is the probability of data at least this extreme if the null hypothesis were true, not the probability that the null hypothesis is true.',
        meta: { kind: kind },
      });
    }
    const s = r.pick(SCALES), n = r.pick([16, 25, 36, 49, 64]), se = s.SD / Math.sqrt(n);
    const mbar = r2(s.M + r.pick([-1, 1]) * r.int(30, 300) / 100 * se), z = r2((mbar - s.M) / se);
    if (Math.abs(z) < 0.3) again();
    return num({
      prompt: 'Scores on ' + s.name + ' have a population mean of ' + s.M + ' and standard deviation of ' + s.SD + '. A sample of ' + n + ' people who took part in a program has a mean of ' + f2(mbar) + '. Compute the one-sample z statistic. (With $\\alpha = .05$, two-tailed, the critical values are $\\pm 1.96$.) Round to two decimal places.',
      answer: z,
      hints: ['$z = (M - \\mu)/(\\sigma/\\sqrt{n})$.'],
      why: '$\\sigma_M = ' + s.SD + '/\\sqrt{' + n + '} = ' + f2(se) + '$, so $z = (' + f2(mbar) + ' - ' + s.M + ')/' + f2(se) + ' = ' + f2(z) + '$, which ' + (Math.abs(z) > 1.96 ? 'exceeds' : 'does not exceed') + ' 1.96 in absolute value, so the null hypothesis is ' + (Math.abs(z) > 1.96 ? 'rejected' : 'not rejected') + '.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-06 one-sample and paired t-tests ----------
  G['C2-06'] = function (r) {
    const n = r.int(6, 9), kind = r.int(0, 1);
    if (kind === 0) {
      const pre = sample(r, n, 12, 26), d = pre.map(function () { return r.int(-2, 6); }), post = pre.map(function (v, i) { return v - d[i]; });
      const diffs = pre.map(function (v, i) { return v - post[i]; }), Md = mean(diffs), Sd = sd(diffs);
      if (!(Sd > 0)) again();
      const se = Sd / Math.sqrt(n), t = Md / se, df = n - 1, tc = r3(tCrit(df));
      if (Math.abs(t) > 8) again();
      const seAlt = r2(r2(Sd) / Math.sqrt(n)), tAlt = r2(Md) / seAlt;
      return tb({
        prompt: 'Eight weeks of a sleep program: scores on an invented 30-point stress scale for ' + n + ' participants before and after are\n\n| Participant | ' + pre.map(function (_, i) { return i + 1; }).join(' | ') + ' |\n|---|' + pre.map(function () { return '---:'; }).join('|') + '|\n| Before | ' + pre.join(' | ') + ' |\n| After | ' + post.join(' | ') + ' |\n\nRun a paired-samples t-test on the differences (before minus after). The two-tailed critical value is $t_{crit}(' + df + ') = ' + tc.toFixed(3) + '$. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Mean difference', { v: r2(Md) }], ['SD of the differences', { v: r2(Sd) }], ['Standard error', { v: r2(se), tol: 0.015 }], ['t', { v: r2(t), tol: pathTol(t, tAlt, 0.03) }], ['df', { v: df, tol: 0 }]],
        hints: ['Work with the difference scores: before minus after for each person.', '$t = M_D / (s_D/\\sqrt{n})$ with $df = n - 1$.'],
        why: 'The differences are ' + list(diffs) + '. $M_D = ' + f2(Md) + '$ and $s_D = ' + f2(Sd) + '$, so $SE = ' + f2(Sd) + '/\\sqrt{' + n + '} = ' + f2(se) + '$ and $t(' + df + ') = ' + f2(Md) + '/' + f2(se) + ' = ' + f2(t) + '$. ' + (Math.abs(t) > tc ? 'This exceeds' : 'This does not exceed') + ' ' + tc.toFixed(3) + ', so the change is ' + (Math.abs(t) > tc ? '' : 'not ') + 'statistically significant.',
        meta: { kind: kind },
      });
    }
    const mu = r.pick([15, 20, 50, 100]), xs = sample(r, n, mu - 6, mu + 9), M = mean(xs), S = sd(xs);
    if (!(S > 0)) again();
    const se = S / Math.sqrt(n), t = (M - mu) / se, df = n - 1;
    if (Math.abs(t) > 8 || Math.abs(t) < 0.1) again();
    const tAlt = (r2(M) - mu) / r2(r2(S) / Math.sqrt(n));
    return num({
      prompt: 'A test has a published mean of ' + mu + '. A sample of ' + n + ' students scored ' + list(xs) + '. Compute the one-sample t statistic for the test of whether this group differs from ' + mu + '. Use the sample standard deviation and round to two decimal places.',
      answer: r2(t), tol: String(pathTol(t, tAlt, 0.03)),
      hints: ['$t = (M - \\mu)/(s/\\sqrt{n})$.'],
      why: '$M = ' + f2(M) + '$, $s = ' + f2(S) + '$, $SE = ' + f2(S) + '/\\sqrt{' + n + '} = ' + f2(se) + '$, so $t(' + df + ') = (' + f2(M) + ' - ' + mu + ')/' + f2(se) + ' = ' + f2(t) + '$.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-07 independent-samples t-tests ----------
  G['C2-07'] = function (r) {
    const n1 = r.int(5, 7), n2 = r.int(5, 7), shift = r.int(0, 5);
    const a = sample(r, n1, 10 + shift, 20 + shift), b = sample(r, n2, 10, 20);
    const m1 = mean(a), m2 = mean(b), v1 = variance(a), v2 = variance(b);
    if (!(v1 > 0 && v2 > 0)) again();
    const df = n1 + n2 - 2, sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / df, se = Math.sqrt(sp2 * (1 / n1 + 1 / n2)), t = (m1 - m2) / se, tc = r3(tCrit(df));
    if (Math.abs(t) > 8) again();
    const sp2Alt = ((n1 - 1) * r2(v1) + (n2 - 1) * r2(v2)) / df, seAlt = r2(Math.sqrt(r2(sp2Alt) * (1 / n1 + 1 / n2))), tAlt = (r2(m1) - r2(m2)) / seAlt;
    return tb({
      prompt: 'In a memory study, participants who used imagery (group 1) recalled ' + list(a) + ' words, and participants who used rote repetition (group 2) recalled ' + list(b) + ' words. Run an independent-samples t-test with the pooled variance. The two-tailed critical value is $t_{crit}(' + df + ') = ' + tc.toFixed(3) + '$. Round to two decimal places.',
      header: ['Quantity', 'Value'],
      rows: [['Mean, group 1', { v: r2(m1) }], ['Mean, group 2', { v: r2(m2) }], ['Pooled variance', { v: r2(sp2), tol: pathTol(sp2, sp2Alt, 0.03) }], ['Standard error of the difference', { v: r2(se), tol: pathTol(se, seAlt, 0.015) }], ['t', { v: r2(t), tol: pathTol(t, tAlt, 0.03) }], ['df', { v: df, tol: 0 }]],
      hints: ['Pooled variance: $s_p^2 = [(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2]/(n_1 + n_2 - 2)$.', 'Standard error: $\\sqrt{s_p^2(1/n_1 + 1/n_2)}$; then $t = (M_1 - M_2)/SE$.'],
      why: '$M_1 = ' + f2(m1) + '$, $M_2 = ' + f2(m2) + '$, $s_1^2 = ' + f2(v1) + '$, $s_2^2 = ' + f2(v2) + '$. $s_p^2 = [' + (n1 - 1) + '(' + f2(v1) + ') + ' + (n2 - 1) + '(' + f2(v2) + ')]/' + df + ' = ' + f2(sp2) + '$; $SE = \\sqrt{' + f2(sp2) + '(1/' + n1 + ' + 1/' + n2 + ')} = ' + f2(se) + '$; $t(' + df + ') = ' + f2(m1 - m2) + '/' + f2(se) + ' = ' + f2(t) + '$, which is ' + (Math.abs(t) > tc ? '' : 'not ') + 'significant at $\\alpha = .05$.',
      meta: { kind: 0 },
    });
  };

  // ---------- C2-08 correlation ----------
  G['C2-08'] = function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) {
      const n = r.int(6, 8), sign = r.pick([1, -1]);
      const k = r.pick([1, 1.5]), x = sample(r, n, 1, 10), y = x.map(function (v) { return Math.min(20, Math.max(0, Math.round(10 + sign * (v - 5.5) * k + r.int(-3, 3)))); });
      const s = pearson(x, y);
      if (!isFinite(s.r) || Math.abs(s.r) > 0.98 || Math.abs(s.r) < 0.15) again();
      return num({
        prompt: 'Hours of weekly exercise ($x$) and scores on an invented 20-point fatigue scale ($y$) for ' + n + ' students:\n\n| Student | ' + x.map(function (_, i) { return i + 1; }).join(' | ') + ' |\n|---|' + x.map(function () { return '---:'; }).join('|') + '|\n| $x$ | ' + x.join(' | ') + ' |\n| $y$ | ' + y.join(' | ') + ' |\n\nCompute Pearson\'s $r$. Round to two decimal places.',
        answer: r2(s.r), tol: '0.011',
        hints: ['$r = \\dfrac{\\sum (x - M_x)(y - M_y)}{\\sqrt{\\sum (x - M_x)^2 \\sum (y - M_y)^2}}$.'],
        why: '$M_x = ' + f2(s.mx) + '$, $M_y = ' + f2(s.my) + '$. The sum of cross-products is ' + f2(s.sxy) + ', $\\sum (x - M_x)^2 = ' + f2(s.sxx) + '$ and $\\sum (y - M_y)^2 = ' + f2(s.syy) + '$, so $r = ' + f2(s.sxy) + '/\\sqrt{' + f2(s.sxx) + ' \\times ' + f2(s.syy) + '} = ' + f2(s.r) + '$: a ' + (Math.abs(s.r) >= 0.5 ? 'strong' : Math.abs(s.r) >= 0.3 ? 'moderate' : 'weak') + ' ' + (s.r > 0 ? 'positive' : 'negative') + ' correlation.',
        meta: { kind: kind },
      });
    }
    const rr = r.pick([-1, 1]) * r.int(20, 90) / 100;
    return mc(r, {
      prompt: 'A survey of 300 adults finds $r = ' + f2(rr).replace(/^(-?)0\./, '$1.') + '$ between hours of social media use and loneliness scores. Which conclusion is justified?',
      right: 'About ' + Math.round(rr * rr * 100) + '% of the variance in loneliness is shared with social media use, and the data cannot show which, if either, causes the other',
      wrong: ['Social media use causes ' + (rr > 0 ? 'more' : 'less') + ' loneliness', 'About ' + Math.round(Math.abs(rr) * 100) + '% of the variance in loneliness is explained by social media use', 'The correlation is too weak to mean anything because it is below 1'],
      hints: ['Square $r$ to get the proportion of shared variance.', 'Can a correlation show cause and effect?'],
      why: '$r^2 = ' + f2(rr * rr) + '$, so about ' + Math.round(rr * rr * 100) + '% of the variance is shared. A correlation alone cannot show causation: the direction could run either way, or a third variable could drive both. $r$ itself is not a percentage of variance.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-09 simple linear regression ----------
  G['C2-09'] = function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) {
      const n = r.int(5, 7), x = sample(r, n, 1, 12), b0 = r.int(20, 50), b1 = r.pick([2, 3, 4, -2, -3]);
      const y = x.map(function (v) { return b0 + b1 * v + r.int(-4, 4); });
      const s = pearson(x, y);
      if (!(s.sxx > 0) || Math.abs(s.r) < 0.3) again();
      const slope = s.sxy / s.sxx, icpt = s.my - slope * s.mx, xnew = r.int(2, 11), yhat = icpt + slope * xnew;
      const aAlt = r2(s.my) - r2(slope) * r2(s.mx), yAlt = r2(aAlt) + r2(slope) * xnew;
      return tb({
        prompt: 'Hours of tutoring ($x$) and quiz scores ($y$) for ' + n + ' students: $x$ = ' + list(x) + '; $y$ = ' + list(y) + ' (in the same order). Fit the least-squares line $\\hat{y} = a + bx$ and predict the score for ' + xnew + ' hours. Round to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Slope $b$', { v: r2(slope), tol: 0.015 }], ['Intercept $a$', { v: r2(icpt), tol: pathTol(icpt, aAlt, 0.05) }], ['Predicted score for ' + xnew + ' hours', { v: r2(yhat), tol: pathTol(yhat, yAlt, 0.05) }]],
        hints: ['$b = \\sum (x - M_x)(y - M_y) / \\sum (x - M_x)^2$.', '$a = M_y - bM_x$.'],
        why: '$M_x = ' + f2(s.mx) + '$, $M_y = ' + f2(s.my) + '$, $\\sum(x - M_x)(y - M_y) = ' + f2(s.sxy) + '$, $\\sum(x - M_x)^2 = ' + f2(s.sxx) + '$, so $b = ' + f2(slope) + '$ and $a = ' + f2(s.my) + ' - (' + f2(slope) + ')(' + f2(s.mx) + ') = ' + f2(icpt) + '$. For ' + xnew + ' hours, $\\hat{y} = ' + f2(icpt) + ' + (' + f2(slope) + ')(' + xnew + ') = ' + f2(yhat) + '$.',
        meta: { kind: kind },
      });
    }
    const rr = r.pick([-1, 1]) * r.int(30, 85) / 100, sx = r.int(4, 15), sy = r.int(5, 20), mx = r.int(20, 60), my = r.int(40, 90);
    const b = rr * sy / sx, x0 = mx + r.pick([-1, 1]) * r.int(3, 15), yhat = my + b * (x0 - mx), yAlt = my + r2(b) * (x0 - mx);
    return num({
      prompt: 'For a large sample, scores on a practice exam ($x$) have $M_x = ' + mx + '$, $s_x = ' + sx + '$, final exam scores ($y$) have $M_y = ' + my + '$, $s_y = ' + sy + '$, and $r = ' + f2(rr).replace(/^(-?)0\./, '$1.') + '$. Using the regression line, predict the final exam score of a student with a practice score of ' + x0 + '. Round to two decimal places.',
      answer: r2(yhat), tol: String(pathTol(yhat, yAlt, 0.02)),
      hints: ['The slope is $b = r(s_y/s_x)$, and the line passes through $(M_x, M_y)$.'],
      why: '$b = ' + f2(rr) + ' \\times ' + sy + '/' + sx + ' = ' + f2(b) + '$. $\\hat{y} = ' + my + ' + (' + f2(b) + ')(' + x0 + ' - ' + mx + ') = ' + f2(yhat) + '$. Predictions regress toward the mean because $|r| < 1$.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-10 chi-square tests ----------
  G['C2-10'] = function (r) {
    const kind = r.int(0, 1);
    if (kind === 0) {
      const k = r.pick([3, 4]), per = r.int(10, 25), N = per * k;
      const obs = [];
      let left = N;
      for (let i = 0; i < k - 1; i++) { const o = Math.max(1, per + r.int(-8, 8)); obs.push(o); left -= o; }
      if (left < 1) again();
      obs.push(left);
      const chi = sum(obs.map(function (o) { return (o - per) * (o - per) / per; })), df = k - 1, cc = r3(chi2Crit(df));
      const chiAlt = sum(obs.map(function (o) { return r2((o - per) * (o - per) / per); }));
      const labels = ['Option A', 'Option B', 'Option C', 'Option D'].slice(0, k);
      return tb({
        prompt: N + ' participants each chose one of ' + k + ' equally attractive designs for a poster. The observed counts were ' + obs.join(', ') + ' (' + labels.join(', ') + '). Test whether the choices depart from equal preference with a chi-square goodness-of-fit test. The critical value is $\\chi^2_{crit}(' + df + ') = ' + cc.toFixed(3) + '$. Round the statistic to two decimal places.',
        header: ['Quantity', 'Value'],
        rows: [['Expected count per design', { v: per, tol: 0.01 }], ['Chi-square', { v: r2(chi), tol: pathTol(chi, chiAlt, 0.011) }], ['df', { v: df, tol: 0 }]],
        hints: ['Under equal preference each design expects $N/k$ choices.', '$\\chi^2 = \\sum (O - E)^2/E$ with $df = k - 1$.'],
        why: 'Each design expects ' + N + '/' + k + ' = ' + per + '. $\\chi^2 = ' + obs.map(function (o) { return '(' + o + ' - ' + per + ')^2/' + per; }).join(' + ') + ' = ' + f2(chi) + '$ with $df = ' + df + '$, which ' + (chi > cc ? 'exceeds' : 'does not exceed') + ' the critical value, so the null hypothesis of equal preference is ' + (chi > cc ? 'rejected' : 'not rejected') + '.',
        meta: { kind: kind },
      });
    }
    const a = r.int(8, 40), b = r.int(8, 40), c = r.int(8, 40), d = r.int(8, 40), N = a + b + c + d;
    const R1 = a + b, C1 = a + c, E11 = R1 * C1 / N;
    const E = [[R1 * (a + c) / N, R1 * (b + d) / N], [(c + d) * (a + c) / N, (c + d) * (b + d) / N]], O = [[a, b], [c, d]];
    let chi = 0, chiAlt = 0;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { chi += (O[i][j] - E[i][j]) * (O[i][j] - E[i][j]) / E[i][j]; chiAlt += r2(Math.pow(O[i][j] - r2(E[i][j]), 2) / r2(E[i][j])); }
    if (Math.min(E[0][0], E[0][1], E[1][0], E[1][1]) < 5) again();
    return tb({
      prompt: 'A survey asked students whether they used retrieval practice (yes or no) and whether they passed a course (pass or fail).\n\n| | Pass | Fail |\n|---|---:|---:|\n| Used retrieval practice | ' + a + ' | ' + b + ' |\n| Did not | ' + c + ' | ' + d + ' |\n\nFind the expected count for the top-left cell under independence and the chi-square statistic for the table, without a continuity correction (critical value $\\chi^2_{crit}(1) = 3.841$). Round to two decimal places.',
      header: ['Quantity', 'Value'],
      rows: [['Expected count, used retrieval practice and passed', { v: r2(E11) }], ['Chi-square', { v: r2(chi), tol: pathTol(chi, chiAlt, 0.02) }], ['df', { v: 1, tol: 0 }]],
      hints: ['$E = (\\text{row total} \\times \\text{column total}) / N$.', 'Sum $(O - E)^2/E$ over all four cells; a 2×2 table has $df = 1$.'],
      why: 'Row total ' + R1 + ', column total ' + C1 + ', $N = ' + N + '$: $E = ' + R1 + ' \\times ' + C1 + '/' + N + ' = ' + f2(E11) + '$. The expected counts are ' + [E[0][0], E[0][1], E[1][0], E[1][1]].map(f2).join(', ') + ', and $\\chi^2(1, N = ' + N + ') = ' + f2(chi) + '$, which ' + (chi > 3.841 ? 'exceeds' : 'does not exceed') + ' 3.841. A significant result shows an association, not that retrieval practice caused passing.',
      meta: { kind: kind },
    });
  };

  // ---------- C2-11 one-way ANOVA ----------
  G['C2-11'] = function (r) {
    const n = r.int(4, 5), base = r.int(8, 14), groups = [0, 1, 2].map(function () { return sample(r, n, base + r.int(-3, 4), base + 6 + r.int(-3, 4)); });
    const all = groups[0].concat(groups[1], groups[2]), GM = mean(all), k = 3, N = all.length;
    const ssb = sum(groups.map(function (g) { return g.length * Math.pow(mean(g) - GM, 2); }));
    const ssw = sum(groups.map(function (g) { const m = mean(g); return sum(g.map(function (x) { return (x - m) * (x - m); })); }));
    if (!(ssw > 0)) again();
    const dfb = k - 1, dfw = N - k, msb = ssb / dfb, msw = ssw / dfw, F = msb / msw, fc = r3(fCrit(dfb, dfw));
    if (F > 30) again();
    const Falt = r2(msb) / r2(msw);
    return tb({
      prompt: 'Scores on a problem-solving task after three kinds of instruction (' + n + ' participants each): worked examples ' + list(groups[0]) + '; practice problems ' + list(groups[1]) + '; video lectures ' + list(groups[2]) + '. Complete the ANOVA summary table. The critical value is $F_{crit}(' + dfb + ', ' + dfw + ') = ' + fc.toFixed(3) + '$. Round to two decimal places.',
      header: ['Source', 'SS', 'df', 'MS', 'F'],
      rows: [['Between groups', { v: r2(ssb), tol: 0.02 }, { v: dfb, tol: 0 }, { v: r2(msb), tol: 0.02 }, { v: r2(F), tol: pathTol(F, Falt, 0.03) }],
        ['Within groups', { v: r2(ssw), tol: 0.02 }, { v: dfw, tol: 0 }, { v: r2(msw), tol: 0.02 }, '']],
      hints: ['$SS_{between} = \\sum n_j (M_j - M_{grand})^2$; $SS_{within}$ sums the squared deviations of each score from its own group mean.', '$MS = SS/df$ and $F = MS_{between}/MS_{within}$, with $df_{between} = k - 1$ and $df_{within} = N - k$.'],
      why: 'Group means ' + groups.map(function (g) { return f2(mean(g)); }).join(', ') + '; grand mean ' + f2(GM) + '. $SS_B = ' + f2(ssb) + '$, $SS_W = ' + f2(ssw) + '$, $MS_B = ' + f2(ssb) + '/' + dfb + ' = ' + f2(msb) + '$, $MS_W = ' + f2(ssw) + '/' + dfw + ' = ' + f2(msw) + '$, $F(' + dfb + ', ' + dfw + ') = ' + f2(F) + '$, which is ' + (F > fc ? '' : 'not ') + 'significant at $\\alpha = .05$.' + (F > fc ? ' Post hoc tests would show which groups differ.' : ''),
      meta: { kind: 0 },
    });
  };

  // ---------- C2-12 effect sizes, power and choosing the right test ----------
  const DESIGNS = [
    ['Compare the mean anxiety scores of 40 people who received therapy and 40 who were on a waitlist.', 'An independent-samples t-test'],
    ['Compare the same 25 people\'s reaction times before and after a night without sleep.', 'A paired-samples t-test'],
    ['Test whether hours of sleep and grade point average are related in 120 students.', 'A Pearson correlation'],
    ['Compare mean recall across four study methods, with different people in each group.', 'A one-way ANOVA'],
    ['Test whether class year (four years) and preferred study place (library, home or café) are associated in 300 students.', 'A chi-square test of independence'],
    ['Test whether a class\'s mean on a standardized test differs from the national mean of 500, with the population standard deviation unknown.', 'A one-sample t-test'],
  ];
  G['C2-12'] = function (r) {
    const kind = r.int(0, 2);
    if (kind === 0) {
      const d = r.pick(DESIGNS), tests = DESIGNS.map(function (x) { return x[1]; }).filter(function (t) { return t !== d[1]; });
      return mc(r, {
        prompt: 'Which statistical test fits this design? ' + d[0],
        right: d[1], wrong: r.shuffle(tests).slice(0, 4),
        hints: ['Ask what kind of variables you have (means or counts), how many groups, and whether the same people are measured twice.'],
        why: d[0] + ' calls for ' + d[1].charAt(0).toLowerCase() + d[1].slice(1) + ': ' + ({ 'An independent-samples t-test': 'two separate groups compared on a mean', 'A paired-samples t-test': 'the same people measured twice', 'A Pearson correlation': 'the relation between two quantitative variables', 'A one-way ANOVA': 'more than two separate groups compared on a mean', 'A chi-square test of independence': 'two categorical variables', 'A one-sample t-test': 'one sample mean compared with a known value' })[d[1]] + '.',
        meta: { kind: kind },
      });
    }
    if (kind === 1) {
      const m1 = r.int(40, 70), diff = r.int(2, 12), m2 = m1 - diff, s1 = r.int(6, 14), s2 = r.int(6, 14), n1 = r.int(15, 40), n2 = r.int(15, 40);
      const sp = Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2)), d = diff / sp;
      return num({
        prompt: 'A treatment group ($n = ' + n1 + '$) scored $M = ' + m1 + '$, $SD = ' + s1 + '$ on a well-being scale, and a control group ($n = ' + n2 + '$) scored $M = ' + m2 + '$, $SD = ' + s2 + '$. Compute Cohen\'s $d$ using the pooled standard deviation. Round to two decimal places.',
        answer: r2(d), tol: '0.011',
        hints: ['$s_p = \\sqrt{[(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2]/(n_1 + n_2 - 2)}$.', '$d = (M_1 - M_2)/s_p$.'],
        why: '$s_p = \\sqrt{[' + (n1 - 1) + '(' + s1 * s1 + ') + ' + (n2 - 1) + '(' + s2 * s2 + ')]/' + (n1 + n2 - 2) + '} = ' + f2(sp) + '$, so $d = ' + diff + '/' + f2(sp) + ' = ' + f2(d) + '$, a ' + (d >= 0.8 ? 'large' : d >= 0.5 ? 'medium' : d >= 0.2 ? 'small' : 'very small') + ' effect by Cohen\'s conventions.',
        meta: { kind: kind },
      });
    }
    const ssb = r.int(20, 200), ssw = r.int(100, 900), eta = ssb / (ssb + ssw);
    return num({
      prompt: 'A one-way ANOVA has $SS_{between} = ' + ssb + '$ and $SS_{within} = ' + ssw + '$. What is $\\eta^2$, the proportion of variance in the scores explained by group membership? Round to two decimal places.',
      answer: r2(eta), tol: '0.006',
      hints: ['$\\eta^2 = SS_{between}/SS_{total}$, and $SS_{total} = SS_{between} + SS_{within}$.'],
      why: '$\\eta^2 = ' + ssb + '/(' + ssb + ' + ' + ssw + ') = ' + f2(eta) + '$: groups account for about ' + Math.round(eta * 100) + '% of the variance.',
      meta: { kind: kind },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _stats: { mean: mean, sd: sd, median: median, pearson: pearson, normCdf: normCdf, tCdf: tCdf, tCrit: tCrit, chi2Crit: chi2Crit, fCrit: fCrit } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
