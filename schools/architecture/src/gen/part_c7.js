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
        prompt: 'A ' + (nf + 1) + '-story building for the ' + site + ' has a regular grid of bays ' + s7Ft(a) + ' by ' + s7Ft(b) + ' (the figure shows two bays each way; the column in question is the solid square). ' +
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
