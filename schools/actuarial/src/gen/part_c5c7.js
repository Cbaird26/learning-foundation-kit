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

