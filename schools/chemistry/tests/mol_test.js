// Checks of the structure engine (src/mol.js): formulas and masses, R/S and E/Z against known molecules, and that the
// wedges and double bonds it DRAWS show the same configuration the SMILES states (two separate pieces of code).
// Run: node tests/mol_test.js
const M = require('../src/mol.js');
let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('FAIL: ' + msg); } };
const mol = (smi) => { const m = M.parse(smi); if (m.errors.length) throw new Error(smi + ': ' + m.errors.join('; ')); M.layout(m); return m; };

// ---------- 1. formulas and molar masses (CIAAW abridged atomic weights) ----------
[
  ['O', 'H2O', 18.015], ['CCO', 'C2H6O', 46.069], ['CC(=O)Oc1ccccc1C(=O)O', 'C9H8O4', 180.159], ['Cn1cnc2c1c(=O)n(C)c(=O)n2C', 'C8H10N4O2', 194.194],
  ['OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', 'C6H12O6', 180.156], ['c1ccccc1', 'C6H6', 78.114], ['[Na+].[Cl-]', 'ClNa', 58.44],
  ['CC(C)Cc1ccc(cc1)C(C)C(=O)O', 'C13H18O2', 206.285], ['OS(=O)(=O)O', 'H2O4S', 98.07], ['[NH4+]', 'H4N+', 18.039], ['C#N', 'CHN', 27.026],
  ['OP(=O)(O)O', 'H3O4P', 97.994], ['CC(=O)[O-]', 'C2H3O2-', 59.044], ['ClC(Cl)(Cl)Cl', 'CCl4', 153.81], ['BrCCBr', 'C2H4Br2', 187.862],
  ['C1CCCCC1', 'C6H12', 84.162], ['c1ccc2ccccc2c1', 'C10H8', 128.174], ['NCC(=O)O', 'C2H5NO2', 75.067], ['[2H]O[2H]', 'D2O', null],
].forEach(([smi, f, mm]) => {
  const m = mol(smi), got = M.formula(m);
  ok(got === f || (f === 'D2O' && /H2O|D2O/.test(got)), `${smi}: formula ${got}, expected ${f}`);
  if (mm != null) ok(Math.abs(M.mass(m) - mm) < 0.006, `${smi}: molar mass ${M.mass(m).toFixed(3)}, expected ${mm}`);
});

// ---------- 2. R and S for molecules whose configuration is known ----------
// L-amino acids share the pattern N[C@@H](R)C(=O)O; all are S except cysteine, whose CH2SH outranks COOH.
const RS = [
  ['N[C@@H](C)C(=O)O', 'S', 'L-alanine'], ['N[C@H](C)C(=O)O', 'R', 'D-alanine'], ['N[C@@H](CO)C(=O)O', 'S', 'L-serine'], ['N[C@@H](CS)C(=O)O', 'R', 'L-cysteine'],
  ['N[C@@H](C(C)C)C(=O)O', 'S', 'L-valine'], ['N[C@@H](Cc1ccccc1)C(=O)O', 'S', 'L-phenylalanine'], ['N[C@@H](CCSC)C(=O)O', 'S', 'L-methionine'],
  ['N[C@@H](CC(=O)O)C(=O)O', 'S', 'L-aspartic acid'], ['N[C@@H](CCCCN)C(=O)O', 'S', 'L-lysine'], ['N[C@@H](Cc1c[nH]cn1)C(=O)O', 'S', 'L-histidine'],
  ['C[C@H]([C@@H](C(=O)O)N)O', 'R S', 'L-threonine (2S,3R): beta carbon, then alpha'], ['CC[C@H](C)[C@@H](C(=O)O)N', 'S S', 'L-isoleucine (2S,3S)'],
  ['C1C[C@H](NC1)C(=O)O', 'S', 'L-proline'], ['C[C@@H](C(=O)O)O', 'S', 'L-lactic acid'], ['O[C@H](CO)C=O', 'R', 'D-glyceraldehyde'], ['O[C@@H](CO)C=O', 'S', 'L-glyceraldehyde'],
  ['C([C@H]([C@H]([C@@H]([C@H](C=O)O)O)O)O)O', 'R R S R', 'D-glucose, open chain (2R,3S,4R,5R): written from C6, so C5, C4, C3, C2'],
  ['C([C@@H]1[C@H]([C@@H]([C@H]([C@@H](O1)O)O)O)O)O', 'R S S R R', 'beta-D-glucopyranose: C5 R, C4 S, C3 S, C2 R, C1 R'],
  ['C([C@@H]1[C@H]([C@@H]([C@H]([C@H](O1)O)O)O)O)O', 'R S S R S', 'alpha-D-glucopyranose: C1 S'],
  ['O[C@H]([C@@H](O)C(=O)O)C(=O)O', 'R R', 'L-(+)-tartaric acid (2R,3R)'], ['O[C@@H]([C@@H](O)C(=O)O)C(=O)O', 'S R', 'meso-tartaric acid'],
  ['C[C@@H]1CC[C@H]([C@@H](C1)O)C(C)C', 'R S R', '(-)-menthol (1R,2S,5R): C5, C2, C1'],
  ['C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C', 'R R S R S S R S', 'cholesterol: C20 R, C17 R, C14 S, C13 R, C9 S, C8 S, C10 R, C3 S'],
  ['CC1([C@@H](N2[C@H](S1)[C@@H](C2=O)NC(=O)CC3=CC=CC=C3)C(=O)O)C', 'S R R', 'penicillin G (2S,5R,6R)'],
  ['CN1CCC[C@H]1c1cccnc1', 'S', '(S)-nicotine'], ['CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O', 'S', '(S)-ibuprofen'], ['CNC[C@H](O)c1ccc(O)c(O)c1', 'R', '(R)-epinephrine'],
  ['CC1=CC[C@@H](CC1)C(C)=C', 'R', '(R)-limonene'], ['C[C@H](N)Cc1ccccc1', 'S', '(S)-amphetamine'], ['F[C@H](Cl)Br', 'R', '(R)-bromochlorofluoromethane'],
  ['F[C@@H](Cl)Br', 'S', '(S)-bromochlorofluoromethane'], ['C[C@H](O)CC', 'S', '(S)-butan-2-ol'], ['CC[C@H](C)O', 'S', '(S)-butan-2-ol written from the other end'], ['CC[C@@H](C)O', 'R', '(R)-butan-2-ol'],
  ['C([C@@H]([C@@H]1C(=C(C(=O)O1)O)O)O)O', 'S R', 'L-ascorbic acid: side-chain carbon S, ring carbon R'],
];
RS.forEach(([smi, want, name]) => {
  const m = mol(smi), d = M.descriptors(m).atoms;
  const got = m.atoms.filter((a) => a.chir).map((a) => d[a.i] || '-').join(' ');
  ok(got === want, `${name} ${smi}: R/S ${got}, expected ${want}`);
});

