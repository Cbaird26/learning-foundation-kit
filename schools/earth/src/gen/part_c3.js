  // ---------------------------------------------------------------------------------------------------------------------
  // C3, weather and the atmosphere: pressure and thickness, humidity from Bolton's formula, cloud base and stability, the geostrophic wind
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,450 in text and 2{,}450 in math; a negative one with a true minus sign in text. Pressures in hPa take no comma.
  const c3N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c3M = function (x, d) { return c3N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  const c3Neg = function (x, d) { return x < 0 ? '(' + fx(x, d || 0) + ')' : fx(x, d || 0); };             // a negative number inside a sum
  const c3Ten = function (x) { return 10 * roundTo(x / 10, 0); };
  const c3Air = 'Use ' + tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}') + ', ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + ' and ' + tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K. ';
  const c3Hyp = 'z_2 - z_1 = \\dfrac{R_\\mathrm{d}\\overline{T}}{g}\\ln\\dfrac{p_1}{p_2}';
  // heights and what is there: the sentence, who measures, the range in m, the mean temperature of the air below in °C
  const c3High = [['A tethered balloon floats {z} m above sea level.', 'around the balloon', [400, 3500, 50], [-4, 20, 1]], ['A mountain railroad station stands {z} m above sea level.', 'at the station', [1400, 3900, 20], [-9, 14, 1]], ['An airliner cruises {z} m above sea level.', 'outside the airliner', [9600, 12000, 100], [-32, -20, 1]]];
  // layers between two pressures and the mean temperatures found in them
  const c3Layers = [[1000, 850, [-12, 22, 1]], [850, 700, [-16, 13, 1]], [700, 500, [-28, -3, 1]], [1000, 500, [-20, 11, 1]], [500, 300, [-48, -25, 1]]];
  G['C3-01'] = function (r) {
    const kind = r.pick(['pressure at a height', 'height of a pressure', 'thickness', 'mean temperature', 'stack of layers']);
    const K = function (t) { return fx(t + 273.15, 2); }, scale = function (t) { return 287 * (t + 273.15) / 9.81; };
    if (kind === 'pressure at a height') {
      const s = r.pick(c3High), z = r.step.apply(null, s[2]), p0 = r.int(998, 1032), plain = z < 5000 && r.int(0, 1) === 1, T = r.step.apply(null, s[3]), H = plain ? r.step(7.8, 8.6, 0.1) * 1000 : scale(T), p = p0 * Math.exp(-z / H);
      return num({ prompt: s[0].replace('{z}', c3N(z)) + ' The pressure at sea level below it is ' + p0 + ' hPa' + (plain ? '. Use ' + tex('p = p_0\\,e^{-z/H}') + ' with a scale height of ' + fx(H / 1000, 1) + ' km. ' : ', and the air between has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air) + 'What is the pressure ' + s[1] + '? Answer to the nearest hPa.',
        answer: p, dp: 0, tol: 1, unit: 'hPa', hints: [plain ? 'Put the height and the scale height in the same unit.' : 'Find the scale height first: ' + tex('H = R_\\mathrm{d}\\overline{T}/g') + ', with the temperature in kelvins.', plain ? 'The exponent is negative, because pressure falls with height.' : 'Then ' + tex('p = p_0\\,e^{-z/H}') + '.'],
        why: (plain ? '' : tex('H = \\dfrac{287 \\times ' + K(T) + '}{9.81} = ' + c3M(H)) + ' m, and ') + tex('p = ' + p0 + '\\,e^{-' + c3M(z) + '/' + c3M(H) + '} = ' + fx(p, 0)) + ' hPa. That is ' + fx(100 * p / p0, 0) + '% of the pressure at sea level, so ' + fx(100 * p / p0, 0) + '% of the mass of the air lies higher up.',
        meta: { kind: kind, py: plain ? p0 + ' / math.exp(' + z / 1000 + ' / ' + H / 1000 + ')' : p0 + ' * math.exp(-' + z + ' / (earth.thickness(math.e, 1, ' + T + ') * earth.GRAVITY / 9.81))' } });
    }
    if (kind === 'height of a pressure') {
      const p0 = r.int(1000, 1030), p = r.int(520, 900), T = Math.round((p > 700 ? 9 : p > 550 ? 1 : -6) + r.int(-9, 9)), z = scale(T) * Math.log(p0 / p), who = r.pick([['A weather balloon radios a pressure of ' + p + ' hPa.', 'the balloon'], ['A barometer on a glider reads ' + p + ' hPa.', 'the glider'], ['An observatory on a mountain reports a pressure of ' + p + ' hPa.', 'the observatory']]);
      return num({ prompt: who[0] + ' The pressure at sea level is ' + p0 + ' hPa, and the air between has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air + 'How high above sea level is ' + who[1] + '? Answer in meters, to the nearest 10 m.',
        answer: z, near: 10, unit: 'm', hints: ['The layer runs from sea level, where the pressure is larger, up to ' + who[1] + '.', tex(c3Hyp) + ', with ' + tex('p_1') + ' the pressure at the bottom and the temperature in kelvins.'],
        why: tex('\\dfrac{287 \\times ' + K(T) + '}{9.81} \\ln\\dfrac{' + p0 + '}{' + p + '} = ' + c3M(z)) + ' m, or ' + c3N(c3Ten(z)) + ' m. In air 10 °C warmer the same pressure would lie about ' + c3N(2870 / 9.81 * Math.log(p0 / p)) + ' m higher, because warm air fills more height.',
        meta: { kind: kind, py: 'earth.thickness(' + p0 + ', ' + p + ', ' + T + ') * earth.GRAVITY / 9.81' } });
    }
    const L = r.pick(c3Layers), T = r.step.apply(null, L[2]), dz = scale(T) * Math.log(L[0] / L[1]), one = 287 / 9.81 * Math.log(L[0] / L[1]), where = r.pick(['Over an airport by the sea', 'Over a ship at sea', 'Over a harbor town', 'Over an island']);
    if (kind === 'thickness') return num({ prompt: where + ' the layer between the ' + L[0] + ' hPa and ' + L[1] + ' hPa surfaces has a mean temperature of ' + c3N(T) + ' °C. ' + c3Air + 'How thick is the layer? Answer in meters, to the nearest 10 m.',
      answer: dz, near: 10, unit: 'm', hints: ['Turn the temperature into kelvins first.', tex(c3Hyp) + ', with the larger pressure on top in the logarithm.'],
      why: tex('\\dfrac{287 \\times ' + K(T) + '}{9.81} \\ln\\dfrac{' + L[0] + '}{' + L[1] + '} = ' + c3M(dz)) + ' m, or ' + c3N(c3Ten(dz)) + ' m. Each degree of warming would make this layer about ' + fx(one, 0) + ' m thicker.',
      meta: { kind: kind, py: 'earth.thickness(' + L[0] + ', ' + L[1] + ', ' + T + ') * earth.GRAVITY / 9.81' } });
    if (kind === 'mean temperature') {
      const thick = c3Ten(scale(T + r.step(-0.5, 0.5, 0.1)) * Math.log(L[0] / L[1])), kelvin = thick / one, t = kelvin - 273.15;
      // a learner with four-figure logarithms gets this, and must not be refused
      const t4 = 9.81 * thick / (287 * roundTo(Math.log(L[0] / L[1]), 4)) - 273.15;
      if (Math.abs(t) < 0.5 || Math.abs(roundTo(t4, 1) - t) > 0.098) again();
      return num({ prompt: where + ' the layer between the ' + L[0] + ' hPa and ' + L[1] + ' hPa surfaces is ' + c3N(thick) + ' m thick. ' + c3Air + 'What is the mean temperature of the layer? Answer in degrees Celsius, to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['Solve ' + tex(c3Hyp) + ' for the mean temperature.', 'The formula gives kelvins. Take away 273.15 at the end.'],
        why: tex('\\overline{T} = \\dfrac{9.81 \\times ' + c3M(thick) + '}{287 \\ln(' + L[0] + '/' + L[1] + ')} = ' + fx(kelvin, 2)) + ' K, and ' + tex(fx(kelvin, 2) + ' - 273.15 = ' + fx(t, 1)) + ' °C. A chart of thickness is a chart of temperature: where the layer is thinner, the air is colder.',
        meta: { kind: kind, py: thick + ' / (earth.R_DRY / 9.81 * (math.log(' + L[0] + ') - math.log(' + L[1] + '))) - 273.15' } });
    }
    const t1 = r.int(-6, 18), ts = [t1, t1 - r.int(7, 10), 0], P = [1000, 850, 700, 500]; ts[2] = ts[1] - r.int(11, 14);
    const exact = ts.map(function (t, i) { return scale(t) * Math.log(P[i] / P[i + 1]); }), step = exact.map(c3Ten), tops = [step[0], step[0] + step[1], step[0] + step[1] + step[2]];
    if (exact.some(function (x) { return Math.abs(x / 10 - Math.floor(x / 10) - 0.5) < 0.12; })) again();
    return tb({ prompt: 'Over a weather ship the pressure at sea level is exactly 1000 hPa. The table gives the mean temperature of three layers of the air above. ' + c3Air + 'Find the thickness of each layer and the height of its top above sea level, all to the nearest 10 m. Add up the rounded thicknesses.',
      header: ['Layer (hPa)', 'Mean temperature (°C)', 'Thickness (m)', 'Height of its top (m)'], rows: ts.map(function (t, i) { return [P[i] + ' to ' + P[i + 1], c3N(t), { v: step[i], dp: 0, tol: 5.1 }, { v: tops[i], dp: 0, tol: i ? 10.1 : 5.1 }]; }),
      hints: [tex(c3Hyp) + ', with the temperature in kelvins.', 'Each layer stands on the top of the one below it.'],
      why: ts.map(function (t, i) { return tex('\\dfrac{287 \\times ' + K(t) + '}{9.81} \\ln\\dfrac{' + P[i] + '}{' + P[i + 1] + '} = ' + c3M(exact[i])) + ' m'; }).join(', ') + '. Rounded and added up, the tops lie at ' + c3N(tops[0]) + ', ' + c3N(tops[1]) + ' and ' + c3N(tops[2]) + ' m. The first two layers hold the same mass of air, yet the upper one is thicker, although it is colder, because its air is under less pressure.',
      meta: { kind: kind, py: '[' + ts.map(function (t, i) { return 'round(earth.thickness(' + P[i] + ', ' + P[i + 1] + ', ' + t + ') * earth.GRAVITY / 98.1) * 10, ' + ts.slice(0, i + 1).map(function (u, k) { return 'round(earth.thickness(' + P[k] + ', ' + P[k + 1] + ', ' + u + ') * earth.GRAVITY / 98.1) * 10'; }).join(' + '); }).join(', ') + ']' } });
  };

  const c3Bolton = 'Use ' + tex('e_\\mathrm{s} = 6.112\\,\\exp\\left(\\dfrac{17.67\\,T}{T + 243.5}\\right)') + ' for the saturation vapor pressure in hPa, with ' + tex('T') + ' in °C. ';
  const c3Es = function (t) { return '6.112\\,\\exp\\left(\\dfrac{17.67 \\times ' + c3Neg(t, 1) + '}{' + fx(t, 1) + ' + 243.5}\\right)'; };
  // four kinds of air for the comparison: temperature in °C and relative humidity in percent
  const c3Kinds = [[[3, 10, 0.5], [96, 100, 1]], [[33, 41, 0.5], [12, 24, 1]], [[19, 25, 0.5], [42, 66, 1]], [[11, 16, 0.5], [76, 93, 1]]];
  G['C3-03'] = function (r) {
    const kind = r.pick(['relative humidity', 'dew point', 'mixing ratio', 'same air, new temperature', 'highest dew point']), es = E().satVapor;
    if (kind === 'relative humidity') {
      const T = r.step(-4, 38, 0.5), d = roundTo(T - r.step(1, 21, 0.5), 1), rh = 100 * es(d) / es(T);
      if (d < -14 || d > 26 || rh < 15) again();
      return num({ prompt: r.pick(['A weather station reports', 'At an airport an instrument measures']) + ' an air temperature of ' + c3N(T, 1) + ' °C and a dew point of ' + c3N(d, 1) + ' °C. ' + c3Bolton + 'What is the relative humidity? Answer to the nearest whole percent.',
        answer: rh, dp: 0, tol: 1, unit: '%', hints: ['The vapor that is in the air is given by the saturation value at the dew point.', 'Relative humidity is the vapor pressure divided by the saturation vapor pressure at the air temperature.'],
        why: tex('e = ' + c3Es(d) + ' = ' + fx(es(d), 2)) + ' hPa and ' + tex('e_\\mathrm{s} = ' + fx(es(T), 2)) + ' hPa at ' + c3N(T, 1) + ' °C, so the relative humidity is ' + tex(fx(es(d), 2) + '/' + fx(es(T), 2) + ' = ' + fx(rh, 0) + '\\%') + '. The dew point tells how much vapor there is, and the temperature how much there could be.',
        meta: { kind: kind, py: 'earth.relative_humidity(' + T + ', ' + d + ')' } });
    }
    const back = tex('T_\\mathrm{d} = \\dfrac{243.5\\,x}{17.67 - x}') + ' with ' + tex('x = \\ln\\dfrac{e}{6.112}');
    if (kind === 'dew point') {
      const inside = r.int(0, 1) === 1, T = inside ? r.step(18, 25, 0.5) : r.step(2, 27, 0.5), rh = inside ? r.int(28, 68) : r.int(25, 94), e = rh / 100 * es(T), d = E().dewPoint(e), x = Math.log(e / 6.112);
      if (d < -12 || Math.abs(d) < 0.3) again();
      return num({ prompt: (inside ? 'The air in a room is at ' : 'In the evening the air over a meadow is at ') + fx(T, 1) + ' °C, with a relative humidity of ' + rh + '%. ' + c3Bolton + 'What is the dew point? Answer in degrees Celsius, to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: '°C', hints: ['Find the vapor pressure first, from the saturation value and the relative humidity.', 'Then ask at what temperature that would be the saturation value: ' + back + '.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es(T), 3) + ' = ' + fx(e, 3)) + ' hPa. Then ' + tex('x = \\ln\\dfrac{' + fx(e, 3) + '}{6.112} = ' + fx(x, 3)) + ' and ' + tex('T_\\mathrm{d} = \\dfrac{243.5 \\times ' + c3Neg(x, 3) + '}{17.67 - ' + c3Neg(x, 3) + '} = ' + fx(d, 1)) + ' °C. ' +
          (inside ? (d > 2 ? 'Drops will form on any window that is colder than that.' : 'Only a very cold window would gather water or frost in this dry air.') : d > 0 ? 'If the grass cools to that temperature in the night, dew will form on it.' : 'If the grass cools to that temperature in the night, frost will form on it.'),
        meta: { kind: kind, py: 'earth.dew_point(' + rh + ' / 100 * earth.saturation_vapor_pressure(' + T + '))' } });
    }
    if (kind === 'mixing ratio') {
      const s = r.pick([['At a station by the sea', [1002, 1030, 1]], ['At a station on a high plain', [820, 875, 1]], ['At a mountain station', [690, 760, 1]]]), p = r.step.apply(null, s[1]), cool = p < 900 ? 9 : 0, T = r.step(8, 33, 0.5) - cool, d = roundTo(T - r.step(2, 14, 0.5), 1), e = es(d), w = 622 * e / (p - e);
      if (d < -8 || d > 26 || w < 2) again();
      return num({ prompt: s[0] + ' the pressure is ' + p + ' hPa, the air temperature ' + c3N(T, 1) + ' °C and the dew point ' + c3N(d, 1) + ' °C. ' + c3Bolton + 'The mixing ratio is ' + tex('r = \\dfrac{622\\,e}{p - e}') + ' grams of water vapor for each kilogram of dry air. What is it here? Answer in g/kg, to one decimal place.',
        answer: w, dp: 1, tol: 0.1, unit: 'g/kg', hints: ['Which of the two temperatures tells how much vapor is in the air?', 'Put the dew point into the formula to get ' + tex('e') + ', and then use the mixing ratio.'],
        why: tex('e = ' + c3Es(d) + ' = ' + fx(e, 2)) + ' hPa, and ' + tex('r = \\dfrac{622 \\times ' + fx(e, 2) + '}{' + p + ' - ' + fx(e, 2) + '} = ' + fx(w, 1)) + ' g/kg. The air temperature is not needed. With it in place of the dew point you would get the mixing ratio of saturated air at that temperature, ' + fx(622 * es(T) / (p - es(T)), 1) + ' g/kg.',
        meta: { kind: kind, py: 'earth.mixing_ratio(earth.saturation_vapor_pressure(' + d + '), ' + p + ')' } });
    }
    if (kind === 'same air, new temperature') {
      const warm = r.int(0, 1) === 1, a = warm ? r.step(-14, 9, 0.5) : r.step(20, 32, 0.5), rh = warm ? r.int(62, 96) : r.int(30, 60), b = warm ? r.step(19, 23, 0.5) : roundTo(a - r.step(4, 10, 0.5), 1), out = rh * es(a) / es(b);
      if (out > 92 || out < 10) again();
      return num({ prompt: (warm ? 'Outdoor air at ' + c3N(a, 1) + ' °C, with a relative humidity of ' + rh + '%, comes into a house and is heated to ' + fx(b, 1) + ' °C. No water is added. ' : 'On a clear evening the air over a field cools from ' + fx(a, 1) + ' °C to ' + fx(b, 1) + ' °C. It began with a relative humidity of ' + rh + '%, and no water is added or lost. ') + c3Bolton + 'What is the relative humidity afterward, if the pressure stays the same? Answer to the nearest whole percent.',
        answer: out, dp: 0, tol: 1, unit: '%', hints: ['The vapor pressure stays the same. What changes?', 'Divide the vapor pressure by the saturation value at the new temperature.'],
        why: tex('e = ' + fx(rh / 100, 2) + ' \\times ' + fx(es(a), 3) + ' = ' + fx(rh / 100 * es(a), 2)) + ' hPa before and after. At ' + fx(b, 1) + ' °C saturation is ' + fx(es(b), 2) + ' hPa, and ' + tex(fx(rh / 100 * es(a), 2) + '/' + fx(es(b), 2) + ' = ' + fx(out, 0) + '\\%') + '. ' + (warm ? 'Heating makes the air feel dry without taking any water out of it.' : 'Cooling raises the relative humidity without adding any water. At 100% fog or dew would begin.'),
        meta: { kind: kind, py: rh + ' * math.exp(17.67 * 243.5 * (' + a + ' - ' + b + ') / ((' + a + ' + 243.5) * (' + b + ' + 243.5)))' } });
    }
    // the highest dew point belongs to the largest vapor pressure; the traps are the highest temperature and the highest relative humidity
    const four = c3Kinds.map(function (k) { const T = r.step.apply(null, k[0]), h = r.step.apply(null, k[1]); return { T: T, h: h, e: h / 100 * es(T) }; }), best = four.slice().sort(function (a, b) { return b.e - a.e; });
    if (best[0].e < 1.12 * best[1].e) again();
    const say = function (q) { return 'Air at ' + fx(q.T, 1) + ' °C with a relative humidity of ' + q.h + '%'; };
    return mc(r, { prompt: 'Four stations report the temperature and the relative humidity. ' + c3Bolton + 'Which air has the highest dew point?', right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['The dew point goes with the vapor pressure, not with the relative humidity.', 'For each station multiply the saturation vapor pressure by the relative humidity.'],
      why: 'The vapor pressures are ' + four.map(function (q) { return tex(fx(q.h / 100, 2) + ' \\times ' + fx(es(q.T), 2) + ' = ' + fx(q.e, 2)) + ' hPa at ' + fx(q.T, 1) + ' °C'; }).join(', ') + '. The most vapor means the highest dew point, here ' + fx(E().dewPoint(best[0].e), 1) + ' °C. Neither the hottest nor the most humid air has to win.', meta: { kind: kind } });
  };

  G['C3-04'] = function (r) {
    const kind = r.pick(['cloud base', 'dew point from the base', 'over the mountains', 'stable or not', 'rising air']);
    if (kind === 'cloud base') {
      const T = r.step(12, 35, 0.2), d = roundTo(T - r.step(3, 18, 0.2), 1), b = 125 * (T - d), town = r.int(0, 1) ? r.step(180, 1650, 10) : 0;
      if (d < -2 || d > 26) again();
      return num({ prompt: 'On a sunny afternoon small cumulus clouds grow over ' + (town ? 'a town ' + c3N(town) + ' m above sea level' : 'flat country') + '. At the ground the air is at ' + fx(T, 1) + ' °C with a dew point of ' + c3N(d, 1) + ' °C. Allow 125 m of height for each degree between the two. How high ' + (town ? 'above sea level' : 'above the ground') + ' is the base of the clouds? Answer in meters, to the nearest 10 m.',
        answer: b + town, near: 10, unit: 'm', hints: ['How many degrees lie between the temperature and the dew point?', town ? 'The rule gives the height above the ground. The question asks for the height above sea level.' : 'Multiply that spread by 125 m.'],
        why: tex('125 \\times (' + fx(T, 1) + ' - ' + c3Neg(d, 1) + ') = ' + c3M(b)) + ' m above the ground' + (town ? ', and ' + tex(c3M(town) + ' + ' + c3M(b) + ' = ' + c3M(town + b)) + ' m above sea level' : '') + '. The rule works for clouds made of air that rises from the ground, not for a layer of cloud that drifts in from elsewhere.',
        meta: { kind: kind, py: town + ' + earth.cloud_base(' + T + ', ' + d + ')' } });
    }
    if (kind === 'dew point from the base') {
      const T = r.step(14, 35, 0.2), b = r.step(450, 2300, 50), d = T - b / 125;
      if (d < 0.5 || d > 26) again();
      return num({ prompt: 'Observers at an airfield report ' + fx(T, 1) + ' °C and small cumulus clouds with their base ' + c3N(b) + ' m above the ground. The clouds are made of air that rises from the ground. Allow 125 m of height for each degree between the temperature and the dew point at the ground. What is the dew point there? Answer in degrees Celsius, to one decimal place.',
        answer: d, dp: 1, unit: '°C', hints: ['How many degrees does a base at that height stand for?', 'The dew point is lower than the temperature by that many degrees.'],
        why: tex(c3M(b) + '/125 = ' + roundTo(b / 125, 2)) + ' degrees, and ' + tex(fx(T, 1) + ' - ' + roundTo(b / 125, 2) + ' = ' + fx(d, 1)) + ' °C. Rising air cools by 9.8 °C in a kilometer and its dew point falls by only about 1.8 °C, so the two close in on each other by 8 °C in each kilometer, or 1 °C in 125 m.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.cloud_base(' + T + ', d) - ' + b + ', -40, ' + T + ')' } });
    }
    const wet = r.pick([5, 5.4, 5.6, 6, 6.4]), rates = 'Rising air cools by 9.8 °C per kilometer until its cloud forms and by ' + fx(wet, 1) + ' °C per kilometer inside the cloud';
    if (kind === 'over the mountains') {
      const T = r.step(8, 26, 0.5), base = r.step(400, 1600, 100), top = r.step(1800, 3800, 100), end = r.pick([0, 0, 200, 400, 600]), up = T - 9.8 * base / 1000 - wet * (top - base) / 1000, out = up + 9.8 * (top - end) / 1000;
      if (top - base < 800 || Math.abs(out) < 0.5 || out > 36) again();
      return num({ prompt: 'Moist air at ' + fx(T, 1) + ' °C leaves a coast at sea level and is pushed over a mountain range ' + c3N(top) + ' m high. Cloud forms at ' + c3N(base) + ' m, and all the water that condenses falls as rain or snow on the way up. ' + rates + '. Sinking air warms by 9.8 °C per kilometer. How warm is the air when it reaches ' + (end ? 'a valley ' + end + ' m above sea level' : 'a plain at sea level') + ' on the far side? Answer in degrees Celsius, to one decimal place.',
        answer: out, dp: 1, unit: '°C', hints: ['Follow the air in three steps: up to the cloud base, up to the crest, and down again.', 'Going down there is no cloud left, so the whole way down counts at 9.8 °C per kilometer.'],
        why: 'At the crest the air is at ' + tex(fx(T, 1) + ' - 9.8 \\times ' + fx(base / 1000, 1) + ' - ' + fx(wet, 1) + ' \\times ' + fx((top - base) / 1000, 1) + ' = ' + roundTo(up, 2)) + ' °C. On the far side it reaches ' + tex(roundTo(up, 2) + ' + 9.8 \\times ' + fx((top - end) / 1000, 1) + ' = ' + fx(out, 1)) + ' °C. ' + (end ? 'It arrives warmer than it was at the same height on the way up' : 'It arrives warmer than it set out') + ', because it keeps the heat that the vapor gave off when it condensed.',
        meta: { kind: kind, py: T + ' - 9.8 * ' + end / 1000 + ' + (9.8 - ' + wet + ') * (' + top + ' - ' + base + ') / 1000' } });
    }
    if (kind === 'stable or not') {
      // the class first, then readings that belong to it: a layer that loses more than 9.8 °C per kilometer is found close to hot ground
      // and is shallow, and so is an inversion: a layer 2 km deep that warms by 15 °C does not occur
      const cls = r.int(0, 2), warmUp = cls === 0 && r.int(0, 2) === 0, z1 = cls === 2 ? r.step(10, 40, 10) : r.step(200, 1500, 100), z2 = z1 + (cls === 2 ? r.step(100, 250, 10) : warmUp ? r.step(200, 600, 100) : r.step(500, 2000, 100));
      const rate0 = cls === 0 ? (warmUp ? -r.step(2, 12, 0.1) : r.step(1.5, wet - 0.8, 0.1)) : cls === 1 ? r.step(wet + 0.7, 9.1, 0.1) : r.step(11, 17, 0.1), T1 = cls === 2 ? r.step(27, 39, 0.1) : warmUp ? r.step(-6, 12, 0.1) : r.step(6, 26, 0.1);
      const T2 = roundTo(T1 - rate0 * (z2 - z1) / 1000, 1), rate = (T1 - T2) / (z2 - z1) * 1000;
      if (Math.abs(rate - wet) < 0.5 || Math.abs(rate - 9.8) < 0.5 || (cls === 0) !== (rate < wet) || (cls === 2) !== (rate > 9.8)) again();
      const says = ['Dry air and cloudy air would both sink back', 'Dry air would sink back, but cloudy air would go on rising', 'Dry air and cloudy air would both go on rising', 'Dry air would go on rising, but cloudy air would sink back'];
      const name = ['stable for dry and for cloudy air', 'conditionally unstable', 'unstable for dry and for cloudy air'][cls];
      return mc(r, { prompt: 'A weather balloon measures ' + c3N(T1, 1) + ' °C at ' + c3N(z1) + ' m and ' + c3N(T2, 1) + ' °C at ' + c3N(z2) + ' m above the ground. ' + rates + '. Suppose that air from the lower level is pushed up a little. What would it do when the push stops?',
        right: says[cls], wrong: says.filter(function (_, i) { return i !== cls; }), hints: ['By how many degrees does the air around it change in each kilometer?', 'A parcel goes on rising only if it stays warmer than the air around it, that is, if it cools more slowly than the layer does.'],
        why: 'The layer cools by ' + tex('\\dfrac{' + fx(T1, 1) + ' - ' + c3Neg(T2, 1) + '}{' + roundTo((z2 - z1) / 1000, 2) + '} = ' + fx(rate, 1)) + ' °C per kilometer' + (warmUp ? ', which means that it gets warmer upward. ' : '. ') +
          (cls === 0 ? 'Even cloudy air cools faster than that, so any rising parcel is soon colder than the air around it.' : cls === 1 ? 'Dry air cools faster than that and is soon colder than the air around it. Cloudy air cools more slowly and stays warmer.' : 'Dry air and cloudy air both cool more slowly than that, so either one stays warmer than the air around it. Such layers form just above hot ground.') + ' The layer is ' + name + '.',
        meta: { kind: kind } });
    }
    // rising air against the air around it at three heights; all numbers come out to a tenth of a degree
    const T = r.step(22, 34, 0.5), base = r.pick([1000, 1500]), hs = base === 1000 ? [500, 2000, r.pick([3000, 3500])] : [1000, 2000, r.pick([3500, 4000])];
    const up = hs.map(function (h) { return roundTo(T - 9.8 * Math.min(h, base) / 1000 - wet * Math.max(0, h - base) / 1000, 1); }), mood = r.pick(['push', 'push', 'rise', 'sink']);
    const diff = mood === 'rise' ? [r.step(0.3, 1.2, 0.1), r.step(1.2, 2.6, 0.1), r.step(2.2, 5.5, 0.1)] : mood === 'sink' ? [-r.step(0.4, 1.4, 0.1), -r.step(1.3, 3, 0.1), -r.step(2.6, 6, 0.1)] : [-r.step(0.4, 1.8, 0.1), r.step(0.4, 1.9, 0.1), r.step(2, 5.5, 0.1)];
    const env = up.map(function (u, i) { return roundTo(u - diff[i], 1); });
    // the surroundings must be possible: no layer that cools faster than about 9.8 °C per kilometer
    if ([0, 1, 2].some(function (i) { const h0 = i ? hs[i - 1] : 0, t0 = i ? env[i - 1] : T; return (t0 - env[i]) / (hs[i] - h0) * 1000 > (i ? 9.4 : 12); })) again();
    return tb({ prompt: 'On a summer afternoon air leaves the ground at ' + fx(T, 1) + ' °C and rises. Its cloud forms at ' + c3N(base) + ' m. ' + rates + '. The table gives the temperature of the air around it. Find the temperature of the rising air at each height, and how much warmer it is than the air around it (a negative number if it is colder), all to one decimal place.',
      header: ['Height above the ground (m)', 'Air around it (°C)', 'Rising air (°C)', 'Rising air minus air around it (°C)'], rows: hs.map(function (h, i) { return [c3N(h), c3N(env[i], 1), { v: up[i], dp: 1 }, { v: diff[i], dp: 1 }]; }),
      hints: ['Use the faster rate up to ' + c3N(base) + ' m and the slower one above it.', 'Then take the temperature of the air around it away from that of the rising air.'],
      why: hs.map(function (h, i) { return 'At ' + c3N(h) + ' m: ' + tex(fx(T, 1) + ' - 9.8 \\times ' + fx(Math.min(h, base) / 1000, 1) + (h > base ? ' - ' + fx(wet, 1) + ' \\times ' + fx((h - base) / 1000, 1) : '') + ' = ' + fx(up[i], 1)) + ' and ' + tex(fx(up[i], 1) + ' - ' + c3Neg(env[i], 1) + ' = ' + fx(diff[i], 1)) + ' °C.'; }).join(' ') + ' ' +
        ({ push: 'Low down the rising air is colder than its surroundings and needs a push. Higher up it is warmer and goes on by itself. Thunderstorms often start in this way.', rise: 'The rising air is warmer than its surroundings at every height, so it goes on rising by itself.', sink: 'The rising air is colder than its surroundings at every height, so it sinks back as soon as the push stops.' }[mood]),
      meta: { kind: kind, py: '[' + hs.map(function (h, i) { const u = T + ' - 9.8 * min(' + h + ', ' + base + ') / 1000 - ' + wet + ' * max(0, ' + h + ' - ' + base + ') / 1000'; return u + ', ' + u + ' - (' + env[i] + ')'; }).join(', ') + ']' } });
  };

  const c3Spin = ' Use ' + tex('f = 2\\Omega\\sin\\varphi') + ' with ' + tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}') + ', and an air density of ';
  G['C3-06'] = function (r) {
    const kind = r.pick(['wind from the isobars', 'spacing of the isobars', 'pressure difference', 'three latitudes', 'direction and speed']);
    const la = r.int(28, 66), south = r.int(0, 3) === 0, rho = r.step(1.15, 1.3, 0.01), f = 2 * 7.292e-5 * Math.sin(E().rad(la)), at = la + '° ' + (south ? 'S' : 'N'), dens = fx(rho, 2) + ' kg/m³. ';
    const fSum = 'f = 2(7.292\\times10^{-5})\\sin ' + la + '^\\circ = ' + tsg(f, 4), law = tex('V_\\mathrm{g} = \\dfrac{1}{\\rho f}\\,\\dfrac{\\Delta p}{\\Delta n}');
    if (kind === 'wind from the isobars') {
      const map = r.int(0, 1) === 1, d = map ? r.step(130, 620, 10) : r.step(300, 900, 10), dp = map ? 4 : r.step(3, 18, 0.1), v = 100 * dp / (rho * f * d * 1000), p1 = r.step(998, 1012, 0.1);
      if (v < 4 || v > 38) again();
      return num({ prompt: (map ? 'On a weather map isobars are drawn every 4 hPa. Near ' + at + ' they run straight and lie ' + d + ' km apart. ' : 'Near ' + at + ' two ships lie ' + d + ' km apart, straight across the isobars from each other. One reports ' + fx(p1, 1) + ' hPa and the other ' + fx(p1 + dp, 1) + ' hPa. ').trim() + c3Spin + dens + 'How fast is the geostrophic wind? Answer in meters per second, to one decimal place.',
        answer: v, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Turn the pressure difference into pascals and the distance into meters.', 'The pressure gradient force balances the Coriolis force: ' + law + '.'],
        why: tex(fSum) + ' per second, and ' + tex('V_\\mathrm{g} = \\dfrac{' + fx(100 * dp, 0) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + c3M(d * 1000) + '} = ' + fx(v, 1)) + ' m/s. Near the ground friction slows the wind and turns it a little toward the low.',
        meta: { kind: kind, py: 'earth.geostrophic(' + fx(100 * dp, 0) + ' / ' + d * 1000 + ', ' + la + ', ' + rho + ')' } });
    }
    if (kind === 'spacing of the isobars') {
      const v = r.step(6, 34, 1), d = 400 / (rho * f * v) / 1000;
      if (d < 100 || d > 750) again();
      return num({ prompt: 'A weather map near ' + at + ' has an isobar for every 4 hPa.' + c3Spin + dens + 'How far apart do straight isobars lie where the geostrophic wind blows at ' + v + ' m/s? Answer in kilometers, to three significant figures.',
        answer: d, sf: 3, unit: 'km', hints: ['Start from ' + law + ' and solve for the distance ' + tex('\\Delta n') + '.', 'Between two isobars the pressure changes by 400 Pa.'],
        why: tex(fSum) + ' per second, and ' + tex('\\Delta n = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + v + '} = ' + c3M(c3Three(1000 * d))) + ' m, or ' + sg(d, 3) + ' km. For twice the wind the isobars would lie half as far apart.',
        meta: { kind: kind, py: '400 * earth.geostrophic(1, ' + la + ', ' + rho + ') / ' + v + ' / 1000' } });
    }
    if (kind === 'pressure difference') {
      const v = r.step(6, 32, 1), d = r.step(250, 900, 10), dp = rho * f * v * d * 1000 / 100;
      if (dp < 2.5 || dp > 28) again();
      return num({ prompt: 'Near ' + at + ' the geostrophic wind over the sea is ' + v + ' m/s.' + c3Spin + dens + 'By how many hectopascals does the pressure differ between two ships that lie ' + d + ' km apart, straight across the wind? Answer to one decimal place.',
        answer: dp, dp: 1, tol: 0.1, unit: 'hPa', hints: ['Solve ' + law + ' for the pressure difference ' + tex('\\Delta p') + '.', 'With meters, seconds and kilograms the answer comes in pascals. One hPa is 100 Pa.'],
        why: tex(fSum) + ' per second, and ' + tex('\\Delta p = ' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + v + ' \\times ' + c3M(d * 1000) + ' = ' + c3M(c3Three(100 * dp))) + ' Pa, or ' + fx(dp, 1) + ' hPa. The pressure is lower on the ' + (south ? 'right' : 'left') + ' of the wind, because this is the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere.',
        meta: { kind: kind, py: v + ' * ' + rho + ' * abs(earth.coriolis(' + (south ? -la : la) + ')) * ' + d + 'e3 / 100' } });
    }
    if (kind === 'three latitudes') {
      const lats = [r.int(22, 34), r.int(40, 50), r.int(57, 72)], d = r.step(260, 560, 20), fs = lats.map(function (x) { return 2 * 7.292e-5 * Math.sin(E().rad(x)); }), vs = fs.map(function (x) { return 400 / (rho * x * d * 1000); });
      const edge = function (x, k) { const u = Math.abs(x) * Math.pow(10, k); return Math.abs(u - Math.floor(u) - 0.5) < 0.06; };
      // a learner who goes on with the f of the table must get the same wind
      if (fs.some(function (x, i) { return fx(400 / (rho * roundTo(1e5 * x, 2) * 1e-5 * d * 1000), 1) !== fx(vs[i], 1); })) again();
      if (vs[0] > 34 || vs[2] < 4 || fs.some(function (x) { return edge(1e5 * x, 2); }) || vs.some(function (x) { return edge(x, 1); })) again();
      return tb({ prompt: 'On a map of the Northern Hemisphere isobars drawn every 4 hPa lie ' + d + ' km apart at three latitudes.' + c3Spin + dens + 'Find ' + tex('f') + ' in units of ' + tex('10^{-5}') + ' per second, to two decimal places, and the geostrophic wind, to one decimal place.',
        header: ['Latitude', tex('f') + ' (' + tex('10^{-5}') + ' per second)', 'Wind (m/s)'], rows: lats.map(function (x, i) { return [x + '° N', { v: 1e5 * fs[i], dp: 2 }, { v: vs[i], dp: 1 }]; }),
        hints: ['The Coriolis parameter grows with the sine of the latitude.', law + ', with 400 Pa between isobars and the distance in meters.'],
        why: lats.map(function (x, i) { return 'At ' + x + '°: ' + tex('f = ' + fx(1e5 * fs[i], 2) + '\\times10^{-5}') + ' per second and ' + tex('V_\\mathrm{g} = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + fx(1e5 * fs[i], 2) + '\\times10^{-5} \\times ' + c3M(d * 1000) + '} = ' + fx(vs[i], 1)) + ' m/s.'; }).join(' ') + ' The same spacing means a stronger wind nearer the equator, where a slower turning of the ground has to balance the same push.',
        meta: { kind: kind, py: '[' + lats.map(function (x) { return '1e5 * earth.coriolis(' + x + '), earth.geostrophic(400 / ' + d + 'e3, ' + x + ', ' + rho + ')'; }).join(', ') + ']' } });
    }
    // two directions and two speeds make the four choices, so neither the direction nor the speed stands out
    const lowAt = r.pick(['north', 'south', 'east', 'west']), km = r.step(400, 1000, 50), high = r.int(1016, 1032), low = high - r.int(6, 22), v = 100 * (high - low) / (rho * f * km * 1000);
    // with the low on the left (Northern Hemisphere) the wind comes from: low in the north, west; in the south, east; in the east, north; in the west, south
    const from = { north: 'west', south: 'east', east: 'north', west: 'south' }, other = { north: 'south', south: 'north', east: 'west', west: 'east' }, right = south ? other[from[lowAt]] : from[lowAt], turned = r.int(0, 1) ? other[right] : other[lowAt];
    if (v < 5 || v > 24) again();
    const say = function (q, x) { return 'From the ' + q + ', at ' + fx(x, 0) + ' m/s'; };
    return mc(r, { prompt: 'Near ' + at + ' the sea-level pressure is ' + high + ' hPa at one town and ' + low + ' hPa at another, ' + km + ' km to the ' + lowAt + '. The isobars between them are straight and evenly spaced.' + c3Spin + dens + 'What geostrophic wind blows between the towns?',
      right: say(right, v), wrong: [say(turned, v), say(right, 2 * v), say(turned, 2 * v)], hints: ['The wind does not blow from high to low. It blows along the isobars, with low pressure on its left in the Northern Hemisphere and on its right in the Southern.', law + ', with the pressure in pascals and the distance in meters.'],
      why: 'Low pressure lies to the ' + lowAt + ' and must be on the ' + (south ? 'right' : 'left') + ' of the wind in the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere, so the wind blows toward the ' + other[right] + ', from the ' + right + '. ' + tex(fSum) + ' per second, and ' + tex('V_\\mathrm{g} = \\dfrac{' + fx(100 * (high - low), 0) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + c3M(km * 1000) + '} = ' + fx(v, 0)) + ' m/s. Leaving out the 2 in ' + tex('2\\Omega\\sin\\varphi') + ' would double the speed.',
      meta: { kind: kind } });
  };
  // three significant figures as a plain number
  const c3Three = function (x) { return Number(x.toPrecision(3)); };
