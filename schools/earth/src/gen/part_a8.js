  // ---------------------------------------------------------------------------------------------------------------------
  // A8, atmospheric chemistry: measures of composition, one-box models and lifetimes, the smoke of an ordinary stack
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a8Gas = tex('R = 8.314\\ \\mathrm{J\\,mol^{-1}K^{-1}}'), a8Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K', a8Avo = tex('N_\\mathrm{A} = 6.022\\times10^{23}\\ \\mathrm{mol^{-1}}');
  const a8Base = a8Gas + ' and ' + a8Zero + '. One hectopascal is 100 Pa';
  // a temperature in text with a true minus sign; thousands marked in text and in math; moles of air in a cubic meter
  const a8C = function (t, d) { return fx(t, d == null ? 0 : d).replace('-', '−') + ' °C'; };
  const a8N = function (x) { return x.toLocaleString('en-US'); };
  const a8M = function (x) { return a8N(x).replace(/,/g, '{,}'); };
  const a8Mol = function (p, t) { return 100 * p / (8.314 * (t + 273.15)); };
  const a8MolTex = function (p, t) { return tex('\\dfrac{' + a8M(100 * p) + '}{8.314 \\times ' + fx(t + 273.15, 2) + '} = ' + fx(a8Mol(p, t), 2)) + ' mol'; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a8Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // gases of the lower air: [name, molar mass in g/mol, where it is measured, mixing ratio in ppb, temperature in °C]
  const a8Gases = [
    ['ozone', 48.0, 'downwind of a large city on a hot afternoon', [45, 115, 1], [25, 36, 1]],
    ['nitrogen dioxide', 46.0, 'beside a busy road', [14, 88, 1], [-3, 24, 1]],
    ['sulfur dioxide', 64.1, 'downwind of a smelter', [8, 75, 1], [4, 27, 1]],
    ['carbon monoxide', 28.0, 'in a narrow street at rush hour', [250, 950, 10], [1, 22, 1]],
    ['ammonia', 17.0, 'beside a cattle farm', [12, 60, 1], [10, 28, 1]]
  ];
  G['A8-01'] = function (r) {
    const kind = r.pick(['mass from mixing ratio', 'mixing ratio from mass', 'number density', 'two stations', 'rising air']);
    const g = r.pick(a8Gases), x = r.step.apply(null, g[3]), t = r.step.apply(null, g[4]), p = r.int(960, 1026), mass = 'The molar mass of ' + g[0] + ' is ' + fx(g[1], 1) + ' g/mol. ';
    if (kind === 'mass from mixing ratio') {
      const n = a8Mol(p, t), c = n * x * 1e-9 * g[1] * 1e6;
      return num({ prompt: 'The air ' + g[2] + ' holds ' + x + ' ppb of ' + g[0] + ' by volume, which means ' + x + ' molecules in every billion. The air is at ' + a8C(t) + ' and ' + p + ' hPa. ' + mass + 'Use ' + a8Base + '. What is the mass concentration of the gas? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['Start with one cubic meter of air. How many moles of all its gases does it hold?', 'The gas law gives ' + tex('n/V = p/(RT)') + '. Take the share of the gas, then multiply by its molar mass. One gram is ' + tex('10^6') + ' μg.'],
        why: 'A cubic meter of this air holds ' + a8MolTex(p, t) + '. So it holds ' + tex(fx(n, 2) + ' \\times ' + x + '\\times10^{-9} \\times ' + fx(g[1], 1) + ' = ' + tsg(c * 1e-6, 4)) + ' g of the gas, or ' + sg(c, 3) + ' μg/m³. ' + (g[1] > 40 ? 'In colder or denser air the same mixing ratio would mean more micrograms.' : 'A heavier gas at the same mixing ratio would weigh more in proportion to its molar mass.'),
        meta: { kind: kind, py: '1e3 * ' + x + ' * ' + g[1] + ' / (8.314 * (' + t + ' + 273.15) / (' + p + ' * 100)) / 1e6' } });
    }
    if (kind === 'mixing ratio from mass') {
      const n = a8Mol(p, t), c = Number((n * x * g[1] / 1000).toPrecision(3)), y = c * 1000 / (n * g[1]);
      return num({ prompt: 'A monitor ' + g[2] + ' reports ' + a8Sg3(c) + ' μg/m³ of ' + g[0] + '. The air is at ' + a8C(t) + ' and ' + p + ' hPa. ' + mass + 'Use ' + a8Base + '. What is the mixing ratio of the gas by volume? Answer in ppb to three significant figures.',
        answer: y, sf: 3, unit: 'ppb', hints: ['A mixing ratio compares numbers of molecules, so turn the mass into moles first.', 'Divide the moles of the gas in a cubic meter by the moles of air in it, ' + tex('p/(RT)') + '. One part in a billion is ' + tex('10^{-9}') + '.'],
        why: 'The gas amounts to ' + tex('\\dfrac{' + tsg(c * 1e-6, 3) + '}{' + fx(g[1], 1) + '} = ' + tsg(c * 1e-6 / g[1], 4)) + ' mol in a cubic meter, and the air to ' + a8MolTex(p, t) + '. The ratio is ' + tex(tsg(y * 1e-9, 3)) + ', or ' + sg(y, 3) + ' ppb. The mass alone cannot be compared with a value from another height; the mixing ratio can.',
        meta: { kind: kind, py: 'earth.solve(lambda y: y * 1e-9 * ' + p + ' * 100 * ' + g[1] + ' * 1e6 / (8.314 * (' + t + ' + 273.15)) - ' + c + ', 0, 1e5)' } });
    }
    if (kind === 'number density') {
      if (r.int(0, 2) === 0) {
        // the other way round, for a radical that is counted in molecules
        const s = r.pick([['hydroxyl radicals', 'at noon over a tropical sea', [2, 9.5, 0.1], 1e6, [24, 30, 1]], ['hydroxyl radicals', 'at midday in a forest clearing', [1, 6, 0.1], 1e6, [16, 27, 1]], ['nitrate radicals', 'at night on a hillside above a city', [1.5, 9.5, 0.1], 1e8, [6, 20, 1]]]), N = r.step.apply(null, s[2]), T = r.step.apply(null, s[4]), P = /sea/.test(s[1]) ? r.int(1006, 1016) : p, air = a8Mol(P, T) * 6.022e23 / 1e6, y = N * s[3] / air * 1e12;
        return num({ prompt: 'An instrument counts ' + tex(fx(N, 1) + '\\times10^{' + Math.round(Math.log10(s[3])) + '}') + ' ' + s[0] + ' in each cubic centimeter of air ' + s[1] + '. The air is at ' + a8C(T) + ' and ' + P + ' hPa. Use ' + a8Avo + ', ' + a8Base + '. What is their mixing ratio in ppt, that is, in parts per trillion (' + tex('10^{-12}') + ')? Answer to three significant figures.',
          answer: y, sf: 3, unit: 'ppt', hints: ['Find how many molecules of all kinds a cubic centimeter of this air holds.', 'That is ' + tex('pN_\\mathrm{A}/(RT)') + ' for a cubic meter, which is a million cubic centimeters.'],
          why: 'A cubic meter of the air holds ' + a8MolTex(P, T) + ', so a cubic centimeter holds ' + tex(fx(a8Mol(P, T), 2) + ' \\times 6.022\\times10^{23} \\times 10^{-6} = ' + tsg(air, 4)) + ' molecules. The share is ' + tex('\\dfrac{' + fx(N, 1) + '\\times10^{' + Math.round(Math.log10(s[3])) + '}}{' + tsg(air, 4) + '} = ' + tsg(y * 1e-12, 3)) + ', or ' + sg(y, 3) + ' ppt. ' +
            (y < 1 ? 'Such traces suffice because each radical reacts within about a second and new ones keep forming.' : 'By day sunlight breaks these radicals up within seconds, so they gather only in the dark.'),
          meta: { kind: kind, py: '1e12 * ' + N + ' * ' + s[3] + ' * 1e6 * 8.314 * (' + T + ' + 273.15) / (6.022e23 * ' + P + ' * 100)' } });
      }
      const air = a8Mol(p, t) * 6.022e23 / 1e6, N = x * 1e-9 * air;
      return num({ prompt: 'The air ' + g[2] + ' holds ' + x + ' ppb of ' + g[0] + ' by volume, which means ' + x + ' molecules in every billion. The air is at ' + a8C(t) + ' and ' + p + ' hPa. Use ' + a8Avo + ', ' + a8Base + '. What is the number density of the gas? Answer in molecules per cubic centimeter to three significant figures. Type a power of ten as 1.23e12.',
        answer: N, sf: 3, unit: 'molecules/cm³', hints: ['The molar mass is not needed, because only numbers of molecules are compared.', 'A cubic meter of air holds ' + tex('pN_\\mathrm{A}/(RT)') + ' molecules. It is a million cubic centimeters.'],
        why: 'A cubic meter of the air holds ' + a8MolTex(p, t) + ', so a cubic centimeter holds ' + tex(fx(a8Mol(p, t), 2) + ' \\times 6.022\\times10^{23} \\times 10^{-6} = ' + tsg(air, 4)) + ' molecules, and ' + tex(tsg(air, 4) + ' \\times ' + x + '\\times10^{-9} = ' + tsg(N, 3)) + ' of them are ' + g[0] + '. Rates of reaction are worked out with number densities like this one.',
        meta: { kind: kind, py: '6.022e23 * ' + x + 'e-9 * ' + p + ' * 100 / (8.314 * (' + t + ' + 273.15) * 1e6)' } });
    }
    if (kind === 'two stations') {
      const h = r.pick([['Harbor', 'Mountain hut', [1005, 1024], [16, 29], [690, 745], [-3, 9]], ['Valley floor', 'Summit', [945, 975], [12, 26], [715, 770], [-2, 10]], ['City at sea level', 'City on a high plateau', [1006, 1022], [14, 28], [745, 790], [6, 17]]]), gas = r.pick(/City/.test(h[0]) ? [a8Gases[0], a8Gases[1], a8Gases[3]] : [a8Gases[0], a8Gases[3]]), q = gas[0] === 'carbon monoxide' ? r.step(80, 260, 5) : r.int(24, 70);
      const A = [[h[0], r.int(h[2][0], h[2][1]), r.int(h[3][0], h[3][1])], [h[1], r.int(h[4][0], h[4][1]), r.int(h[5][0], h[5][1])]].map(function (s) { const n = a8Mol(s[1], s[2]); return { name: s[0], p: s[1], t: s[2], n: n, c: n * q * gas[1] / 1000 }; });
      return tb({ prompt: 'Two stations measure the same mixing ratio of ' + gas[0] + ', ' + q + ' ppb by volume. The molar mass of ' + gas[0] + ' is ' + fx(gas[1], 1) + ' g/mol. Use ' + a8Base + '. Fill in how many moles of air a cubic meter holds at each station, to two decimal places, and the mass concentration of ' + gas[0] + ' in μg/m³, to one decimal place.',
        header: ['Station', 'Pressure (hPa)', 'Temperature (°C)', 'Air (mol/m³)', gas[0].charAt(0).toUpperCase() + gas[0].slice(1) + ' (μg/m³)'],
        rows: A.map(function (a) { return [a.name, String(a.p), String(a.t).replace('-', '−'), a8Cell(a.n, 2), a8Cell(a.c, 1, roundTo(a.n, 2) * q * gas[1] / 1000)]; }),
        hints: ['Find the air first: ' + tex('n/V = p/(RT)') + ', with pascals and kelvins.', 'The gas is ' + q + ' billionths of those moles. Times its molar mass, that is its mass in grams.'],
        why: A.map(function (a) { return a.name + ': ' + a8MolTex(a.p, a.t) + ', and ' + tex(fx(a.n, 2) + ' \\times ' + q + '\\times10^{-9} \\times ' + fx(gas[1], 1) + ' = ' + tsg(a.c * 1e-6, 4)) + ' g, or ' + fx(a.c, 1) + ' μg. '; }).join('') + 'The mixing ratios agree, yet the higher station finds ' + fx(100 * (1 - A[1].c / A[0].c), 0) + '% less gas in each cubic meter, because its air is thinner.',
        meta: { kind: kind, py: '[v for p, t in [(' + A[0].p + ', ' + A[0].t + '), (' + A[1].p + ', ' + A[1].t + ')] for v in (p / (0.08314 * (t + 273.15)), ' + q + ' * ' + gas[1] + ' * p / (83.14 * (t + 273.15)))]' } });
    }
    // air that rises without mixing: its mixing ratio stays, its mass concentration falls; the wrong ones let the wrong quantity fall, both, or neither
    const t1 = r.int(16, 32), up = r.pick([[850, 9], [800, 13], [700, 20], [600, 29]]), t2 = t1 - up[1] - r.int(-1, 2), p1 = r.pick([990, 1000, 1010]), k = roundTo(up[0] * (t1 + 273.15) / (p1 * (t2 + 273.15)), 3), gas = r.pick([a8Gases[0], a8Gases[3]]), q = gas[0] === 'ozone' ? r.int(48, 95) : r.step(180, 600, 10), c1 = roundTo(a8Mol(p1, t1) * q * gas[1] / 1000, 0), c2 = c1 * k;   // as printed
    const say = function (a, b) { return 'About ' + fx(a, 0) + ' ppb and ' + fx(b, 0) + ' μg/m³'; };
    return mc(r, { prompt: 'Near the ground the air is at ' + a8C(t1) + ' and ' + p1 + ' hPa. It holds ' + q + ' ppb of ' + gas[0] + ' by volume, which is ' + fx(c1, 0) + ' μg/m³ there. A thunderstorm lifts it to ' + up[0] + ' hPa, where it is at ' + a8C(t2) + '. On the way it neither mixes with other air nor loses any ' + gas[0] + '. Use ' + a8Zero + '. What does it hold up there?',
      right: say(q, c2), wrong: [say(q * k, c2), say(q, c1), say(q * k, c1)],
      hints: ['A mixing ratio compares molecules with molecules, and a mass concentration compares mass with volume. Which of them notices that the air expands?', 'The number of molecules in a cubic meter goes as ' + tex('p/T') + ', with the temperature in kelvins.'],
      why: 'The molecules spread out together, so the mixing ratio stays at ' + q + ' ppb. Each cubic meter now holds ' + tex('\\dfrac{' + up[0] + '}{' + p1 + '} \\times \\dfrac{' + fx(t1 + 273.15, 2) + '}{' + fx(t2 + 273.15, 2) + '} = ' + fx(k, 3)) + ' of what it held, and ' + tex(fx(c1, 0) + ' \\times ' + fx(k, 3) + ' = ' + fx(c2, 0)) + ' μg/m³. That is why air at different heights is compared by mixing ratio.',
      meta: { kind: kind } });
  };
  // three significant figures in text, with thousands marked instead of a power of ten
  function a8Sg3(x) { return x >= 1000 ? a8N(Number(x.toPrecision(3))) : sg(x, 3); }

  // gases that stay in the air for years: [name, burden, unit of mass, lifetime in years, yearly growth of the burden in percent]
  const a8Long = [
    ['methane', [4900, 5500, 10], 'Tg', [8.6, 9.8, 0.1], [0.2, 0.8, 0.05]],
    ['nitrous oxide', [2450, 2700, 10], 'Tg', [108, 122, 1], [0.2, 0.45, 0.05]],
    ['a gas used in refrigerators', [180, 460, 5], 'Gg', [12, 16, 0.5], [2, 6, 0.5]],
    ['a solvent that is still in use', [60, 190, 5], 'Gg', [4.2, 6.4, 0.1], [1, 4, 0.5]]
  ];
  G['A8-02'] = function (r) {
    const kind = r.pick(['city box', 'source of a growing gas', 'after a cut', 'three losses', 'share that is left']);
    if (kind === 'city box') {
      const g = r.pick([['nitrogen oxides', [600, 3200, 50], [4, 11, 0.5]], ['sulfur dioxide', [250, 1600, 50], [18, 48, 2]], ['carbon monoxide', [6000, 28000, 500], [600, 1200, 100]]]), E0 = r.step.apply(null, g[1]), chem = r.step.apply(null, g[2]), wind = r.step(1.5, 8, 0.5), L = r.int(14, 38), W = r.int(12, 30), H = r.step(0.4, 1.6, 0.1), tau = 1 / (1 / wind + 1 / chem), m = E0 * tau, V = L * W * H, c = m / V;
      if (c < 2 || L < W) again();
      return num({ prompt: 'Treat the air over a city as a well-mixed box, ' + L + ' km long, ' + W + ' km wide and ' + fx(H, 1) + ' km deep. Traffic and industry put ' + a8N(E0) + ' kg of ' + g[0] + ' into it every hour. The wind carries the gas out with a lifetime of ' + fx(wind, 1) + ' h, and reactions remove it with a lifetime of ' + (chem % 1 ? fx(chem, 1) : a8N(chem)) +
          ' h. The air that blows in is clean. What is the concentration of the gas once it is steady? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['In a steady state as much leaves the box every hour as enters it. What is the lifetime against both losses together?', 'Lifetimes add as rates: ' + tex('1/\\tau = 1/\\tau_1 + 1/\\tau_2') + '. The mass in the box is the source times ' + tex('\\tau') + '. One kilogram in a cubic kilometer is 1 μg/m³.'],
        why: tex('\\tau = \\dfrac{1}{1/' + fx(wind, 1) + ' + 1/' + (chem % 1 ? fx(chem, 1) : a8M(chem)) + '} = ' + fx(tau, 3)) + ' h, so the box holds ' + tex(a8M(E0) + ' \\times ' + fx(tau, 3) + ' = ' + a8M(Math.round(m))) + ' kg. Its volume is ' + tex(L + ' \\times ' + W + ' \\times ' + fx(H, 1) + ' = ' + fx(V, 1)) + ' km³, which gives ' + sg(c, 3) + ' kg/km³, or as many μg/m³. ' +
          (chem > 5 * wind ? 'The wind does nearly all the work here: on a calm day the concentration would soar.' : 'Leaving out the reactions would give ' + sg(E0 * wind / V, 3) + ' μg/m³, which is too much.'),
        meta: { kind: kind, py: E0 + ' * ' + wind + ' * ' + chem + ' / (' + wind + ' + ' + chem + ') / (' + L + ' * ' + W + ' * ' + H + ')' } });
    }
    if (kind === 'source of a growing gas') {
      const g = r.pick(a8Long), m = r.step.apply(null, g[1]), tau = r.step.apply(null, g[3]), grow = Number((m * r.step.apply(null, g[4]) / 100).toPrecision(2)), loss = m / tau, S = loss + grow, big = tau >= 100;
      if (grow < 1) again();
      return num({ prompt: 'Suppose that the atmosphere holds ' + a8N(m) + ' ' + g[2] + ' of ' + g[0] + ', that the gas has a lifetime of ' + fx(tau, big || tau % 1 === 0 ? 0 : 1) + ' years, and that the amount in the air grows by ' + grow + ' ' + g[2] + ' a year. How much of it enters the air each year from all its sources together? Answer in ' + g[2] + ' per year to three significant figures.',
        answer: S, sf: 3, unit: g[2] + '/yr', hints: ['The gas is not in a steady state. Where does the part of the source go that is not removed?', 'The change in a year is the source minus the loss: ' + tex('\\dfrac{dm}{dt} = S - \\dfrac{m}{\\tau}') + '.'],
        why: 'Each year the air loses ' + tex(a8M(m) + '/' + fx(tau, big || tau % 1 === 0 ? 0 : 1) + ' = ' + fx(loss, 1)) + ' ' + g[2] + '. The source must make up for that and supply the growth: ' + tex(fx(loss, 1) + ' + ' + grow + ' = ' + sg(S, 3)) + ' ' + g[2] + ' per year. The amount would stop growing if the sources fell by ' + fx(100 * grow / S, 0) + '%.',
        meta: { kind: kind, py: '(' + m + ' + ' + grow + ' * ' + tau + ') / ' + tau } });
    }
    if (kind === 'after a cut') {
      const g = r.pick([['a gas used in refrigerators', 'ppt', [60, 140, 2], [12, 16, 0.5], 'years', [3, 30, 1]], ['a solvent', 'ppt', [20, 60, 1], [4, 7, 0.5], 'years', [2, 12, 1]], ['soot over a wide plain', 'ng/m³', [600, 2400, 50], [4, 9, 0.5], 'days', [2, 16, 1]]]), c0 = r.step.apply(null, g[2]), tau = r.step.apply(null, g[3]), t = r.step.apply(null, g[5]), cut = r.pick([25, 30, 40, 50, 60, 70, 75, 80]), c1 = c0 * (1 - cut / 100), f = Math.exp(-t / tau), c = c1 + (c0 - c1) * f;
      if (f < 0.12 || f > 0.8) again();
      return num({ prompt: 'The concentration of ' + g[0] + ' has long been steady at ' + a8N(c0) + ' ' + g[1] + '. Its lifetime is ' + fx(tau, tau % 1 ? 1 : 0) + ' ' + g[4] + '. Then all its sources are cut by ' + cut + '% at once, and stay at the new level. What is the concentration ' + t + ' ' + g[4] + ' later? Answer in ' + g[1] + ' to three significant figures.',
        answer: c, sf: 3, unit: g[1], hints: ['Where would the concentration end up after a very long time?', 'The distance to the new steady state shrinks as ' + tex('e^{-t/\\tau}') + ': ' + tex('c(t) = c_\\mathrm{new} + (c_\\mathrm{old} - c_\\mathrm{new})\\,e^{-t/\\tau}') + '.'],
        why: 'The new steady state is ' + tex(fx(1 - cut / 100, 2) + ' \\times ' + a8M(c0) + ' = ' + a8M(roundTo(c1, 2))) + ' ' + g[1] + '. With ' + tex('e^{-' + t + '/' + fx(tau, tau % 1 ? 1 : 0) + '} = ' + fx(f, 4)) + ' the concentration is ' + tex(a8M(roundTo(c1, 2)) + ' + ' + a8M(roundTo(c0 - c1, 2)) + ' \\times ' + fx(f, 4) + ' = ' + (c >= 1000 ? a8M(Number(c.toPrecision(3))) : sg(c, 3))) + ' ' + g[1] + '. So far ' + fx(100 * (1 - f), 0) + '% of the whole drop has taken place.',
        meta: { kind: kind, py: c0 + ' * (1 - ' + cut / 100 + ' * (1 - math.exp(-' + t + ' / ' + tau + ')))' } });
    }
    if (kind === 'three losses') {
      const s = r.pick([['sulfur dioxide in a layer of clouds and clear air', [['Reaction with hydroxyl', [6, 14, 0.5]], ['Uptake by cloud water', [1.5, 5, 0.1]], ['Deposition on the ground', [2, 5, 0.1]]]], ['nitric acid in the lowest kilometers of the air', [['Washout by rain', [2, 6, 0.1]], ['Deposition on the ground', [1, 3, 0.1]], ['Breakup by sunlight', [12, 24, 1]]]], ['a pollutant in the air over a city', [['Reaction with hydroxyl', [0.6, 2, 0.1]], ['Wind that carries it away', [0.3, 0.9, 0.05]], ['Deposition on the ground', [2, 6, 0.1]]]]]);
      const T = s[1].map(function (x) { return r.step.apply(null, x[1]); }), k = T.map(function (x) { return 1 / x; }), K = E().sum(k), tau = 1 / K, dec = T.map(function (x) { return Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? 1 : 2; });
      const best = T.indexOf(Math.min.apply(null, T));
      return tb({ prompt: 'Three processes remove ' + s[0] + '. The table gives the lifetime of the gas against each of them alone. Fill in the rate of each loss and of all three together, per day, to three decimal places, and the lifetime against all three in days, to two decimal places.',
        header: ['Loss', 'Lifetime (days)', 'Rate (per day)'], rows: s[1].map(function (x, i) { return [x[0], fx(T[i], dec[i]), a8Cell(k[i], 3)]; }).concat([['All three together', a8Cell(tau, 2, 1 / E().sum(k.map(function (x) { return roundTo(x, 3); }))), a8Cell(K, 3, E().sum(k.map(function (x) { return roundTo(x, 3); })))]]),
        hints: ['A lifetime is one over a rate. Losses that act side by side add their rates, not their lifetimes.', tex('\\dfrac{1}{\\tau} = \\dfrac{1}{\\tau_1} + \\dfrac{1}{\\tau_2} + \\dfrac{1}{\\tau_3}') + '.'],
        why: 'The rates are ' + k.map(function (x, i) { return (i === 2 ? 'and ' : '') + tex('1/' + fx(T[i], dec[i]) + ' = ' + fx(x, 3)); }).join(', ') + ' per day, in all ' + fx(K, 3) + '. The lifetime is ' + tex('1/' + fx(K, 3) + ' = ' + fx(tau, 2)) + ' days, shorter than the shortest of the three. ' + 'The fastest loss does ' + fx(100 * k[best] / K, 0) + '% of the work.',
        meta: { kind: kind, py: '(lambda T: [1 / T[0], 1 / T[1], 1 / T[2], T[0] * T[1] * T[2] / (T[0] * T[1] + T[1] * T[2] + T[0] * T[2]), (T[0] * T[1] + T[1] * T[2] + T[0] * T[2]) / (T[0] * T[1] * T[2])])([' + T.join(', ') + '])' } });
    }
    // the right share; then the lifetime taken for a half-life, the loss taken as steady, and the share that is gone
    const g = r.pick([['All the sources of a gas used in refrigerators come to an end on one day. The gas', [12, 16, 1], 'years'], ['The last factory that lets a certain solvent into the air shuts down. The solvent', [4, 8, 0.5], 'years'], ['The last old foam that leaks a certain gas is destroyed. The gas', [45, 60, 1], 'years'], ['A large forest fire burns out, and no more smoke enters the air. The smoke that is already there', [4, 9, 0.5], 'days']]), tau = r.step.apply(null, g[1]), t = Math.round(tau * r.step(0.3, 0.9, 0.02)), f = Math.exp(-t / tau), v = [100 * f, 100 * Math.pow(0.5, t / tau), 100 * (1 - t / tau), 100 * (1 - f)].map(function (x) { return Math.round(x); });
    if (t < 1 || v[2] < 5 || !spread(v, 0.12)) again();
    const say = function (x) { return 'About ' + x + '%'; };
    return mc(r, { prompt: g[0] + ' has a lifetime of ' + fx(tau, tau % 1 ? 1 : 0) + ' ' + g[2] + ': at every moment it is removed at a rate of ' + tex('1/' + fx(tau, tau % 1 ? 1 : 0)) + ' of what is there per ' + g[2].slice(0, -1) + '. What share of it is still in the air after ' + t + ' ' + g[2] + '?',
      right: say(v[0]), wrong: v.slice(1).map(say),
      hints: ['The loss is a share of what is left, so it slows down as the amount falls.', 'After one lifetime ' + tex('e^{-1}') + ', or 37%, is left. After a time ' + tex('t') + ' it is ' + tex('e^{-t/\\tau}') + '.'],
      why: tex('e^{-' + t + '/' + fx(tau, tau % 1 ? 1 : 0) + '} = ' + fx(f, 2)) + '. Reading the lifetime as a half-life would give ' + v[1] + '%, and a loss that never slows down would leave ' + v[2] + '%. The half-life is shorter than the lifetime: ' + tex(fx(tau, tau % 1 ? 1 : 0) + '\\ln 2 = ' + fx(tau * Math.LN2, 1)) + ' ' + g[2] + '.',
      meta: { kind: kind } });
  };

  // ordinary stacks: [words, what they give off, grams per second, effective height in m]
  const a8Stacks = [
    ['A coal-fired power plant', 'sulfur dioxide', [90, 520, 10], [120, 210, 5]],
    ['A cement works', 'dust', [12, 60, 1], [55, 105, 5]],
    ['A paper mill', 'sulfur dioxide', [20, 90, 1], [50, 100, 5]],
    ['A plant that burns waste for heat', 'nitrogen dioxide', [15, 70, 1], [60, 120, 5]]
  ];
  const a8Up = 'The height counts the stack and the rise of the warm smoke above it.';
  const a8Round = function (s) { return Number(s.toPrecision(s < 100 ? 2 : 3)); };
  // micrograms per cubic meter at the ground below the axis of the plume, which the ground reflects
  const a8Ground = function (Q, u, sy, sz, H) { return Q * 1e6 / (Math.PI * u * sy * sz) * Math.exp(-H * H / (2 * sz * sz)); };
  G['A8-11'] = function (r) {
    const kind = r.pick(['ground below the plume', 'greatest value', 'allowed emission', 'three distances', 'higher stack']);
    const s = r.pick(a8Stacks), Q = r.step.apply(null, s[2]), H = r.step.apply(null, s[3]), u = r.step(2.5, 9, 0.5), cls = u <= 3.5 ? r.pick(['B', 'C']) : u <= 6 ? r.pick(['C', 'D']) : 'D';   // sunny and calm, or windy
    const sp = function (x) { const p = E().plumeSpread(x, cls); return [a8Round(p[0]), a8Round(p[1])]; };
    const story = s[0] + ' gives off ' + Q + ' g of ' + s[1] + ' a second at an effective height of ' + H + ' m. ' + a8Up + ' The wind blows at ' + fx(u, 1) + ' m/s. ';
    if (kind === 'ground below the plume') {
      const x = r.step(1000, 9000, 500), w = sp(x), c = a8Ground(Q, u, w[0], w[1], H), z = H * H / (2 * w[1] * w[1]);
      if (c < 5 || z > 3 || z < 0.05) again();
      return num({ prompt: story + 'At a village ' + fx(x / 1000, 1) + ' km straight downwind the spreads of the plume are ' + tex('\\sigma_y = ' + w[0]) + ' m and ' + tex('\\sigma_z = ' + w[1]) + ' m, and the ground reflects the smoke. What concentration does the plume add at the ground there? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['The village lies below the axis of the plume, so only the height of the axis enters the exponent. The reflection doubles the value.', tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,\\exp\\!\\left(-\\dfrac{H^2}{2\\sigma_z^2}\\right)') + ' at the ground. One gram is ' + tex('10^6') + ' μg.'],
        why: tex('\\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + w[0] + ' \\times ' + w[1] + '} = ' + a8M(Number((c * Math.exp(z)).toPrecision(4)))) + ' and ' + tex('e^{-' + H + '^2/(2 \\times ' + w[1] + '^2)} = ' + fx(Math.exp(-z), 4)) + ', so the plume adds ' + a8Sg3(c) + ' μg/m³. Without the reflection from the ground the result would be half as large.',
        meta: { kind: kind, py: 'earth.plume(' + Q + 'e6, ' + u + ', ' + w[0] + ', ' + w[1] + ', ' + H + ')' } });
    }
    if (kind === 'greatest value') {
      // the distance at which the vertical spread reaches the height over the square root of two
      const want = H / Math.SQRT2; let x = 100; while (E().plumeSpread(x, cls)[1] < want && x < 40000) x += 20;
      const sy = a8Round(E().plumeSpread(x, cls)[0]), c = a8Ground(Q, u, sy, want, H);
      if (x > 12000 || c < 8) again();
      return num({ prompt: story + 'Its two spreads grow in step as the smoke drifts away. For such a plume the concentration at the ground is greatest where ' + tex('\\sigma_z = H/\\sqrt{2}') + ', with ' + tex('H') + ' the effective height. Here that is ' + fx(x / 1000, 1) + ' km downwind, where ' + tex('\\sigma_y = ' + sy) + ' m. The ground reflects the smoke. How large is this greatest concentration? Answer in μg/m³ to three significant figures.',
        answer: c, sf: 3, unit: 'μg/m³', hints: ['Find the vertical spread at that place first. What does the exponent become there?', 'At the ground ' + tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ', and here the exponent is ' + tex('-1') + '.'],
        why: tex('\\sigma_z = ' + H + '/\\sqrt{2} = ' + fx(want, 1)) + ' m makes the exponent ' + tex('-1') + ', so ' + tex('C = \\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + sy + ' \\times ' + fx(want, 1) + '}\\,e^{-1} = ' + (c >= 1000 ? a8M(Number(c.toPrecision(3))) : sg(c, 3))) + ' μg/m³. Closer to the stack the smoke is still overhead, and farther away it is more dilute.',
        meta: { kind: kind, py: 'earth.plume(' + Q + 'e6, ' + u + ', ' + sy + ', ' + H + ' / 2 ** 0.5, ' + H + ')' } });
    }
    if (kind === 'allowed emission') {
      const x = r.step(1500, 8000, 500), w = sp(x), lim = r.pick([150, 180, 200, 250, 300]), back = r.step(10, 60, 5), z = H * H / (2 * w[1] * w[1]), room = lim - back, q = room / a8Ground(1, u, w[0], w[1], H);
      if (z > 2.5 || z < 0.05 || q < 10 || q > 950) again();
      return num({ prompt: s[0] + ' sends its smoke out at an effective height of ' + H + ' m. ' + a8Up + ' The wind blows at ' + fx(u, 1) + ' m/s toward a school ' + fx(x / 1000, 1) + ' km away, where the spreads of the plume are ' + tex('\\sigma_y = ' + w[0]) + ' m and ' + tex('\\sigma_z = ' + w[1]) + ' m. The ground reflects the smoke. In this problem the limit for ' + s[1] + ' is ' + lim + ' μg/m³, and other sources already bring ' + back +
          ' μg/m³ to the school. How much ' + s[1] + ' may the stack give off at most, so that the limit is met there in this wind? Answer in grams per second to three significant figures.',
        answer: q, sf: 3, unit: 'g/s', hints: ['Not the whole limit is free for this stack. How much may the plume add?', 'Solve ' + tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ' for ' + tex('Q') + ', and turn micrograms into grams.'],
        why: 'The plume may add ' + tex(lim + ' - ' + back + ' = ' + room) + ' μg/m³. So ' + tex('Q = ' + room + '\\times10^{-6} \\times \\pi \\times ' + fx(u, 1) + ' \\times ' + w[0] + ' \\times ' + w[1] + ' \\times e^{' + H + '^2/(2 \\times ' + w[1] + '^2)} = ' + sg(q, 3)) + ' g/s. ' + (r.int(0, 1) ? 'In a lighter wind the smoke would be less diluted and the stack would have to give off less.' : 'Other winds and other places set limits of their own, and the strictest of them counts.'),
        meta: { kind: kind, py: '(' + lim + ' - ' + back + ') / earth.plume(1e6, ' + u + ', ' + w[0] + ', ' + w[1] + ', ' + H + ')' } });
    }
    if (kind === 'three distances') {
      const xs = r.pick([[1000, 2000, 4000], [1500, 3000, 6000], [1000, 2500, 5000], [2000, 4000, 8000]]), A = xs.map(function (x) { const w = sp(x), c = a8Ground(Q, u, w[0], w[1], H), z = H * H / (2 * w[1] * w[1]); return { x: x, w: w, c: c, z: z, alt: Q * 1e6 / (Math.PI * u * w[0] * w[1]) * roundTo(Math.exp(-z), 4) }; });
      if (A.some(function (a) { return a.c < 10 || a.c > 1500; }) || !spread(A.map(function (a) { return a.c; }), 0.05)) again();
      const top = A.reduce(function (a, b) { return b.c > a.c ? b : a; });
      return tb({ prompt: story + 'The ground reflects the smoke. The table gives the spreads of the plume at three distances straight downwind. Fill in what the plume adds to the concentration at the ground, in μg/m³, to the nearest whole number.',
        header: ['Distance (km)', tex('\\sigma_y') + ' (m)', tex('\\sigma_z') + ' (m)', 'Concentration at the ground (μg/m³)'], rows: A.map(function (a) { return [fx(a.x / 1000, 1), String(a.w[0]), String(a.w[1]), a8Cell(a.c, 0, a.alt)]; }),
        hints: ['Two things change with distance: the smoke spreads over a larger area, and more of it reaches the ground.', tex('C = \\dfrac{Q}{\\pi u\\,\\sigma_y\\sigma_z}\\,e^{-H^2/(2\\sigma_z^2)}') + ' at the ground, with ' + tex('H') + ' the effective height. One gram is ' + tex('10^6') + ' μg.'],
        why: A.map(function (a) { return 'At ' + fx(a.x / 1000, 1) + ' km: ' + tex('\\dfrac{' + Q + '\\times10^6}{\\pi \\times ' + fx(u, 1) + ' \\times ' + a.w[0] + ' \\times ' + a.w[1] + '} \\times ' + fx(Math.exp(-a.z), 4) + ' = ' + a8M(Math.round(a.c))) + '. '; }).join('') + 'Of the three places the one ' + fx(top.x / 1000, 1) + ' km away gets the most: ' +
          (top.x === xs[0] ? 'from there on the smoke is ever more dilute.' : top.x === xs[2] ? 'closer to the stack most of the smoke is still overhead.' : 'closer in most of the smoke is still overhead, and farther out it is more dilute.'),
        meta: { kind: kind, py: '[' + A.map(function (a) { return 'earth.plume(' + Q + 'e6, ' + u + ', ' + a.w[0] + ', ' + a.w[1] + ', ' + H + ')'; }).join(', ') + ']' } });
    }
    // the right factor; then the first power of the height, no change at all in the height of the smoke but the same place kept, and the cube
    const h1 = r.step(50, 110, 5), h2 = h1 + r.step(20, 90, 5), k = h1 / h2, right = 100 * k * k, wrong = [100 * k, 100 * Math.exp(1 - 1 / (k * k)), 100 * k * k * k];
    const v = [right].concat(wrong).map(function (x) { return Math.round(x); });
    if (v.some(function (x) { return x < 8; }) || !spread(v, 0.12)) again();
    const say = function (x) { return 'About ' + x + '% of the old value'; };
    return mc(r, { prompt: r.pick(['A brickworks', 'A foundry', 'A small power plant']) + ' replaces its stack, and the effective height of its smoke grows from ' + h1 + ' to ' + h2 + ' m. The emission and the wind stay the same. The spreads of the plume grow in step with distance, with ' + tex('\\sigma_z/\\sigma_y') + ' always the same. Then the greatest concentration at the ground lies where ' + tex('\\sigma_z = H/\\sqrt{2}') + ', at a place that moves outward as ' + tex('H') +
        ' grows. How large is the greatest concentration now?',
      right: say(v[0]), wrong: v.slice(1).map(say),
      hints: ['At the place of the greatest value the exponent is the same for both stacks. What is left of the formula?', 'There the concentration goes as ' + tex('1/(\\sigma_y\\sigma_z)') + ', and both spreads are proportional to the effective height.'],
      why: 'Where the concentration is greatest both spreads are proportional to ' + tex('H') + ', so it goes as ' + tex('1/H^2') + ': ' + tex('(' + h1 + '/' + h2 + ')^2 = ' + fx(k * k, 2)) + '. At the old place it falls even further, to ' + v[2] + '%, but the greatest value has moved outward.',
      meta: { kind: kind } });
  };
