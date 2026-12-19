/* Part C12: fresh ARE-style problems for Environmental systems II (HVAC, plumbing, fire protection, electrical,
   renewable energy, lighting, controls, acoustics and integration). Every number is drawn and computed in code; people,
   firms and buildings are invented; code-like values are given in each prompt as the values to use. */

// ---------- helpers (prefix m12) ----------
const m12Bld = ['Harbor Street Library', 'Maple Court Offices', 'Cedar Flats Housing', 'Juniper Street Clinic', 'Lakeview Training Center',
  'Northgate Community College', 'Willow Run Elementary School', 'Brightwater Hotel', 'Meridian Civic Center', 'Fernwood Public Library',
  'Alder Creek Middle School', 'Granite Point Medical Office'];
function m12R(v, d) { if (d >= 0) return roundTo(v, d); const k = Math.pow(10, -d); return Math.round((v + 1e-9) / k) * k; }
// a tolerance: 0.6 of one step of the rounding, or rel times the answer when that is larger
function m12Tol(v, d, rel) { const st = Math.pow(10, -d); return String(+Math.max(0.6 * st, (rel || 0) * Math.abs(v)).toPrecision(3)); }
function m12Rnd(d, unit) {
  const u = unit ? ' ' + unit : '';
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
  if (!spread(vals, 0.03)) again();
  const f = o.fmt;
  return mc(r, { prompt: o.prompt, right: f(o.right), wrong: o.wrong.map(f), hints: o.hints, why: o.why, meta: o.meta });
}
const m12L = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
// a ceil that ignores 1e-9 noise
function m12Ceil(x) { return Math.ceil(x - 1e-9); }
// a negative number in parentheses inside a subtraction; a signed term for an addition ('+ 3.5' or '- 3.5')
function m12P(x) { return x < 0 ? '(' + x + ')' : String(x); }
function m12Sg(x, d) { return (x < 0 ? '- ' : '+ ') + fx(Math.abs(x), d); }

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
  { s: 'The Fernwood Public Works garage (an invented building) is a heated vehicle repair bay with a very high ceiling, few people, no cooling requirement, and a concrete floor slab that is being poured new. Exhaust from the vehicles is removed by a separate system.',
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
  const kind = r.pick(['air-cfm', 'water-gpm', 'ratio', 'coil-table', 'system-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'air-cfm') {
    const A = r.step(2000, 6000, 500), per = r.pick([100, 125, 150]), n = Math.round(A / per);
    const lpd = r.step(0.8, 1.2, 0.1), epd = r.step(0.8, 1.6, 0.1), env = r.step(6000, 20000, 1000), tr = 75, ts = r.pick([53, 55, 57]);
    const qp = n * 250, ql = lpd * A * 3.412, qe = epd * A * 3.412, q = qp + ql + qe + env, dT = tr - ts, cfm = q / (1.08 * dT);
    return m12Num({
      prompt: 'A tenant floor of the ' + bn + ' (an invented building) has ' + fmtc(A, 0) + ' ft² of open office with ' + n + ' people. At the peak hour each person gives off 250 Btu/h of sensible heat, the lighting uses ' + fx(lpd, 1) +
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
      prompt: 'A zone group in the ' + bn + ' (an invented building) has a sensible load of ' + tnum(q, 0) + ' Btu/h. If the load were carried by air, the supply air would be ' + dTa + '°F cooler than the room; if it were carried by chilled water, the water would warm by ' + dTw +
        '°F. Use $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$ for air and $Q = 500 \\times \\text{gpm} \\times \\Delta T$ for water, and 1 gallon = 0.1337 ft³. How many cubic feet of air must move per minute for each cubic foot of water per minute that carries the same load? Give the ratio ' + m12Rnd(0) + '.',
      v: ratio, d: 0, rel: 0.002, unit: '',
      hints: ['Find the airflow in cfm and the water flow in gpm for the same $Q$, then put both in cubic feet per minute.', 'Water in cubic feet per minute is gpm times 0.1337; divide the air volume flow by it.'],
      why: 'Air: $\\text{cfm} = ' + tnum(q, 0) + '/(1.08 \\times ' + dTa + ') = ' + fx(cfm, 1) + '$. Water: $\\text{gpm} = ' + tnum(q, 0) + '/(500 \\times ' + dTw + ') = ' + fx(gpm, 2) + '$ gpm, which is $' + fx(gpm, 2) + ' \\times 0.1337 = ' + fx(gpm * 0.1337, 3) + '$ ft³/min. The ratio is $' + fx(cfm, 1) + '/' + fx(gpm * 0.1337, 3) + ' = ' + tnum(ratio, 0) +
        '$: about two thousand times as much air volume as water volume, which is why water moves heat in small pipes and air needs large ducts.',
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
  sq(XE + 14, Y, d6[4], 214);
  d.shapes.push(sLine(520, 118, 520, Y - TH / 2, { weight: 2 }));
  sq(520, 106, d6[5], 76);
  return d;
}

G['C12-02'] = function (r) {
  const kind = r.pick(['duct-dia', 'load-equip', 'hot-duct', 'airflow-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'duct-dia') {
    const nz = r.int(2, 6), q = r.step(9000, 30000, 1500), ts = r.pick([53, 55, 57]), V = r.step(800, 1500, 100);
    const dT = 75 - ts, cfm = nz * q / (1.08 * dT), A = cfm / V, D = 24 * Math.sqrt(A / Math.PI);
    return m12Num({
      prompt: 'One air handler in the ' + bn + ' (an invented building) serves ' + nz + ' identical zones, each with a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The rooms are held at 75°F and the supply air is at ' + ts + '°F. The main supply duct is round and is sized for a velocity of ' + tnum(V, 0) +
        ' fpm. Using $\\text{cfm} = Q/(1.08\\,\\Delta T)$ and $A = \\text{cfm}/V$, find the diameter of the main duct, in inches, ' + m12Rnd(1, 'in.') + '.',
      v: D, d: 1, rel: 0.002, unit: 'in.',
      hints: ['Find the total airflow first: the sum of the zone loads over $1.08\\,\\Delta T$.', 'Divide the airflow by the velocity to get the area in ft², then use $A = \\pi D^2/4$ and convert feet to inches.'],
      why: 'The total load is $' + nz + ' \\times ' + tnum(q, 0) + ' = ' + tnum(nz * q, 0) + '$ Btu/h and $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, so $\\text{cfm} = ' + tnum(nz * q, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The area is $A = ' + tnum(cfm, 0) + '/' + tnum(V, 0) + ' = ' + fx(A, 2) +
        '$ ft². Then $D = 2\\sqrt{A/\\pi} = 2\\sqrt{' + fx(A, 2) + '/\\pi} = ' + fx(D / 12, 3) + '$ ft, or ' + fx(D, 1) + ' in.',
      meta: { kind: kind, nz: nz, q: q, ts: ts, V: V },
    });
  }
  if (kind === 'load-equip') {
    const sizes = [5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50];
    const qs = r.step(36000, 420000, 6000), dg = r.pick([20, 25, 30, 35, 40]), dT = r.pick([18, 20, 22]);
    const cfm = qs / (1.08 * dT), ql = 0.68 * cfm * dg, tons = (qs + ql) / 12000;
    let size = null;
    for (let i = 0; i < sizes.length; i++) if (sizes[i] >= tons) { size = sizes[i]; break; }
    if (size === null || tons < 3) again();
    for (let i = 0; i < sizes.length; i++) if (Math.abs(sizes[i] - tons) < 0.12) again();
    return num({
      prompt: 'The cooling coil for the main hall of the ' + bn + ' (an invented building) must cool the supply air to ' + dT + '°F below the room temperature to remove a sensible load of ' + tnum(qs, 0) + ' Btu/h. The supply air is also drier than the room air by ' + dg +
        ' grains of water per pound of dry air. Take the latent load as $Q_L = 0.68 \\times \\text{cfm} \\times \\Delta\\text{grains}$ and the sensible load as $Q_S = 1.08 \\times \\text{cfm} \\times \\Delta T$ (1 ton = 12,000 Btu/h). The manufacturer lists packaged units of ' + sizes.join(', ') +
        ' tons. Find the size of the smallest listed unit whose capacity covers the total (sensible plus latent) load. Give the size, in tons, ' + m12Rnd(1, 'ton') + '.',
      answer: size, tol: '0', unit: 'tons',
      hints: ['Find the airflow from the sensible load first; the latent load needs that airflow.', 'Add the sensible and latent loads, convert to tons, then pick the next listed size at or above it.'],
      why: 'The airflow is $\\text{cfm} = ' + tnum(qs, 0) + '/(1.08 \\times ' + dT + ') = ' + tnum(cfm, 0) + '$. The latent load is $0.68 \\times ' + tnum(cfm, 0) + ' \\times ' + dg + ' = ' + tnum(ql, 0) + '$ Btu/h, so the total is $' + tnum(qs + ql, 0) + '$ Btu/h, or $' + fx(tons, 2) + '$ tons. The smallest listed unit at or above that is ' + size +
        ' tons. A unit chosen from the sensible load alone ($' + fx(qs / 12000, 2) + '$ tons) would be too small to dehumidify.',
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
      wtxt = 'Each segment carries the sum of the diffusers beyond it. The two upper diffusers give ' + S[4] + ' cfm, the two lower ones ' + S[5] + ' cfm and the two at the end ' + S[3] + ' cfm; the segment after the lower branch carries ' + S[3] + ' + ' + S[5] + ' = ' + S[2] + ' cfm, and the segment at the air handler carries all six, ' + S[1] + ' cfm. The segment that carries ' + S[t] + ' cfm is the one marked ' + ans.slice(-1) + '.';
    } else {
      const c = [[3, S[3]], [4, S[4]], [5, S[5]]].sort(function (a, b) { return b[1] - a[1]; });
      if (c[0][1] - c[1][1] < 50) again();
      ans = ids[c[0][0] - 1];
      ptxt = 'Of the three segments that serve diffusers directly (the upper branch, the lower branch and the end section), click the one that carries the most air.';
      wtxt = 'Add the diffusers each segment serves: the upper branch carries ' + S[4] + ' cfm, the lower branch ' + S[5] + ' cfm and the end section ' + S[3] + ' cfm. The largest is ' + c[0][1] + ' cfm, in the segment marked ' + ans.slice(-1) + '. The segments nearer the air handler carry more, but they do not serve diffusers directly.';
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
  const dT = 75 - ts, right = q / (1.08 * dT), e1 = q / (500 * dT), e2 = q / (1.08 * (to - ts)), e3 = q / (0.68 * dT);
  return m12Mc(r, {
    prompt: 'A conference room has a sensible cooling load of ' + tnum(q, 0) + ' Btu/h. The room is held at 75°F, the supply air is at ' + ts + '°F and the outdoor air is at ' + to + '°F. What supply airflow does the room need, to the nearest 10 cfm?',
    right: m12R(right, -1), wrong: [m12R(e1, -1), m12R(e2, -1), m12R(e3, -1)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
    hints: ['The airflow depends on the temperature difference between the room and the supply air.', 'Check which constant belongs to air and sensible heat: it is not the one for water or for latent heat.'],
    why: 'For sensible heat in air, $\\text{cfm} = Q/(1.08\\,\\Delta T)$ with $\\Delta T = 75 - ' + ts + ' = ' + dT + '$°F, which gives ' + fmtc(m12R(right, -1), 0) + ' cfm. ' + fmtc(m12R(e1, -1), 0) + ' cfm uses 500, the constant for water; ' + fmtc(m12R(e2, -1), 0) + ' cfm uses the outdoor temperature in place of the room temperature; ' +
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
  const kind = r.pick(['voz', 'vbz-table', 'ach', 'oa-fraction', 'vent-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'voz' || kind === 'vent-mc') {
    const T = r.pick(m12Vt), A = r.step(600, 3000, 100), P = Math.max(4, Math.round(A / T.pp)), Ez = r.pick([0.8, 0.9, 1.0]);
    const vbz = T.rp * P + T.ra * A, voz = vbz / Ez;
    const intro = 'A ' + T.n + ' in the ' + bn + ' (an invented building) has ' + fmtc(A, 0) + ' ft² of floor area and is designed for ' + P + ' people. For this problem use a people rate $R_p = ' + T.rp + '$ cfm per person, an area rate $R_a = ' + T.ra + '$ cfm per ft² and a zone air distribution effectiveness $E_z = ' + fx(Ez, 1) + '$, with $V_{bz} = R_p P_z + R_a A_z$ and $V_{oz} = V_{bz}/E_z$.';
    if (kind === 'voz') {
      return m12Num({
        prompt: intro + ' Find the outdoor airflow the zone needs, $V_{oz}$, in cfm, ' + m12Rnd(0) + '.',
        v: voz, d: 0, unit: 'cfm',
        hints: ['First find the breathing-zone airflow $V_{bz}$ from the people and the area.', 'Then divide by the zone air distribution effectiveness: a lower $E_z$ means more outdoor air is needed.'],
        why: '$V_{bz} = ' + T.rp + ' \\times ' + P + ' + ' + T.ra + ' \\times ' + tnum(A, 0) + ' = ' + fx(T.rp * P, 1) + ' + ' + fx(T.ra * A, 1) + ' = ' + fx(vbz, 1) + '$ cfm. Then $V_{oz} = ' + fx(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + fx(voz, 1) + '$ cfm, which is ' + fmtc(m12R(voz, 0), 0) + ' cfm.',
        meta: { kind: kind, rp: T.rp, ra: T.ra, P: P, A: A, Ez: Ez },
      });
    }
    const e1 = T.rp * P / Ez, e2 = (T.rp * P + T.ra * A * 0.0929) / Ez, e3 = vbz * Ez;
    return m12Mc(r, {
      prompt: intro + ' How much outdoor air does the zone need, to the nearest whole cfm?',
      right: m12R(voz, 0), wrong: [m12R(e1, 0), m12R(e2, 0), m12R(e3, 0)], fmt: function (v) { return fmtc(v, 0) + ' cfm'; },
      hints: ['The zone needs air for its people and also for its floor area.', 'A distribution effectiveness below 1 raises the outdoor air required.'],
      why: '$V_{bz} = ' + fx(vbz, 1) + '$ cfm and $V_{oz} = ' + fx(vbz, 1) + '/' + fx(Ez, 1) + ' = ' + fx(voz, 1) + '$ cfm, so ' + fmtc(m12R(voz, 0), 0) + ' cfm is right. ' + fmtc(m12R(e1, 0), 0) + ' cfm counts only the people rate; ' + fmtc(m12R(e2, 0), 0) + ' cfm puts the area in square meters into a rate written per ft²; ' +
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
      why: data.map(function (w) { return w.n + ': $' + w.rp + ' \\times ' + w.P + ' + ' + w.ra + ' \\times ' + tnum(w.A, 0) + ' = ' + fx(w.rp * w.P + w.ra * w.A, 1) + '$, so ' + w.v + ' cfm'; }).join('; ') + '. The total of the rounded values is ' + tot + ' cfm.',
      meta: { kind: kind, rows: data.map(function (w) { return { rp: w.rp, ra: w.ra, A: w.A, P: w.P }; }) },
    });
  }
  if (kind === 'ach') {
    const L = r.step(20, 50, 2), W = r.step(16, 36, 2), H = r.pick([9, 10, 12]), c1 = r.step(300, 900, 50), c2 = r.step(300, 900, 50), c3 = r.pick([0, 0, r.step(200, 600, 50)]);
    const cfm = c1 + c2 + c3, ach = cfm * 60 / (L * W * H);
    const diff = [c1, c2].concat(c3 ? [c3] : []);
    return m12Num({
      prompt: 'A laboratory in the ' + bn + ' (an invented building) is ' + L + ' ft by ' + W + ' ft with a ' + H + ' ft ceiling. It has ' + diff.length + ' supply diffusers delivering ' + diff.join(' cfm, ').replace(/, (\d+)$/, ' cfm and $1') + ' cfm. Find the air changes per hour, ' + m12Rnd(1) + '.',
      v: ach, d: 1,
      hints: ['Find the room volume in ft³ and the total supply airflow in cfm.', 'Air changes per hour = airflow in cfm times 60, divided by the volume.'],
      why: 'The volume is $' + L + ' \\times ' + W + ' \\times ' + H + ' = ' + tnum(L * W * H, 0) + '$ ft³ and the supply is $' + diff.join(' + ') + ' = ' + cfm + '$ cfm. $\\text{ACH} = ' + cfm + ' \\times 60/' + tnum(L * W * H, 0) + ' = ' + fx(ach, 2) + '$, or ' + fx(ach, 1) + ' air changes per hour. Forgetting the 60 would give the changes per minute.',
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
    prompt: 'An air handler in the ' + bn + ' (an invented building) serves ' + nz + ' zones whose required outdoor airflows are ' + zs.join(', ') + ' cfm. For this problem the outdoor air intake must equal the sum of the zone values, and the supply fan delivers ' + tnum(S, 0) + ' cfm. What fraction of the supply air is outdoor air? Give the answer as a percent, ' + m12Rnd(1, '%') + '.',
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
    why: 'COP falls as the lift (the temperature difference between the source and the delivered heat) grows, so low-temperature delivery raises it. Water at 180°F doubles the lift and lowers the COP; resistance strips have a COP of exactly 1, the lowest of the three; a colder source, like the shaded court, raises the lift as well.' },
  { s: 'The Cedar Flats Housing (an invented 40-unit apartment building) will replace its gas boilers with air-source heat pumps. Which statement describes what the architect must plan for?',
    right: 'Room for added electrical service and panel capacity, outdoor units with clearances and a sound review, and a check of the coldest hours of the year, when the COP is lowest',
    wrong: ['Size the new electrical service from the old boiler input in Btu/h converted to kilowatts, because the energy is the same',
      'No outdoor space is needed, because heat pumps make no noise and need no airflow',
      'The COP stays the same on the coldest day, so only the average winter day needs checking'],
    why: 'Electrification moves the heating load onto the electrical system, so the service, panels, outdoor units and their sound all need space and review, and the design must be checked when the COP is lowest. The boiler input in Btu/h includes its combustion losses and is not the heat pump\'s electric input (output divided by COP); outdoor units move large volumes of air and do make noise; the COP falls as the outdoor air gets colder, so the coldest day governs.' },
];

G['C12-04'] = function (r) {
  const kind0 = r.pick(['erv-temp', 'erv-heat', 'erv-coil', 'hp-input', 'hp-input', 'cost-table', 'mc']);
  const bn = r.pick(m12Bld);
  const kind = kind0 === 'mc' ? r.pick(['hp-mc', 'erv-mc', 'electrify-mc']) : kind0;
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
    const e1 = eps * (Tr - To), e2 = Tr - eps * (Tr - To), e3 = (To + Tr) / 2;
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
      why: 'Furnace: $' + tnum(Q, 0) + '/(' + fx(eff, 2) + ' \\times 100{,}000) = ' + tnum(Q / (eff * 1e5), 1) + '$ therms, or ' + tnum(therm, 0) + ', costing ' + usd(cg, 0) + '. Heat pump: $' + tnum(Q, 0) + '/3412 = ' + tnum(Q / 3412, 0) + '$ kWh of heat, and dividing by the COP gives $' + tnum(Q / (3412 * cop), 0) + '$, or ' + tnum(kwh, 0) + ' kWh, costing ' + usd(ce, 0) + '. The saving is ' + usd(cg, 0) + ' minus ' + usd(ce, 0) + ', or ' + usd(sv, 0) + '.',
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
      why: 'Delivered heat is $' + tnum(Q, 0) + '/3412 = ' + tnum(Q / 3412, 0) + '$ kWh, and dividing by the COP gives $' + tnum(Q / (3412 * cop), 0) + '$ kWh, costing ' + usd(right, 0) + '. ' + usd(e1, 0) + ' leaves out the COP, as if the heat were made by resistance heating; ' + usd(e2, 0) + ' multiplies by the COP instead of dividing; ' + usd(e3, 0) + ' treats 1,000 Btu as a kWh and so mixes up the units.',
      meta: { kind: kind, Qm: Qm, cop: cop, pe: pe },
    });
  }
  const k = r.int(0, m12Elec.length - 1), S = m12Elec[k];
  return mc(r, { prompt: S.s, right: S.right, wrong: S.wrong, hints: ['Think about what the COP depends on and where the electricity now has to come from.', 'Test each statement against how a heat pump moves heat and what it adds to the building.'], why: S.why, meta: { kind: kind, scenario: k } });
};

// ---------- C12-05 Plumbing ----------
const m12Fx = [['lavatory', 1], ['water closet', 3], ['shower', 2], ['kitchen sink', 1.5], ['dishwasher', 1.5], ['clothes washer', 2], ['urinal', 3], ['service sink', 3]];
const m12Dem = [[20, 15], [40, 24], [60, 31], [80, 37], [100, 42], [150, 54]];
function m12Interp(tab, x) {
  for (let i = 0; i < tab.length - 1; i++) if (x >= tab[i][0] && x <= tab[i + 1][0]) return tab[i][1] + (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]) * (tab[i + 1][1] - tab[i][1]);
  return null;
}
// a riser diagram: floors at heights hs (ft above the main); fixtures [{id, floor, slot}]
function m12RiserFig(hs, fx6) {
  const d = dw(680, 420, 'Cold water riser diagram (not to scale)');
  const sc = 5.2, yb = 388, X0 = 150;
  const yy = function (h) { return yb - h * sc; };
  d.shapes.push(sLine(X0, yb, X0, yy(hs[hs.length - 1]) - 14, { weight: 4 }));
  d.shapes.push(sLine(20, yb, X0, yb, { weight: 4 }));
  d.shapes.push(sText(20, yb - 14, 'Street main (0′)', {}));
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
  const kind = r.pick(['fu-table', 'pressure', 'drain-fall', 'heater', 'riser-hot', 'pressure-mc']);
  const bn = r.pick(m12Bld);
  if (kind === 'fu-table') {
    const fxs = r.shuffle(m12Fx).slice(0, 5).map(function (f) { return { n: f[0], u: f[1], c: r.int(2, 12) }; });
    const tot = fxs.reduce(function (s, f) { return s + f.c * f.u; }, 0);
    if (tot < 25 || tot > 140) again();
    const gpm = m12Interp(m12Dem, tot), g1 = m12R(gpm, 1);
    const rows = fxs.map(function (f) { return [f.n, String(f.c), fx(f.u, 1), { v: f.c * f.u, tol: 0 }]; });
    rows.push(['Total fixture units', '', '', { v: tot, tol: 0 }]);
    rows.push(['Design demand from the table (gpm)', '', '', { v: g1, tol: 0.06 }]);
    return tb({
      prompt: 'The ' + bn + ' (an invented building) has the fixtures below. For this problem the fixture-unit values are in the table. The design demand is read from this table by straight-line interpolation between neighboring entries: ' +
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
    const e1 = Ps - lm - lb - lf, e2 = Ps - h / 2.31 * 0 - h / 0.433 - lm - lb - lf, e3 = Ps - dh;
    const e2b = Ps - h / 0.433 * 0.001 * 0 - dh * 2 - lm - lb - lf;
    return m12Mc(r, {
      prompt: intro + ' What pressure is available at the fixture, to the nearest 0.1 psi?',
      right: m12R(avail, 1), wrong: [m12R(e1, 1), m12R(e2b, 1), m12R(e3, 1)], fmt: function (v) { return fx(v, 1) + ' psi'; },
      hints: ['Water pressure falls as the water climbs and as it passes devices.', 'Count the height loss once, at 0.433 psi per foot, and then every device loss.'],
      why: 'The height costs $0.433 \\times ' + h + ' = ' + fx(dh, 1) + '$ psi, so $' + Ps + ' - ' + fx(dh, 1) + ' - ' + (lm + lb + lf) + ' = ' + fx(avail, 1) + '$ psi. ' + fx(e1, 1) + ' psi leaves out the height; ' + fx(e2b, 1) + ' psi counts the height loss twice; ' + fx(e3, 1) + ' psi leaves out the meter, backflow preventer and friction.',
      meta: { kind: kind, Ps: Ps, h: h, lm: lm, lb: lb, lf: lf },
    });
  }
  if (kind === 'drain-fall') {
    const s1 = r.pick([1 / 8, 1 / 4]), s2 = r.pick([1 / 8, 1 / 4]), L1 = r.step(20, 80, 5), L2 = r.step(20, 90, 5), e0 = r.step(98, 106, 0.25);
    const fall = (L1 * s1 + L2 * s2), e1 = e0 - fall / 12;
    const sl = function (s) { return s === 0.25 ? '1/4' : '1/8'; };
    const d = dw(640, 220, 'Building drain, profile (vertical scale exaggerated, not to scale)');
    d.shapes.push(sPline(null, [[60, 70], [300, 100], [580, 140]], { weight: 4 }));
    d.shapes.push(sLine(60, 70, 60, 170, { weight: 1, dash: true })); d.shapes.push(sLine(300, 100, 300, 170, { weight: 1, dash: true })); d.shapes.push(sLine(580, 140, 580, 170, { weight: 1, dash: true }));
    d.shapes.push(sDim(60, 190, 300, 190, L1 + ' ft at ' + sl(s1) + ' in. per ft', 0)); d.shapes.push(sDim(300, 190, 580, 190, L2 + ' ft at ' + sl(s2) + ' in. per ft', 0));
    d.shapes.push(sText(60, 50, 'Invert ' + fx(e0, 2) + ' ft', {})); d.shapes.push(sText(580, 120, 'Invert ?', { anchor: 'end' }));
    return m12Num({
      prompt: 'A building drain at the ' + bn + ' (an invented building) leaves the stack with its invert (the inside bottom of the pipe) at elevation ' + fx(e0, 2) + ' ft. It runs ' + L1 + ' ft at a slope of ' + sl(s1) + ' in. per foot, then ' + L2 + ' ft at ' + sl(s2) + ' in. per foot to the street sewer. The figure shows the two runs (the slopes are exaggerated).' + fig(d) +
        'Find the invert elevation where the drain meets the sewer, in feet, ' + m12Rnd(2, 'ft') + '.',
      v: e1, d: 2, unit: 'ft',
      hints: ['Find the fall of each run in inches: length times slope.', 'Add the falls, convert inches to feet, and subtract from the starting invert.'],
      why: 'The first run falls $' + L1 + ' \\times ' + sl(s1) + ' = ' + fx(L1 * s1, 2) + '$ in. and the second $' + L2 + ' \\times ' + sl(s2) + ' = ' + fx(L2 * s2, 2) + '$ in., a total of $' + fx(fall, 2) + '$ in., or $' + fx(fall / 12, 3) + '$ ft. The downstream invert is $' + fx(e0, 2) + ' - ' + fx(fall / 12, 3) + ' = ' + fx(e1, 3) + '$ ft, which is ' + fx(e1, 2) + ' ft. Dividing by 12 only once for each run would give the same result; forgetting to convert inches to feet would drop the invert by dozens of feet.',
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
    why: 'Available pressure = ' + Ps + ' - 0.433 × height - loss. ' + ord.map(function (f) { return f.id + ': ' + Ps + ' - ' + fx(0.433 * hs[f.floor], 1) + ' - ' + f.loss + ' = ' + fx(f.avail, 1) + ' psi'; }).join('; ') + '. The lowest is fixture ' + sorted[0].id + ' at ' + fx(sorted[0].avail, 1) + ' psi: the highest fixture is not automatically the weakest, because a fixture on a lower level with a larger loss can have less pressure.',
    meta: { kind: kind, Ps: Ps, hs: hs, fixtures: f6.map(function (f) { return { id: f.id, floor: f.floor, loss: f.loss }; }) },
  });
};
