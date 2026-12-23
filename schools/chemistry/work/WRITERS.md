# Writer and reviewer runs (Chemistry and Biochemistry Learning Foundation)

Thirty-four of the eighty-five courses are new and are written here; the other fifty-one were written for other
schools and are reused unchanged apart from the prerequisites in their course JSON. All fifty-one revalidate in this
school (4,299 items, 0 errors, 0 warnings).

## Writing a course

Each new course has a prompt in `work/prompts/<CODE>.txt`, written by `work/make_prompts.py` from a per-profile level
note, a per-course note, and the list of faults that reviews find most often. A writer agent is started with:

    Read the file /home/claude/chemistry/work/prompts/<CODE>.txt and carry out the task it describes, exactly as it describes it.

A writer may create only the thirteen files of its own course, `content/<CODE>/L01.txt` to `L12.txt` and
`project.txt`. The brief, the review guide, the validator, the structure engine, the site, the generators and the
curriculum are the lead's. The owner chose the writers on Dec 23, when step 2 was done: "Claude with helper agents",
as for the last schools (a few writer agents at a time, then a separate reviewer for each course). Codex and Grok can
still give second-opinion reviews through the kit's TEAM.md.

## Reviewing a course

Every written course is then read by a different agent, which did not write it. Its prompt is in
`work/review_prompts/<CODE>.txt`, written by `work/make_review_prompts.py` from the review guide plus the writer's own
reported doubts, which the lead keeps in `work/review_notes.txt` (a section `## CODE` per course). A reviewer agent is
started with:

    Read the file /home/claude/chemistry/work/review_prompts/<CODE>.txt and carry out the review it describes, exactly as it describes it.

A reviewer checks every structure with `toolkit/molinfo.js`, confirms by hand every structure item the validator
marks as not machine-checked, recomputes every number from the prompt as a learner reads it, checks that invented data
are possible, checks every fact that could go out of date by search only, fixes what is plainly wrong inside
`content/<CODE>/`, and writes its findings to `work/reviews/<CODE>.md`. A review inside this session is by a different
agent, not a different model; the genuinely different models are Codex and Grok, by pull request.

## Decisions that affect several courses

- **The example lesson** is U7 week 8, "Carbon-13 NMR and DEPT", also kept as `toolkit/example_chemistry_lesson.txt`.
  U7 keeps it: the writer for U7 writes the other eleven lessons around it. Any other lesson that touches carbon-13
  NMR or DEPT (C15 is reused; U8, R1, G2) uses new compounds, data and items.
- **Structures are drawn from SMILES by `src/mol.js`**, written for this school. `{{mol SMILES | name}}` in any text;
  `mol` items for structures to click. Writers check every structure with `node toolkit/molinfo.js` and write answer
  labels with `--label`. The engine cannot draw cages or coordination geometry, draws no curved arrows, chairs,
  Newman or Fischer projections, and no spectra: the brief says what to do instead in each case.
- **What the engine checks and what it cannot.** A `mol` item with `check:` has its key compared with the engine's
  own answer. Without `check:` (the site of attack, the most acidic position, the carbon behind a signal) nothing
  checks the key but the reviewer; the validator lists these, and the review prompt sends the reviewer to them first.
- **Radicals.** An atom in brackets that is a bond short is drawn with a dot. Because a forgotten hydrogen produces
  the same thing, the validator refuses it unless the structure's name says radical, carbene, nitrene or atom.
- **Counts read off a structure** (signals, chirality centers, degrees of unsaturation) are checked with
  `struct('SMILES')` in `check:`, which asks the same engine.
- **Records of data** use `@case` with exhibit tabs; there is no `ppcp:`. The validator requires a record in 8 of the
  12 lessons of a laboratory (L) course.
- **Spectra are numbers**, in the forms chemists publish them. Invented spectra must be right for their structures.
- **Every constant, atomic mass and tabulated value is in the prompt.** Nothing that changes is stated as a fact
  unless it is in `work/facts.md` or the writer looked it up and names the source and year.
- **Numbers.** Decimal places with an absolute tolerance, or significant figures with a relative one (1% for three,
  5% for two, 0.1% for four), or a count with none. `tests/tolerance_audit.py` enforces it for new courses.
  Worksheet cells may be in scientific notation and are graded to the precision they are written to.
- **@exam takes 2 to 4 items**; the site builds the final from the lessons' quiz pools as well.
- **No drawings, hotspots, journals, bowties, lists or tuples** in new courses: the validator refuses them.
- **The tools** a lesson may link to are listed in the brief (seventeen, `#tools-formula` to `#tools-calib`). An item
  never depends on reading a tool.
