"""Write publish/README.md and publish/THIRD-PARTY-NOTICES.md for the Earth and Climate Science Learning Foundation.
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

ROOT = '/home/claude/earth'
PAGE = f'{ROOT}/site/earth-and-climate-learning-foundation.html'
NUMBERS = {21: 'Twenty-one'}


def counts():
    """The figures the README quotes."""
    c = {}
    cat = json.load(open(f'{ROOT}/src/catalog.json', encoding='utf-8'))
    codes = [x['code'] for x in cat['courses']]
    c['courses'], c['stages'] = len(codes), len(cat['groups'])
    items = selfs = clicks = drawings = 0
    for code in codes:
        d = json.load(open(f'{ROOT}/build/{code}.json', encoding='utf-8'))
        assert len(d['lessons']) == 12, code
        every = [it for L in d['lessons'] for part in ('practice', 'quiz') for it in L.get(part) or []]
        every += (d.get('project') or {}).get('exam') or []
        items += len(every)
        selfs += sum(it['type'] == 'self' for it in every)
        clicks += sum(it['type'] == 'hotspot' for it in every)
        drawings += len(re.findall(r'"shapes":', json.dumps(d)))
    c.update(items=items, selfs=selfs, clicks=clicks, drawings=drawings)

    gen = open(f'{ROOT}/src/generators.good.js', encoding='utf-8').read()
    c['generators'] = len(set(re.findall(r"G\['([A-Z0-9-]+)'\]", gen)))
    run = subprocess.run(['node', f'{ROOT}/gen/gen_test.js', '400'], capture_output=True, text=True, cwd=ROOT)
    assert run.returncode == 0, run.stdout[-400:]
    c['kinds'] = sum(len(re.findall(r'"\s*:\s*\d+', m)) for m in re.findall(r'kinds \{(.*?)\} types', run.stdout))
    assert c['kinds'] >= c['generators'], 'the kind count did not parse: %r' % run.stdout[:200]

    c['functions'] = len(re.findall(r'^def [a-z]', open(f'{ROOT}/src/earth.py', encoding='utf-8').read(), re.M))
    tools = re.search(r'const TOOLS = \{(.*?)\};', open(f'{ROOT}/src/app_tools.js', encoding='utf-8').read(), re.S).group(1)
    c['tools'] = NUMBERS[len(re.findall(r'\w+:', tools))]

    # the lengths of the practice exams, held against the page's own definitions
    ex = open(f'{ROOT}/src/app_ex.js', encoding='utf-8').read()
    for perq, full, half in (('240 / 140', 140, 70), ('240 / 110', 110, 55)):
        assert re.search(r'perQ: %s, sizes: \[%d, %d\]' % (re.escape(perq), full, half), ex), perq
    assert len(json.load(open(f'{ROOT}/src/records.json', encoding='utf-8'))) == 23
    c['mb'] = round(os.path.getsize(PAGE) / 1048576, 1)
    return c


TEXT = """# Earth and Climate Science Learning Foundation

**Open the school:** https://cbaird26.github.io/learning-foundation/earth-and-climate-science/

A Khan Academy-style self-study school: {courses} courses in {stages} stages, from kindergarten through the classroom side of
a bachelor's degree in geology, or in atmospheric, ocean and climate science, to the first year of graduate school. The
stages are elementary, middle and high school (counting and measuring through calculus and statistics, the sciences
with Earth and space science among them, reading and writing, history and geography, and programming in Python); the
introductory college courses (physical and historical geology, weather, oceans, climate, maps and field methods,
scientific computing, and the calculus, statistics, physics and chemistry under them); the solid Earth, water and
landscapes (minerals, rocks, sediments and strata, structures, landforms, geochemistry, geophysics, streams,
groundwater, engineering geology, resources, and field geology taught on supplied observations); atmosphere, ocean and
climate (thermodynamics, dynamics, radiation and clouds, weather analysis and forecasting, storms, instruments, air
chemistry, physical oceanography, the climate system, past climates, climate change, statistics, modeling, and climate
policy argued from every side); electives; two reviews for the licensing exams that geologists sit; and first-year
graduate courses, the last of them a research apprenticeship.

Each course has 12 weekly lessons (an article, worked examples, common mistakes, and practice and quiz questions), a
week 13-14 project with a review guide, and a cumulative final exam: {items:,} questions in all, checked on the spot
except for {selfs} written answers that you compare with a model yourself. Skills move through mastery levels with unit
quizzes, a midterm and course challenges, and a missed question goes into an error log that brings back a parallel
problem 48 hours later.

## Pictures you click

{drawings} maps, cross-sections, rock columns, graphs, weather maps, soundings, stereonets and seismograms are drawn in the
page. {clicks} questions ask you to click the place that answers them (the oldest bed, the side of a fault that moved
down, the point where a front lies), with a mouse, a finger or the keyboard.

## Real records

Twenty-three measured records are built in, among them carbon dioxide since 1959 and through 800,000 years of ice,
global temperature by two groups, sea level, sea ice, glaciers, ocean heat, El Niño, great earthquakes, Atlantic
hurricanes, and the oxygen isotopes of the last 67 million years. Each names who measured it and on what terms it is
shared. Learners plot, smooth and fit them in Python or with a tool. They are copies made in December 2026: the
publishers have newer values.

## Fresh problems

