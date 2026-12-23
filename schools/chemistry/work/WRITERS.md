# Writer and reviewer runs (Pharmacy Learning Foundation)

Thirty-two of the eighty-two courses are new and are written here; the other fifty were written for Public health,
Neuroscience, Medicine, Nursing or Architecture, and are reused unchanged apart from the prerequisites in their course
JSON. All fifty revalidate in this school (4,306 items, 0 errors).

## Writing a course

Each new course has a prompt in `work/prompts/<CODE>.txt`, written by `work/make_prompts.py` from a per-profile level
note, a per-course note, and the list of faults that reviews find most often. A writer agent (Claude) is started with:

    Read the file /home/claude/chemistry/work/prompts/<CODE>.txt and carry out the task it describes, exactly as it describes it.

A writer may create only the thirteen files of its own course, `content/<CODE>/L01.txt` to `L12.txt` and
`project.txt`. The brief, the review guide, the validator, the site, the generators and the curriculum are the lead's.

## Reviewing a course

Every written course is then read by a different agent, which did not write it. Its prompt is in
`work/review_prompts/<CODE>.txt`, written by `work/make_review_prompts.py` from the review guide plus the writer's own
reported doubts, which the lead keeps in `work/review_notes.txt`. A reviewer agent is started with:

    Read the file /home/claude/chemistry/work/review_prompts/<CODE>.txt and carry out the review it describes, exactly as it describes it.

A reviewer recomputes every number from the prompt as a learner reads it, checks that every item stands alone, checks
every fact that could go out of date, fixes what is plainly wrong inside `content/<CODE>/`, and writes its findings to
`work/reviews/<CODE>.md`. The owner's plan also has Codex and Grok giving second-opinion reviews by pull request, which
is where a genuinely different model reads the work; a review inside this session is by a different agent, not a
different model.

## Decisions that affect several courses

- **The example lesson** is D13 week 4, "Sampling and interpreting drug levels", also kept as
  `toolkit/example_pharmacy_lesson.txt`. D13 keeps it: a writer for D13 writes the other eleven lessons around it. Any
  other lesson that touches drug levels, AUC-guided dosing, or aminoglycoside and vancomycin monitoring (D10, T3, T7,
  E2, P1, P2) uses entirely new patients, drugs, numbers and items.
- **Patient cases** use `@case` with exhibit tabs and an optional `ppcp:` field (collect, assess, plan, implement,
  follow up). The validator requires cases in 8 of the 12 lessons for a clinical pharmacotherapy (X) course, 8 for a
  licensure review (R) course, and 4 for a professional practice (E) course.
- **There are no hotspot items and no drawings in this school**: the validator refuses both. The generator framework
  has no hotspot builder either.
- **Nothing that changes is stated as a fact.** Guideline values, reference ranges, beyond-use limits, standards
  tables, examination rules and vaccine schedules are given in the prompt or the case record as the value to use for
  the problem, or attributed with a date and a line telling the learner to check the current source.
- **Calculations** are typed in as numbers, the way the NAPLEX asks them. A `num` prompt always says how to round, and
  every value the calculation needs is in that prompt.
- **@exam takes 2 to 4 items.** They are the hardest, most cumulative items in the course; the site builds the final
  examination from the lessons' quiz pools as well. (The brief briefly said 12 to 18, which cost two writers some
  work; it was corrected on Dec 20.)
- **The tools** a lesson may link to: `#tools-dose`, `#tools-conc`, `#tools-infuse`, `#tools-elec`, `#tools-kidney`,
  `#tools-pk`, `#tools-stats`. An item never depends on reading a tool, because items appear alone in exams.
- **The pharmacy module** (`src/pharmacy.py`, embedded in `src/pyharness.py` by `scripts/embed_pharmacy.py`) is `rx`
  in `check:` expressions and in the browser.
- **Fresh generated problems** exist for every lesson of D2, D10, D13 and P1, written by the lead: 48 generators and
  144 item kinds, in `src/gen/part_d2.js`, `part_d10.js`, `part_d13.js` and `part_p1.js`.

## Keeping the kit current

`python3 scripts/kit_sync.py` mirrors this workspace into `schools/pharmacy` of the handoff kit, skipping build
output and caches and removing files the workspace no longer has. Run it after every step, then commit and push the
kit, as the owner asked. `python3 scripts/status_row.py` reads and writes the rows of this school's table in the
kit's STATUS.md.

## Waves

1. D1, D2, D3, D6, D7, D9, D11 (written), D8, D12, D14, T1 (in progress)
2. D15, D16, T2-T12
3. E1, E2, P1-P4

