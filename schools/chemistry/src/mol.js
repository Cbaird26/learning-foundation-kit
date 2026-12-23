/* Chemistry and Biochemistry Learning Foundation — the structure engine.
   Reads a molecule written in SMILES, checks it, finds its rings, stereocenters and functional groups, lays it out in
   two dimensions and draws it as a skeletal structure in SVG. The same file runs in the page (window.ToEMol) and in
   Node (the validator, the generators and the tests), so what is checked is what is drawn. No library is used. */
(function (root) {
  'use strict';

  // ---------- elements: symbol, atomic number, abridged standard atomic weight (CIAAW), name ----------
  /*ELEMENTS-BEGIN*/
  const EL_DATA = 'H,1,1.0080,hydrogen;He,2,4.0026,helium;Li,3,6.94,lithium;Be,4,9.0122,beryllium;B,5,10.81,boron;C,6,12.011,carbon;N,7,14.007,nitrogen;O,8,15.999,oxygen;F,9,18.998,fluorine;Ne,10,20.180,neon;Na,11,22.990,sodium;Mg,12,24.305,magnesium;Al,13,26.982,aluminum;Si,14,28.085,silicon;P,15,30.974,phosphorus;S,16,32.06,sulfur;Cl,17,35.45,chlorine;Ar,18,39.95,argon;K,19,39.098,potassium;Ca,20,40.078,calcium;Sc,21,44.956,scandium;Ti,22,47.867,titanium;V,23,50.942,vanadium;Cr,24,51.996,chromium;Mn,25,54.938,manganese;Fe,26,55.845,iron;Co,27,58.933,cobalt;Ni,28,58.693,nickel;Cu,29,63.546,copper;Zn,30,65.38,zinc;Ga,31,69.723,gallium;Ge,32,72.630,germanium;As,33,74.922,arsenic;Se,34,78.971,selenium;Br,35,79.904,bromine;Kr,36,83.798,krypton;Rb,37,85.468,rubidium;Sr,38,87.62,strontium;Y,39,88.906,yttrium;Zr,40,91.222,zirconium;Nb,41,92.906,niobium;Mo,42,95.95,molybdenum;Tc,43,-,technetium;Ru,44,101.07,ruthenium;Rh,45,102.91,rhodium;Pd,46,106.42,palladium;Ag,47,107.87,silver;Cd,48,112.41,cadmium;In,49,114.82,indium;Sn,50,118.71,tin;Sb,51,121.76,antimony;Te,52,127.60,tellurium;I,53,126.90,iodine;Xe,54,131.29,xenon;Cs,55,132.91,cesium;Ba,56,137.33,barium;La,57,138.91,lanthanum;Ce,58,140.12,cerium;Pr,59,140.91,praseodymium;Nd,60,144.24,neodymium;Pm,61,-,promethium;Sm,62,150.36,samarium;Eu,63,151.96,europium;Gd,64,157.25,gadolinium;Tb,65,158.93,terbium;Dy,66,162.50,dysprosium;Ho,67,164.93,holmium;Er,68,167.26,erbium;Tm,69,168.93,thulium;Yb,70,173.05,ytterbium;Lu,71,174.97,lutetium;Hf,72,178.49,hafnium;Ta,73,180.95,tantalum;W,74,183.84,tungsten;Re,75,186.21,rhenium;Os,76,190.23,osmium;Ir,77,192.22,iridium;Pt,78,195.08,platinum;Au,79,196.97,gold;Hg,80,200.59,mercury;Tl,81,204.38,thallium;Pb,82,207.2,lead;Bi,83,208.98,bismuth;Po,84,-,polonium;At,85,-,astatine;Rn,86,-,radon;Fr,87,-,francium;Ra,88,-,radium;Ac,89,-,actinium;Th,90,232.04,thorium;Pa,91,231.04,protactinium;U,92,238.03,uranium;Np,93,-,neptunium;Pu,94,-,plutonium;Am,95,-,americium;Cm,96,-,curium;Bk,97,-,berkelium;Cf,98,-,californium;Es,99,-,einsteinium;Fm,100,-,fermium;Md,101,-,mendelevium;No,102,-,nobelium;Lr,103,-,lawrencium;Rf,104,-,rutherfordium;Db,105,-,dubnium;Sg,106,-,seaborgium;Bh,107,-,bohrium;Hs,108,-,hassium;Mt,109,-,meitnerium;Ds,110,-,darmstadtium;Rg,111,-,roentgenium;Cn,112,-,copernicium;Nh,113,-,nihonium;Fl,114,-,flerovium;Mc,115,-,moscovium;Lv,116,-,livermorium;Ts,117,-,tennessine;Og,118,-,oganesson';
  /*ELEMENTS-END*/
  const EL = {};
  EL_DATA.split(';').forEach((r) => { if (!r) return; const p = r.split(','); EL[p[0]] = { sym: p[0], z: +p[1], w: p[2] === '' || p[2] === '-' ? null : +p[2], name: p[3] }; });
  EL['*'] = { sym: 'R', z: 0, w: null, name: 'any group' };
  // monoisotopic masses (the lightest abundant isotope), for mass spectrometry
  /*MONO-BEGIN*/
  const MONO = { H: 1.00782503223, D: 2.01410177812, Li: 7.0160034366, B: 11.00930536, C: 12, N: 14.00307400443, O: 15.99491461957, F: 18.99840316273, Na: 22.9897692820, Mg: 23.985041697, Al: 26.98153853, Si: 27.97692653465, P: 30.97376199842, S: 31.9720711744, Cl: 34.968852682, K: 38.9637064864, Ca: 39.962590863, Mn: 54.938044, Fe: 55.93493633, Co: 58.933194, Cu: 62.92959772, Zn: 63.92914201, As: 74.921595, Se: 79.9165218, Br: 78.9183376, I: 126.9044719 };
  /*MONO-END*/
  const ORGANIC = { B: [3], C: [4], N: [3, 5], O: [2], P: [3, 5], S: [2, 4, 6], F: [1], Cl: [1], Br: [1], I: [1] };
  const AROM_OK = { b: 'B', c: 'C', n: 'N', o: 'O', p: 'P', s: 'S', se: 'Se', as: 'As' };
  const HALO = { F: 1, Cl: 1, Br: 1, I: 1 };

  // ---------- reading SMILES ----------
  function parse(src) {
    const s = String(src == null ? '' : src).trim();
    const mol = { smiles: s, atoms: [], bonds: [], errors: [], warnings: [] };
    const err = (m) => { if (mol.errors.indexOf(m) < 0) mol.errors.push(m); };
    if (!s) { err('the SMILES is empty'); return mol; }
    if (/\s/.test(s)) { err('a SMILES has no spaces'); return mol; }
    const stack = [], ringOpen = {};
    let prev = -1, pend = null, i = 0;
    function addBond(u, v, sym) {
      if (u === v) { err('an atom is bonded to itself'); return null; }
      if (mol.atoms[u].nbrs.indexOf(v) >= 0) { err('two atoms are joined twice (check the ring-closure digits)'); return null; }
      const A = mol.atoms[u], Bm = mol.atoms[v];
      let order = 1, dir = null;
      if (sym === '=') order = 2; else if (sym === '#') order = 3; else if (sym === ':') order = 1.5;
      else if (sym === '/' || sym === '\\') dir = sym;
      else if (sym == null && A.arom && Bm.arom) order = 1.5;
      const b = { i: mol.bonds.length, a: u, b: v, order: order, arom: order === 1.5, dir: dir, ring: false };
      mol.bonds.push(b);
      A.nbrs.push(v); Bm.nbrs.push(u); A.bonds.push(b.i); Bm.bonds.push(b.i);
      return b;
    }
    function addAtom(a) {
      a.i = mol.atoms.length; a.nbrs = []; a.bonds = []; a.slots = [];
      mol.atoms.push(a);
      if (prev >= 0) { addBond(prev, a.i, pend); mol.atoms[prev].slots.push(a.i); a.slots.push(prev); }
      else if (pend) err('a bond symbol has no atom before it');
      if (a.bracket && a.hx >= 1) a.slots.push('H');
      pend = null; prev = a.i;
    }
    function ring(num) {
      if (prev < 0) { err('a ring-closure digit has no atom before it'); return; }
      const o = ringOpen[num];
      if (!o) { const slot = { ring: num }; mol.atoms[prev].slots.push(slot); ringOpen[num] = { atom: prev, sym: pend, slot: slot }; pend = null; return; }
      delete ringOpen[num];
      let sym = pend || o.sym, b;
      if (pend && o.sym && pend !== o.sym && !(/[\/\\]/.test(pend) && /[\/\\]/.test(o.sym))) err('ring closure ' + num + ' is written with two different bonds');
      if (pend && /[\/\\]/.test(pend) && !o.sym) { b = addBond(prev, o.atom, sym); }      // the direction was written at the closing digit
      else b = addBond(o.atom, prev, sym);
      const k = mol.atoms[o.atom].slots.indexOf(o.slot);
      if (k >= 0) mol.atoms[o.atom].slots[k] = prev;
      mol.atoms[prev].slots.push(o.atom);
      pend = null;
    }
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(') { if (prev < 0) err('a branch opens before any atom'); stack.push(prev); i++; continue; }
      if (ch === ')') { if (!stack.length) { err('a closing parenthesis has no opening one'); i++; continue; } if (pend) err('a bond symbol is left hanging before a closing parenthesis'); prev = stack.pop(); pend = null; i++; continue; }
      if ('-=#:/\\'.indexOf(ch) >= 0) { if (pend) err('two bond symbols in a row'); pend = ch; i++; continue; }
      if (ch === '.') { if (pend) err('a bond symbol is left hanging before a dot'); prev = -1; pend = null; i++; continue; }
      if (ch === '%') { const m = /^%(\d\d)/.exec(s.slice(i)); if (!m) { err('% must be followed by two digits'); i++; continue; } ring(+m[1]); i += 3; continue; }
      if (ch >= '0' && ch <= '9') { ring(+ch); i++; continue; }
      if (ch === '[') {
        const j = s.indexOf(']', i);
        if (j < 0) { err('a square bracket is not closed'); break; }
        const body = s.slice(i + 1, j);
        const m = /^(\d+)?(\*|[A-Z][a-z]?|se|as|[bcnops])(@@|@)?(?:H(\d*))?((?:\+\+?|--?|[+-]\d+)?)(?::(\d+))?$/.exec(body);
        if (!m) { err('cannot read the bracket atom [' + body + ']'); i = j + 1; continue; }
        let sym = m[2], arom = false;
        if (AROM_OK[sym]) { arom = true; sym = AROM_OK[sym]; }
        if (sym !== '*' && !EL[sym]) { err('[' + body + '] names no element'); i = j + 1; continue; }
        let charge = 0;
        if (m[5]) { const c = m[5]; charge = c === '+' ? 1 : c === '-' ? -1 : c === '++' ? 2 : c === '--' ? -2 : parseInt(c, 10); }
        addAtom({ el: sym, arom: arom, bracket: true, iso: m[1] ? +m[1] : 0, chir: m[3] || null, hx: m[4] === undefined ? 0 : (m[4] === '' ? 1 : +m[4]), charge: charge, cls: m[6] ? +m[6] : 0, at: [i, j + 1] });
        i = j + 1; continue;
      }
      const two = s.slice(i, i + 2);
      if (two === 'Cl' || two === 'Br') { addAtom({ el: two, arom: false, bracket: false, iso: 0, chir: null, hx: 0, charge: 0, cls: 0, at: [i, i + 2] }); i += 2; continue; }
      if ('BCNOPSFI'.indexOf(ch) >= 0) { addAtom({ el: ch, arom: false, bracket: false, iso: 0, chir: null, hx: 0, charge: 0, cls: 0, at: [i, i + 1] }); i++; continue; }
      if ('bcnops'.indexOf(ch) >= 0) { addAtom({ el: AROM_OK[ch], arom: true, bracket: false, iso: 0, chir: null, hx: 0, charge: 0, cls: 0, at: [i, i + 1] }); i++; continue; }
      if (ch === '*') { addAtom({ el: '*', arom: false, bracket: false, iso: 0, chir: null, hx: 0, charge: 0, cls: 0, at: [i, i + 1] }); i++; continue; }
      err('cannot read "' + ch + '" (an element outside B, C, N, O, P, S, F, Cl, Br and I goes in square brackets)'); i++;
    }
    if (stack.length) err('a parenthesis is not closed');
    if (pend) err('the SMILES ends with a bond symbol');
    Object.keys(ringOpen).forEach((k) => err('ring closure ' + k + ' is opened and never closed'));
    if (!mol.atoms.length) err('the SMILES has no atoms');
    if (mol.errors.length) return mol;
    finish(mol);
    return mol;
  }

  const other = (b, i) => (b.a === i ? b.b : b.a);
  function bondBetween(mol, i, j) {
    const A = mol.atoms[i];
    for (let k = 0; k < A.bonds.length; k++) { const b = mol.bonds[A.bonds[k]]; if (other(b, i) === j) return b; }
    return null;
  }

  // ---------- rings ----------
  function markRingBonds(mol) {
    const A = mol.atoms, B = mol.bonds, n = A.length;
    const disc = new Array(n).fill(-1), low = new Array(n).fill(0);
    let t = 0;
    B.forEach((b) => { b.ring = true; });
    function dfs(u, pb) {
      disc[u] = low[u] = t++;
      A[u].bonds.forEach((bi) => {
        if (bi === pb) return;
        const v = other(B[bi], u);
        if (disc[v] < 0) { dfs(v, bi); low[u] = Math.min(low[u], low[v]); if (low[v] > disc[u]) B[bi].ring = false; }
        else low[u] = Math.min(low[u], disc[v]);
      });
    }
    for (let u = 0; u < n; u++) if (disc[u] < 0) dfs(u, -1);
    A.forEach((a) => { a.ring = a.bonds.some((bi) => B[bi].ring); });
  }
  // a smallest set of smallest rings: candidates from every (atom, ring bond) pair, then independence over GF(2)
  function findRings(mol) {
    const A = mol.atoms, B = mol.bonds, n = A.length;
    markRingBonds(mol);
    const rb = B.filter((b) => b.ring);
    mol.rings = [];
    if (!rb.length) return;
    const ringAtoms = A.filter((a) => a.ring).map((a) => a.i);
    // components of the ring-bond graph, to know how many rings to expect
    const comp = new Array(n).fill(-1); let nc = 0;
    ringAtoms.forEach((s0) => {
      if (comp[s0] >= 0) return;
      const q = [s0]; comp[s0] = nc;
      while (q.length) { const u = q.pop(); A[u].bonds.forEach((bi) => { if (!B[bi].ring) return; const v = other(B[bi], u); if (comp[v] < 0) { comp[v] = nc; q.push(v); } }); }
      nc++;
    });
    const want = rb.length - ringAtoms.length + nc;
    const cands = {};
    ringAtoms.forEach((v) => {
      const par = new Array(n).fill(-1), dist = new Array(n).fill(-1), q = [v];
      dist[v] = 0;
      for (let h = 0; h < q.length; h++) { const u = q[h]; A[u].bonds.forEach((bi) => { if (!B[bi].ring) return; const w = other(B[bi], u); if (dist[w] < 0) { dist[w] = dist[u] + 1; par[w] = u; q.push(w); } }); }
      const path = (x) => { const p = []; while (x !== v && x >= 0) { p.push(x); x = par[x]; } return p; };
      rb.forEach((b) => {
        if (dist[b.a] < 0 || dist[b.b] < 0) return;
        if (par[b.a] === b.b || par[b.b] === b.a) return;
        const pa = path(b.a), pb = path(b.b);
        const seen = {}; let ok = true;
        pa.forEach((x) => { seen[x] = 1; });
        pb.forEach((x) => { if (seen[x]) ok = false; });
        if (!ok) return;
        const cyc = [v].concat(pa.slice().reverse(), pb);
        if (cyc.length < 3) return;
        const key = cyc.slice().sort((x, y) => x - y).join(',');
        if (!cands[key] || cands[key].length > cyc.length) cands[key] = cyc;
      });
    });
    const list = Object.keys(cands).map((k) => cands[k]).sort((x, y) => x.length - y.length);
    const bidx = {}; rb.forEach((b, k) => { bidx[b.i] = k; });
    const basis = [];
    for (let c = 0; c < list.length && mol.rings.length < want; c++) {
      const cyc = list[c], vec = new Uint8Array(rb.length);
      let valid = true;
      for (let k = 0; k < cyc.length; k++) { const b = bondBetween(mol, cyc[k], cyc[(k + 1) % cyc.length]); if (!b || !b.ring) { valid = false; break; } vec[bidx[b.i]] ^= 1; }
      if (!valid) continue;
      basis.forEach((row) => { if (vec[row.pivot]) for (let k = 0; k < vec.length; k++) vec[k] ^= row.vec[k]; });
      let pivot = -1;
      for (let k = 0; k < vec.length; k++) if (vec[k]) { pivot = k; break; }
      if (pivot < 0) continue;
      basis.push({ vec: vec, pivot: pivot });
      mol.rings.push(cyc);
    }
    A.forEach((a) => { a.rings = []; });
    mol.rings.forEach((r, k) => r.forEach((x) => A[x].rings.push(k)));
  }

  // ---------- alternating double bonds for aromatic rings written in lower case ----------
  function kekulize(mol) {
    const A = mol.atoms, B = mol.bonds;
    if (!B.some((b) => b.order === 1.5)) return true;
    const need = A.map((a) => {
      if (!a.arom || !a.bonds.some((bi) => B[bi].order === 1.5)) return false;
      const exo = a.bonds.some((bi) => B[bi].order === 2);
      const deg = a.bonds.length + (a.bracket ? a.hx : 0);
      if (a.el === 'C') return !exo && a.charge === 0;
      if (a.el === 'N' || a.el === 'P' || a.el === 'As') return !exo && ((a.charge === 0 && deg === 2) || (a.charge === 1 && deg === 3));
      if (a.el === 'O' || a.el === 'S' || a.el === 'Se') return a.charge === 1 && deg === 2;
      return false;
    });
    const match = A.map(() => -1);
    const cand = A.filter((a) => need[a.i]).map((a) => a.i);
    const adj = (i) => A[i].bonds.filter((bi) => B[bi].order === 1.5).map((bi) => other(B[bi], i)).filter((j) => need[j]);
    let steps = 0;
    function solve() {
      if (++steps > 200000) return false;
      let best = -1, bestN = 99;
      for (let k = 0; k < cand.length; k++) {
        const c = cand[k]; if (match[c] >= 0) continue;
        const m = adj(c).filter((j) => match[j] < 0).length;
        if (m < bestN) { bestN = m; best = c; if (m <= 1) break; }
      }
      if (best < 0) return true;
      if (bestN === 0) return false;
      const ns = adj(best);
      for (let k = 0; k < ns.length; k++) {
        const j = ns[k]; if (match[j] >= 0) continue;
        match[best] = j; match[j] = best;
        if (solve()) return true;
        match[best] = -1; match[j] = -1;
      }
      return false;
    }
    if (!solve()) return false;
    B.forEach((b) => { if (b.order === 1.5) b.order = match[b.a] === b.b ? 2 : 1; });
    return true;
  }

  // ---------- hydrogens, valence, and the perception that every use needs ----------
  function finish(mol) {
    const A = mol.atoms, B = mol.bonds;
    const err = (m) => { if (mol.errors.indexOf(m) < 0) mol.errors.push(m); };
    findRings(mol);
    B.forEach((b) => { if (b.order === 1.5 && !b.ring) { b.order = 1; b.arom = false; } });
    A.forEach((a) => { if (a.arom && !a.ring) err('a lower-case (aromatic) ' + a.el.toLowerCase() + ' is not in a ring'); });
    if (mol.errors.length) return;
    if (!kekulize(mol)) { err('the aromatic ring cannot be given alternating double bonds (a ring nitrogen that carries a hydrogen is written [nH])'); return; }
    A.forEach((a) => {
      const sum = a.bonds.reduce((t, bi) => t + B[bi].order, 0);
      a.bo = sum;
      const name = (EL[a.el] && EL[a.el].name) || a.el;
      if (a.bracket) {
        a.h = a.hx;
        const tot = sum + a.h;
        let max = null;
        if (a.el === 'C') max = 4 - Math.abs(a.charge);
        else if (a.el === 'N') max = a.charge === 0 ? (tot === 5 ? 5 : 3) : 3 + a.charge;
        else if (a.el === 'O') max = 2 + a.charge;
        else if (a.el === 'B') max = 3 - a.charge;
        else if (a.el === 'H') max = 1;
        if (max != null && tot > max) err(name + ' with charge ' + a.charge + ' cannot have ' + tot + ' bonds (atom ' + (a.i + 1) + ')');
        // an atom in brackets has exactly the hydrogens written, so one that is a bond short of its usual valence carries an
        // unpaired electron (a radical), and a carbon or nitrogen two bonds short is a carbene or a nitrene
        let norm = null;
        if (a.arom) norm = null;
        else if (a.el === 'C') norm = 4 - Math.abs(a.charge);
        else if (a.el === 'N') norm = tot > 3 + a.charge ? null : 3 + a.charge;
        else if (a.el === 'O') norm = 2 + a.charge;
        else if (a.el === 'S' || a.el === 'Se') norm = tot <= 2 + a.charge ? 2 + a.charge : null;
        else if ((HALO[a.el] || a.el === 'H') && a.charge === 0) norm = 1;
        const short = norm == null ? 0 : norm - tot;
        a.rad = short === 1 ? 1 : (short === 2 && (a.el === 'C' || a.el === 'N') ? 2 : 0);
      } else if (a.el === '*') a.h = 0;
      else {
        const vals = ORGANIC[a.el];
        let v;
        for (let k = 0; k < vals.length; k++) if (vals[k] >= sum) { v = vals[k]; break; }
        if (v === undefined) { err(name + ' cannot have ' + sum + ' bonds (atom ' + (a.i + 1) + ')'); a.h = 0; }
        else {
          a.h = v - sum;
          if (v !== vals[0] && a.h > 0) mol.warnings.push(name + ' with ' + sum + ' bonds is given ' + a.h + ' hydrogen' + (a.h > 1 ? 's' : '') + ' to reach a valence of ' + v + ' (atom ' + (a.i + 1) + '); if it is an ion, write it in brackets with its charge');
        }
      }
      if (a.el === 'H' && a.bonds.length > 1) err('a hydrogen has more than one bond');
    });
    if (mol.errors.length) return;
    // which atoms are aromatic: as written in lower case, or found in a ring written with alternating bonds
    perceiveAromatic(mol);
    A.forEach((a) => {
      const tri = a.bonds.some((bi) => B[bi].order === 3), dbl = a.bonds.filter((bi) => B[bi].order === 2).length;
      a.hyb = (tri || dbl >= 2) ? 'sp' : (dbl === 1 || a.aro) ? 'sp2' : 'sp3';
      if (a.el === 'H' || HALO[a.el] && a.bonds.length <= 1) a.hyb = a.el === 'H' ? 's' : 'sp3';
      if (a.el === 'C' && (a.charge === 1 || a.rad === 1) && a.bo + a.h === 3) a.hyb = dbl ? 'sp' : 'sp2';
      if (a.el === 'B' && a.bo + a.h === 3) a.hyb = 'sp2';
    });
    // a lone pair next to a pi bond is delocalized (amide nitrogen, enol or ester oxygen, aniline nitrogen)
    A.forEach((a) => {
      a.conj = false;
      if ((a.el === 'N' || a.el === 'O' || a.el === 'S') && a.hyb === 'sp3' && a.charge <= 0)
        a.conj = a.nbrs.some((j) => A[j].hyb === 'sp2' || A[j].hyb === 'sp');
    });
    symmetry(mol);
    findStereo(mol);
  }

  function perceiveAromatic(mol) {
    const A = mol.atoms, B = mol.bonds;
    A.forEach((a) => { a.aro = false; });
    B.forEach((b) => { b.aro = false; });
    (mol.rings || []).forEach((r) => {
      if (r.length < 5 || r.length > 7) return;
      const written = r.every((x) => A[x].arom);
      let pi = 0, ok = true;
      for (let k = 0; k < r.length && ok; k++) {
        const a = A[r[k]], prev = r[(k + r.length - 1) % r.length], next = r[(k + 1) % r.length];
        const inDouble = [prev, next].some((j) => bondBetween(mol, a.i, j).order === 2);
        const exoDouble = a.bonds.some((bi) => B[bi].order === 2 && r.indexOf(other(B[bi], a.i)) < 0);
        const anyDoubleElsewhere = a.bonds.some((bi) => B[bi].order === 2 && A[other(B[bi], a.i)].ring && r.indexOf(other(B[bi], a.i)) < 0);
        if (inDouble) pi += 1;
        else if (anyDoubleElsewhere) pi += 1;               // a double bond shared with a fused ring
        else if (exoDouble) ok = false;                     // a ring carbonyl: written in upper case, it is not treated as aromatic
        else if ((a.el === 'N' || a.el === 'P') && a.charge === 0 && a.bo + a.h === 3) pi += 2;
        else if ((a.el === 'O' || a.el === 'S' || a.el === 'Se') && a.charge === 0 && a.bo === 2) pi += 2;
        else if (a.el === 'C' && a.charge === -1) pi += 2;
        else if (a.el === 'C' && a.charge === 1) pi += 0;
        else if (a.el === 'B' && a.bo + a.h === 3) pi += 0;
        else ok = false;
      }
      if (written || (ok && pi % 4 === 2)) {
        r.forEach((x) => { A[x].aro = true; });
        for (let k = 0; k < r.length; k++) bondBetween(mol, r[k], r[(k + 1) % r.length]).aro = true;
      }
    });
  }

  // ---------- which atoms are equivalent by constitution (classes), by repeated refinement ----------
  function symmetry(mol) {
    const A = mol.atoms, B = mol.bonds, n = A.length;
    let cls = A.map((a) => [EL[a.el] ? EL[a.el].z : 0, a.bonds.length, a.h, a.charge, a.iso, a.aro ? 1 : 0, a.ring ? 1 : 0].join('.'));
    const compress = (keys) => { const u = Array.from(new Set(keys)).sort(); const m = {}; u.forEach((k, i) => { m[k] = i; }); return keys.map((k) => m[k]); };
    let cur = compress(cls), count = new Set(cur).size;
    for (let it = 0; it < n + 2; it++) {
      // an aromatic bond counts as one kind of bond, whichever way its double bonds happen to be written
      const keys = A.map((a) => cur[a.i] + '|' + a.bonds.map((bi) => (B[bi].aro ? 'a' : B[bi].order) + ':' + cur[other(B[bi], a.i)]).sort().join(','));
      const next = compress(keys), c2 = new Set(next).size;
      cur = next;
      if (c2 === count) break;
      count = c2;
    }
    A.forEach((a) => { a.sym = cur[a.i]; });
  }

  // ---------- stereocenters and double bonds that can be E or Z ----------
  function findStereo(mol) {
    const A = mol.atoms, B = mol.bonds;
    A.forEach((a) => {
      a.stereo = false; a.tied = false;
      const total = a.bonds.length + a.h;
      const tetra = (a.el === 'C' || a.el === 'Si' || a.el === 'Ge' || ((a.el === 'N' || a.el === 'P') && a.charge === 1));
      if (!tetra || a.hyb !== 'sp3' || total !== 4 || a.h > 1) return;
      const keys = a.nbrs.map((j) => 'a' + A[j].sym);
      if (a.h === 1) keys.push('H');
      if (a.nbrs.filter((j) => A[j].el === 'H' && A[j].bonds.length === 1).length + a.h > 1) return;
      const uniq = new Set(keys).size;
      if (uniq === 4) a.stereo = true;
      else if (a.chir) a.tied = true;      // marked @ or @@ in the SMILES although two groups have the same constitution
    });
    // A marked atom with exactly two groups of the same constitution still fixes the shape of the molecule when each of
    // those two groups holds another marked atom: cis and trans 1,4-disubstituted rings, inositols, xylitol. Such an atom
    // (para) gets its wedge, but no R or S from the first sequence rule.
    A.forEach((a) => {
      a.para = false;
      if (!a.tied) return;
      const ks = a.nbrs.map((j) => 'a' + A[j].sym); if (a.h === 1) ks.push('H');
      const cnt = {}; ks.forEach((k) => { cnt[k] = (cnt[k] || 0) + 1; });
      const twice = Object.keys(cnt).filter((k) => cnt[k] === 2);
      if (Object.keys(cnt).length !== 3 || twice.length !== 1 || twice[0] === 'H') return;
      const pair = a.nbrs.filter((j) => 'a' + A[j].sym === twice[0]);
      const marked = (start) => {
        const seen = {}; seen[a.i] = 1; seen[start] = 1; const q = [start]; let hit = false;
        while (q.length) { const x = q.pop(); if (A[x].chir) hit = true; A[x].nbrs.forEach((y) => { if (!seen[y]) { seen[y] = 1; q.push(y); } }); }
        return hit;
      };
      a.para = marked(pair[0]) && marked(pair[1]);
    });
    B.forEach((b) => {
      b.ez = false;
      if (b.order !== 2 || b.aro) return;
      const sm = (mol.rings || []).filter((r) => r.indexOf(b.a) >= 0 && r.indexOf(b.b) >= 0).reduce((m, r) => Math.min(m, r.length), 99);
      if (sm < 8) return;
      const side = (x, y) => {
        const a = A[x];
        if (!(a.el === 'C' || a.el === 'N') || a.bonds.some((bi) => bi !== b.i && B[bi].order > 1)) return false;
        const ks = a.nbrs.filter((j) => j !== y).map((j) => 'a' + A[j].sym);
        for (let k = 0; k < a.h; k++) ks.push('H');
        if (a.el === 'N' && ks.length === 1) ks.push('lp');
        return ks.length === 2 && ks[0] !== ks[1];
      };
      b.ez = side(b.a, b.b) && side(b.b, b.a);
    });
  }

  // ---------- formula, masses, unsaturation ----------
  function counts(mol) {
    const c = {};
    mol.atoms.forEach((a) => {
      const el = a.el === 'H' && a.iso === 2 ? 'D' : a.el;
      c[el] = (c[el] || 0) + 1;
      if (a.h) c.H = (c.H || 0) + a.h;
    });
    return c;
  }
  function hill(c) {
    const keys = Object.keys(c).filter((k) => k !== '*');
    const order = c.C ? ['C', 'H'].filter((k) => c[k]).concat(keys.filter((k) => k !== 'C' && k !== 'H').sort()) : keys.sort();
    return order.map((k) => k + (c[k] > 1 ? c[k] : '')).join('') + (c['*'] ? 'R' + (c['*'] > 1 ? c['*'] : '') : '');
  }
  function formula(mol) {
    const q = mol.atoms.reduce((t, a) => t + a.charge, 0);
    return hill(counts(mol)) + (q ? (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-') : '');
  }
  function mass(mol) {
    const c = counts(mol); let m = 0;
    Object.keys(c).forEach((k) => { const w = k === 'D' ? 2.0141 : (EL[k] && EL[k].w); m += (w == null ? NaN : w) * c[k]; });
    return m;
  }
  function monoMass(mol) {
    const c = counts(mol); let m = 0;
    Object.keys(c).forEach((k) => { m += (MONO[k] == null ? NaN : MONO[k]) * c[k]; });
    return m;
  }
  // rings plus pi bonds
  function unsaturation(mol) {
    const comps = components(mol).length;
    const rings = mol.bonds.length - mol.atoms.length + comps;
    const pi = mol.bonds.reduce((t, b) => t + (b.order - 1), 0);
    return rings + pi;
  }
  function components(mol) {
    const A = mol.atoms, seen = new Array(A.length).fill(false), out = [];
    A.forEach((a) => {
      if (seen[a.i]) return;
      const comp = [], q = [a.i]; seen[a.i] = true;
      while (q.length) { const u = q.pop(); comp.push(u); A[u].nbrs.forEach((v) => { if (!seen[v]) { seen[v] = true; q.push(v); } }); }
      out.push(comp.sort((x, y) => x - y));
    });
    return out;
  }

  // ---------- two-dimensional layout (bond length 1) ----------
  const TAU = Math.PI * 2;
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const norm = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };

  // m points between pu and pv on a circular arc whose chords all have length 1, bulging away from `away`
  function arcPoints(pu, pv, m, away) {
    const d = Math.max(dist(pu, pv), 1e-6);
    const M = [(pu[0] + pv[0]) / 2, (pu[1] + pv[1]) / 2];
    let nx = -(pv[1] - pu[1]) / d, ny = (pv[0] - pu[0]) / d;
    if ((away[0] - M[0]) * nx + (away[1] - M[1]) * ny > 0) { nx = -nx; ny = -ny; }
    const pts = [];
    if (d >= m + 1 - 1e-6) { for (let k = 1; k <= m; k++) pts.push([pu[0] + (pv[0] - pu[0]) * k / (m + 1), pu[1] + (pv[1] - pu[1]) * k / (m + 1)]); return pts; }
    let lo = 1e-7, hi = TAU / (m + 1) - 1e-7;
    const f = (p) => Math.sin((m + 1) * p / 2) / Math.sin(p / 2) - d;
    for (let k = 0; k < 70; k++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
    const phi = (lo + hi) / 2, rho = 1 / (2 * Math.sin(phi / 2)), Phi = (m + 1) * phi;
    const c = [M[0] - nx * rho * Math.cos(Phi / 2), M[1] - ny * rho * Math.cos(Phi / 2)];
    const a0 = Math.atan2(pu[1] - c[1], pu[0] - c[0]);
    let best = 1, bestD = Infinity;
    [1, -1].forEach((sg) => {
      const e = [c[0] + rho * Math.cos(a0 + sg * Phi), c[1] + rho * Math.sin(a0 + sg * Phi)];
      const mid = [c[0] + rho * Math.cos(a0 + sg * Phi / 2), c[1] + rho * Math.sin(a0 + sg * Phi / 2)];
      const side = (mid[0] - M[0]) * nx + (mid[1] - M[1]) * ny;
      const score = dist(e, pv) - (side > 0 ? 1e-3 : 0);
      if (score < bestD) { bestD = score; best = sg; }
    });
    for (let k = 1; k <= m; k++) pts.push([c[0] + rho * Math.cos(a0 + best * k * phi), c[1] + rho * Math.sin(a0 + best * k * phi)]);
    return pts;
  }

  // coordinates for one ring system (rings that share atoms), in its own frame
  function layoutRingSystem(mol, ringIdx) {
    const loc = {}, done = {};
    const rings = ringIdx.map((k) => mol.rings[k]);
    const shared = (r1, r2) => r1.filter((x) => r2.indexOf(x) >= 0).length;
    // start with the ring that touches the most other rings; among equals the largest
    let start = 0, bestKey = -1;
    rings.forEach((r, k) => { const key = rings.filter((q, j) => j !== k && shared(r, q) > 0).length * 100 + r.length; if (key > bestKey) { bestKey = key; start = k; } });
    const polygon = (r) => {
      const k = r.length, rad = 1 / (2 * Math.sin(Math.PI / k)), a0 = k === 4 ? Math.PI / 4 : Math.PI / 2;
      r.forEach((x, j) => { loc[x] = [rad * Math.cos(a0 - TAU * j / k), rad * Math.sin(a0 - TAU * j / k)]; });
    };
    polygon(rings[start]); done[start] = true;
    const centroid = (atoms) => { let x = 0, y = 0, c = 0; atoms.forEach((a) => { if (loc[a]) { x += loc[a][0]; y += loc[a][1]; c++; } }); return c ? [x / c, y / c] : [0, 0]; };
    for (let guard = 0; guard < rings.length; guard++) {
      let pick = -1, pk = -1;
      rings.forEach((r, k) => {
        if (done[k]) return;
        const placed = r.filter((x) => loc[x]).length;
        if (!placed) return;
        const key = (placed === 2 ? 1000 : placed * 10) - r.length * 0.01 + (placed === r.length ? 5000 : 0);
        if (key > pk) { pk = key; pick = k; }
      });
      if (pick < 0) break;
      const r = rings[pick], k = r.length;
      done[pick] = true;
      const placedAtoms = r.filter((x) => loc[x]);
      if (placedAtoms.length === k) continue;
      // the placed ring that shares the most atoms with this one tells which side is taken
      let parent = null, pshare = 0;
      rings.forEach((q, j) => { if (j === pick || !q.every((x) => loc[x])) return; const s = shared(r, q); if (s > pshare) { pshare = s; parent = q; } });
      const away = centroid(parent || placedAtoms);
      if (placedAtoms.length === 1) {
        const s = placedAtoms[0], ps = loc[s];
        const nb = mol.atoms[s].nbrs.filter((x) => loc[x]);
        const cn = centroid(nb);
        let ox = ps[0] - cn[0], oy = ps[1] - cn[1];
        const ol = Math.hypot(ox, oy) || 1; ox /= ol; oy /= ol;
        const rad = 1 / (2 * Math.sin(Math.PI / k)), c = [ps[0] + ox * rad, ps[1] + oy * rad];
        const a0 = Math.atan2(ps[1] - c[1], ps[0] - c[0]), at = r.indexOf(s);
        for (let j = 1; j < k; j++) { const x = r[(at + j) % k]; loc[x] = [c[0] + rad * Math.cos(a0 + TAU * j / k), c[1] + rad * Math.sin(a0 + TAU * j / k)]; }
        continue;
      }
      // every run of unplaced atoms lies between two placed atoms of the ring
      let first = 0;
      while (!(loc[r[first]] && !loc[r[(first + 1) % k]])) first++;
      let j = first;
      for (let count = 0; count < k;) {
        const u = r[j % k];
        let run = [], t = j + 1;
        while (!loc[r[t % k]]) { run.push(r[t % k]); t++; }
        const v = r[t % k];
        if (run.length) {
          // the arc normally bulges away from the ring it is fused to; in a bridged system that side may be taken
          const near = (pts) => { let m = Infinity; pts.forEach((q) => { Object.keys(loc).forEach((y) => { if (+y !== u && +y !== v) m = Math.min(m, dist(q, loc[y])); }); }); return m; };
          const M = [(loc[u][0] + loc[v][0]) / 2, (loc[u][1] + loc[v][1]) / 2];
          const p1 = arcPoints(loc[u], loc[v], run.length, away), p2 = arcPoints(loc[u], loc[v], run.length, [2 * M[0] - away[0], 2 * M[1] - away[1]]);
          const n1 = near(p1), n2 = near(p2);
          let pts = n1 >= n2 - 1e-6 || n1 > 0.8 ? p1 : p2;
          if (Math.max(n1, n2) < 0.45) {
            // both sides are taken: draw the bridge across the inside as a shallow zigzag
            const d = dist(loc[u], loc[v]) || 1, nx = -(loc[v][1] - loc[u][1]) / d, ny = (loc[v][0] - loc[u][0]) / d, m = run.length;
            pts = [];
            for (let q = 1; q <= m; q++) { const t = q / (m + 1), off = (m === 1 ? 0.32 : (q % 2 ? 0.22 : -0.22)); pts.push([loc[u][0] + (loc[v][0] - loc[u][0]) * t + nx * off, loc[u][1] + (loc[v][1] - loc[u][1]) * t + ny * off]); }
          }
          run.forEach((x, q) => { loc[x] = pts[q]; });
        }
        count += t - j; j = t;
        while (count < k && loc[r[(j + 1) % k]]) { j++; count++; }
      }
    }
    // any ring atom still without a place (should not happen): put it near a placed neighbor
    ringIdx.forEach((ri) => mol.rings[ri].forEach((x) => { if (!loc[x]) { const nb = mol.atoms[x].nbrs.filter((y) => loc[y]); const p = nb.length ? loc[nb[0]] : [0, 0]; loc[x] = [p[0] + 0.7, p[1] + 0.7]; } }));
    return loc;
  }

  function layout(mol, opts) {
    opts = opts || {};
    const A = mol.atoms, B = mol.bonds, n = A.length;
    const pos = new Array(n).fill(null);
    // ring systems
    const sysOf = new Array(n).fill(-1), systems = [];
    const rsOfRing = (mol.rings || []).map(() => -1);
    (mol.rings || []).forEach((r, k) => {
      if (rsOfRing[k] >= 0) return;
      const id = systems.length, rs = { rings: [], atoms: [] }, q = [k];
      rsOfRing[k] = id;
      while (q.length) {
        const c = q.pop(); rs.rings.push(c);
        mol.rings.forEach((r2, j) => { if (rsOfRing[j] < 0 && mol.rings[c].some((x) => r2.indexOf(x) >= 0)) { rsOfRing[j] = id; q.push(j); } });
      }
      rs.rings.forEach((ri) => mol.rings[ri].forEach((x) => { if (sysOf[x] < 0) { sysOf[x] = id; rs.atoms.push(x); } }));
      rs.loc = layoutRingSystem(mol, rs.rings);
      rs.placed = false;
      systems.push(rs);
    });
    // sizes of branches, to draw the larger branch as the continuing zigzag
    function branchSize(from, to) {
      const seen = {}; seen[from] = 1; seen[to] = 1;
      const q = [to]; let c = 0;
      while (q.length && c < 400) { const u = q.pop(); c++; A[u].nbrs.forEach((v) => { if (!seen[v]) { seen[v] = 1; q.push(v); } }); }
      return c;
    }
    const placedList = [], parentOf = {};
    const put = (i, p) => { pos[i] = p; placedList.push(i); };
    const minDist = (p, skip) => { let m = Infinity; for (let k = 0; k < placedList.length; k++) { const j = placedList[k]; if (skip && skip[j]) continue; const d = dist(p, pos[j]); if (d < m) m = d; } return m; };
    const linear = (a) => a.bonds.some((bi) => B[bi].order === 3) || a.bonds.filter((bi) => B[bi].order === 2).length >= 2;

    function placeSystem(rs, anchor, target, theta) {
      // put ring-system atom `anchor` at `target`, with its free side pointing back along theta + pi
      const loc = rs.loc, la = loc[anchor];
      const nb = A[anchor].nbrs.filter((x) => sysOf[x] === sysOf[anchor]);
      let cx = 0, cy = 0; nb.forEach((x) => { cx += loc[x][0]; cy += loc[x][1]; }); cx /= nb.length; cy /= nb.length;
      const outLocal = Math.atan2(la[1] - cy, la[0] - cx), want = theta + Math.PI;
      let bestPts = null, bestScore = -Infinity;
      [1, -1].forEach((mir) => {
        const rot = want - mir * outLocal, co = Math.cos(rot), si = Math.sin(rot), pts = {};
        let score = Infinity;
        rs.atoms.forEach((x) => {
          const dx = loc[x][0] - la[0], dy = (loc[x][1] - la[1]) * mir;
          pts[x] = [target[0] + dx * co - dy * si, target[1] + dx * si + dy * co];
          if (x !== anchor) score = Math.min(score, minDist(pts[x]));
        });
        if (score > bestScore + 1e-9) { bestScore = score; bestPts = pts; }
      });
      rs.atoms.forEach((x) => put(x, bestPts[x]));
      rs.placed = true;
    }

    function grow(startAtoms) {
      const stack = startAtoms.slice().reverse();
      while (stack.length) {
        const a = stack.pop(), pa = pos[a];
        let U = A[a].nbrs.filter((x) => !pos[x]);
        if (!U.length) continue;
        const placedN = A[a].nbrs.filter((x) => pos[x]);
        const ex = placedN.map((x) => Math.atan2(pos[x][1] - pa[1], pos[x][0] - pa[0]));
        U = U.map((x) => ({ x: x, size: branchSize(a, x) })).sort((p, q) => q.size - p.size || p.x - q.x).map((o) => o.x);
        const angles = [];
        if (!ex.length) {
          if (U.length === 1) angles.push(-Math.PI / 6);
          else U.forEach((x, k) => angles.push(Math.PI / 2 - TAU * k / U.length - (U.length === 2 ? Math.PI / 3 : 0)));
        } else if (ex.length === 1 && sysOf[a] < 0) {
          const tp = ex[0], p = placedN[0];
          if (linear(A[a])) U.forEach((x, k) => angles.push(tp + Math.PI + (k ? (k % 2 ? 1 : -1) * Math.PI / 3 : 0)));
          else {
            const c1 = tp + TAU / 3, c2 = tp - TAU / 3;
            const at = (t) => [pa[0] + Math.cos(t), pa[1] + Math.sin(t)];
            const gp = A[p].nbrs.filter((x) => pos[x] && x !== a);
            let pref;
            const g = parentOf[p];
            if (g !== undefined && pos[g] && sysOf[p] < 0) {
              // zigzag: continue on the side away from the atom the chain came from (so a backbone runs straight)
              pref = dist(at(c1), pos[g]) >= dist(at(c2), pos[g]) ? c1 : c2;
            } else if (gp.length) {
              // zigzag: go to the side away from the atoms beyond the parent
              let gx = 0, gy = 0; gp.forEach((x) => { gx += pos[x][0]; gy += pos[x][1]; }); gx /= gp.length; gy /= gp.length;
              pref = dist(at(c1), [gx, gy]) >= dist(at(c2), [gx, gy]) ? c1 : c2;
            } else pref = Math.cos(c1) >= Math.cos(c2) ? c1 : c2;
            let alt = pref === c1 ? c2 : c1;
            if (U.length === 1 && minDist(at(pref)) < 0.65 && minDist(at(alt)) > minDist(at(pref)) + 0.2) { const t = pref; pref = alt; alt = t; }
            angles.push(pref);
            if (U.length === 2) angles.push(alt);
            else if (U.length > 2) {
              // the others share the 240 degree gap on the far side of the parent from the main branch
              const sg = norm(alt - tp) < Math.PI ? 1 : -1, m = U.length - 1;
              for (let k = 1; k <= m; k++) angles.push(tp + sg * (TAU * 2 / 3) * k / (m + 1));
            }
          }
        } else {
          // several placed neighbors (a ring atom, or a branch point): share out the widest free angle
          const s = ex.map(norm).sort((p, q) => p - q);
          let g0 = 0, G = -1;
          for (let k = 0; k < s.length; k++) { const w = k + 1 < s.length ? s[k + 1] - s[k] : s[0] + TAU - s[k]; if (w > G + 1e-9) { G = w; g0 = s[k]; } }
          const m = U.length;
          for (let k = 1; k <= m; k++) angles.push(g0 + G * k / (m + 1));
        }
        const crosses = (q) => {
          for (let k = 0; k < B.length; k++) {
            const b = B[k];
            if (!pos[b.a] || !pos[b.b] || b.a === a || b.b === a) continue;
            const p3 = pos[b.a], p4 = pos[b.b];
            const d = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
            const d1 = d(p3, p4, pa), d2 = d(p3, p4, q), d3 = d(pa, q, p3), d4 = d(pa, q, p4);
            if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
          }
          return false;
        };
        const skipA = {}; skipA[a] = 1;
        const used = ex.slice();
        U.forEach((x, k) => {
          if (pos[x]) return;
          let th = angles[k];
          const first = [pa[0] + Math.cos(th), pa[1] + Math.sin(th)];
          if (minDist(first, skipA) < 0.7 || crosses(first)) {
            let bestTh = th, bestKey = -Infinity;
            for (let step = 0; step < 24; step++) {
              const t2 = th + step * Math.PI / 12, q = [pa[0] + Math.cos(t2), pa[1] + Math.sin(t2)];
              let sep = Infinity;
              used.forEach((u) => { const dlt = Math.abs(norm(t2 - u + Math.PI) - Math.PI); if (dlt < sep) sep = dlt; });
              const dev = Math.abs(norm(t2 - th + Math.PI) - Math.PI);
              const key = Math.min(minDist(q, skipA), 1.3) * 2 - (crosses(q) ? 3 : 0) - (sep < Math.PI / 4.5 ? 2 : 0) - dev * 0.25;
              if (key > bestKey) { bestKey = key; bestTh = t2; }
            }
            th = bestTh;
          }
          used.push(th);
          const target = [pa[0] + Math.cos(th), pa[1] + Math.sin(th)];
          if (sysOf[x] >= 0 && !systems[sysOf[x]].placed) { const rs = systems[sysOf[x]]; placeSystem(rs, x, target, th); rs.atoms.slice().reverse().forEach((y) => stack.push(y)); }
          else { put(x, target); stack.push(x); }
          parentOf[x] = a;
        });
      }
    }

    // lay out each connected piece, then set the pieces side by side
    const comps = components(mol);
    let offX = 0;
    comps.forEach((comp) => {
      const before = placedList.length;
      const sysHere = systems.filter((rs) => comp.indexOf(rs.atoms[0]) >= 0);
      // A long open chain (a peptide backbone, a fatty acid with a ring at one end) is drawn first, as one zigzag, and
      // its rings hang from it; otherwise the drawing starts from the largest ring system.
      const chain = (() => {
        const open = comp.filter((x) => !A[x].ring), inOpen = {}; open.forEach((x) => { inOpen[x] = 1; });
        const far = (s0) => { const d = {}; d[s0] = 1; const q = [s0]; let last = s0; for (let h = 0; h < q.length; h++) { const u = q[h]; last = u; A[u].nbrs.forEach((v) => { if (inOpen[v] && d[v] === undefined) { d[v] = d[u] + 1; q.push(v); } }); } return { end: last, len: d[last], seen: d }; };
        let best = { len: 0 }; const done = {};
        open.forEach((x) => { if (done[x]) return; const f1 = far(x); Object.keys(f1.seen).forEach((k) => { done[k] = 1; }); const f2 = far(f1.end); if (f2.len > best.len) best = { len: f2.len, e1: f1.end, e2: f2.end }; });
        return best;
      })();
      const bigRing = sysHere.reduce((m, rs) => Math.max(m, rs.atoms.length), 0);
      if (sysHere.length && !(chain.len >= 9 && chain.len > bigRing)) {
        const rs = sysHere.slice().sort((p, q) => q.atoms.length - p.atoms.length)[0];
        rs.atoms.forEach((x) => put(x, rs.loc[x].slice()));
        rs.placed = true;
        grow(rs.atoms);
      } else if (sysHere.length) {
        const s0 = Math.min(chain.e1, chain.e2);
        put(s0, [0, 0]);
        grow([s0]);
      } else {
        // the two ends of the longest chain
        const far = (s0) => { const d = {}; d[s0] = 0; const q = [s0]; let last = s0; for (let h = 0; h < q.length; h++) { const u = q[h]; last = u; A[u].nbrs.forEach((v) => { if (d[v] === undefined) { d[v] = d[u] + 1; q.push(v); } }); } return last; };
        const e1 = far(comp[0]), e2 = far(e1);
        const s0 = Math.min(e1, e2) === e1 ? e1 : e2;
        put(s0, [0, 0]);
        grow([s0]);
      }
      const mine = placedList.slice(before);
      // tidy this piece on its own, then shift it to the right of the pieces before it
      untangle(mol, pos, mine);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      mine.forEach((x) => { minX = Math.min(minX, pos[x][0]); maxX = Math.max(maxX, pos[x][0]); minY = Math.min(minY, pos[x][1]); maxY = Math.max(maxY, pos[x][1]); });
      mine.forEach((x) => { pos[x] = [pos[x][0] - minX + offX, pos[x][1] - (minY + maxY) / 2]; });
      offX += (maxX - minX) + 2.2;
    });
    mol.pos = pos;
    fixDoubleBonds(mol);
    if (comps.length === 1) orient(mol, opts);
    assignWedges(mol);
    mol.clash = clashScore(mol, pos, null);
    return mol;
  }

  // how badly atoms and bonds sit on top of each other (0 is clean)
  function clashScore(mol, pos, subset) {
    const A = mol.atoms, B = mol.bonds, list = subset || A.map((a) => a.i);
    let s = 0;
    for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
      const i = list[p], j = list[q];
      if (!pos[i] || !pos[j]) continue;
      const d = dist(pos[i], pos[j]);
      if (d < 0.6 && A[i].nbrs.indexOf(j) < 0) s += (0.6 - d) * (0.6 - d) * 10 + 1;
    }
    const inset = subset ? (() => { const m = {}; subset.forEach((x) => { m[x] = 1; }); return m; })() : null;
    const bl = B.filter((b) => pos[b.a] && pos[b.b] && (!inset || (inset[b.a] && inset[b.b])));
    bl.forEach((b) => {
      const p = pos[b.a], q = pos[b.b], dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
      if (L > 1.7 || L < 0.45) s += 1;
      for (let k = 0; k < list.length; k++) {
        const i = list[k];
        if (i === b.a || i === b.b || !pos[i]) continue;
        const t = ((pos[i][0] - p[0]) * dx + (pos[i][1] - p[1]) * dy) / (L2 || 1);
        if (t <= 0.05 || t >= 0.95) continue;
        if (Math.hypot(pos[i][0] - (p[0] + t * dx), pos[i][1] - (p[1] + t * dy)) < 0.28) s += 1;
      }
    });
    const cross = (p1, p2, p3, p4) => {
      const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
      return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
    };
    for (let p = 0; p < bl.length; p++) for (let q = p + 1; q < bl.length; q++) {
      const b1 = bl[p], b2 = bl[q];
      if (b1.a === b2.a || b1.a === b2.b || b1.b === b2.a || b1.b === b2.b) continue;
      if (cross(pos[b1.a], pos[b1.b], pos[b2.a], pos[b2.b])) s += 1;
    }
    return s;
  }

  // remove overlaps by mirroring a branch across the bond that carries it, where that helps
  function untangle(mol, pos, atoms) {
    const A = mol.atoms, B = mol.bonds;
    let score = clashScore(mol, pos, atoms);
    if (score === 0) return;
    const inset = {}; atoms.forEach((x) => { inset[x] = 1; });
    const cand = B.filter((b) => !b.ring && b.order === 1 && inset[b.a] && A[b.a].bonds.length > 1 && A[b.b].bonds.length > 1);
    const side = (from, to) => { const seen = {}; seen[from] = 1; seen[to] = 1; const q = [to], out = []; while (q.length) { const u = q.pop(); out.push(u); A[u].nbrs.forEach((v) => { if (!seen[v]) { seen[v] = 1; q.push(v); } }); } return out; };
    const moves = [];
    cand.forEach((b) => { const s1 = side(b.a, b.b), s2 = side(b.b, b.a); if (s1.length <= s2.length) moves.push({ a: b.a, b: b.b, set: s1 }); else moves.push({ a: b.b, b: b.a, set: s2 }); });
    moves.sort((p, q) => p.set.length - q.set.length);
    const reflect = (mv) => {
      const p = pos[mv.a], q = pos[mv.b], dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy;
      mv.set.forEach((x) => { const vx = pos[x][0] - p[0], vy = pos[x][1] - p[1], t = (vx * dx + vy * dy) / L; pos[x] = [p[0] + 2 * t * dx - vx, p[1] + 2 * t * dy - vy]; });
    };
    // also try swinging a branch to the other zigzag side: mirror across the line through the pivot along its other bond
    for (let sweep = 0; sweep < 3 && score > 0; sweep++) {
      let improved = false;
      for (let k = 0; k < moves.length && score > 0; k++) {
        reflect(moves[k]);
        const s2 = clashScore(mol, pos, atoms);
        if (s2 < score - 1e-9) { score = s2; improved = true; } else reflect(moves[k]);
      }
      if (!improved) break;
    }
    if (score > 0) {
      // last resort: nudge overlapping atoms of open chains apart
      for (let it = 0; it < 40; it++) {
        let moved = false;
        for (let p = 0; p < atoms.length; p++) for (let q = p + 1; q < atoms.length; q++) {
          const i = atoms[p], j = atoms[q];
          if (A[i].nbrs.indexOf(j) >= 0) continue;
          const d = dist(pos[i], pos[j]);
          if (d < 0.55) {
            const ux = d > 1e-6 ? (pos[j][0] - pos[i][0]) / d : 1, uy = d > 1e-6 ? (pos[j][1] - pos[i][1]) / d : 0, sh = (0.6 - d) / 2;
            if (!A[i].ring) { pos[i] = [pos[i][0] - ux * sh, pos[i][1] - uy * sh]; moved = true; }
            if (!A[j].ring) { pos[j] = [pos[j][0] + ux * sh, pos[j][1] + uy * sh]; moved = true; }
          }
        }
        if (!moved) break;
      }
    }
  }

  // ---------- cis and trans as written with / and \ ----------
  function wantedSides(mol) {
    // for each double bond with marks on both ends: the marked neighbor on each end and whether it is "above"
    const A = mol.atoms, B = mol.bonds, out = [];
    B.forEach((b) => {
      if (b.order !== 2) return;
      const mark = (x, y) => {
        let res = null;
        A[x].bonds.forEach((bi) => {
          const s = B[bi];
          if (s.i === b.i || !s.dir || res) return;
          const nb = other(s, x);
          // s.a was written first. If the neighbor was written first, "/" puts it below x; otherwise "/" puts it above
          const above = s.a === nb ? s.dir === '\\' : s.dir === '/';
          res = { nb: nb, above: above };
        });
        return res;
      };
      const m1 = mark(b.a, b.b), m2 = mark(b.b, b.a);
      if (m1 && m2) out.push({ bond: b, n1: m1.nb, n2: m2.nb, cis: m1.above === m2.above });
    });
    return out;
  }
  function fixDoubleBonds(mol) {
    const A = mol.atoms, pos = mol.pos;
    wantedSides(mol).forEach((w) => {
      const b = w.bond;
      if (b.ring) return;
      const p = pos[b.a], q = pos[b.b];
      const sideOf = (x) => Math.sign((q[0] - p[0]) * (pos[x][1] - p[1]) - (q[1] - p[1]) * (pos[x][0] - p[0]));
      const cisNow = sideOf(w.n1) === sideOf(w.n2);
      if (cisNow === w.cis) return;
      const seen = {}; seen[b.a] = 1; seen[b.b] = 1;
      const st = [b.b], set = [];
      while (st.length) { const u = st.pop(); set.push(u); A[u].nbrs.forEach((v) => { if (!seen[v]) { seen[v] = 1; st.push(v); } }); }
      const dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy;
      set.forEach((x) => { const vx = pos[x][0] - p[0], vy = pos[x][1] - p[1], t = (vx * dx + vy * dy) / L; pos[x] = [p[0] + 2 * t * dx - vx, p[1] + 2 * t * dy - vy]; });
    });
    mol.ezWritten = wantedSides(mol).map((w) => ({ a: w.bond.a, b: w.bond.b, n1: w.n1, n2: w.n2, cis: w.cis }));
  }

  // ---------- turn the drawing so it is wide rather than tall (or narrow enough for a phone) ----------
  // The four fused rings of a steroid (6-6-6-5 in a row), or null. Returns the rings in the order A, B, C, D.
  function steroidRings(mol) {
    const R = mol.rings || [];
    if (R.length !== 4) return null;
    const sizes = R.map((r) => r.length).sort().join('');
    if (sizes !== '5666') return null;
    const shares = (p, q) => p.filter((x) => q.indexOf(x) >= 0).length;
    const adj = R.map((p, i) => R.map((q, j) => (i !== j && shares(p, q) === 2 ? 1 : 0)));
    const deg = adj.map((row) => row.reduce((t, v) => t + v, 0));
    if (deg.slice().sort().join('') !== '1122') return null;
    const d = R.findIndex((r, i) => r.length === 5 && deg[i] === 1);
    if (d < 0) return null;
    const c = adj[d].indexOf(1), b = adj[c].findIndex((v, j) => v && j !== d), a = adj[b].findIndex((v, j) => v && j !== c);
    if (a < 0 || deg[a] !== 1 || R[a].length !== 6) return null;
    return [R[a], R[b], R[c], R[d]];
  }
  function orient(mol, opts) {
    const pos = mol.pos, n = pos.length;
    const cen = (r) => { let x = 0, y = 0; r.forEach((i) => { x += pos[i][0]; y += pos[i][1]; }); return [x / r.length, y / r.length]; };
    const st = steroidRings(mol);
    if (st) {
      // ring A on the left, A and B side by side, C above and to the right of B, D on the far right
      let A0 = cen(st[0]), B0 = cen(st[1]);
      const th = -Math.atan2(B0[1] - A0[1], B0[0] - A0[0]), co = Math.cos(th), si = Math.sin(th);
      for (let i = 0; i < n; i++) pos[i] = [pos[i][0] * co - pos[i][1] * si, pos[i][0] * si + pos[i][1] * co];
      A0 = cen(st[0]); B0 = cen(st[1]); const C0 = cen(st[2]);
      if ((B0[0] - A0[0]) * (C0[1] - B0[1]) - (B0[1] - A0[1]) * (C0[0] - B0[0]) < 0) for (let i = 0; i < n; i++) pos[i] = [pos[i][0], -pos[i][1]];
      return;
    }
    const box = (th) => {
      const co = Math.cos(th), si = Math.sin(th);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < n; i++) { const x = pos[i][0] * co - pos[i][1] * si, y = pos[i][0] * si + pos[i][1] * co; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return [x1 - x0, y1 - y0];
    };
    const maxW = opts.maxW || 0;
    let best = 0, bestKey = -Infinity;
    for (let k = 0; k < 12; k++) {
      const th = k * Math.PI / 6, b = box(th);
      let key;
      if (maxW) key = b[0] <= maxW ? 1000 - b[1] : -b[0];
      else key = b[0] - b[1];
      if (k === 0) key += 0.35;                                   // keep the conventional pose unless turning clearly helps
      if (key > bestKey + 1e-9) { bestKey = key; best = th; }
    }
    if (best) { const co = Math.cos(best), si = Math.sin(best); for (let i = 0; i < n; i++) pos[i] = [pos[i][0] * co - pos[i][1] * si, pos[i][0] * si + pos[i][1] * co]; }
    // the drawing reads in the order the SMILES is written: its first atom sits in the left half (a half turn if not)
    let x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i < n; i++) { if (pos[i][0] < x0) x0 = pos[i][0]; if (pos[i][0] > x1) x1 = pos[i][0]; }
    if (x1 - x0 > 1.2 && pos[0][0] > (x0 + x1) / 2 + 0.26) for (let i = 0; i < n; i++) pos[i] = [-pos[i][0], -pos[i][1]];
  }

  // ---------- wedges and hashes for stereocenters marked @ or @@ ----------
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  function det3(P) {
    const u = sub3(P[1], P[0]), v = sub3(P[2], P[0]), w = sub3(P[3], P[0]);
    return u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
  }
  function freeAngle(mol, i, extra) {
    const pos = mol.pos, p = pos[i];
    const s = mol.atoms[i].nbrs.map((j) => norm(Math.atan2(pos[j][1] - p[1], pos[j][0] - p[0]))).concat(extra || []).sort((x, y) => x - y);
    if (!s.length) return 0;
    let best = 0, bestKey = -Infinity;
    for (let k = 0; k < s.length; k++) {
      const w = k + 1 < s.length ? s[k + 1] - s[k] : s[0] + TAU - s[k], th = s[k] + w / 2;
      const q = [p[0] + 0.75 * Math.cos(th), p[1] + 0.75 * Math.sin(th)];
      let near = Infinity;
      for (let j = 0; j < pos.length; j++) if (j !== i && pos[j]) near = Math.min(near, dist(q, pos[j]));
      const key = Math.min(near, 1.2) + w * 0.15;
      if (key > bestKey) { bestKey = key; best = th; }
    }
    return best;
  }
  function assignWedges(mol) {
    const A = mol.atoms, B = mol.bonds, pos = mol.pos;
    B.forEach((b) => { b.wedge = null; });
    mol.drawnH = [];
    A.forEach((a) => {
      if (!a.chir || !(a.stereo || a.para)) return;
      if (a.bonds.length + a.h !== 4 || a.h > 1) return;
      const order = a.slots.map((s) => (s === 'H' ? 'H' : (typeof s === 'number' ? s : null)));
      if (order.length !== 4 || order.indexOf(null) >= 0) return;
      const want = a.chir === '@' ? -1 : 1, p = pos[a.i];
      const flat = (j) => [pos[j][0] - p[0], pos[j][1] - p[1], 0];
      const cands = a.bonds.map((bi) => B[bi]).filter((b) => b.order === 1 && !b.wedge).map((b) => {
        const j = other(b, a.i), o = A[j];
        // how many atoms lie beyond this bond: a wedge belongs on a small substituent, not on the backbone
        const seen = {}; seen[a.i] = 1; seen[j] = 1; const q = [j]; let size = 0;
        while (q.length && size < 40) { const x = q.pop(); size++; A[x].nbrs.forEach((y) => { if (!seen[y]) { seen[y] = 1; q.push(y); } }); }
        let sc = -size - 0.1 * o.bonds.length;
        if (b.ring) sc -= 100;
        if (o.chir && (o.stereo || o.para)) sc -= 50;
        if (o.bonds.length === 1) sc += 20;
        if (o.el === 'H') sc += 40;
        return { b: b, j: j, sc: sc };
      }).sort((x, y) => y.sc - x.sc);
      if (a.h === 1 && (!cands.length || cands[0].sc < -40)) {
        // every bond is in a ring or leads to another stereocenter: draw the hydrogen and put the wedge on it
        const th = freeAngle(mol, a.i), h = [0.72 * Math.cos(th), 0.72 * Math.sin(th)];
        const P = order.map((o) => (o === 'H' ? [h[0], h[1], 1] : flat(o)));
        const v = det3(P);
        if (Math.abs(v) < 1e-4) return;
        mol.drawnH.push({ at: a.i, x: p[0] + h[0], y: p[1] + h[1], type: Math.sign(v) === want ? 'up' : 'down' });
        return;
      }
      for (let k = 0; k < cands.length; k++) {
        const c = cands[k];
        const drawn = a.nbrs.map((j) => { const f = flat(j); if (j === c.j) f[2] = 1; return f; });
        let hp = null;
        if (a.h === 1) { hp = [0, 0, 0]; drawn.forEach((d) => { hp[0] -= d[0]; hp[1] -= d[1]; hp[2] -= d[2]; }); const L = Math.hypot(hp[0], hp[1], hp[2]) || 1; hp = [hp[0] / L, hp[1] / L, hp[2] / L]; }
        const P = order.map((o) => (o === 'H' ? hp : (() => { const f = flat(o); if (o === c.j) f[2] = 1; return f; })()));
        const v = det3(P);
        if (Math.abs(v) < 0.05) continue;
        c.b.wedge = { from: a.i, type: Math.sign(v) === want ? 'up' : 'down' };
        return;
      }
    });
  }

  // ---------- Cahn–Ingold–Prelog priorities (rule 1, with duplicate atoms) and R/S, E/Z ----------
  // order the groups on an atom from highest to lowest priority; null when two groups cannot be told apart by rule 1
  function cipOrder(mol, center, groups) {
    const A = mol.atoms, zOf = (i) => (EL[A[i].el] ? EL[A[i].el].z : 0);
    // one shared tree-builder so comparisons use the same memo
    const B = mol.bonds; let uid = 0;
    const mk = (z, atom, parent, path) => ({ id: uid++, z: z, atom: atom, parent: parent, path: path, kids: null });
    function kids(node) {
      if (node.kids) return node.kids;
      const out = [];
      if (node.atom >= 0) {
        const a = A[node.atom];
        a.bonds.forEach((bi) => {
          const b = B[bi], y = other(b, a.i), ord = b.order === 1.5 ? 2 : b.order;
          if (y !== node.parent) {
            if (node.path[y]) out.push(mk(zOf(y), -1, a.i, null));
            else { const np = Object.assign({}, node.path); np[y] = 1; out.push(mk(zOf(y), y, a.i, np)); }
          }
          for (let k = 1; k < ord; k++) out.push(mk(zOf(y), -1, a.i, null));
        });
        for (let k = 0; k < a.h; k++) out.push(mk(1, -1, a.i, null));
      }
      node.kids = out;
      return out;
    }
    const memo = {};
    function spheres(node, d) {
      const key = node.id + ':' + d;
      if (memo[key]) return memo[key];
      const L = [[node.z]];
      if (d > 0) {
        const ks = kids(node).slice().sort((x, y) => cmp(y, x, d - 1));
        const subs = ks.map((k) => spheres(k, d - 1));
        for (let lev = 1; lev <= d; lev++) { let row = []; subs.forEach((s) => { if (s[lev - 1]) row = row.concat(s[lev - 1]); }); L.push(row); }
      }
      memo[key] = L;
      return L;
    }
    function cmp(x, y, d) {
      const a = spheres(x, d), b = spheres(y, d);
      for (let lev = 0; lev <= d; lev++) {
        const ra = a[lev] || [], rb = b[lev] || [], m = Math.max(ra.length, rb.length);
        for (let k = 0; k < m; k++) { const va = ra[k] || 0, vb = rb[k] || 0; if (va !== vb) return va - vb; }
      }
      return 0;
    }
    const roots = groups.map((g) => {
      if (g === 'H') return mk(1, -1, center, null);
      if (g === 'lp') return mk(0, -1, center, null);
      const path = {}; path[center] = 1; path[g] = 1;
      return mk(zOf(g), g, center, path);
    });
    const DEPTH = 6;
    const idx = groups.map((_, k) => k).sort((p, q) => cmp(roots[q], roots[p], DEPTH));
    for (let k = 0; k + 1 < idx.length; k++) if (cmp(roots[idx[k]], roots[idx[k + 1]], DEPTH) === 0) return null;
    return idx.map((k) => groups[k]);
  }
  function parity(from, to) {
    const p = from.map((x) => to.indexOf(x)); let odd = 0;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) odd ^= 1;
    return odd;
  }
  // R or S for every marked stereocenter, E or Z for every marked double bond; '?' where rule 1 does not decide
  function descriptors(mol) {
    const A = mol.atoms, out = { atoms: {}, bonds: {} };
    A.forEach((a) => {
      if (!a.chir || !a.stereo) return;
      const order = a.slots.map((s) => (s === 'H' ? 'H' : (typeof s === 'number' ? s : null)));
      if (order.length !== 4 || order.indexOf(null) >= 0) return;
      const pr = cipOrder(mol, a.i, order);
      if (!pr) { out.atoms[a.i] = '?'; return; }
      const target = [pr[3], pr[0], pr[1], pr[2]];
      const odd = parity(order, target);
      out.atoms[a.i] = ((a.chir === '@') !== !!odd) ? 'R' : 'S';
    });
    (mol.ezWritten || wantedSides(mol).map((w) => ({ a: w.bond.a, b: w.bond.b, n1: w.n1, n2: w.n2, cis: w.cis }))).forEach((w) => {
      const b = bondBetween(mol, w.a, w.b);
      if (!b || !b.ez) return;
      const top = (x, y) => {
        const a = A[x], g = a.nbrs.filter((j) => j !== y);
        for (let k = 0; k < a.h; k++) g.push('H');
        if (a.el === 'N' && g.length === 1) g.push('lp');
        const pr = cipOrder(mol, x, g);
        return pr ? pr[0] : null;
      };
      const t1 = top(w.a, w.b), t2 = top(w.b, w.a);
      if (t1 == null || t2 == null) { out.bonds[b.i] = '?'; return; }
      const flips = (t1 !== w.n1 ? 1 : 0) + (t2 !== w.n2 ? 1 : 0);
      const cisTop = flips % 2 === 0 ? w.cis : !w.cis;
      out.bonds[b.i] = cisTop ? 'Z' : 'E';
    });
    return out;
  }

  // ---------- which atoms sit in the same surroundings in space: what a spectrum can and cannot tell apart ----------
  // Two atoms with the same constitution are the same to a spectrometer only when a symmetry of the molecule's shape carries one onto the
  // other: a turn (the two CH3 of propane) or a mirror image (the two CH3 of propan-2-ol). The two CH3 on C2 of 2-methylbut-2-ene have
  // the same constitution and are different (one is cis to the third CH3); so are the two CH3 of the isopropyl group of menthol (the
  // ring's chirality centers stay the same way round whichever of the two is looked at). A meso compound is the opposite case: its R
  // center and its S center are mirror images of each other and give one signal.
  // Method. List every way of renumbering the atoms that keeps the bonds. Keep a renumbering when it leaves every atom that has four
  // places around it the same way round (a turn of the whole molecule), or turns every one of them the other way round (a mirror image),
  // and in both cases keeps cis partners cis across every double bond and amide bond. Atoms that a kept renumbering exchanges are the same.
  // Taken as free: rotation about single bonds, ring flips, inversion at nitrogen. Taken as fixed: double bonds outside small rings and
  // the C–N bond of an amide. Where the SMILES leaves a configuration open and the answer depends on it, the result is marked unsure.
  const TETRA = { B: 1, C: 1, N: 1, Al: 1, Si: 1, P: 1, S: 1, Cl: 1, Ge: 1, As: 1, Se: 1, Br: 1, Sn: 1, I: 1 };
  function automorphisms(mol, limit) {
    const A = mol.atoms, n = A.length, out = [];
    const kind = (b) => (b.aro ? 'a' : b.order);
    const order = [], seen = new Array(n).fill(false), via = new Array(n).fill(-1);
    for (let s = 0; s < n; s++) {
      if (seen[s]) continue;
      seen[s] = true; const q = [s];
      while (q.length) { const x = q.shift(); order.push(x); A[x].nbrs.forEach((y) => { if (!seen[y]) { seen[y] = true; via[y] = x; q.push(y); } }); }
    }
    const map = new Array(n).fill(-1), used = new Array(n).fill(false), bySym = {};
    A.forEach((a) => { (bySym[a.sym] = bySym[a.sym] || []).push(a.i); });
    const fits = (x, y) => {
      if (used[y] || A[x].sym !== A[y].sym) return false;
      const ax = A[x];
      for (let k = 0; k < ax.bonds.length; k++) {
        const b = mol.bonds[ax.bonds[k]], m = map[other(b, x)];
        if (m < 0) continue;
        const b2 = bondBetween(mol, y, m);
        if (!b2 || kind(b2) !== kind(b)) return false;
      }
      return true;
    };
    let full = true;
    (function rec(k) {
      if (out.length >= limit) { full = false; return; }
      if (k === n) { out.push(map.slice()); return; }
      const x = order[k], cands = via[x] >= 0 ? A[map[via[x]]].nbrs : bySym[A[x].sym];
      for (let c = 0; c < cands.length; c++) {
        const y = cands[c];
        if (!fits(x, y)) continue;
        map[x] = y; used[y] = true;
        rec(k + 1);
        map[x] = -1; used[y] = false;
        if (!full) return;
      }
    })(0);
    return { list: out, full: full };
  }
  function shape(mol) {
    if (mol.shape) return mol.shape;
    const A = mol.atoms, B = mol.bonds, n = A.length;
    const flat = A.map((a) => a.sym), own = A.map((a) => a.i);
    // cls: a number for every atom, the same number for atoms in the same surroundings. unsure: why the count cannot be given. loose:
    // the count is sure, but which atom pairs with which is not (the SMILES does not say which of two equal groups lies on which side)
    const done = (cls, why, loose) => (mol.shape = { cls: cls, flat: flat, unsure: why || null, loose: !!loose });
    // atoms with four places around them (a lone pair on sulfur or phosphorus is a place; nitrogen inverts, so it is not held)
    const centers = [], cIndex = new Array(n).fill(-1);
    let odd = null;
    A.forEach((a) => {
      const c = a.nbrs.length + a.h, dbl = a.bonds.filter((bi) => B[bi].order === 2).length;
      if (c >= 5 || (c === 4 && !TETRA[a.el])) { odd = odd || a.el; return; }
      let L = null;
      if (c === 4 && a.h <= 1) L = a.nbrs.concat(a.h ? ['H'] : []);
      else if (c === 3 && a.h <= 1 && (((a.el === 'S' || a.el === 'Se') && ((a.charge === 1 && dbl === 0) || (a.charge === 0 && dbl === 1))) || ((a.el === 'P' || a.el === 'As') && a.charge === 0 && dbl === 0)))
        L = a.nbrs.concat(a.h ? ['H'] : [], ['lp']);
      if (!L) return;
      let hand = null;
      if (a.chir) {
        const wr = a.slots.map((s) => (s === 'H' ? 'H' : (typeof s === 'number' ? s : null)));
        if (wr.length === 4 && wr.indexOf(null) < 0 && L.every((x) => wr.indexOf(x) >= 0)) { L = wr; hand = a.chir === '@' ? 1 : -1; }
      }
      cIndex[a.i] = centers.length;
      centers.push({ i: a.i, L: L, hand: hand });
    });
    if (odd) return done(flat, 'the engine does not work out the shape around an atom of ' + ((EL[odd] && EL[odd].name) || odd) + ' with that many bonds');
    // bonds that hold their two ends in one plane: double bonds, and amide C–N bonds
    const units = [], unitOf = {};
    const ligs = (x, y) => { const a = A[x], g = a.nbrs.filter((j) => j !== y); for (let k = 0; k < a.h; k++) g.push('H'); return g; };
    const written = {};
    wantedSides(mol).forEach((w) => { written[w.bond.i] = w; });
    B.forEach((b) => {
      if (b.order === 2 && !b.aro) {
        const side = (x, y) => {
          const a = A[x];
          if (!(a.el === 'C' || a.el === 'N') || a.bonds.some((bi) => bi !== b.i && B[bi].order > 1)) return null;
          const g = ligs(x, y);
          if (a.el === 'N' && g.length === 1) g.push('lp');
          return g.length === 2 && !(g[0] === 'H' && g[1] === 'H') ? g : null;
        };
        const Lu = side(b.a, b.b), Lw = side(b.b, b.a);
        if (!Lu || !Lw) return;
        let cis = null;
        const w = written[b.i];
        if (w) { const i = Lu.indexOf(w.n1), j = Lw.indexOf(w.n2); if (i >= 0 && j >= 0) cis = (w.cis === (i === j)); }
        if (cis == null) {
          // in a ring of fewer than twelve atoms a double bond is cis unless the SMILES says otherwise: the two ring neighbors lie on one side
          const ring = (mol.rings || []).filter((r) => r.indexOf(b.a) >= 0 && r.indexOf(b.b) >= 0).sort((p, q) => p.length - q.length)[0];
          if (ring && ring.length < 12) {
            const i = Lu.findIndex((x) => typeof x === 'number' && ring.indexOf(x) >= 0), j = Lw.findIndex((x) => typeof x === 'number' && ring.indexOf(x) >= 0);
            if (i >= 0 && j >= 0) cis = (i === j);
          }
        }
        unitOf[b.i] = units.length;
        units.push({ b: b.i, u: b.a, w: b.b, Lu: Lu, Lw: Lw, cis: cis, doubt: false, rot: false });
      } else if (b.order === 1 && !b.ring) {
        [[b.a, b.b], [b.b, b.a]].forEach((pr) => {
          const ni = pr[0], ci = pr[1], N = A[ni], C = A[ci];
          if (unitOf[b.i] !== undefined) return;
          if (N.el !== 'N' || N.aro || N.charge !== 0 || N.nbrs.length + N.h !== 3 || N.bonds.some((bi) => B[bi].order > 1)) return;
          let Lc = null, doubt = false;
          if (C.el === 'C' && !C.aro) {
            const dbl = C.nbrs.filter((j) => (A[j].el === 'O' || A[j].el === 'S') && bondBetween(mol, ci, j).order === 2);
            if (dbl.length !== 1 || C.nbrs.length + C.h !== 3) return;
            const rest = ligs(ci, ni).filter((x) => x !== dbl[0])[0];
            doubt = typeof rest === 'number' && (A[rest].el === 'N' || A[rest].el === 'O' || A[rest].el === 'S');
            Lc = [dbl[0], rest];
          } else if (C.el === 'N' && !C.aro && C.charge === 0) {      // an N-nitroso group holds its nitrogen the way an amide does
            const dbl = C.nbrs.filter((j) => A[j].el === 'O' && bondBetween(mol, ci, j).order === 2);
            if (dbl.length !== 1 || C.nbrs.length !== 2 || C.h !== 0) return;
            Lc = [dbl[0], 'lp'];
          } else return;
          let Ln = ligs(ni, ci);
          if (Ln.length !== 2 || (Ln[0] === 'H' && Ln[1] === 'H')) return;
          const heavy = Ln.filter((x) => typeof x === 'number');
          let cis = null, rot = false;
          if (heavy.length === 1) { Ln = [heavy[0], 'H']; cis = true; }     // the usual form of a secondary amide: the group on nitrogen lies on the oxygen's side
          else if (flat[heavy[0]] !== flat[heavy[1]]) rot = true;          // two different groups on nitrogen: two forms, each with its own signals
          unitOf[b.i] = units.length;
          units.push({ b: b.i, u: ci, w: ni, Lu: Lc, Lw: Ln, cis: cis, doubt: doubt, rot: rot });
        });
      }
    });
    if (units.some((u) => u.rot)) return done(flat, 'an amide with two different groups on its nitrogen is a mixture of two forms, which can each give their own signals');
    // A charge or an unpaired electron that can be drawn on more than one atom (cyclopentadienide, an enolate of a 1,3-diketone, a
    // 1,3-dialkylimidazolium ion, an allyl cation) makes atoms the same that the one written structure shows as different. The engine reads
    // one structure, so it gives no count when carbons or hydrogen-bearing atoms that differ as written are alike once charges and bond
    // orders are left out.
    if (A.some((a) => a.charge !== 0 || a.rad)) {
      const squeeze = (keys) => { const u = Array.from(new Set(keys)).sort(), m = {}; u.forEach((k, i) => { m[k] = i; }); return keys.map((k) => m[k]); };
      let cur = squeeze(A.map((a) => [EL[a.el] ? EL[a.el].z : 0, a.nbrs.length, a.h, a.iso, a.ring ? 1 : 0].join('.'))), count = new Set(cur).size;
      for (let it = 0; it < n + 2; it++) {
        const next = squeeze(A.map((a) => cur[a.i] + '|' + a.nbrs.map((j) => cur[j]).sort().join(','))), c2 = new Set(next).size;
        cur = next;
        if (c2 === count) break;
        count = c2;
      }
      const seen = {};
      for (let i = 0; i < n; i++) {
        if (!(A[i].el === 'C' || A[i].h > 0)) continue;
        if (seen[cur[i]] === undefined) seen[cur[i]] = flat[i];
        else if (seen[cur[i]] !== flat[i]) return done(flat, 'the charge or the unpaired electron of this structure can be drawn on more than one atom, which makes atoms the same that the one written structure shows as different');
      }
    }
    const au = automorphisms(mol, 20000);
    if (!au.full) return done(flat, 'the molecule has more equal parts than the engine sorts out');
    const autos = au.list;
    if (autos.length <= 1) return done(own, null);
    // how each renumbering carries each center and each planar bond
    const im = (s, l) => (typeof l === 'number' ? s[l] : l);
    const terms = autos.map((s) => {
      const ct = [], ut = [];
      for (let ci = 0; ci < centers.length; ci++) {
        const c = centers[ci], cj = cIndex[s[c.i]];
        if (cj < 0) return null;
        const img = c.L.map((l) => im(s, l)), to = centers[cj].L;
        if (img.some((x) => to.indexOf(x) < 0)) return null;
        ct.push([ci, cj, parity(img, to) ? -1 : 1]);
      }
      for (let ui = 0; ui < units.length; ui++) {
        const u = units[ui], b2 = bondBetween(mol, s[u.u], s[u.w]), uj = b2 ? unitOf[b2.i] : undefined;
        if (uj === undefined) return null;
        const t = units[uj], same = t.u === s[u.u];
        const ix = (same ? t.Lu : t.Lw).indexOf(im(s, u.Lu[0])), jy = (same ? t.Lw : t.Lu).indexOf(im(s, u.Lw[0]));
        if (ix < 0 || jy < 0) return null;
        ut.push([ui, uj, ix === jy ? 1 : -1]);
      }
      return { c: ct, u: ut };
    });
    const hand = centers.map((c) => (c.hand == null ? 1 : c.hand)), side = units.map((u) => (u.cis === false ? -1 : 1));
    function partition(useDoubt) {
      const par = own.slice();
      const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      autos.forEach((s, k) => {
        const t = terms[k];
        if (!t) return;
        for (let q = 0; q < t.u.length; q++) { const e = t.u[q]; if (!useDoubt && units[e[0]].doubt) continue; if (side[e[0]] * side[e[1]] * e[2] !== 1) return; }
        let pos = 0, neg = 0;
        for (let q = 0; q < t.c.length; q++) { const e = t.c[q]; if (hand[e[0]] * hand[e[1]] * e[2] === 1) pos++; else neg++; if (pos && neg) return; }
        for (let i = 0; i < n; i++) if (s[i] !== i) { const a = find(i), b = find(s[i]); if (a !== b) par[Math.max(a, b)] = Math.min(a, b); }
      });
      return own.map(find);
    }
    // what a partition looks like from outside: how many atoms of each constitution share each set of surroundings
    const outline = (p) => { const size = {}; p.forEach((r) => { size[r] = (size[r] || 0) + 1; }); return Object.keys(size).map((r) => flat[r] + ':' + size[r]).sort().join(','); };
    // The two bridgeheads of a small bridged ring system cannot be chosen independently: both of their outside bonds point away from the
    // rings (norbornane, bicyclo[2.2.2]octane, adamantane, cubane). For two ring atoms that are not bonded to each other and are joined by
    // three separate bridges of one to three atoms (seven at most together), the bridges run clockwise at one end when they run
    // counterclockwise at the other, each seen from outside.
    const ringNb = (i) => A[i].nbrs.filter((j) => bondBetween(mol, i, j).ring);
    const heads = centers.map((c, k) => ({ k: k, i: c.i, rn: ringNb(c.i) })).filter((h) => h.rn.length === 3 && centers[h.k].L.length === 4);
    const rel = [];
    for (let x = 0; x < heads.length; x++) for (let y = x + 1; y < heads.length; y++) {
      const U = heads[x], W = heads[y];
      if (A[U.i].nbrs.indexOf(W.i) >= 0) continue;
      const paths = (start, blocked) => {     // every way from one neighbor of U to the first neighbor of W it reaches, three atoms at most
        const out = [];
        (function go(path) {
          const last = path[path.length - 1];
          if (W.rn.indexOf(last) >= 0) { out.push(path.slice()); return; }
          if (path.length === 3) return;
          ringNb(last).forEach((z) => { if (z === U.i || z === W.i || blocked[z] || path.indexOf(z) >= 0) return; path.push(z); go(path); path.pop(); });
        })([start]);
        return out;
      };
      const found = {};
      if (W.rn.indexOf(U.rn[0]) < 0 || true) {
        paths(U.rn[0], {}).forEach((p1) => {
          const b1 = {}; p1.forEach((z) => { b1[z] = 1; });
          if (b1[U.rn[1]] || b1[U.rn[2]]) return;
          paths(U.rn[1], b1).forEach((p2) => {
            const b2 = Object.assign({}, b1); p2.forEach((z) => { b2[z] = 1; });
            if (b2[U.rn[2]]) return;
            paths(U.rn[2], b2).forEach((p3) => {
              if (p1.length + p2.length + p3.length > 7) return;
              const ends = [p1[p1.length - 1], p2[p2.length - 1], p3[p3.length - 1]];
              if (new Set(ends).size !== 3) return;
              const exo = (h) => centers[h.k].L.filter((l) => h.rn.indexOf(l) < 0)[0];
              const su = parity([U.rn[0], U.rn[1], U.rn[2], exo(U)], centers[U.k].L) ? -1 : 1, sw = parity([ends[0], ends[1], ends[2], exo(W)], centers[W.k].L) ? -1 : 1;
              found[-su * sw] = 1;
            });
          });
        });
      }
      const rs = Object.keys(found);
      if (rs.length === 1) rel.push([U.k, W.k, +rs[0]]);
    }
    let link = centers.map((_, k) => k), turn = centers.map(() => 1);     // hand[k] = hand[link[k]] * turn[k], followed up to the root
    const rootOf = (k) => { let f = 1; while (link[k] !== k) { f *= turn[k]; k = link[k]; } return [k, f]; };
    let clash = false;
    rel.forEach((r) => { const a = rootOf(r[0]), b = rootOf(r[1]); if (a[0] === b[0]) { if (a[1] * b[1] !== r[2]) clash = true; } else { link[a[0]] = b[0]; turn[a[0]] = a[1] * b[1] * r[2]; } });
    if (clash) { link = centers.map((_, k) => k); turn = centers.map(() => 1); }
    // configurations the SMILES leaves open matter only where a renumbering moves the center or the bond onto another one
    const movedAtom = new Array(n).fill(false);
    autos.forEach((s) => { for (let i = 0; i < n; i++) if (s[i] !== i) movedAtom[i] = true; });
    const groupsOf = {};
    centers.forEach((c, k) => { const r = rootOf(k); (groupsOf[r[0]] = groupsOf[r[0]] || []).push([k, r[1]]); });
    const vars = [];
    Object.keys(groupsOf).forEach((r) => {
      const g = groupsOf[r], known = g.filter((e) => centers[e[0]].hand != null)[0];
      if (known) { const base = centers[known[0]].hand * known[1]; g.forEach((e) => { if (centers[e[0]].hand == null) hand[e[0]] = base * e[1]; }); }
      else if (g.some((e) => movedAtom[centers[e[0]].i])) vars.push(['c', g]);
      else g.forEach((e) => { hand[e[0]] = e[1]; });
    });
    units.forEach((u, ui) => { if (u.cis == null && autos.some((s) => { const b2 = bondBetween(mol, s[u.u], s[u.w]); return !b2 || b2.i !== u.b; })) vars.push(['u', ui]); });
    if (vars.length > 12 || Math.pow(2, vars.length) * autos.length > 400000) return done(flat, 'the SMILES leaves too many configurations open for the engine to try them all');
    const hasDoubt = units.some((u) => u.doubt);
    let first = null, firstKey = null, firstOutline = null, open = false, loose = false, doubtful = false;
    for (let mask = 0; mask < (1 << vars.length); mask++) {
      vars.forEach((v, k) => { const val = (mask >> k) & 1 ? -1 : 1; if (v[0] === 'c') v[1].forEach((e) => { hand[e[0]] = val * e[1]; }); else side[v[1]] = val; });
      const p = partition(true), key = p.join(','), ol = outline(p);
      if (first == null) { first = p; firstKey = key; firstOutline = ol; }
      else if (ol !== firstOutline) open = true;
      else if (key !== firstKey) loose = true;
      if (hasDoubt && outline(partition(false)) !== ol) doubtful = true;
    }
    if (open) return done(flat, 'which atoms are the same depends on a configuration the SMILES does not give (write @ or @@ on the centers, / and \\ on the double bonds)');
    if (doubtful) return done(flat, 'the C–N bond of a carbamate or a urea turns neither fast nor slowly at room temperature, so how many signals its groups give depends on the conditions');
    return done(first, null, loose);
  }

  // ---------- functional groups (each atom belongs to at most one) ----------
  function findGroups(mol) {
    const A = mol.atoms, B = mol.bonds, taken = {}, out = [];
    const ord = (i, j) => { const b = bondBetween(mol, i, j); return b ? b.order : 0; };
    const isC = (i) => A[i].el === 'C';
    const add = (type, name, atoms) => { if (atoms.some((x) => taken[x])) return false; atoms.forEach((x) => { taken[x] = 1; }); out.push({ type: type, name: name, atoms: atoms.slice().sort((x, y) => x - y) }); return true; };
    const dblO = (c) => A[c].nbrs.filter((j) => A[j].el === 'O' && ord(c, j) === 2 && A[j].bonds.length === 1);
    const carbonylC = (i) => isC(i) && dblO(i).length === 1;
    const inRing3 = (x, y, z) => (mol.rings || []).some((r) => r.length === 3 && r.indexOf(x) >= 0 && r.indexOf(y) >= 0 && r.indexOf(z) >= 0);
    const sameRing = (x, y) => A[x].rings && A[x].rings.some((k) => A[y].rings.indexOf(k) >= 0);
    // carbonyl compounds
    A.forEach((c) => {
      if (!carbonylC(c.i) || c.aro) return;
      const o = dblO(c.i)[0];
      const rest = c.nbrs.filter((j) => j !== o);
      const sO = rest.filter((j) => A[j].el === 'O' && ord(c.i, j) === 1), sN = rest.filter((j) => A[j].el === 'N' && ord(c.i, j) === 1);
      const sX = rest.filter((j) => HALO[A[j].el]), sS = rest.filter((j) => A[j].el === 'S' && ord(c.i, j) === 1);
      if (sO.length === 2) return add('carbonate', 'carbonate', [c.i, o].concat(sO));
      if (sO.length === 1 && sN.length === 1) return add('carbamate', 'carbamate', [c.i, o, sO[0], sN[0]]);
      if (sN.length === 2) return add('urea', 'urea', [c.i, o].concat(sN));
      if (sO.length === 1) {
        const x = sO[0], ox = A[x];
        if (ox.h === 1 || ox.nbrs.some((j) => A[j].el === 'H')) return add('carboxylic acid', 'carboxylic acid', [c.i, o, x]);
        if (ox.charge === -1 && ox.bonds.length === 1) return add('carboxylate', 'carboxylate ion', [c.i, o, x]);
        const oc = ox.nbrs.filter((j) => j !== c.i)[0];
        if (oc != null && carbonylC(oc)) { const o2 = dblO(oc)[0]; return add('anhydride', 'acid anhydride', [c.i, o, x, oc, o2]); }
        return add('ester', sameRing(c.i, x) ? 'ester in a ring (lactone)' : 'ester', [c.i, o, x]);
      }
      if (sN.length === 1) {
        const nC = A[sN[0]].nbrs.filter((j) => isC(j)).length;
        return add('amide', (nC === 1 ? 'primary' : nC === 2 ? 'secondary' : 'tertiary') + ' amide' + (sameRing(c.i, sN[0]) ? ' in a ring (lactam)' : ''), [c.i, o, sN[0]]);
      }
      if (sX.length === 1) return add('acyl halide', 'acyl halide', [c.i, o, sX[0]]);
      if (sS.length === 1) return add('thioester', 'thioester', [c.i, o, sS[0]]);
      if (c.h >= 1 || rest.some((j) => A[j].el === 'H')) return add('aldehyde', 'aldehyde', [c.i, o]);
      return add('ketone', 'ketone', [c.i, o]);
    });
    // nitro, nitrile, sulfur and phosphorus oxides
    A.forEach((a) => {
      if (taken[a.i]) return;
      const os = a.nbrs.filter((j) => A[j].el === 'O' && A[j].bonds.length === 1 && (ord(a.i, j) === 2 || A[j].charge === -1));
      if (a.el === 'N' && os.length === 2 && a.nbrs.length === 3) return add('nitro', 'nitro group', [a.i].concat(os));
      if (a.el === 'C' && a.nbrs.some((j) => A[j].el === 'N' && ord(a.i, j) === 3)) { const nn = a.nbrs.filter((j) => A[j].el === 'N' && ord(a.i, j) === 3)[0]; return add('nitrile', 'nitrile', [a.i, nn]); }
      if (a.el === 'S') {
        const dO = a.nbrs.filter((j) => A[j].el === 'O' && ord(a.i, j) === 2), sO = a.nbrs.filter((j) => A[j].el === 'O' && ord(a.i, j) === 1), sN = a.nbrs.filter((j) => A[j].el === 'N');
        if (dO.length === 2 && sN.length >= 1) return add('sulfonamide', 'sulfonamide', [a.i].concat(dO, [sN[0]]));
        if (dO.length === 2 && sO.length >= 1) return add('sulfonic acid', A[sO[0]].h || A[sO[0]].charge ? 'sulfonic acid' : 'sulfonate ester', [a.i].concat(dO, sO));
        if (dO.length === 2) return add('sulfone', 'sulfone', [a.i].concat(dO));
        if (dO.length === 1) return add('sulfoxide', 'sulfoxide', [a.i].concat(dO));
      }
      if (a.el === 'P') { const allO = a.nbrs.filter((j) => A[j].el === 'O'); if (allO.length >= 3) return add('phosphate', 'phosphate', [a.i].concat(allO)); }
    });
    // acetals and hemiacetals, epoxides, ethers, alcohols and phenols, peroxides
    A.forEach((c) => {
      if (taken[c.i] || !isC(c.i) || c.hyb !== 'sp3') return;
      const os = c.nbrs.filter((j) => A[j].el === 'O' && !taken[j] && ord(c.i, j) === 1);
      if (os.length === 2) {
        const hy = os.filter((j) => A[j].h === 1 || A[j].nbrs.some((y) => A[y].el === 'H'));
        const cc = os.every((j) => A[j].nbrs.every((y) => !carbonylC(y)));
        if (!cc) return;
        if (hy.length === 1) return add('hemiacetal', 'hemiacetal', [c.i].concat(os));
        if (hy.length === 0) return add('acetal', 'acetal', [c.i].concat(os));
      }
    });
    A.forEach((o) => {
      if (taken[o.i]) return;
      if (o.el === 'O' && o.charge === 0) {
        const cs = o.nbrs.filter((j) => isC(j)), hs = o.h + o.nbrs.filter((j) => A[j].el === 'H').length, oo = o.nbrs.filter((j) => A[j].el === 'O');
        if (oo.length === 1 && !taken[oo[0]]) return add('peroxide', 'peroxide', [o.i, oo[0]]);
        if (cs.length === 2 && inRing3(o.i, cs[0], cs[1]) && !taken[cs[0]] && !taken[cs[1]]) return add('epoxide', 'epoxide', [o.i, cs[0], cs[1]]);
        if (cs.length === 2) return add('ether', 'ether', [o.i]);
        if (cs.length === 1 && hs === 1) {
          const c = A[cs[0]];
          if (c.aro) return add('phenol', 'phenol (a hydroxyl group on an aromatic ring)', [o.i]);
          if (c.hyb === 'sp2') return add('enol', 'enol (a hydroxyl group on a double-bonded carbon)', [o.i]);
          const nC = c.nbrs.filter((j) => isC(j)).length;
          return add('alcohol', (nC <= 1 ? 'primary' : nC === 2 ? 'secondary' : 'tertiary') + ' alcohol', [o.i]);
        }
      }
      if (o.el === 'S' && o.charge === 0 && o.bo <= 2) {
        const ss = o.nbrs.filter((j) => A[j].el === 'S' && !taken[j]);
        if (ss.length === 1) return add('disulfide', 'disulfide', [o.i, ss[0]]);
        if (o.h === 1 || o.nbrs.some((j) => A[j].el === 'H')) return add('thiol', 'thiol', [o.i]);
        if (o.nbrs.filter((j) => isC(j)).length === 2 && !o.aro) return add('sulfide', 'sulfide (thioether)', [o.i]);
      }
    });
    // nitrogen groups
    A.forEach((nn) => {
      if (taken[nn.i] || nn.el !== 'N') return;
      if (nn.aro) return;
      const dbl = nn.nbrs.filter((j) => ord(nn.i, j) === 2);
      if (dbl.length === 1 && isC(dbl[0]) && !taken[dbl[0]] && !A[dbl[0]].aro) return add('imine', 'imine', [nn.i, dbl[0]]);
      if (dbl.length === 1 && A[dbl[0]].el === 'N' && !taken[dbl[0]]) return add('azo', 'azo group', [nn.i, dbl[0]]);
      if (dbl.length) return;
      const cs = nn.nbrs.filter((j) => isC(j));
      if (nn.charge === 1 && cs.length === 4) return add('ammonium', 'quaternary ammonium ion', [nn.i]);
      if (!cs.length) return;
      const k = cs.length;
      const aryl = cs.some((j) => A[j].aro);
      return add('amine', (k === 1 ? 'primary' : k === 2 ? 'secondary' : 'tertiary') + (aryl ? ' aromatic' : '') + ' amine' + (nn.charge === 1 ? ' (protonated)' : ''), [nn.i]);
    });
    // halides
    A.forEach((x) => {
      if (taken[x.i] || !HALO[x.el] || x.nbrs.length !== 1 || !isC(x.nbrs[0])) return;
      const c = A[x.nbrs[0]];
      if (c.aro) return add('aryl halide', 'aryl halide', [x.i]);
      if (c.hyb === 'sp2') return add('vinyl halide', 'vinyl halide', [x.i]);
      const nC = c.nbrs.filter((j) => isC(j)).length;
      return add('alkyl halide', (nC <= 1 ? 'primary' : nC === 2 ? 'secondary' : 'tertiary') + ' alkyl halide', [x.i]);
    });
    // alkenes, alkynes, aromatic rings
    B.forEach((b) => {
      if (b.aro || taken[b.a] || taken[b.b] || !isC(b.a) || !isC(b.b)) return;
      if (b.order === 2) add('alkene', 'alkene', [b.a, b.b]);
      if (b.order === 3) add('alkyne', 'alkyne', [b.a, b.b]);
    });
    const aroSeen = {};
    A.forEach((a) => {
      if (!a.aro || aroSeen[a.i]) return;
      const q = [a.i], set = []; aroSeen[a.i] = 1;
      while (q.length) { const u = q.pop(); set.push(u); A[u].bonds.forEach((bi) => { const v = other(B[bi], u); if (B[bi].aro && !aroSeen[v]) { aroSeen[v] = 1; q.push(v); } }); }
      const free = set.filter((x) => !taken[x]);
      if (free.length < set.length) return;
      const het = set.some((x) => A[x].el !== 'C');
      add('arene', het ? 'aromatic ring containing a heteroatom' : 'aromatic ring', set);
    });
    return out;
  }

  // ---------- words for an atom, for screen readers and for people checking a question ----------
  const BOND_WORD = { 2: ' (double bond)', 3: ' (triple bond)' };
  function atomWords(mol, i) {
    const A = mol.atoms, a = A[i];
    const nm = (x) => (x.el === '*' ? 'a group R' : ((EL[x.el] && EL[x.el].name) || x.el));
    const parts = a.nbrs.map((j) => nm(A[j]) + (BOND_WORD[bondBetween(mol, i, j).order] || ''));
    const list = parts.length ? 'bonded to ' + (parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]) : 'not bonded to another atom';
    const h = a.h ? (a.h === 1 ? 'one hydrogen' : a.h + ' hydrogens') : 'no hydrogens';
    const q = (a.charge ? ', charge ' + (a.charge > 0 ? '+' : '−') + Math.abs(a.charge) : '') + (a.rad === 1 ? ', one unpaired electron' : a.rad === 2 ? ', two non-bonding electrons' : '');
    return nm(a) + (a.aro ? ' in an aromatic ring' : a.ring ? ' in a ring' : '') + ', ' + list + '; ' + h + q;
  }
  function describe(mol) {
    const g = findGroups(mol), d = descriptors(mol);
    const lines = [formula(mol) + ', molar mass ' + mass(mol).toFixed(2) + ', ' + mol.atoms.length + ' atoms drawn, unsaturation ' + unsaturation(mol)];
    mol.atoms.forEach((a) => {
      lines.push('  atom ' + (a.i + 1) + (a.cls ? ' [label ' + a.cls + ']' : '') + ': ' + atomWords(mol, a.i) + '; ' + a.hyb + (a.conj ? ' (lone pair delocalized)' : '') +
        (a.stereo ? '; stereocenter' + (d.atoms[a.i] ? ' ' + d.atoms[a.i] : ' (not marked)') : '') + (a.para ? '; marked, with two groups of the same constitution that differ in configuration (a wedge is drawn; no R or S from the first rule)' : a.tied ? '; marked @ but two of its groups are the same, so it is not a stereocenter and no wedge is drawn' : ''));
    });
    mol.bonds.forEach((b) => { if (b.ez) lines.push('  double bond ' + (b.a + 1) + '=' + (b.b + 1) + ': can be E or Z' + (d.bonds[b.i] ? ', written as ' + d.bonds[b.i] : ', not marked')); });
    g.forEach((x, k) => lines.push('  group ' + (k + 1) + ': ' + x.name + ' (atoms ' + x.atoms.map((y) => y + 1).join(', ') + ')'));
    return lines.join('\n');
  }

  // ---------- what can be clicked, and which targets an answer names ----------
  function targets(mol, pick) {
    if (pick === 'bond') return mol.bonds.map((b) => ({ id: 'b' + b.i, words: 'bond between atom ' + (b.a + 1) + ' (' + mol.atoms[b.a].el + ') and atom ' + (b.b + 1) + ' (' + mol.atoms[b.b].el + ')' + (b.order === 2 ? ', double' : b.order === 3 ? ', triple' : ', single'), atoms: [b.a, b.b] }));
    if (pick === 'group') return findGroups(mol).map((g, k) => ({ id: 'g' + k, words: g.name, atoms: g.atoms, type: g.type }));
    return mol.atoms.map((a) => ({ id: 'a' + a.i, words: 'atom ' + (a.i + 1) + ': ' + atomWords(mol, a.i), atoms: [a.i] }));
  }
  // answer: label numbers written in the SMILES as [C:1]; for bonds "1-2". Returns { ids, errors }
  function resolve(mol, pick, spec) {
    const A = mol.atoms, errs = [], ids = [];
    const byCls = (n) => A.filter((a) => a.cls === n).map((a) => a.i);
    const items = String(spec == null ? '' : spec).split(/[,;]\s*|\s+/).filter(Boolean);
    if (!items.length) errs.push('the answer names no label');
    const T = targets(mol, pick);
    items.forEach((it) => {
      if (pick === 'bond') {
        const m = /^(\d+)-(\d+)$/.exec(it);
        if (!m) { errs.push('a bond answer is written as two labels joined by a hyphen, such as 1-2 (found "' + it + '")'); return; }
        const xs = byCls(+m[1]), ys = byCls(+m[2]); let n = 0;
        xs.forEach((x) => ys.forEach((y) => { const b = bondBetween(mol, x, y); if (b) { ids.push('b' + b.i); n++; } }));
        if (!n) errs.push('no bond joins an atom labelled ' + m[1] + ' to an atom labelled ' + m[2]);
        return;
      }
      if (!/^\d+$/.test(it)) { errs.push('an answer is a label number written in the SMILES, such as 1 for [CH2:1] (found "' + it + '")'); return; }
      const xs = byCls(+it);
      if (!xs.length) { errs.push('no atom in the SMILES carries the label :' + it); return; }
      xs.forEach((x) => {
        if (pick === 'group') { const g = T.filter((t) => t.atoms.indexOf(x) >= 0)[0]; if (!g) errs.push('the atom labelled :' + it + ' is not part of a functional group the page can offer'); else ids.push(g.id); }
        else ids.push('a' + x);
      });
    });
    return { ids: Array.from(new Set(ids)), errors: errs };
  }
  // a key for every target: two targets with the same key are the same by symmetry (the same surroundings in space, see shape(), and the
  // same R or S, so the R center and the S center of a meso compound stay two different things to click)
  function classes(mol, pick) {
    const A = mol.atoms, d = descriptors(mol), out = {}, S = shape(mol);
    // where the shape cannot be settled, fall back on constitution alone: more atoms then count as the same, never fewer
    const ak = (i) => (S.unsure || S.loose ? 's' + A[i].sym : 'o' + S.cls[i]) + (d.atoms[i] ? d.atoms[i] : '') + (A[i].para ? 'p' : '');
    targets(mol, pick).forEach((t) => {
      if (t.id[0] === 'b') { const b = mol.bonds[+t.id.slice(1)]; out[t.id] = [ak(b.a), ak(b.b)].sort().join('~') + '/' + (b.aro ? 'a' : b.order) + (d.bonds[b.i] || ''); }
      else if (t.id[0] === 'g') out[t.id] = t.type + '/' + t.atoms.map(ak).sort().join('~');
      else out[t.id] = ak(t.atoms[0]);
    });
    return out;
  }
  // sets of targets the engine can work out for itself, to check a writer's key against
  function derive(mol, what) {
    const A = mol.atoms, w = String(what || '').trim().toLowerCase();
    const atoms = (f) => A.filter(f).map((a) => 'a' + a.i);
    const heavyC = (a) => a.nbrs.filter((j) => A[j].el === 'C').length;
    const unsure = (out) => { if (A.some((a) => a.para)) out.unsure = 'an atom of this molecule has two groups of the same constitution that differ only in configuration, which the engine does not rank'; return out; };
    if (w === 'chirality-centers') return unsure(atoms((a) => a.stereo));
    if (w === 'sp3-carbons' || w === 'sp2-carbons' || w === 'sp-carbons') { const h = w.split('-')[0]; return atoms((a) => a.el === 'C' && a.hyb === h); }
    if (w === 'aromatic-atoms') return atoms((a) => a.aro);
    if (w === 'heteroatoms') return atoms((a) => a.el !== 'C' && a.el !== 'H');
    if (w === 'carbonyl-carbons') return atoms((a) => a.el === 'C' && a.nbrs.some((j) => A[j].el === 'O' && bondBetween(mol, a.i, j).order === 2));
    if (w === 'hbond-donors') return atoms((a) => (a.el === 'N' || a.el === 'O') && (a.h > 0 || a.nbrs.some((j) => A[j].el === 'H')));
    if (w === 'hbond-acceptors') return atoms((a) => (a.el === 'N' || a.el === 'O') && a.charge <= 0);
    if (w === 'charged-atoms') return atoms((a) => a.charge !== 0);
    let m = /^(primary|secondary|tertiary|quaternary)-carbons$/.exec(w);
    if (m) { const k = { primary: 1, secondary: 2, tertiary: 3, quaternary: 4 }[m[1]]; return atoms((a) => a.el === 'C' && a.hyb === 'sp3' && heavyC(a) === k); }
    m = /^(r|s)-centers$/.exec(w);
    if (m) { const d = descriptors(mol).atoms; const out = unsure(atoms((a) => d[a.i] === m[1].toUpperCase())); if (A.some((a) => d[a.i] === '?')) out.unsure = 'the first sequence rule does not rank the groups on one center'; return out; }
    // carbons by the hydrogens they carry (what a DEPT experiment sorts), and by where they sit
    m = /^(methyl|methylene|methine)-carbons$/.exec(w);
    if (m) { const k = { methyl: 3, methylene: 2, methine: 1 }[m[1]]; return atoms((a) => a.el === 'C' && a.h === k); }
    if (w === 'carbons-without-hydrogens') return atoms((a) => a.el === 'C' && a.h === 0);
    const isCarbonyl = (a) => a.el === 'C' && a.nbrs.some((j) => A[j].el === 'O' && bondBetween(mol, a.i, j).order === 2);
    if (w === 'alpha-carbons') return atoms((a) => a.el === 'C' && a.hyb === 'sp3' && a.nbrs.some((j) => isCarbonyl(A[j])));
    const alkeneC = (a) => a.el === 'C' && !a.aro && a.nbrs.some((j) => A[j].el === 'C' && !A[j].aro && bondBetween(mol, a.i, j).order === 2);
    if (w === 'allylic-carbons') return atoms((a) => a.el === 'C' && a.hyb === 'sp3' && a.nbrs.some((j) => alkeneC(A[j])));
    if (w === 'benzylic-carbons') return atoms((a) => a.el === 'C' && a.hyb === 'sp3' && a.nbrs.some((j) => A[j].el === 'C' && A[j].aro));
    // the carbon of a cyclic hemiacetal or acetal: an sp3 ring carbon bonded to the ring oxygen and to one more oxygen
    if (w === 'anomeric-carbons') return atoms((a) => a.el === 'C' && a.hyb === 'sp3' && a.ring && a.nbrs.filter((j) => A[j].el === 'O' && bondBetween(mol, a.i, j).order === 1).length === 2 &&
      a.nbrs.some((j) => A[j].el === 'O' && A[j].ring && bondBetween(mol, a.i, j).ring));
    if (w === 'amide-bonds') return mol.bonds.filter((b) => b.order === 1 && ((isCarbonyl(A[b.a]) && A[b.b].el === 'N') || (isCarbonyl(A[b.b]) && A[b.a].el === 'N'))).map((b) => 'b' + b.i);
    if (w === 'disulfide-bonds') return mol.bonds.filter((b) => b.order === 1 && A[b.a].el === 'S' && A[b.b].el === 'S').map((b) => 'b' + b.i);
    if (w === 'rotatable-bonds') return mol.bonds.filter((b) => b.order === 1 && !b.ring && A[b.a].bonds.length > 1 && A[b.b].bonds.length > 1 && A[b.a].hyb !== 'sp' && A[b.b].hyb !== 'sp').map((b) => 'b' + b.i);
    if (w === 'double-bonds') return mol.bonds.filter((b) => b.order === 2).map((b) => 'b' + b.i);
    if (w === 'ez-bonds') return mol.bonds.filter((b) => b.ez).map((b) => 'b' + b.i);
    m = /^group:(.+)$/.exec(w);
    if (m) return findGroups(mol).map((g, k) => ({ g: g, k: k })).filter((o) => o.g.type === m[1].trim()).map((o) => 'g' + o.k);
    return null;
  }
  const DERIVABLE = ['chirality-centers', 'sp3-carbons', 'sp2-carbons', 'sp-carbons', 'aromatic-atoms', 'heteroatoms', 'carbonyl-carbons', 'hbond-donors', 'hbond-acceptors', 'charged-atoms',
    'primary-carbons', 'secondary-carbons', 'tertiary-carbons', 'quaternary-carbons', 'methyl-carbons', 'methylene-carbons', 'methine-carbons', 'carbons-without-hydrogens',
    'alpha-carbons', 'allylic-carbons', 'benzylic-carbons', 'anomeric-carbons', 'r-centers', 's-centers', 'rotatable-bonds', 'double-bonds', 'ez-bonds', 'amide-bonds', 'disulfide-bonds', 'group:<type>'];

  // ---------- drawing a laid-out molecule as SVG ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r2 = (v) => Math.round(v * 100) / 100;
  function svg(mol, opts) {
    opts = opts || {};
    if (mol.errors.length) return '<span class="mol-bad">This structure could not be drawn.</span>';
    if (!mol.pos) layout(mol, opts);
    const A = mol.atoms, B = mol.bonds, pos = mol.pos;
    const S = opts.scale || 32, F = opts.font || 14, hot = !!opts.hot, pick = opts.pick || 'atom', state = opts.state || {};
    const HIT = 13, PAD = hot ? 6 : (Object.keys(state).length || opts.numbers ? 18 : 8);
    const shown = (a) => a.el !== 'C' || a.charge !== 0 || a.rad || a.iso > 0 || a.nbrs.length === 0 || opts.carbons === 'all' || A.length <= 2;
    let x0 = Infinity, y1 = -Infinity;
    pos.forEach((p) => { if (p[0] < x0) x0 = p[0]; if (p[1] > y1) y1 = p[1]; });
    (mol.drawnH || []).forEach((h) => { if (h.x < x0) x0 = h.x; if (h.y > y1) y1 = h.y; });
    const P = pos.map((p) => [(p[0] - x0) * S, (y1 - p[1]) * S]);
    const HP = (mol.drawnH || []).map((h) => ({ at: h.at, type: h.type, p: [(h.x - x0) * S, (y1 - h.y) * S] }));
    // labels
    const lab = A.map((a) => {
      if (!shown(a)) return null;
      const main = a.el === '*' ? 'R' : (a.el === 'H' && a.iso === 2 ? 'D' : a.el), p = P[a.i];
      const dirs = a.nbrs.map((j) => { const q = P[j], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; });
      HP.forEach((h) => { if (h.at === a.i) { const d = Math.hypot(h.p[0] - p[0], h.p[1] - p[1]) || 1; dirs.push([(h.p[0] - p[0]) / d, (h.p[1] - p[1]) / d]); } });
      let side = dirs.length === 0 && (a.el === 'O' || a.el === 'S' || a.el === 'Se' || HALO[a.el]) ? 'left' : 'right';
      const nH = a.h - HP.filter((h) => h.at === a.i).length;
      if (nH > 0 && dirs.length === 1) side = dirs[0][0] > 0.35 ? 'left' : 'right';
      else if (nH > 0 && dirs.length > 1) {
        let best = -Infinity, fx = 0, fy = 0;
        dirs.forEach((d) => { fx -= d[0]; fy -= d[1]; });
        [['right', 1, 0, 0.15], ['left', -1, 0, 0.1], ['down', 0, 1, 0], ['up', 0, -1, 0]].forEach((c) => {
          let clear = Infinity;
          dirs.forEach((d) => { clear = Math.min(clear, Math.acos(Math.max(-1, Math.min(1, d[0] * c[1] + d[1] * c[2])))); });
          const sc = clear + c[3] + 0.2 * (fx * c[1] + fy * c[2]);
          if (sc > best) { best = sc; side = c[0]; }
        });
      }
      const wMain = main.length === 1 ? F * 0.74 : F * 1.26;
      const hW = nH > 0 ? F * 0.74 + (nH > 1 ? F * 0.42 : 0) : 0;
      const q = (a.rad === 1 ? '\u2022' : a.rad === 2 ? ':' : '') + (a.charge ? (Math.abs(a.charge) > 1 ? Math.abs(a.charge) : '') + (a.charge > 0 ? '+' : '\u2212') : '');
      const iso = a.iso && !(a.el === 'H' && a.iso === 2) ? String(a.iso) : '';
      return { main: main, side: side, wMain: wMain, hW: hW, nH: nH, q: q, qW: q ? F * 0.46 * q.length + 1.5 : 0, iso: iso, isoW: iso ? iso.length * F * 0.44 : 0 };
    });
    // extents
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const grow = (x, y, l, r, t, b) => { minX = Math.min(minX, x - l); maxX = Math.max(maxX, x + r); minY = Math.min(minY, y - t); maxY = Math.max(maxY, y + b); };
    A.forEach((a) => {
      const p = P[a.i], L = lab[a.i], base = hot ? HIT + 1 : 3;
      if (!L) { grow(p[0], p[1], base, base, base, base); return; }
      grow(p[0], p[1], Math.max(base, L.wMain / 2 + L.isoW + (L.side === 'left' ? L.hW : 0) + 1), Math.max(base, L.wMain / 2 + (L.side === 'right' ? L.hW : 0) + L.qW + 1),
        Math.max(base, F * 0.55 + (L.side === 'up' ? F : 0) + (L.q ? 4 : 0)), Math.max(base, F * 0.55 + (L.side === 'down' ? F * 1.05 : 0)));
    });
    HP.forEach((h) => grow(h.p[0], h.p[1], F * 0.5, F * 0.5, F * 0.6, F * 0.6));
    const ox = PAD - minX, oy = PAD - minY, W = Math.ceil(maxX - minX + 2 * PAD), H = Math.ceil(maxY - minY + 2 * PAD);
    const pt = (p) => [p[0] + ox, p[1] + oy];
    const Q = P.map(pt);
    HP.forEach((h) => { h.p = pt(h.p); });
    // how far a bond stops short of a labelled atom
    const gapAt = (i, ux, uy) => { const L = lab[i]; if (!L) return 0; const rx = L.wMain / 2 + 1.6, ry = F * 0.52 + 1.2; return 1 / Math.sqrt((ux / rx) * (ux / rx) + (uy / ry) * (uy / ry)); };
    const ln = (a, b, cls) => '<line x1="' + r2(a[0]) + '" y1="' + r2(a[1]) + '" x2="' + r2(b[0]) + '" y2="' + r2(b[1]) + '"' + (cls ? ' class="' + cls + '"' : '') + '/>';
    const wedgeShape = (from, to, type) => {
      const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wid = S * 0.105;
      if (type === 'up') return '<polygon class="mol-wedge" points="' + r2(from[0]) + ',' + r2(from[1]) + ' ' + r2(to[0] + nx * wid) + ',' + r2(to[1] + ny * wid) + ' ' + r2(to[0] - nx * wid) + ',' + r2(to[1] - ny * wid) + '"/>';
      let out = '';
      const N = Math.max(4, Math.round(L / 3.6));
      for (let k = 1; k <= N; k++) { const t = k / N, c = [from[0] + dx * t, from[1] + dy * t], w = 0.5 + t * (wid - 0.5); out += ln([c[0] + nx * w, c[1] + ny * w], [c[0] - nx * w, c[1] - ny * w], 'mol-hash'); }
      return out;
    };
    let bonds = '';
    const ringCenter = (b) => {
      const rs = (mol.rings || []).filter((r) => r.indexOf(b.a) >= 0 && r.indexOf(b.b) >= 0);
      if (!rs.length) return null;
      rs.sort((p, q) => (q.every((x) => A[x].aro) ? 1 : 0) - (p.every((x) => A[x].aro) ? 1 : 0) || p.length - q.length);
      let cx = 0, cy = 0; rs[0].forEach((x) => { cx += Q[x][0]; cy += Q[x][1]; });
      return [cx / rs[0].length, cy / rs[0].length];
    };
    B.forEach((b) => {
      let p = Q[b.a], q = Q[b.b];
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
      const ga = gapAt(b.a, ux, uy), gb = gapAt(b.b, -ux, -uy);
      const a1 = [p[0] + ux * ga, p[1] + uy * ga], b1 = [q[0] - ux * gb, q[1] - uy * gb];
      if (b.wedge) { const from = b.wedge.from === b.a ? a1 : b1, to = b.wedge.from === b.a ? b1 : a1; bonds += wedgeShape(from, to, b.wedge.type); return; }
      const off = S * 0.135;
      if (b.order === 1) { bonds += ln(a1, b1); return; }
      if (b.order === 3) { bonds += ln(a1, b1) + ln([a1[0] + nx * off, a1[1] + ny * off], [b1[0] + nx * off, b1[1] + ny * off]) + ln([a1[0] - nx * off, a1[1] - ny * off], [b1[0] - nx * off, b1[1] - ny * off]); return; }
      // double bond: inside a ring, or toward the busier side, or centered on an end atom
      let sideSign = 0;
      const rc = b.ring ? ringCenter(b) : null;
      if (rc) sideSign = Math.sign((rc[0] - p[0]) * nx + (rc[1] - p[1]) * ny) || 1;
      else {
        const endA = A[b.a].nbrs.length === 1, endB = A[b.b].nbrs.length === 1;
        if (!(endA || endB)) {
          let s = 0;
          [[b.a, b.b], [b.b, b.a]].forEach((pr) => A[pr[0]].nbrs.forEach((j) => { if (j !== pr[1]) s += Math.sign((Q[j][0] - p[0]) * nx + (Q[j][1] - p[1]) * ny); }));
          sideSign = s > 0 ? 1 : s < 0 ? -1 : 1;
        }
      }
      if (!sideSign) {
        const h = off / 2;
        bonds += ln([a1[0] + nx * h, a1[1] + ny * h], [b1[0] + nx * h, b1[1] + ny * h]) + ln([a1[0] - nx * h, a1[1] - ny * h], [b1[0] - nx * h, b1[1] - ny * h]);
      } else {
        const trim = Math.min(L * 0.16, S * 0.2), ta = lab[b.a] ? 0 : trim, tb = lab[b.b] ? 0 : trim;
        bonds += ln(a1, b1) + ln([a1[0] + ux * ta + nx * off * sideSign, a1[1] + uy * ta + ny * off * sideSign], [b1[0] - ux * tb + nx * off * sideSign, b1[1] - uy * tb + ny * off * sideSign]);
      }
    });
    HP.forEach((h) => {
      const p = Q[h.at], dx = h.p[0] - p[0], dy = h.p[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ga = gapAt(h.at, ux, uy), gh = F * 0.5;
      bonds += wedgeShape([p[0] + ux * ga, p[1] + uy * ga], [h.p[0] - ux * gh, h.p[1] - uy * gh], h.type);
    });
    // text
    let text = '';
    const subF = r2(F * 0.72), base = F * 0.36;
    A.forEach((a) => {
      const L = lab[a.i]; if (!L) return;
      const x = Q[a.i][0], y = Q[a.i][1] + base;
      const hs = L.nH > 0 ? 'H' + (L.nH > 1 ? '<tspan dy="' + r2(F * 0.24) + '" font-size="' + subF + '">' + L.nH + '</tspan>' : '') : '';
      text += '<text x="' + r2(x) + '" y="' + r2(y) + '" text-anchor="middle">' + esc(L.main) + '</text>';
      if (L.iso) text += '<text x="' + r2(x - L.wMain / 2 - 0.3) + '" y="' + r2(y - F * 0.4) + '" text-anchor="end" font-size="' + subF + '">' + L.iso + '</text>';
      if (hs && L.side === 'right') text += '<text x="' + r2(x + L.wMain / 2 + 0.2) + '" y="' + r2(y) + '" text-anchor="start">' + hs + '</text>';
      if (hs && L.side === 'left') text += '<text x="' + r2(x - L.wMain / 2 - L.isoW - 0.2) + '" y="' + r2(y) + '" text-anchor="end">' + hs + '</text>';
      if (hs && L.side === 'up') text += '<text x="' + r2(x) + '" y="' + r2(y - F * 0.98) + '" text-anchor="middle">' + hs + '</text>';
      if (hs && L.side === 'down') text += '<text x="' + r2(x) + '" y="' + r2(y + F * 0.98) + '" text-anchor="middle">' + hs + '</text>';
      if (L.q) text += '<text x="' + r2(x + L.wMain / 2 + (L.side === 'right' ? L.hW : 0) + 0.6) + '" y="' + r2(y - F * 0.42) + '" text-anchor="start" font-size="' + r2(F * 0.82) + '">' + L.q + '</text>';
    });
    HP.forEach((h) => { text += '<text x="' + r2(h.p[0]) + '" y="' + r2(h.p[1] + base) + '" text-anchor="middle">H</text>'; });
    // small numbers beside chosen atoms (opts.numbers: { atom index: text }), set in the widest free angle
    if (opts.numbers) {
      Object.keys(opts.numbers).forEach((k) => {
        const i = +k; if (!A[i]) return;
        const th = freeAngle(mol, i, HP.filter((hh) => hh.at === i).map((hh) => norm(Math.atan2(-(hh.p[1] - Q[i][1]), hh.p[0] - Q[i][0])))), L = lab[i];
        const dist0 = L ? Math.max(L.wMain / 2 + L.hW, F * 0.9) + 5 : 11;
        text += '<text class="mol-num" x="' + r2(Q[i][0] + Math.cos(th) * dist0) + '" y="' + r2(Q[i][1] - Math.sin(th) * dist0 + F * 0.28) + '" text-anchor="middle" font-size="' + r2(F * 0.74) + '">' + esc(opts.numbers[k]) + '</text>';
      });
    }
    // highlights and things to click
    const T = hot || Object.keys(state).length ? targets(mol, pick) : [];
    const shape = (t, cls, extra) => {
      let s = '';
      const inT = {}; t.atoms.forEach((x) => { inT[x] = 1; });
      if (t.id[0] === 'b') {
        const b = B[+t.id.slice(1)], f = 0.2, p = Q[b.a], q = Q[b.b];
        return '<line x1="' + r2(p[0] + (q[0] - p[0]) * f) + '" y1="' + r2(p[1] + (q[1] - p[1]) * f) + '" x2="' + r2(q[0] + (p[0] - q[0]) * f) + '" y2="' + r2(q[1] + (p[1] - q[1]) * f) + '" class="' + cls + '"' + extra + '/>';
      }
      if (t.atoms.length === 1) return '<circle cx="' + r2(Q[t.atoms[0]][0]) + '" cy="' + r2(Q[t.atoms[0]][1]) + '" r="' + (HIT - 1) + '" class="' + cls + '"' + extra + '/>';
      s += '<g class="' + cls + '"' + extra + '>';
      // the inside of a ring belongs to a group that is a ring: asked for "the aromatic ring", a learner clicks its middle
      (mol.rings || []).forEach((ring) => { if (ring.every((x) => inT[x])) s += '<polygon points="' + ring.map((x) => r2(Q[x][0]) + ',' + r2(Q[x][1])).join(' ') + '"/>'; });
      B.forEach((b) => { if (inT[b.a] && inT[b.b]) s += '<line x1="' + r2(Q[b.a][0]) + '" y1="' + r2(Q[b.a][1]) + '" x2="' + r2(Q[b.b][0]) + '" y2="' + r2(Q[b.b][1]) + '"/>'; });
      t.atoms.forEach((x) => { s += '<circle cx="' + r2(Q[x][0]) + '" cy="' + r2(Q[x][1]) + '" r="' + (HIT - 1) + '"/>'; });
      return s + '</g>';
    };
    let hl = '', hits = '', marks = '';
    T.forEach((t, k) => {
      const st = state[t.id];
      if (st) hl += shape(t, 'mol-hl mol-' + st + (t.id[0] === 'b' ? ' mol-hl-b' : ''), '');
      if (st === 'wrong') {
        // a cross beside a wrong choice, so that right and wrong do not differ by color alone
        let c;
        if (t.id[0] === 'b') { const b = B[+t.id.slice(1)], p = Q[b.a], q = Q[b.b], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; c = [(p[0] + q[0]) / 2 - (q[1] - p[1]) / L * 12, (p[1] + q[1]) / 2 + (q[0] - p[0]) / L * 12]; }
        else { const a0 = Q[t.atoms[0]]; c = [a0[0] + 11, a0[1] - 11]; }
        marks += '<path class="mol-x" d="M' + r2(c[0] - 3.5) + ' ' + r2(c[1] - 3.5) + 'l7 7m0 -7l-7 7"/>';
      }
      if (hot) {
        const words = pick === 'group' ? 'Group ' + (k + 1) + ' of ' + T.length + ': ' + t.atoms.length + ' atoms (' + t.atoms.map((x) => A[x].el).join(', ') + ')' : t.words;
        hits += shape(t, 'mol-hit' + (t.id[0] === 'b' ? ' mol-hit-b' : ''), ' data-t="' + t.id + '" tabindex="0" role="' + (opts.select === 'one' ? 'radio' : 'checkbox') + '" aria-checked="' + (st === 'sel' ? 'true' : 'false') + '" aria-label="' + esc(words) + '"');
      }
    });
    const label = opts.label || ('Structure' + (opts.name ? ' of ' + opts.name : '') + ', formula ' + formula(mol) + (opts.name ? '' : ', SMILES ' + mol.smiles.replace(/:\d+(?=\])/g, '')));
    return '<svg class="mol-svg' + (hot ? ' mol-hot' : '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="' + (hot ? 'group' : 'img') + '" aria-label="' + esc(label) + '"' +
      ' font-family="inherit" font-size="' + F + '">' + (hl ? '<g class="mol-hls">' + hl + '</g>' : '') +
      '<g class="mol-bonds" fill="none" stroke="currentColor" stroke-width="' + r2(S * 0.05) + '" stroke-linecap="round">' + bonds + '</g>' +
      '<g class="mol-text" fill="currentColor">' + text + '</g>' + (marks ? '<g class="mol-marks" fill="none">' + marks + '</g>' : '') + (hits ? '<g class="mol-hits">' + hits + '</g>' : '') + '</svg>';
  }
  // size of the drawing in pixels at the standard scale, for the validator's warnings
  function size(mol, opts) {
    const m = /viewBox="0 0 (\d+) (\d+)"/.exec(svg(mol, opts));
    return m ? { w: +m[1], h: +m[2] } : { w: 0, h: 0 };
  }

  const api = { parse: parse, layout: layout, svg: svg, size: size, formula: formula, mass: mass, monoMass: monoMass, unsaturation: unsaturation, counts: counts, hill: hill,
    describe: describe, atomWords: atomWords, targets: targets, resolve: resolve, classes: classes, shape: shape, derive: derive, DERIVABLE: DERIVABLE, groups: findGroups, descriptors: descriptors,
    components: components, rank: cipOrder, EL: EL, MONO: MONO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ToEMol = api;
})(typeof window !== 'undefined' ? window : this);