{generators} lessons bring fresh problems with new numbers in every practice session: {kinds} kinds of problem, each with
hints and a worked solution. Every generator is tested on thousands of random draws, and every number it can ask for is
computed a second time by separate code.

## Practice exams

Two timed sittings with the length and the clock of the national exams for geologists: Fundamentals of Geology (140
questions in four hours) and Practice of Geology (110 in four hours). Each has a half-length form and 25-question drills
of a single domain, gives its score by domain and files every miss in the error log. Neither is an official exam or uses
official questions: the questions are the school's own and the lessons use them too, so a score is a planning signal and
not a prediction.

## Earth and climate tools

{tools} calculators and explorers that show their work, each with its formula, the numbers in it, a table, a chart or a
map where it helps, and Python you can copy to reproduce it: geologic time, dating, a stereonet, stress and failure,
slopes, earthquakes, plate motion, seismic and gravity surveys, rivers, floods, wells, contaminants in groundwater, moist
air, soundings, wind, smoke, sunlight, waves and tides, seawater and its carbon, a small climate model, and the real
records.

## Python in the page

Python exercises run real Python in the browser with no installation and no network, through Brython. A built-in module,
`earth`, provides {functions} functions: decay and isochrons, the time scale, strike and dip, stresses, plate motion,
earthquakes, gravity and heat, streams, floods and wells, moist air and soundings, winds and waves, radiation and radar,
seawater, simple climate models, statistics that allow for persistence, and the real records, with plots and maps.

## Using it

Open the site in any modern browser. The whole school is one self-contained page (`index.html`, {mb} MB), so you can also
save the page and use it offline.

Progress, the error log and your tool settings are kept only in your own browser and are never uploaded. Keep using the
same browser and do not clear its site data; another browser or device starts fresh. The Tutor button prepares a prompt
you can copy into a chat with Claude.

## Accuracy, honesty and safety

Every new course was checked in a separate pass that recomputed its numbers from the question as a learner reads it,
and the whole school was checked once more before it was published. No geologist, meteorologist or oceanographer has
reviewed it, and mistakes remain, most likely in the graduate courses.

Places, maps, wells, storms and samples in the practice are invented for learning unless a lesson names its source.
Tabulated values (densities, conductivities, half-lives, isotope factors, reaction constants) are printed in the
question as the values to use; look a value up before you rely on it outside its lesson. On climate, the school gives
the findings and the confidence of the Intergovernmental Panel on Climate Change's Sixth Assessment Report; what to do
about them is taught as a set of choices, with the best case for each.

Nothing here is a forecast, a warning, a hazard map or a professional opinion about a real slope, well, building or
storm. In danger, follow your local authorities and weather service. If you are on a coast and the ground shakes strongly
or for a long time, go to high ground at once.

There is no laboratory, no field camp and no weather station here. A geology degree usually needs laboratories and a
field course, and a license needs supervised experience; no website can supply those hours. The school is original study
material. It is not affiliated with or endorsed by the National Association of State Boards of Geology, the American
Meteorological Society, any government agency or any university, and it grants no credit, degree, license or certificate.
State boards decide who may sit the exams and who is licensed: check your board's current rules.

Third-party software, data and maps in the page: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
"""

# The software notices of the last published school apply unchanged as long as the page bundles the same software. These checks
# fail if it does not, and then they have to be written again rather than copied. The data and the maps are this school's own.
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
    text = text.replace('The page in this folder bundles the following software.', 'The page in this folder bundles the following software, data and map outlines. The software comes first.')
    rec = json.load(open(f'{ROOT}/src/records.json', encoding='utf-8'))
    text = text.rstrip() + '\n\n## Measured records\n\nCopied in December 2026; some were averaged in bins for this school, as their notes in the page say. The page shows the source of each record with it.\n\n| Record | Source | Terms |\n|---|---|---|\n'
    text += ''.join('| %s | %s | %s |\n' % (r['title'], r['source'].replace('|', '/'), r['terms']) for r in rec.values())
    text += ('\nContains public sector information licensed under the Open Government Licence v3.0 (HadCRUT5, Met Office). The licenses named above: '
             'CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ (the two earthquake tables, '
             'which are shared on the same terms); Open Government Licence v3.0, https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/.\n'
             '\n## Map outlines\n\nLand: Natural Earth (public domain). Plate boundaries: Peter Bird, PB2002 (Geochemistry, Geophysics, Geosystems, 2003), converted by '
             'Hugo Ahlenius, Nordpil, under the Open Data Commons Attribution License (https://opendatacommons.org/licenses/by/1-0/). Both were simplified for this school.\n')
    open(f'{ROOT}/publish/THIRD-PARTY-NOTICES.md', 'w', encoding='utf-8').write(text)
    return katex


def main():
    os.makedirs(f'{ROOT}/publish', exist_ok=True)
    c = counts()
    out = TEXT.format(**c)
    assert max(len(line) for line in out.split('\n')) <= 124
    open(f'{ROOT}/publish/README.md', 'w', encoding='utf-8').write(out)
    print('publish/README.md written:', ', '.join('%s %s' % (k, format(v, ',') if isinstance(v, int) else v) for k, v in c.items()))
    print('publish/THIRD-PARTY-NOTICES.md written (KaTeX %s, same bundled Python as Pharmacy) with this school\'s data and maps' % notices())


if __name__ == '__main__':
    main()
