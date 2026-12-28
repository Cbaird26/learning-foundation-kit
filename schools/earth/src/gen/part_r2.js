  // ---------------------------------------------------------------------------------------------------------------------
  // R2, review for the Practice of Geology exam: pumping tests in feet and gallons per minute, plumes that lag behind the water,
  // compaction in pounds per cubic foot, veins mined with waste. Only numbers and choices of four, as the lessons of this course have them.
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals, in text and inside math; n significant figures written out in full, in text and inside math;
  // a value on the way, rounded to n figures, as a number and, without empty zeros at its end, inside math
  const r2N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  const r2T = function (x, d) { return r2N(x, d).replace(/,/g, '{,}'); };
  const r2S = function (x, n) { const e = parts(x, n)[1], d = Math.max(0, n - 1 - e), k = Math.pow(10, Math.max(0, e - n + 1)); return r2N(k * roundTo(x / k, d), d); };
  const r2Sm = function (x, n) { return r2S(x, n).replace(/,/g, '{,}'); };
  const r2K = function (x, n) { const p = parts(x, n); return Number(p[0] + 'e' + p[1]); };
  const r2G = function (x, n) { return r2K(x, n).toLocaleString('en-US', { maximumFractionDigits: 12 }).replace(/,/g, '{,}'); };
  const r2Two = function (x) { return Number(x.toPrecision(2)); };
  // a draw is dropped when the sum as printed, step by step, would end on another figure than the exact one
  const r2Same = function (shown, exact) { if (shown !== exact) again(); };

  // confined aquifers: [what they are made of, hydraulic conductivity (ft/day), thickness (ft)]
  const r2Aquifers = [
    ['sand and gravel', [160, 480, 10], [25, 80, 1]],
    ['medium sand', [35, 110, 5], [35, 130, 1]],
    ['sandstone', [3, 16, 1], [70, 280, 5]]
  ];
  const r2Law = tex('T = \\dfrac{264\\,Q}{\\Delta s}'), r2LawWords = 'Use ' + r2Law + ', with ' + tex('T') + ' in gallons per day per foot, ' + tex('Q') + ' in gallons per minute and ' + tex('\\Delta s') + ' in feet for each tenfold increase in time. ';
  G['R2-06'] = function (r) {
    const kind = r.pick(['transmissivity', 'hydraulic conductivity', 'storativity', 'lasting rate', 'bend in the line']);
    const a = r.pick(r2Aquifers), K0 = r.step.apply(null, a[1]), b = r.step.apply(null, a[2]), T0 = 7.48 * K0 * b, Q = 10 * Math.round(T0 * r.step(0.8, 5, 0.1) / 264 / 10), ds0 = 264 * Q / T0;
    if (Q < 40 || Q > 2200) again();
    const who = r.pick(["A town's new well", 'A test well', 'An irrigation well']) + ' in an invented valley', metric = function (T) { return r2S(T * 0.0124193, 2) + ' m²/day'; };
    if (kind === 'transmissivity') {
      const d = r.step(60, 300, 10), S = r.pick([1, 1.5, 2, 3, 4]) * 1e-4, from = 1440 * 187 * d * d * S / T0;      // from: when the straight line begins, u = 0.01
      const start = [10, 15, 20, 30, 40, 50, 60, 100].filter(function (t) { return t >= from; }), t1 = start.length ? r.pick(start) : again(), k = r.pick([3, 4, 5, 6, 8, 10, 10, 10, 12, 20].filter(function (x) { return x * t1 <= 1440; })), t2 = t1 * k;
      const s = function (t) { return ds0 * Math.log10(0.3 * T0 * t / 1440 / (d * d * S)); }, s1 = roundTo(s(t1), 2), s2 = roundTo(s(t2), 2), ds = (s2 - s1) / Math.log10(k), T = 264 * Q / ds;
      if (s2 - s1 < 0.4) again();
      r2Same(r2S(264 * Q / r2K(ds, 4), 3), r2S(T, 3));
      return num({ prompt: who + ' pumps ' + r2N(Q) + ' gallons per minute from a confined aquifer. In an observation well ' + d + ' ft away the drawdown is ' + fx(s1, 2) + ' ft after ' + t1 + ' minutes and ' + fx(s2, 2) + ' ft after ' + r2N(t2) + ' minutes. Plotted against the logarithm of time, the readings between fall on a straight line. ' + r2LawWords + 'What is the transmissivity of the aquifer? Answer in gallons per day per foot, to three significant figures.',
        answer: T, sf: 3, unit: 'gal/day per ft', hints: ['What counts is the slope of the line: the drawdown added in one log cycle.', k === 10 ? 'The two times are a factor of ten apart, so the difference between the two drawdowns is ' + tex('\\Delta s') + '.' : 'The two times are a factor of ' + k + ' apart, not ten. Divide the difference between the drawdowns by ' + tex('\\log_{10} ' + k) + '.'],
        why: tex('\\Delta s = ' + (k === 10 ? fx(s2, 2) + ' - ' + fx(s1, 2) : '\\dfrac{' + fx(s2, 2) + ' - ' + fx(s1, 2) + '}{\\log_{10} ' + k + '}') + ' = ' + r2G(ds, 4)) + ' ft, and ' + tex('T = \\dfrac{264 \\times ' + r2T(Q) + '}{' + r2G(ds, 4) + '} = ' + r2Sm(T, 3)) + ' gallons per day per foot, or about ' + metric(T) + '. ' + (k === 10 ? 'The distance to the well is not needed for the transmissivity, only for the storativity.' : 'Taking the difference as it stands would give ' + r2S(264 * Q / (s2 - s1), 3) + '.'),
        meta: { kind: kind, py: '264 * ' + Q + ' * math.log(' + t2 + ' / ' + t1 + ') / math.log(10) / (' + s2 + ' - ' + s1 + ')' } });
    }
    if (kind === 'bend in the line') {
      const barrier = r.int(0, 1) === 1, d1 = roundTo(ds0, 1), d2 = roundTo(ds0 * (barrier ? r.step(1.9, 2.1, 0.05) : r.step(0.3, 0.5, 0.05)), 1), T1 = 264 * Q / d1, Ta = r2Two(T1), Tb = r2Two(264 * Q / d2), when = r.pick([150, 200, 250, 300, 400]);
      if (d2 < 0.3 || (barrier && Math.abs(d2 / d1 - 2) > 0.15) || !spread([Ta, Tb], 0.3)) again();
      const say = function (T, wall) { return 'About ' + r2N(T) + ' gallons per day per foot; the drawdown has reached ' + (wall ? 'a wall of tight rock' : 'a stream that feeds the aquifer'); };
      return mc(r, { prompt: who + ' pumps ' + r2N(Q) + ' gallons per minute from a confined aquifer. In an observation well the drawdown, plotted against the logarithm of time, follows a straight line that adds ' + fx(d1, 1) + ' ft for each tenfold increase in time. After about ' + when + ' minutes the readings bend onto a second line that adds ' + fx(d2, 1) + ' ft for each tenfold increase. ' + r2LawWords + 'What is the transmissivity of the aquifer, and what most likely caused the bend?',
        right: say(Ta, barrier), wrong: [say(Tb, barrier), say(Ta, !barrier), say(Tb, !barrier)],
        hints: ['Which of the two lines shows the aquifer alone, before anything at its edge is felt?', 'When the spreading drawdown meets a boundary that gives no water, the levels fall faster. When it meets a source of water, they fall more slowly.'],
        why: 'The first line belongs to the aquifer itself: ' + tex('T = \\dfrac{264 \\times ' + r2T(Q) + '}{' + fx(d1, 1) + '} = ' + r2Sm(T1, 2)) + ' gallons per day per foot. ' + (barrier ? 'Then the slope doubles, as it does when no water can come from one side. The well acts as if a second one pumped beyond the barrier.' : 'Then the levels fall more slowly, because water from another source makes up a part of what is pumped.') + ' Using the second line would give a transmissivity that is ' + (barrier ? 'too low.' : 'too high.'),
        meta: { kind: kind } });
    }
    const ds = roundTo(ds0, ds0 < 2 ? 2 : 1), T = 264 * Q / ds, slope = 'adds ' + fx(ds, ds0 < 2 ? 2 : 1) + ' ft for each tenfold increase in time';
    if (kind === 'hydraulic conductivity') {
      const K = T / (7.48 * b), t4 = r2K(T, 4), f4 = r2K(t4 / 7.48, 4);
      r2Same(r2S(f4 / b, 3), r2S(K, 3));
      return num({ prompt: who + ' pumps ' + r2N(Q) + ' gallons per minute from a confined aquifer of ' + a[0] + ' ' + b + ' ft thick. In an observation well the drawdown, plotted against the logarithm of time, follows a straight line that ' + slope + '. ' + r2LawWords + 'One cubic foot is 7.48 gallons. What is the hydraulic conductivity of the ' + a[0] + '? Answer in feet per day, to three significant figures.',
        answer: K, sf: 3, unit: 'ft/day', hints: ['Transmissivity is hydraulic conductivity times thickness.', 'The formula gives gallons per day per foot. Divide by the gallons in a cubic foot to get square feet per day, then by the thickness.'],
        why: tex('T = \\dfrac{264 \\times ' + r2T(Q) + '}{' + fx(ds, ds0 < 2 ? 2 : 1) + '} = ' + r2Sm(t4, 4)) + ' gallons per day per foot, or ' + tex(r2Sm(t4, 4) + '/7.48 = ' + r2Sm(f4, 4)) + ' ft²/day, and ' + tex('K = ' + r2Sm(f4, 4) + '/' + b + ' = ' + r2Sm(K, 3)) + ' ft/day, about ' + r2S(K * 0.3048, 2) + ' m/day. Without the change of units the result would be ' + r2S(T / b, 3) + ', in gallons per day per square foot.',
        meta: { kind: kind, py: 'earth.cooper_jacob_T(' + Q + ' * 1440 / 7.48, ' + ds + ') / ' + b + ' * 264 / 263.86' } });
    }
    if (kind === 'storativity') {
      const d = r.step(60, 500, 10), S0 = r.step(0.8, 6, 0.1) * 1e-4, t0 = S0 * d * d / (0.3 * T0) * 1440, tm = t0 < 10 ? roundTo(t0, 1) : Math.round(t0), S = 0.3 * T * (tm / 1440) / (d * d);
      if (t0 < 0.8 || t0 > 45) again();
      r2Same(tsg(0.3 * r2K(T, 3) * r2K(tm / 1440, 3) / (d * d), 2), tsg(S, 2));
      return num({ prompt: who + ' pumps ' + r2N(Q) + ' gallons per minute from a confined aquifer. In an observation well ' + d + ' ft away the drawdown, plotted against the logarithm of time, follows a straight line that ' + slope + '. Carried back, the line meets zero drawdown at ' + (t0 < 10 ? fx(tm, 1) : tm) + ' minutes. ' + r2LawWords + 'Then ' + tex('S = 0.3\\,T t_0/r^2') + ', with ' + tex('t_0') + ' in days and ' + tex('r') + ' in feet. What is the storativity? A day has 1,440 minutes. Answer to two significant figures. Type a power of ten as 1.2e-4.',
        answer: S, sf: 2, unit: '', hints: ['Find the transmissivity from the slope first.', 'The time at which the line meets zero drawdown must be in days.'],
        why: tex('T = \\dfrac{264 \\times ' + r2T(Q) + '}{' + fx(ds, ds0 < 2 ? 2 : 1) + '} = ' + r2Sm(T, 3)) + ' gallons per day per foot and ' + tex('t_0 = ' + (t0 < 10 ? fx(tm, 1) : tm) + '/1{,}440 = ' + r2G(tm / 1440, 3)) + ' days, so ' + tex('S = \\dfrac{0.3 \\times ' + r2Sm(T, 3) + ' \\times ' + r2G(tm / 1440, 3) + '}{' + d + '^2} = ' + tsg(S, 2)) + '. A value this small is what a confined aquifer gives. In an unconfined one the pores drain, and the figure is a few hundredths or more.',
        meta: { kind: kind, py: '0.3 * 264 * ' + Q + ' * ' + tm + ' / (1440 * ' + ds + ' * ' + d + ' ** 2)' } });
    }
    // the rate that a well can keep up: the drawdown in it grows by one slope for each log cycle and in proportion to the rate
    const t1 = r.pick([100, 480, 1000, 1440]), days = r.pick([30, 60, 90, 100, 180, 365]), sw = roundTo(ds * r.step(4, 9, 0.1), 1), logs = Math.log10(days * 1440 / t1), late = roundTo(sw + ds * r2K(logs, 4), 2), room = Math.round(sw + (late - sw) * r.step(0.2, 2.4, 0.1)), Qm = Q * room / (sw + ds * logs);
    if (sw < 5 || sw > 90 || room < sw + 1 || Math.abs(room / late - 1) < 0.05 || room > 140) again();
    r2Same(r2S(Q * room / late, 3), r2S(Qm, 3));
    return num({ prompt: who + ' is tested at a steady ' + r2N(Q) + ' gallons per minute. After ' + r2N(t1) + ' minutes the drawdown in the pumped well itself is ' + fx(sw, 1) + ' ft, and from then on it ' + slope + '. Later the pump will run without a rest for ' + days + ' days, and the water must stay above it, which allows a drawdown of ' + room + ' ft. Take the drawdown at any one time as proportional to the pumping rate. What is the greatest rate that the well can keep up for ' + days + ' days? A day has 1,440 minutes. Answer in gallons per minute, to three significant figures.',
      answer: Qm, sf: 3, unit: 'gal/min', hints: ['First find the drawdown that the rate of the test would cause after ' + days + ' days. How many log cycles lie between the two times?', 'Then scale the rate: allowed drawdown divided by the drawdown at the end, times the rate of the test.'],
      why: 'From ' + r2N(t1) + ' minutes to ' + days + ' days, or ' + r2N(days * 1440) + ' minutes, there are ' + tex('\\log_{10}(' + r2T(days * 1440) + '/' + r2T(t1) + ') = ' + r2G(logs, 4)) + ' log cycles. At the rate of the test the drawdown would then be ' + tex(fx(sw, 1) + ' + ' + r2G(logs, 4) + ' \\times ' + fx(ds, ds0 < 2 ? 2 : 1) + ' = ' + fx(late, 2)) + ' ft, so the well can give ' + tex(r2T(Q) + ' \\times \\dfrac{' + room + '}{' + fx(late, 2) + '} = ' + r2Sm(Qm, 3)) + ' gallons per minute. ' +
        (room < late ? 'In the test the water never fell to the pump, but at that rate it would do so before the ' + days + ' days are over.' : 'Neighbors that pump and dry years would lower this figure, so a plan leaves a margin.'),
      meta: { kind: kind, py: Q + ' * ' + room + ' / (' + sw + ' + ' + ds + ' * math.log(' + days + ' * 1440 / ' + t1 + ') / math.log(10))' } });
  };

  // compounds: [name, partition coefficient on organic carbon (mL/g), a business that handles it] (coefficients rounded from the U.S. Environmental Protection Agency's soil screening guidance)
  const r2Solutes = [['chloroform', 53, 'A chemical supply house'], ['benzene', 62, 'A filling station'], ['trichloroethylene', 94, 'A machine shop'], ['toluene', 140, 'A paint factory'], ['tetrachloroethylene', 265, 'A dry-cleaning shop']];
  // sands: [what they are, hydraulic conductivity (ft/day), porosity, gradient]
  const r2Sands = [
    ['fine sand', [8, 30, 1], [0.30, 0.36, 0.01], [0.003, 0.012, 0.0005]],
    ['medium sand', [35, 90, 5], [0.28, 0.34, 0.01], [0.002, 0.008, 0.0005]],
    ['coarse sand', [100, 220, 10], [0.26, 0.32, 0.01], [0.001, 0.005, 0.0005]]
  ];
  const r2R = tex('R = 1 + \\dfrac{\\rho_b K_d}{n}');
  G['R2-08'] = function (r) {
    const kind = r.pick(['arrival', 'monitoring well', 'second arrival', 'flushing', 'before or after the sale']);
    const a = r.pick(r2Sands), K = r.step.apply(null, a[1]), n = r.step.apply(null, a[2]), i = r.step.apply(null, a[3]), rho = roundTo(2.65 * (1 - n), 2), foc = r.pick([0.001, 0.0015, 0.002, 0.003, 0.004]), c = r.pick(r2Solutes), kd = roundTo(c[1] * foc, 2), R = 1 + rho * kd / n, v = K * i / n;
    if (kd < 0.03) again();
    const v4 = r2K(v, 4), R4 = r2K(R, 4);                                       // the speed and the retardation factor as the solutions print them
    const ground = 'a hydraulic conductivity of ' + K + ' ft/day, a gradient of ' + String(i) + ', an effective porosity of ' + fx(n, 2) + ' and a dry bulk density of ' + fx(rho, 2) + ' g/cm³', cling = 'The distribution coefficient of ' + c[0] + ' is ' + fx(kd, 2) + ' mL/g', name = c[0][0].toUpperCase() + c[0].slice(1);
    const lag = tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(kd, 2) + '}{' + fx(n, 2) + '} = ' + r2G(R, 4)), speed = tex('v = \\dfrac{' + K + ' \\times ' + String(i) + '}{' + fx(n, 2) + '} = ' + r2G(v, 4)) + ' ft/day';
    if (kind === 'arrival') {
      const x = r.step(150, 2400, 50), t = x * R / v / 365, w = r.pick([['a school well', 'the well'], ['a trout stream', 'the stream'], ['the wells of a trailer park', 'those wells'], ['a wetland', 'the wetland']]);
      if (R < 1.2 || t < 1.5 || t > 80) again();
      r2Same(r2S(x * R4 / (v4 * 365), 3), r2S(t, 3));
      return num({ prompt: name + ' has leaked from a tank in an invented town into an aquifer of ' + a[0] + ', ' + r2N(x) + ' ft up the gradient from ' + w[0] + '. The aquifer has ' + ground + '. ' + cling + ' there. How long after the leak does the center of the plume reach ' + w[1] + ', if nothing breaks it down on the way? Take a year as 365 days. Answer in years, to three significant figures.',
        answer: t, sf: 3, unit: 'years', hints: ['Two steps: how fast does the water move, and how far does the plume lag behind it?', 'The water moves at ' + tex('v = Ki/n') + '. The plume moves at ' + tex('v/R') + ', with ' + r2R + '.'],
        why: speed + ' and ' + lag + ', so ' + tex('t = \\dfrac{' + r2T(x) + ' \\times ' + r2G(R, 4) + '}{' + r2G(v, 4) + ' \\times 365} = ' + r2Sm(t, 3)) + ' years. The water itself takes ' + r2S(t / R, 2) + ' years. Dispersion brings the first traces before the center, so sampling has to start well ahead of this date.',
        meta: { kind: kind, py: x + ' * earth.retardation(' + kd + ', ' + rho + ', ' + n + ') / (365 * earth.seepage_velocity(' + K + ', ' + i + ', ' + n + '))' } });
    }
    if (kind === 'monitoring well') {
      const y = r.int(3, 35), x = v * 365 * y / R;
      const far = r2K(v4 * 365 * y, 4);
      if (R < 1.2 || x < 60 || x > 4000) again();
      r2Same(r2S(far / R4, 3), r2S(x, 3));
      return num({ prompt: r.pick(['A tank car derailed', 'A drum store burned down', 'A storage tank split open']) + ' in an invented town ' + y + ' years ago and lost ' + c[0] + ' to an aquifer of ' + a[0] + ' with ' + ground + '. ' + cling + ' there. A new monitoring well is to stand at the center of the plume. How far down the gradient from the spill should it be drilled, if nothing has broken the ' + c[0] + ' down? Take a year as 365 days. Answer in feet, to three significant figures.',
        answer: x, sf: 3, unit: 'ft', hints: ['How far has the water gone since the spill? The plume has not gone as far.', 'Divide the distance that the water has gone by the retardation factor, ' + r2R + '.'],
        why: speed + ', so in ' + y + ' years the water has gone ' + tex(r2G(v, 4) + ' \\times 365 \\times ' + y + ' = ' + r2Sm(far, 4)) + ' ft. With ' + lag + ' the center of the plume has gone ' + tex(r2Sm(far, 4) + '/' + r2G(R, 4) + ' = ' + r2Sm(x, 3)) + ' ft. A well where the water has got to would miss the center by ' + r2S(v * 365 * y - x, 2) + ' ft. One well is not a network: others belong on both sides and ahead of the plume.',
        meta: { kind: kind, py: '365 * ' + y + ' * earth.seepage_velocity(' + K + ', ' + i + ', ' + n + ') / earth.retardation(' + kd + ', ' + rho + ', ' + n + ')' } });
    }
    if (kind === 'second arrival') {
      const j = r.shuffle([0, 1, 2, 3, 4]).slice(0, 2).sort(), k1 = roundTo(r2Solutes[j[0]][1] * foc, 2), k2 = roundTo(r2Solutes[j[1]][1] * foc, 2), R1 = 1 + rho * k1 / n, R2 = 1 + rho * k2 / n, t1 = r.step(2, 12, 0.5), t2 = t1 * R2 / R1, one = r2Solutes[j[0]][0], two = r2Solutes[j[1]][0];
      if (k1 < 0.02 || R2 < 1.25 * R1 || t2 > 60) again();
      r2Same(r2S(t1 * r2K(R2, 4) / r2K(R1, 4), 3), r2S(t2, 3));
      return num({ prompt: 'A solvent tank in an invented town lost ' + one + ' and ' + two + ' at the same time. In a well down the gradient the concentration of ' + one + ' came to its peak ' + fx(t1, 1) + ' years after the loss. The aquifer has an effective porosity of ' + fx(n, 2) + ' and a dry bulk density of ' + fx(rho, 2) + ' g/cm³. The distribution coefficients there are ' + fx(k1, 2) + ' mL/g for ' + one + ' and ' + fx(k2, 2) + ' mL/g for ' + two + '. How many years after the loss should the peak of ' + two + ' reach the well, if neither breaks down? Answer to three significant figures.',
        answer: t2, sf: 3, unit: 'years', hints: ['Both came the same way in the same water, so you do not need the speed of the water.', 'The travel times go as the retardation factors, ' + r2R + '.'],
        why: tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(k1, 2) + '}{' + fx(n, 2) + '} = ' + r2G(R1, 4)) + ' for ' + one + ' and ' + tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(k2, 2) + '}{' + fx(n, 2) + '} = ' + r2G(R2, 4)) + ' for ' + two + ', so ' + tex(fx(t1, 1) + ' \\times \\dfrac{' + r2G(R2, 4) + '}{' + r2G(R1, 4) + '} = ' + r2Sm(t2, 3)) + ' years. A well that has seen the first peak pass is not yet safe, so its sampling must go on.',
        meta: { kind: kind, py: t1 + ' * earth.retardation(' + k2 + ', ' + rho + ', ' + n + ') / earth.retardation(' + k1 + ', ' + rho + ', ' + n + ')' } });
    }
    if (kind === 'flushing') {
      const L = r.step(150, 600, 10), W = r.step(60, 260, 10), b = r.step(10, 45, 1), Q = r.step(10, 90, 5), PV = L * W * b * n * 7.48, d = R * PV / (Q * 1440);
      if (R < 1.2 || W > 0.8 * L || d < 40 || d > 2500) again();
      r2Same(r2S(R4 * r2K(PV, 4) / (Q * 1440), 3), r2S(d, 3));
      return num({ prompt: 'A plume of ' + c[0] + ' in an invented aquifer is ' + L + ' ft long, ' + W + ' ft wide and ' + b + ' ft thick. The effective porosity is ' + fx(n, 2) + ' and the dry bulk density ' + fx(rho, 2) + ' g/cm³. ' + cling + '. Wells will pump a steady ' + Q + ' gallons per minute out of the plume while clean water flows in behind. One pore volume of water would clear out a compound that does not cling to the grains, and this one needs ' + tex('R') + ' pore volumes. How long will that take at the least? One cubic foot is 7.48 gallons, and a day has 1,440 minutes. Answer in days, to three significant figures.',
        answer: d, sf: 3, unit: 'days', hints: ['How many gallons of water are in the pores of the plume?', 'Multiply the pore volume by the retardation factor, ' + r2R + ', and divide by the gallons pumped in a day.'],
        why: 'The pores hold ' + tex(L + ' \\times ' + W + ' \\times ' + b + ' \\times ' + fx(n, 2) + ' \\times 7.48 = ' + r2Sm(PV, 4)) + ' gallons. With ' + lag + ', ' + tex('\\dfrac{' + r2G(R, 4) + ' \\times ' + r2Sm(PV, 4) + '}{' + Q + ' \\times 1{,}440} = ' + r2Sm(d, 3)) + ' days. Real cleanups take much longer, because the last of the compound comes slowly out of clay lenses and off the grains.',
        meta: { kind: kind, py: 'earth.retardation(' + kd + ', ' + rho + ', ' + n + ') * (' + L + ' * ' + W + ' * ' + b + ' * ' + n + ') / (' + Q + ' * 1440 / 7.48)' } });
    }
    // how old is a spill: one wrong age leaves out the retardation; two of the others leave out the porosity, leave out both, or divide by the retardation
    const x = 10 * Math.round(r.step(6, 40, 0.5) * 365 * v / R / 10), t = x * R / v / 365, whole = function (q) { return q < 10 ? roundTo(q, 1) : Math.round(q); }, slips = [[t / R, 'Without the retardation the answer would be ']].concat(r.shuffle([[t / n, 'Without the porosity it would be '], [t / R / n, 'Without retardation and porosity it would be '], [t / R / R, 'Dividing by the retardation factor instead of multiplying would give ']]).slice(0, 2));
    const vals = [whole(t)].concat(slips.map(function (q) { return whole(q[0]); })), old = r.int(0, 1) === 1, sale = Math.round(old ? t / R + (t - t / R) * r.step(0.3, 0.7, 0.05) : t * r.step(1.25, 2, 0.05)), ok = function (q) { return q > sale; };
    if (R < 1.4 || x < 100 || x > 3000 || Math.min.apply(null, vals) < 1 || sale < 3 || sale > 45 || Math.max.apply(null, vals) > 130 || vals.some(function (q) { return Math.abs(q / sale - 1) < 0.15; }) || !spread(vals, 0.12) || vals.every(ok) || !vals.some(ok)) again();
    r2Same(whole(x * R4 / (v4 * 365)), vals[0]);
    const say = function (q) { return (ok(q) ? 'Before the sale, about ' : 'After the sale, about ') + r2N(q, q < 10 ? 1 : 0) + ' years ago'; };
    return mc(r, { prompt: c[2] + ' in an invented town was sold ' + sale + ' years ago. Now the center of a plume of ' + c[0] + ' has been found ' + r2N(x) + ' ft down the gradient from it. The aquifer has ' + ground + '. ' + cling + '. If the plume comes from a single spill there and nothing has broken it down, when did the spill happen?',
      right: say(vals[0]), wrong: vals.slice(1).map(say),
      hints: ['How long did the plume need to get this far? It has moved more slowly than the water.', 'The water moves at ' + tex('Ki/n') + ' and the plume ' + r2R + ' times more slowly.'],
      why: speed + ' and ' + lag + ', so the plume needed ' + tex('\\dfrac{' + r2T(x) + ' \\times ' + r2G(R, 4) + '}{' + r2G(v, 4) + ' \\times 365} = ' + r2N(vals[0], vals[0] < 10 ? 1 : 0)) + ' years, and the spill came ' + (ok(vals[0]) ? 'before' : 'after') + ' the sale. ' + slips.map(function (q, k) { return q[1] + r2N(vals[k + 1], vals[k + 1] < 10 ? 1 : 0) + ' years.'; }).join(' ') + ' A careful report gives a range, because the conductivity of real ground is never known this well, and leaves the question of who pays to others.',
      meta: { kind: kind } });
  };

  // soils for fills: [what it is, water content at its best compaction (%), greatest dry unit weight (lb/ft³), specific gravity of the grains]
  const r2Soils = [
    ['silty sand', [9, 12, 0.5], [119, 127, 0.5], [2.65, 2.68, 0.01]],
    ['sandy clay', [12, 15, 0.5], [112, 119, 0.5], [2.68, 2.71, 0.01]],
    ['lean clay', [15.5, 19, 0.5], [103, 110, 0.5], [2.70, 2.74, 0.01]],
    ['gravelly sand', [7, 9, 0.5], [127, 135, 0.5], [2.65, 2.67, 0.01]]
  ];
  const r2Fills = ['a road embankment', 'the pad of a warehouse', 'the approach to a bridge', 'a small earth dam'];
  G['R2-09'] = function (r) {
    const kind = r.pick(['relative compaction', 'water for the fill', 'borrow pit', 'next step', 'impossible result']), q = r.pick(r2Soils), wo = r.step.apply(null, q[1]), top = r.step.apply(null, q[2]), Gs = r.step.apply(null, q[3]), fill = r.pick(q[0] === 'gravelly sand' ? r2Fills.slice(0, 3) : r2Fills);
    const full = function (gd, w) { return w / 100 * Gs / (Gs * 62.4 / gd - 1); };                    // share of the voids that water fills
    if (full(top, wo) > 0.92 || full(top, wo) < 0.7) again();
    if (kind === 'relative compaction') {
      const w = roundTo(wo + r.step(-2.5, 2, 0.1), 1), gd = top * r.step(0.88, 1.005, 0.005), V = r.step(0.038, 0.062, 0.0005), W = roundTo(gd * (1 + w / 100) * V, 2), g = roundTo(W / V, 1), dry = roundTo(g / (1 + w / 100), 1), rc = 100 * W / V / (1 + w / 100) / top;
      if (full(dry, w) > 0.95) again();
      r2Same(fx(100 * dry / top, 1), fx(rc, 1));
      return num({ prompt: 'At an invented site ' + q[0] + ' is rolled in layers for ' + fill + ', and a sand-cone test is made on a new layer. The soil taken from the test hole weighs ' + fx(W, 2) + ' pounds, and the hole has a volume of ' + fx(V, 4) + ' cubic feet. The soil has a water content of ' + fx(w, 1) + '%. In the laboratory its greatest dry unit weight is ' + fx(top, 1) + ' pounds per cubic foot. What is the relative compaction of the layer? Answer in percent, to one decimal place.',
        answer: rc, dp: 1, tol: 0.1, unit: '%', hints: ['The laboratory figure is a dry unit weight. What comes out of the hole is moist.', 'Divide the weight by the volume, take out the water by dividing by ' + tex('1 + w') + ', and compare with the greatest dry unit weight.'],
        why: 'The moist unit weight is ' + tex(fx(W, 2) + '/' + fx(V, 4) + ' = ' + fx(g, 1)) + ' and the dry one ' + tex(fx(g, 1) + '/' + fx(1 + w / 100, 3) + ' = ' + fx(dry, 1)) + ' pounds per cubic foot, so the relative compaction is ' + tex('100 \\times ' + fx(dry, 1) + '/' + fx(top, 1) + ' = ' + fx(rc, 1) + '\\%') + '. Comparing the moist unit weight by mistake would give ' + fx(100 * g / top, 1) + '%.',
        meta: { kind: kind, py: '100 * ' + W + ' / (' + V + ' * (1 + ' + w + ' / 100) * ' + top + ')' } });
    }
    if (kind === 'water for the fill') {
      const w1 = roundTo(wo - r.step(3, 7, 0.1), 1), load = r.step(24000, 48000, 1000), dry = roundTo(load / (1 + w1 / 100), 0), need = roundTo(dry * (wo - w1) / 100, 0), gal = load / (1 + w1 / 100) * (wo - w1) / 100 / 8.34;
      if (w1 < 2) again();
      r2Same(r2S(need / 8.34, 3), r2S(gal, 3));
      return num({ prompt: 'A truck brings ' + r2N(load) + ' pounds of ' + q[0] + ' for ' + fill + ' at an invented site. The soil has a water content of ' + fx(w1, 1) + '% and has to be brought to ' + fx(wo, 1) + '% before it is rolled. How many gallons of water does the load need? Water weighs 8.34 pounds per gallon. Answer to three significant figures.',
        answer: gal, sf: 3, unit: 'gallons', hints: ['A water content is the weight of the water divided by the weight of the dry soil, not of the whole load.', 'Find the dry weight of the load, then take the difference between the two water contents of it.'],
        why: 'The load holds ' + tex(r2T(load) + '/' + fx(1 + w1 / 100, 3) + ' = ' + r2T(dry)) + ' pounds of dry soil, which need ' + tex(r2T(dry) + ' \\times ' + fx((wo - w1) / 100, 3) + ' = ' + r2T(need)) + ' pounds of water, or ' + tex(r2T(need) + '/8.34 = ' + r2Sm(gal, 3)) + ' gallons. Taking the percentage of the whole load would give ' + r2S(load * (wo - w1) / 100 / 8.34, 3) + ' gallons.',
        meta: { kind: kind, py: load + ' / 8.34 * ((100 + ' + wo + ') / (100 + ' + w1 + ') - 1)' } });
    }
    if (kind === 'borrow pit') {
      const rc = r.pick([90, 95, 95, 98]), Vf = r.step(4000, 95000, 500), w = roundTo(wo - r.step(0, 4, 0.5), 1), gb = roundTo(top * r.step(0.76, 0.89, 0.01) * (1 + w / 100), 1), db = roundTo(gb / (1 + w / 100), 1), df = roundTo(top * rc / 100, 1), Vb = Vf * top * rc / 100 * (1 + w / 100) / gb;
      if (df / db < 1.05) again();
      r2Same(r2S(Vf * df / db, 3), r2S(Vb, 3));
      return num({ prompt: 'An invented county builds ' + fill + ' that takes ' + r2N(Vf) + ' cubic yards of ' + q[0] + ', compacted to ' + rc + '% of its greatest dry unit weight of ' + fx(top, 1) + ' pounds per cubic foot. In the borrow pit the same soil has a moist unit weight of ' + fx(gb, 1) + ' pounds per cubic foot and a water content of ' + fx(w, 1) + '%. How many cubic yards must be dug from the pit? Answer to three significant figures.',
        answer: Vb, sf: 3, unit: 'yd³', hints: ['Rolling squeezes out air and leaves the weight of the dry soil as it was.', 'Set the dry weight taken from the pit equal to the dry weight in the fill: ' + tex('V_1\\gamma_{d1} = V_2\\gamma_{d2}') + '.'],
        why: 'In the fill the dry unit weight is ' + tex(fx(rc / 100, 2) + ' \\times ' + fx(top, 1) + ' = ' + fx(df, 1)) + ', in the pit ' + tex(fx(gb, 1) + '/' + fx(1 + w / 100, 3) + ' = ' + fx(db, 1)) + ' pounds per cubic foot, so the pit must give ' + tex(r2T(Vf) + ' \\times \\dfrac{' + fx(df, 1) + '}{' + fx(db, 1) + '} = ' + r2Sm(Vb, 3)) + ' cubic yards. Soil shrinks from the pit to the fill, and on the truck it takes up more room than in either.',
        meta: { kind: kind, py: Vf + ' * ' + rc + ' / 100 * ' + top + ' * (1 + ' + w + ' / 100) / ' + gb } });
    }
    if (kind === 'next step') {
      const c = r.pick(['accept', 'roll', 'dry', 'wet']), lim = r.pick([95, 95, 92]), band = 2, rc0 = c === 'accept' ? lim + r.step(0.8, 4, 0.1) : lim - r.step(1.5, 5, 0.1), w = roundTo(c === 'wet' ? wo - r.step(2.8, 5, 0.1) : c === 'dry' ? wo + r.step(2.8, 5, 0.1) : wo + r.step(-1.4, 1.4, 0.1), 1), g = roundTo(top * rc0 / 100 * (1 + w / 100), 1), dry = roundTo(g / (1 + w / 100), 1), rc = 100 * dry / top;
      // the moist unit weight looks good enough in every case: that is the trap
      if (full(dry, w) > 0.96 || w < 2 || 100 * g / top < lim + 0.5 || Math.abs(rc - lim) < 0.7 || (c === 'accept') !== (rc >= lim)) again();
      const acts = { accept: 'Accept the layer and place the next one', roll: 'Roll the layer again at the water content it has', dry: 'Loosen the layer, let it dry, and roll it again', wet: 'Loosen the layer, mix in water, and roll it again' };
      return mc(r, { prompt: 'You inspect the ' + q[0] + ' that is rolled in layers for ' + fill + ' at an invented site. The contract asks that each layer reach at least ' + lim + '% of the greatest dry unit weight, at a water content within ' + band + ' percentage points of the best one. In the laboratory the greatest dry unit weight is ' + fx(top, 1) + ' pounds per cubic foot, at a water content of ' + fx(wo, 1) + '%. A test of the new layer gives a moist unit weight of ' + fx(g, 1) + ' pounds per cubic foot and a water content of ' + fx(w, 1) + '%. What should be done next?',
        right: acts[c], wrong: ['accept', 'roll', 'dry', 'wet'].filter(function (k) { return k !== c; }).map(function (k) { return acts[k]; }),
        hints: ['Two limits have to be met. Compare dry unit weight with dry unit weight.', 'The dry unit weight is ' + tex('\\gamma/(1 + w)') + '. Divide it by the greatest dry unit weight, then look at the water content.'],
        why: tex('\\gamma_d = ' + fx(g, 1) + '/' + fx(1 + w / 100, 3) + ' = ' + fx(dry, 1)) + ' pounds per cubic foot, which is ' + tex(fx(dry, 1) + '/' + fx(top, 1) + ' = ' + fx(rc, 1) + '\\%') + ' of the greatest one, and the water content is ' + (w === wo ? 'just the best one. ' : fx(Math.abs(w - wo), 1) + ' points ' + (w > wo ? 'above' : 'below') + ' the best one. ') +
          { accept: 'Both limits are met.', roll: 'The layer is too loose, but its water is right, so more passes of the roller can bring it up. The moist unit weight alone would have passed it.', dry: 'The layer is too loose and too wet. Rolling it as it is only squeezes the water in its pores.', wet: 'The layer is too loose and too dry. Without water the grains do not slide into place, however often it is rolled.' }[c],
        meta: { kind: kind } });
    }
    // four field results: one has more water than its voids can hold; the others are dense and dry, close to the laboratory's best, wet but loose, or loose and dry
    const row = function (w, gd) { const x = { w: roundTo(w, 1), d: roundTo(gd, 1) }; x.S = 100 * full(x.d, x.w); return x; }, at = function (w, S) { return 62.4 * Gs / (1 + w / 100 * Gs / S); };
    const d0 = top * r.step(0.94, 1.01, 0.005), w0 = 100 * r.step(1.08, 1.24, 0.02) * (62.4 / d0 - 1 / Gs), w2 = w0 + r.step(0.7, 2.6, 0.1);
    const others = r.shuffle([row(wo - r.step(1, 3, 0.1), top * r.step(1, 1.03, 0.005)), row(wo + r.step(-0.8, 0.8, 0.1), top * r.step(0.96, 1, 0.005)), row(w2, at(w2, r.step(0.8, 0.92, 0.02))), row(wo - r.step(1, 4, 0.1), top * r.step(0.82, 0.9, 0.005))]).slice(0, 3), four = [row(w0, d0)].concat(others);
    if (four[0].S < 106 || others.some(function (x) { return x.S > 95 || x.w < 2; }) || !spread(four.map(function (x) { return x.d; }), 0.008) || !spread(four.map(function (x) { return x.w; }), 0.03)) again();
    const say = function (x) { return 'Dry unit weight ' + fx(x.d, 1) + ' pounds per cubic foot, water content ' + fx(x.w, 1) + '%'; }, most = function (x) { return 62.4 * Gs / (1 + x.w / 100 * Gs); };
    return mc(r, { prompt: 'You review four compaction tests made at an invented site, where ' + q[0] + ' is rolled in layers for ' + fill + '. The grains have a specific gravity of ' + fx(Gs, 2) + ', and water weighs 62.4 pounds per cubic foot. One of the results cannot be right, because the soil would need more room for its water than it has. Which one?',
      right: say(four[0]), wrong: others.map(say),
      hints: ['At a given water content a soil is as heavy as it can be when no air is left in it.', 'With no air left the dry unit weight is ' + tex('\\dfrac{62.4\\,G_s}{1 + wG_s}') + '. No test can give more than that.'],
      why: 'At ' + fx(four[0].w, 1) + '% water no soil with these grains can be heavier than ' + tex('\\dfrac{62.4 \\times ' + fx(Gs, 2) + '}{1 + ' + fx(four[0].w / 100, 3) + ' \\times ' + fx(Gs, 2) + '} = ' + fx(most(four[0]), 1)) + ' pounds per cubic foot dry, and the report says ' + fx(four[0].d, 1) + '. The other three stay below their limits: ' + others.map(function (x) { return fx(x.d, 1) + ' against ' + fx(most(x), 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The test has to be repeated before anyone relies on it.',
      meta: { kind: kind } });
  };

  // veins mined with waste: [the metal, unit of the grade, grade of the vein, cutoff grades, decimals of a grade, decimals of a cutoff]
  const r2Veins = [
    ['gold', 'ounces per ton', [0.32, 0.95, 0.01], [0.12, 0.15, 0.18, 0.20], 2, 2],
    ['silver', 'ounces per ton', [12, 34, 0.5], [6, 7, 8, 9], 1, 0],
    ['copper', '%', [3.2, 8.5, 0.1], [1.4, 1.6, 1.8, 2.0], 1, 1]
  ];
  G['R2-11'] = function (r) {
    const kind = r.pick(['diluted grade', 'metal in a block', 'drill hole', 'thinnest vein', 'which block pays']), m = r.pick(r2Veins), unit = m[1] === '%' ? '%' : ' ' + m[1], G = function (x, n) { return r2S(x, n) + unit; };
    if (kind === 'diluted grade') {
      const g = r.step.apply(null, m[2]), w = r.step(1.2, 3.8, 0.1), W = roundTo(w + r.step(0.8, 3, 0.1), 1), low = r.int(0, 1) === 1 ? roundTo(g * r.pick([0.02, 0.04, 0.06]), 2) : 0, d = (g * w + low * (W - w)) / W;
      if (W < 3.5 || W > 6 || (low > 0 && low < 0.01)) again();
      return num({ prompt: 'In an invented mine a vein ' + fx(w, 1) + ' ft wide has a grade of ' + fx(g, m[4]) + unit + ' of ' + m[0] + '. The miners need an opening ' + fx(W, 1) + ' ft wide, so wall rock comes out with the vein. The wall rock weighs as much per cubic foot as the vein and ' + (low ? 'has a grade of ' + fx(low, 2) + unit : 'holds no ' + m[0]) + '. What is the grade of the rock that goes to the mill? Answer in ' + (m[1] === '%' ? 'percent' : m[1]) + ', to three significant figures.',
        answer: d, sf: 3, unit: m[1] === '%' ? '%' : 'oz/ton', hints: ['The metal does not change much, but the rock that carries it does.', 'Weight each grade by its width and divide by the whole width.'],
        why: tex('\\dfrac{' + fx(w, 1) + ' \\times ' + fx(g, m[4]) + (low ? ' + ' + fx(W - w, 1) + ' \\times ' + fx(low, 2) : '') + '}{' + fx(W, 1) + '} = ' + sg(d, 3)) + unit + (m[1] === '%' ? '' : ', or about ' + r2S(d * 34.2857, 2) + ' g per tonne') + '. Waste makes up ' + fx(100 * (W - w) / W, 0) + '% of the rock that is mined, so a report that quotes the grade of the vein alone promises too much.',
        meta: { kind: kind, py: g + ' - (' + g + ' - ' + low + ') * (1 - ' + w + ' / ' + W + ')' } });
    }
    if (kind === 'metal in a block') {
      const L = r.step(180, 900, 20), H = r.step(100, 420, 10), w = r.step(3.5, 8, 0.1), f = r.step(10.5, 12.5, 0.1), d = m[0] === 'copper' ? r.step(1.6, 4.5, 0.1) : m[0] === 'silver' ? r.step(7, 18, 0.5) : r.step(0.16, 0.48, 0.01), out = r.step(75, 92, 1), rec = r.step(84, 95, 1), tons = r2K(L * H * w / f, 4), mined = r2K(tons * out / 100, 4), part = (m[1] === '%' ? d / 100 : d) * rec / 100, met = L * H * w / f * out / 100 * part, u = m[1] === '%' ? 'tons' : 'ounces';
      r2Same(r2S(mined * part, 3), r2S(met, 3));
      return num({ prompt: 'A block of ore in an invented vein measures ' + L + ' ft along the strike and ' + H + ' ft down the dip. It will be mined ' + fx(w, 1) + ' ft wide, and at that width, waste included, its grade is ' + fx(d, m[4]) + unit + ' of ' + m[0] + '. One ton of the rock takes up ' + fx(f, 1) + ' cubic feet. Pillars must stay to hold the roof, so ' + out + '% of the block can be mined, and the mill recovers ' + rec + '% of the ' + m[0] + '. How many ' + u + ' of ' + m[0] + ' will the block yield? Answer to three significant figures.',
        answer: met, sf: 3, unit: u, hints: ['Go from volume to tons, from tons in the ground to tons mined, and from there to metal.', 'Divide the volume by the cubic feet in a ton. Then multiply by the grade and by the two shares, mining and milling.'],
        why: 'The block holds ' + tex('\\dfrac{' + L + ' \\times ' + H + ' \\times ' + fx(w, 1) + '}{' + fx(f, 1) + '} = ' + r2Sm(tons, 4)) + ' tons, of which ' + tex(r2Sm(tons, 4) + ' \\times ' + fx(out / 100, 2) + ' = ' + r2Sm(mined, 4)) + ' are mined. They yield ' + tex(r2Sm(mined, 4) + ' \\times ' + (m[1] === '%' ? fx(d / 100, 3) : fx(d, m[4])) + ' \\times ' + fx(rec / 100, 2) + ' = ' + r2Sm(met, 3)) + ' ' + u + ' of ' + m[0] + '. The estimate for the ground, before pillars and milling, would be ' + r2S(met / (out * rec / 1e4), 3) + ' ' + u + ', and a report must say which of the two it gives.',
        meta: { kind: kind, py: L + ' * ' + H + ' * ' + w + ' * ' + d + (m[1] === '%' ? ' / 100' : '') + ' * ' + out + ' * ' + rec + ' / (1e4 * ' + f + ')' } });
    }
    if (kind === 'drill hole') {
      const hi = r.step.apply(null, m[2]), at = [r.step(140, 720, 0.5)], len = [r.step(2, 6, 0.5), r.step(1, 3, 0.5), r.step(3, 8, 0.5)], g = r.shuffle([roundTo(hi, m[4]), roundTo(hi * r.step(0.3, 0.5, 0.05), m[4]), roundTo(hi * r.step(0.04, 0.15, 0.01), m[4])]);
      len.forEach(function (x, k) { at.push(at[k] + x); });
      const all = at[3] - at[0], sum = len.reduce(function (q, x, k) { return q + x * g[k]; }, 0), mean = sum / all, plain = (g[0] + g[1] + g[2]) / 3;
      if (g.some(function (x) { return x <= 0; }) || Math.abs(plain / mean - 1) < 0.08) again();
      const piece = function (k) { return fx(g[k], m[4]) + unit + ' from ' + fx(at[k], 1) + ' to ' + fx(at[k + 1], 1) + ' ft'; };
      return num({ prompt: 'A drill hole crosses an invented vein at a right angle. The laboratory reports the ' + m[0] + ' in three pieces of core: ' + piece(0) + ', ' + piece(1) + ' and ' + piece(2) + '. All three weigh the same per cubic foot. What is the mean grade from ' + fx(at[0], 1) + ' to ' + fx(at[3], 1) + ' ft? Answer in ' + (m[1] === '%' ? 'percent' : m[1]) + ', to three significant figures.',
        answer: mean, sf: 3, unit: m[1] === '%' ? '%' : 'oz/ton', hints: ['The three pieces are not equally long. Should they count equally?', 'Multiply each grade by the length of its piece, add up, and divide by the whole length.'],
        why: tex('\\dfrac{' + len.map(function (x, k) { return fx(x, 1) + ' \\times ' + fx(g[k], m[4]); }).join(' + ') + '}{' + fx(all, 1) + '} = ' + sg(mean, 3)) + unit + '. Counting the three pieces alike would give ' + sg(plain, 3) + ', which is too ' + (plain > mean ? 'high, because on the whole the longer pieces are the poorer ones.' : 'low, because on the whole the longer pieces are the richer ones.'),
        meta: { kind: kind, py: 'sum(a * b for a, b in zip((' + len.join(', ') + '), (' + g.join(', ') + '))) / (' + at[3] + ' - ' + at[0] + ')' } });
    }
    const cut = r.pick(m[3]), W = r.step(3.5, 5, 0.5);
    if (kind === 'thinnest vein') {
      const g = r.step.apply(null, m[2]), w = cut * W / g;
      if (r.int(0, 1)) {
        if (w < 0.5 || w > 0.75 * W) again();
        return num({ prompt: 'An invented mine sends rock to the mill only if it holds at least ' + fx(cut, m[5]) + unit + ' of ' + m[0] + '. No opening can be less than ' + fx(W, 1) + ' ft wide, and the wall rock holds no ' + m[0] + ' and weighs as much per cubic foot as the vein. One vein has a grade of ' + fx(g, m[4]) + unit + '. How thin can it become before the rock from the opening is no longer worth milling? Answer in feet, to two decimal places.',
          answer: w, dp: 2, tol: 0.01, unit: 'ft', hints: ['All the metal in the opening comes from the vein, however wide the opening is.', 'Grade times width is the same for the vein alone and for the whole opening. Set the grade of the opening equal to the cutoff.'],
          why: tex('w = \\dfrac{' + fx(cut, m[5]) + ' \\times ' + fx(W, 1) + '}{' + fx(g, m[4]) + '} = ' + fx(w, 2)) + ' ft. The product of grade and width, here ' + sg(cut * W, 3) + ', is what a geologist compares from place to place along a narrow vein.',
          meta: { kind: kind, py: 'earth.solve(lambda w: w / ' + W + ' * ' + g + ' - ' + cut + ', 0, ' + W + ')' } });
      }
      const t = r.step(0.8, 2.8, 0.1), need = cut * W / t;
      if (need < m[2][0] * 0.5 || need > m[2][1] || t > 0.75 * W) again();
      return num({ prompt: 'An invented mine sends rock to the mill only if it holds at least ' + fx(cut, m[5]) + unit + ' of ' + m[0] + '. No opening can be less than ' + fx(W, 1) + ' ft wide, and the wall rock holds no ' + m[0] + ' and weighs as much per cubic foot as the vein. In a new part of the mine the vein is only ' + fx(t, 1) + ' ft wide. What grade must it have at least for the rock from the opening to be worth milling? Answer in ' + (m[1] === '%' ? 'percent' : m[1]) + ', to three significant figures.',
        answer: need, sf: 3, unit: m[1] === '%' ? '%' : 'oz/ton', hints: ['Waste from the walls thins out the metal of the vein.', 'Grade times width is the same for the vein alone and for the whole opening.'],
        why: tex('g = \\dfrac{' + fx(cut, m[5]) + ' \\times ' + fx(W, 1) + '}{' + fx(t, 1) + '} = ' + sg(need, 3)) + unit + ', ' + fx(need / cut, 1) + ' times the cutoff grade. Comparing the grade of a narrow vein straight with the cutoff is a common and costly mistake.',
        meta: { kind: kind, py: cut + ' / (' + t + ' / ' + W + ')' } });
    }
    // four blocks. The one that pays is a vein of middling width and grade, or a wide one of low grade that needs no waste; the others are rich but thin,
    // good enough only before the waste is counted, and either wide but too poor or once more spoiled by waste
    const B = function (w, g) { return { w: roundTo(w, 1), g: roundTo(g, m[4]) }; }, plain = r.int(0, 1) === 1, mid = r.step(2, 3, 0.1), thin = r.step(0.5, 1, 0.1), some = r.step(1.4, 2.6, 0.1), more = r.step(2, 3.2, 0.1), spoil = function (w) { return B(w, cut * W / w * r.step(0.68, 0.86, 0.02)); };
    const four = plain ? [B(W + r.step(0.3, 2.4, 0.1), cut * r.step(1.1, 1.4, 0.05)), B(thin, cut * W / thin * r.step(0.6, 0.84, 0.03)), spoil(more), spoil(some)] :
      [B(mid, cut * W / mid * r.step(1.12, 1.45, 0.03)), B(thin, cut * W / thin * r.step(0.6, 0.84, 0.03)), B(W + r.step(-0.4, 1.8, 0.1), cut * r.step(0.55, 0.85, 0.05)), spoil(some)], grade = four.map(function (x) { return x.g * x.w / Math.max(W, x.w); });
    if (grade[0] < 1.07 * cut || grade.slice(1).some(function (x) { return x > 0.92 * cut; }) || Math.max(four[0].g, four[2].g, four[3].g) > 0.95 * four[1].g || four[3].g < 1.12 * cut || (plain && four[2].g < 1.12 * cut) || !spread(four.map(function (x) { return x.w; }), 0.04) || !spread(four.map(function (x) { return x.g; }), 0.03) || four[1].g > m[2][1] * 1.4) again();
    const say = function (x) { return fx(x.w, 1) + ' ft wide with ' + fx(x.g, m[4]) + unit; };
    return mc(r, { prompt: 'In an invented mine the vein has been sampled in four blocks. Rock is worth milling if it holds at least ' + fx(cut, m[5]) + unit + ' of ' + m[0] + ' as it comes out of the mine. No opening can be less than ' + fx(W, 1) + ' ft wide, a wider vein is mined at its own width, and the wall rock holds no ' + m[0] + ' and weighs as much per cubic foot as the vein. The choices give the width and the grade of the vein in each block. Which block is worth mining?',
      right: say(four[0]), wrong: four.slice(1).map(say),
      hints: ['What counts is the grade of everything that comes out of the opening.', 'Where the vein is narrower than the opening, multiply its grade by its width and divide by the width of the opening. Then compare with the cutoff.'],
      why: (plain ? 'The vein ' + fx(four[0].w, 1) + ' ft wide is mined without waste, so its rock keeps the grade of ' + fx(four[0].g, m[4]) + unit + ', which is above ' + fx(cut, m[5]) + '. ' : tex('\\dfrac{' + fx(four[0].g, m[4]) + ' \\times ' + fx(four[0].w, 1) + '}{' + fx(W, 1) + '} = ' + sg(grade[0], 3)) + unit + ', which is above ' + fx(cut, m[5]) + '. ') + 'The richest vein is so thin that the rock from its opening would hold only ' + sg(grade[1], 2) + '. ' + (plain ? 'Once the waste is counted, the ones with ' + fx(four[2].g, m[4]) + ' and ' + fx(four[3].g, m[4]) + ' fall to ' + sg(grade[2], 2) + ' and ' + sg(grade[3], 2) + '.' : 'The one with ' + fx(four[3].g, m[4]) + ' falls to ' + sg(grade[3], 2) + ' once the waste is counted, and the one ' + fx(four[2].w, 1) + ' ft wide has too little ' + m[0] + ' in the first place.'),
      meta: { kind: kind } });
  };
