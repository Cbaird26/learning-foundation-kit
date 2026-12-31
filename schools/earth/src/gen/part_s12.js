  // ---------------------------------------------------------------------------------------------------------------------
  // S12, field geology: the true thickness of a bed and the depth to it, structure contours and the depth to a mapped surface
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals, in text (a negative one with a true minus sign) and inside math; the same in parentheses when negative
  const s12N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−'); };
  const s12T = function (x, d) { return s12N(x, d).replace(/,/g, '{,}').replace('−', '-'); };
  const s12P = function (x, d) { return x < 0 ? '(' + s12T(x, d) + ')' : s12T(x, d); };
  // a length in text to three significant figures, rounded once
  const s12F = function (v) { const w = Number(v.toPrecision(3)); return s12N(w, w < 100 ? 1 : 0); };
  const s12Sin = function (a) { return Math.sin(E().rad(a)); }, s12Cos = function (a) { return Math.cos(E().rad(a)); }, s12Tan = function (a) { return Math.tan(E().rad(a)); };
  // a direction in three digits, and in words
  const s12Az = function (a) { return ('00' + ((Math.round(a) % 360 + 360) % 360)).slice(-3); };
  const s12Toward = function (a) { return ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'][Math.round(((a % 360 + 360) % 360) / 22.5) % 16]; };
  // a draw is dropped when the sum as printed, step by step, would end on another figure than the exact one
  const s12Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet, thrown away when its value stands on the edge between two roundings
  const s12Cell = function (v, dp, tol) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.08) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };
  // beds: [the rock, least and greatest thickness in meters]; what is drilled for: [the bed, the hole, dips that suit it]
  const s12Beds = [['limestone', 12, 140], ['sandstone', 8, 120], ['quartzite', 10, 110], ['volcanic tuff', 6, 70], ['conglomerate', 6, 60], ['dolomite', 12, 130]];
  const s12Goals = [['a water-bearing sandstone', 'A farm well', [4, 24, 1]], ['a bed of coal', 'A test hole', [5, 28, 1]], ['a bed of gypsum', 'A test hole', [6, 32, 1]], ['a cavernous limestone', 'A monitoring well', [4, 26, 1]]];
  const s12Lands = [['In ', 'an invented valley'], ['On ', 'an invented plateau'], ['In ', 'an invented range of hills'], ['In ', 'an invented basin']];

  G['S12-03'] = function (r) {
    const kind = r.pick(['thickness from a map', 'depth to a bed', 'where to drill', 'core log', 'least depth']), way = s12Toward(45 * r.int(0, 7)), land = r.pick(s12Lands);
    if (kind === 'thickness from a map') {
      const b = r.pick(s12Beds), dip = r.int(14, 62), w = r.int(35, 320), h = r.int(4, 70), up = r.int(0, 1) === 1, one = w * s12Sin(dip), two = h * s12Cos(dip), t = up ? one + two : one - two, zb = r.int(140, 1900), zt = up ? zb + h : zb - h;
      if (h > 0.45 * w || t < b[1] || t > b[2] || t < 0.35 * one || two < 3) again();
      s12Same(fx(roundTo(one, 1) + (up ? 1 : -1) * roundTo(two, 1), 0), fx(t, 0));
      return num({ prompt: 'On the geologic map of ' + land[1] + ' a bed of ' + b[0] + ' dips ' + dip + '° toward the ' + way + '. A line drawn in that direction, at a right angle to the strike, crosses the base of the bed where the ground is ' + s12N(zb) + ' m above sea level. The top of the bed lies ' + w + ' m farther ' + way + ' on the map, where the ground is ' + s12N(zt) + ' m above sea level. How thick is the bed? Answer in meters, to the nearest meter.',
        answer: t, dp: 0, tol: 1, unit: 'm', hints: ['A map gives level distances. If the ground were level, the thickness would be ' + tex('w\\sin\\delta') + '. What does the difference in elevation change?', 'Draw the section along the line. The difference in elevation ' + tex('h') + ' stands for a thickness of ' + tex('h\\cos\\delta') + ', added where the ground rises toward the dip and taken away where it falls.'],
        why: 'The level distance stands for ' + tex(w + '\\sin ' + dip + '^\\circ = ' + fx(one, 1)) + ' m of thickness and the difference in elevation of ' + h + ' m for ' + tex(h + '\\cos ' + dip + '^\\circ = ' + fx(two, 1)) + ' m. The ground ' + (up ? 'rises toward the dip, so they add: ' : 'falls the same way as the bed, so the second is taken away: ') + tex('t = ' + fx(one, 1) + (up ? ' + ' : ' - ') + fx(two, 1) + ' = ' + fx(t, 0)) + ' m. Reading the map as if the ground were level would give ' + fx(one, 0) + ' m.',
        meta: { kind: kind, py: 'earth.true_thickness(math.hypot(' + w + ', ' + h + '), ' + dip + ', math.degrees(math.atan2(' + h + ', ' + w + '))' + (up ? '' : ', True') + ')' } });
    }
    if (kind === 'depth to a bed') {
      const g = r.pick(s12Goals), dip = r.step.apply(null, g[2]), x = r.step(120, 980, 10);
      if (r.int(0, 1)) {
        const zo = r.int(160, 1700), dz = r.pick([-1, 1]) * r.int(6, 60), deep = x * s12Tan(dip), D = deep + dz;
        if (Math.abs(dz) > 0.12 * x || D < 20 || D > 320) again();
        s12Same(fx(roundTo(deep, 1) + dz, 0), fx(D, 0));
        return num({ prompt: land[0] + land[1] + ' the top of ' + g[0] + ' crops out at an elevation of ' + s12N(zo) + ' m and dips ' + dip + '° toward the ' + way + '. ' + g[1] + ' will be drilled ' + x + ' m straight down the dip from that outcrop, measured on the map, where the ground is ' + s12N(zo + dz) + ' m above sea level. How deep must it go to reach the bed? Answer in meters, to the nearest meter.',
          answer: D, dp: 0, tol: 1, unit: 'm', hints: ['How far below the elevation of the outcrop does the bed lie under the hole?', 'The bed drops by ' + tex('x\\tan\\delta') + '. Then allow for the hole starting ' + (dz > 0 ? 'higher' : 'lower') + ' than the outcrop.'],
          why: 'Under the hole the bed lies ' + tex(x + '\\tan ' + dip + '^\\circ = ' + fx(deep, 1)) + ' m below the elevation of the outcrop. The hole starts ' + Math.abs(dz) + ' m ' + (dz > 0 ? 'above' : 'below') + ' that elevation, so it needs ' + tex(fx(deep, 1) + (dz > 0 ? ' + ' : ' - ') + Math.abs(dz) + ' = ' + fx(D, 0)) + ' m. ' + (dz > 0 ? 'A driller who forgot the climb would stop ' + dz + ' m short.' : 'Lower ground saves ' + (-dz) + ' m of drilling.'),
          meta: { kind: kind, py: (zo + dz) + ' - (' + zo + ' - ' + x + ' * math.sin(math.radians(' + dip + ')) / math.cos(math.radians(' + dip + ')))' } });
      }
      const strike = 5 * r.int(0, 71), down = strike + 90, th = r.pick([-1, 1]) * r.step(15, 65, 5), along = x * s12Cos(th), D = along * s12Tan(dip);
      if (dip < 10 || D < 20 || D > 320 || x * s12Tan(dip) - D < 4) again();
      s12Same(fx(roundTo(along, 1) * s12Tan(dip), 0), fx(D, 0));
      return num({ prompt: 'On a level plain in an invented area the top of ' + g[0] + ' crops out beside a road. The bed has strike ' + s12Az(strike) + ' and dip ' + dip + ' (dips ' + s12Toward(down) + '). ' + g[1] + ' will be drilled ' + x + ' m from that outcrop on a bearing of ' + s12Az(down + th) + '. How deep must it go to reach the bed? Answer in meters, to the nearest meter.',
        answer: D, dp: 0, tol: 1, unit: 'm', hints: ['A bed gets deeper only in the direction of its dip. How far does the hole lie from the outcrop in that direction?', 'The bed dips toward ' + s12Az(down) + '. Multiply the distance by the cosine of the angle between the two directions, and then by ' + tex('\\tan\\delta') + '.'],
        why: 'The hole lies on a bearing ' + Math.abs(th) + '° away from the direction of dip, ' + s12Az(down) + ', so it is ' + tex(x + '\\cos ' + Math.abs(th) + '^\\circ = ' + fx(along, 1)) + ' m down the dip, and the bed is ' + tex(fx(along, 1) + '\\tan ' + dip + '^\\circ = ' + fx(D, 0)) + ' m below it. Taking the whole ' + x + ' m would give ' + fx(x * s12Tan(dip), 0) + ' m.',
        meta: { kind: kind, py: x + ' * math.tan(math.radians(earth.apparent_dip(' + dip + ', ' + (90 - Math.abs(th)) + ')))' } });
    }
    if (kind === 'where to drill') {
      const g = r.pick(s12Goals), dip = r.step.apply(null, g[2]), most = r.step(60, 300, 10), side = r.pick([0, 1, -1]), a = side ? r.int(1, 6) : 0, per = roundTo(roundTo(s12Tan(dip), 4) + side * roundTo(s12Tan(a), 4), 4), x = most / (s12Tan(dip) + side * s12Tan(a)), three = function (v) { return s12T(Number(v.toPrecision(3))); };
      if (dip - a < 4 || x < 100 || x > 2000) again();
      if (side) s12Same(three(most / per), three(x));
      return num({ prompt: land[0] + land[1] + ' the top of ' + g[0] + ' crops out and dips ' + dip + '° toward the ' + way + '. From the outcrop toward the ' + way + ' the ground ' + (side === 0 ? 'is level' : side > 0 ? 'rises steadily at ' + a + '°' : 'falls steadily at ' + a + '°') + '. A drill rig can go ' + most + ' m straight down. What is the greatest distance from the outcrop, measured on the map, at which a hole can still reach the bed? Answer in meters, to three significant figures.',
        answer: x, sf: 3, unit: 'm', hints: [side ? 'With each meter toward the ' + way + ' both the bed and the ground change their elevation. By how much does the depth grow?' : 'How much deeper does the bed lie with each meter down the dip?', side ? 'The bed drops by ' + tex('\\tan\\delta') + ' for each meter. ' + (side > 0 ? 'Rising ground adds its own tangent to that.' : 'Falling ground takes its own tangent away from that.') : 'Solve ' + tex('d = x\\tan\\delta') + ' for ' + tex('x') + '.'],
        why: (side ? 'For each meter the bed drops ' + tex('\\tan ' + dip + '^\\circ = ' + fx(s12Tan(dip), 4)) + ' m and the ground ' + (side > 0 ? 'climbs ' : 'drops ') + tex('\\tan ' + a + '^\\circ = ' + fx(s12Tan(a), 4)) + ' m, so the depth grows by ' + fx(per, 4) + ' m and ' + tex('x = ' + most + '/' + fx(per, 4) + ' = ' + three(x)) : tex('x = \\dfrac{' + most + '}{\\tan ' + dip + '^\\circ} = ' + three(x))) + ' m. ' +
          (side > 0 ? 'On level ground the limit would lie farther out, at ' + s12F(most / s12Tan(dip)) + ' m.' : side < 0 ? 'On level ground the limit would lie closer in, at ' + s12F(most / s12Tan(dip)) + ' m.' : 'If the bed dipped twice as steeply, the limit would lie closer in, at ' + s12F(most / s12Tan(2 * dip)) + ' m.'),
        meta: { kind: kind, py: 'earth.solve(lambda x: x * math.sin(math.radians(' + dip + (side ? (side > 0 ? ' + ' : ' - ') + a : '') + ')) / math.cos(math.radians(' + dip + '))' + (a ? ' / math.cos(math.radians(' + a + '))' : '') + ' - ' + most + ', 1, 1e5)' } });
    }
    if (kind === 'core log') {
      const dip = r.int(15, 48), names = r.shuffle(['sandstone', 'limestone', 'shale', 'siltstone', 'conglomerate', 'dolomite']).slice(0, 3), at = [r.step(14, 46, 0.5)];
      names.forEach(function (_, k) { at.push(roundTo(at[k] + r.step(9, 58, 0.5), 1)); });
      const t = [0, 1, 2].map(function (k) { return (at[k + 1] - at[k]) * s12Cos(dip); }), out = [0, 1, 2].map(function (k) { return at[k] / s12Tan(dip); });
      return tb({ prompt: 'A vertical hole on level ground in an invented area passes through three beds, all dipping ' + dip + '°. The log gives the depth of the top and the base of each. Fill in the true thickness of each bed, in meters to one decimal place, and how far up the dip from the hole the top of the bed comes to the surface, to the nearest meter.',
        header: ['Bed', 'Top (m)', 'Base (m)', 'True thickness (m)', 'Distance to its outcrop (m)'],
        rows: names.map(function (n, k) { return [n[0].toUpperCase() + n.slice(1), fx(at[k], 1), fx(at[k + 1], 1), s12Cell(t[k], 1), s12Cell(out[k], 0, out[k] >= 100 ? 1 : 0.5)]; }),
        hints: ['A vertical hole crosses dipping beds at a slant, so the length in the hole is more than the thickness.', 'The thickness is the length in the hole times ' + tex('\\cos\\delta') + '. A bed at depth ' + tex('d') + ' reaches level ground ' + tex('d/\\tan\\delta') + ' up the dip.'],
        why: 'For the ' + names[0] + ' ' + tex('t = (' + fx(at[1], 1) + ' - ' + fx(at[0], 1) + ')\\cos ' + dip + '^\\circ = ' + fx(t[0], 1)) + ' m, and its top crops out ' + tex(fx(at[0], 1) + '/\\tan ' + dip + '^\\circ = ' + fx(out[0], 0)) + ' m up the dip. The other two follow in the same way. ' + (dip < 24 ? 'At a dip this gentle the log overstates the thickness by only ' + fx(100 * (1 / s12Cos(dip) - 1), 0) + '%.' : 'At this dip the log makes every bed look ' + fx(100 * (1 / s12Cos(dip) - 1), 0) + '% thicker than it is.'),
        meta: { kind: kind, py: '[x for a, b in (' + [0, 1, 2].map(function (k) { return '(' + at[k] + ', ' + at[k + 1] + ')'; }).join(', ') + ') for x in (earth.true_thickness(b - a, 90 - ' + dip + '), a * math.tan(math.radians(90 - ' + dip + ')))]' } });
    }
    // sites around an outcrop, each by its angle from the direction of dip: the right one is hardly down the dip, whatever its distance
    const strike = 5 * r.int(0, 71), down = strike + 90, dip = r.int(10, 30), s = r.pick([-1, 1]), what = r.pick(['gypsum', 'coal', 'limestone', 'quartzite']);
    const site = [[s * r.int(56, 76), r.step(340, 900, 10)], [180 + r.pick([-1, 1]) * r.int(0, 50), r.step(140, 560, 10)], [r.pick([-1, 1]) * r.int(0, 14), r.step(260, 620, 10)], [-s * r.int(24, 44), r.step(330, 900, 10)]], c = site.map(function (q) { return q[1] * s12Cos(q[0]); }), L = site.map(function (q) { return q[1]; });
    if (c[0] < 100 || c[2] < 1.25 * c[0] || c[3] < 1.25 * c[0] || !spread([c[2], c[3]], 0.05) || !spread(L, 0.03) || Math.min.apply(null, L) === L[0]) again();
    const at = site.map(function (q) { return s12Az(down + q[0]); }), say = function (k) { return L[k] + ' m from the outcrop, on a bearing of ' + at[k]; }, deep = c.map(function (x) { return x * s12Tan(dip); });
    s12Same(fx(roundTo(c[0], 0) * s12Tan(dip), 0), fx(deep[0], 0));
    return mc(r, { prompt: 'On a level plain in an invented area the top of a bed of ' + what + ' is exposed at one place and covered by soil everywhere else. The bed is a plane with strike ' + s12Az(strike) + ' and dip ' + dip + ' (dips ' + s12Toward(down) + '). A vertical hole can be drilled at one of four places. At which of them would it reach the bed at the least depth?',
      right: say(0), wrong: [say(1), say(2), say(3)],
      hints: ['Which way does the bed go down, and on which side of the outcrop has it been worn away?', 'Only the distance in the direction of dip counts. It is the distance from the outcrop times the cosine of the angle between the bearing and the direction of dip.'],
      why: 'The bed dips toward ' + s12Az(down) + '. The hole on the bearing ' + at[0] + ' is ' + tex(L[0] + '\\cos ' + Math.abs(site[0][0]) + '^\\circ = ' + fx(c[0], 0)) + ' m down the dip and meets the bed at ' + tex(fx(c[0], 0) + '\\tan ' + dip + '^\\circ = ' + fx(deep[0], 0)) + ' m. The one on ' + at[2] + (L[2] < L[0] ? ' is closer to the outcrop but lies almost straight down the dip and needs ' : ' lies almost straight down the dip and needs ') + fx(deep[2], 0) + ' m, and the one on ' + at[3] + ' needs ' + fx(deep[3], 0) + ' m. The one on ' + at[1] + ' stands up the dip, where the bed is gone, and would never meet it.',
      meta: { kind: kind } });
  };

  // buried surfaces: [what is mapped, a short name, elevations of its contours (m), contour intervals (m), map scales, how fast it falls (m per km), greatest depth (m)]
  const s12Tops = [
    ['the top of a limestone', 'the limestone', [-620, 120], [10, 20], [24000, 50000], [30, 190], 900],
    ['the top of a water-bearing sandstone', 'the sandstone', [-340, 180], [10, 20], [24000, 50000], [20, 150], 480],
    ['the top of a bed of coal', 'the coal', [-280, 220], [5, 10], [10000, 24000], [25, 170], 420],
    ['the rock floor of a buried valley', 'the rock floor', [-60, 160], [5, 10], [10000, 24000], [40, 220], 140]
  ];
  G['S12-09'] = function (r) {
    const kind = r.pick(['gradient or dip', 'depth to the surface', 'where a contour crosses', 'worn away', 'shallowest site']), q = r.pick(s12Tops);
    if (kind === 'gradient or dip') {
      const ci = r.pick(q[3]), n = r.int(3, 7), scale = r.pick(q[4]), g = r.step(q[5][0], q[5][1], 1), cm = roundTo(100000 * n * ci / g / scale, 1), top = ci * Math.round(r.int(q[2][0] + n * ci, q[2][1]) / ci), low = top - n * ci, m = cm * scale / 100, slope = 1000 * n * ci / m, dip = E().deg(Math.atan(n * ci / m)), deg = r.int(0, 1) === 1;
      if (cm < 1.2 || cm > 14 || (deg && dip < 2)) again();
      return num({ prompt: 'An invented map at 1:' + s12N(scale) + ' shows ' + q[0] + ' by contours every ' + ci + ' m. In one place the contours from ' + s12N(top) + ' m to ' + s12N(low) + ' m run straight and evenly spaced, and a line at a right angle to them, from the first to the last, measures ' + fx(cm, 1) + ' cm. ' + (deg ? 'What is the dip of the surface there? Answer in degrees, to one decimal place.' : 'What is the gradient of the surface there? Answer in meters per kilometer, to three significant figures.'),
        answer: deg ? dip : slope, sf: deg ? null : 3, dp: deg ? 1 : null, unit: deg ? '°' : 'm/km', hints: ['How far does the surface drop between the first contour and the last, and over what distance on the ground?', 'One centimeter of this map is ' + scale / 100 + ' m of ground. ' + (deg ? 'The tangent of the dip is the drop divided by the distance.' : 'Divide the drop in meters by the distance in kilometers.')],
        why: 'The surface drops ' + tex(s12T(top) + ' - ' + s12P(low) + ' = ' + n * ci) + ' m over ' + tex(fx(cm, 1) + ' \\times ' + scale / 100 + ' = ' + s12T(m)) + ' m of ground, so ' + (deg ? tex('\\delta = \\arctan(' + n * ci + '/' + s12T(m) + ') = ' + fx(dip, 1) + '^\\circ') + '. Structure contours give the true dip only along a line at a right angle to them; along any other line the surface looks flatter.' :
          'the gradient is ' + tex(n * ci + '/' + sg(m / 1000, 4) + ' = ' + sg(slope, 3)) + ' m/km, a dip of ' + fx(dip, 1) + '°. Where the contours crowd closer together, the surface is steeper.'),
        meta: { kind: kind, py: deg ? 'math.degrees(math.atan2(' + n * ci + ', ' + cm + ' * ' + scale + ' / 100))' : '1000 * math.tan(math.atan(' + n * ci + ' * 100 / (' + cm + ' * ' + scale + ')))' } });
    }
    if (kind === 'depth to the surface') {
      const ci = r.pick(q[3]), top = ci * Math.round(r.int(q[2][0] + ci, q[2][1]) / ci), low = top - ci, a = r.step(0.2, 2.4, 0.1), b = r.step(0.2, 2.4, 0.1), z = top - ci * a / (a + b), gr = Math.max(top + r.int(18, 90), r.int(12, 420)), D = gr - z;
      if (D < 15 || D > q[6] || a === b || (top > 0 && low < 0)) again();
      s12Same(fx(top - roundTo(a / (a + b), 3) * ci, 1), fx(z, 1));
      s12Same(fx(gr - roundTo(z, 1), 0), fx(D, 0));
      return num({ prompt: 'An invented map shows ' + q[0] + ' by contours of its elevation. A hole will be drilled where the ground is ' + gr + ' m above sea level. On the map the place lies between the ' + s12N(top) + ' m contour and the ' + s12N(low) + ' m contour, ' + fx(a, 1) + ' cm from the first and ' + fx(b, 1) + ' cm from the second along a line at a right angle to both. If the surface slopes evenly between them, how deep below the ground is it there? Answer in meters, to the nearest meter.',
        answer: D, dp: 0, tol: 1, unit: 'm', hints: ['Find the elevation of the buried surface at the hole first. It lies between the values of the two contours, and closer to the value of the nearer one.', 'Depth is the elevation of the ground minus the elevation of the surface' + (low < 0 ? ', and taking away a negative number adds it.' : '.')],
        why: 'The hole lies ' + tex(fx(a, 1) + '/(' + fx(a, 1) + ' + ' + fx(b, 1) + ') = ' + fx(a / (a + b), 3)) + ' of the way to the ' + s12N(low) + ' m contour, so the surface is at ' + tex(s12T(top) + ' - ' + fx(a / (a + b), 3) + ' \\times ' + ci + ' = ' + s12T(z, 1)) + ' m and its depth is ' + tex(gr + ' - ' + s12P(z, 1) + ' = ' + s12T(D)) + ' m. ' + (z < 0 ? 'A contour below sea level has to be counted on both sides of zero: the hole goes ' + gr + ' m to sea level and ' + s12N(-z, 1) + ' m beyond.' : 'The contours give elevations, not depths, so the same surface is deeper under a hill.'),
        meta: { kind: kind, py: '(' + gr + ' - ' + top + ') * ' + b + ' / (' + a + ' + ' + b + ') + (' + gr + ' - ' + low + ') * ' + a + ' / (' + a + ' + ' + b + ')' } });
    }
    if (kind === 'where a contour crosses') {
      const L = r.step(260, 960, 10), z1 = roundTo(r.step(q[2][0] + 60, q[2][1], 0.1), 1), drop = roundTo(L * r.step(q[5][0], q[5][1], 1) / 1000, 1), flip = r.int(0, 1) === 1, z2 = roundTo(flip ? z1 + drop : z1 - drop, 1), g1 = roundTo(Math.max(z1, 5) + r.step(12, 80, 0.1), 1), g2 = roundTo(Math.max(z2, 5) + r.step(12, 80, 0.1), 1);
      const lo = Math.min(z1, z2), hi = Math.max(z1, z2), ci = drop > 24 ? 10 : 5, list = [];
      for (let c = ci * Math.ceil(lo / ci); c < hi; c += ci) { const f = (z1 - c) / (z1 - z2); if (f > 0.15 && f < 0.85 && Math.abs(f - 0.5) > 0.04) list.push(c); }
      if (drop < 9 || Math.abs(g1 - g2) > 45 || g1 - z1 > q[6] || g2 - z2 > q[6] || !list.length) again();
      const C = r.pick(list), x = L * (z1 - C) / (z1 - z2), d1 = roundTo(g1 - z1, 1), d2 = roundTo(g2 - z2, 1);
      if (x < 95) again();
      return num({ prompt: 'Two holes in an invented area reach ' + q[0] + '. At the first the ground is ' + fx(g1, 1) + ' m above sea level and ' + q[1] + ' lies ' + fx(d1, 1) + ' m down. At the second, ' + L + ' m away, the ground is ' + fx(g2, 1) + ' m above sea level and ' + q[1] + ' lies ' + fx(d2, 1) + ' m down. If this surface slopes evenly between the holes, how far from the first hole does its ' + s12N(C) + ' m contour cross the line between them? Answer in meters, to the nearest 10 m.',
        answer: x, near: 10, unit: 'm', hints: ['A contour joins points of equal elevation, not of equal depth. Turn both depths into elevations first.', 'The share of the way along the line equals the share of the drop: ' + tex('x/L = (z_1 - z)/(z_1 - z_2)') + '.'],
        why: 'The surface is at ' + tex(fx(g1, 1) + ' - ' + fx(d1, 1) + ' = ' + s12T(z1, 1)) + ' m in the first hole and at ' + tex(fx(g2, 1) + ' - ' + fx(d2, 1) + ' = ' + s12T(z2, 1)) + ' m in the second, so ' + tex('x = ' + L + ' \\times \\dfrac{' + s12T(z1, 1) + ' - ' + s12P(C) + '}{' + s12T(z1, 1) + ' - ' + s12P(z2, 1) + '} = ' + 10 * roundTo(x / 10, 0)) + ' m. A real surface may not slope evenly, so a hole near the crossing would be worth more than one beside either of these.',
        meta: { kind: kind, py: 'earth.solve(lambda x: (' + g1 + ' - ' + d1 + ') + x * ((' + g2 + ' - ' + d2 + ') - (' + g1 + ' - ' + d1 + ')) / ' + L + ' - (' + C + '), 0, ' + L + ')' } });
    }
    if (kind === 'worn away') {
      const thick = r.int(18, 60), names = r.shuffle(['Farm', 'Bridge', 'School', 'Mill', 'Crossroads', 'Church']).slice(0, 3), what = r.pick(['a sandstone', 'a limestone', 'a bed of gravel under clay']), low = function (k) { return 'the ' + names[k].toLowerCase(); };
      const z0 = r.int(60, 340), zt = [z0, z0 + r.pick([-1, 1]) * r.int(6, 30), z0 + r.pick([-1, 1]) * r.int(8, 34)], th = [thick, thick + r.int(-8, 8), thick + r.int(-8, 8)], zb = zt.map(function (z, k) { return z - th[k]; });
      const cut = Math.round(th[2] * r.step(0.2, 0.6, 0.05)), gr = [zt[0] + r.int(30, 110), zt[1] + r.int(12, 60), zt[2] - cut], left = [th[0], th[1], gr[2] - zb[2]];
      if (new Set(th).size < 3 || new Set(zt).size < 3 || new Set(gr).size < 3 || cut < 6 || left[2] < 10 || Math.max.apply(null, gr) - Math.min.apply(null, gr) < 25) again();
      const order = r.shuffle([0, 1, 2]);
      return tb({ prompt: 'Two invented maps show the top and the base of ' + what + ' by contours, drawn from many holes. Where the bed has been partly worn away, the map of its top shows where the top used to be. The table gives the elevations read at three places. Fill in the depth from the ground to the base of the bed and the thickness of the bed that is left, both in meters, to the nearest whole number.',
        header: ['Place', 'Ground (m)', 'Top of the bed on the map (m)', 'Base of the bed (m)', 'Depth to the base (m)', 'Thickness left (m)'],
        rows: order.map(function (k) { return [names[k], String(gr[k]), String(zt[k]), s12N(zb[k]), { v: gr[k] - zb[k], dp: 0, tol: 0.5 }, { v: left[k], dp: 0, tol: 0.5 }]; }),
        hints: ['Depth is counted from the ground, elevation from sea level.', 'Compare the top on the map with the ground at each place. Can any of the bed be higher than the ground?'],
        why: 'The depth to the base is the ground minus the base: ' + order.map(function (k) { return tex(gr[k] + ' - ' + s12P(zb[k]) + ' = ' + (gr[k] - zb[k])); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m. At ' + low(0) + ' and ' + low(1) + ' the whole bed is there, ' + tex(zt[0] + ' - ' + s12P(zb[0]) + ' = ' + th[0]) + ' and ' + tex(zt[1] + ' - ' + s12P(zb[1]) + ' = ' + th[1]) + ' m thick. At ' + low(2) + ' the mapped top lies ' + cut + ' m above the ground, so only ' + tex(gr[2] + ' - ' + s12P(zb[2]) + ' = ' + left[2]) + ' m of the bed is left, not the ' + th[2] + ' m between the two maps.',
        meta: { kind: kind, py: '[x for g, t, b in (' + order.map(function (k) { return '(' + [gr[k], zt[k], zb[k]].join(', ') + ')'; }).join(', ') + ') for x in (g - b, min(g, t) - b)]' } });
    }
    // four places: the least depth, a higher bed under high ground, the place that a lost minus sign favors, and either the lowest ground over a deep bed or
    // a second high bed under still higher ground; then the place of the lost minus sign has the lowest ground, so that the lowest ground is never the right one
    const G0 = r.int(160, 420), Z0 = -10 * r.int(6, 24), hill = [G0 + r.int(55, 140), Z0 + 10 * r.int(1, 4)], valley = r.int(0, 1) === 1, last = valley ? [G0 - r.int(18, 70), Z0 - 10 * r.int(4, 12)] : [hill[0] + r.int(12, 60), Z0 + 10 * r.int(1, 5)];
    const place = [[G0, Z0], hill, last, [valley ? G0 + r.int(-10, 40) : G0 - r.int(15, 60), Z0 - 10 * r.int(13, 20)]], dep = place.map(function (p) { return p[0] - p[1]; }), lost = place.map(function (p) { return p[0] + p[1]; }), high = !valley && last[1] > hill[1] ? last : hill;
    if (dep.slice(1).some(function (x) { return x < 1.05 * dep[0] || x < dep[0] + 14; }) || !spread(dep, 0.02) || Math.max(hill[1], last[1]) >= 0 || hill[1] === last[1] || last[0] < 40 || Math.min.apply(null, lost.slice(0, 3)) < lost[3] + 5) again();
    const say = function (p) { return 'Ground at ' + p[0] + ' m, contour reading ' + s12N(p[1]) + ' m'; };
    return mc(r, { prompt: 'An invented map shows ' + r.pick(s12Tops.slice(0, 3))[0] + ' by contours of its elevation, all of them below sea level. A company can drill at one of four places. For each, the choices give the elevation of the ground and the contour that passes there. Where does the drill reach the bed at the least depth?',
      right: say(place[0]), wrong: place.slice(1).map(say),
      hints: ['Neither the highest part of the bed nor the lowest ground settles it alone.', 'Depth is the elevation of the ground minus the elevation of the bed. Mind the minus signs.'],
      why: 'The depths are ' + place.map(function (p, k) { return tex(p[0] + ' - (' + p[1] + ') = ' + dep[k]); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' m, and the least is ' + dep[0] + ' m. The bed is highest where the ground is at ' + high[0] + ' m, but there the hole starts on high ground. ' + (valley ? 'The lowest ground, at ' + last[0] + ' m, lies over a deeper part of the bed. Dropping the minus signs would favor the place with the contour ' + s12N(place[3][1]) + ' m, where the bed is deepest of all.' : 'The lowest ground, at ' + place[3][0] + ' m, lies over the deepest part of the bed, and dropping the minus signs would favor that same place.'),
      meta: { kind: kind } });
  };
