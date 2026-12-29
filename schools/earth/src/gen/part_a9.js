  // ---------------------------------------------------------------------------------------------------------------------
  // A9, physical oceanography: geostrophic currents from the slope of the sea surface, Ekman transport and upwelling,
  // waves and their groups, shoaling swell and tsunamis. Symbols and constants as in A2: f, Omega, g = 9.81, 1025 kg/m³
  // ---------------------------------------------------------------------------------------------------------------------
  const a9Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), a9Grav = tex('g = 9.81\\ \\mathrm{m/s^2}');
  // the size of the Coriolis parameter with the printed Omega, as the solutions print it, and the line that finds it
  const a9f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const a9f4 = function (lat) { return Number(a9f(lat).toPrecision(4)); };
  const a9Lat = function (lat) { return Math.abs(lat) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const a9F = function (lat) { return tex((lat < 0 ? '|f|' : 'f') + ' = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(a9f(lat), 4)) + ' s⁻¹'; };
  const a9Side = function (r, lo, hi) { return (r.int(0, 1) ? 1 : -1) * r.int(lo, hi); };                 // a latitude in either hemisphere
  const a9Coast = function (r, lo, hi) { return r.int(0, 1) ? r.int(lo, hi) : -r.int(lo, Math.min(hi, 46)); };          // the same for a long coast: in the south the continents end
  // a number with commas and d decimals, in text and in math; three significant figures without powers of ten below ten million
  const a9N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−'); };
  const a9M = function (x, d) { return a9N(x, d).replace(/,/g, '{,}').replace('−', '-'); };
  const a9T3 = function (x) { return x >= 1000 && x < 1e7 ? a9N(Number(x.toPrecision(3))) : sg(x, 3); };
  const a9M3 = function (x) { return x >= 1000 && x < 1e7 ? a9M(Number(x.toPrecision(3))) : tsg(x, 3); };
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const a9Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const a9Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  const a9Compass = ['north', 'east', 'south', 'west'];
  // flows on the scale that altimeters see: speed in m/s, distance in km, latitude
  const a9Flows = [{ v: [0.6, 1.5, 0.01], d: [70, 130, 5], lat: [25, 42] }, { v: [0.15, 0.6, 0.01], d: [40, 90, 5], lat: [22, 46] }, { v: [0.02, 0.08, 0.001], d: [300, 700, 10], lat: [22, 50] }];
  // two layers with a thermocline between them: width in km, depth of the thermocline on its shallow side and how much deeper it is on the other, difference in density
  const a9Fronts = [{ rise: 'Across a strong ocean current the sea surface rises by ', side: 'the high side than under the low side', line: 'straight across a strong ocean current', w: [80, 130, 5], top: [120, 260, 10], more: [380, 620, 10], dr: [1.5, 2.3, 0.1], lat: [26, 42], v: [0.6, 1.6] },
    { rise: 'From the edge of an ocean eddy to its middle the sea surface rises by ', side: 'the middle than under the edge', line: 'from the edge of an ocean eddy to its middle', w: [45, 90, 5], top: [260, 420, 10], more: [70, 170, 10], dr: [1.4, 2.2, 0.1], lat: [22, 44], v: [0.12, 0.7] }];
  G['A9-03'] = function (r) {
    const kind = r.pick(['speed from the slope', 'distance from the speed', 'thermocline', 'line of heights', 'which way']);
    if (kind === 'speed from the slope') {
      const s = r.int(0, 2), q = a9Flows[s], lat = a9Side(r, q.lat[0], q.lat[1]), f = a9f(lat), d = r.step.apply(null, q.d), z = Math.round(100 * r.step.apply(null, q.v) * f * d * 1000 / 9.81), V = 9.81 * z / 100 / (f * d * 1000), high = r.int(0, 1) === 1;
      if (z < 5 || z > 150) again();
      a9Same(sg(9.81 * z / 100 / (a9f4(lat) * d * 1000), 3), sg(V, 3));
      const say = ['A satellite with a radar altimeter crosses a strong ocean current near ' + a9Lat(lat) + ', at a right angle to the flow. When the shape of the geoid and the tides have been taken out of its heights, the sea surface stands ' + z + ' cm higher on one side of the current than on the other, ' + d + ' km away.',
        'A satellite with a radar altimeter passes straight over the middle of an ocean eddy near ' + a9Lat(lat) + '. When the shape of the geoid and the tides have been taken out of its heights, the sea surface stands ' + z + ' cm ' + (high ? 'higher' : 'lower') + ' in the middle than at the edge, ' + d + ' km away.',
        'A map made from many years of satellite altimetry shows the mean height of the sea surface above the geoid. Over a broad, slow current near ' + a9Lat(lat) + ' the surface drops by ' + z + ' cm in ' + d + ' km, measured straight down the slope.'][s];
      return num({ prompt: say + ' Use ' + a9Grav + ' and ' + a9Om + '. How fast is the geostrophic current at the surface, on average over this distance? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Under the higher water the pressure is higher. In a steady current the Coriolis force balances the push that comes from this.', tex('V = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ', with ' + tex('\\Delta Z') + ' the difference in height and ' + tex('\\Delta n') + ' the distance straight across the flow, both in meters.'],
        why: a9F(lat) + ', so ' + tex('V = \\dfrac{9.81}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(z / 100, 2) + '}{' + a9M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. ' + ['This is an average over the whole width. In the core of the current, where the surface is steepest, the water runs faster.',
          'Seen from above, the water circles ' + (high === lat > 0 ? 'clockwise' : 'counterclockwise') + ', because in the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere it keeps the higher water on its ' + (lat < 0 ? 'left' : 'right') + '.',
          'That is only ' + fx(86.4 * Number(sg(V, 3)), 1) + ' km a day, but a flow this broad carries a great deal of water.'][s],
        meta: { kind: kind, py: 'earth.geostrophic_height(' + z + ' / 100, ' + d + ', ' + lat + ') * 9.81 / earth.g' } });
    }
    if (kind === 'distance from the speed') {
      const lat = a9Side(r, 20, 58), f = a9f(lat);
      if (r.int(0, 1)) {
        const c = r.pick([5, 10, 20]), V = r.step(0.1, 1.4, 0.05), x = 9.81 * c / 100 / (f * V) / 1000;
        if (x < 9 || x > 150) again();
        a9Same(sg(9.81 * c / 100 / (a9f4(lat) * V) / 1000, 3), sg(x, 3));
        return num({ prompt: 'A map of sea-surface height from satellite altimetry has a contour for every ' + c + ' cm. Drifting buoys near ' + a9Lat(lat) + ' move with the surface water at ' + fx(V, 2) + ' m/s, and the current is geostrophic. Use ' + a9Grav + ' and ' + a9Om + '. How far apart, out on the sea, are two neighboring contours there? Answer in kilometers to three significant figures.',
          answer: x, sf: 3, unit: 'km', hints: ['The speed of the current fixes the slope of the surface. How far must you go on this slope to climb from one contour to the next?', 'Solve ' + tex('V = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ' for the distance ' + tex('\\Delta n') + '.'],
          why: a9F(lat) + ', so ' + tex('\\Delta n = \\dfrac{g\\,\\Delta Z}{fV} = \\dfrac{9.81 \\times ' + fx(c / 100, 2) + '}{' + tsg(f, 4) + ' \\times ' + fx(V, 2) + '} = ' + a9M3(1000 * x)) + ' m, or ' + sg(x, 3) + ' km. The current runs along the contours, and where they crowd together it runs faster.',
          meta: { kind: kind, py: 'earth.solve(lambda x: earth.geostrophic_height(' + c + ' / 100, x, ' + lat + ') * 9.81 / earth.g - ' + V + ', 0.1, 9000)' } });
      }
      const e = r.step(1.5, 4, 0.5), dv = r.int(2, 8), x = 9.81 * e / (f * dv) / 1000;
      if (x < 30 || x > 320) again();
      a9Same(sg(9.81 * e / (a9f4(lat) * dv) / 1000, 3), sg(x, 3));
      return num({ prompt: 'The difference between two heights of the sea surface from an altimeter is uncertain by ' + fx(e, 1) + ' cm. An oceanographer wants the speed of the geostrophic surface current near ' + a9Lat(lat) + ' from such a difference, uncertain by no more than ' + dv + ' cm/s. Use ' + a9Grav + ' and ' + a9Om + '. How far apart, at the least, must the two heights be? Answer in kilometers to three significant figures.',
        answer: x, sf: 3, unit: 'km', hints: ['An error in the height difference looks just like a slope. Over a longer distance the same error makes a smaller false slope.', 'The false current is ' + tex('\\delta V = \\dfrac{g}{f}\\,\\dfrac{\\delta Z}{\\Delta n}') + '. Solve for the distance ' + tex('\\Delta n') + '.'],
        why: a9F(lat) + ', so ' + tex('\\Delta n = \\dfrac{9.81 \\times ' + fx(e / 100, 3) + '}{' + tsg(f, 4) + ' \\times ' + fx(dv / 100, 2) + '} = ' + a9M3(1000 * x)) + ' m, or ' + sg(x, 3) + ' km. Eddies much smaller than this are lost in the error. Closer to the equator ' + tex('f') + ' is smaller, and the same error in height does more harm.',
        meta: { kind: kind, py: '9.81 * (' + e + ' / 100) / (' + dv + ' / 100) / abs(earth.coriolis(' + lat + ')) / 1000' } });
    }
    if (kind === 'thermocline') {
      const q = r.pick(a9Fronts), lat = a9Side(r, q.lat[0], q.lat[1]), f = a9f(lat), W = r.step.apply(null, q.w), r1 = r.step(1024.4, 1025.6, 0.1), dr = r.step.apply(null, q.dr), r2 = roundTo(r1 + dr, 1), top = r.step.apply(null, q.top), more = r.step.apply(null, q.more);
      const z = dr / r1 * more, V = 9.81 * z / (f * W * 1000), layers = 'The water above the thermocline has a density of ' + fx(r1, 1) + ' kg/m³ and the water below it ' + fx(r2, 1) + ' kg/m³. Treat them as two uniform layers, with the deep one at rest. ';
      if (V < q.v[0] || V > q.v[1]) again();
      if (r.int(0, 1)) {
        const z2 = roundTo(z, 2), h = r1 * z2 / dr;
        a9Same(sg(h, 3), sg(roundTo(r1 * z2, 1) / dr, 3));
        return num({ prompt: q.rise + fx(z2, 2) + ' m. ' + layers + 'How much deeper does the thermocline lie under ' + q.side + '? Answer in meters to three significant figures.',
          answer: h, sf: 3, unit: 'm', hints: ['Water at rest feels no difference of pressure at its own level. What makes up for the extra water where the surface is high?', 'Light water in place of heavy water takes weight away. With ' + tex('\\Delta Z') + ' the rise of the surface and ' + tex('\\Delta h') + ' the difference in the depth of the thermocline, ' + tex('\\rho_1\\,\\Delta Z = (\\rho_2 - \\rho_1)\\,\\Delta h') + '.'],
          why: tex('\\Delta h = \\dfrac{' + fx(r1, 1) + ' \\times ' + fx(z2, 2) + '}{' + fx(r2, 1) + ' - ' + fx(r1, 1) + '} = ' + sg(h, 3)) + ' m. The thermocline slopes the other way from the surface and about ' + roundTo(r1 / dr / 10, 0) * 10 + ' times as steeply. A ship finds that slope with a few casts, while the slope of the surface takes a satellite.',
          meta: { kind: kind, py: fx(z2, 2) + ' / (' + r2 + ' / ' + r1 + ' - 1)' } });
      }
      const z4 = Number(sg(z, 4)), bot = top + more;
      a9Same(sg(9.81 * z4 / (a9f4(lat) * W * 1000), 3), sg(V, 3));
      return num({ prompt: 'Two casts, ' + W + ' km apart on a line ' + q.line + ' near ' + a9Lat(lat) + ', find the thermocline at a depth of ' + top + ' m and of ' + bot + ' m. ' + layers + 'Use ' + a9Grav + ' and ' + a9Om + '. How fast does the upper layer flow, on average between the casts? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Find the slope of the sea surface first. It must hide the slope of the thermocline from the deep water, which is at rest.', 'The surface stands higher over the deeper thermocline, by ' + tex('\\Delta Z = \\dfrac{\\rho_2 - \\rho_1}{\\rho_1}\\,\\Delta h') + '. Then ' + tex('V = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + '.'],
        why: 'The surface stands ' + tex('\\Delta Z = \\dfrac{' + fx(dr, 1) + '}{' + fx(r1, 1) + '} \\times ' + more + ' = ' + sg(z, 4)) + ' m higher over the deeper thermocline. With ' + a9F(lat) + ', ' + tex('V = \\dfrac{9.81 \\times ' + sg(z, 4) + '}{' + tsg(f, 4) + ' \\times ' + a9M(1000 * W) + '} = ' + tsg(V, 3)) + ' m/s. If the deep water moved too, its speed would have to be added.',
        meta: { kind: kind, py: '9.81 * (' + r2 + ' - ' + r1 + ') / ' + r1 + ' * (' + bot + ' - ' + top + ') / (' + W + 'e3 * abs(earth.coriolis(' + lat + ')))' } });
    }
    if (kind === 'line of heights') {
      const eddy = r.int(0, 1) === 1, high = r.int(0, 1) === 1, lat = a9Side(r, 24, 46), f = Math.sign(lat) * a9f(lat), s = r.step(40, 70, 5), a = r.int(8, 24);
      let h = eddy ? [a, a + r.int(16, 34), a + r.int(16, 34), a + r.int(-4, 4)] : [a, a + r.int(4, 12), 0, 0];
      if (!eddy) { h[2] = h[1] + r.int(34, 74); h[3] = h[2] + r.int(4, 12); }
      if (eddy && !high) h = h.map(function (x) { return 70 - x; });
      if (!eddy && !high) h = h.slice().reverse();
      const dz = [0, 1, 2].map(function (i) { return h[i + 1] - h[i]; }), v = dz.map(function (d) { return 9.81 * d / 100 / (f * s * 1000); });
      if (v.some(function (x) { return Math.abs(x) < 0.045 || Math.abs(x) > 1.6; })) again();
      v.forEach(function (x, i) { a9Same(fx(9.81 * dz[i] / 100 / (Math.sign(lat) * a9f4(lat) * s * 1000), 2), fx(x, 2)); });
      const fs = lat < 0 ? '(' + tsg(f, 4) + ')' : tsg(f, 4), pt = ['A', 'B', 'C', 'D'];
      return tb({ prompt: 'On a map of sea-surface height from satellite altimetry, heights are read at four points, A, B, C and D, along a line that runs due east near ' + a9Lat(lat) + '. Each point lies ' + s + ' km from the one before. Use ' + a9Grav + ' and ' + a9Om + '. For each stretch of the line fill in the mean speed at which the geostrophic surface current crosses it, in m/s to two decimal places. Count a current toward the north as positive and one toward the south as negative.',
        header: ['Stretch', 'Height at its western end (cm)', 'Height at its eastern end (cm)', 'Current toward the north (m/s)'],
        rows: v.map(function (x, i) { return [pt[i] + ' to ' + pt[i + 1], String(h[i]), String(h[i + 1]), a9Cell(x, 2, 0.01)]; }),
        hints: ['Does the surface rise or fall toward the east? In the Northern Hemisphere high water lies on the right of the current, in the Southern on its left.', tex('v = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta x}') + ', with the rise toward the east in meters. South of the equator ' + tex('f') + ' is negative.'],
        why: tex('f = 2\\Omega\\sin' + (lat < 0 ? '(' + lat + '^\\circ)' : ' ' + lat + '^\\circ') + ' = ' + tsg(f, 4)) + ' s⁻¹. ' + v.map(function (x, i) { return pt[i] + ' to ' + pt[i + 1] + ': ' + tex('\\dfrac{9.81 \\times ' + (dz[i] < 0 ? '(' + fx(dz[i] / 100, 2) + ')' : fx(dz[i] / 100, 2)) + '}{' + fs + ' \\times ' + a9M(1000 * s) + '} = ' + fx(x, 2)) + ' m/s. '; }).join('') +
          (eddy ? 'The water runs north on one side and south on the other: the line crosses an eddy with a ' + (high ? 'high' : 'low') + ' center.' : 'Most of the flow is in the middle stretch, where the surface is steepest.'),
        meta: { kind: kind, py: '[9.81 * dz / 100 / (' + s + 'e3 * earth.coriolis(' + lat + ')) for dz in (' + [0, 1, 2].map(function (i) { return h[i + 1] + ' - ' + h[i]; }).join(', ') + ')]' } });
    }
    // the surface rises toward `up`; the flow is a quarter turn to the left of that in the north, to the right in the south
    const floats = r.int(0, 1) === 1, lat = a9Side(r, 20, 52), f = a9f(lat), up = r.int(0, 3), W = r.step(60, 240, 10), z = Math.round(100 * r.step(0.12, floats ? 0.6 : 1.1, 0.01) * f * W * 1000 / 9.81), V = 9.81 * z / 100 / (f * W * 1000), to = (up + (lat < 0 ? 1 : 3)) % 4;
    if (z < 8 || z > 110) again();
    a9Same(sg(9.81 * z / 100 / (a9f4(lat) * W * 1000), 2), sg(V, 2));
    const text = function (k, v) { return 'Toward the ' + a9Compass[k % 4] + ' at about ' + sg(v, 2) + ' m/s'; };
    return mc(r, { prompt: (floats ? 'Two floats that measure temperature and salinity drift ' + W + ' km apart near ' + a9Lat(lat) + ', one due ' + a9Compass[up] + ' of the other. Their profiles show that the column of water above 1,500 m stands ' + z + ' cm taller at the ' + a9Compass[up] + 'ern float. Take the water at 1,500 m to be at rest, and suppose that the sea surface slopes only along the line between the floats.'
        : 'Satellite altimetry shows that the sea surface near ' + a9Lat(lat) + ' stands ' + z + ' cm higher at the ' + a9Compass[up] + 'ern end of a line ' + W + ' km long than at its ' + a9Compass[(up + 2) % 4] + 'ern end. The line runs straight down the slope of the surface.') + ' Use ' + a9Grav + ' and ' + a9Om + '. Which way does the geostrophic current at the surface flow there, and how fast?',
      right: text(to, V), wrong: [text(to + 2, V), text(up + 2, V), text(to, 2 * V)],
      hints: ['The current does not run down the slope. It runs along it, with the high water on one hand.', 'High water lies on the right of the flow in the Northern Hemisphere and on its left in the Southern. The speed is ' + tex('V = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ' with ' + tex('f = 2\\Omega\\sin\\varphi') + '.'],
      why: a9F(lat) + ', so ' + tex('V = \\dfrac{9.81 \\times ' + fx(z / 100, 2) + '}{' + tsg(f, 4) + ' \\times ' + a9M(1000 * W) + '} = ' + sg(V, 2)) + ' m/s. The high water is in the ' + a9Compass[up] + '. In the ' + (lat < 0 ? 'Southern Hemisphere it lies on the left' : 'Northern Hemisphere it lies on the right') + ' of the current, which therefore flows toward the ' + a9Compass[to] + '. Leaving the 2 out of ' + tex('f = 2\\Omega\\sin\\varphi') + ' would double the speed.',
      meta: { kind: kind } });
  };

  const a9Water = 'The density of seawater is 1025 kg/m³. ', a9Wind = tex('\\tau = \\rho_\\mathrm{a}C_\\mathrm{d}U^2') + ', with ' + tex('\\rho_\\mathrm{a} = 1.2') + ' kg/m³ and ' + tex('C_\\mathrm{d} = 1.3\\times10^{-3}');
  G['A9-04'] = function (r) {
    const kind = r.pick(['volume along a coast', 'wind from the flow', 'slanting wind', 'between two winds', 'most upwelling']);
    if (kind === 'volume along a coast') {
      const lat = a9Coast(r, 10, 46), f = a9f(lat), tau = r.step(0.03, 0.17, 0.005), M = tau / (1025 * f), m4 = Number(sg(tau / (1025 * a9f4(lat)), 4)), way = r.int(0, 2), L = r.step(120, 900, 20), n = r.int(3, 9);
      if (M > 3.2) again();                                                                               // strong upwelling, off Peru for instance, moves 2 to 3 m²/s
      const start = r.pick(['For days the wind has blown steadily along a straight coast near ', 'A steady wind blows along a straight coast near ']) + a9Lat(lat) + ' and drives the surface water out to sea. Its stress on the water is ' + fx(tau, 3) + ' Pa. ' + a9Water + 'Use ' + a9Om + '. ';
      const line = a9F(lat) + ', so the transport is ' + tex('\\dfrac{\\tau}{\\rho ' + (lat < 0 ? '|f|' : 'f') + '} = \\dfrac{' + fx(tau, 3) + '}{1025 \\times ' + tsg(f, 4) + '} = ' + sg(m4, 4)) + ' m²/s, that is, cubic meters a second from each meter of coast. ';
      const hint = 'The Coriolis force on the whole Ekman layer balances the stress of the wind, so each meter of coast loses ' + tex('\\dfrac{\\tau}{\\rho f}') + ' cubic meters a second.';
      if (way === 0) {
        const Q = M * L * 1000;
        a9Same(sg(m4 * L / 1000, 3), sg(Q / 1e6, 3));
        return num({ prompt: start + 'One sverdrup is ' + tex('10^6\\ \\mathrm{m^3/s}') + '. How much water does the Ekman layer carry away from ' + L + ' km of this coast? Answer in sverdrups to three significant figures.', answer: Q / 1e6, sf: 3, unit: 'sverdrups',
          hints: [hint, 'Multiply by the length of the coast in meters, then divide by a million.'],
          why: line + 'Over ' + L + ' km it is ' + tex(sg(m4, 4) + ' \\times ' + a9M(1000 * L) + ' = ' + a9M3(m4 * L * 1000)) + ' m³/s, or ' + sg(Q / 1e6, 3) + ' sverdrups. The same volume of cold water has to come up from below to replace it.',
          meta: { kind: kind, py: 'earth.ekman_transport(' + tau + ', ' + lat + ') * ' + L + ' / 1000' } });
      }
      if (way === 1) {
        a9Same(sg(100 * m4, 3), sg(100 * M, 3));
        return num({ prompt: start + 'Fishery scientists describe such a wind by an upwelling index: the volume that the Ekman layer carries out to sea each second from every 100 m of coast. What is the index here? Answer in m³/s for each 100 m, to three significant figures.', answer: 100 * M, sf: 3, unit: 'm³/s for each 100 m',
          hints: [hint, 'Then multiply by the length of coast that the index counts.'],
          why: line + 'From 100 m it is ' + tex(sg(m4, 4) + ' \\times 100 = ' + sg(100 * M, 3)) + ' m³/s. Nothing about the water below went into the sum: the index tells how much water comes up, not how cold or how rich it is.',
          meta: { kind: kind, py: '100 * earth.ekman_transport(' + tau + ', ' + lat + ')' } });
      }
      const Q = M * L * 1000 * 86400 * n / 1e9;
      a9Same(sg(m4 * L * 86400 * n / 1e6, 3), sg(Q, 3));
      return num({ prompt: start + 'One day is 86,400 s. How much deep water comes up along ' + L + ' km of this coast in ' + n + ' days to replace what the Ekman layer carries away? Answer in cubic kilometers to three significant figures.', answer: Q, sf: 3, unit: 'km³',
        hints: [hint, 'Multiply by the length of the coast in meters and by the time in seconds. One cubic kilometer is ' + tex('10^9') + ' cubic meters.'],
        why: line + 'In ' + n + ' days ' + L + ' km of coast lose ' + tex(sg(m4, 4) + ' \\times ' + a9M(1000 * L) + ' \\times ' + n + ' \\times 86{,}400 = ' + tsg(Q * 1e9, 3)) + ' m³, or ' + a9T3(Q) + ' km³. That would cover a strip 20 km wide along this coast to a depth of ' + fx(Number(Q.toPrecision(3)) * 1000 / (20 * L), 0) + ' m.',
        meta: { kind: kind, py: 'earth.ekman_transport(' + tau + ', ' + lat + ') * ' + L + 'e3 * ' + n + ' * 86400 / 1e9' } });
    }
    if (kind === 'wind from the flow') {
      const lat = a9Coast(r, 12, 46), f = a9f(lat), F = lat < 0 ? '|f|' : 'f';
      if (r.int(0, 1)) {
        const h = r.step(14, 40, 2), u = r.step(2, 8.5, 0.1), M = h * u / 100, tau = 1025 * f * M;
        if (tau < 0.03 || tau > 0.2) again();
        a9Same(sg(1025 * a9f4(lat) * M, 3), sg(tau, 3));
        return num({ prompt: 'Current meters on a mooring off a straight coast near ' + a9Lat(lat) + ' show that the upper ' + h + ' m of water move straight out to sea at ' + fx(u, 1) + ' cm/s on average, while a steady wind blows along the shore. Below that depth nothing moves offshore. ' + a9Water + 'Use ' + a9Om + ', and take the whole flow as Ekman transport. How large is the stress of the wind on the water? Answer in pascals to three significant figures.',
          answer: tau, sf: 3, unit: 'Pa', hints: ['How many cubic meters go out to sea each second from every meter of coast? The thickness of the layer and its speed tell.', 'That volume is ' + tex('\\dfrac{\\tau}{\\rho ' + F + '}') + '. Solve for the stress.'],
          why: 'Each meter of coast loses ' + tex(h + ' \\times ' + fx(u / 100, 3) + ' = ' + String(roundTo(M, 4))) + ' m²/s. With ' + a9F(lat) + ', ' + tex('\\tau = 1025 \\times ' + tsg(f, 4) + ' \\times ' + String(roundTo(M, 4)) + ' = ' + sg(tau, 3)) + ' Pa. The stress of the wind belongs to the whole layer: it does not matter how the flow is spread over the ' + h + ' m.',
          meta: { kind: kind, py: 'earth.solve(lambda t: earth.ekman_transport(t, ' + lat + ') - ' + h + ' * ' + u + ' / 100, 0, 5)' } });
      }
      const I = r.step(500, 2400, 50), U = Math.sqrt(1025 * f * I / 1000 / 0.00156), tau = Number(sg(1025 * a9f4(lat) * I / 1000, 4));
      if (U < 4.5 || U > 13.5) again();
      a9Same(fx(Math.sqrt(tau / 0.00156), 1), fx(U, 1));
      return num({ prompt: r.pick(['A fishery', 'A bed of kelp']) + ' on a straight coast near ' + a9Lat(lat) + ' does well when the Ekman layer carries at least ' + a9N(I) + ' m³ of surface water out to sea each second from every kilometer of coast, because deep water rich in nutrients then comes up. ' + a9Water + 'The stress of the wind is ' + a9Wind + '. Use ' + a9Om + '. How strong a wind along the shore does that take? Answer in m/s to one decimal place.',
        answer: U, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Work backward: from the volume to the transport for one meter of coast, then to the stress, then to the wind.', tex('\\tau = \\rho ' + F + 'M') + ', with ' + tex('M') + ' the transport in m²/s, and ' + tex('U = \\sqrt{\\tau/(\\rho_\\mathrm{a}C_\\mathrm{d})}') + '.'],
        why: 'One meter of coast loses ' + tex('M = ' + a9M(I) + '/1{,}000 = ' + fx(I / 1000, 2)) + ' m²/s. With ' + a9F(lat) + ', ' + tex('\\tau = 1025 \\times ' + tsg(f, 4) + ' \\times ' + fx(I / 1000, 2) + ' = ' + sg(tau, 4)) + ' Pa and ' + tex('U = \\sqrt{\\dfrac{' + sg(tau, 4) + '}{1.2 \\times 1.3\\times10^{-3}}} = ' + fx(U, 1)) + ' m/s. Twice the volume would take a wind only 1.4 times as strong, because the stress grows with the square of the wind.',
        meta: { kind: kind, py: 'earth.solve(lambda u: 1000 * earth.ekman_transport(earth.wind_stress(u), ' + lat + ') - ' + I + ', 0, 60)' } });
    }
    if (kind === 'slanting wind') {
      // the wind along the shore that moves water out to sea: from the north or from the south, by the side of the sea and the hemisphere
      const lat = a9Coast(r, 14, 46), f = a9f(lat), west = r.int(0, 1) === 1, north = west === lat > 0, th = r.step(15, 55, 5), turn = r.int(0, 1) ? 1 : -1, dir = ((north ? 0 : 180) + turn * th + 360) % 360, tau = r.step(0.05, 0.18, 0.005), M = tau * Math.cos(E().rad(th)) / (1025 * f), along = Number(sg(tau * Math.cos(E().rad(th)), 4));
      if (M > 3.2) again();
      a9Same(sg(1000 * along / (1025 * a9f4(lat)), 3), sg(1000 * M, 3));
      const ds = (dir < 100 ? '0' : '') + (dir < 10 ? '0' : '') + dir;
      return num({ prompt: 'A straight coast near ' + a9Lat(lat) + ' runs exactly north and south, with the sea on its ' + (west ? 'west' : 'east') + ' side. The wind blows from ' + ds + '°, counted clockwise from north, and its stress on the water is ' + fx(tau, 3) + ' Pa. ' + a9Water + 'Use ' + a9Om + '. How much water does the Ekman layer carry straight out to sea from each kilometer of coast? Answer in m³/s to three significant figures.',
        answer: 1000 * M, sf: 3, unit: 'm³/s', hints: ['Split the stress into a part along the shore and a part across it. Which of the two moves water straight away from the land?', 'The wind makes an angle ' + tex('\\theta') + ' with the shore, and ' + tex('\\tau\\cos\\theta') + ' runs along it. That part moves ' + tex('\\dfrac{\\tau\\cos\\theta}{\\rho ' + (lat < 0 ? '|f|' : 'f') + '}') + ' from each meter of coast.'],
        why: 'The wind makes an angle of ' + th + '° with the shore, so the stress along it is ' + tex(fx(tau, 3) + ' \\times \\cos ' + th + '^\\circ = ' + sg(along, 4)) + ' Pa. With ' + a9F(lat) + ', each kilometer loses ' + tex('\\dfrac{' + sg(along, 4) + '}{1025 \\times ' + tsg(f, 4) + '} \\times 1{,}000 = ' + a9M3(1000 * M)) + ' m³/s. The part of the stress across the shore, ' + tex(fx(tau, 3) + ' \\times \\sin ' + th + '^\\circ = ' + sg(tau * Math.sin(E().rad(th)), 3)) + ' Pa, moves water along the coast and brings nothing up.',
        meta: { kind: kind, py: '1000 * earth.ekman_transport(' + tau + ' * abs(math.cos(math.radians(' + dir + '))), ' + lat + ')' } });
    }
    if (kind === 'between two winds') {
      const south = r.int(0, 1) === 1, gyre = r.int(0, 2) > 0, p1 = gyre ? r.int(14, 22) : r.int(44, 50), p2 = gyre ? r.int(38, 48) : r.int(63, 71), t1 = gyre ? r.step(0.05, 0.11, 0.005) : r.step(0.08, 0.15, 0.005), t2 = gyre ? r.step(0.06, 0.13, 0.005) : r.step(0.03, 0.08, 0.005), sgn = south ? -1 : 1;
      const m = [t1 / (1025 * a9f(p1)), t2 / (1025 * a9f(p2))], L = 111000 * (p2 - p1), w = (gyre ? -1 : 1) * (m[0] + m[1]) / L * 3.156e7, m2 = m.map(function (x) { return roundTo(x, 2); });
      if (Math.abs(Math.abs(w) % 1 - 0.5) < 0.2) again();                                                  // a learner who rounds along the way must land on the same whole number
      a9Same(fx((gyre ? -1 : 1) * (m2[0] + m2[1]) / L * 3.156e7, 0), fx(w, 0));
      m.forEach(function (x, i) { a9Same(fx([t1, t2][i] / (1025 * a9f4([p1, p2][i])), 2), fx(x, 2)); });
      const la = [a9Lat(sgn * p1), a9Lat(sgn * p2)];
      return tb({ prompt: 'Over an invented ocean ' + (gyre ? 'the trade winds blow toward the west along ' + la[0] + ' and exert a stress of ' + fx(t1, 3) + ' Pa on the water. Along ' + la[1] + ' the westerlies blow toward the east, with a stress of ' + fx(t2, 3) + ' Pa.' : 'the westerlies blow toward the east along ' + la[0] + ' and exert a stress of ' + fx(t1, 3) + ' Pa on the water. Along ' + la[1] + ' polar winds blow toward the west, with a stress of ' + fx(t2, 3) + ' Pa.') +
          ' From west to east nothing changes. ' + a9Water + 'Use ' + a9Om + ', 111 km for each degree of latitude and ' + tex('3.156\\times10^7') + ' s for a year. Fill in the size of the Ekman transport across each line, in m²/s to two decimal places, and the mean vertical speed of the water at the base of the Ekman layer between the lines, in meters a year to the nearest whole number. Count upward as positive.',
        header: ['Quantity', 'Value'],
        rows: [['Transport across ' + la[0] + ' (m²/s)', a9Cell(m[0], 2, 0.01)], ['Transport across ' + la[1] + ' (m²/s)', a9Cell(m[1], 2, 0.01)], ['Vertical speed between the lines (meters a year)', a9Cell(w, 0)]],
        hints: ['Each transport is ' + tex('\\tau/(\\rho |f|)') + ', to the right of the wind in the Northern Hemisphere and to its left in the Southern. Do the two run toward each other or apart?', 'What the two bring in together must go down through the base of the layer, and what they take away must come up. Divide by the distance between the lines in meters.'],
        why: 'Across ' + la[0] + ' the transport is ' + tex('\\dfrac{' + fx(t1, 3) + '}{1025 \\times ' + tsg(a9f(p1), 4) + '} = ' + fx(m[0], 2)) + ' m²/s toward the ' + (gyre === south ? 'south' : 'north') + ', and across ' + la[1] + ' it is ' + tex('\\dfrac{' + fx(t2, 3) + '}{1025 \\times ' + tsg(a9f(p2), 4) + '} = ' + fx(m[1], 2)) + ' m²/s toward the ' + (gyre === south ? 'north' : 'south') + '. The two ' + (gyre ? 'run together' : 'draw apart') + ', so the water between the lines ' + (gyre ? 'sinks' : 'rises') + ': ' +
          tex((gyre ? '-' : '') + '\\dfrac{' + fx(m[0], 2) + ' + ' + fx(m[1], 2) + '}{' + a9M(L) + '} \\times 3.156\\times10^7 = ' + fx(w, 0)) + ' m a year. ' + (gyre ? 'This slow push downward keeps the great subtropical gyres turning.' : 'Such slow upward motion brings nutrients to the surface far from any coast.'),
        meta: { kind: kind, py: '[v for a, b in [(earth.ekman_transport(' + t1 + ', ' + p1 + '), earth.ekman_transport(' + t2 + ', ' + p2 + '))] for v in (a, b, ' + (gyre ? '-1' : '1') + ' * (a + b) / ((' + p2 + ' - ' + p1 + ') * 111e3) * 3.156e7)]' } });
    }
    // the right coast has the largest transport away from the land. The second loses less water: it has more stress at a higher latitude or a low latitude and little stress.
    // At the third the layer is pressed against the land, and at the fourth the wind blows straight out to sea
    const calm = r.int(0, 1) === 1, coast = function (lo, hi) { return { lat: a9Coast(r, lo, hi), west: r.int(0, 1) === 1 }; }, up = function (x) { return Math.ceil(100 * x - 1e-9) / 100; };
    const A = coast(calm ? 26 : 13, calm ? 40 : 27), B = coast(calm ? 12 : 39, calm ? 20 : 46), C = coast(10, 34), D = coast(10, 40);
    A.tau = calm ? r.step(0.1, 0.15, 0.01) : r.step(0.06, 0.1, 0.01);
    const top = 0.8 * A.tau * a9f(B.lat) / a9f(A.lat);                                                    // the second coast stays below this stress
    B.tau = calm ? r.step(0.03, 0.06, 0.01) : roundTo(A.tau + 0.01 * r.int(1, 4), 2);
    C.tau = roundTo(up(1.05 * A.tau * a9f(C.lat) / a9f(A.lat)) + 0.01 * r.int(0, 3), 2);
    D.tau = roundTo(up(1.05 * A.tau * a9f(D.lat) / a9f(A.lat)) + 0.01 * r.int(0, 3), 2);
    const off = function (c) { return c.west === c.lat > 0 ? 'north' : 'south'; }, M = [A, B, C, D].map(function (c) { return c.tau / (1025 * a9f(c.lat)); });
    A.from = off(A); B.from = off(B); C.from = off(C) === 'north' ? 'south' : 'north'; D.from = D.west ? 'east' : 'west';
    if (B.tau > top || Math.max(C.tau, D.tau) > 0.18 || Math.min(C.tau, D.tau) < 0.04 || new Set([A.lat, B.lat, C.lat, D.lat]).size < 4) again();
    const say = function (c) { return a9Lat(c.lat) + ', sea on the ' + (c.west ? 'west' : 'east') + ' side, wind from the ' + c.from + ', stress ' + fx(c.tau, 2) + ' Pa'; };
    return mc(r, { prompt: 'Four straight coasts run north and south. Each has a steady wind, and the choices give the latitude, the side on which the sea lies, the direction the wind comes from and its stress on the water. ' + a9Water + 'Use ' + a9Om + '. Along which coast does the most deep water come up?',
      right: say(A), wrong: [B, C, D].map(say),
      hints: ['First find the coasts where the Ekman layer moves away from the land: to the right of the wind in the Northern Hemisphere, to its left in the Southern.', 'Among those compare the transports ' + tex('\\tau/(\\rho |f|)') + ', not the stresses.'],
      why: 'Water leaves the land only at ' + a9Lat(A.lat) + ' and ' + a9Lat(B.lat) + '. The transports there are ' + tex('\\dfrac{' + fx(A.tau, 2) + '}{1025 \\times ' + tsg(a9f(A.lat), 4) + '} = ' + fx(M[0], 2)) + ' and ' + tex('\\dfrac{' + fx(B.tau, 2) + '}{1025 \\times ' + tsg(a9f(B.lat), 4) + '} = ' + fx(M[1], 2)) + ' m²/s: ' + (calm ? 'a low latitude does not make up for so weak a wind.' : 'a small ' + tex('f') + ' outweighs a strong wind.') + ' At ' + a9Lat(C.lat) + ' the layer moves toward the land and presses water down. At ' + a9Lat(D.lat) + ' the wind blows straight out to sea, so its Ekman transport runs along the shore.',
      meta: { kind: kind } });
  };

  // waves of the period T (s) in water of the depth h (m), with g = 9.81
  const a9Len = function (T, h) { const L0 = 9.81 * T * T / (2 * Math.PI); return E().bisect(function (L) { return L - L0 * Math.tanh(2 * Math.PI * h / L); }, 1e-6 * L0, L0 * 1.0000001); };
  const a9S = function (T) { return Number.isInteger(T) ? String(T) : fx(T, 1); };                       // a period in seconds: 12 or 12.5
  G['A9-09'] = function (r) {
    const kind = r.pick(['arrival of a swell', 'distance of the storm', 'depth from the crests', 'two waves', 'which wavelength']), pi4 = 4 * Math.PI;
    if (kind === 'arrival of a swell') {
      const T = r.step(12, 20, 0.5), D = r.step(1500, 9500, 50), c = 9.81 * T / pi4, t = D * 1000 / c / 86400;
      a9Same(fx(D * 1000 / Number(sg(c, 4)) / 86400, 2), fx(t, 2));
      return num({ prompt: 'A storm far out on the ocean raises a swell with a period of ' + a9S(T) + ' s. ' + r.pick(['A beach on an island', 'A harbor with an open entrance', 'An anchored buoy']) + ' lies ' + a9N(D) + ' km away, across deep water. Use ' + a9Grav + '. How long after they leave the storm do these waves arrive? Answer in days of 86,400 s, to two decimal places.',
        answer: t, dp: 2, tol: 0.01, unit: 'days', hints: ['A single crest runs forward through its group and dies out at the front. What moves on is the group, with the energy.', 'In deep water the group speed is half the phase speed: ' + tex('c_\\mathrm{g} = \\dfrac{gT}{4\\pi}') + '.'],
        why: tex('c_\\mathrm{g} = \\dfrac{9.81 \\times ' + a9S(T) + '}{4\\pi} = ' + sg(c, 4)) + ' m/s, and ' + tex('t = \\dfrac{' + a9M(1000 * D) + '}{' + sg(c, 4) + ' \\times 86{,}400} = ' + fx(t, 2)) + ' days. With the speed of the crests, twice as large, the forecast would be ' + fx(roundTo(t, 2) / 2, 1) + ' days too early.',
        meta: { kind: kind, py: D + 'e3 / (earth.group_speed(' + T + ', 1e5) * 9.81 / earth.GRAVITY) / 86400' } });
    }
    if (kind === 'distance of the storm') {
      const T1 = r.step(17, 22, 0.5), T2 = T1 - r.step(2.5, 6, 0.5), b = roundTo(1 / T2 - 1 / T1, 5), dt = Math.round(pi4 * r.step(1200, 11000, 100) * 1000 / 9.81 * (1 / T2 - 1 / T1) / 3600), D = 9.81 * dt * 3600 / (pi4 * (1 / T2 - 1 / T1)) / 1000;
      if (dt < 8 || dt > 96 || T2 < 12 || D > 12000) again();
      a9Same(sg(9.81 * dt * 3600 / (pi4 * b) / 1000, 3), sg(D, 3));
      return num({ prompt: r.pick(['On the beach of an island', 'At a buoy off a quiet coast']) + ' the first long swell from a distant storm comes in with a period of ' + a9S(T1) + ' s. In the next hours the period falls, and ' + dt + ' hours later it is ' + a9S(T2) + ' s. All these waves left the storm at the same time and crossed deep water. Use ' + a9Grav + '. How far away was the storm? Answer in kilometers to three significant figures.',
        answer: D, sf: 3, unit: 'km', hints: ['Long waves outrun short ones. How much time does the group with the longer period gain on the other for each meter of the way?', 'A group with period ' + tex('T') + ' travels at ' + tex('\\dfrac{gT}{4\\pi}') + ' and needs the time ' + tex('\\dfrac{4\\pi D}{gT}') + ' for the distance ' + tex('D') + '. Write the difference of the two times and solve it for ' + tex('D') + '.'],
        why: 'The difference of the two times is ' + tex('\\Delta t = \\dfrac{4\\pi D}{g}\\left(\\dfrac{1}{T_2} - \\dfrac{1}{T_1}\\right)') + '. Here ' + tex('\\dfrac{1}{' + a9S(T2) + '} - \\dfrac{1}{' + a9S(T1) + '} = ' + fx(b, 5)) + ' s⁻¹, so ' + tex('D = \\dfrac{9.81 \\times ' + dt + ' \\times 3{,}600}{4\\pi \\times ' + fx(b, 5) + '} = ' + tsg(1000 * D, 3)) + ' m, or ' + a9T3(D) + ' km. Nobody has to see the storm: the order in which its waves arrive tells how far they came.',
        meta: { kind: kind, py: 'earth.solve(lambda d: d * 1000 / (earth.group_speed(' + T2 + ', 1e5) * 9.81 / earth.GRAVITY) - d * 1000 / (earth.group_speed(' + T1 + ', 1e5) * 9.81 / earth.GRAVITY) - ' + dt + ' * 3600, 1, 60000)' } });
    }
    if (kind === 'depth from the crests') {
      const T = r.step(7, 15, 0.5), L = Math.round(a9Len(T, r.step(5, 32, 0.5))), L0 = 9.81 * T * T / (2 * Math.PI), q = L / L0, x = Math.atanh(q), h = L * x / (2 * Math.PI);
      if (q < 0.42 || q > 0.92) again();
      const q4 = roundTo(L / roundTo(L0, 1), 4), x4 = roundTo(Math.atanh(q4), 4);
      a9Same(fx(L * x4 / (2 * Math.PI), 1), fx(h, 1));
      return num({ prompt: r.pick(['An aerial photograph shows a regular swell over a bank of sand. ', 'A camera on a drone looks straight down on a regular swell over a flat part of the shelf. ']) + 'Neighboring crests are ' + L + ' m apart, and a buoy in the picture rises and falls once in ' + a9S(T) + ' s. Use ' + a9Grav + '. How deep is the water? Answer in meters to one decimal place.',
        answer: h, dp: 1, tol: 0.1, unit: 'm', hints: ['How long would waves of this period be in deep water? These are shorter, so they feel the bottom.', 'The dispersion relation is ' + tex('\\omega^2 = gk\\tanh kh') + ', or ' + tex('\\tanh\\dfrac{2\\pi h}{L} = \\dfrac{L}{L_0}') + ' with ' + tex('L_0 = \\dfrac{gT^2}{2\\pi}') + '. The inverse of the hyperbolic tangent is ' + tex('\\tanh^{-1}x = \\tfrac12\\ln\\dfrac{1 + x}{1 - x}') + '.'],
        why: tex('L_0 = \\dfrac{9.81 \\times ' + a9S(T) + '^2}{2\\pi} = ' + fx(L0, 1)) + ' m, so ' + tex('\\tanh\\dfrac{2\\pi h}{L} = \\dfrac{' + L + '}{' + fx(L0, 1) + '} = ' + fx(q4, 4)) + ' and ' + tex('\\dfrac{2\\pi h}{L} = ' + fx(x4, 4)) + '. Then ' + tex('h = \\dfrac{' + L + ' \\times ' + fx(x4, 4) + '}{2\\pi} = ' + fx(h, 1)) + ' m. The shallow-water rule ' + tex('L = T\\sqrt{gh}') + ' would have given ' + fx(L * L / (T * T * 9.81), 1) + ' m.',
        meta: { kind: kind, py: 'earth.solve(lambda h: 9.81 * (2 * math.pi / ' + L + ') * math.tanh(2 * math.pi * h / ' + L + ') - (2 * math.pi / ' + T + ') ** 2, 0.01, 2000)' } });
    }
    if (kind === 'two waves') {
      const W = [['Swell over a shelf', r.step(130, 260, 5), 1], ['Wind waves on a shallow sound', r.step(18, 46, 1), 2]].map(function (w) {
        const L = w[1], h = Math.round(L * r.step(0.08, 0.36, 0.01) * w[2]) / w[2], kh = 2 * Math.PI * h / L, c = Math.sqrt(9.81 * L / (2 * Math.PI) * Math.tanh(kh)), n = 0.5 * (1 + 2 * kh / Math.sinh(2 * kh));
        return { name: w[0], L: L, h: h, kh: kh, c: c, T: L / c, n: n, g: n * c };
      });
      W.forEach(function (w) {
        const c2 = roundTo(w.c, 2);
        a9Same(fx(Math.sqrt(9.81 * w.L / (2 * Math.PI) * Math.tanh(roundTo(w.kh, 3))), 2) + fx(w.L / c2, 1) + fx(roundTo(w.n, 3) * c2, 1) + fx(c2, 1), fx(w.c, 2) + fx(w.T, 1) + fx(w.g, 1) + fx(w.c, 1));
      });
      return tb({ prompt: 'Two trains of regular waves run over water of moderate depth. Use ' + a9Grav + '. Fill in the phase speed in m/s, the period in seconds and the group speed in m/s, all to one decimal place.',
        header: ['Waves', 'Wavelength (m)', 'Depth (m)', 'Phase speed (m/s)', 'Period (s)', 'Group speed (m/s)'],
        rows: W.map(function (w) { return [w.name, String(w.L), a9S(w.h), a9Cell(w.c, 1), a9Cell(w.T, 1, 0.1), a9Cell(w.g, 1, 0.1)]; }),
        hints: ['Neither the deep-water rule nor the shallow-water rule fits here. The full dispersion relation is ' + tex('\\omega^2 = gk\\tanh kh') + ', with ' + tex('k = 2\\pi/L') + '.', 'So ' + tex('c = \\sqrt{\\dfrac{g}{k}\\tanh kh}') + ', ' + tex('T = L/c') + ' and ' + tex('c_\\mathrm{g} = \\dfrac{c}{2}\\left(1 + \\dfrac{2kh}{\\sinh 2kh}\\right)') + ', with ' + tex('kh') + ' in radians.'],
        why: W.map(function (w) { return w.name + ': ' + tex('kh = \\dfrac{2\\pi \\times ' + a9S(w.h) + '}{' + w.L + '} = ' + fx(w.kh, 3)) + ', ' + tex('c = \\sqrt{\\dfrac{9.81 \\times ' + w.L + '}{2\\pi}\\tanh ' + fx(w.kh, 3) + '} = ' + fx(w.c, 2)) + ' m/s, ' + tex('T = ' + w.L + '/' + fx(w.c, 2) + ' = ' + fx(w.T, 1)) + ' s and ' + tex('c_\\mathrm{g} = ' + fx(w.n, 3) + ' \\times ' + fx(w.c, 2) + ' = ' + fx(w.g, 1)) + ' m/s. '; }).join('') + 'The ratio of the two speeds is 0.5 in deep water and grows to 1 in shallow water, so waves that feel the bottom pass through their groups more slowly.',
        meta: { kind: kind, py: '[v for L, h in ((' + W.map(function (w) { return w.L + ', ' + w.h; }).join('), (') + ')) for k in [2 * math.pi / L] for w in [math.sqrt(9.81 * k * math.tanh(k * h))] for v in (w / k, 2 * math.pi / w, (math.sqrt(9.81 * k * 1.00001 * math.tanh(k * 1.00001 * h)) - math.sqrt(9.81 * k * 0.99999 * math.tanh(k * 0.99999 * h))) / (0.00002 * k))]' } });
    }
    // lengths that real mistakes give: deep water, shallow water, one pass of the formula with L0 inside, the group speed times the period
    const T = r.step(7, 15, 1), L0 = 9.81 * T * T / (2 * Math.PI), h = r.int(Math.ceil(0.078 * L0), Math.floor(0.2 * L0)), L = a9Len(T, h);
    const x2 = 4 * Math.PI * h / L, short = r.int(1, 3), longer = [['the rule for deep water', L0], ['the rule for shallow water, ' + tex('T\\sqrt{gh}'), T * Math.sqrt(9.81 * h)]];
    const pool = r.shuffle([['putting ' + tex('L_0') + ' for ' + tex('L') + ' on the right-hand side and stopping there', L0 * Math.tanh(2 * Math.PI * h / L0)], ['the group speed of deep water times the period', L0 / 2], ['the group speed at this depth times the period', L / 2 * (1 + x2 / Math.sinh(x2))]]).slice(0, short).concat(r.shuffle(longer).slice(0, 3 - short));
    const whole = function (x) { return Math.round(x); }, text = function (x) { return 'About ' + whole(x) + ' m'; };
    if (!spread([L].concat(pool.map(function (p) { return p[1]; })), 0.08)) again();
    a9Same(fx(roundTo(L0, 1) * Math.tanh(2 * Math.PI * h / whole(L)), 0), fx(L, 0));
    pool.sort(function (a, b) { return a[1] - b[1]; });
    return mc(r, { prompt: r.pick(['A swell with a period of ', 'A train of regular waves with a period of ']) + T + ' s runs over ' + r.pick(['a wide bank', 'a level part of the shelf']) + ' where the water is ' + h + ' m deep. Use ' + a9Grav + '. How long are the waves there?',
      right: text(L), wrong: pool.map(function (p) { return text(p[1]); }),
      hints: ['Find the length that this period has in deep water first. Is the depth more than half of it, less than a twentieth, or in between?', 'In between, the length must satisfy ' + tex('L = L_0\\tanh\\dfrac{2\\pi h}{L}') + ' with ' + tex('L_0 = \\dfrac{gT^2}{2\\pi}') + '. Put each length into the right-hand side and see which one comes back.'],
      why: tex('L_0 = \\dfrac{9.81 \\times ' + T + '^2}{2\\pi} = ' + fx(L0, 1)) + ' m, and ' + tex(fx(L0, 1) + ' \\times \\tanh\\dfrac{2\\pi \\times ' + h + '}{' + whole(L) + '} = ' + whole(L)) + ' m, so this length satisfies the relation. The others come from ' + pool[0][0] + ' (' + whole(pool[0][1]) + ' m), ' + pool[1][0] + ' (' + whole(pool[1][1]) + ' m), and ' + pool[2][0] + ' (' + whole(pool[2][1]) + ' m).',
      meta: { kind: kind } });
  };

  G['A9-10'] = function (r) {
    const kind = r.pick(['height of a tsunami', 'three stretches', 'sloping shelf', 'swell near the beach', 'reached first']), g = 9.81, cs = function (h) { return Math.sqrt(9.81 * h); };
    const rule = 'A tsunami is so long that its energy travels at ' + tex('\\sqrt{gh}') + ' in water of the depth ' + tex('h') + ', in the ocean as on the shelf. ';
    if (kind === 'height of a tsunami') {
      const way = r.int(0, 2), H1 = r.step(0.25, 0.9, 0.01), h1 = r.step(3400, 5200, 100), h2 = r.int(8, 20);
      if (way === 0) {
        const k = Math.pow(h1 / h2, 0.25), H2 = H1 * k;
        a9Same(fx(H1 * Number(sg(k, 4)), 2), fx(H2, 2));
        return num({ prompt: 'In the open ocean, where the water is ' + a9N(h1) + ' m deep, a tsunami is ' + fx(H1, 2) + ' m high. It runs straight toward a long, even coast. ' + rule + 'Neglect friction, breaking and the energy that is thrown back. How high is it where the water is ' + h2 + ' m deep? Answer in meters to two decimal places.',
          answer: H2, dp: 2, tol: 0.01, unit: 'm', hints: ['The wave slows down, but the same energy must pass every second. What has to grow?', 'The energy flux goes with ' + tex('H^2\\sqrt{gh}') + '. Where nothing narrows the wave, ' + tex('H_2 = H_1\\left(\\dfrac{h_1}{h_2}\\right)^{1/4}') + '.'],
          why: tex('H_2 = ' + fx(H1, 2) + ' \\times \\left(\\dfrac{' + a9M(h1) + '}{' + h2 + '}\\right)^{1/4} = ' + fx(H1, 2) + ' \\times ' + sg(k, 4) + ' = ' + fx(H2, 2)) + ' m. The wave has slowed from ' + fx(cs(h1), 0) + ' to ' + fx(cs(h2), 0) + ' m/s. A ship on the open sea would not notice it. Near the shore it is a danger.',
          meta: { kind: kind, py: 'math.sqrt(' + H1 + ' ** 2 * math.sqrt(9.81 * ' + h1 + ') / math.sqrt(9.81 * ' + h2 + '))' } });
      }
      if (way === 1) {
        const b1 = r.step(6, 15, 0.5), b2 = r.step(1.5, 5, 0.5), H = r.step(0.6, 1.6, 0.05), d1 = r.step(50, 130, 5), k1 = Math.pow(d1 / h2, 0.25), k2 = Math.sqrt(b1 / b2), H2 = H * k1 * k2;
        if (H2 > 0.7 * h2 || b1 / b2 < 1.8) again();
        a9Same(fx(H * Number(sg(k1, 4)) * Number(sg(k2, 4)), 2), fx(H2, 2));
        return num({ prompt: 'A tsunami enters a bay that narrows and gets shallower toward its head. At the mouth the bay is ' + fx(b1, 1) + ' km wide and ' + d1 + ' m deep, and the wave is ' + fx(H, 2) + ' m high. ' + rule + 'Neglect friction, breaking and the energy that is thrown back. How high is the wave where the bay is ' + fx(b2, 1) + ' km wide and ' + h2 + ' m deep? Answer in meters to two decimal places.',
          answer: H2, dp: 2, tol: 0.01, unit: 'm', hints: ['The same energy must pass each second through a section that is narrower as well as shallower.', 'The flux through a section of the width ' + tex('b') + ' goes with ' + tex('H^2\\sqrt{gh}\\,b') + ', so ' + tex('H_2 = H_1\\left(\\dfrac{h_1}{h_2}\\right)^{1/4}\\left(\\dfrac{b_1}{b_2}\\right)^{1/2}') + '.'],
          why: tex('H_2 = ' + fx(H, 2) + ' \\times \\left(\\dfrac{' + d1 + '}{' + h2 + '}\\right)^{1/4} \\times \\left(\\dfrac{' + fx(b1, 1) + '}{' + fx(b2, 1) + '}\\right)^{1/2} = ' + fx(H, 2) + ' \\times ' + sg(k1, 4) + ' \\times ' + sg(k2, 4) + ' = ' + fx(H2, 2)) + ' m. ' + (k2 > 1.03 * k1 ? 'The narrowing does more here than the shallow water does.' : k1 > 1.03 * k2 ? 'The shallow water does more here than the narrowing does.' : 'The narrowing and the shallow water add about equally here.') + ' Towns at the heads of such bays need a way to high ground.',
          meta: { kind: kind, py: '(' + H + ' ** 4 * ' + d1 + ' / ' + h2 + ' * (' + b1 + ' / ' + b2 + ') ** 2) ** 0.25' } });
      }
      const d = r.step(20, 90, 5), k0 = Math.pow(h1 / d, 0.25), Hd = roundTo(H1 * k0, 2), H0 = Hd / k0;
      a9Same(fx(Hd / Number(sg(k0, 4)), 2), fx(H0, 2));
      return num({ prompt: 'A pressure gauge on the shelf, where the water is ' + d + ' m deep, records a tsunami ' + fx(Hd, 2) + ' m high. The wave came straight in from an ocean ' + a9N(h1) + ' m deep. ' + rule + 'Neglect friction and the energy that is thrown back. How high was the wave in the open ocean? Answer in meters to two decimal places.',
        answer: H0, dp: 2, tol: 0.01, unit: 'm', hints: ['The same energy passes each second in the ocean and on the shelf. Where does the wave need the greater height for it?', 'The energy flux goes with ' + tex('H^2\\sqrt{gh}') + ', so ' + tex('H_1 = H_2\\left(\\dfrac{h_2}{h_1}\\right)^{1/4}') + '.'],
        why: tex('H_1 = \\dfrac{' + fx(Hd, 2) + '}{(' + a9M(h1) + '/' + d + ')^{1/4}} = \\dfrac{' + fx(Hd, 2) + '}{' + sg(k0, 4) + '} = ' + fx(H0, 2)) + ' m. A wave this low and hundreds of kilometers long can be seen on the open sea only by instruments that weigh the water from the seafloor.',
        meta: { kind: kind, py: 'earth.solve(lambda H: H ** 2 * math.sqrt(9.81 * ' + h1 + ') - ' + Hd + ' ** 2 * math.sqrt(9.81 * ' + d + '), 0, 50)' } });
    }
    if (kind === 'three stretches') {
      const S = [['Deep ocean', r.step(350, 2600, 50), r.step(3600, 5200, 100)], ['Continental slope', r.step(30, 90, 5), r.step(1100, 2000, 100)], ['Shelf', r.step(30, 130, 5), r.step(50, 140, 5)]].map(function (q) { const c = cs(q[2]); return { n: q[0], D: q[1], h: q[2], c: c, t: q[1] * 1000 / c / 60 }; });
      S.forEach(function (q) { a9Same(fx(q.D * 1000 / roundTo(q.c, 1) / 60, 1), fx(q.t, 1)); });
      const all = S.reduce(function (a, q) { return a + roundTo(q.t, 1); }, 0), way = S.reduce(function (a, q) { return a + q.D; }, 0);
      return tb({ prompt: 'A tsunami on its way to a coast crosses three stretches of water, each with the mean depth in the table. Its speed is ' + tex('\\sqrt{gh}') + '. Use ' + a9Grav + '. Fill in the speed on each stretch in m/s and the time that the wave needs for it in minutes, all to one decimal place.',
        header: ['Stretch', 'Length (km)', 'Mean depth (m)', 'Speed (m/s)', 'Time (minutes)'],
        rows: S.map(function (q) { return [q.n, a9N(q.D), a9N(q.h), a9Cell(q.c, 1), a9Cell(q.t, 1, 0.1)]; }),
        hints: ['The depth alone sets the speed of a wave this long.', 'Turn the length into meters, divide by the speed, and turn seconds into minutes.'],
        why: S.map(function (q) { return q.n + ': ' + tex('\\sqrt{9.81 \\times ' + a9M(q.h) + '} = ' + fx(q.c, 1)) + ' m/s and ' + tex('\\dfrac{' + a9M(1000 * q.D) + '}{' + fx(q.c, 1) + ' \\times 60} = ' + fx(q.t, 1)) + ' minutes. '; }).join('') + 'In all that is ' + fx(all, 1) + ' minutes. The shelf is ' + fx(100 * S[2].D / way, 0) + '% of the way and takes ' + fx(100 * roundTo(S[2].t, 1) / all, 0) + '% of the time.',
        meta: { kind: kind, py: '[v for D, h in ((' + S.map(function (q) { return q.D + ', ' + q.h; }).join('), (') + ')) for v in ((9.81 * h) ** 0.5, D / (9.81 * h) ** 0.5 * 1000 / 60)]' } });
    }
    if (kind === 'sloping shelf') {
      const L = r.step(40, 160, 5), h1 = r.step(120, 200, 5), h2 = r.int(5, 25), c1 = cs(h1), c2 = cs(h2), t = 2000 * L / (c1 + c2) / 60, mid = (h1 + h2) / 2;
      a9Same(fx(2000 * L / (roundTo(c1, 2) + roundTo(c2, 2)) / 60, 1), fx(t, 1));
      return num({ prompt: 'Tide gauges stand at the outer edge of a continental shelf, where the water is ' + h1 + ' m deep, and at ' + r.pick(['the end of a long pier', 'the entrance of a harbor']) + ', where it is ' + h2 + ' m deep. The two are ' + L + ' km apart, and between them the depth decreases evenly. A tsunami crosses the shelf straight from one to the other at the speed ' + tex('\\sqrt{gh}') + '. Use ' + a9Grav + '. How long does it take? Answer in minutes to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: 'minutes', hints: ['The wave slows down all the way in. A short piece ' + tex('dx') + ' takes the time ' + tex('dx/\\sqrt{gh}') + ', and the pieces have to be added up.', 'With an evenly changing depth the integral of ' + tex('dx/\\sqrt{gh}') + ' over the distance ' + tex('L') + ' is ' + tex('\\dfrac{2L}{\\sqrt{gh_1} + \\sqrt{gh_2}}') + '.'],
        why: 'The speeds at the two ends are ' + tex('\\sqrt{9.81 \\times ' + h1 + '} = ' + fx(c1, 2)) + ' and ' + tex('\\sqrt{9.81 \\times ' + h2 + '} = ' + fx(c2, 2)) + ' m/s. So ' + tex('t = \\dfrac{2 \\times ' + a9M(1000 * L) + '}{' + fx(c1, 2) + ' + ' + fx(c2, 2) + '} = ' + a9M(2000 * L / (roundTo(c1, 2) + roundTo(c2, 2)), 0)) + ' s, or ' + fx(t, 1) + ' minutes. With the mean depth of ' + fx(mid, mid % 1 ? 1 : 0) + ' m alone it would come out as ' + fx(1000 * L / cs(mid) / 60, 1) + ' minutes, too early, because the slow last part takes more than its share.',
        meta: { kind: kind, py: 'sum(' + L + 'e3 / 4000 / math.sqrt(9.81 * (' + h2 + ' + (' + h1 + ' - ' + h2 + ') * (k + 0.5) / 4000)) for k in range(4000)) / 60' } });
    }
    if (kind === 'swell near the beach') {
      const T = r.step(12, 19, 1), h = r.step(2, 7, 0.5), H0 = r.step(0.5, 1.6, 0.1), c0 = g * T / (2 * Math.PI), c2 = cs(h), Ks = Math.sqrt(c0 / 2 / c2), slant = r.int(0, 1) === 1;
      if (h / (T * c2) > 0.047 || H0 * Ks > 0.5 * h) again();
      const sea = 'Out at sea a swell with a period of ' + T + ' s is ' + fx(H0, 1) + ' m high, in water that is deep for it. ', to = 'the water is ' + fx(h, 1) + ' m deep, which is shallow for this swell', keep = 'Neglect friction, and suppose that the waves do not break yet. Use ' + a9Grav + '. ';
      if (!slant) {
        const H2 = H0 * Ks;
        a9Same(fx(H0 * Math.sqrt(Number(sg(c0 / 2, 4)) / Number(sg(c2, 4))), 2), fx(H2, 2));
        return num({ prompt: sea + 'It runs straight toward a beach. ' + r.pick(['At the end of a pier ', 'Over the outer sandbar ']) + to + '. ' + keep + 'How high is the swell there? Answer in meters to two decimal places.',
          answer: H2, dp: 2, tol: 0.01, unit: 'm', hints: ['The energy that comes in each second must also go out. It travels with the group, not with the crests.', 'The energy flux goes with ' + tex('H^2c_\\mathrm{g}') + ', with ' + tex('c_\\mathrm{g} = \\dfrac{gT}{4\\pi}') + ' in deep water and ' + tex('c_\\mathrm{g} = \\sqrt{gh}') + ' in shallow water.'],
          why: 'The energy travels at ' + tex('\\dfrac{9.81 \\times ' + T + '}{4\\pi} = ' + sg(c0 / 2, 4)) + ' m/s out at sea and at ' + tex('\\sqrt{9.81 \\times ' + fx(h, 1) + '} = ' + sg(c2, 4)) + ' m/s here, so ' + tex('H = ' + fx(H0, 1) + ' \\times \\sqrt{\\dfrac{' + sg(c0 / 2, 4) + '}{' + sg(c2, 4) + '}} = ' + fx(H2, 2)) + ' m. The crests slow down much more, from ' + fx(c0, 1) + ' to ' + fx(c2, 1) + ' m/s, but they do not carry the energy in deep water.',
          meta: { kind: kind, py: 'math.sqrt(' + H0 + ' ** 2 * earth.group_speed(' + T + ', 1e5) * 9.81 / earth.GRAVITY / math.sqrt(9.81 * ' + h + '))' } });
      }
      const a0 = r.step(20, 60, 5), s2 = Math.sin(E().rad(a0)) * c2 / c0, a2 = E().deg(Math.asin(s2)), s4 = roundTo(Math.sin(E().rad(a0)) * Number(sg(c2, 4)) / Number(sg(c0, 4)), 4);
      a9Same(fx(E().deg(Math.asin(s4)), 1), fx(a2, 1));
      return num({ prompt: 'Out at sea, in water that is deep for it, a swell with a period of ' + T + ' s comes in at a slant: its crests make an angle of ' + a0 + '° with the shore. The depth contours run straight and parallel to the shore. ' + r.pick(['Over the outer sandbar ', 'At the end of a pier ']) + to + '. Use ' + a9Grav + '. What angle do the crests make with the shore there? Answer in degrees to one decimal place.',
        answer: a2, dp: 1, tol: 0.1, unit: 'degrees', hints: ['One end of each crest reaches shallow water first and slows down. The crest swings round, as light does when it enters glass.', 'Snell\'s law holds for the speed of the crests: ' + tex('\\dfrac{\\sin\\theta_2}{\\sin\\theta_1} = \\dfrac{c_2}{c_1}') + ', with ' + tex('c_1 = \\dfrac{gT}{2\\pi}') + ' and ' + tex('c_2 = \\sqrt{gh}') + '.'],
        why: 'The crests run at ' + tex('\\dfrac{9.81 \\times ' + T + '}{2\\pi} = ' + sg(c0, 4)) + ' m/s out at sea and at ' + tex('\\sqrt{9.81 \\times ' + fx(h, 1) + '} = ' + sg(c2, 4)) + ' m/s here. So ' + tex('\\sin\\theta_2 = \\dfrac{' + sg(c2, 4) + '}{' + sg(c0, 4) + '} \\times \\sin ' + a0 + '^\\circ = ' + fx(s4, 4)) + ' and ' + tex('\\theta_2 = ' + fx(a2, 1) + '^\\circ') + '. That is why waves come up a beach almost parallel to it, wherever the wind that made them blew.',
        meta: { kind: kind, py: 'earth.snell(' + a0 + ', earth.wave_speed(' + T + ', 1e5) * 9.81 / earth.GRAVITY, math.sqrt(9.81 * ' + h + '))' } });
    }
    // [km of ocean, its depth, km of shelf, its depth], drawn until one coast is reached well before the others. The shortcuts are the shortest way, the deepest ocean and the narrowest shelf:
    // one of them, or none, names the right coast, a quarter of the draws each
    const time = function (q) { return (q[0] * 1000 / cs(q[1]) + q[2] * 1000 / cs(q[3])) / 60; }, rules = [function (q) { return -q[0] - q[2]; }, function (q) { return q[1]; }, function (q) { return -q[2]; }], want = r.int(0, 3);
    let Q = null;
    for (let n = 0; n < 500 && !Q; n++) {
      const c = [0, 1, 2, 3].map(function () { return [r.step(180, 1400, 10), r.step(1600, 5600, 100), r.step(6, 170, 2), r.step(50, 150, 5)]; }).sort(function (a, b) { return time(a) - time(b); });
      const fits = rules.every(function (f, i) { const v = c.map(f), top = Math.max.apply(null, v); return v.indexOf(top) === v.lastIndexOf(top) && (v[0] === top) === (i === want); });
      if (fits && time(c[1]) > 1.15 * time(c[0]) && time(c[0]) > 12) Q = c;
    }
    if (!Q) again();
    const t = Q.map(time), say = function (q) { return a9N(q[0]) + ' km of ocean ' + a9N(q[1]) + ' m deep, then ' + q[2] + ' km of shelf ' + q[3] + ' m deep'; };
    a9Same(fx(roundTo(60 * t[0], 0) / 60, 0), fx(t[0], 0));
    return mc(r, { prompt: 'An earthquake under the sea sends a tsunami toward four coasts. The choices give what the wave has to cross on its way to each. Its speed is ' + tex('\\sqrt{gh}') + ' in water of the depth ' + tex('h') + '. Use ' + a9Grav + '. Which coast does it reach first?',
      right: say(Q[0]), wrong: Q.slice(1).map(say),
      hints: ['Neither the distance nor the depth settles it alone. Work out a time for each part of the way.', 'The time is the length in meters over ' + tex('\\sqrt{gh}') + ', for the ocean and for the shelf. A wide shelf can cost more time than an ocean.'],
      why: 'Across ' + a9N(Q[0][0]) + ' km of ocean and ' + Q[0][2] + ' km of shelf the wave needs ' + tex('\\dfrac{' + a9M(1000 * Q[0][0]) + '}{\\sqrt{9.81 \\times ' + a9M(Q[0][1]) + '}} + \\dfrac{' + a9M(1000 * Q[0][2]) + '}{\\sqrt{9.81 \\times ' + Q[0][3] + '}} = ' + a9M(60 * t[0])) + ' s, or ' + fx(t[0], 0) + ' minutes. The others take ' + fx(t[1], 0) + ', ' + fx(t[2], 0) + ' and ' + fx(t[3], 0) + ' minutes. ' +
        ['Here the shortest way is also the quickest, although another coast has a narrower shelf.', 'Here the way across the deepest ocean is the quickest, although it is not the shortest.', 'Here the way with the narrowest shelf is the quickest, although it is not the shortest.', 'It is neither the shortest way nor the one across the deepest ocean nor the one with the narrowest shelf.'][want] + ' On a coast that has been shaken hard or long, go to high ground at once and do not wait for a warning.',
      meta: { kind: kind } });
  };
