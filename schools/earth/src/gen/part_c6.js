  // ---------------------------------------------------------------------------------------------------------------------
  // C6, maps and field methods: distances and slopes from a map, dips in a wall and compass bearings, the thickness of beds
  // ---------------------------------------------------------------------------------------------------------------------
  const c6N = function (x) { return x.toLocaleString('en-US'); };                              // 24,000 in text
  const c6M = function (x) { return c6N(x).replace(/,/g, '{,}'); };                            // 24{,}000 inside math
  const c6Az = function (a) { return ('00' + ((Math.round(a) % 360 + 360) % 360)).slice(-3); };  // a direction in three digits: 007, 214
  const c6Az1 = function (a) { return ('00' + a.toFixed(1)).slice(-5); };                      // the same with a decimal: 007.5
  const c6Toward = function (a) { return ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'][Math.round(((a % 360 + 360) % 360) / 22.5) % 16]; };
  const c6Tan = function (a) { return Math.tan(E().rad(a)); }, c6Sin = function (a) { return Math.sin(E().rad(a)); };
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const c6Chain = function (shown, exact) { if (shown !== exact) again(); };
  const c6Atan = function (x) { return fx(E().deg(Math.atan(roundTo(x, 4))), 1); };               // the angle that belongs to a printed tangent
  const c6Edge = function (x) { return Math.abs(x - Math.floor(x) - 0.5) < 0.15; };             // so near a half that rounding along the way could tip it
  // routes that may not be steep: [what, the limits in percent, the climb in meters, map scales, true for a way down]
  const c6Routes = [['A narrow-gauge railroad', [2, 2.5, 3, 3.5], [60, 160, 20], [25000, 50000]], ['A path for wheelchairs', [4, 4.5, 5], [20, 60, 10], [10000, 24000]],
    ['A farm road', [8, 9, 10, 12], [60, 180, 20], [10000, 24000, 25000]], ['A ski run for beginners', [12, 14, 15, 18], [80, 220, 20], [10000, 24000], true]];
  // profiles: the horizontal scale and the meters that 1 cm of the vertical axis can stand for
  const c6Profiles = [[24000, [120, 60, 48, 30]], [25000, [125, 100, 50, 25]], [50000, [250, 200, 125, 50]], [100000, [500, 400, 250, 200, 100]]];

  G['C6-02'] = function (r) {
    const kind = r.pick(['slope between contours', 'shortest line', 'true slope', 'legs of a trail', 'steepest']);
    const ground = function (cm, scale) { return cm * scale / 100; };                          // meters on the ground
    const way = function (cm, scale) { return tex(fx(cm, 1) + ' \\times ' + c6M(scale) + ' = ' + c6M(Math.round(cm * scale))) + ' cm, or ' + c6N(roundTo(ground(cm, scale), 1)) + ' m'; };
    if (kind === 'slope between contours') {
      const scene = r.int(0, 2), rise = 20 * [r.int(1, 6), r.int(2, 8), r.int(4, 14)][scene], low = 20 * r.int(12, 80), scale = r.pick([[24000, 25000, 50000], [24000, 25000], [10000, 24000, 25000]][scene]);
      const goal = [r.step(5, 55, 0.5) / 1000, r.step(0.03, 0.13, 0.002), c6Tan(r.int(9, 36))][scene], cm = roundTo(rise / goal / scale * 100, 1), d = ground(cm, scale), q = rise / d;
      if (cm < 0.8 || cm > 18) again();
      const v = [1000 * q, 100 * q, E().deg(Math.atan(q))][scene], up = c6N(low + rise), dn = c6N(low), diff = tex(c6M(low + rise) + ' - ' + c6M(low) + ' = ' + rise) + ' m';
      return num({ prompt: ['On an invented map at 1:' + c6N(scale) + ' a creek crosses the ' + up + ' m contour and, farther down, the ' + dn + ' m contour. The edge of a sheet of paper, turned along every bend, shows ' + fx(cm, 1) + ' cm of creek between the two. What is the gradient of the creek? Answer in meters per kilometer, to one decimal place.',
        'On an invented map at 1:' + c6N(scale) + ' a straight road climbs from the ' + dn + ' m contour to the ' + up + ' m contour. The two crossings are ' + fx(cm, 1) + ' cm apart. What is the slope of the road? Answer in percent, to one decimal place.',
        'On the side of an invented hill the ' + dn + ' m and ' + up + ' m contours lie ' + fx(cm, 1) + ' cm apart, measured straight down the slope on a map at 1:' + c6N(scale) + '. What is the slope angle of the hillside? Answer in degrees, to one decimal place.'][scene],
        answer: v, dp: 1, unit: ['m/km', '%', '°'][scene], hints: ['Turn the centimeters of map into meters of ground first, and take the change in elevation from the contours.', ['The gradient is the drop in meters divided by the length in kilometers.', 'The percent slope is ' + tex('100 \\times \\text{rise}/\\text{run}') + '.', 'The slope angle is ' + tex('\\arctan(\\text{rise}/\\text{run})') + '.'][scene]],
        why: 'On the ground the distance is ' + way(cm, scale) + ', and the change in elevation is ' + diff + '. ' + [tex('\\dfrac{' + rise + '\\ \\text{m}}{' + sg(d / 1000, 4) + '\\ \\text{km}} = ' + fx(v, 1)) + ' m/km. ' + (v > 12 ? 'That is a lively hill stream: big rivers near the sea fall less than 1 m/km.' : 'That is gentle for hill country, but big rivers near the sea fall less than 1 m/km.'),
          tex('100 \\times ' + rise + '/' + c6M(roundTo(d, 1)) + ' = ' + fx(v, 1)) + '%. As an angle that is only ' + fx(E().deg(Math.atan(q)), 1) + '°, since percent and degrees are different scales.',
          tex('\\arctan(' + rise + '/' + c6M(roundTo(d, 1)) + ') = ' + fx(v, 1)) + '°. The same slope is ' + fx(100 * q, 0) + ' percent.'][scene],
        meta: { kind: kind, py: ['(' + rise + ' / 1000) / (' + cm + ' * ' + scale + ' / 1e5) * 1000', '100 * ' + rise + ' / (' + cm + ' * ' + scale + ' / 100)', '90 - math.degrees(math.atan2(' + cm + ' * ' + scale + ' / 100, ' + rise + '))'][scene] } });
    }
    if (kind === 'shortest line') {
      const q = r.pick(c6Routes), p = r.pick(q[1]), rise = r.step.apply(null, q[2]), scale = r.pick(q[3]), low = 20 * r.int(6, 60), d = 100 * rise / p, cm = 100 * d / scale, down = q[4] === true;
      if (cm < 2 || cm > 45) again();
      return num({ prompt: q[0] + ' may ' + (down ? 'drop' : 'climb') + ' no more than ' + p + ' percent. It has to ' + (down ? 'fall' : 'rise') + ' from the ' + c6N(down ? low + rise : low) + ' m contour to the ' + c6N(down ? low : low + rise) + ' m contour of an invented map at 1:' + c6N(scale) + '. What is the shortest that its line on the map can be? Answer in centimeters, to one decimal place.',
        answer: cm, dp: 1, unit: 'cm', hints: ['How many meters of level distance does the ' + (down ? 'drop' : 'climb') + ' need at that slope?', 'Percent slope is ' + tex('100 \\times \\text{rise}/\\text{run}') + '. Solve it for the run, then divide by the scale denominator.'],
        why: 'The ' + (down ? 'drop' : 'climb') + ' is ' + rise + ' m, so the run is at least ' + tex(rise + '/' + sg(p / 100, 2) + ' = ' + c6M(Math.round(d))) + ' m. One centimeter of this map is ' + scale / 100 + ' m of ground, so the line takes ' + tex(c6M(Math.round(d)) + '/' + scale / 100 + ' = ' + fx(cm, 1)) + ' cm. Where the two contours lie closer together than that, the line has to wind across the slope.',
        meta: { kind: kind, py: rise + ' / (' + p + ' / 100) / (' + scale + ' / 100)' } });
    }
    if (kind === 'true slope') {
      const q = r.pick(c6Profiles), H = q[0], V = r.pick(q[1]), ve = H / (100 * V), a = r.int(15, 62), t = E().deg(Math.atan(c6Tan(a) / ve)), s = r.pick([['valley', 'one wall of the valley'], ['ridge', 'the steeper side of the ridge'], ['volcano', 'one flank of the volcano'], ['sea bluff', 'the face of the bluff']]);
      if (t < 2.5 || t > (s[0] === 'sea bluff' ? 60 : 33)) again();
      c6Chain(c6Atan(c6Tan(a) / ve), fx(t, 1));
      return num({ prompt: 'A profile across an invented ' + s[0] + ' has a horizontal scale of 1:' + c6N(H) + '. On its vertical axis 1 cm stands for ' + V + ' m. In the drawing ' + s[1] + ' slopes at ' + a + '°. How steep is it on the ground? Answer in degrees, to one decimal place.',
        answer: t, dp: 1, unit: '°', hints: ['How much is the vertical axis stretched? Write it as a scale too: how many centimeters of height does 1 cm stand for?', 'Exaggeration multiplies rise over run. Divide the tangent of the drawn angle by it, then take the arctangent.'],
        why: 'On the vertical axis 1 cm stands for ' + c6N(100 * V) + ' cm, so the vertical exaggeration is ' + tex(c6M(H) + '/' + c6M(100 * V) + ' = ' + ve) + '. Then ' + tex('\\tan\\theta = \\tan ' + a + '^\\circ/' + ve + ' = ' + fx(c6Tan(a) / ve, 4)) + ' and ' + tex('\\theta = ' + fx(t, 1) + '^\\circ') + '. Dividing the angle itself by ' + ve + ' would give ' + fx(a / ve, 1) + '°' + (t - a / ve < 0.4 ? ', which comes close only because the drawn slope is gentle.' : ', which is too little.'),
        meta: { kind: kind, py: 'math.degrees(math.atan(math.tan(math.radians(' + a + ')) * ' + V + ' * 100 / ' + H + '))' } });
    }
    if (kind === 'legs of a trail') {
      const scale = r.pick([10000, 24000, 25000, 50000]), goal = r.shuffle([r.int(32, 62), r.int(74, 118), r.int(138, 232)]);      // three legs, clearly different in steepness
      let cm, rise, d, g, ok = false;
      for (let k = 0; k < 60 && !ok; k++) {
        cm = goal.map(function () { return scale === 10000 ? r.step(3.5, 9.5, 0.1) : r.step(1.4, 6.8, 0.1); });
        d = cm.map(function (x) { return Math.round(ground(x, scale)); });
        rise = d.map(function (x, i) { return 10 * Math.max(2, Math.round(x * goal[i] / 1e4)); });
        g = d.map(function (x, i) { return 1000 * rise[i] / x; });
        ok = !g.some(c6Edge) && spread(rise, 0.1) && spread(g, 0.12) && spread(cm, 0.08);
      }
      if (!ok) again();
      const top = rise.indexOf(Math.max.apply(null, rise)), steep = g.indexOf(Math.max.apply(null, g));
      return tb({ prompt: 'A trail on an invented map at 1:' + c6N(scale) + ' has three straight legs, and all of them climb. For each leg fill in the ground distance in meters and the gradient in meters per kilometer, all to the nearest whole number.',
        header: ['Leg', 'On the map (cm)', 'Climb (m)', 'Ground distance (m)', 'Gradient (m/km)'],
        rows: [0, 1, 2].map(function (i) { return [String(i + 1), fx(cm[i], 1), String(rise[i]), { v: d[i], dp: 0, tol: 0.5 }, { v: g[i], dp: 0, tol: 0.5 }]; }),
        hints: ['One centimeter of this map stands for ' + scale / 100 + ' m of ground.', 'The gradient is the climb in meters divided by the ground distance in kilometers.'],
        why: 'One centimeter is ' + scale / 100 + ' m of ground, so the legs are ' + d.map(function (x) { return c6N(x); }).join(' m, ').replace(/, ([^m]*)$/, ' and $1') + ' m long. Their gradients are ' + g.map(function (x, i) { return tex(rise[i] + '/' + fx(d[i] / 1000, 3) + ' = ' + fx(x, 0)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m/km. ' +
          (top === steep ? 'The leg that climbs most is also the steepest here, but only the distance could show that.' : 'The leg that climbs most, ' + rise[top] + ' m, is not the steepest, because it is also longer.'),
        meta: { kind: kind, py: '[' + cm.map(function (x, i) { return x + ' * ' + scale + ' / 100, ' + rise[i] + ' / (' + x + ' * ' + scale + ' / 1e5)'; }).join(', ') + ']' } });
    }
    // the steepest comes first; the others climb most, look shortest on the map, and share the scale of the first
    const big = r.pick([24000, 25000]), P = [[r.step(2.2, 3.4, 0.1), big, 10 * r.int(9, 14)], [r.step(2.6, 4.2, 0.1), 100000, 10 * r.int(20, 32)], [r.step(1, 1.8, 0.1), r.pick([50000, 62500]), 10 * r.int(6, 12)], [r.step(3.6, 5.4, 0.1), big, 10 * r.int(8, 15)]];
    const m = P.map(function (p) { return 100 * p[2] / ground(p[0], p[1]); }), say = function (p) { return 'It climbs ' + p[2] + ' m along ' + fx(p[0], 1) + ' cm of a map at 1:' + c6N(p[1]); };
    if (m[1] > 0.82 * m[0] || m[2] > 0.82 * m[0] || m[3] > 0.82 * m[0] || m[0] > 24) again();
    return mc(r, { prompt: 'Four straight ' + r.pick(['trails', 'farm tracks', 'power lines']) + ' were measured on four invented maps, not all of them at the same scale. Which one is the steepest?',
      right: say(P[0]), wrong: [say(P[1]), say(P[2]), say(P[3])],
      hints: ['A centimeter does not stand for the same distance on every map.', 'Turn each length into meters of ground, then divide the climb by it.'],
      why: 'The one that climbs ' + P[0][2] + ' m along ' + fx(P[0][0], 1) + ' cm covers ' + c6N(Math.round(ground(P[0][0], P[0][1]))) + ' m of ground: ' + tex('100 \\times ' + P[0][2] + '/' + c6M(Math.round(ground(P[0][0], P[0][1]))) + ' = ' + fx(m[0], 1)) + ' percent. The one with the greatest climb has ' + fx(m[1], 1) + ' percent, the one with the shortest line on paper ' + fx(m[2], 1) + ' percent, and the other one at 1:' + c6N(big) + ' has ' + fx(m[3], 1) + ' percent.',
      meta: { kind: kind } });
  };

  // the angle between a line and a strike, 0 to 90 degrees, with the sum that gives it
  const c6Between = function (b, s) {
    const hi = Math.max(b, s), lo = Math.min(b, s), d = hi - lo, g = function (x) { return x + '^\\circ'; };
    if (d <= 90) return [d, g(hi) + ' - ' + g(lo) + ' = ' + g(d)];
    if (d <= 180) return [180 - d, '180^\\circ - (' + g(hi) + ' - ' + g(lo) + ') = ' + g(180 - d)];
    if (d <= 270) return [d - 180, g(hi) + ' - ' + g(lo) + ' - 180^\\circ = ' + g(d - 180)];
    return [360 - d, '360^\\circ - (' + g(hi) + ' - ' + g(lo) + ') = ' + g(360 - d)];
  };
  const c6Bed = function (s, d) { return 'strike ' + c6Az(s) + ' and dip ' + d + ' (dips ' + c6Toward(s + 90) + ')'; };
  const c6Stone = ['sandstone', 'limestone', 'shale', 'slate', 'siltstone'], c6Walls = [['A road cut', 'vertical walls that run', 'the walls', 'In them'], ['A trench', 'vertical walls that run', 'the walls', 'In them'], ['A railroad cut', 'vertical walls that run', 'the walls', 'In them'], ['A quarry', 'a vertical wall that runs', 'the wall', 'In it']];

  G['C6-03'] = function (r) {
    const kind = r.pick(['apparent dip', 'true dip', 'declination', 'correct, then cut', 'level or steep']);
    const rule = tex('\\tan\\alpha = \\tan\\delta\\,\\sin\\beta');
    if (kind === 'apparent dip') {
      const s = r.int(0, 359), dip = r.int(18, 72), b = r.int(0, 359), q = c6Between(b, s), w = r.pick(c6Walls);
      if (q[0] < 14 || q[0] > 80) again();
      const a = E().apparentDip(dip, q[0]);
      c6Chain(c6Atan(c6Tan(dip) * c6Sin(q[0])), fx(a, 1));
      return num({ prompt: 'Beds of ' + r.pick(c6Stone) + ' in an invented area have ' + c6Bed(s, dip) + '. ' + w[0] + ' there has ' + w[1] + ' along the bearing ' + c6Az(b) + '. All directions are from true north. At what angle do the beds seem to slope in ' + w[2] + '? Answer in degrees, to one decimal place.',
        answer: a, dp: 1, unit: '°', hints: ['Only a face at a right angle to the strike shows the true dip. What angle does this one make with the strike? A line has two ends, so take the smaller angle.', rule + ', with ' + tex('\\beta') + ' the angle between the face and the strike.'],
        why: 'The face makes an angle of ' + tex('\\beta = ' + q[1]) + ' with the strike. So ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + q[0] + '^\\circ = ' + fx(c6Tan(dip) * c6Sin(q[0]), 4)) + ' and ' + tex('\\alpha = ' + fx(a, 1) + '^\\circ') + '. The beds look ' + (dip - a > 8 ? 'much ' : '') + 'gentler than they are; an apparent dip is never more than the true one.',
        meta: { kind: kind, py: 'earth.apparent_dip(' + dip + ', ' + b + ' - ' + s + ') * (1 if math.sin(math.radians(' + b + ' - ' + s + ')) > 0 else -1)' } });
    }
    if (kind === 'true dip') {
      const s = r.int(0, 359), b = r.int(0, 359), q = c6Between(b, s), a = Math.round(E().apparentDip(r.int(20, 68), q[0])), d = E().deg(Math.atan(c6Tan(a) / c6Sin(q[0]))), w = r.pick(c6Walls);
      if (q[0] < 18 || q[0] > 72 || a < 8 || d > 75) again();
      c6Chain(c6Atan(c6Tan(a) / c6Sin(q[0])), fx(d, 1));
      return num({ prompt: w[0] + ' in an invented area has ' + w[1] + ' along the bearing ' + c6Az(b) + '. ' + w[3] + ' beds of ' + r.pick(c6Stone) + ' slope at ' + a + '°. On the ground above, the strike of the same beds is ' + c6Az(s) + '. Both directions are from true north. What is the true dip of the beds? Answer in degrees, to one decimal place.',
        answer: d, dp: 1, unit: '°', hints: ['What you see in the face is an apparent dip. Is the true dip more or less than that?', 'Solve ' + rule + ' for ' + tex('\\delta') + ', with ' + tex('\\beta') + ' the angle between the face and the strike.'],
        why: 'The face makes an angle of ' + tex('\\beta = ' + q[1]) + ' with the strike. So ' + tex('\\tan\\delta = \\dfrac{\\tan ' + a + '^\\circ}{\\sin ' + q[0] + '^\\circ} = ' + fx(c6Tan(a) / c6Sin(q[0]), 4)) + ' and ' + tex('\\delta = ' + fx(d, 1) + '^\\circ') + '. Multiplying by the sine would give ' + fx(E().apparentDip(a, q[0]), 1) + '°, but no bed dips less than the slope that a face shows.',
        meta: { kind: kind, py: 'earth.true_dip(' + a + ', ' + q[0] + ')' } });
    }
    if (kind === 'declination') {
      const dec = r.step(3.5, 19, 0.5), east = r.int(0, 1) === 1, read = r.int(0, 1) === 1, plus = east === read, wrap = r.int(0, 2) === 0;
      const x = wrap ? (plus ? 360 - r.step(1, dec, 0.5) + 0.5 : r.step(1, dec, 0.5) - 0.5) : r.step(25, 330, 0.5), raw = plus ? x + dec : x - dec, v = (raw + 360) % 360, bad = ((plus ? x - dec : x + dec) + 360) % 360;
      if (v < 1 || v > 359 || x < 0.5 || x > 359.5) again();
      const what = r.pick(['a radio mast', 'a church tower', 'a lighthouse', 'a rocky summit']), side = east ? 'east' : 'west';
      return num({ prompt: 'At an invented place the magnetic declination is ' + fx(dec, 1) + '° ' + (east ? 'E' : 'W') + ': a compass needle points ' + fx(dec, 1) + '° ' + side + ' of true north. ' +
          (read ? 'A compass whose declination ring is set to zero reads ' + c6Az1(x) + '° to ' + what + '. What is the true bearing?' : 'On a map the true bearing from where you stand to ' + what + ' is ' + c6Az1(x) + '°. What will a compass read in that direction if its declination ring is set to zero?') + ' Answer in degrees from 0 to 360, to one decimal place.',
        answer: v, dp: 1, unit: '°', hints: ['A true bearing is counted from true north and a compass bearing from where the needle points. Draw both norths and the line of sight. Which of the two angles is larger?', 'True bearing = compass bearing + declination, with an east declination positive and a west one negative.'],
        why: 'The needle points ' + side + ' of true north, so a compass reads ' + (east ? 'less' : 'more') + ' than the true bearing. ' + tex(fx(x, 1) + (plus ? ' + ' : ' - ') + fx(dec, 1) + ' = ' + fx(raw, 1)) + '°' + (raw < 0 ? ', and a bearing just below 0° is ' + tex(fx(raw, 1) + ' + 360 = ' + fx(v, 1)) + '°' : raw >= 360 ? ', and past 360° the count starts again: ' + tex(fx(raw, 1) + ' - 360 = ' + fx(v, 1)) + '°' : '') + '. Going the other way would give ' + c6Az1(bad) + '°, wrong by twice the declination.',
        meta: { kind: kind, py: '(' + x + (read ? ' + ' : ' - ') + '(' + (east ? '' : '-') + dec + ')) % 360' } });
    }
    if (kind === 'correct, then cut') {
      const dec = r.int(4, 17), east = r.int(0, 1) === 1, sr = r.int(18, 341), s = east ? sr + dec : sr - dec, dip = r.int(24, 68), b = r.int(0, 359), q = c6Between(b, s), a = E().apparentDip(dip, q[0]), raw = E().apparentDip(dip, c6Between(b, sr)[0]);
      if (q[0] < 14 || q[0] > 78 || Math.abs(a - raw) < 0.7) again();
      c6Chain(c6Atan(c6Tan(dip) * c6Sin(q[0])), fx(a, 1));
      return num({ prompt: 'The strike of an invented bed of ' + r.pick(c6Stone) + ' was read as ' + c6Az(sr) + ' with a compass whose declination ring had been left at zero. The magnetic declination there is ' + dec + '° ' + (east ? 'E' : 'W') + ', so the needle points ' + dec + '° ' + (east ? 'east' : 'west') + ' of true north. The bed dips ' + dip + '°. ' + r.pick(['A trench with vertical walls will be dug', 'A road cut with vertical walls will be made']) + ' along the true bearing ' + c6Az(b) + '. At what angle will the bed seem to slope in its walls? Answer in degrees, to one decimal place.',
        answer: a, dp: 1, unit: '°', hints: ['The strike and the wall have to be measured from the same north. Correct the strike first.', 'Then ' + rule + ', with ' + tex('\\beta') + ' the angle between the wall and the true strike.'],
        why: 'The true strike is ' + tex(sr + (east ? ' + ' : ' - ') + dec + ' = ' + s) + '°, and the wall makes an angle of ' + tex('\\beta = ' + q[1]) + ' with it. So ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + q[0] + '^\\circ = ' + fx(c6Tan(dip) * c6Sin(q[0]), 4)) + ' and ' + tex('\\alpha = ' + fx(a, 1) + '^\\circ') + '. With the strike as it was read, the answer would come out as ' + fx(raw, 1) + '°.',
        meta: { kind: kind, py: 'math.degrees(math.atan(math.tan(math.radians(' + dip + ')) * abs(math.sin(math.radians(' + b + ' - (' + sr + (east ? ' + ' : ' - ') + dec + '))))))' } });
    }
    // turns from the strike: the right face first; the others are the ones whose numbers look right
    const flat = r.int(0, 1) === 1, sign = function () { return r.pick([-1, 1]); }, s = r.int(0, 359), dip = r.int(28, 66);
    const turn = flat ? [180 + sign() * r.int(2, 7), sign() * r.int(17, 28), 90 + sign() * r.int(0, 11), 180 + sign() * r.int(38, 58)] : [270 + sign() * r.int(2, 8), sign() * r.int(0, 8), 90 + sign() * r.int(36, 52), 180 + sign() * r.int(18, 32)];
    const cut = turn.map(function (t) { return ((s + t) % 360 + 360) % 360; }), beta = cut.map(function (b) { return c6Between(b, s)[0]; }), a = beta.map(function (x) { return E().apparentDip(dip, x); });
    const order = r.shuffle([1, 2, 3]), list = function (v) { return order.map(function (i) { return v[i]; }).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
    return mc(r, { prompt: 'Beds of ' + r.pick(c6Stone) + ' in an invented area have ' + c6Bed(s, dip) + '. Four road cuts with vertical walls are planned, along the bearings ' + r.shuffle(cut.slice()).map(c6Az).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. All directions are from true north. In the walls of which cut will the beds look ' + (flat ? 'most nearly level' : 'steepest') + '?',
      right: 'The cut along ' + c6Az(cut[0]), wrong: cut.slice(1).map(function (b) { return 'The cut along ' + c6Az(b); }),
      hints: ['The beds look level in a wall that runs along their strike and show the true dip in a wall at a right angle to it.', 'A line runs in two directions: a cut along ' + c6Az(s + 180) + ' is also a cut along ' + c6Az(s) + '. Find the angle between each cut and the strike.'],
      why: 'The cut along ' + c6Az(cut[0]) + ' makes an angle of ' + beta[0] + '° with the line of the strike, so ' + tex('\\tan\\alpha = \\tan ' + dip + '^\\circ \\sin ' + beta[0] + '^\\circ') + ' gives an apparent dip of ' + fx(a[0], 0) + '°. The cuts along ' + list(cut.map(c6Az)) + ' make angles of ' + list(beta.map(function (x) { return x + '°'; })) + ' and show ' + list(a.map(function (x) { return fx(x, 0) + '°'; })) + '.',
      meta: { kind: kind } });
  };

  // beds and the thicknesses in meters that they can have
  const c6Beds = [['gypsum', 4, 45], ['limestone', 12, 160], ['sandstone', 6, 120], ['volcanic tuff', 4, 80], ['quartzite', 10, 140], ['conglomerate', 5, 60]];

  G['C6-05'] = function (r) {
    const kind = r.pick(['slanting path', 'sloping ground', 'thickness known', 'measured section', 'thickest bed']);
    const bed = r.pick(c6Beds), fits = function (t) { return t >= bed[1] && t <= bed[2]; };
    if (kind === 'slanting path') {
      const L = r.int(40, 380), th = r.int(25, 74), dip = r.int(12, 68), w = L * c6Sin(th), t = w * c6Sin(dip), what = r.pick(['farm track', 'stretch of railroad', 'irrigation ditch', 'stretch of trail']);
      if (!fits(t)) again();
      c6Chain(fx(roundTo(w, 1) * c6Sin(dip), 1), fx(t, 1));
      return num({ prompt: 'A straight, level ' + what + ' stays on an invented bed of ' + bed[0] + ' for ' + L + ' m. It makes an angle of ' + th + '° with the strike of the bed, and the bed dips ' + dip + '°. What is the true thickness of the bed? Answer in meters, to one decimal place.',
        answer: t, dp: 1, unit: 'm', hints: ['The bed has to be measured at a right angle to its strike. How wide is it in that direction?', 'First ' + tex('w = L\\sin\\theta') + ', then ' + tex('t = w\\sin\\delta') + '.'],
        why: 'At a right angle to the strike the bed is ' + tex('w = ' + L + '\\sin ' + th + '^\\circ = ' + fx(w, 1)) + ' m wide, so ' + tex('t = ' + fx(w, 1) + '\\sin ' + dip + '^\\circ = ' + fx(t, 1)) + ' m. Taking the ' + L + ' m for the width would give ' + fx(L * c6Sin(dip), 1) + ' m.',
        meta: { kind: kind, py: 'earth.true_thickness(' + L + ' * math.sin(math.radians(' + th + ')), ' + dip + ')' } });
    }
    if (kind === 'sloping ground') {
      const w = r.int(15, 170), dip = r.int(16, 64), sl = r.int(6, 28), same = r.int(0, 1) === 1, ang = same ? dip - sl : dip + sl, t = w * c6Sin(ang), ways = r.pick([['east', 'west'], ['west', 'east'], ['north', 'south'], ['south', 'north']]), hill = r.pick(['An invented hillside', 'One side of an invented valley', 'The outer side of an invented ridge']);
      if (ang < 9 || ang > 84 || !fits(t)) again();
      return num({ prompt: hill + ' falls toward the ' + (same ? ways[0] : ways[1]) + ' at ' + sl + '°. A bed of ' + bed[0] + ' in it dips ' + dip + '° toward the ' + ways[0] + '. A tape laid on the ground straight down the slope, at a right angle to the strike, crosses the bed in ' + w + ' m. What is the true thickness of the bed? Answer in meters, to one decimal place.',
        answer: t, dp: 1, unit: 'm', hints: ['Sketch the hill from the side. What angle does the tape make with the bed?', 'The thickness is the length on the tape times the sine of that angle. The two slopes add when they fall in opposite directions and subtract when they fall the same way.'],
        why: (same ? 'Ground and bed both fall toward the ' + ways[0] + ', so the angle between them is ' + tex(dip + ' - ' + sl + ' = ' + ang) : 'Ground and bed fall in opposite directions, so the angle between them is ' + tex(dip + ' + ' + sl + ' = ' + ang)) + '°, and ' + tex('t = ' + w + '\\sin ' + ang + '^\\circ = ' + fx(t, 1)) + ' m. On level ground the same ' + w + ' m would stand for ' + fx(w * c6Sin(dip), 1) + ' m.',
        meta: { kind: kind, py: 'earth.true_thickness(' + w + ', ' + dip + ', ' + sl + (same ? ', True' : '') + ')' } });
    }
    if (kind === 'thickness known') {
      if (r.int(0, 1)) {
        const coal = r.int(0, 1) === 1, t = coal ? r.step(1.2, 7.5, 0.1) : r.step(bed[1], Math.min(bed[2], 60), 0.5), dip = r.int(9, 62), w = t / c6Sin(dip);
        return num({ prompt: 'In ' + r.pick(['a mine', 'a deep quarry']) + ' an invented ' + (coal ? 'seam of coal' : 'bed of ' + bed[0]) + ' is ' + fx(t, 1) + ' m thick, measured at a right angle to its surfaces. It dips ' + dip + '° and comes up to level ground nearby. How wide is the band that it makes there, at a right angle to its strike? Answer in meters, to one decimal place.',
          answer: w, dp: 1, unit: 'm', hints: ['Which is larger, the width of the band or the thickness?', 'Solve ' + tex('t = w\\sin\\delta') + ' for ' + tex('w') + '.'],
          why: tex('w = \\dfrac{t}{\\sin\\delta} = \\dfrac{' + fx(t, 1) + '}{\\sin ' + dip + '^\\circ} = ' + fx(w, 1)) + ' m. ' + (dip < 30 ? 'At so gentle a dip a little rock makes a wide band.' : 'At a gentler dip the same bed would make a wider band.'),
          meta: { kind: kind, py: 'earth.solve(lambda w: earth.true_thickness(w, ' + dip + ') - ' + t + ', 0, 5000)' } });
      }
      const w = r.int(12, 190), t = r.step(bed[1], bed[2], 0.5), d = E().deg(Math.asin(Math.min(1, t / w)));
      if (d < 10 || d > 66) again();
      c6Chain(fx(E().deg(Math.asin(roundTo(t / w, 4))), 1), fx(d, 1));
      return num({ prompt: 'In a gorge an invented bed of ' + bed[0] + ' is ' + fx(t, 1) + ' m thick, measured at a right angle to its surfaces. On the level plain above the gorge the same bed makes a band ' + w + ' m wide, measured at a right angle to its strike. What is its dip? Answer in degrees, to one decimal place.',
        answer: d, dp: 1, unit: '°', hints: ['The width of the band is the long side of a right triangle, and the thickness is the side opposite the dip.', tex('t = w\\sin\\delta') + ', so ' + tex('\\delta = \\arcsin(t/w)') + '.'],
        why: tex('\\sin\\delta = ' + fx(t, 1) + '/' + w + ' = ' + fx(t / w, 4)) + ', so ' + tex('\\delta = ' + fx(d, 1) + '^\\circ') + '. The arctangent of the same ratio would give ' + fx(E().deg(Math.atan(t / w)), 1) + '°, but the band is the long side of the triangle and not the side next to the dip.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.true_thickness(' + w + ', d) - ' + t + ', 0.01, 89.9)' } });
    }
    if (kind === 'measured section') {
      const dip = r.int(16, 66), names = r.shuffle(['sandstone', 'shale', 'limestone', 'siltstone', 'conglomerate']).slice(0, 3), w = [0, 1, 2].map(function () { return r.step(8, 64, 0.1); }), at = [0, w[0], w[0] + w[1], w[0] + w[1] + w[2]].map(function (x) { return roundTo(x, 1); }), k = c6Sin(dip);
      const t = [0, 1, 2].map(function (i) { return (at[i + 1] - at[i]) * k; }), all = at[3] * k;
      [t[0], t[1], t[2], all].forEach(function (x) { c6Chain(fx(roundTo(x / k, 1) * roundTo(k, 4), 1), fx(x, 1)); });
      return tb({ prompt: 'A tape is stretched over level ground at a right angle to the strike of a stack of invented beds, which all dip ' + dip + '°. The table gives the places on the tape where each bed begins and ends. Fill in the true thicknesses in meters, to one decimal place.',
        header: ['Bed', 'Begins at (m)', 'Ends at (m)', 'True thickness (m)'],
        rows: [0, 1, 2].map(function (i) { return [names[i].charAt(0).toUpperCase() + names[i].slice(1), fx(at[i], 1), fx(at[i + 1], 1), { v: t[i], dp: 1, tol: fair(t[i], 1) }]; }).concat([['All three', '0.0', fx(at[3], 1), { v: all, dp: 1, tol: 0.1 }]]),
        hints: ['How much of the tape does each bed cover?', 'On level ground ' + tex('t = w\\sin\\delta') + ', with ' + tex('w') + ' the width of the bed on the tape.'],
        why: 'Every width is multiplied by ' + tex('\\sin ' + dip + '^\\circ = ' + fx(k, 4)) + ': ' + [0, 1, 2].map(function (i) { return tex(fx(at[i + 1] - at[i], 1) + ' \\times ' + fx(k, 4) + ' = ' + fx(t[i], 1)); }).join(', ') + ' and, for the whole stack, ' + tex(fx(at[3], 1) + ' \\times ' + fx(k, 4) + ' = ' + fx(all, 1)) + ' m. A section drawn with the widths instead would show the beds ' + fx(1 / k, 1) + ' times as thick as they are.',
        meta: { kind: kind, py: '[' + [0, 1, 2].map(function (i) { return 'earth.true_thickness(' + fx(at[i + 1], 1) + ' - ' + fx(at[i], 1) + ', ' + dip + ')'; }).concat(['earth.true_thickness(' + fx(at[3], 1) + ', ' + dip + ')']).join(', ') + ']' } });
    }
    // the thickest bed comes first; the others have the widest band, the steepest dip, and the largest width times cosine
    const wide = r.int(145, 210), B = [[r.int(70, 112), r.int(40, 57)], [wide, r.int(12, 20)], [r.int(28, 48), r.int(72, 87)], [wide - r.int(3, 7), r.int(4, 8)]], t = B.map(function (b) { return b[0] * c6Sin(b[1]); }), cos = function (b) { return b[0] * Math.cos(E().rad(b[1])); };
    if (Math.max(t[1], t[2], t[3]) > 0.82 * t[0] || cos(B[3]) <= cos(B[1])) again();
    const say = function (b) { return 'The one with a band ' + b[0] + ' m wide and a dip of ' + b[1] + '°'; };
    return mc(r, { prompt: 'Four invented beds of ' + r.pick(['sandstone', 'limestone', 'quartzite']) + ' crop out on level ground. The width of each band was measured at a right angle to its strike. Which bed is the thickest?',
      right: say(B[0]), wrong: [say(B[1]), say(B[2]), say(B[3])],
      hints: ['A band can be wide because the bed is thick or because the bed lies nearly flat.', 'On level ground ' + tex('t = w\\sin\\delta') + '.'],
      why: tex('t = w\\sin\\delta') + ' gives ' + tex(B[0][0] + '\\sin ' + B[0][1] + '^\\circ = ' + fx(t[0], 0)) + ' m for the band of ' + B[0][0] + ' m. The widest band stands for ' + fx(t[1], 0) + ' m, the steepest bed is ' + fx(t[2], 0) + ' m thick, and the bed that dips ' + B[3][1] + '° is only ' + fx(t[3], 0) + ' m thick, although the cosine of its dip would put it first.',
      meta: { kind: kind } });
  };
