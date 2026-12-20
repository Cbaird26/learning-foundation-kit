/* Part C12: fresh ARE-style problems for Environmental systems II (HVAC, plumbing, fire protection, electrical,
   renewable energy, lighting, controls, acoustics and integration). Every number is drawn and computed in code; people,
   firms and buildings are invented; code-like values are given in each prompt as the values to use. */

// ---------- helpers (prefix m12) ----------
const m12Off = ['Maple Court Offices', 'Redwood Plaza Offices', 'Summit Row Offices', 'Lakeview Training Center', 'Granite Point Medical Office'];
const m12Hall = ['Meridian Civic Center', 'Northgate Community College', 'Brightwater Hotel', 'Lakeview Training Center', 'Willow Run Elementary School'];
const m12Bld = ['Harbor Street Library', 'Maple Court Offices', 'Cedar Flats Housing', 'Juniper Street Clinic', 'Lakeview Training Center',
  'Northgate Community College', 'Willow Run Elementary School', 'Brightwater Hotel', 'Meridian Civic Center', 'Fernwood Public Library',
  'Alder Creek Middle School', 'Granite Point Medical Office'];
function m12R(v, d) { if (d >= 0) return roundTo(v, d); const k = Math.pow(10, -d); return Math.round((v + 1e-9) / k) * k; }
// a tolerance: 0.6 of one step of the rounding, or rel times the answer when that is larger
function m12Tol(v, d, rel) { const st = Math.pow(10, -d); return String(+Math.max(0.6 * st, (rel || 0) * Math.abs(v)).toPrecision(3)); }
function m12Rnd(d, unit) {
  const u = unit ? (unit === '%' || unit.charAt(0) === '°' ? unit : ' ' + unit) : '';
  if (d === 1) return 'to the nearest 0.1' + u;
  if (d === 2) return 'to the nearest 0.01' + u;
  if (d === 3) return 'to the nearest 0.001' + u;
  if (d === -1) return 'to the nearest 10' + u;
  if (d === -2) return 'to the nearest 100' + u;
  return 'to the nearest whole number';
}
// a num item whose key is v rounded to d decimals as the prompt asks
function m12Num(o) {
  const a = m12R(o.v, o.d);
  return num({ prompt: o.prompt, answer: a, tol: o.tol != null ? o.tol : m12Tol(a, o.d, o.rel), unit: o.unit, hints: o.hints, why: o.why, meta: o.meta });
}
// a count that a rule rounds up: whole number, no tolerance
function m12Cnt(o) { return num({ prompt: o.prompt, answer: o.v, tol: '0', unit: o.unit, hints: o.hints, why: o.why, meta: o.meta }); }
// numeric mc: right value and three errors, labelled with a formatter; again() unless the four are well separated
function m12Mc(r, o) {
  const vals = [o.right].concat(o.wrong);
  if (!spread(vals, o.rel || 0.03)) again();
  const f = o.fmt;
  return mc(r, { prompt: o.prompt, right: f(o.right), wrong: o.wrong.map(f), hints: o.hints, why: o.why, meta: o.meta });
}
// 'a' or 'an' before a word
function m12An(w) { return /^[aeiou]/i.test(w) ? 'an' : 'a'; }
// buildings that plausibly hold a mix of classrooms, offices, dining, a gym and meeting rooms; and ones with laboratories
const m12Mixed = ['Northgate Community College', 'Meridian Civic Center', 'Lakeview Training Center'];
const m12Sch = ['Willow Run Elementary School', 'Alder Creek Middle School', 'Northgate Community College', 'Lakeview Training Center'];
const m12Labs = ['Pinecrest Research Laboratories', 'Northgate Community College', 'Lakeview Training Center'];
// 'a, b and c'
function m12Join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
const m12L = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
// a ceil that ignores 1e-9 noise
function m12Ceil(x) { return Math.ceil(x - 1e-9); }
// a negative number in parentheses inside a subtraction; a signed term for an addition ('+ 3.5' or '- 3.5')
function m12P(x) { return x < 0 ? '(' + x + ')' : String(x); }
function m12Sg(x, d) { return (x < 0 ? '- ' : '+ ') + fx(Math.abs(x), d); }
// call fn up to n times (it returns an object, or null to try again); redraw the item when every try fails
function m12Try(n, fn) { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; } again(); }
// the kind of problem is drawn once per item (not on every redraw), so that rejected draws do not skew the mix
function m12Kind(r, list, tag) { const k = 'k_' + (tag || ''); if (r[k] === undefined) r[k] = r.pick(list); return r[k]; }

// ---------- C12-01 HVAC systems ----------
const m12Sys = [
  { s: 'The Pinecrest Research Laboratories (an invented building) are three stories of chemistry laboratories. Fume hoods exhaust most of the air from every laboratory, the rooms must be supplied with 100% outdoor air that is not recirculated between laboratories, and each laboratory module needs its own temperature control.',
    right: 'An all-air variable air volume system with 100% outdoor air, exhaust heat recovery and reheat at each zone',
    wrong: ['Fan-coil units in each laboratory on chilled and hot water, with a small ventilation duct, because pipes are smaller than ducts',
      'Radiant ceiling panels on hot and chilled water, because they need no fans and no ducts',
      'A split heat pump in each laboratory that recirculates room air, because it is the least costly equipment'],
    why: 'Laboratory air is exhausted in large volumes and must be replaced with outdoor air, so the air itself has to be conditioned centrally and carried to every module: an all-air system does this. The fan-coil units recirculate laboratory air and their small ventilation duct cannot replace what the hoods exhaust; the radiant panels carry heat but bring no ventilation air at all; the split heat pumps recirculate room air and bring in no outdoor air.' },
  { s: 'The Brightwater Hotel (an invented building) has 120 guest rooms off double-loaded corridors. The corridor ceilings leave only 12 in. for ducts, every guest must control the room temperature and the noise, and each room needs only a small amount of ventilation air.',
    right: 'An air-water system: a fan-coil unit in each room on chilled and hot water, plus a small central duct that delivers ventilation air along the corridor',
    wrong: ['An all-air system with a large supply duct and a terminal box in every room, because air can carry both the heat and the ventilation',
      'Hydronic baseboard heating in every room, because water carries heat in small pipes',
      'One constant-volume air handler for each floor with a single thermostat, because it has the fewest parts'],
    why: 'Water carries heat in pipes a fraction of the size of ducts, so the fan-coil units fit the shallow ceilings and give each room its own control; the small ventilation duct supplies the little outdoor air a room needs. The all-air system would need ducts that do not fit in 12 in. and a box in every room; baseboard heating supplies no cooling and no ventilation; one thermostat per floor cannot give each guest control.' },
  { s: 'The Meridian Civic Center (an invented building) has a 600-seat auditorium. Its occupancy changes from empty to full within minutes, it needs a large volume of ventilation air when full, and the room must be quiet during performances.',
    right: 'An all-air system on a variable air volume air handler outside the room, with low-velocity ducts and diffusers that vary the airflow with occupancy',
    wrong: ['Fan-coil units in the seating area, because water pipes are small and easy to hide',
      'A radiant floor on hot and chilled water, because radiant surfaces make no noise',
      'A baseboard hot water loop with operable windows, because it uses the least energy'],
    why: 'The load swings with the audience and most of it is people and ventilation air, so the system must carry a large and variable airflow: an all-air system with the fans outside the room and low-velocity ducts does this quietly. Fan-coil units in the seating add fan noise and cannot carry the ventilation; a radiant floor responds too slowly and supplies no air; baseboard heat does no cooling and no ventilation.' },
  { s: 'The Fernwood Public Works garage (an invented building) is a heated vehicle repair bay with a very high ceiling, few people, no cooling requirement, and a concrete floor slab that is being poured new. Exhaust from the vehicles, and the makeup air for it, are handled by a separate system.',
    right: 'A hydronic system with hot water tubing in the slab and hot water unit heaters, because only heat is needed',
    wrong: ['An all-air variable air volume system with cooling coils and reheat, because it is the most flexible',
      'A chilled beam system with a ventilation duct, because it is air-water',
      'Electric resistance baseboard at the walls, because it needs no pipes or ducts'],
    why: 'Only heating is needed, the people are few, and the tall space makes air systems waste heat at the ceiling, so hot water in the new slab and unit heaters is the plain fit. The VAV system would pay for ducts and cooling coils that the load never uses; chilled beams exist to carry a cooling load that this building does not have; resistance baseboard cannot warm a tall room evenly and has a COP of only 1.' },
  { s: 'The Alder Creek Middle School (an invented building) is a masonry school being renovated. The existing ceilings are only 9 ft high and have no room above them for ducts, the classrooms need cooling and a modest amount of outdoor air, and the structure cannot take new large openings.',
    right: 'An air-water system: chilled water and hot water to fan-coil or chilled-beam terminals, with small dedicated outdoor-air ducts',
    wrong: ['An all-air variable air volume system with a large supply duct to every classroom',
      'Hot water radiators only, because the building already has a boiler',
      'Electric baseboard with window air conditioners, because they require no building work'],
    why: 'Water carries most of the heat, so the pipes and the small outdoor-air ducts fit through the existing walls and ceilings without new large openings. All-air distribution needs ducts several times larger than the space allows; radiators give no cooling and no ventilation; baseboard heating plus window units give no controlled ventilation and cannot be coordinated as one system.' },
];

