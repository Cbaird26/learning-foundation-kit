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
