#!/usr/bin/env node
/* What the site's structure engine makes of a SMILES: run this on every structure before you put it in a lesson.

   node toolkit/molinfo.js 'SMILES' ['SMILES' ...]
       formula, masses, whether the structure can be drawn and how wide it is, every atom with its number, chirality
       centers with R or S, double bonds with E or Z, functional groups, and how many different carbons and hydrogens
       there are (for NMR): atoms count as the same only when a symmetry of the molecule's shape carries one onto the
       other, so the two CH3 on C2 of 2-methylbut-2-ene are two kinds of carbon.

   node toolkit/molinfo.js --label WHAT 'SMILES'
       the same SMILES with label 1 written on the atoms that answer WHAT, ready to paste into the smiles: field of a
       mol item. WHAT is a list of atom numbers (3,7), or the name of something the engine works out for itself:
       chirality-centers, carbonyl-carbons, sp2-carbons, heteroatoms and the others listed by --names. Several labels:
       --label 3,7 --label2 5 puts label 1 on atoms 3 and 7 and label 2 on atom 5 (a bond is the pair of labels 1-2).

   node toolkit/molinfo.js --names
       every name that check: accepts.

   Atom numbers count the atoms in the order they are written in the SMILES, starting at 1 (hydrogens in brackets are
   part of their atom and are not counted). */
'use strict';
const path = require('path');
const M = require(path.join(__dirname, '..', 'src', 'mol.js'));

const args = process.argv.slice(2);
if (!args.length || args[0] === '-h' || args[0] === '--help') {
  console.log('usage: node toolkit/molinfo.js [--label WHAT] [--label2 WHAT] [--label3 WHAT] \'SMILES\' ...\n       node toolkit/molinfo.js --names');
  process.exit(0);
}
if (args[0] === '--names') {
  console.log('check: accepts these names. Atoms: ' + M.DERIVABLE.filter((d) => !/bonds$|^group/.test(d)).join(', ') + '.');
  console.log('Bonds (pick: bond): ' + M.DERIVABLE.filter((d) => /bonds$/.test(d)).join(', ') + '.');
  const types = {};
  ['CC(=O)O', 'CC(=O)OC', 'CC(=O)N', 'CC(=O)Cl', 'CC(=O)OC(C)=O', 'CC=O', 'CC(C)=O', 'CCO', 'c1ccccc1O', 'COC', 'CN', 'CC#N', 'C=C', 'C#C', 'c1ccccc1', 'CS', 'CSC', 'CSSC', 'C[N+](=O)[O-]', 'CCl', 'CC1CO1', 'CC(=O)S C'.replace(' ', ''),
    'OP(=O)(O)OC', 'CS(=O)(=O)O', 'CS(C)=O', 'CN=C', 'CC(=O)OO', 'NC(N)=O', 'CN=[N+]=[N-]', 'C=CC=O', 'CC(O)OC', 'CC(OC)OC', 'NC(=N)N', 'CNC(=O)OC', 'c1ccncc1', 'CS(=O)(=O)N', 'CB(O)O', 'C[Si](C)(C)C', 'CN=C=O', 'CC(=O)C=C', 'C1CC1'].forEach((sm) => {
    const m = M.parse(sm);
    if (!m.errors.length) M.groups(m).forEach((g) => { types[g.type] = g.name; });
  });
  console.log('Groups (pick: group), written check: group:<type>. Types seen in a set of test molecules: ' + Object.keys(types).sort().join(', ') + '.');
  console.log('Run this tool on your own structure to see exactly which groups the engine finds in it.');
  process.exit(0);
}