G['C12-01'] = function (r) {
  const kind = m12Kind(r, ['air-cfm', 'water-gpm', 'ratio', 'coil-table', 'system-mc', 'system-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'air-cfm') {
    const on = r.pick(m12Off);
    const A = r.step(2000, 6000, 500), per = r.pick([100, 125, 150]), n = Math.round(A / per);
    const lpd = r.step(0.8, 1.2, 0.1), epd = r.step(0.8, 1.6, 0.1), env = r.step(6000, 20000, 1000), tr = 75, ts = r.pick([53, 55, 57]);
    const qp = n * 250, ql = lpd * A * 3.412, qe = epd * A * 3.412, q = qp + ql + qe + env, dT = tr - ts, cfm = q / (1.08 * dT);
    return m12Num({
      prompt: 'One floor of the ' + on + ' (an invented building) is ' + fmtc(A, 0) + ' ft² of open office with ' + n + ' people. At the peak hour each person gives off 250 Btu/h of sensible heat, the lighting uses ' + fx(lpd, 1) +
        ' W/ft² and the equipment ' + fx(epd, 1) + ' W/ft² (take 1 W as 3.412 Btu/h), and the envelope and sun add ' + fmtc(env, 0) + ' Btu/h. The room is held at ' + tr + '°F and the supply air is at ' + ts +
        '°F. Using $\\text{cfm} = Q/(1.08\\,\\Delta T)$, find the supply airflow the floor needs, in cfm, ' + m12Rnd(-1, 'cfm') + '.',
      v: cfm, d: -1, unit: 'cfm',
      hints: ['Add every sensible gain first: people, lights, equipment (watts times 3.412) and the envelope.', 'Then divide the total by $1.08\\,\\Delta T$, where $\\Delta T$ is the room temperature minus the supply temperature.'],
      why: 'People: $' + n + ' \\times 250 = ' + tnum(qp, 0) + '$ Btu/h. Lights: $' + fx(lpd, 1) + ' \\times ' + tnum(A, 0) + ' \\times 3.412 = ' + tnum(ql, 0) + '$ Btu/h. Equipment: $' + fx(epd, 1) + ' \\times ' + tnum(A, 0) + ' \\times 3.412 = ' + tnum(qe, 0) +
        '$ Btu/h. With the envelope gain, $Q = ' + tnum(q, 0) + '$ Btu/h. $\\Delta T = ' + tr + ' - ' + ts + ' = ' + dT + '$°F, so $\\text{cfm} = ' + tnum(q, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$, which is ' + fmtc(m12R(cfm, -1), 0) + ' cfm to the nearest 10 cfm.',
      meta: { kind: kind, A: A, n: n, lpd: lpd, epd: epd, env: env, tr: tr, ts: ts },
    });
  }
  if (kind === 'water-gpm') {
    const T = r.step(40, 200, 10), f = r.pick([0.6, 0.7, 0.75, 0.8]), ts = r.pick([42, 44, 45]), dT = r.pick([10, 12, 14, 16]);
    const q = T * f * 12000, gpm = q / (500 * dT);
    return m12Num({
      prompt: 'The chilled water plant of the ' + bn + ' (an invented building) has a peak cooling load of ' + T + ' tons (1 ton = 12,000 Btu/h). The fan-coil loop serves ' + pct(f, 0) + ' of that load; the rest is served by a separate air handler loop. Water leaves the chiller at ' + ts +
        '°F and returns from the fan-coil loop at ' + (ts + dT) + '°F. Using $Q = 500 \\times \\text{gpm} \\times \\Delta T$, find the flow in the fan-coil loop, in gpm, ' + m12Rnd(1, 'gpm') + '.',
      v: gpm, d: 1, unit: 'gpm',
      hints: ['First find the load the fan-coil loop carries, in Btu/h.', 'Then divide by $500\\,\\Delta T$, with $\\Delta T$ the water temperature rise across the loop.'],
      why: 'The fan-coil loop carries $' + T + ' \\times ' + fx(f, 2) + ' = ' + fx(T * f, 1) + '$ tons, which is $' + tnum(q, 0) + '$ Btu/h. The water rises $' + (ts + dT) + ' - ' + ts + ' = ' + dT + '$°F, so $\\text{gpm} = ' + tnum(q, 0) + '/(500 \\times ' + dT + ') = ' + fx(gpm, 1) + '$ gpm. Using 1.08 in place of 500 would treat the water as air.',
      meta: { kind: kind, T: T, f: f, ts: ts, dT: dT },
    });
  }
  if (kind === 'ratio') {
    const q = r.step(60000, 300000, 20000), dTa = r.pick([18, 20, 22]), dTw = r.pick([10, 12, 14, 16]);
    const cfm = q / (1.08 * dTa), gpm = q / (500 * dTw), ratio = cfm / (gpm * 0.1337);
    return m12Num({
      prompt: 'A zone group in the ' + bn + ' (an invented building) has a sensible load of ' + fmtc(q, 0) + ' Btu/h. If the load were carried by air, the supply air would be ' + dTa + '°F cooler than the room; if it were carried by chilled water, the water would warm by ' + dTw +
        '°F. Use $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$ for air and $Q = 500 \\times \\text{gpm} \\times \\Delta T$ for water, and 1 gallon = 0.1337 ft³. How many cubic feet of air must move per minute for each cubic foot of water per minute that carries the same load? Give the ratio ' + m12Rnd(0) + '.',
      v: ratio, d: 0, rel: 0.002, unit: '',
      hints: ['Find the airflow in cfm and the water flow in gpm for the same $Q$, then put both in cubic feet per minute.', 'Water in cubic feet per minute is gpm times 0.1337; divide the air volume flow by it.'],
      why: 'Air: $\\text{cfm} = ' + tnum(q, 0) + '/(1.08 \\times ' + dTa + ') = ' + tnum(cfm, 1) + '$. Water: $\\text{gpm} = ' + tnum(q, 0) + '/(500 \\times ' + dTw + ') = ' + fx(gpm, 2) + '$ gpm, which is $' + fx(gpm, 2) + ' \\times 0.1337 = ' + fx(gpm * 0.1337, 3) + '$ ft³/min. The ratio is $' + tnum(cfm, 1) + '/' + fx(gpm * 0.1337, 3) + ' = ' + tnum(ratio, 0) +
        '$: thousands of times as much air volume as water volume, which is why water moves heat in small pipes and air needs large ducts.',
      meta: { kind: kind, q: q, dTa: dTa, dTw: dTw },
    });
  }
  if (kind === 'coil-table') {
    const rows = [
      { n: 'Heating coil (hot water)', q: r.step(120000, 400000, 20000), u: 'Btu/h', dT: r.pick([20, 30, 40]) },
      { n: 'Chilled water coil', q: r.step(10, 60, 5), u: 'tons', dT: r.pick([10, 12, 14]) },
      { n: 'Preheat coil (hot water)', q: r.step(60000, 200000, 10000), u: 'Btu/h', dT: r.pick([30, 40]) },
      { n: 'Fan-coil unit (chilled water)', q: r.step(6000, 24000, 1000), u: 'Btu/h', dT: r.pick([8, 10, 12]) }];
    rows.forEach(function (w) { w.btu = w.u === 'tons' ? w.q * 12000 : w.q; w.g = roundTo(w.btu / (500 * w.dT), 1); });
    const tot = roundTo(rows.reduce(function (s, w) { return s + w.g; }, 0), 1);
    const out = rows.map(function (w) { return [w.n, fmtc(w.q, 0) + ' ' + w.u, String(w.dT), { v: w.g, tol: 0.06 }]; });
    out.push(['Total flow (sum of the rounded flows)', '', '', { v: tot, tol: 0.1 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the water coils below. Using $\\text{gpm} = Q/(500\\,\\Delta T)$ with $Q$ in Btu/h and $\\Delta T$ the water temperature change across the coil in °F, fill in the flow of each coil ' + m12Rnd(1, 'gpm') + '. Convert tons to Btu/h first (1 ton = 12,000 Btu/h). Enter the total as the sum of the rounded flows.',
      header: ['Coil', 'Load', 'Water ΔT (°F)', 'Flow (gpm)'], rows: out,
      hints: ['Divide each load, in Btu/h, by 500 times its water temperature difference.', 'The chilled water coil is given in tons: multiply by 12,000 first.'],
      why: rows.map(function (w) { return w.n + ': ' + (w.u === 'tons' ? fmtc(w.q, 0) + ' tons is ' + fmtc(w.btu, 0) + ' Btu/h; ' : '') + '$' + tnum(w.btu, 0) + '/(500 \\times ' + w.dT + ') = ' + fx(w.g, 1) + '$ gpm'; }).join('. ') + '. The total is $' + fx(tot, 1) + '$ gpm.',
      meta: { kind: kind, rows: rows.map(function (w) { return { q: w.q, u: w.u, dT: w.dT }; }) },
    });
  }
  // system-mc
  const k = r.int(0, m12Sys.length - 1), S = m12Sys[k];
  return mc(r, {
    prompt: S.s + ' Which HVAC approach best fits this building?',
    right: S.right, wrong: S.wrong,
    hints: ['Ask what has to carry the heat and what has to carry the ventilation air in this building.', 'Compare how much duct space, noise and control each choice needs with what the building allows.'],
    why: S.why,
    meta: { kind: kind, scenario: k },
  });
};

// ---------- C12-02 Loads, airflow and ducts ----------
// a supply duct plan: trunk S1 (from the air handler), S2, S3 and two branches S4 (up, 2 diffusers) and S5 (down, 2 diffusers);
// d = six diffuser airflows; ids = the region ID of S1..S5
function m12DuctFig(d6, ids) {
  const d = dw(680, 340, 'Supply duct plan: diffusers labeled in cfm (not to scale)');
  const Y = 170, TH = 24, J1 = 262, J2 = 442, XE = 600, BW = 20;
  d.shapes.push(sRect(null, 16, 146, 56, 48, { weight: 2, label: 'AHU' }));
  d.shapes.push(sRect(ids[0], 72, Y - TH / 2, J1 - 72, TH, { fill: 'gypsum', weight: 2, label: ids[0].slice(-1) }));
  d.shapes.push(sRect(ids[1], J1, Y - TH / 2, J2 - J1, TH, { fill: 'gypsum', weight: 2, label: ids[1].slice(-1) }));
  d.shapes.push(sRect(ids[2], J2, Y - TH / 2, XE - J2, TH, { fill: 'gypsum', weight: 2, label: ids[2].slice(-1) }));
  d.shapes.push(sRect(ids[3], J1 - BW / 2, 84, BW, Y - TH / 2 - 84, { fill: 'gypsum', weight: 2, label: ids[3].slice(-1) }));
  d.shapes.push(sRect(ids[4], J2 - BW / 2, Y + TH / 2, BW, 262 - Y - TH / 2, { fill: 'gypsum', weight: 2, label: ids[4].slice(-1) }));
  const sq = function (cx, cy, v, ty) { d.shapes.push(sRect(null, cx - 12, cy - 12, 24, 24, { weight: 2 })); d.shapes.push(sText(cx, ty, v + ' cfm', { anchor: 'middle' })); };
  d.shapes.push(sLine(J1 - 60, 84, J1 + 60, 84, { weight: 2 }));
  sq(J1 - 60, 84, d6[0], 54); sq(J1 + 60, 84, d6[1], 54);
  d.shapes.push(sLine(J2 - 60, 262, J2 + 60, 262, { weight: 2 }));
  sq(J2 - 60, 262, d6[2], 300); sq(J2 + 60, 262, d6[3], 300);
  sq(XE + 14, Y, d6[4], 142);
  d.shapes.push(sLine(520, 118, 520, Y - TH / 2, { weight: 2 }));
  sq(520, 106, d6[5], 76);
  return d;
}

G['C12-02'] = function (r) {
  const kind = m12Kind(r, ['duct-dia', 'load-equip', 'hot-duct', 'airflow-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'duct-dia') {
    const nz = r.int(2, 6), q = r.step(9000, 30000, 1500), ts = r.pick([53, 55, 57]), V = r.step(800, 1500, 100);
    const dT = 75 - ts, cfm = nz * q / (1.08 * dT), A = cfm / V, D = 24 * Math.sqrt(A / Math.PI);
    return m12Num({
      prompt: 'One air handler in the ' + bn + ' (an invented building) serves ' + nz + ' identical zones, each with a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The rooms are held at 75°F and the supply air is at ' + ts + '°F. The main supply duct is round and is sized for a velocity of ' + tnum(V, 0) +
        ' fpm. Using $\\text{cfm} = Q/(1.08\\,\\Delta T)$ and $A = \\text{cfm}/V$, find the diameter of the main duct, in inches, ' + m12Rnd(1, 'inch') + '.',
      v: D, d: 1, rel: 0.002, unit: 'in.',
      hints: ['Find the total airflow first: the sum of the zone loads over $1.08\\,\\Delta T$.', 'Divide the airflow by the velocity to get the area in ft², then use $A = \\pi D^2/4$ and convert feet to inches.'],
      why: 'The total load is $' + nz + ' \\times ' + tnum(q, 0) + ' = ' + tnum(nz * q, 0) + '$ Btu/h and $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, so $\\text{cfm} = ' + tnum(nz * q, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The area is $A = ' + tnum(cfm, 0) + '/' + tnum(V, 0) + ' = ' + fx(A, 2) +
        '$ ft². Then $D = 2\\sqrt{A/\\pi} = 2\\sqrt{' + fx(A, 2) + '/\\pi} = ' + fx(D / 12, 3) + '$ ft, or ' + fx(D, 1) + ' in.',
      meta: { kind: kind, nz: nz, q: q, ts: ts, V: V },
    });
  }
  if (kind === 'load-equip') {
    const hn = r.pick(m12Hall);
    const sizes = [5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50];
    const qs = r.step(36000, 420000, 6000), dg = r.pick([20, 25, 30, 35, 40]), dT = r.pick([18, 20, 22]);
    const cfm = qs / (1.08 * dT), ql = 0.68 * cfm * dg, tons = (qs + ql) / 12000;
    let size = null;
    for (let i = 0; i < sizes.length; i++) if (sizes[i] >= tons) { size = sizes[i]; break; }
    if (size === null || tons < 3) again();
    for (let i = 0; i < sizes.length; i++) if (Math.abs(sizes[i] - tons) < 0.12) again();
    return num({
      prompt: 'The assembly hall of the ' + hn + ' (an invented building) has a sensible cooling load of ' + fmtc(qs, 0) + ' Btu/h, which a single packaged cooling unit must remove by supplying air ' + dT + '°F cooler than the room. The supply air is also drier than the room air by ' + dg +
        ' grains of water per pound of dry air, so the unit must remove a latent load too. Take the latent load as $Q_L = 0.68 \\times \\text{cfm} \\times \\Delta\\text{grains}$ and the sensible load as $Q_S = 1.08 \\times \\text{cfm} \\times \\Delta T$ (1 ton = 12,000 Btu/h). The manufacturer lists packaged units of ' + sizes.join(', ') +
        ' tons. Find the size of the smallest listed unit whose capacity covers the total (sensible plus latent) load. Give the listed size exactly as listed, in tons.',
      answer: size, tol: '0', unit: 'tons',
      hints: ['Find the airflow from the sensible load first; the latent load needs that airflow.', 'Add the sensible and latent loads, convert to tons, then pick the next listed size at or above it.'],
      why: 'The airflow is $\\text{cfm} = ' + tnum(qs, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The latent load is $0.68 \\times ' + tnum(cfm, 0) + ' \\times ' + dg + ' = ' + tnum(ql, 0) + '$ Btu/h, so the total is $' + tnum(qs + ql, 0) + '$ Btu/h, or $' + fx(tons, 2) + '$ tons. The smallest listed unit at or above that is ' + size +
        ' tons. A unit chosen from the sensible load alone ($' + fx(qs / 12000, 2) + '$ tons) would leave the latent load uncovered.',
      meta: { kind: kind, qs: qs, dg: dg, dT: dT, sizes: sizes },
    });
  }
  if (kind === 'hot-duct') {
    let d6 = [];
    for (let i = 0; i < 6; i++) d6.push(r.step(100, 400, 25));
    const S = { 1: d6.reduce(function (a, b) { return a + b; }, 0), 4: d6[0] + d6[1], 5: d6[2] + d6[3], 3: d6[4] + d6[5] };
    S[2] = S[3] + S[5];
    const vals = [S[1], S[2], S[3], S[4], S[5]];
    if (!spread(vals, 0.01)) again();
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (Math.abs(vals[i] - vals[j]) < 50) again();
    const lets = r.shuffle(['A', 'B', 'C', 'D', 'E']).map(function (x) { return 'seg-' + x; });   // lets[k] is the id of S(k+1)
    const ids = [lets[0], lets[1], lets[2], lets[3], lets[4]];
    const v = r.rand() < 0.6 ? 'value' : 'most';
    let ans, ptxt, wtxt;
    if (v === 'value') {
      const t = r.pick([2, 3, 4, 5]);
      ans = ids[t - 1];
      ptxt = 'Click the duct segment that carries ' + tnum(S[t], 0) + ' cfm.';
      wtxt = 'Each segment carries the sum of the diffusers beyond it. The two upper diffusers give ' + fmtc(S[4], 0) + ' cfm, the two lower ones ' + fmtc(S[5], 0) + ' cfm and the two at the end ' + fmtc(S[3], 0) + ' cfm; the segment after the lower branch carries ' + fmtc(S[3], 0) + ' + ' + fmtc(S[5], 0) + ' = ' + fmtc(S[2], 0) + ' cfm, and the segment at the air handler carries all six, ' + fmtc(S[1], 0) + ' cfm. The segment that carries ' + fmtc(S[t], 0) + ' cfm is the one marked ' + ans.slice(-1) + '.';
    } else {
      const c = [[3, S[3]], [4, S[4]], [5, S[5]]].sort(function (a, b) { return b[1] - a[1]; });
      if (c[0][1] - c[1][1] < 50) again();
      ans = ids[c[0][0] - 1];
      ptxt = 'Of the three segments that serve diffusers directly (the upper branch, the lower branch and the end section), click the one that carries the most air.';
      wtxt = 'Add the diffusers each segment serves: the upper branch carries ' + fmtc(S[4], 0) + ' cfm, the lower branch ' + fmtc(S[5], 0) + ' cfm and the end section ' + fmtc(S[3], 0) + ' cfm. The largest is ' + fmtc(c[0][1], 0) + ' cfm, in the segment marked ' + ans.slice(-1) + '. The segments nearer the air handler carry more, but they do not serve diffusers directly.';
    }
    return hot({
      prompt: 'The plan shows the supply duct system of the ' + bn + ' (an invented building): the air handler (AHU) feeds a main that branches upward and downward and ends at two diffusers. Each diffuser is labeled with its airflow in cfm, and each duct segment carries every diffuser beyond it. ' + ptxt,
      drawing: m12DuctFig(d6, ids), answer: [ans],
      hints: ['A segment carries the sum of all the diffusers downstream of it.', 'Add the diffusers beyond each segment and compare the sums with the target.'],
      why: wtxt,
      meta: { kind: kind, d6: d6, ids: ids, variant: v, S: S },
    });
  }
  // airflow-mc
  const q = r.step(12000, 60000, 1500), ts = r.pick([53, 55, 57]), to = r.pick([92, 95, 98]);
  const dT = 75 - ts, right = q / (1.08 * dT), e1 = q / dT, e2 = q / (1.08 * (to - ts)), e3 = q / (0.68 * dT);
  return m12Mc(r, {
    prompt: 'A conference room has a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The room is held at 75°F, the supply air is at ' + ts + '°F and the outdoor air is at ' + to + '°F. What supply airflow does the room need, to the nearest 10 cfm? Use the standard sensible-heat equation for air.',
    right: m12R(right, -1), wrong: [m12R(e1, -1), m12R(e2, -1), m12R(e3, -1)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
    hints: ['The airflow depends on the temperature difference between the room and the supply air.', 'Check which constant belongs to air and sensible heat: it is not the one for latent heat, and the equation does not have a bare $\\Delta T$.'],
    why: 'For sensible heat in air, $\\text{cfm} = Q/(1.08\\,\\Delta T)$ with $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, which gives ' + fmtc(m12R(right, -1), 0) + ' cfm. ' + fmtc(m12R(e1, -1), 0) + ' cfm leaves the factor 1.08 out; ' + fmtc(m12R(e2, -1), 0) + ' cfm uses the outdoor temperature in place of the room temperature; ' +
      fmtc(m12R(e3, -1), 0) + ' cfm uses 0.68, the constant for latent heat.',
    meta: { kind: kind, q: q, ts: ts, to: to },
  });
};

// ---------- C12-03 Ventilation and indoor air quality ----------
// ventilation rates to use in the problem: people rate Rp (cfm/person), area rate Ra (cfm/ft²), floor area per person
const m12Vt = [
  { n: 'classroom', rp: 10, ra: 0.12, pp: 30 }, { n: 'office', rp: 5, ra: 0.06, pp: 150 }, { n: 'library reading room', rp: 5, ra: 0.12, pp: 80 },
  { n: 'conference room', rp: 5, ra: 0.06, pp: 20 }, { n: 'computer lab', rp: 10, ra: 0.12, pp: 40 }, { n: 'dining room', rp: 7.5, ra: 0.18, pp: 15 },
  { n: 'gym', rp: 20, ra: 0.06, pp: 100 }];

G['C12-03'] = function (r) {
  const kind = m12Kind(r, ['voz', 'ach', 'oa-fraction', 'vbz-table', 'vent-mc']);
  const bn = kind === 'ach' ? r.pick(m12Labs) : kind === 'oa-fraction' ? r.pick(m12Bld) : r.pick(m12Mixed);
  if (kind === 'voz' || kind === 'vent-mc') {
    const T = r.pick(m12Vt), A = r.step(600, 3000, 100), P = Math.max(4, Math.round(A / T.pp)), Ez = r.pick([0.8, 0.9, 1.0]);
    const vbz = T.rp * P + T.ra * A, voz = vbz / Ez;
    const intro = m12An(T.n).replace(/^a/, 'A') + ' ' + T.n + ' in the ' + bn + ' (an invented building) has ' + fmtc(A, 0) + ' ft² of floor area and is designed for ' + P + ' people. For this problem use a people rate $R_p = ' + T.rp + '$ cfm per person, an area rate $R_a = ' + T.ra + '$ cfm per ft² and a zone air distribution effectiveness $E_z = ' + fx(Ez, 1) + '$, with $V_{bz} = R_p P_z + R_a A_z$ and $V_{oz} = V_{bz}/E_z$.';
    if (kind === 'voz') {
      return m12Num({
        prompt: intro + ' Find the outdoor airflow the zone needs, $V_{oz}$, in cfm, ' + m12Rnd(0) + '.',
        v: voz, d: 0, unit: 'cfm',
        hints: ['First find the breathing-zone airflow $V_{bz}$ from the people and the area.', 'Then divide by the zone air distribution effectiveness: a lower $E_z$ means more outdoor air is needed.'],
        why: '$V_{bz} = ' + T.rp + ' \\times ' + P + ' + ' + T.ra + ' \\times ' + tnum(A, 0) + ' = ' + tnum(T.rp * P, 1) + ' + ' + tnum(T.ra * A, 1) + ' = ' + tnum(vbz, 1) + '$ cfm. Then $V_{oz} = ' + tnum(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + tnum(voz, 1) + '$ cfm, which is ' + fmtc(m12R(voz, 0), 0) + ' cfm.',
        meta: { kind: kind, rp: T.rp, ra: T.ra, P: P, A: A, Ez: Ez },
      });
    }
    const e1 = T.rp * P / Ez, e2 = vbz, e3 = vbz * Ez;
    return m12Mc(r, {
      prompt: intro + ' How much outdoor air does the zone need, to the nearest whole cfm?',
      right: m12R(voz, 0), wrong: [m12R(e1, 0), m12R(e2, 0), m12R(e3, 0)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
      hints: ['The zone needs air for its people and also for its floor area.', 'A distribution effectiveness below 1 raises the outdoor air required.'],
      why: '$V_{bz} = ' + tnum(vbz, 1) + '$ cfm and $V_{oz} = ' + tnum(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + tnum(voz, 1) + '$ cfm, so ' + fmtc(m12R(voz, 0), 0) + ' cfm is right. ' + fmtc(m12R(e1, 0), 0) + ' cfm counts only the people rate; ' + fmtc(m12R(e2, 0), 0) + ' cfm stops at the breathing-zone airflow and never divides by $E_z$; ' +
        fmtc(m12R(e3, 0), 0) + ' cfm multiplies by $E_z$ instead of dividing, so it lowers the outdoor air when it should raise it.',
      meta: { kind: kind, rp: T.rp, ra: T.ra, P: P, A: A, Ez: Ez },
    });
  }
  if (kind === 'vbz-table') {
    const ts = r.shuffle(m12Vt).slice(0, 4), rows = [];
    let tot = 0;
    const data = ts.map(function (T) {
      const A = r.step(500, 2400, 100), P = Math.max(3, Math.round(A / T.pp)), v = m12R(T.rp * P + T.ra * A, 0);
      tot += v; return { n: T.n, rp: T.rp, ra: T.ra, A: A, P: P, v: v };
    });
    data.forEach(function (w) { rows.push([w.n, String(w.P), fmtc(w.A, 0), String(w.rp), String(w.ra), { v: w.v, tol: 0.6 }]); });
    rows.push(['Total (sum of the rounded values)', '', '', '', '', { v: tot, tol: 1.5 }]);
    return tb({
      prompt: 'A floor of the ' + bn + ' (an invented building) has the spaces below. For this problem use the people rate $R_p$ (cfm per person) and the area rate $R_a$ (cfm per ft²) in the table, with $V_{bz} = R_p P_z + R_a A_z$. Fill in the breathing-zone airflow of each space ' + m12Rnd(0) + ' (in cfm), then the total of the rounded values.',
      header: ['Space', 'People', 'Area (ft²)', 'Rp (cfm/person)', 'Ra (cfm/ft²)', 'Vbz (cfm)'], rows: rows,
      hints: ['For each row multiply the people by $R_p$ and the area by $R_a$, then add the two.', 'Add the rounded results for the total.'],
      why: data.map(function (w) { return w.n + ': $' + w.rp + ' \\times ' + w.P + ' + ' + w.ra + ' \\times ' + tnum(w.A, 0) + ' = ' + tnum(w.rp * w.P + w.ra * w.A, 1) + '$, so ' + fmtc(w.v, 0) + ' cfm'; }).join('; ') + '. The total of the rounded values is ' + fmtc(tot, 0) + ' cfm.',
      meta: { kind: kind, rows: data.map(function (w) { return { rp: w.rp, ra: w.ra, A: w.A, P: w.P }; }) },
    });
  }
  if (kind === 'ach') {
    const L = r.step(20, 50, 2), W = r.step(16, 36, 2), H = r.pick([9, 10, 12]), c1 = r.step(300, 900, 50), c2 = r.step(300, 900, 50), c3 = r.pick([0, 0, r.step(200, 600, 50)]);
    const cfm = c1 + c2 + c3, ach = cfm * 60 / (L * W * H);
    const diff = [c1, c2].concat(c3 ? [c3] : []);
    return m12Num({
      prompt: 'A laboratory in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft with a ' + H + ' ft ceiling. It has ' + diff.length + ' supply diffusers delivering ' + m12Join(diff.map(function (x) { return x + ' cfm'; })) + '. Find the air changes per hour, ' + m12Rnd(1) + '.',
      v: ach, d: 1,
      hints: ['Find the room volume in ft³ and the total supply airflow in cfm.', 'Air changes per hour = airflow in cfm times 60, divided by the volume.'],
      why: 'The volume is $' + L + ' \\times ' + W + ' \\times ' + H + ' = ' + tnum(L * W * H, 0) + '$ ft³ and the supply is $' + diff.join(' + ') + ' = ' + tnum(cfm, 0) + '$ cfm. $\\text{ACH} = ' + tnum(cfm, 0) + ' \\times 60/' + tnum(L * W * H, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' air changes per hour. Forgetting the 60 would give the changes per minute.',
      meta: { kind: kind, L: L, W: W, H: H, cfms: diff },
    });
  }
  // oa-fraction
  const nz = r.int(3, 5), zs = [];
  for (let i = 0; i < nz; i++) zs.push(r.step(120, 600, 20));
  const sum = zs.reduce(function (a, b) { return a + b; }, 0), S = m12R(sum / r.pick([0.12, 0.15, 0.18, 0.2, 0.22, 0.25]), -2);
  const f = sum / S;
  if (f > 0.4) again();
  return m12Num({
    prompt: 'An air handler in the ' + bn + ' (an invented building) serves ' + nz + ' zones whose required outdoor airflows are ' + m12Join(zs.map(function (x) { return x + ' cfm'; })) + '. For this problem the outdoor air intake must equal the sum of the zone values, and the supply fan delivers ' + tnum(S, 0) + ' cfm. What fraction of the supply air is outdoor air? Give the answer as a percent, ' + m12Rnd(1, '%') + '.',
    v: f * 100, d: 1, unit: '%',
    hints: ['Add the zone outdoor airflows to get the outdoor air the unit must take in.', 'Divide that by the supply airflow and multiply by 100.'],
    why: 'The intake is $' + zs.join(' + ') + ' = ' + tnum(sum, 0) + '$ cfm. The fraction is $' + tnum(sum, 0) + '/' + tnum(S, 0) + ' = ' + fx(f, 4) + '$, which is ' + fx(f * 100, 1) + '%.',
    meta: { kind: kind, zs: zs, S: S },
  });
};

// ---------- C12-04 Energy recovery and heat pumps ----------
const m12Elec = [
  { s: 'The Granite Point Medical Office (an invented building) is replacing its gas boiler with an air-source heat pump and the owner wants the highest winter COP the equipment can give. Which design choice helps most?',
    right: 'Serve the building with low-temperature heating water, such as radiant floors or oversized fan coils, because a smaller lift between the source and the delivered heat raises the COP',
    wrong: ['Raise the delivered water temperature to 180°F, because hotter water carries more heat for each unit of electricity',
      'Replace the heat pump with electric resistance strips, because resistance heating has the highest COP of any electric heating',
      'Put the outdoor unit in a shaded north court that stays colder than the open air, because colder air is denser and carries more heat'],
    why: 'COP falls as the lift (the temperature difference between the source and the delivered heat) grows, so low-temperature delivery raises it. Water at 180°F widens the lift and lowers the COP; resistance strips have a COP of exactly 1, which is below what any working heat pump delivers; a colder source, like the shaded court, widens the lift as well and lowers the COP.' },
  { s: 'The Cedar Flats Housing (an invented 40-unit apartment building) will replace its gas boilers with air-source heat pumps. Which statement describes what the architect must plan for?',
    right: 'Room for added electrical service and panel capacity, outdoor units with clearances and a sound review, and a check of the coldest hours of the year, when the COP is lowest',
    wrong: ['Size the new electrical service by converting the old boiler input in Btu/h to kilowatts, because the energy delivered to the building is the same',
      'No outdoor space or sound review is needed, because heat pumps are silent and move heat without moving air',
      'The COP stays the same on the coldest day of the year, so only the average winter day needs to be checked'],
    why: 'Electrification moves the heating load onto the electrical system, so the service, panels, outdoor units and their sound all need space and review, and the design must be checked when the COP is lowest. The boiler input in Btu/h includes its combustion losses and is not the heat pump\'s electric input (output divided by COP); outdoor units move large volumes of air and do make noise; the COP falls as the outdoor air gets colder, so the coldest day governs.' },
];

G['C12-04'] = function (r) {
  const kind0 = m12Kind(r, ['erv-temp', 'erv-heat', 'erv-coil', 'hp-input', 'cost-table', 'mc', 'mc']);
  const bn = r.pick(m12Bld);
  const kind = kind0 === 'mc' ? m12Kind(r, ['hp-mc', 'erv-mc', 'electrify-mc'], 'sub') : kind0;
  const winter = r.rand() < 0.65;
  const To = winter ? r.step(-5, 30, 5) : r.step(88, 98, 2), Tr = winter ? r.pick([70, 72]) : 75, eps = r.step(0.55, 0.8, 0.05);
  const Ts = To + eps * (Tr - To), cfm = r.step(1000, 6000, 250);
  const sea = winter ? 'In winter' : 'In summer';
  if (kind === 'erv-temp' || kind === 'erv-mc') {
    const txt = sea + ' the outdoor air at the ' + bn + ' (an invented building) is at ' + To + '°F and the return air at ' + Tr + '°F. An energy recovery ventilator has a sensible effectiveness of $\\varepsilon = ' + fx(eps, 2) + '$ with equal supply and return airflows, so $T_{supply} = T_{out} + \\varepsilon\\,(T_{return} - T_{out})$.';
    if (kind === 'erv-temp') {
      return m12Num({
        prompt: txt + ' Find the temperature of the outdoor air leaving the ERV, ' + m12Rnd(1, '°F') + '.',
        v: Ts, d: 1, unit: '°F',
        hints: ['The ERV moves a fraction $\\varepsilon$ of the way from the outdoor temperature to the return temperature.', 'Find the temperature difference, multiply it by $\\varepsilon$ and add it to the outdoor temperature.'],
        why: '$T_{supply} = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + To + ' ' + m12Sg(eps * (Tr - To), 2) + ' = ' + fx(Ts, 2) + '$°F, which is ' + fx(Ts, 1) + '°F.',
        meta: { kind: kind, To: To, Tr: Tr, eps: eps },
      });
    }
    const e1 = eps * Math.abs(Tr - To), e2 = Tr - eps * (Tr - To), e3 = (To + Tr) / 2;
    return m12Mc(r, {
      prompt: txt + ' What is the temperature of the air leaving the ERV on the outdoor-air side, to the nearest 0.1°F?',
      right: m12R(Ts, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + '°F'; },
      hints: ['Start from the outdoor temperature: the ERV brings the air part of the way toward the return temperature.', 'The recovered fraction is $\\varepsilon$ of the whole temperature difference.'],
      why: '$T_{supply} = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + fx(Ts, 1) + '$°F. ' + fx(e1, 1) + '°F is only the temperature change, with the outdoor temperature left out; ' + fx(e2, 1) + '°F subtracts the change from the return temperature; ' + fx(e3, 1) + '°F is the average of the two temperatures, which would be an effectiveness of 0.5.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps },
    });
  }
  if (kind === 'erv-heat') {
    const Q = 1.08 * cfm * eps * Math.abs(Tr - To);
    return m12Num({
      prompt: sea + ' an energy recovery ventilator in the ' + bn + ' (an invented building) treats ' + tnum(cfm, 0) + ' cfm of outdoor air at ' + To + '°F with ' + Tr + '°F return air and a sensible effectiveness of ' + fx(eps, 2) + '. Using $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$ with $\\Delta T$ the temperature change of the outdoor air, find the heat the ERV ' + (winter ? 'recovers' : 'removes') + ', in Btu/h, ' + m12Rnd(-1, 'Btu/h') + '.',
      v: Q, d: -1, rel: 0.002, unit: 'Btu/h',
      hints: ['First find how many degrees the ERV changes the outdoor air.', 'Multiply that change by $1.08 \\times \\text{cfm}$.'],
      why: 'The air changes by $' + fx(eps, 2) + ' \\times |' + Tr + ' - ' + m12P(To) + '| = ' + fx(eps * Math.abs(Tr - To), 2) + '$°F, so $Q = 1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + fx(eps * Math.abs(Tr - To), 2) + ' = ' + tnum(Q, 0) + '$ Btu/h. That is heat the ' + (winter ? 'heating' : 'cooling') + ' coil no longer has to supply.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps, cfm: cfm },
    });
  }
  if (kind === 'erv-coil') {
    const Td = winter ? r.pick([62, 65, 68]) : r.pick([55, 58]);
    const Tcoil = Ts, Q = 1.08 * cfm * Math.abs(Td - Tcoil);
    if (winter ? Td <= Ts + 2 : Td >= Ts - 2) again();
    return m12Num({
      prompt: sea + ' the outdoor air for the ' + bn + ' (an invented building) is ' + tnum(cfm, 0) + ' cfm at ' + To + '°F, and the return air is at ' + Tr + '°F. An ERV with sensible effectiveness ' + fx(eps, 2) + ' pretreats the outdoor air, and a coil then ' + (winter ? 'heats' : 'cools') + ' it to ' + Td +
        '°F. Using $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$, find the load on the coil, in Btu/h, ' + m12Rnd(-1, 'Btu/h') + '.',
      v: Q, d: -1, rel: 0.006, unit: 'Btu/h',
      hints: ['Find the temperature of the air leaving the ERV first.', 'The coil handles the difference between the ERV leaving temperature and the target temperature.'],
      why: 'The ERV delivers $T = ' + To + ' + ' + fx(eps, 2) + '(' + Tr + ' - ' + m12P(To) + ') = ' + fx(Ts, 2) + '$°F. The coil changes the air from ' + fx(Ts, 2) + '°F to ' + Td + '°F, a difference of ' + fx(Math.abs(Td - Ts), 2) + '°F, so $Q = 1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + fx(Math.abs(Td - Ts), 2) + ' = ' + tnum(Q, 0) + '$ Btu/h. Without the ERV the coil would carry $1.08 \\times ' + tnum(cfm, 0) + ' \\times ' + Math.abs(Td - To) + ' = ' + tnum(1.08 * cfm * Math.abs(Td - To), 0) + '$ Btu/h.',
      meta: { kind: kind, To: To, Tr: Tr, eps: eps, cfm: cfm, Td: Td },
    });
  }
  if (kind === 'hp-input') {
    if (r.rand() < 0.6) {
      const UA = r.step(1500, 9000, 500), Ti = 70, Tc = r.step(5, 25, 5), vc = r.step(500, 2000, 100), cop = r.step(1.8, 3.6, 0.1);
      const Q = (UA + 1.08 * vc) * (Ti - Tc), kw = Q / (3412 * cop);
      return m12Num({
        prompt: 'On the design winter day the envelope of the ' + bn + ' (an invented building) loses heat at $UA = ' + tnum(UA, 0) + '$ Btu/(h·°F) and ventilation brings in ' + tnum(vc, 0) + ' cfm of outdoor air with no recovery. Inside is ' + Ti + '°F and outside ' + Tc + '°F. An air-source heat pump delivers the whole load at a COP of ' + fx(cop, 1) +
          ' at that temperature (1 kW = 3,412 Btu/h). Using $Q = UA\\,\\Delta T$ and $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$, find the electric input of the heat pump, in kW, ' + m12Rnd(1, 'kW') + '.',
        v: kw, d: 1, unit: 'kW',
        hints: ['Add the envelope loss and the ventilation load, both at the same temperature difference.', 'Convert the heat to kW and divide by the COP: the input is the output divided by the COP.'],
        why: '$\\Delta T = ' + Ti + ' - ' + Tc + ' = ' + (Ti - Tc) + '$°F. Envelope: $' + tnum(UA, 0) + ' \\times ' + (Ti - Tc) + ' = ' + tnum(UA * (Ti - Tc), 0) + '$ Btu/h; ventilation: $1.08 \\times ' + tnum(vc, 0) + ' \\times ' + (Ti - Tc) + ' = ' + tnum(1.08 * vc * (Ti - Tc), 0) + '$ Btu/h; total $' + tnum(Q, 0) + '$ Btu/h, or ' + fx(Q / 3412, 1) + ' kW of heat. The input is $' + fx(Q / 3412, 2) + '/' + fx(cop, 1) + ' = ' + fx(kw, 2) + '$ kW.',
        meta: { kind: kind, mode: 'cop', UA: UA, Ti: Ti, Tc: Tc, vc: vc, cop: cop },
      });
    }
    const tons = r.step(5, 60, 2.5), eer = r.step(9, 14, 0.5);
    const kw = tons * 12000 / (eer * 1000);
    return m12Num({
      prompt: 'A rooftop heat pump serving the ' + bn + ' (an invented building) has a cooling capacity of ' + fx(tons, 1) + ' tons (1 ton = 12,000 Btu/h) and an energy efficiency ratio of ' + fx(eer, 1) + ' Btu/h per watt at the design condition. Find its electric input, in kW, ' + m12Rnd(1, 'kW') + '.',
      v: kw, d: 1, unit: 'kW',
      hints: ['EER is the cooling output in Btu/h divided by the input in watts.', 'Convert tons to Btu/h, divide by the EER for watts, then divide by 1,000.'],
      why: 'The capacity is $' + fx(tons, 1) + ' \\times 12{,}000 = ' + tnum(tons * 12000, 0) + '$ Btu/h. The input is $' + tnum(tons * 12000, 0) + '/' + fx(eer, 1) + ' = ' + tnum(tons * 12000 / eer, 0) + '$ W, which is ' + fx(kw, 2) + ' kW.',
      meta: { kind: kind, mode: 'eer', tons: tons, eer: eer },
    });
  }
  if (kind === 'cost-table') {
    const Qm = r.step(40, 120, 10), eff = r.step(0.8, 0.96, 0.02), pg = r.step(0.9, 1.8, 0.05), cop = r.step(2.2, 3.6, 0.1), pe = r.step(0.1, 0.22, 0.01);
    const Q = Qm * 1e6, therm = m12R(Q / (eff * 1e5), 0), kwh = m12R(Q / (3412 * cop), 0), cg = m12R(therm * pg, 0), ce = m12R(kwh * pe, 0), sv = cg - ce;
    if (Math.abs(sv) < 25) again();
    return tb({
      prompt: 'The ' + bn + ' (an invented building) needs ' + Qm + ' million Btu of delivered heat in a year. Compare a gas furnace of ' + pct(eff, 0) + ' efficiency using gas at ' + usd(pg, 2) + ' per therm (1 therm = 100,000 Btu) with a heat pump of seasonal COP ' + fx(cop, 1) + ' using electricity at ' + usd(pe, 2) + ' per kWh (1 kWh = 3,412 Btu). Round each energy use to the nearest whole number, compute each cost from the rounded energy to the nearest whole dollar, and compute the saving as the furnace cost minus the heat pump cost (negative if the heat pump costs more).',
      header: ['System', 'Energy use', 'Unit', 'Annual cost (\\$)'],
      rows: [['Gas furnace', { v: therm, tol: 0.6 }, 'therms', { v: cg, tol: 1 }], ['Heat pump', { v: kwh, tol: Math.max(1, Math.round(0.002 * kwh)) }, 'kWh', { v: ce, tol: 1 }], ['Saving of the heat pump', '', '', { v: sv, tol: 1 }]],
      hints: ['Furnace fuel is the delivered heat divided by the efficiency; the heat pump electricity is the delivered heat divided by the COP, after converting Btu to kWh.', 'Multiply each rounded energy by its price, and subtract the heat pump cost from the furnace cost.'],
      why: 'Furnace: $' + tnum(Q, 0) + '/(' + fx(eff, 2) + ' \\times 100{,}000) = ' + tnum(Q / (eff * 1e5), 1) + '$ therms, or ' + tnum(therm, 0) + ', costing ' + usd(cg, 0) + '. Heat pump: $' + tnum(Q, 0) + '/3{,}412 = ' + tnum(Q / 3412, 0) + '$ kWh of delivered heat, and dividing by the COP of ' + fx(cop, 1) + ' gives $' + tnum(Q / (3412 * cop), 0) + '$ kWh, so ' + tnum(kwh, 0) + ' kWh, costing ' + usd(ce, 0) + '. The saving is ' + usd(cg, 0) + ' minus ' + usd(ce, 0) + ', or ' + (sv < 0 ? 'a loss of ' + usd(-sv, 0) + ' (the heat pump costs more)' : usd(sv, 0)) + '.',
      meta: { kind: kind, Qm: Qm, eff: eff, pg: pg, cop: cop, pe: pe },
    });
  }
  if (kind === 'hp-mc') {
    const Qm = r.step(40, 120, 10), cop = r.step(2.2, 3.6, 0.1), pe = r.step(0.1, 0.22, 0.01), Q = Qm * 1e6;
    const right = Q / (3412 * cop) * pe, e1 = Q / 3412 * pe, e2 = Q * cop / 3412 * pe, e3 = Q / (cop * 1000) * pe;
    return m12Mc(r, {
      prompt: 'A heat pump with a seasonal COP of ' + fx(cop, 1) + ' delivers ' + Qm + ' million Btu of heat to the ' + bn + ' (an invented building) in a year. Electricity costs ' + usd(pe, 2) + ' per kWh and 1 kWh = 3,412 Btu. What is the annual electricity cost, to the nearest dollar?',
      right: m12R(right, 0), wrong: [m12R(e1, 0), m12R(e2, 0), m12R(e3, 0)], fmt: function (v) { return usd(v, 0); },
      hints: ['The electricity used is the delivered heat divided by the COP, converted from Btu to kWh.', 'A COP above 1 means each kWh of electricity delivers more than one kWh of heat.'],
      why: 'Delivered heat is $' + tnum(Q, 0) + '/3{,}412 = ' + tnum(Q / 3412, 0) + '$ kWh, and dividing by the COP gives $' + tnum(Q / (3412 * cop), 0) + '$ kWh, costing ' + usd(right, 0) + '. ' + usd(e1, 0) + ' leaves out the COP, as if the heat were made by resistance heating; ' + usd(e2, 0) + ' multiplies by the COP instead of dividing; ' + usd(e3, 0) + ' uses 1,000 Btu per kWh in place of 3,412 and so mixes up the units.',
      meta: { kind: kind, Qm: Qm, cop: cop, pe: pe },
    });
  }
  const k = r.int(0, m12Elec.length - 1), S = m12Elec[k];
  return mc(r, { prompt: S.s, right: S.right, wrong: S.wrong, hints: ['Think about what the COP depends on and where the electricity now has to come from.', 'Test each statement against how a heat pump moves heat and what it adds to the building.'], why: S.why, meta: { kind: kind, scenario: k } });
};

// ---------- C12-05 Plumbing ----------
// fixture, fixture units (invented values for the problem), and a plausible range of counts
const m12Fx = [['lavatory', 1, 4, 16], ['water closet', 3, 4, 14], ['shower', 2, 2, 8], ['kitchen sink', 1.5, 1, 4], ['dishwasher', 1.5, 1, 3], ['clothes washer', 2, 2, 6], ['urinal', 3, 2, 8], ['service sink', 3, 1, 4]];
const m12Plum = ['Northgate Community College', 'Meridian Civic Center', 'Lakeview Training Center', 'Brightwater Hotel'];
const m12Dem = [[20, 15], [40, 24], [60, 31], [80, 37], [100, 42], [150, 54]];
function m12Interp(tab, x) {
  for (let i = 0; i < tab.length - 1; i++) if (x >= tab[i][0] && x <= tab[i + 1][0]) return tab[i][1] + (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]) * (tab[i + 1][1] - tab[i][1]);
  return null;
}
// a riser diagram: floors at heights hs (ft above the main); fixtures [{id, floor, slot}]
function m12RiserFig(hs, fx6) {
  const d = dw(680, 420, 'Cold water riser diagram (not to scale)');
  const sc = 300 / hs[hs.length - 1], yb = 380, X0 = 150;
  const yy = function (h) { return yb - h * sc; };
  d.shapes.push(sLine(X0, yb, X0, yy(hs[hs.length - 1]) - 14, { weight: 4 }));
  d.shapes.push(sLine(20, yb, X0, yb, { weight: 4 }));
  d.shapes.push(sText(20, yb + 18, 'Street main (0′)', {}));
  hs.forEach(function (h, k) {
    const y = yy(h);
    d.shapes.push(sLine(20, y, 660, y, { weight: 1, dash: true }));
    d.shapes.push(sText(20, y - 12, 'Level ' + (k + 1) + ' (+' + h + '′)', {}));
    const xs = fx6.filter(function (f) { return f.floor === k; }).map(function (f) { return 270 + f.slot * 150; });
    if (xs.length) d.shapes.push(sLine(X0, y, Math.max.apply(null, xs), y, { weight: 3 }));
  });
  fx6.forEach(function (f) { d.shapes.push(sCircle('fx-' + f.id, 270 + f.slot * 150, yy(hs[f.floor]), 17, { weight: 2, fill: 'white', label: f.id })); });
  return d;
}

G['C12-05'] = function (r) {
  const kind = m12Kind(r, ['fu-table', 'pressure', 'drain-fall', 'heater', 'riser-hot', 'pressure-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'fu-table') {
    const fxs = r.shuffle(m12Fx).slice(0, 5).map(function (f) { return { n: f[0], u: f[1], c: r.int(f[2], f[3]) }; });
    const tot = fxs.reduce(function (s, f) { return s + f.c * f.u; }, 0);
    if (tot < 25 || tot > 140) again();
    const gpm = m12Interp(m12Dem, tot), g1 = m12R(gpm, 1);
    const rows = fxs.map(function (f) { return [f.n, String(f.c), fx(f.u, 1), { v: f.c * f.u, tol: 0 }]; });
    rows.push(['Total fixture units', '', '', { v: tot, tol: 0 }]);
    rows.push(['Design demand from the table (gpm)', '', '', { v: g1, tol: 0.06 }]);
    return tb({
      prompt: 'The ' + r.pick(m12Plum) + ' (an invented building) has the fixtures below. For this problem use the fixture-unit values in the worksheet and the demand table below (invented values), reading the design demand by straight-line interpolation between neighboring entries: ' +
        m12Dem.map(function (p) { return p[0] + ' units: ' + p[1] + ' gpm'; }).join('; ') + '. Fill in the units of each fixture type (count times units each), the total, and the design demand, ' + m12Rnd(1, 'gpm') + '.',
      header: ['Fixture', 'Count', 'Units each', 'Units'], rows: rows,
      hints: ['Multiply the count by the fixture units for each row, then add the rows.', 'Find the two table entries on either side of the total and interpolate the flow between them.'],
      why: fxs.map(function (f) { return f.n + ': $' + f.c + ' \\times ' + fx(f.u, 1) + ' = ' + fx(f.c * f.u, 1) + '$'; }).join('; ') + '. The total is ' + fx(tot, 1) + ' fixture units. Between ' + m12Dem.filter(function (p, i) { return tot >= p[0] && tot <= m12Dem[Math.min(i + 1, 5)][0]; }).map(function (p) { const i = m12Dem.indexOf(p); return p[0] + ' units (' + p[1] + ' gpm) and ' + m12Dem[i + 1][0] + ' units (' + m12Dem[i + 1][1] + ' gpm)'; })[0] +
        ', the demand is ' + fx(gpm, 2) + ' gpm, or ' + fx(g1, 1) + ' gpm.',
      meta: { kind: kind, fxs: fxs.map(function (f) { return { c: f.c, u: f.u }; }), dem: m12Dem },
    });
  }
  if (kind === 'pressure' || kind === 'pressure-mc') {
    const Ps = r.step(48, 80, 1), h = r.step(20, 90, 2), lm = r.step(2, 8, 1), lb = r.step(4, 10, 1), lf = r.step(3, 12, 1), Pr = r.pick([8, 15, 20, 25]);
    const dh = 0.433 * h, avail = Ps - dh - lm - lb - lf;
    if (avail < 3) again();
    const intro = 'The street main at the ' + bn + ' (an invented building) is at ' + Ps + ' psi. The highest fixture is ' + h + ' ft above the main. Between the main and that fixture the water meter loses ' + lm + ' psi, the backflow preventer ' + lb + ' psi and the pipe, valves and fittings ' + lf + ' psi. Take 0.433 psi per foot of height.';
    if (kind === 'pressure') {
      const margin = r.rand() < 0.5;
      return m12Num({
        prompt: intro + (margin ? ' The fixture needs ' + Pr + ' psi to work. Find the pressure left over at the fixture beyond what it needs (a negative number means a shortfall), ' : ' Find the pressure available at the fixture, ') + m12Rnd(1, 'psi') + '.',
        v: margin ? avail - Pr : avail, d: 1, unit: 'psi',
        hints: ['Each foot of height costs 0.433 psi; find the loss for the whole height.', 'Subtract the height loss and every device loss from the street pressure' + (margin ? ', then subtract the pressure the fixture needs.' : '.')],
        why: 'The height costs $0.433 \\times ' + h + ' = ' + fx(dh, 1) + '$ psi. Available pressure: $' + Ps + ' - ' + fx(dh, 1) + ' - ' + lm + ' - ' + lb + ' - ' + lf + ' = ' + fx(avail, 1) + '$ psi.' + (margin ? ' The fixture needs ' + Pr + ' psi, so $' + fx(avail, 1) + ' - ' + Pr + ' = ' + fx(avail - Pr, 1) + '$ psi remain.' : ''),
        meta: { kind: kind, Ps: Ps, h: h, lm: lm, lb: lb, lf: lf, Pr: margin ? Pr : null },
      });
    }
    const e1 = Ps - lm - lb - lf, e2b = Ps - dh * 2 - lm - lb - lf, e3 = Ps - dh;
    return m12Mc(r, {
      prompt: intro + ' What pressure is available at the fixture, to the nearest 0.1 psi?',
      right: m12R(avail, 1), wrong: [m12R(e1, 1), m12R(e2b, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' psi'; },
      hints: ['Water pressure falls as the water climbs and as it passes devices.', 'Count the height loss once, at 0.433 psi per foot, and then every device loss.'],
      why: 'The height costs $0.433 \\times ' + h + ' = ' + fx(dh, 1) + '$ psi, so $' + Ps + ' - ' + fx(dh, 1) + ' - ' + (lm + lb + lf) + ' = ' + fx(avail, 1) + '$ psi. ' + fx(e1, 1) + ' psi leaves out the height; ' + fx(e2b, 1) + ' psi counts the height loss twice; ' + fx(e3, 1) + ' psi leaves out the meter, backflow preventer and friction.',
      meta: { kind: kind, Ps: Ps, h: h, lm: lm, lb: lb, lf: lf },
    });
  }
  if (kind === 'drain-fall') {
    const s1 = r.pick([1 / 8, 1 / 4]), s2 = s1 === 0.25 ? 1 / 8 : 1 / 4, L1 = r.step(20, 80, 5), L2 = r.step(20, 90, 5), e0 = r.step(98, 106, 0.25);
    const fall = (L1 * s1 + L2 * s2), e1 = e0 - fall / 12;
    const sl = function (s) { return s === 0.25 ? '1/4' : '1/8'; };
    const d = dw(640, 220, 'Building drain, profile (vertical scale exaggerated, not to scale)');
    // the runs are drawn with horizontal lengths in proportion to L1 and L2 and drops in proportion to length times slope
    const xm = Math.round(60 + 520 * L1 / (L1 + L2)), kd = 70 / fall, y1 = Math.round(70 + kd * L1 * s1), y2 = Math.round(70 + kd * fall);
    d.shapes.push(sPline(null, [[60, 70], [xm, y1], [580, y2]], { weight: 4 }));
    d.shapes.push(sLine(60, 70, 60, 170, { weight: 1, dash: true })); d.shapes.push(sLine(xm, y1, xm, 170, { weight: 1, dash: true })); d.shapes.push(sLine(580, y2, 580, 170, { weight: 1, dash: true }));
    d.shapes.push(sDim(60, 190, xm, 190, L1 + ' ft at ' + sl(s1) + ' in. per ft', 0)); d.shapes.push(sDim(xm, 190, 580, 190, L2 + ' ft at ' + sl(s2) + ' in. per ft', 0));
    d.shapes.push(sText(60, 48, 'Invert ' + fx(e0, 2) + ' ft', {})); d.shapes.push(sText(580, y2 - 22, 'Invert ?', { anchor: 'end' }));
    return m12Num({
      prompt: 'A building drain at the ' + bn + ' (an invented building) leaves the stack with its invert (the inside bottom of the pipe) at elevation ' + fx(e0, 2) + ' ft. It runs ' + L1 + ' ft at a slope of ' + sl(s1) + ' in. per foot, then ' + L2 + ' ft at ' + sl(s2) + ' in. per foot to the street sewer. The figure shows the two runs (the slopes are exaggerated).' + fig(d) +
        'Find the invert elevation where the drain meets the sewer, in feet, ' + m12Rnd(2, 'ft') + '.',
      v: e1, d: 2, unit: 'ft',
      hints: ['Find the fall of each run in inches: length times slope.', 'Add the falls, convert inches to feet, and subtract from the starting invert.'],
      why: 'The first run falls $' + L1 + ' \\times ' + sl(s1) + ' = ' + fx(L1 * s1, 2) + '$ in. and the second $' + L2 + ' \\times ' + sl(s2) + ' = ' + fx(L2 * s2, 2) + '$ in., a total of $' + fx(fall, 2) + '$ in., or $' + fx(fall / 12, 3) + '$ ft. The downstream invert is $' + fx(e0, 2) + ' - ' + fx(fall / 12, 3) + ' = ' + fx(e1, 3) + '$ ft, which is ' + fx(e1, 2) + ' ft. Forgetting to convert inches to feet would drop the invert by dozens of feet.',
      meta: { kind: kind, L1: L1, s1: s1, L2: L2, s2: s2, e0: e0 },
    });
  }
  if (kind === 'heater') {
    const dT = r.pick([60, 70, 80]), eff = r.step(0.8, 0.98, 0.02);
    if (r.rand() < 0.5) {
      const inp = r.step(150000, 600000, 25000), gph = inp * eff / (8.33 * dT);
      return m12Num({
        prompt: 'A gas water heater in the ' + bn + ' (an invented building) has an input of ' + tnum(inp, 0) + ' Btu/h and a thermal efficiency of ' + pct(eff, 0) + '. It heats water from 50°F to ' + (50 + dT) + '°F. Taking 1 gallon of water as 8.33 lb and its specific heat as 1 Btu/(lb·°F), find the recovery rate in gallons per hour, ' + m12Rnd(0) + '.',
        v: gph, d: 0, unit: 'gph',
        hints: ['The heat that reaches the water is the input times the efficiency.', 'Divide by $8.33 \\times \\Delta T$ to get gallons per hour.'],
        why: 'The output is $' + tnum(inp, 0) + ' \\times ' + fx(eff, 2) + ' = ' + tnum(inp * eff, 0) + '$ Btu/h. Each gallon needs $8.33 \\times ' + dT + ' = ' + fx(8.33 * dT, 1) + '$ Btu, so the recovery is $' + tnum(inp * eff, 0) + '/' + fx(8.33 * dT, 1) + ' = ' + fx(gph, 1) + '$ gph, or ' + m12R(gph, 0) + ' gph.',
        meta: { kind: kind, mode: 'recovery', inp: inp, eff: eff, dT: dT },
      });
    }
    const gph = r.step(60, 400, 20), inp = gph * 8.33 * dT / eff;
    return m12Num({
      prompt: 'The peak hour at the ' + bn + ' (an invented building) draws ' + gph + ' gallons of hot water, all of which must be heated in that hour from 50°F to ' + (50 + dT) + '°F with no storage credit. The heater has a thermal efficiency of ' + pct(eff, 0) + '. Taking 1 gallon of water as 8.33 lb and its specific heat as 1 Btu/(lb·°F), find the input rating the heater needs, in Btu/h, ' + m12Rnd(-2, 'Btu/h') + '.',
      v: inp, d: -2, rel: 0.002, unit: 'Btu/h',
      hints: ['The heat in the water is $8.33 \\times \\text{gph} \\times \\Delta T$.', 'The heater input is that heat divided by the efficiency.'],
      why: 'The water takes $8.33 \\times ' + gph + ' \\times ' + dT + ' = ' + tnum(8.33 * gph * dT, 0) + '$ Btu/h. Dividing by the efficiency, $' + tnum(8.33 * gph * dT, 0) + '/' + fx(eff, 2) + ' = ' + tnum(inp, 0) + '$ Btu/h of input, or ' + tnum(m12R(inp, -2), 0) + ' Btu/h to the nearest 100.',
      meta: { kind: kind, mode: 'input', gph: gph, eff: eff, dT: dT },
    });
  }
  // riser-hot
  const fs = r.pick([10, 12, 14]), h1 = r.step(4, 12, 2), hs = [0, 1, 2, 3].map(function (k) { return h1 + k * fs; });
  let slots = [];
  for (let k = 0; k < 4; k++) slots.push({ floor: k, slot: 0 });
  const extra = r.shuffle([0, 1, 2, 3]).slice(0, 2);
  extra.forEach(function (k) { slots.push({ floor: k, slot: 1 }); });
  const lets = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F']);
  const f6 = slots.map(function (s, i) { return { id: lets[i], floor: s.floor, slot: s.slot, loss: r.step(6, 26, 1) }; });
  const Ps = r.step(55, 80, 1);
  f6.forEach(function (f) { f.avail = Ps - 0.433 * hs[f.floor] - f.loss; });
  const sorted = f6.slice().sort(function (a, b) { return a.avail - b.avail; });
  if (sorted[1].avail - sorted[0].avail < 1.2) again();
  const ord = f6.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  return hot({
    prompt: 'The riser diagram shows the cold water supply of the ' + bn + ' (an invented building): the street main at the bottom, the riser, and the branch to each lettered fixture, with the height of each level above the main marked on the drawing. The street pressure is ' + Ps + ' psi. Take 0.433 psi per foot of height. The pressure lost between the main and each fixture (meter, backflow preventer, pipe and fittings) is: ' +
      ord.map(function (f) { return f.id + ' ' + f.loss + ' psi'; }).join(', ') + '. Click the fixture with the lowest available pressure.',
    drawing: m12RiserFig(hs, f6), answer: ['fx-' + sorted[0].id],
    hints: ['The available pressure at a fixture is the street pressure minus the height loss minus its own losses.', 'Read each fixture\'s level from the drawing, compute the height loss at 0.433 psi per foot, and compare all six.'],
    why: 'Available pressure = street pressure $- 0.433 \\times \\text{height} - \\text{loss}$. ' + ord.map(function (f) { return f.id + ': $' + Ps + ' - ' + fx(0.433 * hs[f.floor], 1) + ' - ' + f.loss + ' = ' + fx(f.avail, 1) + '$ psi'; }).join('; ') + '. The lowest is fixture ' + sorted[0].id + ' at ' + fx(sorted[0].avail, 1) + ' psi: the highest fixture is not automatically the weakest, because a fixture on a lower level with a larger loss can have less pressure.',
    meta: { kind: kind, Ps: Ps, hs: hs, fixtures: f6.map(function (f) { return { id: f.id, floor: f.floor, loss: f.loss }; }) },
  });
};

// ---------- C12-06 Fire protection ----------
const m12Fire = [
  { s: 'A cold-climate parking garage at the Granite Point Medical Office (an invented site) is open on two sides and is not heated. The garage needs automatic sprinkler protection and its pipes would freeze in winter.',
    right: 'A dry-pipe system, because the pipes hold pressurized air or nitrogen and water is held back at a valve until a head opens',
    wrong: ['A wet-pipe system, because water in the pipes at all times gives the fastest response',
      'A standpipe-only system, because the fire department can supply it and nothing stays in the pipes',
      'A deluge system, because open heads cannot freeze'],
    why: 'In an unheated space water-filled pipes freeze, so the pipes are kept dry: a dry-pipe system holds the water back at a valve until a head opens. A wet-pipe system would freeze; a standpipe system is a fire department tool and does not give the automatic sprinkler protection the garage needs; a deluge system opens every head at once, which is far more water than a garage fire needs.' },
  { s: 'The Fernwood Public Library (an invented building) keeps its rare book collection in a heated, climate-controlled vault. The owner wants sprinkler protection but is very concerned about water damage if a head is knocked off by accident.',
    right: 'A preaction system, because the pipes are dry until a detector signals a fire, so a broken head alone does not release water',
    wrong: ['A wet-pipe system, because it is the simplest and puts water at the head at once',
      'A deluge system, because it discharges water only where the fire is',
      'A dry-pipe system, because dry pipes can never leak'],
    why: 'A preaction system keeps the pipes dry and fills them only when a detector confirms a fire, so a damaged head alone does not discharge water: this protects the books. A wet-pipe system would pour water from a broken head; a deluge system opens every head in the area at once and floods the vault; a dry-pipe system opens when one head fails, so a broken head still lets water in once the air escapes.' },
  { s: 'The Meridian Civic Center (an invented building) has a fuel-handling shop where a fire could spread across the whole floor in seconds. The designer wants water to flow from every head over the hazard area as soon as a fire is detected.',
    right: 'A deluge system, because its open heads on dry pipes all discharge when the detector opens the valve',
    wrong: ['A wet-pipe system, because only the heads near the fire open',
      'A dry-pipe system, because it holds the water back until the heads open',
      'A preaction system with closed heads, because it needs two signals to release water'],
    why: 'A deluge system has open heads on dry pipes and a valve that a detector opens, so every head flows at once over a fast-spreading hazard. In a wet-pipe system only the heads whose elements melt discharge, which is too slow and too little here; a dry-pipe system also opens head by head; a preaction system with closed heads still waits for each head to open.' },
  { s: 'A four-story heated office building (the Maple Court Offices, an invented building) needs sprinklers throughout. Nothing in the building stores water-sensitive material and no area is exposed to freezing.',
    right: 'A wet-pipe system, because the pipes hold water at all times and each head opens by itself when heated',
    wrong: ['A dry-pipe system, because dry pipes are always safer in an occupied building',
      'A deluge system, because it covers the whole floor at once',
      'A preaction system, because every building needs a detector before water is released'],
    why: 'In a heated building with no special hazard the simplest system, wet-pipe, is the fit: water waits at every head and only the heads near the fire open. Dry-pipe is for spaces that can freeze and responds more slowly; deluge floods a whole area and is for fast-spreading hazards; preaction adds detection and cost that an ordinary office does not need.' },
];

G['C12-06'] = function (r) {
  const kind = m12Kind(r, ['count', 'design-flow', 'riser-pressure', 'rcp-hot', 'system-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'count') {
    const L = r.step(24, 60, 2), W = r.step(18, 40, 2), S = r.pick([12, 15]), C = r.pick([100, 130, 200]);
    let best = null;
    for (let nx = 1; nx <= 10; nx++) for (let ny = 1; ny <= 10; ny++) {
      if (L / nx <= S + 1e-9 && W / ny <= S + 1e-9 && (L / nx) * (W / ny) <= C + 1e-9 && (best === null || nx * ny < best[0] * best[1])) best = [nx, ny];
    }
    if (!best) again();
    const sc = Math.min(380 / L, 200 / W), x0 = 50, y0 = 30;
    const d = dw(Math.round(x0 + L * sc + 110), Math.round(y0 + W * sc + 56), 'Room plan (not to scale)');
    d.shapes.push(sRect(null, x0, y0, L * sc, W * sc, { weight: 3 }));
    d.shapes.push(sDim(x0, y0 + W * sc + 30, x0 + L * sc, y0 + W * sc + 30, ftin(L), 0));
    d.shapes.push(sDim(x0 + L * sc + 34, y0, x0 + L * sc + 34, y0 + W * sc, ftin(W), 0));
    return m12Cnt({
      prompt: 'The room below in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft and will have a uniform rectangular grid of sprinklers. For this problem a head may be spaced no more than ' + S + ' ft from its neighbors in either direction, and may cover no more than ' + C + ' ft² of floor. The room plan shows the two dimensions.' + fig(d) +
        'Find the smallest number of heads in a uniform grid that satisfies both limits, as a whole number of heads.',
      v: best[0] * best[1], unit: 'heads',
      hints: ['In a uniform grid with $n_x$ heads along the length and $n_y$ along the width, the spacings are $L/n_x$ and $W/n_y$ and the coverage of a head is their product.', 'Start from the fewest heads that meet the spacing limit in each direction, then check the coverage and add a row or column if it is exceeded.'],
      why: 'Try grids until both limits hold. Spacing needs at least $\\lceil ' + L + '/' + S + ' \\rceil = ' + m12Ceil(L / S) + '$ heads along the length and $\\lceil ' + W + '/' + S + ' \\rceil = ' + m12Ceil(W / S) + '$ along the width. The smallest grid meeting spacing and coverage is ' + best[0] + ' by ' + best[1] + ': the spacings are ' + fx(L / best[0], 2) + ' ft and ' + fx(W / best[1], 2) + ' ft and each head covers ' + fx(L / best[0] * W / best[1], 1) + ' ft², under the limits of ' + S + ' ft and ' + C + ' ft². That is ' + best[0] * best[1] + ' heads. Dividing the room area by the coverage alone can give fewer heads than a grid with equal spacing allows.',
      meta: { kind: kind, L: L, W: W, S: S, C: C },
    });
  }
  if (kind === 'design-flow') {
    const dens = r.pick([0.1, 0.15, 0.2, 0.25]), A = r.step(1000, 2000, 100), dry = r.rand() < 0.5, H = r.pick([100, 250, 500]);
    const area = dry ? A * 1.3 : A, Q = dens * area + H;
    return m12Num({
      prompt: 'A ' + (dry ? 'dry-pipe' : 'wet-pipe') + ' sprinkler system for the ' + bn + ' (an invented building) is designed for a density of ' + fx(dens, 2) + ' gpm per ft² over a design area of ' + tnum(A, 0) + ' ft²' + (dry ? ' as a wet-pipe system; because this system is dry, the design area is increased by 30%' : '') + '. A hose stream allowance of ' + H + ' gpm is added to the sprinkler flow. Find the total water supply demand, in gpm, ' + m12Rnd(0) + '.',
      v: Q, d: 0, unit: 'gpm',
      hints: ['Find the design area that applies to this type of system.', 'Sprinkler flow is density times design area; add the hose stream allowance.'],
      why: (dry ? 'The dry system design area is $1.3 \\times ' + tnum(A, 0) + ' = ' + tnum(area, 0) + '$ ft². ' : 'The design area is ' + tnum(A, 0) + ' ft². ') + 'The sprinklers flow $' + fx(dens, 2) + ' \\times ' + tnum(area, 0) + ' = ' + tnum(dens * area, 0) + '$ gpm. Adding the hose allowance, $' + tnum(dens * area, 0) + ' + ' + H + ' = ' + tnum(Q, 0) + '$ gpm.',
      meta: { kind: kind, dens: dens, A: A, dry: dry, H: H },
    });
  }
  if (kind === 'riser-pressure') {
    const dens = r.pick([0.1, 0.15, 0.2]), cov = r.pick([100, 120, 130]), K = r.pick([5.6, 8.0]), fr = r.step(6, 18, 1), h = r.step(20, 80, 2);
    const qh = dens * cov, Ph = Math.pow(qh / K, 2), Pb = Ph + fr + 0.433 * h;
    if (Ph < 7) again();
    return m12Num({
      prompt: 'The most remote sprinkler in the ' + bn + ' (an invented building) must deliver the design density of ' + fx(dens, 2) + ' gpm per ft² over its coverage of ' + cov + ' ft². The flow from a head follows $Q = K\\sqrt{P}$, with $Q$ in gpm, $P$ in psi and a K-factor of $K = ' + fx(K, 1) + '$. Friction in the piping between the riser base and that head is ' + fr + ' psi, and the head is ' + h + ' ft above the base of the riser (0.433 psi per foot). Find the pressure needed at the base of the riser, in psi, ' + m12Rnd(1, 'psi') + '.',
      v: Pb, d: 1, rel: 0.003, unit: 'psi',
      hints: ['First find the flow the remote head must give, then the pressure at the head from $Q = K\\sqrt{P}$.', 'Add friction and the height loss to the head pressure.'],
      why: 'The head flow is $' + fx(dens, 2) + ' \\times ' + cov + ' = ' + fx(qh, 1) + '$ gpm, so $P = (Q/K)^2 = (' + fx(qh, 1) + '/' + fx(K, 1) + ')^2 = ' + fx(Ph, 2) + '$ psi. At the riser base: $' + fx(Ph, 2) + ' + ' + fr + ' + 0.433 \\times ' + h + ' = ' + fx(Pb, 1) + '$ psi.',
      meta: { kind: kind, dens: dens, cov: cov, K: K, fr: fr, h: h },
    });
  }
  if (kind === 'rcp-hot') {
    const S = r.pick([12, 15]), C = r.pick([100, 120, 130]);
    const okf = function (w, h, nx, ny) { return w / nx <= S && h / ny <= S && (w / nx) * (h / ny) <= C; };
    const clear = function (w, h, nx, ny) { return Math.abs(w / nx - S) > 0.6 && Math.abs(h / ny - S) > 0.6 && Math.abs((w / nx) * (h / ny) - C) > 4; };
    const bad = r.int(0, 5), rooms = [];
    for (let i = 0; i < 6; i++) {
      const w = r.step(20, 40, 2), h = r.step(16, 30, 2);
      const opts = [];
      for (let nx = 1; nx <= 6; nx++) for (let ny = 1; ny <= 6; ny++) {
        if (nx * ny < 2 || nx * ny > 12 || w / nx < 3.6 || h / ny < 3.6 || !clear(w, h, nx, ny)) continue;
        if ((i === bad) === !okf(w, h, nx, ny)) opts.push([nx, ny]);
      }
      if (!opts.length) again();
      const p = r.pick(opts);
      rooms.push({ w: w, h: h, nx: p[0], ny: p[1], id: m12L[i] });
    }
    const d = dw(680, 440, 'Reflected ceiling plans of six rooms (not to scale)');
    rooms.forEach(function (R, i) {
      const cx = 24 + (i % 3) * 220, cy = 24 + Math.floor(i / 3) * 214;
      d.shapes.push(sRect('room-' + R.id, cx, cy, R.w * 5, R.h * 5, { weight: 3 }));
      for (let a = 0; a < R.nx; a++) for (let b = 0; b < R.ny; b++) d.shapes.push(sCircle(null, cx + (a + 0.5) * R.w * 5 / R.nx, cy + (b + 0.5) * R.h * 5 / R.ny, 6, { fill: 'white', weight: 2 }));
      d.shapes.push(sText(cx, cy + R.h * 5 + 18, R.id + ': ' + R.w + '′ × ' + R.h + '′', {}));
    });
    const ans = rooms[bad];
    return hot({
      prompt: 'The reflected ceiling plans show six rooms of the ' + bn + ' (an invented building), each with a uniform grid of sprinklers (the circles) and its length and width. For this problem a head may be spaced no more than ' + S + ' ft from its neighbors in either direction and may cover no more than ' + C + ' ft² of floor. One room has a grid that breaks one of the limits. Click that room.',
      drawing: d, answer: ['room-' + ans.id],
      hints: ['For each room divide the length and the width by the number of heads along each side to find the spacings.', 'Multiply the two spacings for the coverage of one head and compare with ' + C + ' ft² and the spacing limit of ' + S + ' ft.'],
      why: rooms.map(function (R) { return R.id + ' (' + R.w + ' × ' + R.h + ' ft, ' + R.nx + ' by ' + R.ny + ' heads): spacings ' + fx(R.w / R.nx, 1) + ' ft and ' + fx(R.h / R.ny, 1) + ' ft, coverage ' + fx(R.w / R.nx * R.h / R.ny, 1) + ' ft²'; }).join('; ') + '. Only room ' + ans.id + ' exceeds a limit, so it is the room to click.',
      meta: { kind: kind, S: S, C: C, rooms: rooms.map(function (R) { return { id: R.id, w: R.w, h: R.h, nx: R.nx, ny: R.ny }; }) },
    });
  }
  const k = r.int(0, m12Fire.length - 1), F = m12Fire[k];
  return mc(r, { prompt: F.s + ' Which sprinkler system type best fits this space?', right: F.right, wrong: F.wrong,
    hints: ['Think about what is in the pipes before a fire and what must happen for water to flow.', 'Match the hazard (freezing, accidental discharge, fast fire spread or an ordinary heated building) to the system built for it.'], why: F.why, meta: { kind: kind, scenario: k } });
};

// ---------- C12-07 Electrical systems ----------
G['C12-07'] = function (r) {
  const kind = m12Kind(r, ['current', 'vdrop', 'circuits', 'demand-table', 'elec-mc', 'elec-mc']);
  const bn = r.pick(m12Bld);
  const S3 = Math.sqrt(3);
  if (kind === 'current') {
    const three = r.rand() < 0.6, V = three ? r.pick([208, 480]) : r.pick([120, 208, 240, 277]), pf = r.step(0.8, 0.95, 0.05);
    const motor = r.rand() < 0.5;
    let P, txt;
    if (motor) {
      const hp = r.pick([5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), eta = r.step(0.85, 0.95, 0.01);
      P = hp * 0.746 / eta;
      txt = 'A motor in the ' + bn + ' (an invented building) delivers ' + fx(hp, 1) + ' hp at its shaft with an efficiency of ' + fx(eta, 2) + ' (1 hp = 0.746 kW)';
      var meta = { kind: kind, three: three, V: V, pf: pf, hp: hp, eta: eta };
    } else {
      P = three ? r.step(12, 150, 3) : r.step(2, 14, 0.5);
      txt = 'A load in the ' + bn + ' (an invented building) draws ' + fx(P, 1) + ' kW';
      var meta = { kind: kind, three: three, V: V, pf: pf, kw: P };
    }
    const I = three ? P * 1000 / (S3 * V * pf) : P * 1000 / (V * pf);
    return m12Num({
      prompt: txt + ' from a ' + (three ? 'three-phase supply at ' + V + ' V line to line' : 'single-phase supply at ' + V + ' V') + ' at a power factor of ' + fx(pf, 2) + '. Using $I = P/(' + (three ? '\\sqrt{3}\\,V\\,pf' : 'V\\,pf') + ')$ with $P$ the electrical input in watts, find the line current in amperes, ' + m12Rnd(1, 'A') + '.',
      v: I, d: 1, unit: 'A',
      hints: [motor ? 'Convert the shaft power to an electrical input in kW: divide by the efficiency after converting horsepower.' : 'Convert the load from kW to watts.', three ? 'For three phase divide by $\\sqrt{3}$ times the line voltage times the power factor.' : 'For single phase divide by the voltage times the power factor.'],
      why: (motor ? 'The input is $' + fx(meta.hp, 1) + ' \\times 0.746/' + fx(meta.eta, 2) + ' = ' + fx(P, 2) + '$ kW. ' : '') + '$I = ' + tnum(P * 1000, 0) + '/(' + (three ? '\\sqrt{3} \\times ' : '') + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 2) + '$ A, which is ' + fx(I, 1) + ' A.' + (three ? ' Leaving out $\\sqrt{3}$ would give ' + fx(P * 1000 / (V * pf), 1) + ' A, about 73% too much.' : ''),
      meta: meta,
    });
  }
  if (kind === 'vdrop') {
    const three = r.rand() < 0.6, V = three ? r.pick([208, 480]) : r.pick([120, 208, 240]), pf = r.step(0.85, 0.95, 0.05);
    const P = three ? r.step(20, 120, 5) : r.step(3, 12, 0.5), L = r.step(80, 400, 20), R = r.pick([0.12, 0.2, 0.31, 0.49, 0.78]);
    const I = three ? P * 1000 / (S3 * V * pf) : P * 1000 / (V * pf), vd = (three ? S3 : 2) * I * R * L / 1000, p = vd / V * 100;
    if (p < 0.8 || p > 6) again();
    return m12Num({
      prompt: 'A feeder in the ' + bn + ' (an invented building) serves a load of ' + fx(P, 1) + ' kW at ' + V + ' V ' + (three ? 'three-phase' : 'single-phase') + ' and a power factor of ' + fx(pf, 2) + '. The conductors have a resistance of ' + fx(R, 2) + ' ohm per 1,000 ft and the feeder is ' + L + ' ft long one way. Use $I = P/(' + (three ? '\\sqrt{3}\\,V\\,pf' : 'V\\,pf') + ')$ and a voltage drop of $' + (three ? '\\sqrt{3}' : '2') + '\\,I R L/1000$. Find the voltage drop as a percent of ' + V + ' V, ' + m12Rnd(2, '%') + '.',
      v: p, d: 2, rel: 0.003, unit: '%',
      hints: ['Find the line current first, from the power, the voltage and the power factor.', 'Then the drop in volts is the factor ' + (three ? '$\\sqrt{3}$' : '2') + ' times $I R L/1000$; divide by the voltage and multiply by 100.'],
      why: '$I = ' + tnum(P * 1000, 0) + '/(' + (three ? '\\sqrt{3} \\times ' : '') + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 2) + '$ A. The drop is $' + (three ? '\\sqrt{3}' : '2') + ' \\times ' + fx(I, 2) + ' \\times ' + fx(R, 2) + ' \\times ' + L + '/1000 = ' + fx(vd, 2) + '$ V, which is $' + fx(vd, 2) + '/' + V + ' = ' + tpct(vd / V, 2) + '$ of the voltage.',
      meta: { kind: kind, three: three, V: V, pf: pf, kw: P, L: L, R: R },
    });
  }
  if (kind === 'circuits') {
    const A = r.step(2000, 12000, 500), w = r.pick([1.0, 1.2, 1.5]), nr = r.step(20, 90, 5), V = 120, Ib = r.pick([15, 20]), lim = r.pick([0.8, 0.8, 0.75]);
    const tot = A * w + nr * 180, per = V * Ib * lim, n = tot / per;
    if (Math.abs(n - Math.round(n)) < 0.05 || n > 40) again();
    return m12Cnt({
      prompt: 'A wing of the ' + bn + ' (an invented building) has ' + tnum(A, 0) + ' ft² of floor with a lighting and general load of ' + fx(w, 1) + ' VA per ft², plus ' + nr + ' receptacle outlets counted at 180 VA each. The loads are served by ' + V + ' V, ' + Ib + ' A branch circuits, and for this problem each circuit may carry no more than ' + pct(lim, 0) + ' of its rating. Find the number of branch circuits needed, rounded up to a whole number.',
      v: m12Ceil(n), unit: 'circuits',
      hints: ['Add the area load and the receptacle load in VA.', 'A circuit may carry the voltage times the breaker rating times the loading limit; divide and round up.'],
      why: 'The load is $' + fx(w, 1) + ' \\times ' + tnum(A, 0) + ' + ' + nr + ' \\times 180 = ' + tnum(tot, 0) + '$ VA. Each circuit carries $' + V + ' \\times ' + Ib + ' \\times ' + fx(lim, 2) + ' = ' + tnum(per, 0) + '$ VA. The ratio is $' + fx(n, 2) + '$, so ' + m12Ceil(n) + ' circuits are needed. Rounding down would leave some circuits overloaded.',
      meta: { kind: kind, A: A, w: w, nr: nr, V: V, Ib: Ib, lim: lim },
    });
  }
  if (kind === 'demand-table') {
    const V = r.pick([208, 480]);
    const nm = r.shuffle([['Lighting', 1.0], ['Receptacles', 0.5], ['HVAC', 1.0], ['Elevator', 0.75], ['Kitchen equipment', 0.65], ['Fire pump', 1.0]]).slice(0, 4);
    const rows = [], data = [];
    let tot = 0;
    nm.forEach(function (x) { const c = r.step(6, 60, 3), dm = m12R(c * x[1], 1); tot += dm; data.push({ n: x[0], c: c, f: x[1], d: dm }); });
    tot = m12R(tot, 1);
    const I = tot * 1000 / (S3 * V);
    data.forEach(function (w) { rows.push([w.n, fx(w.c, 1), fx(w.f, 2), { v: w.d, tol: 0.06 }]); });
    rows.push(['Total demand (kVA, sum of the rounded values)', '', '', { v: tot, tol: 0.1 }]);
    rows.push(['Service current at ' + V + ' V three-phase (A)', '', '', { v: m12R(I, 1), tol: 0.2 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the connected loads below. For this problem the demand of each load is its connected load times the demand factor in the table. Fill in the demand of each load, the total, and the service current for a ' + V + ' V three-phase service using $I = \\text{kVA} \\times 1000/(\\sqrt{3}\\,V)$ from the rounded total. Round each demand to the nearest 0.1 kVA and the current to the nearest 0.1 A.',
      header: ['Load', 'Connected (kVA)', 'Demand factor', 'Demand (kVA)'], rows: rows,
      hints: ['Multiply each connected load by its demand factor.', 'Add the demands, then divide the total in volt-amperes by $\\sqrt{3}$ times the voltage.'],
      why: data.map(function (w) { return w.n + ': $' + fx(w.c, 1) + ' \\times ' + fx(w.f, 2) + ' = ' + fx(w.d, 1) + '$ kVA'; }).join('; ') + '. The total is ' + fx(tot, 1) + ' kVA, and $I = ' + tnum(tot * 1000, 0) + '/(\\sqrt{3} \\times ' + V + ') = ' + fx(I, 1) + '$ A. The connected total would be ' + fx(data.reduce(function (s, w) { return s + w.c; }, 0), 1) + ' kVA, which would oversize the service.',
      meta: { kind: kind, V: V, rows: data.map(function (w) { return { c: w.c, f: w.f }; }) },
    });
  }
  // elec-mc
  const V = r.pick([208, 480]), P = r.step(24, 150, 6), pf = r.step(0.8, 0.95, 0.05);
  const I = P * 1000 / (S3 * V * pf), e1 = P * 1000 / (V * pf), e2 = P * 1000 / (S3 * V), e3 = P * 1000 * pf / (S3 * V);
  return m12Mc(r, {
    prompt: 'A three-phase, ' + V + ' V (line to line) panel in the ' + bn + ' (an invented building) serves a load of ' + P + ' kW at a power factor of ' + fx(pf, 2) + '. What is the line current, to the nearest 0.1 A?',
    right: m12R(I, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' A'; },
    hints: ['Three-phase current involves $\\sqrt{3}$, the line voltage and the power factor.', 'Check that the power is in watts when the voltage is in volts.'],
    why: '$I = ' + tnum(P * 1000, 0) + '/(\\sqrt{3} \\times ' + V + ' \\times ' + fx(pf, 2) + ') = ' + fx(I, 1) + '$ A. ' + fx(e1, 1) + ' A forgets $\\sqrt{3}$ and treats the load as single phase; ' + fx(e2, 1) + ' A leaves out the power factor; ' + fx(e3, 1) + ' A multiplies by the power factor instead of dividing by it.',
    meta: { kind: kind, V: V, kw: P, pf: pf },
  });
};

// ---------- C12-08 Renewable energy ----------
G['C12-08'] = function (r) {
  const kind = m12Kind(r, ['array-size', 'modules', 'roof', 'output', 'battery', 'compare-table', 'compare-table', 'pv-mc', 'pv-mc']);
  const bn = r.pick(m12Bld);
  const E = r.step(40000, 400000, 10000), PSH = r.step(3.8, 5.8, 0.1), der = r.step(0.74, 0.86, 0.01);
  const kw = E / (PSH * 365 * der);
  const site = 'at a site with ' + fx(PSH, 1) + ' peak sun hours per day and a system derate of ' + fx(der, 2);
  if (kind === 'array-size') {
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh of electricity a year, and the owner wants a rooftop photovoltaic array to supply all of it ' + site + '. Using $P_{DC} = E/(PSH \\times 365 \\times d)$, find the array size in kW (DC), ' + m12Rnd(1, 'kW') + '.',
      v: kw, d: 1, unit: 'kW',
      hints: ['Annual energy equals the array size times the peak sun hours, the days in a year and the derate.', 'Solve for the array size by dividing the energy by those three factors.'],
      why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + tnum(E, 0) + '/' + tnum(PSH * 365 * der, 1) + ' = ' + fx(kw, 2) + '$ kW. Leaving out the derate would give ' + fx(E / (PSH * 365), 1) + ' kW, an array about ' + Math.round((1 - der) * 100) + '% too small.',
      meta: { kind: kind, E: E, PSH: PSH, d: der },
    });
  }
  if (kind === 'modules' || kind === 'roof') {
    const Wm = r.pick([380, 400, 420, 440]), am = r.pick([20.5, 21.5, 22.5]), mult = r.pick([1.0, 1.0, 1.6]);
    const Nx = kw * 1000 / Wm, N = m12Ceil(Nx);
    if (Math.abs(Nx - Math.round(Nx)) < 0.2) again();
    if (kind === 'modules') {
      return m12Cnt({
        prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a photovoltaic array to supply all of it ' + site + '. Each module is rated ' + Wm + ' W (DC). Using $P_{DC} = E/(PSH \\times 365 \\times d)$, find the number of modules, rounded up to a whole module.',
        v: N, unit: 'modules',
        hints: ['Find the array size in kW first.', 'Divide by the module rating in kW and round up.'],
        why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 2) + '$ kW. Each module is ' + fx(Wm / 1000, 3) + ' kW, so $' + fx(kw, 2) + '/' + fx(Wm / 1000, 3) + ' = ' + fx(Nx, 1) + '$, rounded up to ' + N + ' modules. Rounding down would leave the array short of the load.',
        meta: { kind: kind, E: E, PSH: PSH, d: der, Wm: Wm },
      });
    }
    const roof = N * am * mult;
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a rooftop photovoltaic array to supply all of it ' + site + '. Each module is rated ' + Wm + ' W (DC) and covers ' + fx(am, 1) + ' ft². ' + (mult > 1 ? 'The modules are mounted in tilted rows on a flat roof, so each module needs ' + fx(mult, 1) + ' times its own area of roof for row spacing.' : 'The modules lie flat on a sloped roof, so each module needs only its own area.') +
        ' Round the number of modules up to a whole module, then find the roof area needed, in ft², ' + m12Rnd(0) + '.',
      v: roof, d: 0, unit: 'ft²',
      hints: ['Find the array size, then the whole number of modules.', 'Multiply the modules by the roof area each one needs.'],
      why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 2) + '$ kW, so $' + fx(kw, 2) + '/' + fx(Wm / 1000, 3) + ' = ' + fx(Nx, 1) + '$ rounds up to ' + N + ' modules. The roof needed is $' + N + ' \\times ' + fx(am, 1) + ' \\times ' + fx(mult, 1) + ' = ' + tnum(roof, 1) + '$ ft², or ' + tnum(m12R(roof, 0), 0) + ' ft².',
      meta: { kind: kind, E: E, PSH: PSH, d: der, Wm: Wm, am: am, mult: mult },
    });
  }
  if (kind === 'output') {
    const n = r.step(60, 400, 10), Wm = r.pick([380, 400, 420, 440]), deg = r.pick([0, 0.005, 0.007]), yr = deg ? r.pick([10, 15, 20]) : 1;
    const out1 = n * Wm / 1000 * PSH * 365 * der, out = out1 * Math.pow(1 - deg, yr - 1);
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) has an array of ' + n + ' modules rated ' + Wm + ' W (DC) each, ' + site + '. ' + (deg ? 'The output falls by ' + pct(deg, 1) + ' a year, compounding, so that year $n$ gives $(1 - ' + fx(deg, 3) + ')^{n-1}$ of the first-year output. Find the energy the array produces in year ' + yr + ', in kWh, ' : 'Find the energy the array produces in the first year, in kWh, ') + m12Rnd(0, 'kWh') + '.',
      v: out, d: 0, rel: 0.0005, unit: 'kWh',
      hints: ['Find the array size in kW from the module count and rating.', 'Multiply by the peak sun hours, 365 and the derate' + (deg ? ', then apply the yearly decline for the years that have passed' : '') + '.'],
      why: 'The array is $' + n + ' \\times ' + fx(Wm / 1000, 3) + ' = ' + fx(n * Wm / 1000, 2) + '$ kW. First-year energy is $' + fx(n * Wm / 1000, 2) + ' \\times ' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ' = ' + tnum(out1, 0) + '$ kWh.' + (deg ? ' In year ' + yr + ' the output is $' + tnum(out1, 0) + ' \\times (1 - ' + fx(deg, 3) + ')^{' + (yr - 1) + '} = ' + tnum(out, 0) + '$ kWh.' : ''),
      meta: { kind: kind, n: n, Wm: Wm, PSH: PSH, d: der, deg: deg, yr: yr },
    });
  }
  if (kind === 'battery') {
    const pool = r.shuffle([['emergency lighting', 2.5], ['refrigeration', 4.0], ['server room', 3.5], ['elevator', 6.0], ['pumps', 3.0], ['communications', 1.5]]).slice(0, 3);
    const P = pool.reduce(function (s, x) { return s + x[1]; }, 0), t = r.pick([4, 6, 8, 12]), dod = r.pick([0.8, 0.9]), eta = r.pick([0.9, 0.92, 0.95]);
    const cap = P * t / (dod * eta);
    return m12Num({
      prompt: 'During an outage the ' + bn + ' (an invented building) must carry these critical loads for ' + t + ' hours: ' + pool.map(function (x) { return x[0] + ' ' + fx(x[1], 1) + ' kW'; }).join(', ') + '. The battery can be discharged to a depth of discharge of ' + fx(dod, 2) + ' and the round-trip battery and inverter efficiency is ' + fx(eta, 2) + '. Using $E_{rated} = P\\,t/(DoD \\times \\eta)$, find the rated battery capacity in kWh, ' + m12Rnd(1, 'kWh') + '.',
      v: cap, d: 1, unit: 'kWh',
      hints: ['Add the loads to get the power, and multiply by the hours for the energy the load uses.', 'Divide by the depth of discharge and the efficiency: the battery must hold more than the load uses.'],
      why: 'The load is $' + pool.map(function (x) { return fx(x[1], 1); }).join(' + ') + ' = ' + fx(P, 1) + '$ kW, so it uses $' + fx(P, 1) + ' \\times ' + t + ' = ' + fx(P * t, 1) + '$ kWh. The rated capacity is $' + fx(P * t, 1) + '/(' + fx(dod, 2) + ' \\times ' + fx(eta, 2) + ') = ' + fx(cap, 2) + '$ kWh, or ' + fx(cap, 1) + ' kWh. Using the load energy alone would undersize the battery.',
      meta: { kind: kind, P: P, t: t, dod: dod, eta: eta },
    });
  }
  if (kind === 'compare-table') {
    const use = r.step(60000, 300000, 10000);
    const A = { n: 'South roof', kw: r.step(20, 90, 5), psh: r.step(4.2, 5.6, 0.1), d: r.step(0.78, 0.86, 0.01) };
    const B = { n: 'East-west roof', kw: r.step(20, 90, 5), psh: r.step(3.6, 4.8, 0.1), d: r.step(0.74, 0.84, 0.01) };
    [A, B].forEach(function (a) { a.e = m12R(a.kw * a.psh * 365 * a.d, 0); a.s = m12R(a.e / use * 100, 1); });
    const te = A.e + B.e, ts = m12R(te / use * 100, 1);
    if (ts > 100) again();
    const row = function (a) { return [a.n, fx(a.kw, 0), fx(a.psh, 1), fx(a.d, 2), { v: a.e, tol: 1 }, { v: a.s, tol: 0.06 }]; };
    return tb({
      prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(use, 0) + ' kWh a year and is studying two arrays. Fill in the annual energy of each, $E = P_{DC} \\times PSH \\times 365 \\times d$, rounded to the nearest whole kWh, and each share of the building\'s use, computed from the rounded energy and rounded to the nearest 0.1%. For the last row add the two rounded energies.',
      header: ['Array', 'DC size (kW)', 'Peak sun hours', 'Derate', 'Energy (kWh)', 'Share of use (%)'], rows: [row(A), row(B), ['Both arrays', '', '', '', { v: te, tol: 2 }, { v: ts, tol: 0.06 }]],
      hints: ['For each array multiply the size, the peak sun hours, 365 and the derate.', 'Divide each rounded energy by the building use and multiply by 100.'],
      why: [A, B].map(function (a) { return a.n + ': $' + fx(a.kw, 0) + ' \\times ' + fx(a.psh, 1) + ' \\times 365 \\times ' + fx(a.d, 2) + ' = ' + tnum(a.kw * a.psh * 365 * a.d, 0) + '$ kWh, which is ' + pct(a.e / use, 1) + ' of the use'; }).join('; ') + '. Together they give ' + fmtc(te, 0) + ' kWh, or ' + pct(te / use, 1) + ' of the use, so the rest still comes from the grid.',
      meta: { kind: kind, use: use, arrays: [A, B].map(function (a) { return { kw: a.kw, psh: a.psh, d: a.d }; }) },
    });
  }
  // pv-mc
  const DH = r.pick([10, 11, 12]);
  const e1 = E / (PSH * 365), e2 = E * der / (PSH * 365), e3 = E / (DH * 365 * der);
  return m12Mc(r, {
    prompt: 'The ' + bn + ' (an invented building) uses ' + tnum(E, 0) + ' kWh a year and the owner wants a photovoltaic array to supply all of it ' + site + '. The sun is up about ' + DH + ' hours a day. What DC array size is needed, to the nearest 0.1 kW?',
    right: m12R(kw, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' kW'; },
    hints: ['Annual energy is array size times peak sun hours times 365 times the derate; solve for the size.', 'Peak sun hours are not the hours of daylight, and the derate reduces output.'],
    why: '$P_{DC} = ' + tnum(E, 0) + '/(' + fx(PSH, 1) + ' \\times 365 \\times ' + fx(der, 2) + ') = ' + fx(kw, 1) + '$ kW. ' + fx(e1, 1) + ' kW leaves out the derate and so undersizes the array; ' + fx(e2, 1) + ' kW multiplies by the derate instead of dividing; ' + fx(e3, 1) + ' kW uses the hours of daylight in place of peak sun hours, which overstates the sun the array receives.',
    meta: { kind: kind, E: E, PSH: PSH, d: der, DH: DH },
  });
};

// ---------- C12-09 Lighting ----------
// section through a room: ceiling height H, pendant drop dp, work plane wp (ft)
function m12SecFig(H, dp, wp) {
  const d = dw(560, 320, 'Section through the room (not to scale)');
  const fy = 280, s = 210 / H, cy = fy - H * s, ly = cy + dp * s, wy = fy - wp * s;
  d.shapes.push(sLine(110, fy, 450, fy, { weight: 4 })); d.shapes.push(sLine(110, cy, 450, cy, { weight: 3 }));
  d.shapes.push(sLine(110, cy, 110, fy, { weight: 3 })); d.shapes.push(sLine(450, cy, 450, fy, { weight: 3 }));
  d.shapes.push(sRect(null, 250, ly, 60, 10, { fill: 'white', weight: 2 }));
  if (dp > 0) d.shapes.push(sLine(280, cy, 280, ly, { weight: 1 }));
  d.shapes.push(sLine(110, wy, 450, wy, { weight: 1, dash: true }));
  d.shapes.push(sText(330, wy + 14, 'work plane', {}));
  d.shapes.push(sText(318, ly + 6, 'luminaire', {}));
  d.shapes.push(sDim(70, cy, 70, fy, ftin(H), 0));
  d.shapes.push(sDim(150, wy, 150, fy, ftin(wp), 0));
  if (dp > 0) d.shapes.push(sDim(222, cy, 222, ly, ftin(dp), 0));
  return d;
}
function m12Cu(tab, rcr) { return m12Interp(tab, rcr); }

// a plan with luminaires (X, Y types) and lettered points; sizes in feet, scale s units per foot
function m12PointFig(W, D, lums, pts) {
  const s = Math.min(540 / W, 330 / D), ox = 50, oy = 28;
  const d = dw(640, 420, 'Plan of a room with luminaires (X, Y) and points A to E (grid lines every 4 ft)');
  d.shapes.push(sRect(null, ox, oy, W * s, D * s, { weight: 3 }));
  for (let x = 4; x < W; x += 4) d.shapes.push(sLine(ox + x * s, oy, ox + x * s, oy + D * s, { weight: 1, dash: true }));
  for (let y = 4; y < D; y += 4) d.shapes.push(sLine(ox, oy + y * s, ox + W * s, oy + y * s, { weight: 1, dash: true }));
  for (let x = 0; x <= W; x += 4) d.shapes.push(sText(ox + x * s, oy + D * s + 16, x + '′', { anchor: 'middle' }));
  for (let y = 0; y <= D; y += 4) d.shapes.push(sText(ox - 8, oy + y * s, y + '′', { anchor: 'end' }));
  lums.forEach(function (l) { d.shapes.push(sCircle(null, ox + l.x * s, oy + l.y * s, 9, { fill: 'white', weight: 2 })); d.shapes.push(sText(ox + l.x * s, oy + l.y * s, l.t, { anchor: 'middle', size: 12 })); });
  pts.forEach(function (p) { d.shapes.push(sCircle('pt-' + p.id, ox + p.x * s, oy + p.y * s, 11, { weight: 2, label: p.id })); });
  d.shapes.push(sNorth(ox + W * s + 30, oy + 20, 14));
  return d;
}

G['C12-09'] = function (r) {
  const kind = m12Kind(r, ['rcr', 'lumen-N', 'lumen-E', 'point-E', 'lpd', 'point-hot', 'point-hot', 'lumen-mc', 'point-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'rcr') {
    const L = r.step(20, 60, 2), W = r.step(14, 36, 2), H = r.pick([9, 10, 12, 14]), dp = r.pick([0, 0, 1, 2]), wp = r.pick([2.5, 2.5, 3]);
    const h = H - dp - wp, rcr = 5 * h * (L + W) / (L * W);
    return m12Num({
      prompt: 'A room in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft with a ' + H + ' ft ceiling. The luminaires ' + (dp ? 'hang ' + dp + ' ft below the ceiling' : 'are recessed in the ceiling') + ' and the work plane is ' + fx(wp, 1) + ' ft above the floor. The section shows these heights.' + fig(m12SecFig(H, dp, wp)) +
        'Using $RCR = 5h(L + W)/(LW)$ with $h$ the height of the luminaires above the work plane, find the room cavity ratio, ' + m12Rnd(2) + '.',
      v: rcr, d: 2, unit: '',
      hints: ['The cavity height $h$ runs from the work plane up to the luminaires, not from the floor.', 'Substitute $h$, $L$ and $W$ into the formula.'],
      why: 'The luminaires are ' + (H - dp) + ' ft above the floor and the work plane is ' + fx(wp, 1) + ' ft, so $h = ' + (H - dp) + ' - ' + fx(wp, 1) + ' = ' + fx(h, 1) + '$ ft. Then $RCR = 5 \\times ' + fx(h, 1) + ' \\times (' + L + ' + ' + W + ')/(' + L + ' \\times ' + W + ') = ' + fx(rcr, 3) + '$, or ' + fx(rcr, 2) + '. Measuring $h$ from the floor would give ' + fx(5 * (H - dp) * (L + W) / (L * W), 2) + '.',
      meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp },
    });
  }
  const L = r.step(24, 60, 2), W = r.step(16, 36, 2), H = r.pick([9, 10, 12]), dp = r.pick([0, 1]), wp = 2.5, h = H - dp - wp, rcr = 5 * h * (L + W) / (L * W);
  const cu2 = r.step(0.62, 0.76, 0.01), cu3 = roundTo(cu2 - r.step(0.04, 0.07, 0.01), 2), cu4 = roundTo(cu3 - r.step(0.04, 0.07, 0.01), 2);
  const tab = [[2, cu2], [3, cu3], [4, cu4]];
  const Phi = r.pick([3000, 3600, 4200, 4800, 5400]), llf = r.step(0.7, 0.88, 0.02), Et = r.pick([30, 40, 50, 60]), A = L * W;
  if (kind === 'lumen-N' || kind === 'lumen-mc') {
    if (rcr < 2.1 || rcr > 3.9) again();
    const nOf = function (x) { return Et * A / (Phi * m12Cu(tab, x) * llf); };
    const Nx = nOf(rcr), N = m12Ceil(Nx);
    if (N !== m12Ceil(nOf(m12R(rcr, 2))) || N !== m12Ceil(nOf(m12R(rcr, 1))) || Math.abs(Nx - Math.round(Nx)) < 0.05 || N > 60) again();
    const cu = m12Cu(tab, rcr);
    const intro = 'A ' + L + ' ft by ' + W + ' ft room in the ' + bn + ' (an invented building) has a ' + H + ' ft ceiling and ' + (dp ? 'pendant luminaires hung ' + dp + ' ft below it' : 'recessed luminaires') + ', and the work plane is 2.5 ft above the floor. The goal is an average maintained illuminance of ' + Et + ' fc. Each luminaire gives ' + tnum(Phi, 0) + ' lumens and the light loss factor is ' + fx(llf, 2) + '. The coefficient of utilization is ' + tab.map(function (p) { return fx(p[1], 2) + ' at $RCR = ' + p[0] + '$'; }).join(', ') + ', interpolated linearly between those values. Use $RCR = 5h(L + W)/(LW)$ and $N = EA/(\\Phi \\cdot CU \\cdot LLF)$.';
    const whyN = 'The cavity height is $h = ' + (H - dp) + ' - 2.5 = ' + fx(h, 1) + '$ ft, so $RCR = ' + fx(rcr, 2) + '$. Interpolating between the tabulated values gives $CU = ' + fx(cu, 3) + '$. Then $N = ' + Et + ' \\times ' + tnum(A, 0) + '/(' + tnum(Phi, 0) + ' \\times ' + fx(cu, 3) + ' \\times ' + fx(llf, 2) + ') = ' + fx(Nx, 2) + '$, rounded up to ' + N + ' luminaires.';
    if (kind === 'lumen-N') {
      return m12Cnt({
        prompt: intro + ' Find the number of luminaires, rounded up to a whole number of luminaires.',
        v: N, unit: 'luminaires',
        hints: ['Find the room cavity ratio first, then interpolate the CU from the table.', 'Put $E$, $A$, $\\Phi$, $CU$ and $LLF$ into the lumen method and round up.'],
        why: whyN + ' Rounding down would leave the room below ' + Et + ' fc.',
        meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp, tab: tab, Phi: Phi, llf: llf, E: Et },
      });
    }
    const e1 = m12Ceil(Et * A / (Phi * cu)), e2 = m12Ceil(Et * A / (Phi * llf)), e3 = Math.floor(Nx);
    return m12Mc(r, {
      prompt: intro + ' How many luminaires does the lumen method call for? Round up to a whole number of luminaires.',
      right: N, wrong: [e1, e2, e3], fmt: function (v) { return v + ' luminaires'; },
      hints: ['Interpolate the CU from the room cavity ratio before using the formula.', 'Use every factor in the denominator, and round up.'],
      why: whyN + ' ' + e1 + ' luminaires leaves out the light loss factor; ' + e2 + ' leaves out the coefficient of utilization; ' + e3 + ' rounds down, which falls short of the target.',
      meta: { kind: kind, L: L, W: W, H: H, dp: dp, wp: wp, tab: tab, Phi: Phi, llf: llf, E: Et },
    });
  }
  if (kind === 'lumen-E') {
    const cu = r.step(0.55, 0.75, 0.01), Nx = Et * A / (Phi * cu * llf), rows = r.int(2, 6), cols = m12Ceil(Nx / rows), n = rows * cols;
    if (n > 60 || n < 6) again();
    const E = n * Phi * cu * llf / A;
    return m12Num({
      prompt: 'The ' + bn + ' (an invented building) has a ' + L + ' ft by ' + W + ' ft room lit by ' + n + ' luminaires in ' + rows + ' rows of ' + cols + ', each giving ' + tnum(Phi, 0) + ' lumens. The coefficient of utilization is ' + fx(cu, 2) + ' and the light loss factor is ' + fx(llf, 2) + '. Using $E = N\\,\\Phi\\,CU\\,LLF/A$, find the average maintained illuminance, in footcandles, ' + m12Rnd(1, 'fc') + '.',
      v: E, d: 1, unit: 'fc',
      hints: ['Find the number of luminaires from the rows and the columns.', 'The lumens that reach the work plane are the total lumens times CU times LLF; divide by the area.'],
      why: 'The total is $' + rows + ' \\times ' + cols + ' = ' + n + '$ luminaires and the area is $' + L + ' \\times ' + W + ' = ' + tnum(A, 0) + '$ ft². $E = ' + n + ' \\times ' + tnum(Phi, 0) + ' \\times ' + fx(cu, 2) + ' \\times ' + fx(llf, 2) + '/' + tnum(A, 0) + ' = ' + fx(E, 2) + '$ fc, which is ' + fx(E, 1) + ' fc.',
      meta: { kind: kind, L: L, W: W, rows: rows, cols: cols, Phi: Phi, cu: cu, llf: llf },
    });
  }
  if (kind === 'point-E' || kind === 'point-mc') {
    const hh = r.step(6, 12, 1), I = r.step(600, 3000, 100), x1 = r.step(2, 10, 1), two = kind === 'point-E' && r.rand() < 0.5, I2 = r.step(600, 3000, 100), x2 = r.step(2, 12, 1);
    const E1 = I * hh / Math.pow(Math.hypot(hh, x1), 3), E2 = I2 * hh / Math.pow(Math.hypot(hh, x2), 3), d1 = Math.hypot(hh, x1);
    if (kind === 'point-E') {
      const E = E1 + (two ? E2 : 0);
      return m12Num({
        prompt: 'A luminaire in the ' + bn + ' (an invented building) hangs ' + hh + ' ft above a work surface and gives ' + tnum(I, 0) + ' cd toward a point on the surface ' + x1 + ' ft to the side of the spot directly below it' + (two ? '. A second luminaire at the same height gives ' + tnum(I2, 0) + ' cd toward the same point and is ' + x2 + ' ft to the side of the spot below it' : '') + '. Using $E = I\\cos\\theta/d^2$ on a horizontal surface, with $\\theta$ the angle between the vertical and the ray to the point and $d$ the distance from the luminaire to the point, find the illuminance at the point' + (two ? ' from both luminaires' : '') + ', in fc, ' + m12Rnd(1, 'fc') + '.',
        v: E, d: 1, unit: 'fc',
        hints: ['Find the distance $d$ from the luminaire to the point, and the cosine of the angle from the vertical: height over distance.', 'Compute $I\\cos\\theta/d^2$ for each luminaire' + (two ? ' and add the two' : '') + '.'],
        why: (two ? 'First luminaire: ' : '') + '$d = \\sqrt{' + hh + '^2 + ' + x1 + '^2} = ' + fx(d1, 2) + '$ ft and $\\cos\\theta = ' + hh + '/' + fx(d1, 2) + ' = ' + fx(hh / d1, 3) + '$, so $E = ' + tnum(I, 0) + ' \\times ' + fx(hh / d1, 3) + '/' + fx(d1 * d1, 1) + ' = ' + fx(E1, 2) + '$ fc.' + (two ? ' Second luminaire: $d = ' + fx(Math.hypot(hh, x2), 2) + '$ ft and $E = ' + fx(E2, 2) + '$ fc; the two add to $' + fx(E, 2) + '$ fc.' : '') + ' The answer is ' + fx(E, 1) + ' fc.',
        meta: { kind: kind, h: hh, I: I, x1: x1, two: two, I2: I2, x2: x2 },
      });
    }
    const cs = hh / d1, right = I * cs / (d1 * d1), e1 = I / (d1 * d1), e2 = I * (x1 / d1) / (d1 * d1), e3 = I * cs / (hh * hh);
    return m12Mc(r, {
      prompt: 'A luminaire in the ' + bn + ' (an invented building) hangs ' + hh + ' ft above a work surface and gives ' + tnum(I, 0) + ' cd toward a point on the surface ' + x1 + ' ft to the side of the spot directly below it. What is the illuminance on the horizontal surface at that point, to the nearest 0.1 fc?',
      right: m12R(right, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' fc'; },
      hints: ['The illuminance on a horizontal surface is the intensity times the cosine of the angle from the vertical, over the square of the distance to the point.', 'The distance is the slant distance from the luminaire to the point, not the mounting height.'],
      why: '$d = \\sqrt{' + hh + '^2 + ' + x1 + '^2} = ' + fx(d1, 2) + '$ ft and $\\cos\\theta = ' + fx(cs, 3) + '$, so $E = ' + tnum(I, 0) + ' \\times ' + fx(cs, 3) + '/' + fx(d1 * d1, 1) + ' = ' + fx(right, 1) + '$ fc. ' + fx(e1, 1) + ' fc leaves out the cosine; ' + fx(e2, 1) + ' fc uses the sine of the angle in place of the cosine; ' + fx(e3, 1) + ' fc divides by the square of the mounting height instead of the slant distance.',
      meta: { kind: kind, h: hh, I: I, x1: x1 },
    });
  }
  if (kind === 'lpd') {
    const n = r.int(10, 80), Wl = r.pick([28, 32, 36, 40, 48]), al = r.step(0.7, 1.1, 0.05), Ar = r.step(1500, 6000, 100);
    const lpd = n * Wl / Ar;
    if (lpd < 0.4 || lpd > 1.5) again();
    if (r.rand() < 0.5) {
      return m12Num({
        prompt: 'The design for a ' + tnum(Ar, 0) + ' ft² floor of the ' + bn + ' (an invented building) has ' + n + ' luminaires of ' + Wl + ' W each. For this problem the lighting power density allowance is ' + fx(al, 2) + ' W/ft². Find the design\'s lighting power density, in W/ft², ' + m12Rnd(2, 'W/ft²') + '.',
        v: lpd, d: 2, unit: 'W/ft²',
        hints: ['Find the total connected watts first.', 'Divide by the floor area.'],
        why: 'The connected load is $' + n + ' \\times ' + Wl + ' = ' + tnum(n * Wl, 0) + '$ W, so $LPD = ' + tnum(n * Wl, 0) + '/' + tnum(Ar, 0) + ' = ' + fx(lpd, 3) + '$ W/ft², or ' + fx(lpd, 2) + ' W/ft². That is ' + (lpd <= al ? 'within' : 'over') + ' the allowance of ' + fx(al, 2) + ' W/ft².',
        meta: { kind: kind, mode: 'lpd', n: n, W: Wl, al: al, A: Ar },
      });
    }
    const mx = Math.floor(al * Ar / Wl + 1e-9);
    if (Math.abs(al * Ar / Wl - Math.round(al * Ar / Wl)) < 0.05) again();
    return m12Cnt({
      prompt: 'A ' + tnum(Ar, 0) + ' ft² floor of the ' + bn + ' (an invented building) will use luminaires of ' + Wl + ' W each. For this problem the lighting power density allowance is ' + fx(al, 2) + ' W/ft² of floor area. What is the greatest whole number of luminaires the design may use without exceeding the allowance?',
      v: mx, unit: 'luminaires',
      hints: ['The allowed connected load is the allowance times the floor area.', 'Divide by the watts per luminaire and round down: more luminaires would exceed the allowance.'],
      why: 'The allowed load is $' + fx(al, 2) + ' \\times ' + tnum(Ar, 0) + ' = ' + tnum(al * Ar, 0) + '$ W, and $' + tnum(al * Ar, 0) + '/' + Wl + ' = ' + fx(al * Ar / Wl, 2) + '$, so at most ' + mx + ' luminaires may be used. Rounding up would exceed the allowance.',
      meta: { kind: kind, mode: 'count', al: al, W: Wl, A: Ar },
    });
  }
  // point-hot
  const W2 = r.step(16, 24, 2), D2 = r.step(12, 18, 2), hh = r.step(7, 10, 1), IX = r.pick([900, 1200, 1500]), IY = IX / 2;
  const lums = [], used = {};
  const nl = r.int(3, 5);
  for (let i = 0; i < nl; i++) {
    const x = r.int(1, W2 / 2 - 1) * 2, y = r.int(1, D2 / 2 - 1) * 2, kk = x + ',' + y;
    if (used[kk]) again();
    used[kk] = 1; lums.push({ x: x, y: y, t: r.rand() < 0.5 ? 'X' : 'Y' });
  }
  if (!lums.some(function (l) { return l.t === 'X'; }) || !lums.some(function (l) { return l.t === 'Y'; })) again();
  const pts = [], pl = r.shuffle(['A', 'B', 'C', 'D', 'E']), s = Math.min(540 / W2, 330 / D2);
  for (let i = 0; i < 5; i++) {
    const x = r.int(1, W2 / 2 - 1) * 2, y = r.int(1, D2 / 2 - 1) * 2;
    if (pts.some(function (p) { return Math.hypot(p.x - x, p.y - y) * s < 30; }) || lums.some(function (l) { return Math.hypot(l.x - x, l.y - y) * s < 24; })) again();
    pts.push({ id: pl[i], x: x, y: y });
  }
  pts.forEach(function (p) { p.E = 0; lums.forEach(function (l) { const I = l.t === 'X' ? IX : IY, d = Math.hypot(hh, Math.hypot(l.x - p.x, l.y - p.y)); p.E += I * hh / (d * d * d); }); });
  const srt = pts.slice().sort(function (a, b) { return b.E - a.E; });
  if (srt[0].E < 1.07 * srt[1].E) again();
  const ord = pts.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  return hot({
    prompt: 'The plan shows a room in the ' + bn + ' (an invented building) with ' + nl + ' luminaires, marked X and Y, and five points A to E on the work plane. The grid lines are 4 ft apart and the luminaires are ' + hh + ' ft above the work plane. A type X luminaire gives ' + tnum(IX, 0) + ' cd and a type Y luminaire ' + tnum(IY, 0) + ' cd toward every point (take the intensity as the same in all directions toward the points). Using $E = I\\cos\\theta/d^2$ from every luminaire, click the point with the highest illuminance.',
    drawing: m12PointFig(W2, D2, lums, pts), answer: ['pt-' + srt[0].id],
    hints: ['For each point and each luminaire, find the horizontal distance from the plan and then the slant distance $d = \\sqrt{h^2 + x^2}$.', 'Each luminaire adds $I\\,h/d^3$ at a point (because $\\cos\\theta = h/d$); add the contributions at each point and compare.'],
    why: 'Each luminaire adds $I h/d^3$ at a point. The totals are ' + ord.map(function (p) { return p.id + ' ' + fx(p.E, 2) + ' fc'; }).join(', ') + '. The highest is point ' + srt[0].id + ', at ' + fx(srt[0].E, 2) + ' fc. The point nearest a luminaire is not always the brightest: two or three luminaires close to a point can add more than one directly above it.',
    meta: { kind: kind, W: W2, D: D2, h: hh, IX: IX, IY: IY, lums: lums, pts: pts.map(function (p) { return { id: p.id, x: p.x, y: p.y }; }) },
  });
};

// ---------- C12-10 Lighting controls and daylight integration ----------
// a classroom plan with luminaire rows parallel to the window wall (side: 'bottom', 'top', 'left' or 'right');
// rows: distances (ft) from the window wall to the row centerline
function m12DayFig(side, along, depth, dists) {
  const horiz = side === 'bottom' || side === 'top', RW = horiz ? along : depth, RH = horiz ? depth : along;
  const s = Math.min(480 / RW, 300 / RH), ox = 40, oy = 44, w = RW * s, h = RH * s, th = Math.max(2.4 * s, 20);
  const d = dw(680, 420, 'Classroom plan: luminaire rows and their distance from the window wall (not to scale)');
  d.shapes.push(sRect(null, ox, oy, w, h, { weight: 3 }));
  const wins = [0.12, 0.42, 0.72].map(function (f) { return [f, f + 0.16]; });
  wins.forEach(function (q) {
    if (side === 'bottom') d.shapes.push(sWindow(ox + q[0] * w, oy + h, ox + q[1] * w, oy + h));
    else if (side === 'top') d.shapes.push(sWindow(ox + q[0] * w, oy, ox + q[1] * w, oy));
    else if (side === 'left') d.shapes.push(sWindow(ox, oy + q[0] * h, ox, oy + q[1] * h));
    else d.shapes.push(sWindow(ox + w, oy + q[0] * h, ox + w, oy + q[1] * h));
  });
  dists.forEach(function (dd, i) {
    let x, y, rw, rh, lx, ly, anchor;
    if (side === 'bottom') { x = ox + 0.06 * w; rw = 0.88 * w; rh = th; y = oy + h - dd * s - th / 2; lx = ox + w + 10; ly = y + th / 2; anchor = 'start'; }
    else if (side === 'top') { x = ox + 0.06 * w; rw = 0.88 * w; rh = th; y = oy + dd * s - th / 2; lx = ox + w + 10; ly = y + th / 2; anchor = 'start'; }
    else if (side === 'left') { y = oy + 0.06 * h; rh = 0.88 * h; rw = th; x = ox + dd * s - th / 2; lx = x + th / 2; ly = oy - 14; anchor = 'middle'; }
    else { y = oy + 0.06 * h; rh = 0.88 * h; rw = th; x = ox + w - dd * s - th / 2; lx = x + th / 2; ly = oy - 14; anchor = 'middle'; }
    d.shapes.push(sRect('row-' + (i + 1), x, y, rw, rh, { weight: 2, fill: 'white' }));
    const nl = 5;
    for (let k = 0; k < nl; k++) {
      const f = (k + 0.5) / nl;
      if (horiz) d.shapes.push(sCircle(null, x + f * rw, y + rh / 2, 5, { weight: 2 }));
      else d.shapes.push(sCircle(null, x + rw / 2, y + f * rh, 5, { weight: 2 }));
    }
    d.shapes.push(sText(lx, ly, ftin(dd, true), { anchor: anchor }));
  });
  d.shapes.push(sText(ox + w / 2, oy + h + 30, 'Windows on the ' + side + ' wall', { anchor: 'middle' }));
  d.shapes.push(sNorth(640, 40, 14));
  return d;
}
// occupancy sensor plan: 3 by 2 work areas w by h ft, sensors [{x, y}] (ft from the plan's left top), radius R
function m12SensFig(w, h, sens, R) {
  const mxo = R - w / 2 + 6.5, myo = R - h / 2 + 6.5;
  const s = Math.min(660 / (3 * w + 2 * mxo), 420 / (2 * h + 2 * myo)), ox = mxo * s + 8, oy = myo * s + 8;
  const d = dw(680, 440, 'Open office plan with ceiling occupancy sensors (drawn to scale; dashed circles show each sensor\'s coverage)');
  for (let i = 0; i < 6; i++) {
    const cx = ox + (i % 3) * w * s, cy = oy + Math.floor(i / 3) * h * s;
    d.shapes.push(sRect('area-' + m12L[i], cx, cy, w * s, h * s, { weight: 2 }));
    d.shapes.push(sText(cx + 6, cy + 14, m12L[i] + ' (' + w + '′ × ' + h + '′)', {}));
  }
  sens.forEach(function (q) { d.shapes.push(sCircle(null, ox + q.x * s, oy + q.y * s, R * s, { dash: true, weight: 1 })); d.shapes.push(sCircle(null, ox + q.x * s, oy + q.y * s, 4, { fill: 'solid', weight: 1 })); });
  d.shapes.push(sNorth(640, 36, 14));
  return d;
}

G['C12-10'] = function (r) {
  const kind = m12Kind(r, ['combined', 'combined', 'payback', 'zone-table', 'hot-daylight', 'hot-sensor', 'payback-mc', 'wire-mc']);
  const bn = kind === 'hot-daylight' || kind === 'wire-mc' ? r.pick(m12Sch) : kind === 'hot-sensor' || kind === 'zone-table' ? r.pick(m12Off) : r.pick(m12Bld);
  if (kind === 'combined' || kind === 'payback' || kind === 'payback-mc') {
    const n = r.step(12, 60, 4), Wl = r.pick([28, 32, 36, 40, 46]), hrs = r.step(2400, 4000, 200), m = r.int(3, Math.max(3, Math.floor(n / 3))), sd = r.step(0.3, 0.6, 0.05), f = r.step(0.1, 0.3, 0.05);
    const E0 = n * Wl * hrs / 1000, E1 = E0 - m * Wl * hrs * sd / 1000, E2 = E1 * (1 - f), sv = E0 - E2;
    const base = 'The ' + bn + ' (an invented building) has ' + n + ' luminaires of ' + Wl + ' W that run ' + tnum(hrs, 0) + ' hours a year. The ' + m + ' luminaires in the window row will be dimmed by a daylight sensor that saves ' + pct(sd, 0) + ' of their energy, and occupancy sensors will then cut the energy of the whole room\'s remaining lighting by ' + pct(f, 0) + '.';
    const whyS = 'Without controls: $' + n + ' \\times ' + Wl + ' \\times ' + tnum(hrs, 0) + '/1000 = ' + tnum(E0, 1) + '$ kWh. Daylight dimming saves $' + m + ' \\times ' + Wl + ' \\times ' + tnum(hrs, 0) + ' \\times ' + fx(sd, 2) + '/1000 = ' + tnum(m * Wl * hrs * sd / 1000, 1) + '$ kWh, leaving $' + tnum(E1, 1) + '$ kWh. Occupancy sensing leaves $' + tnum(E1, 1) + ' \\times ' + fx(1 - f, 2) + ' = ' + tnum(E2, 1) + '$ kWh, so the controls save $' + tnum(sv, 1) + '$ kWh a year.';
    if (kind === 'combined') {
      return m12Num({
        prompt: base + ' Find the annual lighting energy the two controls save together, in kWh, ' + m12Rnd(0, 'kWh') + '.',
        v: sv, d: 0, rel: 0.002, unit: 'kWh',
        hints: ['Find the energy without controls first, then the energy after daylight dimming.', 'Apply the occupancy reduction to what is left after dimming, not to the original energy.'],
        why: whyS + ' Applying the occupancy percentage to the original energy would overstate the saving, because the two controls act one after the other.',
        meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f },
      });
    }
    const ns = r.pick([2, 3, 4, 6]), cs = r.step(120, 260, 20), cd = r.step(60, 140, 10), cc = r.step(500, 2000, 250), pr = r.step(0.1, 0.2, 0.01);
    const first = ns * cs + m * cd + cc, pb = first / (sv * pr);
    if (pb < 1 || pb > 20) again();
    const costTxt = ' The occupancy sensors cost ' + usd(cs, 0) + ' each (' + ns + ' needed), the dimming hardware costs ' + usd(cd, 0) + ' per dimmed luminaire, and commissioning costs ' + usd(cc, 0) + '. Electricity costs ' + usd(pr, 2) + ' per kWh.';
    if (kind === 'payback') {
      return m12Num({
        prompt: base + costTxt + ' Find the simple payback of the controls, in years, ' + m12Rnd(1, 'years') + '.',
        v: pb, d: 1, rel: 0.003, unit: 'years',
        hints: ['Find the annual energy saved by both controls, then its value in dollars.', 'Simple payback is the first cost divided by the annual savings.'],
        why: whyS + ' The savings are ' + fmtc(sv, 1) + ' kWh at ' + usd(pr, 2) + ' per kWh, or ' + usd(sv * pr, 0) + ' a year, and the first cost is ' + ns + ' sensors at ' + usd(cs, 0) + ' plus ' + m + ' dimming kits at ' + usd(cd, 0) + ' plus ' + usd(cc, 0) + ' for commissioning, or ' + usd(first, 0) + '. The payback is ' + usd(first, 0) + ' divided by ' + usd(sv * pr, 0) + ', or ' + fx(pb, 2) + ' years.',
        meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f, ns: ns, cs: cs, cd: cd, cc: cc, pr: pr },
      });
    }
    const e1 = first / (E0 * pr), e2 = (first - cc) / (sv * pr), e3 = first / ((m * Wl * hrs * sd / 1000 + E0 * f) * pr);
    return m12Mc(r, {
      prompt: base + costTxt + ' What is the simple payback, in years, to the nearest 0.1 year?',
      right: m12R(pb, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' years'; },
      hints: ['Payback compares the first cost with the dollars saved each year.', 'The savings are the energy saved by the controls times the price of energy.'],
      why: whyS + ' The first cost is ' + usd(first, 0) + ' and the savings are ' + usd(sv * pr, 0) + ' a year, so the payback is ' + fx(pb, 1) + ' years. ' + fx(e1, 1) + ' years divides by the cost of all the lighting energy instead of the energy saved; ' + fx(e2, 1) + ' years leaves the commissioning cost out of the first cost; ' + fx(e3, 1) + ' years applies the occupancy saving to the original energy instead of the energy left after dimming, which overstates the savings.',
      meta: { kind: kind, n: n, W: Wl, hrs: hrs, m: m, sd: sd, f: f, ns: ns, cs: cs, cd: cd, cc: cc, pr: pr },
    });
  }
  if (kind === 'zone-table') {
    const zs = r.shuffle([['Open office', 'daylight dimming', 0.35], ['Corridor', 'occupancy sensing', 0.25], ['Conference room', 'occupancy sensing', 0.4], ['Private office', 'vacancy sensing', 0.3], ['Lobby', 'none', 0]]).slice(0, 4);
    const data = zs.map(function (z) { const n = r.step(6, 40, 2), Wl = r.pick([28, 32, 36, 40]), hrs = r.step(2000, 4000, 250); const e = m12R(n * Wl * hrs / 1000, 0); return { z: z, n: n, W: Wl, hrs: hrs, e: e, sv: m12R(e * z[2], 0) }; });
    const te = data.reduce(function (s, x) { return s + x.e; }, 0), ts = data.reduce(function (s, x) { return s + x.sv; }, 0);
    const rows = data.map(function (x) { return [x.z[0] + ' (' + x.z[1] + ')', String(x.n), String(x.W), tnum(x.hrs, 0).replace(/\{,\}/g, ','), pct(x.z[2], 0), { v: x.e, tol: 0.6 }, { v: x.sv, tol: 0.6 }]; });
    rows.push(['Total', '', '', '', '', { v: te, tol: 1 }, { v: ts, tol: 1 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the lighting zones below. Fill in the annual energy of each zone without controls, $n \\times W \\times \\text{hours}/1000$, to the nearest whole kWh, and the energy the control saves, computed from the rounded energy times the saving share and rounded to the nearest whole kWh. Enter 0 where a zone has no control saving, and enter the totals as the sums of the rounded values.',
      header: ['Zone (control)', 'Luminaires', 'Watts each', 'Hours a year', 'Saving share', 'Energy without control (kWh)', 'Energy saved (kWh)'], rows: rows,
      hints: ['Multiply the luminaires, the watts and the hours, and divide by 1,000.', 'The saving is the rounded energy times the zone\'s saving share; the totals add the rounded entries.'],
      why: data.map(function (x) { return x.z[0] + ': $' + x.n + ' \\times ' + x.W + ' \\times ' + tnum(x.hrs, 0) + '/1000 = ' + tnum(x.n * x.W * x.hrs / 1000, 1) + '$, so ' + tnum(x.e, 0) + ' kWh, and the saving is $' + tnum(x.e, 0) + ' \\times ' + fx(x.z[2], 2) + ' = ' + tnum(x.e * x.z[2], 1) + '$, so ' + tnum(x.sv, 0) + ' kWh'; }).join('; ') + '. The totals are ' + tnum(te, 0) + ' kWh and ' + tnum(ts, 0) + ' kWh saved.',
      meta: { kind: kind, rows: data.map(function (x) { return { n: x.n, W: x.W, hrs: x.hrs, share: x.z[2] }; }) },
    });
  }
  if (kind === 'hot-daylight') {
    const side = r.pick(['bottom', 'top', 'left', 'right']), hw = r.pick([7, 8, 9]), primary = r.rand() < 0.5;
    const d1 = r.step(2.5, hw - 0.5, 0.5), sp = r.step(5.5, 8, 0.5), nr = r.int(4, 5);
    const dists = []; for (let i = 0; i < nr; i++) dists.push(d1 + i * sp);
    const inP = dists.map(function (x) { return x <= hw; }), inS = dists.map(function (x) { return x > hw && x <= 2 * hw; });
    if (inP.filter(Boolean).length !== 1 || inS.filter(Boolean).length !== 1) again();
    if (dists.some(function (x) { return Math.abs(x - hw) < 0.4 || Math.abs(x - 2 * hw) < 0.4; })) again();
    const along = r.step(24, 32, 2), depth = Math.max(r.step(26, 34, 2), dists[nr - 1] + 3);
    const ans = (primary ? inP : inS).indexOf(true) + 1;
    return hot({
      prompt: 'The plan shows the luminaire rows of a classroom in the ' + bn + ' (an invented building). Each row is labeled with the distance from the window wall to the row\'s centerline. The window head height is ' + hw + ' ft. For this problem the primary daylight zone extends from the window wall inward one head height, and the secondary zone from one to two head heights. Click the luminaire row that lies in the ' + (primary ? 'primary' : 'secondary') + ' daylight zone.',
      drawing: m12DayFig(side, along, depth, dists), answer: ['row-' + ans],
      hints: ['Find the depth of the primary zone and of the secondary zone from the head height.', 'Compare each row\'s distance with those depths; exactly one row falls in the zone asked for.'],
      why: 'The primary zone reaches ' + hw + ' ft from the window wall and the secondary zone reaches ' + 2 * hw + ' ft. The rows are ' + dists.map(function (x) { return ftin(x, true); }).join(', ') + ' from the window wall. The row at ' + ftin(dists[ans - 1], true) + ' is the one ' + (primary ? 'within ' + hw + ' ft' : 'between ' + hw + ' and ' + 2 * hw + ' ft') + ', so that row is the one to click.',
      meta: { kind: kind, side: side, hw: hw, primary: primary, dists: dists },
    });
  }
  if (kind === 'hot-sensor') {
    const w = r.step(16, 24, 2), h = r.step(14, 20, 2), c = Math.hypot(w / 2, h / 2), R = Math.ceil((c + 1.8) * 2) / 2;
    const bad = r.int(0, 5), sens = [];
    const mx = function (dx, dy) { let m = 0; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { m = Math.max(m, Math.hypot(w / 2 * q[0] - dx, h / 2 * q[1] - dy)); }); return m; };
    for (let i = 0; i < 6; i++) {
      const cx = (i % 3 + 0.5) * w, cy = (Math.floor(i / 3) + 0.5) * h;
      let dx, dy;
      if (i === bad) {
        const q = r.pick([[-1, -1], [1, -1], [-1, 1], [1, 1]]), ang = Math.atan2(q[1] * h, q[0] * w) + (r.rand() - 0.5) * 0.2, off = r.step(4, 6, 0.5);
        dx = off * Math.cos(ang); dy = off * Math.sin(ang);
        if (mx(dx, dy) < R + 1.0) again();
      } else {
        const ang = r.rand() * 2 * Math.PI, off = r.step(0, 0.5, 0.25);
        dx = off * Math.cos(ang); dy = off * Math.sin(ang);
        if (mx(dx, dy) > R - 0.7) again();
      }
      sens.push({ x: cx + dx, y: cy + dy, i: i });
    }
    return hot({
      prompt: 'The plan shows six work areas in the ' + bn + ' (an invented building), each ' + w + ' ft by ' + h + ' ft, and the ceiling occupancy sensor that serves each one. A sensor detects people within a circle of radius ' + fx(R, 1) + ' ft (the dashed circle). An area is fully covered only if all four of its corners lie inside its sensor\'s circle; otherwise someone sitting still near the far edge could be left in the dark when the lights time out. One area is not fully covered. Click that area.',
      drawing: m12SensFig(w, h, sens, R), answer: ['area-' + m12L[bad]],
      hints: ['The distance from a sensor to a corner is the square root of the sum of the squares of the offsets in the two directions.', 'Check the corner farthest from each sensor against the radius.'],
      why: 'A sensor at the center of an area has its corners ' + fx(c, 1) + ' ft away, inside the ' + fx(R, 1) + ' ft radius. Each area\'s sensor is within about half a foot of its center except in area ' + m12L[bad] + ', where the sensor is displaced about ' + fx(Math.hypot(sens[bad].x - (bad % 3 + 0.5) * w, sens[bad].y - (Math.floor(bad / 3) + 0.5) * h), 1) + ' ft, so the corner on the far side is more than ' + fx(R, 1) + ' ft away. Area ' + m12L[bad] + ' is the one that is not fully covered.',
      meta: { kind: kind, w: w, h: h, R: R, sens: sens.map(function (q) { return { x: q.x, y: q.y }; }) },
    });
  }
  // wire-mc
  return mc(r, {
    prompt: 'A classroom in the ' + bn + ' (an invented building) has four rows of luminaires parallel to a window wall that faces a clear sky. The owner wants daylight-responsive dimming. Which wiring and control layout fits?',
    right: 'Each row on its own circuit, with a photosensor that dims the rows nearest the window as daylight rises and the rows deep in the room left on the general circuit at full output',
    wrong: ['All four rows on one circuit with the photosensor over the back wall, because the back of the room is darkest',
      'Only the row farthest from the window on a dimming circuit, because that row has the longest run of wire',
      'Every row dimmed together to the same level by one photosensor on the window wall, because the sensor sees the daylight there'],
    hints: ['Daylight falls off quickly with distance from the window.', 'Dim only the luminaires that receive enough daylight to be dimmed, and let the others stay at full output.'],
    why: 'Daylight is strongest near the window and falls off quickly with distance, so the rows near the window can be dimmed while the rows deep in the room cannot; for that each row (or zone of rows) must be on its own circuit, controlled by a photosensor that sees the daylight in its zone. One circuit with the sensor over the back wall would dim all the rows together, so the window side would stay too bright or the back too dark; the farthest row receives almost no daylight, so dimming it saves little and darkens the back of the room; dimming every row together to the level the window side needs would leave the rear of the room under-lit.',
    meta: { kind: kind },
  });
};

