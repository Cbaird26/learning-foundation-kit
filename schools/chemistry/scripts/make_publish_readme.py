"""Write publish/README.md for the Pharmacy Learning Foundation, with every figure in it computed from the build
rather than typed in by hand, so that it cannot drift from the school it describes.

usage: python3 scripts/make_publish_readme.py        (run after scripts/build_site.py)
"""
raise SystemExit('Not adapted for Chemistry yet: this is still the Pharmacy script. Rewrite it at steps 7 and 8, after the owner says yes.')
import glob
import json
import os
import re
import subprocess

ROOT = '/home/claude/chemistry'


def counts():
    """The figures the README quotes, read from the build, the catalog and the sources."""
    c = {}
    cat = json.load(open(f'{ROOT}/src/catalog.json'))
    c['courses'] = len(cat['courses'])
    c['stages'] = len(cat['groups'])

    items = cases = exhibits = 0
    # only the built courses: build/ also holds the cache of runnable code blocks, which is not a course
    codes = {x['code'] for x in cat['courses']}
    built = sorted(f for f in glob.glob(f'{ROOT}/build/*.json') if os.path.basename(f)[:-5] in codes)
    for f in built:
        d = json.load(open(f))
        for lesson in d.get('lessons') or []:
            for part in ('practice', 'quiz'):
                items += len(lesson.get(part) or [])
            for it in (lesson.get('practice') or []) + (lesson.get('quiz') or []):
                if it.get('exhibits'):
                    exhibits += len(it['exhibits'])
            cases += len(lesson.get('sims') or lesson.get('cases') or [])
        items += len((d.get('project') or {}).get('exam') or [])
    c['built'] = len(built)
    c['items'] = items
    c['cases'] = cases

    gen = open(f'{ROOT}/src/generators.good.js').read()
    c['generators'] = len(set(re.findall(r"G\['([A-Z0-9-]+)'\]", gen)))
    c['gen_courses'] = sorted({g.split('-')[0] for g in set(re.findall(r"G\['([A-Z0-9-]+)'\]", gen))})
    # gen_test prints one 'kinds {...}' block per generator, whose keys are JSON-escaped: {"\"fraction\"":701,...}
    run = subprocess.run(['node', f'{ROOT}/gen/gen_test.js', '60'], capture_output=True, text=True, cwd=ROOT)
    c['kinds'] = sum(len(re.findall(r':\s*\d+', m)) for m in re.findall(r'kinds \{(.*?)\} types', run.stdout))
    assert c['kinds'] >= c['generators'], 'the kind count did not parse: %r' % run.stdout[:200]

    rx = open(f'{ROOT}/src/pharmacy.py').read()
    c['functions'] = len(re.findall(r'^def [a-z]', rx, re.M)) + len(re.findall(r'^class [A-Z]', rx, re.M))

    page = f'{ROOT}/site/pharmacy-learning-foundation.html'
    c['mb'] = round(os.path.getsize(page) / 1048576, 1) if os.path.exists(page) else None
    return c


