  // ---------------------------------------------------------------------------------------------------------------------
  // A10, ocean biogeochemistry and the carbon cycle: residence times, gas exchange, carbonate species, the yearly budget
  // Concentrations in micromoles per kilogram of seawater. Carbon: 1 Gt C = 3.664 Gt CO2, 2.12 Gt C for each ppm
  // ---------------------------------------------------------------------------------------------------------------------
  const a10Co2 = tex('\\mathrm{CO_2}'), a10Hco3 = tex('\\mathrm{HCO_3^-}'), a10Co3 = tex('\\mathrm{CO_3^{2-}}');
  const a10N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−'); };      // 10,300 in text
  const a10M = function (x, d) { return a10N(x, d).replace(/,/g, '{,}').replace('−', '-'); };                                                                                // 10{,}300 in math
  const a10T3 = function (x) { return x >= 1000 && x < 1e7 ? a10N(Number(x.toPrecision(3))) : sg(x, 3); };
  const a10D = function (x) { return String(x).split('.')[1] ? String(x).split('.')[1].length : 0; };                                                                        // the decimals a value needs
  const a10V = function (x) { return a10N(x, a10D(x)); }, a10W = function (x) { return a10M(x, a10D(x)); };
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const a10Same = function (shown, exact) { if (shown !== exact) again(); };
  const a10Four = function (x) { return Number(x.toPrecision(4)); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const a10Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // what is dissolved in the sea: name, µmol/kg in seawater, µmol/kg in river water, residence time in millions of years with all sources counted (textbook averages, rounded)
  const a10Salts = [['sodium', 469000, [230, 300, 10], [60, 80, 1]], ['chloride', 546000, [160, 230, 10], [90, 120, 5]], ['magnesium', 52800, [130, 170, 5], [10, 15, 0.5]], ['sulfate', 28200, [90, 125, 5], [8, 12, 0.5]],
    ['calcium', 10300, [330, 390, 10], [0.8, 1.2, 0.05]], ['potassium', 10200, [33, 45, 1], [8, 12, 0.5]], ['strontium', 90, [0.7, 1.1, 0.05], [2.4, 4, 0.1]], ['lithium', 26, [0.2, 0.3, 0.01], [1.5, 3, 0.1]]];
  // two ways out of the sea and the stay, in millions of years, if each were the only one
  const a10Ways = [['magnesium', 'hot springs at the mid-ocean ridges', [14, 24, 1], 'new clay and dolomite in sediments', [28, 60, 1]], ['sulfate', 'beds of gypsum', [16, 32, 1], 'pyrite in mud', [18, 36, 1]],
    ['calcium', 'shells and reefs on shallow shelves', [1.6, 2.8, 0.1], 'ooze on the deep seafloor', [1.5, 2.6, 0.1]], ['potassium', 'new clay in sediments', [14, 26, 1], 'altered basalt of the seafloor', [18, 40, 1]],
    ['uranium', 'mud without oxygen', [0.6, 1.1, 0.1], 'altered basalt and the shells of plankton', [0.7, 1.5, 0.1]]];
  G['A10-01'] = function (r) {
    const kind = r.pick(['residence time', 'supply', 'two ways out', 'after a change', 'spread unevenly']);
    if (kind === 'residence time') {
      const q = r.pick(a10Salts), c = q[1], v = r.step.apply(null, q[2]), t = 1.35e21 * c / (3.7e16 * v) / 1e6, S = a10Four(1.35e21 * c * 1e-6), F = a10Four(3.7e16 * v * 1e-6), n = Number((c / v).toPrecision(2));
      a10Same(sg(S / F / 1e6, 3), sg(t, 3));
      return num({ prompt: 'A kilogram of seawater holds ' + a10N(c) + ' µmol of ' + q[0] + ', and a kilogram of average river water ' + a10V(v) + ' µmol. The ocean holds ' + tex('1.35\\times10^{21}') + ' kg of water, and rivers bring it ' + tex('3.7\\times10^{16}') + ' kg a year. Suppose that the rivers are the only source and that the ocean is in a steady state. What is the residence time of ' + q[0] + ' in the ocean? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['A residence time is the stock divided by the flow that comes in, or goes out, every year.', 'Stock and flow are each a mass of water times a concentration. Both concentrations are in µmol/kg, so their unit cancels.'],
        why: 'The stock is ' + tex('1.35\\times10^{21} \\times ' + a10M(c) + '\\times10^{-6} = ' + tsg(S, 4)) + ' mol and the inflow ' + tex('3.7\\times10^{16} \\times ' + a10W(v) + '\\times10^{-6} = ' + tsg(F, 4)) + ' mol a year, so ' + tex('\\tau = \\dfrac{' + tsg(S, 4) + '}{' + tsg(F, 4) + '} = ' + tsg(t * 1e6, 3)) + ' years, or ' + sg(t, 3) + ' million. In that time the rivers bring the water of the whole ocean about ' + a10N(n) + ' times over.',
        meta: { kind: kind, py: '1.35e21 / 3.7e16 * (' + c + ' / ' + v + ') / 1e6' } });
    }
    if (kind === 'supply') {
      const hints = ['In a steady state as much comes in every year as goes out. The residence time says which part of the stock that is.', 'Find the stock in moles first: the mass of the water times the concentration, with ' + tex('1\\ \\mathrm{\\mu mol} = 10^{-6}') + ' mol. Then divide it by the residence time in years.'];
      if (r.int(0, 1)) {
        const q = r.pick(a10Salts), c = q[1], t = r.step.apply(null, q[3]), S = a10Four(1.35e21 * c * 1e-6), F = 1.35e21 * c * 1e-6 / (t * 1e6);
        a10Same(tsg(S / (t * 1e6), 3), tsg(F, 3));
        if (Math.abs(F / 1.23e12 - 1) < 0.03) again();                                              // the prompt shows this number as an example of typing
        return num({ prompt: 'Seawater holds ' + a10N(c) + ' µmol/kg of ' + q[0] + ', and the ocean has a mass of ' + tex('1.35\\times10^{21}') + ' kg. All sources and all ways out taken together, the residence time of ' + q[0] + ' is about ' + a10V(t) + ' million years. Take this figure as exact and the ocean as in a steady state. How much ' + q[0] + ' do rivers, hot springs and all other sources bring to the sea in a year? Answer in moles to three significant figures. Type a power of ten as 1.23e12.',
          answer: F, sf: 3, unit: 'mol', hints: hints,
          why: 'The stock is ' + tex('1.35\\times10^{21} \\times ' + a10M(c) + '\\times10^{-6} = ' + tsg(S, 4)) + ' mol, and ' + tex('\\dfrac{' + tsg(S, 4) + '}{' + a10M(t * 1e6) + '} = ' + tsg(F, 3)) + ' mol a year. As much leaves the water every year, into minerals and mud, or the sea would not stay as it is.',
          meta: { kind: kind, py: c + ' * 1e-6 / (' + t + ' * 1e6) * 1.35e21' } });
      }
      const W = r.step(0.6, 5, 0.1), c = r.step(18, 110, 1), t = r.step(4, 24, 0.5), S = a10Four(W * 1e16 * c * 1e-6), F = W * 1e10 * c / t;
      a10Same(tsg(S / t, 3), tsg(F, 3));
      if (Math.abs(F / 1.23e12 - 1) < 0.03) again();
      return num({ prompt: 'An invented inland sea holds ' + tex(fx(W, 1) + '\\times10^{16}') + ' kg of water with ' + c + ' µmol/kg of dissolved silicon. On average silicon stays dissolved there for ' + a10V(t) + ' years before diatoms build it into their shells and carry it to the bottom. The sea is in a steady state. How much dissolved silicon comes in every year? Answer in moles to three significant figures. Type a power of ten as 1.23e12.',
        answer: F, sf: 3, unit: 'mol', hints: hints,
        why: 'The stock is ' + tex(fx(W, 1) + '\\times10^{16} \\times ' + c + '\\times10^{-6} = ' + tsg(S, 4)) + ' mol, and ' + tex('\\dfrac{' + tsg(S, 4) + '}{' + a10W(t) + '} = ' + tsg(F, 3)) + ' mol a year. ' + (t < 12 ? 'A stay this short means that a dam on a large river would soon be felt in the whole sea.' : 'The same concentration with half the residence time would mean twice the supply.'),
        meta: { kind: kind, py: W + 'e16 / ' + t + ' * ' + c + ' / 1e6' } });
    }
    if (kind === 'two ways out') {
      const q = r.pick(a10Ways), a = r.step.apply(null, q[2]), b = r.step.apply(null, q[4]), t = 1 / (1 / a + 1 / b), start = 'In a steady state dissolved ' + q[0] + ' leaves the sea in two ways: into ' + q[1] + ' and into ' + q[3] + '. ';
      if (r.int(0, 2)) {
        const s = a10Four(1 / a + 1 / b);
        a10Same(sg(1 / s, 3), sg(t, 3));
        return num({ prompt: start + 'If the first were the only way out, ' + q[0] + ' would stay in the water for ' + a10V(a) + ' million years on average. If the second were the only one, it would stay for ' + a10V(b) + ' million years. What is the residence time with both at work? Answer in millions of years to three significant figures.',
          answer: t, sf: 3, unit: 'million years', hints: ['Each way takes its own share of the stock every year. Which can be added, the two times or the two shares?', tex('\\dfrac{1}{\\tau} = \\dfrac{1}{\\tau_1} + \\dfrac{1}{\\tau_2}') + '.'],
          why: tex('\\dfrac{1}{\\tau} = \\dfrac{1}{' + a10W(a) + '} + \\dfrac{1}{' + a10W(b) + '} = ' + sg(s, 4)) + ' per million years, so ' + tex('\\tau = ' + sg(t, 3)) + ' million years. With two ways out the stay is shorter than with either alone. Adding the two times would have given ' + a10V(roundTo(a + b, 1)) + ' million years.',
          meta: { kind: kind, py: a + ' * ' + b + ' / (' + a + ' + ' + b + ')' } });
      }
      const t0 = Number(sg(t, 3)), b0 = 1 / (1 / t0 - 1 / a), s = a10Four(1 / t0 - 1 / a), share = 100 * t0 / a;
      a10Same(sg(1 / s, 3), sg(b0, 3));
      return num({ prompt: start + 'Its residence time is ' + sg(t0, 3) + ' million years. If the first were the only way out, ' + q[0] + ' would stay in the water for ' + a10V(a) + ' million years on average. How long would it stay if the second were the only way out? Answer in millions of years to three significant figures.',
        answer: b0, sf: 3, unit: 'million years', hints: ['Each way takes its own share of the stock every year, and the two shares add up to the whole.', tex('\\dfrac{1}{\\tau_2} = \\dfrac{1}{\\tau} - \\dfrac{1}{\\tau_1}') + '.'],
        why: tex('\\dfrac{1}{\\tau_2} = \\dfrac{1}{' + sg(t0, 3) + '} - \\dfrac{1}{' + a10W(a) + '} = ' + sg(s, 4)) + ' per million years, so ' + tex('\\tau_2 = ' + sg(b0, 3)) + ' million years. The first way carries ' + tex('\\dfrac{' + sg(t0, 3) + '}{' + a10W(a) + '} = ' + fx(share / 100, 2)) + ' of all that leaves, and the second the rest.',
        meta: { kind: kind, py: a + ' * ' + sg(t0, 3) + ' / (' + a + ' - ' + sg(t0, 3) + ')' } });
    }
    if (kind === 'after a change') {
      const q = r.pick(a10Salts.slice(2)), c = q[1], tau = r.step.apply(null, q[3]), up = r.int(0, 1) === 1, p = up ? r.step(15, 60, 5) : r.step(15, 45, 5), t = roundTo(tau * r.step(0.25, 1.9, 0.01), tau > 5 ? 0 : 1), all = c * p / 100, s = roundTo(1 - Math.exp(-t / tau), 4), d = all * (1 - Math.exp(-t / tau));
      a10Same(sg(all * s, 3), sg(d, 3));
      return num({ prompt: 'Seawater holds ' + a10N(c) + ' µmol/kg of ' + q[0] + ', and the residence time of ' + q[0] + ' is ' + a10V(tau) + ' million years. For a long time supply and loss have been equal. ' + (up ? 'Then new mountains rise, and the supply grows by ' : 'Then the mountains are worn down, and the supply falls by ') + p + '% and stays there. Every year the same share of the stock leaves the sea as before. How much ' + (up ? 'higher' : 'lower') + ' is the concentration ' + a10V(t) + ' million years after the change? Answer in µmol/kg to three significant figures.',
        answer: d, sf: 3, unit: 'µmol/kg', hints: ['In the end the stock changes by the same percentage as the supply. How much of that change is done by then?', 'The distance from the new level shrinks as ' + tex('e^{-t/\\tau}') + ', so the share ' + tex('1 - e^{-t/\\tau}') + ' of the change is done after the time ' + tex('t') + '.'],
        why: 'In the end the concentration changes by ' + tex(fx(p / 100, 2) + ' \\times ' + a10M(c) + ' = ' + a10W(roundTo(all, 2))) + ' µmol/kg. After ' + a10V(t) + ' million years the share ' + tex('1 - e^{-' + a10W(t) + '/' + a10W(tau) + '} = ' + fx(s, 4)) + ' of this is done, or ' + tex(a10W(roundTo(all, 2)) + ' \\times ' + fx(s, 4) + ' = ' + (d >= 1000 ? a10M(Number(d.toPrecision(3))) : sg(d, 3))) + ' µmol/kg. The residence time is also the time that the sea needs to answer a change.',
        meta: { kind: kind, py: 'earth.one_layer([' + p + ' / 100 * ' + c + '], 1.0, ' + tau + ', dt=' + t + ')[0]' } });
    }
    // elements with amounts in the sea and yearly flows in moles close to those of the real ocean. The right one is gone before the ocean has mixed;
    // the others have the smallest stock, the largest flow, and a stock between. All but the first stay for more than ten thousand years
    const two = function (x) { return Number(x.toPrecision(2)); }, vary = function (q) { return [q[0], two(q[1] * r.step(0.85, 1.15, 0.05)), two(q[2] * r.step(0.8, 1.2, 0.05))]; };
    const Q = [r.pick([['Aluminum', 2e12, 1.4e10], ['Manganese', 4e11, 9e9], ['Iron', 8e11, 8e9]]), r.pick([['Rhenium', 5.4e10, 4.3e5], ['Thallium', 8.8e10, 4.7e6]]), r.pick([['Strontium', 1.2e17, 4e10], ['Boron', 5.7e17, 5e10], ['Lithium', 3.5e16, 1.8e10]]),
      r.pick([['Uranium', 1.9e13, 4.6e7], ['Molybdenum', 1.45e14, 2.4e8], ['Vanadium', 4.7e13, 7e8]])].map(vary);
    const t = Q.map(function (q) { return q[1] / q[2]; }), y = function (x) { return a10N(Number(x.toPrecision(2))) + ' years'; };
    if (t[0] > 300 || Q[2][2] <= Q[0][2]) again();
    const say = function (q) { return q[0] + ': ' + tex(tsg(q[1], 2)) + ' mol in the sea, ' + tex(tsg(q[2], 2)) + ' mol a year in and out'; };
    return mc(r, { prompt: 'Currents need about 1,000 years to mix the whole ocean. The choices give, for four dissolved elements, the amount in the sea and the amount that comes in and goes out every year, in figures close to those of the real ocean. For which of them should the concentration, compared with the salinity, vary most from one part of the ocean to another?',
      right: say(Q[0]), wrong: Q.slice(1).map(say),
      hints: ['Mixing evens out whatever stays in the water long enough. How long does each element stay?', 'Divide each stock by its flow, and compare the residence times with the mixing time.'],
      why: Q[0][0] + ' stays only ' + tex('\\dfrac{' + tsg(Q[0][1], 2) + '}{' + tsg(Q[0][2], 2) + '} = ' + a10M(t[0])) + ' years, much less than the ocean needs to mix, so it is gone before currents can spread it. ' + Q[1][0] + ', with the smallest stock, stays ' + y(t[1]) + ', ' + Q[2][0].toLowerCase() + ', with the largest flow, ' + y(t[2]) + ', and ' + Q[3][0].toLowerCase() + ' ' + y(t[3]) + '. Neither a small stock nor a large flow decides it, only the two together.',
      meta: { kind: kind } });
  };

  // carbon dioxide in seawater of salinity 35 by temperature: µmol/kg for each µatm (Weiss 1974) and Schmidt number (Wanninkhof 2014), rounded
  const a10Gas = { 5: [0.0521, 1540], 10: [0.0439, 1140], 15: [0.0375, 865], 20: [0.0324, 668], 25: [0.0284, 523] };
  const a10Law = tex('k = 0.251\\,U^2\\sqrt{660/Sc}') + ' in cm/h, with the wind speed ' + tex('U') + ' in m/s', a10Per = 'mmol/m² per day';
  // [where, temperatures, µatm in the water, wind in m/s]: a bloom draws the gas down, water from below brings it up
  const a10Skins = [['In a cold sea, where plankton bloom in spring,', [5, 10], [240, 370, 5], [5, 11, 0.5]], ['Near the equator, where water from below comes up and warms in the sun,', [25], [465, 560, 5], [4, 8, 0.5]],
    ['Off a coast where deep water has just come up,', [15], [520, 700, 10], [5, 9, 0.5]], ['In the middle latitudes in winter, while the sea cools,', [10, 15], [330, 390, 5], [7, 13, 0.5]]];
  G['A10-02'] = function (r) {
    const kind = r.pick(['flux', 'wind behind the flux', 'catching up', 'calm and windy', 'strongest uptake']);
    if (kind === 'flux') {
      const q = r.pick(a10Skins), T = r.pick(q[1]), K = a10Gas[T][0], Sc = a10Gas[T][1], p = r.step.apply(null, q[2]), U = r.step.apply(null, q[3]), out = p > 420, dC = K * (p - 420), k = 0.251 * U * U * Math.sqrt(660 / Sc), F = k * 0.24 * dC * 1.025;
      const m = a10Four(dC * 1.025), kc = a10Four(k), kd = a10Four(kc * 0.24);
      a10Same(sg(Math.abs(m * kd), 3), sg(Math.abs(F), 3));
      return num({ prompt: q[0] + ' the surface water is at ' + T + ' °C. The partial pressure of ' + a10Co2 + ' is ' + p + ' µatm in the water and 420 µatm in the air. At this temperature a kilogram of seawater holds ' + K + ' µmol of dissolved ' + a10Co2 + ' for each microatmosphere. The wind blows at ' + fx(U, 1) + ' m/s, and the transfer velocity is ' + a10Law + ' and ' + tex('Sc = ' + a10M(Sc)) + '. Use 1 cm/h = 0.24 m/day and a density of 1025 kg/m³. What is the flux through the surface? Answer in mmol/m² per day to three significant figures. Count a flux out of the sea as positive.',
        answer: F, sf: 3, unit: a10Per, hints: ['The gas goes from the higher partial pressure to the lower. How many µmol/kg does the water hold above or below its balance with the air?', 'The flux is the transfer velocity times the difference in concentration, ' + tex('F = k\\,(C_\\mathrm{w} - C_\\mathrm{a})') + '. Take ' + tex('k') + ' in m/day and the difference in mmol/m³: 1 µmol/kg is 1.025 mmol/m³.'],
        why: 'The difference is ' + tex(K + ' \\times (' + p + ' - 420) = ' + a10W(roundTo(dC, 4))) + ' µmol/kg, or ' + tex((dC < 0 ? '(' + a10W(roundTo(dC, 4)) + ')' : a10W(roundTo(dC, 4))) + ' \\times 1.025 = ' + sg(m, 4)) + ' mmol/m³. The transfer velocity is ' + tex('0.251 \\times ' + fx(U, 1) + '^2 \\times \\sqrt{660/' + a10M(Sc) + '} = ' + sg(kc, 4)) + ' cm/h, or ' + tex(sg(kc, 4) + ' \\times 0.24 = ' + sg(kd, 4)) + ' m/day. So ' + tex('F = ' + sg(kd, 4) + ' \\times ' + (dC < 0 ? '(' + sg(m, 4) + ')' : sg(m, 4)) + ' = ' + sg(F, 3)) + ' mmol/m² per day. ' + (out ? 'Water from below is rich in carbon, so here the sea gives the gas off.' : 'The minus sign says that the sea takes the gas up.'),
        meta: { kind: kind, py: '1.025 * ' + K + ' * (' + p + ' - 420) * 0.24 * 0.251 * ' + U + ' ** 2 * (' + Sc + ' / 660) ** -0.5' } });
    }
    if (kind === 'wind behind the flux') {
      const T = r.pick([5, 10, 15, 20, 25]), Sc = a10Gas[T][1], out = r.int(0, 2) === 0, dC = r.step(1, 4.5, 0.1), w = 0.251 * Math.sqrt(660 / Sc), F = Number((w * Math.pow(r.step(5, 14, 0.1), 2) * 0.24 * dC * 1.025).toPrecision(3)), U = Math.sqrt(F / (0.24 * 1.025 * dC * w));
      const m = a10Four(dC * 1.025), kd = a10Four(F / m), kc = a10Four(kd / 0.24);
      a10Same(fx(Math.sqrt(kc / (0.251 * Math.sqrt(660 / Sc))), 1), fx(U, 1));
      return num({ prompt: 'Instruments on ' + r.pick(['a ship', 'a tower in the open sea']) + ' measure that ' + sg(F, 3) + ' mmol of ' + a10Co2 + ' pass ' + (out ? 'from the sea into the air' : 'from the air into the sea') + ' through each square meter in a day. The surface water holds ' + fx(dC, 1) + ' µmol/kg ' + (out ? 'more' : 'less') + ' dissolved ' + a10Co2 + ' than it would in balance with the air. The transfer velocity is ' + a10Law + ' and ' + tex('Sc = ' + a10M(Sc)) + '. Use 1 cm/h = 0.24 m/day and a density of 1025 kg/m³. What steady wind goes with this flux? Answer in m/s to one decimal place.',
        answer: U, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Work backward. The flux and the difference in concentration together give the transfer velocity.', tex('k = F/\\Delta C') + ' comes out in m/day when ' + tex('\\Delta C') + ' is in mmol/m³ (1 µmol/kg is 1.025 mmol/m³). Turn it into cm/h, then solve the formula for ' + tex('U') + '.'],
        why: tex('\\Delta C = ' + fx(dC, 1) + ' \\times 1.025 = ' + sg(m, 4)) + ' mmol/m³, so ' + tex('k = \\dfrac{' + sg(F, 3) + '}{' + sg(m, 4) + '} = ' + sg(kd, 4)) + ' m/day, or ' + tex('\\dfrac{' + sg(kd, 4) + '}{0.24} = ' + sg(kc, 4)) + ' cm/h. Then ' + tex('U = \\sqrt{\\dfrac{' + sg(kc, 4) + '}{0.251 \\times \\sqrt{660/' + a10M(Sc) + '}}} = ' + fx(U, 1)) + ' m/s. Because the wind enters as a square, a flux twice as large would need a wind only 1.4 times as strong.',
        meta: { kind: kind, py: 'earth.solve(lambda u: 0.251 * u * u * math.sqrt(660 / ' + Sc + ') * 0.24 * 1.025 * ' + dC + ' - ' + F + ', 0, 90)' } });
    }
    if (kind === 'catching up') {
      const h = r.step(20, 90, 5), k = r.step(1.8, 6, 0.1), carbon = r.int(0, 2) === 0, more = r.int(0, 1) === 1, x0 = carbon ? r.step(4, 14, 0.5) : r.step(8, 32, 1), x1 = carbon ? r.step(1, 4, 0.5) : r.step(1, 8, 1), B = carbon ? r.int(13, 22) : 1, t = B * h / k * Math.log(x0 / x1), L = roundTo(Math.log(x0 / x1), 4);
      if (x0 < 1.8 * x1 || t < 3 || t > 700) again();
      a10Same(sg(B * h / k * L, 3), sg(t, 3));
      if (!carbon) return num({ prompt: (more ? 'A bloom of plankton has raised the oxygen in the mixed layer of the sea ' + x0 + ' µmol/kg above its balance with the air. Then the bloom ends.' : 'A storm has stirred up deeper water, and the mixed layer of the sea is now ' + x0 + ' µmol/kg short of its balance with the oxygen of the air.') + ' The layer is ' + h + ' m deep and stays well mixed, the transfer velocity is ' + fx(k, 1) + ' m/day, and from now on only the exchange with the air changes the oxygen. How long does it take until ' + (more ? 'the excess' : 'the shortage') + ' is down to ' + x1 + ' µmol/kg? Answer in days to three significant figures.',
          answer: t, sf: 3, unit: 'days', hints: ['The flux goes with the difference that is left, so the difference shrinks fast at first and then more and more slowly.', 'In a layer of the depth ' + tex('h') + ' the difference shrinks as ' + tex('e^{-kt/h}') + '. Solve this for ' + tex('t') + '.'],
          why: tex('t = \\dfrac{h}{k}\\ln\\dfrac{\\Delta C_0}{\\Delta C_1} = \\dfrac{' + h + '}{' + fx(k, 1) + '} \\times \\ln\\dfrac{' + x0 + '}{' + x1 + '} = \\dfrac{' + h + '}{' + fx(k, 1) + '} \\times ' + fx(L, 4) + ' = ' + sg(t, 3)) + ' days. ' + a10Co2 + ' needs many times longer, because most of the carbon in seawater is not dissolved gas but bicarbonate and carbonate.',
          meta: { kind: kind, py: 'earth.solve(lambda t: ' + x0 + ' * math.exp(-' + k + ' * t / ' + h + ') - ' + x1 + ', 0, 90000)' } });
      const ot = a10N(Number((Number(t.toPrecision(3)) / B).toPrecision(2)));
      return num({ prompt: 'Water that has come up from below holds ' + fx(x0, 1) + ' µmol/kg more dissolved ' + a10Co2 + ' than it would in balance with the air. The gas is in balance with bicarbonate and carbonate: for each µmol/kg of extra gas the water holds ' + B + ' µmol/kg of extra inorganic carbon, and all of that has to leave as gas. The mixed layer is ' + h + ' m deep, the transfer velocity is ' + fx(k, 1) + ' m/day, and nothing else changes the carbon. How long does it take until the excess of dissolved gas is down to ' + fx(x1, 1) + ' µmol/kg? Answer in days to three significant figures.',
        answer: t, sf: 3, unit: 'days', hints: ['For every step down in the dissolved gas, ' + B + ' times as much carbon must cross the surface.', 'Without the other carbon the excess would shrink as ' + tex('e^{-kt/h}') + '. Here it shrinks as ' + tex('e^{-kt/(' + B + 'h)}') + '. Solve this for ' + tex('t') + '.'],
        why: tex('t = ' + B + ' \\times \\dfrac{' + h + '}{' + fx(k, 1) + '} \\times \\ln\\dfrac{' + fx(x0, 1) + '}{' + fx(x1, 1) + '} = ' + B + ' \\times \\dfrac{' + h + '}{' + fx(k, 1) + '} \\times ' + fx(L, 4) + ' = ' + sg(t, 3)) + ' days. A gas that does not react with water, such as oxygen, would need only about ' + ot + ' days. That is why currents can carry water far away before it is in balance with the ' + a10Co2 + ' of the air.',
        meta: { kind: kind, py: '-' + B + ' * ' + h + ' / ' + k + ' * math.log(' + x1 + ' / ' + x0 + ')' } });
    }
    if (kind === 'calm and windy') {
      const U = [r.step(3, 5.5, 0.5), r.step(10, 15, 0.5)], n = [r.int(18, 24), 0], dC = r.step(1, 3, 0.1), month = 30;
      n[1] = month - n[0];
      const k = U.map(function (u) { return 0.251 * u * u; }), F = k.map(function (x) { return x * 0.24 * 1.025 * dC; }), sum = F.map(function (x, i) { return x * n[i]; }), V = (n[0] * U[0] + n[1] * U[1]) / month, V1 = roundTo(V, 1), all = roundTo(sum[0], 0) + roundTo(sum[1], 0);
      k.forEach(function (x, i) {
        const f2 = roundTo(roundTo(x, 2) * 0.24 * 1.025 * dC, 2);
        a10Same(fx(f2, 2) + ' ' + fx(f2 * n[i], 0), fx(F[i], 2) + ' ' + fx(sum[i], 0));
        if (Math.abs(sum[i] % 1 - 0.5) < 0.12) again();
      });
      return tb({ prompt: 'All through a month of ' + month + ' days the surface of the sea, at 20 °C, holds ' + fx(dC, 1) + ' µmol/kg less dissolved ' + a10Co2 + ' than it would in balance with the air. Calm and stormy days take turns, with the winds in the table. At 20 °C the Schmidt number is close to 660, so the transfer velocity is ' + tex('k = 0.251\\,U^2') + ' in cm/h, with the wind speed ' + tex('U') + ' in m/s. Use 1 cm/h = 0.24 m/day and a density of 1025 kg/m³. Fill in the transfer velocity and the uptake on each day to two decimal places, and the uptake over all days of the kind to the nearest whole number.',
        header: ['Days', 'Wind (m/s)', tex('k') + ' (cm/h)', 'Uptake each day (mmol/m²)', 'Uptake in all (mmol/m²)'],
        rows: [0, 1].map(function (i) { return [n[i] + (i ? ' stormy days' : ' calm days'), fx(U[i], 1), a10Cell(k[i], 2, 0.01), a10Cell(F[i], 2, 0.01), a10Cell(sum[i], 0)]; }),
        hints: ['The difference in concentration is the same on all days. Only the transfer velocity changes, and it goes with the square of the wind.', 'The uptake of a day is ' + tex('k') + ' in m/day times the difference in mmol/m³. 1 µmol/kg is 1.025 mmol/m³.'],
        why: [0, 1].map(function (i) { return (i ? 'Stormy days: ' : 'Calm days: ') + tex('0.251 \\times ' + fx(U[i], 1) + '^2 = ' + fx(k[i], 2)) + ' cm/h, ' + tex(fx(k[i], 2) + ' \\times 0.24 \\times 1.025 \\times ' + fx(dC, 1) + ' = ' + fx(F[i], 2)) + ' mmol/m² a day and ' + tex(n[i] + ' \\times ' + fx(F[i], 2) + ' = ' + fx(sum[i], 0)) + ' mmol/m² in all. '; }).join('') +
          'The ' + n[1] + ' stormy days bring ' + fx(100 * roundTo(sum[1], 0) / all, 0) + '% of the uptake. A month of steady wind at the mean speed, ' + fx(V1, 1) + ' m/s, would bring only ' + fx(0.251 * V1 * V1 * 0.24 * 1.025 * dC * month, 0) + ' mmol/m² in place of ' + all + '.',
        meta: { kind: kind, py: '[v for u, n in ((' + U[0] + ', ' + n[0] + '), (' + U[1] + ', ' + n[1] + ')) for k in [0.251 * u ** 2] for v in (k, 0.246 * k * ' + dC + ', n * 0.246 * k * ' + dC + ')]' } });
    }
    // [wind in m/s, µatm in the water], one patch with more than the air, drawn until one takes up clearly more than the others. The shortcuts are the strongest wind and the lowest
    // partial pressure: each names the right patch in a quarter of the draws
    const g = function (p) { return p[0] * p[0] * (420 - p[1]); }, rules = [function (p) { return p[0]; }, function (p) { return -p[1]; }], want = r.int(0, 3);
    let P = null;
    for (let n = 0; n < 500 && !P; n++) {
      const c = [0, 1, 2, 3].map(function (i) { return [r.int(3, 17), i ? r.step(270, 410, 2) : r.step(436, 540, 2)]; }).sort(function (a, b) { return g(b) - g(a); });
      const fits = rules.every(function (f, i) { const v = c.map(f), top = Math.max.apply(null, v); return v.indexOf(top) === v.lastIndexOf(top) && (v[0] === top) === (i === want); });
      if (fits && g(c[1]) < 0.75 * g(c[0]) && new Set(c.map(function (p) { return p[1]; })).size === 4) P = c;
    }
    if (!P) again();
    const say = function (p) { return 'Wind of ' + p[0] + ' m/s, ' + p[1] + ' µatm in the water'; };
    return mc(r, { prompt: 'Four patches of the sea have the same temperature. The partial pressure of ' + a10Co2 + ' in the air above them is 420 µatm, and the transfer velocity grows with the square of the wind speed. The choices give the wind and the partial pressure in the surface water. Which patch takes up the most ' + a10Co2 + ' from the air through each square meter?',
      right: say(P[0]), wrong: P.slice(1).map(say),
      hints: ['Two things count: how far the water is from balance, and in which direction, and how fast the wind lets the gas through.', 'The uptake goes with ' + tex('U^2\\,(420 - p)') + ', with ' + tex('p') + ' the partial pressure in the water in µatm.'],
      why: 'The product ' + tex('U^2\\,(420 - p)') + ' is ' + tex(P[0][0] + '^2 \\times ' + (420 - P[0][1]) + ' = ' + a10M(g(P[0]))) + ' for the patch with ' + P[0][1] + ' µatm, and ' + a10N(g(P[1])) + ' and ' + a10N(g(P[2])) + ' for those with ' + P[1][1] + ' and ' + P[2][1] + ' µatm. ' +
        ['Here the strongest wind wins, although another patch lies farther below balance.', 'Here the patch farthest below balance wins, although the wind is stronger elsewhere.', 'The winner has neither the strongest wind nor the lowest partial pressure.', 'The winner has neither the strongest wind nor the lowest partial pressure.'][want] + ' Where the water stands at ' + P[3][1] + ' µatm, more than in the air, the gas goes the other way.',
      meta: { kind: kind } });
  };

  // surface waters by name, temperature, salinity, dissolved inorganic carbon and alkalinity in µmol/kg
  const a10Sfc = [['Warm surface water', [22, 28], [35, 36.5, 0.5], [1950, 2030], [2300, 2390]], ['Cool surface water', [8, 14], [33.5, 35, 0.5], [2030, 2110], [2240, 2310]]];
  // a sample with its full solution by the module; the constants are those of the module for its temperature and salinity, to three figures
  const a10Sample = function (q, r) {
    const s = { T: r.int(q[1][0], q[1][1]), S: r.step.apply(null, q[2]), dic: r.int(q[3][0], q[3][1]), ta: r.int(q[4][0], q[4][1]) }, c = E().carbonate(s.T, s.S, { dic: s.dic, ta: s.ta });
    if (c.pco2 < 270 || c.pco2 > 480) again();
    s.full = c; s.minor = Math.round((c.ta - c.hco3 - 2 * c.co3) / 5) * 5;                                     // held by borate and the other minor bases
    s.hco3 = 2 * s.dic - (s.ta - s.minor); s.co3 = s.ta - s.minor - s.dic;
    return s;
  };
  const a10K = function (T, S) { const c = E().carbonate(T, S, { dic: 2000, ta: 2300 }), h = Math.pow(10, -c.ph), n = function (x) { return Number(x.toPrecision(3)); }; return { K0: n(c.co2 / c.pco2), K1: n(h * c.hco3 / c.co2), K2: n(h * c.co3 / c.hco3) }; };
  const a10Rule = 'Neglect the dissolved ' + a10Co2 + ' itself, so that all of the inorganic carbon is bicarbonate or carbonate. ';
  // waters for the pairs with pH: words, temperature, pH, inorganic carbon
  const a10Probe = [['A bottle of warm surface water', [22, 27], [7.98, 8.14, 0.01], [1950, 2040, 5]], ['A bottle of cool surface water', [8, 14], [8, 8.18, 0.01], [2040, 2120, 5]], ['A bottle of water that has just come up from below along a coast', [10, 13], [7.6, 7.82, 0.01], [2170, 2260, 5]]];
  G['A10-03'] = function (r) {
    const kind = r.pick(['two ions', 'pH from carbon and alkalinity', 'pressure from pH', 'carbon from the buoy', 'what a process does']);
    if (kind === 'two ions') {
      const w = a10Sfc.map(function (q) { return a10Sample(q, r); }), full = w.map(function (s) { return Math.round(s.full.co3); }), err = w.map(function (s, i) { return 100 * (s.co3 - full[i]) / full[i]; });
      if (w.some(function (s) { return s.co3 < 70; }) || err.some(function (x) { return Math.abs(x) < 1; })) again();
      const row = function (t, f) { return [t].concat([0, 1].map(f)); };
      return tb({ prompt: 'The table gives the alkalinity and the dissolved inorganic carbon of two samples, in µmol/kg. Part of the alkalinity is held by borate and other minor bases; the rest is one unit for each bicarbonate ion and two for each carbonate ion. ' + a10Rule + 'Estimate the two ions, in µmol/kg to the nearest whole number. The second to last row gives the carbonate from a full calculation with all constants. Fill in the error of your estimate of the carbonate, in percent of that value to one decimal place, with a minus sign if the estimate is too low.',
        header: ['Quantity'].concat(a10Sfc.map(function (q) { return q[0]; })),
        rows: [row('Alkalinity', function (i) { return a10N(w[i].ta); }), row('Held by borate and other minor bases', function (i) { return String(w[i].minor); }), row('Dissolved inorganic carbon', function (i) { return a10N(w[i].dic); }),
          row('Bicarbonate, estimate', function (i) { return { v: w[i].hco3, dp: 0, tol: 0.5 }; }), row('Carbonate, estimate', function (i) { return { v: w[i].co3, dp: 0, tol: 0.5 }; }), row('Carbonate, full calculation', function (i) { return String(full[i]); }), row('Error of the estimate (%)', function (i) { return a10Cell(err[i], 1); })],
        hints: ['Take away the minor bases first. What is left is the carbonate alkalinity, ' + tex('A = [\\mathrm{HCO_3^-}] + 2[\\mathrm{CO_3^{2-}}]') + ', and the inorganic carbon is ' + tex('C = [\\mathrm{HCO_3^-}] + [\\mathrm{CO_3^{2-}}]') + '.', 'Subtract the second equation from the first: ' + tex('[\\mathrm{CO_3^{2-}}] = A - C') + ' and ' + tex('[\\mathrm{HCO_3^-}] = 2C - A') + '.'],
        why: w.map(function (s, i) { return a10Sfc[i][0] + ': ' + tex('A = ' + a10M(s.ta) + ' - ' + s.minor + ' = ' + a10M(s.ta - s.minor)) + ', so carbonate is ' + tex(a10M(s.ta - s.minor) + ' - ' + a10M(s.dic) + ' = ' + s.co3) + ' and bicarbonate ' + tex('2 \\times ' + a10M(s.dic) + ' - ' + a10M(s.ta - s.minor) + ' = ' + a10M(s.hco3)) + ' µmol/kg. The error is ' + tex('\\dfrac{' + s.co3 + ' - ' + full[i] + '}{' + full[i] + '} = ' + fx(err[i], 1) + '\\%') + '. '; }).join('') + (err.every(function (x) { return x < 0; }) ? 'Both estimates are a little low, because the dissolved gas that they neglect was counted as an ion.' : 'Errors of this size come from the dissolved gas that was neglected and from the rounded share of borate.'),
        meta: { kind: kind, py: '(lambda q: [2 * q[0][1] - (q[0][0] - q[0][2]), 2 * q[1][1] - (q[1][0] - q[1][2]), q[0][0] - q[0][2] - q[0][1], q[1][0] - q[1][2] - q[1][1], 100 * ((q[0][0] - q[0][2] - q[0][1]) / round(earth.carbonate(q[0][3], q[0][4], dic=q[0][1], ta=q[0][0])["co3"]) - 1), 100 * ((q[1][0] - q[1][2] - q[1][1]) / round(earth.carbonate(q[1][3], q[1][4], dic=q[1][1], ta=q[1][0])["co3"]) - 1)])([' + w.map(function (s) { return '(' + [s.ta, s.dic, s.minor, s.T, s.S].join(', ') + ')'; }).join(', ') + '])' } });
    }
    if (kind === 'pH from carbon and alkalinity') {
      const s = a10Sample(r.pick(a10Sfc), r), K2 = a10K(s.T, s.S).K2, h = K2 * s.hco3 / s.co3, h4 = a10Four(K2 * s.hco3 / s.co3), ph = -Math.log10(h);
      if (s.co3 < 70) again();
      a10Same(fx(-Math.log10(h4), 2), fx(ph, 2));
      const gap = roundTo(ph, 2) - roundTo(s.full.ph, 2);
      return num({ prompt: 'A sample from the ' + r.pick(['open ocean', 'surface of the sea']) + ', at ' + s.T + ' °C, has an alkalinity of ' + a10N(s.ta) + ' µmol/kg and ' + a10N(s.dic) + ' µmol/kg of dissolved inorganic carbon. Borate and other minor bases hold ' + s.minor + ' µmol/kg of the alkalinity; the rest is one unit for each bicarbonate ion and two for each carbonate ion. ' + a10Rule + 'Use ' + tex('K_2 = \\dfrac{[\\mathrm{H^+}][\\mathrm{CO_3^{2-}}]}{[\\mathrm{HCO_3^-}]} = ' + tsg(K2, 3)) + ' mol/kg. Estimate the pH. Answer to two decimal places.',
        answer: ph, dp: 2, tol: 0.01, unit: '', hints: ['Find the two ions first. With ' + tex('A') + ' the alkalinity without the minor bases and ' + tex('C') + ' the inorganic carbon, carbonate is ' + tex('A - C') + ' and bicarbonate ' + tex('2C - A') + '.', tex('[\\mathrm{H^+}] = K_2\\,\\dfrac{[\\mathrm{HCO_3^-}]}{[\\mathrm{CO_3^{2-}}]}') + ' and ' + tex('\\mathrm{pH} = -\\log_{10}[\\mathrm{H^+}]') + '.'],
        why: tex('A = ' + a10M(s.ta) + ' - ' + s.minor + ' = ' + a10M(s.ta - s.minor)) + ', so carbonate is ' + tex(a10M(s.ta - s.minor) + ' - ' + a10M(s.dic) + ' = ' + s.co3) + ' and bicarbonate ' + tex('2 \\times ' + a10M(s.dic) + ' - ' + a10M(s.ta - s.minor) + ' = ' + a10M(s.hco3)) + ' µmol/kg. Then ' + tex('[\\mathrm{H^+}] = ' + tsg(K2, 3) + ' \\times \\dfrac{' + a10M(s.hco3) + '}{' + s.co3 + '} = ' + tsg(h4, 4)) + ' mol/kg and the pH is ' + fx(ph, 2) + '. A full calculation with all constants gives ' + fx(s.full.ph, 2) + (Math.abs(gap) < 0.005 ? ', the same to two decimals.' : gap < 0 ? '. The estimate is low because it neglects the dissolved gas and so finds too little carbonate.' : '. The difference comes from the gas that was neglected and the rounded share of borate.'),
        meta: { kind: kind, py: 'math.log10((' + s.ta + ' - ' + s.minor + ' - ' + s.dic + ') / (2 * ' + s.dic + ' - ' + s.ta + ' + ' + s.minor + ')) - math.log10(' + K2 + ')' } });
    }
    if (kind === 'pressure from pH' || kind === 'carbon from the buoy') {
      const q = r.pick(a10Probe), T = r.int(q[1][0], q[1][1]), k = a10K(T, 35), ph = r.step.apply(null, q[2]), dic = r.step.apply(null, q[3]), h = Math.pow(10, -ph), h4 = a10Four(h), a = a10Four(k.K1 / h4), b = a10Four(k.K1 * k.K2 / (h4 * h4)), den = 1 + k.K1 / h + k.K1 * k.K2 / (h * h), d4 = a10Four(1 + a + b);
      const use = 'At this temperature ' + tex('K_1 = \\dfrac{[\\mathrm{H^+}][\\mathrm{HCO_3^-}]}{[\\mathrm{CO_2}]} = ' + tsg(k.K1, 3)) + ' mol/kg and ' + tex('K_2 = \\dfrac{[\\mathrm{H^+}][\\mathrm{CO_3^{2-}}]}{[\\mathrm{HCO_3^-}]} = ' + tsg(k.K2, 3)) + ' mol/kg, and a kilogram of the water holds ' + k.K0 + ' µmol of dissolved ' + a10Co2 + ' for each microatmosphere. ';
      const line = tex('[\\mathrm{H^+}] = 10^{-' + fx(ph, 2) + '} = ' + tsg(h4, 4)) + ' mol/kg. For each unit of dissolved gas there are ' + tex('K_1/[\\mathrm{H^+}] = ' + sg(a, 4)) + ' of bicarbonate and ' + tex('K_1K_2/[\\mathrm{H^+}]^2 = ' + sg(b, 4)) + ' of carbonate, so the carbon in all is ' + tex('1 + ' + sg(a, 4) + ' + ' + sg(b, 4) + ' = ' + sg(d4, 4)) + ' times the gas. ';
      if (kind === 'pressure from pH') {
        const g = a10Four(dic / d4), p = dic / den / k.K0;
        if (p < 230 || p > 1500) again();
        a10Same(sg(g / k.K0, 3), sg(p, 3));
        return num({ prompt: q[0] + ', at ' + T + ' °C, has a pH of ' + fx(ph, 2) + ' and ' + a10N(dic) + ' µmol/kg of dissolved inorganic carbon. ' + use + 'What is the partial pressure of ' + a10Co2 + ' in the water? Answer in µatm to three significant figures.',
          answer: p, sf: 3, unit: 'µatm', hints: ['The pH fixes how the carbon is shared between gas, bicarbonate and carbonate. How many times the dissolved gas is the whole?', tex('C = [\\mathrm{CO_2}]\\left(1 + \\dfrac{K_1}{[\\mathrm{H^+}]} + \\dfrac{K_1K_2}{[\\mathrm{H^+}]^2}\\right)') + '. Find the gas from this, then its pressure.'],
          why: line + 'The gas is ' + tex(a10M(dic) + '/' + sg(d4, 4) + ' = ' + sg(g, 4)) + ' µmol/kg, and its pressure ' + tex(sg(g, 4) + '/' + k.K0 + ' = ' + a10M(Number(p.toPrecision(3)))) + ' µatm. ' + (p > 450 ? 'The air has a little over 420 µatm, so this water gives the gas off.' : p < 390 ? 'The air has a little over 420 µatm, so this water takes the gas up.' : 'That is not far from the pressure in the air, a little over 420 µatm.'),
          meta: { kind: kind, py: '(lambda h: ' + dic + ' * h * h / (h * h + ' + k.K1 + ' * h + ' + k.K1 + ' * ' + k.K2 + ') / ' + k.K0 + ')(10 ** -' + fx(ph, 2) + ')' } });
      }
      const p = Math.round(dic / den / k.K0 / 5) * 5, g = a10Four(k.K0 * p), C = k.K0 * p * den;
      if (p < 250 || p > 1200) again();
      a10Same(sg(g * d4, 3), sg(C, 3));
      const where = [' in warm water', ' in cool water', ' off a coast where deep water comes up'][a10Probe.indexOf(q)];
      return num({ prompt: 'A buoy' + where + ' measures a pH of ' + fx(ph, 2) + ' and a partial pressure of ' + a10Co2 + ' of ' + a10N(p) + ' µatm in the surface water, which is at ' + T + ' °C. ' + use + 'How much dissolved inorganic carbon does the water hold in all? Answer in µmol/kg to three significant figures.',
        answer: C, sf: 3, unit: 'µmol/kg', hints: ['Go from the pressure to the dissolved gas, and from the gas to the two ions.', tex('C = [\\mathrm{CO_2}]\\left(1 + \\dfrac{K_1}{[\\mathrm{H^+}]} + \\dfrac{K_1K_2}{[\\mathrm{H^+}]^2}\\right)') + ', with ' + tex('[\\mathrm{H^+}] = 10^{-\\mathrm{pH}}') + '.'],
        why: 'The dissolved gas is ' + tex(k.K0 + ' \\times ' + a10M(p) + ' = ' + sg(g, 4)) + ' µmol/kg. ' + line + 'That makes ' + tex(sg(g, 4) + ' \\times ' + sg(d4, 4) + ' = ' + a10M(Number(C.toPrecision(3)))) + ' µmol/kg. An error of 0.01 in the pH would change this by about 2%, so this pair of measurements needs a very good pH.',
        meta: { kind: kind, py: '(lambda h: ' + k.K0 + ' * ' + p + ' * (h * h + ' + k.K1 + ' * h + ' + k.K1 + ' * ' + k.K2 + ') / h ** 2)(10 ** -' + fx(ph, 2) + ')' } });
    }
    // [what happens, change of inorganic carbon, change of alkalinity] for one unit of the process
    const x = r.step(10, 60, 5), q = r.pick([['Seawater takes up ' + x + ' µmol/kg of ' + a10Co2 + ' from the air. The alkalinity stays the same.', 1, 0], ['Bacteria turn ' + x + ' µmol/kg of organic carbon back into ' + a10Co2 + '. Leave out the small change that this makes in the alkalinity.', 1, 0],
      ['Plankton take ' + x + ' µmol/kg of ' + a10Co2 + ' out of the water to build their tissue. Leave out the small change that this makes in the alkalinity.', -1, 0], [x + ' µmol/kg of calcium carbonate dissolve in seawater. Each unit adds one unit of inorganic carbon and two units of alkalinity.', 1, 2],
      ['Corals take ' + x + ' µmol/kg of calcium carbonate out of the water to build a reef. Each unit takes one unit of inorganic carbon and two units of alkalinity with it.', -1, -2]]);
    const part = function (name, d) { return name + (d > 0 ? ' rises by ' + d + ' µmol/kg' : d < 0 ? ' falls by ' + -d + ' µmol/kg' : ' stays the same'); }, say = function (b, c) { return part('Bicarbonate', b * x) + ', ' + part('carbonate', c * x); };
    const dc = q[1], da = q[2], B = 2 * dc - da, C = da - dc;
    // the mistakes: all the carbon taken for bicarbonate, all of it for carbonate, the signs turned round, the rule for the other kind of process
    const wrong = da === 0 ? [say(dc, 0), say(0, dc), say(-B, -C)] : [say(dc, 0), say(-B, -C), say(2 * dc, -dc)];
    return mc(r, { prompt: q[0] + ' Count the alkalinity as one unit for each bicarbonate ion and two for each carbonate ion, and neglect the dissolved ' + a10Co2 + ' that is left in the end. What happens to the two ions?',
      right: say(B, C), wrong: wrong,
      hints: ['By how much do the inorganic carbon and the alkalinity change? The two ions must fit both changes.', 'Carbonate changes by ' + tex('\\Delta A - \\Delta C') + ' and bicarbonate by ' + tex('2\\Delta C - \\Delta A') + ', with ' + tex('A') + ' the alkalinity and ' + tex('C') + ' the inorganic carbon.'],
      why: 'Here ' + tex('\\Delta C = ' + dc * x) + ' and ' + tex('\\Delta A = ' + da * x) + ' µmol/kg. So carbonate changes by ' + tex(da * x + ' - ' + (dc < 0 ? '(' + dc * x + ')' : dc * x) + ' = ' + C * x) + ' and bicarbonate by ' + tex('2 \\times ' + (dc < 0 ? '(' + dc * x + ')' : dc * x) + ' - ' + (da < 0 ? '(' + da * x + ')' : da * x) + ' = ' + B * x) + ' µmol/kg. ' + (da === 0 ? (dc > 0 ? 'The added gas uses up carbonate and makes two bicarbonate ions of it: ' + tex('\\mathrm{CO_2 + CO_3^{2-} + H_2O \\rightarrow 2\\,HCO_3^-}') + '.' : 'Bicarbonate makes up for the gas that is taken out: ' + tex('\\mathrm{2\\,HCO_3^- \\rightarrow CO_2 + CO_3^{2-} + H_2O}') + '.') : 'The mineral is made of the carbonate ion, and only the carbonate ion changes to this approximation.'),
      meta: { kind: kind } });
  };

  // yearly means of carbon dioxide at Mauna Loa in ppm from 1959 to 2025 (NOAA Global Monitoring Laboratory; Scripps Institution of Oceanography to 1974): the record `co2` of the page
  const a10Air = [315.98, 316.91, 317.64, 318.45, 318.99, 319.62, 320.04, 321.37, 322.18, 323.05, 324.62, 325.68, 326.32, 327.46, 329.68, 330.19, 331.13, 332.03, 333.84, 335.41, 336.83, 338.76, 340.12, 341.48, 343.15, 344.87, 346.35, 347.61, 349.31, 351.69, 353.2, 354.45, 355.7,
    356.54, 357.21, 358.96, 360.97, 362.74, 363.88, 366.84, 368.54, 369.71, 371.32, 373.45, 375.98, 377.7, 379.98, 382.09, 384.02, 385.83, 387.64, 390.1, 391.85, 394.06, 396.74, 398.81, 401.01, 404.41, 406.76, 408.72, 411.65, 414.21, 416.41, 418.53, 421.08, 424.61, 427.35];
  const a10Gt = tex('1\\ \\mathrm{Gt\\,C} = 3.664\\ \\mathrm{Gt\\,CO_2}'), a10Ppm = '2.12 Gt C for each ppm of ' + a10Co2 + ' in the air';
  G['A10-11'] = function (r) {
    const kind = r.pick(['gain of the air', 'what is left for the land', 'uptake of the sea', 'emissions and rise', 'most carbon']);
    if (kind === 'gain of the air') {
      const n = r.int(8, 40), y0 = r.int(1959, 2025 - n), y1 = y0 + n, a = a10Air[y0 - 1959], b = a10Air[y1 - 1959], d = roundTo(b - a, 2), g = a10Four(d * 2.12), text = 'At Mauna Loa the yearly mean of ' + a10Co2 + ' in the air was ' + fx(a, 2) + ' ppm in ' + y0 + ' and ' + fx(b, 2) + ' ppm in ' + y1 + ' (NOAA Global Monitoring Laboratory). Let this station stand for the whole atmosphere. ';
      const hints = ['The rise in ppm is a rise in the amount of carbon. How many Gt C are in it?', 'Multiply the rise by 2.12' + '.'];
      if (r.int(0, 1)) {
        const z = d * 2.12 * 3.664;
        a10Same(sg(g * 3.664, 3), sg(z, 3));
        return num({ prompt: text + 'Use ' + a10Ppm + ' and ' + a10Gt + '. How much ' + a10Co2 + ' did the air gain in those ' + n + ' years? Answer in Gt of ' + a10Co2 + ' to three significant figures.',
          answer: z, sf: 3, unit: 'Gt', hints: [hints[0], 'Multiply the rise by 2.12 for the carbon, then by 3.664 for the ' + a10Co2 + '.'],
          why: tex(fx(b, 2) + ' - ' + fx(a, 2) + ' = ' + fx(d, 2)) + ' ppm, which is ' + tex(fx(d, 2) + ' \\times 2.12 = ' + sg(g, 4)) + ' Gt C, or ' + tex(sg(g, 4) + ' \\times 3.664 = ' + sg(z, 3)) + ' Gt of ' + a10Co2 + '. People gave off a little more than twice as much in that time. The sea and the land took up the rest.',
          meta: { kind: kind, py: '(lambda m: (m[' + y1 + '] - m[' + y0 + ']) * 2.12 * 3.664)(dict(zip(*earth.data("co2"))))' } });
      }
      const z = d * 2.12 / n;
      a10Same(sg(g / n, 3), sg(z, 3));
      return num({ prompt: text + 'Use ' + a10Ppm + '. How much carbon did the air gain in a year, on average over those ' + n + ' years? Answer in Gt C to three significant figures.',
        answer: z, sf: 3, unit: 'Gt C', hints: [hints[0], 'Multiply the rise by 2.12 and divide by the number of years.'],
        why: tex(fx(b, 2) + ' - ' + fx(a, 2) + ' = ' + fx(d, 2)) + ' ppm, which is ' + tex(fx(d, 2) + ' \\times 2.12 = ' + sg(g, 4)) + ' Gt C, or ' + tex(sg(g, 4) + '/' + n + ' = ' + sg(z, 3)) + ' Gt C a year. ' + (z < 5 ? 'In 2016 to 2025 the air gained 5.4 Gt C a year (Global Carbon Budget 2026).' : 'In the 1960s the air gained less than 2 Gt C a year.'),
        meta: { kind: kind, py: '(lambda m: (m[' + y1 + '] - m[' + y0 + ']) / (' + y1 + ' - ' + y0 + ') * 2.12)(dict(zip(*earth.data("co2"))))' } });
    }
    if (kind === 'what is left for the land') {
      const f = r.step(34, 41, 0.1), ef = r.step(1.6, 2.2, 0.1), l = r.step(0.8, 1.8, 0.1), el = r.step(0.5, 0.8, 0.1), g = r.step(1.7, 3.4, 0.1), eg = r.pick([0.1, 0.1, 0.2]), s = r.step(2.4, 3.3, 0.1), es = r.step(0.3, 0.5, 0.1);
      const F = f / 3.664, eF = ef / 3.664, A = 2.12 * g, eA = 2.12 * eg, land = F + l - A - s, e = Math.sqrt(eF * eF + el * el + eA * eA + es * es), q = [F, eF, A, eA].map(function (x) { return roundTo(x, 2); });
      if (land < 1 || land > 5) again();
      a10Same(fx(q[0] + l - q[2] - s, 2) + ' ' + fx(Math.sqrt(q[1] * q[1] + el * el + q[3] * q[3] + es * es), 2), fx(land, 2) + ' ' + fx(e, 2));
      return tb({ prompt: 'Here is one year of a global carbon budget, with figures made up for this problem. Each flow has an uncertainty of one standard deviation. Whatever is emitted ends up in the air, in the sea or on land. The uptake by all the land cannot be measured directly; here it is what is left over. Use ' + a10Gt + ' and ' + a10Ppm + '. The uncertainties are independent, so the uncertainty of a sum or a difference is the square root of the sum of their squares. Fill in the blanks in Gt C to two decimal places.',
        header: ['Flow', 'Reported as', 'Gt C', '± Gt C'],
        rows: [['Emitted by fossil fuels and cement', fx(f, 1) + ' ± ' + fx(ef, 1) + ' Gt ' + a10Co2, a10Cell(F, 2), a10Cell(eF, 2)], ['Emitted by changes of land use', fx(l, 1) + ' ± ' + fx(el, 1) + ' Gt C', fx(l, 1), fx(el, 1)], ['Growth in the air', fx(g, 1) + ' ± ' + fx(eg, 1) + ' ppm', a10Cell(A, 2), a10Cell(eA, 2)],
          ['Uptake by the sea', fx(s, 1) + ' ± ' + fx(es, 1) + ' Gt C', fx(s, 1), fx(es, 1)], ['Uptake by the land', 'what is left', a10Cell(land, 2, 0.01), a10Cell(e, 2, 0.01)]],
        hints: ['A value and its uncertainty change unit by the same factor.', 'Uptake by the land = both emissions − growth in the air − uptake by the sea. For its uncertainty take all four squares, add them and take the root.'],
        why: 'Fossil fuels: ' + tex(fx(f, 1) + '/3.664 = ' + fx(F, 2)) + ' and ' + tex(fx(ef, 1) + '/3.664 = ' + fx(eF, 2)) + ' Gt C. Growth: ' + tex(fx(g, 1) + ' \\times 2.12 = ' + fx(A, 2)) + ' and ' + tex(fx(eg, 1) + ' \\times 2.12 = ' + fx(eA, 2)) + ' Gt C. The land took up ' + tex(fx(F, 2) + ' + ' + fx(l, 1) + ' - ' + fx(A, 2) + ' - ' + fx(s, 1) + ' = ' + fx(land, 2)) + ' Gt C, with an uncertainty of ' + tex('\\sqrt{' + [fx(eF, 2), fx(el, 1), fx(eA, 2), fx(es, 1)].map(function (x) { return x + '^2'; }).join(' + ') + '} = ' + fx(e, 2)) + ' Gt C. What is left over takes on the errors of everything else, so its uncertainty is larger than any other in the budget.',
        meta: { kind: kind, py: '[' + f + ' / 3.664, ' + ef + ' / 3.664, 2.12 * ' + g + ', 2.12 * ' + eg + ', (' + f + ' + 3.664 * (' + l + ' - ' + s + ') - 7.76768 * ' + g + ') / 3.664, math.hypot(' + ef + ' / 3.664, ' + el + ', 2.12 * ' + eg + ', ' + es + ')]' } });
    }
    if (kind === 'uptake of the sea') {
      const s = r.step(2.2, 3.6, 0.1), mol = a10Four(s * 1e15 / 12.01), m = a10Four(mol / 3.61e14), use = 'In an invented year the sea takes up ' + fx(s, 1) + ' Gt C from the air. Its surface is ' + tex('3.61\\times10^{14}\\ \\mathrm{m^2}') + ', one mole of carbon has a mass of 12.01 g, and 1 Gt is ' + tex('10^{15}') + ' g. ', first = 'The uptake is ' + tex('\\dfrac{' + fx(s, 1) + '\\times10^{15}}{12.01} = ' + tsg(mol, 4)) + ' mol, or ' + tex('\\dfrac{' + tsg(mol, 4) + '}{3.61\\times10^{14}} = ' + sg(m, 4)) + ' mol for each square meter in the year. ';
      if (r.int(0, 1)) {
        const z = s * 1e18 / 12.01 / 3.61e14 / 365;
        a10Same(sg(m * 1000 / 365, 3), sg(z, 3));
        return num({ prompt: use + 'A year has 365 days. How much is that on average through each square meter in a day? Answer in mmol to three significant figures.',
          answer: z, sf: 3, unit: 'mmol', hints: ['Turn the mass into moles first, then spread it over the area and over the days.', 'Divide the grams by 12.01, then by the area, then by 365. One mole is 1,000 mmol.'],
          why: first + 'A day brings ' + tex('\\dfrac{' + sg(m, 4) + ' \\times 1{,}000}{365} = ' + sg(z, 3)) + ' mmol. Single places take up or give off many times as much. This is the small balance that is left over the whole sea and the whole year.',
          meta: { kind: kind, py: s + ' * 1e15 / (12.01 * 3.61e14 * 365) * 1000' } });
      }
      const h = r.step(40, 150, 10), z = s * 1e21 / 12.01 / 3.61e14 / (h * 1025);
      a10Same(sg(m * 1e6 / (h * 1025), 3), sg(z, 3));
      return num({ prompt: use + 'A cubic meter of seawater has a mass of 1025 kg. If all of this carbon stayed in the upper ' + h + ' m, by how much would the dissolved inorganic carbon there rise in the year? Answer in µmol/kg to three significant figures.',
        answer: z, sf: 3, unit: 'µmol/kg', hints: ['Find how many moles go through each square meter, then the kilograms of water that lie under it.', 'Under each square meter are ' + tex('h \\times 1025') + ' kg of water. One mole is ' + tex('10^6') + ' µmol.'],
        why: first + 'It would be spread through ' + tex(h + ' \\times 1025 = ' + a10M(h * 1025)) + ' kg of water, so the rise would be ' + tex('\\dfrac{' + sg(m, 4) + '\\times10^6}{' + a10M(h * 1025) + '} = ' + sg(z, 3)) + ' µmol/kg. In the real sea the rise at the surface is only about 1 µmol/kg a year, because currents and mixing carry the carbon to greater depths.',
        meta: { kind: kind, py: s + ' * 1e21 / (12.01 * 3.61e14 * ' + h + ' * 1025)' } });
    }
    if (kind === 'emissions and rise') {
      if (r.int(0, 1)) {
        const S = r.step(4.6, 6.6, 0.1), d = r.pick([0, 0.5, 0.8, 1, 1.2, 1.5, 1.8, 2]), c = roundTo(S + 2.12 * d, 4), z = c * 3.664;
        return num({ prompt: 'Suppose that land and sea together take up ' + fx(S, 1) + ' Gt C in a year. Use ' + a10Ppm + ' and ' + a10Gt + '. How much ' + a10Co2 + ' could people emit in that year' + (d ? ' if the ' + a10Co2 + ' in the air were to rise by no more than ' + fx(d, 1) + ' ppm?' : ' without any rise of the ' + a10Co2 + ' in the air?') + ' Answer in Gt of ' + a10Co2 + ' to three significant figures.',
          answer: z, sf: 3, unit: 'Gt', hints: ['Whatever is emitted ends up on land, in the sea or in the air.', (d ? 'Add the carbon that the air may gain to what land and sea take up. ' : 'With no rise the air gains nothing. ') + 'Then change Gt C into Gt of ' + a10Co2 + '.'],
          why: (d ? 'The air may gain ' + tex(fx(d, 1) + ' \\times 2.12 = ' + String(roundTo(2.12 * d, 4))) + ' Gt C, so ' + tex(fx(S, 1) + ' + ' + String(roundTo(2.12 * d, 4)) + ' = ' + String(c)) + ' Gt C could be emitted, or ' + tex(String(c) + ' \\times 3.664 = ' + sg(z, 3)) : 'Only as much as land and sea take up: ' + tex(fx(S, 1) + ' \\times 3.664 = ' + sg(z, 3))) + ' Gt of ' + a10Co2 + '. People emitted 42.8 Gt in 2025, all sources together (Global Carbon Budget 2026). In later years the sinks would weaken, because the rise of the gas in the air is what drives them.',
          meta: { kind: kind, py: '3.664 * ' + S + ' + 7.76768 * ' + d } });
      }
      const s = r.int(40, 56), E0 = 42.8, z = E0 / 3.664 * s / 100 / 2.12, c = a10Four(E0 / 3.664), a = a10Four(c * s / 100);
      a10Same(fx(a / 2.12, 2), fx(z, 2));
      return num({ prompt: 'In 2025 all human sources together emitted 42.8 Gt of ' + a10Co2 + ' (Global Carbon Budget 2026). Suppose that ' + s + '% of such a year\'s emissions stays in the air. Use ' + a10Gt + ' and ' + a10Ppm + '. By how much does the ' + a10Co2 + ' in the air rise in the year? Answer in ppm to two decimal places.',
        answer: z, dp: 2, tol: 0.01, unit: 'ppm', hints: ['Change the emissions into Gt C first. Only a part of that stays in the air.', 'Divide by 3.664, take the share that stays, and divide by 2.12.'],
        why: tex('42.8/3.664 = ' + sg(c, 4)) + ' Gt C, of which ' + tex(sg(c, 4) + ' \\times ' + fx(s / 100, 2) + ' = ' + sg(a, 4)) + ' Gt C stay in the air. That is ' + tex(sg(a, 4) + '/2.12 = ' + fx(z, 2)) + ' ppm. From 2016 to 2025 the share was about 48% on average. It changes from year to year, mostly with rain and warmth on land.',
        meta: { kind: kind, py: '42.8 * ' + s + ' / 100 / 7.76768' } });
    }
    // four amounts in four units; each is turned into Gt C from its printed figure
    const U = [
      { put: function (x) { return roundTo(x / 2.12, 1); }, gt: function (v) { return v * 2.12; }, say: function (v) { return 'The air: its ' + a10Co2 + ' rises by ' + fx(v, 1) + ' ppm'; }, sum: function (v) { return fx(v, 1) + ' \\times 2.12'; } },
      { put: function (x) { return roundTo(x * 3.664, 1); }, gt: function (v) { return v / 3.664; }, say: function (v) { return 'Power stations: they give off ' + fx(v, 1) + ' Gt of ' + a10Co2; }, sum: function (v) { return fx(v, 1) + '/3.664'; } },
      { put: function (x) { return roundTo(x, 1); }, gt: function (v) { return v; }, say: function (v) { return 'Forests: they take up ' + fx(v, 1) + ' Gt of carbon'; }, sum: null },
      { put: function (x) { return roundTo(x * 10 / 12.01, 1); }, gt: function (v) { return v * 12.01 / 10; }, say: function (v) { return 'The sea: it takes up ' + tex(fx(v, 1) + '\\times10^{14}') + ' mol of ' + a10Co2; }, sum: function (v) { return fx(v, 1) + '\\times10^{14} \\times 12.01\\times10^{-15}'; } }];
    const top = r.int(0, 3), base = r.step(2.4, 4.6, 0.1), Q = U.map(function (u, i) { const v = u.put(i === top ? base : base * r.step(0.55, 0.86, 0.01)); return { u: u, v: v, x: u.gt(v) }; });
    if (Q.some(function (q, i) { return i !== top && q.x > 0.88 * Q[top].x; }) || !spread(Q.map(function (q) { return q.x; }), 0.03)) again();
    return mc(r, { prompt: 'Four reports tell how much carbon moved in one year, each in its own unit. Use ' + a10Ppm + ', ' + a10Gt + ', 12.01 g for a mole of carbon and ' + tex('1\\ \\mathrm{Gt} = 10^{15}\\ \\mathrm{g}') + '. Which of these is the most carbon?',
      right: Q[top].u.say(Q[top].v), wrong: Q.filter(function (_, i) { return i !== top; }).map(function (q) { return q.u.say(q.v); }),
      hints: ['The four numbers cannot be compared as they stand. Choose one unit for all of them.', 'Turn each into Gt C. A mole of ' + a10Co2 + ' holds one mole of carbon.'],
      why: 'In Gt C the gain of the air is ' + tex(Q[0].u.sum(Q[0].v) + ' = ' + fx(Q[0].x, 2)) + ', the power stations give off ' + tex(Q[1].u.sum(Q[1].v) + ' = ' + fx(Q[1].x, 2)) + ', the forests take up ' + fx(Q[2].x, 1) + ' and the sea ' + tex(Q[3].u.sum(Q[3].v) + ' = ' + fx(Q[3].x, 2)) + '. The largest is ' + ['the gain of the air', 'what the power stations give off', 'the uptake by the forests', 'the uptake by the sea'][top] + '. Reports mix Gt of carbon and Gt of ' + a10Co2 + ' so often that it pays to check the unit first.',
      meta: { kind: kind } });
  };