// ---------- 3. E and Z ----------
[
  ['C/C=C/C', 'E', '(E)-but-2-ene'], ['C/C=C\\C', 'Z', '(Z)-but-2-ene'], ['OC(=O)/C=C/C(=O)O', 'E', 'fumaric acid'], ['OC(=O)/C=C\\C(=O)O', 'Z', 'maleic acid'],
  ['F/C(Br)=C/Cl', 'Z', 'Br and Cl on the same side'], ['F/C(Br)=C\\Cl', 'E', 'Br and Cl on opposite sides'], ['CCCCCCCC/C=C\\CCCCCCCC(=O)O', 'Z', 'oleic acid'],
  ['C/C=C/C=C/C(=O)O', 'E E', 'sorbic acid'], ['CC(C)=CCC/C(C)=C/CO', 'E', 'geraniol'], ['CC(C)=CCC/C(C)=C\\CO', 'Z', 'nerol'],
  ['Cl/C=C/Cl', 'E', 'trans-1,2-dichloroethene'], ['C\\C=C\\C', 'E', 'but-2-ene written with backslashes'], ['C/C(Cl)=C(/C)Br', 'E', 'Cl and Br: methyls same side'],
].forEach(([smi, want, name]) => {
  const m = mol(smi), d = M.descriptors(m).bonds;
  const got = m.bonds.filter((b) => b.ez).map((b) => d[b.i] || '-').join(' ');
  ok(got === want, `${name} ${smi}: E/Z ${got}, expected ${want}`);
});

