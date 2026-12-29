  // ---------------------------------------------------------------------------------------------------------------------
  // A4, physical meteorology: blackbody laws and brightness temperature, Beer's law on slant paths, rain rate and reflectivity
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a4Sigma = tex('\\sigma = 5.67\\times10^{-8}\\ \\mathrm{W\\,m^{-2}K^{-4}}'), a4Zero = tex('0\\,^\\circ\\mathrm{C} = 273.15') + ' K';
  const a4Flux = function (k) { return 5.67e-8 * Math.pow(k, 4); };
  // a temperature in text with a true minus sign; a whole number with its thousands marked, in text and in math
  const a4C = function (t, d) { return fx(t, d == null ? 1 : d).replace('-', '−') + ' °C'; };
  const a4N = function (x) { return x.toLocaleString('en-US'); };
  const a4M = function (x) { return a4N(x).replace(/,/g, '{,}'); };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a4Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // surfaces seen from above: [words, emissivity over the infrared as a whole, temperature in °C]
  const a4Ground = [
    ['a field of fresh snow', [0.97, 0.99, 0.01], [-28, -2, 0.5]],
    ['a dune of dry sand', [0.89, 0.92, 0.01], [22, 62, 0.5]],
    ['a calm lake', [0.96, 0.98, 0.01], [3, 26, 0.5]],
    ['a wet meadow', [0.96, 0.98, 0.01], [5, 24, 0.5]],
    ['an asphalt road', [0.93, 0.95, 0.01], [10, 58, 0.5]],
    ['a plowed field of dry soil', [0.91, 0.94, 0.01], [6, 44, 0.5]]
  ];
  // what an aircraft looks down on: [words, brightness temperature in °C, what the result says]
  const a4Views = [
    ['the top of a tall thunderstorm', [-72, -46, 0.1], 'A thick cloud is nearly a blackbody, so the top itself is about this cold: it stands many kilometers up.'],
    ['a deck of low cloud over the sea', [-3, 13, 0.1], 'Low cloud is nearly as warm as the sea under it, which makes the two hard to tell apart in an infrared picture.'],
    ['thick sea ice in the polar night', [-38, -14, 0.1], 'The water under the ice is near −2 °C: the ice keeps most of its heat from the sky.'],
    ['a sandy desert before sunrise', [1, 19, 0.1], 'Dry sand is not quite a blackbody, so the ground itself is a few degrees warmer than this.']
  ];
  // a warm and a cold body: [name in a table, words, lowest and highest temperature in °C]
  const a4Pairs = [
    [['Desert ground at noon', 'desert ground at noon', 38, 58], ['Top of a thundercloud', 'the top of a thundercloud', -66, -44]],
    [['Tropical sea', 'a tropical sea', 25, 30], ['Antarctic snow in winter', 'Antarctic snow in winter', -70, -46]],
    [['Street in the summer sun', 'a street in the summer sun', 36, 56], ['Thick ice cloud', 'a thick ice cloud', -58, -34]],
    [['Hot spring', 'a hot spring', 52, 78], ['Snow around it', 'the snow around it', -26, -6]]
  ];
  G['A4-01'] = function (r) {
    const kind = r.pick(['flux', 'brightness temperature', 'real temperature', 'two bodies', 'how many times']);
    if (kind === 'flux') {
      const s = r.pick(a4Ground), e = r.step.apply(null, s[1]), t = r.step.apply(null, s[2]), k = t + 273.15, f = e * a4Flux(k);
      return num({ prompt: 'The surface of ' + s[0] + ' is at ' + a4C(t) + ' and has an emissivity of ' + fx(e, 2) + ' in the infrared. Use ' + a4Sigma + ' and ' + a4Zero + '. How much infrared radiation does each square meter of it give off? Answer in W/m² to three significant figures.',
        answer: f, sf: 3, unit: 'W/m²', hints: ['The emissivity is the share of a blackbody\'s radiation that a real surface at the same temperature gives off.', tex('F = \\varepsilon\\sigma T^4') + ', with the temperature in kelvins.'],
        why: tex('F = ' + fx(e, 2) + ' \\times 5.67\\times10^{-8} \\times ' + fx(k, 2) + '^4 = ' + tsg(f, 3)) + ' W/m². ' + (e > 0.945 ? 'With the temperature left in °C the sum would come to less than 1 W/m².' : 'A blackbody at the same temperature would give off ' + fx(f / e - f, 0) + ' W/m² more.'),
        meta: { kind: kind, py: e + ' * earth.blackbody_flux(' + t + ' + 273.15)' } });
    }
    if (kind === 'brightness temperature') {
      const s = r.pick(a4Views), f = roundTo(a4Flux(r.step.apply(null, s[1]) + 273.15), 1), k = Math.pow(f / 5.67e-8, 0.25), t = k - 273.15;
      if (Math.abs(t) < 0.5) again();
      return num({ prompt: 'An aircraft flies just above ' + s[0] + '. Its radiometer looks straight down, takes in the whole infrared spectrum and measures a flux of ' + fx(f, 1) + ' W/m². The brightness temperature is the temperature of a blackbody that would give off the same flux. Use ' + a4Sigma + ' and ' + a4Zero +
          '. What brightness temperature does the instrument report? Answer in °C to one decimal place, with a minus sign if it is below zero.',
        answer: t, dp: 1, unit: '°C', hints: ['The flux is known this time. Which temperature gives it?', tex('T_\\mathrm{b} = (F/\\sigma)^{1/4}') + ' in kelvins. A fourth root is a square root taken twice.'],
        why: tex('T_\\mathrm{b} = \\left(\\dfrac{' + fx(f, 1) + '}{5.67\\times10^{-8}}\\right)^{1/4} = (' + tsg(f / 5.67e-8, 4) + ')^{1/4} = ' + fx(k, 2)) + ' K, or ' + a4C(t) + '. ' + s[2],
        meta: { kind: kind, py: 'earth.blackbody_temperature(' + f + ') - 273.15' } });
    }
    if (kind === 'real temperature') {
      const s = r.pick(a4Ground), e = r.step.apply(null, s[1]), tb0 = roundTo(Math.pow(e, 0.25) * (r.step.apply(null, s[2]) + 273.15) - 273.15, 1), k = (tb0 + 273.15) / Math.pow(e, 0.25), t = k - 273.15;
      if (Math.abs(t) < 0.5 || Math.abs(tb0) < 0.5) again();
      return num({ prompt: 'A radiometer that takes in the whole infrared spectrum looks down at the surface of ' + s[0] + ' and reports a brightness temperature of ' + a4C(tb0) + '. That is the temperature of a blackbody that would give off the same flux, but this surface has an emissivity of ' + fx(e, 2) +
          '. Neglect the radiation from the sky that it reflects. Use ' + a4Sigma + ' and ' + a4Zero + '. What is the real temperature of the surface? Answer in °C to one decimal place' + (t < 3 ? ', with a minus sign if it is below zero.' : '.'),
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['The surface gives off less than a blackbody would at its temperature. Is it warmer or colder than the instrument says?', 'The two descriptions give the same flux: ' + tex('\\varepsilon\\sigma T^4 = \\sigma T_\\mathrm{b}^4') + ', with temperatures in kelvins.'],
        why: tex('T = \\dfrac{T_\\mathrm{b}}{\\varepsilon^{1/4}} = \\dfrac{' + fx(tb0 + 273.15, 2) + '}{' + fx(e, 2) + '^{1/4}} = \\dfrac{' + fx(tb0 + 273.15, 2) + '}{' + fx(Math.pow(e, 0.25), 4) + '} = ' + fx(k, 2)) + ' K, or ' + a4C(t) + '. The constant ' + tex('\\sigma') + ' drops out. Read as a thermometer, the instrument would be ' + fx(roundTo(t, 1) - tb0, 1) + ' °C too low.',
        meta: { kind: kind, py: 'earth.blackbody_temperature(earth.blackbody_flux(' + tb0 + ' + 273.15) / ' + e + ') - 273.15' } });
    }
    const p = r.pick(a4Pairs), warm = r.step(p[0][2], p[0][3], 1), cold = r.step(p[1][2], p[1][3], 1);
    if (kind === 'two bodies') {
      // one body is known by its temperature, the other by the peak of its spectrum
      const known = r.int(0, 1), T = known === 0 ? roundTo(warm + 273.15 + r.step(-0.8, 0.8, 0.1), 1) : roundTo(cold + 273.15 + r.step(-0.8, 0.8, 0.1), 1), lam = roundTo(2898 / ((known === 0 ? cold : warm) + 273.15), 2), T2 = 2898 / lam;
      const a = [p[known][0], fx(T, 1), a4Cell(2898 / T, 2), a4Cell(a4Flux(T), 0)], b = [p[1 - known][0], a4Cell(T2, 1), fx(lam, 2), a4Cell(a4Flux(T2), 0, a4Flux(roundTo(T2, 1)))];
      return tb({ prompt: 'Treat both of these as blackbodies. The spectrum of a blackbody is strongest at ' + tex('\\lambda_\\mathrm{max} = 2898/T') + ' micrometers, and its flux is ' + tex('\\sigma T^4') + ', with ' + a4Sigma + ' and ' + tex('T') +
          ' in kelvins. One of the two is known by its temperature and the other by its spectrum. Fill in the wavelength in micrometers to two decimal places, the temperature in kelvins to one decimal place, and the fluxes in W/m² to the nearest whole number.',
        header: ['Blackbody', 'Temperature (K)', 'Peak wavelength (μm)', 'Flux (W/m²)'], rows: known === 0 ? [a, b] : [b, a],
        hints: ['Wien\'s law works both ways: temperature times peak wavelength is always 2898 when they are in kelvins and micrometers.', 'Find the missing temperature before you look for its flux.'],
        why: p[known][0] + ': ' + tex('2898/' + fx(T, 1) + ' = ' + fx(2898 / T, 2)) + ' μm and ' + tex('5.67\\times10^{-8} \\times ' + fx(T, 1) + '^4 = ' + fx(a4Flux(T), 0)) + ' W/m². ' + p[1 - known][0] + ': ' + tex('2898/' + fx(lam, 2) + ' = ' + fx(T2, 1)) + ' K and ' +
          tex('5.67\\times10^{-8} \\times ' + fx(T2, 1) + '^4 = ' + fx(a4Flux(T2), 0)) + ' W/m². The colder body gives off less, and its spectrum peaks at a longer wavelength.',
        meta: { kind: kind, py: known === 0 ? '[2898 / ' + T + ', earth.blackbody_flux(' + T + '), 2898 / ' + lam + ', earth.blackbody_flux(2898 / ' + lam + ')]' : '[2898 / ' + lam + ', earth.blackbody_flux(2898 / ' + lam + '), 2898 / ' + T + ', earth.blackbody_flux(' + T + ')]' } });
    }
    // the right ratio; then the first power, four times the ratio instead of its fourth power, and the square
    const q = (warm + 273.15) / (cold + 273.15), right = Math.pow(q, 4), wrong = [q, 4 * q, q * q], say = function (x) { return 'About ' + fx(x, 1) + ' times'; };
    if (!spread(wrong.concat([right]), 0.1)) again();
    return mc(r, { prompt: 'Treat ' + p[0][1] + ', at ' + a4C(warm, 0) + ', and ' + p[1][1] + ', at ' + a4C(cold, 0) + ', as blackbodies, and use ' + a4Zero + '. About how many times as much radiation does a square meter of the warm one give off as a square meter of the cold one?',
      right: say(right), wrong: wrong.map(say),
      hints: ['A ratio of temperatures means something only in kelvins.', 'The flux grows with the fourth power of the temperature, and the constant is the same for both.'],
      why: tex('\\left(\\dfrac{' + fx(warm + 273.15, 2) + '}{' + fx(cold + 273.15, 2) + '}\\right)^4 = ' + fx(q, 3) + '^4 = ' + fx(right, 1)) + '. The temperatures themselves differ by a factor of only ' + fx(q, 1) + '; the fourth power widens the gap.',
      meta: { kind: kind } });
  };

  // skies for sunlight taken as a whole: [words, vertical optical depth]
  const a4Skies = [
    ['On a clear day in the mountains', [0.18, 0.28, 0.01]],
    ['On a hazy summer day', [0.4, 0.8, 0.01]],
    ['Under a veil of thin cirrus', [0.45, 0.95, 0.01]],
    ['On a day when smoke from distant fires fills the sky', [0.8, 1.4, 0.01]]
  ];
  // where a Sun photometer stands: [words, vertical optical depth at 0.50 micrometers]
  const a4Sites = [['on the deck of a ship far from land', [0.19, 0.3, 0.01]], ['on a rooftop in a large city', [0.35, 0.9, 0.01]], ['at the edge of a dusty desert', [0.4, 1.1, 0.01]], ['at a mountain hut', [0.12, 0.2, 0.01]]];
  // layers from the top of the air down: [name, vertical optical depth]
  const a4Layers = [['Volcanic haze in the stratosphere', [0.06, 0.2, 0.01]], ['Thin cirrus', [0.15, 0.6, 0.01]], ['Smoke a few kilometers up', [0.25, 0.9, 0.01]], ['Haze near the ground', [0.15, 0.7, 0.01]]];
  G['A4-02'] = function (r) {
    const kind = r.pick(['direct beam', 'optical depth', 'lowest Sun', 'two layers', 'longer path']);
    if (kind === 'direct beam') {
      const s = r.pick(a4Skies), tau = r.step.apply(null, s[1]), el = r.int(17, 72), m = 1 / Math.cos(E().rad(90 - el)), I = 1361 * Math.exp(-tau * m);
      if (tau * m > 2.6 || m < 1.1) again();
      return num({ prompt: s[0] + ', the air has a vertical optical depth of ' + fx(tau, 2) + ' for sunlight taken as a whole. The Sun stands ' + el + '° above the horizon, and its beam carries 1,361 W/m² before it meets the atmosphere. How much does the direct beam bring to a surface at the ground that faces the Sun? Answer in W/m² to three significant figures.',
        answer: I, sf: 3, unit: 'W/m²', hints: ['A slanting beam meets more air than a vertical one, and the law counts angles from the vertical.', tex('I = I_0\\,e^{-\\tau/\\cos\\theta}') + ', with ' + tex('\\theta') + ' the zenith angle. Keep three decimals of ' + tex('\\tau/\\cos\\theta') + '.'],
        why: 'The zenith angle is ' + tex('90^\\circ - ' + el + '^\\circ = ' + (90 - el) + '^\\circ') + ', so ' + tex('I = 1361\\,e^{-' + fx(tau, 2) + '/\\cos ' + (90 - el) + '^\\circ} = 1361\\,e^{-' + fx(tau * m, 3) + '} = ' + tsg(I, 3)) + ' W/m². From straight overhead ' + fx(100 * Math.exp(-tau), 0) + '% of the beam would get through; along the slant only ' + fx(100 * I / 1361, 0) + '% does.',
        meta: { kind: kind, py: '1361 * earth.transmission(' + tau + ', 90 - ' + el + ')' } });
    }
    if (kind === 'optical depth') {
      const s = r.pick(a4Sites), th = r.int(18, 68), m = 1 / Math.cos(E().rad(th)), V0 = r.step(620, 980, 5), V = Math.round(V0 * Math.exp(-r.step.apply(null, s[1]) * m)), tau = Math.log(V0 / V) / m;
      if (V < 100) again();
      return num({ prompt: 'A Sun photometer stands ' + s[0] + ' and measures the direct beam at a wavelength of 0.50 μm. Above the atmosphere its signal would be ' + V0 + ' mV. With the Sun ' + th + '° from the vertical it reads ' + V + ' mV. What is the vertical optical depth of the air at this wavelength? Answer to three significant figures.',
        answer: tau, sf: 3, unit: '', hints: ['The two signals tell how much the beam lost on its slanting way. The question is about the way straight down.', tex('\\tau = \\cos\\theta\\,\\ln(I_0/I)') + ', with the natural logarithm.'],
        why: tex('\\tau = \\cos ' + th + '^\\circ \\times \\ln\\dfrac{' + V0 + '}{' + V + '} = ' + fx(1 / m, 4) + ' \\times ' + fx(tau * m, 4) + ' = ' + tsg(tau, 3)) + '. Without the cosine the result would be ' + sg(tau * m, 3) + ', the depth along the beam, which changes through the day as the Sun moves.',
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + V0 + ' * earth.transmission(t, ' + th + ') - ' + V + ', 0, 5)' } });
    }
    if (kind === 'lowest Sun') {
      const s = r.pick(a4Skies), tau = r.step.apply(null, s[1]), pass = r.pick([20, 25, 30, 40, 50, 60, 70]), L = Math.log(100 / pass), el = E().deg(Math.asin(Math.min(1, tau / L)));
      if (el < 14 || el > 64) again();
      return num({ prompt: s[0] + ', the air has a vertical optical depth of ' + fx(tau, 2) + ' for sunlight taken as a whole. How high above the horizon must the Sun stand for ' + pass + '% of its direct beam to reach the ground? Answer in degrees to one decimal place.',
        answer: el, dp: 1, tol: 0.1, unit: 'degrees', hints: ['Find the optical depth along the beam that lets this share through. How many times the vertical one is it?', tex('\\cos\\theta = \\dfrac{\\tau}{\\ln(I_0/I)}') + ', with ' + tex('\\theta') + ' measured from the vertical and not from the horizon.'],
        why: 'The beam may meet an optical depth of ' + tex('\\ln(100/' + pass + ') = ' + fx(L, 4)) + '. So ' + tex('\\cos\\theta = ' + fx(tau, 2) + '/' + fx(L, 4) + ' = ' + fx(tau / L, 4)) + ' and ' + tex('\\theta = ' + fx(90 - el, 1) + '^\\circ') + ', which puts the Sun ' + fx(el, 1) + '° above the horizon. When it is lower than that, its beam crosses more air and less gets through.',
        meta: { kind: kind, py: 'earth.solve(lambda e: earth.transmission(' + tau + ', 90 - e) - ' + pass / 100 + ', 1, 89.9)' } });
    }
    if (kind === 'two layers') {
      const i = r.int(0, 2), j = r.int(i + 1, 3), A = [a4Layers[i], a4Layers[j]], t = A.map(function (a) { return r.step.apply(null, a[1]); }), th = r.int(22, 66), m = 1 / Math.cos(E().rad(th)), all = (t[0] + t[1]) * m;
      if (all > 3) again();
      const s = t.map(function (x) { return x * m; }), p = s.map(function (x) { return 100 * Math.exp(-x); }), P = 100 * Math.exp(-all);
      const total = ['Both together', fx(t[0] + t[1], 2), a4Cell(all, 3, roundTo(s[0], 3) + roundTo(s[1], 3)), a4Cell(P, 1, 100 * Math.exp(-roundTo(all, 3)))];
      if (fx(roundTo(p[0], 1) * roundTo(p[1], 1) / 100, 1) !== fx(P, 1)) again();
      return tb({ prompt: 'Sunlight comes down through two layers, with the Sun ' + th + '° from the vertical. The table gives their vertical optical depths. Fill in the optical depths along the beam to three decimal places, and the share of the beam that passes, in percent to one decimal place.',
        header: ['Layer', 'Vertical optical depth', 'Optical depth along the beam', 'Share that passes (%)'],
        rows: A.map(function (a, k) { return [a[0], fx(t[k], 2), a4Cell(s[k], 3), a4Cell(p[k], 1, 100 * Math.exp(-roundTo(s[k], 3)))]; }).concat([total]),
        hints: ['The slanting path through a flat layer is ' + tex('1/\\cos\\theta') + ' times as long as the vertical one.', 'The share that passes is ' + tex('e^{-\\tau/\\cos\\theta}') + '. For both layers use the sum of their depths.'],
        why: tex('1/\\cos ' + th + '^\\circ = ' + fx(m, 4)) + '. The depths along the beam are ' + fx(s[0], 3) + ' and ' + fx(s[1], 3) + ', and ' + tex('e^{-' + fx(s[0], 3) + '} = ' + fx(p[0] / 100, 3)) + ', ' + tex('e^{-' + fx(s[1], 3) + '} = ' + fx(p[1] / 100, 3)) + ' and ' + tex('e^{-' + fx(all, 3) + '} = ' + fx(P / 100, 3)) +
          '. Optical depths add, while the shares multiply: ' + tex(fx(p[0] / 100, 3) + ' \\times ' + fx(p[1] / 100, 3) + ' = ' + fx(P / 100, 3)) + '.',
        meta: { kind: kind, py: '[' + [t[0], t[1], roundTo(t[0] + t[1], 2)].map(function (x) { return '-math.log(earth.transmission(' + x + ', ' + th + ')), 100 * earth.transmission(' + x + ', ' + th + ')'; }).join(', ') + ']' } });
    }
    // the right share; then the cosine used the wrong way round, the beam cut by the cosine, and the loss scaled instead of the depth
    const star = r.int(0, 1) === 1, th = r.int(44, 72), c = Math.cos(E().rad(th)), over = star ? r.step(70, 86, 1) : r.step(52, 84, 1), x = over / 100, right = 100 * Math.pow(x, 1 / c), wrong = [100 * Math.pow(x, c), over * c, 100 * (1 - (1 - x) / c)];
    const all = wrong.concat([right]).map(function (v) { return Math.round(v); });
    if (all.some(function (v) { return v < 4; }) || !spread(all, 0.1)) again();
    return mc(r, { prompt: (star ? 'On a clear night ' + over + '% of the light of a star straight overhead gets through the air above an observatory. What share of the light of a star ' + th + '° from the vertical gets through the same air?'
        : 'When the Sun stands straight overhead, ' + over + '% of its direct beam gets through the air above a tropical island. What share gets through when the Sun is ' + th + '° from the vertical and the air is the same?'),
      right: 'About ' + all[3] + '%', wrong: all.slice(0, 3).map(function (v) { return 'About ' + v + '%'; }),
      hints: ['Every stretch of path takes the same share of what is left when the light reaches it.', 'The path is ' + tex('1/\\cos\\theta') + ' times as long, so the optical depth is that many times as great.'],
      why: 'The path is ' + tex('1/\\cos ' + th + '^\\circ = ' + fx(1 / c, 2)) + ' times as long, and ' + tex(fx(x, 2) + '^{' + fx(1 / c, 2) + '} = ' + fx(right / 100, 2)) + '. Making the loss of ' + (100 - over) + '% that many times as great would give ' + all[2] + '%, but the far part of the path has less light to take from.',
      meta: { kind: kind } });
  };

  // the two relations of the lesson, printed in every prompt that needs them
  const a4Rain = 'Radars report ' + tex('10\\log_{10} Z') + ' in dBZ, with the reflectivity factor ' + tex('Z') + ' in mm⁶/m³. For rain use ' + tex('Z = 200R^{1.6}') + ', with ' + tex('R') + ' in mm/h.';
  const a4Rate = function (dbz) { return Math.pow(Math.pow(10, dbz / 10) / 200, 1 / 1.6); };
  G['A4-10'] = function (r) {
    const kind = r.pick(['rain rate', 'reflectivity', 'drops', 'passing storm', 'stronger echo']);
    if (kind === 'rain rate') {
      const s = r.pick([['Steady rain ahead of a warm front gives', [22, 35, 0.5]], ['A summer shower gives', [35, 46, 0.5]], ['A cloudburst over a tropical coast gives', [45, 52, 0.5]], ['Drizzle from a low cloud gives', [8, 17, 0.5]]]), z = r.step.apply(null, s[1]), Z = Math.pow(10, z / 10), R = a4Rate(z);
      return num({ prompt: s[0] + ' a radar echo of ' + fx(z, 1) + ' dBZ. ' + a4Rain + ' How hard is it raining? Answer in mm/h to three significant figures.',
        answer: R, sf: 3, unit: 'mm/h', hints: ['Undo the logarithm first, then the power.', tex('Z = 10^{\\mathrm{dBZ}/10}') + ' and ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: tex('Z = 10^{' + fx(z / 10, 2) + '} = ' + tsg(Z, 4)) + ' and ' + tex('R = \\left(\\dfrac{' + tsg(Z, 4) + '}{200}\\right)^{1/1.6} = ' + tsg(R, 3)) + ' mm/h. An echo 10 dBZ stronger would mean 4.2 times as much rain, not 10 times.',
        meta: { kind: kind, py: 'earth.rain_rate(' + z + ')' } });
    }
    if (kind === 'reflectivity') {
      const s = r.pick([['A gauge at a farm records steady rain at ', [1.2, 9.5, 0.1]], ['A gauge in a city park records a downpour at ', [18, 62, 0.5]], ['A gauge on a small island records a passing shower at ', [6, 24, 0.2]]]), R = r.step.apply(null, s[1]), Z = 200 * Math.pow(R, 1.6), z = 10 * Math.log10(Z);
      return num({ prompt: s[0] + fx(R, 1) + ' mm/h. ' + a4Rain + ' What reflectivity should a radar show in the rain above the gauge? Answer in dBZ to one decimal place.',
        answer: z, dp: 1, unit: 'dBZ', hints: ['Find the reflectivity factor of this rain before you think of decibels.', 'Raise the rain rate to the power 1.6, multiply by 200, then take ten times the logarithm to base 10.'],
        why: tex('Z = 200 \\times ' + fx(R, 1) + '^{1.6} = ' + tsg(Z, 4)) + ' mm⁶/m³, and ' + tex('10\\log_{10} Z = ' + fx(z, 1)) + ' dBZ. Rain twice as hard would show only 4.8 dBZ more.',
        meta: { kind: kind, py: 'earth.reflectivity_dbz(' + R + ')' } });
    }
    if (kind === 'drops') {
      // counts follow a Marshall and Palmer spectrum, in classes one millimeter wide
      const lam = 4.1 * Math.pow(r.step(4, 40, 1), -0.21), n = [1, 2, 3, 4].map(function (d) { return Number((8000 * Math.exp(-lam * d) * r.step(0.8, 1.2, 0.05)).toPrecision(2)); }).map(Math.round), D = n[3] >= 2 ? [1, 2, 3, 4] : [1, 2, 3];
      if (n[2] < 2 || n[3] === 1) again();
      const part = D.map(function (d, i) { return n[i] * Math.pow(d, 6); }), Z = E().sum(part), R = Math.pow(Z / 200, 1 / 1.6), big = D.length, list = D.map(function (d, i) { return (i === big - 1 ? 'and ' : '') + a4N(n[i]) + ' drops ' + d + ' mm across'; }).join(', ');
      return num({ prompt: 'An instrument that counts and sizes raindrops finds, in each cubic meter of air, ' + list + '. The reflectivity factor ' + tex('Z') + ' is the sum, over all the drops in a cubic meter, of the sixth power of the diameter in millimeters. For rain use ' + tex('Z = 200R^{1.6}') + ', with ' + tex('R') +
          ' in mm/h. What rain rate would a radar make of these drops? Answer in mm/h to three significant figures.',
        answer: R, sf: 3, unit: 'mm/h', hints: ['Work out what each size adds to the sum before you turn to the rain.', 'A drop 2 mm across adds ' + tex('2^6 = 64') + ' mm⁶ and one 3 mm across ' + tex('3^6 = 729') + ' mm⁶. Then ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: tex('Z = ' + D.map(function (d, i) { return a4M(n[i]) + ' \\times ' + a4M(Math.pow(d, 6)); }).join(' + ') + ' = ' + a4M(Z)) + ' mm⁶/m³, and ' + tex('R = \\left(\\dfrac{' + a4M(Z) + '}{200}\\right)^{1/1.6} = ' + tsg(R, 3)) + ' mm/h. The ' + a4N(n[big - 1]) + ' largest drops send back ' + fx(100 * part[big - 1] / Z, 0) + '% of the echo and the ' + a4N(n[0]) + ' smallest ' + fx(100 * part[0] / Z, 0) + '%.',
        meta: { kind: kind, py: 'earth.rain_rate(10 * math.log10(sum(n * d ** 6 for n, d in [' + D.map(function (d, i) { return '(' + n[i] + ', ' + d + ')'; }).join(', ') + '])))' } });
    }
    if (kind === 'passing storm') {
      const s = r.pick([
        ['A squall line passes over a small town.', ['Leading edge', [33, 41], [5, 12]], ['Heavy core', [46, 51], [8, 20]], ['Trailing rain', [25, 32], [50, 130]]],
        ['A winter storm passes over a valley. The air is above freezing all the way down.', ['Rain ahead of the warm front', [24, 31], [120, 260]], ['Showers in the warm air', [34, 42], [12, 35]], ['Band along the cold front', [42, 48], [8, 20]]]
      ]);
      const A = s.slice(1).map(function (q) { const z = r.int(q[1][0], q[1][1]), t = r.int(q[2][0], q[2][1]), R = a4Rate(z), d = roundTo(R, 1) * t / 60; return { name: q[0], z: z, t: t, R: R, d: d, off: Math.abs(roundTo(d, 1) - roundTo(R * t / 60, 1)) }; });
      const sum = E().sum(A.map(function (a) { return a.d; })), top = A.reduce(function (a, b) { return b.d > a.d ? b : a; }), time = E().sum(A.map(function (a) { return a.t; }));
      if (A.some(function (a) { return a.d < 0.95 || a.off > 0.11; })) again();
      return tb({ prompt: s[0] + ' ' + a4Rain + ' Fill in the rain rate of each part in mm/h to one decimal place. Then use these rounded rates to find the depth of rain that each part leaves, in millimeters to one decimal place.',
        header: ['Part of the storm', 'Reflectivity (dBZ)', 'Lasts (minutes)', 'Rain rate (mm/h)', 'Rain (mm)'],
        rows: A.map(function (a) { return [a.name, String(a.z), String(a.t), a4Cell(a.R, 1), Object.assign(a4Cell(a.d, 1), a.off > 0.05 ? { tol: 0.1 } : {})]; }),
        hints: ['Turn each reflectivity into a rain rate first: ' + tex('R = (10^{\\mathrm{dBZ}/10}/200)^{1/1.6}') + '.', 'A rate in millimeters per hour, times the minutes over 60, is a depth.'],
        why: A.map(function (a) { return a.name + ': ' + tex('(10^{' + fx(a.z / 10, 1) + '}/200)^{1/1.6} = ' + fx(a.R, 1)) + ' mm/h, and ' + tex(fx(a.R, 1) + ' \\times ' + a.t + '/60 = ' + fx(a.d, 1)) + ' mm. '; }).join('') +
          'The part that brings the most rain lasts ' + top.t + ' of the ' + time + ' minutes and brings ' + fx(100 * top.d / sum, 0) + '% of it.',
        meta: { kind: kind, py: '[v for z, t in [' + A.map(function (a) { return '(' + a.z + ', ' + a.t + ')'; }).join(', ') + '] for v in (earth.rain_rate(z), round(earth.rain_rate(z), 1) * t / 60)]' } });
    }
    // the right factor; then the factor of Z itself, the exponent used the wrong way round, and the ratio of the two numbers in dBZ
    const z1 = r.int(20, 42), dz = r.pick([5, 6, 7, 8, 9, 10, 11, 12, 13, 14]), z2 = z1 + dz, down = r.int(0, 1) === 1, right = Math.pow(10, dz / 16), wrong = [Math.pow(10, dz / 10), Math.pow(10, 0.16 * dz), z2 / z1];
    if (z2 > 52 || !spread(wrong.concat([right]), 0.15)) again();
    const say = function (x) { return 'About ' + (x < 9.95 ? fx(x, 1) : a4N(Number(x.toPrecision(2)))) + ' times'; };
    return mc(r, { prompt: (down ? 'As a shower dies, its echo weakens from ' + z2 + ' to ' + z1 + ' dBZ. ' : 'In a few minutes the echo of a growing shower strengthens from ' + z1 + ' to ' + z2 + ' dBZ. ') + a4Rain + (down ? ' About how many times as hard did it rain at first as it does at the end?' : ' About how many times as hard does it rain at the end as at first?'),
      right: say(right), wrong: wrong.map(say),
      hints: ['A difference in decibels stands for a ratio of the reflectivity factors, whatever their size.', 'The ratio of the factors is ' + tex('10^{\\Delta/10}') + ', with ' + tex('\\Delta') + ' the difference in dBZ. The rain rate follows ' + tex('Z^{1/1.6}') + '.'],
      why: tex('Z') + ' changes by a factor of ' + tex('10^{' + fx(dz / 10, 1) + '} = ' + tsg(wrong[0], 2)) + ', and the rain rate by ' + tex('10^{' + fx(dz / 10, 1) + '/1.6} = ' + fx(right, 1)) + '. The echo depends on the sixth power of the diameter of the drops, so it grows faster than the rain does.',
      meta: { kind: kind } });
  };
