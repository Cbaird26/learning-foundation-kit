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
    const X0 = 70, X1 = 570, s = (X1 - X0) / o.L, y = o.y0 || 150, d = dw(640, o.h || 270, o.title || 'Beam (loads not to scale)');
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
    (o.loads || []).forEach(function (l) {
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
        const x = px(l.x);
        d.shapes.push(sArrow(x, y - 108, x, y - 4, { weight: 3 }));
        d.shapes.push(sText(s7r(s7Clamp(x, l.lab.length, 16, 8, 632)), y - 120, l.lab, { anchor: 'middle' }));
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
      const yy = y + 66;
      for (let k = 0; k < st.length - 1; k++) d.shapes.push(sDim(px(st[k]), yy, px(st[k + 1]), yy, s7Ft(st[k + 1] - st[k]), 0));
      if (st.length > 2) d.shapes.push(sDim(px(st[0]), yy + 36, px(st[st.length - 1]), yy + 36, s7Ft(st[st.length - 1] - st[0]), 0));
    }
    return d;
  }

  // =================== C7-01 Loads and load paths ===================
  const s7Sites = ['Harbor Street Library', 'Maple Court Clinic', 'Cedar Flats Housing', 'Riverside Community Center', 'Linden Avenue School', 'Northgate Fire Station',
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
    const X0 = 100, X1 = 540, k = Math.min(9, 120 / (2 * sp)), d = dw(640, 270, 'Floor framing plan: three beams between two girders (not to scale)');
    const y0 = 80, h = sp * k, px = function (x) { return X0 + x * (X1 - X0) / L; };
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
        why: 'Tributary area for ' + pos + ' column: ' + (pos === 'interior' ? '$a \\times b$' : pos === 'edge' ? '$a \\times b/2$' : '$(a/2)(b/2)$') + ' $= ' + tnum(AT, 1) + '$ ft². Load per square foot through the building: ' + nf + ' floors $\\times$ (' + Df + ' + ' + Lf + ') = ' +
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
          'Fill in the weight of each layer and the total dead load, in psf, then the line load on one joist spaced ' + sp + ' in. on center, in plf (the total in psf times the joist spacing in feet). Round each entry ' + s7Say(1) + '.',
        header: ['Layer', 'Thickness (in.)', 'Unit weight (pcf)', 'Weight'], rows: rows,
        hints: ['A layer 6 in. thick at 100 pcf weighs $100 \\times (6/12) = 50$ psf: thickness in feet times unit weight.', 'Add the layer weights for the total in psf; the joist\u2019s tributary width is its spacing, so multiply the total by the spacing in feet.'],
        why: pcfL.map(function (l) { return l.name + ': $(' + fx(l.t, 3).replace(/0+$/, '').replace(/\.$/, '') + '/12)(' + l.pcf + ') = ' + fx(l.w, 1) + '$ psf'; }).join('; ') + '. The given layers add ' + fx(s7Sum(layers.filter(function (l) { return l.t == null; }).map(function (l) { return l.w; })), 1) +
          ' psf. Total dead load $= ' + fx(tot, 1) + '$ psf. The joist spacing is ' + sp + '/12 = ' + fx(sp / 12, 3) + ' ft, so the line load is $' + fx(tot, 1) + ' \\times ' + fx(sp / 12, 3) + ' = ' + fx(line, 1) + '$ plf.',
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
          'Load on a girder segment = length $\\times$ tributary width $\\times$ ' + p + ' psf. ' + sorted.slice(0, 3).map(function (c) { return 'line ' + c.id[4] + ' from ' + c.id[5] + ' to ' + c.id[6] + ': ' + fx(c.v, 1) + ' kips'; }).join(', ') + ' (the largest three). ' +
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
    fs.forEach(function (f, k) {
      const len = 70 + 60 * f.F / mx, c = Math.cos(f.a * S7D2R), s = Math.sin(f.a * S7D2R), hx = ox + len * c, hy = oy - len * s;
      d.shapes.push(sArrow(ox, oy, s7r(hx), s7r(hy), { weight: 3 }));
      const lab = 'F' + (k + 1) + ' = ' + f.F + ' kips';
      const right = c >= 0, tx = hx + (right ? 8 : -8), ty = hy + (s >= 0 ? -8 : 12);
      d.shapes.push(sText(s7r(Math.max(8, Math.min(632, tx))), s7r(ty), lab, { anchor: right ? 'start' : 'end', size: 14 }));
      const ref = c >= 0 ? 0 : 180, ang = [f.a, 180 - f.a, f.a - 180, 360 - f.a][f.a < 90 ? 0 : f.a < 180 ? 1 : f.a < 270 ? 2 : 3];
      const midA = (ref + (f.a > 180 && c >= 0 ? f.a - 360 : f.a)) / 2, rr = 54;
      d.shapes.push(sText(s7r(ox + rr * Math.cos(midA * S7D2R) + (c >= 0 ? 4 : -4)), s7r(oy - rr * Math.sin(midA * S7D2R)), ang + '\u00b0', { anchor: c >= 0 ? 'start' : 'end', size: 13 }));
    });
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(ox - 10, oy + 24, 'O', { anchor: 'end', size: 14 }));
    return d;
  }

  // a post with a force applied at P, (x, y) feet from the base O
  function s7MomentFig(x, y, F, a) {
    const d = dw(640, 350, 'A force applied to a post (not to scale)'), s = Math.min(22, 170 / y, 250 / x), ox = 150, oy = 285;
    const px = ox + x * s, py = oy - y * s, c = Math.cos(a * S7D2R), sn = Math.sin(a * S7D2R);
    d.shapes.push(sLine(ox - 40, oy, ox + 40, oy, { weight: 2 }), sLine(ox, oy, ox, s7r(py - 20), { weight: 4 }));
    d.shapes.push(sLine(ox, s7r(py), s7r(px), s7r(py), { weight: 3 }));
    d.shapes.push(sCircle(null, ox, oy, 4, { fill: 'solid', weight: 1 }), sText(ox - 12, oy + 18, 'O', { anchor: 'end', size: 14 }));
    d.shapes.push(sCircle(null, s7r(px), s7r(py), 4, { fill: 'solid', weight: 1 }), sText(s7r(px + (c >= 0 ? -14 : 14)), s7r(py + 16), 'P', { anchor: c >= 0 ? 'end' : 'start', size: 14 }));
    d.shapes.push(sArrow(s7r(px), s7r(py), s7r(px + 80 * c), s7r(py - 80 * sn), { weight: 3 }));
    d.shapes.push(sText(s7r(Math.max(8, Math.min(632, px + 80 * c + (c >= 0 ? 8 : -8)))), s7r(py - 80 * sn + (sn >= 0 ? -8 : 14)), 'F = ' + F + ' kips', { anchor: c >= 0 ? 'start' : 'end', size: 14 }));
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
      d.shapes.push(sText(s7r(ax - 12), s7r(ay + 4), 'A', { anchor: 'end' }), sText(s7r(bx + 12), s7r(by + 4), 'B', { anchor: 'start' }), sText(cx + 10, cy - 12, 'C', {}));
      d.shapes.push(sArrow(cx, cy, cx, cy + 70, { weight: 3 }), sText(cx + 10, cy + 60, 'W = ' + W + ' kips', {}));
      d.shapes.push(sLine(cx - 120, cy, cx - 40, cy, { weight: 1, dash: true }), sLine(cx + 40, cy, cx + 120, cy, { weight: 1, dash: true }));
      d.shapes.push(sText(cx - 50, cy + 16, al + '\u00b0', { anchor: 'end', size: 14 }), sText(cx + 50, cy + 16, be + '\u00b0', { anchor: 'start', size: 14 }));
      const T = askA ? TA : TB;
      return s7Num({
        prompt: 'A ' + W + '-kip lighting truss for the ' + site + ' lobby hangs from point C, where two cables meet. Cable AC runs up and to the left to a ceiling anchor at A, ' + al + '\u00b0 above the horizontal, and cable BC runs up and to the right to an anchor at B, ' + be + '\u00b0 above the horizontal. Ignore the weight of the cables.' + fig(d) +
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
      prompt: 'A canopy over the entrance of the ' + site + ' is held out from a wall by a horizontal steel strut, ' + Lb + ' ft long, pinned to the wall at one end. A cable runs from the free end of the strut up to the wall, making an angle of ' + th + '\u00b0 with the horizontal strut. A ' + W +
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
  function s7LoadWords(loads) {
    return loads.map(function (l) {
      return l[0] === 'w' ? 'a uniform load of ' + l[3] + ' kip/ft from ' + l[1] + ' ft to ' + l[2] + ' ft from the left end' : 'a ' + l[2] + '-kip point load at ' + l[1] + ' ft from the left end';
    }).join(', ');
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
      const desc = 'A steel beam over the lobby of the ' + site + ' spans ' + L + ' ft between a pin support at A (left end) and a roller support at B (right end). It carries ' + s7LoadWords(loads) + '. The beam\u2019s own weight is included in the loads.';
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
          (two ? ', a ' + P2 + '-kip point load ' + x2 + ' ft from A' : '') + ' and a ' + P + '-kip point load at the free end (the beam\u2019s weight is included).' + fig(fg) +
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
        prompt: 'A cantilevered steel canopy beam at the ' + site + ' is built into a concrete wall at its left end and is free at the right end, ' + L + ' ft away. It carries a uniform load of ' + w + ' kip/ft over its full length and a ' + P + '-kip point load ' + xp + ' ft from the wall (beam weight included).' + fig(fg) +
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
    const d = dw(640, 350, 'Three separate beams on their supports (loads not to scale)'), X0 = 110, sc = 480 / 30;
    spans.forEach(function (sp, k) {
      const y = 88 + 108 * k, x1 = X0 + sp.L * sc, xp = X0 + sp.a * sc;
      d.shapes.push(sText(8, y + 4, 'Beam ' + (k + 1), { size: 14 }));
      const n = Math.max(3, Math.round((x1 - X0) / 36));
      for (let j = 0; j <= n; j++) { const x = s7r(X0 + j * (x1 - X0) / n); d.shapes.push(sArrow(x, y - 28, x, y - 3, { weight: 1 })); }
      d.shapes.push(sLine(X0, y - 28, s7r(x1), y - 28, { weight: 1 }), sLine(X0, y, s7r(x1), y, { weight: 4 }));
      d.shapes.push(sArrow(s7r(xp), y - 66, s7r(xp), y - 4, { weight: 3 }), sText(s7r(xp > 440 ? xp - 8 : xp + 8), y - 58, 'P = ' + sp.P + ' kips', { size: 13, anchor: xp > 440 ? 'end' : 'start' }));
      d.shapes.push(xp < (X0 + x1) / 2 ? sText(s7r(x1), y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13, anchor: 'end' }) : sText(X0, y - 38, 'w = ' + sp.w + ' kip/ft', { size: 13 }));
      d.shapes.push(sPoly('s' + (2 * k + 1), [[X0, y + 2], [X0 - 15, y + 26], [X0 + 15, y + 26]], { weight: 2 }), sCircle('s' + (2 * k + 2), s7r(x1), y + 14, 12, { weight: 2 }));
      d.shapes.push(sDim(X0, y + 40, s7r(x1), y + 40, s7Ft(sp.L), 0));
    });
    const best = srt[0];
    const lst = spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ' spans ' + sp.L + ' ft and carries ' + sp.w + ' kip/ft over its whole span and a ' + sp.P + '-kip point load ' + sp.a + ' ft from its left support'; }).join('; ');
    return hot({
      prompt: 'Three separate simple beams in the ' + site + ' are each carried by a pin at the left end and a roller at the right end. ' + lst + '. Beam weights are included. Click the support that has the largest vertical reaction of the six.',
      drawing: d, answer: [best.id],
      hints: ['Each beam is its own free body: find both reactions of each beam by moments about one support and the total load.', 'The uniform load splits equally; the point load splits in proportion to its distance from the opposite support.'],
      why: spans.map(function (sp, k) { return 'Beam ' + (k + 1) + ': left ' + fx(bs[k].reactions.A, 1) + ' kips, right ' + fx(bs[k].reactions.B, 1) + ' kips'; }).join('; ') + '. The largest is ' + fx(best.v, 1) + ' kips at the ' + (best.side === 'L' ? 'left (pin)' : 'right (roller)') + ' support of Beam ' + (best.k + 1) + '. Each reaction is $wL/2$ plus the point load times its distance from the other support over $L$.',
      meta: { kind: kind, spans: spans, answer: best.id },
    });
  };
