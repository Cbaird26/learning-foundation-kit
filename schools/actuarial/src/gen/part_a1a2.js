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
