"""Write publish/README.md and publish/THIRD-PARTY-NOTICES.md for the Chemistry and Biochemistry Learning Foundation.
Every figure in the README is computed from the build, the catalog and the sources rather than typed in by hand, so
that it cannot drift from the school it describes.

usage: python3 scripts/make_publish_readme.py        (run after scripts/build_site.py)
"""
import filecmp
import glob
import json
import os
import re
import shutil
import subprocess

ROOT = '/home/claude/chemistry'
PAGE = f'{ROOT}/site/chemistry-learning-foundation.html'
NUMBERS = {17: 'Seventeen'}


def counts():
    """The figures the README quotes."""
    c = {}
    cat = json.load(open(f'{ROOT}/src/catalog.json', encoding='utf-8'))
    codes = [x['code'] for x in cat['courses']]
    c['courses'], c['stages'] = len(codes), len(cat['groups'])
    items = selfs = clicks = choices = 0
    for code in codes:
        d = json.load(open(f'{ROOT}/build/{code}.json', encoding='utf-8'))
        assert len(d['lessons']) == 12, code
        every = [it for L in d['lessons'] for part in ('practice', 'quiz') for it in L.get(part) or []]
        every += (d.get('project') or {}).get('exam') or []
        items += len(every)
        selfs += sum(it['type'] == 'self' for it in every)
        clicks += sum(it['type'] == 'mol' for it in every)
        choices += sum(bool(it.get('choices')) and all('{{mol' in json.dumps(ch, ensure_ascii=False) for ch in it['choices']) for it in every)
    c.update(items=items, selfs=selfs, clicks=clicks, choices=choices)

    gen = open(f'{ROOT}/src/generators.good.js', encoding='utf-8').read()
    c['generators'] = len(set(re.findall(r"G\['([A-Z0-9-]+)'\]", gen)))
    run = subprocess.run(['node', f'{ROOT}/gen/gen_test.js', '400'], capture_output=True, text=True, cwd=ROOT)
    assert run.returncode == 0, run.stdout[-400:]
    c['kinds'] = sum(len(re.findall(r'"\s*:\s*\d+', m)) for m in re.findall(r'kinds \{(.*?)\} types', run.stdout))
    assert c['kinds'] >= c['generators'], 'the kind count did not parse: %r' % run.stdout[:200]

    c['functions'] = len(re.findall(r'^def [a-z]', open(f'{ROOT}/src/chem.py', encoding='utf-8').read(), re.M))
    tools = re.search(r'const TOOLS = \{(.*?)\};', open(f'{ROOT}/src/app_tools.js', encoding='utf-8').read(), re.S).group(1)
    c['tools'] = NUMBERS[len(re.findall(r'\w+:', tools))]

    # the lengths of the practice exams, held against the page's own definitions
    ex = open(f'{ROOT}/src/app_ex.js', encoding='utf-8').read()
    for area, full, half, perq in (('Organic', 70, 35, '110 / 70'), ('Inorganic', 60, 30, '110 / 60'), ('Physical', 55, 28, '2'),
                                   ('Analytical', 50, 25, '2.2'), ('Biochemistry', 60, 30, '2')):
        assert re.search(r"title: '%s[^']*practice exam', perQ: %s, sizes: \[%d, %d\]" % (area, re.escape(perq), full, half), ex), area
    c['mb'] = round(os.path.getsize(PAGE) / 1048576, 1)
    return c


