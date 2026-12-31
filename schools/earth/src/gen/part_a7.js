  // ---------------------------------------------------------------------------------------------------------------------
  // A7, atmospheric measurement: accuracy, spread and lag of a sensor, the range and speed limits of a radar, rain from reflectivity
  // ---------------------------------------------------------------------------------------------------------------------
  // a number in text with a true minus sign, with a plus sign when it is asked for; thousands marked in text and in math
  const a7T = function (x, d, plus) { return (plus && x > 0 ? '+' : '') + fx(x, d == null ? 1 : d).replace('-', '−'); };
  const a7N = function (x) { return x.toLocaleString('en-US'); };
  const a7M = function (x) { return a7N(x).replace(/,/g, '{,}'); };
  const a7P = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };
  const a7List = function (xs) { return xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; };
  // a blank of a worksheet. A draw is thrown away when the value stands on the edge between two roundings, or when a learner who
  // rounds along the way would get another one (w)
  const a7Cell = function (v, dp, w) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (Math.abs(u - Math.floor(u) - 0.5) < 0.04 || (w != null && fx(w, dp) !== fx(v, dp))) again();
    return { v: v, dp: dp, tol: dp === 0 ? 0.5 : half(dp) };
  };

  // sensors read five times where the truth is known: [words, true value, unit, size of a typical scatter]
  const a7Tests = [
    ['A thermometer stands in a stirred bath that is held at 5.0 °C.', 5, '°C', 0.3],
    ['A barometer stands beside a standard instrument that holds steady at 1002.4 hPa.', 1002.4, 'hPa', 0.4],
    ['A humidity sensor sits in a chamber that is held at 75.0% relative humidity.', 75, '%', 1.2],
    ['An anemometer turns in a wind tunnel that is held at 12.0 m/s.', 12, 'm/s', 0.3],
    ['A thermometer stands in a tank that is held at 25.0 °C.', 25, '°C', 0.3]
  ];
  // a sensor that is moved to another place: [the sensor, words before and after its time constant, unit, start, end, time constant in s]
  const a7Moves = [
    ['A thermometer', 'is carried from a heated hut at ', ' out into air at ', ' °C', [17, 23, 0.5], [-15, 4, 0.5], [30, 95, 5]],
    ['A thermometer on a car', 'comes out of a long tunnel, where the air is at ', ', into air at ', ' °C', [13, 18, 0.5], [24, 36, 0.5], [20, 60, 2]],
    ['The humidity sensor of a balloon', 'leaves a cloud, where it reads ', ', and enters dry air at ', '%', [96, 100, 1], [12, 40, 1], [10, 45, 1]],
    ['A thermometer in a shelter', 'stands in air that a gust front cools at once from ', ' to ', ' °C', [27, 34, 0.5], [15, 21, 0.5], [40, 130, 5]]
  ];
  G['A7-01'] = function (r) {
    const kind = r.pick(['mean, bias and spread', 'reading on the way', 'time to wait', 'time constant', 'fit for service']);
    if (kind === 'mean, bias and spread') {
      const s = r.pick(a7Tests), off = s[3] * r.pick([-1, 1]) * r.step(0.6, 2.4, 0.1), x = [1, 2, 3, 4, 5].map(function () { return roundTo(s[1] + off + s[3] * r.step(-1.4, 1.4, 0.1), 1); }), m = E().mean(x), b = m - s[1], sd = E().stdev(x), q = E().sum(x.map(function (v) { return Math.pow(v - m, 2); }));
      if (Math.abs(b) < 0.1 || sd < 0.12) again();
      return tb({ prompt: s[0] + ' Five readings give ' + a7List(x.map(function (v) { return a7T(v) + (s[2] === '%' ? '%' : ''); })) + (s[2] === '%' ? '' : ' ' + s[2]) + '. Fill in the mean, the bias with its sign, and the standard deviation, with ' + tex('n - 1') + ' in the denominator, each to two decimal places.',
        header: ['Quantity', 'Value (' + s[2] + ')'], rows: [['Mean of the readings', a7Cell(m, 2)], ['Bias', a7Cell(b, 2)], ['Standard deviation', a7Cell(sd, 2)]],
        hints: ['The bias compares the mean with the truth. The spread compares the readings with one another.', tex('s = \\sqrt{\\dfrac{\\sum (x - \\bar{x})^2}{n - 1}}') + ', with the mean of the readings and not the true value.'],
        why: 'The mean is ' + a7T(m, 2) + ' and the bias ' + tex(fx(m, 2) + ' - ' + fx(s[1], 1) + ' = ' + fx(b, 2)) + '. The squared differences from the mean add up to ' + fx(q, 3) + ', so ' + tex('s = \\sqrt{' + fx(q, 3) + '/4} = ' + fx(sd, 2)) + '. ' + (Math.abs(b) > sd ? 'The bias is the larger fault here, and a calibration can take it away.' : 'The scatter is the larger fault here. A calibration cannot take it away, but the mean of many readings suffers less from it.'),
        meta: { kind: kind, py: '[earth.mean(' + JSON.stringify(x) + '), earth.mean([v - ' + s[1] + ' for v in ' + JSON.stringify(x) + ']), earth.stdev(' + JSON.stringify(x) + ')]' } });
    }
    const s = r.pick(a7Moves), y0 = r.step.apply(null, s[4]), y1 = r.step.apply(null, s[5]), tau = r.step.apply(null, s[6]), D = y0 - y1, u = s[3], say = function (y) { return a7T(y, u === '%' ? 0 : 1) + u; };
    const law = 'Its reading covers the share ' + tex('1 - e^{-t/\\tau}') + ' of the change in a time ' + tex('t') + '.';
    if (kind === 'reading on the way') {
      const t = Math.round(tau * r.step(0.4, 2.4, 0.1)), f = Math.exp(-t / tau), y = y1 + D * f;
      if (Math.abs(y) < 0.4) again();
      return num({ prompt: s[0] + ' has a time constant of ' + tex('\\tau = ' + tau) + ' s. It ' + s[1] + say(y0) + s[2] + say(y1) + '. ' + law + ' What does it read ' + t + ' s later? Answer in ' + (u === '%' ? 'percent' : '°C') + ' to one decimal place' + (y < 3 ? ', with a minus sign if it is below zero.' : '.'),
        answer: y, dp: 1, tol: 0.1, unit: u.trim(), hints: ['How much of the change is still missing after that time?', 'The reading is the new value plus what is left of the difference: ' + tex('y = y_\\mathrm{new} + (y_\\mathrm{old} - y_\\mathrm{new})\\,e^{-t/\\tau}') + '.'],
        why: 'The share still missing is ' + tex('e^{-' + t + '/' + tau + '} = ' + fx(f, 4)) + ', so it reads ' + tex(fx(y1, u === '%' ? 0 : 1) + (D < 0 ? ' - ' : ' + ') + fx(Math.abs(D), u === '%' ? 0 : 1) + ' \\times ' + fx(f, 4) + ' = ' + fx(y, 1)) + u + '. It is still ' + fx(Math.abs(y - y1), 1) + u.replace('%', ' percentage points') + ' away from the truth.',
        meta: { kind: kind, py: y0 + ' - (' + y0 + ' - (' + y1 + ')) * (1 - math.exp(-' + t + ' / ' + tau + '))' } });
    }
    if (kind === 'time to wait') {
      const near = u === '%' ? r.pick([1, 2, 5]) : r.pick([0.2, 0.3, 0.5, 1]), t = tau * Math.log(Math.abs(D) / near), k = t / tau;
      if (t < 20) again();
      return num({ prompt: s[0] + ' has a time constant of ' + tex('\\tau = ' + tau) + ' s. It ' + s[1] + say(y0) + s[2] + say(y1) + '. ' + law + ' How long does it take until the reading is within ' + (u === '%' ? near + ' percentage point' + (near === 1 ? '' : 's') : fx(near, 1) + ' °C') + ' of the truth? Answer in seconds, to the nearest second.',
        answer: t, dp: 0, tol: 1, unit: 's', hints: ['The difference between the reading and the truth dies away as ' + tex('e^{-t/\\tau}') + '. How large is it at the start, and how large may it be at the end?', tex('t = \\tau\\,\\ln\\dfrac{\\text{difference at the start}}{\\text{difference allowed}}') + '.'],
        why: tex('t = ' + tau + ' \\times \\ln\\dfrac{' + fx(Math.abs(D), u === '%' ? 0 : 1) + '}{' + near + '} = ' + tau + ' \\times ' + fx(k, 3) + ' = ' + fx(t, 0)) + ' s, or ' + fx(k, 1) + ' time constants. After one time constant 37% of the difference is still there.',
        meta: { kind: kind, py: 'earth.solve(lambda t: ' + Math.abs(D) + ' * math.exp(-t / ' + tau + ') - ' + near + ', 0, 5000)' } });
    }
    if (kind === 'time constant') {
      const t = Math.round(tau * r.step(0.5, 2, 0.1)), y = roundTo(y1 + D * Math.exp(-t / tau), 1), q = D / (y - y1), T = t / Math.log(q);
      return num({ prompt: s[0] + ' ' + s[1] + say(y0) + s[2] + say(y1) + '. After ' + t + ' s it reads ' + a7T(y) + u + '. ' + law + ' What is its time constant ' + tex('\\tau') + '? Answer in seconds to three significant figures.',
        answer: T, sf: 3, unit: 's', hints: ['Compare the difference from the truth at the start with the difference that is left.', tex('e^{-t/\\tau}') + ' is the share that is left. Take the natural logarithm of it.'],
        why: 'The difference fell from ' + fx(Math.abs(D), 1) + ' to ' + fx(Math.abs(y - y1), 1) + ', so ' + tex('\\tau = \\dfrac{' + t + '}{\\ln(' + fx(Math.abs(D), 1) + '/' + fx(Math.abs(y - y1), 1) + ')} = \\dfrac{' + t + '}{' + fx(Math.log(q), 4) + '} = ' + sg(T, 3)) + ' s. ' + (u === '%' ? 'In colder air the same sensor would follow more slowly, because vapor moves more slowly in and out of a cold film.' : 'A sensor in a stronger wind would follow faster, because the time constant falls as the air moves faster past it.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: (' + y0 + ' - (' + y1 + ')) * math.exp(-' + t + ' / T) - (' + y + ' - (' + y1 + ')), 1, 5000)' } });
    }
    // a sensor judged by two limits: which of its two faults is too large
    const T = r.pick(a7Tests), lim = T[2] === '%' ? [2, 1.5] : T[2] === 'hPa' ? [0.4, 0.3] : [0.3, 0.2], badB = r.int(0, 1) === 1, badS = r.int(0, 1) === 1, sg1 = r.pick([-1, 1]);
    const off = sg1 * lim[0] * (badB ? r.step(1.6, 2.8, 0.1) : r.step(0, 0.5, 0.1)), w = lim[1] * (badS ? 1.9 : 0.5), x = [1, 2, 3, 4, 5].map(function () { return roundTo(T[1] + off + w * r.step(-1.5, 1.5, 0.1), 1); }), m = E().mean(x), b = m - T[1], sd = E().stdev(x);
    if (badB ? Math.abs(b) < 1.35 * lim[0] : Math.abs(b) > 0.7 * lim[0]) again();
    if (badS ? sd < 1.35 * lim[1] : sd > 0.75 * lim[1] || sd < 0.04) again();
    const tell = function (p, q) { return p && q ? 'Its bias and its spread are both too large.' : p ? 'Its bias is too large, and its spread is within the limit.' : q ? 'Its bias is within the limit, and its spread is too large.' : 'Its bias and its spread are both within the limits.'; };
    const unit = function (v, d, plus) { return a7T(v, d, plus) + (T[2] === '%' ? ' percentage points' : ' ' + T[2]); };
    return mc(r, { prompt: T[0] + ' Five readings give ' + a7List(x.map(function (v) { return a7T(v) + (T[2] === '%' ? '%' : ''); })) + (T[2] === '%' ? '' : ' ' + T[2]) + '. A network accepts a sensor whose bias is no larger than ' + unit(lim[0], 1) + ', up or down, and whose standard deviation, with ' + tex('n - 1') + ', is no larger than ' + unit(lim[1], 1) + '. What do the readings say about this one?',
      right: tell(badB, badS), wrong: [tell(badB, !badS), tell(!badB, badS), tell(!badB, !badS)],
      hints: ['Judge the two faults one at a time: how far the mean lies from the truth, and how far the readings lie from one another.', 'Work out the mean first. The standard deviation is measured from that mean, not from the true value.'],
      why: 'The mean is ' + a7T(m, 2) + ', a bias of ' + unit(b, 2, true) + ', and the standard deviation is ' + unit(sd, 2) + '. ' + (badB && badS ? 'A calibration would cure the first fault and leave the second.' : badB ? 'So steady an error can be taken out by calibration.' : badS ? 'No correction takes scatter away; only the mean of many readings suffers less from it.' : 'The sensor can go into service as it is.'),
      meta: { kind: kind } });
  };

  const a7Light = tex('3.00\\times10^8\\ \\mathrm{m/s}');
  // what sends an echo, and how far out (km) the lowest beam still meets it: shallow snow is soon below the beam
  const a7Echoes = [['A shower', 'a shower', 150], ['A snow squall', 'a snow squall', 100], ['A line of storms', 'a line of storms', 228]];
  // the bands of weather radars: wavelength in cm
  const a7Bands = [[10, 11, 0.1], [5.3, 5.7, 0.1], [3.1, 3.3, 0.1]];
  G['A7-04'] = function (r) {
    const kind = r.pick(['echo time', 'storm in the wrong place', 'range against speed', 'two settings', 'setting that serves both']);
    if (kind === 'echo time') {
      const s = r.pick(a7Echoes);
      if (r.int(0, 1)) {
        const t = r.int(120, Math.round(s[2] / 0.15)), d = 0.15 * t;
        return num({ prompt: 'A weather radar sends out a pulse. The echo of ' + s[1] + ' comes back ' + a7N(t) + ' μs later. Radio waves travel at ' + a7Light + ', and 1 μs is ' + tex('10^{-6}') + ' s. How far away is it? Answer in kilometers to one decimal place.',
          answer: d, dp: 1, unit: 'km', hints: ['Where was the wave halfway through that time?', 'The wave covers the distance twice, so ' + tex('r = ct/2') + '.'],
          why: tex('r = \\dfrac{3.00\\times10^8 \\times ' + a7M(t) + '\\times10^{-6}}{2} = ' + a7M(150 * t)) + ' m, or ' + fx(d, 1) + ' km. Without the 2 the result would be the whole trip, out and back.',
          meta: { kind: kind, py: '3e8 * (' + t + 'e-6 / 2) / 1000' } });
      }
      const d = r.step(24, s[2], 1), t = d / 0.15;
      return num({ prompt: s[0] + ' stands ' + d + ' km from a weather radar. Radio waves travel at ' + a7Light + '. How long after a pulse leaves the radar does its echo come back? Answer in microseconds, to the nearest whole number.',
        answer: t, dp: 0, unit: 'μs', hints: ['The wave must reach the target and return.', tex('t = 2r/c') + ', with the range in meters. One second is a million microseconds.'],
        why: tex('t = \\dfrac{2 \\times ' + a7M(d * 1000) + '}{3.00\\times10^8} = ' + tsg(t * 1e-6, 4)) + ' s, or ' + a7N(Math.round(t)) + ' μs. Every 150 m of range adds one microsecond.',
        meta: { kind: kind, py: '2 * ' + d + ' / 0.3' } });
    }
    if (kind === 'storm in the wrong place') {
      const f = r.step(700, 1300, 10), R = 150000 / f, d = r.int(Math.ceil(R) + 12, Math.min(290, Math.floor(1.9 * R))), x = d - R;
      return num({ prompt: 'A weather radar sends out ' + a7N(f) + ' pulses a second. ' + r.pick(['A tall storm', 'A line of tall storms', 'A cluster of tall storms']) + ' stands ' + d + ' km away. Its echo returns only after the next pulse has left, and the radar takes it for an echo of that pulse. Radio waves travel at ' + a7Light + '. At what distance does the radar show it? Answer in kilometers to one decimal place.',
        answer: x, dp: 1, unit: 'km', hints: ['How far out can an echo come from and still return before the next pulse leaves?', 'The unambiguous range is ' + tex('c/(2\\,\\mathrm{PRF})') + ', with PRF the number of pulses a second. An echo from beyond it appears that much too close.'],
        why: 'The unambiguous range is ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(f) + '} = ' + a7M(Math.round(1000 * R))) + ' m, or ' + fx(R, 1) + ' km, so the storm appears at ' + tex(d + ' - ' + fx(R, 1) + ' = ' + fx(d - roundTo(R, 1), 1)) + ' km. If the radar changed its pulse rate, this false echo would jump while the true ones stayed in place.',
        meta: { kind: kind, py: '((2 * ' + d + 'e3 / 3e8) - 1 / ' + f + ') * 3e8 / 2 / 1000' } });
    }
    if (kind === 'range against speed') {
      const band = r.pick([a7Bands[0], a7Bands[0], a7Bands[1]]), lam = r.step.apply(null, band), k = 3e8 * lam / 100 / 8, back = r.int(0, 1) === 1;
      if (back) {
        const v = r.int(lam > 8 ? 18 : 10, lam > 8 ? 38 : 24), R = k / v / 1000;
        return num({ prompt: 'A Doppler radar works at a wavelength of ' + fx(lam, 1) + ' cm. Its pulses come just often enough to measure speeds of up to ' + v + ' m/s, toward it or away from it, without folding. Radio waves travel at ' + a7Light + '. Out to what distance does it show every echo in its true place? Answer in kilometers to one decimal place.',
          answer: R, dp: 1, tol: 0.1, unit: 'km', hints: ['One number ties the two limits together: how many pulses the radar sends out in a second.', 'Find it from ' + tex('v_\\mathrm{max} = \\mathrm{PRF}\\,\\lambda/4') + ', with one decimal, then use ' + tex('r_\\mathrm{max} = c/(2\\,\\mathrm{PRF})') + '.'],
          why: tex('\\mathrm{PRF} = \\dfrac{4 \\times ' + v + '}{' + fx(lam / 100, 3) + '} = ' + a7M(roundTo(400 * v / lam, 1))) + ' pulses a second, and ' + tex('r_\\mathrm{max} = \\dfrac{3.00\\times10^8}{2 \\times ' + a7M(roundTo(400 * v / lam, 1)) + '} = ' + tsg(1000 * R, 4)) + ' m, or ' + fx(R, 1) + ' km. A radar that must measure faster winds has to put up with a shorter range.',
          meta: { kind: kind, py: '3e8 * ' + lam + ' / 100 / (8 * ' + v + ') / 1000' } });
      }
      const X = r.step(90, 230, 5), v = k / (X * 1000), f = 150000 / X;
      return num({ prompt: 'A Doppler radar works at a wavelength of ' + fx(lam, 1) + ' cm. It must show every echo out to ' + X + ' km in its true place, and sends out its pulses as often as that allows. Radio waves travel at ' + a7Light + '. What is the greatest speed, toward it or away from it, that it can then measure without folding? Answer in m/s to one decimal place.',
        answer: v, dp: 1, tol: 0.1, unit: 'm/s', hints: ['Each pulse must have time to travel to the farthest echo and back before the next one leaves. How many pulses a second does that allow?', 'From ' + tex('r_\\mathrm{max} = c/(2\\,\\mathrm{PRF})') + ' find the pulse rate, with one decimal, then use ' + tex('v_\\mathrm{max} = \\mathrm{PRF}\\,\\lambda/4') + '.'],
        why: tex('\\mathrm{PRF} = \\dfrac{3.00\\times10^8}{2 \\times ' + a7M(X * 1000) + '} = ' + a7M(roundTo(f, 1))) + ' pulses a second, and ' + tex('v_\\mathrm{max} = \\dfrac{' + a7M(roundTo(f, 1)) + ' \\times ' + fx(lam / 100, 3) + '}{4} = ' + fx(v, 1)) + ' m/s. ' + (v < 25 ? 'Many storms bring faster winds than this, so their speeds will fold.' : 'Only the strongest storms bring faster winds than this.'),
        meta: { kind: kind, py: '3e8 / ' + X + 'e3 * (' + lam + ' / 100) / 8' } });
    }
    if (kind === 'two settings') {
      const lam = r.step.apply(null, r.pick([a7Bands[0], a7Bands[1], a7Bands[2]])), f = [r.step(320, 560, 10), r.step(850, 1300, 10)], A = f.map(function (x) { return { f: x, R: 150000 / x, v: x * lam / 400 }; });
      return tb({ prompt: 'A Doppler radar with a wavelength of ' + fx(lam, 1) + ' cm can send out its pulses slowly or fast. Radio waves travel at ' + a7Light + '. For each setting fill in the greatest distance at which echoes appear in their true place, in kilometers to one decimal place, and the greatest speed that is measured without folding, in m/s to two decimal places.',
        header: ['Pulses a second', 'Unambiguous range (km)', 'Largest speed (m/s)'], rows: A.map(function (a) { return [a7N(a.f), a7Cell(a.R, 1), a7Cell(a.v, 2)]; }),
        hints: ['An echo must be back before the next pulse leaves. That sets the range.', tex('r_\\mathrm{max} = \\dfrac{c}{2\\,\\mathrm{PRF}}') + ' and ' + tex('v_\\mathrm{max} = \\dfrac{\\mathrm{PRF}\\,\\lambda}{4}') + ', with the wavelength in meters.'],
        why: A.map(function (a) { return 'With ' + a7N(a.f) + ' pulses: ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(a.f) + '} = ' + a7M(Math.round(1000 * a.R))) + ' m, or ' + fx(a.R, 1) + ' km, and ' + tex('\\dfrac{' + a7M(a.f) + ' \\times ' + fx(lam / 100, 3) + '}{4} = ' + fx(a.v, 2)) + ' m/s. '; }).join('') +
          'What one setting gains in range it loses in speed. That is why many weather radars scan the same sky with both.',
        meta: { kind: kind, py: '[x for f in (' + f.join(', ') + ') for x in (0.5 * 3e8 * (1 / f) / 1000, earth.nyquist(f, ' + lam + '))]' } });
    }
    // the right setting, then three of the five that fail: too many pulses (too little range), too few (too little speed), or a short wavelength (too little speed)
    const L = r.step.apply(null, a7Bands[0]), l = r.step.apply(null, a7Bands[1]), f = r.step(850, 1500, 50), fast = f + r.step(300, 650, 50), slow = f - r.step(250, 500, 50), range = function (q) { return 150000 / q[0]; }, speed = function (q) { return q[0] * q[1] / 400; };
    const X = 5 * Math.floor(range([f, L]) * r.step(0.82, 0.93, 0.01) / 5), V = Math.floor(speed([f, L]) * r.step(0.82, 0.93, 0.01)), bad = r.shuffle([[f, l], [fast, L], [slow, L], [fast, l], [slow, l]]).slice(0, 3);
    if (range([fast, L]) > 0.93 * X || speed([slow, L]) > 0.93 * V || speed([f, l]) > 0.93 * V || slow < 400 || !bad.some(function (q) { return range(q) < X; }) || !bad.some(function (q) { return range(q) > X; })) again();
    const say = function (q) { return a7N(q[0]) + ' pulses a second at a wavelength of ' + fx(q[1], 1) + ' cm'; };
    return mc(r, { prompt: 'A Doppler radar for ' + r.pick(['an airport', 'a coast where tropical storms come ashore', 'a wide plain with violent storms']) + ' must show every echo out to ' + X + ' km in its true place and measure speeds of up to ' + V + ' m/s without folding. Radio waves travel at ' + a7Light + '. Which setting does both?',
      right: say([f, L]), wrong: bad.map(say),
      hints: ['Test each setting against both demands. The range depends only on the number of pulses a second.', 'The limits are ' + tex('c/(2\\,\\mathrm{PRF})') + ' for the range and ' + tex('\\mathrm{PRF}\\,\\lambda/4') + ' for the speed.'],
      why: 'With ' + a7N(f) + ' pulses a second at ' + fx(L, 1) + ' cm the limits are ' + tex('\\dfrac{3.00\\times10^8}{2 \\times ' + a7M(f) + '}') + ' m, or ' + fx(range([f, L]), 0) + ' km, and ' + tex('\\dfrac{' + a7M(f) + ' \\times ' + fx(L / 100, 3) + '}{4} = ' + fx(speed([f, L]), 1)) + ' m/s. The others reach ' +
        bad.map(function (q, i) { return (i === 2 ? 'and ' : '') + fx(range(q), 0) + ' km and ' + fx(speed(q), 1) + ' m/s (' + a7N(q[0]) + ' pulses, ' + fx(q[1], 1) + ' cm)'; }).join(', ') + '. Each of them misses at least one demand.',
      meta: { kind: kind } });
  };

  // the two relations of the lesson: [a, b, as math]
  const a7Z = [[300, 1.4, tex('Z = 300R^{1.4}')], [200, 1.6, tex('Z = 200R^{1.6}')]];
  const a7Units = 'Here ' + tex('Z') + ' is in mm⁶/m³ and ' + tex('R') + ' in mm/h, and radars report ' + tex('10\\log_{10} Z') + ' in dBZ.';
  const a7R = function (dbz, z) { return Math.pow(Math.pow(10, dbz / 10) / z[0], 1 / z[1]); };
  const a7Sum = function (dbz, z, R) { return tex('\\left(\\dfrac{10^{' + fx(dbz / 10, 2).replace(/0$/, '') + '}}{' + z[0] + '}\\right)^{1/' + z[1] + '} = ' + R); };
  G['A7-07'] = function (r) {
    const kind = r.pick(['hail limit', 'five scans', 'radar out of tune', 'two relations', 'which relation fits']);
    if (kind === 'hail limit') {
      const cap = r.pick([51, 53, 53, 55]), z = r.int(45, 64), t = r.int(5, 24), used = Math.min(z, cap), R = a7R(used, a7Z[0]), d = R * t / 60, full = a7R(z, a7Z[0]) * t / 60;
      if (Math.abs(z - cap) < 2 || fx(roundTo(R, 1) * t / 60, 1) !== fx(d, 1)) again();
      return num({ prompt: 'To turn echoes into rain, a radar uses ' + a7Z[0][2] + '. ' + a7Units + ' Because hail sends back far more than rain does, it counts every echo above ' + cap + ' dBZ as if it were ' + cap + ' dBZ. The core of a storm with an echo of ' + z + ' dBZ stands over ' + r.pick(['a village', 'a reservoir', 'a rain gauge']) + ' for ' + t + ' minutes. How much rain does the radar add up there in that time? Answer in millimeters to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: 'mm', hints: ['Which reflectivity goes into the relation here: the one that was measured, or the limit?', tex('R = (Z/300)^{1/1.4}') + ' gives millimeters per hour. Multiply by the minutes over 60.'],
        why: (z > cap ? 'The echo is above the limit, so ' + cap + ' dBZ counts: ' : 'The echo is below the limit, so it counts in full: ') + a7Sum(used, a7Z[0], fx(R, 1)) + ' mm/h, and ' + tex(fx(R, 1) + ' \\times ' + t + '/60 = ' + fx(d, 1)) + ' mm. ' + (z > cap ? 'Without the limit the radar would claim ' + fx(full, 1) + ' mm, much of it an effect of ice and not of rain.' : 'At the limit of ' + cap + ' dBZ the rate would be ' + fx(a7R(cap, a7Z[0]), 0) + ' mm/h, the most that this radar ever reports.'),
        meta: { kind: kind, py: 'earth.rain_rate(min(' + z + ', ' + cap + '), 300, 1.4) * ' + t + ' / 60' } });
    }
    if (kind === 'five scans') {
      const rel = r.pick([a7Z[0], a7Z[0], a7Z[1]]), dt = r.pick([4, 5, 6, 10]), top = r.int(42, 50), z = [top - r.int(8, 16), top - r.int(2, 7), top, top - r.int(3, 8), top - r.int(9, 18)], R = z.map(function (x) { return a7R(x, rel); }), d = E().sum(R) * dt / 60, m = E().mean(z), flat = a7R(m, rel) * 5 * dt / 60;
      if (z[1] === z[3] || fx(E().sum(R.map(function (x) { return roundTo(x, 1); })) * dt / 60, 1) !== fx(d, 1)) again();
      return num({ prompt: 'A radar looks at a small river basin every ' + dt + ' minutes. As a storm crosses it, five scans in a row show ' + a7List(z) + ' dBZ. Let each scan stand for ' + dt + ' minutes, and use ' + rel[2] + '. ' + a7Units + ' How much rain falls on the basin in these ' + 5 * dt + ' minutes? Answer in millimeters to one decimal place.',
        answer: d, dp: 1, tol: 0.1, unit: 'mm', hints: ['Rain adds up, and decibels do not. Turn each scan into a rain rate first.', 'Add the five rates and multiply by ' + dt + '/60 of an hour.'],
        why: 'The rates are ' + a7List(R.map(function (x) { return fx(x, 1); })) + ' mm/h, and ' + tex('(' + R.map(function (x) { return fx(x, 1); }).join(' + ') + ') \\times ' + dt + '/60 = ' + fx(d, 1)) + ' mm. The average of the five reflectivities, ' + fx(m, 1) + ' dBZ, would give only ' + fx(flat, 1) + ' mm, because the strongest echoes bring far more than their share.',
        meta: { kind: kind, py: 'sum(earth.rain_rate(z, ' + rel[0] + ', ' + rel[1] + ') for z in ' + JSON.stringify(z) + ') / (60 / ' + dt + ')' } });
    }
    if (kind === 'radar out of tune') {
      const rel = r.pick(a7Z), e = r.step(1, 4.5, 0.5), low = r.int(0, 1) === 1, f = Math.pow(10, (low ? -1 : 1) * e / (10 * rel[1])), p = 100 * Math.abs(f - 1);
      return num({ prompt: 'A check against a metal sphere of known size shows that a radar reads every echo ' + fx(e, 1) + ' dB too ' + (low ? 'weak' : 'strong') + '. Its rain rates come from ' + rel[2] + '. ' + a7Units + ' By what percentage are its rain rates too ' + (low ? 'low' : 'high') + '? Answer in percent to one decimal place.',
        answer: p, dp: 1, tol: 0.1, unit: '%', hints: ['An error in decibels is a factor in ' + tex('Z') + ', the same for weak and strong echoes.', 'The factor in ' + tex('Z') + ' is ' + tex('10^{' + (low ? '-' : '') + '\\Delta/10}') + ', with ' + tex('\\Delta') + ' the error in dB. The rain rate changes by its power ' + tex('1/' + rel[1]) + '.'],
        why: 'The rain rates come out ' + tex('10^{' + (low ? '-' : '') + fx(e / 10, 2) + '/' + rel[1] + '} = ' + fx(f, 4)) + ' times the true ones, which is ' + fx(p, 1) + '% too ' + (low ? 'low' : 'high') + '. The error is a share of the rain, so it does the most harm in the heaviest storms.',
        meta: { kind: kind, py: '100 * abs(earth.rain_rate(40 ' + (low ? '-' : '+') + ' ' + e + ', ' + rel[0] + ', ' + rel[1] + ') / earth.rain_rate(40, ' + rel[0] + ', ' + rel[1] + ') - 1)' } });
    }
    if (kind === 'two relations') {
      const s = r.pick([['Steady rain from a warm front', 'Thunderstorm on a summer evening'], ['Rain behind a squall line', 'Core of the squall line']]), z = [r.int(24, 33), r.int(42, 52)], A = z.map(function (x) { return [a7R(x, a7Z[0]), a7R(x, a7Z[1])]; });
      return tb({ prompt: 'Two relations between reflectivity and rain are in common use: ' + a7Z[0][2] + ' for storms and ' + a7Z[1][2] + ' for steady rain. ' + a7Units + ' Fill in the rain rate that each relation gives for the two echoes, in mm/h to one decimal place.',
        header: ['Echo', 'Reflectivity (dBZ)', 'From ' + a7Z[0][2] + ' (mm/h)', 'From ' + a7Z[1][2] + ' (mm/h)'], rows: z.map(function (x, i) { return [s[i], String(x), a7Cell(A[i][0], 1), a7Cell(A[i][1], 1)]; }),
        hints: ['Undo the logarithm first: ' + tex('Z = 10^{\\mathrm{dBZ}/10}') + '.', 'Then ' + tex('R = (Z/300)^{1/1.4}') + ' or ' + tex('R = (Z/200)^{1/1.6}') + '.'],
        why: z.map(function (x, i) { return 'At ' + x + ' dBZ: ' + a7Sum(x, a7Z[0], fx(A[i][0], 1)) + ' and ' + a7Sum(x, a7Z[1], fx(A[i][1], 1)) + ' mm/h. '; }).join('') + 'The two relations agree near 37 dBZ. Below that the first gives less rain than the second, and above it more.',
        meta: { kind: kind, py: '[earth.rain_rate(z, a, b) for z in (' + z.join(', ') + ') for a, b in ((300, 1.4), (200, 1.6))]' } });
    }
    // which relation comes closer to a gauge, and on which side of it: the two judgments give four statements
    const z = r.pick([r.int(24, 31), r.int(43, 51), r.int(43, 51)]), t = z < 35 ? r.pick([60, 90, 120, 150]) : r.pick([12, 15, 18, 20, 24, 30]), a = a7R(z, a7Z[0]) * t / 60, b = a7R(z, a7Z[1]) * t / 60, gap = Math.abs(a - b), lo = Math.min(a, b), g = roundTo(r.pick([lo - gap * r.step(0.3, 1.2, 0.1), lo + gap * r.step(0.15, 0.35, 0.05), lo + gap * r.step(0.65, 0.85, 0.05), lo + gap * r.step(1.3, 2.2, 0.1)]), 1);
    const first = Math.abs(a - g) < Math.abs(b - g), high = (first ? a : b) > g;
    if (g < 1 || Math.abs(Math.abs(a - g) - Math.abs(b - g)) < 0.25 * gap || Math.abs((first ? a : b) - g) < 0.12 || fx(a, 1) === fx(g, 1) || fx(b, 1) === fx(g, 1)) again();
    const say = function (p, q) { return a7Z[p ? 0 : 1][2] + ' comes closer, and it gives too ' + (q ? 'much' : 'little') + ' rain.'; };
    return mc(r, { prompt: 'The radar echo above a rain gauge holds steady at ' + z + ' dBZ for ' + t + ' minutes, and the gauge catches ' + fx(g, 1) + ' mm in that time. Compare two relations with it: ' + a7Z[0][2] + ' and ' + a7Z[1][2] + '. ' + a7Units + ' Which statement is true?',
      right: say(first, high), wrong: [say(first, !high), say(!first, high), say(!first, !high)],
      hints: ['Turn the echo into a depth of rain twice, once with each relation.', 'The depth is the rain rate times the minutes over 60. Then compare both depths with the gauge.'],
      why: 'The first relation gives ' + tex(fx(a7R(z, a7Z[0]), 2) + ' \\times ' + t + '/60 = ' + fx(a, 1)) + ' mm and the second ' + tex(fx(a7R(z, a7Z[1]), 2) + ' \\times ' + t + '/60 = ' + fx(b, 1)) + ' mm, against ' + fx(g, 1) + ' mm in the gauge. One gauge does not settle which relation is better: the sizes of the drops change from storm to storm.',
      meta: { kind: kind } });
  };
