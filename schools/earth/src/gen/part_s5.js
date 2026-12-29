  // ---------------------------------------------------------------------------------------------------------------------
  // S5, geomorphology and the last 2.6 million years: flow in channels, stream power and terraces, radiocarbon and exposure ages
  // ---------------------------------------------------------------------------------------------------------------------
  // The prompts print 1,000 kg/m3 and 9.81 m/s2, so the sums use 9,810 N/m3 and not the library's more exact gravity.
  const s5Water = 'Use ' + tex('\\rho = 1000\\ \\mathrm{kg/m^3}') + ' for water and ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '.';
  const s5Num = function (x) { return Math.round(x).toLocaleString('en-US'); }, s5Tex = function (x) { return Math.round(x) < 10000 ? String(Math.round(x)) : s5Num(x).replace(/,/g, '{,}'); };   // 12,400 in text and in math
  const s5Three = function (x) { return Number(x.toPrecision(3)); }, s5Sf = function (x) { return x < 1000 ? sg(x, 3) : s5Tex(s5Three(x)); };                  // three figures: 265 or 1370
  const s5And = function (a) { return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  // streams for gauging: [first mention, later mention, bank strips (width, depth, speed), middle strip (width, depth, speed)]
  const s5Streams = [['A creek', 'the creek', [[1.2, 2.6, 0.2], [0.15, 0.4, 0.05], [0.15, 0.45, 0.05]], [[1.6, 3.6, 0.2], [0.45, 0.9, 0.05], [0.55, 1.1, 0.05]]],
    ['A river', 'the river', [[6, 14, 1], [0.5, 1.4, 0.1], [0.3, 0.7, 0.05]], [[10, 24, 1], [1.7, 3.4, 0.1], [0.9, 1.8, 0.1]]]];
  // what covers a bed, and the shear stress in Pa at which it begins to move (a Shields number near 0.045)
  const s5Beds = [['gravel the size of peas', [5, 7]], ['gravel the size of walnuts', [21, 27]], ['cobbles the size of a fist', [62, 74]]];

  G['S5-04'] = function (r) {
    const kind = r.pick(['gauging', 'narrower or wider', 'two channels', 'depth to move the bed', 'which river']);
    if (kind === 'gauging') {
      const q = r.pick(s5Streams), draw = function (a) { return a.map(function (x) { return r.step.apply(null, x); }); }, s = [draw(q[2]), draw(q[3]), draw(q[2])], small = q[0] === 'A creek';
      const Q = s.map(function (x) { return x[0] * x[1] * x[2]; }), all = Q[0] + Q[1] + Q[2], w = s[0][0] + s[1][0] + s[2][0], say = function (x) { return fx(x[0], small ? 1 : 0) + ' m wide and ' + fx(x[1], small ? 2 : 1) + ' m deep, and its water moves at ' + fx(x[2], 2) + ' m/s'; };
      const prod = function (x) { return fx(x[0], small ? 1 : 0) + ' \\times ' + fx(x[1], small ? 2 : 1) + ' \\times ' + fx(x[2], 2); };
      return num({ prompt: q[0] + ' is gauged in three strips. The strip along the left bank is ' + say(s[0]) + '. The middle strip is ' + say(s[1]) + '. The strip along the right bank is ' + say(s[2]) + '. Depths and speeds are averages over each strip. What is the discharge of ' + q[1] + '? Answer in cubic meters per second to three significant figures.',
        answer: all, sf: 3, unit: 'm³/s', hints: ['Discharge is the volume of water that passes in each second. Find it for one strip at a time.', 'For each strip multiply width, depth and speed, then add the three. One average speed for the whole width would not do, because the deep water is also the fast water.'],
        why: tex('Q = ' + s.map(prod).join(' + ') + ' = ' + sg(all, 3)) + ' m³/s. The middle strip carries ' + fx(100 * Q[1] / all, 0) + '% of the water in ' + fx(100 * s[1][0] / w, 0) + '% of the width.',
        meta: { kind: kind, py: 'sum(a * b * c for a, b, c in [' + s.map(function (x) { return '(' + x.join(', ') + ')'; }).join(', ') + '])' } });
    }
    if (kind === 'narrower or wider') {
      const W = r.int(34, 95), H = r.step(1, 2.6, 0.1), V = r.step(0.5, 1.3, 0.05), w = Math.round(W * r.step(0.32, 0.58, 0.02)), h = roundTo(H * r.step(1.2, 1.9, 0.1), 1), v = W * H * V / (w * h), way = r.pick(['in', 'out', 'depth']);
      if (v < 1.3 * V || v > 0.75 * Math.sqrt(9.81 * h)) again();
      const v2 = roundTo(v, 1), Q = way === 'out' ? w * h * v2 : W * H * V, ans = way === 'in' ? v : way === 'out' ? Q / (W * H) : Q / (w * v2);
      if (sg(Number(sg(Q, 4)) * ans / Q, 3) !== sg(ans, 3)) again();
      const plain = fx(W, 0) + ' m wide and ' + fx(H, 1) + ' m deep', gorge = fx(w, 0) + ' m wide and ' + fx(h, 1) + ' m deep';
      const story = way === 'out' ? 'In a gorge, a river is ' + gorge + ' on average, and its water moves at ' + fx(v2, 1) + ' m/s. Below the gorge the valley opens, and the river is ' + plain + '. No stream joins it on the way. How fast does the water move below the gorge?'
        : 'A river is ' + plain + ' on average, and its water moves at ' + fx(V, 2) + ' m/s. Downstream it enters a gorge, where ' + (way === 'in' ? 'it is ' + gorge + '. No stream joins it on the way. How fast does the water move in the gorge?' : 'it is only ' + fx(w, 0) + ' m wide and a float shows that the water moves at ' + fx(v2, 1) + ' m/s on average. No stream joins it on the way. How deep is the river in the gorge, on average?');
      return num({ prompt: story + ' Answer in ' + (way === 'depth' ? 'meters' : 'm/s') + ' to three significant figures.',
        answer: ans, sf: 3, unit: way === 'depth' ? 'm' : 'm/s', hints: ['What is the same in both places, if no water joins the river or leaves it?', 'The discharge ' + tex('Q = whv') + ' is the same. Find it where you know all three.'],
        why: way === 'out' ? tex('Q = ' + w + ' \\times ' + fx(h, 1) + ' \\times ' + fx(v2, 1) + ' = ' + sg(Q, 4)) + ' m³/s, so ' + tex('v = \\dfrac{' + sg(Q, 4) + '}{' + W + ' \\times ' + fx(H, 1) + '} = ' + sg(ans, 3)) + ' m/s. The water slows because the cross-section grows from ' + sg(w * h, 3) + ' to ' + sg(W * H, 3) + ' m².'
          : tex('Q = ' + W + ' \\times ' + fx(H, 1) + ' \\times ' + fx(V, 2) + ' = ' + sg(Q, 4)) + ' m³/s, so ' + (way === 'in' ? tex('v = \\dfrac{' + sg(Q, 4) + '}{' + w + ' \\times ' + fx(h, 1) + '} = ' + sg(ans, 3)) + ' m/s. The water speeds up because the cross-section shrinks from ' + sg(W * H, 3) + ' to ' + sg(w * h, 3) + ' m².'
            : tex('h = \\dfrac{' + sg(Q, 4) + '}{' + w + ' \\times ' + fx(v2, 1) + '} = ' + sg(ans, 3)) + ' m. The river makes up for the lost width partly by speed and partly by depth.'),
        meta: { kind: kind, py: way === 'in' ? V + ' * (' + W + ' / ' + w + ') * (' + H + ' / ' + h + ')' : way === 'out' ? v2 + ' * (' + w + ' / ' + W + ') * (' + h + ' / ' + H + ')' : H + ' * (' + W + ' / ' + w + ') * (' + V + ' / ' + v2 + ')' } });
    }
    if (kind === 'two channels') {
      const h1 = r.pick([0.6, 0.8, 1, 1.2, 1.5]), k = r.pick([2, 3, 4]), w2 = r.int(5, 16), w1 = k * w2, h2 = roundTo(k * h1, 1), fall = r.step(0.6, 4, 0.1), S = roundTo(fall / 1000, 4), A = w1 * h1;
      if (w1 / h1 < 12 || w2 / h2 < 1.7) again();
      const row = function (w, h) { const P = w + 2 * h, R = A / P; return [P, R, 9810 * R * S]; }, a = row(w1, h1), b = row(w2, h2), same = function (v) { return fx(9810 * roundTo(v[1], 3) * S, 1) === fx(v[2], 1); }, cells = function (v) { return [{ v: v[0], dp: 1 }, { v: v[1], dp: 3, tol: fair(v[1], 3) }, { v: v[2], dp: 1, tol: fair(v[2], 1) }]; };
      if (!same(a) || !same(b)) again();                                   // the rounded hydraulic radius leads to the same stress
      const line = function (w, h, v) { return tex('P = ' + w + ' + 2 \\times ' + fx(h, 1) + ' = ' + fx(v[0], 1)) + ' m, ' + tex('R = ' + fx(A, 1) + '/' + fx(v[0], 1) + ' = ' + fx(v[1], 3)) + ' m and ' + tex('\\tau = 1000 \\times 9.81 \\times ' + fx(v[1], 3) + ' \\times ' + S + ' = ' + fx(v[2], 1)) + ' Pa'; };
      return tb({ prompt: r.pick(['A wide, shallow river and a narrow canal beside it', 'A natural channel and the straight channel dug to replace it']) + ' run down the same slope of ' + S + ', and the water in each fills the same cross-section area, ' + fx(A, 1) + ' m². Both cross-sections are rectangles. ' + s5Water + ' Fill in the wetted perimeter to one decimal place, the hydraulic radius to three decimal places and the mean bed shear stress in pascals to one decimal place.',
        header: ['Channel', 'Wetted perimeter (m)', 'Hydraulic radius (m)', 'Shear stress (Pa)'],
        rows: [[w1 + ' m wide, ' + fx(h1, 1) + ' m deep'].concat(cells(a)), [w2 + ' m wide, ' + fx(h2, 1) + ' m deep'].concat(cells(b))],
        hints: ['The wetted perimeter is the length of bed and banks that the water touches: the bottom and two sides, not the surface.', 'The hydraulic radius is ' + tex('R = A/P') + ', and the mean shear stress is ' + tex('\\tau = \\rho g R S') + '.'],
        why: 'The wide channel: ' + line(w1, h1, a) + '. The narrow one: ' + line(w2, h2, b) + '. The same water touches less bed and bank in the narrow channel, so each square meter there feels more drag.',
        meta: { kind: kind, py: '[f(w, h) for w, h in ((' + w1 + ', ' + h1 + '), (' + w2 + ', ' + h2 + ')) for f in (lambda w, h: w + 2 * h, lambda w, h: 1 / (1 / h + 2 / w), lambda w, h: earth.bed_shear(1 / (1 / h + 2 / w), ' + S + ') * 9.81 / earth.GRAVITY)]' } });
    }
    if (kind === 'depth to move the bed') {
      const q = r.pick(s5Beds), t = r.int(q[1][0], q[1][1]), fall = roundTo(t / (9.81 * r.step(0.7, 2.8, 0.1)), 1), h = t / (9.81 * fall);
      if (fall < 0.2 || h < 0.5 || h > 3.4) again();
      return num({ prompt: 'The bed of a wide river is covered with ' + q[0] + '. Stones of this size begin to move when the shear stress on the bed reaches ' + t + ' Pa. The river falls ' + fx(fall, 1) + ' m in each kilometer. In so wide a channel the hydraulic radius is nearly equal to the depth. ' + s5Water + ' How deep must the water be for the bed to begin to move? Answer in meters to two decimal places.',
        answer: h, dp: 2, unit: 'm', hints: ['Shear stress on the bed grows with depth and with slope. The slope here is a number without units: the fall divided by the distance, both in meters.', 'Solve ' + tex('\\tau = \\rho g h S') + ' for the depth.'],
        why: 'The slope is ' + tex(fx(fall, 1) + '/1000 = ' + fx(fall / 1000, 4)) + ', so ' + tex('h = \\dfrac{' + t + '}{1000 \\times 9.81 \\times ' + fx(fall / 1000, 4) + '} = ' + fx(h, 2)) + ' m. On a slope half as steep the river would have to run twice as deep to move the same stones.',
        meta: { kind: kind, py: t + ' / (earth.bed_shear(1, ' + fall + ' / 1000) * 9.81 / earth.GRAVITY)' } });
    }
    // one river of middling depth and slope, one steep and shallow, one deep and flat, one very wide
    const c = [[r.int(11, 19), r.step(1.7, 2.5, 0.1), r.step(2.2, 3.4, 0.1)], [r.int(6, 12), r.step(0.4, 0.7, 0.1), r.step(4.6, 7.5, 0.1)], [r.int(30, 52), r.step(3.8, 5.6, 0.1), r.step(0.3, 0.6, 0.1)], [r.int(85, 140), r.step(1.1, 1.6, 0.1), r.step(0.8, 1.4, 0.1)]];
    const tau = c.map(function (x) { return 9.81 * x[0] * x[1] / (x[0] + 2 * x[1]) * x[2]; }), text = function (x) { return x[0] + ' m wide and ' + fx(x[1], 1) + ' m deep, falling ' + fx(x[2], 1) + ' m in each kilometer'; }, R0 = c[0][0] * c[0][1] / (c[0][0] + 2 * c[0][1]);
    if (tau.slice(1).some(function (v) { return v > 0.85 * tau[0]; }) || fx(9.81 * roundTo(R0, 3) * c[0][2], 0) !== fx(tau[0], 0)) again();
    return mc(r, { prompt: r.pick(['Four rivers run full to their banks after rain.', 'Four rivers are in flood and just fill their channels.']) + ' Each channel is nearly a rectangle. ' + s5Water + ' In which river is the mean shear stress on the bed and banks greatest?',
      right: text(c[0]), wrong: c.slice(1).map(text),
      hints: ['Neither the depth nor the slope decides alone. The stress goes with the two multiplied together.', tex('\\tau = \\rho g R S') + ', where the hydraulic radius ' + tex('R') + ' is the cross-section area divided by the wetted perimeter, width plus twice the depth.'],
      why: 'In the river ' + c[0][0] + ' m wide ' + tex('R = \\dfrac{' + c[0][0] + ' \\times ' + fx(c[0][1], 1) + '}{' + c[0][0] + ' + 2 \\times ' + fx(c[0][1], 1) + '} = ' + fx(R0, 3)) + ' m and ' + tex('\\tau = 1000 \\times 9.81 \\times ' + fx(R0, 3) + ' \\times ' + fx(c[0][2] / 1000, 4) + ' = ' + fx(tau[0], 0)) + ' Pa. The steepest river is so shallow that it reaches only ' + fx(tau[1], 0) + ' Pa, the deepest is so flat that it reaches ' + fx(tau[2], 0) + ' Pa, and the widest reaches ' + fx(tau[3], 0) + ' Pa.',
      meta: { kind: kind } });
  };

  // rivers in flood: [name, discharge in m3/s, fall in m per km, width in m]
  const s5Floods = [['A mountain river in flood', [40, 180, 5], [8, 24, 0.5], [12, 30, 1]], ['A river in flood among foothills', [150, 600, 10], [2, 6, 0.1], [32, 80, 1]], ['A river in flood on a broad plain', [400, 2400, 50], [0.2, 0.9, 0.1], [90, 260, 5]]];
  const s5Dated = function (ka) { return ka <= 42 ? 'Charcoal in the gravel has a calibrated radiocarbon age of ' + s5Num(1000 * ka) + ' years. ' : 'Luminescence shows that sand in the gravel was buried ' + s5Num(1000 * ka) + ' years ago. '; };

  G['S5-05'] = function (r) {
    const kind = r.pick(['power on the bed', 'cutting rate', 'steady cutting', 'down the river', 'fastest interval']);
    if (kind === 'power on the bed') {
      const q = r.pick(s5Floods), Q = r.step.apply(null, q[1]), fall = r.step.apply(null, q[2]), w = r.step.apply(null, q[3]), p = 9.81 * Q * fall / w;
      if (Q / w < 2 || Q / w > 14) again();
      return num({ prompt: q[0] + ' carries ' + s5Num(Q) + ' m³/s through a channel ' + w + ' m wide that falls ' + fx(fall, 1) + ' m in each kilometer. ' + s5Water + ' How much power does the falling water spend on each square meter of the bed? Answer in W/m² to three significant figures.',
        answer: p, sf: 3, unit: 'W/m²', hints: ['Find the power along one meter of the river first: the weight of the water that passes in a second, times the drop in that meter.', 'That is ' + tex('\\Omega = \\rho g Q S') + ' in watts for each meter of length. Spread it over the width of the bed.'],
        why: tex('\\dfrac{\\rho g Q S}{w} = \\dfrac{1000 \\times 9.81 \\times ' + s5Tex(Q) + ' \\times ' + fx(fall / 1000, 4) + '}{' + w + '} = ' + s5Sf(p)) + ' W/m². If a gorge squeezed the same flood to half the width at the same slope, each square meter of its bed would take twice the power.',
        meta: { kind: kind, py: 'earth.stream_power(' + Q + ', ' + fall + ' / 1000) * 9.81 / earth.GRAVITY / ' + w } });
    }
    if (kind === 'cutting rate') {
      const ka = r.int(14, 200), rock = Math.round(ka * r.pick([0.12, 0.16, 0.2, 0.26, 0.33, 0.42, 0.55, 0.7, 0.9])), cap = r.int(2, 8), rate = rock / ka;
      if (rock < 5 || rock > 95 || rate < 0.105) again();
      return num({ prompt: 'A flat terrace stands ' + (rock + cap) + ' m above the bed of a river that flows on bare rock. The uppermost ' + cap + ' m of the terrace are river gravel, and the rest is rock. ' + s5Dated(ka) + 'How fast has the river cut into the rock since it left the gravel behind? Answer in mm per year to two decimal places.',
        answer: rate, dp: 2, unit: 'mm/yr', hints: ['When the gravel was laid down, the river flowed over the rock just beneath it. How far below that surface is the bed now?', 'Divide the depth of rock that was cut by the age. One meter in 1,000 years is 1 mm per year.'],
        why: 'The river has cut ' + tex((rock + cap) + ' - ' + cap + ' = ' + rock) + ' m of rock, and ' + tex('\\dfrac{' + s5Tex(1000 * rock) + '\\ \\text{mm}}{' + s5Tex(1000 * ka) + '\\ \\text{years}} = ' + fx(rate, 2)) + ' mm per year. Taking the whole height of the terrace would count the gravel as rock and give ' + fx((rock + cap) / ka, 2) + ' mm per year.',
        meta: { kind: kind, py: '1000 * (' + (rock + cap) + ' - ' + cap + ') / ' + 1000 * ka } });
    }
    if (kind === 'steady cutting') {
      const a1 = r.int(18, 140), h1 = Math.round(a1 * r.pick([0.15, 0.2, 0.28, 0.36, 0.45, 0.6, 0.8])), byAge = r.int(0, 1) === 1, h2 = Math.round(h1 * r.step(1.4, 2.8, 0.1)), a2 = byAge ? a1 * h2 / h1 : Math.round(a1 * r.step(1.3, 2.6, 0.05)), high = h1 * a2 / a1;
      if (h1 < 8 || h2 > 160 || a2 > 380 || high > 160) again();
      const pace = Number(sg(h1 / a1, 3));                                  // a learner who goes by way of the rate must get the key too
      if (Math.abs(byAge ? Math.round(h2 / pace) - a2 : Math.round(pace * a2) - high) > 1) again();
      const given = r.pick(['Two terraces stand above a river that is cutting down into rock.', 'A river in a rising mountain range has left two terraces on the side of its valley.']) + ' The rock surface of the lower one is ' + h1 + ' m above the river bed, and ' + s5Num(1000 * a1) + ' years have passed since the river flowed there. ';
      return num({ prompt: given + (byAge ? 'The rock surface of the higher one is ' + h2 + ' m above the bed, and nothing on it can be dated. If the river has cut down at one steady rate, for how long has the higher terrace been dry? Answer in thousands of years, to the nearest whole number.'
          : 'The higher one is ' + s5Num(1000 * a2) + ' years old, but a landslide hides its rock surface. If the river has cut down at one steady rate, how high above the bed should that surface be? Answer to the nearest meter.'),
        answer: byAge ? a2 : high, dp: 0, tol: 1, unit: byAge ? 'thousand years' : 'm', hints: ['What does the lower terrace tell you about the rate of cutting?', byAge ? 'At one steady rate the time grows in proportion to the height.' : 'At one steady rate the height grows in proportion to the time.'],
        why: byAge ? tex(a1 + ' \\times \\dfrac{' + h2 + '}{' + h1 + '} = ' + fx(a2, 0)) + ' thousand years, at a steady ' + sg(h1 / a1, 3) + ' mm per year. Rivers often cut in bursts, so an age like this is an estimate and not a date.'
          : tex(h1 + ' \\times \\dfrac{' + a2 + '}{' + a1 + '} = ' + fx(high, 0)) + ' m, at a steady ' + sg(h1 / a1, 3) + ' mm per year. If drilling found the surface at another height, the river did not cut at one steady rate.',
        meta: { kind: kind, py: byAge ? h2 + ' / (' + h1 + ' / ' + a1 + ')' : a2 + ' / (' + a1 + ' / ' + h1 + ')' } });
    }
    if (kind === 'down the river') {
      const k = r.step(2.8, 4.2, 0.2), reach = [['In the mountains', r.int(4, 18), r.step(12, 36, 1)], ['In the foothills', r.int(35, 110), r.step(2.5, 7.5, 0.5)], ['On the plain', r.step(180, 700, 10), r.step(0.2, 0.8, 0.1)]].map(function (x) { return x.concat(Math.round(k * Math.sqrt(x[1]))); });
      const W = reach.map(function (x) { return 9.81 * x[1] * x[2]; }), u = W.map(function (p, i) { return p / reach[i][3]; }), top = W.indexOf(Math.max.apply(null, W));
      if (W.some(function (p, i) { return i !== top && p > 0.93 * W[top]; }) || u[0] < 1.05 * u[1] || u[1] < 1.05 * u[2]) again();
      return tb({ prompt: r.pick(['A river gathers water on its way down while its slope falls off. Three reaches are measured on one day. ', 'Three reaches of one river are surveyed on the same day, from its upper valley to the plain. ']) + s5Water + ' Fill in the stream power for each meter of channel length, to the nearest whole number, and the power on each square meter of bed, to one decimal place.',
        header: ['Reach', 'Discharge (m³/s)', 'Fall (m per km)', 'Width (m)', 'Power per meter of length (W/m)', 'Power on the bed (W/m²)'],
        rows: reach.map(function (x, i) { return [x[0], String(x[1]), fx(x[2], 1), String(x[3]), { v: W[i], dp: 0, tol: fair(W[i], 0) }, { v: u[i], dp: 1, tol: fair(u[i], 1) }]; }),
        hints: ['Turn each fall into a slope without units: meters down for each meter along.', 'The power per meter of length is ' + tex('\\Omega = \\rho g Q S') + '. Divide it by the width for the power on the bed.'],
        why: reach.map(function (x, i) { return x[0] + ', ' + tex('9810 \\times ' + x[1] + ' \\times ' + fx(x[2] / 1000, 4) + ' = ' + s5Tex(W[i])) + ' W/m, which over a width of ' + x[3] + ' m is ' + fx(u[i], 1) + ' W/m²'; }).join('. ') + '. ' +
          (top === 0 ? 'The mountain reach leads on both counts: its steep slope outweighs its small flow.' : (top === 1 ? 'The middle reach has the most power for each meter of its length, because it already has much water and still a good slope' : 'The reach on the plain has the most power for each meter of its length, because of its great flow') + ', yet each square meter of bed is worked hardest upstream, where the channel is steep and narrow.'),
        meta: { kind: kind, py: '[v for q, s, w in (' + reach.map(function (x) { return '(' + x[1] + ', ' + x[2] + ', ' + x[3] + ')'; }).join(', ') + ') for v in (q * s * 9.81, q / w * s * 9.81)]' } });
    }
    // heights and ages from the top of the flight down to the river; the fastest interval is neither the highest step nor the longest wait
    const ages = [r.int(118, 178), r.int(66, 98), r.int(38, 52), r.int(12, 24), 0], rates = r.shuffle([r.step(0.16, 0.3, 0.02), r.step(0.36, 0.5, 0.02), r.step(0.56, 0.7, 0.02), r.step(0.95, 1.3, 0.05)]), step = rates.map(function (v, i) { return Math.round(v * (ages[i] - ages[i + 1])); }), rate = step.map(function (d, i) { return d / (ages[i] - ages[i + 1]); });
    const best = rate.indexOf(Math.max.apply(null, rate)), high = [0, 1, 2, 3].map(function (i) { return step.slice(i).reduce(function (a, b) { return a + b; }, 0); }), mean = high.map(function (h, i) { return h / ages[i]; }), when = function (i) { return i < 3 ? 'Between ' + s5Num(1000 * ages[i]) + ' and ' + s5Num(1000 * ages[i + 1]) + ' years ago' : 'In the last ' + s5Num(1000 * ages[3]) + ' years'; };
    if (step[best] >= Math.max.apply(null, step) || rate.some(function (v, i) { return i !== best && v > 0.8 * rate[best]; }) || step.some(function (d) { return d < 4; })) again();
    return mc(r, { prompt: r.pick(['Four rock terraces step down to a river.', 'A gorge has four rock terraces on one side, one above the other.']) + ' Their rock surfaces stand ' + s5And(high.map(String)) + ' m above the river bed, and the river left them ' + s5And(ages.slice(0, 4).map(function (a) { return s5Num(1000 * a); })) + ' years ago, in the same order. When did the river cut down fastest?',
      right: when(best), wrong: [0, 1, 2, 3].filter(function (i) { return i !== best; }).map(when),
      hints: ['The height and the age of one terrace give only an average rate since that time. Look at the steps between one terrace and the next.', 'For each step divide the difference in height by the difference in age. The lowest step ends at the river bed today.'],
      why: 'From the oldest step to the youngest the rates are ' + s5And(step.map(function (d, i) { return tex(d + '/' + (ages[i] - ages[i + 1]) + ' = ' + fx(rate[i], 2)); })) + ' m per thousand years, which is the same as mm per year. The greatest drop, ' + Math.max.apply(null, step) + ' m, took so long that it is not the fastest.',
      meta: { kind: kind } });
  };

  const s5Finds = ['Charcoal from a hearth under river gravel', 'A log at the base of a landslide', 'Peat from the bottom of a bog', 'A twig from the lowest mud of a lake'];
  // beryllium-10 atoms formed in a gram of quartz in a year, by height
  const s5Sites = [['near sea level', [4.2, 4.9, 0.1]], ['at 1,000 m above sea level', [8.6, 10.2, 0.1]], ['at 2,000 m above sea level', [17.5, 20.5, 0.1]], ['at 3,000 m above sea level', [32, 38, 0.5]]];
  const s5Slow = 'Beryllium-10 decays too slowly to matter here.';

  G['S5-11'] = function (r) {
    const kind = r.pick(['radiocarbon age', 'modern carbon', 'exposure age', 'boulders on a moraine', 'oldest moraine']);
    if (kind === 'radiocarbon age') {
      const F = roundTo(Math.exp(-r.int(1100, 29000) / 8033), 4), t = E().radiocarbonAge(F);
      return num({ prompt: r.pick(s5Finds) + ' holds ' + fx(F, 4) + ' times as much carbon-14, for the same amount of carbon, as the modern standard. By agreement, conventional radiocarbon ages use a mean life of 8,033 years for carbon-14. What is the conventional radiocarbon age of the sample? Answer in years, to the nearest 10 years.',
        answer: t, near: 10, unit: 'years', hints: ['Once a plant dies it takes in no more carbon-14, and what it holds falls off exponentially.', tex('F = e^{-t/8033}') + ', so ' + tex('t = -8033\\ln F') + '.'],
        why: tex('t = -8033 \\ln ' + fx(F, 4) + ' = ' + s5Tex(10 * Math.round(t / 10))) + ' years before 1950. This is not yet a calendar age: the air has not always held the same share of carbon-14, so the result must still be calibrated.',
        meta: { kind: kind, py: 'earth.radiocarbon_age(' + F + ')' } });
    }
    if (kind === 'modern carbon') {
      const T = r.step(12000, 42000, 500), m = r.pick([1, 2, 3, 4, 5, 6, 8]), F0 = Math.exp(-T / 8033), F = m / 100 + (1 - m / 100) * F0, t = E().radiocarbonAge(F);
      if (T - t < 400 || sg(m / 100 + (1 - m / 100) * Number(F0.toPrecision(4)), 4) !== sg(F, 4) || s5Three(E().radiocarbonAge(Number(F.toPrecision(4)))) !== s5Three(t)) again();
      return num({ prompt: r.pick(['Charcoal', 'Wood', 'Peat']) + ' with a true radiocarbon age of ' + s5Num(T) + ' years has been spoiled by ' + r.pick(['young rootlets', 'mold that grew on it in storage', 'plant acids that seeped down from the soil']) + ', and ' + m + '% of the carbon in the sample is now modern. Radiocarbon ages use a mean life of 8,033 years, and modern carbon has ' + tex('F = 1') + '. What radiocarbon age will the laboratory report? Answer in years to three significant figures.',
        answer: t, sf: 3, unit: 'years', hints: ['Work with the carbon-14 and not with the ages. How much of the modern amount does the old carbon still hold?', 'Mix the two in proportion, ' + tex('F = ' + fx(m / 100, 2) + ' \\times 1 + ' + fx(1 - m / 100, 2) + ' \\times F_\\text{old}') + ', and turn the mixture into an age with ' + tex('t = -8033\\ln F') + '.'],
        why: 'The old carbon still holds ' + tex('e^{-' + T + '/8033} = ' + sg(F0, 4)) + ' of the modern amount, so ' + tex('F = ' + fx(m / 100, 2) + ' + ' + fx(1 - m / 100, 2) + ' \\times ' + sg(F0, 4) + ' = ' + sg(F, 4)) + ' and ' + tex('t = -8033 \\ln ' + sg(F, 4) + ' = ' + s5Tex(s5Three(t))) + ' years. That is about ' + s5Num(Number((T - t).toPrecision(2))) + ' years too young. The older the sample, the more damage a little modern carbon does.',
        meta: { kind: kind, py: '-8033 * (math.log(' + m + ' * math.exp(' + T + ' / 8033) + 100 - ' + m + ') - math.log(100)) + ' + T } });
    }
    const site = r.pick(s5Sites), P = r.step.apply(null, site[1]);
    if (kind === 'exposure age') {
      const q = r.pick([['a granite boulder on the crest of a moraine', 'The boulder has not worn down since the glacier left it.', 'How long has the boulder been exposed?'], ['a ledge of bedrock that a glacier scraped clean', 'The ledge has not worn down since the ice melted.', 'How long ago did the ice melt from it?'], ['a cobble on an old river terrace', '', 'How long ago was the terrace left dry?']]);
      const T = q[1] ? r.step(9.5, 23, 0.1) : r.step(14, 46, 0.1), old = q[1] ? 0 : s5Three(1000 * P * r.step(1.2, 4, 0.1)), N = s5Three(1000 * P * T + old), t = (N - old) / P / 1000;
      if (Math.abs(roundTo(s5Three(N - old) / P / 1000, 1) - t) > 0.1) again();
      return num({ prompt: 'Quartz from the top of ' + q[0] + ', ' + site[0] + ', holds ' + tex(tsg(N, 3)) + ' atoms of beryllium-10 per gram. At that height ' + fx(P, 1) + ' atoms form in each gram every year. ' + (q[1] || 'Cobbles in the river bed today already hold ' + tex(tsg(old, 3)) + ' atoms per gram, gathered while they lay on the slopes upstream, and those on the terrace began with as many. The terrace has not worn down.') + ' ' + s5Slow + ' ' + q[2] + ' Answer in thousands of years to one decimal place.',
        answer: t, dp: 1, unit: 'thousand years', hints: [q[1] ? 'Cosmic rays make beryllium-10 in quartz at the surface, at a steady rate. The atoms are the ticks of a clock.' : 'Which of the atoms formed after the cobble came to rest on the terrace?', 'The time is the number of atoms gained at the surface divided by the number formed each year, ' + tex('t = N/P') + '.'],
        why: tex(q[1] ? 't = \\dfrac{' + tsg(N, 3) + '}{' + fx(P, 1) + '} = ' + s5Tex(10 * Math.round(100 * t)) : 't = \\dfrac{' + tsg(N, 3) + ' - ' + tsg(old, 3) + '}{' + fx(P, 1) + '} = ' + s5Tex(10 * Math.round(100 * t))) + ' years, or ' + fx(t, 1) + ' thousand years. ' + (q[1] ? 'If the surface has worn down after all, atoms were lost with the rock and the true age is greater.' : 'Counting the atoms that the cobble brought with it would make the terrace ' + fx(N / P / 1000, 1) + ' thousand years old.'),
        meta: { kind: kind, py: '(' + N / 1000 + ' - ' + old / 1000 + ') / ' + P } });
    }
    if (kind === 'boulders on a moraine') {
      const T = r.step(11.5, 24, 0.1), odd = r.int(0, 3), late = r.int(0, 1) === 1, N = [0, 1, 2, 3].map(function (i) { return s5Three(1000 * P * T * (i === odd ? (late ? r.step(0.42, 0.66, 0.02) : r.step(1.5, 2.1, 0.05)) : r.step(0.95, 1.05, 0.01))); });
      const t = N.map(function (n) { return n / P / 1000; }), kept = t.filter(function (x, i) { return i !== odd; }), mean = (kept[0] + kept[1] + kept[2]) / 3;
      if (Math.max.apply(null, kept) - Math.min.apply(null, kept) < 0.3 || fx(kept.reduce(function (a, x) { return a + roundTo(x, 1); }, 0) / 3, 1) !== fx(mean, 1)) again();
      const q = r.pick([['on the crest of one moraine', 'long after the glacier left', 'before the glacier picked it up'], ['on the deposit of one ancient rockslide', 'long after the slide', 'before it fell']]);
      return tb({ prompt: 'Four boulders ' + q[0] + ', ' + site[0] + ', are sampled for beryllium-10. At that height ' + fx(P, 1) + ' atoms form in each gram of quartz every year. ' + s5Slow + ' Three of the boulders agree within about a tenth of their age and one does not. Fill in the exposure ages without erosion and the mean age of the three that agree, in thousands of years to one decimal place.',
        header: ['Boulder', 'Beryllium-10 (atoms per gram)', 'Exposure age (thousand years)'],
        rows: N.map(function (n, i) { return ['Boulder ' + (i + 1), tex(tsg(n, 3)), { v: t[i], dp: 1, tol: fair(t[i], 1) }]; }).concat([['Mean of the three that agree', '', { v: mean, dp: 1, tol: 0.1 }]]),
        hints: ['Each boulder is a clock of its own: divide its atoms by the number formed in a year.', 'Leave out the boulder that does not fit before you take the mean.'],
        why: 'The ages ' + tex('N/P') + ' are ' + s5And(t.map(function (x) { return fx(x, 1); })) + ' thousand years, and ' + tex('(' + kept.map(function (x) { return fx(x, 1); }).join(' + ') + ')/3 = ' + fx(mean, 1)) + ' thousand years. ' + (late ? 'The young one may have rolled over or come out of the soil ' + q[1] + '.' : 'The old one may have stood in the open on a cliff ' + q[2] + ', and brought atoms with it.'),
        meta: { kind: kind, py: '(lambda a: a + [(sum(a) - a[' + odd + ']) / 3])([n / ' + P + ' for n in (' + N.map(function (n) { return n / 1000; }).join(', ') + ')])' } });
    }
    // high places make atoms fast, so the moraine with the most atoms is not the oldest, and neither is the one where they form most slowly
    const m = [[1, r.step(19, 26, 0.1)], [3, r.step(8.5, 12, 0.1)], [0, r.step(10.5, 15.5, 0.1)], [2, r.step(12, 16, 0.1)]].map(function (x) { const p = r.step.apply(null, s5Sites[x[0]][1]), n = s5Three(1000 * p * x[1]); return { p: p, n: n, t: n / p / 1000 }; }), say = function (x) { return tex(tsg(x.n, 3)) + ' atoms per gram, where ' + fx(x.p, 1) + ' form each year'; };
    if (m[1].n < 1.1 * Math.max(m[0].n, m[3].n)) again();
    return mc(r, { prompt: r.pick(['Glaciers left four moraines at different heights in one mountain range.', 'Four moraines lie at different heights between a coast and the mountains behind it.']) + ' Boulders on each are measured for beryllium-10, which cosmic rays make in quartz at the surface, faster at greater height. The boulders have not worn down. ' + s5Slow + ' Which moraine is the oldest?',
      right: say(m[0]), wrong: m.slice(1).map(say),
      hints: ['A bucket under a fast tap fills sooner than one under a slow tap. What do you need besides the number of atoms?', 'The exposure age is ' + tex('t = N/P') + ', the atoms per gram divided by the atoms formed in a gram each year.'],
      why: 'The oldest has ' + tex('\\dfrac{' + tsg(m[0].n, 3) + '}{' + fx(m[0].p, 1) + '} = ' + s5Tex(100 * Math.round(10 * m[0].t))) + ' years. The moraine with the most atoms gives ' + s5Num(100 * Math.round(10 * m[1].t)) + ' years, because they form fast there. The one where they form most slowly gives ' + s5Num(100 * Math.round(10 * m[2].t)) + ' years, and the other ' + s5Num(100 * Math.round(10 * m[3].t)) + ' years.',
      meta: { kind: kind } });
  };
