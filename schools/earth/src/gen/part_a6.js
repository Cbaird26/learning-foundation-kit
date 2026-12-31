  // ---------------------------------------------------------------------------------------------------------------------
  // A6, mesoscale and tropical meteorology: shear and helicity from a hodograph, the winds of a hurricane, surge and forward motion
  // ---------------------------------------------------------------------------------------------------------------------
  // a number in text with a true minus sign; a number inside a formula, in parentheses when it is negative; thousands marked in text and in math
  const a6T = function (x, d) { return fx(x, d || 0).replace('-', '−'); };
  const a6P = function (x, d) { return x < 0 ? '(' + fx(x, d || 0) + ')' : fx(x, d || 0); };
  const a6N = function (x) { return x.toLocaleString('en-US'); };
  const a6M = function (x) { return a6N(x).replace(/,/g, '{,}'); };
  // a small table inside a prompt: rows of cells, on lines of their own
  const a6Grid = function (rows) { return '\n\n' + rows.map(function (c) { return '| ' + c.join(' | ') + ' |'; }).join('\n') + '\n\n'; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a6Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // winds at 0, 1, 2, 3 and 6 km in whole m/s, [u toward the east, v toward the north]: they turn clockwise with height, strongly before
  // storms in spring and weakly in the still air of summer
  const a6Hodo = function (r, strong) {
    const add = function (w, a, b, c, d) { return [w[0] + r.int(a, b), w[1] + r.int(c, d)]; };
    const w0 = strong ? [r.int(-7, -1), r.int(2, 8)] : [r.int(-3, 1), r.int(1, 4)], w1 = strong ? add(w0, 3, 7, 3, 8) : add(w0, 0, 3, 0, 3), w2 = strong ? add(w1, 3, 7, 0, 4) : add(w1, 0, 2, -1, 2);
    const w3 = strong ? add(w2, 3, 7, -3, 2) : add(w2, 0, 2, -1, 2);
    return [w0, w1, w2, w3, strong ? add(w3, 5, 14, -5, 3) : add(w3, 0, 5, -2, 2)];
  };
  const a6Uv = tex('u') + ' is the wind toward the east and ' + tex('v') + ' the wind toward the north, both in m/s.';
  // the table of a hodograph: heights in km, then u and v
  const a6Table = function (H, W) { return a6Grid([['Height (km)'].concat(H), [tex('u') + ' (m/s)'].concat(W.map(function (w) { return a6T(w[0]); })), [tex('v') + ' (m/s)'].concat(W.map(function (w) { return a6T(w[1]); }))]); };
  // storm-relative helicity of one layer, from the winds below and above and the motion of the storm
  const a6Srh = function (a, b, c) { return (b[0] - c[0]) * (a[1] - c[1]) - (a[0] - c[0]) * (b[1] - c[1]); };
  G['A6-03'] = function (r) {
    const kind = r.pick(['bulk shear', 'turning wind', 'wind needed aloft', 'helicity by layers', 'helicity of one layer']);
    if (kind === 'bulk shear') {
      const strong = r.int(0, 3) > 0, all = a6Hodo(r, strong), W = [all[0], all[1], all[3], all[4]], H = [0, 1, 3, 6], top = r.pick([3, 3, 2]), d = [W[top][0] - W[0][0], W[top][1] - W[0][1]], S = Math.hypot(d[0], d[1]), v0 = Math.hypot(W[0][0], W[0][1]), v1 = Math.hypot(W[top][0], W[top][1]);
      if (S < 4 || Math.abs(S - 20) < 0.6 || Math.abs(S - 10) < 0.6 || Math.abs(S - Math.abs(v1 - v0)) < 0.5) again();
      return num({ prompt: 'A balloon sent up ' + (strong ? r.pick(['ahead of a dryline in spring', 'in the warm air ahead of a cold front']) : r.pick(['on a still summer afternoon', 'in warm air far from any front'])) + ' measures the wind at four heights:' + a6Table(H, W) + a6Uv + ' How large is the bulk shear from the ground to ' + H[top] + ' km? Answer in m/s to one decimal place.',
        answer: S, dp: 1, unit: 'm/s', hints: ['The shear is a vector: the wind at the top of the layer minus the wind at the ground. The heights in between do not enter.', 'Subtract ' + tex('u') + ' from ' + tex('u') + ' and ' + tex('v') + ' from ' + tex('v') + ', then take the length of the arrow that is left.'],
        why: tex('\\sqrt{(' + W[top][0] + (W[0][0] < 0 ? ' + ' : ' - ') + Math.abs(W[0][0]) + ')^2 + (' + W[top][1] + ' - ' + W[0][1] + ')^2} = \\sqrt{' + a6P(d[0]) + '^2 + ' + a6P(d[1]) + '^2} = ' + fx(S, 1)) + ' m/s. ' +
          (top !== 3 ? 'The difference of the two speeds, ' + fx(Math.abs(v1 - v0), 1) + ' m/s, would leave out the turning of the wind.' : S >= 20 ? 'Shear of about 20 m/s or more over 6 km favors supercells where the air is unstable enough.' : S >= 10 ? 'Shear of 10 to 20 m/s over 6 km tends to gather storms into clusters and lines.' : 'With less than about 10 m/s over 6 km, storms tend to be short-lived.'),
        meta: { kind: kind, py: 'abs(complex(' + W[top][0] + ', ' + W[top][1] + ') - complex(' + W[0][0] + ', ' + W[0][1] + '))' } });
    }
    if (kind === 'turning wind') {
      const d0 = r.step(120, 190, 5), d1 = r.step(215, 290, 5), a = r.int(4, 13), b = r.int(16, 38), turn = d1 - d0, S = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(E().rad(turn)));
      if (turn < 35 || turn > 150 || Math.abs(turn - 90) < 1) again();
      return num({ prompt: 'At a weather station the wind blows from ' + d0 + '° at ' + a + ' m/s. ' + r.pick(['A wind profiler', 'A weather balloon']) + ' finds that 6 km up it blows from ' + d1 + '° at ' + b + ' m/s. How large is the bulk shear between the ground and 6 km? Answer in m/s to one decimal place.',
        answer: S, dp: 1, unit: 'm/s', hints: ['The shear is the difference of two arrows and not of two speeds. Draw both from one point on a hodograph.', 'The angle between the arrows is the difference of the two directions. The law of cosines gives the side that joins their tips.'],
        why: 'The wind turns by ' + tex(d1 + '^\\circ - ' + d0 + '^\\circ = ' + turn + '^\\circ') + ', so the shear is ' + tex('\\sqrt{' + a + '^2 + ' + b + '^2 - 2 \\times ' + a + ' \\times ' + b + ' \\cos ' + turn + '^\\circ} = ' + fx(S, 1)) + ' m/s. If the wind had kept its direction, the shear would be only ' + (b - a) + ' m/s.',
        meta: { kind: kind, py: 'math.hypot(' + b + ' * math.sin(math.radians(' + d1 + ')) - ' + a + ' * math.sin(math.radians(' + d0 + ')), ' + b + ' * math.cos(math.radians(' + d1 + ')) - ' + a + ' * math.cos(math.radians(' + d0 + ')))' } });
    }
    if (kind === 'wind needed aloft') {
      const u = r.pick([-9, -8, -7, -6, -5, -4, -3, 3, 4, 5, 6]), v = r.int(3, 11), S = r.pick([18, 20, 20, 22, 25]), x = Math.sqrt(S * S - v * v), U = x + u;
      return num({ prompt: 'Near the ground the wind has a component of ' + Math.abs(u) + ' m/s toward the ' + (u < 0 ? 'west' : 'east') + ' and one of ' + v + ' m/s toward the north. Six kilometers up it blows straight from the west. How fast must it blow there for the bulk shear over these 6 km to reach ' + S + ' m/s? Answer in m/s to one decimal place.',
        answer: U, dp: 1, unit: 'm/s', hints: ['A wind from the west has no component toward the north. How much of the shear do the northward components alone make up?', 'With ' + tex('u_6') + ' the wind aloft, ' + tex('(u_6 - u_0)^2 + (0 - v_0)^2 = S^2') + '. A wind toward the west counts as negative.'],
        why: tex('u_6 = ' + a6P(u) + ' + \\sqrt{' + S + '^2 - ' + v + '^2} = ' + a6P(u) + ' + ' + fx(x, 1) + ' = ' + fx(U, 1)) + ' m/s. ' + (u < 0 ? 'The low-level wind blows partly against the flow aloft, so less wind is needed up there than ' + S + ' m/s.' : U > S ? 'The low-level wind already blows partly along with the flow aloft, so more than ' + S + ' m/s is needed up there.' : 'The low-level wind blows partly along with the flow aloft, which adds to the wind that is needed up there.'),
        meta: { kind: kind, py: 'earth.solve(lambda x: math.hypot(x - (' + u + '), ' + v + ') - ' + S + ', ' + u + ', 100)' } });
    }
    // the storm moves to the right of the mean wind of the lowest 6 km
    const W = a6Hodo(r, true), avg = function (k) { return (W[0][k] + W[1][k] + W[2][k] + 1.5 * W[3][k] + 1.5 * W[4][k]) / 6; }, dx = W[4][0] - W[0][0], dy = W[4][1] - W[0][1], L = Math.hypot(dx, dy), c = [Math.round(avg(0) + 6.5 * dy / L), Math.round(avg(1) - 6.5 * dx / L)];
    const rel = function (w) { return [w[0] - c[0], w[1] - c[1]]; }, pair = function (w) { return '(' + w[0] + ',\\,' + w[1] + ')'; };
    const move = 'The storm itself moves with ' + tex('c_x = ' + c[0]) + ' m/s toward the east and ' + tex('c_y = ' + c[1]) + ' m/s toward the north.';
    if (kind === 'helicity by layers') {
      const H = [0, 1, 2, 3], s = [0, 1, 2].map(function (i) { return a6Srh(W[i], W[i + 1], c); }), all = E().sum(s), low = W.slice(0, 4);
      if (Math.abs(all - 150) < 12 || all < 60 || s.some(function (x) { return Math.abs(x) < 5; })) again();
      const R = low.map(rel), term = function (a, b) { return a6P(b[0]) + '\\times' + a6P(a[1]) + ' - ' + a6P(a[0]) + '\\times' + a6P(b[1]); };
      return tb({ prompt: 'A storm feeds on air from the lowest 3 km. The table gives the wind there:' + a6Table(H, low) + a6Uv + ' ' + move + ' Find the storm-relative helicity of each layer and of all three together in m²/s², to the nearest whole number. It counts as positive where the wind, seen from the storm, turns clockwise with height.',
        header: ['Layer', 'Helicity (m²/s²)'], rows: [['0 to 1 km', a6Cell(s[0], 0)], ['1 to 2 km', a6Cell(s[1], 0)], ['2 to 3 km', a6Cell(s[2], 0)], ['0 to 3 km', a6Cell(all, 0)]],
        hints: ['Take the motion of the storm away from every wind first: that is the wind as the storm feels it.', 'For a layer with relative winds ' + tex("(u'_1, v'_1)") + ' below and ' + tex("(u'_2, v'_2)") + ' above, the helicity is ' + tex("u'_2 v'_1 - u'_1 v'_2") + '.'],
        why: 'Seen from the storm the winds are ' + tex(R.map(pair).join(',\\ ')) + ' m/s. The layers give ' + tex(term(R[0], R[1]) + ' = ' + s[0]) + ', ' + tex(term(R[1], R[2]) + ' = ' + s[1]) + ' and ' + tex(term(R[2], R[3]) + ' = ' + s[2]) + ', in all ' + all + ' m²/s². ' +
          (all > 150 ? 'More than about 150 m²/s² in the lowest 3 km is often taken as a sign that storms may rotate.' : 'Forecasters often look for more than about 150 m²/s² in this layer before they expect rotating storms.'),
        meta: { kind: kind, py: '(lambda W, c: (lambda s: s + [sum(s)])([((a - c) * (b - c).conjugate()).imag for a, b in zip(W, W[1:])]))([' + low.map(function (w) { return 'complex(' + w.join(', ') + ')'; }).join(', ') + '], complex(' + c.join(', ') + '))' } });
    }
    // the right helicity; then the winds over the ground in place of the winds seen from the storm, the sign turned round, and half the value (the area on the hodograph)
    const s = a6Srh(W[0], W[1], c), wrong = [a6Srh(W[0], W[1], [0, 0]), -s, s / 2], a = rel(W[0]), b = rel(W[1]);
    if (s < 40 || s % 2 !== 0 || !spread(wrong.concat([s]), 0.1) || Math.abs(wrong[0]) < 5) again();
    const say = function (x) { return a6T(x) + ' m²/s²'; };
    return mc(r, { prompt: 'Two arrows of a hodograph show the wind that feeds a storm. At the ground ' + tex('u = ' + W[0][0]) + ' and ' + tex('v = ' + W[0][1]) + ' m/s. One kilometer up ' + tex('u = ' + W[1][0]) + ' and ' + tex('v = ' + W[1][1]) + ' m/s. Here ' + tex('u') + ' points east and ' + tex('v') + ' north. ' + move +
        ' What is the storm-relative helicity of the lowest kilometer? It counts as positive where the wind, seen from the storm, turns clockwise with height.',
      right: say(s), wrong: wrong.map(say),
      hints: ['Helicity depends on the wind that the storm feels as it moves, not on the wind over the ground.', 'Its size is twice the area that the relative wind sweeps out on the hodograph: ' + tex("u'_2 v'_1 - u'_1 v'_2") + '.'],
      why: 'Seen from the storm the winds are ' + tex(pair(a)) + ' and ' + tex(pair(b)) + ' m/s, and ' + tex(a6P(b[0]) + '\\times' + a6P(a[1]) + ' - ' + a6P(a[0]) + '\\times' + a6P(b[1]) + ' = ' + s) + ' m²/s². The winds over the ground would give ' + a6T(wrong[0]) + ' m²/s², as if the storm stood still.',
      meta: { kind: kind } });
  };

  const a6Ring = ['a hurricane over warm water', 'a mature hurricane', 'a hurricane that nears a chain of islands'];
  // the strongest wind that a large hurricane has at R km from its center: about 36 m/s at 120 km, 24 at 250 and 20 at 340
  const a6Far = function (R) { return 36 * Math.pow(120 / R, 0.55); };
  // the Coriolis parameter as the prompts print it, in units of 10^-5 per second to one decimal place
  const a6F = function (lat) { return roundTo(2 * 7.292 * Math.sin(E().rad(lat)), 1); };
  G['A6-11'] = function (r) {
    const kind = r.pick(['wind of the eyewall', 'wind far from the eye', 'pressure gradient', 'two rings', 'deeper storm']);
    const rho = r.step(1.08, 1.16, 0.01);
    if (kind === 'wind of the eyewall') {
      const R = r.int(16, 46), dr = r.pick([5, 8, 10]), dp = roundTo(rho * Math.pow(r.int(38, 76), 2) / (R * 1000) * dr * 10, 1), V = Math.sqrt(R * 100 * dp / (rho * dr));
      if (dp < 6 || dp > 34) again();
      return num({ prompt: 'In the eyewall of ' + r.pick(a6Ring) + ', ' + R + ' km from the center, the pressure rises outward by ' + fx(dp, 1) + ' hPa in ' + dr + ' km. The air has a density of ' + fx(rho, 2) + ' kg/m³, and 1 hPa is 100 Pa. This close to the center the Coriolis force can be neglected. How fast does the air circle the center in cyclostrophic balance? Answer in m/s to one decimal place.',
        answer: V, dp: 1, unit: 'm/s', hints: ['The pressure force toward the center is all that holds the air on its circle.', tex('\\dfrac{V^2}{r} = \\dfrac{1}{\\rho}\\,\\dfrac{\\Delta p}{\\Delta r}') + ', with pascals and meters.'],
        why: tex('V = \\sqrt{\\dfrac{' + a6M(R * 1000) + '}{' + fx(rho, 2) + '} \\times \\dfrac{' + a6M(Math.round(dp * 100)) + '}{' + a6M(dr * 1000) + '}} = ' + fx(V, 1)) + ' m/s. The Coriolis force would lower this by no more than about 2 m/s, so it was safe to leave it out.',
        meta: { kind: kind, py: 'earth.solve(lambda v: ' + rho + ' * v * v / ' + R + 'e3 - ' + dp + ' * 100 / ' + dr + 'e3, 0, 300)' } });
    }
    if (kind === 'wind far from the eye') {
      const lat = r.int(13, 31), f = a6F(lat), R = r.step(120, 340, 10), V0 = r.int(14, 32), dp = roundTo(rho * (V0 * V0 / (R * 1000) + f * 1e-5 * V0) * 1000, 1), G0 = dp * 100 / 1e5 / rho, h = f * 1e-5 * R * 1000 / 2, V = -h + Math.sqrt(h * h + R * 1000 * G0), Vc = Math.sqrt(R * 1000 * G0);
      if (Vc - V < 2 || dp < 1.5 || V0 > a6Far(R)) again();
      return num({ prompt: 'At latitude ' + lat + '° N, ' + R + ' km from the center of ' + r.pick(a6Ring) + ', the pressure rises outward by ' + fx(dp, 1) + ' hPa in 100 km. The air has a density of ' + fx(rho, 2) + ' kg/m³, the Coriolis parameter is ' + tex('f = ' + fx(f, 1) + '\\times10^{-5}\\ \\mathrm{s^{-1}}') + ', and 1 hPa is 100 Pa. How fast is the gradient wind there? Answer in m/s to one decimal place.',
        answer: V, dp: 1, tol: 0.1, unit: 'm/s', hints: ['This far out the Coriolis force is no longer small. It pulls outward together with the centrifugal force.', tex('\\dfrac{V^2}{r} + fV = \\dfrac{1}{\\rho}\\,\\dfrac{\\Delta p}{\\Delta r}') + ' is a quadratic equation for ' + tex('V') + '. Only its positive root makes sense.'],
        why: 'The pressure gradient pulls the air inward at ' + tex('\\dfrac{' + a6M(Math.round(dp * 100)) + '}{' + fx(rho, 2) + ' \\times 100{,}000} = ' + tsg(G0, 4)) + ' m/s², and ' + tex('fr/2 = ' + fx(h, 2)) + ' m/s. So ' + tex('V = -' + fx(h, 2) + ' + \\sqrt{' + fx(h, 2) + '^2 + ' + a6M(R * 1000) + ' \\times ' + tsg(G0, 4) + '} = ' + fx(V, 1)) + ' m/s. Cyclostrophic balance, without ' + tex('f') + ', would give ' + fx(Vc, 1) + ' m/s, which is too much.',
        meta: { kind: kind, py: 'earth.solve(lambda v: v * v / ' + R + 'e3 + ' + f + 'e-5 * v - ' + dp + ' * 100 / 1e5 / ' + rho + ', 0, 300)' } });
    }
    if (kind === 'pressure gradient') {
      const R = r.int(14, 48), V = r.int(38, 78), g = rho * V * V / R / 100;
      if (g < 0.5) again();
      return num({ prompt: 'An aircraft finds that the air in the eyewall of ' + r.pick(a6Ring) + ' circles the center at ' + V + ' m/s, at a distance of ' + R + ' km. The density of the air is ' + fx(rho, 2) + ' kg/m³, and 1 hPa is 100 Pa. Neglect the Coriolis force. How steeply must the pressure rise outward to hold the air on its circle? Answer in hPa per kilometer to two decimal places.',
        answer: g, dp: 2, tol: 0.01, unit: 'hPa/km', hints: ['Work out the acceleration that keeps air on so tight a circle. The pressure gradient must supply it.', tex('\\dfrac{\\Delta p}{\\Delta r} = \\dfrac{\\rho V^2}{r}') + ' comes out in pascals per meter. One pascal per meter is 10 hPa per kilometer.'],
        why: tex('\\dfrac{' + fx(rho, 2) + ' \\times ' + V + '^2}{' + a6M(R * 1000) + '} = ' + fx(g / 10, 4)) + ' Pa/m, or ' + fx(g, 2) + ' hPa/km. That is about ' + Number((g / 0.05).toPrecision(1)) + ' times as steep as the 5 hPa in 100 km that bring gales in a winter storm.',
        meta: { kind: kind, py: '10 * ' + rho + ' * (' + V + ' / ' + R + 'e3) * ' + V } });
    }
    if (kind === 'two rings') {
      const lat = r.int(12, 30), f = a6F(lat), A = [[r.int(20, 48), r.int(38, 68)], [r.step(180, 380, 10), r.int(12, 26)]].map(function (x) { const c = x[1] * x[1] / x[0], k = f * x[1] / 100; return { R: x[0], V: x[1], c: c, k: k, q: c / k }; });
      if (A[1].q > 4 || A[0].q < 12 || A[1].V > a6Far(A[1].R)) again();
      return tb({ prompt: 'A hurricane stands at latitude ' + lat + '° N, where the Coriolis parameter is ' + tex('f = ' + fx(f, 1) + '\\times10^{-5}\\ \\mathrm{s^{-1}}') + '. The table gives the wind at two distances from its center. Fill in the centrifugal acceleration ' + tex('V^2/r') + ' and the Coriolis acceleration ' + tex('fV') + ' in thousandths of a m/s², to two decimal places, and the ratio of the first to the second, to one decimal place.',
        header: ['Distance (km)', 'Wind (m/s)', 'Centrifugal (10⁻³ m/s²)', 'Coriolis (10⁻³ m/s²)', 'Centrifugal over Coriolis'],
        rows: A.map(function (a) { return [String(a.R), String(a.V), a6Cell(a.c, 2), a6Cell(a.k, 2), a6Cell(a.q, 1, roundTo(a.c, 2) / roundTo(a.k, 2))]; }),
        hints: ['Put the distance in meters. One thousandth of a m/s² is 0.001 m/s².', 'The ratio of the two is ' + tex('V/(fr)') + ', a Rossby number.'],
        why: A.map(function (a) { return 'At ' + a.R + ' km: ' + tex(a.V + '^2/' + a6M(a.R * 1000) + ' = ' + fx(a.c / 1000, 5)) + ' and ' + tex(fx(f, 1) + '\\times10^{-5} \\times ' + a.V + ' = ' + fx(a.k / 1000, 5)) + ' m/s², a ratio of ' + fx(a.q, 1) + '. '; }).join('') +
          'Near the eye the Coriolis force hardly counts and cyclostrophic balance will do; far out the gradient wind equation is needed.',
        meta: { kind: kind, py: '[x for R, V in [(' + A[0].R + ', ' + A[0].V + '), (' + A[1].R + ', ' + A[1].V + ')] for x in (V * V / R, ' + f + 'e-2 * V, V / (' + f + 'e-5 * R * 1000))]' } });
    }
    // the right wind; then wind taken as proportional to the drop, the extra hectopascals added as m/s, and the square in place of the root
    const V1 = r.int(32, 48), p1 = r.int(22, 40), q = r.step(1.5, 2.3, 0.05), p2 = Math.round(p1 * q), k = p2 / p1, right = V1 * Math.sqrt(k), wrong = [V1 * k, V1 + p2 - p1, V1 * k * k];
    if (right > 78 || !spread(wrong.concat([right]), 0.1)) again();
    const say = function (x) { return 'About ' + fx(x, 0) + ' m/s'; };
    return mc(r, { prompt: 'Within ' + r.pick(['a day', 'thirty hours', 'two days']) + ' a hurricane deepens. Across the same ring around its eye the pressure used to change by ' + p1 + ' hPa, and now it changes by ' + p2 + ' hPa. The air there circled the center at ' + V1 + ' m/s before. Its density has hardly changed, and this close to the center the Coriolis force can be neglected. How fast does the air circle there now?',
      right: say(right), wrong: wrong.map(say),
      hints: ['In cyclostrophic balance the pressure gradient goes with the square of the wind.', 'At a fixed distance and density ' + tex('V_2/V_1 = \\sqrt{\\Delta p_2/\\Delta p_1}') + '.'],
      why: tex('V_2 = ' + V1 + ' \\times \\sqrt{' + p2 + '/' + p1 + '} = ' + V1 + ' \\times ' + fx(Math.sqrt(k), 3) + ' = ' + fx(right, 0)) + ' m/s. The pressure change grew by ' + fx(100 * (k - 1), 0) + '% and the wind by only ' + fx(100 * (Math.sqrt(k) - 1), 0) + '%.',
      meta: { kind: kind } });
  };

  G['A6-12'] = function (r) {
    const kind = r.pick(['wind setup', 'water over the ground', 'time left', 'two sides', 'two shelves']);
    if (kind === 'wind setup') {
      const L = r.step(30, 160, 5), h = r.int(9, 38), U = r.int(28, 52), cd = r.pick([0.002, 0.0022, 0.0024]), tau = 1.2 * cd * U * U, eta = tau * L * 1000 / (1025 * 9.81 * h);
      if (eta < 0.5 || eta > 7) again();
      return num({ prompt: 'A hurricane drives a steady wind of ' + U + ' m/s toward the shore across a shelf ' + L + ' km wide, where the water is ' + h + ' m deep on average. The wind drags on the sea with a stress of ' + tex('\\rho_\\mathrm{a} C_\\mathrm{d} U^2') + '. Use ' + tex('\\rho_\\mathrm{a} = 1.2\\ \\mathrm{kg/m^3}') + ' for the air, ' + tex('C_\\mathrm{d} = ' + fx(cd, 4)) + ', ' + tex('1025\\ \\mathrm{kg/m^3}') + ' for seawater and ' + tex('g = 9.81\\ \\mathrm{m/s^2}') +
          '. The water piles up until its slope balances the wind. How much higher does the wind make the sea at the shore than at the outer edge of the shelf? Answer in meters to three significant figures.',
        answer: eta, sf: 3, unit: 'm', hints: ['Find the stress first. In balance the weight of the sloping water pushes back as hard as the wind pushes.', 'The slope is ' + tex('\\dfrac{\\tau}{\\rho g h}') + ', with the density of seawater. Multiply it by the width of the shelf in meters.'],
        why: tex('\\tau = 1.2 \\times ' + fx(cd, 4) + ' \\times ' + U + '^2 = ' + fx(tau, 3)) + ' N/m², and ' + tex('\\dfrac{' + fx(tau, 3) + ' \\times ' + a6M(L * 1000) + '}{1025 \\times 9.81 \\times ' + h + '} = ' + sg(eta, 3)) + ' m. ' + (r.int(0, 1) ? 'Over water twice as deep the same wind would raise the shore only half as much.' : 'A wind twice as strong would raise it four times as much.'),
        meta: { kind: kind, py: '1.2 * ' + cd + ' * ' + U + ' ** 2 / (1025 * 9.81) / ' + h + ' * ' + L + 'e3' } });
    }
    if (kind === 'water over the ground') {
      const wind = r.step(1.6, 5.2, 0.1), pc = r.int(922, 982), pn = r.pick([1010, 1011, 1012, 1013]), tide = r.pick([-0.6, -0.5, -0.4, -0.3, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]), ground = r.step(1.1, 3.6, 0.1), low = (pn - pc) / 100, depth = wind + low + tide - ground;
      if (depth < 0.55 || depth > 3.6) again();
      return num({ prompt: 'A hurricane comes ashore when the tide stands ' + fx(Math.abs(tide), 1) + ' m ' + (tide < 0 ? 'below' : 'above') + ' mean sea level. Its wind raises the sea at the coast by ' + fx(wind, 1) + ' m. The pressure in it is ' + pc + ' hPa where the usual value is ' + pn + ' hPa, and the sea rises by 1 cm for every hectopascal that is missing. A street near the shore lies ' + fx(ground, 1) +
          ' m above mean sea level. How deep does the water stand in the street, without the waves? Answer in meters to two decimal places.',
        answer: depth, dp: 2, unit: 'm', hints: ['Find the height of the sea above mean sea level first. Three things set it.', 'Tide plus the rise by wind plus the rise by low pressure gives the storm tide. Then compare it with the height of the street.'],
        why: 'The low pressure adds ' + tex(pn + ' - ' + pc + ' = ' + (pn - pc)) + ' cm. The sea stands ' + tex((tide < 0 ? '-' : '') + fx(Math.abs(tide), 1) + ' + ' + fx(wind, 1) + ' + ' + fx(low, 2) + ' = ' + fx(tide + wind + low, 2)) + ' m above mean sea level, so the street is under ' + tex(fx(tide + wind + low, 2) + ' - ' + fx(ground, 1) + ' = ' + fx(depth, 2)) +
          ' m of water. Moving water only 0.3 to 0.6 m deep can carry away most vehicles.',
        meta: { kind: kind, py: '(' + pn + ' - ' + pc + ') * 0.01 - (' + ground + ' - (' + tide + ') - ' + wind + ')' } });
    }
    if (kind === 'time left') {
      const s = r.pick(['an island', 'a harbor town', 'a low stretch of coast']), c = r.step(3.5, 9.5, 0.1), D = r.step(380, 980, 10), R = r.step(140, 340, 10), t = (D - R) / (3.6 * c);
      if (D - R < 180) again();
      return num({ prompt: 'The center of a hurricane is ' + D + ' km from ' + s + ' and heads straight for it at ' + fx(c, 1) + ' m/s. Winds of tropical storm strength reach ' + R + ' km ahead of the center. If nothing about the storm changes, in how many hours do these winds arrive? Round only at the end, and answer to one decimal place.',
        answer: t, dp: 1, unit: 'hours', hints: ['The wind arrives before the center does. How far does the storm still have to move?', 'One meter per second is 3.6 km/h.'],
        why: 'The edge of the strong wind has ' + tex(D + ' - ' + R + ' = ' + (D - R)) + ' km to go at ' + tex(fx(c, 1) + ' \\times 3.6 = ' + fx(3.6 * c, 2)) + ' km/h, which takes ' + tex((D - R) + '/' + fx(3.6 * c, 2) + ' = ' + fx(t, 1)) + ' h. The center needs ' + fx(D / (3.6 * c), 1) + ' h, but work out of doors must be finished before the wind comes, not before the eye does.',
        meta: { kind: kind, py: D + ' / (3.6 * ' + c + ') - ' + R + ' / (3.6 * ' + c + ')' } });
    }
    if (kind === 'two sides') {
      const south = r.int(0, 2) === 0, V = r.int(36, 62), c = r.int(3, 12), k = r.pick([0.0024, 0.0026, 0.0028]), hi = V + c, lo = V - c, way = south ? r.pick(['south', 'southwest', 'west']) : r.pick(['north', 'northwest', 'west', 'northeast']);
      const right = south ? lo : hi, left = south ? hi : lo, S = function (v) { return k * v * v; };
      return tb({ prompt: 'A tropical cyclone in the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere moves ' + way + ' at ' + c + ' m/s. Around its center the air circles at ' + V + ' m/s, measured by someone who moves along with the storm. Suppose that the whole forward speed adds to the wind on one side of the track and takes away from it on the other. The stress on the sea is ' + tex(fx(k, 4) + '\\,U^2') +
          ' N/m², with ' + tex('U') + ' the wind over the water in m/s. Right and left are meant for someone who looks the way the storm moves. Fill in the winds over the water to the nearest whole number and the stresses to two decimal places.',
        header: ['Side of the track', 'Wind over the water (m/s)', 'Stress on the water (N/m²)'], rows: [['Right', a6Cell(right, 0), a6Cell(S(right), 2)], ['Left', a6Cell(left, 0), a6Cell(S(left), 2)]],
        hints: ['Which way does the air turn around a low in this hemisphere? On one side it blows the way the storm moves.', 'Seen from above, air circles a low counterclockwise in the Northern Hemisphere and clockwise in the Southern.'],
        why: 'In the ' + (south ? 'Southern' : 'Northern') + ' Hemisphere the air circles a low ' + (south ? 'clockwise' : 'counterclockwise') + ', so on the ' + (south ? 'left' : 'right') + ' it blows the way the storm moves: ' + tex(V + ' + ' + c + ' = ' + hi) + ' m/s there and ' + tex(V + ' - ' + c + ' = ' + lo) + ' m/s on the other side. The stresses are ' + tex(fx(k, 4) + ' \\times ' + hi + '^2 = ' + fx(S(hi), 2)) + ' and ' + tex(fx(k, 4) + ' \\times ' + lo + '^2 = ' + fx(S(lo), 2)) +
          ' N/m²: the wind on the stronger side is ' + fx(hi / lo, 1) + ' times as fast and pushes the water ' + fx(hi * hi / lo / lo, 1) + ' times as hard.',
        meta: { kind: kind, py: '[' + (south ? V + ' - ' + c : V + ' + ' + c) + ', ' + k + ' * (' + V + ' ** 2 + ' + c + ' ** 2 ' + (south ? '-' : '+') + ' 2 * ' + V + ' * ' + c + '), ' + (south ? V + ' + ' + c : V + ' - ' + c) + ', ' + k + ' * (' + V + ' ** 2 + ' + c + ' ** 2 ' + (south ? '+' : '-') + ' 2 * ' + V + ' * ' + c + ')]' } });
    }
    // the right ratio; then the width alone, the depths used the wrong way round, and the depths alone
    const L1 = r.step(20, 60, 5), h1 = r.step(24, 50, 2), L2 = r.step(70, 180, 10), h2 = r.step(10, 22, 1), w = L2 / L1, d = h1 / h2, right = w * d, wrong = [w, w / d, d];
    if (w < 1.6 || right > 14 || !spread(wrong.concat([right]), 0.12)) again();
    const say = function (x) { return 'About ' + fx(x, 1) + ' times as high'; };
    return mc(r, { prompt: 'The same hurricane wind blows toward the shore over two shelves. One is ' + L1 + ' km wide with water ' + h1 + ' m deep on average, and the other is ' + L2 + ' km wide with water ' + h2 + ' m deep. The wind piles the water up until the slope of the surface is ' + tex('\\tau/(\\rho g h)') + ', where ' + tex('\\tau') + ' is the stress of the wind and ' + tex('h') +
        ' the depth. How high does the wind raise the sea at the shore of the broad shelf, compared with the narrow one?',
      right: say(right), wrong: wrong.map(say),
      hints: ['The slope tells how fast the surface climbs toward the shore. The width tells how far it climbs.', 'The rise is the slope times the width, so it goes as the width over the depth.'],
      why: 'The rise goes as the width over the depth: ' + tex('\\dfrac{' + L2 + '/' + h2 + '}{' + L1 + '/' + h1 + '} = ' + fx(right, 1)) + '. The broad shelf gives the wind ' + fx(w, 1) + ' times the distance to push over, and its shallow water makes the slope ' + fx(d, 1) + ' times as steep.',
      meta: { kind: kind } });
  };
