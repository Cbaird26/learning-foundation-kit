  // ---------------------------------------------------------------------------------------------------------------------
  // S8, hydrology: the water balance, runoff by curve number, flow in open channels and stream gauging, flood frequency
  // ---------------------------------------------------------------------------------------------------------------------
  // a number as text, with commas from 10,000 up; the same inside math; inside math with a negative number in parentheses;
  // n significant figures written out in full; the distance of x from the nearest rounding boundary at d decimals, in units of the last place
  const s8N = function (x, d) {
    const p = fx(x, d || 0).split('.');
    if (p[0].replace('-', '').length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return p.join('.');
  };
  const s8T = function (x, d) { return s8N(x, d).replace(/,/g, '{,}'); };
  const s8P = function (x, d) { return x < 0 ? '(' + s8T(x, d) + ')' : s8T(x, d); };
  const s8S = function (x, n) {
    const e = parts(x, n)[1], k = Math.pow(10, Math.max(0, e - n + 1));
    return e < n ? fx(x, n - 1 - e) : s8N(roundTo(x / k, 0) * k, 0);
  };
  const s8Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };

  // basins: [what it is, rain and snow in a year (mm), evapotranspiration in a year (mm), area (km²)]
  const s8Basins = [
    ['a forested basin in rainy hills', [1180, 1620, 10], [580, 760, 10], [24, 180, 2]],
    ['a basin of farms and woodlots', [780, 1020, 10], [520, 660, 10], [60, 420, 5]],
    ['a grassland basin on dry plains', [390, 520, 5], [330, 440, 5], [180, 900, 10]],
    ['a cold mountain basin', [940, 1480, 10], [330, 480, 10], [30, 240, 2]]
  ];
  G['S8-01'] = function (r) {
    const kind = r.pick(['evapotranspiration', 'mean discharge', 'lake', 'worksheet', 'storage']);
    if (kind === 'lake') {
      const mo = r.pick([['June', 30], ['July', 31], ['August', 31], ['September', 30]]), w = r.pick([['lake', 'on sandy ground'], ['reservoir', 'behind a low dam']]);
      const A = r.step(0.8, 4.8, 0.1), rain = r.int(22, 96), ev = r.int(95, 160), lev = r.step(-90, 30, 5), qi = r.step(0.2, 1.2, 0.01);
      const qo = roundTo(qi + (rain - ev - r.int(20, 110) - lev) * A / (86.4 * mo[1]), 2), net = 1000 * (qi - qo) * 86400 * mo[1] / (A * 1e6), out = rain - ev + net - lev;
      if (qo < 0.05 || Math.abs(qi - qo) < 0.015 || out < 15 || out > 130) again();
      return num({ prompt: 'In ' + mo[0] + ', a month of ' + mo[1] + ' days, a ' + w[0] + ' of ' + fx(A, 1) + ' km² ' + w[1] + ' received ' + rain + ' mm of rain and lost ' + ev + ' mm to evaporation. Streams brought in ' + fx(qi, 2) + ' m³/s on average, and ' + fx(qo, 2) +
        ' m³/s left by the outlet. The water level ' + (lev < 0 ? 'fell by ' + (-lev) + ' mm' : lev > 0 ? 'rose by ' + lev + ' mm' : 'was the same at the end as at the start') + '. How much water seeped out through the bed, as a depth over the whole ' + w[0] + '? A day has 86,400 s. Answer in millimeters, to the nearest millimeter.',
        answer: out, dp: 0, unit: 'mm', hints: ['Turn the difference between the streams into a depth: its volume for the month divided by the area of the water.', 'What came in, minus what is known to have left, minus the rise of the level, went through the bed. A fall of the level is a negative rise.'],
        why: 'The streams together gave ' + tex('1000 \\times \\dfrac{(' + fx(qi, 2) + ' - ' + fx(qo, 2) + ') \\times 86{,}400 \\times ' + mo[1] + '}{' + fx(A, 1) + ' \\times 10^6} = ' + fx(net, 1)) + ' mm. So ' + tex(rain + ' - ' + ev + ' + ' + s8P(net, 1) + ' - ' + s8P(lev, 0) + ' = ' + fx(out, 0)) +
          ' mm seeped away. Nobody measured this term: it is what the others leave over, and it carries all their errors.',
        meta: { kind: kind, py: '((' + qi + ' - ' + qo + ') * 86400 * ' + mo[1] + ' + (' + rain + ' - ' + ev + ' - (' + lev + ')) * ' + A + ' * 1000) / (' + A + ' * 1000)' } });
    }
    if (kind === 'storage') {
      const dry = r.int(0, 1) === 1, A = r.step(40, 260, 5), P = dry ? r.step(90, 210, 5) : r.step(260, 480, 5), Q = dry ? r.step(20, 60, 5) : r.step(90, 200, 5), ET = dry ? r.step(240, 360, 5) : r.step(40, 85, 5);
      const d = P - Q - ET, v = Math.abs(d) * A / 1000, w = (dry ? P - Q : P - ET) * A / 1000;
      if (Math.abs(d) < 30 || Math.abs(d) > 240 || w <= 0 || !spread([v, 10 * v, w], 0.1)) again();      // no soil gives or takes more than some 240 mm in a season
      const say = function (x) { return (x < 0 ? 'It shrank by ' : 'It grew by ') + s8S(Math.abs(x), 3) + ' million m³'; };
      return mc(r, { prompt: 'Over a ' + (dry ? 'dry summer' : 'wet winter') + ' a basin of ' + A + ' km² got ' + P + ' mm of rain. Streams carried ' + Q + ' mm of water out of it, and ' + ET + ' mm went back to the air by evapotranspiration. What happened to the water stored in its soil and ground?',
        right: say(dry ? -v : v), wrong: [say(dry ? v : -v), say(dry ? -10 * v : 10 * v), say(w)],
        hints: ['What came in and did not go out is still there. What went out and did not come in was taken from storage.', 'One millimeter of water over one square kilometer is 1,000 m³.'],
        why: tex(P + ' - ' + Q + ' - ' + ET + ' = ' + d) + ' mm over the basin, and ' + tex(Math.abs(d) + ' \\times ' + A + ' \\times 1{,}000 = ' + s8T(Math.abs(d) * A * 1000)) + ' m³. ' + (dry ? 'Plants and streams drew on water that had been stored before the summer.' : 'The gain refills the soil and the ground, which will feed the streams when the rain stops.'),
        meta: { kind: kind } });
    }
    const b = r.pick(s8Basins), P = r.step.apply(null, b[1]), E0 = r.step.apply(null, b[2]), dS = r.pick([0, 0, -30, -25, -20, -15, 15, 20, 25, 30]), left = P - E0 - dS;
    const A = kind === 'worksheet' ? r.step(30, 180, 2) : r.step.apply(null, b[3]);
    if (left < 25 || (P < 600 && left > 100)) again();                  // a dry basin sheds little of its rain
    const store = dS === 0 ? 'the ground held as much water at the end of the year as at the start' : 'the water stored in the ground ' + (dS > 0 ? 'grew' : 'shrank') + ' by ' + Math.abs(dS) + ' mm';
    const less = dS === 0 ? '' : ' - ' + s8P(dS, 0);
    if (kind === 'evapotranspiration') {
      const q = Number(sg(left * A / 31536, 3)), R = 1000 * q * 31536000 / (A * 1e6), ET = P - R - dS, share = Math.round(100 * ET / P), whole = P - roundTo(R, 0) - dS;
      return num({ prompt: 'In one year ' + b[0] + ', ' + A + ' km² in area, received ' + P + ' mm of rain and snow. The stream that drains it carried ' + sg(q, 3) + ' m³/s on average, and ' + store + '. How much water went back to the air by evapotranspiration, as a depth over the basin? Take a year as 31,536,000 s. Answer in millimeters, to the nearest 10 mm.',
        answer: ET, near: 10, unit: 'mm', hints: ['Water that falls on the basin leaves by the stream, goes back to the air, or stays in the ground.', "Turn the stream into a depth first: a year's volume of water divided by the area of the basin."],
        why: 'The stream carried ' + tex('1000 \\times \\dfrac{' + sg(q, 3) + ' \\times 31{,}536{,}000}{' + A + ' \\times 10^6} = ' + fx(R, 0)) + ' mm. That leaves ' + tex(P + ' - ' + fx(R, 0) + less + ' = ' + whole) + ' mm' + (whole % 10 ? ', or ' + fx(10 * roundTo(ET / 10, 0), 0) + ' mm to the nearest 10. ' : '. ') +
          (share >= 70 ? 'The air took back ' + share + '% of what fell, far more than the stream carried off.' : ET > R ? 'The air took back ' + share + '% of what fell, more than the stream carried off.' : 'The air took back only ' + share + '% of what fell; in so wet or so cold a place the stream carries more.'),
        meta: { kind: kind, py: '(' + (P - dS) + ' * ' + A + ' * 1000 - ' + q + ' * 31536000) / (' + A + ' * 1000)' } });
    }
    if (kind === 'mean discharge') {
      const q = left / 1000 * A * 1e6 / 31536000, q0 = (P - E0) / 1000 * A * 1e6 / 31536000;
      return num({ prompt: 'In one year ' + b[0] + ', ' + A + ' km² in area, received ' + P + ' mm of rain and snow. Evapotranspiration took ' + E0 + ' mm of it, and ' + store + '. What was the mean discharge of the stream that drains the basin? Take a year as 31,536,000 s. Answer in m³/s to three significant figures.',
        answer: q, sf: 3, unit: 'm³/s', hints: ['Find the depth of water that is left for the stream.', 'That depth in meters times the area in square meters is the volume of a year. Spread it over the seconds of the year.'],
        why: tex(P + ' - ' + E0 + less + ' = ' + left) + ' mm is left for the stream, and ' + tex('\\dfrac{' + sg(left / 1000, 3) + ' \\times ' + A + ' \\times 10^6}{31{,}536{,}000} = ' + sg(q, 3)) + ' m³/s. ' +
          (dS === 0 ? 'This is a mean: a few storms or weeks of melting carry much of the water, and on most days the stream runs lower.' : 'Leaving out the change in storage would have given ' + sg(q0, 3) + ' m³/s.'),
        meta: { kind: kind, py: '(' + P + ' - ' + E0 + ' - (' + dS + ')) * ' + A + ' / 31536' } });
    }
    const VP = P * A / 1000, VQ = roundTo(left * A / 1000, 1), R = 1000 * VQ / A, VS = dS * A / 1000, ET = P - R - dS, VE = VP - VQ - VS;
    if (VQ < 5 || [VP, R, VS, ET, VE].some(function (x) { return x !== 0 && s8Edge(x, 1) < 0.08; })) again();
    const rows = [['Rain and snow', String(P), { v: VP, dp: 1 }], ['Streamflow at the outlet', { v: R, dp: 1 }, fx(VQ, 1)]];
    if (dS) rows.push(['Change in storage', (dS < 0 ? '−' : '') + Math.abs(dS), { v: VS, dp: 1 }]);
    rows.push(['Evapotranspiration', { v: ET, dp: 1 }, { v: VE, dp: 1 }]);
    return tb({ prompt: 'Complete the water balance for one year of ' + b[0] + ', ' + A + ' km² in area. ' + (dS ? 'A gain in storage counts as positive and a loss as negative. ' : 'The water stored in the ground did not change over the year. ') + 'Give depths in millimeters over the basin and volumes in millions of cubic meters, all to one decimal place.',
      header: ['Part of the balance', 'Depth (mm)', 'Volume (million m³)'], rows: rows,
      hints: ['One millimeter of water over one square kilometer is 1,000 m³.', 'Evapotranspiration is what is left of the rain and snow after the stream and the change in storage are taken away, in either unit.'],
      why: 'Rain and snow: ' + tex(P + ' \\times ' + A + ' / 1000 = ' + fx(VP, 1)) + ' million m³. Streamflow: ' + tex('1000 \\times ' + fx(VQ, 1) + ' / ' + A + ' = ' + fx(R, 1)) + ' mm. ' + (dS ? 'Storage: ' + tex(s8P(dS, 0) + ' \\times ' + A + ' / 1000 = ' + fx(VS, 1)) + ' million m³. ' : '') +
        'Evapotranspiration: ' + tex(P + ' - ' + fx(R, 1) + less + ' = ' + fx(ET, 1)) + ' mm, which is ' + fx(VE, 1) + ' million m³. The balance closes in either unit, and depths let basins of different size be compared.',
      meta: { kind: kind, py: '[' + ['1e-3 * ' + P + ' * ' + A, VQ + ' / ' + A + ' * 1000'].concat(dS ? ['1e-3 * (' + dS + ') * ' + A] : []).concat([P + ' - (' + dS + ') - ' + VQ + ' / ' + A + ' * 1000', '(' + P + ' - (' + dS + ')) * ' + A + ' / 1000 - ' + VQ]).join(', ') + ']' } });
  };

  // ground covers and their curve numbers on soils of hydrologic groups B, C and D (tables of the Natural Resources Conservation Service)
  const s8Covers = [
    ['woods with a deep litter', [55, 70, 77]], ['a hay meadow', [58, 71, 78]], ['well-kept pasture', [61, 74, 80]], ['corn in straight rows', [78, 85, 89]],
    ['houses on quarter-acre lots', [75, 83, 87]], ['freshly graded bare ground', [86, 91, 94]], ['a shopping center', [92, 94, 95]]
  ];
  // watersheds with a gauge: [what it is, curve numbers such ground may have]
  const s8Sheds = [['a small wooded watershed', [56, 72, 1]], ['a small farmed watershed', [72, 86, 1]], ['a small watershed of houses and streets', [78, 90, 1]]];
  G['S8-05'] = function (r) {
    const kind = r.pick(['runoff', 'rain before runoff', 'curve number', 'before and after', 'larger storm']);
    const use = tex('S = 25{,}400/\\mathrm{CN} - 254') + ' in millimeters and an initial abstraction of ' + tex('0.2S'), rule = tex('Q = \\dfrac{(P - 0.2S)^2}{P + 0.8S}');
    const sOf = function (cn) { return 25400 / cn - 254; }, qOf = function (p, cn) { const s = sOf(cn), n = p - 0.2 * s; return n <= 0 ? 0 : n * n / (n + s); };
    if (kind === 'curve number') {
      const w = r.pick(s8Sheds), P = r.int(48, 130), Q = roundTo(qOf(P, r.step.apply(null, w[1])), 1);
      if (Q < 5) again();
      const S = 5 * (P + 2 * Q - Math.sqrt(4 * Q * Q + 5 * P * Q)), CN = 25400 / (S + 254);
      return num({ prompt: 'A storm of ' + P + ' mm fell on ' + w[0] + ', and the gauge at its outlet recorded ' + fx(Q, 1) + ' mm of storm runoff, as a depth over the watershed. Use ' + use + '. What curve number does this storm give the watershed? Answer to the nearest whole number.',
        answer: CN, dp: 0, unit: '', hints: ['Find ' + tex('S') + ' first: it is the one unknown in the runoff equation, ' + rule + '.', 'Solving that quadratic gives ' + tex('S = 5\\left(P + 2Q - \\sqrt{4Q^2 + 5PQ}\\right)') + '.'],
        why: tex('S = 5\\left(' + P + ' + 2 \\times ' + fx(Q, 1) + ' - \\sqrt{4 \\times ' + fx(Q, 1) + '^2 + 5 \\times ' + P + ' \\times ' + fx(Q, 1) + '}\\right) = ' + fx(S, 1)) + ' mm, and ' + tex('\\mathrm{CN} = \\dfrac{25{,}400}{' + fx(S, 1) + ' + 254} = ' + fx(CN, 0)) +
          '. Another storm would give a somewhat different number: ground that is wet beforehand sheds more, and dry ground less.',
        meta: { kind: kind, py: 'earth.solve(lambda cn: earth.curve_number_runoff(' + P + ', cn) - ' + Q + ', 40, 99)' } });
    }
    const c = r.pick(s8Covers), g = r.int(0, 2), CN = c[1][g], S = sOf(CN), Ia = 0.2 * S, soil = 'a soil of hydrologic group ' + 'BCD'[g];
    if (kind === 'runoff') {
      const P = r.int(38, 150), Q = qOf(P, CN), share = Math.round(100 * Q / P);
      if (Q < 8 || P - Ia < 20) again();
      return num({ prompt: 'A storm drops ' + P + ' mm of rain on ' + c[0] + ' over ' + soil + '. The curve number of such ground is ' + CN + '. Use ' + use + '. How much of the rain runs off, as a depth over the ground? Answer in millimeters to three significant figures.',
        answer: Q, sf: 3, unit: 'mm', hints: ['Work out ' + tex('S') + ', then take the initial abstraction from the rain. Only part of the rest runs off.', rule + '.'],
        why: tex('S = 25{,}400/' + CN + ' - 254 = ' + fx(S, 1)) + ' mm and ' + tex('0.2S = ' + fx(Ia, 1)) + ' mm, so ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(Ia, 1) + ')^2}{' + P + ' - ' + fx(Ia, 1) + ' + ' + fx(S, 1) + '} = ' + s8S(Q, 3)) + ' mm, or ' + share + '% of the rain. ' +
          (share >= 60 ? 'Ground like this takes in little of a heavy storm.' : share >= 30 ? 'The share is not fixed: a larger storm on the same ground sheds a larger part of its rain.' : 'Most of the rain wets the leaves, fills the hollows and soaks in.'),
        meta: { kind: kind, py: 'earth.curve_number_runoff(' + P + ', ' + CN + ')' } });
    }
    if (kind === 'rain before runoff') {
      const got = Math.round(Ia * r.step(0.1, 0.75, 0.05)), more = Ia - got;
      if (got < 2 || more < 2.5) again();
      return num({ prompt: 'A steady rain falls on ' + c[0] + ' over ' + soil + ', where the curve number is ' + CN + '. So far ' + got + ' mm have fallen. Use ' + use + '. How much more rain must fall before runoff begins? Answer in millimeters to one decimal place.',
        answer: more, dp: 1, tol: 0.1, unit: 'mm', hints: ['By this method nothing runs off until the rain has made up the initial abstraction.', 'Find ' + tex('S') + ', take a fifth of it, and compare that with the rain so far.'],
        why: tex('S = 25{,}400/' + CN + ' - 254 = ' + fx(S, 1)) + ' mm, so runoff begins after ' + tex('0.2 \\times ' + fx(S, 1) + ' = ' + fx(Ia, 1)) + ' mm of rain, and ' + tex(fx(Ia, 1) + ' - ' + got + ' = ' + fx(more, 1)) + ' mm are still to come. Until then the rain wets leaves, fills hollows and soaks in.',
        meta: { kind: kind, py: '0.2 * 254 * (100 - ' + CN + ') / ' + CN + ' - ' + got } });
    }
    if (kind === 'before and after') {
      const a = s8Covers[r.int(0, 2)], z = r.pick([s8Covers[4], s8Covers[6]]), n1 = a[1][g], n2 = z[1][g], P = r.step(60, 140, 5), Q1 = qOf(P, n1), Q2 = qOf(P, n2), extra = roundTo(Q2, 1) - roundTo(Q1, 1);
      if (Q1 < 5 || [sOf(n1), 0.2 * sOf(n1), sOf(n2), 0.2 * sOf(n2)].some(function (x) { return s8Edge(x, 1) < 0.02; })) again();
      const row = function (what, cn, q) { return [what, String(cn), { v: sOf(cn), dp: 1 }, { v: 0.2 * sOf(cn), dp: 1 }, { v: q, dp: 1, tol: 0.1 }]; };
      return tb({ prompt: 'A tract of ' + a[0].replace(/^a /, '') + ' over ' + soil + ' is to become ' + z[0] + '. Compare what a storm of ' + P + ' mm does before and after. Use ' + use + '. Fill in the worksheet, in millimeters to one decimal place.',
        header: ['Ground', 'Curve number', tex('S') + ' (mm)', 'Initial abstraction (mm)', 'Runoff (mm)'], rows: [row('Before', n1, Q1), row('After', n2, Q2)],
        hints: ['Work along each row: ' + tex('S') + ' first, then a fifth of it, then the runoff.', rule + '.'],
        why: 'Before: ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(0.2 * sOf(n1), 1) + ')^2}{' + P + ' - ' + fx(0.2 * sOf(n1), 1) + ' + ' + fx(sOf(n1), 1) + '} = ' + fx(Q1, 1)) + ' mm. After: ' + tex('Q = \\dfrac{(' + P + ' - ' + fx(0.2 * sOf(n2), 1) + ')^2}{' + P + ' - ' + fx(0.2 * sOf(n2), 1) + ' + ' + fx(sOf(n2), 1) + '} = ' + fx(Q2, 1)) +
          ' mm. The same storm now sheds ' + fx(extra, 1) + ' mm more, or ' + s8N(extra * 10) + ' m³ from every hectare, and a new ' + (z[1][0] > 90 ? 'shopping center' : 'neighborhood') + ' is usually given a basin to hold such water back.',
        meta: { kind: kind, py: '[' + [n1, n2].map(function (cn) { return '254 * (100 - ' + cn + ') / ' + cn + ', 50.8 * (100 - ' + cn + ') / ' + cn + ', earth.curve_number_runoff(' + P + ', ' + cn + ')'; }).join(', ') + ']' } });
    }
    const P1 = r.step(35, 75, 5), k = r.pick([1.6, 1.8, 2, 2, 2.4]), P2 = roundTo(k * P1, 0), Q1 = qOf(P1, CN), Q2 = qOf(P2, CN);
    if (Q1 < 3 || CN > 90) again();
    const f = P2 / P1, net = (P2 - Ia) / (P1 - Ia), two = function (x) { return Number(x.toPrecision(2)); };
    const right = two(Q2 / Q1), wrong = r.shuffle([f, net, net * net, f * f].map(two)).slice(0, 3);
    if (!spread(wrong.concat([right]), 0.1)) again();
    const say = function (x) { return 'About ' + sg(x, 2) + ' times as much'; };
    return mc(r, { prompt: 'Two storms pass over ' + c[0] + ' on ' + soil + ', where the curve number is ' + CN + '. The first drops ' + P1 + ' mm of rain and the second ' + P2 + ' mm. Use ' + use + '. How much runoff does the second storm give, compared with the first?',
      right: say(right), wrong: wrong.map(say),
      hints: ['Runoff is not a fixed share of the rain, so the ratio of the two rains will not do. Find the runoff of each storm.', rule + '.'],
      why: tex('S = ' + fx(S, 1)) + ' mm and ' + tex('0.2S = ' + fx(Ia, 1)) + ' mm. The first storm gives ' + s8S(Q1, 3) + ' mm of runoff and the second ' + s8S(Q2, 3) + ' mm, and ' + tex(s8S(Q2, 3) + '/' + s8S(Q1, 3) + ' = ' + sg(right, 2)) + '. The rain itself is only ' + fx(f, 1) + ' times as much, but ' + fx(100 * Q1 / P1, 0) + '% of the first storm runs off and ' + fx(100 * Q2 / P2, 0) + '% of the second.',
      meta: { kind: kind } });
  };

  // channels: [what it is, Manning's n, fall (m in a kilometer), width of the bed (m), depth (m), run of each bank for 1 m of rise (0: upright walls)]
  const s8Channels = [
    ['a concrete canal', [0.013, 0.016, 0.001], [0.2, 0.9, 0.1], [2, 6, 0.5], [0.8, 2.2, 0.1], [1, 1.5]],
    ['a concrete flume with upright walls', [0.012, 0.015, 0.001], [0.4, 1.2, 0.1], [1.5, 4, 0.5], [0.6, 1.6, 0.1], [0]],
    ['a straight earth canal', [0.020, 0.026, 0.001], [0.2, 0.6, 0.1], [3, 9, 0.5], [0.9, 2.4, 0.1], [2, 2.5]],
    ['a stream with a gravel bed', [0.030, 0.042, 0.002], [1.5, 5, 0.5], [6, 18, 1], [0.5, 1.6, 0.1], [2, 3]],
    ['a weedy drainage ditch', [0.055, 0.080, 0.005], [0.5, 2.5, 0.5], [1, 3, 0.5], [0.4, 1.2, 0.1], [1.5, 2]]
  ];
  // reaches where the roughness is wanted: [what it is, Manning's n, cross-section (m²), hydraulic radius (m), slope, length surveyed (m)]
  const s8Reaches = [
    ['a stream with a gravel bed', [0.030, 0.044, 0.001], [4, 16, 0.1], [0.5, 1.1, 0.05], [0.0015, 0.006, 0.0001], [80, 150, 10]],
    ['a ditch choked with weeds', [0.060, 0.095, 0.001], [1.2, 4, 0.1], [0.35, 0.7, 0.05], [0.002, 0.005, 0.0001], [100, 200, 10]],
    ['a mountain stream full of boulders', [0.050, 0.075, 0.001], [3, 10, 0.1], [0.4, 0.9, 0.05], [0.010, 0.028, 0.0005], [40, 90, 10]]
  ];
  G['S8-07'] = function (r) {
    const kind = r.pick(['discharge', 'roughness', 'depth', 'gauging', 'rising water']);
    const law = 'In SI units ' + tex('V = \\dfrac{1}{n}R^{2/3}S^{1/2}');
    if (kind === 'discharge') {
      const c = r.pick(s8Channels), n = r.step.apply(null, c[1]), fall = r.step.apply(null, c[2]), b = r.step.apply(null, c[3]), h = r.step.apply(null, c[4]), z = r.pick(c[5]);
      const A = (b + z * h) * h, W = b + 2 * h * Math.sqrt(1 + z * z), R = A / W, V = Math.pow(R, 2 / 3) * Math.sqrt(fall / 1000) / n, Q = V * A, Qh = Q * Math.pow(h / R, 2 / 3);
      if (V < 0.2 || V > 3 || V / Math.sqrt(9.81 * A / (b + 2 * z * h)) > 0.85 || h > 0.8 * b) again();
      const Ws = z ? fx(b, 1) + ' + 2 \\times ' + fx(h, 1) + '\\sqrt{1 + ' + z + '^2}' : fx(b, 1) + ' + 2 \\times ' + fx(h, 1), As = z ? '(' + fx(b, 1) + ' + ' + z + ' \\times ' + fx(h, 1) + ') \\times ' + fx(h, 1) : fx(b, 1) + ' \\times ' + fx(h, 1);
      return num({ prompt: 'Water runs ' + fx(h, 1) + ' m deep in ' + c[0] + '. The bed is ' + fx(b, 1) + ' m wide' + (z ? ', and each bank slopes back ' + z + ' m for every meter it rises' : '') + '. The channel falls ' + fx(fall, 1) + " m in every kilometer, and its Manning's " + tex('n') + ' is ' + fx(n, 3) + '. How much water does it carry? Answer in m³/s to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/s', hints: ['Find the area of the flow and the length of bed and banks that it wets; the first divided by the second is the hydraulic radius ' + tex('R') + '.', law + ', with the slope ' + tex('S') + ' as a fraction. The discharge is ' + tex('VA') + '.'],
        why: tex('A = ' + As + ' = ' + sg(A, 4)) + ' m², the wetted perimeter is ' + tex(Ws + ' = ' + sg(W, 4)) + ' m, and ' + tex('R = ' + sg(R, 4)) + ' m. Then ' + tex('V = \\dfrac{' + sg(R, 4) + '^{2/3} \\times \\sqrt{' + sg(fall / 1000, 2).replace(/e(-\d+)/, ' \\times 10^{$1}') + '}}{' + fx(n, 3) + '} = ' + sg(V, 4)) + ' m/s and ' + tex('Q = VA = ' + s8S(Q, 3)) + ' m³/s. ' +
          (Qh / Q > 1.12 ? 'Using the depth for the hydraulic radius would give ' + s8S(Qh, 3) + ' m³/s, because it leaves out the drag of the ' + (z ? 'banks' : 'walls') + '.' : 'The channel is so wide for its depth that the hydraulic radius is close to the depth itself.'),
        meta: { kind: kind, py: '(lambda A, W: earth.manning(' + n + ', A / W, ' + fall + ' / 1000) * A)(' + b + ' * ' + h + ' + ' + z + ' * ' + h + ' ** 2, ' + b + ' + 2 * math.hypot(' + h + ', ' + z + ' * ' + h + '))' } });
    }
    if (kind === 'roughness') {
      const c = r.pick(s8Reaches), n0 = r.step.apply(null, c[1]), A = r.step.apply(null, c[2]), W = roundTo(A / r.step.apply(null, c[3]), 1), L = r.step.apply(null, c[5]), drop = roundTo(r.step.apply(null, c[4]) * L, 2);
      const R = A / W, S = drop / L, Q = Number(sg(A * Math.pow(R, 2 / 3) * Math.sqrt(S) / n0, 3)), n = A * Math.pow(R, 2 / 3) * Math.sqrt(S) / Q;
      if (drop < 0.2) again();
      return num({ prompt: 'A field party wants the roughness of ' + c[0] + '. They gauge a discharge of ' + sg(Q, 3) + ' m³/s through a cross-section of ' + fx(A, 1) + ' m² that wets ' + fx(W, 1) + ' m of bed and banks. Along ' + L + ' m of the channel the water surface drops ' + fx(drop, 2) + " m. What is Manning's " + tex('n') + ' for this reach, in SI units? Answer to two significant figures.',
        answer: n, sf: 2, unit: '', hints: ['Everything in the equation but the roughness was measured: get the velocity, the hydraulic radius and the slope from the data.', law + ', with ' + tex('V = Q/A') + '. Solve it for ' + tex('n') + '.'],
        why: tex('V = ' + sg(Q, 3) + '/' + fx(A, 1) + ' = ' + sg(Q / A, 3)) + ' m/s, ' + tex('R = ' + fx(A, 1) + '/' + fx(W, 1) + ' = ' + sg(R, 3)) + ' m and ' + tex('S = ' + fx(drop, 2) + '/' + L + ' = ' + sg(S, 3)) + ', so ' + tex('n = \\dfrac{' + sg(R, 3) + '^{2/3} \\times \\sqrt{' + sg(S, 3) + '}}{' + sg(Q / A, 3) + '} = ' + sg(n, 2)) + '. ' +
          (n < 0.0455 ? 'Natural streams with stones and bends commonly give values near this.' : 'So high a value says that ' + (/weeds/.test(c[0]) ? 'weeds' : 'boulders') + ' take much of the energy of the flow.'),
        meta: { kind: kind, py: 'earth.manning(1, ' + A + ' / ' + W + ', ' + drop + ' / ' + L + ') * ' + A + ' / ' + Q } });
    }
    if (kind === 'depth') {
      const w = r.pick([['A river on a broad plain', [0.026, 0.034, 0.002], [0.2, 0.7, 0.1], [90, 220, 5]], ['A wide river with a gravel bed', [0.030, 0.038, 0.002], [0.8, 2, 0.1], [40, 110, 5]]]);
      const n = r.step.apply(null, w[1]), fall = r.step.apply(null, w[2]), b = r.step.apply(null, w[3]), h0 = r.step(1.2, 4.5, 0.1), root = Math.sqrt(fall / 1000);
      const Q = Number(sg(b * Math.pow(h0, 5 / 3) * root / n, 3)), h = Math.pow(n * Q / (b * root), 0.6), V = Q / (b * h);
      if (b < 25 * h || V > 3.2 || V < 0.5) again();
      return num({ prompt: w[0] + ' is ' + b + ' m wide and carries ' + s8S(Q, 3) + " m³/s. Its bed falls " + fx(fall, 1) + " m in every kilometer, and its Manning's " + tex('n') + ' is ' + fx(n, 3) + '. The channel is so wide that its hydraulic radius can be taken as its mean depth. How deep is the water on average? Answer in meters to two decimal places.',
        answer: h, dp: 2, tol: 0.01, unit: 'm', hints: ['Write the area as width times depth, so that the depth is the only unknown.', 'In SI units ' + tex('Q = \\dfrac{1}{n}\\,b\\,h^{5/3}S^{1/2}') + ', with the slope ' + tex('S') + ' as a fraction. Carry four figures.'],
        why: tex('h^{5/3} = \\dfrac{nQ}{b\\sqrt{S}} = \\dfrac{' + fx(n, 3) + ' \\times ' + s8T(Q, 0) + '}{' + b + ' \\times \\sqrt{' + fx(fall / 1000, 4) + '}} = ' + sg(Math.pow(h, 5 / 3), 4)) + ', so ' + tex('h = ' + sg(Math.pow(h, 5 / 3), 4) + '^{3/5} = ' + fx(h, 2)) + ' m, and the water moves at ' + fx(V, 1) + ' m/s on average. Twice the discharge would run only ' + tex('2^{3/5} = 1.5') + ' times as deep.',
        meta: { kind: kind, py: 'earth.solve(lambda h: ' + b + ' * h * earth.manning(' + n + ', h, ' + fall + ' / 1000) - ' + Q + ', 0.05, 40)' } });
    }
    if (kind === 'gauging') {
      const gap = r.pick([1.5, 2, 2.5, 3, 4]), dm = r.step(0.6, 1.9, 0.1), vm = r.step(0.35, 1.2, 0.05), shape = r.pick([[0.45, 0.85, 1, 0.6], [0.55, 1, 0.8, 0.4], [0.4, 0.75, 1, 0.7], [0.35, 0.7, 1, 0.9, 0.5], [0.5, 0.9, 1, 0.75, 0.4]]);
      const d = shape.map(function (s) { return roundTo(dm * s * r.step(0.94, 1.06, 0.02), 2); }), v = shape.map(function (s) { return roundTo(vm * Math.pow(s, 0.6) * r.step(0.94, 1.06, 0.02), 2); });
      const q = d.map(function (x, i) { return gap * x * v[i]; }), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, Q = sum(q), flat = gap * sum(d) * sum(v) / d.length;
      if (q.concat([Q]).some(function (x) { return s8Edge(x, 2) < 0.03; }) || roundTo(sum(q.map(function (x) { return roundTo(x, 2); })), 2) !== roundTo(Q, 2) || Q - flat < 0.03 * Q) again();
      const G0 = fx(gap, gap % 1 ? 1 : 0), who = r.pick(['A hydrographer', 'A field party']);
      return tb({ prompt: who + ' gauges a stream at ' + ['four', 'five'][d.length - 4] + ' verticals, ' + G0 + ' m apart. Each vertical stands for the strip of water ' + G0 + ' m wide around it. From the depth and the mean velocity at each vertical, find the discharge of every strip and of the whole stream, in m³/s to two decimal places.',
        header: ['Distance from the bank (m)', 'Depth (m)', 'Mean velocity (m/s)', 'Discharge (m³/s)'],
        rows: d.map(function (x, i) { return [fx(gap * (i + 1), gap % 1 ? 1 : 0), fx(x, 2), fx(v[i], 2), { v: q[i], dp: 2 }]; }).concat([['Whole stream', '', '', { v: Q, dp: 2, tol: 0.01 }]]),
        hints: ['The discharge of a strip is its area times its mean velocity.', 'The area of a strip is its width times its depth. Add the strips for the whole stream.'],
        why: 'The first strip carries ' + tex(G0 + ' \\times ' + fx(d[0], 2) + ' \\times ' + fx(v[0], 2) + ' = ' + fx(q[0], 2)) + ' m³/s, and the others follow in the same way. The sum is ' + tex(q.map(function (x) { return fx(x, 2); }).join(' + ') + ' = ' + fx(Q, 2)) + ' m³/s. The mean depth times the mean velocity times the same width would give only ' + fx(flat, 2) + ' m³/s, because the deep strips are also the fast ones.',
        meta: { kind: kind, py: '(lambda q: q + [sum(q)])([' + d.map(function (x, i) { return v[i] + ' * ' + gap + ' * ' + x; }).join(', ') + '])' } });
    }
    const h1 = r.step(0.8, 2, 0.1), h2 = roundTo(h1 * r.pick([1.5, 1.8, 2, 2.2, 2.5, 2.8, 3]), 1), k = h2 / h1, two = function (x) { return Number(x.toPrecision(2)); };
    const right = two(Math.pow(k, 5 / 3)), wrong = [k, Math.pow(k, 2 / 3), k * k].map(two), say = function (x) { return 'About ' + sg(x, 2) + ' times as much'; };
    if (!spread(wrong.concat([right]), 0.1)) again();
    return mc(r, { prompt: r.pick(['After two days of rain a wide river has risen from a mean depth of ', 'Below a dam that has opened its gates, a wide river rises from a mean depth of ']) + fx(h1, 1) + ' m to ' + fx(h2, 1) + ' m. Its width, slope and roughness are the same as before, and its hydraulic radius is close to its depth. How much water does it carry now, compared with before?',
      right: say(right), wrong: wrong.map(say),
      hints: ['Deeper water has more area, and it also moves faster.', "By Manning's equation the velocity grows as " + tex('h^{2/3}') + ', and the area grows as ' + tex('h') + '.'],
      why: 'The discharge grows as ' + tex('h \\times h^{2/3} = h^{5/3}') + ', and ' + tex('(' + fx(h2, 1) + '/' + fx(h1, 1) + ')^{5/3} = ' + sg(right, 2)) + '. The velocity alone is ' + sg(wrong[1], 2) + ' times as great, and the depth ' + sg(wrong[0], 2) + ' times. Each extra meter of depth adds more water than the one before.',
      meta: { kind: kind } });
  };

  // structures beside a river: [sentence for a return period T and a time in use of n years, return periods, times in use]
  const s8Works = [
    [function (T, n) { return 'A highway bridge is built to pass the ' + T + '-year flood and is meant to stand for ' + n + ' years.'; }, [50, 100, 200], [50, 60, 75, 80]],
    [function (T, n) { return 'A culvert under a farm road is sized for the ' + T + '-year flood and will be in use for ' + n + ' years.'; }, [10, 20, 25, 50], [12, 15, 20, 25, 30, 40]],
    [function (T, n) { return 'The ' + T + '-year flood would just reach the floor of a house, and its owners will pay off their loan over ' + n + ' years.'; }, [50, 100, 200, 500], [15, 20, 25, 30]],
    [function (T, n) { return 'A temporary dam keeps a river out of a building pit for ' + n + ' years and holds back anything less than the ' + T + '-year flood.'; }, [5, 10, 20, 25], [2, 3, 4]]
  ];
  // the same kinds of structures with a choice of return periods and of years in use, for a comparison
  const s8Rivals = [
    ['The temporary dam', [5, 10, 20, 25], [1, 2, 3, 4]], ['The farm levee', [10, 20, 25], [10, 15, 20, 25]], ['The culvert', [10, 25, 50], [15, 20, 25, 30]], ['The footbridge', [10, 20, 25, 50], [10, 15, 20, 30]],
    ['The town levee', [50, 100, 200], [40, 50, 60]], ['The highway bridge', [50, 100, 200], [60, 75, 80, 100]]
  ];
  const s8Ranks = ['largest', 'second largest', 'third largest', 'fourth largest', 'fifth largest', 'sixth largest'];
  // the k largest yearly peaks of an invented record (m³/s), largest first
  const s8Peaks = function (r, k) { const v = [r.step(260, 1400, 10)]; while (v.length < k) v.push(Math.round(v[v.length - 1] * r.step(0.83, 0.95, 0.01))); return v; };
  G['S8-08'] = function (r) {
    const kind = r.pick(['risk', 'design flood', 'ranked record', 'worksheet', 'most exposed']), same = ' Take the chance as the same in every year.';
    if (kind === 'risk') {
      const w = r.pick(s8Works), T = r.pick(w[1]), n = r.pick(w[2]), none = r.int(0, 2) === 0, miss = Math.pow(1 - 1 / T, n), ans = 100 * (none ? miss : 1 - miss), add = 100 * n / T;
      return num({ prompt: w[0](T, n) + ' What is the chance that ' + (none ? 'no flood' : 'at least one flood') + ' that large or larger comes in that time?' + same + ' Answer in percent to one decimal place.',
        answer: ans, dp: 1, unit: '%', hints: [none ? 'Every one of the years must pass without such a flood.' : 'Find the chance of the opposite first: every one of the years passes without such a flood.', 'In one year the chance of no such flood is ' + tex('1 - 1/T') + ', and the chances of separate years multiply.'],
        why: (none ? tex('(1 - 1/' + T + ')^{' + n + '} = ' + fx(miss, 4)) : tex('1 - (1 - 1/' + T + ')^{' + n + '} = 1 - ' + fx(miss, 4) + ' = ' + fx(1 - miss, 4))) + ', or ' + fx(ans, 1) + '%. ' +
          (none ? 'The chance of at least one such flood is the rest, ' + fx(100 - ans, 1) + '%.' : add > 100 ? 'Adding up the yearly chances would give ' + s8S(add, 3) + '%, which cannot be.' : add - ans > 2 ? 'Adding up the yearly chances would give ' + s8S(add, 3) + '%, because it counts a stretch with two floods twice.' : 'Adding up the yearly chances gives nearly the same, ' + s8S(add, 3) + '%, because the time is short beside the return period.'),
        meta: { kind: kind, py: none ? '100 * (1 - earth.risk(' + T + ', ' + n + '))' : '100 * earth.risk(' + T + ', ' + n + ')' } });
    }
    if (kind === 'design flood') {
      const w = r.pick([['A water intake on a river bank is to serve for ', [20, 25, 30, 35]], ['A temporary dam around the site of a bridge pier is needed for ', [2, 3, 4, 5]], ['A waste pond beside a river will be in use for ', [15, 20, 30, 50]]]);
      const n = r.pick(w[1]), p = r.pick([5, 10, 15, 20, 25, 30]), T = 1 / (1 - Math.pow(1 - p / 100, 1 / n));
      if (T > 420 || T < 8) again();
      return num({ prompt: w[0] + n + ' years. A ' + p + '% chance of being flooded at least once in that time is acceptable. What is the return period of the flood it must be built to keep out?' + same + ' Answer in years to three significant figures.',
        answer: T, sf: 3, unit: 'years', hints: ['The chance that all ' + n + ' years pass without such a flood must be ' + (100 - p) + '%.', 'Set ' + tex('(1 - 1/T)^{n}') + ' equal to that chance and solve for ' + tex('T') + '. Carry five or six decimals in the root.'],
        why: tex('1/T = 1 - ' + fx(1 - p / 100, 2) + '^{1/' + n + '} = ' + fx(1 / T, 5)) + ', so ' + tex('T = ' + s8S(T, 3)) + ' years. Building for the ' + n + '-year flood, as the time in use might suggest, would leave a chance of ' + fx(100 * (1 - Math.pow(1 - 1 / n, n)), 0) + '%.',
        meta: { kind: kind, py: 'earth.solve(lambda T: earth.risk(T, ' + n + ') - ' + p + ' / 100, 1.5, 5000)' } });
    }
    const river = r.pick(['The gauge on a lowland river has', 'A gauge below a mountain valley has', 'The gauge at a ferry landing has']);
    if (kind === 'ranked record') {
      const n = r.int(23, 88), v = s8Peaks(r, 5), order = r.shuffle(v), k = r.int(2, 5), x = v[k - 1], T = (n + 1) / k, chance = r.int(0, 1) === 1;
      if (order.indexOf(x) === k - 1 || (chance && Math.abs(roundTo(100 / roundTo(T, 1), 1) - 100 / T) > 0.1)) again();     // its place in the list must not give its rank away; a return period rounded to one decimal must lead to an accepted chance
      return num({ prompt: river + ' recorded the highest flow of every year for ' + n + ' years. The five highest of these, in the order they came, were ' + order.slice(0, 4).join(', ') + ' and ' + order[4] + ' m³/s. With the largest as rank 1, use the return period ' + tex('(n + 1)/\\text{rank}') + '. ' +
        (chance ? 'What is the chance, in any one year, of a flood of ' + x + ' m³/s or more? Answer in percent to one decimal place.' : 'What is the return period of a flood of ' + x + ' m³/s? Answer in years to one decimal place.'),
        answer: chance ? 100 / T : T, dp: 1, tol: chance ? 0.1 : null, unit: chance ? '%' : 'years', hints: ['Put the floods in order of size. The order in which they came does not matter.', chance ? 'The chance in one year is one divided by the return period.' : tex('n') + ' is the number of years on record, not the number of floods in the list.'],
        why: 'It is the ' + s8Ranks[k - 1] + ' flood on record, so ' + tex('T = \\dfrac{' + n + ' + 1}{' + k + '} = ' + fx(T, 1)) + ' years' + (chance ? ' and ' + tex('1/T = ' + k + '/' + (n + 1) + ' = ' + fx(1 / T, 4)) + ', or ' + fx(100 / T, 1) + '%. ' : '. ') +
          'In ' + n + ' years of record a flood of this size was reached or passed ' + ['once', 'twice', 'three times', 'four times', 'five times'][k - 1] + '.',
        meta: { kind: kind, py: (chance ? '100 / ' : '') + '[t for v, k, t in earth.return_period([' + order.join(', ') + '] + [1] * ' + (n - 5) + ') if v == ' + x + '][0]' } });
    }
    if (kind === 'worksheet') {
      const N = r.pick([36, 40, 42, 45, 48, 50, 54, 60, 64, 72]), m = r.pick([5, 10, 20]), v = s8Peaks(r, 6), order = r.shuffle(v);
      const ks = r.shuffle([1, 2, 3, 4, 5, 6].filter(function (k) { return (10 * N) % k === 0; })).slice(0, 3);          // return periods exact to one decimal
      const T = ks.map(function (k) { return N / k; }), risk = T.map(function (t) { return 100 * (1 - Math.pow(1 - 1 / t, m)); });
      if (risk.some(function (x) { return s8Edge(x, 1) < 0.06; })) again();
      return tb({ prompt: river + ' recorded the highest flow of every year for ' + (N - 1) + ' years. The six highest of these, in the order they came, were ' + order.slice(0, 5).join(', ') + ' and ' + order[5] + ' m³/s. With the largest as rank 1, use the return period ' + tex('(n + 1)/\\text{rank}') + ', and take the chance as the same in every year. Fill in the return period of each flood below and the chance that one as large or larger comes at least once in the next ' + m + ' years. Give every number to one decimal place.',
        header: ['Flood (m³/s)', 'Return period (years)', 'Chance in the next ' + m + ' years (%)'],
        rows: ks.map(function (k, i) { return [String(v[k - 1]), { v: T[i], dp: 1 }, { v: risk[i], dp: 1 }]; }),
        hints: ['Rank the six floods by size before you divide.', 'The chance of at least one in ' + m + ' years is ' + tex('1 - (1 - 1/T)^{' + m + '}') + '.'],
        why: ks.map(function (k, i) { return 'The flood of ' + v[k - 1] + ' m³/s is the ' + s8Ranks[k - 1] + ': ' + tex(N + '/' + k + ' = ' + fx(T[i], 1)) + ' years, and ' + tex('1 - (1 - ' + k + '/' + N + ')^{' + m + '} = ' + fx(risk[i], 1) + '\\%') + '.'; }).join(' ') + ' The largest flood gets ' + N + ' years only because the record is that long; its true return period may be very different.',
        meta: { kind: kind, py: '[x for k in (' + ks.join(', ') + ') for x in (' + N + ' / k, 100 * earth.risk(' + N + ' / k, ' + m + '))]' } });
    }
    const four = r.shuffle(s8Rivals).slice(0, 4).map(function (w) { const T = r.pick(w[1]), n = r.pick(w[2]); return { name: w[0], T: T, n: n, p: 100 * (1 - Math.pow(1 - 1 / T, n)) }; });
    const best = four.slice().sort(function (a, b) { return b.p - a.p; }), shortest = Math.min.apply(null, four.map(function (w) { return w.T; })), longest = Math.max.apply(null, four.map(function (w) { return w.n; }));
    // one of the two shortcuts, the lowest protection or the longest use, must point to a wrong one; the best must be clear
    if (best[0].p - best[1].p < 8 || (best[0].T === shortest && best[0].n === longest) || new Set(four.map(function (w) { return w.T + '/' + w.n; })).size < 4) again();
    const say = function (w) { return w.name + ', built for the ' + w.T + '-year flood and in use for ' + w.n + (w.n === 1 ? ' year' : ' years'); };
    return mc(r, { prompt: 'Four structures stand beside the same river. Each is safe from any flood smaller than the one it was built for, and each will be in use for a certain time.' + same + ' Which of them is most likely to be flooded at least once while it is in use?',
      right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['A short return period and a long time in use both raise the chance, so neither decides alone.', 'The chance of at least one such flood in ' + tex('n') + ' years is ' + tex('1 - (1 - 1/T)^n') + '.'],
      why: 'The chances are ' + best.map(function (w) { return fx(w.p, 0) + '% for ' + w.name.replace('The', 'the') + (w === best[0] ? ', ' + tex('1 - (1 - 1/' + w.T + ')^{' + w.n + '}') : ''); }).join('; ') + '. ' +
        (best[0].T === shortest ? 'Here the weakest protection does decide, but only because the structure is in use for long enough.' : best[0].n === longest ? 'Weaker protection elsewhere matters less, because those structures are needed for a shorter time.' : 'The structure with the weakest protection is not in use long enough, and the one that stands longest is better protected.'),
      meta: { kind: kind } });
  };