function facts(sm) {
  // what the engine makes of one structure, as plain data (used by struct() in check: expressions and in calc.py)
  const m = M.parse(sm);
  if (m.errors.length) return { error: m.errors.join('; ') };
  M.layout(m, {});
  // atoms in the same surroundings in space give one signal (M.shape): the two CH3 on C2 of 2-methylbut-2-ene are two kinds of carbon,
  // the R and the S center of a meso compound are one kind
  const desc = M.descriptors(m), S = M.shape(m), envC = {}, envH = {}, hOf = {}, flatC = {};
  m.atoms.forEach((a) => {
    const k = S.cls[a.i];
    if (a.el === 'C') { envC[k] = (envC[k] || 0) + 1; hOf[k] = a.h; flatC[a.sym] = 1; }
    if (a.h > 0) envH[a.el + '|' + k] = (envH[a.el + '|' + k] || 0) + a.h;
  });
  const sig = [0, 0, 0, 0];   // different carbons carrying 0, 1, 2 and 3 hydrogens: what DEPT sorts
  Object.keys(hOf).forEach((k) => { sig[Math.min(3, hOf[k])]++; });
  const counts = {};
  M.DERIVABLE.filter((d) => d.indexOf('<') < 0).forEach((d) => { const r = M.derive(m, d); counts[d] = r ? r.length : 0; });
  const groups = M.groups(m).map((g) => g.type);
  groups.forEach((t) => { counts['group:' + t] = (counts['group:' + t] || 0) + 1; });
  const out = {
    smiles: sm, formula: M.formula(m), mass: M.mass(m), mono: M.monoMass(m), unsaturation: M.unsaturation(m), drawable: !(m.clash > 0),
    atoms: m.atoms.length, carbons: m.atoms.filter((a) => a.el === 'C').length, hydrogens: m.atoms.reduce((t, a) => t + a.h, 0) + m.atoms.filter((a) => a.el === 'H').length,
    charge: m.atoms.reduce((t, a) => t + a.charge, 0), rings: (m.rings || []).length,
    carbons_by_constitution: Object.keys(flatC).length,
    different_carbons: Object.keys(envC).length, different_hydrogens: Object.keys(envH).length,
    c_signals: sig[0], ch_signals: sig[1], ch2_signals: sig[2], ch3_signals: sig[3],
    hydrogen_sets: Object.values(envH).sort((x, y) => y - x), carbon_sets: Object.values(envC).sort((x, y) => y - x),
    chirality_centers: m.atoms.filter((a) => a.stereo).length, rs: m.atoms.filter((a) => desc.atoms[a.i]).map((a) => desc.atoms[a.i]),
    ez: m.bonds.filter((b) => desc.bonds[b.i]).map((b) => desc.bonds[b.i]), ez_bonds: m.bonds.filter((b) => b.ez).length,
    unsure: m.atoms.some((a) => a.para) || Object.values(desc.atoms).indexOf('?') >= 0, radicals: m.atoms.filter((a) => a.rad).length,
    groups: groups, counts: counts,
  };
  // where the engine cannot settle which atoms share their surroundings, it gives no count of signals at all, and says why
  if (S.unsure) { out.shape_unsure = S.unsure; SHAPE_FIELDS.forEach((k) => { delete out[k]; }); }
  return out;
}
const SHAPE_FIELDS = ['different_carbons', 'different_hydrogens', 'c_signals', 'ch_signals', 'ch2_signals', 'ch3_signals', 'hydrogen_sets', 'carbon_sets'];
if (args[0] === '--json') { console.log(JSON.stringify(args.slice(1).map(facts))); process.exit(0); }

const labels = [];   // [class number, WHAT]
const smiles = [];
for (let i = 0; i < args.length; i++) {
  const m = /^--label(\d?)$/.exec(args[i]);
  if (m) { labels.push([m[1] ? +m[1] : 1, args[++i]]); continue; }
  smiles.push(args[i]);
}