// ---------- 4. the drawing shows what the SMILES says ----------
// For each marked center, rebuild the arrangement from the drawn positions and wedges and read R or S off the picture.
function drawnRS(m, a) {
  const p = m.pos[a.i], vec = {};
  a.nbrs.forEach((j) => {
    const b = m.bonds.filter((x) => (x.a === a.i && x.b === j) || (x.b === a.i && x.a === j))[0];
    const z = b.wedge && b.wedge.from === a.i ? (b.wedge.type === 'up' ? 1 : -1) : 0;
    vec[j] = [m.pos[j][0] - p[0], m.pos[j][1] - p[1], z];
  });
  let groups = a.nbrs.slice();
  if (a.h === 1) {
    const h = (m.drawnH || []).filter((x) => x.at === a.i)[0];
    if (h) vec.H = [h.x - p[0], h.y - p[1], h.type === 'up' ? 1 : -1];
    else { const s = [0, 0, 0]; a.nbrs.forEach((j) => { const v = vec[j], L = Math.hypot(v[0], v[1], v[2]); s[0] -= v[0] / L; s[1] -= v[1] / L; s[2] -= v[2] / L; }); vec.H = s; }
    groups.push('H');
  }
  const pr = M.rank(m, a.i, groups);
  if (!pr) return '?';
  const [x, y, z] = [vec[pr[0]], vec[pr[1]], vec[pr[2]]], w = vec[pr[3]];
  const u = [x[0] - w[0], x[1] - w[1], x[2] - w[2]], v = [y[0] - w[0], y[1] - w[1], y[2] - w[2]], t = [z[0] - w[0], z[1] - w[1], z[2] - w[2]];
  const det = u[0] * (v[1] * t[2] - v[2] * t[1]) - u[1] * (v[0] * t[2] - v[2] * t[0]) + u[2] * (v[0] * t[1] - v[1] * t[0]);
  if (Math.abs(det) < 1e-6) return '0';
  return det < 0 ? 'R' : 'S';
}
function drawnEZ(m, b) {
  const top = (x, y) => { const a = m.atoms[x], g = a.nbrs.filter((j) => j !== y); for (let k = 0; k < a.h; k++) g.push('H'); if (a.el === 'N' && g.length === 1) g.push('lp'); const pr = M.rank(m, x, g); return pr ? pr[0] : null; };
  const side = (x, y, t) => {
    const p = m.pos[x], q = m.pos[y];
    let v;
    if (typeof t === 'number') v = [m.pos[t][0] - p[0], m.pos[t][1] - p[1]];
    else { const o = m.atoms[x].nbrs.filter((j) => j !== y)[0]; v = [-(m.pos[o][0] - p[0]), -(m.pos[o][1] - p[1])]; }   // an undrawn H or lone pair sits opposite the drawn group
    return Math.sign((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]);
  };
  const t1 = top(b.a, b.b), t2 = top(b.b, b.a);
  if (t1 == null || t2 == null) return '?';
  return side(b.a, b.b, t1) === side(b.a, b.b, t2 === 'H' || t2 === 'lp' ? t2 : t2) * 1 && false ? '' : (() => {
    // both sides measured against the same direction a->b
    const p = m.pos[b.a], q = m.pos[b.b], d = [q[0] - p[0], q[1] - p[1]];
    const off = (x, y, t) => { const c = m.pos[x]; let v; if (typeof t === 'number') v = [m.pos[t][0] - c[0], m.pos[t][1] - c[1]]; else { const o = m.atoms[x].nbrs.filter((j) => j !== y)[0]; v = [-(m.pos[o][0] - c[0]), -(m.pos[o][1] - c[1])]; } return Math.sign(d[0] * v[1] - d[1] * v[0]); };
    return off(b.a, b.b, t1) === off(b.b, b.a, t2) ? 'Z' : 'E';
  })();
}
const EXTRA = [
  'C[C@H](Cl)[C@@H](Br)C', 'C[C@@H](Cl)[C@@H](Br)CC', 'O=C1C[C@H](C)CC[C@@H]1C(C)C', 'C[C@]1(O)CCCC[C@H]1Cl', 'C[C@@H]1CCCC[C@@H]1C', 'C[C@H]1CCC[C@@H](C)C1', 'O[C@H]1CC[C@H](N)C1',
  'C[C@@]12CCC(=O)C=C1CC[C@@H]1[C@@H]2CC[C@]2(C)[C@@H](O)CC[C@@H]12', 'C[C@]12CC[C@H]3[C@@H](CCc4cc(O)ccc34)[C@@H]1CC[C@@H]2O', 'OC[C@H]1O[C@H](O[C@]2(CO)O[C@H](CO)[C@@H](O)[C@@H]2O)[C@H](O)[C@@H](O)[C@@H]1O',
  'N[C@@H](CCC(N)=O)C(=O)N[C@@H](C)C(=O)O', 'CC(C)[C@H](N)C(=O)N[C@@H](CO)C(=O)O', 'C[C@H](O)[C@@H](O)[C@H](O)CO', 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)O)[C@@H](O)[C@H]1O',
  'O=C[C@H](O)[C@@H](O)[C@H](O)[C@H](O)CO', 'C[C@@H](c1ccc2cc(OC)ccc2c1)C(=O)O', 'CC(=O)N[C@@H](CS)C(=O)O', 'C[N+](C)(C)C[C@H](O)CC([O-])=O', 'OC(=O)[C@H](O)CC(=O)O',
  'C[C@H]1CC[C@@H](C)CC1', 'CC(C)(C)[C@H]1CC[C@@H](O)CC1', 'OC[C@H](O)[C@@H](O)[C@H](O)CO', 'C[C@H]1O[C@@H]1C', 'C[C@@H]1O[C@@H]1C', 'Br[C@H]1CC[C@H](Br)CC1', 'C[C@H](F)/C=C/C', 'C[C@@H]1C[C@H]1C(=O)O',
  'O[C@@H]1[C@H](O)[C@H](O)[C@@H](O)[C@H](O)[C@@H]1O', 'CC[C@@](C)(O)c1ccccc1', 'C[S@](=O)c1ccccc1', 'C[C@@H](O)c1ccccc1', 'N[C@@H](Cc1ccc(O)cc1)C(=O)O', 'C[C@H](NC(=O)[C@H](C)N)C(=O)O',
  'CC(C)C[C@H](NC(=O)[C@H](Cc1ccccc1)NC(=O)CN)C(=O)O', 'C[C@H]1CCCC(=O)O1', 'O=C1O[C@H](C)C[C@@H]1C', 'CC[C@H](C)C=O', 'C[C@@H](Br)C(C)C', 'C[C@H](D)O'.replace('D', '[2H]'),
];
let centers = 0, drawn = 0;
RS.map((r) => r[0]).concat(EXTRA).forEach((smi) => {
  const m = mol(smi), d = M.descriptors(m).atoms;
  ok(m.clash === 0, `${smi}: the drawing has a clash score of ${m.clash}`);
  m.atoms.forEach((a) => {
    if (!a.chir) return;
    if (a.el === 'S') return;                       // sulfoxides are parsed but not ranked or wedged
    centers++;
    if (a.para) {                                   // no R/S from rule 1: check only that a wedge is drawn at it
      const has = m.bonds.some((b) => b.wedge && b.wedge.from === a.i) || (m.drawnH || []).some((h) => h.at === a.i);
      ok(has, `${smi}: atom ${a.i + 1} fixes the shape of the molecule but no wedge is drawn at it`);
      return;
    }
    if (!a.stereo) return;
    const has = m.bonds.some((b) => b.wedge && b.wedge.from === a.i) || (m.drawnH || []).some((h) => h.at === a.i);
    ok(has, `${smi}: stereocenter ${a.i + 1} has no wedge`);
    if (!has) return;
    drawn++;
    const g = drawnRS(m, a);
    ok(g === d[a.i], `${smi}: atom ${a.i + 1} is ${d[a.i]} in the SMILES but the drawing shows ${g}`);
  });
  const db = M.descriptors(m).bonds;
  m.bonds.forEach((b) => { if (b.ez && db[b.i] && db[b.i] !== '?') ok(drawnEZ(m, b) === db[b.i], `${smi}: double bond ${b.a + 1}=${b.b + 1} is ${db[b.i]} in the SMILES but drawn ${drawnEZ(m, b)}`); });
});
['C/C=C/C', 'C/C=C\\C', 'OC(=O)/C=C\\C(=O)O', 'F/C(Br)=C/Cl', 'CCCCCCCC/C=C\\CCCCCCCC(=O)O', 'C/C=C/C=C/C(=O)O', 'CC(C)=CCC/C(C)=C/CO', 'CC(C)=CCC/C(C)=C\\CO', 'CC1=C(C(CCC1)(C)C)/C=C/C(=C/C=C/C(=C/C=O)/C)/C',
  'C/C(=N\\O)c1ccccc1', 'C/C(=N/O)c1ccccc1', 'CC/C=C\\C/C=C\\C/C=C\\CCCCCCCC(=O)O', 'O=C(O)/C=C/c1ccccc1', 'C(=C/c1ccccc1)\\c1ccccc1'].forEach((smi) => {
  const m = mol(smi), db = M.descriptors(m).bonds;
  ok(m.clash === 0, `${smi}: the drawing has a clash score of ${m.clash}`);
  let n = 0;
  m.bonds.forEach((b) => { if (b.ez && db[b.i]) { n++; ok(drawnEZ(m, b) === db[b.i], `${smi}: double bond ${b.a + 1}=${b.b + 1} is ${db[b.i]} in the SMILES but drawn ${drawnEZ(m, b)}`); } });
  ok(n > 0, `${smi}: no E/Z double bond was found`);
});

