  // ---------------------------------------------------------------------------------------------------------------------
  // S11, economic geology: metal in the ground and stripping ratio, oil in place and Archie's equation, net present value
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals, in text and inside math; n significant figures written out in full, in text and inside math
  const s11N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  const s11T = function (x, d) { return s11N(x, d).replace(/,/g, '{,}'); };
  const s11S = function (x, n) { const e = parts(x, n)[1], d = Math.max(0, n - 1 - e), k = Math.pow(10, Math.max(0, e - n + 1)); return s11N(k * roundTo(x / k, d), d); };
  const s11Sm = function (x, n) { return s11S(x, n).replace(/,/g, '{,}'); };
  // a number rounded to n figures; a draw is dropped when the sum as printed, step by step, would end on another figure than the exact one
  const s11K = function (x, n) { const p = parts(x, n); return Number(p[0] + 'e' + p[1]); };
  const s11Same = function (shown, exact) { if (shown !== exact) again(); };
  const s11Add = function (a) { return a.reduce(function (s, x) { return s + x; }, 0); };
  // the decimals of a range [lowest, highest, step]; a blank of a worksheet: one graded within half a unit must not stand on the edge between two roundings
  const s11Dec = function (q) { return (String(q[2]).split('.')[1] || '').length; };
  const s11Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  // deposits: [what it is, its metal, million tonnes of rock, mean grade, unit of the grade, share of the metal that the mill recovers (%)]
  const s11Bodies = [
    ['a porphyry deposit under a mountain', 'copper', [60, 480, 10], [0.36, 0.82, 0.02], '%', [82, 91, 1]],
    ['a layer of sulfides at the base of an intrusion', 'nickel', [4, 36, 1], [0.9, 2.6, 0.1], '%', [76, 87, 1]],
    ['a lens of sulfides that formed on an ancient sea floor', 'zinc', [3, 28, 1], [4.2, 11.4, 0.2], '%', [84, 92, 1]],
    ['a set of quartz veins', 'gold', [0.6, 5.8, 0.1], [4.2, 13.8, 0.2], 'g', [90, 96, 1]],
    ['a wide zone of altered volcanic rock', 'gold', [12, 95, 1], [0.7, 1.9, 0.1], 'g', [72, 90, 1]],
    ['a set of veins around an old volcano', 'silver', [2, 18, 0.5], [110, 340, 10], 'g', [84, 92, 1]]
  ];
  // open pits: [the ore, its density (t/m³), density of the waste (t/m³)]; beds under loose cover: [the bed, thickness (m), density (t/m³), cover (m), what covers it]
  const s11Pits = [['iron ore', [3.4, 4.0, 0.1], [2.5, 2.8, 0.1]], ['zinc ore', [3.2, 3.8, 0.1], [2.6, 2.8, 0.1]], ['nickel ore', [3.1, 3.5, 0.1], [2.6, 2.9, 0.1]]];
  const s11Beds = [['coal', [1.8, 8.5, 0.1], [1.30, 1.40, 0.01], [14, 75, 1], 'shale and sandstone'], ['lignite', [3, 14, 0.5], [1.20, 1.28, 0.01], [16, 80, 1], 'sand and clay'], ['phosphate rock', [2.2, 6, 0.1], [1.70, 1.90, 0.01], [6, 24, 1], 'loose sand']];
  // estimates at two cutoff grades: [metal, lower cutoffs, steps to the higher one, tonnage above the higher one (million t), between the two, grade over the higher cutoff, decimals of a grade]
  const s11Cuts = [
    ['copper', [0.20, 0.25, 0.30], [0.15, 0.20, 0.25], [60, 240, 10], [50, 260, 10], [0.12, 0.38, 0.01], 2],
    ['nickel', [0.80, 0.90, 1.00], [0.30, 0.40, 0.50], [30, 140, 10], [30, 160, 10], [0.15, 0.45, 0.01], 2],
    ['zinc', [2, 2.5, 3], [2, 2.5, 3], [8, 40, 1], [10, 44, 1], [1.5, 4.8, 0.1], 1]
  ];

  G['S11-01'] = function (r) {
    const kind = r.pick(['metal', 'stripping ratio', 'end of the pit', 'two cutoffs', 'most metal']);
    if (kind === 'metal') {
      const b = r.pick(s11Bodies), m = b[1], pct = b[4] === '%', T = r.step.apply(null, b[2]), g = r.step.apply(null, b[3]), rec = r.step.apply(null, b[5]), mill = r.int(0, 1) === 1, k = mill ? rec / 100 : 1;
      const lots = m === 'silver', M = pct ? 10 * T * g * k : (lots ? 1 : 1000) * T * g * k / 31.1035, unit = pct ? 'thousand tonnes' : (lots ? 'million' : 'thousand') + ' troy ounces', gt = fx(g, s11Dec(b[3])), per = pct ? 100 / (g * k) : 31.1035 / (g * k);
      return num({ prompt: 'Drilling has outlined an invented deposit, ' + b[0] + '. It holds ' + s11N(T, s11Dec(b[2])) + ' million tonnes of rock with a mean grade of ' + (pct ? gt + '% ' + m + '. ' : gt + ' g of ' + m + ' per tonne. A troy ounce is 31.1035 g. ') +
          (mill ? 'If all of it is mined and the mill recovers ' + rec + '% of the ' + m + ', how much ' + m + ' comes out?' : 'How much ' + m + ' is in it?') + ' Answer in ' + unit + ' to three significant figures.',
        answer: M, sf: 3, unit: unit, hints: [pct ? 'A grade in percent counts the tonnes of metal in 100 tonnes of rock.' : 'Each tonne of the rock holds ' + gt + ' g of ' + m + '. How many grams are in all of it?',
          (pct ? 'Multiply the tonnage by the grade written as a fraction' : 'Multiply the tonnage by the grade, then divide by the grams in an ounce') + (mill ? ', and keep only the share that the mill recovers.' : '.')],
        why: (pct ? 'In thousand tonnes, ' + tex(s11T(1000 * T) + ' \\times ' + fx(g / 100, s11Dec(b[3]) + 2) + (mill ? ' \\times ' + fx(k, 2) : '') + ' = ' + s11Sm(M, 3)) :
            (lots ? 'A million tonnes at 1 g per tonne hold a million grams, so in million ounces ' : 'A thousand tonnes at 1 g per tonne hold a thousand grams, so in thousand ounces ') + tex('\\dfrac{' + s11T(lots ? T : 1000 * T, lots ? 1 : 0) + ' \\times ' + gt + (mill ? ' \\times ' + fx(k, 2) : '') + '}{31.1035} = ' + s11Sm(M, 3))) + '. ' +
          (lots ? (mill ? 'Each tonne that is milled gives about ' + s11S(1 / per, 2) + ' ounces.' : 'Each tonne holds about ' + s11S(1 / per, 2) + ' ounces.') : (mill ? 'The mill has to grind about ' + s11S(per, 2) + ' tonnes of rock for each ' : 'That is one ' + (pct ? 'tonne' : 'ounce') + ' of ' + m + ' in about ' + s11S(per, 2) + ' tonnes of rock.') + (mill ? (pct ? 'tonne' : 'ounce') + ' of ' + m + '.' : '')),
        meta: { kind: kind, py: T + 'e6 * ' + g + (pct ? ' / 100 / 1e3' : ' / 31.1035 / ' + (lots ? '1e6' : '1e3')) + (mill ? ' * (1 - ' + (100 - rec) + ' / 100)' : '') } });
    }
    if (kind === 'stripping ratio') {
      if (r.int(0, 1)) {
        const p = r.pick(s11Pits), dOre = r.step.apply(null, p[1]), dw = r.step.apply(null, p[2]), Vo = r.int(6, 40), all = Vo + Math.round(Vo * r.step(0.9, 4.6, 0.1)), waste = roundTo((all - Vo) * dw, 1), ore = roundTo(Vo * dOre, 1), R = waste / ore, byVol = (all - Vo) / Vo;
        return num({ prompt: 'The plan of an invented open pit takes out ' + all + ' million m³ of rock in all, of which ' + Vo + ' million m³ are ' + p[0] + '. The ore has a density of ' + fx(dOre, 1) + ' t/m³ and the waste rock ' + fx(dw, 1) + ' t/m³. What is the stripping ratio, in tonnes of waste for each tonne of ore? Answer to three significant figures.',
          answer: R, sf: 3, unit: 't/t', hints: ['The ratio compares masses, and only the rock that is not ore counts as waste.', 'Find the volume of the waste, turn both volumes into tonnes, and divide.'],
          why: 'The waste is ' + tex('(' + all + ' - ' + Vo + ') \\times ' + fx(dw, 1) + ' = ' + fx(waste, 1)) + ' million t and the ore ' + tex(Vo + ' \\times ' + fx(dOre, 1) + ' = ' + fx(ore, 1)) + ' million t, so the ratio is ' + tex(fx(waste, 1) + '/' + fx(ore, 1) + ' = ' + sg(R, 3)) + '. In cubic meters it would look higher, ' + sg(byVol, 3) + ', because the ore is the heavier rock.',
          meta: { kind: kind, py: '(' + all + ' / ' + Vo + ' - 1) / (' + dOre + ' / ' + dw + ')' } });
      }
      const b = r.pick(s11Beds), t = r.step.apply(null, b[1]), d = r.step.apply(null, b[2]), H = r.step.apply(null, b[3]), rec = r.step(85, 95, 1), won = roundTo(t * d * rec / 100, 3), R = H / (t * d * rec / 100);
      if (R < 1.2 || R > 12) again();
      s11Same(sg(H / won, 3), sg(R, 3));
      return num({ prompt: 'On an invented plain a level bed of ' + b[0] + ' ' + fx(t, 1) + ' m thick lies under ' + H + ' m of ' + b[4] + '. The bed has a density of ' + fx(d, 2) + ' t/m³, and a surface mine gets ' + rec + '% of it out. How many cubic meters of overburden must be moved for each tonne of ' + b[0] + ' mined? Answer to three significant figures.',
        answer: R, sf: 3, unit: 'm³/t', hints: ['Look at one square meter of the plain. How much overburden stands on it, and how many tonnes of the bed lie under it?', 'Divide the thickness of the overburden by the thickness of the bed times its density times the share that is dug out.'],
        why: 'Under each square meter lie ' + tex(fx(t, 1) + ' \\times ' + fx(d, 2) + ' \\times ' + fx(rec / 100, 2) + ' = ' + fx(won, 3)) + ' t that the mine gets out, below ' + H + ' m³ of overburden, so the ratio is ' + tex(H + '/' + fx(won, 3) + ' = ' + sg(R, 3)) + ' m³ for each tonne. ' + (rec < 91 ? 'Every tonne left behind raises the ratio for the rest.' : 'Where the bed thins and the cover stays the same, the ratio climbs.'),
        meta: { kind: kind, py: H + ' * 100 / ' + rec + ' / ' + d + ' / ' + t } });
    }
    if (kind === 'end of the pit') {
      const b = r.pick(s11Beds), t = r.step.apply(null, b[1]), d = r.step.apply(null, b[2]), dip = b[0] === 'phosphate rock' ? r.step(1, 2, 0.1) : r.step(1.5, 6, 0.5), lim = b[0] === 'phosphate rock' ? r.step(1.5, 3, 0.5) : r.step(4, 12, 0.5), one = roundTo(t * d, 2), H = roundTo(lim * one, 1), x = lim * t * d / Math.tan(E().rad(dip)), ten = function (v) { return 10 * roundTo(v / 10, 0); };
      if (H > (b[0] === 'phosphate rock' ? 28 : 90) || H < 8 || x < 150 || x > 2600) again();
      s11Same(ten(H / Math.tan(E().rad(dip))), ten(x));
      return num({ prompt: 'An invented bed of ' + b[0] + ' crops out at the edge of a level plain and dips ' + fx(dip, 1) + '° under it. Measured straight down, the bed is ' + fx(t, 1) + ' m thick. It has a density of ' + fx(d, 2) + ' t/m³, and all of it can be dug out. A mine follows it down the dip and stops where one more tonne of ' + b[0] + ' would mean moving more than ' + fx(lim, 1) + ' m³ of overburden. Take its last wall as vertical. How far from the outcrop does the mine end? Answer in meters, to the nearest 10 m.',
        answer: x, near: 10, unit: 'm', hints: ['How much overburden can lie on the bed at the end of the mine? Look at one square meter there.', 'One square meter of the bed holds its thickness times its density in tonnes. The overburden is ' + tex('x\\tan\\delta') + ' thick at a distance ' + tex('x') + ' from the outcrop.'],
        why: 'One square meter of the bed holds ' + tex(fx(t, 1) + ' \\times ' + fx(d, 2) + ' = ' + fx(one, 2)) + ' t, so the overburden may be ' + tex(fx(lim, 1) + ' \\times ' + fx(one, 2) + ' = ' + fx(H, 1)) + ' m thick, and ' + tex('x = \\dfrac{' + fx(H, 1) + '}{\\tan ' + fx(dip, 1) + '^\\circ} = ' + s11T(ten(x))) + ' m. The mine as a whole moves only half as much for each tonne, because the overburden thins to nothing at the outcrop.',
        meta: { kind: kind, py: 'earth.solve(lambda x: x * math.tan(math.radians(' + dip + ')) / (' + t + ' * ' + d + ') - ' + lim + ', 0, 1e5)' } });
    }
    if (kind === 'two cutoffs') {
      const q = r.pick(s11Cuts), dec = q[6], c1 = r.pick(q[1]), c2 = roundTo(c1 + r.pick(q[2]), 2), T2 = r.step.apply(null, q[3]), Tb = r.step.apply(null, q[4]), g2 = roundTo(c2 + r.step.apply(null, q[5]), dec), T1 = T2 + Tb, g1 = roundTo((T2 * g2 + Tb * (c1 + (c2 - c1) * r.step(0.25, 0.7, 0.05))) / T1, dec);
      const M1 = roundTo(10 * T1 * g1, 0), M2 = roundTo(10 * T2 * g2, 0), Mb = M1 - M2, gb = Mb / (10 * Tb), c = function (x) { return fx(x, dec); }, gap = c2 - c1;
      if (gb < c1 + 0.12 * gap || gb > c2 - 0.12 * gap || g1 >= g2) again();
      return tb({ prompt: 'The resource of an invented ' + q[0] + ' deposit was estimated twice, with a cutoff grade of ' + c(c1) + '% and with one of ' + c(c2) + '%. The table gives the rock above each cutoff. Fill in the ' + q[0] + ' that it holds, and find the tonnage, the mean grade and the ' + q[0] + ' of the rock that lies between the two cutoffs. Give tonnages and ' + q[0] + ' as whole numbers and the grade to ' + (dec === 1 ? 'one decimal place' : 'two decimal places') + '.',
        header: ['Rock', 'Tonnage (million t)', 'Mean grade (% ' + q[0] + ')', q[0][0].toUpperCase() + q[0].slice(1) + ' (thousand t)'],
        rows: [['Above ' + c(c1) + '%', String(T1), c(g1), { v: M1, dp: 0, tol: 0.5 }], ['Above ' + c(c2) + '%', String(T2), c(g2), { v: M2, dp: 0, tol: 0.5 }], ['Between the two', { v: Tb, dp: 0, tol: 0.5 }, s11Cell(gb, dec), { v: Mb, dp: 0, tol: 0.5 }]],
        hints: ['Tonnage and metal can be added and subtracted. Grades cannot: a mean grade is always metal divided by rock.', 'One million tonnes at 1% hold 10 thousand tonnes of metal.'],
        why: 'Above ' + c(c1) + '% there are ' + tex(s11T(1000 * T1) + ' \\times ' + fx(g1 / 100, dec + 2) + ' = ' + s11T(M1)) + ' thousand t of ' + q[0] + ', above ' + c(c2) + '% ' + tex(s11T(1000 * T2) + ' \\times ' + fx(g2 / 100, dec + 2) + ' = ' + s11T(M2)) + '. The difference, ' + tex(s11T(M1) + ' - ' + s11T(M2) + ' = ' + s11T(Mb)) + ' thousand t in ' + tex(T1 + ' - ' + T2 + ' = ' + Tb) + ' million t of rock, is a grade of ' + c(gb) +
          '%. The higher cutoff gives up ' + fx(100 * Mb / M1, 0) + '% of the metal and spares the mill ' + fx(100 * Tb / T1, 0) + '% of the rock.',
        meta: { kind: kind, py: '(lambda T, g, U, h: [T * g / 0.1, U * h / 0.1, T - U, (T * g - U * h) / (T - U), (T * g - U * h) / 0.1])(' + [T1, g1, T2, g2].join(', ') + ')' } });
    }
    // a body between the others, the largest one, the richest one, and one with the most metal in the ground, half of which the mill loses. Any of the first three
    // may yield the most; when the one between loses, it has the best recovery
    const q = r.pick([['copper', 1, 1, 2, 3.6], ['nickel', 0.5, 1.25, 2, 4], ['zinc', 0.35, 5, 1, 16]]), win = r.int(0, 2), body = function (T, g, rec) { return { T: Math.max(2, Math.round(T * q[1])), g: roundTo(g * q[2], q[3]), rec: rec }; }, T0 = r.int(36, 90), g0 = r.step(0.70, 1.15, 0.01), k = r.pick([r.step(0.6, 0.85, 0.05), r.step(1.15, 1.6, 0.05)]);
    const four = [body(T0, g0, win === 0 ? r.int(85, 92) : r.int(94, 97)), body(T0 * r.step(2, 3.2, 0.1), g0 * (win === 1 ? r.step(0.5, 0.7, 0.01) : r.step(0.24, 0.38, 0.01)), r.int(83, 90)), body(T0 * [r.step(0.17, 0.3, 0.01), r.step(0.24, 0.42, 0.01), r.step(0.46, 0.66, 0.01)][win], g0 * r.step(2.2, 3.2, 0.1), r.int(87, 93))];
    const w = four[win], big = four[1], rich = four[2], lost = body(T0 * k, w.T * w.g / (q[1] * q[2] * T0) * r.step(1.12, 1.4, 0.02) / k, r.int(44, 60)), all = four.concat([lost]), held = all.map(function (x) { return 10 * x.T * x.g; }), out = all.map(function (x, i) { return held[i] * x.rec / 100; });
    if (out.some(function (x, i) { return i !== win && (x > 0.86 * out[win] || x < 0.4 * out[win]); }) || held[3] < 1.05 * Math.max(held[0], held[1], held[2]) || lost.T > 0.85 * big.T || lost.g > 0.9 * rich.g || rich.g > q[4]) again();
    const say = function (x) { return s11N(x.T) + ' million tonnes at ' + fx(x.g, q[3]) + '% ' + q[0] + ', with ' + x.rec + '% recovered'; }, about = function (i) { return 'about ' + s11S(out[i], 2) + ' thousand'; };
    const one = win === 1 ? 'The richest deposit yields ' + about(2) + ' because it is small' : 'The largest deposit yields ' + about(1) + ' because its grade is low', two = win === 0 ? 'the richest ' + about(2) + ' because it is small' : 'the one with the best recovery, ' + four[0].rec + '%, ' + about(0);
    return mc(r, { prompt: 'Four invented ' + q[0] + ' deposits have been drilled and tested. For each, the choices give the tonnage, the mean grade and the share of the ' + q[0] + ' that a mill can recover from its ore. If each deposit were mined out completely, which one would yield the most ' + q[0] + '?',
      right: say(w), wrong: all.filter(function (x) { return x !== w; }).map(say),
      hints: ['Tonnage, grade and recovery all count. None of them decides alone.', 'Multiply the three numbers for each deposit and compare the products.'],
      why: tex(s11T(1000 * w.T) + ' \\times ' + fx(w.g / 100, q[3] + 2) + ' \\times ' + fx(w.rec / 100, 2) + ' = ' + s11Sm(out[win], 2)) + ' thousand tonnes. ' + one + ', and ' + two + '. The one with ' + lost.rec + '% recovery has the most ' + q[0] + ' in the ground, ' + s11S(held[3], 2) + ' thousand tonnes, but gives up only ' + about(3) + '.',
      meta: { kind: kind } });
  };

  // traps: [what holds the oil, area (acres), thickness of reservoir rock (ft), porosity, water saturation, formation volume factor]
  const s11Traps = [
    ['a dome of river sandstone', [240, 2400, 20], [18, 90, 1], [0.17, 0.27, 0.01], [0.22, 0.42, 0.01], [1.12, 1.42, 0.01]],
    ['a buried limestone reef', [160, 1600, 20], [45, 210, 5], [0.08, 0.17, 0.01], [0.14, 0.34, 0.01], [1.15, 1.55, 0.01]],
    ['a tilted fault block of beach sandstone', [200, 1800, 20], [20, 110, 1], [0.20, 0.30, 0.01], [0.18, 0.38, 0.01], [1.10, 1.38, 0.01]],
    ['a bed of sandstone that wedges out upward into shale', [160, 1400, 20], [12, 45, 1], [0.14, 0.23, 0.01], [0.26, 0.45, 0.01], [1.10, 1.35, 0.01]]
  ];
  const s11Law = tex('S_\\mathrm{w} = \\sqrt{\\dfrac{R_\\mathrm{w}}{\\phi^2 R_\\mathrm{t}}}'), s11Oil = tex('N = \\dfrac{7{,}758\\,A h \\phi (1 - S_\\mathrm{w})}{B_\\mathrm{o}}');
  const s11Clean = ['a clean sandstone', 'a clean beach sandstone', 'a clean river sandstone'];

  G['S11-10'] = function (r) {
    const kind = r.pick(['oil in place', 'area or recovery', 'water saturation', 'wet bed', 'pay']);
    if (kind === 'oil in place' || kind === 'area or recovery') {
      const q = r.pick(s11Traps), A0 = r.step.apply(null, q[1]), h = r.step.apply(null, q[2]), p = r.step.apply(null, q[3]), Sw = r.step.apply(null, q[4]), B = r.step.apply(null, q[5]);
      const rock = 'has a porosity of ' + fx(p, 2) + ', and water fills ' + fx(100 * Sw, 0) + '% of its pores. ', barrels = 'The formation volume factor is ' + fx(B, 2) + ' barrels in the reservoir for each stock-tank barrel, and one acre-foot is 7,758 barrels. ';
      if (kind === 'oil in place') {
        const net = r.int(0, 1) === 1, ng = r.step(0.45, 0.85, 0.05), col = net ? Math.round(h / ng) : h, H = net ? col * ng : h, N = 7758 * A0 * H * p * (1 - Sw) / B / 1e6;
        if (N < 2 || N > 400) again();
        s11Same(tsg(N / H * roundTo(H, 1), 3), tsg(N, 3));
        return num({ prompt: 'The trap of an invented oil field is ' + q[0] + '. Oil lies under ' + s11N(A0) + ' acres of land. ' + (net ? 'The oil zone is ' + col + ' ft thick on average, but only ' + fx(100 * ng, 0) + '% of it is reservoir rock and the rest is tight. The reservoir rock ' : 'The reservoir rock is ' + h + ' ft thick on average, ') + rock + barrels + 'How much oil is in place? Answer in million stock-tank barrels, to three significant figures.',
          answer: N, sf: 3, unit: 'million barrels', hints: ['Start from the volume of the reservoir rock in acre-feet, then keep only the part of it that is oil.', s11Oil + ', with ' + tex('A') + ' in acres and ' + tex('h') + ' in feet of reservoir rock.'],
          why: (net ? 'The reservoir rock is ' + tex(col + ' \\times ' + fx(ng, 2) + ' = ' + fx(H, 1)) + ' ft thick. ' : '') + tex('N = \\dfrac{7{,}758 \\times ' + s11T(A0) + ' \\times ' + (net ? fx(H, 1) : h) + ' \\times ' + fx(p, 2) + ' \\times (1 - ' + fx(Sw, 2) + ')}{' + fx(B, 2) + '} = ' + tsg(N * 1e6, 3)) + ' barrels, or ' + sg(N, 3) + ' million. In the reservoir the same oil takes up ' + sg(N * B, 3) + ' million barrels: it shrinks on the way up, as gas leaves it.',
          meta: { kind: kind, py: 'earth.oil_in_place(' + A0 + ', ' + (net ? col + ' * ' + ng : h) + ', ' + p + ', ' + Sw + ', ' + B + ') / 1e6' } });
      }
      const RF = r.step(0.16, 0.42, 0.01), per = 7758 * h * p * (1 - Sw) / B, Np = Number((per * A0 * RF / 1e6).toPrecision(3)), pay = r.int(0, 1) === 1;
      if (Np < 1 || Np > 120) again();
      if (pay) {
        const A = Np * 1e6 / (per * RF);
        s11Same(s11S(s11K(Np / RF, 4) * 1e6 / s11K(per, 4), 3), s11S(A, 3));
        return num({ prompt: 'To pay for its wells, an invented discovery in ' + q[0] + ' must yield ' + s11S(Np, 3) + ' million stock-tank barrels. The reservoir rock is ' + h + ' ft thick, ' + rock + barrels + 'Fields of this kind give up ' + fx(100 * RF, 0) + '% of the oil in place. How large must the area of the oil be at least? Answer in acres, to three significant figures.',
          answer: A, sf: 3, unit: 'acres', hints: ['How much oil must be in place, if only a part of it can be brought up?', 'Solve ' + s11Oil + ' for ' + tex('A') + '.'],
          why: 'There must be ' + tex(s11S(Np, 3) + '/' + fx(RF, 2) + ' = ' + s11Sm(Np / RF, 4)) + ' million barrels in place. Each acre holds ' + tex('\\dfrac{7{,}758 \\times ' + h + ' \\times ' + fx(p, 2) + ' \\times (1 - ' + fx(Sw, 2) + ')}{' + fx(B, 2) + '} = ' + s11Sm(per, 4)) + ' barrels, so the oil must cover ' + s11S(A, 3) + ' acres, or about ' + s11S(A / 640, 2) + ' square miles of 640 acres.' ,
          meta: { kind: kind, py: Np + 'e6 / ' + RF + ' / earth.oil_in_place(1, ' + h + ', ' + p + ', ' + Sw + ', ' + B + ')' } });
      }
      const N = per * A0 / 1e6, f = 100 * Np / N;
      s11Same(sg(100 * Np / s11K(N, 4), 3), sg(f, 3));
      return num({ prompt: 'An invented oil field in ' + q[0] + ' was abandoned after it had yielded ' + s11S(Np, 3) + ' million stock-tank barrels. The oil lay under ' + s11N(A0) + ' acres of land. The reservoir rock is ' + h + ' ft thick, ' + rock.replace('water fills', 'water filled') + barrels + 'What share of the oil in place was brought up? Answer in percent, to three significant figures.',
        answer: f, sf: 3, unit: '%', hints: ['How much oil was in place at the start, in stock-tank barrels?', s11Oil + '. The share brought up is the recovery factor.'],
        why: tex('N = \\dfrac{7{,}758 \\times ' + s11T(A0) + ' \\times ' + h + ' \\times ' + fx(p, 2) + ' \\times (1 - ' + fx(Sw, 2) + ')}{' + fx(B, 2) + '} = ' + tsg(N * 1e6, 4)) + ' barrels, and ' + tex('\\dfrac{' + s11S(Np, 3) + '}{' + s11Sm(N, 4) + '} = ' + sg(f, 3) + '\\%') + '. The rest, ' + s11S(N - Np, 3) + ' million barrels, is still in the pores.',
        meta: { kind: kind, py: '100 * ' + Np + 'e6 / earth.oil_in_place(' + [A0, h, p, Sw, B].join(', ') + ')' } });
    }
    if (kind === 'water saturation') {
      const p = r.step(0.13, 0.29, 0.01), Rw = r.step(0.03, 0.12, 0.005), rw = String(Rw), bed = r.pick(s11Clean), use = "Use Archie's equation with " + tex('a = 1') + ' and ' + tex('m = n = 2') + '. ';
      if (r.int(0, 2) > 0) {
        const Rt = Number((Rw / Math.pow(p * r.step(0.2, 0.85, 0.01), 2)).toPrecision(3)), Sw = 100 * Math.sqrt(Rw / (p * p * Rt)), rt = s11S(Rt, 3), in2 = Rw / (p * p * Rt);
        if (Rt > 200 || fx(100 * Math.sqrt(roundTo(in2, 4)), 1) !== fx(Sw, 1)) again();
        return num({ prompt: 'The log of an invented well shows ' + bed + ' with a porosity of ' + fx(p, 2) + ' and a true resistivity of ' + rt + ' ohm-meters. The water in its pores has a resistivity of ' + rw + ' ohm-meters at the temperature of the bed. ' + use + 'What share of the pore space does the water fill? Answer in percent, to three significant figures.',
          answer: Sw, sf: 3, unit: '%', hints: ['Salt water conducts and oil does not. The higher the resistivity of a bed for its porosity, the less water is in it.', 'With these exponents ' + s11Law + '.'],
          why: tex('S_\\mathrm{w} = \\sqrt{\\dfrac{' + rw + '}{' + fx(p, 2) + '^2 \\times ' + s11Sm(Rt, 3) + '}} = \\sqrt{' + fx(in2, 4) + '} = ' + fx(Sw / 100, 3)) + ', or ' + fx(Sw, 1) + '%. ' + (Sw < 50 ? 'Oil or gas fills the other ' + fx(100 - Sw, 1) + '%.' : 'With this much water in the pores, a well would bring up much water with its oil, or water alone.'),
          meta: { kind: kind, py: '100 * earth.archie(' + Rw + ', ' + Rt + ', ' + p + ')' } });
      }
      const lim = r.step(35, 60, 5), R = Rw / Math.pow(p * lim / 100, 2), wet = Rw / (p * p);
      return num({ prompt: 'In an invented field ' + bed + ' has a porosity of ' + fx(p, 2) + ', and the water in its pores has a resistivity of ' + rw + ' ohm-meters. The company tests the bed only where water fills no more than ' + lim + '% of the pores. ' + use + 'What is the lowest true resistivity at which it will test? Answer in ohm-meters, to three significant figures.',
        answer: R, sf: 3, unit: 'ohm-m', hints: ['Which is higher, the resistivity of the bed full of salt water or that of the bed with oil in it?', 'Solve ' + s11Law + ' for ' + tex('R_\\mathrm{t}') + '.'],
        why: tex('R_\\mathrm{t} = \\dfrac{R_\\mathrm{w}}{\\phi^2 S_\\mathrm{w}^2} = \\dfrac{' + rw + '}{' + fx(p, 2) + '^2 \\times ' + fx(lim / 100, 2) + '^2} = ' + s11Sm(R, 3)) + ' ohm-meters. Full of water, the same bed would read ' + s11S(wet, 3) + '. A bed with less pore space would need a higher reading, so no single resistivity marks oil everywhere.',
        meta: { kind: kind, py: 'earth.solve(lambda R: 100 * earth.archie(' + Rw + ', R, ' + p + ') - ' + lim + ', ' + Rw + ', 1e4)' } });
    }
    // a resistivity as the prompt prints it and as the problem uses it, two figures
    const ohm = function (x) { return Number(x.toPrecision(2)); }, show = function (x) { return s11S(x, 2); };
    if (kind === 'wet bed') {
      const pw = r.step(0.16, 0.27, 0.01), Ro = ohm(r.step(0.03, 0.1, 0.005) / (pw * pw)), Rw = pw * pw * Ro, beds = [0, 1].map(function () { const p = r.step(0.14, 0.28, 0.01), h = r.step(14, 60, 1), Rt = ohm(Rw / Math.pow(p * r.step(0.22, 0.68, 0.01), 2)), Sw = Math.sqrt(Rw / (p * p * Rt)); return { p: p, h: h, Rt: Rt, Sw: Sw, oil: h * p * (1 - Sw) }; });
      const a = beds[0], b = beds[1], most = a.oil > b.oil ? 0 : 1, other = beds[1 - most], top = beds[most];
      const w4 = roundTo(Rw, 4), s3 = roundTo(a.Sw, 3);
      if (Math.min(a.oil, b.oil) < 1.5 || !spread([a.oil, b.oil], 0.12) || a.Rt < 2.2 * Ro || b.Rt < 2.2 * Ro || !spread([a.Rt, b.Rt], 0.1) || a.Rt > 99 || b.Rt > 99) again();
      s11Same(fx(Math.sqrt(w4 / (a.p * a.p * a.Rt)), 3), fx(a.Sw, 3));
      s11Same(fx(a.h * a.p * (1 - s3), 1), fx(a.oil, 1));
      return tb({ prompt: "The log of an invented well crosses three beds of clean sandstone with the same salt water in their pores. The lowest bed is known to hold nothing but water. Use it to find the resistivity of the water, and keep four decimals of that. Then use Archie's equation with " + tex('a = 1') + ' and ' + tex('m = n = 2') + '. For the two upper beds fill in the share of the pores that water fills, in percent, and the thickness that the oil alone would have, ' + tex('h\\phi(1 - S_\\mathrm{w})') + ', in feet. Give every number to one decimal place.',
        header: ['Bed', 'Thickness (ft)', 'Porosity', 'True resistivity (ohm-m)', 'Water saturation (%)', 'Oil alone (ft)'],
        rows: [['Upper', String(a.h), fx(a.p, 2), show(a.Rt), s11Cell(100 * a.Sw, 1, 0.1), s11Cell(a.oil, 1, 0.1)], ['Middle', String(b.h), fx(b.p, 2), show(b.Rt), s11Cell(100 * b.Sw, 1, 0.1), s11Cell(b.oil, 1, 0.1)], ['Lowest', String(r.step(12, 60, 1)), fx(pw, 2), show(Ro), '100', '0']],
        hints: ['The lowest bed tells you the resistivity of the water. There ' + tex('S_\\mathrm{w} = 1') + ', so ' + tex('R_\\mathrm{w} = \\phi^2 R_\\mathrm{t}') + '.', 'Then ' + s11Law + ' for each upper bed.'],
        why: 'From the lowest bed ' + tex('R_\\mathrm{w} = ' + fx(pw, 2) + '^2 \\times ' + show(Ro) + ' = ' + fx(Rw, 4)) + ' ohm-meters. In the upper bed ' + tex('S_\\mathrm{w} = \\sqrt{\\dfrac{' + fx(Rw, 4) + '}{' + fx(a.p, 2) + '^2 \\times ' + show(a.Rt) + '}} = ' + fx(a.Sw, 3)) + ' and the oil alone is ' + tex(a.h + ' \\times ' + fx(a.p, 2) + ' \\times ' + fx(1 - s3, 3) + ' = ' + fx(a.oil, 1)) + ' ft. In the middle bed ' + tex('S_\\mathrm{w} = ' + fx(b.Sw, 3)) + ' and the oil alone is ' + fx(b.oil, 1) + ' ft. ' +
          (top.Rt < other.Rt ? 'The bed with the lower resistivity of the two holds more oil under each acre: thickness and porosity count as well.' : 'The ' + (most === 0 ? 'upper' : 'middle') + ' bed holds more oil under each acre.'),
        meta: { kind: kind, py: '[x for h, p, R in ((' + [a.h, a.p, a.Rt].join(', ') + '), (' + [b.h, b.p, b.Rt].join(', ') + ')) for s in [earth.archie(' + pw + ' ** 2 * ' + Ro + ', R, p)] for x in (100 * s, h * p * (1 - s))]' } });
    }
    // one bed passes both limits. The others: a tight one with the highest resistivity, and two that are too wet. The bed that passes is either
    // better than both in its log or the most porous of all, with the lowest resistivity of the four
    const Rw = r.step(0.04, 0.09, 0.01), lim = r.pick([45, 50, 55]), least = r.pick([0.08, 0.10]), sat = function (x) { return 100 * Math.sqrt(Rw / (x.p * x.p * x.R)); }, low = r.int(0, 1) === 1;
    const bed = function (p, s) { return { p: p, R: ohm(Rw / Math.pow(p * s / 100, 2)) }; }, tight = bed(r.step(0.03, least - 0.03, 0.01), r.int(28, lim - 6)), thin = bed(r.step(least + 0.01, 0.13, 0.01), r.int(lim + 8, lim + 22));
    const four = low ? [bed(r.step(0.25, 0.31, 0.01), r.int(lim - 16, lim - 7)), tight, bed(r.step(0.15, 0.19, 0.01), r.int(lim + 7, lim + 18)), thin] : [bed(r.step(0.15, 0.22, 0.01), r.int(24, lim - 9)), tight, bed(r.step(0.26, 0.32, 0.01), r.int(lim + 14, 96)), thin], s = four.map(sat);
    if (s[0] > lim - 5 || s[1] > lim - 3 || s[2] < lim + 6 || s[2] > 98 || s[3] < lim + 6 || tight.R <= 1.3 * four[0].R || tight.R > 900 || !spread(four.map(function (x) { return x.R; }), 0.1) || (low && four[0].R > 0.9 * Math.min(four[2].R, thin.R))) again();
    const say = function (x) { return 'The bed with a porosity of ' + fx(x.p, 2) + ' and a resistivity of ' + show(x.R) + ' ohm-meters'; };
    return mc(r, { prompt: 'Four beds of ' + r.pick(['sandstone', 'limestone', 'dolomite']) + ' in an invented well are thick enough to test. The company counts a bed as pay if its porosity is at least ' + fx(least, 2) + ' and water fills no more than ' + lim + "% of its pores. The water in all of them has a resistivity of " + fx(Rw, 2) + " ohm-meters. Use Archie's equation with " + tex('a = 1') + ' and ' + tex('m = n = 2') + '. Which bed counts as pay?',
      right: say(four[0]), wrong: four.slice(1).map(say),
      hints: ['A high resistivity can come from oil in the pores or from a lack of pores.', 'Check the porosity against its limit, then find ' + s11Law + ' for the beds that are left.'],
      why: 'At ' + show(four[0].R) + ' ohm-meters and a porosity of ' + fx(four[0].p, 2) + ', ' + tex('S_\\mathrm{w} = \\sqrt{\\dfrac{' + fx(Rw, 2) + '}{' + fx(four[0].p, 2) + '^2 \\times ' + show(four[0].R) + '}} = ' + fx(s[0] / 100, 2)) + ', and both limits are met. The bed with the highest resistivity has a porosity of only ' + fx(four[1].p, 2) + ': it resists because it is nearly solid rock. Water fills ' + fx(s[2], 0) + '% of the pores in the bed with ' + show(four[2].R) + ' ohm-meters and ' + fx(s[3], 0) + '% in the one with ' + show(four[3].R) + '.' + (low ? ' The bed that pays has the lowest resistivity of all, because its many pores hold much water as well as oil.' : ''),
      meta: { kind: kind } });
  };

  // short projects: [what is planned, what it costs to start (million dollars), years of work]
  const s11Plans = [
    ['a small open pit on a gold vein', [12, 40, 0.5], [3, 5, 1]],
    ['a plant that washes copper out of old mine tailings', [6, 24, 0.5], [3, 5, 1]],
    ['a gravel pit beside a growing town', [1.5, 6, 0.1], [4, 5, 1]],
    ['a quarry for building stone', [2, 9, 0.1], [4, 5, 1]]
  ];
  // what is dug and sold: [the place, the product, tonnes a year, cost of digging and hauling a tonne (dollars), cost to start (million dollars), years]
  const s11Sales = [
    ['A gravel pit', 'gravel', [120, 360, 10], [5.5, 9.5, 0.25], [1.2, 4.5, 0.1], [5, 10, 1]],
    ['A quarry for building stone', 'stone', [12, 48, 2], [38, 85, 1], [1.5, 6, 0.1], [5, 10, 1]],
    ['A mine for road salt', 'salt', [150, 420, 10], [18, 32, 0.5], [6, 22, 0.5], [6, 10, 1]]
  ];
  const s11Npv = function (rate, flows) { return flows.reduce(function (s, c, t) { return s + c / Math.pow(1 + rate / 100, t); }, 0); };
  const s11M = function (x, d) { return fx(x, d).replace('-', '−'); };                            // a number in text, with a true minus sign
  const s11Num = ['zero', 'one', 'two', 'three', 'four', 'five'];

  G['S11-12'] = function (r) {
    const kind = r.pick(['net present value', 'closure fund', 'year by year', 'lowest price', 'two plans']), i = r.int(6, 14);
    if (kind === 'net present value') {
      const q = r.pick(s11Plans), I = r.step.apply(null, q[1]), n = r.step.apply(null, q[2]), C = roundTo(I / n * r.step(1.05, 1.75, 0.05), 1), X = roundTo(I * r.step(0.04, 0.16, 0.02), 1), flows = [-I], dp = I < 10 ? 2 : 1;
      for (let t = 1; t <= n; t++) flows.push(C);
      const pv = s11Npv(i, flows) + I, close = X / Math.pow(1 + i / 100, n), V = pv - close - I, plain = n * C - X - I;
      const now = [1, 2, 3, 4, 5].slice(0, n).map(function (t) { return roundTo(C / Math.pow(1 + i / 100, t), 2); });
      if (Math.abs(V) < (dp === 2 ? 0.2 : 0.95) || X < 0.1 || plain < 0.3) again();
      s11Same(fx(s11Add(now), 2), fx(pv, 2));
      s11Same(fx(roundTo(pv, 2) - roundTo(close, 2) - I, dp), fx(V, dp));
      return num({ prompt: 'An invented company plans ' + q[0] + '. It costs ' + fx(I, 1) + ' million dollars now. After all running costs it brings in ' + fx(C, 1) + ' million dollars at the end of each of the next ' + s11Num[n] + ' years. At the end of the last of them, closing and restoring the land costs ' + fx(X, 1) + ' million dollars. The company discounts at ' + i + '% a year. What is the net present value of the plan? Answer in million dollars, to ' + (dp === 1 ? 'one decimal place' : 'two decimal places') + '. It may be negative.',
        answer: V, dp: dp, tol: dp === 1 ? 0.1 : 0.01, unit: 'million dollars', hints: ['Money that comes in later is worth less now. Bring every payment back to today before you add.', 'A payment ' + tex('C') + ' at the end of year ' + tex('t') + ' is worth ' + tex('\\dfrac{C}{(1 + r)^t}') + ' today.'],
        why: 'The yearly income is worth ' + tex(now.map(function (x) { return fx(x, 2); }).join(' + ') + ' = ' + fx(pv, 2)) + ' million dollars today and the closing costs ' + tex(fx(X, 1) + '/' + fx(1 + i / 100, 2) + '^' + n + ' = ' + fx(close, 2)) + ', so ' + tex(fx(pv, 2) + ' - ' + fx(close, 2) + ' - ' + fx(I, 1) + ' = ' + fx(V, dp)) + ' million dollars. ' +
          (V > 0 ? 'The plan earns more than ' + i + '% a year on the money put into it. Without discounting its gain would look like ' + fx(plain, 1) + ' million.' : 'Without discounting the plan would seem to gain ' + fx(plain, 1) + ' million, but it does not earn ' + i + '% a year on the money put into it.'),
        meta: { kind: kind, py: 'earth.npv(' + i + ' / 100, [-' + I + '] + [' + C + '] * ' + (n - 1) + ' + [' + C + ' - ' + X + '])' } });
    }
    if (kind === 'closure fund') {
      const site = r.pick([['cover and plant its tailings', [8, 45, 0.5]], ['grade and plant the walls of its pit', [3, 30, 0.5]], ['seal a heap of waste rock that sheds acid water', [5, 36, 0.5]]]), X = r.step.apply(null, site[1]), n = r.int(8, 25), f = r.step(3, 6, 0.5), up = r.int(0, 1) === 1, g = r.step(1.5, 3.5, 0.5);
      if (up && f - g < 1) again();
      const then = up ? X * Math.pow(1 + g / 100, n) : X, need = then / Math.pow(1 + f / 100, n), F = function (x) { return fx(1 + x / 100, x % 1 ? 3 : 2); }, M = function (x) { return s11S(x, 3) + ' million'; };
      s11Same(s11S((up ? s11K(then, 4) : X) / Math.pow(1 + f / 100, n), 3), s11S(need, 3));
      return num({ prompt: 'When an invented mine closes, ' + n + ' years from now, its owner must ' + site[0] + '. ' + (up ? 'At the prices of today the work would cost ' + fx(X, 1) + ' million dollars, and the cost is expected to rise by ' + fx(g, 1) + '% a year. ' : 'The work will then cost ' + fx(X, 1) + ' million dollars. ') + 'The state asks the owner to put enough money for it into a fund today. The fund earns ' + fx(f, 1) + '% a year. How much must be put in? Answer in million dollars, to three significant figures.',
        answer: need, sf: 3, unit: 'million dollars', hints: [up ? 'Two things grow for ' + n + ' years: the cost of the work and the money in the fund.' : 'The money put in today grows until it is needed.', up ? 'Find the cost at the time of closing, then divide it by ' + tex('(1 + r)^n') + ' with the rate of the fund.' : 'After ' + tex('n') + ' years one dollar has become ' + tex('(1 + r)^n') + ' dollars. Divide the cost by that.'],
        why: (up ? 'At closing the work costs ' + tex(fx(X, 1) + ' \\times ' + F(g) + '^{' + n + '} = ' + s11Sm(then, 4)) + ' million dollars, so the fund needs ' : '') + tex('\\dfrac{' + (up ? s11Sm(then, 4) : fx(X, 1)) + '}{' + F(f) + '^{' + n + '}} = ' + s11Sm(need, 3)) + ' million dollars. ' +
          (up ? 'If the cost did not rise, ' + M(X / Math.pow(1 + f / 100, n)) + ' would do.' : 'Interest supplies the other ' + M(X - need) + '. If the fund earned only half as much, ' + M(X / Math.pow(1 + f / 200, n)) + ' would be needed, so the choice of the rate matters a great deal.'),
        meta: { kind: kind, py: X + ' * math.exp(' + n + ' * (' + (up ? 'math.log(1 + ' + g + ' / 100) - ' : '-') + 'math.log(1 + ' + f + ' / 100)))' } });
    }
    if (kind === 'year by year') {
      const q = r.pick(s11Plans.slice(0, 2)), I = r.step.apply(null, q[1]), a = roundTo(I * r.step(0.15, 0.4, 0.05), 1), b = roundTo(I * r.step(0.45, 0.8, 0.05), 1), c = roundTo(I * r.step(0.35, 0.7, 0.05), 1), z = -roundTo(I * r.step(0.05, 0.2, 0.05), 1), flows = [-I, a, b, c, z], pv = flows.map(function (x, t) { return x / Math.pow(1 + i / 100, t); }), V = pv.reduce(function (s, x) { return s + x; }, 0), plain = flows.reduce(function (s, x) { return s + x; }, 0);
      if (Math.abs(V) < 0.2 || plain < 0.2) again();
      s11Same(fx(s11Add(pv.map(function (x) { return roundTo(x, 2); })), 2), fx(V, 2));
      return tb({ prompt: 'An invented company plans ' + q[0] + '. The table gives the money that comes in, after all costs, at the end of each year. In the last year the work is over and the land is restored, so the figure is negative. Discount at ' + i + '% a year. Fill in the present value of each figure and the net present value of the plan, in million dollars to two decimal places.',
        header: ['End of year', 'Net cash flow (million dollars)', 'Present value (million dollars)'],
        rows: [['0 (today)', s11M(-I, 1), s11M(-I, 2)]].concat([1, 2, 3, 4].map(function (t) { return [String(t), s11M(flows[t], 1), s11Cell(pv[t], 2, 0.01)]; })).concat([['Net present value', '', s11Cell(V, 2, 0.02)]]),
        hints: ['Divide each figure by ' + tex('(1 + r)^t') + ', with ' + tex('t') + ' the number of the year. A negative figure stays negative.', 'The net present value is the sum of the whole last column, with the ' + s11M(-I, 2) + ' of today in it.'],
        why: 'For year 2, ' + tex(fx(b, 1) + '/' + fx(1 + i / 100, 2) + '^2 = ' + fx(pv[2], 2)) + ', and the others follow in the same way. The sum is ' + tex('-' + fx(I, 2) + ' + ' + fx(pv[1], 2) + ' + ' + fx(pv[2], 2) + ' + ' + fx(pv[3], 2) + ' - ' + fx(-pv[4], 2) + ' = ' + fx(V, 2)) + ' million dollars. ' + (V > 0 ? 'The plan is worth more than it costs at this rate, though a good deal less than the ' + fx(plain, 1) + ' million that the plain sum of the flows suggests.' : 'The plain sum of the flows is a gain of ' + fx(plain, 1) + ' million, but at this rate the plan is worth less than it costs.'),
        meta: { kind: kind, py: '(lambda v: v + [sum(v) - ' + I + '])([c * math.exp(-t * math.log(1 + ' + i + ' / 100)) for t, c in ((1, ' + a + '), (2, ' + b + '), (3, ' + c + '), (4, ' + z + '))])' } });
    }
    if (kind === 'lowest price') {
      const q = r.pick(s11Sales), kt = r.step.apply(null, q[2]), cost = r.step.apply(null, q[3]), I = r.step.apply(null, q[4]), n = r.step.apply(null, q[5]), k = 1 / (1 + i / 100), af = k * (1 - Math.pow(k, n)) / (1 - k), add = 1000 * I / (kt * roundTo(af, 4)), flat = 1000 * I / (kt * n);
      if (add < 0.12 * cost || add > 1.1 * cost) again();
      s11Same(fx(cost + roundTo(add, 2), 1), fx(cost + add, 1));
      return num({ prompt: q[0] + ' in an invented county would cost ' + fx(I, 1) + ' million dollars to open. It would then sell ' + s11N(1000 * kt) + ' tonnes of ' + q[1] + ' a year for ' + n + ' years, and digging and hauling would cost ' + fx(cost, 2) + ' dollars a tonne. Count the sales of each year at its end and discount at ' + i + '% a year. The present value of one dollar at the end of each of ' + n + ' years is then ' + fx(af, 4) + ' dollars. What is the lowest price for a tonne of ' + q[1] + ' at which the plan does not lose? Answer in dollars, to one decimal place.',
        answer: cost + add, dp: 1, unit: 'dollars', hints: ['At the lowest price the net present value is zero: the yearly gains, brought back to today, just repay the cost of opening.', 'The gain of a year is the tonnage times the price less the cost of a tonne. Multiply it by the present value of one dollar a year and set it equal to the cost of opening.'],
        why: 'The gain of each year must be ' + tex(s11T(1e6 * I) + '/' + fx(af, 4) + ' = ' + s11T(1e6 * I / roundTo(af, 4))) + ' dollars, which is ' + tex(s11T(1e6 * I / roundTo(af, 4)) + '/' + s11T(1000 * kt) + ' = ' + fx(add, 2)) + ' dollars a tonne on top of the ' + fx(cost, 2) + ' that a tonne costs: ' + tex(fx(cost, 2) + ' + ' + fx(add, 2) + ' = ' + fx(cost + add, 1)) + ' dollars. Spreading the cost of opening evenly over all the tonnes, without discounting, would give ' + fx(cost + flat, 1) + ', and the plan would lose.',
        meta: { kind: kind, py: cost + ' + ' + I + 'e6 / (' + kt + 'e3 * earth.npv(' + i + ' / 100, [0] + [1] * ' + n + '))' } });
    }
    // two ways to work one deposit at the same cost: the quick one pays early, the slow one pays more in all. The last income of the slow plan decides:
    // above `even` the slow plan is worth more today, above `sum` it brings in more in all
    const I = r.step(8, 24, 1), part = function (lo, hi) { return roundTo(I * r.step(lo, hi, 0.01), 1); }, worth = function (x) { return s11Npv(i, [0].concat(x)); }, total = function (x) { return x.reduce(function (p, c) { return p + c; }, 0); };
    const f = [part(0.6, 0.85), part(0.4, 0.6), part(0.1, 0.25)], s = [part(0.1, 0.25), part(0.35, 0.55)], even = (worth(f) - worth(s)) * Math.pow(1 + i / 100, 3), sum = total(f) - total(s), slow = r.int(0, 1) === 1;
    s.push(roundTo(slow ? even + I * r.step(0.04, 0.2, 0.01) : sum + (even - sum) * r.step(0.25, 0.75, 0.05), 1));
    const D = roundTo(total(s) - total(f), 1), d = worth(s) - worth(f), near = roundTo(Math.abs(d), 1), u = 10 * Math.abs(d);
    if (D < 0.5 || near < 0.3 || (d > 0) !== slow || !spread([near, D], 0.25) || Math.abs(u - Math.floor(u) - 0.5) < 0.1) again();
    [f, s].forEach(function (x) { s11Same(fx(s11Add(x.map(function (c, t) { return roundTo(c / Math.pow(1 + i / 100, t + 1), 2); })), 2), fx(worth(x), 2)); });
    const say = function (late, x) { return 'The ' + (late ? 'slow' : 'quick') + ' plan, by about ' + fx(x, 1) + ' million dollars'; }, list = function (x) { return fx(x[0], 1) + ', ' + fx(x[1], 1) + ' and ' + fx(x[2], 1); }, now = function (x) { return tex(x.map(function (c, t) { return fx(c / Math.pow(1 + i / 100, t + 1), 2); }).join(' + ') + ' = ' + fx(worth(x), 2)); };
    return mc(r, { prompt: 'There are two ways to work an invented ' + r.pick(['gold vein', 'lens of zinc ore', 'bed of rock salt', 'body of tin ore']) + '. Both cost ' + I + ' million dollars to start and last three years. The quick plan takes the easiest ground first and brings in ' + list(f) + ' million dollars at the end of the first, second and third year. The slow plan opens up more of the deposit before it speeds up and brings in ' + list(s) + ' million dollars. The company discounts at ' + i + '% a year. Which plan has the higher net present value, and by how much?',
      right: say(slow, near), wrong: [say(!slow, near), say(true, D), say(false, D)],
      hints: ['The cost to start is the same for both, so only the money that comes in decides.', 'Divide the income of each year by ' + tex('(1 + r)^t') + ' and add up the three results for each plan.'],
      why: 'Today the incomes of the quick plan are worth ' + now(f) + ' million dollars and those of the slow plan ' + now(s) + '. The slow plan brings in ' + fx(D, 1) + ' million more in all, ' + (slow ? 'but its money comes later, so its lead is smaller than that.' : 'but its money comes so late that the quick plan is worth more.'),
      meta: { kind: kind } });
  };