const elName = (a) => a.el;
function hText(a) { return a.h === 0 ? '' : a.h === 1 ? 'H' : 'H' + a.h; }
function atomLine(m, a, desc) {
  const bits = [String(a.i + 1).padStart(3), (a.el + hText(a) + (a.charge ? (a.charge > 0 ? '+' : '−') + (Math.abs(a.charge) > 1 ? Math.abs(a.charge) : '') : '')).padEnd(6), (a.hyb || '').padEnd(4)];
  bits.push(a.aro ? 'aromatic' : a.ring ? 'ring    ' : '        ');
  if (a.cls) bits.push('label ' + a.cls);
  if (a.rad) bits.push(a.rad === 2 ? 'two non-bonding electrons (carbene or nitrene)' : 'unpaired electron (radical)');
  if (desc.atoms[a.i]) bits.push('chirality center, ' + desc.atoms[a.i]);
  else if (a.stereo) bits.push('chirality center (no R or S worked out)');
  else if (a.para) bits.push('ring or chain stereocenter of the cis/trans kind (no R or S)');
  else if (a.tied) bits.push('marked @ in the SMILES but not a stereocenter');
  return '  ' + bits.join('  ');
}
function runs(nums) {   // 1,2,3,7 -> "1-3, 7"
  const out = []; let a = null, b = null;
  nums.slice().sort((x, y) => x - y).forEach((n) => { if (a == null) { a = b = n; } else if (n === b + 1) b = n; else { out.push(a === b ? '' + a : a + '-' + b); a = b = n; } });
  if (a != null) out.push(a === b ? '' + a : a + '-' + b);
  return out.join(', ');
}

function resolveWhat(m, what) {
  // atom numbers, or a derivable name: returns atom indexes (0-based)
  if (/^[\d,\s-]+$/.test(what)) {
    const out = [];
    what.split(',').forEach((t) => { t = t.trim(); if (!t) return; const r = /^(\d+)-(\d+)$/.exec(t); if (r) { for (let k = +r[1]; k <= +r[2]; k++) out.push(k - 1); } else out.push(+t - 1); });
    out.forEach((k) => { if (!m.atoms[k]) throw new Error('there is no atom ' + (k + 1) + ' (the structure has ' + m.atoms.length + ' atoms)'); });
    return out;
  }
  const ids = M.derive(m, what);
  if (!ids) throw new Error('"' + what + '" is not a name the engine knows (run --names)');
  if (ids.unsure) console.log('  NOTE: the engine is not sure of this answer (' + ids.unsure + '); do not use check: for it, and have the reviewer confirm the key.');
  const out = [];
  ids.forEach((id) => {
    if (id[0] === 'a') out.push(+id.slice(1));
    else if (id[0] === 'b') { const b = m.bonds[+id.slice(1)]; out.push(b.a, b.b); }
    else if (id[0] === 'g') { const g = M.groups(m)[+id.slice(1)]; out.push(g.atoms[0]); }
  });
  return out;
}

function relabel(m, picks) {
  // picks: Map atom index -> class number. Rewrites the SMILES text, last atom first so the earlier positions hold.
  let s = m.smiles;
  const order = Array.from(picks.keys()).sort((x, y) => m.atoms[y].at[0] - m.atoms[x].at[0]);
  order.forEach((k) => {
    const a = m.atoms[k], src = s.slice(a.at[0], a.at[1]), cls = picks.get(k);
    let rep;
    if (a.bracket) rep = src.replace(/(:\d+)?\]$/, ':' + cls + ']');
    else rep = '[' + src + hText(a) + ':' + cls + ']';
    s = s.slice(0, a.at[0]) + rep + s.slice(a.at[1]);
  });
  return s;
}

