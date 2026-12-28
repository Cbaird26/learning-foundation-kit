  // ---------------------------------------------------------------------------------------------------------------------
  // S1, mineralogy: Miller indices and the angles between faces, X-ray diffraction, mineral formulas from analyses
  // ---------------------------------------------------------------------------------------------------------------------
  const s1Name = function (f) { return '(' + f.map(function (x) { return x < 0 ? '\\bar{' + -x + '}' : String(x); }).join('') + ')'; };      // [2, 1, -3] is (21\bar{3})
  // every step of a printed solution is worked from the figures printed before it: a draw is dropped when that ends on another figure than the exact sum
  const s1Chain = function (shown, exact) { if (shown !== exact) again(); };
  const s1Acos = function (c) { return fx(E().deg(Math.acos(roundTo(c, 4))), 1); };              // the angle that belongs to a printed cosine
  const s1Gcd = function (a, b) { return b ? s1Gcd(b, a % b) : a; };
  const s1Frac = function (n, d) { const g = s1Gcd(Math.abs(n), d); n /= g; d /= g; return d === 1 ? String(n) : (n < 0 ? '-' : '') + '\\tfrac{' + Math.abs(n) + '}{' + d + '}'; };
  const s1Dot = function (f, g) { return f[0] * g[0] + f[1] * g[1] + f[2] * g[2]; };
  const s1Phi = function (f, g) { return E().deg(Math.acos(Math.max(-1, Math.min(1, s1Dot(f, g) / Math.sqrt(s1Dot(f, f) * s1Dot(g, g)))))); };      // between two normals of a cubic crystal
  const s1Paren = function (x) { return x < 0 ? '(' + x + ')' : String(x); };
  // the sum in the cosine and the roots under it, as printed: 1 \times 2 + 1 \times 1 + 0 \times 1
  const s1Cos = function (f, g) { return '\\dfrac{' + [0, 1, 2].map(function (i) { return s1Paren(f[i]) + ' \\times ' + s1Paren(g[i]); }).join(' + ') + '}{\\sqrt{' + s1Dot(f, f) + '}\\,\\sqrt{' + s1Dot(g, g) + '}}'; };
  // orthorhombic minerals and their cell edges a, b, c in ångströms
  const s1Cells = [['Topaz', 4.65, 8.80, 8.39], ['Aragonite', 4.96, 7.97, 5.74], ['Olivine rich in magnesium', 4.76, 10.21, 5.98], ['Andalusite', 7.80, 7.90, 5.56]];
  const s1Low = [[1, 1, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [2, 1, 0], [1, 2, 0], [0, 2, 1], [0, 1, 2], [1, 0, 2], [2, 0, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [2, 2, 1], [2, 1, 2], [1, 2, 2], [3, 2, 1], [2, 1, 3], [1, 2, 3], [1, 3, 2], [3, 1, 2], [2, 3, 1], [1, 3, 0], [3, 1, 0], [2, 1, 4], [1, 2, 4]];
  // cubic minerals with forms that their crystals show
  const s1Forms = [['Garnet', [[1, 1, 0], [2, 1, 1], [3, 2, 1]]], ['Fluorite', [[1, 0, 0], [1, 1, 1], [1, 1, 0], [3, 1, 1], [2, 1, 0]]], ['Magnetite', [[1, 1, 1], [1, 1, 0], [3, 1, 1]]], ['Galena', [[1, 0, 0], [1, 1, 1], [1, 1, 0], [2, 2, 1]]]];
  // two faces that meet in an edge: [mineral, the shape, the faces]
  const s1Edges = [['garnet', 'a dodecahedron', [1, 1, 0], [1, 0, 1]], ['garnet', 'a trapezohedron', [2, 1, 1], [2, 1, -1]], ['garnet', 'a trapezohedron', [2, 1, 1], [1, 2, 1]], ['pyrite', 'a pyritohedron', [2, 1, 0], [2, -1, 0]], ['pyrite', 'a pyritohedron', [2, 1, 0], [1, 0, 2]],
    ['fluorite', 'a tetrahexahedron', [2, 1, 0], [2, 0, 1]], ['fluorite', 'a cube with beveled edges', [1, 0, 0], [3, 1, 0]], ['fluorite', 'a cube with beveled edges', [1, 0, 0], [2, 1, 0]], ['magnetite', 'an octahedron with its edges cut off', [1, 1, 1], [1, 1, 0]],
    ['an invented cubic mineral', 'a trapezohedron', [3, 1, 1], [3, 1, -1]], ['an invented cubic mineral', 'a trapezohedron', [3, 1, 1], [1, 3, 1]], ['an invented cubic mineral', 'a trisoctahedron', [2, 2, 1], [2, 1, 2]], ['an invented cubic mineral', 'a trisoctahedron', [2, 2, 1], [2, 2, -1]],
    ['an invented cubic mineral', 'a hexoctahedron', [3, 2, 1], [3, 1, 2]], ['an invented cubic mineral', 'a hexoctahedron', [3, 2, 1], [3, 2, -1]]];
  // faces beside (001): [the face, the face whose tilt is 90 degrees less this one, the face with the nearest tilt]
  const s1Tilts = [[[1, 1, 2], [1, 1, 1], [1, 2, 3]], [[1, 1, 3], [3, 3, 2], [0, 1, 2]], [[3, 3, 2], [1, 1, 3], [0, 2, 1]], [[2, 2, 1], [1, 1, 4], [0, 3, 1]], [[1, 1, 4], [2, 2, 1], [0, 1, 3]], [[0, 1, 3], [0, 3, 1], [1, 1, 4]], [[0, 3, 1], [0, 1, 3], [2, 2, 1]], [[0, 1, 2], [0, 2, 1], [1, 1, 3]], [[0, 2, 1], [0, 1, 2], [3, 3, 2]]];
  // turn both faces the same way by a symmetry of the cube: the angle between them stays as it is
  const s1Turn = function (r, f, g) { const o = r.shuffle([0, 1, 2]), s = [r.pick([1, 1, -1]), r.pick([1, 1, -1]), r.pick([1, 1, -1])], t = function (v) { return o.map(function (i, k) { return v[i] ? v[i] * s[k] : 0; }); }; return [t(f), t(g)]; };

  G['S1-02'] = function (r) {
    const kind = r.pick(['indices from cuts', 'where it cuts', 'angle of the normals', 'inside angle', 'which face']);
    const cubic = tex('\\cos\\phi = \\dfrac{h_1h_2 + k_1k_2 + l_1l_2}{\\sqrt{h_1^2 + k_1^2 + l_1^2}\\,\\sqrt{h_2^2 + k_2^2 + l_2^2}}'), abc = ['a', 'b', 'c'];
    if (kind === 'indices from cuts' || kind === 'where it cuts') {
      const q = r.pick(s1Cells), edge = q.slice(1), cell = q[0] + ' is orthorhombic, with the cell edges ' + tex('a = ' + fx(edge[0], 2)) + ' Å, ' + tex('b = ' + fx(edge[1], 2)) + ' Å and ' + tex('c = ' + fx(edge[2], 2)) + ' Å. ';
      if (kind === 'where it cuts') {
        const f = r.pick(s1Low), on = r.shuffle([0, 1, 2].filter(function (i) { return f[i]; })), i = on[0], j = on[1], x = r.step(4, 24, 0.1), n = Number(sg(x / edge[i], 4)), m = Number(sg(n * f[i] / f[j], 4)), z = x * f[i] / f[j] * edge[j] / edge[i];
        if (f[i] === f[j] || z < 2 || z > 45) again();
        s1Chain(fx(m * edge[j], 1), fx(z, 1));
        return num({ prompt: cell + 'A crystal has the face ' + tex(s1Name(f)) + '. Move the face, parallel to itself, until it cuts the ' + tex(abc[i]) + ' axis at ' + fx(x, 1) + ' Å. Where does it cut the ' + tex(abc[j]) + ' axis? Answer in Å, to one decimal place.',
          answer: z, dp: 1, tol: 0.1, unit: 'Å', hints: ['The indices are the reciprocals of the cuts, counted in cell edges. Moving the face keeps the ratio of the cuts.', 'Count the given cut in edges of its own axis, change it by the ratio of the two indices, and turn it back into ångströms with the other edge.'],
          why: 'The cut on ' + tex(abc[i]) + ' is ' + tex(fx(x, 1) + '/' + fx(edge[i], 2) + ' = ' + sg(n, 4)) + ' cell edges. The cuts go with the reciprocals of the indices, so on ' + tex(abc[j]) + ' the face cuts ' + tex(sg(n, 4) + ' \\times ' + f[i] + '/' + f[j] + ' = ' + sg(m, 4)) + ' edges, which is ' + tex(sg(m, 4) + ' \\times ' + fx(edge[j], 2) + ' = ' + fx(z, 1)) + ' Å. ' + (f[j] > f[i] ? 'The larger index belongs to the axis that is cut after fewer edges.' : 'The smaller index belongs to the axis that is cut after more edges.'),
          meta: { kind: kind, py: x + ' * ' + f[i] + ' / ' + f[j] + ' * ' + edge[j] + ' / ' + edge[i] } });
      }
      const pickFace = function () { const f = r.pick(s1Low).slice(), on = [0, 1, 2].filter(function (i) { return f[i]; }); if (r.int(0, 4) < 2) f[r.pick(on)] *= -1; return f; };
      const F = [pickFace(), pickFace()], p = F.map(function (f) { const L = f.reduce(function (m, x) { return x ? m * Math.abs(x) / s1Gcd(m, Math.abs(x)) : m; }, 1); return r.pick(L % 2 ? [L, 2 * L] : [L / 2, L]); });      // the smallest number that clears the fractions
      const X = F.map(function (f, n) { return f.map(function (h, i) { return h ? roundTo(p[n] / h * edge[i], 2) : null; }); }), m0 = F.map(function (f) { return f.map(Math.abs).join(); });
      if (m0[0] === m0[1] || X[0].concat(X[1]).some(function (x) { return Math.abs(x) > 48; }) || p[0] === 1 && p[1] === 1) again();
      const cut = function (n) { return F[n].map(function (h, i) { return h ? tex(s1Frac(p[n], Math.abs(h)).replace(/^/, h < 0 ? '-' : '') + abc[i]) : null; }).filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
      return tb({ prompt: cell + 'Two faces of a crystal were extended until they cut the axes at the distances in the table. "Parallel" means that the face never cuts that axis, and a minus sign means the negative side. Fill in the Miller indices as whole numbers, with a minus sign where a bar belongs.',
        header: ['Face', 'Cuts a at (Å)', 'Cuts b at (Å)', 'Cuts c at (Å)', 'h', 'k', 'l'],
        rows: [0, 1].map(function (n) { return [String(n + 1)].concat(X[n].map(function (x) { return x === null ? 'parallel' : fx(x, 2).replace('-', '−'); }), F[n].map(function (h) { return { v: h, dp: 0, tol: 0.01 }; })); }),
        hints: ['Count each distance in edges of its own axis: divide it by ' + tex('a') + ', ' + tex('b') + ' or ' + tex('c') + '.', 'Take the reciprocals, with zero for an axis that is never cut, and multiply all three by the smallest number that clears the fractions.'],
        why: [0, 1].map(function (n) { return 'Face ' + (n + 1) + ' cuts at ' + cut(n) + '. The reciprocals are ' + F[n].map(function (h) { return tex(h ? s1Frac(h, p[n]) : '0'); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + (p[n] > 1 ? ', and ' + p[n] + ' times each gives ' : ', which gives ') + tex(s1Name(F[n])) + '.'; }).join(' ') + ' The indices are not the distances: the nearer the cut, the larger the index.',
        meta: { kind: kind, py: '[round(v * m) for f in (' + X.map(function (x) { return '(' + x.map(function (d, i) { return '(' + (d === null ? 'None' : d) + ', ' + edge[i] + ')'; }).join(', ') + ')'; }).join(', ') + ') for rs in [[(e / x if x else 0) for x, e in f]] for m in [next(n for n in range(1, 61) if all(abs(v * n - round(v * n)) < 0.03 for v in rs))] for v in rs]' } });
    }
    if (kind === 'angle of the normals') {
      const q = r.pick(s1Forms), f = r.pick(q[1]), g0 = r.pick(q[1]), t = s1Turn(r, g0, g0), g = t[0], phi = s1Phi(f, g);
      if (phi < 12 || phi > 88.5 || Math.abs(phi - 54.74) < 0.1 || Math.abs(phi - 30) < 0.1 || Math.abs(phi - 70.53) < 0.1) again();      // the lesson works these three
      s1Chain(s1Acos(Math.cos(E().rad(phi))), fx(phi, 1));
      return num({ prompt: q[0] + ' is cubic, and one of its crystals shows the faces ' + tex(s1Name(f)) + ' and ' + tex(s1Name(g)) + '. What angle do the normals of these two faces make with each other? Answer in degrees, to one decimal place.',
        answer: phi, dp: 1, tol: 0.1, unit: '°', hints: ['In a cubic crystal the normal of ' + tex('(hkl)') + ' points along ' + tex('[hkl]') + '. Take the dot product of the two directions.', cubic + '.'],
        why: tex('\\cos\\phi = ' + s1Cos(f, g) + ' = ' + fx(Math.cos(E().rad(phi)), 4)) + ', so ' + tex('\\phi = ' + fx(phi, 1) + '^\\circ') + '. Every crystal of ' + q[0].toLowerCase() + ', large or small, shows the same angle between these two faces.',
        meta: { kind: kind, py: 'math.degrees(math.atan2(math.sqrt(' + s1Dot(f, f) * s1Dot(g, g) + ' - ' + s1Dot(f, g) + ' ** 2), ' + s1Dot(f, g) + '))' } });
    }
    if (kind === 'inside angle') {
      const q = r.pick(s1Edges), t = s1Turn(r, q[2], q[3]), f = t[0], g = t[1], phi = s1Phi(f, g);
      return num({ prompt: 'A crystal of ' + q[0] + ' has the shape of ' + q[1] + '. The faces ' + tex(s1Name(f)) + ' and ' + tex(s1Name(g)) + ' meet in an edge, and the crystal is cubic. A contact goniometer laid across that edge reads the inside angle, through the crystal. What should it read? Answer in degrees, to one decimal place.',
        answer: 180 - phi, dp: 1, tol: 0.1, unit: '°', hints: ['Find the angle between the normals first. Is that the angle that the goniometer reads?', cubic + ', and the two angles add up to 180°.'],
        why: tex('\\cos\\phi = ' + s1Cos(f, g) + ' = ' + fx(Math.cos(E().rad(phi)), 4)) + ', so the normals make an angle of ' + fx(phi, 1) + '° and the goniometer reads ' + tex('180^\\circ - ' + fx(phi, 1) + '^\\circ = ' + fx(180 - phi, 1) + '^\\circ') + '. The flatter the edge, the closer the reading comes to 180°.',
        meta: { kind: kind, py: '180 - math.degrees(math.acos((' + [0, 1, 2].map(function (i) { return s1Paren(f[i]) + ' * ' + s1Paren(g[i]); }).join(' + ') + ') / math.sqrt(' + s1Dot(f, f) + ' * ' + s1Dot(g, g) + ')))' } });
    }
    // one bar in every name: on the first or the second index, or, for a face at the bottom of the crystal, on the third
    const q = r.pick(s1Tilts), bar = function (f) { const v = r.int(0, 1) ? [f[1], f[0], f[2]] : f.slice(), k = v[0] && v[1] ? r.int(0, 1) : v[0] ? 0 : 1; v[k] = -v[k]; return v; };
    const face = bar(q[0]), low = [Math.abs(face[0]), Math.abs(face[1]), -face[2]], comp = bar(q[1]), near = bar(q[2]), top = [0, 0, 1], phi = s1Phi(face, top), read = roundTo(180 - phi, 1);
    return mc(r, { prompt: 'A crystal of an invented cubic mineral has a flat top, the face ' + tex('(001)') + '. A goniometer laid across the edge between the top and a slanting face reads an inside angle of ' + fx(read, 1) + '°, good to 0.3°. Which face is the slanting one?',
      right: tex(s1Name(face)), wrong: [low, comp, near].map(function (f) { return tex(s1Name(f)); }),
      hints: ['The goniometer does not read the angle between the normals. How are the two related?', 'In a cubic crystal the normal of ' + tex('(hkl)') + ' makes an angle with that of ' + tex('(001)') + ' whose cosine is ' + tex('l/\\sqrt{h^2 + k^2 + l^2}') + '.'],
      why: 'The normals make an angle of ' + tex('180^\\circ - ' + fx(read, 1) + '^\\circ = ' + fx(180 - read, 1) + '^\\circ') + '. For ' + tex(s1Name(face)) + ' the cosine is ' + tex(face[2] + '/\\sqrt{' + s1Dot(face, face) + '} = ' + fx(Math.cos(E().rad(phi)), 4)) + ', which is ' + fx(phi, 1) + '°. The normal of ' + tex(s1Name(low)) + ' does stand ' + fx(s1Phi(low, top), 1) + '° from that of the top, but that face is at the bottom of the crystal. The normals of ' + tex(s1Name(comp)) + ' and ' + tex(s1Name(near)) + ' stand ' + fx(s1Phi(comp, top), 1) + '° and ' + fx(s1Phi(near, top), 1) + '° from it, and the instrument is good enough to rule both out.',
      meta: { kind: kind } });
  };

  const s1Lam = 1.5406, s1Copper = 'the copper line, 1.5406 Å';
  // powders: [what gives the peak, the spacing in ångströms from, to, what the spacing says]
  const s1Powders = [['Clay from an invented salt marsh gives its first strong peak', 12.4, 15.4, 'Smectite, a clay that swells, has layers this far apart, and the distance grows with the water between them.'],
    ['Powder from an invented black shale gives its first strong peak', 9.92, 10.18, 'The layers of mica and of its fine-grained relative illite lie about 10 Å apart.'],
    ['Powder from an invented green schist gives its first strong peak', 14.02, 14.36, 'The layers of chlorite repeat after about 14 Å.'],
    ['A white vein in an invented limestone gives its strongest peak', 2.985, 3.034, 'The strongest reflection of pure calcite has 3.04 Å. Magnesium, a smaller ion, draws the sheets closer together.'],
    ['Olivine from an invented lava gives the peak of its planes ' + '$(130)$', 2.77, 2.829, 'This spacing grows from 2.77 Å in olivine without iron to 2.83 Å in olivine without magnesium.'],
    ['Brown sphalerite from an invented mine gives its strongest peak', 3.122, 3.134, 'Pure zinc sulfide has 3.12 Å here, and iron in place of zinc widens the crystal a little.']];
  // cubic minerals whose cell changes with their composition: [what, the edge from, to, the planes, what the edge says]
  const s1Series = [['Red garnet from an invented schist was ground to powder', 11.47, 11.6, [4, 2, 0], 'Garnets run from 11.46 Å with magnesium to 12.05 Å with calcium and iron, so the cell alone narrows down the composition.'],
    ['Green garnet from an invented marble was ground to powder', 11.85, 12.03, [4, 2, 0], 'Garnets run from 11.46 Å with magnesium to 12.05 Å with calcium and iron, so the cell alone narrows down the composition.'],
    ['Black grains from an invented beach were ground to powder', 8.11, 8.36, [3, 1, 1], 'Spinel has 8.08 Å and magnetite 8.40 Å, and mixtures of the two lie between.'],
    ['A brown oxide of magnesium and iron was made in a furnace and ground to powder', 4.22, 4.3, [2, 0, 0], 'Pure MgO has 4.21 Å. Iron ions are larger than magnesium ions and widen the cell.'],
    ['A gray mineral of lead, sulfur and selenium from an invented vein was ground to powder', 5.95, 6.11, [2, 2, 0], 'Pure galena has 5.94 Å. Selenium ions are larger than sulfur ions and widen the cell.']];
  // cubic minerals with one composition: [name, edge, planes that give clear peaks]
  const s1Cubic = [['Sylvite', 6.29, [[2, 0, 0], [2, 2, 0], [4, 2, 0], [4, 2, 2]]], ['Pyrite', 5.42, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1]]], ['Sphalerite', 5.41, [[1, 1, 1], [2, 2, 0], [3, 1, 1], [3, 3, 1]]], ['Gold', 4.08, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1]]], ['Copper', 3.61, [[1, 1, 1], [2, 0, 0], [2, 2, 0]]],
    ['Diamond', 3.57, [[1, 1, 1], [2, 2, 0], [3, 1, 1]]], ['Uraninite', 5.47, [[1, 1, 1], [2, 0, 0], [2, 2, 0], [3, 1, 1], [3, 3, 1]]], ['Spinel', 8.08, [[2, 2, 0], [3, 1, 1], [4, 0, 0]]], ['Cuprite', 4.27, [[1, 1, 1], [2, 0, 0], [2, 2, 0]]], ['Grossular garnet', 11.85, [[4, 0, 0], [4, 2, 0], [4, 2, 2]]]];
  // the planes that go with N = h² + k² + l², for the sums that three squares can make
  const s1Planes = { 1: [1, 0, 0], 2: [1, 1, 0], 3: [1, 1, 1], 4: [2, 0, 0], 5: [2, 1, 0], 6: [2, 1, 1], 8: [2, 2, 0], 9: [3, 0, 0], 10: [3, 1, 0], 11: [3, 1, 1], 12: [2, 2, 2], 13: [3, 2, 0], 14: [3, 2, 1], 16: [4, 0, 0], 17: [4, 1, 0], 18: [4, 1, 1], 19: [3, 3, 1], 20: [4, 2, 0], 21: [4, 2, 1], 22: [3, 3, 2], 24: [4, 2, 2], 25: [4, 3, 0], 26: [5, 1, 0], 27: [5, 1, 1], 29: [5, 2, 0], 30: [5, 2, 1], 32: [4, 4, 0], 33: [5, 2, 2], 34: [5, 3, 0], 35: [5, 3, 1], 36: [6, 0, 0], 37: [6, 1, 0], 38: [6, 1, 1], 40: [6, 2, 0],
    41: [6, 2, 1], 42: [5, 4, 1], 43: [5, 3, 3], 44: [6, 2, 2], 45: [6, 3, 0], 46: [6, 3, 1], 48: [4, 4, 4], 49: [6, 3, 2], 50: [5, 4, 3], 51: [5, 5, 1], 52: [6, 4, 0], 53: [6, 4, 1], 54: [6, 3, 3], 56: [6, 4, 2], 57: [5, 4, 4], 58: [7, 3, 0], 59: [5, 5, 3], 61: [6, 4, 3], 62: [6, 5, 1], 64: [8, 0, 0], 65: [6, 5, 2], 66: [5, 5, 4], 67: [7, 3, 3], 68: [6, 4, 4], 69: [7, 4, 2] };
  const s1Two = function (d) { const s = s1Lam / (2 * d); return s < 0.999 ? 2 * E().deg(Math.asin(s)) : null; };       // the chart angle of a spacing
  const s1D = function (two) { return s1Lam / (2 * Math.sin(E().rad(two / 2))); };                                       // the spacing of a chart angle

  G['S1-04'] = function (r) {
    const kind = r.pick(['spacing', 'cell edge', 'where the peak stands', 'whole numbers', 'which planes']);
    if (kind === 'spacing') {
      const q = r.pick(s1Powders), two = roundTo(s1Two(q[1] + (q[2] - q[1]) * r.rand()), 2), d = s1D(two), dp = q[1] > 9 ? 1 : 2;      // an angle good to 0.01° gives a layer of 14 Å only to about 0.02 Å
      s1Chain(fx(s1Lam / 2 / roundTo(Math.sin(E().rad(two / 2)), 5), dp), fx(d, dp));
      return num({ prompt: q[0] + ' at ' + tex('2\\theta = ' + fx(two, 2) + '^\\circ') + ' with ' + s1Copper + '. How far apart are the sheets of atoms that made the peak? Take ' + tex('n = 1') + ' and answer in Å, to ' + (dp === 1 ? 'one decimal place.' : 'two decimal places.'),
        answer: d, dp: dp, tol: dp === 1 ? 0.1 : 0.01, unit: 'Å', hints: ["The chart shows the angle between the beam and the detector. Which angle does Bragg's law use?", tex('d = \\dfrac{\\lambda}{2\\sin\\theta}') + ', with half of the chart angle.'],
        why: tex('\\theta = ' + fx(two, 2) + '^\\circ/2 = ' + fx(two / 2, 3) + '^\\circ') + ' and ' + tex('d = \\dfrac{1.5406}{2 \\times ' + fx(Math.sin(E().rad(two / 2)), 5) + '} = ' + fx(d, dp)) + ' Å. ' + q[3],
        meta: { kind: kind, py: '1.5406 / math.sqrt(2 * (1 - math.cos(math.radians(' + two + '))))' } });
    }
    if (kind === 'cell edge') {
      const q = r.pick(s1Series), N = s1Dot(q[3], q[3]), two = roundTo(s1Two((q[1] + (q[2] - q[1]) * r.rand()) / Math.sqrt(N)), 2), d = s1D(two), a = d * Math.sqrt(N);
      s1Chain(fx(roundTo(d, 4) * Math.sqrt(N), 2), fx(a, 2));
      return num({ prompt: q[0] + '. The crystals are cubic, and with ' + s1Copper + ', the planes ' + tex(s1Name(q[3])) + ' give a peak at ' + tex('2\\theta = ' + fx(two, 2) + '^\\circ') + '. How long is the edge of the cell? Take ' + tex('n = 1') + ' and answer in Å, to two decimal places.',
        answer: a, dp: 2, tol: 0.01, unit: 'Å', hints: ['First find the spacing of these planes from half of the chart angle.', 'In a cubic crystal ' + tex('a = d\\sqrt{h^2 + k^2 + l^2}') + '.'],
        why: tex('d = \\dfrac{1.5406}{2\\sin ' + fx(two / 2, 3) + '^\\circ} = ' + fx(d, 4)) + ' Å, and ' + tex('a = ' + fx(d, 4) + ' \\times \\sqrt{' + N + '} = ' + fx(a, 2)) + ' Å. ' + q[4],
        meta: { kind: kind, py: 'math.sqrt(1.5406 ** 2 * ' + N + ' / (2 * (1 - math.cos(math.radians(' + two + ')))))' } });
    }
    if (kind === 'where the peak stands') {
      const q = r.pick(s1Cubic), f = r.pick(q[2]), N = s1Dot(f, f), d = q[1] / Math.sqrt(N), two = s1Two(d), sine = function (k) { return roundTo(s1Lam / 2 / roundTo(d, 4), k); }, half1 = function (k) { return roundTo(E().deg(Math.asin(sine(k))), 2); };
      const k = fx(2 * half1(4), 1) === fx(two, 1) ? 4 : 5;                                          // decimals of the sine: four, or five where four would end on another tenth of a degree
      return num({ prompt: q[0] + ' is cubic, and the edge of its cell is ' + fx(q[1], 2) + ' Å. At what chart angle ' + tex('2\\theta') + ' does the peak of its planes ' + tex(s1Name(f)) + ' stand with ' + s1Copper + '? Take ' + tex('n = 1') + ' and answer in degrees, to one decimal place.',
        answer: two, dp: 1, tol: 0.1, unit: '°', hints: ['How far apart are these planes? In a cubic crystal ' + tex('d = \\dfrac{a}{\\sqrt{h^2 + k^2 + l^2}}') + '.', 'Solve ' + tex('n\\lambda = 2d\\sin\\theta') + ' for the angle. The chart shows twice that angle.'],
        why: tex('d = ' + fx(q[1], 2) + '/\\sqrt{' + N + '} = ' + fx(d, 4)) + ' Å and ' + tex('\\sin\\theta = \\dfrac{1.5406}{2 \\times ' + fx(d, 4) + '} = ' + fx(sine(k), k)) + ', so ' + tex('\\theta = ' + fx(half1(k), 2) + '^\\circ') + ' and ' + tex('2\\theta = ' + fx(two, 1) + '^\\circ') + '. ' + (two < 45 ? 'The farther apart the planes lie, the lower the angle of their peak.' : 'The closer together the planes lie, the higher the angle of their peak.'),
        meta: { kind: kind, py: 'math.degrees(math.acos(1 - 2 * ' + N + ' * (1.5406 / (2 * ' + q[1] + ')) ** 2))' } });
    }
    if (kind === 'whole numbers') {
      const L = r.pick([[3, [4, 8, 11, 12, 16, 19, 20], 'All of them belong to the list 3, 4, 8, 11, 12, 16, 19, 20 of a lattice with points in the middle of every face.'], [2, [4, 6, 8, 10, 12, 14], 'All of them are even, as in a lattice with a point in the middle of the cell.'], [1, [2, 3, 4, 5, 6, 8, 9], 'Odd and even numbers both appear, one after another, as in a lattice with points at the corners only.']]);
      const from = r.int(0, L[1].length - 4), Ns = [L[0]].concat(L[1].slice(from, from + 4)), a = r.step(L[0] === 1 ? 3.4 : 4.2, L[0] === 1 ? 6.2 : 8.6, 0.01), two = Ns.map(function (N) { const t = s1Two(a / Math.sqrt(N)); return t === null || t > 118 ? again() : roundTo(t, 2); });
      const s2 = two.map(function (t) { return Math.pow(Math.sin(E().rad(t / 2)), 2); }), first = Number(sg(s2[0], 4)), unit = Number(sg(first / Ns[0], 4));
      return tb({ prompt: 'An invented cubic mineral was run in a diffractometer with a single wavelength. Five of its peaks are in the table, and the first comes from the planes ' + tex(s1Name(s1Planes[L[0]])) + '. For the others fill in ' + tex('N = h^2 + k^2 + l^2') + ', a whole number.',
        header: ['Peak', '2θ (degrees)', 'N'],
        rows: two.map(function (t, i) { return [String(i + 1), fx(t, 2), i ? { v: Ns[i], dp: 0, tol: 0.1 } : String(Ns[0])]; }),
        hints: ['In a cubic crystal ' + tex('\\sin^2\\theta') + ' grows in step with ' + tex('N') + ', because the wavelength and the cell are the same for every peak.', 'Halve each angle, square its sine and divide by the value for the first peak. Then multiply by the ' + tex('N') + ' of the first peak.'],
        why: 'For the first peak ' + tex('\\sin^2\\theta = ' + sg(first, 4)) + (Ns[0] > 1 ? ', which is ' + tex(sg(first, 4) + '/' + Ns[0] + ' = ' + sg(unit, 4)) + ' for each unit of ' + tex('N') : '') + '. The others are ' + s2.slice(1).map(function (x) { return fx(x, 4); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', and dividing by ' + sg(unit, 4) + ' gives ' + s2.slice(1).map(function (x) { return fx(roundTo(x, 4) / unit, 2); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. ' + L[2],
        meta: { kind: kind, py: '[' + two.slice(1).map(function (t) { return 'round(' + Ns[0] + ' * (1 - math.cos(math.radians(' + t + '))) / (1 - math.cos(math.radians(' + two[0] + '))))'; }).join(', ') + ']' } });
    }
    const q = r.pick(s1Cubic), f = r.pick(q[2]), N = s1Dot(f, f), two = roundTo(s1Two(q[1] / Math.sqrt(N)), 1), d = s1D(two), found = Math.pow(q[1] / d, 2);
    // the mistakes: the whole chart angle in the sine, a/d taken for its square, the 2 left out of Bragg's law
    const slips = [4 * Math.pow(q[1] * Math.sin(E().rad(two)) / s1Lam, 2), q[1] / d, found / 4], planes = slips.map(function (x) { let best = 1; Object.keys(s1Planes).forEach(function (k) { if (Math.abs(k - x) < Math.abs(best - x)) best = +k; }); return best; });
    if (Math.abs(found - N) > 0.12 || slips[0] > 69 || new Set(planes.concat([N])).size < 4) again();
    return mc(r, { prompt: q[0] + ' is cubic, and the edge of its cell is ' + fx(q[1], 2) + ' Å. With ' + s1Copper + ', one of its peaks stands at ' + tex('2\\theta = ' + fx(two, 1) + '^\\circ') + '. Which planes made the peak? Take ' + tex('n = 1') + '.',
      right: tex(s1Name(f)), wrong: planes.map(function (n) { return tex(s1Name(s1Planes[n])); }),
      hints: ['Find the spacing of the planes first. How does it compare with the edge of the cell?', 'In a cubic crystal ' + tex('(a/d)^2 = h^2 + k^2 + l^2') + '.'],
      why: tex('d = \\dfrac{1.5406}{2\\sin ' + fx(two / 2, 2) + '^\\circ} = ' + fx(d, 3)) + ' Å and ' + tex('(a/d)^2 = (' + fx(q[1], 2) + '/' + fx(d, 3) + ')^2 = ' + fx(found, 1)) + ', which is ' + tex(f.map(function (x) { return x + '^2'; }).join(' + ')) + '. The sum comes out near ' + fx(slips[0], 0) + ' with the whole chart angle in the sine, near ' + fx(slips[1], 0) + ' when ' + tex('a/d') + ' is not squared, and near ' + fx(slips[2], slips[2] < 1 ? 1 : 0) + " without the 2 in Bragg's law.",
      meta: { kind: kind } });
  };

  // molar masses in g/mol as the prompts print them, then the cations and the oxygens in one unit of the oxide
  const s1Ox = { Si: ['SiO₂', 60.08, 1, 2, 'SiO_2'], Al: ['Al₂O₃', 101.96, 2, 3, 'Al_2O_3'], Fe: ['FeO', 71.84, 1, 1, 'FeO'], Mg: ['MgO', 40.30, 1, 1, 'MgO'], Ca: ['CaO', 56.08, 1, 1, 'CaO'], Na: ['Na₂O', 61.98, 2, 1, 'Na_2O'], K: ['K₂O', 94.20, 2, 1, 'K_2O'] };
  const s1Tex = function (c) { return tex('\\mathrm{' + s1Ox[c][4] + '}'); };
  // an analysis in percent by mass, two decimals, from the atoms in a formula; the total is that of a real analysis
  const s1Analysis = function (r, atoms) {
    const keys = Object.keys(atoms), mass = keys.map(function (c) { return atoms[c] / s1Ox[c][2] * s1Ox[c][1]; }), sum = mass.reduce(function (a, b) { return a + b; }, 0), total = r.step(98.9, 100.6, 0.1), out = {};
    keys.forEach(function (c, i) { out[c] = roundTo(mass[i] / sum * total, 2); });
    return out;
  };
  // back from the printed percents to atoms on n oxygens
  const s1Atoms = function (wt, n) {
    const keys = Object.keys(wt), o = keys.map(function (c) { return wt[c] / s1Ox[c][1] * s1Ox[c][3]; }), sum = o.reduce(function (a, b) { return a + b; }, 0), out = {};
    keys.forEach(function (c) { out[c] = wt[c] / s1Ox[c][1] * s1Ox[c][2] * n / sum; });
    // the printed sum of the printed oxygens and the printed factor; what they give has to round to the same cations
    const total = roundTo(o.reduce(function (a, b) { return a + roundTo(b, 4); }, 0), 4), factor = roundTo(n / total, 4);
    keys.forEach(function (c) { s1Chain(fx(wt[c] / s1Ox[c][1] * s1Ox[c][2] * factor, 2), fx(out[c], 2)); });
    return { atoms: out, oxygens: o, sum: total, factor: factor };
  };
  const s1PyAtoms = function (wt, n, c) { return n + ' * ' + s1Ox[c][2] + ' * ' + wt[c] + ' / ' + s1Ox[c][1] + ' / (' + Object.keys(wt).map(function (k) { return s1Ox[k][3] + ' * ' + wt[k] + ' / ' + s1Ox[k][1]; }).join(' + ') + ')'; };
  const s1And = function (list) { return list.join(', ').replace(/, ([^,]*)$/, ' and $1'); };
  // where a plagioclase of that much anorthite is at home
  const s1Host = function (r, an) { return r.pick(an < 0.32 ? ['an invented granite', 'an invented gneiss'] : an < 0.55 ? ['an invented andesite', 'an invented diorite'] : ['an invented basalt', 'an invented gabbro']); };
  // minerals for the worksheet: [name, what it is, oxygens, sites for cations, atoms, the rock it comes from unless its composition decides]
  const s1Minerals = [['An olivine', 'olivine', 4, 3, function (r) { const x = r.step(0.56, 0.88, 0.01); return { Si: 1, Fe: 2 * (1 - x), Mg: 2 * x }; }, 'an invented basalt'],
    ['A pyroxene', 'a pyroxene', 6, 4, function (r) { const x = r.step(0.55, 0.88, 0.01); return { Si: 2, Fe: 1 - x, Mg: x, Ca: 1 }; }, 'an invented gabbro'],
    ['A plagioclase', 'a feldspar', 8, 5, function (r) { const x = r.step(0.14, 0.86, 0.01); return { Si: 3 - x, Al: 1 + x, Ca: x, Na: 1 - x }; }],
    ['A garnet', 'a garnet', 12, 8, function (r) { const u = r.step(0.5, 0.74, 0.01), v = r.step(0.08, 0.2, 0.01); return { Si: 3, Al: 2, Fe: 3 * u, Mg: 3 * (1 - u - v), Ca: 3 * v }; }, 'an invented gneiss']];

  // minerals in which magnesium and iron share a site: [name, sites, oxygens, the other atoms, the rest of the formula, share of magnesium, where it comes from]
  const s1Shared = [['An olivine', 2, 4, { Si: 1 }, 'SiO_4', [0.55, 0.88], 'basalt'], ['A pyroxene without calcium', 2, 6, { Si: 2 }, 'Si_2O_6', [0.52, 0.86], 'gabbro'], ['A garnet without calcium', 3, 12, { Si: 3, Al: 2 }, 'Al_2Si_3O_{12}', [0.18, 0.44], 'gneiss'], ['A spinel', 1, 4, { Al: 2 }, 'Al_2O_4', [0.55, 0.88], 'marble']];

  G['S1-08'] = function (r) {
    const kind = r.pick(['recalculation', 'Fo or An', 'aluminum in the chains', 'percent from a formula', 'which formula']);
    if (kind === 'recalculation') {
      const q = r.pick(s1Minerals), atoms = q[4](r), wt = s1Analysis(r, atoms), z = s1Atoms(wt, q[2]), keys = Object.keys(wt), all = keys.reduce(function (s, c) { return s + roundTo(z.atoms[c], 2); }, 0);
      s1Chain(fx(all, 2), fx(keys.reduce(function (s, c) { return s + z.atoms[c]; }, 0), 2));
      return tb({ prompt: q[0] + ' from ' + (q[5] || s1Host(r, atoms.Ca)) + ' was analyzed with a microprobe. Recalculate the analysis on ' + q[2] + ' oxygens. Fill in the number of cations in the formula, to two decimal places.',
        header: ['Oxide', 'Percent by mass', 'Molar mass (g/mol)', 'Cations on ' + q[2] + ' oxygens'],
        rows: keys.map(function (c) { return [s1Ox[c][0], fx(wt[c], 2), fx(s1Ox[c][1], 2), { v: z.atoms[c], dp: 2, tol: fair(z.atoms[c], 2) }]; }),
        hints: ['Count atoms and not grams. Percent over molar mass gives the moles of each oxide in 100 g; how many moles of oxygen come with them?', 'The factor is ' + q[2] + ' over the sum of the oxygens. The cations are the moles of the oxide, times the cations in it' + (wt.Al ? ' (2 for alumina' + (wt.Na ? ' and soda' : '') + ')' : '') + ', times the factor.'],
        why: 'The oxygens in 100 g are ' + tex(z.oxygens.map(function (x) { return fx(x, 4); }).join(' + ') + ' = ' + fx(z.sum, 4)) + ' mol, so the factor is ' + tex(q[2] + '/' + fx(z.sum, 4) + ' = ' + fx(z.factor, 4)) + '. That gives ' + s1And(keys.map(function (c) { return c + ' ' + fx(z.atoms[c], 2); })) + '. The cations add up to ' + fx(all, 2) + ', and ' + q[1] + ' on ' + q[2] + ' oxygens has room for ' + q[3] + ', so the formula passes.',
        meta: { kind: kind, py: '[' + keys.map(function (c) { return s1PyAtoms(wt, q[2], c); }).join(', ') + ']' } });
    }
    if (kind === 'Fo or An') {
      if (r.int(0, 1)) {
        const x = r.step(0.42, 0.93, 0.01), wt = s1Analysis(r, { Si: 1, Fe: 2 * (1 - x), Mg: 2 * x }), a = wt.Mg / 40.30, b = wt.Fe / 71.84, Fo = 100 * a / (a + b);
        s1Chain(fx(100 * roundTo(a, 4) / (roundTo(a, 4) + roundTo(b, 4)), 0), fx(Fo, 0));
        return num({ prompt: 'An olivine from ' + r.pick((x < 0.89 ? ['an invented lava flow', 'an invented dike'] : []).concat(x > 0.6 ? ['an invented meteorite'] : [])) + ' contains ' + fx(wt.Mg, 2) + '% MgO and ' + fx(wt.Fe, 2) + '% FeO by mass. The molar masses are 40.30 g/mol for MgO and 71.84 g/mol for FeO. What is its Fo number, ' + tex('100\\,\\mathrm{Mg}/(\\mathrm{Mg} + \\mathrm{Fe})') + ', counted in atoms? Answer to the nearest whole number.',
          answer: Fo, dp: 0, unit: '', hints: ['An iron atom weighs more than twice as much as a magnesium atom, so percents by mass do not count atoms.', 'Divide each percent by its molar mass. Each of these oxides holds one metal atom.'],
          why: tex(fx(wt.Mg, 2) + '/40.30 = ' + fx(a, 4)) + ' mol of Mg and ' + tex(fx(wt.Fe, 2) + '/71.84 = ' + fx(b, 4)) + ' mol of Fe in 100 g, so ' + tex('\\mathrm{Fo} = \\dfrac{100 \\times ' + fx(a, 4) + '}{' + fx(a, 4) + ' + ' + fx(b, 4) + '} = ' + fx(Fo, 0)) + '. The percents by mass alone would have given ' + fx(100 * wt.Mg / (wt.Mg + wt.Fe), 0) + '.',
          meta: { kind: kind, py: '100 / (1 + ' + wt.Fe + ' * 40.30 / (71.84 * ' + wt.Mg + '))' } });
      }
      const k = r.step(0.01, 0.04, 0.01), x = r.step(0.12, 0.86, 0.01), wt = s1Analysis(r, { Si: 3 - x, Al: 1 + x, Ca: x, Na: 1 - x - k, K: k }), a = wt.Ca / 56.08, b = 2 * wt.Na / 61.98, c = 2 * wt.K / 94.20, An = 100 * a / (a + b + c), slip = 100 * a / (a + b / 2 + c / 2), all = roundTo(a, 4) + roundTo(b, 4) + roundTo(c, 4);
      s1Chain(fx(100 * roundTo(a, 4) / all, 0), fx(An, 0));
      return num({ prompt: 'A plagioclase from ' + s1Host(r, x) + ' contains ' + fx(wt.Ca, 2) + '% CaO, ' + fx(wt.Na, 2) + '% ' + s1Tex('Na') + ' and ' + fx(wt.K, 2) + '% ' + s1Tex('K') + ' by mass. The molar masses are 56.08, 61.98 and 94.20 g/mol. What is its An number, ' + tex('100\\,\\mathrm{Ca}/(\\mathrm{Ca} + \\mathrm{Na} + \\mathrm{K})') + ', counted in atoms? Answer to the nearest whole number.',
        answer: An, dp: 0, unit: '', hints: ['Turn each percent into moles of the oxide first. How many metal atoms does one unit of each oxide hold?', 'One ' + s1Tex('Na') + ' or ' + s1Tex('K') + ' holds two metal atoms, and one CaO holds one.'],
        why: 'In 100 g there are ' + tex(fx(wt.Ca, 2) + '/56.08 = ' + fx(a, 4)) + ' mol of Ca, ' + tex('2 \\times ' + fx(wt.Na, 2) + '/61.98 = ' + fx(b, 4)) + ' mol of Na and ' + tex('2 \\times ' + fx(wt.K, 2) + '/94.20 = ' + fx(c, 4)) + ' mol of K. So ' + tex('\\mathrm{An} = \\dfrac{100 \\times ' + fx(a, 4) + '}{' + fx(all, 4) + '} = ' + fx(An, 0)) + '. Without the 2 for sodium and potassium it would come out as ' + fx(slip, 0) + '.',
        meta: { kind: kind, py: '100 / (1 + (2 * ' + wt.Na + ' / 61.98 + 2 * ' + wt.K + ' / 94.20) / (' + wt.Ca + ' / 56.08))' } });
    }
    if (kind === 'aluminum in the chains') {
      const deep = r.int(0, 1) === 1, y = deep ? r.step(0.05, 0.13, 0.005) : r.step(0.12, 0.24, 0.005), m = deep ? r.step(0.08, 0.12, 0.01) : r.step(0.16, 0.38, 0.01), wt = s1Analysis(r, { Si: 2 - y, Al: 2 * y, Fe: (2 - y) * m, Mg: (2 - y) * (1 - m) }), z = s1Atoms(wt, 6), t = 2 - z.atoms.Si, si = roundTo(wt.Si / 60.08 * z.factor, 3);
      s1Chain(fx(2 - si, 2), fx(t, 2));
      return num({ prompt: 'A pyroxene from ' + (deep ? 'an invented block of mantle rock' : 'an invented granulite, a rock from the deep crust,') + ' contains ' + fx(wt.Si, 2) + '% ' + s1Tex('Si') + ', ' + fx(wt.Al, 2) + '% ' + s1Tex('Al') + ', ' + fx(wt.Fe, 2) + '% FeO and ' + fx(wt.Mg, 2) + '% MgO by mass. The molar masses are 60.08, 101.96, 71.84 and 40.30 g/mol. On 6 oxygens a pyroxene has 2 tetrahedral sites, and aluminum fills those that silicon leaves empty. How many tetrahedral aluminum atoms are there on 6 oxygens? Answer to two decimal places.',
        answer: t, dp: 2, tol: 0.01, unit: '', hints: ['Find the silicon on 6 oxygens first. For that you need the moles of oxygen that all four oxides bring along.', 'The factor is 6 over the sum of the oxygens. Tetrahedral aluminum is 2 less the silicon.'],
        why: 'The oxygens in 100 g are ' + tex(z.oxygens.map(function (x) { return fx(x, 4); }).join(' + ') + ' = ' + fx(z.sum, 4)) + ' mol, and the factor is ' + tex('6/' + fx(z.sum, 4) + ' = ' + fx(z.factor, 4)) + '. Silicon is ' + tex(fx(wt.Si, 2) + '/60.08 \\times ' + fx(z.factor, 4) + ' = ' + fx(si, 3)) + ', which leaves ' + tex('2 - ' + fx(si, 3) + ' = ' + fx(t, 2)) + ' for aluminum. The formula holds ' + fx(z.atoms.Al, 2) + ' aluminum in all, so the rest sits beside magnesium and iron.',
        meta: { kind: kind, py: '2 - ' + s1PyAtoms(wt, 6, 'Si') } });
    }
    if (kind === 'percent from a formula') {
      const scene = r.int(0, 2);
      if (scene < 2) {
        const ol = scene === 0, n = ol ? 1 : 2, x = 2 * r.step(0.52, 0.93, 0.01), iron = r.int(0, 1) === 1, w = [x * 40.30, (2 - x) * 71.84, n * 60.08], all = w[0] + w[1] + w[2], v = 100 * w[iron ? 1 : 0] / all, share = 100 * (iron ? 2 - x : x) / 2;
        s1Chain(fx(100 * roundTo(w[iron ? 1 : 0], 2) / roundTo(all, 2), 1), fx(v, 1));
        return num({ prompt: (ol ? 'An olivine' : 'A pyroxene') + ' has the formula ' + tex('(\\mathrm{Mg}_{' + fx(x, 2) + '}\\mathrm{Fe}_{' + fx(2 - x, 2) + '})' + (ol ? '\\mathrm{SiO_4}' : '\\mathrm{Si_2O_6}')) + '. The molar masses are 40.30 g/mol for MgO, 71.84 g/mol for FeO and 60.08 g/mol for ' + s1Tex('Si') + '. What percentage by mass of ' + (iron ? 'FeO' : 'MgO') + ' should an analysis show? Answer to one decimal place.',
          answer: v, dp: 1, tol: 0.1, unit: '%', hints: ['Write the formula as a sum of oxides. How many units of each does it hold?', 'Multiply each number by its molar mass. The percentage is the mass of the one oxide over the mass of all.'],
          why: 'One formula unit weighs ' + tex(fx(x, 2) + ' \\times 40.30 + ' + fx(2 - x, 2) + ' \\times 71.84 + ' + (ol ? '' : '2 \\times ') + '60.08 = ' + fx(all, 2)) + ' g/mol, and ' + tex('100 \\times ' + fx(iron ? w[1] : w[0], 2) + '/' + fx(all, 2) + ' = ' + fx(v, 1)) + '% of that is ' + (iron ? 'FeO' : 'MgO') + '. ' + (iron ? 'Iron fills ' + fx(share, 0) + '% of the sites that it shares with magnesium, but FeO makes up ' + fx(100 * w[1] / (w[0] + w[1]), 0) + '% of the mass of the two oxides.' : 'Run backward like this, the recalculation is a good way to check a formula.'),
          meta: { kind: kind, py: '100 * ' + (iron ? '(2 - ' + fx(x, 2) + ') * 71.84' : fx(x, 2) + ' * 40.30') + ' / (' + fx(x, 2) + ' * 40.30 + (2 - ' + fx(x, 2) + ') * 71.84 + ' + n + ' * 60.08)' } });
      }
      const x = r.step(0.15, 0.85, 0.01), soda = r.int(0, 1) === 1, w = { Na: (1 - x) / 2 * 61.98, Ca: x * 56.08, Al: (1 + x) / 2 * 101.96, Si: (3 - x) * 60.08 }, all = w.Na + w.Ca + w.Al + w.Si, v = 100 * (soda ? w.Na : w.Ca) / all;
      s1Chain(fx(100 * roundTo(soda ? w.Na : w.Ca, 2) / roundTo(all, 2), 1), fx(v, 1));
      return num({ prompt: 'A plagioclase has the formula ' + tex('\\mathrm{Na}_{' + fx(1 - x, 2) + '}\\mathrm{Ca}_{' + fx(x, 2) + '}\\mathrm{Al}_{' + fx(1 + x, 2) + '}\\mathrm{Si}_{' + fx(3 - x, 2) + '}\\mathrm{O_8}') + '. The molar masses are 61.98 g/mol for ' + s1Tex('Na') + ', 56.08 for CaO, 101.96 for ' + s1Tex('Al') + ' and 60.08 for ' + s1Tex('Si') + '. What percentage by mass of ' + (soda ? s1Tex('Na') : 'CaO') + ' should an analysis show? Answer to one decimal place.',
        answer: v, dp: 1, tol: 0.1, unit: '%', hints: ['Write the formula as a sum of oxides. Two sodium atoms make one ' + s1Tex('Na') + ', and two aluminum atoms make one ' + s1Tex('Al') + '.', 'Multiply the number of units of each oxide by its molar mass. The percentage is the mass of the one oxide over the mass of all.'],
        why: 'One formula unit weighs ' + tex(fx((1 - x) / 2, 3) + ' \\times 61.98 + ' + fx(x, 2) + ' \\times 56.08 + ' + fx((1 + x) / 2, 3) + ' \\times 101.96 + ' + fx(3 - x, 2) + ' \\times 60.08 = ' + fx(all, 2)) + ' g/mol, and ' + tex('100 \\times ' + fx(soda ? w.Na : w.Ca, 2) + '/' + fx(all, 2) + ' = ' + fx(v, 1)) + '% of that is ' + (soda ? s1Tex('Na') : 'CaO') + '. Sodium and aluminum count half, because their oxides hold two atoms each.',
        meta: { kind: kind, py: '100 * ' + (soda ? '(1 - ' + x + ') / 2 * 61.98' : x + ' * 56.08') + ' / (262.23 * (1 - ' + x + ') + 278.20 * ' + x + ')' } });
    }
    // the shares of magnesium: the right one, the percents by mass taken for atoms, the two metals exchanged, and masses multiplied where one should divide
    const q = r.pick(s1Shared), sites = q[1];
    let wt, a, b, share, ok = false;
    for (let k = 0; k < 40 && !ok; k++) {
      const x = r.step(q[5][0], q[5][1], 0.01);
      wt = s1Analysis(r, Object.assign({}, q[3], { Fe: sites * (1 - x), Mg: sites * x }));
      a = wt.Mg / 40.30; b = wt.Fe / 71.84;
      share = [a / (a + b), wt.Mg / (wt.Mg + wt.Fe), b / (a + b), wt.Mg * 40.30 / (wt.Mg * 40.30 + wt.Fe * 71.84)];
      ok = spread(share, 0.07) && spread(share.map(function (v) { return 1 - v; }), 0.07) && fx(sites * roundTo(a, 4) / (roundTo(a, 4) + roundTo(b, 4)), 2) === fx(sites * share[0], 2);
    }
    if (!ok) again();
    const say = function (v) { const m = roundTo(sites * v, 2); return tex('(\\mathrm{Mg}_{' + fx(m, 2) + '}\\mathrm{Fe}_{' + fx(sites - m, 2) + '})\\mathrm{' + q[4] + '}'); };
    const keys = Object.keys(wt), full = sites === 1 ? 'the one site' : 'the ' + sites + ' sites';
    return mc(r, { prompt: q[0] + ' from an invented ' + q[6] + ' contains ' + s1And(keys.map(function (c) { return fx(wt[c], 2) + '% ' + (s1Ox[c][4] === s1Ox[c][0] ? s1Ox[c][0] : s1Tex(c)); })) + ' by mass. The molar masses are ' + s1And(keys.map(function (c) { return fx(s1Ox[c][1], 2); })) + ' g/mol. Which formula on ' + q[2] + ' oxygens fits the analysis?',
      right: say(share[0]), wrong: share.slice(1).map(say),
      hints: ['The formulas differ only in how magnesium and iron share a site. Compare the numbers of their atoms, not their percents.', 'Divide each percent by the molar mass of its oxide. Magnesium and iron together fill ' + full + '.'],
      why: 'In 100 g there are ' + tex(fx(wt.Mg, 2) + '/40.30 = ' + fx(a, 4)) + ' mol of Mg and ' + tex(fx(wt.Fe, 2) + '/71.84 = ' + fx(b, 4)) + ' mol of Fe, so magnesium fills ' + tex((sites > 1 ? sites + ' \\times ' : '') + fx(a, 4) + '/' + fx(roundTo(a, 4) + roundTo(b, 4), 4) + ' = ' + fx(sites * share[0], 2)) + ' of ' + full + '. Reading the percents by mass as atoms would give ' + fx(sites * share[1], 2) + ', and multiplying by the molar masses where one should divide ' + fx(sites * share[3], 2) + '. The formula with ' + fx(sites * share[2], 2) + ' has the two metals exchanged.',
      meta: { kind: kind } });
  };
