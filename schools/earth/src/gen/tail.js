  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _h: { roundTo: roundTo, fx: fx, parts: parts, sg: sg, tsg: tsg, key: key, tf: tf, spread: spread, texValue: texValue, lastPlace: lastPlace, stepsAgree: stepsAgree } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
