  // ---------------------------------------------------------------------------------------------------------------------
  // A3, dynamics II: gravity and mountain waves, Rossby waves, the growth of storms in Eady's model
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a3Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), a3Grav = tex('g = 9.81\\ \\mathrm{m/s^2}'), a3Unit = '\\ \\mathrm{m^{-1}\\,s^{-1}}';                // the unit of beta, inside math
  // the size of f and its change toward the pole with the printed Omega and the radius 6,371 km; a latitude (south negative) in text; the line that finds f
  const a3f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const a3Beta = function (lat) { return 2 * 7.292e-5 * Math.cos(E().rad(lat)) / 6.371e6; };
  const a3Lat = function (lat) { return Math.abs(lat) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const a3F = function (lat) { return tex((lat < 0 ? '|f|' : 'f') + ' = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(a3f(lat), 4)) + ' s⁻¹'; };
  const a3Side = function (r, lo, hi) { return (r.int(0, 1) ? 1 : -1) * r.int(lo, hi); };
  const a3Land = function (r, lo, hi) { return r.int(0, 1) ? r.int(lo, hi) : -r.int(lo, Math.min(hi, 50)); };          // the same for a place on land: in the south the continents end near 50°
  const a3N = function (x) { return x.toLocaleString('en-US'); };
  const a3M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const a3Three = function (x) { return x >= 1000 ? a3M(Number(x.toPrecision(3))) : tsg(x, 3); };        // three significant figures in math: 6,050 and not a power of ten
  // a blank of a worksheet: a draw whose value stands on the edge between two roundings is thrown away
  const a3Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  // cold air under warmer air: [words, with # for its depth, depth in m, how much colder its potential temperature is in K, potential temperature of the air above in K]
  const a3Pools = [
    ['Thunderstorms have left a pool of cold air# on a plain', [500, 1500, 50], [3, 9, 0.5], [299, 308, 1]],
    ['A layer of cool sea air# has moved in over a coast', [200, 600, 20], [5, 12, 0.5], [291, 303, 1]],
    ['On a winter morning a layer of cold air# lies in a wide basin', [250, 700, 25], [4, 12, 0.5], [277, 290, 1]]
  ];
  // what sends out internal waves: [words, horizontal wavelength in km, vertical wavelength in km, N in 1/s]
  const a3Sources = [
    ['A line of thunderstorms', [30, 90, 5], [8, 18, 1], [0.0095, 0.012, 0.0005]],
    ['A jet stream that is out of balance', [120, 200, 10], [5, 9, 0.5], [0.01, 0.013, 0.0005]],
    ['A cold front that runs across a plateau', [20, 60, 5], [5, 12, 0.5], [0.0095, 0.012, 0.0005]]
  ];
  G['A3-06'] = function (r) {
    const kind = r.pick(['wave on cold air', 'internal wave', 'vertical wavelength', 'fading with height', 'which ridges']);
    if (kind === 'wave on cold air') {
      const s = r.pick(a3Pools), h = r.step.apply(null, s[1]), d = r.step.apply(null, s[2]), th = r.step.apply(null, s[3]), gr = 9.81 * d / th;
      if (r.int(0, 2) > 0) {
        const c = Math.sqrt(gr * h);
        return num({ prompt: s[0].replace('#', ' ' + a3N(h) + ' m deep') + '. Its potential temperature is ' + fx(d, 1) + ' K lower than that of the air above, which is ' + th + ' K. Long gravity waves on top of the cold air travel through it at ' + tex('c = \\sqrt{g\'h}') + ', where ' + tex('g\' = g\\,\\Delta\\theta/\\theta') + ' and ' + tex('h') + ' is its depth. Use ' + a3Grav +
            '. How fast do the waves travel? Answer in m/s to three significant figures.',
          answer: c, sf: 3, unit: 'm/s', hints: ['Only the small difference in density pulls the top of the cold air level again, so gravity acts at a reduced strength.', 'Find the reduced gravity ' + tex('g\'') + ' first, with the potential temperature of the air above in the denominator.'],
          why: tex('g\' = 9.81 \\times \\dfrac{' + fx(d, 1) + '}{' + th + '} = ' + tsg(gr, 4)) + ' m/s², and ' + tex('c = \\sqrt{' + tsg(gr, 4) + ' \\times ' + a3M(h) + '} = ' + tsg(c, 3)) + ' m/s. On water of the same depth, with nothing but thin air above, the full ' + tex('g') + ' would act and the waves would run at ' + fx(Math.sqrt(9.81 * h), 0) + ' m/s.',
          meta: { kind: kind, py: '(9.81 * ' + h + ' * (1 - (' + th + ' - ' + d + ') / ' + th + ')) ** 0.5' } });
      }
      const c = roundTo(Math.sqrt(gr * h), 1), H = c * c / gr;
      return num({ prompt: s[0].replace('#', '') + '. Its potential temperature is ' + fx(d, 1) + ' K lower than that of the air above, which is ' + th + ' K. Barometers show that long gravity waves on top of the cold air travel through it at ' + fx(c, 1) + ' m/s. Their speed is ' + tex('c = \\sqrt{g\'h}') + ', where ' + tex('g\' = g\\,\\Delta\\theta/\\theta') + ' and ' + tex('h') + ' is the depth of the cold air. Use ' + a3Grav +
          '. How deep is the cold air? Answer in meters to three significant figures.',
        answer: H, sf: 3, unit: 'm', hints: ['The barometers measure the depth without a balloon: the deeper the cold air, the faster its waves.', 'Find ' + tex('g\'') + ' first. Then square both sides of ' + tex('c = \\sqrt{g\'h}') + '.'],
        why: tex('g\' = 9.81 \\times \\dfrac{' + fx(d, 1) + '}{' + th + '} = ' + tsg(gr, 4)) + ' m/s², and ' + tex('h = \\dfrac{c^2}{g\'} = \\dfrac{' + fx(c, 1) + '^2}{' + tsg(gr, 4) + '} = ' + a3Three(H)) + ' m. The speed enters squared, so an error of 5% in it makes an error of 10% in the depth.',
        meta: { kind: kind, py: c + ' ** 2 * ' + th + ' / 9.81 / ' + d } });
    }
    if (kind === 'internal wave') {
      const s = r.pick(a3Sources), Lx = r.step.apply(null, s[1]), Lz = r.step.apply(null, s[2]), n = r.step.apply(null, s[3]), k = 2 * Math.PI / (1000 * Lx), m = 2 * Math.PI / (1000 * Lz), K = Math.sqrt(k * k + m * m), c = n / K;
      if (Lx < 2 * Lz) again();
      return num({ prompt: s[0] + ' sends out an internal gravity wave through air with ' + tex('N = ' + fx(n, 4)) + ' s⁻¹. The wavelength is ' + Lx + ' km along the ground and ' + Lz + ' km in the vertical. With the rotation of the Earth left out, the dispersion relation is ' + tex('\\omega^2 = \\dfrac{N^2k^2}{k^2 + m^2}') + ', where the wavenumbers ' + tex('k') + ' and ' + tex('m') + ' are ' + tex('2\\pi') + ' divided by the horizontal and the vertical wavelength. How fast do the crests travel along the ground, relative to the air? Answer in m/s to three significant figures.',
        answer: c, sf: 3, unit: 'm/s', hints: ['The phase speed along the ground is ' + tex('\\omega/k') + '. Divide the dispersion relation by ' + tex('k^2') + '.', tex('c = \\dfrac{N}{\\sqrt{k^2 + m^2}}') + ', with both wavelengths in meters.'],
        why: tex('k = ' + tsg(k, 4)) + ' and ' + tex('m = ' + tsg(m, 4)) + ' per meter, so ' + tex('c = \\dfrac{' + fx(n, 4) + '}{' + tsg(K, 4) + '} = ' + tsg(c, 3)) + ' m/s. ' + (n / m > 1.02 * c ? 'A much longer wave with the same vertical wavelength would travel at ' + tex('N/m = ' + tsg(n / m, 3)) + ' m/s.' : 'The wave is so long that ' + tex('N/m') + ' alone gives nearly the same speed: the vertical wavelength decides.'),
        meta: { kind: kind, py: n + ' * 1000 / (2 * math.pi * math.hypot(1 / ' + Lx + ', 1 / ' + Lz + '))' } });
    }
    if (kind === 'vertical wavelength' || kind === 'fading with height') {
      const up = kind === 'vertical wavelength', N = up ? r.step(0.009, 0.014, 0.0005) : r.step(0.008, 0.012, 0.0005), U = up ? r.int(7, 22) : r.int(13, 34), limit = 2 * Math.PI * U / N / 1000, L = up ? Math.round(limit * r.step(1.3, 3, 0.1)) : Math.round(2 * limit * r.step(0.3, 0.76, 0.02)) / 2, l = N / U, k = 2 * Math.PI / (1000 * L);
      const story = r.pick(['A steady wind of ' + U + ' m/s crosses a set of parallel ridges ' + L + ' km apart.', 'Air streams at ' + U + ' m/s across a plateau cut by parallel valleys, ' + L + ' km from one ridge to the next.']) + ' The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹ at all heights. The waves over the ridges stand still, and ';
      if (up) {
        if (L > 45 || l < 1.2 * k) again();
        const m = Math.sqrt(l * l - k * k), z = 2 * Math.PI / m / 1000;
        return num({ prompt: story + 'their vertical wavenumber ' + tex('m') + ' follows from ' + tex('m^2 = l^2 - k^2') + ', with ' + tex('l = N/U') + ' and ' + tex('k = 2\\pi') + ' divided by the distance between the ridges. What is the vertical wavelength, ' + tex('2\\pi/m') + '? Answer in km to three significant figures.',
          answer: z, sf: 3, unit: 'km', hints: ['Find ' + tex('l') + ' and ' + tex('k') + ' first, both per meter. The larger one tells whether the wave climbs.', 'Take the difference of the squares, then the root.'],
          why: tex('l = ' + tsg(l, 4)) + ' and ' + tex('k = ' + tsg(k, 4)) + ' per meter, so ' + tex('m = \\sqrt{l^2 - k^2} = ' + tsg(m, 4)) + ' per meter and ' + tex('2\\pi/m = ' + a3M(Number((1000 * z).toPrecision(3)))) + ' m, or ' + sg(z, 3) + ' km. Because ' + tex('l') + ' is larger than ' + tex('k') + ', the wave climbs with its crests leaning into the wind and carries energy upward.',
          meta: { kind: kind, py: '1 / math.sqrt((' + N + ' * 1000 / (2 * math.pi * ' + U + ')) ** 2 - 1 / ' + L + ' ** 2)' } });
      }
      if (L < 2 || k < 1.25 * l) again();
      const q = r.pick([['half', 2], ['one fifth', 5], ['one tenth', 10]]), mu = Math.sqrt(k * k - l * l), z = Math.log(q[1]) / mu;
      if (z > 7500) again();
      return num({ prompt: story + tex('k = 2\\pi') + ' divided by the distance between the ridges is larger than ' + tex('l = N/U') + '. So the waves fade with height as ' + tex('e^{-\\mu z}') + ', with ' + tex('\\mu^2 = k^2 - l^2') + '. How far above the ridge tops have they faded to ' + q[0] + ' of their size there? Answer in meters to three significant figures.',
        answer: z, sf: 3, unit: 'm', hints: ['Find ' + tex('l') + ' and ' + tex('k') + ' first, both per meter, and from them ' + tex('\\mu') + '.', 'Set ' + tex('e^{-\\mu z}') + ' equal to the share that is left and take the natural logarithm.'],
        why: tex('l = ' + tsg(l, 4)) + ' and ' + tex('k = ' + tsg(k, 4)) + ' per meter, so ' + tex('\\mu = \\sqrt{k^2 - l^2} = ' + tsg(mu, 4)) + ' per meter and ' + tex('z = \\dfrac{\\ln ' + q[1] + '}{\\mu} = ' + a3Three(z)) + ' m. Under the same wind, ridges more than ' + tex('2\\pi U/N = ' + fx(limit, 1)) + ' km apart would send their waves up instead.',
        meta: { kind: kind, py: 'earth.solve(lambda z: math.exp(-z * math.sqrt((2 * math.pi / ' + 1000 * L + ') ** 2 - (' + N + ' / ' + U + ') ** 2)) - 1 / ' + q[1] + ', 0, 1e6)' } });
    }
    const N = r.pick([0.009, 0.01, 0.011, 0.012]), limit = function (U) { return 2 * Math.PI * U / N / 1000; };
    // [distance between ridges in km, wind in m/s]: the right one first; then the widest ridges, the weakest wind and the strongest wind
    const S = [[r.int(9, 15), r.step(1.25, 1.7, 0.05)], [r.int(29, 38), r.step(0.68, 0.84, 0.04)], [r.int(5, 8), r.step(0.5, 0.8, 0.05)], [r.int(41, 50), r.step(0.3, 0.55, 0.05)]].map(function (x) { return [Math.round(limit(x[0]) * x[1]), x[0]]; });
    if (S.some(function (s, i) { return i === 0 ? s[0] < 1.15 * limit(s[1]) : s[0] > 0.87 * limit(s[1]) || s[0] < 2; }) || S[1][0] < S[0][0] + 2 || S[1][0] < S[3][0] + 1 || S[2][1] > S[0][1] - 2 || S[0][0] === S[3][0]) again();
    const text = function (s) { return 'Ridges ' + s[0] + ' km apart in a wind of ' + s[1] + ' m/s'; };
    return mc(r, { prompt: 'In four places a steady wind crosses parallel ridges. The air everywhere has ' + tex('N = ' + fx(N, 3)) + ' s⁻¹, and the wind is the same at all heights. In which place do the standing waves climb on into the stratosphere, and not fade with height?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Compare the time the air needs from one ridge to the next with the time of one buoyancy swing, ' + tex('2\\pi/N') + '.', 'Waves climb where ' + tex('k = 2\\pi/L') + ', with ' + tex('L') + ' the distance between the ridges, is smaller than ' + tex('l = N/U') + '.'],
      why: 'The waves climb where the ridges are more than ' + tex('2\\pi U/N') + ' apart. That distance is ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(limit(s[1]), 1) + ' km for ' + s[1] + ' m/s'; }).join(', ') + '. Only the ridges ' + S[0][0] + ' km apart in the wind of ' + S[0][1] + ' m/s lie beyond it. A strong wind crosses even wide ridges too fast for buoyancy to keep up.',
      meta: { kind: kind } });
  };

  const a3Wave = tex('c = U - \\dfrac{\\beta}{k^2 + l^2}');
  G['A3-07'] = function (r) {
    const kind = r.pick(['phase speed', 'stationary wavelength', 'mean wind', 'around the globe', 'which wave moves west']);
    if (kind === 'phase speed') {
      const lat = r.int(32, 62), b = Number(a3Beta(lat).toPrecision(3)), Lx = r.step(3000, 9000, 100), Ly = r.int(0, 1) ? r.step(4000, 12000, 500) : 0, U = r.int(8, 30), k2 = Math.pow(2 * Math.PI / (1000 * Lx), 2), l2 = Ly ? Math.pow(2 * Math.PI / (1000 * Ly), 2) : 0, back = b / (k2 + l2), c = U - back, sum = Number(k2.toPrecision(4)) + Number(l2.toPrecision(4));
      if (Math.abs(c) < 1 || c < -9 || c > 22) again();
      return num({ prompt: 'Near ' + a3Lat(lat) + ' the mean wind blows from the west at ' + U + ' m/s, and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. ' + r.pick(['A Rossby wave there has a wavelength of ', 'The troughs of the westerlies there form a Rossby wave with a wavelength of ']) + a3N(Lx) + ' km from west to east' + (Ly ? ' and of ' + a3N(Ly) + ' km from south to north' : '. The wave is so long from south to north that ' + tex('l') + ' may be taken as zero') + '. Its phase speed is ' + a3Wave + ', where ' + tex('k') + (Ly ? ' and ' + tex('l') + ' are ' + tex('2\\pi') + ' divided by the two wavelengths' : ' is ' + tex('2\\pi') + ' divided by the wavelength') +
          '. How fast do the crests move over the ground? Count eastward as positive. Answer in m/s to one decimal place.',
        answer: c, dp: 1, tol: 0.1, unit: 'm/s', hints: ['A Rossby wave always runs west through the air. The wind carries it east.', 'Find ' + tex(Ly ? 'k^2 + l^2' : 'k^2') + ' first, with wavelengths in meters, and keep four figures of it.'],
        why: tex('k^2' + (Ly ? ' + l^2' : '') + ' = ' + (Ly ? tsg(k2, 4) + ' + ' + tsg(l2, 4) + ' = ' : '') + tsg(sum, 4)) + ' m⁻², so ' + tex('c = ' + U + ' - \\dfrac{' + tsg(b, 3) + '}{' + tsg(sum, 4) + '} = ' + U + ' - ' + fx(back, 1) + ' = ' + fx(c, 1)) + ' m/s. ' + (c > 0 ? 'The wind wins: the crests drift east, more slowly than the air.' : 'The wave is long enough to run west faster than the wind carries it east.'),
        meta: { kind: kind, py: U + ' - ' + b + ' / (4 * math.pi ** 2 * (1 / (' + Lx + ' * 1000) ** 2' + (Ly ? ' + 1 / (' + Ly + ' * 1000) ** 2' : '') + '))' } });
    }
    if (kind === 'stationary wavelength') {
      const ridge = r.int(0, 1) === 1, lat = ridge ? a3Land(r, 32, 62) : a3Side(r, 32, 62), U = r.int(8, 26), b = a3Beta(lat), L = 2 * Math.PI * Math.sqrt(U / b) / 1000;
      return num({ prompt: (ridge ? 'Near ' + a3Lat(lat) + ' a long mountain range stands across a west wind of ' + U + ' m/s. It sets up a train of Rossby waves downstream that stand still over the ground.' : 'Near ' + a3Lat(lat) + ' the troughs and ridges of a train of Rossby waves have stayed over the same places for two weeks, in a west wind of ' + U + ' m/s.') + ' The waves are very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + '. Take ' + tex('\\beta = \\dfrac{2\\Omega\\cos\\varphi}{a}') + ' with ' + a3Om + ' and the radius of Earth ' + tex('a') + ' = 6,371 km. How long are the waves from crest to crest? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: ['A wave stands still when it runs west through the air just as fast as the wind carries it east.', 'Set ' + tex('U = \\beta/k^2') + ' and solve for the wavelength: ' + tex('L = 2\\pi\\sqrt{U/\\beta}') + '.'],
        why: tex('\\beta = \\dfrac{2 \\times 7.292\\times10^{-5} \\times \\cos ' + Math.abs(lat) + '^\\circ}{6{,}371{,}000} = ' + tsg(b, 4) + a3Unit) + ', so ' + tex('L = 2\\pi\\sqrt{\\dfrac{' + U + '}{' + tsg(b, 4) + '}} = ' + a3M(Number((1000 * L).toPrecision(3)))) + ' m, or ' + a3N(Number(L.toPrecision(3))) + ' km. Shorter waves would drift east in this wind, and longer ones would move west.',
        meta: { kind: kind, py: 'earth.solve(lambda L: earth.rossby_wave_speed(' + U + ', L, ' + lat + '), 100, 60000)' } });
    }
    if (kind === 'mean wind') {
      const lat = r.int(34, 60), b = Number(a3Beta(lat).toPrecision(3)), Lx = r.step(4000, 9000, 100), k = 2 * Math.PI / (1000 * Lx), days = r.int(3, 8), U0 = r.int(9, 28), D = Math.round((U0 - b / (k * k)) * days * 86400 / 1e5) * 100, c = 1000 * D / (86400 * days), U = c + b / (k * k);
      if (Math.abs(D) < 300 || c < -5 || c > 14 || U < 7 || U > 32) again();
      return num({ prompt: r.pick(['A trough in the westerlies belongs to a Rossby wave ', 'A ridge of high pressure aloft belongs to a Rossby wave ']) + a3N(Lx) + ' km long. In ' + days + ' days it moves ' + a3N(Math.abs(D)) + ' km to the ' + (D > 0 ? 'east' : 'west') + '. The wave is very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + ', and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. One day is 86,400 s. How strong is the mean west wind ' + tex('U') + '? Answer in m/s to one decimal place.',
        answer: U, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Find the speed of the wave over the ground first, negative if it moves west.', 'Solve the formula for the wind: ' + tex('U = c + \\beta/k^2') + ', with ' + tex('k = 2\\pi') + ' divided by the wavelength in meters.'],
        why: tex('c = \\dfrac{' + (D < 0 ? '-' : '') + a3M(1000 * Math.abs(D)) + '}{' + days + ' \\times 86{,}400} = ' + fx(c, 2)) + ' m/s and ' + tex('\\beta/k^2 = ' + tsg(b, 3) + ' \\times \\left(\\dfrac{' + a3M(1000 * Lx) + '}{2\\pi}\\right)^2 = ' + fx(b / (k * k), 2)) + ' m/s, so ' + tex('U = ' + (c < 0 ? '(' + fx(c, 2) + ')' : fx(c, 2)) + ' + ' + fx(b / (k * k), 2) + ' = ' + fx(U, 1)) + ' m/s. The air streams through the wave ' + (c > 0 ? 'faster than the wave itself moves.' : 'from west to east while the wave itself moves west.'),
        meta: { kind: kind, py: D + ' / (' + days + ' * 86.4) + ' + b + ' * (' + Lx + ' * 1000 / (2 * math.pi)) ** 2' } });
    }
    if (kind === 'around the globe') {
      const lat = r.int(42, 64), b = Number(a3Beta(lat).toPrecision(3)), s = [r.int(2, 4), r.int(5, 8)], step = 10 * s[0] * s[1], C = Math.round(2 * Math.PI * 6371 * Math.cos(E().rad(lat)) / step) * step, U = r.int(11, 24), L = s.map(function (n) { return C / n; }), c = L.map(function (x) { return U - b * Math.pow(1000 * x / (2 * Math.PI), 2); }), word = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight' };
      if (Math.abs(c[1]) < 1 || c[0] > -2 || c[0] < -34) again();
      return tb({ prompt: 'The circle of latitude ' + lat + '° N is about ' + a3N(C) + ' km long, and Rossby waves have to fit around it a whole number of times. Take waves that are very long from south to north, so that ' + tex('l = 0') + ' in ' + a3Wave + '. The mean wind blows from the west at ' + U + ' m/s, and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. Fill in the wavelength of each wave in km, to the nearest kilometer, and the speed of its crests over the ground in m/s, to one decimal place, with a minus sign for motion to the west. Carry at least four figures through the work.',
        header: ['Crests around the globe', 'Wavelength (km)', 'Speed of the crests (m/s)'],
        rows: [0, 1].map(function (i) { return [word[s[i]], a3Cell(L[i], 0), a3Cell(c[i], 1, 0.1)]; }),
        hints: ['Divide the length of the circle by the number of crests.', 'With ' + tex('k = 2\\pi/L') + ' the wave runs west through the air at ' + tex('\\beta/k^2 = \\beta\\left(\\dfrac{L}{2\\pi}\\right)^2') + '.'],
        why: [0, 1].map(function (i) { return word[s[i]] + ' crests: ' + tex('L = ' + a3M(C) + '/' + s[i] + ' = ' + a3M(L[i])) + ' km and ' + tex('c = ' + U + ' - ' + fx(U - c[i], 1) + ' = ' + fx(c[i], 1)) + ' m/s. '; }).join('') + 'The long wave moves west and the short one ' + (c[1] > 0 ? 'east' : 'moves west more slowly') + '. In the real atmosphere the longest waves move west much more slowly than this, because the formula leaves out the stretching of columns of air.',
        meta: { kind: kind, py: '[v for n in (' + s.join(', ') + ') for v in (' + C + ' / n, ' + U + ' - ' + b + ' / (2 * math.pi * n / (' + C + ' * 1000)) ** 2)]' } });
    }
    const lat = r.int(36, 58), b = Number(a3Beta(lat).toPrecision(3)), still = function (U) { return 2 * Math.PI * Math.sqrt(U / b) / 1000; }, near = function (x) { return Math.round(x / 100) * 100; };
    // [wavelength in km, wind in m/s]: the right one first; then the longest wave, the wave in the weakest wind and the one in the strongest wind
    const S = [[r.int(9, 13), r.step(1.14, 1.3, 0.04)], [r.int(28, 36), r.step(0.78, 0.88, 0.02)], [r.int(5, 7), r.step(0.6, 0.85, 0.05)], [r.int(40, 48), r.step(0.45, 0.65, 0.05)]].map(function (x) { return [near(still(x[0]) * x[1]), x[0]]; }), c = S.map(function (s) { return s[1] - b * Math.pow(1000 * s[0] / (2 * Math.PI), 2); });
    if (c[0] > -1.5 || c.slice(1).some(function (x) { return x < 1; }) || S[1][0] < S[0][0] + 400 || S[1][0] < S[3][0] + 300 || S[0][0] === S[3][0]) again();
    const text = function (s) { return a3N(s[0]) + ' km long in a west wind of ' + s[1] + ' m/s'; };
    return mc(r, { prompt: 'Four Rossby waves are found near ' + a3Lat(lat) + ' in different weeks. All are very long from south to north, so ' + tex('l = 0') + ' in ' + a3Wave + ', and ' + tex('\\beta = ' + tsg(b, 3) + a3Unit) + '. Which of them moves west over the ground?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Every Rossby wave runs west through the air. It moves west over the ground only if it outruns the wind.', 'With ' + tex('k = 2\\pi/L') + ' the term ' + tex('\\beta/k^2') + ' grows with the square of the wavelength. Compare it with the wind.'],
      why: 'The speeds over the ground are ' + c.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 1).replace('-', '−') + ' m/s for the wave of ' + a3N(S[i][0]) + ' km'; }).join(', ') + ', with eastward positive. The longest wave runs west through the air fastest, but it also sits in a much stronger wind.',
      meta: { kind: kind } });
  };

  const a3Eady = tex('\\sigma = 0.31\\,\\dfrac{f}{N}\\,\\dfrac{dU}{dz}');
  // the rate per day of the fastest wave: f in 1/s, shear in 1/s, N in 1/s
  const a3Rate = function (f, shear, N) { return 0.31 * f / N * shear * 86400; };
  G['A3-09'] = function (r) {
    const kind = r.pick(['growth rate', 'wind needed', 'fastest wave', 'two storm seasons', 'which grows fastest']);
    if (kind === 'growth rate') {
      const where = r.pick(['Under a jet stream near ', 'Over a stormy ocean near ', 'Along the east coast of a continent near ']), lat = where.indexOf('coast') > 0 ? a3Land(r, 34, 60) : a3Side(r, 34, 60), f = a3f(lat), N = r.step(0.0105, 0.0135, 0.0005), H = r.step(8, 12, 0.5), dU = r.int(18, 46), s = a3Rate(f, dU / (1000 * H), N);
      if (s < 0.35 || s > 1.35) again();
      return num({ prompt: where + a3Lat(lat) + ' the west wind grows steadily with height, by ' + dU + ' m/s from the ground to the tropopause ' + fx(H, 1) + ' km up. The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹. In Eady\'s model the fastest wave grows at the rate ' + a3Eady + '. Use ' + a3Om + ' and the size of ' + tex('f') + '; one day is 86,400 s. What is the growth rate? Answer per day, to three significant figures.',
        answer: s, sf: 3, unit: 'per day', hints: ['The shear ' + tex('dU/dz') + ' is the growth of the wind divided by the height in meters.', 'The formula gives a rate per second. A day has 86,400 seconds, so the rate per day is that many times larger.'],
        why: a3F(lat) + ' and ' + tex('dU/dz = ' + dU + '/' + a3M(1000 * H) + ' = ' + tsg(dU / (1000 * H), 4)) + ' s⁻¹, so ' + tex('\\sigma = 0.31 \\times \\dfrac{' + tsg(f, 4) + '}{' + fx(N, 4) + '} \\times ' + tsg(dU / (1000 * H), 4) + ' \\times 86{,}400 = ' + tsg(s, 3)) + ' per day. A weak wave grows by a factor of ' + tex('e = 2.7') + ' in ' + fx(1 / s, 1) + ' days.',
        meta: { kind: kind, py: '0.31 * ' + dU + ' * 86400 / (1000 * earth.deformation_radius(' + N + ', ' + H + ' * 1000, ' + lat + '))' } });
    }
    if (kind === 'wind needed') {
      const lat = a3Side(r, 36, 60), f = a3f(lat), N = r.step(0.0105, 0.0135, 0.0005), H = r.step(8, 12, 0.5), T = r.step(14, 40, 1), s = Math.log(2) / (3600 * T), dU = s * N / (0.31 * f) * 1000 * H;
      if (dU < 14 || dU > 55) again();
      return num({ prompt: r.pick(['A young storm', 'A weak disturbance']) + ' near ' + a3Lat(lat) + ' doubles its strength every ' + T + ' hours. Suppose that it grows like the fastest wave of Eady\'s model, at the rate ' + a3Eady + '. The air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹, the tropopause is ' + fx(H, 1) + ' km up, and the west wind grows steadily with height. Use ' + a3Om + ' and the size of ' + tex('f') + '. By how much is the wind at the tropopause stronger than at the ground? Answer in m/s to three significant figures.',
        answer: dU, sf: 3, unit: 'm/s', hints: ['A wave that grows as ' + tex('e^{\\sigma t}') + ' doubles when ' + tex('\\sigma t = \\ln 2') + '. Find the rate per second first.', 'Solve the formula for the shear ' + tex('dU/dz') + ', then multiply by the height of the tropopause in meters.'],
        why: tex('\\sigma = \\dfrac{\\ln 2}{' + a3M(3600 * T) + '} = ' + tsg(s, 4)) + ' s⁻¹ and ' + a3F(lat) + '. The shear is ' + tex('\\dfrac{\\sigma N}{0.31f}') + ', and over ' + a3N(1000 * H) + ' m it adds up to ' + tex('\\dfrac{' + tsg(s, 4) + ' \\times ' + fx(N, 4) + ' \\times ' + a3M(1000 * H) + '}{0.31 \\times ' + tsg(f, 4) + '} = ' + tsg(dU, 3)) + ' m/s. A storm that grows faster than its jet allows often has help from the heat of condensation.',
        meta: { kind: kind, py: 'earth.solve(lambda dU: 0.31 * dU / (1000 * earth.deformation_radius(' + N + ', ' + H + ' * 1000, ' + lat + ')) * 3600 * ' + T + ' - math.log(2), 0, 900)' } });
    }
    if (kind === 'fastest wave') {
      const sea = r.int(0, 2) === 0, lat = a3Side(r, sea ? 28 : 34, sea ? 52 : 62), f = a3f(lat), N = sea ? r.step(0.003, 0.006, 0.0005) : r.step(0.01, 0.0135, 0.0005), H = sea ? r.step(500, 1200, 50) : r.step(8000, 12000, 500), Ld = N * H / f / 1000, L = 3.9 * Ld;
      if (L > 6500) again();
      return num({ prompt: (sea ? 'In the upper ' + a3N(H) + ' m of the ocean near ' + a3Lat(lat) + ' the current weakens steadily with depth, and the water there has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹.' : 'Near ' + a3Lat(lat) + ' the west wind grows steadily with height up to the tropopause, ' + fx(H / 1000, 1) + ' km up, and the air has ' + tex('N = ' + fx(N, 4)) + ' s⁻¹.') + ' In Eady\'s model the wave that grows fastest is 3.9 deformation radii long, and the deformation radius is ' + tex('NH/f') + ' for a layer of depth ' + tex('H') + '. Use ' + a3Om + ' and the size of ' + tex('f') + '. How long is that wave? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: ['The strength of the ' + (sea ? 'current' : 'wind') + ' sets how fast the wave grows, not how long it is.', 'Find ' + tex('f = 2\\Omega\\sin\\varphi') + ' and the deformation radius first, with the depth in meters.'],
        why: a3F(lat) + ', so ' + tex('NH/f = \\dfrac{' + fx(N, 4) + ' \\times ' + a3M(H) + '}{' + tsg(f, 4) + '} = ' + a3M(Number((1000 * Ld).toPrecision(3)))) + ' m, or ' + a3N(Number(Ld.toPrecision(3))) + ' km, and 3.9 times that is ' + a3N(Number(L.toPrecision(3))) + ' km. ' + (sea ? 'Storms in the sea are far smaller than storms in the air, because ' + tex('NH') + ' is far smaller there.' : 'Waves shorter than about 2.6 deformation radii, here ' + a3N(roundTo(2.62 * Ld / 100, 0) * 100) + ' km, do not grow at all in this model.'),
        meta: { kind: kind, py: '3.9 * earth.deformation_radius(' + N + ', ' + H + ', ' + lat + ')' } });
    }
    if (kind === 'two storm seasons') {
      const lat = r.int(38, 56), f = Number(a3f(lat).toPrecision(3)), two = r.pick([['Winter', 'Summer', [246, 256], [260, 268]], ['Off the east coast of a continent', 'In the middle of a continent in summer', [250, 260], [262, 270]]]);
      const A = [[r.step(9, 14, 0.5), r.step(0.0105, 0.012, 0.0005), r.int(two[2][0], two[2][1])], [r.step(3.5, 6.5, 0.5), r.step(0.0115, 0.013, 0.0005), r.int(two[3][0], two[3][1])]].map(function (x, i) {
        const shear = 9.81 / (f * x[2]) * x[0] / 1e6, rate = a3Rate(f, shear, x[1]);
        return { name: two[i], dT: x[0], N: x[1], T: x[2], shear: 1000 * shear, rate: rate };
      });
      return tb({ prompt: 'The strength of storms follows the contrast of temperature between equator and pole. By the thermal wind relation the west wind grows with height at the rate ' + tex('\\dfrac{dU}{dz} = \\dfrac{g}{fT}\\,\\dfrac{\\Delta T}{\\Delta y}') + ', and the fastest wave of Eady\'s model grows at ' + a3Eady + '. Use ' + a3Grav + ' and ' + tex('f = ' + tsg(f, 3)) + ' s⁻¹; one day is 86,400 s. The table gives the fall of temperature toward the pole over 1,000 km, the mean temperature and ' + tex('N') +
          '. Fill in the growth of the wind with height in m/s per km and the growth rate per day, both to two decimal places.',
        header: ['Case', tex('\\Delta T') + ' over 1,000 km (K)', tex('T') + ' (K)', tex('N') + ' (s⁻¹)', tex('dU/dz') + ' (m/s per km)', 'Growth rate (per day)'],
        rows: A.map(function (a) { return [a.name, fx(a.dT, 1), String(a.T), fx(a.N, 4), a3Cell(a.shear, 2, 0.01), a3Cell(a.rate, 2, 0.01)]; }),
        hints: ['Put the distance of 1,000 km into meters. The shear then comes out in s⁻¹, and 0.001 s⁻¹ is 1 m/s per km.', 'Use the shear in s⁻¹ for the growth rate, and multiply by the seconds in a day.'],
        why: A.map(function (a) { return a.name + ': ' + tex('\\dfrac{9.81}{' + tsg(f, 3) + ' \\times ' + a.T + '} \\times \\dfrac{' + fx(a.dT, 1) + '}{1{,}000{,}000} = ' + tsg(a.shear / 1000, 3)) + ' s⁻¹, or ' + fx(a.shear, 2) + ' m/s per km, and ' + tex('0.31 \\times \\dfrac{' + tsg(f, 3) + '}{' + fx(a.N, 4) + '} \\times ' + tsg(a.shear / 1000, 3) + ' \\times 86{,}400 = ' + fx(a.rate, 2)) + ' per day. '; }).join('') +
          'The Coriolis parameter cancels in the second result, so the contrast of temperature and ' + tex('N') + ' decide.',
        meta: { kind: kind, py: '[v for dT, T, N in [' + A.map(function (a) { return '(' + a.dT + ', ' + a.T + ', ' + a.N + ')'; }).join(', ') + '] for v in (9.81 * dT / T / ' + f + ' / 1000, 0.31 * 9.81 * dT * 0.0864 / (N * T))]' } });
    }
    // [shear in m/s per km, N in 1/s, latitude]: the right one first; then the strongest shear, the highest latitude and the least stable air
    const S = [[r.step(3, 3.7, 0.1), r.pick([0.0105, 0.011, 0.0115]), r.int(46, 56)], [r.step(4.1, 4.8, 0.1), r.pick([0.013, 0.0135, 0.014]), r.int(23, 30)], [r.step(1.5, 2.3, 0.1), r.pick([0.012, 0.0125]), r.int(64, 72)], [r.step(1.4, 2, 0.1), r.pick([0.0085, 0.009]), r.int(34, 43)]], q = S.map(function (s) { return a3Rate(a3f(s[2]), s[0] / 1000, s[1]); });
    if (q.slice(1).some(function (x) { return x > 0.85 * q[0]; })) again();
    const text = function (s) { return fx(s[0], 1) + ' m/s per km, ' + tex('N = ' + fx(s[1], 4)) + ' s⁻¹, at ' + a3Lat(s[2]); };
    return mc(r, { prompt: 'Four regions of west wind are described by the growth of the wind with height, by ' + tex('N') + ' and by latitude. In Eady\'s model the fastest wave grows at the rate ' + a3Eady + ', with ' + tex('f = 2\\Omega\\sin\\varphi') + ' and ' + a3Om + '. In which region does a storm grow fastest?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['Three things decide together: the shear, the rotation at that latitude, and the stability of the air, which holds growth back.', 'Only the ratio of the rates matters, so compare ' + tex('\\sin\\varphi') + ' times the shear divided by ' + tex('N') + '.'],
      why: 'The rates are ' + q.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 2) + ' per day at ' + a3Lat(S[i][2]); }).join(', ') + '. The strongest shear lies too close to the equator and in more stable air, and neither a high latitude nor a small ' + tex('N') + ' makes up for a weak shear.',
      meta: { kind: kind } });
  };
