  // ---------------------------------------------------------------------------------------------------------------------
  // S4, structural geology: stress on a plane, Coulomb failure and pore pressure, three-point problems, the speed of plates
  // ---------------------------------------------------------------------------------------------------------------------
  // Compression is positive, and theta runs from the direction of the largest stress to the normal of the plane, as in the lessons.
  const s4Half = function (x) { return fx(x, Number.isInteger(x) ? 0 : 1); };                 // 69 or 69.5: half of a whole number
  const s4Az = function (a) { return ('00' + (Math.round(a) % 360)).slice(-3); };             // an azimuth in three digits
  const s4Cap = function (t) { return t[0].toUpperCase() + t.slice(1); };
  const s4Toward = function (a) { return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(a / 45) % 8]; };
  // where the rock is, and whether its largest stress is vertical (the crust stretches) or horizontal (it is squeezed)
  const s4Ground = [['Under the floor of a rift valley', true], ['Under a coastal plain whose crust is being stretched', true], ['At the front of a growing mountain range', false], ['Under a high plateau squeezed from both sides', false]];
  const s4Sides = [['east', 'east and west'], ['west', 'east and west'], ['north', 'north and south'], ['south', 'north and south']];
  const s4Cuts = [['a fault', 'the fault'], ['a bedding plane', 'the bedding plane'], ['an old fracture', 'the fracture']];
  // principal stresses in whole MPa: the vertical one is the weight of 1.3 to 4.5 km of rock, and friction limits the ratio of the two
  const s4Stress = function (r) {
    const g = r.pick(s4Ground), side = r.pick(s4Sides), up = g[1], v = up ? r.int(40, 118) : r.int(34, 66);
    const h = Math.round(v * (up ? r.step(0.6, 0.8, 0.01) : r.step(1.5, 2.3, 0.05))), s1 = up ? v : h, s3 = up ? h : v;
    return { where: g[0], up: up, dir: side[0], from: side[1], s1: s1, s3: s3, c: (s1 + s3) / 2, R: (s1 - s3) / 2,
      text: up ? 'The largest principal stress there is vertical, ' + s1 + ' MPa, and the smallest is horizontal, ' + s3 + ' MPa from ' + side[1] + '.'
        : 'The largest principal stress there is horizontal, ' + s1 + ' MPa from ' + side[1] + ', and the smallest is vertical, ' + s3 + ' MPa.' };
  };
  const s4Theta = function (s, d) { return s.up ? tex('\\theta = ' + d + '^\\circ') : tex('\\theta = 90^\\circ - ' + d + '^\\circ = ' + (90 - d) + '^\\circ'); };
  const s4Tau = '\\tau = \\dfrac{\\sigma_1 - \\sigma_3}{2}\\sin 2\\theta', s4Sig = '\\sigma_\\mathrm{n} = \\dfrac{\\sigma_1 + \\sigma_3}{2} + \\dfrac{\\sigma_1 - \\sigma_3}{2}\\cos 2\\theta';

  G['S4-01'] = function (r) {
    const kind = r.pick(['normal stress', 'largest stress', 'two planes at right angles', 'two faults', 'which plane']);
    if (kind === 'normal stress') {
      const s = s4Stress(r), cut = r.pick(s4Cuts), d = r.int(0, 1) ? r.int(12, 38) : r.int(52, 84), th = s.up ? d : 90 - d, sn = E().mohr(s.s1, s.s3, th)[0];
      return num({ prompt: s.where + ', ' + cut[0] + ' dips ' + d + '° toward the ' + s.dir + '. ' + s.text + ' Compression is positive. What is the normal stress on ' + cut[1] + '? Answer in MPa to one decimal place.',
        answer: sn, dp: 1, unit: 'MPa', hints: ['Sketch the plane edge-on and draw its normal. The angle ' + tex('\\theta') + ' runs from the direction of the largest stress to that normal, and the normal of a plane stands as far from vertical as the plane dips.', tex(s4Sig) + '.'],
        why: (s.up ? 'The largest stress is vertical, so ' + tex('\\theta') + ' equals the dip, ' + d + '°. ' : 'The largest stress is horizontal, so ' + s4Theta(s, d) + '. ') + tex('\\sigma_\\mathrm{n} = ' + s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos ' + 2 * th + '^\\circ = ' + fx(sn, 1)) + ' MPa. ' +
          (!s.up ? 'Taking the dip itself for ' + tex('\\theta') + ' would give ' + fx(2 * s.c - sn, 1) + ' MPa.' : d > 45 ? 'So steep a plane is pressed mostly by the horizontal stress, and the answer lies nearer ' + s.s3 + ' than ' + s.s1 + '.' : 'So gentle a plane is pressed mostly by the vertical stress, and the answer lies nearer ' + s.s1 + ' than ' + s.s3 + '.'),
        meta: { kind: kind, py: s.s1 + ' * math.cos(math.radians(' + th + ')) ** 2 + ' + s.s3 + ' * math.sin(math.radians(' + th + ')) ** 2' } });
    }
    if (kind === 'largest stress') {
      const lab = r.int(0, 1) === 1, s = s4Stress(r), th = lab ? r.int(52, 66) : r.int(24, 66), s3 = lab ? r.step(15, 60, 5) : s.s3, half = lab ? s3 * r.step(0.3, 0.75, 0.01) : s.R;
      const t = roundTo(half * Math.sin(2 * E().rad(th)), 1), diff = 2 * t / Math.sin(2 * E().rad(th)), s1 = s3 + diff;
      const story = lab ? 'A cylinder of ' + r.pick(['granite', 'sandstone', 'marble']) + ' with a smooth saw cut through it stands in a laboratory press. The normal of the cut makes ' + th + '° with the axis of the cylinder. Oil presses on the sides with ' + s3 + ' MPa, the smallest principal stress, and a piston presses along the axis with the largest. The shear stress on the cut is ' + fx(t, 1) + ' MPa. How large is the stress from the piston?'
        : s.where + ', a fault dips ' + (s.up ? th : 90 - th) + '° toward the ' + s.dir + '. ' + (s.up ? 'The smallest principal stress there is horizontal, ' + s3 + ' MPa from ' + s.from + ', and the largest is vertical.' : 'The smallest principal stress there is vertical, ' + s3 + ' MPa, and the largest is horizontal, from ' + s.from + '.') + ' The shear stress on the fault is ' + fx(t, 1) + ' MPa. How large is the largest principal stress?';
      return num({ prompt: story + ' Answer in MPa to one decimal place.',
        answer: s1, dp: 1, unit: 'MPa', hints: ['Shear stress comes from the difference between the two principal stresses. Find that difference first.', tex(s4Tau) + ', with ' + tex('\\theta') + ' from the direction of the largest stress to the normal of the plane.'],
        why: tex('\\sigma_1 - \\sigma_3 = \\dfrac{2 \\times ' + fx(t, 1) + '}{\\sin ' + 2 * th + '^\\circ} = ' + fx(diff, 1)) + ' MPa, so ' + tex('\\sigma_1 = ' + s3 + ' + ' + fx(diff, 1) + ' = ' + fx(s1, 1)) + ' MPa. No plane there carries more shear stress than half of the difference, ' + fx(diff / 2, 1) + ' MPa.',
        meta: { kind: kind, py: s3 + ' + ' + t + ' / (math.sin(math.radians(' + th + ')) * math.cos(math.radians(' + th + ')))' } });
    }
    if (kind === 'two planes at right angles') {
      const place = r.pick(['In the rock between two levels of a deep gold mine, far from any tunnel', 'In granite far below a mountain range', 'Deep in the limestone under a wide plain']), a = r.int(24, 78), b = r.int(18, 78), t = r.int(4, 17), big = r.int(0, 1) === 1;
      const c = (a + b) / 2, R = Math.hypot((a - b) / 2, t), x = big ? c + R : c - R;
      if (Math.abs(a - b) < 6 || c - R < 8 || (c + R) / (c - R) > 2.8) again();
      return num({ prompt: place + ', the normal stress at one point is ' + a + ' MPa on a horizontal plane and ' + b + ' MPa on a vertical plane. The shear stress on each of the two is ' + t + ' MPa, and the direction of the intermediate principal stress lies in both. What is the ' + (big ? 'largest' : 'smallest') + ' principal stress there? Answer in MPa to one decimal place.',
        answer: x, dp: 1, unit: 'MPa', hints: ['On the Mohr circle two planes at right angles stand at opposite ends of a diameter. Where is its center?', 'The radius is ' + tex('\\sqrt{\\left(\\dfrac{\\sigma_a - \\sigma_b}{2}\\right)^2 + \\tau^2}') + ', with ' + tex('\\sigma_a') + ' and ' + tex('\\sigma_b') + ' the two normal stresses.'],
        why: 'The center is ' + tex('(' + a + ' + ' + b + ')/2 = ' + s4Half(c)) + ' MPa and the radius ' + tex('\\sqrt{' + s4Half(Math.abs(a - b) / 2) + '^2 + ' + t + '^2} = ' + fx(R, 2)) + ' MPa, so the stress is ' + tex(s4Half(c) + (big ? ' + ' : ' - ') + fx(R, 2) + ' = ' + fx(x, 1)) + ' MPa. Neither measured normal stress is a principal stress, because both planes carry shear.',
        meta: { kind: kind, py: 'earth.principal(' + a + ', ' + b + ', ' + t + ')[' + (big ? 0 : 1) + ']' } });
    }
    if (kind === 'two faults') {
      const s = s4Stress(r), d = r.shuffle([r.int(14, 40), r.int(50, 82)]), th = d.map(function (x) { return s.up ? x : 90 - x; }), m = th.map(function (x) { return E().mohr(s.s1, s.s3, x); });
      const hard = m[0][1] > m[1][1] ? 0 : 1, soft = 1 - hard;                                // the fault that carries more shear stress, and the other
      if (m[hard][1] - m[soft][1] < 0.8 || m[soft][1] < 1) again();
      const cell = function (v) { return { v: v, dp: 1, tol: fair(v, 1) }; };
      return tb({ prompt: s.where + ', two faults lie close together. One dips ' + d[0] + '° and the other ' + d[1] + '°, both toward the ' + s.dir + '. ' + s.text + ' Compression is positive, and ' + tex('\\theta') + ' is the angle from the direction of the largest stress to the normal of the fault. Fill in ' + tex('\\theta') + ' in whole degrees and the stresses in MPa to one decimal place.',
        header: ['Fault', 'θ (degrees)', 'Normal stress (MPa)', 'Shear stress (MPa)'],
        rows: [0, 1].map(function (i) { return ['Dips ' + d[i] + '°', { v: th[i], dp: 0, tol: 0.5 }, cell(m[i][0]), cell(m[i][1])]; }),
        hints: ['Which way does the largest stress point? The normal of a fault stands as far from vertical as the fault dips.', tex(s4Sig) + ' and ' + tex(s4Tau) + '.'],
        why: 'The center of the Mohr circle is ' + s4Half(s.c) + ' MPa and its radius ' + s4Half(s.R) + ' MPa. ' + [0, 1].map(function (i) { return 'For the dip of ' + d[i] + '°, ' + s4Theta(s, d[i]) + ', ' + tex(s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos ' + 2 * th[i] + '^\\circ = ' + fx(m[i][0], 1)) + ' and ' + tex(s4Half(s.R) + '\\sin ' + 2 * th[i] + '^\\circ = ' + fx(m[i][1], 1)) + '.'; }).join(' ') + ' ' +
          (m[hard][0] < m[soft][0] ? 'The fault that dips ' + d[hard] + '° is pushed along harder and pressed together less, so it is the easier of the two to move.' : 'The fault that dips ' + d[hard] + '° is pushed along harder but is also pressed together harder, so only its friction can say whether it would move first.'),
        meta: { kind: kind, py: '[' + th.map(function (x) { return x + ', earth.mohr(' + s.s1 + ', ' + s.s3 + ', ' + x + ')[0], earth.mohr(' + s.s1 + ', ' + s.s3 + ', ' + x + ')[1]'; }).join(', ') + ']' } });
    }
    const s = s4Stress(r), shear = r.int(0, 2) > 0, near = r.pick([-1, 1]);
    // one plane near 45 degrees, one near the dip at which such faults break (60 or 30 degrees), a gentle one and a steep one
    const dips = s.up ? [r.int(9, 24), 45 + near * r.int(0, 4), r.int(58, 66), r.int(76, 87)] : [r.int(4, 14), r.int(24, 32), 45 + near * r.int(0, 4), r.int(68, 84)];
    const m = dips.map(function (d) { return E().mohr(s.s1, s.s3, s.up ? d : 90 - d)[shear ? 1 : 0]; }), best = m.indexOf(Math.max.apply(null, m)), text = function (d) { return 'The one that dips ' + d + '°'; };
    if (m.some(function (v, i) { return i !== best && v > 0.95 * m[best]; })) again();
    return mc(r, { prompt: s.where + ', four old fractures all dip toward the ' + s.dir + ', at ' + dips[0] + '°, ' + dips[1] + '°, ' + dips[2] + '° and ' + dips[3] + '°. ' + s.text + ' Which fracture is ' + (shear ? 'pushed along hardest, that is, which carries the greatest shear stress?' : 'pressed together hardest, that is, which carries the greatest normal stress?'),
      right: text(dips[best]), wrong: dips.filter(function (d, i) { return i !== best; }).map(text),
      hints: ['Find ' + tex('\\theta') + ' for each fracture, from the direction of the largest stress to the normal. Is the largest stress vertical or horizontal here?', shear ? 'The shear stress goes with ' + tex('\\sin 2\\theta') + '. For which angle is that largest?' : 'The normal stress goes with ' + tex('\\cos 2\\theta') + ', which is largest when the normal points along the largest stress.'],
      why: (s.up ? tex('\\theta') + ' is the dip, and ' : tex('\\theta') + ' is 90° minus the dip, and ') + (shear ? tex('\\tau = ' + s4Half(s.R) + '\\sin 2\\theta') : tex('\\sigma_\\mathrm{n} = ' + s4Half(s.c) + ' + ' + s4Half(s.R) + '\\cos 2\\theta')) + ' gives ' + m.map(function (v) { return fx(v, 1); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' MPa, from the gentlest to the steepest. ' +
        (shear ? 'Shear stress is greatest on the plane closest to 45°, not on the steepest.' : s.up ? 'The gentlest plane lies most nearly across the vertical stress, which is the largest.' : 'The steepest plane lies most nearly across the horizontal stress, which is the largest.'),
      meta: { kind: kind } });
  };

  // what fills a break in rock: its cohesion in MPa and its angle of friction in degrees
  const s4Breaks = [['A fault lined with clay gouge', [0.5, 2.5, 0.5], [12, 21]], ['A fault filled with crushed limestone', [1, 4, 0.5], [29, 35]], ['A bedding plane in shale', [1, 4, 0.5], [19, 26]], ['A rough joint in granite', [1, 3, 0.5], [35, 41]]];
  // whole rock: its cohesion in MPa and its angle of internal friction in degrees
  const s4Rocks = [['sandstone', [8, 22], [30, 39]], ['limestone', [10, 26], [33, 41]], ['granite', [24, 45], [46, 54]], ['shale', [6, 16], [21, 29]]];
  // where a pore pressure can climb by several MPa: [the place, what raises it, the least and the greatest rise in MPa]. A lake is not among them: 100 m of water is 1 MPa.
  const s4Wet = [['Near a site where carbon dioxide is stored underground', 'The carbon dioxide is pumped into the rock', 4, 10], ['Near an old gas field that now stores gas for the winter', 'Gas is pumped back into the rock', 5, 14], ['Near a geothermal field', 'Cold water is pumped into the hot rock', 6, 22]];

  G['S4-03'] = function (r) {
    const kind = r.pick(['strength', 'rise to slip', 'before and after', 'two tests', 'which slips first']);
    if (kind === 'strength') {
      const q = r.pick(s4Breaks), c = r.step.apply(null, q[1]), phi = r.int(q[2][0], q[2][1]), sn = r.int(36, 104), p = Math.round(sn * r.step(0.32, 0.78, 0.01)), t = E().coulombStrength(sn, c, phi, p), dry = c + sn * Math.tan(E().rad(phi));
      return num({ prompt: q[0] + ' has a cohesion of ' + fx(c, 1) + ' MPa and an angle of friction of ' + phi + '°. The normal stress on it is ' + sn + ' MPa and the pore pressure ' + p + ' MPa. By the Coulomb criterion, what is the largest shear stress it can carry without slipping? Answer in MPa to one decimal place.',
        answer: t, dp: 1, unit: 'MPa', hints: ['The water carries part of the load. Which part of the normal stress is left for friction?', tex('\\tau = c + (\\sigma_\\mathrm{n} - p)\\tan\\varphi') + '.'],
        why: tex('\\tau = ' + fx(c, 1) + ' + (' + sn + ' - ' + p + ')\\tan ' + phi + '^\\circ = ' + fx(c, 1) + ' + ' + fx(t - c, 1) + ' = ' + fx(roundTo(t - c, 1) + c, 1)) + ' MPa. With no pore pressure it could carry ' + fx(dry, 1) + ' MPa.',
        meta: { kind: kind, py: 'earth.coulomb_strength(' + sn + ', ' + c + ', ' + phi + ', ' + p + ')' } });
    }
    if (kind === 'rise to slip') {
      const w = r.pick(s4Wet), sn = r.int(38, 96), p0 = Math.round(sn * r.step(0.34, 0.46, 0.01)), mu = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), t = roundTo(mu * sn * (1 - r.step(0.58, 0.86, 0.01)), 1), eff = t / mu, rise = sn - eff - p0;
      if (rise < 3) again();
      return num({ prompt: w[0] + ', an old fault carries a normal stress of ' + sn + ' MPa and a shear stress of ' + fx(t, 1) + ' MPa. Its friction coefficient is ' + fx(mu, 2) + ', it has no cohesion, and the pore pressure in it is ' + p0 + ' MPa. ' + w[1] + ', and the stresses on the fault stay the same. By how much can the pore pressure rise before the fault slips? Answer in MPa to one decimal place.',
        answer: rise, dp: 1, unit: 'MPa', hints: ['When the fault slips, its strength has fallen to the shear stress it carries. How much effective normal stress does it still have at that moment?', 'Solve ' + tex('\\tau = \\mu(\\sigma_\\mathrm{n} - p)') + ' for ' + tex('p') + ', then compare it with the pore pressure now.'],
        why: 'At slip ' + tex('\\sigma_\\mathrm{n} - p = \\dfrac{' + fx(t, 1) + '}{' + fx(mu, 2) + '} = ' + fx(eff, 2)) + ' MPa, so ' + tex('p = ' + sn + ' - ' + fx(eff, 2) + ' = ' + fx(sn - roundTo(eff, 2), 2)) + ' MPa. That is ' + tex(fx(sn - roundTo(eff, 2), 2) + ' - ' + p0 + ' = ' + fx(rise, 1)) + ' MPa above the pressure now. The pressure does not push the fault along; it takes away the clamping.',
        meta: { kind: kind, py: '(' + mu + ' * (' + sn + ' - ' + p0 + ') - ' + t + ') / ' + mu } });
    }
    if (kind === 'before and after') {
      const w = r.pick(s4Wet), sn = r.int(40, 95), p0 = Math.round(sn * r.step(0.34, 0.46, 0.01)), p1 = p0 + r.int(w[2], w[3]), mu = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), t = roundTo(mu * (sn - p0) * r.step(0.45, 0.85, 0.01), 1);
      const row = function (p) { const s = mu * (sn - p); return [sn - p, s, s - t]; }, a = row(p0), b = row(p1);
      const exact = function (x) { return Math.abs(10 * x - Math.round(10 * x)) < 1e-6; };                      // so that every printed line adds up
      if (p1 > 0.85 * sn || Math.abs(b[2]) < 1 || a[2] < 1 || !exact(a[1]) || !exact(b[1])) again();
      const cells = function (v) { return v.map(function (x) { return { v: x, dp: 1 }; }); };
      return tb({ prompt: w[0] + ', an old fault carries a normal stress of ' + sn + ' MPa and a shear stress of ' + fx(t, 1) + ' MPa. Its friction coefficient is ' + fx(mu, 2) + ' and it has no cohesion. ' + w[1] + ', and the pore pressure in the fault climbs from ' + p0 + ' to ' + p1 + ' MPa while the stresses on it stay the same. Fill in the table in MPa to one decimal place. The last column is negative when the fault cannot hold.',
        header: ['Pore pressure', 'Effective normal stress (MPa)', 'Strength (MPa)', 'Strength minus shear stress (MPa)'],
        rows: [[p0 + ' MPa, before'].concat(cells(a)), [p1 + ' MPa, after'].concat(cells(b))],
        hints: ['Friction works with the normal stress less the pore pressure.', 'The strength is ' + tex('\\mu(\\sigma_\\mathrm{n} - p)') + '. The pressure changes the strength; it does not change the shear stress.'],
        why: 'Before: ' + tex(sn + ' - ' + p0 + ' = ' + a[0]) + ', ' + tex(fx(mu, 2) + ' \\times ' + a[0] + ' = ' + fx(a[1], 1)) + ' and ' + tex(fx(a[1], 1) + ' - ' + fx(t, 1) + ' = ' + fx(a[2], 1)) + ' MPa. After: ' + tex(sn + ' - ' + p1 + ' = ' + b[0]) + ', ' + tex(fx(mu, 2) + ' \\times ' + b[0] + ' = ' + fx(b[1], 1)) + ' and ' + tex(fx(b[1], 1) + ' - ' + fx(t, 1) + ' = ' + fx(b[2], 1)) + ' MPa. ' +
          (b[2] < 0 ? 'The fault slips before the pressure gets that high, although nothing pushes it harder than before.' : 'The fault still holds, but with less to spare than before, although nothing pushes it harder.'),
        meta: { kind: kind, py: '[f(p) for p in (' + p0 + ', ' + p1 + ') for f in (lambda p: ' + sn + ' - p, lambda p: earth.coulomb_strength(' + sn + ', 0, math.degrees(math.atan(' + mu + ')), p), lambda p: ' + mu + ' * ' + sn + ' - ' + mu + ' * p - ' + t + ')]' } });
    }
    if (kind === 'two tests') {
      const q = r.pick(s4Rocks), c = r.int(q[1][0], q[1][1]), phi = r.int(q[2][0], q[2][1]), a = r.int(4, 16), b = a + r.pick([15, 20, 25, 30]), A = Math.round(E().failureS1(a, c, phi)), B = Math.round(E().failureS1(b, c, phi));
      const N = (B - A) / (b - a), half = E().deg(Math.atan(Math.sqrt(N))), brk = r.int(0, 1) === 1, x = brk ? 90 - half : 2 * half - 90;
      if (Math.abs(x - Math.floor(x) - 0.5) < 0.08) again();
      return num({ prompt: 'Two cylinders of the same ' + q[0] + ' are broken in a press. With ' + a + ' MPa on its sides the first breaks when the stress along its axis reaches ' + A + ' MPa. With ' + b + ' MPa on its sides the second breaks at ' + B + ' MPa. At failure ' + tex('\\sigma_1 = \\sigma_3 N + 2c\\sqrt{N}') + ' with ' + tex('N = \\tan^2(45^\\circ + \\varphi/2)') + '. ' +
          (brk ? 'What angle should the break make with the axis of the cylinder? The rock breaks on the plane whose normal lies ' + tex('45^\\circ + \\varphi/2') + ' from the axis.' : 'What is the angle of internal friction, ' + tex('\\varphi') + '?') + ' Answer to the nearest degree.',
        answer: x, dp: 0, unit: 'degrees', hints: ['The part of the strength that comes from cohesion is the same in both tests, so it drops out when you subtract one test from the other.', tex('N') + ' is the rise of the axial stress for each MPa on the sides. The inverse tangent of its square root is ' + tex('45^\\circ + \\varphi/2') + '.'],
        why: tex('N = \\dfrac{' + B + ' - ' + A + '}{' + b + ' - ' + a + '} = ' + fx(N, 3)) + ', and the inverse tangent of ' + tex('\\sqrt{N} = ' + fx(Math.sqrt(N), 3)) + ' is ' + fx(half, 2) + '°. ' + (brk ? 'That is the angle of the normal, so the break itself lies at ' + tex('90^\\circ - ' + fx(half, 2) + '^\\circ = ' + fx(x, 0) + '^\\circ') + ' to the axis. The stronger the friction, the closer the break runs to the direction of the push.'
          : 'So ' + tex('\\varphi = 2(' + fx(half, 2) + '^\\circ - 45^\\circ) = ' + fx(x, 0) + '^\\circ') + '. The ratio of the two stresses in a single test is not ' + tex('N') + ', because part of the strength is cohesion.'),
        meta: { kind: kind, py: (brk ? '45 - 0.5 * ' : '') + 'math.degrees(math.asin((' + B + ' - ' + A + ' - ' + b + ' + ' + a + ') / (' + B + ' - ' + A + ' + ' + b + ' - ' + a + ')))' } });
    }
    const s1 = r.int(58, 112), s3 = Math.round(s1 * r.step(0.58, 0.7, 0.01)), mu = r.pick([0.55, 0.6, 0.65]), p0 = Math.round(s1 * r.step(0.32, 0.38, 0.01));
    // on one Mohr circle: the plane that slips first, the one with the most shear stress, the one pressed least and a gentle one
    const f = [r.int(59, 66), r.int(42, 47), r.int(79, 86), r.int(16, 28)].map(function (th) { return E().mohr(s1, s3, th).map(function (v) { return roundTo(v, 1); }); }), ps = f.map(function (v) { return v[0] - v[1] / mu; }), text = function (v) { return 'The one with ' + fx(v[0], 1) + ' MPa across it and ' + fx(v[1], 1) + ' MPa along it'; };
    if (ps[1] - ps[0] < 1.5 || ps[0] < p0 + 3) again();
    const order = r.shuffle([0, 1, 2, 3]);
    return mc(r, { prompt: r.pick(['Four old faults cross a deep sandstone into which carbon dioxide will be pumped for storage.', 'Four old faults cross the granite around a geothermal well into which cold water will be pumped.']) + ' The pore pressure is ' + p0 + ' MPa in all four and will rise by the same amount in each, while the stresses on the faults stay as they are. The faults have a friction coefficient of ' + fx(mu, 2) + ' and no cohesion. Which one slips first?',
      right: text(f[0]), wrong: [text(f[1]), text(f[2]), text(f[3])],
      hints: ['A fault slips when the shear stress along it reaches the friction coefficient times the effective normal stress. Which fault gets there at the lowest pore pressure?', 'Work out ' + tex('p = \\sigma_\\mathrm{n} - \\tau/\\mu') + ' for each fault.'],
      why: 'Slip needs ' + tex('p = \\sigma_\\mathrm{n} - \\tau/' + fx(mu, 2)) + ', which is ' + order.map(function (i) { return fx(ps[i], 1) + ' MPa for the fault with ' + fx(f[i][0], 1) + ' MPa across it'; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The lowest is ' + fx(ps[0], 1) + ' MPa. The fault with the most shear stress is held together too well to go first, and the one that is pressed least is hardly pushed along.',
      meta: { kind: kind } });
  };

  // beds that wells or outcrops can meet: [the first mention, the later one, dips in degrees]
  const s4Beds = [['the top of a coal seam', 'the seam', [3, 12]], ['the top of a buried lava flow', 'the flow', [3, 14]], ['the top of a gypsum bed', 'the gypsum', [5, 24]], ['the top of a limestone bed', 'the limestone', [8, 32]]];
  const s4Rule = 'By the right-hand rule the bed dips to the right when you look along the strike.';
  // three wells at the corner and the two ends of a right angle, with whole-meter heights of the bed; dE and dN carry signs
  const s4Wells = function (r) {
    const q = r.pick(s4Beds), dip = r.step(q[2][0], q[2][1], 0.1), az = r.int(0, 359), dE = r.pick([-1, 1]) * r.step(200, 800, 50), dN = r.pick([-1, 1]) * r.step(200, 800, 50), k = Math.tan(E().rad(dip));
    const zE = -Math.round(dE * Math.sin(E().rad(az)) * k), zN = -Math.round(dN * Math.cos(E().rad(az)) * k), zA = r.int(140, 420) - Math.min(0, zE, zN);
    if (Math.abs(zE) < 9 || Math.abs(zN) < 9 || Math.max(Math.abs(zE), Math.abs(zN)) > 260) again();
    const sd = E().threePoint([0, 0, zA], [dE, 0, zA + zE], [0, dN, zA + zN]);
    return { bed: q, dE: dE, dN: dN, zA: zA, zB: zA + zE, zC: zA + zN, strike: sd[0], dip: sd[1], fE: -100 * zE / dE, fN: -100 * zN / dN,
      text: 'Three wells reach ' + q[0] + '. It stands ' + zA + ' m above sea level in the first well, ' + (zA + zE) + ' m in the second, ' + Math.abs(dE) + ' m due ' + (dE > 0 ? 'east' : 'west') + ' of the first, and ' + (zA + zN) + ' m in the third, ' + Math.abs(dN) + ' m due ' + (dN > 0 ? 'north' : 'south') + ' of the first.',
      py: 'earth.three_point((0, 0, ' + zA + '), (' + dE + ', 0, ' + (zA + zE) + '), (0, ' + dN + ', ' + (zA + zN) + '))' };
  };
  const s4Falls = function (w) {              // how fast the bed falls east or west and north or south, in meters for each meter
    const one = function (dz, d, f, a, b) { return tex(Math.abs(dz) + '/' + Math.abs(d) + ' = ' + sg(Math.abs(dz / d), 3)) + ' to the ' + (f > 0 ? a : b); };
    return 'For each meter the bed falls ' + one(w.zB - w.zA, w.dE, w.fE, 'east', 'west') + ' and ' + one(w.zC - w.zA, w.dN, w.fN, 'north', 'south');
  };
  const s4Angle = function (w) { return tex('\\arctan(' + sg(Math.abs(w.fE / 100), 3) + '/' + sg(Math.abs(w.fN / 100), 3) + ') = ' + fx(E().deg(Math.atan(Math.abs(w.fE / w.fN))), 0) + '^\\circ'); };

  G['S4-10'] = function (r) {
    const kind = r.pick(['two at one height', 'strike', 'fourth well', 'steps', 'which plane']);
    if (kind === 'two at one height') {
      const q = r.pick([['the top of a sandstone bed', [12, 52]], ['the base of a lava flow', [5, 18]], ['a thin bed of limestone', [15, 56]]]), s = r.int(5, 174), side = r.pick([-1, 1]), be = r.int(32, 76), L = r.step(140, 620, 10), z = r.int(260, 940);
      const drop = Math.round(L * Math.sin(E().rad(be)) * Math.tan(E().rad(r.int(q[1][0], q[1][1])))), to = E().mod(s + side * be, 360), d = L * Math.sin(E().rad(be)), dip = E().deg(Math.atan(drop / d)), app = E().deg(Math.atan(drop / L));
      if (drop < 12 || drop / L > 0.62 || z - drop < 60 || dip - app < 1.2 || fx(E().deg(Math.atan(drop / roundTo(d, 1))), 1) !== fx(dip, 1)) again();
      return num({ prompt: 'A geologist finds ' + q[0] + ' at three places on a hillside. The first two stand at the same height, ' + z + ' m, and the second lies in the direction ' + s4Az(s) + '° from the first. The third lies ' + L + ' m from the first on the map, in the direction ' + s4Az(to) + '°, at a height of ' + (z - drop) + ' m. How steeply does the surface dip, if it is a plane? Answer to the nearest 0.1 degree.',
        answer: dip, dp: 1, tol: 0.1, unit: 'degrees', hints: ['A line through two points of the same height on a plane is level, so it runs along the strike.', 'The dip is measured at right angles to the strike. How far does the third place lie from the line through the first two?'],
        why: 'The third place lies ' + be + '° off the strike line, so its distance from that line is ' + tex(L + '\\sin ' + be + '^\\circ = ' + fx(d, 1)) + ' m. Over that distance the surface falls ' + drop + ' m, and ' + tex('\\delta = \\arctan(' + drop + '/' + fx(d, 1) + ') = ' + fx(dip, 1) + '^\\circ') + '. Straight from the first place to the third it falls at only ' + fx(app, 1) + '°, which is an apparent dip.',
        meta: { kind: kind, py: 'earth.three_point((0, 0, ' + z + '), (100 * math.sin(math.radians(' + s + ')), 100 * math.cos(math.radians(' + s + ')), ' + z + '), (' + L + ' * math.sin(math.radians(' + to + ')), ' + L + ' * math.cos(math.radians(' + to + ')), ' + (z - drop) + '))[1]' } });
    }
    if (kind === 'steps') {
      // the strike line is laid out first: it leaves the line from the high well to the low one at P, at the angle turn
      const q = r.pick(s4Beds), u = r.pick([['north', 0, 1], ['east', 1, 0], ['south', 0, -1], ['west', -1, 0]]), D = r.step(500, 1200, 50), p0 = D * r.step(0.25, 0.7, 0.05), turn = E().rad(r.pick([-1, 1]) * r.int(35, 145)), far = r.int(220, 620);
      const ue = u[1] * Math.cos(turn) + u[2] * Math.sin(turn), un = u[2] * Math.cos(turn) - u[1] * Math.sin(turn), mE = 10 * Math.round((p0 * u[1] + far * ue) / 10), mN = 10 * Math.round((p0 * u[2] + far * un) / 10);
      const slope = Math.tan(E().rad(r.step(q[2][0], q[2][1], 0.1))) * Math.abs(Math.sin(turn)), H = r.int(240, 520), M = H - Math.round(p0 * slope), L = H - Math.round(D * slope), P = D * (H - M) / (H - L);
      if (H - M < 12 || M - L < 12 || L < 30 || Math.abs(mE) < 60 || Math.abs(mN) < 60 || P < 100) again();
      const e = P * u[1], n = P * u[2], len = Math.hypot(mE - e, mN - n), sd = E().threePoint([0, 0, H], [mE, mN, M], [D * u[1], D * u[2], L]), dist = (D - P) * Math.abs(u[1] * (mN - n) - u[2] * (mE - e)) / len, frac = function (x) { return Math.abs(x - Math.floor(x) - 0.5); };
      if (dist < 100 || fx(E().deg(Math.atan((M - L) / roundTo(dist, 1))), 1) !== fx(sd[1], 1) || frac(sd[0]) < 0.16 || sd[0] < 10 || sd[0] > 357 || sd[1] < 2.6) again();
      return tb({ prompt: 'Three wells reach ' + q[0] + '. It stands ' + H + ' m above sea level in the high well, ' + M + ' m in the middle well and ' + L + ' m in the low well. The low well lies ' + D + ' m due ' + u[0] + ' of the high well. The middle well lies ' + Math.abs(mE) + ' m ' + (mE > 0 ? 'east' : 'west') + ' and ' + Math.abs(mN) + ' m ' + (mN > 0 ? 'north' : 'south') + ' of the high well. Work through the three-point problem, carrying the unrounded values from step to step. Fill in the distances to the nearest meter, the strike to the nearest degree and the dip to the nearest 0.1 degree. ' + s4Rule,
        header: ['Step', 'Result'],
        rows: [['Distance from the high well, toward the low well, to the point D where ' + q[1] + ' is as high as in the middle well (m)', { v: P, dp: 0, tol: fair(P, 0) }], ['Strike: the direction of the line through D and the middle well (degrees)', { v: sd[0], dp: 0, tol: 0.5 }],
          ['Distance of the low well from that line, at right angles to it (m)', { v: dist, dp: 0, tol: fair(dist, 0) }], ['Dip (degrees)', { v: sd[1], dp: 1, tol: 0.1 }]],
        hints: ['Along the straight line from the high well to the low one the height changes evenly, so D divides that line as the heights are divided.', 'D and the middle well are equally high, so the line through them is the strike line. The low well lies down the dip from it: the dip is the inverse tangent of the drop over the distance.'],
        why: 'D lies ' + tex(D + ' \\times \\dfrac{' + H + ' - ' + M + '}{' + H + ' - ' + L + '} = ' + fx(P, 0)) + ' m along the line. From there the middle well lies in the direction ' + s4Az(E().mod(E().deg(Math.atan2(mE - e, mN - n)), 360)) + '°, and with the bed dipping toward the ' + s4Toward(E().mod(sd[0] + 90, 360)) + ' the strike is ' + s4Az(sd[0]) + '. The low well lies ' + fx(dist, 1) + ' m from that line, so the dip is ' + tex('\\arctan\\dfrac{' + M + ' - ' + L + '}{' + fx(dist, 1) + '} = ' + fx(sd[1], 1) + '^\\circ') + '. All of this takes the bed for a plane, with no fold or fault between the wells.',
        meta: { kind: kind, py: '(lambda a: [(' + H + ' - ' + M + ') / ((' + H + ' - ' + L + ') / ' + D + '), a[0], (' + M + ' - ' + L + ') / math.tan(math.radians(a[1])), a[1]])(earth.three_point((0, 0, ' + H + '), (' + mE + ', ' + mN + ', ' + M + '), (' + D * u[1] + ', ' + D * u[2] + ', ' + L + ')))' } });
    }
    const w = s4Wells(r), dir = E().mod(w.strike + 90, 360), ew = w.fE > 0 ? 'east' : 'west', ns = w.fN > 0 ? 'north' : 'south';
    if (kind === 'strike') {
      if (w.strike < 11 || w.strike > 349 || Math.abs(w.strike - Math.floor(w.strike) - 0.5) < 0.05) again();
      return num({ prompt: w.text + ' What is the strike of the bed? ' + s4Rule + ' Answer in degrees clockwise from north, from 0 to 360, to the nearest degree.',
        answer: w.strike, dp: 0, unit: 'degrees', hints: ['How many meters does the bed fall for each meter to the east or west, and for each meter to the north or south? Those two falls together point down the dip.', 'The direction of dip lies between the two directions in which the bed falls. The tangent of its angle from north or south is the fall to the east or west divided by the fall to the north or south. The strike is 90° less than the direction of dip.'],
        why: s4Falls(w) + '. The direction of dip is ' + s4Angle(w) + ' from ' + ns + ' toward ' + ew + ', which is ' + s4Az(dir) + '. The strike is 90° less: ' + s4Az(w.strike) + '. The number ' + s4Az(w.strike + 180) + ' names the same line, but by the right-hand rule it would say that the bed dips toward the ' + s4Toward(E().mod(dir + 180, 360)) + '.',
        meta: { kind: kind, py: w.py + '[0]' } });
    }
    if (kind === 'fourth well') {
      const x = r.pick([-1, 1]) * r.step(100, 900, 50), y = r.pick([-1, 1]) * r.step(100, 900, 50), cx = -w.fE * x / 100, cy = -w.fN * y / 100, z = w.zA + cx + cy, ground = Math.max(w.zA, w.zB, w.zC) + r.int(18, 90), deep = ground - z;
      if (z < 5 || deep < 30 || deep > 420 || Math.abs(x) === Math.abs(w.dE) || Math.abs(y) === Math.abs(w.dN) || Math.abs(deep - Math.floor(deep) - 0.5) < 0.1 || fx(w.zA + roundTo(cx, 1) + roundTo(cy, 1), 1) !== fx(z, 1)) again();
      return num({ prompt: w.text + ' A fourth well is planned ' + Math.abs(x) + ' m ' + (x > 0 ? 'east' : 'west') + ' and ' + Math.abs(y) + ' m ' + (y > 0 ? 'north' : 'south') + ' of the first, where the ground stands ' + ground + ' m above sea level. How deep must it go to reach ' + w.bed[1] + ', if its top is a plane? Answer to the nearest meter.',
        answer: deep, dp: 0, unit: 'm', hints: ['On a plane the height changes by the same amount for every meter toward the east, and by the same amount for every meter toward the north. The two changes add up.', 'Find the height of the bed under the new well first. The depth is the height of the ground there less the height of the bed.'],
        why: s4Cap(w.bed[1]) + ' falls ' + Math.abs(w.zB - w.zA) + ' m in ' + Math.abs(w.dE) + ' m to the ' + ew + ' and ' + Math.abs(w.zC - w.zA) + ' m in ' + Math.abs(w.dN) + ' m to the ' + ns + '. So going ' + Math.abs(x) + ' m ' + (x > 0 ? 'east' : 'west') + ' it ' + (cx < 0 ? 'falls ' : 'rises ') + fx(Math.abs(cx), 1) + ' m, and going ' + Math.abs(y) + ' m ' + (y > 0 ? 'north' : 'south') + ' it ' + (cy < 0 ? 'falls ' : 'rises ') + fx(Math.abs(cy), 1) +
          ' m. Under the fourth well it stands at ' + tex(w.zA + (cx < 0 ? ' - ' : ' + ') + fx(Math.abs(cx), 1) + (cy < 0 ? ' - ' : ' + ') + fx(Math.abs(cy), 1) + ' = ' + fx(z, 1)) + ' m, so the well must go ' + tex(ground + ' - ' + fx(z, 1) + ' = ' + fx(deep, 0)) + ' m deep. A fold or a fault between the wells would spoil the forecast.',
        meta: { kind: kind, py: '(lambda a: ' + ground + ' - ' + w.zA + ' + math.tan(math.radians(a[1])) * (' + x + ' * math.sin(math.radians(a[0] + 90)) + ' + y + ' * math.cos(math.radians(a[0] + 90))))(' + w.py + ')' } });
    }
    // the direction of dip with the rise taken for the fall, the direction of dip written as the strike, and the two falls exchanged
    const swap = E().mod(E().deg(Math.atan2(Math.sign(w.fE) * Math.abs(w.fN), Math.sign(w.fN) * Math.abs(w.fE))) - 90, 360), say = function (s) { return 'Strike ' + s4Az(s) + ', dip ' + fx(w.dip, 0) + '° (toward the ' + s4Toward(E().mod(s + 90, 360)) + ')'; };
    const apart = Math.min(E().mod(swap - w.strike, 360), E().mod(w.strike - swap, 360)), off = E().mod(dir, 45);
    if (apart < 24 || (off > 17 && off < 28) || w.dip < 3) again();
    return mc(r, { prompt: w.text + ' ' + s4Rule + ' Which description fits the bed?', right: say(w.strike), wrong: [say(w.strike + 180), say(w.strike + 90), say(swap)],
      hints: ['Compare the first well with the second, and then with the third. Toward which two directions does the bed fall?', 'The bed dips somewhere between those two directions, closer to the one in which it falls faster. The strike is 90° counterclockwise from the direction of dip.'],
      why: s4Falls(w) + ', so the direction of dip lies ' + s4Angle(w) + ' from ' + ns + ' toward ' + ew + ', at ' + s4Az(dir) + '. The strike is 90° less, ' + s4Az(w.strike) + '. A strike of ' + s4Az(dir) + ' would be the direction of dip written down by mistake.',
      meta: { kind: kind } });
  };

  // plates that turn about a pole: 1 degree per million years is 111.2 mm a year at 90 degrees from the pole
  const s4R = 'Take 6,371 km for the radius of Earth; 1 km per million years is 1 mm per year.';
  const s4Speed = function (w, d) { return E().rad(w) * 6371 * Math.sin(E().rad(d)); };
  const s4Lat = function (a) { return Math.abs(a) + '° ' + (a > 0 ? 'N' : 'S'); }, s4Lon = function (a) { return Math.abs(a) + '° ' + (a > 0 ? 'E' : 'W'); };
  const s4Par = function (a) { return a < 0 ? '(' + a + '^\\circ)' : a + '^\\circ'; };
  const s4Spots = ['A volcano', 'A weather station', 'A GPS station', 'A lighthouse'];

  G['S4-11'] = function (r) {
    const kind = r.pick(['speed', 'rate of turning', 'from coordinates', 'along the boundary', 'which place']);
    const w = r.step(0.14, 1.05, 0.01), rate = tex('\\omega') + ' to radians per million years', vmax = s4Speed(w, 90);
    if (kind === 'speed') {
      const d = r.int(0, 2) ? r.int(16, 78) : r.int(102, 158), v = s4Speed(w, d);
      if (v < 10) again();
      return num({ prompt: 'One plate turns past its neighbor at ' + fx(w, 2) + '° per million years. ' + r.pick(s4Spots) + ' on it lies ' + d + '° from the pole of rotation. ' + s4R + ' How fast does this place move relative to the neighboring plate? Answer in mm per year to three significant figures.',
        answer: v, sf: 3, unit: 'mm/yr', hints: ['A plate turns as a whole, but a place near the pole of rotation goes around a smaller circle than a place 90° away.', 'Change ' + rate + ', then use ' + tex('v = \\omega R \\sin\\Delta') + ', where ' + tex('\\Delta') + ' is the distance from the pole.'],
        why: tex('v = \\left(' + fx(w, 2) + ' \\times \\dfrac{\\pi}{180}\\right)(6371)\\sin ' + d + '^\\circ = ' + sg(v, 3)) + ' mm per year. At 90° from the pole the same plate would move at ' + sg(vmax, 3) + ' mm per year, and at the pole itself it would only turn on the spot.',
        meta: { kind: kind, py: 'earth.plate_velocity(' + (90 - d) + ', 40, 90, 0, ' + w + ')[0]' } });
    }
    if (kind === 'rate of turning') {
      const d = r.int(0, 2) ? r.int(20, 80) : r.int(100, 152), v = roundTo(s4Speed(w, d), 1), x = E().deg(v / (6371 * Math.sin(E().rad(d))));
      if (v < 12) again();
      return num({ prompt: 'Satellite positions show ' + r.pick(['a lighthouse', 'a radio telescope', 'a GPS station', 'a mountain observatory']) + ' moving at ' + fx(v, 1) + ' mm per year relative to the plate next door. It lies ' + d + '° from the pole about which the two plates turn. ' + s4R + ' How fast does its plate turn? Answer in degrees per million years to three significant figures.',
        answer: x, sf: 3, unit: 'degrees per million years', hints: ['How large is the circle that the place travels? Its radius is ' + tex('R\\sin\\Delta') + ', with ' + tex('\\Delta') + ' the distance from the pole.', 'Solve ' + tex('v = \\omega R \\sin\\Delta') + ' for ' + tex('\\omega') + ', which comes out in radians per million years, and change it to degrees.'],
        why: tex('\\omega = \\dfrac{' + fx(v, 1) + '}{6371 \\sin ' + d + '^\\circ} \\times \\dfrac{180}{\\pi} = ' + sg(x, 3)) + '° per million years. Every place on the plate shares this rate, however fast it moves.',
        meta: { kind: kind, py: v + ' / earth.plate_velocity(' + (90 - d) + ', 0, 90, 0, 1)[0]' } });
    }
    if (kind === 'from coordinates') {
      const pla = r.pick([-1, 1]) * r.int(18, 78), plo = r.pick([-1, 1]) * r.int(8, 172), la = r.pick([-1, 1]) * r.int(4, 58), lo = r.pick([-1, 1]) * r.int(5, 175), dl = E().mod(lo - plo + 180, 360) - 180;
      const cd = Math.sin(E().rad(pla)) * Math.sin(E().rad(la)) + Math.cos(E().rad(pla)) * Math.cos(E().rad(la)) * Math.cos(E().rad(dl)), d = E().deg(Math.acos(cd)), v = s4Speed(w, d);
      if (d < 22 || d > 156 || Math.abs(d - 90) < 6 || Math.abs(dl) < 8 || v < 12 || sg(s4Speed(w, roundTo(d, 2)), 3) !== sg(v, 3)) again();
      return num({ prompt: 'Two plates turn past each other at ' + fx(w, 2) + '° per million years about a pole at ' + s4Lat(pla) + ', ' + s4Lon(plo) + ', and a place on their boundary lies at ' + s4Lat(la) + ', ' + s4Lon(lo) + '. Its distance ' + tex('\\Delta') + ' from the pole follows from ' + tex('\\cos\\Delta = \\sin\\varphi_\\mathrm{p}\\sin\\varphi + \\cos\\varphi_\\mathrm{p}\\cos\\varphi\\cos(\\lambda - \\lambda_\\mathrm{p})') + ', with the latitude ' + tex('\\varphi') + ' positive north, the longitude ' + tex('\\lambda') + ' positive east, and ' + tex('\\mathrm{p}') + ' for the pole. ' + s4R + ' How fast do the plates move past each other at that place? Answer in mm per year to three significant figures.',
        answer: v, sf: 3, unit: 'mm/yr', hints: ['The speed depends on where the place is only through its distance from the pole, so find that first.', 'South latitudes and west longitudes are negative. Then use ' + tex('v = \\omega R\\sin\\Delta') + ' with ' + tex('\\omega') + ' in radians per million years.'],
        why: tex('\\cos\\Delta = \\sin ' + s4Par(pla) + '\\sin ' + s4Par(la) + ' + \\cos ' + s4Par(pla) + '\\cos ' + s4Par(la) + '\\cos ' + Math.abs(dl) + '^\\circ = ' + fx(cd, 4)) + ', so ' + tex('\\Delta = ' + fx(d, 2) + '^\\circ') + ' and ' + tex('v = \\left(' + fx(w, 2) + ' \\times \\dfrac{\\pi}{180}\\right)(6371)\\sin ' + fx(d, 2) + '^\\circ = ' + sg(v, 3)) + ' mm per year. ' + (d > 90 ? 'Beyond 90° the speed falls off again, because the place is getting closer to the opposite pole.' : 'The motion runs at right angles to the great circle that joins the place to the pole.'),
        meta: { kind: kind, py: 'earth.plate_velocity(' + la + ', ' + lo + ', ' + pla + ', ' + plo + ', ' + w + ')[0]' } });
    }
    if (kind === 'along the boundary') {
      const d1 = r.int(14, 34), d3 = r.int(62, 88), vb = r.int(Math.ceil(s4Speed(w, d1 + 6)), Math.max(Math.ceil(s4Speed(w, d1 + 6)), Math.floor(s4Speed(w, d3 - 6)))), d2 = E().deg(Math.asin(Math.min(1, vb / vmax))), v1 = s4Speed(w, d1), v3 = s4Speed(w, d3), edge = function (x) { return Math.abs(x - Math.floor(x) - 0.5) < 0.12; };
      if (v1 < 10 || vb >= vmax || d2 < d1 + 4 || d2 > d3 - 4 || edge(v1) || edge(v3) || edge(d2)) again();
      const q = r.pick([['Two plates part at a ridge.', 'on the ridge', 'Speed of parting (mm/yr)', 'New seafloor is therefore widest where the ridge is farthest from the pole.'], ['One plate sinks beneath the other at a long trench.', 'on the trench', 'Speed of closing (mm/yr)', 'Close to the pole the same turn brings the plates together much more slowly.']]);
      return tb({ prompt: q[0] + ' They turn about a pole at ' + fx(w, 2) + '° per million years. Three places ' + q[1] + ', all less than 90° from the pole, are listed from the nearest to the farthest. ' + s4R + ' Fill in the blanks, each to the nearest whole number.',
        header: ['Place ' + q[1], 'Distance from the pole (degrees)', q[2]],
        rows: [['Nearest', String(d1), { v: v1, dp: 0, tol: 0.5 }], ['Between', { v: d2, dp: 0, tol: 0.5 }, String(vb)], ['Farthest', String(d3), { v: v3, dp: 0, tol: 0.5 }]],
        hints: ['Find the speed that a place 90° from the pole would have. Every other speed is that one times a sine.', 'For the place between, the speed is known: divide it by the speed at 90° and take the inverse sine.'],
        why: 'At 90° from the pole the speed would be ' + tex(fx(w, 2) + ' \\times \\dfrac{\\pi}{180} \\times 6371 = ' + fx(vmax, 1)) + ' mm per year. So the speeds are ' + tex(fx(vmax, 1) + '\\sin ' + d1 + '^\\circ = ' + fx(v1, 0)) + ' and ' + tex(fx(vmax, 1) + '\\sin ' + d3 + '^\\circ = ' + fx(v3, 0)) + ' mm per year, and the distance is ' + tex('\\arcsin(' + vb + '/' + fx(vmax, 1) + ') = ' + fx(d2, 0) + '^\\circ') + '. ' + q[3],
        meta: { kind: kind, py: '[earth.plate_velocity(' + (90 - d1) + ', 0, 90, 0, ' + w + ')[0], math.degrees(math.acos(math.sqrt(1 - (' + vb + ' / (' + w + ' * 6371 * math.pi / 180)) ** 2))), earth.plate_velocity(' + (90 - d3) + ', 0, 90, 0, ' + w + ')[0]]' } });
    }
    // speeds rise to 90 degrees from the pole and fall again beyond it, so neither the nearest nor the farthest place is the answer by itself
    const fast = r.int(0, 2) > 0, near = r.int(0, 1) === 1;
    const ds = fast ? (near ? [r.int(28, 46), r.int(76, 100), r.int(122, 134), r.int(148, 163)] : [r.int(18, 34), r.int(48, 62), r.int(80, 104), r.int(130, 158)])
      : (near ? [r.int(13, 24), r.int(48, 66), r.int(88, 108), r.int(134, 150)] : [r.int(28, 40), r.int(56, 70), r.int(92, 112), r.int(155, 166)]), v = ds.map(function (d) { return s4Speed(w, d); }), ext = fast ? Math.max.apply(null, v) : Math.min.apply(null, v), best = v.indexOf(ext), say = function (d) { return 'The place ' + d + '° from the pole'; };
    if (v.some(function (x, i) { return i !== best && Math.abs(x - ext) < 0.1 * Math.max(x, ext); })) again();
    return mc(r, { prompt: 'Two plates turn relative to each other at ' + fx(w, 2) + '° per million years. Four places on their long boundary lie ' + ds[0] + '°, ' + ds[1] + '°, ' + ds[2] + '° and ' + ds[3] + '° from the pole of rotation. At which of them do the plates move past each other ' + (fast ? 'fastest?' : 'most slowly?'),
      right: say(ds[best]), wrong: ds.filter(function (d, i) { return i !== best; }).map(say),
      hints: ['Think of the circle that each place travels around the axis. Where on a globe is such a circle largest?', 'The speed is ' + tex('v = \\omega R\\sin\\Delta') + ', so compare the sines of the four distances.'],
      why: 'The sines of the four distances are ' + ds.map(function (d) { return fx(Math.sin(E().rad(d)), 2); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and the speed goes with the sine. ' + (fast ? 'It is greatest near 90° from the pole. Farther away the places come closer to the opposite pole and slow down again.' : 'It is smallest close to the pole and close to the point opposite it, ' + (near ? 'and ' + ds[3] + '° from one is ' + (180 - ds[3]) + '° from the other, farther than ' + ds[0] + '°.' : 'and ' + ds[3] + '° from one is only ' + (180 - ds[3]) + '° from the other.')),
      meta: { kind: kind } });
  };