// ---------- C12-11 Acoustics ----------
// finishes by surface (invented absorption coefficients to use in the problem)
const m12AbCeil = [['acoustic ceiling tile', 0.70], ['perforated metal pan ceiling', 0.60], ['slatted wood ceiling panels', 0.45]];
const m12AbCeilAny = m12AbCeil.concat([['painted gypsum board', 0.05], ['plaster', 0.04]]);
const m12AbFloor = [['carpet on pad', 0.30], ['wood floor', 0.08], ['concrete', 0.02], ['resilient tile', 0.03]];
const m12AbWall = [['painted gypsum board', 0.05], ['plaster', 0.04], ['wood paneling', 0.10], ['concrete', 0.02]];
const m12AbWallAny = m12AbWall.concat([['fabric wall panels', 0.80], ['heavy drapes', 0.55], ['slatted wood panels', 0.45]]);
function m12Db(ls) { return 10 * Math.log10(ls.reduce(function (s, l) { return s + Math.pow(10, l / 10); }, 0)); }
// the room drawn as a net: ceiling above the rear wall, the left and right walls beside it, the front wall at the far right, the floor below
function m12NetFig(W, D, H, ids) {
  const s = Math.min(540 / (2 * W + 2 * D), 330 / (2 * D + H)), ox = 56, oy = 40;
  const d = dw(640, 420, 'Room surfaces laid out flat (not to scale)');
  const rx = ox + D * s, ry = oy + D * s;
  d.shapes.push(sRect('srf-' + ids.ceiling, rx, oy, W * s, D * s, { weight: 2, label: ids.ceiling }));
  d.shapes.push(sRect('srf-' + ids.left, ox, ry, D * s, H * s, { weight: 2, label: ids.left }));
  d.shapes.push(sRect('srf-' + ids.rear, rx, ry, W * s, H * s, { weight: 2, label: ids.rear }));
  d.shapes.push(sRect('srf-' + ids.right, rx + W * s, ry, D * s, H * s, { weight: 2, label: ids.right }));
  d.shapes.push(sRect('srf-' + ids.front, rx + (W + D) * s, ry, W * s, H * s, { weight: 2, label: ids.front }));
  d.shapes.push(sRect('srf-' + ids.floor, rx, ry + H * s, W * s, D * s, { weight: 2, label: ids.floor }));
  d.shapes.push(sDim(rx, oy - 12, rx + W * s, oy - 12, ftin(W), 0));
  d.shapes.push(sDim(rx - 16, oy, rx - 16, oy + D * s, ftin(D), 0));
  d.shapes.push(sDim(ox - 16, ry, ox - 16, ry + H * s, ftin(H), 0));
  return d;
}