- **The chem module** (`src/chem.py`, embedded in `src/pyharness.py` by `scripts/embed_chem.py`) is `chem` in `check:`
  expressions and in the browser; `src/chemlib.js` is its JavaScript twin for the tools and the generators, held to
  the same values by `tests/chemlib_test.py`. Element data for both, and for `src/mol.js`, come from
  `work/elements.txt` and `work/isotopes.txt` through `scripts/make_elements.py`.
- **No procedures.** The school has no laboratory and says so. No lesson gives step-by-step preparative instructions,
  and nothing helps make an explosive, a chemical weapon, a toxin or an illegal drug.

## Practice exams

The Practice exams page (`#practice-exams`, built in `src/app_ex.js` under "practice exams") has five timed sittings,
each the length of the placement exam most used for its area, each with a half-length form and 25-question drills by
area, and a written biochemistry set. The areas and the lessons that feed them are the `MOCKS` table:

- **Organic** (70 in 110 minutes, or 35): structure and stereochemistry 20% (C14 weeks 1 to 5, U8 1 to 4, R1 1 and 2);
  substitution, elimination, addition 20% (C14 6 to 11, U8 5 to 8, R1 3 and 4); carbonyl and aromatic chemistry 25%
  (C15 2 to 12, U8 9 and 10, R1 5 and 6); spectroscopy 20% (C14 12, C15 1, U7 all, R1 7); synthesis and pericyclic
  reactions 15% (U8 11 and 12, R1 8).
- **Inorganic** (60 in 110, or 30): bonding and symmetry 30% (U2 1 to 5, U9 1 to 4, R1 9); solids, acids, redox and
  main-group chemistry 25% (U2 6 to 10, U9 12, R1 10); coordination chemistry 30% (U2 11 and 12, U9 5 to 8, R1 11);
  organometallic and bioinorganic chemistry 15% (U9 9 to 11, R1 12).
- **Physical** (55 in 110, or 28): thermodynamics 35% (U3, R2 1 to 4); quantum chemistry and spectroscopy 35% (U4, R2
  5 to 7); statistical thermodynamics and kinetics 30% (U5, R2 8).
- **Analytical** (50 in 110, or 25): statistics and calibration 20% (U1 1 to 5, U6 1 and 12, R2 9); equilibria and
  titrations 30% (U1 6 to 11, R2 10); electroanalytical methods and spectroscopy 30% (U1 12, U6 2 to 6 and 11, R2 11);
  separations and mass spectrometry 20% (U6 7 to 10, R2 12).
- **Biochemistry** (60 in 120, or 30): proteins and enzymes 30% (C16 1 to 4, B1, R3 1 to 4); metabolism 40% (C16 5 to
  12, B2, R3 5 to 8); nucleic acids and gene expression 30% (B3, R3 9 to 11).
- **Written biochemistry** (12 self-marked answers in an hour, no drills): one quarter on each ASBMB core concept,
  from `self` items in C16, B1, B2, B3, B6 and R3 (R3 week 12 is free-response practice).

The sittings draw `mc`, `ms`, `num` and `mol` items (the written set draws `self` items); the validator requires four
such items in every lesson of the feeding courses, and one `self` item in every lesson of the courses that feed the
written set. The weights and the split of topics are this school's choice, and the page says so: the real exams are
secure and their blueprints are not copied. `toolkit/validate.py` holds the feeding courses in `EXAM_FEED` and
`WRITTEN_FEED`; `tests/practice_exam_test.py` checks that those sets agree with `MOCKS`, that no question can be drawn
twice, and that every area holds at least as many questions as the largest sitting asks of it. **Count the pool before
promising a fresh set**: an area fed by three lessons will repeat questions from one sitting to the next, and the
course text must not say otherwise.

If a course's lessons are renumbered or a course is added, update `MOCKS`: nothing checks that a week listed there
still holds the topic its area names.

## Fresh generated problems

A lesson with a generator shows "Practice (fresh problems every time)": its practice sessions mix three generated
problems with the lesson's own, a missed question is retried on a generated parallel, and the practice exams draw two
from each such lesson. Thirty-one lessons have one. Numbers are computed in code with `src/chemlib.js`; every structure
question is keyed by the structure engine itself.

