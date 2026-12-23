  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _h: { roundTo: roundTo, fx: fx, parts: parts, sg: sg, tsg: tsg, key: key, tf: tf, spread: spread, facts: facts, atomList: atomList } };
  // the data behind the problems, for the cross-check (gen/gen_xcheck.py): absent when a part is left out of a test build
  api._data = function () {
    const d = {};
    if (typeof gReactions !== 'undefined') d.reactions = gReactions.concat(gDecomp).map(function (rx) { return { eq: gEqPlain(rx), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gThermo !== 'undefined') d.thermo = gThermo.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1].replace(/\(\w+\)$/, '').replace('C2H5OH', 'C2H6O'); }).join(' + '); };
      return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gEquil !== 'undefined') d.equil = gEquil.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1]; }).join(' + '); }; return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gEntropyRx !== 'undefined') d.entropy = gEntropyRx.map(function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1].replace(/\(\w+\)$/, '').replace('C2H5OH', 'C2H6O'); }).join(' + '); };
      return { eq: s(rx.r) + ' -> ' + s(rx.p), r: rx.r.map(function (x) { return x[0]; }), p: rx.p.map(function (x) { return x[0]; }) }; });
    if (typeof gKsp !== 'undefined') d.ksp = gKsp;
    if (typeof gCouples !== 'undefined') d.couples = gCouples;
    if (typeof gPlate !== 'undefined') d.plate = gPlate;
    if (typeof gIons !== 'undefined') d.ions = gIons;
    if (typeof gPrecip !== 'undefined') d.precip = gPrecip;
    if (typeof gAcidBase !== 'undefined') d.acids = gAcidBase;
    if (typeof gColl !== 'undefined') d.coll = gColl;
    if (typeof gIsobars !== 'undefined') d.isobars = gIsobars;
    if (typeof gMols !== 'undefined') d.mols = gMols.concat(gFlatChiral, gStereo, gAlkenes, gGroupMore);
    if (typeof gDecays !== 'undefined') d.decays = gDecays;
    return d;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
