  // ---------- general chemistry II (C2): free energy, electrochemistry, nuclear chemistry ----------
  // standard molar entropies in J/(mol·K), as general chemistry tables give them
  const gS0 = { 'N2(g)': 191.6, 'H2(g)': 130.7, 'NH3(g)': 192.8, 'O2(g)': 205.2, 'SO2(g)': 248.2, 'SO3(g)': 256.8, 'CO(g)': 197.7, 'CO2(g)': 213.8, 'H2O(g)': 188.8, 'H2O(l)': 70.0,
    'CH4(g)': 186.3, 'NO(g)': 210.8, 'NO2(g)': 240.1, 'C2H4(g)': 219.3, 'C2H6(g)': 229.2, 'C2H2(g)': 200.9, 'C3H8(g)': 270.3, 'C2H5OH(l)': 160.7 };
  const gEntropyRx = gThermo.filter(function (rx) { return rx.r.concat(rx.p).every(function (x) { return gS0[x[1]] != null; }); }).concat([
    { r: [[1, 'N2(g)'], [3, 'H2(g)']], p: [[2, 'NH3(g)']], what: 'the synthesis of ammonia' },
    { r: [[1, 'C2H4(g)'], [1, 'H2(g)']], p: [[1, 'C2H6(g)']], what: 'the hydrogenation of ethene' },
    { r: [[2, 'H2(g)'], [1, 'O2(g)']], p: [[2, 'H2O(l)']], what: 'the formation of liquid water' },
    { r: [[2, 'H2(g)'], [1, 'O2(g)']], p: [[2, 'H2O(g)']], what: 'the formation of water vapor' },
  ]);
  const gRJ = tex('R = 8.314\\ \\text{J/(mol·K)}');
  const gKJ = function (v, d) { return tex(gSigned(v, d) + '\\ \\text{kJ}'); };

  // C2-09 entropy and free energy
  G['C2-09'] = function (r) {
    const kind = r.pick(['free energy', 'crossover temperature', 'free energy from K', 'K from free energy', 'free energy at Q', 'entropy change']);
    if (kind === 'free energy' || kind === 'crossover temperature') {
      const sH = r.pick([1, -1]), sS = kind === 'crossover temperature' ? sH : r.pick([1, -1]), dH = sH * r.int(100, 2500) / 10, dS = sS * r.int(30, 300);
      if (kind === 'free energy') {
        const T = r.pick([273, 298, 310, 350, 400, 500, 600]), dG = dH - T * dS / 1000;
        if (Math.abs(dG) < 1) again();
        return num({ prompt: 'A process has ' + tex('\\Delta H = ' + gSigned(dH, 1) + '\\ \\text{kJ}') + ' and ' + tex('\\Delta S = ' + gSigned(dS, 0) + '\\ \\text{J/K}') + '. Find ' + tex('\\Delta G') + ' at ' + tex(T + '\\ \\text{K}') + ', in kJ. Give your answer to one decimal place.',
          answer: dG, dp: 1, unit: 'kJ', hints: ['$\\Delta G = \\Delta H - T\\Delta S$.', 'Convert $\\Delta S$ from J/K to kJ/K before you combine it with $\\Delta H$.'],
          why: tex('\\Delta G = ' + gSigned(dH, 1) + ' - (' + T + ')(' + gSigned(dS / 1000, 3) + ') = ' + gSigned(dG, 1)) + ' kJ. The process is ' + (dG < 0 ? 'spontaneous' : 'not spontaneous') + ' at this temperature.',
          meta: { kind: kind, py: 'chem.gibbs(' + dH + ', ' + dS + ', ' + T + ')' } });
      }
      const Tc = 1000 * dH / dS;
      if (Tc < 150 || Tc > 2000) again();
      return num({ prompt: 'A process has ' + tex('\\Delta H = ' + gSigned(dH, 1) + '\\ \\text{kJ}') + ' and ' + tex('\\Delta S = ' + gSigned(dS, 0) + '\\ \\text{J/K}') + '. At what temperature, in K, is ' + tex('\\Delta G = 0') +
          ', so that the process changes between spontaneous and nonspontaneous? Take ' + tex('\\Delta H') + ' and ' + tex('\\Delta S') + ' as constant.' + gSF3,
        answer: Tc, sf: 3, unit: 'K', hints: ['Set $\\Delta G = \\Delta H - T\\Delta S = 0$ and solve for $T$.', 'Put $\\Delta H$ and $\\Delta S$ in the same energy unit first.'],
        why: tex('T = \\dfrac{\\Delta H}{\\Delta S} = \\dfrac{' + fmtInt(Math.abs(dH) * 1000) + '\\ \\text{J}}{' + Math.abs(dS) + '\\ \\text{J/K}} = ' + tsg(Tc, 3)) + ' K. The process is spontaneous ' + (sH > 0 ? 'above' : 'below') + ' this temperature.',
        meta: { kind: kind, py: '1000 * ' + dH + ' / ' + dS } });
    }
    const T = r.pick([298, 310, 350, 400, 500]);
    if (kind === 'free energy from K') {
      const K = gE(r.int(10, 99), r.int(-13, 11)), dG = -R_J * T * Math.log(K) / 1000;
      if (Math.abs(dG) < 1) again();
      return num({ prompt: 'A reaction has ' + tex('K = ' + tsg(K, 2)) + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('\\Delta G^\\circ') + ' in kJ/mol. Use ' + tex('\\Delta G^\\circ = -RT\\ln K') + ' with ' + gRJ + '.' + gSF3,
        answer: dG, sf: 3, unit: 'kJ/mol', hints: ['Find $\\ln K$ first.', 'The result of $-RT\\ln K$ is in J/mol: divide by 1000.', 'When $K$ is less than 1, $\\Delta G^\\circ$ is positive.'],
        why: tex('\\ln K = ' + tsg(Math.log(K), 4)) + ', so ' + tex('\\Delta G^\\circ = -(8.314)(' + T + ')(' + tsg(Math.log(K), 4) + ') = ' + tsg(dG * 1000, 3) + '\\ \\text{J/mol} = ' + tsg(dG, 3)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.dG_from_K(' + K + ', ' + T + ')' } });
    }
    if (kind === 'K from free energy') {
      const dG = r.pick([1, -1]) * r.int(10, 400) / 10, K = Math.exp(-dG * 1000 / (R_J * T));
      return num({ prompt: 'A reaction has ' + tex('\\Delta G^\\circ = ' + gSigned(dG, 1) + '\\ \\text{kJ/mol}') + ' at ' + tex(T + '\\ \\text{K}') + '. Find ' + tex('K') + '. Use ' + tex('K = e^{-\\Delta G^\\circ/RT}') + ' with ' + gRJ + '.' + gSF2 + gSci(K, 2),
        answer: K, sf: 2, hints: ['Convert $\\Delta G^\\circ$ to J/mol so that it matches $R$.', 'Work out the exponent $-\\Delta G^\\circ/(RT)$ first, then raise $e$ to it.'],
        why: tex('-\\dfrac{\\Delta G^\\circ}{RT} = -\\dfrac{' + fmtInt(roundTo(dG * 1000, 0)) + '}{(8.314)(' + T + ')} = ' + tsg(-dG * 1000 / (R_J * T), 4)) + ', so ' + tex('K = e^{' + tsg(-dG * 1000 / (R_J * T), 4) + '} = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: 'chem.K_from_dG(' + dG + ', ' + T + ')' } });
    }
    if (kind === 'free energy at Q') {
      const dG0 = r.pick([1, -1]) * r.int(50, 400) / 10, Q = gE(r.int(10, 99), r.int(-7, 2)), dG = dG0 + R_J * T * Math.log(Q) / 1000;
      if (Math.abs(dG) < 1) again();
      return num({ prompt: 'A reaction has ' + tex('\\Delta G^\\circ = ' + gSigned(dG0, 1) + '\\ \\text{kJ/mol}') + '. Find ' + tex('\\Delta G') + ' in kJ/mol at ' + tex(T + '\\ \\text{K}') + ' when the reaction quotient is ' + tex('Q = ' + tsg(Q, 2)) + '. Use ' +
          tex('\\Delta G = \\Delta G^\\circ + RT\\ln Q') + ' with ' + gRJ + '. Give your answer to one decimal place.',
        answer: dG, dp: 1, unit: 'kJ/mol', hints: ['Work out $RT\\ln Q$ in J/mol, then divide by 1000 to get kJ/mol.', 'Add it to $\\Delta G^\\circ$, keeping the signs.'],
        why: tex('RT\\ln Q = (8.314)(' + T + ')(' + tsg(Math.log(Q), 4) + ') = ' + tsg(R_J * T * Math.log(Q), 4) + '\\ \\text{J/mol} = ' + gSigned(R_J * T * Math.log(Q) / 1000, 1) + '\\ \\text{kJ/mol}') + ', so ' +
          tex('\\Delta G = ' + gSigned(dG0, 1) + ' + (' + gSigned(R_J * T * Math.log(Q) / 1000, 1) + ') = ' + gSigned(dG, 1)) + ' kJ/mol.',
        meta: { kind: kind, py: 'chem.dG_nonstandard(' + dG0 + ', ' + Q + ', ' + T + ')' } });
    }
    const rx = r.pick(gEntropyRx), sp = [];
    rx.r.concat(rx.p).forEach(function (x) { if (sp.indexOf(x[1]) < 0) sp.push(x[1]); });
    const sum = function (xs) { return xs.reduce(function (t, x) { return t + x[0] * gS0[x[1]]; }, 0); }, dS = sum(rx.p) - sum(rx.r);
    const term = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] : '') + '(' + fx(gS0[x[1]], 1) + ')'; }).join(' + '); };
    const gas = function (xs) { return xs.reduce(function (t, x) { return t + (/\(g\)$/.test(x[1]) ? x[0] : 0); }, 0); }, dGas = gas(rx.p) - gas(rx.r);
    return num({ prompt: 'Find ' + tex('\\Delta S^\\circ') + ', in J/K, for ' + rx.what + ' as written: ' + gThermoEq(rx) + '. Use these standard molar entropies in J/(mol·K): ' +
        sp.map(function (x) { return tex(gSp(x) + '\\ ' + fx(gS0[x], 1)); }).join('; ') + '. Give your answer to one decimal place.',
      answer: dS, dp: 1, unit: 'J/K', hints: ['Add the entropies of the products, each times its coefficient, and subtract the same sum for the reactants.', 'Elements do not have zero entropy: include every species.'],
      why: tex('\\Delta S^\\circ = [' + term(rx.p) + '] - [' + term(rx.r) + '] = ' + gSigned(dS, 1)) + ' J/K.' + (dGas * dS > 0 ? (dS < 0 ? ' The entropy falls because the reaction makes fewer moles of gas than it uses.'
        : ' The entropy rises because the reaction makes more moles of gas than it uses.') : ''),
      meta: { kind: kind, py: '(' + rx.p.map(function (x) { return x[0] + ' * ' + gS0[x[1]]; }).join(' + ') + ') - (' + rx.r.map(function (x) { return x[0] + ' * ' + gS0[x[1]]; }).join(' + ') + ')' } });
  };

  const gGcd = function (a, b) { return b ? gGcd(b, a % b) : a; };
  const gHalf = function (c) { return tex(tf(c[0]) + '/' + tf(c[1])); };
  const gE0 = function (v) { return tex('E^\\circ = ' + gSigned(v, 2) + '\\ \\text{V}'); };
  // a cell from two couples: the higher reduction potential is the cathode
  const gCell = function (r) {
    const two = r.shuffle(gCouples).slice(0, 2), cat = two[0][3] > two[1][3] ? two[0] : two[1], an = cat === two[0] ? two[1] : two[0];
    const n = cat[2] * an[2] / gGcd(cat[2], an[2]), kc = n / cat[2], ka = n / an[2], E = cat[3] - an[3];
    const co = function (k) { return k > 1 ? k + '\\,' : ''; };
    return { first: two[0], second: two[1], cat: cat, an: an, n: n, kc: kc, ka: ka, E: E,
      eq: tex(co(kc) + tf(cat[0]) + ' + ' + co(ka) + tf(an[1]) + ' \\to ' + co(kc) + tf(cat[1]) + ' + ' + co(ka) + tf(an[0])) };
  };
  const gFar = tex('F = 96\\,485\\ \\text{C/mol}');
  // metals plated from solution: [ion, metal, electrons, symbol]
  const gPlate = [['Cu^2+', 'copper', 2, 'Cu'], ['Ag^+', 'silver', 1, 'Ag'], ['Ni^2+', 'nickel', 2, 'Ni'], ['Zn^2+', 'zinc', 2, 'Zn'], ['Al^3+', 'aluminum', 3, 'Al'], ['Cr^3+', 'chromium', 3, 'Cr'], ['Au^3+', 'gold', 3, 'Au']];

  // C2-10 electrochemistry
  G['C2-10'] = function (r) {
    const kind = r.pick(['cell potential', 'free energy', 'Nernst', 'Nernst', 'electrolysis', 'log K']);
    if (kind === 'electrolysis') {
      const mt = r.pick(gPlate), Mm = mm(mt[3]), I = r.step(0.50, 10.0, 0.25), tm = r.pick([10.0, 15.0, 20.0, 30.0, 45.0, 60.0, 90.0, 120.0]), g = I * tm * 60 / (mt[2] * FARADAY) * Mm;
      return num({ prompt: 'A current of ' + tex(fx(I, 2) + '\\ \\text{A}') + ' passes through a solution of ' + tex(tf(mt[0])) + ' for ' + tex(fx(tm, 1) + '\\ \\text{min}') + '. What mass of ' + mt[1] + ' is deposited? Use ' +
          tex('M(\\text{' + mt[3] + '}) = ' + fx(Mm, 3) + '\\ \\text{g/mol}') + ' and ' + gFar + '.' + gSF3,
        answer: g, sf: 3, unit: 'g', hints: ['Charge is current times time in seconds.', 'Divide the charge by $F$ to get moles of electrons.', 'Each ' + tex(tf(mt[0])) + ' ion needs ' + mt[2] + ' electron' + (mt[2] > 1 ? 's' : '') + '.'],
        why: 'Charge: ' + tex(fx(I, 2) + ' \\times ' + fx(tm * 60, 0) + '\\ \\text{s} = ' + tsg(I * tm * 60, 4) + '\\ \\text{C}') + '. Moles of electrons: ' + tex(tsg(I * tm * 60, 4) + ' / 96\\,485 = ' + tsg(I * tm * 60 / FARADAY, 4)) + '. Moles of ' + mt[1] + ': ' +
          tex(tsg(I * tm * 60 / FARADAY, 4) + ' / ' + mt[2] + ' = ' + tsg(I * tm * 60 / FARADAY / mt[2], 4)) + ', which is ' + tex(tsg(I * tm * 60 / FARADAY / mt[2], 4) + ' \\times ' + fx(Mm, 3) + ' = ' + tsg(g, 3)) + ' g.',
        meta: { kind: kind, py: 'chem.electrolysis_mass(' + I + ', ' + tm + ' * 60, ' + Mm + ', ' + mt[2] + ')' } });
    }
    const c = gCell(r);
    if (c.E < 0.05) again();
    if (kind === 'cell potential') {
      return num({ prompt: 'A galvanic cell joins a ' + gHalf(c.first) + ' half-cell (' + gE0(c.first[3]) + ') to a ' + gHalf(c.second) + ' half-cell (' + gE0(c.second[3]) + '). Find ' + tex('E^\\circ_\\text{cell}') + ' in volts.' + gDP2,
        answer: c.E, dp: 2, unit: 'V', hints: ['The half-cell with the higher reduction potential is the cathode.', '$E^\\circ_\\text{cell} = E^\\circ_\\text{cathode} - E^\\circ_\\text{anode}$. Do not multiply a potential by a coefficient.'],
        why: 'The ' + gHalf(c.cat) + ' couple has the higher reduction potential, so it is the cathode and ' + c.an[4] + ' is oxidized at the anode. ' + tex('E^\\circ_\\text{cell} = ' + gSigned(c.cat[3], 2) + ' - (' + gSigned(c.an[3], 2) + ') = ' + fx(c.E, 2)) + ' V.',
        meta: { kind: kind, py: c.cat[3] + ' - (' + c.an[3] + ')' } });
    }
    if (kind === 'free energy') {
      const dG = -c.n * FARADAY * c.E / 1000;
      return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find ' + tex('\\Delta G^\\circ') + ' in kJ for the reaction as written. Use ' + tex('\\Delta G^\\circ = -nFE^\\circ') + ' with ' + gFar + '.' + gSF3,
        answer: dG, sf: 3, unit: 'kJ', hints: ['Count the electrons transferred in the balanced equation: each ' + tex(tf(c.cat[0])) + ' ion gains ' + c.cat[2] + '.', 'Here $n = ' + c.n + '$.', 'A volt times a coulomb is a joule: divide by 1000 for kJ.'],
        why: 'The equation moves ' + c.n + ' electron' + (c.n > 1 ? 's' : '') + ', so ' + tex('\\Delta G^\\circ = -(' + c.n + ')(96\\,485)(' + fx(c.E, 2) + ') = ' + tsg(dG * 1000, 3) + '\\ \\text{J} = ' + tsg(dG, 3)) + ' kJ.',
        meta: { kind: kind, py: 'chem.dG_from_E(' + c.n + ', ' + roundTo(c.E, 2) + ')' } });
    }
    if (kind === 'log K') {
      const lk = c.n * c.E / 0.0592;
      if (lk > 40) again();
      return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find ' + tex('\\log K') + ' for the reaction at ' + gDeg('25') + '. Use ' + tex('\\log K = \\dfrac{nE^\\circ}{0.0592}') + '. Give your answer to one decimal place.',
        answer: lk, dp: 1, tol: 0.1, hints: ['Count the electrons transferred in the balanced equation.', 'Here $n = ' + c.n + '$.'],
        why: tex('\\log K = \\dfrac{(' + c.n + ')(' + fx(c.E, 2) + ')}{0.0592} = ' + fx(lk, 1)) + ', so $K$ is about ' + tex('10^{' + fx(lk, 0) + '}') + ': the reaction goes essentially to completion.',
        meta: { kind: kind, py: c.n + ' * ' + roundTo(c.E, 2) + ' / 0.0592' } });
    }
    const cc = r.pick([1.0, 0.50, 0.10, 0.050, 0.010, 0.0010]), ca = r.pick([1.0, 0.50, 0.10, 0.050, 0.010, 0.0010]);
    const Q = Math.pow(ca, c.ka) / Math.pow(cc, c.kc), E = c.E - 0.0592 / c.n * Math.log10(Q);
    if (Math.abs(E - c.E) < 0.01) again();
    const qs = '\\dfrac{[' + tf(c.an[0]) + ']' + (c.ka > 1 ? '^' + c.ka : '') + '}{[' + tf(c.cat[0]) + ']' + (c.kc > 1 ? '^' + c.kc : '') + '}';
    const qv = '\\dfrac{(' + tsg(ca, 2) + ')' + (c.ka > 1 ? '^' + c.ka : '') + '}{(' + tsg(cc, 2) + ')' + (c.kc > 1 ? '^' + c.kc : '') + '}';
    return num({ prompt: 'The cell reaction ' + c.eq + ' has ' + tex('E^\\circ_\\text{cell} = ' + fx(c.E, 2) + '\\ \\text{V}') + '. Find the cell potential at ' + gDeg('25') + ' when ' + tex('[' + tf(c.an[0]) + '] = ' + tsg(ca, 2) + '\\ \\text{M}') + ' and ' +
        tex('[' + tf(c.cat[0]) + '] = ' + tsg(cc, 2) + '\\ \\text{M}') + '. Use ' + tex('E = E^\\circ - \\dfrac{0.0592}{n}\\log Q') + '.' + gDP2,
      answer: E, dp: 2, unit: 'V', hints: ['Pure metals do not appear in $Q$: only the ions do, products over reactants, each raised to its coefficient.', 'Here ' + tex('Q = ' + qs) + ' and $n = ' + c.n + '$.',
        'When $Q$ is less than 1 the potential is higher than $E^\\circ$; when $Q$ is greater than 1 it is lower.'],
      why: tex('Q = ' + qs + ' = ' + qv + ' = ' + tsg(Q, 3)) + ' and $n = ' + c.n + '$, so ' + tex('E = ' + fx(c.E, 2) + ' - \\dfrac{0.0592}{' + c.n + '}\\log(' + tsg(Q, 3) + ') = ' + fx(E, 2)) + ' V.',
      meta: { kind: kind, py: 'chem.nernst(' + roundTo(c.E, 2) + ', ' + c.n + ', ' + ca + ' ** ' + c.ka + ' / ' + cc + ' ** ' + c.kc + ')' } });
  };

  // nuclides with the half-lives tables give: [name, half-life, unit]
  const gNuclides = [['iodine-131', 8.02, 'd'], ['fluorine-18', 110, 'min'], ['cobalt-60', 5.27, 'y'], ['technetium-99m', 6.01, 'h'], ['cesium-137', 30.1, 'y'], ['strontium-90', 28.8, 'y'],
    ['phosphorus-32', 14.3, 'd'], ['iodine-123', 13.2, 'h'], ['hydrogen-3 (tritium)', 12.3, 'y'], ['radon-222', 3.82, 'd'], ['sodium-24', 15.0, 'h']];
  // decays: [nuclide, Z, A, kind]
  const gDecays = [['uranium-238', 92, 238, 'alpha'], ['radium-226', 88, 226, 'alpha'], ['polonium-210', 84, 210, 'alpha'], ['radon-222', 86, 222, 'alpha'], ['americium-241', 95, 241, 'alpha'], ['thorium-232', 90, 232, 'alpha'],
    ['iodine-131', 53, 131, 'beta'], ['carbon-14', 6, 14, 'beta'], ['strontium-90', 38, 90, 'beta'], ['cobalt-60', 27, 60, 'beta'], ['phosphorus-32', 15, 32, 'beta'], ['cesium-137', 55, 137, 'beta'], ['hydrogen-3 (tritium)', 1, 3, 'beta'],
    ['fluorine-18', 9, 18, 'positron'], ['carbon-11', 6, 11, 'positron'], ['nitrogen-13', 7, 13, 'positron'], ['oxygen-15', 8, 15, 'positron'], ['sodium-22', 11, 22, 'positron']];
  const gDecayWord = { alpha: 'alpha emission', beta: 'beta-minus emission', positron: 'positron emission' };
  const gHL = function (nu) { return tex('t_{1/2} = ' + nu[1] + '\\ \\text{' + nu[2] + '}'); };
  const gTimeWord = { d: 'days', h: 'hours', min: 'minutes', y: 'years' };

  // C2-11 nuclear chemistry
  G['C2-11'] = function (r) {
    const kind = r.pick(['percent remaining', 'activity', 'decay constant', 'time to fall', 'carbon dating', 'daughter']);
    if (kind === 'daughter') {
      const d = r.pick(gDecays), askZ = r.int(0, 1) === 1, dZ = d[3] === 'alpha' ? -2 : d[3] === 'beta' ? 1 : -1, dA = d[3] === 'alpha' ? -4 : 0;
      const rule = d[3] === 'alpha' ? 'An alpha particle carries away 2 protons and 2 neutrons, so the atomic number falls by 2 and the mass number by 4.'
        : d[3] === 'beta' ? 'In beta-minus decay a neutron becomes a proton, so the atomic number rises by 1 and the mass number stays the same.'
          : 'In positron emission a proton becomes a neutron, so the atomic number falls by 1 and the mass number stays the same.';
      return num({ prompt: gCap(d[0]) + ' (' + tex('Z = ' + d[1]) + ') decays by ' + gDecayWord[d[3]] + '. What is the ' + (askZ ? 'atomic' : 'mass') + ' number of the daughter nuclide?',
        answer: askZ ? d[1] + dZ : d[2] + dA, hints: ['Mass number and charge are both conserved in a nuclear equation.', d[3] === 'alpha' ? 'An alpha particle is a helium-4 nucleus.' : d[3] === 'beta' ? 'A beta-minus particle is an electron, with charge $-1$ and mass number 0.' : 'A positron has charge $+1$ and mass number 0.'],
        why: rule + ' The daughter has ' + tex('Z = ' + (d[1] + dZ)) + ' and ' + tex('A = ' + (d[2] + dA)) + '.',
        meta: { kind: kind + ' ' + d[3], py: askZ ? d[1] + ' + ' + dZ : d[2] + ' + ' + dA } });
    }
    if (kind === 'carbon dating') {
      const p = r.int(50, 950) / 10, age = 5730 * Math.log(100 / p) / Math.LN2;
      return num({ prompt: 'A piece of wood has ' + fx(p, 1) + '% of the carbon-14 activity of living wood. Find its age in years. Carbon-14 has ' + tex('t_{1/2} = 5730\\ \\text{y}') + '.' + gSF3 + gSci(age, 3),
        answer: age, sf: 3, unit: 'y', hints: ['The fraction remaining is $(1/2)^{t/t_{1/2}}$.', 'Take logarithms: $t = t_{1/2}\\,\\dfrac{\\ln(N_0/N)}{\\ln 2}$.'],
        why: tex('t = 5730 \\times \\dfrac{\\ln(100/' + fx(p, 1) + ')}{\\ln 2} = 5730 \\times ' + tsg(Math.log(100 / p) / Math.LN2, 4) + ' = ' + tsg(age, 3)) + ' y.',
        meta: { kind: kind, py: '5730 * math.log(100 / ' + p + ') / math.log(2)' } });
    }
    const nu = r.pick(gNuclides), th = nu[1], u = nu[2];
    if (kind === 'decay constant') {
      const lam = Math.LN2 / th;
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. Find its decay constant in ' + tex('\\text{' + u + '}^{-1}') + '.' + gSF3 + gSci(lam, 3),
        answer: lam, sf: 3, unit: u + '^-1', hints: ['$\\lambda = \\ln 2 / t_{1/2} = 0.693/t_{1/2}$.'],
        why: tex('\\lambda = \\dfrac{0.693}{' + th + '} = ' + tsg(lam, 3)) + ' ' + u + '$^{-1}$.',
        meta: { kind: kind, py: 'math.log(2) / ' + th } });
    }
    if (kind === 'time to fall') {
      const p = r.int(2, 90), t = th * Math.log(100 / p) / Math.LN2;
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. How long, in ' + gTimeWord[u] + ', does it take for the activity of a sample to fall to ' + p + '% of its starting value?' + gSF3,
        answer: t, sf: 3, unit: u, hints: ['The fraction remaining is $(1/2)^{t/t_{1/2}}$.', 'Take logarithms: $t = t_{1/2}\\,\\dfrac{\\ln(A_0/A)}{\\ln 2}$.'],
        why: tex('t = ' + th + ' \\times \\dfrac{\\ln(100/' + p + ')}{\\ln 2} = ' + th + ' \\times ' + tsg(Math.log(100 / p) / Math.LN2, 4) + ' = ' + tsg(t, 3)) + ' ' + u + '.',
        meta: { kind: kind, py: th + ' * math.log(100 / ' + p + ') / math.log(2)' } });
    }
    const t = Number(sg(th * r.int(20, 400) / 100, 3)), frac = Math.pow(0.5, t / th);
    if (frac < 0.01) again();
    if (kind === 'percent remaining') {
      return num({ prompt: gCap(nu[0]) + ' has ' + gHL(nu) + '. What percent of a sample remains after ' + tex(t + '\\ \\text{' + u + '}') + '?' + gSF3,
        answer: 100 * frac, sf: 3, unit: '%', hints: ['Find how many half-lives have passed: $t/t_{1/2}$. It need not be a whole number.', 'The fraction remaining is $(1/2)^{t/t_{1/2}}$.'],
        why: tex('\\dfrac{t}{t_{1/2}} = \\dfrac{' + t + '}{' + th + '} = ' + tsg(t / th, 4)) + ' half-lives, so the fraction remaining is ' + tex('(1/2)^{' + tsg(t / th, 4) + '} = ' + tsg(frac, 3)) + ', or ' + tex(tsg(100 * frac, 3) + '\\%') + '.',
        meta: { kind: kind, py: '100 * 0.5 ** (' + t + ' / ' + th + ')' } });
    }
    const A0 = r.int(50, 900), A = A0 * frac;
    return num({ prompt: 'A sample of ' + nu[0] + ' (' + gHL(nu) + ') has an activity of ' + tex(A0 + '\\ \\text{MBq}') + '. What is its activity after ' + tex(t + '\\ \\text{' + u + '}') + '?' + gSF3,
      answer: A, sf: 3, unit: 'MBq', hints: ['Activity falls in the same way as the number of nuclei: by half in each half-life.', '$A = A_0(1/2)^{t/t_{1/2}}$.'],
      why: tex('\\dfrac{t}{t_{1/2}} = \\dfrac{' + t + '}{' + th + '} = ' + tsg(t / th, 4)) + ', so ' + tex('A = ' + A0 + ' \\times (1/2)^{' + tsg(t / th, 4) + '} = ' + tsg(A, 3)) + ' MBq.',
      meta: { kind: kind, py: 'chem.first_order(' + A0 + ', math.log(2) / ' + th + ', ' + t + ')' } });
  };