// ---------- 5. answers, checks and symmetry ----------
{
  const m = mol('C[CH:1](O)[CH2:2]C(=O)[OH:3]');
  ok(M.resolve(m, 'atom', '1').ids.join() === 'a1', 'resolve: label 1 is atom 2');
  ok(M.resolve(m, 'atom', '1, 3').ids.join() === 'a1,a6', 'resolve: two labels');
  ok(M.resolve(m, 'atom', '9').errors.length === 1, 'resolve: a missing label is an error');
  ok(M.resolve(m, 'bond', '1-2').ids.length === 1 && M.resolve(m, 'bond', '1-3').errors.length === 1, 'resolve: bonds by label pairs');
  const g = M.resolve(m, 'group', '3');
  ok(g.ids.length === 1 && M.targets(m, 'group').filter((t) => t.id === g.ids[0])[0].type === 'carboxylic acid', 'resolve: the group that holds the labelled atom');
  ok(M.derive(m, 'chirality-centers').join() === 'a1', 'derive: chirality-centers');
  ok(M.derive(m, 'carbonyl-carbons').join() === 'a4', 'derive: carbonyl-carbons');
  ok(M.derive(m, 'sp2-carbons').join() === 'a4', 'derive: sp2-carbons');
  ok(M.derive(m, 'nonsense') === null, 'derive: an unknown check gives null');
  const t = mol('CC(C)(C)c1ccc(O)cc1'), c = M.classes(t, 'atom');
  ok(c.a0 === c.a2 && c.a0 === c.a3 && c.a5 === c.a10 && c.a6 === c.a9 && c.a5 !== c.a6, 'classes: the methyls of tert-butyl and the ring positions of a para ring pair up');
  const ms = mol('O[C@@H]([C@@H](O)C(=O)O)C(=O)O'), cm = M.classes(ms, 'atom');
  ok(cm.a1 !== cm.a2, 'classes: the R and S centers of meso-tartaric acid are not the same target');
  ok(M.derive(mol('C[C@H]1CC[C@@H](C)CC1'), 'chirality-centers').unsure, 'derive: says it is unsure for a 1,4-disubstituted ring');
  ok(M.derive(mol('OC(c1ccccc1)c1ccccc1'), 'chirality-centers').length === 0, 'diphenylmethanol has no chirality center (its two rings are the same group)');
  ok(M.derive(mol('OC(c1ccccc1)c1ccc(C)cc1'), 'chirality-centers').length === 1, 'phenyl(p-tolyl)methanol has one chirality center');
  const bz = mol('C1=CC=CC=C1'), cb = M.classes(bz, 'bond');
  ok(new Set(Object.values(cb)).size === 1 && new Set(Object.values(M.classes(bz, 'atom'))).size === 1, 'benzene written with alternating bonds: all six atoms and all six bonds are the same');
}