G['C12-11'] = function (r) {
  const kind = m12Kind(r, ['absorb-table', 'rt', 'add-tile', 'db-add', 'db-dist', 'nr', 'surface-hot', 'db-mc', 'rt-mc']);
  const bn = r.pick(m12Bld);
  const room = function () { const L = r.step(24, 60, 2), W = r.step(18, 40, 2), H = r.pick([9, 10, 12, 14]); return { L: L, W: W, H: H, V: L * W * H }; };
  if (kind === 'absorb-table' || kind === 'rt' || kind === 'rt-mc' || kind === 'add-tile') {
    const R0 = room(), fl = r.pick(m12AbFloor), ce = r.pick(m12AbCeil), wl = r.pick(m12AbWall);
    const Af = R0.L * R0.W, Aw = 2 * (R0.L + R0.W) * R0.H, Awin = r.step(60, 200, 20);
    const gl = ['glass', 0.12];
    const surf = [['Ceiling, ' + ce[0], Af, ce[1]], ['Floor, ' + fl[0], Af, fl[1]], ['Walls, ' + wl[0] + ' (net of the windows)', Aw - Awin, wl[1]], ['Windows, ' + gl[0], Awin, gl[1]]];
    const intro = 'A room in the ' + bn + ' (an invented building) is ' + R0.L + ' ft by ' + R0.W + ' ft with a ' + R0.H + ' ft ceiling, so its volume is ' + tnum(R0.V, 0) + ' ft³. Its surfaces are: ' + surf.map(function (q) { return q[0] + ', ' + tnum(q[1], 0) + ' ft², $\\alpha = ' + fx(q[2], 2) + '$'; }).join('; ') + '.';
    const A = surf.reduce(function (s, q) { return s + q[1] * q[2]; }, 0), rt = 0.049 * R0.V / A;
    const mk = { L: R0.L, W: R0.W, H: R0.H, surf: surf.map(function (q) { return { a: q[1], al: q[2] }; }) };
    if (kind === 'absorb-table') {
      const ab = surf.map(function (q) { return m12R(q[1] * q[2], 2); }), tot = m12R(ab.reduce(function (s, x) { return s + x; }, 0), 2), rtr = m12R(0.049 * R0.V / tot, 2);
      const rows = surf.map(function (q, i) { return [q[0], tnum(q[1], 0).replace(/\{,\}/g, ','), fx(q[2], 2), { v: ab[i], tol: 0.006 }]; });
      rows.push(['Total absorption (sabins)', '', '', { v: tot, tol: 0.006 }]);
      rows.push(['Reverberation time (s)', '', '', { v: rtr, tol: 0.006 }]);
      return tb({
        prompt: intro.replace(/\$\\alpha = /g, 'α = ').replace(/\$/g, '') + ' Fill in the absorption of each surface (area times α) to the nearest 0.01 sabin, the total as the sum of the rounded values, and the reverberation time from Sabine\'s formula, $RT = 0.049\\,V/A$ with $V$ in ft³ and $A$ in sabins, to the nearest 0.01 s.',
        header: ['Surface', 'Area (ft²)', 'α', 'Absorption (sabins)'], rows: rows,
        hints: ['Each surface absorbs its area times its coefficient.', 'Add the absorptions, then divide 0.049 times the volume by the total.'],
        why: surf.map(function (q, i) { return q[0].split(',')[0] + ': $' + tnum(q[1], 0) + ' \\times ' + fx(q[2], 2) + ' = ' + tnum(ab[i], 2) + '$ sabins'; }).join('; ') + '. The total is $' + tnum(tot, 2) + '$ sabins and $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(tot, 2) + ' = ' + fx(rtr, 2) + '$ s.',
        meta: { kind: kind, room: mk },
      });
    }
    if (kind === 'rt') {
      const extra = r.pick([0, 0, r.step(20, 120, 10)]);
      const A2 = A + extra, rt2 = 0.049 * R0.V / A2;
      return m12Num({
        prompt: intro + (extra ? ' The furniture and the people add ' + extra + ' sabins.' : '') + ' Using Sabine\'s formula $RT = 0.049\\,V/A$ with $V$ in ft³ and $A$ in sabins, find the reverberation time, in seconds, ' + m12Rnd(2, 's') + '.',
        v: rt2, d: 2, unit: 's',
        hints: ['Find each surface\'s absorption: its area times its coefficient.', 'Add them' + (extra ? ' and the sabins from furniture and people' : '') + ', then divide 0.049 times the volume by the total.'],
        why: 'The absorption of the surfaces is $' + surf.map(function (q) { return tnum(q[1], 0) + ' \\times ' + fx(q[2], 2); }).join(' + ') + ' = ' + tnum(A, 2) + '$ sabins' + (extra ? ', and with the furniture and people, $' + tnum(A2, 2) : ', so $A = ' + tnum(A, 2)) + '$ sabins. $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(A2, 2) + ' = ' + fx(rt2, 3) + '$ s, which is ' + fx(rt2, 2) + ' s.',
        meta: { kind: kind, room: mk, extra: extra },
      });
    }
    if (kind === 'rt-mc') {
      const e1 = 0.049 * R0.V / (A - surf[0][1] * surf[0][2]), e2 = 0.161 * R0.V / A, e3 = 0.049 * R0.V / (surf.reduce(function (s, q) { return s + q[2]; }, 0) / surf.length * surf.reduce(function (s, q) { return s + q[1]; }, 0));
      return m12Mc(r, {
        prompt: intro + ' What is the reverberation time by Sabine\'s formula $RT = 0.049\\,V/A$, in seconds, to the nearest 0.01 s?',
        right: m12R(rt, 2), wrong: [m12R(e1, 2), m12R(e2, 2), m12R(e3, 2)], fmt: function (v) { return fx(v, 2) + ' s'; },
        hints: ['The absorption $A$ is in sabins: area times coefficient, summed over the surfaces.', 'Check that the constant matches the units of the volume.'],
        why: 'The surfaces absorb $' + tnum(A, 2) + '$ sabins, so $RT = 0.049 \\times ' + tnum(R0.V, 0) + '/' + tnum(A, 2) + ' = ' + fx(rt, 2) + '$ s. ' + fx(e1, 2) + ' s leaves the ceiling out of the absorption; ' + fx(e2, 2) + ' s uses 0.161, the constant for meters, with a volume in cubic feet; ' + fx(e3, 2) + ' s averages the four coefficients without weighting them by area.',
        meta: { kind: kind, room: mk },
      });
    }
    // add-tile: target RT; tile replaces the painted walls
    const paint = wl[1];
    const target = r.pick([0.6, 0.7, 0.8, 1.0, 1.2]), need = 0.049 * R0.V / target - A;
    const tileA = need / (0.7 - paint);
    if (need < 20 || tileA > 0.8 * (Aw - Awin) || tileA < 30) again();
    return m12Num({
      prompt: intro + ' The designer wants a reverberation time of ' + fx(target, 1) + ' s by Sabine\'s formula, $RT = 0.049\\,V/A$. Acoustic tile with $\\alpha = 0.70$ will replace part of the walls (' + wl[0] + ', $\\alpha = ' + fx(paint, 2) + '$). Find the area of wall to cover with tile, in ft², ' + m12Rnd(0, 'ft²') + '.',
      v: tileA, d: 0, rel: 0.005, unit: 'ft²',
      hints: ['Find the total absorption the target reverberation time requires, then the absorption that must be added.', 'Each square foot of tile in place of the wall adds $0.70 - \\alpha_{wall}$ sabins.'],
      why: 'The room has $A = ' + tnum(A, 2) + '$ sabins now. The target needs $A = 0.049 \\times ' + tnum(R0.V, 0) + '/' + fx(target, 1) + ' = ' + tnum(0.049 * R0.V / target, 2) + '$ sabins, so $' + fx(need, 2) + '$ sabins must be added. Each square foot of tile in place of the wall gains $0.70 - ' + fx(paint, 2) + ' = ' + fx(0.7 - paint, 2) + '$ sabins, so the area is $' + fx(need, 2) + '/' + fx(0.7 - paint, 2) + ' = ' + fx(tileA, 1) + '$ ft². Using $0.70$ alone for the gain would cover too little wall.',
      meta: { kind: kind, room: mk, target: target, paint: paint },
    });
  }
  if (kind === 'db-add' || kind === 'db-mc') {
    const same = r.rand() < 0.4, n = r.int(3, 4);
    let ls;
    if (same) { const L1 = r.step(55, 78, 1); ls = []; for (let i = 0; i < n; i++) ls.push(L1); }
    else { ls = []; const base = r.step(58, 78, 1); for (let i = 0; i < n; i++) ls.push(base - r.int(0, 8)); }
    const tot = m12Db(ls);
    const nw = n === 3 ? 'three' : 'four';
    const desc = same ? nw.charAt(0).toUpperCase() + nw.slice(1) + ' identical machines run in a workroom of the ' + bn + ' (an invented building); each alone gives ' + ls[0] + ' dB at the listener\'s position.' : 'In the ' + bn + ' (an invented building) ' + nw + ' sources are measured at a listener\'s position, each alone giving ' + m12Join(ls.map(function (l) { return l + ' dB'; })) + '.';
    if (kind === 'db-add') {
      return m12Num({
        prompt: desc + ' Find the combined sound level when all run together, using $L = 10\\log_{10}\\sum 10^{L_i/10}$, in dB, ' + m12Rnd(1, 'dB') + '.',
        v: tot, d: 1, unit: 'dB',
        hints: ['Levels in decibels cannot be added directly: convert each to $10^{L/10}$ first.', 'Add the converted values and take $10\\log_{10}$ of the sum.'],
        why: 'The terms $10^{L/10}$ are ' + ls.map(function (l) { return tnum(Math.pow(10, l / 10), 0); }).join(', ') + '. Their sum is $' + tnum(ls.reduce(function (s, l) { return s + Math.pow(10, l / 10); }, 0), 0) + '$ and $10\\log_{10}$ of it is ' + fx(tot, 2) + ' dB, or ' + fx(tot, 1) + ' dB. ' + (same ? 'For ' + nw + ' identical sources the level rises by $10\\log_{10} ' + n + ' = ' + fx(10 * Math.log10(n), 1) + '$ dB.' : 'The result is only a few decibels above the loudest source.'),
        meta: { kind: kind, ls: ls },
      });
    }
    const e1 = ls.reduce(function (s, l) { return s + l; }, 0), e2 = Math.max.apply(null, ls) + 3 * (n - 1), e3 = ls.reduce(function (s, l) { return s + l; }, 0) / n;
    return m12Mc(r, {
      prompt: desc + ' What is the combined level when all run together, to the nearest 0.1 dB?',
      right: m12R(tot, 1), wrong: [m12R(e1, 1), m12R(e2, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' dB'; },
      hints: ['Decibels are logarithmic, so they do not add like ordinary numbers.', 'Convert each level to a power ratio, add, and convert back.'],
      why: 'Converting and summing gives ' + fx(tot, 1) + ' dB. ' + fx(e1, 1) + ' dB adds the decibel values arithmetically; ' + fx(e2, 1) + ' dB adds 3 dB for every extra source whatever its level; ' + fx(e3, 1) + ' dB averages the levels, which can never exceed the loudest source.',
      meta: { kind: kind, ls: ls },
    });
  }
  if (kind === 'db-dist') {
    const L1 = r.step(70, 92, 1), d1 = r.pick([5, 10, 20]), d2 = d1 * r.pick([2, 3, 4, 5, 8]);
    const L2 = L1 - 20 * Math.log10(d2 / d1), B = Math.round(L2) + r.int(-6, 6), tot = m12Db([L2, B]);
    if (L2 < 40 || B < 30) again();
    return m12Num({
      prompt: 'A rooftop unit at the ' + bn + ' (an invented building) makes ' + L1 + ' dB at ' + d1 + ' ft and behaves as a point source in the open, so its level falls by $20\\log_{10}(d_2/d_1)$ with distance. The neighboring property line is ' + d2 + ' ft from the unit, where the background sound alone is ' + B + ' dB. Find the combined level at the property line with the unit running, in dB, ' + m12Rnd(1, 'dB') + '.',
      v: tot, d: 1, rel: 0.001, unit: 'dB',
      hints: ['First find the unit\'s level at the property line from the distance change.', 'Then combine that level with the background level as decibels are combined: $10\\log_{10}(10^{L_1/10} + 10^{L_2/10})$.'],
      why: 'The level at ' + d2 + ' ft is $' + L1 + ' - 20\\log_{10}(' + d2 + '/' + d1 + ') = ' + L1 + ' - ' + fx(20 * Math.log10(d2 / d1), 1) + ' = ' + fx(L2, 1) + '$ dB. Combined with the ' + B + ' dB background: $10\\log_{10}(10^{' + fx(L2, 1) + '/10} + 10^{' + B + '/10}) = ' + fx(tot, 2) + '$ dB, or ' + fx(tot, 1) + ' dB. Adding the two levels arithmetically would give ' + fx(L2 + B, 1) + ' dB.',
      meta: { kind: kind, L1: L1, d1: d1, d2: d2, B: B },
    });
  }
  if (kind === 'nr') {
    const S = r.step(120, 300, 20), Sd = r.pick([20, 21, 24, 30]), TLw = r.step(40, 55, 1), TLd = r.step(20, 32, 1), A = r.step(150, 600, 50);
    const Sw = S - Sd, tc = 10 * Math.log10(S / (Sw * Math.pow(10, -TLw / 10) + Sd * Math.pow(10, -TLd / 10))), nr = tc - 10 * Math.log10(S / A);
    return m12Num({
      prompt: 'A ' + tnum(S, 0) + ' ft² partition between two rooms of the ' + bn + ' (an invented building) includes a ' + Sd + ' ft² door. The wall has a transmission loss of ' + TLw + ' dB and the door ' + TLd + ' dB. The receiving room has ' + A + ' sabins of absorption. First find the composite transmission loss, $TL = 10\\log_{10}\\left(S_{total}/\\sum S_i 10^{-TL_i/10}\\right)$, then the noise reduction $NR = TL - 10\\log_{10}(S/A)$ with $S$ the partition area. Find the noise reduction, in dB, ' + m12Rnd(1, 'dB') + '.',
      v: nr, d: 1, rel: 0.001, unit: 'dB',
      hints: ['Each part transmits an amount proportional to its area times $10^{-TL/10}$; add them and compare with the total area.', 'Then subtract $10\\log_{10}(S/A)$ for the receiving room\'s absorption.'],
      why: 'The wall transmits $' + tnum(Sw, 0) + ' \\times 10^{-' + TLw + '/10} = ' + fx(Sw * Math.pow(10, -TLw / 10) * 1000, 3) + ' \\times 10^{-3}$ and the door $' + Sd + ' \\times 10^{-' + TLd + '/10} = ' + fx(Sd * Math.pow(10, -TLd / 10) * 1000, 3) + ' \\times 10^{-3}$. The composite is $TL = 10\\log_{10}(' + tnum(S, 0) + '/' + fx((Sw * Math.pow(10, -TLw / 10) + Sd * Math.pow(10, -TLd / 10)) * 1000, 3) + ' \\times 10^{-3}) = ' + fx(tc, 2) + '$ dB. Then $NR = ' + fx(tc, 2) + ' - 10\\log_{10}(' + tnum(S, 0) + '/' + A + ') = ' + fx(nr, 2) + '$ dB. The door, though a small part of the area, sets the composite loss.',
      meta: { kind: kind, S: S, Sd: Sd, TLw: TLw, TLd: TLd, A: A },
    });
  }
  // surface-hot
  const W = r.step(24, 40, 2), D = r.step(20, 32, 2), H = r.step(9, 14, 1);
  const names = ['ceiling', 'floor', 'rear wall', 'left wall', 'right wall', 'front wall'], keys = ['ceiling', 'floor', 'rear', 'left', 'right', 'front'];
  const area = { ceiling: W * D, floor: W * D, rear: W * H, left: D * H, right: D * H, front: W * H };
  const lets = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F']), ids = {}, mats = {};
  keys.forEach(function (k, i) { ids[k] = lets[i]; mats[k] = r.pick(k === 'ceiling' ? m12AbCeilAny : k === 'floor' ? m12AbFloor : m12AbWallAny); });
  const val = keys.map(function (k) { return { k: k, v: area[k] * mats[k][1] }; }).sort(function (a, b) { return b.v - a.v; });
  if (val[0].v < 1.12 * val[1].v) again();
  const ord = keys.slice().sort(function (a, b) { return ids[a] < ids[b] ? -1 : 1; });
  return hot({
    prompt: 'The drawing lays out the six surfaces of a room in the ' + bn + ' (an invented building) flat: the ceiling above the rear wall, the left and right walls beside it, the front wall at the far right and the floor below. The room is ' + ftin(W) + ' wide, ' + ftin(D) + ' deep and ' + ftin(H) + ' high. The finishes and absorption coefficients are: ' +
      ord.map(function (k) { return ids[k] + ', the ' + names[keys.indexOf(k)] + ', ' + mats[k][0] + ' ($\\alpha = ' + fx(mats[k][1], 2) + '$)'; }).join('; ') + '. Click the surface that adds the most absorption to the room.',
    drawing: m12NetFig(W, D, H, ids), answer: ['srf-' + ids[val[0].k]],
    hints: ['Find the area of each surface from the room dimensions: the floor and ceiling are width times depth, the walls are a length times the height.', 'Multiply each area by its coefficient and compare the six products.'],
    why: ord.map(function (k) { return ids[k] + ' (' + names[keys.indexOf(k)] + '): $' + tnum(area[k], 0) + ' \\times ' + fx(mats[k][1], 2) + ' = ' + tnum(area[k] * mats[k][1], 1) + '$ sabins'; }).join('; ') + '. The largest is ' + ids[val[0].k] + ' (' + tnum(val[0].v, 1) + ' sabins). The largest surface is not necessarily the one that adds the most: the coefficient counts as much as the area.',
    meta: { kind: kind, W: W, D: D, H: H, ids: ids, alpha: keys.reduce(function (o, k) { o[k] = mats[k][1]; return o; }, {}) },
  });
};

// ---------- C12-12 Integrating systems ----------
// a vertical stack of layers (top to bottom), each {t: label, h: inches}; drawn with a minimum height so that thin layers read
function m12StackFig(items, title) {
  const d = dw(560, 380, title);
  const tot = items.reduce(function (s, x) { return s + x.h; }, 0);
  let hs = items.map(function (x) { return Math.max(22, x.h / tot * 290); });
  const sum = hs.reduce(function (s, x) { return s + x; }, 0);
  if (sum > 310) hs = hs.map(function (x) { return x * 310 / sum; });
  let y = 20;
  items.forEach(function (x, i) {
    d.shapes.push(sRect(null, 60, y, 190, hs[i], { weight: 2, fill: x.fill || 'none' }));
    d.shapes.push(sText(268, y + hs[i] / 2, x.t + ' ' + x.h + '″', {}));
    y += hs[i];
  });
  d.shapes.push(sText(60, 362, 'Heights in inches; layers not to scale', {}));
  return d;
}
// steel beam in elevation with a web opening and the duct through it, then clearance and luminaire (inches from the underside of the slab down)
function m12WebFig(bm, dd, co, c, hl) {
  const d = dw(560, 380, 'Steel beam with the duct through its web opening, from the underside of the slab down (not to scale)');
  const k = 270 / (bm + c + hl), hb = bm * k, ho = (dd + 2 * co) * k, hd = dd * k, y0 = 20, yo = y0 + (hb - ho) / 2;
  d.shapes.push(sRect(null, 60, y0, 190, hb, { weight: 2, fill: 'steel' }));
  d.shapes.push(sRect(null, 110, yo, 90, ho, { weight: 2, fill: 'white' }));
  d.shapes.push(sRect(null, 114, yo + (ho - hd) / 2, 82, hd, { weight: 2, fill: 'gypsum' }));
  d.shapes.push(sText(268, y0 + 14, 'Steel beam ' + bm + '″', {}));
  d.shapes.push(sText(268, yo + ho / 2 - 12, 'Web opening ' + (+(dd + 2 * co).toFixed(1)) + '″', {}));
  d.shapes.push(sText(268, yo + ho / 2 + 12, 'Supply duct ' + dd + '″', {}));
  const hc = Math.max(22, c * k), hh = Math.max(22, hl * k);
  d.shapes.push(sRect(null, 60, y0 + hb, 190, hc, { weight: 2 }));
  d.shapes.push(sText(268, y0 + hb + hc / 2, 'Clearance ' + c + '″', {}));
  d.shapes.push(sRect(null, 60, y0 + hb + hc, 190, hh, { weight: 2 }));
  d.shapes.push(sText(268, y0 + hb + hc + hh / 2, 'Recessed luminaire ' + hl + '″', {}));
  d.shapes.push(sText(60, 362, 'Heights in inches; layers not to scale', {}));
  return d;
}
function m12CorePlan(W, H, s, ox, oy, title) {
  const d = dw(640, 380, title);
  d.shapes.push(sRect(null, ox, oy, W * s, H * s, { weight: 3 }));
  for (let x = 10; x < W; x += 10) d.shapes.push(sLine(ox + x * s, oy, ox + x * s, oy + H * s, { weight: 1, dash: true }));
  for (let y = 10; y < H; y += 10) d.shapes.push(sLine(ox, oy + y * s, ox + W * s, oy + y * s, { weight: 1, dash: true }));
  for (let x = 0; x <= W; x += 10) d.shapes.push(sText(ox + x * s, oy + H * s + 16, x + '′', { anchor: 'middle', size: 11 }));
  for (let y = 0; y <= H; y += 10) d.shapes.push(sText(ox - 8, oy + y * s, y + '′', { anchor: 'end', size: 11 }));
  d.shapes.push(sNorth(ox + W * s + 34, oy + 40, 14));
  return d;
}

G['C12-12'] = function (r) {
  const kind = m12Kind(r, ['ff-table', 'shaft', 'shaft', 'plenum', 'plenum', 'shaft-hot', 'mech-hot', 'ff-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'ff-table' || kind === 'ff-mc') {
    const hl = r.step(4, 8, 1), c1 = r.step(1, 3, 1), dd = r.step(12, 24, 2), c2 = r.step(1, 3, 1), sl = r.step(6, 10, 1), bm = r.step(16, 30, 2), hc = r.pick([108, 114, 120, 126]);
    const cav = hl + c1 + dd + c2, str = sl + bm, ff = hc + cav + str;
    const txt = 'In a typical bay of the ' + bn + ' (an invented building) the ceiling cavity holds recessed luminaires ' + hl + ' in. deep under a supply duct ' + dd + ' in. deep, with ' + c1 + ' in. of clearance between the luminaires and the duct and ' + c2 + ' in. between the duct and the structure. The structure is a slab ' + sl + ' in. thick on beams that project ' + bm + ' in. below the slab, and the clear ceiling height is ' + ftin(hc / 12) + ' (' + hc + ' in.). The duct crosses under the beams, with the luminaires below it.';
    if (kind === 'ff-table') {
      return tb({
        prompt: txt + ' Complete the table: the ceiling cavity depth (luminaire, clearance, duct and clearance), the structure depth (slab plus beam), the floor-to-floor height in inches, and the floor-to-floor height in feet to the nearest 0.01 ft.',
        header: ['Item', 'Depth (in.)'],
        rows: [['Recessed luminaire', String(hl)], ['Clearance, luminaire to duct', String(c1)], ['Supply duct', String(dd)], ['Clearance, duct to structure', String(c2)], ['Ceiling cavity depth', { v: cav, tol: 0 }],
          ['Slab', String(sl)], ['Beam below the slab', String(bm)], ['Structure depth', { v: str, tol: 0 }], ['Clear ceiling height', String(hc)], ['Floor-to-floor height (in.)', { v: ff, tol: 0 }], ['Floor-to-floor height (ft)', { v: m12R(ff / 12, 2), tol: 0.006 }]],
        hints: ['Add the cavity items from the luminaires up to the structure, with both clearances.', 'Floor-to-floor is the clear height plus the cavity plus the structure; divide inches by 12 for feet.'],
        why: 'Cavity: $' + hl + ' + ' + c1 + ' + ' + dd + ' + ' + c2 + ' = ' + cav + '$ in. Structure: $' + sl + ' + ' + bm + ' = ' + str + '$ in. Floor-to-floor: $' + hc + ' + ' + cav + ' + ' + str + ' = ' + ff + '$ in., which is $' + ff + '/12 = ' + fx(ff / 12, 3) + '$ ft, or ' + fx(ff / 12, 2) + ' ft (' + ftin(ff / 12) + ').',
        meta: { kind: kind, hl: hl, c1: c1, dd: dd, c2: c2, sl: sl, bm: bm, hc: hc },
      });
    }
    const e1 = hc + hl + dd + str, e2 = hc + cav + sl, e3 = hc + Math.max(hl, dd) + c1 + c2 + str;
    return m12Mc(r, {
      prompt: txt + ' What floor-to-floor height does this bay need, in inches?', rel: 0.012,
      right: ff, wrong: [e1, e2, e3], fmt: function (v) { return v + ' in.'; },
      hints: ['Stack everything from the finished floor up to the underside of the floor above: clear height, cavity, structure.', 'The luminaires and the duct are one above the other here, so both depths and both clearances count.'],
      why: 'The cavity is $' + hl + ' + ' + c1 + ' + ' + dd + ' + ' + c2 + ' = ' + cav + '$ in. and the structure $' + sl + ' + ' + bm + ' = ' + str + '$ in., so $' + hc + ' + ' + cav + ' + ' + str + ' = ' + ff + '$ in. ' + e1 + ' in. leaves out the two clearances; ' + e2 + ' in. counts the slab but not the beams; ' + e3 + ' in. counts only the deeper of the luminaire and the duct, as if they were side by side, although the duct passes above the luminaires.',
      meta: { kind: kind, hl: hl, c1: c1, dd: dd, c2: c2, sl: sl, bm: bm, hc: hc },
    });
  }
  if (kind === 'shaft') {
    const nd = r.int(2, 3), names = r.shuffle(['supply', 'return', 'toilet exhaust', 'kitchen exhaust']).slice(0, nd), ds = [];
    for (let i = 0; i < nd; i++) ds.push({ n: names[i], q: r.step(2000, 14000, 500), v: r.pick([1200, 1500, 1800, 2000]) });
    const fac = r.pick([1.5, 1.8, 2.0]), a = ds.reduce(function (s, x) { return s + x.q / x.v; }, 0), sa = fac * a;
    return m12Num({
      prompt: 'A vertical shaft in the core of the ' + bn + ' (an invented building) carries these ducts: ' + ds.map(function (x) { return x.n + ' ' + tnum(x.q, 0) + ' cfm at ' + tnum(x.v, 0) + ' fpm'; }).join('; ') + '. For this problem the shaft\'s area must be ' + fx(fac, 1) + ' times the sum of the duct areas, to allow for insulation, access and the shaft wall. Using $A = \\text{cfm}/V$, find the shaft area, in ft², ' + m12Rnd(1, 'ft²') + '.',
      v: sa, d: 1, rel: 0.002, unit: 'ft²',
      hints: ['Find each duct\'s area from its airflow and velocity.', 'Add the duct areas and multiply by the shaft allowance.'],
      why: ds.map(function (x) { return x.n + ': $' + tnum(x.q, 0) + '/' + tnum(x.v, 0) + ' = ' + fx(x.q / x.v, 2) + '$ ft²'; }).join('; ') + '. The ducts total $' + fx(a, 2) + '$ ft², and the shaft is $' + fx(fac, 1) + ' \\times ' + fx(a, 2) + ' = ' + fx(sa, 2) + '$ ft², or ' + fx(sa, 1) + ' ft². Using the duct areas alone would leave no room for insulation or access.',
      meta: { kind: kind, ducts: ds.map(function (x) { return { q: x.q, v: x.v }; }), fac: fac },
    });
  }
  if (kind === 'plenum') {
    const through = r.rand() < 0.4, hl = r.step(4, 8, 1), dd = r.step(12, 24, 2), c = r.step(1, 3, 1), c2 = r.step(1, 3, 1), co = r.pick([1.5, 2, 3]);
    if (!through) {
      const bm = r.step(16, 30, 2), pl = bm + c + dd + c2 + hl;
      const items = [{ t: 'Beam below the slab', h: bm, fill: 'concrete' }, { t: 'Clearance', h: c }, { t: 'Supply duct', h: dd, fill: 'gypsum' }, { t: 'Clearance', h: c2 }, { t: 'Recessed luminaire', h: hl }];
      return m12Num({
        prompt: 'At one crossing in the ' + bn + ' (an invented building) a supply duct ' + dd + ' in. deep runs under a beam that projects ' + bm + ' in. below the slab. There is ' + c + ' in. of clearance between the beam and the duct and ' + c2 + ' in. between the duct and the recessed luminaires, which are ' + hl + ' in. deep. The ceiling plane is at the bottom of the luminaires. The figure stacks these from the underside of the slab down.' + fig(m12StackFig(items, 'Beam and duct crossing, from the underside of the slab down (not to scale)')) +
          'Find the plenum depth needed, from the underside of the slab to the ceiling plane, in inches, ' + m12Rnd(0, 'in.') + '.',
        v: pl, d: 0, unit: 'in.',
        hints: ['List what is stacked between the underside of the slab and the ceiling plane at the crossing.', 'Add the beam, both clearances, the duct and the luminaires.'],
        why: 'At the crossing the stack is the beam, a clearance, the duct, a clearance and the luminaires: $' + bm + ' + ' + c + ' + ' + dd + ' + ' + c2 + ' + ' + hl + ' = ' + pl + '$ in. Away from the beam the plenum could be shallower, but the crossing governs.',
        meta: { kind: kind, mode: 'under', bm: bm, c: c, dd: dd, c2: c2, hl: hl },
      });
    }
    const bm = r.step(24, 40, 2);
    if (dd + 2 * co > bm / 2) again();
    const pl = bm + c + hl;
    const fig2 = m12WebFig(bm, dd, co, c, hl);
    return m12Num({
      prompt: 'At one crossing in the ' + bn + ' (an invented building) the engineer lets a supply duct ' + dd + ' in. deep pass through an opening in the web of a steel beam that projects ' + bm + ' in. below the slab. For this problem an opening may be no deeper than half the beam depth and needs ' + fx(co, 1) + ' in. of clearance above and below the duct. Below the beam there is ' + c + ' in. of clearance to recessed luminaires ' + hl + ' in. deep, and the ceiling plane is at the bottom of the luminaires.' + fig(fig2) +
        'Find the plenum depth needed, from the underside of the slab to the ceiling plane, in inches, ' + m12Rnd(0, 'in.') + '.',
      v: pl, d: 0, unit: 'in.',
      hints: ['If the duct passes through the beam, it does not add to the depth under the beam.', 'The plenum is then the beam depth plus the clearance and the luminaires below it.'],
      why: 'The opening is $' + dd + ' + 2 \\times ' + fx(co, 1) + ' = ' + fx(dd + 2 * co, 1) + '$ in., within half the beam depth ($' + bm + '/2 = ' + bm / 2 + '$ in.), so the duct sits inside the beam. The plenum is $' + bm + ' + ' + c + ' + ' + hl + ' = ' + pl + '$ in. Stacking the duct under the beam instead would add its ' + dd + ' in. depth and two more clearances that this crossing does not need.',
      meta: { kind: kind, mode: 'through', bm: bm, c: c, dd: dd, hl: hl, co: co },
    });
  }
  if (kind === 'shaft-hot') {
    const W = 120, H = 60, s = 4.6, ox = 46, oy = 20;
    const cfg = m12Try(300, function () {
      const zs = [], sh = [], lets = r.shuffle(['A', 'B', 'C', 'D', 'E']);
      for (let i = 0; i < 4; i++) {
        const x = r.step(10, 110, 10), y = r.step(10, 50, 10);
        if (zs.some(function (q) { return Math.abs(q.x - x) + Math.abs(q.y - y) < 40; })) return null;
        zs.push({ x: x, y: y, id: i + 1 });
      }
      for (let i = 0; i < 5; i++) {
        const x = r.step(10, 110, 10), y = r.step(10, 50, 10);
        if (sh.some(function (q) { return Math.abs(q.x - x) < 20 && Math.abs(q.y - y) < 20; })) return null;
        sh.push({ x: x, y: y, id: lets[i] });
      }
      if (sh.some(function (q) { return zs.some(function (z) { return q.x + 6 > z.x - 1 && q.x - 6 < z.x + 15 && q.y + 5 > z.y - 6 && q.y - 5 < z.y + 2; }); })) return null;
      sh.forEach(function (q) { q.run = Math.max.apply(null, zs.map(function (z) { return Math.abs(z.x - q.x) + Math.abs(z.y - q.y); })); });
      const srt = sh.slice().sort(function (a, b) { return a.run - b.run; });
      if (srt[1].run - srt[0].run < 10) return null;
      return { zs: zs, sh: sh, srt: srt };
    });
    const zs = cfg.zs, sh = cfg.sh, srt = cfg.srt;
    const d = m12CorePlan(W, H, s, ox, oy, 'Floor plan: candidate shaft locations and the zones served (grid lines every 10 ft)');
    zs.forEach(function (z) { d.shapes.push(sCircle(null, ox + z.x * s, oy + z.y * s, 5, { fill: 'solid', weight: 1 })); d.shapes.push(sText(ox + z.x * s + (z.x > 80 ? -9 : 9), oy + z.y * s - 11, 'Zone ' + z.id, { anchor: z.x > 80 ? 'end' : 'start' })); });
    sh.forEach(function (q) { d.shapes.push(sRect('sh-' + q.id, ox + (q.x - 6) * s, oy + (q.y - 5) * s, 12 * s, 10 * s, { weight: 2, fill: 'white', label: q.id })); });
    const ord = sh.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    return hot({
      prompt: 'The plan shows a floor of the ' + bn + ' (an invented building) that is 120 ft by 60 ft, four zones that the air handling system must serve (the dots, measured at the center of each zone) and five possible locations for the vertical duct shaft (the lettered boxes, measured at their centers). The main duct runs from the shaft to a zone along orthogonal lines, so its length is the horizontal distance plus the vertical distance. Click the shaft location that gives the shortest main duct run to the farthest zone.',
      drawing: d, answer: ['sh-' + srt[0].id],
      hints: ['For each shaft location, find the duct run to each of the four zones: the horizontal distance plus the vertical distance.', 'Keep the longest run for each location, and choose the location whose longest run is smallest.'],
      why: 'The longest run from each location to a zone is ' + ord.map(function (q) { return q.id + ' ' + q.run + ' ft'; }).join(', ') + '. The smallest is ' + srt[0].run + ' ft at location ' + srt[0].id + '. The location nearest the middle of the floor is not always the best: what matters is the farthest zone from each location.',
      meta: { kind: kind, zones: zs.map(function (z) { return { x: z.x, y: z.y }; }), shafts: sh.map(function (q) { return { id: q.id, x: q.x, y: q.y }; }) },
    });
  }
  // mech-hot
  const Wb = 120, s = 4.6, ox = 40, oy = 24, areq = r.step(600, 1200, 100);
  const adj = function (a, b) {
    const ox2 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy2 = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    return (a.x1 === b.x0 || b.x1 === a.x0) && oy2 >= 10 || (a.y1 === b.y0 || b.y1 === a.y0) && ox2 >= 10;
  };
  const cfg = m12Try(400, function () {
    const hrs = [r.pick([20, 24, 28]), r.pick([20, 24, 28]), r.pick([20, 24, 28])], spaces = [];
    let y0 = 0, li = 0;
    const lets = r.shuffle(m12L.concat(['I', 'J', 'K']));
    for (let k = 0; k < 3; k++) {
      const n = r.int(2, 4), widths = [];
      let left = Wb / 10;
      for (let i = 0; i < n; i++) {
        const rem = n - i - 1;
        if (i < n - 1 && left - 2 * rem < 2) return null;
        const w = i === n - 1 ? left : r.int(2, left - 2 * rem);
        widths.push(w * 10); left -= w;
      }
      if (widths.some(function (w) { return w < 20; })) return null;
      let x = 0;
      widths.forEach(function (w) { spaces.push({ x0: x, x1: x + w, y0: y0, y1: y0 + hrs[k], id: lets[li++], q: r.rand() < 0.3, row: k }); x += w; });
      y0 += hrs[k];
    }
    const Hb = y0;
    spaces.forEach(function (a) {
      a.area = (a.x1 - a.x0) * (a.y1 - a.y0);
      a.ext = a.x0 === 0 || a.x1 === Wb || a.y0 === 0 || a.y1 === Hb;
      a.nq = spaces.some(function (b) { return b !== a && b.q && adj(a, b); });
      a.ok = a.area >= areq && a.ext && !a.nq && !a.q;
    });
    const okl = spaces.filter(function (a) { return a.ok; });
    if (okl.length !== 1 || spaces.length > 11) return null;
    if (spaces.some(function (a) { return Math.abs(a.area - areq) < 60; })) return null;
    return { spaces: spaces, okl: okl };
  });
  const spaces = cfg.spaces, okl = cfg.okl;
  const d = dw(640, 420, 'Floor plan: candidate spaces for the mechanical room (not to scale)');
  spaces.forEach(function (a) {
    d.shapes.push(sRect('sp-' + a.id, ox + a.x0 * s, oy + a.y0 * s, (a.x1 - a.x0) * s, (a.y1 - a.y0) * s, { weight: 3 }));
    d.shapes.push(sText(ox + a.x0 * s + 6, oy + a.y0 * s + 14, a.id, {}));
    d.shapes.push(sText(ox + (a.x0 + a.x1) / 2 * s, oy + (a.y0 + a.y1) / 2 * s + 6, (a.x1 - a.x0) + '′ × ' + (a.y1 - a.y0) + '′', { anchor: 'middle', size: 13 }));
    if (a.q) d.shapes.push(sText(ox + (a.x0 + a.x1) / 2 * s, oy + (a.y0 + a.y1) / 2 * s + 24, 'quiet', { anchor: 'middle', size: 13 }));
  });
  d.shapes.push(sNorth(ox + Wb * s + 26, oy + 20, 14));
  const ans = okl[0];
  const why = spaces.map(function (a) { return a.id + ': ' + fmtc(a.area, 0) + ' ft²' + (a.area >= areq ? '' : ' (too small)') + (a.ext ? '' : ', no exterior wall') + (a.q ? ', itself quiet' : '') + (a.nq ? ', shares a wall with a quiet space' : ''); }).join('; ');
  return hot({
    prompt: 'The plan shows the spaces of a floor of the ' + bn + ' (an invented building), each with its dimensions; spaces marked "quiet" are sensitive to noise. The mechanical room needs at least ' + tnum(areq, 0) + ' ft², must have an exterior wall for the outdoor-air louver, must not itself be a quiet space and must not share a wall of 10 ft or more with a quiet space. Click the space that meets all four conditions.',
    drawing: d, answer: ['sp-' + ans.id],
    hints: ['Find the area of each space from its dimensions, and note which ones touch the outside of the building.', 'Then remove any space that is quiet or shares a wall of 10 ft or more with a quiet space.'],
    why: 'Checking each space: ' + why + '. Only space ' + ans.id + ' meets the area, exterior wall and noise conditions.',
    meta: { kind: kind, areq: areq, W: Wb, spaces: spaces.map(function (a) { return { id: a.id, x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, q: a.q }; }) },
  });
};

// ---------- safety net: TeX thousands separators belong inside math only; in plain text they become ordinary commas ----------
function m12Plain(t) {
  if (typeof t !== 'string' || t.indexOf('{,}') < 0) return t;
  let out = '', math = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '\\' && t[i + 1] === '$') { out += '\\$'; i++; continue; }
    if (ch === '$') { math = !math; out += ch; continue; }
    if (!math && t.substr(i, 3) === '{,}') { out += ','; i += 2; continue; }
    out += ch;
  }
  return out;
}
Object.keys(G).filter(function (k) { return k.indexOf('C12-') === 0; }).forEach(function (k) {
  const f = G[k];
  G[k] = function (r) {
    const it = f(r);
    it.prompt = m12Plain(it.prompt); it.solution = m12Plain(it.solution);
    if (it.hints) it.hints = it.hints.map(m12Plain);
    if (it.choices) it.choices = it.choices.map(m12Plain);
    return it;
  };
});
