  // ---------------------------------------------------------------------------------------------------------------------
  // G2, geodynamics: bending of the lithosphere, the cooling plate, rebound after the ice, the Rayleigh number
  // ---------------------------------------------------------------------------------------------------------------------
  const g2Grav = tex('g = 9.81\\ \\mathrm{m/s^2}'), g2Year = tex('3.156\\times10^{7}') + ' s in a year', g2Pow = ' Type a power of ten as 1.23e4.';
  const g2N = function (x) { return x.toLocaleString('en-US'); };
  const g2M = function (x) { return x.toLocaleString('en-US').replace(/,/g, '{,}'); };
  const g2Four = function (x) { return Number(x.toPrecision(4)); };
  const g2Txt = function (x) { return x >= 999.5 ? g2N(Number(x.toPrecision(3))) : sg(x, 3); };          // three figures in text: 2,460 and not a power of ten
  const g2Tex = function (x) { return g2Txt(x).replace(/,/g, '{,}'); };
  const g2S4 = function (x) { return x >= 1e4 || x < 1e-3 ? tsg(x, 4) : x >= 1000 ? g2M(Number(x.toPrecision(4))) : sg(x, 4); };          // four figures in math
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const g2Same = function (shown, exact) { if (shown !== exact) again(); };
  // a blank of a worksheet. With half a unit of tolerance a draw whose value stands on the edge between two roundings is thrown away; one whole unit accepts both
  const g2Cell = function (v, dp, tol, margin) {
    const u = Math.abs(v) * Math.pow(10, dp);
    if (!tol && Math.abs(u - Math.floor(u) - 0.5) < (margin || 0.08)) again();
    return { v: v, dp: dp, tol: tol || (dp === 0 ? 0.5 : half(dp)) };
  };

  // loads along a line: [words, is the plate whole under the load, elastic thickness in km, density of what fills the hollow in kg/m³, its name, the name of the hollow]
  const g2Loads = [
    ['A chain of volcanic islands presses on old, invented seafloor.', true, [24, 42, 1], [1030, 1030, 10], 'sea water', 'moat'],
    ['A line of young volcanoes presses on invented seafloor close to a mid-ocean ridge.', true, [5, 14, 0.5], [1030, 1030, 10], 'sea water', 'moat'],
    ['A chain of extinct volcanoes presses on invented seafloor.', true, [18, 34, 1], [2100, 2400, 50], 'sediment', 'moat'],
    ['A mountain range has been pushed onto the edge of an invented continental plate, and the plate is broken under the range.', false, [15, 45, 1], [2350, 2550, 50], 'sediment', 'basin']
  ];
  const g2Whole = 'w = w_0\\,e^{-x/\\alpha}\\left(\\cos\\dfrac{x}{\\alpha} + \\sin\\dfrac{x}{\\alpha}\\right)', g2Broken = 'w = w_0\\,e^{-x/\\alpha}\\cos\\dfrac{x}{\\alpha}';
  const g2Alpha = tex('\\alpha = \\left(\\dfrac{4D}{\\Delta\\rho\\,g}\\right)^{1/4}');
  const g2D = function (Te, E, nu) { return E * 1e9 * Math.pow(Te * 1000, 3) / (12 * (1 - nu * nu)); };          // N m, from km and GPa
  const g2Al = function (D, dr) { return Math.pow(4 * D / (dr * 9.81), 0.25) / 1000; };                           // km

  G['G2-04'] = function (r) {
    const kind = r.pick(['width of the moat', 'thickness from the bulge', 'load and bulge', 'three wavelengths', 'whole or broken']);
    const E0 = r.pick([65, 70, 70, 75, 80]), nu = 0.25, rm = r.pick([3300, 3300, 3250, 3350]), elastic = tex('E = ' + E0) + ' GPa and ' + tex('\\nu = 0.25');
    if (kind === 'width of the moat') {
      const q = r.pick(g2Loads), Te = r.step.apply(null, q[2]), rf = r.step.apply(null, q[3]), D = g2D(Te, E0, nu), a = g2Al(D, rm - rf), c = q[1] ? 0.75 * Math.PI : 0.5 * Math.PI, x = c * a, a4 = g2Four(g2Al(g2Four(D), rm - rf));
      g2Same(sg(c * a4, 3), sg(x, 3));
      return num({ prompt: q[0] + ' The ' + q[5] + ' beside it is filled with ' + q[4] + ' of ' + g2N(rf) + ' kg/m³, and the mantle below has ' + g2N(rm) + ' kg/m³. The plate has an elastic thickness ' + tex('T_\\mathrm{e}') + ' of ' + Te + ' km, ' + elastic + '. At a distance ' + tex('x') + ' from the load it is bent down by ' + tex(q[1] ? g2Whole : g2Broken) + ', where ' + g2Alpha + ' and ' + tex('\\Delta\\rho') + ' is the density of the mantle less that of the ' + q[4] + '. Use ' + g2Grav + '. How wide is the ' + q[5] + ', from the load to the first place where ' + tex('w') + ' is zero? Answer in km to three significant figures.',
        answer: x, sf: 3, unit: 'km', hints: ['First ask at which value of ' + tex('x/\\alpha') + ' the deflection is zero. Then only ' + tex('\\alpha') + ' is missing.', 'The rigidity is ' + tex('D = \\dfrac{ET_\\mathrm{e}^3}{12(1 - \\nu^2)}') + ', with ' + tex('T_\\mathrm{e}') + ' in meters and ' + tex('E') + ' in pascals. The ' + q[5] + ' ends at ' + tex(q[1] ? 'x = \\tfrac34\\pi\\alpha' : 'x = \\tfrac12\\pi\\alpha') + '.'],
        why: tex('D = \\dfrac{' + tsg(E0 * 1e9, 2) + ' \\times ' + g2M(Te * 1000) + '^3}{12(1 - 0.25^2)} = ' + tsg(D, 4)) + ' N m, and ' + tex('\\alpha = \\left(\\dfrac{4 \\times ' + tsg(D, 4) + '}{' + g2M(rm - rf) + ' \\times 9.81}\\right)^{1/4} = ' + tsg(1000 * a, 4)) + ' m, or ' + sg(a, 4) + ' km. The deflection is zero at ' + tex(q[1] ? '\\tfrac34\\pi \\times ' + sg(a, 4) + ' = ' + sg(x, 3) : '\\tfrac12\\pi \\times ' + sg(a, 4) + ' = ' + sg(x, 3)) + ' km. Beyond it the plate rises in a low bulge, with its crest ' + fx((c + Math.PI / 4) * a, 0) + ' km from the load.',
        meta: { kind: kind, py: (q[1] ? '0.75' : '0.5') + ' * math.pi * earth.flexural_parameter(earth.flexural_rigidity(' + Te + ', ' + E0 + 'e9), ' + (rm - rf) + ' * 9.81 / earth.GRAVITY)' } });
    }
    if (kind === 'thickness from the bulge') {
      const trench = r.int(0, 1) === 1, q = trench ? null : r.pick(g2Loads.slice(0, 3)), Te0 = trench ? r.int(16, 42) : r.step.apply(null, q[2]), rf = trench ? 1030 : r.step.apply(null, q[3]), dr = rm - rf, c = trench ? Math.PI / 4 : Math.PI, x = Math.round(c * g2Al(g2D(Te0, E0, nu), dr));
      const a = x / c, D = Math.pow(1000 * a, 4) * dr * 9.81 / 4, Te = Math.pow(12 * (1 - nu * nu) * D / (E0 * 1e9), 1 / 3) / 1000, a4 = g2Four(a), D4 = g2Four(Math.pow(1000 * a4, 4) * dr * 9.81 / 4), fill = trench ? 'sea water' : q[4];
      if (x < 20) again();
      g2Same(sg(Math.pow(12 * (1 - nu * nu) * D4 / (E0 * 1e9), 1 / 3) / 1000, 3), sg(Te, 3));
      return num({ prompt: (trench ? 'Seaward of an invented trench the sinking plate is bent. Going out from the trench, the seafloor passes its undisturbed depth and reaches the crest of a low bulge ' + x + ' km farther on. Whatever force and bending act at the trench, the plate has the shape ' + tex('w = A\\,e^{-x/\\alpha}\\cos\\left(\\dfrac{x}{\\alpha} + \\varphi\\right)') + ' there, with ' + g2Alpha + '.'
        : q[0] + ' The plate is whole under the load, and at a distance ' + tex('x') + ' from it is bent down by ' + tex(g2Whole) + ', with ' + g2Alpha + '. Around the ' + q[5] + ' runs a low bulge, and its crest lies ' + x + ' km from the load.') +
          ' The ' + (trench ? 'trench' : q[5]) + ' is filled with ' + fill + ' of ' + g2N(rf) + ' kg/m³, the mantle has ' + g2N(rm) + ' kg/m³, and ' + tex('\\Delta\\rho') + ' is the difference of the two. The plate has ' + elastic + '. Use ' + g2Grav + '. What is its elastic thickness? Answer in km to three significant figures.',
        answer: Te, sf: 3, unit: 'km', hints: [trench ? 'Where is ' + tex('w = 0') + ', and where is ' + tex('dw/dx = 0') + '? The distance between the two is a fixed share of ' + tex('\\alpha') + '.' : 'At the crest ' + tex('dw/dx = 0') + '. Which value of ' + tex('x/\\alpha') + ' does that give?', tex('\\alpha') + ' is ' + tex(trench ? '4/\\pi' : '1/\\pi') + ' times the distance you are given. Then ' + tex('D = \\tfrac14\\alpha^4\\,\\Delta\\rho\\,g') + ' and ' + tex('T_\\mathrm{e}^3 = \\dfrac{12(1 - \\nu^2)D}{E}') + '.'],
        why: (trench ? 'The cosine is zero at the phase ' + tex('\\pi/2') + ', and the slope is zero at ' + tex('3\\pi/4') + ', so the two points lie ' + tex('\\pi\\alpha/4') + ' apart and ' + tex('\\alpha = 4 \\times ' + x + '/\\pi = ' + sg(a, 4)) : 'The slope is zero where ' + tex('\\sin(x/\\alpha) = 0') + ', so the crest lies at ' + tex('\\pi\\alpha') + ' and ' + tex('\\alpha = ' + x + '/\\pi = ' + sg(a, 4))) + ' km. Then ' + tex('D = \\tfrac14 \\times (' + tsg(1000 * a4, 4) + ')^4 \\times ' + g2M(dr) + ' \\times 9.81 = ' + tsg(D4, 4)) + ' N m and ' + tex('T_\\mathrm{e} = \\left(\\dfrac{11.25 \\times ' + tsg(D4, 4) + '}{' + tsg(E0 * 1e9, 2) + '}\\right)^{1/3} = ' + g2Tex(1000 * Te)) + ' m, or ' + sg(Te, 3) + ' km. ' + (Te < 15 ? 'So thin a plate was young and hot when the load came.' : 'This is the thickness of an elastic sheet that bends as much, and not that of the whole lithosphere.'),
        meta: { kind: kind, py: 'earth.solve(lambda T: ' + c + ' * earth.flexural_parameter(earth.flexural_rigidity(T, ' + E0 + 'e9), ' + dr + ' * 9.81 / earth.GRAVITY) - ' + x + ', 0.5, 200)' } });
    }
    if (kind === 'load and bulge') {
      const whole = r.int(0, 2) > 0;
      if (r.int(0, 1)) {
        const A = r.step(60, 360, 10), a = r.int(whole ? 45 : 70, 95), rv = r.pick([2750, 2800, 2850]), w = (rv - 1030) * A / ((whole ? 2 : 1) * a * (rm - 1030)), V = (rv - 1030) * 9.81 * A * 1e6;
        if (w < 0.5 || w > 3.6) again();
        g2Same(sg(g2Four(V) / ((whole ? 2 : 1) * a * 1e3 * (rm - 1030) * 9.81) / 1000, 3), sg(w, 3));
        return num({ prompt: 'A long chain of volcanoes stands on invented seafloor. All its rock, down to the bent plate, has a cross-section of ' + A + ' km² and a density of ' + g2N(rv) + ' kg/m³. It stands in sea water of 1,030 kg/m³, and the mantle has ' + g2N(rm) + ' kg/m³. The plate is ' + (whole ? 'whole' : 'broken') + ' under the chain, and its flexural parameter ' + tex('\\alpha') + ' is ' + a + ' km. A load of ' + tex('V_0') + ' newtons on each meter of the chain presses such a plate down by ' + tex('w_0 = \\dfrac{V_0\\alpha^3}{' + (whole ? 8 : 4) + 'D}') + ' under the load, with ' + tex('\\alpha^4 = \\dfrac{4D}{\\Delta\\rho\\,g}') + ' and ' + tex('\\Delta\\rho') + ' the density of the mantle less that of sea water. Use ' + g2Grav + '. How far is the plate pressed down under the chain? Answer in km to three significant figures.',
          answer: w, sf: 3, unit: 'km', hints: ['The rock takes the place of water, so the load is the weight of its volume less that of as much water.', 'You do not need ' + tex('D') + ' itself: put ' + tex('D = \\tfrac14\\alpha^4\\,\\Delta\\rho\\,g') + ' into the formula, and it becomes ' + tex('w_0 = \\dfrac{V_0}{' + (whole ? '2' : '') + '\\alpha\\,\\Delta\\rho\\,g}') + '.'],
          why: tex('V_0 = (' + g2M(rv) + ' - 1{,}030) \\times 9.81 \\times ' + tsg(A * 1e6, 3) + ' = ' + tsg(V, 4)) + ' N/m, so ' + tex('w_0 = \\dfrac{' + tsg(V, 4) + '}{' + (whole ? '2 \\times ' : '') + g2M(a * 1000) + ' \\times ' + g2M(rm - 1030) + ' \\times 9.81} = ' + g2Tex(1000 * w)) + ' m, or ' + sg(w, 3) + ' km. ' + (whole ? 'If the plate were broken under the chain, the same load would press it down twice as far.' : 'A whole plate would be pressed down only half as far by the same load.'),
          meta: { kind: kind, py: '(lambda D: ' + (rv - 1030) + ' * 9.81 * ' + A + 'e6 * ' + a + 'e3 ** 3 / (' + (whole ? 8 : 4) + ' * D) / 1000)(' + a + 'e3 ** 4 * ' + (rm - 1030) + ' * 9.81 / 4)' } });
      }
      const w0 = r.step(1.2, 4.6, 0.1), th = whole ? Math.PI : 0.75 * Math.PI, share = whole ? Math.exp(-Math.PI) : Math.exp(-th) * Math.SQRT1_2, h = 1000 * w0 * share;
      g2Same(sg(1000 * w0 * roundTo(share, 5), 3), sg(h, 3));
      return num({ prompt: r.pick(['A chain of volcanoes', 'A long volcanic ridge']) + ' has pressed invented seafloor down by ' + fx(w0, 1) + ' km. The plate is ' + (whole ? 'whole' : 'broken') + ' under the load, and at a distance ' + tex('x') + ' from the load it lies below its old level by ' + tex(whole ? g2Whole : g2Broken) + ', with ' + tex('w_0 = ' + fx(w0, 1)) + ' km. Farther out a low bulge stands above the old level. How high is its crest? Answer in meters to three significant figures.',
        answer: h, sf: 3, unit: 'm', hints: ['Find the crest first: the slope ' + tex('dw/dx') + ' is zero there. You do not need the value of ' + tex('\\alpha') + '.', 'The crest lies at ' + tex(whole ? 'x = \\pi\\alpha' : 'x = \\tfrac34\\pi\\alpha') + '. Put this into ' + tex('w') + '. A negative value means above the old level.'],
        why: (whole ? tex('\\dfrac{dw}{dx} = -\\dfrac{2w_0}{\\alpha}\\,e^{-x/\\alpha}\\sin\\dfrac{x}{\\alpha}') + ' is zero at ' + tex('x = \\pi\\alpha') + ', where ' + tex('w = -w_0\\,e^{-\\pi} = -' + fx(share, 5) + '\\,w_0') : tex('\\dfrac{dw}{dx}') + ' is zero where ' + tex('\\cos(x/\\alpha) = -\\sin(x/\\alpha)') + ', at ' + tex('x = \\tfrac34\\pi\\alpha') + '. There ' + tex('w = -\\dfrac{w_0}{\\sqrt2}\\,e^{-3\\pi/4} = -' + fx(share, 5) + '\\,w_0')) + '. The crest stands ' + tex(fx(share, 5) + ' \\times ' + g2M(roundTo(1000 * w0, 0)) + ' = ' + sg(h, 3)) + ' m above the old level. The stiffness of the plate sets how far out the bulge lies, but not how high it is compared with the hollow.',
        meta: { kind: kind, py: '1000 * ' + w0 + ' * -min(math.exp(-0.0001 * i) * (math.cos(0.0001 * i)' + (whole ? ' + math.sin(0.0001 * i)' : '') + ') for i in range(20000, 36000))' } });
    }
    if (kind === 'three wavelengths') {
      const Te = r.int(8, 38), D = Number(g2D(Te, E0, nu).toPrecision(3)), rc = r.pick([2750, 2800, 2850]), dr = rm - rc, mid = 2 * Math.PI * Math.pow(D / (dr * 9.81), 0.25) / 1000, h = r.step(0.5, 1.6, 0.1), full = rc * h / dr;
      const lam = [r.step(0.5, 0.72, 0.02), r.step(0.86, 1.16, 0.02), r.step(1.4, 2.2, 0.05)].map(function (m) { return 10 * Math.round(m * mid / 10); }), C = lam.map(function (x) { return 1 / (1 + D * Math.pow(2 * Math.PI / (1000 * x), 4) / (dr * 9.81)); });
      return tb({ prompt: 'On an invented continent long hills and valleys follow a sine wave with the wavelength ' + tex('\\lambda') + '. The crust has a density ' + tex('\\rho_\\mathrm{c}') + ' of ' + g2N(rc) + ' kg/m³ and the mantle ' + tex('\\rho_\\mathrm{m}') + ' of ' + g2N(rm) + ' kg/m³, and the plate has a flexural rigidity of ' + tex('D = ' + tsg(D, 3)) + ' N m. Under hills of the height ' + tex('h') + ' it bends down by ' + tex('w') + ', and ' + tex('D\\,\\dfrac{d^4w}{dx^4} + (\\rho_\\mathrm{m} - \\rho_\\mathrm{c})\\,g\\,w = \\rho_\\mathrm{c}\\,g\\,h') + '. Without strength it would bend by the full root of Airy\'s model, ' + tex('\\dfrac{\\rho_\\mathrm{c}h}{\\rho_\\mathrm{m} - \\rho_\\mathrm{c}}') + '. Use ' + g2Grav + '. Fill in ' + tex('w') + ' as a share of the full root, to the nearest percent, and ' + tex('w') + ' itself under crests ' + g2N(roundTo(1000 * h, 0)) + ' m high, in km to two decimal places. Carry the unrounded share into the last column.',
        header: [tex('\\lambda') + ' (km)', 'Share of the full root (%)', tex('w') + ' (km)'],
        rows: lam.map(function (x, i) { return [g2N(x), g2Cell(100 * C[i], 0, 0, 0.15), g2Cell(full * C[i], 2, 0.01)]; }),
        hints: ['Four derivatives of a sine wave bring down ' + tex('(2\\pi/\\lambda)^4') + '. Put ' + tex('w = w_0\\sin(2\\pi x/\\lambda)') + ' into the equation.', 'The share of the full root is ' + tex('\\dfrac{1}{1 + \\dfrac{D(2\\pi/\\lambda)^4}{(\\rho_\\mathrm{m} - \\rho_\\mathrm{c})\\,g}}') + '.'],
        why: 'The full root is ' + tex(g2M(rc) + ' \\times ' + fx(h, 1) + '/' + dr + ' = ' + fx(full, 3)) + ' km. ' + lam.map(function (x, i) { const z = D * Math.pow(2 * Math.PI / (1000 * x), 4) / (dr * 9.81); return 'For ' + g2N(x) + ' km: ' + tex('\\dfrac{D(2\\pi/\\lambda)^4}{' + dr + ' \\times 9.81} = ' + sg(z, 4)) + ', so the share is ' + tex('1/' + sg(1 + z, 4) + ' = ' + fx(C[i], 3)) + ' and ' + tex('w = ' + fx(full * C[i], 2)) + ' km. '; }).join('') + 'The plate itself carries most of the weight of the narrow hills, and the widest come close to floating.',
        meta: { kind: kind, py: '[v for L in (' + lam.join(', ') + ') for C in (1 / (1 + ' + D + ' * (2 * math.pi / (1000 * L)) ** 4 / (' + dr + ' * 9.81)),) for v in (100 * C, C * earth.isostatic_root(' + h + ', ' + rc + ', ' + rm + '))]' } });
    }
    // the edge of the moat and the crest of the bulge lie at 3/4 pi and pi (whole plate) or at 1/2 pi and 3/4 pi (broken plate), measured in alpha
    const whole = r.int(0, 1) === 1, a = r.int(32, 96), e = (whole ? 0.75 : 0.5) * Math.PI, c = (whole ? 1 : 0.75) * Math.PI, x0 = Math.round(e * a), xb = Math.round(c * a);
    const say = function (w, v) { return 'The plate is ' + (w ? 'whole' : 'broken') + ' under the load, and ' + tex('\\alpha') + ' is ' + Math.round(v) + ' km'; }, vals = whole ? [a, x0 / (0.5 * Math.PI), xb / (0.75 * Math.PI), x0 / Math.PI] : [a, x0 / (0.75 * Math.PI), xb / Math.PI, xb / (0.5 * Math.PI)];
    if (Math.round(x0 / e) !== a || Math.round(xb / c) !== a || !spread(vals.map(Math.round), 0.1)) again();
    return mc(r, { prompt: r.pick(['A survey crosses the moat of a chain of volcanoes on invented seafloor.', 'Echo soundings cross the seafloor beside a long, invented volcanic ridge.']) + ' The seafloor, bent down under the load, comes back to its old depth ' + x0 + ' km from the load, and a low bulge has its crest ' + xb + ' km from the load. A plate that is whole under the load bends as ' + tex(g2Whole) + '. A plate that is broken there bends as ' + tex(g2Broken) + '. Which statement fits both distances?',
      right: say(whole, a), wrong: whole ? [say(false, vals[1]), say(false, vals[2]), say(true, vals[3])] : [say(true, vals[1]), say(true, vals[2]), say(false, vals[3])],
      hints: ['For each kind of plate find where ' + tex('w') + ' is zero and where its slope is zero, as multiples of ' + tex('\\alpha') + '.', 'The ratio of the two distances does not depend on ' + tex('\\alpha') + '. It is 4/3 for a whole plate and 3/2 for a broken one.'],
      why: 'A whole plate has its edge at ' + tex('\\tfrac34\\pi\\alpha') + ' and its crest at ' + tex('\\pi\\alpha') + ', in the ratio 1.33. For a broken plate they lie at ' + tex('\\tfrac12\\pi\\alpha') + ' and ' + tex('\\tfrac34\\pi\\alpha') + ', in the ratio 1.50. Here the ratio is ' + tex(xb + '/' + x0 + ' = ' + fx(xb / x0, 2)) + ', so the plate is ' + (whole ? 'whole' : 'broken') + ', and ' + tex('\\alpha = ' + xb + (whole ? '/\\pi' : '/(\\tfrac34\\pi)') + ' = ' + a) + ' km. One distance alone would fit either plate, each with its own ' + tex('\\alpha') + '.',
      meta: { kind: kind } });
  };

  // error function: [share of the way from the surface to the mantle temperature, argument]
  const g2Erf = [[0.8, 0.906], [0.85, 1.018], [0.9, 1.163], [0.95, 1.386]], g2Myr = 3.156e13;
  const g2Half = tex('T = T_\\mathrm{m}\\,\\mathrm{erf}\\!\\left(\\dfrac{z}{2\\sqrt{\\kappa t}}\\right)');

  G['G2-05'] = function (r) {
    const kind = r.pick(['how thick', 'age from the heat', 'a strip of seafloor', 'three ages', 'least heat in the water']);
    const Tm = r.pick([1300, 1300, 1350, 1400]), kap = r.pick([0.8, 0.9, 1, 1, 1]) * 1e-6, k = r.pick([3, 3.1, 3.2, 3.3, 3.3]), kt = tex('\\kappa = ' + tsg(kap, 2)) + ' m²/s', Tt = tex('T_\\mathrm{m} = ' + g2M(Tm)) + ' °C';
    const root = function (t) { return Math.sqrt(kap * t * g2Myr); }, q = function (t) { return 1000 * k * Tm / Math.sqrt(Math.PI) / root(t); }, cool = 'cools from the top like a half-space, so that at the depth ' + tex('z') + ' and the age ' + tex('t') + ' the temperature is ' + g2Half + ', with 0 °C at the sea floor and ' + Tt + ' in the mantle';
    if (kind === 'how thick') {
      const p = r.pick(g2Erf), Tb = roundTo(p[0] * Tm, 1), base = 'Take the base of the lithosphere where the temperature reaches ' + g2N(Tb) + ' °C. Use ' + tex('\\mathrm{erf}(' + fx(p[1], 3) + ') = ' + fx(p[0], 2)) + ', ' + kt + ' and ' + g2Year + '. ';
      if (Tb % 1) again();
      const hints = ['Which share of ' + tex('T_\\mathrm{m}') + ' is the temperature at the base? The error function turns this share into a value of ' + tex('z/(2\\sqrt{\\kappa t})') + '.', 'At the base ' + tex('z = 2 \\times ' + fx(p[1], 3) + '\\sqrt{\\kappa t}') + ', with ' + tex('t') + ' in seconds.'];
      if (r.int(0, 1)) {
        const t = r.int(4, 95), z = 2 * p[1] * root(t) / 1000;
        g2Same(g2Txt(2 * p[1] * g2Four(root(t)) / 1000), g2Txt(z));
        return num({ prompt: 'An invented plate of seafloor ' + cool + '. ' + base + 'How thick is the lithosphere where the seafloor is ' + t + ' million years old? Answer in km to three significant figures.',
          answer: z, sf: 3, unit: 'km', hints: hints,
          why: tex('\\sqrt{\\kappa t} = \\sqrt{' + tsg(kap, 2) + ' \\times ' + tsg(t * 1e6, 2) + ' \\times 3.156\\times10^{7}} = ' + g2S4(root(t))) + ' m, and ' + tex(g2M(Tb) + '/' + g2M(Tm) + ' = ' + fx(p[0], 2)) + ', so ' + tex('z = 2 \\times ' + fx(p[1], 3) + ' \\times ' + g2S4(root(t)) + ' = ' + tsg(1000 * z, 3)) + ' m, or ' + g2Txt(z) + ' km. ' + (t > 70 ? 'On floor older than about 70 million years the real plate grows more slowly than this.' : 'At four times this age the plate would be twice as thick.'),
          meta: { kind: kind, py: 'earth.solve(lambda z: math.erf(z) - math.erf(' + p[1] + '), 0, 3) * 2 * (' + kap + ' * ' + t + 'e6 * 3.156e7) ** 0.5 / 1000' } });
      }
      const z = r.int(24, 112), s = 1000 * z / (2 * p[1]), t = s * s / kap / g2Myr;
      if (t < 5 || t > 72) again();
      g2Same(sg(Math.pow(g2Four(s), 2) / kap / g2Myr, 3), sg(t, 3));
      return num({ prompt: 'An invented plate of seafloor ' + cool + '. ' + base + 'Surface waves show that the lithosphere is ' + z + ' km thick at one place. How old is the seafloor there? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: hints,
        why: tex('\\sqrt{\\kappa t} = \\dfrac{' + g2M(1000 * z) + '}{2 \\times ' + fx(p[1], 3) + '} = ' + g2S4(s)) + ' m, so ' + tex('t = \\dfrac{(' + g2S4(s) + ')^2}{' + tsg(kap, 2) + '} = ' + tsg(t * g2Myr, 3)) + ' s, or ' + sg(t, 3) + ' million years. The age goes with the square of the thickness: an error of 10% in the thickness makes one of 20% in the age.',
        meta: { kind: kind, py: '(' + z + 'e3 / ' + p[1] + ') ** 2 / (4 * ' + kap + ' * 3.156e13)' } });
    }
    if (kind === 'age from the heat') {
      if (r.int(0, 2)) {
        const m = Math.round(q(r.int(4, 72))), t = Math.pow(1000 * k * Tm / m, 2) / (Math.PI * kap) / g2Myr;
        if (t < 4 || t > 75) again();
        return num({ prompt: r.pick(['A probe is pushed into thick mud on invented seafloor, where no water moves through the crust. It finds', 'In an invented basin a thick cover of clay keeps sea water out of the crust. Probes find']) + ' a heat flow of ' + m + ' mW/m². The plate ' + cool + '. Its conductivity is ' + fx(k, 1) + ' W/(m K). Use ' + kt + ' and ' + g2Year + '. How old is the seafloor? Answer in millions of years to three significant figures.',
          answer: t, sf: 3, unit: 'million years', hints: ['The heat flow is the conductivity times the temperature gradient at the sea floor. Differentiate the temperature at ' + tex('z = 0') + '.', tex('q = \\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi\\kappa t}}') + '. Solve for ' + tex('t') + ', with ' + tex('q') + ' in W/m².'],
          why: tex('t = \\dfrac{1}{\\pi\\kappa}\\left(\\dfrac{k\\,T_\\mathrm{m}}{q}\\right)^2 = \\dfrac{1}{\\pi \\times ' + tsg(kap, 2) + '}\\left(\\dfrac{' + fx(k, 1) + ' \\times ' + g2M(Tm) + '}{' + sg(m / 1000, String(m).length) + '}\\right)^2 = ' + tsg(t * g2Myr, 3)) + ' s, or ' + sg(t, 3) + ' million years. Where cold sea water runs through the crust, probes find less heat than the plate gives off, and the formula would make the floor look too old.',
          meta: { kind: kind, py: 'earth.solve(lambda t: 1000 * ' + k + ' * ' + Tm + ' / (math.pi * ' + kap + ' * t * 3.156e13) ** 0.5 - ' + m + ', 0.1, 1e4)' } });
      }
      const L = r.int(90, 126), t = 1e6 * L * L / (Math.PI * kap) / g2Myr;
      return num({ prompt: 'Two models of the cooling seafloor share the same conductivity and the same mantle temperature. In the half-space model the heat flow falls with the age ' + tex('t') + ' as ' + tex('q = \\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi\\kappa t}}') + '. In the plate model the plate cannot grow thicker than ' + L + ' km, because its base is held at ' + tex('T_\\mathrm{m}') + ', and in the end a steady heat flow passes through it. Use ' + kt + ' and ' + g2Year + '. At what age does the heat flow of the half-space fall to the steady value of the plate? Answer in millions of years to three significant figures.',
        answer: t, sf: 3, unit: 'million years', hints: ['Steady heat flow through a plate of thickness ' + tex('L') + ' is ' + tex('k\\,T_\\mathrm{m}/L') + '.', 'Set the two expressions equal. The conductivity and the temperature cancel, and ' + tex('L^2 = \\pi\\kappa t') + '.'],
        why: tex('t = \\dfrac{L^2}{\\pi\\kappa} = \\dfrac{(' + g2M(1000 * L) + ')^2}{\\pi \\times ' + tsg(kap, 2) + '} = ' + tsg(t * g2Myr, 3)) + ' s, or ' + sg(t, 3) + ' million years. By the half-space model still older floor goes on cooling. By the plate model it has nearly stopped. The depths and the heat flow of old seafloor favor the plate.',
        meta: { kind: kind, py: 'earth.solve(lambda t: (math.pi * ' + kap + ' * t * 3.156e13) ** 0.5 - ' + L + 'e3, 0.1, 1e4)' } });
    }
    if (kind === 'a strip of seafloor') {
      const zero = r.int(0, 2) === 0, t1 = zero ? 0 : r.int(4, 30), t2 = t1 + r.int(14, 45), q2 = q(t2), q1 = zero ? 0 : q(t1), mean = 1000 * 2 * k * Tm / Math.sqrt(Math.PI * kap * g2Myr) / (Math.sqrt(t1) + Math.sqrt(t2)), r1 = g2Four(q1), r2 = g2Four(q2);
      if (t2 > 70) again();
      g2Same(sg(zero ? 2 * r2 : 2 * r1 * r2 / (r1 + r2), 3), sg(mean, 3));
      return num({ prompt: 'An invented ocean has opened at a steady rate, and its plate ' + cool + '. ' + (zero ? 'A strip of seafloor reaches from the ridge, where it is new, to a magnetic stripe that is ' + t2 + ' million years old.' : 'A strip of seafloor lies between two magnetic stripes that are ' + t1 + ' and ' + t2 + ' million years old.') + ' The conductivity is ' + fx(k, 1) + ' W/(m K). Use ' + kt + ' and ' + g2Year + '. What is the mean heat flow through the whole strip? Answer in mW/m² to three significant figures.',
        answer: mean, sf: 3, unit: 'mW/m²', hints: ['At one age ' + tex('q = \\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi\\kappa t}}') + '. A steady ridge makes equal areas in equal times, so average ' + tex('q') + ' over the age.', 'The integral of ' + tex('t^{-1/2}') + ' is ' + tex('2t^{1/2}') + '. ' + (zero ? 'From the ridge to the age ' + tex('t') + ' the mean is twice the heat flow at ' + tex('t') + '.' : 'The mean is ' + tex('\\dfrac{2(\\sqrt{t_2} - \\sqrt{t_1})}{t_2 - t_1}') + ' times ' + tex('\\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi\\kappa}}') + '.')],
        why: zero ? 'At ' + t2 + ' million years ' + tex('q = \\dfrac{' + fx(k, 1) + ' \\times ' + g2M(Tm) + '}{\\sqrt{\\pi \\times ' + tsg(kap, 2) + ' \\times ' + tsg(t2 * 1e6, 2) + ' \\times 3.156\\times10^{7}}} = ' + sg(q2 / 1000, 4)) + ' W/m², or ' + sg(q2, 4) + ' mW/m². The mean from the ridge outward is twice that, ' + sg(mean, 3) + ' mW/m². The formula grows without limit toward age zero, but the mean does not, because so little of the floor is very young.'
          : 'The formula gives ' + sg(q1, 4) + ' mW/m² at ' + t1 + ' and ' + sg(q2, 4) + ' mW/m² at ' + t2 + ' million years. The mean over the age works out as ' + tex('\\dfrac{2q_1q_2}{q_1 + q_2} = \\dfrac{2 \\times ' + sg(q1, 4) + ' \\times ' + sg(q2, 4) + '}{' + sg(q1, 4) + ' + ' + sg(q2, 4) + '} = ' + sg(mean, 3)) + ' mW/m². The plain average of the two edges, ' + sg((r1 + r2) / 2, 3) + ' mW/m², is too high, because the heat flow falls fast at first and slowly later.',
        meta: { kind: kind, py: '2 * ' + k + ' * ' + Tm + ' * 1000 * ((' + t2 + ' * 3.156e13) ** 0.5 - (' + t1 + ' * 3.156e13) ** 0.5) / (math.pi * ' + kap + ') ** 0.5 / ((' + t2 + ' - ' + t1 + ') * 3.156e13)' } });
    }
    if (kind === 'three ages') {
      const p = r.pick(g2Erf), ages = [r.int(3, 9), r.int(16, 32), r.int(45, 78)], z = ages.map(function (t) { return 2 * p[1] * root(t) / 1000; }), Tb = roundTo(p[0] * Tm, 1);
      if (Tb % 1 || ages.some(function (t, i) { return fx(2 * p[1] * g2Four(root(t)) / 1000, 0) !== fx(z[i], 0); })) again();
      return tb({ prompt: 'An invented plate of seafloor ' + cool + '. The base of the lithosphere is taken where the temperature reaches ' + g2N(Tb) + ' °C, and ' + tex('\\mathrm{erf}(' + fx(p[1], 3) + ') = ' + fx(p[0], 2)) + '. The conductivity is ' + fx(k, 1) + ' W/(m K). Use ' + kt + ' and ' + g2Year + '. Fill in the thickness of the lithosphere and the heat flow through the sea floor at three ages, all to the nearest whole number.',
        header: ['Age (million years)', 'Thickness (km)', 'Heat flow (mW/m²)'],
        rows: ages.map(function (t, i) { return [String(t), g2Cell(z[i], 0, 0), g2Cell(q(t), 0, q(t) >= 100 ? 1 : 0)]; }),
        hints: ['Both columns need ' + tex('\\sqrt{\\kappa t}') + '. Work it out in meters for each age, with four figures.', 'The thickness is ' + tex('2 \\times ' + fx(p[1], 3) + '\\sqrt{\\kappa t}') + ', and the heat flow is ' + tex('\\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi}\\,\\sqrt{\\kappa t}}') + '.'],
        why: ages.map(function (t, i) { return 'At ' + t + ' million years ' + tex('\\sqrt{\\kappa t} = ' + g2S4(root(t))) + ' m, so the plate is ' + tex('2 \\times ' + fx(p[1], 3) + ' \\times ' + g2S4(root(t)) + ' = ' + g2S4(2 * p[1] * g2Four(root(t)))) + ' m thick, or ' + fx(z[i], 0) + ' km, and ' + tex('q = \\dfrac{' + fx(k, 1) + ' \\times ' + g2M(Tm) + '}{\\sqrt{\\pi} \\times ' + g2S4(root(t)) + '} = ' + sg(q(t) / 1000, 4)) + ' W/m². '; }).join('') + 'The thickness grows as the square root of the age, and the heat flow falls by the same factor.',
        meta: { kind: kind, py: '[v for t in (' + ages.join(', ') + ') for s in ((' + kap + ' * t * 3.156e13) ** 0.5,) for v in (2 * ' + p[1] + ' * s / 1000, 1000 * ' + k + ' * ' + Tm + ' * (math.erf(1e-4) / (2e-4 * s)))]' } });
    }
    // four sites: [age, share of the heat of the formula that a probe finds]; at the first the crust is sealed, at the others water carries much away
    const S = [[r.int(26, 50), r.step(0.92, 0.99, 0.01)], [r.int(2, 7), r.step(0.28, 0.46, 0.02)], [r.int(10, 20), r.step(0.45, 0.7, 0.02)], [r.int(56, 72), r.step(0.6, 0.78, 0.02)]].map(function (s) { const m = Math.round(q(s[0]) * s[1]); return { t: s[0], m: m, share: m / q(s[0]) }; });
    if (S[1].m <= S[0].m + 3 || S.slice(1).some(function (s) { return S[0].share - s.share < 0.12; })) again();
    const text = function (s) { return 'Seafloor ' + s.t + ' million years old, with ' + s.m + ' mW/m²'; };
    return mc(r, { prompt: 'Probes measure the heat that comes through the sea floor by conduction at four invented sites. Sea water that moves through the crust can carry heat away unseen. The plate ' + cool + '. Its conductivity is ' + fx(k, 1) + ' W/(m K). Use ' + kt + ' and ' + g2Year + '. At which site does water carry away the smallest share of the heat?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['How much heat should come out of the plate at each age, by the model? Compare it with what the probe finds.', 'The model gives ' + tex('q = \\dfrac{k\\,T_\\mathrm{m}}{\\sqrt{\\pi\\kappa t}}') + '. Work it out once, and scale it to the other ages with one over the square root of the age.'],
      why: 'The model gives ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(q(s.t), 0) + ' mW/m² at ' + s.t; }).join(', ') + ' million years. The probes find ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + fx(100 * s.share, 0) + '%'; }).join(', ') + ' of these values. Only the floor that is ' + S[0].t + ' million years old gives off by conduction nearly all that the plate loses. The youngest floor has the highest reading, but most of its heat leaves with the water.',
      meta: { kind: kind } });
  };

  // loads that are gone: [words for the load, its width in km, viscosity of the mantle below in units of 1e20 Pa s]
  const g2Ice = [
    ['an ice sheet', [2000, 3600, 100], [5, 20, 0.5]],
    ['an ice cap', [500, 1100, 50], [1, 6, 0.1]],
    ['a lake that has dried up', [160, 340, 10], [0.2, 1.2, 0.05]]
  ];
  const g2Tau = function (lam, eta) { return 4 * Math.PI * eta * 1e20 / (3300 * 9.81 * lam * 1000) / 3.156e7; };          // years, from km and 1e20 Pa s
  const g2Law = tex('\\tau = \\dfrac{4\\pi\\eta}{\\rho g\\lambda}'), g2Rock = 'Use ' + tex('\\rho = 3{,}300') + ' kg/m³ for the mantle, ' + g2Grav + ' and ' + g2Year + '. ';

  G['G2-06'] = function (r) {
    const kind = r.pick(['viscosity', 'two old beaches', 'still to rise', 'two hollows', 'slowest to fill']);
    const s = r.pick(g2Ice), lam = r.step.apply(null, s[1]), eta = r.step.apply(null, s[2]), tau = g2Tau(lam, eta), eq = 'In a mantle of uniform viscosity ' + tex('\\eta') + ' such a hollow fades as ' + tex('e^{-t/\\tau}') + ', with ' + g2Law + ', where ' + tex('\\lambda') + ' is the wavelength of the load. ';
    if (kind === 'viscosity') {
      const hf = r.int(0, 2) > 0, T = 50 * Math.round(tau * (hf ? Math.LN2 : 1) / 50), t = hf ? T / Math.LN2 : T, x = 3300 * 9.81 * lam * 1000 * t * 3.156e7 / (4 * Math.PI);
      if (T < 700 || T > 9000) again();
      if (hf) g2Same(tsg(3300 * 9.81 * lam * 1000 * g2Four(t) * 3.156e7 / (4 * Math.PI), 3), tsg(x, 3));
      return num({ prompt: 'The weight of ' + s[0] + ' had pressed the ground down in an invented region. Dated beaches show that since the load went away the hollow has lost ' + (hf ? 'half of its depth every ' + g2N(T) + ' years' : 'all but ' + tex('1/e') + ' of its depth every ' + g2N(T) + ' years') + '. ' + eq + 'Take ' + tex('\\lambda = ' + g2M(lam)) + ' km. ' + g2Rock + 'What is the viscosity of the mantle there? Answer in Pa s to three significant figures.' + g2Pow,
        answer: x, sf: 3, unit: 'Pa s', hints: [hf ? 'The time to lose half is not ' + tex('\\tau') + '. How are the two related?' : 'In the time ' + tex('\\tau') + ' the depth falls to ' + tex('1/e') + '. Turn it into seconds.', (hf ? tex('\\tau') + ' is the time to lose half, divided by ' + tex('\\ln 2') + '. Then ' : 'Solve for the viscosity: ') + tex('\\eta = \\dfrac{\\rho g\\lambda\\tau}{4\\pi}') + ', with ' + tex('\\lambda') + ' in meters.'],
        why: (hf ? tex('\\tau = ' + g2M(T) + '/\\ln 2 = ' + g2S4(t)) + ' years, so ' : '') + tex('\\eta = \\dfrac{3{,}300 \\times 9.81 \\times ' + tsg(lam * 1000, 3) + ' \\times ' + g2S4(t) + ' \\times 3.156\\times10^{7}}{4\\pi} = ' + tsg(x, 3)) + ' Pa s. ' + (hf ? 'Taking the time to lose half for ' + tex('\\tau') + ' would make the mantle look softer by 31%.' : lam > 1500 ? 'So wide a load feels the mantle down to a depth of about 1,000 km or more, and the result is a mean over that depth.' : 'So narrow a load feels only the upper mantle, and the result is a mean over a few hundred kilometers of depth.'),
        meta: { kind: kind, py: 'earth.solve(lambda e: 4 * math.pi * e * 1e18 / (3300 * 9.81 * ' + lam + 'e3) / 3.156e7' + (hf ? ' * math.log(2)' : '') + ' - ' + T + ', 0.01, 1e5) * 1e18' } });
    }
    if (kind === 'two old beaches') {
      const q = r.pick(g2Ice.slice(0, 2)), L = r.step.apply(null, q[1]), e = r.step.apply(null, q[2]), tt = g2Tau(L, e), t2 = r.pick([3000, 4000, 5000]), t1 = t2 + r.pick([3000, 4000, 5000]), now = r.int(12, 48), h1 = Math.round(now * (Math.exp(t1 / tt) - 1)), h2 = Math.round(now * (Math.exp(t2 / tt) - 1));
      if (h1 > 260 || h2 < 15 || h1 - h2 < 25 || h1 + now > 290) again();
      const ln = Math.log((h1 + now) / (h2 + now)), t = (t1 - t2) / ln, x = 3300 * 9.81 * L * 1000 * t * 3.156e7 / (4 * Math.PI);
      g2Same(tsg(3300 * 9.81 * L * 1000 * g2Four((t1 - t2) / roundTo(ln, 4)) * 3.156e7 / (4 * Math.PI), 3), tsg(x, 3));
      return num({ prompt: 'On an invented coast that lay under the middle of ' + q[0] + ' the land is still rising. A beach from ' + g2N(t1) + ' years ago now stands ' + h1 + ' m above the sea, and one from ' + g2N(t2) + ' years ago ' + h2 + ' m. Gravity shows that the land has another ' + now + ' m to rise. The heights are corrected for changes of the sea itself. ' + eq + 'Take ' + tex('\\lambda = ' + g2M(L)) + ' km. ' + g2Rock + 'What viscosity do the beaches give? Answer in Pa s to three significant figures.' + g2Pow,
        answer: x, sf: 3, unit: 'Pa s', hints: ['How far below its final height did the coast lie when each beach was made? Add what is still to come.', 'With ' + tex('w_1') + ' and ' + tex('w_2') + ' for these two depths, ' + tex('\\tau = \\dfrac{t_1 - t_2}{\\ln(w_1/w_2)}') + '. Then ' + tex('\\eta = \\dfrac{\\rho g\\lambda\\tau}{4\\pi}') + '.'],
        why: 'The hollow was ' + tex(h1 + ' + ' + now + ' = ' + (h1 + now)) + ' m deep and later ' + tex(h2 + ' + ' + now + ' = ' + (h2 + now)) + ' m, so ' + tex('\\tau = \\dfrac{' + g2M(t1 - t2) + '}{\\ln(' + (h1 + now) + '/' + (h2 + now) + ')} = \\dfrac{' + g2M(t1 - t2) + '}{' + fx(ln, 4) + '} = ' + g2S4(t)) + ' years and ' + tex('\\eta = \\dfrac{3{,}300 \\times 9.81 \\times ' + tsg(L * 1000, 3) + ' \\times ' + g2S4(t) + ' \\times 3.156\\times10^{7}}{4\\pi} = ' + tsg(x, 3)) + ' Pa s. With the heights of the beaches alone ' + tex('\\tau') + ' would come out as ' + g2N(Number(((t1 - t2) / Math.log(h1 / h2)).toPrecision(2))) + ' years, too short, because the hollow is not yet gone.',
        meta: { kind: kind, py: '3300 * 9.81 * ' + L + 'e3 * 3.156e7 * (' + t1 + ' - ' + t2 + ') / (4 * math.pi * (math.log(' + h1 + ' + ' + now + ') - math.log(' + h2 + ' + ' + now + ')))' } });
    }
    if (kind === 'still to rise') {
      const q = r.pick(g2Ice.slice(0, 2)), L = r.step.apply(null, q[1]), e = r.step.apply(null, q[2]), tt = g2Tau(L, e), v = r.step(2, 13, 0.1), w = v * tt / 1000, eta20 = tex('\\eta = ' + tsg(e * 1e20, 2)) + ' Pa s';
      if (w < 8 || w > 110 || String(Number((e * 1e20).toPrecision(2))) !== String(Number((e * 1e20).toPrecision(5)))) again();
      const start = 'Land that lay under the middle of ' + q[0] + ' in an invented region ', t4 = g2Four(tt);
      if (r.int(0, 1)) {
        g2Same(sg(v * t4 / 1000, 3), sg(w, 3));
        return num({ prompt: start + 'is rising by ' + fx(v, 1) + ' mm a year, as satellites show. ' + eq + 'Take ' + tex('\\lambda = ' + g2M(L)) + ' km and ' + eta20 + '. ' + g2Rock + 'How far will the land still rise from now on? Answer in meters to three significant figures.',
          answer: w, sf: 3, unit: 'm', hints: ['For a depth ' + tex('w') + ' that fades as ' + tex('e^{-t/\\tau}') + ', how is the speed ' + tex('-dw/dt') + ' related to ' + tex('w') + ' itself?', 'The speed is ' + tex('w/\\tau') + ', so what is left is the speed times ' + tex('\\tau') + '.'],
          why: tex('\\tau = \\dfrac{4\\pi \\times ' + tsg(e * 1e20, 2) + '}{3{,}300 \\times 9.81 \\times ' + tsg(L * 1000, 3) + '} = ' + tsg(tt * 3.156e7, 4)) + ' s, or ' + g2N(t4) + ' years, so ' + tex('w = ' + fx(v, 1) + '\\ \\mathrm{mm/yr} \\times ' + g2S4(tt) + '\\ \\mathrm{yr} = ' + sg(w, 3)) + ' m. The rise slows down as the hollow fills: half of this will be done after ' + g2N(Number((tt * Math.LN2).toPrecision(2))) + ' years.',
          meta: { kind: kind, py: v + ' / 1000 * earth.half_life(1 / (4 * math.pi * ' + e + 'e20 / (3300 * 9.81 * ' + L + 'e3) / 3.156e7)) / math.log(2)' } });
      }
      const w0 = r.int(18, 95), T = r.pick([1000, 2000, 3000]), up = w0 * (1 - Math.exp(-T / tt));
      if (up < 5 || up > 0.9 * w0) again();
      g2Same(sg(w0 * (1 - roundTo(Math.exp(-T / t4), 4)), 3), sg(up, 3));
      return num({ prompt: start + 'still lies ' + w0 + ' m below the height at which it will come to rest. ' + eq + 'Take ' + tex('\\lambda = ' + g2M(L)) + ' km and ' + eta20 + '. ' + g2Rock + 'How far will the land rise in the next ' + g2N(T) + ' years? Answer in meters to three significant figures.',
        answer: up, sf: 3, unit: 'm', hints: ['Find ' + tex('\\tau') + ' in years first. Which share of the hollow is left after ' + g2N(T) + ' years?', 'The land rises by what the hollow loses: ' + tex('w\\,(1 - e^{-t/\\tau})') + '.'],
        why: tex('\\tau = \\dfrac{4\\pi \\times ' + tsg(e * 1e20, 2) + '}{3{,}300 \\times 9.81 \\times ' + tsg(L * 1000, 3) + '} = ' + tsg(tt * 3.156e7, 4)) + ' s, or ' + g2N(t4) + ' years. After ' + g2N(T) + ' years ' + tex('e^{-' + g2M(T) + '/' + g2S4(tt) + '} = ' + fx(Math.exp(-T / t4), 4)) + ' of the hollow is left, so the land rises by ' + tex(w0 + ' \\times (1 - ' + fx(Math.exp(-T / t4), 4) + ') = ' + sg(up, 3)) + ' m. At today\'s speed all the way it would be ' + tex(w0 + ' \\times ' + g2M(T) + '/' + g2S4(tt) + ' = ' + sg(w0 * T / t4, 3)) + ' m.',
        meta: { kind: kind, py: w0 + ' * (1 - earth.fraction_left(' + T + ', math.log(2) * 4 * math.pi * ' + e + 'e20 / (3300 * 9.81 * ' + L + 'e3) / 3.156e7))' } });
    }
    if (kind === 'two hollows') {
      const e = r.step(1, 8, 0.1), L = r.shuffle([r.step(1400, 3200, 100), r.step(260, 900, 20)]), T = r.pick([1000, 2000, 3000, 4000, 5000]), tt = L.map(function (x) { return g2Tau(x, e); }), left = tt.map(function (t) { return 100 * Math.exp(-T / t); });
      if (Math.min.apply(null, tt) < 300 || Math.max.apply(null, tt) > 30000 || Math.min.apply(null, left) < 3 || Math.max.apply(null, left) > 97) again();
      const wide = L[0] > L[1] ? 0 : 1;
      return tb({ prompt: 'Two invented regions lost their ice at the same time, and both lie on a mantle with ' + tex('\\eta = ' + tsg(e * 1e20, 2)) + ' Pa s. ' + eq.replace('such a hollow', 'the hollow under a load') + g2Rock + 'For each region fill in ' + tex('\\tau') + ' in thousands of years, to two decimal places, and the share of the hollow that is left ' + g2N(T) + ' years after the ice, to the nearest percent. Carry the unrounded ' + tex('\\tau') + ' into the last column.',
        header: ['Region', tex('\\lambda') + ' (km)', tex('\\tau') + ' (thousand years)', 'Left after ' + g2N(T) + ' years (%)'],
        rows: L.map(function (x, i) { return [i ? 'South' : 'North', g2N(x), g2Cell(tt[i] / 1000, 2, 0.01), g2Cell(left[i], 0, 0)]; }),
        hints: ['Look at the formula: does a wide hollow fade faster or more slowly than a narrow one?', 'Work out ' + tex('\\tau') + ' in seconds with ' + tex('\\lambda') + ' in meters, and divide by the seconds in a year. The share left is ' + tex('e^{-t/\\tau}') + '.'],
        why: L.map(function (x, i) { return (i ? 'South: ' : 'North: ') + tex('\\tau = \\dfrac{4\\pi \\times ' + tsg(e * 1e20, 2) + '}{3{,}300 \\times 9.81 \\times ' + tsg(x * 1000, 3) + '} = ' + tsg(tt[i] * 3.156e7, 4)) + ' s, or ' + g2N(g2Four(tt[i])) + ' years, and ' + tex('e^{-' + g2M(T) + '/' + g2S4(tt[i]) + '} = ' + fx(Math.exp(-T / g2Four(tt[i])), 3)) + '. '; }).join('') + 'The wide hollow in the ' + (wide ? 'south' : 'north') + ' fills faster. Hollows of one depth are pushed up by the same pressure, but under a wide one the flow reaches deeper, so the rock is sheared less and resists less.',
        meta: { kind: kind, py: '[v for x in (' + L.join(', ') + ') for t in (4 * math.pi * ' + e + 'e20 / (3300 * 9.81 * x * 1000 * 3.156e7),) for v in (t / 1000, 100 * math.exp(-' + T + ' / t))]' } });
    }
    // four hollows: the narrow one on stiff rock; then the widest load, the stiffest mantle under a very wide load, the narrowest on the softest mantle
    const S = [[r.step(400, 800, 50), r.step(5, 9, 0.5)], [r.step(2800, 3600, 100), r.step(6, 12, 1)], [r.step(1800, 2600, 100), r.step(13, 20, 1)], [r.step(200, 360, 20), r.step(0.5, 1.2, 0.1)]], tt = S.map(function (x) { return g2Tau(x[0], x[1]); }), T = r.pick([4000, 5000, 6000, 8000]);
    if (tt[0] < 1.6 * Math.max(tt[1], tt[2], tt[3])) again();
    const text = function (x) { return 'A load ' + g2N(x[0]) + ' km wide on a mantle of ' + tex(tsg(x[1] * 1e20, 2)) + ' Pa s'; };
    return mc(r, { prompt: 'Four invented ice masses melted ' + g2N(T) + ' years ago, all at once. Each had pressed a hollow into the ground. ' + eq + 'Take the width of the ice for ' + tex('\\lambda') + ', and ' + tex('\\rho = 3{,}300') + ' kg/m³ and ' + g2Grav + ' everywhere. Which hollow has the largest share of its depth left?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['The largest share is left where ' + tex('\\tau') + ' is longest. The densities, ' + tex('g') + ' and the time are the same for all four.', 'Compare ' + tex('\\eta/\\lambda') + '. A wide load fades faster than a narrow one on the same mantle.'],
      why: 'With ' + tex('\\tau = 4\\pi\\eta/(\\rho g\\lambda)') + ' the times are ' + tt.map(function (t, i) { return (i === 3 ? 'and ' : '') + g2N(100 * Math.round(t / 100)) + ' years'; }).join(', ') + ' for the loads of ' + S.map(function (x, i) { return (i === 3 ? 'and ' : '') + g2N(x[0]); }).join(', ') + ' km. After ' + g2N(T) + ' years ' + tt.map(function (t, i) { return (i === 3 ? 'and ' : '') + fx(100 * Math.exp(-T / t), 0) + '%'; }).join(', ') + ' of the depth is left. The widest ice and the stiffest mantle do not win, because what counts is the viscosity divided by the width.',
      meta: { kind: kind } });
  };

  // layers heated from below: [words, density, g, expansion per K, diffusivity, conductivity, difference in temperature in K, depth in m, viscosity in Pa s, the word for the depth]
  const g2Layers = [
    { n: 'The mantle of an invented rocky planet', deep: 'the mantle', rho: 4500, g: 9.81, a: 2e-5, kap: 1e-6, k: 4, dT: [1800, 2800, 100], d: [2000, 3000, 100], u: 'km', w: 'deep', eta: [2, 20, 1, 21] },
    { n: 'The upper mantle of an invented planet', deep: 'the upper mantle', rho: 3500, g: 9.81, a: 3e-5, kap: 1e-6, k: 3.3, dT: [1000, 1500, 50], d: [400, 700, 20], u: 'km', w: 'deep', eta: [2, 20, 1, 20] },
    { n: 'The ice shell of an invented moon, with an ocean below it,', deep: 'the ice', rho: 920, g: 1.3, a: 1.6e-4, kap: 1.4e-6, k: 2.6, dT: [80, 160, 10], d: [10, 40, 1], u: 'km', w: 'thick', eta: [1, 20, 1, 14] },
    { n: 'A layer of syrup in a laboratory tank', deep: 'the syrup', rho: 1400, g: 9.81, a: 4.5e-4, kap: 1.1e-7, k: 0.35, dT: [8, 40, 1], d: [5, 20, 0.5], u: 'cm', w: 'deep', eta: [10, 90, 5, 0] }
  ];
  const g2Ra = tex('\\mathrm{Ra} = \\dfrac{\\rho g\\alpha\\,\\Delta T\\,d^3}{\\eta\\kappa}');
  const g2Pick = function (r) {
    const L = r.pick(g2Layers), dT = r.step.apply(null, L.dT), d = r.step.apply(null, L.d), e = r.step(L.eta[0], L.eta[1], L.eta[2]) * Math.pow(10, L.eta[3]), m = d * (L.u === 'km' ? 1000 : 0.01), eta = Number(e.toPrecision(2));
    const buoy = L.rho * L.g * L.a * dT;                                  // rho g alpha dT
    return { L: L, dT: dT, d: d, m: m, eta: eta, buoy: buoy, Ra: buoy * m * m * m / (eta * L.kap), etaT: eta < 1000 ? String(eta) : tsg(eta, 2), lab: L.u === 'cm',
      props: tex('\\rho = ' + g2M(L.rho)) + ' kg/m³, ' + tex('g = ' + L.g) + ' m/s², a thermal expansion of ' + tex('\\alpha = ' + tsg(L.a, 2)) + ' per K and ' + tex('\\kappa = ' + tsg(L.kap, 2)) + ' m²/s' };
  };

  G['G2-07'] = function (r) {
    const kind = r.pick(['Rayleigh number', 'where it begins', 'heat carried', 'when it was hotter', 'which overturns']), p = g2Pick(r), L = p.L, hot = p.lab ? 'warmer by ' + p.dT + ' K at the bottom than at the top' : 'hotter by ' + g2N(p.dT) + ' K at the bottom than at the top, not counting the warming by compression';
    if (kind === 'Rayleigh number') {
      return num({ prompt: L.n + ' is ' + g2N(p.d) + ' ' + L.u + ' ' + L.w + ' and ' + hot + '. It has a viscosity of ' + tex(p.etaT) + ' Pa s, ' + p.props + '. What is its Rayleigh number? Answer to three significant figures.' + g2Pow,
        answer: p.Ra, sf: 3, unit: '', hints: ['The Rayleigh number compares the push of warm, light material with what holds it back: its viscosity, and the loss of its heat by conduction.', g2Ra + ', with the depth ' + tex('d') + ' in meters.'],
        why: tex('\\mathrm{Ra} = \\dfrac{' + g2M(L.rho) + ' \\times ' + L.g + ' \\times ' + tsg(L.a, 2) + ' \\times ' + g2M(p.dT) + ' \\times (' + (p.lab ? String(roundTo(p.m, 3)) : tsg(p.m, 3)) + ')^3}{' + p.etaT + ' \\times ' + tsg(L.kap, 2) + '} = ' + tsg(p.Ra, 3)) + '. ' + (p.Ra > 2000 ? 'Convection begins at about 1,000, so this layer overturns' + (p.Ra > 3e5 ? ' vigorously, with thin boundary layers at the top and the bottom.' : '.') : p.Ra > 700 ? 'Convection begins at about 1,000, so this layer is close to the limit.' : 'Convection begins at about 1,000, so this layer stays at rest, and heat only passes through it by conduction.') + ' The depth counts most, because it enters as its cube.',
        meta: { kind: kind, py: '(' + p.m + ' / (' + p.eta + ' * ' + L.kap + ' / (' + L.rho + ' * ' + L.g + ' * ' + L.a + ' * ' + p.dT + ')) ** (1 / 3)) ** 3' } });
    }
    if (kind === 'where it begins') {
      const Rc = r.pick([1000, 1100, 1700]), way = r.int(0, 1), d = Math.pow(Rc * p.eta * L.kap / p.buoy, 1 / 3), lim = p.buoy * p.m * p.m * p.m / (Rc * L.kap), crit = 'Convection begins at a Rayleigh number of ' + g2N(Rc) + '. ';
      if (way) {
        if (L.deep === 'the mantle') again();
        const out = p.lab ? 100 * d : d / 1000, un = p.lab ? 'cm' : 'km', c4 = g2Four(Math.pow(d, 3));
        g2Same(sg(Math.pow(c4, 1 / 3), 3), sg(d, 3));
        return num({ prompt: (p.lab ? 'A layer of syrup is poured into a tank and warmed from below until it is ' + hot + '.' : L.deep === 'the ice' ? 'The ice shell of an invented moon slowly grows thicker over its ocean. It is ' + hot + '.' : 'Heated by the core, a layer of hot rock at the bottom of an invented planet\'s mantle slowly grows thicker. It is ' + hot + '.') + ' It has a viscosity of ' + tex(p.etaT) + ' Pa s, ' + p.props + '. ' + crit + 'How thick must the layer be before it starts to overturn? Answer in ' + un + ' to three significant figures.',
          answer: out, sf: 3, unit: un, hints: ['Everything in the Rayleigh number is known but the thickness. Which thickness makes it ' + g2N(Rc) + '?', tex('d^3 = \\dfrac{\\mathrm{Ra_c}\\,\\eta\\kappa}{\\rho g\\alpha\\,\\Delta T}') + ', in cubic meters.'],
          why: tex('d^3 = \\dfrac{' + g2M(Rc) + ' \\times ' + p.etaT + ' \\times ' + tsg(L.kap, 2) + '}{' + g2M(L.rho) + ' \\times ' + L.g + ' \\times ' + tsg(L.a, 2) + ' \\times ' + g2M(p.dT) + '} = ' + g2S4(c4)) + ' m³, so ' + tex('d = ' + (p.lab ? sg(d, 3) : g2Tex(d))) + ' m, or ' + g2Txt(out) + ' ' + un + '. A viscosity ten times as high would make the least thickness only ' + tex('10^{1/3}') + ', or 2.2, times as large.',
          meta: { kind: kind, py: 'earth.solve(lambda d: ' + L.rho + ' * ' + L.g + ' * ' + L.a + ' * ' + p.dT + ' * d ** 3 / (' + p.eta + ' * ' + L.kap + ') / ' + Rc + ' - 1, 1e-4, 1e7) * ' + (p.lab ? '100' : '0.001') } });
      }
      return num({ prompt: L.n + ' is ' + g2N(p.d) + ' ' + L.u + ' ' + L.w + ' and ' + hot + '. It has ' + p.props + '. Its viscosity is not known. ' + crit + 'What is the highest viscosity at which the layer still overturns? Answer in Pa s to three significant figures.' + g2Pow,
        answer: lim, sf: 3, unit: 'Pa s', hints: ['The stiffer the layer, the lower its Rayleigh number. At the limit the number is ' + g2N(Rc) + '.', tex('\\eta = \\dfrac{\\rho g\\alpha\\,\\Delta T\\,d^3}{\\mathrm{Ra_c}\\,\\kappa}') + ', with ' + tex('d') + ' in meters.'],
        why: tex('\\eta = \\dfrac{' + g2M(L.rho) + ' \\times ' + L.g + ' \\times ' + tsg(L.a, 2) + ' \\times ' + g2M(p.dT) + ' \\times (' + (p.lab ? String(roundTo(p.m, 3)) : tsg(p.m, 3)) + ')^3}{' + g2M(Rc) + ' \\times ' + tsg(L.kap, 2) + '} = ' + tsg(lim, 3)) + ' Pa s. ' + (p.lab ? 'Thick syrup has 50 to 100 Pa s at room temperature, so ' + (lim > 250 ? 'this tank will overturn.' : 'this tank is not far from the limit.') : L.deep === 'the ice' ? 'Ice near its melting point has about ' + tex('10^{14}') + ' to ' + tex('10^{15}') + ' Pa s, so ' + (lim > 1.5e15 ? 'such a shell can overturn.' : 'it depends on the grain size of the ice whether the shell overturns.') : 'The rock of Earth\'s mantle has about ' + tex('10^{20}') + ' to ' + tex('10^{22}') + ' Pa s, far less, although it is solid.'),
        meta: { kind: kind, py: 'earth.solve(lambda x: ' + [L.rho, L.g, L.a, p.dT].join(' * ') + ' * ' + p.m + ' ** 3 / (10 ** x * ' + L.kap + ') / ' + Rc + ' - 1, -3, 35) and 10 ** earth.solve(lambda x: ' + [L.rho, L.g, L.a, p.dT].join(' * ') + ' * ' + p.m + ' ** 3 / (10 ** x * ' + L.kap + ') / ' + Rc + ' - 1, -3, 35)' } });
    }
    if (kind === 'heat carried') {
      const Ra = Number(p.Ra.toPrecision(2)), Nu = Math.pow(Ra / 1000, 1 / 3), q = 1000 * Nu * L.k * p.dT / p.m, del = p.m / (2 * Nu), n4 = g2Four(Nu), law = 'The heat flow is ' + tex('\\mathrm{Nu}') + ' times what conduction alone would carry through the resting layer, and ' + tex('\\mathrm{Nu} = (\\mathrm{Ra}/1{,}000)^{1/3}') + '. ';
      if (p.lab || Ra < 8000) again();
      const start = L.n + ' is ' + g2N(p.d) + ' ' + L.u + ' ' + L.w + ' and ' + hot + '. It overturns with a Rayleigh number of ' + tex(tsg(Ra, 2)) + '. ';
      if (r.int(0, 1)) {
        g2Same(sg(1000 * n4 * L.k * p.dT / p.m, 3), sg(q, 3));
        return num({ prompt: start + 'Its conductivity is ' + fx(L.k, 1) + ' W/(m K). ' + law + 'How much heat flows out through the top? Answer in mW/m² to three significant figures.',
          answer: q, sf: 3, unit: 'mW/m²', hints: ['Find first what conduction alone would carry: the conductivity times the difference in temperature, divided by the depth.', tex('q = \\mathrm{Nu}\\,\\dfrac{k\\,\\Delta T}{d}') + ', with ' + tex('d') + ' in meters.'],
          why: tex('\\mathrm{Nu} = (' + tsg(Ra, 2) + '/1{,}000)^{1/3} = ' + sg(Nu, 4)) + ', so ' + tex('q = ' + sg(Nu, 4) + ' \\times \\dfrac{' + fx(L.k, 1) + ' \\times ' + g2M(p.dT) + '}{' + tsg(p.m, 3) + '} = ' + sg(q / 1000, 3)) + ' W/m², or ' + g2Txt(q) + ' mW/m². ' + (L.deep === 'the mantle' ? 'For comparison, the mean heat flow of Earth is close to 90 mW/m², part of it made by radioactivity in the crust.' : 'With the exponent one third the depth cancels: a deeper layer of the same material would lose as much heat from each square meter.'),
          meta: { kind: kind, py: '1000 * ' + L.k + ' * ' + p.dT + ' * (' + Ra + ' / (1000 * ' + p.m + ' ** 3)) ** (1 / 3)' } });
      }
      g2Same(sg(p.m / (2 * n4) / 1000, 3), sg(del / 1000, 3));
      return num({ prompt: start + law + 'Nearly all of the change in temperature takes place in two thin boundary layers, half of it at the top and half at the bottom, and heat crosses them by conduction. How thick is the one at the top? Answer in km to three significant figures.',
        answer: del / 1000, sf: 3, unit: 'km', hints: ['Conduction through the top boundary layer must carry the whole heat flow. Half of ' + tex('\\Delta T') + ' falls across it.', tex('\\dfrac{k\\,\\Delta T/2}{\\delta} = \\mathrm{Nu}\\,\\dfrac{k\\,\\Delta T}{d}') + ', so ' + tex('\\delta = \\dfrac{d}{2\\,\\mathrm{Nu}}') + '.'],
        why: tex('\\mathrm{Nu} = (' + tsg(Ra, 2) + '/1{,}000)^{1/3} = ' + sg(Nu, 4)) + ', and ' + tex('\\delta = \\dfrac{' + g2M(p.d) + '}{2 \\times ' + sg(Nu, 4) + '} = ' + sg(del / 1000, 3)) + ' km. ' + (L.deep === 'the ice' ? 'Below this thin, cold lid the ice has nearly one temperature.' : 'This cold layer is what moves as plates. Between the two boundary layers the temperature follows the adiabat.'),
        meta: { kind: kind, py: p.d + ' / 2 * (1000 / ' + Ra + ') ** (1 / 3)' } });
    }
    if (kind === 'when it was hotter') {
      const up = r.int(0, 3) > 0, F = up ? r.pick([5, 8, 10, 20, 30, 40, 50, 60, 80, 100]) : r.pick([3, 4, 5, 6, 8, 10]), g = up ? r.step(1.05, 1.3, 0.05) : r.step(0.75, 0.95, 0.05), R = up ? F * g : g / F, c = Math.pow(R, 1 / 3), out = [R, g * c, 1 / c, c * c], dp = up ? 2 : 3;
      return tb({ prompt: (up ? 'Early in the history of an invented planet its mantle was hotter. The difference in temperature that drives convection was ' + fx(g, 2) + ' times what it is today, and the viscosity was ' + F + ' times lower.' : 'An invented planet will go on cooling. One day the difference in temperature that drives convection in its mantle will be ' + fx(g, 2) + ' times what it is today, and the viscosity will be ' + F + ' times higher.') + ' Nothing else in ' + g2Ra + ' changes. The heat flow is ' + tex('\\mathrm{Nu}\\,k\\,\\Delta T/d') + ' with ' + tex('\\mathrm{Nu}') + ' proportional to ' + tex('\\mathrm{Ra}^{1/3}') + ', the boundary layers have a thickness proportional to ' + tex('d/\\mathrm{Nu}') + ', and the speed of the flow is proportional to ' + tex('\\mathrm{Ra}^{2/3}') + '. By what factor does each quantity differ from today? Give all four factors to ' + (up ? 'two' : 'three') + ' decimal places, and carry unrounded values through the work.',
        header: ['Quantity', 'Factor (then ÷ today)'],
        rows: [['Rayleigh number', g2Cell(out[0], dp, Math.pow(10, -dp))], ['Heat flow', g2Cell(out[1], dp, Math.pow(10, -dp))], ['Thickness of the boundary layers', g2Cell(out[2], dp, Math.pow(10, -dp))], ['Speed of the flow', g2Cell(out[3], dp, Math.pow(10, -dp))]],
        hints: ['The Rayleigh number is proportional to the difference in temperature and inversely proportional to the viscosity.', 'The heat flow has the difference in temperature in it twice: once by itself, and once inside ' + tex('\\mathrm{Ra}^{1/3}') + '.'],
        why: 'The Rayleigh number changes by ' + tex(up ? fx(g, 2) + ' \\times ' + F + ' = ' + fx(R, 2) : fx(g, 2) + '/' + F + ' = ' + sg(R, 4)) + ', and its cube root by ' + tex(sg(c, 4)) + '. So the heat flow changes by ' + tex(fx(g, 2) + ' \\times ' + sg(c, 4) + ' = ' + fx(out[1], dp)) + ', the boundary layers by ' + tex('1/' + sg(c, 4) + ' = ' + fx(out[2], dp)) + ' and the speed by ' + tex(sg(c, 4) + '^2 = ' + fx(out[3], dp)) + '. ' + (up ? 'A mantle ' + F + ' times softer loses only ' + fx(out[1], 1) + ' times as much heat. A hot, soft mantle cools fast and stiffens, and then it cools more slowly: its viscosity acts as a thermostat.' : 'Stiffer rock carries its heat out more slowly, so the planet cools ever more slowly.'),
        meta: { kind: kind, py: '(lambda R: [R, ' + g + ' * math.exp(math.log(R) / 3), R ** (-1 / 3), math.exp(math.log(R) * 2 / 3)])(' + g + (up ? ' * ' : ' / ') + F + ')' } });
    }
    // four layers of one rock: the right one; then the thickest but far too stiff, the softest but thin, the one with the largest difference in temperature but thin and stiff
    const S = [[r.int(120, 220), r.step(700, 1100, 50), r.step(1, 5, 1), 20], [r.int(320, 480), r.step(800, 1200, 50), r.step(2, 8, 1), 23], [r.int(18, 32), r.step(500, 900, 50), r.step(1, 4, 1), 19], [r.int(60, 95), r.step(1300, 1500, 50), r.step(4, 9, 1), 21]];
    const R4 = S.map(function (s) { return 3500 * 9.81 * 3e-5 * s[1] * Math.pow(1000 * s[0], 3) / (s[2] * Math.pow(10, s[3]) * 1e-6); }), text = function (s) { return s[0] + ' km thick, hotter by ' + g2N(s[1]) + ' K below, with ' + tex(tsg(s[2] * Math.pow(10, s[3]), 2)) + ' Pa s'; };
    if (R4[0] < 1800 || Math.max(R4[1], R4[2], R4[3]) > 600) again();
    return mc(r, { prompt: 'Four invented planets each have one layer of soft rock that is heated from below. In all four the rock has ' + tex('\\rho = 3{,}500') + ' kg/m³, ' + tex('\\alpha = 3.0\\times10^{-5}') + ' per K and ' + tex('\\kappa = 1.0\\times10^{-6}') + ' m²/s, and ' + g2Grav + '. The differences in temperature do not count the warming by compression. Convection begins at a Rayleigh number of about 1,000. Which layer overturns?',
      right: text(S[0]), wrong: S.slice(1).map(text),
      hints: ['No single property decides. Put the three together in the Rayleigh number.', g2Ra + '. Compare ' + tex('\\Delta T\\,d^3/\\eta') + ' first, since the rest is the same for all.'],
      why: 'The Rayleigh numbers are ' + R4.map(function (x, i) { return (i === 3 ? 'and ' : '') + (x < 1 ? sg(x, 2) : g2N(Number(x.toPrecision(2)))); }).join(', ') + ' for the layers of ' + S.map(function (s, i) { return (i === 3 ? 'and ' : '') + s[0]; }).join(', ') + ' km. Only the layer of ' + S[0][0] + ' km is above 1,000. The thickest layer is too stiff, the softest one is too thin, and a large difference in temperature cannot make up for a small thickness.',
      meta: { kind: kind } });
  };
