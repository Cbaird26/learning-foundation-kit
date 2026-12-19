  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make,
    _bld: { beam: beam, satP: satP, dewPoint: dewPoint, profileT: profileT, declination: declination, solarAlt: solarAlt, solarAz: solarAz,
      profileAng: profileAng, sunriseHour: sunriseHour, dayOfYear: dayOfYear, hotHit: hotHit, hotKeyPoint: hotKeyPoint, shapeBounds: shapeBounds,
      fx: fx, roundTo: roundTo, spread: spread, ftin: ftin } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
