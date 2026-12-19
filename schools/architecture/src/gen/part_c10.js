  // ---------- C10: Environmental systems I (climate, comfort and building science) ----------
  // Every top-level name of this part starts with e10. One generator per weekly lesson, keyed C10-01 ... C10-12.

  // round to d decimals (d may be negative: -1 is the nearest 10) and the half-unit tolerance that goes with it
  function e10Round(v, d) {
    if (d >= 0) return roundTo(v, d);
    const k = Math.pow(10, -d);
    return (v < 0 ? -1 : 1) * Math.round((Math.abs(v) + 1e-9) / k) * k;
  }
  function e10Tol(d) { return String(roundTo(0.5 * Math.pow(10, -d), 6)); }
  // a plain number without trailing zeros: e10N(0.680, 2) = '0.68', e10N(13, 2) = '13'
  function e10N(x, d) { return String(e10Round(x, d)); }
  // a number in text with a true minus sign
  function e10S(x, d) { return fx(x, d).replace('-', '\u2212'); }
  // a number as a math operand: negative numbers in parentheses
  function e10P(x, d) { const s = fx(x, d); return x < 0 ? '(' + s + ')' : s; }
  // the standard num item: key rounded as the prompt asks, with half a unit of the last place as tolerance (or the given one)
  function e10Num(o) {
    const key = e10Round(o.v, o.d);
    return num({ prompt: o.prompt, answer: key, tol: o.tol != null ? o.tol : e10Tol(o.d), unit: o.unit, hints: o.hints, why: o.why, meta: Object.assign({ answer: key }, o.meta) });
  }
  // a table blank with its key rounded to d decimals
  function e10B(v, d, tol) { return { v: e10Round(v, d), tol: tol != null ? tol : Number(e10Tol(d)) }; }
  function e10Sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
  function e10Pick2(r, arr, n) { return r.shuffle(arr).slice(0, n); }
  function e10Cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  const E10PROJ = ['the Harbor Street Library', 'the Maple Court Clinic', 'Birchwood Elementary School', 'the Quarry Lane Community Center', 'the Larkspur Fire Station',
    'the Foundry Street Offices', 'the Millbrook Senior Center', 'the Orchard Hill Dormitory', 'the Alder Row Townhouses', 'the Willow Creek Nature Center',
    'the Granite Hill Courthouse annex', 'the Juniper Park Recreation Center', 'the Fairview Maintenance Building', 'the Kestrel Point Visitor Center'];
  const E10TOWN = ['Pinecrest', 'Marlow Junction', 'Eastbrook', 'Cedar Hollow', 'Windmere', 'Ironwood', 'Stonebridge', 'Lake Aldrin', 'Harlow Falls', 'Redfern', 'Copper Basin', 'Northfield Heights'];

  // a wall section, inside at the left: layers [{id, fill, w (relative thickness), label}], drawn at least 34 units wide (not to scale)
  function e10WallFig(layers, title, o) {
    o = o || {};
    const d = dw(640, o.h || 290, title || 'Wall section, inside at left (not to scale)');
    const y0 = 50, y1 = (o.h || 290) - 60, X0 = 100, TOT = 440;
    const raw = layers.map(function (l) { return Math.max(34, l.w); });
    const sc = TOT / e10Sum(raw);
    let x = X0;
    layers.forEach(function (l, k) {
      const wpx = Math.max(30, raw[k] * sc);
      d.shapes.push(sRect(l.id || null, x, y0, wpx, y1 - y0, { fill: l.fill, weight: 2, label: l.label }));
      x += wpx;
    });
    d.shapes.push(sText(X0 - 8, (y0 + y1) / 2, 'Inside', { anchor: 'end' }));
    d.shapes.push(sText(x + 8, (y0 + y1) / 2, 'Outside', {}));
    return d;
  }

  // ---------- C10-01 Climate and design conditions ----------
  // a small building for the heating-energy problems: envelope UA plus infiltration
  function e10Bldg(r) {
    const name = r.pick(E10PROJ), UA = r.step(240, 960, 10), V = r.step(15000, 90000, 5000), ach = r.step(0.2, 0.7, 0.1);
    const cfm = ach * V / 60, UAair = 1.08 * cfm;
    return { name: name, UA: UA, V: V, ach: ach, cfm: cfm, UAair: UAair, UAt: UA + UAair };
  }
  const E10DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const E10MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  G['C10-01'] = function (r) {
    const kind = r.pick(['hdd-table', 'annual-gas', 'annual-kwh', 'cdd', 'design-mc', 'dd-mc']);
    if (kind === 'hdd-table') {
      const town = r.pick(E10TOWN), m0 = r.int(28, 52), hot = r.int(0, 6), hi = [], lo = [], mean = [], hdd = [];
      for (let i = 0; i < 7; i++) {
        const mu = i === hot ? r.int(66, 70) : m0 + r.int(-9, 9), s = r.int(8, 20), h = Math.round(mu + s / 2);
        hi.push(h); lo.push(h - s); mean.push((2 * h - s) / 2); hdd.push(Math.max(0, 65 - (2 * h - s) / 2));
      }
      const tot = e10Sum(hdd);
      const rows = E10DAYS.map(function (dname, i) { return [dname, hi[i] + '°F', lo[i] + '°F', e10B(mean[i], 1), e10B(hdd[i], 1)]; });
      rows.push(['Total', '—', '—', '—', e10B(tot, 1)]);
      return tb({
        prompt: 'The table gives the daily high and low outdoor temperatures for one week in ' + town + ', an invented town. Take each day\'s mean temperature as the average of its high and low, and find the heating degree days of each day on a base of 65°F ' +
          '(a day whose mean is at or above 65°F contributes none). Fill in every blank, then the total for the week. Give each entry to one decimal place.',
        header: ['Day', 'High', 'Low', 'Mean (°F)', 'Heating degree days'], rows: rows,
        hints: ['A day\'s mean is the average of its high and low; heating degree days add up only on days whose mean is below the 65°F base.',
          'For each day compute $\\text{HDD} = \\max(0,\\ 65 - T_{mean})$, then add the seven days. A day above the base counts as zero, not as a negative number.'],
        why: 'Each mean is (high + low)/2 and each day\'s HDD is 65 minus the mean. ' + E10DAYS.map(function (dname, i) { return dname + ': mean ' + fx(mean[i], 1) + '°F, ' + fx(hdd[i], 1) + ' HDD'; }).join('; ') +
          '. The warm day (' + E10DAYS[hot] + ') is above the base and adds nothing; it does not cancel the cold days. The total is ' + fx(tot, 1) + ' heating degree days.',
        meta: { kind: kind, hi: hi, lo: lo, base: 65 },
      });
    }
    if (kind === 'annual-gas' || kind === 'annual-kwh') {
      const b = e10Bldg(r), hdd = r.step(2800, 8400, 100), town = r.pick(E10TOWN);
      const btu0 = b.UAt * 24 * hdd;
      const common = e10Cap(b.name) + ' is an invented building in ' + town + '. Its envelope has $UA = ' + tnum(b.UA, 0) + '$ Btu/(h·°F) (walls, roof, floor and windows together). Its volume is ' + fmtc(b.V, 0) + ' ft³, and infiltration averages ' +
        fx(b.ach, 1) + ' air changes per hour. A typical year in ' + town + ' has ' + fmtc(hdd, 0) + ' heating degree days on a base of 65°F. Treat infiltration as an added loss of $1.08 \\times \\text{cfm}$ Btu/(h·°F), with $\\text{cfm} = \\text{ACH} \\times V / 60$, and estimate the annual heating energy as ';
      
      if (kind === 'annual-gas') {
        const eta = r.pick([0.8, 0.84, 0.9, 0.92, 0.95]), th = btu0 / eta / 1e5;
        if (th < 300) again();
        return e10Num({
          prompt: common + '$E = UA_{total} \\times 24 \\times \\text{HDD} / \\eta$. The building is heated by a gas furnace with a seasonal efficiency of ' + pct(eta, 0) + '. One therm of gas is 100,000 Btu. ' +
            'Find the annual gas use, to the nearest 10 therms.',
          v: th, d: -1, unit: 'therms',
          hints: ['Add the infiltration loss to the envelope UA first: the airflow is ACH × V / 60 in cfm, and each cfm costs 1.08 Btu/(h·°F).',
            'Multiply the total UA by 24 hours and by the degree days to get Btu of heat, divide by the furnace efficiency to get Btu of gas, then convert to therms.'],
          why: 'Infiltration: $\\text{cfm} = ' + fx(b.ach, 1) + ' \\times ' + tnum(b.V, 0) + ' / 60 = ' + tnum(b.cfm, 1) + '$ cfm, which adds $1.08 \\times ' + tnum(b.cfm, 1) + ' = ' + tnum(b.UAair, 1) + '$ Btu/(h·°F). ' +
            'The total is $UA_{total} = ' + tnum(b.UA, 0) + ' + ' + tnum(b.UAair, 1) + ' = ' + tnum(b.UAt, 1) + '$ Btu/(h·°F). Heat needed: $' + tnum(b.UAt, 1) + ' \\times 24 \\times ' + tnum(hdd, 0) + ' = ' + tnum(btu0, 0) +
            '$ Btu. Gas burned: $' + tnum(btu0, 0) + ' / ' + fx(eta, 2) + ' = ' + tnum(btu0 / eta, 0) + '$ Btu, which is ' + tnum(th, 1) + ' therms, or ' + fmtc(e10Round(th, -1), 0) + ' therms to the nearest 10.',
          meta: { kind: kind, UA: b.UA, V: b.V, ach: b.ach, hdd: hdd, eta: eta },
        });
      }
      const cop = r.pick([2.0, 2.4, 2.8, 3.0, 3.2, 3.5]), kwh = btu0 / (cop * 3412);
      if (kwh < 3000) again();
      return e10Num({
        prompt: common + '$E = UA_{total} \\times 24 \\times \\text{HDD}$ in Btu of heat delivered. The building is heated by electric heat pumps with a seasonal coefficient of performance of ' + fx(cop, 1) +
          ' (units of heat delivered per unit of electricity used). One kWh is 3,412 Btu. Find the annual electricity use for heating, to the nearest 100 kWh.',
        v: kwh, d: -2, unit: 'kWh',
        hints: ['Add the infiltration loss to the envelope UA first: the airflow is ACH × V / 60 in cfm, and each cfm costs 1.08 Btu/(h·°F).',
          'The heat delivered in Btu is UA × 24 × HDD. Convert it to kWh with 3,412 Btu per kWh, then divide by the COP to get the electricity used.'],
        why: 'Infiltration: $\\text{cfm} = ' + fx(b.ach, 1) + ' \\times ' + tnum(b.V, 0) + ' / 60 = ' + tnum(b.cfm, 1) + '$ cfm and $1.08 \\times ' + tnum(b.cfm, 1) + ' = ' + tnum(b.UAair, 1) + '$ Btu/(h·°F), so $UA_{total} = ' + tnum(b.UAt, 1) +
          '$. Heat delivered: $' + tnum(b.UAt, 1) + ' \\times 24 \\times ' + tnum(hdd, 0) + ' = ' + tnum(btu0, 0) + '$ Btu $= ' + tnum(btu0 / 3412, 0) + '$ kWh. Dividing by the COP of ' + fx(cop, 1) + ' gives ' + tnum(kwh, 0) + ' kWh, or ' + fmtc(e10Round(kwh, -2), 0) + ' kWh to the nearest 100.',
        meta: { kind: kind, UA: b.UA, V: b.V, ach: b.ach, hdd: hdd, cop: cop },
      });
    }
    if (kind === 'cdd') {
      const town = r.pick(E10TOWN), m0 = r.int(68, 80), cool = r.int(0, 4), hi = [], lo = [];
      for (let i = 0; i < 5; i++) {
        const mu = i === cool ? r.int(57, 63) : m0 + r.int(-4, 7), s = r.int(10, 22), h = Math.round(mu + s / 2);
        hi.push(h); lo.push(h - s);
      }
      const means = hi.map(function (h, i) { return (h + lo[i]) / 2; }), cdd = means.map(function (m) { return Math.max(0, m - 65); }), tot = e10Sum(cdd);
      if (tot < 5) again();
      return e10Num({
        prompt: 'During a summer heat spell in ' + town + ', an invented town, the daily high and low temperatures over five days were ' + hi.map(function (h, i) { return h + '°F and ' + lo[i] + '°F'; }).join('; ') +
          '. Take each day\'s mean as the average of its high and low. Find the total cooling degree days for the five days on a base of 65°F, to one decimal place.',
        v: tot, d: 1, unit: 'degree days',
        hints: ['Find each day\'s mean temperature; a cooling degree day counts only the amount by which the mean is above 65°F.', 'A day whose mean is below 65°F adds zero, not a negative number.'],
        why: 'The means are ' + means.map(function (m) { return fx(m, 1); }).join(', ') + '°F, so the cooling degree days are ' + cdd.map(function (c) { return fx(c, 1); }).join(', ') + ', which add up to ' + fx(tot, 1) + '. A cool day contributes none; it does not subtract from the hot days.',
        meta: { kind: kind, hi: hi, lo: lo, base: 65 },
      });
    }
    if (kind === 'design-mc') {
      const t996 = r.int(-12, 18), t99 = t996 + r.int(2, 4), jan = t996 + r.int(16, 26), rec = t996 - r.int(8, 20), c1 = r.int(86, 98), c04 = c1 + r.int(2, 3), w1 = r.int(68, 76), w04 = w1 + r.int(1, 2),
        hiRec = c04 + r.int(6, 12), jul = r.int(66, 76), town = r.pick(E10TOWN), proj = r.pick(E10PROJ), v = r.pick(['heat-severe', 'heat-99', 'cool']);
      const table = '\n\n| Climate value for ' + town + ' (invented data) | Value |\n|---|---:|\n| Heating design temperature, 99.6% | ' + e10S(t996, 0) + '°F |\n| Heating design temperature, 99% | ' + e10S(t99, 0) + '°F |\n| Cooling design condition, 1% | ' + c1 + '°F dry bulb, ' + w1 + '°F coincident wet bulb |\n| Cooling design condition, 0.4% | ' + c04 + '°F dry bulb, ' + w04 +
        '°F coincident wet bulb |\n| January mean temperature | ' + e10S(jan, 0) + '°F |\n| July mean temperature | ' + jul + '°F |\n| Record low and record high | ' + e10S(rec, 0) + '°F and ' + hiRec + '°F |\n\n';
      let right, wrong, q, why;
      const T = function (t) { return e10S(t, 0) + '°F'; };
      if (v === 'heat-severe') {
        right = T(t996); wrong = [T(t99), T(jan), T(rec)];
        q = 'The engineer is sizing the heating equipment for ' + proj + ' and the owner asks for the more severe of the two published heating design temperatures, but not for the all-time record. Which outdoor temperature should the heating load calculation use?';
        why = 'The 99.6% value (' + T(t996) + ') is colder than the 99% value (' + T(t99) + '), so it is the more severe published design temperature. ' + T(t99) + ' is the less severe of the two; ' + T(jan) + ' is a monthly mean, far milder than a design night; ' + T(rec) + ' is the record low, which would oversize the equipment for an extreme that almost never occurs.';
      } else if (v === 'heat-99') {
        right = T(t99); wrong = [T(t996), T(jan), T(rec)];
        q = 'The engineer is sizing the heating equipment for ' + proj + ' with the design temperature that the outdoor air is colder than for about 1% of the 8,760 hours of a typical year (about 88 hours). Which outdoor temperature should the heating load calculation use?';
        why = 'Colder than the design value for 1% of the hours is the 99% heating design temperature, ' + T(t99) + '. ' + T(t996) + ' is the 99.6% value, colder than the air is for only about 35 hours; ' + T(jan) + ' is the January mean, which is much too mild for sizing; ' + T(rec) + ' is the record low.';
      } else {
        const P = function (d, w) { return d + '°F dry bulb with ' + w + '°F coincident wet bulb'; };
        right = P(c04, w04); wrong = [P(c1, w1), hiRec + '°F dry bulb with ' + w04 + '°F coincident wet bulb', jul + '°F dry bulb with ' + w1 + '°F coincident wet bulb'];
        q = 'The engineer is sizing the cooling equipment for ' + proj + ' and the owner asks for the condition that the outdoor dry-bulb temperature exceeds for only 0.4% of the hours, together with its mean coincident wet bulb, but not the all-time record. Which outdoor condition should the cooling load calculation use?';
        why = 'The 0.4% condition is ' + P(c04, w04) + ': the dry bulb and the wet bulb that goes with it, which carries the moisture the coil must remove. The 1% pair (' + P(c1, w1) + ') is exceeded 2.5 times as often and is the less severe of the two. The record high (' + hiRec + '°F) is an extreme that equipment is not sized for, and the July mean (' + jul + '°F) is a monthly average, far below the design day.';
      }
      if (v !== 'cool') { if (!spread([t996, t99, jan, rec].map(function (x) { return x; }), 0) || new Set([t996, t99, jan, rec]).size < 4) again(); }
      return mc(r, { prompt: q + table, right: right, wrong: wrong,
        hints: ['Each number answers a different question: equipment size, the shape of the year, or an all-time extreme.', 'Equipment is sized for a design condition that the weather exceeds only a small, stated percentage of the hours.'],
        why: why, meta: { kind: kind, variant: v, t996: t996, t99: t99, jan: jan, rec: rec, c1: c1, c04: c04, w1: w1, w04: w04, hiRec: hiRec, jul: jul } });
    }
    // dd-mc: three months by the monthly-mean method
    const s0 = r.int(3, 6), idx = [s0, s0 + 1, s0 + 2], DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const means = idx.map(function (m) { return Math.round(46 - 26 * Math.cos(2 * Math.PI * (m + 0.5) / 12) + r.int(-3, 3)); });
    const w = r.int(0, 2), c = (w + r.int(1, 2)) % 3;
    means[w] = r.int(67, 72); means[c] = r.int(40, 60);
    const dys = idx.map(function (m) { return DM[m]; });
    const right = e10Sum(means.map(function (t, i) { return Math.max(0, 65 - t) * dys[i]; }));
    const e1 = e10Sum(means.map(function (t, i) { return (65 - t) * dys[i]; })), e2 = e10Sum(means.map(function (t, i) { return Math.abs(65 - t) * dys[i]; })), e3 = e10Sum(means.map(function (t) { return Math.max(0, 65 - t) * 30; }));
    if (!spread([right, e1, e2, e3], 0.02)) again();
    const f = function (x) { return fmtc(x, 0) + ' degree days'; };
    return mc(r, {
      prompt: 'Using the monthly-mean method on a base of 65°F, find the heating degree days of the three months below. Monthly mean temperatures at an invented site: ' + idx.map(function (m, i) { return E10MON[m] + ' (' + dys[i] + ' days) ' + means[i] + '°F'; }).join('; ') + '.',
      right: f(right), wrong: [f(e1), f(e2), f(e3)],
      hints: ['Each month contributes (65 − mean) × days only when its mean is below 65°F.', 'A month at or above the base contributes nothing; it neither cancels the cold months nor counts as heating.'],
      why: 'Each month adds $(65 - T) \\times \\text{days}$ when $T < 65$: ' + idx.map(function (m, i) { return E10MON[m] + ' ' + fmtc(Math.max(0, 65 - means[i]) * dys[i], 0); }).join(', ') + ', for ' + fmtc(right, 0) + ' in all. ' + fmtc(e1, 0) + ' lets the warm month subtract degree days; ' +
        fmtc(e2, 0) + ' counts the warm month as heating by taking the absolute value; ' + fmtc(e3, 0) + ' uses 30 days for every month.',
      meta: { kind: kind, means: means, days: dys },
    });
  };

  // ---------- C10-02 Thermal comfort ----------
  // a perimeter office: six surfaces, one exterior wall with glass; temperatures by t_s = t_a - U (t_a - t_out) R_i
  function e10Room(r) {
    const Lr = r.step(14, 26, 2), Wr = r.step(12, 20, 2), Hr = r.pick([9, 10]), Aw = r.step(30, 80, 10);
    const ta = r.pick([70, 71, 72, 73, 74]), tout = r.step(-10, 30, 5), Ug = r.pick([0.3, 0.35, 0.45, 0.5, 0.6, 0.8]), Uw = r.pick([0.05, 0.06, 0.08, 0.1]);
    const tint = ta - r.int(0, 2), tfl = ta - r.int(1, 3), tcl = ta + r.int(-1, 1), Ri = 0.68;
    if (Aw > 0.6 * Wr * Hr) again();
    const tg = ta - Ug * (ta - tout) * Ri, tw = ta - Uw * (ta - tout) * Ri;
    const S = [['glass', Aw, tg], ['exterior wall', Wr * Hr - Aw, tw], ['interior walls', Wr * Hr + 2 * Lr * Hr, tint], ['floor', Lr * Wr, tfl], ['ceiling', Lr * Wr, tcl]];
    const A = e10Sum(S.map(function (s) { return s[1]; })), mrt = e10Sum(S.map(function (s) { return s[1] * s[2]; })) / A;
    return { Lr: Lr, Wr: Wr, Hr: Hr, Aw: Aw, ta: ta, tout: tout, Ug: Ug, Uw: Uw, tint: tint, tfl: tfl, tcl: tcl, Ri: Ri, tg: tg, tw: tw, S: S, A: A, mrt: mrt, top: (ta + mrt) / 2 };
  }
  function e10RoomText(rm, proj) {
    return 'A perimeter office in ' + proj + ' is ' + rm.Lr + ' ft deep and ' + rm.Wr + ' ft wide with a ' + rm.Hr + '-ft ceiling. The ' + rm.Wr + '-ft end wall is exterior and holds ' + rm.Aw + ' ft² of glass with $U = ' + fx(rm.Ug, 2) + '$ Btu/(h·ft²·°F); the rest of that wall has $U = ' +
      fx(rm.Uw, 2) + '$. The thermostat holds the room air at ' + rm.ta + '°F while the outdoor air is ' + e10S(rm.tout, 0) + '°F. The inside air film is R-0.68, so a surface\'s temperature is $t_s = t_a - U\\,(t_a - t_{out})\\,R_i$. The other three walls (together), the floor and the ceiling are at ' +
      rm.tint + '°F, ' + rm.tfl + '°F and ' + rm.tcl + '°F. ' + 'Take the mean radiant temperature $t_r$ as the area-weighted mean of the temperatures of the five surface groups (glass, exterior wall, the other three walls, floor and ceiling; the exterior wall area excludes the glass), and the operative temperature as $t_o = (t_a + t_r)/2$.';
  }
  function e10RoomFig(rm) {
    const d = dw(640, 300, 'Plan of the perimeter office (not to scale)');
    const sc = Math.min(400 / rm.Lr, 190 / rm.Wr), x0 = 150, y0 = 50, w = rm.Lr * sc, h = rm.Wr * sc;
    d.shapes.push(sRect(null, x0, y0, w, h, { weight: 3 }));
    const gl = Math.min(0.8, rm.Aw / (rm.Hr * rm.Wr) * 1.2) * h;
    d.shapes.push(sWindow(x0, y0 + (h - gl) / 2, x0, y0 + (h + gl) / 2));
    d.shapes.push(sText(x0 - 10, y0 + h + 22, 'Exterior wall (glass ' + rm.Aw + ' ft²)', { size: 12 }));
    d.shapes.push(sDim(x0, y0 + h + 40, x0 + w, y0 + h + 40, rm.Lr + '′-0″', 0));
    d.shapes.push(sDim(x0 + w + 40, y0, x0 + w + 40, y0 + h, rm.Wr + '′-0″', 0));
    d.shapes.push(sText(x0 + w / 2, y0 + h / 2, 'Office', { anchor: 'middle' }));
    d.shapes.push(sText(x0 - 20, y0 - 18, 'Outdoors', { anchor: 'end' }));
    return d;
  }

  // the comfort chart (air temperature across, relative humidity up): points [[T, RH]] lettered A.., zone {tlo, thi, rlo, rhi}
  function e10ChartPx(T, RH) { return [70 + (T - 60) * 17.667, 330 - RH * 2.9]; }
  function e10ChartFig(zone, pts, ids) {
    const d = dw(640, 400, 'Comfort chart: air temperature across, relative humidity up (invented zone)');
    d.shapes.push(sLine(70, 330, 600, 330, { weight: 2 }));
    d.shapes.push(sLine(70, 40, 70, 330, { weight: 2 }));
    for (let T = 60; T <= 90; T += 5) { const p = e10ChartPx(T, 0); d.shapes.push(sLine(p[0], 330, p[0], 336, { weight: 1 })); d.shapes.push(sText(p[0], 350, String(T), { anchor: 'middle', size: 12 })); }
    for (let R = 0; R <= 100; R += 20) { const p = e10ChartPx(60, R); d.shapes.push(sLine(64, p[1], 70, p[1], { weight: 1 })); d.shapes.push(sText(58, p[1], String(R), { anchor: 'end', size: 12 })); }
    d.shapes.push(sText(335, 378, 'Air temperature (°F)', { anchor: 'middle', size: 13 }));
    d.shapes.push(sText(20, 22, 'Relative humidity (%)', { size: 13 }));
    const a = e10ChartPx(zone.tlo, zone.rhi), b = e10ChartPx(zone.thi, zone.rlo);
    d.shapes.push(sRect(null, a[0], a[1], b[0] - a[0], b[1] - a[1], { weight: 2, dash: true }));
    d.shapes.push(sText(600, 22, 'Dashed rectangle: comfort zone', { anchor: 'end', size: 13 }));
    pts.forEach(function (p, k) { const q = e10ChartPx(p[0], p[1]); d.shapes.push(sCircle(ids[k], q[0], q[1], 13, { weight: 2, label: ids[k], fill: 'white' })); });
    return d;
  }
  // exceedance outside the zone: temperature excess in °F plus humidity excess in points divided by 2
  function e10ZoneExcess(z, p) {
    return Math.max(0, z.tlo - p[0], p[0] - z.thi) + Math.max(0, z.rlo - p[1], p[1] - z.rhi) / 2;
  }

  G['C10-02'] = function (r) {
    const kind = r.pick(['operative', 'mrt-air', 'rh', 'operative-mc', 'hot-in', 'hot-out']);
    if (kind === 'operative') {
      const rm = e10Room(r), proj = r.pick(E10PROJ);
      return e10Num({
        prompt: e10RoomText(rm, proj) + fig(e10RoomFig(rm)) + 'The figure shows the office in plan with its exterior wall at the left. Find the operative temperature at the center of the room, to the nearest 0.1°F.',
        v: rm.top, d: 1, unit: '°F',
        hints: ['Find the inside surface temperature of the glass and of the exterior wall first: $t_s = t_a - U (t_a - t_{out}) R_i$.', 'Weight each surface group\'s temperature by its area to get $t_r$, then average it with the air temperature.'],
        why: 'Glass: $t_s = ' + rm.ta + ' - ' + fx(rm.Ug, 2) + '(' + rm.ta + ' - ' + e10P(rm.tout, 0) + ')(0.68) = ' + fx(rm.tg, 2) + '$°F; exterior wall: $' + fx(rm.tw, 2) + '$°F. Areas (ft²): ' + rm.S.map(function (s) { return s[0] + ' ' + fmtc(s[1], 0); }).join(', ') + ' (total ' + fmtc(rm.A, 0) + '). ' +
          '$t_r = ' + fx(rm.mrt, 2) + '$°F. Then $t_o = (' + rm.ta + ' + ' + fx(rm.mrt, 2) + ')/2 = ' + fx(rm.top, 2) + '$°F, or ' + fx(rm.top, 1) + '°F to the nearest 0.1. The room feels ' + fx(rm.ta - rm.top, 1) + '°F cooler than the thermostat reads.',
        meta: { kind: kind, Lr: rm.Lr, Wr: rm.Wr, Hr: rm.Hr, Aw: rm.Aw, ta: rm.ta, tout: rm.tout, Ug: rm.Ug, Uw: rm.Uw, tint: rm.tint, tfl: rm.tfl, tcl: rm.tcl, Ri: rm.Ri },
      });
    }
    if (kind === 'operative-mc') {
      const rm = e10Room(r), proj = r.pick(E10PROJ), drop = rm.ta - rm.top;
      const eq = e10Sum(rm.S.map(function (s) { return s[2]; })) / rm.S.length, d1 = rm.ta - (rm.ta + eq) / 2;
      const tg2 = rm.ta - rm.Ug * (rm.ta - rm.tout), tw2 = rm.ta - rm.Uw * (rm.ta - rm.tout);
      const mrt2 = (rm.Aw * tg2 + (rm.Wr * rm.Hr - rm.Aw) * tw2 + (rm.Wr * rm.Hr + 2 * rm.Lr * rm.Hr) * rm.tint + rm.Lr * rm.Wr * (rm.tfl + rm.tcl)) / rm.A, d2 = rm.ta - (rm.ta + mrt2) / 2, d3 = rm.ta - rm.mrt;
      const vals = [drop, d1, d2, d3].map(function (x) { return e10Round(x, 1); });
      if (!spread(vals, 0.04) || vals.some(function (x) { return x < 0.3; })) again();
      const f = function (x) { return fx(x, 1) + '°F'; };
      return mc(r, {
        prompt: e10RoomText(rm, proj) + fig(e10RoomFig(rm)) + 'By how many degrees F is the operative temperature at the center of the room below the ' + rm.ta + '°F air temperature?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Compute the surface temperatures with the air film included, then weight the temperatures by area.', 'The operative temperature is the average of the air temperature and the mean radiant temperature, so it falls only half as far below the air as the MRT does.'],
        why: 'Glass $' + fx(rm.tg, 2) + '$°F and exterior wall $' + fx(rm.tw, 2) + '$°F (each with the 0.68 air film), giving $t_r = ' + fx(rm.mrt, 2) + '$°F and $t_o = ' + fx(rm.top, 2) + '$°F, which is ' + f(vals[0]) + ' below the air. ' + f(vals[1]) +
          ' averages the five surface temperatures without weighting them by area; ' + f(vals[2]) + ' leaves out the air film and so takes the glass and wall at much colder temperatures; ' + f(vals[3]) + ' is the drop of the radiant temperature itself, which forgets that the operative temperature averages it with the air.',
        meta: { kind: kind, Lr: rm.Lr, Wr: rm.Wr, Hr: rm.Hr, Aw: rm.Aw, ta: rm.ta, tout: rm.tout, Ug: rm.Ug, Uw: rm.Uw, tint: rm.tint, tfl: rm.tfl, tcl: rm.tcl, Ri: rm.Ri },
      });
    }
    if (kind === 'mrt-air') {
      const proj = r.pick(E10PROJ), tW = r.int(48, 58), tX = r.int(62, 66), tI = r.int(68, 71), tF = r.int(66, 70);
      const aW = r.step(40, 120, 10), aX = r.step(100, 220, 10), aI = r.step(200, 480, 20), aF = r.step(150, 360, 10), to = r.pick([70, 71, 72, 73]);
      const S = [['Window glass', aW, tW], ['Exterior wall', aX, tX], ['Interior walls and ceiling', aI, tI], ['Floor', aF, tF]];
      const A = e10Sum(S.map(function (s) { return s[1]; })), mrt = e10Sum(S.map(function (s) { return s[1] * s[2]; })) / A, ta = 2 * to - mrt;
      return e10Num({
        prompt: 'The surfaces around the seating area of a lobby in ' + proj + ' are listed below (invented data).\n\n| Surface | Area (ft²) | Temperature (°F) |\n|---|---:|---:|\n' + S.map(function (s) { return '| ' + s[0] + ' | ' + s[1] + ' | ' + s[2] + ' |'; }).join('\n') +
          '\n\nTake the mean radiant temperature $t_r$ as the area-weighted mean of the four surface temperatures and the operative temperature as $t_o = (t_a + t_r)/2$. The owner wants an operative temperature of ' + to + '°F in the seating area. What air temperature must the thermostat hold, to the nearest 0.1°F?',
        v: ta, d: 1, unit: '°F',
        hints: ['Weight each surface temperature by its area and divide by the total area to get $t_r$.', 'Solve $t_o = (t_a + t_r)/2$ for the air temperature: $t_a = 2 t_o - t_r$.'],
        why: 'The total area is ' + fmtc(A, 0) + ' ft², and $t_r = (' + S.map(function (s) { return s[1] + '\\times' + s[2]; }).join(' + ') + ')/' + fmtc(A, 0) + ' = ' + fx(mrt, 2) + '$°F. From $t_o = (t_a + t_r)/2$, $t_a = 2(' + to + ') - ' + fx(mrt, 2) + ' = ' + fx(ta, 2) + '$°F, or ' + fx(ta, 1) + '°F. The cold glass pulls the radiant temperature down, so the air must be warmer than ' + to + '°F.',
        meta: { kind: kind, areas: S.map(function (s) { return s[1]; }), temps: S.map(function (s) { return s[2]; }), to: to },
      });
    }
    if (kind === 'rh') {
      const v = r.pick(['dew', 'heated']);
      if (v === 'dew') {
        const T = r.int(68, 78), rh = r.step(30, 65, 5), td = dewPoint(T, rh), p1 = roundTo(satP(T) / 1000, 3), p2 = roundTo(satP(td) / 1000, 3), key = 100 * p2 / p1;
        return e10Num({
          prompt: 'The air in a gallery of an invented museum is at ' + T + '°F, and a chilled mirror shows that its dew point is ' + fx(td, 1) + '°F. The saturation vapor pressure of water is ' + fx(p1, 3) + ' kPa at ' + T + '°F and ' + fx(p2, 3) + ' kPa at ' + fx(td, 1) +
            '°F. The relative humidity is the actual vapor pressure divided by the saturation pressure at the air temperature, and the actual vapor pressure equals the saturation pressure at the dew point. Find the relative humidity, to the nearest whole number of percent.',
          v: key, d: 0, unit: '%',
          hints: ['At the dew point the air is saturated, so the air\'s actual vapor pressure is the saturation pressure at the dew point.', 'Divide that pressure by the saturation pressure at the air temperature and multiply by 100.'],
          why: 'The vapor pressure of the air is ' + fx(p2, 3) + ' kPa (saturation at the dew point). Relative humidity $= ' + fx(p2, 3) + ' / ' + fx(p1, 3) + ' \\times 100 = ' + fx(key, 1) + '\\%$, which is ' + fx(key, 0) + '% to the nearest whole number. Using the saturation pressure at the dew point in the denominator would give 100%, which is the error of treating the dew point as the air temperature.',
          meta: { kind: kind, variant: v, p1: p1, p2: p2 },
        });
      }
      const To = r.step(10, 40, 5), rho = r.step(55, 90, 5), Ti = r.pick([68, 70, 72]), p1 = roundTo(satP(To) / 1000, 3), p2 = roundTo(satP(Ti) / 1000, 3), key = rho * p1 / p2;
      if (key < 3) again();
      return e10Num({
        prompt: 'Winter outdoor air at ' + To + '°F and ' + rho + '% relative humidity is heated, with no moisture added, to ' + Ti + '°F inside an invented school. The saturation vapor pressure of water is ' + fx(p1, 3) + ' kPa at ' + To + '°F and ' + fx(p2, 3) + ' kPa at ' + Ti +
          '°F. Heating changes the air\'s temperature but not its actual vapor pressure. Find the relative humidity of the heated air, to the nearest whole number of percent.',
        v: key, d: 0, unit: '%',
        hints: ['The actual vapor pressure of the outdoor air is its relative humidity times the saturation pressure at the outdoor temperature, and it does not change when the air is heated.', 'Divide that vapor pressure by the saturation pressure at the indoor temperature.'],
        why: 'Actual vapor pressure: $' + fx(rho / 100, 2) + ' \\times ' + fx(p1, 3) + ' = ' + fx(rho * p1 / 100, 3) + '$ kPa. At ' + Ti + '°F the air could hold ' + fx(p2, 3) + ' kPa, so the relative humidity is $' + fx(rho * p1 / 100, 3) + ' / ' + fx(p2, 3) + ' \\times 100 = ' + fx(key, 1) + '\\%$, or ' + fx(key, 0) + '% to the nearest whole number. Cold outdoor air is dry once it is warmed.',
        meta: { kind: kind, variant: v, rho: rho, p1: p1, p2: p2 },
      });
    }
    // hotspots on a comfort chart
    const z = { tlo: r.pick([67, 68, 69, 70]), rlo: r.pick([25, 30, 35]), rhi: r.pick([55, 60, 65]) };
    z.thi = z.tlo + r.pick([6, 7, 8]);
    const n = r.int(4, 6), ids = 'ABCDEF'.slice(0, n).split(''), pts = [];
    const farEnough = function (p) { const q = e10ChartPx(p[0], p[1]); return pts.every(function (o) { const w = e10ChartPx(o[0], o[1]); return Math.hypot(q[0] - w[0], q[1] - w[1]) >= 36; }); };
    const inside = function (p) { return p[0] >= z.tlo && p[0] <= z.thi && p[1] >= z.rlo && p[1] <= z.rhi; };
    const tries = function (accept) { for (let k = 0; k < 60; k++) { const p = [r.int(62, 88), r.int(8, 92)]; if (accept(p) && farEnough(p)) return p; } return null; };
    let ans;
    if (kind === 'hot-in') {
      const pin = tries(function (p) { return p[0] >= z.tlo + 1 && p[0] <= z.thi - 1 && p[1] >= z.rlo + 4 && p[1] <= z.rhi - 4; });
      if (!pin) again();
      pts.push(pin);
      for (let k = 1; k < n; k++) {
        const p = tries(function (q) { return !inside(q) && (q[0] < z.tlo - 1.5 || q[0] > z.thi + 1.5 || q[1] < z.rlo - 6 || q[1] > z.rhi + 6) && !(q[0] >= z.tlo - 1.5 && q[0] <= z.thi + 1.5 && q[1] >= z.rlo - 6 && q[1] <= z.rhi + 6); });
        if (!p) again();
        pts.push(p);
      }
      const perm = r.shuffle(pts.map(function (p, k) { return k; })), sh = perm.map(function (k) { return pts[k]; });
      ans = ids[perm.indexOf(0)];
      const lines = sh.map(function (p, k) {
        const why = inside(p) ? 'is inside both ranges' : p[0] < z.tlo ? 'is too cool (' + p[0] + '°F is below ' + z.tlo + '°F)' : p[0] > z.thi ? 'is too warm (' + p[0] + '°F is above ' + z.thi + '°F)' : p[1] < z.rlo ? 'is too dry (' + p[1] + '% is below ' + z.rlo + '%)' : 'is too humid (' + p[1] + '% is above ' + z.rhi + '%)';
        return ids[k] + ' (' + p[0] + '°F, ' + p[1] + '%) ' + why;
      });
      return hot({
        prompt: 'The comfort chart below plots ' + n + ' conditions, A to ' + ids[n - 1] + ', measured in rooms of an invented office. Air temperature is across and relative humidity is up. The comfort zone is the dashed rectangle: air temperature from ' + z.tlo + '°F to ' + z.thi + '°F and relative humidity from ' + z.rlo + '% to ' + z.rhi + '%.\n\n| Condition | Air temperature (°F) | Relative humidity (%) |\n|---|---:|---:|\n' +
          sh.map(function (p, k) { return '| ' + ids[k] + ' | ' + p[0] + ' | ' + p[1] + ' |'; }).join('\n') + '\n\nClick the condition that lies inside the comfort zone.',
        drawing: e10ChartFig(z, sh, ids), answer: [ans],
        hints: ['A condition is inside the zone only if both its temperature and its humidity are within the zone\'s limits.', 'Check each condition against the temperature range first, then against the humidity range.'],
        why: lines.join('; ') + '. Only ' + ans + ' satisfies both limits.',
        meta: { kind: kind, zone: z, pts: sh, ids: ids },
      });
    }
    // hot-out: the condition farthest outside the zone
    for (let k = 0; k < n; k++) { const p = tries(function () { return true; }); if (!p) again(); pts.push(p); }
    const ex = pts.map(function (p) { return e10ZoneExcess(z, p); }), sorted = ex.slice().sort(function (a, b) { return b - a; });
    if (sorted[0] < 4 || sorted[0] - sorted[1] < 2) again();
    ans = ids[ex.indexOf(sorted[0])];
    const how = function (p, k) { const et = Math.max(0, z.tlo - p[0], p[0] - z.thi), er = Math.max(0, z.rlo - p[1], p[1] - z.rhi); return ids[k] + ': ' + fx(et, 0) + '°F + ' + fx(er, 0) + '/2 = ' + fx(ex[k], 1); };
    return hot({
      prompt: 'The comfort chart below plots ' + n + ' conditions, A to ' + ids[n - 1] + ', measured in rooms of an invented office. Air temperature is across and relative humidity is up. The comfort zone is the dashed rectangle: air temperature from ' + z.tlo + '°F to ' + z.thi + '°F and relative humidity from ' + z.rlo + '% to ' + z.rhi + '%. ' +
        'Measure how far a condition lies outside the zone as its temperature excess in °F (how far its temperature is beyond the nearer limit, or 0 if within the range) plus its humidity excess in percentage points divided by 2.\n\n| Condition | Air temperature (°F) | Relative humidity (%) |\n|---|---:|---:|\n' +
        pts.map(function (p, k) { return '| ' + ids[k] + ' | ' + p[0] + ' | ' + p[1] + ' |'; }).join('\n') + '\n\nClick the condition that lies farthest outside the comfort zone.',
      drawing: e10ChartFig(z, pts, ids), answer: [ans],
      hints: ['For each condition, find how far its temperature is beyond the zone\'s temperature range and how far its humidity is beyond the humidity range.', 'Add the temperature excess to half the humidity excess, then compare the conditions.'],
      why: 'Excess = temperature excess + humidity excess/2. ' + pts.map(how).join('; ') + '. The largest is ' + ans + ' at ' + fx(sorted[0], 1) + '.',
      meta: { kind: kind, zone: z, pts: pts, ids: ids },
    });
  };
