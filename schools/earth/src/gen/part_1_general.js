  // ---------- high-school chemistry (H8) and general chemistry I (C1): the calculation lessons ----------
  // atomic masses as the prompts print them
  const gAW = { H: '1.008', C: '12.011', N: '14.007', O: '15.999', Na: '22.990', Mg: '24.305', Al: '26.982', Si: '28.085', P: '30.974', S: '32.06', Cl: '35.45',
    K: '39.098', Ca: '40.078', Ti: '47.867', Fe: '55.845', Cu: '63.546', Zn: '65.38', Ag: '107.87' };
  const gMolecular = ['H2O', 'CO2', 'C6H12O6', 'NH3', 'CH4', 'C2H6O', 'C12H22O11', 'SO2', 'C3H8', 'CH4N2O', 'C2H4O2'];
  const gQ = function (v, d, unit) { return tex(fx(v, d) + '\\ \\text{' + unit + '}'); };
  // a three-figure quantity: gThree(r, 1) is 1.00 to 9.99, gThree(r, 2) is 10.0 to 99.9; returns [value, decimals]
  const gThree = function (r, mag) { const k = r.int(100, 999); return [roundTo(k * Math.pow(10, mag - 3), 3 - mag), Math.max(0, 3 - mag)]; };
  const gSF3 = ' Give your answer to three significant figures.';
  const gName = function (c) { return c[1] + ' (' + tex(tf(c[0])) + ')'; };

  // H8-06 the mole
  G['H8-06'] = function (r) {
    const kind = r.pick(['g->mol', 'mol->g', 'particles', 'molar mass']);
    if (kind === 'molar mass') {
      const c = r.pick(gCompounds.filter(function (x) { return Object.keys(CH().parseFormula(x[0])).every(function (e) { return gAW[e]; }); }));
      const cnt = CH().parseFormula(c[0]), els = Object.keys(cnt);
      const total = els.reduce(function (t, e) { return t + cnt[e] * Number(gAW[e]); }, 0);
      return num({ prompt: 'Calculate the molar mass of ' + gName(c) + ', in g/mol, using ' + els.map(function (e) { return tex('\\text{' + e + '} = ' + gAW[e]); }).join(', ') + '. Give your answer to two decimal places.',
        answer: total, dp: 2, tol: 0.01, unit: 'g/mol',
        hints: ['Count the atoms of each element in one formula unit.', 'Multiply each atomic mass by the number of its atoms, then add.'],
        why: tex(els.map(function (e) { return (cnt[e] > 1 ? cnt[e] + '(' + gAW[e] + ')' : gAW[e]); }).join(' + ') + ' = ' + fx(total, 2)) + ' g/mol.',
        meta: { kind: kind, py: els.map(function (e) { return cnt[e] + '*' + gAW[e]; }).join(' + ') } });
    }
    const c = r.pick(kind === 'particles' ? gCompounds.filter(function (x) { return gMolecular.indexOf(x[0]) >= 0; }) : gCompounds), Mm = mm(c[0]);
    if (kind === 'g->mol') {
      const q = gThree(r, r.pick([1, 2, 3])), n = q[0] / Mm;
      return num({ prompt: 'How many moles are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Moles are grams divided by the molar mass.'],
        why: tex('n = \\dfrac{' + fx(q[0], q[1]) + '\\ \\text{g}}{' + fx(Mm, 3) + '\\ \\text{g/mol}} = ' + tsg(n, 3)) + ' mol.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm } });
    }
    if (kind === 'mol->g') {
      const q = gThree(r, r.pick([0, 1])), g = q[0] * Mm;
      return num({ prompt: 'What is the mass of ' + gQ(q[0], q[1], 'mol') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Grams are moles times the molar mass.'],
        why: tex('m = ' + fx(q[0], q[1]) + '\\ \\text{mol} \\times ' + fx(Mm, 3) + '\\ \\text{g/mol} = ' + tsg(g, 3)) + ' g.',
        meta: { kind: kind, py: q[0] + ' * ' + Mm } });
    }
    const q = gThree(r, r.pick([1, 2])), N = q[0] / Mm * N_AVO;
    return num({ prompt: 'How many molecules are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and ' +
        tex('N_A = 6.022\\times10^{23}\\ \\text{mol}^{-1}') + '.' + gSF3 + ' Type a power of ten as, for example, 1.25e23.',
      answer: N, sf: 3, unit: 'molecules', hints: ['First find the moles: grams divided by the molar mass.', 'Then multiply the moles by the Avogadro constant.'],
      why: tex('n = ' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + ' = ' + tsg(q[0] / Mm, 4) + '\\ \\text{mol}') + ', and ' + tex(tsg(q[0] / Mm, 4) + ' \\times 6.022\\times10^{23} = ' + tsg(N, 3)) + ' molecules.',
      meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * 6.022e23' } });
  };

  // one species of a reaction as text, and the mole ratio between two of them
  const gPickPair = function (r, rx) {
    const a = r.pick(rx.r), others = rx.r.concat(rx.p).filter(function (x) { return x !== a; });
    return [a, r.pick(others)];
  };

  // H8-08 stoichiometry (one reactant given, the others in excess)
  G['H8-08'] = function (r) {
    const kind = r.pick(['mol-mol', 'mass-mass', 'mass needed']);
    const rx = r.pick(gReactions.concat(gDecomp));
    if (kind === 'mol-mol') {
      const pr = gPickPair(r, rx), a = pr[0], b = pr[1], q = gThree(r, r.pick([0, 1])), n = q[0] * b[0] / a[0];
      const isProduct = rx.p.indexOf(b) >= 0;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', how many moles of ' + b[2] + ' ' + (isProduct ? 'form when' : 'react with') + ' ' + gQ(q[0], q[1], 'mol') + ' of ' + a[2] +
          (isProduct ? ' reacts completely?' : '?') + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Read the mole ratio from the coefficients of the balanced equation.', 'The ratio of ' + b[2] + ' to ' + a[2] + ' is ' + b[0] + ' to ' + a[0] + '.'],
        why: tex(fx(q[0], q[1]) + '\\ \\text{mol} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} = ' + tsg(n, 3)) + ' mol of ' + b[2] + '.',
        meta: { kind: kind, py: q[0] + ' * ' + b[0] + ' / ' + a[0] } });
    }
    const a = r.pick(rx.r), b = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]);
    const q = gThree(r, r.pick([1, 2]));
    if (kind === 'mass-mass') {
      const g = q[0] / Ma * b[0] / a[0] * Mb;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', what mass of ' + b[2] + ' forms from ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] +
          (rx.r.length > 1 ? ', with the other reactant in excess' : '') + '? Use ' + gMasses([a, b]) + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Grams of ' + a[2] + ' to moles, then the mole ratio, then moles of ' + b[2] + ' to grams.', 'The mole ratio of ' + b[2] + ' to ' + a[2] + ' is ' + b[0] + ' to ' + a[0] + '.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} \\times ' + fx(Mb, 3) + ' = ' + tsg(g, 3)) + ' g of ' + b[2] + '.',
        meta: { kind: kind, py: q[0] + ' / ' + Ma + ' * ' + b[0] + ' / ' + a[0] + ' * ' + Mb } });
    }
    const g = q[0] / Mb * a[0] / b[0] * Ma;
    return num({ prompt: 'For the reaction ' + gEq(rx) + ', what mass of ' + a[2] + ' is needed to make ' + gQ(q[0], q[1], 'g') + ' of ' + b[2] + '? Use ' + gMasses([a, b]) + '.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Work backward: grams of ' + b[2] + ' to moles, the mole ratio, then moles of ' + a[2] + ' to grams.', 'The mole ratio of ' + a[2] + ' to ' + b[2] + ' is ' + a[0] + ' to ' + b[0] + '.'],
      why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mb, 3) + '} \\times \\dfrac{' + a[0] + '}{' + b[0] + '} \\times ' + fx(Ma, 3) + ' = ' + tsg(g, 3)) + ' g of ' + a[2] + '.',
      meta: { kind: kind, py: q[0] + ' / ' + Mb + ' * ' + a[0] + ' / ' + b[0] + ' * ' + Ma } });
  };

  const gKelvin = ' Convert with ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
  const gGases = [['CO2', 'carbon dioxide'], ['N2', 'nitrogen'], ['O2', 'oxygen'], ['CH4', 'methane'], ['Ar', 'argon'], ['He', 'helium'], ['Ne', 'neon'], ['NH3', 'ammonia']];

  // H8-09 gases
  G['H8-09'] = function (r) {
    const kind = r.pick(['boyle', 'charles', 'ideal', 'combined']);
    if (kind === 'boyle') {
      const P1 = r.step(0.50, 3.00, 0.05), V1 = r.step(1.00, 9.50, 0.25), P2 = r.step(0.40, 4.00, 0.05);
      if (Math.abs(P1 - P2) < 0.2) again();
      const V2 = P1 * V1 / P2;
      return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + gQ(P1, 2, 'atm') + '. The temperature stays constant while the pressure changes to ' + gQ(P2, 2, 'atm') + '. What is the new volume?' + gSF3,
        answer: V2, sf: 3, unit: 'L', hints: ['At constant temperature, pressure times volume stays the same.'],
        why: tex('V_2 = \\dfrac{P_1V_1}{P_2} = \\dfrac{' + fx(P1, 2) + ' \\times ' + fx(V1, 2) + '}{' + fx(P2, 2) + '} = ' + tsg(V2, 3)) + ' L.',
        meta: { kind: kind, py: P1 + ' * ' + V1 + ' / ' + P2 } });
    }
    if (kind === 'charles') {
      const V1 = r.step(1.00, 9.50, 0.25), t1 = r.int(5, 40), t2 = r.int(60, 250), V2 = V1 * (t2 + 273.15) / (t1 + 273.15);
      return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + tex(t1 + '.0\\ ^\\circ\\text{C}') + '. It is heated at constant pressure to ' + tex(t2 + '.0\\ ^\\circ\\text{C}') + '. What is its new volume?' + gKelvin + gSF3,
        answer: V2, sf: 3, unit: 'L', hints: ['At constant pressure, volume is proportional to the temperature in kelvin, not in degrees Celsius.', 'Convert both temperatures to kelvin first.'],
        why: tex('V_2 = V_1\\dfrac{T_2}{T_1} = ' + fx(V1, 2) + ' \\times \\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '} = ' + tsg(V2, 3)) + ' L.',
        meta: { kind: kind, py: V1 + ' * (' + t2 + ' + 273.15) / (' + t1 + ' + 273.15)' } });
    }
    if (kind === 'ideal') {
      const P = r.step(0.80, 2.50, 0.05), V = r.step(1.00, 25.0, 0.5), t = r.int(0, 80), n = P * V / (R_LATM * (t + 273.15));
      return num({ prompt: 'How many moles of gas are in ' + gQ(V, 1, 'L') + ' at ' + gQ(P, 2, 'atm') + ' and ' + tex(t + '.0\\ ^\\circ\\text{C}') + '? Use ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + '.' + gKelvin + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Use the ideal gas law, solved for the amount: $n = PV/(RT)$.', 'The temperature must be in kelvin.'],
        why: tex('n = \\dfrac{PV}{RT} = \\dfrac{' + fx(P, 2) + ' \\times ' + fx(V, 1) + '}{0.08206 \\times ' + fx(t + 273.15, 2) + '} = ' + tsg(n, 3)) + ' mol.',
        meta: { kind: kind, py: 'chem.ideal_gas(P=' + P + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    const P1 = r.step(0.80, 2.00, 0.05), V1 = r.step(1.00, 9.00, 0.25), t1 = r.int(10, 35), V2 = r.step(1.00, 12.0, 0.25), t2 = r.int(50, 200);
    if (Math.abs(V1 - V2) < 0.5) again();
    const P2 = P1 * V1 * (t2 + 273.15) / ((t1 + 273.15) * V2);
    return num({ prompt: 'A gas occupies ' + gQ(V1, 2, 'L') + ' at ' + gQ(P1, 2, 'atm') + ' and ' + tex(t1 + '.0\\ ^\\circ\\text{C}') + '. What is its pressure after it is brought to ' + gQ(V2, 2, 'L') + ' and ' +
        tex(t2 + '.0\\ ^\\circ\\text{C}') + '?' + gKelvin + gSF3,
      answer: P2, sf: 3, unit: 'atm', hints: ['For a fixed amount of gas, $PV/T$ stays the same.', 'Use kelvin for both temperatures.'],
      why: tex('P_2 = P_1\\dfrac{V_1}{V_2}\\dfrac{T_2}{T_1} = ' + fx(P1, 2) + ' \\times \\dfrac{' + fx(V1, 2) + '}{' + fx(V2, 2) + '} \\times \\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '} = ' + tsg(P2, 3)) + ' atm.',
      meta: { kind: kind, py: P1 + ' * ' + V1 + ' / ' + V2 + ' * (' + t2 + ' + 273.15) / (' + t1 + ' + 273.15)' } });
  };

  // H8-10 solutions and concentration
  G['H8-10'] = function (r) {
    const kind = r.pick(['molarity', 'dilution', 'stock volume', 'mass']);
    if (kind === 'dilution' || kind === 'stock volume') {
      const c1 = r.pick([1.00, 2.00, 3.00, 6.00, 12.0, 0.500]), V2 = r.pick([100.0, 250.0, 500.0, 1000.0]);
      if (kind === 'dilution') {
        const V1 = r.step(5.0, 50.0, 2.5), c2 = c1 * V1 / V2;
        return num({ prompt: gQ(V1, 1, 'mL') + ' of a ' + gQ(c1, 2, 'M') + ' solution is diluted with water to a total volume of ' + gQ(V2, 1, 'mL') + '. What is the new concentration, in mol/L?' + gSF3,
          answer: c2, sf: 3, unit: 'M', hints: ['Dilution does not change the moles of solute: $M_1V_1 = M_2V_2$.'],
          why: tex('M_2 = \\dfrac{M_1V_1}{V_2} = \\dfrac{' + fx(c1, 2) + ' \\times ' + fx(V1, 1) + '}{' + fx(V2, 1) + '} = ' + tsg(c2, 3)) + ' M.',
          meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', v1=' + V1 + ', v2=' + V2 + ')' } });
      }
      const c2 = r.pick([0.100, 0.250, 0.0500, 0.150, 0.200]);
      if (c2 >= c1) again();
      const V1 = c2 * V2 / c1;
      return num({ prompt: 'What volume of a ' + gQ(c1, 2, 'M') + ' stock solution is needed to prepare ' + gQ(V2, 1, 'mL') + ' of a ' + gQ(c2, 3, 'M') + ' solution?' + gSF3,
        answer: V1, sf: 3, unit: 'mL', hints: ['The moles of solute in the stock you take equal the moles in the final solution: $M_1V_1 = M_2V_2$.'],
        why: tex('V_1 = \\dfrac{M_2V_2}{M_1} = \\dfrac{' + fx(c2, 3) + ' \\times ' + fx(V2, 1) + '}{' + fx(c1, 2) + '} = ' + tsg(V1, 3)) + ' mL.',
        meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', c2=' + c2 + ', v2=' + V2 + ')' } });
    }
    const c = r.pick(gSolutes), Mm = mm(c[0]), V = r.pick([100.0, 250.0, 500.0, 750.0, 1000.0]);
    if (kind === 'molarity') {
      const q = gThree(r, r.pick([1, 2])), M1 = q[0] / Mm / (V / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + gName(c) + ' is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. What is its concentration in mol/L? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: M1, sf: 3, unit: 'M', hints: ['Molarity is moles of solute per liter of solution.', 'Convert grams to moles and milliliters to liters.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '\\ \\text{L}} = ' + tsg(M1, 3)) + ' M.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' / (' + V + ' / 1000)' } });
    }
    const conc = r.pick([0.100, 0.250, 0.500, 0.150, 0.0500, 1.00]), g = conc * V / 1000 * Mm;
    return num({ prompt: 'What mass of ' + gName(c) + ' is needed to make ' + gQ(V, 1, 'mL') + ' of a ' + gQ(conc, 3, 'M') + ' solution? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Moles needed are the molarity times the volume in liters.', 'Then convert moles to grams with the molar mass.'],
      why: tex(fx(conc, 3) + ' \\times ' + fx(V / 1000, 4) + ' \\times ' + fx(Mm, 3) + ' = ' + tsg(g, 3)) + ' g.',
      meta: { kind: kind, py: conc + ' * ' + V + ' / 1000 * ' + Mm } });
  };

  const gPow = [[1.0, 1], [2.5, 1], [5.0, 1], [1.0, 2], [2.0, 2], [3.2, 2], [4.0, 2], [6.3, 2], [7.5, 2], [1.0, 3], [1.6, 3], [2.5, 3], [5.0, 3], [8.0, 3], [1.0, 4], [3.0, 4], [4.5, 4]];
  const gConc = function (p) { return tex(fx(p[0], 1) + '\\times10^{-' + p[1] + '}\\ \\text{M}'); };

  // H8-11 acids and bases: strong acids and strong bases
  G['H8-11'] = function (r) {
    const kind = r.pick(['pH strong acid', 'pH strong base', 'H from pH', 'OH from pH']);
    if (kind === 'pH strong acid') {
      const p = r.pick(gPow), acid = r.pick([['HCl', 'hydrochloric acid'], ['HNO3', 'nitric acid'], ['HBr', 'hydrobromic acid']]), c = p[0] * Math.pow(10, -p[1]), pH = -Math.log10(c);
      return num({ prompt: 'Find the pH of ' + gConc(p) + ' ' + acid[1] + ' (' + tex(tf(acid[0])) + '), a strong acid. Give your answer to two decimal places.',
        answer: pH, dp: 2, hints: ['A strong acid ionizes completely, so the hydronium ion concentration equals the acid concentration.', '$\\text{pH} = -\\log[\\text{H}_3\\text{O}^+]$.'],
        why: tex('\\text{pH} = -\\log(' + fx(p[0], 1) + '\\times10^{-' + p[1] + '}) = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.pH_strong(c_acid=' + c + ')' } });
    }
    if (kind === 'pH strong base') {
      const p = r.pick(gPow), base = r.pick([['NaOH', 'sodium hydroxide'], ['KOH', 'potassium hydroxide']]), c = p[0] * Math.pow(10, -p[1]), pH = 14 + Math.log10(c);
      return num({ prompt: 'Find the pH of ' + gConc(p) + ' ' + base[1] + ' (' + tex(tf(base[0])) + '), a strong base, at ' + tex('25\\ ^\\circ\\text{C}') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Give your answer to two decimal places.',
        answer: pH, dp: 2, hints: ['A strong base ionizes completely, so the hydroxide ion concentration equals the base concentration.', 'Find the pOH first, then subtract it from 14.00.'],
        why: tex('\\text{pOH} = -\\log(' + fx(p[0], 1) + '\\times10^{-' + p[1] + '}) = ' + fx(-Math.log10(c), 2)) + ', so ' + tex('\\text{pH} = 14.00 - ' + fx(-Math.log10(c), 2) + ' = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.pH_strong(c_base=' + c + ')' } });
    }
    const pH = r.int(120, 1280) / 100;
    if (kind === 'H from pH') {
      const h = Math.pow(10, -pH);
      return num({ prompt: 'A solution has pH ' + fx(pH, 2) + '. Find its hydronium ion concentration in mol/L, to two significant figures. Type a power of ten as, for example, 3.2e-5.',
        answer: h, sf: 2, unit: 'M', hints: ['Undo the logarithm: $[\\text{H}_3\\text{O}^+] = 10^{-\\text{pH}}$.'],
        why: tex('[\\text{H}_3\\text{O}^+] = 10^{-' + fx(pH, 2) + '} = ' + tsg(h, 2)) + ' M. Two decimal places in a pH give two significant figures in the concentration.',
        meta: { kind: kind, py: '10 ** -' + pH } });
    }
    const oh = Math.pow(10, pH - 14);
    return num({ prompt: 'A solution has pH ' + fx(pH, 2) + ' at ' + tex('25\\ ^\\circ\\text{C}') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Find its hydroxide ion concentration in mol/L, to two significant figures. Type a power of ten as, for example, 3.2e-5.',
      answer: oh, sf: 2, unit: 'M', hints: ['Find the pOH first: $\\text{pOH} = 14.00 - \\text{pH}$.', 'Then $[\\text{OH}^-] = 10^{-\\text{pOH}}$.'],
      why: tex('\\text{pOH} = 14.00 - ' + fx(pH, 2) + ' = ' + fx(14 - pH, 2)) + ', so ' + tex('[\\text{OH}^-] = 10^{-' + fx(14 - pH, 2) + '} = ' + tsg(oh, 2)) + ' M.',
      meta: { kind: kind, py: '10 ** (' + pH + ' - 14)' } });
  };

  const gIsoEls = [['Li', 'lithium'], ['B', 'boron'], ['Mg', 'magnesium'], ['Si', 'silicon'], ['Cl', 'chlorine'], ['Cu', 'copper'], ['Br', 'bromine']];
  const gMetals = [['Cu', 'copper'], ['Fe', 'iron'], ['Al', 'aluminum'], ['Ag', 'silver'], ['Zn', 'zinc'], ['Mg', 'magnesium'], ['Ti', 'titanium']];

  // C1-01 atoms, isotopes and the mole
  G['C1-01'] = function (r) {
    const kind = r.pick(['average real', 'average invented', 'atoms', 'element moles', 'mass percent']);
    if (kind === 'average real' || kind === 'average invented') {
      let iso, what;
      if (kind === 'average real') {
        const el = r.pick(gIsoEls);
        iso = CH().isotopes(el[0]).filter(function (x) { return x[2] > 0.0005; }).map(function (x) { return [x[0], roundTo(x[1], 4), roundTo(100 * x[2], 2)]; });
        what = 'Natural ' + el[1] + ' has ' + (iso.length === 2 ? 'two' : 'three') + ' stable isotopes';
      } else {
        const A = r.int(60, 190), a1 = r.int(20, 80) + r.int(0, 99) / 100, d = r.pick([2, 2, 3]);
        iso = [[A, roundTo(A - r.int(40, 90) / 1000, 4), a1], [A + d, roundTo(A + d - r.int(40, 90) / 1000, 4), roundTo(100 - a1, 2)]];
        what = 'A hypothetical element has two isotopes';
      }
      if (Math.abs(iso.reduce(function (t, x) { return t + x[2]; }, 0) - 100) > 0.005) again();
      const avg = iso.reduce(function (t, x) { return t + x[1] * x[2] / 100; }, 0);
      return num({ prompt: what + ': ' + iso.map(function (x) { return 'mass ' + fx(x[1], 4) + ' u, abundance ' + fx(x[2], 2) + '%'; }).join('; ') + '. Find the average atomic mass in u, to two decimal places.',
        answer: avg, dp: 2, tol: 0.006, unit: 'u', hints: ['The average is weighted: each isotope counts in proportion to its abundance.', 'Multiply each mass by its abundance as a fraction, then add.'],
        why: tex(iso.map(function (x) { return '(' + fx(x[1], 4) + ')(' + fx(x[2] / 100, 4) + ')'; }).join(' + ') + ' = ' + fx(avg, 2)) + ' u.',
        meta: { kind: kind, py: iso.map(function (x) { return x[1] + ' * ' + x[2] + ' / 100'; }).join(' + ') } });
    }
    if (kind === 'atoms') {
      const el = r.pick(gMetals), q = gThree(r, r.pick([0, 1, 2])), N = q[0] / Number(gAW[el[0]]) * N_AVO;
      return num({ prompt: 'How many atoms are in ' + gQ(q[0], q[1], 'g') + ' of ' + el[1] + '? Use an atomic mass of ' + gAW[el[0]] + ' g/mol and ' + tex('N_A = 6.022\\times10^{23}\\ \\text{mol}^{-1}') + '.' + gSF3 + ' Type a power of ten as, for example, 1.25e23.',
        answer: N, sf: 3, unit: 'atoms', hints: ['Grams to moles with the atomic mass, then moles to atoms with the Avogadro constant.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + gAW[el[0]] + '} \\times 6.022\\times10^{23} = ' + tsg(N, 3)) + ' atoms.',
        meta: { kind: kind, py: q[0] + ' / ' + gAW[el[0]] + ' * 6.022e23' } });
    }
    const c = r.pick(gCompounds.filter(function (x) { return Object.keys(CH().parseFormula(x[0])).every(function (e) { return gAW[e]; }) && Object.keys(CH().parseFormula(x[0])).length > 1; }));
    const cnt = CH().parseFormula(c[0]), el = r.pick(Object.keys(cnt)), Mm = mm(c[0]);
    const elName = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Mg: 'magnesium', Al: 'aluminum', Si: 'silicon', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', K: 'potassium', Ca: 'calcium', Fe: 'iron', Cu: 'copper', Ag: 'silver' }[el];
    if (kind === 'element moles') {
      const q = gThree(r, r.pick([1, 2])), n = q[0] / Mm * cnt[el];
      return num({ prompt: 'How many moles of ' + elName + ' atoms are in ' + gQ(q[0], q[1], 'g') + ' of ' + gName(c) + '? Use ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: n, sf: 3, unit: 'mol', hints: ['Find the moles of the compound first.', 'Each formula unit holds ' + cnt[el] + ' ' + elName + ' atom' + (cnt[el] > 1 ? 's' : '') + '.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mm, 3) + '} \\times ' + cnt[el] + ' = ' + tsg(n, 3)) + ' mol of ' + elName + ' atoms.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * ' + cnt[el] } });
    }
    const pctv = 100 * cnt[el] * Number(gAW[el]) / Mm;
    return num({ prompt: 'Find the percent by mass of ' + elName + ' in ' + gName(c) + '. Use an atomic mass of ' + gAW[el] + ' g/mol for ' + elName + ' and ' + tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' for the compound.' + gSF3,
      answer: pctv, sf: 3, unit: '%', hints: ['Mass percent is the mass of the element in one mole of the compound, divided by the molar mass, times 100.', 'One formula unit holds ' + cnt[el] + ' ' + elName + ' atom' + (cnt[el] > 1 ? 's' : '') + '.'],
      why: tex('\\dfrac{' + cnt[el] + ' \\times ' + gAW[el] + '}{' + fx(Mm, 3) + '} \\times 100 = ' + tsg(pctv, 3) + '\\%') + '.',
      meta: { kind: kind, py: '100 * ' + cnt[el] + ' * ' + gAW[el] + ' / ' + Mm } });
  };

  // C1-02 stoichiometry and limiting reagents
  G['C1-02'] = function (r) {
    const kind = r.pick(['limiting', 'percent yield', 'excess left']);
    if (kind === 'percent yield') {
      const rx = r.pick(gReactions.concat(gDecomp)), a = r.pick(rx.r), b = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]);
      const q = gThree(r, r.pick([1, 2])), theo = q[0] / Ma * b[0] / a[0] * Mb, actual = Number(sg(theo * r.int(55, 95) / 100, 3)), y = 100 * actual / theo;
      return num({ prompt: 'In the reaction ' + gEq(rx) + ', ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] + (rx.r.length > 1 ? ' reacts with the other reactant in excess' : ' reacts') + ' and ' + tex(sg(actual, 3) + '\\ \\text{g}') +
          ' of ' + b[2] + ' is collected. Find the percent yield. Use ' + gMasses([a, b]) + '.' + gSF3,
        answer: y, sf: 3, unit: '%', hints: ['Find the theoretical yield of ' + b[2] + ' from the mass of ' + a[2] + '.', 'Percent yield is the actual yield divided by the theoretical yield, times 100.'],
        why: 'Theoretical yield: ' + tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times \\dfrac{' + b[0] + '}{' + a[0] + '} \\times ' + fx(Mb, 3) + ' = ' + tsg(theo, 4) + '\\ \\text{g}') + '. Percent yield: ' +
          tex('\\dfrac{' + sg(actual, 3) + '}{' + tsg(theo, 4) + '} \\times 100 = ' + tsg(y, 3) + '\\%') + '.',
        meta: { kind: kind, py: '100 * ' + actual + ' / (' + q[0] + ' / ' + Ma + ' * ' + b[0] + ' / ' + a[0] + ' * ' + Mb + ')' } });
    }
    const rx = r.pick(gReactions), a = rx.r[0], b = rx.r[1], p = r.pick(rx.p), Ma = mm(a[1]), Mb = mm(b[1]), Mp = mm(p[1]);
    const qa = gThree(r, r.pick([1, 2])), xa = qa[0] / Ma / a[0];
    // the second reactant between 0.45 and 2.2 times the stoichiometric amount, and never within 8% of it
    const f = r.pick([0.45, 0.6, 0.75, 0.88, 1.15, 1.3, 1.6, 2.2]), mb = Number(sg(xa * f * b[0] * Mb, 3)), xb = mb / Mb / b[0];
    if (Math.abs(xa / xb - 1) < 0.06) again();
    const lim = xa < xb ? a : b, ex = xa < xb ? b : a, x = Math.min(xa, xb);
    const given = gQ(qa[0], qa[1], 'g') + ' of ' + a[2] + ' and ' + tex(sg(mb, 3) + '\\ \\text{g}') + ' of ' + b[2];
    if (kind === 'limiting') {
      const g = x * p[0] * Mp;
      return num({ prompt: 'For the reaction ' + gEq(rx) + ', ' + given + ' are mixed and react until one runs out. What mass of ' + p[2] + ' can form? Use ' + gMasses([a, b, p]) + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Convert each reactant to moles and divide by its coefficient: the smaller result marks the limiting reactant.', 'Use the limiting reactant alone to find the mass of ' + p[2] + '.'],
        why: 'Moles divided by coefficient: ' + a[2] + ' ' + tex(tsg(xa, 4)) + ', ' + b[2] + ' ' + tex(tsg(xb, 4)) + ', so ' + lim[2] + ' is limiting. Then ' + tex(tsg(x, 4) + ' \\times ' + p[0] + ' \\times ' + fx(Mp, 3) + ' = ' + tsg(g, 3)) + ' g of ' + p[2] + '.',
        meta: { kind: kind, py: 'min(' + qa[0] + ' / ' + Ma + ' / ' + a[0] + ', ' + mb + ' / ' + Mb + ' / ' + b[0] + ') * ' + p[0] + ' * ' + Mp } });
    }
    const start = ex === a ? qa[0] : mb, Mex = ex === a ? Ma : Mb, left = start - x * ex[0] * Mex;
    if (left < 0.15 * start) again();
    return num({ prompt: 'For the reaction ' + gEq(rx) + ', ' + given + ' are mixed and react until one runs out. What mass of the reactant in excess is left over? Use ' + gMasses([a, b]) + '.' + gSF3,
      answer: left, sf: 3, unit: 'g', hints: ['Find the limiting reactant first: moles divided by coefficient, the smaller one.', 'Work out how much of the other reactant the limiting one uses up, and subtract that from what you started with.'],
      why: 'Moles divided by coefficient: ' + a[2] + ' ' + tex(tsg(xa, 4)) + ', ' + b[2] + ' ' + tex(tsg(xb, 4)) + ', so ' + lim[2] + ' is limiting and ' + ex[2] + ' is in excess. It uses ' +
        tex(tsg(x, 4) + ' \\times ' + ex[0] + ' \\times ' + fx(Mex, 3) + ' = ' + tsg(x * ex[0] * Mex, 4) + '\\ \\text{g}') + ' of ' + ex[2] + ', leaving ' + tex(sg(start, 3) + ' - ' + tsg(x * ex[0] * Mex, 4) + ' = ' + tsg(left, 3)) + ' g.',
      meta: { kind: kind, py: '(lambda xa, xb: ' + (ex === a ? qa[0] + ' - min(xa, xb) * ' + a[0] + ' * ' + Ma : mb + ' - min(xa, xb) * ' + b[0] + ' * ' + Mb) + ')(' + qa[0] + ' / ' + Ma + ' / ' + a[0] + ', ' + mb + ' / ' + Mb + ' / ' + b[0] + ')' } });
  };

  const gAcidBase = [['HCl', 'hydrochloric acid', 1], ['HNO3', 'nitric acid', 1], ['H2SO4', 'sulfuric acid', 2]];
  // precipitations: [limiting solute, its name, moles of precipitate per mole of it, precipitate, its name, the other solution]
  const gPrecip = [['AgNO3', 'silver nitrate', 1, 'AgCl', 'silver chloride', 'sodium chloride'], ['BaCl2', 'barium chloride', 1, 'BaSO4', 'barium sulfate', 'sodium sulfate'],
    ['Pb(NO3)2', 'lead(II) nitrate', 1, 'PbI2', 'lead(II) iodide', 'potassium iodide'], ['CaCl2', 'calcium chloride', 1, 'CaCO3', 'calcium carbonate', 'sodium carbonate'],
    ['AgNO3', 'silver nitrate', 0.5, 'Ag2CrO4', 'silver chromate', 'potassium chromate']];
  // salts and the ion a problem asks about: [formula, name, ion, ions per formula unit]
  const gIons = [['CaCl2', 'calcium chloride', 'Cl^-', 2], ['Na2SO4', 'sodium sulfate', 'Na^+', 2], ['K3PO4', 'potassium phosphate', 'K^+', 3], ['Al(NO3)3', 'aluminum nitrate', 'NO3^-', 3],
    ['MgCl2', 'magnesium chloride', 'Cl^-', 2], ['Na2CO3', 'sodium carbonate', 'Na^+', 2], ['Fe2(SO4)3', 'iron(III) sulfate', 'SO4^2-', 3]];

  // C1-03 reactions in aqueous solution
  G['C1-03'] = function (r) {
    const kind = r.pick(['titration volume', 'precipitate', 'ion concentration', 'water to add']);
    if (kind === 'titration volume') {
      const ac = r.pick(gAcidBase), base = r.pick([['NaOH', 'sodium hydroxide'], ['KOH', 'potassium hydroxide']]);
      const ca = r.pick([0.100, 0.125, 0.150, 0.200, 0.250, 0.0500]), Va = r.pick([10.00, 20.00, 25.00, 50.00]), cb = r.pick([0.100, 0.125, 0.150, 0.200, 0.250]);
      const Vb = ac[2] * ca * Va / cb;
      return num({ prompt: 'What volume of ' + gQ(cb, 3, 'M') + ' ' + base[1] + ' (' + tex(tf(base[0])) + ') neutralizes ' + gQ(Va, 2, 'mL') + ' of ' + gQ(ca, 3, 'M') + ' ' + ac[1] + ' (' + tex(tf(ac[0])) + ') completely?' + gSF3,
        answer: Vb, sf: 3, unit: 'mL', hints: ['Find the moles of acid, then the moles of hydroxide needed.', 'One mole of ' + ac[1] + ' needs ' + ac[2] + ' mole' + (ac[2] > 1 ? 's' : '') + ' of hydroxide.'],
        why: tex('V = \\dfrac{' + ac[2] + ' \\times ' + fx(ca, 3) + ' \\times ' + fx(Va, 2) + '}{' + fx(cb, 3) + '} = ' + tsg(Vb, 3)) + ' mL.',
        meta: { kind: kind, py: 'chem.equivalence_volume(' + ca + ', ' + Va + ', ' + cb + ', protons=' + ac[2] + ')' } });
    }
    if (kind === 'precipitate') {
      const pp = r.pick(gPrecip), c = r.pick([0.100, 0.150, 0.200, 0.250, 0.500]), V = r.pick([20.0, 25.0, 40.0, 50.0, 75.0, 100.0]), Mp = mm(pp[3]), g = c * V / 1000 * pp[2] * Mp;
      return num({ prompt: gQ(V, 1, 'mL') + ' of ' + gQ(c, 3, 'M') + ' ' + pp[1] + ' (' + tex(tf(pp[0])) + ') is mixed with an excess of ' + pp[5] + ' solution. What mass of ' + pp[4] + ' (' + tex(tf(pp[3])) +
          ') precipitates? Use ' + tex('M(' + tf(pp[3]) + ') = ' + fx(Mp, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Moles of ' + pp[1] + ' are its molarity times its volume in liters.', (pp[2] === 1 ? 'Each mole of ' + pp[1] + ' gives one mole of ' + pp[4] + '.' : 'Two moles of ' + pp[1] + ' give one mole of ' + pp[4] + '.')],
        why: tex(fx(c, 3) + ' \\times ' + fx(V / 1000, 4) + (pp[2] === 1 ? '' : ' \\times \\tfrac{1}{2}') + ' \\times ' + fx(Mp, 3) + ' = ' + tsg(g, 3)) + ' g of ' + pp[4] + '.',
        meta: { kind: kind, py: c + ' * ' + V + ' / 1000 * ' + pp[2] + ' * ' + Mp } });
    }
    if (kind === 'ion concentration') {
      const s = r.pick(gIons), Mm = mm(s[0]), q = gThree(r, r.pick([0, 1])), V = r.pick([100.0, 250.0, 500.0]), conc = q[0] / Mm * s[3] / (V / 1000);
      return num({ prompt: gQ(q[0], q[1], 'g') + ' of ' + s[1] + ' (' + tex(tf(s[0])) + ') is dissolved in water to make ' + gQ(V, 1, 'mL') + ' of solution. Find the concentration of ' + tex(tf(s[2])) + ' ions in mol/L. Use ' +
          tex('M = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and assume the salt dissociates completely.' + gSF3,
        answer: conc, sf: 3, unit: 'M', hints: ['Find the molarity of the salt first.', 'Each formula unit releases ' + s[3] + ' of these ions.'],
        why: tex('\\dfrac{' + fx(q[0], q[1]) + ' / ' + fx(Mm, 3) + '}{' + fx(V / 1000, 4) + '} \\times ' + s[3] + ' = ' + tsg(conc, 3)) + ' M.',
        meta: { kind: kind, py: q[0] + ' / ' + Mm + ' * ' + s[3] + ' / (' + V + ' / 1000)' } });
    }
    const c1 = r.pick([1.00, 2.00, 0.500, 0.250, 6.00]), V1 = r.pick([10.0, 20.0, 25.0, 50.0]), c2 = r.pick([0.100, 0.0500, 0.0250, 0.200, 0.125]);
    if (c2 >= c1 * 0.8) again();
    const w = c1 * V1 / c2 - V1;
    return num({ prompt: 'How much water must be added to ' + gQ(V1, 1, 'mL') + ' of a ' + gQ(c1, 3, 'M') + ' solution to bring its concentration down to ' + gQ(c2, 4, 'M') + '? Assume the volumes add.' + gSF3,
      answer: w, sf: 3, unit: 'mL', hints: ['Find the final volume from $M_1V_1 = M_2V_2$.', 'The water to add is the final volume minus the volume you started with.'],
      why: tex('V_2 = \\dfrac{' + fx(c1, 3) + ' \\times ' + fx(V1, 1) + '}{' + fx(c2, 4) + '} = ' + tsg(c1 * V1 / c2, 4) + '\\ \\text{mL}') + ', so the water added is ' + tex(tsg(c1 * V1 / c2, 4) + ' - ' + fx(V1, 1) + ' = ' + tsg(w, 3)) + ' mL.',
      meta: { kind: kind, py: 'chem.dilute(c1=' + c1 + ', v1=' + V1 + ', c2=' + c2 + ') - ' + V1 } });
  };

  // gases that a decomposition gives off: [reaction, the gas, moles of gas per mole of reactant]
  const gGasFrom = [[gDecomp[0], 'CO2', 'carbon dioxide', 1], [gDecomp[1], 'O2', 'oxygen', 1.5], [gDecomp[2], 'CO2', 'carbon dioxide', 0.5]];

  // C1-04 gases
  G['C1-04'] = function (r) {
    const kind = r.pick(['pressure', 'molar mass from density', 'partial pressure', 'gas from a solid', 'mass of gas']);
    const t = r.int(5, 95), T = t + 273.15, tT = tex(t + '.0\\ ^\\circ\\text{C}'), useR = ' Use ' + tex('R = 0.08206\\ \\text{L·atm/(mol·K)}') + ' and ' + tex('T(\\text{K}) = t(^\\circ\\text{C}) + 273.15') + '.';
    if (kind === 'pressure') {
      const n = gThree(r, r.pick([0, 1])), V = r.step(2.0, 30.0, 0.5), P = n[0] * R_LATM * T / V;
      return num({ prompt: 'Find the pressure, in atm, of ' + gQ(n[0], n[1], 'mol') + ' of an ideal gas in a ' + gQ(V, 1, 'L') + ' container at ' + tT + '.' + useR + gSF3,
        answer: P, sf: 3, unit: 'atm', hints: ['Solve the ideal gas law for pressure: $P = nRT/V$.'],
        why: tex('P = \\dfrac{' + fx(n[0], n[1]) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(V, 1) + '} = ' + tsg(P, 3)) + ' atm.',
        meta: { kind: kind, py: 'chem.ideal_gas(n=' + n[0] + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    if (kind === 'molar mass from density') {
      const d = r.step(0.60, 4.50, 0.01), P = r.step(0.80, 1.50, 0.01), Mg = d * R_LATM * T / P;
      return num({ prompt: 'An unknown gas has a density of ' + gQ(d, 2, 'g/L') + ' at ' + tT + ' and ' + gQ(P, 2, 'atm') + '. Find its molar mass in g/mol.' + useR + gSF3,
        answer: Mg, sf: 3, unit: 'g/mol', hints: ['Write the moles in the ideal gas law as mass over molar mass.', '$M = dRT/P$, with the density $d$ in g/L.'],
        why: tex('M = \\dfrac{dRT}{P} = \\dfrac{' + fx(d, 2) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(P, 2) + '} = ' + tsg(Mg, 3)) + ' g/mol.',
        meta: { kind: kind, py: d + ' * 0.08206 * (' + t + ' + 273.15) / ' + P } });
    }
    if (kind === 'partial pressure') {
      const gs = r.shuffle(gGases).slice(0, 3), ns = gs.map(function () { return r.int(10, 95) / 100; }), Pt = r.step(0.90, 5.00, 0.05), k = r.int(0, 2), tot = ns[0] + ns[1] + ns[2], Pp = ns[k] / tot * Pt;
      return num({ prompt: 'A mixture of ' + gs.map(function (g, i) { return gQ(ns[i], 2, 'mol') + ' of ' + g[1]; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' has a total pressure of ' + gQ(Pt, 2, 'atm') +
          '. Find the partial pressure of the ' + gs[k][1] + ', in atm.' + gSF3,
        answer: Pp, sf: 3, unit: 'atm', hints: ['Each gas contributes pressure in proportion to its mole fraction.', 'Partial pressure is the mole fraction times the total pressure.'],
        why: tex('P = \\dfrac{' + fx(ns[k], 2) + '}{' + fx(tot, 2) + '} \\times ' + fx(Pt, 2) + ' = ' + tsg(Pp, 3)) + ' atm.',
        meta: { kind: kind, py: ns[k] + ' / (' + ns.join(' + ') + ') * ' + Pt } });
    }
    if (kind === 'gas from a solid') {
      const gf = r.pick(gGasFrom), rx = gf[0], a = rx.r[0], Ma = mm(a[1]), q = gThree(r, r.pick([0, 1])), P = r.step(0.90, 1.20, 0.01), V = q[0] / Ma * gf[3] * R_LATM * T / P;
      return num({ prompt: 'When heated, ' + a[2] + ' decomposes: ' + gEq(rx) + '. What volume of ' + gf[2] + ', measured at ' + tT + ' and ' + gQ(P, 2, 'atm') + ', forms from ' + gQ(q[0], q[1], 'g') + ' of ' + a[2] + '? Use ' +
          tex('M(' + tf(a[1]) + ') = ' + fx(Ma, 3) + '\\ \\text{g/mol}') + ', ' + useR.replace(/^ Use /, '') + gSF3,
        answer: V, sf: 3, unit: 'L', hints: ['Find the moles of ' + a[2] + ', then the moles of ' + gf[2] + ' from the equation.', 'Then use $V = nRT/P$.'],
        why: tex('n = \\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Ma, 3) + '} \\times ' + (gf[3] === 1 ? '1' : gf[3] === 1.5 ? '\\tfrac{3}{2}' : '\\tfrac{1}{2}') + ' = ' + tsg(q[0] / Ma * gf[3], 4) + '\\ \\text{mol}') + ', and ' +
          tex('V = \\dfrac{' + tsg(q[0] / Ma * gf[3], 4) + ' \\times 0.08206 \\times ' + fx(T, 2) + '}{' + fx(P, 2) + '} = ' + tsg(V, 3)) + ' L.',
        meta: { kind: kind, py: 'chem.ideal_gas(n=' + q[0] + ' / ' + Ma + ' * ' + gf[3] + ', P=' + P + ', T=' + t + ' + 273.15, R=0.08206)' } });
    }
    const g = r.pick(gGases), Mg = mm(g[0]), V = r.step(1.0, 40.0, 0.5), P = r.step(0.80, 3.00, 0.05), mass = P * V / (R_LATM * T) * Mg;
    return num({ prompt: 'What mass of ' + g[1] + ' (' + tex(tf(g[0])) + ') fills a ' + gQ(V, 1, 'L') + ' container at ' + tT + ' and ' + gQ(P, 2, 'atm') + '? Use ' + tex('M = ' + fx(Mg, 3) + '\\ \\text{g/mol}') + ', ' + useR.replace(/^ Use /, '') + gSF3,
      answer: mass, sf: 3, unit: 'g', hints: ['Find the moles from $n = PV/(RT)$.', 'Then multiply by the molar mass.'],
      why: tex('m = \\dfrac{' + fx(P, 2) + ' \\times ' + fx(V, 1) + '}{0.08206 \\times ' + fx(T, 2) + '} \\times ' + fx(Mg, 3) + ' = ' + tsg(mass, 3)) + ' g.',
      meta: { kind: kind, py: 'chem.ideal_gas(P=' + P + ', V=' + V + ', T=' + t + ' + 273.15, R=0.08206) * ' + Mg } });
  };

  // fuels: [name, formula, molar mass printed, enthalpy of combustion in kJ/mol as tables give it]
  const gFuels = [['methane', 'CH4', -890.3], ['propane', 'C3H8', -2220], ['ethanol', 'C2H6O', -1367], ['octane', 'C8H18', -5471], ['hydrogen', 'H2', -285.8], ['butane', 'C4H10', -2877]];

  // C1-05 thermochemistry
  G['C1-05'] = function (r) {
    const kind = r.pick(['heat', 'specific heat', 'formation', 'fuel']);
    if (kind === 'heat') {
      const m = r.int(25, 500), t1 = r.int(15, 30) + r.int(0, 9) / 10, t2 = t1 + r.int(8, 65) + r.int(0, 9) / 10, q = m * 4.184 * (t2 - t1) / 1000;
      return num({ prompt: 'How much heat, in kJ, does ' + tex(m + '.0\\ \\text{g}') + ' of water absorb when it warms from ' + tex(fx(t1, 1) + '\\ ^\\circ\\text{C}') + ' to ' + tex(fx(t2, 1) + '\\ ^\\circ\\text{C}') +
          '? Use a specific heat of ' + tex('4.184\\ \\text{J/(g·}^\\circ\\text{C)}') + '.' + gSF3,
        answer: q, sf: 3, unit: 'kJ', hints: ['$q = mc\\,\\Delta T$.', 'The result comes out in joules: divide by 1000 for kilojoules.'],
        why: tex('q = ' + m + '.0 \\times 4.184 \\times (' + fx(t2, 1) + ' - ' + fx(t1, 1) + ') = ' + tsg(q * 1000, 4) + '\\ \\text{J} = ' + tsg(q, 3)) + ' kJ.',
        meta: { kind: kind, py: 'chem.heat(' + m + ', 4.184, ' + fx(t2, 1) + ' - ' + fx(t1, 1) + ') / 1000' } });
    }
    if (kind === 'specific heat') {
      const cm = r.pick([0.129, 0.235, 0.385, 0.449, 0.897, 0.523, 0.140]), m = r.int(40, 150), mw = r.pick([100, 125, 150, 200]), th = r.int(85, 100), tc = r.int(18, 25);
      const tf0 = (m * cm * th + mw * 4.184 * tc) / (m * cm + mw * 4.184), tfin = roundTo(tf0, 2);
      if (tfin - tc < 1.2) again();
      const c = mw * 4.184 * (tfin - tc) / (m * (th - tfin));
      return num({ prompt: 'A ' + tex(m + '.0\\ \\text{g}') + ' piece of metal at ' + tex(th + '.0\\ ^\\circ\\text{C}') + ' is dropped into ' + tex(mw + '.0\\ \\text{g}') + ' of water at ' + tex(tc + '.00\\ ^\\circ\\text{C}') +
          ' in an insulated cup. The final temperature is ' + tex(fx(tfin, 2) + '\\ ^\\circ\\text{C}') + '. Find the specific heat of the metal in J/(g·°C). Use ' + tex('4.184\\ \\text{J/(g·}^\\circ\\text{C)}') + ' for water and assume no heat is lost.' + gSF3,
        answer: c, sf: 3, unit: 'J/(g·°C)', hints: ['The heat the metal loses equals the heat the water gains.', 'Set $m_\\text{metal}c_\\text{metal}(T_\\text{hot} - T_f) = m_\\text{water}(4.184)(T_f - T_\\text{cold})$ and solve for the specific heat of the metal.'],
        why: 'Heat gained by the water: ' + tex(mw + '.0 \\times 4.184 \\times (' + fx(tfin, 2) + ' - ' + tc + '.00) = ' + tsg(mw * 4.184 * (tfin - tc), 4) + '\\ \\text{J}') + '. The metal lost the same, so ' +
          tex('c = \\dfrac{' + tsg(mw * 4.184 * (tfin - tc), 4) + '}{' + m + '.0 \\times (' + th + '.0 - ' + fx(tfin, 2) + ')} = ' + tsg(c, 3)) + ' J/(g·°C).',
        meta: { kind: kind, py: mw + ' * 4.184 * (' + fx(tfin, 2) + ' - ' + tc + ') / (' + m + ' * (' + th + ' - ' + fx(tfin, 2) + '))' } });
    }
    if (kind === 'formation') {
      const rx = r.pick(gThermo), sp = rx.r.concat(rx.p).filter(function (x) { return gHf[x[1]] !== 0; });
      const sum = function (xs) { return xs.reduce(function (t, x) { return t + x[0] * gHf[x[1]]; }, 0); }, dH = sum(rx.p) - sum(rx.r);
      const term = function (xs) { return xs.filter(function (x) { return gHf[x[1]] !== 0; }).map(function (x) { return (x[0] > 1 ? x[0] : '') + '(' + gSigned(gHf[x[1]], 1) + ')'; }).join(' + ') || '0'; };
      return num({ prompt: 'Find the standard enthalpy change, in kJ, of ' + rx.what + ' as written: ' + gThermoEq(rx) + '. Use these standard enthalpies of formation in kJ/mol: ' +
          sp.map(function (x) { return tex(gSp(x[1]) + '\\ ' + gSigned(gHf[x[1]], 1)); }).join('; ') + '. Elements in their standard states are zero. Give your answer to one decimal place.',
        answer: dH, dp: 1, unit: 'kJ', hints: ['Add the enthalpies of formation of the products, each times its coefficient, and subtract the same sum for the reactants.', 'An element in its standard state contributes zero.'],
        why: tex('\\Delta H^\\circ = [' + term(rx.p) + '] - [' + term(rx.r) + '] = ' + gSigned(dH, 1)) + ' kJ.',
        meta: { kind: kind, py: '(' + rx.p.map(function (x) { return x[0] + ' * ' + gHf[x[1]]; }).join(' + ') + ') - (' + rx.r.map(function (x) { return x[0] + ' * ' + gHf[x[1]]; }).join(' + ') + ')' } });
    }
    const fuel = r.pick(gFuels), Mf = mm(fuel[1]), q = gThree(r, r.pick([0, 1, 2])), heatOut = q[0] / Mf * Math.abs(fuel[2]);
    return num({ prompt: 'Burning ' + fuel[0] + ' (' + tex(tf(fuel[1])) + ') releases ' + tex(fmtInt(Math.abs(fuel[2])) + '\\ \\text{kJ}') + ' per mole. How much heat, in kJ, is released when ' + gQ(q[0], q[1], 'g') + ' of ' + fuel[0] +
        ' burns? Use ' + tex('M = ' + fx(Mf, 3) + '\\ \\text{g/mol}') + '.' + gSF3,
      answer: heatOut, sf: 3, unit: 'kJ', hints: ['Convert the mass of fuel to moles.', 'Multiply the moles by the heat released per mole.'],
      why: tex('\\dfrac{' + fx(q[0], q[1]) + '}{' + fx(Mf, 3) + '} \\times ' + fmtInt(Math.abs(fuel[2])) + ' = ' + tsg(heatOut, 3)) + ' kJ released.',
      meta: { kind: kind, py: q[0] + ' / ' + Mf + ' * ' + Math.abs(fuel[2]) } });
  };
  // a value as tables print it: 890.3 stays 890.3, 2220 stays 2220
  function fmtInt(v) { return String(v); }
