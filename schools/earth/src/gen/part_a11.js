  // ---------------------------------------------------------------------------------------------------------------------
  // A11, climate dynamics: equilibrium temperature under a gray layer, feedbacks and their gain, the two-layer model
  // Convention everywhere: N = F - lambda T, with lambda positive when it holds the climate back
  // ---------------------------------------------------------------------------------------------------------------------
  const a11Sig = tex('\\sigma = 5.67\\times10^{-8}\\ \\mathrm{W\\,m^{-2}K^{-4}}'), a11Lam = tex('\\lambda'), a11Gam = tex('\\gamma');
  const a11T = function (F) { return Math.pow(F / 5.67e-8, 0.25); };                                          // the temperature of a blackbody that sends out F W/m²
  const a11N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−'); };
  const a11Q = function (F) { return '\\left(\\dfrac{' + F + '}{5.67\\times10^{-8}}\\right)^{1/4}'; };
  const a11Four = function (x) { return Number(x.toPrecision(4)); };
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const a11Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const a11Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  G['A11-01'] = function (r) {
    const kind = r.pick(['one leaky layer', 'from the temperature', 'smoke aloft', 'with convection', 'which change']);
    const layer = 'Its air acts like one layer that lets sunlight through, absorbs a share ' + tex('\\varepsilon') + ' of the infrared from the ground and gives off ' + tex('\\varepsilon\\sigma T_\\mathrm{a}^4') + ' upward and as much downward';
    if (kind === 'one leaky layer') {
      const earth = r.int(0, 2) === 0, A = earth ? r.int(236, 242) : r.step(130, 420, 2), e = earth ? r.step(0.7, 0.84, 0.01) : r.step(0.3, 0.95, 0.01), Ts = a11T(A / (1 - e / 2)), Ta = Ts / Math.pow(2, 0.25), air = r.int(0, 2) === 0, q = a11Four(A / (1 - e / 2)), bare = roundTo(a11T(A), 1);
      if (Ts < 235 || Ts > 345) again();
      a11Same(fx(a11T(q), 1) + fx(a11T(a11Four(q / 2)), 1), fx(Ts, 1) + fx(Ta, 1));
      return num({ prompt: (earth ? 'In a simple model of Earth' : 'On an invented planet') + ' each square meter absorbs ' + A + ' W/m² of sunlight on average, and the planet is in balance. ' + layer + ', with ' + tex('\\varepsilon = ' + fx(e, 2)) + '. All the sunlight reaches the ground, which is a blackbody, and only radiation carries heat. Use ' + a11Sig + '. How warm is the ' + (air ? 'layer of air' : 'ground') + '? Answer in kelvins to one decimal place.',
        answer: air ? Ta : Ts, dp: 1, tol: 0.1, unit: 'K', hints: ['Write one balance for the layer and one for the planet as a whole. What leaves the planet is the part of the ground\'s radiation that gets through and what the layer sends upward.', 'The layer takes in ' + tex('\\varepsilon\\sigma T_\\mathrm{s}^4') + ' and gives off ' + tex('2\\varepsilon\\sigma T_\\mathrm{a}^4') + ', so ' + tex('T_\\mathrm{a}^4 = T_\\mathrm{s}^4/2') + ', and the planet absorbs ' + tex('A = (1 - \\varepsilon/2)\\,\\sigma T_\\mathrm{s}^4') + '.'],
        why: tex('\\sigma T_\\mathrm{s}^4 = \\dfrac{' + A + '}{1 - ' + fx(e, 2) + '/2} = ' + sg(q, 4)) + ' W/m², ' + (air ? 'and the layer has half of that: ' + tex('T_\\mathrm{a} = ' + a11Q(sg(a11Four(q / 2), 4)) + ' = ' + fx(Ta, 1)) + ' K. The ground is at ' + fx(Ts, 1) + ' K, ' + fx(roundTo(Ts, 1) - roundTo(Ta, 1), 1) + ' K warmer.' : 'so ' + tex('T_\\mathrm{s} = ' + a11Q(sg(q, 4)) + ' = ' + fx(Ts, 1)) + ' K. Without the layer it would be ' + fx(bare, 1) + ' K. The difference of ' + fx(roundTo(Ts, 1) - bare, 1) + ' K is the greenhouse effect of this air.'),
        meta: { kind: kind, py: 'earth.blackbody_temperature(' + A + ' * 2 / (2 - ' + e + ')' + (air ? ' / 2' : '') + ')' } });
    }
    if (kind === 'from the temperature') {
      if (r.int(0, 2)) {
        const A = r.step(140, 360, 2), T = Math.round(a11T(A / (1 - r.step(0.3, 0.95, 0.01) / 2))), up = a11Four(5.67e-8 * Math.pow(T, 4)), e = 2 * (1 - A / (5.67e-8 * Math.pow(T, 4)));
        if (T < 238 || T > 340 || e < 0.25 || e > 0.97) again();
        a11Same(fx(2 * (1 - roundTo(A / up, 4)), 2), fx(e, 2));
        return num({ prompt: r.pick(['A lander on an invented planet finds', 'Thermometers all over an invented planet show']) + ' that its ground is at ' + T + ' K on average. Satellites show that each square meter absorbs ' + A + ' W/m² of sunlight on average, and the planet is in balance. ' + layer + '. All the sunlight reaches the ground, which is a blackbody, and only radiation carries heat. Use ' + a11Sig + '. What is ' + tex('\\varepsilon') + '? Answer to two decimal places.',
          answer: e, dp: 2, tol: 0.01, unit: '', hints: ['In balance the planet sends out as much as it absorbs. Which part of the ground\'s radiation is that?', 'For one such layer ' + tex('A = (1 - \\varepsilon/2)\\,\\sigma T_\\mathrm{s}^4') + ', with ' + tex('A') + ' the sunlight absorbed. Find ' + tex('\\sigma T_\\mathrm{s}^4') + ' first.'],
          why: 'The ground gives off ' + tex('5.67\\times10^{-8} \\times ' + T + '^4 = ' + sg(up, 4)) + ' W/m², and only ' + tex(A + '/' + sg(up, 4) + ' = ' + fx(A / up, 4)) + ' of it leaves the planet in the end. So ' + tex('\\varepsilon = 2 \\times (1 - ' + fx(A / up, 4) + ') = ' + fx(e, 2)) + '. A single layer that absorbed everything would let half of the ground\'s radiation go.',
          meta: { kind: kind, py: '2 - 2 * ' + A + ' / earth.blackbody_flux(' + T + ')' } });
      }
      const A = r.step(90, 190, 2), T = r.step(430, 760, 5), up = a11Four(5.67e-8 * Math.pow(T, 4)), n = 5.67e-8 * Math.pow(T, 4) / A - 1;
      if (n < 8 || Math.abs(n % 1 - 0.5) < 0.12) again();
      a11Same(fx(a11Four(up / A) - 1, 0), fx(n, 0));
      return num({ prompt: 'The ground of an invented planet is at ' + T + ' K, although each square meter absorbs only ' + A + ' W/m² of sunlight on average. The planet is in balance. Its thick air acts like many layers, one above the other. Each lets sunlight through, absorbs all infrared and gives off as much upward as downward. Only radiation carries heat. Use ' + a11Sig + '. How many such layers does it take to keep the ground this warm? Answer to the nearest whole number.',
        answer: n, dp: 0, tol: 0.5, unit: '', hints: ['The top layer must send to space what the planet absorbs. How much more does each level below it have to send up?', 'Under ' + tex('n') + ' such layers ' + tex('\\sigma T_\\mathrm{s}^4 = (n + 1)\\,A') + ', with ' + tex('A') + ' the sunlight absorbed.'],
        why: 'The ground gives off ' + tex('5.67\\times10^{-8} \\times ' + T + '^4 = ' + a11N(up).replace(/,/g, '{,}')) + ' W/m², which is ' + tex(a11N(up).replace(/,/g, '{,}') + '/' + A + ' = ' + sg(a11Four(a11Four(up) / A), 4)) + ' times what the planet absorbs. One less than that is ' + fx(n, 0) + ' layers. Venus is like this: it absorbs less sunlight than Earth does, and its ground is hot enough to melt lead.',
        meta: { kind: kind, py: 'earth.solve(lambda n: earth.planet_temperature(4 * ' + A + ', 0, n) - ' + T + ', 0, 900)' } });
    }
    if (kind === 'smoke aloft') {
      const A = r.step(180, 300, 2), b = r.step(0.15, 0.85, 0.05), q = roundTo((2 - b) * A, 2), T = a11T(q), T0 = roundTo(a11T(2 * A), 1), back = r.int(0, 2) === 0;
      const say = r.pick(['smoke from great fires', 'fine dust from the impact of an asteroid']), start = 'On an invented planet each square meter absorbs ' + A + ' W/m² of sunlight on average. The air acts like one layer that absorbs all infrared and gives off as much upward as downward, and only radiation carries heat. ';
      if (back) {
        const Tg = Math.round(T), up = a11Four(5.67e-8 * Math.pow(Tg, 4)), b1 = 2 - 5.67e-8 * Math.pow(Tg, 4) / A;
        if (b1 < 0.12 || b1 > 0.88) again();
        a11Same(fx(2 - roundTo(up / A, 4), 2), fx(b1, 2));
        return num({ prompt: start + 'Then ' + say + ' fills this layer, and part of the sunlight is absorbed there instead of at the ground. The planet as a whole absorbs as much as before. In the new balance the ground, a blackbody, is at ' + Tg + ' K. Use ' + a11Sig + '. What share of the sunlight that the planet absorbs is taken up by the layer? Answer to two decimal places.',
          answer: b1, dp: 2, tol: 0.01, unit: '', hints: ['The layer still has to send to space all that the planet absorbs, so it sends just as much down. What else reaches the ground?', 'With the share ' + tex('b') + ' absorbed in the layer, ' + tex('\\sigma T_\\mathrm{s}^4 = (1 - b)\\,A + A') + ', with ' + tex('A') + ' the sunlight that the planet absorbs.'],
          why: 'The ground gives off ' + tex('5.67\\times10^{-8} \\times ' + Tg + '^4 = ' + sg(up, 4)) + ' W/m², which is ' + tex(sg(up, 4) + '/' + A + ' = ' + fx(up / A, 4)) + ' times what the planet absorbs. So ' + tex('b = 2 - ' + fx(up / A, 4) + ' = ' + fx(b1, 2)) + '. In clear air the ground would be at ' + fx(T0, 1) + ' K.',
          meta: { kind: kind, py: '2 - earth.blackbody_flux(' + Tg + ') / ' + A } });
      }
      return num({ prompt: start + 'At first all the sunlight reaches the ground. Then ' + say + ' fills the layer, and ' + Math.round(100 * b) + '% of the sunlight is absorbed there instead of at the ground. The planet as a whole absorbs as much as before. Use ' + a11Sig + '. How warm is the ground, a blackbody, in the new balance? Answer in kelvins to one decimal place.',
        answer: T, dp: 1, tol: 0.1, unit: 'K', hints: ['The planet absorbs as much as before, so the layer must send as much to space as before, and as much down to the ground. What has changed for the ground?', 'With the share ' + tex('b') + ' absorbed in the layer, the ground gets ' + tex('(1 - b)\\,A') + ' of sunlight and ' + tex('A') + ' of infrared, with ' + tex('A') + ' the sunlight that the planet absorbs.'],
        why: 'The layer sends ' + A + ' W/m² to space and as much down. With the sunlight that gets through, the ground receives ' + tex(fx(1 - b, 2) + ' \\times ' + A + ' + ' + A + ' = ' + String(q)) + ' W/m², so ' + tex('T_\\mathrm{s} = ' + a11Q(String(q)) + ' = ' + fx(T, 1)) + ' K. In clear air it was at ' + fx(T0, 1) + ' K. The planet as a whole takes in no less energy, but the ground cools by ' + fx(T0 - roundTo(T, 1), 1) + ' K.',
        meta: { kind: kind, py: 'earth.blackbody_temperature(' + A + ' + (1 - ' + b + ') * ' + A + ')' } });
    }
    if (kind === 'with convection') {
      const A = r.step(190, 300, 2), H1 = r.step(60, 130, 5), H2 = r.step(30, H1 - 20, 5), F = [[A, A], [2 * A, 2 * A - H2], [3 * A, 3 * A - H1 - H2]], T = F.map(function (f) { return f.map(a11T); }), name = ['Upper layer', 'Lower layer', 'Ground'];
      const fall = [roundTo(T[2][0], 1) - roundTo(T[1][0], 1), roundTo(T[2][1], 1) - roundTo(T[1][1], 1)];
      return tb({ prompt: 'On an invented planet each square meter absorbs ' + A + ' W/m² of sunlight on average, all of it at the ground. The air acts like two layers, one above the other. Both absorb all infrared, and each gives off as much upward as downward. First let radiation alone carry heat. Then let rising air also carry ' + H1 + ' W/m² from the ground to the lower layer and ' + H2 + ' W/m² from the lower layer to the upper one. The planet is in balance both times. Use ' + a11Sig + '. Fill in the temperatures in kelvins to one decimal place.',
        header: ['Level', 'Radiation alone (K)', 'With convection (K)'],
        rows: name.map(function (n, i) { return [n, a11Cell(T[i][0], 1, 0.1), a11Cell(T[i][1], 1, 0.1)]; }),
        hints: ['Start at the top. Only the upper layer sends infrared to space, so its temperature is fixed by the sunlight that the planet absorbs.', 'Then go down. For each level, what comes in by radiation and by convection must equal what goes out. The temperature follows from ' + tex('T = (F/\\sigma)^{1/4}') + ', with ' + tex('F') + ' the infrared that the level sends upward.'],
        why: 'With radiation alone the upper layer sends up ' + A + ' W/m², the lower one ' + tex('2 \\times ' + A + ' = ' + 2 * A) + ' and the ground ' + tex('3 \\times ' + A + ' = ' + 3 * A) + ' W/m², so they are at ' + T.map(function (t) { return fx(t[0], 1); }).join(', ').replace(/, ([\d.]+)$/, ' and $1') + ' K. With convection the upper layer still sends up ' + A + ' W/m². The lower layer sends up ' + tex('2 \\times ' + A + ' - ' + H2 + ' = ' + F[1][1]) + ' and the ground ' + tex('3 \\times ' + A + ' - ' + H1 + ' - ' + H2 + ' = ' + F[2][1]) + ' W/m², so they are at ' + fx(T[1][1], 1) + ' and ' + fx(T[2][1], 1) + ' K. Between the ground and the lower layer the temperature now falls by ' + fx(fall[1], 1) + ' K instead of ' + fx(fall[0], 1) + ' K.',
        meta: { kind: kind, py: '[earth.blackbody_temperature(f) for f in (' + [A, A, '2 * ' + A, '2 * ' + A + ' - ' + H2, '3 * ' + A, '3 * ' + A + ' - ' + H1 + ' - ' + H2].join(', ') + ')]' } });
    }
    // four small changes; the energy that the ground sends up goes with S(1 - albedo)/(1 - e/2)
    const a = r.step(0.24, 0.36, 0.01), e = r.step(0.68, 0.84, 0.01), ds = r.step(1.5, 4.5, 0.5), da = r.step(0.01, 0.04, 0.01), de = r.step(0.02, 0.07, 0.01), ds2 = r.step(1, 3, 0.5), de2 = r.step(0.04, 0.1, 0.01), two = function (x) { return fx(x, 2); };
    if (e + de2 > 0.93) again();
    const q = function (x) { return roundTo(1 - x / 2, 3); };
    const C = [['Sunlight grows by ' + fx(ds, 1) + '%', 1 + ds / 100, tex('1 + ' + fx(ds / 100, 3) + ' = ' + fx(1 + ds / 100, 3))],
      ['The albedo falls from ' + two(a) + ' to ' + two(a - da), (1 - a + da) / (1 - a), tex(two(1 - a + da) + '/' + two(1 - a) + ' = ' + fx((1 - a + da) / (1 - a), 3))],
      ['The emissivity of the layer rises from ' + two(e) + ' to ' + two(e + de), q(e) / q(e + de), tex(fx(q(e), 3) + '/' + fx(q(e + de), 3) + ' = ' + fx(q(e) / q(e + de), 3))],
      ['Sunlight falls by ' + fx(ds2, 1) + '%, and the emissivity of the layer rises from ' + two(e) + ' to ' + two(e + de2), (1 - ds2 / 100) * q(e) / q(e + de2), tex(fx(1 - ds2 / 100, 3) + ' \\times ' + fx(q(e), 3) + '/' + fx(q(e + de2), 3) + ' = ' + fx((1 - ds2 / 100) * q(e) / q(e + de2), 3))]];
    const by = C.map(function (c) { return c[1]; }), top = by.indexOf(Math.max.apply(null, by));
    if (by.some(function (x, i) { return i !== top && by[top] - x < 0.008; })) again();
    const names = ['more sunlight', 'the lower albedo', 'the higher emissivity', 'the two changes together'];
    return mc(r, { prompt: 'An invented planet has an albedo of ' + two(a) + '. ' + layer + ', with ' + tex('\\varepsilon = ' + two(e)) + '. The sunlight that is not reflected reaches the ground, which is a blackbody, and only radiation carries heat. Which change makes the ground warmest once the planet is in balance again?',
      right: C[top][0], wrong: C.filter(function (_, i) { return i !== top; }).map(function (c) { return c[0]; }),
      hints: ['By what factor does each change multiply the infrared that the ground has to send up?', 'For one such layer ' + tex('\\sigma T_\\mathrm{s}^4 = \\dfrac{S(1 - \\alpha)}{4(1 - \\varepsilon/2)}') + ', with ' + tex('S') + ' the sunlight and ' + tex('\\alpha') + ' the albedo.'],
      why: 'The infrared from the ground is multiplied by ' + C.map(function (c, i) { return (i === 3 ? 'and by ' : i ? 'by ' : '') + c[2] + ' for ' + names[i]; }).join(', ') + '. The largest factor wins, and the temperature grows with its fourth root: here by ' + fx(100 * (Math.pow(roundTo(by[top], 3), 0.25) - 1), 1) + '%, or about ' + fx(288 * (Math.pow(roundTo(by[top], 3), 0.25) - 1), 1) + ' K for a ground at 288 K.',
      meta: { kind: kind } });
  };

  const a11Bal = 'The energy balance is written ' + tex('N = F - \\lambda T') + ', with the forcing ' + tex('F') + ', the warming ' + tex('T') + ', the heat flow ' + tex('N') + ' into the planet and the feedback parameter ' + a11Lam + ', which is positive when it holds the climate back. ', a11U = 'W/m² per °C';
  G['A11-04'] = function (r) {
    const kind = r.pick(['still to come', 'sensitivity from data', 'gain', 'one after another', 'without the clouds']);
    if (kind === 'still to come') {
      const F = r.step(2.2, 4.8, 0.1), lam = r.step(0.8, 1.8, 0.05), T = roundTo((F - r.step(0.4, 1.7, 0.05)) / lam, 1), N = roundTo(F - lam * T, 4), d = N / lam;
      if (T < 0.7 || N < 0.35 || N > 1.8 || Math.abs(d - N) < 0.025 || Math.abs(d - T) < 0.025 || Math.abs(roundTo(roundTo(N, 2) / lam, 2) - d) > 0.01) again();            // neither the heat flow nor the warming so far may pass for the answer
      const three = function (x) { return String(roundTo(x, 3)); };
      return num({ prompt: a11Bal + r.pick(['In one climate model', 'In an invented climate']) + ' the forcing has reached ' + fx(F, 1) + ' W/m², the surface has warmed by ' + fx(T, 1) + ' °C, and ' + tex('\\lambda = ' + fx(lam, 2)) + ' ' + a11U + '. The forcing now stays as it is. How much more will the surface warm? Answer in °C to two decimal places.',
        answer: d, dp: 2, tol: 0.01, unit: '°C', hints: ['The planet goes on warming as long as heat flows into it. How large is this flow now?', 'The warming that is still to come must make ' + tex('N') + ' vanish, so it is ' + tex('N/\\lambda') + '.'],
        why: tex('N = ' + fx(F, 1) + ' - ' + fx(lam, 2) + ' \\times ' + fx(T, 1) + ' = ' + three(N)) + ' W/m², and ' + tex(three(N) + '/' + fx(lam, 2) + ' = ' + fx(d, 2)) + ' °C are still to come. In the end the surface is ' + tex(fx(F, 1) + '/' + fx(lam, 2) + ' = ' + fx(F / lam, 2)) + ' °C warmer than at the start. How long that takes, the balance does not say: the ocean decides it.',
        meta: { kind: kind, py: F + ' / ' + lam + ' - ' + T } });
    }
    if (kind === 'sensitivity from data') {
      if (r.int(0, 1)) {
        const F = r.step(1.8, 3.2, 0.1), N = r.step(0.4, 1, 0.05), T = r.step(0.8, 1.6, 0.05), lam = (F - N) / T, S = 3.93 / lam, l3 = roundTo(lam, 3);
        if (S < 1.8 || S > 5.5 || [F, N, T].some(function (x) { return Math.abs(x - S) < 0.16; })) again();                 // no printed figure may pass for the answer
        a11Same(fx(3.93 / l3, 1), fx(S, 1));
        return num({ prompt: a11Bal + 'Over an invented century the forcing grew by ' + fx(F, 1) + ' W/m², the surface warmed by ' + fx(T, 2) + ' °C, and floats in the ocean show that the heat flow into the planet grew by ' + fx(N, 2) + ' W/m². The forcing of doubled ' + tex('\\mathrm{CO_2}') + ' is 3.93 W/m². What warming do these numbers give for a doubling, once the planet is in balance? Answer in °C to one decimal place.',
          answer: S, dp: 1, tol: 0.1, unit: '°C', hints: ['The heat that still flows in has not been answered by the warming yet. How much of the forcing has?', tex('\\lambda = \\dfrac{\\Delta F - \\Delta N}{\\Delta T}') + '. Divide the forcing of a doubling by it.'],
          why: tex('\\lambda = \\dfrac{' + fx(F, 1) + ' - ' + fx(N, 2) + '}{' + fx(T, 2) + '} = ' + fx(l3, 3)) + ' ' + a11U + ', and ' + tex('3.93/' + fx(l3, 3) + ' = ' + fx(S, 1)) + ' °C. Leaving out the heat flow would give ' + fx(3.93 * T / F, 1) + ' °C, too little. The real estimate is less sure than the sum looks, because the forcing of haze is poorly known and the feedbacks may change as the pattern of warming changes.',
          meta: { kind: kind, py: '3.93 * ' + T + ' / (' + F + ' - ' + N + ')' } });
      }
      const lam0 = r.step(0.75, 1.7, 0.01), F0 = r.step(6.4, 8.4, 0.1), T1 = r.step(2, 3.4, 0.1), T2 = roundTo(T1 + r.step(1.1, 2.4, 0.1), 1), N1 = roundTo(F0 - lam0 * T1, 2), N2 = roundTo(F0 - lam0 * T2, 2), lam = (N1 - N2) / (T2 - T1), all = T2 + N2 / lam, S = all / 2, l3 = roundTo(lam, 3);
      if (N2 < 0.5 || N2 > 3.6 || N1 > 6 || S > 5.6 || [T1, T2, T2 / 2, N1, N2].some(function (x) { return Math.abs(x - S) < 0.16; })) again();
      a11Same(fx((T2 + roundTo(N2 / l3, 2)) / 2, 1), fx(S, 1));
      return num({ prompt: a11Bal + 'In a run of a climate model the ' + tex('\\mathrm{CO_2}') + ' in the air is made four times as large at once and then held. Averaged over the first ten years, the surface is ' + fx(T1, 1) + ' °C warmer and ' + tex('N') + ' is ' + fx(N1, 2) + ' W/m². Averaged over the last thirty years of the run, these are ' + fx(T2, 1) + ' °C and ' + fx(N2, 2) + ' W/m². Suppose that ' + a11Lam + ' stays the same. Four times the gas is two doublings, so half of the final warming is the warming for one doubling. How large is that? Answer in °C to one decimal place.',
        answer: S, dp: 1, tol: 0.1, unit: '°C', hints: ['On a graph of ' + tex('N') + ' against ' + tex('T') + ' the run moves along a straight line with the slope ' + tex('-\\lambda') + '. Where does the line reach ' + tex('N = 0') + '?', tex('\\lambda = \\dfrac{N_1 - N_2}{T_2 - T_1}') + ', and from the second point the surface still has to warm by ' + tex('N_2/\\lambda') + '.'],
        why: tex('\\lambda = \\dfrac{' + fx(N1, 2) + ' - ' + fx(N2, 2) + '}{' + fx(T2, 1) + ' - ' + fx(T1, 1) + '} = ' + fx(l3, 3)) + ' ' + a11U + '. The line reaches ' + tex('N = 0') + ' at ' + tex(fx(T2, 1) + ' + \\dfrac{' + fx(N2, 2) + '}{' + fx(l3, 3) + '} = ' + fx(T2 + roundTo(N2 / l3, 2), 2)) + ' °C, and half of that is ' + fx(S, 1) + ' °C. No model has to run for thousands of years to give this number, but in many of them the line bends, and then it is a little too low.',
        meta: { kind: kind, py: '-earth.linear_fit([' + T1 + ', ' + T2 + '], [' + N1 + ', ' + N2 + '])["intercept"] / earth.linear_fit([' + T1 + ', ' + T2 + '], [' + N1 + ', ' + N2 + '])["slope"] / 2' } });
    }
    const plain = 'If nothing changed but the temperature, a planet like Earth would send 3.2 W/m² more to space for each degree of warming (the Planck response). ';
    if (kind === 'gain') {
      const c = r.step(0.8, 2.5, 0.05), F = r.step(2.4, 7.8, 0.1), f = roundTo(c / 3.2, 4), g = 1 / (1 - c / 3.2);
      if (r.int(0, 1)) {
        a11Same(fx(1 / (1 - f), 2), fx(g, 2));
        return num({ prompt: plain + 'In a climate model, feedbacks from water vapor, ice and clouds together hold back ' + fx(c, 2) + ' W/m² of that for each degree. By what factor do they multiply the warming from a given forcing? This factor is the gain. Answer to two decimal places.',
          answer: g, dp: 2, tol: 0.01, unit: '', hints: ['In balance the forcing equals what the planet sends out in addition. How much is that for each degree with the feedbacks, and how much without them?', 'The gain is ' + tex('\\dfrac{1}{1 - f}') + ', with ' + tex('f') + ' the share of the Planck response that the feedbacks hold back.'],
          why: tex('f = ' + fx(c, 2) + '/3.2 = ' + fx(f, 4)) + ', so the gain is ' + tex('\\dfrac{1}{1 - ' + fx(f, 4) + '} = ' + fx(g, 2)) + '. In terms of ' + tex('\\lambda = 3.2 - ' + fx(c, 2) + ' = ' + fx(3.2 - c, 2)) + ' ' + a11U + ' it is ' + tex('3.2/' + fx(3.2 - c, 2)) + '. As ' + tex('f') + ' comes close to 1, every bit of feedback counts for more and more.',
          meta: { kind: kind, py: '3.2 / (3.2 - ' + c + ')' } });
      }
      const T = roundTo(F / (3.2 - c), 1), need = 3.2 - F / T, q = roundTo(F / T, 3);
      if (T < 1.5 || T > 7 || need < 0.7 || Math.abs(need - F / T) < 0.025) again();
      a11Same(fx(3.2 - q, 2), fx(need, 2));
      return num({ prompt: plain + 'In a climate model a forcing of ' + fx(F, 1) + ' W/m² warms the surface by ' + fx(T, 1) + ' °C once the planet is in balance. How much of the Planck response do the other feedbacks together hold back for each degree? Answer in ' + a11U + ' to two decimal places.',
        answer: need, dp: 2, tol: 0.01, unit: a11U, hints: ['How much more does the planet send to space for each degree in this model?', 'In balance ' + tex('F = \\lambda T') + ', and ' + tex('\\lambda') + ' is 3.2 less what the other feedbacks hold back.'],
        why: tex('\\lambda = ' + fx(F, 1) + '/' + fx(T, 1) + ' = ' + fx(q, 3)) + ' ' + a11U + ', so the other feedbacks hold back ' + tex('3.2 - ' + fx(q, 3) + ' = ' + fx(need, 2)) + ' ' + a11U + '. Without them the forcing would warm the surface by only ' + tex(fx(F, 1) + '/3.2 = ' + fx(F / 3.2, 1)) + ' °C, so they multiply the warming by ' + fx(T / (F / 3.2), 1) + '.',
        meta: { kind: kind, py: '(3.2 * ' + T + ' - ' + F + ') / ' + T } });
    }
    if (kind === 'one after another') {
      const F = r.step(3.5, 4.3, 0.05), w = r.step(0.9, 1.5, 0.05), i = r.step(0.2, 0.5, 0.05), c = r.step(0.1, 0.75, 0.05), order = r.shuffle([['water vapor and lapse rate', w], ['snow and ice', i], ['clouds', c]]);
      let lam = 3.2; const T0 = F / 3.2, st = order.map(function (q) { lam = roundTo(lam - q[1], 2); return { n: q[0], s: q[1], lam: lam, T: F / lam }; });
      if (lam < 0.75) again();
      const step = [st[0].T - T0, st[1].T - st[0].T, st[2].T - st[1].T], ci = st.findIndex(function (q) { return q.n === 'clouds'; });
      return tb({ prompt: 'A climate model has a forcing of ' + fx(F, 2) + ' W/m². Its Planck response alone would give a feedback parameter ' + a11Lam + ' of 3.20 ' + a11U + '. Now its other feedbacks are switched on one after another. The strength of each is given in ' + a11U + ', counted as positive when it adds to the warming, so it lowers ' + a11Lam + '. The final warming is ' + tex('T = F/\\lambda') + '. After each step fill in ' + a11Lam + ' in ' + a11U + ' and the final warming in °C, all to two decimal places.',
        header: ['Switched on', 'Strength', a11Lam + ' so far', 'Warming (°C)'],
        rows: [['Planck response alone', '', '3.20', fx(T0, 2)]].concat(st.map(function (q) { return ['then ' + q.n, '+' + fx(q.s, 2), { v: q.lam, dp: 2 }, a11Cell(q.T, 2, 0.01)]; })),
        hints: ['Strengths add up. Warmings do not.', 'Subtract each strength from the ' + a11Lam + ' before it, then divide the forcing by the new ' + a11Lam + '.'],
        why: st.map(function (q, k) { return 'With ' + q.n + ' ' + tex('\\lambda = ' + fx(k ? st[k - 1].lam : 3.2, 2) + ' - ' + fx(q.s, 2) + ' = ' + fx(q.lam, 2)) + ' and ' + tex('T = ' + fx(F, 2) + '/' + fx(q.lam, 2) + ' = ' + fx(q.T, 2)) + ' °C. '; }).join('') +
          'Clouds come ' + ['first', 'second', 'last'][ci] + ' here and add ' + fx(roundTo(st[ci].T, 2) - roundTo(ci ? st[ci - 1].T : T0, 2), 2) + ' °C. ' + (ci === 2 ? 'Switched on first, they would have added only ' + fx(roundTo(F / roundTo(3.2 - c, 2), 2) - roundTo(T0, 2), 2) : 'Switched on last, they would have added ' + fx(roundTo(st[2].T, 2) - roundTo(F / roundTo(st[2].lam + c, 2), 2), 2)) + ' °C: a feedback works on the warming that the others have already made.',
        meta: { kind: kind, py: '[v for l in (3.2 - ' + order[0][1] + ', 3.2 - ' + order[0][1] + ' - ' + order[1][1] + ', 3.2 - ' + order.map(function (q) { return q[1]; }).join(' - ') + ') for v in (l, 1 / (l / ' + F + '))]' } });
    }
    // the report's sum with the clouds taken out, or with the clouds counted twice; w: [warming, the mistake that gives it]
    const twice = r.int(0, 1) === 1, net = r.step(twice ? 1.05 : 0.9, 1.5, 0.01), c = twice ? r.step(0.2, 0.4, 0.01) : r.step(0.25, 0.75, 0.01), F = r.step(3.6, 4.2, 0.1), l = roundTo(twice ? net - c : net + c, 2), T = F / l;
    if (net - c < 0.4 || (twice && net - 2 * c < 0.42)) again();
    const flat = [['the sum of the report as it stands', F / net], ['the Planck response alone', F / 3.2]], pool = twice ? (r.int(0, 1) ? [['adding the doubled clouds to a sum that holds them once already', F / (net - 2 * c)], r.pick(flat), ['a slip in the sign', F / (net + c)]] : flat.concat([['a slip in the sign', F / (net + c)]]))
      : (r.int(0, 2) ? [flat[0], flat[1], ['a slip in the sign', F / (net - c)]] : [flat[1], ['the Planck response and the clouds alone', F / (3.2 - c)], r.pick([flat[0], ['a slip in the sign', F / (net - c)]])]);
    if (!spread([T].concat(pool.map(function (w) { return w[1]; })), 0.1)) again();
    a11Same(fx(F / l, 1), fx(T, 1));
    pool.sort(function (a, b) { return a[1] - b[1]; });
    const say = function (x) { return 'By about ' + fx(x, 1) + ' °C'; };
    return mc(r, { prompt: 'A report on a climate model lists its feedbacks in ' + a11U + ', and it counts a feedback as positive when it adds to the warming: the Planck response is −3.20, clouds are +' + fx(c, 2) + ', and all feedbacks together are −' + fx(net, 2) + '. Doubled ' + tex('\\mathrm{CO_2}') + ' is a forcing of ' + fx(F, 1) + ' W/m². By how much would a doubling warm this model in the end if ' + (twice ? 'its cloud feedback were twice as strong?' : 'its clouds did not change?'),
      right: say(T), wrong: pool.map(function (w) { return say(w[1]); }),
      hints: ['The report uses the opposite sign from ' + tex('N = F - \\lambda T') + ', where ' + a11Lam + ' is positive when it holds the climate back. What is ' + a11Lam + ' with the clouds as they are?', (twice ? 'The sum holds the clouds once already. Count them once more.' : 'Take the clouds out of the sum.') + ' Does ' + a11Lam + ' get larger or smaller? Then ' + tex('T = F/\\lambda') + '.'],
      why: 'With the clouds as they are ' + tex('\\lambda = ' + fx(net, 2)) + ' ' + a11U + '. They add to the warming, so ' + (twice ? 'counting them once more lowers it: ' + tex('\\lambda = ' + fx(net, 2) + ' - ' + fx(c, 2) + ' = ' + fx(l, 2)) : 'without them it is larger: ' + tex('\\lambda = ' + fx(net, 2) + ' + ' + fx(c, 2) + ' = ' + fx(l, 2))) + ', and ' + tex('T = ' + fx(F, 1) + '/' + fx(l, 2) + ' = ' + fx(T, 1)) + ' °C. The other figures come from ' + pool.map(function (w) { return w[0] + ' (' + fx(w[1], 1) + ' °C)'; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The IPCC report of 2021 uses the same signs as this report: its best estimate for all feedbacks together is −1.16.',
      meta: { kind: kind } });
  };

  const a11Two = 'A climate model has two layers: the surface with the upper ocean, warmer by ' + tex('T') + ', and the deep ocean, warmer by ' + tex('T_\\mathrm{d}') + '. The upper layer gains ' + tex('F - \\lambda T - \\gamma\\,(T - T_\\mathrm{d})') + ' and the deep one ' + tex('\\gamma\\,(T - T_\\mathrm{d})') + ', in W/m². ';
  G['A11-05'] = function (r) {
    const kind = r.pick(['fast warming', 'time of the fast part', 'slow part', 'two models', 'most still to come']);
    const lam = r.step(0.8, 1.8, 0.05), gam = r.step(0.45, 1, 0.05), F = r.step(3, 7.6, 0.1), sum = roundTo(lam + gam, 2), par = function (l, g) { return tex('\\lambda = ' + fx(l, 2)) + ' and ' + tex('\\gamma = ' + fx(g, 2)) + ' ' + a11U; };
    if (kind === 'fast warming') {
      if (r.int(0, 1)) {
        const T = F / sum;
        return num({ prompt: a11Two + 'Here ' + par(lam, gam) + '. A forcing of ' + fx(F, 1) + ' W/m² is switched on and held. After a few decades the surface seems to settle, while the deep ocean has hardly warmed yet. Near what warming does the surface pause? Take the deep ocean as unchanged. Answer in °C to two decimal places.',
          answer: T, dp: 2, tol: 0.01, unit: '°C', hints: ['While the surface pauses, the upper layer neither gains nor loses heat. Two flows then share the forcing.', 'Set ' + tex('F - \\lambda T - \\gamma T = 0') + '.'],
          why: tex('T = \\dfrac{F}{\\lambda + \\gamma} = \\dfrac{' + fx(F, 1) + '}{' + fx(lam, 2) + ' + ' + fx(gam, 2) + '} = ' + fx(T, 2)) + ' °C. The final warming is ' + tex('F/\\lambda = ' + fx(F, 1) + '/' + fx(lam, 2) + ' = ' + fx(F / lam, 2)) + ' °C. A record that ended here would look as if the warming were over.',
          meta: { kind: kind, py: 'earth.two_layer([' + F + '] * 60, ' + lam + ', C=2.0, C_deep=1e9, exchange=' + gam + ')[0][-1]' } });
      }
      const T = roundTo(F / sum, 2), g = F / T - lam, q = roundTo(F / T, 3);
      if (T < 1.2 || Math.abs(g - lam) < 0.025) again();
      a11Same(fx(q - lam, 2), fx(g, 2));
      return num({ prompt: a11Two + 'Here ' + tex('\\lambda = ' + fx(lam, 2)) + ' ' + a11U + '. A forcing of ' + fx(F, 1) + ' W/m² is switched on and held. After a few decades, while the deep ocean has hardly warmed yet, the surface pauses near ' + fx(T, 2) + ' °C. How large is the exchange ' + a11Gam + '? Take the deep ocean as unchanged. Answer in ' + a11U + ' to two decimal places.',
        answer: g, dp: 2, tol: 0.01, unit: a11U, hints: ['While the surface pauses, the forcing is shared between what goes to space and what goes down into the deep ocean.', 'Solve ' + tex('F = (\\lambda + \\gamma)\\,T') + ' for ' + a11Gam + '.'],
        why: tex('\\lambda + \\gamma = ' + fx(F, 1) + '/' + fx(T, 2) + ' = ' + fx(q, 3)) + ', so ' + tex('\\gamma = ' + fx(q, 3) + ' - ' + fx(lam, 2) + ' = ' + fx(g, 2)) + ' ' + a11U + '. For now the deep ocean takes up ' + fx(100 * roundTo(g, 2) / roundTo(q, 3), 0) + '% of the forcing. As it warms, it takes less and less.',
        meta: { kind: kind, py: '(' + F + ' - ' + lam + ' * ' + T + ') / ' + T } });
    }
    if (kind === 'time of the fast part') {
      const h = r.step(50, 110, 5), p = r.pick([60, 75, 80, 90, 95]), C = a11Four(4.1e6 * h / 3.156e7), tau = 4.1e6 * h / 3.156e7 / sum, t3 = a11Four(C / sum), ln = roundTo(Math.log(100 / (100 - p)), 4), t = tau * Math.log(100 / (100 - p));
      if (t < 2) again();
      a11Same(fx(t3 * ln, 1), fx(t, 1));
      return num({ prompt: a11Two + 'Here ' + par(lam, gam) + '. The upper layer is ' + h + ' m of seawater, and to warm 1 m³ of it by 1 °C takes ' + tex('4.1\\times10^6') + ' J. A forcing is switched on and held. While the deep ocean is still cold, how many years does the surface need to cover ' + p + '% of the way to its first pause? Use ' + tex('3.156\\times10^7') + ' s for a year. Answer to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: 'years', hints: ['Find the heat capacity of the upper layer in W yr/m² per °C first. Then ask how fast the distance to the pause shrinks.', 'With ' + tex('T_\\mathrm{d} = 0') + ' the distance shrinks as ' + tex('e^{-t/\\tau}') + ', with ' + tex('\\tau = \\dfrac{C}{\\lambda + \\gamma}') + '.'],
        why: tex('C = \\dfrac{' + h + ' \\times 4.1\\times10^6}{3.156\\times10^7} = ' + sg(C, 4)) + ' W yr/m² per °C, so ' + tex('\\tau = \\dfrac{' + sg(C, 4) + '}{' + fx(sum, 2) + '} = ' + sg(t3, 4)) + ' years. What is left is ' + tex(fx(1 - p / 100, 2) + ' = e^{-t/\\tau}') + ', so ' + tex('t = ' + sg(t3, 4) + ' \\times \\ln\\dfrac{1}{' + fx(1 - p / 100, 2) + '} = ' + sg(t3, 4) + ' \\times ' + fx(ln, 4) + ' = ' + fx(t, 1)) + ' years. The forcing does not enter: a stronger one makes the pause higher, not later.',
        meta: { kind: kind, py: 'earth.solve(lambda t: earth.one_layer([1.0], ' + lam + ' + ' + gam + ', ' + h + ' * 4.1e6 / 3.156e7, dt=t)[0] * (' + lam + ' + ' + gam + ') - ' + p + ' / 100, 0.001, 400)' } });
    }
    if (kind === 'slow part') {
      if (r.int(0, 2)) {
        const Cd = r.step(90, 150, 5), t = r.step(50, 400, 25), ts = Cd * sum / (lam * gam), t4 = a11Four(ts), a = roundTo(F / lam, 3), b = roundTo(F / sum, 3), ex = roundTo(Math.exp(-t / t4), 4), T = F / lam - (F / lam - F / sum) * Math.exp(-t / ts);
        a11Same(fx(a - (a - b) * ex, 2), fx(T, 2));
        return num({ prompt: a11Two + 'Here ' + par(lam, gam) + ', and the deep ocean has a heat capacity of ' + tex('C_\\mathrm{d} = ' + Cd) + ' W yr/m² per °C. A forcing of ' + fx(F, 1) + ' W/m² is switched on and held. The upper layer holds so little heat that it is always in step: count it as neither gaining nor losing any. How warm is the surface after ' + t + ' years? Answer in °C to two decimal places.',
          answer: T, dp: 2, tol: 0.01, unit: '°C', hints: ['The surface starts from its first pause, ' + tex('F/(\\lambda + \\gamma)') + ', and climbs to ' + tex('F/\\lambda') + ' as the deep ocean warms.', 'The distance to the final warming shrinks as ' + tex('e^{-t/\\tau_\\mathrm{s}}') + ', with ' + tex('\\tau_\\mathrm{s} = \\dfrac{C_\\mathrm{d}(\\lambda + \\gamma)}{\\lambda\\gamma}') + '.'],
          why: tex('\\tau_\\mathrm{s} = \\dfrac{' + Cd + ' \\times ' + fx(sum, 2) + '}{' + fx(lam, 2) + ' \\times ' + fx(gam, 2) + '} = ' + sg(t4, 4)) + ' years. The surface climbs from ' + tex(fx(F, 1) + '/' + fx(sum, 2) + ' = ' + fx(b, 3)) + ' °C to ' + tex(fx(F, 1) + '/' + fx(lam, 2) + ' = ' + fx(a, 3)) + ' °C. After ' + t + ' years the share ' + tex('e^{-' + t + '/' + sg(t4, 4) + '} = ' + fx(ex, 4)) + ' of this climb is left, so ' + tex('T = ' + fx(a, 3) + ' - (' + fx(a, 3) + ' - ' + fx(b, 3) + ') \\times ' + fx(ex, 4) + ' = ' + fx(T, 2)) + ' °C. ' + (ex > 0.5 ? 'More than half of the slow climb still lies ahead.' : 'The deep ocean needs centuries, where the upper layer needs years.'),
          meta: { kind: kind, py: '(lambda d: (' + F + ' + ' + gam + ' * d) / (' + lam + ' + ' + gam + '))(earth.one_layer([' + F + ' * ' + gam + ' / (' + lam + ' + ' + gam + ')], ' + lam + ' * ' + gam + ' / (' + lam + ' + ' + gam + '), ' + Cd + ', dt=' + t + ')[0])' } });
      }
      const Td = r.step(0.6, 2.4, 0.1), T = gam * Td / sum;
      if (T < 0.15) again();
      return num({ prompt: a11Two + 'Here ' + par(lam, gam) + '. After a long time with a strong forcing the deep ocean has warmed by ' + fx(Td, 1) + ' °C. Then the forcing is brought back to zero within a year or two. In the next decade the surface cools quickly and pauses again, while the deep ocean still has nearly all of its warmth. How warm is the surface at this pause, compared with the time before the forcing? Answer in °C to two decimal places.',
        answer: T, dp: 2, tol: 0.01, unit: '°C', hints: ['With no forcing left, only the warm deep ocean keeps the surface above its old temperature.', 'At the pause the upper layer neither gains nor loses heat: ' + tex('0 = -\\lambda T + \\gamma\\,(T_\\mathrm{d} - T)') + '.'],
        why: tex('T = \\dfrac{\\gamma T_\\mathrm{d}}{\\lambda + \\gamma} = \\dfrac{' + fx(gam, 2) + ' \\times ' + fx(Td, 1) + '}{' + fx(lam, 2) + ' + ' + fx(gam, 2) + '} = ' + fx(T, 2)) + ' °C. This rest fades only as the deep ocean gives its heat back, over centuries. It is the part of a warming that no sudden cut in the forcing can take away.',
        meta: { kind: kind, py: '1 / (1 + ' + lam + ' / ' + gam + ') * ' + Td } });
    }
    if (kind === 'two models') {
      // two models that warm alike at first: nearly the same sum of lambda and gamma
      const l1 = r.step(0.75, 1.1, 0.05), g1 = r.step(0.75, 1, 0.05), l2 = r.step(l1 + 0.4, l1 + 0.7, 0.05), g2 = roundTo(l1 + g1 - l2 + r.step(-0.1, 0.1, 0.05), 2), M = r.shuffle([[l1, g1], [l2, g2]]).map(function (q, i) { const s = roundTo(q[0] + q[1], 2); return { n: 'Model ' + (i + 1), l: q[0], g: q[1], s: s, T: F / s, E: F / q[0], N: q[1] * F / s }; });
      if (g2 < 0.3) again();
      M.forEach(function (m) { a11Same(fx(F - m.l * roundTo(m.T, 2), 1), fx(m.N, 1)); });
      const lead = M[0].E > M[1].E ? 0 : 1;
      return tb({ prompt: a11Two + 'Two models get the same forcing of ' + fx(F, 1) + ' W/m², switched on and held. The table gives ' + a11Lam + ' and ' + a11Gam + ' in ' + a11U + '. For each fill in the warming of the surface at its first pause, while the deep ocean is still cold, the heat that flows into the deep ocean at that time in W/m², and the final warming. Give the warmings in °C to two decimal places and the heat flow to one decimal place.',
        header: ['Model', a11Lam, a11Gam, 'First pause (°C)', 'Heat flow (W/m²)', 'Final warming (°C)'],
        rows: M.map(function (m) { return [m.n, fx(m.l, 2), fx(m.g, 2), a11Cell(m.T, 2, 0.01), a11Cell(m.N, 1, 0.1), a11Cell(m.E, 2, 0.01)]; }),
        hints: ['At the first pause ' + tex('F = (\\lambda + \\gamma)\\,T') + ', and in the end ' + tex('F = \\lambda T') + '.', 'The heat flow into the deep ocean is what is left of the forcing, ' + tex('F - \\lambda T') + '.'],
        why: M.map(function (m) { return m.n + ': ' + tex(fx(F, 1) + '/' + fx(m.s, 2) + ' = ' + fx(m.T, 2)) + ' °C, ' + tex(fx(F, 1) + ' - ' + fx(m.l, 2) + ' \\times ' + fx(m.T, 2) + ' = ' + fx(m.N, 1)) + ' W/m² and ' + tex(fx(F, 1) + '/' + fx(m.l, 2) + ' = ' + fx(m.E, 2)) + ' °C. '; }).join('') + 'The two warm nearly alike in the first decades, but ' + M[lead].n + ' ends much warmer. Its larger heat flow into the ocean is the only early sign of that.',
        meta: { kind: kind, py: '[v for l, g in ((' + M.map(function (m) { return m.l + ', ' + m.g; }).join('), (') + ')) for v in (' + F + ' / (l + g), ' + F + ' / (1 + l / g), ' + F + ' / l)]' } });
    }
    // [F, lambda, gamma], drawn until one version has clearly the largest share. The shortcuts are the strongest forcing, the smallest lambda and the largest gamma:
    // one of them, or none, names the right version, a quarter of the draws each
    const share = function (q) { return q[2] / (q[1] + q[2]); }, rules = [function (q) { return q[0]; }, function (q) { return -q[1]; }, function (q) { return q[2]; }], want = r.int(0, 3);
    let Q = null;
    for (let n = 0; n < 500 && !Q; n++) {
      const c = [0, 1, 2, 3].map(function () { return [r.step(3.4, 7.8, 0.1), r.step(0.7, 2.05, 0.05), r.step(0.3, 1.15, 0.05)]; }).sort(function (a, b) { return share(b) - share(a); });
      const fits = rules.every(function (f, i) { const v = c.map(f), top = Math.max.apply(null, v); return v.indexOf(top) === v.lastIndexOf(top) && (v[0] === top) === (i === want); });
      if (fits && share(c[1]) < share(c[0]) - 0.05) Q = c;
    }
    if (!Q) again();
    const say = function (q) { return tex('F = ' + fx(q[0], 1)) + ' W/m², ' + tex('\\lambda = ' + fx(q[1], 2) + ',\\ \\gamma = ' + fx(q[2], 2)); };
    return mc(r, { prompt: a11Two + 'The choices give the forcing, which is switched on and held, and ' + a11Lam + ' and ' + a11Gam + ' in ' + a11U + ' for four versions of the model. After a few decades the surface pauses, while the deep ocean is still cold. In which version does the largest share of the final warming still lie ahead at that time?',
      right: say(Q[0]), wrong: Q.slice(1).map(say),
      hints: ['Write the warming at the pause and the final warming. What becomes of the forcing in their ratio?', 'The pause is at ' + tex('F/(\\lambda + \\gamma)') + ' and the end at ' + tex('F/\\lambda') + ', so the share still to come is ' + tex('\\dfrac{\\gamma}{\\lambda + \\gamma}') + '.'],
      why: 'The forcing cancels, and the share still to come is ' + tex('\\dfrac{\\gamma}{\\lambda + \\gamma} = \\dfrac{' + fx(Q[0][2], 2) + '}{' + fx(Q[0][1] + Q[0][2], 2) + '} = ' + fx(share(Q[0]), 2)) + '. In the other versions it is ' + Q.slice(1).map(function (q) { return fx(share(q), 2); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. What counts is ' + a11Gam + ' beside ' + a11Lam + ', not either of them alone, and not the forcing.',
      meta: { kind: kind } });
  };
