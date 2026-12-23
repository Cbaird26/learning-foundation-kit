  // ---------- shared data: compounds, reactions and constants (every value a prompt uses is printed in the prompt) ----------
  // [formula, name]
  const gCompounds = [['H2O', 'water'], ['CO2', 'carbon dioxide'], ['NaCl', 'sodium chloride'], ['C6H12O6', 'glucose'], ['CaCO3', 'calcium carbonate'],
    ['NH3', 'ammonia'], ['CH4', 'methane'], ['C2H6O', 'ethanol'], ['H2SO4', 'sulfuric acid'], ['NaOH', 'sodium hydroxide'], ['MgO', 'magnesium oxide'],
    ['Fe2O3', 'iron(III) oxide'], ['KNO3', 'potassium nitrate'], ['Al2O3', 'aluminum oxide'], ['C12H22O11', 'sucrose'], ['CuSO4', 'copper(II) sulfate'],
    ['CaCl2', 'calcium chloride'], ['NaHCO3', 'sodium hydrogen carbonate'], ['C2H4O2', 'acetic acid'], ['CH4N2O', 'urea'], ['KCl', 'potassium chloride'],
    ['MgSO4', 'magnesium sulfate'], ['C3H8', 'propane'], ['SO2', 'sulfur dioxide'], ['Ca(OH)2', 'calcium hydroxide'], ['Na2CO3', 'sodium carbonate'],
    ['AgNO3', 'silver nitrate'], ['K2SO4', 'potassium sulfate'], ['H3PO4', 'phosphoric acid'], ['NH4NO3', 'ammonium nitrate']];
  // solutes that dissolve in water without reacting, for molarity problems
  const gSolutes = [['NaCl', 'sodium chloride'], ['C6H12O6', 'glucose'], ['KNO3', 'potassium nitrate'], ['C12H22O11', 'sucrose'], ['CaCl2', 'calcium chloride'],
    ['NaOH', 'sodium hydroxide'], ['KCl', 'potassium chloride'], ['MgSO4', 'magnesium sulfate'], ['Na2CO3', 'sodium carbonate'], ['CuSO4', 'copper(II) sulfate'],
    ['K2SO4', 'potassium sulfate'], ['AgNO3', 'silver nitrate']];
  // balanced reactions: [[coefficient, formula, name] ...] for reactants and products
  const gReactions = [
    { r: [[1, 'CH4', 'methane'], [2, 'O2', 'oxygen']], p: [[1, 'CO2', 'carbon dioxide'], [2, 'H2O', 'water']] },
    { r: [[1, 'C3H8', 'propane'], [5, 'O2', 'oxygen']], p: [[3, 'CO2', 'carbon dioxide'], [4, 'H2O', 'water']] },
    { r: [[2, 'C2H6', 'ethane'], [7, 'O2', 'oxygen']], p: [[4, 'CO2', 'carbon dioxide'], [6, 'H2O', 'water']] },
    { r: [[1, 'C2H6O', 'ethanol'], [3, 'O2', 'oxygen']], p: [[2, 'CO2', 'carbon dioxide'], [3, 'H2O', 'water']] },
    { r: [[1, 'N2', 'nitrogen'], [3, 'H2', 'hydrogen']], p: [[2, 'NH3', 'ammonia']] },
    { r: [[2, 'H2', 'hydrogen'], [1, 'O2', 'oxygen']], p: [[2, 'H2O', 'water']] },
    { r: [[2, 'Al', 'aluminum'], [3, 'Cl2', 'chlorine']], p: [[2, 'AlCl3', 'aluminum chloride']] },
    { r: [[1, 'Fe2O3', 'iron(III) oxide'], [3, 'CO', 'carbon monoxide']], p: [[2, 'Fe', 'iron'], [3, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'Mg', 'magnesium'], [1, 'O2', 'oxygen']], p: [[2, 'MgO', 'magnesium oxide']] },
    { r: [[4, 'Fe', 'iron'], [3, 'O2', 'oxygen']], p: [[2, 'Fe2O3', 'iron(III) oxide']] },
    { r: [[1, 'Zn', 'zinc'], [2, 'HCl', 'hydrogen chloride']], p: [[1, 'ZnCl2', 'zinc chloride'], [1, 'H2', 'hydrogen']] },
    { r: [[2, 'Na', 'sodium'], [1, 'Cl2', 'chlorine']], p: [[2, 'NaCl', 'sodium chloride']] },
    { r: [[1, 'C6H12O6', 'glucose'], [6, 'O2', 'oxygen']], p: [[6, 'CO2', 'carbon dioxide'], [6, 'H2O', 'water']] },
    { r: [[2, 'SO2', 'sulfur dioxide'], [1, 'O2', 'oxygen']], p: [[2, 'SO3', 'sulfur trioxide']] },
    { r: [[4, 'NH3', 'ammonia'], [5, 'O2', 'oxygen']], p: [[4, 'NO', 'nitrogen monoxide'], [6, 'H2O', 'water']] },
    { r: [[1, 'P4', 'white phosphorus'], [5, 'O2', 'oxygen']], p: [[1, 'P4O10', 'tetraphosphorus decoxide']] },
    { r: [[1, 'TiCl4', 'titanium(IV) chloride'], [2, 'Mg', 'magnesium']], p: [[1, 'Ti', 'titanium'], [2, 'MgCl2', 'magnesium chloride']] },
    { r: [[1, 'SiO2', 'silicon dioxide'], [2, 'C', 'carbon']], p: [[1, 'Si', 'silicon'], [2, 'CO', 'carbon monoxide']] },
  ];
  // one-reactant decompositions, for problems that start from a single mass
  const gDecomp = [
    { r: [[1, 'CaCO3', 'calcium carbonate']], p: [[1, 'CaO', 'calcium oxide'], [1, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'KClO3', 'potassium chlorate']], p: [[2, 'KCl', 'potassium chloride'], [3, 'O2', 'oxygen']] },
    { r: [[2, 'NaHCO3', 'sodium hydrogen carbonate']], p: [[1, 'Na2CO3', 'sodium carbonate'], [1, 'H2O', 'water'], [1, 'CO2', 'carbon dioxide']] },
    { r: [[2, 'H2O2', 'hydrogen peroxide']], p: [[2, 'H2O', 'water'], [1, 'O2', 'oxygen']] },
  ];
  const gSide = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + tf(x[1]); }).join(' + '); };
  const gEq = function (rx) { return tex(gSide(rx.r) + ' \\to ' + gSide(rx.p)); };
  // the same equation as the chem module's balance() reads it, for the cross-check
  const gEqPlain = function (rx) { const s = function (xs) { return xs.map(function (x) { return x[1]; }).join(' + '); }; return s(rx.r) + ' -> ' + s(rx.p); };
  // "M(glucose) = 180.156 and M(CO2) = 44.009 g/mol"
  const gMasses = function (list) {
    const seen = [];
    list.forEach(function (x) { if (seen.indexOf(x[1]) < 0) seen.push(x[1]); });
    return seen.map(function (f) { return tex('M(' + tf(f) + ') = ' + fx(mm(f), 3)); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' g/mol';
  };
  // weak acids with the Ka the prompt prints (values as general chemistry tables give them)
  const gAcids = [['acetic acid', 1.8e-5], ['formic acid', 1.8e-4], ['benzoic acid', 6.3e-5], ['hypochlorous acid', 3.5e-8], ['hydrofluoric acid', 6.8e-4],
    ['propanoic acid', 1.3e-5], ['lactic acid', 1.4e-4], ['hydrocyanic acid', 6.2e-10], ['chloroacetic acid', 1.4e-3], ['nitrous acid', 4.5e-4]];
  const gBases = [['ammonia', 1.8e-5], ['methylamine', 4.4e-4], ['pyridine', 1.7e-9], ['aniline', 4.3e-10], ['trimethylamine', 6.4e-5]];
  // standard reduction potentials (V) as general chemistry tables give them: [oxidized form, reduced form, electrons, E°, metal name]
  const gCouples = [['Ag^+', 'Ag', 1, 0.80, 'silver'], ['Cu^2+', 'Cu', 2, 0.34, 'copper'], ['Pb^2+', 'Pb', 2, -0.13, 'lead'], ['Sn^2+', 'Sn', 2, -0.14, 'tin'],
    ['Ni^2+', 'Ni', 2, -0.25, 'nickel'], ['Cd^2+', 'Cd', 2, -0.40, 'cadmium'], ['Fe^2+', 'Fe', 2, -0.44, 'iron'], ['Zn^2+', 'Zn', 2, -0.76, 'zinc'],
    ['Al^3+', 'Al', 3, -1.66, 'aluminum'], ['Mg^2+', 'Mg', 2, -2.37, 'magnesium']];
  // standard enthalpies of formation (kJ/mol) as general chemistry tables give them
  const gHf = { 'CO2(g)': -393.5, 'H2O(l)': -285.8, 'H2O(g)': -241.8, 'CH4(g)': -74.8, 'C2H6(g)': -84.7, 'C3H8(g)': -103.8, 'C2H5OH(l)': -277.7, 'NH3(g)': -46.1,
    'NO(g)': 90.3, 'NO2(g)': 33.2, 'SO2(g)': -296.8, 'SO3(g)': -395.7, 'CO(g)': -110.5, 'C2H4(g)': 52.3, 'C2H2(g)': 226.7, 'CaCO3(s)': -1206.9, 'CaO(s)': -635.1,
    'O2(g)': 0, 'N2(g)': 0, 'H2(g)': 0 };
  // reactions for enthalpy problems: [[coefficient, species] ...]
  const gThermo = [
    { r: [[1, 'CH4(g)'], [2, 'O2(g)']], p: [[1, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of methane' },
    { r: [[1, 'C3H8(g)'], [5, 'O2(g)']], p: [[3, 'CO2(g)'], [4, 'H2O(l)']], what: 'the combustion of propane' },
    { r: [[2, 'C2H6(g)'], [7, 'O2(g)']], p: [[4, 'CO2(g)'], [6, 'H2O(l)']], what: 'the combustion of ethane' },
    { r: [[1, 'C2H5OH(l)'], [3, 'O2(g)']], p: [[2, 'CO2(g)'], [3, 'H2O(l)']], what: 'the combustion of ethanol' },
    { r: [[2, 'C2H2(g)'], [5, 'O2(g)']], p: [[4, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of ethyne' },
    { r: [[1, 'C2H4(g)'], [3, 'O2(g)']], p: [[2, 'CO2(g)'], [2, 'H2O(l)']], what: 'the combustion of ethene' },
    { r: [[2, 'SO2(g)'], [1, 'O2(g)']], p: [[2, 'SO3(g)']], what: 'the oxidation of sulfur dioxide' },
    { r: [[2, 'NO(g)'], [1, 'O2(g)']], p: [[2, 'NO2(g)']], what: 'the oxidation of nitrogen monoxide' },
    { r: [[1, 'CaCO3(s)']], p: [[1, 'CaO(s)'], [1, 'CO2(g)']], what: 'the decomposition of calcium carbonate' },
    { r: [[2, 'CO(g)'], [1, 'O2(g)']], p: [[2, 'CO2(g)']], what: 'the oxidation of carbon monoxide' },
    { r: [[4, 'NH3(g)'], [5, 'O2(g)']], p: [[4, 'NO(g)'], [6, 'H2O(g)']], what: 'the oxidation of ammonia' },
  ];
  // a species with its state as math: gSp('H2O(l)') = '\\text{H}_2\\text{O}(l)'
  const gSp = function (s) { const m = /^(.*)\((\w+)\)$/.exec(s); return tf(m[1]) + '(' + m[2] + ')'; };
  const gThermoEq = function (rx) { const s = function (xs) { return xs.map(function (x) { return (x[0] > 1 ? x[0] + '\\,' : '') + gSp(x[1]); }).join(' + '); }; return tex(s(rx.r) + ' \\to ' + s(rx.p)); };
  const gSigned = function (v, d) { return (v > 0 ? '+' : v < 0 ? '-' : '') + fx(Math.abs(v), d); };
