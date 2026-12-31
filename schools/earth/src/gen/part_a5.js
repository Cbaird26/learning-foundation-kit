  // ---------------------------------------------------------------------------------------------------------------------
  // A5, synoptic meteorology: precipitable water and vapor transport from a short table, and scores for forecasts
  // ---------------------------------------------------------------------------------------------------------------------
  // constants as the prompts print them
  const a5Const = tex('g = 9.81\\ \\mathrm{m/s^2}') + '. One hectopascal is 100 Pa, and 1 kg of water on a square meter is 1 mm deep.';
  // a small table inside a prompt: rows of cells, on lines of their own
  const a5Grid = function (rows) { return '\n\n' + rows.map(function (c) { return '| ' + c.join(' | ') + ' |'; }).join('\n') + '\n\n'; };
  // a blank of a worksheet; a draw whose value stands on the edge between two roundings is thrown away
  const a5Cell = function (v, dp) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };
  // specific humidity falls off roughly as a power of the pressure: a value for pressure p with some scatter, in g/kg to one decimal place
  const a5Q = function (r, q0, n, p) { return roundTo(q0 * Math.pow(p / 1000, n) * r.step(0.93, 1.07, 0.01), 1); };

  // where a balloon goes up: [words, specific humidity near 1000 hPa in g/kg]
  const a5Columns = [
    ['A balloon sent up from a tropical island in the wet season', [15.5, 18.5, 0.1]],
    ['A balloon sent up on a sticky summer evening', [11.5, 15, 0.1]],
    ['A balloon sent up near a west coast on a mild winter day', [6, 9, 0.1]],
    ['A balloon sent up in an outbreak of cold, dry air', [1.8, 3.4, 0.1]]
  ];
  G['A5-07'] = function (r) {
    const kind = r.pick(['precipitable water', 'dead sensor', 'speed of the vapor', 'transport by layers', 'busiest layer']);
    if (kind === 'precipitable water') {
      const s = r.pick(a5Columns), P = r.pick([[1000, 850, 700, 500], [1000, 900, 700, 500], [1000, 850, 600, 400]]), n = r.step(2.3, 3.4, 0.1), q0 = r.step.apply(null, s[1]);
      const q = P.map(function (p, i) { return i === 0 ? q0 : a5Q(r, q0, n, p); }), W = E().sum([0, 1, 2].map(function (i) { return (q[i] + q[i + 1]) / 2 * (P[i] - P[i + 1]); })) / 98.1;
      if (q.some(function (x, i) { return i > 0 && x > q[i - 1] - 0.2; }) || q[3] < 0.1 || W < 2) again();
      return num({ prompt: s[0] + ' measures these specific humidities:' + a5Grid([['Pressure (hPa)'].concat(P), ['Specific humidity (g/kg)'].concat(q.map(function (x) { return fx(x, 1); }))]) +
          'Take the mean of each layer as the average of the values at its two levels, neglect the vapor above ' + P[3] + ' hPa, and use ' + a5Const + ' How much precipitable water does the column hold? Answer in millimeters to one decimal place.',
        answer: W, dp: 1, unit: 'mm', hints: ['Each layer weighs ' + tex('\\Delta p/g') + ' on every square meter. What share of that weight is vapor?', tex('W = \\dfrac{1}{g}\\sum \\bar{q}\\,\\Delta p') + ', with the humidity in kg/kg and the pressure in pascals.'],
        why: tex('\\dfrac{100}{1000 \\times 9.81}(' + [0, 1, 2].map(function (i) { return fx((q[i] + q[i + 1]) / 2, 2) + ' \\times ' + (P[i] - P[i + 1]); }).join(' + ') + ') = ' + fx(W, 1)) + ' mm. The factors 100 and 1000 turn hectopascals into pascals and grams into kilograms. ' +
          (W >= 25 ? 'A storm that leaves more rain than this must draw in vapor from the air around it.' : 'Even if every bit of this vapor fell, it would make no more than ' + (W < 10 ? 'a light' : 'a moderate') + ' rain.'),
        meta: { kind: kind, py: '(' + q[0] + ' * (' + P[0] + ' - ' + P[1] + ') + ' + q[1] + ' * (' + P[0] + ' - ' + P[2] + ') + ' + q[2] + ' * (' + P[1] + ' - ' + P[3] + ') + ' + q[3] + ' * (' + P[2] + ' - ' + P[3] + ')) / 2 / 98.1' } });
    }
    if (kind === 'dead sensor') {
      const top = r.pick([[700, 400], [700, 300], [600, 300], [500, 300]]), low = r.step(9, 44, 0.1), up = roundTo(low * ({ 700: 0.3, 600: 0.18, 500: 0.09 })[top[0]] * r.step(0.7, 1.3, 0.05), 1), dp = top[0] - top[1], q = up * 98.1 / dp, one = 98.1 / dp;
      if (up < 1.5) again();
      return num({ prompt: r.pick(['The humidity sensor of a balloon ices up at ', 'The humidity sensor of a balloon goes dead at ']) + top[0] + ' hPa. Below that height the sounding adds up to ' + fx(low, 1) + ' mm of precipitable water. A GPS receiver at the launch site senses the vapor of the whole column and gives ' + fx(low + up, 1) + ' mm. Suppose that the rest of the vapor lies between ' + top[0] + ' and ' + top[1] +
          ' hPa, and use ' + a5Const + ' What is the mean specific humidity of that layer? Answer in g/kg to two decimal places.',
        answer: q, dp: 2, tol: 0.01, unit: 'g/kg', hints: ['The two values differ by the water in the layer that the sensor missed.', 'Turn the relation for one layer round: ' + tex('\\bar{q} = g\\,\\Delta W/\\Delta p') + ', with the water in kg/m² and the pressure in pascals.'],
        why: 'The layer holds ' + tex(fx(low + up, 1) + ' - ' + fx(low, 1) + ' = ' + fx(up, 1)) + ' mm, so ' + tex('\\bar{q} = \\dfrac{9.81 \\times ' + fx(up, 1) + '}{' + a5M(100 * dp) + '} = ' + fx(q / 1000, 5)) + ' kg/kg, or ' + fx(q, 2) + ' g/kg. An error of 1 mm in the value for the whole column would change this by ' + fx(one, 2) + ' g/kg.',
        meta: { kind: kind, py: 'earth.solve(lambda q: q / 1000 * ' + dp + ' * 100 / 9.81 - (' + roundTo(low + up, 1) + ' - ' + low + '), 0, 50)' } });
    }
    if (kind === 'speed of the vapor') {
      const s = r.pick([['A long, narrow stream of moist air crosses a mountainous coast. A sounding in the middle of it gives ', [24, 46]], ['Humid air flows north across a plain on a spring night. A sounding in the middle of the stream gives ', [26, 44]], ['Moist air flows out of the tropics ahead of a cold front. A sounding in the middle of the stream gives ', [30, 55]]]);
      const W = r.int(s[1][0], s[1][1]), T = roundTo(W * r.step(9, 27, 0.1), -1), v = T / W;
      return num({ prompt: s[0] + W + ' mm of precipitable water and an integrated vapor transport of ' + a5N(T) + ' kg/(m s). One millimeter of precipitable water is 1 kg on each square meter. How fast does the vapor travel, on average over the column? Answer in m/s to one decimal place.',
        answer: v, dp: 1, unit: 'm/s', hints: ['The transport is the mass of vapor that crosses each meter of a line in a second. How much vapor stands over each square meter?', 'The transport equals the vapor over a square meter times the speed at which it moves.'],
        why: tex('\\dfrac{' + a5M(T) + '\\ \\mathrm{kg\\,m^{-1}s^{-1}}}{' + W + '\\ \\mathrm{kg\\,m^{-2}}} = ' + fx(v, 1)) + ' m/s. This mean counts every layer by the vapor in it, so it follows the wind of the lowest few kilometers and not that of the jet stream.',
        meta: { kind: kind, py: 'earth.solve(lambda v: ' + W + ' * v - ' + T + ', 0, 300)' } });
    }
    if (kind === 'transport by layers') {
      const s = r.pick(['Moist air streams toward a mountainous coast.', 'A low-level jet carries moist air toward a line of storms.', 'Moist air flows toward a warm front.']), P = r.pick([[1000, 850, 700, 500], [1000, 900, 700, 500], [1000, 850, 700, 400]]);
      const q0 = r.step(7, 15, 0.1), n = r.step(2.4, 3.2, 0.1), v1 = r.int(8, 19), v2 = v1 + r.int(2, 11), v3 = v2 + r.int(1, 11), V = [v1, v2, v3];
      const q = V.map(function (_, i) { return a5Q(r, q0, n, (P[i] + P[i + 1]) / 2); }), T = V.map(function (v, i) { return q[i] * v * (P[i] - P[i + 1]) / 98.1; }), all = E().sum(T);
      if (E().sum(T.map(Math.round)) !== Math.round(all) || Math.abs(all - 250) < 25) again();
      return tb({ prompt: s + ' The table gives the mean specific humidity of three layers and the mean speed of the wind in them. The wind blows the same way at every height. Use ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '; one hectopascal is 100 Pa. Fill in the vapor transport of each layer and of the whole column in kg/(m s), to the nearest whole number.',
        header: ['Layer (hPa)', 'Specific humidity (g/kg)', 'Wind (m/s)', 'Vapor transport in kg/(m s)'],
        rows: V.map(function (v, i) { return [P[i] + ' to ' + P[i + 1], fx(q[i], 1), String(v), a5Cell(T[i], 0)]; }).concat([['All three layers', '', '', a5Cell(all, 0)]]),
        hints: ['Three things set the transport of a layer: how moist it is, how fast it moves and how much air it holds.', 'For each layer ' + tex('\\bar{q}\\,\\bar{V}\\,\\Delta p/g') + ', with the humidity in kg/kg and the pressure in pascals.'],
        why: V.map(function (v, i) { return tex('0.' + ('0000' + Math.round(q[i] * 10)).slice(-4) + ' \\times ' + v + ' \\times ' + a5M(100 * (P[i] - P[i + 1])) + '/9.81 = ' + fx(T[i], 0)); }).join(', ').replace(/, (?=\$0[^$]*\$$)/, ' and ') + ', in all ' + a5N(Math.round(all)) + ' kg/(m s). ' +
          (all >= 250 ? 'A stream that carries more than about 250 kg/(m s) far across an ocean is commonly called an atmospheric river.' : 'Atmospheric rivers are commonly said to begin near 250 kg/(m s), so this stream falls short of one.'),
        meta: { kind: kind, py: '[' + V.map(function (v, i) { return q[i] + ' / 9.81 * ' + v + ' * ' + (P[i] - P[i + 1]) / 10; }).join(', ') + ', (' + V.map(function (v, i) { return q[i] * 10 + ' * ' + v * (P[i] - P[i + 1]); }).join(' + ') + ') / 981]' } });
    }
    // four layers of one column: the busiest is neither always the moistest nor the windiest nor the thickest
    const goal = r.pick([0, 1, 2]), P = r.pick([[1000, 850, 700, 500, 300], [1000, 900, 750, 550, 300], [1000, 925, 700, 500, 250]]), q0 = r.step(8, 16, 0.1), n = r.step.apply(null, [[2.3, 3.2, 0.1], [1.9, 2.8, 0.1], [1.5, 2.2, 0.1]][goal]), v1 = r.int(goal === 0 ? 12 : 6, goal === 0 ? 24 : 15);
    const V = [v1, v1 + [r.int(1, 4), r.int(5, 12), r.int(2, 9)][goal]];
    V.push(V[1] + [r.int(1, 7), r.int(1, 7), r.int(8, 18)][goal]); V.push(V[2] + r.int(4, 14));
    const q = V.map(function (_, i) { return a5Q(r, q0, n, (P[i] + P[i + 1]) / 2); }), T = V.map(function (v, i) { return q[i] * v * (P[i] - P[i + 1]) / 98.1; }), name = V.map(function (_, i) { return P[i] + ' to ' + P[i + 1] + ' hPa'; });
    if (T.some(function (t, i) { return i !== goal && t > 0.88 * T[goal]; }) || q.some(function (x, i) { return i > 0 && x >= q[i - 1]; }) || V[3] > 55) again();
    return mc(r, { prompt: r.pick(['A stream of moist air crosses a coast.', 'Moist air flows north ahead of a cold front.', 'Moist air flows toward a mountain range.']) + ' The wind blows the same way at every height, and the table gives the mean specific humidity and the mean wind of four layers:' +
        a5Grid([['Layer (hPa)'].concat(name.map(function (x) { return x.replace(' hPa', ''); })), ['Specific humidity (g/kg)'].concat(q.map(function (x) { return fx(x, 1); })), ['Wind (m/s)'].concat(V)]) + 'Which layer carries the most water vapor?',
      right: 'The layer from ' + name[goal], wrong: name.filter(function (_, i) { return i !== goal; }).map(function (x) { return 'The layer from ' + x; }),
      hints: ['A layer can carry much vapor because it is moist, because it moves fast or because it holds much air.', 'Compare the products ' + tex('\\bar{q}\\,\\bar{V}\\,\\Delta p') + '. The constant ' + tex('1/g') + ' is the same for all.'],
      why: 'From the lowest layer up, the products are ' + V.map(function (v, i) { return (i === 3 ? 'and ' : '') + tex(fx(q[i], 1) + ' \\times ' + v + ' \\times ' + (P[i] - P[i + 1]) + ' = ' + a5M(Math.round(q[i] * v * (P[i] - P[i + 1])))); }).join(', ') + '. ' +
        ['The lowest layer is the slowest, but it holds so much vapor that it still carries the most.', 'The lowest layer is moister and the highest is faster, but this one has enough of both.', 'This layer is drier than the two below it, but its speed ' + (P[2] - P[3] > P[1] - P[2] ? 'and its thickness make up for that.' : 'makes up for that.')][goal],
      meta: { kind: kind } });
  };
  // whole numbers with their thousands marked, in text and in math
  function a5N(x) { return x.toLocaleString('en-US'); }
  function a5M(x) { return a5N(x).replace(/,/g, '{,}'); }

  // what an office says yes or no to: [the event, days in the record]
  const a5Events = [['fog at an airport', [180, 240, 365]], ['frost in a valley of orchards', [120, 150, 180]], ['thunderstorms over a lake', [92, 123, 153]], ['gales on a stretch of coast', [180, 212, 365]], ['snow on a mountain pass', [120, 151, 180]]];
  // counts of hits, false alarms, misses and quiet days for an event that is not common
  const a5Counts = function (r, days) {
    const a = r.int(9, 38), b = r.int(4, 46), c = r.int(4, 30), d = days - a - b - c;
    if (d < 1.2 * (a + b + c)) again();
    return [a, b, c, d];
  };
  // the two-by-two table, with the forecasts in the rows or in the columns
  const a5Two = function (r, k) {
    return r.int(0, 1) ? a5Grid([['', 'Event', 'No event'], ['Forecast', k[0], k[1]], ['Not forecast', k[2], k[3]]]) : a5Grid([['', 'Forecast', 'Not forecast'], ['Event', k[0], k[2]], ['No event', k[1], k[3]]]);
  };
  G['A5-11'] = function (r) {
    const kind = r.pick(['scores', 'Brier score', 'skill', 'false alarms', 'what the table shows']);
    if (kind === 'scores') {
      const s = r.pick(a5Events), days = r.pick(s[1]), k = a5Counts(r, days), a = k[0], b = k[1], c = k[2], d = k[3], v = [a / (a + c), b / (a + b), (a + b) / (a + c), (a + d) / days];
      return tb({ prompt: 'An office keeps score of its yes-or-no forecasts of ' + s[0] + ', one for each of ' + days + ' days:' + a5Two(r, k) + 'Fill in the four scores, each to two decimal places.',
        header: ['Score', 'Value'], rows: [['Hit rate', a5Cell(v[0], 2)], ['False alarm ratio', a5Cell(v[1], 2)], ['Bias', a5Cell(v[2], 2)], ['Share of all forecasts that were right', a5Cell(v[3], 2)]],
        hints: ['The hit rate looks only at the days with an event. The false alarm ratio looks only at the days for which one was forecast.', 'The bias is the number of days for which the event was forecast over the number of days on which it happened.'],
        why: 'The event happened on ' + (a + c) + ' days and was forecast for ' + (a + b) + '. Hit rate ' + tex(a + '/' + (a + c) + ' = ' + fx(v[0], 2)) + ', false alarm ratio ' + tex(b + '/' + (a + b) + ' = ' + fx(v[1], 2)) + ', bias ' + tex((a + b) + '/' + (a + c) + ' = ' + fx(v[2], 2)) + ', share right ' + tex((a + d) + '/' + days + ' = ' + fx(v[3], 2)) +
          '. The last score flatters: a forecast of "no" on every day would earn ' + fx((b + d) / days, 2) + ' on it and never score a hit.',
        meta: { kind: kind, py: '[1 - ' + c + ' / ' + (a + c) + ', 1 - ' + a + ' / ' + (a + b) + ', ' + (a + b) + ' / ' + (a + c) + ', 1 - (' + b + ' + ' + c + ') / ' + days + ']' } });
    }
    if (kind === 'Brier score') {
      const s = r.pick([['rain', 'Rain'], ['snow', 'Snow'], ['thunder', 'Thunder'], ['frost', 'Frost']]), p = [1, 2, 3, 4, 5].map(function () { return r.pick([0, 10, 10, 20, 20, 30, 40, 50, 60, 70, 80, 80, 90, 90, 100]); }), o = p.map(function (x) { return r.rand() * 100 < x ? 1 : 0; }), hit = E().sum(o);
      const miss = p.map(function (x, i) { return Math.pow(x / 100 - o[i], 2); }), B = E().sum(miss) / 5, worst = miss.indexOf(Math.max.apply(null, miss));
      if (hit === 0 || hit === 5 || B < 0.02 || Math.abs(B - 0.25) < 0.02 || p.filter(function (x) { return x === 0 || x === 100; }).length > 1 || miss.filter(function (x) { return Math.abs(x - miss[worst]) < 1e-9; }).length > 1) again();
      return num({ prompt: 'On five days a forecaster gave these chances of ' + s[0] + ':' + a5Grid([['Day', 1, 2, 3, 4, 5], ['Forecast chance'].concat(p.map(function (x) { return x + '%'; })), [s[1] + ' came'].concat(o.map(function (x) { return x ? 'yes' : 'no'; }))]) + 'What is the Brier score of the five forecasts? Answer to three decimal places.',
        answer: B, dp: 3, unit: '', hints: ['Write each chance as a number from 0 to 1, and what happened as 1 or 0.', 'Square the difference for every day, then take the mean: ' + tex('\\dfrac{1}{N}\\sum (p - o)^2') + '.'],
        why: tex('\\dfrac{' + miss.map(function (x) { return fx(x, 2); }).join(' + ') + '}{5} = ' + fx(B, 3)) + '. Zero would be perfect, and 50% every day would score 0.250. The largest penalty comes from day ' + (worst + 1) + ', when ' + (o[worst] ? s[0] + ' came after a forecast of ' + (p[worst] < 35 ? 'only ' : '') + p[worst] + '%.' : 'a forecast of ' + p[worst] + '% was followed by no ' + s[0] + '.'),
        meta: { kind: kind, py: 'earth.brier([' + p.map(function (x) { return x / 100; }).join(', ') + '], [' + o.join(', ') + '])' } });
    }
    if (kind === 'skill') {
      const seldom = [0.1, 0.12, 0.14, 0.15, 0.16, 0.2, 0.24, 0.25, 0.3], s = r.pick([['Over a winter and spring', 'snow', 'It snowed', seldom], ['Over a wet season', 'rain', 'It rained', [0.3, 0.35, 0.4, 0.44, 0.45, 0.46, 0.48]], ['Over two summers', 'thunder', 'It thundered', seldom]]), c = r.pick(s[3]), days = r.pick([150, 200]), k = Math.round(c * days), ref = c * (1 - c);
      const B = roundTo(ref * (1 - r.step(-0.22, 0.52, 0.01)), 3), S = 1 - B / ref;
      if (Math.abs(k / days - c) > 1e-9 || Math.abs(S) < 0.03) again();
      return num({ prompt: s[0] + ' a forecaster gave the chance of ' + s[1] + ' on each of ' + days + ' days, and the Brier score of these forecasts is ' + fx(B, 3) + '. ' + s[2] + ' on ' + k + ' of the days. As the reference take a forecast that gives the same chance every day, namely the share of days on which ' + s[2].charAt(0).toLowerCase() + s[2].slice(1) +
          '. What is the Brier skill score of the forecaster against this reference? Answer to two decimal places, with a minus sign if it is negative.',
        answer: S, dp: 2, tol: 0.01, unit: '', hints: ['Find the Brier score of the reference first. On ' + k + ' days it misses by one amount, on all the others by another.', 'The skill score is ' + tex('1 - \\mathrm{BS}/\\mathrm{BS_{ref}}') + '. A constant chance equal to the share ' + tex('\\bar{o}') + ' of days with the event scores ' + tex('\\bar{o}(1 - \\bar{o})') + '.'],
        why: 'The reference says ' + fx(100 * c, 0) + '% every day and scores ' + tex(fx(c, 2) + '(1 - ' + fx(c, 2) + ')^2 + ' + fx(1 - c, 2) + ' \\times ' + fx(c, 2) + '^2 = ' + fx(ref, 4)) + '. The skill is ' + tex('1 - ' + fx(B, 3) + '/' + fx(ref, 4) + ' = ' + fx(S, 2)) + '. ' +
          (S > 0 ? 'The forecasts do away with ' + fx(100 * S, 0) + '% of the error that anyone would make who knew only how often it happens.' : 'It is negative: someone who knew only how often it happens would have scored better.'),
        meta: { kind: kind, py: 'earth.skill(' + B + ', earth.brier([' + k + ' / ' + days + '] * ' + days + ', [1] * ' + k + ' + [0] * ' + (days - k) + '))' } });
    }
    if (kind === 'false alarms') {
      const s = r.pick([['flash floods in its district', 'floods'], ['gales on its stretch of coast', 'gales'], ['damaging hail in its district', 'hailstorms'], ['heavy snow in its district', 'heavy snowfalls']]), h = r.pick([[1, 2], [3, 5], [7, 10], [3, 4], [4, 5], [9, 10]]), g = r.pick([[4, 5], [3, 4], [7, 10], [3, 5], [1, 2], [2, 5], [3, 10], [1, 4]]);
      // the hits are a multiple of both numerators, so that every count comes out whole
      const step = h[0] % g[0] === 0 ? h[0] : g[0] % h[0] === 0 ? g[0] : h[0] * g[0], a = step * r.int(Math.ceil(12 / step), Math.max(Math.ceil(12 / step), Math.floor(66 / step))), H = h[0] / h[1], F = roundTo(1 - g[0] / g[1], 2), n = Math.round(a / H), W = Math.round(a * g[1] / g[0]), b = W - a;
      if (b < 10 || b === a || b === n - a || W > 220) again();
      return num({ prompt: 'In ten years an office warned of ' + s[0] + ' many times. In that time there were ' + n + ' ' + s[1] + '. Its hit rate was ' + fx(H, 2) + ' and its false alarm ratio ' + fx(F, 2) + '. Each hit is one warning for one event. How many of its warnings were false alarms? Answer to the nearest whole number.',
        answer: b, dp: 0, unit: 'warnings', hints: ['The hit rate is a share of the events, and the false alarm ratio is a share of the warnings.', 'Find the hits first. The share of the warnings that were hits is 1 minus the false alarm ratio.'],
        why: 'The hits are ' + tex(fx(H, 2) + ' \\times ' + n + ' = ' + a) + '. They make up ' + tex('1 - ' + fx(F, 2) + ' = ' + fx(1 - F, 2)) + ' of the warnings, so there were ' + tex(a + '/' + fx(1 - F, 2) + ' = ' + W) + ' warnings, of which ' + tex(W + ' - ' + a + ' = ' + b) +
          ' were false. Taking ' + fx(100 * F, 0) + '% of the events instead of the warnings would give ' + fx(F * n, 0) + '.',
        meta: { kind: kind, py: H + ' * ' + n + ' * ' + F + ' / (1 - ' + F + ')' } });
    }
    // two readings of the same table: too often or too seldom, and more or fewer than half of the alarms false
    const s = r.pick(a5Events), days = r.pick(s[1]), k = a5Counts(r, days), a = k[0], b = k[1], c = k[2], d = k[3], bias = (a + b) / (a + c), far = b / (a + b);
    if (Math.abs(bias - 1) < 0.15 || Math.abs(far - 0.5) < 0.08) again();
    const say = function (often, half1) { return 'The event was forecast ' + (often ? 'more' : 'less') + ' often than it happened, and ' + (half1 ? 'more' : 'fewer') + ' than half of the alarms were false.'; };
    return mc(r, { prompt: 'An office keeps score of its yes-or-no forecasts of ' + s[0] + ', one for each of ' + days + ' days:' + a5Two(r, k) + 'What does the table show?',
      right: say(bias > 1, far > 0.5), wrong: [say(bias > 1, far <= 0.5), say(bias <= 1, far > 0.5), say(bias <= 1, far <= 0.5)],
      hints: ['Two sums settle the first half: for how many days was the event forecast, and on how many days did it happen?', 'An alarm is a day for which the event was forecast. The false alarm ratio is the share of those days on which it did not come.'],
      why: 'The event was forecast for ' + tex(a + ' + ' + b + ' = ' + (a + b)) + ' days and happened on ' + tex(a + ' + ' + c + ' = ' + (a + c)) + ', a bias of ' + fx(bias, 2) + '. Of the ' + (a + b) + ' alarms ' + b + ' were false, a ratio of ' + fx(far, 2) + '. Dividing those ' + b + ' by the ' + (b + d) + ' days without an event gives ' + fx(b / (b + d), 2) + ', the false alarm rate, which is a different score.',
      meta: { kind: kind } });
  };
