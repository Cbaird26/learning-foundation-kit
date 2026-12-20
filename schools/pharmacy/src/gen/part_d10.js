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