let failed = false;
smiles.forEach((sm, n) => {
  if (n) console.log('');
  const m = M.parse(sm);
  console.log('SMILES   ' + sm);
  if (m.errors.length) { failed = true; console.log('CANNOT BE READ: ' + m.errors.join('; ')); return; }
  const desc = M.descriptors(m);
  const L = M.layout(m, {});
  const size = M.size(m);
  console.log('formula  ' + M.formula(m) + '    molar mass ' + M.mass(m).toFixed(2) + ' g/mol    monoisotopic mass ' + M.monoMass(m).toFixed(4) + '    rings plus pi bonds ' + M.unsaturation(m));
  if (L.clash > 0) { failed = true; console.log('DRAWING  CANNOT BE DRAWN without atoms or bonds overlapping (cages and most bridged rings cannot). The validator refuses it: use another structure, or name the compound in words.'); }
  else if (size.w > 720) { failed = true; console.log('DRAWING  too wide (' + size.w + ' px; the limit is 720). The validator refuses it.'); }
  else console.log('DRAWING  can be drawn, ' + size.w + ' × ' + size.h + ' px' + (size.w > 350 ? '  (wider than a phone screen, so it will scroll sideways: the validator warns above 350 px)' : ''));
  (m.warnings || []).forEach((w) => console.log('WARNING  ' + w));
  const open = m.atoms.filter((a) => a.rad);
  if (open.length) console.log('RADICAL  atom ' + open.map((a) => (a.i + 1) + ' (' + a.el + (a.rad === 2 ? ', two bonds short: a carbene or nitrene' : ', one bond short: a radical') + ')').join(', ') +
    '. An atom in square brackets has only the hydrogens you write. If this is a mistake, write the missing hydrogen ([NH+], [CH2:1]). If you mean it, the structure\'s name must say radical, carbene, nitrene or atom, or the validator refuses it.');
  const cc = m.atoms.filter((a) => desc.atoms[a.i] || a.stereo || a.para);
  console.log('chirality centers: ' + (cc.length ? cc.map((a) => 'atom ' + (a.i + 1) + (desc.atoms[a.i] ? ' (' + desc.atoms[a.i] + ')' : a.para ? ' (cis/trans kind, no R or S)' : ' (R or S not worked out)')).join(', ') : 'none'));
  const tied = m.atoms.filter((a) => a.tied && !a.para);
  if (tied.length) { failed = true; console.log('PROBLEM  marked @ or @@ but not a stereocenter (two groups are the same): atom ' + tied.map((a) => a.i + 1).join(', ') + '. Remove the mark; the validator refuses it.'); }
  const ez = m.bonds.filter((b) => b.ez || desc.bonds[b.i]);
  console.log('double bonds that can be E or Z: ' + (ez.length ? ez.map((b) => 'atoms ' + (b.a + 1) + '=' + (b.b + 1) + (desc.bonds[b.i] ? ' (' + desc.bonds[b.i] + ')' : ' (not stated in the SMILES: write / and \\ if the lesson means one of them)')).join(', ') : 'none'));
  const groups = M.groups(m);
  console.log('groups: ' + (groups.length ? groups.map((g) => g.type + ' (atoms ' + runs(g.atoms.map((k) => k + 1)) + ')').join('; ') : 'none found'));
  // environments: atoms in the same surroundings in space (M.shape), which is what a spectrum counts
  const S = M.shape(m);
  const nC = m.atoms.filter((a) => a.el === 'C').length;
  if (S.unsure) {
    const flatN = new Set(m.atoms.filter((a) => a.el === 'C').map((a) => a.sym)).size;
    console.log('different carbons: NOT SETTLED: ' + S.unsure + '.');
    console.log('         By constitution alone there are ' + flatN + ' kinds of carbon among ' + nC + '. struct(...).different_carbons and the other signal counts raise an error for this');
    console.log('         structure: give the count yourself, say in the prompt what is assumed, and have the reviewer confirm it.');
  } else {
    const envC = {}, envH = {}, flatSets = {};
    m.atoms.forEach((a) => {
      const k = S.cls[a.i];
      if (a.el === 'C') { (envC[k] = envC[k] || []).push(a.i + 1); (flatSets[a.sym] = flatSets[a.sym] || {})[k] = 1; }
      if (a.h > 0) { const key = a.el + '|' + k; (envH[key] = envH[key] || { el: a.el, n: 0, atoms: [] }); envH[key].n += a.h; envH[key].atoms.push(a.i + 1); }
    });
    console.log('different carbons: ' + Object.keys(envC).length + ' of ' + nC + (Object.keys(envC).length < nC ? '   (same by symmetry: ' + Object.values(envC).filter((v) => v.length > 1).map((v) => 'atoms ' + runs(v)).join('; ') + ')' : ''));
    const split = Object.values(flatSets).filter((o) => Object.keys(o).length > 1).map((o) => Object.keys(o).map((k) => runs(envC[k])).join(' / '));
    if (split.length) {
      console.log('         NOTE: by constitution alone there would be ' + Object.keys(flatSets).length + '. These carbons have the same bonds but not the same surroundings in space, and are counted');
      console.log('         separately: atoms ' + split.join('; atoms ') + '. Groups that differ by being cis or trans to something across a double bond or an amide');
      console.log('         bond always give separate signals. Groups that differ only because of a chirality center are different in principle, but when the');
      console.log('         center is several bonds away they often fall on one line. Ask a learner to count the signals of such a compound only where the');
      console.log('         lesson has taught this and the prompt says which count is meant; struct(...).carbons_by_constitution gives the other number.');
    }
    const byH = [0, 0, 0, 0];
    Object.values(envC).forEach((v) => { byH[Math.min(3, m.atoms[v[0] - 1].h)]++; });
    console.log('         of those signals: ' + byH[3] + ' CH3, ' + byH[2] + ' CH2, ' + byH[1] + ' CH, ' + byH[0] + ' with no hydrogen   (DEPT-90 shows the CH; DEPT-135 shows CH3 and CH up, CH2 down)');
    const hs = Object.values(envH);
    console.log('different hydrogens: ' + hs.length + ' sets: ' + hs.map((h) => h.n + ' H on ' + h.el + ' ' + runs(h.atoms)).join('; '));
    console.log('         (sets are by the atom the hydrogens sit on: the two hydrogens of a CH2 next to a chirality center, or on a ring face, can differ,');
    console.log('          and the engine does not split them; OH and NH hydrogens are listed like the others)');
  }
  console.log('atoms:');
  m.atoms.forEach((a) => console.log(atomLine(m, a, desc)));
  if (labels.length) {
    try {
      const picks = new Map();
      labels.forEach(([c, what]) => resolveWhat(m, what).forEach((k) => {
        if (picks.has(k) && picks.get(k) !== c) throw new Error('atom ' + (k + 1) + ' would carry two labels');
        picks.set(k, c);
      }));
      const out = relabel(m, picks);
      const m2 = M.parse(out);
      if (m2.errors.length || M.formula(m2) !== M.formula(m)) throw new Error('the labelled SMILES does not read back as the same molecule (' + (m2.errors.join('; ') || M.formula(m2)) + '): label it by hand');
      const d2 = M.descriptors(m2);
      if (JSON.stringify(d2) !== JSON.stringify(desc)) throw new Error('the labelled SMILES reads back with different R/S or E/Z: label it by hand');
      console.log('labelled  ' + out);
      // symmetry twins: an answer must hold every atom that is the same by symmetry
      const c2 = M.classes(m2, 'atom');
      const chosen = new Set(Array.from(picks.keys()).map((k) => c2['a' + k] + '|' + picks.get(k)));
      const twins = m2.atoms.filter((a) => !picks.has(a.i) && Array.from(picks.keys()).some((k) => c2['a' + k] === c2['a' + a.i]));
      if (twins.length) console.log('  NOTE: atom ' + twins.map((a) => a.i + 1).join(', ') + ' is the same by symmetry as an atom you labelled. A learner who clicks it is right too, so label it as well (the validator insists).');
      void chosen;
    } catch (e) { failed = true; console.log('LABEL FAILED: ' + e.message); }
  }
});
process.exit(failed ? 1 : 0);
