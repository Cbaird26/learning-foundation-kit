  // ---------------------------------------------------------------------------------------------------------------------
  // C4, oceanography: density of seawater and salt budgets, waves in deep and shallow water, tides from two constituents
  // ---------------------------------------------------------------------------------------------------------------------
  // a number with its commas and d decimals: 2,800 in text and 2{,}800 in math; a negative one with a true minus sign in text
  const c4N = function (x, d) { return Number(fx(x, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0 }).replace('-', '\u2212'); };
  const c4M = function (x, d) { return c4N(x, d).replace(/,/g, '{,}').replace('\u2212', '-'); };
  const c4Neg = function (x, d) { return x < 0 ? '(' + fx(x, d) + ')' : fx(x, d); };                        // a negative number inside a sum
  const c4Three = function (x) { const e = Math.floor(Math.log10(x) + 1e-12), k = Math.pow(10, Math.max(0, e - 2)); return c4M(k * roundTo(x / k, Math.max(0, 2 - e)), Math.max(0, 2 - e)); };   // 4,310 with three figures, as math
  const c4Rho = function (T, S) { return 1027 - 0.17 * (T - 10) + 0.78 * (S - 35); };
  const c4Line = 'Near 10 °C the density of seawater at the surface is close to ' + tex('\\rho = 1027 - 0.17\\,(T - 10) + 0.78\\,(S - 35)') + ' kg/m³, with the temperature ' + tex('T') + ' in °C and the salinity ' + tex('S') + ' in grams of salt per kilogram. ';
  const c4Sum = function (T, S) { return '1027 - 0.17 \\times ' + c4Neg(T - 10, 1) + ' + 0.78 \\times ' + c4Neg(S - 35, 1); };
  G['C4-03'] = function (r) {
    const kind = r.pick(['density', 'equal density', 'salt stays', 'through the strait', 'three layers']);
    if (kind === 'density') {
      const T = r.step(4, 16, 0.1), S = r.step(33, 37, 0.1), d = c4Rho(T, S), a = -0.17 * (T - 10), b = 0.78 * (S - 35);
      if (Math.abs(T - 10) < 0.6 || Math.abs(S - 35) < 0.25) again();
      return num({ prompt: r.pick(['A bucket of surface water', 'A bottle filled just below the surface']) + ' has a temperature of ' + fx(T, 1) + ' °C and a salinity of ' + fx(S, 1) + ' g/kg. ' + c4Line + 'What is its density? Answer in kg/m³, to two decimal places.',
        answer: d, dp: 2, unit: 'kg/m³', hints: ['Find the two differences first, from 10 °C and from 35 g/kg. Each may be negative.', 'Warmth makes water lighter and salt makes it heavier.'],
        why: tex('\\rho = ' + c4Sum(T, S) + ' = ' + fx(d, 2)) + ' kg/m³. Being ' + (T > 10 ? 'warmer' : 'colder') + ' than 10 °C ' + (a < 0 ? 'takes away ' : 'adds ') + fx(Math.abs(a), 2) + ', and being ' + (S > 35 ? 'saltier' : 'fresher') + ' than 35 g/kg ' + (b < 0 ? 'takes away ' : 'adds ') + fx(Math.abs(b), 2) + '.',
        meta: { kind: kind, py: '1027 + 1.7 - 27.3 - 0.17 * ' + T + ' + 0.78 * ' + S } });
    }
    if (kind === 'equal density') {
      const T1 = r.step(5, 13, 0.1), S1 = r.step(34, 36, 0.1), S2 = roundTo(S1 + r.step(0.3, 1.4, 0.1) * (r.int(0, 2) ? 1 : -1), 1), T2 = T1 + 0.78 * (S2 - S1) / 0.17, salty = S2 > S1;
      if (T2 < 4 || T2 > 16) again();          // the formula is good to 0.25 kg/m³ between 4 and 16 °C, as the lesson says
      return num({ prompt: 'A basin is filled with water of ' + fx(T1, 1) + ' °C and ' + fx(S1, 1) + ' g/kg. ' + (salty ? 'Saltier' : 'Fresher') + ' water, with ' + fx(S2, 1) + ' g/kg, flows in from the side. ' + c4Line + 'At what temperature would the ' + (salty ? 'saltier' : 'fresher') + ' water have just the same density as the water in the basin? Answer in degrees Celsius, to one decimal place.',
        answer: T2, dp: 1, tol: 0.1, unit: '°C', hints: ['How much density does the difference in salinity ' + (salty ? 'add' : 'take away') + '?', 'Each degree of warming takes away 0.17 kg/m³. How many degrees make up for the salt?'],
        why: 'The salt makes a difference of ' + tex('0.78 \\times ' + fx(Math.abs(S2 - S1), 1) + ' = ' + fx(0.78 * Math.abs(S2 - S1), 3)) + ' kg/m³, which is worth ' + tex(fx(0.78 * Math.abs(S2 - S1), 3) + '/0.17 = ' + fx(Math.abs(T2 - T1), 2)) + ' degrees. So ' + tex('T = ' + fx(T1, 1) + (salty ? ' + ' : ' - ') + fx(Math.abs(T2 - T1), 2) + ' = ' + fx(T2, 1)) + ' °C. If the ' + (salty ? 'saltier' : 'fresher') + ' water is colder than that it sinks under the water of the basin, and if it is warmer it spreads over the top.',
        meta: { kind: kind, py: 'earth.solve(lambda x: (0.78 * ' + S2 + ' - 0.17 * x) - (0.78 * ' + S1 + ' - 0.17 * ' + T1 + '), -40, 60)' } });
    }
    if (kind === 'salt stays') {
      const scene = r.pick(['lagoon', 'estuary', 'ice']);
      if (scene === 'lagoon') {
        const d1 = r.step(0.8, 3, 0.05), d2 = roundTo(d1 * r.step(0.35, 0.85, 0.01), 2), S = r.step(33, 38, 0.5), out = S * d1 / d2;
        if (d1 - d2 > 0.9) again();             // a dry summer takes a centimeter a day at most
        return num({ prompt: 'A sandbar cuts off a lagoon from the sea. The lagoon is ' + fx(d1, 2) + ' m deep, has steep sides, and holds water with a salinity of ' + fx(S, 1) + ' g/kg. In a dry summer it shrinks to a depth of ' + fx(d2, 2) + ' m, and no water flows in or out. What is its salinity then? Ignore the small change in density. Answer in g/kg, to one decimal place.',
          answer: out, dp: 1, unit: 'g/kg', hints: ['Water leaves as vapor. What happens to the salt?', 'The depth times the salinity must stay the same.'],
          why: tex('\\dfrac{' + fx(S, 1) + ' \\times ' + fx(d1, 2) + '}{' + fx(d2, 2) + '} = ' + fx(out, 1)) + ' g/kg. All of the salt is still there, dissolved in less water.', meta: { kind: kind, py: S + ' / (' + d2 + ' / ' + d1 + ')' } });
      }
      if (scene === 'estuary') {
        const a = r.step(0.5, 6, 0.1), b = r.step(2, 14, 0.1), S = r.step(31, 36, 0.1), out = S * b / (a + b);
        if (a > 0.5 * b || out > 32) again();   // a flood does not double the water of a bay
        return num({ prompt: 'After heavy rain a river pours ' + fx(a, 1) + ' million m³ of fresh water into a bay that holds ' + fx(b, 1) + ' million m³ of seawater with a salinity of ' + fx(S, 1) + ' g/kg. Take the river water as free of salt, and suppose that the two mix completely before any water leaves. What is the salinity of the mixture? Ignore the small difference in density. Answer in g/kg, to one decimal place.',
          answer: out, dp: 1, unit: 'g/kg', hints: ['The river adds water but no salt.', 'Spread the salt of the seawater through the whole volume.'],
          why: tex('\\dfrac{' + fx(b, 1) + ' \\times ' + fx(S, 1) + '}{' + fx(a, 1) + ' + ' + fx(b, 1) + '} = ' + fx(out, 1)) + ' g/kg. The salt is only that of the seawater, spread through more water. A plain average of 0 and ' + fx(S, 1) + ' would be right only for equal volumes.', meta: { kind: kind, py: S + ' * (1 - ' + a + ' / (' + a + ' + ' + b + '))' } });
      }
      const S = r.step(32, 35.5, 0.1), ice = r.step(120, 400, 10), si = r.step(3, 9, 0.5), out = (1000 * S - ice * si) / (1000 - ice);
      return num({ prompt: 'In a polar bay 1,000 kg of seawater with a salinity of ' + fx(S, 1) + ' g/kg freezes in part. The ' + ice + ' kg of sea ice that forms keeps ' + fx(si, 1) + ' g of salt per kilogram, and the rest of the salt stays in the water. What is the salinity of the water that is left? Answer in g/kg, to one decimal place.',
        answer: out, dp: 1, unit: 'g/kg', hints: ['How many grams of salt were there at the start, and how many went into the ice?', 'Divide the salt that is left by the kilograms of water that are left.'],
        why: tex('\\dfrac{1{,}000 \\times ' + fx(S, 1) + ' - ' + ice + ' \\times ' + fx(si, 1) + '}{1{,}000 - ' + ice + '} = \\dfrac{' + c4M(1000 * S - ice * si) + '}{' + (1000 - ice) + '} = ' + fx(out, 1)) + ' g/kg. Water this cold and salty is dense and sinks, which is how some of the densest water in the ocean is made.',
        meta: { kind: kind, py: S + ' + ' + ice + ' * (' + S + ' - ' + si + ') / (1000 - ' + ice + ')' } });
    }
    if (kind === 'through the strait') {
      // a sea that loses water to the air (saltier water leaves below) or one that rivers fill (fresher water leaves at the top)
      // a dry sea counts in million m³/s; the rivers of one sea bring less than the Amazon's 200,000 m³/s, so the second kind counts in m³/s
      const dry = r.int(0, 1) === 1, Si = r.step(35.4, 36.8, 0.1), So = roundTo(dry ? Si + r.step(1.2, 4, 0.1) : Si - r.step(8, 19, 0.1), 1), unit = dry ? 'million m³/s' : 'm³/s';
      const say = function (x, d) { return dry ? fx(x, d) : c4N(x); }, math = function (x, d) { return dry ? fx(x, d) : c4M(x); }, three = function (x) { return dry ? sg(x, 3) : c4Three(x); };
      const sea = dry ? 'An invented sea in a dry climate loses more water to the air than rain and rivers bring. Ocean water with a salinity of ' + fx(Si, 1) + ' g/kg flows in at the top of its strait, and water with ' + fx(So, 1) + ' g/kg flows out below. ' :
        'Large rivers bring an invented sea more water than it loses to the air. Water with a salinity of ' + fx(So, 1) + ' g/kg flows out at the top of its strait, and ocean water with ' + fx(Si, 1) + ' g/kg flows in below. ', steady = 'The amounts of water and of salt in the sea do not change over the years. ';
      if (r.int(0, 1)) {
        const qi = dry ? r.step(0.4, 1.8, 0.05) : r.step(15000, 90000, 1000), qo = qi * Si / So, net = Math.abs(qo - qi);
        if (!dry && net > 1e5) again();
        return num({ prompt: sea + 'The inflow from the ocean is ' + say(qi, 2) + ' ' + unit + '. ' + steady + 'How large is the outflow? Answer in ' + unit + ', to three significant figures.', answer: qo, sf: 3, unit: unit,
          hints: ['The salt that comes in must equal the salt that goes out.', 'The amount of salt goes with the flow times the salinity.'],
          why: tex('\\dfrac{' + math(qi, 2) + ' \\times ' + fx(Si, 1) + '}{' + fx(So, 1) + '} = ' + three(qo)) + ' ' + unit + '. The difference, about ' + (dry ? sg(net, 2) : c4N(roundTo(net, -3))) + ' ' + unit + ', is the water that ' + (dry ? 'the sea loses to the air beyond what rain and rivers bring.' : 'rivers and rain bring beyond what the sea loses to the air.'),
          meta: { kind: kind, py: qi + ' / (' + So + ' / ' + Si + ')' } });
      }
      const net = dry ? r.step(0.02, 0.09, 0.005) : r.step(8000, 90000, 1000), qi = net * So / Math.abs(So - Si);
      return num({ prompt: sea + (dry ? 'The net loss of water to the air is ' : 'The net gain of fresh water is ') + say(net, 3) + ' ' + unit + '. ' + steady + 'How large must the inflow from the ocean be? Answer in ' + unit + ', to three significant figures.', answer: qi, sf: 3, unit: unit,
        hints: ['Write one balance for water and one for salt. The outflow is the inflow ' + (dry ? 'minus the net loss.' : 'plus the net gain.'), 'Flow times salinity must be the same for the inflow and the outflow.'],
        why: 'With inflow ' + tex('Q') + ', the salt balance is ' + tex(fx(Si, 1) + '\\,Q = ' + fx(So, 1) + '\\,(Q ' + (dry ? '-' : '+') + ' ' + math(net, 3) + ')') + ', so ' + tex('Q = \\dfrac{' + fx(So, 1) + ' \\times ' + math(net, 3) + '}{' + (dry ? fx(So, 1) + ' - ' + fx(Si, 1) : fx(Si, 1) + ' - ' + fx(So, 1)) + '} = ' + three(qi)) + ' ' + unit + '. ' +
          (dry ? 'That is ' + fx(qi / net, 0) + ' times the water that is lost, because the outflow is only a little saltier than the inflow and must be large to carry the salt away.' : 'The outflow is larger than that by the ' + c4N(net) + ' m³/s of fresh water that the rivers bring.'),
        meta: { kind: kind, py: net + ' / abs(1 - ' + Si + ' / ' + So + ')' } });
    }
    const w = [0, 1, 2].map(function (i) { const T = r.step(4, 16, 0.1), S = r.step(33.2, 36.8, 0.1); return { name: 'Sample ' + (i + 1), T: T, S: S, d: c4Rho(T, S) }; });
    const byRho = w.slice().sort(function (a, b) { return a.d - b.d; }), rank = function (x) { return byRho.indexOf(x) + 1; }, salt = w.reduce(function (a, b) { return b.S > a.S ? b : a; }), cold = w.reduce(function (a, b) { return b.T < a.T ? b : a; });
    if (byRho[1].d - byRho[0].d < 0.25 || byRho[2].d - byRho[1].d < 0.25 || salt === cold || w.some(function (x) { const u = 100 * x.d; return Math.abs(u - Math.floor(u) - 0.5) < 0.05; })) again();
    return tb({ prompt: 'Three samples of seawater are poured gently into a tall glass tank and settle in layers without mixing. ' + c4Line + 'Find the density of each sample to two decimal places, and number the layers from 1 at the top to 3 at the bottom.',
      header: ['Water', 'Temperature (°C)', 'Salinity (g/kg)', 'Density (kg/m³)', 'Layer'], rows: w.map(function (x) { return [x.name, fx(x.T, 1), fx(x.S, 1), { v: x.d, dp: 2 }, { v: rank(x), dp: 0, tol: 0.5 }]; }),
      hints: ['Put each temperature and salinity into the formula.', 'The lightest water ends up on top.'],
      why: w.map(function (x) { return x.name + ': ' + tex(c4Sum(x.T, x.S) + ' = ' + fx(x.d, 2)) + ' kg/m³.'; }).join(' ') + ' ' + byRho[2].name + ' is the heaviest and lies at the bottom' + (byRho[2] === salt ? '. It is the saltiest, but not the coldest.' : byRho[2] === cold ? '. It is the coldest, but not the saltiest.' : ', although it is neither the saltiest nor the coldest.'),
      meta: { kind: kind, py: '[' + w.map(function (x) { return '1027 + 1.7 - 27.3 - 0.17 * ' + x.T + ' + 0.78 * ' + x.S + ', ' + rank(x); }).join(', ') + ']' } });
  };

  const c4Deep = 'Where the water is deeper than half a wavelength, ' + tex('c = \\dfrac{gT}{2\\pi}') + ' and ' + tex('L = \\dfrac{gT^2}{2\\pi}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '. ';
  G['C4-07'] = function (r) {
    const kind = r.pick(['deep water', 'period of a swell', 'tsunami', 'onto the shoal', 'fastest wave']), g = 9.81, tau = 2 * Math.PI;
    if (kind === 'deep water') {
      const T = r.step(8, 19, 0.5), L = g * T * T / tau, c = g * T / tau, len = r.int(0, 1) === 1, ts = String(T);
      return num({ prompt: 'A swell with a period of ' + ts + ' s crosses the open ocean. ' + c4Deep + (len ? 'How far apart are its crests? Answer in meters, to three significant figures.' : 'How fast do its crests move? Answer in meters per second, to one decimal place.'),
        answer: len ? L : c, sf: len ? 3 : null, dp: len ? null : 1, unit: len ? 'm' : 'm/s', hints: ['In deep water the period alone sets the speed and the length of a wave.', len ? 'Square the period before you multiply.' : 'Longer periods mean faster waves.'],
        why: tex(len ? 'L = \\dfrac{9.81 \\times ' + ts + '^2}{2\\pi} = ' + c4Three(L) : 'c = \\dfrac{9.81 \\times ' + ts + '}{2\\pi} = ' + fx(c, 1)) + (len ? ' m. ' : ' m/s. ') + 'For this swell the sea counts as deep wherever there is more than ' + fx(L / 2, 0) + ' m of water.',
        meta: { kind: kind, py: len ? 'earth.wavelength(' + ts + ', 5000) * 9.81 / earth.GRAVITY' : 'earth.wave_speed(' + ts + ', 5000) * 9.81 / earth.GRAVITY' } });
    }
    if (kind === 'period of a swell') {
      const L = r.int(100, 480), T = Math.sqrt(tau * L / g);          // from 8 s up: shorter waves are not swell
      return num({ prompt: r.pick(['A picture from a satellite shows', 'From an airplane a pilot sees']) + ' a swell in the open ocean with crests ' + L + ' m apart. Where the water is deeper than half a wavelength, ' + tex('L = \\dfrac{gT^2}{2\\pi}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + '. What is the period of the swell? Answer in seconds, to one decimal place.',
        answer: T, dp: 1, unit: 's', hints: ['Solve the formula for ' + tex('T^2') + ' first.', 'Then take the square root.'],
        why: tex('T = \\sqrt{\\dfrac{2\\pi \\times ' + L + '}{9.81}} = ' + fx(T, 1)) + ' s. ' + (T > 12 ? 'Periods this long come from large storms, often far away.' : 'A crest passes a fixed buoy once in that time, and the period stays the same all the way to the beach.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: earth.wavelength(T, 9000) * 9.81 / earth.GRAVITY - ' + L + ', 1, 40)' } });
    }
    if (kind === 'tsunami') {
      const rule = 'A tsunami is so long that even the deep ocean is shallow for it, so its speed is ' + tex('c = \\sqrt{gh}') + ', with ' + tex('g = 9.81\\ \\mathrm{m/s^2}') + ' and ' + tex('h') + ' the depth of the water. ', D = r.step(700, 6500, 50);
      if (r.int(0, 1)) {
        const h = r.step(3000, 5200, 50), c = Math.sqrt(g * h), t = D * 1000 / c / 3600;
        return num({ prompt: 'An earthquake under the sea sends out a tsunami. An island lies ' + c4N(D) + ' km away, across ocean that is ' + c4N(h) + ' m deep on average. ' + rule + 'How many hours does the tsunami take to reach the island? Answer to two decimal places.',
          answer: t, dp: 2, tol: 0.01, unit: 'hours', hints: ['Find the speed in meters per second first, and keep a decimal of it.', 'Divide the distance in meters by the speed, and turn the seconds into hours.'],
          why: tex('c = \\sqrt{9.81 \\times ' + c4M(h) + '} = ' + fx(c, 1)) + ' m/s, and ' + tex('\\dfrac{' + c4M(D * 1000) + '}{' + fx(c, 1) + ' \\times 3{,}600} = ' + fx(t, 2)) + ' hours. A coast close to the earthquake has only minutes, so strong or long shaking there means going to high ground at once, without waiting for a warning.',
          meta: { kind: kind, py: D + ' / (math.sqrt(9.81 * ' + h + ') * 3.6)' } });
      }
      const h0 = r.step(3000, 5200, 50), t = roundTo(D * 1000 / Math.sqrt(g * h0) / 3600, 2), c = D * 1000 / (t * 3600), h = c * c / g;
      return num({ prompt: 'The first wave of a tsunami crosses ' + c4N(D) + ' km of open ocean in ' + fx(t, 2) + ' hours. ' + rule + 'What average depth does this crossing point to? Answer in meters, to three significant figures.',
        answer: h, sf: 3, unit: 'm', hints: ['How fast did the wave travel, in meters per second?', 'Square the speed and divide by ' + tex('g') + '.'],
        why: tex('c = \\dfrac{' + c4M(D * 1000) + '}{' + fx(t, 2) + ' \\times 3{,}600} = ' + fx(c, 1)) + ' m/s, and ' + tex('h = \\dfrac{c^2}{g} = \\dfrac{' + fx(c, 1) + '^2}{9.81} = ' + c4Three(h)) + ' m. The wave feels the whole depth of the ocean, which is why its speed tells the depth.',
        meta: { kind: kind, py: '(' + D + ' / ' + t + ' / 3.6) ** 2 / 9.81' } });
    }
    if (kind === 'onto the shoal') {
      const T = r.step(9, 18, 0.5), h = r.step(1.5, 5, 0.5), cd = g * T / tau, Ld = cd * T, cs = Math.sqrt(g * h), Ls = cs * T, ts = String(T);
      if (h / Ls > 0.047) again();
      const three = function (x) { return { v: x, dp: Math.max(0, 2 - Math.floor(Math.log10(x))), tol: Number((0.0098 * x).toPrecision(3)) }; };
      return tb({ prompt: 'A swell with a period of ' + ts + ' s comes in from the open ocean and passes over a shoal where the water is ' + fx(h, 1) + ' m deep. ' + c4Deep + 'Where the water is shallower than a twentieth of a wavelength, as it is over this shoal, ' + tex('c = \\sqrt{gh}') + ' and ' + tex('L = cT') + '. Fill in the speed and the wavelength in both places, to three significant figures.',
        header: ['Place', 'Speed (m/s)', 'Wavelength (m)'], rows: [['Open ocean', three(cd), three(Ld)], ['Over the shoal', three(cs), three(Ls)]],
        hints: ['In deep water the depth does not matter, and in shallow water the period does not matter for the speed.', 'The period is the same in both places.'],
        why: 'In the open ocean ' + tex('c = \\dfrac{9.81 \\times ' + ts + '}{2\\pi} = ' + sg(cd, 3)) + ' m/s and ' + tex('L = \\dfrac{9.81 \\times ' + ts + '^2}{2\\pi} = ' + sg(Ld, 3)) + ' m. Over the shoal ' + tex('c = \\sqrt{9.81 \\times ' + fx(h, 1) + '} = ' + sg(cs, 3)) + ' m/s and ' + tex('L = \\sqrt{9.81 \\times ' + fx(h, 1) + '} \\times ' + ts + ' = ' + sg(Ls, 3)) + ' m. The waves slow down and crowd together, and because each carries its energy in a shorter space they grow taller.',
        meta: { kind: kind, py: '[9.81 / math.tau * ' + ts + ', earth.wavelength(' + ts + ', 5000) * 9.81 / earth.GRAVITY, (9.81 * ' + h + ') ** 0.5, ' + ts + ' * (9.81 * ' + h + ') ** 0.5]' } });
    }
    // four waves: a long swell and a short one in deep water, a tsunami on a shelf, and the longest swell of all on a shoal
    const T1 = r.step(12, 18, 1), T2 = r.step(7, 10, 1), T3 = T1 + r.int(1, 3), h1 = r.step(3000, 4500, 100), h2 = h1 + r.step(400, 1500, 100), hs = r.step(15, 110, 5), h3 = r.step(1.5, 4, 0.5);
    const four = [{ t: 'A swell with a period of ' + T1 + ' s where the sea is ' + c4N(h1) + ' m deep', v: g * T1 / tau, s: 'c = \\dfrac{9.81 \\times ' + T1 + '}{2\\pi} = ' }, { t: 'A swell with a period of ' + T2 + ' s where the sea is ' + c4N(h2) + ' m deep', v: g * T2 / tau, s: 'c = \\dfrac{9.81 \\times ' + T2 + '}{2\\pi} = ' },
      { t: 'A tsunami with a period of 1,200 s where the sea is ' + hs + ' m deep', v: Math.sqrt(g * hs), s: 'c = \\sqrt{9.81 \\times ' + hs + '} = ' }, { t: 'A swell with a period of ' + T3 + ' s where the sea is ' + fx(h3, 1) + ' m deep', v: Math.sqrt(g * h3), s: 'c = \\sqrt{9.81 \\times ' + fx(h3, 1) + '} = ' }];
    const best = four.slice().sort(function (a, b) { return b.v - a.v; });
    if (best[0].v < 1.15 * best[1].v || h3 / (T3 * Math.sqrt(g * h3)) > 0.047) again();
    return mc(r, { prompt: 'Four waves travel in different places. ' + c4Deep + 'Where the water is shallower than a twentieth of a wavelength, ' + tex('c = \\sqrt{gh}') + '. One of these two rules holds for each wave here. Which wave travels fastest?', right: best[0].t, wrong: best.slice(1).map(function (q) { return q.t; }),
      hints: ['Decide for each wave whether the water is deep or shallow for it. The wavelength decides, not the depth alone.', 'In deep water the period sets the speed, and in shallow water the depth sets it.'],
      why: 'The two swells over thousands of meters of water are deep-water waves: ' + tex(four[0].s + fx(four[0].v, 1)) + ' m/s and ' + tex(four[1].s + fx(four[1].v, 1)) + ' m/s. The tsunami is hundreds of times as long as the sea there is deep, and ' + tex(four[2].s + fx(four[2].v, 1)) + ' m/s. The swell in ' + fx(h3, 1) + ' m of water feels the bottom, and ' + tex(four[3].s + fx(four[3].v, 1)) + ' m/s. Neither the greatest depth nor the longest period settles it alone.', meta: { kind: kind } });
  };

  // the parts of the tide: name for the reader, period in hours as the prompts print it
  const c4Parts = { M2: ['the main tide of the Moon', 12.42], S2: ['the main tide of the Sun', 12], K1: ['a daily tide', 23.93] };
  const c4Days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  G['C4-08'] = function (r) {
    const kind = r.pick(['height at a time', 'spring and neap', 'next high water', 'spring to spring', 'two parts']), cos = function (t, P) { return Math.cos(2 * Math.PI * t / P); };
    const A = r.step(0.4, 2.4, 0.01), B = roundTo(A * r.step(0.25, 0.48, 0.01), 2), low = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    if (kind === 'height at a time' || kind === 'two parts') {
      const two = kind === 'height at a time' && r.int(0, 2) === 0 ? 'K1' : 'S2', P = 12.42, Q = c4Parts[two][1], b0 = r.step(0.4, 5.6, 0.1);
      const term = function (a, t, p) { return fx(a, 2) + '\\cos\\dfrac{360^\\circ \\times ' + c4Neg(t, 1) + '}{' + fx(p, 2) + '}'; };
      const start = 'At a port the tide is the sum of two parts: ' + c4Parts.M2[0] + ', with an amplitude of ' + fx(A, 2) + ' m and a period of 12.42 h, and ' + c4Parts[two][0] + ', with an amplitude of ' + fx(B, 2) + ' m and a period of ' + fx(Q, 2) + ' h. The first is highest at ' + tex('t = 0') + ' and the second at ' + tex('t = ' + fx(b0, 1)) + ' h, so ' +
        tex('h = ' + fx(A, 2) + '\\cos\\dfrac{360^\\circ\\,t}{12.42} + ' + fx(B, 2) + '\\cos\\dfrac{360^\\circ\\,(t - ' + fx(b0, 1) + ')}{' + fx(Q, 2) + '}') + ' meters above mean sea level. ';
      const pyOne = function (a, t, p) { return a + ' * math.sin(math.radians(90 - 360 * (' + t + ') / ' + p + '))'; };
      if (kind === 'height at a time') {
        const t = r.step(1, 23.5, 0.5), m = A * cos(t, P), s = B * cos(t - b0, Q), h = m + s, bar = r.int(0, 1) ? r.step(1.4, 4.5, 0.1) : 0, out = bar + h;
        if (Math.abs(out) < 0.12 || (bar && out < 0.3)) again();
        return num({ prompt: start + (bar ? 'The sandbar at the harbor mouth lies ' + fx(bar, 1) + ' m below mean sea level. How deep is the water over it at ' + tex('t = ' + fx(t, 1)) + ' h? Answer in meters, to two decimal places.' : 'How high is the water at ' + tex('t = ' + fx(t, 1)) + ' h? Answer in meters, to two decimal places. The answer is negative if the water is below mean sea level.'),
          answer: out, dp: 2, tol: 0.01, unit: 'm', hints: ['Work out the two parts one at a time, with the calculator set to degrees.', bar ? 'Add the two parts, and then add the depth of the bar below mean sea level.' : 'Add the two parts. Each may be negative.'],
          why: tex(term(A, t, P) + ' = ' + fx(m, 3)) + ' m and ' + tex(term(B, t - b0, Q) + ' = ' + fx(s, 3)) + ' m. The sum is ' + tex(fx(m, 3) + ' + ' + c4Neg(s, 3) + ' = ' + fx(h, 2)) + ' m' + (bar ? ', and ' + tex(fx(bar, 1) + ' + ' + c4Neg(h, 2) + ' = ' + fx(out, 2)) + ' m of water' : '') + '. ' +
            (m * s < 0 ? 'The two parts work against each other at that hour.' : 'The two parts work together at that hour.') + ' With the calculator in radians both would come out wrong.',
          meta: { kind: kind, py: (bar ? bar + ' + ' : '') + pyOne(A, t, P) + ' + ' + pyOne(B, t + ' - ' + b0, Q) } });
      }
      const t1 = r.step(1, 11, 0.5), t2 = r.step(t1 + 3, 23.5, 0.5), rows = [t1, t2].map(function (t) { return { t: t, m: A * cos(t, P), s: B * cos(t - b0, Q) }; });
      const near = function (x) { const u = 100 * Math.abs(x); return Math.abs(u - Math.floor(u) - 0.5) < 0.06; };
      if (rows.some(function (q) { return near(q.m) || near(q.s) || roundTo(q.m, 2) + roundTo(q.s, 2) - roundTo(q.m + q.s, 2) > 0.004 || roundTo(q.m, 2) + roundTo(q.s, 2) - roundTo(q.m + q.s, 2) < -0.004 || Math.abs(q.s) < 0.02 || Math.abs(q.m) < 0.02; })) again();
      return tb({ prompt: start + 'Fill in each part and the height of the water at the two times, in meters to two decimal places. Write heights below mean sea level as negative numbers.',
        header: ['Time (h)', low(c4Parts.M2[0]) + ' (m)', low(c4Parts[two][0]) + ' (m)', 'Height of the water (m)'], rows: rows.map(function (q) { return [fx(q.t, 1), { v: q.m, dp: 2 }, { v: q.s, dp: 2 }, { v: roundTo(q.m, 2) + roundTo(q.s, 2), dp: 2, tol: 0.0101 }]; }),
        hints: ['Set the calculator to degrees. A whole turn of 360° is one period.', 'The height of the water is the sum of the two parts.'],
        why: rows.map(function (q) { return 'At ' + fx(q.t, 1) + ' h: ' + tex(term(A, q.t, P) + ' = ' + fx(q.m, 2)) + ', ' + tex(term(B, q.t - b0, Q) + ' = ' + fx(q.s, 2)) + ' and ' + tex(fx(q.m, 2) + ' + ' + c4Neg(q.s, 2) + ' = ' + fx(q.m + q.s, 2)) + ' m.'; }).join(' ') + ' Real tide tables add up dozens of such parts, each with its own period.',
        meta: { kind: kind, py: '[' + rows.map(function (q) { const a = pyOne(A, q.t, P), b = pyOne(B, q.t + ' - ' + b0, Q); return a + ', ' + b + ', ' + a + ' + ' + b; }).join(', ') + ']' } });
    }
    if (kind === 'spring and neap') {
      const way = r.pick(['spring', 'neap', 'back']), sp = 2 * (A + B), np = 2 * (A - B);
      if (way !== 'back') return num({ prompt: 'At a port the main tide of the Moon has an amplitude of ' + fx(A, 2) + ' m and the main tide of the Sun one of ' + fx(B, 2) + ' m. What is the range of the tide, from low water to high water, at ' + way + ' tides, when the two are ' + (way === 'spring' ? 'high together' : 'opposed, so that one is high while the other is low') + '? Leave out all smaller parts of the tide. Answer in meters, to two decimal places.',
        answer: way === 'spring' ? sp : np, dp: 2, unit: 'm', hints: ['An amplitude is measured from mean sea level, so it is only half of a range.', way === 'spring' ? 'When the two are high together their amplitudes add.' : 'When one is high while the other is low, the smaller takes away from the larger.'],
        why: tex('2 \\times (' + fx(A, 2) + (way === 'spring' ? ' + ' : ' - ') + fx(B, 2) + ') = ' + fx(way === 'spring' ? sp : np, 2)) + ' m. ' + (way === 'spring' ? 'This happens near new moon and full moon, when the Sun and the Moon pull along one line. A week later the range is only ' + fx(np, 2) + ' m.' : 'This happens near the quarter moons, when the Sun and the Moon pull at right angles. A week later the range is ' + fx(sp, 2) + ' m.'),
        meta: { kind: kind, py: '(' + A + (way === 'spring' ? ' + ' : ' - ') + B + ') - (-' + A + (way === 'spring' ? ' - ' : ' + ') + B + ')' } });
      const s1 = roundTo(sp, 1), n1 = roundTo(np, 1), sun = r.int(0, 1) === 1, a = sun ? (s1 - n1) / 4 : (s1 + n1) / 4;
      if (a < 0.1) again();
      return num({ prompt: 'A tide table for a port gives a range of ' + fx(s1, 1) + ' m at spring tides and ' + fx(n1, 1) + ' m at neap tides. Suppose that only the main tides of the Moon and of the Sun matter there. At spring tides they are high together, and at neap tides one is high while the other is low. What is the amplitude of the ' + (sun ? 'Sun\'s' : 'Moon\'s') + ' tide? Answer in meters, to two decimal places.',
        answer: a, dp: 2, unit: 'm', hints: ['A range is twice an amplitude. Write one equation for the spring tides and one for the neap tides.', (sun ? 'Subtract' : 'Add') + ' the two equations.'],
        why: 'With the amplitudes ' + tex('a_\\mathrm{M}') + ' and ' + tex('a_\\mathrm{S}') + ', ' + tex('2(a_\\mathrm{M} + a_\\mathrm{S}) = ' + fx(s1, 1)) + ' and ' + tex('2(a_\\mathrm{M} - a_\\mathrm{S}) = ' + fx(n1, 1)) + '. ' + (sun ? 'Subtracting' : 'Adding') + ' gives ' + tex('4a_\\mathrm{' + (sun ? 'S' : 'M') + '} = ' + fx(sun ? s1 - n1 : s1 + n1, 1)) + ', so ' + tex('a_\\mathrm{' + (sun ? 'S' : 'M') + '} = ' + fx(sun ? s1 - n1 : s1 + n1, 1) + '/4 = ' + fx(a, 2)) + ' m. The Moon\'s tide is the larger, because the Moon is so much nearer.',
        meta: { kind: kind, py: s1 + ' / 4 ' + (sun ? '-' : '+') + ' ' + n1 + ' / 4' } });
    }
    if (kind === 'next high water') {
      const m0 = r.step(20, 720, 5), t0 = m0 / 60, days = r.int(2, 6), first = r.int(0, 6), k = Math.ceil((24 * days - t0) / 12.42), t = t0 + 12.42 * k - 24 * days;
      if (t < 1 || t > 12 || first + days > 6 && days > 5) again();
      const h = Math.floor(t0), clock = ((h + 11) % 12 + 1) + ':' + (m0 % 60 < 10 ? '0' : '') + m0 % 60 + (h < 12 ? ' a.m.' : ' p.m.'), day = c4Days[(first + days) % 7];
      return num({ prompt: 'At a port with two high waters a day, each comes 12.42 hours after the one before. The first high water of ' + c4Days[first] + ' is at ' + clock + ' How many hours after midnight does the first high water of the following ' + day + ' come? Answer to one decimal place.',
        answer: t, dp: 1, tol: 0.1, unit: 'hours', hints: ['How many hours lie between midnight at the start of ' + c4Days[first] + ' and midnight at the start of ' + day + '?', 'Go on adding 12.42 hours until you are past that midnight.'],
        why: 'There are ' + tex(days + ' \\times 24 = ' + 24 * days) + ' hours from the start of ' + c4Days[first] + ' to the start of ' + day + '. The first high water is ' + fx(t0, 2) + ' hours into ' + c4Days[first] + ', and ' + tex(fx(t0, 2) + ' + ' + k + ' \\times 12.42 = ' + fx(t0 + 12.42 * k, 2)) + ' is the first time past that midnight. So it comes at ' + tex(fx(t0 + 12.42 * k, 2) + ' - ' + 24 * days + ' = ' + fx(t, 1)) + ' hours. Two tides take 24.84 hours, so each day they come about 50 minutes later.',
        meta: { kind: kind, py: '(' + m0 + ' / 60 - 24 * ' + days + ') % 12.42' } });
    }
    // the two periods and what brings them together again
    const real = r.int(0, 3) === 0, two = real ? r.pick([[12, 12.42, 'At a port the two largest parts of the tide are the main tide of the Sun, with a period of 12.00 h, and the main tide of the Moon, with 12.42 h.'], [12.42, 12.66, 'The main tide of the Moon has a period of 12.42 h. A second part of the tide, which is there because the Moon is not always at the same distance, has a period of 12.66 h.'], [23.93, 25.82, 'On some coasts there is only one high water a day, and the two largest parts of the tide have periods of 23.93 h and 25.82 h.']]) : null;
    const p = real ? two[0] : r.step(7.2, 16, 0.01), q = real ? two[1] : roundTo(p * r.step(1.03, 1.12, 0.002), 2), beat = 1 / (1 / p - 1 / q) / 24;
    if (beat < 2.5) again();
    return num({ prompt: (real ? two[2] : 'An invented planet is covered by an ocean. The tide raised by its star has a period of ' + fx(p, 2) + ' h, and the tide raised by its moon one of ' + fx(q, 2) + ' h.') + ' When both are high together the range of the tide is largest. How many days of 24 hours pass from one such time to the next? Answer to one decimal place.',
      answer: beat, dp: 1, tol: 0.1, unit: 'days', hints: ['The faster of the two has to gain one whole cycle on the slower.', tex('\\dfrac{1}{T} = \\dfrac{1}{P_1} - \\dfrac{1}{P_2}') + ', with ' + tex('P_1') + ' the shorter period.'],
      why: tex('T = \\dfrac{1}{1/' + fx(p, 2) + ' - 1/' + fx(q, 2) + '} = ' + fx(24 * beat, 1)) + ' h, and ' + tex(fx(24 * beat, 1) + '/24 = ' + fx(beat, 1)) + ' days. ' + (real ? (p === 12 ? 'That is the time from one spring tide to the next, about two weeks.' : p < 13 ? 'That is close to the time the Moon takes to go from its nearest point around to its nearest point again.' : 'Coasts with one tide a day have their own large and small tides, about two weeks apart.') : 'The closer the two periods are, the longer it takes. On Earth, with 12.00 h and 12.42 h, it is about 14.8 days.'),
      meta: { kind: kind, py: fx(p, 2) + ' * ' + fx(q, 2) + ' / (' + fx(q, 2) + ' - ' + fx(p, 2) + ') / 24' } });
  };
