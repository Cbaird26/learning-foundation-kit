  // ---------------------------------------------------------------------------------------------------------------------
  // G3, seismology: what a boundary sends back and lets through, attenuation, corner frequency and stress drop
  // ---------------------------------------------------------------------------------------------------------------------
  const g3Pow = ' Type a power of ten as 1.23e4.';
  const g3N = function (x) { return x.toLocaleString('en-US'); };
  const g3M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const g3Four = function (x) { return Number(x.toPrecision(4)); };
  const g3Txt = function (x) { return x >= 999.5 ? g3N(Number(x.toPrecision(3))) : sg(x, 3); };          // three figures in text: 3,430 and not a power of ten
  const g3S4 = function (x) { return x >= 1e4 || x < 1e-3 ? tsg(x, 4) : x >= 1000 ? g3M(Number(x.toPrecision(4))) : sg(x, 4); };          // four figures in math
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const g3Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const g3Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.1) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  const g3Deg = function (x) { return E().deg(x); }, g3Rad = function (x) { return E().rad(x); };

  // what lies over what: [upper material, density in kg/m³, S speed in m/s, lower material, density, S speed]
  const g3Soft = [
    ['soft lake clay', [1650, 1850, 50], [90, 220, 10], 'granite', [2600, 2700, 50], [2000, 3200, 50]],
    ['loose river sand', [1750, 1950, 50], [180, 340, 10], 'sandstone', [2250, 2450, 50], [1100, 1900, 50]],
    ['young delta mud', [1600, 1800, 50], [110, 240, 10], 'stiff shale', [2200, 2400, 50], [700, 1200, 50]]
  ];
  const g3Rock = [
    ['shale', [2350, 2500, 50], [1300, 1900, 50], 'limestone', [2600, 2700, 50], [2700, 3200, 50]],
    ['the lower crust', [2850, 3000, 50], [3600, 3900, 50], 'the mantle', [3300, 3400, 50], [4400, 4700, 50]],
    ['sandstone', [2300, 2450, 50], [1700, 2200, 50], 'granite', [2600, 2700, 50], [3200, 3500, 50]]
  ];
  const g3Pick = function (r, table) { const q = r.pick(table); return { up: q[0], d1: r.step.apply(null, q[1]), v1: r.step.apply(null, q[2]), low: q[3], d2: r.step.apply(null, q[4]), v2: r.step.apply(null, q[5]) }; };
  const g3Sign = 'Count ' + tex('R') + ' as negative when the reflected wave first moves the ground the opposite way.';

  G['G3-02'] = function (r) {
    const kind = r.pick(['up into soft ground', 'at an angle', 'what lies below', 'both ways', 'nothing gets through']);
    if (kind === 'up into soft ground') {
      const q = g3Pick(r, g3Soft), Zb = q.d2 * q.v2, Zs = q.d1 * q.v1, T = 2 * Zb / (Zb + Zs), R = (Zb - Zs) / (Zb + Zs), b4 = g3Four(Zb), s4 = g3Four(Zs);
      const start = 'S waves from a distant earthquake come straight up through ' + q.low + ' with a density of ' + g3N(q.d2) + ' kg/m³ and an S speed of ' + g3N(q.v2) + ' m/s. In an invented valley a layer of ' + q.up + ' lies on it, with ' + g3N(q.d1) + ' kg/m³ and ' + q.v1 + ' m/s. ';
      if (r.int(0, 2)) {
        g3Same(fx(2 * b4 / (b4 + s4), 2), fx(T, 2));
        return num({ prompt: start + 'At any free surface the motion of a wave that comes straight up is doubled. Leave out losses inside the layer and later echoes. How many times as large is the first S motion on the layer as on bare ' + q.low + ' nearby? Answer to two decimal places.',
          answer: T, dp: 2, tol: 0.01, unit: '', hints: ['The free surface doubles the motion in both places, so the doubling cancels. What is left is the coefficient of transmission into the layer.', 'For displacement ' + tex('T = \\dfrac{2Z_1}{Z_1 + Z_2}') + ', with ' + tex('Z = \\rho V_\\mathrm{S}') + ' and ' + tex('Z_1') + ' on the side from which the wave comes.'],
          why: tex('Z_1 = ' + g3M(q.d2) + ' \\times ' + g3M(q.v2) + ' = ' + tsg(Zb, 4)) + ' and ' + tex('Z_2 = ' + g3M(q.d1) + ' \\times ' + q.v1 + ' = ' + tsg(Zs, 4)) + ', both in kg m⁻² s⁻¹, so ' + tex('T = \\dfrac{2 \\times ' + tsg(Zb, 4) + '}{' + tsg(Zb, 4) + ' + ' + tsg(Zs, 4) + '} = ' + fx(T, 2)) + '. The motion grows although energy is lost at the boundary, because soft ground moves farther for the same energy. Echoes trapped in the layer can make the shaking larger still.',
          meta: { kind: kind, py: '1 - earth.reflection_coefficient(' + [q.d2, q.v2, q.d1, q.v1].join(', ') + ')' } });
      }
      const pass = 100 * (1 - R * R);
      g3Same(fx(100 * (1 - Math.pow(roundTo((b4 - s4) / (b4 + s4), 4), 2)), 1), fx(pass, 1));
      return num({ prompt: start + 'What percentage of the energy of the waves goes on into the layer at its base? Answer to one decimal place.',
        answer: pass, dp: 1, tol: 0.1, unit: '%', hints: ['What does not go on is sent back. Find the coefficient of reflection first.', tex('R = \\dfrac{Z_1 - Z_2}{Z_1 + Z_2}') + ' with ' + tex('Z = \\rho V_\\mathrm{S}') + '. The energy sent back is ' + tex('R^2') + ' of the energy that comes.'],
        why: tex('Z_1 = ' + tsg(Zb, 4)) + ' in the ' + q.low + ' and ' + tex('Z_2 = ' + tsg(Zs, 4)) + ' kg m⁻² s⁻¹ in the layer, so ' + tex('R = \\dfrac{' + tsg(Zb, 4) + ' - ' + tsg(Zs, 4) + '}{' + tsg(Zb, 4) + ' + ' + tsg(Zs, 4) + '} = ' + fx(R, 4)) + ' and ' + tex('1 - R^2 = ' + fx(1 - Math.pow(roundTo(R, 4), 2), 4)) + ', or ' + fx(pass, 1) + '%. Yet the motion in the layer is ' + fx(T, 2) + ' times as large as that of the incoming wave, because the soft ground is easy to move.',
        meta: { kind: kind, py: '100 - 100 * earth.reflection_coefficient(' + [q.d1, q.v1, q.d2, q.v2].join(', ') + ') ** 2' } });
    }
    if (kind === 'at an angle') {
      const q = g3Pick(r, g3Rock), crit = g3Deg(Math.asin(q.v1 / q.v2)), th = r.int(8, Math.floor(0.93 * crit)), t2 = Math.asin(q.v2 / q.v1 * Math.sin(g3Rad(th))), a = q.d1 * q.v1 * Math.cos(g3Rad(th)), b = q.d2 * q.v2 * Math.cos(t2), R = (a - b) / (a + b), T = 2 * a / (a + b), wantT = r.int(0, 2) === 0;
      const d2 = roundTo(g3Deg(t2), 2), a4 = g3Four(q.d1 * q.v1 * roundTo(Math.cos(g3Rad(th)), 4)), b4 = g3Four(q.d2 * q.v2 * roundTo(Math.cos(g3Rad(d2)), 4));
      if (Math.abs(R) < 0.05) again();
      g3Same(wantT ? sg(2 * a4 / (a4 + b4), 3) : sg(Math.abs(a4 - b4) / (a4 + b4), 3), sg(wantT ? T : Math.abs(R), 3));
      return num({ prompt: 'SH waves, S waves that shake sideways and parallel to the boundary, come from a source in ' + q.up + ' and strike the top of ' + q.low + ' at ' + th + '° from the normal, the line at right angles to the boundary. The S speed is ' + g3N(q.v1) + ' m/s above the boundary and ' + g3N(q.v2) + ' m/s below it, and the densities are ' + g3N(q.d1) + ' and ' + g3N(q.d2) + ' kg/m³. ' +
          (wantT ? 'How large is the displacement in the wave that goes on, divided by that in the incoming wave? Answer to three significant figures.' : 'What is the coefficient of reflection ' + tex('R') + ', the displacement in the reflected wave divided by that in the incoming wave? ' + g3Sign + ' Answer to three significant figures.'),
        answer: wantT ? T : R, sf: 3, unit: '', hints: ['Find the direction of the wave below the boundary first, with Snell\'s law. Both angles are measured from the normal.', wantT ? tex('T = \\dfrac{2\\rho_1V_1\\cos\\theta_1}{\\rho_1V_1\\cos\\theta_1 + \\rho_2V_2\\cos\\theta_2}') + ' for the displacement of SH waves.' : tex('R = \\dfrac{\\rho_1V_1\\cos\\theta_1 - \\rho_2V_2\\cos\\theta_2}{\\rho_1V_1\\cos\\theta_1 + \\rho_2V_2\\cos\\theta_2}') + ' for the displacement of SH waves.'],
        why: tex('\\sin\\theta_2 = \\dfrac{' + g3M(q.v2) + '}{' + g3M(q.v1) + '}\\sin ' + th + '^\\circ') + ' gives ' + tex('\\theta_2 = ' + fx(d2, 2) + '^\\circ') + '. Then ' + tex('\\rho_1V_1\\cos\\theta_1 = ' + tsg(a, 4)) + ' and ' + tex('\\rho_2V_2\\cos\\theta_2 = ' + tsg(b, 4)) + ' kg m⁻² s⁻¹, so ' + (wantT ? tex('T = \\dfrac{2 \\times ' + tsg(a, 4) + '}{' + tsg(a, 4) + ' + ' + tsg(b, 4) + '} = ' + sg(T, 3)) + '. ' : tex('R = \\dfrac{' + tsg(a, 4) + ' - ' + tsg(b, 4) + '}{' + tsg(a, 4) + ' + ' + tsg(b, 4) + '} = ' + (R < 0 ? '-' : '') + sg(Math.abs(R), 3)) + '. ') +
          (wantT ? 'Straight down the ratio would be ' + fx(2 * q.d1 * q.v1 / (q.d1 * q.v1 + q.d2 * q.v2), 3) + '. It grows with the angle and reaches 2 at the critical angle of ' + fx(crit, 1) + '°, although less and less energy goes on.' : R < 0 ? 'Straight down the coefficient of reflection would be ' + fx((q.d1 * q.v1 - q.d2 * q.v2) / (q.d1 * q.v1 + q.d2 * q.v2), 3).replace('-', '−') + '. It passes through zero on the way to the critical angle of ' + fx(crit, 1) + '°.' : 'This close to the critical angle of ' + fx(crit, 1) + '° the reflected wave has the same sign as the incoming one. Straight down it would have the opposite sign.'),
        meta: { kind: kind, py: '(lambda a, b: ' + (wantT ? '2 * a / (a + b)' : '-earth.reflection_coefficient(1, a, 1, b)') + ')(' + q.d1 + ' * ' + q.v1 + ' * math.cos(math.radians(' + th + ')), ' + q.d2 + ' * ' + q.v2 + ' * (1 - (' + q.v2 + ' / ' + q.v1 + ' * math.sin(math.radians(' + th + '))) ** 2) ** 0.5)' } });
    }
    if (kind === 'what lies below') {
      const s = r.pick([['An S wave runs straight down through the lower crust of an invented region, with', 'comes back from the top of the mantle', [2850, 3000, 50], [3600, 3900, 50], [3300, 3400, 50], -1, [0.12, 0.22, 0.01], 4300, 4700],
        ['An S wave runs straight down through old rock in an invented volcanic area, with', 'comes back from the top of a zone that holds some melt', [2600, 2750, 50], [3100, 3500, 50], [2450, 2600, 50], 1, [0.12, 0.45, 0.01], 1200, 2900],
        ['An S wave runs straight down through sandstone at an invented survey site, with', 'comes back from the bed below', [2250, 2450, 50], [1500, 2100, 50], [2550, 2700, 50], -1, [0.15, 0.42, 0.01], 1900, 3500]]);
      const d1 = r.step.apply(null, s[2]), v1 = r.step.apply(null, s[3]), d2 = r.step.apply(null, s[4]), m = r.step.apply(null, s[6]), R = s[5] * m, ratio = (1 - R) / (1 + R), v2 = d1 * v1 * ratio / d2;
      if (v2 < s[7] || v2 > s[8]) again();
      g3Same(g3Txt(d1 * v1 * g3Four(ratio) / d2), g3Txt(v2));
      return num({ prompt: s[0] + ' ' + g3N(d1) + ' kg/m³ and an S speed of ' + g3N(v1) + ' m/s. An echo ' + s[1] + '. Its displacement is ' + fx(m, 2) + ' of that in the wave that went down, and it ' + (R > 0 ? 'first moves the ground the same way' : 'first moves the ground the opposite way') + '. The material below has a density of ' + g3N(d2) + ' kg/m³. What is its S speed? Answer in m/s to three significant figures.',
        answer: v2, sf: 3, unit: 'm/s', hints: ['The direction of the first motion tells whether ' + tex('\\rho V_\\mathrm{S}') + ' is larger or smaller below the boundary.', 'For displacement ' + tex('R = \\dfrac{Z_1 - Z_2}{Z_1 + Z_2}') + ', so ' + tex('Z_2 = Z_1\\,\\dfrac{1 - R}{1 + R}') + ', with ' + tex('R') + ' negative for an echo that is turned round.'],
        why: tex('\\dfrac{Z_2}{Z_1} = \\dfrac{1 ' + (R > 0 ? '-' : '+') + ' ' + fx(m, 2) + '}{1 ' + (R > 0 ? '+' : '-') + ' ' + fx(m, 2) + '} = ' + sg(ratio, 4)) + ', so ' + tex('V_2 = ' + sg(ratio, 4) + ' \\times \\dfrac{' + g3M(d1) + ' \\times ' + g3M(v1) + '}{' + g3M(d2) + '} = ' + g3Txt(v2).replace(/,/g, '{,}')) + ' m/s. ' + (R > 0 ? 'The echo keeps its sign because the wave met softer material. Melt between the grains lowers the S speed strongly.' : 'The echo is turned round because the wave met a stiffer rock. With the sign left out the answer would be ' + g3Txt(d1 * v1 / ratio / d2) + ' m/s, a softer rock.'),
        meta: { kind: kind, py: 'earth.solve(lambda v: -earth.reflection_coefficient(' + d1 + ', ' + v1 + ', ' + d2 + ', v) - (' + R + '), 10, 20000)' } });
    }
    if (kind === 'both ways') {
      const q = g3Pick(r, r.pick([g3Soft, g3Rock])), Z = [q.d1 * q.v1, q.d2 * q.v2], C = [[Z[0], Z[1]], [Z[1], Z[0]]].map(function (z) { const R = (z[0] - z[1]) / (z[0] + z[1]); return { R: R, T: 1 + R, e: 100 * (1 - R * R) }; });
      return tb({ prompt: 'S waves cross a level boundary at right angles. Above it is ' + q.up.replace('the lower crust', 'lower crust') + ' with ' + g3N(q.d1) + ' kg/m³ and an S speed of ' + g3N(q.v1) + ' m/s, below it ' + q.low.replace('the mantle', 'mantle') + ' with ' + g3N(q.d2) + ' kg/m³ and ' + g3N(q.v2) + ' m/s. For a wave from above and for one from below fill in the coefficients of reflection ' + tex('R') + ' and transmission ' + tex('T') + ' for the displacement, to two decimal places, and the share of the energy that goes on, to the nearest percent. ' + g3Sign,
        header: ['Wave comes', tex('R'), tex('T'), 'Energy that goes on (%)'],
        rows: C.map(function (c, i) { return [i ? 'from below' : 'from above', g3Cell(c.R, 2), g3Cell(c.T, 2), g3Cell(c.e, 0)]; }),
        hints: ['Work out ' + tex('Z = \\rho V_\\mathrm{S}') + ' for both sides. ' + tex('Z_1') + ' always belongs to the side from which the wave comes.', tex('R = \\dfrac{Z_1 - Z_2}{Z_1 + Z_2}') + ', ' + tex('T = \\dfrac{2Z_1}{Z_1 + Z_2} = 1 + R') + ', and ' + tex('1 - R^2') + ' of the energy goes on.'],
        why: tex('Z') + ' is ' + tex(tsg(Z[0], 4)) + ' above and ' + tex(tsg(Z[1], 4)) + ' kg m⁻² s⁻¹ below. From above ' + tex('R = \\dfrac{' + tsg(Z[0], 4) + ' - ' + tsg(Z[1], 4) + '}{' + tsg(Z[0], 4) + ' + ' + tsg(Z[1], 4) + '} = ' + fx(C[0].R, 2)) + ' and ' + tex('T = 1 + R = ' + fx(C[0].T, 2)) + '. From below ' + tex('R = ' + fx(C[1].R, 2)) + ' and ' + tex('T = ' + fx(C[1].T, 2)) + '. Both ways ' + tex('1 - R^2') + ' gives ' + fx(C[0].e, 0) + '%. The displacement grows on the way up and shrinks on the way down, but the boundary passes the same share of the energy in both directions.',
        meta: { kind: kind, py: '[v for a, b in ((' + Z.join(', ') + '), (' + Z[1] + ', ' + Z[0] + ')) for v in (-earth.reflection_coefficient(1, a, 1, b), 2 / (1 + b / a), 400 * a * b / (a + b) ** 2)]' } });
    }
    // four waves: beyond the critical angle; then a flat one into slower rock, a steep one over the strongest contrast, one a little short of the critical angle
    const S = [[r.step(2.4, 3.2, 0.1), r.step(1.25, 1.45, 0.05), 0, r.int(4, 9)], [r.step(3.9, 4.6, 0.1), r.step(0.68, 0.8, 0.02), r.int(66, 78), 0], [r.step(0.8, 1.4, 0.1), r.step(2.2, 2.8, 0.1), 0, -r.int(4, 8)], [r.step(3, 3.6, 0.1), r.step(1.16, 1.28, 0.02), 0, -r.int(4, 8)]].map(function (s) {
      const v1 = s[0], v2 = roundTo(s[0] * s[1], 1), c = v2 > v1 ? g3Deg(Math.asin(v1 / v2)) : null; return { v1: v1, v2: v2, c: c, th: s[2] || Math.round(c + s[3]) };
    });
    if (S[0].th <= S[0].c + 3 || S[0].th > S[1].th - 4 || S[2].th > S[2].c - 3 || S[3].th > S[3].c - 3 || S[2].th < 8 || S[0].th === S[3].th) again();
    const text = function (s) { return 'From ' + fx(s.v1, 1) + ' into ' + fx(s.v2, 1) + ' km/s, at ' + s.th + '° from the normal'; };
    return mc(r, { prompt: 'Four S waves that shake parallel to a level boundary (SH waves) strike it from above. The S speeds above and below the boundary are given, and the angle from the normal, the line at right angles to the boundary. Which wave is reflected with all of its energy?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['By Snell\'s law, can the wave below the boundary exist in each case?', 'Total reflection needs a faster material below and an angle beyond the critical one, ' + tex('\\sin\\theta_\\mathrm{c} = V_1/V_2') + '.'],
      why: 'The critical angle for ' + S.filter(function (s) { return s.c; }).map(function (s, i, A) { return (i === A.length - 1 ? 'and for ' : i ? 'for ' : '') + fx(s.v1, 1) + ' into ' + fx(s.v2, 1) + ' km/s is ' + fx(s.c, 1) + '°'; }).join(', ') + '. Only the wave from ' + fx(S[0].v1, 1) + ' into ' + fx(S[0].v2, 1) + ' km/s, at ' + S[0].th + '°, lies beyond its critical angle. The flattest wave enters slower material, where there is always a refracted wave, and the strongest contrast does not help a steep wave.',
      meta: { kind: kind } });
  };

  // paths of waves: [words, wave, speed in km/s, Q, distance in km, frequency in Hz]
  const g3Paths = [
    ['the old, cold crust of an invented shield', 'S', 3.6, [600, 1200, 50], [200, 900, 10], [1, 8, 0.5]],
    ['the hot crust of an invented young mountain belt', 'S', 3.4, [100, 260, 10], [50, 320, 10], [1, 5, 0.5]],
    ['the upper mantle below an invented ocean', 'P', 8, [150, 420, 10], [500, 2200, 50], [0.5, 2.5, 0.1]]
  ];
  // things that ring: [words, period, its unit, seconds in that unit, Q, unit of the answer, seconds in that unit]
  const g3Ring = [
    ['After a great earthquake an invented planet rings like a bell. One of its tones has a period of ', [8, 50, 1], 'min', 60, [180, 480, 10], 'hours', 3600],
    ['After an earthquake a tall building goes on swaying with a period of ', [1.6, 5.8, 0.2], 's', 1, [15, 50, 1], 's', 1],
    ['After an earthquake a deep bowl of lake clay goes on shaking with a period of ', [1, 3.4, 0.1], 's', 1, [12, 35, 1], 's', 1]
  ];

  G['G3-07'] = function (r) {
    const kind = r.pick(['share left', 'Q from two frequencies', 'layer by layer', 'how long it rings', 'most left']), pi = Math.PI, law = 'Attenuation leaves ' + tex('e^{-\\pi ft/Q}') + ' of the amplitude of a wave of the frequency ' + tex('f') + ' after the travel time ' + tex('t') + '. ';
    if (kind === 'share left') {
      const q = r.pick(g3Paths), Q = r.step.apply(null, q[3]), x = r.step.apply(null, q[4]), f = r.step.apply(null, q[5]), t = x / q[2], t4 = g3Four(t);
      if (r.int(0, 2)) {
        const ex = pi * f * t / Q, A = 100 * Math.exp(-ex);
        if (A < 10 || A > 88) again();
        g3Same(fx(100 * Math.exp(-g3Four(pi * f * t4 / Q)), 0), fx(A, 0));
        return num({ prompt: (q[1] === 'S' ? 'An S' : 'A P') + ' wave travels ' + g3N(x) + ' km through ' + q[0] + ', where its speed is ' + fx(q[2], 1) + ' km/s and its quality factor ' + tex('Q') + ' is ' + g3N(Q) + '. ' + law + 'What percentage of the amplitude at ' + fx(f, 1) + ' Hz is left at the end, apart from the spreading of the wave? Answer to the nearest percent.',
          answer: A, dp: 0, tol: 1, unit: '%', hints: ['Find the travel time first.', 'Work out the exponent ' + tex('\\pi ft/Q') + ' with four figures. It has no unit.'],
          why: tex('t = ' + g3M(x) + '/' + fx(q[2], 1) + ' = ' + sg(t, 4)) + ' s, and ' + tex('\\dfrac{\\pi ft}{Q} = \\dfrac{\\pi \\times ' + fx(f, 1) + ' \\times ' + sg(t, 4) + '}{' + g3M(Q) + '} = ' + sg(ex, 4)) + ', so ' + tex('e^{-' + sg(ex, 4) + '} = ' + fx(A / 100, 2)) + ', or ' + fx(A, 0) + '%. At twice the frequency only ' + (A * A / 100 < 1 ? 'about ' + sg(A * A / 100, 1) : fx(A * A / 100, 0)) + '% would be left: with distance a wave loses its high frequencies first.',
          meta: { kind: kind, py: '100 * math.exp(-math.pi * ' + f + ' * ' + x + ' / (' + q[2] + ' * ' + Q + '))' } });
      }
      const s = r.pick([['half', 2], ['a quarter', 4], ['a tenth', 10]]), fm = Q * Math.log(s[1]) / (pi * t);
      if (fm < 0.4 || fm > 25) again();
      g3Same(sg(Q * roundTo(Math.log(s[1]), 4) / (pi * t4), 3), sg(fm, 3));
      return num({ prompt: (q[1] === 'S' ? 'An S' : 'A P') + ' wave travels ' + g3N(x) + ' km through ' + q[0] + ', where its speed is ' + fx(q[2], 1) + ' km/s and its quality factor ' + tex('Q') + ' is ' + g3N(Q) + ' at all frequencies. ' + law + 'At which frequency is just ' + s[0] + ' of the amplitude left at the end, apart from the spreading of the wave? Answer in Hz to three significant figures.',
        answer: fm, sf: 3, unit: 'Hz', hints: ['Find the travel time first. Then set the exponential equal to the share that is left.', tex('\\pi ft/Q = \\ln ' + s[1]) + '. Solve for ' + tex('f') + '.'],
        why: tex('t = ' + g3M(x) + '/' + fx(q[2], 1) + ' = ' + sg(t, 4)) + ' s, and ' + tex('f = \\dfrac{Q\\,\\ln ' + s[1] + '}{\\pi t} = \\dfrac{' + g3M(Q) + ' \\times ' + fx(Math.log(s[1]), 4) + '}{\\pi \\times ' + sg(t, 4) + '} = ' + sg(fm, 3)) + ' Hz. Lower frequencies arrive with more of their amplitude and higher ones with less, so the path works like a filter.',
        meta: { kind: kind, py: 'earth.solve(lambda f: math.exp(-math.pi * f * ' + x + ' / (' + q[2] + ' * ' + Q + ')) - 1 / ' + s[1] + ', 0.001, 1000)' } });
    }
    if (kind === 'Q from two frequencies') {
      const q = r.pick(g3Paths.slice(0, 2)), Q0 = r.step.apply(null, q[3]), near = r.step(30, 90, 10), far = near + r.step(100, 400, 10), dt = roundTo((far - near) / q[2], 1), f1 = r.pick([1, 1.5, 2]), f2 = f1 + r.pick([2, 3, 4, 5]), g = near / far, a = function (f) { return Number((g * Math.exp(-pi * f * dt / Q0)).toPrecision(3)); }, a1 = a(f1), a2 = a(f2), ln = Math.log(a1 / a2), Q = pi * (f2 - f1) * dt / ln;
      if (a2 < 0.004 || ln < 0.45) again();
      g3Same(sg(pi * (f2 - f1) * dt / roundTo(ln, 4), 3), sg(Q, 3));
      const alone = pi * f1 * dt / -Math.log(a1), at = function (x) { return x < 0.001 ? tex(tsg(x, 3)) : sg(x, 3); };
      return num({ prompt: 'Two stations stand in line with an earthquake, ' + near + ' and ' + far + ' km away, on ' + q[0].replace('the old, cold crust', 'old, cold crust').replace('the hot crust', 'hot crust') + '. The S wave takes ' + fx(dt, 1) + ' s from the first station to the second. At ' + fx(f1, 1) + ' Hz its amplitude at the second station is ' + at(a1) + ' of that at the first, and at ' + fx(f2, 1) + ' Hz it is ' + at(a2) + '. The wave also grows weaker because it spreads, by the same factor at both frequencies. ' + law + 'What is the quality factor ' + tex('Q') + ' of the path, if it is the same at both frequencies? Answer to three significant figures.',
        answer: Q, sf: 3, unit: '', hints: ['Divide one ratio by the other. The spreading cancels, and only the difference in attenuation is left.', tex('\\ln\\dfrac{A_1}{A_2} = \\dfrac{\\pi (f_2 - f_1)\\,t}{Q}') + ', where ' + tex('A_1') + ' and ' + tex('A_2') + ' are the ratios at the two frequencies.'],
        why: tex('\\ln(' + sg(a1, 3) + '/' + sg(a2, 3) + ') = ' + fx(ln, 4)) + ', so ' + tex('Q = \\dfrac{\\pi \\times (' + fx(f2, 1) + ' - ' + fx(f1, 1) + ') \\times ' + fx(dt, 1) + '}{' + fx(ln, 4) + '} = ' + g3Txt(Q).replace(/,/g, '{,}')) + '. The ratio at ' + fx(f1, 1) + ' Hz alone, with the spreading forgotten, would give a ' + tex('Q') + ' of only ' + Number(alone.toPrecision(2)) + '.',
        meta: { kind: kind, py: 'math.pi * ' + dt + ' / earth.linear_fit([' + f1 + ', ' + f2 + '], [-math.log(' + a1 + '), -math.log(' + a2 + ')])["slope"]' } });
    }
    if (kind === 'layer by layer') {
      const L = [['Loose sediment', r.step(0.04, 0.3, 0.01), r.step(0.25, 0.6, 0.05), r.step(12, 40, 1)], ['Sedimentary rock', r.step(1, 4.5, 0.1), r.step(1.5, 2.6, 0.1), r.step(50, 130, 5)], ['Granite', r.step(7, 16, 0.5), r.step(3.3, 3.6, 0.1), r.step(300, 800, 20)]].map(function (q) { return { n: q[0], h: q[1], v: q[2], Q: q[3], s: 1000 * q[1] / q[2] / q[3] }; }), f = r.pick([2, 3, 4, 5, 6, 8]), sum = E().sum(L.map(function (q) { return q.s; })), A = 100 * Math.exp(-pi * f * sum / 1000), most = L.slice().sort(function (a, b) { return b.s - a.s; })[0], share = 100 * most.s / sum;
      if (L[0].v < 0.2 + L[0].h || A < 12 || A > 85 || share < 38 || L.some(function (q) { return q.s < 2; })) again();
      const t1 = L.map(function (q) { return roundTo(q.s, 1); }), sum1 = roundTo(E().sum(t1), 1);
      if (Math.abs(100 * Math.exp(-pi * f * sum1 / 1000) - A) > 0.45) again();
      return tb({ prompt: 'S waves from a small earthquake come straight up through three layers under an invented site. ' + law + 'On a path through several layers the exponent is ' + tex('\\pi f') + ' times the sum of ' + tex('t/Q') + ' over the layers. Fill in ' + tex('t/Q') + ' for each layer in milliseconds, to one decimal place, and the share of the amplitude that is left at ' + f + ' Hz, to the nearest percent. Leave out the spreading and what the boundaries send back.',
        header: ['Layer', 'Thickness (km)', 'S speed (km/s)', tex('Q'), tex('t/Q') + ' (ms)'],
        rows: L.map(function (q, i) { return [q.n, fx(q.h, i ? 1 : 2), fx(q.v, i ? 1 : 2), String(q.Q), g3Cell(q.s, 1, 0.1)]; }).concat([['Share left at ' + f + ' Hz (%)', '', '', '', g3Cell(A, 0, 1 <= 0.01 * A ? 1 : 0.5)]]),
        hints: ['The time in a layer is its thickness divided by the speed. Divide it by the layer\'s own ' + tex('Q') + '.', 'Add the three values, turn milliseconds into seconds, and multiply by ' + tex('\\pi f') + ' for the exponent.'],
        why: L.map(function (q, i) { return q.n + ': ' + tex('\\dfrac{' + fx(q.h, i ? 1 : 2) + '}{' + fx(q.v, i ? 1 : 2) + ' \\times ' + q.Q + '}\\ \\mathrm{s} = ' + fx(q.s, 1)) + ' ms. '; }).join('') + 'The sum is ' + fx(sum1, 1) + ' ms, and ' + tex('e^{-\\pi \\times ' + f + ' \\times ' + sg(sum1 / 1000, 3) + '} = ' + fx(A / 100, 2)) + ', or ' + fx(A, 0) + '%. ' + (most.n === 'Loose sediment' ? 'The loose sediment is by far the thinnest layer and takes the most, ' + fx(share, 0) + '% of the exponent.' : 'The ' + most.n.toLowerCase() + ' takes the most, ' + fx(share, 0) + '% of the exponent' + (most.n === 'Granite' ? ', because it is so thick.' : ', though the granite is much thicker.')),
        meta: { kind: kind, py: '(lambda s: [1000 * x for x in s] + [100 * math.exp(-math.pi * ' + f + ' * sum(s))])([' + L.map(function (q) { return q.h + ' / ' + q.v + ' / ' + q.Q; }).join(', ') + '])' } });
    }
    if (kind === 'how long it rings') {
      const q = r.pick(g3Ring), T = r.step.apply(null, q[1]), Q = r.step.apply(null, q[4]), dT = q[2] === 'min' ? 0 : 1, planet = q[2] === 'min', decay = 'Its amplitude falls with time as ' + tex('e^{-\\pi t/(QT)}') + ', where ' + tex('T') + ' is the period. ';
      if (r.int(0, 1)) {
        const s = r.pick([['half', 2], ['a fifth', 5], ['a tenth', 10], ['a hundredth', 100]]), t = Q * T * q[3] * Math.log(s[1]) / pi / q[6];
        if (t < 8 || t > 400) again();
        g3Same(sg(Q * T * q[3] * roundTo(Math.log(s[1]), 4) / pi / q[6], 3), sg(t, 3));
        return num({ prompt: q[0] + fx(T, dT) + ' ' + q[2] + ' and a quality factor ' + tex('Q') + ' of ' + Q + '. ' + decay + 'How long does it take to fall to ' + s[0] + ' of what it was? Answer in ' + (planet ? 'hours' : 'seconds') + ' to three significant figures.',
          answer: t, sf: 3, unit: q[5], hints: ['Set the exponential equal to the share that is left, and take the natural logarithm.', tex('t = \\dfrac{QT\\,\\ln ' + s[1] + '}{\\pi}') + ', in the same unit as the period.'],
          why: tex('t = \\dfrac{' + Q + ' \\times ' + fx(T, dT) + ' \\times \\ln ' + s[1] + '}{\\pi} = \\dfrac{' + Q + ' \\times ' + fx(T, dT) + ' \\times ' + fx(Math.log(s[1]), 4) + '}{\\pi} = ' + (planet ? g3M(Number((t * q[6] / q[3]).toPrecision(4))) : sg(t, 3))) + ' ' + q[2] + (planet ? ', or ' + sg(t, 3) + ' hours' : '') + '. That is about ' + fx(t * q[6] / (T * q[3]), 0) + ' swings. A larger ' + tex('Q') + ' means less loss in each swing' + (planet ? ', and slow tones last longest.' : '.'),
          meta: { kind: kind, py: 'earth.solve(lambda t: math.exp(-math.pi * t * ' + q[6] + ' / (' + Q + ' * ' + T + ' * ' + q[3] + ')) - 1 / ' + s[1] + ', 0, 1e5)' } });
      }
      const a0 = r.int(12, 60), wait = planet ? r.int(6, 60) : r.step(10, 90, 5), a1 = roundTo(a0 * Math.exp(-pi * wait * q[6] / (Q * T * q[3])), 1), ln = Math.log(a0 / a1), Q1 = pi * wait * q[6] / (T * q[3] * ln);
      if (a1 < 1.5 || ln < 0.4 || ln > 2.6) again();
      g3Same(sg(pi * wait * q[6] / (T * q[3] * roundTo(ln, 4)), 3), sg(Q1, 3));
      return num({ prompt: q[0] + fx(T, dT) + ' ' + q[2] + '. ' + decay + 'Within ' + wait + ' ' + (planet ? 'hours' : 's') + ' the swing on ' + (planet ? 'the record of an instrument' : q[0].indexOf('building') > 0 ? 'the record of an instrument on its roof' : 'a seismogram') + ' falls from ' + a0 + ' to ' + fx(a1, 1) + ' mm. What is the quality factor ' + tex('Q') + '? Answer to three significant figures.',
        answer: Q1, sf: 3, unit: '', hints: ['The natural logarithm of the ratio of the two swings is the exponent.', tex('Q = \\dfrac{\\pi t}{T\\,\\ln(A_0/A)}') + ', with ' + tex('t') + ' and ' + tex('T') + ' in the same unit.'],
        why: tex('\\ln(' + a0 + '/' + fx(a1, 1) + ') = ' + fx(ln, 4)) + ', and ' + (planet ? wait + ' hours are ' + g3N(60 * wait) + ' min, ' : '') + 'so ' + tex('Q = \\dfrac{\\pi \\times ' + g3M(planet ? 60 * wait : wait) + '}{' + fx(T, dT) + ' \\times ' + fx(ln, 4) + '} = ' + sg(Q1, 3)) + '. In each swing the motion loses the share ' + tex('1 - e^{-2\\pi/Q}') + ' of its energy, here ' + sg(100 * (1 - Math.exp(-2 * pi / Q1)), 2) + '%.',
        meta: { kind: kind, py: 'math.pi * ' + wait + ' * ' + q[6] + ' / (' + T + ' * ' + q[3] + ') / (math.log(' + a0 + ') - math.log(' + a1 + '))' } });
    }
    // four waves: [frequency, seconds on the way, Q]: the right one; then the lowest frequency on a long lossy path, the shortest path at a high frequency, the highest Q on the longest path at a high frequency
    const S = [[r.step(1.5, 3, 0.5), r.int(40, 80), r.step(500, 800, 50)], [r.step(0.5, 1, 0.1), r.int(150, 260), r.step(90, 180, 10)], [r.step(8, 14, 1), r.int(12, 30), r.step(150, 300, 10)], [r.step(5, 8, 0.5), r.int(280, 420), r.step(1000, 1400, 50)]], left = S.map(function (s) { return 100 * Math.exp(-pi * s[0] * s[1] / s[2]); });
    if (left[0] < Math.max(left[1], left[2], left[3]) + 14 || Math.min(left[1], left[2], left[3]) < 0.1) again();
    const text = function (s) { return 'A frequency of ' + fx(s[0], 1) + ' Hz, ' + s[1] + ' s on the way, ' + tex('Q') + ' of ' + g3N(s[2]); };
    return mc(r, { prompt: 'Four seismic waves cross different invented regions. ' + law + 'Which wave keeps the largest share of its amplitude, apart from the spreading?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['A low frequency, a short path and a high ' + tex('Q') + ' all help. None of them decides alone.', 'Compare ' + tex('ft/Q') + ' for the four waves. The smallest value wins.'],
      why: 'The values of ' + tex('ft/Q') + ' are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s[0] * s[1] / s[2], 2); }).join(', ') + ' for the waves of ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s[0], 1); }).join(', ') + ' Hz, so ' + left.map(function (x, i) { return (i === 3 ? 'and ' : '') + (x < 9.5 ? sg(x, 2) : fx(x, 0)); }).join(', ') + '% of the amplitude is left. Neither the lowest frequency, nor the shortest path, nor the highest ' + tex('Q') + ' wins.',
      meta: { kind: kind } });
  };

  // Brune's model as S7 gives it: a = 0.37 V_S / f_c, stress drop = 7 M0 / (16 a^3)
  const g3Model = 'The rupture is taken as round, with a radius ' + tex('a = 0.37\\,V_\\mathrm{S}/f_\\mathrm{c}') + ', and the stress drop is ' + tex('\\Delta\\sigma = \\dfrac{7}{16}\\,\\dfrac{M_0}{a^3}') + '. ', g3Mw = tex('M_\\mathrm{w} = \\tfrac23(\\log_{10}M_0 - 9.1)');
  const g3Fc = function (M0, ds, v) { return 0.37 * v * Math.pow(16 * ds * 1e6 / (7 * M0), 1 / 3); }, g3Ds = function (M0, fc, v) { return 7 / 16 * M0 / Math.pow(0.37 * v / fc, 3) / 1e6; };          // Hz and MPa, from N m, m/s
  const g3Two = function (x) { return Number(x.toPrecision(2)); };
  const g3Where = [['in the hard rock of an invented shield', [3500, 3700, 50], [4, 18, 1]], ['on a well-worn fault in an invented region', [3200, 3500, 50], [1, 6, 0.5]], ['below an invented geothermal field', [2800, 3200, 50], [0.6, 5, 0.2]]];

  G['G3-09'] = function (r) {
    const kind = r.pick(['stress drop', 'corner frequency', 'moment from the spectrum', 'two earthquakes', 'largest stress drop']);
    const w = r.pick(g3Where), v = r.step.apply(null, w[1]), ds = r.step.apply(null, w[2]), vs = tex('V_\\mathrm{S} = ' + g3M(v)) + ' m/s';
    if (kind === 'stress drop') {
      const M0 = Number(Math.pow(10, 1.5 * r.step(2.6, 5.6, 0.1) + 9.1).toPrecision(2)), f0 = g3Fc(M0, ds, v), fc = f0 >= 10 ? Math.round(f0) : roundTo(f0, f0 < 1 ? 2 : 1), a = 0.37 * v / fc, x = g3Ds(M0, fc, v), a4 = g3Four(a);
      if (fc < 0.3 || fc > 40 || x < 0.4) again();
      g3Same(sg(7 / 16 * M0 / g3Four(Math.pow(a4, 3)) / 1e6, 2), sg(x, 2));
      return num({ prompt: 'A small earthquake ' + w[0] + ' had a moment ' + tex('M_0') + ' of ' + tex(tsg(M0, 2)) + ' N m. The spectrum of its S waves is flat at low frequencies and falls off above a corner frequency ' + tex('f_\\mathrm{c}') + ' of ' + String(fc) + ' Hz. ' + g3Model + 'Take ' + vs + '. What was the stress drop? Answer in MPa to two significant figures.',
        answer: x, sf: 2, unit: 'MPa', hints: ['Find the radius in meters first. A high corner frequency means a small rupture.', 'Cube the radius before you divide. 1 MPa is ' + tex('10^6') + ' Pa.'],
        why: tex('a = 0.37 \\times ' + g3M(v) + '/' + fc + ' = ' + g3S4(a)) + ' m and ' + tex('a^3 = ' + tsg(Math.pow(a4, 3), 4)) + ' m³, so ' + tex('\\Delta\\sigma = \\dfrac{7}{16} \\times \\dfrac{' + tsg(M0, 2) + '}{' + tsg(Math.pow(a4, 3), 4) + '} = ' + tsg(x * 1e6, 2)) + ' Pa, or ' + sg(x, 2) + ' MPa. The corner frequency enters as its cube: read 20% too high, it would make the stress drop 73% too large.',
        meta: { kind: kind, py: 'earth.solve(lambda s: 0.37 * ' + v + ' * (16 * s * 1e6 / (7 * ' + M0 + ')) ** (1 / 3) - ' + fc + ', 1e-4, 1e4)' } });
    }
    if (kind === 'corner frequency') {
      const m = r.step(2.4, 6.4, 0.1), M0 = Math.pow(10, 1.5 * m + 9.1), fc = g3Fc(M0, ds, v), m4 = g3Four(M0), a = Math.pow(7 * M0 / (16 * ds * 1e6), 1 / 3), a4 = g3Four(Math.pow(7 * m4 / (16 * ds * 1e6), 1 / 3));
      if (fc < 0.1 || fc > 45) again();
      g3Same(sg(0.37 * v / a4, 3), sg(fc, 3));
      return num({ prompt: 'Earthquakes ' + w[0].replace('on a well-worn fault', 'on one well-worn fault') + ' have a stress drop of about ' + ds + ' MPa, whatever their size. ' + g3Model + 'The moment ' + tex('M_0') + ' in N m follows from ' + g3Mw + '. Take ' + vs + '. Which corner frequency ' + tex('f_\\mathrm{c}') + ' should an earthquake of magnitude ' + fx(m, 1) + ' have there? Answer in Hz to three significant figures.',
        answer: fc, sf: 3, unit: 'Hz', hints: ['Work backward: from the magnitude to the moment, from the moment and the stress drop to the radius, and from the radius to the corner frequency.', tex('M_0 = 10^{1.5M_\\mathrm{w} + 9.1}') + ' and ' + tex('a = \\left(\\dfrac{7M_0}{16\\,\\Delta\\sigma}\\right)^{1/3}') + '.'],
        why: tex('M_0 = 10^{' + fx(1.5 * m + 9.1, 2) + '} = ' + tsg(M0, 4)) + ' N m, so ' + tex('a = \\left(\\dfrac{7 \\times ' + tsg(M0, 4) + '}{16 \\times ' + tsg(ds * 1e6, 2) + '}\\right)^{1/3} = ' + g3S4(a)) + ' m and ' + tex('f_\\mathrm{c} = 0.37 \\times ' + g3M(v) + '/' + g3S4(a).replace(/\\times/g, '\\times') + ' = ' + sg(fc, 3)) + ' Hz. ' + (fc > 12 ? 'An instrument must record faithfully well above this frequency to see the corner.' : 'With each step of magnitude, at the same stress drop, the corner frequency falls by a factor of ' + tex('10^{0.5}') + ', about 3.2.'),
        meta: { kind: kind, py: '0.37 * ' + v + ' / (7 * earth.moment_of(' + m + ') / (16 * ' + ds + 'e6)) ** (1 / 3)' } });
    }
    if (kind === 'moment from the spectrum') {
      const m = r.step(2, 4.6, 0.1), rho = r.pick([2600, 2700, 2800]), R = r.int(18, 140), M = Math.pow(10, 1.5 * m + 9.1), O = Number((M * 1.26 / (4 * Math.PI * rho * v * v * v * R * 1000)).toPrecision(3)), noisy = r.int(0, 1) === 1, fc = roundTo(g3Fc(M, ds, v), 1), f = noisy ? Math.max(1, Math.round(fc * r.step(1.4, 3, 0.2))) : 0;
      const seen = noisy ? Number((O / (1 + f * f / fc / fc)).toPrecision(3)) : O, O1 = noisy ? seen * (1 + f * f / (fc * fc)) : O, x = 4 * Math.PI * rho * v * v * v * R * 1000 * O1 / 1.26, o4 = g3Four(O1);
      if (fc < 0.8 || fc > 30 || f > 45) again();
      g3Same(tsg(4 * Math.PI * rho * v * v * v * R * 1000 * o4 / 1.26, 3), tsg(x, 3));
      return num({ prompt: 'A small earthquake ' + w[0] + ' is recorded ' + R + ' km from its focus. ' + (noisy ? 'Noise hides the low frequencies. At ' + f + ' Hz the displacement spectrum of the S waves is ' + tex(tsg(seen, 3)) + ' m s, and its corner frequency ' + tex('f_\\mathrm{c}') + ' is ' + fx(fc, 1) + ' Hz. In Brune\'s model the spectrum is ' + tex('\\dfrac{\\Omega_0}{1 + (f/f_\\mathrm{c})^2}') + ', with the flat level ' + tex('\\Omega_0') + ' at low frequencies. ' : 'At low frequencies the displacement spectrum of the S waves is flat, at a level ' + tex('\\Omega_0') + ' of ' + tex(tsg(O, 3)) + ' m s. ') + 'The moment follows from this level as ' + tex('M_0 = \\dfrac{4\\pi\\rho V_\\mathrm{S}^3R\\,\\Omega_0}{2 \\times 0.63}') + ', where ' + tex('R') + ' is the distance, the 2 stands for the doubling at the ground surface and 0.63 for the mean radiation of S waves. Take ' + tex('\\rho = ' + g3M(rho)) + ' kg/m³ and ' + vs + '. What was the moment? Answer in N m to three significant figures.' + g3Pow,
        answer: x, sf: 3, unit: 'N m', hints: [noisy ? 'Find the flat level first: how far has the spectrum fallen at ' + f + ' Hz?' : 'Everything is given. Watch the units: the distance is in kilometers.', 'Put the distance in meters, and cube the speed.'],
        why: (noisy ? tex('\\Omega_0 = ' + tsg(seen, 3) + ' \\times \\left(1 + (' + f + '/' + fx(fc, 1) + ')^2\\right) = ' + tsg(O1, 4)) + ' m s, and ' : '') + tex('M_0 = \\dfrac{4\\pi \\times ' + g3M(rho) + ' \\times ' + g3M(v) + '^3 \\times ' + g3M(R * 1000) + ' \\times ' + tsg(O1, noisy ? 4 : 3) + '}{1.26} = ' + tsg(x, 3)) + ' N m, a moment magnitude of ' + fx(E().momentMagnitude(x), 1) + '. ' + (noisy ? 'Taking the level at ' + f + ' Hz for the flat level would make the earthquake look smaller, with a magnitude of ' + fx(E().momentMagnitude(x * seen / O1), 1) + '.' : 'The low frequencies carry the size of the earthquake, and the corner frequency tells how large a patch it broke.'),
        meta: { kind: kind, py: '4 * math.pi * ' + rho + ' * ' + v + ' ** 3 * ' + R + 'e3 * ' + seen + (noisy ? ' * (' + fc + ' ** 2 + ' + f + ' ** 2) / ' + fc + ' ** 2' : '') + ' / 1.26' } });
    }
    if (kind === 'two earthquakes') {
      const m = [r.step(2.8, 3.8, 0.1), r.step(4.4, 5.6, 0.1)], d = [r.step(1.5, 14, 0.5), r.step(1.5, 14, 0.5)], q = r.shuffle([0, 1]).map(function (i) { const M0 = g3Two(Math.pow(10, 1.5 * m[i] + 9.1)), f0 = g3Fc(M0, d[i], v), fc = f0 >= 10 ? Math.round(f0) : roundTo(f0, f0 < 1 ? 2 : 1); return { M0: M0, fc: fc, a: 0.37 * v / fc, ds: g3Ds(M0, fc, v) }; });
      const small = q[0].M0 < q[1].M0 ? 0 : 1, k = q[1 - small].ds / q[small].ds;
      if (q.some(function (e) { return e.ds < 1; }) || k > 0.8 && k < 1.25) again();
      return tb({ prompt: 'Two earthquakes ' + w[0] + ' have been measured. ' + g3Model + 'Take ' + vs + ' for both. Fill in the radii to the nearest meter and the stress drops in MPa to one decimal place. Carry the unrounded radius into the last column.',
        header: ['Earthquake', tex('M_0') + ' (N m)', tex('f_\\mathrm{c}') + ' (Hz)', tex('a') + ' (m)', tex('\\Delta\\sigma') + ' (MPa)'],
        rows: q.map(function (e, i) { return [i ? 'Second' : 'First', tex(tsg(e.M0, 2)), String(e.fc), g3Cell(e.a, 0, 1 <= 0.01 * e.a ? 1 : 0.5), g3Cell(e.ds, 1, 0.1)]; }),
        hints: ['Find each radius in meters first.', 'Cube the radius, and turn pascals into megapascals at the end.'],
        why: q.map(function (e, i) { return (i ? 'Second: ' : 'First: ') + tex('a = 0.37 \\times ' + g3M(v) + '/' + e.fc + ' = ' + g3S4(e.a)) + ' m and ' + tex('\\Delta\\sigma = \\dfrac{7}{16} \\times \\dfrac{' + tsg(e.M0, 2) + '}{(' + g3S4(e.a) + ')^3} = ' + tsg(e.ds * 1e6, 3)) + ' Pa, or ' + fx(e.ds, 1) + ' MPa. '; }).join('') + 'The larger earthquake has the lower corner frequency because its patch is larger, and yet it has the ' + (k > 1 ? 'higher' : 'lower') + ' stress drop. Between small and large earthquakes the stress drop shows no steady trend.',
        meta: { kind: kind, py: '[x for M, f in (' + q.map(function (e) { return '(' + e.M0 + ', ' + e.fc + ')'; }).join(', ') + ') for x in (0.37 * ' + v + ' / f, M / (16 / 7 * (0.37 * ' + v + ' / f) ** 3) / 1e6)]' } });
    }
    // four earthquakes made from a magnitude and a stress drop: the right one; then the largest, the one with the highest corner frequency, one much like the first with a low stress drop
    const S = [[r.step(4.2, 5.2, 0.1), r.int(14, 26)], [r.step(6, 6.8, 0.1), r.step(2, 5, 0.5)], [r.step(2.6, 3.4, 0.1), r.step(1.5, 4, 0.5)], [r.step(4, 5.2, 0.1), r.step(0.8, 2, 0.2)]].map(function (s) { const M0 = Math.pow(10, 1.5 * s[0] + 9.1), fc = g3Two(g3Fc(M0, s[1], 3400)); return { m: s[0], fc: fc, ds: g3Ds(M0, fc, 3400) }; });
    if (S[0].ds < 2.4 * Math.max(S[1].ds, S[2].ds, S[3].ds) || S[2].fc < 1.4 * S[0].fc || S[0].m === S[3].m) again();
    const text = function (s) { return 'Magnitude ' + fx(s.m, 1) + ', with a corner frequency of ' + s.fc + ' Hz'; };
    return mc(r, { prompt: 'Four earthquakes in one invented region have these moment magnitudes and corner frequencies. ' + g3Model + 'The S speed is the same for all, and ' + g3Mw + ' with ' + tex('M_0') + ' in N m. Which earthquake had the largest stress drop?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['How does the stress drop depend on the moment and on the corner frequency? The S speed cancels in a comparison.', 'It goes with ' + tex('M_0f_\\mathrm{c}^3') + ', so compare ' + tex('1.5M_\\mathrm{w} + 3\\log_{10}f_\\mathrm{c}') + '.'],
      why: 'The stress drop goes with ' + tex('M_0f_\\mathrm{c}^3') + '. The sums ' + tex('1.5M_\\mathrm{w} + 3\\log_{10}f_\\mathrm{c}') + ' are ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(1.5 * s.m + 3 * Math.log10(s.fc), 2); }).join(', ') + ' for the magnitudes ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(s.m, 1); }).join(', ') + '. For an S speed of 3,400 m/s that is ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + sg(s.ds, 2); }).join(', ') + ' MPa. The largest earthquake broke a large patch, and the one with the highest corner frequency was simply small.',
      meta: { kind: kind } });
  };
