  // ---------------------------------------------------------------------------------------------------------------------
  // S10, engineering geology: weights and voids of soil samples, effective stress, consolidation settlement, long slopes with water
  // ---------------------------------------------------------------------------------------------------------------------
  // a number inside math with a negative one in parentheses; the distance of x from the nearest rounding boundary at d decimals,
  // in units of the last place; two significant figures as a number
  const s10P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  const s10Edge = function (x, d) { const u = Math.abs(x) * Math.pow(10, d); return Math.abs(u - Math.floor(u) - 0.5); };
  const s10Two = function (x) { return Number(x.toPrecision(2)); };
  // a product such as 18.1 x 1.5 in full: one decimal, or two where it has two
  const s10Full = function (x) { return fx(x, Math.abs(10 * x - Math.round(10 * x)) < 1e-6 ? 1 : 2); };
  const S10W = 9.81;                                                        // unit weight of water, kN/m³, as the prompts print it

  // soils: [what it is, density of the grains (g/cm³), void ratio, share of the voids filled with water]
  const s10Soils = [
    ['silty sand', [2.65, 2.68, 0.01], [0.42, 0.78, 0.01], [0.30, 0.70, 0.01]],
    ['lean clay', [2.70, 2.74, 0.01], [0.60, 1.05, 0.01], [0.75, 0.96, 0.01]],
    ['soft lake clay', [2.70, 2.78, 0.01], [1.15, 1.95, 0.01], [0.95, 0.99, 0.01]],
    ['glacial till', [2.68, 2.72, 0.01], [0.26, 0.45, 0.01], [0.60, 0.95, 0.01]]
  ];
  G['S10-02'] = function (r) {
    const kind = r.pick(['void ratio', 'saturated unit weight', 'added water', 'worksheet', 'tightest packing']);
    if (kind === 'saturated unit weight') {
      const w = r.pick([['The silty sand of a hillside', 'Weeks of rain fill all of its voids'], ['The silty sand behind a retaining wall', 'A blocked drain lets all of its voids fill'], ['The silty sand of a road fill', 'A flood beside the road fills all of its voids']]);
      const Gs = r.step(2.65, 2.70, 0.01), wc = r.int(6, 16), g0 = roundTo(Gs * S10W * (1 + wc / 100) / (1 + r.step(0.45, 0.85, 0.01)), 1), gd = g0 / (1 + wc / 100), e = Gs * S10W / gd - 1, n = e / (1 + e), g = gd + n * S10W;
      if (wc / 100 * Gs / e > 0.8 || g - g0 < 0.8) again();
      return num({ prompt: w[0] + ' has a unit weight of ' + fx(g0, 1) + ' kN/m³ at a water content of ' + wc + '%. Its grains have a specific gravity of ' + fx(Gs, 2) + ', and water weighs 9.81 kN/m³. ' + w[1] + ' with water, and the volume of the soil stays the same. What is its unit weight now? Answer in kN/m³ to one decimal place.',
        answer: g, dp: 1, tol: 0.1, unit: 'kN/m³', hints: ['The grains stay as they are. Find the dry unit weight and the share of the volume that is voids, then fill the voids with water.', tex('\\gamma_d = \\dfrac{\\gamma}{1 + w}') + ', ' + tex('e = \\dfrac{G_s\\gamma_w}{\\gamma_d} - 1') + ' and ' + tex('n = \\dfrac{e}{1 + e}') + '.'],
        why: tex('\\gamma_d = ' + fx(g0, 1) + '/' + fx(1 + wc / 100, 2) + ' = ' + fx(gd, 2)) + ' kN/m³, ' + tex('e = \\dfrac{' + fx(Gs, 2) + ' \\times 9.81}{' + fx(gd, 2) + '} - 1 = ' + fx(e, 3)) + ' and ' + tex('n = ' + fx(n, 3)) + '. With the voids full, ' + tex('\\gamma = ' + fx(gd, 2) + ' + ' + fx(n, 3) + ' \\times 9.81 = ' + fx(g, 1)) + ' kN/m³, or about ' + fx(g * 6.366, 0) +
          ' pounds per cubic foot. The soil is ' + fx(100 * (g / g0 - 1), 0) + '% heavier, and the pressure of the water in its voids weakens it as well.',
        meta: { kind: kind, py: '(' + Gs + ' + ' + (roundTo(Gs - 1, 2)) + ' * 0 + (' + Gs + ' * 9.81 * (1 + ' + wc + ' / 100) / ' + g0 + ' - 1)) * 9.81 / (' + Gs + ' * 9.81 * (1 + ' + wc + ' / 100) / ' + g0 + ')' } });
    }
    if (kind === 'added water') {
      const w1 = r.int(4, 10), w2 = w1 + r.int(3, 7), g0 = r.step(15.4, 18, 0.1), gd = g0 / (1 + w1 / 100), dry = 1000 * gd * (w2 - w1) / 100 / S10W, wet = 1000 * g0 * (w2 - w1) / 100 / S10W;
      return num({ prompt: 'Soil for ' + r.pick(['a road fill', 'a small earth dam', 'the pad of a warehouse']) + ' has a unit weight of ' + fx(g0, 1) + ' kN/m³ in the borrow pit, at a water content of ' + w1 + '%. It must be brought to a water content of ' + w2 + '% before it is rolled. How much water must be added to each cubic meter of soil from the pit? Water weighs 9.81 kN/m³, and a cubic meter is 1,000 liters. Answer in liters, to the nearest liter.',
        answer: dry, dp: 0, tol: 1, unit: 'liters', hints: ['A water content is the weight of the water divided by the weight of the dry soil. Adding water does not change the dry soil.', 'Find the dry unit weight, ' + tex('\\gamma_d = \\gamma/(1 + w)') + ', and take the difference between the two water contents of it.'],
        why: tex('\\gamma_d = ' + fx(g0, 1) + '/' + fx(1 + w1 / 100, 2) + ' = ' + fx(gd, 2)) + ' kN/m³, so each cubic meter needs ' + tex(fx(gd, 2) + ' \\times ' + fx((w2 - w1) / 100, 2) + ' = ' + fx(gd * (w2 - w1) / 100, 3)) + ' kN of water, and ' + tex('1000 \\times ' + fx(gd * (w2 - w1) / 100, 3) + '/9.81 = ' + fx(dry, 0)) + ' liters. Taking ' + (w2 - w1) + '% of the moist weight instead of the dry weight would give ' + fx(wet, 0) + ' liters.',
        meta: { kind: kind, py: '1000 * ' + g0 + ' / 9.81 * ((1 + ' + w2 + ' / 100) / (1 + ' + w1 + ' / 100) - 1)' } });
    }
    if (kind === 'tightest packing') {
      const gr = r.step(16.9, 18.2, 0.1), wr = r.int(9, 13), soil = r.pick(['silty sand', 'sandy silt']);
      const four = [[gr, wr], [gr - r.step(0.4, 1.1, 0.1), wr + r.int(5, 9)], [gr - r.step(0.8, 2, 0.1), wr - r.int(4, 6)], [gr - r.step(0.6, 1.8, 0.1), wr + r.int(-2, 3)]].map(function (x) { const g = roundTo(x[0] * (1 + x[1] / 100), 1); return { g: g, w: x[1], d: g / (1 + x[1] / 100) }; });
      const full = function (x) { return x.w / 100 * 2.67 / (2.67 * S10W / x.d - 1); }, top = Math.max.apply(null, four.map(function (x) { return x.g; }));
      // the heaviest and the driest must both be wrong, and none may hold more water than its voids
      if (four[1].g !== top || four[0].g > top - 0.2 || four.slice(1).some(function (x) { return x.d > four[0].d - 0.35; }) || four.some(function (x) { return full(x) > 0.96; })) again();
      const say = function (x) { return fx(x.g, 1) + ' kN/m³ at a water content of ' + x.w + '%'; };
      return mc(r, { prompt: 'Four samples come from one layer of ' + soil + ', so their grains have the same density. Each is listed with its unit weight as it came out of the ground and its water content. Which sample is packed most tightly, with the lowest void ratio?',
        right: say(four[0]), wrong: four.slice(1).map(say),
        hints: ['The weight as it came out of the ground includes water, and water does not pack the grains.', 'Compare the dry unit weights, ' + tex('\\gamma_d = \\gamma/(1 + w)') + '.'],
        why: 'The dry unit weights are ' + four.slice().sort(function (a, b) { return b.d - a.d; }).map(function (x, i) { return tex(fx(x.g, 1) + '/' + fx(1 + x.w / 100, 2) + ' = ' + fx(x.d, 1)); }).join(', ') + ' kN/m³, and the highest belongs to the tightest packing. The heaviest sample owes its weight to water, and the driest one is packed more loosely.',
        meta: { kind: kind } });
    }
    const s = r.pick(s10Soils), rho = r.step.apply(null, s[1]), e0 = r.step.apply(null, s[2]), V = r.int(180, 920), Ms = Math.round(rho * V / (1 + e0)), M = Ms + Math.round(r.step.apply(null, s[3]) * e0 * Ms / rho);
    if (kind === 'void ratio') {
      const oven = r.int(0, 1) === 1, wc = roundTo(100 * (M - Ms) / Ms, 1), md = oven ? Ms : M / (1 + wc / 100), Vs = md / rho, e = V / Vs - 1;
      return num({ prompt: (oven ? 'A tube holds ' + V + ' cm³ of ' + s[0] + ' with a mass of ' + M + ' g. After a day in the oven the same soil has a mass of ' + Ms + ' g.' : 'A sample of ' + s[0] + ' has a volume of ' + V + ' cm³, a mass of ' + M + ' g and a water content of ' + fx(wc, 1) + '%.') + ' Its grains have a density of ' + fx(rho, 2) + ' g/cm³. What is the void ratio of the soil in the ground? Answer to two decimal places.',
        answer: e, dp: 2, tol: 0.01, unit: '', hints: [oven ? 'Only the dry mass belongs to the grains.' : 'The mass includes water. The dry mass is the whole mass divided by ' + tex('1 + w') + '.', 'The dry mass and the density of the grains give the volume of the grains. The rest of the sample is voids, and ' + tex('e = V_v/V_s') + '.'],
        why: (oven ? '' : tex('M_s = ' + M + '/' + fx(1 + wc / 100, 3) + ' = ' + fx(md, 1)) + ' g. ') + 'The grains fill ' + tex(fx(md, oven ? 0 : 1) + '/' + fx(rho, 2) + ' = ' + fx(Vs, 1)) + ' cm³ and the voids ' + tex(V + ' - ' + fx(Vs, 1) + ' = ' + fx(V - Vs, 1)) + ' cm³, so ' + tex('e = ' + fx(V - Vs, 1) + '/' + fx(Vs, 1) + ' = ' + fx(e, 2)) + '. ' +
          (e > 1.05 ? 'The voids take up more room than the grains, which is usual in soft clay.' : 'The porosity compares the same voids with the whole volume and is ' + fx(100 * e / (1 + e), 0) + '%.'),
        meta: { kind: kind, py: V + ' * ' + rho + ' / ' + (oven ? Ms : '(' + M + ' / (1 + ' + wc + ' / 100))') + ' - 1' } });
    }
    const w = 100 * (M - Ms) / Ms, g0 = S10W * M / V, gd = S10W * Ms / V, Vv = V - Ms / rho, n = 100 * Vv / V, sat = 100 * (M - Ms) / Vv;
    if (sat > 99 || [w, g0, gd].some(function (x) { return s10Edge(x, 1) < 0.04; })) again();
    return tb({ prompt: r.pick(['A block of ', 'A core of ']) + s[0] + ' has a volume of ' + V + ' cm³ and a mass of ' + M + ' g. Dried in an oven, it has a mass of ' + Ms + ' g. Its grains have a density of ' + fx(rho, 2) + ' g/cm³ and water has 1.00 g/cm³. A density of 1 g/cm³ corresponds to a unit weight of 9.81 kN/m³. Fill in the worksheet, every number to one decimal place.',
      header: ['Property', 'Value'], rows: [['Water content (%)', { v: w, dp: 1, tol: 0.1 }], ['Unit weight in the ground (kN/m³)', { v: g0, dp: 1, tol: 0.1 }], ['Dry unit weight (kN/m³)', { v: gd, dp: 1, tol: 0.1 }], ['Porosity (%)', { v: n, dp: 1, tol: 0.1 }], ['Degree of saturation (%)', { v: sat, dp: 1, tol: 0.1 }]],
      hints: ['Three volumes and masses settle everything: the grains, the water and the whole sample.', 'Water content compares the water with the dry mass, porosity compares the voids with the whole volume, and saturation compares the water with the voids.'],
      why: 'The water has a mass of ' + tex(M + ' - ' + Ms + ' = ' + (M - Ms)) + ' g and the grains a volume of ' + tex(Ms + '/' + fx(rho, 2) + ' = ' + fx(Ms / rho, 1)) + ' cm³, which leaves ' + fx(Vv, 1) + ' cm³ of voids. So ' + tex('w = ' + (M - Ms) + '/' + Ms + ' = ' + fx(w, 1) + '\\%') + ', ' + tex('\\gamma = 9.81 \\times ' + M + '/' + V + ' = ' + fx(g0, 1)) + ' and ' + tex('\\gamma_d = 9.81 \\times ' + Ms + '/' + V + ' = ' + fx(gd, 1)) + ' kN/m³, ' +
        tex('n = ' + fx(Vv, 1) + '/' + V + ' = ' + fx(n, 1) + '\\%') + ' and ' + tex('S = ' + (M - Ms) + '/' + fx(Vv, 1) + ' = ' + fx(sat, 1) + '\\%') + '. ' + (sat > 90 ? 'The voids are nearly full, as they are below a water table.' : sat > 65 ? 'Air still fills part of the voids, so the soil could take up more water.' : 'Much of the space between the grains holds air, so rain would make this soil a good deal heavier.'),
      meta: { kind: kind, py: '(lambda M, Ms, V, rho: [100 * (M / Ms - 1), 9.81 * M / V, 9.81 * Ms / V, 100 - 100 * Ms / (rho * V), 100 * (M - Ms) * rho / (rho * V - Ms)])(' + M + ', ' + Ms + ', ' + V + ', ' + rho + ')' } });
  };

  // two layers: [upper soil, its unit weight above and below the water table (kN/m³), lower soil, its unit weight]
  const s10Ground = [
    ['sand', [16.4, 18, 0.1], [19, 20.4, 0.1], 'soft clay', [15.8, 17.6, 0.1]],
    ['silty sand', [17, 18.4, 0.1], [19.4, 20.6, 0.1], 'stiff clay', [18.6, 20, 0.1]],
    ['gravel', [18, 19.4, 0.1], [20.6, 21.8, 0.1], 'lake clay', [16.2, 18, 0.1]]
  ];
  G['S10-03'] = function (r) {
    const kind = r.pick(['effective stress', 'worksheet', 'depth', 'pit', 'change']);
    if (kind === 'pit') {
      const H = r.step(7, 16, 0.5), g = r.step(17.6, 20, 0.1), a = r.step(-3, 1.5, 0.5), u = S10W * (H + a), left = u / g, D = H - left;
      if (D < 1.5 || left < 2) again();
      return num({ prompt: 'A pit is to be dug in a layer of clay ' + fx(H, 1) + ' m thick that weighs ' + fx(g, 1) + ' kN/m³. Below the clay lies sand with water under pressure: in a pipe set in the sand the water rises to ' + (a < 0 ? fx(-a, 1) + ' m below the ground surface' : a > 0 ? fx(a, 1) + ' m above the ground surface' : 'the level of the ground surface') + '. Water weighs 9.81 kN/m³. How deep can a wide, dry pit go before the effective stress at the top of the sand falls to zero? Answer in meters to one decimal place.',
        answer: D, dp: 1, tol: 0.1, unit: 'm', hints: ['At that point the clay left under the pit weighs just as much as the water in the sand pushes up.', 'The water pushes with 9.81 kN/m³ times its height above the top of the sand. Divide that by the unit weight of the clay to get the thickness that must stay.'],
        why: 'The water pushes up with ' + tex('9.81 \\times ' + fx(H + a, 1) + ' = ' + fx(u, 1)) + ' kPa, so ' + tex(fx(u, 1) + '/' + fx(g, 1) + ' = ' + fx(left, 2)) + ' m of clay must stay, and ' + tex(fx(H, 1) + ' - ' + fx(left, 2) + ' = ' + fx(D, 1)) + ' m can be dug. At that depth the floor of the pit would heave, so a real pit stops well above it, or wells lower the pressure first.',
        meta: { kind: kind, py: 'earth.solve(lambda D: ' + g + ' * (' + H + ' - D) - 9.81 * (' + H + ' + (' + a + ')), 0, ' + H + ')' } });
    }
    if (kind === 'change') {
      const d = r.step(1.5, 5, 0.5), g = r.step(17, 19.6, 0.1), up = S10W * d, soil = g * d, net = (g - S10W) * d;
      const plus = function (x) { return 'It rises by ' + fx(x, 1) + ' kPa'; }, minus = function (x) { return 'It falls by ' + fx(x, 1) + ' kPa'; }, none = 'It does not change';
      const depth = r.int(6, 9) + ' m below the ';
      const c = r.pick([
        ['The bed of a lake is clay that weighs G kN/m³. The lake rises by D m and stays there, and the pore pressures settle to match. What happens to the vertical effective stress ' + depth + 'bed?', none, [plus(up), minus(up), plus(soil)],
          'The extra water adds ' + tex('9.81 \\times D = U') + ' kPa to the total stress and the same to the pore pressure, so the difference between them stays as it was. A deeper lake does not press the grains of its bed together.'],
        ['New drains lower the water table in a clay plain by D m, and the pore pressures settle to match. The clay above the new water table stays full of water by capillarity, so all of it still weighs G kN/m³. What happens to the vertical effective stress ' + depth + 'ground, where the clay is still below the water table?', plus(up), [minus(up), none, plus(soil)],
          'The total stress stays the same, because the clay weighs what it did. The pore pressure falls by ' + tex('9.81 \\times D = U') + ' kPa, and the grains take up that much. This is how draining or pumping makes land sink.'],
        ['Irrigation raises the water table under a field of silt by D m, and the pore pressures settle to match. The silt above was already full of water by capillarity, so all of it still weighs G kN/m³. What happens to the vertical effective stress ' + depth + 'ground, which was below the water table all along?', minus(up), [plus(up), none, minus(soil)],
          'The total stress stays the same, because the silt weighs what it did. The pore pressure rises by ' + tex('9.81 \\times D = U') + ' kPa, and the grains carry that much less. Wetter ground is weaker ground for this reason.'],
        ['A wide fill D m high that weighs G kN/m³ is placed in a few days on soft clay full of water. The water table stays at the top of the clay. What happens to the vertical effective stress in the middle of the thick clay in those few days?', none, [plus(soil), plus(net), minus(soil)],
          'The fill adds ' + tex('G \\times D = A') + ' kPa to the total stress, but the water cannot leave the clay in a few days, so the pore pressure takes the whole load at first. The grains take it over slowly, as the water drains.'],
        ['A wide fill D m high that weighs G kN/m³ was placed on soft clay years ago, and the extra pore pressure has long since drained away. The water table stays at the top of the clay. How does the vertical effective stress in the clay change from before the fill to now?', plus(soil), [none, plus(net), minus(soil)],
          'The fill adds ' + tex('G \\times D = A') + ' kPa to the total stress. The pore pressure is back where it was, so the grains carry all of the load. The fill stands above the water table, so its full weight counts.']
      ]);
      if (d > 3 && / in a few days on soft clay/.test(c[0])) again();                                             // a higher fill would break through soft clay
      const put = function (s) { return s.replace(/\bD\b/g, fx(d, 1)).replace(/\bG\b/g, fx(g, 1)).replace(/\bU\b/g, fx(up, 1)).replace(/\bA\b(?=\$)/g, fx(soil, 1)); };
      return mc(r, { prompt: put(c[0]) + ' Water weighs 9.81 kN/m³.', right: c[1], wrong: c[2],
        hints: ['Ask separately what happens to the total stress and what happens to the pore pressure.', 'The effective stress is the total stress minus the pore pressure.'],
        why: put(c[3]), meta: { kind: kind } });
    }
    if (kind === 'depth') {
      const q = r.pick([['silty sand', [17, 18.4, 0.1], [19.4, 20.6, 0.1]], ['silt', [16, 17.5, 0.1], [18.2, 19.6, 0.1]]]), gm = r.step.apply(null, q[1]), gs = r.step.apply(null, q[2]), zw = r.step(1, 4, 0.5), X = r.step(60, 180, 5), at = gm * zw, z = zw + (X - at) / (gs - S10W);
      if (z < zw + 2 || z > 20) again();
      return num({ prompt: 'A deep bed of ' + q[0] + ' weighs ' + fx(gm, 1) + ' kN/m³ above the water table, which is ' + fx(zw, 1) + ' m down, and ' + fx(gs, 1) + ' kN/m³ below it. The water stands still and weighs 9.81 kN/m³. ' + r.pick(['A laboratory wants a sample from the depth where the vertical effective stress is ', 'An instrument must be set at the depth where the vertical effective stress is ']) + X + ' kPa. How deep is that below the ground? Answer in meters to one decimal place.',
        answer: z, dp: 1, tol: 0.1, unit: 'm', hints: ['Find the effective stress at the water table first. Is it already enough?', 'Below the water table each meter adds only the unit weight of the soil minus that of water.'],
        why: 'At the water table the effective stress is ' + tex(fx(gm, 1) + ' \\times ' + fx(zw, 1) + ' = ' + fx(at, 1)) + ' kPa. Below it each meter adds ' + tex(fx(gs, 1) + ' - 9.81 = ' + fx(gs - S10W, 2)) + ' kPa, so ' + tex('z = ' + fx(zw, 1) + ' + \\dfrac{' + X + ' - ' + fx(at, 1) + '}{' + fx(gs - S10W, 2) + '} = ' + fx(z, 1)) + ' m. If the water table were far below, the same stress would come at ' + fx(X / gm, 1) + ' m.',
        meta: { kind: kind, py: 'earth.solve(lambda z: ' + gm + ' * ' + zw + ' + ' + gs + ' * (z - ' + zw + ') - 9.81 * (z - ' + zw + ') - ' + X + ', ' + zw + ', 60)' } });
    }
    const t = r.pick(s10Ground), gm = r.step.apply(null, t[1]), gs = r.step.apply(null, t[2]), gc = r.step.apply(null, t[4]), step = kind === 'worksheet' ? 1 : 0.5;
    const d1 = r.step(4, 9, step), zw = r.step(1, d1 - 1, step), z = d1 + r.step(1, 7, step), f = function (x) { return fx(x, step === 1 ? 0 : 1); };
    const total = function (x) { return gm * zw + gs * (Math.min(x, d1) - zw) + gc * Math.max(0, x - d1); }, pore = function (x) { return S10W * (x - zw); };
    if (gs - gm < 1.2) again();
    const site = 'Below a level site, ' + f(d1) + ' m of ' + t[0] + ' covers ' + t[3] + ', and the water table is ' + f(zw) + ' m down. The ' + t[0] + ' weighs ' + fx(gm, 1) + ' kN/m³ above the water table and ' + fx(gs, 1) + ' kN/m³ below it, and the ' + t[3] + ' weighs ' + fx(gc, 1) + ' kN/m³. The water stands still and weighs 9.81 kN/m³. ';
    const hints = ['Add up the weight of every layer above the point for the total stress. The pore pressure depends only on the depth below the water table.', "The effective stress is " + tex("\\sigma' = \\sigma - u") + ', with ' + tex('u = 9.81') + ' kN/m³ times the depth below the water table.'];
    if (kind === 'worksheet') {
      const zs = [d1, z];
      if (zs.some(function (x) { return s10Edge(pore(x), 1) < 0.05; })) again();
      return tb({ prompt: site + 'Fill in the vertical stresses at the bottom of the ' + t[0] + ' and at a depth of ' + f(z) + ' m, in kPa to one decimal place.',
        header: ['Depth', 'Total stress (kPa)', 'Pore pressure (kPa)', 'Effective stress (kPa)'], rows: zs.map(function (x) { return [f(x) + ' m', { v: total(x), dp: 1 }, { v: pore(x), dp: 1 }, { v: total(x) - pore(x), dp: 1 }]; }),
        hints: hints,
        why: 'At ' + f(d1) + ' m ' + tex('\\sigma = ' + fx(gm, 1) + ' \\times ' + f(zw) + ' + ' + fx(gs, 1) + ' \\times ' + f(d1 - zw) + ' = ' + fx(total(d1), 1)) + ' kPa and ' + tex('u = 9.81 \\times ' + f(d1 - zw) + ' = ' + fx(pore(d1), 1)) + ' kPa. The ' + t[3] + ' adds ' + tex(fx(gc, 1) + ' \\times ' + f(z - d1) + ' = ' + fx(gc * (z - d1), 1)) + ' kPa to the total stress, and ' + tex('u = 9.81 \\times ' + f(z - zw) + ' = ' + fx(pore(z), 1)) +
          ' kPa at ' + f(z) + ' m. Between the two depths the total stress grows by ' + fx(gc * (z - d1), 1) + ' kPa but the effective stress by only ' + fx((gc - S10W) * (z - d1), 1) + ' kPa.',
        meta: { kind: kind, py: '[x for z in (' + d1 + ', ' + z + ') for s, u in [(' + gs + ' * min(z, ' + d1 + ') - ' + roundTo(gs - gm, 1) + ' * ' + zw + ' + ' + gc + ' * max(0, z - ' + d1 + '), 9.81 * (z - ' + zw + '))] for x in (s, u, s - u)]' } });
    }
    const s = total(z), u = pore(z), se = s - u;
    return num({ prompt: site + 'What is the vertical effective stress ' + f(z) + ' m below the ground? Answer in kPa to one decimal place.',
      answer: se, dp: 1, unit: 'kPa', hints: hints,
      why: tex('\\sigma = ' + fx(gm, 1) + ' \\times ' + f(zw) + ' + ' + fx(gs, 1) + ' \\times ' + f(d1 - zw) + ' + ' + fx(gc, 1) + ' \\times ' + f(z - d1) + ' = ' + fx(s, 2)) + ' kPa and ' + tex('u = 9.81 \\times ' + f(z - zw) + ' = ' + fx(u, 2)) + ' kPa, so ' + tex("\\sigma' = " + fx(s, 2) + ' - ' + fx(u, 2) + ' = ' + fx(se, 1)) + ' kPa. The water carries ' + fx(100 * u / s, 0) + '% of the total stress, and only the rest presses the grains together.',
      meta: { kind: kind, py: gm + ' * ' + zw + ' + (' + gs + ' - 9.81) * (' + d1 + ' - ' + zw + ') + (' + gc + ' - 9.81) * (' + z + ' - ' + d1 + ')' } });
  };

  G['S10-04'] = function (r) {
    const kind = r.pick(['settlement', 'compression index', 'allowable load', 'sublayers', 'second stage']);
    const e0 = r.step(0.85, 1.75, 0.05), Cc = roundTo((e0 - 0.35) * r.step(0.42, 0.56, 0.02), 2), H = r.step(2, 8, 0.5);          // softer clay is more compressible
    const law = tex("S = \\dfrac{C_c H}{1 + e_0}\\log_{10}\\dfrac{\\sigma'_1}{\\sigma'_0}");
    if (kind === 'compression index') {
      const s = r.pick([[50, 100], [50, 200], [100, 200], [100, 400], [200, 400], [80, 320], [150, 300], [100, 300]]), e1 = roundTo(e0 + r.step(-0.04, 0.04, 0.001), 3), e2 = roundTo(e1 - Cc * Math.log10(s[1] / s[0]), 3), k = (e1 - e2) / Math.log10(s[1] / s[0]);
      return num({ prompt: 'A sample of ' + r.pick(['soft lake clay', 'soft marine clay']) + ' is loaded in an oedometer beyond any stress it has carried before. Its void ratio comes to rest at ' + fx(e1, 3) + ' under ' + s[0] + ' kPa and at ' + fx(e2, 3) + ' under ' + s[1] + ' kPa. What is its compression index? Answer to two decimal places.',
        answer: k, dp: 2, unit: '', hints: ['Plotted against the logarithm of the stress, the void ratio of such a clay falls along a straight line. The index is its slope.', tex("C_c = \\dfrac{e_1 - e_2}{\\log_{10}(\\sigma'_2/\\sigma'_1)}") + '.'],
        why: tex('C_c = \\dfrac{' + fx(e1, 3) + ' - ' + fx(e2, 3) + '}{\\log_{10}(' + s[1] + '/' + s[0] + ')} = \\dfrac{' + fx(e1 - e2, 3) + '}{' + fx(Math.log10(s[1] / s[0]), 3) + '} = ' + fx(k, 2)) + '. The index is the loss of void ratio for a tenfold rise in stress, and here the stress rose only ' + (s[1] / s[0] === 2 ? 'twofold' : s[1] / s[0] === 3 ? 'threefold' : 'fourfold') + '.',
        meta: { kind: kind, py: '(' + e1 + ' - ' + e2 + ') * math.log(10) / math.log(' + s[1] + ' / ' + s[0] + ')' } });
    }
    if (kind === 'sublayers') {
      const h = r.pick([1.5, 2, 2.5, 3]), gb = r.step(6.5, 8.5, 0.5), top = r.int(32, 60), s0 = [0, 1, 2].map(function (i) { return Math.round(top + gb * h * i); }), a = r.int(40, 80), k = r.step(0.7, 0.86, 0.02), ds = [a, Math.round(a * k), Math.round(a * k * k)];
      const S = s0.map(function (s, i) { return 100 * Cc * h / (1 + e0) * Math.log10((s + ds[i]) / s); }), all = S[0] + S[1] + S[2];
      if (Math.abs(S.reduce(function (x, y) { return x + roundTo(y, 1); }, 0) - all) > 0.06 || S[2] < 2) again();
      const name = ['Top', 'Middle', 'Bottom'];
      return tb({ prompt: 'A thick layer of soft clay will carry a new ' + r.pick(['storage tank', 'grain silo']) + '. The load spreads with depth, so the clay is divided into three parts, each ' + fx(h, 1) + ' m thick. All of it has a void ratio of ' + fx(e0, 2) + ' and a compression index of ' + fx(Cc, 2) + ', and it has never carried more than it does now. From the effective stresses at the middle of each part, find how much each part and the whole layer will settle, in centimeters to one decimal place.',
        header: ['Part of the clay', 'Stress now (kPa)', 'Added stress (kPa)', 'Settlement (cm)'], rows: name.map(function (x, i) { return [x + ' ' + fx(h, 1) + ' m', String(s0[i]), String(ds[i]), { v: S[i], dp: 1, tol: 0.1 }]; }).concat([['Whole layer', '', '', { v: all, dp: 1, tol: 0.1 }]]),
        hints: ['The final stress is the stress now plus the added stress. Only their ratio enters.', law + ', with ' + tex('H') + ' the thickness of one part.'],
        why: 'For the top part ' + tex('S = \\dfrac{' + fx(Cc, 2) + ' \\times ' + fx(100 * h, 0) + '\\ \\text{cm}}{1 + ' + fx(e0, 2) + '}\\log_{10}\\dfrac{' + (s0[0] + ds[0]) + '}{' + s0[0] + '} = ' + fx(S[0], 1)) + ' cm, and the others follow in the same way. Together they make ' + fx(all, 1) + ' cm. The top part gives ' + fx(100 * S[0] / all, 0) + '% of it, because it carries the least now and receives the most.',
        meta: { kind: kind, py: '(lambda q: q + [sum(q)])([' + s0.map(function (s, i) { return '100 * ' + h + ' * ' + Cc + ' * math.log(1 + ' + ds[i] + ' / ' + s + ') / math.log(10) / (1 + ' + e0 + ')'; }).join(', ') + '])' } });
    }
    const s0 = r.step(40, 150, 5);
    if (kind === 'second stage') {
      const ds = r.step(30, 90, 5), f1 = Math.log10((s0 + ds) / s0), f2 = Math.log10((s0 + 2 * ds) / (s0 + ds)), S1 = 10 * Math.round(100 * Cc * H / (1 + e0) * f1), S2 = S1 * f2 / f1;
      const vals = [S2, S1, S1 + S2].concat([r.pick([S1 * s0 / (s0 + ds), S1 * (s0 + 2 * ds) / (s0 + ds)])]).map(s10Two), say = function (x) { return 'About ' + x + ' mm'; };
      if (S1 < 80 || S1 > 900 || !spread(vals, 0.1)) again();
      return mc(r, { prompt: r.pick(['A wide road fill', 'A wide fill for a new neighborhood']) + ' added ' + ds + ' kPa to a layer of soft clay that had never carried more than the ' + s0 + ' kPa it had at its middle. In the years since, the layer has settled ' + S1 + ' mm, and the settlement is complete. Now a second fill with the same weight will be placed on the first. How much more will the layer settle?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['The second fill starts from a higher stress than the first did.', 'Settlement goes as the logarithm of the final stress over the initial stress, so compare the two logarithms.'],
        why: tex(S1 + ' \\times \\dfrac{\\log_{10}(' + (s0 + 2 * ds) + '/' + (s0 + ds) + ')}{\\log_{10}(' + (s0 + ds) + '/' + s0 + ')} = ' + S1 + ' \\times \\dfrac{' + fx(f2, 3) + '}{' + fx(f1, 3) + '} = ' + vals[0]) + ' mm. Clay stiffens as it is squeezed, so an equal load adds less each time.',
        meta: { kind: kind } });
    }
    const clay = function (what) { return what + ' on a layer of clay ' + fx(H, 1) + ' m thick. At the middle of the clay the effective stress is ' + s0 + ' kPa, the most it has ever been. The clay has a void ratio of ' + fx(e0, 2) + ' and a compression index of ' + fx(Cc, 2) + '. '; };
    if (kind === 'allowable load') {
      const S = r.pick([25, 30, 40, 50, 60, 75, 80, 100, 120]), x = S * (1 + e0) / (1000 * Cc * H), add = s0 * (Math.pow(10, x) - 1);
      if (add < 10 || add > 95) again();
      return num({ prompt: clay(r.pick(['The site for a warehouse lies', 'The site for a water tank lies'])) + 'The ' + 'layer may settle by no more than ' + S + ' mm. How much stress can be added at the middle of the clay? Answer in kPa, to the nearest kilopascal.',
        answer: add, dp: 0, tol: 1, unit: 'kPa', hints: ['Put the greatest settlement into the settlement equation. The final stress is then the only unknown.', 'From ' + law + ' find the logarithm first, then raise 10 to it.'],
        why: tex("\\log_{10}\\dfrac{\\sigma'_1}{\\sigma'_0} = \\dfrac{" + fx(S / 1000, 3) + ' \\times (1 + ' + fx(e0, 2) + ')}{' + fx(Cc, 2) + ' \\times ' + fx(H, 1) + '} = ' + fx(x, 4)) + ', so ' + tex("\\sigma'_1 = " + s0 + ' \\times 10^{' + fx(x, 4) + '} = ' + fx(s0 + add, 1)) + ' kPa, and ' + tex(fx(s0 + add, 1) + ' - ' + s0 + ' = ' + fx(add, 0)) + ' kPa can be added. A fill that weighs 20 kN/m³ would do that at a height of only ' + fx(add / 20, 1) + ' m.',
        meta: { kind: kind, py: 'earth.solve(lambda d: 1000 * ' + Cc + ' * ' + H + ' / (1 + ' + e0 + ') * math.log10((' + s0 + ' + d) / ' + s0 + ') - ' + S + ', 0, 2000)' } });
    }
    const ds = r.step(20, 90, 5), S = 1000 * Cc * H / (1 + e0) * Math.log10((s0 + ds) / s0);
    if (ds > 1.4 * s0 || S < 60) again();
    return num({ prompt: clay(r.pick(['A new road fill lies', 'A new apartment building stands', 'A new warehouse stands'])) + 'The new load adds ' + ds + ' kPa there. How much will the clay settle in the end? Answer in millimeters to three significant figures.',
      answer: S, sf: 3, unit: 'mm', hints: ['The stress has never been higher, so the clay follows its compression index all the way from the initial to the final stress.', law + ', where ' + tex("\\sigma'_1") + ' is the final stress, not the added one.'],
      why: tex('S = \\dfrac{' + fx(Cc, 2) + ' \\times ' + fx(1000 * H, 0) + '}{1 + ' + fx(e0, 2) + '}\\log_{10}\\dfrac{' + s0 + ' + ' + ds + '}{' + s0 + '} = ' + fx(1000 * Cc * H / (1 + e0), 0) + ' \\times ' + fx(Math.log10((s0 + ds) / s0), 4) + ' = ' + fx(S, S < 100 ? 1 : 0)) + ' mm. Most of it comes slowly, over months or years, as water is squeezed out of the clay.',
      meta: { kind: kind, py: Cc + ' * ' + H + ' * 1e3 * math.log(1 + ' + ds + ' / ' + s0 + ') / math.log(10) / (1 + ' + e0 + ')' } });
  };

  // long slopes: [what it is, cohesion (kPa), friction angle (degrees), unit weight (kN/m³), depth of the weak surface (m), slope (degrees)]
  const s10Slopes = [
    ['A long hillside of silty soil', [3, 9, 0.5], [26, 32, 1], [18, 19.6, 0.1], [1.5, 4, 0.5], [18, 28, 1]],
    ['The long side of a road cut in weathered granite', [5, 12, 0.5], [30, 36, 1], [18.5, 20.5, 0.1], [2, 5, 0.5], [26, 36, 1]],
    ['The long side of an old road fill', [2, 6, 0.5], [28, 33, 1], [18.5, 20, 0.1], [1, 3, 0.5], [20, 28, 1]]
  ];
  G['S10-07'] = function (r) {
    const kind = r.pick(['factor of safety', 'critical water', 'friction angle', 'worksheet', 'rule']);
    const law = tex("F = \\dfrac{c' + (\\gamma z - \\gamma_w h)\\cos^2\\beta\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta}") + ', with ' + tex('h') + ' the height of the water above the weak surface';
    if (kind === 'friction angle') {
      const b = r.int(10, 24), g = r.step(18, 20, 0.1), z = r.step(1.5, 4, 0.5), full = r.int(0, 1) === 1, h = full ? z : r.step(0.5, z - 0.5, 0.5), t = g * z * Math.tan(E().rad(b)) / (g * z - S10W * h), phi = E().deg(Math.atan(t));
      if (phi < 20 || phi > 38) again();
      return num({ prompt: 'After ' + r.pick(['a week of rain', 'a quick thaw']) + ' a long, even slope of ' + b + '° slid on a surface parallel to the ground and ' + fx(z, 1) + ' m below it, measured straight down. Water was seeping parallel to the slope and ' + (full ? 'filled the soil to the ground surface' : 'stood ' + fx(h, 1) + ' m above that surface') + '. The soil weighs ' + fx(g, 1) + ' kN/m³ throughout, and water 9.81 kN/m³. If the soil had no cohesion, what was its friction angle on that surface, in terms of effective stress? Answer in degrees to one decimal place.',
        answer: phi, dp: 1, tol: 0.1, unit: 'degrees', hints: ['At the moment of sliding the factor of safety was 1.', 'With ' + tex("c' = 0") + ' and ' + tex('F = 1') + ', ' + tex("(\\gamma z - \\gamma_w h)\\tan\\varphi' = \\gamma z\\tan\\beta") + ', where ' + tex('h') + ' is the height of the water above the surface.'],
        why: tex("\\tan\\varphi' = \\dfrac{" + s10Full(g * z) + ' \\times \\tan ' + b + '^\\circ}{' + s10Full(g * z) + ' - 9.81 \\times ' + fx(h, 1) + '} = ' + fx(t, 4)) + ', so ' + tex("\\varphi' = " + fx(phi, 1) + '^\\circ') + '. Without water the same soil would stand at any slope up to that angle; with it, the slope failed at ' + b + '°.',
        meta: { kind: kind, py: 'earth.solve(lambda p: earth.infinite_slope(0, p, ' + g + ', ' + z + ', ' + b + ', ' + h + ' / ' + z + ') - 1, 1, 80)' } });
    }
    const q = r.pick(s10Slopes), c = r.step.apply(null, q[1]), phi = r.step.apply(null, q[2]), g = r.step.apply(null, q[3]), z = r.step.apply(null, q[4]), b = r.step.apply(null, q[5]), rad = E().rad, C2 = Math.pow(Math.cos(rad(b)), 2), tp = Math.tan(rad(phi)), drive = g * z * Math.sin(rad(b)) * Math.cos(rad(b));
    const F = function (h) { return (c + (g * z - S10W * h) * C2 * tp) / drive; }, dry = F(0);
    const site = q[0] + ' slopes at ' + b + '°. A weak surface runs parallel to the ground, ' + fx(z, 1) + ' m below it, measured straight down. The soil weighs ' + fx(g, 1) + ' kN/m³ throughout. On the weak surface it has a cohesion of ' + fx(c, 1) + ' kPa and a friction angle of ' + phi + '°, both in terms of effective stress. Water weighs 9.81 kN/m³. ';
    const pull = tex('\\gamma z\\sin\\beta\\cos\\beta = ' + s10Full(g * z) + ' \\times \\sin ' + b + '^\\circ \\times \\cos ' + b + '^\\circ = ' + fx(drive, 2));
    if (kind === 'critical water') {
      const h = (c + g * z * C2 * tp - drive) / (S10W * C2 * tp), share = Math.round(100 * h / z);
      if (dry < 1.08 || h < 0.3 || h > z - 0.2) again();
      return num({ prompt: site + 'After rain, water collects on the weak surface and seeps parallel to the slope. How high above the weak surface can it stand before the factor of safety falls to 1? Answer in meters, measured straight up, to one decimal place.',
        answer: h, dp: 1, tol: 0.1, unit: 'm', hints: ['When the factor of safety is 1, the strength on the weak surface equals the stress that drives the slide.', law + '. Set ' + tex('F = 1') + ' and solve for ' + tex('h') + '.'],
        why: 'The driving stress is ' + pull + ' kPa. Dry, the strength is ' + tex(fx(c, 1) + ' + ' + s10Full(g * z) + ' \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(c + g * z * C2 * tp, 2)) + ' kPa. Each meter of water takes away ' + tex('9.81 \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(S10W * C2 * tp, 2)) + ' kPa, so ' + tex('h = \\dfrac{' + fx(c + g * z * C2 * tp, 2) + ' - ' + fx(drive, 2) + '}{' + fx(S10W * C2 * tp, 2) + '} = ' + fx(h, 1)) + ' m. ' +
          (share <= 65 ? 'The slope would slide with only ' + share + '% of the soil full of water.' : 'It takes a soil that is ' + share + '% full of water to set this slope moving.'),
        meta: { kind: kind, py: z + ' * earth.solve(lambda m: earth.infinite_slope(' + c + ', ' + phi + ', ' + g + ', ' + z + ', ' + b + ', m) - 1, 0, 1)' } });
    }
    if (kind === 'worksheet') {
      const hs = [z / 2, z], u = hs.map(function (h) { return S10W * h * C2; }), fs = [dry].concat(hs.map(F));
      if (dry < 1.2 || dry > 2.6 || fs[2] < 0.6) again();
      return tb({ prompt: site + 'Compare the slope when it is dry, when water seeping parallel to it fills the lower half of the soil, and when the water reaches the ground surface. Fill in the pore pressure on the weak surface and the factor of safety, each to two decimal places.',
        header: ['Height of the water above the weak surface (m)', 'Pore pressure on it (kPa)', 'Factor of safety'],
        rows: [['0', '0', { v: fs[0], dp: 2, tol: 0.01 }], [String(roundTo(hs[0], 2)), { v: u[0], dp: 2, tol: 0.01 }, { v: fs[1], dp: 2, tol: 0.01 }], [String(hs[1]), { v: u[1], dp: 2, tol: 0.01 }, { v: fs[2], dp: 2, tol: 0.01 }]],
        hints: ['With seepage parallel to the slope the pore pressure on the weak surface is ' + tex('u = \\gamma_w h\\cos^2\\beta') + '. It is taken from the stress that presses the soil together, not from the stress that drives the slide.', law + '.'],
        why: 'The driving stress is ' + pull + ' kPa in all three cases. Full of water, the soil has ' + tex('u = 9.81 \\times ' + fx(z, 1) + ' \\times \\cos^2 ' + b + '^\\circ = ' + fx(u[1], 2)) + ' kPa on the weak surface, and ' + tex('F = \\dfrac{' + fx(c, 1) + ' + (' + fx(g * z * C2, 2) + ' - ' + fx(u[1], 2) + ')\\tan ' + phi + '^\\circ}{' + fx(drive, 2) + '} = ' + fx(fs[2], 2)) + ', against ' + fx(fs[0], 2) + ' when dry. ' +
          (fs[2] < 0.995 ? 'Below 1 the slope slides, and nothing but the water has changed.' : 'Nothing but the water has changed, and it has used up ' + ((fs[0] - fs[2]) / (fs[0] - 1) > 0.6 ? 'most' : 'a good part') + ' of the margin.'),
        meta: { kind: kind, py: '[' + ['earth.infinite_slope(' + [c, phi, g, z, b, 0].join(', ') + ')'].concat([0.5, 1].map(function (m) { return '9.81 * ' + m + ' * ' + z + ' * (1 + math.cos(math.radians(2 * ' + b + '))) / 2, earth.infinite_slope(' + [c, phi, g, z, b, m].join(', ') + ')'; })).join(', ') + ']' } });
    }
    const h = r.step(0.5, z, 0.5), wet = F(h);
    if (kind === 'rule') {
      const rule = r.pick([1.25, 1.3, 1.4, 1.5]), buoyant = (c + (g * z - S10W * h) * C2 * tp) / (drive * (g * z - S10W * h) / (g * z)), loose = wet - c / drive, bare = (c + g * z * C2 * tp - S10W * h * tp) / drive;
      const others = r.shuffle([loose, bare]).filter(function (x) { return x > 0.3 && spread([wet, dry, buoyant, x], 0.07); });
      if (!others.length || wet < 0.8 || Math.abs(wet - rule) < 0.05) again();
      const vals = [wet, dry, buoyant, others[0]].map(function (x) { return roundTo(x, 2); }), ok = function (x) { return x >= rule; };
      if (!spread(vals, 0.07) || vals.every(ok) || !vals.some(ok) || vals.some(function (x) { return Math.abs(x - rule) < 0.02; })) again();
      const say = function (x) { return (ok(x) ? 'It meets the rule, with a factor of safety of ' : 'It falls short of the rule, with a factor of safety of ') + fx(x, 2); };
      return mc(r, { prompt: site + 'In the wet season water seeping parallel to the slope stands ' + fx(h, 1) + ' m above the weak surface. A local rule asks for a factor of safety of at least ' + fx(rule, 2) + ' in the wet season. Does the slope meet it?',
        right: say(vals[0]), wrong: vals.slice(1).map(say),
        hints: ['Water adds no strength. It carries part of the weight that would press the soil together on the weak surface.', law + '.'],
        why: tex('F = \\dfrac{' + fx(c, 1) + ' + (' + s10Full(g * z) + ' - 9.81 \\times ' + fx(h, 1) + ')\\cos^2 ' + b + '^\\circ\\tan ' + phi + '^\\circ}{' + s10Full(g * z) + '\\sin ' + b + '^\\circ\\cos ' + b + '^\\circ} = ' + fx(wet, 2)) + '. Leaving out the water would give ' + fx(dry, 2) + ', and taking its weight from the driving stress as well would give ' + fx(buoyant, 2) + '.',
        meta: { kind: kind } });
    }
    if (h > z - 0.5 || wet < 0.85 || wet > 2.4 || dry - wet < 0.08) again();
    return num({ prompt: site + 'Water seeping parallel to the slope stands ' + fx(h, 1) + ' m above the weak surface. What is the factor of safety against sliding? Answer to two decimal places.',
      answer: wet, dp: 2, tol: 0.01, unit: '', hints: ['Compare the strength of the soil on the weak surface with the stress that the weight of the soil sets up along it. Water takes away from the first and not from the second.', law + '.'],
      why: 'The driving stress is ' + pull + ' kPa. The strength is ' + tex(fx(c, 1) + ' + (' + s10Full(g * z) + ' - 9.81 \\times ' + fx(h, 1) + ') \\times \\cos^2 ' + b + '^\\circ \\times \\tan ' + phi + '^\\circ = ' + fx(wet * drive, 2)) + ' kPa, so ' + tex('F = ' + fx(wet * drive, 2) + '/' + fx(drive, 2) + ' = ' + fx(wet, 2)) + '. ' +
        (wet < 0.995 ? 'Below 1 the soil cannot hold, and such a slope would already be moving.' : wet < 1.25 ? 'It stands with little to spare, and more water could use up the margin.' : 'Without the water the same slope would have ' + fx(dry, 2) + '.'),
      meta: { kind: kind, py: 'earth.infinite_slope(' + [c, phi, g, z, b, h + ' / ' + z].join(', ') + ')' } });
  };
