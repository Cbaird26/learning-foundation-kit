  // ---------------------------------------------------------------------------------------------------------------------
  // H15, Earth and space science: half-lives and ages, average speeds of erosion and of streams, carbon and carbon dioxide
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 17,100 in text and 17{,}100 in math
  const h15N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }); };
  const h15M = function (x, d) { return h15N(x, d).replace(/,/g, '{,}'); };
  // The clocks. T: half-life in the unit of the age; dp or near: how an age is reported; most: the whole half-lives that such samples reach;
  // had: when the clock started; events: the same, with an age; pair: an older thing and a younger one; end: a closing remark.
  const h15Clocks = [
    { iso: 'carbon-14', T: 5700, unit: 'years', dp: 0, near: 100, most: 5, ask: 'Answer in years, to the nearest 100 years.',
      samples: ['A piece of charcoal from an old hearth', 'A log from the gravel of a river bank', 'A seed from the peat of a bog'], had: 'that it held when the plant was alive', names: ['Charcoal', 'Log', 'Seeds'],
      events: [['A landslide buried a forest {t} ago.', 'the carbon-14 that the trees held then'], ['A cooking fire in a cave went out {t} ago.', 'the carbon-14 that its wood held then']],
      pair: ['Two layers of charcoal lie in the floor of a cave. The lower one holds {p}% of the carbon-14 that living wood has, and the upper one holds {q}%.', 'How much time passed between the two fires?', 'Less carbon-14 is left in the lower layer, as it should be, because lower layers are older.', 'lower layer', 'upper layer'],
      end: 'Carbon-14 works back to about 50,000 years. After that too little is left to measure.' },
    { iso: 'uranium-235', T: 704, unit: 'million years', dp: 0, most: 5, ask: 'Answer in millions of years, to the nearest whole number.',
      samples: ['A zircon crystal from a granite', 'A zircon crystal from a gneiss', 'A zircon crystal from an old bed of volcanic ash'], had: 'that it began with', names: ['Granite', 'Gneiss', 'Ash bed'],
      events: [['A granite cooled {t} ago.', 'the uranium-235 that its zircon crystals held then'], ['Volcanic ash settled on a sea floor {t} ago.', 'the uranium-235 that its zircon crystals held then']],
      pair: ['A dike of granite cuts through a gneiss. Zircon crystals from the gneiss hold {p}% of the uranium-235 that they began with, and crystals from the dike hold {q}%.', 'How much time passed between the two rocks?', 'Less uranium-235 is left in the gneiss, as it should be, because a rock must be there before a dike can cut it.', 'gneiss', 'dike'],
      end: 'The clock started when the crystal grew, so this is the age of the crystal and not of its atoms.' },
    { iso: 'potassium-40', T: 1.25, unit: 'billion years', dp: 2, most: 3, ask: 'Answer in billions of years, to two decimal places.',
      samples: ['A feldspar crystal from a lava flow', 'A flake of mica from a granite'], had: 'that it began with', names: ['Lava flow', 'Granite', 'Ash bed'],
      events: [['A lava flow cooled {t} ago.', 'the potassium-40 that its feldspar crystals held then'], ['A granite cooled {t} ago.', 'the potassium-40 that its flakes of mica held then']],
      pair: ['One lava flow lies on top of another. Crystals from the lower flow hold {p}% of the potassium-40 that they began with, and crystals from the upper flow hold {q}%.', 'How much time passed between the two eruptions?', 'Less potassium-40 is left in the lower flow, as it should be, because lower layers are older.', 'lower flow', 'upper flow'],
      end: 'The clock started when the rock cooled, so this is the age of the solid rock.' },
    { iso: 'beryllium-10', T: 1.4, unit: 'million years', dp: 1, most: 5, ask: 'Answer in millions of years, to one decimal place.',
      samples: ['A layer of mud from the deep-sea floor', 'A layer of clay in a core from the deep sea'], had: 'that it held when it was fresh', names: ['Red clay', 'Dark mud', 'Pale mud'],
      events: [['A layer of mud settled on the deep-sea floor {t} ago.', 'the beryllium-10 that it held then']],
      pair: ['Two dark layers stand out in a core of mud from the deep-sea floor. The lower one holds {p}% of the beryllium-10 that fresh mud has, and the upper one holds {q}%.', 'How much time passed between the two layers?', 'Less beryllium-10 is left in the lower layer, as it should be, because lower layers are older.', 'lower layer', 'upper layer'],
      end: 'Mud farther down must be older, so even less of its beryllium-10 should be left.' },
    { iso: 'lead-210', T: 22, unit: 'years', dp: 0, most: 5, ask: 'Answer in years, to the nearest whole number.',
      samples: ['A layer of mud from the floor of a lake', 'A layer of mud from a salt marsh'], had: 'that it held when it was fresh', names: ['Lake mud', 'Marsh mud', 'Pond mud'],
      events: [['A layer of mud settled on the floor of a lake {t} ago.', 'the lead-210 that it held then'], ['A flood covered a salt marsh with mud {t} ago.', 'the lead-210 that the mud held then']],
      pair: ['Two floods left layers of silt in the mud of a lake. The mud beside the lower layer holds {p}% of the lead-210 that fresh mud has, and the mud beside the upper one holds {q}%.', 'How much time passed between the two floods?', 'Less lead-210 is left beside the lower layer, as it should be, because lower layers are older.', 'lower flood layer', 'upper flood layer'],
      end: 'After five or six half-lives too little is left to measure, so lead-210 dates only the last century or so.' }
  ];
  const h15Part = ['', 'half', 'one quarter', 'one eighth', 'one sixteenth', 'one thirty-second'], h15Count = ['', 'one', 'two', 'three', 'four', 'five'];
  // a quantity cut in half n times, as math: 100\% \to 50\% \to 25\%
  const h15Halve = function (x, n, say) { const a = []; for (let k = 0; k <= n; k++) a.push(say(x / Math.pow(2, k))); return a.join(' \\to '); };

  G['H15-03'] = function (r) {
    const kind = r.pick(['percent left', 'age', 'time between', 'worksheet', 'percent decayed']);
    const c = r.pick(h15Clocks), say = function (x) { return h15N(c.near ? c.near * roundTo(x / c.near, 0) : x, c.dp) + ' ' + c.unit; }, m = function (x) { return h15M(x, c.dp); };
    const half = ' The half-life of ' + c.iso + ' is ' + say(c.T) + '. ', lam = 'earth.decay_constant(' + c.T + ')', pc = function (x) { return x + '\\%'; };
    const age = function (o) { return num(Object.assign(o, { unit: c.unit }, c.near ? { near: c.near } : { dp: c.dp })); };
    if (kind === 'percent left') {
      const n = r.int(2, c.most), s = r.pick(c.events), left = 100 / Math.pow(2, n), gone = r.int(0, 2) === 0, a = gone ? 100 - left : left;
      return num({ prompt: s[0].replace('{t}', say(n * c.T)) + half + 'What percent of ' + s[1] + (gone ? ' has decayed since then?' : ' is left?') + ' Answer in percent, to one decimal place.',
        answer: a, dp: 1, unit: '%', hints: ['How many half-lives fit into that time?', 'Start from 100% and cut it in half once for each half-life.' + (gone ? ' The rest has decayed.' : '')],
        why: tex(m(n * c.T) + ' / ' + m(c.T) + ' = ' + n) + ' half-lives have passed, and ' + tex(h15Halve(100, n, pc)) + ' is what they leave' + (gone ? '. So ' + tex('100\\% - ' + left + '\\% = ' + fx(a, 1) + '\\%') + ' has decayed. ' : n > 3 ? ', or ' + fx(a, 1) + '% to one decimal place. ' : '. ') +
          'Each half-life takes half of what is still there, so the parent does not run out after two.',
        meta: { kind: kind, py: (gone ? '100 - ' : '') + '100 * earth.fraction_left(' + fx(n * c.T, c.dp) + ', ' + c.T + ')' } });
    }
    if (kind === 'age') {
      const n = r.int(c.iso === 'potassium-40' ? 1 : 2, c.most), how = r.pick(['percent', 'atoms', 'part'].concat(c.near ? ['clicks', 'clicks'] : [])), s = r.pick(c.samples), left = r.int(3, 30) * 5, start = left * Math.pow(2, n);
      if (how === 'clicks' && (start < 500 || start > 2500)) again();
      const what = how === 'percent' ? s + ' holds ' + 100 / Math.pow(2, n) + '% of the ' + c.iso + ' ' + c.had + '.' :
        how === 'atoms' ? s + ' holds ' + left + ' atoms of ' + c.iso + ' for every ' + h15N(start) + ' ' + c.had + '.' :
        how === 'part' ? s + ' holds only ' + h15Part[n] + ' of the ' + c.iso + ' ' + c.had + '.' :
        'In a laboratory\'s counter, the carbon from living wood gives ' + h15N(start) + ' clicks an hour. The same mass of carbon from a log in a river bank gives ' + left + '.';
      const chain = how === 'percent' ? h15Halve(100, n, pc) : how === 'part' ? '1' + [1, 2, 3, 4, 5].slice(0, n).map(function (k) { return ' \\to \\tfrac{1}{' + Math.pow(2, k) + '}'; }).join('') : h15Halve(start, n, function (x) { return h15M(x); });
      return age({ prompt: what + half + (how === 'clicks' ? 'How old is the log? ' : 'How old is it? ') + c.ask, answer: n * c.T,
        hints: ['How many times must the starting amount be cut in half to reach what is left?', 'Each halving takes one half-life, so multiply the number of halvings by the half-life.'],
        why: tex(chain) + ' is ' + h15Count[n] + (n === 1 ? ' halving' : ' halvings') + ', and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(n * c.T)) + ' ' + c.unit + '. ' + c.end,
        meta: { kind: kind, py: 'earth.decay_age(' + start + ' / ' + left + ' - 1, ' + lam + ')' } });
    }
    if (kind === 'time between') {
      const q = r.int(1, c.most - 1), p = r.int(q + 1, c.most), old = 100 / Math.pow(2, p), young = 100 / Math.pow(2, q);
      return age({ prompt: c.pair[0].replace('{p}', old).replace('{q}', young) + half + c.pair[1] + ' ' + c.ask, answer: (p - q) * c.T,
        hints: ['Find how many half-lives old each one is.', 'Only the half-lives between the two count.'],
        why: 'The ' + c.pair[3] + ' is ' + h15Count[p] + ' half-lives old and the ' + c.pair[4] + ' ' + h15Count[q] + ', so ' + tex('(' + p + ' - ' + q + ') \\times ' + m(c.T) + ' = ' + m((p - q) * c.T)) + ' ' + c.unit + ' passed between them. ' + c.pair[2],
        meta: { kind: kind, py: 'earth.decay_age(100 / ' + old + ' - 1, ' + lam + ') - earth.decay_age(100 / ' + young + ' - 1, ' + lam + ')' } });
    }
    if (kind === 'worksheet') {
      const ns = r.shuffle([1, 2, 3, 4].slice(0, Math.min(4, c.most))).slice(0, 3), given = r.shuffle(['n', 'p', 't']), names = r.shuffle(c.names), py = [], say3 = [];
      const Iso = c.iso.charAt(0).toUpperCase() + c.iso.slice(1);
      const rows = ns.map(function (n, i) {
        const p = 100 / Math.pow(2, n), t = n * c.T, ts = h15N(t, c.dp), N = { v: n, dp: 0, tol: 0.5 }, P = { v: p, dp: 2 }, A = { v: t, dp: c.dp, tol: c.dp ? null : 0.5 }, hl = n === 1 ? ' half-life' : ' half-lives';
        if (given[i] === 'n') {
          py.push('100 * 0.5 ** ' + n, n + ' * ' + c.T);
          say3.push(names[i] + ': ' + n + hl + (n === 1 ? ' leaves ' : ' leave ') + p + '%, and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(t)) + ' ' + c.unit + '.');
          return [names[i], String(n), P, A];
        }
        if (given[i] === 'p') {
          py.push('math.log2(100 / ' + p + ')', 'earth.decay_age(100 / ' + p + ' - 1, ' + lam + ')');
          say3.push(names[i] + ': ' + tex(h15Halve(100, n, pc)) + ' takes ' + n + hl + ', and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(t)) + ' ' + c.unit + '.');
          return [names[i], N, String(p), A];
        }
        py.push(fx(t, c.dp) + ' / ' + c.T, '100 * earth.fraction_left(' + fx(t, c.dp) + ', ' + c.T + ')');
        say3.push(names[i] + ': ' + tex(m(t) + ' / ' + m(c.T) + ' = ' + n) + hl + ', which ' + (n === 1 ? 'leaves ' : 'leave ') + p + '%.');
        return [names[i], N, P, ts];
      });
      return tb({ prompt: 'A laboratory dates three samples by their ' + c.iso + ', which has a half-life of ' + say(c.T) + '. Fill in the blanks. Every value comes out exactly, so do not round.',
        header: ['Sample', 'Half-lives passed', Iso + ' left (%)', 'Age (' + c.unit + ')'], rows: rows,
        hints: ['One half-life leaves 50%, two leave 25%. Go on halving.', 'The age is the number of half-lives times the length of one.'],
        why: say3.join(' ') + ' The number of half-lives is the step that joins the percent to the age.', meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    const n = r.int(2, Math.min(4, c.most)), gone = 100 - 100 / Math.pow(2, n), s = r.pick(c.samples);
    // the wrong ages: half of the first amount lost in every half-life; the percent decayed taken for the percent left; one eighth left taken for eight half-lives
    const vals = [n, gone / 50, Math.log2(100 / gone), Math.pow(2, n)].map(function (k) { return k * c.T; });
    if (!spread(vals, 0.1)) again();
    return mc(r, { prompt: s + ' has lost ' + gone + '% of the ' + c.iso + ' ' + c.had + '.' + half + 'How old is it?',
      right: say(vals[0]), wrong: vals.slice(1).map(say), hints: ['Find the percent that is left before you count half-lives.', 'How many times must 100% be cut in half to reach that percent?'],
      why: tex('100\\% - ' + gone + '\\% = ' + 100 / Math.pow(2, n) + '\\%') + ' is left. That takes ' + h15Count[n] + ' halvings, and ' + tex(n + ' \\times ' + m(c.T) + ' = ' + m(vals[0])) + ' ' + c.unit + '. The loss is not steady. Each half-life takes half of what is still there, so losing ' + gone + '% takes ' + h15Count[n] + ' half-lives and not ' + gone / 50 + '.',
      meta: { kind: kind } });
  };

  // 13.75 hours after midnight is 1:45 p.m.
  const h15Hour = function (h) { const k = Math.floor(h), q = Math.round((h - k) * 60); return ((k + 11) % 12 + 1) + ':' + (q < 10 ? '0' : '') + q + (k < 12 ? ' a.m.' : ' p.m.'); };
  // Slow wearing away: the scene; distance and time as [lowest, highest, step]; the report; the factor from distance over time as printed to the
  // unit of the report; decimals; the range of rates found in nature; the sum's units; a closing remark
  const h15Worn = [
    { say: function (d, t) { return 'A river has cut its gorge ' + h15N(d) + ' m deep in the last ' + fx(t, 1) + ' million years.'; }, d: [180, 1500, 10], t: [0.9, 8, 0.1], f: 0.001, dp: 2, lo: 0.1, hi: 0.9, unit: 'mm per year', ask: 'Answer in millimeters per year, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 1000) + '\\ \\text{mm}}{' + h15M(t * 1e6) + '\\ \\text{years}}'; }, turn: 'Turn the meters into millimeters, and write the time out in years.', end: 'This is an average. The river cuts most in its floods and very little in between.' },
    { say: function (d, t) { return 'Old maps show that the edge of a sea cliff has moved back ' + d + ' m in ' + t + ' years.'; }, d: [9, 95, 1], t: [45, 150, 5], f: 100, dp: 1, lo: 12, hi: 140, unit: 'cm per year', ask: 'Answer in centimeters per year, to one decimal place.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 100) + '\\ \\text{cm}}{' + t + '\\ \\text{years}}'; }, turn: 'Turn the meters into centimeters first.', end: 'This is an average. A cliff can stand still for years and then lose several meters in one storm.' },
    { say: function (d, t) { return 'A waterfall has worn its way ' + fx(d, 1) + ' km up its valley in the ' + h15N(t) + ' years since the ice melted.'; }, d: [1.5, 9.5, 0.1], t: [9000, 14000, 500], f: 100000, dp: 1, lo: 12, hi: 95, unit: 'cm per year', ask: 'Answer in centimeters per year, to one decimal place.',
      sum: function (d, t) { return '\\dfrac{' + h15M(d * 1e5) + '\\ \\text{cm}}{' + h15M(t) + '\\ \\text{years}}'; }, turn: 'A kilometer is 100,000 centimeters.', end: 'This is an average. The fall jumps back whenever a block of its lip breaks off.' },
    { say: function (d, t) { return 'The soil around an old fence post on a plowed slope has gone down ' + d + ' cm in ' + t + ' years.'; }, d: [4, 26, 1], t: [35, 110, 5], f: 10, dp: 2, lo: 0.5, hi: 6, unit: 'mm per year', ask: 'Answer in millimeters per year, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + d * 10 + '\\ \\text{mm}}{' + t + '\\ \\text{years}}'; }, turn: 'Turn the centimeters into millimeters first.', end: 'New soil forms much more slowly than that, so the field is using its soil up.' },
    { say: function (d, t) { return 'Rain has worn back the face of a marble gravestone by ' + fx(d, 1) + ' mm in ' + t + ' years.'; }, d: [1.2, 5.8, 0.1], t: [90, 210, 5], f: 100, dp: 2, lo: 0.7, hi: 4.5, unit: 'mm per century', ask: 'Answer in millimeters per century, to two decimal places.',
      sum: function (d, t) { return '\\dfrac{' + fx(d, 1) + '\\ \\text{mm}}{' + t + '\\ \\text{years}} \\times 100\\ \\text{years}'; }, turn: 'Find the wear in one year, then in a hundred.', end: 'Rain is slightly acid, and marble dissolves in acid.' }
  ];
  // places that wear away, for the comparison: [what the choice says, distance, its unit in mm, time in years, short name]
  const h15Places = [
    ['A field that lost {d} cm of soil in {t} years', [6, 16, 1], 10, [25, 75, 5], 'field'],
    ['A sea cliff of hard granite that moved back {d} m in {t} years', [3, 9, 1], 1000, [1300, 5200, 100], 'cliff'],
    ['A valley floor that a glacier lowered {d} m in {t} years', [40, 95, 5], 1000, [13000, 42000, 1000], 'valley floor'],
    ['A rocky stream bed that was cut {d} cm deeper in {t} years', [60, 190, 10], 10, [300, 900, 50], 'stream bed']
  ];
  // distances and times that the lesson and the project already use
  const h15Used = function (d, t) { return [[600, 2], [320, 1.6], [36, 90], [24, 80]].some(function (p) { return p[0] === d && p[1] === t; }); };
  G['H15-07'] = function (r) {
    const kind = r.pick(['stream speed', 'erosion rate', 'time needed', 'worksheet', 'fastest']);
    if (kind === 'stream speed') {
      if (r.int(0, 1)) {
        const v0 = r.step(0.25, 1.2, 0.05), L = r.pick([10, 12, 15, 20, 25, 30, 40].filter(function (x) { return x / v0 > 12 && x / v0 < 90; }));
        const t = r.shuffle([0.88, 0.94, 1, 1.05, 1.11]).slice(0, 3).map(function (k) { return Math.round(k * L / v0); });
        t[2] -= (t[0] + t[1] + t[2]) % 3;                             // so that the average is a whole number of seconds
        const mean = (t[0] + t[1] + t[2]) / 3;
        return num({ prompt: 'From a path beside a small creek, students time an orange as it floats ' + L + ' m downstream. It takes ' + t[0] + ' s, ' + t[1] + ' s and ' + t[2] + ' s in three runs. Use the average of the three times. How fast does the water at the surface move? Answer in meters per second, to two decimal places.',
          answer: L / mean, dp: 2, unit: 'm/s', hints: ['Speed is distance divided by time.', 'Add the three times and divide by three before you use them.'],
          why: 'The average time is ' + tex('(' + t.join(' + ') + ')/3 = ' + mean) + ' s, and ' + tex(L + '/' + mean + ' = ' + fx(L / mean, 2)) + ' m/s. The creek as a whole moves more slowly than this, because water drags along its bed and banks.',
          meta: { kind: kind, py: '3 * ' + L + ' / (' + t.join(' + ') + ')' } });
      }
      const start = r.step(6, 10.5, 0.25), h = r.step(2.5, 9.5, 0.25), d = roundTo(h * r.step(1.8, 6.8, 0.1), 1), v = d / h;
      return num({ prompt: 'A drifting buoy reports its position by satellite. It passes a bridge at ' + h15Hour(start) + ' and a ferry landing ' + fx(d, 1) + ' km downstream at ' + h15Hour(start + h) + ' on the same day. How fast did it drift, on average? Answer in kilometers per hour, to two decimal places.',
        answer: v, dp: 2, unit: 'km/h', hints: ['How many hours passed between the two times? Write the minutes as part of an hour.', 'Divide the distance by the hours.'],
        why: 'From ' + h15Hour(start) + ' to ' + h15Hour(start + h) + ' is ' + String(h) + ' hours, and ' + tex(fx(d, 1) + '/' + String(h) + ' = ' + fx(v, 2)) + ' km/h. ' + (v < 4.3 ? 'A person walks faster than that, at about 5 km/h.' : v < 5.8 ? 'That is about as fast as a person walks.' : 'A person walks a little more slowly than that, at about 5 km/h.'),
        meta: { kind: kind, py: fx(d, 1) + ' / (' + Math.round(h * 60) + ' / 60)' } });
    }
    if (kind === 'erosion rate') {
      const w = r.pick(h15Worn), d = r.step.apply(null, w.d), t = r.step.apply(null, w.t), v = d / t * w.f;
      if (v < w.lo || v > w.hi || h15Used(d, t)) again();
      return num({ prompt: w.say(d, t) + ' How fast is that, on average? ' + w.ask, answer: v, dp: w.dp, unit: w.unit, hints: ['An average speed is a distance divided by the time it took.', w.turn],
        why: tex(w.sum(d, t) + ' = ' + fx(v, w.dp)) + ' ' + w.unit + '. ' + w.end, meta: { kind: kind, py: '1 / (' + t + ' / (' + d + ' * ' + w.f + '))' } });
    }
    if (kind === 'time needed') {
      const scene = r.pick(['cliff', 'cliff', 'mud', 'gorge']);
      if (scene === 'cliff') {
        const T = r.pick([40, 50, 60, 80, 90, 100, 120]), v = r.step(0.15, 0.9, 0.05), back = roundTo(v * T, 6), x = r.int(14, 85), t = x / v, thing = r.pick(['A lighthouse', 'A coast road', 'The nearest house']);
        if (back !== Math.round(back) || t < 20 || t > 260 || h15Used(back, T)) again();
        return num({ prompt: 'Old maps show that the edge of a sea cliff has moved back ' + back + ' m in the last ' + T + ' years. ' + thing + ' is now ' + x + ' m from the edge. If the cliff keeps the same average speed, in how many years will the edge get there? Answer to the nearest whole number of years.'.replace('nearest whole number of years', 'nearest whole year'),
          answer: t, dp: 0, unit: 'years', hints: ['First find how far the cliff moves back in one year.', 'Then divide the distance that is left by that speed.'],
          why: 'The edge moves back ' + tex(back + '/' + T + ' = ' + fx(v, 2)) + ' m a year, and ' + tex(x + '/' + fx(v, 2) + ' = ' + fx(t, 0)) + ' years. It is only an average, and one bad storm could bring the edge there much sooner.',
          meta: { kind: kind, py: x + ' * ' + T + ' / ' + back } });
      }
      if (scene === 'mud') {
        const v = r.step(0.4, 1.6, 0.05), x = r.int(8, 90), t = x * 1000 / v / 3600;
        if (t < 2 || t > 40) again();
        return num({ prompt: 'After a storm, muddy water passes a bridge and moves down a river at an average of ' + fx(v, 2) + ' m/s. A town takes its drinking water from the river ' + x + ' km farther down. How many hours pass before the mud arrives there? Answer to one decimal place.',
          answer: t, dp: 1, unit: 'hours', hints: ['Time is distance divided by speed. Use meters for both.', 'That gives seconds. There are 3,600 of them in an hour.'],
          why: tex('\\dfrac{' + h15M(x * 1000) + '\\ \\text{m}}{' + fx(v, 2) + '\\ \\text{m/s}} = ' + h15M(x * 1000 / v)) + ' s, and ' + tex(h15M(x * 1000 / v) + '/3{,}600 = ' + fx(t, 1)) + ' hours. The fastest water, in the middle of the river, brings the first mud a little sooner.',
          meta: { kind: kind, py: x + ' / (' + fx(v, 2) + ' * 3.6)' } });
      }
      const v = r.step(0.1, 0.8, 0.05), x = r.step(220, 1500, 10), t = x / v / 1000;
      if (t < 0.6 || t > 9.5) again();
      return num({ prompt: 'A river deepens its gorge by ' + fx(v, 2) + ' mm a year, on average. The gorge is ' + h15N(x) + ' m deep. How long has the river been cutting it, if the average has not changed? Answer in millions of years, to two decimal places.',
        answer: t, dp: 2, unit: 'million years', hints: ['How many millimeters deep is the gorge?', 'Divide that by the millimeters cut in one year, and write the years as millions.'],
        why: tex('\\dfrac{' + h15M(x * 1000) + '\\ \\text{mm}}{' + fx(v, 2) + '\\ \\text{mm per year}} = ' + h15M(x * 1000 / v)) + ' years, or ' + fx(t, 2) + ' million. A change too slow to see in a lifetime makes a gorge when it goes on long enough.',
        meta: { kind: kind, py: x + ' / (' + fx(v, 2) + ' * 1000)' } });
    }
    if (kind === 'worksheet') {
      const names = ['North Fork', 'East Fork', 'South Fork', 'West Fork'], blank = r.shuffle(['rate', 'rate', 'time', 'depth']), py = [], why = [], all = [];
      const speeds = r.shuffle([0.12, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6]);
      const rows = names.map(function (name, i) {
        // a time that no other river has, for a gorge 100 to 1,600 m deep and of its own depth
        const v = speeds[i], fit = [0.5, 0.8, 1.2, 1.5, 2, 2.4, 2.5, 3, 3.5, 4, 5, 6].filter(function (x) {
          return 1000 * v * x >= 100 && 1000 * v * x <= 1600 && !h15Used(roundTo(1000 * v * x, 6), x) && !all.some(function (a) { return a.t === x || a.d === roundTo(1000 * v * x, 6); });
        });
        if (!fit.length) again();
        const t = r.pick(fit), d = roundTo(1000 * v * t, 6);
        all.push({ v: v, t: t, d: d, name: name });
        if (blank[i] === 'rate') { py.push('(' + d + ' * 1000) / (' + t + ' * 1e6)'); why.push(name + ': ' + tex('\\dfrac{' + h15M(d) + '}{1{,}000 \\times ' + fx(t, 1) + '} = ' + fx(v, 2)) + ' mm per year.'); return [name, h15N(d), fx(t, 1), { v: v, dp: 2 }]; }
        if (blank[i] === 'time') { py.push('(' + d + ' * 1000) / ' + v + ' / 1e6'); why.push(name + ': ' + tex('\\dfrac{' + h15M(d) + '}{1{,}000 \\times ' + fx(v, 2) + '} = ' + fx(t, 1)) + ' million years.'); return [name, h15N(d), { v: t, dp: 1 }, fx(v, 2)]; }
        py.push(v + ' / 1000 * ' + t + ' * 1e6'); why.push(name + ': ' + tex('1{,}000 \\times ' + fx(v, 2) + ' \\times ' + fx(t, 1) + ' = ' + h15M(d)) + ' m.'); return [name, { v: d, dp: 0 }, fx(t, 1), fx(v, 2)];
      });
      const deep = all.reduce(function (a, b) { return b.d > a.d ? b : a; }), fast = all.reduce(function (a, b) { return b.v > a.v ? b : a; });
      return tb({ prompt: 'Four rivers have each cut a gorge. A river that cuts 1 mm a year cuts 1,000 m in a million years. Fill in the blanks. Every value comes out exactly, so do not round.',
        header: ['River', 'Depth of the gorge (m)', 'Time (million years)', 'Average speed of cutting (mm per year)'], rows: rows,
        hints: ['Depth is speed times time. The other two come from the same rule, turned around.', 'With the depth in meters and the time in millions of years, multiply or divide by 1,000 to change the units.'],
        why: why.join(' ') + (deep === fast ? ' ' + deep.name + ' cut fastest and also has the deepest gorge, but a slow river with more time can cut as deep.' : ' ' + deep.name + ' has the deepest gorge, but ' + fast.name + ' cut the fastest.'),
        meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    const D = r.step(500, 1500, 10), T = r.step(2, 9, 0.5), list = r.shuffle(h15Places).slice(0, 3).map(function (p) {
      const d = r.step.apply(null, p[1]), t = r.step.apply(null, p[3]);
      return { text: p[0].replace('{d}', d).replace('{t}', h15N(t)), v: d * p[2] / t, name: p[4] };
    }).concat([{ text: 'A gorge that a river cut ' + h15N(D) + ' m deep in ' + fx(T, 1) + ' million years', v: D / T / 1000, name: 'gorge' }]).sort(function (a, b) { return b.v - a.v; });
    if (list[0].v < 1.4 * list[1].v || list[0].v > 9) again();
    return mc(r, { prompt: 'Rock or soil was carried away from each of these places. Which one wore away fastest, on average?', right: list[0].text, wrong: list.slice(1).map(function (p) { return p.text; }),
      hints: ['A great distance may have taken a very long time. Look at distance and time together.', 'Turn every distance into millimeters and divide it by the number of years.'],
      why: 'In millimeters per year: ' + list.map(function (p) { return 'the ' + p.name + ' ' + tex(sg(p.v, 2)); }).join(', ') + '. The gorge is by far the deepest cut, but it took millions of years.', meta: { kind: kind } });
  };

  // [the scene, amounts as [lowest, highest, step], decimals of the amount, the question, the unit of the answer, true when the amount is carbon]
  const h15Carbon = [
    ['The trees on one hectare of old forest hold {x} tonnes of carbon.', [95, 240, 1], 0, 'If a fire turned all of it into carbon dioxide, how many tonnes of carbon dioxide would that make?', 'tonnes', true],
    ['The coal that a power plant burns in a year holds {x} million tonnes of carbon.', [0.8, 3.6, 0.1], 1, 'How many million tonnes of carbon dioxide does the plant give off?', 'million tonnes', true],
    ['The gasoline that a car burns in a year holds {x} kg of carbon.', [700, 1900, 10], 0, 'How many kilograms of carbon dioxide does the car give off?', 'kg', true],
    ['A city gives off {x} million tonnes of carbon dioxide in a year.', [4.5, 48, 0.1], 1, 'How many million tonnes of carbon does that gas hold?', 'million tonnes', false],
    ['A cement plant gives off {x} thousand tonnes of carbon dioxide in a year.', [350, 1450, 10], 0, 'How many thousand tonnes of carbon does that gas hold?', 'thousand tonnes', false],
    ['A quiet volcano gives off {x} tonnes of carbon dioxide in a day.', [400, 6000, 50], 0, 'How many tonnes of carbon does that gas hold?', 'tonnes', false]
  ];
  const h15Pairs = [['A steel company', 'A cement company', 'company'], ['An airline', 'A shipping line', 'business'], ['A port city', 'A mountain city', 'city'], ['An island nation', 'Its neighbor on the mainland', 'nation']];
  G['H15-10'] = function (r) {
    const kind = r.pick(['convert', 'share that stayed', 'rise in the air', 'budget', 'who emits more']);
    const rule = ' Use 44 tonnes of carbon dioxide for every 12 tonnes of carbon. ';
    if (kind === 'convert') {
      const s = r.pick(h15Carbon), x = r.step.apply(null, s[1]), y = s[5] ? x * 44 / 12 : x * 12 / 44, out = y >= 1000 ? h15M(10 * roundTo(y / 10, 0)) : sg(y, 3);
      return num({ prompt: s[0].replace('{x}', h15N(x, s[2])) + (s[4] === 'kg' ? ' Use 44 kg of carbon dioxide for every 12 kg of carbon. ' : rule) + s[3] + ' Answer to three significant figures.',
        answer: y, sf: 3, unit: s[4], hints: ['Which weighs more, some carbon or the carbon dioxide that it makes?', s[5] ? 'Every 12 parts of carbon make 44 parts of carbon dioxide.' : 'Only 12 parts in every 44 of carbon dioxide are carbon.'],
        why: tex(h15M(x, s[2]) + ' \\times \\dfrac{' + (s[5] ? '44}{12' : '12}{44') + '} = ' + out) + ' ' + s[4] + (s[5] ? '. The gas weighs more than the carbon did, because every carbon atom takes on two oxygen atoms from the air.' : '. The rest of the mass is oxygen.'),
        meta: { kind: kind, py: s[5] ? x + ' * (12 + 2 * 16) / 12' : x + ' - ' + x + ' * 32 / 44' } });
    }
    const E = r.step(36, 44, 0.1), p = r.step(1.6, 3.3, 0.1);          // billion tonnes of carbon dioxide emitted in a year, and the rise in ppm
    if (kind === 'share that stayed') {
      const how = r.pick(['gas', 'carbon', 'mixed']), C = roundTo(E * 12 / 44, 1), s = how === 'gas' ? 100 * 7.8 * p / E : how === 'carbon' ? 100 * 2.12 * p / C : 100 * 2.12 * 44 / 12 * p / E;
      if (s < 32 || s > 68 || (E === 39.6 && p === 2.3) || (E === 41 && p === 2.5)) again();      // the two pairs of the lesson
      const start = 'Suppose that in one year people put ' + (how === 'carbon' ? fx(C, 1) + ' billion tonnes of carbon' : fx(E, 1) + ' billion tonnes of carbon dioxide') + ' into the air' + (how === 'carbon' ? ' as carbon dioxide' : '') + ', and the amount in the air goes up by ' + fx(p, 1) + ' ppm. ';
      const fact = how === 'gas' ? 'Each ppm of carbon dioxide in the air weighs 7.8 billion tonnes. ' : 'Each ppm of carbon dioxide in the air holds 2.12 billion tonnes of carbon' + (how === 'mixed' ? ', and 12 tonnes of carbon make 44 tonnes of carbon dioxide. ' : '. ');
      const up = how === 'gas' ? 7.8 * p : how === 'carbon' ? 2.12 * p : 2.12 * 44 / 12 * p, sum = how === 'gas' ? fx(p, 1) + ' \\times 7.8' : how === 'carbon' ? fx(p, 1) + ' \\times 2.12' : fx(p, 1) + ' \\times 2.12 \\times \\dfrac{44}{12}';
      return num({ prompt: start + fact + 'What percent of that year\'s emissions stayed in the air? Answer to the nearest whole percent.', answer: s, dp: 0, tol: 1, unit: '%',
        hints: ['First turn the rise in ppm into billions of tonnes.', how === 'mixed' ? 'Carbon must be compared with carbon, or carbon dioxide with carbon dioxide. Convert one of the two.' : 'Then divide what the air gained by what was emitted.'],
        why: 'The air gained ' + tex(sum + ' = ' + roundTo(up, 3)) + ' billion tonnes' + (how === 'mixed' ? ' of carbon dioxide' : '') + ', and ' + tex(roundTo(up, 3) + '/' + fx(how === 'carbon' ? C : E, 1) + ' = ' + fx(s, 0) + '\\%') + '. ' +
          (s > 55 ? 'That is more than usual: the land and the sea took up less than half.' : s < 42 ? 'That is less than usual: the land and the sea took up well over half.' : 'Plants, soils and the sea took up the rest. The measured average for 2016 to 2025 was about 48%.'),
        meta: { kind: kind, py: how === 'gas' ? '100 * ' + fx(p, 1) + ' / (' + fx(E, 1) + ' / 7.8)' : how === 'carbon' ? '100 * ' + fx(p, 1) + ' / (' + fx(C, 1) + ' / 2.12)' : '100 * ' + fx(p, 1) + ' * 2.12 / (' + fx(E, 1) + ' * 12 / 44)' } });
    }
    if (kind === 'rise in the air') {
      const e = r.step(14, 44, 0.5), s = r.int(40, 56), stay = roundTo(e * s / 100, 3), up = stay / 7.8;
      return num({ prompt: 'Suppose that in some year people put ' + fx(e, 1) + ' billion tonnes of carbon dioxide into the air and that ' + s + '% of it stays there. Each ppm of carbon dioxide in the air weighs 7.8 billion tonnes. By how many ppm does the amount in the air go up that year? Answer to two decimal places.',
        answer: up, dp: 2, tol: 0.01, unit: 'ppm', hints: ['How many billion tonnes stay in the air?', 'Divide that by the weight of one ppm.'],
        why: tex(fx(e, 1) + ' \\times ' + fx(s / 100, 2) + ' = ' + stay) + ' billion tonnes stay, and ' + tex(stay + '/7.8 = ' + fx(up, 2)) + ' ppm. ' + (e < 33 ? 'People emitted this little some decades ago, and the amount in the air went up then too, only more slowly than today.' : 'While part of every year\'s emissions stays, the amount in the air goes on rising, even in a year when emissions fall a little.'),
        meta: { kind: kind, py: fx(e, 1) + ' / 7.8 - ' + fx(e, 1) + ' * ' + (100 - s) + ' / 780' } });
    }
    if (kind === 'budget') {
      const py = [], why = [], shares = [], rises = [1.6, 1.7, 1.8, 1.9, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3.1, 3.2];
      const rows = ['First', 'Second'].map(function (name) {
        // a rise that gives the same share, in whole percent, with the mass rounded or not, and a share unlike that of the other year
        const C = r.step(9.8, 12, 0.1), fit = rises.filter(function (x) {
          const s = 212 * x / C, s2 = 100 * roundTo(2.12 * x, 1) / C;
          return s > 32 && s < 66 && roundTo(s, 0) === roundTo(s2, 0) && Math.abs(s - Math.floor(s) - 0.5) > 0.1 && !shares.some(function (o) { return Math.abs(o - s) < 5; });
        });
        if (!fit.length) again();
        const q = r.pick(fit), up = 2.12 * q, s = 100 * up / C;
        shares.push(s); py.push('2.12 * ' + q, C + ' - 2.12 * ' + q, '100 / (' + C + ' / 2.12 / ' + q + ')');
        why.push(name + ' year: ' + tex('2.12 \\times ' + fx(q, 1) + ' = ' + fx(up, 1)) + ' stayed, ' + tex(fx(C, 1) + ' - ' + fx(up, 1) + ' = ' + fx(C - roundTo(up, 1), 1)) + ' was taken up, and ' + tex(fx(up, 1) + '/' + fx(C, 1) + ' = ' + fx(s, 0) + '\\%') + '.');
        return [name, fx(C, 1), fx(q, 1), { v: up, dp: 1 }, { v: C - up, dp: 1 }, { v: s, dp: 0, tol: 0.5 }];
      });
      return tb({ prompt: 'The table follows the carbon that people put into the air in two invented years. Each ppm of carbon dioxide in the air holds 2.12 billion tonnes of carbon. What does not stay in the air is taken up by the land and the sea. Fill in the blanks, with masses of carbon to one decimal place and shares to the nearest whole percent.',
        header: ['Year', 'Emitted (billion tonnes)', 'Rise in the air (ppm)', 'Stayed in the air (billion tonnes)', 'Taken up (billion tonnes)', 'Share that stayed (%)'], rows: rows,
        hints: ['The rise in ppm times 2.12 gives the carbon that stayed.', 'Whatever did not stay was taken up, and the share is what stayed divided by what was emitted.'],
        why: why.join(' ') + ' The share swings from year to year because the land takes up more carbon in some years than in others.', meta: { kind: kind, py: '[' + py.join(', ') + ']' } });
    }
    // one report counts carbon and the other carbon dioxide; the wrong answers compare the printed numbers, convert the wrong way, or give the difference in carbon
    const w = r.pick(h15Pairs), c = r.step(2.2, 9.5, 0.1), a = c * 44 / 12, g = roundTo(a * r.pick([0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 1.2, 1.3, 1.4, 1.5]), 1), d = Math.abs(a - g), first = a > g;
    const low = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); }, the = function (s) { return s.replace(/^(An?|The) /, 'The '); };
    const line = function (who, x) { return the(who) + ', by about ' + fx(x, 1) + ' million tonnes of carbon dioxide'; };
    if (!spread([d, d * 12 / 44, g - c, g - c * 12 / 44], 0.12) || d * 12 / 44 < 0.3) again();
    return mc(r, { prompt: w[0] + ' reports that it gives off ' + fx(c, 1) + ' million tonnes of carbon a year. ' + w[1] + ' reports ' + fx(g, 1) + ' million tonnes of carbon dioxide a year.' + rule + 'Which ' + w[2] + ' gives off more carbon dioxide, and by how much?',
      right: line(first ? w[0] : w[1], d), wrong: [line(first ? w[0] : w[1], d * 12 / 44), line(w[1], g - c), line(w[1], g - c * 12 / 44)],
      hints: ['The two reports do not count the same thing.', 'Turn the carbon into carbon dioxide, which weighs more, and then subtract.'],
      why: 'The carbon in the first report makes ' + tex(fx(c, 1) + ' \\times 44/12 = ' + fx(a, 1)) + ' million tonnes of carbon dioxide, and the difference is ' + tex(first ? fx(a, 1) + ' - ' + fx(g, 1) + ' = ' + fx(d, 1) : fx(g, 1) + ' - ' + fx(a, 1) + ' = ' + fx(d, 1)) + '. Subtracting the two printed numbers would set carbon against carbon dioxide.',
      meta: { kind: kind } });
  };
