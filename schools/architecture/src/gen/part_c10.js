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
    const raw = layers.map(function (l) { return 34 + 16 * l.w; });
    const sc = Math.min(1, 460 / e10Sum(raw));
    let x = X0;
    const pos = [];
    layers.forEach(function (l, k) {
      const wpx = Math.max(28, raw[k] * sc);
      d.shapes.push(sRect(l.id || null, x, y0, wpx, y1 - y0, { fill: l.fill, weight: 2, label: l.label }));
      pos.push([x, x + wpx]);
      x += wpx;
    });
    d.shapes.push(sText(X0, 28, 'Inside', {}));
    d.shapes.push(sText(x, 28, 'Outside', { anchor: 'end' }));
    Object.defineProperty(d, 'pos', { value: pos, enumerable: false });
    Object.defineProperty(d, 'y0', { value: y0, enumerable: false });
    Object.defineProperty(d, 'y1', { value: y1, enumerable: false });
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
            '$ Btu. Gas burned: $' + tnum(btu0, 0) + ' / ' + fx(eta, 2) + ' = ' + tnum(btu0 / eta, 0) + '$ Btu, which is ' + fmtc(th, 1) + ' therms, or ' + fmtc(e10Round(th, -1), 0) + ' therms to the nearest 10.',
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
          '$. Heat delivered: $' + tnum(b.UAt, 1) + ' \\times 24 \\times ' + tnum(hdd, 0) + ' = ' + tnum(btu0, 0) + '$ Btu $= ' + tnum(btu0 / 3412, 0) + '$ kWh. Dividing by the COP of ' + fx(cop, 1) + ' gives ' + fmtc(kwh, 0) + ' kWh, or ' + fmtc(e10Round(kwh, -2), 0) + ' kWh to the nearest 100.',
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
        q = 'The engineer is sizing the heating equipment for ' + proj + ' in ' + town + ' (climate data below) and the owner asks for the more severe of the two published heating design temperatures, but not for the all-time record. Which outdoor temperature should the heating load calculation use?';
        why = 'The 99.6% value (' + T(t996) + ') is colder than the 99% value (' + T(t99) + '), so it is the more severe published design temperature. ' + T(t99) + ' is the less severe of the two; ' + T(jan) + ' is a monthly mean, far milder than a design night; ' + T(rec) + ' is the record low, which would oversize the equipment for an extreme that almost never occurs.';
      } else if (v === 'heat-99') {
        right = T(t99); wrong = [T(t996), T(jan), T(rec)];
        q = 'The engineer is sizing the heating equipment for ' + proj + ' in ' + town + ' (climate data below). The design temperature is to be one that the outdoor air is colder than for about 1% of the 8,760 hours of a typical year (about 88 hours). Which outdoor temperature should the heating load calculation use?';
        why = 'Colder than the design value for 1% of the hours is the 99% heating design temperature, ' + T(t99) + '. ' + T(t996) + ' is the 99.6% value, a temperature that the air falls below for only about 35 hours; ' + T(jan) + ' is the January mean, which is much too mild for sizing; ' + T(rec) + ' is the record low.';
      } else {
        const P = function (d, w) { return d + '°F dry bulb with ' + w + '°F coincident wet bulb'; };
        right = P(c04, w04); wrong = [P(c1, w1), hiRec + '°F dry bulb with ' + w04 + '°F coincident wet bulb', jul + '°F dry bulb with ' + w1 + '°F coincident wet bulb'];
        q = 'The engineer is sizing the cooling equipment for ' + proj + ' in ' + town + ' (climate data below). The owner asks for the condition that the outdoor dry-bulb temperature exceeds for only 0.4% of the hours, together with its mean coincident wet bulb, but not the all-time record. Which outdoor condition should the cooling load calculation use?';
        why = 'The 0.4% condition is ' + P(c04, w04) + ': the dry bulb and the wet bulb that goes with it, which carries the moisture the coil must remove. The 1% pair (' + P(c1, w1) + ') is exceeded 2.5 times as often and is the less severe of the two. The record high (' + hiRec + '°F) is an extreme that equipment is not sized for, and the July mean (' + jul + '°F) is a monthly average, far below the design day.';
      }
      if (v !== 'cool') { if (!spread([t996, t99, jan, rec].map(function (x) { return x; }), 0) || new Set([t996, t99, jan, rec]).size < 4) again(); }
      return mc(r, { prompt: q + table, right: right, wrong: wrong,
        hints: ['Each number answers a different question: equipment size, the shape of the year, or an all-time extreme.', 'Equipment is sized for a design condition that the weather exceeds only a small, stated percentage of the hours.'],
        why: why, meta: { kind: kind, variant: v, t996: t996, t99: t99, jan: jan, rec: rec, c1: c1, c04: c04, w1: w1, w04: w04, hiRec: hiRec, jul: jul } });
    }
    // dd-mc: three months by the monthly-mean method
    // a spring or an autumn run of three months: one cold, one mild, one warm month (means above the base in the warm one)
    const fall = r.pick([false, true]), s0 = fall ? r.pick([8, 9]) : r.pick([2, 3]), idx = [s0, s0 + 1, s0 + 2], DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const mCold = r.int(38, 56), mMid = r.int(mCold + 4, 64), mWarm = r.int(67, 72);
    const means = fall ? [mWarm, mMid, mCold] : [mCold, mMid, mWarm];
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
      fx(rm.Uw, 2) + '$ Btu/(h·ft²·°F). The thermostat holds the room air at ' + rm.ta + '°F while the outdoor air is ' + e10S(rm.tout, 0) + '°F. The inside air film is R-0.68, so a surface\'s temperature is $t_s = t_a - U\\,(t_a - t_{out})\\,R_i$. The other three walls (together), the floor and the ceiling are at ' +
      rm.tint + '°F, ' + rm.tfl + '°F and ' + rm.tcl + '°F. ' + 'Take the mean radiant temperature $t_r$ as the area-weighted mean of the temperatures of the five surface groups (glass, exterior wall, the other three walls, floor and ceiling; the exterior wall area excludes the glass), and the operative temperature as $t_o = (t_a + t_r)/2$.';
  }
  function e10RoomFig(rm) {
    const d = dw(640, 300, 'Plan of the perimeter office (not to scale)');
    const sc = Math.min(400 / rm.Lr, 190 / rm.Wr), x0 = 150, y0 = 50, w = rm.Lr * sc, h = rm.Wr * sc;
    d.shapes.push(sRect(null, x0, y0, w, h, { weight: 3 }));
    const gl = Math.min(0.8, rm.Aw / (rm.Hr * rm.Wr) * 1.2) * h;
    d.shapes.push(sWindow(x0, y0 + (h - gl) / 2, x0, y0 + (h + gl) / 2));
    d.shapes.push(sText(x0, y0 - 16, 'Exterior wall at left (glass ' + rm.Aw + ' ft²)', { size: 13 }));
    d.shapes.push(sDim(x0, y0 + h + 40, x0 + w, y0 + h + 40, rm.Lr + '′-0″', 0));
    d.shapes.push(sDim(x0 + w + 40, y0, x0 + w + 40, y0 + h, rm.Wr + '′-0″', 0));
    d.shapes.push(sText(x0 + w / 2, y0 + h / 2, 'Office', { anchor: 'middle' }));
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
        why: 'The total area is ' + fmtc(A, 0) + ' ft², and $t_r = (' + S.map(function (s) { return s[1] + '\\times' + s[2]; }).join(' + ') + ')/' + tnum(A, 0) + ' = ' + fx(mrt, 2) + '$°F. From $t_o = (t_a + t_r)/2$, $t_a = 2(' + to + ') - ' + fx(mrt, 2) + ' = ' + fx(ta, 2) + '$°F, or ' + fx(ta, 1) + '°F. The cold glass pulls the radiant temperature down, so the air must be warmer than ' + to + '°F.',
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
    // a lettered circle (radius 13) must lie wholly inside or wholly outside the dashed zone, never touching its edge
    const clear = function (p) {
      const a = e10ChartPx(z.tlo, z.rhi), b = e10ChartPx(z.thi, z.rlo), q = e10ChartPx(p[0], p[1]);
      const dx = Math.max(a[0] - q[0], 0, q[0] - b[0]), dy = Math.max(a[1] - q[1], 0, q[1] - b[1]);
      if (dx > 0 || dy > 0) return Math.hypot(dx, dy) >= 17;
      return Math.min(q[0] - a[0], b[0] - q[0], q[1] - a[1], b[1] - q[1]) >= 17;
    };
    const tries = function (accept) { for (let k = 0; k < 60; k++) { const p = [r.int(62, 88), r.int(8, 92)]; if (clear(p) && accept(p) && farEnough(p)) return p; } return null; };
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

  // ---------- C10-03 Heat transfer ----------
  // conductive materials: name, k in Btu·in./(h·ft²·°F), drawing fill
  const E10MAT = [['face brick', 5.0, 'brick'], ['dense concrete', 12, 'concrete'], ['concrete block', 6.5, 'cmu'], ['gypsum board', 1.1, 'gypsum'], ['plywood sheathing', 0.8, 'plywood'],
    ['softwood framing', 0.9, 'wood'], ['mineral wool batt', 0.26, 'insulation'], ['rigid foam board', 0.2, 'rigid'], ['limestone', 9.0, 'stone']];
  // an elevation of a wall with openings (not to scale): w by h ft, openings [[w, h]]
  function e10ElevFig(w, h, ops, fill) {
    const d = dw(640, 300, 'Wall elevation (not to scale)'), sc = Math.min(360 / w, 190 / h), x0 = 130, y0 = 40;
    d.shapes.push(sRect(null, x0, y0, w * sc, h * sc, { weight: 3, fill: fill || 'cmu' }));
    let x = x0 + 24;
    ops.forEach(function (o) { d.shapes.push(sRect(null, x, y0 + (h - o[1]) * sc * 0.6, o[0] * sc, o[1] * sc, { weight: 2, fill: 'glass' })); x += o[0] * sc + 24; });
    d.shapes.push(sDim(x0, y0 + h * sc + 34, x0 + w * sc, y0 + h * sc + 34, w + '′-0″', 0));
    d.shapes.push(sDim(x0 + w * sc + 40, y0, x0 + w * sc + 40, y0 + h * sc, h + '′-0″', 0));
    return d;
  }
  // a window with the two ways the room delivers heat to its inside surface
  function e10GlassFig() {
    const d = dw(640, 240, 'Heat delivered to the inside surface of a window (not to scale)');
    d.shapes.push(sRect(null, 330, 40, 14, 160, { fill: 'glass', weight: 2 }));
    d.shapes.push(sArrow(110, 80, 326, 80, { weight: 2 })); d.shapes.push(sText(110, 62, 'Convection from the room air', { size: 13 }));
    d.shapes.push(sArrow(110, 150, 326, 150, { weight: 2 })); d.shapes.push(sText(110, 132, 'Radiation from room surfaces', { size: 13 }));
    d.shapes.push(sText(360, 120, 'Inside surface of the glass', { size: 13 }));
    d.shapes.push(sText(60, 215, 'Room', { size: 13 }));
    return d;
  }
  const E10MODES = [
    { sit: 'A tenant who sits beside a large single-glazed window in a lobby feels cold on a winter afternoon although the thermostat reads {ta}°F and the air is still.', mode: 'radiation',
      right: 'The tenant\'s body loses heat by radiation to the cold glass, which is far colder than the air.', wrong: ['The tenant loses heat by conduction through the still air to the window glass, a layer of air being a good conductor.', 'Convection currents carry the warm air away from the tenant at the same rate as at an interior wall.', 'The cold glass conducts the outdoor cold directly into the tenant\'s skin.'] },
    { sit: 'On a cold morning the facilities manager of an invented school finds frost on a classroom ceiling in a line along the outside wall, where a concrete floor slab runs through the insulated wall out to a balcony.', mode: 'conduction',
      right: 'The concrete slab conducts heat through the insulation much faster than the insulation does, a thermal bridge.', wrong: ['Wind strips heat from the balcony surface by convection, so the ceiling frosts.', 'The slab radiates its heat to the sky, so the ceiling above it frosts.', 'Warm room air rises by convection through the slab and cools against the frame.'] },
    { sit: 'During a storm the outdoor air temperature at an invented hospital stays at {ta}°F, yet the heat loss through its uninsulated wall rises sharply when a {ws}-mph wind begins.', mode: 'convection',
      right: 'The wind thins the outside air film and raises the convective coefficient, so heat leaves the wall surface faster.', wrong: ['The wind raises the conductivity of the wall material.', 'The wind increases the radiation from the wall to the sky, which is the main loss.', 'The wind adds heat to the wall by compressing the air.'] },
    { sit: 'A bright aluminum foil facing a closed attic air space cuts the heat flow across the space on a cold night, although the foil adds almost no thickness.', mode: 'radiation',
      right: 'The foil has a low emissivity, so it cuts the radiation across the air space, which would otherwise carry much of the heat.', wrong: ['The foil adds conductive resistance because metal is a poor conductor.', 'The foil stops convection by sealing the air space, and radiation across it is unaffected.', 'The foil raises the air film coefficient on the warm side.'] },
    { sit: 'A hot water pipe runs through an invented mechanical room, and the air near its ceiling is much warmer than the air at the floor.', mode: 'convection',
      right: 'Air warmed at the pipe is lighter and rises, so convection carries the heat to the ceiling.', wrong: ['Conduction through the air carries the heat upward faster than convection.', 'The pipe\'s radiation heats only the ceiling.', 'The pipe conducts heat through the floor slab to the ceiling.'] },
    { sit: 'With no wind and a still room, heat passes from the inside face of a {th}-in. masonry wall to its outside face, the two faces being at different temperatures.', mode: 'conduction',
      right: 'Heat is conducted through the solid masonry from the warm face to the cool face.', wrong: ['Convection carries the heat through the voids in the brick faster than the solid conducts it.', 'Radiation across the solid masonry carries most of the heat.', 'The heat moves by evaporation of moisture in the wall.'] }];

  // why each wrong statement of E10MODES fails, in the same order as its wrong array
  const E10MODEWHY = [
    ['Still air is a poor conductor, and the tenant is not touching the glass, so the loss is by radiation across the gap.', 'The air is still and the interior walls are warm, so this would not make the window side colder; the difference comes from the cold glass.', 'Cold is not conducted into the skin; heat leaves the warm body, and since the tenant is not touching the glass it leaves by radiation.'],
    ['Wind cools the balcony surface, but the frost is on the ceiling inside the room; the heat reaches that ceiling through the slab, by conduction.', 'Radiation to the sky does not explain frost along a line inside the room; the slab carries the heat out by conduction.', 'Convection needs a moving fluid, and air does not move through solid concrete.'],
    ['Conductivity is a property of the material and does not change with the wind.', 'Radiation depends on the surface and sky temperatures, not on the wind speed.', 'Wind does not heat the air; moving air carries heat away from the surface.'],
    ['Metals are good conductors, and a foil this thin adds almost no conductive resistance.', 'The air space is already closed; the foil\'s benefit is that it cuts the radiation across the space.', 'A higher film coefficient would let heat pass more easily, not less; the foil works by its low emissivity.'],
    ['Air is a poor conductor, and warm air rising carries the heat much faster than conduction through still air.', 'The pipe radiates to every surface it sees; radiation does not explain why the air near the ceiling is warmer than the air at the floor.', 'Conduction through a slab would warm the floor, not the air near the ceiling; buoyant warm air does that.'],
    ['The masonry is solid; any pores are tiny, so convection through them is negligible next to conduction.', 'Radiation crosses open gaps, not solid material.', 'A steady heat flow through a dry wall is conduction; evaporation needs moisture and is not the mode here.']];

  G['C10-03'] = function (r) {
    const kind = r.pick(['conduction', 'interface', 'combined', 'layers-table', 'mode-mc', 'share-mc']);
    if (kind === 'conduction') {
      const m = r.pick(E10MAT.filter(function (x) { return x[2] === 'brick' || x[2] === 'concrete' || x[2] === 'cmu' || x[2] === 'stone'; })), L = r.pick([4, 6, 8, 10, 12]), w = r.step(20, 48, 4), hh = r.pick([9, 10, 12]);
      const nop = r.int(1, 3), ops = [], oA = [];
      for (let i = 0; i < nop; i++) { const ow = r.pick([3, 4, 5, 6]), oh = r.pick([4, 5]); ops.push([ow, oh]); oA.push(ow * oh); }
      const gross = w * hh, net = gross - e10Sum(oA), ti = r.int(68, 72), to = r.step(-5, 35, 5), Q = m[1] * net * (ti - to) / L, proj = r.pick(E10PROJ);
      if (net < 0.6 * gross || Q < 800) again();
      return e10Num({
        prompt: 'A ' + w + '-ft-long, ' + hh + '-ft-high wall of ' + proj + ' is ' + L + ' in. of ' + m[0] + ' with $k = ' + fx(m[1], m[1] < 1 ? 2 : 1) + '$ Btu·in./(h·ft²·°F). It has ' + nop + ' glazed opening' + (nop > 1 ? 's' : '') + (nop > 1 ? ' (' : ', ') + ops.map(function (o) { return o[0] + ' ft by ' + o[1] + ' ft'; }).join(nop > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ', and $1') + (nop > 1 ? ')' : '') +
          ' that are not part of the wall. The inside face of the wall is at ' + ti + '°F and the outside face at ' + e10S(to, 0) + '°F. Use $Q = kA\\,\\Delta T / L$ for the net wall area. Find the conductive heat flow through the wall, to the nearest 10 Btu/h.' + fig(e10ElevFig(w, hh, ops, m[2])) +
          'The figure shows the wall in elevation with its openings (not to scale).',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Subtract the area of the openings from the gross wall area; only the net area conducts through the ' + m[0] + '.', 'Apply $Q = kA\\Delta T/L$ with $L$ in inches (the same inches as in $k$) and $\\Delta T$ between the two faces.'],
        why: 'Gross area $' + w + ' \\times ' + hh + ' = ' + gross + '$ ft²; openings $' + e10Sum(oA) + '$ ft²; net area $' + net + '$ ft². $\\Delta T = ' + ti + ' - ' + e10P(to, 0) + ' = ' + (ti - to) + '$°F. $Q = ' + fx(m[1], 2) + ' \\times ' + net + ' \\times ' + (ti - to) + ' / ' + L + ' = ' + tnum(Q, 0) + '$ Btu/h, which is ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10. Using the gross area would overstate the loss.',
        meta: { kind: kind, k: m[1], L: L, w: w, h: hh, openings: ops, ti: ti, to: to },
      });
    }
    if (kind === 'interface') {
      const ms = r.shuffle(E10MAT.filter(function (x) { return x[2] === 'brick' || x[2] === 'concrete' || x[2] === 'cmu' || x[2] === 'stone'; })).slice(0, 1), ins = r.pick([E10MAT[6], E10MAT[7]]);
      const m1 = ms[0], L1 = r.pick([4, 6, 8]), L2 = r.pick([2, 3, 3.5, 4]), ti = r.int(68, 72), to = r.step(-10, 30, 5), R1 = L1 / m1[1], R2 = L2 / ins[1], q = (ti - to) / (R1 + R2), Ti = ti - q * R1, proj = r.pick(E10PROJ);
      const layers = [{ fill: m1[2], w: L1, label: 'A' }, { fill: ins[2], w: L2 + 1, label: 'B' }];
      return e10Num({
        prompt: 'A wall of ' + proj + ' has two layers in series, inside to outside: layer A, ' + L1 + ' in. of ' + m1[0] + ' ($k = ' + fx(m1[1], 1) + '$ Btu·in./(h·ft²·°F)), and layer B, ' + fx(L2, 1).replace('.0', '') + ' in. of ' + ins[0] + ' ($k = ' + fx(ins[1], 2) + '$). The inside face of layer A is at ' + ti + '°F and the outside face of layer B is at ' + e10S(to, 0) +
          '°F. Heat flows steadily through both layers. Find the temperature at the joint between the layers, to the nearest 0.1°F.' + fig(e10WallFig(layers, 'Two-layer wall, inside at left (not to scale)', { h: 200 })),
        v: Ti, d: 1, unit: '°F',
        hints: ['Find the R-value of each layer, $R = L/k$, and the heat flux through the pair: $q = \\Delta T / (R_A + R_B)$.', 'The temperature drops across layer A by $q R_A$ from the inside face; subtract that from the inside temperature.'],
        why: '$R_A = ' + L1 + '/' + fx(m1[1], 1) + ' = ' + fx(R1, 3) + '$ and $R_B = ' + fx(L2, 1) + '/' + fx(ins[1], 2) + ' = ' + fx(R2, 3) + '$ h·ft²·°F/Btu. The flux is $q = (' + ti + ' - ' + e10P(to, 0) + ')/' + fx(R1 + R2, 3) + ' = ' + fx(q, 3) + '$ Btu/(h·ft²). The drop across A is $q R_A = ' + fx(q * R1, 2) + '$°F, so the joint is at $' + ti + ' - ' + fx(q * R1, 2) + ' = ' + fx(Ti, 2) + '$°F, or ' + fx(Ti, 1) + '°F. Almost the whole drop falls across the insulation, so the joint stays close to the inside temperature.',
        meta: { kind: kind, k1: m1[1], L1: L1, k2: ins[1], L2: L2, ti: ti, to: to },
      });
    }
    if (kind === 'combined') {
      const A = r.step(20, 120, 10), ta = r.int(70, 74), ts = r.int(44, 58), tr = ta - r.int(1, 4), hc = r.pick([0.9, 1.1, 1.3, 1.5]), hr = r.pick([0.6, 0.7, 0.8, 0.9]), proj = r.pick(E10PROJ);
      const Qc = hc * A * (ta - ts), Qr = hr * A * (tr - ts), Q = Qc + Qr;
      return e10Num({
        prompt: 'The inside surface of ' + (A === 80 ? 'an ' : 'a ') + A + '-ft² window in ' + proj + ' is at ' + ts + '°F. The room air is at ' + ta + '°F, and the other room surfaces that the glass sees (their mean radiant temperature) are at ' + tr + '°F. The convective coefficient at the glass is $h_c = ' + fx(hc, 1) + '$ Btu/(h·ft²·°F), and the linearized radiative coefficient is $h_r = ' + fx(hr, 1) +
          '$ Btu/(h·ft²·°F). Heat reaches the glass surface by convection from the air, $Q_c = h_c A (t_a - t_s)$, and by radiation from the room surfaces, $Q_r = h_r A (t_r - t_s)$.' + fig(e10GlassFig()) + 'Find the total heat delivered to the glass surface, to the nearest 10 Btu/h.',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Compute the convective part and the radiative part separately: each uses its own temperature difference to the glass surface.', 'Add the two heat flows; the two modes work in parallel at the surface.'],
        why: '$Q_c = ' + fx(hc, 1) + ' \\times ' + A + ' \\times (' + ta + ' - ' + ts + ') = ' + tnum(Qc, 0) + '$ Btu/h and $Q_r = ' + fx(hr, 1) + ' \\times ' + A + ' \\times (' + tr + ' - ' + ts + ') = ' + tnum(Qr, 0) + '$ Btu/h. Their sum is ' + fmtc(Q, 0) + ' Btu/h, or ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10. Radiation supplies ' + fx(100 * Qr / Q, 0) + '% of it, which is why a cold window chills a person even when the air is warm.',
        meta: { kind: kind, A: A, ta: ta, ts: ts, tr: tr, hc: hc, hr: hr },
      });
    }
    if (kind === 'layers-table') {
      // four layers from inside to outside, each with a realistic thickness
      const GY = ['gypsum board', 1.1, [0.5, 0.625]], BT = ['mineral wool batt', 0.26, [3.5, 5.5]], PL = ['plywood sheathing', 0.8, [0.625, 0.75]], FM = ['rigid foam board', 0.2, [1, 1.5, 2, 2.5]],
        BR = ['face brick', 5.0, [3.5, 4]], CB = ['concrete block', 6.5, [6, 8]], WS = ['wood siding', 0.9, [0.75]];
      const tpl = r.pick([[GY, BT, PL, WS], [GY, BT, FM, BR], [GY, CB, FM, BR], [GY, BT, PL, BR], [GY, BT, FM, WS]]);
      const lay = tpl.map(function (l) { return [l[0], l[1]]; }), th = tpl.map(function (l) { return r.pick(l[2]); });
      const Rs = lay.map(function (l, i) { return roundTo(th[i] / l[1], 2); }), tot = e10Sum(Rs) + 0.68 + 0.17, ti = r.int(68, 72), to = r.step(-5, 30, 5), q = roundTo((ti - to) / roundTo(tot, 2), 2), proj = r.pick(E10PROJ);
      const rows = lay.map(function (l, i) { return [l[0], e10N(th[i], 3), fx(l[1], l[1] < 1 ? 2 : 1), e10B(Rs[i], 2)]; });
      rows.push(['Total R with both air films (R-0.68 inside, R-0.17 outside)', '—', '—', e10B(tot, 2, 0.02)]);
      rows.push(['Heat flux $q = \\Delta T / R_{total}$ (Btu/(h·ft²))', '—', '—', e10B(q, 2, 0.005)]);
      return tb({
        prompt: 'A wall in ' + proj + ' is built of the four layers below, listed from inside to outside. Find the R-value of each layer from its thickness and conductivity, $R = L/k$, rounding each to two decimal places. Then add the rounded R-values and the two air films (R-0.68 inside and R-0.17 outside) to get the total, and find the steady heat flux $q$ when the inside air is at ' + ti + '°F and the outside air at ' + e10S(to, 0) +
          '°F, using the rounded total. Give every entry to two decimal places.',
        header: ['Layer', 'Thickness (in.)', 'k (Btu·in./(h·ft²·°F))', 'Entry'], rows: rows,
        hints: ['Divide each thickness in inches by its conductivity to get the layer\'s R-value.', 'Add the four R-values and the two films (layers in series add), then divide the temperature difference by the total R to get the flux.'],
        why: 'Each $R = L/k$: ' + lay.map(function (l, i) { return l[0] + ' ' + e10N(th[i], 3) + '/' + fx(l[1], 2) + ' = ' + fx(Rs[i], 2); }).join('; ') + '. The total is ' + fx(e10Sum(Rs), 2) + ' + 0.68 + 0.17 = ' + fx(tot, 2) + '. The flux is $(' + ti + ' - ' + e10P(to, 0) + ')/' + fx(tot, 2) + ' = ' + fx(q, 2) + '$ Btu/(h·ft²).',
        meta: { kind: kind, th: th, k: lay.map(function (l) { return l[1]; }), films: [0.68, 0.17], ti: ti, to: to },
      });
    }
    if (kind === 'mode-mc') {
      const s = r.pick(E10MODES), ta = r.int(70, 74), ws = r.pick([20, 25, 30, 35]), th = r.pick([8, 12]);
      const fill = function (t) { return t.replace('{ta}', ta).replace('{ws}', ws).replace('{th}', th); };
      return mc(r, {
        prompt: fill(s.sit) + ' Which statement best explains it?',
        right: s.right, wrong: s.wrong,
        hints: ['Ask whether the heat moves through a solid, with a moving fluid, or across a gap by electromagnetic waves.', 'Find what is unusual in the situation described (a cold surface, a gap, a moving fluid) and ask which mode its temperature difference drives.'],
        why: s.right + ' The other statements fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10MODEWHY[E10MODES.indexOf(s)][i]; }).join(' ') ,
        meta: { kind: kind, mode: s.mode, ta: ta },
      });
    }
    // share-mc: the share of the heat reaching a cold surface that arrives by radiation
    const ta = r.int(70, 74), tr = ta - r.int(1, 5), ts = r.int(45, 60), hc = r.pick([0.8, 1.0, 1.2, 1.5]), hr = r.pick([0.6, 0.8, 1.0, 1.2]), proj = r.pick(E10PROJ);
    const Qc = hc * (ta - ts), Qr = hr * (tr - ts), right = 100 * Qr / (Qc + Qr), e1 = 100 * hr / (hc + hr), e2 = 100 * Qc / (Qc + Qr), e3 = 100 * Qr / Qc;
    const vals = [right, e1, e2, e3].map(function (x) { return Math.round(x); });
    if (!spread(vals, 0.04)) again();
    return mc(r, {
      prompt: 'A cold exterior wall surface in ' + proj + ' is at ' + ts + '°F. The room air is at ' + ta + '°F, and the other room surfaces (the mean radiant temperature) are at ' + tr + '°F. Heat reaches the cold surface by convection from the air, with $h_c = ' + fx(hc, 1) + '$ Btu/(h·ft²·°F), and by radiation from the room surfaces, with a linearized $h_r = ' + fx(hr, 1) +
        '$ Btu/(h·ft²·°F). What percentage of the heat that reaches the surface arrives by radiation?',
      right: vals[0] + '%', wrong: vals.slice(1).map(function (v) { return v + '%'; }),
      hints: ['Each mode\'s heat flux per ft² is its coefficient times its own temperature difference to the surface.', 'The radiative share is the radiative flux divided by the sum of the two fluxes.'],
      why: 'Convection: $' + fx(hc, 1) + ' \\times (' + ta + ' - ' + ts + ') = ' + fx(Qc, 2) + '$ Btu/(h·ft²); radiation: $' + fx(hr, 1) + ' \\times (' + tr + ' - ' + ts + ') = ' + fx(Qr, 2) + '$. The radiative share is $' + fx(Qr, 2) + '/(' + fx(Qc + Qr, 2) + ') = ' + vals[0] + '\\%$. ' + vals[1] + '% compares the coefficients only, as though both modes had the same temperature difference; ' + vals[2] +
        '% is the convective share; ' + vals[3] + '% is the ratio of radiation to convection rather than a share of the total.',
      meta: { kind: kind, ta: ta, tr: tr, ts: ts, hc: hc, hr: hr },
    });
  };

  // ---------- C10-04 R-values and U-factors ----------
  const E10L = {
    gyp: { name: 'gypsum board', fill: 'gypsum', k: 1.1, t: 0.5, R: 0.45 },
    batt: { name: 'mineral wool batt', fill: 'insulation', k: 0.26 },
    foam: { name: 'rigid foam board', fill: 'rigid', k: 0.2 },
    ply: { name: 'plywood sheathing', fill: 'plywood', k: 0.8, t: 0.5, R: 0.62 },
    air: { name: 'ventilated air space', fill: 'none', k: null, t: 1, R: 1.0 },
    brick: { name: 'face brick', fill: 'brick', k: 5.0, t: 3.625, R: 0.73 },
    cmu: { name: 'concrete block', fill: 'cmu', k: 6.5, t: 7.625, R: 1.17 },
    siding: { name: 'wood siding', fill: 'wood', k: 0.9, t: 0.75, R: 0.83 },
  };
  const E10TEMPL = [['gyp', 'batt', 'ply', 'siding'], ['gyp', 'batt', 'ply', 'foam', 'siding'], ['gyp', 'batt', 'ply', 'foam', 'air', 'brick'], ['gyp', 'foam', 'cmu', 'brick'], ['gyp', 'batt', 'ply', 'air', 'brick']];
  // one assembly from a template: layers [{key, name, fill, k, t, R}] with the insulation's R drawn from its list
  function e10Assy(r, tm) {
    return tm.map(function (key) {
      const b = E10L[key], o = { key: key, name: b.name, fill: b.fill, k: b.k, t: b.t, R: b.R };
      if (key === 'batt') { o.t = r.pick([3.5, 5.5]); o.R = o.t === 3.5 ? r.pick([11, 13, 15]) : r.pick([19, 21, 23]); }
      if (key === 'foam') { o.R = r.pick([5, 7.5, 10, 12.5, 15]); o.t = o.R / 5; }
      return o;
    });
  }
  // a plan section of a framed wall (not to scale): inside at the bottom; studs and cavities between gypsum board and sheathing
  function e10FramedFig(depth, hasCont) {
    const d = dw(640, 250, 'Plan section of a framed wall: inside at the bottom (not to scale)'), x0 = 200, x1 = 600;
    const bands = [['Gypsum board', 'gypsum', 18], ['Studs and batts', null, 90], ['Plywood sheathing', 'plywood', 16]].concat(hasCont ? [['Continuous insulation', 'rigid', 30]] : []).concat([['Siding', 'wood', 14]]);
    let y = 205;
    bands.forEach(function (b) {
      y -= b[2];
      if (b[1]) d.shapes.push(sRect(null, x0, y, x1 - x0, b[2], { fill: b[1], weight: 2 }));
      else {
        d.shapes.push(sRect(null, x0, y, x1 - x0, b[2], { fill: 'insulation', weight: 2 }));
        [0, 1, 2].forEach(function (k) { d.shapes.push(sRect(null, x0 + k * (x1 - x0 - 22) / 2, y, 22, b[2], { fill: 'wood', weight: 2 })); });
      }
      d.shapes.push(sText(x0 - 8, y + b[2] / 2, b[0], { anchor: 'end', size: 12 }));
    });
    d.shapes.push(sText(x0, 232, 'Inside', { size: 13 })); d.shapes.push(sText(x0, y - 14, 'Outside', { size: 13 }));
    return d;
  }
  // the parallel-path effective R of a framed wall
  function e10Framed(p) {
    const base = 0.68 + 0.45 + 0.62 + 0.14 + 0.17 + (p.Rc || 0), Rcav = base + p.Rn, Rfr = base + 1.25 * p.d, U = (1 - p.f) / Rcav + p.f / Rfr;
    return { Rcav: Rcav, Rfr: Rfr, U: U, Reff: 1 / U };
  }
  function e10FramedText(p, proj) {
    return 'A wall of ' + proj + ' is framed with 2×' + (p.d === 3.5 ? '4' : '6') + ' studs (' + p.d + ' in. deep) with R-' + p.Rn + ' batts in the cavities. From inside to outside the layers are: the inside air film (R-0.68), gypsum board (R-0.45), the stud or batt, plywood sheathing (R-0.62), ' +
      (p.Rc ? 'continuous rigid insulation (R-' + p.Rc + ') across the studs and cavities, ' : '') + 'wood siding (R-0.14) and the outside air film (R-0.17). The studs are R-1.25 per inch of depth, and the framing (studs, plates and headers) takes ' + pct(p.f, 0) + ' of the wall area. ';
  }

  G['C10-04'] = function (r) {
    const kind = r.pick(['wall-table', 'parallel', 'cont-gain', 'percent-nominal', 'series-mc', 'hot-bridge', 'hot-mostR']);
    if (kind === 'wall-table') {
      const tm = r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[2], E10TEMPL[4]]), proj = r.pick(E10PROJ);
      const rin = { gyp: 0.9, batt: r.pick([3.6, 3.7, 4.0]), ply: 1.25, foam: 5, brick: 0.2 };
      const th = { gyp: 0.5, batt: r.pick([3.5, 5.5]), ply: 0.5, foam: r.pick([1, 1.5, 2, 2.5]), brick: 3.625 };
      const rows = [['Inside air film', '—', '—', '0.680']], Rs = [0.68], blanks = [], desc = [];
      tm.forEach(function (key) {
        if (rin[key] !== undefined) {
          const R = roundTo(th[key] * rin[key], 3); Rs.push(R); blanks.push(R);
          rows.push([e10Cap(E10L[key].name), fx(th[key], th[key] === 3.625 ? 3 : 1), fx(rin[key], 2), e10B(R, 3)]);
          desc.push(E10L[key].name + ' ' + e10N(th[key], 3) + ' × ' + fx(rin[key], 2) + ' = ' + fx(R, 3));
        } else {
          const fixedR = key === 'air' ? 0.9 : 0.14; Rs.push(fixedR);
          rows.push([key === 'air' ? 'Ventilated air space' : 'Wood siding', '—', '—', fx(fixedR, 3)]);
        }
      });
      rows.push(['Outside air film', '—', '—', '0.170']); Rs.push(0.17);
      const tot = roundTo(e10Sum(Rs), 3), U = roundTo(1 / tot, 3);
      rows.push(['Total R of the wall', '—', '—', e10B(tot, 3, 0.002)]);
      rows.push(['U-factor, $1/R_{total}$ (Btu/(h·ft²·°F))', '—', '—', e10B(U, 3, 0.0005)]);
      return tb({
        prompt: 'The wall of ' + proj + ' has the layers below, from inside to outside. For each layer with a thickness and an R-value per inch, find its R-value as thickness × R per inch; the other layers have their R-values given. Round each R-value to three decimal places and carry the rounded values. Then find the total R-value of the wall (air films included) and its U-factor, also to three decimal places.',
        header: ['Layer', 'Thickness (in.)', 'R per inch', 'R (h·ft²·°F/Btu)'], rows: rows,
        hints: ['A layer\'s R-value is its thickness times its R per inch; layers and air films in series add their R-values.', 'The U-factor is the reciprocal of the total R-value, which includes both air films.'],
        why: 'Layer R-values: ' + desc.join('; ') + '. Adding every layer and both films (0.68 and 0.17): $R_{total} = ' + fx(tot, 3) + '$, so $U = 1/' + fx(tot, 3) + ' = ' + fx(U, 3) + '$ Btu/(h·ft²·°F). Resistances add in series; U-factors never do.',
        meta: { kind: kind, layers: tm.map(function (key) { return rin[key] !== undefined ? { t: th[key], rin: rin[key] } : { R: key === 'air' ? 0.9 : 0.14 }; }), films: [0.68, 0.17] },
      });
    }
    if (kind === 'parallel' || kind === 'cont-gain' || kind === 'percent-nominal') {
      const d = r.pick([3.5, 5.5]), Rn = d === 3.5 ? r.pick([11, 13, 15]) : r.pick([19, 21, 23]), f = r.pick([0.15, 0.2, 0.22, 0.25]), proj = r.pick(E10PROJ);
      const Rc = kind === 'cont-gain' ? r.pick([5, 7.5, 10]) : kind === 'parallel' ? r.pick([0, 0, 5, 7.5]) : 0;
      const p = { d: d, Rn: Rn, f: f, Rc: Rc }, w = e10Framed(p), w0 = e10Framed({ d: d, Rn: Rn, f: f, Rc: 0 });
      const meta = { kind: kind, d: d, Rn: Rn, f: f, Rc: Rc };
      const txt = e10FramedText(p, proj) + 'Use the parallel-path method, $U_{avg} = f_{cav}/R_{cav} + f_{fr}/R_{fr}$ and $R_{eff} = 1/U_{avg}$, where each path\'s R-value includes every layer and both air films.' + fig(e10FramedFig(d, Rc > 0)) +
        'The figure shows a plan section of the wall: the studs and the batts between them lie between the gypsum board and the sheathing. ';
      const steps = 'Cavity path: $R_{cav} = ' + fx(w.Rcav, 2) + '$; framing path: $R_{fr} = ' + fx(w.Rfr, 2) + '$ (the stud is $1.25 \\times ' + d + ' = ' + fx(1.25 * d, 3) + '$). $U_{avg} = ' + fx(1 - f, 2) + '/' + fx(w.Rcav, 2) + ' + ' + fx(f, 2) + '/' + fx(w.Rfr, 2) + ' = ' + fx(w.U, 4) + '$, so $R_{eff} = ' + fx(w.Reff, 2) + '$. ';
      const hn = ['Build two R-values: one along the cavity (with the batt) and one along the framing (with the stud\'s R-value in place of the batt).', 'Weight the U-factors, not the R-values, by area: $U_{avg} = f_{cav}/R_{cav} + f_{fr}/R_{fr}$.'];
      if (kind === 'parallel') return e10Num({ prompt: txt + 'Find the effective R-value of the wall, to the nearest 0.1.', v: w.Reff, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu', hints: hn, why: steps + 'To the nearest 0.1 that is ' + fx(w.Reff, 1) + '. The effective R is lower than the cavity path\'s ' + fx(w.Rcav, 2) + ' because the framing path is much weaker.', meta: meta });
      if (kind === 'percent-nominal') {
        return e10Num({ prompt: txt + 'Express the effective R-value of the wall as a percentage of the batts\' nominal R-' + Rn + ', to the nearest whole number.', v: 100 * w.Reff / Rn, d: 0, tol: '1', unit: '%',
          hints: hn, why: steps + 'The effective R-value is $' + fx(w.Reff, 2) + '/' + Rn + ' = ' + fx(100 * w.Reff / Rn, 1) + '\\%$ of the nominal R-' + Rn + ', or ' + fx(100 * w.Reff / Rn, 0) + '% to the nearest whole number. The wall performs far below the number printed on the batts.', meta: meta });
      }
      const gain = w.Reff - w0.Reff;
      return e10Num({ prompt: txt + 'Find the effective R-value of this wall and of the same wall without its continuous insulation. By how much does the R-' + Rc + ' continuous insulation raise the effective R-value, to the nearest 0.1?', v: gain, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu',
        hints: ['Find the effective R-value twice: once without the continuous insulation and once with it.', 'The insulation is in series with both paths, so add its R-value to $R_{cav}$ and to $R_{fr}$ before averaging the U-factors.'],
        why: 'Without it: $R_{cav} = ' + fx(w0.Rcav, 2) + '$, $R_{fr} = ' + fx(w0.Rfr, 2) + '$, $R_{eff} = ' + fx(w0.Reff, 2) + '$. With it: $R_{cav} = ' + fx(w.Rcav, 2) + '$, $R_{fr} = ' + fx(w.Rfr, 2) + '$, $R_{eff} = ' + fx(w.Reff, 2) + '$. The gain is ' + fx(gain, 2) + ', or ' + fx(gain, 1) + ' to the nearest 0.1, which exceeds the ' + Rc + ' that was added because the foam also covers the studs, the weak path.', meta: meta });
    }
    if (kind === 'series-mc') {
      const tm = r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[2], E10TEMPL[4]]), a = e10Assy(r, tm), proj = r.pick(E10PROJ);
      const Rl = a.map(function (l) { return l.R; }), sum = e10Sum(Rl), tot = sum + 0.85, ins = a.filter(function (l) { return l.key === 'batt' || l.key === 'foam'; });
      const right = 1 / tot, e1 = e10Sum(Rl.concat([0.68, 0.17]).map(function (R) { return 1 / R; })), e2 = 1 / sum, e3 = 1 / e10Sum(ins.map(function (l) { return l.R; }));
      const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 4); });
      if (!spread(vals, 0.02)) again();
      const L = 'ABCDEFG', f = function (x) { return 'U = ' + fx(x, 4); };
      const layers = a.map(function (l, i) { return { fill: l.fill, w: l.t, label: L[i] }; });
      return mc(r, {
        prompt: 'The wall of ' + proj + ' has these layers from inside to outside: ' + a.map(function (l, i) { return L[i] + ' ' + l.name + ' (R-' + e10N(l.R, 2) + ')'; }).join(', ') + '. The inside air film is R-0.68 and the outside air film is R-0.17 (all in h·ft²·°F/Btu). The wall has no framing. What is its U-factor in Btu/(h·ft²·°F)?' + fig(e10WallFig(layers, 'Wall section, inside at left (not to scale)', { h: 230 })),
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Layers in series add their R-values, and the air films are layers too.', 'The U-factor is the reciprocal of the total R-value, never the sum of the layers\' U-factors.'],
        why: 'The total is $' + a.map(function (l) { return e10N(l.R, 2); }).concat(['0.68', '0.17']).join(' + ') + ' = ' + fx(tot, 2) + '$, so $U = 1/' + fx(tot, 2) + ' = ' + fx(right, 4) + '$. ' + fx(e1, 4) + ' adds the U-factors of the layers and films; ' + fx(e2, 4) + ' leaves out both air films; ' + fx(e3, 4) + ' counts only the insulation\'s R-value and ignores every other layer.',
        meta: { kind: kind, R: Rl, films: [0.68, 0.17] },
      });
    }
    // hotspots on a wall section
    const letters = 'ABCDEFGH';
    if (kind === 'hot-bridge') {
      const a = e10Assy(r, r.pick([E10TEMPL[0], E10TEMPL[1], E10TEMPL[3], E10TEMPL[2]])), insI = a.findIndex(function (l) { return l.key === 'batt' || l.key === 'foam'; });
      const bt = r.pick([['dense concrete slab edge', 12, 'concrete', 44, 36], ['steel shelf angle', 310, 'steel', 30, 0], ['steel clip', 310, 'steel', 26, 0]]);
      const ids = r.shuffle(letters.slice(0, a.length + 1).split('')), idL = ids.slice(0, a.length), idB = ids[a.length];
      const layers = a.map(function (l, i) { return { id: idL[i], fill: l.fill, w: l.t, label: idL[i] }; });
      const d = e10WallFig(layers, 'Wall section, inside at left (not to scale)');
      const xb = d.pos[insI][0], xe = d.pos[a.length - 1][1] + bt[4], ym = d.y0 + 52;
      d.shapes.push(sRect(idB, xb, ym - bt[3] / 2, xe - xb, bt[3], { fill: bt[2], weight: 2, label: idB }));
      const legend = a.map(function (l, i) { return '| ' + idL[i] + ' | ' + e10Cap(l.name) + ' | ' + (l.k == null ? '—' : fx(l.k, l.k < 1 ? 2 : 1)) + ' |'; }).concat(['| ' + idB + ' | ' + e10Cap(bt[0]) + ' | ' + bt[1] + ' |']).sort().join('\n');
      return hot({
        prompt: 'The section below is a wall of an invented building, inside at the left, with the lettered elements listed in the table (conductivity $k$ in Btu·in./(h·ft²·°F)). One element passes through the insulated part of the wall.\n\n| Element | Material | $k$ |\n|---|---|---:|\n' + legend +
          '\n\nClick the thermal bridge: the element that crosses the insulation and carries heat through it far faster than the insulation does.',
        drawing: d, answer: [idB],
        hints: ['A thermal bridge is a path of high conductivity that crosses the insulation, in parallel with it rather than in series.', 'Compare the conductivities in the table and look for the element that reaches across the insulation layer.'],
        why: 'Element ' + idB + ', the ' + bt[0] + ' ($k = ' + bt[1] + '$), runs through the insulated layer, so heat flows through it in parallel with the insulation ($k = ' + fx(a[insI].k, 2) + '$), about ' + fmtc(bt[1] / a[insI].k, 0) + ' times as readily. The layers lie in series with the insulation and do not bypass it, so they are not bridges.',
        meta: { kind: kind, ids: idL.concat([idB]), bridge: idB, ks: a.map(function (l) { return l.k; }).concat([bt[1]]), insulation: idL[insI] },
      });
    }
    // hot-mostR: the layer that adds the most R
    const a = e10Assy(r, r.pick(E10TEMPL)), ids = r.shuffle(letters.slice(0, a.length).split(''));
    const Rs = a.map(function (l) { return l.R; }), sorted = Rs.slice().sort(function (x, y) { return y - x; });
    if (sorted[0] - sorted[1] < 1) again();
    const ans = ids[Rs.indexOf(sorted[0])];
    const layers = a.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.t, label: ids[i] }; });
    const legend = a.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.t, 3) + ' | ' + e10N(l.R, 2) + ' |'; }).sort().join('\n');
    return hot({
      prompt: 'The section below is a wall of an invented clinic, inside at the left. The layers are lettered; their thicknesses (in.) and R-values (h·ft²·°F/Btu) are in the table.\n\n| Layer | Material | Thickness (in.) | R-value |\n|---|---|---:|---:|\n' + legend + '\n\nClick the layer that adds the most R-value to the wall.',
      drawing: e10WallFig(layers, 'Wall section, inside at left (not to scale)'), answer: [ans],
      hints: ['In a series wall every layer adds its own R-value; the thickest layer on the drawing is not necessarily the one with the most R.', 'Compare the R-value column, not the drawn widths (the drawing is not to scale).'],
      why: 'The R-values are ' + a.map(function (l, i) { return ids[i] + ' ' + e10N(l.R, 2); }).sort().join(', ') + '. Layer ' + ans + ' (' + a[Rs.indexOf(sorted[0])].name + ', R-' + e10N(sorted[0], 2) + ') adds the most; the next is R-' + e10N(sorted[1], 2) + '. Every other layer adds no more than that, so a layer\'s drawn width is not a guide to its R-value.',
      meta: { kind: kind, ids: ids, R: Rs },
    });
  };

  // ---------- C10-05 Heat loss ----------
  function e10House(r) {
    const L = r.step(24, 48, 4), W = r.step(20, 32, 4), H = r.pick([8, 9, 10]), nw = r.int(4, 8), aw = r.pick([12, 15, 20]), nd = 2, ad = 20;
    const o = { L: L, W: W, H: H, nw: nw, aw: aw, nd: nd, ad: ad, Uw: r.pick([0.045, 0.05, 0.06, 0.08]), Ug: r.pick([0.3, 0.35, 0.4, 0.5]), Ud: r.pick([0.2, 0.3, 0.4]), Ur: r.pick([0.025, 0.03, 0.035, 0.05]), F: r.pick([0.4, 0.5, 0.6]),
      ach: r.pick([0.3, 0.4, 0.5, 0.6]), ti: 70, to: r.step(-10, 30, 5) };
    o.dT = o.ti - o.to; o.gross = 2 * (L + W) * H; o.Awin = nw * aw; o.Adoor = nd * ad; o.Anet = o.gross - o.Awin - o.Adoor; o.P = 2 * (L + W); o.V = L * W * H; o.Af = L * W;
    o.UAw = o.Uw * o.Anet; o.UAg = o.Ug * o.Awin; o.UAd = o.Ud * o.Adoor; o.UAr = o.Ur * o.Af; o.UAf = o.F * o.P; o.UAenv = o.UAw + o.UAg + o.UAd + o.UAr + o.UAf;
    o.cfm = o.ach * o.V / 60; o.UAinf = 1.08 * o.cfm;
    return o;
  }
  function e10HousePlan(h) {
    const d = dw(640, 330, 'Plan of the building (not to scale)'), sc = Math.min(400 / h.L, 190 / h.W), x0 = 130, y0 = 60, w = h.L * sc, hh = h.W * sc;
    d.shapes.push(sRect(null, x0, y0, w, hh, { weight: 3 }));
    const sides = [[x0 + w * 0.2, y0, x0 + w * 0.34, y0], [x0 + w * 0.62, y0, x0 + w * 0.76, y0], [x0 + w * 0.2, y0 + hh, x0 + w * 0.34, y0 + hh], [x0 + w * 0.62, y0 + hh, x0 + w * 0.76, y0 + hh],
      [x0, y0 + hh * 0.3, x0, y0 + hh * 0.5], [x0 + w, y0 + hh * 0.3, x0 + w, y0 + hh * 0.5], [x0, y0 + hh * 0.7, x0, y0 + hh * 0.85], [x0 + w, y0 + hh * 0.7, x0 + w, y0 + hh * 0.85]];
    for (let i = 0; i < Math.min(h.nw, sides.length); i++) d.shapes.push(sWindow(sides[i][0], sides[i][1], sides[i][2], sides[i][3]));
    d.shapes.push(sDoor(x0 + w * 0.46, y0 + hh, 24, 270, 'right'));
    d.shapes.push(sDoor(x0 + w * 0.46, y0, 24, 90, 'left'));
    d.shapes.push(sDim(x0, y0 + hh + 34, x0 + w, y0 + hh + 34, h.L + '′-0″', 0));
    d.shapes.push(sDim(x0 + w + 40, y0, x0 + w + 40, y0 + hh, h.W + '′-0″', 0));
    d.shapes.push(sNorth(x0 - 50, y0 + 20, 16));
    return d;
  }
  function e10HouseIntro(h, proj) {
    return e10Cap(proj) + ' is a one-story building ' + h.L + ' ft by ' + h.W + ' ft in plan with ' + h.H + '-ft walls, and has ' + h.nw + ' windows of ' + h.aw + ' ft² each and ' + h.nd + ' doors of ' + h.ad + ' ft² each. Its U-factors in Btu/(h·ft²·°F) are ' + e10N(h.Uw, 3) + ' for the walls, ' + e10N(h.Ug, 2) + ' for the windows, ' + e10N(h.Ud, 2) + ' for the doors and ' + e10N(h.Ur, 3) +
      ' for the roof and ceiling; the slab edge loses heat at $F = ' + fx(h.F, 1) + '$ Btu/(h·ft·°F) of perimeter. ';
  }

  G['C10-05'] = function (r) {
    const kind = r.pick(['env-table', 'infiltration', 'ventilation', 'total-design', 'total-mc']);
    const h = e10House(r), proj = r.pick(E10PROJ);
    const hm = { kind: kind, L: h.L, W: h.W, H: h.H, nw: h.nw, aw: h.aw, nd: h.nd, ad: h.ad, Uw: h.Uw, Ug: h.Ug, Ud: h.Ud, Ur: h.Ur, F: h.F, ach: h.ach, ti: h.ti, to: h.to };
    if (kind === 'env-table') {
      const A = h.Anet, uw = roundTo(h.Uw * A, 1), ug = roundTo(h.UAg, 1), ud = roundTo(h.UAd, 1), ur = roundTo(h.UAr, 1), uf = roundTo(h.UAf, 1), tot = roundTo(uw + ug + ud + ur + uf, 1), Q = roundTo(tot * h.dT, 1);
      const tolQ = Math.round((0.25 * h.dT + 0.05) * 100) / 100;
      const rows = [['Net wall (gross wall minus windows and doors)', e10B(A, 1), e10N(h.Uw, 3), e10B(uw, 1)], ['Windows', h.Awin, e10N(h.Ug, 2), e10B(ug, 1)], ['Doors', h.Adoor, e10N(h.Ud, 2), e10B(ud, 1)],
        ['Roof and ceiling', h.Af, e10N(h.Ur, 3), e10B(ur, 1)], ['Slab edge (perimeter)', h.P, fx(h.F, 1), e10B(uf, 1)], ['Total UA', '—', '—', e10B(tot, 1, 0.3)], ['Design heat loss $Q$ (Btu/h) at $\\Delta T = ' + h.dT + '$°F', '—', '—', e10B(Q, 1, tolQ)]];
      return tb({
        prompt: e10HouseIntro(h, proj) + 'Indoor design temperature is ' + h.ti + '°F and the outdoor design temperature is ' + e10S(h.to, 0) + '°F. Find the net wall area (the gross wall area minus the windows and doors), the UA of each component ($U \\times A$, or $F \\times$ perimeter for the slab edge), the total UA and the design heat loss $Q = UA_{total}\\,\\Delta T$. Round every UA to one decimal place, carry the rounded values and give every entry to one decimal place.' + fig(e10HousePlan(h)) +
          'The plan shows the walls with their windows and doors and the building\'s two dimensions (infiltration is not part of this table).',
        header: ['Component', 'Area (ft²) or perimeter (ft)', '$U$ or $F$', 'UA (Btu/(h·°F))'], rows: rows,
        hints: ['The gross wall area is the perimeter times the wall height; subtract every window and door so that no area is counted twice.', 'Multiply each area by its U-factor (the slab edge: perimeter times $F$), add them for the total UA, then multiply by the temperature difference.'],
        why: 'Gross wall: $' + h.P + ' \\times ' + h.H + ' = ' + h.gross + '$ ft²; net wall: $' + h.gross + ' - ' + h.Awin + ' - ' + h.Adoor + ' = ' + A + '$ ft². UA: walls $' + e10N(h.Uw, 3) + ' \\times ' + A + ' = ' + fx(uw, 1) + '$; windows $' + e10N(h.Ug, 2) + ' \\times ' + h.Awin + ' = ' + fx(ug, 1) + '$; doors ' + fx(ud, 1) + '; roof $' + e10N(h.Ur, 3) + ' \\times ' + h.Af + ' = ' + fx(ur, 1) + '$; slab edge $' + fx(h.F, 1) + ' \\times ' + h.P + ' = ' + fx(uf, 1) + '$. Total $UA = ' + fx(tot, 1) + '$ Btu/(h·°F), and $Q = ' + fx(tot, 1) + ' \\times ' + h.dT + ' = ' + tnum(Q, 1) + '$ Btu/h.',
        meta: hm,
      });
    }
    if (kind === 'infiltration') {
      const Q = 1.08 * h.cfm * h.dT;
      return e10Num({
        prompt: e10Cap(proj) + ' is ' + h.L + ' ft by ' + h.W + ' ft in plan with ' + h.H + '-ft ceilings. An air-leakage study estimates that outdoor air leaks in at an average of ' + fx(h.ach, 1) + ' air changes per hour. The indoor design temperature is ' + h.ti + '°F and the outdoor design temperature is ' + e10S(h.to, 0) +
          '°F. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ and $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$. Find the design heat loss caused by infiltration, to the nearest 10 Btu/h.' + fig(e10HousePlan(h)) + 'The plan shows the building\'s plan dimensions.',
        v: Q, d: -1, unit: 'Btu/h',
        hints: ['Find the volume of the building first, then the airflow in cfm; the 60 converts air changes per hour to cubic feet per minute.', 'Then the sensible heat needed to warm that air is $1.08 \\times \\text{cfm} \\times \\Delta T$.'],
        why: '$V = ' + h.L + ' \\times ' + h.W + ' \\times ' + h.H + ' = ' + tnum(h.V, 0) + '$ ft³. $\\text{cfm} = ' + fx(h.ach, 1) + ' \\times ' + tnum(h.V, 0) + ' / 60 = ' + tnum(h.cfm, 1) + '$. $\\Delta T = ' + h.ti + ' - ' + e10P(h.to, 0) + ' = ' + h.dT + '$°F. $Q = 1.08 \\times ' + tnum(h.cfm, 1) + ' \\times ' + h.dT + ' = ' + tnum(Q, 0) + '$ Btu/h, or ' + fmtc(e10Round(Q, -1), 0) + ' Btu/h to the nearest 10.',
        meta: hm,
      });
    }
    const Rp = r.pick([5, 7.5, 10]), Ra = r.pick([0.06, 0.12, 0.18]), occ = r.step(10, 60, 5), Af = r.step(800, 3000, 100), eps = r.pick([0, 0.5, 0.6, 0.7, 0.75]);
    const cfmv = Rp * occ + Ra * Af, Qv = 1.08 * cfmv * h.dT * (1 - eps);
    if (kind === 'ventilation') {
      return e10Num({
        prompt: 'A meeting hall in ' + proj + ' has ' + occ + ' occupants and ' + fmtc(Af, 0) + ' ft² of floor. For this problem, the code in force is taken to require outdoor air of ' + fx(Rp, 1) + ' cfm per person plus ' + fx(Ra, 2) + ' cfm per ft² of floor (use these values, adapted for this problem). The outdoor air is heated from ' + e10S(h.to, 0) + '°F to ' + h.ti + '°F' +
          (eps ? ', and a heat-recovery ventilator transfers ' + pct(eps, 0) + ' of the sensible heat from the exhaust air to the incoming air, so the load is $1.08 \\times \\text{cfm} \\times \\Delta T\\,(1 - \\varepsilon)$ with $\\varepsilon = ' + fx(eps, 2) + '$' : ' with no heat recovery, so the load is $1.08 \\times \\text{cfm} \\times \\Delta T$') + '. Find the ventilation heating load, to the nearest 10 Btu/h.',
        v: Qv, d: -1, unit: 'Btu/h',
        hints: ['First find the required outdoor airflow in cfm: the people term plus the floor-area term.', 'Apply $1.08 \\times \\text{cfm} \\times \\Delta T$ and, if there is heat recovery, multiply by $(1 - \\varepsilon)$.'],
        why: 'Airflow: $' + fx(Rp, 1) + ' \\times ' + occ + ' + ' + fx(Ra, 2) + ' \\times ' + fmtc(Af, 0).replace(',', '{,}') + ' = ' + fx(cfmv, 1) + '$ cfm. $\\Delta T = ' + h.dT + '$°F. $Q = 1.08 \\times ' + fx(cfmv, 1) + ' \\times ' + h.dT + (eps ? ' \\times ' + fx(1 - eps, 2) : '') + ' = ' + tnum(Qv, 0) + '$ Btu/h, or ' + fmtc(e10Round(Qv, -1), 0) + ' Btu/h to the nearest 10.',
        meta: { kind: kind, Rp: Rp, Ra: Ra, occ: occ, Af: Af, eps: eps, ti: h.ti, to: h.to },
      });
    }
    if (kind === 'total-design') {
      const Q = (h.UAenv + h.UAinf) * h.dT + Qv;
      return e10Num({
        prompt: 'A small community room in ' + proj + ' has the envelope below (U-factors in Btu/(h·ft²·°F); the net wall area already excludes the windows and doors).\n\n| Component | Area (ft²) | $U$ |\n|---|---:|---:|\n| Net wall | ' + h.Anet + ' | ' + e10N(h.Uw, 3) + ' |\n| Windows | ' + h.Awin + ' | ' + e10N(h.Ug, 2) + ' |\n| Doors | ' + h.Adoor + ' | ' + e10N(h.Ud, 2) + ' |\n| Roof and ceiling | ' + h.Af + ' | ' + e10N(h.Ur, 3) + ' |\n\n' +
          'The slab edge adds $F P = ' + fx(h.UAf, 1) + '$ Btu/(h·°F). The building volume is ' + fmtc(h.V, 0) + ' ft³ and infiltration is ' + fx(h.ach, 1) + ' air changes per hour. Mechanical ventilation brings in ' + e10N(cfmv, 1) + ' cfm of outdoor air' + (eps ? ' through a heat-recovery ventilator with a sensible effectiveness of ' + fx(eps, 2) : ' with no heat recovery') + '. The design temperatures are ' + h.ti + '°F indoors and ' + e10S(h.to, 0) +
          '°F outdoors. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ for infiltration and $1.08 \\times \\text{cfm} \\times \\Delta T$ for both air loads' + (eps ? ' (the ventilation load is reduced by the factor $1 - \\varepsilon$ for the heat recovery)' : '') + '. Find the total design heat loss, to the nearest 100 Btu/h.',
        v: Q, d: -2, unit: 'Btu/h',
        hints: ['Add up the conduction UA of every component first, including the slab edge, then add the infiltration and ventilation loads.', 'Conduction is $UA\\,\\Delta T$; each air load is $1.08 \\times \\text{cfm} \\times \\Delta T$; the ventilation load is reduced by $(1 - \\varepsilon)$.'],
        why: 'Envelope $UA = ' + fx(h.UAw, 1) + ' + ' + fx(h.UAg, 1) + ' + ' + fx(h.UAd, 1) + ' + ' + fx(h.UAr, 1) + ' + ' + fx(h.UAf, 1) + ' = ' + fx(h.UAenv, 1) + '$ Btu/(h·°F). Infiltration: $\\text{cfm} = ' + fx(h.cfm, 1) + '$, so $1.08 \\times ' + fx(h.cfm, 1) + ' = ' + fx(h.UAinf, 1) + '$ Btu/(h·°F). Conduction plus infiltration: $(' + fx(h.UAenv + h.UAinf, 1) + ')(' + h.dT + ') = ' + tnum((h.UAenv + h.UAinf) * h.dT, 0) + '$ Btu/h. Ventilation: $' + tnum(Qv, 0) + '$ Btu/h. Total ' + fmtc(Q, 0) + ' Btu/h, or ' + fmtc(e10Round(Q, -2), 0) + ' Btu/h to the nearest 100.',
        meta: Object.assign({}, hm, { Rp: Rp, Ra: Ra, occ: occ, AfV: Af, eps: eps, cfmv: cfmv }),
      });
    }
    // total-mc: the design heat loss with infiltration only, and three real errors
    const right = (h.UAenv + h.UAinf) * h.dT, e2 = (h.UAenv + 1.08 * h.ach * h.V) * h.dT, e3 = h.UAenv * h.dT;
    // e1: the gross wall area used for the walls (windows and doors counted twice)
    const e1v = (h.UAenv - h.UAw + h.Uw * h.gross + h.UAinf) * h.dT;
    const vals = [right, e1v, e2, e3].map(function (x) { return e10Round(x, -2); });
    if (!spread(vals, 0.03)) again();
    const f = function (x) { return fmtc(x, 0) + ' Btu/h'; };
    return mc(r, {
      prompt: e10HouseIntro(h, proj) + 'Infiltration is ' + fx(h.ach, 1) + ' air changes per hour in a volume of ' + fmtc(h.V, 0) + ' ft³. The design temperatures are ' + h.ti + '°F indoors and ' + e10S(h.to, 0) + '°F outdoors. Use $\\text{cfm} = \\text{ACH} \\times V / 60$ and $1.08 \\times \\text{cfm} \\times \\Delta T$ for the infiltration. What is the total design heat loss, conduction plus infiltration, to the nearest 100 Btu/h?' + fig(e10HousePlan(h)) + 'The plan shows the building\'s plan dimensions.',
      right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
      hints: ['Use the net wall area for the walls and keep the infiltration in cfm, not in air changes per hour.', 'The infiltration load is $1.08 \\times \\text{cfm} \\times \\Delta T$ with $\\text{cfm} = \\text{ACH} \\times V / 60$.'],
      why: 'Net wall area ' + h.Anet + ' ft²; envelope $UA = ' + fx(h.UAenv, 1) + '$; infiltration $' + fx(h.cfm, 1) + '$ cfm gives $' + fx(h.UAinf, 1) + '$ Btu/(h·°F); the total is $(' + fx(h.UAenv + h.UAinf, 1) + ')(' + h.dT + ') = ' + tnum(right, 0) + '$ Btu/h. ' + f(vals[1]) + ' applies the wall U-factor to the gross wall area, so the windows and doors are counted twice; ' + f(vals[2]) + ' takes cfm as ACH × V without dividing by 60; ' + f(vals[3]) + ' leaves out infiltration.',
      meta: hm,
    });
  };

  // ---------- C10-06 Solar geometry ----------
  // a trig function of an angle in degrees, as TeX: \sin 44^\circ, or \sin(-17.91^\circ) for a negative angle
  function e10Trig(fn, x, d) { return x < 0 ? '\\' + fn + '(' + fx(x, d) + '^\\circ)' : '\\' + fn + ' ' + fx(x, d) + '^\\circ'; }
  const E10DATES = [[1, 20], [2, 15], [3, 21], [4, 15], [5, 20], [6, 21], [7, 25], [8, 21], [9, 21], [10, 15], [11, 10], [12, 21]];
  const E10CARD = { 180: 'south', 135: 'southeast', 150: 'south-southeast', 160: 'south-southeast', 200: 'south-southwest', 210: 'south-southwest', 225: 'southwest', 240: 'west-southwest', 90: 'east', 270: 'west' };
  function e10Sun(lat, m, d, hour) {
    const n = dayOfYear(m, d), dec = declination(n);
    return { n: n, dec: dec, alt: solarAlt(lat, dec, hour), az: solarAz(lat, dec, hour) };
  }
  function e10When(m, d, hour) { const hh = Math.floor(hour), mm = Math.round((hour - hh) * 60); return MONTHS[m - 1] + ' ' + d + ' at ' + hh + ':' + (mm < 10 ? '0' : '') + mm + ' solar time'; }
  function e10SunFormulas() {
    return 'Use Cooper\'s declination $\\delta = 23.45^\\circ \\sin\\!\\big(360^\\circ (284 + n)/365\\big)$ and the hour angle $h = 15^\\circ \\times (\\text{hour} - 12)$ in solar time, with $\\sin\\alpha = \\sin\\phi\\,\\sin\\delta + \\cos\\phi\\,\\cos\\delta\\,\\cos h$. ';
  }
  const E10AZTEXT = 'For the compass bearing $a_s$ (degrees clockwise from north) find $A = \\cos^{-1}\\!\\big[(\\sin\\delta - \\sin\\alpha\\,\\sin\\phi)/(\\cos\\alpha\\,\\cos\\phi)\\big]$ between 0° and 180°; then $a_s = A$ before solar noon and $a_s = 360^\\circ - A$ after it. ';
  // a section through a window and the overhang above it (not to scale)
  function e10OverhangFig(g, hw) {
    const d = dw(640, 300, 'Section through a window and its overhang (not to scale)'), s = 22, yh = 130, X = 380;
    d.shapes.push(sRect(null, X, 30, 22, 250, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, X, yh, 22, hw * s, { fill: 'glass', weight: 2 }));
    d.shapes.push(sRect(null, 250, yh - g * s - 14, X - 250 + 22, 14, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sDim(X + 60, yh - g * s, X + 60, yh, '', 0)); d.shapes.push(sText(X + 76, yh - g * s - 8, g + ' ft', { size: 12 }));
    d.shapes.push(sDim(X + 60, yh, X + 60, yh + hw * s, '', 0)); d.shapes.push(sText(X + 76, yh + hw * s / 2, hw + ' ft', { size: 12 }));
    d.shapes.push(sText(90, yh - g * s - 28, 'Overhang: projection D to find', { size: 13 }));
    d.shapes.push(sText(60, 150, 'Outside', {})); d.shapes.push(sText(X + 120, 60, 'Inside', {}));
    return d;
  }
  // an obstruction and its shadow on level ground (elevation, not to scale)
  function e10ShadowFig(Ho) {
    const d = dw(640, 260, 'Neighbor\'s building and its shadow (not to scale)');
    d.shapes.push(sLine(40, 210, 600, 210, { weight: 3 }));
    d.shapes.push(sRect(null, 400, 70, 60, 140, { fill: 'concrete', weight: 3 }));
    d.shapes.push(sDim(480, 70, 480, 210, Ho + ' ft', 0));
    d.shapes.push(sPoly(null, [[400, 210], [100, 210], [400, 70]], { weight: 1, dash: true }));
    d.shapes.push(sArrow(250, 30, 330, 95, { weight: 2 })); d.shapes.push(sText(150, 30, 'Sun\'s rays', { size: 13 }));
    d.shapes.push(sText(110, 190, 'Shadow', { size: 13 }));
    return d;
  }
  // a rotated building on a site plan: facades A.. with outward bearings; returns the drawing
  function e10SiteFig(theta, ids) {
    const d = dw(640, 420, 'Site plan (not to scale)'), c = [330, 215], hu = 62, hv = 98;
    const vec = function (b) { return [Math.sin(b * RAD), -Math.cos(b * RAD)]; };
    const nU = vec(theta), nV = vec(theta + 90), P = function (u, v) { return [c[0] + nU[0] * u + nV[0] * v, c[1] + nU[1] * u + nV[1] * v]; };
    d.shapes.push(sPoly(null, [P(hu, hv), P(hu, -hv), P(-hu, -hv), P(-hu, hv)], { weight: 3, fill: 'dark' }));
    const sides = [[hu, hv, 0], [hv, hu, 1], [hu, hv, 2], [hv, hu, 3]];
    sides.forEach(function (s, k) {
      const bearing = theta + 90 * k, n = vec(bearing), t = vec(bearing + 90), hn = s[0], ht = s[1] === undefined ? 0 : s[1];
      const hN = (k % 2 === 0) ? hu : hv, hT = (k % 2 === 0) ? hv : hu, sl = hT - 14, th = 26;
      const Q = function (a, b) { return [c[0] + n[0] * a + t[0] * b, c[1] + n[1] * a + t[1] * b]; };
      d.shapes.push(sPoly(ids[k], [Q(hN + 3, -sl), Q(hN + 3, sl), Q(hN + 3 + th, sl), Q(hN + 3 + th, -sl)], { weight: 2, fill: 'white' }));
      const L = Q(hN + 3 + th + 22, 0);
      d.shapes.push(sText(L[0], L[1], ids[k], { anchor: 'middle', size: 16 }));
    });
    d.shapes.push(sNorth(70, 70, 22));
    return d;
  }

  G['C10-06'] = function (r) {
    const kind = r.pick(['noon-altitude', 'altitude', 'azimuth', 'profile-mc', 'overhang', 'shadow', 'hot-facade']);
    const lat = r.pick([32, 34, 36, 38, 40, 42, 44, 46, 48]), dt = r.pick(E10DATES), proj = r.pick(E10PROJ);
    if (kind === 'noon-altitude') {
      const s = e10Sun(lat, dt[0], dt[1], 12), v = 90 - Math.abs(lat - s.dec);
      return e10Num({
        prompt: e10SunFormulas() + 'An invented site is at latitude ' + lat + '°N. Find the sun\'s altitude at solar noon on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$, with January 1 as day 1), to the nearest 0.1°. At solar noon the altitude reduces to $\\alpha = 90^\\circ - |\\phi - \\delta|$.',
        v: v, d: 1, tol: '0.1', unit: '°',
        hints: ['First find the declination for the day number with Cooper\'s formula.', 'At solar noon $\\alpha = 90^\\circ - |\\phi - \\delta|$, with the latitude $\\phi$ and the declination $\\delta$ in degrees.'],
        why: '$\\delta = 23.45^\\circ \\sin(360^\\circ \\times ' + (284 + s.n) + '/365) = ' + fx(s.dec, 2) + '^\\circ$. Then $\\alpha = 90 - |' + lat + ' - ' + e10P(s.dec, 2) + '| = ' + fx(v, 2) + '^\\circ$, or ' + fx(v, 1) + '° to the nearest 0.1.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1] },
      });
    }
    if (kind === 'altitude' || kind === 'azimuth') {
      const hour = r.pick([8, 8.5, 9, 9.5, 10, 10.5, 13.5, 14, 14.5, 15, 15.5, 16]), s = e10Sun(lat, dt[0], dt[1], hour);
      if (s.alt < 8 || Math.abs(hour - 12) < 1.4) again();
      const when = e10When(dt[0], dt[1], hour);
      if (kind === 'altitude') {
        return e10Num({
          prompt: e10SunFormulas() + 'At latitude ' + lat + '°N on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$), find the sun\'s altitude at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time, to the nearest 0.1°. Round only at the end.',
          v: s.alt, d: 1, tol: '0.1', unit: '°',
          hints: ['Find $\\delta$ for the day number and the hour angle $h = 15^\\circ \\times (\\text{hour} - 12)$; the hour angle is negative before noon.', 'Substitute into $\\sin\\alpha = \\sin\\phi\\,\\sin\\delta + \\cos\\phi\\,\\cos\\delta\\,\\cos h$ and take the inverse sine.'],
          why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$ and $h = 15 \\times (' + hour + ' - 12) = ' + fx(15 * (hour - 12), 1) + '^\\circ$. $\\sin\\alpha = \\sin ' + lat + '^\\circ ' + e10Trig('sin', s.dec, 2) + ' + \\cos ' + lat + '^\\circ ' + e10Trig('cos', s.dec, 2) + ' ' + e10Trig('cos', 15 * (hour - 12), 1) + ' = ' + fx(Math.sin(s.alt * RAD), 4) + '$, so $\\alpha = ' + fx(s.alt, 2) + '^\\circ$, or ' + fx(s.alt, 1) + '° to the nearest 0.1.',
          meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour },
        });
      }
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'At latitude ' + lat + '°N on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$), find the sun\'s compass bearing at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time, to the nearest whole degree. Round only at the end.',
        v: s.az, d: 0, tol: '1', unit: '°',
        hints: ['Find the declination and the altitude first; the azimuth formula needs both.', 'Use $A = \\cos^{-1}[\\ldots]$ and then decide, from the time of day, whether the sun is east of south (bearing $A$) or west of south (bearing $360^\\circ - A$).'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$ and $\\alpha = ' + fx(s.alt, 2) + '^\\circ$. $\\cos A = (\\sin\\delta - \\sin\\alpha\\sin\\phi)/(\\cos\\alpha\\cos\\phi)$ gives $A = ' + fx(hour < 12 ? s.az : 360 - s.az, 2) + '^\\circ$. The time is ' + (hour < 12 ? 'before' : 'after') + ' solar noon, so the bearing is ' + (hour < 12 ? '$A$' : '$360^\\circ - A$') + ' $= ' + fx(s.az, 1) + '^\\circ$, or ' + fx(s.az, 0) + '° to the nearest whole degree (' + (s.az < 180 ? 'east' : 'west') + ' of south).',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour },
      });
    }
    if (kind === 'profile-mc') {
      const alt = r.int(18, 62), aw = r.pick([135, 150, 210, 225, 240]), as = aw + r.pick([-1, 1]) * r.int(18, 55), g = (as - aw) * RAD;
      const asDeg = ((as % 360) + 360) % 360;
      if (Math.abs(asDeg - 180) < 8) again();
      const right = profileAng(alt, asDeg, aw), e1 = alt, e2 = Math.atan(Math.tan(alt * RAD) * Math.cos(g)) / RAD, e3 = profileAng(alt, asDeg, 180);
      const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.03)) again();
      const f = function (x) { return fx(x, 1) + '°'; };
      const w = E10CARD[aw] + ' (bearing ' + aw + '°)';
      return mc(r, {
        prompt: 'On a clear day at an invented site, the sun\'s altitude is ' + alt + '° and its compass bearing is ' + fx(asDeg, 0) + '°. A window wall of ' + proj + ' faces ' + w + '. What is the profile angle $\\Omega$ of the sun on this wall, given by $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ with $\\gamma$ the difference between the sun\'s bearing and the wall\'s bearing?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The angle $\\gamma$ is measured between the sun\'s bearing and the bearing of the wall\'s outward normal, not from due south unless the wall faces south.', 'Divide $\\tan\\alpha$ by $\\cos\\gamma$ (the profile angle is larger than the altitude when the sun is to one side).'],
        why: '$\\gamma = ' + fx(asDeg, 0) + ' - ' + aw + ' = ' + fx(asDeg - aw, 0) + '^\\circ$, so $\\tan\\Omega = \\tan ' + alt + '^\\circ/' + e10Trig('cos', asDeg - aw, 0) + '$ and $\\Omega = ' + fx(right, 2) + '^\\circ$. ' + f(vals[1]) + ' is the altitude itself, which is the profile angle only when the sun is directly in front of the wall; ' + f(vals[2]) + ' multiplies by $\\cos\\gamma$ instead of dividing; ' + f(vals[3]) + ' measures $\\gamma$ from due south although the wall does not face south.',
        meta: { kind: kind, alt: alt, as: asDeg, aw: aw },
      });
    }
    if (kind === 'overhang') {
      const aw = r.pick([180, 180, 180, 160, 200, 135, 225]), hour = r.pick([10, 10.5, 11, 12, 12, 13, 13.5, 14, 15]), g = r.pick([0.5, 1, 1.5]), hw = r.pick([4, 5, 6]), s = e10Sun(lat, dt[0], dt[1], hour);
      const pa = profileAng(s.alt, s.az, aw);
      if (pa === null || s.alt < 15 || Math.cos((s.az - aw) * RAD) < 0.5) again();
      const D = (g + hw) / Math.tan(pa * RAD);
      if (D < 0.8 || D > 8) again();
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'A window in a wall of ' + proj + ' that faces ' + E10CARD[aw] + ' (bearing ' + aw + '°) at latitude ' + lat + '°N is ' + hw + ' ft tall, and the underside of the horizontal overhang above it is ' + g + ' ft above the window head. The window must be fully shaded down to the sill on ' + e10When(dt[0], dt[1], hour) + ' (day number $n = ' + s.n + '$). With $\\gamma = a_s - a_w$, the profile angle is $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ and the projection needed is $D = H/\\tan\\Omega$, where $H$ is the vertical distance from the overhang\'s outer lower edge to the sill. Find the projection $D$, to the nearest 0.1 ft. Round only at the end.' + fig(e10OverhangFig(g, hw)) + 'The figure shows a section through the wall, the window and the overhang.',
        v: D, d: 1, tol: '0.1', unit: 'ft',
        hints: ['Find the sun\'s altitude and bearing at that time, then the profile angle on the wall.', '$H$ is the window height plus the gap between the overhang and the window head; then $D = H/\\tan\\Omega$.'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$, $\\alpha = ' + fx(s.alt, 2) + '^\\circ$, $a_s = ' + fx(s.az, 1) + '^\\circ$, so $\\gamma = ' + fx(s.az - aw, 1) + '^\\circ$ and $\\tan\\Omega = \\tan\\alpha/\\cos\\gamma$ gives $\\Omega = ' + fx(pa, 2) + '^\\circ$. $H = ' + g + ' + ' + hw + ' = ' + (g + hw) + '$ ft, so $D = ' + (g + hw) + '/\\tan ' + fx(pa, 2) + '^\\circ = ' + fx(D, 2) + '$ ft, or ' + fx(D, 1) + ' ft to the nearest 0.1.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, aw: aw, g: g, hw: hw },
      });
    }
    if (kind === 'shadow') {
      const hour = r.pick([9, 9.5, 10, 14, 14.5, 15, 15.5]), s = e10Sun(lat, dt[0], dt[1], hour), Ho = r.step(30, 120, 10);
      if (s.alt < 12 || s.alt > 55 || s.az < 100 || s.az > 260) again();
      const reach = Ho * Math.abs(Math.cos(s.az * RAD)) / Math.tan(s.alt * RAD);
      if (reach < 8) again();
      return e10Num({
        prompt: e10SunFormulas() + E10AZTEXT + 'A neighbor\'s building at latitude ' + lat + '°N is ' + Ho + ' ft tall, and ' + proj + ' stands to its north on level ground. At ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$) the shadow of the neighbor\'s top edge falls on the ground in the direction opposite the sun\'s bearing, at a distance $H_o/\\tan\\alpha$ from the building. ' +
          'How far north of the neighbor\'s wall does the tip of that shadow reach, measured along the north–south line, to the nearest foot? Use the north–south component of the shadow, $(H_o/\\tan\\alpha)\\,|\\cos a_s|$. Round only at the end.' + fig(e10ShadowFig(Ho)) + 'The figure shows the neighbor\'s building and the line of its shadow in elevation along the sun\'s direction.',
        v: reach, d: 0, tol: '1', unit: 'ft',
        hints: ['Find the sun\'s altitude and bearing at that time; the altitude sets the shadow\'s length and the bearing its direction.', 'The shadow length is $H_o/\\tan\\alpha$; its north–south part is that length times $|\\cos a_s|$.'],
        why: '$\\delta = ' + fx(s.dec, 2) + '^\\circ$, $\\alpha = ' + fx(s.alt, 2) + '^\\circ$ and $a_s = ' + fx(s.az, 1) + '^\\circ$. Shadow length $= ' + Ho + '/\\tan ' + fx(s.alt, 2) + '^\\circ = ' + fx(Ho / Math.tan(s.alt * RAD), 1) + '$ ft. North–south component: $' + fx(Ho / Math.tan(s.alt * RAD), 1) + ' \\times |\\cos ' + fx(s.az, 1) + '^\\circ| = ' + fx(reach, 1) + '$ ft, or ' + fx(reach, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, Ho: Ho },
      });
    }
    // hot-facade: the facade of a rotated building that the sun faces most nearly head-on
    const theta = r.int(0, 89), hour = r.pick([9, 9.5, 10, 10.5, 11, 13, 13.5, 14, 15, 15.5, 16]), s = e10Sun(lat, dt[0], dt[1], hour);
    if (s.alt < 8) again();
    const ids = r.shuffle(['A', 'B', 'C', 'D']), bears = [0, 1, 2, 3].map(function (k) { return (theta + 90 * k) % 360; });
    const diff = bears.map(function (b) { const x = Math.abs(((s.az - b + 540) % 360) - 180); return x; });
    const sd = diff.slice().sort(function (a, b) { return a - b; });
    if (sd[0] > 37 || sd[1] - sd[0] < 16) again();
    const best = ids[diff.indexOf(sd[0])], give = r.rand() < 0.5;
    const tableT = '| Facade | Faces compass bearing |\n|---|---:|\n' + ids.map(function (id, k) { return '| ' + id + ' | ' + bears[k] + '° |'; }).join('\n');
    return hot({
      prompt: 'The plan shows the building of ' + proj + ' on its site, turned so that its four facades face the bearings in the table (degrees clockwise from true north).\n\n' + tableT + '\n\n' +
        (give ? 'At ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' at latitude ' + lat + '°N, the sun\'s compass bearing is ' + fx(s.az, 0) + '° (and it is above the horizon). '
          : e10SunFormulas() + E10AZTEXT + 'Find the sun\'s bearing at ' + e10When(dt[0], dt[1], hour).split(' at ')[1].replace(' solar time', '') + ' solar time on ' + MONTHS[dt[0] - 1] + ' ' + dt[1] + ' (day number $n = ' + s.n + '$) at latitude ' + lat + '°N. ') +
        'Click the facade that receives the sun most nearly head-on, the one whose outward bearing is closest to the sun\'s bearing.',
      drawing: e10SiteFig(theta, ids), answer: [best],
      hints: ['Find the sun\'s compass bearing first, then compare it with the bearing each facade faces.', 'The facade that gets the sun head-on is the one for which the difference between its bearing and the sun\'s bearing is smallest.'],
      why: 'The sun\'s bearing is ' + fx(s.az, 1) + '°. The differences from the facade bearings are ' + ids.map(function (id, k) { return id + ' (' + bears[k] + '°) ' + fx(diff[k], 0) + '°'; }).join(', ') + '. Facade ' + best + ' has the smallest difference, ' + fx(sd[0], 0) + '°, so the sun strikes it most nearly head-on.',
      meta: { kind: kind, lat: lat, m: dt[0], d: dt[1], hour: hour, theta: theta, ids: ids, bears: bears, variant: give ? 'given' : 'compute' },
    });
  };

  // ---------- C10-07 Moisture ----------
  const E10MAGNUS = 'Use the Magnus formula with temperatures in °C: $\\gamma = \\ln(\\text{RH}/100) + 17.625\\,T/(243.04 + T)$ and $T_{dp} = 243.04\\,\\gamma/(17.625 - \\gamma)$, where RH is in percent and $T_{dp}$ is in °C (convert °F with $°\\text{C} = (°\\text{F} - 32) \\times 5/9$). ';
  // wall and roof layers: [name, fill, R, relative thickness]
  const E10LY = {
    gyp: ['gypsum board', 'gypsum', 0.45, 0.5], poly: ['polyethylene sheet', 'membrane', 0, 0], osb: ['OSB sheathing', 'plywood', 0.62, 0.5], wrb: ['housewrap', 'membrane', 0, 0], siding: ['wood siding', 'wood', 0.83, 0.75],
    brick: ['brick veneer', 'brick', 0.73, 3.6], air: ['ventilated air space', 'none', 1.0, 1], cmu: ['concrete block', 'cmu', 1.17, 7.6], deck: ['plywood roof deck', 'plywood', 0.78, 0.75], under: ['underlayment', 'membrane', 0, 0], roofing: ['roofing membrane', 'membrane', 0.05, 0.2],
  };
  function e10Ly(key, R) { const b = E10LY[key]; return { name: b[0], fill: b[1], R: R === undefined ? b[2] : R, w: b[3] }; }
  function e10Batt(r, list) { const R = r.pick(list); return { name: 'mineral wool batt', fill: 'insulation', R: R, w: R / 3.7 }; }
  function e10Foam(name, r, list, per) { const R = r.pick(list); return { name: name, fill: 'rigid', R: R, w: R / per }; }
  function e10Wall(r, roof) {
    if (!roof) {
      const f = r.pick(['cavity', 'cavity-brick', 'ext-foam', 'ext-foam', 'int-foam']);
      if (f === 'cavity') return [e10Ly('gyp')].concat(r.rand() < 0.5 ? [e10Ly('poly')] : [], [e10Batt(r, [11, 13, 15, 19, 21]), e10Ly('osb'), e10Ly('wrb'), e10Ly('siding')]);
      if (f === 'cavity-brick') return [e10Ly('gyp'), e10Batt(r, [13, 15, 19]), e10Ly('osb'), e10Ly('air'), e10Ly('brick')];
      if (f === 'ext-foam') return [e10Ly('gyp'), e10Batt(r, [11, 13, 15]), e10Ly('osb'), e10Foam('rigid foam board', r, [5, 7.5, 10, 12.5, 15], 5), e10Ly('siding')];
      return [e10Ly('gyp'), e10Foam('rigid foam board', r, [5, 7.5, 10], 5), e10Ly('cmu'), e10Ly('air'), e10Ly('brick')];
    }
    const f = r.pick(['roof-batt', 'roof-foam', 'roof-above']);
    if (f === 'roof-batt') return [e10Ly('gyp')].concat(r.rand() < 0.6 ? [e10Ly('poly')] : [], [e10Batt(r, [30, 38, 49]), e10Ly('deck'), e10Ly('under'), e10Ly('roofing')]);
    if (f === 'roof-foam') return [e10Ly('gyp'), e10Foam('spray foam', r, [20, 30, 38], 6.5), e10Ly('deck'), e10Ly('under'), e10Ly('roofing')];
    return [e10Ly('gyp'), e10Batt(r, [19, 30]), e10Ly('deck'), e10Foam('rigid foam board', r, [10, 15, 20], 5.5), e10Ly('roofing')];
  }
  // face temperatures from the inside surface to the outside surface (n + 1 values for n layers)
  function e10Faces(layers, tin, tout) { return profileT([0.68].concat(layers.map(function (l) { return l.R; }), [0.17]), tin, tout).slice(1, layers.length + 2); }
  // the layer in which the temperature first falls below td (-1 if none, -2 if the inside surface is already below it), with a margin check
  function e10Cross(F, td) {
    for (let i = 0; i < F.length; i++) if (Math.abs(F[i] - td) < 0.6) return -3;
    if (F[0] < td) return -2;
    for (let j = 0; j < F.length - 1; j++) if (F[j + 1] < td) return j;
    return -1;
  }
  // why each wrong approach of E10VAP fails, in the same order as its wrong array
  const E10VAPWHY = [
    ['Polyethylene on the cold face of the sheathing blocks drying outward and leaves the sheathing exposed to the indoor vapor, so moisture collects behind it.', 'Siding sheds rain but is not a vapor or air control; in a cold climate indoor vapor and air leakage reach the cold sheathing and condense.', 'A Class I layer on each face traps any moisture that enters through an air leak or at construction, and the wall cannot dry.'],
    ['In a hot, humid climate the vapor drive is inward, so an interior polyethylene sheet stops the wall from drying to the inside and condenses moisture on its cool face.', 'Vinyl wallcovering is a very low-permeance layer on the cool, air-conditioned side, where inward-driven vapor condenses and cannot dry.', 'A Class I layer on both faces of the batts leaves no way for moisture that enters to dry out.'],
    ['The exterior foam keeps the sheathing above the indoor dew point, so it does not stay wet, and polyethylene would also stop the wall from drying inward.', 'Foam on the inside leaves the sheathing outside the insulation, colder rather than warmer.', 'Air leakage moves far more moisture and heat than diffusion does, so the wall still needs a continuous air barrier (the foam, with sealed joints, can serve).'],
    ['A Class I sheet blocks drying inward in summer, when solar-driven vapor is pushed inward, so the wall can dry in neither season.', 'Class I layers on both faces leave no drying path in either direction.', 'Air leakage carries much more moisture than diffusion, so the air barrier is the most important vapor-related layer.'],
    ['Any moisture that enters by air leakage, a leak or construction is trapped between the two Class I layers and cannot dry.', 'A second impermeable layer makes the trapping worse, not better.', 'The foil-faced foam is a Class I layer; a vented gap outside it does not give the sheathing a path through the foam.']];
  const E10VAP = [
    { sit: 'a heated 2×6 wood-frame wall with R-21 mineral wool batts, OSB sheathing and siding, in a cold climate with {hdd} heating degree days and a January mean of {jan}°F', right: 'Put a Class I or Class II vapor retarder on the interior (warm-in-winter) side of the insulation and make the air barrier continuous.',
      wrong: ['Put the polyethylene sheet on the outside face of the sheathing so that the wall dries to the inside.', 'Install no vapor control and rely on the siding to keep the wall dry.', 'Put a Class I retarder on both faces of the insulation so that no vapor can enter from either side.'] },
    { sit: 'an air-conditioned brick-veneer wall in a hot, humid climate with {cdd} cooling degree days, where the outdoor air is far more humid than the room', right: 'Leave the interior side vapor-open (no polyethylene or vinyl wall covering on the inside) and control air leakage, because the vapor drive is inward.',
      wrong: ['Put polyethylene on the inside face of the gypsum board, as in a cold climate.', 'Cover the interior with vinyl wallcovering so that humid air cannot reach the gypsum board.', 'Place a Class I retarder on both faces of the batts.'] },
    { sit: 'a cold-climate (a January mean of {jan}°F) wall with R-15 batts in the studs and R-10 rigid foam over the sheathing, so that the sheathing stays above the indoor dew point in winter', right: 'A Class III interior retarder, such as latex paint on the gypsum board, is enough because the foam keeps the sheathing warm.',
      wrong: ['A polyethylene sheet is required on the inside, because without it the sheathing will always be wet.', 'Move the rigid foam to the inside of the studs, which warms the sheathing more.', 'No air barrier is needed once the wall has exterior foam.'] },
    { sit: 'a wall in a mixed climate (about {hdd} heating degree days and {cdd} cooling degree days) that should be able to dry both inward and outward as the seasons change', right: 'Use a Class II or Class III interior retarder (for example a variable-permeance membrane) so that the wall can dry to the inside in summer.',
      wrong: ['Use a Class I polyethylene sheet on the inside, which blocks vapor in both seasons.', 'Use a Class I foil-faced foam on the outside and polyethylene on the inside so that nothing can get in.', 'Omit the air barrier, because diffusion rather than air leakage carries most of the moisture.'] },
    { sit: 'a cold-climate (a January mean of {jan}°F) wall that has polyethylene on the inside and also R-7.5 foil-faced foam, a Class I material, over the sheathing', right: 'The wall can dry in neither direction: remove the interior polyethylene (or use a more permeable foam) so that it can dry inward.',
      wrong: ['The wall is ideal: two vapor retarders keep all moisture out for the life of the building.', 'Add a second polyethylene sheet inside the sheathing to double the protection.', 'Keep both layers and add a vented gap behind the siding so that the sheathing dries outward.'] },
  ];
  // a wall section for the hotspots: lettered layers (ids letters), inside at left
  function e10CondFig(layers, ids, roof) {
    const L = layers.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.w, label: ids[i] }; });
    return e10WallFig(L, roof ? 'Roof section, inside (ceiling) at left (not to scale)' : 'Wall section, inside at left (not to scale)');
  }

  G['C10-07'] = function (r) {
    const kind = r.pick(['dewpoint', 'face-table', 'hot-wall', 'hot-roof', 'surface-rh', 'vapor-mc']);
    const proj = r.pick(E10PROJ);
    if (kind === 'dewpoint') {
      const T = r.pick([68, 69, 70, 71, 72, 74, 75]), rh = r.step(30, 65, 5), td = dewPoint(T, rh);
      const use = r.pick(['reading room', 'classroom', 'gallery', 'administrative office']);
      return e10Num({
        prompt: 'The ' + use + ' of ' + proj + ' is kept at ' + T + '°F and ' + rh + '% relative humidity. ' + E10MAGNUS + 'Find the dew point of the indoor air, to the nearest 0.1°F.',
        v: td, d: 1, tol: '0.2', unit: '°F',
        hints: ['Convert the air temperature to °C, then evaluate $\\gamma$ with the natural logarithm of the relative humidity as a fraction.', 'Compute $T_{dp}$ in °C from the formula and convert the result back to °F.'],
        why: '$T = (' + T + ' - 32) \\times 5/9 = ' + fx(fToC(T), 2) + '$°C. $\\gamma = \\ln(' + fx(rh / 100, 2) + ') + 17.625(' + fx(fToC(T), 2) + ')/(243.04 + ' + fx(fToC(T), 2) + ') = ' + fx(Math.log(rh / 100) + 17.625 * fToC(T) / (243.04 + fToC(T)), 4) + '$. $T_{dp} = 243.04\\gamma/(17.625 - \\gamma) = ' + fx(fToC(td), 2) + '$°C $= ' + fx(td, 2) + '$°F, or ' + fx(td, 1) + '°F to the nearest 0.1. Any surface colder than this will collect condensation from this air.',
        meta: { kind: kind, T: T, rh: rh },
      });
    }
    if (kind === 'face-table') {
      const a = e10Wall(r, r.rand() < 0.3), tin = 70, tout = r.step(-10, 30, 5), rh = r.step(30, 50, 5), td = dewPoint(tin, rh), F = e10Faces(a, tin, tout);
      const k = e10Cross(F, td);
      if (k === -3) again();
      const idx = k === -1 ? 0 : k === -2 ? 1 : k + 2;   // first face (inside surface = 1) below the dew point, 0 if none
      const names = ['Inside surface of the ' + a[0].name].concat(a.slice(0, -1).map(function (l, i) { return 'Between the ' + l.name + ' and the ' + a[i + 1].name; }), ['Outside surface of the ' + a[a.length - 1].name]);
      const rows = names.map(function (n, i) { return [n, e10B(F[i], 1, 0.1)]; });
      rows.push(['Dew point of the indoor air (°F)', e10B(td, 1, 0.2)]);
      rows.push(['Number of the first face below the dew point (inside surface = 1; 0 if none)', { v: idx, tol: 0 }]);
      return tb({
        prompt: 'A wall of ' + proj + ' has these layers from inside to outside: ' + a.map(function (l) { return l.name + ' (R-' + e10N(l.R, 2) + ')'; }).join(', ') + '. The inside air film is R-0.68 and the outside film R-0.17 (h·ft²·°F/Btu). Inside air is at ' + tin + '°F and ' + rh + '% relative humidity; outside air is at ' + e10S(tout, 0) + '°F. ' + E10MAGNUS +
          'Fill in the temperature at every face, in °F, to the nearest 0.1°F, then the dew point of the indoor air, and the number of the first face (counting from the inside surface as face 1) whose temperature is below the dew point (enter 0 if none is).',
        header: ['Face', 'Value'], rows: rows,
        hints: ['The temperature drop across any layer is the whole temperature difference times that layer\'s share of the total R-value (the air films count).', 'Subtract the drops one at a time starting from the inside air; the first face colder than the dew point is where condensation can begin.'],
        why: 'Total R = ' + fx(0.85 + e10Sum(a.map(function (l) { return l.R; })), 2) + ', so each unit of R drops ' + fx((tin - tout) / (0.85 + e10Sum(a.map(function (l) { return l.R; }))), 3) + '°F. The faces are ' + F.map(function (t) { return fx(t, 1); }).join(', ') + '°F from the inside surface outward. The dew point is ' + fx(td, 1) + '°F, so ' + (idx ? 'face ' + idx + ' is the first one below it' : 'no face is below it') + '.',
        meta: { kind: kind, R: a.map(function (l) { return l.R; }), films: [0.68, 0.17], tin: tin, tout: tout, rh: rh },
      });
    }
    if (kind === 'hot-wall' || kind === 'hot-roof') {
      const roof = kind === 'hot-roof'; let a, tout, rh, td, F, k, ok = false;
      for (let t = 0; t < 40 && !ok; t++) {
        a = e10Wall(r, roof); tout = r.step(-10, 35, 5); rh = r.step(30, 55, 5); td = dewPoint(70, rh); F = e10Faces(a, 70, tout); k = e10Cross(F, td);
        ok = k >= 0 && a[k].R > 0;
      }
      if (!ok) again();
      const ids = r.shuffle('ABCDEFGH'.slice(0, a.length).split('')), legend = a.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.R, 2) + ' |'; }).sort().join('\n');
      return hot({
        prompt: 'The section below is a ' + (roof ? 'roof (the ceiling is at the left)' : 'wall') + ' of ' + proj + ', with the layers lettered; their R-values (h·ft²·°F/Btu) are in the table. The inside air film is R-0.68 and the outside film R-0.17. Inside air is at 70°F with a dew point of ' + fx(td, 1) + '°F; outside air is at ' + e10S(tout, 0) +
          '°F. From the inside to the outside the layers are ' + ids.join(', ') + '.\n\n| Layer | Material | R-value |\n|---|---|---:|\n' + legend + '\n\nClick the layer in which the temperature first falls below the dew point of the indoor air, going from the inside outward (where condensation can first occur).',
        drawing: e10CondFig(a, ids, roof), answer: [ids[k]],
        hints: ['Find the temperature at each face from the R-values, working outward from the inside air.', 'The layer you want has a face above the dew point on its warm side and a face below it on its cold side.'],
        why: 'Total R = ' + fx(0.85 + e10Sum(a.map(function (l) { return l.R; })), 2) + '. The face temperatures from the inside surface outward are ' + F.map(function (t) { return fx(t, 1); }).join(', ') + '°F. The dew point is ' + fx(td, 1) + '°F, so the temperature first falls below it in layer ' + ids[k] + ' (' + a[k].name + '), between ' + fx(F[k], 1) + '°F and ' + fx(F[k + 1], 1) + '°F.',
        meta: { kind: kind, R: a.map(function (l) { return l.R; }), films: [0.68, 0.17], ids: ids, tin: 70, tout: tout, rh: rh },
      });
    }
    if (kind === 'surface-rh') {
      const ta = r.pick([68, 70, 72]), rha = r.step(30, 55, 5), U = r.pick([0.25, 0.3, 0.35, 0.4, 0.5, 0.6]), tout = r.step(-5, 30, 5), ts = ta - U * (ta - tout) * 0.68;
      const rhs = rha * Math.exp(17.625 * fToC(ta) / (243.04 + fToC(ta)) - 17.625 * fToC(ts) / (243.04 + fToC(ts)));
      if (rhs < 55 || rhs > 98) again();
      return e10Num({
        prompt: 'In a ' + r.pick(['classroom', 'lobby', 'conference room']) + ' of ' + proj + ' the air is at ' + ta + '°F and ' + rha + '% relative humidity, and the outdoor air is at ' + e10S(tout, 0) + '°F. A window has $U = ' + fx(U, 2) + '$ Btu/(h·ft²·°F) and the inside air film is R-0.68, so its inside surface is at $t_s = t_a - U\\,(t_a - t_{out})\\,R_i$. ' +
          'The air next to the glass has the same vapor pressure as the room air, so the relative humidity at the surface is $\\text{RH}_s = \\text{RH}_a \\exp\\!\\big[17.625\\,T_a/(243.04 + T_a) - 17.625\\,T_s/(243.04 + T_s)\\big]$ with $T_a$ and $T_s$ in °C. Find the relative humidity of the air at the glass surface, to the nearest whole number of percent.',
        v: rhs, d: 0, tol: '1', unit: '%',
        hints: ['Find the window\'s inside surface temperature first, including the air film, and convert both temperatures to °C.', 'Cooler air at the same vapor pressure is closer to saturation, so the relative humidity at the surface is higher than in the room.'],
        why: '$t_s = ' + ta + ' - ' + fx(U, 2) + '(' + ta + ' - ' + e10P(tout, 0) + ')(0.68) = ' + fx(ts, 2) + '$°F, which is ' + fx(fToC(ts), 2) + '°C; the air is at ' + fx(fToC(ta), 2) + '°C. $\\text{RH}_s = ' + rha + ' \\exp[17.625 \\times ' + fx(fToC(ta), 2) + '/(243.04 + ' + fx(fToC(ta), 2) + ') - 17.625 \\times ' + fx(fToC(ts), 2) + '/(243.04 + ' + fx(fToC(ts), 2) + ')] = ' + fx(rhs, 1) + '\\%$, or ' + fx(rhs, 0) + '% to the nearest whole number. Mold can grow on surfaces held above about 80% for long periods, so a value this high is a warning.',
        meta: { kind: kind, ta: ta, rha: rha, U: U, tout: tout },
      });
    }
    // vapor-mc
    const s = r.pick(E10VAP), fill = function (t) { return t.replace('{hdd}', fmtc(r.step(5000, 9000, 100), 0)).replace('{jan}', r.step(5, 25, 1)).replace('{cdd}', fmtc(r.step(2500, 4500, 100), 0)); };
    const idx = E10VAP.indexOf(s);
    return mc(r, {
      prompt: 'A designer is choosing vapor control for ' + fill(s.sit) + ' (the climate data are invented). Which approach is correct?',
      right: s.right, wrong: s.wrong,
      hints: ['Vapor drives from the warm, moist side toward the cold, dry side, and a retarder belongs on the side the moisture comes from.', 'Ask which way the assembly could dry if it gets wet: a wall with a vapor-impermeable layer on both faces cannot dry at all.'],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10VAPWHY[idx][i]; }).join(' '),
      meta: { kind: kind, scenario: idx },
    });
  };

  // ---------- C10-08 Control layers ----------
  // a layer for the control-layer hotspots: R, air permeance (cfm/ft² at 75 Pa), vapor permeance (perms), whether it stops liquid water
  function e10Cl(name, fill, w, R, air, perm, stops) { return { name: name, fill: fill, w: w, R: R, air: air, perm: perm, stops: stops }; }
  function e10CtlAssy(r) {
    const L = [e10Cl('painted gypsum board', 'gypsum', 0.5, 0.45, 0.15, 5, false)], air = r.pick(['taped', 'fluid', 'sa']), battR = r.pick([11, 13, 15, 19, 21]);
    if (air !== 'sa') L.push(r.pick([e10Cl('polyethylene sheet', 'membrane', 0, 0, 0.5, 0.06, true), e10Cl('kraft facing', 'membrane', 0, 0, 0.5, 0.4, false), e10Cl('vapor retarder paint', 'membrane', 0, 0, 0.3, 0.9, false)]));
    L.push(e10Cl('mineral wool batt', 'insulation', battR / 3.7, battR, 40, 100, false));
    if (air === 'taped') { L.push(e10Cl('OSB sheathing with taped joints', 'plywood', 0.5, 0.62, 0.0015, 2, false)); L.push(e10Cl('housewrap', 'membrane', 0, 0, 0.06, 20, true)); }
    else if (air === 'fluid') { L.push(e10Cl('OSB sheathing', 'plywood', 0.5, 0.62, 0.05, 2, false)); L.push(e10Cl('fluid-applied membrane', 'membrane', 0, 0.05, 0.0004, 15, true)); }
    else { L.push(e10Cl('OSB sheathing', 'plywood', 0.5, 0.62, 0.05, 2, false)); L.push(e10Cl('self-adhered membrane', 'membrane', 0, 0.05, 0.0002, 0.05, true)); }
    if (r.rand() < 0.45) L.push(e10Cl('rigid foam board', 'rigid', 1.5, r.pick([5, 7.5, 10]), 0.01, 1.5, false));
    if (r.rand() < 0.5) { L.push(e10Cl('ventilated air space', 'none', 1, 1.0, 5, 100, false)); L.push(e10Cl('brick veneer', 'brick', 3.6, 0.73, 0.5, 8, false)); } else L.push(e10Cl('wood siding', 'wood', 0.75, 0.83, 5, 10, false));
    return L;
  }
  // the layer a role points to by the rule stated in the prompt (null when not unique)
  function e10CtlRole(L, role) {
    const best = function (f, dir) { const v = L.map(f), m = dir > 0 ? Math.max.apply(null, v) : Math.min.apply(null, v); return v.filter(function (x) { return x === m; }).length === 1 ? v.indexOf(m) : -1; };
    if (role === 'air') return best(function (l) { return l.air; }, -1);
    if (role === 'vapor') return best(function (l) { return l.perm; }, -1);
    if (role === 'thermal') { const k = best(function (l) { return l.R; }, 1), s = L.map(function (l) { return l.R; }).sort(function (a, b) { return b - a; }); return s[0] - s[1] >= 1.5 ? k : -1; }
    let k = -1; L.forEach(function (l, i) { if (l.stops) k = i; }); return k;     // water: the outermost layer that stops liquid water
  }
  const E10RULE = { air: 'the air-control layer, the layer with the lowest air permeance', vapor: 'the vapor-control layer, the layer with the lowest vapor permeance', thermal: 'the thermal-control layer, the layer with the highest R-value', water: 'the water-control layer, the outermost layer that stops liquid water' };
  const E10CTL = [
    { q: 'A designer uses taped-joint sheathing as the air barrier of the walls and a sealed polyethylene sheet at the ceiling of an invented library. What must the details do where the wall meets the ceiling?', right: 'Join the two air barriers with a sealed, flexible transition (tape or membrane) so that the air-control layer is continuous across the junction.',
      wrong: ['Leave an open gap at the junction so that the framing can breathe, since each air barrier is complete on its own.', 'Rely on the batt insulation to stop air flow across the junction.', 'Seal only the vapor retarder across the junction; the air barrier need not be continuous there.'] },
    { q: 'An enclosure detail forces a compromise among the four control layers (water, air, vapor and thermal). Which ranking does building-science practice generally give, from the control whose failure does the most damage to the one whose failure does the least?', right: 'Water control first, then air control, then vapor control, then thermal control.',
      wrong: ['Thermal control first, because it saves the most energy, then vapor, then air, then water.', 'Vapor control first, because diffusion moves the most moisture, then water, then air, then thermal.', 'Air control first, then thermal, then water, then vapor, because air leaks are easiest to fix.'] },
    { q: 'Why does building-science practice rank air control ahead of vapor control in a wall that has small holes at electrical boxes and top plates?', right: 'Moisture carried by air leaking through small holes can far exceed the moisture diffusing through the whole field of the wall.',
      wrong: ['A vapor retarder costs more than an air barrier, so the air barrier is installed first.', 'Diffusion carries most of a wall\'s moisture, so air barriers matter only for energy.', 'The air barrier is the layer that stops rain, and rain does more damage than vapor.'] },
    { q: 'A wall has continuous rigid foam outside the sheathing. Which layer can serve as both the air barrier and the water-resistive barrier, placed on the sheathing under the foam?', right: 'A fluid-applied membrane on the sheathing, with its joints and penetrations sealed.',
      wrong: ['Unsealed housewrap with open seams, because it sheds water.', 'The mineral wool batts in the cavity, because they fill the stud space.', 'The brick veneer, because it is the outermost layer.'] },
  ];

  // why each wrong choice of E10CTL fails, in the same order as its wrong array
  const E10CTLWHY = [
    ['An open gap is an air leak; a continuous air barrier needs every joint, including the wall-to-ceiling junction, sealed.', 'Batts are air-permeable, so air moves through and around them; they are not an air barrier.', 'A vapor retarder and an air barrier are different layers; sealing one does not make the other continuous, and air leakage carries the most moisture.'],
    ['Thermal control saves energy, but its failure damages the building less than rain or leaking humid air, so it ranks last, not first.', 'Diffusion moves much less moisture than rain or air leakage, so vapor control ranks behind both.', 'Rain penetration does more damage than air leakage, so water control comes first, and thermal control ranks last rather than second.'],
    ['The ranking follows the damage each failure causes, not the cost of the layer.', 'Air leakage carries far more moisture than diffusion through the field of a wall, so air barriers matter for moisture as well as for energy.', 'Rain is controlled by the water-control layer, which is a different layer from the air barrier and not what the comparison is about.'],
    ['Housewrap with open seams leaks air, so it is not an air barrier unless its seams are sealed.', 'Batts are air-permeable and vapor-open; they are neither an air barrier nor a water barrier.', 'Brick veneer is the cladding, outside the foam; it does not lie on the sheathing and does not seal air or serve as the water-resistive barrier.']];

  G['C10-08'] = function (r) {
    const pk = r.pick(['hot', 'hot', 'hot', 'ach50', 'excess', 'ext-R', 'ach-mc', 'control-mc']), proj = r.pick(E10PROJ);
    if (pk === 'hot') {
      const role = r.pick(['air', 'vapor', 'water', 'thermal']), L = e10CtlAssy(r), k = e10CtlRole(L, role);
      if (k < 0) again();
      const ids = r.shuffle('ABCDEFGHI'.slice(0, L.length).split('')), kind = 'hot-' + role;
      const legend = L.map(function (l, i) { return '| ' + ids[i] + ' | ' + e10Cap(l.name) + ' | ' + e10N(l.R, 2) + ' | ' + e10N(l.air, 4) + ' | ' + e10N(l.perm, 2) + ' | ' + (l.stops ? 'stops' : 'passes') + ' |'; }).sort().join('\n');
      const lay = L.map(function (l, i) { return { id: ids[i], fill: l.fill, w: l.w, label: ids[i] }; });
      const fmtv = function (x, d) { return e10N(x, d); };
      const why = {
        air: 'The air permeances (cfm/ft² at 75 Pa) are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.air, 4); }).sort().join(', ') + '; the lowest is ' + fmtv(L[k].air, 4) + ', layer ' + ids[k] + ' (' + L[k].name + '). The batts, board and siding are air-permeable by comparison.',
        vapor: 'The vapor permeances (perms) are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.perm, 2); }).sort().join(', ') + '; the lowest is ' + fmtv(L[k].perm, 2) + ', layer ' + ids[k] + ' (' + L[k].name + ').',
        thermal: 'The R-values are ' + L.map(function (l, i) { return ids[i] + ' ' + fmtv(l.R, 2); }).sort().join(', ') + '; the highest is R-' + fmtv(L[k].R, 2) + ', layer ' + ids[k] + ' (' + L[k].name + ').',
        water: 'The layers marked "stops" are ' + L.map(function (l, i) { return l.stops ? ids[i] + ' (' + l.name + ')' : null; }).filter(Boolean).join(', ') + '. The outermost of them is layer ' + ids[k] + ', the ' + L[k].name + ', which is the water-control layer; any other layer that stops liquid water lies farther inside.',
      }[role];
      return hot({
        prompt: 'The wall section below, inside at the left, is from an invented clinic. The layers are lettered; their properties are in the table: R-value (h·ft²·°F/Btu), air permeance (cfm/ft² at 75 Pa), vapor permeance (perms) and whether the layer stops liquid water. From the inside to the outside the layers are ' + ids.join(', ') + '.\n\n| Layer | Material | R | Air permeance | Vapor permeance | Liquid water |\n|---|---|---:|---:|---:|---|\n' + legend + '\n\nClick ' + E10RULE[role] + '.',
        drawing: e10WallFig(lay, 'Wall section, inside at left (not to scale)'), answer: [ids[k]],
        hints: ['Each control layer is picked out by a different property in the table: air permeance, vapor permeance, R-value, or liquid-water behavior.', 'Compare the column that matches the rule in the question and find the extreme value; thin membranes are drawn thicker than to scale so that they can be clicked.'],
        why: why, meta: { kind: kind, role: role, ids: ids, R: L.map(function (l) { return l.R; }), air: L.map(function (l) { return l.air; }), perm: L.map(function (l) { return l.perm; }), stops: L.map(function (l) { return l.stops; }) },
      });
    }
    const Lh = r.step(24, 44, 4), Wh = r.step(20, 32, 4), hag = r.pick([8, 9, 10]), st = r.pick([1, 2]), basement = r.rand() < 0.5, hb = 8;
    const Vag = Lh * Wh * hag * st, Vb = basement ? Lh * Wh * hb : 0, V = Vag + Vb, A = Lh * Wh * (st + (basement ? 1 : 0)), tgt = r.pick([2.5, 3, 3.5, 5]);
    const cfm50 = r.step(400, 2400, 20), ach = 60 * cfm50 / V, bdesc = 'An invented ' + st + '-story house has a ' + Lh + '-ft by ' + Wh + '-ft footprint and ' + hag + '-ft ceilings' + (basement ? ' above a conditioned basement with an 8-ft ceiling' : '') + '. A blower-door test at 50 pascals measures ' + fmtc(cfm50, 0) + ' cfm. The conditioned volume is ' + fmtc(V, 0) + ' ft³. ';
    if (pk === 'ach50') {
      if (ach < 0.8) again();
      return e10Num({
        prompt: bdesc.replace('The conditioned volume is ' + fmtc(V, 0) + ' ft³. ', '') + 'The conditioned volume is the footprint times the ceiling heights of all conditioned stories' + (basement ? ', basement included' : '') + '. Use $\\text{ACH}_{50} = 60\\,Q_{50}/V$. The target in the code in force, as taken for this problem, is ' + fx(tgt, 1) + ' ACH$_{50}$. Find the measured air leakage, to the nearest 0.1 ACH$_{50}$.',
        v: ach, d: 1, unit: 'ACH50',
        hints: ['Find the conditioned volume first: footprint times each story\'s ceiling height, and the basement if it is conditioned.', 'Multiply the fan flow in cfm by 60 to get cubic feet per hour, then divide by the volume.'],
        why: '$V = ' + Lh + ' \\times ' + Wh + ' \\times (' + hag * st + (basement ? ' + 8' : '') + ') = ' + tnum(V, 0) + '$ ft³. $\\text{ACH}_{50} = 60 \\times ' + tnum(cfm50, 0) + ' / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' to the nearest 0.1 — ' + (ach <= tgt ? 'within' : 'above') + ' the target of ' + fx(tgt, 1) + '.',
        meta: { kind: 'ach50', V: V, cfm50: cfm50, L: Lh, W: Wh, hag: hag, st: st, basement: basement },
      });
    }
    if (pk === 'excess') {
      const allowed = tgt * V / 60, ex = cfm50 - allowed;
      if (ex < 40) again();
      return e10Num({
        prompt: bdesc + 'The target is ' + fx(tgt, 1) + ' ACH$_{50}$ (the value in the code in force, as taken for this problem), and $\\text{ACH}_{50} = 60\\,Q_{50}/V$. By how many cfm at 50 pascals does the measured flow exceed the flow that exactly meets the target, to the nearest 10 cfm?',
        v: ex, d: -1, unit: 'cfm',
        hints: ['Turn the target around: the largest $Q_{50}$ that meets it is the target times the volume divided by 60.', 'Subtract that allowed flow from the measured flow.'],
        why: 'The allowed flow is $Q_{50} = ' + fx(tgt, 1) + ' \\times ' + tnum(V, 0) + ' / 60 = ' + fx(allowed, 1) + '$ cfm. The excess is $' + tnum(cfm50, 0) + ' - ' + fx(allowed, 1) + ' = ' + fx(ex, 1) + '$ cfm, or ' + fmtc(e10Round(ex, -1), 0) + ' cfm to the nearest 10. The measured $\\text{ACH}_{50}$ is ' + fx(ach, 2) + ' against the target ' + fx(tgt, 1) + '.',
        meta: { kind: pk, V: V, cfm50: cfm50, tgt: tgt },
      });
    }
    if (pk === 'ext-R') {
      const battR = r.pick([13, 15, 19, 21]), ratio = r.pick([0.3, 0.35, 0.4, 0.45, 0.5]), Rother = 0.68 + 0.45 + battR + 0.62 + 0.83 + 0.17, Rext = ratio * Rother / (1 - ratio);
      return e10Num({
        prompt: 'A wall of ' + proj + ' in a cold climate has, from inside to outside: the inside air film (R-0.68), gypsum board (R-0.45), R-' + battR + ' batts, OSB sheathing (R-0.62), wood siding (R-0.83) and the outside air film (R-0.17). To keep the sheathing warm, continuous insulation will be added outside the sheathing, and for this climate (a value given for this problem) the continuous insulation must provide at least ' + pct(ratio, 0) +
          ' of the total R-value of the wall, air films included. Find the least R-value of continuous insulation, to the nearest 0.1.',
        v: Rext, d: 1, tol: '0.1', unit: 'h·ft²·°F/Btu',
        hints: ['Let the foam\'s R-value be $R_x$; the total is $R_x$ plus all the other layers and films.', 'Set $R_x = \\rho\\,(R_x + R_{other})$ with $\\rho$ the required ratio, and solve for $R_x$.'],
        why: '$R_{other} = 0.68 + 0.45 + ' + battR + ' + 0.62 + 0.83 + 0.17 = ' + fx(Rother, 2) + '$. With $R_x = ' + fx(ratio, 2) + '(R_x + ' + fx(Rother, 2) + ')$, $R_x = ' + fx(ratio, 2) + ' \\times ' + fx(Rother, 2) + '/(1 - ' + fx(ratio, 2) + ') = ' + fx(Rext, 2) + '$, or R-' + fx(Rext, 1) + ' to the nearest 0.1. Check: the foam is $' + fx(Rext, 2) + '/' + fx(Rext + Rother, 2) + ' = ' + fx(100 * Rext / (Rext + Rother), 1) + '\\%$ of the total.',
        meta: { kind: pk, battR: battR, ratio: ratio },
      });
    }
    if (pk === 'ach-mc') {
      const e1 = cfm50 / V, e2 = 60 * cfm50 / A, e3 = 60 * cfm50 / Vag;
      if (!basement) again();
      const vals = [ach, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.04)) again();
      const f = function (x) { return fx(x, 1) + ' ACH50'; };
      return mc(r, {
        prompt: bdesc.replace('The conditioned volume is ' + fmtc(V, 0) + ' ft³. ', '') + 'The conditioned floor area is ' + fmtc(A, 0) + ' ft² and the above-grade volume is ' + fmtc(Vag, 0) + ' ft³. What is the air leakage at 50 pascals, in ACH$_{50}$, of the whole conditioned house?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The whole conditioned volume includes the conditioned basement.', '$\\text{ACH}_{50}$ is cubic feet per hour of leakage divided by cubic feet of volume, so the 60 minutes per hour must be in the numerator.'],
        why: '$V = ' + tnum(Vag, 0) + ' + ' + tnum(Vb, 0) + ' = ' + tnum(V, 0) + '$ ft³, so $\\text{ACH}_{50} = 60 \\times ' + tnum(cfm50, 0) + ' / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$. ' + f(vals[1]) + ' forgets the factor of 60 (the fan flow is in cubic feet per minute, but air changes are counted per hour); ' + f(vals[2]) + ' divides by floor area instead of volume; ' + f(vals[3]) + ' leaves the conditioned basement out of the volume.',
        meta: { kind: pk, V: V, cfm50: cfm50 },
      });
    }
    const s = r.pick(E10CTL);
    return mc(r, { prompt: s.q, right: s.right, wrong: s.wrong,
      hints: ['Think of the four control layers (water, air, vapor, thermal) and the job each one does.', 'Ask what would fail first, or where moisture would find a path, if the layer were interrupted or placed wrongly.'],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10CTLWHY[E10CTL.indexOf(s)][i]; }).join(' '),
      meta: { kind: pk, scenario: E10CTL.indexOf(s) } });
  };

  // ---------- C10-09 Passive heating and cooling ----------
  // storage materials: name, density (lb/ft³), specific heat (Btu/(lb·°F)); every product is exact to one decimal
  const E10STORE = [['concrete', 144, 0.2], ['brick', 120, 0.2], ['water', 62.4, 1.0], ['adobe', 105, 0.24], ['granite', 168, 0.2], ['sandstone', 140, 0.17], ['rammed earth', 110, 0.22]];
  function e10StackFig(H) {
    const d = dw(640, 330, 'Stack ventilation: low inlet, high outlet (not to scale)');
    d.shapes.push(sRect(null, 140, 150, 220, 150, { weight: 3 }));
    d.shapes.push(sRect(null, 400, 40, 60, 260, { weight: 3 }));
    d.shapes.push(sRect(null, 360, 150, 40, 150, { weight: 0 }));
    d.shapes.push(sArrow(70, 270, 138, 270, { weight: 3 })); d.shapes.push(sText(30, 240, 'Cool air in', { size: 13 }));
    d.shapes.push(sArrow(430, 100, 430, 20, { weight: 3 })); d.shapes.push(sText(480, 30, 'Warm air out (high opening)', { size: 13 }));
    d.shapes.push(sDim(530, 56, 530, 270, H + ' ft', 0));
    d.shapes.push(sText(200, 225, 'Room', { size: 14 }));
    return d;
  }
  // why each wrong approach of E10STRAT fails, in the same order as its wrong array
  const E10STRATWHY = [
    ['Daytime air at the peak temperature is hotter than a comfortable room, so ventilating by day brings heat in.', 'Direct gain adds heat in a hot season; stored heat does not cool the building.', 'A large day-night swing with dry air is where exposed mass works best, because the night can cool it; without mass the building heats quickly by day.'],
    ['The nights here stay warm and humid, so night air cannot cool the mass enough, and night flushing does not always work.', 'With no cool night to discharge it, the mass warms through the day and stays warm, so it holds heat instead of cooling.', 'In a humid climate the night air is humid, not at its driest, and it is barely cooler than the day, so opening only at night does little.'],
    ['North glass admits little winter sun, so it cannot charge the mass.', 'Carpet over a lightweight floor stores little heat and shades it from the sun, so the room overheats in the sun and cools quickly when it sets.', 'Daytime air at that temperature is far colder than the room, so ventilating takes heat out instead of bringing it in.'],
    ['The outdoor air is cooler than an overheating interior, so ventilation can carry the excess heat out and mechanical cooling is not needed.', 'The building needs no heating in these seasons, so stored solar heat only adds to the overheating.', 'Unshaded west glass admits the low afternoon sun, which makes an overheating building hotter.'],
    ['Where the winter sun rarely shines, a large area of glass admits little heat and loses heat on every dull day.', 'Night flushing removes heat by passing cool air over mass; it cools, it cannot heat a building.', 'Stripping the insulation lets heat escape quickly, and mass with no sun to charge it only adds to the loss.']];
  const E10STRAT = [
    { sit: 'an invented desert town where summer days reach {h}°F and nights fall to {l}°F, with very dry air', right: 'Keep the building closed and shaded by day, and flush it with cool night air so that exposed thermal mass is cooled for the next day.',
      wrong: ['Open every window during the day to cross-ventilate with the {h}°F outdoor air.', 'Add a large area of unshaded south glass as direct gain, because stored heat cools the building.', 'Build a light, well-insulated envelope with no exposed mass, because night air cannot cool a building with mass.'] },
    { sit: 'an invented coastal town where summer days reach {h}°F and nights stay near {l}°F, with air that is humid day and night', right: 'Shade the glass and use cross-ventilation and air movement, because night air is too warm and damp for night flushing of mass to work.',
      wrong: ['Night-flush a heavy exposed concrete floor, because night air always cools mass.', 'Close the building tightly all day and all night and rely on thermal mass alone.', 'Open the building only at night, when the outdoor air is at its driest.'] },
    { sit: 'an invented mountain site with cold, clear winter days of {h}°F and nights near {l}°F, where the sun shines on most winter days', right: 'Use south-facing direct-gain glazing with thermal mass in the floor and walls, with an overhang to shade the glass in summer.',
      wrong: ['Put the main glazing on the north wall so that mass inside is never heated by the sun.', 'Use a lightweight floor with carpet over it so that the room warms up quickly.', 'Rely on cross-ventilation in winter, which brings in the heat of the daytime air.'] },
    { sit: 'an invented temperate town whose spring and fall days reach {h}°F and whose nights fall to {l}°F, with moderate humidity, in a building that needs no heating in those seasons but would overheat in the afternoon from sun and occupants', right: 'Use operable windows placed for cross-ventilation, because the outdoor air is cooler than the indoor temperature the building would otherwise reach.',
      wrong: ['Seal the building and run mechanical cooling all day, since natural ventilation cannot work when the outdoor air is as warm as {h}°F.', 'Add south glass and mass to store solar heat in spring and fall.', 'Use large unshaded west glazing so that the afternoon sun warms the building.'] },
    { sit: 'an invented cold, cloudy valley with winter days of {h}°F and nights near {l}°F, where the sun seldom shines in winter', right: 'Put the effort into insulation and air tightness first; direct solar gain adds little where the winter sun is rarely out.',
      wrong: ['Use a large area of south glass as the main heat source, with thermal mass to store the sun\'s heat.', 'Rely on night flushing of exposed mass to heat the building.', 'Remove all insulation from the mass walls so that they can store more heat.'] },
  ];

  G['C10-09'] = function (r) {
    const kind = r.pick(['mass-Q', 'mass-swing', 'solar-gain', 'stack', 'stack-heat', 'cross', 'mass-table', 'strategy-mc']), proj = r.pick(E10PROJ);
    if (kind === 'mass-Q') {
      const m = r.pick(E10STORE.filter(function (x) { return x[0] !== 'water'; })), A = r.step(300, 1500, 100), t = r.pick([3, 4, 5, 6]), dT = r.pick([6, 8, 10, 12, 15]), V = A * t / 12, Q = m[1] * m[2] * V * dT;
      return e10Num({
        prompt: 'The sunspace of ' + proj + ' has ' + fmtc(A, 0) + ' ft² of ' + m[0] + ' floor, ' + t + ' in. thick, in direct sun. The ' + m[0] + ' has a density of ' + m[1] + ' lb/ft³ and a specific heat of ' + fx(m[2], 2) + ' Btu/(lb·°F). On a sunny winter day the floor\'s temperature rises by ' + dT + '°F through its whole thickness. Use $Q = \\rho\\,c\\,V\\,\\Delta T$. How much heat does the floor store, to the nearest 100 Btu?',
        v: Q, d: -2, unit: 'Btu',
        hints: ['Find the volume in ft³ (the thickness must be in feet), then the heat capacity per ft³: density times specific heat.', 'Multiply the heat capacity of the whole volume by the temperature rise.'],
        why: '$V = ' + fmtc(A, 0).replace(',', '{,}') + ' \\times ' + t + '/12 = ' + tnum(V, 1) + '$ ft³. The heat capacity per ft³ is $' + m[1] + ' \\times ' + fx(m[2], 2) + ' = ' + fx(m[1] * m[2], 1) + '$ Btu/(ft³·°F). $Q = ' + fx(m[1] * m[2], 1) + ' \\times ' + tnum(V, 1) + ' \\times ' + dT + ' = ' + tnum(Q, 0) + '$ Btu, or ' + fmtc(e10Round(Q, -2), 0) + ' Btu to the nearest 100.',
        meta: { kind: kind, rho: m[1], c: m[2], A: A, t: t, dT: dT },
      });
    }
    if (kind === 'mass-swing' || kind === 'solar-gain') {
      const n = r.int(3, 8), w = r.pick([3, 4, 5, 6]), hh = r.pick([4, 5, 6]), A = n * w * hh, shgc = r.pick([0.35, 0.4, 0.45, 0.5, 0.6]), H = r.step(700, 1500, 50), Q = shgc * A * H;
      if (kind === 'solar-gain') {
        return e10Num({
          prompt: 'The south wall of ' + proj + ' has ' + n + ' windows, each ' + w + ' ft wide by ' + hh + ' ft high, glazed with a solar heat gain coefficient of ' + fx(shgc, 2) + '. On a clear winter day the sun delivers ' + fmtc(H, 0) + ' Btu per ft² of south glass over the whole day. Use $Q_{day} = \\text{SHGC} \\times A \\times H$. Find the solar heat admitted in a day, to the nearest 1,000 Btu.',
          v: Q, d: -3, unit: 'Btu',
          hints: ['Find the total glass area first.', 'Multiply the area by the solar heat gain coefficient and by the day\'s radiation per ft².'],
          why: '$A = ' + n + ' \\times ' + w + ' \\times ' + hh + ' = ' + A + '$ ft². $Q_{day} = ' + fx(shgc, 2) + ' \\times ' + A + ' \\times ' + tnum(H, 0) + ' = ' + tnum(Q, 0) + '$ Btu, or ' + fmtc(e10Round(Q, -3), 0) + ' Btu to the nearest 1,000.',
          meta: { kind: kind, n: n, w: w, h: hh, shgc: shgc, H: H },
        });
      }
      const m = r.pick(E10STORE), Vm = r.step(100, 600, 50), dT = Q / (m[1] * m[2] * Vm);
      if (dT < 2 || dT > 30) again();
      return e10Num({
        prompt: 'A sunspace of ' + proj + ' admits sunlight through ' + n + ' south windows, each ' + w + ' ft by ' + hh + ' ft, with a solar heat gain coefficient of ' + fx(shgc, 2) + '. On a clear winter day the sun delivers ' + fmtc(H, 0) + ' Btu per ft² of south glass (so $Q_{day} = \\text{SHGC} \\times A \\times H$). All of that heat is stored in ' + fmtc(Vm, 0) + ' ft³ of ' + m[0] + ' ($\\rho = ' + m[1] + '$ lb/ft³ and $c = ' + fx(m[2], 2) + '$ Btu/(lb·°F)), whose temperature rises by $\\Delta T = Q/(\\rho c V)$. Find the temperature rise of the ' + m[0] + ', to the nearest 0.1°F.',
        v: dT, d: 1, unit: '°F',
        hints: ['Find the day\'s solar gain first: SHGC × glass area × radiation per ft².', 'Divide the stored heat by the heat capacity of the mass, density × specific heat × volume.'],
        why: '$A = ' + A + '$ ft², so $Q_{day} = ' + fx(shgc, 2) + ' \\times ' + A + ' \\times ' + tnum(H, 0) + ' = ' + tnum(Q, 0) + '$ Btu. The heat capacity is $' + m[1] + ' \\times ' + fx(m[2], 2) + ' \\times ' + fmtc(Vm, 0).replace(',', '{,}') + ' = ' + tnum(m[1] * m[2] * Vm, 0) + '$ Btu/°F. $\\Delta T = ' + tnum(Q, 0) + '/' + tnum(m[1] * m[2] * Vm, 0) + ' = ' + fx(dT, 2) + '$°F, or ' + fx(dT, 1) + '°F to the nearest 0.1.',
        meta: { kind: kind, n: n, w: w, h: hh, shgc: shgc, H: H, rho: m[1], c: m[2], Vm: Vm },
      });
    }
    if (kind === 'stack' || kind === 'stack-heat') {
      const A = r.pick([3, 4, 5, 6, 8, 10]), H = r.step(10, 32, 2), to = r.int(62, 74), ti = to + r.int(6, 14), Ti = ti + 459.67, Q = 60 * 0.65 * A * Math.sqrt(32.2 * H * (ti - to) / Ti);
      const base = 'Stack ventilation is planned for a summer night in ' + proj + ': an inlet and an outlet, each with a free area of ' + A + ' ft², are ' + H + ' ft apart vertically (center to center). The indoor air is at ' + ti + '°F and the night air at ' + to + '°F. Use the simplified formula $Q = 60\\,C_d\\,A\\sqrt{g\\,H\\,(t_i - t_o)/T_i}$ with $C_d = 0.65$, $g = 32.2$ ft/s² and $T_i = t_i + 459.67$ in °R; it assumes equal free areas, a uniform indoor temperature and no wind. ';
      if (kind === 'stack') {
        return e10Num({
          prompt: base + 'Find the airflow, to the nearest 10 cfm.' + fig(e10StackFig(H)) + 'The figure shows the low inlet, the high outlet and the vertical distance between them.',
          v: Q, d: -1, unit: 'cfm',
          hints: ['Convert the indoor temperature to an absolute temperature before dividing; the temperature difference in the numerator stays in °F.', 'Evaluate the square root in ft/s, then multiply by 60 to get ft³/min, the discharge coefficient and the free area.'],
          why: '$T_i = ' + ti + ' + 459.67 = ' + fx(Ti, 2) + '$°R. $\\sqrt{32.2 \\times ' + H + ' \\times ' + (ti - to) + '/' + fx(Ti, 2) + '} = ' + fx(Math.sqrt(32.2 * H * (ti - to) / Ti), 3) + '$ ft/s. $Q = 60 \\times 0.65 \\times ' + A + ' \\times ' + fx(Math.sqrt(32.2 * H * (ti - to) / Ti), 3) + ' = ' + fx(Q, 1) + '$ cfm, or ' + fmtc(e10Round(Q, -1), 0) + ' cfm to the nearest 10.',
          meta: { kind: kind, A: A, H: H, ti: ti, to: to },
        });
      }
      const Qh = 1.08 * Q * (ti - to);
      return e10Num({
        prompt: base + 'The air that leaves is $\\Delta T = t_i - t_o$ warmer than the air that enters, and it removes heat at $1.08 \\times \\text{cfm} \\times \\Delta T$. Find the heat that the stack airflow removes from the room, to the nearest 100 Btu/h.' + fig(e10StackFig(H)) + 'The figure shows the low inlet, the high outlet and the vertical distance between them.',
        v: Qh, d: -2, unit: 'Btu/h',
        hints: ['Find the stack airflow in cfm first with the formula, using the absolute indoor temperature in the denominator.', 'Then the heat removed is $1.08 \\times \\text{cfm} \\times (t_i - t_o)$.'],
        why: '$T_i = ' + fx(Ti, 2) + '$°R and the airflow is $60 \\times 0.65 \\times ' + A + ' \\times \\sqrt{32.2 \\times ' + H + ' \\times ' + (ti - to) + '/' + fx(Ti, 2) + '} = ' + fx(Q, 1) + '$ cfm. The heat removed is $1.08 \\times ' + fx(Q, 1) + ' \\times ' + (ti - to) + ' = ' + tnum(Qh, 0) + '$ Btu/h, or ' + fmtc(e10Round(Qh, -2), 0) + ' Btu/h to the nearest 100.',
        meta: { kind: kind, A: A, H: H, ti: ti, to: to },
      });
    }
    if (kind === 'cross') {
      const n = r.int(2, 6), w = r.pick([2.5, 3, 4]), hh = r.pick([3, 4, 5]), op = r.pick([0.5, 0.6, 0.75]), mph = r.pick([4, 5, 6, 8, 10]), E = r.pick([0.5, 0.5, 0.25]), A = n * w * hh * op, Q = E * A * 88 * mph;
      const V = r.step(8000, 40000, 2000), v = r.pick(['cfm', 'ach']), ach = Q * 60 / V;
      const base = 'The windward wall of ' + proj + ' has ' + n + ' windows of ' + fx(w, 1) + ' ft by ' + hh + ' ft, each opening ' + pct(op, 0) + ' of its area, and the leeward wall has outlets at least as large. A ' + mph + '-mph wind blows straight at the windward wall (1 mph = 88 ft/min). Use $Q = E\\,A\\,V$, with the effectiveness $E = ' + fx(E, 2) + '$ (' + (E === 0.5 ? 'wind perpendicular to the opening' : 'wind at an angle to the opening') + '), the free inlet area $A$ and the wind speed $V$ in ft/min. ';
      if (v === 'cfm' || ach < 0.2) {
        return e10Num({
          prompt: base + 'Find the airflow through the building, to the nearest 10 cfm.', v: Q, d: -1, unit: 'cfm',
          hints: ['The free inlet area is the number of windows times their area times the open fraction.', 'Convert the wind speed to ft/min, then multiply $E \\times A \\times V$.'],
          why: '$A = ' + n + ' \\times ' + fx(w, 1) + ' \\times ' + hh + ' \\times ' + fx(op, 2) + ' = ' + fx(A, 2) + '$ ft². $V = ' + mph + ' \\times 88 = ' + (mph * 88) + '$ ft/min. $Q = ' + fx(E, 2) + ' \\times ' + fx(A, 2) + ' \\times ' + (mph * 88) + ' = ' + tnum(Q, 0) + '$ cfm, or ' + fmtc(e10Round(Q, -1), 0) + ' cfm to the nearest 10.',
          meta: { kind: kind, variant: 'cfm', n: n, w: w, h: hh, op: op, mph: mph, E: E },
        });
      }
      return e10Num({
        prompt: base + 'The building\'s volume is ' + fmtc(V, 0) + ' ft³. Find the air changes per hour that the wind produces, to the nearest 0.1 air change per hour.', v: ach, d: 1, unit: 'ACH',
        hints: ['Find the airflow in cfm first: effectiveness × free area × wind speed in ft/min.', 'Air changes per hour are the airflow times 60 divided by the volume.'],
        why: '$A = ' + fx(A, 2) + '$ ft² and $Q = ' + fx(E, 2) + ' \\times ' + fx(A, 2) + ' \\times ' + (mph * 88) + ' = ' + tnum(Q, 0) + '$ cfm. $\\text{ACH} = ' + tnum(Q, 0) + ' \\times 60 / ' + tnum(V, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, variant: 'ach', n: n, w: w, h: hh, op: op, mph: mph, E: E, V: V },
      });
    }
    if (kind === 'mass-table') {
      const ms = r.shuffle(E10STORE).slice(0, r.int(3, 4)), dT = r.pick([6, 8, 10, 12]), Vs = ms.map(function () { return r.step(20, 200, 10); });
      const hc = ms.map(function (m) { return roundTo(m[1] * m[2], 1); }), Qs = ms.map(function (m, i) { return roundTo(hc[i] * Vs[i] * dT, 1); }), tot = e10Sum(Qs);
      const rows = ms.map(function (m, i) { return [e10Cap(m[0]), fx(m[1], m[1] % 1 ? 1 : 0), fx(m[2], 2), e10B(hc[i], 1), Vs[i], e10B(Qs[i], 1)]; });
      rows.push(['Total', '—', '—', '—', e10Sum(Vs), e10B(tot, 1)]);
      return tb({
        prompt: 'A passive-solar room of ' + proj + ' will hold the thermal-mass volumes listed below, and each material\'s temperature will rise by ' + dT + '°F on a sunny day. Find the heat capacity per ft³ of each material ($\\rho c$, density times specific heat) and the heat each volume stores, $Q = \\rho\\,c\\,V\\,\\Delta T$, then the total. Give every entry to one decimal place.',
        header: ['Material', 'Density (lb/ft³)', 'Specific heat (Btu/(lb·°F))', '$\\rho c$ (Btu/(ft³·°F))', 'Volume (ft³)', 'Heat stored (Btu)'], rows: rows,
        hints: ['Multiply the density by the specific heat to get the heat capacity per cubic foot.', 'The heat stored by a volume is its heat capacity per ft³ times the volume times the temperature rise; add the rows for the total.'],
        why: ms.map(function (m, i) { return m[0] + ': $\\rho c = ' + m[1] + ' \\times ' + fx(m[2], 2) + ' = ' + fx(hc[i], 1) + '$, $Q = ' + fx(hc[i], 1) + ' \\times ' + Vs[i] + ' \\times ' + dT + ' = ' + tnum(Qs[i], 1) + '$ Btu'; }).join('; ') + '. The total is ' + fmtc(tot, 1) + ' Btu.' + (ms.some(function (m) { return m[0] === 'water'; }) ? ' Water stores more heat per cubic foot than any of the solids because of its high specific heat.' : ''),
        meta: { kind: kind, rho: ms.map(function (m) { return m[1]; }), c: ms.map(function (m) { return m[2]; }), V: Vs, dT: dT },
      });
    }
    const s = r.pick(E10STRAT), si = E10STRAT.indexOf(s), rg = [[88, 104, 62, 74], [88, 94, 76, 80], [30, 42, 8, 15], [68, 76, 44, 52], [24, 34, 10, 18]][si], hv = r.int(rg[0], rg[1]), lv = r.int(rg[2], rg[3]);
    const fill = function (t) { return t.replace(/\{h\}/g, hv).replace(/\{l\}/g, lv); };
    const sit = fill(s.sit);
    return mc(r, { prompt: 'The design team is choosing a passive strategy for ' + proj + ' in ' + sit + '. Which approach fits this climate?', right: fill(s.right), wrong: s.wrong.map(fill),
      hints: ['A passive strategy works only if the climate supplies what it needs: sun, a cool night, or a breeze.', 'Compare the day and night temperatures and the humidity with what each strategy requires.'],
      why: fill(s.right) + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + fill(w).replace(/\.$/, '') + '": ' + E10STRATWHY[si][i]; }).join(' '),
      meta: { kind: kind, scenario: E10STRAT.indexOf(s) } });
  };

  // ---------- C10-10 Daylighting ----------
  // a plan of a side-lit room (window wall at the left, north arrow): depth Dr ft, width Wr ft, desks [{id, d (ft from the window wall to the center), y (ft from the top wall)}]
  function e10DayPlan(Dr, Wr, desks, clickable) {
    const sc = Math.min(440 / Dr, 320 / Wr), x0 = 90, y0 = 46, w = Dr * sc, hgt = Wr * sc, d = dw(640, Math.round(y0 + hgt + 74), 'Plan of a classroom (window wall at the left; desks lettered)');
    d.shapes.push(sRect(null, x0, y0, w, hgt, { weight: 3 }));
    d.shapes.push(sWindow(x0, y0 + hgt * 0.12, x0, y0 + hgt * 0.88));
    (desks || []).forEach(function (k) { d.shapes.push(sRect(clickable === false ? null : k.id, x0 + k.d * sc - 20, y0 + k.y * sc - 13, 40, 26, { weight: 2, fill: 'white', label: k.id })); });
    d.shapes.push(sDim(x0, y0 + hgt + 30, x0 + w, y0 + hgt + 30, ftin(Dr), 0));
    d.shapes.push(sDim(x0 + w + 36, y0, x0 + w + 36, y0 + hgt, ftin(Wr), 0));
    d.shapes.push(sNorth(x0 - 46, y0 + 20, 15));
    return d;
  }
  // a classroom with glass area, surfaces and reflectances for the average daylight factor
  function e10Dayroom(r) {
    const L = r.step(24, 36, 2), W = r.step(18, 26, 2), H = r.pick([9, 10, 11]), n = r.int(3, 7), w = r.pick([3, 4, 5]), hh = r.pick([5, 6, 7]), Wg = n * w * hh;
    const rf = r.pick([0.2, 0.25, 0.3, 0.35]), rc = r.pick([0.7, 0.75, 0.8]), rw = r.pick([0.5, 0.55, 0.6, 0.65, 0.7]), T = r.pick([0.65, 0.7, 0.75, 0.8]), th = r.pick([60, 70, 75, 80, 90]), M = r.pick([0.8, 0.85, 0.9, 0.95]);
    const Af = L * W, Aw = 2 * (L + W) * H - Wg, A = 2 * Af + Aw + Wg, R = (rf * Af + rc * Af + rw * Aw + 0.1 * Wg) / A, DF = T * Wg * th * M / (A * (1 - R * R));
    return { L: L, W: W, H: H, n: n, w: w, hh: hh, Wg: Wg, rf: rf, rc: rc, rw: rw, T: T, th: th, M: M, Af: Af, Aw: Aw, A: A, R: R, DF: DF };
  }
  function e10DayroomText(q, proj) {
    return 'A classroom of ' + proj + ' is ' + q.L + ' ft by ' + q.W + ' ft with ' + (q.H === 11 ? 'an ' : 'a ') + q.H + '-ft ceiling. Its window wall has ' + q.n + ' windows, each ' + q.w + ' ft wide by ' + q.hh + ' ft high (' + q.Wg + ' ft² of glass in all). The glass has a visible transmittance of ' + fx(q.T, 2) + ', the angle of visible sky seen from the middle of a window is ' + q.th + '°, and the maintenance factor is ' + fx(q.M, 2) +
      '. Reflectances: floor ' + fx(q.rf, 2) + ', ceiling ' + fx(q.rc, 2) + ', walls ' + fx(q.rw, 2) + ' (the window wall area excludes the glass), and the glass counts as ' + fx(0.1, 2) + '. $A$ is the area of all interior surfaces, including the floor, ceiling, walls and glass, and $R$ is their area-weighted average reflectance. The average daylight factor is $\\text{DF} = T\\,W\\,\\theta\\,M/[A\\,(1 - R^2)]$ in percent, with $W$ the glass area and $\\theta$ in degrees. ';
  }

  G['C10-10'] = function (r) {
    const kind = r.pick(['df', 'df-average', 'glass', 'depth-lumens', 'hot-beyond', 'hot-lowest', 'df-mc']), proj = r.pick(E10PROJ);
    if (kind === 'df') {
      const v = r.pick(['df', 'illum']);
      if (v === 'df') {
        const Eout = r.step(5000, 20000, 500), Ein = r.step(10, 60, 2) / 1, df = Ein * 10.764 / Eout * 100;
        if (df < 0.5 || df > 8) again();
        return e10Num({
          prompt: 'On a heavily overcast day, a light meter at a desk in a classroom of ' + proj + ' reads ' + Ein + ' fc. At the same moment an unobstructed horizontal sensor outdoors reads ' + fmtc(Eout, 0) + ' lux. One footcandle is 10.764 lux. Find the daylight factor at the desk, in percent, to the nearest 0.1%.',
          v: df, d: 1, unit: '%',
          hints: ['Put both readings in the same unit first; the daylight factor is a ratio of illuminances.', '$\\text{DF} = E_{in}/E_{out} \\times 100\\%$, with $E_{in}$ converted from footcandles to lux.'],
          why: '$E_{in} = ' + Ein + ' \\times 10.764 = ' + fx(Ein * 10.764, 1) + '$ lux. $\\text{DF} = ' + fx(Ein * 10.764, 1) + ' / ' + tnum(Eout, 0) + ' \\times 100 = ' + fx(df, 2) + '\\%$, or ' + fx(df, 1) + '% to the nearest 0.1. Dividing footcandles by lux directly would give a number 10.764 times too small.',
          meta: { kind: kind, variant: v, Ein: Ein, Eout: Eout },
        });
      }
      const DF = r.step(1.5, 6, 0.1), Eout = r.step(400, 1500, 50), Ein = DF / 100 * Eout;
      return e10Num({
        prompt: 'The classroom of ' + proj + ' has a daylight factor of ' + fx(DF, 1) + '% at a desk near the window wall. At a moment when an unobstructed horizontal sensor outdoors reads ' + fmtc(Eout, 0) + ' fc under a uniformly overcast sky, what is the illuminance at the desk, to the nearest 0.1 fc?',
        v: Ein, d: 1, unit: 'fc',
        hints: ['The daylight factor is the ratio of the indoor illuminance to the outdoor one, as a percentage.', 'Convert the percentage to a fraction and multiply by the outdoor illuminance; both are already in footcandles.'],
        why: '$E_{in} = \\text{DF} \\times E_{out} = ' + fx(DF / 100, 3) + ' \\times ' + tnum(Eout, 0) + ' = ' + fx(Ein, 2) + '$ fc, or ' + fx(Ein, 1) + ' fc to the nearest 0.1.',
        meta: { kind: kind, variant: v, DF: DF, Eout: Eout },
      });
    }
    if (kind === 'df-average' || kind === 'df-mc' || kind === 'glass') {
      const q = e10Dayroom(r), meta = { kind: kind, L: q.L, W: q.W, H: q.H, n: q.n, w: q.w, hh: q.hh, rf: q.rf, rc: q.rc, rw: q.rw, T: q.T, th: q.th, M: q.M };
      const figs = fig(e10DayPlan(q.L, q.W, [])) + 'The plan shows the room\'s plan dimensions and its window wall at the left.';
      if (kind === 'df-average') {
        return e10Num({
          prompt: e10DayroomText(q, proj) + 'Find the average daylight factor of the room, to the nearest 0.1%. Round only at the end.' + figs,
          v: q.DF, d: 1, tol: '0.1', unit: '%',
          hints: ['Find the surface areas first: floor, ceiling, walls net of the glass, and the glass; their sum is $A$.', 'Weight each reflectance by its area to get $R$, then evaluate $T W \\theta M / [A(1 - R^2)]$.'],
          why: 'Floor and ceiling ' + q.Af + ' ft² each; walls $2(' + q.L + ' + ' + q.W + ')(' + q.H + ') - ' + q.Wg + ' = ' + q.Aw + '$ ft²; glass ' + q.Wg + ' ft². $A = ' + tnum(q.A, 0) + '$ ft². $R = (' + fx(q.rf, 2) + ' \\times ' + q.Af + ' + ' + fx(q.rc, 2) + ' \\times ' + q.Af + ' + ' + fx(q.rw, 2) + ' \\times ' + q.Aw + ' + 0.1 \\times ' + q.Wg + ')/' + tnum(q.A, 0) + ' = ' + fx(q.R, 3) + '$. $\\text{DF} = ' + fx(q.T, 2) + ' \\times ' + q.Wg + ' \\times ' + q.th + ' \\times ' + fx(q.M, 2) + '/[' + tnum(q.A, 0) + ' \\times (1 - ' + fx(q.R * q.R, 3) + ')] = ' + fx(q.DF, 2) + '\\%$, or ' + fx(q.DF, 1) + '% to the nearest 0.1.',
          meta: meta,
        });
      }
      if (kind === 'glass') {
        const tgt = r.pick([2, 2.5, 3, 4, 5]), Wn = tgt * q.A * (1 - q.R * q.R) / (q.T * q.th * q.M), Rr = roundTo(q.R, 3);
        const Wk = tgt * q.A * (1 - Rr * Rr) / (q.T * q.th * q.M);
        if (Wk < 20) again();
        return e10Num({
          prompt: 'A classroom of ' + proj + ' has interior surfaces of total area $A = ' + tnum(q.A, 0) + '$ ft² with an area-weighted average reflectance $R = ' + fx(Rr, 3) + '$. Its glass has a visible transmittance of ' + fx(q.T, 2) + ', the angle of visible sky from the middle of a window is ' + q.th + '°, and the maintenance factor is ' + fx(q.M, 2) +
            '. The average daylight factor is $\\text{DF} = T\\,W\\,\\theta\\,M/[A\\,(1 - R^2)]$ in percent, with $W$ the glass area and $\\theta$ in degrees. What glass area is needed for an average daylight factor of ' + fx(tgt, 1) + '%, to the nearest whole number of square feet?',
          v: Wk, d: 0, unit: 'ft²',
          hints: ['Solve the average daylight factor formula for the glass area $W$.', '$W = \\text{DF}\\,A\\,(1 - R^2)/(T\\,\\theta\\,M)$, with the daylight factor in percent as the formula uses it.'],
          why: '$W = ' + fx(tgt, 1) + ' \\times ' + fmtc(q.A, 0).replace(',', '{,}') + ' \\times (1 - ' + fx(Rr * Rr, 4) + ')/(' + fx(q.T, 2) + ' \\times ' + q.th + ' \\times ' + fx(q.M, 2) + ') = ' + fx(Wk, 1) + '$ ft², or ' + fx(Wk, 0) + ' ft² to the nearest whole number.',
          meta: { kind: kind, A: q.A, R: Rr, T: q.T, th: q.th, M: q.M, tgt: tgt },
        });
      }
      // df-mc
      const e1 = q.T * q.Wg * q.th * q.M / (q.A * (1 - q.R)), e2 = q.T * q.Wg * q.th * q.M / (q.Af * (1 - q.R * q.R)), e3 = q.T * q.Wg * q.th / (q.A * (1 - q.R * q.R));
      const vals = [q.DF, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
      if (!spread(vals, 0.04)) again();
      const f = function (x) { return fx(x, 1) + '%'; };
      return mc(r, {
        prompt: e10DayroomText(q, proj) + 'What is the average daylight factor of the room?' + figs,
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['The area $A$ in the formula is the total area of all the room\'s interior surfaces, not just the floor.', 'The reflectance enters as $1 - R^2$, and the maintenance factor multiplies the glass term.'],
        why: '$A = ' + tnum(q.A, 0) + '$ ft², $R = ' + fx(q.R, 3) + '$, so $\\text{DF} = ' + fx(q.DF, 2) + '\\%$. ' + f(vals[1]) + ' uses $(1 - R)$ instead of $(1 - R^2)$; ' + f(vals[2]) + ' uses only the floor area for $A$; ' + f(vals[3]) + ' leaves out the maintenance factor.',
        meta: meta,
      });
    }
    if (kind === 'depth-lumens') {
      const k = r.pick([1.5, 2, 2.5]), hd = r.pick([8, 9, 10]), Dr = r.step(26, 40, 2), Wr = r.step(18, 30, 2), Z = k * hd, E = r.pick([30, 40, 50]), lum = r.pick([3200, 4000, 5000, 6000]), cu = r.pick([0.5, 0.55, 0.6, 0.65]), llf = r.pick([0.7, 0.75, 0.8, 0.85]);
      if (Dr - Z < 4) again();
      const Ab = Wr * (Dr - Z), x = E * Ab / (lum * cu * llf);
      if (Math.abs(x - Math.round(x)) < 0.06 || x < 1.5) again();
      return e10Num({
        prompt: 'A classroom of ' + proj + ' is ' + Dr + ' ft deep from its window wall and ' + Wr + ' ft wide. The window head is ' + hd + ' ft above the floor. As a rule of thumb for this problem, the daylit zone reaches ' + fx(k, 1) + ' times the head height from the window wall; the part of the room beyond it will be lit by electric light alone, to an average ' + E + ' fc. Each luminaire gives ' + fmtc(lum, 0) + ' lumens, with a coefficient of utilization of ' + fx(cu, 2) + ' and a light loss factor of ' + fx(llf, 2) +
          '. Use $N = EA/(\\text{lumens} \\times \\text{CU} \\times \\text{LLF})$ with $A$ the floor area beyond the daylit zone, and round up to a whole number of luminaires. How many luminaires does that part of the room need?' + fig(e10DayPlan(Dr, Wr, [])) + 'The plan shows the room\'s depth and width with its window wall at the left.',
        v: Math.ceil(x), d: 0, tol: '0', unit: 'luminaires',
        hints: ['Find the depth of the daylit zone from the rule of thumb, and subtract it from the room depth to get the depth that needs electric light.', 'Multiply that depth by the room width for the area, then apply the lumen method and round up.'],
        why: 'The daylit depth is $' + fx(k, 1) + ' \\times ' + hd + ' = ' + fx(Z, 1) + '$ ft, leaving $' + Dr + ' - ' + fx(Z, 1) + ' = ' + fx(Dr - Z, 1) + '$ ft, or $A = ' + fx(Dr - Z, 1) + ' \\times ' + Wr + ' = ' + fx(Ab, 1) + '$ ft². $N = ' + E + ' \\times ' + fx(Ab, 1) + '/(' + tnum(lum, 0) + ' \\times ' + fx(cu, 2) + ' \\times ' + fx(llf, 2) + ') = ' + fx(x, 2) + '$, which rounds up to ' + Math.ceil(x) + ' luminaires.',
        meta: { kind: kind, k: k, hd: hd, Dr: Dr, Wr: Wr, E: E, lum: lum, cu: cu, llf: llf },
      });
    }
    // hotspots on a classroom plan
    const Dr = r.step(24, 36, 2), Wr = r.step(18, 26, 2), n = 6, ids = 'ABCDEF'.split(''), ys = r.shuffle([0, 1, 2, 3, 4, 5]).map(function (i) { return Wr * (0.1 + 0.8 * (i + 0.5) / 6); });
    if (kind === 'hot-beyond') {
      const k = r.pick([1.5, 2, 2.5]), hd = r.pick([8, 9, 10]), Z = k * hd;
      if (Dr - Z < 6) again();
      const ds = []; for (let i = 0; i < n - 1; i++) ds.push(roundTo(2 + r.rand() * (Z - 2 - 3.0), 1));
      ds.push(roundTo(Z + 2.5 + r.rand() * (Dr - 2.5 - Z - 2.5 - 1.5 > 0 ? Dr - 2.5 - Z - 2.5 : 0.5), 1));
      if (ds[n - 1] > Dr - 2.5) again();
      const perm = r.shuffle([0, 1, 2, 3, 4, 5]), desks = perm.map(function (p, i) { return { id: ids[i], d: ds[p], y: ys[i] }; }), ans = ids[perm.indexOf(n - 1)];
      return hot({
        prompt: 'The plan shows a classroom of ' + proj + ' with its window wall at the left. The window head is ' + hd + ' ft above the floor, and for this problem the daylit zone reaches ' + fx(k, 1) + ' times the head height from the window wall. The distances from the window wall to the centers of the lettered desks are:\n\n| Desk | ' + desks.map(function (x) { return x.id; }).join(' | ') + ' |\n|---|' + desks.map(function () { return '---:'; }).join('|') + '|\n| Distance (ft) | ' + desks.map(function (x) { return fx(x.d, 1); }).join(' | ') + ' |\n\nClick the desk that lies beyond the daylit zone.',
        drawing: e10DayPlan(Dr, Wr, desks), answer: [ans],
        hints: ['First find how deep the daylit zone is: the rule of thumb times the window head height.', 'Compare each desk\'s distance from the window wall with that depth.'],
        why: 'The daylit zone is $' + fx(k, 1) + ' \\times ' + hd + ' = ' + fx(Z, 1) + '$ ft deep. ' + desks.map(function (x) { return x.id + ' at ' + fx(x.d, 1) + ' ft is ' + (x.d > Z ? 'beyond' : 'inside'); }).join('; ') + ' the zone. Only desk ' + ans + ' needs electric light for daytime tasks.',
        meta: { kind: kind, k: k, hd: hd, ids: ids, d: desks.map(function (x) { return x.d; }) },
      });
    }
    // hot-lowest: the lowest daylight factor from a table of measured values
    const df = [], base = r.step(2.5, 6, 0.1);
    for (let i = 0; i < n; i++) df.push(roundTo(base * Math.exp(-r.rand() * 1.6) + r.rand() * 0.4, 1));
    const sorted = df.slice().sort(function (a, b) { return a - b; });
    if (sorted[1] - sorted[0] < 0.3 || sorted[0] < 0.3) again();
    const ans = ids[df.indexOf(sorted[0])];
    const desks = ids.map(function (id, i) { return { id: id, d: roundTo(3 + (Dr - 6) * (i + r.rand() * 0.6) / n, 1), y: ys[i] }; });
    return hot({
      prompt: 'The plan shows a classroom of ' + proj + ' with its window wall at the left. A daylight survey on an overcast day measured these daylight factors at the lettered desks:\n\n| Desk | ' + ids.join(' | ') + ' |\n|---|' + ids.map(function () { return '---:'; }).join('|') + '|\n| Daylight factor (%) | ' + df.map(function (x) { return fx(x, 1); }).join(' | ') + ' |\n\nClick the desk with the lowest daylight factor.',
      drawing: e10DayPlan(Dr, Wr, desks), answer: [ans],
      hints: ['Read the measured values from the table, not from the desk\'s position in the plan.', 'Find the smallest daylight factor in the table and the desk it belongs to.'],
      why: 'The measured values are ' + ids.map(function (id, i) { return id + ' ' + fx(df[i], 1) + '%'; }).join(', ') + '. The lowest is ' + fx(sorted[0], 1) + '%, at desk ' + ans + '. (The values are measurements; a desk\'s distance from the window is only one of the things that sets its daylight factor.)',
      meta: { kind: kind, ids: ids, df: df },
    });
  };

  // ---------- C10-11 Energy codes and energy use intensity ----------
  function e10Meter(r) {
    const A = r.step(8000, 60000, 1000), kwh = Math.round(A * r.step(8, 18, 0.5) / 100) * 100, th = Math.round(A * r.step(0.2, 0.7, 0.05) / 10) * 10;
    return { A: A, kwh: kwh, th: th, eui: (kwh * 3.412 + th * 100) / A };
  }
  const E10FUELS = [['Electricity', 'kWh', 3.412, 2.8], ['Natural gas', 'therms', 100, 1.05], ['Propane', 'gallons', 91.5, 1.01]];

  G['C10-11'] = function (r) {
    const kind = r.pick(['eui', 'savings', 'target-gas', 'source', 'fuel-table', 'tradeoff', 'eui-mc', 'savings-mc']), proj = r.pick(E10PROJ), b = e10Meter(r);
    if (kind === 'eui') {
      return e10Num({
        prompt: 'In a year the meters of ' + proj + ', an invented building of ' + fmtc(b.A, 0) + ' ft² of gross floor area, recorded ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. Find the site energy use intensity, in kBtu/(ft²·yr), to the nearest 0.1.',
        v: b.eui, d: 1, unit: 'kBtu/(ft²·yr)',
        hints: ['Convert each fuel to kBtu before adding: electricity and gas cannot be added in their own units.', 'Divide the total kBtu by the gross floor area.'],
        why: 'Electricity: $' + tnum(b.kwh, 0) + ' \\times 3.412 = ' + tnum(b.kwh * 3.412, 0) + '$ kBtu. Gas: $' + tnum(b.th, 0) + ' \\times 100 = ' + tnum(b.th * 100, 0) + '$ kBtu. Total $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu. $\\text{EUI} = ' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '/' + tnum(b.A, 0) + ' = ' + fx(b.eui, 2) + '$ kBtu/(ft²·yr), or ' + fx(b.eui, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th },
      });
    }
    if (kind === 'savings' || kind === 'savings-mc') {
      const f1 = r.pick([0.7, 0.75, 0.8, 0.85]), f2 = r.pick([0.6, 0.7, 0.8, 0.9]), bk = Math.round(b.kwh / f1 / 100) * 100, bt = Math.round(b.th / f2 / 10) * 10, eb = (bk * 3.412 + bt * 100) / b.A, ep = b.eui;
      const sv = 100 * (eb - ep) / eb;
      const txt = e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area. A baseline building of the same size and use, meeting the reference code, would use ' + fmtc(bk, 0) + ' kWh of electricity and ' + fmtc(bt, 0) + ' therms of gas in a year. The proposed design is predicted to use ' + fmtc(b.kwh, 0) + ' kWh and ' + fmtc(b.th, 0) + ' therms. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. ';
      const meta = { kind: kind, A: b.A, kwh: b.kwh, th: b.th, bkwh: bk, bth: bt };
      if (kind === 'savings') {
        return e10Num({
          prompt: txt + 'Find the percent energy savings of the proposed design against the baseline, based on site energy, to the nearest 0.1%.',
          v: sv, d: 1, tol: '0.1', unit: '%',
          hints: ['Find the site EUI (or just the total kBtu) of the baseline and of the proposed design.', 'The percent savings is the reduction divided by the baseline, times 100.'],
          why: 'Baseline: $' + tnum(bk * 3.412 + bt * 100, 0) + '$ kBtu, an EUI of ' + fx(eb, 2) + '. Proposed: $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu, an EUI of ' + fx(ep, 2) + '. Savings $= (' + fx(eb, 2) + ' - ' + fx(ep, 2) + ')/' + fx(eb, 2) + ' \\times 100 = ' + fx(sv, 2) + '\\%$, or ' + fx(sv, 1) + '% to the nearest 0.1.',
          meta: meta,
        });
      }
      const e1 = 100 * (eb - ep) / ep, e2 = 100 * ep / eb, e3 = 100 * (bk - b.kwh) / bk;
      const vals = [sv, e1, e2, e3].map(function (x) { return Math.round(x); });
      if (!spread(vals, 0.04) || sv < 4) again();
      const f = function (x) { return x + '%'; };
      return mc(r, {
        prompt: txt + 'What are the percent energy savings of the proposed design against the baseline, based on site energy?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Convert both fuels to kBtu for each building, add them, and compare the two totals.', 'Savings are measured against the baseline: the reduction divided by the baseline, not by the proposed use.'],
        why: 'Baseline EUI ' + fx(eb, 2) + ', proposed ' + fx(ep, 2) + ' kBtu/(ft²·yr); savings $= (' + fx(eb, 2) + ' - ' + fx(ep, 2) + ')/' + fx(eb, 2) + ' = ' + vals[0] + '\\%$. ' + vals[1] + '% divides the reduction by the proposed use instead of the baseline; ' + vals[2] + '% is the proposed use as a percentage of the baseline, not the saving; ' + vals[3] + '% counts only the electricity and ignores the gas.',
        meta: meta,
      });
    }
    if (kind === 'target-gas') {
      const T = r.step(40, 90, 5), ok = b.kwh * 3.412, mx = (T * b.A - ok) / 100;
      if (mx < 300) again();
      return e10Num({
        prompt: e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area and uses ' + fmtc(b.kwh, 0) + ' kWh of electricity a year. The owner wants a site energy use intensity of no more than ' + T + ' kBtu/(ft²·yr). Using 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu, what is the most natural gas the building may use in a year, to the nearest 10 therms?',
        v: mx, d: -1, unit: 'therms',
        hints: ['The target EUI times the floor area is the building\'s whole annual allowance in kBtu.', 'Subtract the electricity (in kBtu) from the allowance and convert what is left to therms.'],
        why: 'Allowance: $' + T + ' \\times ' + tnum(b.A, 0) + ' = ' + tnum(T * b.A, 0) + '$ kBtu. Electricity uses $' + tnum(b.kwh, 0) + ' \\times 3.412 = ' + tnum(ok, 0) + '$ kBtu, leaving $' + tnum(T * b.A - ok, 0) + '$ kBtu, or $' + fx(mx, 1) + '$ therms. To the nearest 10 that is ' + fmtc(e10Round(mx, -1), 0) + ' therms.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, T: T },
      });
    }
    if (kind === 'source') {
      const fe = r.pick([2.4, 2.8, 3.0]), fg = r.pick([1.0, 1.05, 1.1]), se = (b.kwh * 3.412 * fe + b.th * 100 * fg) / b.A;
      return e10Num({
        prompt: e10Cap(proj) + ', an invented building, has ' + fmtc(b.A, 0) + ' ft² of gross floor area and uses ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas in a year. For this problem the source energy factors are ' + fx(fe, 2) + ' for electricity and ' + fx(fg, 2) + ' for natural gas (values given for this problem; they depend on the grid and the year). Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu. Find the source energy use intensity, in kBtu/(ft²·yr), to the nearest 0.1.',
        v: se, d: 1, unit: 'kBtu/(ft²·yr)',
        hints: ['Convert each fuel to site kBtu first, then multiply each by its own source factor.', 'Add the source energies and divide by the gross floor area.'],
        why: 'Electricity: $' + tnum(b.kwh * 3.412, 0) + ' \\times ' + fx(fe, 2) + ' = ' + tnum(b.kwh * 3.412 * fe, 0) + '$ kBtu of source energy. Gas: $' + tnum(b.th * 100, 0) + ' \\times ' + fx(fg, 2) + ' = ' + tnum(b.th * 100 * fg, 0) + '$ kBtu. Total $' + tnum(b.kwh * 3.412 * fe + b.th * 100 * fg, 0) + '$ kBtu, so source EUI $= ' + fx(se, 2) + '$ kBtu/(ft²·yr), or ' + fx(se, 1) + ' to the nearest 0.1.',
        meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th, fe: fe, fg: fg },
      });
    }
    if (kind === 'fuel-table') {
      const nf = r.int(2, 3), fl = E10FUELS.slice(0, nf), use = [b.kwh, b.th, r.step(500, 3000, 100)].slice(0, nf), fs = fl.map(function () { return 0; });
      const fac = fl.map(function (f, i) { return i === 0 ? r.pick([2.4, 2.8, 3.0]) : i === 1 ? r.pick([1.0, 1.05, 1.1]) : r.pick([1.0, 1.01, 1.1]); });
      const site = fl.map(function (f, i) { return Math.round(use[i] * f[2]); }), src = fl.map(function (f, i) { return Math.round(site[i] * fac[i]); });
      const st = e10Sum(site), ss = e10Sum(src);
      const rows = fl.map(function (f, i) { return [f[0], fmtc(use[i], 0) + ' ' + f[1], fx(f[2], f[2] === 3.412 ? 3 : f[2] === 91.5 ? 1 : 0) + ' kBtu per ' + f[1].replace(/s$/, ''), e10B(site[i], 0), fx(fac[i], 2), e10B(src[i], 0, Math.round((0.5 + 0.5 * fac[i] + 0.1) * 10) / 10)]; });
      rows.push(['Total', '—', '—', e10B(st, 0, 0.5 * nf + 0.5), '—', e10B(ss, 0, Math.round((0.5 + 0.5 * 3 * nf + 0.5 * nf + 0.5) * 10) / 10)]);
      return tb({
        prompt: 'The meters of ' + proj + ', an invented building, recorded the annual fuel use in the table. Convert each fuel to site energy in kBtu with the conversion given, then to source energy with the source factor given (factors for this problem), rounding each entry to the nearest whole number and carrying the rounded site energy into the source calculation. Then add the totals. Give every entry to the nearest whole number.',
        header: ['Fuel', 'Annual use', 'Conversion', 'Site energy (kBtu)', 'Source factor', 'Source energy (kBtu)'], rows: rows,
        hints: ['Site energy is the use times the conversion factor to kBtu; source energy is the site energy times the source factor.', 'Add each column of kBtu for the totals; never add kWh, therms and gallons directly.'],
        why: fl.map(function (f, i) { return f[0] + ': $' + tnum(use[i], 0) + ' \\times ' + (f[2] === 3.412 ? '3.412' : e10N(f[2], 1)) + ' = ' + tnum(site[i], 0) + '$ kBtu site, $\\times ' + fx(fac[i], 2) + ' = ' + tnum(src[i], 0) + '$ kBtu source'; }).join('; ') + '. Totals: ' + fmtc(st, 0) + ' kBtu site and ' + fmtc(ss, 0) + ' kBtu source.',
        meta: { kind: kind, use: use, conv: fl.map(function (f) { return f[2]; }), fac: fac },
      });
    }
    if (kind === 'tradeoff') {
      const Aw = r.step(4000, 9000, 500), Ar = r.step(6000, 15000, 500), Ag = r.step(800, 2400, 100), mw = r.pick([0.064, 0.07, 0.08]), mr = r.pick([0.03, 0.032, 0.04]), mg = r.pick([0.32, 0.38, 0.4, 0.45]);
      const pw = mw - r.pick([0.015, 0.02, 0.025]), pr = mr - r.pick([0.004, 0.006, 0.008]), allowed = mw * Aw + mr * Ar + mg * Ag, Ug = (allowed - pw * Aw - pr * Ar) / Ag;
      if (Ug < 0.2 || Ug > 0.9) again();
      return e10Num({
        prompt: 'The code excerpt written for this problem (the code in force for the project) allows the total-UA trade-off: the building complies if the proposed $\\sum U A$ is no more than $\\sum U_{max} A$ for the same areas, with maximum U-factors (Btu/(h·ft²·°F)) of ' + fx(mw, 3) + ' for walls, ' + fx(mr, 3) + ' for roofs and ' + fx(mg, 2) + ' for glazing. ' + e10Cap(proj) + ', an invented building, has ' + fmtc(Aw, 0) + ' ft² of net wall, ' + fmtc(Ar, 0) + ' ft² of roof and ' + fmtc(Ag, 0) + ' ft² of glazing. The design proposes $U = ' + fx(pw, 3) + '$ for the walls and $U = ' + fx(pr, 3) + '$ for the roof. What is the highest glazing U-factor that still complies, to two decimal places?',
        v: Ug, d: 2, unit: 'Btu/(h·ft²·°F)',
        hints: ['Find the allowed total UA by applying the maximum U-factors to all three areas.', 'Subtract the proposed wall and roof UA from it and divide what is left by the glazing area.'],
        why: 'Allowed: $' + fx(mw, 3) + ' \\times ' + tnum(Aw, 0) + ' + ' + fx(mr, 3) + ' \\times ' + tnum(Ar, 0) + ' + ' + fx(mg, 2) + ' \\times ' + tnum(Ag, 0) + ' = ' + tnum(allowed, 1) + '$ Btu/(h·°F). The proposed walls and roof use $' + fx(pw, 3) + ' \\times ' + tnum(Aw, 0) + ' + ' + fx(pr, 3) + ' \\times ' + tnum(Ar, 0) + ' = ' + tnum(pw * Aw + pr * Ar, 1) + '$, leaving $' + tnum(allowed - pw * Aw - pr * Ar, 1) + '$ for the glass: $U_g = ' + fx(Ug, 3) + '$, or ' + fx(Ug, 2) + ' to two decimal places. The better walls and roof buy a poorer window.',
        meta: { kind: kind, Aw: Aw, Ar: Ar, Ag: Ag, mw: mw, mr: mr, mg: mg, pw: pw, pr: pr },
      });
    }
    // eui-mc
    const net = Math.round(b.A * r.pick([0.8, 0.85, 0.88]) / 100) * 100, right = b.eui, e1 = (b.kwh + b.th * 100) / b.A, e2 = (b.kwh * 3.412 + b.th * 100) / net, e3 = (b.kwh * 3.412 + b.th * 10) / b.A;
    const vals = [right, e1, e2, e3].map(function (x) { return roundTo(x, 1); });
    if (!spread(vals, 0.04)) again();
    const f = function (x) { return fx(x, 1) + ' kBtu/(ft²·yr)'; };
    return mc(r, {
      prompt: 'In a year the meters of ' + proj + ', an invented building, recorded ' + fmtc(b.kwh, 0) + ' kWh of electricity and ' + fmtc(b.th, 0) + ' therms of natural gas. The building has ' + fmtc(b.A, 0) + ' ft² of gross floor area, of which ' + fmtc(net, 0) + ' ft² is net rentable. Use 1 kWh = 3.412 kBtu and 1 therm = 100 kBtu, and report the energy use intensity on the gross floor area. What is the site EUI?',
      right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
      hints: ['Convert both fuels to kBtu, add them, and divide by the gross floor area.', 'One therm is 100 kBtu and one kWh is 3.412 kBtu.'],
      why: 'Total site energy is $' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '$ kBtu, so $\\text{EUI} = ' + tnum(b.kwh * 3.412 + b.th * 100, 0) + '/' + tnum(b.A, 0) + ' = ' + fx(right, 1) + '$. ' + f(vals[1]) + ' adds kWh to kBtu of gas without converting the electricity; ' + f(vals[2]) + ' divides by the net rentable area instead of the gross area; ' + f(vals[3]) + ' counts a therm as 10 kBtu.',
      meta: { kind: kind, A: b.A, kwh: b.kwh, th: b.th },
    });
  };

  // ---------- C10-12 Simulation in outline ----------
  // why each wrong choice of E10SIM fails (same order as its wrong array), and a pair of hints for each scenario
  const E10SIMWHY = [
    ['Meters record what the building actually used; a 40% gap points to inputs such as weather, schedules or plug loads that need checking, so the bills are not simply wrong.', 'Tuning an input to a value that is not true makes the totals match for the wrong reason and hides the real cause.', 'A finer time step changes numerical detail, not wrong inputs such as schedules or plug loads, so the gap would remain.'],
    ['The annual energy use intensity is a result the program calculates from its inputs.', 'The peak heating load is a result calculated from the envelope, the schedules and the weather.', 'The hours that rooms are too warm are a result of the run, not something the designer enters.'],
    ['Changing several inputs at once cannot show which one caused the difference.', 'Another building has a different design, use and weather, so its bills do not test this change.', 'A different weather file changes the result for reasons other than the glazing, so the comparison is no longer fair.'],
    ['An engine can be validated and still give a wrong answer from a wrong input; a result three times too large is a signal to look for an input error.', 'Adjusting the answer to match an expectation hides a possible error instead of finding it.', 'Deleting an input that is hard to know removes a real heat loss and hides the discrepancy.']];
  const E10SIMHINT = [
    ['Ask which inputs of a simulation come from the real building: weather, schedules, equipment and occupancy.', 'Look for the response that checks the model against evidence from the building.'],
    ['Ask which numbers a designer types in and which numbers the program works out.', 'An input describes the building or its use; a result is what the run reports back.'],
    ['To see what one change does, only that change should differ between the two runs.', 'Everything else, including the weather and the schedules, should stay the same.'],
    ['A simulation gives a wrong answer when an input is wrong, however good the engine is.', 'A rough check by hand shows whether the result is the right size.']];
  const E10SIM = [
    { sit: 'An energy simulation of {P}, an invented project, predicted 40% less annual energy than the first year of utility bills showed. What is the best first step in finding the cause?', right: 'Calibrate the model: compare its weather file, occupancy schedules and plug loads with what actually happened in the building.', wrong: ['Accept the bills as wrong, because a simulation is more accurate than meters.', 'Change the wall R-values until the totals match, whatever the actual walls are.', 'Rerun the same model with a finer time step and report the new total.'], key: 'calibrate' },
    { sit: 'A designer sets up an energy model of {P}, an invented project. Which of the following is an input to the simulation rather than a result it produces?', right: 'The R-value of the roof assembly.', wrong: ['The annual energy use intensity.', 'The peak heating load.', 'The number of hours the rooms are predicted to be too warm.'], key: 'R-value' },
    { sit: 'The team for {P}, an invented project, wants to know whether a larger south window area saves energy. They have one model of the current design. Which approach gives a result they can trust?', right: 'Change only the south glazing area, keep the weather file, schedules and every other input the same, and compare the two results.', wrong: ['Change the window area, the HVAC type and the schedules together, then compare.', 'Compare the new model with a different building\'s bills.', 'Use a different weather file for the second run to test robustness.'], key: 'only the south glazing' },
    { sit: 'A simulation of {P}, an invented project, reports a peak heating load that is three times what the designer expected. Before trusting or changing the design, what should the designer do?', right: 'Check the result against a quick hand estimate of the envelope $UA$ and air leakage at the design temperature difference.', wrong: ['Trust the software, because its engine is validated.', 'Round the result down to the number expected and move on.', 'Delete the air leakage input, since it is the hardest to know.'], key: 'hand estimate' },
  ];

  G['C10-12'] = function (r) {
    const kind = r.pick(['balance-point', 'bin-table', 'annual-compare', 'step', 'sim-mc', 'balance-mc']), proj = r.pick(E10PROJ);
    if (kind === 'balance-point' || kind === 'balance-mc') {
      const UA = r.step(300, 1200, 50), tset = r.pick([68, 70, 72]), q1 = r.step(4000, 14000, 500), q2 = r.step(0, 6000, 500);
      const Q = q1 + q2, tb = tset - Q / UA;
      if (tb < 20 || tb > 62) again();
      const txt = e10Cap(proj) + ', an invented building, has a heat loss coefficient of $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) for envelope and air leakage together. The thermostat is set at ' + tset + '°F. In the hours considered, internal gains average ' + fmtc(q1, 0) + ' Btu/h' + (q2 ? ' and solar gains average ' + fmtc(q2, 0) + ' Btu/h' : ' and there is no useful solar gain') + '. ';
      const meta = { kind: kind, UA: UA, tset: tset, q1: q1, q2: q2 };
      if (kind === 'balance-point') {
        return e10Num({
          prompt: txt + 'Find the balance-point outdoor temperature, below which the building needs heating, to one decimal place.',
          v: tb, d: 1, unit: '°F',
          hints: ['At the balance point the heat lost, $UA(T_{set} - T_{bal})$, equals the free gains.', 'Solve for $T_{bal}$: set temperature minus gains divided by $UA$.'],
          why: 'Total gains $' + tnum(Q, 0) + '$ Btu/h. $T_{bal} = T_{set} - Q/UA = ' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + fx(tb, 2) + '$°F, or ' + fx(tb, 1) + ' to one decimal place.',
          meta: meta,
        });
      }
      const vals = [tb, tset + Q / UA, Q / UA, tset - q1 / UA].map(function (x) { return Math.round(x); });
      if (!q2 || !spread(vals, 0.04)) again();
      const f = function (x) { return x + '°F'; };
      return mc(r, {
        prompt: txt + 'What is the balance-point outdoor temperature, to the nearest degree?',
        right: f(vals[0]), wrong: [f(vals[1]), f(vals[2]), f(vals[3])],
        hints: ['Heat lost to the outdoors at the balance point equals all the free heat gains, internal and solar together.', 'The gains lower the temperature at which heating is needed: subtract their effect from the set temperature.'],
        why: '$T_{bal} = ' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + fx(tb, 2) + '$°F, about ' + vals[0] + '°F. ' + vals[1] + '°F adds the gains to the set temperature instead of subtracting; ' + vals[2] + '°F is only the temperature rise the gains cause, not an outdoor temperature; ' + vals[3] + '°F leaves out the solar gains.',
        meta: meta,
      });
    }
    if (kind === 'bin-table') {
      const UA = r.step(300, 900, 50), tset = r.pick([68, 70, 72]), tbal = r.int(48, 58), Q = UA * (tset - tbal), n = r.int(3, 4);
      const bins = [tbal - 8, tbal - 18, tbal - 28, tbal - 38].slice(0, n).map(function (t, i) { return Math.round(t / 5) * 5; });
      const hrs = bins.map(function () { return r.step(100, 300, 20); });
      const load = bins.map(function (t) { return UA * (tbal - t); }), en = bins.map(function (t, i) { return Math.round(load[i] * hrs[i] / 1000); });
      if (bins.some(function (t) { return t >= tbal; }) || en.some(function (e, i) { return Math.abs(load[i] * hrs[i] / 1000 - e) > 1e-6; })) again();
      const total = e10Sum(en);
      const rows = bins.map(function (t, i) { return [e10S(t, 0) + '°F', fmtc(hrs[i], 0), e10B(load[i], 0), e10B(en[i], 0)]; });
      rows.push(['Total', fmtc(e10Sum(hrs), 0), '—', e10B(total, 0)]);
      return tb({
        prompt: e10Cap(proj) + ', an invented building, has $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) and a thermostat set point of ' + tset + '°F. Its internal and solar gains average ' + fmtc(Q, 0) + ' Btu/h. In a bin analysis the year\'s hours are sorted into outdoor-temperature bins, listed below with the hours in each. Find the balance point, then for each bin the heating load while the bin lasts, $UA(T_{bal} - T_{bin})$, and the heating energy of the bin in kBtu, to the nearest whole number. Add the energies for the total.',
        header: ['Bin temperature', 'Hours in bin', 'Heating load (Btu/h)', 'Heating energy (kBtu)'], rows: rows,
        hints: ['The balance point is $T_{set} - Q_{gains}/UA$; every bin listed is colder than it.', 'Energy is load times hours, divided by 1,000 to give kBtu.'],
        why: 'Balance point $' + tset + ' - ' + tnum(Q, 0) + '/' + tnum(UA, 0) + ' = ' + tbal + '$°F. ' + bins.map(function (t, i) { return (i ? 'at ' : 'At ') + e10S(t, 0) + '°F the load is $' + tnum(UA, 0) + ' \\times (' + tbal + ' - ' + e10P(t, 0) + ') = ' + tnum(load[i], 0) + '$ Btu/h, and $' + tnum(load[i], 0) + ' \\times ' + hrs[i] + ' / 1000 = ' + tnum(en[i], 0) + '$ kBtu'; }).join('; ') + '. Total ' + fmtc(total, 0) + ' kBtu.',
        meta: { kind: kind, UA: UA, tset: tset, Q: Q, bins: bins, hours: hrs },
      });
    }
    if (kind === 'annual-compare') {
      const tset = r.pick([68, 70, 72]), Q = r.step(6000, 16000, 1000), UAa = r.step(500, 900, 50), UAb = UAa - r.step(100, 250, 50);
      const bins = [55, 45, 35, 25, 15], hrs = bins.map(function () { return r.step(300, 900, 50); });
      const E = function (UA) { const tb = tset - Q / UA; let s = 0; bins.forEach(function (t, i) { if (t < tb) s += UA * (tb - t) * hrs[i] / 1000; }); return s; };
      const sv = E(UAa) - E(UAb), ea = E(UAa), eb = E(UAb);
      if (UAb < 250 || sv < 400 || eb < 100 || Math.abs(sv / 10 - Math.floor(sv / 10) - 0.5) < 0.02) again();
      return e10Num({
        prompt: 'For ' + proj + ', an invented building, a designer compares two envelopes: option A has $UA = ' + fmtc(UAa, 0) + '$ Btu/(h·°F) and option B, with more insulation, has $UA = ' + fmtc(UAb, 0) + '$ Btu/(h·°F). The thermostat is set at ' + tset + '°F and gains average ' + fmtc(Q, 0) + ' Btu/h in both. The year\'s hours fall in these bins: ' +
          bins.map(function (t, i) { return fmtc(hrs[i], 0) + ' h at ' + t + '°F'; }).join(', ') + '. Heating is needed only in bins colder than the balance point of each option, with load $UA(T_{bal} - T_{bin})$. How much heating energy does option B save in a year compared with option A, to the nearest 10 kBtu?',
        v: sv, d: -1, unit: 'kBtu',
        hints: ['Each option has its own balance point, $T_{set} - Q/UA$; a bin only counts if it is colder than that.', 'Add load times hours over the counted bins for each option, in kBtu, then subtract.'],
        why: 'Option A: $T_{bal} = ' + fx(tset - Q / UAa, 1) + '$°F, heating energy $' + tnum(ea, 0) + '$ kBtu. Option B: $T_{bal} = ' + fx(tset - Q / UAb, 1) + '$°F, heating energy $' + tnum(eb, 0) + '$ kBtu. Saving $' + tnum(sv, 1) + '$ kBtu, or ' + fmtc(e10Round(sv, -1), 0) + ' kBtu to the nearest 10. Option B also lowers its own balance point, so some mild bins drop out of its count.',
        meta: { kind: kind, tset: tset, Q: Q, UAa: UAa, UAb: UAb, bins: bins, hours: hrs },
      });
    }
    if (kind === 'step') {
      const UA = r.step(300, 900, 50), C = r.step(8000, 30000, 1000), Tout = r.step(10, 40, 5), T0 = r.int(58, 66), Q = r.step(6000, 20000, 1000), dt = r.pick([0.5, 1]);
      const T1 = T0 + (Q - UA * (T0 - Tout)) * dt / C, T2 = T1 + (Q - UA * (T1 - Tout)) * dt / C;
      if (Math.abs(T1 - T0) < 0.15 || Math.abs(T1 - T0) > 3) again();
      return e10Num({
        prompt: 'A simple time-step model treats a room of ' + proj + ', an invented building, as one lumped mass: $T_{k+1} = T_k + \\big(Q - UA\\,(T_k - T_{out})\\big)\\,\\Delta t / C$. Use $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F), heat capacity $C = ' + tnum(C, 0) + '$ Btu/°F, free heat gain $Q = ' + tnum(Q, 0) + '$ Btu/h, outdoor temperature ' + Tout + '°F and a time step $\\Delta t = ' + dt + '$ h. The room starts at ' + T0 + '°F. Carry full precision between steps. What is the room temperature after two time steps, to two decimal places?',
        v: T2, d: 2, unit: '°F',
        hints: ['Step 1: the net heat is $Q - UA(T_0 - T_{out})$; multiply by $\\Delta t$ and divide by $C$ to get the temperature change.', 'Use the new temperature as the starting point for the second step, with the same $Q$ and $T_{out}$.'],
        why: 'Step 1: $T_1 = ' + T0 + ' + (' + tnum(Q, 0) + ' - ' + tnum(UA, 0) + '(' + T0 + ' - ' + Tout + '))(' + dt + ')/' + tnum(C, 0) + ' = ' + fx(T1, 3) + '$°F. Step 2: $T_2 = ' + fx(T1, 3) + ' + (' + tnum(Q, 0) + ' - ' + tnum(UA, 0) + '(' + fx(T1, 3) + ' - ' + Tout + '))(' + dt + ')/' + tnum(C, 0) + ' = ' + fx(T2, 3) + '$°F, or ' + fx(T2, 2) + ' to two decimal places. The room drifts toward the temperature where gains equal losses, $T_{out} + Q/UA$.',
        meta: { kind: kind, UA: UA, C: C, Tout: Tout, T0: T0, Q: Q, dt: dt },
      });
    }
    const si = r.int(0, E10SIM.length - 1), s = E10SIM[si];
    return mc(r, {
      prompt: s.sit.replace('{P}', proj), right: s.right, wrong: s.wrong,
      hints: E10SIMHINT[si],
      why: s.right + ' The other choices fail for these reasons. ' + s.wrong.map(function (w, i) { return '"' + w.replace(/\.$/, '') + '": ' + E10SIMWHY[si][i]; }).join(' '),
      meta: { kind: kind, scenario: si },
    });
  };