## Settled: src/app_draw.js stays in the build
The 19.7 KB drawing engine came from Architecture, where hotspot items used it. The pharmacy validator refuses
hotspots and ```drawing blocks, so no pharmacy lesson can contain a figure it would render, and the engine is dead
code on every page load. It stays anyway, and the reason is worth recording so nobody re-opens the question: the
saving is a fraction of a per cent of the built page, while removing it means editing `scripts/build_site.py`, which
every school shares, in the middle of a project that is still writing courses. A shared build script is not the
place to take a trivial win. A school that wants drawings back only has to stop refusing them in its validator.

## Practice exams (added Dec 21)
The syllabi of P1, P2 and P3 promise timed sets and full-length practice exams, and until Dec 21 the page could not
supply one: a lesson holds at most ten questions, and a course's final holds sixteen. A writer and a reviewer each
said so on their own. The page now has a **Practice exams** page (`#practice-exams`, linked from the home page and
from the licensure-review card on the Start page), built in `src/app_ex.js` under "practice exams":

- **NAPLEX-style practice exam**: 225 questions in 360 minutes (or 100 in 160, or 50 in 80), drawn in the proportions
  of the content outline in the brief. The areas and the lessons that feed them are the `MOCKS.naplex.domains` table:
  foundational knowledge 25% (D2, D3, D6, D7, D10, D12, D13 and P1 weeks 2, 3, 4, 6, 9), the medication use process
  25% (D9, D11, E1, E2 and P1 weeks 5, 7, 8, 10), assessment and treatment planning 40% (T1 to T12, D8 and P2 weeks
  1 to 11), professional practice 5% (D1 weeks 1 and 5 to 10, D15 week 12, P3 week 1) and management and leadership
  5% (D16 and P3 week 2). Lessons about test-taking itself are left out on purpose.
- **Foundations practice exam** (added the same evening, when P1's project turned out to ask for exactly this
  sitting): 100 questions in 160 minutes (or 50 in 80) on the first two domains, to the blueprint P1's project
  prints: pharmaceutical science 18% (D3, D6, D7, D10 and P1 week 2), calculations 26% (D2 and P1 weeks 3 and 4),
  compounding 10% (D11 and P1 week 5), evidence and statistics 14% (D12, D1 week 4 and P1 week 6), prescriptions and
  orders 18% (P1 week 7, D1 week 5, E1 weeks 1 and 2, E2 weeks 1 and 2) and immunization and handling 14% (P1 week
  8, D9 weeks 9 and 10, E1 week 3). The 100-question sitting has one clock-stopping break. The blueprint is the
  school's own and the page says so.
- **Pharmacy law practice exam**: 120 questions in 150 minutes (or 60, or 30) from D15 weeks 1 to 11 and P4 weeks 2
  to 11, reported in the areas of the Uniform MPJE content outline with its last two together: pharmacy and
  pharmacist practice (D15 weeks 2, 3, 10; P4 weeks 2 to 4), the medication use process (D15 weeks 4, 6, 8, 9; P4
  weeks 5 to 8), and regulatory authority and legal obligations with pharmacy operations (D15 weeks 1, 5, 7, 11; P4
  weeks 9 to 11). P4 is organized by that outline, so its project and the results now speak the same language. The
  areas carry no weights and are drawn in proportion to what they hold, because the two courses cannot supply the
  outline's shares at full length: operations is half of one lesson.

- **One-area drills** (added last, when P1's reviewer pointed out that the project's recheck still had the learner
  gather a set by hand): 25 questions from a single area of any of the three exams, on the same clock and rules
  (`#practice-drill-<exam>-<area number>`, areas numbered from 1; `mockSession(id, n, contents, only)`). Fourteen in
  all, listed under the exams and offered again from the results of a full sitting. A drill is recorded apart from the
  full sittings (`tests['mock-<id>-a<index>']`), moves no lesson's level, and its results say how many questions the
  area holds, because five of the fourteen areas hold fewer than 60. P1's project and P3's project send the learner
  to them for the re-test after a repair.

**Count the pool before promising a fresh set.** The three exams draw from very different depths, and
`tests/practice_exam_test.py` now prints them: the NAPLEX-style exam takes 225 of about 2,690 questions, the
Foundations exam 100 of about 790, and the law exam 120 of 130. A second NAPLEX-style sitting really is a different
set; a second 120-question law sitting is the same questions in a new order. The lead wrote "a second sitting draws
a different set" into P4 before counting, and had to take it back. The law card, P4 L12 and P4's project now say
what is true: after the two law courses a learner has met most of the sitting, its score is an upper bound, and the
check on unseen material is the few new questions in the course final plus changing one fact in a missed question.
The test also fails if any area is asked for more questions than it holds, which would otherwise make a sitting
come up short without a word.

Rules the builder follows, each checked by `tests/practice_exam_test.py`: only `mc`, `ms` and `num` questions, the
exam's own formats; no question twice; all the questions on one patient stay together and in their order, because a
later question's record would give an earlier one away; lessons with a generator add fresh problems; the full
NAPLEX-style sitting has two breaks that stop the clock for up to ten minutes and put the question away, the full Foundations sitting has one, and no shorter sitting has any. A sitting
moves no lesson's mastery level, records its score by area under `tests['mock-<id>']`, and sends every miss to the
error log under the course the question came from.

If a course's lessons are renumbered or a course is added, update the `MOCKS` table: nothing checks that a week
listed there still holds exam content rather than study advice.
