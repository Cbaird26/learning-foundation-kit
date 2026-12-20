  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _rx: { bsaMosteller: bsaMosteller, bmi: bmi, ibw: ibw, adjbw: adjbw, crcl: crcl, egfr: egfr, maintenanceFluid: maintenanceFluid,
      alligation: alligation, alligationAmounts: alligationAmounts, reconstituted: reconstituted, mgPerMl: mgPerMl,
      meq: meq, mmol: mmol, mosmol: mosmol, eValue: eValue, naclToAdd: naclToAdd, isotonicVolume: isotonicVolume,
      flowRate: flowRate, dripRate: dripRate, rateForDose: rateForDose, doseForRate: doseForRate,
      kFromLevels: kFromLevels, halfLife: halfLife, kFromHalfLife: kFromHalfLife, clearance: clearance,
      bolusConc: bolusConc, infusionConc: infusionConc, cssInfusion: cssInfusion, loadingDose: loadingDose,
      maintenanceDose: maintenanceDose, cssAvg: cssAvg, accumulation: accumulation, ssBolus: ssBolus, ssInfusion: ssInfusion,
      oralConc: oralConc, oralTmax: oralTmax, oralCmax: oralCmax, aucTrapezoid: aucTrapezoid, aucLogTrapezoid: aucLogTrapezoid,
      auc24FromDose: auc24FromDose, auc24FromLevels: auc24FromLevels, mmCss: mmCss, mmRate: mmRate,
      albuminCorrected: albuminCorrected, levelsToParameters: levelsToParameters, intervalForTargets: intervalForTargets,
      doseForPeak: doseForPeak, fractionIonized: fractionIonized, hendersonHasselbalch: hendersonHasselbalch,
      firstOrderRemaining: firstOrderRemaining, zeroOrderRemaining: zeroOrderRemaining, t90FirstOrder: t90FirstOrder,
      q10ShelfLife: q10ShelfLife, minWeighable: minWeighable, hlbBlend: hlbBlend, hlbSplit: hlbSplit,
      twoByTwo: twoByTwo, diagnostic: diagnostic, postTest: postTest,
      fx: fx, roundTo: roundTo, spread: spread, dose: dose, lbToKg: lbToKg } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
