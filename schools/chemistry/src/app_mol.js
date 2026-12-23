/* Chemistry and Biochemistry Learning Foundation — drawn structures.
   {{mol SMILES | name}} in any text becomes a drawing, and "mol" items (app_ngn.js) let the learner click atoms, bonds
   or groups of one. Every drawing is worked out from its SMILES when it is shown, by the same engine the content
   validator runs (mol.js), so the page stores no pictures. */
(function (root) {
  'use strict';
  const E = root.ToEMol, TX = root.ToEText;
  const esc = TX.esc;
  const cache = new Map();
  // a parsed, laid-out structure; maxW (in bond lengths) asks for an orientation narrow enough for a phone column
  function get(smiles, maxW) {
    const k = (maxW || 0) + '|' + smiles;
    if (!cache.has(k)) {
      const m = E.parse(smiles);
      if (!m.errors.length) E.layout(m, maxW ? { maxW: maxW } : {});
      cache.set(k, m);
    }
    return cache.get(k);
  }
  const drawable = (m) => !m.errors.length && !(m.clash > 0);
  const plainName = (s) => String(s || '').replace(/[*_`$]/g, '').trim();
  // a structure inside running text: the drawing, with its name underneath when one is given
  function fig(smiles, cap) {
    const m = get(smiles);
    if (!drawable(m)) return '<code>' + esc(smiles) + '</code>' + (cap ? ' (' + esc(plainName(cap)) + ')' : '');
    const mdi = root.ToEApp && root.ToEApp.mdi;
    return '<span class="mol-fig">' + E.svg(m, { name: plainName(cap) }) + (cap ? '<span class="mol-cap">' + (mdi ? mdi(cap) : esc(plainName(cap))) + '</span>' : '') + '</span>';
  }
  TX.inlineRenderers.mol = fig;
  // text with its structures replaced by their names, for labels that are read aloud
  const MOL_RE = /\{\{mol\s+[^\s|}]+\s*(?:\|\s*([^}]*?)\s*)?\}\}/g;
  const plain = (s) => String(s == null ? '' : s).replace(MOL_RE, (m, cap) => (cap ? plainName(cap) : 'a drawn structure'));
  root.ToEMolUI = { get: get, fig: fig, drawable: drawable, plain: plain, plainName: plainName };
})(window);
