(function (root) {
  'use strict';

  /* Nursing Learning Foundation: randomized dosage-calculation practice (course N7).
     Every answer is computed in code, and every order, label and patient is invented for calculation practice;
     no number here is a clinical reference. ToEGen.make('N7-04', seed) returns an item in the shape graded by
     ToEChecker.grade. A generator may attach non-enumerable test metadata as `$m`; make() hides it as `item.meta`. */

  const G = {};                                   // lesson id -> generator(r) -> item
  const RETRY = { retry: true };
  function again() { throw RETRY; }               // reject this draw; make() redraws

  // ---------- seeded random numbers ----------
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeR(seed) {
    const rand = mulberry32(Math.imul((seed >>> 0) ^ 0x5bd1e995, 0x9E3779B1));
    rand(); rand();
    const r = {
      rand: rand,
      int: function (a, b) { return a + Math.floor(rand() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(rand() * arr.length)]; },
      shuffle: function (arr) {
        const o = arr.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; }
        return o;
      },
    };
    return r;
  }
  function make(key, seed) {
    const gen = G[key];
    if (!gen) throw new Error('No generator for ' + key);
    if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 4294967296);
    const r = makeR(seed);
    let item = null;
    for (let tries = 0; tries < 500 && !item; tries++) {
      try { item = gen(r); } catch (e) { if (e !== RETRY) throw e; }
    }
    if (!item) throw new Error('Generator ' + key + ' kept rejecting its draws');
    const meta = item.$m;
    delete item.$m;
    // thousands separators inside math need braces, or TeX spaces them like a list: 2{,}200
    const fix = function (s) { return typeof s === 'string' ? s.replace(/\$[^$]+\$/g, function (seg) { return seg.replace(/(\d),(?=\d{3}(?!\d))/g, '$1{,}'); }) : s; };
    item.prompt = fix(item.prompt); item.solution = fix(item.solution);
    if (item.hints) item.hints = item.hints.map(fix);
    if (item.choices) item.choices = item.choices.map(fix);
    item.gen = key;
    item.seed = seed;
    if (meta !== undefined) Object.defineProperty(item, 'meta', { value: meta, enumerable: false });
    return item;
  }

  // ---------- number helpers ----------
  const halfUlp = function (dp) { return dp === 0 ? '0.5' : '0.' + '0'.repeat(dp) + '5'; };
  function rnd(x, dp) {                           // round half away from zero, rejecting near-ties so the rounding is unambiguous
    const f = Math.pow(10, dp), y = Math.abs(x) * f, frac = y - Math.floor(y);
    if (Math.abs(frac - 0.5) < 1e-7) again();
    return Math.sign(x) * Math.round(y) / f;
  }
  function num(x, dp) {                           // plain number text: at most dp decimals, no trailing zeros
    const s = (dp === undefined ? x : Number(x.toFixed(dp))).toString();
    return /e/.test(s) ? x.toFixed(dp || 6) : s;
  }
  function grp(x, dp) {                           // display with thousands separators
    const s = num(x, dp), p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
  }
  const t = function (x, unit, dp) { return grp(x, dp) + '\\ \\text{' + unit + '}'; };   // TeX quantity
  const DRUGS = ['Drug A', 'Drug B', 'Drug C', 'Drug D', 'Drug F', 'Drug G', 'Drug H', 'Drug K', 'Drug M', 'Drug P', 'Drug R', 'Drug T'];
  const PRACTICE = ' (an invented practice order)';
  const ROUND = { 0: 'Round to the nearest whole number.', 1: 'Round to the nearest tenth.', 2: 'Round to the nearest hundredth.' };
  function mc(prompt, options, right, hints, solution) {        // options: list of texts; right: index into options
    const order = options.map(function (_, i) { return i; });
    return { type: 'mc', prompt: prompt, choices: order.map(function (i) { return options[i]; }), answer: right, hints: hints, solution: solution };
  }

  // ---------- N7-01 systems of measurement and conversions ----------
  G['N7-01'] = function (r) {
    const kind = r.pick(['mg-mcg', 'mcg-mg', 'g-mg', 'mg-g', 'L-mL', 'mL-L', 'lb-kg', 'kg-lb', 'tsp', 'tbsp', 'oz']);
    if (kind === 'mg-mcg') {
      const x = r.pick([0.025, 0.05, 0.1, 0.125, 0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2.5]), a = rnd(x * 1000, 0);
      return { type: 'num', unit: 'mcg', tol: halfUlp(0), prompt: 'Convert ' + num(x) + ' mg to micrograms (mcg).', answer: num(a),
        hints: ['$1\\ \\text{mg} = 1000\\ \\text{mcg}$. Going to a smaller unit gives a larger number.', 'Multiply by 1000 (move the decimal point three places to the right).'],
        solution: '$' + t(x, 'mg') + ' \\times \\dfrac{1000\\ \\text{mcg}}{1\\ \\text{mg}} = ' + t(a, 'mcg') + '$.', $m: { kind: kind } };
    }
    if (kind === 'mcg-mg') {
      const x = r.pick([50, 62.5, 75, 100, 125, 150, 200, 250, 300, 500, 750]), a = x / 1000;
      return { type: 'num', unit: 'mg', tol: halfUlp(4), prompt: 'Convert ' + num(x) + ' mcg to milligrams (mg).', answer: num(a, 4),
        hints: ['$1000\\ \\text{mcg} = 1\\ \\text{mg}$. Going to a larger unit gives a smaller number.', 'Divide by 1000 (move the decimal point three places to the left), and keep the leading zero.'],
        solution: '$' + t(x, 'mcg') + ' \\times \\dfrac{1\\ \\text{mg}}{1000\\ \\text{mcg}} = ' + t(a, 'mg', 4) + '$. Write a leading zero before a decimal point (0.125, never .125).', $m: { kind: kind } };
    }
    if (kind === 'g-mg') {
      const x = r.pick([0.1, 0.25, 0.3, 0.5, 0.6, 1, 1.2, 1.5, 2, 2.5]), a = rnd(x * 1000, 0);
      return { type: 'num', unit: 'mg', tol: halfUlp(0), prompt: 'Convert ' + num(x) + ' g to milligrams (mg).', answer: num(a),
        hints: ['$1\\ \\text{g} = 1000\\ \\text{mg}$.', 'Multiply by 1000.'],
        solution: '$' + t(x, 'g') + ' \\times \\dfrac{1000\\ \\text{mg}}{1\\ \\text{g}} = ' + t(a, 'mg') + '$.', $m: { kind: kind } };
    }
    if (kind === 'mg-g') {
      const x = r.pick([125, 250, 300, 400, 500, 750, 1250, 1500, 2000]), a = x / 1000;
      return { type: 'num', unit: 'g', tol: halfUlp(3), prompt: 'Convert ' + grp(x) + ' mg to grams (g).', answer: num(a, 3),
        hints: ['$1000\\ \\text{mg} = 1\\ \\text{g}$.', 'Divide by 1000.'],
        solution: '$' + t(x, 'mg') + ' \\times \\dfrac{1\\ \\text{g}}{1000\\ \\text{mg}} = ' + t(a, 'g', 3) + '$.', $m: { kind: kind } };
    }
    if (kind === 'L-mL') {
      const x = r.pick([0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3]), a = rnd(x * 1000, 0);
      return { type: 'num', unit: 'mL', tol: halfUlp(0), prompt: 'Convert ' + num(x) + ' L to milliliters (mL).', answer: num(a),
        hints: ['$1\\ \\text{L} = 1000\\ \\text{mL}$.', 'Multiply by 1000.'],
        solution: '$' + t(x, 'L') + ' \\times \\dfrac{1000\\ \\text{mL}}{1\\ \\text{L}} = ' + t(a, 'mL') + '$.', $m: { kind: kind } };
    }
    if (kind === 'mL-L') {
      const x = r.pick([250, 400, 500, 750, 1200, 1500, 1800, 2400]), a = x / 1000;
      return { type: 'num', unit: 'L', tol: halfUlp(2), prompt: 'Convert ' + grp(x) + ' mL to liters (L).', answer: num(a, 2),
        hints: ['$1000\\ \\text{mL} = 1\\ \\text{L}$.', 'Divide by 1000.'],
        solution: '$' + t(x, 'mL') + ' \\times \\dfrac{1\\ \\text{L}}{1000\\ \\text{mL}} = ' + t(a, 'L', 2) + '$.', $m: { kind: kind } };
    }
    if (kind === 'lb-kg') {
      const x = r.int(18, 260), a = rnd(x / 2.2, 1);
      return { type: 'num', unit: 'kg', tol: halfUlp(1), prompt: 'A client weighs ' + x + ' lb. What is the weight in kilograms? Use $1\\ \\text{kg} = 2.2\\ \\text{lb}$. ' + ROUND[1], answer: num(a, 1),
        hints: ['Kilograms are larger than pounds, so the number gets smaller: divide by 2.2.', '$' + x + ' \\div 2.2$, then round to one decimal place.'],
        solution: '$' + t(x, 'lb') + ' \\times \\dfrac{1\\ \\text{kg}}{2.2\\ \\text{lb}} = ' + num(x / 2.2, 3) + '\\ \\text{kg} \\approx ' + t(a, 'kg', 1) + '$.', $m: { kind: kind } };
    }
    if (kind === 'kg-lb') {
      const x = rnd(r.int(30, 1200) / 10, 1), a = rnd(x * 2.2, 1);
      return { type: 'num', unit: 'lb', tol: halfUlp(1), prompt: 'A child weighs ' + num(x, 1) + ' kg. What is the weight in pounds? Use $1\\ \\text{kg} = 2.2\\ \\text{lb}$. ' + ROUND[1], answer: num(a, 1),
        hints: ['Pounds are smaller than kilograms, so the number gets larger: multiply by 2.2.', '$' + num(x, 1) + ' \\times 2.2$.'],
        solution: '$' + t(x, 'kg', 1) + ' \\times \\dfrac{2.2\\ \\text{lb}}{1\\ \\text{kg}} = ' + t(a, 'lb', 1) + '$.', $m: { kind: kind } };
    }
    const H = { tsp: [5, 'teaspoon', 'teaspoons', 'tsp'], tbsp: [15, 'tablespoon', 'tablespoons', 'tbsp'], oz: [30, 'fluid ounce', 'fluid ounces', 'oz'] }[kind];
    const x = kind === 'oz' ? r.pick([2, 3, 4, 6, 8, 10, 12]) : r.pick([0.5, 1, 1.5, 2, 3]), a = rnd(x * H[0], 1);
    return { type: 'num', unit: 'mL', tol: halfUlp(1), prompt: 'Convert ' + num(x) + ' ' + (x === 1 ? H[1] : H[2]) + ' to milliliters. Use $1\\ \\text{' + H[3] + '} = ' + H[0] + '\\ \\text{mL}$.', answer: num(a, 1),
      hints: ['Each ' + H[1] + ' is ' + H[0] + ' mL.', 'Multiply the number of ' + H[2] + ' by ' + H[0] + '.'],
      solution: '$' + num(x) + '\\ \\text{' + H[3] + '} \\times \\dfrac{' + H[0] + '\\ \\text{mL}}{1\\ \\text{' + H[3] + '}} = ' + t(a, 'mL', 1) + '$. Always measure liquid doses with a marked metric device (an oral syringe or a dosing cup), not a kitchen spoon.', $m: { kind: kind } };
  };

  // ---------- N7-02 dimensional analysis ----------
  G['N7-02'] = function (r) {
    const kind = r.pick(['g-mcg', 'height', 'temp-f', 'temp-c', 'per-day', 'mL-min']);
    if (kind === 'g-mcg') {
      const x = r.pick([0.002, 0.004, 0.005, 0.0125, 0.025, 0.05]), a = rnd(x * 1e6, 0);
      return { type: 'num', unit: 'mcg', tol: halfUlp(0), prompt: 'Convert ' + num(x, 4) + ' g to micrograms (mcg) in one chain of conversion factors.', answer: num(a),
        hints: ['Go from grams to milligrams, then from milligrams to micrograms.', '$1\\ \\text{g} = 1000\\ \\text{mg}$ and $1\\ \\text{mg} = 1000\\ \\text{mcg}$, so multiply by $1000 \\times 1000$.'],
        solution: '$' + t(x, 'g', 4) + ' \\times \\dfrac{1000\\ \\text{mg}}{1\\ \\text{g}} \\times \\dfrac{1000\\ \\text{mcg}}{1\\ \\text{mg}} = ' + t(a, 'mcg') + '$. The grams and milligrams cancel, leaving micrograms.', $m: { kind: kind } };
    }
    if (kind === 'height') {
      const x = r.int(48, 78), a = rnd(x * 2.54, 1);
      return { type: 'num', unit: 'cm', tol: halfUlp(1), prompt: 'A client is ' + Math.floor(x / 12) + ' feet ' + (x % 12) + ' inches tall. What is the height in centimeters? Use $1\\ \\text{in} = 2.54\\ \\text{cm}$ and $1\\ \\text{ft} = 12\\ \\text{in}$. ' + ROUND[1], answer: num(a, 1),
        hints: ['First convert the whole height to inches.', 'Then multiply the inches by 2.54.'],
        solution: 'Height in inches: $' + Math.floor(x / 12) + ' \\times 12 + ' + (x % 12) + ' = ' + x + '$ in. Then $' + t(x, 'in') + ' \\times \\dfrac{2.54\\ \\text{cm}}{1\\ \\text{in}} = ' + num(x * 2.54, 2) + '\\ \\text{cm} \\approx ' + t(a, 'cm', 1) + '$.', $m: { kind: kind } };
    }
    if (kind === 'temp-f') {
      const f = rnd(r.int(950, 1050) / 10, 1), a = rnd((f - 32) * 5 / 9, 1);
      return { type: 'num', unit: '°C', tol: halfUlp(1), prompt: 'A temperature is recorded as ' + num(f, 1) + ' °F. What is it in degrees Celsius? Use $C = (F - 32) \\times \\tfrac{5}{9}$. ' + ROUND[1], answer: num(a, 1),
        hints: ['Subtract 32 first, then multiply by 5/9.', '$(' + num(f, 1) + ' - 32) \\times 5 \\div 9$.'],
        solution: '$C = (' + num(f, 1) + ' - 32) \\times \\tfrac{5}{9} = ' + num(f - 32, 1) + ' \\times \\tfrac{5}{9} = ' + num((f - 32) * 5 / 9, 3) + ' \\approx ' + num(a, 1) + '$ °C.', $m: { kind: kind } };
    }
    if (kind === 'temp-c') {
      const c = rnd(r.int(355, 410) / 10, 1), a = rnd(c * 9 / 5 + 32, 1);
      return { type: 'num', unit: '°F', tol: halfUlp(1), prompt: 'A temperature is recorded as ' + num(c, 1) + ' °C. What is it in degrees Fahrenheit? Use $F = C \\times \\tfrac{9}{5} + 32$. ' + ROUND[1], answer: num(a, 1),
        hints: ['Multiply by 9/5 first, then add 32.', '$' + num(c, 1) + ' \\times 9 \\div 5 + 32$.'],
        solution: '$F = ' + num(c, 1) + ' \\times \\tfrac{9}{5} + 32 = ' + num(c * 9 / 5, 3) + ' + 32 \\approx ' + num(a, 1) + '$ °F.', $m: { kind: kind } };
    }
    if (kind === 'per-day') {
      const dose = r.pick([125, 200, 250, 300, 400, 500, 600]), every = r.pick([4, 6, 8, 12]), n = 24 / every, a = dose * n;
      return { type: 'num', unit: 'mg', tol: halfUlp(0), prompt: r.pick(DRUGS) + ' ' + dose + ' mg by mouth every ' + every + ' hours is ordered' + PRACTICE + '. How many milligrams does the client receive in 24 hours?', answer: num(a),
        hints: ['How many doses fit in 24 hours at one dose every ' + every + ' hours?', '$24 \\div ' + every + ' = ' + n + '$ doses, each ' + dose + ' mg.'],
        solution: '$\\dfrac{' + dose + '\\ \\text{mg}}{1\\ \\text{dose}} \\times \\dfrac{1\\ \\text{dose}}{' + every + '\\ \\text{h}} \\times \\dfrac{24\\ \\text{h}}{1\\ \\text{day}} = ' + t(a, 'mg') + '$ per day.', $m: { kind: kind } };
    }
    const mlmin = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4]), a = rnd(mlmin * 60, 0);
    return { type: 'num', unit: 'mL/h', tol: halfUlp(0), prompt: 'A drain collects ' + num(mlmin) + ' mL per minute. At that rate, how many milliliters does it collect per hour?', answer: num(a),
      hints: ['There are 60 minutes in an hour.', 'Multiply the per-minute amount by 60.'],
      solution: '$\\dfrac{' + num(mlmin) + '\\ \\text{mL}}{1\\ \\text{min}} \\times \\dfrac{60\\ \\text{min}}{1\\ \\text{h}} = ' + t(a, 'mL/h') + '$.', $m: { kind: kind } };
  };

  // ---------- N7-03 reading orders and labels ----------
  G['N7-03'] = function (r) {
    const kind = r.pick(['missing', 'notation', 'concentration']);
    const drug = r.pick(DRUGS);
    if (kind === 'missing') {
      const dose = r.pick(['250 mg', '0.5 mg', '20 mg', '1 g', '75 mcg']), route = r.pick(['by mouth', 'intravenously', 'subcutaneously']), freq = r.pick(['every 6 hours', 'once daily', 'every 12 hours', 'at bedtime']);
      const parts = { name: drug, dose: dose, route: route, freq: freq };
      const miss = r.pick(['name', 'dose', 'route', 'freq']);
      const text = ['name', 'dose', 'route', 'freq'].filter(function (k) { return k !== miss; }).map(function (k) { return parts[k]; }).join(' ');
      const labels = { name: 'The name of the medication', dose: 'The dose', route: 'The route', freq: 'The frequency or time' };
      const opts = r.shuffle(['name', 'dose', 'route', 'freq']);
      return mc('A practice order reads: "' + text.charAt(0).toUpperCase() + text.slice(1) + '." Which required part of a complete medication order is missing?',
        opts.map(function (k) { return labels[k]; }), opts.indexOf(miss),
        ['A complete order names the medication and gives the dose, the route and the frequency or time (with the date, time and prescriber\'s signature on the record).', 'Look for each of the four parts in the order as written.'],
        'The order has ' + ['name', 'dose', 'route', 'freq'].filter(function (k) { return k !== miss; }).map(function (k) { return labels[k].toLowerCase(); }).join(', ') + ', but not ' + labels[miss].toLowerCase() + '. The nurse clarifies an incomplete order with the prescriber before giving the medication.');
    }
    if (kind === 'notation') {
      const v = r.pick([['0.5', '.5', '0.50'], ['0.25', '.25', '0.250'], ['5', '5.0', '5.00'], ['2', '2.0', '2.00']]);
      const okText = drug + ' ' + v[0] + ' mg';
      const bad = r.shuffle([drug + ' ' + v[1] + ' mg', drug + ' ' + v[2] + ' mg', drug + ' 10 U']).slice(0, 3);
      const opts = r.shuffle([okText].concat(bad));
      return mc('Which dose is written in the safe, standard way?', opts, opts.indexOf(okText),
        ['Error-prone notations include a missing leading zero, a trailing zero and "U" for units.', 'A decimal below 1 needs a zero in front of the point; a whole number never gets a zero after the point.'],
        '"' + okText + '" is written safely. A missing leading zero (.5) can be misread as 5, a trailing zero (5.0) can be misread as 50, and "U" can be misread as 0 or 4, so the word "units" is written out.');
    }
    const mgper = r.pick([[125, 5], [250, 5], [100, 5], [200, 5], [40, 1], [80, 1], [500, 10], [160, 5]]), a = mgper[0] / mgper[1];
    return { type: 'num', unit: 'mg/mL', tol: halfUlp(1), prompt: 'A practice label reads "' + drug + ' oral suspension, ' + mgper[0] + ' mg per ' + mgper[1] + ' mL." What is the concentration in milligrams per milliliter?', answer: num(a, 1),
      hints: ['Concentration is the amount of drug divided by the volume that holds it.', 'Divide ' + mgper[0] + ' mg by ' + mgper[1] + ' mL.'],
      solution: '$\\dfrac{' + mgper[0] + '\\ \\text{mg}}{' + mgper[1] + '\\ \\text{mL}} = ' + num(a, 1) + '\\ \\text{mg/mL}$.', $m: { kind: kind } };
  };

  // ---------- N7-04 oral doses ----------
  G['N7-04'] = function (r) {
    const kind = r.pick(['tab', 'tab', 'liquid', 'liquid', 'mcg-tab']);
    const drug = r.pick(DRUGS);
    if (kind === 'tab') {
      const have = r.pick([5, 10, 12.5, 20, 25, 40, 50, 100, 250, 500]), m = r.pick([0.5, 1, 1.5, 2, 2.5, 3]), want = have * m;
      if (Math.round(want * 10) !== want * 10) again();   // orders are written with at most one decimal place
      return { type: 'num', unit: 'tablets', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + num(want) + ' mg by mouth' + PRACTICE + '. The tablets on hand are ' + num(have) + ' mg each (scored). How many tablets should the nurse give?', answer: num(m, 1),
        hints: ['Use desired over have: $\\dfrac{D}{H} \\times Q$.', '$\\dfrac{' + num(want) + '\\ \\text{mg}}{' + num(have) + '\\ \\text{mg}} \\times 1$ tablet.'],
        solution: '$' + t(want, 'mg') + ' \\times \\dfrac{1\\ \\text{tablet}}{' + t(have, 'mg') + '} = ' + num(m, 1) + '$ tablets. ' + (m % 1 ? 'A half tablet is acceptable only because the tablet is scored.' : 'Check: the answer is a reasonable number of tablets.'), $m: { kind: kind, m: m } };
    }
    if (kind === 'mcg-tab') {
      const have = r.pick([25, 50, 62.5, 75, 100, 125]), m = r.pick([0.5, 1, 2, 3]), want = have * m / 1000;
      return { type: 'num', unit: 'tablets', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + num(want, 4) + ' mg by mouth daily' + PRACTICE + '. The tablets on hand are ' + num(have) + ' mcg each (scored). How many tablets should the nurse give?', answer: num(m, 1),
        hints: ['Convert so both amounts are in the same unit first.', num(want, 4) + ' mg is $' + num(want, 4) + ' \\times 1000 = ' + num(want * 1000) + '$ mcg.'],
        solution: '$' + t(want, 'mg', 4) + ' \\times \\dfrac{1000\\ \\text{mcg}}{1\\ \\text{mg}} \\times \\dfrac{1\\ \\text{tablet}}{' + t(have, 'mcg') + '} = ' + num(m, 1) + '$ tablet' + (m === 1 ? '' : 's') + '.', $m: { kind: kind, m: m } };
    }
    const conc = r.pick([[125, 5], [250, 5], [100, 5], [200, 5], [40, 5], [10, 1], [20, 5], [80, 15]]);
    const want = r.pick([50, 75, 100, 150, 175, 200, 250, 300, 350, 375, 400, 500]);
    const v = want / conc[0] * conc[1];
    if (v < 1 || v > 30) again();
    const a = rnd(v, 1);
    return { type: 'num', unit: 'mL', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + want + ' mg by mouth' + PRACTICE + '. The label reads ' + conc[0] + ' mg per ' + conc[1] + ' mL. How many milliliters should the nurse give? ' + ROUND[1], answer: num(a, 1),
      hints: ['$\\dfrac{D}{H} \\times Q$, where $Q$ is the volume that holds the label amount.', '$\\dfrac{' + want + '\\ \\text{mg}}{' + conc[0] + '\\ \\text{mg}} \\times ' + conc[1] + '\\ \\text{mL}$.'],
      solution: '$' + t(want, 'mg') + ' \\times \\dfrac{' + conc[1] + '\\ \\text{mL}}{' + t(conc[0], 'mg') + '} = ' + num(v, 3) + '\\ \\text{mL} \\approx ' + t(a, 'mL', 1) + '$. Measure it with an oral syringe.', $m: { kind: kind } };
  };

  // ---------- N7-05 injectable doses and syringes ----------
  G['N7-05'] = function (r) {
    const kind = r.pick(['mgml', 'mgml', 'units', 'syringe']);
    const drug = r.pick(DRUGS);
    if (kind === 'syringe') {
      const vol = r.pick([0.15, 0.25, 0.35, 0.45, 0.6, 0.8, 1.4, 2.2, 2.6, 4.2, 7.5]);
      const best = vol <= 1 ? '1-mL syringe' : vol <= 3 ? '3-mL syringe' : vol <= 5 ? '5-mL syringe' : '10-mL syringe';
      const opts = ['1-mL syringe', '3-mL syringe', '5-mL syringe', '10-mL syringe'];
      return mc('The nurse must draw up ' + num(vol, 2) + ' mL of a medication for injection. Which syringe gives the most accurate measurement?', opts, opts.indexOf(best),
        ['Choose the smallest syringe that holds the whole volume.', 'Smaller syringes have finer markings (a 1-mL syringe is marked in hundredths).'],
        'The ' + best + ' is the smallest that holds ' + num(vol, 2) + ' mL, so its markings are the finest that will work. ' + (vol < 1 ? 'Volumes under 1 mL are measured in a 1-mL syringe, marked in hundredths.' : ''));
    }
    if (kind === 'units') {
      const conc = r.pick([1000, 2500, 5000, 10000]), want = r.pick([500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 7500]), v = want / conc;
      if (v > 3 || v < 0.1) again();
      const dp = v < 1 ? 2 : 1, a = rnd(v, dp);
      return { type: 'num', unit: 'mL', tol: halfUlp(dp), prompt: 'Order: ' + drug + ' ' + grp(want) + ' units subcutaneously' + PRACTICE + '. The vial contains ' + grp(conc) + ' units/mL. How many milliliters should the nurse give? ' + (dp === 2 ? 'Round to the nearest hundredth.' : ROUND[1]), answer: num(a, dp),
        hints: ['$\\dfrac{D}{H} \\times Q$ works for units the same way as for milligrams.', '$\\dfrac{' + grp(want) + '\\ \\text{units}}{' + grp(conc) + '\\ \\text{units}} \\times 1\\ \\text{mL}$.'],
        solution: '$' + t(want, 'units') + ' \\times \\dfrac{1\\ \\text{mL}}{' + t(conc, 'units') + '} = ' + t(a, 'mL', dp) + '$. Write "units" in full; "U" is an error-prone abbreviation.', $m: { kind: kind } };
    }
    const conc = r.pick([2, 4, 5, 10, 20, 25, 40, 50, 80, 100]), want = r.pick([1, 2, 3, 4, 5, 6, 7.5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 50, 60, 75]), v = want / conc;
    if (v > 4 || v < 0.1) again();
    const dp = v < 1 ? 2 : 1, a = rnd(v, dp);
    return { type: 'num', unit: 'mL', tol: halfUlp(dp), prompt: 'Order: ' + drug + ' ' + num(want) + ' mg intramuscularly' + PRACTICE + '. The vial is labeled ' + conc + ' mg/mL. How many milliliters should the nurse give? ' + (dp === 2 ? 'Round to the nearest hundredth.' : ROUND[1]), answer: num(a, dp),
      hints: ['$\\dfrac{D}{H} \\times Q$ with $Q = 1$ mL.', '$\\dfrac{' + num(want) + '\\ \\text{mg}}{' + conc + '\\ \\text{mg}} \\times 1\\ \\text{mL}$.'],
      solution: '$' + t(want, 'mg') + ' \\times \\dfrac{1\\ \\text{mL}}{' + t(conc, 'mg') + '} = ' + num(v, 4) + '\\ \\text{mL}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL', dp) : '') + '$. ' + (dp === 2 ? 'Measure volumes under 1 mL in a 1-mL syringe.' : 'Check that the volume is reasonable for the injection route.'), $m: { kind: kind } };
  };

  // ---------- N7-06 reconstitution ----------
  G['N7-06'] = function (r) {
    const drug = r.pick(DRUGS);
    const vial = r.pick([[500, 2, 250], [1000, 2.5, 400], [1000, 4, 250], [500, 5, 100], [2000, 8, 250], [250, 1, 250], [1000, 10, 100]]);  // [mg in vial, mL total after mixing, mg/mL]
    const kind = r.pick(['volume', 'concentration']);
    if (kind === 'concentration') {
      return { type: 'num', unit: 'mg/mL', tol: halfUlp(0), prompt: 'A practice vial of ' + drug + ' contains ' + grp(vial[0]) + ' mg of powder. After the diluent is added as the label directs, the total volume is ' + num(vial[1]) + ' mL. What is the concentration in milligrams per milliliter?', answer: num(vial[2]),
        hints: ['Concentration is the amount of drug divided by the total volume after mixing.', '$' + grp(vial[0]) + ' \\div ' + num(vial[1]) + '$.'],
        solution: '$\\dfrac{' + t(vial[0], 'mg') + '}{' + t(vial[1], 'mL') + '} = ' + vial[2] + '\\ \\text{mg/mL}$. Label the vial with the concentration, the date and time of mixing and your initials.', $m: { kind: kind } };
    }
    const want = r.pick([100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 750]);
    const v = want / vial[2];
    if (want > vial[0] || v < 0.2) again();
    const a = rnd(v, 1);
    return { type: 'num', unit: 'mL', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + want + ' mg intravenously' + PRACTICE + '. The vial is reconstituted to ' + vial[2] + ' mg/mL. How many milliliters of the reconstituted solution contain the dose? ' + ROUND[1], answer: num(a, 1),
      hints: ['Use the concentration after mixing, not the amount of diluent added.', '$\\dfrac{' + want + '\\ \\text{mg}}{' + vial[2] + '\\ \\text{mg}} \\times 1\\ \\text{mL}$.'],
      solution: '$' + t(want, 'mg') + ' \\times \\dfrac{1\\ \\text{mL}}{' + t(vial[2], 'mg') + '} = ' + num(v, 3) + '\\ \\text{mL}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL', 1) : '') + '$.', $m: { kind: kind } };
  };

  // ---------- N7-07 weight-based dosing ----------
  G['N7-07'] = function (r) {
    const drug = r.pick(DRUGS);
    const perkg = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10, 15]);
    const lb = r.int(22, 240), kg = rnd(lb / 2.2, 1), dose = rnd(perkg * kg, 1);
    const kind = r.pick(['dose', 'volume']);
    if (kind === 'dose') {
      return { type: 'num', unit: 'mg', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + num(perkg) + ' mg/kg intravenously' + PRACTICE + '. The client weighs ' + lb + ' lb. Convert the weight to kilograms and round it to the nearest tenth first. What dose, in milligrams, should the client receive? ' + ROUND[1], answer: num(dose, 1),
        hints: ['Weight in kilograms: divide pounds by 2.2 and round to the nearest tenth.', 'Then multiply ' + num(perkg) + ' mg by each kilogram: $' + num(perkg) + ' \\times ' + num(kg, 1) + '$.'],
        solution: '$' + lb + ' \\div 2.2 = ' + num(lb / 2.2, 3) + ' \\approx ' + t(kg, 'kg', 1) + '$, and $' + num(perkg) + '\\ \\dfrac{\\text{mg}}{\\text{kg}} \\times ' + t(kg, 'kg', 1) + ' = ' + num(perkg * kg, 3) + '\\ \\text{mg} \\approx ' + t(dose, 'mg', 1) + '$.', $m: { kind: kind } };
    }
    const conc = r.pick([1, 2, 5, 10, 20, 25, 40, 50, 100]), v = dose / conc;
    if (v < 0.3 || v > 50) again();
    const a = rnd(v, 1);
    return { type: 'num', unit: 'mL', tol: halfUlp(1), prompt: 'Order: ' + drug + ' ' + num(perkg) + ' mg/kg intravenously' + PRACTICE + '. The client weighs ' + lb + ' lb, and the solution contains ' + conc + ' mg/mL. Round the weight to the nearest tenth of a kilogram and the dose to the nearest tenth of a milligram before finding the volume. How many milliliters contain the dose? ' + ROUND[1], answer: num(a, 1),
      hints: ['Three steps: pounds to kilograms, kilograms to milligrams, milligrams to milliliters.', 'Weight $' + num(kg, 1) + '$ kg, dose $' + num(dose, 1) + '$ mg; now divide by ' + conc + ' mg/mL.'],
      solution: 'Weight: $' + lb + ' \\div 2.2 \\approx ' + t(kg, 'kg', 1) + '$. Dose: $' + num(perkg) + ' \\times ' + num(kg, 1) + ' \\approx ' + t(dose, 'mg', 1) + '$. Volume: $' + t(dose, 'mg', 1) + ' \\times \\dfrac{1\\ \\text{mL}}{' + t(conc, 'mg') + '} = ' + num(v, 3) + '\\ \\text{mL}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL', 1) : '') + '$.', $m: { kind: kind } };
  };

  // ---------- N7-08 safe dose ranges and pediatric dosing ----------
  G['N7-08'] = function (r) {
    const drug = r.pick(DRUGS);
    const kg = rnd(r.int(60, 380) / 10, 1);
    const lo = r.pick([10, 15, 20, 25, 30, 40]), hi = lo + r.pick([10, 15, 20, 30]);
    const every = r.pick([6, 8, 12]), n = 24 / every;
    const minDose = lo * kg / n, maxDose = hi * kg / n;
    const kind = r.pick(['max', 'safe']);
    if (kind === 'max') {
      const a = rnd(maxDose, 1);
      return { type: 'num', unit: 'mg', tol: halfUlp(1), prompt: 'A practice reference gives a safe range of ' + lo + ' to ' + hi + ' mg/kg/day for ' + drug + ', divided every ' + every + ' hours (these values are invented for practice). A child weighs ' + num(kg, 1) + ' kg. What is the largest safe single dose, in milligrams? ' + ROUND[1], answer: num(a, 1),
        hints: ['The upper limit per day is ' + hi + ' mg for each kilogram.', 'Find the daily maximum, then divide by the number of doses in a day ($24 \\div ' + every + ' = ' + n + '$).'],
        solution: 'Daily maximum: $' + hi + ' \\times ' + num(kg, 1) + ' = ' + num(hi * kg, 2) + '$ mg/day. Per dose: $' + num(hi * kg, 2) + ' \\div ' + n + ' = ' + num(maxDose, 3) + ' \\approx ' + t(a, 'mg', 1) + '$.', $m: { kind: kind } };
    }
    const where = r.pick(['in', 'above', 'below']);
    let order;
    if (where === 'in') order = Math.round((minDose + (maxDose - minDose) * (0.2 + 0.6 * r.rand())) / 5) * 5;
    else if (where === 'above') order = Math.ceil(maxDose * (1.15 + 0.3 * r.rand()) / 5) * 5;
    else order = Math.floor(minDose * (0.5 + 0.3 * r.rand()) / 5) * 5;
    if (order <= 0 || (where === 'in' && (order < minDose || order > maxDose)) || (where === 'above' && order <= maxDose * 1.05) || (where === 'below' && order >= minDose * 0.95)) again();
    const opts = ['Safe: the dose is within the safe range', 'Not safe: the dose is above the safe range', 'Not safe: the dose is below the range and may not work'];
    const right = where === 'in' ? 0 : where === 'above' ? 1 : 2;
    return mc('Practice order: ' + drug + ' ' + order + ' mg every ' + every + ' hours for a child who weighs ' + num(kg, 1) + ' kg. A practice reference gives a safe range of ' + lo + ' to ' + hi + ' mg/kg/day divided every ' + every + ' hours (invented values). Is the order safe?',
      opts, right,
      ['Find the safe range for one dose: compute the daily range for this weight, then divide by the doses per day.', 'Doses per day: $24 \\div ' + every + ' = ' + n + '$. Then compare ' + order + ' mg with the range for one dose.'],
      'Daily range: $' + lo + ' \\times ' + num(kg, 1) + ' = ' + num(lo * kg, 2) + '$ to $' + hi + ' \\times ' + num(kg, 1) + ' = ' + num(hi * kg, 2) + '$ mg/day. Per dose: ' + num(minDose, 2) + ' to ' + num(maxDose, 2) + ' mg. The order of ' + order + ' mg is ' +
      (where === 'in' ? 'within the range, so it is safe to give.' : where === 'above' ? 'above the range: hold it and contact the prescriber.' : 'below the range, so it may not be effective: contact the prescriber.'));
  };

  // ---------- N7-09 intravenous flow rates ----------
  G['N7-09'] = function (r) {
    const kind = r.pick(['mlh', 'gtt', 'gtt-from-mlh']);
    const fluid = r.pick(['0.9% sodium chloride', 'lactated Ringer\'s solution', '5% dextrose in water']);
    if (kind === 'mlh') {
      const vol = r.pick([250, 500, 750, 1000, 1500]), hrs = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 24]), v = vol / hrs;
      const a = rnd(v, 1);
      return { type: 'num', unit: 'mL/h', tol: halfUlp(1), prompt: 'Practice order: infuse ' + grp(vol) + ' mL of ' + fluid + ' intravenously over ' + hrs + ' hours by infusion pump. At what rate should the pump be set, in milliliters per hour? ' + ROUND[1], answer: num(a, 1),
        hints: ['Rate = volume ÷ time in hours.', '$' + grp(vol) + '\\ \\text{mL} \\div ' + hrs + '\\ \\text{h}$.'],
        solution: '$\\dfrac{' + t(vol, 'mL') + '}{' + hrs + '\\ \\text{h}} = ' + num(v, 3) + '\\ \\text{mL/h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL/h', 1) : '') + '$.', $m: { kind: kind } };
    }
    if (kind === 'gtt') {
      const vol = r.pick([100, 250, 500, 1000]), mins = r.pick([30, 45, 60, 90, 120, 240, 360, 480]), df = r.pick([10, 15, 20, 60]), v = vol * df / mins;
      if (v > 250) again();
      const a = rnd(v, 0);
      return { type: 'num', unit: 'gtt/min', tol: halfUlp(0), prompt: 'Practice order: infuse ' + grp(vol) + ' mL of ' + fluid + ' over ' + (mins % 60 ? mins + ' minutes' : (mins / 60) + (mins === 60 ? ' hour' : ' hours')) + ' by gravity. The tubing delivers ' + df + ' drops per milliliter (gtt/mL). What is the flow rate in drops per minute? Round to the nearest whole drop.', answer: num(a, 0),
        hints: ['gtt/min = volume (mL) × drop factor (gtt/mL) ÷ time (min).', '$\\dfrac{' + vol + ' \\times ' + df + '}{' + mins + '}$.'],
        solution: '$\\dfrac{' + t(vol, 'mL') + ' \\times ' + df + '\\ \\text{gtt/mL}}{' + mins + '\\ \\text{min}} = ' + num(v, 3) + ' \\approx ' + a + '\\ \\text{gtt/min}$. Count the drops for a full minute to set the rate.', $m: { kind: kind } };
    }
    const rate = r.pick([50, 75, 83, 100, 120, 125, 150, 167, 200]), df = r.pick([10, 15, 20, 60]), v = rate * df / 60;
    const a = rnd(v, 0);
    return { type: 'num', unit: 'gtt/min', tol: halfUlp(0), prompt: 'A pump is not available, and ' + fluid + ' must run at ' + rate + ' mL/h by gravity with tubing that delivers ' + df + ' gtt/mL. How many drops per minute should the nurse set? Round to the nearest whole drop.', answer: num(a, 0),
      hints: ['Convert hours to minutes: an hour has 60 minutes.', '$\\dfrac{' + rate + ' \\times ' + df + '}{60}$.' + (df === 60 ? ' With 60 gtt/mL tubing, drops per minute equal milliliters per hour.' : '')],
      solution: '$\\dfrac{' + rate + '\\ \\text{mL}}{1\\ \\text{h}} \\times \\dfrac{' + df + '\\ \\text{gtt}}{1\\ \\text{mL}} \\times \\dfrac{1\\ \\text{h}}{60\\ \\text{min}} = ' + num(v, 3) + ' \\approx ' + a + '\\ \\text{gtt/min}$.', $m: { kind: kind } };
  };

  // ---------- N7-10 infusion times and intermittent infusions ----------
  G['N7-10'] = function (r) {
    const kind = r.pick(['time', 'ivpb', 'remain']);
    if (kind === 'time') {
      const vol = r.pick([250, 500, 750, 1000, 1200]), rate = r.pick([40, 50, 60, 75, 80, 100, 120, 125, 150, 200]), v = vol / rate;
      if (v > 24) again();
      const a = rnd(v, 1);
      return { type: 'num', unit: 'hours', tol: halfUlp(1), prompt: 'A bag of ' + grp(vol) + ' mL is infusing at ' + rate + ' mL/h. How many hours will it take to infuse? ' + ROUND[1], answer: num(a, 1),
        hints: ['Time = volume ÷ rate.', '$' + grp(vol) + ' \\div ' + rate + '$.'],
        solution: '$\\dfrac{' + t(vol, 'mL') + '}{' + rate + '\\ \\text{mL/h}} = ' + num(v, 3) + '\\ \\text{h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + num(a, 1) + '\\ \\text{h}' : '') + '$ (that is about ' + Math.floor(v) + ' h ' + Math.round((v % 1) * 60) + ' min).', $m: { kind: kind } };
    }
    if (kind === 'ivpb') {
      const vol = r.pick([25, 50, 100, 150, 250]), mins = r.pick([15, 20, 30, 45, 60, 90]), v = vol * 60 / mins;
      const a = rnd(v, 1);
      return { type: 'num', unit: 'mL/h', tol: halfUlp(1), prompt: 'A practice order calls for ' + r.pick(DRUGS) + ' in ' + vol + ' mL to infuse intravenously over ' + mins + ' minutes by pump. At what rate should the pump be set, in mL/h? ' + ROUND[1], answer: num(a, 1),
        hints: ['Pumps run in mL/h, so convert minutes to hours.', '$\\dfrac{' + vol + '\\ \\text{mL}}{' + mins + '\\ \\text{min}} \\times \\dfrac{60\\ \\text{min}}{1\\ \\text{h}}$.'],
        solution: '$\\dfrac{' + t(vol, 'mL') + '}{' + mins + '\\ \\text{min}} \\times \\dfrac{60\\ \\text{min}}{1\\ \\text{h}} = ' + num(v, 3) + '\\ \\text{mL/h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL/h', 1) : '') + '$.', $m: { kind: kind } };
    }
    const vol = r.pick([500, 1000]), rate = r.pick([50, 75, 80, 100, 125, 150]), hrs = r.pick([1.5, 2, 2.5, 3, 4, 5, 6]), used = rate * hrs;
    if (used >= vol) again();
    const a = rnd(vol - used, 0);
    return { type: 'num', unit: 'mL', tol: halfUlp(0), prompt: 'A ' + grp(vol) + '-mL bag was started at ' + rate + ' mL/h. After ' + num(hrs) + ' hours, how many milliliters should remain in the bag?', answer: num(a),
      hints: ['Volume infused = rate × time.', 'Subtract $' + rate + ' \\times ' + num(hrs) + '$ from ' + grp(vol) + ' mL.'],
      solution: 'Infused: $' + rate + '\\ \\text{mL/h} \\times ' + num(hrs) + '\\ \\text{h} = ' + t(used, 'mL') + '$. Remaining: $' + grp(vol) + ' - ' + grp(used) + ' = ' + t(a, 'mL') + '$. A large difference from the bag\'s actual level means the infusion needs checking.', $m: { kind: kind } };
  };

  // ---------- N7-11 high-alert infusions: heparin, insulin and titrations ----------
  G['N7-11'] = function (r) {
    const kind = r.pick(['heparin', 'heparin-kg', 'insulin', 'titrate', 'titrate-back']);
    if (kind === 'heparin' || kind === 'heparin-kg') {
      const bag = r.pick([[25000, 250], [25000, 500], [20000, 500], [10000, 250]]), conc = bag[0] / bag[1];
      let units, kg = null, perkg = null;
      if (kind === 'heparin') units = r.pick([600, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600]);
      else { kg = rnd(r.int(450, 1300) / 10, 1); perkg = r.pick([12, 14, 15, 16, 18]); units = rnd(kg * perkg, 0); }
      const v = units / conc, a = rnd(v, 1);
      return { type: 'num', unit: 'mL/h', tol: halfUlp(1), prompt: (kind === 'heparin' ? 'Practice order: heparin infusion at ' + grp(units) + ' units/h.' : 'Practice protocol: heparin infusion at ' + perkg + ' units/kg/h for a client who weighs ' + num(kg, 1) + ' kg (round the hourly dose to the nearest whole unit).') +
        ' The bag contains ' + grp(bag[0]) + ' units of heparin in ' + bag[1] + ' mL. At what rate should the pump be set, in mL/h? ' + ROUND[1], answer: num(a, 1),
        hints: [(kind === 'heparin' ? '' : 'Hourly dose: $' + perkg + ' \\times ' + num(kg, 1) + ' \\approx ' + grp(units) + '$ units/h. ') + 'Find the concentration: ' + grp(bag[0]) + ' units ÷ ' + bag[1] + ' mL.', 'Then divide the hourly dose by the concentration: $' + grp(units) + ' \\div ' + num(conc) + '$.'],
        solution: (kind === 'heparin' ? '' : 'Hourly dose: $' + perkg + '\\ \\text{units/kg/h} \\times ' + t(kg, 'kg', 1) + ' = ' + num(kg * perkg, 2) + ' \\approx ' + t(units, 'units/h') + '$. ') + 'Concentration: $\\dfrac{' + t(bag[0], 'units') + '}{' + t(bag[1], 'mL') + '} = ' + num(conc) + '\\ \\text{units/mL}$. Rate: $\\dfrac{' + t(units, 'units/h') + '}{' + num(conc) + '\\ \\text{units/mL}} = ' + num(v, 3) + '\\ \\text{mL/h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL/h', 1) : '') + '$. Heparin is a high-alert medication: an independent double check is standard practice.', $m: { kind: kind } };
    }
    if (kind === 'insulin') {
      const kg = rnd(r.int(450, 1300) / 10, 1), perkg = r.pick([0.05, 0.1, 0.14]), bag = r.pick([[100, 100], [50, 50], [100, 250]]), conc = bag[0] / bag[1];
      const units = rnd(kg * perkg, 1), v = units / conc, a = rnd(v, 1);
      return { type: 'num', unit: 'mL/h', tol: halfUlp(1), prompt: 'Practice protocol: regular insulin infusion at ' + num(perkg) + ' units/kg/h for a client who weighs ' + num(kg, 1) + ' kg (round the hourly dose to the nearest tenth of a unit). The bag contains ' + bag[0] + ' units of regular insulin in ' + bag[1] + ' mL. At what rate should the pump be set, in mL/h? ' + ROUND[1], answer: num(a, 1),
        hints: ['Hourly dose: ' + num(perkg) + ' units for each kilogram.', 'Concentration: ' + bag[0] + ' units ÷ ' + bag[1] + ' mL $= ' + num(conc, 2) + '$ units/mL; divide the hourly dose by it.'],
        solution: 'Hourly dose: $' + num(perkg) + ' \\times ' + num(kg, 1) + ' = ' + num(kg * perkg, 3) + ' \\approx ' + num(units, 1) + '\\ \\text{units/h}$. Rate: $\\dfrac{' + num(units, 1) + '\\ \\text{units/h}}{' + num(conc, 2) + '\\ \\text{units/mL}} = ' + num(v, 3) + '\\ \\text{mL/h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL/h', 1) : '') + '$. Insulin is high-alert: check blood glucose and potassium as the protocol directs.', $m: { kind: kind } };
    }
    const drug = r.pick(DRUGS);
    const bag = r.pick([[400, 250], [200, 250], [4, 250], [8, 250], [50, 250], [250, 250]]);   // mg in mL
    const mcgml = bag[0] * 1000 / bag[1];
    const kg = rnd(r.int(450, 1300) / 10, 1);
    const dose = mcgml >= 800 ? r.pick([2, 3, 5, 8, 10]) : mcgml >= 100 ? r.pick([0.5, 1, 2, 3, 5]) : r.pick([0.02, 0.05, 0.08, 0.1, 0.15]);
    const v = dose * kg * 60 / mcgml;
    if (v < 1 || v > 120) again();
    if (kind === 'titrate') {
      const a = rnd(v, 1);
      return { type: 'num', unit: 'mL/h', tol: halfUlp(1), prompt: 'Practice order: ' + drug + ' infusion at ' + num(dose) + ' mcg/kg/min for a client who weighs ' + num(kg, 1) + ' kg. The bag contains ' + bag[0] + ' mg in ' + bag[1] + ' mL. At what rate should the pump be set, in mL/h? ' + ROUND[1], answer: num(a, 1),
        hints: ['Find the concentration in mcg/mL: convert milligrams to micrograms, then divide by the volume.', 'Then: mL/h = dose (mcg/kg/min) × weight (kg) × 60 ÷ concentration (mcg/mL).'],
        solution: 'Concentration: $\\dfrac{' + bag[0] + ' \\times 1000\\ \\text{mcg}}{' + bag[1] + '\\ \\text{mL}} = ' + num(mcgml, 2) + '\\ \\text{mcg/mL}$. Rate: $\\dfrac{' + num(dose) + ' \\times ' + num(kg, 1) + ' \\times 60}{' + num(mcgml, 2) + '} = ' + num(v, 3) + '\\ \\text{mL/h}' + (Math.abs(v - a) > 1e-9 ? ' \\approx ' + t(a, 'mL/h', 1) : '') + '$.', $m: { kind: kind } };
    }
    const rate = rnd(v, 1), back = rate * mcgml / (kg * 60), dp = back < 1 ? 2 : 1, a = rnd(back, dp);
    return { type: 'num', unit: 'mcg/kg/min', tol: halfUlp(dp), prompt: 'A ' + drug + ' infusion (' + bag[0] + ' mg in ' + bag[1] + ' mL) is running at ' + num(rate, 1) + ' mL/h for a client who weighs ' + num(kg, 1) + ' kg. What dose is the client receiving, in mcg/kg/min? ' + (dp === 2 ? 'Round to the nearest hundredth.' : ROUND[1]), answer: num(a, dp),
      hints: ['Concentration in mcg/mL first: ' + bag[0] + ' mg is ' + grp(bag[0] * 1000) + ' mcg.', 'mcg/kg/min = rate (mL/h) × concentration (mcg/mL) ÷ (weight × 60).'],
      solution: 'Concentration: $' + num(mcgml, 2) + '\\ \\text{mcg/mL}$. Dose: $\\dfrac{' + num(rate, 1) + ' \\times ' + num(mcgml, 2) + '}{' + num(kg, 1) + ' \\times 60} = ' + num(back, 4) + ' \\approx ' + num(a, dp) + '\\ \\text{mcg/kg/min}$.', $m: { kind: kind } };
  };

  // ---------- N7-12 intake and output ----------
  G['N7-12'] = function (r) {
    const juice = r.pick([4, 6, 8]), coffee = r.pick([6, 8, 10]), water = r.pick([120, 180, 240, 360, 480]), ivRate = r.pick([50, 75, 100, 125]), hrs = r.pick([8, 12]);
    const ivpb = r.pick([0, 50, 100]);
    const intake = juice * 30 + coffee * 30 + water + ivRate * hrs + ivpb;
    const urine = [r.int(15, 45) * 10, r.int(15, 45) * 10, r.int(15, 45) * 10], drain = r.pick([0, 40, 75, 120]);
    const output = urine[0] + urine[1] + urine[2] + drain;
    const kind = r.pick(['intake', 'balance']);
    const rec = 'Over a ' + hrs + '-hour shift a client drank ' + juice + ' oz of juice, ' + coffee + ' oz of coffee and ' + water + ' mL of water, received intravenous fluid at ' + ivRate + ' mL/h for the whole shift' + (ivpb ? ', and received a ' + ivpb + ' mL intravenous piggyback' : '') +
      '. Output was urine ' + urine.join(' mL, ') + ' mL' + (drain ? ' and ' + drain + ' mL from a wound drain' : '') + '. Use $1\\ \\text{oz} = 30\\ \\text{mL}$.';
    if (kind === 'intake') {
      return { type: 'num', unit: 'mL', tol: halfUlp(0), prompt: rec + ' What is the total intake in milliliters?', answer: num(intake),
        hints: ['Convert ounces to milliliters, and multiply the intravenous rate by the hours.', 'Add every oral and intravenous source.'],
        solution: 'Oral: $' + juice + ' \\times 30 + ' + coffee + ' \\times 30 + ' + water + ' = ' + (juice * 30 + coffee * 30 + water) + '$ mL. Intravenous: $' + ivRate + ' \\times ' + hrs + (ivpb ? ' + ' + ivpb : '') + ' = ' + (ivRate * hrs + ivpb) + '$ mL. Total intake: $' + t(intake, 'mL') + '$.', $m: { kind: kind } };
    }
    const bal = intake - output;
    return { type: 'num', unit: 'mL', tol: halfUlp(0), prompt: rec + ' What is the fluid balance (intake minus output) in milliliters? Enter a negative number if output exceeds intake.', answer: num(bal),
      hints: ['Total the intake (convert ounces; intravenous rate × hours) and the output separately.', 'Balance = intake − output.'],
      solution: 'Intake: ' + grp(intake) + ' mL. Output: $' + urine.join(' + ') + (drain ? ' + ' + drain : '') + ' = ' + grp(output) + '$ mL. Balance: $' + grp(intake) + ' - ' + grp(output) + ' = ' + grp(bal) + '$ mL (' + (bal >= 0 ? 'a positive balance' : 'a negative balance') + ').', $m: { kind: kind } };
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
