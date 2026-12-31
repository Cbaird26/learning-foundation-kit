  // ---------------------------------------------------------------------------------------------------------------------
  // S9, hydrogeology: Darcy's law, layered ground, wells at steady flow (Thiem) and over time (Theis, Cooper–Jacob), retardation
  // ---------------------------------------------------------------------------------------------------------------------
  // a number as text, with commas from 10,000 up; the same inside math; n significant figures written out in full;
  // the distance of x from the nearest rounding boundary at d decimals, in units of the last place; two significant figures as a number
  const s9N = function (x, d) {
    const p = fx(x, d || 0).split('.');
    if (p[0].replace('-', '').length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return p.join('.');
  };
  const s9T = function (x, d) { return s9N(x, d).replace(/,/g, '{,}'); };
  const s9S = function (x, n) {
    const e = parts(x, n)[1], k = Math.pow(10, Math.max(0, e - n + 1));
    return e < n ? fx(x, n - 1 - e) : s9N(roundTo(x / k, 0) * k, 0);
  };
  const s9Sm = function (x, n) { return s9S(x, n).replace(/,/g, '{,}'); };
  const s9Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };
  const s9Two = function (x) { return Number(x.toPrecision(2)); };
  const s9Times = function (k) { return k === 2 ? 'twice' : k + ' times'; };
  const s9Gpm = function (q) { return q * 264.172 / 1440; };               // m³/day as U.S. gallons per minute

  // aquifers: [what they are made of, hydraulic conductivity (m/day), porosity, gradient]
  const s9Aquifers = [
    ['fine sand', [2, 8, 0.5], [0.30, 0.38, 0.01], [0.003, 0.012, 0.001]],
    ['medium sand', [9, 25, 1], [0.29, 0.36, 0.01], [0.002, 0.008, 0.0005]],
    ['coarse sand', [28, 70, 2], [0.27, 0.34, 0.01], [0.001, 0.005, 0.0005]],
    ['sand and gravel', [80, 240, 10], [0.22, 0.30, 0.01], [0.0006, 0.003, 0.0002]]
  ];
  G['S9-02'] = function (r) {
    const kind = r.pick(['discharge', 'seepage velocity', 'conductivity', 'three wells', 'direction']);
    if (kind === 'three wells') {
      const L1 = r.step(200, 700, 10), L2 = r.step(200, 700, 10), hA = r.step(60, 320, 0.01), hB = roundTo(hA - r.step(1.2, 8, 0.1) * L1 / 1000, 2), hC = roundTo(hB - r.step(1.2, 8, 0.1) * L2 / 1000, 2);
      const h = [hA, hB, hC], dep = h.map(function () { return r.step(1.8, 14, 0.01); }), top = h.map(function (x, i) { return roundTo(x + dep[i], 2); }), g1 = 1000 * (hA - hB) / L1, g2 = 1000 * (hB - hC) / L2;
      if (Math.max(g1, g2) < 1.4 * Math.min(g1, g2) || s9Edge(g1, 2) < 0.03 || s9Edge(g2, 2) < 0.03) again();
      const row = function (name, i, g) { return [name, fx(top[i], 2), fx(dep[i], 2), { v: h[i], dp: 2 }, g == null ? '' : { v: g, dp: 2 }]; };
      return tb({ prompt: 'Three wells in one aquifer stand in line with the flow: the second is ' + L1 + ' m beyond the first, and the third ' + L2 + ' m beyond the second. Find the head in each well, and the gradient from each well to the next in meters per kilometer. Give every number to two decimal places.',
        header: ['Well', 'Top of casing (m above sea level)', 'Depth to water below it (m)', 'Head (m above sea level)', 'Gradient to the next well (m per km)'], rows: [row('First', 0, g1), row('Second', 1, g2), row('Third', 2)],
        hints: ['The head is the elevation at which the water stands in the well.', 'Divide the drop in head between two wells by the distance between them, and count the distance in kilometers.'],
        why: 'In the first well the head is ' + tex(fx(top[0], 2) + ' - ' + fx(dep[0], 2) + ' = ' + fx(hA, 2)) + ' m, and the other two follow in the same way. The gradients are ' + tex('1000 \\times \\dfrac{' + fx(hA, 2) + ' - ' + fx(hB, 2) + '}{' + L1 + '} = ' + fx(g1, 2)) + ' and ' + tex('1000 \\times \\dfrac{' + fx(hB, 2) + ' - ' + fx(hC, 2) + '}{' + L2 + '} = ' + fx(g2, 2)) +
          ' m per km. If the same water passes through both stretches, the aquifer is thinner or less conductive in the ' + (g1 > g2 ? 'first' : 'second') + ', where the gradient is steeper.',
        meta: { kind: kind, py: '(lambda a, b, c: [a, (a - b) / (' + L1 + ' / 1000), b, (b - c) / (' + L2 + ' / 1000), c])(' + h.map(function (x, i) { return top[i] + ' - ' + dep[i]; }).join(', ') + ')' } });
    }
    if (kind === 'direction') {
      const w = r.shuffle(r.pick([['north', 'south'], ['east', 'west'], ['farm', 'school'], ['mill', 'church']])), L = r.step(160, 600, 10), dh = r.step(0.5, 4.2, 0.05), dd = r.step(0.8, 6, 0.05);
      const dB = r.step(2, 7, 0.05), dA = roundTo(dB + dd, 2), hB = r.step(60, 240, 0.05), hA = roundTo(hB + dh, 2), tA = roundTo(hA + dA, 2), tB = roundTo(hB + dB, 2);
      const ih = s9Two(dh / L), id = s9Two(dd / L), il = s9Two((tA - tB) / L);
      if (ih < 0.0012 || id < 0.0012 || !spread([ih, id, il], 0.1)) again();          // the well with the higher head has the deeper water and stands on higher ground
      const say = function (a, b, i) { return 'From the ' + a + ' well toward the ' + b + ' well, with a gradient of ' + sg(i, 2); };
      const tell = r.shuffle([[w[0], tA, dA], [w[1], tB, dB]]).map(function (x) { return 'at the ' + x[0] + ' well the top of the casing is ' + fx(x[1], 2) + ' m above sea level and the water lies ' + fx(x[2], 2) + ' m below it'; });
      return mc(r, { prompt: 'Two wells in the same aquifer stand ' + L + ' m apart. A survey finds that ' + tell.join('; ') + '. Which way does the groundwater move between them, and under what gradient?',
        right: say(w[0], w[1], ih), wrong: [say(w[1], w[0], id), say(w[0], w[1], il), say(w[1], w[0], ih)],
        hints: ['A depth to water says nothing by itself, because the two casings do not stand at the same elevation.', 'Turn each depth into a head. Water moves from the higher head to the lower, and the gradient is the difference in head divided by the distance.'],
        why: 'The heads are ' + tex(fx(tA, 2) + ' - ' + fx(dA, 2) + ' = ' + fx(hA, 2)) + ' m in the ' + w[0] + ' well and ' + tex(fx(tB, 2) + ' - ' + fx(dB, 2) + ' = ' + fx(hB, 2)) + ' m in the ' + w[1] + ' well, so the water moves from the ' + w[0] + ' well toward the ' + w[1] + ' one, and ' + tex('\\dfrac{' + fx(hA, 2) + ' - ' + fx(hB, 2) + '}{' + L + '} = ' + sg(ih, 2)) +
          '. The water lies deeper below the ' + w[0] + ' well only because the land is higher there.',
        meta: { kind: kind } });
    }
    const a = r.pick(s9Aquifers), K = r.step.apply(null, a[1]), n = r.step.apply(null, a[2]), i0 = r.step.apply(null, a[3]);
    if (kind === 'conductivity' && a[0] !== 'sand and gravel' && r.int(0, 1) === 1) {
      const len = r.step(15, 40, 5), area = r.step(20, 80, 5), dh = r.step(8, 48, 1), t = r.pick([2, 4, 5, 8, 10, 15, 20, 30]), V = Number((K / 14.4 * dh / len * area * t).toPrecision(3)), k = V * len / (area * dh * t);
      if (V < 100 || V > 3000 || dh > 2 * len) again();
      return num({ prompt: 'In the laboratory, water runs steadily through a tube packed with ' + a[0] + '. The sand fills ' + len + ' cm of the tube, which has a cross-section of ' + area + ' cm², and the head drops by ' + dh + ' cm from one end of the sand to the other. In ' + t + ' minutes ' + s9N(V, V < 1000 && V % 1 ? 1 : 0) + ' cm³ of water come through. What is the hydraulic conductivity of the sand? Use 1 cm/min = 14.4 m/day. Answer in m/day to three significant figures.',
        answer: k * 14.4, sf: 3, unit: 'm/day', hints: ["Darcy's law holds for the tube: find the discharge from the volume and the time, and the gradient from the drop in head and the length.", tex('K = \\dfrac{Q}{iA}') + ', in centimeters and minutes at first.'],
        why: tex('K = \\dfrac{V L}{A\\,\\Delta h\\,t} = \\dfrac{' + s9T(V, V % 1 ? 1 : 0) + ' \\times ' + len + '}{' + area + ' \\times ' + dh + ' \\times ' + t + '} = ' + sg(k, 3)) + ' cm/min, and ' + tex(sg(k, 3) + ' \\times 14.4 = ' + s9Sm(k * 14.4, 3)) + ' m/day. Sand packed in a tube has lost the layering it had in the ground, so a field test can give another value.',
        meta: { kind: kind, py: '1440 / 100 * ' + V + ' / ' + t + ' / earth.darcy(1, ' + dh + ' / ' + len + ', ' + area + ')' } });
    }
    const L = kind === 'conductivity' ? r.step(60, 200, 10) : r.step(150, 900, 10), dh = roundTo(i0 * L * r.step(0.9, 1.1, 0.02), 2), h1 = r.step(38, 260, 0.01), h2 = roundTo(h1 - dh, 2), i = dh / L, b = r.step(5, 32, 1);
    if (dh < (kind === 'conductivity' ? 0.2 : 0.4)) again();
    const slope = tex('i = \\dfrac{' + fx(h1, 2) + ' - ' + fx(h2, 2) + '}{' + L + '} = ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)));
    if (kind === 'conductivity') {
      const wet = r.step(2, 6, 0.5), W = r.step(100, 400, 20), Q = Number(sg(K * i * wet * W, 3)), k = Q / (i * wet * W);
      return num({ prompt: 'A ditch has been cut through ' + a[0] + ' down to clay. The lowest ' + fx(wet, 1) + ' m of the ' + a[0] + ' are full of water, and along ' + W + ' m of its length the ditch takes in ' + s9S(Q, 3) + ' m³/day from one side. Two wells on that side, ' + L + ' m apart in line with the flow, have heads of ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. What is the hydraulic conductivity of the ' + a[0] + '? Answer in m/day to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['All of this water comes through a section as high as the saturated part of the layer and as long as the stretch of ditch.', "Solve Darcy's law for the conductivity: " + tex('K = \\dfrac{Q}{iA}') + '.'],
        why: slope + ' and ' + tex('A = ' + fx(wet, 1) + ' \\times ' + W + ' = ' + s9T(wet * W)) + ' m², so ' + tex('K = \\dfrac{' + s9Sm(Q, 3) + '}{' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + ' \\times ' + s9T(wet * W) + '} = ' + s9Sm(k, 3)) + ' m/day. A value found this way is a mean over all the ground between the wells.',
        meta: { kind: kind, py: Q + ' / earth.darcy(1, (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + wet + ' * ' + W + ')' } });
    }
    if (kind === 'discharge') {
      const W = r.step(100, 900, 50), Q = K * i * b * W;
      return num({ prompt: 'Two wells in a confined aquifer of ' + a[0] + ' stand ' + L + ' m apart, one straight down the flow from the other. Their heads are ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. The aquifer is ' + b + ' m thick and has a hydraulic conductivity of ' + K + ' m/day. How much groundwater passes each day under ' + r.pick([W + ' m of a road that runs at a right angle to the flow', 'a property line ' + W + ' m long that runs at a right angle to the flow']) + '? Answer in m³/day to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/day', hints: ['The gradient is the drop in head divided by the distance between the wells.', "Darcy's law is " + tex('Q = KiA') + '. The area is what the water flows through: the thickness of the aquifer times the length of the line it passes under.'],
        why: slope + ', and ' + tex('Q = KiA = ' + K + ' \\times ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + ' \\times (' + b + ' \\times ' + W + ') = ' + s9Sm(Q, 3)) + ' m³/day, or about ' + s9S(s9Gpm(Q), 2) + ' gallons per minute. The porosity is not needed: it sets how fast the water moves, not how much passes.',
        meta: { kind: kind, py: 'earth.darcy(' + K + ', (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + b + ' * ' + W + ')' } });
    }
    const v = K * i / n;
    return num({ prompt: r.pick(['In a buried valley', 'Under a river terrace']) + ', two wells in line with the flow of an aquifer of ' + a[0] + ' stand ' + L + ' m apart and have heads of ' + fx(h1, 2) + ' m and ' + fx(h2, 2) + ' m. The aquifer has a hydraulic conductivity of ' + K + ' m/day and an effective porosity of ' + fx(n, 2) + '. How far does the groundwater itself travel in a year of 365 days? Answer in meters to three significant figures.',
      answer: 365 * v, sf: 3, unit: 'm', hints: ["Darcy's law spreads the flow over the whole section, grains and all, but the water moves only through the pores.", 'The speed of the water is ' + tex('v = Ki/n') + '.'],
      why: slope + ', so ' + tex('v = \\dfrac{' + K + ' \\times ' + (i < 0.001 ? fx(i, 6) : sg(i, 3)) + '}{' + fx(n, 2) + '} = ' + sg(v, 3)) + ' m/day, and in 365 days the water goes ' + s9S(365 * v, 3) + ' m. Without the porosity the answer would be ' + s9S(365 * v * n, 3) + ' m, which is the Darcy flux and not the speed of the water.',
      meta: { kind: kind, py: '365 * earth.seepage_velocity(' + K + ', (' + h1 + ' - ' + h2 + ') / ' + L + ', ' + n + ')' } });
  };

  // beds: [what they are, hydraulic conductivity (m/day)], from the least to the most conductive
  const s9Beds = [['silt', [0.02, 0.2, 0.01]], ['fine sand', [2, 8, 0.5]], ['medium sand', [9, 25, 1]], ['coarse sand', [28, 70, 2]], ['gravel', [100, 300, 10]]];
  const s9Bed = function (r, k) { return { name: s9Beds[k][0], K: r.step.apply(null, s9Beds[k][1]), b: r.step(1.5, 8, 0.5) }; };
  G['S9-03'] = function (r) {
    const kind = r.pick(['along', 'across', 'missing layer', 'shares', 'clay seam']), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    if (kind === 'clay seam') {
      const s = s9Bed(r, r.pick([2, 3])), thick = r.step(8, 24, 1), seam = r.step(0.2, 1, 0.1), Kc = r.step(0.0005, 0.004, 0.0005), B = thick + seam, cut = 100 * (1 - (s.K * thick + Kc * seam) / B / s.K), f = s.K * (thick / s.K + seam / Kc) / B;
      const down = fx(cut, 1) + '% lower', times = function (x) { return 'about ' + s9N(s9Two(x)) + ' times lower'; };
      if (cut < 1.5 || !spread([f, s.K / Kc], 0.5)) again();
      const say = function (x, y) { return 'Along the layers ' + x + ', straight down through them ' + y; };
      return mc(r, { prompt: 'A borehole finds ' + thick + ' m of ' + s.name + ' with a single seam of clay ' + fx(seam, 1) + ' m thick in it. The sand has a hydraulic conductivity of ' + s.K + ' m/day and the clay ' + String(Kc) + ' m/day. How does the conductivity of the whole, sand and clay together, compare with that of the sand alone?',
        right: say(down, times(f)), wrong: [say(times(f), down), say(down, down), say(down, times(s.K / Kc))],
        hints: ['Along the layers the water can keep to the sand. Going down it must cross the clay.', 'Along the layers take the mean weighted by thickness. Across them divide the whole thickness by the sum of ' + tex('b/K') + '.'],
        why: 'Along the layers ' + tex('K_\\mathrm{h} = \\dfrac{' + s.K + ' \\times ' + thick + ' + ' + String(Kc) + ' \\times ' + fx(seam, 1) + '}{' + fx(B, 1) + '} = ' + sg((s.K * thick + Kc * seam) / B, 3)) + ' m/day, and across them ' + tex('K_\\mathrm{v} = \\dfrac{' + fx(B, 1) + '}{' + thick + '/' + s.K + ' + ' + fx(seam, 1) + '/' + String(Kc) + '} = ' + (s.K / f < 0.001 ? tsg(s.K / f, 3) : sg(s.K / f, 3))) +
          ' m/day. A seam that hardly matters to a well can all but stop water from seeping down.',
        meta: { kind: kind } });
    }
    if (kind === 'missing layer') {
      const u = s9Bed(r, r.pick([1, 2])), l = s9Bed(r, r.pick([3, 4])), b1 = r.step(4, 16, 0.5), B = b1 + l.b, Km = Number(sg((u.K * b1 + l.K * l.b) / B, 3)), K2 = (Km * B - u.K * b1) / l.b;
      return num({ prompt: 'A pumping test gives an aquifer ' + fx(B, 1) + ' m thick a mean hydraulic conductivity of ' + s9S(Km, 3) + ' m/day along its layers. The upper ' + fx(b1, 1) + ' m are ' + u.name + ', and a test in that part alone gives ' + u.K + ' m/day. The rest is ' + l.name + '. What is the hydraulic conductivity of the ' + l.name + '? Answer in m/day to three significant figures.',
        answer: K2, sf: 3, unit: 'm/day', hints: ['Conductivity times thickness adds up: the whole aquifer has the sum of its two parts.', 'Take the share of the ' + u.name + ' from the whole, then divide by the thickness of the ' + l.name + '.'],
        why: tex('K_2 = \\dfrac{' + s9Sm(Km, 3) + ' \\times ' + fx(B, 1) + ' - ' + u.K + ' \\times ' + fx(b1, 1) + '}{' + fx(l.b, 1) + '} = ' + s9Sm(K2, 3)) + ' m/day. The ' + u.name + ' makes up ' + fx(100 * b1 / B, 0) + '% of the thickness but carries only ' + fx(100 * u.K * b1 / (Km * B), 0) + '% of the water.',
        meta: { kind: kind, py: 'earth.solve(lambda k: earth.effective_conductivity([' + u.K + ', k], [' + b1 + ', ' + l.b + ']) - ' + Km + ', 1, 1000)' } });
    }
    const ks = kind === 'shares' ? r.shuffle([1, 2, 3, 4]).slice(0, 3) : kind === 'along' ? r.shuffle([0, 1, 2, 3, 4]).slice(0, 3) : r.shuffle([r.pick([0, 0, 1])].concat(r.shuffle([2, 3, 4]).slice(0, 2)));
    const beds = ks.map(function (k) { return s9Bed(r, k); }), B = sum(beds.map(function (x) { return x.b; })), Kb = beds.map(function (x) { return x.K * x.b; }), bK = beds.map(function (x) { return x.b / x.K; });
    const most = Kb.indexOf(Math.max.apply(null, Kb)), slow = bK.indexOf(Math.max.apply(null, bK)), q = Kb.map(function (x) { return 100 * x / sum(Kb); }), dh = bK.map(function (x) { return 100 * x / sum(bK); });
    if (kind === 'shares') {
      if (most === slow || q.concat(dh).some(function (x) { return x < 0.5; })) again();
      return tb({ prompt: 'Three level layers make up one aquifer. When water moves along them, each carries a share of the flow. When water moves straight down through them, each takes a share of the loss of head. Fill in both shares, in percent to one decimal place.',
        header: ['Layer', 'Thickness (m)', 'Hydraulic conductivity (m/day)', 'Share of the flow along the layers (%)', 'Share of the loss of head going down (%)'],
        rows: beds.map(function (x, i) { return [x.name[0].toUpperCase() + x.name.slice(1), fx(x.b, 1), String(x.K), { v: q[i], dp: 1, tol: 0.1 }, { v: dh[i], dp: 1, tol: 0.1 }]; }),
        hints: ['Along the layers all three share one gradient, so the flow in each goes as ' + tex('Kb') + '.', 'Going down, the same flow crosses all three, so the loss of head in each goes as ' + tex('b/K') + '.'],
        why: 'Along the layers the products ' + tex('Kb') + ' are ' + Kb.map(function (x) { return String(roundTo(x, 2)); }).join(', ') + ' m²/day, ' + roundTo(sum(Kb), 2) + ' in all, and each share is its part of that. Going down, the ratios ' + tex('b/K') + ' are ' + bK.map(function (x) { return sg(x, 4); }).join(', ') + ' days, ' + sg(sum(bK), 4) + ' in all. The ' +
          beds[most].name + ' leads the flow along the layers, and the ' + beds[slow].name + ' holds back the flow across them.',
        meta: { kind: kind, py: '(lambda K, b: [x for k, t in zip(K, b) for x in (100 * k * t / sum(b) / earth.effective_conductivity(K, b), 100 * t / k * earth.effective_conductivity(K, b, "across") / sum(b))])([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '])' } });
    }
    const list = beds.map(function (x, i) { return fx(x.b, 1) + ' m of ' + x.name + (i ? ' with ' : ' with a hydraulic conductivity of ') + x.K + ' m/day'; }), where = r.pick(['Under a river terrace a borehole meets three level layers: ', 'In a filled valley an aquifer consists of three level layers: ', 'On a delta a borehole meets three level layers: ']) + list[0] + ', ' + list[1] + ' and ' + list[2] + '. ';
    if (kind === 'along') {
      const k = sum(Kb) / B, share = Math.max.apply(null, q);
      if (share < 50) again();
      return num({ prompt: where + 'What single hydraulic conductivity would carry the same flow along the layers? Answer in m/day to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['Along the layers the flows add up, and a thick layer counts for more than a thin one.', 'Take the mean of the conductivities weighted by thickness.'],
        why: tex('K_\\mathrm{h} = \\dfrac{' + beds.map(function (x) { return x.K + ' \\times ' + fx(x.b, 1); }).join(' + ') + '}{' + fx(B, 1) + '} = ' + s9Sm(k, 3)) + ' m/day. The ' + beds[most].name + (share > 99.4 ? ' carries almost all of the flow.' : ' alone carries ' + fx(share, 0) + '% of the flow.'),
        meta: { kind: kind, py: 'earth.effective_conductivity([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '])' } });
    }
    const k = B / sum(bK), lost = Math.max.apply(null, dh);
    if (lost < 50) again();
    return num({ prompt: where + r.pick(['All three are full of water, and it seeps straight down through them.', 'All three are full of water, and it leaks straight down through them toward a deeper aquifer.']) + ' What single hydraulic conductivity describes this flow? Answer in m/day to three significant figures.',
      answer: k, sf: 3, unit: 'm/day', hints: ['The same water must cross every layer, one after the other, so the resistances add up.', 'A layer resists as ' + tex('b/K') + '. Divide the whole thickness by the sum of these.'],
      why: tex('K_\\mathrm{v} = \\dfrac{' + fx(B, 1) + '}{' + beds.map(function (x) { return fx(x.b, 1) + '/' + x.K; }).join(' + ') + '} = ' + s9Sm(k, 3)) + ' m/day. The ' + beds[slow].name + ' is ' + fx(100 * beds[slow].b / B, 0) + '% of the thickness and takes ' + (lost > 99.4 ? 'almost all' : fx(lost, 0) + '%') + ' of the loss of head. A mean weighted by thickness would give ' + s9S(sum(Kb) / B, 3) + ' m/day.',
      meta: { kind: kind, py: 'earth.effective_conductivity([' + beds.map(function (x) { return x.K; }).join(', ') + '], [' + beds.map(function (x) { return x.b; }).join(', ') + '], "across")' } });
  };

  const s9Wells = ['An irrigation well', "A town's well", 'A test well'];
  G['S9-07'] = function (r) {
    const kind = r.pick(['transmissivity', 'distance', 'pumping rate', 'worksheet', 'three distances']), who = r.pick(s9Wells);
    const law = tex('T = \\dfrac{Q\\ln(r_2/r_1)}{2\\pi(h_2 - h_1)}');
    if (kind === 'three distances') {
      const k = r.pick([2, 3, 4, 5]), m = r.pick([1, 2]), r1 = r.pick([5, 6, 8, 10, 12, 15, 20]), r2 = r1 * k, r3 = r2 * Math.pow(k, m), d = r.step(0.24, 0.98, 0.02);
      if (r3 > 800 || (k === 2 && m === 1)) again();
      const gap = (r3 - r2) / (r2 - r1), wrong = m === 1 ? [gap, 2, 1 / k] : [gap, 3, 1], say = function (x) { return fx(x * d, 2) + ' m'; };
      if (!spread(wrong.concat([m]).map(function (x) { return x * d; }), 0.1)) again();
      return mc(r, { prompt: 'Three observation wells stand ' + r1 + ' m, ' + r2 + ' m and ' + r3 + ' m from a well that pumps steadily from a confined aquifer. The water levels no longer change, and the head in the second observation well is ' + fx(d, 2) + ' m above the head in the first. How far above the head in the second is the head in the third?',
        right: say(m), wrong: wrong.map(say),
        hints: ['The same water crosses every circle around the pumped well, so the gradient weakens as the circles grow.', 'At steady flow the difference in head goes as ' + tex('\\ln(r_2/r_1)') + ': the ratio of the distances counts, not their difference.'],
        why: tex(r3 + '/' + r2 + ' = ' + r3 / r2) + ' and ' + tex(r2 + '/' + r1 + ' = ' + k) + (m === 1 ? '. Equal ratios of distance give equal differences in head, so it is ' + fx(d, 2) + ' m again, although the wells are ' + (r3 - r2) + ' m apart instead of ' + (r2 - r1) + ' m.' :
          ', and ' + tex('\\ln ' + k * k + ' = 2\\ln ' + k) + ', so the difference is twice ' + fx(d, 2) + ' m, or ' + fx(2 * d, 2) + ' m. The gap between the wells is ' + sg(gap, 2) + ' times as wide, but only the ratio of the distances counts.'),
        meta: { kind: kind } });
    }
    if (kind === 'worksheet') {
      const T = r.step(150, 900, 10), ds = r.pick([[20, 60, 180], [10, 40, 160], [15, 60, 240], [25, 75, 225], [20, 100, 300], [30, 90, 270]]), R = r.pick([400, 500, 600, 800]), qs = r.pick([[600, 900], [800, 1200], [900, 1500], [1000, 1600], [1200, 1800], [1200, 2400], [1500, 2500]]);
      const s = function (Q, d) { return Q * Math.log(R / d) / (2 * Math.PI * T); };
      if (s(qs[0], ds[2]) < 0.15 || s(qs[1], ds[0]) > 6) again();
      return tb({ prompt: 'A confined aquifer has a transmissivity of ' + T + ' m²/day. When a well in it is pumped until the levels no longer change, the drawdown fades to nothing ' + R + ' m away. Fill in the drawdown at three distances for two pumping rates, in meters to two decimal places, and round only at the end.',
        header: ['Distance from the well', 'Drawdown at ' + s9N(qs[0]) + ' m³/day (m)', 'Drawdown at ' + s9N(qs[1]) + ' m³/day (m)'],
        rows: ds.map(function (d) { return [d + ' m', { v: s(qs[0], d), dp: 2, tol: 0.01 }, { v: s(qs[1], d), dp: 2, tol: 0.01 }]; }),
        hints: ['Use the edge, where the drawdown is zero, as the second distance.', 'At steady flow ' + tex('s = \\dfrac{Q}{2\\pi T}\\ln\\dfrac{R}{r}') + ', with ' + tex('R') + ' the distance to that edge.'],
        why: 'At ' + ds[0] + ' m the lower rate gives ' + tex('\\dfrac{' + s9T(qs[0]) + '}{2\\pi \\times ' + T + '}\\ln\\dfrac{' + R + '}{' + ds[0] + '} = ' + fx(s(qs[0], ds[0]), 2)) + ' m, and at ' + ds[2] + ' m it gives ' + tex('\\dfrac{' + s9T(qs[0]) + '}{2\\pi \\times ' + T + '}\\ln\\dfrac{' + R + '}{' + ds[2] + '} = ' + fx(s(qs[0], ds[2]), 2)) +
          ' m. Every drawdown is ' + s9Times(roundTo(qs[1] / qs[0], 2)) + ' as large at the higher rate, but a place ' + ds[2] / ds[0] + ' times closer to the well has only ' + fx(s(qs[0], ds[0]) / s(qs[0], ds[2]), 1) + ' times the drawdown.',
        meta: { kind: kind, py: '[' + ds.map(function (d) { return qs.map(function (Q) { return 'earth.thiem_T(' + Q + ', ' + d + ', 0, ' + R + ', 1) / ' + T; }).join(', '); }).join(', ') + ']' } });
    }
    if (kind === 'pumping rate') {
      const w = r.pick([['To keep a building pit dry, a well must hold the head at the edge of the pit, ', [40, 420, 5]], ['To keep water out of a shaft, a well must hold the head at the wall of the shaft, ', [30, 260, 5]]]);
      const T = r.step.apply(null, w[1]), r1 = r.pick([8, 10, 12, 15, 18, 20]), r2 = r.pick([90, 120, 150, 180, 200, 240]), d = r.step(1.8, 6.4, 0.1), Q = 2 * Math.PI * T * d / Math.log(r2 / r1);
      return num({ prompt: w[0] + r1 + ' m away from it, ' + fx(d, 1) + ' m below the head in an observation well ' + r2 + ' m away. The aquifer is confined and has a transmissivity of ' + T + ' m²/day. How much must the well pump once the levels no longer change? Answer in m³/day to three significant figures.',
        answer: Q, sf: 3, unit: 'm³/day', hints: ['The flow is steady, so the same water crosses the circle through the near point and the circle through the far one.', 'Solve ' + law + ' for the pumping rate.'],
        why: tex('Q = \\dfrac{2\\pi \\times ' + T + ' \\times ' + fx(d, 1) + '}{\\ln(' + r2 + '/' + r1 + ')} = \\dfrac{' + s9Sm(2 * Math.PI * T * d, 4) + '}{' + fx(Math.log(r2 / r1), 3) + '} = ' + s9Sm(Q, 3)) + ' m³/day, or about ' + s9S(s9Gpm(Q), 2) + ' gallons per minute. Twice the difference in head would take twice the rate.',
        meta: { kind: kind, py: T + ' / earth.thiem_T(1, ' + r1 + ', 0, ' + r2 + ', ' + d + ')' } });
    }
    const T0 = r.step(100, 2200, 10), r1 = r.pick([8, 10, 12, 15, 20, 25, 30]);
    if (kind === 'distance') {
      const far = r.step(160, 900, 10), lim = r.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), Q = 10 * roundTo(2 * Math.PI * T0 * r.step(0.6, 3.2, 0.1) / Math.log(far / r1) / 10, 0), s1 = roundTo(lim + Q * Math.log(far / r1) / (2 * Math.PI * T0), 2), x = 2 * Math.PI * T0 * (s1 - lim) / Q, d = r1 * Math.exp(x);
      if (Q < 200 || Q > 5000) again();
      return num({ prompt: who + ' pumps ' + s9N(Q) + ' m³/day from a confined aquifer with a transmissivity of ' + T0 + ' m²/day, and the water levels no longer change. The drawdown is ' + fx(s1, 2) + ' m in an observation well ' + r1 + " m away. A neighbor's well can stand a drawdown of no more than " + fx(lim, 1) + " m. How far from the pumped well must the neighbor's well be? Answer in meters to two significant figures.",
        answer: d, sf: 2, unit: 'm', hints: ['The difference between two drawdowns equals the difference between the two heads.', tex('s_1 - s_2 = \\dfrac{Q}{2\\pi T}\\ln\\dfrac{r_2}{r_1}') + '. Solve it for the logarithm first.'],
        why: tex('\\ln\\dfrac{r_2}{r_1} = \\dfrac{2\\pi \\times ' + T0 + ' \\times (' + fx(s1, 2) + ' - ' + fx(lim, 1) + ')}{' + s9T(Q) + '} = ' + fx(x, 2)) + ', so ' + tex('r_2 = ' + r1 + '\\,e^{' + fx(x, 2) + '} = ' + s9S(d, 2)) + ' m. The drawdown fades with the logarithm of the distance, so the last few tenths of a meter reach a long way out.',
        meta: { kind: kind, py: 'earth.solve(lambda d: earth.thiem_T(' + Q + ', ' + r1 + ', -' + s1 + ', d, -' + lim + ') - ' + T0 + ', ' + (r1 + 1) + ', 5000)' } });
    }
    const r2 = r.pick([40, 50, 60, 80, 100, 120, 150, 200]), ln = Math.log(r2 / r1), Q = 10 * roundTo(2 * Math.PI * T0 * r.step(0.5, 3, 0.1) / ln / 10, 0), dh = roundTo(Q * ln / (2 * Math.PI * T0), 2), T = Q * ln / (2 * Math.PI * dh), heads = r.int(0, 1) === 1;
    if (r2 < 3 * r1 || Q < 200 || Q > 6000) again();
    const a = heads ? r.step(20, 180, 0.01) : r.step(0.3, 2.4, 0.01), near = heads ? a : roundTo(a + dh, 2), farther = heads ? roundTo(a + dh, 2) : a;
    return num({ prompt: who + ' has pumped ' + s9N(Q) + ' m³/day from a confined aquifer for so long that the water levels no longer change. The ' + (heads ? 'head' : 'drawdown') + ' is ' + fx(near, 2) + ' m in an observation well ' + r1 + ' m away and ' + fx(farther, 2) + ' m in one ' + r2 + ' m away. What is the transmissivity of the aquifer? Answer in m²/day to three significant figures.',
      answer: T, sf: 3, unit: 'm²/day', hints: ['At steady flow the same water crosses every circle around the well, so levels at two distances are enough.', heads ? law + '.' : law + '. The difference between the drawdowns equals the difference between the heads.'],
      why: tex('T = \\dfrac{' + s9T(Q) + ' \\times \\ln(' + r2 + '/' + r1 + ')}{2\\pi \\times (' + fx(Math.max(near, farther), 2) + ' - ' + fx(Math.min(near, farther), 2) + ')} = ' + s9Sm(T, 3)) + ' m²/day. ' + (heads ? 'Common logarithms in place of natural ones would make it 2.3 times too small.' : 'The level before pumping is not needed, because it drops out of the difference.'),
      meta: { kind: kind, py: heads ? 'earth.thiem_T(' + Q + ', ' + r1 + ', ' + near + ', ' + r2 + ', ' + farther + ')' : 'earth.thiem_T(' + Q + ', ' + r1 + ', -' + near + ', ' + r2 + ', -' + farther + ')' } });
  };

  // pumping tests in which u comes out even: [T (m²/day), S, distance (m), time (min), u], for one well and for a row of wells
  const s9Even = function (Ts, Ss, ds, us, lo, hi) {
    const out = [];
    Ts.forEach(function (T) { Ss.forEach(function (S) { ds.forEach(function (d) { us.forEach(function (u) {
      const t = 1440 * d * d * S / (4 * T * u);
      if (t >= lo && t <= hi && Math.abs(t - Math.round(t)) < 1e-6) out.push([T, S, d, Math.round(t), u]);
    }); }); }); });
    return out;
  };
  const s9Ts = [80, 100, 120, 150, 180, 200, 240, 250, 300, 360, 400, 450, 500, 600, 720, 800, 900, 1000, 1200], s9Ss = [5e-5, 8e-5, 1e-4, 1.2e-4, 1.5e-4, 2e-4, 2.4e-4, 3e-4, 4e-4, 5e-4];
  const s9One = s9Even(s9Ts, s9Ss, [20, 25, 30, 40, 50, 60, 75, 80, 90, 100, 120, 150], [0.005, 0.01, 0.02, 0.05, 0.1, 0.2], 6, 1440);
  const s9Row = s9Even(s9Ts, s9Ss, [10, 15, 20, 25, 30], [0.0001, 0.0002, 0.0004, 0.0005, 0.001, 0.002], 60, 2880);
  const s9W = function (u) { return roundTo(E().wellFunction(u), 2); };     // the well function as the prompts print it
  const s9List = function (us) { const t = us.map(function (u, i) { return fx(s9W(u), 2) + ' at ' + (i ? u : tex('u = ' + u)); }); return 'The well function ' + tex('W(u)') + ' is ' + t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] + '.'; };
  G['S9-08'] = function (r) {
    const kind = r.pick(['drawdown', 'transmissivity', 'later drawdown', 'worksheet', 'same drawdown']);
    if (kind === 'same drawdown') {
      const k = r.pick([2, 3, 4, 5, 1.5, 2.5]), r0 = r.pick([10, 12, 16, 20, 24, 30, 40]), t0 = r.pick([8, 10, 12, 15, 20, 25, 30, 40]), out = r.int(0, 3) > 0, d1 = out ? r0 : r0 * k, d2 = out ? r0 * k : r0, f = d2 / d1, s = r.step(0.2, 0.9, 0.05);
      const t1 = out ? t0 : t0 * k * k, vals = [f * f, f, 1 / (f * f), Math.sqrt(f)].map(function (x) { return Number((x * t1).toPrecision(3)); });
      if (t1 % 1 || t1 > 600 || !spread(vals, 0.1) || Math.min.apply(null, vals) < 1) again();
      const say = function (x) { return 'After about ' + s9N(x, x < 10 && x % 1 ? 1 : 0) + (x === 1 ? ' minute' : ' minutes'); };
      return mc(r, { prompt: 'A well in a wide, uniform, confined aquifer has just started to pump at a steady rate. An observation well ' + d1 + ' m away shows a drawdown of ' + fx(s, 2) + ' m after ' + t1 + ' minutes. When will an observation well ' + d2 + ' m away show the same drawdown?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['By the Theis equation the drawdown depends on distance and time only through ' + tex('u') + '. When is ' + tex('u') + ' the same at both wells?', tex('u = \\dfrac{r^2S}{4Tt}') + ', so ' + tex('r^2/t') + ' must be the same.'],
        why: tex(t1 + ' \\times \\left(\\dfrac{' + d2 + '}{' + d1 + '}\\right)^2 = ' + s9T(vals[0], vals[0] < 10 && vals[0] % 1 ? 1 : 0)) + ' minutes. ' + (out ? 'The drawdown spreads outward ever more slowly: to go ' + s9Times(k) + ' as far takes ' + s9N(k * k, k % 1 ? 1 : 0) + ' times as long.' : 'The farther well is ' + s9Times(k) + ' as far from the pumping and waits ' + s9N(k * k, k % 1 ? 1 : 0) + ' times as long for this drawdown.'),
        meta: { kind: kind } });
    }
    if (kind === 'drawdown') {
      const c = r.pick(s9One), T = c[0], S = c[1], d = c[2], t = c[3], u = c[4], w = s9W(u), Q = 10 * roundTo(4 * Math.PI * T * r.step(0.12, 0.6, 0.02) / 10, 0), s = Q * w / (4 * Math.PI * T);
      const all = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5], k = all.indexOf(u), from = r.int(Math.max(0, k - 3), Math.min(k - 1, 4));
      if (Q < 150 || Q > 6000 || Math.abs(E().theis(Q, T, S, d, t / 1440) / s - 1) > 0.0023) again();
      return num({ prompt: r.pick(s9Wells) + ' starts to pump ' + s9N(Q) + ' m³/day from a confined aquifer with a transmissivity of ' + T + ' m²/day and a storativity of ' + tex(tsg(S, 2)) + '. What is the drawdown after ' + s9N(t) + ' minutes in an observation well ' + d + ' m away? ' + s9List(all.slice(from, from + 5)) + ' A day has 1,440 minutes. Answer in meters to three significant figures.',
        answer: s, sf: 3, unit: 'm', hints: ['Find ' + tex('u') + ' first, with the time in days because the transmissivity is in m²/day. Then take ' + tex('W(u)') + ' from the list.', tex('u = \\dfrac{r^2S}{4Tt}') + ' and ' + tex('s = \\dfrac{Q}{4\\pi T}W(u)') + '.'],
        why: tex('u = \\dfrac{' + d + '^2 \\times ' + tsg(S, 2) + '}{4 \\times ' + T + ' \\times ' + t + '/1440} = ' + u) + ', so ' + tex('W(u) = ' + fx(w, 2)) + ' and ' + tex('s = \\dfrac{' + s9T(Q) + '}{4\\pi \\times ' + T + '} \\times ' + fx(w, 2) + ' = ' + sg(s, 3)) + ' m. ' +
          (u <= 0.01 ? 'With ' + tex('u') + ' this small, the straight line of Cooper and Jacob would serve as well.' : 'Here ' + tex('u') + ' is still above 0.01, too early for the straight line of Cooper and Jacob.'),
        meta: { kind: kind, py: 'earth.theis(' + Q + ', ' + T + ', ' + S + ', ' + d + ', ' + t + ' / 1440)' } });
    }
    if (kind === 'worksheet') {
      const c = r.pick(s9Row), T = c[0], S = c[1], r0 = c[2], t = c[3], ms = r.pick([[1, 2, 5], [1, 3, 5], [1, 2, 10], [1, 3, 10], [1, 4, 10], [1, 5, 10]]), even = function (x) { return Number(x.toPrecision(6)); }, us = ms.map(function (m) { return even(c[4] * m * m); });
      if (us[2] > 0.21) again();
      const Q = 10 * roundTo(4 * Math.PI * T * r.step(0.12, 0.44, 0.02) / 10, 0), list = us.concat([even(c[4] * ms[1]), even(c[4] * ms[2])]).sort(function (a, b) { return a - b; }), s = us.map(function (u) { return Q * s9W(u) / (4 * Math.PI * T); });
      if (Q < 150 || Q > 5000) again();
      return tb({ prompt: r.pick(s9Wells) + ' has pumped ' + s9N(Q) + ' m³/day for ' + s9N(t) + ' minutes from a confined aquifer with a transmissivity of ' + T + ' m²/day and a storativity of ' + tex(tsg(S, 2)) + '. ' + s9List(list) + ' A day has 1,440 minutes. For each distance, choose the right ' + tex('W(u)') + ' from the list and find the drawdown, both to two decimal places.',
        header: ['Distance from the well', tex('W(u)'), 'Drawdown (m)'], rows: ms.map(function (m, i) { return [r0 * m + ' m', { v: s9W(us[i]), dp: 2 }, { v: s[i], dp: 2, tol: 0.01 }]; }),
        hints: ['Work out ' + tex('u') + ' for the nearest distance, with the time in days. It grows with the square of the distance.', tex('u = \\dfrac{r^2S}{4Tt}') + ' and ' + tex('s = \\dfrac{Q}{4\\pi T}W(u)') + '.'],
        why: 'At ' + r0 + ' m ' + tex('u = \\dfrac{' + r0 + '^2 \\times ' + tsg(S, 2) + '}{4 \\times ' + T + ' \\times ' + t + '/1440} = ' + us[0]) + ', so ' + tex('W(u) = ' + fx(s9W(us[0]), 2)) + ' and the drawdown is ' + tex('\\dfrac{' + s9T(Q) + '}{4\\pi \\times ' + T + '} \\times ' + fx(s9W(us[0]), 2) + ' = ' + fx(s[0], 2)) + ' m. The wells ' + ms[1] + ' and ' + ms[2] + ' times as far have ' + tex('u') + ' ' + ms[1] * ms[1] + ' and ' + ms[2] * ms[2] + ' times as large, ' + us[1] + ' and ' + us[2] +
          ', and drawdowns of ' + fx(s[1], 2) + ' and ' + fx(s[2], 2) + ' m.',
        meta: { kind: kind, py: '[x for d in (' + ms.map(function (m) { return r0 * m; }).join(', ') + ') for x in (earth.well_function(d ** 2 * ' + S + ' / (4 * ' + T + ' * ' + t + ' / 1440)), earth.theis(' + Q + ', ' + T + ', ' + S + ', d, ' + t + ' / 1440))]' } });
    }
    const T0 = r.step(80, 1200, 10), S = r.pick(s9Ss), d = r.pick([10, 15, 20, 25, 30, 40]), t1 = r.pick([20, 30, 40, 50, 60, 80, 100]), k = r.pick([3, 4, 5, 6, 8, 10, 10, 12, 15]), t2 = t1 * k, Q = 50 * roundTo(4 * Math.PI * T0 * r.step(0.14, 0.6, 0.02) / 50, 0);
    const s1 = roundTo(E().theis(Q, T0, S, d, t1 / 1440), 2), s2 = roundTo(E().theis(Q, T0, S, d, t2 / 1440), 2), per = (s2 - s1) / Math.log10(k);
    if (d * d * S / (4 * T0 * t1 / 1440) > 0.008 || s2 - s1 < 0.25 || t2 > 1440 || Q < 200 || Q > 6000) again();
    const test = r.pick(s9Wells) + ' pumps ' + s9N(Q) + ' m³/day from a confined aquifer. ', reads = 'In an observation well the drawdown is ' + fx(s1, 2) + ' m after ' + t1 + ' minutes and ' + fx(s2, 2) + ' m after ' + t2 + ' minutes, and plotted against the logarithm of time the readings between fall on a straight line. ';
    const cycle = tex('\\Delta s = \\dfrac{' + fx(s2, 2) + ' - ' + fx(s1, 2) + '}{\\log_{10}(' + t2 + '/' + t1 + ')} = ' + sg(per, 4)) + ' m for each tenfold increase in time';
    if (kind === 'transmissivity') {
      const T = 2.303 * Q / (4 * Math.PI * per);
      return num({ prompt: test + reads + 'What is the transmissivity of the aquifer? Answer in m²/day to three significant figures.',
        answer: T, sf: 3, unit: 'm²/day', hints: ['The slope of the line is what counts: the drawdown added over one log cycle, a tenfold increase in time.', tex('T = \\dfrac{2.303\\,Q}{4\\pi\\,\\Delta s}') + ', with ' + tex('\\Delta s') + ' for one log cycle.'],
        why: cycle + ', and ' + tex('T = \\dfrac{2.303 \\times ' + s9T(Q) + '}{4\\pi \\times ' + sg(per, 4) + '} = ' + s9Sm(T, 3)) + ' m²/day. ' + (k === 10 ? 'The two times are a factor of ten apart, so the rise between them is that of one log cycle.' : 'The times are a factor of ' + k + ' apart, not ten, so the rise of ' + fx(s2 - s1, 2) + ' m between the readings is not that of one log cycle.'),
        meta: { kind: kind, py: 'earth.cooper_jacob_T(' + Q + ', (' + s2 + ' - ' + s1 + ') * math.log(10) / math.log(' + t2 + ' / ' + t1 + '))' } });
    }
    const days = r.pick([5, 7, 10, 14, 20, 30, 60, 90]), t3 = days * 1440, s3 = s2 + per * Math.log10(t3 / t2);
    return num({ prompt: test + reads + 'If the line stays straight, what will the drawdown there be after ' + days + ' days of pumping? A day has 1,440 minutes. Answer in meters to two decimal places.',
      answer: s3, dp: 2, tol: 0.01, unit: 'm', hints: ['On this plot equal factors of time add equal amounts of drawdown.', 'Find the rise for one log cycle, then count the log cycles from the last reading: ' + tex('\\log_{10}(t_3/t_2)') + '.'],
      why: cycle + '. ' + days + ' days are ' + s9N(t3) + ' minutes, and ' + tex(fx(s2, 2) + ' + ' + sg(per, 4) + ' \\times \\log_{10}(' + s9T(t3) + '/' + t2 + ') = ' + fx(s3, 2)) + ' m. If the spreading drawdown reaches a river the line will flatten, and if it reaches a wall of tight rock it will steepen.',
      meta: { kind: kind, py: s1 + ' + (' + s2 + ' - ' + s1 + ') * math.log(' + t3 + ' / ' + t1 + ') / math.log(' + t2 + ' / ' + t1 + ')' } });
  };

  // substances dissolved in groundwater: [name, partition coefficient on organic carbon (mL/g)] (U.S. Environmental Protection Agency, Soil Screening Guidance)
  const s9Solutes = [['benzene', 62], ['trichloroethylene', 94], ['toluene', 140], ['tetrachloroethylene', 265], ['naphthalene', 1190]];
  // sands whose bulk density divided by the porosity is a whole number: [what they are, porosity, bulk density (g/cm³)]
  const s9Sands = [['sand and gravel', 0.25, 2.00], ['coarse sand', 0.30, 1.80], ['fine sand', 0.40, 1.60]];
  G['S9-11'] = function (r) {
    const kind = r.pick(['retardation', 'travel time', 'field test', 'worksheet', 'two fronts']), foc = r.pick([0.001, 0.0015, 0.002, 0.003, 0.004]);
    if (kind === 'worksheet') {
      const g = r.pick(s9Sands), years = r.int(3, 12), some = [0, 1, 2, 3, 4], pick3 = r.shuffle(some).slice(0, 3), Kd = pick3.map(function (k) { return roundTo(0.05 * Math.max(1, Math.round(s9Solutes[k][1] * foc / 0.05)), 2); }), R = Kd.map(function (x) { return roundTo(1 + g[2] * x / g[1], 1); });
      if (new Set(Kd).size < 3) again();
      const first = pick3[Kd.indexOf(Math.min.apply(null, Kd))], last = pick3[Kd.indexOf(Math.max.apply(null, Kd))], cap = function (s) { return s[0].toUpperCase() + s.slice(1); };
      return tb({ prompt: 'Three substances leak from a tank at the same time into an aquifer of ' + g[0] + ' with a porosity of ' + fx(g[1], 2) + ' and a bulk density of ' + fx(g[2], 2) + ' g/cm³. The groundwater takes ' + years + ' years to travel from the tank to a well. Fill in the retardation factor of each substance and the years that the center of its plume takes to reach the well, all to one decimal place.',
        header: ['Substance', 'Distribution coefficient (mL/g)', 'Retardation factor', 'Travel time (years)'], rows: pick3.map(function (k, i) { return [cap(s9Solutes[k][0]), fx(Kd[i], 2), { v: R[i], dp: 1 }, { v: R[i] * years, dp: 1 }]; }),
        hints: ['The part of a substance that clings to the grains stands still, so the plume lags behind the water by the retardation factor.', tex('R = 1 + \\dfrac{\\rho_\\mathrm{b}K_\\mathrm{d}}{n}') + ', and the plume takes ' + tex('R') + ' times as long as the water.'],
        why: pick3.map(function (k, i) { return cap(s9Solutes[k][0]) + ': ' + tex('R = 1 + \\dfrac{' + fx(g[2], 2) + ' \\times ' + fx(Kd[i], 2) + '}{' + fx(g[1], 2) + '} = ' + fx(R[i], 1)) + ' and ' + tex(fx(R[i], 1) + ' \\times ' + years + ' = ' + fx(R[i] * years, 1)) + ' years.'; }).join(' ') + ' One leak reaches the well as separate plumes, ' + s9Solutes[first][0] + ' first and ' + s9Solutes[last][0] + ' last.',
        meta: { kind: kind, py: '[x for kd in (' + Kd.join(', ') + ') for x in (earth.retardation(kd, ' + g[2] + ', ' + g[1] + '), ' + years + ' * earth.retardation(kd, ' + g[2] + ', ' + g[1] + '))]' } });
    }
    const a = r.pick(s9Aquifers), n = r.step.apply(null, a[2]), rho = roundTo(2.65 * (1 - n), 2), c = r.pick(s9Solutes), kd = roundTo(c[1] * foc, 2), R = 1 + rho * kd / n, ground = 'a porosity of ' + fx(n, 2) + ' and a bulk density of ' + fx(rho, 2) + ' g/cm³';
    const lawR = tex('R = 1 + \\dfrac{\\rho_\\mathrm{b}K_\\mathrm{d}}{n}');
    if (kind === 'two fronts') {
      const j = r.shuffle([0, 1, 2, 3, 4]).slice(0, 2).sort(), k1 = roundTo(s9Solutes[j[0]][1] * foc, 2), k2 = roundTo(s9Solutes[j[1]][1] * foc, 2), R1 = 1 + rho * k1 / n, R2 = 1 + rho * k2 / n, x = r.step(90, 420, 10), one = s9Solutes[j[0]][0], two = s9Solutes[j[1]][0];
      const vals = [x * R1 / R2, x * k1 / k2, x / R2, x].map(s9Two);
      if (!spread(vals, 0.1) || vals[0] < 8) again();
      const say = function (v) { return 'About ' + v + ' m'; };
      return mc(r, { prompt: one[0].toUpperCase() + one.slice(1) + ' and ' + two + ' leak from the same tank at the same time into an aquifer of ' + a[0] + ' with ' + ground + '. Their distribution coefficients there are ' + fx(k1, 2) + ' mL/g for ' + one + ' and ' + fx(k2, 2) + ' mL/g for ' + two + '. When the center of the ' + one + ' plume reaches a well ' + x + ' m from the tank, how far has the center of the ' + two + ' plume come?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['Neither plume moves with the water. Compare their speeds with each other.', 'Each plume moves at the speed of the water divided by its own retardation factor, ' + lawR + '.'],
        why: 'The retardation factors are ' + tex('1 + ' + fx(rho, 2) + ' \\times ' + fx(k1, 2) + '/' + fx(n, 2) + ' = ' + sg(R1, 3)) + ' for ' + one + ' and ' + tex('1 + ' + fx(rho, 2) + ' \\times ' + fx(k2, 2) + '/' + fx(n, 2) + ' = ' + sg(R2, 3)) + ' for ' + two + ', so ' + tex(x + ' \\times \\dfrac{' + sg(R1, 3) + '}{' + sg(R2, 3) + '} = ' + s9Sm(vals[0], 2)) + ' m. A well that shows only the first substance has not been spared the second.',
        meta: { kind: kind } });
    }
    if (kind === 'retardation') {
      if (R < 1.25) again();
      return num({ prompt: 'Groundwater carries dissolved ' + c[0] + ' through ' + a[0] + ' with ' + ground + '. The distribution coefficient of ' + c[0] + ' between the grains and the water is ' + fx(kd, 2) + ' mL/g. What is its retardation factor? Answer to three significant figures.',
        answer: R, sf: 3, unit: '', hints: ['The factor compares all of the substance, dissolved and clinging to grains, with the part that is dissolved.', lawR + ', where mL/g and cm³/g are the same.'],
        why: tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(kd, 2) + '}{' + fx(n, 2) + '} = ' + sg(R, 3)) + '. The plume moves ' + sg(R, 2) + ' times more slowly than the water, because at any moment only ' + fx(100 / R, 0) + '% of the ' + c[0] + ' is dissolved.',
        meta: { kind: kind, py: 'earth.retardation(' + kd + ', ' + rho + ', ' + n + ')' } });
    }
    if (kind === 'field test') {
      const days = r.step(60, 720, 10), xw = roundTo(2 * days * r.step.apply(null, a[1]) * r.step.apply(null, a[3]) / n, 0) / 2, xs = roundTo(xw / R, 1), Rt = xw / xs, k = (Rt - 1) * n / rho, tracer = r.pick(['bromide', 'chloride']);
      if (Rt < 1.25 || xs < 2 || xw < 8 || xw > 90) again();
      return num({ prompt: 'In a field test, ' + tracer + ' and ' + c[0] + ' are released together into an aquifer of ' + a[0] + '. The ' + tracer + ' moves with the water. After ' + days + ' days the center of the ' + tracer + ' has gone ' + fx(xw, 1) + ' m and the center of the ' + c[0] + ' ' + fx(xs, 1) + ' m. The aquifer has ' + ground + '. What is the distribution coefficient of ' + c[0] + ' there? Answer in mL/g to two significant figures.',
        answer: k, sf: 2, unit: 'mL/g', hints: ['The two distances, covered in the same time, give the retardation factor.', 'Solve ' + lawR + ' for ' + tex('K_\\mathrm{d}') + '.'],
        why: tex('R = ' + fx(xw, 1) + '/' + fx(xs, 1) + ' = ' + sg(Rt, 3)) + ', so ' + tex('K_\\mathrm{d} = \\dfrac{(R - 1)n}{\\rho_\\mathrm{b}} = \\dfrac{' + sg(Rt - 1, 3) + ' \\times ' + fx(n, 2) + '}{' + fx(rho, 2) + '} = ' + sg(k, 2)) + ' mL/g. Forgetting to take away the 1, which stands for the dissolved part, would give ' + sg(Rt * n / rho, 2) + ' mL/g.',
        meta: { kind: kind, py: 'earth.solve(lambda kd: earth.retardation(kd, ' + rho + ', ' + n + ') - ' + xw + ' / ' + xs + ', 0, 50)' } });
    }
    const K = r.step.apply(null, a[1]), i = r.step.apply(null, a[3]), x = r.step(60, 500, 10), v = K * i / n, t = x * R / v / 365;
    if (R < 1.2 || t < 1.2 || t > 95) again();
    return num({ prompt: r.pick(['A tank leaks ', 'An old dump leaks ']) + c[0] + ' into an aquifer of ' + a[0] + ', ' + x + ' m up the gradient from a well. The aquifer has a hydraulic conductivity of ' + K + ' m/day, ' + ground + ', and the gradient is ' + (i < 0.001 ? fx(i, 4) : String(i)) + '. The distribution coefficient of ' + c[0] + ' is ' + fx(kd, 2) + ' mL/g. How long does the center of the plume take to reach the well, if nothing breaks the ' + c[0] + ' down on the way? Take a year as 365 days. Answer in years to three significant figures.',
      answer: t, sf: 3, unit: 'years', hints: ['Find the speed of the water first, then how much more slowly the plume moves.', 'The water moves at ' + tex('Ki/n') + ', and the plume ' + lawR + ' times more slowly.'],
      why: 'The water moves at ' + tex('\\dfrac{' + K + ' \\times ' + (i < 0.001 ? fx(i, 4) : String(i)) + '}{' + fx(n, 2) + '} = ' + sg(v, 3)) + ' m/day, and ' + tex('R = 1 + \\dfrac{' + fx(rho, 2) + ' \\times ' + fx(kd, 2) + '}{' + fx(n, 2) + '} = ' + sg(R, 3)) + ', so ' + tex('t = \\dfrac{' + x + ' \\times ' + sg(R, 3) + '}{' + sg(v, 3) + ' \\times 365} = ' + sg(t, 3)) + ' years. The water itself makes the trip in ' + sg(t / R, 2) + (sg(t / R, 2) === '1.0' ? ' year.' : ' years.'),
      meta: { kind: kind, py: x + ' * earth.retardation(' + kd + ', ' + rho + ', ' + n + ') / (365 * earth.seepage_velocity(' + K + ', ' + i + ', ' + n + '))' } });
  };
