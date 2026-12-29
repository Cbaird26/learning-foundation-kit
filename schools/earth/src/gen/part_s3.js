  // ---------------------------------------------------------------------------------------------------------------------
  // S3, sediment and strata: grain size and sorting, settling and the start of motion, accumulation and compaction
  // ---------------------------------------------------------------------------------------------------------------------
  const s3N = function (x) { return x.toLocaleString('en-US'); };                              // 1,650 in text
  const s3M = function (x) { return s3N(x).replace(/,/g, '{,}'); };                            // 1{,}650 inside math
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const s3Chain = function (shown, exact) { if (shown !== exact) again(); };
  const s3And = function (list) { return list.join(', ').replace(/, ([^,]*)$/, ' and $1'); };
  const s3Neg = function (s) { return s.replace('-', '−'); };                                  // a minus sign in text
  const s3Sub = function (x) { return x < 0 ? '(' + fx(x, 2) + ')' : fx(x, 2); };              // a number that is subtracted, in parentheses when negative
  // samples: [what, median in phi, sorting in phi]
  const s3Sands = [['sand from the crest of an invented dune', [1.9, 2.7, 0.01], [0.27, 0.46, 0.01]], ['sand from an invented beach', [1.1, 2.6, 0.01], [0.36, 0.66, 0.01]], ['sand from a bar in an invented river', [0.3, 1.8, 0.01], [0.72, 1.3, 0.01]],
    ['gravelly sand from an invented mountain fan', [-0.8, 0.9, 0.01], [1.3, 2.1, 0.01]], ['till from an invented glacier', [1.4, 4.2, 0.01], [2.4, 3.8, 0.01]]];
  // the percentiles of a sample, in phi, coarse to fine: a normal curve with uneven tails
  const s3Curve = function (r, med, sig) { return [-1.645, -0.994, 0, 0.994, 1.645].map(function (z) { return roundTo(med + z * sig * (1 + (z ? r.step(-0.12, 0.12, 0.01) : 0)), 2); }); };
  const s3Sort = function (p) { return (p[3] - p[1]) / 4 + (p[4] - p[0]) / 6.6; };
  const s3Classes = [[0.35, 'very well sorted'], [0.5, 'well sorted'], [0.71, 'moderately well sorted'], [1, 'moderately sorted'], [2, 'poorly sorted'], [4, 'very poorly sorted']];
  const s3Class = function (s) { return s3Classes.find(function (c) { return s <= c[0]; })[1]; };
  const s3Clear = function (s) { return s < 3.95 && s3Classes.every(function (c) { return Math.abs(s - c[0]) > 0.015; }); };      // not on the border of a class
  const s3Folk = '\\sigma_\\mathrm{I} = \\dfrac{\\phi_{84} - \\phi_{16}}{4} + \\dfrac{\\phi_{95} - \\phi_{5}}{6.6}';
  const s3Grains = [['The pebbles on an invented river bar are', [5, 48, 1], 0], ['The grains of an invented coarse sand are', [0.55, 1.9, 0.05], 2], ['The grains of an invented dune sand are', [0.14, 0.46, 0.01], 2], ['The grains of a dust that settled on an invented steppe are', [0.012, 0.056, 0.001], 3]];

  G['S3-01'] = function (r) {
    const kind = r.pick(['phi scale', 'median from sieves', 'sorting', 'two samples', 'best sorted']);
    const scale = tex('\\phi = -\\log_2 D') + ', with ' + tex('D') + ' in millimeters';
    if (kind === 'phi scale') {
      const scene = r.int(0, 2), hints = ['Each step of the scale stands for a factor of 2 in diameter, and a larger phi is a finer grain.'];
      if (scene === 0) {
        const q = r.pick(s3Grains), D = r.step.apply(null, q[1]), f = -Math.log2(D);
        if (Math.abs(f) < 0.15) again();
        return num({ prompt: q[0] + ' about ' + fx(D, q[2]) + ' mm across. Where do they stand on the phi scale? Use ' + scale + '. Answer in phi to two decimal places, with a minus sign if it is negative.',
          answer: f, dp: 2, unit: 'φ', hints: hints.concat([tex('\\log_2 D = \\ln D/\\ln 2') + '.']),
          why: tex('\\phi = -\\dfrac{\\ln ' + fx(D, q[2]) + '}{\\ln 2} = ' + fx(f, 2)) + '. ' + (D > 2 ? 'Everything coarser than 1 mm has a negative phi, so all gravel lies on that side of the scale.' : 'By the class limits this is ' + E().wentworth(D) + (D > 1 ? ', and everything coarser than 1 mm has a negative phi.' : '. The minus sign in the definition is there to make common sand and mud positive.')),
          meta: { kind: kind, py: 'earth.phi(' + D + ')' } });
      }
      if (scene === 1) {
        const a = r.int(12, 64), b = r.step(0.18, 0.95, 0.01), f = Math.log2(a / b), pa = roundTo(-Math.log2(a), 2), pb = roundTo(-Math.log2(b), 2);
        s3Chain(fx(Math.log2(Number(sg(a / b, 4))), 2), fx(f, 2));
        if (Math.abs(pb - pa - roundTo(f, 2)) > 0.004) again();                                      // so that the two printed values differ by the answer
        return num({ prompt: 'Along an invented river the median grain size falls from ' + a + ' mm at the foot of the mountains to ' + fx(b, 2) + ' mm near the sea. By how many units of phi does it change? Use ' + scale + '. Answer to two decimal places, as a positive number.',
          answer: f, dp: 2, unit: 'φ', hints: hints.concat(['The difference between two values of phi is the base-2 logarithm of the ratio of the diameters.']),
          why: tex('\\log_2\\dfrac{' + a + '}{' + fx(b, 2) + '} = \\dfrac{\\ln ' + sg(a / b, 4) + '}{\\ln 2} = ' + fx(f, 2)) + '. The median rises from ' + s3Neg(fx(pa, 2)) + ' to ' + fx(pb, 2) + ' φ, and a rise in phi means finer sediment.',
          meta: { kind: kind, py: 'earth.phi(' + b + ') - earth.phi(' + a + ')' } });
      }
      const a = -r.step(2.1, 5.6, 0.1), b = r.step(0.4, 3.4, 0.1), k = Math.pow(2, b - a);
      return num({ prompt: 'An invented gravel has a median of ' + s3Neg(fx(a, 1)) + ' φ, and the sand between its pebbles has a median of ' + fx(b, 1) + ' φ. How many times as wide as the sand grains are the pebbles? Use ' + scale + '. Answer to three significant figures.',
        answer: k, sf: 3, unit: '', hints: hints.concat(['How many steps lie between the two values? Mind the sign. Then raise 2 to that number.']),
        why: 'The two lie ' + tex(fx(b, 1) + ' - (' + fx(a, 1) + ') = ' + fx(b - a, 1)) + ' steps apart, so the ratio of the diameters is ' + tex('2^{' + fx(b - a, 1) + '} = ' + sg(k, 3)) + '. The pebbles are ' + sg(Math.pow(2, -a), 2) + ' mm across and the sand grains ' + sg(Math.pow(2, -b), 2) + ' mm.',
        meta: { kind: kind, py: 'earth.grain_mm(' + a + ') / earth.grain_mm(' + b + ')' } });
    }
    if (kind === 'median from sieves') {
      const q = s3Sands[r.int(0, 3)], med = r.step.apply(null, q[1]), sig = r.step.apply(null, q[2]), w = r.pick([0.5, 1]), a = Math.floor(med / w) * w, below = function (x) { return Math.round(50 * E().erfc((med - x) / sig / Math.SQRT2)); };
      const Pa = below(a), Pb = below(a + w), share = (50 - Pa) / (Pb - Pa), f = roundTo(a + roundTo(share, 3) * w, 3), D = Math.pow(2, -a - share * w);      // percent coarser than each sieve, on a normal curve
      if (Pa < 3 || Pa > 46 || Pb < 54 || Pb > 97 || Math.abs(share - 0.5) < 0.05) again();
      s3Chain(sg(Math.pow(2, -f), 3), sg(D, 3));
      return num({ prompt: 'A sample of ' + q[0] + ' was sieved. Of its mass ' + Pa + '% is coarser than ' + s3Neg(fx(a, 1)) + ' φ and ' + Pb + '% is coarser than ' + s3Neg(fx(a + w, 1)) + ' φ. Read the curve of percent coarser along a straight line between these two sieves. What is the median diameter? Use ' + tex('D = 2^{-\\phi}') + ' with ' + tex('D') + ' in millimeters. Answer in millimeters, to three significant figures.',
        answer: D, sf: 3, unit: 'mm', hints: ['The median is the size that half of the mass exceeds. How far along the way from ' + Pa + '% to ' + Pb + '% does 50% lie?', 'Go the same part of the way from one sieve to the other, in phi. Change to millimeters only at the end.'],
        why: 'From ' + Pa + ' to 50% is ' + tex('\\dfrac{50 - ' + Pa + '}{' + Pb + ' - ' + Pa + '} = ' + fx(share, 3)) + ' of the way, so ' + tex('\\phi_{50} = ' + fx(a, 1) + ' + ' + fx(share, 3) + ' \\times ' + fx(w, 1) + ' = ' + fx(f, 3)) + ' and ' + tex('D = 2^{' + (f < 0 ? '' : '-') + fx(Math.abs(f), 3) + '} = ' + sg(D, 3)) + ' mm. The size halfway between the two sieves, ' + s3Neg(fx(a + w / 2, 2)) + ' φ, would be ' + (share > 0.5 ? 'too coarse' : 'too fine') + ', because the curve does not pass 50% there.',
        meta: { kind: kind, py: 'earth.grain_mm(earth.interpolate(50, [' + Pa + ', ' + Pb + '], [' + a + ', ' + roundTo(a + w, 1) + ']))' } });
    }
    if (kind === 'sorting') {
      const q = r.pick(s3Sands), p = s3Curve(r, r.step.apply(null, q[1]), r.step.apply(null, q[2])), s = s3Sort(p);
      if (!s3Clear(s)) again();
      return num({ prompt: 'The curve of ' + q[0] + ' gives ' + [5, 16, 50, 84, 95].map(function (n, i) { return tex('\\phi_{' + n + '} = ' + fx(p[i], 2)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. Find its sorting by Folk and Ward, ' + tex(s3Folk) + '. Answer in phi to two decimal places.',
        answer: s, dp: 2, tol: 0.01, unit: 'φ', hints: ['Sorting measures how wide the curve is, not where its middle lies. Which of the five numbers are not needed?', 'Take the two differences first. Subtracting a negative number adds.'],
        why: tex('\\sigma_\\mathrm{I} = \\dfrac{' + fx(p[3], 2) + ' - ' + s3Sub(p[1]) + '}{4} + \\dfrac{' + fx(p[4], 2) + ' - ' + s3Sub(p[0]) + '}{6.6} = ' + fx((p[3] - p[1]) / 4, 3) + ' + ' + fx((p[4] - p[0]) / 6.6, 3) + ' = ' + fx(s, 2)) + '. By the usual classes that is ' + s3Class(s) + '. The median tells the size of the sediment and not its spread.',
        meta: { kind: kind, py: "earth.folk_ward(" + [p[0], p[1], p[2] - 0.5, p[2], p[2] + 0.5, p[3], p[4]].map(function (x) { return fx(x, 2); }).join(', ') + ")['sorting']" } });
    }
    if (kind === 'two samples') {
      const two = r.shuffle([0, 1, 2, 3, 4]).slice(0, 2).map(function (i) { return s3Sands[i]; }), P = two.map(function (q) { return s3Curve(r, r.step.apply(null, q[1]), r.step.apply(null, q[2])); }), s = P.map(s3Sort), D = P.map(function (p) { return Math.pow(2, -p[2]); });
      if (Math.abs(s[0] - s[1]) < 0.12 || Math.abs(P[0][2] - P[1][2]) < 0.2 || D.some(function (d) { return d < 0.1; })) again();
      const better = s[0] < s[1] ? 0 : 1, coarser = D[0] > D[1] ? 0 : 1, name = two.map(function (q) { return q[0].replace(/^(sand|gravelly sand|till) from (the crest of |a bar in )?an invented /, ''); });
      return tb({ prompt: 'The table gives percentiles, in phi, of two samples: ' + two[0][0] + ' and ' + two[1][0] + '. Fill in the median diameter in millimeters, ' + tex('D = 2^{-\\phi_{50}}') + ', and the sorting by Folk and Ward in phi, ' + tex(s3Folk) + '. Give all four to two decimal places.',
        header: ['Measure'].concat(name.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })),
        rows: ['φ₅', 'φ₁₆', 'φ₅₀', 'φ₈₄', 'φ₉₅'].map(function (n, i) { return [n].concat(P.map(function (p) { return s3Neg(fx(p[i], 2)); })); }).concat([['Median (mm)'].concat(D.map(function (d) { return { v: d, dp: 2, tol: fair(d, 2) }; })), ['Sorting (φ)'].concat(s.map(function (x) { return { v: x, dp: 2, tol: 0.01 }; }))]),
        hints: ['One of the percentiles gives the median. The other four give the sorting.', 'Each step of phi halves the grain, so the diameter is 2 raised to minus phi.'],
        why: 'The medians are ' + s3And(P.map(function (p, i) { return tex('2^{' + (p[2] < 0 ? fx(-p[2], 2) : '-' + fx(p[2], 2)) + '} = ' + fx(D[i], 2)) + ' mm'; })) + '. The sortings are ' + s3And(P.map(function (p, i) { return tex('\\dfrac{' + fx(p[3] - p[1], 2) + '}{4} + \\dfrac{' + fx(p[4] - p[0], 2) + '}{6.6} = ' + fx(s[i], 2)); })) + ' φ. ' + (coarser === better ? 'Here the sample from the ' + name[better] + ' is both the coarser and the better sorted one, but the two need not go together.' : 'The sample from the ' + name[coarser] + ' is the coarser of the two, and the one from the ' + name[better] + ' is the better sorted: size and sorting are separate questions.'),
        meta: { kind: kind, py: '[' + P.map(function (p) { return 'earth.grain_mm(' + p[2] + ')'; }).concat(P.map(function (p) { return "earth.folk_ward(" + [p[0], p[1], p[2] - 0.5, p[2], p[2] + 0.5, p[3], p[4]].map(function (x) { return fx(x, 2); }).join(', ') + ")['sorting']"; })).join(', ') + ']' } });
    }
    // best sorted first; the others have the narrowest middle, the narrowest tails and the finest grains
    const g = r.step(0.8, 1.15, 0.01), make = function (med, mid, tails) { const o = r.step(-0.08, 0.08, 0.01); return [roundTo(med - tails / 2 + o, 2), roundTo(med - mid / 2, 2), roundTo(med + mid / 2, 2), roundTo(med + tails / 2 + o, 2)]; };
    const S = [make(r.step(1, 2.2, 0.01), 1 * g, r.step(1.7, 1.78, 0.01) * g), make(r.step(1, 2.2, 0.01), r.step(0.76, 0.84, 0.01) * g, r.step(2.6, 2.9, 0.01) * g), make(r.step(1, 2.2, 0.01), r.step(1.2, 1.25, 0.01) * g, r.step(1.6, 1.65, 0.01) * g), make(r.step(2.9, 3.5, 0.01), r.step(1.35, 1.6, 0.01) * g, r.step(2.3, 2.7, 0.01) * g)];
    const v = S.map(function (p) { return (p[2] - p[1]) / 4 + (p[3] - p[0]) / 6.6; }), mid = S.map(function (p) { return p[2] - p[1]; }), tail = S.map(function (p) { return p[3] - p[0]; });
    if (v[1] < 1.07 * v[0] || v[2] < 1.07 * v[0] || v[3] < 1.07 * v[0] || mid[1] >= mid[0] || tail[2] >= tail[0]) again();
    const say = function (p) { return s3Neg('φ₅ = ' + fx(p[0], 2)) + ', φ₁₆ = ' + fx(p[1], 2) + ', φ₈₄ = ' + fx(p[2], 2) + ', φ₉₅ = ' + fx(p[3], 2); };
    return mc(r, { prompt: 'Four samples of sand from ' + r.pick(['invented beaches', 'invented dunes', 'one invented coast']) + ' were sieved, and four percentiles were read from the curve of each, in phi. By the sorting of Folk and Ward, ' + tex(s3Folk) + ', which sample is the best sorted?',
      right: say(S[0]), wrong: [say(S[1]), say(S[2]), say(S[3])],
      hints: ['The best sorted sample has the smallest value. Look at the middle of each curve and at its tails.', 'Work out both differences for each sample: the one between the 16th and 84th percentiles, and the one between the 5th and the 95th.'],
      why: 'For the best sorted sample ' + tex('\\dfrac{' + fx(mid[0], 2) + '}{4} + \\dfrac{' + fx(tail[0], 2) + '}{6.6} = ' + fx(v[0], 2)) + '. The sample with the narrowest middle has long tails and comes to ' + fx(v[1], 2) + ', and the one with the shortest tails has a wide middle and comes to ' + fx(v[2], 2) + '. The finest sand comes to ' + fx(v[3], 2) + ': fine does not mean well sorted.',
      meta: { kind: kind } });
  };

  const s3Water = [['near 0 °C', 0.0018], ['at 5 °C', 0.0015], ['at 20 °C', 0.001], ['at 30 °C', 0.0008]];
  const s3Quartz = tex('\\rho_\\mathrm{s} = 2{,}650') + ' kg/m³ for the grains, ' + tex('\\rho = 1{,}000') + ' kg/m³ for the water and ' + tex('g = 9.81') + ' m/s²';
  const s3Stokes = tex('w = \\dfrac{(\\rho_\\mathrm{s} - \\rho)\\,gD^2}{18\\,\\mu}'), s3Theta = tex('\\theta = \\dfrac{\\tau_0}{(\\rho_\\mathrm{s} - \\rho)\\,gD}');
  const s3Crit = [0.035, 0.04, 0.045, 0.05, 0.055], s3Rivers = function (S, h) { return S < 0.005 ? ['invented gravel river', 'invented ' + (h > 1.5 ? 'river' : 'creek') + ' in a glacial valley', 'invented side channel of a river'] : ['invented mountain ' + (h > 1.5 ? 'river' : 'stream'), 'invented ' + (h > 1.5 ? 'river' : 'creek') + ' below a glacier', 'invented ' + (h > 1.5 ? 'river' : 'creek') + ' in a steep valley']; };      // no creek is three meters deep
  const s3Mu = function (m) { return m.toFixed(4); }, s3Slope = function (S) { return S.toPrecision(2); };              // 0.0010, 0.0025

  G['S3-02'] = function (r) {
    const kind = r.pick(['settling speed', 'finest grain that settles', 'Shields number', 'threshold', 'which stream']);
    if (kind === 'settling speed') {
      const q = r.pick(s3Water), ash = r.int(0, 1) === 1, dr = ash ? r.pick([1300, 1400, 1500]) : 1650, D = r.step(0.006, ash ? 0.04 : 0.058, 0.001), w = dr * 9.81 * Math.pow(D / 1000, 2) / (18 * q[1]), H = r.int(3, 34), t = H / w / 3600, Re = 1000 * w * D / 1000 / q[1];
      const use = 'The water is still and ' + q[0] + ', with a viscosity of ' + s3Mu(q[1]) + ' Pa s. Use Stokes\' law with ' + tex('\\rho_\\mathrm{s} - \\rho = ' + s3M(dr)) + ' kg/m³ and ' + tex('g = 9.81') + ' m/s². ', sum = tex('w = \\dfrac{' + s3M(dr) + ' \\times 9.81 \\times (' + tsg(D / 1000, 2) + ')^2}{18 \\times ' + s3Mu(q[1]) + '} = ' + tsg(w, ash ? 4 : 3)) + ' m/s';
      if (ash && (t < 1.2 || t > 480)) again();
      if (ash) s3Chain(sg(H / Number(sg(w, 4)) / 3600, 3), sg(t, 3));
      if (ash) return num({ prompt: 'Fine ash from an invented volcano falls on a lake ' + H + ' m deep. Its grains are ' + fx(D, 3) + ' mm across. ' + use + 'How many hours do the grains need to sink from the surface to the bottom? Answer to three significant figures.',
        answer: t, sf: 3, unit: 'hours', hints: ['Find the speed at which one grain sinks. Put its diameter in meters first.', s3Stokes + ', and the time is the depth divided by the speed.'],
        why: sum + ', and ' + tex('\\dfrac{' + H + '}{' + tsg(w, 4) + ' \\times 3600} = ' + sg(t, 3)) + ' hours. Grains twice as wide would sink four times as fast, so the coarsest ash lies at the base of the layer.',
        meta: { kind: kind, py: H + ' / (earth.stokes(' + D + ', ' + (1000 + dr) + ', 1000, ' + q[1] + ') * 9.81 / earth.GRAVITY) / 3600' } });
      return num({ prompt: 'A grain of quartz silt ' + fx(D, 3) + ' mm across sinks through the water of ' + r.pick([q[1] > 0.0012 ? 'an invented mountain lake' : 'an invented lake', 'an invented reservoir', 'an invented flooded quarry']) + '. ' + use + 'How fast does it sink? Answer in millimeters per second, to three significant figures.',
        answer: 1000 * w, sf: 3, unit: 'mm/s', hints: ['The weight of the grain under water is balanced by the drag of the water. Put the diameter in meters before you square it.', s3Stokes + '.'],
        why: sum + ', or ' + sg(1000 * w, 3) + ' mm/s. The Reynolds number of the grain itself, ' + tex('\\rho wD/\\mu = ' + tsg(Re, 2)) + ', is well below 1, so the law holds.',
        meta: { kind: kind, py: '1000 * earth.stokes(' + D + ', 2650, 1000, ' + q[1] + ') * 9.81 / earth.GRAVITY' } });
    }
    if (kind === 'finest grain that settles') {
      const lab = r.int(0, 1) === 1, q = r.pick(s3Water.slice(lab ? 2 : 1)), h = lab ? r.int(5, 20) / 100 : r.step(1.2, 9.5, 0.1), t = lab ? 60 * r.pick([5, 8, 10, 15, 20, 30, 45, 60, 90, 120]) : 3600 * r.int(8, 72), w = h / t, D = Math.sqrt(18 * q[1] * w / (1650 * 9.81)) * 1e6;
      if (D < 1.2 || D > 60) again();
      s3Chain(sg(Math.sqrt(18 * q[1] * Number(sg(w, 4)) / (1650 * 9.81)) * 1e6, 3), sg(D, 3));
      const mins = t / 60, time = lab ? (mins < 60 ? mins + ' minutes' : mins === 60 ? '1 hour' : mins / 60 + ' hours') : t / 3600 + ' hours';
      return num({ prompt: (lab ? 'Muddy water in a measuring cylinder is shaken and left to stand. After ' + time + ' a little water is drawn off ' + Math.round(100 * h) + ' cm below the surface. What is the diameter of the largest grains that can still be found there?' : 'Muddy water is held in an invented settling pond ' + fx(h, 1) + ' m deep for ' + time + ' and lies still. What is the diameter of the finest grains that all reach the bottom in that time?') +
          ' The water is ' + q[0] + ', with a viscosity of ' + s3Mu(q[1]) + ' Pa s. Use Stokes\' law with ' + tex('\\rho_\\mathrm{s} - \\rho = 1{,}650') + ' kg/m³ and ' + tex('g = 9.81') + ' m/s². Answer in micrometers, to three significant figures (1 μm is ' + tex('10^{-6}') + ' m).',
        answer: D, sf: 3, unit: 'μm', hints: [lab ? 'A grain that is still there has sunk no farther than from the surface to that level. What speed does that allow?' : 'A grain that starts at the surface has to sink the whole depth. What speed does it need?', 'Solve ' + s3Stokes + ' for the diameter: ' + tex('D = \\sqrt{\\dfrac{18\\,\\mu w}{(\\rho_\\mathrm{s} - \\rho)\\,g}}') + '.'],
        why: 'The speed is ' + tex('w = \\dfrac{' + (lab ? fx(h, 2) : fx(h, 1)) + '}{' + s3M(t) + '} = ' + tsg(w, 4)) + ' m/s, so ' + tex('D = \\sqrt{\\dfrac{18 \\times ' + s3Mu(q[1]) + ' \\times ' + tsg(w, 4) + '}{1{,}650 \\times 9.81}} = ' + tsg(D / 1e6, 3)) + ' m, or ' + sg(D, 3) + ' μm, which is ' + E().wentworth(D / 1000) + '. ' + (lab ? 'Everything coarser has sunk past that level.' : 'Finer grains are still on their way, and the water that leaves the pond carries them along.'),
        meta: { kind: kind, py: '1000 * earth.solve(lambda d: earth.stokes(d, 2650, 1000, ' + q[1] + ') * 9.81 / earth.GRAVITY - ' + h + ' / ' + t + ', 1e-6, 1)' } });
    }
    // a flow and a bed that belong together: the depth in meters, the slope, the critical number
    const h = r.step(0.3, 3.2, 0.1), S = roundTo(r.pick([0.0008, 0.001, 0.0012, 0.0015, 0.002, 0.0025, 0.003, 0.004, 0.005, 0.006, 0.008, 0.01, 0.012]), 4), c = r.pick(s3Crit), tau = 1000 * 9.81 * h * S;
    if (kind === 'Shields number') {
      const goal = c * (r.int(0, 1) ? r.step(1.25, 2.6, 0.05) : r.step(0.35, 0.8, 0.05)), D = Math.round(1000 * tau / (goal * 1650 * 9.81)), th = tau / (1650 * 9.81 * D / 1000);
      if (D < 4 || D > 180 || Math.abs(th / c - 1) < 0.15 || tau > 160) again();
      s3Chain(fx(Number(sg(tau, 4)) / (1650 * 9.81 * D / 1000), 3), fx(th, 3));
      return num({ prompt: 'An ' + r.pick(s3Rivers(S, h)) + ' is ' + fx(h, 1) + ' m deep, and its surface has a slope of ' + s3Slope(S) + '. Its bed is gravel ' + D + ' mm across. Use ' + s3Quartz + '. The gravel begins to move at a critical Shields number of ' + fx(c, 3) + '. What is the Shields number of this flow on its bed? Answer to three decimal places.',
        answer: th, dp: 3, tol: 0.001, unit: '', hints: ['First find the stress that the water puts on its bed. It needs only the depth and the slope.', tex('\\tau_0 = \\rho ghS') + ' and ' + s3Theta + ', with the diameter in meters.'],
        why: tex('\\tau_0 = 1{,}000 \\times 9.81 \\times ' + fx(h, 1) + ' \\times ' + s3Slope(S) + ' = ' + sg(tau, 4)) + ' Pa, and ' + tex('\\theta = \\dfrac{' + sg(tau, 4) + '}{1{,}650 \\times 9.81 \\times ' + fx(D / 1000, 3) + '} = ' + fx(th, 3)) + '. That is ' + (th > c ? 'above' : 'below') + ' the critical ' + fx(c, 3) + ', so the gravel ' + (th > c ? 'is on the move.' : 'lies still.'),
        meta: { kind: kind, py: 'earth.shields(earth.bed_shear(' + h + ', ' + S + '), ' + D + ')' } });
    }
    if (kind === 'threshold') {
      if (r.int(0, 1)) {
        const D = 1000 * h * S / (c * 1.65);
        if (D < 8 || D > 190) again();
        const wide = sg(Number(sg(tau, 4)) / (c * 1650 * 9.81), 4);
        s3Chain(fx(1000 * Number(wide), 0), fx(D, 0));
        return num({ prompt: 'In a flood an ' + r.pick(s3Rivers(S, h)) + ' runs ' + fx(h, 1) + ' m deep, and its surface has a slope of ' + s3Slope(S) + '. Use ' + s3Quartz + ', and a critical Shields number of ' + fx(c, 3) + '. How large are the largest grains that the flood can start? Answer in millimeters, to the nearest millimeter.',
          answer: D, dp: 0, tol: D >= 100 ? 1 : undefined, unit: 'mm', hints: ['Find the stress on the bed first. At the threshold the Shields number equals its critical value.', tex('\\tau_0 = \\rho ghS') + ', and ' + s3Theta + ' solved for ' + tex('D') + '.'],
          why: tex('\\tau_0 = 1{,}000 \\times 9.81 \\times ' + fx(h, 1) + ' \\times ' + s3Slope(S) + ' = ' + sg(tau, 4)) + ' Pa, and ' + tex('D = \\dfrac{' + sg(tau, 4) + '}{' + fx(c, 3) + ' \\times 1{,}650 \\times 9.81} = ' + wide) + ' m, or ' + fx(D, 0) + ' mm. Smaller grains in the deposit would not prove a weaker flood: it can move only what it finds.',
          meta: { kind: kind, py: '1000 * earth.solve(lambda d: earth.shields(earth.bed_shear(' + h + ', ' + S + '), 1000 * d) - ' + c + ', 1e-4, 10)' } });
      }
      const D = r.int(12, 120), deep = c * 1650 * D / 1000 / (1000 * S);
      if (deep < 0.3 || deep > 6) again();
      s3Chain(fx(Number(sg(c * 1650 * 9.81 * D / 1000, 4)) / (9810 * S), 2), fx(deep, 2));
      return num({ prompt: 'Gravel ' + D + ' mm across covers the bed of an ' + r.pick(s3Rivers(S, deep)) + '. The surface of the water has a slope of ' + s3Slope(S) + '. Use ' + s3Quartz + ', and a critical Shields number of ' + fx(c, 3) + '. How deep must the water become before the gravel begins to move? Answer in meters, to two decimal places.',
        answer: deep, dp: 2, unit: 'm', hints: ['What stress does this gravel need? The Shields number gives it.', 'Then find the depth at which ' + tex('\\tau_0 = \\rho ghS') + ' reaches that stress.'],
        why: 'The gravel needs ' + tex('\\tau_0 = ' + fx(c, 3) + ' \\times 1{,}650 \\times 9.81 \\times ' + fx(D / 1000, 3) + ' = ' + sg(c * 1650 * 9.81 * D / 1000, 4)) + ' Pa, so ' + tex('h = \\dfrac{' + sg(c * 1650 * 9.81 * D / 1000, 4) + '}{1{,}000 \\times 9.81 \\times ' + s3Slope(S) + '} = ' + fx(deep, 2)) + ' m. Gravity cancels: only the densities, the grain size and the slope count.',
        meta: { kind: kind, py: 'earth.solve(lambda h: earth.shields(earth.bed_shear(h, ' + S + '), ' + D + ') - ' + c + ', 0.001, 100)' } });
    }
    // the stream that moves its bed comes first; the others are the deepest, the steepest and one that seems enough when the weight of the water that a grain displaces is taken for that of the grain under water
    const D = r.int(20, 64), need = c * 1.65 * D / 1000, mk = function (depth, part) { return [depth, Number((need * part / depth).toPrecision(2))]; };
    const F = [mk(r.step(0.9, 1.6, 0.1), r.step(1.25, 1.6, 0.05)), mk(r.step(2.6, 4.2, 0.1), r.step(0.45, 0.8, 0.05)), mk(r.step(0.2, 0.4, 0.1), r.step(0.45, 0.8, 0.05)), mk(r.step(0.8, 1.7, 0.1), r.step(0.68, 0.84, 0.02))], x = F.map(function (f) { return f[0] * f[1] / (1.65 * D / 1000); });
    if (x[0] < 1.12 * c || Math.max(x[1], x[2], x[3]) > 0.9 * c || F[2][1] > 0.04 || F[2][1] < 1.2 * F[0][1] || F[0][0] === F[3][0]) again();
    const milli = function (v) { return sg(1000 * v, 3) + '\\times10^{-3}'; }, say = function (f) { return fx(f[0], 1) + ' m deep with a slope of ' + s3Slope(f[1]); };
    return mc(r, { prompt: 'Four invented streams run over beds of the same gravel, ' + D + ' mm across. Use ' + s3Quartz + ', and a critical Shields number of ' + fx(c, 3) + '. In only one of them does the gravel move. Which one is it?',
      right: say(F[0]), wrong: [say(F[1]), say(F[2]), say(F[3])],
      hints: ['Neither the depth nor the slope decides alone. What does the stress on the bed depend on?', tex('\\tau_0 = \\rho ghS') + ' and ' + s3Theta + ', so compare ' + tex('hS') + ' with ' + tex('\\theta(\\rho_\\mathrm{s} - \\rho)D/\\rho') + '.'],
      why: 'The gravel needs ' + tex('hS = ' + fx(c, 3) + ' \\times 1.65 \\times ' + fx(D / 1000, 3) + ' = ' + milli(need)) + ' m. The stream with a depth of ' + fx(F[0][0], 1) + ' m and a slope of ' + s3Slope(F[0][1]) + ' has ' + tex(milli(F[0][0] * F[0][1])) + ' m. The deepest has too gentle a slope and reaches only ' + tex(milli(F[1][0] * F[1][1])) + ' m, the steepest is too shallow and reaches ' + tex(milli(F[2][0] * F[2][1])) + ' m, and the remaining one falls short with ' + tex(milli(F[3][0] * F[3][1])) + ' m.',
      meta: { kind: kind } });
  };

  // cores with dated layers: [where, the dated layers, the rate in meters for each unit of time, the first age, the time between, decimals of depth and of age, the unit]
  const s3Cores = [['In a core from an invented lake', [0.3, 1.5, 0.01], [1.2, 6, 0.1], [3, 8, 0.1], 2, true], ['In a core from the floor of an invented ocean', [5, 36, 0.1], [0.4, 3, 0.01], [0.6, 2.4, 0.01], 1, false], ['In a borehole through an invented delta', [180, 640, 1], [0.8, 4, 0.1], [0.6, 2.2, 0.1], 0, false]];
  // how pores close with depth: [the fresh sediment, the rock, the porosity at the surface, c per km, the depths of burial in km, how fast it piles up in m/Myr]
  const s3Pores = [['mud', 'shale', [0.58, 0.66, 0.01], [0.45, 0.56, 0.01], [0.9, 3.8], [60, 400, 1]], ['sand', 'sandstone', [0.42, 0.5, 0.01], [0.25, 0.31, 0.01], [1.2, 4.6], [50, 300, 1]], ['lime mud', 'chalk', [0.66, 0.74, 0.01], [0.6, 0.75, 0.01], [0.6, 2.2], [30, 130, 1]]];

  G['S3-12'] = function (r) {
    const kind = r.pick(['accumulation rate', 'age of a level', 'burial from porosity', 'before compaction', 'hidden pause']);
    if (kind === 'accumulation rate' || kind === 'age of a level') {
      const q = r.pick(s3Cores), lake = q[5], dp = q[4], ap = lake || q === s3Cores[2] ? 1 : 2, rate0 = r.step.apply(null, q[1]), t1 = r.step.apply(null, q[2]), t2 = roundTo(t1 + r.step.apply(null, q[3]), ap), z1 = roundTo(t1 * rate0 * r.step(0.85, 1.15, 0.01), dp), z2 = roundTo(z1 + (t2 - t1) * rate0, dp), rate = (z2 - z1) / (t2 - t1);
      const age = function (t) { return lake ? s3N(Math.round(1000 * t)) + ' years' : fx(t, ap) + ' million years'; }, at = function (z) { return dp ? fx(z, dp) : s3N(z); }, am = function (z) { return at(z).replace(/,/g, '{,}'); };
      const start = q[0] + ' a layer of volcanic ash at a depth of ' + at(z1) + ' m is ' + age(t1) + ' old, and another at ' + at(z2) + ' m is ' + age(t2) + ' old. ';
      if (kind === 'accumulation rate') return num({ prompt: start + 'At what average rate did the sediment between them pile up? Answer in ' + (lake ? 'millimeters per year' : 'meters per million years') + ', to three significant figures.',
        answer: rate, sf: 3, unit: lake ? 'mm/yr' : 'm/Myr', hints: ['How much sediment lies between the two layers, and how much time?', lake ? 'Divide the thickness in millimeters by the time in years.' : 'Divide the thickness in meters by the time in millions of years.'],
        why: tex('\\dfrac{' + am(z2) + ' - ' + am(z1) + '\\ \\text{m}}{' + (lake ? s3M(Math.round(1000 * t2)) + ' - ' + s3M(Math.round(1000 * t1)) + '\\ \\text{yr}' : fx(t2, ap) + ' - ' + fx(t1, ap) + '\\ \\text{Myr}') + '} = \\dfrac{' + (lake ? s3M(Math.round(1000 * (z2 - z1))) + '\\ \\text{mm}}{' + s3M(Math.round(1000 * (t2 - t1))) + '\\ \\text{yr}' : am(roundTo(z2 - z1, dp)) + '\\ \\text{m}}{' + fx(t2 - t1, ap) + '\\ \\text{Myr}') + '} = ' + sg(rate, 3)) + (lake ? ' mm/yr' : ' m/Myr') + '. One meter of this ' + (q === s3Cores[2] ? 'section' : 'core') + ' stands for about ' + s3N(Number(((lake ? 1000 : 1e6) / rate).toPrecision(2))) + ' years.',
        meta: { kind: kind, py: '(' + z2 + ' - ' + z1 + ') / (' + t2 + ' - ' + t1 + ')' } });
      const z = roundTo(z1 + (z2 - z1) * r.step(0.18, 0.84, 0.01), dp), part = (z - z1) / (z2 - z1), t = t1 + part * (t2 - t1);
      if (Math.abs(part - 0.5) < 0.04) again();
      const by = t1 + roundTo(part, 3) * (t2 - t1);
      s3Chain(lake ? fx(100 * by, 0) : fx(by, 2), lake ? fx(100 * t, 0) : fx(t, 2));
      return num({ prompt: start + 'Assume that the sediment between them piled up at a steady rate. How old is ' + r.pick(lake ? ['a layer of charcoal', 'a thin layer of sand', 'a layer rich in pollen'] : ['a layer of shells', 'a thin layer of sand', 'a layer rich in fish teeth']) + ' at a depth of ' + at(z) + ' m? Answer in ' + (lake ? 'years, to the nearest 10 years.' : 'millions of years, to two decimal places.'),
        answer: lake ? 1000 * t : t, near: lake ? 10 : undefined, dp: lake ? undefined : 2, unit: lake ? 'years' : 'million years', hints: ['How far down from the upper ash to the lower one does this layer lie, as a fraction of the way?', 'At a steady rate the same fraction of the time between them had passed. Add it to the age of the upper ash.'],
        why: 'The layer lies ' + tex('\\dfrac{' + am(z) + ' - ' + am(z1) + '}{' + am(z2) + ' - ' + am(z1) + '} = ' + fx(part, 3)) + ' of the way down, so its age is ' + tex((lake ? s3M(Math.round(1000 * t1)) + ' + ' + fx(part, 3) + ' \\times ' + s3M(Math.round(1000 * (t2 - t1))) + ' = ' + s3M(10 * Number(fx(100 * t, 0))) : fx(t1, ap) + ' + ' + fx(part, 3) + ' \\times ' + fx(t2 - t1, ap) + ' = ' + fx(t, 2))) + (lake ? ' years' : ' million years') + '. A pause in deposition between the two ash layers would make this age wrong.',
        meta: { kind: kind, py: (lake ? '1000 * ' : '') + 'earth.interpolate(' + z + ', [' + z1 + ', ' + z2 + '], [' + t1 + ', ' + t2 + '])' } });
    }
    const q = r.pick(s3Pores), p0 = r.step.apply(null, q[2]), c = r.step.apply(null, q[3]), law = 'In this basin the porosity of ' + q[0] + ', the share of its volume that is pores, falls with depth as ' + tex('\\phi = \\phi_0 e^{-cz}') + ', with ' + tex('\\phi_0 = ' + fx(p0, 2)) + ' and ' + tex('c = ' + fx(c, 2)) + ' per km. ';
    if (kind === 'burial from porosity') {
      const p = Math.round(100 * p0 * Math.exp(-c * r.step(q[4][0], q[4][1], 0.05))), z = Math.log(100 * p0 / p) / c;
      if (p < 7) again();
      s3Chain(sg(roundTo(Math.log(100 * p0 / p), 3) / c, 3), sg(z, 3));
      return num({ prompt: 'A ' + q[1] + ' that crops out at the edge of an invented basin has a porosity of ' + p + '%. ' + law + 'Only its burial has closed the pores, and they did not open again when it came back up. How deep was the ' + q[1] + ' once buried? Answer in kilometers, to three significant figures.',
        answer: z, sf: 3, unit: 'km', hints: ['The rock remembers its deepest burial. At what depth does the porosity reach ' + p + '%?', 'Divide by ' + tex('\\phi_0') + ', take the natural logarithm and solve for ' + tex('z') + '.'],
        why: tex('z = \\dfrac{\\ln(\\phi_0/\\phi)}{c} = \\dfrac{\\ln(' + fx(p0, 2) + '/' + fx(p / 100, 2) + ')}{' + fx(c, 2) + '} = \\dfrac{' + fx(Math.log(100 * p0 / p), 3) + '}{' + fx(c, 2) + '} = ' + sg(z, 3)) + ' km. That much rock has been worn away from above it. Cement in the pores would make the depth come out too large.',
        meta: { kind: kind, py: 'earth.solve(lambda z: ' + p0 + ' * math.exp(-' + c + ' * z) - ' + p / 100 + ', 0, 30)' } });
    }
    if (kind === 'before compaction') {
      const z = r.step(q[4][0], q[4][1], 0.1), T = r.int(40, 460), p = p0 * Math.exp(-c * z), T0 = T * (1 - p) / (1 - p0), fast = r.int(0, 1) === 1, t = roundTo(T0 / r.step.apply(null, q[5]), 1), rate = T0 / t;
      if (T0 / T < 1.15 || t < 1.1 || t > 24) again();
      const grains = Number(sg(T * (1 - roundTo(p, 4)), 4)), first = Number(sg(grains / (1 - p0), 4)), three = function (x) { return x < 999.5 ? sg(x, 3) : s3M(10 * Math.round(x / 10)); };
      s3Chain(fast ? sg(first / t, 3) : three(grains / (1 - p0)), fast ? sg(rate, 3) : three(T0));
      return num({ prompt: 'A bed of ' + q[1] + ' in an invented basin is ' + T + ' m thick, and its middle lies ' + fx(z, 1) + ' km deep. ' + law + 'Take the porosity at the middle for the whole bed. ' +
          (fast ? 'The bed was laid down in ' + fx(t, 1) + ' million years. At what rate did the fresh ' + q[0] + ' pile up at the surface, before anything pressed it together? Answer in meters per million years, to three significant figures.' : 'How thick was the ' + q[0] + ' when it lay at the surface, before anything pressed it together? Answer in meters, to three significant figures.'),
        answer: fast ? rate : T0, sf: 3, unit: fast ? 'm/Myr' : 'm', hints: ['Burial squeezes out water, but the grains stay. What thickness would the grains have without any pores?', 'The grains fill ' + tex('1 - \\phi') + ' of the bed now and filled ' + tex('1 - \\phi_0') + ' of it at the surface.' + (fast ? ' Divide the first thickness by the time.' : '')],
        why: 'Now ' + tex('\\phi = ' + fx(p0, 2) + '\\,e^{-' + fx(c, 2) + ' \\times ' + fx(z, 1) + '} = ' + fx(p, 4)) + ', so the grains alone make ' + tex(T + ' \\times (1 - ' + fx(p, 4) + ') = ' + sg(grains, 4)) + ' m. At the surface they filled ' + tex('1 - ' + fx(p0, 2) + ' = ' + fx(1 - p0, 2)) + ' of the bed, which was ' + tex(sg(grains, 4) + '/' + fx(1 - p0, 2) + ' = ' + (fast ? sg(first, 4) : three(T0))) + ' m thick' + (fast ? ', and ' + tex(sg(first, 4) + '/' + fx(t, 1) + ' = ' + sg(rate, 3)) + ' m/Myr. Dividing the thickness of today by the time would give only ' + sg(T / t, 3) + ' m/Myr.' : '. The bed has lost ' + fx(100 * (1 - T / T0), 0) + '% of its first thickness, all of it pore space.'),
        meta: { kind: kind, py: T + ' * (1 - ' + p0 + ' * math.exp(-' + c + ' * ' + fx(z, 1) + ')) / (1 - ' + p0 + ')' + (fast ? ' / ' + t : '') } });
    }
    // four stretches between dated ash layers, in any order: the one with the pause first, then the thinnest, the longest and the fastest
    const R = r.int(12, 30), dt = [r.step(0.7, 0.98, 0.01), r.step(0.2, 0.32, 0.01), r.step(1.2, 1.6, 0.01), r.step(0.5, 0.8, 0.01)], th = [R * r.step(0.32, 0.44, 0.01), R * r.step(0.9, 1.1, 0.01), R * r.step(0.86, 1.05, 0.01), R * r.step(1.5, 1.9, 0.01)].map(function (v, i) { return roundTo(v * dt[i], 1); }), v = th.map(function (x, i) { return x / dt[i]; });
    if (th[0] < 1.12 * th[1] || v[0] > 0.6 * Math.min(v[1], v[2], v[3])) again();
    const order = r.shuffle([0, 1, 2, 3]), from = []; let clock = r.step(0.4, 3.5, 0.01);
    order.forEach(function (i) { from[i] = clock; clock = roundTo(clock + dt[i], 2); });
    const say = function (i) { return 'From ' + fx(from[i], 2) + ' to ' + fx(from[i] + dt[i], 2) + ' million years ago: ' + fx(th[i], 1) + ' m'; };
    return mc(r, { prompt: 'Five layers of volcanic ash in a core from ' + r.pick(['the floor of an invented ocean', 'an invented inland sea']) + ' have been dated. They divide the core into four stretches, each with an age at its top, an age at its base and a thickness. In one of them deposition stopped for a long time, although nothing in the core shows it. Which stretch most likely hides the pause?',
      right: say(0), wrong: [say(1), say(2), say(3)],
      hints: ['A stretch can be thin because little time passed. What would a pause do to the average rate?', 'Divide each thickness by the time that it stands for, and compare the four rates.'],
      why: 'The stretch from ' + fx(from[0], 2) + ' to ' + fx(from[0] + dt[0], 2) + ' million years piled up at ' + tex(fx(th[0], 1) + '/' + fx(dt[0], 2) + ' = ' + fx(v[0], 1)) + ' m/Myr on average, against ' + fx(v[1], 1) + ' for the thinnest stretch, ' + fx(v[2], 1) + ' for the longest and ' + fx(v[3], 1) + ' for the remaining one. So low a rate is most easily explained by time that left no sediment behind.',
      meta: { kind: kind } });
  };