// ---------- unpaired electrons: an atom in brackets has only the hydrogens written ----------
[
  ['[CH3]', [1], 'methyl radical'], ['C[C](C)C', [0, 1, 0, 0], 'tert-butyl radical'], ['[CH2]', [2], 'carbene'], ['Cl[C]Cl', [0, 2, 0], 'dichlorocarbene'],
  ['[Cl]', [1], 'chlorine atom'], ['[OH]', [1], 'hydroxyl radical'], ['[N]=O', [1, 0], 'nitric oxide'], ['O=[N+][O-]', [0, 1, 0], 'nitrogen dioxide'],
  ['CC(=[O+])C', [0, 0, 1, 0], 'acetone radical cation'], ['c1ccccc1[N]', [0, 0, 0, 0, 0, 0, 2], 'phenylnitrene'], ['[O-][O]', [0, 1], 'superoxide'],
  // closed shells that must NOT be read as radicals
  ['C[C+](C)C', [0, 0, 0, 0], 'tert-butyl cation'], ['[CH3-]', [0], 'methyl anion'], ['[C-]#[O+]', [0, 0], 'carbon monoxide'], ['N#[C-]', [0, 0], 'cyanide'],
  ['[NH4+]', [0], 'ammonium'], ['C[N+](=O)[O-]', [0, 0, 0, 0], 'nitromethane'], ['[OH-]', [0], 'hydroxide'], ['[OH3+]', [0], 'hydronium'], ['C[NH+](C)C', [0, 0, 0, 0], 'trimethylammonium'],
  ['C=[N+]=[N-]', [0, 0, 0], 'diazomethane'], ['C[S+](C)[O-]', [0, 0, 0, 0], 'dimethyl sulfoxide'], ['C[S+](C)C', [0, 0, 0, 0], 'trimethylsulfonium'], ['[Na+].[Cl-]', [0, 0], 'sodium chloride'],
  ['c1cc[nH]c1', [0, 0, 0, 0, 0], 'pyrrole'], ['[13CH4]', [0], 'labelled methane'], ['C[13C](=O)O', [0, 0, 0, 0], 'labelled acetic acid'], ['F[B-](F)(F)F', [0, 0, 0, 0, 0], 'tetrafluoroborate'],
  ['[CH3:1]C', [0, 0], 'a labelled carbon with its hydrogens'], ['C[Mg]Br', [0, 0, 0], 'a Grignard reagent'], ['[2H]C([2H])([2H])Cl', [0, 0, 0, 0, 0], 'a deuterated compound'],
].forEach(([smi, want, name]) => {
  const m = mol(smi), got = m.atoms.map((a) => a.rad || 0);
  ok(JSON.stringify(got) === JSON.stringify(want), `${name} ${smi}: unpaired electrons ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
});
// ---------- more things the engine works out for itself ----------
{
  const n = (smi, what) => M.derive(mol(smi), what).map((id) => +id.slice(1) + 1).sort((a, b) => a - b).join(',');
  ok(n('CC(C)C(C)=O', 'methyl-carbons') === '1,3,5' && n('CC(C)C(C)=O', 'methine-carbons') === '2' && n('CC(C)C(C)=O', 'carbons-without-hydrogens') === '4', '3-methylbutan-2-one: CH3, CH and C carbons');
  ok(n('CCC(=O)CC', 'methylene-carbons') === '2,5' && n('CCC(=O)CC', 'alpha-carbons') === '2,5', 'pentan-3-one: CH2 carbons are the alpha carbons');
  ok(n('CC(=O)OCC', 'alpha-carbons') === '1', 'ethyl acetate: only the acyl methyl is an alpha carbon (the O-CH2 is not)');
  ok(n('C=CCC', 'allylic-carbons') === '3' && n('Cc1ccccc1', 'benzylic-carbons') === '1' && n('Cc1ccccc1', 'allylic-carbons') === '', 'allylic and benzylic carbons');
  ok(n('OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', 'anomeric-carbons') === '5', 'glucopyranose: the anomeric carbon is C1 (atom 5 of this SMILES)');
  ok(n('COC1CCCCO1', 'anomeric-carbons') === '3' && n('C1CCOC1', 'anomeric-carbons') === '', 'a cyclic acetal has an anomeric carbon; a plain cyclic ether has none');
  const bonds = (smi, what) => M.derive(mol(smi), what).length;
  ok(bonds('C[C@H](N)C(=O)N[C@@H](CO)C(=O)O', 'amide-bonds') === 1 && bonds('NCC(=O)NCC(=O)NCC(=O)O', 'amide-bonds') === 2, 'peptide bonds of a dipeptide and a tripeptide');
  ok(bonds('CSSC', 'disulfide-bonds') === 1 && bonds('CSC', 'disulfide-bonds') === 0, 'disulfide bonds');
}
ok(/\u2022/.test(M.svg(mol('[CH3]'))), 'the methyl radical is drawn with a dot');
ok(!/\u2022/.test(M.svg(mol('C[C+](C)C'))), 'a carbocation is drawn without a dot');

// a group that is a ring can be chosen by clicking the middle of the ring: its shape has the ring's inside, and only then
{
  const hitLayer = (smi, pick, state) => { const m = mol(smi); return M.svg(m, { hot: true, pick: pick, select: 'one', state: state || {} }); };
  const polys = (s) => (s.match(/<polygon/g) || []).length;
  ok(polys(hitLayer('NC(Cc1ccccc1)C(=O)O', 'group')) === 1, 'the aromatic ring of phenylalanine can be clicked in its middle');
  ok(polys(hitLayer('c1ccc2ccccc2c1', 'group')) === 2, 'both rings of naphthalene are inside its one aromatic group');
  ok(polys(hitLayer('NC(Cc1ccccc1)C(=O)O', 'group', { g2: 'right' })) >= 1, 'a chosen ring is filled when it is highlighted');
  ok(polys(hitLayer('CC(=O)OCC', 'group')) === 0 && polys(hitLayer('C1CCCCC1', 'atom')) === 0 && polys(hitLayer('C1CCCCC1', 'bond')) === 0, 'no other shape gets a filled inside');
}

// ---------- which carbons a spectrum tells apart (M.shape): the number of carbon-13 signals of known compounds ----------
// The expected numbers are the textbook and measured ones, written down by hand: two carbons give one signal only when a turn or a mirror
// image of the molecule carries one onto the other. null: the count depends on something the SMILES leaves open, and the engine must say so.
{
  const table = [
  ['propane', 'CCC', 2], ['propan-2-ol', 'CC(C)O', 2], ['2-methylbut-2-ene', 'CC(C)=CC', 5], ['isobutene', 'CC(C)=C', 3], ['2,3-dimethylbut-2-ene', 'CC(C)=C(C)C', 2],
  ['prenyl acetate', 'CC(C)=CCOC(C)=O', 7], ['3-methylbutan-2-ol', 'CC(C)C(C)O', 5], ['L-valine', 'CC(C)[C@@H](N)C(O)=O', 5], ['valine, no marks', 'CC(C)C(N)C(O)=O', 5],
  ['L-leucine', 'CC(C)C[C@@H](N)C(O)=O', 6], ['menthol', 'CC(C)[C@@H]1CC[C@@H](C)C[C@H]1O', 10], ['menthol, no marks', 'CC(C)C1CCC(C)CC1O', 10],
  ['DMF', 'CN(C)C=O', 3], ['N,N-dimethylacetamide', 'CC(=O)N(C)C', 4], ['N-methylacetamide', 'CNC(C)=O', 3], ['acetamide', 'CC(N)=O', 2],
  ['meso-butane-2,3-diol', 'C[C@H](O)[C@@H](C)O', 2], ['(R,R)-butane-2,3-diol', 'C[C@@H](O)[C@@H](C)O', 2], ['butane-2,3-diol, no marks', 'CC(O)C(C)O', 2],
  ['meso-tartaric acid', 'O[C@@H]([C@H](O)C(=O)O)C(=O)O', 2], ['isobutane', 'CC(C)C', 2], ['2-methylbutane', 'CCC(C)C', 4], ['2,4-dimethylpentane', 'CC(C)CC(C)C', 3],
  ['camphor', 'CC1(C)[C@@H]2CC[C@@]1(C)C(=O)C2', 10], ['limonene', 'CC1=CC[C@@H](CC1)C(C)=C', 10], ['ethylidenecyclohexane', 'CC=C1CCCCC1', 8], ['acetone oxime', 'CC(C)=NO', 3],
  ['cis-1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@H]1C', 4], ['trans-1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@@H]1C', 4], ['1,2-dimethylcyclohexane, no marks', 'CC1CCCCC1C', 4],
  ['cis-1,4-dimethylcyclohexane', 'C[C@H]1CC[C@@H](C)CC1', 3], ['trans-1,4-dimethylcyclohexane', 'C[C@H]1CC[C@H](C)CC1', 3], ['1,4-dimethylcyclohexane, no marks', 'CC1CCC(C)CC1', 3],
  ['1,1-dimethylcyclohexane', 'CC1(C)CCCCC1', 5], ['1,1,3-trimethylcyclohexane', 'CC1CCCC(C)(C)C1', 9], ['isopropylcyclohexane', 'CC(C)C1CCCCC1', 6], ['1-isopropyl-4-methylcyclohexane', 'CC(C)C1CCC(C)CC1', 7],
  ['glycerol', 'OCC(O)CO', 2], ['citric acid', 'OC(=O)CC(O)(CC(O)=O)C(O)=O', 4], ['ibuprofen', 'CC(C)Cc1ccc(cc1)C(C)C(O)=O', 11], ['cumene', 'CC(C)c1ccccc1', 6],
  ['1-cyclohexylethanol', 'CC(O)C1CCCCC1', 8], ['cyclohexanol', 'OC1CCCCC1', 4], ['tert-butylbenzene', 'CC(C)(C)c1ccccc1', 6], ['neopentane', 'CC(C)(C)C', 2],
  ['(2E,4E)-hexa-2,4-diene', 'C/C=C/C=C/C', 3], ['(2E,4Z)-hexa-2,4-diene', 'C/C=C/C=C\\C', 6], ['hexa-2,4-diene, no marks', 'CC=CC=CC', null],
  ['1,3,5-trimethylcyclohexane, no marks', 'CC1CC(C)CC(C)C1', null], ['all-cis-1,3,5-trimethylcyclohexane', 'C[C@H]1C[C@@H](C)C[C@@H](C)C1', 3],
  ['myo-inositol', 'O[C@H]1[C@H](O)[C@@H](O)[C@H](O)[C@H](O)[C@@H]1O', 4], ['inositol, no marks', 'OC1C(O)C(O)C(O)C(O)C1O', null], ['D-glucose (open)', 'OC[C@@H](O)[C@@H](O)[C@H](O)[C@@H](O)C=O', 6],
  ['toluene', 'Cc1ccccc1', 5], ['p-xylene', 'Cc1ccc(C)cc1', 3], ['o-xylene', 'Cc1ccccc1C', 4], ['m-xylene', 'Cc1cccc(C)c1', 5], ['mesitylene', 'Cc1cc(C)cc(C)c1', 3],
  ['benzene', 'c1ccccc1', 1], ['naphthalene', 'c1ccc2ccccc2c1', 3], ['anthracene', 'c1ccc2cc3ccccc3cc2c1', 4], ['cyclohexane', 'C1CCCCC1', 1], ['adamantane', 'C1C2CC3CC1CC(C2)C3', 2],
  ['cis-decalin', '[H][C@]12CCCC[C@@]1([H])CCCC2', 3], ['trans-decalin', '[H][C@]12CCCC[C@]1([H])CCCC2', 3], ['decalin, no marks', 'C1CCC2CCCCC2C1', 3],
  ['diethyl ether', 'CCOCC', 2], ['ethyl acetate', 'CCOC(C)=O', 4], ['acetone', 'CC(C)=O', 2], ['butan-2-one', 'CCC(C)=O', 4], ['pentan-3-one', 'CCC(=O)CC', 3],
  ['N,N-diethyl-3-methylbenzamide', 'CCN(CC)C(=O)c1cccc(C)c1', 12], ['N-nitrosodimethylamine', 'CN(C)N=O', 2], ['tetramethylurea', 'CN(C)C(=O)N(C)C', null], ['dimethyl sulfoxide', 'CS(C)=O', 1],
  ['methyl isopropyl sulfoxide', 'CC(C)S(C)=O', 4], ['2,2,4-trimethylpentane', 'CC(C)CC(C)(C)C', 5], ['3-methylpentane', 'CCC(C)CC', 4], ['2,3-dimethylbutane', 'CC(C)C(C)C', 2],
  ['(2R,4S)-pentane-2,3,4-triol, C3 open', 'C[C@@H](O)C(O)[C@H](C)O', 3], ['(2R,4R)-pentane-2,3,4-triol', 'C[C@@H](O)C(O)[C@@H](C)O', 5], ['meso-pentane-2,3,4-triol', 'C[C@@H](O)[C@@H](O)[C@H](C)O', 3], ['lactic acid', 'C[C@H](O)C(O)=O', 3],
  ['N-acetylpyrrolidine', 'CC(=O)N1CCCC1', 6], ['N-methyl-N-ethylacetamide', 'CCN(C)C(C)=O', null], ['methyl N,N-dimethylcarbamate', 'COC(=O)N(C)C', null], ['methyl N-methylcarbamate', 'CNC(=O)OC', 3],
  ['styrene', 'C=Cc1ccccc1', 6], ['4-methylpent-3-en-2-one (mesityl oxide)', 'CC(C)=CC(C)=O', 6], ['isoprene', 'CC(=C)C=C', 5], ['geraniol', 'CC(C)=CCC/C(C)=C/CO', 10],
  ['2-methylpropan-1-ol', 'CC(C)CO', 3], ['3-methylbutan-1-ol', 'CC(C)CCO', 4], ['4-methylpentan-2-ol', 'CC(C)CC(C)O', 6], ['2-bromo-2-methylbutane', 'CCC(C)(C)Br', 4],
  ['diisopropyl ether', 'CC(C)OC(C)C', 2], ['triethylamine', 'CCN(CC)CC', 2], ['tetramethylsilane', 'C[Si](C)(C)C', 1], ['cyclooctatetraene', 'C1=CC=CC=CC=C1', 1],
  ['cholesterol', 'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C', 27], ['alanine', 'C[C@H](N)C(O)=O', 3], ['isoleucine', 'CC[C@H](C)[C@H](N)C(O)=O', 6],
  ['bicyclo[2.2.2]octane', 'C1CC2CCC1CC2', 2], ['cubane', 'C12C3C4C1C5C2C3C45', 1], ['norbornene', 'C1CC2CC1C=C2', 4], ['twistane', 'C1CC2CC3CCC2CC13', 3], ['bicyclo[1.1.1]pentane', 'C1C2CC1C2', 2],
  ['bicyclo[3.3.1]nonane', 'C1CC2CCCC(C1)C2', 4], ['prismane', 'C12C3C1C4C2C34', 1], ['1,3-dimethyladamantane', 'CC12CC3CC(C1)CC(C)(C3)C2', 6], ['adamantan-2-one', 'O=C1C2CC3CC1CC(C2)C3', 5],
  ['trans-cyclooctene', 'C1CCC/C=C/CC1', 4], ['cyclooctene', 'C1CCCC=CCC1', 4], ['cyclohexene', 'C1CCC=CC1', 3], ['1-methylcyclohexene', 'CC1=CCCCC1', 7], ['tetramethylsuccinamide', 'CN(C)C(=O)CCC(=O)N(C)C', 4],
  ['hexamethylbenzene', 'Cc1c(C)c(C)c(C)c(C)c1C', 2], ['1,3,5-tri-tert-butylbenzene', 'CC(C)(C)c1cc(cc(c1)C(C)(C)C)C(C)(C)C', 4], ['2,6-dimethylheptane', 'CC(C)CCCC(C)C', 4],
  ['2-methylbut-1-ene', 'CCC(C)=C', 5], ['2-methylpent-2-ene', 'CCC=C(C)C', 6], ['3-methylbut-2-enal', 'CC(C)=CC=O', 5], ['cis-but-2-ene', 'C/C=C\\C', 2], ['but-2-ene, no marks', 'CC=CC', 2],
  ['1,1-dichloro-2,2-dimethylcyclopropane', 'CC1(C)CC1(Cl)Cl', 4], ['norbornane', 'C1CC2CCC1C2', 3], ['alpha-pinene', 'CC1=CC[C@@H]2C[C@H]1C2(C)C', 10],
  ];
  table.forEach(([name, smi, want]) => {
    const m = mol(smi), S = M.shape(m);
    const got = S.unsure ? null : new Set(m.atoms.filter((a) => a.el === 'C').map((a) => S.cls[a.i])).size;
    ok(got === want, `carbon-13 signals of ${name} (${smi}): the engine says ${got === null ? 'not settled' : got}, expected ${want === null ? 'not settled' : want}`);
  });
  // ions and radicals: a count is given when the written structure is the whole story, and refused when the charge can sit on several atoms
  [['acetate', 'CC(=O)[O-]', 2], ['glycine zwitterion', '[NH3+]CC(=O)[O-]', 2], ['tetramethylammonium', 'C[N+](C)(C)C', 1], ['tert-butyl cation', 'C[C+](C)C', 2], ['benzyl cation', '[CH2+]c1ccccc1', 5],
    ['phenoxide', '[O-]c1ccccc1', 4], ['nitromethane', 'C[N+](=O)[O-]', 1], ['1-butyl-3-methylimidazolium', 'CCCCn1cc[n+](C)c1', 8], ['hydrogen succinate', 'OC(=O)CCC(=O)[O-]', 4],
    ['cyclopentadienide', '[cH-]1cccc1', null], ['1,3-dimethylimidazolium', 'Cn1cc[n+](C)c1', null], ['the enolate of pentane-2,4-dione', 'CC(=O)C=C(C)[O-]', null], ['allyl cation', 'C=C[CH2+]', null],
    ['allyl radical', 'C=C[CH2]', null], ['guanidinium (its hydrogens would be miscounted)', 'NC(N)=[NH2+]', null]].forEach(([name, smi, want]) => {
    const m = mol(smi), S = M.shape(m);
    const got = S.unsure ? null : new Set(m.atoms.filter((a) => a.el === 'C').map((a) => S.cls[a.i])).size;
    ok(got === want, `carbon-13 signals of ${name} (${smi}): the engine says ${got === null ? 'not settled' : got}, expected ${want === null ? 'not settled' : want}`);
  });
  // the same analysis decides which parts of a structure are "the same by symmetry" when a learner clicks
  const twins = (smi, i, j) => { const c = M.classes(mol(smi), 'atom'); return c['a' + i] === c['a' + j]; };
  ok(twins('CC(C)O', 0, 2), 'the two CH3 of propan-2-ol are the same thing to click');
  ok(!twins('CC(C)=CC', 0, 2), 'the two CH3 on C2 of 2-methylbut-2-ene are not the same thing to click');
  ok(!twins('CC(C)[C@@H]1CC[C@@H](C)C[C@H]1O', 0, 2), 'the two CH3 of the isopropyl group of menthol are not the same thing to click');
  ok(!twins('C[C@H](O)[C@@H](C)O', 1, 3) && twins('C[C@H](O)[C@@H](C)O', 0, 4), 'meso-butane-2,3-diol: the R and the S center stay two things to click, the two CH3 are one');
  ok(twins('CN(C)C(=O)N(C)C', 0, 2) && twins('CN(C)C(=O)N(C)C', 0, 6), 'where the shape is not settled (tetramethylurea), parts of the same constitution count as the same, never fewer');
  ok(twins('CC(C)(C)c1ccccc1', 0, 2) && twins('CC(C)(C)c1ccccc1', 0, 3), 'the three CH3 of a tert-butyl group are the same');
  ok(M.shape(mol('CCN(C)C(C)=O')).unsure && M.shape(mol('COC(=O)N(C)C')).unsure && !M.shape(mol('CNC(C)=O')).unsure, 'amides: two different groups on nitrogen, and carbamates, are not settled; a secondary amide is');
}

console.log(`${checks} checks, ${fails} failed; ${centers} marked centers, ${drawn} read back from the drawing`);
process.exit(fails ? 1 : 0);
