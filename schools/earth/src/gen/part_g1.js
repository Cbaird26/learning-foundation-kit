  // ---------------------------------------------------------------------------------------------------------------------
  // G1, geophysical fluid dynamics: adjustment to geostrophic balance, stationary Rossby waves that climb or fade
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them; f, beta, L_d and N are the letters of A2 and A3
  const g1Om = tex('\\Omega = 7.292\\times10^{-5}\\ \\mathrm{s^{-1}}'), g1Grav = tex('g = 9.81\\ \\mathrm{m/s^2}');
  const g1f = function (lat) { return 2 * 7.292e-5 * Math.sin(E().rad(Math.abs(lat))); };
  const g1N = function (x) { return x.toLocaleString('en-US'); };
  const g1M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const g1Four = function (x) { return Number(x.toPrecision(4)); };
  const g1Txt = function (x) { return x >= 999.5 ? g1N(Number(x.toPrecision(3))) : sg(x, 3); };          // three figures in text: 1,920 and not a power of ten
  const g1Tex = function (x) { return g1Txt(x).replace(/,/g, '{,}'); };
  const g1Lat = function (lat) { return Math.abs(lat) + '° ' + (lat < 0 ? 'S' : 'N'); };
  const g1F4 = function (x) { return fx(x * 1e4, 2) + '\\times10^{-4}'; };                                   // f as the prompts print it: 1.08 x 10^-4
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const g1Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const g1Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  G['G1-02'] = function (r) {
    const kind = r.pick(['deformation radius', 'beside the step', 'energy of the step', 'share left', 'most left']);
    if (kind === 'deformation radius') {
      const v = r.pick(['shelf', 'ocean', 'warm', 'warm', 'tank']);
      const hint = 'The deformation radius is the distance that long gravity waves run in the time ' + tex('1/f') + '. How fast do they run here?';
      if (v === 'tank') {
        const T = r.step(4, 14, 0.5), h = r.step(4, 12, 0.5), p = r.step(1, 4, 0.5), f = 4 * Math.PI / T, gr = 9.81 * p / 100, L = 100 * Math.sqrt(gr * h / 100) / f;
        if (L < 2.5 || L > 14) again();
        g1Same(sg(100 * Math.sqrt(g1Four(gr) * h / 100) / g1Four(f), 3), sg(L, 3));
        return num({ prompt: 'In a laboratory tank 1 m across, a layer of fresh water ' + fx(h, 1) + ' cm deep floats on a much deeper layer of salt water that is ' + fx(p, 1) + '% denser. The tank turns steadily, once every ' + fx(T, 1) + ' s, and in it ' + tex('f') + ' is twice the rate of turning in radians per second. For motions of the boundary between the layers, gravity acts at the reduced strength ' + tex('g\' = g\\,\\Delta\\rho/\\rho') + '. Use ' + g1Grav + '. What is the deformation radius of the upper layer? Answer in cm to three significant figures.',
          answer: L, sf: 3, unit: 'cm', hints: [hint, tex('L_\\mathrm{d} = \\sqrt{g\'H}/f') + ', with ' + tex('f = 2 \\times 2\\pi') + ' divided by the time of one turn.'],
          why: tex('f = 4\\pi/' + fx(T, 1) + ' = ' + sg(f, 4)) + ' s⁻¹ and ' + tex('g\' = 9.81 \\times ' + sg(p / 100, 2) + ' = ' + sg(gr, 4)) + ' m/s², so ' + tex('L_\\mathrm{d} = \\dfrac{\\sqrt{' + sg(gr, 4) + ' \\times ' + String(h / 100) + '}}{' + sg(f, 4) + '} = ' + sg(L / 100, 3)) + ' m, or ' + sg(L, 3) + ' cm. Eddies in the tank will have about this size, so it has room for several of them.',
          meta: { kind: kind, py: '100 * (9.81 * ' + p + ' * ' + h + ') ** 0.5 / 100 * ' + T + ' / (4 * math.pi)' } });
      }
      if (v === 'warm') {
        const H = r.step(80, 400, 10), d = r.step(1.5, 4, 0.1), lat = r.pick([1, -1]) * r.int(15, 55), f = g1f(lat), gr = 9.81 * d / 1025, L = Math.sqrt(gr * H) / f / 1000;
        g1Same(g1Txt(Math.sqrt(g1Four(gr) * H) / g1Four(f) / 1000), g1Txt(L));
        return num({ prompt: 'The top ' + H + ' m of an invented ocean near ' + g1Lat(lat) + ' are warm, and the deep water below is denser by ' + fx(d, 1) + ' kg/m³. For slow motions of the boundary between them, gravity acts at the reduced strength ' + tex('g\' = g\\,\\Delta\\rho/\\rho') + ', with ' + tex('\\rho = 1{,}025') + ' kg/m³. Use ' + g1Grav + ' and ' + g1Om + '. What is the deformation radius of the warm layer? Answer in km to three significant figures.',
          answer: L, sf: 3, unit: 'km', hints: [hint, tex('L_\\mathrm{d} = \\sqrt{g\'H}/|f|') + ', with ' + tex('f = 2\\Omega\\sin\\varphi') + ' at the latitude ' + tex('\\varphi') + '.'],
          why: tex('g\' = 9.81 \\times \\dfrac{' + fx(d, 1) + '}{1{,}025} = ' + sg(gr, 4)) + ' m/s² and ' + tex('|f| = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(f, 4)) + ' s⁻¹, so ' + tex('L_\\mathrm{d} = \\dfrac{\\sqrt{' + sg(gr, 4) + ' \\times ' + H + '}}{' + tsg(f, 4) + '} = ' + g1Tex(1000 * L)) + ' m, or ' + g1Txt(L) + ' km. The eddies of the ocean have sizes of this order. In a sea 4,000 m deep, with the full ' + tex('g') + ' and the full depth, the radius would be about ' + 10 * Math.round(Math.sqrt(9.81 * 4000 / (gr * H)) / 10) + ' times as large.',
          meta: { kind: kind, py: 'earth.deformation_radius((9.81 * ' + d + ' / 1025 / ' + H + ') ** 0.5, ' + H + ', ' + lat + ')' } });
      }
      const sea = v === 'shelf', H = sea ? r.step(40, 150, 5) : r.step(2600, 5400, 100), lat = r.pick([1, -1]) * (sea ? r.int(32, 62) : r.int(20, 58)), f = g1f(lat), L = Math.sqrt(9.81 * H) / f / 1000;
      g1Same(g1Txt(Math.sqrt(9.81 * H) / g1Four(f) / 1000), g1Txt(L));
      return num({ prompt: (sea ? 'An invented shelf sea near ' + g1Lat(lat) + ' is ' + H + ' m deep, and storms keep its water at the same density from top to bottom.' : 'An invented ocean near ' + g1Lat(lat) + ' is ' + g1N(H) + ' m deep. Treat its water as a single layer of uniform density.') + ' Use ' + g1Grav + ' and ' + g1Om + '. What is its deformation radius? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: [hint, tex('L_\\mathrm{d} = \\sqrt{gH}/|f|') + ', with ' + tex('f = 2\\Omega\\sin\\varphi') + ' at the latitude ' + tex('\\varphi') + '.'],
        why: tex('|f| = 2\\Omega\\sin ' + Math.abs(lat) + '^\\circ = ' + tsg(f, 4)) + ' s⁻¹, so ' + tex('L_\\mathrm{d} = \\dfrac{\\sqrt{9.81 \\times ' + g1M(H) + '}}{' + tsg(f, 4) + '} = ' + tsg(1000 * L, 3)) + ' m, or ' + g1Txt(L) + ' km. ' + (sea ? 'A mound of water much wider than this keeps its height, and a current grows to balance it. A much narrower one runs off as waves.' : 'That is a good part of the width of an ocean, so for motions of the whole depth nearly every mound of water is narrow and runs off as waves.'),
        meta: { kind: kind, py: 'earth.deformation_radius((9.81 / ' + H + ') ** 0.5, ' + H + ', ' + lat + ')' } });
    }
    if (kind === 'beside the step') {
      const H = r.step(40, 150, 5), f = r.step(0.8, 1.3, 0.01) * 1e-4, fs = tex('f = ' + g1F4(f)) + ' s⁻¹', c = Math.sqrt(9.81 * H), L = c / f / 1000, s = r.step(30, 120, 10), ten = function (x) { return 10 * Math.round(x / 10); };
      if (r.int(0, 1)) {
        const x = r.int(0, 3) ? ten(L * r.step(0.2, 1.6, 0.1)) : 0, top = 100 * s / 200 * Math.sqrt(9.81 / H), v = top * Math.exp(-x / L), t4 = g1Four(100 * 9.81 * s / 200 / (f * 1000 * g1Four(L))), e4 = roundTo(Math.exp(-x / g1Four(L)), 4);
        if (v < 2 || x > 700) again();
        g1Same(sg(t4 * e4, 3), sg(v, 3));
        return num({ prompt: 'The water of an invented shelf sea ' + H + ' m deep is at rest, but its surface stands ' + s + ' cm higher on one side of a straight line than on the other. Then it is let go. When the waves have left, the water is in geostrophic balance, and on each side of the line the surface lies ' + tex('\\eta_0(1 - e^{-x/L_\\mathrm{d}})') + ' above or below its mean level. Here ' + tex('\\eta_0') + ' is half of the step, ' + tex('x') + ' the distance from the line and ' + tex('L_\\mathrm{d} = \\sqrt{gH}/f') + '. Use ' + g1Grav + ' and ' + fs + '. How fast is the current ' + (x ? 'along the line at a distance of ' + x + ' km from it' : 'right at the line') + '? Answer in cm/s to three significant figures.',
          answer: v, sf: 3, unit: 'cm/s', hints: ['In geostrophic balance the slope of the surface sets the current: ' + tex('v = \\dfrac{g}{f}\\,\\dfrac{d\\eta}{dx}') + '.', 'The slope is ' + tex('\\dfrac{\\eta_0}{L_\\mathrm{d}}\\,e^{-x/L_\\mathrm{d}}') + '. Keep four figures of ' + tex('L_\\mathrm{d}') + '.'],
          why: tex('L_\\mathrm{d} = \\dfrac{\\sqrt{9.81 \\times ' + H + '}}{' + g1F4(f) + '} = ' + tsg(1000 * L, 4)) + ' m, so ' + tex('v = \\dfrac{9.81 \\times ' + fx(s / 200, 2) + '}{' + g1F4(f) + ' \\times ' + tsg(1000 * L, 4) + '}' + (x ? ' \\times e^{-' + x + '/' + sg(L, 4) + '} = ' + sg(t4 / 100, 4) + ' \\times ' + fx(e4, 4) : '') + ' = ' + sg(v / 100, 3)) + ' m/s, or ' + sg(v, 3) + ' cm/s. ' + (x ? 'At the line itself ' + tex('f') + ' cancels, and the current is ' + tex('\\eta_0\\sqrt{g/H}') + ', or ' + sg(top, 3) + ' cm/s, at any latitude.' : 'Written out, this is ' + tex('\\eta_0\\sqrt{g/H}') + ': the Coriolis parameter cancels. Faster rotation makes the current narrower, not stronger.'),
          meta: { kind: kind, py: s + ' / 2 * (9.81 / ' + H + ') ** 0.5 * math.exp(-' + x + 'e3 * ' + fx(f * 1e4, 2) + 'e-4 / (9.81 * ' + H + ') ** 0.5)' } });
      }
      const x1 = r.step(10, 80, 10), x2 = x1 + ten(L * r.step(0.45, 1.3, 0.05)), at = function (x) { return roundTo(100 * s / 200 * Math.sqrt(9.81 / H) * Math.exp(-x / L), 1); }, v1 = at(x1), v2 = at(x2), ln = Math.log(v1 / v2), R = (x2 - x1) / ln, D = Math.pow(f * 1000 * R, 2) / 9.81;
      if (v2 < 2.5 || v1 - v2 < 1.5 || D < 30 || D > 180 || sg(D, 2).length < 2) again();
      g1Same(sg(Math.pow(f * 1000 * g1Four((x2 - x1) / roundTo(ln, 4)), 2) / 9.81, 2), sg(D, 2));
      return num({ prompt: r.pick(['A storm had piled up the water on one side of an invented shelf sea.', 'The wind had pressed the surface of an invented shelf sea down on one side of a straight line.']) + ' The waves have left, and a steady current in geostrophic balance runs where the step in the surface was. Two current meters on the same side of it, ' + x1 + ' km and ' + x2 + ' km away, measure ' + fx(v1, 1) + ' cm/s and ' + fx(v2, 1) + ' cm/s along the old step. Such a current dies out with the distance ' + tex('x') + ' as ' + tex('e^{-x/L_\\mathrm{d}}') + ', where ' + tex('L_\\mathrm{d} = \\sqrt{gH}/f') + '. Use ' + g1Grav + ' and ' + fs + '. How deep is the sea? Answer in meters to two significant figures.',
        answer: D, sf: 2, unit: 'm', hints: ['The ratio of the two speeds gives the deformation radius. The height of the step is not needed.', tex('\\ln(v_1/v_2) = (x_2 - x_1)/L_\\mathrm{d}') + '. Then solve ' + tex('L_\\mathrm{d} = \\sqrt{gH}/f') + ' for ' + tex('H') + '.'],
        why: tex('L_\\mathrm{d} = \\dfrac{' + (x2 - x1) + '}{\\ln(' + fx(v1, 1) + '/' + fx(v2, 1) + ')} = \\dfrac{' + (x2 - x1) + '}{' + fx(ln, 4) + '} = ' + sg(R, 4)) + ' km, so ' + tex('H = \\dfrac{(fL_\\mathrm{d})^2}{g} = \\dfrac{(' + g1F4(f) + ' \\times ' + tsg(1000 * R, 4) + ')^2}{9.81} = ' + Number(D.toPrecision(2))) + ' m. The depth goes with the square of the radius, so an error of 5% in the radius is one of 10% in the depth.',
        meta: { kind: kind, py: '(' + fx(f * 1e4, 2) + 'e-4 * 1000 * (' + x2 + ' - ' + x1 + ') / math.log(' + v1 + ' / ' + v2 + ')) ** 2 / 9.81' } });
    }
    if (kind === 'energy of the step') {
      const s = r.step(40, 100, 10), e0 = s / 200, seas = r.shuffle([['Shelf sea', r.step(40, 150, 5)], [r.pick(['Open ocean', 'Deep basin']), r.step(2600, 5400, 100)]]).map(function (q) {
        const f = r.step(0.75, 1.3, 0.01) * 1e-4, L = Math.sqrt(9.81 * q[1]) / f, left = 0.5 * 1025 * 9.81 * e0 * e0 * L / 1e6; return { n: q[0], H: q[1], f: f, L: L / 1000, left: left };
      }), u = g1Four(0.5 * 1025 * 9.81 * e0 * e0), tol = function (v) { return v >= 100 ? 1 : 0; };
      return tb({ prompt: 'In two invented seas the water is at rest, but the surface stands ' + s + ' cm higher on one side of a straight line than on the other. Then it is let go. It settles into a balanced current along the line, and on each side the surface ends ' + tex('\\eta_0(1 - e^{-x/L_\\mathrm{d}})') + ' above or below its mean level. Here ' + tex('\\eta_0') + ' is half of the step, ' + tex('x') + ' the distance from the line and ' + tex('L_\\mathrm{d} = \\sqrt{gH}/f') + '. A surface at the height ' + tex('\\eta') + ' holds the potential energy ' + tex('\\tfrac12\\rho g\\eta^2') + ' on each square meter. Use ' + tex('\\rho = 1{,}025') + ' kg/m³ and ' + g1Grav + '. For each meter of the line, how much energy is left as the motion of the current, and how much have waves carried off? Fill in all blanks to the nearest whole number, with energies in megajoules (' + tex('10^6') + ' J) per meter. Carry unrounded values from one column to the next.',
        header: ['Sea', 'Depth (m)', tex('f') + ' (s⁻¹)', tex('L_\\mathrm{d}') + ' (km)', 'Left in the current (MJ/m)', 'Carried off (MJ/m)'],
        rows: seas.map(function (q) { return [q.n, g1N(q.H), tex(g1F4(q.f)), g1Cell(q.L, 0, tol(q.L)), g1Cell(q.left, 0, tol(q.left)), g1Cell(2 * q.left, 0, tol(2 * q.left))]; }),
        hints: ['Potential energy is set free wherever the surface has moved back toward its mean level. Add up ' + tex('\\tfrac12\\rho g(\\eta_0^2 - \\eta^2)') + ' over ' + tex('x') + ' on both sides of the line.', 'The sum is ' + tex('\\tfrac32\\rho g\\eta_0^2L_\\mathrm{d}') + '. The current keeps one third of it as kinetic energy, and waves carry off the rest.'],
        why: 'The step sets free ' + tex('\\tfrac32\\rho g\\eta_0^2L_\\mathrm{d}') + ' per meter, and the current keeps ' + tex('\\tfrac12\\rho g\\eta_0^2L_\\mathrm{d}') + '. With ' + tex('\\eta_0 = ' + fx(e0, 2)) + ' m, ' + tex('\\tfrac12\\rho g\\eta_0^2 = ' + (u >= 1000 ? g1M(g1Four(u)) : sg(u, 4))) + ' J/m². ' + seas.map(function (q) { return q.n + ': ' + tex('L_\\mathrm{d} = \\sqrt{9.81 \\times ' + g1M(q.H) + '}/(' + g1F4(q.f) + ') = ' + tsg(1000 * q.L, 4)) + ' m, so ' + g1N(roundTo(q.left, 0)) + ' MJ/m stay and ' + g1N(roundTo(2 * q.left, 0)) + ' MJ/m leave.'; }).join(' ') + ' Everywhere one third of the energy set free stays. The deeper sea sets more of it free because its radius is larger.',
        meta: { kind: kind, py: '[v for H, f in (' + seas.map(function (q) { return '(' + q.H + ', ' + fx(q.f * 1e4, 2) + 'e-4)'; }).join(', ') + ') for L in ((9.81 * H) ** 0.5 / f,) for v in (L / 1000, 1025 * H * (9.81 * ' + e0 + ' / f / L) ** 2 * L / 2e6, 1025 * 9.81 * ' + e0 + ' ** 2 * L / 1e6)]' } });
    }
    // a wavy surface at rest: potential vorticity shrinks its height by 1/(1 + K^2), K = k L_d, and 1/(1 + K^2) of the energy stays
    const share = function (lam, c, f) { return 1 / (1 + Math.pow(2 * Math.PI * c / f / (1000 * lam), 2)); };
    if (kind === 'share left') {
      const warm = r.int(0, 1) === 1, c = warm ? r.step(1.6, 3.4, 0.1) : r.step(9, 20, 0.5), f = r.step(warm ? 0.5 : 0.8, 1.3, 0.01) * 1e-4, L = c / f / 1000, lam = 10 * Math.round(2 * Math.PI * L / r.step(0.4, 2.2, 0.05) / 10), K = 2 * Math.PI * L / lam, q = 100 * share(lam, c, f);
      const start = (warm ? 'In an invented ocean the boundary between the warm upper layer and the deep water is wavy, ' : 'Over an invented plain the top of a layer of cold air is wavy, ') , speed = 'Long waves on this boundary travel at ' + tex('c = ' + fx(c, 1)) + ' m/s, and ' + tex('f = ' + g1F4(f)) + ' s⁻¹. ';
      const law = 'Each column keeps its potential vorticity while the pattern settles into geostrophic balance, so its crests end at ' + tex('\\dfrac{1}{1 + k^2L_\\mathrm{d}^2}') + ' of their height, with ' + tex('k = 2\\pi') + ' divided by the wavelength and ' + tex('L_\\mathrm{d} = c/f') + '. ';
      if (lam < (warm ? 60 : 300) || lam > (warm ? 700 : 3000)) again();
      const hints = ['The potential energy goes with the square of the height. The balanced flow adds kinetic energy to what is left of it.', 'In a balanced flow of this shape the kinetic energy is ' + tex('k^2L_\\mathrm{d}^2') + ' times the potential energy. The two together are ' + tex('\\dfrac{1}{1 + k^2L_\\mathrm{d}^2}') + ' of the energy at the start.'];
      if (r.int(0, 2)) {
        const K2 = roundTo(Math.pow(2 * Math.PI * g1Four(L) / lam, 2), 4);
        g1Same(fx(100 / (1 + K2), 0), fx(q, 0));
        return num({ prompt: start + 'with ' + g1N(lam) + ' km from crest to crest, and the ' + (warm ? 'water' : 'air') + ' is at rest. ' + speed + law + 'What percentage of the energy at the start is left in the end, as potential and kinetic energy together? Answer to the nearest whole number.',
          answer: q, dp: 0, unit: '%', hints: hints,
          why: tex('L_\\mathrm{d} = ' + sg(L, 4)) + ' km and ' + tex('k^2L_\\mathrm{d}^2 = (2\\pi \\times ' + sg(L, 4) + '/' + g1M(lam) + ')^2 = ' + fx(K2, 4)) + '. The potential energy falls to ' + tex('1/' + fx(1 + K2, 4) + '^2') + ' of what it was, and the kinetic energy is ' + fx(K2, 2) + ' times that. Together they are ' + tex('1/' + fx(1 + K2, 4) + ' = ' + fx(1 / (1 + K2), 3)) + ', or ' + fx(q, 0) + '%. ' + (q > 50 ? 'The pattern is wide compared with ' + tex('L_\\mathrm{d}') + ', so it keeps most of its height and its energy.' : 'The pattern is narrow compared with ' + tex('L_\\mathrm{d}') + ', so waves flatten it and carry most of the energy away.'),
          meta: { kind: kind, py: '100 / (1 + (2 * math.pi * earth.deformation_radius(' + fx(c, 1) + ', 1.0, math.degrees(math.asin(' + fx(f * 1e4, 2) + 'e-4 / (2 * earth.OMEGA)))) / ' + lam + ') ** 2)' } });
      }
      const p = r.pick([20, 25, 40, 60, 75, 80, 90]), need = 2 * Math.PI * L / Math.sqrt(100 / p - 1), rt = g1Four(Math.sqrt(100 / p - 1));
      if (need < (warm ? 60 : 300) || need > (warm ? 700 : 3500)) again();
      g1Same(g1Txt(2 * Math.PI * g1Four(L) / rt), g1Txt(need));
      return num({ prompt: start + 'and the ' + (warm ? 'water' : 'air') + ' is at rest. ' + speed + law + 'How far apart must the crests be if ' + p + '% of the energy at the start is to be left in the end, as potential and kinetic energy together? Answer in km to three significant figures.',
        answer: need, sf: 3, unit: 'km', hints: hints,
        why: 'The share left is ' + tex('1/(1 + k^2L_\\mathrm{d}^2) = ' + fx(p / 100, 2)) + ', so ' + tex('kL_\\mathrm{d} = \\sqrt{1/' + fx(p / 100, 2) + ' - 1} = ' + sg(rt, 4)) + '. With ' + tex('L_\\mathrm{d} = ' + sg(L, 4)) + ' km the wavelength is ' + tex('2\\pi \\times ' + sg(L, 4) + '/' + sg(rt, 4) + ' = ' + g1Tex(need)) + ' km. At ' + tex('2\\pi L_\\mathrm{d}') + ', here ' + g1Txt(2 * Math.PI * L) + ' km, exactly half of the energy stays.',
        meta: { kind: kind, py: 'earth.solve(lambda x: 1 / (1 + (2 * math.pi * ' + fx(c, 1) + ' / (' + fx(f * 1e4, 2) + 'e-4 * 1000 * x)) ** 2) - ' + p / 100 + ', 1, 1e5)' } });
    }
    // four wavy layers: the right one is widest measured in its own radius; then the longest wave with the fastest signal, the largest f with a short wave, the slowest signal with a small f
    const S = [[r.step(240, 420, 20), r.step(1.8, 2.4, 0.1), r.step(0.9, 1.1, 0.05)], [r.step(460, 620, 20), r.step(3, 3.6, 0.1), r.step(0.4, 0.6, 0.05)], [r.step(80, 150, 10), r.step(2, 2.8, 0.1), r.step(1.2, 1.35, 0.05)], [r.step(100, 200, 10), r.step(1.2, 1.6, 0.1), r.step(0.4, 0.6, 0.05)]];
    const P = S.map(function (q) { return 100 * share(q[0], q[1], q[2] * 1e-4); });
    if (P[0] - Math.max(P[1], P[2], P[3]) < 12) again();
    const text = function (q) { return 'Crests ' + q[0] + ' km apart, with ' + tex('c = ' + fx(q[1], 1)) + ' m/s and ' + tex('f = ' + fx(q[2], 2) + '\\times10^{-4}') + ' s⁻¹'; };
    return mc(r, { prompt: 'In four invented oceans the boundary between the warm layer and the deep water is wavy, and the water is at rest. It is let go and settles into geostrophic balance, and waves carry part of the energy away. Here ' + tex('c') + ' is the speed of long waves on the boundary. Which ocean keeps the largest share of the energy it started with?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['What counts is the width of the pattern compared with the deformation radius ' + tex('L_\\mathrm{d} = c/f') + '. Wide patterns keep their height, and narrow ones run off as waves.', 'Divide each wavelength by ' + tex('c/f') + '. The share that stays is ' + tex('\\dfrac{1}{1 + k^2L_\\mathrm{d}^2}') + ', with ' + tex('k = 2\\pi') + ' divided by the wavelength.'],
      why: 'The radii ' + tex('c/f') + ' are ' + S.map(function (q, i) { return (i === 3 ? 'and ' : '') + sg(q[1] / q[2] * 10, 2); }).join(', ') + ' km for the crests ' + S.map(function (q, i) { return (i === 3 ? 'and ' : '') + q[0]; }).join(', ') + ' km apart, so ' + P.map(function (x, i) { return (i === 3 ? 'and ' : '') + fx(x, 0); }).join(', ') + '% of the energy stays. The longest pattern does not win, because its ocean also has the largest radius.',
      meta: { kind: kind } });
  };

  // a circle of latitude with the numbers that belong to it, each rounded as it is printed
  const g1Place = function (r) {
    const lat = r.int(50, 68), f = Number(g1f(lat).toPrecision(3)), b = Number((2 * 7.292e-5 * Math.cos(E().rad(lat)) / 6.371e6).toPrecision(3)), C = 100 * Math.round(2 * Math.PI * 6371 * Math.cos(E().rad(lat)) / 100);
    const N = r.pick([0.018, 0.019, 0.02, 0.021, 0.022]), H = r.pick([6.5, 7, 7.5]), Ly = r.step(9000, 16000, 500), l2 = Math.pow(2 * Math.PI / (1000 * Ly), 2), h2 = f * f / (4 * N * N * H * H * 1e6);
    const k2 = function (n) { return Math.pow(2 * Math.PI * n / (1000 * C), 2); }, u = function (n) { return b / (k2(n) + l2 + h2); };
    return { lat: lat, f: f, b: b, C: C, N: N, H: H, Ly: Ly, l2: l2, h2: h2, k2: k2, u: u,
      text: 'At ' + lat + '° N ' + tex('f = ' + tsg(f, 3)) + ' s⁻¹, ' + tex('\\beta = ' + tsg(b, 3)) + ' m⁻¹ s⁻¹, and the circle of latitude is ' + g1N(C) + ' km long. The air has ' + tex('N = ' + fx(N, 3)) + ' s⁻¹ and a scale height ' + tex('H') + ' of ' + fx(H, 1) + ' km. ',
      py: 'b, f, N, H, C, Ly = ' + [b, f, N, H * 1000, C * 1000, Ly * 1000].join(', ') };
  };
  const g1Law = 'In a uniform wind ' + tex('U') + ' from the west, its vertical wavenumber ' + tex('m') + ' follows from ' + tex('m^2 = \\dfrac{N^2}{f^2}\\left(\\dfrac{\\beta}{U} - k^2 - l^2\\right) - \\dfrac{1}{4H^2}') + ', where ' + tex('k') + ' and ' + tex('l') + ' are ' + tex('2\\pi') + ' divided by the wavelengths toward the east and toward the north. ';
  const g1Crests = { 1: 'one crest', 2: 'two crests', 3: 'three crests', 4: 'four crests' };

  G['G1-05'] = function (r) {
    const kind = r.pick(['strongest wind', 'vertical wavelength', 'shortest wave', 'how high', 'which climbs']), p = g1Place(r), par = function (s) { return 'lambda b, f, N, H, C, Ly: ' + s; }, call = function (s) { return '(' + par(s) + ')(' + [p.b, p.f, p.N, p.H * 1000, p.C * 1000, p.Ly * 1000].join(', ') + ')'; };
    const small = function (x) { return tsg(x, 4); }, hz = 'its wavelength from south to north is ' + g1N(p.Ly) + ' km. ';
    if (kind === 'strongest wind') {
      const n = r.pick([1, 1, 2, 2, 3]), sum = g1Four(p.k2(n)) + g1Four(p.l2) + g1Four(p.h2), U = p.u(n);
      g1Same(sg(p.b / g1Four(sum), 3), sg(U, 3));
      return num({ prompt: r.pick(['Mountains set up a Rossby wave that stands still over the ground.', 'The contrast between cold land and warm sea keeps up a Rossby wave that stands still over the ground.']) + ' It has ' + g1Crests[n] + ' around the globe, and ' + hz + p.text + g1Law + 'What is the strongest west wind through which this wave can still climb? Answer in m/s to three significant figures.',
        answer: U, sf: 3, unit: 'm/s', hints: ['The wave climbs as long as ' + tex('m^2') + ' is positive. What happens to ' + tex('m^2') + ' as the wind grows?', 'At the limit ' + tex('\\dfrac{\\beta}{U} = k^2 + l^2 + \\dfrac{f^2}{4N^2H^2}') + '. The wavelength toward the east is the length of the circle divided by the number of crests.'],
        why: 'In units of m⁻², ' + tex('k^2 = ' + small(p.k2(n))) + ', ' + tex('l^2 = ' + small(p.l2)) + ' and ' + tex('f^2/(4N^2H^2) = ' + small(p.h2)) + '. They add up to ' + tex(small(sum)) + ', so ' + tex('U = \\dfrac{' + tsg(p.b, 3) + '}{' + small(sum) + '} = ' + sg(U, 3)) + ' m/s. In a stronger west wind, and in any east wind, the wave fades with height. ' + (U > 18 ? 'Only the longest waves have so high a limit.' : 'The winter jet of the stratosphere often blows harder than this, and then the wave stays below it.'),
        meta: { kind: kind, py: call('b / ((2 * math.pi * ' + n + ' / C) ** 2 + (2 * math.pi / Ly) ** 2 + (f / (2 * N * H)) ** 2)') } });
    }
    if (kind === 'vertical wavelength') {
      const n = r.pick([1, 1, 2]), Uc = p.u(n), climb = r.int(0, 2) > 0, U = Math.round(Uc * (climb ? r.step(0.3, 0.72, 0.02) : r.step(1.3, 3, 0.1))), br = p.b / U - p.k2(n) - p.l2, s = p.N * p.N / (p.f * p.f), q = 1 / (4 * p.H * p.H * 1e6), m2 = s * br - q;
      if (U < 4 || U > 65 || U / Uc > 0.75 && U / Uc < 1.25) again();
      const br4 = g1Four(p.b / U) - g1Four(p.k2(n)) - g1Four(p.l2), m4 = s * br4 - g1Four(q), story = 'A Rossby wave stands still over the ground at ' + p.lat + '° N. It has ' + g1Crests[n] + ' around the globe, and ' + hz + 'It enters a wind that blows from the west at ' + U + ' m/s at all heights. ' + p.text.replace('At ' + p.lat + '° N ', 'There ') + g1Law.replace('In a uniform wind ' + tex('U') + ' from the west, its', 'Its').replace('follows from', 'follows from');
      const first = tex('\\beta/U = ' + small(p.b / U)) + ', ' + tex('k^2 = ' + small(p.k2(n))) + ' and ' + tex('l^2 = ' + small(p.l2)) + ' m⁻², so the parenthesis is ' + tex(br < 0 ? '-' + small(-br) : small(br)) + ' m⁻². ';
      if (climb) {
        const z = 2 * Math.PI / Math.sqrt(m2) / 1000;
        if (z > 140 || m4 <= 0) again();
        g1Same(sg(2 * Math.PI / g1Four(Math.sqrt(m4)) / 1000, 3), sg(z, 3));
        return num({ prompt: story + 'What is the vertical wavelength, ' + tex('2\\pi/m') + '? Answer in km to three significant figures.',
          answer: z, sf: 3, unit: 'km', hints: ['Work out the parenthesis first, with every wavelength in meters, and keep four figures of each term.', 'Multiply by ' + tex('N^2/f^2') + ', subtract ' + tex('1/(4H^2)') + ', with ' + tex('H') + ' in meters, and take the root.'],
          why: first + 'With ' + tex('1/(4H^2) = ' + small(q)) + ' m⁻² this gives ' + tex('m^2 = ' + small(m2)) + ' m⁻² and ' + tex('m = ' + small(Math.sqrt(m2))) + ' m⁻¹, so ' + tex('2\\pi/m = ' + sg(z, 3)) + ' km. ' + (z > 50 ? 'That is more than the whole depth of the stratosphere, so the wave leans only a little toward the west as it climbs.' : 'The crests lean toward the west with height, by one full wavelength over this distance.'),
          meta: { kind: kind, py: call('2 * math.pi * f / N / (b / ' + U + ' - b / earth.solve(lambda U: b / U - (2 * math.pi * ' + n + ' / C) ** 2 - (2 * math.pi / Ly) ** 2 - (f / (2 * N * H)) ** 2, 0.1, 500)) ** 0.5 / 1000') } });
      }
      const mu = Math.sqrt(-m2), dz = r.pick([5, 8, 10, 12]), left = 100 * Math.exp(-2 * mu * 1000 * dz), exp4 = roundTo(2 * g1Four(Math.sqrt(-m4)) * 1000 * dz, 3);
      if (left < 12 || left > 88) again();
      g1Same(fx(100 * Math.exp(-exp4), 0), fx(left, 0));
      return num({ prompt: story + 'Here ' + tex('m^2') + ' is negative. The energy of the wave per cubic meter then falls with height as ' + tex('e^{-2\\mu z}') + ', with ' + tex('\\mu^2 = -m^2') + '. What percentage of it is left ' + dz + ' km higher up? Answer to the nearest whole number.',
        answer: left, dp: 0, tol: 1, unit: '%', hints: ['Work out the parenthesis first, with every wavelength in meters, and keep four figures of each term.', 'Find ' + tex('\\mu = \\sqrt{-m^2}') + ' per meter. The height in the exponent is in meters, too.'],
        why: first + 'With ' + tex('1/(4H^2) = ' + small(q)) + ' m⁻² this gives ' + tex('m^2 = -' + small(-m2)) + ' m⁻² and ' + tex('\\mu = ' + small(mu)) + ' m⁻¹, so ' + tex('e^{-2\\mu z} = e^{-' + fx(exp4, 3) + '} = ' + fx(left / 100, 2)) + ', or ' + fx(left, 0) + '%. The limit for this wave is ' + sg(Uc, 3) + ' m/s, and the wind is stronger than that.',
        meta: { kind: kind, py: call('100 * math.exp(-2000 * ' + dz + ' * (N / f) * ((2 * math.pi * ' + n + ' / C) ** 2 + (2 * math.pi / Ly) ** 2 + (f / (2 * N * H)) ** 2 - b / ' + U + ') ** 0.5)') } });
    }
    if (kind === 'shortest wave') {
      const U = r.int(5, 24), k2 = p.b / U - p.l2 - p.h2, k4 = g1Four(p.b / U) - g1Four(p.l2) - g1Four(p.h2), L = 2 * Math.PI / Math.sqrt(k2) / 1000, x = p.C / L;
      if (!(k2 > 0.25 * p.b / U) || x < 1.12 || x > 4.9 || x % 1 < 0.1 || x % 1 > 0.9) again();
      g1Same(g1Txt(2 * Math.PI / g1Four(Math.sqrt(k4)) / 1000), g1Txt(L));
      const word = ['', 'only the wave with one crest around the globe gets', 'the waves with one and two crests around the globe get', 'the waves with one, two and three crests around the globe get', 'the waves with one to four crests around the globe get'][Math.floor(x)];
      return num({ prompt: r.pick(['On an invented winter day', 'In an invented month of spring', 'In an invented November']) + ' the wind in the stratosphere at ' + p.lat + '° N blows from the west at ' + U + ' m/s at all heights. Rossby waves that stand still over the ground reach it from below, and all of them measure ' + g1N(p.Ly) + ' km from crest to crest toward the north. ' + p.text.replace('At ' + p.lat + '° N ', 'There ') + g1Law.replace('In a uniform wind ' + tex('U') + ' from the west, its vertical wavenumber', 'The vertical wavenumber').replace(tex('m') + ' follows', tex('m') + ' of a wave follows') + 'How long, from crest to crest toward the east, is the shortest wave that can climb? Answer in km to three significant figures.',
        answer: L, sf: 3, unit: 'km', hints: ['A wave climbs as long as ' + tex('m^2') + ' is positive. Which ' + tex('k') + ' makes it zero?', tex('k^2 = \\dfrac{\\beta}{U} - l^2 - \\dfrac{f^2}{4N^2H^2}') + ', and the wavelength is ' + tex('2\\pi/k') + '.'],
        why: 'In units of m⁻², ' + tex('\\beta/U = ' + small(p.b / U)) + ', ' + tex('l^2 = ' + small(p.l2)) + ' and ' + tex('f^2/(4N^2H^2) = ' + small(p.h2)) + ', so at the limit ' + tex('k^2 = ' + small(k4)) + ' and ' + tex('2\\pi/k = ' + g1Tex(1000 * L)) + ' m, or ' + g1Txt(L) + ' km. The circle of latitude is ' + g1N(p.C) + ' km long, so ' + word + ' through. All shorter ones stay below.',
        meta: { kind: kind, py: call('1 / (b / ' + U + ' / (4 * math.pi ** 2) - 1 / Ly ** 2 - (f / (4 * math.pi * N * H)) ** 2) ** 0.5 / 1000') } });
    }
    if (kind === 'how high') {
      const z0 = r.pick([12, 14, 15, 16]), U0 = r.int(5, 10), s = r.step(0.8, 2, 0.1), ns = r.pick([[1, 2], [1, 3], [2, 3], [1, 2, 3]]), v = ns.map(function (n) { return { n: n, U: p.u(n), z: z0 + (p.u(n) - U0) / s }; });
      if (v.some(function (q) { return q.U < U0 + 1; }) || v[0].z > 45) again();
      return tb({ prompt: 'At ' + p.lat + '° N in an invented winter the wind blows from the west at ' + U0 + ' m/s at a height of ' + z0 + ' km, and it grows by ' + fx(s, 1) + ' m/s with each kilometer above. Rossby waves that stand still over the ground come up from below. All measure ' + g1N(p.Ly) + ' km from crest to crest toward the north. ' + p.text.replace('At ' + p.lat + '° N ', 'There ') + g1Law.replace('In a uniform wind ' + tex('U') + ' from the west, its vertical wavenumber', 'In a wind ' + tex('U') + ' the vertical wavenumber').replace(tex('m') + ' follows', tex('m') + ' of a wave follows') + 'Apply this at each height with the wind that blows there. Fill in the strongest wind that each wave can climb through and the height it reaches, both to one decimal place. Carry the unrounded wind into the height.',
        header: ['Crests around the globe', 'Strongest wind (m/s)', 'Height reached (km)'],
        rows: v.map(function (q) { return [String(q.n), g1Cell(q.U, 1, 0.1), g1Cell(q.z, 1, 0.1)]; }),
        hints: ['A wave climbs only as long as ' + tex('m^2') + ' is positive: ' + tex('\\dfrac{\\beta}{U} > k^2 + l^2 + \\dfrac{f^2}{4N^2H^2}') + '.', 'Once you know the strongest wind for a wave, find the height at which the wind has grown to it.'],
        why: v.map(function (q) { return (q.n === 1 ? 'One crest: ' : q.n === 2 ? 'Two crests: ' : 'Three crests: ') + tex('U = \\dfrac{' + tsg(p.b, 3) + '}{' + small(p.k2(q.n) + p.l2 + p.h2) + '} = ' + fx(q.U, 1)) + ' m/s, reached at ' + tex(z0 + ' + \\dfrac{' + fx(q.U, 1) + ' - ' + U0 + '}{' + fx(s, 1) + '} = ' + fx(q.z, 1)) + ' km. '; }).join('') + 'The longer the wave, the higher it gets. That is why maps of the winter stratosphere show one or two great lobes and none of the storms below.',
        meta: { kind: kind, py: '[v for n in (' + ns.join(', ') + ',) for U in (' + call('b / ((2 * math.pi * n / C) ** 2 + (2 * math.pi / Ly) ** 2 + (f / (2 * N * H)) ** 2)').replace('lambda b,', 'lambda n, b,').replace(')(', ')(n, ') + ',) for v in (U, ' + z0 + ' + (U - ' + U0 + ') / ' + s + ')]' } });
    }
    // four waves at one place: the right one; then a long wave in an east wind, a long wave in too strong a wind, a short wave in a wind that would let the longest through
    const a = r.pick([1, 2]), U = [Math.round(p.u(a) * r.step(0.45, 0.8, 0.05)), -r.int(5, 14), Math.round(p.u(1) * r.step(1.4, 2.4, 0.1)), Math.round((p.u(1) + p.u(3)) / 2)], n = [a, a === 1 ? 2 : 1, 1, r.pick([3, 4])];
    if (U[0] < 4 || U[3] < 1.2 * p.u(3) || U[3] > 0.92 * p.u(1) || U[2] < 1.25 * p.u(1) || U[2] > 70 || new Set(U).size < 4) again();
    const text = function (i) { return 'The wave with ' + g1Crests[n[i]] + ', in a wind of ' + Math.abs(U[i]) + ' m/s from the ' + (U[i] > 0 ? 'west' : 'east'); }, lim = [n[0], n[2], n[3]].filter(function (x, i, A) { return A.indexOf(x) === i; }).sort();
    return mc(r, { prompt: 'In four invented months a different Rossby wave stands still over the ground at ' + p.lat + '° N, with one or more crests around the globe. All four measure ' + g1N(p.Ly) + ' km from crest to crest toward the north. ' + p.text.replace('At ' + p.lat + '° N ', 'There ') + g1Law.replace('In a uniform wind ' + tex('U') + ' from the west, its vertical wavenumber', 'In a uniform wind ' + tex('U') + ', positive when it blows from the west, the vertical wavenumber').replace(tex('m') + ' follows', tex('m') + ' of a wave follows') + 'Which wave climbs into the upper stratosphere?',
      right: text(0), wrong: [1, 2, 3].map(text),
      hints: ['A wave climbs where ' + tex('m^2') + ' is positive and fades where it is negative. Can that be so in an east wind?', 'Find for each wave the strongest west wind it can climb through, ' + tex('\\dfrac{\\beta}{k^2 + l^2 + f^2/(4N^2H^2)}') + '.'],
      why: 'In an east wind ' + tex('\\beta/U') + ' is negative and no stationary wave climbs. In a west wind the limits are ' + lim.map(function (x, i) { return (i && i === lim.length - 1 ? 'and ' : '') + sg(p.u(x), 3) + ' m/s for ' + g1Crests[x]; }).join(lim.length > 2 ? ', ' : ' ') + '. Only the wave with ' + g1Crests[n[0]] + ' in ' + U[0] + ' m/s stays below its limit. The other long wave meets too strong a wind, and the wave with ' + g1Crests[n[3]] + ' is too short for ' + U[3] + ' m/s.',
      meta: { kind: kind } });
  };
