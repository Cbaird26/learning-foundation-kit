  // ---------- general chemistry II (C2): colligative properties, kinetics, equilibrium ----------
  const gSF2 = ' Give your answer to two significant figures.';
  const gDP2 = ' Give your answer to two decimal places.';
  // "Type a power of ten as ..." when the answer needs one
  const gSci = function (v, n) {
    if (!/e/.test(sg(v, n))) return '';
    return Math.abs(v) >= 1 ? ' Type a large number in full or with a power of ten, for example 5.2e4.' : ' Type a power of ten as, for example, 4.2e-3.';
  };
  const gCap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  // a value with as few figures as show it exactly, two or three: 0.45, 0.0384, 1.8\times10^{-2}
  const gMin = function (x) { return Number(x.toPrecision(2)) === Number(x.toPrecision(3)) ? tsg(x, 2) : tsg(x, 3); };
  // a number read from a mantissa and a power of ten, without floating-point crumbs: gE(462, -5) is 0.00462
  const gE = function (k, e) { return Number(k + 'e' + e); };
  // Where a shortcut and the exact route give slightly different numbers, a draw is kept only when both, rounded as
  // the prompt asks, are graded right against the key.
  const gBothDp = function (keyValue, other, dp, tol) { return Math.abs(Number(fx(other, dp)) - roundTo(keyValue, dp + 2)) <= 0.95 * tol; };
  const gBothSf = function (keyValue, other, n, rel) { const k = Number(key(keyValue, n)); return Math.abs(Number(sg(other, n)) - k) <= 0.95 * rel * Math.abs(k); };

  // solutes for colligative problems: [formula, name, i] with i = 1 for molecules that stay whole and the number of ions for salts taken as fully dissociated
  const gColl = [['C6H12O6', 'glucose', 1], ['C12H22O11', 'sucrose', 1], ['CH4N2O', 'urea', 1], ['C2H6O2', 'ethylene glycol', 1], ['C3H8O3', 'glycerol', 1],
    ['NaCl', 'sodium chloride', 2], ['KCl', 'potassium chloride', 2], ['CaCl2', 'calcium chloride', 3], ['MgCl2', 'magnesium chloride', 3], ['K2SO4', 'potassium sulfate', 3]];
  // solvents with the freezing-point constants general chemistry tables give, in °C/m
  const gSolvents = [['water', 1.86], ['benzene', 5.12], ['chloroform', 4.68], ['nitrobenzene', 7.00]];
  const gDeg = function (s) { return tex(s + '\\ ^\\circ\\text{C}'); };

  // C2-01 colligative properties
  G['C2-01'] = function (r) {
    const kind = r.pick(['freezing depression', 'boiling point', 'molar mass from freezing', 'osmotic pressure', 'molar mass from osmotic pressure', 'vapor pressure']);
    if (kind === 'freezing depression' || kind === 'boiling point') {
      const c = r.pick(gColl), Mm = mm(c[0]), q = gThree(r, r.pick([1, 2])), w = r.pick([100.0, 150.0, 200.0, 250.0, 500.0, 750.0, 1000.0]);
      const molal = q[0] / Mm / (w / 1000);
      const ions = c[2] > 1 ? ' Assume the salt dissociates completely.' : ' ' + gCap(c[1]) + ' does not dissociate in water.';
      const iHint = c[2] > 1 ? 'One formula unit of ' + c[1] + ' gives ' + ['', '', 'two', 'three'][c[2]] + ' ions, so $i = ' + c[2] + '$.' : 'A molecule that stays whole in solution has $i = 1$.';
      const mLine = tex('m = \\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(w / 1000, 4) + '\\ \\text{kg}} = ' + tsg(molal, 4) + '\\ m');
      const given = gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in ' + gQ(w, 1, 'g') + ' of water.';
      if (kind === 'freezing depression') {
        const dT = c[2] * 1.86 * molal;
        if (dT < 0.3 || dT > 12) again();
        return num({ prompt: given + ' Find the freezing-point depression ' + tex('\\Delta T_f') + ', a positive number in °C. Use ' + tex('K_f = 1.86\\ ^\\circ\\text{C}/m') + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + ions + gSF3,
          answer: dT, sf: 3, unit: '°C', hints: ['Molality is moles of solute per kilogram of solvent.', iHint, '$\\Delta T_f = i K_f m$.'],
          why: mLine + ', and ' + tex('\\Delta T_f = ' + c[2] + ' \\times 1.86 \\times ' + tsg(molal, 4) + ' = ' + tsg(dT, 3)) + ' °C.',
          meta: { kind: kind, py: 'chem.freezing_point_depression(1.86, ' + q[0] + ' / ' + Mm + ' / (' + w + ' / 1000), i=' + c[2] + ')' } });
      }
      const dTb = c[2] * 0.512 * molal;
      if (dTb < 0.10 || dTb > 5) again();
      return num({ prompt: given + ' Find the boiling point of the solution at 1 atm, in °C. Pure water boils at ' + gDeg('100.00') + '. Use ' + tex('K_b = 0.512\\ ^\\circ\\text{C}/m') + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + ions + gDP2,
        answer: 100 + dTb, dp: 2, unit: '°C', hints: ['Molality is moles of solute per kilogram of solvent.', iHint, '$\\Delta T_b = i K_b m$, and the boiling point rises by that much.'],
        why: mLine + ', and ' + tex('\\Delta T_b = ' + c[2] + ' \\times 0.512 \\times ' + tsg(molal, 4) + ' = ' + tsg(dTb, 3)) + ' °C, so the solution boils at ' + tex('100.00 + ' + fx(dTb, 2) + ' = ' + fx(100 + dTb, 2)) + ' °C.',
        meta: { kind: kind, py: '100 + chem.boiling_point_elevation(0.512, ' + q[0] + ' / ' + Mm + ' / (' + w + ' / 1000), i=' + c[2] + ')' } });
    }
    if (kind === 'molar mass from freezing') {
      const sv = r.pick(gSolvents), Mt = r.int(60, 350), q = gThree(r, 1), ws = r.pick([50.0, 75.0, 100.0, 125.0, 150.0, 200.0]);
      const dT = roundTo(sv[1] * (q[0] / Mt) / (ws / 1000), 2);
      if (dT < 1 || dT > 15) again();
      const molal = dT / sv[1], Mfound = q[0] / (molal * ws / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of an unknown compound that does not dissociate is dissolved in ' + gQ(ws, 1, 'g') + ' of ' + sv[0] + '. The solution freezes ' + gDeg(fx(dT, 2)) + ' below pure ' + sv[0] +
          '. Find the molar mass of the compound in g/mol. Use ' + tex('K_f = ' + fx(sv[1], 2) + '\\ ^\\circ\\text{C}/m') + ' for ' + sv[0] + '.' + gSF3,
        answer: Mfound, sf: 3, unit: 'g/mol', hints: ['Find the molality from $\\Delta T_f = K_f m$.', 'Molality times kilograms of solvent gives moles of solute.', 'Molar mass is grams divided by moles.'],
        why: tex('m = \\dfrac{' + fx(dT, 2) + '}{' + fx(sv[1], 2) + '} = ' + tsg(molal, 4) + '\\ m') + ', so the moles of solute are ' + tex(tsg(molal, 4) + ' \\times ' + fx(ws / 1000, 4) + ' = ' + tsg(molal * ws / 1000, 4)) + ' and ' +
          tex('M = \\dfrac{' + fx(q[0], q[1]) + '}{' + tsg(molal * ws / 1000, 4) + '} = ' + tsg(Mfound, 3)) + ' g/mol.',
        meta: { kind: kind, py: sv[1] + ' * ' + q[0] + ' / (' + dT + ' * ' + ws + ' / 1000)' } });
    }
    const andRT = tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + ' and ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
    if (kind === 'osmotic pressure') {
      const c = r.pick(gColl.filter(function (x) { return x[2] === 1; })), Mm = mm(c[0]), q = gThree(r, r.pick([0, 1])), V = r.pick([100.0, 250.0, 500.0]), t = r.int(15, 40);
      const conc = q[0] / Mm / (V / 1000), P = conc * R_LATM * (t + 273.15);
      if (P < 0.05 || P > 30) again();
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Find its osmotic pressure in atm at ' + gDeg(t + '.0') + '. ' + gCap(c[1]) +
          ' does not dissociate. Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ', ' + andRT + gSF3,
        answer: P, sf: 3, unit: 'atm', hints: ['Find the molarity of the solution first.', '$\\Pi = iMRT$ with $i = 1$ and the temperature in kelvin.'],
        why: tex('M = \\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '} = ' + tsg(conc, 4) + '\\ \\text{M}') + ', and ' + tex('\\Pi = ' + tsg(conc, 4) + ' \\times 0.08206 \\times ' + fx(t + 273.15, 2) + ' = ' + tsg(P, 3)) + ' atm.',
        meta: { kind: kind, py: 'chem.osmotic_pressure(' + q[0] + ' / ' + Mm + ' / (' + V + ' / 1000), T=' + t + ' + 273.15)' } });
    }
    if (kind === 'molar mass from osmotic pressure') {
      const Mt = r.int(50, 900) * 100, q = gThree(r, 0), V = r.pick([25.0, 50.0, 100.0]), t = r.pick([20, 25, 37]);
      const P = Number(sg(q[0] / Mt / (V / 1000) * R_LATM * (t + 273.15), 3));
      if (P < 0.001 || P > 2) again();
      const n = P * (V / 1000) / (R_LATM * (t + 273.15)), Mfound = q[0] / n;
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of a protein is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Its osmotic pressure at ' + gDeg(t + '.0') + ' is ' + tex(tsg(P, 3) + '\\ \\text{atm}') +
          '. Find the molar mass of the protein in g/mol, taking ' + tex('i = 1') + '. Use ' + andRT + gSF3 + gSci(Mfound, 3),
        answer: Mfound, sf: 3, unit: 'g/mol', hints: ['Solve $\\Pi = MRT$ for the molarity, then multiply by the volume in liters to get moles.', 'Molar mass is grams divided by moles.'],
        why: tex('n = \\dfrac{\\Pi V}{RT} = \\dfrac{' + tsg(P, 3) + ' \\times ' + fx(V / 1000, 4) + '}{0.08206 \\times ' + fx(t + 273.15, 2) + '} = ' + tsg(n, 4) + '\\ \\text{mol}') + ', so ' +
          tex('M = \\dfrac{' + fx(q[0], q[1]) + '}{' + tsg(n, 4) + '} = ' + tsg(Mfound, 3)) + ' g/mol.',
        meta: { kind: kind, py: q[0] + ' * 0.08206 * (' + t + ' + 273.15) / (' + P + ' * ' + V + ' / 1000)' } });
    }
    const c = r.pick(gColl.filter(function (x) { return x[2] === 1; })), Mm = mm(c[0]), q = gThree(r, 2), w = r.pick([100.0, 150.0, 200.0, 250.0]);
    const ns = q[0] / Mm, nw = w / 18.015, X = nw / (nw + ns), P = 23.76 * X;
    if (23.76 - P < 0.10) again();
    return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in ' + gQ(w, 1, 'g') + ' of water at ' + gDeg('25') + '. Find the vapor pressure of water above the solution, in torr. Pure water has a vapor pressure of ' +
        tex('23.76\\ \\text{torr}') + ' at this temperature, and ' + c[1] + ' is nonvolatile and does not dissociate. Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' for ' + c[1] + ' and ' + tex('18.015\\ \\text{g/mol}') + ' for water.' + gDP2,
      answer: P, dp: 2, unit: 'torr', hints: ['Find the moles of water and the moles of solute.', 'The mole fraction of water is its moles over the total moles.', 'Raoult\'s law: $P = X_\\text{water}P^\\circ$.'],
      why: 'Moles of water: ' + tex(fx(w, 1) + ' / 18.015 = ' + tsg(nw, 4)) + '. Moles of ' + c[1] + ': ' + tex(fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + ' = ' + tsg(ns, 4)) + '. ' +
        tex('X_\\text{water} = \\dfrac{' + tsg(nw, 4) + '}{' + tsg(nw, 4) + ' + ' + tsg(ns, 4) + '} = ' + fx(X, 4)) + ', so ' + tex('P = ' + fx(X, 4) + ' \\times 23.76 = ' + fx(P, 2)) + ' torr.',
      meta: { kind: kind, py: '23.76 * (' + w + ' / 18.015) / (' + w + ' / 18.015 + ' + q[0] + ' / ' + Mm + ')' } });
  };

  // C2-02 chemical kinetics
  G['C2-02'] = function (r) {
    const kind = r.pick(['half-life', 'first-order amount', 'rate constant', 'order', 'activation energy', 'second-order amount']);
    const unit = r.pick(['s', 'min']), per = '\\ \\text{' + unit + '}^{-1}', unitWord = unit === 's' ? 'seconds' : 'minutes';
    if (kind === 'half-life') {
      const p = r.pick([4, 5]), k = gE(r.int(100, 999), -p), th = Math.LN2 / k;
      return num({ prompt: 'A first-order reaction has ' + tex('k = ' + fx(k, p) + per) + '. Find its half-life in ' + unitWord + '.' + gSF3,
        answer: th, sf: 3, unit: unit, hints: ['For a first-order reaction the half-life does not depend on the concentration.', '$t_{1/2} = \\ln 2 / k = 0.693/k$.'],
        why: tex('t_{1/2} = \\dfrac{0.693}{' + fx(k, p) + '} = ' + tsg(th, 3)) + ' ' + unit + '.',
        meta: { kind: kind, py: 'chem.half_life(1, ' + k + ')' } });
    }
    if (kind === 'first-order amount') {
      const p = r.pick([4, 5]), k = gE(r.int(100, 999), -p), c0 = r.step(0.200, 1.50, 0.05), t = Number(sg(r.int(30, 250) / 100 / k, 2)), c = c0 * Math.exp(-k * t);
      return num({ prompt: 'A first-order reaction has ' + tex('k = ' + fx(k, p) + per) + ' and starts at ' + tex('[\\text{A}]_0 = ' + fx(c0, 3) + '\\ \\text{M}') + '. Find ' + tex('[\\text{A}]') + ' after ' + tex(t + '\\ \\text{' + unit + '}') + '.' + gSF3,
        answer: c, sf: 3, unit: 'M', hints: ['The integrated first-order law is $[\\text{A}] = [\\text{A}]_0 e^{-kt}$.', 'Work out the exponent $kt$ first.'],
        why: tex('kt = ' + fx(k, p) + ' \\times ' + t + ' = ' + tsg(k * t, 4)) + ', so ' + tex('[\\text{A}] = ' + fx(c0, 3) + '\\,e^{-' + tsg(k * t, 4) + '} = ' + tsg(c, 3)) + ' M.',
        meta: { kind: kind, py: 'chem.first_order(' + c0 + ', ' + k + ', ' + t + ')' } });
    }
    if (kind === 'rate constant') {
      const c0 = r.step(0.400, 1.20, 0.05), ct = Number(sg(c0 * r.int(12, 80) / 100, 3)), t = r.pick([30.0, 45.0, 60.0, 90.0, 120.0, 150.0, 300.0]), k = Math.log(c0 / ct) / t;
      return num({ prompt: 'In a first-order reaction the concentration falls from ' + tex(fx(c0, 3) + '\\ \\text{M}') + ' to ' + tex(tsg(ct, 3) + '\\ \\text{M}') + ' in ' + tex(fx(t, 1) + '\\ \\text{' + unit + '}') + '. Find the rate constant in ' +
          tex('\\text{' + unit + '}^{-1}') + '.' + gSF3 + gSci(k, 3),
        answer: k, sf: 3, unit: unit + '^-1', hints: ['Use $\\ln([\\text{A}]_0/[\\text{A}]) = kt$.', 'Divide the logarithm by the time.'],
        why: tex('k = \\dfrac{\\ln(' + fx(c0, 3) + ' / ' + tsg(ct, 3) + ')}{' + fx(t, 1) + '} = \\dfrac{' + tsg(Math.log(c0 / ct), 4) + '}{' + fx(t, 1) + '} = ' + tsg(k, 3)) + ' ' + unit + '$^{-1}$.',
        meta: { kind: kind, py: 'math.log(' + c0 + ' / ' + ct + ') / ' + t } });
    }
    if (kind === 'order') {
      const n = r.pick([0, 1, 2]), f = r.pick([2, 3, 4]), c1 = r.pick([0.10, 0.15, 0.20, 0.25, 0.050]), e = r.int(2, 5);
      const rate1 = gE(r.pick([12, 15, 20, 24, 25, 30, 36, 40, 45, 50, 60, 75, 80]), -e - 1), rate2 = rate1 * Math.pow(f, n);
      const rates = n === 0 ? 'the initial rate stays at ' + tex(gMin(rate1) + '\\ \\text{M/s}') : 'the initial rate rises from ' + tex(gMin(rate1)) + ' to ' + tex(gMin(rate2) + '\\ \\text{M/s}');
      return num({ prompt: 'When ' + tex('[\\text{A}]') + ' is raised from ' + tex(gMin(c1) + '\\ \\text{M}') + ' to ' + tex(gMin(c1 * f) + '\\ \\text{M}') + ' with everything else held constant, ' + rates + '. What is the order of the reaction with respect to A?',
        answer: n, hints: ['Compare the factor by which the concentration changes with the factor by which the rate changes.', 'If the concentration rises by a factor $f$ and the rate by $f^n$, the order is $n$.'],
        why: 'The concentration rises by a factor of ' + f + (n === 0 ? ' and the rate does not change: the rate does not depend on ' + tex('[\\text{A}]') + ', so the order is 0.'
          : ' and the rate by a factor of ' + Math.pow(f, n) + ', which is ' + tex(f + '^{' + n + '}') + ', so the order is ' + n + '.'),
        meta: { kind: kind, py: 'round(math.log(' + rate2 + ' / ' + rate1 + ') / math.log(' + f + '))' } });
    }
    if (kind === 'activation energy') {
      const EaT = r.int(40, 120), T1 = r.pick([290, 298, 300, 310, 320]), T2 = T1 + r.pick([10, 15, 20, 25, 30, 40]), k1 = gE(r.int(100, 999), -r.int(4, 7));
      const k2 = Number(sg(k1 * Math.exp(-EaT * 1000 / R_J * (1 / T2 - 1 / T1)), 3)), Ea = R_J * Math.log(k2 / k1) / (1 / T1 - 1 / T2) / 1000;
      return num({ prompt: 'A rate constant is ' + tex(tsg(k1, 3) + '\\ \\text{s}^{-1}') + ' at ' + tex(T1 + '\\ \\text{K}') + ' and ' + tex(tsg(k2, 3) + '\\ \\text{s}^{-1}') + ' at ' + tex(T2 + '\\ \\text{K}') + '. Find the activation energy in kJ/mol. Use ' +
          tex('\\ln\\dfrac{k_2}{k_1} = \\dfrac{E_a}{R}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)') + ' with ' + tex('R = 8.314\\ \\text{J/(mol·K)}') + '.' + gSF3,
        answer: Ea, sf: 3, unit: 'kJ/mol', hints: ['Work out $\\ln(k_2/k_1)$ and $1/T_1 - 1/T_2$ separately.', 'Solve for $E_a$ in J/mol, then divide by 1000.'],
        why: tex('\\ln\\dfrac{k_2}{k_1} = ' + tsg(Math.log(k2 / k1), 4)) + ' and ' + tex('\\dfrac{1}{' + T1 + '} - \\dfrac{1}{' + T2 + '} = ' + tsg(1 / T1 - 1 / T2, 4) + '\\ \\text{K}^{-1}') + ', so ' +
          tex('E_a = \\dfrac{8.314 \\times ' + tsg(Math.log(k2 / k1), 4) + '}{' + tsg(1 / T1 - 1 / T2, 4) + '} = ' + tsg(Ea * 1000, 3) + '\\ \\text{J/mol} = ' + tsg(Ea, 3)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.activation_energy(' + k1 + ', ' + T1 + ', ' + k2 + ', ' + T2 + ')' } });
    }
    const k = r.step(0.010, 0.500, 0.005), c0 = r.step(0.100, 1.00, 0.05), t = r.pick([10.0, 20.0, 30.0, 60.0, 120.0]);
    if (k * t * c0 < 0.2 || k * t * c0 > 5) again();
    const c = 1 / (1 / c0 + k * t);
    return num({ prompt: 'A reaction that is second order in A has ' + tex('k = ' + fx(k, 3) + '\\ \\text{M}^{-1}\\text{s}^{-1}') + ' and ' + tex('[\\text{A}]_0 = ' + fx(c0, 3) + '\\ \\text{M}') + '. Find ' + tex('[\\text{A}]') + ' after ' + tex(fx(t, 1) + '\\ \\text{s}') + '.' + gSF3,
      answer: c, sf: 3, unit: 'M', hints: ['The integrated second-order law is $1/[\\text{A}] = 1/[\\text{A}]_0 + kt$.', 'Find $1/[\\text{A}]$ first, then take the reciprocal.'],
      why: tex('\\dfrac{1}{[\\text{A}]} = \\dfrac{1}{' + fx(c0, 3) + '} + ' + fx(k, 3) + ' \\times ' + fx(t, 1) + ' = ' + tsg(1 / c0 + k * t, 4) + '\\ \\text{M}^{-1}') + ', so ' + tex('[\\text{A}] = ' + tsg(c, 3)) + ' M.',
      meta: { kind: kind, py: 'chem.second_order(' + c0 + ', ' + k + ', ' + t + ')' } });
  };

  // gas-phase equilibria: [[coefficient, formula] ...]
  const gEquil = [
    { r: [[1, 'N2O4']], p: [[2, 'NO2']] },
    { r: [[1, 'H2'], [1, 'I2']], p: [[2, 'HI']] },
    { r: [[1, 'PCl5']], p: [[1, 'PCl3'], [1, 'Cl2']] },
    { r: [[2, 'SO2'], [1, 'O2']], p: [[2, 'SO3']] },
    { r: [[1, 'N2'], [3, 'H2']], p: [[2, 'NH3']] },
    { r: [[1, 'CO'], [1, 'H2O']], p: [[1, 'CO2'], [1, 'H2']] },
    { r: [[2, 'NO'], [1, 'O2']], p: [[2, 'NO2']] },
    { r: [[1, 'CO'], [2, 'H2']], p: [[1, 'CH3OH']] },
  ];
  const gEqSide = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + tf(x[1]) + '(g)'; }).join(' + '); };
  const gEqm = function (rx) { return tex(gEqSide(rx.r) + ' \\rightleftharpoons ' + gEqSide(rx.p)); };
  const gBr = function (f) { return '[' + tf(f) + ']'; };
  // the mass-action expression in symbols and with numbers put in
  const gKexpr = function (rx, conc, d) {
    const sym = function (xs) { return xs.map(function (x) { return gBr(x[1]) + (x[0] > 1 ? '^' + x[0] : ''); }).join(''); };
    const val = function (xs) { return xs.map(function (x) { return '(' + fx(conc[x[1]], d) + ')' + (x[0] > 1 ? '^' + x[0] : ''); }).join(''); };
    return ['\\dfrac{' + sym(rx.p) + '}{' + sym(rx.r) + '}', '\\dfrac{' + val(rx.p) + '}{' + val(rx.r) + '}'];
  };
  const gKval = function (rx, conc) {
    let K = 1;
    rx.p.forEach(function (x) { K *= Math.pow(conc[x[1]], x[0]); });
    rx.r.forEach(function (x) { K /= Math.pow(conc[x[1]], x[0]); });
    return K;
  };
  const gKpy = function (rx, conc) {
    const s = function (xs) { return xs.map(function (x) { return conc[x[1]] + ' ** ' + x[0]; }).join(' * '); };
    return '(' + s(rx.p) + ') / (' + s(rx.r) + ')';
  };
  const gList = function (xs) { return xs.join(', ').replace(/, ([^,]*)$/, ' and $1'); };

  // C2-04 chemical equilibrium
  G['C2-04'] = function (r) {
    const kind = r.pick(['Kc', 'Q and direction', 'equilibrium concentration', 'equilibrium concentration', 'Kp']);
    if (kind === 'Kc' || kind === 'Q and direction') {
      const rx = r.pick(gEquil), sp = rx.r.concat(rx.p), conc = {}, d = kind === 'Kc' ? 3 : 2;
      sp.forEach(function (x) { conc[x[1]] = kind === 'Kc' ? r.int(10, 950) / 1000 : r.int(10, 95) / 100; });
      const K = gKval(rx, conc), ex = gKexpr(rx, conc, d);
      const list = gList(sp.map(function (x) { return tex(gBr(x[1]) + ' = ' + fx(conc[x[1]], d) + '\\ \\text{M}'); }));
      if (kind === 'Kc') {
        return num({ prompt: 'For ' + gEqm(rx) + ', the equilibrium concentrations are ' + list + '. Find ' + tex('K_c') + '.' + gSF3 + gSci(K, 3),
          answer: K, sf: 3, hints: ['Products go on top and reactants on the bottom.', 'Raise each concentration to the power of its coefficient in the balanced equation.'],
          why: tex('K_c = ' + ex[0] + ' = ' + ex[1] + ' = ' + tsg(K, 3)) + '.',
          meta: { kind: kind, py: gKpy(rx, conc) } });
      }
      const Kc = Number(sg(K * r.pick([0.02, 0.1, 0.25, 4, 10, 50]), 2));
      if (Math.abs(Math.log10(K / Kc)) < 0.3) again();
      const less = K < Kc;
      const opts = ['$Q < K_c$, so the reaction runs toward the products.', '$Q > K_c$, so the reaction runs toward the reactants.', '$Q < K_c$, so the reaction runs toward the reactants.', '$Q > K_c$, so the reaction runs toward the products.'];
      const right = less ? opts[0] : opts[1];
      return mc(r, { prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(Kc, 2)) + ' at a certain temperature. A mixture holds ' + list + '. Which statement is correct?',
        right: right, wrong: opts.filter(function (o) { return o !== right; }),
        hints: ['Work out the reaction quotient $Q$ with the same expression as $K_c$, using the concentrations given.', 'If $Q$ is smaller than $K_c$ there are too few products, so the reaction makes more of them; if $Q$ is larger, it runs back.'],
        why: tex('Q = ' + ex[0] + ' = ' + ex[1] + ' = ' + tsg(K, 3)) + ', which is ' + (less ? 'less' : 'greater') + ' than ' + tex('K_c = ' + tsg(Kc, 2)) + '. The reaction runs toward the ' + (less ? 'products' : 'reactants') + ' until $Q$ equals $K_c$.',
        meta: { kind: kind, q: K, k: Kc } });
    }
    if (kind === 'equilibrium concentration') {
      const type = r.pick(['A=B+C', 'A+B=2C', 'A=2B', 'A+B=C+D']), c0 = r.step(0.20, 2.00, 0.05);
      let rx, K, x, setup, start, ask;
      if (type === 'A=B+C') {
        rx = gEquil[2]; K = gE(r.int(10, 99), r.pick([-3, -2])); x = (-K + Math.sqrt(K * K + 4 * K * c0)) / 2;
        setup = tex('\\dfrac{x^2}{' + fx(c0, 2) + ' - x} = ' + tsg(K, 2)) + ', which rearranges to ' + tex('x^2 + ' + tsg(K, 2) + 'x - ' + tsg(K * c0, 3) + ' = 0') + '. The positive root is ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' ' + tex(tf('PCl5')) + ' and no products';
        ask = r.pick([['Cl2', x, 'x'], ['PCl3', x, 'x'], ['PCl5', c0 - x, fx(c0, 2) + ' - x']]);
      } else if (type === 'A+B=2C') {
        rx = gEquil[1]; K = r.int(20, 80); x = c0 * Math.sqrt(K) / (2 + Math.sqrt(K));
        setup = tex('\\dfrac{(2x)^2}{(' + fx(c0, 2) + ' - x)^2} = ' + K) + '. Take the square root of both sides: ' + tex('\\dfrac{2x}{' + fx(c0, 2) + ' - x} = ' + tsg(Math.sqrt(K), 4)) + ', so ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' each of ' + tex(tf('H2')) + ' and ' + tex(tf('I2')) + ' and no ' + tex(tf('HI'));
        ask = r.pick([['HI', 2 * x, '2x'], ['H2', c0 - x, fx(c0, 2) + ' - x'], ['I2', c0 - x, fx(c0, 2) + ' - x']]);
      } else if (type === 'A=2B') {
        rx = gEquil[0]; K = gE(r.int(10, 99), r.pick([-4, -3, -2])); x = (-K + Math.sqrt(K * K + 16 * K * c0)) / 8;
        setup = tex('\\dfrac{(2x)^2}{' + fx(c0, 2) + ' - x} = ' + tsg(K, 2)) + ', which rearranges to ' + tex('4x^2 + ' + tsg(K, 2) + 'x - ' + tsg(K * c0, 3) + ' = 0') + '. The positive root is ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' ' + tex(tf('N2O4')) + ' and no ' + tex(tf('NO2'));
        ask = r.pick([['NO2', 2 * x, '2x'], ['N2O4', c0 - x, fx(c0, 2) + ' - x']]);
      } else {
        rx = gEquil[5]; K = gE(r.int(5, 99), -1); x = c0 * Math.sqrt(K) / (1 + Math.sqrt(K));
        setup = tex('\\dfrac{x^2}{(' + fx(c0, 2) + ' - x)^2} = ' + tsg(K, 2)) + '. Take the square root of both sides: ' + tex('\\dfrac{x}{' + fx(c0, 2) + ' - x} = ' + tsg(Math.sqrt(K), 4)) + ', so ' + tex('x = ' + tsg(x, 4)) + '.';
        start = tex(fx(c0, 2) + '\\ \\text{M}') + ' each of ' + tex(tf('CO')) + ' and ' + tex(tf('H2O')) + ' and no products';
        ask = r.pick([['CO2', x, 'x'], ['H2', x, 'x'], ['CO', c0 - x, fx(c0, 2) + ' - x']]);
      }
      const st = {}, nu = {};
      rx.r.forEach(function (s) { st[s[1]] = c0; nu[s[1]] = -s[0]; });
      rx.p.forEach(function (s) { st[s[1]] = 0; nu[s[1]] = s[0]; });
      const eqm = CH().equilibrium(K, st, nu), v = eqm[ask[0]];
      if (Math.abs(v - ask[1]) > 1e-6 * Math.abs(v) || v < 0.01 * c0) again();     // the two routes agree, and nothing is nearly used up
      const pyD = function (o) { return '{' + Object.keys(o).map(function (k2) { return "'" + k2 + "': " + o[k2]; }).join(', ') + '}'; };
      return num({ prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(K, 2)) + ' at a certain temperature. A flask starts with ' + start + '. Find the equilibrium concentration of ' + tex(tf(ask[0])) + ' in mol/L. Solve exactly: do not neglect $x$.' + gSF3,
        answer: v, sf: 3, unit: 'M', hints: ['Set up an ICE table with $x$ as the amount of the first reactant that reacts.', 'Write $K_c$ in terms of $x$ and solve for $x$.', 'The concentration asked for is ' + tex(ask[2]) + '.'],
        why: 'With $x$ the concentration of ' + tex(tf(rx.r[0][1])) + ' that reacts, ' + setup + ' The concentration of ' + tex(tf(ask[0])) + ' is ' + tex(ask[2] + ' = ' + tsg(v, 3)) + ' M.',
        meta: { kind: kind + ' ' + type, py: 'chem.equilibrium(' + K + ', ' + pyD(st) + ', ' + pyD(nu) + ")['" + ask[0] + "']" } });
    }
    const rx = r.pick(gEquil.filter(function (q) { return q.p.reduce(function (t, s) { return t + s[0]; }, 0) !== q.r.reduce(function (t, s) { return t + s[0]; }, 0); }));
    const dn = rx.p.reduce(function (t, s) { return t + s[0]; }, 0) - rx.r.reduce(function (t, s) { return t + s[0]; }, 0);
    const Kc = gE(r.int(100, 999), r.int(-6, 0)), T = r.step(300, 900, 25), Kp = Kc * Math.pow(R_LATM * T, dn);
    return num({ prompt: 'For ' + gEqm(rx) + ', ' + tex('K_c = ' + tsg(Kc, 3)) + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('K_p') + '. Use ' + tex('K_p = K_c(RT)^{\\Delta n}') + ' with ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + '.' + gSF3 + gSci(Kp, 3),
      answer: Kp, sf: 3, hints: ['$\\Delta n$ is the moles of gas on the product side minus the moles of gas on the reactant side.', 'Here $\\Delta n = ' + dn + '$.'],
      why: tex('\\Delta n = ' + dn) + ' and ' + tex('RT = 0.08206 \\times ' + T + ' = ' + tsg(R_LATM * T, 4)) + ', so ' + tex('K_p = ' + tsg(Kc, 3) + ' \\times (' + tsg(R_LATM * T, 4) + ')^{' + dn + '} = ' + tsg(Kp, 3)) + '.',
      meta: { kind: kind, py: Kc + ' * (0.08206 * ' + T + ') ** ' + dn } });
  };
