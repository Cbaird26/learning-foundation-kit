  // ---------------------------------------------------------------------------------------------------------------------
  // A1, atmospheric thermodynamics: moist air, thickness, potential temperature, saturation, cloud base, stability
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a1Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K', a1Rd = tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}'), a1Grav = tex('g = 9.81\\ \\mathrm{m/s^2}');
  const a1Bolton = tex('e_\\mathrm{s} = 6.112\\,\\exp\\!\\left(\\dfrac{17.67\\,t}{t + 243.5}\\right)') + ' hPa, with ' + tex('t') + ' in °C';
  // a temperature in text with a true minus sign; a whole number with its thousands marked, in text and in math; a number inside a formula, in
  // parentheses when it is negative
  const a1C = function (t, d) { return fx(t, d == null ? 1 : d).replace('-', '−') + ' °C'; };
  const a1N = function (x) { return x.toLocaleString('en-US'); };
  const a1M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a1P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a1Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // the same answer must come out for a learner who rounds along the way
  const a1Same = function (a, b, dp) { if (fx(a, dp) !== fx(b, dp)) again(); };

  // where air is sampled: [words, pressure in hPa, temperature in °C, relative humidity in percent]
  const a1Damp = [
    ['above a lagoon', [1006, 1016, 1], [26, 32, 0.5], [58, 78, 1]],
    ['in a palm house', [994, 1014, 1], [23, 29, 0.5], [72, 92, 1]],
    ['in a clearing of a rain forest', [978, 1004, 1], [24, 29, 0.5], [74, 92, 1]],
    ['over a salt marsh in August', [1006, 1020, 1], [22, 29, 0.5], [62, 86, 1]]
  ];
  const a1Places = a1Damp.concat([
    ['at an airfield on a high plateau', [770, 840, 1], [14, 29, 0.5], [25, 55, 1]],
    ['at the top of a mountain railroad', [690, 750, 1], [3, 14, 0.5], [45, 90, 1]],
    ['over a frosty meadow', [1004, 1030, 1], [-12, -2, 0.5], [80, 98, 1]]
  ]);
  const a1Draw = function (r, s) {
    const p = r.step.apply(null, s[1]), T = r.step.apply(null, s[2]), e = E().satVapor(T) * r.step.apply(null, s[3]) / 100;
    return { p: p, T: T, e: roundTo(e, 1), w: roundTo(E().mixingRatio(e, p), 1) };
  };
  // two masses of air side by side: [words, pressure, [name, temperature, relative humidity] twice]
  const a1Pairs = [
    ['A dry line separates two masses of air on a plain', [925, 970, 1], ['West of the line', [33, 39, 0.5], [9, 17, 1]], ['East of the line', [27, 31, 0.5], [55, 70, 1]]],
    ['On a summer afternoon a sea breeze has pushed a little way inland', [1008, 1018, 1], ['Over the hot land', [30, 36, 0.5], [25, 40, 1]], ['In the sea breeze', [21, 25, 0.5], [72, 88, 1]]],
    ['The door of a greenhouse stands open on a winter morning', [990, 1015, 1], ['Inside', [23, 30, 0.5], [70, 88, 1]], ['Outside', [-4, 9, 0.5], [55, 85, 1]]]
  ];
  G['A1-01'] = function (r) {
    const kind = r.pick(['density', 'virtual temperature', 'vapor from density', 'two air masses', 'lightest or heaviest']);
    const short = tex('T_\\mathrm{v} = T(1 + 0.61w)') + ', with ' + tex('T') + ' in kelvins (' + a1Zero + ') and ' + tex('w') + ' in kg/kg';
    if (kind === 'density') {
      const s = r.pick(a1Places), q = a1Draw(r, s), tv = (q.T + 273.15) * (1 + 0.00061 * q.w), d = 100 * q.p / (287 * tv), dry = 100 * q.p / (287 * (q.T + 273.15)), less = 100 * (1 - d / dry);
      return num({ prompt: 'The air ' + s[0] + ' has a pressure of ' + q.p + ' hPa, a temperature of ' + a1C(q.T) + ' and a mixing ratio of ' + fx(q.w, 1) + ' g/kg. Use ' + short + ', and ' + a1Rd + '. One hectopascal is 100 Pa. What is the density of this air? Answer in kg/m³ to three decimal places.',
        answer: d, dp: 3, tol: 0.001, unit: 'kg/m³', hints: ['Put the whole effect of the vapor into the temperature first. After that the gas law for dry air will serve.', tex('\\rho = \\dfrac{p}{R_\\mathrm{d}T_\\mathrm{v}}') + ', with the pressure in pascals.'],
        why: tex('T_\\mathrm{v} = ' + fx(q.T + 273.15, 2) + ' \\times (1 + 0.61 \\times ' + fx(q.w / 1000, 4) + ') = ' + fx(tv, 2)) + ' K, and ' + tex('\\rho = \\dfrac{' + a1M(100 * q.p) + '}{287 \\times ' + fx(tv, 2) + '} = ' + fx(d, 3)) + ' kg/m³. ' +
          (less >= 0.6 ? 'Dry air at the same temperature and pressure would have ' + fx(dry, 3) + ' kg/m³: vapor makes air lighter, not heavier.' : 'The vapor lightens it by only ' + fx(less, 1) + '%; ' + (q.p < 900 ? 'the height of the place matters far more.' : 'there is little of it in air this cold.')),
        meta: { kind: kind, py: '100 * ' + q.p + ' / (287 * (' + q.T + ' + 273.15) + 0.61 * 0.287 * ' + q.w + ' * (' + q.T + ' + 273.15))' } });
    }
    if (kind === 'virtual temperature') {
      const s = r.pick(a1Damp), q = a1Draw(r, s), w = 0.622 * q.e / (q.p - q.e), tv = (q.T + 273.15) * (1 + w / 0.622) / (1 + w);
      return num({ prompt: 'The air ' + s[0] + ' is at ' + a1C(q.T) + ' and ' + q.p + ' hPa, and its vapor pressure is ' + fx(q.e, 1) + ' hPa. Use ' + tex('w = \\dfrac{0.622\\,e}{p - e}') + ' and the exact form ' + tex('T_\\mathrm{v} = T\\,\\dfrac{1 + w/0.622}{1 + w}') + ', with ' + tex('w') + ' in kg/kg and ' + tex('T') +
          ' in kelvins (' + a1Zero + '). What is its virtual temperature? Answer in °C to one decimal place.',
        answer: tv - 273.15, dp: 1, unit: '°C', hints: ['The virtual temperature is the temperature at which dry air would be as light as this air, so it lies above the reading of the thermometer.', 'Find the mixing ratio first and keep four figures of it. Stay in kelvins until the last step.'],
        why: tex('w = \\dfrac{0.622 \\times ' + fx(q.e, 1) + '}{' + q.p + ' - ' + fx(q.e, 1) + '} = ' + fx(w, 5)) + ' and ' + tex('T_\\mathrm{v} = ' + fx(q.T + 273.15, 2) + ' \\times \\dfrac{' + fx(1 + w / 0.622, 5) + '}{' + fx(1 + w, 5) + '} = ' + fx(tv, 2)) + ' K, which is ' + fx(tv - 273.15, 1) +
          ' °C. Dry air would have to be ' + fx(tv - q.T - 273.15, 1) + ' °C warmer than this air to be as light.',
        meta: { kind: kind, py: '(' + q.T + ' + 273.15) / (1 - 0.378 * ' + q.e + ' / ' + q.p + ') - 273.15' } });
    }
    if (kind === 'vapor from density') {
      const s = r.pick(a1Damp), q = a1Draw(r, s), tv = roundTo((q.T + 273.15) * (1 + 0.00061 * q.w) - 273.15, 1), k = (tv + 273.15) / (q.T + 273.15), w = (k - 1) / 0.61;
      return num({ prompt: 'Moist air ' + s[0] + ' is at ' + a1C(q.T) + '. It has the same density as dry air at ' + a1C(tv) + ' and the same pressure. Use ' + short + '. What is the mixing ratio of the moist air? Answer in g/kg to one decimal place.',
        answer: 1000 * w, dp: 1, tol: 0.1, unit: 'g/kg', hints: ['The temperature at which dry air is as light as the sample has a name of its own.', 'Divide the two temperatures in kelvins and keep five decimals. Take away 1, then divide by 0.61.'],
        why: 'The virtual temperature is ' + a1C(tv) + ', so ' + tex('1 + 0.61w = \\dfrac{' + fx(tv + 273.15, 2) + '}{' + fx(q.T + 273.15, 2) + '} = ' + fx(k, 5)) + ' and ' + tex('w = ' + fx(w, 4)) + ' kg/kg, or ' + fx(1000 * w, 1) + ' g/kg. Near 300 K each degree between the two temperatures stands for about 5.5 g/kg of vapor.',
        meta: { kind: kind, py: '1000 * (' + tv + ' - ' + q.T + ') / (0.61 * (' + q.T + ' + 273.15))' } });
    }
    if (kind === 'two air masses') {
      const s = r.pick(a1Pairs), p = r.step.apply(null, s[1]);
      const A = [s[2], s[3]].map(function (m) {
        const T = r.step.apply(null, m[1]), w = roundTo(2 * E().mixingRatio(E().satVapor(T) * r.step.apply(null, m[2]) / 100, p), 0) / 2, tv = (T + 273.15) * (1 + 0.00061 * w) - 273.15, rho = function (x) { return 100 * p / (287 * (x + 273.15)); };
        a1Same(rho(tv), rho(roundTo(tv, 1)), 3);
        return { name: m[0], T: T, w: w, tv: tv, d: rho(tv) };
      }), gap = A[0].T - A[1].T, gapV = A[0].tv - A[1].tv;
      if (A[0].w < 0.5 || A[1].w < 0.5 || gapV < 0.8 || fx(A[0].d, 3) === fx(A[1].d, 3)) again();
      if (Math.abs(gapV - gap) < 0.25 || (gapV > gap) !== (A[0].w > A[1].w)) again();       // the last sentence compares the two gaps and the vapor
      return tb({ prompt: s[0] + '. Both masses of air are at a pressure of ' + p + ' hPa (one hectopascal is 100 Pa). Use ' + short + ', and ' + tex('\\rho = p/(R_\\mathrm{d}T_\\mathrm{v})') + ' with ' + a1Rd + '. Fill in the virtual temperatures in °C to one decimal place and the densities in kg/m³ to three decimal places.',
        header: ['Air', 'Temperature (°C)', 'Mixing ratio (g/kg)', 'Virtual temperature (°C)', 'Density (kg/m³)'],
        rows: A.map(function (a) { return [a.name, fx(a.T, 1).replace('-', '−'), fx(a.w, 1), a1Cell(a.tv, 1), a1Cell(a.d, 3, 0.001)]; }),
        hints: ['Turn each mixing ratio into kg/kg and each temperature into kelvins first.', 'The density takes the virtual temperature in kelvins and the pressure in pascals.'],
        why: A.map(function (a) { return a.name + ': ' + tex(fx(a.T + 273.15, 2) + ' \\times (1 + 0.61 \\times ' + fx(a.w / 1000, 4) + ') = ' + fx(a.tv + 273.15, 2)) + ' K, or ' + a1C(a.tv) + ', and ' + tex(a1M(100 * p) + '/(287 \\times ' + fx(a.tv + 273.15, 2) + ') = ' + fx(a.d, 3)) + ' kg/m³. '; }).join('') +
          (gapV < gap ? 'The temperatures differ by ' + fx(gap, 1) + ' °C and the virtual temperatures by only ' + fx(gapV, 1) + ' °C, but the cooler air is still the denser.' : 'The temperatures differ by ' + fx(gap, 1) + ' °C and the virtual temperatures by ' + fx(gapV, 1) + ' °C: the warm air is also the moister, and lighter on both counts.'),
        meta: { kind: kind, py: '[v for T, w in [(' + A[0].T + ', ' + A[0].w + '), (' + A[1].T + ', ' + A[1].w + ')] for tv in [(T + 273.15) + 0.00061 * w * (T + 273.15)] for v in (tv - 273.15, ' + p + ' / (2.87 * tv))]' } });
    }
    const light = r.int(0, 1) === 1, T0 = r.step(24, 31, 0.5), w0 = r.int(13, 18), tv = function (s) { return (s[0] + 273.15) * (1 + 0.00061 * s[1]) - 273.15; };
    // the right one first, then the picks of someone who looks at the thermometer alone, at the vapor alone, or thinks vapor makes air heavy
    const set = light ? [[T0, w0], [T0 + r.step(0.5, 1.5, 0.5), r.int(4, 7)], [T0 - r.step(3, 5, 0.5), w0 + r.int(1, 3)], [T0 - r.step(0.5, 2, 0.5), r.int(1, 3)]]
      : [[T0, r.int(3, 5)], [T0 - r.step(0.5, 1.5, 0.5), r.int(13, 17)], [T0 + r.step(2, 4, 0.5), r.int(18, 22)], [T0 + r.step(1.5, 3.5, 0.5), r.int(1, 2)]];
    const v = set.map(tv), text = function (s) { return a1C(s[0]) + ' with ' + s[1] + ' g/kg of vapor'; };
    if (set.some(function (s) { return s[1] > 0.95 * E().mixingRatio(E().satVapor(s[0]), 1000); }) || set[2][0] === set[3][0]) again();
    if (v.slice(1).some(function (x) { return light ? x > v[0] - 0.5 : x < v[0] + 0.5; })) again();
    return mc(r, { prompt: 'Four samples of clear air are all at 1000 hPa. Use ' + short + '. Which of them is the ' + (light ? 'lightest, with the lowest' : 'heaviest, with the highest') + ' density?',
      right: text(set[0]), wrong: set.slice(1).map(text),
      hints: ['At one pressure the density depends on the virtual temperature alone.', 'Near 300 K each gram of vapor in a kilogram of air adds about 0.18 °C to the virtual temperature.'],
      why: 'The virtual temperatures are ' + v.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1) + ' °C for the air at ' + a1C(set[i][0]); }).join(', ') + '. The ' + (light ? 'highest' : 'lowest') + ' value goes with the ' + (light ? 'lowest' : 'highest') + ' density. ' +
        (light ? 'It belongs neither to the hottest sample nor to the most humid one.' : 'It does not belong to the sample with the lowest reading on the thermometer, which its vapor makes lighter.'),
      meta: { kind: kind } });
  };

  // kinds of sky: [words for a flight, virtual temperature at 1000 hPa in °C, lapse rate in °C per km, words for a chart]
  const a1Skies = [
    ['in a heat wave', [24, 31, 0.2], [6.2, 7.2, 0.1], 'of a heat wave'],
    ['in an outbreak of arctic air', [-18, -8, 0.2], [4.6, 6.2, 0.1], 'of an outbreak of arctic air'],
    ['on a mild spring day', [10, 17, 0.2], [5.8, 6.8, 0.1], 'for a mild spring day'],
    ['over a tropical sea', [26, 30, 0.2], [5.6, 6.2, 0.1], 'of a tropical sea']
  ];
  // the thickness of a layer with the constants the prompts print
  const a1Dz = function (p1, p2, t) { return 287 * (t + 273.15) / 9.81 * Math.log(p1 / p2); };
  const a1Const = a1Rd + ', ' + a1Grav + ' and ' + a1Zero;
  G['A1-02'] = function (r) {
    const kind = r.pick(['thickness', 'mean temperature', 'pressure below', 'balloon heights', 'thickest or thinnest']);
    const sky = r.pick(a1Skies), T0 = r.step.apply(null, sky[1]), lapse = r.step.apply(null, sky[2]);
    const at = function (p) { return roundTo(T0 - lapse * 8.2 * Math.log(1000 / p) + (p < 1000 ? r.step(-0.8, 0.8, 0.2) : 0), 1); };
    if (kind === 'thickness') {
      const q = r.pick([[1000, 850], [925, 700], [850, 700], [850, 500], [700, 500], [500, 400]]), t1 = at(q[0]), t2 = at(q[1]), m = (t1 + t2) / 2, d = a1Dz(q[0], q[1], m);
      return num({ prompt: 'A balloon sent up ' + sky[0] + ' finds virtual temperatures of ' + a1C(t1) + ' at ' + q[0] + ' hPa and ' + a1C(t2) + ' at ' + q[1] + ' hPa. Take the average of the two as the mean of the layer, and use ' + a1Const + '. How thick is the layer between the two pressures? Answer in meters, to the nearest meter.',
        answer: d, dp: 0, tol: 1, unit: 'm', hints: ['The thickness depends on the mean virtual temperature in kelvins and on the ratio of the two pressures, not on their difference.', tex('\\Delta z = \\dfrac{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}{g}\\,\\ln\\dfrac{p_1}{p_2}') + ', with the natural logarithm.'],
        why: 'The mean is ' + a1C(m, 2) + ', or ' + fx(m + 273.15, 2) + ' K, and ' + tex('\\Delta z = \\dfrac{287 \\times ' + fx(m + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + a1M(roundTo(d, 0))) + ' m. ' +
          (r.int(0, 1) ? 'Each kelvin of mean temperature is worth ' + fx(287 / 9.81 * Math.log(q[0] / q[1]), 1) + ' m in this layer.' : 'With ' + tex('\\log_{10}') + ' in place of the natural logarithm the layer would come out 2.3 times too thin.'),
        meta: { kind: kind, py: 'earth.thickness(' + q[0] + ', ' + q[1] + ', (' + t1 + ' + (' + t2 + ')) / 2) * earth.g / 9.81' } });
    }
    if (kind === 'mean temperature') {
      const q = r.pick([[1000, 500], [1000, 850], [850, 500], [850, 700], [700, 500]]), z0 = r.step(-60, 240, 2), t1 = at(q[0]), t2 = at(q[1]);
      const z1 = Math.round(q[0] === 1000 ? z0 : z0 + a1Dz(1000, q[0], (T0 + t1) / 2)), z2 = Math.round(z1 + a1Dz(q[0], q[1], (t1 + t2) / 2)), k = 9.81 * (z2 - z1) / (287 * Math.log(q[0] / q[1])), t = k - 273.15;
      if (Math.abs(t) < 0.5 || Math.abs(z1) < 4) again();
      if (Math.abs(roundTo(9.81 * (z2 - z1) / (287 * Number(Math.log(q[0] / q[1]).toPrecision(4))) - 273.15, 1) - t) > 0.099) again();       // a logarithm to four figures must do
      return num({ prompt: 'On a chart ' + sky[3] + ' the ' + q[0] + ' hPa surface lies ' + a1N(Math.abs(z1)) + ' m ' + (z1 < 0 ? 'below' : 'above') + ' sea level, and the ' + q[1] + ' hPa surface lies ' + a1N(z2) + ' m above sea level. Use ' + a1Const +
          '. What is the mean virtual temperature of the air between the two surfaces? Answer in °C to one decimal place, with a minus sign if it is below zero.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['The thickness of the layer tells its temperature. Find it from the two heights first.', tex('\\overline{T_\\mathrm{v}} = \\dfrac{g\\,\\Delta z}{R_\\mathrm{d}\\ln(p_1/p_2)}') + ', in kelvins.'],
        why: 'The layer is ' + tex(a1M(z2) + (z1 < 0 ? ' + ' : ' - ') + a1M(Math.abs(z1)) + ' = ' + a1M(z2 - z1)) + ' m thick, so ' + tex('\\overline{T_\\mathrm{v}} = \\dfrac{9.81 \\times ' + a1M(z2 - z1) + '}{287 \\times \\ln(' + q[0] + '/' + q[1] + ')} = ' + fx(k, 2)) + ' K, or ' + a1C(t) + '. ' +
          (z1 < 0 ? 'The 1000 hPa surface lies below sea level because the pressure at sea level is under 1000 hPa.' : 'The height of the upper surface by itself would not do: it depends on the pressure at the ground as well.'),
        meta: { kind: kind, py: 'earth.solve(lambda t: earth.thickness(' + q[0] + ', ' + q[1] + ', t) * earth.g / 9.81 - ' + (z2 - z1) + ', -90, 60)' } });
    }
    if (kind === 'pressure below') {
      const plain = r.int(0, 1) === 1, z = plain ? r.step(160, 1480, 10) : r.step(620, 1640, 10), t = r.int(plain ? -14 : -9, plain ? 26 : 16), H = 287 * (t + 273.15) / 9.81;
      const p2 = roundTo((plain ? r.step(1000, 1033, 0.1) : r.step(860, 950, 0.1)) * Math.exp(-z / H), 1), p1 = p2 * Math.exp(z / H), cold = p2 * Math.exp(9.81 * z / (287 * (t + 263.15)));
      return num({ prompt: (plain ? 'A station ' + a1N(z) + ' m above sea level reads ' + fx(p2, 1) + ' hPa. To put it on a sea-level map, an analyst imagines a column of air from the station down to the sea, with a mean virtual temperature of ' + a1C(t, 0)
          : 'A hut stands ' + a1N(z) + ' m above the valley station of a cable car. Its barometer reads ' + fx(p2, 1) + ' hPa, and the air between the two places has a mean virtual temperature of ' + a1C(t, 0)) + '. Use ' + a1Const + '. ' + (plain ? 'What sea-level pressure does the analyst plot?' : 'What does a barometer at the valley station read?') + ' Answer in hPa to one decimal place.',
        answer: p1, dp: 1, tol: 0.1, unit: 'hPa', hints: ['The thickness of the layer is known this time, and the pressure at its bottom is not.', 'Turn the hypsometric equation round: ' + tex('p_1 = p_2\\,\\exp\\!\\left(\\dfrac{g\\,\\Delta z}{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}\\right)') + '.'],
        why: tex('\\dfrac{9.81 \\times ' + a1M(z) + '}{287 \\times ' + fx(t + 273.15, 2) + '} = ' + fx(z / H, 5)) + ', so ' + tex('p_1 = ' + fx(p2, 1) + '\\,e^{' + fx(z / H, 5) + '} = ' + fx(p1, 1)) + ' hPa. ' +
          (plain ? 'The column is imagined, because the ground is in the way: with air 10 °C colder the map would show ' + fx(cold - p1, 1) + ' hPa more.' : 'On the way down the pressure grows by the same fraction, not by the same number of hectopascals, in every 100 m.'),
        meta: { kind: kind, py: 'earth.solve(lambda p: earth.thickness(p, ' + p2 + ', ' + t + ') * earth.g / 9.81 - ' + z + ', ' + p2 + ', 1300)' } });
    }
    if (kind === 'balloon heights') {
      const P = r.pick([[1000, 850, 700], [850, 700, 500], [925, 850, 700], [700, 500, 400]]), T = P.map(at), sonde = r.int(0, 1) === 1;
      const z0 = Math.round((P[0] === 1000 ? 0 : a1Dz(1000, P[0], (T0 + T[0]) / 2)) + r.step(20, 200, 1)), d = [a1Dz(P[0], P[1], (T[0] + T[1]) / 2), a1Dz(P[1], P[2], (T[1] + T[2]) / 2)], top = [z0 + d[0], z0 + d[0] + d[1]];
      if (Math.round(top[1]) !== z0 + Math.round(d[0]) + Math.round(d[1])) again();
      const row = function (i) { return [P[i] + ' to ' + P[i + 1] + ' hPa', fx(T[i], 1).replace('-', '−'), fx(T[i + 1], 1).replace('-', '−'), a1Cell(d[i], 0, 1), a1Cell(top[i], 0, 1)]; };
      return tb({ prompt: (sonde ? 'An aircraft drops a sensor on a parachute ' : 'A balloon carries a sensor up ') + sky[0] + '. The ' + P[0] + ' hPa surface is ' + a1N(z0) + ' m above sea level. The table gives the virtual temperature at the bottom and at the top of two layers. Use the average of the two for each layer, ' + a1Const +
          '. Fill in each thickness and the height above sea level of the top of each layer, in meters, to the nearest meter.',
        header: ['Layer', 'Virtual temperature at the bottom (°C)', 'Virtual temperature at the top (°C)', 'Thickness (m)', 'Height of the top (m)'], rows: [row(0), row(1)],
        hints: ['Work out one layer at a time with ' + tex('\\Delta z = \\dfrac{R_\\mathrm{d}\\overline{T_\\mathrm{v}}}{g}\\,\\ln\\dfrac{p_1}{p_2}') + '.', 'The top of the lower layer is the bottom of the upper one: add each thickness to the height you already have.'],
        why: 'The means are ' + a1C((T[0] + T[1]) / 2, 2) + ' and ' + a1C((T[1] + T[2]) / 2, 2) + ', so the thicknesses are ' + tex('\\dfrac{287 \\times ' + fx((T[0] + T[1]) / 2 + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + P[0] + '}{' + P[1] + '} = ' + a1M(Math.round(d[0]))) + ' m and ' +
          tex('\\dfrac{287 \\times ' + fx((T[1] + T[2]) / 2 + 273.15, 2) + '}{9.81}\\,\\ln\\dfrac{' + P[1] + '}{' + P[2] + '} = ' + a1M(Math.round(d[1]))) + ' m. Added to ' + a1N(z0) + ' m they put the tops at ' + a1N(Math.round(top[0])) + ' and ' + a1N(Math.round(top[1])) + ' m. One hectopascal takes up ' + fx(d[0] / (P[0] - P[1]), 1) + ' m in the lower layer and ' + fx(d[1] / (P[1] - P[2]), 1) + ' m in the upper one.',
        meta: { kind: kind, py: '[v * earth.g / 9.81 + z for v, z in [(earth.thickness(' + P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + '), 0), (earth.thickness(' + P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + '), ' + z0 + '), (earth.thickness(' + P[1] + ', ' + P[2] + ', ' + (T[1] + T[2]) / 2 + '), 0), (earth.thickness(' +
          P[0] + ', ' + P[1] + ', ' + (T[0] + T[1]) / 2 + ') + earth.thickness(' + P[1] + ', ' + P[2] + ', ' + (T[1] + T[2]) / 2 + '), ' + z0 + ')]]' } });
    }
    const thick = r.int(0, 1) === 1, span = function (a, b, lo, hi) { return [a, b, r.int(lo, hi)]; };
    // the right one first; then the picks by temperature alone and by the number of hectopascals
    const L = thick ? [r.pick([span(300, 200, -54, -44), span(250, 160, -58, -50), span(400, 260, -42, -32), span(200, 130, -62, -54)]), span(1000, r.pick([850, 860, 880, 900]), 19, 27), span(1000, r.pick([750, 760, 770, 780]), 2, 9), r.pick([span(560, 500, -18, -8), span(620, 560, -14, -4), span(480, 430, -24, -14)])]
      : [r.pick([span(1000, 900, 20, 28), span(1010, 910, 20, 28), span(1000, 910, 20, 28)]), r.pick([span(300, 220, -56, -47), span(280, 200, -57, -49)]), r.pick([span(420, 360, -34, -24), span(380, 320, -40, -30)]), r.pick([span(700, 600, -12, 0), span(660, 560, -15, -3)])];
    const D = L.map(function (x) { return a1Dz(x[0], x[1], x[2]); }), text = function (x) { return x[0] + ' to ' + x[1] + ' hPa, averaging ' + a1C(x[2], 0); };
    if (!spread(D, 0.08) || D.slice(1).some(function (x) { return thick ? x > 0.92 * D[0] : x < 1.08 * D[0]; })) again();
    return mc(r, { prompt: 'Four layers of air from different soundings are given by the pressures at their bottom and top and by their mean virtual temperatures. Which layer is the ' + (thick ? 'thickest' : 'thinnest') + ', measured in meters from bottom to top? Take ' + a1Zero + '.',
      right: text(L[0]), wrong: L.slice(1).map(text),
      hints: ['Neither the temperature nor the number of hectopascals decides it alone.', 'Compare the mean virtual temperature in kelvins times ' + tex('\\ln(p_1/p_2)') + ' for the four layers.'],
      why: 'With ' + tex('R_\\mathrm{d}/g = 29.26') + ' m/K the thicknesses are ' + D.map(function (x, i) { return (i === 3 ? 'and ' : '') + a1N(roundTo(x / 10, 0) * 10) + ' m from ' + L[i][0] + ' to ' + L[i][1] + ' hPa'; }).join(', ') + '. ' +
        (thick ? 'Low pressure makes a large ratio out of a modest difference, and that outweighs the cold.' : 'Near sea level the ratio of the two pressures is close to one, so even warm air makes a thin layer.'),
      meta: { kind: kind } });
  };

  // where dry air is met: [words, pressure in hPa, temperature in °C]
  const a1Dry = [
    ['on a high plateau', [610, 690, 5], [-8, 14, 0.5]],
    ['at the cruising height of an airliner', [210, 290, 5], [-62, -44, 0.5]],
    ['in the middle of the troposphere', [450, 580, 5], [-28, -6, 0.5]],
    ['on the floor of a desert basin below sea level', [1012, 1038, 1], [24, 44, 0.5]]
  ];
  const a1Theta = function (t, p) { return (t + 273.15) * Math.pow(1000 / p, 0.286); };
  const a1Poisson = tex('\\theta = T\\left(\\dfrac{1000\\ \\mathrm{hPa}}{p}\\right)^{0.286}') + ', with temperatures in kelvins (' + a1Zero + ')';
  G['A1-04'] = function (r) {
    const kind = r.pick(['potential temperature', 'new pressure', 'pressure reached', 'two streams', 'highest or lowest']);
    if (kind === 'potential temperature') {
      const s = r.pick(a1Dry), p = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), th = a1Theta(t, p);
      if (th < 280 || th > 352) again();
      return num({ prompt: 'Dry air ' + s[0] + ' is at ' + a1C(t) + ' and ' + p + ' hPa. Use ' + a1Poisson + '. What is its potential temperature? Answer in kelvins to one decimal place.',
        answer: th, dp: 1, tol: 0.1, unit: 'K', hints: ['Ask what the temperature would be if the air were brought to 1000 hPa without any exchange of heat. Would it be higher or lower?', 'Convert to kelvins, then multiply by the ratio of pressures raised to the power 0.286. Keep four decimals of that power.'],
        why: tex('\\theta = ' + fx(t + 273.15, 2) + ' \\times \\left(\\dfrac{1000}{' + p + '}\\right)^{0.286} = ' + fx(t + 273.15, 2) + ' \\times ' + fx(Math.pow(1000 / p, 0.286), 4) + ' = ' + fx(th, 1)) + ' K. ' +
          (p > 1000 ? 'It lies below the temperature, because air taken from here to 1000 hPa expands and cools.' : 'Brought to 1000 hPa without losing heat, this air would arrive at ' + a1C(th - 273.15) + '.'),
        meta: { kind: kind, py: 'math.exp(math.log(' + t + ' + 273.15) + 0.286 * (math.log(1000) - math.log(' + p + ')))' } });
    }
    if (kind === 'new pressure') {
      const way = r.pick(['down', 'up', 'mine']);
      const p1 = way === 'down' ? r.step(690, 780, 5) : way === 'up' ? r.step(900, 970, 5) : r.step(860, 960, 5), t1 = way === 'down' ? r.step(-12, 6, 0.5) : way === 'up' ? r.step(28, 40, 0.5) : r.step(4, 24, 0.5);
      const p2 = way === 'down' ? r.step(880, 980, 5) : way === 'up' ? r.step(680, 800, 5) : p1 + r.step(120, 260, 5), f = Math.pow(p2 / p1, 0.286), t2 = (t1 + 273.15) * f - 273.15;
      if (Math.abs(t2) < 0.5) again();
      const story = way === 'down' ? 'Dry air crosses the crest of a ridge at ' + a1C(t1) + ' and ' + p1 + ' hPa and rushes down to a valley floor at ' + p2 + ' hPa. No heat enters or leaves it on the way.'
        : way === 'up' ? 'Hot, dry air leaves a desert plain at ' + a1C(t1) + ' and ' + p1 + ' hPa and climbs a sunny slope to a crest at ' + p2 + ' hPa. No cloud forms, and the heat it exchanges on the way can be neglected.'
          : 'Fans draw dry air down the shaft of a deep mine, from ' + a1C(t1) + ' and ' + p1 + ' hPa at the surface to a gallery at ' + p2 + ' hPa. Neglect any heat from the walls.';
      return num({ prompt: story + ' Use ' + a1Poisson + '. How warm is the air when it arrives? Answer in °C to one decimal place' + (way === 'mine' ? '.' : ', with a minus sign if it is below zero.'),
        answer: t2, dp: 1, tol: 0.1, unit: '°C', hints: ['One property of the air is the same at both ends of the trip.', 'Write the equation for both ends and divide: ' + tex('\\dfrac{T_2}{T_1} = \\left(\\dfrac{p_2}{p_1}\\right)^{0.286}') + '. Keep four decimals of the power.'],
        why: tex('T_2 = ' + fx(t1 + 273.15, 2) + ' \\times \\left(\\dfrac{' + p2 + '}{' + p1 + '}\\right)^{0.286} = ' + fx(t1 + 273.15, 2) + ' \\times ' + fx(f, 5) + ' = ' + fx(t2 + 273.15, 2)) + ' K, or ' + a1C(t2) + '. ' +
          (p2 > p1 ? 'The air is ' + fx(t2 - t1, 1) + ' °C warmer although no heat was added: its surroundings did work on it as they squeezed it.' : 'The air is ' + fx(t1 - t2, 1) + ' °C cooler although no heat was taken away: it spent energy on pushing its surroundings back.'),
        meta: { kind: kind, py: 'math.exp(math.log(' + t1 + ' + 273.15) + 0.286 * (math.log(' + p2 + ') - math.log(' + p1 + '))) - 273.15' } });
    }
    if (kind === 'pressure reached') {
      const up = r.int(0, 1) === 1, t1 = up ? r.step(24, 40, 0.5) : r.step(-32, -12, 0.5), p1 = up ? r.step(890, 975, 5) : r.step(430, 600, 5), t2 = up ? r.pick([0, 5, 10]) : r.pick([-5, 0, 5]), k = (t2 + 273.15) / (t1 + 273.15), p2 = p1 * Math.pow(k, 1 / 0.286);
      if (p2 < 480 || p2 > 930 || Math.abs(p2 - p1) < 70) again();
      return num({ prompt: (up ? 'A bubble of dry air leaves hot ground at ' + a1C(t1) + ' and ' + p1 + ' hPa. It rises without forming cloud and without exchanging heat. At what pressure has it cooled to ' : 'Behind a cold front dry air at ' + a1C(t1) + ' and ' + p1 + ' hPa sinks so fast that it exchanges no heat. At what pressure has it warmed to ') + a1C(t2) +
          '? Use ' + a1Poisson + '. Answer in hPa, to the nearest whole number.',
        answer: p2, dp: 0, tol: 1, unit: 'hPa', hints: ['Its potential temperature is the same at both pressures, so the ratio of the temperatures gives the ratio of the pressures.', tex('\\dfrac{p_2}{p_1} = \\left(\\dfrac{T_2}{T_1}\\right)^{1/0.286}') + ', with both temperatures in kelvins. Keep four decimals of their ratio.'],
        why: tex('p_2 = ' + p1 + ' \\times \\left(\\dfrac{' + fx(t2 + 273.15, 2) + '}{' + fx(t1 + 273.15, 2) + '}\\right)^{1/0.286} = ' + p1 + ' \\times ' + fx(p2 / p1, 4) + ' = ' + fx(p2, 0)) + ' hPa. The temperature in kelvins changed by ' + fx(100 * Math.abs(k - 1), 0) + '% and the pressure by ' + fx(100 * Math.abs(p2 / p1 - 1), 0) + '%, because the exponent turned round is about 3.5.',
        meta: { kind: kind, py: 'earth.solve(lambda p: (' + t1 + ' + 273.15) * (p / ' + p1 + ') ** 0.286 - (' + t2 + ' + 273.15), 100, 1100)' } });
    }
    if (kind === 'two streams') {
      const s = r.pick([['Two streams of dry air meet in a valley in the lee of a ridge, at ', 'Air from the plain upwind', 'Air from above the plain'], ['Two streams of dry air sink to the floor of a desert basin, at ', 'Air from the rim of the basin', 'Air from high above the rim']]);
      // the higher stream has the higher potential temperature, by 3 to 12 K
      const pv = r.step(920, 985, 5), pa = r.step(855, 905, 5), pb = r.step(700, 790, 5), ta = r.step(6, 20, 0.5), tb0 = Math.round(2 * ((a1Theta(ta, pa) + r.int(3, 12)) * Math.pow(pb / 1000, 0.286) - 273.15)) / 2;
      const A = [[s[1], pa, ta], [s[2], pb, tb0]].map(function (x) { const th = a1Theta(x[2], x[1]), f = Math.pow(pv / 1000, 0.286); a1Same(th * f - 273.15, roundTo(th, 1) * f - 273.15, 1); return x.concat([th, th * f - 273.15]); });
      if (ta - tb0 < 1) again();
      return tb({ prompt: s[0] + pv + ' hPa. On the way neither has exchanged heat or formed cloud. The table says where each stream began. Use ' + a1Poisson + '. Fill in the potential temperatures in kelvins and the temperatures on arrival at ' + pv + ' hPa in °C, all to one decimal place.',
        header: ['Stream', 'Pressure at the start (hPa)', 'Temperature at the start (°C)', 'Potential temperature (K)', 'Temperature on arrival (°C)'],
        rows: A.map(function (x) { return [x[0], String(x[1]), fx(x[2], 1).replace('-', '−'), a1Cell(x[3], 1, 0.1), a1Cell(x[4], 1, 0.1)]; }),
        hints: ['Find the potential temperature of each stream first. It stays the same all the way.', 'On arrival ' + tex('T = \\theta\\,(p/1000)^{0.286}') + '; take away 273.15 at the end. Keep four decimals of each power.'],
        why: A.map(function (x) { return x[0] + ': ' + tex('\\theta = ' + fx(x[2] + 273.15, 2) + ' \\times (1000/' + x[1] + ')^{0.286} = ' + fx(x[3], 1)) + ' K, and ' + tex('T = ' + fx(x[3], 1) + ' \\times ' + fx(pv / 1000, 3) + '^{0.286} = ' + fx(x[4] + 273.15, 1)) + ' K, or ' + a1C(x[4]) + '. '; }).join('') +
          'The higher stream started ' + fx(ta - tb0, 1) + ' °C colder and arrives ' + fx(roundTo(A[1][4], 1) - roundTo(A[0][4], 1), 1) + ' °C warmer.',
        meta: { kind: kind, py: '[v for p, t in [(' + pa + ', ' + ta + '), (' + pb + ', ' + tb0 + ')] for v in ((t + 273.15) / (p / 1000) ** 0.286, (t + 273.15) * (' + pv + ' / p) ** 0.286 - 273.15)]' } });
    }
    const high = r.int(0, 1) === 1;
    // the right one first; then the picks by the thermometer, by the lowest pressure and by the highest pressure
    const S = high ? [[r.step(-10, -2, 1), r.step(480, 550, 10)], [r.step(29, 36, 1), r.step(910, 960, 10)], [r.step(-56, -48, 1), r.step(280, 330, 10)], [r.step(12, 22, 1), r.step(1012, 1030, 2)]]
      : [[r.step(-22, -12, 1), r.step(930, 980, 10)], [r.step(-58, -50, 1), r.step(290, 340, 10)], [r.step(-47, -40, 1), r.step(200, 250, 10)], [r.step(-5, 4, 1), r.step(1014, 1034, 2)]];
    const th = S.map(function (s) { return a1Theta(s[0], s[1]); }), text = function (s) { return a1C(s[0], 0) + ' at ' + s[1] + ' hPa'; };
    if (th.slice(1).some(function (x) { return high ? x > th[0] - 4 : x < th[0] + 4; })) again();
    return mc(r, { prompt: 'Four samples of dry air were taken on different days and at different heights. Suppose each is brought to 1000 hPa without any exchange of heat. Which one arrives the ' + (high ? 'warmest' : 'coldest') + '? Use ' + tex('\\theta = T(1000/p)^{0.286}') + ', with ' + tex('p') + ' in hPa and temperatures in kelvins (' + a1Zero + ').',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['A thermometer compares air at different pressures. That is not a fair comparison.', 'Work out the potential temperature of each sample.'],
      why: 'The potential temperatures are ' + th.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 0) + ' K for the air at ' + S[i][1] + ' hPa'; }).join(', ') + '. ' +
        (high ? 'The thermometer reads highest at ' + S[1][1] + ' hPa, but that air has little compression ahead of it.' : 'The thermometer reads lowest at ' + S[1][1] + ' hPa, but that air has a long compression ahead of it.'),
      meta: { kind: kind } });
  };

  // surfaces in a room, from the coldest to the warmest: [where, temperature of the air, [surface, its temperature] three times]
  const a1Rooms = [
    ['a kitchen', [20, 24, 1], [['the cold-water pipe', [6, 9, 0.5]], ['the window', [11, 13.5, 0.5]], ['the outer wall', [15.5, 18, 0.5]]]],
    ['a cellar', [15, 18, 1], [['the water main', [5, 7, 0.5]], ['the stone floor', [9, 11, 0.5]], ['the brick wall', [12.5, 14, 0.5]]]],
    ['a greenhouse at dawn', [16, 20, 1], [['the metal frame', [4, 7, 0.5]], ['the glass', [8.5, 10.5, 0.5]], ['the leaves', [12.5, 14.5, 0.5]]]]
  ];
  G['A1-05'] = function (r) {
    const kind = r.pick(['saturation', 'slope', 'boiling', 'two waters', 'where water condenses']);
    if (kind === 'saturation') {
      const s = r.pick([['a mountain lake whose surface is at ', [3, 14, 0.5]], ['wet leaves in a forest at ', [15, 29, 0.5]], ['the wet skin of a swimmer at ', [28, 34, 0.5]], ['supercooled drops in a winter cloud at ', [-16, -3, 0.5]]]), t = r.step.apply(null, s[1]), e = E().satVapor(t), dp = e < 10 ? 2 : 1, x = 17.67 * t / (t + 243.5);
      return num({ prompt: 'What is the saturation vapor pressure over ' + s[0] + a1C(t) + '? Use Bolton\'s formula for liquid water, ' + a1Bolton + '. Answer in hPa to ' + (dp === 2 ? 'two decimal places' : 'one decimal place') + '.',
        answer: e, dp: dp, unit: 'hPa', hints: ['This formula takes degrees Celsius, not kelvins.', 'Work out the fraction first. It has no unit' + (t < 0 ? ', and it is negative here.' : '.')],
        why: tex('\\dfrac{17.67 \\times ' + a1P(t, 1) + '}{' + fx(t, 1) + ' + 243.5} = ' + fx(x, 4)) + ' and ' + tex('e_\\mathrm{s} = 6.112\\,e^{' + fx(x, 4) + '} = ' + fx(e, dp)) + ' hPa. ' +
          (t < 0 ? 'Over ice at the same temperature it would be lower, because ice holds its molecules more tightly.' : 'The temperature of the water sets this value; the pressure of the air above it hardly matters.'),
        meta: { kind: kind, py: 'earth.saturation_vapor_pressure(' + t + ')' } });
    }
    if (kind === 'slope') {
      const s = r.pick(['At the surface of a pond, at ', 'On the wet cloth around a thermometer bulb, at ', 'Inside a cloud, at ']), t = s.indexOf('cloud') > 0 ? r.step(-6, 12, 0.5) : r.step(5, 33, 0.5), T = t + 273.15, e = roundTo(E().satVapor(t), 2), d = 2.5e6 * e / (461.5 * T * T);
      return num({ prompt: s + a1C(t) + ' (' + fx(T, 2) + ' K), the saturation vapor pressure over water is ' + fx(e, 2) + ' hPa. Use the Clausius–Clapeyron equation with ' + tex('L_\\mathrm{v} = 2.50\\times10^{6}') + ' J/kg and ' + tex('R_\\mathrm{v} = 461.5\\ \\mathrm{J\\,kg^{-1}K^{-1}}') +
          '. How steeply does the saturation vapor pressure rise with temperature there? Answer in hPa per °C, to three significant figures.',
        answer: d, sf: 3, unit: 'hPa/°C', hints: ['The slope is wanted, not a new vapor pressure. Its size depends on the vapor pressure itself.', tex('\\dfrac{de_\\mathrm{s}}{dT} = \\dfrac{L_\\mathrm{v}\\,e_\\mathrm{s}}{R_\\mathrm{v}T^2}') + ', with the temperature in kelvins.'],
        why: tex('\\dfrac{2.50\\times10^{6} \\times ' + fx(e, 2) + '}{461.5 \\times ' + fx(T, 2) + '^2} = ' + tsg(d, 3)) + ' hPa per °C. That is ' + fx(100 * d / e, 1) + '% of the vapor pressure for each degree.',
        meta: { kind: kind, py: '(' + e + ' * math.exp(2.5e6 / 461.5 * (1 / ' + fx(T, 2) + ' - 1 / ' + fx(T + 0.01, 2) + ')) - ' + e + ' * math.exp(2.5e6 / 461.5 * (1 / ' + fx(T, 2) + ' - 1 / ' + fx(T - 0.01, 2) + '))) / 0.02' } });
    }
    if (kind === 'boiling') {
      const s = r.pick([['A pressure cooker holds its contents at ', [1650, 2050, 10], ' in the cooker'], ['A food plant thickens fruit juice in a vacuum pan at ', [260, 480, 10], ' in the pan'], ['At a research camp high on an ice cap the pressure of the air is ', [560, 700, 5], ' at the camp']]), p = r.step.apply(null, s[1]);
      const x = Math.log(p / 1013.25), inv = 1 / 373.15 - 461.5 / 2.26e6 * x, t = 1 / inv - 273.15;
      return num({ prompt: s[0] + p + ' hPa. Water boils at 100.0 °C (373.15 K) when the pressure is 1013.25 hPa. Use the Clausius–Clapeyron equation with a constant ' + tex('L_\\mathrm{v} = 2.26\\times10^{6}') + ' J/kg, the value near the boiling point, with ' + tex('R_\\mathrm{v} = 461.5\\ \\mathrm{J\\,kg^{-1}K^{-1}}') + ' and with ' + a1Zero +
          '. At what temperature does water boil' + s[2] + '? Answer in °C to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['Water boils when its saturation vapor pressure equals the pressure around it.', 'Integrated, the equation reads ' + tex('\\ln\\dfrac{e_2}{e_1} = \\dfrac{L_\\mathrm{v}}{R_\\mathrm{v}}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)') + '. Solve it for ' + tex('1/T_2') + ' and keep all the digits.'],
        why: tex('\\ln(' + p + '/1013.25) = ' + fx(x, 4)) + ', so ' + tex('\\dfrac{1}{T_2} = \\dfrac{1}{373.15} - \\dfrac{461.5}{2.26\\times10^{6}} \\times ' + a1P(x, 4) + ' = ' + fx(inv, 7)) + ' per kelvin and ' + tex('T_2 = ' + fx(t + 273.15, 1)) + ' K, or ' + fx(t, 1) + ' °C. ' +
          (t > 100 ? 'Food cooks faster there because the water is hotter, not because it boils harder.' : p < 500 ? 'At so low a temperature the juice thickens without a cooked taste.' : 'However hard it boils there, the water gets no hotter than this.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: 1013.25 * math.exp(2.26e6 / 461.5 * (1 / 373.15 - 1 / T)) - ' + p + ', 280, 440) - 273.15' } });
    }
    if (kind === 'two waters') {
      const s = r.pick([[['A polar sea', [0, 5, 0.5]], ['A tropical sea', [25, 29, 0.5]]], [['A mountain lake', [4, 9, 0.5]], ['A fish pond in the lowlands', [20, 25, 0.5]]]]), dt = r.pick([2, 2.5, 3, 4]);
      const A = s.map(function (x) { const t = r.step.apply(null, x[1]), e1 = roundTo(E().satVapor(t), 2), e2 = E().satVapor(t + dt); a1Same(100 * (e2 / e1 - 1), 100 * (roundTo(e2, 2) / e1 - 1), 0); return { name: x[0], t: t, e1: e1, e2: e2, up: 100 * (e2 / e1 - 1) }; });
      if (fx(A[0].up, 0) === fx(A[1].up, 0)) again();
      return tb({ prompt: 'Two bodies of water warm by the same ' + fx(dt, 1) + ' °C. Use Bolton\'s formula, ' + a1Bolton + '. Fill in the saturation vapor pressure at each surface after the warming, in hPa to two decimal places, and its rise in percent, to the nearest whole number.',
        header: ['Water', 'Before (°C)', 'After (°C)', tex('e_\\mathrm{s}') + ' before (hPa)', tex('e_\\mathrm{s}') + ' after (hPa)', 'Rise (%)'],
        rows: A.map(function (a) { return [a.name, fx(a.t, 1), fx(a.t + dt, 1), fx(a.e1, 2), a1Cell(a.e2, 2, 0.01), a1Cell(a.up, 0)]; }),
        hints: ['Put the new temperature of each surface into the formula, in degrees Celsius. Keep four decimals of the exponent.', 'The rise in percent is 100 times the change, divided by the value before.'],
        why: A.map(function (a) { return a.name + ': ' + tex('6.112\\,\\exp(17.67 \\times ' + fx(a.t + dt, 1) + '/' + fx(a.t + dt + 243.5, 1) + ') = ' + fx(a.e2, 2)) + ' hPa, a rise of ' + fx(a.up, 0) + '%. '; }).join('') +
          'The cold water gains more in percent; the warm water gains more in hectopascals, ' + fx(A[1].e2 - A[1].e1, 1) + ' against ' + fx(A[0].e2 - A[0].e1, 1) + '.',
        meta: { kind: kind, py: '[v for t, e in [(' + A[0].t + ', ' + A[0].e1 + '), (' + A[1].t + ', ' + A[1].e1 + ')] for n in [earth.saturation_vapor_pressure(t + ' + dt + ')] for v in (n, 100 * (n - e) / e)]' } });
    }
    const s = r.pick(a1Rooms), ta = r.step.apply(null, s[1]), ts = s[2].map(function (x) { return r.step.apply(null, x[1]); }), es = ts.map(function (t) { return E().satVapor(t); }), air = E().satVapor(ta), n = r.pick([0, 1, 1, 2, 2, 3]);
    const lo = n === 0 ? es[0] - 2.5 : es[n - 1], hi = n === 3 ? air : es[n], e = roundTo(lo + r.step(0.2, 0.8, 0.1) * (hi - lo), 1), name = s[2].map(function (x) { return x[0]; });
    if (es.some(function (x) { return Math.abs(e / x - 1) < 0.05; }) || e > 0.95 * air) again();
    const all = ['On none of the three', 'Only on ' + name[0], 'On ' + name[0] + ' and on ' + name[1], 'On all three'];
    return mc(r, { prompt: 'The air in ' + s[0] + ' is at ' + a1C(ta, 0) + ' and has a vapor pressure of ' + fx(e, 1) + ' hPa. There ' + name[0] + ' is at ' + a1C(ts[0]) + ', ' + name[1] + ' at ' + a1C(ts[1]) + ' and ' + name[2] + ' at ' + a1C(ts[2]) + '. Use Bolton\'s formula, ' + a1Bolton + '. Where does water condense?',
      right: all[n], wrong: all.filter(function (_, i) { return i !== n; }),
      hints: ['Air that touches a surface takes on its temperature. What matters is whether that air then has more vapor than the surface is in balance with.', 'Work out the saturation vapor pressure at the temperature of each surface and compare it with the vapor pressure of the air.'],
      why: 'Saturation is at ' + fx(es[0], 1) + ' hPa on ' + name[0] + ', ' + fx(es[1], 1) + ' hPa on ' + name[1] + ' and ' + fx(es[2], 1) + ' hPa on ' + name[2] + '. Water collects where the ' + fx(e, 1) + ' hPa in the air is more than that. ' +
        (n === 0 ? 'Being colder than the air is not enough to make a surface wet.' : 'At its own temperature the air would need ' + fx(air, 1) + ' hPa to be saturated, but that does not keep ' + ['', 'the coldest surface', 'the two coldest surfaces', 'these colder surfaces'][n] + ' dry.'),
      meta: { kind: kind } });
  };

  // where the moisture is measured: [words, pressure in hPa, temperature in °C, relative humidity in percent]
  const a1Moist = [
    ['In a cloud forest', [780, 860, 1], [13, 20, 0.5], [86, 99, 1]],
    ['At a desert airstrip', [900, 960, 1], [30, 40, 0.5], [8, 22, 1]],
    ['On a ferry at sea', [1002, 1022, 1], [16, 27, 0.5], [68, 92, 1]],
    ['At a hut below a glacier', [690, 760, 1], [2, 12, 0.5], [40, 95, 1]]
  ];
  const a1Dew = tex('T_\\mathrm{d} = \\dfrac{243.5\\,x}{17.67 - x}') + ' (in °C) with ' + tex('x = \\ln\\dfrac{e}{6.112\\ \\mathrm{hPa}}');
  G['A1-06'] = function (r) {
    const kind = r.pick(['mixing ratio', 'cloud base', 'condensation pressure', 'one day', 'most or least vapor']);
    if (kind === 'mixing ratio') {
      const s = r.pick(a1Moist), p = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), rh = r.step.apply(null, s[3]), es = roundTo(E().satVapor(t), 2), e = rh / 100 * es, w = 622 * e / (p - e), rough = 622 * e / p;
      return num({ prompt: s[0] + ' the pressure is ' + p + ' hPa, the temperature ' + a1C(t) + ' and the relative humidity ' + rh + '%. The saturation vapor pressure at ' + a1C(t) + ' is ' + fx(es, 2) + ' hPa. Use ' + tex('w = \\dfrac{0.622\\,e}{p - e}') + '. What is the mixing ratio of the air? Answer in g/kg to one decimal place.',
        answer: w, dp: 1, unit: 'g/kg', hints: ['The formula needs the vapor pressure of the air itself. The relative humidity says what share of the saturation value that is.', 'The formula gives kg/kg. Multiply by 1000 at the end.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es, 2) + ' = ' + fx(e, 2)) + ' hPa, and ' + tex('w = \\dfrac{0.622 \\times ' + fx(e, 2) + '}{' + p + ' - ' + fx(e, 2) + '} = ' + fx(w / 1000, 5)) + ' kg/kg, or ' + fx(w, 1) + ' g/kg. ' +
          (fx(rough, 1) !== fx(w, 1) ? 'Dividing by the whole pressure in place of ' + tex('p - e') + ' would give ' + fx(rough, 1) + ' g/kg.' : 'With so little vapor, dividing by the whole pressure would give the same figure.'),
        meta: { kind: kind, py: 'earth.mixing_ratio(' + rh + ' * ' + es + ' / 100, ' + p + ')' } });
    }
    if (kind === 'cloud base') {
      const where = r.pick(['an airfield', 'a vineyard', 'a camp of balloon pilots']), H = r.step(40, 1180, 10), t = r.step(18, 34, 0.5), rh = r.int(28, 72), es = roundTo(E().satVapor(t), 2), e = rh / 100 * es, x = Math.log(e / 6.112), td = 243.5 * x / (17.67 - x), up = 125 * (t - td), z = H + up;
      if (up < 600 || up > 2900 || td < 1 || td > 25) again();
      const up2 = 125 * (t - roundTo(td, 2));
      if (fx((H + up2) / 10, 0) !== fx(z / 10, 0)) again();
      if ([-0.01, 0, 0.01].some(function (e) { return Math.abs(roundTo((H + 125 * (t - roundTo(td + e, 1))) / 10, 0) * 10 - z) > 9.9; })) again();       // a dew point rounded to one decimal must still do
      return num({ prompt: 'On a sunny afternoon ' + where + ' ' + a1N(H) + ' m above sea level reports ' + a1C(t) + ' and a relative humidity of ' + rh + '%. The saturation vapor pressure at ' + a1C(t) + ' is ' + fx(es, 2) + ' hPa. Use ' + a1Dew + ', and allow 125 m of lift for each degree between temperature and dew point. How high above sea level are the bases of the cumulus clouds that form over the place? Answer in meters, to the nearest 10 m.',
        answer: z, dp: 0, tol: 10, unit: 'm', hints: ['Three steps: the vapor pressure from the relative humidity, the dew point from the vapor pressure, the height from the gap between temperature and dew point.', 'The 125 m for each degree count from the place where the air was measured. Keep the dew point to two decimals.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es, 2) + ' = ' + fx(e, 2)) + ' hPa, ' + tex('x = ' + fx(x, 4)) + ' and ' + tex('T_\\mathrm{d} = ' + fx(td, 2) + '\\,^\\circ\\mathrm{C}') + '. The bases form ' + tex('125 \\times (' + fx(t, 1) + ' - ' + fx(td, 2) + ') = ' + a1M(roundTo(up2, 0))) + ' m above the ground. With the ' + a1N(H) + ' m of the ground itself that makes ' + a1N(roundTo(z / 10, 0) * 10) + ' m above sea level, to the nearest 10 m.' +
          (H >= 200 ? ' A pilot who forgot the height of the ground would look for them ' + a1N(H) + ' m too low.' : ' The rule assumes that the rising air is as moist as the air at the instrument.'),
        meta: { kind: kind, py: H + ' + earth.cloud_base(' + t + ', earth.dew_point(' + rh + ' * ' + es + ' / 100))' } });
    }
    if (kind === 'condensation pressure') {
      const where = r.pick(['Air over a field of sugar cane', 'Air in an upland valley', 'Air beside a reservoir']), upland = where.indexOf('upland') > 0, p = upland ? r.int(860, 930) : r.int(975, 1015), t = upland ? r.step(12, 27, 0.5) : r.step(20, 34, 0.5), td = roundTo(t - r.step(3, 15, 0.5), 1);
      if (td < -2 || td > (upland ? 20 : 26)) again();
      const T = t + 273.15, D = td + 273.15, a = 1 / (D - 56), b = Math.log(T / D) / 800, TL = 1 / (a + b) + 56, pl = p * Math.pow(TL / T, 3.5);
      if (Math.abs(Math.round(p * Math.pow(roundTo(TL, 1) / T, 3.5)) - pl) > 0.95) again();             // and so must a temperature rounded to one decimal
      return num({ prompt: where + ' has a pressure of ' + p + ' hPa, a temperature of ' + a1C(t) + ' and a dew point of ' + a1C(td) + '. Use Bolton\'s formula for the temperature at the condensation level, ' + tex('T_\\mathrm{L} = \\dfrac{1}{\\frac{1}{T_\\mathrm{d} - 56} + \\frac{\\ln(T/T_\\mathrm{d})}{800}} + 56') + ', and then ' + tex('p_\\mathrm{L} = p\\,(T_\\mathrm{L}/T)^{3.50}') +
          ', with all temperatures in kelvins (' + a1Zero + '). At what pressure does cloud form when this air is lifted? Answer in hPa, to the nearest whole number.',
        answer: pl, dp: 0, tol: 1, unit: 'hPa', hints: ['The air is not saturated yet. It cools as it is lifted until it reaches its condensation level.', 'Find the two small fractions in the denominator first and keep five figures of each. An error of 0.1 K in ' + tex('T_\\mathrm{L}') + ' moves the pressure by about 1 hPa.'],
        why: tex('\\dfrac{1}{' + fx(D - 56, 2) + '} + \\dfrac{\\ln(' + fx(T, 2) + '/' + fx(D, 2) + ')}{800} = ' + fx(a, 7) + ' + ' + fx(b, 7) + ' = ' + fx(roundTo(a, 7) + roundTo(b, 7), 7)) + ', so ' + tex('T_\\mathrm{L} = ' + fx(TL, 2)) + ' K and ' + tex('p_\\mathrm{L} = ' + p + ' \\times (' + fx(TL, 2) + '/' + fx(T, 2) + ')^{3.50} = ' + fx(pl, 0)) +
          ' hPa. By the rule of 125 m for each degree between temperature and dew point this level lies ' + a1N(roundTo(12.5 * (t - td), 0) * 10) + ' m up.',
        meta: { kind: kind, py: 'earth.lcl(' + t + ', ' + td + ', ' + p + ')[0]' } });
    }
    if (kind === 'one day') {
      const where = r.pick(['At a wind farm', 'On a fairground', 'At a quarry']), td = r.step(2, 18, 0.2), t1 = roundTo(td + r.step(0.8, 3.2, 0.4), 1), t2 = roundTo(t1 + r.step(8, 16, 0.4), 1), e = E().satVapor(td), R = function (t) { return 100 * e / E().satVapor(t); };
      return tb({ prompt: where + ' the dew point stays at ' + a1C(td) + ' from sunrise to the middle of the afternoon while the sun warms the air. Use Bolton\'s formula, ' + a1Bolton + ', and allow 125 m of lift for each degree between temperature and dew point. Fill in the relative humidity to the nearest whole percent and the height of the condensation level above the ground to the nearest meter.',
        header: ['Time', 'Temperature (°C)', 'Relative humidity (%)', 'Condensation level (m)'],
        rows: [['Sunrise', fx(t1, 1), a1Cell(R(t1), 0), a1Cell(125 * (t1 - td), 0)], ['Middle of the afternoon', fx(t2, 1), a1Cell(R(t2), 0), a1Cell(125 * (t2 - td), 0)]],
        hints: ['The vapor pressure of the air is the saturation value at its dew point.', 'Relative humidity is 100 times that vapor pressure over the saturation value at the temperature of the air.'],
        why: 'The vapor pressure is ' + tex('e_\\mathrm{s}(' + fx(td, 1) + ') = ' + fx(e, 2)) + ' hPa all day. At sunrise ' + tex('100 \\times ' + fx(e, 2) + '/' + fx(E().satVapor(t1), 2) + ' = ' + fx(R(t1), 0)) + '% and ' + tex('125 \\times ' + fx(t1 - td, 1) + ' = ' + fx(125 * (t1 - td), 0)) + ' m. In the afternoon ' +
          tex('100 \\times ' + fx(e, 2) + '/' + fx(E().satVapor(t2), 2) + ' = ' + fx(R(t2), 0)) + '% and ' + tex('125 \\times ' + fx(t2 - td, 1) + ' = ' + a1M(roundTo(125 * (t2 - td), 0))) + ' m. The relative humidity fell although no vapor was lost.',
        meta: { kind: kind, py: '[v for t in (' + t1 + ', ' + t2 + ') for v in (earth.relative_humidity(t, ' + td + '), earth.cloud_base(t, ' + td + '))]' } });
    }
    const most = r.int(0, 1) === 1;
    // [temperature, relative humidity]: the right one first; then the picks by the highest (or lowest) relative humidity, by the heat, and a mild one
    const S = most ? [[r.int(25, 31), r.int(55, 70)], [r.int(4, 11), r.int(93, 99)], [r.int(37, 43), r.int(8, 18)], [r.int(17, 22), r.int(75, 88)]]
      : [[r.int(-6, 3), r.int(90, 98)], [r.int(36, 43), r.int(10, 18)], [r.int(9, 14), r.int(70, 85)], [r.int(20, 27), r.int(38, 55)]];
    const sat = S.map(function (s) { return roundTo(E().satVapor(s[0]), 1); }), e = S.map(function (s, i) { return s[1] / 100 * sat[i]; }), text = function (s) { return a1C(s[0], 0) + ' with a relative humidity of ' + s[1] + '%'; };
    if (e.slice(1).some(function (x) { return most ? x > 0.88 * e[0] : x < 1.15 * e[0]; })) again();
    return mc(r, { prompt: 'Four places report at the same hour, all at a pressure near 1000 hPa. Bolton\'s formula gives saturation vapor pressures of ' + [0, 1, 2, 3].sort(function (a, b) { return S[a][0] - S[b][0]; }).map(function (i, k) { return (k === 3 ? 'and ' : '') + fx(sat[i], 1) + ' hPa at ' + a1C(S[i][0], 0); }).join(', ') +
        '. In which place does each kilogram of air carry the ' + (most ? 'most' : 'least') + ' water vapor?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Relative humidity compares the air with its own saturation value, and that value is different in each place.', 'Find the vapor pressure in each place. At one pressure the mixing ratio follows it.'],
      why: 'The vapor pressures are ' + e.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1) + ' hPa at ' + a1C(S[i][0], 0); }).join(', ') + '. ' +
        (most ? 'The air with the highest relative humidity, at ' + a1C(S[1][0], 0) + ', is close to saturation, but saturation there is only ' + fx(sat[1], 1) + ' hPa.' : 'The air nearest to saturation has the least vapor, and the air with the lowest relative humidity has ' + fx(e[1] / e[0], 1) + ' times as much.'),
      meta: { kind: kind } });
  };

  // stable layers: [words, mean potential temperature in K, its rise in K per km]
  const a1Layers = [
    ['a layer in the middle of the troposphere', [296, 318, 1], [2, 6, 0.1]],
    ['an inversion over a cold lake', [280, 294, 1], [12, 40, 1]],
    ['the lower stratosphere', [350, 420, 2], [14, 26, 0.5]]
  ];
  G['A1-09'] = function (r) {
    const kind = r.pick(['frequency', 'period', 'gradient from the period', 'two layers', 'on or back']);
    if (kind === 'frequency') {
      const s = r.pick(a1Layers), th = r.step.apply(null, s[1]), q = r.step.apply(null, s[2]), n = Math.sqrt(9.81 / th * q / 1000);
      return num({ prompt: 'In ' + s[0] + ' the potential temperature averages ' + th + ' K and rises by ' + fx(q, 1) + ' K for each kilometer of height. Use ' + a1Grav + '. What is the Brunt–Väisälä frequency of the layer? Answer in s⁻¹ to three significant figures.',
        answer: n, sf: 3, unit: 's⁻¹', hints: ['The gradient has to be in kelvins per meter.', tex('N = \\sqrt{\\dfrac{g}{\\theta}\\,\\dfrac{d\\theta}{dz}}') + '.'],
        why: tex('N = \\sqrt{\\dfrac{9.81}{' + th + '} \\times ' + fx(q / 1000, 4) + '} = ' + tsg(n, 3)) + ' s⁻¹. This is an angle in radians for each second, not a number of swings: one swing takes ' + tex('2\\pi/N') + ', here ' + fx(2 * Math.PI / n / 60, 1) + ' minutes.',
        meta: { kind: kind, py: 'earth.brunt_vaisala(' + th + ', ' + q + ' / 1000) * math.sqrt(9.81 / earth.g)' } });
    }
    if (kind === 'period') {
      const inv = r.int(0, 3) === 0, g = inv ? -r.step(2, 14, 0.5) : r.step(3.5, 8.8, 0.1), t = inv ? r.step(-8, 14, 0.5) : r.step(-42, 12, 0.5), T = t + 273.15, n2 = 9.81 / T * (0.00977 - g / 1000), P = 2 * Math.PI / Math.sqrt(n2) / 60;
      return num({ prompt: r.pick(['A sounding shows a layer near ', 'An aircraft climbs through a layer near ']) + a1C(t) + ' in which the temperature ' + (inv ? 'rises with height by ' : 'falls with height by ') + fx(Math.abs(g), 1) + ' °C per km. A parcel of unsaturated air in it is pushed up a little and let go. Use ' + a1Grav + ', ' + tex('\\Gamma_\\mathrm{d} = 0.00977') + ' K/m and ' + a1Zero +
          '. By parcel theory, how long does one full swing take? Answer in minutes to one decimal place.',
        answer: P, dp: 1, tol: 0.1, unit: 'min', hints: ['Count the lapse rate ' + tex('\\gamma') + ' positive when temperature falls with height, and write it in K/m.', tex('N^2 = \\dfrac{g}{T}\\,(\\Gamma_\\mathrm{d} - \\gamma)') + ', and one swing takes ' + tex('2\\pi/N') + ' seconds.'],
        why: tex('N^2 = \\dfrac{9.81}{' + fx(T, 2) + '} \\times (0.00977 - ' + a1P(g / 1000, 4) + ') = ' + tsg(n2, 4)) + ' s⁻², so ' + tex('N = ' + tsg(Math.sqrt(n2), 4)) + ' s⁻¹ and ' + tex('2\\pi/N = ' + fx(60 * P, 0)) + ' s, or ' + fx(P, 1) + ' minutes. ' +
          (inv ? 'An inversion pushes the parcel back hard, so the swing is short.' : g > 7.8 ? 'The layer is close to neutral, so the push back is weak and the swing is slow.' : 'A real parcel has to move other air out of its way and swings more slowly than this.'),
        meta: { kind: kind, py: '2 * math.pi * math.sqrt((' + t + ' + 273.15) / (9.81 * (0.00977 - (' + g + ') / 1000))) / 60' } });
    }
    if (kind === 'gradient from the period') {
      const s = r.pick([['A thin layer of smoke lies over a calm valley. Once disturbed, it rises and falls every ', 284, 300], ['The top of a bank of haze over a cold sea is disturbed by a passing gust and then rises and falls every ', 276, 288], ['A small balloon drifts with the air a few kilometers up. After a disturbance the air carries it up and down once every ', 300, 318]]);
      const P = r.step(5.6, 14, 0.2), th = r.int(s[1], s[2]), n = 2 * Math.PI / (60 * P), q = 1000 * th * n * n / 9.81;
      return num({ prompt: s[0] + fx(P, 1) + ' minutes. The potential temperature of the air there averages ' + th + ' K. Use ' + a1Grav + ' and treat the motion as a simple buoyancy oscillation. By how much does the potential temperature rise with height? Answer in K per km to one decimal place.',
        answer: q, dp: 1, tol: 0.1, unit: 'K/km', hints: ['The period gives the Brunt–Väisälä frequency: ' + tex('N = 2\\pi') + ' divided by the period in seconds.', 'Then ' + tex('\\dfrac{d\\theta}{dz} = \\dfrac{\\theta N^2}{g}') + ' in K/m.'],
        why: tex('N = \\dfrac{2\\pi}{' + fx(60 * P, 0) + '} = ' + tsg(n, 4)) + ' s⁻¹ and ' + tex('\\dfrac{d\\theta}{dz} = \\dfrac{' + th + ' \\times ' + fx(n, 5) + '^2}{9.81} = ' + fx(q / 1000, 5)) + ' K/m, or ' + fx(q, 1) + ' K per km. Half this period would take four times the gradient.',
        meta: { kind: kind, py: 'earth.solve(lambda G: 2 * math.pi / math.sqrt(9.81 / ' + th + ' * G / 1000) - 60 * ' + P + ', 0.01, 200)' } });
    }
    if (kind === 'two layers') {
      // the lower layer: [name, lapse rate in °C per km, thickness in m, temperature at the bottom in °C]; the upper one is colder all through
      const s = r.pick([['Near the ground on a clear night', [-12, -2, 0.2], 500, [-4, 12, 0.5]], ['Sinking air under a high', [-6, 3, 0.2], 1000, [-2, 12, 0.5]], ['Over a field of snow', [-9, -1, 0.2], 500, [-18, -4, 0.5]]]);
      const layer = function (name, g, h, b) { const top = roundTo(b - g * h / 1000, 1), m = (b + top) / 2 + 273.15, n2 = 9.81 / m * (9.77 - g) / 1000; return { name: name, g: g, h: h, b: b, top: top, m: m, n2: n2, P: 2 * Math.PI / Math.sqrt(n2) / 60 }; };
      const low = layer(s[0], r.step.apply(null, s[1]), s[2], r.step.apply(null, s[3])), A = [low, layer('Higher up', r.step(4, 8.4, 0.2), r.pick([1000, 2000]), Math.round(2 * (low.top - r.step(3, 9, 0.5))) / 2)];
      if (Math.abs(A[0].g) < 0.3) again();
      return tb({ prompt: 'A balloon measures the temperature at the bottom and at the top of two layers of unsaturated air. Count the lapse rate ' + tex('\\gamma') + ' positive when temperature falls with height. Use ' + tex('N^2 = \\dfrac{g}{T}\\,(\\Gamma_\\mathrm{d} - \\gamma)') + ' with the mean temperature of each layer in kelvins (' + a1Zero + '), ' + a1Grav + ' and ' + tex('\\Gamma_\\mathrm{d} = 9.77') +
          ' °C per km. Fill in each lapse rate in °C per km and the period ' + tex('2\\pi/N') + ' in minutes, all to one decimal place.',
        header: ['Layer', 'Thickness (m)', 'Bottom (°C)', 'Top (°C)', 'Lapse rate (°C per km)', 'Period (min)'],
        rows: A.map(function (a) { return [a.name, a1N(a.h), fx(a.b, 1).replace('-', '−'), fx(a.top, 1).replace('-', '−'), { v: a.g, dp: 1 }, a1Cell(a.P, 1, 0.1)]; }),
        hints: ['The lapse rate is the temperature at the bottom minus the temperature at the top, divided by the thickness in kilometers.', 'Write ' + tex('\\Gamma_\\mathrm{d} - \\gamma') + ' in K/m before you put it into the formula.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\gamma = ' + fx(a.g, 1)) + ' °C per km, ' + tex('N^2 = \\dfrac{9.81}{' + fx(a.m, 2) + '} \\times ' + fx((9.77 - a.g) / 1000, 5) + ' = ' + tsg(a.n2, 3)) + ' s⁻² and a period of ' + fx(a.P, 1) + ' minutes. '; }).join('') +
          (A[0].g < 0 ? 'The lower layer is an inversion. It is the more stable of the two and has the shorter period.' : 'The layer with the smaller lapse rate is the more stable one and has the shorter period.'),
        meta: { kind: kind, py: '[v for b, t, h in [' + A.map(function (a) { return '(' + a.b + ', ' + a.top + ', ' + a.h + ')'; }).join(', ') + '] for v in ((b - t) / h * 1000, math.pi / 30 / math.sqrt(9.81 / ((b + t) / 2 + 273.15) * (0.00977 - (b - t) / h)))]' } });
    }
    // four layers by [lapse rate in °C per km, thickness in m, temperature at the bottom]: an unstable one, the one with the greatest fall of temperature in all, one
    // that cools faster than the average atmosphere but slower than the parcel, and an inversion. The question is where a parcel goes on, or where it is pushed back hardest
    const L = [[r.step(11.6, 18, 0.4), r.pick([150, 200, 250]), r.step(26, 36, 1)], [r.step(5.8, 7.4, 0.2), r.pick([2000, 2500, 3000]), r.step(8, 20, 1)], [r.step(8, 9, 0.2), r.pick([400, 500, 600]), r.step(4, 18, 1)], [-r.step(6, 20, 1), r.pick([100, 300]), r.step(-6, 6, 1)]]
      .map(function (x) { const top = roundTo(x[2] - x[0] * x[1] / 1000, 1); return { h: x[1], b: x[2], top: top, g: 1000 * (x[2] - top) / x[1] }; });
    if (L[0].g < 11.4 || L[2].g > 9.1 || L[3].g > -3) again();
    const on = r.int(0, 1) === 1, text = function (x) { return a1C(x.b) + ' at the bottom, ' + a1C(x.top) + ' at the top, ' + a1N(x.h) + ' m thick'; };
    return mc(r, { prompt: 'Four layers of unsaturated air were measured on different days. A parcel that rises without exchanging heat or mixing cools by 9.8 °C per km. In which layer would a parcel that is nudged up a little ' + (on ? 'go on rising?' : 'be pushed back the hardest?'),
      right: text(L[on ? 0 : 3]), wrong: (on ? L.slice(1) : L.slice(0, 3)).map(text),
      hints: ['Compare how fast the surroundings cool with height with how fast the parcel does.', 'Divide each change of temperature by the thickness of the layer in kilometers.'],
      why: 'With height the temperature falls by ' + fx(L[0].g, 1) + ' °C per km in the layer ' + a1N(L[0].h) + ' m thick, by ' + fx(L[1].g, 1) + ' in the one ' + a1N(L[1].h) + ' m thick and by ' + fx(L[2].g, 1) + ' in the one ' + a1N(L[2].h) + ' m thick; in the layer ' + a1N(L[3].h) +
        ' m thick it rises. ' + (on ? 'Only where the surroundings cool faster than 9.8 °C per km does the parcel end up warmer than they are. The greatest fall in all, ' + fx(L[1].b - L[1].top, 1) + ' °C, is spread over too much height.' : 'There the parcel cools while its surroundings grow warmer, so it is soon much colder and heavier than they are.'),
      meta: { kind: kind } });
  };
