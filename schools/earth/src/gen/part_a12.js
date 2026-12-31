  // ---------------------------------------------------------------------------------------------------------------------
  // A12, ice and past climates: mass balance and the equilibrium line, flow by Glen's law, sea level from ice, isotope temperatures
  // ---------------------------------------------------------------------------------------------------------------------
  const a12N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−'); };      // 2,640 and −1.35 in text
  const a12M = function (x, d) { return a12N(x, d).replace(/,/g, '{,}').replace('−', '-'); };                                                                                // 2{,}640 and -1.35 in math
  const a12P = function (x, d) { return x < 0 ? '(' + a12M(x, d) + ')' : a12M(x, d); };                                                                                      // a negative number inside a sum
  const a12M3 = function (x) { return x >= 1000 && x < 1e7 ? a12M(Number(x.toPrecision(3))) : tsg(x, 3); };
  const a12Four = function (x) { return Number(x.toPrecision(4)); };
  const a12F4 = function (x) { return x >= 1000 && x < 1e7 ? a12M(a12Four(x)) : tsg(x, 4); };
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const a12Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const a12Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // four cases drawn by `one` until the best value stands clear of the others. A shortcut picks the case with the largest value of its rule; it names the best case
  // only when it is the wanted one, so no shortcut is right more often than a guess. Returns the cases, the best first, and the number of the shortcut that works
  const a12Clear = function (r, one, val, gap, rules) {
    const want = r.int(0, 3);
    for (let n = 0; n < 400; n++) {
      const Q = [0, 1, 2, 3].map(one).sort(function (a, b) { return val(b) - val(a); });
      if (!(val(Q[1]) < gap * val(Q[0]))) continue;
      const fits = rules.every(function (f, i) { const v = Q.map(f), top = Math.max.apply(null, v); return v.indexOf(top) === v.lastIndexOf(top) && (v[0] === top) === (i === want); });
      if (fits) return { Q: Q, rule: want };
    }
    again();
  };
  const a12We = 'meters of water', a12Dens = 'Water has a density of 1000 kg/m³';
  G['A12-01'] = function (r) {
    const kind = r.pick(['pit and stake', 'equilibrium line', 'bands of height', 'warmer climate', 'largest loss']);
    if (kind === 'pit and stake') {
      const d = r.step(1.6, 4.4, 0.05), rs = r.step(340, 480, 10), bw = d * rs / 1000, low = r.int(0, 1) === 1, melt = r.int(0, 1) === 1;
      const pit = 'In spring a pit on a glacier shows ' + fx(d, 2) + ' m of snow from the past winter, with a mean density of ' + rs + ' kg/m³. ', w = tex(fx(d, 2) + ' \\times ' + rs + '/1000 = ' + fx(bw, 3)) + ' m';
      if (low) {
        const i = r.step(0.6, 4.8, 0.05), bi = 0.9 * i, all = roundTo(bw, 3) + roundTo(bi, 3);
        const line = pit + 'By the end of the summer all of this snow is gone, and a stake drilled into the ice shows that ' + fx(i, 2) + ' m of ice have melted as well. The ice has a density of 900 kg/m³. ' + a12Dens + '. ', ice = tex(fx(i, 2) + ' \\times 900/1000 = ' + fx(bi, 3)) + ' m';
        a12Same(fx(all, 2), fx(bw + bi, 2));
        if (melt) return num({ prompt: line + 'How much water did this place lose by melting over the summer? Answer in meters of water, as a positive number to two decimal places.',
          answer: bw + bi, dp: 2, tol: 0.01, unit: a12We, hints: ['Turn each layer that melted into the depth of water that it makes.', 'Depth of water = thickness times density over the density of water. Both the snow and the ice melted.'],
          why: 'The snow made ' + w + ' of water and the ice ' + ice + ', together ' + tex(fx(bw, 3) + ' + ' + fx(bi, 3) + ' = ' + fx(bw + bi, 2)) + ' m. Of this, only the ice is a loss for the year: the snow had come in the winter before.',
          meta: { kind: kind, py: '(' + d + ' * ' + rs + ' + ' + i + ' * 900) / 1000' } });
        return num({ prompt: line + 'What was the balance of the whole year at this place, from the end of one summer to the end of the next? Answer in meters of water to two decimal places, with a minus sign if the glacier lost mass.',
          answer: -bi, dp: 2, tol: 0.01, unit: a12We, hints: ['Compare the glacier at the end of this summer with the glacier at the end of the last one. What became of the snow of the winter between?', 'The snow came and went. Turn the ice that was lost into meters of water.'],
          why: 'The snow came and went within the year, so only the ice counts: ' + ice + ' of water were lost, and the balance is ' + a12N(-bi, 2) + ' m. The snow still mattered: until it had melted, it kept the sun from the ice.',
          meta: { kind: kind, py: '(' + d + ' * ' + rs + ' - (' + d + ' * ' + rs + ' + ' + i + ' * 900)) / 1000' } });
      }
      const d2 = r.step(0.4, 2.2, 0.05), r2 = r.step(500, 600, 10), left = d2 * r2 / 1000, gone = roundTo(bw, 3) - roundTo(left, 3), line = pit + 'At the end of the summer ' + fx(d2, 2) + ' m of this snow are left, packed to ' + r2 + ' kg/m³. ' + a12Dens + '. ', rest = tex(fx(d2, 2) + ' \\times ' + r2 + '/1000 = ' + fx(left, 3)) + ' m';
      if (left > 0.75 * bw || d2 > 0.7 * d) again();
      if (Math.abs(bw - 2 * left) < 0.03 || d2 * (r2 - rs) < 25) again();                         // neither the snow that is left nor the density of spring may hit the answer by chance
      a12Same(fx(gone, 2), fx(bw - left, 2));
      if (melt) return num({ prompt: line + 'How much of the snow melted and ran off over the summer? Answer in meters of water to two decimal places.',
        answer: bw - left, dp: 2, tol: 0.01, unit: a12We, hints: ['The snow has also settled and grown denser. Can the two thicknesses be compared as they stand?', 'Turn both layers into meters of water, thickness times density over 1000, and subtract.'],
        why: 'In spring the snow held ' + w + ' of water and at the end of the summer ' + rest + ', so ' + tex(fx(bw, 3) + ' - ' + fx(left, 3) + ' = ' + fx(bw - left, 2)) + ' m ran off. The surface sank by ' + fx(d - d2, 2) + ' m, but part of that was settling and no loss at all.',
        meta: { kind: kind, py: '(' + d + ' * ' + rs + ' - ' + d2 + ' * ' + r2 + ') / 1000' } });
      return num({ prompt: line + 'What was the balance of the whole year at this place, from the end of one summer to the end of the next? Answer in meters of water to two decimal places, with a minus sign if the glacier lost mass.',
        answer: left, dp: 2, tol: 0.01, unit: a12We, hints: ['What lies on the glacier now that was not there at the end of the last summer?', 'Turn the snow that is left into meters of water: thickness times density over 1000.'],
        why: 'What is left of the winter snow is the gain of the year: ' + rest + ' of water, or +' + fx(left, 2) + ' m. The rest of the ' + fx(bw, 2) + ' m that fell in the winter melted. Snow that lasts through the summer becomes firn and in the end ice, so this place lies above the equilibrium line.',
        meta: { kind: kind, py: d2 + ' * ' + r2 + ' / 1000' } });
    }
    if (kind === 'equilibrium line') {
      const g = r.step(0.35, 0.95, 0.01), E0 = r.step(1500, 3300, 5);
      if (r.int(0, 1)) {
        const z1 = Math.round((E0 - r.step(120, 420, 5)) / 10) * 10, z2 = Math.round((E0 + r.step(80, 260, 5)) / 10) * 10, b1 = roundTo(g * (z1 - E0) / 100, 2), b2 = roundTo(g * (z2 - E0) / 100, 2), sh = roundTo(-b1 / (b2 - b1), 4), E1 = z1 + -b1 / (b2 - b1) * (z2 - z1);
        if (b1 > -0.3 || b2 < 0.2 || b2 > 2.5) again();
        if (Math.abs(E1 - (z1 + z2) / 2) < 16) again();                                          // halfway between the stakes must not pass for the answer
        a12Same(fx((z1 + sh * (z2 - z1)) / 10, 0), fx(E1 / 10, 0));
        return num({ prompt: 'Two stakes on a glacier stand at ' + a12N(z1) + ' m and at ' + a12N(z2) + ' m above sea level. Over a year the balance was ' + a12N(b1, 2) + ' m of water at the lower one and +' + fx(b2, 2) + ' m at the upper one. Suppose that the balance changes evenly with height between them. How high was the equilibrium line that year? Answer in meters above sea level, to the nearest 10 m.',
          answer: E1, near: 10, unit: 'm', hints: ['At the equilibrium line gain and loss are equal. What is the balance there?', 'Go up from the lower stake by the share ' + tex('\\dfrac{-b_1}{b_2 - b_1}') + ' of the difference in height, with ' + tex('b_1') + ' the balance at the lower stake and ' + tex('b_2') + ' that at the upper one.'],
          why: 'The balance climbs by ' + tex(fx(b2, 2) + ' - (' + a12M(b1, 2) + ') = ' + fx(b2 - b1, 2)) + ' m over ' + (z2 - z1) + ' m of height, and ' + tex(fx(-b1, 2) + '/' + fx(b2 - b1, 2) + ' = ' + fx(sh, 4)) + ' of the way up it is zero. That is at ' + tex(a12M(z1) + ' + ' + fx(sh, 4) + ' \\times ' + (z2 - z1) + ' = ' + a12M(z1 + sh * (z2 - z1), 1)) + ' m, or ' + a12N(roundTo(E1 / 10, 0) * 10) + ' m to the nearest 10 m. In a colder year or after more snow the line lies lower.',
          meta: { kind: kind, py: 'earth.interpolate(0, [' + b1 + ', ' + b2 + '], [' + z1 + ', ' + z2 + '])' } });
      }
      const up = r.int(0, 2) === 0, z = Math.round((E0 + (up ? 1 : -1) * r.step(90, 420, 5)) / 10) * 10, b = roundTo(g * (z - E0) / 100, 2), E2 = z - 100 * b / g, dz = roundTo(100 * b / g, 1);
      if (Math.abs(b) < 0.3 || b > 2.5) again();
      if (Math.abs(b / g - g / b) < 0.16 || Math.abs(b / g - b * g) < 0.16) again();             // nor may the quotient upside down, nor the product
      a12Same(fx((z - dz) / 10, 0), fx(E2 / 10, 0));
      return num({ prompt: 'At a stake on a glacier, ' + a12N(z) + ' m above sea level, the balance of a year was ' + (b > 0 ? '+' : '') + a12N(b, 2) + ' m of water. On this glacier the balance grows by ' + fx(g, 2) + ' m of water for every 100 m of height. How high was the equilibrium line that year? Answer in meters above sea level, to the nearest 10 m.',
        answer: E2, near: 10, unit: 'm', hints: ['Is the stake above or below the equilibrium line? The sign of its balance tells.', 'How many meters of height does it take to bring this balance to zero?'],
        why: 'The balance at the stake is ' + (b < 0 ? 'negative, so the line lies above it' : 'positive, so the line lies below it') + ', by ' + tex('\\dfrac{' + fx(Math.abs(b), 2) + '}{' + fx(g, 2) + '} \\times 100 = ' + fx(Math.abs(dz), 1)) + ' m. That puts it at ' + tex(a12M(z) + (b < 0 ? ' + ' : ' - ') + fx(Math.abs(dz), 1) + ' = ' + a12M(z - dz, 1)) + ' m, or ' + a12N(roundTo(E2 / 10, 0) * 10) + ' m to the nearest 10 m. ' + (g < 0.46 ? 'A weak gradient like this belongs to a cold, dry climate, where little snow falls and little melts.' : g > 0.74 ? 'A steep gradient like this belongs to a climate with much snow and much melting, near an ocean for instance.' : 'In a cold, dry climate the gradient is weaker than this, and near an ocean, with much snow and much melting, it is steeper.'),
        meta: { kind: kind, py: 'earth.solve(lambda e: ' + g + ' / 100 * (' + z + ' - e) - (' + b + '), -9000, 19000)' } });
    }
    if (kind === 'bands of height') {
      const base = r.step(1900, 2500, 100), wide = r.pick([200, 300]), A = [r.step(1.2, 4, 0.1), r.step(2.5, 7, 0.1), r.step(1.5, 7, 0.1)], B = [r.step(-3.8, -1.6, 0.05), r.step(-0.9, 0.5, 0.05), r.step(0.7, 1.9, 0.05)], V = A.map(function (a, i) { return a * B[i]; }), area = roundTo(A[0] + A[1] + A[2], 1), all = V[0] + V[1] + V[2], mean = all / area, plain = (B[0] + B[1] + B[2]) / 3;
      if (Math.abs(B[1]) < 0.1 || Math.abs(all) < 0.6 || Math.abs(mean) < 0.08 || Math.abs(plain - mean) < 0.1) again();
      const v2 = V.map(function (v) { return roundTo(v, 2); }), s2 = roundTo(v2[0] + v2[1] + v2[2], 2);
      a12Same(fx(s2, 2) + ' ' + fx(s2 / area, 2), fx(all, 2) + ' ' + fx(mean, 2));
      return tb({ prompt: 'A glacier is mapped in three bands of height, and stakes and pits give the mean balance of a year in each. Fill in the water that each band gained in million cubic meters, with a minus sign for a loss, and the same for the whole glacier. Then find the balance of the whole glacier: the depth of water gained or lost, averaged over its area. Give everything to two decimal places.',
        header: ['Band', 'Area (km²)', 'Balance (m of water)', 'Water gained (million m³)'],
        rows: [0, 1, 2].map(function (i) { return [a12N(base + i * wide) + ' to ' + a12N(base + (i + 1) * wide) + ' m', fx(A[i], 1), a12N(B[i], 2), a12Cell(V[i], 2, 0.01)]; }).concat([['Whole glacier', fx(area, 1), a12Cell(mean, 2, 0.01), a12Cell(all, 2, 0.01)]]),
        hints: ['One meter of water over one square kilometer is a million cubic meters.', 'The three balances cannot simply be averaged, because the bands differ in size. Add up the water and divide by the whole area.'],
        why: [0, 1, 2].map(function (i) { return tex(fx(A[i], 1) + ' \\times ' + a12P(B[i], 2) + ' = ' + a12M(V[i], 2)); }).join(', ').replace(/, (\$[^$]*\$)$/, ' and $1') + ' million m³ add up to ' + tex(a12M(all, 2)) + ' million m³, and ' + tex('\\dfrac{' + a12M(all, 2) + '}{' + fx(area, 1) + '} = ' + a12M(mean, 2)) + ' m of water. The plain average of the three balances, ' + a12N(plain, 2) + ' m, would be wrong. ' + (all < 0 ? 'The glacier lost mass in this year.' : 'The glacier gained mass in this year, although its lowest part melted by meters.'),
        meta: { kind: kind, py: '(lambda A, b: [A[0] * b[0], A[1] * b[1], A[2] * b[2], sum(x * y for x, y in zip(A, b)) / sum(A), sum(x * y for x, y in zip(A, b))])([' + A.join(', ') + '], [' + B.join(', ') + '])' } });
    }
    if (kind === 'warmer climate') {
      const g = r.step(0.4, 0.9, 0.05), up = r.step(110, 160, 5), dT = r.step(0.6, 2.8, 0.1), zm = r.step(2100, 3300, 10), start = 'On a glacier the balance grows by ' + fx(g, 2) + ' m of water for every 100 m of height, from its lowest point to its highest. Such a glacier is in balance when the equilibrium line lies at its mean height, ' + a12N(zm) + ' m. ';
      if (r.int(0, 1)) {
        const h = roundTo(up * dT, 1), b = -g * h / 100;
        if (b < -2.6 || Math.abs(dT + b) < 0.05 || dT === 1) again();                             // with 1.0 degree the degrees could be forgotten unnoticed
        return num({ prompt: start + 'Then the climate warms by ' + fx(dT, 1) + ' °C, and the equilibrium line rises by ' + up + ' m for each degree. How much does the glacier lose or gain in a year now, averaged over its area, as long as its shape has not changed? Answer in meters of water to two decimal places, with a minus sign for a loss.',
          answer: b, dp: 2, tol: 0.01, unit: a12We, hints: ['Where is the equilibrium line now, compared with the mean height of the glacier?', 'With an even gradient the balance of the whole glacier is the balance at its mean height.'],
          why: 'The line rises by ' + tex(fx(dT, 1) + ' \\times ' + up + ' = ' + fx(h, h % 1 ? 1 : 0)) + ' m, so the mean height now lies that far below it, and the balance there is ' + tex('-\\dfrac{' + fx(h, h % 1 ? 1 : 0) + '}{100} \\times ' + fx(g, 2) + ' = ' + fx(b, 2)) + ' m of water a year. The glacier can find a new balance only by losing its low parts until its mean height has risen as far as the line.',
          meta: { kind: kind, py: g + ' / 100 * ((' + zm + ') - (' + zm + ' + ' + up + ' * ' + dT + '))' } });
      }
      const b = roundTo(-g * up * dT / 100, 2), h = roundTo(-100 * b / g, 1), t = -100 * b / g / up;
      if (b < -2.6 || Math.abs(t + b) < 0.16) again();                                        // the warming must not be the same number as the loss
      if (t * (1 - g) < 0.16 || t * (up / 100 - 1) < 0.16) again();                            // nor come out right without the gradient, or from the height in hundreds of meters
      a12Same(fx(h / up, 1), fx(t, 1));
      return num({ prompt: start + 'In recent years it has lost ' + fx(-b, 2) + ' m of water a year, averaged over its area, although its shape has hardly changed. The equilibrium line rises by ' + up + ' m for each degree of warming. What warming would explain the loss, if the snowfall is the same as before? Answer in °C to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: '°C', hints: ['How far above the mean height must the equilibrium line lie to give this loss?', 'With an even gradient the balance of the whole glacier is the balance at its mean height. Find the height that goes with the loss, then the degrees.'],
        why: 'The loss puts the line ' + tex('\\dfrac{' + fx(-b, 2) + '}{' + fx(g, 2) + '} \\times 100 = ' + fx(h, 1)) + ' m above the mean height, and ' + tex(fx(h, 1) + '/' + up + ' = ' + fx(t, 1)) + ' °C of warming lift it that far. Less snow would lift it too, which is why pits are dug as well as stakes read.',
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + g + ' * ' + up + ' * t / 100 + (' + b + '), 0, 30)' } });
    }
    // the loss is distance below the line times gradient times area; the shortcuts are the largest glacier, the one farthest below its line and the one with the steepest gradient
    const loss = function (q) { return q.A * q.gap / 100 * q.g; }, C = a12Clear(r, function () { return { A: r.step(3, 36, 1), z: r.step(2300, 3200, 10), gap: r.step(20, 300, 10), g: r.step(0.45, 1.05, 0.05) }; }, loss, 0.78, [function (q) { return q.A; }, function (q) { return q.gap; }, function (q) { return q.g; }]), Q = C.Q;
    if (new Set(Q.map(function (q) { return q.A; })).size < 4) again();
    const say = function (q) { return q.A + ' km², mean height ' + a12N(q.z) + ' m, equilibrium line at ' + a12N(q.z + q.gap) + ' m, ' + fx(q.g, 2) + ' m of water for every 100 m'; }, rest = Q.slice(1);
    return mc(r, { prompt: 'On four glaciers the balance grows evenly with height. The choices give the area, the mean height, the height of the equilibrium line this year and the growth of the balance with height. Which glacier loses the most water this year?',
      right: say(Q[0]), wrong: rest.map(say),
      hints: ['With an even gradient the balance of a whole glacier is the balance at its mean height. How far is that below the equilibrium line?', 'Multiply that depth of water by the area. One meter over one square kilometer is a million cubic meters.'],
      why: 'The glacier of ' + Q[0].A + ' km² has its mean height ' + Q[0].gap + ' m below the line and loses ' + tex('\\dfrac{' + Q[0].gap + '}{100} \\times ' + fx(Q[0].g, 2) + ' \\times ' + Q[0].A + ' = ' + fx(loss(Q[0]), 1)) + ' million m³. Those of ' + rest[0].A + ', ' + rest[1].A + ' and ' + rest[2].A + ' km² lose ' + rest.map(function (q) { return fx(loss(q), 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' million m³. ' +
        ['Here the largest glacier also loses the most, although another one lies farther below its line.', 'Here the glacier farthest below its line loses the most, although it is not the largest.', 'It is neither the largest glacier nor the one farthest below its line, but its balance changes most steeply with height.', 'It is neither the largest glacier nor the one farthest below its line nor the one with the steepest gradient.'][C.rule],
      meta: { kind: kind } });
  };

  // Glen's law with n = 3: rate factors by temperature in Pa^-3 s^-1 (Cuffey and Paterson 2010), and ice bodies with their thickness in m and slope in degrees
  const a12Bodies = [{ who: 'A valley glacier at its melting point', A: 2.4e-24, H: [90, 220, 5], a: [3, 9, 0.5] }, { who: 'A small glacier in a polar desert, at −10 °C and frozen to its bed,', A: 3.5e-25, H: [140, 320, 5], a: [2.5, 7, 0.5], cold: true },
    { who: 'An ice cap at −5 °C, frozen to its bed,', A: 9.3e-25, H: [300, 700, 10], a: [0.9, 2.6, 0.1], cold: true }, { who: 'An ice sheet at −20 °C, frozen to its bed,', A: 1.2e-25, H: [1600, 3000, 50], a: [0.2, 0.5, 0.05], cold: true }];
  const a12S = function (a) { return Math.sin(E().rad(a)); }, a12Tau = function (H, a) { return 917 * 9.81 * a12S(a) * H; }, a12U = function (A, H, a) { return A / 2 * Math.pow(917 * 9.81 * a12S(a), 3) * Math.pow(H, 4) * 3.156e7; };
  const a12Deg = function (a) { return fx(a, a % 1 ? (roundTo(a * 10, 6) % 1 ? 2 : 1) : 0); };                                          // 6, 6.5 or 0.35 degrees
  const a12Glen = function (A) { return 'Use Glen\'s law with ' + tex('n = 3') + ' and ' + tex('A = ' + tsg(A, 2) + '\\ \\mathrm{Pa^{-3}\\,s^{-1}}') + ', an ice density of 917 kg/m³, ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + ' and ' + tex('3.156\\times10^7') + ' s for a year. '; };
  const a12Rule = tex('u = \\dfrac{2A}{n + 1}\\,(\\rho g\\sin\\alpha)^n\\,H^{n+1}');
  G['A12-02'] = function (r) {
    const kind = r.pick(['speed at the surface', 'thickness from the speed', 'part that slides', 'thin and thick', 'after a change']);
    if (kind === 'speed at the surface') {
      const q = r.pick(a12Bodies), H = r.step.apply(null, q.H), a = r.step.apply(null, q.a), t = a12Tau(H, a), u = a12U(q.A, H, a), k = a12Four(917 * 9.81 * a12S(a));
      if (t < 55e3 || t > 165e3) again();
      a12Same(sg(q.A / 2 * Math.pow(k, 3) * Math.pow(H, 4) * 3.156e7, 3), sg(u, 3));
      return num({ prompt: q.who + ' is ' + a12N(H) + ' m thick, and its surface slopes at ' + a12Deg(a) + '°. ' + a12Glen(q.A) + 'How fast does the surface move by the deformation of the ice alone? Answer in meters a year to three significant figures.',
        answer: u, sf: 3, unit: 'meters a year', hints: ['The weight of the ice pulls it down the slope, and the pull grows with depth. The speeds of all the layers add up toward the surface.', a12Rule + '. With ' + tex('n = 3') + ' the factor in front is ' + tex('A/2') + '.'],
        why: tex('\\rho g\\sin\\alpha = 917 \\times 9.81 \\times \\sin ' + a12Deg(a) + '^\\circ = ' + a12F4(k)) + ' Pa/m, so ' + tex('u = \\dfrac{' + tsg(q.A, 2) + '}{2} \\times ' + a12F4(k) + '^3 \\times ' + a12M(H) + '^4 \\times 3.156\\times10^7 = ' + tsg(u, 3)) + ' m a year. The stress at the bed is ' + fx(t / 1000, 0) + ' kPa' + (q.cold ? '. A glacier that is frozen to its bed does not slide, so this is all of its motion.' : '. A glacier at its melting point can also slide over its bed, which comes on top of this.'),
        meta: { kind: kind, py: 'sum(2 * ' + q.A + ' * (917 * 9.81 * math.sin(math.radians(' + a + ')) * ' + H + ' * (k + 0.5) / 2000) ** 3 * ' + H + ' / 2000 for k in range(2000)) * 3.156e7' } });
    }
    if (kind === 'thickness from the speed') {
      const q = r.pick(a12Bodies.slice(1)), a = r.step.apply(null, q.a), H0 = r.step.apply(null, q.H), u = Number(sg(a12U(q.A, H0, a), 3)), k = a12Four(917 * 9.81 * a12S(a)), h4 = 2 * u / 3.156e7 / (q.A * Math.pow(917 * 9.81 * a12S(a), 3)), H = Math.pow(h4, 0.25), q4 = a12Four(2 * u / (3.156e7 * q.A * Math.pow(k, 3)));
      if (a12Tau(H0, a) < 55e3 || a12Tau(H0, a) > 165e3) again();
      a12Same(sg(Math.pow(q4, 0.25), 3), sg(H, 3));
      return num({ prompt: q.who + ' moves at the surface by ' + sg(u, 3) + ' m a year, as satellites show. Its surface slopes at ' + a12Deg(a) + '°. ' + a12Glen(q.A) + 'How thick is the ice? Answer in meters to three significant figures.',
        answer: H, sf: 3, unit: 'm', hints: ['Ice that is frozen to its bed does not slide, so all of the motion comes from its deformation. Which quantity in the law is unknown?', 'Solve ' + a12Rule + ' for ' + tex('H^4') + ', with the speed in m/s, then take the fourth root.'],
        why: tex('\\rho g\\sin\\alpha = 917 \\times 9.81 \\times \\sin ' + a12Deg(a) + '^\\circ = ' + a12F4(k)) + ' Pa/m. So ' + tex('H^4 = \\dfrac{2u}{A(\\rho g\\sin\\alpha)^3} = \\dfrac{2 \\times ' + sg(u, 3) + '}{3.156\\times10^7 \\times ' + tsg(q.A, 2) + ' \\times ' + a12F4(k) + '^3} = ' + tsg(q4, 4)) + ' m⁴ and ' + tex('H = ' + a12M3(H)) + ' m. The fourth root is kind to errors: a speed that is wrong by 20% changes the thickness by only about 5%.',
        meta: { kind: kind, py: '(4 * ' + u + ' / 3.156e7 / (2 * ' + q.A + ')) ** 0.25 / (917 * 9.81 * math.sin(math.radians(' + a + '))) ** 0.75' } });
    }
    if (kind === 'part that slides') {
      const q = a12Bodies[0], H = r.step.apply(null, q.H), a = r.step.apply(null, q.a), u = a12U(q.A, H, a), U = Math.round(u / r.step(0.25, 0.8, 0.01)), b = U - u, k = a12Four(917 * 9.81 * a12S(a)), u4 = a12Four(q.A / 2 * Math.pow(k, 3) * Math.pow(H, 4) * 3.156e7);
      if (a12Tau(H, a) < 60e3 || a12Tau(H, a) > 165e3 || b < 3 || Math.abs(b - u) < 0.3) again(); // the speed of deformation must not pass for that of sliding
      a12Same(fx(U - u4, 1), fx(b, 1));
      return num({ prompt: 'A valley glacier at its melting point is ' + a12N(H) + ' m thick, and its surface slopes at ' + a12Deg(a) + '°. Survey poles in the middle of the glacier, far from its sides, move by ' + U + ' m a year. ' + a12Glen(q.A) + 'How fast does the glacier slide over its bed there? Answer in meters a year to one decimal place.',
        answer: b, dp: 1, tol: 0.1, unit: 'meters a year', hints: ['The poles carry two motions added together: the ice deforms, and the whole glacier slides.', 'Find the speed of deformation from ' + a12Rule + ' and take it away from the measured speed.'],
        why: tex('\\rho g\\sin\\alpha = 917 \\times 9.81 \\times \\sin ' + a12Deg(a) + '^\\circ = ' + a12F4(k)) + ' Pa/m, so deformation gives ' + tex('\\dfrac{' + tsg(q.A, 2) + '}{2} \\times ' + a12F4(k) + '^3 \\times ' + a12M(H) + '^4 \\times 3.156\\times10^7 = ' + sg(u4, 4)) + ' m a year. The rest is sliding: ' + tex(U + ' - ' + sg(u4, 4) + ' = ' + fx(b, 1)) + ' m a year, or ' + fx(100 * roundTo(b, 1) / U, 0) + '% of the motion. Poles that move faster in the melting season than in winter would be a sign of it.',
        meta: { kind: kind, py: U + ' - ' + q.A + ' / 2 * (917 * 9.81 * ' + H + ' * math.sin(math.radians(' + a + '))) ** 3 * ' + H + ' * 3.156e7' } });
    }
    if (kind === 'thin and thick') {
      const W = [['Steep and thin', r.step(60, 110, 5), r.step(8, 14, 0.5)], ['Gentle and thick', r.step(240, 420, 10), r.step(1.5, 3.5, 0.1)]].map(function (w) { return { n: w[0], H: w[1], a: w[2], t: a12Tau(w[1], w[2]), u: a12U(2.4e-24, w[1], w[2]) }; });
      if (W.some(function (w) { return w.t < 65e3 || w.t > 165e3 || w.u < 2; })) again();
      W.forEach(function (w) { a12Same(fx(1.2e-24 * Math.pow(roundTo(w.t / 1000, 1) * 1000, 3) * w.H * 3.156e7, 1), fx(w.u, 1)); });
      return tb({ prompt: 'Two glaciers at the melting point rest on rock. Each is wide, with an even surface slope. ' + a12Glen(2.4e-24) + 'Fill in the shear stress at the bed, ' + tex('\\rho gH\\sin\\alpha') + ', in kPa, and the speed at the surface by deformation of the ice alone in meters a year, all to one decimal place.',
        header: ['Glacier', 'Thickness (m)', 'Slope', 'Stress at the bed (kPa)', 'Speed (meters a year)'],
        rows: W.map(function (w) { return [w.n, String(w.H), a12Deg(w.a) + '°', a12Cell(w.t / 1000, 1, 0.1), a12Cell(w.u, 1, 0.1)]; }),
        hints: ['One kilopascal is 1,000 Pa. The stress at the bed grows with the thickness and with the slope.', 'With ' + tex('n = 3') + ' the speed is ' + tex('u = \\dfrac{A}{2}\\,\\tau_\\mathrm{b}^3H') + ', where ' + tex('\\tau_\\mathrm{b}') + ' is the stress at the bed in pascals.'],
        why: W.map(function (w) { return w.n + ': ' + tex('917 \\times 9.81 \\times ' + w.H + ' \\times \\sin ' + a12Deg(w.a) + '^\\circ = ' + a12M(roundTo(w.t / 1000, 1) * 1000)) + ' Pa and ' + tex('\\dfrac{2.4\\times10^{-24}}{2} \\times ' + a12M(roundTo(w.t / 1000, 1) * 1000) + '^3 \\times ' + w.H + ' \\times 3.156\\times10^7 = ' + fx(w.u, 1)) + ' m a year. '; }).join('') +
          'From the thin glacier to the thick one, the third power of the stress brings a factor of ' + sg(Math.pow(roundTo(W[1].t / 1000, 1) / roundTo(W[0].t / 1000, 1), 3), 2) + ' and the thickness itself a factor of ' + sg(W[1].H / W[0].H, 2) + '.',
        meta: { kind: kind, py: '[v for H, a in ((' + W.map(function (w) { return w.H + ', ' + w.a; }).join('), (') + ')) for t in [917 * 9.81 * H * math.sin(math.radians(a))] for v in (t / 1000, sum(2 * 2.4e-24 * (t * (k + 0.5) / 2000) ** 3 * H / 2000 for k in range(2000)) * 3.156e7)]' } });
    }
    // a change of the thickness, of the slope or of both; the mistakes are the wrong powers. w: [factor, the mistake that gives it], the right one first
    const way = r.int(0, 2), all = [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4], x = way === 2 ? r.pick([0.7, 0.75, 0.8, 0.85, 0.9, 1.1, 1.15, 1.2, 1.25, 1.3]) : r.pick(all), y = r.pick([0.75, 0.8, 0.85, 0.9, 1.1, 1.15, 1.2, 1.25, 1.3]), pw = Math.pow, by = function (f) { return Math.round(Math.abs(100 * (f - 1))) + '%'; };
    const W = way === 0 ? [[pw(x, 4)], [x, 'letting the speed change in step with the thickness'], [pw(x, 2), 'squaring the change'], [pw(x, 3), 'forgetting that thicker ice also has more layers'], [pw(x, 5), 'taking the power for the volume of ice that passes']]
      : way === 1 ? [[pw(x, 3)], [x, 'letting the speed change in step with the slope'], [pw(x, 2), 'squaring the change'], [pw(x, 4), 'taking the power of the thickness for that of the slope'], [pw(x, 5), 'taking the power of the thickness for the volume of ice that passes']]
        : [[pw(x, 4) * pw(y, 3)], [pw(x, 4), 'counting the thickness alone'], [pw(y, 3), 'counting the slope alone'], [pw(x, 3) * pw(y, 4), 'exchanging the two powers'], [x * y, 'letting the speed change in step with both']];
    const pool = r.shuffle(W.slice(1)).slice(0, 3), pc = function (v) { return fx(100 * v, 0) + '%'; }, say = function (w) { return 'It moves at about ' + pc(w[0]) + ' of its old speed'; };
    if (!spread([W[0][0]].concat(pool.map(function (w) { return w[0]; })), 0.12)) again();
    const story = way === 0 ? 'Over some decades a glacier that is frozen to its bed ' + (x < 1 ? 'thins' : 'thickens') + ' by ' + by(x) + ', while the slope of its surface and its temperature stay the same.' : way === 1 ? 'The surface of a glacier that is frozen to its bed becomes ' + (x < 1 ? 'gentler' : 'steeper') + ': the sine of its slope ' + (x < 1 ? 'falls' : 'grows') + ' by ' + by(x) + ', while its thickness and its temperature stay the same.'
      : 'Over some decades a glacier that is frozen to its bed ' + (x < 1 ? 'thins' : 'thickens') + ' by ' + by(x) + ', and the sine of its surface slope ' + (y < 1 ? 'falls' : 'grows') + ' by ' + by(y) + '. Its temperature stays the same.';
    return mc(r, { prompt: story + ' The ice deforms by Glen\'s law with ' + tex('n = 3') + '. What happens to the speed of its surface?',
      right: say(W[0]), wrong: pool.map(say),
      hints: ['The stress at the bed grows in step with the thickness and with the sine of the slope. How does the ice answer to stress?', a12Rule + '. Which powers do ' + tex('H') + ' and ' + tex('\\sin\\alpha') + ' carry?'],
      why: 'The speed goes with ' + tex(way === 0 ? 'H^{n+1} = H^4' : way === 1 ? '(\\sin\\alpha)^n = (\\sin\\alpha)^3' : 'H^4\\,(\\sin\\alpha)^3') + ', so it changes by the factor ' + tex((way === 0 ? x + '^4' : way === 1 ? x + '^3' : x + '^4 \\times ' + y + '^3') + ' = ' + fx(W[0][0], 2)) + '. The other figures come from ' + pool.map(function (w) { return w[1] + ' (' + pc(w[0]) + ')'; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. ' + (way === 2 ? 'The thickness counts for more than the slope, because it adds to the stress and to the number of layers.' : 'The flow changes far more than the shape of the ice does.'),
      meta: { kind: kind } });
  };

  const a12Mm = 'It takes 361.8 Gt of water to raise the sea by 1 mm', a12Gt = 'one cubic kilometer of ice has a mass of 0.917 Gt';
  G['A12-03'] = function (r) {
    const kind = r.pick(['ice on land', 'ice from sea level', 'bed below the sea', 'a year of losses', 'largest rise']);
    if (kind === 'ice on land') {
      // glaciers of a mountain range are thinner than ice caps, and neither an ice cap nor an ice sheet can be thicker than its size and the strength of ice allow
      const big = r.int(0, 2) === 0, range = !big && r.int(0, 1) === 1, A = big ? r.step(0.3, 2.6, 0.1) : r.step(range ? 1000 : 400, 9000, 100), H = big ? r.step(1.1, 2.4, 0.05) : range ? r.step(60, 220, 5) : r.step(140, 460, 10), V = big ? A * H * 1e6 : A * H / 1000, m = V * 0.917, z = big ? m / 361.8 / 1000 : m / 361.8, v4 = a12Four(V), m4 = a12Four(v4 * 0.917);
      if (big ? H > 2.02 * Math.pow(A / 0.3, 0.25) : H > 2.2 * Math.pow(A * 1e6, 0.25)) again();
      a12Same(sg(m4 / 361.8 / (big ? 1000 : 1), 3), sg(z, 3));
      return num({ prompt: (big ? 'An invented ice sheet covers ' + fx(A, 1) + ' million km² with a mean thickness of ' + fx(H, 2) + ' km. Its bed lies above the sea everywhere. ' : (range ? 'The glaciers of an invented mountain range cover ' : 'The ice caps of an invented island cover ') + a12N(A) + ' km² with a mean thickness of ' + H + ' m. ') + a12Mm + ', and ' + a12Gt + '. By how much would the sea rise if all of this ice melted? Answer in ' + (big ? 'meters' : 'millimeters') + ' to three significant figures.',
        answer: z, sf: 3, unit: big ? 'm' : 'mm', hints: ['Find the volume in cubic kilometers first, then the mass.', 'Multiply the volume by 0.917 for the mass in Gt, and divide by 361.8 for millimeters.' + (big ? ' A meter is 1,000 mm.' : '')],
        why: 'The volume is ' + tex(big ? fx(A, 1) + '\\times10^6 \\times ' + fx(H, 2) + ' = ' + tsg(v4, 4) : a12M(A) + ' \\times ' + fx(H / 1000, 3).replace(/0$/, '') + ' = ' + a12F4(v4)) + ' km³ and the mass ' + tex((big ? tsg(v4, 4) : a12F4(v4)) + ' \\times 0.917 = ' + (big ? tsg(m4, 4) : a12F4(m4))) + ' Gt, so the sea rises by ' + tex('\\dfrac{' + (big ? tsg(m4, 4) : a12F4(m4)) + '}{361.8} = ' + (big ? a12M3(m4 / 361.8) : tsg(z, 3))) + ' mm' + (big ? ', or ' + sg(z, 3) + ' m' : '') + '. ' + (big ? 'The real sea would not rise by the same amount everywhere: it falls near an ice sheet that melts, because the ice no longer attracts the water, and rises more far away.' : 'All the glaciers of the world outside the two ice sheets hold about 0.3 m of sea level.'),
        meta: { kind: kind, py: big ? A + ' * ' + H + ' * 917 / 361.8' : A + ' * ' + H + ' * 0.917 / 361800' } });
    }
    if (kind === 'ice from sea level') {
      if (r.int(0, 1)) {
        const d = r.step(60, 135, 1), m = a12Four(d * 1000 * 361.8), V = d * 361.8 / 0.917 / 1000;
        a12Same(sg(m / 0.917 / 1e6, 3), sg(V, 3));
        return num({ prompt: 'Corals and drowned beaches show that at one time in ' + r.pick(['an ice age', 'the past']) + ' the sea stood ' + d + ' m lower than today. ' + a12Mm + ', and ' + a12Gt + '. Leave out that the ocean was a little smaller then. How much more ice lay on land than today? Answer in millions of cubic kilometers to three significant figures.',
          answer: V, sf: 3, unit: 'million km³', hints: ['The water that was missing from the sea lay on land as ice. How many gigatonnes is it?', 'Turn the meters into millimeters, multiply by 361.8, and divide by 0.917 to get cubic kilometers of ice.'],
          why: tex(a12M(d * 1000) + ' \\times 361.8 = ' + tsg(m, 4)) + ' Gt of water, which is ' + tex('\\dfrac{' + tsg(m, 4) + '}{0.917} = ' + tsg(V * 1e6, 3)) + ' km³ of ice, or ' + sg(V, 3) + ' million km³. ' + (d > 110 ? 'That is more than all the ice on Earth today, which lies mostly in Antarctica.' : 'All the ice on Earth today, most of it in Antarctica, comes to about 30 million km³.'),
          meta: { kind: kind, py: d + ' * 361.8 / 917' } });
      }
      const s = r.step(0.4, 1.3, 0.05), A = r.step(500, 700, 10), m = a12Four(s * 361.8), z = m / A, z0 = s * 361.8 / A;
      a12Same(sg(z, 3), sg(z0, 3));
      return num({ prompt: 'On an invented planet with an ocean like ours, melting glaciers raise the sea by ' + fx(s, 2) + ' mm a year. They cover ' + a12N(A * 1000) + ' km². ' + a12Mm + ', and 1 Gt of water is a cubic kilometer. How much do the glaciers lose in a year, averaged over their area? Answer in meters of water to three significant figures.',
        answer: z0, sf: 3, unit: a12We, hints: ['How many gigatonnes of water reach the sea in a year?', 'Spread this volume over the area of the glaciers. One cubic kilometer over 1,000 km² is one meter of water.'],
        why: tex(fx(s, 2) + ' \\times 361.8 = ' + sg(m, 4)) + ' Gt, or as many cubic kilometers of water, over ' + a12N(A * 1000) + ' km² make ' + tex('\\dfrac{' + sg(m, 4) + '}{' + a12M(A * 1000) + '} \\times 1000 = ' + sg(z0, 3)) + ' m of water. The sea is some ' + roundTo(361800 / A / 10, 0) * 10 + ' times as large as the glaciers, so meters lost on the ice are only millimeters gained at the coast.',
        meta: { kind: kind, py: s + ' * 361.8 / (' + A + ' * 1000) * 1000' } });
    }
    if (kind === 'bed below the sea') {
      const A = r.step(12, 180, 2), D = r.step(300, 1100, 20), fl = 1028 * D / 917, H = Math.round((fl + r.step(80, 900, 10)) / 10) * 10, f1 = roundTo(fl, 1), up = H - fl, V = A * (H - f1), m = a12Four(a12Four(V) * 0.917), z = A * up * 0.917 / 361.8, all = A * H * 0.917 / 361.8;
      if (H > 2600 || up < 60 || Math.abs(fl / up - 1) < 0.03) again();                         // the part that floats must not pass for the part that counts
      a12Same(sg(m / 361.8, 3), sg(z, 3));
      return num({ prompt: 'Part of an invented ice sheet, ' + a12N(A * 1000) + ' km² in area, is ' + a12N(H) + ' m thick and rests on a bed that lies ' + a12N(D) + ' m below the sea. The ice has a density of 917 kg/m³ and the seawater 1028 kg/m³. ' + a12Mm + ', and ' + a12Gt + '. By how much would the sea rise if all of this ice broke up and melted, and seawater took its place? Neglect that meltwater is a little less dense than seawater. Answer in millimeters to three significant figures.',
        answer: z, sf: 3, unit: 'mm', hints: ['Ice that floats already takes the place of its own weight of water. How thick could the ice be here and still just float?', 'Only the ice above the thickness ' + tex('\\dfrac{\\rho_\\mathrm{w}}{\\rho_\\mathrm{i}}\\,D') + ' counts, with ' + tex('D') + ' the depth of the bed. Turn its volume into a mass.'],
        why: 'Ice ' + tex('\\dfrac{1028}{917} \\times ' + a12M(D) + ' = ' + a12M(f1, 1)) + ' m thick would just float, so only ' + tex(a12M(H) + ' - ' + a12M(f1, 1) + ' = ' + a12M(H - f1, 1)) + ' m count. That is ' + tex(a12M(A * 1000) + ' \\times ' + fx((H - f1) / 1000, 4) + ' = ' + a12F4(a12Four(V))) + ' km³ or ' + tex(a12F4(a12Four(V)) + ' \\times 0.917 = ' + a12F4(m)) + ' Gt, and the sea rises by ' + tex(a12F4(m) + '/361.8 = ' + a12M3(z)) + ' mm. Counting all of the ice would give ' + a12N(Number(all.toPrecision(3)), all < 100 ? 1 : 0) + ' mm, too much, because most of it only takes the place of water.'.replace('most of it only takes', fl > 0.5 * H ? 'most of it only takes' : 'part of it only takes'),
        meta: { kind: kind, py: '(917 * ' + H + ' - 1028 * ' + D + ') * ' + A + ' / 361.8 / 1000' } });
    }
    if (kind === 'a year of losses') {
      const a = r.step(140, 480, 5), v = r.step(150, 520, 5), f = r.step(300, 2400, 50), x = a / 361.8, y = v * 0.917 / 361.8, sum = x + y;
      a12Same(fx(roundTo(x, 2) + roundTo(y, 2), 2) + fx(roundTo(v * 0.917, 1) / 361.8, 2), fx(sum, 2) + fx(y, 2));
      const rows = [['An ice sheet on land', 'loses ' + a + ' Gt of ice', a12Cell(x, 2)], ['Mountain glaciers', 'lose ' + v + ' km³ of ice', a12Cell(y, 2)], ['An ice shelf, afloat on the sea', 'breaks up: ' + a12N(f) + ' Gt of ice melt', { v: 0, dp: 2 }]];
      const mixed = r.shuffle(rows), py = mixed.map(function (w) { return w === rows[0] ? a + ' / 361.8' : w === rows[1] ? v + ' * 917 / 361800' : '0 * ' + f; });
      return tb({ prompt: 'The table lists the ice that was lost in one year, with figures made up for this problem. ' + a12Mm + ', and ' + a12Gt + '. Neglect that meltwater is a little less dense than seawater. Fill in by how much each loss raises the sea, and the sum, in millimeters to two decimal places.',
        header: ['Ice', 'What happens', 'Rise of the sea (mm)'], rows: mixed.concat([['All together', '', a12Cell(sum, 2, 0.01)]]),
        hints: ['Before you compute, ask of each: was this ice already in the sea?', 'Divide the mass in Gt by 361.8. A volume of ice has to be turned into a mass first.'],
        why: 'The ice sheet adds ' + tex(a + '/361.8 = ' + fx(x, 2)) + ' mm. The glaciers lose ' + tex(v + ' \\times 0.917 = ' + fx(v * 0.917, 1)) + ' Gt, which add ' + tex(fx(v * 0.917, 1) + '/361.8 = ' + fx(y, 2)) + ' mm. The ice shelf adds nothing, large as it is, because it floated and already took the place of its own weight of water. The sum is ' + tex(fx(x, 2) + ' + ' + fx(y, 2) + ' = ' + fx(sum, 2)) + ' mm. A shelf matters in another way: without it the ice on land behind it can flow faster into the sea.',
        meta: { kind: kind, py: '[' + py.join(', ') + ', (' + a + ' + ' + v + ' * 0.917) / 361.8]' } });
    }
    // an ice cap, glaciers with their loss in km³, thick ice on a bed below the sea, each the largest in a third of the draws, and a floating shelf that never counts
    const top = r.int(0, 2), one = function () {
      const g = r.step(200, 620, 10), v = r.step(200, 680, 10), D = r.step(200, 900, 50), A = r.step(700, 2400, 50), fl = roundTo(1028 * D / 917, 0), H = Math.ceil(fl / 10) * 10 + r.step(10, 500, 10), gt = Number((A * (H - fl) / 1000 * 0.917).toPrecision(3)), M = [g, roundTo(v * 0.917, 1), gt], mass = A * H / 1000 * 0.917;
      return M.some(function (m, i) { return i !== top && m > 0.88 * M[top]; }) || gt < 15 || mass < 1.15 * Math.max(M[0], M[1]) ? null : { g: g, v: v, D: D, A: A, fl: fl, H: H, gt: gt, M: M, mass: mass };
    };
    let q = null; for (let n = 0; n < 60 && !q; n++) q = one();
    if (!q) again();
    const g = q.g, v = q.v, D = q.D, A = q.A, fl = q.fl, H = q.H, gt = q.gt, M = q.M, mass = q.mass, f = r.step(900, 2800, 100);
    const T = ['An ice cap on land loses ' + g + ' Gt of ice', 'Glaciers on land lose ' + v + ' km³ of ice', 'Ice ' + a12N(H) + ' m thick on a bed ' + D + ' m below the sea breaks up and melts over ' + a12N(A) + ' km²', 'An ice shelf that floats on the sea melts: ' + a12N(f) + ' Gt of ice'];
    return mc(r, { prompt: 'Four events are described, with figures made up for this problem. ' + a12Mm + ', ' + a12Gt + ', and the densities of ice and seawater are 917 and 1028 kg/m³. Neglect that meltwater is a little less dense than seawater. Which event raises the sea most?',
      right: T[top], wrong: T.filter(function (_, i) { return i !== top; }),
      hints: ['What counts is not how much ice there is but how much of it does not float already.', 'Ice on a bed below the sea counts only as far as it is thicker than ' + tex('\\dfrac{1028}{917}') + ' times the depth of the bed. Compare the masses that are left.'],
      why: 'The floating shelf adds nothing. Of the ice on the bed below the sea ' + tex('\\dfrac{1028}{917} \\times ' + D + ' = ' + a12M(fl)) + ' m would float, so only the top ' + (H - fl) + ' m count: ' + tex(a12M(A) + ' \\times ' + fx((H - fl) / 1000, 3) + ' \\times 0.917 = ' + a12M(gt, gt < 100 ? 1 : 0)) + ' Gt out of ' + a12N(Number(mass.toPrecision(3))) + ' Gt. The glaciers lose ' + tex(v + ' \\times 0.917 = ' + fx(M[1], 1)) + ' Gt and the ice cap ' + g + ' Gt. The largest rise is ' + tex(a12M(M[top], top === 1 || M[top] < 100 ? 1 : 0) + '/361.8 = ' + fx(M[top] / 361.8, 2)) + ' mm.',
      meta: { kind: kind } });
  };

  // isotopes in ice: the name of the value, today's value at the site, how much lower it is in ice-age ice, the slope in ‰ per °C, how much richer the ice-age sea was; decimals of the values; the mean temperature that goes with a value today in Greenland (Johnsen and others 1989) and in East Antarctica (Lorius and Merlivat 1977, set to Dome C)
  const a12Iso = [{ s: tex('\\delta^{18}\\mathrm{O}'), now: [-37, -31, 0.1], less: [4.6, 8.4, 0.1], slope: [0.6, 0.75, 0.01], sea: [0.9, 1.1, 0.05], dp: 1, sd: 2, site: 'northern', T: function (d) { return (d + 13.7) / 0.67; } }, { s: tex('\\delta\\mathrm{D}'), now: [-420, -380, 1], less: [38, 58, 1], slope: [5.8, 6.6, 0.1], sea: [7, 9, 0.5], dp: 0, sd: 1, site: 'southern', T: function (d) { return -54.5 + (d + 396) / 6.04; } }];
  const a12Per = '‰ for each degree';
  G['A12-06'] = function (r) {
    const kind = r.pick(['colder than today', 'the sea counts too', 'abrupt warming', 'three samples', 'cooled most']);
    const q = r.pick(a12Iso), now = r.step.apply(null, q.now), less = r.step.apply(null, q.less), old = roundTo(now - less, 1), k = r.step.apply(null, q.slope), P = function (x) { return a12N(x, q.dp); }, core = 'An invented ice core from a ' + q.site + ' ice sheet has ' + q.s + ' = ', diff = tex(P(old).replace('−', '-') + ' - (' + P(now).replace('−', '-') + ') = -' + fx(less, q.dp));
    if (kind === 'colder than today') {
      if (r.int(0, 2)) {
        const T = less / k;
        return num({ prompt: core + P(now) + '‰ in the snow of today and ' + P(old) + '‰ in ice from the last ice age. Snow that falls today over this ice sheet has a value lower by ' + fx(k, q.sd) + a12Per + ' that a place is colder. Suppose that the same slope held in the past, and leave out all other causes. How much colder was the site in the ice age? Answer in °C, as a positive number to one decimal place.',
          answer: T, dp: 1, tol: 0.1, unit: '°C', hints: ['Colder air has lost more of its heavy water on the way, so its snow is lighter. By how much does the value differ?', 'Divide the difference by the slope.'],
          why: 'The difference is ' + diff + '‰, and ' + tex(fx(less, q.dp) + '/' + fx(k, q.sd) + ' = ' + fx(T, 1)) + ' °C. The slope is the weak point of this sum: it comes from places that differ today, and at one place over time it can be another.',
          meta: { kind: kind, py: '((' + now + ') - (' + old + ')) / ' + k } });
      }
      const T0 = Math.round(q.T(now)) + r.int(-1, 1), T = T0 - less / k, c = roundTo(less / k, 1);
      a12Same(fx(T0 - c, 1), fx(T, 1));
      return num({ prompt: core + P(now) + '‰ in the snow of today, when the mean temperature of the site is ' + a12N(T0) + ' °C. In ice from the last ice age the value is ' + P(old) + '‰. Take a slope of ' + fx(k, q.sd) + a12Per + ', and leave out all other causes. What was the mean temperature of the site in the ice age? Answer in °C to one decimal place, with a minus sign.',
        answer: T, dp: 1, tol: 0.1, unit: '°C', hints: ['Find the change of temperature first. Lower values mean colder snow.', 'Divide the difference of the two values by the slope, and take the result away from the temperature of today.'],
        why: 'The difference is ' + diff + '‰, so the site was ' + tex(fx(less, q.dp) + '/' + fx(k, q.sd) + ' = ' + fx(c, 1)) + ' °C colder, at ' + tex(T0 + ' - ' + fx(c, 1) + ' = ' + fx(T, 1)) + ' °C. Part of a change like this can also come from the ice sheet itself, whose surface may have stood higher or lower.',
        meta: { kind: kind, py: '(' + T0 + ') + ((' + old + ') - (' + now + ')) / ' + k } });
    }
    if (kind === 'the sea counts too') {
      const sea = r.step.apply(null, q.sea), T = (less + sea) / k, sd = q.dp ? 2 : 1;
      const m = roundTo(less + sea, 2), ms = String(m), plain = roundTo(less / k, 1);
      return num({ prompt: core + P(now) + '‰ in the snow of today and ' + P(old) + '‰ in ice from the last ice age. The ice sheets of that time held light water, so the sea, and with it all vapor and snow, was richer in the heavy isotope by ' + fx(sea, sd) + '‰ than today. At this site the value falls by ' + fx(k, q.sd) + a12Per + ' of cooling. How much colder was the site in the ice age? Answer in °C, as a positive number to one decimal place.',
        answer: T, dp: 1, tol: 0.1, unit: '°C', hints: ['Without any cooling, would the ice-age snow have had a higher or a lower value than the snow of today?', 'The cooling had to make up for the richer sea as well. Add the two before you divide by the slope.'],
        why: 'With the sea of that time and the temperature of today the snow would have had ' + tex(P(now).replace('−', '-') + ' + ' + fx(sea, sd) + ' = ' + a12M(roundTo(now + sea, 2), sd)) + '‰. The ice lies ' + tex(fx(less, q.dp) + ' + ' + fx(sea, sd) + ' = ' + ms) + '‰ below that, so the site was ' + tex(ms + '/' + fx(k, q.sd) + ' = ' + fx(T, 1)) + ' °C colder. Without the correction the result would be ' + fx(plain, 1) + ' °C.',
        meta: { kind: kind, py: '((' + now + ' + ' + sea + ') - (' + old + ')) / ' + k } });
    }
    if (kind === 'abrupt warming') {
      if (r.int(0, 1)) {
        const l = r.step(5.4, 8, 0.1), dT = r.step(15, 22, 0.5), j = r.step(2.4, 4.6, 0.1), s = roundTo(l / dT, 4), T = j * dT / l;
        if (T > 16 || Math.abs(T - l) < 0.16 || Math.abs(roundTo(j / roundTo(l / dT, 2), 1) - T) > 0.095) again(); // a slope rounded to 0.34 must still lead to the answer
        a12Same(fx(j / s, 1), fx(T, 1));
        return num({ prompt: 'In an invented ice core from a northern ice sheet, ice from the coldest part of the ice age is ' + fx(l, 1) + '‰ lower in ' + a12Iso[0].s + ' than the snow of today. The temperature measured down the borehole still remembers that time, and it shows that the site was ' + fx(dT, 1) + ' °C colder. In another part of the core ' + a12Iso[0].s + ' jumps up by ' + fx(j, 1) + '‰ within a few decades. How large was this warming, by the slope that the borehole gives? Answer in °C to one decimal place.',
          answer: T, dp: 1, tol: 0.1, unit: '°C', hints: ['The ice age gives one pair of numbers that belong together, a change of the isotopes and a change of temperature.', 'Find the slope in ‰ for each degree from that pair, then divide the jump by it.'],
          why: 'The slope is ' + tex(fx(l, 1) + '/' + fx(dT, 1) + ' = ' + fx(s, 4)) + '‰ for each degree, and ' + tex(fx(j, 1) + '/' + fx(s, 4) + ' = ' + fx(T, 1)) + ' °C. Places in Greenland today differ by about 0.67‰ for each degree, and that slope would give only ' + fx(j / 0.67, 1) + ' °C. In the ice age little snow fell in winter, so the ice tells mostly of the summers and shows too little of the cold.',
          meta: { kind: kind, py: j + ' / ' + l + ' * ' + dT } });
      }
      const j = r.step(2.4, 4.6, 0.1), kt = r.step(0.3, 0.42, 0.01), th = r.step(1.5, 4.5, 0.5), n = r.step(20, 60, 2), L = roundTo(th * n / 100, 2), yr = L * 100 / th, T = j / kt, R = T / yr * 10, t2 = roundTo(T, 2);
      if (Math.abs(yr - Math.round(yr)) > 1e-6 || R < 1.2 || R > 5 || Math.abs(R - j) < 0.16) again();
      a12Same(fx(t2 / yr * 10, 1), fx(R, 1));
      return num({ prompt: 'In an invented ice core from a northern ice sheet ' + a12Iso[0].s + ' rises by ' + fx(j, 1) + '‰ over ' + fx(L, 2) + ' m of ice, at the end of a cold spell. The yearly layers are ' + fx(th, 1) + ' cm thick there. For this core a change of ' + fx(kt, 2) + '‰ stands for 1 °C. How fast did the site warm? Answer in °C for each ten years, to one decimal place.',
        answer: R, dp: 1, tol: 0.1, unit: '°C', hints: ['Two questions hide in this one: how large was the warming, and how many years did it take?', 'Divide the rise by the slope, and the length of ice by the thickness of a year.'],
        why: 'The warming was ' + tex(fx(j, 1) + '/' + fx(kt, 2) + ' = ' + fx(t2, 2)) + ' °C, and it took ' + tex(fx(100 * L, 1).replace(/\.0$/, '') + '/' + fx(th, 1) + ' = ' + Math.round(yr)) + ' years. So the site warmed by ' + tex('\\dfrac{' + fx(t2, 2) + '}{' + Math.round(yr) + '} \\times 10 = ' + fx(R, 1)) + ' °C in ten years. The whole Earth has lately warmed by about 0.2 °C in ten years. Jumps like this one were changes of a region, not of the globe.',
        meta: { kind: kind, py: j + ' / ' + kt + ' / (' + L + ' / (' + th + ' / 100) / 10)' } });
    }
    if (kind === 'three samples') {
      // in the warm period the sea stood some 7 m higher, which is worth 0.5‰
      const n0 = r.step(-400, -385, 1), s = r.step(5.8, 6.6, 0.1), W = [['Warm period, 125,000 years old', n0 + r.step(14, 26, 1), -0.5], ['Ice age, 60,000 years old', n0 - r.step(26, 38, 1), r.step(4, 6, 0.5)], ['Coldest part of the ice age, 22,000 years old', n0 - r.step(42, 56, 1), r.step(7.5, 8.5, 0.5)]].map(function (w) { return { n: w[0], d: w[1], sea: w[2], raw: (w[1] - n0) / s, fix: (w[1] - n0 - w[2]) / s }; });
      if (fx(W[0].raw, 1) === fx(W[0].fix, 1)) again();                                          // the closing sentence says that taking the sea out changes it
      const sg1 = function (x, d) { return (x > 0 ? '+' : '') + a12N(x, d); };
      return tb({ prompt: 'In an invented ice core from a southern ice sheet the snow of today has ' + a12Iso[1].s + ' = ' + a12N(n0) + '‰. The table gives the values of three older samples and how much richer or poorer in the heavy isotope the sea was at each time than it is today. The slope at this site is ' + fx(s, 1) + a12Per + '. Fill in how much warmer or colder than today the site was, first straight from the ice, then with the change of the sea taken out. Answer in °C to one decimal place, with a minus sign for colder.',
        header: ['Sample', a12Iso[1].s + ' of the ice (‰)', 'Sea, compared with today (‰)', 'Straight from the ice (°C)', 'Sea taken out (°C)'],
        rows: W.map(function (w) { return [w.n, a12N(w.d), sg1(w.sea, 1), a12Cell(w.raw, 1), a12Cell(w.fix, 1)]; }),
        hints: ['Take the value of today away from each sample, and divide by the slope.', 'Snow carries the change of the sea with it. Take that change away from the difference before you divide.'],
        why: W.map(function (w) { return w.n + ': ' + tex('\\dfrac{' + a12M(w.d) + ' - (' + a12M(n0) + ')}{' + fx(s, 1) + '} = ' + a12M(w.raw, 1)) + ' and ' + tex('\\dfrac{' + a12M(w.d - n0) + ' - ' + a12P(w.sea, 1) + '}{' + fx(s, 1) + '} = ' + a12M(w.fix, 1)) + ' °C. '; }).join('') + 'Taking the sea out makes the ice age colder and the warm period warmer.',
        meta: { kind: kind, py: '[v for d, w in ((' + W.map(function (w) { return w.d + ', ' + w.sea; }).join('), (') + ')) for v in ((d + ' + -n0 + ') / ' + s + ', (d + ' + -n0 + ' - w) / ' + s + ')]' } });
    }
    // two sites with each isotope; the shortcuts are the largest change and the gentlest slope as bare numbers
    const cool = function (x) { return x.l / x.k; }, C = a12Clear(r, function (i) {
      const p = a12Iso[i < 2 ? 0 : 1];
      for (;;) { const x = i < 2 ? { p: p, l: r.step(2.8, 8.8, 0.1), k: r.step(0.3, 0.8, 0.01) } : { p: p, l: r.step(38, 70, 1), k: r.step(4.2, 7.4, 0.1) }; if (cool(x) > 6 && cool(x) < 17) return x; }
    }, cool, 0.86, [function (x) { return x.l; }, function (x) { return -x.k; }]), Q = C.Q;
    const say = function (x) { return x.p.s + ' lower by ' + fx(x.l, x.p.dp) + '‰, slope ' + fx(x.k, x.p.sd) + a12Per; };
    return mc(r, { prompt: 'Four invented ice cores each give the change of an isotope value from the present to the last ice age, already corrected for the sea, and a slope that was found for that site and that isotope. Which site cooled the most?',
      right: say(Q[0]), wrong: Q.slice(1).map(say),
      hints: ['A change in ' + a12Iso[1].s + ' and one in ' + a12Iso[0].s + ' cannot be compared as they stand. Turn each into degrees.', 'The cooling is the change divided by the slope.'],
      why: 'The coolings are ' + Q.map(function (x, i) { return (i === 3 ? 'and ' : '') + tex(fx(x.l, x.p.dp) + '/' + fx(x.k, x.p.sd) + ' = ' + fx(cool(x), 1)); }).join(', ') + ' °C. The same cooling changes ' + a12Iso[1].s + ' about eight times as much as ' + a12Iso[0].s + ', so neither the largest change nor the gentlest slope settles it.',
      meta: { kind: kind } });
  };
