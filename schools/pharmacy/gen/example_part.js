  // ---------- example (a pattern to follow; not part of the site) ----------
  // Every top-level name starts with the part's prefix (here ex). One generator per lesson, keyed by lesson id.

  // a simply supported beam of span L (ft) with a uniform load w (kip/ft) over the whole span and a point load P (kips) at a (ft)
  function exBeamFig(L, a, P, w) {
    const X0 = 50, X1 = 590, y = 130, s = (X1 - X0) / L, xp = X0 + a * s;
    const d = dw(640, 250, 'Simply supported beam (loads not to scale)');
    for (let k = 0; k <= 12; k++) { const x = X0 + k * (X1 - X0) / 12; d.shapes.push(sArrow(x, y - 34, x, y - 3, { weight: 1 })); }
    d.shapes.push(sLine(X0, y - 34, X1, y - 34, { weight: 1 }));
    // the uniform load's label at the end away from the point load, so that the two never cross
    d.shapes.push(xp < (X0 + X1) / 2 ? sText(X1, y - 48, 'w = ' + w + ' kip/ft', { anchor: 'end' }) : sText(X0, y - 48, 'w = ' + w + ' kip/ft', {}));
    d.shapes.push(sArrow(xp, y - 100, xp, y - 38, { weight: 3 }));
    d.shapes.push(sText(xp + 10, y - 92, 'P = ' + P + ' kips', {}));
    d.shapes.push(sLine(X0, y, X1, y, { weight: 4 }));
    d.shapes.push(sPoly(null, [[X0, y + 2], [X0 - 13, y + 24], [X0 + 13, y + 24]], { weight: 2 }));
    d.shapes.push(sCircle(null, X1, y + 13, 11, { weight: 2 }));
    d.shapes.push(sText(X0 - 4, y + 40, 'A', { anchor: 'middle' }));
    d.shapes.push(sText(X1 + 4, y + 40, 'B', { anchor: 'middle' }));
    d.shapes.push(sDim(X0, y + 58, xp, y + 58, ftin(a), 0));
    d.shapes.push(sDim(X0, y + 92, X1, y + 92, ftin(L), 0));
    return d;
  }

  // wall layers: name, R-value per the prompt, drawing fill, letter
  const exLayers = [
    ['gypsum board', 0.45, 'gypsum'], ['batt insulation', 13, 'insulation'], ['plywood sheathing', 0.62, 'plywood'],
    ['rigid insulation', 5, 'rigid'], ['air space', 0.9, 'none'], ['brick veneer', 0.4, 'brick']];

  // a wall section with each layer a clickable rect; thin layers drawn at least 28 units wide (not to scale)
  function exWallFig(layers) {
    const d = dw(640, 300, 'Wall section, inside at left (not to scale)');
    const tot = layers.reduce(function (t, l) { return t + l.w; }, 0);
    let x = 110;
    layers.forEach(function (l, k) {
      const wpx = Math.max(28, 380 * l.w / tot);
      d.shapes.push(sRect(l.id, x, 50, wpx, 200, { fill: l.fill, weight: 2, label: 'ABCDEF'[k] }));
      x += wpx;
    });
    d.shapes.push(sText(20, 150, 'Inside', {}));
    d.shapes.push(sText(x + 14, 150, 'Outside', {}));
    return d;
  }

  G['EX-01'] = function (r) {
    const kind = r.pick(['reaction', 'mmax-mc', 'profile', 'hot-dew']);
    if (kind === 'reaction' || kind === 'mmax-mc') {
      const L = r.step(16, 32, 2), a = r.step(4, L - 4, 2), P = r.step(4, 20, 1), w = r.step(0.4, 2.0, 0.1);
      const b = beam(L, [['w', 0, L, w], ['P', a, P]], [0, L]);
      const RA = b.reactions.A, RB = b.reactions.B;
      if (kind === 'reaction') {
        return num({
          prompt: 'The beam below spans ' + ftin(L) + ' between a pin at A and a roller at B. It carries a uniform load of ' + w + ' kip/ft over the whole span (beam weight included) and a point load of ' +
            P + ' kips at ' + ftin(a) + ' from A.' + fig(exBeamFig(L, a, P, w)) + 'Find the reaction at B, in kips, to the nearest 0.01 kip.',
          answer: roundTo(RB, 2), tol: '0.01', unit: 'kips',
          hints: ['Take moments about A, so that the reaction at A drops out.',
            'Replace the uniform load by its resultant $wL$ at midspan: $R_B L = wL \\cdot L/2 + P a$.'],
          why: 'Moments about A: $R_B(' + L + ') = ' + w + '(' + L + ')(' + fx(L / 2, 1) + ') + ' + P + '(' + a + ') = ' + fx(w * L * L / 2 + P * a, 2) +
            '$ kip-ft, so $R_B = ' + fx(RB, 2) + '$ kips. Check: $R_A = ' + fx(w * L + P, 2) + ' - ' + fx(RB, 2) + ' = ' + fx(RA, 2) + '$ kips, and the two reactions add up to the total load.',
          meta: { kind: kind, L: L, a: a, P: P, w: w },
        });
      }
      // the key and three real errors: the midspan-load formula, forgetting the uniform load, and the moment at the point load
      // when the maximum is elsewhere (the error depends on the draw; again() when it coincides with the key)
      const Mmax = b.maxM, err1 = w * L * L / 8 + P * L / 4, err2 = P * a * (L - a) / L, err3 = w * L * L / 8;
      const vals = [Mmax, err1, err2, err3];
      if (!spread(vals)) again();
      return mc(r, {
        prompt: 'A simply supported beam spans ' + ftin(L) + '. It carries a uniform load of ' + w + ' kip/ft over the whole span and a point load of ' + P + ' kips at ' + ftin(a) +
          ' from the left support. Which is the largest bending moment in the beam?',
        right: fx(Mmax, 1) + ' kip-ft', wrong: [err1, err2, err3].map(function (v) { return fx(v, 1) + ' kip-ft'; }),
        hints: ['The largest moment is where the shear passes through zero.', 'Find the reactions, then walk along the beam to the point where the shear changes sign.'],
        why: 'The reactions are $R_A = ' + fx(RA, 2) + '$ and $R_B = ' + fx(RB, 2) + '$ kips. The shear is zero at ' + fx(b.atMax, 2) + ' ft from the left support, where the moment is ' + fx(Mmax, 1) +
          ' kip-ft. ' + fx(err1, 1) + ' kip-ft adds $wL^2/8$ and $PL/4$, but $PL/4$ holds only for a load at midspan; ' + fx(err2, 1) + ' kip-ft is the moment from the point load alone; ' +
          fx(err3, 1) + ' kip-ft is the moment from the uniform load alone.',
        meta: { kind: kind, L: L, a: a, P: P, w: w },
      });
    }
    // a wall: gypsum, batt, sheathing, then rigid insulation or not, an air space or not, and brick
    const use = [0, 1, 2].concat(r.rand() < 0.5 ? [3] : []).concat(r.rand() < 0.6 ? [4] : []).concat([5]);
    const thick = { 0: 0.5, 1: 3.5, 2: 0.5, 3: r.pick([1, 1.5, 2]), 4: 1, 5: 3.625 };
    const layers = use.map(function (k) {
      const l = exLayers[k], R = k === 3 ? 5 * thick[3] : k === 1 ? r.pick([11, 13, 15]) : l[1];
      return { id: l[0].replace(/ /g, '-'), name: l[0], R: R, fill: l[2], w: thick[k] };
    });
    const Rin = 0.68, Rout = 0.17, tin = r.step(68, 72, 1), tout = r.step(-10, 30, 5), rh = r.step(30, 60, 5);
    const Rs = [Rin].concat(layers.map(function (l) { return l.R; })).concat([Rout]);
    const T = profileT(Rs, tin, tout);                    // air inside, inside surface, ..., outside surface, air outside
    const legend = layers.map(function (l, k) { return 'ABCDEF'[k] + ' ' + l.name + ' (R-' + l.R + ')'; }).join(', ');
    if (kind === 'profile') {
      const rows = [['Inside surface', { v: roundTo(T[1], 1), tol: 0.1 }]];
      layers.forEach(function (l, k) { rows.push([k < layers.length - 1 ? 'Between ' + l.name + ' and ' + layers[k + 1].name : 'Outside surface', { v: roundTo(T[k + 2], 1), tol: 0.1 }]); });
      return tb({
        prompt: 'A wall has these layers from inside to outside: ' + legend + '. The inside air film is R-0.68 and the outside air film is R-0.17 (all in h·ft²·°F/Btu). Inside air is at ' + tin +
          '°F and outside air at ' + tout + '°F. Fill in the temperature at each face, in °F, to the nearest 0.1°F.',
        header: ['Face', 'Temperature (°F)'], rows: rows,
        hints: ['The temperature drop across each layer is its share of the total R-value times the whole difference: $\\Delta T_i = (R_i / R_{\\text{total}})(T_{\\text{in}} - T_{\\text{out}})$.',
          'Start from the inside air and subtract the drops one layer at a time, the inside air film first.'],
        why: 'The total R-value is ' + fx(Rs.reduce(function (a, b) { return a + b; }, 0), 2) + ', so each unit of R drops the temperature by ' +
          fx((tin - tout) / Rs.reduce(function (a, b) { return a + b; }, 0), 3) + '°F. Subtracting layer by layer from ' + tin + '°F gives ' +
          T.slice(1, T.length - 1).map(function (t) { return fx(t, 1); }).join(', ') + '°F at the faces, ending at the outside surface.',
        meta: { kind: kind, R: Rs, tin: tin, tout: tout },
      });
    }
    // hot-dew: the layer in which the temperature first falls below the dew point of the inside air
    const td = dewPoint(tin, rh);
    let k = -1;
    for (let j = 1; j < T.length - 1; j++) if (T[j] < td) { k = j; break; }
    if (k < 2) again();                                 // never below the dew point, or already below it at the inside surface
    const ans = layers[k - 2];
    if (Math.abs(T[k] - td) < 0.3 || Math.abs(T[k - 1] - td) < 0.3) again();   // keep clear of a face that sits at the dew point
    return hot({
      prompt: 'The wall below has these layers from inside to outside: ' + legend + '; air films R-0.68 inside and R-0.17 outside (h·ft²·°F/Btu). Inside air is at ' + tin + '°F and ' +
        rh + '% relative humidity; outside air is at ' + tout + '°F. Click the layer in which the temperature first falls below the dew point of the inside air.',
      drawing: exWallFig(layers), answer: [ans.id],
      hints: ['Find the dew point of the inside air first, then the temperature at each face.', 'The layer you want has its warm face above the dew point and its cold face below it.'],
      why: 'The dew point of ' + tin + '°F air at ' + rh + '% is ' + fx(td, 1) + '°F. The face temperatures from inside are ' + T.slice(1, T.length - 1).map(function (t) { return fx(t, 1); }).join(', ') +
        '°F, so the temperature first falls below ' + fx(td, 1) + '°F within the ' + ans.name + ', between ' + fx(T[k - 1], 1) + '°F and ' + fx(T[k], 1) + '°F.',
      meta: { kind: kind, R: Rs, tin: tin, tout: tout, rh: rh },
    });
  };
