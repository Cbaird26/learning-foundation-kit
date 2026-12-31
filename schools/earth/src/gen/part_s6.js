  // ---------------------------------------------------------------------------------------------------------------------
  // S6, geochemistry and geochronology: carbonate waters, saturation indexes, isochrons, uranium-lead ages, stable isotopes
  // ---------------------------------------------------------------------------------------------------------------------
  const s6I = function (s) { return '\\mathrm{' + s + '}'; }, s6Ion = function (s) { return tex(s6I(s)); };                         // an ion or a mineral, inside math and as text
  const s6Three = function (x) { return Number(x.toPrecision(3)); }, s6Four = function (x) { return Number(x.toPrecision(4)); };
  const s6Txt = function (x) { return Math.abs(x) < 1000 ? sg(x, 3) : s6Three(x).toLocaleString('en-US'); }, s6Tex = function (x) { return s6Txt(x).replace(/,/g, Math.abs(x) < 9995 ? '' : '{,}'); };   // three figures: 427, or 1,640 in text and 1640 in math
  const s6Par = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };                                             // a number inside a formula
  const s6And = function (a) { return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  const s6Two = function (lg) { return Number(Math.pow(10, lg).toPrecision(2)); };                                              // an activity with two figures from its logarithm
  const s6Same = 'Take activities as equal to concentrations.';
  // waters in balance with a gas: [where, pressure of carbon dioxide in atm]
  const s6Gas = [['A spring rises from limestone under a forest, where the soil air is rich in carbon dioxide.', [0.012, 0.036, 0.002]], ['A well draws water from chalk under dry grassland.', [0.003, 0.009, 0.001]], ['A clear stream has come to balance with the open air.', [0.00043, 0.00043, 1]]];
  const s6Bodies = [['Stream from a peat bog', [5.2, 5.9, 0.1], [0.4, 1.2, 0.1]], ['Well in sandstone', [6.2, 6.9, 0.1], [1.5, 4, 0.1]], ['Spring in limestone', [7, 7.7, 0.1], [3, 6.5, 0.1]]];
  // analyses: [where, calcium, magnesium and sodium in mmol/L, share of sulfate and of chloride in the negative charge]
  const s6Waters = [['a spring in limestone', [1.2, 2.6], [0.15, 0.7], [0.1, 0.5], [0.04, 0.12], [0.03, 0.08]], ['a well in gravel below a granite ridge', [0.3, 0.9], [0.1, 0.4], [0.4, 1.2], [0.06, 0.18], [0.06, 0.16]],
    ['a well in shale with a little pyrite', [1.4, 2.8], [0.6, 1.6], [0.8, 2.4], [0.3, 0.55], [0.05, 0.12]], ['a well close to a salt marsh', [0.8, 1.8], [0.6, 1.6], [4, 12], [0.08, 0.14], [0.5, 0.66]]];
  // an analysis whose negative charge is the positive one times (1 - e)/(1 + e), in whole hundredths of a mmol/L
  const s6Analysis = function (r, e) {
    const q = r.pick(s6Waters), d = function (a) { return r.step(a[0], a[1], 0.01); }, ca = d(q[1]), mg = d(q[2]), na = d(q[3]), C = 2 * ca + 2 * mg + na, A = C * (1 - e) / (1 + e), so = roundTo(A * d(q[4]) / 2, 2), cl = roundTo(A * d(q[5]), 2), hc = roundTo(A - 2 * so - cl, 2);
    return { where: q[0], ca: ca, mg: mg, na: na, so: so, cl: cl, hc: hc, C: C, A: hc + 2 * so + cl };
  };

  G['S6-03'] = function (r) {
    const kind = r.pick(['pH', 'species', 'ion balance', 'missing ion', 'most carbon dioxide']);
    const gas = 'At 25 °C ' + tex('[' + s6I('H_2CO_3^*') + '] = K_\\mathrm{H}\\,p_{' + s6I('CO_2') + '}') + ' with ' + tex('K_\\mathrm{H} = 10^{-1.47}') + ' mol/(L atm), and ' + tex('K_1 = [' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']/[' + s6I('H_2CO_3^*') + '] = 10^{-6.35}') + ', where ' + s6Ion('H_2CO_3^*') + ' stands for all the dissolved carbon dioxide.';
    if (kind === 'pH') {
      const q = r.pick(s6Gas), p = r.step.apply(null, q[1]), h = Number((1000 * Math.cbrt(2 * Math.pow(10, -5.97) * p) * r.step(0.55, 1.05, 0.05)).toPrecision(2)), acid = Math.pow(10, -1.47) * p, pH = 7.82 + Math.log10(h / 1000 / p), pt = p < 0.001 ? '0.00043' : sg(p, 2);
      if (fx(6.35 + Math.log10(h / 1000 / s6Four(acid)), 2) !== fx(pH, 2)) again();
      return num({ prompt: q[0] + ' The carbon dioxide in the water is in balance with a gas pressure of ' + pt + ' atm, and the water holds ' + sg(h, 2) + ' mmol/L of bicarbonate. ' + gas + ' ' + s6Same + ' What is the pH of the water? Answer to two decimal places.',
        answer: pH, dp: 2, tol: 0.01, unit: '', hints: ['How much dissolved carbon dioxide does that pressure of gas keep in the water?', 'Solve the expression for ' + tex('K_1') + ' for ' + tex('[' + s6I('H^+') + ']') + ', with both concentrations in mol/L, and take the negative logarithm.'],
        why: tex('[' + s6I('H_2CO_3^*') + '] = 10^{-1.47} \\times ' + pt + ' = ' + tsg(acid, 4)) + ' mol/L, so ' + tex('\\mathrm{pH} = 6.35 + \\log_{10}\\dfrac{' + tsg(h / 1000, 2) + '}{' + tsg(acid, 4) + '} = ' + fx(pH, 2)) + '. ' + (p > 0.001 ? 'In the open air, where the pressure is only about 0.0004 atm, this water would give off carbon dioxide and its pH would rise.' : 'Water in a soil meets many times this pressure of carbon dioxide and is more acid for it.'),
        meta: { kind: kind, py: '-math.log10(10 ** -6.35 * 10 ** -1.47 * ' + p + ' / ' + h + ' * 1000)' } });
    }
    if (kind === 'species') {
      const w = r.shuffle(s6Bodies).slice(0, 2).map(function (q) { return [q[0], r.step.apply(null, q[1]), r.step.apply(null, q[2])]; }).sort(function (a, b) { return a[1] - b[1]; }), lake = ['Soda lake', r.step(9.4, 10.5, 0.1), r.int(20, 90)], little = 'very little';
      const x = w.map(function (q) { return Math.pow(10, q[1] - 6.35); }), y = Math.pow(10, lake[1] - 10.33), cell = function (v, d) { return { v: v, dp: d, tol: fair(v, d) }; };
      if (w.some(function (q, i) { return q[2] * Math.min(1, x[i]) / (1 + x[i]) < 0.1 || fx(q[2] / (1 + s6Four(x[i])), 2) !== fx(q[2] / (1 + x[i]), 2); }) || fx(lake[2] / (1 + s6Four(y)), 1) !== fx(lake[2] / (1 + y), 1)) again();
      return tb({ prompt: 'Three waters at 25 °C are listed with their pH and all their dissolved inorganic carbon. Use ' + tex('K_1 = [' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']/[' + s6I('H_2CO_3^*') + '] = 10^{-6.35}') + ' and ' + tex('K_2 = [' + s6I('H^+') + '][' + s6I('CO_3^{2-}') + ']/[' + s6I('HCO_3^-') + '] = 10^{-10.33}') + '. ' + s6Same + ' Where a cell says that there is very little, leave that species out. Fill in the others in mmol/L, to two decimal places in the first two waters and to one in the lake.',
        header: ['Water', 'pH', 'All carbon (mmol/L)', s6Ion('H_2CO_3^*') + ' (mmol/L)', s6Ion('HCO_3^-') + ' (mmol/L)', s6Ion('CO_3^{2-}') + ' (mmol/L)'],
        rows: w.map(function (q, i) { return [q[0], fx(q[1], 1), fx(q[2], 1), cell(q[2] / (1 + x[i]), 2), cell(q[2] * x[i] / (1 + x[i]), 2), little]; }).concat([[lake[0], fx(lake[1], 1), String(lake[2]), little, cell(lake[2] / (1 + y), 1), cell(lake[2] * y / (1 + y), 1)]]),
        hints: ['Each constant gives the ratio of two neighbors at a known pH. Which pair matters in each water?', 'The ratio of bicarbonate to ' + s6Ion('H_2CO_3^*') + ' is ' + tex('10^{\\mathrm{pH} - 6.35}') + ', and that of carbonate to bicarbonate is ' + tex('10^{\\mathrm{pH} - 10.33}') + '. The two species of a pair add up to all the carbon.'],
        why: w.map(function (q, i) { return q[0] + ': the ratio of bicarbonate to ' + s6Ion('H_2CO_3^*') + ' is ' + tex('10^{' + fx(q[1], 1) + ' - 6.35} = ' + tsg(x[i], 4)) + ', so ' + s6Ion('H_2CO_3^*') + ' is ' + tex(fx(q[2], 1) + '/(1 + ' + tsg(x[i], 4) + ') = ' + fx(q[2] / (1 + x[i]), 2)) + ' and bicarbonate the rest, ' + fx(q[2] * x[i] / (1 + x[i]), 2) + '.'; }).join(' ') + ' Soda lake: the ratio of carbonate to bicarbonate is ' + tex('10^{' + fx(lake[1], 1) + ' - 10.33} = ' + tsg(y, 4)) + ', so bicarbonate is ' + tex(lake[2] + '/(1 + ' + tsg(y, 4) + ') = ' + fx(lake[2] / (1 + y), 1)) + ' and carbonate ' + fx(lake[2] * y / (1 + y), 1) + '. Bicarbonate is the main species between pH 6.35 and 10.33.',
        meta: { kind: kind, py: '[v for c, d in (' + w.map(function (q) { return '(' + q[2] + ', ' + q[1] + ' - 6.35)'; }).concat(['(' + lake[2] + ', ' + lake[1] + ' - 10.33)']).join(', ') + ') for v in (c / 2 * (1 - math.tanh(d * math.log(10) / 2)), c / 2 * (1 + math.tanh(d * math.log(10) / 2)))]' } });
    }
    if (kind === 'ion balance') {
      const a = s6Analysis(r, r.pick([-1, 1]) * r.step(1.2, 8.8, 0.1) / 100), err = 100 * (a.C - a.A) / (a.C + a.A);
      if (Math.abs(err) < 1 || Math.abs(Math.abs(err) - 5) < 0.3) again();
      return num({ prompt: 'An analysis of water from ' + a.where + ' gives, in mmol/L, ' + fx(a.ca, 2) + ' of ' + s6Ion('Ca^{2+}') + ', ' + fx(a.mg, 2) + ' of ' + s6Ion('Mg^{2+}') + ' and ' + fx(a.na, 2) + ' of ' + s6Ion('Na^+') + ', and ' + fx(a.hc, 2) + ' of ' + s6Ion('HCO_3^-') + ', ' + fx(a.so, 2) + ' of ' + s6Ion('SO_4^{2-}') + ' and ' + fx(a.cl, 2) + ' of ' + s6Ion('Cl^-') + '. The charge-balance error is ' + tex('100 \\times \\dfrac{\\text{cations} - \\text{anions}}{\\text{cations} + \\text{anions}}') + ' percent, with both sums in milliequivalents per liter. What is it here? Answer in percent to one decimal place. It is negative when the anions carry more charge.',
        answer: err, dp: 1, unit: '%', hints: ['Water carries no net charge, so the positive and the negative charges should be equal. A millimole of which ions carries two of them?', 'Multiply each concentration by the charge of its ion before you add.'],
        why: 'Cations: ' + tex('2 \\times ' + fx(a.ca, 2) + ' + 2 \\times ' + fx(a.mg, 2) + ' + ' + fx(a.na, 2) + ' = ' + fx(a.C, 2)) + ' meq/L. Anions: ' + tex(fx(a.hc, 2) + ' + 2 \\times ' + fx(a.so, 2) + ' + ' + fx(a.cl, 2) + ' = ' + fx(a.A, 2)) + ' meq/L. The error is ' + tex('100 \\times \\dfrac{' + fx(a.C, 2) + ' - ' + fx(a.A, 2) + '}{' + fx(a.C + a.A, 2) + '} = ' + fx(err, 1)) + '%. ' + (Math.abs(err) < 5 ? 'Many laboratories accept an error of up to about 5%.' : 'Beyond about 5% many laboratories repeat the analysis or look for an ion that was left out.'),
        meta: { kind: kind, py: '200 / (1 + (' + a.hc + ' + 2 * ' + a.so + ' + ' + a.cl + ') / (2 * (' + a.ca + ' + ' + a.mg + ') + ' + a.na + ')) - 100' } });
    }
    if (kind === 'missing ion') {
      const a = s6Analysis(r, 0), m = r.pick([['sulfate', 'SO_4^{2-}', 2, 96.06], ['sodium', 'Na^+', 1, 22.99], ['chloride', 'Cl^-', 1, 35.45]]), plus = m[0] === 'sodium', have = plus ? 2 * a.ca + 2 * a.mg : a.hc + (m[0] === 'sulfate' ? a.cl : 2 * a.so), other = plus ? a.A : a.C, gap = other - have, mg = gap / m[2] * m[3];
      if (gap < 0.3 * m[2]) again();
      const cat = [[a.ca, 'Ca^{2+}'], [a.mg, 'Mg^{2+}'], [a.na, 'Na^+']], an = [[a.hc, 'HCO_3^-'], [a.so, 'SO_4^{2-}'], [a.cl, 'Cl^-']], list = cat.concat(an).filter(function (x) { return x[1] !== m[1]; }).map(function (x) { return fx(x[0], 2) + ' of ' + s6Ion(x[1]); });
      const sumTex = function (xs) { return xs.filter(function (x) { return x[1] !== m[1]; }).map(function (x) { return (/2[+-]/.test(x[1]) ? '2 \\times ' : '') + fx(x[0], 2); }).join(' + '); };
      return num({ prompt: 'An analysis of water from ' + a.where + ' gives, in mmol/L, ' + s6And(list) + '. The ' + m[0] + ', ' + s6Ion(m[1]) + ', was not measured. If the other numbers are right and nothing else is missing, how much ' + m[0] + ' does the water hold? Its molar mass is ' + fx(m[3], 2) + ' g/mol. Answer in mg/L to three significant figures.',
        answer: mg, sf: 3, unit: 'mg/L', hints: ['The positive and the negative charges must be equal. Add up both sides, counting two charges for each millimole of an ion that carries two.', 'What is missing on one side is the charge of the ' + m[0] + '. Turn that charge into mmol/L and then into mg/L.'],
        why: 'Cations: ' + tex(sumTex(cat) + ' = ' + fx(plus ? have : a.C, 2)) + ' meq/L. Anions: ' + tex(sumTex(an) + ' = ' + fx(plus ? a.A : have, 2)) + ' meq/L. The gap is ' + fx(gap, 2) + ' meq/L' + (m[2] === 2 ? ', which is ' + fx(gap / 2, 3) + ' mmol/L, because each ion carries two charges' : ', which is as many mmol/L') + '. So the water holds ' + tex(fx(gap / m[2], m[2] === 2 ? 3 : 2) + ' \\times ' + fx(m[3], 2) + ' = ' + s6Tex(mg)) + ' mg/L. An ion found this way takes on the errors of all the others.',
        meta: { kind: kind, py: '(' + (plus ? a.hc + ' + 2 * ' + a.so + ' + ' + a.cl + ' - 2 * (' + a.ca + ' + ' + a.mg + ')' : '2 * (' + a.ca + ' + ' + a.mg + ') + ' + a.na + ' - ' + a.hc + ' - ' + (m[0] === 'sulfate' ? a.cl : '2 * ' + a.so)) + ') * ' + m[3] + ' / ' + m[2] } });
    }
    // the most acid water holds little carbon, and the one richest in bicarbonate is hardly acid
    const w = [[r.step(6.8, 7.1, 0.1), r.step(4.4, 7, 0.1)], [r.step(5.9, 6.3, 0.1), r.step(0.2, 0.5, 0.1)], [r.step(7.7, 8.1, 0.1), r.step(8, 12, 0.1)], [r.step(7.3, 7.5, 0.1), r.step(1.8, 4, 0.1)]], ps = w.map(function (q) { return Math.pow(10, 7.82 - q[0]) * q[1] / 1000; }), say = function (q) { return 'pH ' + fx(q[0], 1) + ' with ' + fx(q[1], 1) + ' mmol/L of bicarbonate'; };
    if (ps.slice(1).some(function (p) { return p > 0.75 * ps[0]; })) again();
    return mc(r, { prompt: r.pick(['Four wells give water with the pH and the bicarbonate listed.', 'Four springs give water with the pH and the bicarbonate listed.']) + ' Each water gives off carbon dioxide when it reaches the air. ' + gas + ' ' + s6Same + ' In which water is the pressure of carbon dioxide highest?',
      right: say(w[0]), wrong: w.slice(1).map(say),
      hints: ['Both numbers matter. More acid pushes bicarbonate toward dissolved carbon dioxide, and more bicarbonate leaves more to push.', 'Combine the two constants: ' + tex('p_{' + s6I('CO_2') + '} = \\dfrac{[' + s6I('H^+') + '][' + s6I('HCO_3^-') + ']}{K_1 K_\\mathrm{H}}') + '.'],
      why: 'With ' + tex('K_1K_\\mathrm{H} = 10^{-7.82}') + ', the water with the highest pressure has ' + tex('p = 10^{-' + fx(w[0][0], 1) + '} \\times ' + tsg(w[0][1] / 1000, 2) + '/10^{-7.82} = ' + sg(ps[0], 2)) + ' atm. The most acid water holds so little bicarbonate that it reaches only ' + sg(ps[1], 2) + ' atm, the one with the most bicarbonate has so high a pH that it reaches only ' + sg(ps[2], 2) + ' atm, and the last has ' + sg(ps[3], 2) + ' atm.',
      meta: { kind: kind } });
  };

  // minerals at 25 C: name, formula, the two ions with their numbers, log Ksp, usual logarithms of the activities, and what is asked for at saturation
  const s6Salts = [{ name: 'gypsum', f: 'CaSO_4\\cdot 2H_2O', a: 'Ca^{2+}', b: 'SO_4^{2-}', n: 1, k: -4.58, la: [-2.9, -2.1], lb: [-2.9, -2], water: true, find: 'b', ion: 'sulfate', mm: 96.06, given: [-2.7, -1.9], micro: false, end: 'The more calcium a water already holds, the less sulfate it can take from gypsum.' },
    { name: 'barite', f: 'BaSO_4', a: 'Ba^{2+}', b: 'SO_4^{2-}', n: 1, k: -9.97, la: [-7, -6.1], lb: [-3.8, -2.6], find: 'a', ion: 'barium', mm: 137.33, given: [-3.6, -2.4], micro: true, end: 'Where there is much sulfate, barium stays very low.' },
    { name: 'fluorite', f: 'CaF_2', a: 'Ca^{2+}', b: 'F^-', n: 2, k: -10.6, la: [-3.5, -2.6], lb: [-4.6, -3.6], find: 'b', ion: 'fluoride', mm: 19, given: [-3.6, -2.4], micro: false, end: 'The less calcium a water holds, the more fluoride it can keep.' },
    { name: 'celestite', f: 'SrSO_4', a: 'Sr^{2+}', b: 'SO_4^{2-}', n: 1, k: -6.63, la: [-4.6, -3.7], lb: [-3.2, -2], find: 'a', ion: 'strontium', mm: 87.62, given: [-3.1, -2.1], micro: false, end: 'The more sulfate a water holds, the less strontium it can keep.' }];
  const s6Reaction = function (m) { return tex(s6I(m.f) + ' \\rightleftharpoons ' + s6I(m.a) + ' + ' + (m.n > 1 ? m.n + '\\,' : '') + s6I(m.b) + (m.water ? ' + 2\\,' + s6I('H_2O') : '')); };
  const s6SI = 'Use ' + tex('\\mathrm{SI} = \\log_{10}(\\mathrm{IAP}/K_\\mathrm{sp})') + '.';

  G['S6-04'] = function (r) {
    const kind = r.pick(['one mineral', 'calcite from pH', 'how much can it hold', 'three minerals', 'dissolve or deposit']);
    if (kind === 'one mineral') {
      const m = r.pick(s6Salts), a = s6Two(r.step(m.la[0], m.la[1], 0.01)), b = s6Two(r.step(m.lb[0], m.lb[1], 0.01)), iap = a * Math.pow(b, m.n), lg = Math.log10(iap), si = lg - m.k;
      if (Math.abs(si) < 0.12 || si < -2.2) again();
      return num({ prompt: r.pick(['In a groundwater', 'In the water of a mineral spring']) + ' at 25 °C the activity of ' + s6Ion(m.a) + ' is ' + tex(tsg(a, 2)) + ' and that of ' + s6Ion(m.b) + ' is ' + tex(tsg(b, 2)) + '. ' + m.name[0].toUpperCase() + m.name.slice(1) + ' dissolves by ' + s6Reaction(m) + ', with ' + tex('\\log K_\\mathrm{sp} = ' + fx(m.k, 2)) + (m.water ? ' and an activity of 1 for water' : '') + '. What is the saturation index of ' + m.name + '? ' + s6SI + ' Answer to two decimal places. It may be negative.',
        answer: si, dp: 2, tol: 0.01, unit: '', hints: ['The ion activity product has the same form as the solubility product, but with the activities that the water really has.', m.n > 1 ? 'Two of the ' + s6Ion(m.b) + ' ions come from each ' + s6Ion(m.f) + ', so their activity is squared in the product.' : 'Multiply the two activities, take the logarithm and subtract ' + tex('\\log K_\\mathrm{sp}') + '.'],
        why: tex('\\mathrm{IAP} = (' + tsg(a, 2) + ')(' + tsg(b, 2) + ')' + (m.n > 1 ? '^2' : '') + ' = ' + tsg(iap, 3)) + ', so ' + tex('\\mathrm{SI} = ' + fx(lg, 2) + ' - ' + s6Par(m.k, 2) + ' = ' + fx(si, 2)) + '. ' + (si < 0 ? 'The index is negative: the water can still dissolve ' + m.name + '.' : 'The index is positive: the water holds more than it can keep, and ' + m.name + ' can form, though perhaps slowly.'),
        meta: { kind: kind, py: 'math.log10(' + a + ') + ' + m.n + ' * math.log10(' + b + ') + ' + (-m.k) } });
    }
    if (kind === 'calcite from pH') {
      const ca = s6Two(r.step(-3.4, -2.5, 0.01)), h = s6Two(r.step(-2.9, -2.2, 0.01)), pH = r.step(6.6, 8.4, 0.05), lc = -10.33 + Math.log10(h) + pH, si = Math.log10(ca) + lc + 8.48;
      if (Math.abs(si) < 0.12 || si < -1.6 || si > 1 || tsg(ca * s6Four(Math.pow(10, lc)), 3) !== tsg(ca * Math.pow(10, lc), 3)) again();
      return num({ prompt: r.pick(['A groundwater from limestone', 'Water dripping from the roof of a cave', 'A spring water']) + ' at 25 °C has a pH of ' + fx(pH, 2) + ' and activities of ' + tex(tsg(ca, 2)) + ' for ' + s6Ion('Ca^{2+}') + ' and ' + tex(tsg(h, 2)) + ' for ' + s6Ion('HCO_3^-') + '. What is its saturation index for calcite, ' + s6Ion('CaCO_3') + '? Use ' + tex('K_2 = a_{' + s6I('H^+') + '}\\,a_{' + s6I('CO_3^{2-}') + '}/a_{' + s6I('HCO_3^-') + '} = 10^{-10.33}') + ' and ' + tex('\\log K_\\mathrm{sp} = -8.48') + ' for calcite. ' + s6SI + ' Answer to two decimal places. It may be negative.',
        answer: si, dp: 2, tol: 0.01, unit: '', hints: ['Calcite is made of ' + s6Ion('Ca^{2+}') + ' and ' + s6Ion('CO_3^{2-}') + '. How much carbonate does bicarbonate give at this pH?', 'Find ' + tex('a_{' + s6I('CO_3^{2-}') + '}') + ' from ' + tex('K_2') + ', with ' + tex('a_{' + s6I('H^+') + '} = 10^{-\\mathrm{pH}}') + '. The ion activity product is ' + tex('a_{' + s6I('Ca^{2+}') + '}\\,a_{' + s6I('CO_3^{2-}') + '}') + '.'],
        why: tex('a_{' + s6I('CO_3^{2-}') + '} = \\dfrac{10^{-10.33} \\times ' + tsg(h, 2) + '}{10^{-' + fx(pH, 2) + '}} = ' + tsg(Math.pow(10, lc), 4)) + ', so ' + tex('\\mathrm{IAP} = (' + tsg(ca, 2) + ')(' + tsg(Math.pow(10, lc), 4) + ') = ' + tsg(ca * Math.pow(10, lc), 3)) + ' and ' + tex('\\mathrm{SI} = ' + fx(si - 8.48, 2) + ' - (-8.48) = ' + fx(si, 2)) + '. ' + (si > 0 ? 'Calcite can grow from this water, as it does in caves and kettles.' : 'This water can still dissolve limestone.'),
        meta: { kind: kind, py: 'math.log10(' + ca + ' * ' + h + ') + ' + pH + ' - 10.33 + 8.48' } });
    }
    if (kind === 'how much can it hold') {
      const m = r.pick(s6Salts), g = s6Two(r.step(m.given[0], m.given[1], 0.01)), have = m.find === 'a' ? m.b : m.a, x = Math.pow(Math.pow(10, m.k) / g, 1 / m.n), scale = m.micro ? 1e6 : 1000, out = x * m.mm * scale, u = m.micro ? 'µg/L' : 'mg/L';
      if (s6Three(s6Four(x) * m.mm * scale) !== s6Three(out)) again();
      return num({ prompt: 'A groundwater at 25 °C holds ' + tex(tsg(g, 2)) + ' mol/L of ' + s6Ion(have) + '. For ' + m.name + ', which dissolves by ' + s6Reaction(m) + ', use ' + tex('\\log K_\\mathrm{sp} = ' + fx(m.k, 2)) + (m.water ? ' and an activity of 1 for water' : '') + '. The molar mass of ' + m.ion + ' is ' + fx(m.mm, 2) + ' g/mol. ' + s6Same + ' How much ' + m.ion + ' can the water hold before it is saturated with ' + m.name + '? Answer in ' + u + ' to three significant figures.',
        answer: out, sf: 3, unit: u, hints: ['At saturation the ion activity product equals the solubility product.', (m.n > 1 ? 'Divide ' + tex('K_\\mathrm{sp}') + ' by the calcium and take the square root, because the fluoride is squared in the product.' : 'Divide ' + tex('K_\\mathrm{sp}') + ' by the ion you know.') + ' Then turn mol/L into ' + u + ' with the molar mass.'],
        why: tex('[' + s6I(m.find === 'a' ? m.a : m.b) + '] = ' + (m.n > 1 ? '\\sqrt{\\dfrac{10^{' + fx(m.k, 2) + '}}{' + tsg(g, 2) + '}}' : '\\dfrac{10^{' + fx(m.k, 2) + '}}{' + tsg(g, 2) + '}') + ' = ' + tsg(x, 4)) + ' mol/L, and ' + tex(tsg(x, 4) + ' \\times ' + fx(m.mm, 2) + ' \\times 10^{' + (m.micro ? 6 : 3) + '} = ' + s6Tex(out)) + ' ' + u + '. ' + m.end,
        meta: { kind: kind, py: '10 ** ((' + m.k + ' - math.log10(' + g + ')) / ' + m.n + ') * ' + m.mm + ' * ' + scale } });
    }
    if (kind === 'three minerals') {
      const L = { ca: r.step(-3.3, -2.2, 0.01), mg: r.step(-3.8, -2.6, 0.01), co: r.step(-6.2, -4.9, 0.01), so: r.step(-3.6, -2.1, 0.01), f: r.step(-4.7, -3.7, 0.01) };
      const all = [['Calcite', 'CaCO_3', -8.48, [[1, 'ca'], [1, 'co']]], ['Gypsum', 'CaSO_4\\cdot 2H_2O', -4.58, [[1, 'ca'], [1, 'so']]], ['Dolomite', 'CaMg(CO_3)_2', -17.09, [[1, 'ca'], [1, 'mg'], [2, 'co']]], ['Fluorite', 'CaF_2', -10.6, [[1, 'ca'], [2, 'f']]]];
      const three = r.pick([[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]).map(function (i) { return all[i]; }), iap = three.map(function (m) { return m[3].reduce(function (s, t) { return s + t[0] * L[t[1]]; }, 0); }), si = iap.map(function (v, i) { return v - three[i][2]; }), used = { ca: 'Ca^{2+}', mg: 'Mg^{2+}', co: 'CO_3^{2-}', so: 'SO_4^{2-}', f: 'F^-' };
      if (si.some(function (v) { return Math.abs(v) < 0.12; }) || si.every(function (v) { return v > 0; }) || si.every(function (v) { return v < 0; })) again();
      const ions = Object.keys(used).filter(function (k) { return three.some(function (m) { return m[3].some(function (t) { return t[1] === k; }); }); }), name = function (up) { return three.filter(function (m, i) { return (si[i] > 0) === up; }).map(function (m) { return m[0].toLowerCase(); }).join(' and '); };
      return tb({ prompt: 'The logarithms of the activities in ' + r.pick(['a groundwater', 'a spring water', 'water from a drill hole']) + ' at 25 °C are ' + s6And(ions.map(function (k) { return tex(fx(L[k], 2)) + ' for ' + s6Ion(used[k]); })) + '. Fill in the logarithm of the ion activity product and the saturation index of each mineral, to two decimal places. Take 1 for the activity of water. ' + s6SI,
        header: ['Mineral', '$\\log K_\\mathrm{sp}$', '$\\log \\mathrm{IAP}$', 'SI'],
        rows: three.map(function (m, i) { return [m[0] + ', ' + s6Ion(m[1]), tex(fx(m[2], 2)), { v: iap[i], dp: 2 }, { v: si[i], dp: 2 }]; }),
        hints: ['The logarithm of a product is the sum of the logarithms. An ion that appears twice in the formula counts twice.', 'The saturation index is ' + tex('\\log\\mathrm{IAP} - \\log K_\\mathrm{sp}') + '. Mind the minus signs.'],
        why: three.map(function (m, i) { return m[0] + ': ' + tex(m[3].map(function (t) { return (t[0] > 1 ? t[0] + ' \\times ' : '') + s6Par(L[t[1]], 2); }).join(' + ') + ' = ' + fx(iap[i], 2)) + ' and ' + tex(fx(iap[i], 2) + ' - ' + s6Par(m[2], 2) + ' = ' + fx(si[i], 2)) + '.'; }).join(' ') + ' The water can still dissolve ' + name(false) + ', and it holds more than it can keep of ' + name(true) + '.',
        meta: { kind: kind, py: '[v for a, b in (' + three.map(function (m) { return '((' + m[3].map(function (t) { return Array(t[0]).fill(L[t[1]]).join(', '); }).join(', ') + '), ' + m[2] + ')'; }).join(', ') + ') for v in (sum(a), sum(a) - b)]' } });
    }
    // the signs of the two indexes are chosen first, so that all four outcomes come up
    const upC = r.int(0, 1) === 1, upG = r.int(0, 1) === 1, ca = upG ? r.step(-2.2, -1.8, 0.01) : r.step(-3.2, -2.5, 0.01), so = r.step(upG ? -2.2 : -3.4, upG ? -1.7 : -2.6, 0.01), sg4 = ca + so + 4.58, co = roundTo((upC ? r.step(0.3, 1, 0.01) : -r.step(0.3, 1.6, 0.01)) - 8.48 - ca, 2), sc = ca + co + 8.48;
    if (Math.abs(sg4) < 0.25 || Math.abs(sg4) > 2 || (sg4 > 0) !== upG || Math.abs(sc) < 0.25) again();
    const say = function (c, g) { return c === g ? (c ? 'Deposit both calcite and gypsum' : 'Dissolve both calcite and gypsum') : c ? 'Dissolve gypsum and deposit calcite' : 'Dissolve calcite and deposit gypsum'; };
    return mc(r, { prompt: r.pick(['A groundwater at 25 °C flows into a bed that holds both calcite and gypsum.', 'Water at 25 °C drips onto broken rock that holds both calcite and gypsum.']) + ' The logarithms of its activities are ' + tex(fx(ca, 2)) + ' for ' + s6Ion('Ca^{2+}') + ', ' + tex(fx(co, 2)) + ' for ' + s6Ion('CO_3^{2-}') + ' and ' + tex(fx(so, 2)) + ' for ' + s6Ion('SO_4^{2-}') + '. Take ' + tex('\\log K_\\mathrm{sp} = -8.48') + ' for calcite, ' + s6Ion('CaCO_3') + ', and ' + tex('-4.58') + ' for gypsum, ' + s6Ion('CaSO_4\\cdot 2H_2O') + ', and 1 for the activity of water. What can the water do when it arrives?',
      right: say(upC, upG), wrong: [say(!upC, upG), say(upC, !upG), say(!upC, !upG)],
      hints: ['Find the saturation index of each mineral, ' + tex('\\log\\mathrm{IAP} - \\log K_\\mathrm{sp}') + '. The logarithm of the product is the sum of the two logarithms.', 'A water with a negative index can dissolve the mineral. One with a positive index can deposit it.'],
      why: 'Calcite: ' + tex(s6Par(ca, 2) + ' + ' + s6Par(co, 2) + ' - (-8.48) = ' + fx(sc, 2)) + '. Gypsum: ' + tex(s6Par(ca, 2) + ' + ' + s6Par(so, 2) + ' - (-4.58) = ' + fx(sg4, 2)) + '. ' + (upC === upG ? (upC ? 'Both are positive, so both minerals can form.' : 'Both are negative, so the water can dissolve both.') : 'One is negative and one is positive, so the water can dissolve ' + (upC ? 'gypsum' : 'calcite') + ' and deposit ' + (upC ? 'calcite' : 'gypsum') + '.') + ' Both minerals share the calcium, so what one does changes the index of the other.',
      meta: { kind: kind } });
  };

  // radioactive clocks: parent, decay constant per year, the two ratios, rocks to date with it and their ages in Ma
  const s6Clocks = [{ el: 'rubidium-87', lam: 1.3972e-11, lt: '1.3972\\times10^{-11}', P: '{}^{87}\\mathrm{Rb}/{}^{86}\\mathrm{Sr}', D: '{}^{87}\\mathrm{Sr}/{}^{86}\\mathrm{Sr}', rock: 'a granite', age: [140, 2800], low: ['the whole rock', [0.6, 2.8, 0.01]], high: ['muscovite', [6, 30, 0.1]], dec: 4, start: function (r) { return r.step(0.7035, 0.714, 0.0001); } },
    { el: 'samarium-147', lam: 6.524e-12, lt: '6.524\\times10^{-12}', P: '{}^{147}\\mathrm{Sm}/{}^{144}\\mathrm{Nd}', D: '{}^{143}\\mathrm{Nd}/{}^{144}\\mathrm{Nd}', rock: 'a garnet gneiss', age: [600, 3000], low: ['the whole rock', [0.11, 0.18, 0.001]], high: ['garnet', [0.6, 2.2, 0.01]], dec: 5, start: function (r, m) { return 0.51264 - 0.1967 * m + r.step(-0.0005, 0.0002, 0.0001); } },
    { el: 'lutetium-176', lam: 1.867e-11, lt: '1.867\\times10^{-11}', P: '{}^{176}\\mathrm{Lu}/{}^{177}\\mathrm{Hf}', D: '{}^{176}\\mathrm{Hf}/{}^{177}\\mathrm{Hf}', rock: 'an eclogite', age: [90, 1900], low: ['the whole rock', [0.012, 0.04, 0.001]], high: ['garnet', [0.8, 6, 0.01]], dec: 5, start: function (r, m) { return 0.28277 - 0.0332 * m + r.step(-0.0003, 0.0004, 0.0001); } }];
  const s6LamRb = '1.3972\\times10^{-11}', s6Sr = '{}^{87}\\mathrm{Sr}/{}^{86}\\mathrm{Sr}', s6RbSr = '{}^{87}\\mathrm{Rb}/{}^{86}\\mathrm{Sr}';
  const s6Grow = function (ma, lam) { return Math.exp(lam * ma * 1e6) - 1; };                                                    // e^(lambda t) - 1
  const s6Age = function (m, lt) { return 't = \\dfrac{\\ln(1 + ' + m + ')}{' + lt + '}'; };

  G['S6-08'] = function (r) {
    const kind = r.pick(['age from the slope', 'age from two points', 'starting ratio', 'along the isochron', 'off the line']);
    if (kind === 'age from the slope') {
      const c = r.pick(s6Clocks), m = Number(s6Grow(r.int(c.age[0], c.age[1]), c.lam).toPrecision(4)), t = E().decayAge(m, c.lam) / 1e6, plain = m / c.lam / 1e6;
      return num({ prompt: r.pick(['Seven', 'Eight', 'Nine']) + ' samples of ' + c.rock + ' fall on one straight line in a graph of ' + tex(c.D) + ' against ' + tex(c.P) + '. The slope of the line is ' + sg(m, 4) + '. The decay constant of ' + c.el + ' is ' + tex(c.lt) + ' per year. What age does the line give? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['The line starts out level, when all samples share one ' + tex(c.D) + ', and grows steeper as the parent decays.', 'The slope is ' + tex('e^{\\lambda t} - 1') + ', so ' + tex('t = \\ln(1 + \\text{slope})/\\lambda') + '.'],
        why: tex(s6Age(sg(m, 4), c.lt) + ' = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. ' + (plain / t > 1.012 ? 'Dividing the slope itself by the decay constant, without the logarithm, would give ' + s6Txt(plain) + ' million years, which is too old.' : 'This is the time since all the samples last had the same ' + tex(c.D) + '. With so small a slope the logarithm lowers the age by only ' + fx(100 * (1 - t / plain), 1) + '%, but the older the rock, the more it matters.'),
        meta: { kind: kind, py: 'earth.decay_age(' + m + ', ' + c.lam + ') / 1e6' } });
    }
    if (kind === 'age from two points') {
      const c = r.pick(s6Clocks), grow = s6Grow(r.int(c.age[0], c.age[1]), c.lam), p1 = r.step.apply(null, c.low[1]), p2 = r.step.apply(null, c.high[1]), d0 = c.start(r, grow), d1 = roundTo(d0 + p1 * grow, c.dec), d2 = roundTo(d0 + p2 * grow, c.dec), m = (d2 - d1) / (p2 - p1), t = E().decayAge(m, c.lam) / 1e6, pd = c.low[1][2] < 0.01 ? 3 : 2;
      if (d2 - d1 < 90 * Math.pow(10, -c.dec) || s6Three(E().decayAge(s6Four(m), c.lam)) !== s6Three(t * 1e6)) again();
      return num({ prompt: 'In ' + c.rock + ', ' + c.low[0] + ' has ' + tex(c.P + ' = ' + fx(p1, pd)) + ' and ' + tex(c.D + ' = ' + fx(d1, c.dec)) + '. Its ' + c.high[0] + ' has ' + tex(c.P + ' = ' + fx(p2, c.high[1][2] < 0.1 ? 2 : 1)) + ' and ' + tex(c.D + ' = ' + fx(d2, c.dec)) + '. The decay constant of ' + c.el + ' is ' + tex(c.lt) + ' per year. What age do the two give? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['A rock and its mineral that began with the same ' + tex(c.D) + ' lie on one isochron. What is the slope of the line through the two points?', 'The slope is the difference of the ' + tex(c.D) + ' values over the difference of the ' + tex(c.P) + ' values. Then ' + tex('t = \\ln(1 + \\text{slope})/\\lambda') + '.'],
        why: 'The slope is ' + tex('\\dfrac{' + fx(d2, c.dec) + ' - ' + fx(d1, c.dec) + '}{' + fx(p2, c.high[1][2] < 0.1 ? 2 : 1) + ' - ' + fx(p1, pd) + '} = ' + tsg(m, 4)) + ', so ' + tex(s6Age(sg(m, 4), c.lt) + ' = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. Two points always lie on a line, so only a third could test whether the rock stayed closed.',
        meta: { kind: kind, py: "earth.isochron([" + p1 + ', ' + p2 + '], [' + d1 + ', ' + d2 + '], ' + c.lam + ")['age'] / 1e6" } });
    }
    if (kind === 'starting ratio') {
      const q = r.pick([['A lava', 'when it cooled', [0.05, 0.9, 0.01], [0.7025, 0.7052, 0.0001]], ['A granite', 'when it crystallized', [0.8, 3.2, 0.01], [0.7045, 0.718, 0.0001]], ['A gneiss', 'when it formed', [0.4, 2, 0.01], [0.704, 0.713, 0.0001]]]), T = r.step(180, 2700, 10), p = r.step.apply(null, q[2]), g = s6Grow(T, 1.3972e-11), d = roundTo(r.step.apply(null, q[3]) + p * g, 4), i = d - p * g;
      if (p * g < 0.0015 || fx(p * roundTo(g, 6), 5) !== fx(p * g, 5) || fx(d - roundTo(p * g, 5), 4) !== fx(i, 4)) again();
      return num({ prompt: q[0] + ' that is ' + s6Txt(T) + ' million years old has ' + tex(s6RbSr + ' = ' + fx(p, 2)) + ' and ' + tex(s6Sr + ' = ' + fx(d, 4)) + ' today. The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. What was its ' + tex(s6Sr) + ' ' + q[1] + '? Answer to four decimal places.',
        answer: i, dp: 4, unit: '', hints: ['Some of the strontium-87 was there from the start, and some was made by rubidium since. How much was made?', tex('\\left(' + s6Sr + '\\right)_\\text{today} = \\left(' + s6Sr + '\\right)_\\text{start} + ' + s6RbSr + '\\,(e^{\\lambda t} - 1)') + '.'],
        why: tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + ', so rubidium has added ' + tex(fx(p, 2) + ' \\times ' + fx(g, 6) + ' = ' + fx(p * g, 5)) + ', and the rock began with ' + tex(fx(d, 4) + ' - ' + fx(p * g, 5) + ' = ' + fx(i, 4)) + '. ' + (i < 0.7055 ? 'So low a starting ratio points to a source in the mantle.' : i > 0.7085 ? 'So high a starting ratio points to a source in older continental crust, which is rich in rubidium.' : 'A value between that of the mantle and that of old crust may come from a mixture of the two.'),
        meta: { kind: kind, py: d + ' + ' + p + ' - ' + p + ' * math.exp(1.3972e-11 * ' + T + 'e6)' } });
    }
    // four minerals of one granite, on the line that they began at age T with the starting ratio i
    const T = r.step(320, 2600, 10), i0 = r.step(0.7035, 0.713, 0.0001), g = s6Grow(T, 1.3972e-11), mins = [['Plagioclase', r.step(0.08, 0.35, 0.01), 2], ['Potassium feldspar', r.step(2.4, 7.5, 0.1), 1], ['Muscovite', r.step(9, 18, 0.1), 1], ['Biotite', r.step(22, 38, 0.1), 1]];
    if (kind === 'along the isochron') {
      const three = [mins[0], mins[1], r.pick([mins[2], mins[3]])], v = three.map(function (m) { return i0 + m[1] * g; });
      if (three.some(function (m, k) { return fx(i0 + m[1] * roundTo(g, 6), 4) !== fx(v[k], 4); })) again();
      return tb({ prompt: 'A granite crystallized ' + s6Txt(T) + ' million years ago, and all its minerals began with ' + tex(s6Sr + ' = ' + fx(i0, 4)) + '. The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. If each mineral has stayed closed, what does each hold today? Fill in the slope of the isochron, ' + tex('e^{\\lambda t} - 1') + ', to five decimal places. Carry the unrounded slope into the ratios, and give them to four.',
        header: ['Mineral', tex(s6RbSr), tex(s6Sr) + ' today'],
        rows: [['Slope of the isochron', '', { v: g, dp: 5, tol: 0.00001 }]].concat(three.map(function (m, k) { return [m[0], fx(m[1], m[2]), { v: v[k], dp: 4, tol: 0.0001 }]; })),
        hints: ['Use the time in years: a million years is ' + tex('10^6') + ' years.', 'Each mineral has gained its ' + tex(s6RbSr) + ' times the slope. Add that to the starting ratio.'],
        why: tex('\\lambda t = ' + s6LamRb + ' \\times ' + tsg(T * 1e6, 3) + ' = ' + sg(1.3972e-11 * T * 1e6, 5)) + ', so the slope is ' + tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + ', or ' + fx(g, 5) + '. ' + three.map(function (m, k) { return m[0] + ': ' + tex(fx(i0, 4) + ' + ' + fx(m[1], m[2]) + ' \\times ' + fx(g, 6) + ' = ' + fx(v[k], 4)); }).join('. ') + '. Plagioclase holds so little rubidium that its ratio has hardly moved from where it began.',
        meta: { kind: kind, py: '(lambda m: [m] + [' + i0 + ' + x * m for x in (' + three.map(function (m) { return m[1]; }).join(', ') + ')])(1 / earth.fraction_left(' + T + 'e6, earth.half_life(1.3972e-11)) - 1)' } });
    }
    const bad = r.int(0, 3), dev = bad === 0 ? r.step(0.006, 0.014, 0.0001) : -mins[bad][1] * g * r.step(0.18, 0.4, 0.01), seen = mins.map(function (m, k) { return roundTo(i0 + m[1] * g + (k === bad ? dev : 0), 4); }), say = function (k) { return mins[k][0] + ': ' + tex(s6RbSr + ' = ' + fx(mins[k][1], mins[k][2])) + ' and ' + tex(s6Sr + ' = ' + fx(seen[k], 4)); };
    if (Math.abs(dev) < 0.005 || fx(i0 + mins[bad][1] * roundTo(g, 6), 4) !== fx(i0 + mins[bad][1] * g, 4)) again();
    return mc(r, { prompt: 'Four minerals of a granite crystallized together ' + s6Txt(T) + ' million years ago with ' + tex(s6Sr + ' = ' + fx(i0, 4)) + '. ' + r.pick(['Much later a warm fluid passed through the rock and exchanged strontium with one of them.', 'Weathering has since opened one of them, and it has exchanged strontium with rainwater.'].slice(0, bad === 0 ? 1 : 2)) + ' The decay constant of rubidium-87 is ' + tex(s6LamRb) + ' per year. Which mineral was it?',
      right: say(bad), wrong: [0, 1, 2, 3].filter(function (k) { return k !== bad; }).map(say),
      hints: ['Minerals that stayed closed lie on one isochron. You know where it starts and how old it is, so you can work out its slope.', 'For each mineral compare its ' + tex(s6Sr) + ' with the starting ratio plus ' + tex(s6RbSr + '\\,(e^{\\lambda t} - 1)') + '.'],
      why: 'The slope of the isochron is ' + tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + '. For the ' + mins[bad][0].toLowerCase() + ' the line gives ' + tex(fx(i0, 4) + ' + ' + fx(mins[bad][1], mins[bad][2]) + ' \\times ' + fx(g, 6) + ' = ' + fx(i0 + mins[bad][1] * g, 4)) + ', but the mineral has ' + fx(seen[bad], 4) + '. The other three lie on the line. A high or a low ratio alone shows nothing: it goes with the rubidium in the mineral.',
      meta: { kind: kind } });
  };

  const s6U8 = '{}^{206}\\mathrm{Pb}/{}^{238}\\mathrm{U}', s6U5 = '{}^{207}\\mathrm{Pb}/{}^{235}\\mathrm{U}', s6PbPb = '{}^{207}\\mathrm{Pb}/{}^{206}\\mathrm{Pb}';
  const s6L8 = 1.55125e-10, s6L5 = 9.8485e-10, s6L8t = '1.55125\\times10^{-10}', s6L5t = '9.8485\\times10^{-10}';
  const s6Lams = 'The decay constants are ' + tex(s6L8t) + ' per year for uranium-238 and ' + tex(s6L5t) + ' per year for uranium-235.';
  const s6Grains = ['A zircon from a granite', 'A zircon from a layer of volcanic ash', 'A zircon from a gneiss', 'A baddeleyite from a gabbro dike'];

  G['S6-09'] = function (r) {
    const kind = r.pick(['one clock', 'ratio to expect', 'two clocks', 'lead lost', 'what the ages say']);
    if (kind === 'one clock') {
      const old = r.int(0, 1) === 1, T = r.int(70, 3400), rat = s6Four(s6Grow(T, old ? s6L5 : s6L8)), t = (old ? E().age207235(rat) : E().age206238(rat)) / 1e6, lt = old ? s6L5t : s6L8t;
      return num({ prompt: r.pick(s6Grains) + ' has ' + tex((old ? s6U5 : s6U8) + ' = ' + sg(rat, 4)) + ', counting only lead made by decay since the crystal grew. The decay constant of uranium-' + (old ? '235' : '238') + ' is ' + tex(lt) + ' per year. How old is the crystal, if it has stayed closed? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['Every atom of this lead was once an atom of uranium. How many uranium atoms were there at the start for each one left?', 'The ratio of daughter to parent is ' + tex('e^{\\lambda t} - 1') + '. Solve for ' + tex('t') + '.'],
        why: tex('t = \\dfrac{\\ln(1 + ' + sg(rat, 4) + ')}{' + lt + '} = ' + tsg(t * 1e6, 3)) + ' years, or ' + s6Txt(t) + ' million years. ' + (old ? 'The uranium-238 clock in the same crystal should give the same age. If it does not, the crystal was opened.' : 'If the crystal has lost lead, the true age is greater.'),
        meta: { kind: kind, py: 'math.log(1 + ' + rat + ') / math.log(2) * earth.half_life(' + (old ? s6L5 : s6L8) + ') / 1e6' } });
    }
    if (kind === 'ratio to expect') {
      const which = r.pick([0, 1, 2]), T = which === 2 ? r.step(1100, 3600, 10) : r.step(120, 3600, 10), a = s6Grow(T, s6L8), b = s6Grow(T, s6L5), x = which === 0 ? a : which === 1 ? b : b / a / 137.818, name = [s6U8, s6U5, s6PbPb][which];
      return num({ prompt: r.pick(s6Grains) + ' is ' + s6Txt(T) + ' million years old and has stayed closed. ' + (which === 2 ? s6Lams + ' There are 137.818 atoms of uranium-238 today for each atom of uranium-235.' : 'The decay constant of uranium-' + (which ? '235' : '238') + ' is ' + tex(which ? s6L5t : s6L8t) + ' per year.') + ' What ' + tex(name) + ' should it have today, counting only lead made by decay? Answer to three significant figures.',
        answer: x, sf: 3, unit: '', hints: [which === 2 ? 'Find how much of each lead isotope has formed for each atom of its own uranium. Then allow for how much rarer uranium-235 is.' : 'Work with the time in years and find how far the decay has gone.', which === 2 ? tex(s6PbPb + ' = \\dfrac{e^{\\lambda_{235}t} - 1}{e^{\\lambda_{238}t} - 1} \\times \\dfrac{1}{137.818}') + '.' : 'The ratio of daughter to parent after a time ' + tex('t') + ' is ' + tex('e^{\\lambda t} - 1') + '.'],
        why: which === 2 ? tex('\\dfrac{' + tsg(b, 5) + '}{' + tsg(a, 5) + ' \\times 137.818} = ' + sg(x, 3)) + ', with ' + tex('e^{\\lambda_{235}t} - 1 = ' + tsg(b, 5)) + ' and ' + tex('e^{\\lambda_{238}t} - 1 = ' + tsg(a, 5)) + '. This ratio needs no measurement of uranium, and a loss of lead today does not change it.'
          : tex('e^{' + (which ? s6L5t : s6L8t) + ' \\times ' + tsg(T * 1e6, 3) + '} - 1 = ' + sg(x, 3)) + '. ' + (which ? 'Uranium-235 decays more than six times as fast as uranium-238, so its lead builds up sooner.' : 'Uranium-238 has a half-life close to the age of Earth, so even in old crystals less than one lead atom has formed for each uranium atom left.'),
        meta: { kind: kind, py: which === 2 ? '(lambda c: c[0] / c[1] / earth.U238_U235)(earth.concordia(' + T + 'e6))' : 'earth.concordia(' + T + 'e6)[' + (which ? 0 : 1) + ']' } });
    }
    if (kind === 'two clocks') {
      const T = r.int(900, 3100), lost = r.step(0.12, 0.38, 0.02), first = r.int(0, 1), rows = [0, 1].map(function (k) { const f = k === first ? 1 : 1 - lost; return [s6Four(f * s6Grow(T, s6L8)), s6Four(f * s6Grow(T, s6L5))]; }), ages = rows.map(function (q) { return [E().age206238(q[0]) / 1e6, E().age207235(q[1]) / 1e6]; }), bad = 1 - first;
      return tb({ prompt: 'Two zircon grains come from one ' + r.pick(['granite', 'gneiss', 'bed of volcanic ash']) + '. Their ratios count only lead made by decay. ' + s6Lams + ' Fill in the age that each ratio gives, in millions of years to the nearest whole number.',
        header: ['Grain', tex(s6U8), tex(s6U5), 'Age from the first ratio (Ma)', 'Age from the second ratio (Ma)'],
        rows: rows.map(function (q, k) { return ['Grain ' + (k + 1), sg(q[0], 4), sg(q[1], 4), { v: ages[k][0], dp: 0, tol: 1 }, { v: ages[k][1], dp: 0, tol: 1 }]; }),
        hints: ['Each ratio is a clock of its own, with its own decay constant.', tex('t = \\ln(1 + \\text{ratio})/\\lambda') + '. Keep at least five figures of the logarithm.'],
        why: rows.map(function (q, k) { return 'Grain ' + (k + 1) + ': ' + tex('\\ln(1 + ' + sg(q[0], 4) + ')/(' + s6L8t + ')') + ' gives ' + Math.round(ages[k][0]).toLocaleString('en-US') + ' and ' + tex('\\ln(1 + ' + sg(q[1], 4) + ')/(' + s6L5t + ')') + ' gives ' + Math.round(ages[k][1]).toLocaleString('en-US') + ' million years.'; }).join(' ') + ' The two ages of grain ' + (first + 1) + ' agree, so it has stayed closed. Those of grain ' + (bad + 1) + ' do not: it has lost lead, and it is older than either of its ages.',
        meta: { kind: kind, py: '[v for a, b in (' + rows.map(function (q) { return '(' + q[0] + ', ' + q[1] + ')'; }).join(', ') + ') for v in (earth.age_206_238(a) / 1e6, earth.age_207_235(b) / 1e6)]' } });
    }
    if (kind === 'lead lost') {
      const T = r.step(1500, 3500, 10), full = s6Grow(T, s6L8), got = s6Four(full * (1 - r.step(0.11, 0.62, 0.01))), x = 100 * (1 - got / full);
      if (Math.abs(x - Math.floor(x) - 0.5) < 0.05) again();
      return num({ prompt: r.pick(s6Grains) + ' has weathered at the surface in recent times and lost some of its lead, both isotopes alike. Its ' + tex(s6PbPb) + ' therefore still gives the true age, ' + s6Txt(T) + ' million years. Its ' + tex(s6U8) + ' is ' + sg(got, 4) + ', counting only lead made by decay. The decay constant of uranium-238 is ' + tex(s6L8t) + ' per year. What percentage of its lead has the crystal lost? Answer to the nearest percent.',
        answer: x, dp: 0, unit: '%', hints: ['What ' + tex(s6U8) + ' would the crystal have if it had stayed closed?', 'A closed crystal has ' + tex('e^{\\lambda t} - 1') + '. Compare what is there with what should be there.'],
        why: 'A closed crystal of that age has ' + tex('e^{\\lambda t} - 1 = ' + sg(full, 4)) + '. This one keeps ' + tex('\\dfrac{' + sg(got, 4) + '}{' + sg(full, 4) + '} = ' + fx(got / full, 3)) + ' of its lead, so it has lost ' + fx(x, 0) + '%. The uranium-238 clock by itself would say only ' + s6Txt(E().age206238(got) / 1e6) + ' million years.',
        meta: { kind: kind, py: '100 * (earth.concordia(' + T + 'e6)[1] - ' + got + ') / earth.concordia(' + T + 'e6)[1]' } });
    }
    const open = r.int(0, 2) > 0, T = r.int(open ? 1500 : 900, 3100), keep = open ? 1 - r.step(0.14, 0.4, 0.02) : 1, a = s6Four(keep * s6Grow(T, s6L8)), b = s6Four(keep * s6Grow(T, s6L5)), t1 = E().age206238(a) / 1e6, t2 = E().age207235(b) / 1e6;
    const ten = function (t) { return (10 * Math.round(t / 10)).toLocaleString('en-US'); }, closed = function (t) { return 'It is about ' + ten(t) + ' million years old and has stayed closed'; }, cross = Math.log(1 + a) / s6L5 / 1e6;
    if (open ? t2 - t1 < 130 : ten(t1) !== ten(t2)) again();
    return mc(r, { prompt: r.pick(s6Grains) + ' has ' + tex(s6U8 + ' = ' + sg(a, 4)) + ' and ' + tex(s6U5 + ' = ' + sg(b, 4)) + ', counting only lead made by decay. ' + s6Lams + ' Which statement fits the two ratios?',
      right: open ? 'It is more than ' + ten(t2) + ' million years old and has lost lead' : closed(t2),
      wrong: open ? [closed(t1), closed(t2), 'It is between ' + ten(t1) + ' and ' + ten(t2) + ' million years old and has lost lead'] : ['It is more than ' + ten(t2) + ' million years old and has lost lead', closed(cross), 'It is less than ' + ten(t2) + ' million years old and has inherited older lead'],
      hints: ['Turn each ratio into an age with its own decay constant, ' + tex('t = \\ln(1 + \\text{ratio})/\\lambda') + '. Do the two ages agree?', 'Lead that leaves a crystal makes both clocks read too young, and the uranium-238 clock more so.'],
      why: 'The ages are ' + tex('\\ln(1 + ' + sg(a, 4) + ')/(' + s6L8t + ')') + ', or ' + ten(t1) + ' million years, and ' + tex('\\ln(1 + ' + sg(b, 4) + ')/(' + s6L5t + ')') + ', or ' + ten(t2) + ' million years. ' + (open ? 'They disagree, so the crystal did not stay closed. Lost lead makes both ages too young, so the true age is greater than either and does not lie between them.' : 'They agree, so the crystal has stayed closed. The two ratios themselves differ because uranium-235 decays more than six times as fast.'),
      meta: { kind: kind } });
  };

  const s6O = '\\delta^{18}\\mathrm{O}', s6H = '\\delta\\mathrm{D}';
  // equilibrium factors for oxygen-18 between water and vapor (Majoube 1971), and between calcite and water (Kim and O'Neil 1997)
  const s6Vapor = [[0, 1.0117], [5, 1.0112], [10, 1.0107], [15, 1.0102], [20, 1.0098], [25, 1.0094], [30, 1.009]], s6Calcite = [[5, 1.0329], [10, 1.0318], [15, 1.0306], [20, 1.0295], [25, 1.0285]];
  const s6Snow = [['Snow from the middle of an ice sheet', [-52, -30, 0.1], [-400, -230, 1]], ['Rain that fell on a cool coast', [-9, -3.5, 0.1], [-64, -20, 1]], ['Water from a shrinking desert lake', [2.5, 14, 0.1], [12, 70, 1]]];

  G['S6-11'] = function (r) {
    const kind = r.pick(['delta value', 'in equilibrium', 'vapor left', 'a cooling cloud', 'evaporated water']);
    if (kind === 'delta value') {
      const q = r.pick(s6Snow), oxy = r.int(0, 1) === 1, std = oxy ? 0.0020052 : 0.00015576, R = roundTo(std * (1 + r.step.apply(null, q[oxy ? 1 : 2]) / 1000), oxy ? 7 : 8), d = 1000 * (R / std - 1), dp = oxy ? 1 : 0, rt = function (x) { return x.toFixed(oxy ? 7 : 8); };
      if (!oxy && Math.abs(d - Math.floor(d) - 0.5) < 0.08) again();
      return num({ prompt: q[0] + ' has a ratio of ' + (oxy ? 'oxygen-18 to oxygen-16' : 'deuterium to ordinary hydrogen') + ' of ' + rt(R) + '. In the standard VSMOW the ratio is ' + rt(std) + '. What is ' + tex(oxy ? s6O : s6H) + ' of the water? Answer in per mil (‰) ' + (oxy ? 'to one decimal place' : 'to the nearest whole number') + '.',
        answer: d, dp: dp, unit: '‰', hints: ['A delta value says by how many parts in a thousand the ratio of a sample differs from that of the standard.', tex('\\delta = \\left(\\dfrac{R_\\text{sample}}{R_\\text{standard}} - 1\\right) \\times 1000') + '. Carry all the digits until the end.'],
        why: tex('\\left(\\dfrac{' + rt(R) + '}{' + rt(std) + '} - 1\\right) \\times 1000 = ' + fx(d, dp)) + '‰. The water holds ' + fx(Math.abs(d) / 10, oxy ? 2 : 1) + '% ' + (d < 0 ? 'less' : 'more') + ' of the heavy isotope than the standard, which stands for average ocean water.',
        meta: { kind: kind, py: '(' + R + ' - ' + std + ') / ' + std + ' * 1000' } });
    }
    if (kind === 'in equilibrium') {
      const way = r.pick(['vapor', 'rain', 'calcite']), q = r.pick(way === 'calcite' ? s6Calcite : s6Vapor), al = q[1], d = way === 'rain' ? r.step(-28, -10, 0.1) : r.step(-12, 1.5, 0.1), x = way === 'vapor' ? (1000 + d) / al - 1000 : al * (1000 + d) - 1000;
      if (Math.abs(x) < 1) again();
      const text = way === 'vapor' ? 'Vapor rises from a lake and stays in equilibrium with the water at ' + q[0] + ' °C. The water has ' + tex(s6O + ' = ' + fx(d, 1)) + '‰. The fractionation factor between water and vapor is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{water}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the vapor?'
        : way === 'rain' ? 'The vapor in a cloud at ' + q[0] + ' °C has ' + tex(s6O + ' = ' + fx(d, 1)) + '‰, and drops form in equilibrium with it. The fractionation factor between water and vapor is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{water}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the drops?'
          : 'Calcite grows slowly in a cave pool at ' + q[0] + ' °C, in equilibrium with water of ' + tex(s6O + ' = ' + fx(d, 1)) + '‰. The fractionation factor between calcite and water is ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{calcite}}{1000 + \\delta_\\text{water}} = ' + fx(al, 4)) + '. What is ' + tex(s6O) + ' of the calcite, on the same scale as the water?';
      return num({ prompt: text + ' Answer in per mil (‰) to one decimal place.',
        answer: x, dp: 1, unit: '‰', hints: ['The heavy isotope prefers the denser phase, water over vapor and calcite over water. Which way should the answer differ from the value you are given?', 'Solve the definition of ' + tex('\\alpha') + ' for the ' + tex('\\delta') + ' you want. Add 1000 first and take it away at the end.'],
        why: tex(way === 'vapor' ? '\\dfrac{1000 + ' + s6Par(d, 1) + '}{' + fx(al, 4) + '} - 1000 = ' + fx(x, 1) : fx(al, 4) + ' \\times (1000 + ' + s6Par(d, 1) + ') - 1000 = ' + fx(x, 1)) + '‰. ' + (way === 'vapor' ? 'The vapor is lighter than the water it came from, by about ' : way === 'rain' ? 'The drops are heavier than the vapor, by about ' : 'The calcite is heavier than the water, by about ') + tex('1000(\\alpha - 1) = ' + fx(1000 * (al - 1), 1)) + '‰.',
        meta: { kind: kind, py: way === 'vapor' ? d + ' - (1000 + ' + d + ') * (1 - 1 / ' + al + ')' : d + ' + (1000 + ' + d + ') * (' + al + ' - 1)' } });
    }
    if (kind === 'vapor left') {
      const q = r.pick(s6Vapor.slice(0, 5)), al = q[1], d0 = r.step(-14, -10, 0.1), d = roundTo((1000 + d0) * Math.pow(r.step(0.12, 0.88, 0.01), al - 1) - 1000, 1), f = Math.pow((1000 + d) / (1000 + d0), 1 / (al - 1)), x = 100 * f;
      if (d > d0 - 1 || x < 11 || Math.abs(x - Math.floor(x) - 0.5) < 0.06) again();
      return num({ prompt: r.pick(['Moist air crosses a mountain range', 'Moist air moves from the sea far into a continent']) + ' and loses water as rain and snow. At the start its vapor has ' + tex(s6O + ' = ' + fx(d0, 1)) + '‰, and at the end ' + tex(fx(d, 1)) + '‰. Each drop forms in equilibrium and falls out at once, with a constant fractionation factor of ' + fx(al, 4) + ' between water and vapor. What percentage of the vapor is left at the end? Answer to the nearest percent.',
        answer: x, dp: 0, unit: '%', hints: ['Rain takes more than its share of the heavy isotope, so the vapor that is left grows lighter as it shrinks. This is Rayleigh distillation.', tex('\\dfrac{1000 + \\delta}{1000 + \\delta_0} = f^{\\,\\alpha - 1}') + ', with ' + tex('f') + ' the fraction of the vapor that is left. Take logarithms to find ' + tex('f') + ', and keep at least five figures of the quotient, because it is close to 1.'],
        why: tex('\\ln f = \\dfrac{1}{' + fx(al - 1, 4) + '}\\ln\\dfrac{1000 + ' + s6Par(d, 1) + '}{1000 + ' + s6Par(d0, 1) + '} = ' + fx(Math.log(f), 3)) + ', so ' + tex('f = ' + fx(f, 3)) + ', or ' + fx(x, 0) + '%. The other ' + fx(100 - roundTo(x, 0), 0) + '% of the water has fallen on the way. If the air cooled as it went, ' + tex('\\alpha') + ' would have grown and the true share left would be a little larger.',
        meta: { kind: kind, py: '100 * math.exp(math.log1p((' + d + ' - ' + d0 + ') / (1000 + ' + d0 + ')) / (' + al + ' - 1))' } });
    }
    if (kind === 'a cooling cloud') {
      const q = r.pick(s6Vapor.slice(0, 5)), al = q[1], d0 = r.step(-14, -10, 0.1), fs = [r.pick([80, 75, 70]), r.pick([55, 50, 45, 40]), r.pick([25, 20, 15, 10])], v = fs.map(function (f) { return (1000 + d0) * Math.pow(f / 100, al - 1) - 1000; }), w = v.map(function (x) { return al * (1000 + x) - 1000; });
      if (w.some(function (x) { return Math.abs(x) < 1; }) || v.some(function (x, i) { return fx(al * (1000 + roundTo(x, 2)) - 1000, 1) !== fx(w[i], 1); })) again();
      return tb({ prompt: r.pick(['A cloud begins with vapor of ', 'An air mass leaves the sea with vapor of ']) + tex(s6O + ' = ' + fx(d0, 1)) + '‰ and loses water as rain. Each drop forms in equilibrium with the vapor and falls out at once, so the vapor follows ' + tex('1000 + \\delta = (1000 + \\delta_0)\\,f^{\\,\\alpha - 1}') + ', with ' + tex('f') + ' the fraction of vapor left. Take a constant ' + tex('\\alpha = \\dfrac{1000 + \\delta_\\text{rain}}{1000 + \\delta_\\text{vapor}} = ' + fx(al, 4)) + '. Fill in both values in per mil (‰) to one decimal place.',
        header: ['Vapor left', tex(s6O) + ' of the vapor (‰)', tex(s6O) + ' of the rain falling then (‰)'],
        rows: fs.map(function (f, i) { return [f + '%', { v: v[i], dp: 1, tol: fair(v[i], 1) }, { v: w[i], dp: 1, tol: 0.1 }]; }),
        hints: ['Start with the vapor in each row. The rain follows from the vapor of the same moment, not from the vapor at the start.', 'The exponent is ' + fx(al - 1, 4) + '. Keep at least five figures of the power, because it is close to 1.'],
        why: fs.map(function (f, i) { return 'At ' + f + '% the vapor has ' + tex((1000 + d0).toFixed(1) + ' \\times ' + fx(f / 100, 2) + '^{' + fx(al - 1, 4) + '} - 1000 = ' + fx(v[i], 1)) + '‰ and the rain ' + tex(fx(al, 4) + ' \\times (1000 + ' + s6Par(v[i], 2) + ') - 1000 = ' + fx(w[i], 1)) + '‰.'; }).join(' ') + ' The last rain is far lighter than the first, although every drop was heavier than the vapor it came from.',
        meta: { kind: kind, py: '[x for f in (' + fs.join(', ') + ') for x in ((1000 + ' + d0 + ') * math.exp((' + al + ' - 1) * math.log(f / 100)) - 1000, (1000 + ' + d0 + ') * math.exp((' + al + ' - 1) * math.log(f / 100)) * ' + al + ' - 1000)]' } });
    }
    // three waters close to the meteoric water line and one that evaporation has moved away from it along a slope near 5
    const line = function (o) { return [o, Math.round(8 * o + 10 + r.pick([-1, 0, 1]))]; }, o0 = r.step(-12, -9, 0.1), up = r.step(3, 5, 0.1), ev = [roundTo(o0 + up, 1), Math.round(8 * o0 + 10 + 5 * up)], w = [ev, line(r.step(-24, -16, 0.1)), line(r.step(-3.2, -1.4, 0.1)), line(r.step(-9.5, -7.5, 0.1))], say = function (x) { return tex(s6O + ' = ' + fx(x[0], 1)) + '‰ and ' + tex(s6H + ' = ' + fx(x[1], 0)) + '‰'; };
    if (ev[0] > -4 || Math.abs(ev[0] - w[3][0]) < 0.5) again();
    return mc(r, { prompt: r.pick(['Four waters are collected on a journey from a coast to high mountains.', 'Four water samples come from different parts of one large river basin.']) + ' Rain and snow over most of the world lie close to the line ' + tex(s6H + ' = 8\\,' + s6O + ' + 10') + ', in per mil against VSMOW. Which water has partly evaporated since it fell?',
      right: say(w[0]), wrong: w.slice(1).map(say),
      hints: ['Cold and height make rain and snow lighter in both isotopes together. Evaporation does something else. What does the line predict for each water?', 'Evaporation raises ' + tex(s6O) + ' too much for the rise in ' + tex(s6H) + ', so the water falls below the line.'],
      why: 'For ' + tex(s6O + ' = ' + fx(ev[0], 1)) + '‰ the line gives ' + tex(s6H + ' = 8 \\times ' + s6Par(ev[0], 1) + ' + 10 = ' + fx(8 * ev[0] + 10, 1)) + '‰, but this water has ' + tex(fx(ev[1], 0)) + '‰, about ' + fx(8 * ev[0] + 10 - ev[1], 0) + '‰ below the line. The other three lie within about 1‰ of it. The heaviest water comes from warm rain and the lightest from cold snow, and neither needs evaporation.',
      meta: { kind: kind } });
  };
