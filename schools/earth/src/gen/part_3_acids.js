  // ---------- general chemistry II (C2): acids and bases, buffers, titrations, solubility ----------
  const gKa = function (v) { return tex('K_a = ' + tsg(v, 2)); };
  const gM = function (c, n) { return tex(tsg(c, n == null ? 2 : n) + '\\ \\text{M}'); };
  const gWeakC = [0.050, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.75, 1.0];

  // C2-05 acids and bases
  G['C2-05'] = function (r) {
    const kind = r.pick(['weak acid pH', 'weak acid pH', 'Ka from pH', 'percent ionization', 'weak base pH', 'conjugate constant', 'two hydroxides']);
    if (kind === 'weak acid pH') {
      const a = r.pick(gAcids), C = r.pick(gWeakC), Ka = a[1];
      const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2, xa = Math.sqrt(Ka * C), pH = -Math.log10(x), pHa = -Math.log10(xa);
      if (!gBothDp(pH, pHa, 2, 0.01)) again();
      const same = fx(pH, 2) === fx(pHa, 2);
      return num({ prompt: 'Find the pH of ' + gM(C) + ' ' + a[0] + ' (' + gKa(Ka) + ').' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['A weak acid ionizes only slightly. With $x = [\\text{H}_3\\text{O}^+]$, $K_a = x^2/(C - x)$.', 'When $x$ is small next to $C$, $x \\approx \\sqrt{K_aC}$.', '$\\text{pH} = -\\log x$.'],
        why: tex('x \\approx \\sqrt{K_aC} = \\sqrt{(' + tsg(Ka, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', so ' + tex('\\text{pH} = ' + fx(pHa, 2)) + '. Solving ' + tex('x^2 + K_ax - K_aC = 0') + ' without the shortcut gives ' +
          (same ? 'the same pH to two decimal places.' : tex('\\text{pH} = ' + fx(pH, 2)) + '; either answer is accepted.'),
        meta: { kind: kind, py: 'chem.pH_weak_acid(' + C + ', -math.log10(' + Ka + '))' } });
    }
    if (kind === 'Ka from pH') {
      const KaT = gE(r.int(10, 99), -r.int(5, 8)), C = r.pick([0.050, 0.10, 0.15, 0.20, 0.25, 0.50]);
      const pH = roundTo(-Math.log10((-KaT + Math.sqrt(KaT * KaT + 4 * KaT * C)) / 2), 2), x = Math.pow(10, -pH), Ka = x * x / (C - x);
      if (!gBothSf(Ka, x * x / C, 2, 0.05)) again();
      return num({ prompt: 'A ' + gM(C) + ' solution of a weak monoprotic acid has pH ' + fx(pH, 2) + '. Find ' + tex('K_a') + ' of the acid.' + gSF2 + ' Type a power of ten as, for example, 1.8e-5.',
        answer: Ka, sf: 2, hints: ['The pH gives the hydronium ion concentration: $x = 10^{-\\text{pH}}$.', 'At equilibrium $[\\text{H}_3\\text{O}^+] = [\\text{A}^-] = x$ and $[\\text{HA}] = C - x$.', '$K_a = x^2/(C - x)$.'],
        why: tex('x = 10^{-' + fx(pH, 2) + '} = ' + tsg(x, 3) + '\\ \\text{M}') + ', so ' + tex('K_a = \\dfrac{x^2}{C - x} = \\dfrac{(' + tsg(x, 3) + ')^2}{' + tsg(C, 2) + ' - ' + tsg(x, 3) + '} = ' + tsg(Ka, 2)) + '.',
        meta: { kind: kind, py: '(10 ** -' + pH + ') ** 2 / (' + C + ' - 10 ** -' + pH + ')' } });
    }
    if (kind === 'percent ionization') {
      const a = r.pick(gAcids), C = r.pick(gWeakC), Ka = a[1];
      const x = (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * C)) / 2, pc = 100 * x / C, pa = 100 * Math.sqrt(Ka / C);
      if (pc > 12 || !gBothSf(pc, pa, 2, 0.05)) again();
      return num({ prompt: 'Find the percent ionization of ' + gM(C) + ' ' + a[0] + ' (' + gKa(Ka) + ').' + gSF2,
        answer: pc, sf: 2, unit: '%', hints: ['Find $x = [\\text{H}_3\\text{O}^+]$ from $K_a = x^2/(C - x)$, or from the shortcut $x \\approx \\sqrt{K_aC}$.', 'Percent ionization is $100x/C$.'],
        why: tex('x \\approx \\sqrt{(' + tsg(Ka, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(Math.sqrt(Ka * C), 3) + '\\ \\text{M}') + ', so the percent ionization is ' + tex('\\dfrac{' + tsg(Math.sqrt(Ka * C), 3) + '}{' + tsg(C, 2) + '} \\times 100 = ' + tsg(pa, 2) + '\\%') +
          '. Solving the quadratic without the shortcut gives ' + tex(tsg(pc, 2) + '\\%') + '.',
        meta: { kind: kind, py: '100 * 10 ** -chem.pH_weak_acid(' + C + ', -math.log10(' + Ka + ')) / ' + C } });
    }
    if (kind === 'weak base pH') {
      const b = r.pick(gBases), C = r.pick(gWeakC), Kb = b[1];
      const x = (-Kb + Math.sqrt(Kb * Kb + 4 * Kb * C)) / 2, xa = Math.sqrt(Kb * C), pH = 14 + Math.log10(x), pHa = 14 + Math.log10(xa);
      if (!gBothDp(pH, pHa, 2, 0.01)) again();
      const same = fx(pH, 2) === fx(pHa, 2);
      return num({ prompt: 'Find the pH of ' + gM(C) + ' ' + b[0] + ' (' + tex('K_b = ' + tsg(Kb, 2)) + ') at ' + gDeg('25') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '.' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['A weak base makes hydroxide ions: with $x = [\\text{OH}^-]$, $K_b = x^2/(C - x)$.', 'When $x$ is small next to $C$, $x \\approx \\sqrt{K_bC}$.', 'Find the pOH from $x$, then subtract it from 14.00.'],
        why: tex('x \\approx \\sqrt{(' + tsg(Kb, 2) + ')(' + tsg(C, 2) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', so ' + tex('\\text{pOH} = ' + fx(-Math.log10(xa), 2)) + ' and ' + tex('\\text{pH} = 14.00 - ' + fx(-Math.log10(xa), 2) + ' = ' + fx(pHa, 2)) +
          '. Solving the quadratic without the shortcut gives ' + (same ? 'the same pH to two decimal places.' : tex('\\text{pH} = ' + fx(pH, 2)) + '; either answer is accepted.'),
        meta: { kind: kind, py: 'chem.pH_weak_base(' + C + ', -math.log10(' + Kb + '))' } });
    }
    if (kind === 'conjugate constant') {
      const acid = r.int(0, 1) === 1, s = acid ? r.pick(gAcids) : r.pick(gBases), K = 1.0e-14 / s[1];
      return num({ prompt: gCap(s[0]) + ' has ' + tex((acid ? 'K_a' : 'K_b') + ' = ' + tsg(s[1], 2)) + '. Find ' + tex(acid ? 'K_b' : 'K_a') + ' of its conjugate ' + (acid ? 'base' : 'acid') + ' at ' + gDeg('25') + ', where ' + tex('K_w = 1.0\\times10^{-14}') + '.' + gSF2 +
          ' Type a power of ten as, for example, 5.6e-10.',
        answer: K, sf: 2, hints: ['For a conjugate acid-base pair, $K_a \\times K_b = K_w$.'],
        why: tex((acid ? 'K_b' : 'K_a') + ' = \\dfrac{K_w}{' + (acid ? 'K_a' : 'K_b') + '} = \\dfrac{1.0\\times10^{-14}}{' + tsg(s[1], 2) + '} = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: '1.0e-14 / ' + s[1] } });
    }
    const base = r.pick([['Ba(OH)2', 'barium hydroxide', [0.0010, 0.0020, 0.0025, 0.0050, 0.010, 0.020, 0.025, 0.050]], ['Ca(OH)2', 'calcium hydroxide', [0.0010, 0.0020, 0.0025, 0.0040, 0.0050, 0.010]],
      ['Sr(OH)2', 'strontium hydroxide', [0.0010, 0.0020, 0.0025, 0.0050, 0.010, 0.020]]]);
    const c = r.pick(base[2]), pOH = -Math.log10(2 * c), pH = 14 - pOH;
    return num({ prompt: 'Find the pH of ' + gM(c) + ' ' + base[1] + ', ' + tex(tf(base[0])) + ', at ' + gDeg('25') + ', where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '. Assume it dissociates completely.' + gDP2,
      answer: pH, dp: 2, hints: ['Each formula unit releases two hydroxide ions.', 'Find the pOH from $[\\text{OH}^-]$, then subtract it from 14.00.'],
      why: tex('[\\text{OH}^-] = 2 \\times ' + tsg(c, 2) + ' = ' + tsg(2 * c, 2) + '\\ \\text{M}') + ', so ' + tex('\\text{pOH} = ' + fx(pOH, 2)) + ' and ' + tex('\\text{pH} = 14.00 - ' + fx(pOH, 2) + ' = ' + fx(pH, 2)) + '.',
      meta: { kind: kind, py: 'chem.pH_strong(c_base=2 * ' + c + ')' } });
  };

  // conjugate pairs for buffers: [acid, base, pKa, acid name, base name]
  const gPairs = [['CH3COOH', 'CH3COO^-', 4.76, 'acetic acid', 'acetate'], ['HCOOH', 'HCOO^-', 3.75, 'formic acid', 'formate'], ['NH4^+', 'NH3', 9.25, 'ammonium', 'ammonia'],
    ['H2PO4^-', 'HPO4^2-', 7.21, 'dihydrogen phosphate', 'hydrogen phosphate'], ['HCO3^-', 'CO3^2-', 10.33, 'hydrogen carbonate', 'carbonate'], ['C6H5COOH', 'C6H5COO^-', 4.20, 'benzoic acid', 'benzoate'],
    ['HOCl', 'OCl^-', 7.46, 'hypochlorous acid', 'hypochlorite']];
  // weak acids and their sodium salts: [acid, pKa, salt, formula of the salt]
  const gSalts = [['acetic acid', 4.76, 'sodium acetate', 'C2H3NaO2'], ['formic acid', 3.75, 'sodium formate', 'CHNaO2'], ['lactic acid', 3.86, 'sodium lactate', 'C3H5NaO3'],
    ['benzoic acid', 4.20, 'sodium benzoate', 'C7H5NaO2'], ['propanoic acid', 4.87, 'sodium propanoate', 'C3H5NaO2']];
  const gPk = function (v) { return tex('\\text{p}K_a = ' + fx(v, 2)); };

  // C2-06 buffers and the Henderson-Hasselbalch equation
  G['C2-06'] = function (r) {
    const kind = r.pick(['buffer pH', 'ratio', 'after adding', 'after adding', 'mass of salt']);
    if (kind === 'buffer pH') {
      const p = r.pick(gPairs), a = r.int(5, 50) / 100, b = r.int(5, 50) / 100;
      if (a === b) again();
      const pH = p[2] + Math.log10(b / a);
      return num({ prompt: 'A buffer contains ' + tex(fx(a, 2) + '\\ \\text{M}\\ ' + tf(p[0])) + ' and ' + tex(fx(b, 2) + '\\ \\text{M}\\ ' + tf(p[1])) + '. The ' + tex('\\text{p}K_a') + ' of ' + tex(tf(p[0])) + ' is ' + fx(p[2], 2) + '. Find the pH.' + gDP2,
        answer: pH, dp: 2, hints: ['Use the Henderson-Hasselbalch equation: $\\text{pH} = \\text{p}K_a + \\log([\\text{base}]/[\\text{acid}])$.', 'The base is ' + tex(tf(p[1])) + ' and the acid is ' + tex(tf(p[0])) + '.'],
        why: tex('\\text{pH} = ' + fx(p[2], 2) + ' + \\log\\dfrac{' + fx(b, 2) + '}{' + fx(a, 2) + '} = ' + fx(p[2], 2) + ' ' + (b > a ? '+' : '-') + ' ' + fx(Math.abs(Math.log10(b / a)), 2) + ' = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(' + p[2] + ', ' + b + ', ' + a + ')' } });
    }
    if (kind === 'ratio') {
      const p = r.pick(gPairs), d = r.int(-90, 90) / 100;
      if (Math.abs(d) < 0.05) again();
      const pH = roundTo(p[2] + d, 2), ratio = Math.pow(10, pH - p[2]);
      return num({ prompt: 'A buffer made from ' + tex(tf(p[0])) + ' and ' + tex(tf(p[1])) + ' (' + gPk(p[2]) + ') is to have pH ' + fx(pH, 2) + '. What must the ratio ' + tex('[' + tf(p[1]) + ']/[' + tf(p[0]) + ']') + ' be?' + gSF3,
        answer: ratio, sf: 3, hints: ['Rearrange the Henderson-Hasselbalch equation: $[\\text{base}]/[\\text{acid}] = 10^{\\text{pH} - \\text{p}K_a}$.'],
        why: tex('\\dfrac{[' + tf(p[1]) + ']}{[' + tf(p[0]) + ']} = 10^{' + fx(pH, 2) + ' - ' + fx(p[2], 2) + '} = 10^{' + fx(pH - p[2], 2) + '} = ' + tsg(ratio, 3)) + '.',
        meta: { kind: kind, py: '10 ** (' + pH + ' - ' + p[2] + ')' } });
    }
    if (kind === 'after adding') {
      const p = r.pick(gPairs), nHA = r.int(10, 50) / 100, nA = r.int(10, 50) / 100, acid = r.int(0, 1) === 1, n = r.int(1, 12) / 100;
      if (n > 0.5 * Math.min(nHA, nA)) again();
      const a2 = acid ? nHA + n : nHA - n, b2 = acid ? nA - n : nA + n, pH = p[2] + Math.log10(b2 / a2);
      return num({ prompt: '$1.00\\ \\text{L}$ of a buffer contains ' + tex(fx(nHA, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[0])) + ' and ' + tex(fx(nA, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[1])) + ' (' + gPk(p[2]) + '). Find the pH after ' +
          tex(fx(n, 2) + '\\ \\text{mol}') + ' of ' + (acid ? 'HCl' : 'NaOH') + ' is added. Assume the volume does not change.' + gDP2,
        answer: pH, dp: 2, hints: [acid ? 'The added strong acid converts that many moles of the base form into the acid form.' : 'The added strong base converts that many moles of the acid form into the base form.',
          'Work out the new moles of each form, then use $\\text{pH} = \\text{p}K_a + \\log(\\text{base}/\\text{acid})$.'],
        why: 'The ' + (acid ? 'HCl' : 'NaOH') + ' turns ' + tex(fx(n, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(acid ? p[1] : p[0])) + ' into ' + tex(tf(acid ? p[0] : p[1])) + ', leaving ' + tex(fx(a2, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[0])) + ' and ' +
          tex(fx(b2, 2) + '\\ \\text{mol}') + ' of ' + tex(tf(p[1])) + '. ' + tex('\\text{pH} = ' + fx(p[2], 2) + ' + \\log\\dfrac{' + fx(b2, 2) + '}{' + fx(a2, 2) + '} = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(' + p[2] + ', ' + b2 + ', ' + a2 + ')' } });
    }
    const s = r.pick(gSalts), Ms = mm(s[3]), V = r.pick([250.0, 500.0, 1000.0]), cHA = r.pick([0.100, 0.150, 0.200, 0.250, 0.500]), d = r.int(-60, 60) / 100;
    if (Math.abs(d) < 0.05) again();
    const pH = roundTo(s[1] + d, 2), nHA = cHA * V / 1000, nA = nHA * Math.pow(10, pH - s[1]), g = nA * Ms;
    return num({ prompt: 'What mass of ' + s[2] + ' (' + tex('M = ' + fx(Ms, 3) + '\\ \\text{g/mol}') + ') must be dissolved in ' + gQ(V, 1, 'mL') + ' of ' + gM(cHA, 3) + ' ' + s[0] + ' (' + gPk(s[1]) + ') to make a buffer of pH ' + fx(pH, 2) +
        '? Assume the volume does not change.' + gSF3,
      answer: g, sf: 3, unit: 'g', hints: ['Find the ratio of base to acid the pH calls for: $10^{\\text{pH} - \\text{p}K_a}$.', 'Moles of acid are its molarity times the volume in liters; multiply by the ratio for the moles of salt.', 'Convert the moles of salt to grams.'],
      why: 'The ratio of base to acid must be ' + tex('10^{' + fx(pH, 2) + ' - ' + fx(s[1], 2) + '} = ' + tsg(Math.pow(10, pH - s[1]), 4)) + '. The acid is ' + tex(fx(cHA, 3) + ' \\times ' + fx(V / 1000, 4) + ' = ' + tsg(nHA, 4) + '\\ \\text{mol}') +
        ', so the salt is ' + tex(tsg(nHA, 4) + ' \\times ' + tsg(Math.pow(10, pH - s[1]), 4) + ' = ' + tsg(nA, 4) + '\\ \\text{mol}') + ', which is ' + tex(tsg(nA, 4) + ' \\times ' + fx(Ms, 3) + ' = ' + tsg(g, 3)) + ' g.',
      meta: { kind: kind, py: cHA + ' * ' + V + ' / 1000 * 10 ** (' + pH + ' - ' + s[1] + ') * ' + Ms } });
  };

  // C2-07 titrations
  G['C2-07'] = function (r) {
    const kind = r.pick(['analyte concentration', 'strong before', 'strong after', 'buffer region', 'half-equivalence', 'equivalence point']);
    if (kind === 'analyte concentration') {
      const ac = r.pick(gAcidBase), Va = r.pick([10.00, 20.00, 25.00]), cb = r.pick([0.1000, 0.1250, 0.2000, 0.0500]), Vb = roundTo(ac[2] * (r.int(40, 250) / 1000) * Va / cb, 2);
      if (Vb < 10 || Vb > 50) again();
      const ca = cb * Vb / (ac[2] * Va);
      return num({ prompt: 'A ' + gQ(Va, 2, 'mL') + ' sample of ' + ac[1] + ', ' + tex(tf(ac[0])) + ', needs ' + gQ(Vb, 2, 'mL') + ' of ' + tex(fx(cb, 4) + '\\ \\text{M}') + ' NaOH to neutralize it completely. Find the concentration of the acid in mol/L.' + gSF3,
        answer: ca, sf: 3, unit: 'M', hints: ['Moles of NaOH are its molarity times its volume in liters.', 'One mole of ' + ac[1] + ' reacts with ' + ac[2] + ' mole' + (ac[2] > 1 ? 's' : '') + ' of NaOH.', 'Divide the moles of acid by the volume of the sample in liters.'],
        why: tex('c = \\dfrac{' + fx(cb, 4) + ' \\times ' + fx(Vb, 2) + '}{' + (ac[2] > 1 ? ac[2] + ' \\times ' : '') + fx(Va, 2) + '} = ' + tsg(ca, 3)) + ' M.',
        meta: { kind: kind, py: cb + ' * ' + Vb + ' / (' + ac[2] + ' * ' + Va + ')' } });
    }
    const ca = r.pick([0.100, 0.150, 0.200]), Va = r.pick([20.0, 25.0, 50.0]), cb = r.pick([0.100, 0.150, 0.200]), Veq = ca * Va / cb;
    if (kind === 'strong before' || kind === 'strong after') {
      const before = kind === 'strong before', Vb = roundTo(Veq * (before ? r.int(20, 90) : r.int(110, 180)) / 100, 1);
      if (Math.abs(Vb - Veq) < 1) again();
      const ex = Math.abs(ca * Va - cb * Vb) / (Va + Vb), pH = before ? -Math.log10(ex) : 14 + Math.log10(ex);
      return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' HCl is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH after ' + gQ(Vb, 1, 'mL') + ' of NaOH has been added' + (before ? '.' : ', at ' + gDeg('25') + ' where ' + tex('\\text{pH} + \\text{pOH} = 14.00') + '.') + gDP2,
        answer: pH, dp: 2, hints: ['Find the millimoles of acid at the start and of base added, and subtract to see which is left over.', 'Divide the leftover millimoles by the total volume in mL to get its concentration.',
          before ? 'Acid is left over, so $\\text{pH} = -\\log[\\text{H}_3\\text{O}^+]$.' : 'Base is left over, so find the pOH and subtract it from 14.00.'],
        why: 'Acid: ' + tex(fx(ca, 3) + ' \\times ' + fx(Va, 1) + ' = ' + fx(ca * Va, 2) + '\\ \\text{mmol}') + '. Base: ' + tex(fx(cb, 3) + ' \\times ' + fx(Vb, 1) + ' = ' + fx(cb * Vb, 2) + '\\ \\text{mmol}') + '. The ' + (before ? 'acid' : 'base') + ' left over is ' +
          tex(fx(Math.abs(ca * Va - cb * Vb), 2) + '\\ \\text{mmol}') + ' in ' + tex(fx(Va + Vb, 1) + '\\ \\text{mL}') + ', which is ' + tex(tsg(ex, 3) + '\\ \\text{M}') + ', so ' +
          (before ? tex('\\text{pH} = ' + fx(pH, 2)) : tex('\\text{pOH} = ' + fx(-Math.log10(ex), 2)) + ' and ' + tex('\\text{pH} = ' + fx(pH, 2))) + '.',
        meta: { kind: kind, py: 'chem.titration_pH(' + ca + ', ' + Va + ', ' + cb + ', ' + Vb + ')' } });
    }
    if (kind === 'half-equivalence') {
      const Ka = gE(r.int(10, 99), -r.int(4, 10)), pH = -Math.log10(Ka);
      return num({ prompt: 'A weak monoprotic acid with ' + gKa(Ka) + ' is titrated with a strong base. Find the pH at the half-equivalence point.' + gDP2,
        answer: pH, dp: 2, hints: ['At the half-equivalence point half of the acid has been turned into its conjugate base, so their concentrations are equal.', 'When $[\\text{A}^-] = [\\text{HA}]$, $\\text{pH} = \\text{p}K_a$.'],
        why: 'At the half-equivalence point ' + tex('[\\text{A}^-] = [\\text{HA}]') + ', so ' + tex('\\text{pH} = \\text{p}K_a = -\\log(' + tsg(Ka, 2) + ') = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: '-math.log10(' + Ka + ')' } });
    }
    const a = r.pick(gAcids), Ka = a[1], pKa = -Math.log10(Ka);
    if (kind === 'buffer region') {
      const Vb = roundTo(Veq * r.int(20, 80) / 100, 1), nb = cb * Vb, na = ca * Va, pH = pKa + Math.log10(nb / (na - nb));
      if (Math.abs(CH().titrationPH(ca, Va, cb, Vb, [pKa]) - pH) > 0.004) again();      // the Henderson-Hasselbalch value must agree with the exact one
      return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' ' + a[0] + ' (' + gKa(Ka) + ') is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH after ' + gQ(Vb, 1, 'mL') + ' of NaOH has been added.' + gDP2,
        answer: pH, dp: 2, tol: 0.01, hints: ['The NaOH turns an equal amount of the acid into its conjugate base, so before the equivalence point the flask holds a buffer.', 'Find the millimoles of conjugate base made and of acid left.',
          '$\\text{pH} = \\text{p}K_a + \\log(\\text{base}/\\text{acid})$, with $\\text{p}K_a = -\\log K_a$.'],
        why: 'Acid at the start: ' + tex(fx(ca, 3) + ' \\times ' + fx(Va, 1) + ' = ' + fx(na, 2) + '\\ \\text{mmol}') + '. Base added: ' + tex(fx(cb, 3) + ' \\times ' + fx(Vb, 1) + ' = ' + fx(nb, 2) + '\\ \\text{mmol}') + ', which makes that much conjugate base and leaves ' +
          tex(fx(na - nb, 2) + '\\ \\text{mmol}') + ' of acid. ' + tex('\\text{pH} = ' + fx(pKa, 2) + ' + \\log\\dfrac{' + fx(nb, 2) + '}{' + fx(na - nb, 2) + '} = ' + fx(pH, 2)) + '.',
        meta: { kind: kind, py: 'chem.henderson_hasselbalch(-math.log10(' + Ka + '), ' + cb + ' * ' + Vb + ', ' + ca + ' * ' + Va + ' - ' + cb + ' * ' + Vb + ')' } });
    }
    const cA = ca * Va / (Va + Veq), Kb = 1.0e-14 / Ka, x = (-Kb + Math.sqrt(Kb * Kb + 4 * Kb * cA)) / 2, xa = Math.sqrt(Kb * cA), pH = 14 + Math.log10(x), pHa = 14 + Math.log10(xa);
    if (Math.abs(Veq - roundTo(Veq, 1)) > 1e-9 || !gBothDp(pH, pHa, 2, 0.01)) again();
    // an acid strong enough to leave a very weak conjugate base makes so little hydroxide that water's own share shows: leave those out
    if (Math.abs(CH().titrationPH(ca, Va, cb, Veq, [pKa]) - pH) > 0.002) again();
    return num({ prompt: gQ(Va, 1, 'mL') + ' of ' + gM(ca, 3) + ' ' + a[0] + ' (' + gKa(Ka) + ') is titrated with ' + gM(cb, 3) + ' NaOH. Find the pH at the equivalence point, at ' + gDeg('25') + ' where ' + tex('K_w = 1.0\\times10^{-14}') + '.' + gDP2,
      answer: pH, dp: 2, tol: 0.01, hints: ['At the equivalence point all of the acid has become its conjugate base, in the combined volume of the two solutions.', 'The conjugate base is a weak base with $K_b = K_w/K_a$.',
        'Find $[\\text{OH}^-] \\approx \\sqrt{K_bC}$, then the pOH, then the pH.'],
      why: 'The equivalence point comes at ' + tex(fx(Veq, 1) + '\\ \\text{mL}') + ' of NaOH, so the conjugate base has concentration ' + tex('\\dfrac{' + fx(ca, 3) + ' \\times ' + fx(Va, 1) + '}{' + fx(Va, 1) + ' + ' + fx(Veq, 1) + '} = ' + tsg(cA, 3) + '\\ \\text{M}') + '. ' +
        tex('K_b = \\dfrac{1.0\\times10^{-14}}{' + tsg(Ka, 2) + '} = ' + tsg(Kb, 2)) + ', so ' + tex('[\\text{OH}^-] \\approx \\sqrt{(' + tsg(Kb, 2) + ')(' + tsg(cA, 3) + ')} = ' + tsg(xa, 3) + '\\ \\text{M}') + ', ' + tex('\\text{pOH} = ' + fx(-Math.log10(xa), 2)) + ' and ' +
        tex('\\text{pH} = ' + fx(pHa, 2)) + '.',
      meta: { kind: kind, py: 'chem.titration_pH(' + ca + ', ' + Va + ', ' + cb + ', ' + ca + ' * ' + Va + ' / ' + cb + ', pKas=[-math.log10(' + Ka + ')])' } });
  };

  // sparingly soluble salts with the Ksp values tables give at 25 °C:
  // [formula, name, Ksp, cations per formula unit, anions per formula unit, cation, anion, a soluble salt of the anion, a soluble salt of the cation]
  const gKsp = [
    ['AgCl', 'silver chloride', 1.8e-10, 1, 1, 'Ag^+', 'Cl^-', 'NaCl', 'AgNO3'],
    ['AgBr', 'silver bromide', 5.4e-13, 1, 1, 'Ag^+', 'Br^-', 'NaBr', 'AgNO3'],
    ['BaSO4', 'barium sulfate', 1.1e-10, 1, 1, 'Ba^2+', 'SO4^2-', 'Na2SO4', 'BaCl2'],
    ['CaCO3', 'calcium carbonate', 3.4e-9, 1, 1, 'Ca^2+', 'CO3^2-', 'Na2CO3', 'CaCl2'],
    ['PbSO4', 'lead(II) sulfate', 2.5e-8, 1, 1, 'Pb^2+', 'SO4^2-', 'Na2SO4', 'Pb(NO3)2'],
    ['CaF2', 'calcium fluoride', 3.5e-11, 1, 2, 'Ca^2+', 'F^-', 'NaF', 'CaCl2'],
    ['PbI2', 'lead(II) iodide', 9.8e-9, 1, 2, 'Pb^2+', 'I^-', 'KI', 'Pb(NO3)2'],
    ['PbCl2', 'lead(II) chloride', 1.7e-5, 1, 2, 'Pb^2+', 'Cl^-', 'NaCl', 'Pb(NO3)2'],
    ['Mg(OH)2', 'magnesium hydroxide', 5.6e-12, 1, 2, 'Mg^2+', 'OH^-', 'NaOH', 'MgCl2'],
    ['Ag2CrO4', 'silver chromate', 1.1e-12, 2, 1, 'Ag^+', 'CrO4^2-', 'K2CrO4', 'AgNO3'],
    ['Ag2SO4', 'silver sulfate', 1.2e-5, 2, 1, 'Ag^+', 'SO4^2-', 'Na2SO4', 'AgNO3'],
  ];
  const gKspT = function (s) { return tex('K_{sp} = ' + tsg(s[2], 2)); };
  const gPw = function (base, n) { return n > 1 ? base + '^' + n : base; };
  // Ksp in symbols, and in terms of the molar solubility s
  const gKspSym = function (s) { return gPw('[' + tf(s[5]) + ']', s[3]) + gPw('[' + tf(s[6]) + ']', s[4]); };
  const gKspS = function (s) { return gPw('(' + (s[3] > 1 ? s[3] : '') + 's)', s[3]) + gPw('(' + (s[4] > 1 ? s[4] : '') + 's)', s[4]); };
  const gSolub = function (K, m, n) { return Math.pow(K / (Math.pow(m, m) * Math.pow(n, n)), 1 / (m + n)); };

  // C2-08 solubility equilibria
  G['C2-08'] = function (r) {
    const kind = r.pick(['Ksp from solubility', 'solubility', 'solubility of a pattern', 'common ion', 'precipitate or not', 'ion to start precipitation']);
    const two = ' Give your answer to two significant figures. Type a power of ten as, for example, 3.7e-11.';
    if (kind === 'Ksp from solubility') {
      const s = r.pick(gKsp), sol = Number(sg(gSolub(s[2], s[3], s[4]) * r.int(60, 160) / 100, 2)), K = Math.pow(s[3] * sol, s[3]) * Math.pow(s[4] * sol, s[4]);
      return num({ prompt: 'At a certain temperature the molar solubility of ' + s[1] + ', ' + tex(tf(s[0])) + ', in water is ' + gM(sol) + '. Calculate ' + tex('K_{sp}') + ' at that temperature.' + two,
        answer: K, sf: 2, hints: ['Write the dissolving equation and count the ions each formula unit gives.', 'With $s$ the molar solubility, ' + tex('[' + tf(s[5]) + '] = ' + (s[3] > 1 ? s[3] : '') + 's') + ' and ' + tex('[' + tf(s[6]) + '] = ' + (s[4] > 1 ? s[4] : '') + 's') + '.',
          tex('K_{sp} = ' + gKspSym(s)) + '.'],
        why: tex('K_{sp} = ' + gKspSym(s) + ' = ' + gKspS(s).replace(/s/g, '\\,' + tsg(sol, 2)).replace(/\((\d?)\\,/g, function (m0, d) { return '(' + (d ? d + ' \\times ' : ''); }) + ' = ' + tsg(K, 2)) + '.',
        meta: { kind: kind, py: '(' + s[3] + ' * ' + sol + ') ** ' + s[3] + ' * (' + s[4] + ' * ' + sol + ') ** ' + s[4] } });
    }
    if (kind === 'solubility' || kind === 'solubility of a pattern') {
      let m, n, K, what, cat, an;
      if (kind === 'solubility') { const s = r.pick(gKsp); m = s[3]; n = s[4]; K = s[2]; what = s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + '),'; cat = tf(s[5]); an = tf(s[6]); }
      else {
        const pt = r.pick([[1, 1, 'MX', 'M^+', 'X^-'], [1, 2, 'MX2', 'M^2+', 'X^-'], [2, 1, 'M2X', 'M^+', 'X^2-'], [1, 3, 'MX3', 'M^3+', 'X^-']]);
        m = pt[0]; n = pt[1]; K = gE(r.int(10, 99), -r.int(9, 20)); cat = tf(pt[3]); an = tf(pt[4]);
        what = 'a salt of formula ' + tex(tf(pt[2])) + ', which dissolves as ' + tex((m > 1 ? m + '\\,' : '') + cat) + ' and ' + tex((n > 1 ? n + '\\,' : '') + an) + ' and has ' + tex('K_{sp} = ' + tsg(K, 2)) + ',';
      }
      const sol = gSolub(K, m, n), coef = Math.pow(m, m) * Math.pow(n, n), pw = m + n;
      return num({ prompt: 'Find the molar solubility of ' + what + ' in pure water, in mol/L.' + two,
        answer: sol, sf: 2, unit: 'M', hints: ['With $s$ the molar solubility, ' + tex('[' + cat + '] = ' + (m > 1 ? m : '') + 's') + ' and ' + tex('[' + an + '] = ' + (n > 1 ? n : '') + 's') + '.',
          'Put those into the $K_{sp}$ expression: ' + tex('K_{sp} = ' + (coef > 1 ? coef : '') + 's^' + pw) + '.', 'Solve for $s$ with a ' + ['', '', 'square', 'cube', 'fourth'][pw] + ' root.'],
        why: tex('K_{sp} = ' + gPw('(' + (m > 1 ? m : '') + 's)', m) + gPw('(' + (n > 1 ? n : '') + 's)', n) + ' = ' + (coef > 1 ? coef : '') + 's^' + pw) + ', so ' +
          tex('s = ' + (pw === 2 ? '\\sqrt{' : '\\sqrt[' + pw + ']{') + (coef > 1 ? '\\dfrac{' + tsg(K, 2) + '}{' + coef + '}' : tsg(K, 2)) + '} = ' + tsg(sol, 2)) + ' M.',
        meta: { kind: kind, py: 'chem.ksp_solubility(' + K + ', ' + m + ', ' + n + ')' } });
    }
    if (kind === 'common ion') {
      const s = r.pick(gKsp), m = s[3], n = s[4], c = r.pick([0.010, 0.020, 0.050, 0.10, 0.20, 0.50]);
      // the anion is already there at concentration c; what dissolves adds a negligible amount to it
      const sol = m === 1 ? s[2] / Math.pow(c, n) : Math.sqrt(s[2] / (4 * c));
      if (sol > 0.002 * c) again();
      const expr = m === 1 ? (n === 1 ? '\\dfrac{' + tsg(s[2], 2) + '}{' + tsg(c, 2) + '}' : '\\dfrac{' + tsg(s[2], 2) + '}{(' + tsg(c, 2) + ')^2}') : '\\sqrt{\\dfrac{' + tsg(s[2], 2) + '}{4(' + tsg(c, 2) + ')}}';
      const balance = m === 1 ? tex('(s)(' + tsg(c, 2) + ')' + (n > 1 ? '^2' : '') + ' = ' + tsg(s[2], 2)) : tex('(2s)^2(' + tsg(c, 2) + ') = ' + tsg(s[2], 2));
      return num({ prompt: 'Find the molar solubility of ' + s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + '), in ' + gM(c) + ' ' + tex(tf(s[7])) + '.' + two,
        answer: sol, sf: 2, unit: 'M', hints: ['The solution already holds ' + tex(tf(s[6])) + ' at ' + gM(c) + ', far more than the salt adds, so take ' + tex('[' + tf(s[6]) + '] = ' + tsg(c, 2)) + '.',
          'With $s$ the molar solubility, ' + tex('[' + tf(s[5]) + '] = ' + (m > 1 ? m : '') + 's') + '. Put both into ' + tex('K_{sp} = ' + gKspSym(s)) + ' and solve for $s$.'],
        why: balance + ', so ' + tex('s = ' + expr + ' = ' + tsg(sol, 2)) + ' M. The common ion makes the salt far less soluble than in pure water, where ' + tex('s = ' + tsg(gSolub(s[2], m, n), 2)) + ' M.',
        meta: { kind: kind, py: 'chem.ksp_solubility(' + s[2] + ', ' + m + ', ' + n + ', common_anion=' + c + ')' } });
    }
    if (kind === 'precipitate or not') {
      const s = r.pick(gKsp), m = s[3], n = s[4], sT = gSolub(s[2], m, n), V1 = r.pick([25.0, 50.0, 100.0]), V2 = r.pick([25.0, 50.0, 100.0]);
      const c1 = Number(sg(sT * m * r.pick([0.2, 0.5, 2, 5, 20, 100]), 2)), c2 = Number(sg(sT * n * r.pick([0.2, 0.5, 2, 5, 20, 100]), 2));
      if (c1 > 0.5 || c2 > 0.5) again();
      const cat = c1 * V1 / (V1 + V2), an = c2 * V2 / (V1 + V2), Q = Math.pow(cat, m) * Math.pow(an, n);
      if (Math.abs(Math.log10(Q / s[2])) < 0.4) again();
      const forms = Q > s[2];
      const opts = ['$Q > K_{sp}$, so a precipitate forms.', '$Q < K_{sp}$, so no precipitate forms.', '$Q > K_{sp}$, so no precipitate forms.', '$Q < K_{sp}$, so a precipitate forms.'];
      const right = forms ? opts[0] : opts[1];
      return mc(r, { prompt: gQ(V1, 1, 'mL') + ' of ' + gM(c1) + ' ' + tex(tf(s[8])) + ' is mixed with ' + gQ(V2, 1, 'mL') + ' of ' + gM(c2) + ' ' + tex(tf(s[7])) + '. For ' + s[1] + ', ' + tex(tf(s[0])) + ', ' + gKspT(s) + '. What happens?',
        right: right, wrong: opts.filter(function (o) { return o !== right; }),
        hints: ['Mixing dilutes both solutions: find each ion concentration in the combined volume first.', 'Work out ' + tex('Q = ' + gKspSym(s)) + ' with those concentrations and compare it with $K_{sp}$.'],
        why: 'After mixing, ' + tex('[' + tf(s[5]) + '] = \\dfrac{' + tsg(c1, 2) + ' \\times ' + fx(V1, 1) + '}{' + fx(V1 + V2, 1) + '} = ' + tsg(cat, 2) + '\\ \\text{M}') + ' and ' +
          tex('[' + tf(s[6]) + '] = \\dfrac{' + tsg(c2, 2) + ' \\times ' + fx(V2, 1) + '}{' + fx(V1 + V2, 1) + '} = ' + tsg(an, 2) + '\\ \\text{M}') + '. ' + tex('Q = ' + gKspSym(s) + ' = ' + tsg(Q, 2)) + ', which is ' + (forms ? 'greater' : 'less') + ' than ' + gKspT(s) +
          ', so ' + (forms ? 'the solution holds more ions than it can keep and ' + s[1] + ' precipitates.' : 'the solution is not saturated and nothing precipitates.'),
        meta: { kind: kind, q: Q, k: s[2] } });
    }
    const s = r.pick(gKsp), m = s[3], n = s[4], c = gE(r.int(10, 99), -r.int(3, 5));
    // one ion is given; find the concentration of the other that just reaches Ksp
    const givenCat = m === 1, need = givenCat ? Math.pow(s[2] / c, 1 / n) : Math.sqrt(s[2] / c);
    if (need > 0.5 || need < 1e-12) again();
    const gv = givenCat ? s[5] : s[6], fd = givenCat ? s[6] : s[5], pw = givenCat ? n : m;
    return num({ prompt: 'A solution has ' + tex('[' + tf(gv) + '] = ' + tsg(c, 2) + '\\ \\text{M}') + '. What concentration of ' + tex(tf(fd)) + ', in mol/L, is just enough to start the precipitation of ' + s[1] + ', ' + tex(tf(s[0])) + ' (' + gKspT(s) + ')?' + two,
      answer: need, sf: 2, unit: 'M', hints: ['Precipitation starts when the ion product just reaches $K_{sp}$.', 'Set ' + tex(gKspSym(s) + ' = K_{sp}') + ' and solve for ' + tex('[' + tf(fd) + ']') + '.'],
      why: tex(gPw('[' + tf(fd) + ']', pw) + ' = \\dfrac{' + tsg(s[2], 2) + '}{' + tsg(c, 2) + '} = ' + tsg(s[2] / c, 3)) + (pw > 1 ? ', so ' + tex('[' + tf(fd) + '] = \\sqrt{' + tsg(s[2] / c, 3) + '} = ' + tsg(need, 2)) + ' M.' : ', so ' + tex('[' + tf(fd) + '] = ' + tsg(need, 2)) + ' M.'),
      meta: { kind: kind, py: '(' + s[2] + ' / ' + c + ') ** (1 / ' + pw + ')' } });
  };
