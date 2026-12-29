  // ---------------------------------------------------------------------------------------------------------------------
  // R1, review for the Fundamentals of Geology exam: map scale, thickness and gradient; Darcy's law; effective stress and slopes.
  // Only numbers and choices of four, as the lessons of this course have them, in U.S. units as well as SI.
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals, in text and inside math; n significant figures written out in full, in text and inside math
  const r1N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  const r1T = function (x, d) { return r1N(x, d).replace(/,/g, '{,}'); };
  const r1S = function (x, n) { const e = parts(x, n)[1], d = Math.max(0, n - 1 - e), k = Math.pow(10, Math.max(0, e - n + 1)); return r1N(k * roundTo(x / k, d), d); };
  const r1Sm = function (x, n) { return r1S(x, n).replace(/,/g, '{,}'); };
  // a number rounded to n figures; a draw is dropped when the sum as printed, step by step, would end on another figure than the exact one
  const r1K = function (x, n) { const p = parts(x, n); return Number(p[0] + 'e' + p[1]); };
  const r1Same = function (shown, exact) { if (shown !== exact) again(); };
  // a value on the way, with up to n figures and no empty zeros at its end, inside math
  const r1G = function (x, n) { return r1K(x, n).toLocaleString('en-US', { maximumFractionDigits: 12 }).replace(/,/g, '{,}'); };
  const r1Sin = function (a) { return Math.sin(E().rad(a)); }, r1Cos = function (a) { return Math.cos(E().rad(a)); }, r1Tan = function (a) { return Math.tan(E().rad(a)); };
  const r1Two = function (x) { return Number(x.toPrecision(2)); };
  const r1Words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const r1Up = function (s) { return s[0].toUpperCase() + s.slice(1); };

  // lengths that are known on the ground: [what it is, feet, meters]
  const r1Known = [['a straight runway', 5400, 1650], ['a straight canal between two bridges', 3700, 1130], ['a straight stretch of railroad between two crossings', 5280, 1610], ['one side of a square farm field', 2640, 805], ['a causeway across a bay', 7900, 2410]];
  // beds: [the rock, least and greatest thickness in feet]
  const r1Beds = [['limestone', 60, 900], ['sandstone', 40, 700], ['quartzite', 50, 600], ['conglomerate', 30, 400], ['dolomite', 60, 800]];
  G['R1-01'] = function (r) {
    const kind = r.pick(['map to ground', 'photo scale', 'thickness', 'stream gradient', 'steepest allowed']), us = r.int(0, 1) === 1;
    if (kind === 'map to ground') {
      if (r.int(0, 1)) {
        const scale = r.pick(us ? [24000, 62500, 100000] : [25000, 50000, 250000]), x = us ? r.step(1.4, 9.4, 0.05) : r.step(3.2, 18.6, 0.1), d = us ? x * scale / 12 / 5280 : x * scale / 1e5, what = r.pick(['The line of a cross-section', 'The route of a planned pipeline', 'A straight stretch of fault scarp']);
        if (us) r1Same(sg(x * roundTo(scale / 12, 0) / 5280, 3), sg(d, 3));
        return num({ prompt: what + ' measures ' + (us ? fx(x, 2) + ' inches' : fx(x, 1) + ' cm') + ' on an invented map at 1:' + r1N(scale) + '. How long is it on the ground? ' + (us ? 'A mile is 5,280 feet. Answer in miles' : 'Answer in kilometers') + ', to three significant figures.',
          answer: d, sf: 3, unit: us ? 'miles' : 'km', hints: ['At 1:' + r1N(scale) + ' one ' + (us ? 'inch' : 'centimeter') + ' on the map stands for ' + r1N(scale) + (us ? ' inches' : ' centimeters') + ' on the ground.', us ? 'Divide by 12 to get feet, then by the feet in a mile.' : 'A kilometer is 100,000 cm.'],
          why: us ? 'One inch of the map is ' + tex(r1T(scale) + '/12 = ' + r1T(scale / 12)) + ' ft of ground, so the length is ' + tex(fx(x, 2) + ' \\times ' + r1T(scale / 12) + '/5{,}280 = ' + sg(d, 3)) + ' miles. ' + (scale === 24000 ? 'At this scale an inch is 2,000 ft, a number worth having ready.' : 'At this scale an inch is about ' + fx(scale / 63360, 1) + (scale > 63360 * 1.1 ? ' miles' : ' mile') + ', a quick check of the result.') :
            tex(fx(x, 1) + ' \\times ' + r1T(scale) + ' = ' + r1T(roundTo(x * scale, 0))) + ' cm, which is ' + sg(d, 3) + ' km. At this scale a centimeter is ' + sg(scale / 1e5, 2) + ' km, a quick check of the result.',
          meta: { kind: kind, py: us ? x + ' * ' + scale + ' / 63360' : x + ' / (100000 / ' + scale + ')' } });
      }
      const scale = r.pick(us ? [12000, 24000] : [10000, 25000]), a = us ? r.step(0.6, 2.4, 0.05) : r.step(1.5, 6, 0.1), b = us ? r.step(0.5, 1.9, 0.05) : r.step(1.2, 5, 0.1), one = scale / (us ? 12 : 100), A = a * b * one * one / (us ? 43560 : 10000), q = r.pick(['site of a landfill', 'tract leased for a quarry', 'site of a solar farm']), u = us ? 'inches' : 'cm', d = us ? 2 : 1;
      if (A < 20 || A > 900) again();
      return num({ prompt: 'On an invented map at 1:' + r1N(scale) + ' the ' + q + ' is a rectangle, ' + fx(a, d) + ' ' + u + ' by ' + fx(b, d) + ' ' + u + '. What is its area on the ground? ' + (us ? 'An acre is 43,560 square feet. Answer in acres' : 'A hectare is 10,000 m². Answer in hectares') + ', to three significant figures.',
        answer: A, sf: 3, unit: us ? 'acres' : 'ha', hints: ['Turn each side into a length on the ground before you multiply.', 'One ' + (us ? 'inch' : 'centimeter') + ' of this map is ' + r1N(one) + (us ? ' ft' : ' m') + ' of ground.'],
        why: 'The sides are ' + tex(fx(a, d) + ' \\times ' + r1T(one) + ' = ' + r1T(roundTo(a * one, 0))) + (us ? ' ft' : ' m') + ' and ' + tex(fx(b, d) + ' \\times ' + r1T(one) + ' = ' + r1T(roundTo(b * one, 0))) + (us ? ' ft' : ' m') + ', so the area is ' + tex(r1T(roundTo(a * one, 0)) + ' \\times ' + r1T(roundTo(b * one, 0)) + '/' + (us ? '43{,}560' : '10{,}000') + ' = ' + r1Sm(A, 3)) + (us ? ' acres' : ' hectares') + '. The scale counts twice in an area: on a map at half this scale the same rectangle would stand for four times as much land.',
        meta: { kind: kind, py: a + ' * ' + b + ' * (' + scale + (us ? ' / 12) ** 2 / 43560' : ' / 100) ** 2 / 1e4') } });
    }
    if (kind === 'photo scale') {
      const q = r.pick(r1Known), G0 = us ? q[1] : q[2], x = roundTo(G0 * (us ? 12 : 100) / r.step(6000, 32000, 500), us ? 2 : 1), Ns = G0 * (us ? 12 : 100) / x, d = us ? 2 : 1, u = us ? 'inches' : 'cm', gu = us ? 'feet' : 'meters';
      if (x < (us ? 0.9 : 2.2) || x > (us ? 8 : 20)) again();
      if (r.int(0, 1)) return num({ prompt: 'On an aerial photograph of level country, invented for this problem, ' + q[0] + ' measures ' + fx(x, d) + ' ' + u + '. On the ground it is ' + r1N(G0) + ' ' + gu + ' long. ' + (us ? 'A foot is 12 inches. ' : '') + 'The scale of the photograph is 1 to what number? Answer to three significant figures.',
        answer: Ns, sf: 3, unit: '', hints: ['A scale compares two lengths in the same unit.', 'Turn the length on the ground into ' + (us ? 'inches' : 'centimeters') + ', then divide it by the length on the photograph.'],
        why: tex('\\dfrac{' + r1T(G0) + ' \\times ' + (us ? 12 : 100) + '}{' + fx(x, d) + '} = ' + r1Sm(Ns, 3)) + ', so the scale is about 1:' + r1S(Ns, 3) + '. In hilly country the scale changes from place to place, because high ground is closer to the camera.',
        meta: { kind: kind, py: G0 + ' / (' + x + ' / ' + (us ? 12 : 100) + ')' } });
      const y = us ? r.step(0.35, 2.6, 0.05) : r.step(0.9, 6.5, 0.1), Y = G0 * y / x, t = r.pick(['the scar of a landslide', 'a sinkhole pond', 'an old quarry']);
      if (Y < (us ? 250 : 80) || Y > (us ? 3200 : 950) || Math.abs(y / x - 1) < 0.15) again();
      return num({ prompt: 'On an aerial photograph of level country, invented for this problem, ' + q[0] + ' measures ' + fx(x, d) + ' ' + u + '. On the ground it is ' + r1N(G0) + ' ' + gu + ' long. On the same photograph ' + t + ' is ' + fx(y, d) + ' ' + u + ' long. How long is it on the ground? Answer in ' + gu + ', to three significant figures.',
        answer: Y, sf: 3, unit: us ? 'ft' : 'm', hints: ['Both lengths were photographed at one scale, so you can do without the scale itself.', 'The ratio of the two lengths is the same on the ground as on the photograph.'],
        why: tex(r1T(G0) + ' \\times \\dfrac{' + fx(y, d) + '}{' + fx(x, d) + '} = ' + r1Sm(Y, 3)) + ' ' + gu + '. The scale of the photograph is about 1:' + r1S(Ns, 2) + ', but the question does not need it.',
        meta: { kind: kind, py: y + ' * (' + G0 + ' / ' + x + ')' } });
    }
    if (kind === 'thickness') {
      const b = r.pick(r1Beds), scale = r.pick(us ? [12000, 24000] : [10000, 25000]), one = scale / (us ? 12 : 100), x = us ? r.step(0.15, 0.9, 0.05) : r.step(0.4, 2.8, 0.1), dip = r.pick([r.int(27, 39), r.int(51, 64)]), w = x * one, t = w * r1Sin(dip), k = us ? 1 : 0.3048, vals = [t, w * r1Cos(dip), w * r1Tan(dip), w].map(r1Two), u = us ? ' ft' : ' m';
      if (t < b[1] * k || t > b[2] * k || !spread(vals, 0.1)) again();
      const say = function (v) { return 'About ' + r1N(v) + u; };
      return mc(r, { prompt: 'On an invented geologic map at 1:' + r1N(scale) + ' the ground is level where a bed of ' + b[0] + ' crops out as a band ' + (us ? fx(x, 2) + ' inch' : fx(x, 1) + ' cm') + ' wide, measured at a right angle to its strike. The bed dips ' + dip + '°. How thick is the bed?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['First find how wide the band is on the ground.', 'The width on level ground is the long side of a right triangle, and the thickness is the side opposite the dip.'],
        why: 'The band is ' + tex(fx(x, us ? 2 : 1) + ' \\times ' + r1T(one) + ' = ' + r1T(roundTo(w, 0))) + u + ' wide, and ' + tex('t = w\\sin\\delta = ' + r1T(roundTo(w, 0)) + '\\sin ' + dip + '^\\circ = ' + r1T(vals[0])) + u + '. The width itself, ' + r1N(vals[3]) + u + ', would be the thickness only of a vertical bed. The cosine belongs to a bed measured in a vertical hole, and the tangent gives the depth of its base below the line where its top crops out.',
        meta: { kind: kind } });
    }
    if (kind === 'stream gradient') {
      const ci = r.pick([10, 20, 40]), n = r.int(4, 9), rise = ci * n, x = r.step(1.5, 8.5, 0.1), scale = 24000, ft = x * 2000, g = rise / (ft / 5280), hi = ci * r.int(Math.ceil(700 / ci), Math.floor(5200 / ci)), count = r.int(0, 1) === 1;
      const mi = r1K(ft / 5280, 3);
      if (g < 12 || g > 320) again();
      r1Same(fx(rise / mi, 0), fx(g, 0));
      return num({ prompt: 'On an invented topographic map at 1:24,000 the contour interval is ' + ci + ' feet. ' + (count ? 'Between two bridges a creek crosses ' + r1Words[n + 1] + ' contours, the first of them right at the upper bridge and the last right at the lower one.' : 'A creek crosses the ' + r1N(hi) + '-foot contour at one bridge and the ' + r1N(hi - rise) + '-foot contour at another, farther down.') + ' Measured along its bends, the creek between the bridges is ' + fx(x, 1) + ' inches long on the map. What is its gradient? A mile is 5,280 feet. Answer in feet per mile, to the nearest whole number.',
        answer: g, dp: 0, tol: 1, unit: 'ft/mi', hints: [count ? 'How many spaces are there between ' + r1Words[n + 1] + ' contours?' : 'The two contours give the drop.', 'At 1:24,000 one inch is 2,000 feet. Turn the length into miles and divide the drop by it.'],
        why: (count ? r1Up(r1Words[n + 1]) + ' contours have ' + r1Words[n] + ' spaces between them, so the drop is ' + tex(n + ' \\times ' + ci + ' = ' + rise) + ' ft. ' : 'The drop is ' + tex(r1T(hi) + ' - ' + r1T(hi - rise) + ' = ' + rise) + ' ft. ') + 'The length is ' + tex(fx(x, 1) + ' \\times 2{,}000/5{,}280 = ' + sg(mi, 3)) + ' miles, and ' + tex(rise + '/' + sg(mi, 3) + ' = ' + fx(g, 0)) + ' ft per mile. ' + (count ? 'Counting the contours instead of the spaces would give ' + fx(g * (n + 1) / n, 0) + '.' : 'That is ' + fx(100 * rise / ft, 1) + '%.'),
        meta: { kind: kind, py: rise + ' * 63360 / (' + x + ' * 24000)' } });
    }
    // a road drawn on a map against a limit; three of four mistakes: contours counted instead of spaces, an inch taken for 1,000 or for 2,400 feet, the angle in degrees
    const ci = r.pick([10, 20, 40]), n = r.int(3, 8), rise = ci * n, q = r.pick([['A haul road', [8, 10]], ['A logging road', [10, 12]], ['A pipeline access road', [10, 12, 15]], ['A county road', [6, 8]]]), lim = r.pick(q[1]), steep = r.int(0, 1) === 1, x = roundTo(rise / (lim * (steep ? r.step(1.06, 1.5, 0.02) : r.step(0.6, 0.94, 0.02)) / 100) / 2000, 2), run = 2000 * x, p = 100 * rise / run;
    const slips = r.shuffle([[p * (n + 1) / n, 'Counting contours instead of spaces'], [2 * p, 'Taking an inch for 1,000 ft'], [p * 2000 / 2400, 'Taking an inch for 2,400 ft'], [E().deg(Math.atan(p / 100)), 'Reading the slope angle in degrees as a percentage']]).slice(0, 3);
    const vals = [p].concat(slips.map(function (v) { return v[0]; })).map(function (v) { return roundTo(v, 1); }), ok = function (v) { return v <= lim; };
    if (x < 0.2 || x > 3 || ok(vals[0]) === steep || !spread(vals, 0.07) || vals.some(function (v) { return Math.abs(v - lim) < 0.25; }) || vals.every(ok) || !vals.some(ok)) again();
    const say = function (v) { return (ok(v) ? 'It is within the limit, at about ' : 'It is too steep, at about ') + fx(v, 1) + '%'; };
    return mc(r, { prompt: q[0] + ' may be no steeper than ' + lim + '%. On an invented map at 1:24,000 with a contour interval of ' + ci + ' feet, a straight line proposed for it climbs across ' + r1Words[n + 1] + ' contours. From the first of these contours to the last the line is ' + fx(x, 2) + (x < 1 ? ' inch' : ' inches') + ' long. Does the line keep to the limit?',
      right: say(vals[0]), wrong: vals.slice(1).map(say),
      hints: ['How many contour spaces does the line cross, and how many feet of ground is an inch of this map?', 'Percent slope is 100 times the rise divided by the level distance.'],
      why: r1Up(r1Words[n + 1]) + ' contours have ' + r1Words[n] + ' spaces between them, so the rise is ' + tex(n + ' \\times ' + ci + ' = ' + rise) + ' ft. The level distance is ' + tex(fx(x, 2) + ' \\times 24{,}000/12 = ' + r1T(roundTo(run, 0))) + ' ft, and ' + tex('100 \\times ' + rise + '/' + r1T(roundTo(run, 0)) + ' = ' + fx(p, 1)) + '%. ' + slips.map(function (v, k) { return v[1] + ' would give ' + fx(vals[k + 1], 1) + '%.'; }).join(' '),
      meta: { kind: kind } });
  };

  // aquifers: [what they are made of, hydraulic conductivity (ft/day), effective porosity, gradient]
  const r1Aquifers = [
    ['fine sand', [6, 30, 1], [0.28, 0.35, 0.01], [0.003, 0.012, 0.0005]],
    ['coarse sand', [60, 190, 5], [0.25, 0.32, 0.01], [0.0015, 0.007, 0.0005]],
    ['sand and gravel', [220, 700, 10], [0.20, 0.27, 0.01], [0.0008, 0.0035, 0.0001]],
    ['porous sandstone', [2, 15, 0.5], [0.12, 0.20, 0.01], [0.004, 0.02, 0.001]]
  ];
  // what stands on the aquifer, and what lies down the gradient from it
  const r1Leaks = [['A shed for road salt', 'a creek', 'the creek'], ['An unlined pond', 'a spring', 'the spring'], ['A septic field', 'a farm well', 'the well'], ['An old landfill', 'a wetland', 'the wetland']];
  G['R1-10'] = function (r) {
    const kind = r.pick(['flow', 'travel time', 'tracer test', 'fastest water', 'two sands']);
    if (kind === 'fastest water') {
      // [aquifer, hydraulic conductivity (ft/day), gradient, effective porosity]; the winner is never the one with the highest conductivity and the steepest gradient at once
      const win = r.pick(['limestone', 'sand', 'gravel']), silty = ['A silty sand', r.step(1, 5, 0.5), r.step(0.02, 0.04, 0.002), r.step(0.28, 0.36, 0.01)];
      const f = win === 'limestone' ? [['A fractured limestone', r.int(8, 45), r.step(0.004, 0.012, 0.001), r.step(0.01, 0.04, 0.005)], ['A gravel', r.step(300, 800, 20), r.step(0.0006, 0.0016, 0.0002), r.step(0.22, 0.28, 0.01)], silty, ['A coarse sand', r.step(90, 200, 10), r.step(0.004, 0.011, 0.001), r.step(0.27, 0.33, 0.01)]] :
        win === 'sand' ? [['A coarse sand', r.step(90, 200, 10), r.step(0.004, 0.011, 0.001), r.step(0.27, 0.33, 0.01)], ['A gravel', r.step(300, 800, 20), r.step(0.0004, 0.001, 0.0002), r.step(0.22, 0.28, 0.01)], silty, ['A fractured granite', r.step(0.1, 0.6, 0.1), r.step(0.008, 0.018, 0.001), r.step(0.005, 0.015, 0.005)]] :
          [['A gravel', r.step(300, 800, 20), r.step(0.002, 0.006, 0.001), r.step(0.22, 0.28, 0.01)], ['A fractured limestone', r.int(2, 9), r.step(0.004, 0.012, 0.001), r.step(0.01, 0.04, 0.005)], silty, ['A coarse sand', r.step(60, 180, 10), r.step(0.003, 0.008, 0.001), r.step(0.27, 0.33, 0.01)]];
      const flux = f.map(function (x) { return x[1] * x[2]; }), v = f.map(function (x, i) { return flux[i] / x[3]; }), rest = v.slice(1);
      if (v[0] < 1.3 * Math.max.apply(null, rest) || v[0] > 25 || f.some(function (x, i) { return i !== 2 && x[2] > 0.8 * silty[2]; }) || (win === 'limestone' && flux[3] < 1.2 * Math.max(flux[0], flux[1], flux[2]))) again();
      const name = function (x) { return x[0].slice(2); }, say = function (x) { return x[0] + ', with ' + x[1] + ' ft/day, a gradient of ' + fx(x[2], x[2] < 0.002 ? 4 : 3) + ' and an effective porosity of ' + fx(x[3], x[3] < 0.1 ? 3 : 2); };
      return mc(r, { prompt: 'A chemical that moves with the groundwater has leaked at four invented sites. For each, the choices give the aquifer, its hydraulic conductivity, the hydraulic gradient and the effective porosity. At which site does the chemical travel fastest?',
        right: say(f[0]), wrong: [say(f[1]), say(f[2]), say(f[3])],
        hints: ['The conductivity, the gradient and the porosity all count, and one of them works against speed.', 'The speed of the water is ' + tex('v = Ki/n') + '. Work it out for each site.'],
        why: 'In the ' + name(f[0]) + ' ' + tex('v = \\dfrac{' + f[0][1] + ' \\times ' + fx(f[0][2], 3) + '}{' + fx(f[0][3], f[0][3] < 0.1 ? 3 : 2) + '} = ' + sg(v[0], 2)) + ' ft/day, against ' + sg(v[1], 2) + ' in the ' + name(f[1]) + ', ' + sg(v[2], 2) + ' in the ' + name(f[2]) + ' and ' + sg(v[3], 2) + ' in the ' + name(f[3]) + '. ' +
          (win === 'limestone' ? 'The coarse sand passes more water through each square foot, but the few open fractures of the limestone carry theirs faster.' : win === 'sand' ? 'The gravel conducts best but its gradient is weak, the silty sand has a steep gradient but conducts badly, and a low porosity does not help the granite, which lets hardly any water through.' :
            'The low porosity of the limestone and the steep gradient of the silty sand do not make up for how little water these two let through.'),
        meta: { kind: kind } });
    }
    if (kind === 'two sands') {
      const k = r.pick([2, 3, 4, 5]), g = r.pick([0.5, 0.25, 0.4, 0.2, 2, 1.5]), n = r.pick([[0.30, 0.20], [0.35, 0.28], [0.36, 0.24], [0.24, 0.32], [0.21, 0.28], [0.20, 0.30], [0.25, 0.20]]), p = n[0] / n[1], f = k * g, s = f * p, vals = [[f, s], [f, f], [f, f / p], [s, f]];
      if ([f, s, f / p].some(function (x) { return Math.abs(x - 1) < 0.04; }) || !spread([f, s, f / p], 0.1) || f > 9) again();
      const t = function (x) { return String(roundTo(x, 2)); }, say = function (x) { return t(x[0]) + ' times the flow and ' + t(x[1]) + ' times the speed'; }, word = function (x) { return x === 0.5 ? 'half the' : x === 0.25 ? 'a quarter of the' : x === 2 ? 'twice the' : t(x) + ' times the'; };
      return mc(r, { prompt: 'Two invented aquifers are compared. The second has ' + word(k) + ' hydraulic conductivity of the first and ' + word(g) + ' gradient. The effective porosity is ' + fx(n[0], 2) + ' in the first and ' + fx(n[1], 2) + ' in the second. Compared with the first, how much water flows through each square foot of the second, and how fast does the water itself move there?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['The flow through a square foot is ' + tex('Ki') + ', and the porosity does not enter it.', 'The speed of the water is that flow divided by the effective porosity.'],
        why: 'The flow goes as ' + tex('Ki') + ': ' + tex(k + ' \\times ' + t(g) + ' = ' + t(f)) + '. The speed is ' + tex('Ki/n') + ': ' + tex(t(f) + ' \\times \\dfrac{' + fx(n[0], 2) + '}{' + fx(n[1], 2) + '} = ' + t(s)) + '. ' + (p > 1 ? 'Less open space means faster water for the same flow.' : 'More open space means slower water for the same flow.') + ' Taking the porosities the wrong way round would give ' + t(f / p) + '.',
        meta: { kind: kind } });
    }
    const a = r.pick(r1Aquifers), K = r.step.apply(null, a[1]), n = r.step.apply(null, a[2]), i0 = r.step.apply(null, a[3]);
    if (kind === 'tracer test') {
      const x = r.step(30, 160, 5), dh = roundTo(i0 * x, 2), days = Math.round(x * n / (K * dh / x)), v = x / days, i = dh / x, k = v * n / i;
      if (dh < 0.15 || days < 4 || days > 120) again();
      r1Same(r1S(r1K(v, 4) * n / r1K(i, 4), 3), r1S(k, 3));
      return num({ prompt: 'In a test of an invented aquifer of ' + a[0] + ', a harmless salt that moves with the water is put into one well. It reaches its peak ' + days + ' days later in a second well, ' + x + ' ft straight down the gradient. The head in the second well is ' + fx(dh, 2) + ' ft lower than in the first, and the effective porosity is ' + fx(n, 2) + '. What is the hydraulic conductivity? Answer in ft/day, to three significant figures.',
        answer: k, sf: 3, unit: 'ft/day', hints: ['The distance and the time give the speed of the water. The heads give the gradient.', 'Solve ' + tex('v = Ki/n') + ' for ' + tex('K') + '.'],
        why: 'The water moves at ' + tex(x + '/' + days + ' = ' + r1G(v, 4)) + ' ft/day under a gradient of ' + tex(fx(dh, 2) + '/' + x + ' = ' + r1G(i, 4)) + ', so ' + tex('K = \\dfrac{vn}{i} = \\dfrac{' + r1G(v, 4) + ' \\times ' + fx(n, 2) + '}{' + r1G(i, 4) + '} = ' + r1Sm(k, 3)) + ' ft/day. Leaving out the porosity would give ' + r1S(k / n, 3) + ' ft/day.',
        meta: { kind: kind, py: 'earth.solve(lambda K: earth.seepage_velocity(K, ' + dh + ' / ' + x + ', ' + n + ') * ' + days + ' - ' + x + ', 1e-3, 1e5)' } });
    }
    const L = r.step(150, 1400, 50), dh = roundTo(i0 * L, 1), i = dh / L, h1 = roundTo(r.step(380, 1450, 0.1), 1), h2 = roundTo(h1 - dh, 1);
    if (dh < 0.6) again();
    if (kind === 'flow') {
      const cms = r.int(0, 1) === 1, kc = r1Two(K / 2835), Ku = cms ? kc * 2835 : K, b = r.step(12, 70, 1), W = r.step(300, 2400, 50), gpm = Ku * i * b * W * 7.48 / 1440, q = r1K(r1K(Ku, 4) * r1K(i, 4) * b * W, 4);
      if (gpm < 1 || gpm > 900) again();
      r1Same(r1S(q * 7.48 / 1440, 3), r1S(gpm, 3));
      return num({ prompt: 'An invented confined aquifer of ' + a[0] + ' is ' + b + ' ft thick and has a hydraulic conductivity of ' + (cms ? String(kc) + ' cm/s, where 1 cm/s is 2,835 ft/day' : K + ' ft/day') + '. Two wells in line with the flow, ' + r1N(L) + ' ft apart, have heads of ' + r1N(h1, 1) + ' ft and ' + r1N(h2, 1) + ' ft. How much water passes under a road ' + r1N(W) + ' ft long that runs at a right angle to the flow? One cubic foot is 7.48 gallons, and a day has 1,440 minutes. Answer in gallons per minute, to three significant figures.',
        answer: gpm, sf: 3, unit: 'gal/min', hints: ["Darcy's law is " + tex('Q = KiA') + '. What is the area that the water passes through?', (cms ? 'Change the conductivity to feet per day first. ' : '') + 'The law gives cubic feet per day. Multiply by the gallons in a cubic foot and divide by the minutes in a day.'],
        why: (cms ? tex('K = ' + String(kc) + ' \\times 2{,}835 = ' + r1G(Ku, 4)) + ' ft/day. ' : '') + 'The gradient is ' + tex((r1T(h1, 1)) + ' - ' + r1T(h2, 1) + ' = ' + fx(dh, 1)) + ' ft in ' + r1N(L) + ' ft, or ' + r1G(i, 4) + '. ' + tex('Q = ' + r1G(Ku, 4) + ' \\times ' + r1G(i, 4) + ' \\times ' + b + ' \\times ' + r1T(W) + ' = ' + r1Sm(q, 4)) + ' ft³/day, and ' + tex(r1Sm(q, 4) + ' \\times 7.48/1{,}440 = ' + r1Sm(gpm, 3)) + ' gallons per minute. No porosity is given, because the flow does not depend on it.',
        meta: { kind: kind, py: 'earth.darcy(' + (cms ? kc + ' * 2835' : K) + ', (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + b + ' * ' + W + ') * 7.48 / 1440' } });
    }
    const w = r.pick(r1Leaks), x = r.step(200, 2400, 50), v = K * i / n, t = x / v / 365;
    const v4 = r1K(K * r1K(i, 4) / n, 4), trip = r1K(x / v4, 4);
    if (t < 0.5 || t > 60) again();
    r1Same(sg(trip / 365, 3), sg(t, 3));
    return num({ prompt: w[0] + ' in an invented county stands on ' + a[0] + ', ' + r1N(x) + ' ft up the gradient from ' + w[1] + '. The aquifer has a hydraulic conductivity of ' + K + ' ft/day and an effective porosity of ' + fx(n, 2) + '. In two wells ' + r1N(L) + ' ft apart along the flow the heads differ by ' + fx(dh, 1) + ' ft. How long will salt or anything else that moves with the water take to reach ' + w[2] + '? Take a year as 365 days. Answer in years, to three significant figures.',
      answer: t, sf: 3, unit: 'years', hints: ['The distance between the wells gives the gradient. It is not the distance that the water has to go.', 'The water moves at ' + tex('v = Ki/n') + '.'],
      why: tex('i = ' + fx(dh, 1) + '/' + r1T(L) + ' = ' + r1G(i, 4)) + ' and ' + tex('v = \\dfrac{' + K + ' \\times ' + r1G(i, 4) + '}{' + fx(n, 2) + '} = ' + r1G(v4, 4)) + ' ft/day, so the trip takes ' + tex(r1T(x) + '/' + r1G(v4, 4) + ' = ' + r1G(trip, 4)) + ' days, or ' + sg(t, 3) + ' years. Without the porosity the answer would be ' + sg(t / n, 3) + ' years, far too late a warning.',
      meta: { kind: kind, py: x + ' / earth.seepage_velocity(' + K + ', ' + dh + ' / ' + L + ', ' + n + ') / 365' } });
  };

  // level ground: [upper soil, its unit weight above and below the water table, lower soil, its unit weight], in pounds per cubic foot
  const r1Ground = [
    ['sand', [104, 116, 1], [120, 129, 1], 'soft clay', [98, 110, 1]],
    ['silty sand', [108, 118, 1], [122, 130, 1], 'stiff clay', [118, 127, 1]],
    ['gravel', [116, 125, 1], [131, 139, 1], 'lake clay', [102, 114, 1]]
  ];
  const r1Pcf = ' pounds per cubic foot', r1Psf = ' pounds per square foot';
  G['R1-11'] = function (r) {
    const kind = r.pick(['effective stress', 'lower water table', 'block on a bed', 'steepest slope', 'after the rain']), ten = function (x) { return 10 * roundTo(x / 10, 0); };
    if (kind === 'effective stress') {
      const s = r.pick(r1Ground), gm = r.step.apply(null, s[1]), gs = r.step.apply(null, s[2]), gc = r.step.apply(null, s[4]), zw = r.int(4, 16), d1 = zw + r.int(5, 20), z = d1 + r.int(4, 24), tot = gm * zw + gs * (d1 - zw) + gc * (z - d1), u = 62.4 * (z - zw), eff = tot - u;
      if (gs - gm < 8) again();
      return num({ prompt: 'Under an invented level site ' + d1 + ' ft of ' + s[0] + ' covers ' + s[3] + ', and the water table is ' + zw + ' ft down. The ' + s[0] + ' weighs ' + gm + r1Pcf + ' above the water table and ' + gs + ' below it. The ' + s[3] + ' weighs ' + gc + r1Pcf + ', and water 62.4. What is the vertical effective stress ' + z + ' ft below the ground? Answer to the nearest 10' + r1Psf + '.',
        answer: eff, near: 10, unit: 'lb/ft²', hints: ['Add up the weight of the layers for the total stress. The pore pressure depends only on the depth below the water table.', 'Effective stress is total stress minus pore pressure.'],
        why: tex('\\sigma = ' + gm + ' \\times ' + zw + ' + ' + gs + ' \\times ' + (d1 - zw) + ' + ' + gc + ' \\times ' + (z - d1) + ' = ' + r1T(tot)) + ' and ' + tex('u = 62.4 \\times ' + (z - zw) + ' = ' + r1T(u, 1)) + ', so ' + tex("\\sigma' = " + r1T(tot) + ' - ' + r1T(u, 1) + ' = ' + r1T(ten(eff))) + r1Psf + '. Without the water pressure the answer would be ' + r1N(ten(tot)) + ', which is the load on the grains only where there is no water.',
        meta: { kind: kind, py: gm + ' * ' + zw + ' + (' + gs + ' - 62.4) * (' + d1 + ' - ' + zw + ') + (' + gc + ' - 62.4) * (' + z + ' - ' + d1 + ')' } });
    }
    if (kind === 'lower water table') {
      const s = r.pick(r1Ground), gm = r.step.apply(null, s[1]), gs = r.step.apply(null, s[2]), z1 = r.int(3, 12), z2 = z1 + r.int(6, 26), d1 = z2 + r.int(3, 15), z = d1 + r.int(4, 15), per = 62.4 - (gs - gm), d = per * (z2 - z1), w = r.pick([['Wells around a building pit will lower', 'Shallow foundations nearby can settle for this reason, although nobody has added a load to them.'], ['Pumping for irrigation has lowered', 'This is how pumping can make land sink although nothing is built on it.'], ['Pumping to keep a quarry nearby dry has lowered', 'The soil is pressed together more tightly, so it grows stronger and also settles a little.']]);
      if (gs - gm < 8) again();
      return num({ prompt: 'Under an invented plain ' + d1 + ' ft of ' + s[0] + ' covers ' + s[3] + '. ' + w[0] + ' the water table in the ' + s[0] + ' from ' + z1 + ' ft to ' + z2 + ' ft below the ground. The ' + s[0] + ' weighs ' + gs + r1Pcf + ' below the water table and ' + gm + ' above it, and water weighs 62.4. When the pore pressures have adjusted, how much higher is the vertical effective stress in the ' + s[3] + ', ' + z + ' ft down? Answer to the nearest 10' + r1Psf + '.',
        answer: d, near: 10, unit: 'lb/ft²', hints: ['Two things change at that depth: the pore pressure, and the weight of the ' + s[0] + ' that has drained.', 'For each foot that the water table falls, the pore pressure falls by 62.4 and the total stress by the difference between the two unit weights.'],
        why: 'The water table falls by ' + tex(z2 + ' - ' + z1 + ' = ' + (z2 - z1)) + ' ft. The pore pressure falls by ' + tex('62.4 \\times ' + (z2 - z1) + ' = ' + r1T(62.4 * (z2 - z1), 1)) + ' and the total stress by ' + tex('(' + gs + ' - ' + gm + ') \\times ' + (z2 - z1) + ' = ' + r1T((gs - gm) * (z2 - z1))) + ', so the effective stress rises by ' + tex(r1T(62.4 * (z2 - z1), 1) + ' - ' + r1T((gs - gm) * (z2 - z1)) + ' = ' + r1T(ten(d))) + r1Psf + '. ' + w[1],
        meta: { kind: kind, py: '(' + gm + ' * ' + z2 + ' + (' + gs + ' - 62.4) * (' + z + ' - ' + z2 + ')) - (' + gm + ' * ' + z1 + ' + (' + gs + ' - 62.4) * (' + z + ' - ' + z1 + '))' } });
    }
    if (kind === 'block on a bed') {
      const b = r.int(17, 38), phi = r.int(16, 32), c = r.step(4, 28, 1), A = r.step(40, 320, 10), W = 100 * Math.round(A * r.step(2.5, 9, 0.5) * 26 / 100), wet = r.int(0, 1) === 1, u = wet ? r.step(4, 24, 1) : 0, N0 = W * r1Cos(b), N1 = N0 - u * A, drive = W * r1Sin(b), hold = c * A + N1 * r1Tan(phi), F = hold / drive, rock = r.pick(['sandstone', 'limestone', 'granite']), seam = r.pick(rock === 'granite' ? ['a joint coated with clay', 'a weathered joint'] : ['a thin seam of clay', 'a bed of soft shale']);
      if (F < 0.88 || F > 2.3 || u * A > 0.4 * N0 || Math.abs(F - 1) < 0.02) again();
      r1Same(fx(roundTo(hold, 0) / roundTo(drive, 0), 2), fx(F, 2));
      const bare = (c * A + N0 * r1Tan(phi)) / drive;
      return num({ prompt: 'Above an invented road cut a block of ' + rock + ' that weighs ' + r1N(W) + ' kN rests on ' + seam + ' that dips ' + b + '° toward the road. The surface under the block measures ' + A + ' m². On it the cohesion is ' + c + ' kPa and the friction angle ' + phi + '°. ' + (wet ? 'After rain, water under the block pushes up on it with ' + u + ' kPa over the whole surface.' : 'The surface is dry.') + ' One kilopascal is 1 kN/m². What is the factor of safety against sliding? Answer to two decimal places.',
        answer: F, dp: 2, tol: 0.01, unit: '', hints: ['Split the weight into a part along the surface, which drives the block, and a part that presses on the surface.' + (wet ? ' The water takes away from the second part.' : ''), 'The resistance is ' + (wet ? tex('cA + (W\\cos\\beta - uA)\\tan\\varphi') : tex('cA + W\\cos\\beta\\tan\\varphi')) + '. Divide it by ' + tex('W\\sin\\beta') + '.'],
        why: 'The driving force is ' + tex(r1T(W) + '\\sin ' + b + '^\\circ = ' + r1T(drive)) + ' kN. The resistance is ' + tex(c + ' \\times ' + A + ' + ' + (wet ? '(' + r1T(W) + '\\cos ' + b + '^\\circ - ' + u + ' \\times ' + A + ')' : r1T(W) + '\\cos ' + b + '^\\circ') + '\\tan ' + phi + '^\\circ = ' + r1T(hold)) + ' kN, so ' + tex('F = ' + r1T(hold) + '/' + r1T(drive) + ' = ' + fx(F, 2)) + '. ' +
          (F < 1 ? (wet && bare > 1.02 ? 'The block slides. Dry, it would have ' + fx(bare, 2) + ' and stay where it is.' : 'Below 1 the block cannot stay where it is.') : wet ? 'Dry, the same block would have ' + fx(bare, 2) + '.' : F < 1.3 ? 'It holds, but water under the block could use up so small a margin.' : 'Water under the block would lower this figure, so it is good for dry weather only.'),
        meta: { kind: kind, py: '(' + c + ' * ' + A + ' + (' + W + ' * math.cos(math.radians(' + b + ')) - ' + u + ' * ' + A + ') * math.tan(math.radians(' + phi + '))) / (' + W + ' * math.sin(math.radians(' + b + ')))' } });
    }
    if (kind === 'steepest slope') {
      const phi = r.int(30, 40), F = r.pick([1.2, 1.25, 1.3, 1.4, 1.5]), seep = r.int(0, 1) === 1, gs = r.step(19, 21.5, 0.1), k = seep ? (gs - 9.81) / gs : 1, tb1 = k * r1Tan(phi) / F, b = E().deg(Math.atan(tb1)), other = E().deg(Math.atan((seep ? 1 : 0.5) * r1Tan(phi) / F)), what = r.pick(['The side of a sand pit', 'The face of an embankment of clean sand', 'A cut through old dune sand']);
      if (fx(E().deg(Math.atan(roundTo(tb1, 4))), 1) !== fx(b, 1)) again();
      return num({ prompt: what + ' in an invented district will be long and even, and it needs a factor of safety of at least ' + fx(F, 2) + '. The sand has no cohesion and a friction angle of ' + phi + '°. ' + (seep ? 'In the wet season groundwater fills it up to the surface and seeps parallel to the slope. Full of water the sand weighs ' + fx(gs, 1) + ' kN/m³, and water weighs 9.81 kN/m³.' : 'It stays dry.') + ' What is the steepest angle at which it may stand? Answer in degrees, to one decimal place.',
        answer: b, dp: 1, tol: 0.1, unit: '°', hints: ['For a long slope without cohesion the depth of the slide does not matter.', seep ? 'With water seeping at the surface, ' + tex("F = \\dfrac{\\gamma_{sat} - \\gamma_w}{\\gamma_{sat}} \\times \\dfrac{\\tan\\varphi}{\\tan\\beta}") + '. Solve for ' + tex('\\beta') + '.' : 'For dry sand ' + tex('F = \\dfrac{\\tan\\varphi}{\\tan\\beta}') + '. Solve for ' + tex('\\beta') + '.'],
        why: tex('\\tan\\beta = ' + (seep ? '\\dfrac{' + fx(gs, 1) + ' - 9.81}{' + fx(gs, 1) + '} \\times ' : '') + '\\dfrac{\\tan ' + phi + '^\\circ}{' + fx(F, 2) + '} = ' + fx(tb1, 4)) + ', so ' + tex('\\beta = ' + fx(b, 1) + '^\\circ') + '. ' + (seep ? 'If the sand were sure to stay dry, ' + fx(other, 1) + '° would do. Water takes about half of the strength.' : 'If water could fill the sand and seep out along the slope, only about ' + fx(other, 0) + '° would be safe.'),
        meta: { kind: kind, py: 'earth.solve(lambda b: earth.infinite_slope(0, ' + phi + ', ' + (seep ? gs : 17) + ', 3, b, ' + (seep ? 1 : 0) + ') - ' + F + ', 1, 60)' } });
    }
    const phi = r.int(30, 38), b = r.int(12, 27), gd = r.step(15.6, 17.4, 0.1), gs = roundTo(gd + r.step(2.8, 4.2, 0.1), 1), dry = roundTo(r1Tan(phi) / r1Tan(b), 2), wet = dry * (gs - 9.81) / gs, vals = [wet, dry, dry * gd / gs, dry * gs / gd].map(function (x) { return roundTo(x, 2); });
    if (dry < 1.25 || Math.abs(wet - 1) < 0.04 || Math.abs(vals[2] - 1) < 0.04 || !spread(vals, 0.08)) again();
    // under still water the slope keeps its factor of safety: the water lightens the driving stress as much as the strength
    const lake = r.int(0, 2) === 0, best = lake ? 1 : 0, say = function (x) { return (x === vals[1] ? 'It stays at ' + fx(x, 2) : (x < vals[1] ? 'It falls to about ' : 'It rises to about ') + fx(x, 2)) + (x < 1 ? ', and the slope slides' : ', and the slope holds'); };
    return mc(r, { prompt: 'A long, even slope of clean sand ' + (lake ? 'on the side of an invented valley' : 'in an invented valley') + ' stands at ' + b + '°. The sand has no cohesion and a friction angle of ' + phi + '°. It weighs ' + fx(gd, 1) + ' kN/m³ dry and ' + fx(gs, 1) + ' kN/m³ full of water, and water weighs 9.81 kN/m³. Dry, the slope has a factor of safety of ' + fx(dry, 2) + '. ' +
        (lake ? 'A new reservoir slowly covers the whole slope and stands still, so that no water flows through the sand.' : 'In a wet winter groundwater fills the sand to the surface and seeps parallel to the slope.') + ' What becomes of the factor of safety?',
      right: say(vals[best]), wrong: vals.filter(function (_, k) { return k !== best; }).map(say),
      hints: lake ? ['Still water holds up part of the weight of every grain. Does that change what drives the slide, what resists it, or both?', 'Under still water the buoyant unit weight belongs in the driving stress as well as in the strength.'] :
        ['The whole weight of the wet sand drives the slide. Does the whole of it press the grains together?', 'The water carries 9.81 kN/m³ of the weight, so the strength goes with the buoyant unit weight and the driving stress with the saturated one.'],
      why: lake ? tex('F = \\dfrac{(' + fx(gs, 1) + ' - 9.81)\\tan ' + phi + '^\\circ}{(' + fx(gs, 1) + ' - 9.81)\\tan ' + b + '^\\circ} = ' + fx(dry, 2)) + '. Still water lightens what drives the slide and what resists it by the same share, so the slope is as safe as when it was dry. If the reservoir were drained quickly, water left in the sand would seep down the slope and the factor would fall to about ' + fx(wet, 2) + '.' :
        tex('F = ' + fx(dry, 2) + ' \\times \\dfrac{' + fx(gs, 1) + ' - 9.81}{' + fx(gs, 1) + '} = ' + fx(wet, 2)) + '. If water only made the sand heavier, it would add to the strength as much as to the load and ' + fx(dry, 2) + ' would stay. Its pressure is what counts: it carries part of the weight that held the grains together.',
      meta: { kind: kind } });
  };
