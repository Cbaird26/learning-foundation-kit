"""struct('SMILES'): what the site's structure engine (src/mol.js) makes of a structure, for check: expressions and calc.py.

    struct('CC(C)C(C)=O').different_carbons      -> 4       how many carbon-13 signals to expect
    struct('CC(C)C(C)=O').hydrogen_sets          -> [6, 3, 1]   hydrogens in each different set, largest first
    struct('CC(C)CO').ch3_signals, .ch2_signals, .ch_signals, .c_signals   -> 1, 1, 1, 0   different carbons by the hydrogens they carry (DEPT)
    struct('CCO').formula, .mass, .mono, .unsaturation, .carbons, .hydrogens, .atoms, .rings, .charge
    struct(s).chirality_centers, .rs (['R', 'S']), .ez (['E']), .ez_bonds, .groups (['ester', 'arene'])
    struct(s).count('sp2-carbons')               -> how many atoms, bonds or groups a check: name gives ('group:ester' too)

The numbers are the engine's, by constitution and R/S, E/Z: it does not tell apart the two hydrogens of a CH2 beside a
chirality center. A structure the engine cannot read raises ValueError.
"""
import json
import os
import subprocess

_HERE = os.path.dirname(os.path.abspath(__file__))
_CACHE = {}


class Struct:
    def __init__(self, d):
        self.__dict__.update(d)

    def count(self, name):
        name = str(name).strip().lower()
        if name not in self.counts and not name.startswith('group:'):
            raise ValueError('struct().count: %r is not a name the engine knows (node toolkit/molinfo.js --names)' % name)
        return self.counts.get(name, 0)

    def __repr__(self):
        keep = ('formula', 'mass', 'mono', 'unsaturation', 'carbons', 'hydrogens', 'different_carbons', 'different_hydrogens', 'hydrogen_sets',
                'chirality_centers', 'rs', 'ez', 'groups')
        return 'struct(%r): ' % self.smiles + ', '.join('%s=%r' % (k, getattr(self, k)) for k in keep)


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
