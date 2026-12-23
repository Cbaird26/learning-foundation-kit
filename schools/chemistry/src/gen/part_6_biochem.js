  // ---------- biochemistry (C16): amino acids, enzyme kinetics and inhibition ----------
  // amino acids with the pKa values biochemistry tables give: [name, alpha-carboxyl, alpha-amino, side chain, 'acid' or 'base' for the side chain]
  const gAA = [['glycine', 2.34, 9.60], ['alanine', 2.34, 9.69], ['valine', 2.32, 9.62], ['leucine', 2.36, 9.60], ['isoleucine', 2.36, 9.68], ['serine', 2.21, 9.15], ['threonine', 2.11, 9.62], ['phenylalanine', 1.83, 9.13],
    ['methionine', 2.28, 9.21], ['proline', 1.99, 10.96], ['asparagine', 2.02, 8.80], ['glutamine', 2.17, 9.13], ['tryptophan', 2.38, 9.39],
    ['aspartic acid', 1.88, 9.60, 3.65, 'acid'], ['glutamic acid', 2.19, 9.67, 4.25, 'acid'], ['histidine', 1.82, 9.17, 6.00, 'base'], ['lysine', 2.18, 8.95, 10.53, 'base'], ['arginine', 2.17, 9.04, 12.48, 'base']];
  // ionizable side chains: [group, amino acid, pKa, charge of the protonated form]
  const gSideChains = [['imidazole side chain', 'histidine', 6.00, 1], ['thiol side chain', 'cysteine', 8.18, 0], ['amino side chain', 'lysine', 10.53, 1], ['phenol side chain', 'tyrosine', 10.07, 0],
    ['carboxyl side chain', 'glutamic acid', 4.25, 0], ['carboxyl side chain', 'aspartic acid', 3.65, 0]];
  const gPKs = function (a) { return fx(a[1], 2) + ' (alpha-carboxyl)' + (a[3] != null ? ', ' : ' and ') + fx(a[2], 2) + ' (alpha-amino)' + (a[3] != null ? ' and ' + fx(a[3], 2) + ' (side chain)' : ''); };
  const gChargeTex = function (z) { return z === 0 ? '$0$' : '$' + (z > 0 ? '+' : '-') + Math.abs(z) + '$'; };

  // C16-01 amino acids and protein structure
  G['C16-01'] = function (r) {
    const kind = r.pick(['isoelectric point', 'isoelectric point', 'net charge', 'ratio of forms', 'fraction protonated']);
    if (kind === 'isoelectric point') {
      const a = r.pick(gAA), lo = a[4] === 'base' ? a[2] : a[1], hi = a[4] === 'acid' ? a[3] : a[4] === 'base' ? a[3] : a[2], pI = (lo + hi) / 2;
      const why = a[4] === 'acid' ? 'The form with no net charge has one carboxyl group ionized. It lies between the two carboxyl pKa values, so' : a[4] === 'base' ? 'The form with no net charge has lost the proton of its alpha-carboxyl group and one more. It lies between the two highest pKa values, so'
        : 'With no ionizable side chain, the form with no net charge (the zwitterion) lies between the two pKa values, so';
      return num({ prompt: gCap(a[0]) + ' has pKa values of ' + gPKs(a) + '. What is its isoelectric point?' + gDP2,
        answer: pI, dp: 2, hints: ['The isoelectric point is the average of the two pKa values on either side of the form with no net charge.',
          a[4] === 'acid' ? 'An acidic amino acid has no net charge when just one of its two carboxyl groups is ionized.' : a[4] === 'base' ? 'A basic amino acid has no net charge only after its alpha-carboxyl group and one of its two positive groups have lost a proton.'
            : 'With no ionizable side chain, average the alpha-carboxyl and alpha-amino pKa values.'],
        why: why + ' ' + tex('\\text{pI} = \\dfrac{' + fx(lo, 2) + ' + ' + fx(hi, 2) + '}{2} = ' + fx(pI, 2)) + '.',
        meta: { kind: kind + (a[4] ? ' ' + a[4] : ''), py: 'chem.isoelectric_point([(' + a[1] + ', 0), (' + a[2] + ', 1)' + (a[3] != null ? ', (' + a[3] + ', ' + (a[4] === 'base' ? 1 : 0) + ')' : '') + '])' } });
    }
    if (kind === 'net charge') {
      const a = r.pick(gAA), pH = r.pick([1.0, 3.0, 5.0, 7.0, 8.0, 11.0, 13.0]), pks = [a[1], a[2]].concat(a[3] != null ? [a[3]] : []);
      if (pks.some(function (p) { return Math.abs(p - pH) < 1.2; })) again();
      const z = (pH > a[1] ? -1 : 0) + (pH < a[2] ? 1 : 0) + (a[4] === 'acid' ? (pH > a[3] ? -1 : 0) : a[4] === 'base' ? (pH < a[3] ? 1 : 0) : 0);
      const others = r.shuffle([-2, -1, 0, 1, 2].filter(function (v) { return v !== z; })).slice(0, 3);
      const parts = ['the alpha-carboxyl group is ' + (pH > a[1] ? 'ionized ($-1$)' : 'protonated ($0$)'), 'the alpha-amino group is ' + (pH < a[2] ? 'protonated ($+1$)' : 'neutral ($0$)')];
      if (a[4] === 'acid') parts.push('the side-chain carboxyl group is ' + (pH > a[3] ? 'ionized ($-1$)' : 'protonated ($0$)'));
      if (a[4] === 'base') parts.push('the side chain is ' + (pH < a[3] ? 'protonated ($+1$)' : 'neutral ($0$)'));
      return mc(r, { prompt: gCap(a[0]) + ' has pKa values of ' + gPKs(a) + '. What is the net charge of its main form at pH ' + fx(pH, 1) + '?',
        right: gChargeTex(z), wrong: others.map(gChargeTex),
        hints: ['Take each ionizable group in turn: below its pKa it holds its proton, above its pKa it has lost it.', 'A carboxyl group is 0 with its proton and $-1$ without. An amino group is $+1$ with its proton and 0 without.'],
        why: 'At pH ' + fx(pH, 1) + ' ' + gList(parts) + '. The net charge is ' + gChargeTex(z) + '.',
        meta: { kind: kind } });
    }
    if (kind === 'ratio of forms') {
      const a = r.pick(gAA), carboxyl = r.int(0, 1) === 1, pK = carboxyl ? a[1] : a[2], d = r.int(-150, 150) / 100;
      if (Math.abs(d) < 0.1) again();
      const pH = roundTo(pK + d, 2), ratio = Math.pow(10, pH - pK);
      const top = carboxyl ? '[\\text{COO}^-]' : '[\\text{NH}_2]', bot = carboxyl ? '[\\text{COOH}]' : '[\\text{NH}_3^+]';
      return num({ prompt: 'The alpha-' + (carboxyl ? 'carboxyl' : 'amino') + ' group of ' + a[0] + ' has a pKa of ' + fx(pK, 2) + '. At pH ' + fx(pH, 2) + ', what is the ratio ' + tex(top + '/' + bot) + '?' + gSF3 + gSci(ratio, 3),
        answer: ratio, sf: 3, hints: ['Use the Henderson-Hasselbalch equation: $\\text{pH} = \\text{p}K_a + \\log([\\text{base}]/[\\text{acid}])$.', 'The ratio is $10^{\\text{pH} - \\text{p}K_a}$.'],
        why: tex('\\dfrac{' + top + '}{' + bot + '} = 10^{' + fx(pH, 2) + ' - ' + fx(pK, 2) + '} = 10^{' + fx(pH - pK, 2) + '} = ' + tsg(ratio, 3)) + '.',
        meta: { kind: kind, py: '10 ** (' + pH + ' - ' + pK + ')' } });
    }
    const s = r.pick(gSideChains), d = r.int(-150, 150) / 100, pH = roundTo(s[2] + d, 1);
    if (Math.abs(pH - s[2]) < 0.05) again();
    const f = 1 / (1 + Math.pow(10, pH - s[2]));
    return num({ prompt: 'The ' + s[0] + ' of ' + s[1] + ' has a pKa of about ' + fx(s[2], 2) + '. What fraction of these side chains is protonated at pH ' + fx(pH, 1) + '? Give your answer as a decimal to three decimal places.',
      answer: f, dp: 3, hints: ['The ratio of deprotonated to protonated forms is $10^{\\text{pH} - \\text{p}K_a}$.', 'The fraction protonated is $\\dfrac{1}{1 + 10^{\\text{pH} - \\text{p}K_a}}$.'],
      why: tex('10^{' + fx(pH, 1) + ' - ' + fx(s[2], 2) + '} = ' + tsg(Math.pow(10, pH - s[2]), 3)) + ', so the fraction protonated is ' + tex('\\dfrac{1}{1 + ' + tsg(Math.pow(10, pH - s[2]), 3) + '} = ' + fx(f, 3)) + '. ' +
        (pH < s[2] ? 'Below the pKa more than half is protonated.' : 'Above the pKa less than half is protonated.'),
      meta: { kind: kind, py: '1 / (1 + 10 ** (' + pH + ' - ' + s[2] + '))' } });
  };

  const gUmol = '\\ \\mu\\text{mol/min}', gmM = '\\ \\text{mM}';

  // C16-03 enzyme kinetics
  G['C16-03'] = function (r) {
    const kind = r.pick(['velocity', 'substrate for a fraction', 'turnover number', 'maximum velocity', 'catalytic efficiency']);
    const Km = r.pick([0.20, 0.50, 1.0, 1.5, 2.0, 2.5, 4.0, 5.0, 8.0, 10, 12, 20]), Vmax = r.int(4, 100) * 5;
    if (kind === 'velocity' || kind === 'maximum velocity') {
      const S = roundTo(Km * r.pick([0.2, 0.25, 0.5, 1.5, 2, 3, 4, 5, 9]), 2), v = Vmax * S / (Km + S);
      if (kind === 'velocity') {
        return num({ prompt: 'An enzyme has ' + tex('V_\\text{max} = ' + Vmax + gUmol) + ' and ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. Find the velocity at ' + tex('[S] = ' + tsg(S, 2) + gmM) + ', in μmol/min.' + gSF3,
          answer: v, sf: 3, unit: 'μmol/min', hints: ['Use the Michaelis-Menten equation: $v = \\dfrac{V_\\text{max}[S]}{K_m + [S]}$.', 'Keep $K_m$ and $[S]$ in the same unit.'],
          why: tex('v = \\dfrac{' + Vmax + ' \\times ' + tsg(S, 2) + '}{' + tsg(Km, 2) + ' + ' + tsg(S, 2) + '} = ' + tsg(v, 3)) + ' μmol/min, which is ' + fx(100 * v / Vmax, 0) + '% of $V_\\text{max}$.',
          meta: { kind: kind, py: 'chem.michaelis_menten(' + S + ', ' + Vmax + ', ' + Km + ')' } });
      }
      const vp = Number(sg(v, 3)), Vm = vp * (Km + S) / S;
      return num({ prompt: 'An enzyme with ' + tex('K_m = ' + tsg(Km, 2) + gmM) + ' has a velocity of ' + tex(tsg(vp, 3) + gUmol) + ' at ' + tex('[S] = ' + tsg(S, 2) + gmM) + '. Find ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
        answer: Vm, sf: 3, unit: 'μmol/min', hints: ['Rearrange the Michaelis-Menten equation for $V_\\text{max}$.', '$V_\\text{max} = v\\,\\dfrac{K_m + [S]}{[S]}$.'],
        why: tex('V_\\text{max} = ' + tsg(vp, 3) + ' \\times \\dfrac{' + tsg(Km, 2) + ' + ' + tsg(S, 2) + '}{' + tsg(S, 2) + '} = ' + tsg(Vm, 3)) + ' μmol/min.',
        meta: { kind: kind, py: vp + ' * (' + Km + ' + ' + S + ') / ' + S } });
    }
    if (kind === 'substrate for a fraction') {
      const pct = r.pick([10, 20, 25, 40, 60, 75, 80, 90, 95]), f = pct / 100, S = f * Km / (1 - f);
      return num({ prompt: 'An enzyme has ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. What substrate concentration, in mM, gives ' + pct + '% of ' + tex('V_\\text{max}') + '?' + gSF3,
        answer: S, sf: 3, unit: 'mM', hints: ['Set $v/V_\\text{max} = \\dfrac{[S]}{K_m + [S]}$ equal to the fraction wanted.', 'Solving for $[S]$ gives $[S] = \\dfrac{f}{1 - f}K_m$.'],
        why: tex('[S] = \\dfrac{' + fx(f, 2) + '}{1 - ' + fx(f, 2) + '} \\times ' + tsg(Km, 2) + ' = ' + tsg(S, 3)) + ' mM. At $[S] = K_m$ the velocity is exactly half of $V_\\text{max}$.',
        meta: { kind: kind, py: pct + ' / 100 / (1 - ' + pct + ' / 100) * ' + Km } });
    }
    if (kind === 'turnover number') {
      const Vm = r.int(2, 180) * 5, Et = r.pick([0.010, 0.020, 0.050, 0.10, 0.25, 0.40, 0.50, 1.0, 2.0]), kcat = Vm / Et;
      return num({ prompt: 'At saturating substrate a reaction runs at ' + tex('V_\\text{max} = ' + Vm + '\\ \\mu\\text{M/s}') + ' with a total enzyme concentration of ' + tex(tsg(Et, 2) + '\\ \\mu\\text{M}') + '. Find ' + tex('k_\\text{cat}') + ' in ' + tex('\\text{s}^{-1}') + '.' + gSF3 + gSci(kcat, 3),
        answer: kcat, sf: 3, unit: 's^-1', hints: ['At saturation every enzyme molecule is working, so $V_\\text{max} = k_\\text{cat}[E]_t$.', 'Divide $V_\\text{max}$ by the total enzyme concentration, in the same concentration unit.'],
        why: tex('k_\\text{cat} = \\dfrac{V_\\text{max}}{[E]_t} = \\dfrac{' + Vm + '}{' + tsg(Et, 2) + '} = ' + tsg(kcat, 3) + '\\ \\text{s}^{-1}') + ': each enzyme molecule turns over that many substrate molecules every second.',
        meta: { kind: kind, py: Vm + ' / ' + Et } });
    }
    const kcat = r.pick([1.5, 12, 40, 150, 400, 1000, 2500, 14000]), KmU = r.pick([2.0, 5.0, 12, 25, 40, 95, 150, 400, 2500]), eff = kcat / (KmU * 1e-6);
    return num({ prompt: 'An enzyme has ' + tex('k_\\text{cat} = ' + kcat + '\\ \\text{s}^{-1}') + ' and ' + tex('K_m = ' + tsg(KmU, 2) + '\\ \\mu\\text{M}') + '. Find its catalytic efficiency, ' + tex('k_\\text{cat}/K_m') + ', in ' + tex('\\text{M}^{-1}\\text{s}^{-1}') +
        '.' + gSF2 + ' Type a power of ten as, for example, 1.6e7.',
      answer: eff, sf: 2, unit: 'M^-1 s^-1', hints: ['Convert $K_m$ from μM to M first: $1\\ \\mu\\text{M} = 10^{-6}\\ \\text{M}$.', 'Then divide $k_\\text{cat}$ by $K_m$.'],
      why: tex('\\dfrac{k_\\text{cat}}{K_m} = \\dfrac{' + kcat + '}{' + tsg(KmU * 1e-6, 2) + '} = ' + tsg(eff, 2) + '\\ \\text{M}^{-1}\\text{s}^{-1}') + '. Values near ' + tex('10^8') + ' to ' + tex('10^9') + ' mean the enzyme is limited only by how fast substrate can diffuse to it.',
      meta: { kind: kind, py: kcat + ' / (' + KmU + ' * 1e-6)' } });
  };

  const gLBx = '\\ \\text{mM}^{-1}', gLBy = '\\ \\text{min}/\\mu\\text{mol}';
  // how a Lineweaver-Burk line changes, and what that means
  const gInhib = [['Competitive inhibitor', 'has the same y-intercept as the control but a steeper slope', 'The y-intercept, $1/V_\\text{max}$, is unchanged, so $V_\\text{max}$ is unchanged; the steeper slope means a higher apparent $K_m$. More substrate can outcompete the inhibitor.'],
    ['Competitive inhibitor', 'crosses the y-axis at the same point as the control, and crosses the x-axis closer to the origin', 'The same y-intercept means the same $V_\\text{max}$. An x-intercept, $-1/K_m$, closer to zero means a higher apparent $K_m$.'],
    ['Uncompetitive inhibitor', 'is parallel to the control line and lies above it', 'A parallel line has the same slope, $K_m/V_\\text{max}$, with a higher y-intercept: $V_\\text{max}$ and the apparent $K_m$ fall by the same factor. The inhibitor binds only the enzyme-substrate complex.'],
    ['Uncompetitive inhibitor', 'has the same slope as the control but a higher y-intercept and an x-intercept farther from the origin', 'The same slope with a higher y-intercept means $V_\\text{max}$ and the apparent $K_m$ both fall by the same factor.'],
    ['Pure noncompetitive inhibitor', 'crosses the x-axis at the same point as the control but has a higher y-intercept', 'The same x-intercept, $-1/K_m$, means $K_m$ is unchanged; the higher y-intercept means a lower $V_\\text{max}$. More substrate cannot restore the velocity.'],
    ['Pure noncompetitive inhibitor', 'has a steeper slope and a higher y-intercept than the control, and the two lines meet on the x-axis', 'Lines that meet on the x-axis share $-1/K_m$, so $K_m$ is unchanged, while the higher y-intercept means a lower $V_\\text{max}$.'],
    ['Not an inhibitor: the velocity has gone up', 'crosses the x-axis at the same point as the control but has a lower y-intercept', 'A lower y-intercept, $1/V_\\text{max}$, means a higher $V_\\text{max}$: the compound speeds the enzyme up, so it is an activator and not an inhibitor.']];

  // C16-04 enzyme regulation and inhibition
  G['C16-04'] = function (r) {
    const kind = r.pick(['Vmax from the intercept', 'Km from the intercept', 'Km from two points', 'apparent Km', 'apparent Vmax', 'kind of inhibitor']);
    if (kind === 'kind of inhibitor') {
      const s = r.pick(gInhib), names = ['Competitive inhibitor', 'Uncompetitive inhibitor', 'Pure noncompetitive inhibitor', 'Not an inhibitor: the velocity has gone up'];
      return mc(r, { prompt: 'A compound is added to an enzyme assay. On a Lineweaver-Burk plot, the new line ' + s[1] + '. What is the compound?',
        right: s[0], wrong: names.filter(function (n) { return n !== s[0]; }),
        hints: ['The y-intercept is $1/V_\\text{max}$ and the x-intercept is $-1/K_m$.', 'Decide what has happened to $V_\\text{max}$ and to the apparent $K_m$, then match the pattern.'],
        why: s[2], meta: { kind: kind + ': ' + s[0] } });
    }
    if (kind === 'Vmax from the intercept') {
      const Vm = r.pick([20, 25, 40, 50, 80, 100, 125, 200, 250, 400, 500]), b = 1 / Vm;
      return num({ prompt: 'A Lineweaver-Burk plot crosses the y-axis at ' + tex(gMin(b) + gLBy) + '. Find ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
        answer: Vm, sf: 3, unit: 'μmol/min', hints: ['The y-intercept of a Lineweaver-Burk plot is $1/V_\\text{max}$.'],
        why: tex('V_\\text{max} = \\dfrac{1}{' + gMin(b) + '} = ' + tsg(Vm, 3)) + ' μmol/min.',
        meta: { kind: kind, py: '1 / ' + b } });
    }
    if (kind === 'Km from the intercept') {
      const Km = r.pick([0.20, 0.25, 0.40, 0.50, 0.80, 1.0, 1.25, 2.0, 2.5, 4.0, 5.0, 8.0, 10]), x = -1 / Km;
      return num({ prompt: 'A Lineweaver-Burk line crosses the x-axis at ' + tex('-' + gMin(1 / Km) + gLBx) + '. Find ' + tex('K_m') + ' in mM.' + gSF3,
        answer: Km, sf: 3, unit: 'mM', hints: ['The x-intercept of a Lineweaver-Burk plot is $-1/K_m$.'],
        why: tex('K_m = \\dfrac{-1}{-' + gMin(1 / Km) + '} = ' + tsg(Km, 3)) + ' mM.',
        meta: { kind: kind, py: '-1 / ' + x } });
    }
    if (kind === 'Km from two points') {
      const Vm = r.pick([20, 25, 40, 50, 100, 200]), Km = r.pick([0.50, 1.0, 2.0, 2.5, 4.0, 5.0, 10]), xs = r.shuffle([0.10, 0.20, 0.25, 0.40, 0.50, 0.80, 1.0]).slice(0, 2).sort(function (p, q) { return p - q; });
      const ys = xs.map(function (x) { return Number(((Km * x + 1) / Vm).toPrecision(8)); });
      if (ys.some(function (y) { return String(y).length > 7; })) again();
      const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]), icpt = ys[0] - slope * xs[0], found = slope / icpt;
      return num({ prompt: 'A Lineweaver-Burk line passes through ' + tex('(1/[S],\\ 1/v) = (' + xs[0] + ',\\ ' + ys[0] + ')') + ' and ' + tex('(' + xs[1] + ',\\ ' + ys[1] + ')') + ', with ' + tex('[S]') + ' in mM and ' + tex('v') + ' in μmol/min. Find ' + tex('K_m') + ' in mM.' + gSF3,
        answer: found, sf: 3, unit: 'mM', hints: ['Find the slope of the line from the two points.', 'Find the y-intercept from the slope and one point: it equals $1/V_\\text{max}$.', 'The slope is $K_m/V_\\text{max}$, so $K_m$ is the slope divided by the y-intercept.'],
        why: 'Slope: ' + tex('\\dfrac{' + ys[1] + ' - ' + ys[0] + '}{' + xs[1] + ' - ' + xs[0] + '} = ' + tsg(slope, 3)) + '. Intercept: ' + tex(ys[0] + ' - ' + tsg(slope, 3) + ' \\times ' + xs[0] + ' = ' + tsg(icpt, 3)) + '. ' +
          tex('K_m = \\dfrac{' + tsg(slope, 3) + '}{' + tsg(icpt, 3) + '} = ' + tsg(found, 3)) + ' mM, and ' + tex('V_\\text{max} = 1/' + tsg(icpt, 3) + ' = ' + tsg(1 / icpt, 3)) + ' μmol/min.',
        meta: { kind: kind, py: '(lambda s: s / (' + ys[0] + ' - s * ' + xs[0] + '))((' + ys[1] + ' - ' + ys[0] + ') / (' + xs[1] + ' - ' + xs[0] + '))' } });
    }
    const I = r.pick([1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0, 10, 15, 20]), Ki = r.pick([0.50, 1.0, 2.0, 2.5, 4.0, 5.0, 10]), factor = 1 + I / Ki;
    if (kind === 'apparent Km') {
      const Km = r.pick([0.20, 0.50, 1.0, 1.5, 2.0, 2.5, 4.0, 5.0, 8.0]), app = Km * factor;
      return num({ prompt: 'An enzyme has ' + tex('K_m = ' + tsg(Km, 2) + gmM) + '. A competitive inhibitor is present at ' + tex(tsg(I, 2) + '\\ \\mu\\text{M}') + ' and has ' + tex('K_i = ' + tsg(Ki, 2) + '\\ \\mu\\text{M}') + '. Find the apparent ' + tex('K_m') + ' in mM.' + gSF3,
        answer: app, sf: 3, unit: 'mM', hints: ['A competitive inhibitor raises the apparent $K_m$ and leaves $V_\\text{max}$ alone.', 'Apparent $K_m = K_m\\left(1 + \\dfrac{[I]}{K_i}\\right)$.'],
        why: tex('K_m^\\text{app} = ' + tsg(Km, 2) + ' \\times \\left(1 + \\dfrac{' + tsg(I, 2) + '}{' + tsg(Ki, 2) + '}\\right) = ' + tsg(Km, 2) + ' \\times ' + tsg(factor, 3) + ' = ' + tsg(app, 3)) + ' mM.',
        meta: { kind: kind, py: Km + ' * (1 + ' + I + ' / ' + Ki + ')' } });
    }
    const Vm = r.int(4, 100) * 5, app = Vm / factor;
    return num({ prompt: 'An enzyme has ' + tex('V_\\text{max} = ' + Vm + gUmol) + '. A pure noncompetitive inhibitor is present at ' + tex(tsg(I, 2) + '\\ \\mu\\text{M}') + ' and has ' + tex('K_i = ' + tsg(Ki, 2) + '\\ \\mu\\text{M}') + '. Find the apparent ' + tex('V_\\text{max}') + ' in μmol/min.' + gSF3,
      answer: app, sf: 3, unit: 'μmol/min', hints: ['A pure noncompetitive inhibitor lowers $V_\\text{max}$ and leaves $K_m$ alone.', 'Apparent $V_\\text{max} = \\dfrac{V_\\text{max}}{1 + [I]/K_i}$.'],
      why: tex('V_\\text{max}^\\text{app} = \\dfrac{' + Vm + '}{1 + ' + tsg(I, 2) + '/' + tsg(Ki, 2) + '} = \\dfrac{' + Vm + '}{' + tsg(factor, 3) + '} = ' + tsg(app, 3)) + ' μmol/min.',
      meta: { kind: kind, py: Vm + ' / (1 + ' + I + ' / ' + Ki + ')' } });
  };
