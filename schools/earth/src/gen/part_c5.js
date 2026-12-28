  // ---------------------------------------------------------------------------------------------------------------------
  // C5, the climate system: the temperature of a planet, the carbon cycle, forcing and warming
  // ---------------------------------------------------------------------------------------------------------------------
  const c5Sigma = 5.67e-8, c5Use = tex('\\sigma = 5.67\\times10^{-8}\\ \\mathrm{W\\,m^{-2}K^{-4}}'), c5Co2 = tex('\\mathrm{CO_2}');
  const c5N = function (x) { return x.toLocaleString('en-US'); };                              // 1,361 in text
  const c5M = function (x) { return c5N(x).replace(/,/g, '{,}'); };                            // 1{,}361 inside math
  const c5R = function (x) { return c5M(Number(x.toPrecision(3))); };                          // three figures inside math, with commas: 42{,}900
  const c5Deg = function (x) { return fx(x, 0).replace('-', '−'); };                           // whole degrees in text
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const c5Chain = function (shown, exact) { if (shown !== exact) again(); };
  // planets without air: [what covers them, albedo, starlight in W/m² on a square meter that faces the star]; ice lasts only far from a star
  const c5Bare = [['dark lava', [0.06, 0.13, 0.01], [900, 5200, 20]], ['gray dust', [0.11, 0.19, 0.01], [700, 3600, 20]],
    ['pale sand', [0.25, 0.36, 0.01], [600, 3000, 20]], ['clean ice', [0.55, 0.72, 0.01], [40, 320, 5]]];
  // planets with air: [what they have, albedo, the surface temperatures in K at which they can look like that]
  const c5Airy = [['wide oceans and few clouds', [0.16, 0.25, 0.01], [279, 335]], ['clouds over half of its face', [0.28, 0.38, 0.01], [276, 340]],
    ['ice caps that reach the middle latitudes', [0.4, 0.52, 0.01], [262, 281]], ['a bright haze all around it', [0.55, 0.72, 0.01], [250, 380]]];

  G['C5-01'] = function (r) {
    const kind = r.pick(['no air', 'under layers', 'albedo', 'layer by layer', 'warmest or coldest']);
    const light = function (S) { return 'A square meter that faces its star receives ' + c5N(S) + ' W/m² of starlight'; };
    if (kind === 'no air') {
      const q = r.pick(c5Bare), a = r.step.apply(null, q[1]), S = r.step.apply(null, q[2]), A = S * (1 - a) / 4, T = Math.pow(A / c5Sigma, 0.25);
      c5Chain(fx(Math.pow(Number(sg(A, 4)) / c5Sigma, 0.25), 0), fx(T, 0));
      return num({ prompt: 'An invented planet without air is covered with ' + q[0] + ' and has an albedo of ' + fx(a, 2) + '. ' + light(S) + '. Treat the planet as a blackbody that is equally warm all over and in balance, and use ' + c5Use + '. What is its temperature? Answer in kelvins, to the nearest kelvin.',
        answer: T, dp: 0, unit: 'K', hints: ['The planet stops a disk of starlight but radiates from its whole surface, and the surface of a sphere is four times as large as the disk. The albedo is the share of the light that is sent straight back.', 'In balance ' + tex('\\dfrac{S(1 - \\alpha)}{4} = \\sigma T^4') + '.'],
        why: 'An average square meter absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + sg(A, 4)) + ' W/m², so ' + tex('T = \\left(\\dfrac{' + sg(A, 4) + '}{5.67\\times10^{-8}}\\right)^{1/4} = ' + fx(T, 0)) + ' K. Leaving out the 4 would give ' + fx(T * Math.SQRT2, 0) + ' K.',
        meta: { kind: kind, py: 'earth.planet_temperature(' + S + ', ' + a + ')' } });
    }
    if (kind === 'under layers') {
      const q = r.pick(c5Airy), a = r.step.apply(null, q[1]), n = r.int(1, 3), goal = r.int(q[2][0], q[2][1]);
      const S = Math.round(4 * c5Sigma * Math.pow(goal, 4) / ((n + 1) * (1 - a)) / 10) * 10, A = S * (1 - a) / 4, T = Math.pow((n + 1) * A / c5Sigma, 0.25), C = T - 273.15, bare = Math.pow(roundTo(A, 1) / c5Sigma, 0.25) - 273.15;
      if (Math.abs(C) < 2) again();
      c5Chain(fx(Math.pow((n + 1) * roundTo(A, 1) / c5Sigma, 0.25), 1), fx(T, 1));
      return num({ prompt: 'An invented planet has ' + q[0] + '. Its albedo is ' + fx(a, 2) + '. ' + light(S) + ', and the planet is in balance. Its air acts like ' + (n === 1 ? 'one layer that lets starlight through and absorbs' : ['two', 'three'][n - 2] + ' layers that let starlight through and absorb') + ' all infrared. Use ' + c5Use + ' and 0 °C = 273.15 K. How warm is the ground? Answer in °C, to the nearest degree.',
        answer: C, dp: 0, unit: '°C', hints: ['Without air the ground would have to send out just the starlight that it absorbs. A layer sends as much infrared down as up, so the ground gets more and has to send out more.', tex('\\sigma T_\\mathrm{s}^4 = (n + 1)\\,\\dfrac{S(1 - \\alpha)}{4}') + ' for ' + tex('n') + ' layers. The law gives kelvins.'],
        why: 'The planet absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + fx(A, 1)) + ' W/m², and the ground sends out ' + ['twice', 'three times', 'four times'][n - 1] + ' as much. So ' + tex('T_\\mathrm{s} = \\left(\\dfrac{' + (n + 1) + ' \\times ' + fx(A, 1) + '}{5.67\\times10^{-8}}\\right)^{1/4} = ' + fx(T, 1)) + ' K, which is ' + c5Deg(C) + ' °C. Without its air the planet would be at ' + c5Deg(bare) + ' °C.',
        meta: { kind: kind, py: 'earth.planet_temperature(' + S + ', ' + a + ', ' + n + ') - 273.15' } });
    }
    if (kind === 'albedo') {
      const goal = r.step(0.08, 0.76, 0.01), S = r.step(420, 2800, 20), T = Math.round(Math.pow(S * (1 - goal) / (4 * c5Sigma), 0.25)), out = c5Sigma * Math.pow(T, 4), a = 1 - 4 * out / S;
      if (a < 0.06 || a > 0.79) again();
      c5Chain(fx(4 * Number(sg(out, 4)) / S, 3) + fx(1 - roundTo(1 - a, 3), 2), fx(1 - a, 3) + fx(a, 2));
      return num({ prompt: r.pick(['A telescope collects the infrared of an invented planet and finds that the planet as a whole radiates', 'A spacecraft on its way past an invented planet finds that the planet as a whole radiates']) + ' like a blackbody at ' + T + ' K. ' + light(S) + ', and the planet is in balance. Use ' + c5Use + '. What is its albedo? Answer to two decimal places.',
        answer: a, dp: 2, unit: '', hints: ['Work out how much an average square meter sends out. In balance it absorbs as much.', tex('\\dfrac{S(1 - \\alpha)}{4} = \\sigma T^4') + '. Solve for ' + tex('1 - \\alpha') + ' first.'],
        why: 'An average square meter sends out ' + tex('5.67\\times10^{-8} \\times ' + T + '^4 = ' + sg(out, 4)) + ' W/m² and absorbs as much, so ' + tex('1 - \\alpha = \\dfrac{4 \\times ' + sg(out, 4) + '}{' + c5M(S) + '} = ' + fx(1 - a, 3)) + ' and ' + tex('\\alpha = ' + fx(a, 2)) + '. ' + (a < 0.2 ? 'So little reflected light points to dark rock or open sea under a clear sky.' : a < 0.45 ? 'Earth, with its clouds, ice and sand, reflects 0.30.' : 'Only ice, snow or bright clouds send back that much.'),
        meta: { kind: kind, py: '1 - 4 * earth.blackbody_flux(' + T + ') / ' + S } });
    }
    if (kind === 'layer by layer') {
      const m = r.int(8, 18), k = r.int(8, 40), S = 80 * k, a = 1 - m / 20, A = k * m, T = [1, 2, 3].map(function (j) { return Math.pow(j * A / c5Sigma, 0.25); });      // the flows come out whole
      if (A < 130 || A > 300) again();
      const row = function (name, j) { return [name, { v: j * A, dp: 0, tol: 0.5 }, { v: T[j - 1], dp: 0, tol: Math.min(1, fair(T[j - 1], 0)) }]; };
      return tb({ prompt: 'The air of an invented planet acts like two layers, one above the other. Both let starlight through and absorb all infrared, and each sends out as much infrared upward as downward. ' + light(S) + ', the albedo is ' + fx(a, 2) + ', and everything is in balance. Use ' + c5Use + '. Fill in the infrared that each level sends upward and its temperature, all to the nearest whole number.',
        header: ['Level', 'Infrared sent upward (W/m²)', 'Temperature (K)'],
        rows: [row('Upper layer', 1), row('Lower layer', 2), row('Ground', 3)],
        hints: ['Start at the top. Only the upper layer radiates to space, so it must send up as much as the planet absorbs.', 'Then balance the upper layer: what it sends out on both sides has to come from the lower layer. For the temperatures use ' + tex('T = (F/\\sigma)^{1/4}') + ', with ' + tex('F') + ' the infrared sent upward.'],
        why: 'The planet absorbs ' + tex(c5M(S) + ' \\times ' + fx(1 - a, 2) + '/4 = ' + A) + ' W/m², and the upper layer sends that much to space. It loses as much downward, so the lower layer has to supply ' + 2 * A + ' W/m². The ground sends up ' + tex(A + ' + ' + 2 * A + ' = ' + 3 * A) + ' W/m², the starlight and the infrared that reach it. The temperatures are ' + T.map(function (t) { return fx(t, 0); }).join(', ').replace(/, (\d+)$/, ' and $1') + ' K: each level is warmer than the one above it.',
        meta: { kind: kind, py: '[' + [0, 1, 2].map(function (n) { return (n + 1) + ' * ' + S + ' * (1 - ' + fx(a, 2) + ') / 4, earth.planet_temperature(' + S + ', ' + fx(a, 2) + ', ' + n + ')'; }).join(', ') + ']' } });
    }
    // the right planet comes first; the others lead in one property each: starlight, albedo, layers
    const hot = r.int(0, 1) === 1, P = hot ? [[r.step(1100, 1700, 50), r.step(0.24, 0.4, 0.01), r.int(1, 2)], [r.step(2200, 3400, 50), r.step(0.6, 0.75, 0.01), r.int(0, 1)], [r.step(500, 900, 50), r.step(0.06, 0.14, 0.01), r.int(0, 1)], [r.step(300, 700, 50), r.step(0.42, 0.58, 0.01), 3]]
      : [[r.step(650, 1000, 50), r.step(0.48, 0.6, 0.01), 1], [r.step(300, 500, 50), r.step(0.08, 0.25, 0.01), r.int(2, 3)], [r.step(2400, 3600, 50), r.step(0.66, 0.78, 0.01), r.int(1, 2)], [r.step(1700, 2800, 50), r.step(0.1, 0.32, 0.01), 0]];
    const up = P.map(function (p) { return (p[2] + 1) * p[0] * (1 - p[1]) / 4; }), say = function (p) { return c5N(p[0]) + ' W/m² of starlight, an albedo of ' + fx(p[1], 2) + ' and ' + ['no layers', 'one layer', 'two layers', 'three layers'][p[2]] + ' of air'; };
    if (up.some(function (x, i) { return i > 0 && (hot ? x > 0.8 * up[0] : x < 1.25 * up[0]); })) again();
    return mc(r, { prompt: 'Four invented planets are in balance with their stars. For each you know the starlight on a square meter that faces the star, the albedo, and how the air behaves: like a number of layers that let starlight through and absorb all infrared. Which planet has the ' + (hot ? 'warmest' : 'coldest') + ' ground?',
      right: say(P[0]), wrong: P.slice(1).map(say),
      hints: ['The warmer the ground, the more infrared it sends out. How much does each ground have to send out?', 'It sends out ' + tex('(n + 1)\\,\\dfrac{S(1 - \\alpha)}{4}') + ' under ' + tex('n') + ' layers of air.'],
      why: 'On the planet with ' + c5N(P[0][0]) + ' W/m² of starlight the ground sends out ' + tex((P[0][2] + 1) + ' \\times ' + c5M(P[0][0]) + ' \\times ' + fx(1 - P[0][1], 2) + '/4 = ' + fx(up[0], 0)) + ' W/m². On the others the same sum gives ' +
        (hot ? fx(up[1], 0) + ' for the one with the most starlight, ' + fx(up[2], 0) + ' for the darkest and ' + fx(up[3], 0) + ' for the one with the most layers.' : fx(up[1], 0) + ' for the one with the least starlight, ' + fx(up[2], 0) + ' for the brightest and ' + fx(up[3], 0) + ' for the one without layers.') + ' No single property decides; the product does.',
      meta: { kind: kind } });
  };

  // where carbon turns into carbon dioxide on land: [the story, hectares, tonnes of carbon from each hectare]
  const c5Losses = [['The peat of a drained bog rots away. The bog covers ', [600, 9500, 100], [3, 8.5, 0.5], ' hectares, and every hectare loses ', ' tonnes of carbon a year. All of it goes into the air as ', ' How much ', ' is that in a year?'],
    ['A wildfire burns ', [300, 8500, 100], [18, 55, 1], ' hectares of forest, and every hectare gives off ', ' tonnes of carbon. All of it goes into the air as ', ' How much ', ' is that?']];
  const c5Sources = [['A family car', [2.4, 5.8, 0.1], 1], ['The oven of a village bakery', [6, 19, 0.5], 1], ['A small ferry', [220, 780, 10], 0]];
  // stores in which carbon comes and goes: stock, residence time in years, the largest inflow that nature brings, decimals of the flow, the start, the change up, the change down, the question
  const c5Stores = [
    { stock: [44, 88, 1], tau: [20, 34], most: 5, dp: 1, unit: 'tonnes per hectare', text: function (s, a) { return 'The soil of a field holds ' + s + ' tonnes of carbon on each hectare. Roots and straw bring in ' + a + ' tonnes a year, and decay takes out as much. '; },
      up: 'Then the farmer grows a second crop every winter, and the input rises to ', down: 'Then the farmer sells the straw instead of leaving it on the field, and the input falls to ', tail: ' tonnes a year. ', ask: 'At how many tonnes per hectare does the soil level off?' },
    { stock: [1800, 8600, 100], tau: [3, 9], dp: 0, unit: 'tonnes', text: function (s, a) { return 'The water of a lake holds ' + s + ' tonnes of dissolved carbon. Streams bring in ' + a + ' tonnes a year, and as much leaves the lake. '; },
      up: 'Then a wood upstream is cleared, and the streams bring in ', down: 'Then the ditches that drain a bog upstream are blocked, and the streams bring in only ', tail: ' tonnes a year. ', ask: 'At how many tonnes does the carbon in the lake level off?' },
    { stock: [640, 1500, 10], tau: [2.5, 6], most: 500, dp: 0, unit: 'g/m²', text: function (s, a) { return 'The litter on a forest floor holds ' + s + ' grams of carbon on each square meter. Falling leaves and twigs bring in ' + a + ' grams a year, and decay takes out as much. '; },
      up: 'Then the trees close their canopy, and the fall of leaves grows to ', down: 'Then some of the trees are felled, and the fall of leaves drops to ', tail: ' grams a year. ', ask: 'At how many grams per square meter does the litter level off?' }
  ];

  G['C5-03'] = function (r) {
    const kind = r.pick(['carbon dioxide', 'allowed emissions', 'new level', 'yearly budget', 'longest stay']);
    const same = tex('1\\ \\mathrm{t\\,C} = 3.664\\ \\mathrm{t\\,CO_2}'), gig = tex('1\\ \\mathrm{Gt\\,C} = 3.664\\ \\mathrm{Gt\\,CO_2}');
    if (kind === 'carbon dioxide') {
      const scene = r.int(0, 3), hints = ['A tonne of carbon and a tonne of ' + c5Co2 + ' are different amounts. How much carbon is there?', 'One tonne of carbon makes 3.664 tonnes of ' + c5Co2 + ', because the two oxygen atoms add their weight.'];
      if (scene === 0) {
        const m = r.step(0.8, 6.4, 0.1), p = r.int(48, 86), c = m * p / 100;
        return num({ prompt: 'A power station burns ' + fx(m, 1) + ' million tonnes of coal a year. The coal is ' + p + '% carbon by mass, and all of that carbon leaves the stack as ' + c5Co2 + '. Use ' + same + '. How much ' + c5Co2 + ' does the station give off in a year? Answer in millions of tonnes, to three significant figures.',
          answer: 3.664 * c, sf: 3, unit: 'million tonnes', hints: hints,
          why: 'The coal holds ' + tex(fx(m, 1) + ' \\times ' + fx(p / 100, 2) + ' = ' + sg(c, 4)) + ' million tonnes of carbon, which make ' + tex(sg(c, 4) + ' \\times 3.664 = ' + sg(3.664 * c, 3)) + ' million tonnes of ' + c5Co2 + '. The gas weighs more than the coal did, because its oxygen comes out of the air.',
          meta: { kind: kind, py: m + ' * ' + p + ' / 100 * 3.664' } });
      }
      if (scene === 3) {
        const q = r.pick(c5Sources), e = r.step.apply(null, q[1]), p = r.int(46, 52), c = e / 3.664;
        c5Chain(sg(100 * Number(sg(c, 4)) / p, 3), sg(100 * c / p, 3));
        return num({ prompt: q[0] + ' gives off ' + fx(e, q[2]) + ' tonnes of ' + c5Co2 + ' a year. The dry wood of a pine is ' + p + '% carbon by mass. Use ' + same + '. How many tonnes of this wood hold as much carbon as goes into the air in a year? Answer to three significant figures.',
          answer: 100 * c / p, sf: 3, unit: 'tonnes', hints: hints,
          why: 'The gas holds ' + tex(fx(e, q[2]) + '/3.664 = ' + sg(c, 4)) + ' tonnes of carbon, and ' + tex(sg(c, 4) + '/' + fx(p / 100, 2) + ' = ' + sg(100 * c / p, 3)) + ' tonnes of wood hold as much. Taking the tonnes of ' + c5Co2 + ' for tonnes of carbon would give ' + c5N(Number((100 * e / p).toPrecision(3))) + ' tonnes of wood.',
          meta: { kind: kind, py: e + ' / 3.664 / (' + p + ' / 100)' } });
      }
      const q = c5Losses[scene - 1], ha = r.step.apply(null, q[1]), t = r.step.apply(null, q[2]), c = ha * t;
      return num({ prompt: q[0] + c5N(ha) + q[3] + t + q[4] + c5Co2 + '. Use ' + same + '.' + q[5] + c5Co2 + q[6] + ' Answer in tonnes, to three significant figures.',
        answer: 3.664 * c, sf: 3, unit: 'tonnes', hints: hints,
        why: 'The land loses ' + tex(c5M(ha) + ' \\times ' + t + ' = ' + c5M(c)) + ' tonnes of carbon, which make ' + tex(c5M(c) + ' \\times 3.664 = ' + c5R(3.664 * c)) + ' tonnes of ' + c5Co2 + '. Say which of the two you mean in a report: the same loss looks 3.7 times smaller in tonnes of carbon.',
        meta: { kind: kind, py: ha + ' * ' + t + ' * 3.664' } });
    }
    if (kind === 'allowed emissions') {
      const R = r.int(18, 95), s = r.int(42, 55), from = r.int(428, 440), plan = r.int(0, 1) === 1, x = Number(sg(R * 2.12, 4)), y = Number(sg(100 * x / s, 4)), z = 3.664 * R * 212 / s;
      c5Chain(c5R(3.664 * y), c5R(z));
      return num({ prompt: (plan ? 'Suppose that the ' + c5Co2 + ' in the air may rise by another ' + R + ' ppm and no further' : 'In an invented scenario the ' + c5Co2 + ' in the air climbs from ' + from + ' to ' + (from + R) + ' ppm') + '. Of all that people emit, ' + s + '% stays in the air. Use 2.12 Gt C for each ppm and ' + gig + '. How much ' + c5Co2 + (plan ? ' could people emit in all?' : ' do people emit in all on the way?') + ' Answer in Gt of ' + c5Co2 + ' (1 Gt is a billion tonnes), to three significant figures.',
        answer: z, sf: 3, unit: 'Gt', hints: ['How many Gt of carbon does the air gain? That is only the share that stays.', 'Divide the gain by the share to get all the carbon emitted, then change carbon to ' + c5Co2 + '.'],
        why: 'The air gains ' + (plan ? '' : tex((from + R) + ' - ' + from + ' = ' + R) + ' ppm, or ') + tex(R + ' \\times 2.12 = ' + sg(x, 4)) + ' Gt C. That is ' + s + '% of ' + tex(sg(x, 4) + '/' + fx(s / 100, 2) + ' = ' + sg(y, 4)) + ' Gt C, and ' + tex(sg(y, 4) + ' \\times 3.664 = ' + c5R(z)) + ' Gt of ' + c5Co2 + '. At 43.3 Gt a year, the Global Carbon Budget\'s figure for 2026 with land use included, that takes about ' + Math.round(Number(z.toPrecision(3)) / 43.3) + ' years.',
        meta: { kind: kind, py: R + ' * 2.12 * 3.664 / (' + s + ' / 100)' } });
    }
    if (kind === 'new level') {
      const q = r.pick(c5Stores), s = r.step.apply(null, q.stock), tau0 = r.step(q.tau[0], q.tau[1], 0.1), unit = q.dp ? 0.1 : 10, a = Math.round(s / tau0 / unit) * unit, more = r.int(0, 1) === 1, b = Math.round(a * (more ? r.step(1.15, 1.5, 0.01) : r.step(0.6, 0.86, 0.01)) / unit) * unit, tau = s / a, z = b * tau;
      if (q.most && Math.max(a, b) > q.most) again();                                                                    // no wood drops more leaves than this
      c5Chain(c5R(b * Number(sg(tau, 3))), c5R(z));
      const f = function (x) { return q.dp ? fx(x, 1) : c5N(Math.round(x)); }, g = function (x) { return f(x).replace(/,/g, '{,}'); };
      return num({ prompt: q.text(c5N(s), f(a)) + (more ? q.up : q.down) + f(b) + q.tail + 'Every year the same share of the stock leaves as before. ' + q.ask + ' Answer to three significant figures.',
        answer: z, sf: 3, unit: q.unit, hints: ['The average stay of the carbon does not change. Find it from the old stock and the old flow.', 'A steady stock is the flow times the residence time.'],
        why: 'Carbon stays ' + tex(c5M(s) + '/' + g(a) + ' = ' + sg(tau, 3)) + ' years on average, so the new steady stock is ' + tex(g(b) + ' \\times ' + sg(tau, 3) + ' = ' + c5R(z)) + ' ' + q.unit + '. The stock needs time to get there: after three residence times, about ' + Math.round(3 * Number(sg(tau, 3))) + ' years, it has covered 95% of the way.',
        meta: { kind: kind, py: s + ' * ' + fx(b, 1) + ' / ' + fx(a, 1) } });
    }
    if (kind === 'yearly budget') {
      const F = r.step(33, 41, 0.1), L = r.step(2.6, 6.4, 0.1), g = r.step(1.5, 3.6, 0.1), sea = r.step(2.4, 3.2, 0.1), v = [F / 3.664, L / 3.664, 2.12 * g], land = v[0] + v[1] - v[2] - sea, w = v.map(function (x) { return roundTo(x, 2); });
      if (land < 0.7 || land > 5 || Math.abs(w[0] + w[1] - w[2] - sea - roundTo(land, 2)) > 0.004) again();                 // so that the printed sum adds up
      const cell = function (x) { return { v: x, dp: 1, tol: fair(x, 1) }; };
      return tb({ prompt: 'Here is a year of the global carbon budget, with figures made up for this problem. Everything that is emitted ends up in the air, in the sea or on land. Use ' + gig + ' and 2.12 Gt C for each ppm. Fill in the last column, in Gt C to one decimal place.',
        header: ['Flow', 'Reported as', 'Gt C'],
        rows: [['Emitted by fossil fuels and cement', fx(F, 1) + ' Gt ' + c5Co2, cell(v[0])], ['Emitted by clearing forest and other changes of land use', fx(L, 1) + ' Gt ' + c5Co2, cell(v[1])], ['Growth of the ' + c5Co2 + ' in the air', fx(g, 1) + ' ppm', cell(v[2])],
          ['Uptake by the sea', fx(sea, 1) + ' Gt C', fx(sea, 1)], ['Uptake by the land', 'whatever is left', { v: land, dp: 1, tol: 0.1 }]],
        hints: ['Put every flow in the same unit before you add or subtract.', 'Emissions = growth in the air + uptake by the sea + uptake by the land.'],
        why: 'Emitted: ' + tex(fx(F, 1) + '/3.664 = ' + fx(v[0], 2)) + ' and ' + tex(fx(L, 1) + '/3.664 = ' + fx(v[1], 2)) + ' Gt C. Growth in the air: ' + tex(fx(g, 1) + ' \\times 2.12 = ' + fx(v[2], 2)) + ' Gt C. What is left went into the land: ' + tex(fx(v[0], 2) + ' + ' + fx(v[1], 2) + ' - ' + fx(v[2], 2) + ' - ' + fx(sea, 1) + ' = ' + fx(land, 2)) + ' Gt C. In this year ' + fx(100 * w[2] / (w[0] + w[1]), 0) + '% of the emissions stayed in the air.',
        meta: { kind: kind, py: '[' + F + ' / 3.664, ' + L + ' / 3.664, 2.12 * ' + g + ', (' + F + ' + ' + L + ') / 3.664 - 2.12 * ' + g + ' - ' + sea + ']' } });
    }
    // the right store comes first; the others hold the most, pass on the least, and pass on the most (reeds and hay, which rot within a few years)
    const names = r.shuffle(['spruce wood', 'beech wood', 'oak wood', 'pasture soil', 'heath']).slice(0, 3).concat(r.pick(['reed marsh', 'hay meadow'])), pair = function (s, tau, by) { return [Math.round(s / 100) * 100, Math.max(by, Math.round(s / tau / by) * by)]; };
    const B = [pair(r.int(8500, 17000), r.int(52, 88), 10), pair(r.int(24000, 48000), r.int(20, 38), 50), pair(r.int(1200, 3600), r.int(19, 40), 5), pair(r.int(7000, 19000), r.int(4, 9), 50)], tau = B.map(function (b) { return b[0] / b[1]; });
    if (B[2][1] >= B[0][1] || B[3][1] <= B[1][1] || Math.max(tau[1], tau[2], tau[3]) > 0.78 * tau[0]) again();
    const say = function (b, i) { return 'The ' + names[i] + ': holds ' + c5N(b[0]) + ' tonnes, passes on ' + c5N(b[1]) + ' tonnes a year'; };
    return mc(r, { prompt: 'Four stores of carbon ' + r.pick(['on an invented island', 'in an invented valley', 'around an invented lake']) + ' have hardly changed for many years, because each passes on as much carbon every year as it takes in. In which of them does an atom of carbon stay longest on average?',
      right: say(B[0], 0), wrong: B.slice(1).map(function (b, i) { return say(b, i + 1); }),
      hints: ['Neither the amount held nor the amount passed on answers the question alone.', 'The residence time is the stock divided by the flow.'],
      why: 'Stock over flow gives ' + tex(c5M(B[0][0]) + '/' + c5M(B[0][1]) + ' = ' + fx(tau[0], 0)) + ' years for the ' + names[0] + ', against ' + fx(tau[1], 0) + ' for the ' + names[1] + ', which holds the most, ' + fx(tau[2], 0) + ' for the ' + names[2] + ', which passes on the least, and ' + fx(tau[3], 0) + ' for the ' + names[3] + ', which passes on the most.',
      meta: { kind: kind } });
  };

  G['C5-07'] = function (r) {
    const kind = r.pick(['forcing', 'warming', 'level for a warming', 'feedback from the past', 'strongest rise']);
    const law = tex('F = 5.35\\ln(C/C_0)') + ' W/m²';
    if (kind === 'forcing') {
      const scene = r.int(0, 2), a = [r.pick([278, 425, 430, 440]), 280, r.step(820, 1200, 10)][scene], b = [r.step(480, 940, 10), r.int(180, 232), r.step(420, 680, 10)][scene], F = E().co2Forcing(b, a);
      if (Math.abs(F) < 0.6) again();
      c5Chain(fx(5.35 * roundTo(F / 5.35, 4), 2), fx(F, 2));
      return num({ prompt: ['In an invented scenario the ' + c5Co2 + ' in the air climbs from ' + a + ' to ' + b + ' ppm.', 'As an ice age sets in, the ' + c5Co2 + ' in the air falls from ' + a + ' to ' + b + ' ppm.', 'Over millions of years of an invented past, the weathering of new mountains draws the ' + c5Co2 + ' in the air down from ' + c5N(a) + ' to ' + b + ' ppm.'][scene] +
          ' Use ' + law + ', which is positive when it warms. How large is the forcing? Answer in W/m² to two decimal places, with a minus sign if it is negative.',
        answer: F, dp: 2, unit: 'W/m²', hints: ['The forcing depends on the ratio of the new level to the old one and not on the difference.', 'Divide the new level by the old one, take the natural logarithm and multiply by 5.35.'],
        why: tex('F = 5.35\\ln(' + b + '/' + c5M(a) + ') = 5.35 \\times ' + (F < 0 ? '(' + fx(F / 5.35, 4) + ')' : fx(F / 5.35, 4)) + ' = ' + fx(F, 2)) + ' W/m². ' + (F < 0 ? 'The sign is negative because less ' + c5Co2 + ' lets more infrared escape to space.' : 'Every doubling adds the same ' + tex('5.35\\ln 2 = 3.71') + ' W/m², so each further ppm does a little less than the one before.'),
        meta: { kind: kind, py: 'earth.co2_forcing(' + b + ', ' + a + ')' } });
    }
    if (kind === 'warming') {
      const b = r.step(420, 1100, 10), lam = r.step(0.8, 1.8, 0.05), F = E().co2Forcing(b, 278), T = F / lam;
      if (T < 1.2 || T > 7) again();
      c5Chain(fx(roundTo(F, 2) / lam, 1), fx(T, 1));
      return num({ prompt: r.pick(['In one climate model', 'In an invented climate']) + ' the feedback parameter is ' + tex('\\lambda = ' + fx(lam, 2)) + ' W/m² per °C: for each degree that the surface warms, the planet sends that much more to space. The ' + c5Co2 + ' in the air rises from 278 to ' + c5N(b) + ' ppm, stays there, and nothing else is changed from outside. Use ' + law + '. How much warmer is the surface once the planet is in balance again? Answer in °C to one decimal place.',
        answer: T, dp: 1, unit: '°C', hints: ['The surface warms until the extra energy sent to space equals the forcing.', 'Find the forcing first, then divide it by the feedback parameter: ' + tex('T = F/\\lambda') + '.'],
        why: tex('F = 5.35\\ln(' + c5M(b) + '/278) = ' + fx(F, 2)) + ' W/m², and ' + tex('T = ' + fx(F, 2) + '/' + fx(lam, 2) + ' = ' + fx(T, 1)) + ' °C. The deep ocean takes centuries to warm, so the surface lags behind this figure for a long time.',
        meta: { kind: kind, py: 'earth.co2_forcing(' + b + ') / ' + lam } });
    }
    if (kind === 'level for a warming') {
      const T = r.step(1.4, 4, 0.1), lam = r.step(0.8, 1.8, 0.05), F = roundTo(lam * T, 4), C = 278 * Math.exp(F / 5.35);
      if (C > 900) again();
      return num({ prompt: 'Suppose that the world is to level off ' + fx(T, 1) + ' °C warmer than it was when the air held 278 ppm of ' + c5Co2 + ', and that ' + c5Co2 + ' is the only thing that changes from outside. The feedback parameter is ' + tex('\\lambda = ' + fx(lam, 2)) + ' W/m² per °C: for each degree of warming the planet sends that much more to space. Use ' + law + '. At what level must the ' + c5Co2 + ' stop? Answer in ppm, to three significant figures.',
        answer: C, sf: 3, unit: 'ppm', hints: ['Work backward. What forcing keeps the planet that much warmer? In balance ' + tex('F = \\lambda T') + '.', 'Solve ' + tex('F = 5.35\\ln(C/C_0)') + ' for ' + tex('C') + ': divide by 5.35, take the exponential and multiply by ' + tex('C_0') + '.'],
        why: tex('F = ' + fx(lam, 2) + ' \\times ' + fx(T, 1) + ' = ' + (roundTo(F, 2) === F ? fx(F, 2) : fx(F, 3))) + ' W/m², so ' + tex('C = 278\\,e^{' + (roundTo(F, 2) === F ? fx(F, 2) : fx(F, 3)) + '/5.35} = ' + c5R(C)) + ' ppm. In the real world methane adds to the warming and haze takes some away, so ' + c5Co2 + ' alone does not settle the level.',
        meta: { kind: kind, py: 'earth.solve(lambda c: earth.co2_forcing(c) - ' + lam + ' * ' + T + ', 278, 3000)' } });
    }
    if (kind === 'feedback from the past') {
      const cold = r.int(0, 1) === 1, c = cold ? r.int(182, 215) : r.step(400, 860, 10), x = cold ? r.step(3.2, 5.8, 0.1) : r.step(0.8, 2.4, 0.1), F1 = Math.abs(E().co2Forcing(c, 280)), F = F1 + x, T = roundTo(F / r.step(0.9, 1.7, 0.01), 1), lam = F / T;
      if (cold && (T < 4 || T > 7.5)) again();                                                                             // the last cold peak was 5 to 7 °C colder
      c5Chain(fx(roundTo(F, 2) / T, 2), fx(lam, 2));
      return num({ prompt: (cold ? 'In an invented ice age, modeled on the real ones, ' + c5Co2 + ' falls from 280 to ' + c + ' ppm. Wide ice sheets and dust also send more sunlight back, which takes away another ' + fx(x, 1) + ' W/m². The world ends up ' + fx(T, 1) + ' °C colder'
          : 'In an invented warm age of the distant past ' + c5Co2 + ' stood at ' + c + ' ppm instead of 280. There was less ice and more forest, so the ground also absorbed another ' + fx(x, 1) + ' W/m² of sunlight. The world was ' + fx(T, 1) + ' °C warmer') + ' and in balance. Use ' + law + ' for ' + c5Co2 + ' and count the rest as forcing too. By how much does the energy that the planet sends out change for each degree? This is the feedback parameter ' + tex('\\lambda') + '. Answer in W/m² per °C, as a positive number to two decimal places.',
        answer: lam, dp: 2, unit: 'W/m² per °C', hints: ['Add up everything that ' + (cold ? 'cooled' : 'warmed') + ' the planet from outside, in W/m².', 'In balance ' + tex('T = F/\\lambda') + ', so divide the whole forcing by the change in temperature.'],
        why: 'The change in ' + c5Co2 + ' ' + (cold ? 'takes away ' : 'adds ') + tex('5.35\\ln(' + (cold ? '280/' + c : c + '/280') + ') = ' + fx(F1, 2)) + ' W/m², which makes ' + tex(fx(F1, 2) + ' + ' + fx(x, 1) + ' = ' + fx(F, 2)) + ' W/m² in all. So ' + tex('\\lambda = ' + fx(F, 2) + '/' + fx(T, 1) + ' = ' + fx(lam, 2)) + ' W/m² per °C. In a climate like this one, a doubling of ' + c5Co2 + ' would bring ' + tex('3.71/' + fx(lam, 2) + ' = ' + fx(3.71 / roundTo(lam, 2), 1)) + ' °C.',
        meta: { kind: kind, py: '(abs(earth.co2_forcing(' + c + ', 280)) + ' + x + ') / ' + T } });
    }
    // the right rise comes first; the others have the largest difference, the highest end and the lowest start
    const five = function (x) { return Math.round(x / 5) * 5; }, a = [r.step(230, 300, 5), r.step(520, 680, 5), r.step(800, 960, 5), r.step(160, 195, 5)];
    const b = [five(a[0] * r.step(1.45, 1.65, 0.01)), a[1] + r.step(190, 260, 5), a[2] + r.step(80, 140, 5), five(a[3] * r.step(1.2, 1.32, 0.01))], F = a.map(function (x, i) { return E().co2Forcing(b[i], x); });
    if (F.some(function (f, i) { return i > 0 && f > 0.86 * F[0]; }) || b[1] - a[1] < b[0] - a[0] + 20 || b[2] < b[1] + 20) again();
    const say = function (i) { return 'From ' + c5N(a[i]) + ' to ' + c5N(b[i]) + ' ppm'; };
    return mc(r, { prompt: 'In four invented climates that are alike in every other way, ' + c5Co2 + ' rises from one steady level to another. Its forcing is ' + law + '. Which rise warms the surface most in the end?',
      right: say(0), wrong: [say(1), say(2), say(3)],
      hints: ['The feedback is the same in all four, so the strongest forcing brings the most warming.', 'Compare the ratios ' + tex('C/C_0') + ', not the differences.'],
      why: 'From ' + a[0] + ' to ' + b[0] + ' ppm the ratio is ' + tex(b[0] + '/' + a[0] + ' = ' + fx(b[0] / a[0], 2)) + ', and the forcing ' + tex('5.35\\ln ' + fx(b[0] / a[0], 2) + ' = ' + fx(5.35 * Math.log(roundTo(b[0] / a[0], 2)), 2)) + ' W/m². The rise with the largest difference, ' + (b[1] - a[1]) + ' ppm, gives ' + fx(F[1], 2) + ' W/m², the one that ends highest ' + fx(F[2], 2) + ', and the one that starts lowest ' + fx(F[3], 2) + '. The logarithm counts how many times the gas has grown, not by how many ppm.',
      meta: { kind: kind } });
  };
