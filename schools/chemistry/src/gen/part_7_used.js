  // Written by scripts/gen_used.js; do not edit. The library compounds that each lesson with a structure generator already uses in its own
  // examples, records and questions: its generator leaves them out.
  const gUsedIn = {
    'C14-01': ['acetone', 'aspirin', 'propene'],
    'C14-02': ['2-methylcyclohexanol', '2-methylpentane', 'aspirin', 'butan-1-ol', 'methylcyclohexane', 'phenol'],
    'C14-05': ['2,3-dibromobutane', 'ibuprofen'],
    'C15-01': ['1-bromobutane', '2-bromobutane', 'ethyl acetate'],
    'U7-01': ['4-methoxybenzaldehyde', 'benzonitrile', 'hexan-2-one', 'methyl benzoate'],
    'U7-02': ['pentane-2,4-dione'],
    'U7-08': ['1-phenylethanol', 'ethyl acetate'],
    'U8-03': ['diethyl propanedioate', 'propan-2-ol']
  };
  const gFree = function (lesson, mol) { return (gUsedIn[lesson] || []).indexOf(mol[0]) < 0; };
