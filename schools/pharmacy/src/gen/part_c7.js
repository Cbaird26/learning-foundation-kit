  // ================= C7: Structures I (statics and strength of materials) =================
  // Fresh ARE-style problems, one generator per weekly lesson (C7-01 ... C7-12). Every top-level name starts with s7.
  // Conventions of the lessons: kips, feet and inches; sagging moment positive; truss tension positive; counterclockwise
  // moments positive in statics; all code-like values are given in the prompt as the values to use for the problem.

  // ---------- small helpers ----------
  const s7r = function (x) { return Math.round(x * 10) / 10; };
  // "to the nearest 0.1 kip" (d decimals; d = 0 gives "to the nearest whole number")
  const s7Say = function (d, unit) { return 'to the nearest ' + (d <= 0 ? 'whole number' : d === 1 ? '0.1' : d === 2 ? '0.01' : '0.001') + (d > 0 && unit ? ' ' + unit : ''); };
  // tolerance string: mult steps of the rounding asked for, half a step by default
  const s7Tol = function (d, mult) { return String(roundTo((mult || 0.5) * Math.pow(10, -d), d + 2)); };
  const s7Clean = function (t) { return String(t).replace(/\+ -/g, '- ').replace(/- -/g, '+ '); };
  const s7Ft = function (x) { return ftin(x).replace(/'/g, '\u2032').replace(/"/g, '\u2033'); };     // 12′-6″ for drawing text
  const s7In = function (x) { return fx(x, 3).replace(/\.?0+$/, '') + '\u2033'; };                // 3.5″ for drawing text
  const s7N = function (x, d) { return fx(x, d); };
  const s7Sum = function (a) { return a.reduce(function (t, v) { return t + v; }, 0); };
  const s7Ceil = function (x) { return Math.ceil(x - 1e-9); };
  const s7Hints = function (h) { return h.map(s7Clean); };
  // the indefinite article before a number read aloud (an 8-kip load, a 12-kip load, an 18 ft column)
  const s7A = function (n, cap) { const t = String(n), a = /^(8(?!\d)|11(?!\d)|18(?!\d)|8\d(?!\d))/.test(t) ? 'an' : 'a'; return cap ? a.charAt(0).toUpperCase() + a.slice(1) : a; };

  // a num item: v is the exact value, d the decimals asked; the key is the value rounded as the prompt asks
  function s7Num(o) {
    return num({ prompt: o.prompt, answer: fx(roundTo(o.v, o.d), o.d), tol: o.tol != null ? o.tol : s7Tol(o.d, o.mult), unit: o.unit || '',
      hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta });
  }
  // an mc item with numeric choices: vals[0] is the key, the rest are the results of real errors; d decimals shown
  function s7Mc(r, o) {
    const v = o.vals.map(function (x) { return roundTo(x, o.d); });
    if (!spread(v, 0.03)) again();
    const t = v.map(function (x) { return o.fmt(x); });
    return mc(r, { prompt: o.prompt, right: t[0], wrong: t.slice(1), hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta });
  }
  function s7Tb(o) { return tb({ prompt: o.prompt, header: o.header, rows: o.rows, hints: s7Hints(o.hints), why: s7Clean(o.why), meta: o.meta }); }
  // a blank cell with its key rounded to d decimals
  const s7B = function (v, d, mult) { return { v: roundTo(v, d), tol: roundTo((mult || 0.5) * Math.pow(10, -d), d + 2) }; };

  // ---------- drawing helpers ----------
  // a narrow clickable member (rectangle along the line from (x1,y1) to (x2,y2)), trimmed at both ends
  function s7Mem(id, x1, y1, x2, y2, wid, trim, o) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy * wid / 2, ny = ux * wid / 2;
    const ax = x1 + ux * trim, ay = y1 + uy * trim, bx = x2 - ux * trim, by = y2 - uy * trim;
    return sPoly(id, [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]].map(function (p) { return [s7r(p[0]), s7r(p[1])]; }), o);
  }
  // a support symbol under the point (x, y) of a beam: pin (triangle), roller (circle); id makes it clickable
  function s7Support(d, x, y, t, id) {
    if (t === 'pin') d.shapes.push(sPoly(id || null, [[s7r(x), y + 2], [s7r(x - 14), y + 26], [s7r(x + 14), y + 26]], { weight: 2 }));
    else if (t === 'roller') d.shapes.push(sCircle(id || null, s7r(x), y + 14, 12, { weight: 2 }));
  }
  // label placement: a text of n characters at size sz centered at x, kept inside [lo, hi]
  const s7Clamp = function (x, n, sz, lo, hi) { const w = 0.62 * sz * n / 2; return Math.max(lo + w, Math.min(hi - w, x)); };

  // a beam with supports, loads and dimensions. o: L (ft), sup [{x, t: 'pin'|'roller'|'fixed-left'|'fixed-right', lab}],
  // loads [{t:'P', x, lab} | {t:'w', x1, x2, lab}], title, dims (true by default), y0 (vertical offset of the beam line)
  function s7BeamFig(o) {
    const X0 = 70, X1 = 570, s = (X1 - X0) / o.L, y = o.y0 || 164, d = dw(640, o.h || 296, o.title || 'Beam (loads not to scale)');
    const px = function (x) { return s7r(X0 + x * s); };
    let lo = 0, hi = o.L;
    o.sup.forEach(function (sp) { lo = Math.min(lo, sp.x); hi = Math.max(hi, sp.x); });
    (o.sup || []).forEach(function (sp) {
      if (sp.t === 'fixed-left') d.shapes.push(sRect(null, px(sp.x) - 26, y - 38, 26, 90, { fill: 'concrete', weight: 2 }));
      if (sp.t === 'fixed-right') d.shapes.push(sRect(null, px(sp.x), y - 38, 26, 90, { fill: 'concrete', weight: 2 }));
    });
    d.shapes.push(sLine(px(0), y, px(o.L), y, { weight: 4 }));
    const arrows = [];
    (o.loads || []).forEach(function (l) {
      if (l.t === 'w') {
        const a = px(l.x1), b = px(l.x2), n = Math.max(2, Math.round((b - a) / 24));
        for (let k = 0; k <= n; k++) { const x = s7r(a + k * (b - a) / n); d.shapes.push(sArrow(x, y - 36, x, y - 3, { weight: 1 })); }
        d.shapes.push(sLine(a, y - 36, b, y - 36, { weight: 1 }));
        l.px = [a, b];
      } else { arrows.push(px(l.x)); }
    });
    let prevX = -1e9, prevTier = 1;
    (o.loads || []).slice().sort(function (a, b) { return (a.t === 'w' ? -1 : a.x) - (b.t === 'w' ? -1 : b.x); }).forEach(function (l) {
      if (l.t === 'w') {
        const n = l.lab.length, sz = 16, w = 0.62 * sz * n;
        // a place for the label that no point-load arrow crosses: left end, right end, then centered
        const cands = [l.px[0] + w / 2, l.px[1] - w / 2, (l.px[0] + l.px[1]) / 2];
        let x = cands[2];
        for (let k = 0; k < cands.length; k++) {
          const c = s7Clamp(cands[k], n, sz, 8, 632);
          if (arrows.every(function (ax) { return Math.abs(ax - c) > w / 2 + 6; })) { x = c; break; }
        }
        d.shapes.push(sText(s7r(s7Clamp(x, n, sz, 8, 632)), y - 50, l.lab, { anchor: 'middle' }));
      } else {
        const x = px(l.x), wl = 0.62 * 16 * l.lab.length, tier = x - prevX < wl + 10 ? 1 - prevTier : 0;
        prevX = x; prevTier = tier;
        d.shapes.push(sArrow(x, y - 108 - 24 * tier, x, y - 4, { weight: 3 }));
        d.shapes.push(sText(s7r(s7Clamp(x, l.lab.length, 16, 8, 632)), y - 120 - 24 * tier, l.lab, { anchor: 'middle' }));
      }
    });
    (o.sup || []).forEach(function (sp) {
      const x = px(sp.x);
      if (sp.t === 'pin' || sp.t === 'roller') s7Support(d, x, y, sp.t, null);
      if (sp.lab) d.shapes.push(sText(x, y + 46, sp.lab, { anchor: 'middle' }));
    });
    if (o.dims !== false) {
      let st = [0, o.L];
      (o.sup || []).forEach(function (sp) { st.push(sp.x); });
      (o.loads || []).forEach(function (l) { st.push(l.t === 'w' ? l.x1 : l.x); if (l.t === 'w') st.push(l.x2); });
      st = Array.from(new Set(st.map(function (v) { return roundTo(v, 3); }))).sort(function (a, b) { return a - b; });
      if (st[0] < 0) st = st; // overhang to the left is drawn from the first station
      const yy = y + 80;
      for (let k = 0; k < st.length - 1; k++) d.shapes.push(sDim(px(st[k]), yy, px(st[k + 1]), yy, s7Ft(st[k + 1] - st[k]), 0));
      if (st.length > 2) d.shapes.push(sDim(px(st[0]), yy + 34, px(st[st.length - 1]), yy + 34, s7Ft(st[st.length - 1] - st[0]), 0));
    }
    return d;
  }

  // =================== C7-01 Loads and load paths ===================
  const s7Sites = ['Harbor Street Library', 'Maple Court Clinic', 'Cedar Flats Apartments', 'Riverside Community Center', 'Linden Avenue School', 'Northgate Fire Station',
    'Orchard Lane Market', 'Westbrook Arts Building', 'Juniper Park Pavilion', 'Lakeview Senior Center', 'Stonebridge Office Building', 'Granite Hill Gymnasium'];

  // floor or roof assembly layers, top to bottom: [name, unit weight pcf, thicknesses in.] and [name, psf options]
  const S7ASM = {
    floor: { pcf: [['Stone tile', 160, [0.75, 1.5]], ['Mortar bed', 120, [1.5, 2, 3]], ['Concrete topping', 150, [2, 3, 4, 5]], ['Lightweight concrete fill', 120, [2, 3, 4]],
      ['Plywood subfloor', 36, [0.5, 1, 1.5]], ['Gypsum board ceiling', 48, [0.5, 0.625]]],
      psf: [['Steel deck and joists', [8, 10, 12]], ['Mechanical and electrical allowance', [3, 4, 5]], ['Suspended ceiling system', [2, 3]]], word: 'floor' },
    roof: { pcf: [['Gravel ballast', 120, [1, 1.5, 2]], ['Lightweight insulating concrete', 120, [2, 3, 4]], ['Plywood sheathing', 36, [0.5, 1, 1.5]], ['Gypsum board ceiling', 48, [0.5, 0.625]]],
      psf: [['Roof membrane', [1, 1.5, 2]], ['Rigid insulation', [1, 1.5, 2, 3]], ['Steel deck', [2, 2.5, 3]], ['Steel framing allowance', [4, 5, 6]], ['Mechanical and electrical allowance', [3, 4]]], word: 'roof' },
  };

  // a plan of the column grid: xs and ys are the bay sizes (ft). ids: 'col' (columns clickable) or 'gir' (girder segments clickable) or null
  function s7GridFig(xs, ys, mode, title) {
    const sumX = s7Sum(xs), sumY = s7Sum(ys), s = Math.min(440 / sumX, 250 / sumY), X0 = 110, Y0 = 94;
    const d = dw(640, Math.round(Y0 + sumY * s + 52), title);
    const cx = [0], cy = [0];
    xs.forEach(function (v) { cx.push(cx[cx.length - 1] + v); });
    ys.forEach(function (v) { cy.push(cy[cy.length - 1] + v); });
    const X = function (i) { return s7r(X0 + cx[i] * s); }, Y = function (j) { return s7r(Y0 + cy[j] * s); };
    const LET = 'ABCDEFG';
    d.shapes.push(sRect(null, X(0), Y(0), s7r(sumX * s), s7r(sumY * s), { weight: 1, dash: true }));
    for (let j = 0; j < cy.length; j++) d.shapes.push(sLine(X(0), Y(j), X(xs.length), Y(j), { weight: mode === 'gir' ? 3 : 2 }));
    // bay dimensions along the top and left, gridline letters and numbers
    for (let i = 0; i < xs.length; i++) d.shapes.push(sDim(X(i), 44, X(i + 1), 44, s7Ft(xs[i]), 0));
    for (let j = 0; j < ys.length; j++) d.shapes.push(sDim(46, Y(j), 46, Y(j + 1), s7Ft(ys[j]), 0));
    for (let i = 0; i <= xs.length; i++) d.shapes.push(sText(X(i), 70, LET[i], { anchor: 'middle' }));
    for (let j = 0; j <= ys.length; j++) d.shapes.push(sText(86, Y(j), String(j + 1), { anchor: 'middle' }));
    return { d: d, X: X, Y: Y };
  }

  // the framing plan of a strip of joists or beams (the tributary strip of the middle one dashed)
  function s7StripFig(sp, L, labelBeam) {
    const X0 = 100, X1 = 540, k = Math.min(9, 120 / (2 * sp)), d = dw(640, 290, 'Floor framing plan: three beams between two girders (not to scale)');
    const y0 = 80, h = Math.max(sp * k, 56), px = function (x) { return X0 + x * (X1 - X0) / L; };
    d.shapes.push(sLine(X0, y0 - 26, X0, y0 + 2 * h + 26, { weight: 4 }), sLine(X1, y0 - 26, X1, y0 + 2 * h + 26, { weight: 4 }));
    for (let j = 0; j < 3; j++) d.shapes.push(sLine(X0, s7r(y0 + j * h), X1, s7r(y0 + j * h), { weight: j === 1 ? 3 : 2 }));
    d.shapes.push(sRect(null, X0 + 3, s7r(y0 + h / 2), X1 - X0 - 6, s7r(h), { weight: 1, dash: true }));
    d.shapes.push(sText(X0 + 12, s7r(y0 + h - 12), labelBeam, {}));
    d.shapes.push(sText(X0 + 8, y0 - 36, 'Girder', {}), sText(X1 - 8, y0 - 36, 'Girder', { anchor: 'end' }));
    d.shapes.push(sDim(X0, s7r(y0 + 2 * h + 52), X1, s7r(y0 + 2 * h + 52), s7Ft(L), 0));
    d.shapes.push(sDim(X1 + 30, y0, X1 + 30, s7r(y0 + h), s7Ft(sp), 0), sDim(X1 + 30, s7r(y0 + h), X1 + 30, s7r(y0 + 2 * h), s7Ft(sp), 0));
    return d;
  }

  G['C7-01'] = function (r) {
    const kind = r.pick(['edge-beam', 'edge-beam', 'column-load', 'column-load', 'dead-table', 'hot-column', 'hot-girder', 'mc-reaction', 'mc-reaction']);
    const site = r.pick(s7Sites);
    if (kind === 'edge-beam') {
      const D = r.step(55, 95, 5), Lv = r.pick([40, 50, 60, 80, 100]), b = r.step(16, 30, 2), c = r.pick([0, 0, 2, 3, 4]), q = r.pick([12, 18, 25, 40]), h = r.step(10, 14, 1);
      const bt = b / 2 + c, wf = (D + Lv) * bt, ww = q * h, w = wf + ww;
      const cap = c > 0 ? ', and the slab overhangs the edge beam by ' + c + ' ft' : '';
      const d = dw(640, 270, 'Section through the floor at the edge beam (not to scale)');
      const X0 = 70, tot = c + b + 3, s = 500 / tot, xe = X0 + c * s, xi = xe + b * s, ys = 130;
      d.shapes.push(sRect(null, X0, ys, s7r(tot * s), 14, { fill: 'concrete', weight: 2 }));
      d.shapes.push(sRect(null, s7r(xe - 13), ys + 14, 26, 40, { fill: 'steel', weight: 2 }), sRect(null, s7r(xi - 13), ys + 14, 26, 40, { fill: 'steel', weight: 2 }));
      d.shapes.push(sRect(null, s7r(xe - 9), ys - 70, 18, 70, { fill: 'brick', weight: 2 }));
      d.shapes.push(sText(s7r(xe + 18), ys - 40, 'Wall', {}));
      d.shapes.push(sText(s7r(xe), ys + 74, 'Edge beam', { anchor: 'middle' }), sText(s7r(xi), ys + 74, 'Next beam', { anchor: 'middle' }));
      d.shapes.push(sDim(s7r(xe), ys + 118, s7r(xi), ys + 118, s7Ft(b), 0));
      if (c > 0) d.shapes.push(sDim(X0, ys + 118, s7r(xe), ys + 118, s7Ft(c), 0));
      return s7Num({
        prompt: 'At the ' + site + ', a one-way floor slab spans between steel beams ' + b + ' ft apart. The edge beam runs along the building edge' + cap + '. The floor carries a dead load of ' + D +
          ' psf and a live load of ' + Lv + ' psf (the edge beam\u2019s own weight is included in the dead load). A wall of cladding and framing stands on the edge beam: it weighs ' + q +
          ' psf of wall surface and is ' + h + ' ft high. The slab collects load halfway to the next beam.' + fig(d) +
          'The figure shows a section through the floor at the edge: the wall above the edge beam, the slab, the edge beam and the next beam. Find the total uniform load on the edge beam, in plf, ' + s7Say(0) + '.',
        v: w, d: 0, unit: 'plf',
        hints: ['The edge beam collects the slab halfway to the next beam on one side, and on the other side only the overhang (if there is one).',
          'Multiply the sum of the area loads by that tributary width, then add the wall: its weight per square foot times its height is already a load per foot of beam.'],
        why: 'Tributary width: $b_{trib} = b/2 + c = ' + fx(b / 2, 1) + ' + ' + c + ' = ' + fx(bt, 1) + '$ ft. The floor gives $(D + L)\\, b_{trib} = (' + D + ' + ' + Lv + ')(' + fx(bt, 1) + ') = ' + tnum(wf, 0) +
          '$ plf. The wall gives ' + q + ' psf $\\times$ ' + h + ' ft $= ' + tnum(ww, 0) + '$ plf. Total: $' + tnum(wf, 0) + ' + ' + tnum(ww, 0) + ' = ' + tnum(w, 0) + '$ plf.',
        meta: { kind: kind, D: D, L: Lv, b: b, c: c, q: q, h: h },
      });
    }
    if (kind === 'column-load') {
      const a = r.step(18, 32, 2), b = r.step(18, 32, 2), pos = r.pick(['interior', 'edge', 'corner']), nf = r.int(2, 5);
      const Df = r.step(70, 110, 5), Lf = r.pick([50, 60, 80, 100]), Dr = r.step(20, 40, 5), S = r.step(20, 50, 5);
      const f = pos === 'interior' ? 1 : pos === 'edge' ? 0.5 : 0.25, AT = a * b * f, per = nf * (Df + Lf) + Dr + S, P = AT * per / 1000;
      const sc = Math.min(380 / (2 * a), 190 / (2 * b)), d = dw(640, Math.round(60 + 2 * b * sc + 36), 'Typical floor plan: two bays each way (not to scale)');
      const X0 = Math.round(320 - a * sc), Y0 = 60, s = sc, X = function (i) { return s7r(X0 + i * a * s); }, Y = function (j) { return s7r(Y0 + j * b * s); };
      const ci = pos === 'interior' ? 1 : pos === 'edge' ? 1 : 0, cj = pos === 'interior' ? 1 : 0;
      d.shapes.push(sRect(null, X(0), Y(0), s7r(2 * a * s), s7r(2 * b * s), { weight: 1 }));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const on = i === ci && j === cj;
        d.shapes.push(sRect(null, s7r(X(i) - 9), s7r(Y(j) - 9), 18, 18, on ? { fill: 'solid', weight: 2 } : { fill: 'white', weight: 2 }));
      }
      d.shapes.push(sDim(X(0), Y(0) - 28, X(1), Y(0) - 28, s7Ft(a), 0), sDim(X(1), Y(0) - 28, X(2), Y(0) - 28, s7Ft(a), 0));
      d.shapes.push(sDim(X(0) - 40, Y(0), X(0) - 40, Y(1), s7Ft(b), 0), sDim(X(0) - 40, Y(1), X(0) - 40, Y(2), s7Ft(b), 0));
      const where = pos === 'interior' ? 'an interior column' : pos === 'edge' ? 'an edge column (on an outer column line, not at a corner)' : 'a corner column';
      return s7Num({
        prompt: 'The ' + site + ' is a ' + (nf + 1) + '-story building on a regular grid of bays ' + s7Ft(a) + ' by ' + s7Ft(b) + ' (the figure shows two bays each way; the column in question is the solid square). ' +
          'Each of the ' + nf + ' supported floors carries a dead load of ' + Df + ' psf and a live load of ' + Lf + ' psf. The roof carries a dead load of ' + Dr + ' psf and a snow load of ' + S +
          ' psf. Do not reduce the live load. Using tributary areas, find the total axial gravity load in ' + where + ' at the base of the lowest story, in kips, ' + s7Say(1, 'kip') + '. Ignore the weight of the column itself.' + fig(d),
        v: P, d: 1, unit: 'kips',
        hints: ['A column collects half of each adjoining bay on every side that has a bay: a full bay for an interior column, half for an edge column, a quarter for a corner column.',
          'Add the area loads that reach the column through all the floors and the roof (dead and live, snow and dead), multiply by the tributary area, and convert pounds to kips.'],
        why: 'Tributary area of the ' + pos + ' column (' + (pos === 'interior' ? 'a full bay in each direction' : pos === 'edge' ? 'a full bay along the outer line and half a bay across it, as the figure shows' : 'half a bay in each direction') + '): ' + (pos === 'interior' ? '$' + a + ' \\times ' + b + '$' : pos === 'edge' ? '$' + a + ' \\times ' + b + '/2$' : '$(' + a + '/2)(' + b + '/2)$') + ' $= ' + tnum(AT, 1) + '$ ft². Load per square foot through the building: ' + nf + ' floors $\\times$ (' + Df + ' + ' + Lf + ') = ' +
          nf * (Df + Lf) + ' psf, plus the roof ' + Dr + ' + ' + S + ' = ' + (Dr + S) + ' psf, a total of ' + per + ' psf. $P = ' + tnum(AT, 1) + ' \\times ' + per + ' = ' + tnum(AT * per, 0) + '$ lb $= ' + tnum(P, 1) + '$ kips.',
        meta: { kind: kind, a: a, b: b, pos: pos, nf: nf, Df: Df, Lf: Lf, Dr: Dr, S: S },
      });
    }
    if (kind === 'dead-table') {
      const A = S7ASM[r.pick(['floor', 'roof'])];
      const npcf = r.int(2, 3), npsf = r.int(1, 2);
      const pcfIdx = r.shuffle(A.pcf.map(function (_, i) { return i; })).slice(0, npcf).sort(function (x, y) { return x - y; });
      const psfIdx = r.shuffle(A.psf.map(function (_, i) { return i; })).slice(0, npsf).sort(function (x, y) { return x - y; });
      const rows = [], layers = [];
      pcfIdx.forEach(function (i) { const l = A.pcf[i], t = r.pick(l[2]); layers.push({ name: l[0], t: t, pcf: l[1], w: l[1] * t / 12 }); });
      psfIdx.forEach(function (i) { const l = A.psf[i], w = r.pick(l[1]); layers.push({ name: l[0], t: null, pcf: null, w: w }); });
      const order = A.pcf.map(function (l) { return l[0]; }).concat(A.psf.map(function (l) { return l[0]; }));
      layers.sort(function (x, y) { return order.indexOf(x.name) - order.indexOf(y.name); });
      const tot = s7Sum(layers.map(function (l) { return l.w; })), sp = r.pick([12, 16, 24]), line = tot * sp / 12;
      layers.forEach(function (l) { rows.push(l.t == null ? [l.name, 'given', 'given', fx(l.w, 1)] : [l.name, fx(l.t, 3).replace(/0+$/, '').replace(/\.$/, ''), String(l.pcf), { v: roundTo(l.w, 1), tol: 0.05 }]); });
      rows.push(['Total dead load (psf)', '', '', { v: roundTo(tot, 1), tol: 0.05 }]);
      rows.push(['Line load on one joist at ' + sp + ' in. on center (plf)', '', '', { v: roundTo(line, 1), tol: 0.05 }]);
      const pcfL = layers.filter(function (l) { return l.t != null; });
      return s7Tb({
        prompt: 'The ' + A.word + ' of the ' + site + ' is built up from the layers below, listed from the top surface down. A layer with a thickness and a unit weight weighs (thickness in inches $\\div$ 12) $\\times$ unit weight, in psf; the other layers are given in psf. ' +
          'Fill in the weight of each layer and the total dead load, in psf, then the line load on one joist spaced ' + sp + ' in. on center, in plf (the total in psf times the joist spacing in feet; use the exact fraction ' + sp + '/12 ft, not a rounded decimal). The last two rows are the total in psf and the line load in plf. Round each entry ' + s7Say(1) + '.',
        header: ['Layer', 'Thickness (in.)', 'Unit weight (pcf)', 'Result'], rows: rows,
        hints: ['A layer 6 in. thick at 100 pcf weighs $100 \\times (6/12) = 50$ psf: thickness in feet times unit weight.', 'Add the layer weights for the total in psf; the joist\u2019s tributary width is its spacing, so multiply the total by the spacing in feet.'],
        why: pcfL.map(function (l) { return l.name + ': $(' + fx(l.t, 3).replace(/0+$/, '').replace(/\.$/, '') + '/12)(' + l.pcf + ') = ' + fx(l.w, 1) + '$ psf'; }).join('; ') + '. The given layers add ' + fx(s7Sum(layers.filter(function (l) { return l.t == null; }).map(function (l) { return l.w; })), 1) +
          ' psf. Total dead load $= ' + fx(tot, 1) + '$ psf. The joist spacing is ' + sp + '/12 ft, so the line load is $' + fx(tot, 1) + ' \\times ' + sp + '/12 = ' + fx(line, 1) + '$ plf.',
        meta: { kind: kind, layers: layers.map(function (l) { return { t: l.t, pcf: l.pcf, w: l.w }; }), sp: sp },
      });
    }
    if (kind === 'hot-column' || kind === 'hot-girder') {
      const nx = r.pick([2, 3]), ny = r.pick([2, 3]);
      const xs = [], ys = [];
      for (let i = 0; i < nx; i++) xs.push(r.step(20, 32, 2));
      for (let j = 0; j < ny; j++) ys.push(r.step(18, 30, 2));
      if (new Set(xs).size < 2 || new Set(ys).size < 2) again();
      const p = r.pick([110, 120, 130, 140, 150, 160]), nf = kind === 'hot-column' ? r.int(1, 4) : 1;
      const half = function (a, i) { return ((i > 0 ? a[i - 1] : 0) + (i < a.length ? a[i] : 0)) / 2; };
      const gf = s7GridFig(xs, ys, kind === 'hot-column' ? 'col' : 'gir', kind === 'hot-column' ? 'Framing plan: column grid (not to scale)' : 'Framing plan: girders on the grid lines (not to scale)');
      const d = gf.d, vals = [];
      if (kind === 'hot-column') {
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) vals.push({ id: 'col-' + 'ABCD'[i] + (j + 1), v: half(xs, i) * half(ys, j) * p * nf / 1000, i: i, j: j });
        vals.forEach(function (c) { d.shapes.push(sRect(c.id, s7r(gf.X(c.i) - 12), s7r(gf.Y(c.j) - 12), 24, 24, { fill: 'solid', weight: 2 })); });
      } else {
        for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) vals.push({ id: 'gir-' + (j + 1) + 'ABCD'[i] + 'ABCD'[i + 1], v: xs[i] * half(ys, j) * p * nf / 1000, i: i, j: j });
        for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) d.shapes.push(sRect(null, s7r(gf.X(i) - 9), s7r(gf.Y(j) - 9), 18, 18, { fill: 'solid', weight: 2 }));
        vals.forEach(function (c) { d.shapes.push(sRect(c.id, s7r(gf.X(c.i) + 14), s7r(gf.Y(c.j) - 10), s7r(gf.X(c.i + 1) - gf.X(c.i) - 28), 20, { fill: 'none', weight: 1, dash: true })); });
      }
      const sorted = vals.slice().sort(function (a, b) { return b.v - a.v; });
      if (sorted[0].v < 1.08 * sorted[1].v) again();
      const best = sorted[0];
      const what = kind === 'hot-column' ? 'column' : 'girder segment';
      const total = nf === 1 ? 'one floor' : nf + ' floors of equal load';
      return hot({
        prompt: 'The framing plan below is a typical floor of the ' + site + '. Beams span in the vertical direction of the plan and bear on girders that run along the numbered grid lines (1, 2, 3 ...) from column to column; the column lines are lettered. The bays are not all the same size, as the dimensions show. ' +
          'The floor and its finishes weigh ' + p + ' psf in all' + (kind === 'hot-column' ? ', and the column stack carries ' + total : '') + '. Click the ' + what + ' that carries the largest ' + (kind === 'hot-column' ? 'axial load from the floors' : 'total load') + '.',
        drawing: d, answer: [best.id],
        hints: kind === 'hot-column' ? ['Each column collects the floor halfway to its neighbors in both directions.', 'Compute the tributary area of every column from the bay dimensions; the column with the largest area has the largest load because the load per square foot is the same.']
          : ['A girder supports the beams that frame into it: it collects the floor halfway to the next girder line on each side, over its own length.', 'For each segment, multiply its length by its tributary width; the largest product carries the most load.'],
        why: kind === 'hot-column' ? 'Tributary area of a column is the half-bay width on each side times the half-bay depth above and below. ' + sorted.slice(0, 3).map(function (c) { return c.id.replace('col-', '') + ': ' + tnum(c.v * 1000 / (p * nf), 0) + ' ft²'; }).join(', ') +
          '. Column ' + best.id.replace('col-', '') + ' has the largest tributary area, ' + tnum(best.v * 1000 / (p * nf), 0) + ' ft², so it carries ' + fx(best.v, 1) + ' kips from ' + nf + (nf === 1 ? ' floor' : ' floors') + ' at ' + p + ' psf.' :
          'Load on a girder segment = length $\\times$ tributary width $\\times$ ' + p + ' psf. ' + 'The three largest segments are ' + sorted.slice(0, 3).map(function (c) { return 'line ' + c.id[4] + ' from ' + c.id[5] + ' to ' + c.id[6] + ' (' + fx(c.v, 1) + ' kips)'; }).join(', ') + '. ' +
          'The segment on line ' + best.id[4] + ' from ' + best.id[5] + ' to ' + best.id[6] + ' carries the most: ' + fx(best.v, 1) + ' kips.',
        meta: { kind: kind, xs: xs, ys: ys, p: p, nf: nf },
      });
    }
    // mc-reaction: the end reaction of a floor beam
    const sp = r.pick([4, 5, 6, 8, 10]), L = r.step(20, 32, 2), D = r.step(55, 95, 5), Lv = r.pick([40, 50, 60, 80, 100]), wp = r.step(100, 400, 50);
    const w = (D + Lv) * sp + wp, R = w * L / 2 / 1000, e1 = w * L / 1000, e2 = ((D + Lv) * 2 * sp + wp) * L / 2 / 1000, e3 = (D + Lv) * sp * L / 2 / 1000;
    return s7Mc(r, {
      prompt: 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between girders and is one of a row of parallel beams spaced ' + sp + ' ft on center. The floor carries a dead load of ' + D + ' psf (the beam\u2019s weight included) and a live load of ' + Lv +
        ' psf. A masonry partition weighing ' + wp + ' plf runs along the full length of this beam. The slab collects load halfway to the neighboring beams.' + fig(s7StripFig(sp, L, 'Beam')) +
        'The figure is a plan of three parallel beams between two girders, with the dashed strip showing the floor area that the middle beam collects. What is the load that this beam delivers to each girder (its end reaction)?',
      vals: [R, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
      hints: ['The beam\u2019s line load is the floor loads times its tributary width, plus the partition, which is already a line load.', 'A uniformly loaded simple beam sends half of its total load to each end.'],
      why: 'Line load $w = (D + L)\\,s + w_p = (' + D + ' + ' + Lv + ')(' + sp + ') + ' + wp + ' = ' + tnum(w, 0) + '$ plf. Each end receives half of $wL$: $' + tnum(w, 0) + ' \\times ' + L + '/2 = ' + tnum(w * L / 2, 0) + '$ lb $= ' + fx(R, 1) + '$ kips. ' + fx(e1, 1) +
        ' kips is the whole load $wL$, which is the total on the beam and not what one girder receives; ' + fx(e2, 1) + ' kips takes the tributary width as ' + 2 * sp + ' ft (the full spacing on each side instead of half); ' + fx(e3, 1) + ' kips leaves out the partition.',
      meta: { kind: kind, s: sp, L: L, D: D, Lv: Lv, wp: wp },
    });
  };

  // =================== C7-02 Forces and moments ===================
  const S7D2R = Math.PI / 180;
  // a force's direction in words from its angle (degrees counterclockwise from +x)
  function s7Dir(a) {
    const q = a < 90 ? 0 : a < 180 ? 1 : a < 270 ? 2 : 3;
    const off = [a, 180 - a, a - 180, 360 - a][q];
    return [ 'up and to the right, ' + off + '\u00b0 above the horizontal', 'up and to the left, ' + off + '\u00b0 above the horizontal',
      'down and to the left, ' + off + '\u00b0 below the horizontal', 'down and to the right, ' + off + '\u00b0 below the horizontal'][q];
  }
  // components of a force (kips) at angle a degrees counterclockwise from +x
  const s7Fx = function (F, a) { return F * Math.cos(a * S7D2R); };
  const s7Fy = function (F, a) { return F * Math.sin(a * S7D2R); };
  const s7Sub = ['\u2081', '\u2082', '\u2083'];

  // forces pulling away from a point O; each {F, a}; the figure labels the magnitude and the angle from the horizontal
  function s7ForceFig(fs) {
    const d = dw(640, 310, 'Forces acting on a connection (not to scale)'), ox = 320, oy = 155, mx = Math.max.apply(null, fs.map(function (f) { return f.F; }));
    d.shapes.push(sLine(ox - 190, oy, ox + 190, oy, { weight: 1, dash: true }));
    const placed = [], small = [], big = [];
    fs.forEach(function (f, k) {
      const len = 70 + 60 * f.F / mx, c = Math.cos(f.a * S7D2R), s = Math.sin(f.a * S7D2R), hx = ox + len * c, hy = oy - len * s;
      d.shapes.push(sArrow(ox, oy, s7r(hx), s7r(hy), { weight: 3 }));
      const lab = 'F' + (k + 1) + ' = ' + f.F + ' kips';
      const right = c >= 0, tx = hx + (right ? 8 : -8), ty = hy + (s >= 0 ? -8 : 12);
      d.shapes.push(sText(s7r(Math.max(8, Math.min(632, tx))), s7r(ty), lab, { anchor: right ? 'start' : 'end', size: 14 }));
      const ref = c >= 0 ? 0 : 180, ang = [f.a, 180 - f.a, f.a - 180, 360 - f.a][f.a < 90 ? 0 : f.a < 180 ? 1 : f.a < 270 ? 2 : 3];
      const midA = (ref + (f.a > 180 && c >= 0 ? f.a - 360 : f.a)) / 2, rr = 54;
      if (ang < 30) small.push({ f: f, c: c, s: s, ang: ang });
      else big.push({ f: f, c: c, s: s, ang: ang, midA: midA, rr: rr });
    });
    const rays = fs.map(function (g) { return [Math.cos(g.a * S7D2R), -Math.sin(g.a * S7D2R)]; });
    const clear = function (x, y) {
      const hitL = placed.some(function (p) { return Math.abs(p[0] - x) < 36 && Math.abs(p[1] - y) < 16; });
      const hitR = rays.some(function (u) { const t = (x - ox) * u[0] + (y - oy) * u[1]; if (t < 0) return false; return Math.abs((x - ox) * u[1] - (y - oy) * u[0]) < 13; });
      return !hitL && !hitR && Math.abs(y - oy) >= 9;
    };
    big.forEach(function (q) {
      let best = null;
      [54, 76, 98].forEach(function (rr) {
        if (best) return;
        const x = ox + rr * Math.cos(q.midA * S7D2R), y = oy - rr * Math.sin(q.midA * S7D2R);
        if (clear(x, y)) best = [x, y];
      });
      if (!best) best = [ox + q.rr * Math.cos(q.midA * S7D2R), oy - q.rr * Math.sin(q.midA * S7D2R)];
      placed.push(best);
      d.shapes.push(sText(s7r(best[0]), s7r(best[1]), q.ang + '\u00b0', { anchor: 'middle', size: 13 }));
    });
    // narrow wedges: put the angle beside the force at the first spot that touches no other label or force
    small.forEach(function (q) {
      let best = null;
      [[52, 1], [52, -1], [80, 1], [80, -1], [104, 1], [104, -1], [130, 1], [130, -1]].forEach(function (cand) {
        if (best) return;
        const x = ox + cand[0] * q.c, y = oy - cand[0] * q.s + cand[1] * 17 * (q.s >= 0 ? -1 : 1);
        if (clear(x, y)) best = [x, y];
      });
      if (!best) best = [ox + 52 * q.c, oy - 52 * q.s + (q.s >= 0 ? -13 : 13)];
      placed.push(best);
      d.shapes.push(sText(s7r(best[0]), s7r(best[1]), q.ang + '\u00b0', { anchor: 'middle', size: 13 }));
    });
    // the letter O goes in the widest gap between the forces
    const angs = fs.map(function (f) { return f.a; }).sort(function (p, q) { return p - q; });
    let gap = -1, gmid = 0;
    angs.forEach(function (a, i) { const nx = i + 1 < angs.length ? angs[i + 1] : angs[0] + 360, g = nx - a; if (g > gap) { gap = g; gmid = a + g / 2; } });
    const og = s7r(ox + 22 * Math.cos(gmid * S7D2R)), oq = s7r(oy - 22 * Math.sin(gmid * S7D2R) + (Math.abs(Math.sin(gmid * S7D2R)) < 0.3 ? -10 : 0));
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(og, oq, 'O', { anchor: 'middle', size: 14 }));
    return d;
  }

  // a post with a force applied at P, (x, y) feet from the base O
  function s7MomentFig(x, y, F, a) {
    const d = dw(640, 350, 'A force applied to a post (not to scale)'), s = Math.min(22, 170 / y, 250 / x), ox = 210, oy = 285;
    const px = ox + x * s, py = oy - y * s, c = Math.cos(a * S7D2R), sn = Math.sin(a * S7D2R);
    d.shapes.push(sLine(ox - 40, oy, ox + 40, oy, { weight: 2 }), sLine(ox, oy, ox, s7r(py - 20), { weight: 4 }));
    d.shapes.push(sLine(ox, s7r(py), s7r(px), s7r(py), { weight: 3 }));
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(ox - 12, oy + 18, 'O', { anchor: 'end', size: 14 }));
    d.shapes.push(sCircle(null, s7r(px), s7r(py), 4, { fill: 'solid', weight: 1 }), sText(s7r(px + (c >= 0 ? -14 : 12)), s7r(py + (c >= 0 ? 16 : 22)), 'P', { anchor: c >= 0 ? 'end' : 'start', size: 14 }));
    d.shapes.push(sArrow(s7r(px), s7r(py), s7r(px + 80 * c), s7r(py - 80 * sn), { weight: 3 }));
    if (c >= 0) d.shapes.push(sText(s7r(Math.min(540, px + 80 * c + 8)), s7r(py - 80 * sn + (sn >= 0 ? -8 : 14)), 'F = ' + F + ' kips', { anchor: 'start', size: 14 }));
    else d.shapes.push(sText(s7r(px + 12), s7r(py - 14), 'F = ' + F + ' kips', { anchor: 'start', size: 14 }));
    d.shapes.push(sDim(ox, oy + 44, s7r(px), oy + 44, s7Ft(x), 0));
    d.shapes.push(sDim(ox - 40, oy, ox - 40, s7r(py), s7Ft(y), 0));
    return d;
  }

  G['C7-02'] = function (r) {
    const kind = r.pick(['resultant', 'resultant', 'components-table', 'moment', 'moment', 'cables', 'boom', 'mc-moment', 'mc-moment']);
    const site = r.pick(s7Sites);
    const pickForces = function (n) {
      const fs = [], used = [];
      for (let k = 0; k < n; k++) {
        const F = r.step(4, 20, 1), a = r.int(10, 80) + 90 * r.int(0, 3);
        fs.push({ F: F, a: a });
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dd = Math.abs(fs[i].a - fs[j].a) % 360; if (Math.min(dd, 360 - dd) < 40) again(); }
      return fs;
    };
    const stepsOf = function (fs) {
      return fs.map(function (f, k) { return 'F' + (k + 1) + ': $F_x = ' + f.F + '\\cos ' + (f.a <= 90 ? f.a : f.a <= 180 ? 180 - f.a : f.a <= 270 ? f.a - 180 : 360 - f.a) + '^\\circ$ with its sign $= ' + fx(s7Fx(f.F, f.a), 2) + '$, $F_y = ' + fx(s7Fy(f.F, f.a), 2) + '$ kips'; }).join('; ');
    };
    if (kind === 'resultant' || kind === 'components-table') {
      const n = kind === 'resultant' ? r.int(2, 3) : 3, fs = pickForces(n);
      const Rx = s7Sum(fs.map(function (f) { return s7Fx(f.F, f.a); })), Ry = s7Sum(fs.map(function (f) { return s7Fy(f.F, f.a); })), R = Math.hypot(Rx, Ry);
      const mx = Math.max.apply(null, fs.map(function (f) { return f.F; }));
      if (R < 0.3 * mx) again();
      const list = fs.map(function (f, k) { return 'F' + (k + 1) + ' = ' + f.F + ' kips acts ' + s7Dir(f.a); }).join('; ');
      const base = 'The forces in ' + (kind === 'resultant' ? 'the figure act' : 'the table act') + ' on a gusset plate at the ' + site + ' (a connection in a steel frame), all pulling away from the point O. ' + list + '. Take $x$ positive to the right and $y$ positive up.';
      if (kind === 'resultant') {
        const wantAng = r.rand() < 0.5;
        let th = Math.atan2(Ry, Rx) / S7D2R; if (th < 0) th += 360;
        const why0 = stepsOf(fs) + '. Sums: $R_x = ' + fx(Rx, 2) + '$ kips and $R_y = ' + fx(Ry, 2) + '$ kips.';
        if (!wantAng) return s7Num({
          prompt: base + fig(s7ForceFig(fs)) + 'The figure shows the forces and their angles from the horizontal. Find the magnitude of the resultant of the forces, in kips, ' + s7Say(1, 'kip') + '.',
          v: R, d: 1, mult: 1, unit: 'kips',
          hints: ['Resolve every force into a horizontal and a vertical component, with signs: right and up are positive.', 'Add the components separately, then combine the two sums with $R = \\sqrt{R_x^2 + R_y^2}$.'],
          why: why0 + ' $R = \\sqrt{' + fx(Rx, 2) + '^2 + ' + fx(Ry, 2) + '^2} = ' + fx(R, 1) + '$ kips.',
          meta: { kind: kind, forces: fs, ask: 'R' },
        });
        return s7Num({
          prompt: base + fig(s7ForceFig(fs)) + 'The figure shows the forces and their angles from the horizontal. Find the direction of the resultant as an angle measured counterclockwise from the positive $x$ axis, between 0\u00b0 and 360\u00b0, in degrees, ' + s7Say(1, 'degree') + '.',
          v: th, d: 1, mult: 1, unit: '\u00b0',
          hints: ['Sum the horizontal and the vertical components separately, keeping their signs.', 'The angle is $\\tan^{-1}(R_y/R_x)$, but check the quadrant from the signs of $R_x$ and $R_y$ before you answer.'],
          why: why0 + ' The reference angle is $\\tan^{-1}(|R_y|/|R_x|) = ' + fx(Math.atan(Math.abs(Ry / Rx)) / S7D2R, 1) + '^\\circ$; with $R_x$ ' + (Rx >= 0 ? 'positive' : 'negative') + ' and $R_y$ ' + (Ry >= 0 ? 'positive' : 'negative') +
            ' the resultant lies ' + (Rx >= 0 ? (Ry >= 0 ? 'up and to the right' : 'down and to the right') : (Ry >= 0 ? 'up and to the left' : 'down and to the left')) + ', so the angle from the positive $x$ axis is $' + fx(th, 1) + '^\\circ$.',
          meta: { kind: kind, forces: fs, ask: 'angle' },
        });
      }
      // components-table: carry rounded components
      const rows = [], cx = [], cy = [];
      fs.forEach(function (f, k) {
        const a = roundTo(s7Fx(f.F, f.a), 2), b = roundTo(s7Fy(f.F, f.a), 2); cx.push(a); cy.push(b);
        rows.push(['F' + (k + 1), String(f.F), s7Dir(f.a), { v: a, tol: 0.005 }, { v: b, tol: 0.005 }]);
      });
      const sx = roundTo(s7Sum(cx), 2), sy = roundTo(s7Sum(cy), 2), Rr = Math.hypot(sx, sy);
      rows.push(['Sum', '', '', { v: sx, tol: 0.01 }, { v: sy, tol: 0.01 }]);
      rows.push(['Resultant magnitude R', '', '', { v: roundTo(Rr, 2), tol: 0.01 }, '']);
      return s7Tb({
        prompt: base + fig(s7ForceFig(fs)) + 'Fill in the table: the horizontal and vertical components of each force (right and up positive), their sums, and the magnitude of the resultant. Round each component ' + s7Say(2, 'kip') +
          ', add the rounded components for the sums, and find the resultant from the rounded sums.',
        header: ['Force', 'Magnitude (kips)', 'Direction', 'Horizontal component (kips)', 'Vertical component (kips)'], rows: rows,
        hints: ['Each component is the magnitude times the cosine (horizontal) or sine (vertical) of the angle from the horizontal, with the sign set by the direction in words.', 'Sum the components in each column, then $R = \\sqrt{(\\sum F_x)^2 + (\\sum F_y)^2}$.'],
        why: stepsOf(fs) + '. Sums: $\\sum F_x = ' + fx(sx, 2) + '$ and $\\sum F_y = ' + fx(sy, 2) + '$ kips. $R = \\sqrt{' + fx(sx, 2) + '^2 + ' + fx(sy, 2) + '^2} = ' + fx(Rr, 2) + '$ kips.',
        meta: { kind: kind, forces: fs },
      });
    }
    if (kind === 'moment' || kind === 'mc-moment') {
      const x = r.step(3, 9, 1), y = r.step(4, 14, 1), F = r.step(4, 16, 1), a = r.int(20, 70) + 90 * r.int(0, 3);
      const Fx = s7Fx(F, a), Fy = s7Fy(F, a), M = x * Fy - y * Fx;
      if (Math.abs(M) < 0.15 * Math.max(Math.abs(x * Fy), Math.abs(y * Fx))) again();
      const fg = s7MomentFig(x, y, F, a);
      const base = 'A bracket for a ' + site + ' sign is fixed to a post at O. A cable pulls on the bracket at point P, which is ' + x + ' ft to the right of O and ' + y + ' ft above it. The cable force is F = ' + F + ' kips, acting ' + s7Dir(a) + '.' + fig(fg);
      const why0 = 'Components of F: $F_x = ' + fx(Fx, 2) + '$ kips and $F_y = ' + fx(Fy, 2) + '$ kips (right and up positive). With P at $(' + x + ', ' + y + ')$ ft, $M_O = x F_y - y F_x = (' + x + ')(' + fx(Fy, 2) + ') - (' + y + ')(' + fx(Fx, 2) + ') = ' + fx(M, 1) + '$ kip-ft';
      if (kind === 'moment') return s7Num({
        prompt: base + 'The figure shows the post, the point P and the force. Find the moment of the force about O, in kip-ft, ' + s7Say(1, 'kip-ft') + ', counterclockwise positive.',
        v: M, d: 1, mult: 1, unit: 'kip-ft',
        hints: ['Resolve the force into horizontal and vertical components; each component has its own moment arm about O.', 'A vertical component acts at the horizontal distance $x$ and a horizontal component at the vertical distance $y$; counterclockwise is positive, so $M = x F_y - y F_x$.'],
        why: why0 + ', ' + (M >= 0 ? 'counterclockwise' : 'clockwise') + '. Check with the perpendicular distance: $d = |M|/F = ' + fx(Math.abs(M) / F, 2) + '$ ft, which is less than the distance $' + fx(Math.hypot(x, y), 2) + '$ ft from O to P because the force does not act perpendicular to OP.',
        meta: { kind: kind, x: x, y: y, F: F, a: a },
      });
      const e1 = F * Math.hypot(x, y) * (M >= 0 ? 1 : -1), e2 = x * Fx - y * Fy, e3 = x * Fy;
      return s7Mc(r, {
        prompt: base + 'The figure shows the post, the point P and the force. What is the moment of the force about O, counterclockwise positive?',
        vals: [M, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kip-ft'; },
        hints: ['The moment arm of a force is the perpendicular distance from the point to its line of action, not the distance to where it is applied.', 'Resolve the force into components: the vertical component acts at the distance $x$, the horizontal component at the distance $y$, and they turn the post in opposite directions.'],
        why: why0 + '. ' + fx(e1, 1) + ' kip-ft multiplies the whole force by the distance OP, but the force is not perpendicular to OP; ' + fx(e2, 1) + ' kip-ft swaps the components (cosine and sine exchanged); ' + fx(e3, 1) + ' kip-ft counts only the vertical component and forgets that the horizontal component also turns the post about O.',
        meta: { kind: kind, x: x, y: y, F: F, a: a },
      });
    }
    if (kind === 'cables') {
      const W = r.step(4, 20, 1), al = r.step(20, 65, 5), be = r.step(20, 65, 5);
      if (al === be) again();
      const TA = W * Math.cos(be * S7D2R) / Math.sin((al + be) * S7D2R), TB = W * Math.cos(al * S7D2R) / Math.sin((al + be) * S7D2R), askA = r.rand() < 0.5;
      const d = dw(640, 300, 'A weight hung from two cables (not to scale)'), cx = 320, cy = 200, Lc = 170;
      const ax = cx - Lc * Math.cos(al * S7D2R), ay = cy - Lc * Math.sin(al * S7D2R), bx = cx + Lc * Math.cos(be * S7D2R), by = cy - Lc * Math.sin(be * S7D2R);
      d.shapes.push(sLine(s7r(ax), s7r(ay), cx, cy, { weight: 3 }), sLine(cx, cy, s7r(bx), s7r(by), { weight: 3 }));
      d.shapes.push(sCircle(null, s7r(ax), s7r(ay), 6, { fill: 'white', weight: 2 }), sCircle(null, s7r(bx), s7r(by), 6, { fill: 'white', weight: 2 }));
      d.shapes.push(sText(s7r(ax - 12), s7r(ay + 4), 'A', { anchor: 'end' }), sText(s7r(bx + 12), s7r(by + 4), 'B', { anchor: 'start' }), sText(cx + 12, cy + 16, 'C', {}));
      d.shapes.push(sArrow(cx, cy, cx, cy + 70, { weight: 3 }), sText(cx + 10, cy + 60, 'W = ' + W + ' kips', {}));
      d.shapes.push(sLine(cx - 150, cy, cx - 6, cy, { weight: 1, dash: true }), sLine(cx + 6, cy, cx + 150, cy, { weight: 1, dash: true }));
      const dxa = Math.min(130, Math.max(54, 20 / Math.tan(al * S7D2R) + 24)), dxb = Math.min(130, Math.max(54, 20 / Math.tan(be * S7D2R) + 24));
      d.shapes.push(sText(s7r(cx - dxa), cy - 9, al + '\u00b0', { anchor: 'middle', size: 14 }), sText(s7r(cx + dxb), cy - 9, be + '\u00b0', { anchor: 'middle', size: 14 }));
      const T = askA ? TA : TB;
      return s7Num({
        prompt: s7A(W, true) + ' ' + W + '-kip lighting truss for the ' + site + ' lobby hangs from point C, where two cables meet. Cable AC runs up and to the left to a ceiling anchor at A, ' + al + '\u00b0 above the horizontal, and cable BC runs up and to the right to an anchor at B, ' + be + '\u00b0 above the horizontal. Ignore the weight of the cables.' + fig(d) +
          'The figure shows the two cables meeting at C with the weight hanging from C. Find the tension in cable ' + (askA ? 'AC' : 'BC') + ', in kips, ' + s7Say(2, 'kip') + '.',
        v: T, d: 2, mult: 1, unit: 'kips',
        hints: ['Point C is in equilibrium: the horizontal components of the two tensions must balance each other, and the vertical components must balance the weight.', 'Write $T_{AC}\\cos\\alpha = T_{BC}\\cos\\beta$ and $T_{AC}\\sin\\alpha + T_{BC}\\sin\\beta = W$, then solve the two equations for the two tensions.'],
        why: 'Horizontal: $T_{AC}\\cos ' + al + '^\\circ = T_{BC}\\cos ' + be + '^\\circ$, so $T_{BC} = ' + fx(Math.cos(al * S7D2R) / Math.cos(be * S7D2R), 4) + '\\,T_{AC}$. Vertical: $T_{AC}\\sin ' + al + '^\\circ + T_{BC}\\sin ' + be + '^\\circ = ' + W +
          '$. Substituting and solving gives $T_{AC} = W\\cos\\beta/\\sin(\\alpha + \\beta) = ' + fx(TA, 2) + '$ kips and $T_{BC} = W\\cos\\alpha/\\sin(\\alpha + \\beta) = ' + fx(TB, 2) + '$ kips. Check: the vertical components ' + fx(TA * Math.sin(al * S7D2R), 2) + ' + ' + fx(TB * Math.sin(be * S7D2R), 2) + ' = ' + W + ' kips.',
        meta: { kind: kind, W: W, al: al, be: be, ask: askA ? 'A' : 'B' },
      });
    }
    // boom: a horizontal strut and a tie hold a load at the tip
    const W = r.step(4, 20, 1), th = r.step(25, 60, 5), Lb = r.step(8, 16, 2), askCable = r.rand() < 0.5;
    const T = W / Math.sin(th * S7D2R), Cs = W / Math.tan(th * S7D2R);
    const d = dw(640, 350, 'A strut and a cable holding a load (not to scale)'), wx = 130, ty = 265;
    const Ld = Math.max(130, Math.min(360, 150 / Math.tan(th * S7D2R))), tx = wx + Ld, cyy = ty - Ld * Math.tan(th * S7D2R);
    d.shapes.push(sRect(null, wx - 26, 10, 26, 330, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sLine(wx, ty, tx, ty, { weight: 5 }), sLine(wx, s7r(cyy), tx, ty, { weight: 3 }));
    d.shapes.push(sCircle(null, tx, ty, 5, { fill: 'solid', weight: 1 }), sArrow(tx, ty, tx, ty + 62, { weight: 3 }), sText(tx + 10, ty + 52, 'W = ' + W + ' kips', {}));
    d.shapes.push(sText(s7r((wx + tx) / 2), ty + 22, 'Strut', { anchor: 'middle' }), sText(s7r((wx + tx) / 2 + 12), s7r((cyy + ty) / 2 - 12), 'Cable', { anchor: 'start' }));
    d.shapes.push(sText(s7r(tx - 56), ty - 12, th + '\u00b0', { anchor: 'end', size: 14 }));
    const ask = askCable ? T : -Cs;
    return s7Num({
      prompt: 'A canopy over the entrance of the ' + site + ' is held out from a wall by a horizontal steel strut, ' + Lb + ' ft long, pinned to the wall at one end. A cable runs from the free end of the strut up to the wall, making an angle of ' + th + '\u00b0 with the horizontal strut. ' + s7A(W, true) + ' ' + W +
        '-kip load hangs from the free end. Ignore the weights of the strut and the cable.' + fig(d) + 'The figure shows the strut, the cable and the load at the free end. Find the ' + (askCable ? 'tension in the cable, in kips, ' + s7Say(2, 'kip') + '.' : 'force in the strut, in kips, ' + s7Say(2, 'kip') + ', with tension positive and compression negative.'),
      v: ask, d: 2, mult: 1, unit: 'kips',
      hints: ['The free end is a point in equilibrium under three forces: the load, the cable pull and the strut force.', 'The vertical component of the cable must carry the load: $T\\sin\\theta = W$. The horizontal component of the cable pulls the end toward the wall, so the strut must push back: $C = T\\cos\\theta$.'],
      why: 'Vertical equilibrium of the free end: $T\\sin ' + th + '^\\circ = ' + W + '$, so $T = ' + W + '/\\sin ' + th + '^\\circ = ' + fx(T, 2) + '$ kips (tension). Horizontal: the cable pulls toward the wall with $T\\cos ' + th + '^\\circ = ' + fx(Cs, 2) + '$ kips, which the strut resists by pushing outward: the strut is in compression, $' + fx(-Cs, 2) + '$ kips with tension positive.',
      meta: { kind: kind, W: W, th: th, ask: askCable ? 'T' : 'C' },
    });
  };

  // =================== C7-03 Supports and reactions ===================
  const s7Kips = function (v, d) { return fx(v, d == null ? 1 : d) + ' kips'; };

  // text describing loads for a prompt, and the matching drawing labels
  function s7LoadWords(loads, L) {
    const parts = loads.slice().sort(function (p, q) { return (p[0] === 'w' ? -1 : p[1]) - (q[0] === 'w' ? -1 : q[1]); }).map(function (l) {
      if (l[0] === 'w') return 'a uniform load of ' + l[3] + ' kip/ft ' + (L != null && l[1] === 0 && l[2] === L ? 'over the whole span' : 'from ' + l[1] + ' ft to ' + l[2] + ' ft from the left end');
      return s7A(l[2]) + ' ' + l[2] + '-kip point load at ' + l[1] + ' ft from the left end';
    });
    return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
  }
  function s7LoadLabs(loads) {
    return loads.map(function (l) { return l[0] === 'w' ? { t: 'w', x1: l[1], x2: l[2], lab: 'w = ' + l[3] + ' kip/ft' } : { t: 'P', x: l[1], lab: 'P = ' + l[2] + ' kips' }; });
  }
  // moment-about-a-support terms for the solutions: sum of load * arm measured from x0
  function s7MomTerms(loads, x0) {
    return loads.map(function (l) {
      if (l[0] === 'P') return l[2] + '(' + fx(Math.abs(l[1] - x0), 1).replace(/\.0$/, '') + ')';
      const len = l[2] - l[1], arm = Math.abs((l[1] + l[2]) / 2 - x0);
      return l[3] + '(' + len + ')(' + fx(arm, 1).replace(/\.0$/, '') + ')';
    }).join(' + ');
  }

  G['C7-03'] = function (r) {
    const kind = r.pick(['simple-pt', 'simple-pt', 'overhang', 'overhang', 'cant-table', 'mc-reaction', 'mc-reaction', 'hot-support', 'hot-support']);
    const site = r.pick(s7Sites);
    if (kind === 'simple-pt' || kind === 'mc-reaction') {
      const L = r.step(16, 40, 2), np = r.int(1, 2), loads = [], xa = r.step(0, L - 8, 2), xb = r.step(xa + 4, Math.min(L, xa + 20), 2), w = r.step(0.6, 2.4, 0.2);
      const pts = [];
      for (let k = 0; k < np; k++) { const a = r.step(2, L - 2, 2), P = r.step(4, 24, 2); if (a > xa - 1 && a < xb + 1) again(); pts.push([a, P]); }
      if (np === 2 && pts[0][0] === pts[1][0]) again();
      pts.sort(function (p, q) { return p[0] - q[0]; });
      loads.push(['w', xa, xb, w]);
      pts.forEach(function (p) { loads.push(['P', p[0], p[1]]); });
      const b = beam(L, loads, [0, L]), RA = b.reactions.A, RB = b.reactions.B;
      if (RA < 1 || RB < 1) again();
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads) });
      const desc = 'A steel beam over the lobby of the ' + site + ' spans ' + L + ' ft between a pin support at A (left end) and a roller support at B (right end). It carries ' + s7LoadWords(loads, L) + '. The beam\u2019s own weight is included in the loads.';
      const tot = b.total;
      if (kind === 'simple-pt') {
        const askB = r.rand() < 0.5, x0 = askB ? 0 : L, R = askB ? RB : RA, other = askB ? RA : RB;
        return s7Num({
          prompt: desc + fig(fg) + 'The figure shows the beam with its loads and dimensions. Find the vertical reaction at ' + (askB ? 'B' : 'A') + ', in kips, ' + s7Say(1, 'kip') + '.',
          v: R, d: 1, unit: 'kips',
          hints: ['Take moments about the other support, so that its unknown reaction drops out of the equation.', 'Replace the uniform load by its resultant (load per foot times its length) acting at the middle of the loaded length, then solve $\\sum M = 0$.'],
          why: 'Moments about ' + (askB ? 'A' : 'B') + ': the reaction at ' + (askB ? 'B' : 'A') + ' times ' + L + ' ft equals ' + s7MomTerms(loads, x0) + ' $= ' + fx(R * L, 1) + '$ kip-ft, so the reaction is $' + fx(R, 1) +
            '$ kips. Check: the total load is ' + fx(tot, 1) + ' kips, and the other reaction is ' + fx(tot, 1) + ' $-$ ' + fx(R, 1) + ' = ' + fx(other, 1) + ' kips.',
          meta: { kind: kind, L: L, loads: loads, ask: askB ? 'B' : 'A' },
        });
      }
      const len = xb - xa, mid = (xa + xb) / 2, ptM = s7Sum(pts.map(function (p) { return p[1] * p[0]; }));
      const e1 = (ptM + w * len * L / 2) / L, e2 = RA, e3 = (ptM + w * L * L / 2) / L;
      return s7Mc(r, {
        prompt: desc + fig(fg) + 'The figure shows the beam with its loads and dimensions. What is the vertical reaction at B?',
        vals: [RB, e1, e2, e3], d: 1, fmt: function (v) { return s7Kips(v); },
        hints: ['Sum moments about A so that $R_A$ drops out; the uniform load acts as a single force at the middle of the part of the span it covers.', 'The arm of each load is its distance from A, not from the middle of the beam.'],
        why: 'Moments about A: $R_B(' + L + ') = ' + s7MomTerms(loads, 0) + ' = ' + fx(RB * L, 1) + '$ kip-ft, so $R_B = ' + fx(RB, 1) + '$ kips. ' + fx(e1, 1) + ' kips places the resultant of the uniform load at midspan (' + fx(L / 2, 0) + ' ft) instead of ' + fx(mid, 1) + ' ft; ' +
          fx(e2, 1) + ' kips is the reaction at A, found when the moment arms are measured from the wrong support; ' + fx(e3, 1) + ' kips spreads the uniform load over the whole span instead of ' + len + ' ft.',
        meta: { kind: kind, L: L, loads: loads },
      });
    }
    if (kind === 'overhang') {
      const bsp = r.step(16, 28, 2), c = r.step(4, 10, 2), L = bsp + c, w = r.step(0.4, 1.6, 0.2), P = r.step(6, 30, 2), two = r.rand() < 0.5, x2 = r.step(4, bsp - 4, 2), P2 = r.step(4, 16, 2);
      const loads = [['w', 0, L, w], ['P', L, P]];
      if (two) loads.splice(1, 0, ['P', x2, P2]);
      const b = beam(L, loads, [0, bsp]), RA = b.reactions.A, RB = b.reactions.B;
      if (Math.abs(RA) < 1 || Math.abs(RB) < 1) again();
      const askB = r.rand() < 0.5, R = askB ? RB : RA;
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: bsp, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with an overhang (loads not to scale)' });
      const mom = w + ' (' + L + ')(' + fx(L / 2, 1).replace(/\.0$/, '') + ') + ' + P + '(' + L + ')' + (two ? ' + ' + P2 + '(' + x2 + ')' : '');
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' carries a balcony slab on an overhang. It is supported by a pin at A (left end) and a roller at B, ' + bsp + ' ft from A, and extends ' + c + ' ft beyond B, so its total length is ' + L + ' ft. It carries a uniform load of ' + w + ' kip/ft over its whole length' +
          (two ? ', ' + s7A(P2) + ' ' + P2 + '-kip point load ' + x2 + ' ft from A' : '') + ' and ' + s7A(P) + ' ' + P + '-kip point load at the free end (the beam\u2019s weight is included).' + fig(fg) +
          'The figure shows the beam with its support and loads. Find the vertical reaction at ' + (askB ? 'B' : 'A') + ', in kips, ' + s7Say(1, 'kip') + ', taking upward as positive. A negative answer means the support pushes down on the beam.',
        v: R, d: 1, unit: 'kips',
        hints: ['Take moments about A to find $R_B$; the overhang load has a large arm and can make the reaction at A negative.', 'Add the vertical forces for the other reaction: $R_A + R_B$ equals the total load.'],
        why: 'Moments about A (counterclockwise positive): $R_B(' + bsp + ') - [' + mom + '] = 0$, so $R_B = ' + fx(RB, 1) + '$ kips. The total load is ' + fx(b.total, 1) + ' kips, so $R_A = ' + fx(b.total, 1) + ' - ' + fx(RB, 1) + ' = ' + fx(RA, 1) + '$ kips' + (RA < 0 ? ', which is negative: A is pulled down by the overhang and must hold the beam down' : '') + '.',
        meta: { kind: kind, bsp: bsp, L: L, loads: loads, ask: askB ? 'B' : 'A' },
      });
    }
    if (kind === 'cant-table') {
      const L = r.step(8, 16, 2), w = r.step(0.4, 1.6, 0.2), P = r.step(4, 20, 2), xp = r.pick([L, L, L - 2, L - 4]), loads = [['w', 0, L, w], ['P', xp, P]];
      const b = beam(L, loads, 'cantilever'), Rv = b.reactions.R, Mf = Math.abs(b.reactions.M), x0 = L - 4, Ms = Math.abs(b.M(x0));
      const fg = s7BeamFig({ L: L, sup: [{ x: 0, t: 'fixed-left' }], loads: s7LoadLabs(loads), title: 'Cantilever beam fixed at the left (loads not to scale)' });
      return s7Tb({
        prompt: 'A cantilevered steel canopy beam at the ' + site + ' is built into a concrete wall at its left end and is free at the right end, ' + L + ' ft away. It carries a uniform load of ' + w + ' kip/ft over its full length and ' + s7A(P) + ' ' + P + '-kip point load ' + xp + ' ft from the wall (beam weight included).' + fig(fg) +
          'The figure shows the beam fixed at the left. Fill in the vertical reaction at the fixed end, the moment the wall must resist at the fixed end, and the bending moment in the beam 4 ft from the free end. Give the two moments as positive magnitudes. Round each entry ' + s7Say(1) + '.',
        header: ['Quantity', 'Value'],
        rows: [['Vertical reaction at the fixed end (kips)', s7B(Rv, 1)], ['Moment at the fixed end, magnitude (kip-ft)', s7B(Mf, 1)], ['Bending moment 4 ft from the free end, magnitude (kip-ft)', s7B(Ms, 1)]],
        hints: ['A cantilever\u2019s fixed support supplies a vertical force equal to the total load and a moment equal to the moment of all the loads about the support.', 'For the moment at a cut, keep the free-end piece: it is the loads beyond the cut times their distances from the cut.'],
        why: 'Total load: $' + w + '(' + L + ') + ' + P + ' = ' + fx(Rv, 1) + '$ kips. Fixed-end moment: $' + w + '(' + L + ')(' + fx(L / 2, 1).replace(/\.0$/, '') + ') + ' + P + '(' + xp + ') = ' + fx(Mf, 1) + '$ kip-ft. At the cut ' + x0 + ' ft from the wall, the free piece is 4 ft long: ' + (xp > x0 ? w + '(4)(2) + ' + P + '(' + fx(xp - x0, 0) + ')' : w + '(4)(2)') + ' $= ' + fx(Ms, 1) + '$ kip-ft.',
        meta: { kind: kind, L: L, loads: loads },
      });
    }
    // hot-support: three separate simple beams
    const spans = [], bs = [];
    for (let k = 0; k < 3; k++) {
      const L = r.step(12, 30, 2), w = r.step(0.2, 1.4, 0.2), a = r.step(2, L - 2, 2), P = r.step(2, 20, 2);
      spans.push({ L: L, w: w, a: a, P: P }); bs.push(beam(L, [['w', 0, L, w], ['P', a, P]], [0, L]));
    }
    const regs = [];
    bs.forEach(function (b, k) { regs.push({ id: 's' + (2 * k + 1), v: b.reactions.A, k: k, side: 'L' }); regs.push({ id: 's' + (2 * k + 2), v: b.reactions.B, k: k, side: 'R' }); });
    const srt = regs.slice().sort(function (p, q) { return q.v - p.v; });
    if (srt[0].v < 1.06 * srt[1].v) again();
    const d = dw(640, 372, 'Three separate beams on their supports (loads not to scale)'), X0 = 110, sc = 480 / 30;
    spans.forEach(function (sp, k) {
      const y = 90 + 112 * k, x1 = X0 + sp.L * sc, xp = X0 + sp.a * sc;
      d.shapes.push(sText(8, y + 4, 'Beam ' + (k + 1), { size: 14 }));
      const n = Math.max(3, Math.round((x1 - X0) / 36));
      for (let j = 0; j <= n; j++) { const x = s7r(X0 + j * (x1 - X0) / n); d.shapes.push(sArrow(x, y - 28, x, y - 3, { weight: 1 })); }
      d.shapes.push(sLine(X0, y - 28, s7r(x1), y - 28, { weight: 1 }), sLine(X0, y, s7r(x1), y, { weight: 4 }));
      d.shapes.push(sArrow(s7r(xp), y - 50, s7r(xp), y - 4, { weight: 3 }), sText(s7r(xp > 440 ? xp - 8 : xp + 8), y - 46, 'P = ' + sp.P + ' kips', { size: 13, anchor: xp > 440 ? 'end' : 'start' }));
      d.shapes.push(xp < (X0 + x1) / 2 ? sText(s7r(x1), y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13, anchor: 'end' }) : sText(X0, y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13 }));
      d.shapes.push(sPoly('s' + (2 * k + 1), [[X0, y + 2], [X0 - 15, y + 26], [X0 + 15, y + 26]], { weight: 2 }), sCircle('s' + (2 * k + 2), s7r(x1), y + 14, 12, { weight: 2 }));
      d.shapes.push(sDim(X0, y + 38, s7r(x1), y + 38, s7Ft(sp.L), 0));
    });
    const best = srt[0];
    const lst = spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ' spans ' + sp.L + ' ft and carries ' + sp.w + ' kip/ft over its whole span and ' + s7A(sp.P) + ' ' + sp.P + '-kip point load ' + sp.a + ' ft from its left support'; }).join('; ');
    return hot({
      prompt: 'Three separate simple beams in the ' + site + ' are each carried by a pin at the left end and a roller at the right end. ' + lst + '. Beam weights are included. Click the support that has the largest vertical reaction of the six.',
      drawing: d, answer: [best.id],
      hints: ['Each beam is its own free body: find both reactions of each beam by moments about one support and the total load.', 'The uniform load splits equally; the point load splits in proportion to its distance from the opposite support.'],
      why: spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ': left ' + fx(bs[k].reactions.A, 1) + ' kips, right ' + fx(bs[k].reactions.B, 1) + ' kips'; }).join('; ') + '. The largest is ' + fx(best.v, 1) + ' kips at the ' + (best.side === 'L' ? 'left (pin)' : 'right (roller)') + ' support of Beam ' + (best.k + 1) + '. Each reaction is $wL/2$ plus the point load times its distance from the other support over $L$.',
      meta: { kind: kind, spans: spans, answer: best.id },
    });
  };

  // =================== C7-04 Trusses ===================
  const S7LET = 'ABCDEFGHIJKLMNOPQ';
  // a parallel-chord truss: type 'pratt', 'howe' or 'warren', n panels of p ft, depth h ft; pin at joint 0, roller at joint n
  function s7TrussBuild(type, n, p, h) {
    const nodes = [], mem = [];
    for (let i = 0; i <= n; i++) nodes.push({ x: i * p, y: 0, nm: S7LET[i] });
    if (type === 'warren') for (let i = 0; i < n; i++) nodes.push({ x: (i + 0.5) * p, y: h, nm: S7LET[n + 1 + i] });
    else for (let i = 0; i <= n; i++) nodes.push({ x: i * p, y: h, nm: S7LET[n + 1 + i] });
    const T = function (i) { return n + 1 + i; };
    const add = function (a, b, kind) { mem.push({ a: a, b: b, kind: kind, id: 'mem-' + [nodes[a].nm, nodes[b].nm].sort().join('') }); };
    for (let i = 0; i < n; i++) add(i, i + 1, 'bot');
    if (type === 'warren') {
      for (let i = 0; i < n - 1; i++) add(T(i), T(i + 1), 'top');
      for (let i = 0; i < n; i++) { add(i, T(i), 'diag'); add(T(i), i + 1, 'diag'); }
    } else {
      for (let i = 0; i < n; i++) add(T(i), T(i + 1), 'top');
      for (let i = 0; i <= n; i++) add(i, T(i), 'vert');
      for (let i = 0; i < n; i++) {
        const left = i < n / 2;
        if (type === 'pratt') { if (left) add(T(i), i + 1, 'diag'); else add(T(i + 1), i, 'diag'); }
        else { if (left) add(i, T(i + 1), 'diag'); else add(i + 1, T(i), 'diag'); }
      }
    }
    return { nodes: nodes, mem: mem, n: n, p: p, h: h, type: type, L: n * p };
  }
  // method of joints, all joints at once: loads is an array of downward point loads per node (kips); returns {F: [...] tension positive, RA, RB} or null
  function s7TrussSolve(tr, loads) {
    const nn = tr.nodes.length, m = tr.mem.length, N = m + 3;
    if (2 * nn !== N) return null;
    const A = [], b = [];
    for (let k = 0; k < 2 * nn; k++) { A.push(new Array(N).fill(0)); b.push(0); }
    tr.mem.forEach(function (e, j) {
      const pa = tr.nodes[e.a], pb = tr.nodes[e.b], L = Math.hypot(pb.x - pa.x, pb.y - pa.y), cx = (pb.x - pa.x) / L, cy = (pb.y - pa.y) / L;
      A[2 * e.a][j] += cx; A[2 * e.a + 1][j] += cy; A[2 * e.b][j] -= cx; A[2 * e.b + 1][j] -= cy;
    });
    A[0][m] = 1; A[1][m + 1] = 1; A[2 * tr.n + 1][m + 2] = 1;
    loads.forEach(function (P, k) { b[2 * k + 1] = P || 0; });
    for (let c = 0; c < N; c++) {
      let q = c;
      for (let i = c + 1; i < N; i++) if (Math.abs(A[i][c]) > Math.abs(A[q][c])) q = i;
      if (Math.abs(A[q][c]) < 1e-10) return null;
      const t = A[c]; A[c] = A[q]; A[q] = t; const tb2 = b[c]; b[c] = b[q]; b[q] = tb2;
      for (let i = 0; i < N; i++) if (i !== c && A[i][c] !== 0) { const f = A[i][c] / A[c][c]; for (let k = c; k < N; k++) A[i][k] -= f * A[c][k]; b[i] -= f * b[c]; }
    }
    const x = b.map(function (v, i) { return v / A[i][i]; });
    return { F: x.slice(0, m).map(function (v) { return Math.abs(v) < 1e-9 ? 0 : v; }), RA: x[m + 1], RB: x[m + 2] };
  }
  // members that carry no force by inspection of unloaded joints (two non-collinear members, or three with two collinear); supports are skipped
  function s7ZeroInspect(tr, loads) {
    const zero = new Set(), nn = tr.nodes.length;
    zero.at = {};
    let changed = true;
    const dir = function (e, k) { const o = tr.nodes[e.a === k ? e.b : e.a], c = tr.nodes[k], L = Math.hypot(o.x - c.x, o.y - c.y); return [(o.x - c.x) / L, (o.y - c.y) / L]; };
    while (changed) {
      changed = false;
      for (let k = 0; k < nn; k++) {
        if (loads[k] || k === 0 || k === tr.n) continue;
        const ms = [];
        tr.mem.forEach(function (e, j) { if ((e.a === k || e.b === k) && !zero.has(j)) ms.push(j); });
        if (ms.length === 2) {
          const u = dir(tr.mem[ms[0]], k), v = dir(tr.mem[ms[1]], k);
          if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 1e-9) { zero.add(ms[0]); zero.add(ms[1]); zero.at[ms[0]] = [k, 2]; zero.at[ms[1]] = [k, 2]; changed = true; }
        } else if (ms.length === 3) {
          for (let a = 0; a < 3; a++) {
            const o = ms.filter(function (_, i) { return i !== a; }), u = dir(tr.mem[o[0]], k), v = dir(tr.mem[o[1]], k);
            if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-9 && u[0] * v[0] + u[1] * v[1] < 0) { zero.add(ms[a]); zero.at[ms[a]] = [k, 3]; changed = true; }
          }
        }
      }
    }
    return zero;
  }
  // the three members crossed by a vertical cut at x = xc (null if not three)
  function s7TrussCut(tr, xc) {
    const o = { top: null, bot: null, diag: null };
    tr.mem.forEach(function (e, j) {
      const a = tr.nodes[e.a], b = tr.nodes[e.b];
      if (e.kind === 'vert') return;
      if (Math.min(a.x, b.x) < xc && Math.max(a.x, b.x) > xc) o[e.kind] = j;
    });
    return o.top == null || o.bot == null || o.diag == null ? null : o;
  }
  function s7TrussWords(tr) {
    const L = tr.nodes.slice(0, tr.n + 1).map(function (q) { return q.nm; });
    const top = tr.nodes.slice(tr.n + 1).map(function (q) { return q.nm; });
    const kindTxt = tr.type === 'pratt' ? 'a Pratt truss: a vertical at every joint, and diagonals that slope down toward midspan' : tr.type === 'howe' ? 'a Howe truss: a vertical at every joint, and diagonals that slope up toward midspan' : 'a Warren truss: no verticals, and diagonals that alternate in direction between the chords';
    return 'The truss is ' + kindTxt + '. It has ' + tr.n + ' panels of ' + tr.p + ' ft and is ' + tr.h + ' ft deep. The bottom joints, left to right, are ' + L.join(', ') + ' and the top joints are ' + top.join(', ') + ' (also left to right). It is supported by a pin at A and a roller at ' + L[tr.n] + '.';
  }
  function s7LoadList(tr, loads) {
    const parts = [];
    loads.forEach(function (P, k) { if (P) parts.push(tr.nodes[k].nm + ' (' + P + ' kips)'); });
    return parts.join(', ');
  }
  // the drawing; hot = members are clickable polygons with the ids of tr.mem
  function s7TrussFig(tr, loads, hot) {
    const s = Math.min(500 / tr.L, 190 / tr.h), X0 = 70, yt = 84, yb = yt + tr.h * s;
    const px = function (k) { return s7r(X0 + tr.nodes[k].x * s); }, py = function (k) { return s7r(tr.nodes[k].y === 0 ? yb : yt); };
    const d = dw(640, Math.round(yb + 134), (hot ? 'Truss: members are clickable bars' : 'Truss with joint loads') + ' (not to scale)');
    const dirAt = function (e, k) { const o = e.a === k ? e.b : e.a, dx = px(o) - px(k), dy = py(o) - py(k), L = Math.hypot(dx, dy); return [dx / L, dy / L]; };
    if (hot) tr.mem.forEach(function (e) { d.shapes.push(sLine(px(e.a), py(e.a), px(e.b), py(e.b), { weight: 3 })); });
    tr.mem.forEach(function (e) {
      if (!hot) { d.shapes.push(sLine(px(e.a), py(e.a), px(e.b), py(e.b), { weight: 3 })); return; }
      const trimFor = function (k) {
        const here = dirAt(e, k); let mn = Math.PI;
        tr.mem.forEach(function (f) { if (f !== e && (f.a === k || f.b === k)) { const o = dirAt(f, k), c = Math.abs(here[0] * o[0] + here[1] * o[1]); mn = Math.min(mn, Math.acos(Math.min(1, c)) ); } });
        const ang = Math.min(mn, Math.PI - mn);
        return Math.max(13, 19 / Math.max(0.35, Math.sin(Math.max(ang, 0.35))));
      };
      const len = Math.hypot(px(e.b) - px(e.a), py(e.b) - py(e.a));
      let t1 = trimFor(e.a), t2 = trimFor(e.b); const cap = 0.3 * len; t1 = Math.min(t1, cap); t2 = Math.min(t2, cap);
      const ux = (px(e.b) - px(e.a)) / len, uy = (py(e.b) - py(e.a)) / len;
      const ax = px(e.a) + ux * t1, ay = py(e.a) + uy * t1, bx = px(e.b) - ux * t2, by = py(e.b) - uy * t2;
      d.shapes.push(s7Mem(e.id, ax, ay, bx, by, 17, 0, { weight: 1 }));
    });
    tr.nodes.forEach(function (q, k) {
      d.shapes.push(sCircle(null, px(k), py(k), 4, { fill: 'white', weight: 2 }));
      const top = q.y > 0;
      if (k === 0) d.shapes.push(sText(px(k) - 20, py(k) + 22, q.nm, { anchor: 'end', size: 14 }));
      else if (k === tr.n) d.shapes.push(sText(px(k) + 20, py(k) + 22, q.nm, { anchor: 'start', size: 14 }));
      else d.shapes.push(sText(px(k) - 8, top ? py(k) - 12 : py(k) + 22, q.nm, { anchor: 'end', size: 14 }));
    });
    loads.forEach(function (P, k) {
      if (!P) return;
      const top = tr.nodes[k].y > 0, x = px(k);
      if (top) d.shapes.push(sArrow(x, yt - 52, x, yt - 6, { weight: 3 }), sText(x, yt - 62, P + ' kips', { anchor: 'middle', size: 14 }));
      else d.shapes.push(sArrow(x, yb + 6, x, yb + 52, { weight: 3 }), sText(x, yb + 66, P + ' kips', { anchor: 'middle', size: 14 }));
    });
    // downward loads on the bottom chord are drawn as arrows pointing down from the joint
    s7Support(d, px(0), yb, 'pin', null); s7Support(d, px(tr.n), yb, 'roller', null);
    d.shapes.push(sDim(px(0), yb + 108, px(tr.n), yb + 108, s7Ft(tr.L) + ' = ' + tr.n + ' panels of ' + s7Ft(tr.p), 0));
    d.shapes.push(sDim(s7r(X0 + tr.L * s + 40), yt, s7r(X0 + tr.L * s + 40), yb, s7Ft(tr.h), 0));
    return d;
  }

  G['C7-04'] = function (r) {
    const kind = r.pick(['sec-member', 'sec-member', 'joint', 'truss-table', 'hot-zero', 'hot-zero', 'mc-chord', 'mc-chord']);
    const site = r.pick(s7Sites);
    const type = r.pick(kind === 'joint' ? ['warren'] : ['pratt', 'howe', 'warren']);
    const n = type === 'warren' ? r.pick([4, 5, 6]) : r.pick([4, 6]), p = r.pick([8, 10, 12]), h = r.pick([8, 10, 12]);
    const tr = s7TrussBuild(type, n, p, h), nn = tr.nodes.length;
    const loads = new Array(nn).fill(0);
    const topSide = r.rand() < 0.5;
    const cand = [];
    tr.nodes.forEach(function (q, k) { if (k === 0 || k === n) return; if (topSide ? q.y > 0 : q.y === 0) cand.push(k); });
    if (type !== 'warren' && topSide) { /* interior top joints only */ const c2 = cand.filter(function (k) { return k !== n + 1 && k !== 2 * n + 1; }); cand.length = 0; c2.forEach(function (k) { cand.push(k); }); }
    const symmetric = kind === 'mc-chord' || kind === 'truss-table';
    if (kind === 'hot-zero') {
      const take = r.shuffle(cand).slice(0, r.int(2, Math.max(2, cand.length - 1)));
      take.forEach(function (k) { loads[k] = r.step(4, 16, 2); });
    } else if (symmetric) { const P = r.step(4, 16, 2); cand.forEach(function (k) { loads[k] = P; }); }
    else cand.forEach(function (k) { loads[k] = r.step(4, 16, 2); });
    if (loads.filter(function (v) { return v; }).length < 2) again();
    const sol = s7TrussSolve(tr, loads);
    if (!sol) again();
    const F = sol.F, mids = function (j) { return tr.mem[j]; };
    const Pxs = []; loads.forEach(function (P, k) { if (P) Pxs.push([tr.nodes[k].x, P]); });
    const Mx = function (x) { return sol.RA * x - s7Sum(Pxs.filter(function (q) { return q[0] < x; }).map(function (q) { return q[1] * (x - q[0]); })); };
    const nm = function (j) { return tr.mem[j].id.replace('mem-', ''); };
    const desc = 'A roof truss at the ' + site + ' carries downward joint loads of ' + s7LoadList(tr, loads) + '. ' + s7TrussWords(tr) + ' ';
    const fg = s7TrussFig(tr, loads, false);
    const lbl = { top: 'top chord', bot: 'bottom chord', diag: 'diagonal' };
    if (kind === 'sec-member' || kind === 'mc-chord') {
      const k = kind === 'mc-chord' ? r.int(1, n - 1) : r.int(1, n - 1);
      const xc = type === 'warren' ? k * p + 0.25 * p : (k - 1 + 0.5) * p + (kind === 'mc-chord' ? 0 : 0);
      const cut = s7TrussCut(tr, type === 'warren' ? xc : (k - 1 + 0.5) * p + 0);
      if (!cut) again();
      const which = kind === 'mc-chord' ? 'top' : r.pick(['top', 'bot', 'diag', 'diag']);
      const j = cut[which], dj = tr.mem[cut.diag];
      const da = tr.nodes[dj.a], db = tr.nodes[dj.b], lowJ = da.y === 0 ? da : db, hiJ = da.y === 0 ? db : da;
      const xcut = type === 'warren' ? xc : (k - 1 + 0.5) * p;
      const V = sol.RA - s7Sum(Pxs.filter(function (q) { return q[0] < xcut; }).map(function (q) { return q[1]; }));
      const phi = Math.atan2(h, Math.abs(db.x - da.x)), left = da.x < db.x ? da : db, sgn = left.y === 0 ? 1 : -1;
      const hand = which === 'top' ? -Mx(lowJ.x) / h : which === 'bot' ? Mx(hiJ.x) / h : -V / (sgn * Math.sin(phi));
      if (Math.abs(hand - F[j]) > 1e-6) throw new Error('truss hand check ' + type + ' ' + which);
      if (Math.abs(F[j]) < 0.5) again();
      const cutTxt = 'Cut the truss with a vertical section through the panel that contains member ' + nm(j) + ', crossing the top chord ' + nm(cut.top) + ', the diagonal ' + nm(cut.diag) + ' and the bottom chord ' + nm(cut.bot) + '.';
      const method = which === 'diag' ? 'Shear in the panel: $V = R_A - \\sum P = ' + fx(sol.RA, 2) + ' - ' + fx(sol.RA - V, 2) + ' = ' + fx(V, 2) + '$ kips. The diagonal makes an angle $\\phi$ with the horizontal, $\\tan\\phi = ' + h + '/' + fx(Math.abs(db.x - da.x), 1) + '$, so $\\sin\\phi = ' + fx(Math.sin(phi), 4) + '$; ' + (sgn > 0 ? 'its left end is at the bottom, so it rises to the right and $F\\sin\\phi$ acts upward on the left piece' : 'its left end is at the top, so it falls to the right and $F\\sin\\phi$ acts downward on the left piece') + '. $\\sum F_y = 0$ gives $F = ' + fx(-V / (sgn * Math.sin(phi)), 2) + '$ kips.'
        : which === 'top' ? 'Take moments about joint ' + lowJ.nm + ', where the diagonal meets the bottom chord, so that only the top chord has a moment arm ($' + h + '$ ft): the bending moment of the loads at that joint is $M = R_A x - \\sum P d = ' + fx(Mx(lowJ.x), 2) + '$ kip-ft, so $F = -M/h = ' + fx(F[j], 2) + '$ kips.'
        : 'Take moments about joint ' + hiJ.nm + ', where the diagonal meets the top chord, so that only the bottom chord has a moment arm ($' + h + '$ ft): the bending moment of the loads at that joint is $M = R_A x - \\sum P d = ' + fx(Mx(hiJ.x), 2) + '$ kip-ft, so $F = M/h = ' + fx(F[j], 2) + '$ kips.';
      const ra = 'The reaction at A is $R_A = ' + fx(sol.RA, 2) + '$ kips (moments about the roller). ';
      if (kind === 'sec-member') return s7Num({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of sections, find the force in member ' + nm(j) + ' (the ' + lbl[which] + ' of one panel), in kips, ' + s7Say(1, 'kip') + ', with tension positive and compression negative.',
        v: F[j], d: 1, mult: 1, unit: 'kips',
        hints: ['Find the reactions first, then cut the truss through three members including the one you want, and keep the left piece.', which === 'diag' ? 'A vertical cut leaves one vertical force equation, $\\sum F_y = 0$, in which the two chords do not appear.' : 'Take moments about the joint where the other two cut members meet: only the member you want has a moment arm.'],
        why: ra + cutTxt + ' ' + method + ' Check: tension is positive, ' + (F[j] < 0 ? 'so the negative sign means compression.' : 'so the positive sign means tension.'),
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(j) },
      });
      // mc-chord: the top chord of the panel; errors
      const Mj = Mx(lowJ.x), Mmid = Math.max.apply(null, tr.nodes.slice(0, n + 1).map(function (q) { return Mx(q.x); })), Ld = Math.hypot(Math.abs(db.x - da.x), h);
      const vals = [-Mj / h, Mj / h, -Mmid / h, -Mj / Ld];
      return s7Mc(r, {
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of sections, what is the force in top chord member ' + nm(cut.top) + '? Tension is positive and compression is negative.',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Cut through the panel with this top chord and take moments about the bottom joint where the diagonal meets the bottom chord.', 'The moment arm of the top chord about that joint is the truss depth, and a top chord under downward loads is pushed.'],
        why: ra + 'Cutting through members ' + nm(cut.top) + ', ' + nm(cut.diag) + ' and ' + nm(cut.bot) + ' and taking moments about joint ' + lowJ.nm + ': $M = ' + fx(Mj, 2) + '$ kip-ft there, so $F = -M/h = ' + fx(vals[0], 1) + '$ kips (compression). ' + fx(vals[1], 1) +
          ' kips has the right size but the wrong sense (a top chord of a simply supported truss is in compression); ' + fx(vals[2], 1) + ' kips uses the largest moment in the truss (' + fx(Mmid, 1) + ' kip-ft) instead of the moment at joint ' + lowJ.nm + '; ' + fx(vals[3], 1) + ' kips divides by the diagonal\u2019s length instead of the depth of the truss.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(cut.top) },
      });
    }
    if (kind === 'joint') {
      const askDiag = r.rand() < 0.5, j = tr.mem.findIndex(function (e) { return askDiag ? (e.a === 0 && e.kind === 'diag') : (e.a === 0 && e.kind === 'bot'); });
      const jd = tr.mem.findIndex(function (e) { return e.a === 0 && e.kind === 'diag'; }), jb = tr.mem.findIndex(function (e) { return e.a === 0 && e.kind === 'bot'; });
      const th = Math.atan2(h, p / 2), hand = askDiag ? -sol.RA / Math.sin(th) : sol.RA / Math.tan(th);
      if (Math.abs(hand - F[j]) > 1e-6) throw new Error('joint hand check');
      return s7Num({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Using the method of joints at the pin support A, find the force in member ' + nm(j) + ' (the ' + (askDiag ? 'end diagonal' : 'first bottom chord member') + '), in kips, ' + s7Say(1, 'kip') + ', with tension positive and compression negative.',
        v: F[j], d: 1, mult: 1, unit: 'kips',
        hints: ['Find the vertical reaction at A first, by taking moments about the roller.', 'At joint A the unknowns are the end diagonal and the first bottom chord member: the vertical reaction must be balanced by the vertical component of the diagonal, and the horizontal component of the diagonal by the chord.'],
        why: 'Moments about the roller give $R_A = ' + fx(sol.RA, 2) + '$ kips. The end diagonal rises ' + h + ' ft in ' + fx(p / 2, 1) + ' ft, so $\\sin\\theta = ' + fx(Math.sin(th), 4) + '$ and $\\cos\\theta = ' + fx(Math.cos(th), 4) + '$. Joint A, $\\sum F_y = 0$: $R_A + F_{' + nm(jd) + '}\\sin\\theta = 0$, so $F_{' + nm(jd) + '} = ' + fx(-sol.RA / Math.sin(th), 2) + '$ kips (compression). $\\sum F_x = 0$: $F_{' + nm(jb) + '} + F_{' + nm(jd) + '}\\cos\\theta = 0$, so $F_{' + nm(jb) + '} = ' + fx(sol.RA / Math.tan(th), 2) + '$ kips (tension). Asked: ' + nm(j) + ' $= ' + fx(F[j], 2) + '$ kips.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, member: nm(j) },
      });
    }
    if (kind === 'truss-table') {
      const idx = r.shuffle(tr.mem.map(function (_, i) { return i; }).filter(function (i) { return Math.abs(F[i]) >= 0.5; })).slice(0, 5);
      if (idx.length < 5) again();
      idx.sort(function (a, b) { return a - b; });
      const rows = idx.map(function (j) { return ['Member ' + nm(j) + ' (' + (tr.mem[j].kind === 'vert' ? 'vertical' : lbl[tr.mem[j].kind]) + ')', s7B(F[j], 1, 1)]; });
      return s7Tb({
        prompt: desc + fig(fg) + 'The figure shows the truss with its joint loads. Fill in the force in each member listed, in kips, with tension positive and compression negative. Round each entry ' + s7Say(1, 'kip') + '.',
        header: ['Member', 'Force (kips)'], rows: rows,
        hints: ['Start with the reactions, then work joint by joint from the support, or cut a section through the panel of the member you want.', 'Check the signs: the chords of a simply supported truss under downward loads are in compression on top and in tension at the bottom.'],
        why: 'Reactions: $R_A = ' + fx(sol.RA, 2) + '$ and $R_B = ' + fx(sol.RB, 2) + '$ kips. Working joint by joint from the pin (each joint needs $\\sum F_x = 0$ and $\\sum F_y = 0$), or cutting sections, gives ' + idx.map(function (j) { return nm(j) + ' $= ' + fx(F[j], 1) + '$'; }).join(', ') + ' kips; a negative value is compression.',
        meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads, members: idx.map(nm) },
      });
    }
    // hot-zero
    const zi = s7ZeroInspect(tr, loads), truth = [];
    F.forEach(function (v, j) { if (v === 0) truth.push(j); });
    if (!truth.length || truth.length !== zi.size || truth.some(function (j) { return !zi.has(j); })) again();
    const dh = s7TrussFig(tr, loads, true);
    return hot({
      prompt: desc + 'The figure draws each member as a bar that you can click. Under these loads, click a member that carries no force (a zero-force member).',
      drawing: dh, answer: truth.map(function (j) { return tr.mem[j].id; }),
      hints: ['Look for an unloaded joint where only two members meet that are not in line, or where three meet and two of them are collinear.', 'The member that is not in line with the other two at such a joint carries nothing, because nothing else can balance it.'],
      why: 'Joint-by-joint inspection: ' + truth.map(function (j) { const at = zi.at[j] || [0, 2], k = at[0]; return nm(j) + ' is zero-force: joint ' + tr.nodes[k].nm + ' is unloaded and ' + (at[1] === 2 ? 'only two members that are not in line meet there, so neither can balance the other' : 'three members meet there, two of them in line, so the third cannot be balanced by anything') + ''; }).join('; ') + '. (At a joint, members already shown to carry nothing are left out when counting.) A zero-force member carries nothing under these loads but still braces the truss under other loadings.',
      meta: { kind: kind, type: type, n: n, p: p, h: h, loads: loads },
    });
  };

  // =================== C7-05 Shear and moment diagrams ===================
  const s7Dec = function (v, d) { return fx(v, d).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1'); };

  G['C7-05'] = function (r) {
    const kind = r.pick(['mmax', 'zero-shear', 'vm-table', 'hot-segment', 'hot-segment', 'mc-mmax', 'mc-mmax', 'neg-moment']);
    const site = r.pick(s7Sites);
    const L = r.step(16, 36, 2); let w = r.step(0.4, 1.6, 0.2);
    const simple = function (a, P) { const loads = [['w', 0, L, w], ['P', a, P]]; return { loads: loads, b: beam(L, loads, [0, L]) }; };
    const figOf = function (loads, sup, extra) {
      return s7BeamFig({ L: L, sup: sup || [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with its loads (loads not to scale)' });
    };
    if (kind === 'mmax' || kind === 'zero-shear' || kind === 'mc-mmax') {
      let a = r.step(4, L - 4, 2), P = r.step(6, 24, 2);
      if (kind === 'mc-mmax') {
        for (let t = 0; t < 40; t++) {
          const bb = simple(a, P).b;
          if (Math.abs(a - L / 2) >= 4 && spread([bb.maxM, w * L * L / 8 + P * L / 4, bb.M(L / 2), bb.M(a)], 0.04)) break;
          a = r.step(4, L - 4, 2); P = r.step(10, 28, 2); w = r.step(0.4, 1.0, 0.2);
        }
      }
      if (Math.abs(a - L / 2) < 4) again();
      const s = simple(a, P), b = s.b, RA = b.reactions.A, RB = b.reactions.B, Vl = RA - w * a, Vr = Vl - P;
      const x0 = Vl < 0 ? RA / w : Vr > 0 ? a + Vr / w : a, Mx = b.maxM;
      if (Math.abs(b.atMax - x0) > 1e-6) throw new Error('C7-05 zero shear check');
      const desc = 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between a pin at A and a roller at B. It carries a uniform load of ' + w + ' kip/ft over the whole span and ' + s7A(P) + ' ' + P + '-kip point load ' + a + ' ft from A (the beam\u2019s weight is included).';
      const steps = 'The reactions are $R_A = ' + fx(RA, 2) + '$ and $R_B = ' + fx(RB, 2) + '$ kips. Just left of the point load the shear is $R_A - w a = ' + fx(Vl, 2) + '$ kips and just right of it $' + fx(Vr, 2) + '$ kips. ' +
        (Vl < 0 ? 'The shear is already negative at the load, so it crossed zero in the smooth stretch to its left, where $V = R_A - w x = 0$ gives $x = R_A/w = ' + fx(x0, 2) + '$ ft.' : Vr > 0 ? 'The shear is still positive after the load, so it crosses zero to its right: $x = a + V_{right}/w = ' + fx(x0, 2) + '$ ft.' : 'The shear changes sign at the point load itself, so the maximum moment is under the load, $x = ' + a + '$ ft.');
      const mTxt = '$M_{max} = R_A x - w x^2/2' + (x0 > a ? ' - P(x - a)' : '') + ' = ' + fx(Mx, 1) + '$ kip-ft.';
      if (kind === 'zero-shear') {
        if (!(Vl < 0 || Vr > 0)) again();
        return s7Num({
          prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. Find the distance from A to the point where the shear is zero, in feet, ' + s7Say(2, 'ft') + '.',
          v: x0, d: 2, mult: 1, unit: 'ft',
          hints: ['Find $R_A$ first, then follow the shear diagram from A: it starts at $R_A$, falls by $w$ per foot and drops by $P$ at the point load.', 'Decide whether the shear crosses zero before or after the point load, then solve $V = 0$ in that stretch.'],
          why: steps, meta: { kind: kind, L: L, w: w, a: a, P: P },
        });
      }
      if (kind === 'mmax') return s7Num({
        prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. Find the largest bending moment in the beam, in kip-ft, ' + s7Say(1, 'kip-ft') + '.',
        v: Mx, d: 1, unit: 'kip-ft',
        hints: ['The largest moment is where the shear changes sign; find the reactions, then follow the shear diagram from the left support.', 'Compute the moment at that point from the reaction and the loads to its left (the moment is the area under the shear diagram).'],
        why: steps + ' ' + mTxt, meta: { kind: kind, L: L, w: w, a: a, P: P },
      });
      const e1 = w * L * L / 8 + P * L / 4, e2 = b.M(L / 2), e3 = b.M(a);
      return s7Mc(r, {
        prompt: desc + fig(figOf(s.loads)) + 'The figure shows the beam with its loads. What is the largest bending moment in the beam?',
        vals: [Mx, e1, e2, e3], d: 1, fmt: function (v) { return fx(v, 1) + ' kip-ft'; },
        hints: ['The largest moment is where the shear passes through zero, which is not necessarily at midspan or under the load.', 'Find the reactions, locate the zero of the shear diagram, and take the moment there.'],
        why: steps + ' ' + mTxt + ' ' + fx(e1, 1) + ' kip-ft adds $wL^2/8$ and $PL/4$, but $PL/4$ holds only for a load at midspan and the two maxima do not occur at the same point; ' + fx(e2, 1) + ' kip-ft is the moment at midspan, which is not where the shear is zero; ' +
          fx(e3, 1) + ' kip-ft is the moment under the point load, where the shear jumps but does not change sign.',
        meta: { kind: kind, L: L, w: w, a: a, P: P },
      });
    }
    if (kind === 'vm-table') {
      const a = r.step(4, L - 4, 2), P = r.step(6, 24, 2), s = simple(a, P), b = s.b;
      const xs = [];
      [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34].forEach(function (x) { if (x < L && x !== a) xs.push(x); });
      const pick = r.shuffle(xs).slice(0, 4).sort(function (p, q) { return p - q; });
      if (pick.length < 4) again();
      const rows = pick.map(function (x) { return [x + ' ft', s7B(b.V(x), 1, 1), s7B(b.M(x), 1, 1)]; });
      return s7Tb({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft between a pin at A and a roller at B. It carries a uniform load of ' + w + ' kip/ft over the whole span and ' + s7A(P) + ' ' + P + '-kip point load ' + a + ' ft from A (beam weight included).' + fig(figOf(s.loads)) +
          'The figure shows the beam with its loads. Fill in the shear (upward force on the left piece positive) and the bending moment (sagging positive) at each section, measured from A. Round each entry ' + s7Say(1) + '.',
        header: ['Section at', 'Shear V (kips)', 'Moment M (kip-ft)'], rows: rows,
        hints: ['Find the reactions, then cut the beam at each section and keep the left piece.', 'The shear is $R_A$ minus the loads to the left of the cut; the moment is $R_A x$ minus the moment of those loads about the cut.'],
        why: 'Reactions: $R_A = ' + fx(b.reactions.A, 2) + '$ and $R_B = ' + fx(b.reactions.B, 2) + '$ kips. ' + pick.map(function (x) { return (x === pick[0] ? 'At ' : 'at ') + x + ' ft: $V = ' + fx(b.reactions.A, 2) + ' - ' + w + '(' + x + ')' + (x > a ? ' - ' + P : '') + ' = ' + fx(b.V(x), 1) + '$ kips and $M = ' + fx(b.reactions.A, 2) + '(' + x + ') - ' + w + '(' + x + ')^2/2' + (x > a ? ' - ' + P + '(' + (x - a) + ')' : '') + ' = ' + fx(b.M(x), 1) + '$ kip-ft'; }).join('; ') + '.',
        meta: { kind: kind, L: L, w: w, a: a, P: P, xs: pick },
      });
    }
    if (kind === 'hot-segment') {
      const m = r.pick([6, 8]), seg = L / m, loads = [], np = r.int(1, 2);
      const partial = r.rand() < 0.5, xa = partial ? r.step(0, L / 2, 2) : 0, xb = partial ? r.step(xa + 6, L, 2) : L;
      loads.push(['w', xa, xb, w]);
      for (let k = 0; k < np; k++) { const a = r.step(2, L - 2, 2); if (loads.some(function (l) { return l[0] === 'P' && l[1] === a; })) again(); loads.push(['P', a, r.step(6, 24, 2)]); }
      const b = beam(L, loads, [0, L]), x0 = b.atMax, idx = Math.floor(x0 / seg + 1e-9), fr = x0 / seg - idx;
      if (b.reactions.A < 1 || b.reactions.B < 1 || fr < 0.18 || fr > 0.82) again();
      const d = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin' }, { x: L, t: 'roller' }], loads: s7LoadLabs(loads), dims: false, title: 'Beam divided into ' + m + ' equal segments (loads not to scale)' });
      const X0 = 70, sc = 500 / L, y = 164;
      for (let i = 0; i < m; i++) {
        d.shapes.push(sZone('seg-' + 'ABCDEFGH'[i], s7r(X0 + i * seg * sc), y - 24, s7r(seg * sc), 104, {}));
        d.shapes.push(sText(s7r(X0 + (i + 0.5) * seg * sc), y + 68, 'ABCDEFGH'[i], { anchor: 'middle' }));
        if (i > 0) d.shapes.push(sLine(s7r(X0 + i * seg * sc), y - 24, s7r(X0 + i * seg * sc), y + 80, { weight: 1, dash: true }));
      }
      d.shapes.push(sDim(X0, y + 108, X0 + 500, y + 108, s7Ft(L) + ' (' + m + ' segments of ' + s7Ft(seg) + ')', 0));
      return hot({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft between a pin at the left end and a roller at the right end. It carries ' + s7LoadWords(loads, L) + ' (beam weight included). For the drawing, the beam is divided into ' + m + ' equal segments lettered from the left. Click the segment in which the largest bending moment occurs.',
        drawing: d, answer: ['seg-' + 'ABCDEFGH'[idx]],
        hints: ['The bending moment is largest where the shear changes sign.', 'Find the reactions, follow the shear from the left support to its zero crossing, and see which segment contains that point.'],
        why: 'The reactions are $R_A = ' + fx(b.reactions.A, 2) + '$ and $R_B = ' + fx(b.reactions.B, 2) + '$ kips. The shear changes sign at ' + fx(x0, 2) + ' ft from the left end, where the moment is ' + fx(b.maxM, 1) + ' kip-ft. Each segment is ' + fx(seg, 2) + ' ft long, so that point lies in segment ' + 'ABCDEFGH'[idx] + ' (from ' + fx(idx * seg, 2) + ' ft to ' + fx((idx + 1) * seg, 2) + ' ft).',
        meta: { kind: kind, L: L, loads: loads, m: m },
      });
    }
    // neg-moment: an overhanging beam
    const bsp = r.step(14, 26, 2), c = r.step(4, 10, 2), LL = bsp + c, P = r.step(4, 20, 2), loads = [['w', 0, LL, w], ['P', LL, P]];
    const b = beam(LL, loads, [0, bsp]), askSup = r.rand() < 0.5, xq = askSup ? bsp : bsp / 2, Mv = b.M(xq);
    if (Math.abs(Mv) < 3) again();
    const d = s7BeamFig({ L: LL, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: bsp, t: 'roller', lab: 'B' }], loads: s7LoadLabs(loads), title: 'Beam with an overhang (loads not to scale)' });
    return s7Num({
      prompt: 'A steel beam at the ' + site + ' is supported by a pin at A and a roller at B, ' + bsp + ' ft from A, and overhangs B by ' + c + ' ft to carry a canopy. It carries a uniform load of ' + w + ' kip/ft over its whole ' + LL + ' ft length and ' + s7A(P) + ' ' + P + '-kip point load at the free end (beam weight included).' + fig(d) +
        'The figure shows the beam with its support and loads. Find the bending moment ' + (askSup ? 'at B' : 'at the midpoint of the span between A and B') + ', in kip-ft, ' + s7Say(1, 'kip-ft') + ', with sagging moment positive and hogging moment negative.',
      v: Mv, d: 1, unit: 'kip-ft',
      hints: askSup ? ['Cut the beam just right of B and keep the overhang: that free piece carries only its own loads, so you do not need any reaction.', 'The overhang\u2019s loads push it down, so it bends the beam over B with the tension on the top: the moment is hogging, negative.']
        : ['Find the reactions first, then cut the beam at the midpoint of span AB and keep the left piece.', 'The moment is $R_A x - w x^2/2$ with $x$ measured from A; the sign tells whether the span sags or hogs there.'],
      why: askSup ? 'Take the free piece to the right of B: its loads are $w c = ' + fx(w * c, 2) + '$ kips acting ' + fx(c / 2, 1) + ' ft from B and the ' + P + '-kip load ' + c + ' ft from B. $M_B = -[' + w + '(' + c + ')(' + fx(c / 2, 1) + ') + ' + P + '(' + c + ')] = ' + fx(Mv, 1) + '$ kip-ft (hogging).'
        : 'Moments about B for the reactions: $R_A = ' + fx(b.reactions.A, 2) + '$ kips. At $x = ' + fx(xq, 1) + '$ ft: $M = R_A x - w x^2/2 = ' + fx(b.reactions.A, 2) + '(' + fx(xq, 1) + ') - ' + w + '(' + fx(xq, 1) + ')^2/2 = ' + fx(Mv, 1) + '$ kip-ft (' + (Mv >= 0 ? 'sagging' : 'hogging') + ').',
      meta: { kind: kind, bsp: bsp, c: c, w: w, P: P, ask: askSup ? 'B' : 'mid' },
    });
  };

  // =================== C7-06 Section properties ===================
  const s7T1 = function (v) { return Math.max(0.01, Math.floor(9.9 * Math.abs(v)) / 1000); };
  const S7SECNAME = { T: 'T-shaped', L: 'L-shaped', C: 'channel (web at the bottom)', I: 'built-up I-shaped' };
  // a shape made of rectangles {b, h, y0, x0} (inches); y0 is the height of the bottom edge above the base
  function s7SecMake(r, type) {
    let rects, p;
    if (type === 'T') {
      const bf = r.step(8, 16, 2), tf = r.pick([1.5, 2, 2.5, 3]), tw = r.pick([2, 3, 4]), D = r.step(8, 14, 1);
      p = { bf: bf, tf: tf, tw: tw, D: D, W: bf };
      rects = [{ b: tw, h: D - tf, y0: 0, x0: (bf - tw) / 2 }, { b: bf, h: tf, y0: D - tf, x0: 0 }];
    } else if (type === 'L') {
      const b = r.step(4, 8, 1), D = r.step(6, 10, 1), t = r.pick([0.5, 1, 1.5]);
      p = { b: b, t: t, D: D, W: b };
      rects = [{ b: t, h: D, y0: 0, x0: 0 }, { b: b - t, h: t, y0: 0, x0: t }];
    } else if (type === 'C') {
      const bw = r.step(8, 12, 2), tw = r.pick([1, 1.5, 2]), tf = r.pick([1.5, 2, 2.5]), D = r.step(8, 12, 1);
      p = { bw: bw, tw: tw, tf: tf, D: D, W: bw };
      rects = [{ b: bw, h: tw, y0: 0, x0: 0 }, { b: tf, h: D - tw, y0: tw, x0: 0 }, { b: tf, h: D - tw, y0: tw, x0: bw - tf }];
    } else {
      const b1 = r.pick([8, 10, 12]), t1 = r.pick([1, 1.5, 2]), tw = r.pick([1, 1.5, 2]), hw = r.step(8, 12, 1), b2 = r.pick([6, 8]), t2 = r.pick([1, 1.5]);
      if (b2 >= b1) again();
      p = { b1: b1, t1: t1, tw: tw, hw: hw, b2: b2, t2: t2, D: t1 + hw + t2, W: b1 };
      rects = [{ b: b1, h: t1, y0: 0, x0: 0 }, { b: tw, h: hw, y0: t1, x0: (b1 - tw) / 2 }, { b: b2, h: t2, y0: t1 + hw, x0: (b1 - b2) / 2 }];
    }
    return { type: type, p: p, rects: rects };
  }
  function s7SecWords(sh) {
    const p = sh.p, t = sh.type, n = function (x) { return fx(x, 3).replace(/\.?0+$/, ''); };
    if (t === 'T') return 'a T-shaped section with a flange ' + n(p.bf) + ' in. wide and ' + n(p.tf) + ' in. thick on top of a stem ' + n(p.tw) + ' in. wide, ' + n(p.D) + ' in. overall depth';
    if (t === 'L') return 'an L-shaped section (an angle) with a vertical leg ' + n(p.D) + ' in. tall and a horizontal leg ' + n(p.b) + ' in. long at the bottom, both legs ' + n(p.t) + ' in. thick';
    if (t === 'C') return 'a channel lying with its web at the bottom: the web is ' + n(p.bw) + ' in. wide and ' + n(p.tw) + ' in. thick, and two upright flanges ' + n(p.tf) + ' in. thick rise from its ends to an overall depth of ' + n(p.D) + ' in.';
    return 'a built-up I-shaped section: a bottom plate ' + n(p.b1) + ' in. wide and ' + n(p.t1) + ' in. thick, a web ' + n(p.tw) + ' in. thick and ' + n(p.hw) + ' in. high, and a top plate ' + n(p.b2) + ' in. wide and ' + n(p.t2) + ' in. thick, all centered on one vertical axis';
  }
  function s7SecProps(rects) {
    const A = s7Sum(rects.map(function (q) { return q.b * q.h; })), yb = s7Sum(rects.map(function (q) { return q.b * q.h * (q.y0 + q.h / 2); })) / A;
    const I = s7Sum(rects.map(function (q) { return q.b * Math.pow(q.h, 3) / 12 + q.b * q.h * Math.pow(q.y0 + q.h / 2 - yb, 2); }));
    const D = Math.max.apply(null, rects.map(function (q) { return q.y0 + q.h; }));
    return { A: A, yb: yb, I: I, D: D, St: I / (D - yb), Sb: I / yb };
  }
  function s7SecFig(sh, title) {
    const p = sh.p, s = Math.min(210 / p.D, 340 / p.W), X = function (x) { return s7r(180 + x * s); }, Y = function (y) { return s7r(56 + (p.D - y) * s); };
    const d = dw(640, Math.round(56 + p.D * s + 74), title || 'Cross section (not to scale)');
    sh.rects.forEach(function (q) { d.shapes.push(sRect(null, X(q.x0), Y(q.y0 + q.h), s7r(q.b * s), s7r(q.h * s), { fill: 'steel', weight: 2 })); });
    const hd = function (x1, x2, y, off, txt) { d.shapes.push(sDim(X(x1), off, X(x2), off, s7In(txt), 0)); };
    const vd = function (y1, y2, x, txt) { d.shapes.push(sDim(x, Y(y1), x, Y(y2), s7In(txt), 0)); };
    vd(0, p.D, X(0) - 44, p.D);
    if (sh.type === 'T') { hd(0, p.bf, 0, Y(p.D) - 22, p.bf); vd(p.D - p.tf, p.D, X(p.W) + 36, p.tf); hd((p.bf - p.tw) / 2, (p.bf + p.tw) / 2, 0, Y(0) + 28, p.tw); }
    else if (sh.type === 'L') { hd(0, p.b, 0, Y(0) + 28, p.b); hd(0, p.t, 0, Y(p.D) - 22, p.t); vd(0, p.t, X(p.W) + 36, p.t); }
    else if (sh.type === 'C') { hd(0, p.bw, 0, Y(0) + 28, p.bw); hd(0, p.tf, 0, Y(p.D) - 22, p.tf); vd(0, p.tw, X(p.W) + 36, p.tw); }
    else {
      hd(0, p.b1, 0, Y(0) + 28, p.b1); hd((p.b1 - p.b2) / 2, (p.b1 + p.b2) / 2, 0, Y(p.D) - 22, p.b2);
      vd(0, p.t1, X(p.W) + 36, p.t1); vd(p.t1, p.t1 + p.hw, X(p.W) + 36, p.hw); vd(p.t1 + p.hw, p.D, X(p.W) + 36, p.t2);
      d.shapes.push(sText(s7r(X((p.b1 - p.tw) / 2) - 8), Y(p.t1 + p.hw / 2), 'web ' + s7In(p.tw), { anchor: 'end', size: 13 }));
    }
    return d;
  }

  G['C7-06'] = function (r) {
    const kind = r.pick(['centroid', 'centroid', 'inertia-table', 'inertia-table', 'S', 'S', 'mc-flat', 'mc-flat']);
    const site = r.pick(s7Sites);
    if (kind === 'mc-flat') {
      const sz = r.pick([[1.5, 5.5], [1.5, 7.25], [1.5, 9.25], [1.5, 11.25], [3.5, 9.25], [3.5, 11.25], [2.5, 9.25]]), b = sz[0], h = sz[1], rt = h / b, askI = r.rand() < 0.5;
      const mem = r.pick(['floor joist', 'rafter', 'header', 'floor beam']);
      const d = dw(640, 240, 'Same member, on edge and laid flat (not to scale)'), s = Math.min(150 / h, 200 / b * 1.4, 14);
      d.shapes.push(sRect(null, 120, 40, s7r(b * s), s7r(h * s), { fill: 'wood', weight: 2 }), sText(130 + b * s, 40 + h * s / 2, 'On edge', { size: 14 }));
      d.shapes.push(sRect(null, 400, s7r(40 + h * s - b * s), s7r(h * s), s7r(b * s), { fill: 'wood', weight: 2 }), sText(400 + h * s / 2, s7r(40 + h * s + 20), 'Laid flat', { anchor: 'middle', size: 14 }));
      d.shapes.push(sDim(120, s7r(40 + h * s + 24), s7r(120 + b * s), s7r(40 + h * s + 24), s7In(b), 0));
      d.shapes.push(sDim(94, 40, 94, s7r(40 + h * s), s7In(h), 0));
      const vals = askI ? [rt * rt, rt, rt * rt * rt, 1 / (rt * rt)] : [rt, rt * rt, 1 / rt, 1];
      return s7Mc(r, {
        prompt: 'A ' + mem + ' at the ' + site + ' is a rectangular wood member ' + b + ' in. wide and ' + h + ' in. deep (actual dimensions). It can be installed on edge, with the ' + h + ' in. dimension vertical, or laid flat, with the ' + b + ' in. dimension vertical.' + fig(d) +
          'The figure shows the same member in both positions. How many times as large is the ' + (askI ? 'moment of inertia' : 'section modulus') + ' for bending on edge as for bending when laid flat?',
        vals: vals, d: 3, fmt: function (v) { return (v >= 10 ? fx(v, 0) : v >= 1 ? fx(v, 2) : fx(v, 3)) + ' times'; },
        hints: ['Write $I = bh^3/12$ and $S = bh^2/6$ for each position, where $h$ is the dimension measured in the direction of bending.', askI ? 'The ratio of the two moments of inertia is the ratio of the depths squared.' : 'The ratio of the two section moduli is the ratio of the depths.'],
        why: 'On edge the depth is ' + h + ' in. and flat it is ' + b + ' in., a depth ratio of $' + h + '/' + b + ' = ' + fx(rt, 3) + '$. ' + (askI ? 'Since $I = bh^3/12$ and the same $b \\cdot h$ pair is used, $I_{edge}/I_{flat} = (h/b)^2 = ' + fx(rt * rt, 2) + '$. ' + fx(rt, 2) + ' is the ratio for the section modulus, not the moment of inertia; ' + fx(rt * rt * rt, 1) + ' cubes the depth ratio without noticing that the width also changes; ' + fx(1 / (rt * rt), 3) + ' has the ratio upside down.'
          : 'Since $S = bh^2/6$, $S_{edge}/S_{flat} = h/b = ' + fx(rt, 2) + '$. ' + fx(rt * rt, 1) + ' is the ratio for the moment of inertia, not the section modulus; ' + fx(1 / rt, 3) + ' has the ratio upside down; 1 treats the two as equal because the area is the same.'),
        meta: { kind: kind, b: b, h: h, ask: askI ? 'I' : 'S' },
      });
    }
    const type = r.pick(kind === 'inertia-table' ? ['T', 'L', 'C', 'I'] : ['T', 'L', 'C', 'I']);
    const sh = s7SecMake(r, type), pr = s7SecProps(sh.rects), fg = s7SecFig(sh);
    const intro = 'A steel fabricator at the ' + site + ' builds ' + s7SecWords(sh) + '.' + fig(fg) + 'The figure shows the section with its dimensions. ';
    const rectsMeta = sh.rects.map(function (q) { return [q.b, q.h, q.y0]; });
    if (kind === 'centroid') return s7Num({
      prompt: intro + 'Find the distance from the bottom of the section to its centroid, in inches, ' + s7Say(2, 'in.') + '.',
      v: pr.yb, d: 2, unit: 'in.',
      hints: ['Break the shape into rectangles and measure the centroid of each from the bottom edge.', 'Use $\\bar y = \\sum A_i y_i / \\sum A_i$ with $y_i$ the height of each rectangle\u2019s own center above the bottom.'],
      why: sh.rects.map(function (q, k) { return 'Piece ' + (k + 1) + ': $A = ' + fx(q.b * q.h, 2) + '$ in.², $y = ' + fx(q.y0 + q.h / 2, 3).replace(/0+$/, '') + '$ in., $Ay = ' + fx(q.b * q.h * (q.y0 + q.h / 2), 2) + '$ in.³'; }).join('; ') + '. $\\bar y = ' + fx(pr.yb * pr.A, 2) + ' / ' + fx(pr.A, 2) + ' = ' + fx(pr.yb, 2) + '$ in. Check: it lies between the bottom (0) and the top (' + pr.D + ' in.).',
      meta: { kind: kind, rects: rectsMeta },
    });
    if (kind === 'S') {
      const top = r.rand() < 0.5, S = top ? pr.St : pr.Sb;
      return s7Num({
        prompt: intro + 'The section bends about its horizontal centroidal axis. Find the section modulus $S$ to the ' + (top ? 'top' : 'bottom') + ' fiber, in in.³, ' + s7Say(1, 'in.³') + '.',
        v: S, d: 1, mult: 1, unit: 'in.³',
        hints: ['Find the centroid, then the moment of inertia about it with the parallel-axis theorem: $I = \\sum (I_0 + A d^2)$.', 'The section modulus is $I/c$, where $c$ is the distance from the centroid to the fiber you want: the section is not symmetric, so top and bottom differ.'],
        why: '$\\bar y = ' + fx(pr.yb, 3) + '$ in. from the bottom, so $c_{top} = ' + fx(pr.D - pr.yb, 3) + '$ in. and $c_{bot} = ' + fx(pr.yb, 3) + '$ in. $I = \\sum (b h^3/12 + A d^2) = ' + fx(pr.I, 2) + '$ in.⁴. $S_{' + (top ? 'top' : 'bottom') + '} = I/c = ' + fx(pr.I, 2) + '/' + fx(top ? pr.D - pr.yb : pr.yb, 3) + ' = ' + fx(S, 2) + '$ in.³',
        meta: { kind: kind, rects: rectsMeta, side: top ? 'top' : 'bottom' },
      });
    }
    // inertia-table: at most three rectangles
    const yb2 = roundTo(pr.yb, 2), rows = [];
    let sA = 0, sAy = 0, sAd = 0, sI0 = 0;
    sh.rects.forEach(function (q, k) {
      const A = q.b * q.h, yc = q.y0 + q.h / 2, I0 = q.b * Math.pow(q.h, 3) / 12, dd = yc - yb2, Ad = A * dd * dd;
      sA += A; sAy += A * yc; sAd += Ad; sI0 += I0;
      const tt = function (v) { return { v: roundTo(v, 2), tol: s7T1(v) }; };
      rows.push(['Piece ' + (k + 1) + ' (' + fx(q.b, 3).replace(/\.?0+$/, '') + ' \u00d7 ' + fx(q.h, 3).replace(/\.?0+$/, '') + ')', fx(yc, 3).replace(/\.?0+$/, ''), { v: roundTo(A, 2), tol: 0.005 }, { v: roundTo(A * yc, 2), tol: 0.005 }, tt(I0), tt(Ad)]);
    });
    const tt2 = function (v) { return { v: roundTo(v, 2), tol: s7T1(v) }; };
    rows.push(['Sum', '', { v: roundTo(sA, 2), tol: 0.005 }, { v: roundTo(sAy, 2), tol: 0.005 }, '', tt2(sAd)]);
    rows.push(['I about the centroid = \u03a3I\u2080 + \u03a3Ad\u00b2 (in.\u2074)', '', '', '', '', tt2(sI0 + sAd)]);
    return s7Tb({
      prompt: intro + 'Treat the section as the rectangles listed below (width \u00d7 height, in inches); the table gives the height $y$ of each rectangle\u2019s own center above the bottom. The centroid of the whole section is at $\\bar y = ' + fx(yb2, 2) + '$ in. above the bottom; use that value for $d = y - \\bar y$. ' +
        'Fill in the area $A$, the product $Ay$, the rectangle\u2019s own moment of inertia $I_0 = bh^3/12$ and the transferred term $Ad^2$ for each piece, then the sums and the moment of inertia of the whole section about its centroidal axis. Round each entry ' + s7Say(2) + '.',
      header: ['Piece (b \u00d7 h, in.)', 'y (in.)', 'A (in.\u00b2)', 'Ay (in.\u00b3)', 'I\u2080 (in.\u2074)', 'Ad\u00b2 (in.\u2074)'], rows: rows,
      hints: ['Each rectangle\u2019s area is $b \\times h$, its $Ay$ is the area times the given $y$, and its own moment of inertia is $bh^3/12$.', 'The parallel-axis term is the piece\u2019s area times the square of the distance between its center and the centroid of the whole section, $d = y - \\bar y$.'],
      why: 'With $\\bar y = ' + fx(yb2, 2) + '$ in.: ' + sh.rects.map(function (q, k) { const yc = q.y0 + q.h / 2; return 'Piece ' + (k + 1) + ': $A = ' + fx(q.b * q.h, 2) + '$, $I_0 = ' + fx(q.b * Math.pow(q.h, 3) / 12, 2) + '$, $d = ' + fx(yc - yb2, 2) + '$ in., $Ad^2 = ' + fx(q.b * q.h * Math.pow(yc - yb2, 2), 2) + '$'; }).join('; ') +
        '. Sums: $\\sum A = ' + fx(sA, 2) + '$, $\\sum Ay = ' + fx(sAy, 2) + '$ (check: $\\sum Ay / \\sum A = ' + fx(sAy / sA, 2) + '$), $\\sum Ad^2 = ' + fx(sAd, 2) + '$. $I = \\sum I_0 + \\sum Ad^2 = ' + fx(sI0, 2) + ' + ' + fx(sAd, 2) + ' = ' + fx(sI0 + sAd, 2) + '$ in.⁴',
      meta: { kind: kind, rects: rectsMeta, yb: yb2 },
    });
  };

  // =================== C7-07 Stress ===================
  const S7LUMBER = [[3.5, 5.5, '4\u00d76'], [3.5, 7.25, '4\u00d78'], [3.5, 9.25, '4\u00d710'], [3.5, 11.25, '4\u00d712'], [5.5, 9.25, '6\u00d710'], [5.5, 11.25, '6\u00d712'], [1.5, 9.25, '2\u00d710'], [1.5, 11.25, '2\u00d712']];

  G['C7-07'] = function (r) {
    const kind = r.pick(['rod', 'rod', 'bend-wood', 'bend-y', 'shear', 'mc-bend', 'mc-bend', 'hot-fiber', 'hot-fiber']);
    const site = r.pick(s7Sites);
    if (kind === 'rod') {
      const B = r.step(4, 8, 1), Lb = r.step(8, 16, 2), p = r.pick([60, 80, 100]), nr = r.pick([2, 4]), dia = r.pick([0.5, 0.625, 0.75, 0.875, 1, 1.25]);
      const P = p * B * Lb / nr / 1000, A = Math.PI * dia * dia / 4, sg = P / A;
      const d = dw(640, 250, 'Balcony hung from steel rods (not to scale)');
      d.shapes.push(sRect(null, 80, 50, 14, 150, { fill: 'concrete', weight: 2 }), sRect(null, 94, 150, 360, 14, { fill: 'steel', weight: 2 }));
      for (let k = 0; k < nr; k++) { const x = nr === 2 ? 150 + k * 280 : 150 + k * 93; d.shapes.push(sLine(x, 40, x, 150, { weight: 3 })); }
      d.shapes.push(sLine(94, 40, 460, 40, { weight: 2 }), sText(460, 28, 'Roof structure above', { anchor: 'end', size: 14 }));
      d.shapes.push(sText(280, 186, 'Balcony slab and framing', { anchor: 'middle', size: 14 }), sText(280, 212, nr + ' hanger rods (equal share of load)', { anchor: 'middle', size: 14 }));
      return s7Num({
        prompt: 'A balcony at the ' + site + ' is ' + B + ' ft deep and ' + Lb + ' ft long. It is hung from the roof structure by ' + nr + ' identical steel rods, which share the load equally. The balcony carries a total load (dead and live, framing included) of ' + p + ' psf over its whole area. Each rod is ' + dia + ' in. in diameter and has no threads or upsets that change its area.' + fig(d) +
          'The figure shows the balcony and its rods. Find the axial tensile stress in one rod, in ksi, ' + s7Say(2, 'ksi') + '.',
        v: sg, d: 2, mult: 1, unit: 'ksi',
        hints: ['The load on one rod is the total load on the balcony divided by the number of rods; convert pounds to kips.', 'The rod\u2019s area is $\\pi d^2/4$, and the stress is $\\sigma = P/A$.'],
        why: 'Total load $= ' + p + ' \\times ' + B + ' \\times ' + Lb + ' = ' + tnum(p * B * Lb, 0) + '$ lb; each rod carries $' + tnum(p * B * Lb / nr, 0) + '$ lb $= ' + fx(P, 3) + '$ kips. $A = \\pi (' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $\\sigma = P/A = ' + fx(P, 3) + '/' + fx(A, 4) + ' = ' + fx(sg, 2) + '$ ksi (tension).',
        meta: { kind: kind, B: B, Lb: Lb, p: p, nr: nr, dia: dia },
      });
    }
    if (kind === 'bend-wood' || kind === 'shear') {
      const sz = r.pick(S7LUMBER), b = sz[0], h = sz[1], L = r.step(8, 18, 2), w = r.step(100, 500, 50);
      const bm = beam(L, [['w', 0, L, w / 1000]], [0, L]);
      if (kind === 'bend-wood') {
        const M = bm.maxM * 12 * 1000, S = b * h * h / 6, sg = M / S;
        return s7Num({
          prompt: 'A ' + sz[2] + ' wood joist (actual size ' + b + ' in. by ' + h + ' in., bending about the axis that makes the ' + h + ' in. side vertical) spans ' + L + ' ft, simply supported, in the ' + site + '. It carries a uniform load of ' + w + ' plf, the joist\u2019s own weight included. Find the maximum bending stress, in psi, ' + s7Say(0) + '.',
          v: sg, d: 0, unit: 'psi',
          hints: ['Find the maximum moment $wL^2/8$ and convert it to lb-in. by multiplying kip-ft or lb-ft by 12.', 'Use $S = bh^2/6$ for the rectangle, then $\\sigma = M/S$ with the moment in lb-in. and $S$ in in.³ so that the stress comes out in psi.'],
          why: '$M_{max} = wL^2/8 = ' + w + '(' + L + ')^2/8 = ' + tnum(bm.maxM * 1000, 0) + '$ lb-ft $= ' + tnum(M, 0) + '$ lb-in. $S = bh^2/6 = ' + b + '(' + h + ')^2/6 = ' + fx(S, 2) + '$ in.³ $\\sigma = M/S = ' + tnum(M, 0) + '/' + fx(S, 2) + ' = ' + tnum(sg, 0) + '$ psi.',
          meta: { kind: kind, b: b, h: h, L: L, w: w },
        });
      }
      const P = r.step(500, 2500, 250), a = r.step(2, L - 2, 2), b2 = beam(L, [['w', 0, L, w / 1000], ['P', a, P / 1000]], [0, L]), V = b2.maxV * 1000, tau = 1.5 * V / (b * h);
      return s7Num({
        prompt: 'A ' + sz[2] + ' wood beam (actual size ' + b + ' in. by ' + h + ' in.) spans ' + L + ' ft between simple supports in the ' + site + '. It carries a uniform load of ' + w + ' plf (beam weight included) and a ' + tnum(P, 0) + '-lb point load ' + a + ' ft from the left support. Find the largest shear stress in the beam, in psi, ' + s7Say(1, 'psi') + ', using the formula for a rectangular section.',
        v: tau, d: 1, unit: 'psi',
        hints: ['The largest shear force in a simple beam is the larger reaction.', 'For a rectangle, the largest shear stress is at the neutral axis and equals $1.5\\,V/A$, 1.5 times the average.'],
        why: 'Reactions: $R_A = ' + tnum(b2.reactions.A * 1000, 0) + '$ lb and $R_B = ' + tnum(b2.reactions.B * 1000, 0) + '$ lb, so $V_{max} = ' + tnum(V, 0) + '$ lb. $A = ' + b + ' \\times ' + h + ' = ' + fx(b * h, 2) + '$ in.². $\\tau_{max} = 1.5 V/A = 1.5(' + tnum(V, 0) + ')/' + fx(b * h, 2) + ' = ' + fx(tau, 1) + '$ psi.',
        meta: { kind: kind, b: b, h: h, L: L, w: w, P: P, a: a },
      });
    }
    if (kind === 'bend-y') {
      const L = r.step(16, 32, 2), w = r.step(0.8, 2.4, 0.2), I = r.pick([300, 400, 500, 600, 800, 1000, 1200]), D = r.pick([12, 14, 16, 18, 20]), y = r.step(2, D / 2 - 1, 1);
      const M = w * L * L / 8 * 12, sg = M * y / I;
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft, simply supported, and carries a uniform load of ' + w + ' kip/ft (its own weight included). The section is symmetric, ' + D + ' in. deep, with a moment of inertia $I = ' + I + '$ in.⁴ about its horizontal centroidal axis. ' +
          'Find the bending stress, in ksi, ' + s7Say(2, 'ksi') + ', at a point ' + y + ' in. above the neutral axis at midspan (give the magnitude; the stress there is compressive).',
        v: sg, d: 2, mult: 1, unit: 'ksi',
        hints: ['The stress at a distance $y$ from the neutral axis is $\\sigma = My/I$, so you need the midspan moment first, in kip-in.', 'Convert $M = wL^2/8$ from kip-ft to kip-in. by multiplying by 12.'],
        why: '$M = wL^2/8 = ' + w + '(' + L + ')^2/8 = ' + fx(w * L * L / 8, 1) + '$ kip-ft $= ' + fx(M, 1) + '$ kip-in. $\\sigma = My/I = ' + fx(M, 1) + '(' + y + ')/' + I + ' = ' + fx(sg, 2) + '$ ksi, compressive because the point is above the neutral axis under a sagging moment. (The extreme fiber, ' + D / 2 + ' in. from the axis, would carry ' + fx(M * D / 2 / I, 2) + ' ksi.)',
        meta: { kind: kind, L: L, w: w, I: I, y: y },
      });
    }
    if (kind === 'mc-bend') {
      const L = r.step(14, 30, 2), w = r.step(1.0, 3.0, 0.2), Sx = r.pick([54.6, 64.7, 78.0, 92.2, 108]), Sy = r.pick([8.2, 11.2, 14.4, 17.2]);
      const M = w * L * L / 8, sg = M * 12 / Sx, e1 = M / Sx, e2 = M / (12 * Sx), e3 = M * 12 / Sy;
      return s7Mc(r, {
        prompt: 'A steel wide-flange beam at the ' + site + ' spans ' + L + ' ft, simply supported, carrying a uniform load of ' + w + ' kip/ft (beam weight included). The beam bends about its strong axis. Its section modulus is $S_x = ' + Sx + '$ in.³ about the strong axis and $S_y = ' + Sy + '$ in.³ about the weak axis. What is the maximum bending stress?',
        vals: [sg, e1, e2, e3], d: 2, fmt: function (v) { return fx(v, 2) + ' ksi'; },
        hints: ['The maximum moment is $wL^2/8$; make sure the units agree before dividing by $S$.', 'The beam bends about its strong axis: use the section modulus for that axis, and a moment in kip-in. if $S$ is in in.³ and the stress is to be in ksi.'],
        why: '$M = wL^2/8 = ' + fx(M, 1) + '$ kip-ft $= ' + fx(M * 12, 1) + '$ kip-in., and $\\sigma = M/S_x = ' + fx(M * 12, 1) + '/' + Sx + ' = ' + fx(sg, 2) + '$ ksi. ' + fx(e1, 2) + ' ksi divides kip-ft by $S$ without converting to kip-in.; ' + fx(e2, 2) + ' ksi converts the wrong way, dividing by 12; ' + fx(e3, 2) + ' ksi uses the weak-axis section modulus although the beam bends about the strong axis.',
        meta: { kind: kind, L: L, w: w, Sx: Sx, Sy: Sy },
      });
    }
    // hot-fiber
    const sh = s7SecMake(r, 'T'), flip = r.rand() < 0.5, p = sh.p, D = p.D;
    const rects = sh.rects.map(function (q) { return { b: q.b, h: q.h, x0: q.x0, y0: flip ? D - q.y0 - q.h : q.y0 }; });
    const pr = s7SecProps(rects), ct = D - pr.yb, cb = pr.yb;
    const M = r.step(20, 120, 10) * (r.rand() < 0.5 ? 1 : -1), ask = r.pick(['tension', 'compression', 'magnitude']);
    const s = Math.min(200 / D, 300 / p.W);
    if (ct * s < 30 || cb * s < 30) again();
    if (ask === 'magnitude' && Math.abs(ct - cb) < 0.12 * D) again();
    const tens = M > 0 ? 'bottom' : 'top', comp = M > 0 ? 'top' : 'bottom', far = ct > cb ? 'top' : 'bottom';
    const target = ask === 'tension' ? tens : ask === 'compression' ? comp : far;
    const X = function (x) { return s7r(190 + x * s); }, Y = function (y) { return s7r(50 + (D - y) * s); };
    const d = dw(640, Math.round(50 + D * s + 60), 'T-shaped beam cross section (not to scale)');
    rects.forEach(function (q) { d.shapes.push(sRect(null, X(q.x0), Y(q.y0 + q.h), s7r(q.b * s), s7r(q.h * s), { fill: 'steel', weight: 2 })); });
    const topR = rects.filter(function (q) { return Math.abs(q.y0 + q.h - D) < 1e-9; })[0], botR = rects.filter(function (q) { return q.y0 === 0; })[0];
    d.shapes.push(sZone('fiber-top', X(topR.x0), Y(D), s7r(topR.b * s), 20, {}), sZone('fiber-bottom', X(botR.x0), s7r(Y(0) - 20), s7r(botR.b * s), 20, {}), sZone('neutral-axis', X(0), s7r(Y(pr.yb) - 10), s7r(p.W * s), 20, {}));
    d.shapes.push(sLine(s7r(X(0) - 10), Y(pr.yb), s7r(X(p.W) + 10), Y(pr.yb), { weight: 1, center: true }));
    d.shapes.push(sText(s7r(X(p.W) + 22), Y(D) + 10, 'Top edge', { size: 14 }), sText(s7r(X(p.W) + 22), s7r(Y(pr.yb) - 14), 'Neutral axis', { size: 14 }), sText(s7r(X(p.W) + 22), Y(0) - 10, 'Bottom edge', { size: 14 }));
    d.shapes.push(sDim(X(0) - 40, Y(0), X(0) - 40, Y(D), s7In(D) + ' deep', 0));
    const bwide = rects.filter(function (q) { return q.b === p.bf; })[0], stem = rects.filter(function (q) { return q.b === p.tw; })[0];
    const ask2 = { tension: 'the largest tensile bending stress', compression: 'the largest compressive bending stress', magnitude: 'the largest bending stress, whether tension or compression' }[ask];
    return hot({
      prompt: 'A steel T-shaped beam at the ' + site + ' has a flange ' + p.bf + ' in. wide and ' + p.tf + ' in. thick and a stem ' + p.tw + ' in. wide; its overall depth is ' + D + ' in. It is installed with the ' + (flip ? 'stem pointing up and the flange at the bottom' : 'flange at the top and the stem pointing down') + '. At one section it carries a ' + (M > 0 ? 'sagging (positive)' : 'hogging (negative)') + ' bending moment of ' + Math.abs(M) + ' kip-ft. Click the place on the section where ' + ask2 + ' occurs.',
      drawing: d, answer: ['fiber-' + target],
      hints: ask === 'magnitude' ? ['Bending stress is proportional to the distance from the neutral axis, which passes through the centroid.', 'Find the centroid, then compare the distances from it to the top and the bottom edges: the farther edge is stressed more.']
        : ['A sagging moment compresses the top of the beam and stretches the bottom; a hogging moment does the opposite.', 'The extreme fibers carry the largest stress on their side, because stress grows with distance from the neutral axis.'],
      why: 'The centroid is ' + fx(pr.yb, 2) + ' in. above the bottom, so the top edge is ' + fx(ct, 2) + ' in. and the bottom edge ' + fx(cb, 2) + ' in. from the neutral axis; $I = ' + fx(pr.I, 1) + '$ in.⁴. A ' + (M > 0 ? 'sagging' : 'hogging') + ' moment puts the ' + comp + ' edge in compression and the ' + tens + ' edge in tension. The stresses are ' + fx(Math.abs(M) * 12 * ct / pr.I, 2) + ' ksi at the top and ' + fx(Math.abs(M) * 12 * cb / pr.I, 2) + ' ksi at the bottom, so ' +
        (ask === 'magnitude' ? 'the largest is at the ' + far + ' edge, the one farther from the neutral axis.' : 'the largest ' + ask + ' is at the ' + target + ' edge.') + ' The stress is zero at the neutral axis.',
      meta: { kind: kind, rects: rects.map(function (q) { return [q.b, q.h, q.y0]; }), M: M, ask: ask },
    });
  };

  // =================== C7-08 Material behavior ===================
  G['C7-08'] = function (r) {
    const kind = r.pick(['elong', 'elong', 'strain', 'thermal-free', 'thermal-stress', 'fs-rod', 'fs-beam', 'test-table', 'mc-compare', 'mc-compare']);
    const site = r.pick(s7Sites);
    const mats = { steel: ['structural steel', 29000, 6.5], aluminum: ['aluminum alloy', 10000, 13], concrete: ['concrete', 3600, 5.5] };
    if (kind === 'elong' || kind === 'strain') {
      const mk = r.pick(['steel', 'steel', 'aluminum']), E = mats[mk][1];
      if (kind === 'elong') {
        const P = r.step(6, 40, 2), L = r.step(6, 30, 2), dia = r.pick([0.5, 0.625, 0.75, 0.875, 1, 1.25]), A = Math.PI * dia * dia / 4, dl = P * L * 12 / (A * E);
        if (P / A > (mk === 'steel' ? 30 : 20)) again();
        const d = dw(640, 260, 'A tie rod under load (not to scale)');
        d.shapes.push(sRect(null, 120, 30, 200, 14, { fill: 'concrete', weight: 2 }), sLine(220, 44, 220, 190, { weight: 4 }), sRect(null, 190, 190, 60, 20, { fill: 'steel', weight: 2 }));
        d.shapes.push(sArrow(220, 210, 220, 250, { weight: 3 }), sText(232, 238, 'P = ' + P + ' kips', { size: 14 }), sDim(262, 44, 262, 190, s7Ft(L), 0));
        return s7Num({
          prompt: 'A ' + dia + ' in. diameter ' + mats[mk][0] + ' tie rod, ' + L + ' ft long, hangs from the framing of the ' + site + ' and carries a steady tension of ' + P + ' kips at its lower end (the rod\u2019s weight and any threads are ignored). For this material, $E = ' + tnum(E, 0) + '$ ksi.' + fig(d) +
            'The figure shows the rod hanging from the structure with the load at the bottom. Find the elongation of the rod, in inches, ' + s7Say(3, 'in.') + '.',
          v: dl, d: 3, mult: 1, unit: 'in.',
          hints: ['The elongation of a uniform bar is $\\delta = PL/AE$; keep every length in inches.', 'The area of a round rod is $\\pi d^2/4$, and the length of ' + L + ' ft must be converted to inches before you use the formula.'],
          why: '$A = \\pi(' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $L = ' + L + ' \\times 12 = ' + L * 12 + '$ in. $\\delta = PL/AE = (' + P + ')(' + L * 12 + ')/[(' + fx(A, 4) + ')(' + tnum(E, 0) + ')] = ' + fx(dl, 3) + '$ in. Check: the stress is ' + fx(P / A, 1) + ' ksi, below the yield stress of a typical ' + mats[mk][0] + ', so the elastic formula applies.',
          meta: { kind: kind, P: P, L: L, dia: dia, E: E },
        });
      }
      const P = r.step(10, 60, 2), b = r.pick([1, 1.5, 2]), t = r.pick([0.25, 0.375, 0.5]), A = b * t, eps = P / A / E * 1e6;
      if (P / A > (mk === 'steel' ? 30 : 20)) again();
      return s7Num({
        prompt: 'A flat ' + mats[mk][0] + ' bar ' + b + ' in. wide and ' + t + ' in. thick is a tension member in a truss of the ' + site + '. It carries a tension of ' + P + ' kips, and $E = ' + tnum(E, 0) + '$ ksi. Find the axial strain in the bar, expressed in microstrain (millionths of an inch per inch, that is, strain $\\times 10^6$), ' + s7Say(0) + '. Round only at the end.',
        v: eps, d: 0, unit: 'microstrain',
        hints: ['First find the stress, $\\sigma = P/A$, in ksi.', 'Then Hooke\u2019s law gives $\\varepsilon = \\sigma/E$; multiply by 1,000,000 to express it in microstrain.'],
        why: '$A = ' + b + ' \\times ' + t + ' = ' + fx(A, 3) + '$ in.². $\\sigma = ' + P + '/' + fx(A, 3) + ' = ' + fx(P / A, 2) + '$ ksi. $\\varepsilon = \\sigma/E = ' + fx(P / A, 2) + '/' + tnum(E, 0) + ' = ' + fx(P / A / E, 6) + '$, which is ' + tnum(eps, 0) + ' microstrain.',
        meta: { kind: kind, P: P, b: b, t: t, E: E },
      });
    }
    if (kind === 'thermal-free') {
      const mk = r.pick(['steel', 'aluminum', 'concrete']), al = mats[mk][2], L = r.step(60, 240, 20), dT = r.step(50, 110, 10), sec = r.pick([1, 2]);
      const dl = al * 1e-6 * L * 12 * dT * sec;
      const d = dw(640, 200, (sec === 1 ? 'A roof section, fixed at one end' : 'Roof sections meeting at an expansion joint') + ' (not to scale)');
      d.shapes.push(sRect(null, 60, 80, 220, 20, { fill: 'steel', weight: 2 }), sRect(null, 40, 60, 20, 60, { fill: 'concrete', weight: 2 }));
      if (sec === 2) d.shapes.push(sRect(null, 340, 80, 220, 20, { fill: 'steel', weight: 2 }), sRect(null, 560, 60, 20, 60, { fill: 'concrete', weight: 2 }));
      if (sec === 1) d.shapes.push(sText(290, 70, 'Free end', { anchor: 'middle', size: 14 }), sDim(60, 150, 280, 150, s7Ft(L), 0));
      else d.shapes.push(sText(310, 70, 'Joint', { anchor: 'middle', size: 14 }), sDim(60, 150, 280, 150, s7Ft(L), 0), sDim(340, 150, 560, 150, s7Ft(L), 0));
      const dsc = sec === 1 ? 'one ' + mats[mk][0] + ' roof section ' + L + ' ft long, fixed at its far end and free to move at the joint end' : 'two ' + mats[mk][0] + ' roof sections, each ' + L + ' ft long, fixed at their far ends and meeting at an expansion joint between them';
      return s7Num({
        prompt: 'At the ' + site + ', ' + dsc + '. The coefficient of thermal expansion is $\\alpha = ' + mats[mk][2] + ' \\times 10^{-6}$ per °F. The structure is erected at a temperature that later rises by ' + dT + '°F.' + fig(d) +
          'The figure shows ' + (sec === 1 ? 'the section, fixed at the far end' : 'the sections, fixed at the far ends') + '. Find the ' + (sec === 1 ? 'movement of the free end' : 'total closing of the joint between the two sections') + ' caused by the temperature rise, in inches, ' + s7Say(3, 'in.') + '. The sections are free to expand.',
        v: dl, d: 3, unit: 'in.',
        hints: ['A free member changes length by $\\Delta L = \\alpha L \\Delta T$; use the length in inches.', sec === 1 ? 'Convert the length to inches before multiplying.' : 'Each section grows toward the joint, so the joint closes by the sum of their two growths.'],
        why: 'One section grows $\\alpha L\\,\\Delta T = (' + mats[mk][2] + ' \\times 10^{-6})(' + L * 12 + ')(' + dT + ') = ' + fx(dl / sec, 3) + '$ in.' + (sec === 2 ? ' Both sections grow toward the joint, so it closes by $2 \\times ' + fx(dl / 2, 3) + ' = ' + fx(dl, 3) + '$ in.' : ''),
        meta: { kind: kind, alpha: al, L: L, dT: dT, sec: sec },
      });
    }
    if (kind === 'thermal-stress') {
      const mk = r.pick(['steel', 'aluminum', 'concrete']), E = mats[mk][1], al = mats[mk][2], dT = r.step(40, 100, 10), A = r.pick([2, 3, 4, 6, 8]), askF = r.rand() < 0.5;
      const sg = E * al * 1e-6 * dT, Fv = sg * A;
      return s7Num({
        prompt: (mk === 'aluminum' ? 'An ' : 'A ') + mats[mk][0] + ' member in the ' + site + ' is rigidly held at both ends so that it cannot change length, and its temperature rises by ' + dT + '°F. For this material $E = ' + tnum(E, 0) + '$ ksi and $\\alpha = ' + al + ' \\times 10^{-6}$ per °F. The cross-sectional area is ' + A + ' in.². Find the ' +
          (askF ? 'axial compressive force that the restraints must resist, in kips, ' + s7Say(1, 'kip') : 'compressive stress that develops in the member, in ksi, ' + s7Say(2, 'ksi')) + '.',
        v: askF ? Fv : sg, d: askF ? 1 : 2, unit: askF ? 'kips' : 'ksi',
        hints: ['If the member were free it would grow by $\\alpha L\\Delta T$; the restraints push it back to its original length.', 'The restrained strain is $\\alpha\\Delta T$, so the stress is $E\\alpha\\Delta T$' + (askF ? ', and the force is that stress times the area.' : '.')],
        why: '$\\sigma = E\\alpha\\Delta T = (' + tnum(E, 0) + ')(' + al + ' \\times 10^{-6})(' + dT + ') = ' + fx(sg, 2) + '$ ksi' + (askF ? '; $P = \\sigma A = ' + fx(sg, 2) + ' \\times ' + A + ' = ' + fx(Fv, 1) + '$ kips.' : '.') + ' The length drops out, and the member is in compression because it is prevented from expanding.',
        meta: { kind: kind, E: E, alpha: al, dT: dT, A: A, ask: askF ? 'P' : 'sigma' },
      });
    }
    if (kind === 'fs-rod') {
      const Fy = r.pick([36, 50, 60]), FS = r.pick([1.5, 1.67, 2, 2.5]), dia = r.pick([0.75, 1, 1.25, 1.5]), A = Math.PI * dia * dia / 4, Fa = Fy / FS, P = Fa * A;
      return s7Num({
        prompt: 'A threaded steel hanger rod at the ' + site + ' is ' + dia + ' in. in diameter (use the full area; ignore the thread). The steel has a yield stress of ' + Fy + ' ksi, and the design uses a factor of safety of ' + FS + ' against yielding. Find the largest tensile load the rod may carry, in kips, ' + s7Say(1, 'kip') + '.',
        v: P, d: 1, unit: 'kips',
        hints: ['The allowable stress is the yield stress divided by the factor of safety.', 'The allowable load is the allowable stress times the rod\u2019s area.'],
        why: '$F_{allow} = F_y/FS = ' + Fy + '/' + FS + ' = ' + fx(Fa, 2) + '$ ksi. $A = \\pi(' + dia + ')^2/4 = ' + fx(A, 4) + '$ in.². $P_{allow} = F_{allow} A = ' + fx(Fa, 2) + ' \\times ' + fx(A, 4) + ' = ' + fx(P, 1) + '$ kips.',
        meta: { kind: kind, Fy: Fy, FS: FS, dia: dia },
      });
    }
    if (kind === 'fs-beam') {
      const Fy = r.pick([36, 50]), FS = r.pick([1.5, 1.67, 2]), S = r.pick([38.8, 54.6, 64.7, 78.0, 92.2, 108]), L = r.step(14, 30, 2), Fa = Fy / FS, M = Fa * S / 12, w = 8 * M / (L * L);
      return s7Num({
        prompt: 'A steel beam at the ' + site + ' spans ' + L + ' ft, simply supported, and bends about its strong axis, for which the section modulus is $S = ' + S + '$ in.³ The steel has a yield stress of ' + Fy + ' ksi and the design uses a factor of safety of ' + FS + '; the beam is checked for bending only, with the allowable stress equal to the yield stress divided by the factor of safety. ' +
          'Find the largest uniform load, including the beam\u2019s own weight, that the beam may carry, in kip/ft, ' + s7Say(2, 'kip/ft') + '.',
        v: w, d: 2, mult: 1, unit: 'kip/ft',
        hints: ['The allowable moment is the allowable stress times the section modulus, with the units made consistent (kip-in. to kip-ft).', 'For a simple span under uniform load, $M = wL^2/8$, so $w = 8M/L^2$.'],
        why: '$F_{allow} = ' + Fy + '/' + FS + ' = ' + fx(Fa, 2) + '$ ksi. $M_{allow} = F_{allow}S = ' + fx(Fa, 2) + ' \\times ' + S + ' = ' + fx(Fa * S, 1) + '$ kip-in. $= ' + fx(M, 1) + '$ kip-ft. $w = 8M/L^2 = 8(' + fx(M, 1) + ')/' + L + '^2 = ' + fx(w, 2) + '$ kip/ft.',
        meta: { kind: kind, Fy: Fy, FS: FS, S: S, L: L },
      });
    }
    if (kind === 'test-table') {
      const mk = r.pick(['steel', 'aluminum']), E = mats[mk][1], A = r.pick([0.25, 0.5]), lv = mk === 'steel' ? [8, 14, 20, 26] : [4, 8, 12, 16];
      const rows = [], sec = [];
      lv.forEach(function (sg, k) {
        const P = sg * A, eps = Math.round(sg / E * 1e6 * (1 + (r.rand() - 0.5) * 0.03)), Es = sg / eps * 1000;
        sec.push(Es);
        rows.push(['Reading ' + (k + 1), fx(P, 2), String(eps), s7B(sg, 2, 1), s7B(Es, 2, 1)]);
      });
      rows.push(['Average of the four secant moduli (\u00d710\u00b3 ksi)', '', '', '', s7B(s7Sum(sec) / 4, 2, 1)]);
      return s7Tb({
        prompt: 'A tension test on ' + (mk === 'aluminum' ? 'an ' : 'a ') + mats[mk][0] + ' coupon for the ' + site + ' laboratory has a cross-sectional area of ' + A + ' in.². The load and the strain read from a strain gage are listed below; all four readings are in the elastic range. Fill in the stress for each reading, in ksi, and the secant modulus $\\sigma/\\varepsilon$ in thousands of ksi (the strain is in microstrain, so divide stress by strain $\\times 10^{-6}$ and then by 1,000), then the average secant modulus. Round each entry ' + s7Say(2) + '.',
        header: ['Reading', 'Load P (kips)', 'Strain \u03b5 (microstrain)', 'Stress \u03c3 (ksi)', 'Secant modulus (\u00d710\u00b3 ksi)'], rows: rows,
        hints: ['Stress is the load divided by the area of the coupon, in ksi.', 'Strain in microstrain is a millionth: $\\varepsilon = \\text{reading} \\times 10^{-6}$; then $E = \\sigma/\\varepsilon$ in ksi.'],
        why: 'The stress is $P/A$ for each load: ' + lv.map(function (sg) { return fx(sg, 2); }).join(', ') + ' ksi. Dividing each stress by its strain gives the secant modulus: ' + sec.map(function (v) { return fx(v, 2); }).join(', ') + ' (thousands of ksi), average ' + fx(s7Sum(sec) / 4, 2) + '. The values are close to each other and to the handbook value for ' + mats[mk][0] + ', $E \\approx ' + tnum(E, 0) + '$ ksi, which is what a straight, elastic stress-strain line means.',
        meta: { kind: kind, A: A, loads: lv.map(function (sg) { return sg * A; }), eps: rows.slice(0, 4).map(function (rw) { return Number(rw[2]); }) },
      });
    }
    // mc-compare: the strain ratio under equal stress
    const wE = r.pick([1400, 1600, 1800]), wF = r.pick([1.0, 1.2, 1.5]), fc = r.pick([3, 4, 5]), cE = 57000 * Math.sqrt(fc * 1000) / 1000;
    const M = { steel: { n: 'structural steel', E: 29000, F: 50 }, wood: { n: 'structural lumber', E: wE, F: wF }, concrete: { n: 'concrete', E: cE, F: fc } };
    const pair = r.pick([['steel', 'wood'], ['steel', 'concrete'], ['concrete', 'wood']]), A = M[pair[0]], B = M[pair[1]];
    const rat = A.E / B.E, vals = [rat, 1 / rat, A.F / B.F, rat * 1000];
    return s7Mc(r, {
      prompt: 'A designer at the ' + site + ' compares materials using these typical values for the problem. Structural steel: $E = 29{,}000$ ksi, yield stress 50 ksi. Structural lumber: $E = ' + tnum(wE, 0) + '$ ksi, compressive strength ' + wF + ' ksi. Concrete: compressive strength $f\'_c = ' + fc + '$ ksi and $E_c = 57{,}000\\sqrt{f\'_c}$ with $f\'_c$ in psi, giving $E_c$ in psi (about ' + tnum(cE * 1000, 0) + ' psi, or ' + fx(cE, 0) + ' ksi). ' +
        'Under the same compressive stress, well within the elastic range, how many times as much strain does ' + B.n + ' have as ' + A.n + '?',
      vals: vals, d: 3, fmt: function (v) { return (v >= 100 ? fx(v, 0) : v >= 1 ? fx(v, 1) : fx(v, 3)) + ' times'; },
      hints: ['Strain under a given stress is $\\varepsilon = \\sigma/E$, so the ratio of strains is the inverse ratio of the moduli.', 'Strength (the stress a material can take) says nothing about how much it strains at a lower stress; use the moduli, in the same units.'],
      why: 'For the same stress, $\\varepsilon_B/\\varepsilon_A = E_A/E_B = ' + tnum(A.E, 0) + '/' + tnum(B.E, 0) + ' = ' + fx(rat, 1) + '$. ' + fx(1 / rat, 3) + ' is the ratio upside down (the stiffer material strains less, not more); ' + fx(A.F / B.F, 1) + ' is the ratio of the strengths, which does not control strain at equal stress; ' + tnum(rat * 1000, 0) + ' mixes units, with one modulus in psi and the other in ksi.',
      meta: { kind: kind, EA: A.E, EB: B.E, FA: A.F, FB: B.F },
    });
  };

  // =================== C7-09 Deflection ===================
  // midspan deflection of a simple span: uniform load w (kip/ft) and/or a central point load P (kips); L ft, E ksi, I in.^4
  const s7DU = function (w, L, E, I) { return 5 * (w / 12) * Math.pow(L * 12, 4) / (384 * E * I); };
  const s7DP = function (P, L, E, I) { return P * Math.pow(L * 12, 3) / (48 * E * I); };

  G['C7-09'] = function (r) {
    const kind = r.pick(['defl-uniform', 'defl-wood', 'defl-point', 'defl-cant', 'req-I', 'super-table', 'mc-limit', 'mc-limit']);
    const site = r.pick(s7Sites);
    const L = r.step(16, 32, 2), E = 29000, I = r.pick([300, 400, 500, 600, 800, 1000, 1200, 1500]);
    const udlFig = function (L, w, extra) {
      return s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: [{ t: 'w', x1: 0, x2: L, lab: 'w = ' + w + ' kip/ft' }].concat(extra || []), title: 'Simply supported beam (loads not to scale)' });
    };
    if (kind === 'defl-uniform') {
      const w = r.step(0.4, 2.0, 0.2), dl = s7DU(w, L, E, I);
      if (dl < 0.15 || dl > L * 12 / 120) again();
      return s7Num({
        prompt: 'A steel beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a uniform load of ' + w + ' kip/ft. Its moment of inertia is $I = ' + tnum(I, 0) + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(udlFig(L, w)) + 'The figure shows the beam and its load. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['Use $\\Delta = 5wL^4/(384EI)$ with $E$ in ksi and $I$ in in.⁴, so the load must be in kip/in. and the span in inches.', 'Divide $w$ by 12 to get kip/in. and multiply $L$ by 12 to get inches.'],
        why: '$w = ' + w + '/12 = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + L + ' \\times 12 = ' + L * 12 + '$ in. $\\Delta = 5wL^4/(384EI) = 5(' + fx(w / 12, 5) + ')(' + L * 12 + ')^4/[384(29{,}000)(' + tnum(I, 0) + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, w: w, L: L, E: E, I: I },
      });
    }
    if (kind === 'defl-wood') {
      const sz = r.pick(S7LUMBER), b = sz[0], h = sz[1], Lw = r.step(10, 18, 2), w = r.step(60, 240, 20), Ew = r.pick([1400, 1600, 1800]);
      const Iw = b * h * h * h / 12, dl = s7DU(w / 1000, Lw, Ew, Iw);
      if (dl < 0.1 || dl > Lw * 12 / 120) again();
      return s7Num({
        prompt: 'A ' + sz[2] + ' wood joist (actual size ' + b + ' in. by ' + h + ' in., on edge) in the ' + site + ' spans ' + Lw + ' ft between simple supports and carries a uniform load of ' + w + ' plf. For this lumber $E = ' + tnum(Ew, 0) + '$ ksi. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['Find $I = bh^3/12$ for the rectangle first, in in.⁴.', 'Convert the load to kip/in. ($w$ in plf divided by 12,000) and the span to inches before using $5wL^4/384EI$.'],
        why: '$I = bh^3/12 = ' + b + '(' + h + ')^3/12 = ' + fx(Iw, 1) + '$ in.⁴. $w = ' + w + '/12{,}000 = ' + fx(w / 12000, 6) + '$ kip/in., $L = ' + Lw * 12 + '$ in. $\\Delta = 5wL^4/(384EI) = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, w: w / 1000, L: Lw, E: Ew, I: Iw, b: b, h: h },
      });
    }
    if (kind === 'defl-point') {
      const P = r.step(8, 40, 2), dl = s7DP(P, L, E, I);
      if (dl < 0.15 || dl > L * 12 / 120) again();
      const d = s7BeamFig({ L: L, sup: [{ x: 0, t: 'pin', lab: 'A' }, { x: L, t: 'roller', lab: 'B' }], loads: [{ t: 'P', x: L / 2, lab: 'P = ' + P + ' kips' }], title: 'Simply supported beam (loads not to scale)' });
      return s7Num({
        prompt: 'A steel transfer beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a single ' + P + '-kip column load at midspan (ignore the beam\u2019s own weight). $I = ' + tnum(I, 0) + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(d) + 'The figure shows the beam with its midspan load. Find the midspan deflection, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: ['For a central point load, $\\Delta = PL^3/(48EI)$.', 'Convert the span to inches before cubing it.'],
        why: '$L = ' + L * 12 + '$ in. $\\Delta = PL^3/(48EI) = ' + P + '(' + L * 12 + ')^3/[48(29{,}000)(' + tnum(I, 0) + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, P: P, L: L, E: E, I: I },
      });
    }
    if (kind === 'defl-cant') {
      const Lc = r.step(6, 14, 2), uni = r.rand() < 0.5, w = r.step(0.4, 1.6, 0.2), P = r.step(2, 12, 1), Ic = r.pick([100, 150, 200, 300, 400]);
      const dl = uni ? (w / 12) * Math.pow(Lc * 12, 4) / (8 * E * Ic) : P * Math.pow(Lc * 12, 3) / (3 * E * Ic);
      if (dl < 0.1 || dl > Lc * 12 / 60) again();
      const d = s7BeamFig({ L: Lc, sup: [{ x: 0, t: 'fixed-left' }], loads: [uni ? { t: 'w', x1: 0, x2: Lc, lab: 'w = ' + w + ' kip/ft' } : { t: 'P', x: Lc, lab: 'P = ' + P + ' kips' }], title: 'Cantilever (loads not to scale)' });
      return s7Num({
        prompt: 'A steel canopy beam in the ' + site + ' is built into a wall and projects ' + Lc + ' ft. It carries ' + (uni ? 'a uniform load of ' + w + ' kip/ft over its whole length' : '' + s7A(P) + ' ' + P + '-kip point load at its free end') + ' (ignore the beam\u2019s weight). $I = ' + Ic + '$ in.⁴ and $E = 29{,}000$ ksi.' + fig(d) + 'The figure shows the cantilever and its load. Find the deflection of the free end, in inches, ' + s7Say(2, 'in.') + '.',
        v: dl, d: 2, mult: 1, unit: 'in.',
        hints: [uni ? 'For a cantilever with a uniform load, the end deflection is $wL^4/(8EI)$.' : 'For a cantilever with an end load, the end deflection is $PL^3/(3EI)$.', 'Use kips and inches throughout: the load per inch (if uniform) is the load per foot divided by 12 and the length is in inches.'],
        why: uni ? '$w = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + Lc * 12 + '$ in. $\\Delta = wL^4/(8EI) = ' + fx(dl, 2) + '$ in.' : '$L = ' + Lc * 12 + '$ in. $\\Delta = PL^3/(3EI) = ' + P + '(' + Lc * 12 + ')^3/[3(29{,}000)(' + Ic + ')] = ' + fx(dl, 2) + '$ in.',
        meta: { kind: kind, Lc: Lc, uni: uni, w: w, P: P, E: E, I: Ic },
      });
    }
    if (kind === 'req-I') {
      const w = r.step(0.4, 1.6, 0.2), n = r.pick([240, 360, 480]), da = L * 12 / n, Ir = 5 * (w / 12) * Math.pow(L * 12, 4) / (384 * E * da);
      return s7Num({
        prompt: 'A steel floor beam in the ' + site + ' spans ' + L + ' ft between simple supports. The live load of ' + w + ' kip/ft acts alone on the deflection check, and the deflection under it must not exceed $L/' + n + '$. $E = 29{,}000$ ksi.' + fig(udlFig(L, w)) +
          'The figure shows the beam and its live load. Find the smallest moment of inertia that meets the limit, in in.⁴, ' + s7Say(1, 'in.\u2074') + '.',
        v: Ir, d: 1, mult: 1, unit: 'in.\u2074',
        hints: ['First find the allowable deflection: the span in inches divided by ' + n + '.', 'Set $5wL^4/(384EI)$ equal to that allowable deflection and solve for $I$.'],
        why: '$\\Delta_{allow} = L/' + n + ' = ' + L * 12 + '/' + n + ' = ' + fx(da, 3) + '$ in. $I_{req} = 5wL^4/(384E\\Delta_{allow}) = 5(' + fx(w / 12, 5) + ')(' + L * 12 + ')^4/[384(29{,}000)(' + fx(da, 3) + ')] = ' + fx(Ir, 1) + '$ in.⁴',
        meta: { kind: kind, w: w, L: L, n: n, E: E },
      });
    }
    if (kind === 'super-table') {
      const w = r.step(0.4, 1.6, 0.2), P = r.step(6, 24, 2), n = r.pick([240, 360]), du = s7DU(w, L, E, I), dp = s7DP(P, L, E, I), tot = du + dp, da = L * 12 / n;
      const d = udlFig(L, w, [{ t: 'P', x: L / 2, lab: 'P = ' + P + ' kips' }]);
      const f2 = function (v) { return s7B(v, 2, 1); };
      return s7Tb({
        prompt: 'A steel girder in the ' + site + ' spans ' + L + ' ft between simple supports. It carries a uniform load of ' + w + ' kip/ft and a central point load of ' + P + ' kips, both acting together (service loads; the beam\u2019s weight is included). $I = ' + tnum(I, 0) + '$ in.⁴, $E = 29{,}000$ ksi, and the deflection under the total load is limited to $L/' + n + '$.' + fig(d) +
          'The figure shows the girder with both loads. Fill in the midspan deflection caused by each load alone, the total by superposition, the allowable deflection, and the margin (allowable minus total; a negative value means the limit is exceeded). Give every entry in inches, ' + s7Say(2, 'in.') + '.',
        header: ['Item', 'Deflection (in.)'],
        rows: [['Uniform load alone', f2(du)], ['Point load alone', f2(dp)], ['Total (superposition)', f2(tot)], ['Allowable, L/' + n, f2(da)], ['Margin (allowable minus total)', f2(da - tot)]],
        hints: ['Use $5wL^4/384EI$ for the uniform load and $PL^3/48EI$ for the point load, each in kips and inches.', 'For an elastic beam the deflections of the two loads at the same point add; the allowable value is the span in inches divided by ' + n + '.'],
        why: 'Uniform: $5wL^4/384EI = ' + fx(du, 2) + '$ in. Point: $PL^3/48EI = ' + fx(dp, 2) + '$ in. Total $= ' + fx(tot, 2) + '$ in. Allowable $= ' + L * 12 + '/' + n + ' = ' + fx(da, 2) + '$ in. Margin $= ' + fx(da, 2) + ' - ' + fx(tot, 2) + ' = ' + fx(da - tot, 2) + '$ in. (' + (da >= tot ? 'the girder passes' : 'the girder fails') + ').',
        meta: { kind: kind, w: w, P: P, L: L, E: E, I: I, n: n },
      });
    }
    // mc-limit
    const w = r.step(0.6, 2.4, 0.2), n = r.pick([240, 360]), lim = L * 12 / n, dl = s7DU(w, L, E, I);
    if (Math.abs(dl / lim - 1) < 0.15 || dl / lim > 2.5 || dl / lim < 0.3) again();
    const vals = [dl, dl / 1728, dl * 1.6, dl * 12];
    return s7Mc(r, {
      prompt: 'A steel beam in the ' + site + ' spans ' + L + ' ft between simple supports and carries a uniform live load of ' + w + ' kip/ft. $I = ' + tnum(I, 0) + '$ in.⁴, $E = 29{,}000$ ksi, and the live-load deflection is limited to $L/' + n + '$.' + fig(udlFig(L, w)) + 'The figure shows the beam and its load. Which statement about the beam is correct?',
      vals: vals, d: 4, fmt: function (v) { const ok = v <= lim; return (ok ? 'Passes: ' : 'Fails: ') + '\u0394 = ' + fx(v, v < 0.1 ? 4 : 2) + ' in. ' + (ok ? 'is within' : 'exceeds') + ' the limit of ' + fx(lim, 2) + ' in.'; },
      hints: ['Compute the midspan deflection with $5wL^4/(384EI)$ in kips and inches, then compare it with $L/' + n + '$ in inches.', 'Check the units: if the span is left in feet or the load left in kip/ft, the answer is off by a power of 12.'],
      why: '$w = ' + fx(w / 12, 5) + '$ kip/in., $L = ' + L * 12 + '$ in.: $\\Delta = 5wL^4/(384EI) = ' + fx(dl, 2) + '$ in. against $L/' + n + ' = ' + fx(lim, 2) + '$ in., so the beam ' + (dl <= lim ? 'passes' : 'fails') + '. ' + fx(dl / 1728, 4) + ' in. leaves the span in feet and the load in kip/ft (the result is 1,728 times too small); ' + fx(dl * 1.6, 2) + ' in. uses the point-load formula $PL^3/48EI$ with the total uniform load as if it were at midspan; ' + fx(dl * 12, 2) + ' in. leaves the load in kip/ft while converting the span to inches.',
      meta: { kind: kind, w: w, L: L, E: E, I: I, n: n },
    });
  };

  // =================== C7-10 Columns ===================
  const S7ENDS = [['fixed', 'free', 2.0], ['fixed', 'pinned', 0.7], ['fixed', 'fixed', 0.5], ['pinned', 'pinned', 1.0], ['pinned', 'fixed', 0.7]];
  const s7EndWords = function (c) {
    const b = c[0] === 'fixed' ? 'fixed against rotation and movement at the base' : 'pinned at the base', t = c[1] === 'free' ? 'free at the top (free to sway)' : c[1] === 'pinned' ? 'pinned and held in position at the top' : 'fixed and held in position at the top';
    return b + ' and ' + t;
  };
  // invented steel column section: A, Ix, Iy printed to 0.1, radii to 0.01 from the printed values
  function s7ColSection(r) {
    const A = r.step(9, 28, 0.5), ry = r.step(1.8, 3.6, 0.05), ratio = r.pick([2.4, 2.8, 3.2, 3.6, 4.2, 4.8, 5.4]);
    const Iy = roundTo(A * ry * ry, 1), Ix = roundTo(Iy * ratio, 1);
    return { A: A, Ix: Ix, Iy: Iy, rx: roundTo(Math.sqrt(Ix / A), 2), ry: roundTo(Math.sqrt(Iy / A), 2) };
  }
  const s7Pe = function (E, I, KL) { return Math.PI * Math.PI * E * I / (KL * KL); };
  // columns drawn side by side. each {L, base, top, brace, lab, id}
  function s7ColsFig(cols, title) {
    const n = cols.length, cellW = 560 / n, ybase = 266, maxL = Math.max.apply(null, cols.map(function (c) { return c.L; })), sc = Math.min(9, 180 / maxL), d = dw(640, 340, title);
    cols.forEach(function (c, i) {
      const cx = s7r(40 + cellW * (i + 0.5)), h = c.L * sc, yt = s7r(ybase - h);
      if (c.base === 'fixed') d.shapes.push(sRect(null, cx - 28, ybase, 56, 16, { fill: 'concrete', weight: 2 }));
      else { d.shapes.push(sPoly(null, [[cx, ybase], [cx - 15, ybase + 24], [cx + 15, ybase + 24]], { weight: 2 }), sLine(cx - 24, ybase + 24, cx + 24, ybase + 24, { weight: 2 })); }
      d.shapes.push(sLine(cx, ybase, cx, yt, { weight: 4 }));
      let ytop = yt;
      if (c.top === 'pinned') { d.shapes.push(sPoly(null, [[cx, yt], [cx - 13, yt - 20], [cx + 13, yt - 20]], { weight: 2 }), sLine(cx - 22, yt - 20, cx + 22, yt - 20, { weight: 2 })); ytop = yt - 20; }
      if (c.top === 'fixed') { d.shapes.push(sRect(null, cx - 28, yt - 16, 56, 16, { fill: 'concrete', weight: 2 })); ytop = yt - 16; }
      d.shapes.push(sArrow(cx, s7r(ytop - 40), cx, s7r(ytop - 3), { weight: 3 }), sText(cx + 8, s7r(ytop - 30), 'P', { size: 14 }));
      if (c.brace) {
        const ym = s7r(ybase - h / 2);
        d.shapes.push(sRect(null, cx + 26, ym - 22, 12, 44, { fill: 'concrete', weight: 2 }), sLine(cx, ym, cx + 26, ym, { weight: 3 }), sText(cx + 42, ym + 4, 'brace', { size: 12 }));
      }
      d.shapes.push(sDim(cx - 36, ybase, cx - 36, yt, s7Ft(c.L), 0), sText(cx, ybase + 46, c.lab || '', { anchor: 'middle' }));
      if (c.id) d.shapes.push(sRect(c.id, cx - 14, s7r(ytop - 40), 28, s7r(ybase - ytop + 40), { fill: 'none', weight: 1, dash: true }));
    });
    return d;
  }
  const s7Tpe = function (v) { return Math.max(0.1, Math.floor(4.9 * Math.abs(v)) / 1000); };

  G['C7-10'] = function (r) {
    const kind = r.pick(['euler', 'euler', 'slender', 'slender-table', 'hot-column', 'hot-column', 'mc-column', 'mc-column']);
    const site = r.pick(s7Sites), E = 29000;
    if (kind === 'hot-column') {
      const types = r.shuffle([['fixed', 'free', 2.0, false], ['fixed', 'pinned', 0.7, false], ['fixed', 'fixed', 0.5, false], ['pinned', 'pinned', 1.0, false], ['pinned', 'pinned', 1.0, true]]).slice(0, 4);
      const cols = types.map(function (t, i) { return { base: t[0], top: t[1], K: t[2], brace: t[3], L: r.step(10, 24, 2), lab: 'ABCD'[i], id: 'col-' + 'ABCD'[i] }; });
      cols.forEach(function (c) { c.KL = c.K * (c.brace ? c.L / 2 : c.L); });
      const srt = cols.slice().sort(function (a, b) { return b.KL - a.KL; });
      if (srt[0].KL < 1.1 * srt[1].KL) again();
      const d = s7ColsFig(cols, 'Four columns of the same section (not to scale)');
      const words = cols.map(function (c) { return 'Column ' + c.lab + ': ' + c.L + ' ft high, ' + s7EndWords([c.base, c.top]) + (c.brace ? ', with a brace at mid-height that stops sideways movement at that point (so the unbraced length is half the height)' : '') + ' ($K = ' + c.K + '$)'; }).join('; ');
      const best = srt[0], Iy = r.pick([60, 90, 120, 180]);
      return hot({
        prompt: 'Four steel columns in the ' + site + ' have the same section ($I = ' + Iy + '$ in.⁴ about the axis they buckle about, $E = 29{,}000$ ksi) and carry axial loads. ' + words + '. Each column buckles about the same axis, and the effective length factors $K$ are given for the end conditions. Click the column with the smallest Euler buckling load.',
        drawing: d, answer: [best.id],
        hints: ['All four columns have the same $E$ and $I$, so the Euler load $\\pi^2 EI/(KL)^2$ depends only on the effective length $KL$.', 'The longest effective length gives the smallest load; a brace halves the unbraced length of a pinned column.'],
        why: 'Effective lengths $KL$: ' + cols.map(function (c) { return c.lab + ' = ' + c.K + ' \\times ' + (c.brace ? c.L / 2 : c.L) + ' = ' + fx(c.KL, 1) + ' ft'; }).join('; ') + '. Since $P_e \\propto 1/(KL)^2$, column ' + best.lab + ' (largest $KL$, ' + fx(best.KL, 1) + ' ft) has the smallest Euler load: ' + fx(s7Pe(E, Iy, best.KL * 12), 0) + ' kips with $I = ' + Iy + '$ in.⁴.',
        meta: { kind: kind, cols: cols.map(function (c) { return { K: c.K, L: c.L, brace: c.brace, KL: c.KL }; }), answer: best.id },
      });
    }
    // the non-hotspot kinds redraw their own data until it suits the kind, so every kind keeps its share of items
    const s7c10body = function () {
      const sec = s7ColSection(r), L = r.step(12, 30, 2), et = r.pick(S7ENDS), K = et[2];
      const pgSec = 'a steel column with area $A = ' + sec.A + '$ in.², $I_x = ' + sec.Ix + '$ in.⁴, $I_y = ' + sec.Iy + '$ in.⁴ (so $r_x = ' + sec.rx + '$ in. and $r_y = ' + sec.ry + '$ in.)';
      if (kind === 'euler') {
        const KL = K * L * 12, Pe = s7Pe(E, sec.Iy, KL);
        if (Pe < 20 || Pe > 5000 || KL / sec.ry < 100) again();
        const d = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: false, lab: '' }], 'Column and its end conditions (not to scale)');
        return s7Num({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. It is ' + s7EndWords(et) + ', for which $K = ' + K + '$, and it has no intermediate bracing about either axis. Use Euler\u2019s formula for its elastic buckling load (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(d) + 'The figure shows the column with its end conditions and axial load. Find the Euler buckling load, in kips, ' + s7Say(1, 'kip') + '.',
          v: Pe, d: 1, mult: 1, unit: 'kips',
          hints: ['The column buckles about the axis with the smaller moment of inertia, because that axis has the smaller radius of gyration.', 'Use $P_e = \\pi^2 E I/(KL)^2$ with $KL$ in inches.'],
          why: 'Weak axis: $I_y = ' + sec.Iy + '$ in.⁴ (smaller than $I_x$). $KL = ' + K + ' \\times ' + L + ' \\times 12 = ' + fx(KL, 1) + '$ in. $P_e = \\pi^2(29{,}000)(' + sec.Iy + ')/(' + fx(KL, 1) + ')^2 = ' + fx(Pe, 1) + '$ kips. (About the strong axis it would be ' + fx(s7Pe(E, sec.Ix, KL), 1) + ' kips, so that axis does not govern.)',
          meta: { kind: kind, Iy: sec.Iy, Ix: sec.Ix, L: L, K: K, E: E },
        });
      }
      const braced = r.rand() < 0.7, Kx = K, Ky = K, KLx = Kx * L * 12, KLy = Ky * (braced ? L / 2 : L) * 12;
      const sx = KLx / sec.rx, sy = KLy / sec.ry, Px = s7Pe(E, sec.Ix, KLx), Py = s7Pe(E, sec.Iy, KLy), brTxt = braced ? 'A brace at mid-height prevents buckling about the weak (y) axis at that point, so the unbraced length about the weak axis is half the height; the strong (x) axis is unbraced over the full height.' : 'There is no intermediate bracing about either axis.';
      const endTxt = 'The column is ' + s7EndWords(et) + ', so $K = ' + K + '$ for both axes (a brace is treated as a pinned point, with the same $K$ on each part).';
      const d = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: braced, lab: '' }], 'Column and its end conditions (not to scale)');
      if (kind === 'slender') {
        const gv = Math.max(sx, sy);
        return s7Num({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + '. ' + endTxt + ' ' + brTxt + fig(d) + 'The figure shows the column with its end conditions' + (braced ? ' and its brace' : '') + '. Find the governing slenderness ratio $KL/r$ (the larger of the two axes), ' + s7Say(1) + '.',
          v: gv, d: 1, mult: 1,
          hints: ['Compute $KL/r$ for each axis with that axis\u2019s own unbraced length and radius of gyration.', 'The larger slenderness ratio governs, because it gives the lower buckling stress.'],
          why: 'Strong axis: $KL/r = ' + K + '(' + L * 12 + ')/' + sec.rx + ' = ' + fx(sx, 1) + '$. Weak axis: $KL/r = ' + K + '(' + fx(braced ? L * 6 : L * 12, 0) + ')/' + sec.ry + ' = ' + fx(sy, 1) + '$. The ' + (sx > sy ? 'strong' : 'weak') + ' axis governs: $KL/r = ' + fx(gv, 1) + '$.',
          meta: { kind: kind, rx: sec.rx, ry: sec.ry, L: L, K: K, braced: braced },
        });
      }
      if (kind === 'slender-table') {
        if (Math.min(KLx / sec.rx, KLy / sec.ry) < 100) again();
        const rows = [['Strong axis (x)', fx(L, 1), s7B(KLx, 1, 1), { v: roundTo(sx, 1), tol: Math.max(0.1, s7Tpe(sx)) }, { v: roundTo(Px, 1), tol: s7Tpe(Px) }],
          ['Weak axis (y)', fx(braced ? L / 2 : L, 1), s7B(KLy, 1, 1), { v: roundTo(sy, 1), tol: Math.max(0.1, s7Tpe(sy)) }, { v: roundTo(Py, 1), tol: s7Tpe(Py) }],
          ['Governing Euler load (kips)', '', '', '', { v: roundTo(Math.min(Px, Py), 1), tol: s7Tpe(Math.min(Px, Py)) }]];
        return s7Tb({
          prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. ' + endTxt + ' ' + brTxt + ' Use Euler\u2019s formula for its elastic buckling loads (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(d) + 'The figure shows the column with its end conditions' + (braced ? ' and its brace' : '') + '. Fill in, for each axis, the effective length $KL$ in inches, the slenderness ratio $KL/r$ and the Euler buckling load $\\pi^2 EI/(KL)^2$ in kips, then the governing Euler load. Round each entry ' + s7Say(1) + '.',
          header: ['Axis', 'Unbraced length (ft)', 'KL (in.)', 'KL/r', 'Euler load (kips)'], rows: rows,
          hints: ['The effective length is $K$ times the unbraced length for that axis, converted to inches.', 'The axis with the larger $KL/r$ (or the smaller Euler load) governs; the two criteria agree only if $I = A r^2$ holds for both axes.'],
          why: 'Strong axis: $KL = ' + fx(KLx, 1) + '$ in., $KL/r = ' + fx(sx, 1) + '$, $P_e = ' + fx(Px, 1) + '$ kips. Weak axis: $KL = ' + fx(KLy, 1) + '$ in., $KL/r = ' + fx(sy, 1) + '$, $P_e = ' + fx(Py, 1) + '$ kips. The smaller Euler load, ' + fx(Math.min(Px, Py), 1) + ' kips, governs (the ' + (Px < Py ? 'strong' : 'weak') + ' axis).',
          meta: { kind: kind, A: sec.A, Ix: sec.Ix, Iy: sec.Iy, rx: sec.rx, ry: sec.ry, L: L, K: K, braced: braced, E: E },
        });
      }
      // mc-column: the governing Euler load with a brace at mid-height about the weak axis
      const Lw = L / 2, gov = Math.min(Px, Py), govI = Px < Py ? sec.Ix : sec.Iy, govKL = Px < Py ? KLx : KLy;
      const bracedAll = true, KLy2 = K * Lw * 12, Py2 = s7Pe(E, sec.Iy, KLy2), gov2 = Math.min(Px, Py2), isX = Px < Py2;
      const vals = [gov2, Math.max(Px, Py2), s7Pe(E, isX ? sec.Ix : sec.Iy, (isX ? L : Lw) * 12), s7Pe(E, sec.Iy, K * L * 12)];
      if (K === 1 || Math.min(K * L * 12 / sec.rx, KLy2 / sec.ry) < 100) again();
      const dd = s7ColsFig([{ L: L, base: et[0], top: et[1], brace: true, lab: '' }], 'Column with a brace at mid-height (not to scale)');
      return s7Mc(r, {
        prompt: s7A(L, true) + ' ' + L + ' ft tall column in the ' + site + ' is ' + pgSec + ', with $E = 29{,}000$ ksi. It is ' + s7EndWords(et) + ' ($K = ' + K + '$ for both axes), and a brace at mid-height prevents buckling about the weak (y) axis at that point, so the unbraced length about the weak axis is ' + Lw + ' ft; about the strong axis it is ' + L + ' ft. Use Euler\u2019s formula for its elastic buckling loads (whether a design standard\u2019s inelastic curve would govern depends on the steel\u2019s yield stress, which this problem does not ask about).' + fig(dd) +
          'The figure shows the column, its end conditions and the brace. What is the Euler buckling load of the column?',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Compute the Euler load about each axis with that axis\u2019s own moment of inertia and unbraced length; the smaller load governs.', 'Do not assume the weak axis governs: the brace may make it stronger than the strong axis.'],
        why: 'Strong axis: $P_e = \\pi^2(29{,}000)(' + sec.Ix + ')/(' + K + ' \\times ' + L * 12 + ')^2 = ' + fx(Px, 1) + '$ kips. Weak axis, braced: $P_e = \\pi^2(29{,}000)(' + sec.Iy + ')/(' + K + ' \\times ' + Lw * 12 + ')^2 = ' + fx(Py2, 1) + '$ kips. The smaller, ' + fx(gov2, 1) + ' kips, governs (the ' + (isX ? 'strong' : 'weak') + ' axis). ' +
          fx(vals[1], 1) + ' kips is the load of the axis that does not govern; ' + fx(vals[2], 1) + ' kips ignores $K$ on the governing axis (pinned-pinned assumed); ' + fx(vals[3], 1) + ' kips uses the weak axis over the full height and ignores the brace.',
        meta: { kind: kind, Ix: sec.Ix, Iy: sec.Iy, L: L, K: K, E: E },
      });
    };
    for (let t = 0; t < 120; t++) { try { return s7c10body(); } catch (e) { if (e !== RETRY) throw e; } }
    again();
  };

  // =================== C7-11 Load combinations ===================
  function s7Lrfd(D, L, S) {
    return [1.4 * D, 1.2 * D + 1.6 * L + 0.5 * S, 1.2 * D + 1.6 * S + L];
  }
  function s7Asd(D, L, S) {
    return [D + L, D + S, D + 0.75 * L + 0.75 * S];
  }
  const S7LRFD_TXT = 'Use these combinations: $1.4D$, $1.2D + 1.6L + 0.5S$ and $1.2D + 1.6S + L$.';
  const S7ASD_TXT = 'Use these allowable stress design combinations: $D + L$, $D + S$ and $D + 0.75L + 0.75S$.';
  function s7LoadsTxt(D, L, S) {
    return 'dead load $D = ' + D + '$ kips, live load $L = ' + L + '$ kips and snow load $S = ' + S + '$ kips';
  }
  function s7Top2(a) { const s = a.slice().sort(function (x, y) { return y - x; }); return s[0] >= 1.03 * s[1]; }

  G['C7-11'] = function (r) {
    const kind = r.pick(['governing', 'governing', 'uplift', 'llr', 'llr', 'combo-table', 'asd', 'mc-combo', 'mc-combo']);
    const site = r.pick(s7Sites);
    const D = r.step(8, 40, 1), L = r.step(6, 50, 1), S = r.step(4, 36, 1);
    if (kind === 'governing' || kind === 'combo-table' || kind === 'mc-combo') {
      const c = s7Lrfd(D, L, S), gov = Math.max(c[0], c[1], c[2]), gi = c.indexOf(gov);
      if (!s7Top2(c)) again();
      const names = ['1.4D', '1.2D + 1.6L + 0.5S', '1.2D + 1.6S + L'];
      const base = 'A column in the ' + site + ' carries ' + s7LoadsTxt(D, L, S) + '. ' + S7LRFD_TXT + ' ';
      const why = 'Combination 1: $1.4(' + D + ') = ' + fx(c[0], 1) + '$. Combination 2: $1.2(' + D + ') + 1.6(' + L + ') + 0.5(' + S + ') = ' + fx(c[1], 1) + '$. Combination 3: $1.2(' + D + ') + 1.6(' + S + ') + ' + L + ' = ' + fx(c[2], 1) + '$. The largest is ' + fx(gov, 1) + ' kips, from $' + names[gi] + '$';
      if (kind === 'governing') {
        return s7Num({
          prompt: base + 'Find the required strength (the largest factored load), ' + s7Say(1, 'kip') + '.',
          v: gov, d: 1, mult: 1, unit: 'kips',
          hints: ['Evaluate all three combinations with the same loads.', 'The required strength is the largest of the three.'],
          why: why + '.', meta: { kind: kind, D: D, L: L, S: S },
        });
      }
      if (kind === 'combo-table') {
        const rows = [0, 1, 2].map(function (i) { return [names[i], s7B(c[i], 1, 1)]; });
        rows.push(['Governing (largest)', s7B(gov, 1, 1)]);
        return s7Tb({
          prompt: base + 'Fill in each factored load, ' + s7Say(1, 'kip') + ', and the governing value.',
          header: ['Combination', 'Factored load (kips)'], rows: rows,
          hints: ['Multiply each load by its factor and add.', 'The governing value is the largest of the three.'],
          why: why + '.', meta: { kind: kind, D: D, L: L, S: S },
        });
      }
      const vals = [gov, D + L + S, 1.2 * D + 1.6 * L + 1.6 * S, c.slice().sort(function (x, y) { return y - x; })[1]];
      return s7Mc(r, {
        prompt: base + 'What is the required strength?',
        vals: vals, d: 1, fmt: function (v) { return fx(v, 1) + ' kips'; },
        hints: ['Compute all three combinations before choosing.', 'The factors apply to each load separately; the sum of the unfactored loads is not a combination.'],
        why: why + '. ' + fx(vals[1], 1) + ' kips is the unfactored sum; ' + fx(vals[2], 1) + ' kips applies the factor 1.6 to both live and snow loads together, which no combination does; ' + fx(vals[3], 1) + ' kips is the second-largest combination, not the governing one.',
        meta: { kind: kind, D: D, L: L, S: S },
      });
    }
    if (kind === 'asd') {
      const c = s7Asd(D, L, S), gov = Math.max(c[0], c[1], c[2]);
      if (!s7Top2(c)) again();
      const A = r.step(2, 6, 0.5), sig = gov / A;
      const names = ['D + L', 'D + S', 'D + 0.75L + 0.75S'];
      return s7Num({
        prompt: 'A short column in the ' + site + ' carries service ' + s7LoadsTxt(D, L, S) + ' and has a cross-sectional area of ' + A + ' in.². ' + S7ASD_TXT + ' Find the stress in the column under the governing combination, in ksi, ' + s7Say(2, 'ksi') + '.',
        v: sig, d: 2, mult: 1, unit: 'ksi',
        hints: ['Find the governing load first: evaluate all three combinations with the service loads.', 'Stress is the governing load divided by the area.'],
        why: '$D + L = ' + fx(c[0], 2) + '$, $D + S = ' + fx(c[1], 2) + '$, $D + 0.75L + 0.75S = ' + fx(c[2], 2) + '$ kips. The largest is ' + fx(gov, 2) + ' kips ($' + names[c.indexOf(gov)] + '$), so $\\sigma = ' + fx(gov, 2) + '/' + A + ' = ' + fx(sig, 2) + '$ ksi.',
        meta: { kind: kind, D: D, L: L, S: S, A: A },
      });
    }
    if (kind === 'uplift') {
      const Dr = r.step(6, 30, 1), W = r.step(Math.ceil(0.9 * Dr + 4), Math.ceil(0.9 * Dr + 30), 1);
      const net = W - 0.9 * Dr;
      return s7Num({
        prompt: 'The roof of the ' + site + ' is held down at one column by a dead load of $D = ' + Dr + '$ kips, and wind suction pulls it up with $W = ' + W + '$ kips. For uplift, use the combination $0.9D + 1.0W$, with $W$ acting upward and $D$ downward. Find the net upward force the connection must resist, ' + s7Say(1, 'kip') + '.',
        v: net, d: 1, mult: 1, unit: 'kips',
        hints: ['The dead load helps here: reduce it by the factor 0.9.', 'Net uplift is the wind force minus the reduced dead load.'],
        why: 'Reduced dead load $0.9(' + Dr + ') = ' + fx(0.9 * Dr, 2) + '$ kips downward. Net uplift $= ' + W + ' - ' + fx(0.9 * Dr, 2) + ' = ' + fx(net, 1) + '$ kips. (Using $1.2D$ would give ' + fx(W - 1.2 * Dr, 1) + ' kips and understate the uplift.)',
        meta: { kind: kind, D: Dr, W: W },
      });
    }
    // llr
    const L0 = r.pick([40, 50, 60, 80, 100]), KLL = r.pick([1, 2, 4]), AT = r.step(150, 900, 50), fl = r.pick([1, 2, 3, 4]);
    const lim = fl >= 2 ? 0.4 : 0.5, f = 0.25 + 15 / Math.sqrt(KLL * AT);
    if (KLL * AT < 500 || f > 0.95) again();
    const Lr = L0 * Math.max(f, lim);
    if (f < lim) again();
    const supp = fl === 1 ? 'the member supports one floor, so the reduced load may not be less than $0.5L_0$' : 'the member supports ' + fl + ' floors, so the reduced load may not be less than $0.4L_0$';
    return s7Num({
      prompt: 'A member in the ' + site + ' supports a tributary area of $A_T = ' + AT + '$ ft² with an unreduced live load $L_0 = ' + L0 + '$ psf. Use the reduction $L = L_0\\left(0.25 + \\dfrac{15}{\\sqrt{K_{LL} A_T}}\\right)$ with $K_{LL} = ' + KLL + '$ (use these values for the problem); ' + supp + '. Find the reduced live load, in psf, ' + s7Say(1, 'psf') + '.',
      v: Lr, d: 1, mult: 1, unit: 'psf',
      hints: ['Compute $K_{LL}A_T$, take its square root, and divide 15 by it.', 'Check the result against the lower limit on the reduced load.'],
      why: '$K_{LL}A_T = ' + KLL * AT + '$, $\\sqrt{K_{LL}A_T} = ' + fx(Math.sqrt(KLL * AT), 2) + '$, factor $= 0.25 + 15/' + fx(Math.sqrt(KLL * AT), 2) + ' = ' + fx(f, 3) + '$, which exceeds the limit ' + lim + '. $L = ' + L0 + ' \\times ' + fx(f, 3) + ' = ' + fx(Lr, 1) + '$ psf.',
      meta: { kind: kind, L0: L0, KLL: KLL, AT: AT, fl: fl },
    });
  };

  // =================== C7-12 Rules of thumb ===================
  const S7SYS = [['Wood joists', 8, 16], ['One-way concrete slab', 17, 26], ['Steel beams', 27, 45], ['Steel trusses', 46, 120]];
  const S7MEM = [['Steel beam', 20, 16, 40], ['Steel girder', 15, 24, 44], ['One-way slab', 28, 10, 24], ['Truss', 12, 40, 100]];

  G['C7-12'] = function (r) {
    const kind = r.pick(['clear-height', 'joists', 'column-area', 'depth-table', 'depth-table', 'span-mc', 'span-mc', 'hot-bay', 'hot-bay', 'beam-depth']);
    const site = r.pick(s7Sites);
    if (kind === 'beam-depth') {
      const m = r.pick(S7MEM.slice(0, 3)), Ls = r.step(m[2], m[3], 2), dep = Ls * 12 / m[1];
      return s7Num({
        prompt: 'For schematic design of the ' + site + ', use a span-to-depth ratio of $L/d = ' + m[1] + '$ (a value to use for the problem) for a ' + m[0].toLowerCase() + '. The member spans ' + Ls + ' ft. Find the estimated depth, in inches, ' + s7Say(1, 'in.') + '.',
        v: dep, d: 1, mult: 1, unit: 'in.',
        hints: ['Convert the span to inches before dividing.', 'Depth equals the span in inches divided by the ratio.'],
        why: '$d = ' + Ls + ' \\times 12/' + m[1] + ' = ' + fx(dep, 2) + '$ in., so about ' + fx(dep, 1) + ' in.',
        meta: { kind: kind, L: Ls, ratio: m[1] },
      });
    }
    if (kind === 'clear-height') {
      const H = r.pick([12, 13, 14, 15]), t = r.pick([4, 5, 6, 8]), Ls = r.step(24, 40, 2), ratio = r.pick([18, 20, 22, 24]), z = r.step(8, 18, 2);
      const dep = Ls * 12 / ratio, clear = H * 12 - t - dep - z;
      const d = dw(640, 300, 'Section through one floor (not to scale)');
      d.shapes.push(sRect(null, 120, 60, 300, 22, { weight: 2 }), sRect(null, 120, 82, 300, 40, { weight: 2 }), sRect(null, 120, 122, 300, 26, { dash: true, weight: 1 }),
        sDim(90, 60, 90, 230, s7Ft(H) + ' floor to floor', 0), sText(440, 74, 'slab ' + t + '\u2033', { size: 14 }), sText(440, 106, 'beam depth', { size: 14 }), sText(440, 140, 'ceiling and services ' + z + '\u2033', { size: 14 }),
        sLine(120, 230, 420, 230, { weight: 3 }), sLine(120, 60, 420, 60, { weight: 3 }));
      return s7Num({
        prompt: 'A floor in the ' + site + ' is ' + H + ' ft from floor to floor. The floor structure is ' + s7A(t) + ' ' + t + ' in. slab on beams that span ' + Ls + ' ft with a depth of $L/' + ratio + '$ (a value to use for the problem), and ' + z + ' in. below the beams holds the ceiling and services.' + fig(d) + 'The figure shows the layers within the floor-to-floor height. Find the clear height from the finished floor to the ceiling, in inches, ' + s7Say(1, 'in.') + '.',
        v: clear, d: 1, mult: 1, unit: 'in.',
        hints: ['The beam depth is its span in inches divided by the ratio.', 'Subtract the slab, the beam and the ceiling zone from the floor-to-floor height in inches.'],
        why: 'Beam depth $= ' + Ls + ' \\times 12/' + ratio + ' = ' + fx(dep, 2) + '$ in. Floor to floor $= ' + H + ' \\times 12 = ' + H * 12 + '$ in. Clear $= ' + H * 12 + ' - ' + t + ' - ' + fx(dep, 2) + ' - ' + z + ' = ' + fx(clear, 1) + '$ in.',
        meta: { kind: kind, H: H, t: t, L: Ls, ratio: ratio, z: z },
      });
    }
    if (kind === 'joists') {
      const W = r.step(12, 40, 2), s = r.pick([12, 16, 19.2, 24]), n = s7Ceil(W * 12 / s) + 1;
      return s7Num({
        prompt: 'Floor joists in the ' + site + ' are spaced ' + s + ' in. on center across a bay that is ' + W + ' ft wide. The first joist sits at one edge of the bay and the last at the other edge; the spacing may be reduced slightly so the last joist lands on the edge. How many joists does the bay need? Give a whole number.',
        v: n, d: 0, tol: '0', unit: 'joists',
        hints: ['Convert the bay width to inches and divide by the spacing.', 'Round the number of spaces up to a whole number, then add one for the joist at the start.'],
        why: 'Spaces $= ' + W + ' \\times 12/' + s + ' = ' + fx(W * 12 / s, 2) + '$, rounded up to ' + (n - 1) + '. Joists $= ' + (n - 1) + ' + 1 = ' + n + '$.',
        meta: { kind: kind, W: W, s: s },
      });
    }
    if (kind === 'column-area') {
      const w = r.pick([100, 120, 150, 180]), a = r.step(18, 32, 2), b = r.step(18, 32, 2), fl = r.int(2, 8), fa = r.pick([6, 8, 10, 12]);
      const P = w * a * b * fl / 1000, A = P / fa;
      return s7Num({
        prompt: 'An interior column in the ' + site + ' supports a tributary area of ' + a + ' ft by ' + b + ' ft on each of ' + fl + ' floors, with a total load of ' + w + ' psf on every floor (roof included). For a preliminary size, use an average axial stress of ' + fa + ' ksi (a value to use for the problem). Find the required cross-sectional area, in square inches, ' + s7Say(1, 'in.²') + '.',
        v: A, d: 1, mult: 1, unit: 'in.²',
        hints: ['Column load = load per square foot × tributary area × number of floors, in kips.', 'Area equals the load divided by the stress.'],
        why: '$P = ' + w + ' \\times ' + a + ' \\times ' + b + ' \\times ' + fl + '/1000 = ' + fx(P, 2) + '$ kips. $A = P/\\sigma = ' + fx(P, 2) + '/' + fa + ' = ' + fx(A, 2) + '$ in.²',
        meta: { kind: kind, w: w, a: a, b: b, fl: fl, f: fa },
      });
    }
    if (kind === 'depth-table') {
      const ms = r.shuffle(S7MEM.slice()).slice(0, 4);
      const rows = ms.map(function (m) { const Ls = r.step(m[2], m[3], 2); return [m[0], String(Ls), String(m[1]), s7B(Ls * 12 / m[1], 1, 1)]; });
      return s7Tb({
        prompt: 'For schematic design of the ' + site + ', estimate each member\u2019s depth from its span and the span-to-depth ratio given (values to use for the problem). Fill in each depth, in inches, ' + s7Say(1, 'in.') + '.',
        header: ['Member', 'Span (ft)', 'Ratio L/d', 'Depth (in.)'], rows: rows,
        hints: ['Convert each span to inches.', 'Depth equals the span in inches divided by the ratio.'],
        why: rows.map(function (q) { return q[0] + ': $' + q[1] + ' \\times 12/' + q[2] + ' = ' + fx(q[3].v, 1) + '$ in.'; }).join(' '),
        meta: { kind: kind, rows: rows.map(function (q) { return { span: +q[1], ratio: +q[2] }; }) },
      });
    }
    if (kind === 'span-mc') {
      const i = r.int(0, 3), sp = r.int(S7SYS[i][1], S7SYS[i][2]);
      const txt = S7SYS.map(function (q) { return q[0] + ' ' + q[1] + ' to ' + q[2] + ' ft'; }).join('; ');
      return mc(r, {
        prompt: 'For the ' + site + ', a structural engineer lists the spans each system suits (values to use for the problem): ' + txt + '. A bay must span ' + sp + ' ft. Which system suits it?',
        right: S7SYS[i][0], wrong: S7SYS.filter(function (_, j) { return j !== i; }).map(function (q) { return q[0]; }),
        hints: s7Hints(['Compare the span with each range in the list.', 'Only one range contains the span.']),
        why: s7Clean('The span ' + sp + ' ft lies in the range ' + S7SYS[i][1] + ' to ' + S7SYS[i][2] + ' ft of ' + S7SYS[i][0].toLowerCase() + '. ' + S7SYS.filter(function (_, j) { return j !== i; }).map(function (q) { return q[0] + ' (' + q[1] + ' to ' + q[2] + ' ft): ' + (sp > q[2] ? 'too short a range for a span this long' : 'meant for longer spans than this'); }).join('; ') + '.'),
        meta: { kind: kind, span: sp, systems: S7SYS.map(function (q) { return { name: q[0], lo: q[1], hi: q[2] }; }), right: S7SYS[i][0] },
      });
    }
    // hot-bay: six bays, each with a member type and span; click the one needing the deepest member
    const bays = [];
    for (let k = 0; k < 6; k++) { const m = r.pick(S7MEM.slice(0, 3)); bays.push({ type: m[0], ratio: m[1], span: r.step(m[2], m[3], 2) }); }
    bays.forEach(function (b) { b.dep = b.span * 12 / b.ratio; });
    const srt = bays.slice().sort(function (a, b) { return b.dep - a.dep; });
    if (srt[0].dep < 1.08 * srt[1].dep) again();
    const bi = bays.indexOf(srt[0]), d = dw(640, 300, 'Framing plan: six bays (not to scale)');
    bays.forEach(function (b, k) {
      const col = k % 3, row = Math.floor(k / 3), x = 30 + col * 200, y = 40 + row * 120;
      d.shapes.push(sRect(null, x, y, 190, 110, { weight: 2 }), sZone('bay-' + (k + 1), x + 4, y + 4, 182, 102, {}),
        sText(x + 95, y + 50, 'Bay ' + (k + 1), { anchor: 'middle', size: 16 }), sText(x + 95, y + 78, b.type + ', ' + b.span + ' ft', { anchor: 'middle', size: 14 }));
    });
    return hot({
      prompt: 'In the ' + site + ', each bay of the framing plan is framed with the member shown and spans the length given. Use these span-to-depth ratios (values to use for the problem): steel beam $L/20$, steel girder $L/15$, one-way slab $L/28$. Click the bay whose member needs the deepest section by this rule.',
      drawing: d, answer: ['bay-' + (bi + 1)],
      hints: ['Depth in inches equals the span in inches divided by the ratio for that member type.', 'A long span does not always need the deepest member: a girder\u2019s smaller ratio makes it deeper than a beam of the same span.'],
      why: bays.map(function (b, k) { return 'Bay ' + (k + 1) + ': $' + b.span + ' \\times 12/' + b.ratio + ' = ' + fx(b.dep, 1) + '$ in.'; }).join(' ') + ' The deepest is bay ' + (bi + 1) + ', at ' + fx(srt[0].dep, 1) + ' in.',
      meta: { kind: kind, bays: bays.map(function (b) { return { span: b.span, ratio: b.ratio }; }), answer: 'bay-' + (bi + 1) },
    });
  };
