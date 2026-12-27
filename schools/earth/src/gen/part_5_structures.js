  // ---------- structures to click and to count: the structure engine works out every key ----------
  // Compounds drawn without stereochemistry: [name, SMILES]. Names are current IUPAC names (butan-2-ol), with the
  // everyday name where that is the one a learner meets.
  const gMols = [
    ['2-methylbutane', 'CCC(C)C'], ['2,2-dimethylbutane', 'CCC(C)(C)C'], ['2,3-dimethylbutane', 'CC(C)C(C)C'], ['2-methylpentane', 'CCCC(C)C'], ['2,4-dimethylpentane', 'CC(C)CC(C)C'],
    ['methylcyclohexane', 'CC1CCCCC1'], ['1,1-dimethylcyclohexane', 'CC1(C)CCCCC1'], ['2-methylpropene', 'CC(C)=C'], ['2-methylbut-2-ene', 'CC=C(C)C'], ['hex-1-ene', 'C=CCCCC'], ['cyclohexene', 'C1=CCCCC1'],
    ['cyclohexa-1,4-diene', 'C1C=CCC=C1'], ['hex-1-yne', 'C#CCCCC'], ['pent-2-yne', 'CC#CCC'], ['propene', 'CC=C'], ['propyne', 'CC#C'], ['3-methylbut-1-yne', 'CC(C)C#C'], ['penta-1,2-diene', 'C=C=CCC'],
    ['pent-1-en-4-yne', 'C=CCC#C'], ['hex-1-en-5-yne', 'C=CCCC#C'],
    ['propan-2-ol', 'CC(C)O'], ['butan-1-ol', 'CCCCO'], ['2-methylpropan-2-ol', 'CC(C)(C)O'], ['pentan-3-ol', 'CCC(O)CC'], ['cyclopentanol', 'OC1CCCC1'], ['butane-1,4-diol', 'OCCCCO'],
    ['diethyl ether', 'CCOCC'], ['oxolane (tetrahydrofuran)', 'C1CCOC1'], ['2-methoxy-2-methylpropane', 'COC(C)(C)C'], ['1,2-dimethoxyethane', 'COCCOC'],
    ['phenylmethanol', 'OCc1ccccc1'], ['2-phenylpropan-2-ol', 'CC(C)(O)c1ccccc1'], ['phenol', 'Oc1ccccc1'], ['4-methylphenol', 'Cc1ccc(O)cc1'], ['methoxybenzene', 'COc1ccccc1'], ['1-methoxy-4-methylbenzene', 'COc1ccc(C)cc1'],
    ['propanal', 'CCC=O'], ['butanal', 'CCCC=O'], ['3-methylbutanal', 'CC(C)CC=O'], ['acetone', 'CC(C)=O'], ['butan-2-one', 'CCC(C)=O'], ['hexan-2-one', 'CCCCC(C)=O'], ['heptan-4-one', 'CCCC(=O)CCC'],
    ['3,3-dimethylbutan-2-one', 'CC(=O)C(C)(C)C'], ['pentane-2,4-dione', 'CC(=O)CC(C)=O'], ['4-methylpent-3-en-2-one', 'CC(=O)C=C(C)C'], ['but-3-en-2-one', 'CC(=O)C=C'], ['but-3-yn-2-one', 'CC(=O)C#C'],
    ['cyclopentanone', 'O=C1CCCC1'], ['1-phenylethanone', 'CC(=O)c1ccccc1'], ['benzaldehyde', 'O=Cc1ccccc1'],
    ['acetic acid', 'CC(=O)O'], ['propanoic acid', 'CCC(=O)O'], ['2-methylpropanoic acid', 'CC(C)C(=O)O'], ['hexanedioic acid', 'OC(=O)CCCCC(O)=O'], ['benzoic acid', 'OC(=O)c1ccccc1'], ['4-methylbenzoic acid', 'Cc1ccc(cc1)C(O)=O'],
    ['methyl acetate', 'COC(C)=O'], ['ethyl acetate', 'CCOC(C)=O'], ['propyl acetate', 'CCCOC(C)=O'], ['propan-2-yl acetate', 'CC(C)OC(C)=O'], ['2-methylpropyl acetate', 'CC(C)COC(C)=O'], ['3-methylbutyl acetate', 'CC(C)CCOC(C)=O'],
    ['benzyl acetate', 'CC(=O)OCc1ccccc1'], ['methyl benzoate', 'COC(=O)c1ccccc1'], ['ethyl benzoate', 'CCOC(=O)c1ccccc1'], ['methyl 4-methylbenzoate', 'COC(=O)c1ccc(C)cc1'], ['diethyl propanedioate', 'CCOC(=O)CC(=O)OCC'],
    ['N-methylacetamide', 'CNC(C)=O'], ['N,N-dimethylformamide', 'CN(C)C=O'], ['propanamide', 'CCC(N)=O'], ['N-phenylacetamide', 'CC(=O)Nc1ccccc1'], ['acetic anhydride', 'CC(=O)OC(C)=O'], ['propanoyl chloride', 'CCC(=O)Cl'],
    ['propan-1-amine', 'CCCN'], ['N-ethylethanamine', 'CCNCC'], ['N,N-diethylethanamine', 'CCN(CC)CC'], ['aniline', 'Nc1ccccc1'], ['acetonitrile', 'CC#N'], ['propanenitrile', 'CCC#N'], ['prop-2-enenitrile', 'C=CC#N'], ['benzonitrile', 'N#Cc1ccccc1'],
    ['bromoethane', 'CCBr'], ['1-bromobutane', 'CCCCBr'], ['2-chloropropane', 'CC(C)Cl'], ['2-bromo-2-methylpropane', 'CC(C)(C)Br'], ['2-chloro-2-methylbutane', 'CCC(C)(C)Cl'], ['1,3-dichloropropane', 'ClCCCCl'],
    ['1-bromo-3-chloropropane', 'ClCCCBr'], ['1,2-dibromoethane', 'BrCCBr'], ['chlorobenzene', 'Clc1ccccc1'], ['1,2-dichlorobenzene', 'Clc1ccccc1Cl'], ['1,3-dichlorobenzene', 'Clc1cccc(Cl)c1'], ['1,4-dichlorobenzene', 'Clc1ccc(Cl)cc1'],
    ['1-chloro-4-methylbenzene', 'Cc1ccc(Cl)cc1'], ['nitrobenzene', '[O-][N+](=O)c1ccccc1'],
    ['methylbenzene', 'Cc1ccccc1'], ['ethylbenzene', 'CCc1ccccc1'], ['1,2-dimethylbenzene', 'Cc1ccccc1C'], ['1,3-dimethylbenzene', 'Cc1cccc(C)c1'], ['1,3,5-trimethylbenzene', 'Cc1cc(C)cc(C)c1'], ['1-ethyl-4-methylbenzene', 'CCc1ccc(C)cc1'],
    ['propan-2-ylbenzene', 'CC(C)c1ccccc1'], ['tert-butylbenzene', 'CC(C)(C)c1ccccc1'], ['ethenylbenzene', 'C=Cc1ccccc1'], ['ethynylbenzene', 'C#Cc1ccccc1'], ['naphthalene', 'c1ccc2ccccc2c1'], ['biphenyl', 'c1ccc(cc1)c1ccccc1'],
    ['diphenylmethane', 'C(c1ccccc1)c1ccccc1'],
    ['4-methoxybenzaldehyde', 'COc1ccc(C=O)cc1'], ['4-hydroxybenzaldehyde', 'O=Cc1ccc(O)cc1'], ['1-(4-methoxyphenyl)ethanone', 'COc1ccc(cc1)C(C)=O'], ['4-aminobenzoic acid', 'Nc1ccc(cc1)C(O)=O'], ['4-nitrophenol', '[O-][N+](=O)c1ccc(O)cc1'],
    ['4-aminophenol', 'Nc1ccc(O)cc1'], ['2-hydroxybenzoic acid (salicylic acid)', 'OC(=O)c1ccccc1O'], ['methyl 2-hydroxybenzoate', 'COC(=O)c1ccccc1O'], ['ethyl 4-aminobenzoate (benzocaine)', 'CCOC(=O)c1ccc(N)cc1'],
    ['ethyl 4-nitrobenzoate', 'CCOC(=O)c1ccc(cc1)[N+]([O-])=O'], ['vanillin', 'COc1cc(C=O)ccc1O'], ['eugenol', 'COc1cc(CC=C)ccc1O'], ['paracetamol', 'CC(=O)Nc1ccc(O)cc1'], ['aspirin', 'CC(=O)Oc1ccccc1C(=O)O'],
    ['lidocaine', 'CCN(CC)CC(=O)Nc1c(C)cccc1C'], ['dopamine', 'NCCc1ccc(O)c(O)c1'], ['citric acid', 'OC(=O)CC(O)(CC(=O)O)C(=O)O'],
  ];
  // Compounds drawn without stereochemistry that have chirality centers (for finding and counting the centers)
  const gFlatChiral = [['butan-2-ol', 'CCC(C)O'], ['2-chlorobutane', 'CCC(C)Cl'], ['3-methylhexane', 'CCC(C)CCC'], ['2-methylbutan-1-ol', 'CCC(C)CO'], ['pentan-2-ol', 'CCCC(C)O'], ['1-phenylethanol', 'CC(O)c1ccccc1'],
    ['alanine', 'NC(C)C(=O)O'], ['lactic acid', 'CC(O)C(=O)O'], ['serine', 'NC(CO)C(=O)O'], ['cysteine', 'NC(CS)C(=O)O'], ['phenylalanine', 'NC(Cc1ccccc1)C(=O)O'], ['tyrosine', 'NC(Cc1ccc(O)cc1)C(=O)O'],
    ['threonine', 'CC(O)C(N)C(=O)O'], ['isoleucine', 'CCC(C)C(N)C(=O)O'], ['malic acid', 'OC(CC(=O)O)C(=O)O'], ['tartaric acid', 'OC(C(O)C(=O)O)C(=O)O'], ['2,3-dibromobutane', 'CC(Br)C(Br)C'], ['2-bromo-3-chlorobutane', 'CC(Br)C(C)Cl'],
    ['ibuprofen', 'CC(C)Cc1ccc(cc1)C(C)C(=O)O'], ['adrenaline', 'CNCC(O)c1ccc(O)c(O)c1'], ['carvone', 'CC1=CCC(CC1=O)C(C)=C'], ['limonene', 'CC1=CCC(CC1)C(C)=C'], ['menthol', 'CC1CCC(C(C1)O)C(C)C'], ['3-methylcyclohexanone', 'CC1CCCC(=O)C1'],
    ['2-methylcyclohexanol', 'CC1CCCCC1O'], ['1,2-dimethylcyclohexane', 'CC1CCCCC1C'], ['glucose (the ring form)', 'OCC1OC(O)C(O)C(O)C1O'], ['ribose (the ring form)', 'OCC1OC(O)C(O)C1O'], ['nicotine', 'CN1CCCC1c1cccnc1'], ['proline', 'OC(=O)C1CCCN1'],
    ['glyceraldehyde', 'OCC(O)C=O'], ['erythrose', 'OCC(O)C(O)C=O'], ['citronellal', 'CC(CCC=C(C)C)CC=O'], ['linalool', 'CC(C)=CCCC(C)(O)C=C'], ['2-phenylpropanoic acid', 'CC(C(=O)O)c1ccccc1'], ['naproxen', 'COc1ccc2cc(ccc2c1)C(C)C(O)=O'],
    ['propranolol', 'CC(C)NCC(O)COc1cccc2ccccc12'], ['chloramphenicol', 'O=C(NC(CO)C(O)c1ccc(cc1)[N+]([O-])=O)C(Cl)Cl'], ['aspartame', 'COC(=O)C(Cc1ccccc1)NC(=O)C(N)CC(=O)O'], ['ephedrine', 'CC(NC)C(O)c1ccccc1']];
  // One stereoisomer of each, drawn with wedges (for assigning R and S): [name, SMILES]
  const gStereo = [['butan-2-ol', 'C[C@H](O)CC'], ['butan-2-ol', 'C[C@@H](O)CC'], ['2-chlorobutane', 'C[C@H](Cl)CC'], ['2-bromobutane', 'C[C@@H](Br)CC'], ['alanine', 'N[C@@H](C)C(=O)O'], ['alanine', 'N[C@H](C)C(=O)O'],
    ['lactic acid', 'C[C@H](O)C(=O)O'], ['lactic acid', 'C[C@@H](O)C(=O)O'], ['2-methylbutan-1-ol', 'CC[C@H](C)CO'], ['1-phenylethanol', 'C[C@H](O)c1ccccc1'], ['1-phenylethanamine', 'C[C@@H](N)c1ccccc1'],
    ['2-chloropropanoic acid', 'C[C@H](Cl)C(=O)O'], ['3-methylhexane', 'CC[C@H](C)CCC'], ['glyceraldehyde', 'OC[C@@H](O)C=O'], ['glyceraldehyde', 'OC[C@H](O)C=O'], ['butan-2-amine', 'C[C@H](N)CC'],
    ['ibuprofen', 'CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O'], ['carvone', 'CC1=CC[C@@H](CC1=O)C(C)=C'], ['limonene', 'CC1=CC[C@@H](CC1)C(C)=C'], ['serine', 'N[C@@H](CO)C(=O)O'], ['cysteine', 'N[C@@H](CS)C(=O)O'],
    ['phenylalanine', 'N[C@@H](Cc1ccccc1)C(=O)O'], ['3-methylcyclohexanone', 'C[C@H]1CCCC(=O)C1'], ['naproxen', 'COc1ccc2cc(ccc2c1)[C@H](C)C(O)=O'], ['adrenaline', 'CNC[C@H](O)c1ccc(O)c(O)c1'], ['pentan-2-ol', 'CCC[C@H](C)O'],
    ['hexan-3-ol', 'CC[C@H](O)CCC'], ['proline', 'OC(=O)[C@@H]1CCCN1'], ['nicotine', 'CN1CCC[C@H]1c1cccnc1'], ['citronellal', 'C[C@@H](CCC=C(C)C)CC=O'], ['methyl lactate', 'C[C@H](O)C(=O)OC'], ['3-hydroxybutanoic acid', 'C[C@@H](O)CC(=O)O'],
    ['2-phenylpropanoic acid', 'C[C@@H](C(=O)O)c1ccccc1'], ['propranolol', 'CC(C)NC[C@H](O)COc1cccc2ccccc12'], ['linalool', 'CC(C)=CCC[C@@](C)(O)C=C'],
    ['threonine', 'C[C@@H](O)[C@H](N)C(=O)O'], ['isoleucine', 'CC[C@H](C)[C@H](N)C(=O)O'], ['tartaric acid', 'O[C@H]([C@@H](O)C(=O)O)C(=O)O'], ['tartaric acid', 'O[C@@H]([C@@H](O)C(=O)O)C(=O)O'], ['2,3-dibromobutane', 'C[C@H](Br)[C@H](Br)C'],
    ['2,3-dibromobutane', 'C[C@H](Br)[C@@H](Br)C'], ['menthol', 'C[C@@H]1CC[C@H]([C@@H](C1)O)C(C)C'], ['ephedrine', 'C[C@H](NC)[C@H](O)c1ccccc1'], ['glucose (the ring form)', 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O'],
    ['ribose (the ring form)', 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H]1O'], ['1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@H]1C'], ['1,2-dimethylcyclohexane', 'C[C@H]1CCCC[C@@H]1C'], ['2-methylcyclohexanol', 'C[C@H]1CCCC[C@@H]1O'],
    ['2-chloro-3-methylpentane', 'CC[C@H](C)[C@H](C)Cl'], ['4-hydroxyproline', 'O[C@H]1CN[C@@H](C1)C(=O)O'], ['chloramphenicol', 'O=C(N[C@H](CO)[C@H](O)c1ccc(cc1)[N+]([O-])=O)C(Cl)Cl'],
    ['1,3-dimethylcyclopentane', 'C[C@H]1CC[C@@H](C)C1'], ['2-bromo-3-chlorobutane', 'C[C@H](Br)[C@@H](C)Cl'], ['erythrose', 'OC[C@@H](O)[C@@H](O)C=O'], ['aspartame', 'COC(=O)[C@H](Cc1ccccc1)NC(=O)[C@@H](N)CC(=O)O'],
    ['ascorbic acid (vitamin C)', 'OC[C@H](O)[C@H]1OC(=O)C(O)=C1O'], ['penicillin G', 'CC1(C)S[C@@H]2[C@H](NC(=O)Cc3ccccc3)C(=O)N2[C@H]1C(=O)O']];
  // Alkenes, some of which can exist as E and Z isomers: [name, SMILES]
  const gAlkenes = [['but-2-ene', 'C/C=C/C'], ['pent-2-ene', 'CC/C=C/C'], ['hex-3-ene', 'CC/C=C/CC'], ['hexa-2,4-diene', 'C/C=C/C=C/C'], ['penta-1,3-diene', 'C=C/C=C/C'], ['4-methylpent-2-ene', 'C/C=C/C(C)C'],
    ['3-methylpent-2-ene', 'CC/C(C)=C/C'], ['1-chloroprop-1-ene', 'C/C=C/Cl'], ['1,2-dichloroethene', 'Cl/C=C/Cl'], ['but-2-enoic acid', 'C/C=C/C(=O)O'], ['3-phenylprop-2-enal (cinnamaldehyde)', 'O=C/C=C/c1ccccc1'],
    ['1,2-diphenylethene', 'c1ccccc1/C=C/c1ccccc1'], ['octa-1,5-diene', 'C=CCC/C=C/CC'], ['2-methylhexa-2,4-diene', 'CC(C)=C/C=C/C'], ['geraniol', 'CC(C)=CCC/C(C)=C/CO'], ['hept-2-ene', 'CCCC/C=C/C'],
    ['hexa-1,4-diene', 'C=CC/C=C/C'], ['pent-3-en-2-one', 'C/C=C/C(C)=O']];
  // Compounds with three or more functional groups, for picking one group out
  const gGroupMols = ['aspirin', 'paracetamol', 'vanillin', 'eugenol', '2-hydroxybenzoic acid (salicylic acid)', 'methyl 2-hydroxybenzoate', 'ethyl 4-aminobenzoate (benzocaine)', '4-aminobenzoic acid', 'lidocaine', 'dopamine',
    'citric acid', '4-hydroxybenzaldehyde', '1-(4-methoxyphenyl)ethanone', '4-methoxybenzaldehyde', '4-nitrophenol', '4-aminophenol', 'ethyl 4-nitrobenzoate'];
  const gGroupMore = [['serine', 'NC(CO)C(=O)O'], ['cysteine', 'NC(CS)C(=O)O'], ['adrenaline', 'CNCC(O)c1ccc(O)c(O)c1'], ['phenylalanine', 'NC(Cc1ccccc1)C(=O)O'], ['threonine', 'CC(O)C(N)C(=O)O'], ['tyrosine', 'NC(Cc1ccc(O)cc1)C(=O)O'],
    ['malic acid', 'OC(CC(=O)O)C(=O)O'], ['3-phenylprop-2-enal (cinnamaldehyde)', 'O=C/C=C/c1ccccc1'], ['glyceraldehyde', 'OCC(O)C=O']];
  // how a group is asked for and what defines it: [one, several, name as a choice, definition]
  const gGroupText = {
    ester: ['the ester group', 'every ester group', 'ester', 'An ester is a carbonyl carbon bonded to an oxygen that carries a carbon group: $\\text{C(=O)–O–C}$.'],
    amide: ['the amide group', 'every amide group', 'amide', 'An amide is a carbonyl carbon bonded directly to nitrogen: $\\text{C(=O)–N}$.'],
    'carboxylic acid': ['the carboxylic acid group', 'every carboxylic acid group', 'carboxylic acid', 'A carboxylic acid is a carbonyl carbon bonded to an OH group: $\\text{C(=O)–OH}$.'],
    amine: ['the amine group', 'every amine group', 'amine', 'An amine is a nitrogen bonded to carbon and hydrogen only, with no carbonyl group on the carbon next to it.'],
    alcohol: ['the alcohol OH group', 'every alcohol OH group', 'alcohol', 'An alcohol is an OH group on an $sp^3$ carbon.'],
    phenol: ['the phenol OH group', 'every phenol OH group', 'phenol', 'A phenol is an OH group bonded directly to an aromatic ring.'],
    ketone: ['the ketone group', 'every ketone group', 'ketone', 'A ketone is a carbonyl group with carbon on both sides: $\\text{C–C(=O)–C}$.'],
    aldehyde: ['the aldehyde group', 'every aldehyde group', 'aldehyde', 'An aldehyde is a carbonyl group whose carbon carries a hydrogen: $\\text{C(=O)H}$.'],
    ether: ['the ether oxygen', 'every ether oxygen', 'ether', 'An ether is an oxygen between two carbons, neither of them a carbonyl carbon: $\\text{C–O–C}$.'],
    alkene: ['the carbon-carbon double bond', 'every carbon-carbon double bond that is not part of an aromatic ring', 'alkene', 'An alkene is a carbon-carbon double bond that is not part of an aromatic ring.'],
    alkyne: ['the carbon-carbon triple bond', 'every carbon-carbon triple bond', 'alkyne', 'An alkyne is a carbon-carbon triple bond.'],
    nitro: ['the nitro group', 'every nitro group', 'nitro group', 'A nitro group is a nitrogen bonded to two oxygens and to carbon: $\\text{–NO}_2$.'],
    nitrile: ['the nitrile group', 'every nitrile group', 'nitrile', 'A nitrile is a carbon-nitrogen triple bond: $\\text{C≡N}$.'],
    thiol: ['the thiol group', 'every thiol group', 'thiol', 'A thiol is an SH group on carbon.'],
    arene: ['the aromatic ring', 'every aromatic ring', 'arene (aromatic ring)', 'An arene is a benzene-type ring.'],
    'alkyl halide': ['the halogen of the alkyl halide', 'every halogen atom', 'alkyl halide', 'An alkyl halide is a halogen on an $sp^3$ carbon.'],
    anhydride: ['the anhydride group', 'every anhydride group', 'acid anhydride', 'An anhydride is two carbonyl carbons joined through one oxygen: $\\text{C(=O)–O–C(=O)}$.'],
    'acyl halide': ['the acyl halide group', 'every acyl halide group', 'acyl halide', 'An acyl halide is a carbonyl carbon bonded to a halogen: $\\text{C(=O)–Cl}$.'],
  };
  const gHyb = { sp3: '$sp^3$-hybridized', sp2: '$sp^2$-hybridized', sp: '$sp$-hybridized' };
  const gHybRule = 'A carbon with four single bonds is $sp^3$; a carbon with one double bond is $sp^2$; a carbon with a triple bond, or with two double bonds, is $sp$.';
  const gFind = function (name) { const x = gMols.filter(function (q) { return q[0] === name; })[0]; if (!x) throw new Error('no compound ' + name); return x; };
  const gCount = function (n, one, many) { return n === 1 ? 'is one ' + one : 'are ' + n + ' ' + many; };
  const gJoin = function (xs) { return xs.join('; '); };
  // "There are 3 such carbons: ..." with the atoms named in words when that is short enough to help
  const gThere = function (n, one, many, list) { return 'There ' + gCount(n, one, many) + (list.length && list.length <= 3 ? ': ' + gJoin(list) + '.' : '.'); };
  // the functional groups of a compound as a list: "two carboxylic acid groups, alcohol"
  const gGroupList = function (F) {
    const seen = [];
    F.groups.forEach(function (g) { if (seen.indexOf(g) < 0) seen.push(g); });
    return gList(seen.map(function (g) { const k = F.groups.filter(function (x) { return x === g; }).length; return (gGroupText[g] ? gGroupText[g][2] : g) + (k > 1 ? ' (' + k + ')' : ''); }));
  };

  // a molecular formula in Hill order from element counts
  const gHill = function (cnt) {
    let s = 'C' + (cnt.C > 1 ? cnt.C : '') + (cnt.H ? 'H' + (cnt.H > 1 ? cnt.H : '') : '');
    ['Br', 'Cl', 'F', 'N', 'O', 'S'].forEach(function (e) { if (cnt[e]) s += e + (cnt[e] > 1 ? cnt[e] : ''); });
    return s;
  };
  // degrees of unsaturation from a molecular formula
  const gDoU = function (r, kind, hard) {
    const c = r.int(3, hard ? 14 : 9), o = r.int(0, hard ? 4 : 2), n = r.pick(hard ? [0, 0, 1, 2, 3] : [0, 0, 0, 1]), x = r.pick(hard ? [0, 0, 1, 2] : [0, 0, 0, 1]), hal = r.pick(['Cl', 'Br', 'F']);
    const d = r.int(0, hard ? 8 : 5), h = 2 * c + 2 + n - x - 2 * d;
    if (h < Math.max(2, Math.ceil(c / 2))) again();
    const cnt = { C: c, H: h, N: n, O: o };
    cnt[hal] = x;
    const f = gHill(cnt);
    return num({ prompt: 'How many degrees of unsaturation (rings plus pi bonds) does a compound of formula ' + tex(tf(f)) + ' have?',
      answer: d, hints: ['For ' + tex('\\text{C}_c\\text{H}_h\\text{N}_n\\text{O}_o\\text{X}_x') + ', the count is ' + tex('(2c + 2 + n - h - x)/2') + ', where X is a halogen.',
        'Oxygen does not change the count. A halogen counts like a hydrogen. Each nitrogen raises by one the number of hydrogens a saturated compound would have.'],
      why: tex('\\dfrac{2(' + c + ') + 2 + ' + n + ' - ' + h + ' - ' + x + '}{2} = \\dfrac{' + (2 * c + 2 + n - h - x) + '}{2} = ' + d) + '.' + (o ? ' The oxygen atoms do not enter the count.' : '') +
        (d === 0 ? ' The compound is saturated and has no rings.' : d >= 4 ? ' A count of four or more often means a benzene ring, which takes four by itself.' : ''),
      meta: { kind: kind, py: "chem.unsaturation('" + f + "')" } });
  };

  // a compound from a library, drawn again when the lesson already uses it in its own examples, records or questions
  // (gFree, in part_7_used.js, written by scripts/gen_used.js from the lessons as they stand)
  const gKeep = function (lesson, mol) { if (typeof gFree !== 'undefined' && !gFree(lesson, mol)) again(); return mol; };
  const gPick = function (r, lesson, list) { return gKeep(lesson, r.pick(list)); };

  // C14-01 structure, bonding and hybridization
  G['C14-01'] = function (r) {
    const kind = r.pick(['sp2 carbons', 'sp2 carbons', 'sp3 carbons', 'sp3 carbons', 'sp carbons', 'sp carbons', 'sp carbons', 'count', 'count', 'unsaturation']);
    if (kind === 'unsaturation') return gDoU(r, kind, false);
    const mol = gPick(r, 'C14-01', gMols), F = facts(mol[1]), hy = kind === 'count' ? r.pick(['sp3', 'sp2', 'sp']) : kind.split(' ')[0], n = F.n(hy + '-carbons');
    // a compound worth asking about has carbons of more than one kind, and is small
    if (n === null || F.carbons > 9 || [F.n('sp3-carbons'), F.n('sp2-carbons'), F.n('sp-carbons')].filter(function (v) { return v > 0; }).length < 2) again();
    const list = atomList(mol[1], hy + '-carbons');
    if (kind === 'count') {
      if (n === 0 && r.int(0, 2) > 0) again();
      return num({ prompt: 'How many ' + gHyb[hy] + ' carbon atoms does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
        answer: n, hints: ['Look at the bonds on each carbon in turn.', gHybRule],
        why: (n === 0 ? 'None of its carbons is ' + gHyb[hy] + '. ' : gThere(n, 'such carbon', 'such carbons', list) + ' ') + gHybRule,
        meta: { kind: kind + ' ' + hy, py: "struct('" + mol[1] + "').count('" + hy + "-carbons')" } });
    }
    return molq({ smiles: mol[1], name: mol[0], what: hy + '-carbons', most: 0.6, prompt: 'Click every ' + gHyb[hy] + ' carbon atom in ' + mol[0] + '.',
      hints: ['Look at the bonds on each carbon in turn.', gHybRule], why: gThere(n, 'such carbon', 'such carbons', list) + ' ' + gHybRule, meta: { kind: kind } });
  };

  // C14-02 functional groups and nomenclature
  G['C14-02'] = function (r) {
    const kind = r.pick(['click a group', 'click a group', 'name the group']);
    if (kind === 'click a group') {
      const mol = gKeep('C14-02', r.int(0, 2) > 0 ? gFind(r.pick(gGroupMols)) : r.pick(gGroupMore)), F = facts(mol[1]);
      const types = F.groups.filter(function (t, i) { return gGroupText[t] && F.groups.indexOf(t) === i; });
      if (!types.length) again();
      const t = r.pick(types), k = F.groups.filter(function (g) { return g === t; }).length, G0 = gGroupText[t];
      return molq({ smiles: mol[1], name: mol[0], what: 'group:' + t, prompt: 'Click ' + (k > 1 ? G0[1] : G0[0]) + ' in ' + mol[0] + '.',
        hints: ['Find every atom that is not carbon or hydrogen, and every multiple bond: each functional group is built around one of them.', G0[3]],
        why: G0[3] + ' ' + gCap(mol[0]) + ' has ' + (k > 1 ? k + ' of them' : 'one') + '. Its functional groups are: ' + gGroupList(F) + '.',
        meta: { kind: kind + ': ' + t } });
    }
    const mol = gPick(r, 'C14-02', gMols), F = facts(mol[1]), own = F.groups.filter(function (t, i) { return gGroupText[t] && F.groups.indexOf(t) === i; });
    if (!own.length || own.length > 2 || F.groups.some(function (t) { return !gGroupText[t]; })) again();
    const t = r.pick(own), clash = { alcohol: 'phenol', phenol: 'alcohol' };
    const others = Object.keys(gGroupText).filter(function (g) { return F.groups.indexOf(g) < 0 && g !== clash[t] && g !== 'arene' && g !== 'anhydride' && g !== 'acyl halide'; });
    const wrong = r.shuffle(others).slice(0, 3);
    return mc(r, { prompt: 'Which functional group does this compound contain? ' + draw(mol[1], 'a compound to classify'),
      right: gCap(gGroupText[t][2]), wrong: wrong.map(function (g) { return gCap(gGroupText[g][2]); }),
      hints: ['Find every atom that is not carbon or hydrogen, and every multiple bond.', 'Check what each of those atoms is bonded to: the neighbors decide the name of the group.'],
      why: gGroupText[t][3] + ' The compound is ' + mol[0] + '.' + (own.length > 1 ? ' It also contains ' + gGroupText[own.filter(function (g) { return g !== t; })[0]][0].replace(/^the /, 'an ').replace(/^an ([^aeio])/, 'a $1') + '.' : ''),
      meta: { kind: kind } });
  };

  const gWords = function (E, m, i) { return 'the ' + E.atomWords(m, i).replace(/^(\w+), bonded to/, '$1 bonded to').replace(/; /g, ', with '); };
  // the chirality centers of a drawn stereoisomer: [{ desc: 'R' or 'S', ranked: [the four groups in words, highest priority first] }]
  const gCenters = function (smiles) {
    const E = MOL(), m = E.parse(smiles);
    E.layout(m, {});
    const ds = E.descriptors(m).atoms, out = [];
    Object.keys(ds).forEach(function (i) {
      const a = m.atoms[+i], pr = E.rank(m, +i, a.slots.map(function (s) { return s === 'H' ? 'H' : s; }));
      if (!pr || (ds[i] !== 'R' && ds[i] !== 'S')) return;
      out.push({ desc: ds[i], at: gWords(E, m, +i), ranked: pr.map(function (j) { return j === 'H' ? 'the hydrogen' : gWords(E, m, j); }) });
    });
    return out;
  };
  const gCipHints = ['Rank the four groups on the center by atomic number at the first point of difference along each branch.',
    'Look from the side opposite the lowest-priority group and trace priorities 1 to 2 to 3: clockwise is R, counterclockwise is S.', 'A wedge comes toward you and a hashed bond goes away from you.'];
  const gCenterRule = 'A chirality center is a carbon with four different groups on it. A carbon with two identical groups, or one in a double bond, cannot be one.';
  const gStereoName = function (mol, n) { return mol[0] + (n > 1 ? ' (one stereoisomer)' : ' (one enantiomer)'); };

  // C14-05 stereochemistry
  G['C14-05'] = function (r) {
    const kind = r.pick(['chirality centers', 'count centers', 'R or S', 'R or S', 'most stereoisomers', 'enantiomeric excess', 'specific rotation']);
    if (kind === 'chirality centers' || kind === 'count centers') {
      const zero = kind === 'count centers' && r.int(0, 3) === 0, mol = zero ? gPick(r, 'C14-05', gMols) : gPick(r, 'C14-05', gFlatChiral), F = facts(mol[1]), n = F.n('chirality-centers');
      if (n === null || F.carbons > 11 || n > 3 || (zero ? n !== 0 || F.carbons < 4 : n < 1)) again();
      const list = atomList(mol[1], 'chirality-centers');
      if (kind === 'count centers') {
        return num({ prompt: 'How many chirality centers does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
          answer: n, hints: ['Check each $sp^3$ carbon: does it carry four different groups?', 'Two branches are different if they differ anywhere along their length, not only at the first atom.'],
          why: (n === 0 ? gCap(mol[0]) + ' has none: every $sp^3$ carbon in it carries at least two identical groups. ' : gThere(n, 'chirality center', 'chirality centers', list) + ' ') + gCenterRule,
          meta: { kind: kind, py: "struct('" + mol[1] + "').count('chirality-centers')" } });
      }
      return molq({ smiles: mol[1], name: mol[0], what: 'chirality-centers', prompt: 'Click ' + (n > 1 ? 'every chirality center' : 'the chirality center') + ' in ' + mol[0] + '.',
        hints: ['Check each $sp^3$ carbon: does it carry four different groups?', 'Two branches are different if they differ anywhere along their length, not only at the first atom.'],
        why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule, meta: { kind: kind } });
    }
    if (kind === 'R or S') {
      const mol = gPick(r, 'C14-05', gStereo), cs = gCenters(mol[1]);
      if (cs.length !== 1 || facts(mol[1]).carbons > 13) again();
      const c = cs[0];
      return mc(r, { prompt: 'What is the configuration of the chirality center in this molecule? ' + draw(mol[1], gStereoName(mol, 1)),
        right: c.desc, wrong: ['R', 'S', 'E', 'Z'].filter(function (x) { return x !== c.desc; }), hints: gCipHints,
        why: 'From highest to lowest priority, the groups on the center are: ' + gJoin(c.ranked) + '. With the lowest-priority group pointing away, the other three run ' + (c.desc === 'R' ? 'clockwise' : 'counterclockwise') + ', so the center is ' + c.desc +
          '. E and Z describe double bonds, not chirality centers.',
        meta: { kind: kind, desc: c.desc } });
    }
    if (kind === 'most stereoisomers') {
      const n = r.int(1, 7);
      return num({ prompt: 'A compound has ' + n + ' chirality center' + (n > 1 ? 's' : '') + ' and no symmetry that would make any of its stereoisomers identical. What is the maximum number of stereoisomers?',
        answer: Math.pow(2, n), hints: ['Each chirality center can be R or S, independently of the others.', 'With $n$ centers the maximum is $2^n$.'],
        why: 'Each center can be R or S, so the maximum is ' + tex('2^{' + n + '} = ' + Math.pow(2, n)) + '. A compound with a meso form has fewer.',
        meta: { kind: kind, py: '2 ** ' + n } });
    }
    if (kind === 'enantiomeric excess') {
      const pure = r.pick([1, -1]) * r.int(10, 150), ee = r.int(5, 95), obs = roundTo(pure * ee / 100, 1), ans = 100 * obs / pure;
      return num({ prompt: 'A sample of a chiral compound has a specific rotation of ' + tex(gSigned(obs, 1) + '^\\circ') + '. The pure enantiomer of the same sign has ' + tex('[\\alpha] = ' + gSigned(pure, 0) + '^\\circ') +
          '. Find the enantiomeric excess, in percent. Give your answer to one decimal place.',
        answer: ans, dp: 1, unit: '%', hints: ['Enantiomeric excess is the observed specific rotation divided by that of the pure enantiomer, times 100.'],
        why: tex('\\text{ee} = \\dfrac{' + fx(Math.abs(obs), 1) + '}{' + Math.abs(pure) + '} \\times 100 = ' + fx(ans, 1) + '\\%') + '. The sample holds ' + fx(50 + ans / 2, 1) + '% of the major enantiomer and ' + fx(50 - ans / 2, 1) + '% of the minor one.',
        meta: { kind: kind, py: '100 * ' + obs + ' / ' + pure } });
    }
    const conc = r.pick([0.050, 0.10, 0.20, 0.25, 0.50]), len = r.pick([0.50, 1.0, 2.0]), a = r.pick([1, -1]) * r.int(5, 250) / 10, sr = a / (len * conc);
    return num({ prompt: 'A solution of a chiral compound at ' + tex(tsg(conc, 2) + '\\ \\text{g/mL}') + ' in a ' + tex(tsg(len, 2) + '\\ \\text{dm}') + ' tube rotates plane-polarized light by ' + tex(gSigned(a, 1) + '^\\circ') +
        '. Find the specific rotation ' + tex('[\\alpha]') + ' in degrees, with its sign.' + gSF3,
      answer: sr, sf: 3, hints: ['$[\\alpha] = \\dfrac{\\alpha}{l \\times c}$, with the path length $l$ in dm and the concentration $c$ in g/mL.', 'The specific rotation has the same sign as the observed rotation.'],
      why: tex('[\\alpha] = \\dfrac{' + gSigned(a, 1) + '}{' + tsg(len, 2) + ' \\times ' + tsg(conc, 2) + '} = ' + (sr < 0 ? '-' : '+') + tsg(Math.abs(sr), 3) + '^\\circ') + '.',
      meta: { kind: kind, py: a + ' / (' + len + ' * ' + conc + ')' } });
  };

  // U8-03 stereochemistry: chirality, topicity, prochirality and descriptors
  G['U8-03'] = function (r) {
    const kind = r.pick(['chirality centers', 'chirality centers', 'chirality centers', 'R centers', 'R centers', 'R centers', 'S centers', 'S centers', 'S centers', 'E/Z bonds', 'count centers', 'count centers']);
    if (kind === 'E/Z bonds') {
      const mol = gPick(r, 'U8-03', gAlkenes), plain = mol[1].replace(/[\/\\]/g, ''), n = facts(plain).n('ez-bonds');
      if (!n) again();
      return molq({ smiles: plain, name: mol[0], what: 'ez-bonds', prompt: 'Click every double bond in ' + mol[0] + ' that can exist as separate E and Z isomers.',
        hints: ['A double bond gives E and Z isomers only when each of its two carbons carries two different groups.', 'A carbon with two hydrogens, or two identical groups, rules the bond out.'],
        why: 'A double bond gives E and Z isomers only when each of its two carbons carries two different groups. Here ' + (n === 1 ? 'one double bond passes' : n + ' double bonds pass') + ' that test.', meta: { kind: kind } });
    }
    if (kind === 'chirality centers' || kind === 'count centers') {
      const mol = gPick(r, 'U8-03', gFlatChiral), F = facts(mol[1]), n = F.n('chirality-centers');
      if (!n || n < 2) again();
      const list = atomList(mol[1], 'chirality-centers');
      if (kind === 'count centers') {
        return num({ prompt: 'How many chirality centers does ' + mol[0] + ' have? ' + draw(mol[1], mol[0]),
          answer: n, hints: ['Check each $sp^3$ atom: does it carry four different groups?', 'In a ring, compare the two paths around the ring from the atom: if they differ, they count as different groups.'],
          why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule + ' With ' + n + ' centers there can be at most ' + tex('2^{' + n + '} = ' + Math.pow(2, n)) + ' stereoisomers.',
          meta: { kind: kind, py: "struct('" + mol[1] + "').count('chirality-centers')" } });
      }
      return molq({ smiles: mol[1], name: mol[0], what: 'chirality-centers', prompt: 'Click every chirality center in ' + mol[0] + '.',
        hints: ['Check each $sp^3$ atom: does it carry four different groups?', 'In a ring, compare the two paths around the ring from the atom: if they differ, they count as different groups.'],
        why: gThere(n, 'chirality center', 'chirality centers', list) + ' ' + gCenterRule, meta: { kind: kind } });
    }
    const want = kind === 'R centers' ? 'R' : 'S', mol = gPick(r, 'U8-03', gStereo), cs = gCenters(mol[1]), hit = cs.filter(function (c) { return c.desc === want; });
    if (cs.length < 2 || !hit.length || cs.length !== facts(mol[1]).n('chirality-centers')) again();
    return molq({ smiles: mol[1], name: gStereoName(mol, cs.length), what: want.toLowerCase() + '-centers', all: true,
      prompt: 'This stereoisomer of ' + mol[0] + ' has ' + cs.length + ' chirality centers. Click every one that has the ' + want + ' configuration.', hints: gCipHints,
      why: 'Of the ' + cs.length + ' centers, ' + hit.length + (hit.length === 1 ? ' is ' : ' are ') + want + ' and ' + (cs.length - hit.length) + (cs.length - hit.length === 1 ? ' is ' : ' are ') + (want === 'R' ? 'S' : 'R') +
        '. At each center, rank the four groups by atomic number at the first point of difference, look with the lowest-priority group pointing away from you, and read priorities 1 to 2 to 3: clockwise is R and counterclockwise is S.' +
        (cs.length === 2 && cs[0].at !== cs[1].at ? ' ' + cs.map(function (c) { return gCap(c.at) + ' is ' + c.desc + '.'; }).join(' ') : ''),
      meta: { kind: kind } });
  };

  // proton splitting patterns: [the protons, their neighbors, the number of lines]
  const gSplit = [['the $\\text{CH}_3$ protons of an ethyl group, $\\text{CH}_3\\text{CH}_2\\text{–O–}$', 'two equivalent protons on the next carbon', 3], ['the $\\text{CH}_2$ protons of an ethyl group, $\\text{CH}_3\\text{CH}_2\\text{–O–}$', 'three equivalent protons on the next carbon', 4],
    ['the CH proton of an isopropyl group, $(\\text{CH}_3)_2\\text{CH–O–}$', 'six equivalent protons on the two neighboring carbons', 7], ['the $\\text{CH}_3$ protons of an isopropyl group, $(\\text{CH}_3)_2\\text{CH–O–}$', 'one proton on the next carbon', 2],
    ['the $\\text{CH}_3$ protons of a methyl ketone, $\\text{CH}_3\\text{C(=O)–}$', 'no protons on the next carbon', 1], ['the nine protons of a tert-butyl group, $(\\text{CH}_3)_3\\text{C–}$', 'no protons on the next carbon', 1],
    ['the $\\text{OCH}_3$ protons of a methyl ester, $\\text{–C(=O)OCH}_3$', 'no protons on the next atom', 1], ['the CH proton of $\\text{CH}_3\\text{CHCl}_2$', 'three equivalent protons on the next carbon', 4],
    ['the $\\text{CH}_3$ protons of $\\text{CH}_3\\text{CHCl}_2$', 'one proton on the next carbon', 2], ['the $\\text{CH}_2$ protons of $\\text{ClCH}_2\\text{CHCl}_2$', 'one proton on the next carbon', 2],
    ['the CH proton of $\\text{ClCH}_2\\text{CHCl}_2$', 'two equivalent protons on the next carbon', 3], ['the CH proton of 2-bromopropane, $\\text{CH}_3\\text{CHBrCH}_3$', 'six equivalent protons on the two neighboring carbons', 7],
    ['the central $\\text{CH}_2$ protons of 1,3-dichloropropane, $\\text{ClCH}_2\\text{CH}_2\\text{CH}_2\\text{Cl}$', 'four equivalent protons on the two neighboring carbons', 5], ['the $\\text{CH}_3$ protons of methylbenzene, $\\text{C}_6\\text{H}_5\\text{CH}_3$', 'no protons on the next carbon', 1]];
  const gNoCarbonNMR = ['N,N-dimethylformamide'];      // slow rotation about the amide bond makes its two methyl groups different

  // the carbon-13 signals of a compound in words, for a solution
  const gSignals = function (F) {
    const p = [];
    if (F.ch3) p.push(F.ch3 + ' from $\\text{CH}_3$ carbons');
    if (F.ch2) p.push(F.ch2 + ' from $\\text{CH}_2$ carbons');
    if (F.ch) p.push(F.ch + ' from CH carbons');
    if (F.c) p.push(F.c + ' from carbons with no hydrogens');
    return gList(p);
  };

  // C15-01 NMR spectroscopy
  G['C15-01'] = function (r) {
    const kind = r.pick(['carbon signals', 'carbon signals', 'chemical shift', 'frequency', 'lines', 'unsaturation']);
    if (kind === 'unsaturation') return gDoU(r, kind, false);
    if (kind === 'carbon signals') {
      const mol = gPick(r, 'C15-01', gMols), F = facts(mol[1]);
      // only compounds whose count is the same by any textbook's rule: no two carbons of the same constitution in different surroundings
      // (the two CH3 on C2 of 2-methylbut-2-ene), which the reused lesson does not teach
      if (F.unsure || !F.plain || F.n('chirality-centers') !== 0 || gNoCarbonNMR.indexOf(mol[0]) >= 0 || F.carbons < 3 || F.carbons > 10) again();
      return num({ prompt: 'How many signals does the carbon-13 NMR spectrum of ' + mol[0] + ' show? ' + draw(mol[1], mol[0]),
        answer: F.differentCarbons, hints: ['Each different kind of carbon gives one signal.', 'Carbons that a symmetry operation of the molecule swaps are the same kind and share a signal.'],
        why: gCap(mol[0]) + ' has ' + F.carbons + ' carbons in ' + F.differentCarbons + ' different environments' + (F.differentCarbons < F.carbons ? ', because symmetry makes some of them equivalent' : ', with no two equivalent') + ': ' + gSignals(F) + '.',
        meta: { kind: kind, py: "struct('" + mol[1] + "').different_carbons" } });
    }
    if (kind === 'chemical shift' || kind === 'frequency') {
      const mhz = r.pick([60, 90, 200, 300, 400, 500, 600]), hz = Math.round(r.int(50, 1000) / 100 * mhz), ppm = hz / mhz;
      if (kind === 'chemical shift') {
        return num({ prompt: 'On a ' + mhz + ' MHz spectrometer a proton resonates ' + hz + ' Hz downfield from TMS. What is its chemical shift in ppm?' + gDP2,
          answer: ppm, dp: 2, unit: 'ppm', hints: ['Chemical shift in ppm is the shift in Hz divided by the spectrometer frequency in MHz.'],
          why: tex('\\delta = \\dfrac{' + hz + '\\ \\text{Hz}}{' + mhz + '\\ \\text{MHz}} = ' + fx(ppm, 2)) + ' ppm.',
          meta: { kind: kind, py: 'chem.nmr_ppm(' + hz + ', ' + mhz + ')' } });
      }
      const d = roundTo(ppm, 2), mhz2 = r.pick([60, 90, 200, 300, 400, 500, 600].filter(function (x) { return x !== mhz; }));
      return num({ prompt: 'A proton has a chemical shift of ' + tex('\\delta\\ ' + fx(d, 2)) + '. How far from TMS, in Hz, does it resonate on a ' + mhz2 + ' MHz spectrometer?' + gSF3,
        answer: d * mhz2, sf: 3, unit: 'Hz', hints: ['The shift in Hz is the chemical shift in ppm times the spectrometer frequency in MHz.', 'The chemical shift in ppm does not depend on the spectrometer; the shift in Hz does.'],
        why: tex(fx(d, 2) + '\\ \\text{ppm} \\times ' + mhz2 + '\\ \\text{MHz} = ' + tsg(d * mhz2, 3)) + ' Hz.',
        meta: { kind: kind, py: 'chem.nmr_hz(' + d + ', ' + mhz2 + ')' } });
    }
    const sp = r.pick(gSplit);
    return num({ prompt: 'In a proton NMR spectrum, how many lines does the signal of ' + sp[0] + ' show? Take neighboring protons three bonds away as the only ones that split it.',
      answer: sp[2], hints: ['Count the equivalent protons on the neighboring carbons.', 'With $n$ equivalent neighbors the signal has $n + 1$ lines.'],
      why: 'These protons have ' + sp[1] + ', so the signal has ' + tex((sp[2] - 1) + ' + 1 = ' + sp[2]) + ' line' + (sp[2] > 1 ? 's' : '') + (sp[2] === 1 ? ': a singlet.' : '.'),
      meta: { kind: kind, py: (sp[2] - 1) + ' + 1' } });
  };

  // descriptions that add up to a number of degrees of unsaturation: [text, count, elements it needs, carbons it needs]
  const gDoUParts = [['no rings and no multiple bonds', 0, '', 1], ['one ring and no multiple bonds', 1, '', 3], ['one C=C double bond and no rings', 1, '', 2], ['one C=O double bond and no rings', 1, 'O', 1],
    ['one ring and one C=O double bond', 2, 'O', 4], ['one C≡C triple bond and no rings', 2, '', 2], ['two C=O double bonds and no rings', 2, 'OO', 2], ['one C≡N triple bond and no rings', 2, 'N', 2],
    ['two rings and one C=C double bond', 3, '', 5], ['one C≡N triple bond and one ring', 3, 'N', 4], ['three rings and no multiple bonds', 3, '', 6], ['a benzene ring and nothing else unsaturated', 4, '', 6],
    ['a benzene ring and one C=O double bond', 5, 'O', 7], ['a benzene ring and one other ring', 5, '', 9], ['a benzene ring and one C≡N triple bond', 6, 'N', 7], ['a benzene ring and two C=O double bonds', 6, 'OO', 8],
    ['a naphthalene ring system (two fused benzene rings)', 7, '', 10]];
  const gCompoundsU7 = function () { return gMols.filter(function (x) { const F = facts(x[1]); return F.carbons >= 3 && F.carbons <= 12; }); };

  // U7-01 the strategy of structure determination: formulas, hydrogen deficiency and the nitrogen rule
  G['U7-01'] = function (r) {
    const kind = r.pick(['from a formula', 'from a formula', 'from a structure', 'what it could be', 'nitrogen rule']);
    if (kind === 'from a formula') return gDoU(r, kind, true);
    if (kind === 'from a structure') {
      const mol = gPick(r, 'U7-01', gCompoundsU7()), F = facts(mol[1]);
      return num({ prompt: 'How many degrees of unsaturation does ' + mol[0] + ' have? Count them from the structure. ' + draw(mol[1], mol[0]),
        answer: F.unsaturation, hints: ['Each ring counts one. Each double bond counts one, and each triple bond two.', 'A benzene ring counts four: one ring and three double bonds.'],
        why: 'Counting rings and pi bonds in the structure gives ' + F.unsaturation + '. The formula, ' + tex(tf(F.formula)) + ', gives the same number.',
        meta: { kind: kind, py: "chem.unsaturation('" + F.formula + "')" } });
    }
    if (kind === 'what it could be') {
      const right = r.pick(gDoUParts), d = right[1], c = right[3] + r.int(0, 4), o = (right[2].match(/O/g) || []).length + r.int(0, 1), n = (right[2].match(/N/g) || []).length, h = 2 * c + 2 + n - 2 * d;
      if (h < 2) again();
      const wrong = r.shuffle(gDoUParts.filter(function (p) { return p[1] !== d; })).slice(0, 3);
      const f = gHill({ C: c, H: h, N: n, O: o });
      return mc(r, { prompt: 'A compound has the formula ' + tex(tf(f)) + '. Which description is consistent with its number of degrees of unsaturation?',
        right: gCap(right[0]), wrong: wrong.map(function (p) { return gCap(p[0]); }),
        hints: ['Work out the degrees of unsaturation from the formula: ' + tex('(2c + 2 + n - h - x)/2') + '.', 'A ring or a double bond counts one, a triple bond two, and a benzene ring four.'],
        why: 'The formula gives ' + tex('\\dfrac{2(' + c + ') + 2 + ' + n + ' - ' + h + '}{2} = ' + d) + ' degree' + (d === 1 ? '' : 's') + ' of unsaturation. Only "' + right[0] + '" adds up to ' + d + ': the others give ' +
          gList(wrong.map(function (p) { return String(p[1]); })) + '.',
        meta: { kind: kind } });
    }
    const c = r.int(3, 12), o = r.int(0, 3), n = r.int(0, 3), d = r.int(0, 5), h = 2 * c + 2 + n - 2 * d;
    if (h < Math.max(2, Math.ceil(c / 2))) again();
    const mass = 12 * c + h + 14 * n + 16 * o, odd = mass % 2 === 1;
    const opts = ['An odd number of nitrogen atoms', 'An even number of nitrogen atoms, which may be zero', 'Exactly two nitrogen atoms', 'Nothing: the nitrogen rule needs the formula first'];
    return mc(r, { prompt: 'A compound that contains only C, H, N and O gives a molecular ion at ' + tex('m/z\\ ' + mass) + '. What does the nitrogen rule say about it?',
      right: odd ? opts[0] : opts[1], wrong: opts.filter(function (x, i) { return i !== (odd ? 0 : 1); }),
      hints: ['Carbon and oxygen have even masses and even valences; hydrogen has an odd mass and an odd valence.', 'Nitrogen is the odd one out: an even mass with an odd valence.', 'An odd molecular mass means an odd number of nitrogens.'],
      why: 'The molecular ion has an ' + (odd ? 'odd' : 'even') + ' mass, so the compound has an ' + (odd ? 'odd' : 'even') + ' number of nitrogen atoms' + (odd ? '.' : ', which includes none at all.') + ' One formula that fits is ' + tex(tf(gHill({ C: c, H: h, N: n, O: o }))) + '.',
      meta: { kind: kind } });
  };

  // masses of the lightest isotopes in u, as the prompts print them
  const gIso = { C: ['^{12}\\text{C}', 12.000000], H: ['^{1}\\text{H}', 1.007825], N: ['^{14}\\text{N}', 14.003074], O: ['^{16}\\text{O}', 15.994915], S: ['^{32}\\text{S}', 31.972071], Cl: ['^{35}\\text{Cl}', 34.968853], Br: ['^{79}\\text{Br}', 78.918338] };
  const gIsoText = function (els) { return gList(els.map(function (e) { return tex(gIso[e][0] + ' = ' + gIso[e][1].toFixed(6)); })) + ' u'; };
  const gExact = function (f) { const cnt = CH().parseFormula(f); return Object.keys(cnt).reduce(function (t, e) { if (!gIso[e]) again(); return t + cnt[e] * gIso[e][1]; }, 0); };
  // formulas that share a nominal mass
  const gIsobars = [['C3H6O', 'C2H2O2', 'C4H10', 'C2H6N2'], ['C4H8O', 'C3H4O2', 'C5H12', 'C3H8N2'], ['C5H10O', 'C4H6O2', 'C6H14', 'C4H10N2'], ['C6H12O', 'C5H8O2', 'C7H16', 'C5H12N2', 'C4H4O3'],
    ['C7H8O', 'C6H4O2', 'C8H12', 'C6H8N2'], ['C8H10O', 'C7H6O2', 'C7H10N2', 'C9H14', 'C4H10O4'], ['C8H8O2', 'C9H12O', 'C10H16', 'C7H8N2O', 'C5H12O4'], ['C9H10O2', 'C10H14O', 'C8H6O3', 'C11H18', 'C9H14N2'],
    ['C10H12O', 'C9H8O2', 'C11H16', 'C9H12N2']];

  // U7-02 mass spectrometry: the molecular ion, isotope patterns and accurate masses
  G['U7-02'] = function (r) {
    const kind = r.pick(['monoisotopic mass', 'M+2 height', 'M+1 height', 'carbons from M+1', 'formula from mass']);
    if (kind === 'monoisotopic mass') {
      const mol = gPick(r, 'U7-02', gCompoundsU7()), f = facts(mol[1]).formula, cnt = CH().parseFormula(f), els = ['C', 'H', 'N', 'O', 'S', 'Cl', 'Br'].filter(function (e) { return cnt[e]; }), mass = gExact(f);
      if (Math.abs(mass - CH().monoisotopicMass(f)) > 2e-5) throw new Error('monoisotopic mass of ' + f);
      return num({ prompt: 'Calculate the monoisotopic mass of ' + mol[0] + ', ' + tex(tf(f)) + ': the mass of a molecule built from the lightest isotope of each element. Use ' + gIsoText(els) + '. Give your answer to four decimal places.',
        answer: mass, dp: 4, tol: half(4), unit: 'u', hints: ['Multiply the mass of each isotope by the number of atoms of that element, then add.', 'Keep all the decimal places until the end: accurate masses are compared in the fourth decimal place.'],
        why: tex(els.map(function (e) { return cnt[e] + '(' + gIso[e][1].toFixed(6) + ')'; }).join(' + ') + ' = ' + fx(mass, 4)) + ' u. The average molar mass, ' + fx(mm(f), 2) + ' g/mol, is larger because it includes the heavier isotopes.',
        meta: { kind: kind, py: "chem.monoisotopic_mass('" + f + "')" } });
    }
    if (kind === 'M+2 height') {
      const nCl = r.int(0, 3), nBr = r.int(0, 2);
      if (nCl + nBr === 0 || nCl + nBr > 3) again();
      const ratio = 100 * (nCl * 24.2 / 75.8 + nBr * 49.3 / 50.7);
      const has = gList([nCl ? (nCl === 1 ? 'one chlorine atom' : ['', '', 'two', 'three'][nCl] + ' chlorine atoms') : '', nBr ? (nBr === 1 ? 'one bromine atom' : 'two bromine atoms') : ''].filter(function (x) { return x; }));
      const ab = gList([nCl ? 'chlorine is 75.8% $^{35}\\text{Cl}$ and 24.2% $^{37}\\text{Cl}$' : '', nBr ? 'bromine is 50.7% $^{79}\\text{Br}$ and 49.3% $^{81}\\text{Br}$' : ''].filter(function (x) { return x; }));
      const terms = [nCl ? nCl + ' \\times \\dfrac{24.2}{75.8}' : '', nBr ? nBr + ' \\times \\dfrac{49.3}{50.7}' : ''].filter(function (x) { return x; }).join(' + ');
      return num({ prompt: 'A molecule contains ' + has + ' and no other element with an abundant heavy isotope. Taking the M peak as 100, find the height of the M+2 peak. In nature, ' + ab + '.' + gSF3,
        answer: ratio, sf: 3, hints: ['The M peak comes from molecules in which every halogen atom is the light isotope.', 'The M+2 peak comes from molecules with exactly one heavy halogen atom, which can sit at any of the halogen positions.',
          'For each halogen atom, add the ratio of heavy to light abundance.'],
        why: 'Each halogen atom adds the ratio of its heavy to its light isotope: ' + tex('100 \\times \\left(' + terms + '\\right) = ' + tsg(ratio, 3)) + '.' +
          (nCl === 1 && !nBr ? ' One chlorine gives the familiar 3 to 1 pair of peaks.' : nBr === 1 && !nCl ? ' One bromine gives the familiar pair of nearly equal peaks.' : ''),
        meta: { kind: kind, py: '100 * (' + nCl + ' * 24.2 / 75.8 + ' + nBr + ' * 49.3 / 50.7)' } });
    }
    if (kind === 'M+1 height') {
      const n = r.int(3, 30);
      return num({ prompt: 'Estimate the height of the M+1 peak, taking the M peak as 100, for a compound with ' + n + ' carbon atoms. Count only carbon-13, which is 1.1% of natural carbon. Give your answer to one decimal place.',
        answer: 1.1 * n, dp: 1, hints: ['Each carbon atom has a 1.1% chance of being carbon-13.', 'The M+1 peak is about 1.1% of M for every carbon in the molecule.'],
        why: tex(n + ' \\times 1.1 = ' + fx(1.1 * n, 1)) + '. Hydrogen, nitrogen and oxygen add only a little more.',
        meta: { kind: kind, py: '1.1 * ' + n } });
    }
    if (kind === 'carbons from M+1') {
      const n = r.int(4, 24), m1 = roundTo(1.1 * n + r.int(-2, 2) / 10, 1);
      if (Math.abs(m1 / 1.1 - n) > 0.3) again();
      return num({ prompt: 'In a mass spectrum the M peak has height 100 and the M+1 peak has height ' + fx(m1, 1) + '. Taking 1.1 per carbon atom and ignoring other elements, how many carbon atoms does the molecule contain?',
        answer: n, hints: ['The M+1 peak is about 1.1% of M for every carbon in the molecule.', 'Divide the M+1 height by 1.1 and round to a whole number.'],
        why: tex(fx(m1, 1) + ' / 1.1 = ' + fx(m1 / 1.1, 1)) + ', so the molecule has ' + n + ' carbon atoms.',
        meta: { kind: kind, py: 'round(' + m1 + ' / 1.1)' } });
    }
    const set = r.pick(gIsobars), right = r.pick(set), others = r.shuffle(set.filter(function (f) { return f !== right; })).slice(0, 3), all = [right].concat(others);
    const masses = all.map(gExact), nominal = Math.round(masses[0]);
    if (masses.some(function (m) { return Math.round(m) !== nominal; }) || !spread(masses, 5e-5)) throw new Error('isobar set ' + set.join(' '));
    const els = ['C', 'H', 'N', 'O'].filter(function (e) { return all.some(function (f) { return CH().parseFormula(f)[e]; }); });
    return mc(r, { prompt: 'An accurate mass measurement gives a molecular ion at ' + tex('m/z\\ ' + fx(masses[0], 4)) + '. Which formula fits? Use ' + gIsoText(els) + '.',
      right: tex(tf(right)), wrong: others.map(function (f) { return tex(tf(f)); }),
      hints: ['All four formulas have the same whole-number mass, ' + nominal + '. They differ in the decimal places.', 'Work out the monoisotopic mass of each formula to four decimal places and compare.',
        'Hydrogen lies a little above a whole number and oxygen a little below, so a formula rich in hydrogen has the larger mass.'],
      why: 'The monoisotopic masses are ' + gList(all.map(function (f, i) { return tex(tf(f) + '\\ ' + fx(masses[i], 4)); })) + '. Only ' + tex(tf(right)) + ' matches ' + fx(masses[0], 4) + '.',
      meta: { kind: kind } });
  };

  const gDept = { 'methyl-carbons': ['every $\\text{CH}_3$ carbon', 'A $\\text{CH}_3$ carbon gives a positive peak in DEPT-135 and no peak in DEPT-90.', 'CH3'],
    'methylene-carbons': ['every carbon that gives a negative peak in a DEPT-135 spectrum', 'Only $\\text{CH}_2$ carbons point down in DEPT-135.', 'CH2'],
    'methine-carbons': ['every carbon that gives a peak in a DEPT-90 spectrum', 'Only CH carbons appear in DEPT-90. Aromatic CH carbons count.', 'CH'],
    'carbons-without-hydrogens': ['every carbon that is missing from all the DEPT spectra', 'A carbon with no hydrogens on it gives a signal in the ordinary carbon-13 spectrum and none in any DEPT spectrum.', 'C'] };

  // U7-08 carbon-13 NMR and DEPT
  G['U7-08'] = function (r) {
    const kind = r.pick(['signals', 'signals', 'DEPT click', 'DEPT click', 'DEPT-135 negative', 'DEPT-90']);
    const mol = gPick(r, 'U7-08', gMols), F = facts(mol[1]);
    if (F.unsure || !F.plain || F.n('chirality-centers') !== 0 || gNoCarbonNMR.indexOf(mol[0]) >= 0 || F.carbons < 4) again();
    if (kind === 'signals') {
      return num({ prompt: 'How many signals does the proton-decoupled carbon-13 NMR spectrum of ' + mol[0] + ' show? ' + draw(mol[1], mol[0]),
        answer: F.differentCarbons, hints: ['Each different kind of carbon gives one signal, whatever the number of hydrogens on it.', 'Look for a mirror plane or an axis: carbons that it swaps share a signal.'],
        why: gCap(mol[0]) + ' has ' + F.carbons + ' carbons in ' + F.differentCarbons + ' different environments' + (F.differentCarbons < F.carbons ? ', because symmetry makes some of them equivalent' : ', with no two equivalent') + ': ' + gSignals(F) + '.',
        meta: { kind: kind, py: "struct('" + mol[1] + "').different_carbons" } });
    }
    if (kind === 'DEPT click') {
      const what = r.pick(Object.keys(gDept)), n = F.n(what);
      if (!n) again();
      return molq({ smiles: mol[1], name: mol[0], what: what, most: 0.7, all: true, prompt: 'In the structure of ' + mol[0] + ', click ' + gDept[what][0] + '.',
        hints: ['Count the hydrogens on each carbon: a skeletal drawing leaves them out, so work them out from the bonds.', gDept[what][1]],
        why: gDept[what][1] + ' ' + gThere(n, 'such carbon', 'such carbons', atomList(mol[1], what)), meta: { kind: kind + ': ' + gDept[what][2] } });
    }
    const neg = kind === 'DEPT-135 negative', n = neg ? F.ch2 : F.ch;
    if (n === 0 && r.int(0, 2) > 0) again();
    return num({ prompt: (neg ? 'How many signals point down (negative peaks) in the DEPT-135 spectrum of ' : 'How many signals appear in the DEPT-90 spectrum of ') + mol[0] + '? ' + draw(mol[1], mol[0]),
      answer: n, hints: [neg ? 'Only $\\text{CH}_2$ carbons give negative peaks in DEPT-135.' : 'Only CH carbons appear in DEPT-90. Aromatic CH carbons count.', 'Equivalent carbons share one signal: count different environments, not atoms.'],
      why: gCap(mol[0]) + ' has ' + F.differentCarbons + ' carbon signals: ' + gSignals(F) + '. ' + (neg ? 'The $\\text{CH}_2$ signals are the ones that point down in DEPT-135' : 'The CH signals are the ones that appear in DEPT-90') + ', so the answer is ' + n + '.',
      meta: { kind: kind, py: "struct('" + mol[1] + "')." + (neg ? 'ch2_signals' : 'ch_signals') } });
  };
