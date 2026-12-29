  // ---------------------------------------------------------------------------------------------------------------------
  // G5, the physics of climate: the logarithm of carbon dioxide, water vapor and the runaway greenhouse, limits on rain
  // ---------------------------------------------------------------------------------------------------------------------
  const g5CO2 = tex('\\mathrm{CO_2}'), g5W = ' W/m²', g5L = tex('L_\\mathrm{v} = 2.50\\times10^{6}\\ \\mathrm{J/kg}'), g5Rv = tex('R_\\mathrm{v} = 461.5\\ \\mathrm{J\\,kg^{-1}K^{-1}}');
  const g5N = function (x) { return x.toLocaleString('en-US'); };
  const g5M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const g5Four = function (x) { return Number(x.toPrecision(4)); };
  const g5Txt = function (x) { return x >= 999.5 ? g5N(Number(x.toPrecision(3))) : sg(x, 3); };          // three figures in text: 1,240 and not a power of ten
  const g5Neg = function (s) { return String(s).replace('-', '−'); };                                         // a negative number in running text
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const g5Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const g5Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.1) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // blackbody flux for each cm⁻¹ at a wavenumber in cm⁻¹, W/m²
  const g5B = function (nu, T) { return 3.741771852e-16 * Math.pow(100 * nu, 3) * 100 / (Math.exp(1.438776877 * nu / T) - 1); };

  G['G5-02'] = function (r) {
    const kind = r.pick(['from the amount', 'width of the band', 'from the band', 'equal steps', 'largest forcing']);
    const two = 'Each doubling of ' + g5CO2 + ' in the air gives a forcing of 3.93' + g5W + ', whatever the amount at the start. ', f2 = function (C, C0) { return 3.93 * Math.log(C / C0) / Math.LN2; };
    if (kind === 'from the amount') {
      if (r.int(0, 2)) {
        const q = r.pick([[278, r.int(390, 1140), 'In 1750 the air held 278 ppm of ' + g5CO2 + '. In one scenario it holds # ppm at the end of this century.'], [r.int(176, 192), 278, 'At the height of an invented ice age the air held @ ppm of ' + g5CO2 + ', and after it # ppm.'], [r.int(560, 1200), r.int(260, 480), 'Over some millions of years rocks took up ' + g5CO2 + ', and its amount in the air of an invented past fell from @ to # ppm.'], [r.int(380, 450), r.int(480, 980), 'A climate model is run with @ ppm of ' + g5CO2 + ' in the air and then with # ppm.']]), F = f2(q[1], q[0]), up = q[1] > q[0], ln = roundTo(Math.log(q[1] / q[0]), 4);
        if (Math.abs(F) < 0.8) again();
        g5Same(fx(3.93 * ln / 0.6931, 2), fx(F, 2));
        return num({ prompt: q[2].replace('@', g5N(q[0])).replace('#', g5N(q[1])) + ' ' + two + 'What is the forcing of the change? Count it as positive when it warms. Answer in W/m² to two decimal places.',
          answer: F, dp: 2, tol: 0.01, unit: 'W/m²', hints: ['Count doublings, not parts per million. The change need not be a whole number of them.', tex('F = 3.93\\,\\dfrac{\\ln(C/C_0)}{\\ln 2}') + '.'],
          why: tex('F = 3.93 \\times \\dfrac{\\ln(' + g5M(q[1]) + '/' + g5M(q[0]) + ')}{\\ln 2} = 3.93 \\times \\dfrac{' + (ln < 0 ? '(' + fx(ln, 4) + ')' : fx(ln, 4)) + '}{0.6931} = ' + fx(F, 2)) + g5W + '. ' + (up ? 'Taking the forcing as proportional to the amount added would give ' + fx(3.93 * (q[1] - q[0]) / q[0], 2) + g5W + '.' : 'The sign is negative, because the planet can send more heat to space when there is less of the gas.'),
          meta: { kind: kind, py: 'earth.co2_forcing(' + q[1] + ', ' + q[0] + ') * 3.93 / earth.co2_forcing(2, 1)' } });
      }
      const C0 = r.pick([278, 280, 400, 420]), F = r.step(1.2, 8, 0.1), C = C0 * Math.pow(2, F / 3.93), n = roundTo(F / 3.93, 4);
      if (C > 1300 || Math.abs(F / 3.93 - Math.round(F / 3.93)) < 0.04) again();
      g5Same(g5Txt(C0 * Math.pow(2, n)), g5Txt(C));
      return num({ prompt: two + 'Which amount of ' + g5CO2 + ' would give a forcing of ' + fx(F, 1) + g5W + ' compared with ' + C0 + ' ppm? Answer in ppm to three significant figures.',
        answer: C, sf: 3, unit: 'ppm', hints: ['How many doublings does this forcing stand for? It need not be a whole number.', tex('C = C_0 \\times 2^{F/3.93}') + '.'],
        why: tex('F/3.93 = ' + fx(n, 4)) + ' doublings, so ' + tex('C = ' + C0 + ' \\times 2^{' + fx(n, 4) + '} = ' + g5Txt(C).replace(/,/g, '{,}')) + ' ppm. The next ' + fx(F, 1) + g5W + ' would need ' + g5Txt(C * Math.pow(2, F / 3.93)) + ' ppm: equal forcings need equal factors.',
        meta: { kind: kind, py: 'earth.solve(lambda c: 3.93 * math.log(c / ' + C0 + ', 2) - ' + F + ', 1, 1e6)' } });
    }
    const l = r.pick([10.2, 10.2, 10, 10.5]), wings = 'In a simple model of the band of ' + g5CO2 + ' near 15 µm, absorption is strongest at 667 cm⁻¹ and falls on both sides by a factor of ' + tex('e') + ' over each distance ' + tex('l = ' + fx(l, 1)) + ' cm⁻¹. ';
    if (kind === 'width of the band') {
      if (r.int(0, 1)) {
        const t0 = r.pick([r.step(150, 900, 10), r.step(1000, 9000, 100), r.step(20000, 90000, 1000)]), w = 2 * l * Math.log(t0), h = w / 2, thick = t0 >= 20000;
        g5Same(sg(2 * l * roundTo(Math.log(t0), 3), 3), sg(w, 3));
        return num({ prompt: wings + 'On an invented planet' + (thick ? ' with far more of the gas than Earth,' : '') + ' the whole column of the gas has an optical depth of ' + g5N(t0) + ' at 667 cm⁻¹. How wide is the part of the band in which the optical depth is larger than 1? Answer in cm⁻¹ to three significant figures.',
          answer: w, sf: 3, unit: 'cm⁻¹', hints: ['How far from the center has the optical depth fallen from ' + g5N(t0) + ' to 1? The band has two sides.', 'The optical depth at a distance ' + tex('x') + ' from the center is ' + tex('\\tau_0\\,e^{-x/l}') + ', so it is 1 at ' + tex('x = l\\ln\\tau_0') + '.'],
          why: tex('x = ' + fx(l, 1) + ' \\times \\ln ' + g5M(t0) + ' = ' + fx(l, 1) + ' \\times ' + fx(Math.log(t0), 3) + ' = ' + sg(h, 4)) + ' cm⁻¹ on each side, so the band is ' + sg(w, 3) + ' cm⁻¹ wide, from ' + fx(667 - h, 0) + ' to ' + fx(667 + h, 0) + ' cm⁻¹. ' + (thick ? 'With a hundred times less gas it would lose only ' + tex('2 \\times ' + fx(l, 1) + ' \\times \\ln 100 = ' + fx(2 * l * Math.log(100), 0)) : 'Ten times as much gas would add only ' + tex('2 \\times ' + fx(l, 1) + ' \\times \\ln 10 = ' + fx(2 * l * Math.LN10, 0))) + ' cm⁻¹.',
          meta: { kind: kind, py: '2 * earth.solve(lambda x: ' + t0 + ' * math.exp(-x / ' + l + ') - 1, 0, 1000)' } });
      }
      const w1 = r.int(98, 122), k = r.step(1.3, 5, 0.1), w2 = Math.round(w1 + 2 * l * Math.log(k)), F = Math.exp((w2 - w1) / (2 * l));
      if (w2 - w1 < 5 || w2 - w1 > 36) again();
      return num({ prompt: wings + 'The width of the band is measured between the two points where the optical depth of the whole column is 1. ' + r.pick(['In two computed atmospheres', 'Above two invented planets']) + ' it is ' + w1 + ' and ' + w2 + ' cm⁻¹. How many times as much ' + g5CO2 + ' does the second atmosphere hold as the first? Answer to three significant figures.',
        answer: F, sf: 3, unit: '', hints: ['By how much has each edge moved? The band grows on both sides.', 'An edge moves by ' + tex('l') + ' for each factor of ' + tex('e') + ' in the amount of gas, so ' + tex('C_2/C_1 = e^{\\Delta x/l}') + '.'],
        why: 'Each edge has moved by ' + tex('(' + w2 + ' - ' + w1 + ')/2 = ' + fx((w2 - w1) / 2, 1)) + ' cm⁻¹, so ' + tex('C_2/C_1 = e^{' + fx((w2 - w1) / 2, 1) + '/' + fx(l, 1) + '} = ' + sg(F, 3)) + '. A little more width means a lot more gas. Counting the whole widening for one edge would give ' + sg(Math.exp((w2 - w1) / l), 3) + '.',
        meta: { kind: kind, py: '2 ** ((' + w2 + ' - ' + w1 + ') / (2 * ' + l + ' * math.log(2)))' } });
    }
    if (kind === 'from the band') {
      const q = r.pick([['a warm tropical sea', [297, 302, 1], [198, 208, 1]], ['farmland in the middle latitudes', [282, 292, 1], [214, 222, 1]], ['snowy land in winter', [255, 268, 1], [210, 218, 1]], ['the high middle of an ice sheet', [208, 216, 1], [222, 230, 1]]]), T = r.step.apply(null, q[1]), Tu = r.step.apply(null, q[2]), a = Number(g5B(667, T).toPrecision(3)), b = Number(g5B(667, Tu).toPrecision(3)), C0 = r.pick([278, 280, 400, 420]), C = r.pick([2, 2, 1.5, 3]) * C0, m = C / C0, d = l * Math.log(m), F = 2 * d * (a - b);
      if (Math.abs(F) < 0.3) again();
      g5Same(fx(2 * g5Four(d) * roundTo(a - b, 4), 2), fx(F, 2));
      return num({ prompt: wings + 'Inside the band the air is opaque, and what leaves for space comes from high up, where it is ' + Tu + ' K. Outside it, heat escapes straight from the ground. The sky over ' + q[0] + ' is clear and dry, and the ground is at ' + T + ' K. Near the edges of the band a blackbody gives off ' + sg(a, 3) + g5W + ' in each cm⁻¹ at ' + T + ' K and ' + sg(b, 3) + g5W + ' at ' + Tu + ' K. The amount of ' + g5CO2 + ' rises from ' + C0 + ' to ' + g5N(C) + ' ppm. What is the forcing there, by this model? Count it as positive when less heat escapes. Answer in W/m² to two decimal places.',
        answer: F, dp: 2, tol: 0.01, unit: 'W/m²', hints: ['More gas widens the band on both sides. By how many cm⁻¹? In each of them, what leaves the ground is replaced by what leaves the high air.', tex('F = 2\\,l\\,\\ln(C/C_0)\\,(\\pi B_\\text{ground} - \\pi B_\\text{high})') + '.'],
        why: 'Each edge moves by ' + tex(fx(l, 1) + ' \\times \\ln ' + (m === 1.5 ? '1.5' : m) + ' = ' + sg(d, 4)) + ' cm⁻¹. So ' + tex('F = 2 \\times ' + sg(d, 4) + ' \\times (' + sg(a, 3) + ' - ' + sg(b, 3) + ') = ' + fx(F, 2)) + g5W + '. ' + (F < 0 ? 'The forcing is negative: here more of the gas lets more heat escape, because the air above is warmer than the ice.' : m === 2 && T > 281 && T < 293 ? 'Detailed calculations for the whole Earth give 3.9' + g5W + ' for a doubling. Clouds and water vapor lower the forcing, and adjustments of the stratosphere raise it.' : 'Each doubling adds the same again, because each moves the edges by the same distance.'),
        meta: { kind: kind, py: '(' + a + ' - ' + b + ') * 2 * ' + l + ' * earth.co2_forcing(' + C + ', ' + C0 + ') / earth.co2_forcing(math.e, 1)' } });
    }
    if (kind === 'equal steps') {
      const C0 = r.pick([278, 280, 300, 320, 350, 400, 420, 450]), st = r.step(70, 250, 10), C = [1, 2, 3].map(function (i) { return C0 + i * st; }), F = C.map(function (c) { return f2(c, C0); }), add = F.map(function (x, i) { return x - (i ? F[i - 1] : 0); });
      add.forEach(function (x, i) { if (i) g5Same(fx(roundTo(F[i], 2) - roundTo(F[i - 1], 2), 2), fx(x, 2)); });
      return tb({ prompt: r.pick(['The amount of ' + g5CO2 + ' in the air of a climate model is raised', 'On an invented planet much like the Earth, great eruptions raise the amount of ' + g5CO2 + ' in the air']) + ' three times by the same step of ' + st + ' ppm, beginning at ' + C0 + ' ppm. ' + two + 'After each step fill in the forcing since the beginning and what this step has added, both in W/m² to two decimal places. Carry unrounded values.',
        header: [g5CO2 + ' (ppm)', 'Forcing since the beginning', 'Added by this step'],
        rows: C.map(function (c, i) { return [g5N(c), g5Cell(F[i], 2, 0.01), g5Cell(add[i], 2, 0.01)]; }),
        hints: ['Always compare with the ' + C0 + ' ppm at the beginning: ' + tex('F = 3.93\\,\\dfrac{\\ln(C/C_0)}{\\ln 2}') + '.', 'What a step adds is the difference between the forcing after it and the forcing before it.'],
        why: C.map(function (c, i) { return 'At ' + g5N(c) + ' ppm ' + tex('F = 3.93 \\times \\dfrac{\\ln(' + g5M(c) + '/' + C0 + ')}{0.6931} = ' + fx(F[i], 2)) + (i ? ', which is ' + fx(add[i], 2) + ' more' : '') + '. '; }).join('') + 'Equal steps add less and less, because each is a smaller part of what is already there. That is no reason to call the gas saturated: a doubling still adds as much as the one before.',
        meta: { kind: kind, py: '(lambda F: [F[0], F[0], F[1], F[1] - F[0], F[2], F[2] - F[1]])([3.93 * math.log(c / ' + C0 + ', 2) for c in (' + C.join(', ') + ')])' } });
    }
    // four changes, from little gas to much: one of the first three has the largest factor, and the last always has the largest step
    const w = r.int(0, 2), S = [r.step(180, 220, 10), r.step(260, 340, 10), r.step(440, 600, 20), r.step(800, 1000, 50)].map(function (a, i) { const b = 10 * Math.round(a * (i === w ? r.step(1.5, 1.7, 0.05) : r.step(1.24, 1.42, 0.02)) / 10); return { a: a, b: b, F: f2(b, a) }; }), step = S.map(function (s) { return s.b - s.a; });
    if (S.some(function (s, i) { return i !== w && S[w].F - s.F < 0.35; }) || step[3] < step[w] + 30) again();
    const text = function (s) { return 'From ' + g5N(s.a) + ' to ' + g5N(s.b) + ' ppm'; };
    return mc(r, { prompt: 'Four runs of a climate model differ only in how the ' + g5CO2 + ' in the air changes. ' + two + 'Which change gives the largest forcing?',
      right: text(S[w]), wrong: S.filter(function (_, i) { return i !== w; }).map(text),
      hints: ['Does the forcing go with the difference of the two amounts, or with something else?', 'Divide the amount at the end by the amount at the start. The largest factor gives the largest forcing.'],
      why: 'The factors are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s.b / s.a, 2); }).join(', ') + ' for the changes that begin at ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + g5N(s.a); }).join(', ') + ' ppm, and the forcings are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s.F, 2); }).join(', ') + g5W + '. The largest step, ' + g5N(step[3]) + ' ppm, starts from so much gas that it is only a factor of ' + fx(S[3].b / S[3].a, 2) + '.',
      meta: { kind: kind } });
  };

  const g5CC = 'The saturation vapor pressure ' + tex('e_\\mathrm{s}') + ' obeys the Clausius–Clapeyron relation, ' + tex('\\dfrac{1}{e_\\mathrm{s}}\\,\\dfrac{de_\\mathrm{s}}{dT} = \\dfrac{L_\\mathrm{v}}{R_\\mathrm{v}T^2}') + '. Use ' + g5L + ', ' + g5Rv + ' and 273.15 K for 0 °C, and take ' + tex('L_\\mathrm{v}') + ' as constant. ';
  const g5Ln = function (t1, t2) { return 2.5e6 / 461.5 * (1 / (t1 + 273.15) - 1 / (t2 + 273.15)); };          // ln of the ratio of the vapor pressures, from °C
  const g5Ln4 = function (t1, t2) { return roundTo(5417 * (1 / (t1 + 273.15) - 1 / (t2 + 273.15)), 4); };       // the same as the solutions print it
  const g5Exp = function (t1, t2) { return '5{,}417 \\times \\left(\\dfrac{1}{' + fx(t1 + 273.15, 2) + '} - \\dfrac{1}{' + fx(t2 + 273.15, 2) + '}\\right)'; };
  const g5Lim = 'Above warm oceans the air fills with water vapor until almost no infrared from the ground escapes. Such a planet cannot send more than about 290' + g5W + ' to space, and if it absorbs more than that on average, it warms until the oceans boil away. ';

  G['G5-05'] = function (r) {
    const kind = r.pick(['vapor in warmer air', 'closing window', 'inner edge', 'three worlds', 'which runs away']);
    if (kind === 'vapor in warmer air') {
      if (r.int(0, 1)) {
        // [morning or beginning °C], [warming], words
        const q = r.pick([[[2, 14, 0.5], [3, 12, 0.5], 'In a river valley it is @ °C in the morning, and', 'In the afternoon it is # °C there. What is'], [[2, 14, 0.5], [2, 9, 0.5], 'Air at @ °C comes in from a cold sea, where', 'Over the land it warms to # °C. What is'], [[22, 29.5, 0.5], [1.5, 6, 0.5], 'The air over a warm bay is at @ °C, and', 'In a model of a hotter climate it is at # °C. What is'], [[13, 20, 0.5], [4, 12, 0.5], 'In a greenhouse it is @ °C at sunrise, and', 'At noon it is # °C there. What is']]);
        const t1 = r.step.apply(null, q[0]), t2 = roundTo(t1 + r.step.apply(null, q[1]), 1), e1 = Number(E().satVapor(t1).toPrecision(3)), x = e1 * Math.exp(g5Ln(t1, t2)), ln = g5Ln4(t1, t2);
        g5Same(sg(e1 * Math.exp(ln), 3), sg(x, 3));
        return num({ prompt: g5CC + q[2].replace('@', fx(t1, 1)) + ' ' + tex('e_\\mathrm{s}') + ' is ' + sg(e1, 3) + ' hPa. ' + q[3].replace('#', fx(t2, 1)) + ' ' + tex('e_\\mathrm{s}') + ' then? Answer in hPa to three significant figures.',
          answer: x, sf: 3, unit: 'hPa', hints: ['Integrate the relation between the two temperatures, in kelvins.', tex('\\ln\\dfrac{e_2}{e_1} = \\dfrac{L_\\mathrm{v}}{R_\\mathrm{v}}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)') + '. Keep at least six figures of the two fractions.'],
          why: tex('\\ln\\dfrac{e_2}{e_1} = ' + g5Exp(t1, t2) + ' = ' + fx(ln, 4)) + ', so ' + tex('e_2 = ' + sg(e1, 3) + ' \\times e^{' + fx(ln, 4) + '} = ' + sg(x, 3)) + ' hPa. That is ' + fx(100 * (x / e1 - 1), 0) + '% more after a warming of ' + fx(t2 - t1, 1) + ' °C, or about ' + fx(100 * (Math.pow(x / e1, 1 / (t2 - t1)) - 1), 1) + '% for each degree, compounded.',
          meta: { kind: kind, py: 'earth.rk4(lambda T, e: e * 2.5e6 / (461.5 * T * T), ' + e1 + ', ' + t1 + ' + 273.15, ' + t2 + ' + 273.15, 200)[-1][1]' } });
      }
      const q = r.pick([['double', 2], ['grow by half', 1.5], ['grow by a quarter', 1.25], ['triple', 3]]), t1 = r.step(2, 30, 0.5), T1 = t1 + 273.15, T2 = 1 / (1 / T1 - Math.log(q[1]) / 5417.118), d = T2 - T1, ln = roundTo(Math.log(q[1]), 4);
      if (t1 + d > 45) again();
      const inv = Number((1 / T1 - ln / 5417).toPrecision(6));
      g5Same(fx(1 / inv, 1), fx(T2, 1));
      g5Same(fx(1 / inv - T1, 1), fx(d, 1));
      return num({ prompt: g5CC + 'Air is saturated at ' + fx(t1, 1) + ' °C. By how much must it warm for its saturation vapor pressure to ' + q[0] + '? Answer in °C to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: '°C', hints: ['Integrate the relation between the two temperatures, in kelvins. The ratio of the vapor pressures is given.', tex('\\dfrac{1}{T_2} = \\dfrac{1}{T_1} - \\dfrac{R_\\mathrm{v}}{L_\\mathrm{v}}\\ln ' + q[1]) + '. Keep at least six figures of each fraction.'],
        why: tex('\\dfrac{1}{T_2} = \\dfrac{1}{' + fx(T1, 2) + '} - \\dfrac{' + fx(ln, 4) + '}{5{,}417} = ' + sg(inv, 6)) + ' per kelvin, so ' + tex('T_2 = ' + fx(T2, 1)) + ' K, ' + fx(d, 1) + ' °C warmer. The vapor grows by ' + fx(100 * 5417.118 / (T1 * T1), 1) + '% for the first degree. ' + (t1 > 20 ? 'In colder air the same factor would need less warming.' : 'In warmer air the same factor would need more warming.'),
        meta: { kind: kind, py: '461.5 * (' + t1 + ' + 273.15) ** 2 * math.log(' + q[1] + ') / (2.5e6 - 461.5 * (' + t1 + ' + 273.15) * math.log(' + q[1] + '))' } });
    }
    if (kind === 'closing window') {
      const q = r.pick([[[16, 24], [5, 14], 'The sea of an invented planet is at @ °C', 'As the star of the planet grows brighter, the sea warms'], [[25, 28], [2, 8], 'In a climate model the tropical ocean is at @ °C', 'In a run with far more ' + g5CO2 + ' it warms']]), t1 = r.int.apply(null, q[0]), t2 = t1 + r.int.apply(null, q[1]), e1 = Number(E().satVapor(t1).toPrecision(3)), e2 = Number(E().satVapor(t2).toPrecision(3)), tau = roundTo(0.72 * Math.pow(e1 / 35.6, 2) * r.step(0.8, 1.3, 0.05), 2), deep = 'Between 8 and 12 µm, infrared from the ground can still escape through moist air: this is the window. What closes it is absorption by water molecules that meet each other, so its optical depth grows with the square of the vapor pressure. ';
      if (tau < 0.15 || t2 > 36) again();
      if (r.int(0, 1)) {
        const x = tau * e2 * e2 / (e1 * e1), A = 100 * Math.exp(-x), k4 = g5Four(e2 / e1), x3 = Number((tau * k4 * k4).toPrecision(3));
        if (A < 6) again();
        g5Same(fx(100 * Math.exp(-x3), 0), fx(A, 0));
        return num({ prompt: deep + q[2].replace('@', t1) + ', and the window above it has an optical depth of ' + fx(tau, 2) + '. ' + q[3] + ' to ' + t2 + ' °C, and the relative humidity of the air stays the same. The saturation vapor pressure is ' + sg(e1, 3) + ' hPa at ' + t1 + ' °C and ' + sg(e2, 3) + ' hPa at ' + t2 + ' °C. What percentage of the infrared that the sea gives off in the window then passes straight up through the air? Answer to the nearest percent.',
          answer: A, dp: 0, tol: 1, unit: '%', hints: ['By what factor does the vapor pressure grow? At the same relative humidity it goes with the saturation vapor pressure.', 'Multiply the optical depth by the square of this factor. The share that passes is ' + tex('e^{-\\tau}') + '.'],
          why: 'The vapor pressure grows by a factor of ' + tex(sg(e2, 3) + '/' + sg(e1, 3) + ' = ' + sg(k4, 4)) + ', so the optical depth becomes ' + tex(fx(tau, 2) + ' \\times ' + sg(k4, 4) + '^2 = ' + sg(x3, 3)) + ' and ' + tex('e^{-' + sg(x3, 3) + '} = ' + fx(A / 100, 2)) + ', or ' + fx(A, 0) + '%. Before, ' + fx(100 * Math.exp(-tau), 0) + '% passed. ' + (A < 25 ? 'With the window nearly shut, more warming hardly raises what the planet sends to space.' : 'As the window closes, each further degree raises the heat sent to space by less.'),
          meta: { kind: kind, py: '100 * earth.transmission(' + tau + ') ** ((' + e2 + ' / ' + e1 + ') ** 2)' } });
      }
      const rh = r.pick([0.75, 0.8, 0.85]), e = Number((rh * e1).toPrecision(3)), p = r.pick([5, 10, 15, 20, 25]), ln = roundTo(Math.log(100 / p), 3), x = e * Math.sqrt(Math.log(100 / p) / tau);
      if (x > 55 || x < 1.25 * e) again();
      g5Same(sg(e * Math.sqrt(ln / tau), 3), sg(x, 3));
      return num({ prompt: deep + q[2].replace('@', t1) + '. The air above it has a vapor pressure of ' + sg(e, 3) + ' hPa, and the window has an optical depth of ' + fx(tau, 2) + '. At what vapor pressure would only ' + p + '% of the infrared that the sea gives off in the window pass straight up through the air? Answer in hPa to three significant figures.',
        answer: x, sf: 3, unit: 'hPa', hints: ['Which optical depth lets ' + p + '% pass? The share that passes is ' + tex('e^{-\\tau}') + '.', 'The optical depth must grow by the square of the factor by which the vapor pressure grows.'],
        why: 'The optical depth must be ' + tex('\\ln(100/' + p + ') = ' + fx(ln, 3)) + ', so the vapor pressure is ' + tex(sg(e, 3) + ' \\times \\sqrt{' + fx(ln, 3) + '/' + fx(tau, 2) + '} = ' + sg(x, 3)) + ' hPa. Now ' + fx(100 * Math.exp(-tau), 0) + '% passes. Because of the square the window closes within a rather small range of temperatures.',
        meta: { kind: kind, py: 'earth.solve(lambda e: 100 * earth.transmission(' + tau + ' * (e / ' + e + ') ** 2) - ' + p + ', ' + e + ', 1000)' } });
    }
    if (kind === 'inner edge') {
      const lim = r.pick([280, 285, 290, 295, 300]), al = r.step(0.18, 0.42, 0.01), edge = g5Lim.replace('about 290', String(lim)).replace('Above warm oceans', 'In a simple model of a planet with oceans');
      if (r.int(0, 1)) {
        const star = r.int(0, 1) === 1, Ls = star ? r.step(0.4, 1.8, 0.05) : 1, d = Math.sqrt(1361 * Ls * (1 - al) / (4 * lim));
        return num({ prompt: edge + 'The planet reflects ' + Math.round(100 * al) + '% of the light that reaches it. ' + (star ? 'Its star gives off ' + fx(Ls, 2) + ' times as much light as the Sun. ' : 'Its star is just like the Sun. ') + 'At the distance of Earth from the Sun, 1 AU, the Sun sends 1,361' + g5W + ' through a surface that faces it, and this falls with the square of the distance. How near its star can the planet be without losing its oceans? Answer in AU to three significant figures.',
          answer: d, sf: 3, unit: 'AU', hints: ['Spread over the whole globe, the planet gets a quarter of the light that falls on a surface facing the star, and it absorbs what it does not reflect.', 'At the edge ' + tex('\\dfrac{S(1 - \\alpha)}{4} = ' + lim) + g5W + ', with ' + tex('\\alpha') + ' the share reflected and ' + tex('S = 1{,}361' + (star ? '\\,L' : '') + '/d^2') + (star ? ' for a star of ' + tex('L') + ' suns' : '') + ', ' + tex('d') + ' in AU.'],
          why: 'At the edge ' + tex('S = \\dfrac{4 \\times ' + lim + '}{1 - ' + fx(al, 2) + '} = ' + g5M(roundTo(4 * lim / (1 - al), 0))) + g5W + ', so ' + tex('d = \\sqrt{\\dfrac{1{,}361' + (star ? ' \\times ' + fx(Ls, 2) : '') + '}{' + g5M(roundTo(4 * lim / (1 - al), 0)) + '}} = ' + sg(d, 3)) + ' AU. ' + (star ? 'A brighter star pushes the edge outward with the square root of its light.' : 'Venus, at 0.72 AU, lies inside it.') + ' Clouds make the true edge uncertain, because they change what the planet reflects as it warms.',
          meta: { kind: kind, py: 'earth.solve(lambda d: earth.blackbody_flux(earth.planet_temperature(1361 * ' + Ls + ' / d ** 2, ' + al + ')) - ' + lim + ', 0.05, 20)' } });
      }
      const S = r.step(1900, 2700, 20), need = 100 * (1 - 4 * lim / S);
      return num({ prompt: edge + 'An invented planet gets ' + g5N(S) + g5W + ' of light on a surface that faces its star, and its bright clouds reflect much of it. What percentage of the light must the planet reflect, at least, to keep its oceans? Answer to one decimal place.',
        answer: need, dp: 1, tol: 0.1, unit: '%', hints: ['Spread over the whole globe, the planet gets a quarter of this light. It may absorb no more than it can send to space.', tex('\\dfrac{S(1 - \\alpha)}{4} = ' + lim) + g5W + ' at the limit. Solve for ' + tex('\\alpha') + ', the share reflected.'],
        why: tex('\\alpha = 1 - \\dfrac{4 \\times ' + lim + '}{' + g5M(S) + '} = 1 - ' + fx(4 * lim / S, 4) + ' = ' + fx(need / 100, 3)) + ', or ' + fx(need, 1) + '%. The Earth reflects about 30%' + (need > 50 ? '. To reflect so much more, a planet needs an unbroken cover of thick cloud.' : ', so this planet needs more bright cloud than the Earth has.'),
        meta: { kind: kind, py: '100 * earth.solve(lambda a: ' + S + ' / 4 * (1 - a) - ' + lim + ', 0, 1)' } });
    }
    if (kind === 'three worlds') {
      const lim = r.pick([280, 290, 300]), S = [r.step(1850, 2600, 10), r.step(1300, 1750, 10), r.step(700, 1200, 10)], al = [r.step(0.35, 0.78, 0.01), r.step(0.08, 0.35, 0.01), r.step(0.1, 0.4, 0.01)], ab = S.map(function (s, i) { return s * (1 - al[i]) / 4; }), run = al.map(function (a) { return 4 * lim / (1 - a); }), over = ab.map(function (a) { return a > lim; }), n = over.filter(Boolean).length, name = ['Inner', 'Middle', 'Outer'];
      if (n < 1 || n > 2 || ab.some(function (a) { return Math.abs(a - lim) < 8; }) || over[2]) again();
      const list = name.filter(function (_, i) { return over[i]; });
      return tb({ prompt: 'Three invented planets with oceans circle one star. ' + g5Lim.replace('about 290', String(lim)).replace('Such a planet', 'In this problem such a planet') + 'The starlight given is that on a surface that faces the star. For each planet fill in the starlight that it absorbs, averaged over the globe, and how strong the starlight would have to be for its oceans to boil away, if it went on reflecting the same share. Give all values in W/m² to the nearest whole number.',
        header: ['Planet', 'Starlight (W/m²)', 'Share reflected', 'Absorbed (W/m²)', 'Limit for the starlight (W/m²)'],
        rows: S.map(function (s, i) { return [name[i], g5N(s), fx(al[i], 2), g5Cell(ab[i], 0, ab[i] >= 100 ? 1 : 0), g5Cell(run[i], 0, 1)]; }),
        hints: ['A globe has four times the area of the disk that catches the light, so the average is a quarter of the starlight, less what is reflected.', 'At the limit the planet absorbs exactly ' + lim + g5W + ', so the starlight is ' + tex('\\dfrac{4 \\times ' + lim + '}{1 - \\alpha}') + ', with ' + tex('\\alpha') + ' the share reflected.'],
        why: S.map(function (s, i) { return name[i] + ': ' + tex('\\dfrac{' + g5M(s) + ' \\times (1 - ' + fx(al[i], 2) + ')}{4} = ' + fx(ab[i], 0)) + ' and ' + tex('\\dfrac{4 \\times ' + lim + '}{1 - ' + fx(al[i], 2) + '} = ' + g5M(roundTo(run[i], 0))) + g5W + '. '; }).join('') + (n === 1 ? 'Only the ' + list[0].toLowerCase() + ' planet absorbs' : 'The ' + list[0].toLowerCase() + ' and ' + list[1].toLowerCase() + ' planets absorb') + ' more than ' + lim + g5W + ' and will lose ' + (n === 1 ? 'its' : 'their') + ' oceans.' + (over[0] ? '' : ' The inner planet gets the most light, but its clouds save it.'),
        meta: { kind: kind, py: '[v for S, a in (' + S.map(function (s, i) { return '(' + s + ', ' + al[i] + ')'; }).join(', ') + ') for v in (earth.blackbody_flux(earth.planet_temperature(S, a)), ' + lim + ' / ((1 - a) / 4))]' } });
    }
    // four planets [starlight, share reflected]: only the first absorbs more than 305; then the strongest starlight with bright clouds, the darkest planet in weak starlight, a planet much like the Earth in somewhat stronger light
    const S = [[r.step(1500, 1900, 10), r.step(0.12, 0.3, 0.01)], [r.step(2200, 2700, 10), r.step(0.6, 0.78, 0.01)], [r.step(700, 1100, 10), r.step(0.05, 0.1, 0.01)], [r.step(1380, 1500, 10), r.step(0.29, 0.36, 0.01)]].map(function (s) { return { S: s[0], a: s[1], q: s[0] * (1 - s[1]) / 4 }; });
    if (S[0].q < 308 || S.slice(1).some(function (s) { return s.q > 270; }) || S[0].a < S[2].a + 0.04) again();
    const text = function (s) { return 'Starlight of ' + g5N(s.S) + g5W + ', of which ' + Math.round(100 * s.a) + '% is reflected'; };
    return mc(r, { prompt: 'Four invented planets have oceans and air like that of the Earth. ' + g5Lim.replace('Such a planet cannot send more than about 290' + g5W + ' to space', 'Such a planet can send only about 290' + g5W + ' to space (estimates run from 280 to 300)') + 'The starlight given is that on a surface that faces the star. Which planet will lose its oceans?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['How much starlight does each planet absorb, averaged over its whole globe?', 'The average is ' + tex('S(1 - \\alpha)/4') + ', with ' + tex('S') + ' the starlight given and ' + tex('\\alpha') + ' the share reflected.'],
      why: 'The planets absorb ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s.q, 0); }).join(', ') + g5W + ' for starlight of ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + g5N(s.S); }).join(', ') + g5W + '. Only ' + fx(S[0].q, 0) + g5W + ' lies above the limit, by any of the estimates. The strongest starlight falls on bright clouds, and the darkest planet gets too little light. Leaving out the factor of 4 would make every one of them boil.',
      meta: { kind: kind } });
  };

  const g5Rain = 'The heat that condensing vapor sets free, ' + tex('L_\\mathrm{v}P') + ', and the sensible heat from the ground must together make up for what the air loses by radiation. ', g5K = ' With each °C of warming the air loses ';
  // what warms the planet: [words, share of the forcing that heats the air itself, the words in a table]
  const g5Agents = [['more ' + g5CO2, 0.8, 'More ' + g5CO2], ['a brighter Sun', 0.2, 'A brighter Sun'], ['soot in the air', 2.5, 'Soot in the air']];

  G['G5-09'] = function (r) {
    const kind = r.pick(['rain from the cooling', 'change of rain', 'slower overturning', 'three ways to warm', 'largest rise in rain']);
    if (kind === 'rain from the cooling') {
      const planet = r.int(0, 2) > 0, Q = planet ? r.int(60, 150) : r.int(98, 108), H = planet ? r.int(8, 34) : r.int(17, 23), P = (Q - H) / 2.5e6 * 3.156e7, mm = 'One kilogram of water on a square meter is a layer of 1 mm. Use ' + g5L + ' and ' + tex('3.156\\times10^{7}') + ' s in a year. ';
      const who = planet ? 'On an invented planet with oceans' : 'In a simple budget of the Earth';
      if (r.int(0, 1)) {
        g5Same(g5Txt(Number(((Q - H) / 2.5e6).toPrecision(4)) * 3.156e7), g5Txt(P));
        return num({ prompt: who + ' the air loses ' + Q + g5W + ' by radiation on average, counting what it absorbs and what it gives off. ' + g5Rain + 'The sensible heat is ' + H + g5W + '. ' + mm + 'How much rain and snow falls in a year on average? Answer in mm to three significant figures.',
          answer: P, sf: 3, unit: 'mm', hints: ['How much heat is left for condensing vapor to supply?', 'Divide it by ' + tex('L_\\mathrm{v}') + ' to get kilograms per square meter and second. Then multiply by the seconds in a year.'],
          why: 'Condensation supplies ' + tex(Q + ' - ' + H + ' = ' + (Q - H)) + g5W + ', so ' + tex('P = \\dfrac{' + (Q - H) + '}{2.50\\times10^{6}} = ' + tsg((Q - H) / 2.5e6, 4)) + ' kg m⁻² s⁻¹, or ' + g5Txt(P) + ' mm in a year. ' + (planet ? 'More vapor in the air would not by itself bring more rain: the air must also be able to lose the heat that it sets free.' : 'The measured mean is close to 1,000 mm a year.'),
          meta: { kind: kind, py: '(' + Q + ' - ' + H + ') * 3.156e7 * 1000 / (2.5e6 * 1000)' } });
      }
      const P0 = r.step(420, 1500, 10), q = P0 * 2.5e6 / 3.156e7, out = q + H;
      return num({ prompt: 'On an invented planet with oceans, ' + g5N(P0) + ' mm of rain and snow fall in a year on average. ' + g5Rain + 'The sensible heat is ' + H + g5W + '. ' + mm + 'How much heat does the air lose by radiation on average? Answer in W/m² to one decimal place.',
        answer: out, dp: 1, tol: 0.1, unit: 'W/m²', hints: ['How many kilograms of vapor condense above each square meter in a second?', 'Multiply by ' + tex('L_\\mathrm{v}') + ' and add the sensible heat.'],
        why: tex('L_\\mathrm{v}P = \\dfrac{2.50\\times10^{6} \\times ' + g5M(P0) + '}{3.156\\times10^{7}} = ' + fx(q, 2)) + g5W + ', and ' + tex(fx(q, 2) + ' + ' + H + ' = ' + fx(out, 1)) + g5W + '. Radiation cools the air as a whole all the time, and the heat of condensing vapor makes up for much of it.',
        meta: { kind: kind, py: 'earth.solve(lambda Q: (Q - ' + H + ') / 2.5e6 * 3.156e7 - ' + P0 + ', 0, 1000)' } });
    }
    const k = r.step(1.9, 2.5, 0.1), LP = r.int(78, 86), slow = 'Rain and snow set free ' + LP + g5W + ' of heat on average.' + g5K + fx(k, 1) + g5W + ' more by radiation, and rain must grow to make up for it. ', fast = 'The gas that causes the warming also absorbs infrared in the air and heats it directly, by a share of 0.8 of its forcing. This part holds rain back. Changes of the sensible heat are left out. ';
    if (kind === 'change of rain') {
      const F = r.step(2.6, 7.8, 0.1), dT = r.step(0.8, 4.8, 0.1), dq = k * dT - 0.8 * F, pc = 100 * dq / LP, start = r.pick(['A climate model gets more ' + g5CO2, 'On an invented planet much like the Earth, eruptions add ' + g5CO2 + ' to the air']) + ', with a forcing of ' + fx(F, 1) + g5W + ', and the globe ';
      if (r.int(0, 2)) {
        if (Math.abs(pc) < 0.8 || pc < -2 || dT > 1.15 * F) again();
        g5Same(fx(100 * roundTo(dq, 2) / LP, 1), fx(pc, 1));
        return num({ prompt: start + (pc < 0 ? 'has warmed by ' + fx(dT, 1) + ' °C so far' : 'warms by ' + fx(dT, 1) + ' °C') + '. ' + slow + fast + 'By what percentage does the rain of the globe change? Give a decrease a minus sign. Answer to one decimal place.',
          answer: pc, dp: 1, tol: 0.1, unit: '%', hints: ['Two changes work against each other: one goes with the warming and the other with the forcing.', 'In W/m² the change is ' + tex(fx(k, 1) + '\\,\\Delta T - 0.8F') + '. Divide it by the heat that rain sets free.'],
          why: tex('L_\\mathrm{v}\\Delta P = ' + fx(k, 1) + ' \\times ' + fx(dT, 1) + ' - 0.8 \\times ' + fx(F, 1) + ' = ' + fx(dq, 2)) + g5W + ', which is ' + tex((dq < 0 ? '-' : '') + '\\dfrac{' + fx(Math.abs(dq), 2) + '}{' + LP + '} = ' + fx(pc, 1) + '\\%') + '. ' + (pc < 0 ? 'Soon after the gas is added the warming is still small, and rain can even decrease.' : 'That is ' + fx(pc / dT, 1) + '% for each degree, while the vapor in the air grows by about 7%. The heat that the air can lose limits the rain, not the vapor.'),
          meta: { kind: kind, py: '100 * ((' + LP + ' + ' + k + ' * ' + dT + ' - 0.8 * ' + F + ') / ' + LP + ' - 1)' } });
      }
      const T0 = roundTo(0.8 * F / k, 6);
      if (T0 < 0.9 || T0 > 3.4) again();
      return num({ prompt: start + 'then warms slowly. ' + slow + fast + 'At first the rain of the globe is less than before. After how much warming is it back where it was? Answer in °C to two decimal places.',
        answer: T0, dp: 2, tol: 0.01, unit: '°C', hints: ['At that moment the two changes cancel.', tex(fx(k, 1) + '\\,\\Delta T = 0.8F') + '. The heat that rain sets free is not needed.'],
        why: tex('\\Delta T = \\dfrac{0.8 \\times ' + fx(F, 1) + '}{' + fx(k, 1) + '} = \\dfrac{' + fx(0.8 * F, 2) + '}{' + fx(k, 1) + '} = ' + fx(T0, 2)) + ' °C. Only the warming beyond this brings more rain than at the start.',
        meta: { kind: kind, py: 'earth.solve(lambda T: ' + k + ' * T - 0.8 * ' + F + ', 0, 100)' } });
    }
    if (kind === 'slower overturning') {
      const v = r.step(6.4, 7.2, 0.1), p = r.step(1.6, 2.6, 0.1), dT = r.step(1.5, 5, 0.5), V = Math.pow(1 + v / 100, dT), R = Math.pow(1 + p / 100, dT), V4 = roundTo(V, 4), R4 = roundTo(R, 4), rates = r.pick(['In a climate model', 'On an invented planet much like the Earth,']) + ' the vapor in the air grows by ' + fx(v, 1) + '% with each °C of warming and the rain of the globe by only ' + fx(p, 1) + '%, each compounded. ';
      if (r.int(0, 1)) {
        const x = 100 * (1 - R / V);
        g5Same(fx(100 * (1 - R4 / V4), 1), fx(x, 1));
        return num({ prompt: rates + 'All the rain comes from air that rises in clouds, and each kilogram of it brings up its vapor and rains it out. By what percentage does the mass of air that rises shrink when the globe warms by ' + fx(dT, 1) + ' °C? Answer to one decimal place.',
          answer: x, dp: 1, tol: 0.1, unit: '%', hints: ['The rain is the mass of rising air times the vapor in each kilogram of it.', 'Divide the factor by which rain grows by the factor by which vapor grows. How far is the result below 1?'],
          why: 'Rain grows by a factor of ' + tex(sg(1 + p / 100, 4) + '^{' + dT + '} = ' + fx(R, 4)) + ' and vapor by ' + tex(sg(1 + v / 100, 4) + '^{' + dT + '} = ' + fx(V, 4)) + ', so the mass of rising air goes with ' + tex(fx(R, 4) + '/' + fx(V, 4) + ' = ' + fx(R / V, 4)) + ' and shrinks by ' + fx(x, 1) + '%. The overturning of the tropics as a whole slows down, although single storms may grow stronger.',
          meta: { kind: kind, py: '100 - 100 * math.exp(' + dT + ' * (math.log(1 + ' + p + ' / 100) - math.log(1 + ' + v + ' / 100)))' } });
      }
      const W = r.step(22, 28, 0.5), P = r.step(2.5, 3.1, 0.1), d0 = W / P, d1 = d0 * V / R;
      g5Same(fx(g5Four(W * V4) / g5Four(P * R4), 1), fx(d1, 1));
      return num({ prompt: rates + 'At the start the air holds ' + fx(W, 1) + ' kg of vapor above each square meter, and ' + fx(P, 1) + ' mm of rain fall in a day on average. One kilogram of water on a square meter is a layer of 1 mm. How long does a water molecule stay in the air on average after the globe has warmed by ' + fx(dT, 1) + ' °C? Answer in days to one decimal place.',
        answer: d1, dp: 1, tol: 0.1, unit: 'days', hints: ['The mean stay is the amount of vapor divided by the rain.', 'Let the vapor and the rain grow, each by its own factor, and divide again.'],
        why: 'The vapor grows to ' + tex(fx(W, 1) + ' \\times ' + sg(1 + v / 100, 4) + '^{' + dT + '} = ' + sg(W * V, 4)) + ' kg/m² and the rain to ' + tex(fx(P, 1) + ' \\times ' + sg(1 + p / 100, 4) + '^{' + dT + '} = ' + sg(P * R, 4)) + ' mm a day, so the stay is ' + tex(sg(W * V, 4) + '/' + sg(P * R, 4) + ' = ' + fx(d1, 1)) + ' days. At the start it was ' + fx(d0, 1) + ' days. Water passes through the warmer air more slowly, because the vapor grows faster than the rain.',
        meta: { kind: kind, py: W + ' / ' + P + ' * math.exp(' + dT + ' * math.log((1 + ' + v + ' / 100) / (1 + ' + p + ' / 100)))' } });
    }
    const shares = 'Part of each forcing heats the air directly and holds rain back: a share of 0.8 for ' + g5CO2 + ', 0.2 for a brighter Sun and 2.5 for soot, which heats the air at the cost of the ground. Changes of the sensible heat are left out. ';
    if (kind === 'three ways to warm') {
      const dT = r.step(1.5, 3.5, 0.1), F = roundTo(dT * r.step(1.05, 1.35, 0.05), 1), dq = g5Agents.map(function (a) { return k * dT - a[1] * F; }), pc = dq.map(function (x) { return 100 * x / LP; });
      if (pc.some(function (x) { return Math.abs(x) < 0.25; })) again();
      return tb({ prompt: 'A climate model is warmed by ' + fx(dT, 1) + ' °C in three ways, each time by a forcing of ' + fx(F, 1) + g5W + '. ' + slow + shares + 'For each way fill in by how much the heat set free by rain changes, in W/m² to two decimal places, and by how much the rain changes, in percent to one decimal place. Give a decrease a minus sign.',
        header: ['Warmed by', 'Change of the heat (W/m²)', 'Change of the rain (%)'],
        rows: g5Agents.map(function (a, i) { return [a[2], g5Cell(dq[i], 2, 0.01), g5Cell(pc[i], 1, 0.1)]; }),
        hints: ['The part that goes with the warming, ' + tex(fx(k, 1) + '\\,\\Delta T') + ', is the same for all three.', 'Subtract the share of the forcing that heats the air directly. Then divide by ' + LP + g5W + '.'],
        why: 'The warming alone gives ' + tex(fx(k, 1) + ' \\times ' + fx(dT, 1) + ' = ' + fx(k * dT, 2)) + g5W + '. ' + g5Agents.map(function (a, i) { return 'With ' + a[0] + ': ' + tex(fx(k * dT, 2) + ' - ' + a[1] + ' \\times ' + fx(F, 1) + ' = ' + fx(dq[i], 2)) + g5W + ', or ' + g5Neg(fx(pc[i], 1)) + '%. '; }).join('') + (pc[2] < 0 ? 'The same warming can bring more rain or less. It depends on where the heat goes in.' : 'The same warming brings very different amounts of rain. It depends on where the heat goes in.'),
        meta: { kind: kind, py: '[v for f in (0.8, 0.2, 2.5) for q in (' + k + ' * ' + dT + ' - f * ' + F + ',) for v in (q, q / (' + LP + ' / 100))]' } });
    }
    // four runs [what warms, warming, forcing], the right one first and the one that warms most second; the last has only begun to warm. The Sun does not always win
    const S = (r.int(0, 1) ? [[1, r.step(2.2, 3, 0.1), r.step(2.4, 3.6, 0.1)], [0, r.step(3.1, 3.8, 0.1), r.step(4.6, 6.2, 0.1)], [2, r.step(1.8, 2.8, 0.1), r.step(1.4, 2.4, 0.1)], [0, r.step(0.9, 1.5, 0.1), r.step(3.4, 4.4, 0.1)]] : [[0, r.step(2.6, 3.3, 0.1), r.step(3.2, 4.2, 0.1)], [2, r.step(3.4, 4, 0.1), r.step(2.8, 3.8, 0.1)], [1, r.step(0.8, 1.3, 0.1), r.step(1, 1.6, 0.1)], [0, r.step(0.9, 1.5, 0.1), r.step(3.4, 4.4, 0.1)]]).map(function (s) { return { a: s[0], T: s[1], F: s[2], pc: 100 * (k * s[1] - g5Agents[s[0]][1] * s[2]) / LP }; });
    if (S.slice(1).some(function (s) { return S[0].pc - s.pc < 1; })) again();
    const text = function (s) { return 'Warmed by ' + g5Agents[s.a][0] + ': ' + fx(s.T, 1) + ' °C, with a forcing of ' + fx(s.F, 1) + g5W; };
    return mc(r, { prompt: 'Four runs of a climate model are warmed in different ways, and not all of them have reached balance. ' + slow + shares + 'In which run does the rain of the globe grow most?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Two things count for each run: how far it has warmed, and how much heat goes straight into the air.', 'Compare ' + tex(fx(k, 1) + '\\,\\Delta T - fF') + ', with ' + tex('f') + ' the share for what warms the planet.'],
      why: 'The changes are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + tex(fx(k, 1) + ' \\times ' + fx(s.T, 1) + ' - ' + g5Agents[s.a][1] + ' \\times ' + fx(s.F, 1) + ' = ' + fx(k * s.T - g5Agents[s.a][1] * s.F, 2)); }).join(', ') + g5W + ', or ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + g5Neg(fx(s.pc, 1)) + '%'; }).join(', ') + '. The run that warms most is not the one whose rain grows most, because so much of its forcing heats the air directly.',
      meta: { kind: kind } });
  };