TEXT = """# Chemistry and Biochemistry Learning Foundation

**Open the school:** https://cbaird26.github.io/learning-foundation/chemistry/

A Khan Academy-style self-study school: {courses} courses in {stages} stages, from kindergarten through the classroom side of
a bachelor's degree in chemistry and biochemistry to the first year of a doctoral program. The stages are elementary,
middle and high school (counting and measuring through calculus and statistics, the sciences, reading and writing,
history and government, and programming in Python); the introductory college courses (general and organic chemistry, a
first course in biochemistry, calculus through differential equations, linear algebra, statistics, calculus-based
physics, biology and genetics, laboratory safety, and scientific computing in Python); chemistry in depth (analytical,
inorganic and physical chemistry, instrumental analysis, structure determination by spectroscopy, advanced organic and
inorganic chemistry, polymers and nanomaterials, green chemistry, computational chemistry, laboratory work taught on
supplied data, and the chemical literature, writing and research ethics); biochemistry and molecular biology (proteins
and enzymes, metabolism, nucleic acids, the cell, biophysical chemistry and biochemical methods); two electives in
applied mathematics; three reviews for graduate placement exams; and nine first-year graduate courses, the last of them
a research apprenticeship that practices the literature seminar, cumulative exams and the original research proposal.

Each course has 12 weekly lessons (an article, worked examples, common mistakes, and practice and quiz questions), a
week 13-14 project with a review guide, and a cumulative final exam: {items:,} questions in all, checked on the spot
except for {selfs} written answers that you compare with a model yourself. Skills move through mastery levels with unit
quizzes, a midterm and course challenges, and a missed question goes into an error log that brings back a parallel
problem 48 hours later.

## Structures you click

Molecules are drawn in the page, with wedges and dashes where the arrangement in space matters. {clicks} questions ask you to
click the atom, the bond or the functional group that answers them (every chirality center, the carbon a nucleophile
attacks, the bond that breaks), with a mouse, a finger or the keyboard. In {choices} more, the choices are themselves
structures. The structure engine was written for this school: it finds rings, aromaticity, hydrogens, functional groups,
chirality centers and double-bond geometry, and it checks the answer wherever the question is one a program can settle.
Caged and most bridged molecules are described in words, because the engine does not draw them cleanly.

## Fresh problems

{generators} lessons in high-school chemistry, general chemistry, organic chemistry, biochemistry and spectroscopy bring fresh
problems in every practice session, with new numbers or new molecules: {kinds} kinds of problem, each with hints and a
worked solution. Every generator is tested on thousands of random draws, and every number it can ask for is computed a
second time by separate code.

## Practice exams

Five timed sittings, each the length of the American Chemical Society exam most often used for graduate placement in its
area: organic chemistry (70 questions in 110 minutes), inorganic (60 in 110), physical (55 in 110), analytical (50 in
110) and biochemistry (60 in 120). Each has a half-length form and 25-question drills of a single topic, gives its score
by area and files every miss in the error log. Biochemistry also has a one-hour set of twelve written answers that you
mark yourself. None of them is an official exam or uses official questions: the questions are the school's own and the
lessons use them too, so a score is a planning signal and not a prediction.

## Chemistry tools

{tools} calculators and explorers that show their work, each with its formula, the numbers in it, a table, a chart where
it helps, and Python you can copy to reproduce it: formulas and moles, balancing and yields, a structure explorer,
equilibrium, acids and bases, titration curves, Gibbs energy, cell potentials, reaction kinetics, enzyme kinetics, light
and energy, exact mass and isotope patterns, NMR multiplets, quantum models, Hückel orbitals, replicate measurements, and
calibration. Apart from atomic weights, isotope masses and physical constants they hold no measured data: pKa values,
potentials and enthalpies are yours to supply from a table.

## Python in the page

Python exercises run real Python in the browser with no installation and no network, through Brython. A built-in module,
`chem`, provides {functions} functions: molar masses, compositions and isotope patterns; balancing and yields; gases and
colligative properties; Gibbs energy and equilibrium; the exact pH of a mixture and whole titration curves; rate laws and
enzyme kinetics; cell potentials and ionic strength; photons and simple quantum models; Hückel orbitals; the statistics
of measurements, calibration and propagation of uncertainty; and peptides.

## Using it

Open the site in any modern browser. The whole school is one self-contained page (`index.html`, {mb} MB), so you can also
save the page and use it offline.

Progress, the error log and your tool settings are kept only in your own browser and are never uploaded. Keep using the
same browser and do not clear its site data; another browser or device starts fresh. The Tutor button prepares a prompt
you can copy into a chat with Claude.

## Accuracy, honesty and safety

Every new course was checked in a separate pass that recomputed its numbers from the question as a learner reads it,
and the whole school was checked once more before it was published. No chemist has reviewed it, and mistakes remain, most
likely in the graduate courses.

Physical constants, atomic weights and isotope data come from CODATA (2022), the IUPAC commission on atomic weights and
NIST. Other tabulated values (melting points, pKa values, standard potentials, bond energies, spectral ranges) are
printed in the question as the values to use. They are meant to be ordinary textbook figures, but most have not been
checked one by one against a handbook, so look a value up before you rely on it outside its lesson. Data sets, spectra
and samples in the practice are invented for learning unless a lesson names its source.

There is no laboratory here. No lesson asks you to handle a hazardous chemical, and nothing here is a procedure to carry
out: real laboratory work needs a laboratory, supervision and safety training, and a chemistry degree needs hundreds of
supervised laboratory hours that no website can supply. If you are in the United States and someone has swallowed,
breathed in or touched something harmful, call Poison Control at 1-800-222-1222, or 911 if they are unresponsive or
struggling to breathe.

The school is original study material. It is not affiliated with or endorsed by the American Chemical Society, its Exams
Institute, the American Society for Biochemistry and Molecular Biology or any university, and it grants no credit, degree
or certificate. Departments set their own placement and candidacy rules, and those change: check the handbook of the
program you are entering.

Third-party software in the page: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
"""

# The notices of the last published school apply unchanged as long as the page bundles the same software. These checks
# fail if it does not, and then the notices have to be written again rather than copied.
NOTICES_FROM = '/home/claude/learning-foundation/pharmacy/THIRD-PARTY-NOTICES.md'


def same_tree(a, b):
    d = filecmp.dircmp(a, b)
    return not (d.left_only or d.right_only or d.diff_files or d.funny_files) and all(
        same_tree(os.path.join(a, x), os.path.join(b, x)) for x in d.common_dirs)


def notices():
    text = open(NOTICES_FROM, encoding='utf-8').read()
    page = open(PAGE, encoding='utf-8').read()
    katex = re.search(r'^## KaTeX ([0-9.]+)', text, re.M).group(1)
    assert f'version:"{katex}"' in page, 'the page bundles another KaTeX than the notices name'
    assert same_tree(f'{ROOT}/vendor', '/home/claude/pharmacy/vendor'), 'the bundled Python differs from the last school'
    shutil.copyfile(NOTICES_FROM, f'{ROOT}/publish/THIRD-PARTY-NOTICES.md')
    return katex


def main():
    os.makedirs(f'{ROOT}/publish', exist_ok=True)
    c = counts()
    out = TEXT.format(**c)
    assert max(len(line) for line in out.split('\n')) <= 124
    open(f'{ROOT}/publish/README.md', 'w', encoding='utf-8').write(out)
    print('publish/README.md written:', ', '.join('%s %s' % (k, format(v, ',') if isinstance(v, int) else v) for k, v in c.items()))
    print('publish/THIRD-PARTY-NOTICES.md copied (KaTeX %s, same bundled Python as Pharmacy)' % notices())


if __name__ == '__main__':
    main()
