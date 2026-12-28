/* Earth and Climate Science Learning Foundation — the JavaScript twin of src/earth.py, for the tools page and the generators of
   fresh problems. Every function has the name (in camel case), the formula, the units and the constants of the Python one, and
   tests/earthlib_test.py holds the two to the same values. Tables marked "generated" come from earth.py: run
   python3 scripts/make_earthlib_tables.py after changing them there. */
(function (root) {
  'use strict';
  const GRAVITY = 9.80665, EARTH_RADIUS = 6371.0, OMEGA = 7.2921e-5, G_NEWTON = 6.6743e-11, SOLAR_CONSTANT = 1361.0, STEFAN_BOLTZMANN = 5.670374419e-8,
    R_DRY = 287.0, CP_AIR = 1004.0, LATENT_VAPORIZATION = 2.5e6, EPSILON = 0.622, ZERO_CELSIUS = 273.15, KAPPA = R_DRY / CP_AIR, GTC_PER_PPM = 2.124, U238_U235 = 137.818;
  /* tables generated from earth.py */
  const SCALE = [["Holocene","Quaternary","Cenozoic",0.0117],["Pleistocene","Quaternary","Cenozoic",2.58],["Pliocene","Neogene","Cenozoic",5.333],["Miocene","Neogene","Cenozoic",23.04],["Oligocene","Paleogene","Cenozoic",33.9],["Eocene","Paleogene","Cenozoic",56.0],["Paleocene","Paleogene","Cenozoic",66.0],["Late Cretaceous","Cretaceous","Mesozoic",100.5],["Early Cretaceous","Cretaceous","Mesozoic",143.1],["Late Jurassic","Jurassic","Mesozoic",161.5],["Middle Jurassic","Jurassic","Mesozoic",174.7],["Early Jurassic","Jurassic","Mesozoic",201.4],["Late Triassic","Triassic","Mesozoic",237.0],["Middle Triassic","Triassic","Mesozoic",247.0],["Early Triassic","Triassic","Mesozoic",251.902],["Lopingian","Permian","Paleozoic",259.857],["Guadalupian","Permian","Paleozoic",274.4],["Cisuralian","Permian","Paleozoic",298.9],["Pennsylvanian","Carboniferous","Paleozoic",323.4],["Mississippian","Carboniferous","Paleozoic",358.86],["Late Devonian","Devonian","Paleozoic",382.31],["Middle Devonian","Devonian","Paleozoic",393.47],["Early Devonian","Devonian","Paleozoic",419.62],["Pridoli","Silurian","Paleozoic",422.7],["Ludlow","Silurian","Paleozoic",426.7],["Wenlock","Silurian","Paleozoic",432.9],["Llandovery","Silurian","Paleozoic",443.1],["Late Ordovician","Ordovician","Paleozoic",458.2],["Middle Ordovician","Ordovician","Paleozoic",471.3],["Early Ordovician","Ordovician","Paleozoic",486.85],["Furongian","Cambrian","Paleozoic",497.0],["Miaolingian","Cambrian","Paleozoic",506.5],["Series 2","Cambrian","Paleozoic",521.0],["Terreneuvian","Cambrian","Paleozoic",538.8],["","Ediacaran","Neoproterozoic",635.0],["","Cryogenian","Neoproterozoic",720.0],["","Tonian","Neoproterozoic",1000.0],["","Stenian","Mesoproterozoic",1200.0],["","Ectasian","Mesoproterozoic",1400.0],["","Calymmian","Mesoproterozoic",1600.0],["","Statherian","Paleoproterozoic",1800.0],["","Orosirian","Paleoproterozoic",2050.0],["","Rhyacian","Paleoproterozoic",2300.0],["","Siderian","Paleoproterozoic",2500.0],["","","Neoarchean",2800.0],["","","Mesoarchean",3200.0],["","","Paleoarchean",3600.0],["","","Eoarchean",4031.0],["","","Hadean",4567.0]];   // epoch, period, era, age of the base in millions of years
  const WENTWORTH = [[256,"boulder"],[64,"cobble"],[4,"pebble"],[2,"granule"],[1,"very coarse sand"],[0.5,"coarse sand"],[0.25,"medium sand"],[0.125,"fine sand"],[0.0625,"very fine sand"],[0.00390625,"silt"],[0,"clay"]];
  const DECAY = {"U238": 1.55125e-10, "U235": 9.8485e-10, "Th232": 4.9475e-11, "K40": 5.543e-10, "Rb87": 1.3972e-11, "Sm147": 6.524e-12, "Lu176": 1.867e-11, "Re187": 1.666e-11}, TIDES = {"M2": 12.4206012, "S2": 12.0, "N2": 12.65834751, "K2": 11.96723606, "K1": 23.93447213, "O1": 25.81933871, "P1": 24.06588766, "Q1": 26.86835};
  /* end tables */
  const PI = Math.PI, rad = (x) => x * PI / 180, deg = (x) => x * 180 / PI, sum = (a) => a.reduce((s, v) => s + v, 0), mod = (a, n) => ((a % n) + n) % n;
  function bisect(f, lo, hi, tol, steps) {
    let flo = f(lo); const fhi = f(hi);
    if (flo === 0) return lo;
    if (fhi === 0) return hi;
    if ((flo > 0) === (fhi > 0)) throw new Error('No solution between ' + lo + ' and ' + hi + '.');
    for (let k = 0; k < (steps || 200); k++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if (fm === 0 || Math.abs(hi - lo) < (tol || 1e-13) * Math.max(1, Math.abs(mid))) return mid;
      if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    return (lo + hi) / 2;
  }
  // complementary error function (W. J. Cody's rational approximations through a continued fraction for large x)
  function erfc(x) {
    const a = Math.abs(x); let r;
    if (a < 2.5) {                       // Maclaurin series of erf
      let term = a, s = a;
      for (let n = 1; n < 120; n++) { term *= -a * a / n; const add = term / (2 * n + 1); s += add; if (Math.abs(add) < 1e-18 * Math.abs(s)) break; }
      r = 1 - 2 / Math.sqrt(PI) * s;
    } else {                             // continued fraction, evaluated from the far end
      let f = 0;
      for (let k = 90; k > 0; k--) f = k / 2 / (a + f);
      r = Math.exp(-a * a) / Math.sqrt(PI) / (a + f);
    }
    return x >= 0 ? r : 2 - r;
  }

  // ---------- time ----------
  const decayConstant = (halfLife) => Math.LN2 / halfLife;
  const fractionLeft = (t, halfLife) => Math.pow(0.5, t / halfLife);
  const decayAge = (dp, lam, branch) => Math.log(1 + dp / (branch || 1)) / lam;
  const radiocarbonAge = (f) => -8033 * Math.log(f);
  function isochron(parent, daughter, lam) {
    const f = linearFit(parent, daughter);
    return { slope: f.slope, initial: f.intercept, age: Math.log(1 + f.slope) / lam, sSlope: f.sSlope, sInitial: f.sIntercept, sAge: f.sSlope / (1 + f.slope) / lam, r2: f.r2 };
  }
  const concordia = (age) => [Math.exp(DECAY.U235 * age) - 1, Math.exp(DECAY.U238 * age) - 1];
  const age206238 = (r) => Math.log(1 + r) / DECAY.U238, age207235 = (r) => Math.log(1 + r) / DECAY.U235;
  const age207206 = (ratio, u) => bisect((t) => { const c = concordia(t); return c[0] / c[1] / (u || U238_U235) - ratio; }, 1e5, 4.6e9);
  function whenParts(ma) {
    if (!(ma >= 0 && ma <= 4567)) throw new Error('Give an age between 0 and 4,567 million years.');
    const r = SCALE.find((s) => ma <= s[3]), base = r[3];
    const eon = base <= 538.8 ? 'Phanerozoic' : base <= 2500 ? 'Proterozoic' : base <= 4031 ? 'Archean' : 'Hadean';
    return { epoch: r[0], period: r[1], era: r[2], eon: eon, base: base };
  }
  function when(ma) {
    const w = whenParts(ma);
    if (w.eon === 'Hadean') return 'Hadean eon';
    const out = [];
    if (w.epoch) out.push(w.epoch + ' epoch');
    if (w.period && w.epoch.indexOf(w.period) < 0) out.push(w.period + ' period');
    return out.concat([w.era + ' era', w.eon + ' eon']).join(', ');
  }

  // ---------- grains and flow ----------
  const wentworth = (mm) => WENTWORTH.find((w) => mm >= w[0])[1];
  function settlingVelocity(mm, rhoS, rho, nu) {
    rho = rho || 1000; const d = mm / 1000, r = ((rhoS || 2650) - rho) / rho;
    return r * GRAVITY * d * d / (18 * (nu || 1e-6) + Math.sqrt(0.75 * r * GRAVITY * d * d * d));
  }
  const bedShear = (h, S, rho) => (rho || 1000) * GRAVITY * h * S;
  const shields = (tau, mm, rhoS, rho) => tau / (((rhoS || 2650) - (rho || 1000)) * GRAVITY * mm / 1000);
  const manning = (n, R, S, us) => (us ? 1.49 : 1) / n * Math.pow(R, 2 / 3) * Math.sqrt(S);
  const froude = (v, h) => v / Math.sqrt(GRAVITY * h);
  const streamPower = (Q, S, rho) => (rho || 1000) * GRAVITY * Q * S;

  // ---------- structure ----------
  const lineVec = (trend, plunge) => { const t = rad(trend), p = rad(plunge); return [Math.cos(p) * Math.cos(t), Math.cos(p) * Math.sin(t), Math.sin(p)]; };   // north, east, down
  function vecLine(v) {
    const n = Math.sqrt(sum(v.map((x) => x * x)));
    v = v.map((x) => x / n);
    if (v[2] < 0 || (v[2] === 0 && v[0] < 0)) v = v.map((x) => -x);
    const plunge = deg(Math.asin(Math.max(-1, Math.min(1, v[2])))), trend = mod(deg(Math.atan2(v[1], v[0])), 360);
    return [Math.abs(trend - 360) < 1e-9 ? 0 : trend, plunge];
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const apparentDip = (dip, ang) => deg(Math.atan(Math.tan(rad(dip)) * Math.sin(rad(ang))));
  const pole = (strike, dip) => [mod(strike - 90, 360), 90 - dip];
  const planeOfPole = (trend, plunge) => [mod(trend + 90, 360), 90 - plunge];
  const intersection = (s1, d1, s2, d2) => vecLine(cross(lineVec.apply(null, pole(s1, d1)), lineVec.apply(null, pole(s2, d2))));
  function threePoint(p1, p2, p3) {
    let n = cross(p2.map((v, i) => v - p1[i]), p3.map((v, i) => v - p1[i]));
    if (n.every((x) => Math.abs(x) < 1e-12)) throw new Error('The three points lie on one line.');
    if (n[2] < 0) n = n.map((x) => -x);
    const hz = Math.hypot(n[0], n[1]);
    return hz < 1e-12 ? [0, 0] : [mod(mod(deg(Math.atan2(n[0], n[1])), 360) - 90, 360), deg(Math.atan2(hz, n[2]))];
  }
  function eigen(matrix) {               // real symmetric, Jacobi rotations; values ascending with their unit vectors
    const n = matrix.length, A = matrix.map((r) => r.slice()), V = A.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
    for (let s = 0; s < 100; s++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-22) break;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = th !== 0 ? Math.sign(th) / (Math.abs(th) + Math.sqrt(th * th + 1)) : 1, c = 1 / Math.sqrt(t * t + 1), sn = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - sn * b; A[k][q] = sn * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - sn * b; A[q][k] = sn * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - sn * b; V[k][q] = sn * a + c * b; }
      }
    }
    const order = A.map((_, i) => i).sort((i, j) => A[i][i] - A[j][j]);
    return { values: order.map((i) => A[i][i]), vectors: order.map((i) => V.map((r) => r[i])) };
  }
  function foldAxis(planes) {
    const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    planes.forEach((p) => { const v = lineVec.apply(null, pole(p[0], p[1])); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i][j] += v[i] * v[j]; });
    const e = eigen(m);
    return Object.assign(vecLine(e.vectors[0]), { shares: e.values.map((x) => x / planes.length) });
  }
  const mohr = (s1, s3, th) => { const c = (s1 + s3) / 2, r = (s1 - s3) / 2; return [c + r * Math.cos(2 * rad(th)), r * Math.sin(2 * rad(th))]; };
  const coulombStrength = (sn, c, phi, pw) => c + (sn - (pw || 0)) * Math.tan(rad(phi));
  const failureS1 = (s3, c, phi) => { const n = Math.pow(Math.tan(rad(45 + phi / 2)), 2); return s3 * n + 2 * c * Math.sqrt(n); };
  function infiniteSlope(c, phi, gam, z, slope, m, gw) {
    const b = rad(slope);
    return (c + (gam - (m || 0) * (gw == null ? 9.81 : gw)) * z * Math.pow(Math.cos(b), 2) * Math.tan(rad(phi))) / (gam * z * Math.sin(b) * Math.cos(b));
  }

  // ---------- plates and earthquakes ----------
  function distance(la1, lo1, la2, lo2) {
    const a = Math.pow(Math.sin(rad(la2 - la1) / 2), 2) + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.pow(Math.sin(rad(lo2 - lo1) / 2), 2);
    return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function plateVelocity(la, lo, pla, plo, rate) {
    const w = [Math.cos(rad(pla)) * Math.cos(rad(plo)), Math.cos(rad(pla)) * Math.sin(rad(plo)), Math.sin(rad(pla))];
    const r = [Math.cos(rad(la)) * Math.cos(rad(lo)), Math.cos(rad(la)) * Math.sin(rad(lo)), Math.sin(rad(la))], v = cross(w, r), k = rad(rate) * EARTH_RADIUS;
    const east = -Math.sin(rad(lo)) * v[0] + Math.cos(rad(lo)) * v[1];
    const north = -Math.sin(rad(la)) * Math.cos(rad(lo)) * v[0] - Math.sin(rad(la)) * Math.sin(rad(lo)) * v[1] + Math.cos(rad(la)) * v[2];
    return [Math.abs(k) * Math.hypot(east, north), mod(deg(Math.atan2(k * east, k * north)), 360)];
  }
  const seismicMoment = (km2, slip, mu) => (mu || 3e10) * km2 * 1e6 * slip;
  const momentMagnitude = (m0) => 2 / 3 * (Math.log10(m0) - 9.1), momentOf = (m) => Math.pow(10, 1.5 * m + 9.1), quakeEnergy = (m) => Math.pow(10, 1.5 * m + 4.8);
  const spDistance = (s, vp, vs) => { vp = vp || 6; vs = vs || 3.5; return s * vp * vs / (vp - vs); };
  function leastSquares(A, b) {
    const n = A[0].length, M = [];
    for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(sum(A.map((r) => r[i] * r[j]))); M[i].push(sum(A.map((r, k) => r[i] * b[k]))); }
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) < 1e-300) throw new Error('The problem has no single solution.');
      const t = M[i]; M[i] = M[p]; M[p] = t;
      for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; if (f) M[k] = M[k].map((a, q) => a - f * M[i][q]); }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  // the epicenter and the origin time from P arrivals [(x km, y km, seconds)] at a constant speed, by repeated least squares
  function locate(st, vp, depth) {
    vp = vp || 6; depth = depth || 0;
    let x = sum(st.map((s) => s[0])) / st.length + 0.1, y = sum(st.map((s) => s[1])) / st.length + 0.1, t0 = Math.min.apply(null, st.map((s) => s[2])) - 1;
    for (let k = 0; k < 60; k++) {
      const A = [], b = [];
      st.forEach((s) => { const r = Math.sqrt(Math.pow(x - s[0], 2) + Math.pow(y - s[1], 2) + depth * depth) || 1e-9; A.push([(x - s[0]) / r / vp, (y - s[1]) / r / vp, 1]); b.push(s[2] - t0 - r / vp); });
      const d = leastSquares(A, b); x += d[0]; y += d[1]; t0 += d[2];
      if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-10) break;
    }
    const res = st.map((s) => s[2] - t0 - Math.sqrt(Math.pow(x - s[0], 2) + Math.pow(y - s[1], 2) + depth * depth) / vp);
    return { x: x, y: y, t0: t0, rms: Math.sqrt(sum(res.map((r) => r * r)) / res.length) };
  }
  const refractionDepth = (v1, v2, o) => (o.crossover != null ? o.crossover / 2 * Math.sqrt((v2 - v1) / (v2 + v1)) : o.intercept * v1 * v2 / (2 * Math.sqrt(v2 * v2 - v1 * v1)));
  const gravitySphere = (x, z, r, drho) => G_NEWTON * 4 / 3 * PI * r * r * r * drho * z / Math.pow(x * x + z * z, 1.5) * 1e5;
  const isostaticRoot = (h, rc, rm) => h * (rc || 2800) / ((rm || 3300) - (rc || 2800));
  const seafloorDepth = (age, ridge) => (ridge == null ? 2500 : ridge) + 350 * Math.sqrt(age);

  // ---------- water ----------
  function wellFunction(u) {
    if (!(u > 0)) throw new Error('u must be positive.');
    if (u < 1) { let s = -0.5772156649015329 - Math.log(u), t = 1; for (let k = 1; k < 60; k++) { t *= -u / k; s -= t / k; } return s; }
    let f = 0; for (let k = 60; k > 0; k--) f = k / (1 + k / (u + f));
    return Math.exp(-u) / (u + f);
  }
  const theis = (Q, T, S, r, t) => Q * wellFunction(r * r * S / (4 * T * t)) / (4 * PI * T);
  const cooperJacobT = (Q, ds) => 2.302585093 * Q / (4 * PI * ds);
  const thiemT = (Q, r1, h1, r2, h2) => Q * Math.log(r2 / r1) / (2 * PI * (h2 - h1));
  const effectiveConductivity = (K, b, across) => (across ? sum(b) / sum(b.map((v, i) => v / K[i])) : sum(b.map((v, i) => v * K[i])) / sum(b));
  const retardation = (Kd, rhoB, n) => 1 + rhoB * Kd / n;
  function ogataBanks(x, t, v, D, c0) {
    const q = 2 * Math.sqrt(D * t), a = (x - v * t) / q, b = (x + v * t) / q, e = v * x / D;
    const second = e < 700 ? Math.exp(e) * erfc(b) : Math.exp(e - b * b) / (b * Math.sqrt(PI));
    return (c0 == null ? 1 : c0) / 2 * (erfc(a) + second);
  }
  const curveNumberRunoff = (P, CN, us) => { const S = us ? 1000 / CN - 10 : 25400 / CN - 254, Ia = 0.2 * S; return P <= Ia ? 0 : Math.pow(P - Ia, 2) / (P - Ia + S); };
  const returnPeriod = (vals) => vals.slice().sort((a, b) => b - a).map((x, i, v) => [x, i + 1, (v.length + 1) / (i + 1)]);
  const risk = (T, n) => 1 - Math.pow(1 - 1 / T, n);
  const normalQuantile = (p) => { if (!(p > 0 && p < 1)) throw new Error('p is between 0 and 1.'); return bisect((z) => 0.5 * erfc(-z / Math.SQRT2) - p, -9, 9); };
  function logPearson(peaks, T, skew) {
    const x = peaks.map((p) => Math.log10(p)), n = x.length, m = sum(x) / n, s = Math.sqrt(sum(x.map((v) => Math.pow(v - m, 2))) / (n - 1));
    if (skew == null) skew = n * sum(x.map((v) => Math.pow(v - m, 3))) / ((n - 1) * (n - 2) * s * s * s);
    const z = normalQuantile(1 - 1 / T), k = skew / 6, K = Math.abs(skew) < 1e-6 ? z : 2 / skew * (Math.pow(1 + k * z - k * k, 3) - 1);
    return { q: Math.pow(10, m + K * s), mean: m, sd: s, skew: skew, K: K };
  }
  function gumbel(vals, T) {
    const m = mean(vals), s = stdev(vals), beta = s * Math.sqrt(6) / PI;
    return m - 0.5772156649 * beta - beta * Math.log(-Math.log(1 - 1 / T));
  }

  // ---------- air ----------
  const satVapor = (T) => 6.112 * Math.exp(17.67 * T / (T + 243.5));
  const dewPoint = (e) => { const x = Math.log(e / 6.112); return 243.5 * x / (17.67 - x); };
  const relativeHumidity = (T, Td) => 100 * satVapor(Td) / satVapor(T);
  const mixingRatio = (e, p) => 1000 * EPSILON * e / (p - e);
  const virtualTemperature = (T, w) => { const r = w / 1000; return (T + ZERO_CELSIUS) * (1 + r / EPSILON) / (1 + r) - ZERO_CELSIUS; };
  const airDensity = (p, T, w) => p * 100 / (R_DRY * (virtualTemperature(T, w || 0) + ZERO_CELSIUS));
  const potentialTemperature = (T, p) => (T + ZERO_CELSIUS) * Math.pow(1000 / p, KAPPA);
  function lcl(T, Td, p) {
    const tk = T + ZERO_CELSIUS, dk = Td + ZERO_CELSIUS, tl = 1 / (1 / (dk - 56) + Math.log(tk / dk) / 800) + 56;
    return [p * Math.pow(tl / tk, 1 / KAPPA), tl - ZERO_CELSIUS];
  }
  const cloudBase = (T, Td) => 125 * (T - Td);
  function thetaE(T, Td, p) {
    const r = mixingRatio(satVapor(Td), p), tl = lcl(T, Td, p)[1] + ZERO_CELSIUS, th = (T + ZERO_CELSIUS) * Math.pow(1000 / p, 0.2854 * (1 - 0.28e-3 * r));
    return th * Math.exp((3.376 / tl - 0.00254) * r * (1 + 0.81e-3 * r));
  }
  function moistLapseRate(T, p) {
    const tk = T + ZERO_CELSIUS, rs = mixingRatio(satVapor(T), p) / 1000;
    return 1000 * GRAVITY * (1 + LATENT_VAPORIZATION * rs / (R_DRY * tk)) / (CP_AIR + LATENT_VAPORIZATION * LATENT_VAPORIZATION * rs * EPSILON / (R_DRY * tk * tk));
  }
  function moistStep(tk, p) {
    const rs = mixingRatio(satVapor(tk - ZERO_CELSIUS), p) / 1000;
    return (R_DRY * tk + LATENT_VAPORIZATION * rs) / (CP_AIR + LATENT_VAPORIZATION * LATENT_VAPORIZATION * rs * EPSILON / (R_DRY * tk * tk)) / p;
  }
  function moistAdiabat(T, p0, p1, step) {
    const n = Math.max(1, Math.ceil(Math.abs(p1 - p0) / (step || 2))), dp = (p1 - p0) / n; let tk = T + ZERO_CELSIUS, p = p0;
    for (let i = 0; i < n; i++) {
      const k1 = moistStep(tk, p), k2 = moistStep(tk + dp / 2 * k1, p + dp / 2), k3 = moistStep(tk + dp / 2 * k2, p + dp / 2), k4 = moistStep(tk + dp * k3, p + dp);
      tk += dp / 6 * (k1 + 2 * k2 + 2 * k3 + k4); p += dp;
    }
    return tk - ZERO_CELSIUS;
  }
  function parcel(T, Td, p0, p) {
    const L = lcl(T, Td, p0);
    return p >= L[0] ? (T + ZERO_CELSIUS) * Math.pow(p / p0, KAPPA) - ZERO_CELSIUS : moistAdiabat(L[1], L[0], p);
  }
  const wetBulb = (T, Td, p) => { const L = lcl(T, Td, p); return moistAdiabat(L[1], L[0], p); };
  function cape(P, TT, DD, step) {
    const lp = P.map(Math.log), env = (p, col) => { const x = Math.log(p); for (let i = 0; i < lp.length - 1; i++) if (lp[i] >= x && x >= lp[i + 1]) { const f = (lp[i] - x) / (lp[i] - lp[i + 1]); return col[i] + f * (col[i + 1] - col[i]); } return col[col.length - 1]; };
    const p0 = P[0], t0 = TT[0], d0 = DD[0], r0 = mixingRatio(satVapor(d0), p0), L = lcl(t0, d0, p0), pl = L[0], rows = [];
    let p = p0, tm = L[1], pm = pl;
    while (p >= P[P.length - 1] - 1e-9) {
      let tp, rp;
      if (p >= pl) { tp = (t0 + ZERO_CELSIUS) * Math.pow(p / p0, KAPPA) - ZERO_CELSIUS; rp = r0; } else { tm = moistAdiabat(tm, pm, p); pm = p; tp = tm; rp = mixingRatio(satVapor(tm), p); }
      const te = virtualTemperature(env(p, TT), mixingRatio(satVapor(env(p, DD)), p));
      rows.push([p, virtualTemperature(tp, rp) - te]); p -= step || 5;
    }
    const pieces = [];
    for (let i = 0; i < rows.length - 1; i++) {
      const pa = rows[i][0], ba = rows[i][1], pb = rows[i + 1][0], bb = rows[i + 1][1], dl = Math.log(pa / pb);
      if (ba * bb < 0) { const f = ba / (ba - bb), pc = pa * Math.exp(-f * dl); pieces.push([pa, pc, R_DRY * ba / 2 * f * dl], [pc, pb, R_DRY * bb / 2 * (1 - f) * dl]); }
      else pieces.push([pa, pb, R_DRY * (ba + bb) / 2 * dl]);
    }
    const runs = [];
    pieces.forEach((q) => { const z = runs[runs.length - 1]; if (z && (z[2] > 0) === (q[2] > 0)) { z[1] = q[1]; z[2] += q[2]; } else runs.push(q.slice()); });
    const warm = runs.filter((r) => r[2] > 0 && r[1] < pl);
    if (!warm.length) return { cape: 0, cin: 0, lcl: pl, lfc: null, el: null };
    const best = warm.reduce((a, b) => (b[2] > a[2] ? b : a)), lfc = Math.min(best[0], pl);
    return { cape: best[2], cin: sum(runs.filter((r) => r[2] < 0 && r[0] > lfc).map((r) => r[2])), lcl: pl, lfc: lfc, el: best === runs[runs.length - 1] && rows[rows.length - 1][1] > 0 ? null : best[1] };
  }
  const layerThickness = (pLow, pHigh, Tv) => R_DRY * (Tv + ZERO_CELSIUS) / GRAVITY * Math.log(pLow / pHigh);
  function heatIndex(T, R) {
    const simple = 0.5 * (T + 61 + (T - 68) * 1.2 + R * 0.094);
    if ((simple + T) / 2 < 80) return (simple + T) / 2;
    let h = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 6.83783e-3 * T * T - 5.481717e-2 * R * R + 1.22874e-3 * T * T * R + 8.5282e-4 * T * R * R - 1.99e-6 * T * T * R * R;
    if (R < 13 && T >= 80 && T <= 112) h -= (13 - R) / 4 * Math.sqrt((17 - Math.abs(T - 95)) / 17);
    else if (R > 85 && T >= 80 && T <= 87) h += (R - 85) / 10 * (87 - T) / 5;
    return h;
  }
  const windChill = (T, V) => { const v = Math.pow(V, 0.16); return 35.74 + 0.6215 * T - 35.75 * v + 0.4275 * T * v; };
  const coriolis = (lat) => 2 * OMEGA * Math.sin(rad(lat));
  const geostrophic = (dpdn, lat, rho) => dpdn / ((rho || 1.2) * Math.abs(coriolis(lat)));
  function gradientWind(vg, km, lat, low) {
    const fr = Math.abs(coriolis(lat)) * km * 1000;
    if (low !== false) return -fr / 2 + Math.sqrt(fr * fr / 4 + fr * vg);
    const d = fr * fr / 4 - fr * vg;
    if (d < 0) throw new Error('No balanced flow: the pressure gradient is too strong for so tight a high.');
    return fr / 2 - Math.sqrt(d);
  }
  const thermalWind = (dT, km, lat, pLow, pHigh) => R_DRY / Math.abs(coriolis(lat)) * dT / (km * 1000) * Math.log(pLow / pHigh);
  const rossbyNumber = (U, km, lat) => U / (Math.abs(coriolis(lat)) * km * 1000);
  const ekmanTransport = (tau, lat, rho) => tau / ((rho || 1025) * Math.abs(coriolis(lat)));
  const windStress = (U, cd, rho) => (rho || 1.2) * (cd || 0.0013) * U * U;
  const BRIGGS = { A: [0.22, (x) => 0.20 * x], B: [0.16, (x) => 0.12 * x], C: [0.11, (x) => 0.08 * x / Math.sqrt(1 + 0.0002 * x)], D: [0.08, (x) => 0.06 * x / Math.sqrt(1 + 0.0015 * x)], E: [0.06, (x) => 0.03 * x / (1 + 0.0003 * x)], F: [0.04, (x) => 0.016 * x / (1 + 0.0003 * x)] };
  const plumeSpread = (x, s) => { const b = BRIGGS[s]; return [b[0] * x / Math.sqrt(1 + 0.0001 * x), b[1](x)]; };
  const plume = (Q, u, sy, sz, H, y, z) => { y = y || 0; z = z || 0; return Q / (2 * PI * u * sy * sz) * Math.exp(-y * y / (2 * sy * sy)) * (Math.exp(-Math.pow(z - H, 2) / (2 * sz * sz)) + Math.exp(-Math.pow(z + H, 2) / (2 * sz * sz))); };
  const reflectivityDbz = (R, a, b) => 10 * Math.log10((a || 200) * Math.pow(R, b || 1.6)), rainRate = (dbz, a, b) => Math.pow(Math.pow(10, dbz / 10) / (a || 200), 1 / (b || 1.6));

  // ---------- sunlight ----------
  const planetTemperature = (S, albedo, layers) => Math.pow((1 + (layers || 0)) * S * (1 - albedo) / (4 * STEFAN_BOLTZMANN), 0.25);
  const blackbodyFlux = (T) => STEFAN_BOLTZMANN * Math.pow(T, 4);
  const declination = (day) => -23.44 * Math.cos(rad(360 / 365 * (day + 10)));
  const noonSun = (lat, day) => 90 - Math.abs(lat - declination(day));
  const dayLength = (lat, day) => { const x = -Math.tan(rad(lat)) * Math.tan(rad(declination(day))); return x <= -1 ? 24 : x >= 1 ? 0 : 24 / 180 * deg(Math.acos(x)); };
  function insolation(lat, lam, e, eps, peri, S) {
    e = e == null ? 0.0167 : e; eps = eps == null ? 23.44 : eps; peri = peri == null ? 283 : peri;
    const dec = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lam))), dist = (1 - e * e) / (1 + e * Math.cos(rad(lam - peri)));
    const x = Math.abs(lat) < 90 ? -Math.tan(rad(lat)) * Math.tan(dec) : (lat * dec > 0 ? -9 : 9), h = x <= -1 ? PI : x >= 1 ? 0 : Math.acos(x);
    return (S || SOLAR_CONSTANT) / (dist * dist) / PI * (h * Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.sin(h));
  }

  // ---------- the sea ----------
  function seawaterDensity(S, T, p) {
    const pure = 999.842594 + T * (6.793952e-2 + T * (-9.095290e-3 + T * (1.001685e-4 + T * (-1.120083e-6 + T * 6.536332e-9)))), S15 = Math.pow(S, 1.5);
    const r = pure + S * (0.824493 + T * (-4.0899e-3 + T * (7.6438e-5 + T * (-8.2467e-7 + T * 5.3875e-9)))) + S15 * (-5.72466e-3 + T * (1.0227e-4 - T * 1.6546e-6)) + 4.8314e-4 * S * S;
    if (!p) return r;
    const P = p / 10, K = 19652.21 + T * (148.4206 + T * (-2.327105 + T * (1.360477e-2 - T * 5.155288e-5))) + S * (54.6746 + T * (-0.603459 + T * (1.09987e-2 - T * 6.1670e-5))) + S15 * (7.944e-2 + T * (1.6483e-2 - T * 5.3009e-4));
    const A = 3.239908 + T * (1.43713e-3 + T * (1.16092e-4 - T * 5.77905e-7)) + S * (2.2838e-3 - T * (1.0981e-5 + T * 1.6078e-6)) + 1.91075e-4 * S15;
    const B = 8.50935e-5 + T * (-6.12293e-6 + T * 5.2787e-8) + S * (-9.9348e-7 + T * (2.0816e-8 + T * 9.1697e-10));
    return r / (1 - P / (K + P * (A + P * B)));
  }
  function waveLength(T, h) { const L0 = GRAVITY * T * T / (2 * PI); return h > L0 ? L0 : bisect((L) => L - L0 * Math.tanh(2 * PI * h / L), 1e-6 * L0, L0 * 1.0000001); }
  const waveSpeed = (T, h) => waveLength(T, h) / T;
  const groupSpeed = (T, h) => { const L = waveLength(T, h), kh = 2 * PI * h / L; return (kh > 350 ? 0.5 : 0.5 * (1 + 2 * kh / Math.sinh(2 * kh))) * L / T; };
  const tide = (t, cons) => sum(cons.map((c) => c[1] * Math.cos(2 * PI * t / TIDES[c[0]] - rad(c[2]))));
  // the carbonate system of surface seawater from exactly two of dic, ta (micromoles per kg), ph and pco2 (microatmospheres)
  function carbonate(T, S, o) {
    const dic = o.dic, ta = o.ta, ph = o.ph, pco2 = o.pco2, on = (v) => v != null, tk = T + ZERO_CELSIUS, rt = Math.sqrt(S), lt = Math.log(tk), lg = Math.log10(tk), p10 = (x) => Math.pow(10, x);
    if ([dic, ta, ph, pco2].filter(on).length !== 2) throw new Error('Give exactly two of carbon, alkalinity, pH and carbon dioxide.');
    const K0 = Math.exp(-60.2409 + 9345.17 / tk + 23.3585 * Math.log(tk / 100) + S * (0.023517 - 0.00023656 * tk + 0.0047036e-4 * tk * tk));
    const K1 = p10(-(3633.86 / tk - 61.2172 + 9.67770 * lt - 0.011555 * S + 0.0001152 * S * S)), K2 = p10(-(471.78 / tk + 25.9290 - 3.16967 * lt - 0.01781 * S + 0.0001122 * S * S));
    const KB = Math.exp((-8966.90 - 2890.53 * rt - 77.942 * S + 1.728 * S * rt - 0.0996 * S * S) / tk + 148.0248 + 137.1942 * rt + 1.62142 * S - (24.4344 + 25.085 * rt + 0.2474 * S) * lt + 0.053105 * rt * tk);
    const KW = Math.exp(148.9652 - 13847.26 / tk - 23.6521 * lt + (118.67 / tk - 5.977 + 1.0495 * lt) * rt - 0.01615 * S), BT = 0.000232 / 10.811 * S / 1.80655, CA = 0.02128 / 40.087 * S / 1.80655;
    const Kar = p10(-171.945 - 0.077993 * tk + 2903.293 / tk + 71.595 * lg + (-0.068393 + 0.0017276 * tk + 88.135 / tk) * rt - 0.10018 * S + 0.0059415 * S * rt);
    const Kca = p10(-171.9065 - 0.077993 * tk + 2839.319 / tk + 71.595 * lg + (-0.77712 + 0.0028426 * tk + 178.34 / tk) * rt - 0.07711 * S + 0.0041249 * S * rt);
    const minor = (h) => BT / (1 + h / KB) + KW / h - h, den = (h) => h * h + K1 * h + K1 * K2, alk = (c, h) => c * (K1 * h + 2 * K1 * K2) / den(h) + minor(h), dicOf = (s, h) => s * (1 + K1 / h + K1 * K2 / (h * h));
    let h, c;
    if (on(ph)) { h = p10(-ph); c = on(dic) ? dic * 1e-6 : on(pco2) ? dicOf(K0 * pco2 * 1e-6, h) : (ta * 1e-6 - minor(h)) * den(h) / (K1 * h + 2 * K1 * K2); }
    else if (on(dic) && on(ta)) { c = dic * 1e-6; h = p10(-bisect((x) => alk(c, p10(-x)) - ta * 1e-6, 2, 12)); }
    else if (on(pco2) && on(ta)) { const s = K0 * pco2 * 1e-6; h = p10(-bisect((x) => alk(dicOf(s, p10(-x)), p10(-x)) - ta * 1e-6, 2, 12)); c = dicOf(s, h); }
    else { const s = K0 * pco2 * 1e-6; c = dic * 1e-6; h = p10(-bisect((x) => dicOf(s, p10(-x)) - c, 2, 12)); }
    const D = den(h), co2 = c * h * h / D, hco3 = c * K1 * h / D, co3 = c * K1 * K2 / D;
    return { dic: c * 1e6, ta: alk(c, h) * 1e6, ph: -Math.log10(h), pco2: co2 / K0 * 1e6, co2: co2 * 1e6, hco3: hco3 * 1e6, co3: co3 * 1e6, aragonite: CA * co3 / Kar, calcite: CA * co3 / Kca };
  }

  // ---------- climate ----------
  const co2Forcing = (ppm, ref) => 5.35 * Math.log(ppm / (ref || 278));
  function twoLayer(F, lam, o) {
    o = o || {}; const C = o.C || 8, Cd = o.Cd || 100, g = o.exchange == null ? 0.7 : o.exchange, eps = o.efficacy == null ? 1 : o.efficacy, n = o.steps || 20, dt = 1 / n, top = [], deep = [];
    let T = 0, D = 0;
    F.forEach((f) => { for (let k = 0; k < n; k++) { const q = g * (T - D), T1 = T + dt / C * (f - lam * T - eps * q); D += dt / Cd * q; T = T1; } top.push(T); deep.push(D); });
    return { top: top, deep: deep };
  }
  const airborneFraction = (y) => 0.2173 + 0.2240 * Math.exp(-y / 394.4) + 0.2824 * Math.exp(-y / 36.54) + 0.2763 * Math.exp(-y / 4.304);

  // ---------- numbers from data ----------
  const mean = (xs) => { const v = xs.filter((x) => x != null); return sum(v) / v.length; };
  const stdev = (xs) => { const v = xs.filter((x) => x != null), m = mean(v); return Math.sqrt(sum(v.map((x) => (x - m) * (x - m))) / (v.length - 1)); };
  function linearFit(xs, ys) {
    const P = xs.map((x, i) => [x, ys[i]]).filter((p) => p[0] != null && p[1] != null), n = P.length;
    if (xs.length !== ys.length || n < 2) throw new Error('A line needs at least two points, with as many x values as y values.');
    const xm = sum(P.map((p) => p[0])) / n, ym = sum(P.map((p) => p[1])) / n, sxx = sum(P.map((p) => Math.pow(p[0] - xm, 2)));
    if (sxx === 0) throw new Error('All the x values are the same.');
    const slope = sum(P.map((p) => (p[0] - xm) * (p[1] - ym))) / sxx, b = ym - slope * xm, syy = sum(P.map((p) => Math.pow(p[1] - ym, 2))), sse = sum(P.map((p) => Math.pow(p[1] - (slope * p[0] + b), 2)));
    const sY = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
    return { slope: slope, intercept: b, r2: syy ? 1 - sse / syy : 1, sY: sY, sSlope: sY / Math.sqrt(sxx), sIntercept: sY * Math.sqrt(sum(P.map((p) => p[0] * p[0])) / (n * sxx)), n: n };
  }
  function autocorrelation(xs, lag) { lag = lag || 1; const m = mean(xs), d = xs.map((x) => x - m); return sum(d.slice(lag).map((v, i) => v * d[i])) / sum(d.map((v) => v * v)); }
  function lgamma(z) {                    // Lanczos, good to about 15 figures for z > 0
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(PI / Math.sin(PI * z)) - lgamma(1 - z);
    z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + 0.5; return 0.5 * Math.log(2 * PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function betacf(a, b, x) {
    const tiny = 1e-300, fix = (v) => (Math.abs(v) < tiny ? tiny : v), qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 / fix(1 - qab * x / qap), h = d;
    for (let m = 1; m < 400; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 / fix(1 + aa * d); c = fix(1 + aa / c); h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 / fix(1 + aa * d); c = fix(1 + aa / c); const del = d * c; h *= del;
      if (Math.abs(del - 1) < 3e-16) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const tTwoTail = (t, df) => betai(df / 2, 0.5, df / (df + t * t));
  function tCritical(df, conf) { const al = 1 - (conf || 0.95); let hi = 2; while (tTwoTail(hi, df) > al) hi *= 2; return bisect((t) => tTwoTail(t, df) - al, 0, hi); }
  // a straight-line trend whose error allows for persistence (the residuals' lag-one autocorrelation)
  function trend(ts, ys, conf) {
    const P = ts.map((t, i) => [t, ys[i]]).filter((p) => p[1] != null), t = P.map((p) => p[0]), y = P.map((p) => p[1]), f = linearFit(t, y), res = P.map((p) => p[1] - f.slope * p[0] - f.intercept), n = res.length;
    const r1 = Math.max(0, autocorrelation(res)), ne = n * (1 - r1) / (1 + r1);
    if (ne <= 2.5) throw new Error('This stretch of the record is too short or too persistent for a trend error.');
    const s = f.sSlope * Math.sqrt((n - 2) / (ne - 2)), half = tCritical(ne - 2, conf) * s;
    return { slope: f.slope, intercept: f.intercept, r1: r1, n: n, nEff: ne, sSlope: s, low: f.slope - half, high: f.slope + half };
  }
  function runningMean(xs, w) { const k = (w - 1) / 2; return xs.map((_, i) => { if (i < k || i + k >= xs.length) return null; const s = xs.slice(i - k, i + k + 1); return s.some((v) => v == null) ? null : sum(s) / w; }); }

  const api = { GRAVITY, EARTH_RADIUS, OMEGA, SOLAR_CONSTANT, STEFAN_BOLTZMANN, R_DRY, CP_AIR, LATENT_VAPORIZATION, EPSILON, ZERO_CELSIUS, KAPPA, GTC_PER_PPM, U238_U235, G_NEWTON, SCALE, DECAY, TIDES, WENTWORTH, rad, deg, mod, sum, bisect, erfc,
    decayConstant, fractionLeft, decayAge, radiocarbonAge, isochron, concordia, age206238, age207235, age207206, when, whenParts, wentworth, settlingVelocity, bedShear, shields, manning, froude, streamPower,
    lineVec, vecLine, cross, apparentDip, pole, planeOfPole, intersection, threePoint, eigen, foldAxis, mohr, coulombStrength, failureS1, infiniteSlope, distance, plateVelocity, seismicMoment, momentMagnitude, momentOf, quakeEnergy, spDistance, leastSquares, locate,
    refractionDepth, gravitySphere, isostaticRoot, seafloorDepth, wellFunction, theis, cooperJacobT, thiemT, effectiveConductivity, retardation, ogataBanks, curveNumberRunoff, returnPeriod, risk, normalQuantile, logPearson, gumbel,
    satVapor, dewPoint, relativeHumidity, mixingRatio, virtualTemperature, airDensity, potentialTemperature, lcl, cloudBase, thetaE, moistLapseRate, moistAdiabat, parcel, wetBulb, cape, layerThickness, heatIndex, windChill, coriolis, geostrophic, gradientWind, thermalWind, rossbyNumber, ekmanTransport, windStress,
    plumeSpread, plume, reflectivityDbz, rainRate, planetTemperature, blackbodyFlux, declination, noonSun, dayLength, insolation, seawaterDensity, waveLength, waveSpeed, groupSpeed, tide, carbonate, co2Forcing, twoLayer, airborneFraction, mean, stdev, linearFit, autocorrelation, tCritical, trend, runningMean };
  root.ToEEarth = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
