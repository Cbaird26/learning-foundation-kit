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
