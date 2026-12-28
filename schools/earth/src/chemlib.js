/* Earth and Climate Science Learning Foundation — chemistry calculations for the fresh problems of the general chemistry
   courses (H8, C8 and C9), which come from the Chemistry school with their generators. Runs in the browser
   (window.ToEChem) and in Node. The element table is the IUPAC abridged atomic weights, as in that school. */
(function (root) {
  'use strict';
  const EL = {"H":{"z":1,"w":1.008,"name":"hydrogen"},"He":{"z":2,"w":4.0026,"name":"helium"},"Li":{"z":3,"w":6.94,"name":"lithium"},"Be":{"z":4,"w":9.0122,"name":"beryllium"},"B":{"z":5,"w":10.81,"name":"boron"},"C":{"z":6,"w":12.011,"name":"carbon"},"N":{"z":7,"w":14.007,"name":"nitrogen"},"O":{"z":8,"w":15.999,"name":"oxygen"},"F":{"z":9,"w":18.998,"name":"fluorine"},"Ne":{"z":10,"w":20.18,"name":"neon"},"Na":{"z":11,"w":22.99,"name":"sodium"},"Mg":{"z":12,"w":24.305,"name":"magnesium"},"Al":{"z":13,"w":26.982,"name":"aluminum"},"Si":{"z":14,"w":28.085,"name":"silicon"},"P":{"z":15,"w":30.974,"name":"phosphorus"},"S":{"z":16,"w":32.06,"name":"sulfur"},"Cl":{"z":17,"w":35.45,"name":"chlorine"},"Ar":{"z":18,"w":39.95,"name":"argon"},"K":{"z":19,"w":39.098,"name":"potassium"},"Ca":{"z":20,"w":40.078,"name":"calcium"},"Sc":{"z":21,"w":44.956,"name":"scandium"},"Ti":{"z":22,"w":47.867,"name":"titanium"},"V":{"z":23,"w":50.942,"name":"vanadium"},"Cr":{"z":24,"w":51.996,"name":"chromium"},"Mn":{"z":25,"w":54.938,"name":"manganese"},"Fe":{"z":26,"w":55.845,"name":"iron"},"Co":{"z":27,"w":58.933,"name":"cobalt"},"Ni":{"z":28,"w":58.693,"name":"nickel"},"Cu":{"z":29,"w":63.546,"name":"copper"},"Zn":{"z":30,"w":65.38,"name":"zinc"},"Ga":{"z":31,"w":69.723,"name":"gallium"},"Ge":{"z":32,"w":72.63,"name":"germanium"},"As":{"z":33,"w":74.922,"name":"arsenic"},"Se":{"z":34,"w":78.971,"name":"selenium"},"Br":{"z":35,"w":79.904,"name":"bromine"},"Kr":{"z":36,"w":83.798,"name":"krypton"},"Rb":{"z":37,"w":85.468,"name":"rubidium"},"Sr":{"z":38,"w":87.62,"name":"strontium"},"Y":{"z":39,"w":88.906,"name":"yttrium"},"Zr":{"z":40,"w":91.222,"name":"zirconium"},"Nb":{"z":41,"w":92.906,"name":"niobium"},"Mo":{"z":42,"w":95.95,"name":"molybdenum"},"Tc":{"z":43,"w":null,"name":"technetium"},"Ru":{"z":44,"w":101.07,"name":"ruthenium"},"Rh":{"z":45,"w":102.91,"name":"rhodium"},"Pd":{"z":46,"w":106.42,"name":"palladium"},"Ag":{"z":47,"w":107.87,"name":"silver"},"Cd":{"z":48,"w":112.41,"name":"cadmium"},"In":{"z":49,"w":114.82,"name":"indium"},"Sn":{"z":50,"w":118.71,"name":"tin"},"Sb":{"z":51,"w":121.76,"name":"antimony"},"Te":{"z":52,"w":127.6,"name":"tellurium"},"I":{"z":53,"w":126.9,"name":"iodine"},"Xe":{"z":54,"w":131.29,"name":"xenon"},"Cs":{"z":55,"w":132.91,"name":"cesium"},"Ba":{"z":56,"w":137.33,"name":"barium"},"La":{"z":57,"w":138.91,"name":"lanthanum"},"Ce":{"z":58,"w":140.12,"name":"cerium"},"Pr":{"z":59,"w":140.91,"name":"praseodymium"},"Nd":{"z":60,"w":144.24,"name":"neodymium"},"Pm":{"z":61,"w":null,"name":"promethium"},"Sm":{"z":62,"w":150.36,"name":"samarium"},"Eu":{"z":63,"w":151.96,"name":"europium"},"Gd":{"z":64,"w":157.25,"name":"gadolinium"},"Tb":{"z":65,"w":158.93,"name":"terbium"},"Dy":{"z":66,"w":162.5,"name":"dysprosium"},"Ho":{"z":67,"w":164.93,"name":"holmium"},"Er":{"z":68,"w":167.26,"name":"erbium"},"Tm":{"z":69,"w":168.93,"name":"thulium"},"Yb":{"z":70,"w":173.05,"name":"ytterbium"},"Lu":{"z":71,"w":174.97,"name":"lutetium"},"Hf":{"z":72,"w":178.49,"name":"hafnium"},"Ta":{"z":73,"w":180.95,"name":"tantalum"},"W":{"z":74,"w":183.84,"name":"tungsten"},"Re":{"z":75,"w":186.21,"name":"rhenium"},"Os":{"z":76,"w":190.23,"name":"osmium"},"Ir":{"z":77,"w":192.22,"name":"iridium"},"Pt":{"z":78,"w":195.08,"name":"platinum"},"Au":{"z":79,"w":196.97,"name":"gold"},"Hg":{"z":80,"w":200.59,"name":"mercury"},"Tl":{"z":81,"w":204.38,"name":"thallium"},"Pb":{"z":82,"w":207.2,"name":"lead"},"Bi":{"z":83,"w":208.98,"name":"bismuth"},"Po":{"z":84,"w":null,"name":"polonium"},"At":{"z":85,"w":null,"name":"astatine"},"Rn":{"z":86,"w":null,"name":"radon"},"Fr":{"z":87,"w":null,"name":"francium"},"Ra":{"z":88,"w":null,"name":"radium"},"Ac":{"z":89,"w":null,"name":"actinium"},"Th":{"z":90,"w":232.04,"name":"thorium"},"Pa":{"z":91,"w":231.04,"name":"protactinium"},"U":{"z":92,"w":238.03,"name":"uranium"},"Np":{"z":93,"w":null,"name":"neptunium"},"Pu":{"z":94,"w":null,"name":"plutonium"},"Am":{"z":95,"w":null,"name":"americium"},"Cm":{"z":96,"w":null,"name":"curium"},"Bk":{"z":97,"w":null,"name":"berkelium"},"Cf":{"z":98,"w":null,"name":"californium"},"Es":{"z":99,"w":null,"name":"einsteinium"},"Fm":{"z":100,"w":null,"name":"fermium"},"Md":{"z":101,"w":null,"name":"mendelevium"},"No":{"z":102,"w":null,"name":"nobelium"},"Lr":{"z":103,"w":null,"name":"lawrencium"},"Rf":{"z":104,"w":null,"name":"rutherfordium"},"Db":{"z":105,"w":null,"name":"dubnium"},"Sg":{"z":106,"w":null,"name":"seaborgium"},"Bh":{"z":107,"w":null,"name":"bohrium"},"Hs":{"z":108,"w":null,"name":"hassium"},"Mt":{"z":109,"w":null,"name":"meitnerium"},"Ds":{"z":110,"w":null,"name":"darmstadtium"},"Rg":{"z":111,"w":null,"name":"roentgenium"},"Cn":{"z":112,"w":null,"name":"copernicium"},"Nh":{"z":113,"w":null,"name":"nihonium"},"Fl":{"z":114,"w":null,"name":"flerovium"},"Mc":{"z":115,"w":null,"name":"moscovium"},"Lv":{"z":116,"w":null,"name":"livermorium"},"Ts":{"z":117,"w":null,"name":"tennessine"},"Og":{"z":118,"w":null,"name":"oganesson"},"*":{"z":0,"w":null,"name":"any group"}};

  // ---------- constants (SI 2019 exact values; CODATA 2022 for the measured ones) ----------
  const N_A = 6.02214076e23, k_B = 1.380649e-23, h = 6.62607015e-34, c = 299792458, e = 1.602176634e-19;
  const R = N_A * k_B, F = N_A * e, ATM = 101325, R_L_ATM = R / (ATM / 1000);
  const m_e = 9.1093837139e-31, u = 1.66053906892e-27, RYDBERG = 10973731.568157, KW = 1.0e-14, D_MASS = 2.01410177812;
  /*ISOTOPES-BEGIN*/
  const ISO_DATA = 'H,1,1.00782503223,0.999885;H,2,2.01410177812,0.000115;Li,6,6.0151228874,0.0759;Li,7,7.0160034366,0.9241;B,10,10.01293695,0.199;B,11,11.00930536,0.801;C,12,12,0.9893;C,13,13.00335483507,0.0107;N,14,14.00307400443,0.99636;N,15,15.00010889888,0.00364;O,16,15.99491461957,0.99757;O,17,16.99913175650,0.00038;O,18,17.99915961286,0.00205;F,19,18.99840316273,1;Na,23,22.9897692820,1;Mg,24,23.985041697,0.7899;Mg,25,24.985836976,0.1000;Mg,26,25.982592968,0.1101;Al,27,26.98153853,1;Si,28,27.97692653465,0.92223;Si,29,28.97649466490,0.04685;Si,30,29.973770136,0.03092;P,31,30.97376199842,1;S,32,31.9720711744,0.9499;S,33,32.9714589098,0.0075;S,34,33.967867004,0.0425;S,36,35.96708071,0.0001;Cl,35,34.968852682,0.7576;Cl,37,36.965902602,0.2424;K,39,38.9637064864,0.932581;K,40,39.963998166,0.000117;K,41,40.9618252579,0.067302;Ca,40,39.962590863,0.96941;Ca,42,41.95861783,0.00647;Ca,43,42.95876644,0.00135;Ca,44,43.95548156,0.02086;Ca,46,45.9536890,0.00004;Ca,48,47.95252276,0.00187;Mn,55,54.938044,1;Fe,54,53.93960899,0.05845;Fe,56,55.93493633,0.91754;Fe,57,56.93539284,0.02119;Fe,58,57.93327443,0.00282;Co,59,58.933194,1;Cu,63,62.92959772,0.6915;Cu,65,64.92778970,0.3085;Zn,64,63.92914201,0.4917;Zn,66,65.92603381,0.2773;Zn,67,66.92712775,0.0404;Zn,68,67.92484455,0.1845;Zn,70,69.9253192,0.0061;As,75,74.921595,1;Se,74,73.922475934,0.0089;Se,76,75.919213704,0.0937;Se,77,76.919914154,0.0763;Se,78,77.91730928,0.2377;Se,80,79.9165218,0.4961;Se,82,81.9166995,0.0873;Br,79,78.9183376,0.5069;Br,81,80.9162897,0.4931;I,127,126.9044719,1';
  /*ISOTOPES-END*/
  const ISO = {};
  ISO_DATA.split(';').forEach((row) => { if (!row) return; const p = row.split(','); (ISO[p[0]] = ISO[p[0]] || []).push([+p[1], +p[2], +p[3]]); });

  function fail(msg) { throw new Error(msg); }
  function atomicWeight(s) {
    if (s === 'D') return D_MASS;
    if (!EL[s]) fail('Unknown element ' + s + '.');
    if (EL[s].w == null || !isFinite(EL[s].w)) fail(s + ' has no standard atomic weight (no stable isotope).');
    return EL[s].w;
  }

  // ---------- formulas ----------
  function splitCharge(f) {
    let t = String(f).trim().replace(/\s+/g, '').replace(/\u2212/g, '-').replace(/\u00b7/g, '.').replace(/\*/g, '.');
    let q = 0;
    if (t.indexOf('^') >= 0) {
      const k = t.indexOf('^');
      const tail = t.slice(k + 1).replace(/^[{(]+|[})]+$/g, '');
      t = t.slice(0, k);
      const sign = /-$/.test(tail) ? -1 : /\+$/.test(tail) ? 1 : 0;
      if (!sign) fail('A charge is written like ^2- or ^+.');
      const n = tail.slice(0, -1);
      q = sign * (n ? parseInt(n, 10) : 1);
    } else if (t && /[+-]$/.test(t)) {
      const k = t.length - 1, sign = t[k] === '-' ? -1 : 1;
      let j = k;
      while (j > 0 && /\d/.test(t[j - 1])) j--;
      if (j < k && j > 0 && ')]}'.indexOf(t[j - 1]) >= 0) { q = sign * parseInt(t.slice(j, k), 10); t = t.slice(0, j); }
      else { let n = 0; while (t && /[+-]$/.test(t)) { n++; t = t.slice(0, -1); } q = sign * n; }
    }
    return [t, q];
  }
  const formulaCharge = (f) => splitCharge(f)[1];
  function parseGroup(t, whole) {
    const stack = [{}];
    let i = 0;
    const number = (k) => { let j = k; while (j < t.length && /\d/.test(t[j])) j++; return j === k ? [1, k] : [parseInt(t.slice(k, j), 10), j]; };
    while (i < t.length) {
      const ch = t[i];
      if ('([{'.indexOf(ch) >= 0) { stack.push({}); i++; }
      else if (')]}'.indexOf(ch) >= 0) {
        if (stack.length < 2) fail('A bracket closes that was never opened in ' + whole + '.');
        const grp = stack.pop(), r = number(i + 1), top = stack[stack.length - 1];
        i = r[1];
        Object.keys(grp).forEach((s) => { top[s] = (top[s] || 0) + grp[s] * r[0]; });
      } else if (/[A-Z]/.test(ch)) {
        let j = i + 1;
        while (j < t.length && /[a-z]/.test(t[j])) j++;
        let sym = t.slice(i, j);
        while (!EL[sym] && sym !== 'D' && sym.length > 1) { sym = sym.slice(0, -1); j--; }
        if (!EL[sym] && sym !== 'D') fail('Unknown element ' + t.slice(i, j) + ' in ' + whole + '.');
        const r = number(j), top = stack[stack.length - 1];
        i = r[1];
        top[sym] = (top[sym] || 0) + r[0];
      } else fail('Cannot read "' + ch + '" in the formula ' + whole + '.');
    }
    if (stack.length !== 1) fail('A bracket is not closed in ' + whole + '.');
    return stack[0];
  }
  function parseFormula(formula) {
    const t = splitCharge(formula)[0];
    if (!t) fail('The formula is empty.');
    const total = {};
    t.split('.').forEach((part) => {
      if (!part) fail('A dot in ' + formula + ' has nothing on one side.');
      let k = 0;
      while (k < part.length && /\d/.test(part[k])) k++;
      const mult = k ? parseInt(part.slice(0, k), 10) : 1, cnt = parseGroup(part.slice(k), formula);
      Object.keys(cnt).forEach((s) => { total[s] = (total[s] || 0) + cnt[s] * mult; });
    });
    return total;
  }
  const counts = (x) => (typeof x === 'string' ? parseFormula(x) : Object.assign({}, x));
  function hill(formula) {
    const cnt = counts(formula), keys = Object.keys(cnt).filter((s) => cnt[s]).sort();
    let order = keys;
    if (cnt.C) order = ['C'].concat(cnt.H ? ['H'] : [], keys.filter((s) => s !== 'C' && s !== 'H'));
    const num = (n) => (Math.abs(n - Math.round(n)) < 1e-9 ? (Math.round(n) === 1 ? '' : String(Math.round(n))) : String(+n.toFixed(4)));
    return order.map((s) => s + num(cnt[s])).join('');
  }
  function molarMass(formula) { const cnt = counts(formula); return Object.keys(cnt).reduce((t, s) => t + atomicWeight(s) * cnt[s], 0); }
  function percentComposition(formula) {
    const cnt = counts(formula), M = molarMass(cnt), out = {};
    Object.keys(cnt).forEach((s) => { out[s] = 100 * atomicWeight(s) * cnt[s] / M; });
    return out;
  }
  function empiricalFormula(composition, tolerance, maxMultiplier) {
    const tol = tolerance == null ? 0.06 : tolerance, maxK = maxMultiplier || 12, mol = {};
    Object.keys(composition).forEach((s) => { if (composition[s] > 0) mol[s] = composition[s] / atomicWeight(s); });
    const keys = Object.keys(mol);
    if (!keys.length) fail('No element has a positive amount.');
    const low = Math.min.apply(null, keys.map((s) => mol[s]));
    for (let k = 1; k <= maxK; k++) {
      if (keys.every((s) => Math.abs(mol[s] / low * k - Math.round(mol[s] / low * k)) <= tol)) {
        const out = {}; keys.forEach((s) => { out[s] = Math.round(mol[s] / low * k); });
        return hill(out);
      }
    }
    fail('No whole-number ratio within the tolerance up to a multiplier of ' + maxK + '.');
  }
  function unsaturation(formula) {
    const cnt = counts(formula), g = (s) => cnt[s] || 0;
    const other = Object.keys(cnt).filter((s) => ['C', 'Si', 'H', 'D', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I'].indexOf(s) < 0);
    if (other.length) fail('Degrees of unsaturation are defined here for C, H, N, O, S, P and halogens (found ' + other.join(', ') + ').');
    return (2 * (g('C') + g('Si')) + 2 + g('N') + g('P') - g('H') - g('D') - g('F') - g('Cl') - g('Br') - g('I')) / 2;
  }
  function isotopes(s) { if (!ISO[s]) fail('No isotope data here for ' + s + '.'); return ISO[s]; }
  function monoisotopicMass(formula) {
    const cnt = counts(formula);
    let total = 0;
    Object.keys(cnt).forEach((s) => {
      if (s === 'D') { total += D_MASS * cnt[s]; return; }
      const best = isotopes(s).reduce((a, b) => (b[2] > a[2] ? b : a));
      total += best[1] * cnt[s];
    });
    const q = typeof formula === 'string' ? formulaCharge(formula) : 0;
    return total - q * (m_e / u);
  }
  function isotopePattern(formula, threshold) {
    const th = threshold == null ? 0.05 : threshold, cnt = counts(formula);
    let peaks = { 0: [1, 0] };
    Object.keys(cnt).forEach((s) => {
      const n = cnt[s];
      if (Math.abs(n - Math.round(n)) > 1e-9) fail('An isotope pattern needs whole-number subscripts.');
      const iso = s === 'D' ? [[2, D_MASS, 1]] : isotopes(s);
      for (let k = 0; k < Math.round(n); k++) {
        const nxt = {};
        Object.keys(peaks).forEach((a) => {
          const p0 = peaks[a][0], pm0 = peaks[a][1];
          iso.forEach((it) => {
            const p = p0 * it[2];
            if (p < 1e-13) return;
            const key = +a + it[0], cur = nxt[key] || [0, 0];
            nxt[key] = [cur[0] + p, cur[1] + it[2] * pm0 + p * it[1]];
          });
        });
        peaks = nxt;
      }
    });
    const keys = Object.keys(peaks).map(Number).sort((x, y) => x - y), top = Math.max.apply(null, keys.map((a) => peaks[a][0]));
    return keys.filter((a) => 100 * peaks[a][0] / top >= th).map((a) => [a, peaks[a][1] / peaks[a][0], 100 * peaks[a][0] / top]);
  }

  // ---------- stoichiometry ----------
  function splitEquation(equation) {
    const t = String(equation), arrows = ['<=>', '<->', '->', '\u2192', '\u21cc', '\u2194', '='];
    let left = null, right = null;
    for (let k = 0; k < arrows.length; k++) {
      const i = t.indexOf(arrows[k]);
      if (i >= 0) { left = t.slice(0, i); right = t.slice(i + arrows[k].length); break; }
    }
    if (left === null) fail('An equation needs an arrow: reactants -> products.');
    const side = (s) => {
      const out = [];
      (s.indexOf(' + ') >= 0 ? s.split(' + ') : [s]).forEach((term) => {
        term = term.trim();
        if (!term) return;
        let k = 0;
        while (k < term.length && /[\d ]/.test(term[k])) k++;
        if (k && term.slice(0, k).trim() && !/\d/.test(term[k] || '')) term = term.slice(k).trim();
        out.push(term);
      });
      if (!out.length) fail('One side of the equation is empty.');
      return out;
    };
    return [side(left), side(right)];
  }
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const gcdList = (v) => v.reduce((g, x) => gcd(g, x), 0) || 1;
  function balanceCoefficients(equation) {
    const sides = splitEquation(equation), left = sides[0], right = sides[1], species = left.concat(right);
    const cnts = species.map(parseFormula), charges = species.map(formulaCharge);
    const elements = Array.from(new Set([].concat.apply([], cnts.map((c0) => Object.keys(c0))))).sort();
    let rows = elements.map((el) => cnts.map((c0, k) => (c0[el] || 0) * (k < left.length ? 1 : -1)));
    if (charges.some((q) => q)) rows.push(charges.map((q, k) => q * (k < left.length ? 1 : -1)));
    const n = species.length, pivots = [];
    let r = 0;
    for (let col = 0; col < n && r < rows.length; col++) {
      let p = -1;
      for (let i = r; i < rows.length; i++) if (rows[i][col] !== 0) { p = i; break; }
      if (p < 0) continue;
      const tmp = rows[r]; rows[r] = rows[p]; rows[p] = tmp;
      for (let i = 0; i < rows.length; i++) {
        if (i !== r && rows[i][col] !== 0) {
          const a = rows[r][col], b = rows[i][col];
          rows[i] = rows[i].map((x, j) => a * x - b * rows[r][j]);
          const g = gcdList(rows[i]);
          rows[i] = rows[i].map((x) => x / g);
        }
      }
      pivots.push(col);
      r++;
    }
    const free = [];
    for (let j = 0; j < n; j++) if (pivots.indexOf(j) < 0) free.push(j);
    if (free.length !== 1) fail(free.length ? 'The equation can be balanced in more than one independent way (it combines separate reactions).' : 'The equation cannot be balanced.');
    const f = free[0];
    let lcm = 1;
    pivots.forEach((p, i) => { const d = Math.abs(rows[i][p]) / gcd(Math.abs(rows[i][p]), Math.abs(rows[i][f]) || Math.abs(rows[i][p])); lcm = lcm * d / gcd(lcm, d); });
    let x = new Array(n).fill(0);
    x[f] = lcm;
    pivots.forEach((p, i) => { x[p] = -rows[i][f] * lcm / rows[i][p]; });
    if (x.some((v) => v < 0)) x = x.map((v) => -v);
    if (x.some((v) => v <= 0)) fail('The equation cannot be balanced with positive coefficients (check the formulas).');
    const g = gcdList(x);
    x = x.map((v) => v / g);
    return [x.slice(0, left.length), x.slice(left.length)];
  }
  function balance(equation) {
    const sides = splitEquation(equation), ab = balanceCoefficients(equation);
    const fmt = (k, s) => (k !== 1 ? k + ' ' : '') + s;
    return sides[0].map((s, i) => fmt(ab[0][i], s)).join(' + ') + ' -> ' + sides[1].map((s, i) => fmt(ab[1][i], s)).join(' + ');
  }

  // ---------- root finding, equilibrium ----------
  function bisect(f, lo, hi, tol, steps) {
    tol = tol || 1e-13; steps = steps || 200;
    let flo = f(lo);
    const fhi = f(hi);
    if (flo === 0) return lo;
    if (fhi === 0) return hi;
    if ((flo > 0) === (fhi > 0)) fail('No root between the limits.');
    for (let k = 0; k < steps; k++) {
      const mid = 0.5 * (lo + hi), fm = f(mid);
      // stop at a root, at the tolerance (relative to the root), or when the limits are neighboring floating-point numbers
      if (fm === 0 || hi - lo <= tol * Math.abs(mid) || mid === lo || mid === hi) return mid;
      if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    return 0.5 * (lo + hi);
  }
  function equilibrium(K, start, nu) {
    const sp = Object.keys(nu), c0 = {};
    sp.forEach((s) => { c0[s] = Number(start[s] || 0); if (c0[s] < 0) fail('A starting amount is negative.'); });
    const los = sp.filter((s) => nu[s] > 0).map((s) => -c0[s] / nu[s]), his = sp.filter((s) => nu[s] < 0).map((s) => c0[s] / -nu[s]);
    if (!los.length || !his.length) fail('Give the reaction at least one reactant and one product.');
    const lo = Math.max.apply(null, los), hi = Math.min.apply(null, his);
    if (!(lo < hi)) fail('The reaction cannot move from this starting point.');
    const lnK = Math.log(K), span = hi - lo;
    const x = bisect((t) => sp.reduce((sum, s) => sum + nu[s] * Math.log(c0[s] + nu[s] * t), 0) - lnK, lo + span * 1e-15, hi - span * 1e-15);
    const out = {};
    sp.forEach((s) => { out[s] = c0[s] + nu[s] * x; });
    return out;
  }
  function quotient(conc, nu) { return Math.exp(Object.keys(nu).reduce((sum, s) => sum + nu[s] * Math.log(conc[s]), 0)); }

  // ---------- acids and bases ----------
  function pHStrong(cAcid, cBase, kw) {
    kw = kw || KW;
    const d = (cAcid || 0) - (cBase || 0), root2 = Math.sqrt(d * d + 4 * kw);
    return -Math.log10(d >= 0 ? 0.5 * (d + root2) : kw / (0.5 * (-d + root2)));
  }
  function alpha(pH, pKas) {
    const x = Math.pow(10, -pH), terms = [1];
    pKas.forEach((pk) => { terms.push(terms[terms.length - 1] * Math.pow(10, -pk) / x); });
    const tot = terms.reduce((a, b) => a + b, 0);
    return terms.map((t) => t / tot);
  }
  const meanCharge = (pH, pKas, z0) => alpha(pH, pKas).reduce((sum, f, j) => sum + f * (z0 - j), 0);
  function pHSolution(components, strong, kw) {
    kw = kw || KW; strong = strong || 0;
    return bisect((pH) => { const x = Math.pow(10, -pH); return x - kw / x + strong + components.reduce((sum, cmp) => sum + cmp[0] * meanCharge(pH, cmp[1], cmp[2]), 0); }, -3, 17, 1e-12);
  }
  function titrationPH(cAnalyte, vAnalyte, cTitrant, vTitrant, pKas, titrant, z0, kw) {
    kw = kw || KW; titrant = titrant || 'base';
    const V = vAnalyte + vTitrant, ca = cAnalyte * vAnalyte / V, ct = cTitrant * vTitrant / V, pk = pKas || [];
    if (titrant === 'base') {
      if (!pk.length) return pHStrong(ca, ct, kw);
      const zz = z0 == null ? 0 : z0;
      return pHSolution([[ca, pk, zz]], ct - zz * ca, kw);
    }
    if (!pk.length) return pHStrong(ct, ca, kw);
    const zz = z0 == null ? pk.length : z0;
    return pHSolution([[ca, pk, zz]], -ct - (zz - pk.length) * ca, kw);
  }
  function netCharge(pH, groups) {
    return groups.reduce((total, g) => { const fp = 1 / (1 + Math.pow(10, pH - g[0])); return total + g[1] * fp + (g[1] - 1) * (1 - fp); }, 0);
  }
  const isoelectricPoint = (groups) => bisect((pH) => netCharge(pH, groups), -2, 16, 1e-12);
  function bufferCapacity(pH, C, pKa, kw) { kw = kw || KW; const x = Math.pow(10, -pH), ka = Math.pow(10, -pKa); return Math.LN10 * (C * ka * x / Math.pow(ka + x, 2) + x + kw / x); }

  // ---------- statistics and fits ----------
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  function stdev(xs) { if (xs.length < 2) fail('A standard deviation needs at least two values.'); const m = mean(xs); return Math.sqrt(xs.reduce((s, x) => s + (x - m) * (x - m), 0) / (xs.length - 1)); }
  function linearFit(xs, ys) {
    const n = xs.length;
    if (n !== ys.length || n < 2) fail('A line needs at least two points, with as many x values as y values.');
    const xm = mean(xs), ym = mean(ys);
    let sxx = 0, sxy = 0, syy = 0, sx2 = 0;
    for (let i = 0; i < n; i++) { sxx += (xs[i] - xm) * (xs[i] - xm); sxy += (xs[i] - xm) * (ys[i] - ym); syy += (ys[i] - ym) * (ys[i] - ym); sx2 += xs[i] * xs[i]; }
    if (sxx === 0) fail('All the x values are the same.');
    const slope = sxy / sxx, intercept = ym - slope * xm;
    let sse = 0;
    for (let i = 0; i < n; i++) sse += Math.pow(ys[i] - (slope * xs[i] + intercept), 2);
    const sy = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
    return { slope: slope, intercept: intercept, r2: syy ? 1 - sse / syy : 1, s_y: sy, s_slope: n > 2 ? sy / Math.sqrt(sxx) : NaN, s_intercept: n > 2 ? sy * Math.sqrt(sx2 / (n * sxx)) : NaN, n: n, x_mean: xm, y_mean: ym, sxx: sxx };
  }
  function calibrationUnknown(fit, signals) {
    const sig = Array.isArray(signals) ? signals : [signals], m = sig.length, y = mean(sig), b = fit.slope;
    return [(y - fit.intercept) / b, fit.s_y / Math.abs(b) * Math.sqrt(1 / m + 1 / fit.n + Math.pow(y - fit.y_mean, 2) / (b * b * fit.sxx))];
  }
  function lineweaverBurk(S, v) { const fit = linearFit(S.map((s) => 1 / s), v.map((r) => 1 / r)), Vmax = 1 / fit.intercept; return [Vmax, fit.slope * Vmax]; }
  function mmFit(S, v, iterations) {
    let Vmax, Km;
    try { const lb = lineweaverBurk(S, v); Vmax = lb[0]; Km = lb[1]; if (!(Vmax > 0 && Km > 0)) throw new Error('x'); }
    catch (err) { Vmax = 1.2 * Math.max.apply(null, v); Km = S.slice().sort((a, b) => a - b)[Math.floor(S.length / 2)]; }
    for (let it = 0; it < (iterations || 60); it++) {
      let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < S.length; i++) {
        const d = Km + S[i], j1 = S[i] / d, j2 = -Vmax * S[i] / (d * d), res = v[i] - Vmax * S[i] / d;
        a11 += j1 * j1; a12 += j1 * j2; a22 += j2 * j2; b1 += j1 * res; b2 += j2 * res;
      }
      const det = a11 * a22 - a12 * a12;
      if (det === 0) break;
      const dV = (b1 * a22 - b2 * a12) / det, dK = (a11 * b2 - a12 * b1) / det;
      let step = 1;
      while (Km + step * dK <= 0 || Vmax + step * dV <= 0) step /= 2;
      Vmax += step * dV; Km += step * dK;
      if (Math.abs(dV) < 1e-12 * Math.abs(Vmax) && Math.abs(dK) < 1e-12 * Math.abs(Km)) break;
    }
    return [Vmax, Km];
  }
  // ln of the gamma function (Lanczos, g = 7, nine terms; accurate to about 1e-14 for positive arguments)
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1;
    let a = LG[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(a, b, x) {
    const tiny = 1e-300, qab = a + b, qap = a + 1, qam = a - 1;
    let cc = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let hh = d;
    for (let m = 1; m < 400; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      cc = 1 + aa / cc; if (Math.abs(cc) < tiny) cc = tiny;
      d = 1 / d; hh *= d * cc;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      cc = 1 + aa / cc; if (Math.abs(cc) < tiny) cc = tiny;
      d = 1 / d;
      const delta = d * cc;
      hh *= delta;
      if (Math.abs(delta - 1) < 3e-16) break;
    }
    return hh;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const tTwoTail = (t, df) => betai(df / 2, 0.5, df / (df + t * t));
  const fUpper = (Fv, d1, d2) => betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * Fv));
  function tCritical(df, confidence) {
    const a = 1 - (confidence == null ? 0.95 : confidence);
    let hi = 2;
    while (tTwoTail(hi, df) > a) hi *= 2;
    return bisect((t) => tTwoTail(t, df) - a, 0, hi);
  }
  function fCritical(d1, d2, alphaLevel, twoTailed) {
    const a = (alphaLevel == null ? 0.05 : alphaLevel) / (twoTailed === false ? 1 : 2);
    let hi = 2;
    while (fUpper(hi, d1, d2) > a) hi *= 2;
    return bisect((x) => fUpper(x, d1, d2) - a, 1e-12, hi);
  }
  const Q_ALPHA = [0.10, 0.05, 0.04, 0.02, 0.01];
  const Q_TABLE = { 3: [0.941, 0.970, 0.976, 0.988, 0.994], 4: [0.765, 0.829, 0.846, 0.889, 0.926], 5: [0.642, 0.710, 0.729, 0.780, 0.821], 6: [0.560, 0.625, 0.644, 0.698, 0.740],
    7: [0.507, 0.568, 0.586, 0.637, 0.680], 8: [0.468, 0.526, 0.543, 0.590, 0.634], 9: [0.437, 0.493, 0.510, 0.555, 0.598], 10: [0.412, 0.466, 0.483, 0.527, 0.568] };
  function qCritical(n, confidence) {
    if (!Q_TABLE[n]) fail('The table covers n from 3 to 10.');
    const a = Math.round((1 - (confidence == null ? 0.95 : confidence)) * 1e4) / 1e4, k = Q_ALPHA.findIndex((v) => Math.abs(v - a) < 1e-6);
    if (k < 0) fail('The table covers confidence levels 0.90, 0.95, 0.96, 0.98 and 0.99.');
    return Q_TABLE[n][k];
  }
  function qTest(xs) {
    const s = xs.slice().sort((a, b) => a - b);
    if (s.length < 3) fail('The Q test needs at least three values.');
    const rng = s[s.length - 1] - s[0];
    if (rng === 0) return [0, s[0]];
    const low = (s[1] - s[0]) / rng, high = (s[s.length - 1] - s[s.length - 2]) / rng;
    return high >= low ? [high, s[s.length - 1]] : [low, s[0]];
  }
  function grubbs(xs) { const m = mean(xs), s = stdev(xs); let sus = xs[0]; xs.forEach((x) => { if (Math.abs(x - m) > Math.abs(sus - m)) sus = x; }); return [Math.abs(sus - m) / s, sus]; }
  function grubbsCritical(n, alphaLevel, twoSided) {
    if (n < 3) fail("Grubbs' test needs at least three values.");
    const al = alphaLevel == null ? 0.05 : alphaLevel, a = twoSided === false ? al / n : al / (2 * n), df = n - 2;
    let hi = 2;
    while (tTwoTail(hi, df) / 2 > a) hi *= 2;
    const t = bisect((x) => tTwoTail(x, df) / 2 - a, 0, hi);
    return (n - 1) / Math.sqrt(n) * Math.sqrt(t * t / (n - 2 + t * t));
  }

  // ---------- Hueckel orbitals ----------
  function jacobiEigen(matrix, sweeps) {
    const n = matrix.length, A = matrix.map((row) => row.map(Number)), V = A.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
    for (let s = 0; s < (sweeps || 100); s++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-22) break;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          if (Math.abs(A[p][q]) < 1e-300) continue;
          const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
          const t = theta !== 0 ? Math.sign(theta) / (Math.abs(theta) + Math.sqrt(theta * theta + 1)) : 1;
          const cs = 1 / Math.sqrt(t * t + 1), sn = t * cs;
          for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = cs * akp - sn * akq; A[k][q] = sn * akp + cs * akq; }
          for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = cs * apk - sn * aqk; A[q][k] = sn * apk + cs * aqk; }
          for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = cs * vkp - sn * vkq; V[k][q] = sn * vkp + cs * vkq; }
        }
      }
    }
    const order = A.map((_, i) => i).sort((i, j) => A[i][i] - A[j][j]);
    return [order.map((i) => A[i][i]), order.map((i) => { let vec = V.map((row) => row[i]); const big = vec.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)); if (big < 0) vec = vec.map((x) => -x); return vec; })];
  }
  // x values in E = alpha + x beta, most bonding first, with each orbital's coefficients
  function huckel(nAtoms, bonds) {
    const H = Array.from({ length: nAtoms }, () => new Array(nAtoms).fill(0));
    bonds.forEach((b) => { H[b[0]][b[1]] = H[b[1]][b[0]] = 1; });
    const ev = jacobiEigen(H);
    return { x: ev[0].slice().reverse().map((v) => Math.round(v * 1e10) / 1e10 + 0), vectors: ev[1].slice().reverse() };
  }

  const api = { N_A, k_B, h, c, e, R, F, ATM, R_L_ATM, m_e, u, RYDBERG, KW, atomicWeight, splitCharge, parseFormula, formulaCharge, hill, molarMass, percentComposition, empiricalFormula,
    unsaturation, isotopes, monoisotopicMass, isotopePattern, splitEquation, balanceCoefficients, balance, bisect, equilibrium, quotient, pHStrong, alpha, pHSolution, titrationPH,
    netCharge, isoelectricPoint, bufferCapacity, mean, stdev, linearFit, calibrationUnknown, lineweaverBurk, mmFit, tCritical, fCritical, qCritical, qTest, grubbs, grubbsCritical,
    jacobiEigen, huckel, lgamma };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ToEChem = api;
})(typeof window !== 'undefined' ? window : this);
