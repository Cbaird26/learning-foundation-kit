  // ---------------------------------------------------------------------------------------------------------------------
  // C2, historical geology: ages from counts of parent and daughter atoms, and how fast a dated section piled up
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 10,000 in text and 10{,}000 in math
  const c2N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }); };
  const c2M = function (x, d) { return c2N(x, d).replace(/,/g, '{,}'); };
  // three significant figures with commas and without powers of ten
  const c2S = function (x) { const e = Math.floor(Math.log10(x) + 1e-12), k = Math.pow(10, Math.max(0, e - 2)); return c2N(k * roundTo(x / k, Math.max(0, 2 - e)), Math.max(0, 2 - e)); };
  // the clocks: parent, daughter, half-life in millions of years, the number of parent atoms a count is given for, what is dated, the range of ages in millions of years
  const c2Clocks = [
    { iso: 'uranium-238', kid: 'lead-206', T: 4468, per: 10000, of: [['a zircon crystal from a bed of volcanic ash', 'crystal'], ['a zircon crystal from a granite', 'crystal'], ['a zircon crystal from a gneiss', 'crystal']], lo: 150, hi: 3800 },
    { iso: 'uranium-235', kid: 'lead-207', T: 704, per: 1000, of: [['a zircon crystal from a bed of volcanic ash', 'crystal'], ['a zircon crystal from a granite', 'crystal']], lo: 110, hi: 2600 },
    { iso: 'rubidium-87', kid: 'strontium-87', T: 49600, per: 100000, of: [['a flake of mica from a granite', 'mica'], ['a flake of mica from a gneiss', 'mica']], lo: 300, hi: 3200 }
  ];
  // bases of periods on the International Chronostratigraphic Chart, version 2026/06, in millions of years as the chart prints them
  const c2Bases = [['Paleogene', '66.0'], ['Cretaceous', '143.1'], ['Jurassic', '201.4'], ['Triassic', '251.902'], ['Permian', '298.9'], ['Carboniferous', '358.86'], ['Devonian', '419.62'], ['Silurian', '443.1'], ['Ordovician', '486.85'], ['Cambrian', '538.8']];
  // rocks, how fast they pile up in meters per million years, the time between two ash beds and the age of the upper one in millions of years (chalk is Cretaceous)
  const c2Beds = [['chalk', [6, 30, 0.1], [0.8, 6, 0.1], [66.5, 92, 0.1]], ['shale', [15, 75, 0.1], [0.6, 4.5, 0.1], [18, 470, 0.1]], ['lake mudstone', [90, 380, 0.7], [0.3, 1.6, 0.1], [5, 250, 0.1]], ['river sandstone and mudstone', [60, 260, 0.7], [0.4, 2.5, 0.1], [5, 330, 0.1]]];
  G['C2-02'] = function (r) {
    const kind = r.pick(['age from counts', 'counts for an age', 'rate', 'dated section', 'fossil bed']);
    if (kind === 'age from counts') {
      const c = r.pick(c2Clocks), s = r.pick(c.of), D = Math.round(c.per * (Math.pow(2, r.int(c.lo, r.int(0, 1) ? 535 : c.hi) / c.T) - 1)), t = c.T * Math.log(1 + D / c.per) / Math.LN2;
      if (D < 100 || Math.abs(D / c.per - 1) < 0.03) again();
      const w = E().whenParts(t), below = E().whenParts(t * 1.02), above = E().whenParts(t * 0.98), sure = w.period && w.period === below.period && w.period === above.period;
      return num({ prompt: 'In ' + s[0] + ' a laboratory counts ' + c2N(D) + ' atoms of ' + c.kid + ' made by decay for every ' + c2N(c.per) + ' atoms of ' + c.iso + '. The half-life of ' + c.iso + ' is ' + c2N(c.T) + ' million years. How old is the ' + s[1] + '? Answer in millions of years, to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['Every daughter atom was once a parent atom. How many parents were there at the start for each one that is left?', 'With ' + tex('D') + ' daughters and ' + tex('P') + ' parents, ' + tex('t = \\dfrac{T_{1/2}}{\\ln 2}\\,\\ln\\left(1 + \\dfrac{D}{P}\\right)') + '.'],
        why: tex('t = \\dfrac{' + c2M(c.T) + '}{\\ln 2} \\times \\ln\\left(1 + \\dfrac{' + c2M(D) + '}{' + c2M(c.per) + '}\\right) = ' + c2S(t).replace(',', '{,}')) + ' million years. ' +
          (sure && t < 538 ? 'On the time scale that falls in the ' + w.period + '.' : D < c.per ? 'The half-life times ' + tex('D/P') + ' would give only ' + c2S(c.T * D / c.per) + '. That shortcut is right only when there are as many daughters as parents.' : 'There are more daughters than parents, so more than one half-life has passed, and the age must be greater than ' + c2N(c.T) + ' million years.'),
        meta: { kind: kind, py: 'earth.decay_age(' + D + ' / ' + c.per + ', earth.decay_constant(' + c.T + '))' } });
    }
    if (kind === 'counts for an age') {
      const c = c2Clocks[r.int(0, 1)], per = 10000, base = r.int(0, 2) > 0 ? r.pick(c2Bases) : null, t = base ? Number(base[1]) : r.int(85, 1450), D = per * (Math.pow(2, t / c.T) - 1);
      return num({ prompt: (base ? 'The time scale puts the base of the ' + base[0] + ' at ' + base[1] + ' million years ago. A zircon crystal grew in volcanic ash at just that time. ' : 'A bed of volcanic ash is thought to be ' + c2N(t) + ' million years old. ') + 'The half-life of ' + c.iso + ' is ' + c2N(c.T) + ' million years. How many atoms of ' + c.kid + ' made by decay should ' +
        (base ? 'the crystal' : 'its zircon crystals') + ' hold today for every ' + c2N(per) + ' atoms of ' + c.iso + '? Answer to three significant figures.',
        answer: D, sf: 3, unit: 'atoms', hints: ['For each parent atom that is left today there were ' + tex('2^{t/T_{1/2}}') + ' at the start.', tex('\\dfrac{D}{P} = 2^{t/T_{1/2}} - 1') + '. Keep five figures of the power, because the 1 is taken away at the end.'],
        why: tex('D = ' + c2M(per) + ' \\times \\left(2^{' + (base ? base[1] : t) + '/' + c2M(c.T) + '} - 1\\right) = ' + c2S(D).replace(',', '{,}')) + ' atoms. A crystal that holds clearly fewer is younger, or it has lost some of its lead.',
        meta: { kind: kind, py: per + ' * math.expm1(earth.decay_constant(' + c.T + ') * ' + t + ')' } });
    }
    if (kind === 'rate') {
      const b = r.pick(c2Beds), dt = r.step.apply(null, b[2]), top = r.step.apply(null, b[3]), low = roundTo(top + dt, 1), h = roundTo(r.step.apply(null, b[1]) * dt, 1), v = h / dt, cm = r.int(0, 1) === 1;
      return num({ prompt: 'Two beds of volcanic ash in a ' + (h > 120 ? 'thick section' : 'cliff') + ' of ' + b[0] + ' have been dated. The lower one is ' + fx(low, 1) + ' million years old, the upper one is ' + fx(top, 1) + ' million years old, and ' + fx(h, 1) + ' m of rock lies between them. How fast, on average, did the section pile up? ' +
        (cm ? 'Answer in centimeters per thousand years, to two decimal places.' : 'Answer in meters per million years, to one decimal place.'),
        answer: cm ? v / 10 : v, dp: cm ? 2 : 1, unit: cm ? 'cm per thousand years' : 'm per million years', hints: ['How long did it take for the rock between the two ash beds to be laid down?', cm ? 'Divide the thickness by the time. One meter in a million years is 0.1 cm in a thousand years.' : 'Divide the thickness by that time.'],
        why: tex('\\dfrac{' + c2M(h, 1) + '}{' + fx(low, 1) + ' - ' + fx(top, 1) + '} = ' + fx(v, 1)) + ' m per million years' + (cm ? ', or ' + fx(v / 10, 2) + ' cm in a thousand years' : '') + '. It is a rate for rock. The sediment was thicker before later beds pressed the water out of it.',
        meta: { kind: kind, py: '(' + h + ' * 100) / ((' + low + ' - ' + top + ') * 1000)' + (cm ? '' : ' * 10') } });
    }
    if (kind === 'dated section') {
      const base = r.step(16, 55, 1), slow = r.int(0, 2), t0 = r.step(30, 480, 0.1), dts = [0, 1, 2].map(function (i) { return i === slow ? r.step(1.4, 3.8, 0.1) : r.step(0.5, 2.4, 0.1); });
      const hs = dts.map(function (d, i) { return roundTo(base * d * (i === slow ? r.step(0.08, 0.22, 0.01) : r.step(0.8, 1.25, 0.05)), 1); }), v = hs.map(function (h, i) { return h / dts[i]; });
      if (v.some(function (x) { const u = 10 * x; return Math.abs(u - Math.floor(u) - 0.5) < 0.03; }) || hs.some(function (h) { return h < 1.5; })) again();
      const ages = [t0]; dts.forEach(function (d, i) { ages.push(roundTo(ages[i] - d, 1)); });
      const names = ['ash 1 and ash 2', 'ash 2 and ash 3', 'ash 3 and ash 4'], cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
      return tb({ prompt: 'Four beds of volcanic ash lie in a section of shale, with ash 1 at the bottom and ash 4 at the top. They are ' + fx(ages[0], 1) + ', ' + fx(ages[1], 1) + ', ' + fx(ages[2], 1) + ' and ' + fx(ages[3], 1) + ' million years old, in that order. Find how long each stretch of shale took and how fast it piled up, each to one decimal place.',
        header: ['Shale between', 'Thickness (m)', 'Time (million years)', 'Rate (m per million years)'], rows: names.map(function (n, i) { return [cap(n), fx(hs[i], 1), { v: dts[i], dp: 1 }, { v: v[i], dp: 1 }]; }),
        hints: ['The time is the difference between the ages of the two ash beds.', 'The rate is the thickness divided by the time.'],
        why: names.map(function (n, i) { return cap(n) + ': ' + tex(fx(ages[i], 1) + ' - ' + fx(ages[i + 1], 1) + ' = ' + fx(dts[i], 1)) + ' million years and ' + tex(fx(hs[i], 1) + '/' + fx(dts[i], 1) + ' = ' + fx(v[i], 1)) + ' m per million years.'; }).join(' ') +
          ' The stretch between ' + names[slow] + ' is thin for its time. Either little mud came in and the section is condensed there, or beds are missing and it has a gap.',
        meta: { kind: kind, py: '[' + dts.map(function (d, i) { return ages[i] + ' - ' + ages[i + 1] + ', 1 / ((' + ages[i] + ' - ' + ages[i + 1] + ') / ' + hs[i] + ')'; }).join(', ') + ']' } });
    }
    // the age of a bed between two dated ones; the wrong ages: older upward, counted from the wrong ash bed, halfway whatever the height
    const top = r.step(2.4, 20, 0.1), dt = r.step(2, 14, 0.1), low = roundTo(top + dt, 1), h = r.int(24, 160), x = r.int(4, h - 4), part = x / h, vals = [low - part * dt, low + part * dt, top + part * dt, (low + top) / 2];
    if (part < 0.12 || part > 0.88 || dt < 0.2 * low || h / dt < 8 || !spread(vals, 0.05)) again();      // slower than 8 m in a million years would itself point to a gap
    const what = r.pick(['mammal teeth', 'fossil leaves', 'turtle bones', 'fish scales']), rock = r.pick(['mudstone', 'shale', 'siltstone']), say = function (a) { return 'About ' + fx(a, 1) + ' million years'; };
    return mc(r, { prompt: 'Two beds of volcanic ash lie ' + h + ' m apart in a cliff of ' + rock + '. The lower one is ' + fx(low, 1) + ' million years old and the upper one is ' + fx(top, 1) + ' million years old. A bed with ' + what + ' lies ' + x + ' m above the lower ash. If the section piled up at a steady rate, how old is the bed with the ' + what + '?',
      right: say(vals[0]), wrong: vals.slice(1).map(say), hints: ['Is the bed older or younger than the lower ash?', 'Find how long one meter took, and count upward from the lower ash.'],
      why: 'The ' + h + ' m of rock took ' + tex(fx(low, 1) + ' - ' + fx(top, 1) + ' = ' + fx(dt, 1)) + ' million years, so ' + x + ' m took ' + tex('\\dfrac{' + x + '}{' + h + '} \\times ' + fx(dt, 1) + ' = ' + fx(part * dt, 2)) + '. Rocks get younger upward, so the age is ' + tex(fx(low, 1) + ' - ' + fx(part * dt, 2) + ' = ' + fx(vals[0], 1)) + ' million years. A gap in the section would spoil this sum, which is why more than two dates are better.',
      meta: { kind: kind } });
  };
