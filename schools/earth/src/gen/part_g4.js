  // ---------------------------------------------------------------------------------------------------------------------
  // G4, advanced geochemistry: diffusion and closure, neodymium in mantle and crust, box models of the crust
  // Diffusion constants, concentrations and masses are rounded textbook values; each prompt prints the ones it uses.
  // ---------------------------------------------------------------------------------------------------------------------
  const g4R = tex('R = 8.314\\ \\mathrm{J\\,mol^{-1}K^{-1}}'), g4Use = 'Use ' + g4R + ', 273.15 K for 0 °C and ', g4Year = tex('3.156\\times10^{7}') + ' s for a year. ', g4Day = '86,400 s for a day. ';
  const g4Sci = function (x, n) { const p = x.toExponential(n - 1).split('e'); return p[0] + '\\times10^{' + Number(p[1]) + '}'; };          // always with a power of ten
  const g4Say2 = function (x) { return x >= 10 ? g4N(Number(x.toPrecision(2))) : sg(x, 2); };                                                   // two figures in text
  const g4N = function (x) { return x.toLocaleString('en-US'); };
  const g4M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const g4Four = function (x) { return Number(x.toPrecision(4)); };
  const g4Two = function (x) { return Number(x.toPrecision(2)); };
  const g4Par = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };                       // a negative number inside a formula
  const g4Neg = function (s) { return String(s).replace('-', '−'); };                                         // the same in running text
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const g4Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const g4Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.1) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  // zoned crystals: [scene with # for the temperature, what moves, D0 in m²/s, E in kJ/mol, temperatures in °C, times, their unit, seconds in it, times of the cooler of two stages]
  const g4Zones = [
    ['A crystal of olivine sat in basalt magma at # °C before the lava erupted.', 'iron and magnesium in olivine', 6.2e-10, 201, [1100, 1250, 10], [30, 700, 10], 'days', 86400, [200, 900, 20]],
    ['A crystal of quartz sat in rhyolite magma at # °C before the eruption.', 'titanium in quartz', 7.0e-8, 273, [730, 860, 10], [300, 9000, 100], 'years', 3.156e7, [5000, 60000, 1000]],
    ['A garnet in a schist was held at # °C, deep in a growing mountain belt.', 'magnesium in garnet', 1.1e-7, 285, [620, 760, 10], [1, 20, 0.5], 'million years', 3.156e13, [4, 40, 2]]
  ];
  // clocks and what leaks from them: [gas or element and mineral, short name, D0 in m²/s, E in kJ/mol, shape factor A, radius in micrometers, first guess in K]
  const g4Clocks = [
    ['argon in biotite', 'biotite', 7.7e-6, 197, 27, [80, 400, 10], 600],
    ['argon in hornblende', 'hornblende', 2.4e-6, 268, 55, [40, 200, 10], 800],
    ['argon in muscovite', 'muscovite', 2.3e-4, 264, 55, [60, 400, 10], 700],
    ['helium in apatite', 'apatite', 5.0e-3, 138, 55, [35, 100, 5], 350],
    ['lead in titanite', 'titanite', 1.1e-4, 331, 55, [100, 500, 20], 900]
  ];
  const g4D = function (D0, Ek, C) { return D0 * Math.exp(-Ek * 1000 / (8.314 * (C + 273.15))); };
  // Dodson's closure temperature in K, for a cooling rate in K per million years and a radius in micrometers
  const g4Tc = function (c, um, rate, guess, steps) {
    let T = guess;
    for (let i = 0; i < (steps || 60); i++) T = c[3] * 1000 / (8.314 * Math.log(c[4] * c[2] * (8.314 * T * T / (c[3] * 1000 * rate / 3.156e13)) / Math.pow(um * 1e-6, 2)));
    return T;
  };
  const g4Dod = tex('T_\\mathrm{c} = \\dfrac{E}{R\\,\\ln(A\\tau D_0/a^2)}') + ' with ' + tex('\\tau = \\dfrac{RT_\\mathrm{c}^2}{E\\,s}'), g4Say = 'where ' + tex('a') + ' is the radius of the crystal, ' + tex('s') + ' the rate of cooling in K per second and ' + tex('A') + ' a number for the shape';
  const g4Arr = tex('D = D_0\\,e^{-E/(RT)}');

  G['G4-03'] = function (r) {
    const kind = r.pick(['blurred edge', 'closure temperature', 'cooling rate', 'two stages', 'closes hottest']);
    if (kind === 'blurred edge') {
      const q = r.pick(g4Zones), C = r.step.apply(null, q[4]), ex = q[3] * 1000 / (8.314 * (C + 273.15)), D = g4D(q[2], q[3], C), D4 = g4Four(q[2] * Math.exp(-g4Four(ex))), t0 = r.step.apply(null, q[5]), x0 = Math.sqrt(D * t0 * q[7]) * 1e6;
      const start = q[0].replace('#', g4N(C)) + ' ', data = 'For ' + q[1] + ' take ' + tex('D_0 = ' + g4Sci(q[2], 2)) + ' m²/s and ' + tex('E = ' + q[3]) + ' kJ/mol in ' + g4Arr + '. ' + g4Use + (q[6] === 'days' ? g4Day : g4Year);
      const first = 'At ' + fx(C + 273.15, 2) + ' K ' + tex('E/(RT) = ' + sg(ex, 4)) + ' and ' + tex('D = ' + g4Sci(q[2], 2) + ' \\times e^{-' + sg(ex, 4) + '} = ' + tsg(D, 3)) + ' m²/s. ';
      if (x0 < 5 || x0 > 400 || Math.abs(D4 / D - 1) > 0.006) again();
      if (r.int(0, 1)) {
        g4Same(sg(Math.sqrt(Number(D.toPrecision(3)) * t0 * q[7]) * 1e6, 2), sg(x0, 2));
        return num({ prompt: start + 'It grew with a sharp edge between two zones, and then it stayed at this temperature for ' + g4N(t0) + ' ' + q[6] + '. ' + data + 'Over what length ' + tex('\\sqrt{Dt}') + ' has diffusion blurred the edge? Answer in micrometers (µm) to two significant figures.',
          answer: x0, sf: 2, unit: 'µm', hints: ['Find ' + tex('D') + ' first, with the temperature in kelvins and ' + tex('E') + ' in joules.', 'Keep four figures of the exponent ' + tex('E/(RT)') + '. Then put the time in seconds into ' + tex('\\sqrt{Dt}') + '.'],
          why: first + 'With ' + tex('t = ' + tsg(t0 * q[7], 3)) + ' s, ' + tex('\\sqrt{Dt} = ' + tsg(x0 * 1e-6, 2)) + ' m, or ' + Number(x0.toPrecision(2)) + ' µm. An exponential law is steep: 50 °C more would have made it ' + Number(Math.sqrt(g4D(q[2], q[3], C + 50) / D).toPrecision(2)) + ' times as long.',
          meta: { kind: kind, py: '1e6 * math.exp(0.5 * (math.log(' + q[2] + ') - ' + q[3] + 'e3 / (8.314 * (' + C + ' + 273.15)) + math.log(' + t0 + ' * ' + q[7] + ')))' } });
      }
      const x = Math.round(x0), t = x * x * 1e-12 / D / q[7];
      g4Same(sg(x * x * 1e-12 / Number(D.toPrecision(3)) / q[7], 2), sg(t, 2));
      return num({ prompt: start + 'It grew with a sharp edge between two zones. Under the microprobe the edge is now blurred over a length of ' + x + ' µm. Take this for the diffusion length ' + tex('\\sqrt{Dt}') + '. ' + data + 'How long was the crystal at this temperature? Answer in ' + q[6].replace('million years', 'millions of years') + ' to two significant figures.',
        answer: t, sf: 2, unit: q[6], hints: ['Find ' + tex('D') + ' first, with the temperature in kelvins and ' + tex('E') + ' in joules.', 'From ' + tex('x = \\sqrt{Dt}') + ' follows ' + tex('t = x^2/D') + ', with ' + tex('x') + ' in meters.'],
        why: first + 'So ' + tex('t = \\dfrac{(' + tsg(x * 1e-6, String(x).length) + ')^2}{' + tsg(D, 3) + '} = ' + tsg(t * q[7], 2)) + ' s, or ' + g4N(g4Two(t)) + ' ' + q[6] + '. The time goes with the square of the length. ' + (q[6] === 'days' ? 'Crystals like this one tell how long before an eruption new magma arrived.' : q[6] === 'years' ? 'If the magma was hotter for part of the time, the true time is shorter.' : 'It is the time near the highest temperature, because diffusion soon dies away as the rock cools.'),
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + q[2] + ' * math.exp(-' + q[3] + 'e3 / 8.314 / (' + C + ' + 273.15)) * t * ' + q[7] + ' * 1e12 - ' + x + ' ** 2, 0, 1e6)' } });
    }
    const c = r.pick(g4Clocks), um = r.step.apply(null, c[5]), data = 'For ' + c[0] + ' take ' + tex('D_0 = ' + g4Sci(c[2], 2)) + ' m²/s, ' + tex('E = ' + c[3]) + ' kJ/mol and ' + tex('A = ' + c[4]) + '. ';
    if (kind === 'closure temperature') {
      const s = r.pick([1, 2, 3, 5, 8, 10, 15, 20, 30, 50, 80]), T = g4Tc(c, um, s, c[6]), T1 = g4Tc(c, um, s, c[6], 1), T2 = g4Tc(c, um, s, c[6], 2), ans = T - 273.15, ss = s / 3.156e13, tau = 8.314 * T * T / (c[3] * 1000 * ss), ln = Math.log(c[4] * tau * c[2] / Math.pow(um * 1e-6, 2)), slow = g4Tc(c, um, s / 10, c[6]);
      if (Math.abs(T2 - T) > 0.4 || Math.abs(T1 - c[6]) < 3 || fx(c[3] * 1000 / (8.314 * roundTo(ln, 2)) - 273.15, 0) !== fx(ans, 0)) again();
      return num({ prompt: 'A rock in an invented mountain range cooled steadily by ' + s + ' °C per million years. One of its clocks counts ' + c[0] + ', which leaks out by diffusion as long as the crystal is hot. In Dodson\'s model the clock starts at the closure temperature ' + g4Dod + ', ' + g4Say + '. ' + data + 'The crystals have a radius of ' + um + ' µm. ' + g4Use + tex('3.156\\times10^{13}') + ' s for a million years. Because ' + tex('T_\\mathrm{c}') + ' stands on both sides, put a guess of ' + c[6] + ' K into ' + tex('\\tau') + ', work out ' + tex('T_\\mathrm{c}') + ', put that in, and go on until it changes by less than 1 K. What is the closure temperature? Answer in °C to the nearest whole number.',
        answer: ans, dp: 0, tol: 1, unit: '°C', hints: ['Turn the rate of cooling into K per second and the radius into meters first. ' + tex('E') + ' goes in as joules.', 'The guess hardly matters, because it enters only through a logarithm. Two or three rounds are enough.'],
        why: tex('s = ' + s + '/(3.156\\times10^{13}) = ' + tsg(ss, 4)) + ' K/s. The guess of ' + c[6] + ' K gives ' + fx(T1, 1) + ' K, and that gives ' + fx(T2, 1) + ' K, which hardly changes any more. There ' + tex('\\tau = ' + tsg(tau, 3)) + ' s and ' + tex('\\ln(A\\tau D_0/a^2) = ' + fx(ln, 2)) + ', so ' + tex('T_\\mathrm{c} = \\dfrac{' + g4M(c[3] * 1000) + '}{8.314 \\times ' + fx(ln, 2) + '} = ' + fx(T, 0)) + ' K, or ' + fx(ans, 0) + ' °C. Had the rock cooled ten times more slowly, the clock would have started at ' + fx(slow - 273.15, 0) + ' °C.',
        meta: { kind: kind, py: 'earth.solve(lambda T: ' + c[3] + 'e3 / (8.314 * T) - math.log(' + c[4] + ' * ' + c[2] + ' * 8.314 * T * T * 3.156e13 / (' + c[3] + 'e3 * ' + s + ' * (' + um + 'e-6) ** 2)), 200, 2000) - 273.15' } });
    }
    if (kind === 'cooling rate') {
      const deep = r.int(0, 1) === 1, q = deep ? ['iron and magnesium in olivine', 'olivine', 6.2e-10, 201, 55] : ['magnesium in garnet', 'garnet', 1.1e-7, 285, 55], a = deep ? r.step(150, 900, 50) : r.step(100, 500, 20), C = deep ? r.step(640, 860, 10) : r.step(590, 730, 5), T = C + 273.15;
      const ex = q[3] * 1000 / (8.314 * T), tau = Math.pow(a * 1e-6, 2) / (q[4] * q[2]) * Math.exp(ex), s = 8.314 * T * T / (q[3] * 1000 * tau), big = deep ? 'thousand' : 'million', sec = deep ? 3.156e10 : 3.156e13, out = s * sec;
      if (out < (deep ? 1.2 : 0.8) || out > (deep ? 900 : 150)) again();
      const t4 = Number((Math.pow(a * 1e-6, 2) / (q[4] * q[2]) * Math.exp(roundTo(ex, 2))).toPrecision(3));
      g4Same(sg(8.314 * T * T / (q[3] * 1000 * t4) * sec, 2), sg(out, 2));
      return num({ prompt: (deep ? 'Deep in an invented body of gabbro, crystals of olivine lie beside spinel. As the rock cooled, the two traded iron and magnesium until diffusion in the olivine became too slow.' : 'In an invented gneiss, crystals of garnet lie in biotite. As the rock cooled, the two traded magnesium and iron until diffusion in the garnet became too slow.') + ' The trade stopped at ' + C + ' °C, as their compositions show. In Dodson\'s model this closure temperature is ' + g4Dod + ', ' + g4Say + '. For ' + q[0] + ' take ' + tex('D_0 = ' + g4Sci(q[2], 2)) + ' m²/s, ' + tex('E = ' + q[3]) + ' kJ/mol and ' + tex('A = ' + q[4]) + '. The crystals have a radius of ' + a + ' µm. ' + g4Use + tex(deep ? '3.156\\times10^{10}' : '3.156\\times10^{13}') + ' s for a ' + big + ' years. How fast did the rock cool? Answer in °C per ' + big + ' years to two significant figures.',
        answer: out, sf: 2, unit: '°C per ' + big + ' years', hints: ['The closure temperature is known, so nothing has to be repeated here. Solve the first formula for ' + tex('\\tau') + '.', tex('\\tau = \\dfrac{a^2}{AD_0}\\,e^{E/(RT_\\mathrm{c})}') + ', and then ' + tex('s = \\dfrac{RT_\\mathrm{c}^2}{E\\,\\tau}') + ' in K per second.'],
        why: 'At ' + fx(T, 2) + ' K ' + tex('E/(RT_\\mathrm{c}) = ' + fx(ex, 2)) + ', so ' + tex('\\tau = \\dfrac{(' + tsg(a * 1e-6, 2) + ')^2}{' + q[4] + ' \\times ' + g4Sci(q[2], 2) + '}\\,e^{' + fx(ex, 2) + '} = ' + tsg(tau, 3)) + ' s and ' + tex('s = \\dfrac{8.314 \\times ' + fx(T, 2) + '^2}{' + g4M(q[3] * 1000) + ' \\times ' + tsg(tau, 3) + '} = ' + tsg(s, 2)) + ' K/s, or ' + g4Say2(out) + ' °C per ' + big + ' years. The exponential makes the result touchy: 10 °C more in the closure temperature would mean cooling about ' + fx(Math.exp(ex * (1 - T / (T + 10))) * Math.pow((T + 10) / T, 2), 1) + ' times as fast.',
        meta: { kind: kind, py: '(lambda s: math.exp(s) * ' + sec + ')(math.log(8.314 * (' + C + ' + 273.15) ** 2 * ' + q[4] + ' * ' + q[2] + ' / (' + q[3] + 'e3 * (' + a + 'e-6) ** 2)) - ' + q[3] + 'e3 / (8.314 * (' + C + ' + 273.15)))' } });
    }
    if (kind === 'two stages') {
      const q = r.pick(g4Zones), hot = r.step(q[4][0] + 60, q[4][1], 10), cool = hot - r.step(50, Math.min(100, hot - q[4][0]), 10), tc = r.step.apply(null, q[8]), th = tc / r.pick([4, 5, 8, 10, 20]), S = r.shuffle([[cool, tc], [hot, th]]).map(function (s) { const D = g4D(q[2], q[3], s[0]); return { C: s[0], t: s[1], D: D, x: Math.sqrt(D * s[1] * q[7]) * 1e6 }; }), both = Math.hypot(S[0].x, S[1].x), h = S[0].C === hot ? 0 : 1;
      if (roundTo(th, 1) !== roundTo(th, 6) || S.some(function (s) { return s.x < 8 || s.x > 400 || fx(roundTo(Math.log10(q[2]), 3) - q[3] * 1000 / (2.3026 * 8.314 * (s.C + 273.15)), 2) !== fx(Math.log10(s.D), 2); }) || S[h].x / S[1 - h].x > 0.8 && S[h].x / S[1 - h].x < 1.25) again();
      return tb({ prompt: 'A sharp edge between two zones in a crystal was blurred in two stages, first at one temperature and then at another. For ' + q[1] + ' take ' + tex('D_0 = ' + g4Sci(q[2], 2)) + ' m²/s and ' + tex('E = ' + q[3]) + ' kJ/mol in ' + g4Arr + '. ' + g4Use + (q[6] === 'days' ? g4Day : g4Year) + 'For each stage fill in ' + tex('\\log_{10}D') + ', with ' + tex('D') + ' in m²/s, to two decimal places, and the length ' + tex('\\sqrt{Dt}') + ' in micrometers, to the nearest whole number. In the last row give the length for both stages together, for which the values of ' + tex('Dt') + ' add up. Carry unrounded values.',
        header: ['Stage', 'Temperature (°C)', 'Time (' + q[6] + ')', tex('\\log_{10}D'), 'Length (µm)'],
        rows: S.map(function (s, i) { return [i ? 'Second' : 'First', g4N(s.C), g4N(s.t), g4Cell(Math.log10(s.D), 2, 0.01), g4Cell(s.x, 0, s.x >= 100 ? 1 : 0)]; }).concat([['Both', '', '', '', g4Cell(both, 0, both >= 100 ? 1 : 0)]]),
        hints: ['Turn both temperatures into kelvins and ' + tex('E') + ' into joules. ' + tex('\\log_{10}D = \\log_{10}D_0 - \\dfrac{E}{2.3026\\,RT}') + '.', 'The two lengths do not add up. Their squares do.'],
        why: S.map(function (s, i) { return (i ? 'Second stage: ' : 'First stage: ') + tex('\\log_{10}D = ' + fx(Math.log10(q[2]), 3) + ' - \\dfrac{' + g4M(q[3] * 1000) + '}{2.3026 \\times 8.314 \\times ' + fx(s.C + 273.15, 2) + '} = ' + fx(Math.log10(s.D), 2)) + ', and ' + tex('\\sqrt{Dt} = ' + fx(s.x, 0)) + ' µm. '; }).join('') + 'Together ' + tex('\\sqrt{' + fx(S[0].x, 0) + '^2 + ' + fx(S[1].x, 0) + '^2} = ' + fx(both, 0)) + ' µm. ' + (S[h].x > S[1 - h].x ? 'The hot stage did most of the work, although the cool one lasted ' + Math.round(tc / th) + ' times as long.' : 'The cool stage did most of the work, because it lasted ' + Math.round(tc / th) + ' times as long.'),
        meta: { kind: kind, py: '(lambda v: [v[0][0], v[0][1], v[1][0], v[1][1], (v[0][1] ** 2 + v[1][1] ** 2) ** 0.5])([(math.log10(' + q[2] + ') - ' + q[3] + 'e3 / (8.314 * (C + 273.15) * math.log(10)), 1e6 * (' + q[2] + ' * math.exp(-' + q[3] + 'e3 / (8.314 * (C + 273.15))) * t * ' + q[7] + ') ** 0.5) for C, t in (' + S.map(function (s) { return '(' + s.C + ', ' + s.t + ')'; }).join(', ') + ')])' } });
    }
    // four rocks with the same mineral: closure goes with a² s. The right one; then the largest crystals in slow cooling, the smallest in the fastest cooling, middling ones in slow cooling
    const mica = r.pick([g4Clocks[0], g4Clocks[2]]), S = [[r.step(280, 420, 20), r.step(20, 40, 5)], [r.step(560, 760, 20), r.step(1, 2, 0.5)], [r.step(40, 80, 10), r.step(70, 120, 10)], [r.step(120, 220, 20), r.step(3, 8, 1)]].map(function (s) { return { a: s[0], s: s[1], g: s[0] * s[0] * s[1], T: g4Tc(mica, s[0], s[1], 650) - 273.15 }; });
    if (S[0].g < 3 * Math.max(S[1].g, S[2].g, S[3].g)) again();
    const text = function (s) { return 'Crystals with a radius of ' + s.a + ' µm in a rock that cooled by ' + s.s + ' °C per million years'; };
    return mc(r, { prompt: 'Four invented rocks were dated with ' + mica[0] + '. In Dodson\'s model this clock starts at the closure temperature ' + g4Dod + ', ' + g4Say + '. ' + tex('D_0') + ', ' + tex('E') + ' and ' + tex('A') + ' are the same in all four rocks. In which rock did the clock start at the highest temperature?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['The closure temperature is highest where the logarithm is smallest. How do ' + tex('a') + ' and ' + tex('s') + ' enter it?', 'The logarithm holds ' + tex('\\tau/a^2') + ', and ' + tex('\\tau') + ' goes with ' + tex('1/s') + '. Compare ' + tex('a^2s') + '.'],
      why: 'What counts is ' + tex('a^2s') + ', because the logarithm holds ' + tex('1/(a^2s)') + '. In units of ' + tex('10^4') + ' µm² °C per million years it is ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + g4N(g4Two(s.g / 1e4)); }).join(', ') + ' for the crystals of ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + s.a; }).join(', ') + ' µm. With the usual constants for ' + mica[0] + ' the closure temperatures are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s.T, 0); }).join(', ') + ' °C. The radius counts more than the rate of cooling, because it enters squared.',
      meta: { kind: kind } });
  };

  const g4Nd = '{}^{143}\\mathrm{Nd}/{}^{144}\\mathrm{Nd}', g4Sm = '{}^{147}\\mathrm{Sm}/{}^{144}\\mathrm{Nd}', g4Sr = '{}^{87}\\mathrm{Sr}/{}^{86}\\mathrm{Sr}', g4Eps = tex('\\varepsilon_\\mathrm{Nd}'), g4Lam = tex('\\lambda = 6.524\\times10^{-12}') + ' per year';
  const g4Chur = 'The chondritic Earth (CHUR) has ' + tex(g4Nd + ' = 0.512638') + ' today', g4Def = g4Eps + ' is the difference of a sample from CHUR in parts per ten thousand';
  const g4Grow = function (Ma) { return Math.exp(6.524e-6 * Ma) - 1; };                                  // e^(lambda t) - 1 for samarium-147
  // mantle melts and old crust: Nd and Sr in ppm, epsilon, strontium ratio
  const g4Melt = function (r) { return { n: r.int(7, 13), s: r.step(140, 380, 10), e: r.step(5, 9.5, 0.5), R: r.step(0.7027, 0.7034, 0.0001) }; };
  const g4Crust = function (r) { return { n: r.int(24, 36), s: r.step(150, 340, 10), e: r.step(-26, -11, 0.5), R: r.step(0.714, 0.736, 0.001) }; };
  const g4Mix = function (f, a, b, x, y) { return (f * b * y + (1 - f) * a * x) / (f * b + (1 - f) * a); };          // share f of the second, contents a and b, values x and y

  G['G4-09'] = function (r) {
    const kind = r.pick(['epsilon today', 'epsilon at its birth', 'mixed magma', 'mixing line', 'how much crust']);
    if (kind === 'epsilon today') {
      if (r.int(0, 1)) {
        const q = r.pick([['A basalt from an invented mid-ocean ridge', 0.51298, 0.51322], ['A lava from an invented volcanic island', 0.51248, 0.51304], ['A granite from an invented old continent', 0.5108, 0.5121], ['Mud from the mouth of an invented river', 0.5116, 0.51225]]), x = r.step(q[1], q[2], 0.000002), e = (x / 0.512638 - 1) * 1e4;
        if (Math.abs(e) < 1.5) again();
        g4Same(fx((roundTo(x / 0.512638, 6) - 1) * 1e4, 1), fx(e, 1));
        return num({ prompt: q[0] + ' has ' + tex(g4Nd + ' = ' + fx(x, 6)) + '. ' + g4Chur + ', and ' + g4Def + '. What is ' + g4Eps + ' of the sample today? Answer to one decimal place.',
          answer: e, dp: 1, tol: 0.1, unit: '', hints: ['The two ratios differ only in the fourth decimal place or later, so carry all six decimals.', tex('\\varepsilon_\\mathrm{Nd} = \\left(\\dfrac{(' + g4Nd + ')_\\text{sample}}{(' + g4Nd + ')_\\text{CHUR}} - 1\\right) \\times 10^4') + '.'],
          why: tex('\\left(\\dfrac{' + fx(x, 6) + '}{0.512638} - 1\\right) \\times 10^4 = (' + fx(x / 0.512638, 6) + ' - 1) \\times 10^4 = ' + fx(e, 1)) + '. ' + (e > 3 ? 'A positive value belongs to a mantle that lost melt long ago. The melt took more neodymium than samarium with it, so the rest has made more neodymium-143.' : e > 0 ? 'So small a positive value points to a source only a little poorer in light elements than CHUR.' : e > -5 ? 'A slightly negative value may come from a source a little richer in light elements than CHUR, or from a mixture.' : 'A strongly negative value belongs to old crust, which has had little samarium for its neodymium for a long time.'),
          meta: { kind: kind, py: '1e4 * (' + fx(x, 6) + ' - 0.512638) / 0.512638' } });
      }
      const e = r.step(-28, -6, 0.5), p = r.step(0.1, 0.13, 0.001), x = roundTo(0.512638 * (1 + e / 1e4), 6), k = (x - 0.512638) / (p - 0.1967), T = Math.log(1 + k) / 6.524e-12 / 1e9;
      if (T < 0.6 || T > 3.4) again();
      g4Same(sg(Math.log(1 + g4Four(k)) / 6.524e-12 / 1e9, 3), sg(T, 3));
      return num({ prompt: 'A piece of old crust in an invented region has ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(e, 1)) + ' today and ' + tex(g4Sm + ' = ' + fx(p, 3)) + '. ' + g4Chur + ' and ' + tex(g4Sm + ' = 0.1967') + ', and ' + g4Def + '. The decay constant of samarium-147 is ' + g4Lam + '. How long ago did the crust have the same ' + tex(g4Nd) + ' as CHUR? Answer in billions of years to three significant figures.',
        answer: T, sf: 3, unit: 'billion years', hints: ['Turn ' + g4Eps + ' back into a ratio first, with six decimals. Then follow both back in time until they meet.', tex('t = \\dfrac{1}{\\lambda}\\ln\\left(1 + \\dfrac{\\Delta(' + g4Nd + ')}{\\Delta(' + g4Sm + ')}\\right)') + ', where the differences are those between the sample and CHUR today.'],
        why: 'The sample has ' + tex(g4Nd + ' = 0.512638 \\times (1 - ' + fx(-e / 1e4, 5) + ') = ' + fx(x, 6)) + '. Then ' + tex('\\dfrac{' + fx(x, 6) + ' - 0.512638}{' + fx(p, 3) + ' - 0.1967} = ' + sg(k, 4)) + ' and ' + tex('t = \\dfrac{\\ln(1 + ' + sg(k, 4) + ')}{6.524\\times10^{-12}} = ' + tsg(T * 1e9, 3)) + ' years, or ' + sg(T, 3) + ' billion years. This model age is the time since the crust left the mantle, if that mantle was like CHUR. From a depleted mantle it left earlier.',
        meta: { kind: kind, py: 'earth.decay_age(' + fx(0.512638 - x, 6) + ' / (0.1967 - ' + p + '), 6.524e-12) / 1e9' } });
    }
    if (kind === 'epsilon at its birth') {
      const crust = r.int(0, 2) > 0, T = r.step(800, 3200, 50), g = g4Grow(T), g6 = roundTo(g, 6), p = crust ? r.step(0.098, 0.135, 0.001) : r.step(0.19, 0.225, 0.001), top = Math.round(10 * (10 - T / 450)) / 10, low = -Math.round(10 * Math.min(10, Math.max(1.5, 4.5 * (3.9 - T / 1000)))) / 10, e0 = r.step(low, top, 0.1), then = 0.512638 - 0.1967 * g, x = roundTo(then * (1 + (crust ? e0 : r.step(1, top, 0.1)) / 1e4) + p * g, 6), i = x - p * g, eT = (i / then - 1) * 1e4, now = (x / 0.512638 - 1) * 1e4;
      const i6 = roundTo(x - roundTo(p * g6, 6), 6), c6 = roundTo(0.512638 - roundTo(0.1967 * g6, 6), 6);
      if (Math.abs(eT) < 0.7) again();
      g4Same(fx((i6 / c6 - 1) * 1e4, 1), fx(eT, 1));
      return num({ prompt: (crust ? r.pick(['An invented granite', 'An invented gneiss, once a granite,']) : 'An invented basalt that erupted on an old seafloor') + ' is ' + g4N(T) + ' million years old. Today it has ' + tex(g4Nd + ' = ' + fx(x, 6)) + ' and ' + tex(g4Sm + ' = ' + fx(p, 3)) + '. ' + g4Chur + ' and ' + tex(g4Sm + ' = 0.1967') + ', and ' + g4Def + '. The decay constant of samarium-147 is ' + g4Lam + '. What was ' + g4Eps + ' of the rock when it formed? Answer to one decimal place.',
        answer: eT, dp: 1, tol: 0.1, unit: '', hints: ['Both the rock and CHUR had less neodymium-143 then. Take away from each what samarium has made since.', tex('\\left(' + g4Nd + '\\right)_t = \\left(' + g4Nd + '\\right)_\\text{today} - ' + g4Sm + '\\,(e^{\\lambda t} - 1)') + ' for the rock and for CHUR. Carry six decimals.'],
        why: tex('e^{\\lambda t} - 1 = ' + fx(g, 6)) + '. The rock began with ' + tex(fx(x, 6) + ' - ' + fx(p, 3) + ' \\times ' + fx(g, 6) + ' = ' + fx(i6, 6)) + ', when CHUR had ' + tex('0.512638 - 0.1967 \\times ' + fx(g, 6) + ' = ' + fx(c6, 6)) + '. So ' + tex('\\varepsilon_\\mathrm{Nd} = \\left(\\dfrac{' + fx(i6, 6) + '}{' + fx(c6, 6) + '} - 1\\right) \\times 10^4 = ' + fx(eT, 1)) + '. Today it is ' + g4Neg(fx(now, 1)) + '. ' + (eT > 1.5 ? 'The rock came from a mantle that had already lost melt.' : eT < -2.5 ? 'The rock was made at least in part from crust that was already old.' : 'The value is close to zero, so its source had been much like CHUR, or it was a mixture.'),
        meta: { kind: kind, py: '(lambda g: 1e4 * ((' + fx(x, 6) + ' - ' + p + ' * g) - (0.512638 - 0.1967 * g)) / (0.512638 - 0.1967 * g))(1 / earth.fraction_left(' + T + 'e6, earth.half_life(6.524e-12)) - 1)' } });
    }
    const A = g4Melt(r), B = g4Crust(r), story = 'The melt has ' + A.n + ' ppm of neodymium and ' + tex('\\varepsilon_\\mathrm{Nd} = +' + fx(A.e, 1)), old = 'The crust has ' + B.n + ' ppm and ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(B.e, 1));
    if (kind === 'mixed magma') {
      const f = r.step(0.05, 0.36, 0.01), e = g4Mix(f, A.n, B.n, A.e, B.e), up = f * B.n * B.e + (1 - f) * A.n * A.e, dn = f * B.n + (1 - f) * A.n, plain = f * B.e + (1 - f) * A.e;
      if (Math.abs(e) < 1 || Math.abs(plain - e) < 1) again();
      g4Same(fx(g4Four(up) / g4Four(dn), 1), fx(e, 1));
      return num({ prompt: r.pick(['Under an invented volcano hot melt from the mantle dissolves some of the old crust around it. ', 'In an invented magma chamber a melt from the mantle mixes with old crust that has melted. ']) + story + '. ' + old + '. In the magma that results, ' + fx(100 * f, 0) + '% of the mass is crust. What is its ' + g4Eps + '? Answer to one decimal place.',
        answer: e, dp: 1, tol: 0.1, unit: '', hints: ['The neodymium of the mixture comes from both, but not in the proportion of their masses. Which of the two brings more for each gram?', 'Weight each ' + g4Eps + ' with its share of the mass times its content of neodymium, and divide by the sum of the weights.'],
        why: tex('\\varepsilon_\\mathrm{Nd} = \\dfrac{' + fx(f, 2) + ' \\times ' + B.n + ' \\times (' + fx(B.e, 1) + ') + ' + fx(1 - f, 2) + ' \\times ' + A.n + ' \\times ' + fx(A.e, 1) + '}{' + fx(f, 2) + ' \\times ' + B.n + ' + ' + fx(1 - f, 2) + ' \\times ' + A.n + '} = \\dfrac{' + sg(Math.abs(up), 4).replace(/^/, up < 0 ? '-' : '') + '}{' + sg(dn, 4) + '} = ' + fx(e, 1)) + '. Weighted by mass alone the result would be ' + g4Neg(fx(plain, 1)) + '. Crust holds more neodymium than the melt, so a little of it changes the magma strongly.',
        meta: { kind: kind, py: A.e + ' + (' + B.e + ' - ' + A.e + ') / (1 + ' + A.n + ' * (1 - ' + f + ') / (' + B.n + ' * ' + f + '))' } });
    }
    if (kind === 'mixing line') {
      const f = [r.pick([0.05, 0.1, 0.15]), r.pick([0.2, 0.25, 0.3, 0.4])], v = f.map(function (x) { return { f: x, e: g4Mix(x, A.n, B.n, A.e, B.e), R: g4Mix(x, A.s, B.s, A.R, B.R), wN: x * B.n / (x * B.n + (1 - x) * A.n), wS: x * B.s / (x * B.s + (1 - x) * A.s) }; }), same = Math.abs(v[1].wN - v[1].wS);
      if (same < 0.08) again();
      return tb({ prompt: 'A melt from the mantle takes up old crust. The melt has ' + A.n + ' ppm of neodymium with ' + tex('\\varepsilon_\\mathrm{Nd} = +' + fx(A.e, 1)) + ' and ' + A.s + ' ppm of strontium with ' + tex(g4Sr + ' = ' + fx(A.R, 4)) + '. The crust has ' + B.n + ' ppm of neodymium with ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(B.e, 1)) + ' and ' + B.s + ' ppm of strontium with ' + tex(g4Sr + ' = ' + fx(B.R, 4)) + '. The numbers are made up in the range of real rocks. Weight each value by the amount of its element. For two mixtures fill in ' + g4Eps + ' to one decimal place and ' + tex(g4Sr) + ' to four.',
        header: ['Crust in the magma (% of the mass)', g4Eps, tex(g4Sr)],
        rows: v.map(function (q) { return [fx(100 * q.f, 0), g4Cell(q.e, 1, 0.1), g4Cell(q.R, 4, 0.0001)]; }),
        hints: ['Work out for each mixture which share of the neodymium comes from the crust, and which share of the strontium. The two are not the same.', 'With a share ' + tex('f') + ' of the mass, crust brings the share ' + tex('\\dfrac{fC_\\text{crust}}{fC_\\text{crust} + (1 - f)C_\\text{melt}}') + ' of an element with the contents ' + tex('C') + '.'],
        why: v.map(function (q) { return 'With ' + fx(100 * q.f, 0) + '% crust, the crust brings ' + fx(100 * q.wN, 1) + '% of the neodymium, so ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(A.e, 1) + ' + ' + fx(q.wN, 3) + ' \\times (' + fx(B.e, 1) + ' - ' + fx(A.e, 1) + ') = ' + fx(q.e, 1)) + ', and ' + fx(100 * q.wS, 1) + '% of the strontium, so ' + tex(g4Sr + ' = ' + fx(A.R, 4) + ' + ' + fx(q.wS, 3) + ' \\times (' + fx(B.R, 4) + ' - ' + fx(A.R, 4) + ') = ' + fx(q.R, 4)) + '. '; }).join('') + 'Because neodymium moves ' + (v[1].wN > v[1].wS ? 'faster' : 'more slowly') + ' toward the crust than strontium, mixtures lie on a curve and not on a straight line in a graph of the two.',
        meta: { kind: kind, py: '[v for f in (' + f.join(', ') + ') for v in (' + A.e + ' + (' + B.e + ' - ' + A.e + ') / (1 + ' + A.n + ' * (1 - f) / (' + B.n + ' * f)), ' + A.R + ' + (' + B.R + ' - ' + A.R + ') / (1 + ' + A.s + ' * (1 - f) / (' + B.s + ' * f)))]' } });
    }
    // the share of crust in a magma: right; then the share of the neodymium, the contents of the two exchanged, the share of the melt
    const f0 = r.step(0.1, 0.4, 0.01), em = roundTo(g4Mix(f0, A.n, B.n, A.e, B.e), 1), up = (A.e - em) * A.n, dn = up + (em - B.e) * B.n, f = up / dn, w1 = (A.e - em) / (A.e - B.e), w2 = (A.e - em) * B.n / ((A.e - em) * B.n + (em - B.e) * A.n), pct = [f, w1, w2, 1 - f].map(function (x) { return Math.round(100 * x); });
    if (Math.abs(em) < 0.5 || !spread(pct, 0.12) || Math.abs(pct[0] - pct[1]) < 5) again();
    const say = function (x) { return 'About ' + x + '%'; };
    return mc(r, { prompt: 'An invented granite is a mixture of melt from the mantle and old crust, and it has ' + tex('\\varepsilon_\\mathrm{Nd} = ' + (em > 0 ? '+' : '') + fx(em, 1)) + '. ' + story + '. ' + old + '. Which share of the mass of the granite is crust?',
      right: say(pct[0]), wrong: pct.slice(1).map(say),
      hints: ['The lever rule on ' + g4Eps + ' gives the share of the neodymium that comes from the crust. That is not yet the share of the mass.', 'Divide each share of the neodymium by the content of its source, and compare the two results.'],
      why: 'The crust brings ' + tex('\\dfrac{' + fx(A.e, 1) + ' - ' + g4Par(em, 1) + '}{' + fx(A.e, 1) + ' - (' + fx(B.e, 1) + ')} = ' + fx(w1, 3)) + ' of the neodymium. For each gram it holds ' + B.n + ' ppm against ' + A.n + ' in the melt, so its share of the mass is ' + tex('\\dfrac{' + fx(w1, 3) + '/' + B.n + '}{' + fx(w1, 3) + '/' + B.n + ' + ' + fx(1 - w1, 3) + '/' + A.n + '} = ' + fx((roundTo(w1, 3) / B.n) / (roundTo(w1, 3) / B.n + (1 - roundTo(w1, 3)) / A.n), 2)) + ', or about ' + pct[0] + '%. Taking the share of the neodymium for that of the mass would give ' + pct[1] + '%.',
      meta: { kind: kind } });
  };

  // contents in ppm: [element, primitive mantle, continental crust, depleted mantle], close to textbook values
  const g4Elem = [['rubidium', 0.6, [44, 54, 1], [0.05, 0.12, 0.01]], ['uranium', 0.0203, [1.2, 1.5, 0.05], [0.003, 0.0055, 0.0005]], ['thorium', 0.0795, [5, 6.2, 0.1], [0.008, 0.02, 0.002]], ['barium', 6.6, [420, 500, 10], [0.6, 1.6, 0.1]], ['potassium', 240, [14000, 17000, 500], [50, 95, 5]], ['neodymium', 1.25, [18, 24, 1], [0.7, 0.9, 0.02]]];
  const g4Mass = 'The continental crust has a mass of ' + tex('2.2\\times10^{22}') + ' kg, and crust and mantle together ' + tex('4.0\\times10^{24}') + ' kg. ';

  // rates of return per billion years and ages in billions of years for which the four answers differ clearly
  const g4Old = [];
  for (let i = 4; i <= 14; i++) for (let j = 4; j <= 12; j++) { const k = i / 20, T = j / 4, x = Math.exp(-k * T); if (k * T < 0.93 && spread([x, 1 - k * T, 1 - x, 1], 0.12)) g4Old.push([k, T]); }

  G['G4-10'] = function (r) {
    const kind = r.pick(['mantle that lost it', 'balance of epsilon', 'growth and return', 'a billion years at a time', 'how much is old']);
    if (kind === 'mantle that lost it') {
      const q = r.pick(g4Elem), Cp = q[1], Cc = r.step.apply(null, q[2]), Cd = r.step.apply(null, q[3]), M = 2.2e22 * (Cc - Cp) / (Cp - Cd), share = 100 * M / 4.0e24, ratio = (Cc - Cp) / (Cp - Cd), s = function (x) { return x >= 1000 ? g4N(x) : String(x); };
      if (share < 8 || share > 72) again();
      g4Same(sg(2.2e22 * g4Four(ratio) / 4.0e24 * 100, 2), sg(share, 2));
      return num({ prompt: 'In a simple model the crust was drawn from one part of the mantle and left it depleted, while the rest stayed as it was. Textbooks give about ' + s(Cp) + ' ppm of ' + q[0] + ' in the primitive mantle. Take ' + s(Cc) + ' ppm in the continental crust and ' + s(Cd) + ' ppm in the depleted mantle. ' + g4Mass + 'Which percentage of the ' + tex('4.0\\times10^{24}') + ' kg is now depleted mantle? Answer to two significant figures.',
        answer: share, sf: 2, unit: '%', hints: ['The ' + q[0] + ' that the crust holds beyond the content of the primitive mantle is missing from the depleted mantle.', tex('M_\\text{crust}(C_\\text{crust} - C_\\text{prim}) = M_\\text{depl}(C_\\text{prim} - C_\\text{depl})') + '.'],
        why: tex('\\dfrac{M_\\text{depl}}{M_\\text{crust}} = \\dfrac{' + g4M(Cc) + ' - ' + Cp + '}{' + Cp + ' - ' + Cd + '} = ' + sg(ratio, 4)) + ', so ' + tex('M_\\text{depl} = ' + sg(ratio, 4) + ' \\times 2.2\\times10^{22} = ' + tsg(M, 3)) + ' kg, or ' + Number(share.toPrecision(2)) + '% of crust and mantle together. ' + (q[0] === 'neodymium' ? 'Neodymium gives a smaller part than rubidium or uranium do. The model with only three stores is too simple.' : 'The mantle above 660 km would be about a quarter. Other elements give other shares, so the model with only three stores is too simple.'),
        meta: { kind: kind, py: '100 * 2.2e22 / 4.0e24 * earth.solve(lambda m: ' + Cc + ' + m * ' + Cd + ' - (1 + m) * ' + Cp + ', 0, 1e4)' } });
    }
    if (kind === 'balance of epsilon') {
      const Cc = r.int(18, 24), Cd = r.step(0.6, 0.9, 0.02), ec = r.step(-19, -10, 0.5);
      if (r.int(0, 1)) {
        const sh = r.int(16, 60), Md = sh / 100 * 4.0e24, e = -2.2e22 * Cc * ec / (Md * Cd);
        if (e < 2 || e > 16) again();
        return num({ prompt: 'If the Earth as a whole has the neodymium of CHUR, what the crust lacks in neodymium-143 the depleted mantle must have in excess. In this model the mean ' + g4Eps + ' of crust and depleted mantle, weighted by their neodymium, is zero. Take ' + Cc + ' ppm of neodymium and ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(ec, 1)) + ' for the continental crust and ' + fx(Cd, 2) + ' ppm for the depleted mantle. ' + g4Mass + 'Suppose that ' + sh + '% of the ' + tex('4.0\\times10^{24}') + ' kg is depleted mantle. What ' + g4Eps + ' should it have? Answer to one decimal place.',
          answer: e, dp: 1, tol: 0.1, unit: '', hints: ['Write the balance: mass times content times ' + g4Eps + ', added over both stores, is zero.', tex('\\varepsilon_\\text{depl} = -\\dfrac{M_\\text{crust}\\,C_\\text{crust}\\,\\varepsilon_\\text{crust}}{M_\\text{depl}\\,C_\\text{depl}}') + '.'],
          why: tex('\\varepsilon_\\text{depl} = \\dfrac{2.2\\times10^{22} \\times ' + Cc + ' \\times ' + fx(-ec, 1) + '}{' + tsg(Md, 3) + ' \\times ' + fx(Cd, 2) + '} = +' + fx(e, 1)) + '. Lavas of mid-ocean ridges have about +8 to +10. ' + (e > 11 ? 'The model gives more, so a larger part of the mantle must be depleted, or its neodymium content is higher.' : e < 7 ? 'The model gives less, so a smaller part of the mantle is depleted, or some depleted mantle is balanced by enriched rock that we do not see.' : 'The model comes out close to that.'),
          meta: { kind: kind, py: 'earth.solve(lambda e: 2.2e22 * ' + Cc + ' * ' + ec + ' + ' + sh + ' / 100 * 4.0e24 * ' + Cd + ' * e, -100, 1000)' } });
      }
      const ed = r.step(7, 11, 0.5), Md = -2.2e22 * Cc * ec / (Cd * ed), share = 100 * Md / 4.0e24;
      if (share < 12 || share > 80) again();
      return num({ prompt: 'If the Earth as a whole has the neodymium of CHUR, what the crust lacks in neodymium-143 the depleted mantle must have in excess. In this model the mean ' + g4Eps + ' of crust and depleted mantle, weighted by their neodymium, is zero. Take ' + Cc + ' ppm of neodymium and ' + tex('\\varepsilon_\\mathrm{Nd} = ' + fx(ec, 1)) + ' for the continental crust, and ' + fx(Cd, 2) + ' ppm and ' + tex('\\varepsilon_\\mathrm{Nd} = +' + fx(ed, 1)) + ' for the depleted mantle. ' + g4Mass + 'Which percentage of the ' + tex('4.0\\times10^{24}') + ' kg must be depleted mantle? Answer to two significant figures.',
        answer: share, sf: 2, unit: '%', hints: ['Write the balance: mass times content times ' + g4Eps + ', added over both stores, is zero.', tex('M_\\text{depl} = -\\dfrac{M_\\text{crust}\\,C_\\text{crust}\\,\\varepsilon_\\text{crust}}{C_\\text{depl}\\,\\varepsilon_\\text{depl}}') + '.'],
        why: tex('M_\\text{depl} = \\dfrac{2.2\\times10^{22} \\times ' + Cc + ' \\times ' + fx(-ec, 1) + '}{' + fx(Cd, 2) + ' \\times ' + fx(ed, 1) + '} = ' + tsg(Md, 3)) + ' kg, or ' + Number(share.toPrecision(2)) + '% of crust and mantle together. The balance rests on two things that are not known well: the mean ' + g4Eps + ' of all the crust, and whether the Earth as a whole is like CHUR.',
        meta: { kind: kind, py: '100 / 4.0e24 * earth.solve(lambda m: 2.2e22 * ' + Cc + ' * ' + ec + ' + m * 1e22 * ' + Cd + ' * ' + ed + ', 0, 1e5) * 1e22' } });
    }
    const k = r.step(0.15, 0.6, 0.05), start = r.pick([4, 3.8, 3.5]);
    if (kind === 'growth and return') {
      const P = r.step(1.5, 6, 0.1), G = P * 1e9 * 2800 * 1e9, box = 'In a model of the continents new crust comes from the mantle at a steady ' + fx(P, 1) + ' km³ a year, with a density of 2,800 kg/m³. Crust sinks back into the mantle at a rate proportional to its mass ' + tex('M') + ', with ' + tex('k = ' + fx(k, 2)) + ' per billion years, so that ' + tex('\\dfrac{dM}{dt} = P - kM') + '. The model starts without crust ' + fx(start, 1) + ' billion years ago. ', dec = Math.exp(-k * start), d4 = roundTo(dec, 4);
      if (r.int(0, 1)) {
        const M = G / k * (1 - dec), x = M / 1e22;
        if (x < 0.6 || x > 4.5) again();
        g4Same(sg(G / 1e22 / k * (1 - d4), 3), sg(x, 3));
        return num({ prompt: box + 'What is the mass of the crust today? Answer in ' + tex('10^{22}') + ' kg to three significant figures.',
          answer: x, sf: 3, unit: '10²² kg', hints: ['Turn ' + tex('P') + ' into kilograms per billion years first. What mass would the crust have in the end, when ' + tex('P = kM') + '?', tex('M = \\dfrac{P}{k}\\,(1 - e^{-kt})') + ', with ' + tex('t') + ' in billions of years.'],
          why: tex('P = ' + fx(P, 1) + '\\times10^{9} \\times 2{,}800 \\times 10^{9} = ' + tsg(G, 3)) + ' kg per billion years, and ' + tex('e^{-kt} = e^{-' + sg(k * start, 4) + '} = ' + fx(dec, 4)) + '. So ' + tex('M = \\dfrac{' + tsg(G, 3) + '}{' + fx(k, 2) + '} \\times (1 - ' + fx(dec, 4) + ') = ' + tsg(M, 3)) + ' kg. ' + (x > 2.6 ? 'The real crust has about ' + tex('2.2\\times10^{22}') + ' kg, so this model makes too much.' : x < 1.8 ? 'The real crust has about ' + tex('2.2\\times10^{22}') + ' kg, so this model makes too little.' : 'The real crust has about ' + tex('2.2\\times10^{22}') + ' kg, close to this. Other pairs of ' + tex('P') + ' and ' + tex('k') + ' would do as well.'),
          meta: { kind: kind, py: 'earth.rk4(lambda t, m: ' + P + ' * 0.28 - ' + k + ' * m, 0.0, 0.0, ' + start + ', 400)[-1][1]' } });
      }
      const gone = 100 * (1 - (1 - dec) / (k * start));
      g4Same(fx(100 * (1 - (1 - d4) / g4Four(k * start)), 1), fx(gone, 1));
      return num({ prompt: box + 'What percentage of all the crust that was ever made has gone back into the mantle by today? Answer to one decimal place.',
        answer: gone, dp: 1, tol: 0.1, unit: '%', hints: ['Compare the crust that is left with all that was made. The rate ' + tex('P') + ' cancels.', 'Made in all: ' + tex('Pt') + '. Left: ' + tex('\\dfrac{P}{k}\\,(1 - e^{-kt})') + '.'],
        why: 'All that was made is ' + tex('Pt') + ' and what is left is ' + tex('\\dfrac{P}{k}(1 - e^{-kt})') + ', so the share left is ' + tex('\\dfrac{1 - e^{-kt}}{kt} = \\dfrac{1 - ' + fx(dec, 4) + '}{' + sg(k * start, 4) + '} = ' + fx((1 - dec) / (k * start), 4)) + '. So ' + fx(gone, 1) + '% has gone back. The crust we can map is what survived, and it says little by itself about how much was made.',
        meta: { kind: kind, py: '100 * (1 - (1 - earth.fraction_left(' + start + ', math.log(2) / ' + k + ')) / (' + k + ' * ' + start + '))' } });
    }
    if (kind === 'a billion years at a time') {
      const back = r.step(0.1, 0.35, 0.05), P = [r.int(12, 22)]; for (let i = 1; i < 4; i++) P.push(Math.max(2, Math.round(P[i - 1] * r.step(0.5, 0.85, 0.05))));
      const M = []; P.forEach(function (p, i) { M.push(((i ? M[i - 1] : 0) + p) * (1 - back)); });
      const old = 100 * P[0] * Math.pow(1 - back, 4) / M[3], left = Math.round(100 * (1 - back)), keep = fx(1 - back, 2);
      return tb({ prompt: 'A box model follows the continental crust in four steps of a billion years, beginning 4.0 billion years ago without crust. In each step new crust is added first. At the end of the step ' + fx(100 * back, 0) + '% of all the crust, old and new alike, returns to the mantle. Masses are in ' + tex('10^{21}') + ' kg. Fill in the mass of the crust at the end of each step, to one decimal place, and then the share of today\'s crust that was made in the first step, in percent to one decimal place. Carry unrounded values.',
        header: ['Step', 'New crust', 'Crust at the end'],
        rows: P.map(function (p, i) { return [['4.0 to 3.0 billion years ago', '3.0 to 2.0 billion years ago', '2.0 to 1.0 billion years ago', 'the last billion years'][i], String(p), g4Cell(M[i], 1, 0.1)]; }).concat([['Made in the first step, share of today\'s crust (%)', '', g4Cell(old, 1, 0.1)]]),
        hints: ['In each step add the new crust to what was left, and keep ' + left + '% of the sum.', 'What was made in the first step has been cut four times by today.'],
        why: P.map(function (p, i) { return (i ? 'Then ' : 'First ') + tex((i ? '(' + fx(M[i - 1], 2) + ' + ' + p + ')' : p) + ' \\times ' + keep + ' = ' + fx(M[i], 2)); }).join('. ') + '. Of the ' + P[0] + ' made in the first step ' + tex(P[0] + ' \\times ' + keep + '^4 = ' + fx(P[0] * Math.pow(1 - back, 4), 2)) + ' are left, which is ' + fx(old, 1) + '% of today\'s crust. It was ' + fx(100 * P[0] / E().sum(P), 0) + '% of all that was made, so the ages of rocks make the early Earth look less busy than it was.',
        meta: { kind: kind, py: '(lambda P, q: [sum(P[j] * q ** (i - j + 1) for j in range(i + 1)) for i in range(4)] + [100 * P[0] * q ** 4 / sum(P[j] * q ** (4 - j) for j in range(4))])([' + P.join(', ') + '], 1 - ' + back + ')' } });
    }
    // a crust of constant mass, renewed at the rate k: the share older than T is e^(-kT). Mistakes: a straight line, the share that is younger, all of it because the mass is old
    const o = r.pick(g4Old), ko = o[0], T = o[1], right = 100 * Math.exp(-ko * T), all = [right, 100 * (1 - ko * T), 100 - right, 100].map(Math.round), say = function (x) { return 'About ' + x + '%'; };
    return mc(r, { prompt: 'In one model the continental crust reached its present mass ' + fx(start, 1) + ' billion years ago and has kept it since. Crust sinks back into the mantle at the rate ' + tex('kM') + ', with ' + tex('k = ' + fx(ko, 2)) + ' per billion years and ' + tex('M') + ' the mass of the crust. It is taken from crust of all ages alike, and new crust makes up for it at once. Which share of today\'s crust is older than ' + String(T) + ' billion years?',
      right: say(all[0]), wrong: all.slice(1).map(say),
      hints: ['All the crust that existed ' + String(T) + ' billion years ago has been exposed to the loss since then. New crust does not make up for it, because it is young.', 'The part that survives shrinks like a radioactive element, as ' + tex('e^{-kt}') + '.'],
      why: 'Of the crust that existed ' + String(T) + ' billion years ago, ' + tex('e^{-' + fx(ko, 2) + ' \\times ' + T + '} = ' + fx(right / 100, 2)) + ' is left, and it is ' + all[0] + '% of today\'s crust, since the mass has not changed. Taking away the same mass in every billion years would give ' + all[1] + '%, but the loss falls more and more on young crust. A map of rock ages alone cannot tell a crust that grew late from one that was made early and renewed.',
      meta: { kind: kind } });
  };
