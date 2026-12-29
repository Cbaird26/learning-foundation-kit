  // ---------------------------------------------------------------------------------------------------------------------
  // A2, dynamics I: the Coriolis parameter and drift, geostrophic, gradient and thermal wind, Ekman layers
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a2Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), a2Grav = tex('g = 9.81\\ \\mathrm{m/s^2}'), a2Rd = tex('R_\\mathrm{d} = 287\\ \\mathrm{J\\,kg^{-1}K^{-1}}');
  // the size of the Coriolis parameter with the printed Omega; a latitude (south negative) in text; the line of a solution that finds f
  const a2f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const a2Lat = function (lat, d) { return fx(Math.abs(lat), d || 0) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const a2F = function (lat) { return tex((lat < 0 ? '|f|' : 'f') + ' = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(a2f(lat), 4)) + ' s⁻¹'; };
  const a2Side = function (r, lo, hi) { return (r.int(0, 1) ? 1 : -1) * r.int(lo, hi); };          // a latitude in either hemisphere
  const a2Land = function (r, lo, hi) { return r.int(0, 1) ? r.int(lo, hi) : -r.int(lo, Math.min(hi, 50)); };          // the same for a place on land: in the south the continents end near 50°
  const a2N = function (x) { return x.toLocaleString('en-US'); };
  const a2M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a2Three = function (x) { return x >= 1000 ? a2M(Number(x.toPrecision(3))) : tsg(x, 3); };        // three significant figures in math: 1,360 and not a power of ten
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a2Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  const a2Compass = ['north', 'east', 'south', 'west'], a2Free = 'Suppose that neither the pilot nor the air opposes the Coriolis force on it. ';
  G['A2-03'] = function (r) {
    const kind = r.pick(['parameter', 'latitude', 'time to drift', 'two places', 'which side']);
    if (kind === 'parameter') {
      const s = r.pick([['A weather buoy floats at ', 68, 66], ['A lighthouse stands at ', 70, 54], ['An airport lies at ', 72, 53], ['A research ship drifts at ', 78, 70]]), south = r.int(0, 1), lat = (south ? -1 : 1) * r.step(5, s[1 + south], 0.5), f = Math.sign(lat) * a2f(lat);
      return num({ prompt: s[0] + a2Lat(lat, 1) + '. Use ' + a2Om + ' and count southern latitudes as negative. What is the Coriolis parameter there? Answer in s⁻¹ to three significant figures. Type a power of ten as 6.02e-3.',
        answer: f, sf: 3, unit: 's⁻¹', hints: ['Only the part of the rotation about the local vertical counts. That part is full at the pole and zero at the equator.', tex('f = 2\\Omega\\sin\\varphi') + ', and the sine of a negative angle is negative.'],
        why: tex('f = 2 \\times 7.292\\times10^{-5} \\times \\sin' + (lat < 0 ? '(' + fx(lat, 1) + '^\\circ)' : ' ' + fx(lat, 1) + '^\\circ') + ' = ' + tsg(f, 3)) + ' s⁻¹, ' + fx(100 * Math.abs(f) / 1.4584e-4, 0) + '% of its size at the pole. ' + (lat < 0 ? 'The minus sign says that moving air is turned to its left there.' : 'It is positive, so moving air is turned to its right there.'),
        meta: { kind: kind, py: 'earth.coriolis(' + lat + ')' } });
    }
    if (kind === 'latitude') {
      if (r.int(0, 1)) {
        const f = Number(a2f(r.step(14, 66, 0.1)).toPrecision(3)), s = f / (2 * 7.292e-5), la = E().deg(Math.asin(s));
        return num({ prompt: 'A computer model of a bay in the Northern Hemisphere treats the bay as flat and uses one value of the Coriolis parameter for all of it, ' + tex('f = ' + tsg(f, 3)) + ' s⁻¹. Use ' + a2Om + '. At what latitude is that value exact? Answer in degrees to one decimal place.',
          answer: la, dp: 1, tol: 0.1, unit: 'degrees', hints: ['The Coriolis parameter grows from zero at the equator to ' + tex('2\\Omega') + ' at the pole.', 'Solve ' + tex('f = 2\\Omega\\sin\\varphi') + ' for the sine first, and keep four figures of it.'],
          why: tex('\\sin\\varphi = \\dfrac{' + tsg(f, 3) + '}{2 \\times 7.292\\times10^{-5}} = ' + fx(s, 4)) + ', so ' + tex('\\varphi = ' + fx(la, 1) + '^\\circ') + '. North of that line the model turns the water too little, and south of it too much.',
          meta: { kind: kind, py: 'earth.solve(lambda la: earth.coriolis(la) - ' + f + ', 0, 89)' } });
      }
      const w = roundTo(E().deg(7.292e-5 * 3600) * Math.sin(E().rad(r.step(14, 62, 0.1))), 1), rate = E().rad(w) / 3600, s = rate / 7.292e-5, la = E().deg(Math.asin(s));
      return num({ prompt: 'A long pendulum hangs in the hall of a museum in the Northern Hemisphere. The plane of its swing turns over the floor at the rate ' + tex('\\Omega\\sin\\varphi') + ', which is half the Coriolis parameter. In one hour it turns by ' + fx(w, 1) + '°. Use ' + a2Om + ', in radians per second. At what latitude is the museum? Answer in degrees to one decimal place.',
        answer: la, dp: 1, tol: 0.1, unit: 'degrees', hints: ['Turn the angle for one hour into radians per second: multiply by ' + tex('\\pi/180') + ' and divide by 3,600.', 'That rate divided by ' + tex('\\Omega') + ' is the sine of the latitude.'],
        why: tex('\\dfrac{' + fx(w, 1) + ' \\times \\pi/180}{3{,}600} = ' + tsg(rate, 4)) + ' s⁻¹, so ' + tex('\\sin\\varphi = \\dfrac{' + tsg(rate, 4) + '}{7.292\\times10^{-5}} = ' + fx(s, 4)) + ' and ' + tex('\\varphi = ' + fx(la, 1) + '^\\circ') + '. At the pole the plane would turn right round in just under 24 hours, and at the equator not at all.',
        meta: { kind: kind, py: 'earth.solve(lambda la: math.degrees(earth.coriolis(la) / 2) * 3600 - ' + w + ', 0, 89)' } });
    }
    if (kind === 'time to drift') {
      const puck = r.int(0, 1) === 1, lat = puck ? r.int(44, 66) : a2Side(r, 22, 64), u = puck ? r.int(6, 14) : r.step(180, 250, 10), y = puck ? r.pick([0.5, 1, 1.5, 2]) : r.pick([1000, 2000, 3000, 5000]), f = a2f(lat), t = Math.sqrt(2 * y / (f * u)), side = lat < 0 ? 'left' : 'right';
      return num({ prompt: (puck ? 'A puck slides without friction over a wide frozen lake near ' + a2Lat(lat) + ', at ' + u + ' m/s. Use ' + a2Om + '. How long does it take to drift ' + fx(y, 1) + ' m to the ' + side + ' of the line it started on?'
          : 'An aircraft flies at ' + u + ' m/s near ' + a2Lat(lat) + '. ' + a2Free + 'Use ' + a2Om + '. How long does it take to drift ' + y / 1000 + ' km to the ' + side + ' of the line it started on?') + ' Answer in seconds to three significant figures.',
        answer: t, sf: 3, unit: 's', hints: ['The Coriolis acceleration points straight to the side and has the size ' + tex('fV') + ' for a speed ' + tex('V') + '. In so short a time it hardly changes.', 'A steady sideways acceleration ' + tex('a') + ' gives a drift of ' + tex('\\tfrac12 at^2') + '. Solve that for the time, with the drift in meters.'],
        why: a2F(lat) + ', so ' + tex('t = \\sqrt{\\dfrac{2 \\times ' + (puck ? fx(y, 1) : a2M(y)) + '}{' + tsg(f, 4) + ' \\times ' + u + '}} = ' + tsg(t, 3)) + ' s. ' +
          (puck ? 'By then the puck has slid about ' + a2N(roundTo(u * t / 10, 0) * 10) + ' m, so in an ordinary game nobody would notice.' : 'By then the aircraft has flown about ' + fx(u * t / 1000, 0) + ' km. A slight tilt of the wings is enough to stop the drift.'),
        meta: { kind: kind, py: 'math.sqrt(' + y + ' / (earth.OMEGA * math.sin(math.radians(' + Math.abs(lat) + ')) * ' + u + '))' } });
    }
    if (kind === 'two places') {
      const train = r.int(0, 1) === 1, la = [a2Side(r, train ? 10 : 6, train ? 22 : 18), train ? a2Land(r, 44, 62) : a2Side(r, 50, 70)], f = la.map(a2f);
      const names = [train ? 'In the tropics' : 'Over a tropical island', (train ? 'Far to the ' : 'Over a fjord far to the ') + (la[1] < 0 ? 'south' : 'north')];
      if (train) {
        const m = r.step(380, 520, 20), u = r.int(62, 84), F = f.map(function (x) { return m * x * u; });
        return tb({ prompt: 'Two trains of ' + m + ' tonnes run at ' + u + ' m/s on level, straight track, each at a different latitude. The rails must push each train sideways just hard enough to balance the Coriolis force, ' + tex('F = mfV') + '. One tonne is 1,000 kg. Use ' + a2Om + '. Fill in the size of the Coriolis parameter in units of ' + tex('10^{-5}') + ' s⁻¹ and the push in kilonewtons, all to two decimal places.',
          header: ['Train', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-5}') + ' s⁻¹)', 'Push of the rails (kN)'],
          rows: [0, 1].map(function (i) { return [names[i], a2Lat(la[i]), a2Cell(1e5 * f[i], 2), a2Cell(F[i], 2, 0.01)]; }),
          hints: ['The Coriolis parameter depends on the sine of the latitude; its size is the same north and south of the equator.', 'With the mass in tonnes the force comes out in kilonewtons.'],
          why: [0, 1].map(function (i) { return 'At ' + a2Lat(la[i]) + ' ' + a2F(la[i]) + ' and ' + tex(m + ' \\times ' + tsg(f[i], 4) + ' \\times ' + u + ' = ' + fx(F[i], 2)) + ' kN. '; }).join('') + 'Each train weighs about ' + a2N(roundTo(m * 9.81 / 10, 0) * 10) + ' kN, so no passenger can feel the push.',
          meta: { kind: kind, py: '[v for la in (' + la.map(Math.abs).join(', ') + ') for v in (1e5 * earth.coriolis(la), ' + m + ' * earth.coriolis(la) * ' + u + ')]' } });
      }
      const u = r.step(200, 260, 10), min = r.pick([8, 10, 12]), y = f.map(function (x) { return x * u * Math.pow(60 * min, 2) / 2000; });
      return tb({ prompt: 'Two aircraft fly at ' + u + ' m/s, each at a different latitude. ' + a2Free.replace('on it', 'on them') + 'Use ' + a2Om + ' and treat the sideways acceleration ' + tex('fV') + ' as steady. Fill in the size of the Coriolis parameter in units of ' + tex('10^{-5}') + ' s⁻¹ and the distance each aircraft has drifted to the side after ' + min + ' minutes in km, all to two decimal places.',
        header: ['Aircraft', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-5}') + ' s⁻¹)', 'Drift (km)'],
        rows: [0, 1].map(function (i) { return [names[i], a2Lat(la[i]), a2Cell(1e5 * f[i], 2), a2Cell(y[i], 2, 0.01)]; }),
        hints: ['The Coriolis parameter depends on the sine of the latitude; its size is the same north and south of the equator.', 'The drift is ' + tex('\\tfrac12 fV\\,t^2') + ', with the time in seconds.'],
        why: [0, 1].map(function (i) { return 'At ' + a2Lat(la[i]) + ' ' + a2F(la[i]) + ' and ' + tex('\\tfrac12 \\times ' + tsg(f[i], 4) + ' \\times ' + u + ' \\times ' + 60 * min + '^2 = ' + a2Three(1000 * y[i])) + ' m, or ' + fx(y[i], 2) + ' km. '; }).join('') +
          (la[0] * la[1] < 0 ? 'The northern aircraft drifts to its right and the southern one to its left.' : 'Both drift to their ' + (la[0] < 0 ? 'left' : 'right') + ', because both are in the ' + (la[0] < 0 ? 'Southern' : 'Northern') + ' Hemisphere.'),
        meta: { kind: kind, py: '[v for la in (' + la.map(Math.abs).join(', ') + ') for v in (1e5 * earth.coriolis(la), earth.coriolis(la) * ' + u + ' * (' + min + ' * 60) ** 2 / 2 / 1000)]' } });
    }
    const s = r.pick([['A survey drone', [20, 40, 2], [5, 12]], ['A small aircraft', [60, 90, 5], [4, 8]], ['A jet', [200, 250, 10], [3, 6]]]), u = r.step.apply(null, s[1]), min = r.int(s[2][0], s[2][1]), lat = a2Side(r, 22, 64), h = r.int(0, 3), side = a2Compass[(h + (lat < 0 ? 3 : 1)) % 4], other = a2Compass[(h + (lat < 0 ? 1 : 3)) % 4];
    const y = a2f(lat) * u * Math.pow(60 * min, 2) / 2, text = function (x, d) { return 'About ' + a2N(Number(x.toPrecision(2))) + ' m to the ' + d; };
    return mc(r, { prompt: s[0] + ' flies due ' + a2Compass[h] + ' at ' + u + ' m/s for ' + min + ' minutes near ' + a2Lat(lat) + '. ' + a2Free + 'Use ' + a2Om + '. How far from its first line is it at the end, and on which side?',
      right: text(y, side), wrong: [text(y, other), text(2 * y, side), text(y / 2, side)],
      hints: ['To which hand is a moving object turned in this hemisphere? Then find that side on the compass.', 'With the sideways acceleration ' + tex('fV') + ' the drift is ' + tex('\\tfrac12 fV\\,t^2') + ', where ' + tex('f = 2\\Omega\\sin\\varphi') + '.'],
      why: 'In the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere a moving object is turned to its ' + (lat < 0 ? 'left' : 'right') + ', which is the ' + side + ' side for one that heads ' + a2Compass[h] + '. Here ' + a2F(lat) + ', and ' + tex('\\tfrac12 \\times ' + tsg(a2f(lat), 4) + ' \\times ' + u + ' \\times ' + 60 * min + '^2 = ' + a2Three(y)) +
        ' m. Leaving out the ' + tex('\\tfrac12') + ' doubles the distance, and using ' + tex('\\Omega') + ' in place of ' + tex('2\\Omega') + ' halves it.',
      meta: { kind: kind } });
  };

  // motions by [name, typical speed in m/s, typical length in km, latitude]: broad ones, near geostrophic balance, and small ones, far from it
  const a2Broad = [['A winter storm over the ocean', [16, 26, 1], [900, 1500, 50], [42, 62]], ['The wind around a broad high', [10, 14, 1], [700, 1000, 50], [32, 50]], ['An eddy in the ocean', [0.4, 0.9, 0.1], [30, 50, 5], [25, 44]]];
  const a2Small = [['A sea breeze', [4, 8, 0.5], [25, 60, 5], [20, 44]], ['A wind blowing down a valley', [3, 7, 0.5], [15, 40, 5], [36, 52]], ['The cold outflow of a thunderstorm', [12, 20, 1], [15, 40, 5], [28, 44]]];
  G['A2-04'] = function (r) {
    const kind = r.pick(['isobars', 'height surface', 'gradient from the flow', 'two motions', 'best balance']);
    if (kind === 'isobars') {
      const lat = a2Side(r, 28, 66), rho = r.pick([1.15, 1.2, 1.25]), n = 4 * r.int(1, 3), top = 4 * r.int(247, 257), f = a2f(lat), d = roundTo(100 * n / (rho * f * r.step(8, 28, 0.5)) / 1e4, 0) * 10, V = 100 * n / (rho * f * d * 1000);
      if (d < 90 || d > 900) again();
      return num({ prompt: r.pick(['On a surface map of the ocean', 'On the surface map of a forecast'].concat(V < 15 ? [] : ['On the weather map of a windy day'])) + ' the ' + top + ' hPa isobar and the ' + (top - n) + ' hPa isobar run parallel to each other, ' + d + ' km apart, near ' + a2Lat(lat) + '. The density of the air is ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + '; one hectopascal is 100 Pa. What is the speed of the geostrophic wind between the two isobars? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['In geostrophic balance the pressure gradient force and the Coriolis force have the same size.', tex('V_\\mathrm{g} = \\dfrac{1}{\\rho f}\\,\\dfrac{\\Delta p}{\\Delta n}') + ', with the pressure difference in pascals and the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{' + a2M(100 * n) + '}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. It blows along the isobars with the low pressure on its ' + (lat < 0 ? 'right' : 'left') + '. Near the ground friction makes the real wind slower.',
        meta: { kind: kind, py: 'earth.geostrophic(' + n + ' * 100 / (' + d + ' * 1000), ' + lat + ', density=' + rho + ')' } });
    }
    if (kind === 'height surface') {
      const lat = a2Side(r, 26, 62), f = a2f(lat), sea = r.int(0, 2) === 0;
      if (sea) {
        const d = r.step(60, 160, 5), z = roundTo(r.step(0.4, 1.7, 0.05) * f * d * 1000 / 9.81, 2), V = 9.81 * z / (f * d * 1000);
        if (z < 0.2 || z > 1.4) again();
        return num({ prompt: 'A radar satellite finds that the sea surface stands ' + fx(z, 2) + ' m higher on one side of an ocean current than on the other. The current is ' + d + ' km wide and lies near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. If the current is geostrophic, how fast does the surface water flow on average? Answer in m/s to three significant figures.',
          answer: V, sf: 3, unit: 'm/s', hints: ['The slope of the sea surface makes the pressure gradient, and the Coriolis force on the moving water balances it.', tex('V_\\mathrm{g} = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ', with both lengths in meters.'],
          why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{9.81}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(z, 2) + '}{' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. The higher water is on the ' + (lat < 0 ? 'left' : 'right') + ' of the flow, because the current lies in the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere.',
          meta: { kind: kind, py: 'earth.geostrophic_height(' + z + ', ' + d + ', ' + lat + ') * 9.81 / earth.g' } });
      }
      const q = r.pick([[500, 60, 5880, 14, [14, 40, 0.5]], [300, 120, 9600, 24, [25, 62, 0.5]], [850, 30, 1530, 5, [8, 22, 0.5]]]), z = q[2] - q[1] * Math.round((q[3] * (Math.abs(lat) - 25)) / q[1]) - q[1] * r.int(0, 1), d = roundTo(9.81 * q[1] / (f * r.step.apply(null, q[4])) / 1e4, 0) * 10, V = 9.81 * q[1] / (f * d * 1000);
      return num({ prompt: 'On a chart of the ' + q[0] + ' hPa surface the ' + a2N(z) + ' m contour and the ' + a2N(z - q[1]) + ' m contour run side by side, ' + d + ' km apart, near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. What is the speed of the geostrophic wind between them? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['On a surface of constant pressure the slope of the surface takes the place of the pressure gradient.', tex('V_\\mathrm{g} = \\dfrac{g}{f}\\,\\dfrac{\\Delta Z}{\\Delta n}') + ', with both lengths in meters.'],
        why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} = \\dfrac{9.81}{' + tsg(f, 4) + '} \\times \\dfrac{' + q[1] + '}{' + a2M(1000 * d) + '} = ' + tsg(V, 3)) + ' m/s. No density is needed on a chart of this kind: at one latitude equal slopes mean equal geostrophic winds at every level.',
        meta: { kind: kind, py: 'earth.geostrophic_height(' + q[1] + ', ' + d + ', ' + lat + ') * 9.81 / earth.g' } });
    }
    if (kind === 'gradient from the flow') {
      const lat = a2Side(r, 28, 64), f = a2f(lat);
      if (r.int(0, 1)) {
        const V = r.int(8, 30), rho = r.pick([1.15, 1.2, 1.25]), d = 400 / (rho * f * V) / 1000;
        return num({ prompt: 'A forecaster draws isobars every 4 hPa. Near ' + a2Lat(lat) + ' the geostrophic wind is ' + V + ' m/s and the density of the air ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + '; one hectopascal is 100 Pa. How far apart are the isobars there? Answer in km to three significant figures.',
          answer: d, sf: 3, unit: 'km', hints: ['The wind sets the pressure gradient that balances it. How far must you go to cross 4 hPa?', tex('\\Delta n = \\dfrac{\\Delta p}{\\rho f V_\\mathrm{g}}') + ' gives the distance in meters.'],
          why: a2F(lat) + ', so ' + tex('\\Delta n = \\dfrac{400}{' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + V + '} = ' + a2Three(1000 * d)) + ' m, or ' + sg(d, 3) + ' km. At a lower latitude the same wind goes with isobars farther apart.',
          meta: { kind: kind, py: 'earth.solve(lambda d: earth.geostrophic(400 / (d * 1000), ' + lat + ', density=' + rho + ') - ' + V + ', 1, 9000)' } });
      }
      const V = r.step(0.4, 1.8, 0.1), d = r.step(60, 160, 10), z = f * V * d * 1000 / 9.81;
      if (z > 1.5) again();
      return num({ prompt: 'Drifting buoys show that an ocean current ' + d + ' km wide flows at ' + fx(V, 1) + ' m/s on average near ' + a2Lat(lat) + '. Use ' + a2Grav + ' and ' + a2Om + '. If the current is geostrophic, how much higher does the sea stand on one side of it than on the other? Answer in meters to three significant figures.',
        answer: z, sf: 3, unit: 'm', hints: ['The Coriolis force on the water has to be balanced by the push of a sloping surface.', tex('\\Delta Z = \\dfrac{fV_\\mathrm{g}\\,\\Delta n}{g}') + ', with the width in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta Z = \\dfrac{' + tsg(f, 4) + ' \\times ' + fx(V, 1) + ' \\times ' + a2M(1000 * d) + '}{9.81} = ' + tsg(z, 3)) + ' m. No sailor would notice so gentle a slope, but the radar of a satellite can measure it.',
        meta: { kind: kind, py: 'earth.solve(lambda z: earth.geostrophic_height(z, ' + d + ', ' + lat + ') * 9.81 / earth.g - ' + V + ', 0, 50)' } });
    }
    if (kind === 'two motions') {
      const A = [r.pick(a2Broad), r.pick(a2Small)].map(function (m) { const U = r.step.apply(null, m[1]), L = r.step.apply(null, m[2]), lat = a2Side(r, m[3][0], m[3][1]), f = a2f(lat); return { name: m[0], U: U, L: L, lat: lat, f: f, Ro: U / (f * L * 1000) }; });
      if (A[0].Ro < 0.1 || A[0].Ro > 0.35 || A[1].Ro < 1) again();
      return tb({ prompt: 'The Rossby number ' + tex('Ro = U/(fL)') + ' compares the acceleration of a flow with the Coriolis acceleration; ' + tex('U') + ' is a typical speed of the flow and ' + tex('L') + ' a typical length. Use ' + a2Om + '. For the two motions fill in the size of the Coriolis parameter in units of ' + tex('10^{-4}') + ' s⁻¹, to three decimal places, and the Rossby number, to two decimal places.',
        header: ['Motion', tex('U') + ' (m/s)', tex('L') + ' (km)', 'Latitude', 'Size of ' + tex('f') + ' (' + tex('10^{-4}') + ' s⁻¹)', tex('Ro')],
        rows: A.map(function (a) { return [a.name, String(a.U), a2N(a.L), a2Lat(a.lat), a2Cell(1e4 * a.f, 3), a2Cell(a.Ro, 2, 0.01)]; }),
        hints: [tex('f = 2\\Omega\\sin\\varphi') + '; its size is the same north and south of the equator.', 'Turn the length into meters. The Rossby number has no unit.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\dfrac{' + a.U + '}{' + tsg(a.f, 4) + ' \\times ' + a2M(1000 * a.L) + '} = ' + fx(a.Ro, 2)) + '. '; }).join('') + 'The first number is well below 1, so geostrophic balance is a fair first guess for that flow. In the second motion the acceleration is as large as the Coriolis effect or larger, and the balance fails.',
        meta: { kind: kind, py: '[v for U, L, la in [' + A.map(function (a) { return '(' + a.U + ', ' + a.L + ', ' + a.lat + ')'; }).join(', ') + '] for v in (1e4 * abs(earth.coriolis(la)), earth.rossby_number(U, L, la))]' } });
    }
    // [speed, length in km, latitude]: the right one first; then the slowest, the longest and the one nearest the pole
    const S = [[r.int(9, 15), r.step(1000, 1600, 100), r.int(36, 52)], [r.int(3, 6), r.step(20, 60, 10), r.int(28, 55)], [r.int(14, 22), r.step(2000, 2900, 100), r.int(3, 7)], [r.int(14, 22), r.step(80, 240, 20), r.int(66, 78)]], Ro = S.map(function (s) { return s[0] / (a2f(s[2]) * s[1] * 1000); });
    const best = r.int(0, 1) === 1;
    if (Ro.slice(1).some(function (x) { return x < 1.5 * Ro[0]; }) || S[0][2] === S[1][2] || (!best && Ro[1] < 1.4 * Math.max(Ro[2], Ro[3]))) again();
    const text = function (s) { return s[0] + ' m/s over ' + a2N(s[1]) + ' km at ' + a2Lat(s[2]); };
    return mc(r, { prompt: 'Four motions of the air are described by a typical speed, a typical length and a latitude. Use ' + a2Om + '. ' + (best ? 'For which of them is the geostrophic wind the best estimate of the real wind?' : 'Which of them feels the rotation of Earth the least?'),
      right: text(S[best ? 0 : 1]), wrong: S.filter(function (_, i) { return i !== (best ? 0 : 1); }).map(text),
      hints: [best ? 'The estimate is good where the air accelerates little beside the Coriolis acceleration.' : 'Rotation matters little where the air accelerates much more than the Coriolis force could make it.', 'Compare the Rossby numbers, ' + tex('Ro = U/(fL)') + ' with ' + tex('f = 2\\Omega\\sin\\varphi') + '.'],
      why: 'The Rossby numbers are ' + Ro.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 2) + ' at ' + a2Lat(S[i][2]); }).join(', ') + '. ' + (best ? 'The smallest marks the best balance. The slowest wind covers too short a distance, the longest motion lies too close to the equator, and a high latitude does not make up for a small size.' : 'The largest marks the motion that rotation touches least. It is the slowest of the four, but its air crosses so short a distance that it has no time to be turned.'),
      meta: { kind: kind } });
  };

  // pressure systems by [words, latitude, radius of the isobars in km, geostrophic wind in m/s]
  const a2Lows = [['The isobars of a winter low over the sea', [42, 62], [300, 900, 50], [18, 44]], ['The contours of a closed low on a 500 hPa chart', [34, 50], [300, 700, 50], [18, 40]], ['The isobars of a tropical storm', [12, 24], [120, 250, 10], [30, 70]]];
  const a2Quad = tex('V = -\\dfrac{fR}{2} + \\sqrt{\\dfrac{f^2R^2}{4} + fRV_\\mathrm{g}}'), a2QuadHigh = tex('V = \\dfrac{fR}{2} - \\sqrt{\\dfrac{f^2R^2}{4} - fRV_\\mathrm{g}}');
  G['A2-06'] = function (r) {
    const kind = r.pick(['around a low', 'around a high', 'gradient from the wind', 'limit of a high', 'two radii']);
    if (kind === 'around a low') {
      const s = r.pick(a2Lows), lat = a2Side(r, s[1][0], s[1][1]), R = r.step.apply(null, s[2]), Vg = r.int(s[3][0], s[3][1]), h = a2f(lat) * R * 500, V = -h + Math.sqrt(h * h + 2 * h * Vg);
      return num({ prompt: s[0] + ' near ' + a2Lat(lat) + ' are spaced for a geostrophic wind of ' + Vg + ' m/s. They curve around the center with a radius of ' + R + ' km. Use ' + a2Om + '. How fast does the wind blow there, above the layer that friction slows? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Around a low part of the pressure gradient force has to turn the air. Is what remains for the Coriolis force to balance more or less than on a straight path?', 'The balance is ' + tex('\\dfrac{V^2}{R} + fV = fV_\\mathrm{g}') + '. Its positive root is ' + a2Quad + '.'],
        why: a2F(lat) + ' and ' + tex('fR/2 = ' + fx(h, 2)) + ' m/s, so ' + tex('V = -' + fx(h, 2) + ' + \\sqrt{' + fx(h, 2) + '^2 + 2 \\times ' + fx(h, 2) + ' \\times ' + Vg + '} = ' + tsg(V, 3)) + ' m/s. That is ' + fx(100 * (1 - V / Vg), 0) + '% less than the geostrophic wind' + (Vg / h > 4 ? '. On so tight a curve the Coriolis force does little, and geostrophic balance is no guide.' : ', because part of the pressure gradient force is spent on turning the air.'),
        meta: { kind: kind, py: 'earth.gradient_wind(' + Vg + ', ' + R + ', ' + lat + ')' } });
    }
    if (kind === 'around a high') {
      const lat = a2Side(r, 28, 58), R = r.step(400, 1200, 50), Vg = r.int(7, 18), h = a2f(lat) * R * 500, d = h * h - 2 * h * Vg;
      if (d < 0.02 * h * h) again();
      const vals = [h - Math.sqrt(d), -h + Math.sqrt(h * h + 2 * h * Vg), Vg, h + Math.sqrt(d)];
      if (!spread(vals, 0.1)) again();
      const text = function (v) { return 'About ' + fx(v, 1) + ' m/s'; };
      return mc(r, { prompt: 'The isobars around ' + r.pick(['a summer high over the ocean', 'a slow high in the path of the westerlies', lat > 34 ? 'a winter high over a continent' : 'a broad high']) + ' near ' + a2Lat(lat) + ' are spaced for a geostrophic wind of ' + Vg + ' m/s, and they curve with a radius of ' + a2N(R) + ' km. Use ' + a2Om + '. Two speeds would balance the forces, and nature shows the smaller one. How fast does the wind blow around this high, above the layer of friction?',
        right: text(vals[0]), wrong: vals.slice(1).map(text),
        hints: ['Around a high the Coriolis force must balance the pressure gradient force and turn the air as well. Does that take a faster or a slower wind than on a straight path?', 'The balance is ' + tex('fV - \\dfrac{V^2}{R} = fV_\\mathrm{g}') + '. The smaller root is ' + a2QuadHigh + '.'],
        why: a2F(lat) + ' and ' + tex('fR/2 = ' + fx(h, 2)) + ' m/s, so ' + tex('V = ' + fx(h, 2) + ' - \\sqrt{' + fx(h, 2) + '^2 - 2 \\times ' + fx(h, 2) + ' \\times ' + Vg + '} = ' + fx(vals[0], 1)) + ' m/s, faster than the geostrophic wind. The balance for a low would give ' + fx(vals[1], 1) + ' m/s, and the other root for a high is ' + fx(vals[3], 1) + ' m/s.',
        meta: { kind: kind } });
    }
    if (kind === 'gradient from the wind') {
      const low = r.int(0, 1) === 1, lat = a2Side(r, 34, 60), f = a2f(lat), rho = r.pick([1, 1.1, 1.2]), R = low ? r.step(250, 700, 10) : r.step(500, 1200, 20), V = low ? r.int(14, 34) : r.int(7, 18), a = f * V, c = V * V / (R * 1000), g = 1000 * rho * (low ? a + c : a - c);
      if (!low && V > 0.42 * f * R * 1000) again();
      return num({ prompt: r.pick(['An aircraft above the layer of friction measures a wind of ', 'A balloon that drifts above the layer of friction shows a wind of ']) + V + ' m/s, ' + a2N(R) + ' km from the center of a ' + (low ? 'low' : 'high') + ' near ' + a2Lat(lat) + '. The isobars are circles around the center, and the density of the air is ' + fx(rho, 1) + ' kg/m³. Use ' + a2Om + '. How strong is the pressure gradient there? One pascal per meter is 1,000 hPa per 100 km. Answer in hPa per 100 km to three significant figures.',
        answer: g, sf: 3, unit: 'hPa per 100 km', hints: [low ? 'The pressure gradient force pulls toward the low. It has to balance the Coriolis force and also turn the air.' : 'Around a high the Coriolis force points inward. It balances the pressure gradient force, and part of it turns the air.', tex('\\dfrac{1}{\\rho}\\,\\dfrac{\\partial p}{\\partial n} = fV ' + (low ? '+' : '-') + ' \\dfrac{V^2}{R}') + ', with the radius in meters.'],
        why: a2F(lat) + ', so ' + tex('fV = ' + tsg(a, 4)) + ' m/s² and ' + tex('V^2/R = ' + tsg(c, 4)) + ' m/s². Then ' + tex(fx(rho, 1) + ' \\times (' + tsg(a, 4) + (low ? ' + ' : ' - ') + tsg(c, 4) + ') = ' + tsg(g / 1000, 3)) + ' Pa/m, or ' + sg(g, 3) + ' hPa per 100 km. A forecaster who took the wind for geostrophic would have found ' + sg(1000 * rho * a, 3) + ', too ' + (low ? 'little' : 'much') + '.',
        meta: { kind: kind, py: rho + ' * abs(earth.coriolis(' + lat + ')) * 1000 * earth.solve(lambda v: earth.gradient_wind(v, ' + R + ', ' + lat + ', low=' + (low ? 'True' : 'False') + ') - ' + V + ', 0.01, ' + (low ? 40 * V : 'abs(earth.coriolis(' + lat + ')) * ' + R + ' * 249.9999') + ')' } });
    }
    if (kind === 'limit of a high') {
      const lat = a2Side(r, 26, 60), f = a2f(lat), R = r.step(200, 900, 20), m = 1000 * R;
      if (r.int(0, 1)) {
        const rho = r.pick([1.15, 1.2, 1.25]), g = 1000 * rho * f * f * m / 4;
        if (g < 0.2) again();
        return num({ prompt: 'A high near ' + a2Lat(lat) + ' has isobars that curve with a radius of ' + R + ' km. The density of the air is ' + fx(rho, 2) + ' kg/m³. Use ' + a2Om + ' and neglect friction. What is the steepest pressure gradient for which a balanced wind can still blow around it? One pascal per meter is 1,000 hPa per 100 km. Answer in hPa per 100 km to three significant figures.',
          answer: g, sf: 3, unit: 'hPa per 100 km', hints: ['The balance is a quadratic equation for the speed. When does it stop having a real solution?', 'In ' + a2QuadHigh + ' the root needs ' + tex('V_\\mathrm{g} \\le fR/4') + '. Turn that geostrophic wind back into a gradient, ' + tex('\\rho fV_\\mathrm{g}') + '.'],
          why: a2F(lat) + ', so ' + tex('V_\\mathrm{g} \\le fR/4 = ' + fx(f * m / 4, 2)) + ' m/s, and ' + tex('\\rho fV_\\mathrm{g} = ' + fx(rho, 2) + ' \\times ' + tsg(f, 4) + ' \\times ' + fx(f * m / 4, 2) + ' = ' + tsg(g / 1000, 3)) + ' Pa/m, or ' + sg(g, 3) + ' hPa per 100 km. This is why isobars lie far apart near the center of a high. A low has no such limit.',
          meta: { kind: kind, py: rho + ' * earth.coriolis(' + lat + ') ** 2 * ' + R + ' * 1000 * 250' } });
      }
      const V = f * m / 2;
      if (V > 40) again();
      return num({ prompt: 'Around a high the isobars cannot be packed as closely as one likes. If they were any closer than a certain limit, no wind could balance the forces. One such high lies near ' + a2Lat(lat) + ', and its isobars curve with a radius of ' + R + ' km. Use ' + a2Om + ' and neglect friction. How fast does the wind blow when the isobars are just at the limit? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['The balance is a quadratic equation for the speed. At the limit its two solutions fall together.', 'In ' + a2QuadHigh + ' the root is zero at the limit.'],
        why: a2F(lat) + ', so ' + tex('V = \\dfrac{fR}{2} = \\dfrac{' + tsg(f, 4) + ' \\times ' + a2M(m) + '}{2} = ' + tsg(V, 3)) + ' m/s. The isobars alone would suggest half of this, a geostrophic wind of ' + tex('fR/4 = ' + tsg(V / 2, 3)) + ' m/s.',
        meta: { kind: kind, py: 'earth.gradient_wind(abs(earth.coriolis(' + lat + ')) * ' + R + ' * 250 * (1 - 1e-12), ' + R + ', ' + lat + ', low=False)' } });
    }
    const lat = a2Side(r, 32, 60), f = Number(a2f(lat).toPrecision(3)), R = [r.step(300, 600, 50), r.step(1000, 2000, 100)], Vg = r.int(6, 14), h = R.map(function (x) { return f * x * 500; });
    if (Vg > 0.46 * h[0]) again();
    const V = h.map(function (x) { return [-x + Math.sqrt(x * x + 2 * x * Vg), x - Math.sqrt(x * x - 2 * x * Vg)]; });
    return tb({ prompt: 'On one map the isobars have the same spacing everywhere, and it goes with a geostrophic wind of ' + Vg + ' m/s. In some places they curve around a low, in others around a high. The size of the Coriolis parameter is ' + tex(tsg(f, 3)) + ' s⁻¹ throughout. Fill in the speed of the wind above the layer of friction for two radii of curvature, in m/s to one decimal place. For the high take the smaller of the two balanced speeds.',
      header: ['Radius of the curve', 'Around a low (m/s)', 'Around a high (m/s)'],
      rows: R.map(function (x, i) { return [a2N(x) + ' km', a2Cell(V[i][0], 1), a2Cell(V[i][1], 1)]; }),
      hints: ['On a curve the pressure gradient force and the Coriolis force no longer balance: their difference turns the air.', 'Low: ' + a2Quad + '. High: ' + a2QuadHigh + '.'],
      why: R.map(function (x, i) { return 'At ' + a2N(x) + ' km ' + tex('fR/2 = ' + fx(h[i], 2)) + ' m/s, which gives ' + tex('-' + fx(h[i], 2) + ' + \\sqrt{' + fx(h[i], 2) + '^2 + 2 \\times ' + fx(h[i], 2) + ' \\times ' + Vg + '} = ' + fx(V[i][0], 1)) + ' m/s around the low and ' + tex(fx(h[i], 2) + ' - \\sqrt{' + fx(h[i], 2) + '^2 - 2 \\times ' + fx(h[i], 2) + ' \\times ' + Vg + '} = ' + fx(V[i][1], 1)) + ' m/s around the high. '; }).join('') +
        'The wider the curve, the closer both come to ' + Vg + ' m/s.',
      meta: { kind: kind, py: '[2 * ' + Vg + ' / (1 + math.sqrt(1 + s * 4 * ' + Vg + ' / (' + f + ' * R * 1000))) for R in (' + R.join(', ') + ') for s in (1, -1)]' } });
  };

  // layers of the atmosphere by the pressures at their bottom and top, in hPa
  const a2Slabs = [[850, 500], [850, 300], [700, 300], [1000, 500], [925, 500]];
  const a2Shear = function (f, dT, km, p1, p2) { return 287 / f * dT / (1000 * km) * Math.log(p1 / p2); };
  G['A2-07'] = function (r) {
    const kind = r.pick(['change with height', 'wind aloft', 'temperature contrast', 'layer by layer', 'where the cold air is']);
    const use = 'Use ' + a2Rd + ' and ' + a2Om + '. ';
    if (kind === 'change with height') {
      const where = r.pick(['Across a winter storm track', 'Off the east coast of a continent', 'Over a wide plain']), lat = where.indexOf('track') > 0 ? a2Side(r, 30, 62) : a2Land(r, 30, 62), f = a2f(lat), q = r.pick(a2Slabs), km = r.pick([500, 600, 800, 1000, 1200, 1500]), dT = roundTo(r.step(6, 18, 0.5) * km / 1000, 1), V = a2Shear(f, dT, km, q[0], q[1]);
      if (V < 8 || V > 62) again();
      return num({ prompt: where + ' near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C colder at a place ' + a2N(km) + ' km closer to the pole. ' + use + 'By how much does the west wind grow from ' + q[0] + ' to ' + q[1] + ' hPa, if it is geostrophic? Answer in m/s to three significant figures.',
        answer: V, sf: 3, unit: 'm/s', hints: ['Pressure falls faster with height in cold air. So the pressure surfaces tilt more and more toward the cold side the higher you go.', tex('\\Delta V_\\mathrm{g} = \\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + ', with the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta V_\\mathrm{g} = \\dfrac{287}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(dT, 1) + '}{' + a2M(1000 * km) + '} \\times \\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + tsg(V, 3)) + ' m/s. This is the change through the layer. The wind at ' + q[0] + ' hPa has to be added to find the wind at ' + q[1] + ' hPa.',
        meta: { kind: kind, py: 'earth.thermal_wind(' + dT + ', ' + km + ', ' + lat + ', ' + q[0] + ', ' + q[1] + ')' } });
    }
    if (kind === 'wind aloft') {
      const hot = r.int(0, 2) === 0, lat = hot ? r.int(13, 21) : a2Side(r, 32, 60), f = a2f(lat), q = hot ? r.pick([[925, 650], [925, 700], [850, 600]]) : r.pick([[850, 500], [850, 300], [700, 300]]), dT = hot ? r.step(3, 6, 0.5) : r.step(7, 16, 0.5), V = (hot ? -1 : 1) * a2Shear(f, dT, 1000, q[0], q[1]), u = hot ? r.int(1, 5) : r.pick([-1, 1, 1]) * r.int(3, 12), top = u + V;
      if (Math.abs(top) < 0.6 * Math.abs(V) || Math.abs(top) > 66) again();
      const from = function (x) { return x < 0 ? 'east' : 'west'; }, V2 = fx(Math.abs(V), Math.abs(top) < 10 ? 2 : 1);
      return num({ prompt: (hot ? 'In summer a hot desert lies north of a cooler, greener land. Near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C warmer at a place 1,000 km to the north.' : 'Near ' + a2Lat(lat) + ' the air between ' + q[0] + ' and ' + q[1] + ' hPa is on average ' + fx(dT, 1) + ' °C colder at a place 1,000 km closer to the pole.') +
          ' At ' + q[0] + ' hPa the geostrophic wind blows from the ' + from(u) + ' at ' + Math.abs(u) + ' m/s. ' + use + 'What is the geostrophic wind at ' + q[1] + ' hPa? Count a wind from the west as positive and a wind from the east as negative. Answer in m/s to three significant figures.',
        answer: top, sf: 3, unit: 'm/s', hints: ['Find the change of the wind through the layer first. ' + (hot ? 'Which way does it point when the warm air lies toward the pole?' : 'Colder air toward the pole adds wind from the west, in either hemisphere.'), 'The size of the change is ' + tex('\\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + '. Add it, with its sign, to the wind at the lower level.'],
        why: a2F(lat) + ', and the change has the size ' + tex('\\dfrac{287}{' + tsg(f, 4) + '} \\times \\dfrac{' + fx(dT, 1) + '}{1{,}000{,}000} \\times \\ln\\dfrac{' + q[0] + '}{' + q[1] + '} = ' + V2) + ' m/s, from the ' + from(V) + '. So the wind is ' + tex((u < 0 ? '(' + u + ')' : u) + (V < 0 ? ' - ' : ' + ') + V2 + ' = ' + tsg(top, 3)) + ' m/s. ' +
          (hot ? 'The heat of the desert has turned a light west wind into an east wind aloft.' : u < 0 ? 'The wind has turned round with height.' : 'The strongest winds lie high above the sharpest contrast of temperature.'),
        meta: { kind: kind, py: u + (hot ? ' - ' : ' + ') + 'earth.thermal_wind(' + dT + ', 1000, ' + lat + ', ' + q[0] + ', ' + q[1] + ')' } });
    }
    if (kind === 'temperature contrast') {
      const lat = a2Side(r, 30, 62), f = a2f(lat), q = r.pick(a2Slabs), u = r.int(4, 14), v = u + r.int(12, 42), km = r.pick([500, 800, 1000]), dT = f * (v - u) * 1000 * km / (287 * Math.log(q[0] / q[1]));
      if (1000 * dT / km < 5 || 1000 * dT / km > 20) again();
      return num({ prompt: r.pick(['Over a weather station', 'Over an island']) + ' near ' + a2Lat(lat) + ' the geostrophic wind blows from the west at both levels of a sounding: at ' + u + ' m/s at ' + q[0] + ' hPa and at ' + v + ' m/s at ' + q[1] + ' hPa. ' + use + 'How much colder, on average through this layer, is the air ' + a2N(km) + ' km closer to the pole? Answer in °C to three significant figures.',
        answer: dT, sf: 3, unit: '°C', hints: ['Only the difference between the two winds tells about temperature.', tex('\\Delta T = \\dfrac{f\\,\\Delta V_\\mathrm{g}\\,\\Delta n}{R_\\mathrm{d}\\ln(p_1/p_2)}') + ', with the distance in meters.'],
        why: a2F(lat) + ', so ' + tex('\\Delta T = \\dfrac{' + tsg(f, 4) + ' \\times ' + (v - u) + ' \\times ' + a2M(1000 * km) + '}{287 \\times \\ln(' + q[0] + '/' + q[1] + ')} = ' + tsg(dT, 3)) + ' °C. One balloon has measured a contrast of temperature that stretches over hundreds of kilometers to its north and south.',
        meta: { kind: kind, py: 'earth.solve(lambda t: earth.thermal_wind(t, ' + km + ', ' + lat + ', ' + q[0] + ', ' + q[1] + ') - (' + v + ' - ' + u + '), 0, 90)' } });
    }
    if (kind === 'layer by layer') {
      const lat = a2Side(r, 34, 58), f = Number(a2f(lat).toPrecision(3)), P = r.pick([[850, 500, 250, 150], [850, 600, 300, 200], [700, 500, 250, 100]]), u = r.int(3, 12), T = [r.step(8, 14, 0.5), r.step(6, 12, 0.5), -r.step(3, 9, 0.5)], V = T.map(function (t, i) { return a2Shear(f, t, 1000, P[i], P[i + 1]); });
      const W = [u + V[0], u + V[0] + V[1], u + V[0] + V[1] + V[2]], sum = [0, 1, 2].map(function (n) { return u + V.slice(0, n + 1).reduce(function (a, x) { return a + roundTo(x, 1); }, 0); });
      if (W.some(function (x, i) { return fx(x, 1) !== fx(sum[i], 1); }) || W[1] > 66 || W[2] < 4) again();
      return tb({ prompt: 'At one place in middle latitudes the size of the Coriolis parameter is ' + tex(tsg(f, 3)) + ' s⁻¹. At ' + P[0] + ' hPa the geostrophic wind blows from the west at ' + u + ' m/s. The table says how much colder the air of each layer is 1,000 km closer to the pole; a negative number means that it is warmer there. Use ' + a2Rd +
          '. Fill in the change of the west wind through each layer, with a minus sign for a decrease, and the wind at the top of the layer, all in m/s to one decimal place.',
        header: ['Layer (hPa)', 'Colder toward the pole by (°C)', 'Change of the wind (m/s)', 'Wind at the top (m/s)'],
        rows: [0, 1, 2].map(function (i) { return [P[i] + ' to ' + P[i + 1], fx(T[i], 1).replace('-', '−'), a2Cell(V[i], 1, 0.1), a2Cell(W[i], 1, 0.1)]; }),
        hints: ['For each layer the change is ' + tex('\\dfrac{R_\\mathrm{d}}{f}\\,\\dfrac{\\Delta T}{\\Delta n}\\,\\ln\\dfrac{p_1}{p_2}') + '.', 'Start from the wind at ' + P[0] + ' hPa and add one change after another.'],
        why: 'The first change is ' + tex('\\dfrac{287}{' + tsg(f, 3) + '} \\times \\dfrac{' + fx(T[0], 1) + '}{1{,}000{,}000} \\times \\ln\\dfrac{' + P[0] + '}{' + P[1] + '} = ' + fx(V[0], 1)) + ' m/s; the others are ' + fx(V[1], 1) + ' and ' + fx(V[2], 1).replace('-', '−') + ' m/s. Added to ' + u + ' m/s they give ' + W.map(function (x) { return fx(x, 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m/s. The jet lies at ' + P[2] + ' hPa, where the contrast of temperature changes sign.',
        meta: { kind: kind, py: '(lambda c: [c[0], ' + u + ' + c[0], c[1], ' + u + ' + c[0] + c[1], c[2], ' + u + ' + sum(c)])([earth.thermal_wind(t, 1000, 90, a, b) * earth.coriolis(90) / ' + f + ' for t, a, b in [' + T.map(function (t, i) { return '(' + t + ', ' + P[i] + ', ' + P[i + 1] + ')'; }).join(', ') + ']])' } });
    }
    const at = r.pick(['a weather station', 'an island', 'a city']), lat = at === 'a city' ? a2Land(r, 28, 62) : a2Side(r, 28, 62), h = r.int(0, 3), q = r.pick([[850, 500], [850, 300], [700, 300]]), more = r.int(0, 1) === 1, a = r.int(5, 13), b = a + r.int(6, 20), v1 = more ? a : b, v2 = more ? b : a;
    // the shear points the way the wind blows when it grows with height, and the other way when it weakens; cold air lies on its left in the north, on its right in the south
    const to = (h + 2) % 4, shear = more ? to : h, cold = (shear + (lat < 0 ? 1 : 3)) % 4, text = function (d) { return 'To the ' + a2Compass[d]; };
    return mc(r, { prompt: 'Over ' + at + ' near ' + a2Lat(lat) + ' the geostrophic wind blows from the ' + a2Compass[h] + ' at all levels: at ' + v1 + ' m/s at ' + q[0] + ' hPa and at ' + v2 + ' m/s at ' + q[1] + ' hPa. On which side of the ' + at.replace(/^an? /, '') + ' is the air between these levels coldest?',
      right: text(cold), wrong: [0, 1, 2, 3].filter(function (d) { return d !== cold; }).map(text),
      hints: ['Only the change of the wind with height tells about temperature. Take the wind at the upper level minus the wind at the lower one. Which way does that arrow point?', 'The arrow has the cold air on its left in the Northern Hemisphere and on its right in the Southern Hemisphere.'],
      why: 'The wind blows toward the ' + a2Compass[to] + ' and ' + (more ? 'grows' : 'weakens') + ' with height, so the change points toward the ' + a2Compass[shear] + '. In the ' + (lat < 0 ? 'Southern Hemisphere the cold air lies on the right' : 'Northern Hemisphere the cold air lies on the left') + ' of that arrow, which is the ' + a2Compass[cold] + '. ' +
        (more ? 'Neither the side the wind comes from nor the side it blows to is the cold one.' : 'A look at the wind alone, and not at its change, would give the opposite side.'),
      meta: { kind: kind } });
  };

  const a2Stress = tex('\\tau = \\rho_\\mathrm{a}C_\\mathrm{d}U^2') + ' with ' + tex('\\rho_\\mathrm{a} = 1.2') + ' kg/m³ and ' + tex('C_\\mathrm{d} = 1.3\\times10^{-3}');
  G['A2-09'] = function (r) {
    const kind = r.pick(['transport', 'Ekman depth', 'mixing from the depth', 'upwelling', 'which way']);
    if (kind === 'transport') {
      const trade = r.int(0, 1) === 1, lat = trade ? a2Side(r, 10, 26) : a2Side(r, 34, 60), f = a2f(lat), U = trade ? r.step(5, 10, 0.5) : r.step(6, 15, 0.5), tau = 0.00156 * U * U, m = tau / (1025 * f);
      return num({ prompt: (trade ? 'A steady trade wind of ' : r.pick(['Behind a cold front a steady wind of ', 'For several days a wind of '])) + fx(U, 1) + ' m/s blows over the ocean near ' + a2Lat(lat) + '. Its stress on the water is ' + a2Stress + '. The density of seawater is 1025 kg/m³. Use ' + a2Om + '. What volume of water does the Ekman layer carry sideways each second, for each meter along the wind? Answer in m²/s to three significant figures.',
        answer: m, sf: 3, unit: 'm²/s', hints: ['Over the whole layer the Coriolis force on the moving water balances the stress of the wind. The strength of the mixing does not matter.', 'The transport is ' + tex('\\dfrac{\\tau}{\\rho f}') + ', with the density of the water.'],
        why: tex('\\tau = 1.2 \\times 1.3\\times10^{-3} \\times ' + fx(U, 1) + '^2 = ' + tsg(tau, 4)) + ' Pa and ' + a2F(lat) + ', so the transport is ' + tex('\\dfrac{' + tsg(tau, 4) + '}{1025 \\times ' + tsg(f, 4) + '} = ' + tsg(m, 3)) + ' m²/s. It goes at a right angle to the wind, to its ' + (lat < 0 ? 'left' : 'right') + ' in the ' + (lat < 0 ? 'Southern' : 'Northern') + ' Hemisphere.',
        meta: { kind: kind, py: 'earth.ekman_transport(earth.wind_stress(' + U + '), ' + lat + ')' } });
    }
    if (kind === 'Ekman depth' || kind === 'mixing from the depth') {
      const air = r.int(0, 1) === 1, lat = air ? a2Land(r, 30, 62) : a2Side(r, 15, 62), f = a2f(lat), K0 = air ? r.step(2, 12, 0.5) : r.pick([0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.08]), D0 = Math.PI * Math.sqrt(2 * K0 / f), size = lat < 0 ? '|f|' : 'f';
      if (kind === 'Ekman depth') return num({ prompt: (air ? 'Turbulence stirs the lowest air over a plain near ' + a2Lat(lat) + ' with an eddy viscosity ' + tex('K') + ' of ' + fx(K0, 1) + ' m²/s. Take the depth of the Ekman layer as ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + ', the lowest height at which the wind blows along the isobars.'
            : 'The wind stirs the upper ocean near ' + a2Lat(lat) + ' with an eddy viscosity ' + tex('K') + ' of ' + K0 + ' m²/s. Take the depth of the Ekman layer as ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + ', the depth at which the current has turned right round from its direction at the surface.') + ' Use ' + a2Om + '. How deep is the layer? Answer in meters to three significant figures.',
          answer: D0, sf: 3, unit: 'm', hints: ['Mixing spreads the drag of the ' + (air ? 'ground upward' : 'wind downward') + ', and rotation limits how far it reaches.', 'Find ' + tex('f = 2\\Omega\\sin\\varphi') + ' first, then put ' + tex('K') + ' and the size of ' + tex('f') + ' under the square root.'],
          why: a2F(lat) + ', so ' + tex('D = \\pi\\sqrt{\\dfrac{2 \\times ' + (air ? fx(K0, 1) : K0) + '}{' + tsg(f, 4) + '}} = ' + a2Three(D0)) + ' m. Four times the mixing would make the layer only twice as deep.',
          meta: { kind: kind, py: 'math.pi / math.sqrt(abs(earth.coriolis(' + lat + ')) / 2 / ' + K0 + ')' } });
      const D = air ? roundTo(D0 / 10, 0) * 10 : Math.round(D0), K = f * D * D / (2 * Math.PI * Math.PI);
      return num({ prompt: (air ? 'Balloons show that the wind over a plain near ' + a2Lat(lat) + ' crosses the isobars at the ground, turns with height, and first blows along them ' + a2N(D) + ' m up.' : 'Current meters on a mooring near ' + a2Lat(lat) + ' show that the current driven by the wind turns with depth and runs opposite to the surface current at ' + D + ' m.') + ' Take this as the depth of the Ekman layer, ' + tex('D = \\pi\\sqrt{2K/' + size + '}') + '. Use ' + a2Om +
          '. What eddy viscosity ' + tex('K') + ' does that imply? Answer in m²/s to three significant figures.',
        answer: K, sf: 3, unit: 'm²/s', hints: ['Square both sides of the formula to free ' + tex('K') + '.', tex('K = \\dfrac{' + size + 'D^2}{2\\pi^2}') + '.'],
        why: a2F(lat) + ', so ' + tex('K = \\dfrac{' + tsg(f, 4) + ' \\times ' + a2M(D) + '^2}{2\\pi^2} = ' + tsg(K, 3)) + ' m²/s. ' + (air ? 'That is about ' + a2N(Number((K / 1.5e-5).toPrecision(1))) + ' times the viscosity of still air: turbulence does the mixing, not molecules.' : 'That is about ' + a2N(Number((K / 1e-6).toPrecision(1))) + ' times the viscosity of still water: turbulence does the mixing, not molecules.'),
        meta: { kind: kind, py: 'earth.solve(lambda k: math.pi * math.sqrt(2 * k / abs(earth.coriolis(' + lat + '))) - ' + D + ', 1e-6, 200)' } });
    }
    if (kind === 'upwelling') {
      const lat = a2Side(r, 18, 46), f = Number(a2f(lat).toPrecision(3)), km = r.pick([12, 15, 20, 25, 30]), U1 = r.step(4, 8, 0.5), ratio = r.pick([1.5, 2]), U = [U1, roundTo(U1 * ratio, 2)], m = U.map(function (u) { return 0.00156 * u * u / (1025 * f); }), w = m.map(function (x) { return x / (1000 * km) * 86400; });
      if (U[1] * 10 % 1 || w[0] < 1 || w[1] > 20) again();
      const when = r.pick([['First week', 'Second week'], ['Calmer month', 'Windier month']]);
      return tb({ prompt: 'A steady wind blows along a straight coast, so that the Ekman layer carries surface water out to sea. Water from below rises to replace it in a strip ' + km + ' km wide along the shore. The size of the Coriolis parameter there is ' + tex(tsg(f, 3)) + ' s⁻¹, the density of seawater is 1025 kg/m³, and the stress of the wind is ' + a2Stress +
          '. One day is 86,400 s. Fill in the transport out to sea for each meter of coast, in m²/s to two decimal places, and the speed at which the water rises in the strip, in meters per day to one decimal place. Carry unrounded values from one column to the next.',
        header: ['Time', 'Wind (m/s)', 'Transport (m²/s)', 'Upward speed (m/day)'],
        rows: [0, 1].map(function (i) { return [when[i], fx(U[i], 1), a2Cell(m[i], 2, 0.01), a2Cell(w[i], 1, 0.1)]; }),
        hints: ['The transport is the stress of the wind divided by the density of the water and the size of ' + tex('f') + '.', 'The same volume has to come up through the strip: divide the transport by the width of the strip in meters, then turn seconds into days.'],
        why: [0, 1].map(function (i) { return 'With ' + fx(U[i], 1) + ' m/s ' + tex('\\tau = ' + tsg(0.00156 * U[i] * U[i], 4)) + ' Pa, the transport is ' + tex('\\dfrac{' + tsg(0.00156 * U[i] * U[i], 4) + '}{1025 \\times ' + tsg(f, 3) + '} = ' + fx(m[i], 3)) + ' m²/s and the water rises at ' + tex('\\dfrac{' + fx(m[i], 3) + '}{' + a2M(1000 * km) + '} \\times 86{,}400 = ' + fx(w[i], 1)) + ' m per day. '; }).join('') +
          'A wind ' + (ratio === 2 ? 'twice' : 'one and a half times') + ' as strong brings up ' + (ratio === 2 ? 'four' : '2.25') + ' times as much water, because the stress grows with the square of the speed.',
        meta: { kind: kind, py: '[v for U in (' + U.join(', ') + ') for t in [earth.wind_stress(U) / 1025 / ' + f + '] for v in (t, t * 86.4 / ' + km + ')]' } });
    }
    // the wind comes from h and blows toward h + 4 on a compass of eight points; the transport is a quarter turn to the right of that in the north, to the left in the south
    const coast = r.int(0, 1) === 1, lat = coast ? a2Land(r, 12, 60) : a2Side(r, 12, 62), eight = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], h = 2 * r.int(0, 3), to = (h + 4) % 8, s = lat < 0 ? -1 : 1, at = function (k) { return eight[(to + s * k + 8) % 8]; }, text = function (d) { return 'Toward the ' + d; };
    if (coast) {
      // the water has to go toward `sea`; the wind that does it blows a quarter turn to the left of that in the north, to the right in the south, and is named for where it comes from
      const sea = 2 * r.int(0, 3), from = function (k) { return 'From the ' + eight[(k + 16) % 8]; }, blow = sea - 2 * s;
      return mc(r, { prompt: 'A straight coast near ' + a2Lat(lat) + ' has the land to the ' + eight[(sea + 4) % 8] + ' and the open ocean to the ' + eight[sea] + '. Fishing is good there when the water of the Ekman layer moves straight out to sea and cold water rich in nutrients comes up from below. From which direction must a steady wind blow to bring that about?',
        right: from(blow + 4), wrong: [from(blow), from(sea + 4), from(sea)],
        hints: ['The Ekman layer as a whole does not move with the wind but at a right angle to it.', 'Which side of the wind it moves to depends on the hemisphere. And a wind is named for where it comes from.'],
        why: 'In the ' + (lat < 0 ? 'Southern Hemisphere the layer moves 90° to the left' : 'Northern Hemisphere the layer moves 90° to the right') + ' of the wind. To move toward the ' + eight[sea] + ' it needs a wind that blows toward the ' + eight[(blow + 16) % 8] + ', which is a wind from the ' + eight[(blow + 20) % 8] + '. A wind straight out to sea would carry the layer along the coast, not away from it.',
        meta: { kind: kind } });
    }
    return mc(r, { prompt: 'A steady wind of ' + r.int(6, 14) + ' m/s blows from the ' + eight[h] + ' over the open ocean near ' + a2Lat(lat) + '. Friction and the rotation of Earth act on the upper tens of meters of water. Taken over the whole of this layer, which way does the water move?',
      right: text(at(2)), wrong: [text(at(-2)), text(at(0)), text(at(1))],
      hints: ['A wind is named for where it comes from. Which way does it push?', 'The transport of the whole Ekman layer is at a right angle to the wind, to one side in the Northern Hemisphere and to the other in the Southern.'],
      why: 'The wind blows toward the ' + at(0) + '. In the ' + (lat < 0 ? 'Southern Hemisphere the transport is 90° to its left' : 'Northern Hemisphere the transport is 90° to its right') + ', which is toward the ' + at(2) + '. In the classic solution the water right at the surface runs only 45° from the wind, toward the ' + at(1) + '. If a coast lay to the ' + at(-2) + ', this wind would draw surface water away from it and deep water would rise.',
      meta: { kind: kind } });
  };
