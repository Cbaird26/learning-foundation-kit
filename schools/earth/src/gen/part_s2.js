  // ---------------------------------------------------------------------------------------------------------------------
  // S2, petrology: the lever rule and a eutectic, trace elements in melting and in crystallization
  // ---------------------------------------------------------------------------------------------------------------------
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const s2Chain = function (shown, exact) { if (shown !== exact) again(); };
  const s2N = function (x) { return x.toLocaleString('en-US'); };                              // 1,274 in text
  const s2M = function (x) { return s2N(x).replace(/,/g, '{,}'); };                            // 1{,}274 inside math
  const s2And = function (list) { return list.join(', ').replace(/, ([^,]*)$/, ' and $1'); };
  const s2Whole = function (v) { return { v: v, dp: 0, tol: v >= 100 ? fair(v, 0) : 0.5 }; };  // a blank to the nearest whole number
  const s2Edge = function (x) { return Math.abs(x - Math.floor(x) - 0.5) < 0.15; };             // so near a half that rounding along the way could tip it
  // two minerals with a eutectic: [P, Q, percent of Q in the eutectic, its temperature]; the first pair is real and simplified, the others are invented
  const s2Pair = function (r) {
    if (r.int(0, 2)) return { p: 'diopside', q: 'anorthite', e: 42, t: 1274, rock: 'An invented rock', text: 'On a simplified diagram of the two minerals the eutectic lies at 42% anorthite and 1,274 °C. ' };
    const e = r.pick([28, 32, 36, 55, 60, 64, 68, 72]), t = 10 * r.int(98, 132);
    return { p: 'mineral P', q: 'mineral Q', e: e, t: t, rock: 'A rock', text: 'On the diagram of these two invented minerals the eutectic lies at ' + e + '% Q and ' + s2N(t) + ' °C. ' };
  };
  const s2Cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  // solid solutions, percent by weight of the component that melts last: [temperature in °C, liquidus, solidus]
  const s2Loops = [['a plagioclase', 'anorthite', [[1300, 14, 51], [1340, 21, 59], [1390, 32, 69], [1400, 35, 71], [1420, 40, 75], [1450, 50, 80], [1460, 54, 82], [1480, 62, 86], [1500, 71, 90]]],
    ['an olivine', 'forsterite', [[1480, 22, 51], [1540, 29, 60], [1600, 37, 68], [1630, 42, 72], [1660, 47, 76], [1690, 52, 79], [1720, 58, 83], [1750, 64, 86], [1780, 71, 89]]]];

  G['S2-03'] = function (r) {
    const kind = r.pick(['melt at the eutectic', 'liquid beside crystals', 'solid solution', 'cooling steps', 'what is left']);
    if (kind === 'melt at the eutectic') {
      const s = s2Pair(r), low = r.int(0, 1) === 1, x = low ? r.int(8, s.e - 6) : r.int(s.e + 6, 92), f = low ? 100 * x / s.e : 100 * (100 - x) / (100 - s.e), first = low ? s.q : s.p, rest = low ? s.p : s.q;
      if (f < 14 || f > 93) again();
      return num({ prompt: s.rock + ' consists of ' + (100 - x) + '% ' + s.p + ' and ' + x + '% ' + s.q + ' by weight. ' + s.text + 'The rock is heated slowly. What percentage of it can melt before the temperature climbs above the eutectic? Answer to the nearest percent.',
        answer: f, dp: 0, unit: '%', hints: ['While crystals of both minerals are left, the melt has the composition of the eutectic, whatever the rock is made of. Which mineral is used up first?', 'At that moment all of that mineral is in the melt. Divide its share of the rock by its share of the melt.'],
        why: 'The first melt holds ' + s.e + '% ' + s.q + ' and ' + (100 - s.e) + '% ' + s.p + '. The rock has less ' + first + ' than that, so ' + first + ' runs out first, when the melt makes up ' + tex('\\dfrac{' + (low ? x : 100 - x) + '}{' + (low ? s.e : 100 - s.e) + '} = ' + fx(f, 0) + '\\%') + ' of the mass. What is left is pure ' + rest + ', which melts only as the temperature climbs.',
        meta: { kind: kind, py: '100 * min(' + x + ' / ' + s.e + ', (100 - ' + x + ') / (100 - ' + s.e + '))' } });
    }
    if (kind === 'liquid beside crystals') {
      const s = s2Pair(r), right = r.int(0, 1) === 1, x = right ? r.int(Math.min(90, s.e + 12), 92) : r.int(8, Math.max(9, s.e - 10)), c = r.int(8, 62), liq = right ? 100 * (x - c) / (100 - c) : 100 * x / (100 - c), solid = right ? s.q : s.p;
      if (right ? liq < s.e + 3 : liq > s.e - 3) again();
      return num({ prompt: 'A melt of ' + (100 - x) + '% ' + s.p + ' and ' + x + '% ' + s.q + ' by weight cools slowly. ' + s.text + 'The first crystals are pure ' + solid + ', and they stay in the melt. How much ' + s.q + ' does the liquid hold when ' + c + '% of the mass has crystallized? Answer in percent by weight, to one decimal place.',
        answer: liq, dp: 1, unit: '%', hints: ['Take 100 g of the melt and follow one mineral, ' + s.q + '. How much of it is in the crystals, and how much is left in the liquid?', 'Divide what is left of it in the liquid by the mass of the liquid, not by the mass of the whole.'],
        why: 'Of 100 g, ' + c + ' g are crystals and ' + (100 - c) + ' g are liquid. ' + (right ? 'The crystals hold ' + c + ' g of ' + s.q + ', so the liquid holds ' + tex('\\dfrac{' + x + ' - ' + c + '}{' + (100 - c) + '} = ' + fx(liq, 1) + '\\%') : 'The crystals hold no ' + s.q + ', so all ' + x + ' g of it are in the liquid: ' + tex('\\dfrac{' + x + '}{' + (100 - c) + '} = ' + fx(liq, 1) + '\\%')) +
          '. The liquid is on its way to the ' + s.e + '% of the eutectic, and ' + (right ? s.p : s.q) + ' begins to crystallize when it gets there.',
        meta: { kind: kind, py: right ? '100 - 100 * (100 - ' + x + ') / (100 - ' + c + ')' : '100 * ' + x + ' / (100 - ' + c + ')' } });
    }
    if (kind === 'solid solution') {
      const q = r.pick(s2Loops), p = r.pick(q[2]), x = r.int(p[1] + 5, p[2] - 5), crystals = r.int(0, 1) === 1, span = p[2] - p[1], v = 100 * (crystals ? x - p[1] : p[2] - x) / span;
      if (v < 12 || v > 88 || Math.abs(v - 50) < 3) again();
      return num({ prompt: 'A melt with the composition of ' + q[0] + ', ' + x + '% ' + q[1] + ' by weight, has cooled slowly to ' + s2N(p[0]) + ' °C. On a simplified diagram the liquidus at that temperature lies at ' + p[1] + '% ' + q[1] + ' and the solidus at ' + p[2] + '%. What percentage of the mass is ' + (crystals ? 'crystals' : 'still liquid') + '? Answer to the nearest percent.',
        answer: v, dp: 0, unit: '%', hints: ['The line between the liquidus and the solidus is a lever, and the composition of the whole is the point on which it rests. Which end is closer?', 'The share of ' + (crystals ? 'crystals is the arm on the side of the liquid' : 'liquid is the arm on the side of the crystals') + ', divided by the whole line.'],
        why: 'The line runs from ' + p[1] + '% to ' + p[2] + '%, and the whole holds ' + x + '%. The ' + (crystals ? 'crystals' : 'liquid') + ' make up '.replace('make', crystals ? 'make' : 'makes') + tex('\\dfrac{' + (crystals ? x + ' - ' + p[1] : p[2] + ' - ' + x) + '}{' + p[2] + ' - ' + p[1] + '} = ' + fx(v, 0) + '\\%') + ' of the mass. The other arm of the lever gives ' + fx(100 - v, 0) + '%, the share of the ' + (crystals ? 'liquid' : 'crystals') + '. The composition of the whole always lies closer to the part that there is more of.',
        meta: { kind: kind, py: '100 - 100 * ' + (crystals ? '(' + p[2] + ' - ' + x + ')' : '(' + x + ' - ' + p[1] + ')') + ' / ' + span } });
    }
    if (kind === 'cooling steps') {
      // a straight liquidus whose readings come out whole: k percent for every 20 degrees, from the eutectic up to a pure mineral
      const k = r.pick([2, 3, 4, 5]), n = r.int(10, 18), right = r.int(0, 1) === 1, far = k * n, e = right ? 100 - far : far, te = 20 * r.int(50, 64), tm = te + 20 * n;
      if (far < 34 || far > 74) again();
      const away = r.int(Math.round(0.45 * far), Math.round(0.78 * far)), x = right ? e + away : e - away, top = Math.floor((away - 2) / k), j1 = r.int(Math.ceil(top / 2) + 1, top), j2 = r.int(1, j1 - 1);
      if (j1 - j2 < 2 || away < 14) again();
      const steps = [j1, j2, 0].map(function (j) { const y = right ? e + k * j : e - k * j; return { t: te + 20 * j, y: y, l: right ? 100 * (100 - x) / (100 - y) : 100 * x / y }; }), pure = right ? 'Q' : 'P';
      return tb({ prompt: 'In an invented system of two minerals, pure ' + pure + ' melts at ' + s2N(tm) + ' °C. From there the liquidus runs as a straight line down to the eutectic, at ' + e + '% Q and ' + s2N(te) + ' °C. A melt with ' + x + '% Q by weight cools slowly. The crystals that form are pure ' + pure + ', and they stay in the melt. Fill in the composition of the liquid and the share of the mass that is still liquid, in percent to one decimal place.',
        header: ['Temperature (°C)', 'Q in the liquid (%)', 'Still liquid (%)'],
        rows: steps.map(function (s, i) { return [s2N(s.t) + (i === 2 ? ', the eutectic just reached' : ''), { v: s.y, dp: 1 }, { v: s.l, dp: 1, tol: fair(s.l, 1) }]; }),
        hints: ['First read the liquidus: how much does the composition of the liquid change along this line for each degree?', 'Then use the lever between the liquid and crystals of pure ' + pure + (right ? ' (100% Q).' : ' (0% Q).')],
        why: 'Along the liquidus the liquid changes by ' + tex(far + '/' + s2M(tm - te) + ' = ' + fx(far / (tm - te), 2)) + '% Q for each degree, so at ' + s2N(steps[0].t) + ' °C it holds ' + tex(e + (right ? ' + ' : ' - ') + fx(far / (tm - te), 2) + ' \\times ' + (steps[0].t - te) + ' = ' + steps[0].y) + '% Q and at ' + s2N(steps[1].t) + ' °C ' + steps[1].y + '%. The lever gives ' +
          s2And(steps.map(function (s) { return tex(right ? '\\dfrac{100 - ' + x + '}{100 - ' + s.y + '} = ' + fx(s.l, 1) + '\\%' : '\\dfrac{' + x + '}{' + s.y + '} = ' + fx(s.l, 1) + '\\%'); })) + ' liquid. The last ' + fx(steps[2].l, 0) + '% crystallizes at the eutectic as a mixture of both minerals.',
        meta: { kind: kind, py: '[' + steps.map(function (s) { const y = '(' + (right ? 100 : 0) + ' + (' + e + ' - ' + (right ? 100 : 0) + ') * (' + tm + ' - ' + s.t + ') / (' + tm + ' - ' + te + '))'; return y + ', 100 * (' + x + ' - ' + (right ? 100 : 0) + ') / (' + y + ' - ' + (right ? 100 : 0) + ')'; }).join(', ') + ']' } });
    }
    // two draws in five lie between the eutectic and one half: there the more abundant mineral is the one that runs out
    const s = s2Pair(r), trap = r.int(0, 4) < 2 && Math.abs(s.e - 50) > 5, x = trap ? (s.e < 50 ? r.int(s.e + 2, 48) : r.int(52, s.e - 2)) : r.int(0, 1) ? r.int(10, s.e - 5) : r.int(s.e + 5, 90), left = x > s.e ? s.q : s.p, gone = x > s.e ? s.p : s.q;
    const say = function (m, c) { return 'Crystals of ' + m + ' in a liquid with ' + c + '% ' + s.q; };
    return mc(r, { prompt: s.rock + ' consists of ' + (100 - x) + '% ' + s.p + ' and ' + x + '% ' + s.q + ' by weight. ' + s.text + 'The rock is heated slowly, and the temperature has just begun to climb above ' + s2N(s.t) + ' °C. What does the rock consist of now?',
      right: say(left, s.e), wrong: [say(gone, s.e), say(left, x), say(gone, x)],
      hints: ['What composition does the first melt have, and how long does it keep it?', 'The temperature can climb only after one of the two minerals is used up. Compare the rock with the eutectic to see which one.'],
      why: 'Both minerals melt together in the proportions of the eutectic, ' + (100 - s.e) + '% ' + s.p + ' and ' + s.e + '% ' + s.q + '. The rock has more ' + left + ' than that, so ' + gone + ' runs out first' + (x !== 50 && (x > s.e) === (x < 50) ? ', although there was more of it in the rock' : '') + '. The melt takes on the composition of the rock, ' + x + '% ' + s.q + ', only when the last crystal has melted.',
      meta: { kind: kind } });
  };

  // mantle rock: [element, ppm in the rock, decimals, bulk D, decimals]
  const s2Mantle = [['lanthanum', [0.4, 0.7, 0.01], 2, [0.008, 0.02, 0.001], 3], ['neodymium', [0.9, 1.3, 0.01], 2, [0.02, 0.05, 0.005], 3], ['zirconium', [7.5, 11.5, 0.1], 1, [0.02, 0.06, 0.005], 3], ['strontium', [14, 21, 0.5], 1, [0.015, 0.04, 0.005], 3], ['ytterbium', [0.38, 0.48, 0.01], 2, [0.08, 0.2, 0.01], 2]];
  // magmas that crystallize: [what grows, an element the crystals take, ppm, D, an element they refuse, ppm, D, the shares of liquid left]
  const s2Series = [['Olivine and a little pyroxene', 'nickel', [180, 320, 10], [3, 5.5, 0.5], 'zirconium', [60, 140, 2], [0.02, 0.08, 0.01], [[90, 80, 70], [95, 85, 75], [92, 84, 72]]],
    ['Crystals that are mostly plagioclase', 'strontium', [320, 560, 10], [1.5, 2.2, 0.1], 'rubidium', [14, 60, 1], [0.03, 0.1, 0.01], [[80, 60, 40], [75, 50, 30], [70, 50, 35]]]];

  G['S2-05'] = function (r) {
    const kind = r.pick(['batch melt', 'degree of melting', 'cooling magma', 'share crystallized', 'two lavas']);
    const batch = tex('\\dfrac{C_l}{C_0} = \\dfrac{1}{D + F(1 - D)}'), ray = tex('\\dfrac{C_l}{C_0} = F^{D - 1}');
    if (kind === 'batch melt') {
      const ni = r.int(0, 5) === 0, q = ni ? ['nickel', [1850, 2100, 10], 0, [6, 10, 0.5], 1] : r.pick(s2Mantle), c0 = r.step.apply(null, q[1]), D = r.step.apply(null, q[3]), F = r.int(2, 20), den = D + F / 100 * (1 - D), c = c0 / den, d = fx(D, q[4]);
      s2Chain(sg(c0 / Number(sg(den, 4)), 3), sg(c, 3));
      return num({ prompt: 'Mantle rock under an invented ' + r.pick(['ridge', 'island', 'rift']) + ' holds ' + (ni ? s2N(c0) : fx(c0, q[2])) + ' ppm of ' + q[0] + '. Part of the rock melts, ' + F + '% of it, and the melt stays in equilibrium with the crystals until it leaves (batch melting). For the rock as a whole the distribution coefficient of ' + q[0] + ', crystals over melt, is ' + tex('D = ' + d) + '. How much ' + q[0] + ' does the melt hold? Answer in ppm, to three significant figures.',
        answer: c, sf: 3, unit: 'ppm', hints: [ni ? 'With ' + tex('D') + ' above 1 the crystals keep more than their share. Will the melt hold more or less than the rock?' : 'With ' + tex('D') + ' far below 1 the element prefers the melt. Will the melt hold more or less than the rock?', batch + ', with ' + tex('F') + ' as a fraction.'],
        why: tex('C_l = \\dfrac{' + (ni ? s2M(c0) : fx(c0, q[2])) + '}{' + d + ' + ' + fx(F / 100, 2) + (D > 1 ? ' \\times (1 - ' + d + ')' : ' \\times ' + fx(1 - D, q[4])) + '} = \\dfrac{' + (ni ? s2M(c0) : fx(c0, q[2])) + '}{' + sg(den, 4) + '} = ' + sg(c, 3)) + ' ppm. ' + (ni ? 'The melt gets only ' + fx(100 / den, 0) + '% of the concentration in the rock, because olivine holds on to nickel.' : 'That is ' + sg(1 / den, 2) + ' times as much as in the rock. ' + (F <= 8 ? 'A small melt is rich in the elements that crystals refuse.' : 'A smaller melt would be richer still.')),
        meta: { kind: kind, py: c0 + ' / (' + D + ' * (1 - ' + F + ' / 100) + ' + F + ' / 100)' } });
    }
    if (kind === 'degree of melting') {
      const q = r.pick(s2Mantle), c0 = r.step.apply(null, q[1]), D = r.step.apply(null, q[3]), goal = r.step(0.02, 0.2, 0.001), c = Number((c0 / (D + goal * (1 - D))).toPrecision(3)), F = (c0 / c - D) / (1 - D), d = fx(D, q[4]), up = roundTo(c0 / c, 4), F4 = roundTo((up - D) / (1 - D), 4);
      if (F < 0.015) again();
      s2Chain(fx(100 * F4, 1), fx(100 * F, 1));
      return num({ prompt: r.pick(['A basalt from an invented seamount', 'A basalt from an invented island', 'A fresh lava from an invented rift']) + ' holds ' + sg(c, 3) + ' ppm of ' + q[0] + '. It formed by batch melting of mantle rock with ' + fx(c0, q[2]) + ' ppm, and nothing has crystallized from it since. For the rock as a whole the distribution coefficient of ' + q[0] + ', crystals over melt, is ' + tex('D = ' + d) + '. What percentage of the rock melted? Answer to one decimal place.',
        answer: 100 * F, dp: 1, unit: '%', hints: ['The element became more concentrated in the melt. By what factor?', 'Turn ' + batch + ' upside down and solve it for ' + tex('F') + '.'],
        why: tex('D + F(1 - D) = \\dfrac{C_0}{C_l} = \\dfrac{' + fx(c0, q[2]) + '}{' + sg(c, 3) + '} = ' + fx(c0 / c, 4)) + ', so ' + tex('F = \\dfrac{' + fx(up, 4) + ' - ' + d + '}{' + fx(1 - D, q[4]) + '} = ' + fx(F4, 4)) + ', or ' + fx(100 * F, 1) + '%. Leaving out ' + tex('D') + ' would give ' + fx(100 * c0 / c, 1) + '%, too much, because part of the ' + q[0] + ' stayed in the crystals.',
        meta: { kind: kind, py: '100 * earth.solve(lambda F: ' + c0 + ' / (' + D + ' + F * (1 - ' + D + ')) - ' + c + ', 1e-9, 1)' } });
    }
    if (kind === 'cooling magma') {
      const q = r.pick(s2Series), a0 = r.step.apply(null, q[2]), Da = r.step.apply(null, q[3]), b0 = r.step.apply(null, q[5]), Db = r.step.apply(null, q[6]), left = r.pick(q[7]);
      const a = left.map(function (f) { return a0 * Math.pow(f / 100, Da - 1); }), b = left.map(function (f) { return b0 * Math.pow(f / 100, Db - 1); });
      if (a.concat(b).some(function (v) { return v < 10 || v < 100 && s2Edge(v); })) again();
      return tb({ prompt: q[0] + ' grow in an invented magma chamber and settle out as fast as they form (Rayleigh crystallization). At the start the magma holds ' + a0 + ' ppm of ' + q[1] + ' and ' + b0 + ' ppm of ' + q[4] + '. For all the crystals together ' + tex('D') + ' is ' + fx(Da, 1) + ' for ' + q[1] + ' and ' + fx(Db, 2) + ' for ' + q[4] + '. Fill in what the liquid holds when only part of it is left, in ppm to the nearest whole number.',
        header: ['Liquid left', s2Cap(q[1]) + ' (ppm)', s2Cap(q[4]) + ' (ppm)'],
        rows: left.map(function (f, i) { return [f + '%', s2Whole(a[i]), s2Whole(b[i])]; }),
        hints: ['Which of the two elements do the crystals take out, and which stays behind in a shrinking amount of liquid?', ray + ', with ' + tex('F') + ' the fraction of liquid that is left.'],
        why: 'For ' + q[1] + ' the exponent is ' + tex('D - 1 = ' + fx(Da - 1, 1)) + ': ' + s2And(left.map(function (f, i) { return tex(a0 + ' \\times ' + fx(f / 100, 2) + '^{' + fx(Da - 1, 1) + '} = ' + fx(a[i], 0)); })) + ' ppm. For ' + q[4] + ' it is ' + tex(fx(Db, 2) + ' - 1 = ' + fx(Db - 1, 2)) + ', which gives ' + s2And(b.map(function (v) { return fx(v, 0); })) + ' ppm. ' + (Da >= 3 ? 'Nickel is nearly gone long before the magma is solid, while zirconium climbs slowly.' : 'One element falls while the other rises, so together they show how far the magma has crystallized.'),
        meta: { kind: kind, py: '[' + left.map(function (f) { return a0 + ' * math.exp((' + Da + ' - 1) * math.log(' + f + ' / 100)), ' + b0 + ' * math.exp((' + Db + ' - 1) * math.log(' + f + ' / 100))'; }).join(', ') + ']' } });
    }
    if (kind === 'share crystallized') {
      const up = r.int(0, 2) > 0, q = up ? r.pick([['zirconium', [60, 140, 2], 0, [0.02, 0.08, 0.01], 2], ['thorium', [0.6, 2.6, 0.1], 1, [0.01, 0.04, 0.01], 2], ['rubidium', [12, 45, 1], 0, [0.03, 0.1, 0.01], 2]]) : ['nickel', [200, 320, 5], 0, [3, 5.5, 0.5], 1];
      const c0 = r.step.apply(null, q[1]), D = r.step.apply(null, q[3]), goal = up ? r.step(0.28, 0.75, 0.01) : r.step(0.6, 0.85, 0.01), raw = c0 * Math.pow(goal, D - 1), c = q[2] ? roundTo(raw, 1) : Math.round(raw), F = Math.pow(c / c0, 1 / (D - 1)), d = fx(D, q[4]);
      if (c < 1.2 || !up && c < 15) again();
      const left = roundTo(Math.pow(Number(sg(c / c0, 4)), roundTo(1 / (D - 1), 3)), 3);
      s2Chain(fx(100 * (1 - left), 0), fx(100 * (1 - F), 0));
      return num({ prompt: 'A series of lavas from one invented volcano begins with a basalt that holds ' + fx(c0, q[2]) + ' ppm of ' + q[0] + ' and ends with a lava that holds ' + fx(c, q[2]) + ' ppm. Crystals were removed from the magma as fast as they formed. For all of them together the distribution coefficient of ' + q[0] + ', crystals over melt, is ' + tex('D = ' + d) + '. What percentage of the first magma had crystallized when the last lava erupted? Answer to the nearest percent.',
        answer: 100 * (1 - F), dp: 0, unit: '%', hints: ['Find the fraction of liquid that was left. That is not yet the answer.', 'Solve ' + ray + ' for ' + tex('F') + ': raise the ratio of the concentrations to the power ' + tex('1/(D - 1)') + '.'],
        why: tex('F = \\left(\\dfrac{' + fx(c, q[2]) + '}{' + fx(c0, q[2]) + '}\\right)^{1/(' + d + ' - 1)} = ' + sg(c / c0, 4) + '^{' + fx(1 / (D - 1), 3) + '} = ' + fx(left, 3)) + ', so ' + tex('1 - ' + fx(left, 3) + ' = ' + fx(100 * (1 - F), 0) + '\\%') + ' had crystallized. ' + (up ? 'Setting ' + tex('D') + ' to zero would give ' + fx(100 * (1 - c0 / c), 0) + '%, ' + (Math.abs(100 * (c0 / c - F)) < 2.5 ? 'almost the same' : 'not far off') + ': an element that crystals refuse is a good gauge of how much has crystallized.' : 'The crystals took so much nickel that ' + fx(100 * (1 - c / c0), 0) + '% of the concentration was gone by then.'),
        meta: { kind: kind, py: '100 * (1 - math.exp(math.log(' + c + ' / ' + c0 + ') / (' + D + ' - 1)))' } });
    }
    // two lavas: thorium rises by the same factor in both histories, and nickel tells them apart. The right history is drawn in whole percents
    // and the second lava worked out from it, so that the printed numbers fit; the trap is the other history for the same thorium
    const settle = r.int(0, 1) === 1, Dn = r.step(5, 7, 0.5), Dt = 0.01, F1 = r.int(9, 16), th1 = r.step(1.2, 3.2, 0.1), ni1 = r.step(220, 320, 10);
    const den = function (D, p) { return D + p / 100 * (1 - D); }, melt = function (D, p) { return den(D, F1) / den(D, p); }, sink = function (D, p) { return Math.pow(p / 100, D - 1); };
    const p = settle ? r.pick([r.int(44, 46), r.int(54, 66), r.int(54, 66)]) : r.int(Math.ceil(0.42 * F1), Math.floor(0.68 * F1)), th2 = roundTo(th1 * (settle ? sink : melt)(Dt, p), 1), k = th2 / th1;
    const left = settle ? p : Math.round(100 * Math.pow(k, 1 / (Dt - 1))), less = settle ? Math.round(100 * (den(Dt, F1) / k - Dt) / (1 - Dt)) : p, more = Math.round(F1 * k), niA = ni1 * sink(Dn, left), niB = ni1 * melt(Dn, less);
    const ppm = function (x) { return fx(x, x < 20 ? 1 : 0); };
    if (k < 1.45 || k > 2.35 || Math.abs(left - 50) < 4 || less < 3 || F1 - less < 3 || niA < 3) again();
    if (Math.abs((settle ? melt(Dt, less) : sink(Dt, left)) / k - 1) > 0.06) again();      // the other history has to raise thorium "about as much"
    const say = [function (p) { return 'Crystals settled out of the first magma until ' + p + '% of it was left'; }, function (p) { return 'The mantle melted ' + (p < F1 ? 'less' : 'more') + ' the second time, ' + p + '% instead of ' + F1 + '%'; }];
    return mc(r, { prompt: 'Two lavas come from one invented volcano. The first holds ' + fx(th1, 1) + ' ppm of thorium and ' + ni1 + ' ppm of nickel, and it formed when ' + F1 + '% of the mantle rock melted. The second holds ' + fx(th2, 1) + ' ppm of thorium and ' + ppm(settle ? niA : niB) + ' ppm of nickel. Take ' + tex('D = 0.01') + ' for thorium and ' + tex('D = ' + fx(Dn, 1)) + ' for nickel, in batch melting of the mantle and in Rayleigh crystallization alike. Which history of the second lava fits both elements?',
      right: settle ? say[0](left) : say[1](less), wrong: (settle ? [say[1](less)] : [say[0](left)]).concat([say[0](100 - left), say[1](more)]),
      hints: ['Thorium stays in the melt almost completely, so it tells how much liquid there was, but not why. What does each process do to nickel?', 'Rayleigh crystallization: ' + ray + '. Batch melting: ' + batch + '. Try both elements in each.'],
      why: 'Thorium rose ' + tex(fx(th2, 1) + '/' + fx(th1, 1) + ' = ' + fx(k, 2)) + ' times. ' + (settle ? 'Crystals do that when ' + left + '% of the magma is left, and they pull nickel down to ' + tex(ni1 + ' \\times ' + fx(left / 100, 2) + '^{' + fx(Dn - 1, 1) + '} = ' + ppm(niA)) + ' ppm, as found. Melting ' + less + '% instead of ' + F1 + '% would raise thorium about as much but leave nickel near ' + fx(niB, 0) + ' ppm.'
        : 'Melting ' + less + '% instead of ' + F1 + '% does that, and it hardly changes nickel, because the solid mantle holds most of it: ' + ppm(niB) + ' ppm, as found. Crystals would raise thorium as much when ' + left + '% of the magma was left, but they would pull nickel down to about ' + fx(niA, 0) + ' ppm.'),
      meta: { kind: kind } });
  };
