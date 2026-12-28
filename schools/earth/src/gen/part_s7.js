  // ---------------------------------------------------------------------------------------------------------------------
  // S7, geophysics: refraction surveys, the size and distance of earthquakes, gravity corrections, isostasy
  // ---------------------------------------------------------------------------------------------------------------------
  // what lies over what: [upper layer, its speeds, lower layer, its speeds, depths to it]; speeds in m/s, depths in m
  const s7Layers = [
    ['loose, dry soil', [300, 700, 25], 'weathered shale', [1800, 2600, 50], [2, 12, 0.5]],
    ['dry sand', [350, 800, 25], 'the same sand soaked with water', [1500, 1750, 10], [3, 20, 0.5]],
    ['glacial till', [1200, 1900, 50], 'granite', [4600, 5600, 100], [8, 40, 1]],
    ['wet clay', [1500, 1700, 10], 'limestone', [3200, 4800, 100], [6, 40, 1]]
  ];
  G['S7-02'] = function (r) {
    const kind = r.pick(['crossover', 'intercept', 'critical angle', 'arrivals', 'lower speed']);
    const q = r.pick(s7Layers), v1 = r.step.apply(null, q[1]), v2 = r.step.apply(null, q[3]), h = r.step.apply(null, q[4]);
    const root = Math.sqrt(v2 * v2 - v1 * v1), ti = 2 * h * root / (v1 * v2), xc = 2 * h * Math.sqrt((v2 + v1) / (v2 - v1));
    const pair = 'At a building site ' + q[0] + ' lies on ' + q[2] + '. Seismic waves travel at ' + v1 + ' m/s in the upper layer and ' + fx(v2, 0) + ' m/s in the lower one';
    if (kind === 'crossover') {
      const x = roundTo(xc, 1), d = E().refractionDepth(v1, v2, { crossover: x });
      return num({ prompt: pair + '. On the travel-time graph the direct and the refracted waves arrive together ' + fx(x, 1) + ' m from the shot. How deep is the boundary, if it is level? Answer in meters to one decimal place.',
        answer: d, dp: 1, unit: 'm', hints: ['The depth follows from the crossover distance and the two speeds; no times are needed.', tex('h = \\dfrac{x_c}{2}\\sqrt{\\dfrac{v_2 - v_1}{v_2 + v_1}}') + '.'],
        why: tex('h = \\dfrac{' + fx(x, 1) + '}{2}\\sqrt{\\dfrac{' + v2 + ' - ' + v1 + '}{' + v2 + ' + ' + v1 + '}} = ' + fx(d, 1)) + ' m. The boundary is always less deep than half the crossover distance.',
        meta: { kind: kind, py: x + ' / 2 * math.sqrt((' + v2 + ' - ' + v1 + ') / (' + v2 + ' + ' + v1 + '))' } });
    }
    if (kind === 'intercept') {
      const t = roundTo(1000 * ti, 1); if (t < 4) again();
      const d = E().refractionDepth(v1, v2, { intercept: t / 1000 });
      return num({ prompt: pair + '. The straight line through the refracted arrivals, carried back to the shot, meets the time axis at ' + fx(t, 1) + ' ms. How deep is the boundary, if it is level? Answer in meters to one decimal place.',
        answer: d, dp: 1, unit: 'm', hints: ['Change the intercept time to seconds before you multiply by speeds in meters per second.', tex('h = \\dfrac{t_i}{2}\\,\\dfrac{v_1 v_2}{\\sqrt{v_2^2 - v_1^2}}') + '.'],
        why: tex('h = \\dfrac{' + sg(t / 1000, 4) + '}{2} \\times \\dfrac{' + v1 + ' \\times ' + v2 + '}{\\sqrt{' + v2 + '^2 - ' + v1 + '^2}} = ' + fx(d, 1)) + ' m. The intercept is the extra time the wave spends going down to the boundary and back up.',
        meta: { kind: kind, py: '(' + t + ' / 1000) / 2 / math.sqrt(1 / ' + v1 + '**2 - 1 / ' + v2 + '**2)' } });
    }
    if (kind === 'critical angle') {
      const a = E().deg(Math.asin(v1 / v2));
      return num({ prompt: pair + '. At what angle from the vertical must a wave going down meet the boundary to run along the top of the lower layer? Answer in degrees to one decimal place.',
        answer: a, dp: 1, unit: 'degrees', hints: ["In Snell's law the refracted wave travels along the boundary when its angle is 90°.", tex('\\sin i_c = v_1 / v_2') + '.'],
        why: tex('i_c = \\arcsin(' + v1 + ' / ' + v2 + ') = ' + fx(a, 1) + '^\\circ') + '. A wave that comes in at a greater angle is reflected completely.',
        meta: { kind: kind, py: 'math.degrees(math.asin(' + v1 + ' / ' + v2 + '))' } });
    }
    if (kind === 'arrivals') {
      const t = roundTo(1000 * ti, 1), near = Math.round(xc * 0.55), far = Math.round(xc * r.pick([1.6, 1.9, 2.3]));
      if (t < 4 || near < 3) again();
      const D = function (x) { return 1000 * x / v1; }, R = function (x) { return 1000 * x / v2 + t; };
      if (Math.abs(D(near) - R(near)) < 1 || Math.abs(D(far) - R(far)) < 1) again();
      return tb({ prompt: pair + ', and the refracted arrivals have an intercept time of ' + fx(t, 1) + ' ms. Fill in when each wave reaches the two geophones, in milliseconds to one decimal place.',
        header: ['Geophone', 'Direct wave (ms)', 'Refracted wave (ms)'],
        rows: [[near + ' m from the shot', { v: D(near), dp: 1 }, { v: R(near), dp: 1 }], [far + ' m from the shot', { v: D(far), dp: 1 }, { v: R(far), dp: 1 }]],
        hints: ['The direct wave covers the whole distance at the upper speed.', 'The refracted wave takes its intercept time plus the distance divided by the lower speed.'],
        why: 'At ' + near + ' m: ' + tex(near + '/' + v1 + ' = ' + fx(D(near), 1)) + ' ms and ' + tex(near + '/' + v2 + ' + ' + fx(t, 1) + '\\ \\text{ms} = ' + fx(R(near), 1)) + ' ms. At ' + far + ' m the same sums give ' + fx(D(far), 1) + ' and ' + fx(R(far), 1) +
          ' ms. Near the shot the direct wave comes first; far from it the refracted wave has overtaken.',
        meta: { kind: kind, py: '[' + [near, far].map(function (x) { return '1000 * ' + x + ' / ' + v1 + ', 1000 * ' + x + ' / ' + v2 + ' + ' + t; }).join(', ') + ']' } });
    }
    const x1 = r.step(60, 120, 10), dx = r.pick([20, 30, 40, 50, 60]), t1 = roundTo(1000 * x1 / v2 + 1000 * ti, 1), t2 = roundTo(1000 * (x1 + dx) / v2 + 1000 * ti, 1);
    if (x1 < 1.2 * xc || t2 - t1 < 5) again();
    const v = 1000 * dx / roundTo(t2 - t1, 1);
    return num({ prompt: 'On a survey line over ' + q[0] + ', the first arrivals beyond the crossover are refracted waves. They come in at ' + fx(t1, 1) + ' ms at a geophone ' + x1 + ' m from the shot and at ' + fx(t2, 1) + ' ms at one ' + (x1 + dx) +
      ' m from it. How fast do waves travel in the layer below, if the boundary is level? Answer in m/s to three significant figures.',
      answer: v, sf: 3, unit: 'm/s', hints: ['Between the two geophones the wave ran along the top of the lower layer.', 'The slope of that line on the graph is one over the lower speed: divide the distance between the geophones by the difference in time.'],
      why: tex('v_2 = \\dfrac{' + dx + '\\ \\text{m}}{' + fx(t2 - t1, 1) + '\\ \\text{ms}} = ' + tsg(v, 3)) + ' m/s. The distance from the shot divided by the whole time would mix the two layers.',
      meta: { kind: kind, py: '(' + (x1 + dx) + ' - ' + x1 + ') / ((' + t2 + ' - ' + t1 + ') / 1000)' } });
  };

  G['S7-04'] = function (r) {
    const kind = r.pick(['distance', 'magnitude', 'slip', 'ratio', 'moment']);
    if (kind === 'distance') {
      const s = r.step(3.2, 38, 0.1), d = E().spDistance(s, 6, 3.5);
      return num({ prompt: 'At a seismograph the first S wave arrives ' + fx(s, 1) + ' s after the first P wave. Take 6.0 km/s for P waves and 3.5 km/s for S waves in the crust. How far away was the earthquake? Answer in kilometers, to the nearest kilometer.',
        answer: d, dp: 0, unit: 'km', hints: ['Both waves left at the same moment and covered the same distance.', 'Each second of delay stands for ' + tex('\\dfrac{V_P V_S}{V_P - V_S} = 8.4') + ' km.'],
        why: tex('d = ' + fx(s, 1) + ' \\times \\dfrac{6.0 \\times 3.5}{6.0 - 3.5} = ' + fx(d, 0)) + ' km. One station gives a distance and no direction: the earthquake lies somewhere on a circle of that radius.',
        meta: { kind: kind, py: 'earth.sp_distance(' + s + ', 6.0, 3.5)' } });
    }
    if (kind === 'ratio') {
      const m1 = r.step(4.2, 6.6, 0.1), dm = r.pick([0.8, 1.2, 1.4, 1.6, 1.8, 2.2, 2.4]), m2 = roundTo(m1 + dm, 1), k = Math.pow(10, 1.5 * dm);
      const wrong = [Math.pow(10, dm), dm * 32, k * k / 10 > k * 1.3 ? k * 3.2 : k * 2].map(function (x) { return Number(x.toPrecision(2)); }), right = Number(k.toPrecision(2));
      if (!spread(wrong.concat([right]), 0.15)) again();
      return mc(r, { prompt: 'Two earthquakes have moment magnitudes of ' + fx(m1, 1) + ' and ' + fx(m2, 1) + '. About how many times as much energy did the larger one release?',
        right: 'About ' + right.toLocaleString('en-US') + ' times', wrong: wrong.map(function (x) { return 'About ' + x.toLocaleString('en-US') + ' times'; }),
        hints: ['One step of magnitude is not ten times the energy; it is ten times the size of the ground motion on a seismogram.', 'Energy grows by ' + tex('10^{1.5}') + ', about 32, for each whole step, so raise 10 to 1.5 times the difference.'],
        why: tex('10^{1.5 \\times ' + fx(dm, 1) + '} = ' + right.toLocaleString('en-US').replace(/,/g, '{,}')) + '. The motion of the needle would be larger by ' + tex('10^{' + fx(dm, 1) + '} = ' + wrong[0].toLocaleString('en-US').replace(/,/g, '{,}')) + ' times, which is a different question.',
        meta: { kind: kind } });
    }
    const L = r.pick([12, 15, 18, 24, 30, 40, 55, 70, 90, 120, 160]), W = r.pick([8, 10, 12, 14, 15, 16]), D = r.step(0.3, 5.5, 0.1), mu = r.pick([30, 32, 33]);
    if (D > 0.3 + L / 18 || D < L / 60) again();                       // slip grows with the length of the break
    const M0 = E().seismicMoment(L * W, D, mu * 1e9), Mw = E().momentMagnitude(M0);
    if (kind === 'slip') {
      const m = roundTo(Mw, 1), s = Math.pow(10, 1.5 * m + 9.1) / (mu * 1e9 * L * W * 1e6);
      return num({ prompt: 'Aftershocks show that an earthquake of moment magnitude ' + fx(m, 1) + ' broke a patch of fault ' + L + ' km long and ' + W + ' km deep. Take a rigidity of ' + mu + ' GPa and ' + tex('M_w = \\tfrac{2}{3}(\\log_{10} M_0 - 9.1)') + ' with ' + tex('M_0') +
        ' in N m. How far did the fault slip on average? Answer in meters to two significant figures.',
        answer: s, sf: 2, unit: 'm', hints: ['Turn the magnitude back into a moment first: ' + tex('M_0 = 10^{1.5 M_w + 9.1}') + '.', 'Then ' + tex('\\bar{D} = M_0/(\\mu A)') + ', with the area in square meters.'],
        why: tex('M_0 = 10^{' + fx(1.5 * m + 9.1, 2) + '} = ' + tsg(Math.pow(10, 1.5 * m + 9.1), 3)) + ' N m. The area is ' + tex(L + ' \\times ' + W + '\\ \\text{km}^2 = ' + tsg(L * W * 1e6, 3)) + ' m². So ' + tex('\\bar{D} = \\dfrac{' + tsg(Math.pow(10, 1.5 * m + 9.1), 3) + '}{(' + tsg(mu * 1e9, 2) + ')(' + tsg(L * W * 1e6, 3) + ')} = ' + sg(s, 2)) + ' m.',
        meta: { kind: kind, py: '10 ** (1.5 * ' + m + ' + 9.1) / (' + mu + 'e9 * ' + L + 'e3 * ' + W + 'e3)' } });
    }
    const story = 'An earthquake slipped a fault by ' + fx(D, 1) + ' m on average over a patch ' + L + ' km long and ' + W + ' km deep. The rock has a rigidity of ' + mu + ' GPa. ';
    if (kind === 'moment') return num({ prompt: story + 'Find the seismic moment in N m, to three significant figures. Type a power of ten as 1.23e19.',
      answer: M0, sf: 3, unit: 'N m', hints: ['The moment is rigidity times area times slip: ' + tex('M_0 = \\mu A \\bar{D}') + '.', 'Put everything in meters and pascals: 1 km² is ' + tex('10^6') + ' m² and 1 GPa is ' + tex('10^9') + ' Pa.'],
      why: tex('M_0 = (' + tsg(mu * 1e9, 2) + ')(' + tsg(L * 1e3, 3) + ' \\times ' + tsg(W * 1e3, 3) + ')(' + fx(D, 1) + ') = ' + tsg(M0, 3)) + ' N m, which is a moment magnitude of ' + fx(Mw, 1) + '.',
      meta: { kind: kind, py: mu + 'e9 * ' + L * W + 'e6 * ' + D } });
    return num({ prompt: story + 'Use ' + tex('M_0 = \\mu A \\bar{D}') + ' and ' + tex('M_w = \\tfrac{2}{3}(\\log_{10} M_0 - 9.1)') + ', with ' + tex('M_0') + ' in N m. What was the moment magnitude? Answer to one decimal place.',
      answer: Mw, dp: 1, tol: 0.1, unit: '', hints: ['Find the moment in N m first, with lengths in meters and the rigidity in pascals.', 'Then take the logarithm, subtract 9.1 and multiply by two thirds.'],
      why: tex('M_0 = (' + tsg(mu * 1e9, 2) + ')(' + tsg(L * W * 1e6, 3) + ')(' + fx(D, 1) + ') = ' + tsg(M0, 3)) + ' N m, and ' + tex('M_w = \\tfrac{2}{3}(' + fx(Math.log10(M0), 2) + ' - 9.1) = ' + fx(Mw, 1)) + '.',
      meta: { kind: kind, py: 'earth.moment_magnitude(earth.seismic_moment(' + L * W + ', ' + D + ', rigidity=' + mu + 'e9))' } });
  };

  G['S7-07'] = function (r) {
    const kind = r.pick(['free air', 'Bouguer slab', 'latitude', 'Bouguer anomaly', 'height error']);
    const h = r.step(24, 880, 1), rho = r.pick([2.2, 2.35, 2.5, 2.67, 2.67, 2.8]);
    if (kind === 'free air') return num({ prompt: 'A gravity station stands ' + h + ' m above the level the survey is reduced to. Gravity falls by 0.3086 mGal for each meter of height. What free-air correction, in mGal, must be added to its reading? Answer to one decimal place.',
      answer: 0.3086 * h, dp: 1, unit: 'mGal', hints: ['The station is farther from the center of Earth than the reference level, so it reads too low.', 'Multiply the height by the rate for one meter.'],
      why: tex('0.3086 \\times ' + h + ' = ' + fx(0.3086 * h, 1)) + ' mGal, added because gravity up there is weaker. It says nothing yet about the rock between the station and the level.', meta: { kind: kind, py: '0.3086 * ' + h } });
    if (kind === 'Bouguer slab') return num({ prompt: 'A gravity station stands ' + h + ' m above the reference level on rock with a density of ' + fx(rho, 2) + ' g/cm³. The pull of a wide slab is ' + tex('0.04193\\,\\rho h') + ' mGal, with ' + tex('\\rho') + ' in g/cm³ and ' + tex('h') +
      ' in meters. What does the slab under the station add to the reading, in mGal? Answer to one decimal place.',
      answer: 0.04193 * rho * h, dp: 1, unit: 'mGal', hints: ['Rock between the station and the level pulls down on the meter and makes it read higher.', 'Multiply the three numbers.'],
      why: tex('0.04193 \\times ' + fx(rho, 2) + ' \\times ' + h + ' = ' + fx(0.04193 * rho * h, 1)) + ' mGal. This is what the Bouguer correction subtracts; it is about a third as large as the free-air correction, and of the opposite sign.',
      meta: { kind: kind, py: '0.04193 * ' + rho + ' * ' + h } });
    if (kind === 'latitude') {
      const la = r.int(18, 68), km = r.step(0.8, 24, 0.1), c = 0.812 * Math.sin(2 * E().rad(la)) * km, north = r.int(0, 1) === 1;
      return num({ prompt: 'A survey in the Northern Hemisphere near latitude ' + la + '° has a station ' + fx(km, 1) + ' km ' + (north ? 'north' : 'south') + ' of the base. Normal gravity grows northward by ' + tex('0.812\\sin 2\\varphi') +
        ' mGal per kilometer. By how much does latitude alone make the station read ' + (north ? 'higher' : 'lower') + ' than the base, in mGal? Give a positive number to two decimal places.',
        answer: c, dp: 2, unit: 'mGal', hints: ['Only the distance along the meridian matters, not east or west.', 'Double the latitude before you take the sine.'],
        why: tex('0.812 \\sin(2 \\times ' + la + '^\\circ) \\times ' + fx(km, 1) + ' = ' + fx(c, 2)) + ' mGal. The correction ' + (north ? 'subtracts' : 'adds') + ' it, so that the two stations can be compared as if they stood on one parallel.',
        meta: { kind: kind, py: '0.812 * math.sin(math.radians(2 * ' + la + ')) * ' + km } });
    }
    if (kind === 'height error') {
      const e = r.step(0.2, 3, 0.1), net = 0.3086 - 0.04193 * rho;
      return num({ prompt: "A surveyor's height for a gravity station is wrong by " + fx(e, 1) + ' m. The free-air correction is 0.3086 mGal per meter, and the Bouguer correction is ' + tex('0.04193\\,\\rho') + ' mGal per meter with ' + tex('\\rho = ' + fx(rho, 2)) +
        ' g/cm³ and the opposite sign. How large an error does this leave in the Bouguer anomaly, in mGal? Answer to two decimal places.',
        answer: net * e, dp: 2, unit: 'mGal', hints: ['The two corrections pull in opposite directions, so the errors partly cancel.', 'Subtract the Bouguer rate from the free-air rate, then multiply by the error in height.'],
        why: tex('(0.3086 - 0.04193 \\times ' + fx(rho, 2) + ') \\times ' + fx(e, 1) + ' = ' + fx(net, 4) + ' \\times ' + fx(e, 1) + ' = ' + fx(net * e, 2)) + ' mGal. A buried channel may give no more than a few tenths of a mGal, which is why heights are measured to centimeters.',
        meta: { kind: kind, py: '(0.3086 - 0.04193 * ' + rho + ') * ' + e } });
    }
    const gn = r.step(979600, 981200, 0.1), an = r.step(-140, 45, 0.1), fa = 0.3086 * h, bs = 0.04193 * rho * h, go = roundTo(gn + an - fa + bs, 1), ans = go - gn + fa - bs;
    return num({ prompt: 'A station ' + h + ' m above sea level reads ' + tex(fx(go, 1).replace(/(\d)(\d{3}\.)/, '$1{,}$2')) + ' mGal. Normal gravity at its latitude is ' + tex(fx(gn, 1).replace(/(\d)(\d{3}\.)/, '$1{,}$2')) + ' mGal. The free-air correction is 0.3086 mGal per meter and the Bouguer correction ' + tex('0.04193\\,\\rho') +
      ' mGal per meter, for rock of ' + fx(rho, 2) + ' g/cm³. Find the simple Bouguer anomaly in mGal, to one decimal place. It may be negative.',
      answer: ans, dp: 1, unit: 'mGal', hints: ['Reading minus normal gravity, plus the free-air correction, minus the Bouguer correction.', 'The free-air correction is ' + fx(fa, 1) + ' mGal.'],
      why: tex(fx(go - gn, 1) + ' + ' + fx(fa, 1) + ' - ' + fx(bs, 1) + ' = ' + fx(ans, 1)) + ' mGal. ' + (ans < -30 ? 'Large negative values are usual over mountains, whose light roots replace mantle.' : ans < 5 ? 'A value this near zero says that the rock below is close to what the reduction assumed.' : 'A positive value points to denser rock below than the reduction assumed.'),
      meta: { kind: kind, py: '(' + go + ' - ' + gn + ') + ' + h + ' * (0.3086 - 0.04193 * ' + rho + ')' } });
  };

  G['S7-08'] = function (r) {
    const kind = r.pick(['root', 'crust under a range', 'seafloor depth', 'seafloor age', 'erosion']);
    const rc = r.step(2700, 2850, 10), rm = r.pick([3250, 3300, 3300, 3350]), h = r.step(0.8, 5.2, 0.1), root = E().isostaticRoot(h, rc, rm);
    const rocks = 'Take ' + rc + ' kg/m³ for the crust and ' + rm + ' kg/m³ for the mantle.';
    if (kind === 'root') return num({ prompt: 'A mountain range stands ' + fx(h, 1) + ' km above a plain at sea level and is in isostatic balance. ' + rocks + ' How far does its root reach below the base of the crust under the plain? Answer in kilometers to one decimal place.',
      answer: root, dp: 1, unit: 'km', hints: ['The extra crust, height and root together, weighs as much as the mantle the root has pushed aside.', tex('\\rho_c (h + r) = \\rho_m r') + ', so ' + tex('r = \\dfrac{h\\rho_c}{\\rho_m - \\rho_c}') + '.'],
      why: tex('r = \\dfrac{' + fx(h, 1) + ' \\times ' + rc + '}{' + rm + ' - ' + rc + '} = ' + fx(root, 1)) + ' km, ' + fx(root / h, 1) + ' times the height of the range.', meta: { kind: kind, py: h + ' * ' + rc + ' / (' + rm + ' - ' + rc + ')' } });
    if (kind === 'crust under a range') {
      const H = r.int(30, 42), all = H + h + root;
      return num({ prompt: 'The crust under a plain at sea level is ' + H + ' km thick. A plateau beside it stands ' + fx(h, 1) + ' km high and is in isostatic balance. ' + rocks + ' How thick is the crust of the plateau from top to bottom? Answer in kilometers to one decimal place.',
        answer: all, dp: 1, unit: 'km', hints: ['Three parts add up: the height, the thickness under the plain and the root.', 'The root is ' + tex('h\\rho_c/(\\rho_m - \\rho_c)') + '.'],
        why: 'The root is ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + rc + '}{' + (rm - rc) + '} = ' + fx(root, 1)) + ' km, and ' + tex(fx(h, 1) + ' + ' + H + ' + ' + fx(root, 1) + ' = ' + fx(all, 1)) + ' km.', meta: { kind: kind, py: H + ' + ' + h + ' * ' + rm + ' / (' + rm + ' - ' + rc + ')' } });
    }
    if (kind === 'seafloor depth') {
      const t = r.int(3, 68), d = 2500 + 350 * Math.sqrt(t);
      return num({ prompt: 'Seafloor younger than about 70 million years lies at a depth close to ' + tex('2500 + 350\\sqrt{t}') + ' meters, with ' + tex('t') + ' in millions of years. How deep is seafloor that is ' + t + ' million years old, before any sediment covers it? Answer in meters, to the nearest 10 m.',
        answer: d, near: 10, unit: 'm', hints: ['The ridge crest, where the floor is new, stands at 2,500 m.', 'Take the square root of the age first.'],
        why: tex('2500 + 350\\sqrt{' + t + '} = ' + fx(roundTo(d / 10, 0) * 10, 0)) + ' m. The floor sinks because the plate cools, thickens and shrinks, quickly at first and then more slowly.', meta: { kind: kind, py: '2500 + 350 * ' + t + ' ** 0.5' } });
    }
    if (kind === 'seafloor age') {
      const d = r.step(3200, 5350, 10), t = Math.pow((d - 2500) / 350, 2);
      return num({ prompt: 'Bare seafloor, clear of sediment, lies ' + d.toLocaleString('en-US') + ' m deep. For floor younger than about 70 million years the depth in meters is close to ' + tex('2500 + 350\\sqrt{t}') + ', with ' + tex('t') + ' in millions of years. How old is this floor? Answer in millions of years, to the nearest whole number.',
        answer: t, dp: 0, unit: 'million years', hints: ['Subtract the depth of the ridge crest first: how far has this floor sunk?', 'Divide by 350, then square.'],
        why: tex('\\sqrt{t} = \\dfrac{' + d + ' - 2500}{350} = ' + fx((d - 2500) / 350, 3)) + ', so ' + tex('t = ' + fx(t, 0)) + ' million years. ' + (t > 40 ? 'Old floor sinks so slowly that a small error in depth is a large error in age.' : 'Young floor sinks fast, so its depth is a good clock.'), meta: { kind: kind, py: '((' + d + ' - 2500) / 350) ** 2' } });
    }
    const e = r.step(0.8, 6, 0.1), low = 1000 * e * (1 - rc / rm);
    return num({ prompt: 'Rivers strip ' + fx(e, 1) + ' km of rock from a wide highland, and the crust rises as its load goes. ' + rocks + ' When balance is restored, how much lower does the surface stand than before the erosion? Answer in meters, to the nearest 10 m.',
      answer: low, near: 10, unit: 'm', hints: ['The mantle that flows in underneath must weigh as much as the rock that was carried away.', 'It lifts the surface by ' + tex('e\\rho_c/\\rho_m') + '. Subtract that from what was removed.'],
      why: 'The highland rises by ' + tex(fx(e, 1) + ' \\times ' + rc + '/' + rm + ' = ' + fx(e * rc / rm, 2)) + ' km, so its surface ends ' + tex(fx(1000 * e, 0) + ' - ' + fx(1000 * e * rc / rm, 0) + ' = ' + fx(low, 0)) + ' m lower. Most of what erosion takes from the top is made up from below.',
      meta: { kind: kind, py: '1000 * ' + e + ' * (' + rm + ' - ' + rc + ') / ' + rm } });
  };