| Lesson | What its generator asks |
|---|---|
| H8-06, 08, 09, 10, 11 | moles, grams and particles; stoichiometry from a balanced equation; the gas laws; molarity and dilution; pH of strong acids and bases |
| C1-01 to C1-05 | average atomic mass and mass percent; limiting reactant, excess and percent yield; solution stoichiometry and precipitates; gases; heat and enthalpies of formation |
| C2-01, 02 | colligative properties and molar mass from them; half-life, integrated rate laws, order from initial rates, activation energy |
| C2-04 to C2-08 | Kc, Q, Kp and equilibrium concentrations; weak acids and bases; buffers; titration curves point by point; Ksp, solubility, the common ion and whether a precipitate forms |
| C2-09, 10, 11 | free energy, K and entropy changes; cell potentials, the Nernst equation and electrolysis; half-lives, dating and decay products |
| C14-01, 02, 05 | hybridization (structures to click, and counts) and degrees of unsaturation; functional groups to click and to name; chirality centers to click, R or S, enantiomeric excess and specific rotation |
| C15-01 | carbon-13 signal counts, shifts in ppm and Hz, splitting, degrees of unsaturation |
| C16-01, 03, 04 | isoelectric points, net charge and fractions protonated; Michaelis-Menten calculations; Lineweaver-Burk plots and inhibitors |
| U7-01, 02, 08 | degrees of unsaturation from formulas and structures, the nitrogen rule; monoisotopic mass, M+1 and M+2 heights, a formula from an accurate mass; carbon-13 signal counts and DEPT (structures to click) |
| U8-03 | chirality centers to find on a flat drawing, R and S centers to click on a drawn stereoisomer, double bonds that can be E or Z |

Three of these lessons are still to be written (U7 weeks 1 and 2, U8 week 3). Their writers are told what the
generator asks, so that the lesson teaches it in the same terms: the count of unsaturation as (2c + 2 + n - h - x)/2,
the isotope masses and abundances the prompts print, 1.1% of carbon-13 per carbon. A generator's problems print every
constant and say how to report the answer, as a lesson's own items do.

The code is `src/gen/head.js` (the random numbers, the formatting helpers and the item builders `num`, `mc`, `tb` and
`molq`), the part files `src/gen/part_*.js` (shared data first, then one group of lessons each) and `src/gen/tail.js`.
`python3 scripts/build_generators.py` joins them into `src/generators.good.js`, which the site build embeds. Three
checks, all of which must pass before a build:

    node gen/gen_test.js 3000          # every problem well formed, graded right with its key, wrong for near misses; tolerances,
                                       # math, four separated choices, structure keys against the engine, two kinds or more
    python3 gen/gen_xcheck.py 1200     # every number against the Python chem module; every reaction balanced, every salt and
                                       # couple consistent, every compound readable
    node gen/gen_sample.js C2-07 8     # read problems as a learner would (or: all, or --kind text)

`python3 tests/ui_test.py site/chemistry-learning-foundation.html` then answers generated problems through the page,
with the key and with a wrong answer. To add a generator for a lesson, add `G['U1-06'] = function (r) { ... }` to a part
file: at least two kinds of problem, each with `meta.kind` and, for a number, `meta.py` (a Python expression that works
the same problem with `chem`, `struct` or plain arithmetic). Where a shortcut and the exact route differ (a weak acid's
pH by the square-root rule), keep a draw only when both answers, rounded as asked, are graded right (`gBothDp`,
`gBothSf`).

Two rules of the grader that the generators brought to light, both now in `src/checker.js` and `toolkit/verify.js`:
the small fixed allowances for rounding shrink with a tiny key, so that an answer of 2.4e-13 is graded within its
tolerance and not marked right whatever is typed (a key of exactly zero keeps them); and a generated answer asked to
decimal places is graded within 0.51 of a unit of the last place, so that a key sitting on a rounding boundary accepts
the value rounded as asked. The root finder of `src/chem.py` and `src/chemlib.js` now works to a relative tolerance, so
that `ksp_solubility` and `equilibrium` are right for very small amounts.

## Keeping the kit current

`python3 scripts/kit_sync.py` mirrors this workspace into `schools/chemistry` of the handoff kit, skipping build
output and caches and removing files the workspace no longer has. Run it after every step, then commit and push the
kit, as the owner asked. `python3 scripts/status_row.py` reads and writes the rows of this school's table in the
kit's STATUS.md.

## Waves

`python3 scripts/progress.py` prints where every new course stands (drafted, validated, reviewed), read from the files;
with `--status` it also writes rows 3 and 4 of this school's table in the kit's STATUS.md.

Run a few writers at a time. A course that others build on goes before them, so that later writers can be told what
exists.

1. U7 (around the example lesson), U8, U1, U3, C3, C11, B1
2. U2, U4, U6, U13, U14, B2, B3
3. U5, U9, U10, U11, U12, B4, B5, B6
4. G1 to G9
5. R1, R2, R3 (last, because each reviews courses that must exist and names the practice exams built from them)
