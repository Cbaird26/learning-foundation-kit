"""struct('SMILES'): what the site's structure engine (src/mol.js) makes of a structure, for check: expressions and calc.py.

    struct('CC(C)C(C)=O').different_carbons      -> 4       how many carbon-13 signals to expect
    struct('CC(C)C(C)=O').hydrogen_sets          -> [6, 3, 1]   hydrogens in each different set, largest first
    struct('CC(C)CO').ch3_signals, .ch2_signals, .ch_signals, .c_signals   -> 1, 1, 1, 0   different carbons by the hydrogens they carry (DEPT)
    struct('CCO').formula, .mass, .mono, .unsaturation, .carbons, .hydrogens, .atoms, .rings, .charge
    struct(s).chirality_centers, .rs (['R', 'S']), .ez (['E']), .ez_bonds, .groups (['ester', 'arene'])
    struct(s).count('sp2-carbons')               -> how many atoms, bonds or groups a check: name gives ('group:ester' too)

Which atoms are "different". Two atoms count as the same only when a symmetry of the molecule's shape (a turn or a mirror image) carries
one onto the other; rotation about single bonds, ring flips and inversion at nitrogen are taken as fast, double bonds and amide C-N bonds
as fixed. So:
    struct('CC(C)=CC').different_carbons            -> 5   2-methylbut-2-ene: the two CH3 on C2 differ (one is cis to the third CH3)
    struct('CN(C)C=O').different_carbons            -> 3   N,N-dimethylformamide: one N-methyl is on the oxygen's side
    struct('C[C@H](O)[C@@H](C)O').different_carbons -> 2   meso-butane-2,3-diol: its R and S centers are mirror images of each other
    struct('CC(C)C(C)O').different_carbons          -> 5   3-methylbutan-2-ol: the two CH3 of the isopropyl group sit beside a chirality center
    struct('CC(C)C(C)O').carbons_by_constitution    -> 4   the count by bonds alone, for comparison
The last kind (groups that differ only because of a chirality center) is different in principle; when the center is several bonds away
the two signals often fall on one line (the isobutyl CH3 groups of ibuprofen), so ask a learner for a count only where the two numbers
agree, or where the lesson has taught the difference and the prompt says which count is meant.

Where the count depends on something the SMILES does not say (a configuration left open, a carbamate or urea C-N bond, an amide with two
different groups on nitrogen, a charge that can be drawn on more than one atom), the signal counts (different_carbons, different_hydrogens, c_signals to ch3_signals, hydrogen_sets,
carbon_sets) raise ValueError with the reason, and struct(s).shape_unsure holds it; everything else still works. The engine does not tell
apart the two hydrogens of a CH2 beside a chirality center, and it reads the one structure written: tautomers that exchange fast (the two
ring CH of imidazole) are not averaged. A structure the engine cannot read raises ValueError.
"""
import json
import os
import subprocess

_HERE = os.path.dirname(os.path.abspath(__file__))
_CACHE = {}


_SHAPE = ('different_carbons', 'different_hydrogens', 'c_signals', 'ch_signals', 'ch2_signals', 'ch3_signals', 'hydrogen_sets', 'carbon_sets')


class Struct:
    shape_unsure = None

    def __init__(self, d):
        self.__dict__.update(d)

    def __getattr__(self, name):      # reached only for a name that is not there
        if name in _SHAPE and self.__dict__.get('shape_unsure'):
            raise ValueError('struct(%r).%s: the engine gives no count of signals for this structure: %s. Give the count yourself, say in the '
                             'prompt what is assumed, and have the reviewer confirm it' % (self.__dict__.get('smiles'), name, self.shape_unsure))
        raise AttributeError(name)

    def count(self, name):
        name = str(name).strip().lower()
        if name not in self.counts and not name.startswith('group:'):
            raise ValueError('struct().count: %r is not a name the engine knows (node toolkit/molinfo.js --names)' % name)
        return self.counts.get(name, 0)

    def __repr__(self):
        keep = ('formula', 'mass', 'mono', 'unsaturation', 'carbons', 'hydrogens', 'different_carbons', 'different_hydrogens', 'hydrogen_sets',
                'chirality_centers', 'rs', 'ez', 'groups')
        return 'struct(%r): ' % self.smiles + ', '.join('%s=%r' % (k, self.__dict__.get(k, 'not settled')) for k in keep)


def struct(smiles):
    smiles = str(smiles).strip()
    if smiles not in _CACHE:
        r = subprocess.run(['node', os.path.join(_HERE, 'molinfo.js'), '--json', smiles], capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            raise ValueError('struct(%r): the structure engine failed: %s' % (smiles, r.stderr.strip()[-200:]))
        d = json.loads(r.stdout)[0]
        if d.get('error'):
            raise ValueError('struct(%r): %s' % (smiles, d['error']))
        d['mass'] = round(d['mass'], 3)
        d['mono'] = round(d['mono'], 4)
        _CACHE[smiles] = Struct(d)
    return _CACHE[smiles]
