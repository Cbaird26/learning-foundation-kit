  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _stats: { mean: mean, sd: sd, median: median, pearson: pearson, normCdf: normCdf, normInv: normInv, phiTable: phiTable, tCdf: tCdf, tCrit: tCrit, chi2Crit: chi2Crit, fCrit: fCrit },
    _act: { spread: spread, roundTo: roundTo, fx: fx, fmtc: fmtc, usd: usd, tnum: tnum, pct: pct, tpct: tpct, aImm: aImm, aDue: aDue, sImm: sImm, sDue: sDue,
      dOf: dOf, deltaOf: deltaOf, effFromNominal: effFromNominal, nominalFromEff: nominalFromEff, effFromNominalD: effFromNominalD,
      Ia: Ia, Da: Da, lifeTable: lifeTable, SULT: SULT } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
