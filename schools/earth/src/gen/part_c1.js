  // ---------------------------------------------------------------------------------------------------------------------
  // C1, physical geology: isostasy and heat, ages and the order of events, distances from P and S waves, streams and groundwater
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,800 in text and 2{,}800 in math; a negative one with a true minus sign in text
  const c1N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c1M = function (x, d) { return c1N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  // n significant figures with commas and without powers of ten, as math: 1{,}240
  const c1S = function (x, n) { const e = Math.floor(Math.log10(Math.abs(x)) + 1e-12), k = Math.pow(10, Math.max(0, e - n + 1)); return c1M(k * roundTo(x / k, Math.max(0, n - 1 - e)), Math.max(0, n - 1 - e)); };

  // how fast rock warms downward: place, gradient in °C/km, temperature of the ground in °C, depth of a borehole in km, what is behind the gradient
  const c1Heat = [
    ['an old shield', [12, 19, 1], [-4, 8, 1], [3, 9.5, 0.1], 'Old, thick lithosphere warms slowly downward, which is one reason why the deepest mines are in such places.'],
    ['a plain far from any plate edge', [22, 31, 1], [5, 18, 1], [2, 8, 0.1], 'Do not carry the gradient much deeper. At 100 km the same sum would give rock hot enough to melt, and S waves show that it is solid there.'],
    ['a young rift valley', [42, 78, 2], [14, 27, 1], [1, 3.6, 0.1], 'Thin, stretched lithosphere brings hot mantle close to the surface in a rift.']
  ];
  G['C1-02'] = function (r) {
    const kind = r.pick(['base of the crust', 'height from the root', 'seafloor depth', 'temperature', 'balance']);
    const rc = r.step(2700, 2850, 10), rm = r.pick([3250, 3300, 3300, 3350]), dr = rm - rc, C = c1M(rc), MM = c1M(rm);
    const rocks = 'Use ' + c1N(rc) + ' kg/m³ for the crust and ' + c1N(rm) + ' kg/m³ for the mantle. ', formula = 'r = \\dfrac{h\\rho_\\mathrm{c}}{\\rho_\\mathrm{m} - \\rho_\\mathrm{c}}';
    if (kind === 'base of the crust') {
      const h = r.step(1.2, 4.9, 0.1), H = r.int(28, 42), root = E().isostaticRoot(h, rc, rm), what = r.pick(['mountain range', 'plateau', 'highland']);
      if (root > 34 || h + H + root > 70) again();                         // no crust on Earth is much thicker than 70 km
      return num({ prompt: 'A ' + what + ' stands ' + fx(h, 1) + ' km above a plain at sea level. Seismic waves place the base of the crust ' + H + ' km below the plain. ' + rocks + 'If the ' + what + ' is in isostatic balance, how far below sea level is the base of the crust beneath it? Answer in kilometers to one decimal place.',
        answer: H + root, dp: 1, unit: 'km', hints: ['The extra crust, height plus root, weighs as much as the mantle that the root replaces.', 'The root is ' + tex(formula) + ', measured down from the base of the plain\'s crust.'],
        why: 'The root is ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + C + '}{' + dr + '} = ' + fx(root, 1)) + ' km, and ' + tex(H + ' + ' + fx(root, 1) + ' = ' + fx(H + roundTo(root, 1), 1)) + ' km. The height is not added, because it lies above sea level.',
        meta: { kind: kind, py: H + ' + earth.isostatic_root(' + h + ', ' + rc + ', ' + rm + ')' } });
    }
    if (kind === 'height from the root') {
      const root = r.step(4, 26, 0.5), h = 1000 * root * dr / rc;
      if (h < 700 || h > 5000) again();
      const land = r.pick(['highland', 'plateau']), say = land === 'highland' ? 'Seismic waves show that the base of the crust lies ' + fx(root, 1) + ' km deeper under a highland than under the coastal plain beside it, which stands at sea level. ' :
        'A plateau rises beside a coastal plain that stands at sea level. Seismic waves place the base of the crust ' + fx(root, 1) + ' km deeper under the plateau than under the plain. ';
      return num({ prompt: say + rocks + 'If the ' + land + ' is in isostatic balance, how high above sea level does it stand? Answer in meters, to the nearest 10 m.',
        answer: h, near: 10, unit: 'm', hints: ['A root of light crust in place of mantle can hold up a certain height and no more.', 'Solve ' + tex(formula) + ' for ' + tex('h') + '.'],
        why: tex('h = \\dfrac{r(\\rho_\\mathrm{m} - \\rho_\\mathrm{c})}{\\rho_\\mathrm{c}} = \\dfrac{' + fx(root, 1) + ' \\times ' + dr + '}{' + C + '} = ' + fx(h / 1000, 2)) + ' km, or ' + c1N(10 * roundTo(h / 10, 0)) + ' m. If the land stands much higher than that, something besides the root, such as hot, light mantle, is helping to hold it up.',
        meta: { kind: kind, py: '1000 * ' + root + ' / earth.isostatic_root(1, ' + rc + ', ' + rm + ')' } });
    }
    if (kind === 'seafloor depth') {
      const c = r.step(2750, 2850, 10), o = r.pick([2870, 2900, 2900, 2930, 2950]), Hc = r.int(26, 36), Ho = r.pick([5, 6, 7, 7, 8]), top = o * Ho + 3300 * (Hc - Ho), d = (top - c * Hc) / 2270;
      if (d < 4 || d > 6) again();
      const say = r.int(0, 1) ? 'The crust along a coast at sea level is ' + Hc + ' km thick, with a density of ' + c1N(c) + ' kg/m³. Offshore, the ocean crust is ' + Ho + ' km thick, with a density of ' + c1N(o) + ' kg/m³. ' :
        'A ship surveys the ocean floor off a coast that stands at sea level. The crust of the coast is ' + Hc + ' km thick, with a density of ' + c1N(c) + ' kg/m³. The crust under the ocean is ' + Ho + ' km thick, with a density of ' + c1N(o) + ' kg/m³. ';
      return num({ prompt: say + 'Use 1,030 kg/m³ for seawater and 3,300 kg/m³ for the mantle. If the two columns weigh the same down to ' + Hc + ' km, how deep is the sea there? Answer in kilometers to one decimal place.',
        answer: d, dp: 1, unit: 'km', hints: ['Add up density times thickness for each column. The ocean column holds water, crust and mantle.', 'With water of depth ' + tex('d') + ', the mantle in the ocean column is ' + tex(Hc + ' - ' + Ho + ' - d') + ' km thick.'],
        why: 'The coast weighs ' + tex(c1M(c) + ' \\times ' + Hc + ' = ' + c1M(c * Hc)) + ', in kg/m³ times km. The ocean column weighs ' + tex('1{,}030d + ' + c1M(o) + ' \\times ' + Ho + ' + 3{,}300(' + (Hc - Ho) + ' - d) = ' + c1M(top) + ' - 2{,}270d') + '. So ' + tex('d = \\dfrac{' + c1M(top) + ' - ' + c1M(c * Hc) + '}{2{,}270} = ' + fx(d, 1)) + ' km. Leaving out the weight of the water would give only ' + fx((top - c * Hc) / 3300, 1) + ' km.',
        meta: { kind: kind, py: 'earth.solve(lambda d: 1030 * d + ' + o + ' * ' + Ho + ' + 3300 * (' + Hc + ' - d - ' + Ho + ') - ' + c + ' * ' + Hc + ', 0, 20)' } });
    }
    if (kind === 'temperature') {
      const p = r.pick(c1Heat), g = r.step.apply(null, p[1]), T0 = r.step.apply(null, p[2]);
      if (r.int(0, 1)) {
        const z = r.step.apply(null, p[3]), T = T0 + g * z;
        return num({ prompt: 'Under ' + p[0] + ' the rock warms by ' + g + ' °C for each kilometer of depth. The ground at the surface averages ' + c1N(T0) + ' °C. How hot is the rock at the bottom of a borehole ' + fx(z, 1) + ' km deep, if the gradient stays the same all the way? Answer in degrees Celsius, to the nearest whole degree.',
          answer: T, dp: 0, unit: '°C', hints: ['The ground is not at 0 °C, so start from its temperature.', tex('T = T_0 + Gz') + ', with ' + tex('G') + ' the gradient and ' + tex('z') + ' the depth.'],
          why: tex('T = ' + T0 + ' + ' + g + ' \\times ' + fx(z, 1) + ' = ' + fx(T, 0)) + ' °C. ' + p[4], meta: { kind: kind, py: 'earth.geotherm(' + z + ', ' + g + ' * 2.5, 2.5, 0, ' + T0 + ')' } });
      }
      const z1 = r.step(0.8, 1.9, 0.1), T1 = Math.round(T0 + g * z1), G1 = (T1 - T0) / z1, goal = r.pick([120, 150, 180]), z = (goal - T0) / G1;
      if (z < z1 + 0.7 || z > 9.5) again();
      return num({ prompt: 'Under ' + p[0] + ' the ground averages ' + c1N(T0) + ' °C at the surface, and a thermometer ' + fx(z1, 1) + ' km down a borehole reads ' + T1 + ' °C. An energy company needs rock at ' + goal + ' °C. If the gradient stays the same, how deep must it drill? Answer in kilometers to one decimal place.',
        answer: z, dp: 1, unit: 'km', hints: ['Find the gradient first, from the two temperatures.', 'Then ask how many kilometers it takes to get from the temperature of the ground to ' + goal + ' °C.'],
        why: 'The gradient is ' + tex('\\dfrac{' + T1 + ' - ' + (T0 < 0 ? '(' + T0 + ')' : T0) + '}{' + fx(z1, 1) + '} = ' + roundTo(G1, 2)) + ' °C/km, and ' + tex('z = \\dfrac{' + goal + ' - ' + (T0 < 0 ? '(' + T0 + ')' : T0) + '}{' + roundTo(G1, 2) + '} = ' + fx(z, 1)) + ' km. ' +
          (z > 6 ? 'That is deeper than nearly all wells, so the company would do better to look for a place with a steeper gradient.' : z > 3.5 ? 'A hole that deep can be drilled, but it costs far more than one half as deep.' : 'That is within easy reach of a drill, which is why energy companies look for places with a steep gradient.'),
        meta: { kind: kind, py: z1 + ' * (' + goal + ' - ' + T0 + ') / (' + T1 + ' - ' + T0 + ')' } });
    }
    const h = r.step(1.4, 4.6, 0.1), need = roundTo(E().isostaticRoot(h, rc, rm), 1), off = r.step(2.5, 9, 0.1) * (r.int(0, 1) ? 1 : -1), has = roundTo(need + off, 1), gap = fx(Math.abs(off), 1), thin = off < 0;
    if (has < 2.5 || has > 38 || Math.abs(off) > 0.6 * need) again();
    const thing = r.pick(['block', 'range']), says = function (move, size) { return 'It would ' + move + ', because its root is ' + gap + ' km too ' + size; };
    return mc(r, { prompt: (thing === 'block' ? 'A block of crust stands ' : 'A narrow mountain range stands ') + fx(h, 1) + ' km above a plain at sea level. Seismic waves show that its root reaches ' + fx(has, 1) + ' km below the base of the plain\'s crust. ' + rocks + 'For now a stiff plate holds the ' + thing + ' where it is. What would the ' + thing + ' do if the plate gave way?',
      right: says(thin ? 'sink' : 'rise', thin ? 'thin' : 'thick'), wrong: [says(thin ? 'rise' : 'sink', thin ? 'thin' : 'thick'), says('sink', thin ? 'thick' : 'thin'), says('rise', thin ? 'thick' : 'thin')],
      hints: ['Work out the root that a ' + thing + ' of this height needs, and compare it with the root that it has.', 'Crust is lighter than mantle. Is a ' + thing + ' with a deep root held up by it or pulled down?'],
      why: 'Balance asks for a root of ' + tex('\\dfrac{' + fx(h, 1) + ' \\times ' + C + '}{' + dr + '} = ' + fx(need, 1)) + ' km, and this one has ' + fx(has, 1) + ' km. ' +
        (thin ? 'It is ' + gap + ' km short of the light crust that would hold the ' + thing + ' up, so the ' + thing + ' would sink.' : 'It has ' + gap + ' km more light crust than it needs, so the ' + thing + ' would rise, like a cork held under water.') + ' A root does not drag a ' + thing + ' down, because it is lighter than the mantle around it.',
      meta: { kind: kind } });
  };

  // the clocks: half-life and ages in one unit; step: an age is asked to the nearest such step and graded within one of them;
  // things: [subject, verb, what the isotope is compared with, the thing for short, range of ages]; claim: [subject, what the isotope belonged to, the thing for short, range of ages]
  const c1Clocks = [
    { iso: 'uranium-235', T: 704, unit: 'million years', step: 1, ask: 'Answer in millions of years, to the nearest million years.',
      things: [['Zircon crystals from a granite', 'hold', 'that they began with', 'granite', [120, 2400, 10]], ['Zircon crystals from a bed of volcanic ash', 'hold', 'that they began with', 'ash bed', [90, 2000, 10]]],
      claim: [['A dike of granite', 'its zircon crystals began with', 'dike', [120, 2400, 10]], ['A bed of volcanic ash', 'its zircon crystals began with', 'ash', [90, 2000, 10]]] },
    { iso: 'potassium-40', T: 1250, unit: 'million years', step: 10, ask: 'Answer in millions of years, to the nearest 10 million years.',
      things: [['Feldspar crystals from a lava flow', 'hold', 'that they began with', 'lava flow', [250, 2400, 10]], ['Flakes of mica from a granite', 'hold', 'that they began with', 'granite', [250, 2600, 10]]],
      claim: [['A lava flow', 'its feldspar crystals began with', 'lava', [250, 2400, 10]]] },
    { iso: 'uranium-238', T: 4468, unit: 'million years', step: 10, ask: 'Answer in millions of years, to the nearest 10 million years.',
      things: [['Zircon crystals from a gneiss', 'hold', 'that they began with', 'gneiss', [800, 3700, 10]], ['Zircon crystals from a granite', 'hold', 'that they began with', 'granite', [600, 3400, 10]]],
      claim: [['A gneiss', 'its zircon crystals began with', 'gneiss', [800, 3700, 10]]] },
    { iso: 'carbon-14', T: 5700, unit: 'years', step: 100, ask: 'Answer in years, to the nearest 100 years.',
      things: [['A spruce trunk from old lake clay', 'holds', 'that it held when the tree was alive', 'trunk', [6000, 34000, 100]], ['A bone from the floor of a cave', 'holds', 'that it held when the animal was alive', 'bone', [2000, 30000, 100]], ['A layer of peat from the bottom of a bog', 'holds', 'that it held when its plants were alive', 'peat', [1500, 13000, 100]]],
      claim: [['A bone from the floor of a cave', 'it held when the animal was alive', 'bone', [2000, 30000, 100]], ['A layer of peat from the bottom of a bog', 'it held when its plants were alive', 'peat', [1500, 13000, 100]]] }
  ];
  // an undated bed between two dated rocks: the older one and the younger one, how each shows its place, and the isotope that dated both
  const c1Between = [
    { bed: 'conglomerate', say: 'A bed of conglomerate lies on the worn top of a granite, and pebbles of that granite lie in it. A dike cuts through both.', of: ['Zircon crystals from the granite', 'those from the dike'], old: 'granite', young: 'dike', clock: 0,
      why: 'The conglomerate holds pebbles of the granite, so it is younger than the granite. The dike cuts the conglomerate, so it is younger still.' },
    { bed: 'limestone', say: 'A bed of limestone lies on a lava flow whose top had already weathered to soil. A granite has baked the limestone where the two meet.', of: ['Feldspar crystals from the lava flow', 'those from the granite'], old: 'lava flow', young: 'granite', clock: 1,
      why: 'The limestone was laid down on the lava flow, so it is younger than the flow. It was there to be baked by the granite, so it is older than the granite.' },
    { bed: 'shale', say: 'A bed of shale lies on a layer of volcanic ash. A dike cuts through the ash and the shale.', of: ['Zircon crystals from the ash', 'those from the dike'], old: 'ash', young: 'dike', clock: 0,
      why: 'The shale was laid down on the ash, so it is younger than the ash. The dike cuts the shale, so it is younger still.' }
  ];
  G['C1-08'] = function (r) {
    const kind = r.pick(['age', 'percent left', 'age limit', 'ages and order', 'order of events']);
    const later = function (f, T) { return T * Math.log(100 / f) / Math.LN2; };                         // age from the percent left
    const sum = function (f, T, end) { return '\\dfrac{\\ln(1/' + fx(f / 100, 3) + ')}{\\ln 2} \\times ' + c1M(T) + ' = ' + end; }, near = function (t, c) { return c1M(c.step * roundTo(t / c.step, 0)); };
    const rule = 'With a fraction ' + tex('f') + ' left, ' + tex('n = \\dfrac{\\ln(1/f)}{\\ln 2}') + ' half-lives have passed, and the age is ' + tex('n') + ' times the half-life.';
    if (kind === 'age') {
      const c = r.pick(c1Clocks), s = r.pick(c.things), f = roundTo(100 * Math.pow(0.5, r.step.apply(null, s[4]) / c.T), 1), t = later(f, c.T), n = t / c.T;
      if (f < 2 || Math.abs(n - Math.round(n)) < 0.03) again();
      const whole = Math.floor(n), up = c1Pct(whole), dn = c1Pct(whole + 1);
      return num({ prompt: s[0] + ' still ' + s[1] + ' ' + fx(f, 1) + '% of the ' + c.iso + ' ' + s[2] + '. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. How old is the ' + s[3] + '? ' + c.ask,
        answer: t, dp: 0, tol: c.step, unit: c.unit, hints: ['Between which two whole numbers of half-lives does ' + fx(f, 1) + '% fall?', rule],
        why: tex('n = \\dfrac{\\ln(1/' + fx(f / 100, 3) + ')}{\\ln 2} = ' + fx(n, 4)) + ' half-lives, and ' + tex(fx(n, 4) + ' \\times ' + c1M(c.T) + ' = ' + near(t, c)) + ' ' + c.unit + '. As a check, ' + fx(f, 1) + '% lies between ' + up + '% and ' + dn + '%, so ' + (whole === 0 ? 'less than one half-life' : 'more than ' + c1Word[whole] + (whole === 1 ? ' half-life' : ' half-lives') + ' but fewer than ' + c1Word[whole + 1]) + ' must have passed.',
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + f + ' - 1, earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'percent left') {
      const c = r.pick(c1Clocks), s = r.pick(c.claim), t = r.step.apply(null, s[3]), f = 100 * E().fractionLeft(t, c.T);
      return num({ prompt: s[0] + ' is thought to be ' + c1N(t) + ' ' + c.unit + ' old. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. If the age is right, what percent of the ' + c.iso + ' that ' + s[1] + ' should a laboratory find? Answer in percent, to one decimal place.',
        answer: f, dp: 1, tol: 0.1, unit: '%', hints: ['How many half-lives fit into that age? The number need not be whole.', 'After ' + tex('n') + ' half-lives the fraction left is ' + tex('\\left(\\tfrac{1}{2}\\right)^n') + '.'],
        why: tex('n = ' + c1M(t) + '/' + c1M(c.T) + ' = ' + fx(t / c.T, 4)) + ', and ' + tex('\\left(\\tfrac{1}{2}\\right)^{' + fx(t / c.T, 4) + '} = ' + fx(f / 100, 3)) + ', or ' + fx(f, 1) + '%. A laboratory that finds clearly more than this has shown that the ' + s[2] + ' is younger.',
        meta: { kind: kind, py: '100 * math.exp(-earth.decay_constant(' + c.T + ') * ' + t + ')' } });
    }
    if (kind === 'age limit') {
      const b = r.pick(c1Between), c = c1Clocks[b.clock], young0 = r.step(60, 900, 10), old0 = young0 + r.step(150, 1300, 10), fo = roundTo(100 * Math.pow(0.5, old0 / c.T), 1), fy = roundTo(100 * Math.pow(0.5, young0 / c.T), 1);
      const to = later(fo, c.T), ty = later(fy, c.T), most = r.int(0, 1) === 1, t = most ? to : ty;
      return num({ prompt: b.say + ' ' + b.of[0] + ' still hold ' + fx(fo, 1) + '% of the ' + c.iso + ' that they began with, and ' + b.of[1] + ' ' + fx(fy, 1) + '%. The half-life of ' + c.iso + ' is ' + c1N(c.T) + ' ' + c.unit + '. What is the ' + (most ? 'greatest' : 'least') + ' age that the ' + b.bed + ' can have? ' + c.ask,
        answer: t, dp: 0, tol: c.step, unit: c.unit, hints: ['Put the three rocks in order first. Which dated rock was there before the ' + b.bed + ', and which came after it?', rule],
        why: b.why + ' The ' + (most ? b.old : b.young) + ' therefore sets the ' + (most ? 'greatest' : 'least') + ' age: ' + tex(sum(most ? fo : fy, c.T, near(t, c))) + ' ' + c.unit + '. The ' + (most ? b.young : b.old) + ', at ' + near(most ? ty : to, c).replace('{,}', ',') + ' ' + c.unit + ', sets the ' + (most ? 'least' : 'greatest') + '.',
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + (most ? fo : fy) + ' - 1, earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'ages and order') {
      const rocks = r.shuffle([[r.pick(['Granite', 'Ash bed']), 'uranium-235', 704, [250, 2400, 10]], [r.pick(['Lava flow', 'Dike']), 'potassium-40', 1250, [250, 2600, 10]], ['Gneiss', 'uranium-238', 4468, [500, 2900, 10]]]).map(function (q) {
        const f = roundTo(100 * Math.pow(0.5, r.step.apply(null, q[3]) / q[2]), 1); return { name: q[0], iso: q[1], T: q[2], f: f, t: later(f, q[2]) };
      });
      const rank = function (x) { return 1 + rocks.filter(function (y) { return y.t > x.t; }).length; }, byAge = rocks.slice().sort(function (a, b) { return b.t - a.t; }), least = rocks.reduce(function (a, b) { return b.f < a.f ? b : a; });
      if (byAge[0].t < 1.1 * byAge[1].t || byAge[1].t < 1.1 * byAge[2].t) again();
      const trap = least !== byAge[0], small = function (x) { return x.name.toLowerCase(); };
      return tb({ prompt: 'Three rocks were dated, each with a different isotope. Find the age of each, to three significant figures, and number the rocks in order of age, with 1 for the oldest.',
        header: ['Rock', 'Isotope', 'Half-life (million years)', 'Parent left (%)', 'Age (million years)', 'Order'],
        rows: rocks.map(function (x) { return [x.name, x.iso, c1N(x.T), fx(x.f, 1), { v: x.t, dp: 0, tol: Number((0.0098 * x.t).toPrecision(3)) }, { v: rank(x), dp: 0, tol: 0.5 }]; }),
        hints: ['The half-lives differ, so the percent left does not show which rock is oldest.', rule],
        why: rocks.map(function (x) { return x.name + ': ' + tex(sum(x.f, x.T, c1S(x.t, 3))) + ' million years.'; }).join(' ') + (trap ? ' The ' + small(byAge[0]) + ' is the oldest, although the ' + small(least) + ' has the least of its parent left, because the half-lives differ.' : ' The ' + small(least) + ' is the oldest and also has the least of its parent left, but the percent alone could not have shown it, because the half-lives differ.'),
        meta: { kind: kind, py: '[' + rocks.map(function (x) { return 'earth.decay_age(100 / ' + x.f + ' - 1, earth.decay_constant(' + x.T + ')), ' + rank(x); }).join(', ') + ']' } });
    }
    // The order of events. L: lower beds laid down, T: tilting or folding, I: dike or granite, U: upper bed laid down, F: fault. The text states which came
    // before which; a wrong order is offered only when it breaks one of the stated relations.
    const low = r.pick(['limestone', 'shale']), upper = r.pick(['sandstone', 'conglomerate']), bend = r.pick([['tilted', 'tilting', 'steeply tilted'], ['folded', 'folding', 'tightly folded']]), body = r.pick(['dike', 'granite']), order = r.pick(['LTIUF', 'LTUIF', 'LTUFI', 'LTFIU', 'LTIFU', 'LTFUI']);
    const at = function (q, x) { return q.indexOf(x); }, before = function (q, a, b) { return at(q, a) < at(q, b); }, worn = 'the worn surface under the ' + upper;
    const early = before(order, 'I', 'U'), fEarly = before(order, 'F', 'U'), fFirst = before(order, 'F', 'I');
    const sayI = (body === 'dike' ? 'A dike ' : 'A body of granite ') + (early ? (body === 'dike' ? 'cuts the ' + bend[0] + ' ' + low + ' and ends at ' + worn + '.' : 'cuts the ' + bend[0] + ' ' + low + ', and pebbles of the granite lie in the ' + upper + '.') : (body === 'dike' ? 'cuts through the ' + bend[0] + ' ' + low + ' and the ' + upper + ' alike.' : 'cuts the ' + bend[0] + ' ' + low + ' and has baked the base of the ' + upper + '.'));
    const sayF = 'A fault shifts the ' + low + (fEarly ? '' : ' and the ' + upper) + (fFirst ? '' : fEarly ? ' and the ' + body : ', and the ' + body + ' too') + (fEarly ? ' but ends at ' + worn : '') + '.' + (fFirst ? ' The ' + body + ' crosses the fault without a break.' : '');
    const whyI = early ? (body === 'dike' ? 'The dike ends at the worn surface, so it was worn down before the ' + upper + ' was laid on it.' : 'Pebbles of the granite in the ' + upper + ' show that the granite was there first.') : (body === 'dike' ? 'The dike cuts the ' + upper + ', so it is younger.' : 'The granite baked the ' + upper + ', so the ' + upper + ' was there first.');
    const whyF = { LTIUF: 'The fault shifts all the other rocks, so it came last.', LTUIF: 'The fault shifts all the other rocks, so it came last.',
      LTUFI: 'The fault shifts the ' + upper + ', so it is younger than that bed, and the ' + body + ' crosses the fault without a break, so the ' + body + ' came last.',
      LTFIU: 'The fault stops at the worn surface too, and the ' + body + ' crosses it without a break, so the fault is older than both the ' + body + ' and the ' + upper + '.',
      LTIFU: 'The fault shifts the ' + body + ' but stops at the worn surface, so it came between the ' + body + ' and the ' + upper + '.',
      LTFUI: 'The fault stops at the worn surface, so it is older than the ' + upper + '.' }[order];
    const stated = ['LT', 'LI', 'LF', 'LU', 'TU', early ? 'IU' : 'UI', fEarly ? 'FU' : 'UF', fFirst ? 'FI' : 'IF'], fits = function (q) { return stated.every(function (p) { return before(q, p[0], p[1]); }); };
    const swap = function (a, b) { return order.split('').map(function (x) { return x === a ? b : x === b ? a : x; }).join(''); }, drop = function (x) { return order.replace(x, ''); };
    // cross-cutting read the wrong way round; the contact with the upper bed misread; the fault taken for the last event; igneous rock taken for the floor; tilting taken for the last event
    const slips = r.shuffle([swap('I', 'F'), swap('I', 'U')]).concat(r.shuffle([swap('F', 'U'), drop('F') + 'F', 'I' + drop('I'), drop('T') + 'T', 'LU' + drop('U').slice(1)])).filter(function (q, i, a) { return q !== order && !fits(q) && a.indexOf(q) === i; });
    if (slips.length < 3 || !fits(order)) again();
    const names = { L: low, T: bend[1], I: body, U: upper, F: 'fault' }, list = function (q) { const t = q.split('').map(function (x) { return names[x]; }).join(', '); return t.charAt(0).toUpperCase() + t.slice(1); };
    return mc(r, { prompt: 'A cliff shows beds of ' + low + ' that are ' + bend[2] + '. A flat bed of ' + upper + ' lies across their worn edges. ' + sayI + ' ' + sayF + ' In what order did these things come about, from first to last?',
      right: list(order), wrong: slips.slice(0, 3).map(list), hints: ['Whatever cuts, tilts or shifts a rock is younger than that rock.', 'Ask of the ' + body + ' and of the fault: was the ' + upper + ' there yet?'],
      why: 'The ' + low + ' had to be there before anything could tilt or cut it. The ' + upper + ' lies flat across worn edges, so the ' + bend[1] + ' and a time of erosion came before it. ' + whyI + ' ' + whyF, meta: { kind: kind } });
  };
  const c1Word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], c1Pct = function (n) { return String(roundTo(100 / Math.pow(2, n), 1)); };

  const c1Two = function (x) { return (x < 10 ? '0' : '') + x; };
  // a time of day from hours, minutes and tenths of a second past the hour: 14:07:52.6
  const c1Clock = function (h, m, tenths) { const M1 = m + Math.floor(tenths / 600), t = tenths % 600; return c1Two((h + Math.floor(M1 / 60)) % 24) + ':' + c1Two(M1 % 60) + ':' + c1Two(Math.floor(t / 10)) + '.' + t % 10; };
  G['C1-10'] = function (r) {
    const kind = r.pick(['distance', 'lag', 'start time', 'three stations', 'epicenter']);
    const speeds = 'Take 6.0 km/s for P waves and 3.5 km/s for S waves. ', site = r.pick(['At a station', 'At a station on an island', 'At a station beside a dam', 'At a station in an old mine']), worth = '\\dfrac{6.0 \\times 3.5}{6.0 - 3.5} = 8.4';
    if (kind === 'distance') {
      const h = r.int(0, 23), m = r.int(0, 59), p = r.int(10, 599), lag = r.int(31, 238), d = E().spDistance(lag / 10, 6, 3.5);
      return num({ prompt: site + ' the P wave of an earthquake arrives at ' + c1Clock(h, m, p) + ' and the S wave at ' + c1Clock(h, m, p + lag) + '. ' + speeds + 'How far from the station did the earthquake start? Answer in kilometers, to the nearest kilometer.',
        answer: d, dp: 0, unit: 'km', hints: ['How many seconds is the S wave behind the P wave?', 'A second of lag is worth ' + tex('\\dfrac{6.0 \\times 3.5}{6.0 - 3.5}') + ' km.'],
        why: 'The S wave is ' + fx(lag / 10, 1) + ' s behind. Each second is worth ' + tex(worth) + ' km, so ' + tex('d = ' + fx(lag / 10, 1) + ' \\times 8.4 = ' + fx(d, 0)) + ' km. A slip of 0.1 s in picking a wave would change this by less than 1 km.',
        meta: { kind: kind, py: 'earth.sp_distance(' + lag / 10 + ', 6.0, 3.5)' } });
    }
    if (kind === 'lag') {
      const d = r.int(24, 200), s = d / 8.4, where = r.pick(['a hospital', 'a school', 'a railroad bridge', 'a dam', 'a small town']);
      return num({ prompt: 'An earthquake starts ' + d + ' km from ' + where + '. ' + speeds + 'How many seconds after the first P wave does the first S wave arrive there? Answer to one decimal place.',
        answer: s, dp: 1, tol: 0.1, unit: 's', hints: ['Both waves set out at the same moment. How long does each take?', 'Subtract the two travel times, or use what one second of lag is worth.'],
        why: tex('\\dfrac{' + d + '}{3.5} - \\dfrac{' + d + '}{6.0} = ' + fx(d / 3.5, 2) + ' - ' + fx(d / 6, 2) + ' = ' + fx(s, 1)) + ' s. The S wave shakes the ground harder, so the first small jolt is the time to Drop, Cover, and Hold On.',
        meta: { kind: kind, py: d + ' * (6.0 - 3.5) / (6.0 * 3.5)' } });
    }
    if (kind === 'start time') {
      const h = r.int(0, 23), m = r.int(0, 59), lag = r.step(3.4, 23.8, 0.1), run = 1.4 * lag, p = r.step(Math.ceil(run) + 3, 59.8, 0.1);
      if (p > 59.9) again();
      const hm = c1Two(h) + ':' + c1Two(m), d = 8.4 * lag;
      return num({ prompt: site + ' the P wave of an earthquake arrives at ' + hm + ':' + (p < 10 ? '0' : '') + fx(p, 1) + ', and the S wave comes ' + fx(lag, 1) + ' s later. ' + speeds + 'How many seconds after ' + hm + ':00 did the earthquake start? Answer to one decimal place.',
        answer: p - run, dp: 1, tol: 0.1, unit: 's', hints: ['The lag gives the distance. How long did the P wave need to cover it?', 'The earthquake started that much earlier than the P wave arrived.'],
        why: 'The distance is ' + tex(fx(lag, 1) + ' \\times 8.4 = ' + roundTo(d, 2)) + ' km, which the P wave covers in ' + tex(roundTo(d, 2) + '/6.0 = ' + roundTo(run, 2)) + ' s. The start was at ' + tex(fx(p, 1) + ' - ' + roundTo(run, 2) + ' = ' + fx(p - run, 1)) + ' s. Every station should give the same moment, and one that does not has a wrong clock or a badly picked wave.',
        meta: { kind: kind, py: p + ' - earth.sp_distance(' + lag + ', 6.0, 3.5) / 6.0' } });
    }
    if (kind === 'three stations') {
      const who = r.pick([['North station', 'East station', 'West station'], ['Harbor station', 'Hill station', 'Island station']]), t0 = r.step(2, 20, 0.1), hm = c1Two(r.int(0, 23)) + ':' + c1Two(r.int(0, 59)), ds = [], rows = [];
      while (ds.length < 3) { const d = r.int(28, 200); if (ds.every(function (x) { return Math.abs(x - d) > 14; })) ds.push(d); }
      ds.forEach(function (d, i) {
        const p = roundTo(t0 + d / 6, 1), s = roundTo(t0 + d / 3.5, 1), lag = roundTo(s - p, 1);
        rows.push({ name: who[i], p: p, s: s, lag: lag, d: 8.4 * lag });
      });
      const near = rows.reduce(function (a, b) { return b.d < a.d ? b : a; });
      return tb({ prompt: 'Three stations record one earthquake. Times are in seconds after ' + hm + ':00. ' + speeds + 'Find how far the S wave lags behind the P wave at each station, in seconds to one decimal place, and the distance to the earthquake, to the nearest kilometer.',
        header: ['Station', 'P wave (s)', 'S wave (s)', 'Lag (s)', 'Distance (km)'], rows: rows.map(function (x) { return [x.name, fx(x.p, 1), fx(x.s, 1), { v: x.lag, dp: 1 }, { v: x.d, dp: 0, tol: 0.5 }]; }),
        hints: ['The lag is the S time minus the P time.', 'A second of lag is worth ' + tex('\\dfrac{6.0 \\times 3.5}{6.0 - 3.5}') + ' km.'],
        why: 'Each second of lag is worth ' + tex(worth) + ' km. ' + rows.map(function (x) { return x.name + ': ' + tex(fx(x.s, 1) + ' - ' + fx(x.p, 1) + ' = ' + fx(x.lag, 1)) + ' s and ' + tex(fx(x.lag, 1) + ' \\times 8.4 = ' + fx(x.d, 0)) + ' km.'; }).join(' ') + ' The ' + near.name.toLowerCase() + ' is closest, and there the two waves are closest together.',
        meta: { kind: kind, py: '[' + rows.map(function (x) { return x.s + ' - ' + x.p + ', earth.sp_distance(' + x.s + ' - ' + x.p + ', 6.0, 3.5)'; }).join(', ') + ']' } });
    }
    // Four places and three stations. Each station stands where it is as far from the epicenter as from one other place, and equally far from the remaining two
    // (it lies on two perpendicular bisectors). So every distance is found at exactly two places, no choice stands out, and each wrong place fits one station.
    const cross = function (p, q, u, v) {                                // the point as far from p as from q, and as far from u as from v
      const a = q[0] - p[0], b = q[1] - p[1], c = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2, d = v[0] - u[0], e = v[1] - u[1], f = (v[0] * v[0] + v[1] * v[1] - u[0] * u[0] - u[1] * u[1]) / 2, k = a * e - b * d;
      return [(c * e - b * f) / k, (a * f - c * d) / k];
    };
    let P = null, near = null, far = null;
    for (let tries = 0; tries < 80 && !P; tries++) {
      const q = [0, 1, 2, 3].map(function () { return [r.int(0, 240), r.int(0, 240)]; }), S = [cross(q[0], q[1], q[2], q[3]), cross(q[0], q[2], q[1], q[3]), cross(q[0], q[3], q[1], q[2])];
      const gap = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, a = S.map(function (x) { return gap(x, q[0]); }), b = [gap(S[0], q[2]), gap(S[1], q[1]), gap(S[2], q[1])];
      if (a.concat(b).every(function (x) { return x > 25 && x < 290; }) && a.every(function (x, k) { return Math.abs(x - b[k]) > 0.22 * Math.max(x, b[k]); })) { P = q; near = a; far = b; }
    }
    if (!P) again();
    const lags = near.map(function (x) { return roundTo(x / 8.4, 1); }), D = lags.map(function (x) { return Math.round(8.4 * x); }), O = far.map(Math.round);
    const places = r.shuffle(['The dam', 'The hot spring', 'The old mine', 'The ferry town', 'The mountain pass']), line = function (p, o) { return p + ', ' + o[0] + ' km from station 1, ' + o[1] + ' km from station 2 and ' + o[2] + ' km from station 3'; };
    return mc(r, { prompt: 'The S wave of a shallow earthquake follows the P wave by ' + fx(lags[0], 1) + ' s at station 1, by ' + fx(lags[1], 1) + ' s at station 2 and by ' + fx(lags[2], 1) + ' s at station 3. ' + speeds + 'Which of these places was at the epicenter?',
      right: line(places[0], D), wrong: [line(places[1], [D[0], O[1], O[2]]), line(places[2], [O[0], D[1], O[2]]), line(places[3], [O[0], O[1], D[2]])], hints: ['Turn each lag into a distance. What is one second worth?', 'The epicenter has to fit every station, not only one of them.'],
      why: 'Each second of lag is worth ' + tex(worth) + ' km, so the distances are ' + tex(fx(lags[0], 1) + ' \\times 8.4 = ' + D[0]) + ', ' + tex(fx(lags[1], 1) + ' \\times 8.4 = ' + D[1]) + ' and ' + tex(fx(lags[2], 1) + ' \\times 8.4 = ' + D[2]) + ' km. Only ' + places[0].toLowerCase() + ' fits all three. Each of the other places fits one station, and one station tells how far away an earthquake was but not in which direction.', meta: { kind: kind } });
  };

  // streams that belong together: name, width, mean depth and mean speed as [lowest, highest, step]
  const c1Streams = [['A mountain creek', [2, 5, 0.5], [0.2, 0.5, 0.05], [0.5, 1.5, 0.05]], ['A small river', [10, 26, 1], [0.6, 1.6, 0.1], [0.4, 1.3, 0.05]], ['A large river', [70, 190, 5], [2.2, 5.8, 0.2], [0.6, 1.8, 0.05]]];
  // layers and their hydraulic conductivity in m/day
  const c1Layers = [['gravel', [110, 320, 10]], ['coarse sand', [25, 80, 1]], ['medium sand', [6, 20, 1]], ['fine sand', [1.5, 5, 0.5]]];
  G['C1-11'] = function (r) {
    const kind = r.pick(['gradient', 'discharge', 'same discharge', 'Darcy', 'which layer']);
    if (kind === 'gradient') {
      const scene = r.pick(['contours', 'lowland', 'height']);
      if (scene === 'contours') {
        const top = r.step(640, 2400, 20), drop = r.pick([40, 60, 80, 100, 120]), L = r.step(1.8, 7.5, 0.1), v = drop / L;
        if (v < 8 || v > 55) again();
        return num({ prompt: 'On a map a mountain stream crosses the ' + c1N(top) + ' m contour and, ' + fx(L, 1) + ' km farther along its channel, the ' + c1N(top - drop) + ' m contour. What is the average gradient of this reach? Answer in meters per kilometer, to one decimal place.',
          answer: v, dp: 1, unit: 'm/km', hints: ['How far does the water fall between the two contours?', 'Divide the fall by the distance along the channel.'],
          why: tex('\\dfrac{' + c1M(top) + ' - ' + c1M(top - drop) + '}{' + fx(L, 1) + '} = ' + fx(v, 1)) + ' m/km. Measure along the bends of the channel. The straight distance is shorter and would make the stream look too steep.',
          meta: { kind: kind, py: '1 / (' + fx(L, 1) + ' / ' + drop + ')' } });
      }
      if (scene === 'lowland') {
        const L = r.int(22, 95), v0 = r.step(0.15, 0.95, 0.01), top = r.int(60, 320), drop = Math.round(v0 * L), v = drop / L;
        if (drop < 8 || drop > top - 5) again();
        return num({ prompt: 'A river leaves a lake at ' + top + ' m above sea level. At a town ' + L + ' km farther along its channel, the river stands at ' + (top - drop) + ' m. What is the average gradient of the river between the two? Answer in meters per kilometer, to two decimal places.',
          answer: v, dp: 2, unit: 'm/km', hints: ['How far does the river fall on the way?', 'Divide the fall by the distance along the channel.'],
          why: tex('\\dfrac{' + top + ' - ' + (top - drop) + '}{' + L + '} = ' + fx(v, 2)) + ' m/km. That is a gentle slope, as rivers have in their lower courses. Near its source a stream may fall ten or fifty times as steeply.',
          meta: { kind: kind, py: '1 / (' + L + ' / ' + drop + ')' } });
      }
      const g = r.step(2.4, 18, 0.2), L = r.step(3.5, 19, 0.1), top = r.int(420, 1650), end = top - g * L;
      if (end < 60) again();
      return num({ prompt: 'A stream leaves a spring at ' + c1N(top) + ' m above sea level. Over the next ' + fx(L, 1) + ' km of its channel the average gradient is ' + fx(g, 1) + ' m per kilometer. How high above sea level is the stream at the end of that stretch? Answer in meters, to the nearest meter.',
        answer: end, dp: 0, unit: 'm', hints: ['The gradient tells how far the water falls in each kilometer.', 'Find the whole fall, and take it from the height of the spring.'],
        why: 'The stream falls ' + tex(fx(g, 1) + ' \\times ' + fx(L, 1) + ' = ' + fx(g * L, 1)) + ' m, and ' + tex(c1M(top) + ' - ' + fx(g * L, 1) + ' = ' + c1M(end)) + ' m. It is only an average: streams are usually steeper near their source than farther down.',
        meta: { kind: kind, py: top + ' - ' + fx(L, 1) + ' * ' + fx(g, 1) } });
    }
    const s = r.pick(c1Streams), w = r.step.apply(null, s[1]), d = r.step.apply(null, s[2]), v = r.step.apply(null, s[3]), Q = w * d * v, W = function (x) { return String(x); };
    if (v * v > 9.8 * d) again();                                          // water in a natural channel seldom outruns its own waves
    if (kind === 'discharge') return num({ prompt: s[0] + ' is ' + W(w) + ' m wide and ' + fx(d, s[2][2] < 0.1 ? 2 : 1) + ' m deep on average at a gauging station, and its water moves at ' + fx(v, 2) + ' m/s on average. What is its discharge? Answer in cubic meters per second, to three significant figures.',
      answer: Q, sf: 3, unit: 'm³/s', hints: ['How much water passes in one second? Picture a block as wide and as deep as the channel.', 'The block is as long as the distance that the water moves in one second.'],
      why: tex('Q = ' + W(w) + ' \\times ' + fx(d, s[2][2] < 0.1 ? 2 : 1) + ' \\times ' + fx(v, 2) + ' = ' + c1S(Q, 3)) + ' m³/s. Use the average depth and speed. The water in the middle is deeper and faster, and its figures would make the discharge too large.',
      meta: { kind: kind, py: '(' + W(w) + ' * ' + d + ') / (1 / ' + v + ')' } });
    if (kind === 'same discharge') {
      const w2 = r.step(0.45, 0.9, 0.05) * w, wb = s[1][2] < 1 ? roundTo(w2, 1) : Math.round(w2), db = roundTo(d * r.pick([0.8, 0.9, 1.1, 1.2, 1.4, 1.6, 1.8]), s[2][2] < 0.1 ? 2 : 1), vb = Q / (wb * db), dd = s[2][2] < 0.1 ? 2 : 1;
      if (vb < 0.3 || vb > 3.2 || Math.abs(vb / v - 1) < 0.12 || vb * vb > 9.8 * db) again();
      const gap = vb < v || r.int(0, 1) ? ['under a bridge', 'under the bridge', 'around the bridge'] : ['in a rocky narrows', 'in the narrows', 'in the narrows'];
      return num({ prompt: s[0] + ' is ' + W(w) + ' m wide and ' + fx(d, dd) + ' m deep on average, and it flows at ' + fx(v, 2) + ' m/s. Farther down, ' + gap[0] + ', the channel is ' + W(wb) + ' m wide and ' + fx(db, dd) + ' m deep on average. No water joins or leaves in between. How fast does the water flow ' + gap[1] + ', on average? Answer in meters per second, to two decimal places.',
        answer: vb, dp: 2, tol: 0.01, unit: 'm/s', hints: ['The same amount of water must pass both places in every second.', 'Set width times depth times speed at one place equal to the same product at the other.'],
        why: tex('\\dfrac{' + W(w) + ' \\times ' + fx(d, dd) + ' \\times ' + fx(v, 2) + '}{' + W(wb) + ' \\times ' + fx(db, dd) + '} = ' + fx(vb, 2)) + ' m/s. ' + (vb > v ? 'The channel is smaller there, so the water has to move faster, and it can scour the bed ' + gap[2] + '.' : 'The channel is larger there, so the water moves more slowly, and it may drop some of its sand and gravel.'),
        meta: { kind: kind, py: v + ' * (' + W(w) + ' / ' + W(wb) + ') * (' + d + ' / ' + db + ')' } });
    }
    if (kind === 'Darcy') {
      const m = r.pick(c1Layers), K = r.step.apply(null, m[1]), L = r.step(150, 900, 50), b = r.int(4, 24), wide = r.step(120, 600, 20), h1 = r.step(18, 95, 0.1), dh = r.step(0.4, 7, 0.1), i = dh / L, q = K * i * b * wide, A = b * wide;
      if (i < 0.001 || i > 0.012 || q < 12 || (m[0] === 'gravel' && i > 0.004)) again();
      const where = 'Two wells reach a layer of ' + m[0] + ' that is ' + b + ' m thick and ' + wide + ' m wide. The second well lies ' + L + ' m from the first, straight down the flow. The water stands ' + fx(h1, 1) + ' m above sea level in the first well and ' + fx(h1 - dh, 1) + ' m in the second. ';
      const slope = 'The gradient is ' + tex('i = \\dfrac{' + fx(h1, 1) + ' - ' + fx(h1 - dh, 1) + '}{' + L + '} = ' + sg(i, 4)) + ' and the area is ' + tex('A = ' + b + ' \\times ' + wide + ' = ' + c1M(A)) + ' m². ';
      if (r.int(0, 2)) return num({ prompt: where + 'The hydraulic conductivity of the ' + m[0] + ' is ' + fx(K, m[1][2] < 1 ? 1 : 0) + ' m/day. How much water flows through the layer in a day? Answer in cubic meters per day, to three significant figures.',
        answer: q, sf: 3, unit: 'm³/day', hints: ['The gradient is the drop in the water level divided by the distance between the wells.', 'Darcy\'s law: ' + tex('Q = KiA') + ', with ' + tex('A') + ' the area that the water passes through, thickness times width.'],
        why: slope + 'So ' + tex('Q = KiA = ' + fx(K, m[1][2] < 1 ? 1 : 0) + ' \\times ' + sg(i, 4) + ' \\times ' + c1M(A) + ' = ' + c1S(q, 3)) + ' m³/day. That is only ' + sg(q / A, 2) + ' m³ a day through each square meter, because groundwater moves slowly.',
        meta: { kind: kind, py: 'earth.darcy(' + K + ', ' + dh + ' / ' + L + ', ' + b + ' * ' + wide + ')' } });
      const qq = Number(q.toPrecision(3)), k = qq / (i * A);
      return num({ prompt: where + 'A ditch across the whole layer catches all the water that flows through it, ' + c1N(qq, qq < 100 ? 1 : 0) + ' m³ a day. What is the hydraulic conductivity of the layer? Answer in meters per day, to three significant figures.',
        answer: k, sf: 3, unit: 'm/day', hints: ['The gradient is the drop in the water level divided by the distance between the wells.', 'Solve Darcy\'s law, ' + tex('Q = KiA') + ', for ' + tex('K') + '.'],
        why: slope + 'So ' + tex('K = \\dfrac{Q}{iA} = \\dfrac{' + c1M(qq, qq < 100 ? 1 : 0) + '}{' + sg(i, 4) + ' \\times ' + c1M(A) + '} = ' + c1S(k, 3)) + ' m/day, a usual value for ' + m[0] + '. Leaving out the gradient would give only ' + sg(qq / A, 2) + ' m/day, far too little for ' + m[0] + '.',
        meta: { kind: kind, py: qq + ' * ' + L + ' / (' + b + ' * ' + wide + ' * ' + dh + ')' } });
    }
    // four layers: the most water is found where conductivity times gradient is largest; the traps are the steepest water table and the highest conductivity
    const four = [['Gravel', r.step(100, 300, 10), r.step(0.2, 1.2, 0.1)], ['Coarse sand', r.step(25, 60, 5), r.step(1, 6, 0.5)], ['Fine sand', r.step(2, 6, 0.5), r.step(8, 32, 1)], ['Sandy clay', r.pick([0.01, 0.02, 0.05]), r.step(35, 80, 5)]].map(function (q) { return { name: q[0], K: q[1], g: q[2], v: q[1] * q[2] / 1000 }; });
    const best = four.slice().sort(function (a, b) { return b.v - a.v; });
    if (best[0].v < 1.5 * best[1].v) again();
    const say = function (q) { return q.name + ' with a conductivity of ' + q.K + ' m/day, where the water table falls ' + q.g + ' m in a kilometer'; };
    return mc(r, { prompt: 'Groundwater flows through four layers. Through which one does the most water pass in a day, for each square meter that it crosses?', right: say(best[0]), wrong: best.slice(1).map(say),
      hints: ['Neither the most open layer nor the steepest water table settles it alone.', 'By Darcy\'s law the flow through one square meter is ' + tex('Ki') + ', with ' + tex('i') + ' the fall in meters for each meter of distance.'],
      why: 'In cubic meters a day through each square meter: ' + four.map(function (q) { return q.name.toLowerCase() + ' ' + tex(q.K + ' \\times ' + roundTo(q.g / 1000, 6) + ' = ' + Number(q.v.toPrecision(2))); }).join(', ') + '. The water table is steepest in the sandy clay because so little water gets through it.', meta: { kind: kind } });
  };