TEXT = """# Pharmacy Learning Foundation

**Open the school:** https://cbaird26.github.io/learning-foundation/pharmacy/

A Khan Academy-style self-study school: {courses} courses in {stages} stages, from kindergarten through a Doctor of
Pharmacy (PharmD) degree of the kind the Accreditation Council for Pharmacy Education (ACPE) accredits, to review
courses for the North American Pharmacist Licensure Examination (NAPLEX) and the pharmacy law examinations (the
state-specific MPJE and the Uniform MPJE). The stages are elementary, middle and high school (counting and measuring
through calculus and statistics, the sciences, reading and writing, history and government, and programming in
Python); the pre-pharmacy sciences a PharmD program asks for (general and organic chemistry, biology, biochemistry,
genetics, anatomy and physiology, microbiology, physics, statistics, and the psychology and sociology behind behavior
and adherence); the PharmD itself (the profession and practice, pharmaceutical calculations, physical pharmacy and
dosage forms, immunology, pathology, pharmacology, medicinal chemistry, self-care, the patient care process,
biopharmaceutics and pharmacokinetics, compounding, drug information and biostatistics, clinical pharmacokinetics and
pharmacogenomics, informatics in Python, law and ethics, and management, medication safety and pharmacoeconomics);
pharmacotherapy by body system, twelve courses of it; two advanced practice courses modeled on the final year's
practice experiences; and four licensure reviews.

Each course has 12 weekly lessons (an article, worked examples, common mistakes, and auto-graded practice and quiz
questions: {items:,} in all), a week 13-14 project with a review guide, and a cumulative final exam. Skills move
through mastery levels with unit quizzes, a midterm and course challenges, and a missed question goes into an error
log that brings back a parallel problem 48 hours later.

## Patient cases

Pharmacotherapy and practice lessons are built on patient records shown in tabs (history, vital signs, laboratory
results, medications, the administration record, orders, progress notes), which unfold as a case goes on, the way the
NAPLEX presents a patient profile. Items say which step of the Pharmacists' Patient Care Process they ask for -
collect, assess, plan, implement, or follow up - and the record holds everything an item needs, along with findings
that do not matter, because telling those apart is the skill. Every patient, prescriber, pharmacy and document is
invented for the problem.

## Fresh exam-style problems

Pharmaceutical calculations, biopharmaceutics and pharmacokinetics, clinical pharmacokinetics and therapeutic drug
monitoring, and the first NAPLEX review give a fresh, computer-generated problem in every practice session:
{generators} generators over {kinds} kinds of problem. Doses and days' supply, concentrations, dilution and
alligation, milliequivalents and milliosmoles, isotonicity, infusion rates and parenteral nutrition; first-order
elimination, volume of distribution, clearance, area under the curve, infusions and accumulation, absorption and
bioavailability, bioequivalence, regimen design, saturable elimination, two compartments and the concentration-effect
relationship; kidney function and dosing in kidney disease, dialysis, liver disease, obesity, children and older
adults, aminoglycosides and vancomycin from levels and AUC targets, phenytoin with a low albumin, digoxin and lithium,
and pharmacogenomic reports.

Every problem states its own data and the values to use for it, and comes with hints and a worked solution. Each
generator is checked on thousands of random draws, every answer key is recomputed independently in Python from the
problem's own data, and each problem is checked to be solvable from the numbers its prompt actually prints: a key that
needs more precision than the prompt gives is a bug, and nine of them were found and fixed that way.

## Practice exams

A long sitting, mixed and timed. The NAPLEX-style practice exam draws 225 questions (or 100, or 50) from across the
pharmacy courses in the proportions of the NAPLEX content outline: 25% foundational knowledge, 25% the medication use
process, 40% assessment and treatment planning, and 5% each for professional practice and for management and
leadership. Questions are multiple choice, multiple response and typed numbers, each patient's questions stay
together, and the calculation lessons contribute problems with fresh numbers. The full sitting runs a six-hour clock
with the exam's two optional 10-minute breaks, takes answers only in order, marks nothing until the end, and then
gives the score by domain and files every miss in the error log under the course it came from. The Foundations
practice exam covers the first two of those domains in 100 questions and 2 hours 40 minutes (or 50), to the blueprint
of the first review course: calculations, pharmaceutical science, compounding, evidence and statistics, prescriptions
and orders, and immunization and medication handling. The pharmacy law practice exam does the same for federal law
and the principles that are uniform across states: 120 questions in two and a half hours (or 60, or 30), drawn from
the law course and the law review and scored by the areas of the Uniform MPJE content outline, with its last two
together. Each exam also has 25-question drills of a single area, for re-testing an area after working on it. Each
sitting is drawn afresh, though the law sitting at full length uses nearly every question of these kinds that the
two law courses hold. None of the three is an official practice exam: the questions are the school's
own and the lessons use them too, so a score is a planning signal and not a prediction.

## Calculation tools

Seven calculators that show their work, each with its formulas, the numbers in them, a table of results and Python you
can copy to reproduce it: doses (weight-based and by body surface area, with ideal, adjusted and dosing weights),
concentrations (percentage and ratio strength, dilution, alligation, specific gravity and reconstitution), infusions
(flow and drip rates, weight-based rates in both directions, and time to complete), electrolytes (milliequivalents,
millimoles, milliosmoles, sodium chloride equivalents and isotonicity), kidney function (Cockcroft-Gault, the 2021
CKD-EPI equation and the body weights that go with them), pharmacokinetics (one compartment, by bolus, infusion and
mouth, at steady state, with parameters from measured levels) and trial statistics (risk, relative risk, the number
needed to treat, odds ratios, sensitivity and specificity, predictive values and chi-square).

## Python in the page

Python exercises run real Python in the browser with no installation and no network, through Brython. A built-in
module, `pharmacy`, provides what the courses need in {functions} functions and classes: units and conversions; body
size, kidney function and maintenance fluid; doses, concentrations, dilution, alligation, specific gravity and
reconstitution; milliequivalents, millimoles, milliosmoles, sodium chloride equivalents and isotonic volumes; infusion
and drip rates; parenteral nutrition; one-compartment pharmacokinetics by every route, at steady state and from
measured levels, with AUC, Michaelis-Menten kinetics and the Sawchuk-Zaske method; clinical formulas; trial statistics
and diagnostic measures; pharmacoeconomics and adherence; and physical pharmacy.

## Using it

Open the site in any modern browser. The whole school is one self-contained page (`index.html`), so you can also save
the page and use it offline.

Progress, the error log and your tool settings are kept only in your own browser and are never uploaded. Keep using the
same browser and do not clear its site data; another browser or device starts fresh. The Tutor button prepares a prompt
you can copy into a chat with Claude.

## Accuracy, honesty and safety

Every new course was written and then reviewed independently of its writer, with every number recomputed from the
prompt as a learner reads it.

Nothing that changes is stated as a current requirement. Guideline recommendations, reference ranges, beyond-use
limits, standards tables, dosing thresholds, examination rules and vaccine schedules are given in the problem as the
value to use for that problem, or are named with their source and date and a line telling you to check the current
one. The facts about the NAPLEX, the MPJE and the UMPJE, ACPE accreditation and licensure are as NABP and ACPE
published them in 2026; they change, so check nabp.pharmacy and your state board of pharmacy before you plan your
path. Labels, guidelines, monographs and statutes are paraphrased, never quoted, and no examination item from any
source is reproduced. Where a standard a pharmacy works to is not free to read, the course says so.

The review courses are original study material. They are not affiliated with or endorsed by NABP, ACPE, the American
Pharmacists Association or any school of pharmacy, and they use no NABP practice examination questions or commercial
review material. Self-study does not award credit, practice hours or any license.

This is education, not medical advice and not pharmacy practice: nothing here is a recommendation for a real patient,
and no calculation here should be used to prepare or give a medicine. A real prescription needs a prescriber and a
pharmacist. Every patient, prescriber, pharmacy, product and record in the lessons, the problems and the tools is
invented for learning; where a real drug is named, any stability, beyond-use or dose figure attached to it in a
problem is written for that problem and is labeled as such. On contested questions (access to contraception and
pharmacist conscience, pharmacy benefit managers, supplement regulation, drug pricing, and the recent changes to
federal vaccine recommendations), the lessons give the strongest case on each side and do not tell learners what to
believe.

If you are in the United States and someone may have taken too much of a medicine, call Poison Control at
1-800-222-1222, or 911 if they are unresponsive or having trouble breathing. For thoughts of suicide or self-harm,
call or text 988.

Third-party software in the page: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
"""


def main():
    c = counts()
    out = TEXT.format(**c)
    os.makedirs(f'{ROOT}/publish', exist_ok=True)
    open(f'{ROOT}/publish/README.md', 'w', encoding='utf-8').write(out)
    print('publish/README.md written: %d courses, %d stages, %s graded items, %d generators over %d kinds, '
          '%d module functions, %d courses built%s'
          % (c['courses'], c['stages'], format(c['items'], ','), c['generators'], c['kinds'], c['functions'],
             c['built'], '' if c['mb'] is None else ', page %s MB' % c['mb']))
    if c['built'] < c['courses']:
        print('NOTE: only %d of %d courses are built, so the item count is not final' % (c['built'], c['courses']))


if __name__ == '__main__':
    main()
